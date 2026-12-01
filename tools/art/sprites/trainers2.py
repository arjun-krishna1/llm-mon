"""SPR-B: one construction standard for every battle trainer (64x64 fronts, the 64x96 intro
portraits and the player's 4-frame back sheet). Runs AFTER battle.py and portraits.py.

    python3 tools/art/sprites/trainers2.py              # rebuild every trainer from its source
    python3 tools/art/sprites/trainers2.py KEY [KEY..]  # only these

Source of each sprite: tools/art/sprites/archive/<key>.png, the file as it shipped before this
pass (so the pass is idempotent and the old art is never lost), or tools/art/sprites/src2/<key>.png
for a sprite redrawn in this pass. The result is written to sprites/battle/<key>.png AND
pinned/<key>.png (portraits.py / battle.py copy pinned files verbatim, so a full build ends with
the same pixels).

Standard (docs/reviews/SPRITES2_NOTES.md, SPR-B):
  * feet on the bottom row, figure 58-62 px tall; same scale for every adult;
  * <= 15 opaque colours: up to 11 materials, one near-black ink kept only where forms overlap
    and where the shoes touch the ground, 3 shared hue-tinted outline tones;
  * 1-px outline coloured by the material it borders (a darker, cooler tone of it);
  * light from the top-left; no single-pixel speckle, no orphan pixels;
  * wider planted stance and bigger shoes than the generated originals;
  * a prop or gesture per character (per-sprite EDITS below, drawn at native size).
"""
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import SPRITES, save  # noqa: E402

ARCHIVE = os.path.join(HERE, 'archive')
SRC2 = os.path.join(HERE, 'src2')
PINNED = os.path.join(HERE, 'pinned')

INK = np.array([40, 34, 46])


# ------------------------------------------------------------------ colour --------------
def oklab(rgb):
    c = np.asarray(rgb, float) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    m1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                   [0.2119034982, 0.6806995451, 0.1073969566],
                   [0.0883024619, 0.2817188376, 0.6299787005]])
    m2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468],
                   [1.9779984951, -2.4285922050, 0.4505937099],
                   [0.0259040371, 0.7827717662, -0.8086757660]])
    return np.cbrt(c @ m1.T) @ m2.T


def luma(c):
    c = np.asarray(c, float)
    return (c[..., 0] * 3 + c[..., 1] * 4 + c[..., 2] * 2) / 9


def is_ink(c):
    return luma(c) < 52


def merge_palette(a, mask, n):
    """Merge the closest pair of colours (OKLab, chroma weighted, small clusters cheap) until at
    most n remain. The survivor keeps its own exact colour, so no muddy averages appear."""
    cols, counts = np.unique(a[mask][:, :3], axis=0, return_counts=True)
    cols = [tuple(int(v) for v in c) for c in cols]
    cnt = dict(zip(cols, counts.tolist()))
    remap = {c: c for c in cols}
    w = np.array([1.0, 1.5, 1.5])
    while len(cnt) > n:
        keys = list(cnt)
        lab = oklab(np.array(keys)) * w
        d = np.sqrt(((lab[:, None] - lab[None]) ** 2).sum(-1))
        sz = np.array([cnt[k] for k in keys], float)
        cost = d * np.sqrt(np.minimum(sz[:, None], sz[None]))
        np.fill_diagonal(cost, np.inf)
        i, j = np.unravel_index(cost.argmin(), cost.shape)
        keep, drop = (keys[i], keys[j]) if cnt[keys[i]] >= cnt[keys[j]] else (keys[j], keys[i])
        cnt[keep] += cnt.pop(drop)
        for k, v in remap.items():
            if v == drop:
                remap[k] = keep
    out = a.copy()
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys, xs):
        out[y, x, :3] = remap[tuple(int(v) for v in a[y, x, :3])]
    return out


def kmeans(cols, k, it=20):
    cols = np.asarray(cols, float)
    if len(np.unique(cols, axis=0)) <= k:
        return np.unique(cols, axis=0)
    lab = oklab(cols)
    idx = np.linspace(0, len(cols) - 1, k).astype(int)
    order = np.argsort(lab[:, 0])
    cen = lab[order[idx]]
    for _ in range(it):
        lab_d = ((lab[:, None] - cen[None]) ** 2).sum(-1)
        lbl = lab_d.argmin(1)
        for j in range(k):
            if (lbl == j).any():
                cen[j] = lab[lbl == j].mean(0)
    lbl = ((lab[:, None] - cen[None]) ** 2).sum(-1).argmin(1)
    # representative = real outline colour nearest the centre (keeps them crisp)
    reps = []
    for j in range(k):
        sel = cols[lbl == j]
        if len(sel):
            reps.append(sel[((oklab(sel) - cen[j]) ** 2).sum(-1).argmin()])
    return np.array(reps)


def tone_for(c):
    """Outline tone for a material colour: darker, a little cooler/more saturated."""
    c = np.asarray(c, float)
    o = c * 0.32 + INK * 0.68
    o = o + np.array([4, -4, 10]) * 0.5     # hue shift towards violet
    return np.clip(o, 0, 255)


