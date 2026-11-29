"""Battle art: battle/bg_grass.png, platforms, trainer back/fronts, prof portrait.

Generated sources (tools/art/gen/raw/spr_*.png) are pixelized with the shared
tools/art/gen/pixelize.py and then cleaned/palette-snapped here.
"""
import math
import os

import numpy as np
from PIL import Image, ImageFilter

from common import P, OUT, ROOT, SPRITES, new, save, put, rect, hline, nearest, all_palette_colours

GEN_RAW = os.path.join(ROOT, 'tools', 'art', 'gen', 'raw')
import sys  # noqa: E402
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
from gen.pixelize import pixelize  # noqa: E402

PALETTE = [c[:3] for c in all_palette_colours()]


def raw(name):
    p = os.path.join(GEN_RAW, name + '.png')
    return p if os.path.exists(p) else None


def _oklab(rgb):
    c = np.asarray(rgb, float) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                   [0.2119034982, 0.6806995451, 0.1073969566],
                   [0.0883024619, 0.2817188376, 0.6299787005]])
    M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468],
                   [1.9779984951, -2.4285922050, 0.4505937099],
                   [0.0259040371, 0.7827717662, -0.8086757660]])
    lms = np.cbrt(c @ M1.T)
    return lms @ M2.T


def snap_img(im, cols=None, chroma_w=1.6):
    """Snap every colour to the nearest palette entry in OKLab (hue-aware, so
    an olive sweater stays green instead of collapsing to grey)."""
    cols = cols or PALETTE
    a = np.array(im.convert('RGBA'))
    flat = a[..., :3].reshape(-1, 3).astype(int)
    uniq, inv = np.unique(flat, axis=0, return_inverse=True)
    pc = np.array(cols)
    lu, lp = _oklab(uniq), _oklab(pc)
    w = np.array([1.0, chroma_w, chroma_w])
    d = (((lu[:, None, :] - lp[None, :, :]) * w) ** 2).sum(-1)
    mapped = pc[d.argmin(1)]
    a[..., :3] = mapped[inv.reshape(-1)].reshape(a.shape[:2] + (3,))
    return Image.fromarray(a)


def clean_specks(im):
    """Replace single pixels that differ from all 4 neighbours (which agree)
    with the neighbours' colour: removes quantisation salt-and-pepper."""
    a = np.array(im)
    H, W = a.shape[:2]
    out = a.copy()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            n = [tuple(a[y - 1, x]), tuple(a[y + 1, x]), tuple(a[y, x - 1]), tuple(a[y, x + 1])]
            c = tuple(a[y, x])
            best = max(set(n), key=n.count)
            if c not in n and n.count(best) >= 3:
                out[y, x] = best
    return Image.fromarray(out)


# ------------------------------------------------------------- bg_grass ---

