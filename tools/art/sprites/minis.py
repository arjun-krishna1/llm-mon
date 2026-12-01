"""Whole-creature menu minis (sprite overhaul 2, SPR-C2 round 2).

    python3 tools/art/sprites/minis.py            # all creatures -> mons/<id>_icon.png + _face.png
    python3 tools/art/sprites/minis.py glm grok

The menus need a purpose-drawn mini sprite of the WHOLE creature, not a crop of the
64px head (a crop is a mosaic of body fragments). Each mini is made from the final
front sprite:

  1. segment the body into its K dominant colour regions (OKLab k-means; the sprite's
     own outline ring is ignored),
  2. reduce the whole body into the box with a REGION-MAJORITY downscale: every mini
     pixel takes the region that covers most of its source block, so shapes stay
     solid instead of averaging into mud; the darkest region (eyes, pupils) wins a
     block it covers by a quarter, so faces survive,
  3. drop single-pixel specks, add a 1-px COLOURED outline outside the body (a dark,
     cooler tone of the region it borders; darker along the bottom),
  4. cap at MAX_COLORS colours, then apply hand-placed pixels from FIX.

mons/<id>_icon.png  32x16: two 16x16 frames (frame 1 = 1px higher), body box 14x14,
                    used by the PromptDex list, the storage box, the nickname prompt.
mons/<id>_face.png  20x20 party-menu mini (body box 18x18), transparent background.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import clean2 as C  # noqa: E402
from common import SPRITES, save  # noqa: E402

MONS = os.path.join(SPRITES, 'mons')
MAX_COLORS = 8
K = 5
PARTY = 20

# per-species options: k (regions), crop (x0, y0, x1, y1) in front px to drop far
# appendages (long tails / floating motifs) before the reduction, eye weight
OPTS = {}
# hand-placed pixels per species and size: {(sid, size): {(x, y): rgb}}
FIX = {}


def ids():
    return sorted(os.path.basename(f)[:-len('_front.png')] for f in glob.glob(os.path.join(MONS, '*_front.png')))


def regions(a, m, k):
    """Label opaque pixels into k colour regions (OKLab k-means, sprite edge ignored)."""
    e = C.edge_mask(a)
    inner = m & ~e
    src = inner if inner.sum() > 20 else m
    cols, inv, cnt = np.unique(a[src][:, :3], axis=0, return_inverse=True, return_counts=True)
    P = C.to_oklab(cols.astype(float))
    Cc, lab = C._kmeans_lab(P, cnt.astype(float), min(k, len(cols)))
    allP = C.to_oklab(a[m][:, :3].astype(float))
    L = np.full(m.shape, -1)
    L[m] = ((allP[:, None, :] - Cc[None]) ** 2).sum(-1).argmin(1)
    # palette = the commonest real colour of each region (no averaged mud)
    pal = []
    for j in range(len(Cc)):
        sel = (L == j) & src
        if not sel.any():
            sel = L == j
        if not sel.any():
            pal.append((0, 0, 0))
            continue
        c, n = np.unique(a[sel][:, :3], axis=0, return_counts=True)
        pal.append(tuple(int(v) for v in c[int(np.argmax(n))]))
    return L, pal, e


def mini(sid, size, box=None):
    o = OPTS.get(sid, {})
    im = Image.open(os.path.join(MONS, sid + '_front.png')).convert('RGBA')
    a = np.array(im)
    a[..., 3] = np.where(a[..., 3] > 127, 255, 0)
    if o.get('crop'):
        x0, y0, x1, y1 = o['crop']
        keep = np.zeros(a.shape[:2], bool)
        keep[y0:y1, x0:x1] = True
        a[~keep] = 0
    m = a[..., 3] > 0
    ys, xs = np.nonzero(m)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    m = a[..., 3] > 0
    H, W = m.shape
    L, pal, e = regions(a, m, o.get('k', K))
    lum = [C.lum(c) for c in pal]
    dark = int(np.argmin(lum))
    bw = box or size - 2
    s = min(bw / W, bw / H)
    tw, th = max(1, round(W * s)), max(1, round(H * s))
    xs_ = np.linspace(0, W, tw + 1)
    ys_ = np.linspace(0, H, th + 1)
    out = np.full((th, tw), -1)
    for y in range(th):
        y0, y1 = int(ys_[y]), max(int(ys_[y]) + 1, int(round(ys_[y + 1])))
        for x in range(tw):
            x0, x1 = int(xs_[x]), max(int(xs_[x]) + 1, int(round(xs_[x + 1])))
            blk = m[y0:y1, x0:x1]
            if blk.mean() < o.get('cov', 0.4):
                continue
            lab = L[y0:y1, x0:x1][blk]
            w = np.where(e[y0:y1, x0:x1][blk], 0.25, 1.0)
            votes = np.bincount(lab, weights=w, minlength=len(pal))
            if votes.sum() == 0:
                votes = np.bincount(lab, minlength=len(pal)).astype(float)
            inner_dark = ((lab == dark) & ~e[y0:y1, x0:x1][blk]).sum()
            if inner_dark >= o.get('eye', 0.25) * blk.size and lum[dark] < 110:
                out[y, x] = dark
            else:
                out[y, x] = int(np.argmax(votes))
    # specks: clusters of <= 2 px of a region (any region but the eye ink) take the
    # region that surrounds them; eyes are re-placed below from the front's own eyes
    for _ in range(3):
        nxt = out.copy()
        seen = np.zeros_like(out, bool)
        for y in range(th):
            for x in range(tw):
                c = out[y, x]
                if c < 0 or seen[y, x]:
                    continue
                comp, st = [], [(y, x)]
                seen[y, x] = True
                while st:
                    yy, xx = st.pop()
                    comp.append((yy, xx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        Y, X = yy + dy, xx + dx
                        if 0 <= Y < th and 0 <= X < tw and not seen[Y, X] and out[Y, X] == c:
                            seen[Y, X] = True
                            st.append((Y, X))
                if len(comp) > 2:
                    continue
                nb = [out[yy + dy, xx + dx] for yy, xx in comp for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                      if 0 <= yy + dy < th and 0 <= xx + dx < tw and out[yy + dy, xx + dx] >= 0 and out[yy + dy, xx + dx] != c]
                if len(nb) >= 3:
                    v = max(set(nb), key=nb.count)
                    for yy, xx in comp:
                        nxt[yy, xx] = v
        out = nxt
    # lone dark pixels on the silhouette edge are outline debris, not eyes
    body = out >= 0
    pad = np.pad(body, 1)
    edge = body & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    res = np.zeros((size, size, 4), np.uint8)
    ox = (size - tw) // 2
    oy = size - 1 - th if o.get('bottom', True) else (size - th) // 2
    for y in range(th):
        for x in range(tw):
            c = out[y, x]
            if c < 0:
                continue
            if c == dark and edge[y, x]:
                nb = [out[y + dy, x + dx] for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                      if 0 <= y + dy < th and 0 <= x + dx < tw and out[y + dy, x + dx] >= 0 and out[y + dy, x + dx] != dark]
                if nb:
                    c = max(set(nb), key=nb.count)
            res[oy + y, ox + x, :3] = pal[c]
            res[oy + y, ox + x, 3] = 255
    # eyes: the front's own eyes (dark enclosed clusters near the head centre), mapped
    # into the mini and redrawn as solid dark blocks with a glint
    for (ey, ex, eh, ew), col in eyes_of(sid, a, xs.min(), ys.min()):
        my, mx = oy + int(ey * s), ox + int(ex * s)
        h2 = 2 if size >= 20 else (2 if eh * s >= 1.2 else 1)
        w2 = 2 if size >= 20 and ew * s >= 1.0 else 1
        for yy in range(my, my + h2):
            for xx in range(mx, mx + w2):
                if 0 <= yy < size and 0 <= xx < size and res[yy, xx, 3]:
                    res[yy, xx, :3] = col
        if size >= 20 and 0 <= my < size and 0 <= mx < size and res[my, mx, 3]:
            res[my, mx, :3] = (255, 255, 255)
    img = outline(Image.fromarray(res))
    img = C.merge_to(img, n=MAX_COLORS, keep=[pal[dark]])
    if (sid, size) in FIX:
        img = C.put(img, FIX[(sid, size)])
    return img


EYES = {}   # sid -> list of (y, x) eye top-left in FRONT pixels (overrides the detection)


def eyes_of(sid, a, x0, y0):
    """Eyes in the cropped front `a` (offset x0, y0 from the 64px front): returns
    [((y, x, h, w), rgb)] in cropped-front pixels."""
    import faces
    m = a[..., 3] > 0
    H, W = m.shape
    if sid in EYES:
        res = []
        for ey, ex in EYES[sid]:
            yy, xx = ey - y0, ex - x0
            if 0 <= yy < H and 0 <= xx < W:
                c = tuple(int(v) for v in a[yy, xx, :3])
                if C.lum(c) > 120:
                    c = (52, 30, 48)
                res.append(((yy, xx, 2, 2), c))
        return res
    full = np.zeros((64, 64, 4), np.uint8)
    full[y0:y0 + H, x0:x0 + W] = a
    if sid in faces.HEAD:
        cx, cy = faces.HEAD[sid]
    else:
        wx, wy = faces.auto_window(Image.fromarray(full))
        cx, cy = wx + 11, wy + 11
    L = full[..., :3].astype(float) @ np.array([0.3, 0.55, 0.15])
    op = full[..., 3] > 0
    win = np.zeros_like(op)
    win[max(0, cy - 9):cy + 9, max(0, cx - 10):cx + 10] = True
    if not (op & win).any():
        return []
    med = np.median(L[op & win])
    pad = np.pad(op, 1)
    enclosed = op & pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
    darkm = enclosed & win & (L < min(med - 55, 120))
    lab, sizes = C.components(darkm, 4)
    cand = []
    for i, n in enumerate(sizes):
        if not i or n < 2 or n > 14:
            continue
        yy, xx = np.nonzero(lab == i)
        h, w = yy.max() - yy.min() + 1, xx.max() - xx.min() + 1
        if w > 4 or h > 5:
            continue
        d = (yy.mean() - cy) ** 2 + (xx.mean() - cx) ** 2
        col = tuple(int(v) for v in full[yy[0], xx[0], :3])
        cand.append((d, (yy.min() - y0, xx.min() - x0, h, w), col))
    cand.sort()
    return [(b, c) for _, b, c in cand[:2]]


def outline(im):
    """1-px coloured outline OUTSIDE the body: dark cooler tone of the bordering colour,
    a step darker where the outline is below the body (ground side)."""
    a = np.array(im)
    m = a[..., 3] > 0
    H, W = m.shape
    out = a.copy()
    for y in range(H):
        for x in range(W):
            if m[y, x]:
                continue
            nb = [(y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                  if 0 <= y + dy < H and 0 <= x + dx < W and m[y + dy, x + dx]]
            if not nb:
                continue
            cols = [tuple(int(v) for v in a[p][:3]) for p in nb]
            mat = max(cols, key=lambda c: C.lum(c))   # the lighter neighbour = the material
            below = y > 0 and m[y - 1, x]
            t = C.shade(mat, dl=-0.42 if below else -0.32, hue=0.5, chroma=0.9)
            if C.lum(t) > 95:
                t = C.shade(mat, dl=-0.5, hue=0.5, chroma=0.9)
            out[y, x, :3] = t
            out[y, x, 3] = 255
    return Image.fromarray(out)


def icon_sheet(sid):
    a = mini(sid, 16)
    b = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    b.paste(a.crop((0, 1, 16, 16)), (0, 0))
    sheet = Image.new('RGBA', (32, 16), (0, 0, 0, 0))
    sheet.paste(a, (0, 0))
    sheet.paste(b, (16, 0))
    return sheet


def build(only=None):
    res = {}
    for sid in ids():
        if only and sid not in only:
            continue
        save(icon_sheet(sid), SPRITES, 'mons', sid + '_icon.png')
        save(mini(sid, PARTY), SPRITES, 'mons', sid + '_face.png')
        res[sid] = True
    return res


if __name__ == '__main__':
    print(len(build(sys.argv[1:] or None)), 'minis')