# ------------------------------------------------------------------ clean ---------------
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))


def drop_orphans(a):
    m = a[..., 3] > 0
    H, W = m.shape
    for y in range(H):
        for x in range(W):
            if m[y, x] and not any(0 <= y + dy < H and 0 <= x + dx < W and m[y + dy, x + dx] for dx, dy in N8):
                a[y, x] = 0
    return a


def despeckle(a, protect=()):
    """Interior single pixels whose 4 neighbours mostly agree take the neighbours' colour
    (ink lines and the hand-placed face are protected)."""
    H, W = a.shape[:2]
    out = a.copy()
    prot = set(protect)
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if not a[y, x, 3] or (x, y) in prot or is_ink(a[y, x, :3]):
                continue
            n = [tuple(a[y + dy, x + dx]) for dx, dy in N4]
            if any(v[3] == 0 for v in n):
                continue
            c = tuple(a[y, x])
            best = max(set(n), key=n.count)
            if c not in n and n.count(best) >= 3 and not is_ink(np.array(best[:3])):
                out[y, x] = best
    return out


def outline_mask(a):
    m = a[..., 3] > 0
    pad = np.pad(m, 1)
    return m & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])


def recolour_outline(a, ground_rows=2, tones=3, soft_folds=False, dark_cloth=False):
    """Outer-edge ink pixels take a dark tone of the material they border. Shoes keep ink on
    the ground rows; dark materials keep ink."""
    H, W = a.shape[:2]
    edge = outline_mask(a)
    want = {}
    dark = {}
    for y, x in zip(*np.nonzero(edge)):
        if not is_ink(a[y, x, :3]) or y >= H - ground_rows:
            continue
        nb = []
        for dx, dy in N8:
            X, Y = x + dx, y + dy
            if 0 <= X < W and 0 <= Y < H and a[Y, X, 3] and not edge[Y, X] and not is_ink(a[Y, X, :3]):
                nb.append(tuple(a[Y, X, :3]))
        if not nb:
            continue
        c = max(set(nb), key=nb.count)
        if luma(np.array(c)) < 75:
            if dark_cloth:
                dark[(y, x)] = np.clip(np.asarray(c, float) * 0.74 + np.array([0, 0, 6]), 0, 255)
            continue
        want[(y, x)] = tone_for(c)
    if soft_folds:
        # round 2: interior ink that only separates a material from itself (a fold line, not an
        # overlap) takes the same tinted tone, so cloth no longer carries heavy black lines
        for y in range(1, H - 1):
            for x in range(1, W - 1):
                if edge[y, x] or not a[y, x, 3] or not is_ink(a[y, x, :3]):
                    continue
                nb = [tuple(a[y + dy, x + dx, :3]) for dx, dy in N8
                      if a[y + dy, x + dx, 3] and not is_ink(a[y + dy, x + dx, :3])]
                if len(nb) < 3:
                    continue
                c = max(set(nb), key=nb.count)
                if luma(np.array(c)) < 75:
                    if dark_cloth and nb.count(c) >= 4:     # round 4: folds inside dark cloth too
                        dark[(y, x)] = np.clip(np.asarray(c, float) * 0.74 + np.array([0, 0, 6]), 0, 255)
                    continue
                lc = oklab(np.array(c, float)[None])[0]
                if all(np.abs(oklab(np.array(n, float)[None])[0] - lc).sum() < 0.22 for n in nb):
                    want[(y, x)] = tone_for(c)
    if dark:   # round 3: dark costumes get one darker cloth tone instead of ink
        rep = kmeans(list(dark.values()), 1)[0]
        for (y, x) in dark:
            a[y, x, :3] = rep.astype(np.uint8)
    if not want:
        return a
    reps = kmeans(list(want.values()), tones)
    lab_r = oklab(reps)
    for (y, x), t in want.items():
        j = ((oklab(t[None])[0] - lab_r) ** 2).sum(-1).argmin()
        a[y, x, :3] = reps[j].astype(np.uint8)
    return a


def unify_ink(a):
    """Every near-black becomes the one shared ink colour."""
    m = (a[..., 3] > 0) & is_ink(a[..., :3])
    a[m, :3] = INK
    return a


def clean(im, protect=(), materials=11, outline=True, soft_folds=False, dark_cloth=False):
    a = np.array(im.convert('RGBA'))
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    a = drop_orphans(a)
    a = unify_ink(a)
    mat = (a[..., 3] > 0) & ~is_ink(a[..., :3])
    a = merge_palette(a, mat, materials)
    a = despeckle(a, protect)
    if outline:
        a = recolour_outline(a, soft_folds=soft_folds, dark_cloth=dark_cloth)
    return Image.fromarray(a).copy()


def ncolours(im):
    a = np.array(im.convert('RGBA'))
    return len(np.unique(a[a[..., 3] > 0][:, :3], axis=0))