def cloud(im, x, y, w):
    """Small GBA-style cumulus: white puffs with a pale-blue underside."""
    h = max(4, w // 3)
    puffs = [(x + w * 0.25, y + h * 0.55, w * 0.22), (x + w * 0.5, y + h * 0.4, w * 0.28),
             (x + w * 0.75, y + h * 0.6, w * 0.2)]
    for yy in range(int(y - h), int(y + h + 2)):
        for xx in range(int(x - 2), int(x + w + 2)):
            inside = any((xx - cx) ** 2 + ((yy - cy) * 1.6) ** 2 <= r * r for cx, cy, r in puffs)
            if inside and yy <= y + h * 0.9:
                c = P.WHITE[3] if yy < y + h * 0.5 else P.WHITE[2] if yy < y + h * 0.75 else P.SKY[2]
                put(im, xx, yy, c)


def bg_grass():
    """Sky (banded, code-drawn clouds) + generated tree line / meadow."""
    im = new(240, 112, P.SKY[1])
    # banded sky: darker at the top, lighter toward the horizon (dithered seams)
    bands = [(0, P.SKY[0]), (18, P.SKY[1]), (36, P.SKY[2])]
    for y in range(112):
        c = bands[0][1]
        for y0, col in bands:
            if y >= y0:
                c = col
        for x in range(240):
            put(im, x, y, c)
        for y0, col in bands[1:]:
            if y == y0 - 1:
                for x in range(0, 240, 2):
                    put(im, x + (y % 2), y, col)
    for x, y, w in ((18, 10, 30), (92, 20, 18), (160, 6, 36), (212, 24, 16)):
        cloud(im, x, y, w)
    p = raw('spr_bg_grass')
    if p:
        src = Image.open(p).convert('RGB')
        w, h = src.size
        top = int(h * 0.15)
        src = src.crop((0, top, w, h))
        g = src.resize((240, 112), Image.BOX).filter(ImageFilter.ModeFilter(3))
        a = np.array(g).astype(int)
        r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]
        sky = (b_ > g_ + 15) & (b_ > r_ + 40)
        # everything from the first non-sky row of each column downward is land
        land = np.zeros_like(sky)
        for x in range(240):
            col = ~sky[:, x]
            ys = np.nonzero(col[20:])[0]
            if len(ys):
                land[20 + ys[0]:, x] = True
        q = g.quantize(16, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGBA')
        q = snap_img(q, [c[:3] for c in (P.GRASS + P.TALL_GRASS + P.TREE + [P.SKY[0], P.WATER[1], P.ROOF_BLUE[3]])])
        q = clean_specks(q)
        qa = np.array(q)
        ia = np.array(im)
        ia[land] = qa[land]
        im = Image.fromarray(ia)
    return im


# ------------------------------------------------------------ platforms ---

def platform(w=128, h=32, kind='enemy'):
    """Oval grass pad (GBA style): light top, darker rim, dark underside lip."""
    im = new(w, h)
    cx, cy = (w - 1) / 2, (h - 1) / 2 - 2
    rx, ry = w / 2 - 1, h / 2 - 4
    g = P.GRASS
    for y in range(h):
        for x in range(w):
            dx, dy = (x - cx) / rx, (y - cy) / ry
            d = dx * dx + dy * dy
            lip = ((x - cx) / rx) ** 2 + ((y - cy - 3) / ry) ** 2
            if d <= 1.0:
                # top surface: concentric light ramp + subtle texture
                if d > 0.80:
                    c = g[1]
                elif d > 0.45:
                    c = g[2]
                else:
                    c = g[3] if (y < cy - ry * 0.15) else g[2]
                # dithered tufts
                if 0.2 < d < 0.8 and (x * 7 + y * 13) % 23 == 0:
                    c = g[1]
                if d < 0.6 and (x * 5 + y * 11) % 29 == 0:
                    c = g[3]
                put(im, x, y, c)
            elif lip <= 1.0 and y > cy:
                put(im, x, y, P.TALL_GRASS[0] if lip > 0.9 or y > cy + ry + 1 else P.TALL_GRASS[1])
    # outline only the lower half (soft top edge like GBA pads)
    a = np.array(im)
    m = a[..., 3] > 0
    out = a.copy()
    H, W = m.shape
    for y in range(H):
        for x in range(W):
            if m[y, x]:
                continue
            nb = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            if any(0 <= xx < W and 0 <= yy < H and m[yy, xx] for xx, yy in nb) and y > cy - 2:
                out[y, x] = P.TALL_GRASS[0]
    return Image.fromarray(out)


# -------------------------------------------------------- trainer sprites --

def defringe(spr):
    """Kill magenta-tinted edge pixels left over from the keyed background."""
    a = np.array(spr).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 0) & (r - g > 45) & (b - g > 45)
    a[m, :3] = P.OUTLINE[:3]
    return Image.fromarray(a.astype(np.uint8))


def lift_skin(spr, k=1.12):
    """Generated faces come out a bit dark/pink after reduction; lift warm
    mid-tones so they land on the palette's light skin ramp."""
    a = np.array(spr).astype(float)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 0) & (r > 170) & (r > g + 25) & (g > b - 10) & (r - b > 40) & (r - b < 130)
    a[m, :3] = np.clip(a[m, :3] * k + np.array([4, 10, 6]), 0, 255)
    return Image.fromarray(a.astype(np.uint8))


def skin_remap(spr):
    """Force skin tones onto the palette's light SKIN ramp by luminance
    (quantisation otherwise drifts faces to grey or blond-yellow)."""
    a = np.array(spr).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx = np.maximum(np.maximum(r, g), b).astype(float)
    mn = np.minimum(np.minimum(r, g), b).astype(float)
    sat = (mx - mn) / np.maximum(mx, 1)
    hue = np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) % 360
    lower = (np.arange(a.shape[0])[:, None] > a.shape[0] * 0.45)
    m = (al > 0) & (hue >= 12) & ((hue <= 36) | (lower & (hue <= 46))) & (sat > 0.2) & (sat < 0.72) & (mx > 140)
    lum = (r * 3 + g * 4 + b * 2) / 9
    for y, x in zip(*np.nonzero(m)):
        L = lum[y, x]
        c = P.SKIN[3] if L > 205 else P.SKIN[2] if L > 165 else P.SKIN[1] if L > 125 else P.SKIN[0]
        a[y, x, :3] = c[:3]
    return Image.fromarray(a.astype(np.uint8))


def remap_green(spr, ramp):
    """Map clearly green pixels onto a palette ramp by luminance."""
    a = np.array(spr).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 0) & (g > r - 4) & (g > b + 22)
    lum = (r * 3 + g * 4 + b * 2) / 9
    for y, x in zip(*np.nonzero(m)):
        k = min(len(ramp) - 1, int(lum[y, x] / 256 * len(ramp) * 1.25))
        a[y, x, :3] = ramp[k][:3]
    return Image.fromarray(a.astype(np.uint8))


def prekey(path_or_img):
    """Key the magenta background (and its anti-aliased fringe) to alpha
    before pixelize, writing a temp RGBA png; returns the temp path."""
    from mons import key_magenta
    im = path_or_img if isinstance(path_or_img, Image.Image) else Image.open(path_or_img)
    a = key_magenta(np.array(im.convert('RGBA')))
    import tempfile
    fd, tmp = tempfile.mkstemp(suffix='.png', prefix='artspr_')
    os.close(fd)
    Image.fromarray(a).save(tmp)
    return tmp


def chunky(path, w, h, colors=14):
    """Reduce like the creature sprites (same density): soften sub-pixel
    linework first, box-downscale, <=colors median-cut, despeckle, solid
    1px outline on the silhouette."""
    from mons import key_magenta, reduce as mreduce
    src = Image.open(path).convert('RGBA')
    a = key_magenta(np.array(src))
    src = Image.fromarray(a)
    bb = src.getchannel('A').getbbox()
    src = src.crop(bb)
    k = max(src.width / w, src.height / h)
    if k > 4:
        # pre-shrink to 4x target so isolated 1px source lines merge a little
        src = src.resize((max(1, round(src.width / k * 4)), max(1, round(src.height / k * 4))),
                         Image.LANCZOS)
    arr = mreduce(src, w, h, colors=colors, sharpen=0.15, sat=1.12, min_island=4)
    # facial features (eyes/brows/mouth): dark source pixels surrounded by skin
    sa = np.array(src).astype(int)
    r, g, b, al = sa[..., 0], sa[..., 1], sa[..., 2], sa[..., 3]
    mx = np.maximum(np.maximum(r, g), b).astype(float)
    mn = np.minimum(np.minimum(r, g), b).astype(float)
    sat = (mx - mn) / np.maximum(mx, 1)
    hue = np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) % 360
    skin = (al > 0) & (hue >= 8) & (hue <= 40) & (sat > 0.15) & (sat < 0.75) & (mx > 140)
    dark = (al > 0) & ((r + g + b) / 3 < 95)
    sk = Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(3))
    near_skin = np.array(sk) > 110
    feat = dark & near_skin
    th_, tw_ = arr.shape[:2]
    cov = np.array(Image.fromarray((feat * 255).astype(np.uint8)).resize((tw_, th_), Image.BOX)) / 255.0
    skin_small = np.array(Image.fromarray((skin * 255).astype(np.uint8)).resize((tw_, th_), Image.BOX)) / 255.0
    paint = (cov > 0.16) & (arr[..., 3] > 0) & (skin_small > 0.2)
    arr = np.array(clean_specks(Image.fromarray(arr)))
    if FACE_PAINT:
        arr[paint, :3] = P.HAIR_DARK[0][:3]
    return Image.fromarray(arr)