# ------------------------------------------------------------------ shape edits ---------
def widen(im, cx, y0, n=2, y1=None):
    """Insert n columns at x=cx for rows y0..y1 (both halves move apart by n/2 each):
    duplicating the centre column widens shoulders/hips; where the centre is the gap
    between the legs, the stance widens."""
    a = np.array(im)
    H, W = a.shape[:2]
    y1 = H - 1 if y1 is None else y1
    out = a.copy()
    left, right = n // 2, n - n // 2
    for y in range(y0, y1 + 1):
        row = a[y].copy()
        new = np.zeros_like(row)
        for x in range(W):
            if x < cx and x - left >= 0:
                new[x - left] = row[x]
            elif x >= cx and x + right < W:
                new[x + right] = row[x]
        for k in range(cx - left, cx + right):
            if 0 <= k < W:
                new[k] = row[cx] if k >= cx else row[cx - 1]
        out[y] = new
    return Image.fromarray(out).copy()


def bigger_feet(im, rows=4, grow=1, cx=None):
    """Grow every shoe outward by `grow` px on its bottom rows (left shoe to the left,
    right shoe to the right): the generated shoes were 3-4 px wide on a 60 px figure."""
    a = np.array(im)
    H, W = a.shape[:2]
    bb = im.getbbox()
    cx = cx if cx is not None else (bb[0] + bb[2]) // 2
    for y in range(H - rows, H):
        row = a[y].copy()
        op = row[:, 3] > 0
        x = 0
        runs = []
        while x < W:
            if op[x]:
                s = x
                while x < W and op[x]:
                    x += 1
                runs.append((s, x - 1))
            else:
                x += 1
        for s, e in runs:
            mid = (s + e) / 2
            for _ in range(grow):
                if mid < cx and s - 1 >= 0 and not a[y, s - 1, 3]:
                    a[y, s - 1] = a[y, s]
                    if s + 1 <= e:
                        a[y, s] = a[y, s + 1]
                    s -= 1
                elif mid >= cx and e + 1 < W and not a[y, e + 1, 3]:
                    a[y, e + 1] = a[y, e]
                    if e - 1 >= s:
                        a[y, e] = a[y, e - 1]
                    e += 1
    return Image.fromarray(a).copy()


def put(im, x, y, rows, pal):
    """Paint a small hand-drawn patch: rows of chars, '.' = leave, ' ' = clear."""
    px = im.load()
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == '.':
                continue
            X, Y = x + i, y + j
            if 0 <= X < im.width and 0 <= Y < im.height:
                px[X, Y] = (0, 0, 0, 0) if ch == ' ' else tuple(pal[ch]) + (255,) if len(pal[ch]) == 3 else tuple(pal[ch])
    return im


def separate(im, pts, col=None):
    """Draw ink pixels (or col) at the listed points: splits an arm from the torso."""
    px = im.load()
    c = tuple(INK) + (255,) if col is None else col
    for x, y in pts:
        if px[x, y][3]:
            px[x, y] = c
    return im


GEN_RAW = os.path.normpath(os.path.join(HERE, '..', 'gen', 'raw'))


def from_gen(key, box=(62, 60), contrast=1.0, colors=16, size=(64, 64), ver='spr2', crop_top=0.0):
    """Reduce tools/art/gen/raw/spr2_<key>.png to a 64-wide sprite with its feet on the bottom row
    (mode reduction: the dominant colour per block, so cloth stays flat)."""
    import mons as M
    import mons2 as M2
    import battle
    p = os.path.join(GEN_RAW, '%s_%s.png' % (ver, key))
    if not os.path.exists(p):
        return None
    src = M2.load(p)
    if crop_top:
        a0 = np.array(src)
        b0 = src.getbbox()
        a0[:b0[1] + int((b0[3] - b0[1]) * crop_top), :, 3] = 0
        src = Image.fromarray(a0)
    arr = M2.reduce_mode(src, box[0], box[1], colors=colors, line_w=1.0, contrast=contrast, min_island=3)
    spr = battle.solid_outline(Image.fromarray(arr))
    return M.place(np.array(spr), size[0], size[1], margin_bottom=0)


def cap(im, n=15, keep=None):
    """Final guard: at most n opaque colours. Ink and the `keep` colours (default: the orb's) are
    never merged away; the rest merge closest-first."""
    a = unify_ink(np.array(im))
    im = Image.fromarray(a).copy()
    if ncolours(im) <= n:
        return im
    keep = [ORB_PAL[k] for k in 'yYgtT'] if keep is None else keep
    kept = np.zeros(a.shape[:2], bool)
    for c in keep:
        kept |= (a[..., :3] == c).all(-1)
    kept &= a[..., 3] > 0
    nk = len({tuple(v) for v in a[kept][:, :3]})
    m = (a[..., 3] > 0) & ~is_ink(a[..., :3]) & ~kept
    a = merge_palette(a, m, n - 1 - nk)
    return Image.fromarray(a).copy()