FACE_PAINT = False
# People portraits keep their own (<=16) reduced colours like the creature
# sprites: snapping them to the tile palette turned olive/grey cloth brown.
PORTRAIT_SNAP = False


def solid_outline(spr):
    a = np.array(spr)
    m = a[..., 3] > 0
    pad = np.pad(m, 1)
    edge = m & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    a[edge, :3] = P.OUTLINE[:3]
    return Image.fromarray(a)


def fit_sprite(path, W, H, colors=20, margin=1, snap=True, anchor='bottom', green=None, pal=None):
    kp = prekey(path)
    spr = pixelize(kp, width=W - 2 * margin, height=H - margin, colors=min(colors, 16), snap=False)
    os.remove(kp)
    spr = defringe(spr)
    if PORTRAIT_SNAP:
        spr = skin_remap(spr)
        if green:
            spr = remap_green(spr, green)
    if snap and PORTRAIT_SNAP:
        spr = snap_img(spr, [c[:3] for c in pal] if pal else None, chroma_w=1.0)
    spr = solid_outline(spr)
    im = new(W, H)
    x = (W - spr.width) // 2
    y = H - spr.height if anchor == 'bottom' else (H - spr.height) // 2
    im.alpha_composite(spr, (x, max(0, y)))
    return im


BASE = [P.OUTLINE, P.OUTLINE_SOFT] + P.SKIN + P.WHITE + [P.SKIN_DEEP[1]]
PAL_PROF = BASE + P.HAIR_BROWN + P.CLOTH_GREEN + P.CLOTH_DARK + P.STONE + P.METAL + P.GLASS + P.WOOD[:3]
PAL_TM = BASE + P.HAIR_BLOND + P.CLOTH_RED + P.CLOTH_DARK + P.CLOTH_BLUE + P.ROCK + [P.HAIR_BROWN[0]]
PAL_TF = BASE + P.HAIR_BROWN + P.CLOTH_RED + P.CLOTH_BLUE + P.CLOTH_DARK + P.ROCK + P.CLOTH_PINK[1:]
PAL_PLAYER = BASE + P.HAIR_DARK + P.CLOTH_ORANGE + P.ROOF_ORANGE + P.CLOTH_DARK + P.ROOF_TEAL + P.CLOTH_YELLOW + P.CLOTH_BLUE


PAL_RIVAL = BASE + [P.HAIR_BROWN[0], P.ROOF_ORANGE[0], P.ROOF_ORANGE[1], P.ROOF_ORANGE[2]] + P.ROOF_TEAL + P.CLOTH_DARK


def rival_front():
    p = raw('spr_rival_front_v2') or raw('spr_rival_front')
    return fit_sprite(p, 64, 64, colors=16, pal=PAL_RIVAL) if p else new(64, 64)