def unink(im, box, col):
    """Ink pixels inside box whose 4 neighbours are all opaque become `col` (a hand or face the
    reduction filled with outline ink); the ink rim stays as the outline."""
    a = np.array(im)
    x0, y0, x1, y1 = box
    src = a.copy()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if src[y, x, 3] and is_ink(src[y, x, :3]) and all(src[y + dy, x + dx, 3] for dx, dy in N4):
                a[y, x, :3] = col
    return Image.fromarray(a).copy()


def recolor(im, pairs):
    a = np.array(im)
    for f, t in pairs:
        m = (a[..., :3] == f).all(-1) & (a[..., 3] > 0)
        a[m, :3] = t
    return Image.fromarray(a).copy()


ORB_PAL = {'o': (40, 34, 46), 'y': (232, 184, 48), 'Y': (252, 224, 112), 'g': (120, 132, 148),
           't': (42, 148, 144), 'T': (28, 106, 108)}


def orb(im, x, y):
    """The game's capture orb (fx/orb_throw colours), 6x6 with its outline."""
    return put(im, x, y, ['.oooo.', 'oYyyyo', 'oggggo', 'ottTTo', 'oTTTTo', '.oooo.'], ORB_PAL)


def eyes(im, lx, rx, y, col=None, shine=(244, 246, 250)):
    """Two-pixel-tall eyes: dark pupil column with a highlight on the top-outer pixel."""
    px = im.load()
    c = tuple(INK) + (255,) if col is None else col
    for x in (lx, rx):
        px[x, y] = c
        px[x + 1, y] = c
        px[x, y + 1] = c
        px[x + 1, y + 1] = c
    px[lx + 1, y] = shine + (255,)
    px[rx + 1, y] = shine + (255,)
    return im


def face(im, cx, eye_y, top, bottom, hw, skin, shade, brow=None, eye_dx=2, mouth='smile', mouth_dy=4,
         hl=(250, 246, 240), taper=2, nose=True, mouth_col=None, keep=(), glasses=None):
    """Repaint a face the reduction smeared: rows top..bottom, interior columns cx-hw..cx+hw-1
    (the face's own rim stays), tapering by one pixel per row over the last `taper` rows.
    Eyes: 2x2 ink, highlight top-right, inner edges eye_dx from the centre line; brows in the
    hair colour a row above; a nose shade; mouth 'smile' / 'grin' (open, red) / 'calm'.
    `keep` = pixels (x, y) not to touch (glasses rims, beard)."""
    px = im.load()
    K = tuple(int(v) for v in INK) + (255,)
    if skin is None or shade is None or brow == 'auto':
        from collections import Counter
        box = [px[x, y] for y in range(top, bottom + 1) for x in range(cx - hw, cx + hw) if px[x, y][3]]
        skins = Counter(c for c in box if c[0] > 200 and 120 < c[1] < 230 and c[2] < 200 and c[0] > c[2] + 40)
        skin = skin or skins.most_common(1)[0][0][:3]
        if shade is None:
            allc = Counter(px[x, y] for y in range(im.height) for x in range(im.width) if px[x, y][3])
            ls = float(luma(np.array(skin[:3], float)))
            cand = [c for c in allc if c[0] >= c[1] >= c[2] and c[0] - c[2] > 50
                    and 0.55 * ls <= float(luma(np.array(c[:3], float))) <= 0.9 * ls]
            shade = max(cand, key=lambda c: float(luma(np.array(c[:3], float))))[:3] if cand else \
                tuple(int(v * 0.82) for v in skin[:3])
        if brow == 'auto':
            hair = Counter(px[x, y] for y in range(max(0, top - 3), top) for x in range(cx - hw, cx + hw)
                           if px[x, y][3] and not is_ink(np.array(px[x, y][:3])) and px[x, y][:3] != tuple(skin))
            brow = hair.most_common(1)[0][0][:3] if hair else None
    sk, sh = tuple(skin) + (255,), tuple(shade) + (255,)
    keep = set(keep)

    def setp(x, y, c):
        if (x, y) not in keep and px[x, y][3]:
            px[x, y] = c
    for y in range(top, bottom + 1):
        inset = max(0, y - (bottom - taper))
        for x in range(cx - hw + inset, cx + hw - inset):
            setp(x, y, sk)
    le, re = cx - eye_dx - 2, cx + eye_dx
    for x0 in (le, re):
        for dx in (0, 1):
            setp(x0 + dx, eye_y, K)
            setp(x0 + dx, eye_y + 1, K)
            if brow and not glasses:
                setp(x0 + dx, eye_y - 2, tuple(brow) + (255,))
        setp(x0 + 1, eye_y, tuple(hl) + (255,))
    if glasses:   # round rims one pixel around each eye, a bridge between them
        g = tuple(glasses) + (255,)
        for x0 in (le, re):
            for x in range(x0 - 1, x0 + 3):
                for y in (eye_y - 1, eye_y + 2):
                    if x0 - 1 < x < x0 + 2 or True:
                        setp(x, y, g) if (x not in (x0 - 1, x0 + 2)) else None
            for y in (eye_y, eye_y + 1):
                setp(x0 - 1, y, g)
                setp(x0 + 2, y, g)
        for x in range(le + 3, re - 1):
            setp(x, eye_y, g)
    if nose:
        setp(cx - 1, eye_y + 2 + (1 if glasses else 0), sh)
    my = eye_y + mouth_dy
    if mouth == 'smile':
        setp(cx - 2, my - 1, sh)
        setp(cx + 1, my - 1, sh)
        setp(cx - 1, my, K)
        setp(cx, my, K)
    elif mouth == 'grin':
        for x in range(cx - 2, cx + 2):
            setp(x, my, K)
        setp(cx - 1, my + 1, tuple(mouth_col or (220, 80, 80)) + (255,))
        setp(cx, my + 1, tuple(mouth_col or (220, 80, 80)) + (255,))
    elif mouth == 'calm':
        setp(cx - 1, my, sh)
        setp(cx, my, sh)
    return im   # mouth == 'none': face2 draws it