def face_fix(spr, top_frac=0.19):
    """Clean the small face of a tall portrait: reddish fringe specks in the
    head area -> skin shade; paint 1x2 eyes at the face's eye line."""
    a = np.array(spr).astype(int)
    Hh = a.shape[0]
    lim = int(Hh * top_frac)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    red = (al > 0) & (r > 140) & (g < 115) & (r - g > 80)
    red[lim:, :] = False
    skin = (al > 0) & (r > 200) & (g > 150) & (b > 110) & (r > b + 40)
    skin[lim:, :] = False
    if skin.any():
        sc = a[skin][:, :3].mean(0)
        shade = np.clip(sc * 0.78, 0, 255)
        a[red, :3] = shade
        ys, xs = np.nonzero(skin)
        # face block = largest horizontal span of skin rows below the hair
        y0, y1 = ys.min(), ys.max()
        cx = int(np.median(xs))
        ey = y0 + max(1, (y1 - y0) // 3)
        row = np.nonzero(skin[ey])[0]
        if len(row) >= 5:
            lx, rx = row.min() + 1, row.max() - 1
        else:
            lx, rx = cx - 2, cx + 2
        for ex in (lx, rx):
            for yy in (ey, ey + 1):
                if 0 <= ex < a.shape[1] and a[yy, ex, 3]:
                    a[yy, ex, :3] = P.HAIR_DARK[0][:3]
    return Image.fromarray(a.astype(np.uint8))


def player_front():
    """Intro-stage portrait of the player, same scale/density as prof_front."""
    p = raw('spr_player_front')
    pal = PAL_PLAYER + [P.WHITE[1], P.WHITE[2]]
    return face_fix(fit_sprite(p, 64, 96, colors=16, pal=pal)) if p else new(64, 96)


def prof_front():
    # Owner prefers the original professor portrait; it is pinned and must not
    # be regenerated. Remove the pinned file to go back to the generated one.
    pinned = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pinned', 'prof_front.png')
    if os.path.exists(pinned):
        return Image.open(pinned).convert('RGBA')
    p = raw('spr_prof_front_v2') or raw('spr_prof_front')
    return fit_sprite(p, 64, 96, colors=22, green=P.CLOTH_GREEN, pal=PAL_PROF) if p else new(64, 96)


def trainer_front(kind):
    p = raw('spr_trainer_%s_front_v2' % kind) or raw('spr_trainer_%s_front' % kind)
    pal = PAL_TM if kind == 'm' else PAL_TF
    return fit_sprite(p, 64, 64, colors=20, pal=pal) if p else new(64, 64)


def split_strip(path, n):
    """Split a horizontal strip of n generated frames on magenta into n images
    by finding the n largest column gaps."""
    src = Image.open(path).convert('RGBA')
    a = np.array(src).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fg = ~((r > 170) & (b > 170) & (g < 125))
    col = fg.sum(0) > 0
    # find runs of foreground columns
    runs, x = [], 0
    W = len(col)
    while x < W:
        if col[x]:
            s = x
            while x < W and col[x]:
                x += 1
            runs.append([s, x])
        x += 1
    # merge tiny runs into neighbours until n remain
    while len(runs) > n:
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = int(np.argmin(gaps))
        runs[i] = [runs[i][0], runs[i + 1][1]]
        del runs[i + 1]
    return [src.crop((s, 0, e, src.height)) for s, e in runs]


def darken_hair(spr):
    """The generated back view has brown hair; the player's hair is dark navy.
    Remap brown pixels in the head area onto the HAIR_DARK ramp by luminance."""
    a = np.array(spr).astype(int)
    H = a.shape[0]
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    lum = (r * 3 + g * 4 + b * 2) / 9
    brown = (al > 0) & (r >= g) & (g >= b - 4) & (r - b > 12) & (r < 200) & (lum < 150)
    rows = np.arange(H)[:, None] < H * 0.62
    m = brown & rows
    ramp = [P.HAIR_DARK[0], P.HAIR_DARK[1], P.HAIR_DARK[2]]
    for y, x in zip(*np.nonzero(m)):
        k = 0 if lum[y, x] < 70 else 1 if lum[y, x] < 105 else 2
        a[y, x, :3] = ramp[k][:3]
    return Image.fromarray(a.astype(np.uint8))


def fix_back_details(spr):
    """Match the overworld player: teal headphones round the neck (the
    generator's dark band), and no orange speckles inside the dark hair."""
    a = np.array(spr).astype(int)
    H, W = a.shape[:2]
    hair = {tuple(c[:3]) for c in P.HAIR_DARK}
    skin = {tuple(c[:3]) for c in P.SKIN}
    def kind(y, x):
        if a[y, x, 3] == 0:
            return '.'
        c = tuple(a[y, x, :3])
        return 'h' if c in hair or c == tuple(P.OUTLINE[:3]) else 's' if c in skin else 'o'
    # orange specks enclosed by hair -> hair highlight
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if kind(y, x) == 'o' and y < H * 0.55:
                n = sum(kind(y + dy, x + dx) == 'h' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if n >= 3:
                    a[y, x, :3] = P.HAIR_DARK[2][:3]
    # headphones: interior dark pixels in the band just above the hoodie top
    org = {tuple(c[:3]) for c in P.CLOTH_ORANGE + P.ROOF_ORANGE}
    cols = range(int(W * 0.25), int(W * 0.5))
    tops = [y for x in cols for y in range(H) if tuple(a[y, x, :3]) in org and a[y, x, 3]][:]
    if tops:
        yh = int(np.percentile([min(y for y in range(H) if tuple(a[y, x, :3]) in org and a[y, x, 3])
                                for x in cols if any(tuple(a[y, x, :3]) in org and a[y, x, 3] for y in range(H))], 50))
        teal = [P.ROOF_TEAL[0], P.ROOF_TEAL[1], P.ROOF_TEAL[2]]
        for y in range(max(1, yh - 6), min(H - 1, yh + 2)):
            for x in range(int(W * 0.25), int(W * 0.75)):
                if not a[y, x, 3]:
                    continue
                c = a[y, x, :3]
                lum = c.sum() / 3
                inner = all(a[y + dy, x + dx, 3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if lum < 95 and inner and tuple(c) not in org:
                    a[y, x, :3] = teal[0 if lum < 40 else 1 if lum < 65 else 2][:3]
    return Image.fromarray(a.astype(np.uint8))


def split_even(path, n, slack=16):
    """Split a strip of n frames at the emptiest column near each even division.
    (split_strip merges by gap size, which fails when a thrown orb or an
    outstretched arm sits closer to the next frame than to its own body.)"""
    src = Image.open(path).convert('RGBA')
    a = np.array(src).astype(int)
    fg = ~((a[..., 0] > 170) & (a[..., 2] > 170) & (a[..., 1] < 125))
    col = fg.sum(0)
    cuts = [0]
    for k in range(1, n):
        c = round(src.width * k / n)
        xs = range(max(1, c - slack), min(src.width - 1, c + slack))
        cuts.append(min(xs, key=lambda x: (col[x], abs(x - c))))
    cuts.append(src.width)
    return [src.crop((cuts[i], 0, cuts[i + 1], src.height)) for i in range(n)]


def _ramp(a, mask, ramp, cuts=(35, 80)):
    """Recolour the masked pixels onto a 3-tone ramp by luminance percentile."""
    if not mask.any():
        return
    lum = (a[..., 0] * 3 + a[..., 1] * 4 + a[..., 2] * 2) / 9
    lo, hi = np.percentile(lum[mask], cuts)
    for k, m in enumerate((mask & (lum <= lo), mask & (lum > lo) & (lum <= hi), mask & (lum > hi))):
        a[m, :3] = ramp[k][:3]


def _majority(a, mask, rounds=1):
    """Replace a masked pixel that has at most one like-coloured 4-neighbour inside
    the mask with its commonest masked neighbour colour (removes single-pixel noise)."""
    H, W = mask.shape
    for _ in range(rounds):
        src = a.copy()
        for y, x in zip(*np.nonzero(mask)):
            nb = [tuple(src[yy, xx, :3]) for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1))
                  if 0 <= yy < H and 0 <= xx < W and mask[yy, xx]]
            me = tuple(src[y, x, :3])
            if len(nb) >= 3 and nb.count(me) <= 1:
                a[y, x, :3] = max(set(nb), key=nb.count)


def _flood(mask, seed):
    """4-connected component of `mask` containing `seed` (y, x)."""
    H, W = mask.shape
    out = np.zeros_like(mask)
    if not mask[seed]:
        return out
    stack = [seed]
    out[seed] = True
    while stack:
        y, x = stack.pop()
        for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not out[yy, xx]:
                out[yy, xx] = True
                stack.append((yy, xx))
    return out


def keep_body(spr):
    """Drop everything not connected to the largest opaque region (a thrown orb that
    landed in the wrong frame; the engine draws the flying orb itself)."""
    a = np.array(spr)
    al = a[..., 3] > 0
    best, left = None, al.copy()
    while left.any():
        y, x = map(int, np.argwhere(left)[0])
        comp = _flood(left, (y, x))
        left &= ~comp
        if best is None or comp.sum() > best.sum():
            best = comp
    a[~best] = 0
    return Image.fromarray(a)


def back_materials(spr):
    """Put the back view on the overworld player's materials: dark navy hair in three
    clean tones, teal headphones round the neck, blue jeans. The generator returns
    brown hair with orange lights, a grey neck band and slate, distressed trousers."""
    a = np.array(spr).astype(int)
    H, W = a.shape[:2]
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3] > 0
    rows = np.arange(H)[:, None] * np.ones((1, W), int)
    orange = (r > 150) & (r - b > 70) & (g > 60) & (g < r - 30)
    skin = (r > 190) & (g > 130) & (b > 90) & (r - b < 120) & ~orange
    cool = (b >= r - 6) & ~skin                      # grey / blue / teal
    wide = [y for y in range(H) if (orange[y] & al[y]).sum() >= 10]
    hood_top, hem = (min(wide), max(wide)) if wide else (int(H * 0.33), int(H * 0.8))
    # hair: the block connected to the top of the head, above the neck band. It is
    # taken by position, not colour, because its highlights are the hoodie's orange;
    # a raised hand or orb at head height is a separate island and is left alone.
    top = al & (rows < hood_top - 2) & ~skin
    seed = tuple(map(int, np.argwhere(top)[0])) if top.any() else (0, 0)
    hair = _flood(top, seed)
    _ramp(a, hair, [P.HAIR_DARK[0], P.HAIR_DARK[1], P.HAIR_DARK[2]], cuts=(50, 90))
    _majority(a, hair, rounds=2)
    # headphones: the band between the hair and the hood
    band = al & ~hair & ~skin & ~orange & (rows >= hood_top - 2) & (rows <= hood_top + 2)
    _ramp(a, band, [P.ROOF_TEAL[0], P.ROOF_TEAL[1], P.ROOF_TEAL[2]], cuts=(30, 75))
    # jeans: cool pixels below the hoodie hem, then heal the specks inside them
    jeans = al & cool & (rows > hem - 5) & ~orange & ~skin
    _ramp(a, jeans, [P.CLOTH_BLUE[0], P.CLOTH_BLUE[1], P.CLOTH_BLUE[2]], cuts=(35, 85))
    for _ in range(2):
        for y, x in zip(*np.nonzero(al & ~jeans & (rows > hem))):
            n = sum(1 for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1))
                    if 0 <= yy < H and 0 <= xx < W and jeans[yy, xx])
            if n >= 3:
                a[y, x, :3] = P.CLOTH_BLUE[1][:3]
                jeans[y, x] = True
    _majority(a, jeans)
    return Image.fromarray(a.astype(np.uint8))