def face2(im, cx, eye_y, top, bottom, hw, eyes='round', brows='flat', mouth='smile', age=False,
          lashes=False, glasses=None, eye_dx=1, mouth_dy=4, taper=2, skin=None, shade=None, brow=None,
          hl=(250, 246, 240), red=(214, 76, 70), keep=(), nose=True, beard=None, beard_from=None):
    """Round 2 faces: the expression varies per character.
    eyes:  round (2x2 + highlight) | closed (happy arcs) | narrow (calm/serene 2x1 lids) | wink
           (left round, right closed) | focus (2x2, the lid row in brow colour pulled in)
    brows: flat | raised (one brow a row higher: a smirk) | arch (both high: surprise) |
           furrow (inner ends down: focus/anger) | none
    mouth: smile | grin (open, teeth row) | smirk (one corner up) | open (an 'o': surprise/delight)
           | calm (two shade pixels) | pout | none
    age:   a shade line under each eye and a cheek crease (older characters)
    beard: colour painted from row beard_from to bottom over the chin (groomed, not ink)"""
    face(im, cx, eye_y, top, bottom, hw, skin, shade, brow=None, eye_dx=eye_dx, mouth='none',
         hl=hl, taper=taper, nose=nose, keep=keep, glasses=glasses, mouth_dy=mouth_dy)
    px = im.load()
    K = tuple(int(v) for v in INK) + (255,)
    keep = set(keep)
    sk = px[cx - 1, top + 1] if px[cx - 1, top + 1][3] else px[cx, eye_y + 2]

    def setp(x, y, c):
        if (x, y) not in keep and 0 <= x < im.width and 0 <= y < im.height and px[x, y][3]:
            px[x, y] = c if len(c) == 4 else tuple(c) + (255,)
    from collections import Counter
    if shade is None:
        shade_c = px[cx - 1, eye_y + 2]
    else:
        shade_c = tuple(shade) + (255,)
    if brow is None:
        hair = Counter(px[x, y] for y in range(max(0, top - 3), top) for x in range(cx - hw, cx + hw)
                       if px[x, y][3] and not is_ink(np.array(px[x, y][:3])) and px[x, y] != sk)
        brow = hair.most_common(1)[0][0][:3] if hair else tuple(int(v) for v in INK)
    B = tuple(brow) + (255,)
    le, re = cx - eye_dx - 2, cx + eye_dx

    if eyes == 'closed':
        for x0 in (le, re):
            for dx in (0, 1):
                setp(x0 + dx, eye_y, K)
                setp(x0 + dx, eye_y + 1, sk)
    elif eyes == 'narrow':
        for x0 in (le, re):
            for dx in (0, 1):
                setp(x0 + dx, eye_y, B if glasses is None else K)
                setp(x0 + dx, eye_y + 1, K)
    elif eyes == 'wink':
        for dx in (0, 1):
            setp(re + dx, eye_y, sk)
            setp(re + dx, eye_y + 1, K)
    elif eyes == 'focus':
        for x0 in (le, re):
            setp(x0 + 1, eye_y, K)
    elif eyes == 'squint':      # smiling crinkle: a dark lower lid line, crow's foot in shade
        for x0 in (le, re):
            for dx in (0, 1):
                setp(x0 + dx, eye_y, sk)
                setp(x0 + dx, eye_y + 1, K)
            setp(x0 - 1 if x0 == le else x0 + 2, eye_y + 1, shade_c)
    elif eyes == 'wide':        # surprise / delight: 3 px tall, highlight on top
        for x0 in (le, re):
            for dx in (0, 1):
                setp(x0 + dx, eye_y - 1, K)
            setp(x0 + 1, eye_y - 1, tuple(hl) + (255,))
            setp(x0 + 1, eye_y, K)
    elif eyes == 'bored':       # heavy lids: shade lid over a dark lower half
        for x0 in (le, re):
            for dx in (0, 1):
                setp(x0 + dx, eye_y, shade_c)
                setp(x0 + dx, eye_y + 1, K)
    if lashes and glasses is None:
        setp(le - 1, eye_y, K)
        setp(re + 2, eye_y, K)
    if glasses is None and brows != 'none':
        by = eye_y - 2
        for x0, side in ((le, 'l'), (re, 'r')):
            y = by - (1 if (brows == 'arch' or (brows == 'raised' and side == 'r')) else 0)
            setp(x0, y, B)
            setp(x0 + 1, y, B)
            if brows == 'furrow':
                inner = x0 + 1 if side == 'l' else x0
                setp(inner, y + 1, B)
    if age:
        setp(le, eye_y + 2, shade_c)
        setp(re + 1, eye_y + 2, shade_c)
        setp(cx - hw + 1, eye_y + 3, shade_c)
        setp(cx + hw - 2, eye_y + 3, shade_c)
    my = eye_y + mouth_dy
    if beard and beard_from is not None:
        for y in range(beard_from, bottom + 2):
            inset = max(0, y - (bottom - taper))
            for x in range(cx - hw + inset, cx + hw - inset):
                if px[x, y][3] and px[x, y] not in (K,):
                    setp(x, y, beard)
    R = tuple(red) + (255,)
    if mouth == 'smile':
        setp(cx - 2, my - 1, shade_c)
        setp(cx + 1, my - 1, shade_c)
        setp(cx - 1, my, K)
        setp(cx, my, K)
    elif mouth == 'grin':
        for x in range(cx - 2, cx + 2):
            setp(x, my, K)
        setp(cx - 1, my + 1, R)
        setp(cx, my + 1, R)
    elif mouth == 'smirk':
        setp(cx - 1, my, K)
        setp(cx, my, K)
        setp(cx + 1, my - 1, K)
    elif mouth == 'open':
        setp(cx - 1, my, K)
        setp(cx, my, K)
        setp(cx - 1, my + 1, R)
        setp(cx, my + 1, K)
    elif mouth == 'calm':
        setp(cx - 1, my, shade_c)
        setp(cx, my, shade_c)
    elif mouth == 'shout':
        for x in range(cx - 2, cx + 2):
            setp(x, my, K)
            setp(x, my + 1, R if cx - 2 < x < cx + 1 else K)
    elif mouth == 'gentle':
        setp(cx - 2, my, shade_c)
        setp(cx - 1, my, K)
        setp(cx, my, K)
        setp(cx + 1, my, shade_c)
    elif mouth == 'pout':
        setp(cx - 1, my, R)
        setp(cx, my, K)
    return im


def guess_face(im, ymax=None):
    """Round 2 helper: (cx, eye_y, top, bottom, hw) for the skin blob nearest the head top.
    A suggestion only; every face is still checked on a grid."""
    a = np.array(im).astype(int)
    bb = im.getbbox()
    head_top = bb[1]
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    sk = (al > 0) & (r > 190) & (g > 110) & (g < 235) & (b < 200) & (r > b + 40)
    ymax = ymax or head_top + 24
    sk[ymax:] = False
    seen = np.zeros_like(sk)
    best, bscore = None, -1
    for y0, x0 in zip(*np.nonzero(sk)):
        if seen[y0, x0]:
            continue
        stack, comp = [(y0, x0)], []
        seen[y0, x0] = True
        while stack:
            y, x = stack.pop()
            comp.append((y, x))
            for dx, dy in N4:
                Y, X = y + dy, x + dx
                if 0 <= Y < sk.shape[0] and 0 <= X < sk.shape[1] and sk[Y, X] and not seen[Y, X]:
                    seen[Y, X] = True
                    stack.append((Y, X))
        ys = [c[0] for c in comp]
        if len(comp) < 12:
            continue
        score = len(comp) - 6 * (min(ys) - head_top)
        if score > bscore:
            best, bscore = comp, score
    if not best:
        return None
    ys = np.array([c[0] for c in best])
    xs = np.array([c[1] for c in best])
    top = int(ys.min())
    bottom = int(min(ys.max(), top + 10))
    mid = top + (bottom - top) // 2
    row = xs[ys == mid] if (ys == mid).any() else xs
    cx = int(round((row.min() + row.max() + 1) / 2))
    hw = int(max(3, min(5, (row.max() - row.min() + 1) // 2)))
    eye = top + max(2, round((bottom - top) * 0.33))
    return cx, eye, top, bottom, hw


def find_face(im, ymax=26):
    """Bounding box of the largest skin-coloured blob in the top rows (the face), for auto_face."""
    a = np.array(im).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    sk = (al > 0) & (r > 190) & (g > 110) & (g < 235) & (b < 200) & (r > b + 40)
    sk[ymax:] = False
    seen = np.zeros_like(sk)
    best = []
    for y0, x0 in zip(*np.nonzero(sk)):
        if seen[y0, x0]:
            continue
        stack, comp = [(y0, x0)], []
        seen[y0, x0] = True
        while stack:
            y, x = stack.pop()
            comp.append((y, x))
            for dx, dy in N4:
                Y, X = y + dy, x + dx
                if 0 <= Y < sk.shape[0] and 0 <= X < sk.shape[1] and sk[Y, X] and not seen[Y, X]:
                    seen[Y, X] = True
                    stack.append((Y, X))
        if len(comp) > len(best):
            best = comp
    if not best:
        return None
    ys, xs = zip(*best)
    return min(xs), min(ys), max(xs), max(ys)


def auto_face(im, dx=0, dy=0, ymax=26, eye=None, **kw):
    """face() with geometry from the skin blob: centre column, top/bottom, eye row ~40% down."""
    x0, y0, x1, y1 = find_face(im, ymax)
    w = x1 - x0 + 1
    cx = (x0 + x1 + 1) // 2 + dx
    hw = max(3, min(5, (w - 1) // 2))
    top, bottom = y0 + dy, y1
    ey = eye if eye is not None else top + max(2, round((bottom - top) * 0.33))
    kw.setdefault('eye_dx', 1 if hw <= 4 else 2)
    kw.setdefault('brow', 'auto')
    return face(im, cx, ey, top, min(bottom, ey + 6), hw, kw.pop('skin', None), kw.pop('shade', None), **kw)


# ------------------------------------------------------------------ per sprite ----------
def source(key):
    for d in (SRC2, ARCHIVE):
        p = os.path.join(d, key + '.png')
        if os.path.exists(p):
            return Image.open(p).convert('RGBA')
    return None


EDITS = {}


def edit(*keys):
    def deco(fn):
        for k in keys:
            EDITS[k] = fn
        return fn
    return deco


def standard(im, cx=None, neck=None, hips=None, legs=2, shoulders=0, feet=1):
    """The shared reshaping: widen the shoulders (from the neck line) and the stance (from
    the hips), grow the shoes. Coordinates are per sprite (measured at 4x)."""
    bb = im.getbbox()
    cx = cx if cx is not None else (bb[0] + bb[2]) // 2
    if shoulders and neck is not None:
        im = widen(im, cx, neck, shoulders, (hips - 1) if hips else None)
        if hips:
            # the legs below move with the hips so the body stays one piece
            im = widen(im, cx, hips, shoulders)
    if legs and hips is not None:
        im = widen(im, cx, hips, legs)
    if feet:
        im = bigger_feet(im, rows=3, grow=feet, cx=cx + (shoulders + legs) // 2)
    return im


def build_one(key):
    import trainers2_edits  # noqa: F401  (registers EDITS)
    import trainers2_r2  # noqa: F401  (round 2 replaces round-1 builds key by key)
    import trainers2_r3  # noqa: F401  (round 3 replaces round 2 key by key)
    fn = EDITS.get(key)
    if fn:
        im = fn()
        # round 4: no ink left on outer edges (clean-only portraits and the back sheet excepted)
        return im if key in ('karpathy_front', 'prof_front', 'trainer_back') else edge_tint(im)
    im = source(key)
    return None if im is None else cap(clean(im))


# Every battle-trainer file this pass owns (the archive dir is shared with the creature passes).
KEYS = ['ace_f_front', 'ace_m_front', 'admin_margin_front', 'bengio_front', 'commuter_f_front', 'commuter_m_front',
        'director_norm_front', 'engineer_front', 'hiker_front', 'hinton_front', 'howard_front',
        'ioffe_front', 'kaiming_front', 'karpathy_front', 'kid_scientist_front', 'leader_rumelhart_front',
        'leader_shannon_front', 'li_front', 'ninja_student_front', 'overfit_admin_front',
        'overfit_grunt_f_front', 'overfit_grunt_m_front', 'player_front', 'prof_front', 'radford_front',
        'rival_front', 'rumelhart_front', 'russell_front', 'scholar_front', 'sennrich_front',
        'sensei_cmp_front', 'shannon_front', 'tess_front', 'trainer_back', 'trainer_f_front',
        'trainer_m_front', 'turing_front', 'vandenoord_front', 'vaswani_front', 'yilong_front']


def keys():
    return list(KEYS)


def build(only=None):
    out = {}
    for k in only or keys():
        im = build_one(k)
        if im is None:
            continue
        save(im, SPRITES, 'battle', k + '.png')
        im.save(os.path.join(PINNED, k + '.png'))
        out[k] = im
    return out


if __name__ == '__main__':
    b = build(sys.argv[1:] or None)
    for k, im in b.items():
        print(k, im.size, ncolours(im), 'colours')


def back_from_gen(height=64):
    """trainer_back: the generated 4-frame strip reduced in ONE pass (so every frame shares one scale),
    split on the empty columns, each frame placed feet-down and aligned on its hips' centre."""
    import mons2 as M2
    import battle
    p = os.path.join(GEN_RAW, 'spr2_trainer_back.png')
    src = M2.load(p)
    a0 = np.array(src)
    bb = src.getbbox()
    s = height / (bb[3] - bb[1])
    arr = M2.reduce_mode(src, round((bb[2] - bb[0]) * s) + 2, height, colors=16, line_w=1.0, contrast=1.0, min_island=3)
    strip = np.array(battle.solid_outline(Image.fromarray(arr)))
    col = strip[..., 3].sum(0) > 0
    runs, x = [], 0
    while x < len(col):
        if col[x]:
            st = x
            while x < len(col) and col[x]:
                x += 1
            runs.append([st, x])
        x += 1
    while len(runs) > 4:
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = int(np.argmin(gaps))
        runs[i] = [runs[i][0], runs[i + 1][1]]
        del runs[i + 1]
    sheet = Image.new('RGBA', (256, 64), (0, 0, 0, 0))
    for i, (x0, x1) in enumerate(runs):
        fr = strip[:, x0:x1]
        H = fr.shape[0]
        hips = np.nonzero(fr[H - 1, :, 3])[0]
        cxf = (hips.min() + hips.max()) / 2 if len(hips) else fr.shape[1] / 2
        im = Image.fromarray(fr).copy()
        dx = round(32 - cxf)
        sheet.alpha_composite(im, (i * 64 + max(0, dx), 64 - H)) if dx >= 0 else \
            sheet.alpha_composite(im.crop((-dx, 0, im.width, H)), (i * 64, 64 - H))
    return sheet


def remap_ramp(im, pred, ramp, box=None):
    """Round 3 recolour: every distinct colour matching pred(r, g, b) (inside box, if given) is
    mapped by brightness rank onto `ramp` (dark -> light), so a material changes colour but keeps
    its shading. Used to match battle and map colours (skin, hair, coats)."""
    a = np.array(im)
    H, W = a.shape[:2]
    x0, y0, x1, y1 = box or (0, 0, W - 1, H - 1)
    sel = np.zeros((H, W), bool)
    sub = a[y0:y1 + 1, x0:x1 + 1]
    r, g, b = (sub[..., i].astype(int) for i in range(3))
    sel[y0:y1 + 1, x0:x1 + 1] = (sub[..., 3] > 0) & pred(r, g, b) & ~is_ink(sub[..., :3])
    cols = sorted({tuple(int(v) for v in a[y, x, :3]) for y, x in zip(*np.nonzero(sel))},
                  key=lambda c: float(luma(np.array(c, float))))
    if not cols:
        return im
    n = len(ramp)
    lum = [float(luma(np.array(c, float))) for c in cols]
    lo, hi = min(lum), max(lum)
    m = {}
    for c, l in zip(cols, lum):
        k = 0 if hi == lo else int(round((l - lo) / (hi - lo) * (n - 1)))
        m[c] = tuple(ramp[k])
    for y, x in zip(*np.nonzero(sel)):
        a[y, x, :3] = m[tuple(int(v) for v in a[y, x, :3])]
    return Image.fromarray(a).copy()


def is_skin(r, g, b):
    return (r > 150) & (g > 90) & (g < 235) & (b < 200) & (r > b + 35) & (r >= g)


def edge_tint(im, ground_rows=2, radius=2):
    """Round 4: any outer-edge pixel still in ink takes a darker tone of the nearest material within
    `radius` px (thick generated outlines left ink two pixels deep), snapped to the nearest colour already
    in the sprite that is darker than that material, so the palette does not grow."""
    a = np.array(im)
    H, W = a.shape[:2]
    edge = outline_mask(a)
    op = a[..., 3] > 0
    pal = [tuple(int(v) for v in c) for c in np.unique(a[op][:, :3], axis=0)]
    pal = [c for c in pal if not is_ink(np.array(c))]
    lp = oklab(np.array(pal, float))
    out = a.copy()
    for y, x in zip(*np.nonzero(edge)):
        if y >= H - ground_rows or not is_ink(a[y, x, :3]):
            continue
        best = None
        for r in range(1, radius + 1):
            cand = [tuple(int(v) for v in a[Y, X, :3]) for Y in range(max(0, y - r), min(H, y + r + 1))
                    for X in range(max(0, x - r), min(W, x + r + 1))
                    if op[Y, X] and not is_ink(a[Y, X, :3])]
            if cand:
                best = max(set(cand), key=cand.count)
                break
        if best is None:
            continue
        lb = float(luma(np.array(best, float)))
        t = tone_for(best) if lb >= 75 else np.clip(np.asarray(best, float) * 0.74 + np.array([0, 0, 6]), 0, 255)
        lt = oklab(np.asarray(t, float)[None])[0]
        ok = [i for i, c in enumerate(pal) if float(luma(np.array(c, float))) <= max(lb - 10, 55)]
        if not ok:
            continue
        j = min(ok, key=lambda i: ((lp[i] - lt) ** 2).sum())
        out[y, x, :3] = pal[j]
    return Image.fromarray(out).copy()