def trainer_back():
    """Player's back sprite, 4 throw frames. v3 (sprite pass, 2026-11-29) is drawn to
    the opponents' proportions (see docs/reviews/SPRITE_PASS_CRITIQUE.md): one scale
    for all four frames, taken from the idle frame, so the body does not shrink when
    the throwing arm goes up; frames are aligned on the legs and bottom-anchored."""
    p3 = raw('spr_trainer_back_v3')
    if not p3:
        return trainer_back_v2()
    sheet = new(256, 64)
    keyed = []
    for f in split_even(p3, 4):
        tmp = prekey(f)
        im = Image.open(tmp).convert('RGBA')
        os.remove(tmp)
        keyed.append(im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()))
    scale = 62 / keyed[0].height
    for i, im in enumerate(keyed):
        tmp = os.path.join(GEN_RAW, '_tb%d.png' % i)
        im.save(tmp)
        spr = pixelize(tmp, height=max(8, round(im.height * scale)), colors=16, snap=False)
        os.remove(tmp)
        spr = back_materials(keep_body(defringe(spr)))
        spr = snap_img(spr, [c[:3] for c in PAL_PLAYER], chroma_w=1.0)
        spr = solid_outline(spr)
        a = np.array(spr)[..., 3] > 0
        legs = np.nonzero(a[int(a.shape[0] * 0.9):].sum(0) >= 2)[0]
        cx = int(round((legs.min() + legs.max()) / 2)) if len(legs) else spr.width // 2
        ox, oy = 31 - cx, 64 - spr.height
        # paste with clipping (the raised arm and the orb may leave the 64px cell)
        big = new(192, 192)
        big.alpha_composite(spr, (64 + ox, 64 + oy))
        sheet.paste(big.crop((64, 64, 128, 128)), (i * 64, 0))
    return sheet


def trainer_back_v2():
    p = raw('spr_trainer_back_v2') or raw('spr_trainer_back')
    sheet = new(256, 64)
    if not p:
        return sheet
    frames = split_strip(p, 4)
    # common scale so the character is the same size in every frame
    hs = []
    for f in frames:
        bb = f.getbbox()
        hs.append(f.height)
    for i, f in enumerate(frames):
        tmp = prekey(f)
        spr = pixelize(tmp, height=round(64 * 1.0), colors=18, snap=False)
        spr = darken_hair(defringe(spr))
        spr = snap_img(spr, [c[:3] for c in PAL_PLAYER], chroma_w=1.0)
        spr = fix_back_details(spr)
        im = new(64, 64)
        x = (64 - spr.width) // 2
        im.alpha_composite(spr.crop((0, 0, min(64, spr.width), 64)), (max(0, x), 64 - min(64, spr.height)))
        sheet.paste(im, (i * 64, 0))
        os.remove(tmp)
    return sheet


def _pinned(name, make):
    """Owner-approved portraits live in pinned/ and are never regenerated.
    Delete the pinned file to fall back to the generated version."""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pinned', name)
    return Image.open(path).convert('RGBA') if os.path.exists(path) else make()


def build():
    save(bg_grass(), SPRITES, 'battle', 'bg_grass.png')
    save(platform(kind='enemy'), SPRITES, 'battle', 'platform_enemy.png')
    save(platform(kind='player'), SPRITES, 'battle', 'platform_player.png')
    save(prof_front(), SPRITES, 'battle', 'prof_front.png')
    save(_pinned('trainer_m_front.png', lambda: trainer_front('m')), SPRITES, 'battle', 'trainer_m_front.png')
    save(_pinned('trainer_f_front.png', lambda: trainer_front('f')), SPRITES, 'battle', 'trainer_f_front.png')
    save(_pinned('trainer_back.png', trainer_back), SPRITES, 'battle', 'trainer_back.png')
    save(_pinned('rival_front.png', rival_front), SPRITES, 'battle', 'rival_front.png')
    save(_pinned('player_front.png', player_front), SPRITES, 'battle', 'player_front.png')


if __name__ == '__main__':
    build()
