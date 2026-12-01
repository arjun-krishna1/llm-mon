"""Native-resolution clean-up for reduced creature / battle sprites (sprite overhaul 2).

Shared, append-only. Every function takes and returns a PIL RGBA image and works at the
sprite's own size (it never resamples). The spec it enforces (docs/reviews/SPRITES2_NOTES.md):

  * hard alpha: no semi-transparent pixels;
  * <= `n` colours (default 15) from a per-sprite palette chosen in OKLab with the
    identity colours (eyes, gems, `keep`) protected;
  * no speckle: interior pixels that agree with none of their neighbours take the local
    majority unless they are a strong deliberate accent (eye glint);
  * clean silhouette: 1-px spurs, 1-px notches and tiny islands removed;
  * a 1-px COLOURED outline: every silhouette-edge pixel is a dark, slightly cooler tone of
    the material it borders (near-black only along the bottom where the creature touches
    the ground), instead of the generic near-black ink of the reduction.

Typical use:

    from clean2 import clean
    im = clean(Image.open(p), n=15, keep=[(232, 120, 40)])

The individual passes (hard_alpha, silhouette, quantize, despeckle, recolor_outline,
lift_blacks, put) can also be used alone.
"""
import numpy as np
from PIL import Image

# ------------------------------------------------------------------------------------------
# THE EYE CONVENTION (shared by SPR-C1 and SPR-C2; critic round 2): every creature eye is
#   * a dark pupil block, 2 px wide x 3 px tall (2x2 allowed for small stage-1 creatures),
#   * ONE white glint pixel at the pupil's top-left,
#   * optionally a coloured iris row (the pupil's bottom row in the species' eye colour),
#   * on DARK faces a lighter socket: the 1-px ring around the pupil is set to a light tone
#     (light-on-dark inversion), so the eye reads at 1x.
# Anime-glossy multi-highlight eyes are reserved for the Proxy line. Use gba_eye() below;
# eyes() places several at once. Coordinates are the pupil's top-left in sprite pixels.
# ------------------------------------------------------------------------------------------
EYE_INK = (34, 22, 38)
EYE_GLINT = (255, 255, 255)


def gba_eye(im, x, y, w=2, h=3, pupil=EYE_INK, iris=None, glint=EYE_GLINT, socket=None):
    """Draw one convention eye on `im` (in place, returns im). socket: rgb of the light ring
    for dark faces (only written on opaque pixels, never outside the silhouette)."""
    px = im.load()
    W, H = im.size
    if socket is not None:
        for yy in range(y - 1, y + h + 1):
            for xx in range(x - 1, x + w + 1):
                if 0 <= xx < W and 0 <= yy < H and px[xx, yy][3] and not (x <= xx < x + w and y <= yy < y + h):
                    px[xx, yy] = tuple(socket[:3]) + (255,)
    for j in range(h):
        for i in range(w):
            if 0 <= x + i < W and 0 <= y + j < H and px[x + i, y + j][3]:   # never outside the body
                c = iris if (iris is not None and j == h - 1 and h >= 3) else pupil
                px[x + i, y + j] = tuple(c[:3]) + (255,)
    if 0 <= x < W and 0 <= y < H and px[x, y][3]:
        px[x, y] = tuple(glint[:3]) + (255,)
    return im


def eyes(im, spec):
    """spec: list of dicts / tuples for gba_eye: (x, y) or (x, y, kwargs)."""
    im = im.copy()
    for e in spec:
        if isinstance(e, dict):
            gba_eye(im, **e)
        elif len(e) == 3:
            gba_eye(im, e[0], e[1], **e[2])
        else:
            gba_eye(im, e[0], e[1])
    return im


N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
N4 = [(-1, 0), (1, 0), (0, -1), (0, 1)]


# ------------------------------------------------------------ colour ----

def _srgb_to_lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _lin_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255.0


def to_oklab(rgb):
    rgb = np.asarray(rgb, float)
    l = _srgb_to_lin(rgb)
    M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                   [0.2119034982, 0.6806995451, 0.1073969566],
                   [0.0883024619, 0.2817188376, 0.6299787005]])
    lms = np.cbrt(l @ M1.T)
    M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468],
                   [1.9779984951, -2.4285922050, 0.4505937099],
                   [0.0259040371, 0.7827717662, -0.8086757660]])
    return lms @ M2.T


def from_oklab(lab):
    lab = np.asarray(lab, float)
    M2i = np.array([[1.0, 0.3963377774, 0.2158037573],
                    [1.0, -0.1055613458, -0.0638541728],
                    [1.0, -0.0894841775, -1.2914855480]])
    lms = (lab @ M2i.T) ** 3
    M1i = np.array([[4.0767416621, -3.3077115913, 0.2309699292],
                    [-1.2684380046, 2.6097574011, -0.3413193965],
                    [-0.0041960863, -0.7034186147, 1.7076147010]])
    return np.clip(np.round(_lin_to_srgb(lms @ M1i.T)), 0, 255).astype(int)


def shade(rgb, dl=-0.12, hue=-0.35, chroma=1.0):
    """Darker (dl<0) / lighter tone of `rgb` with a hue shift: shadows rotate towards
    blue/violet (cooler), highlights towards yellow (warmer). hue in radians*0.1."""
    L, a, b = to_oklab(np.array(rgb[:3], float))
    C = np.hypot(a, b) * chroma
    h = np.arctan2(b, a)
    # cool target ~ 265deg (blue-violet), warm target ~ 85deg (yellow)
    tgt = np.radians(265) if dl < 0 else np.radians(85)
    d = (tgt - h + np.pi) % (2 * np.pi) - np.pi
    h = h + np.clip(d, -abs(hue) * 0.6, abs(hue) * 0.6) * min(1.0, abs(dl) * 4)
    L = np.clip(L + dl, 0.0, 1.0)
    return tuple(int(v) for v in from_oklab(np.array([L, C * np.cos(h), C * np.sin(h)])))


def lum(rgb):
    return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]


# ------------------------------------------------------------ passes ----

def hard_alpha(im, thresh=128):
    a = np.array(im.convert('RGBA'))
    a[..., 3] = np.where(a[..., 3] >= thresh, 255, 0)
    a[a[..., 3] == 0] = 0
    return Image.fromarray(a.astype(np.uint8))


def _mask(a):
    return a[..., 3] > 0


def components(m, conn=8):
    H, W = m.shape
    lab = np.zeros((H, W), int)
    sizes = [0]
    nb = N8 if conn == 8 else N4
    n = 0
    for y in range(H):
        for x in range(W):
            if m[y, x] and not lab[y, x]:
                n += 1
                st = [(y, x)]
                lab[y, x] = n
                c = 0
                while st:
                    yy, xx = st.pop()
                    c += 1
                    for dy, dx in nb:
                        Y, X = yy + dy, xx + dx
                        if 0 <= Y < H and 0 <= X < W and m[Y, X] and not lab[Y, X]:
                            lab[Y, X] = n
                            st.append((Y, X))
                sizes.append(c)
    return lab, sizes


def silhouette(im, min_island=4, spurs=True, notches=True, keep_islands=()):
    """Remove islands < min_island px (8-conn), 1-px spurs (pixels with <=1 opaque
    4-neighbour) and fill 1-px notches (transparent pixel with >=3 opaque 4-neighbours)."""
    a = np.array(im.convert('RGBA'))
    m = _mask(a)
    H, W = m.shape
    lab, sizes = components(m, 8)
    for i, s in enumerate(sizes):
        if i and s < min_island:
            ys, xs = np.nonzero(lab == i)
            if any(x0 <= xs[0] <= x1 and y0 <= ys[0] <= y1 for x0, y0, x1, y1 in keep_islands):
                continue
            a[lab == i] = 0
    for _ in range(2):
        m = _mask(a)
        pad = np.pad(m, 1)
        n4 = pad[:-2, 1:-1].astype(int) + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]
        if spurs:
            kill = m & (n4 <= 1)
            # keep a spur that is the tip of a 1-px line longer than 2 (antenna, whisker)
            a[kill] = 0
        if notches:
            m = _mask(a)
            pad = np.pad(m, 1)
            n4 = pad[:-2, 1:-1].astype(int) + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]
            fill = ~m & (n4 >= 3)
            for y, x in zip(*np.nonzero(fill)):
                cols = [tuple(a[y + dy, x + dx]) for dy, dx in N4
                        if 0 <= y + dy < H and 0 <= x + dx < W and a[y + dy, x + dx, 3]]
                # inner colour, not the outline: take the lightest neighbour
                a[y, x] = max(cols, key=lambda c: lum(c))
    return Image.fromarray(a)


def _kmeans_lab(P, w, k, seeds=(), iters=15):
    """Weighted k-means in OKLab, farthest-point seeding (chroma-boosted), `seeds` are
    fixed centres (protected identity colours)."""
    S = np.array(seeds, float).reshape(-1, 3)
    Pw = P.copy()
    Pw[:, 1:] *= 1.6   # chroma counts more than lightness in the seeding distance
    C = list(S * np.array([1, 1.6, 1.6]))
    if not C:
        C = [Pw[int(np.argmax(w))]]
    d = np.min([((Pw - c) ** 2).sum(1) for c in C], axis=0)
    while len(C) < min(k, len(P)):
        i = int(np.argmax(d * np.sqrt(w)))
        if d[i] <= 1e-9:
            break
        C.append(Pw[i])
        d = np.minimum(d, ((Pw - Pw[i]) ** 2).sum(1))
    C = np.array(C)
    nfix = len(S)
    for _ in range(iters):
        lab = ((Pw[:, None, :] - C[None]) ** 2).sum(-1).argmin(1)
        for j in range(nfix, len(C)):
            mm = lab == j
            if mm.any():
                C[j] = (Pw[mm] * w[mm, None]).sum(0) / w[mm].sum()
    lab = ((Pw[:, None, :] - C[None]) ** 2).sum(-1).argmin(1)
    C = C / np.array([1, 1.6, 1.6])
    return C, lab


def quantize(im, n=15, keep=(), keep_tol=18):
    """Reduce opaque pixels to <= n colours. `keep` = list of RGB identity colours: the
    source colour nearest each keep colour (within keep_tol in RGB) is a fixed centre."""
    a = np.array(im.convert('RGBA'))
    m = _mask(a)
    cols, inv, cnt = np.unique(a[m][:, :3], axis=0, return_inverse=True, return_counts=True)
    if len(cols) <= n:
        return Image.fromarray(a)
    P = to_oklab(cols.astype(float))
    seeds = []
    for kc in keep:
        d = np.abs(cols.astype(int) - np.array(kc[:3])).sum(1)
        i = int(np.argmin(d))
        if d[i] <= keep_tol * 3:
            seeds.append(P[i])
    C, lab = _kmeans_lab(P, cnt.astype(float), n, seeds)
    # snap every centre to its most common member colour (keeps the source's own hues,
    # avoids averaged mud)
    out_cols = np.zeros((len(C), 3), int)
    for j in range(len(C)):
        mm = lab == j
        if not mm.any():
            continue
        Pm, cm = P[mm], cnt[mm]
        # weighted medoid-ish: the member nearest the centre, ties by count
        dist = ((Pm - C[j]) ** 2).sum(1)
        score = dist - 2e-6 * np.log1p(cm)
        out_cols[j] = cols[mm][int(np.argmin(score))]
    new = out_cols[lab][inv.ravel()]
    a2 = a.copy()
    a2[m, :3] = new
    return Image.fromarray(a2.astype(np.uint8))


def despeckle(im, keep=(), contrast=0.12, passes=2, edge=False, protect_dark=0.38, need=4):
    """Interior pixel whose colour occurs in none of its 8 neighbours -> the neighbour
    majority, unless it differs from every neighbour by > `contrast` OKLab-L (a glint) or
    its colour is in `keep`. Two-pixel specks (pair sharing a colour no other neighbour
    has) are handled on the second pass via a looser count."""
    a = np.array(im.convert('RGBA'))
    H, W = a.shape[:2]
    keep = {tuple(k[:3]) for k in keep}
    for p in range(passes):
        m = _mask(a)
        pad = np.pad(m, 1)
        interior = m & pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
        if edge:
            interior = m
        out = a.copy()
        for y, x in zip(*np.nonzero(interior)):
            c = tuple(a[y, x, :3])
            if c in keep:
                continue
            nb = [tuple(a[y + dy, x + dx, :3]) for dy, dx in N8
                  if 0 <= y + dy < H and 0 <= x + dx < W and a[y + dy, x + dx, 3]]
            same = nb.count(c)
            if same > (0 if p == 0 else 1):
                continue
            if len(nb) < 5:
                continue
            Lc = to_oklab(np.array(c, float))
            if Lc[0] < protect_dark:      # dark 1-px lines: eyes, mouths, contour lines
                continue
            Ln = to_oklab(np.array(nb, float))
            if np.sqrt(((Ln - Lc) ** 2).sum(1)).min() > contrast:
                continue
            best = max(set(nb), key=nb.count)
            if nb.count(best) >= need:
                out[y, x, :3] = best
        a = out
    return Image.fromarray(a)


def edge_mask(a, open_bottom=False):
    """Opaque pixels with a transparent 4-neighbour. open_bottom: the canvas bottom is a
    crop (back sprites), not a silhouette edge."""
    m = _mask(a)
    pad = np.pad(m, 1)
    if open_bottom:
        pad[-1, :] = True
    return m & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])


def recolor_outline(im, ratio=0.5, ground_rows=2, min_L=0.2, max_L=0.47, palette_snap=True,
                    max_new=3, protect=(), open_bottom=False, small=24):
    """Rebuild the 1-px silhouette outline as a darker, cooler tone of the material it
    borders. The material = the most common non-edge colour among the edge pixel's 8
    neighbours (falls back to the pixel itself). Outline tones are grouped so at most
    `max_new` new colours are added; where a palette colour is close to the wanted tone it
    is reused. Pixels in the bottom `ground_rows` rows of each foot (edge pixels with no
    opaque pixel below) get the darker ground tone."""
    a = np.array(im.convert('RGBA'))
    H, W = a.shape[:2]
    m = _mask(a)
    e = edge_mask(a, open_bottom)
    pal = np.unique(a[m][:, :3], axis=0)
    palL = to_oklab(pal.astype(float))
    lab, sizes = components(m, 8)
    tiny = np.isin(lab, [i for i, sz in enumerate(sizes) if i and sz < small])
    want = {}
    for y, x in zip(*np.nonzero(e & ~tiny)):
        if any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in protect):
            continue
        nb = [tuple(a[y + dy, x + dx, :3]) for dy, dx in N8
              if 0 <= y + dy < H and 0 <= x + dx < W and m[y + dy, x + dx] and not e[y + dy, x + dx]]
        if not nb:
            nb = [tuple(a[y + dy, x + dx, :3]) for dy, dx in N8
                  if 0 <= y + dy < H and 0 <= x + dx < W and m[y + dy, x + dx]]
        # choose the material: most common LIGHT-ish neighbour (skip other ink)
        nbL = {c: to_oklab(np.array(c, float))[0] for c in set(nb)}
        cand = [c for c in nb if nbL[c] > 0.38] or nb
        mat = max(set(cand), key=cand.count)
        below = (y + 1 >= H and not open_bottom) or (y + 1 < H and not m[y + 1, x])
        ground = below and y >= H - 1 - 6 and _is_low(m, y, x, ground_rows)
        want[(y, x)] = (mat, ground)
    # target tones: L_out = ratio * L_material, clamped (cream -> mid brown, gold -> dark
    # amber, navy -> deep tinted navy); ground contact a step darker
    tones = {}
    for (y, x), (mat, ground) in want.items():
        key = (mat, ground)
        if key not in tones:
            L0 = to_oklab(np.array(mat, float))[0]
            Lt = np.clip(L0 * ratio, min_L, max_L)
            if ground:
                Lt = max(min_L - 0.04, Lt - 0.08)
            tones[key] = shade(mat, dl=Lt - L0, hue=0.5, chroma=0.9)
    # group the target tones to <= max_new new colours, reusing palette darks
    keys = list(tones)
    T = to_oklab(np.array([tones[k] for k in keys], float))
    darkpal = palL[:, 0] < 0.55
    final = {}
    newc = []
    order = np.argsort([-sum(1 for v in want.values() if v == k) for k in keys])
    for i in order:
        t = T[i]
        best, bd = None, 0.06 ** 2
        if palette_snap and darkpal.any():
            d = ((palL[darkpal] - t) ** 2).sum(1)
            j = int(np.argmin(d))
            if d[j] < bd:
                best, bd = tuple(pal[darkpal][j]), d[j]
        for c in newc:
            d = ((to_oklab(np.array(c, float)) - t) ** 2).sum()
            if d < max(bd, 0.05 ** 2):
                best, bd = c, d
        if best is None:
            if len(newc) < max_new:
                best = tones[keys[i]]
                newc.append(best)
            else:
                cand = [tuple(c) for c in pal[darkpal]] + newc
                if not cand:
                    cand = newc or [tones[keys[i]]]
                best = min(cand, key=lambda c: ((to_oklab(np.array(c, float)) - t) ** 2).sum())
        final[keys[i]] = best
    for (y, x), k in want.items():
        a[y, x, :3] = final[k]
    return Image.fromarray(a)


def _is_low(m, y, x, rows):
    """True if this edge pixel is within `rows` of the lowest opaque pixel of its column."""
    col = np.nonzero(m[:, x])[0]
    return len(col) and y >= col.max() - rows + 1


def lift_blacks(im, min_L=0.20, region=None, depth=2):
    """Near-black ink (OKLab L < min_L) within `depth` px of the background, i.e. the
    thick doubled outline of the reduction, is lifted to a dark tone of the commonest
    light neighbour material. Deeper interior darks (eyes, mouths) are left alone unless
    `region` (x0, y0, x1, y1) is given, which then selects every dark pixel in it."""
    a = np.array(im.convert('RGBA'))
    H, W = a.shape[:2]
    m = _mask(a)
    near = ~m
    for _ in range(depth):
        p = np.pad(near, 1)
        near = near | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    cols = np.unique(a[m][:, :3], axis=0)
    Ls = {tuple(c): to_oklab(c.astype(float))[0] for c in cols}
    out = a.copy()
    for y, x in zip(*np.nonzero(m)):
        c = tuple(a[y, x, :3])
        if Ls[c] >= min_L:
            continue
        if region:
            if not (region[0] <= x <= region[2] and region[1] <= y <= region[3]):
                continue
        elif not near[y, x]:
            continue
        nb = []
        for r in (1, 2, 3):
            nb = [tuple(a[yy, xx, :3]) for yy in range(max(0, y - r), min(H, y + r + 1))
                  for xx in range(max(0, x - r), min(W, x + r + 1)) if m[yy, xx] and Ls.get(tuple(a[yy, xx, :3]), 0) > 0.4]
            if nb:
                break
        if not nb:
            continue
        mat = max(set(nb), key=nb.count)
        out[y, x, :3] = shade(mat, dl=min_L + 0.02 - Ls[mat], hue=0.5, chroma=0.9)
    return Image.fromarray(out)


def count_colors(im):
    a = np.array(im.convert('RGBA'))
    return len(np.unique(a[_mask(a)][:, :3], axis=0))


def merge_to(im, n=15, keep=()):
    """Final guarantee: while there are more than n colours, merge the least-used colour
    into its nearest (OKLab) neighbour colour (never a `keep` colour)."""
    a = np.array(im.convert('RGBA'))
    m = _mask(a)
    keep = {tuple(k[:3]) for k in keep}
    while True:
        cols, inv, cnt = np.unique(a[m][:, :3], axis=0, return_inverse=True, return_counts=True)
        if len(cols) <= n:
            break
        order = np.argsort(cnt)
        i = next((int(j) for j in order if tuple(cols[j]) not in keep), int(order[0]))
        P = to_oklab(cols.astype(float))
        d = ((P - P[i]) ** 2).sum(1)
        d[i] = 1e9
        j = int(np.argmin(d))
        sel = m.copy()
        sel[m] = (inv.ravel() == i)
        a[sel, :3] = cols[j]
    return Image.fromarray(a)


def put(im, pixels):
    """Hand-placed pixels: pixels = {(x, y): (r, g, b[, a])} or list of ((x, y), colour)."""
    im = im.copy()
    px = im.load()
    items = pixels.items() if isinstance(pixels, dict) else pixels
    for (x, y), c in items:
        c = tuple(c)
        px[x, y] = c if len(c) == 4 else c + (255,)
    return im


def clean(im, n=15, keep=(), min_island=4, outline=True, lift=True, speck=True, outline_new=3,
          ratio=0.5, protect=(), quant=True, back=False):
    """The standard pass: hard alpha -> silhouette -> quantise the INTERIOR to
    (n - outline_new) colours -> despeckle -> lift black blobs -> rebuild the coloured
    outline (<= outline_new new tones) -> merge to n."""
    im = hard_alpha(im)
    im = silhouette(im, min_island=min_island)
    if quant:
        a = np.array(im)
        e = edge_mask(a, back) if outline else np.zeros(a.shape[:2], bool)
        inner = a.copy()
        inner[e] = 0
        q = np.array(quantize(Image.fromarray(inner), n=n - (outline_new if outline else 0), keep=keep))
        a[~e] = q[~e]
        im = Image.fromarray(a)
    if speck:
        im = despeckle(im, keep=keep)
    if lift:
        im = lift_blacks(im)
    if outline:
        im = recolor_outline(im, ratio=ratio, max_new=outline_new, protect=protect, open_bottom=back)
    im = merge_to(im, n=n, keep=keep)
    return im


def stats(im):
    """Quick numbers for audits: colours, semi-transparent px, orphan px, bbox."""
    a = np.array(im.convert('RGBA'))
    al = a[..., 3]
    m = al == 255
    semi = int(((al > 0) & (al < 255)).sum())
    H, W = m.shape
    e = edge_mask(a)
    orph = 0
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if m[y, x] and not e[y, x]:
                blk = a[y - 1:y + 2, x - 1:x + 2, :3].reshape(-1, 3)
                if (blk == a[y, x, :3]).all(1).sum() <= 1:
                    orph += 1
    ys, xs = np.nonzero(al)
    bbox = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())) if len(xs) else None
    return dict(colors=count_colors(im), semi=semi, orphans=orph, bbox=bbox)


def recolor_small(im, max_size, ramp, outline=None):
    """Floating bits (components < max_size px, 8-conn) repainted with a light->dark `ramp`
    by their own luminance rank (e.g. halo coins that reduced to brown dots -> gold).
    `outline` (rgb) for their silhouette edge, else the darkest ramp tone."""
    a = np.array(im.convert('RGBA'))
    m = _mask(a)
    lab, sizes = components(m, 8)
    e = edge_mask(a)
    Ls = a[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])
    for i, sz in enumerate(sizes):
        if not i or sz >= max_size:
            continue
        sel = lab == i
        inner = sel & ~e
        if inner.any():
            v = Ls[inner]
            lo, hi = v.min(), v.max()
            for y, x in zip(*np.nonzero(inner)):
                t = 0 if hi == lo else (Ls[y, x] - lo) / (hi - lo)
                k = min(len(ramp) - 1, int((1 - t) * len(ramp)))
                a[y, x, :3] = ramp[k]
        for y, x in zip(*np.nonzero(sel & e)):
            a[y, x, :3] = outline or ramp[-1]
    return Image.fromarray(a)


def key_pure_magenta(im, tol=70, pocket_tol=14):
    """Key out a flat #FF00FF generation background WITHOUT eating violet / magenta creatures:
    background = near-magenta pixels CONNECTED to the image border (flood fill), plus enclosed
    pockets only where they are almost exactly #FF00FF; a 1-px magenta-tinted fringe next to the
    background is removed too."""
    a = np.array(im.convert('RGBA')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    near = (r > 255 - tol) & (b > 255 - tol) & (g < tol) & (np.abs(r - b) < 60)
    H, W = near.shape
    bg = np.zeros_like(near)
    st = [(y, x) for y in range(H) for x in (0, W - 1) if near[y, x]] + \
         [(y, x) for x in range(W) for y in (0, H - 1) if near[y, x]]
    for y, x in st:
        bg[y, x] = True
    while st:
        y, x = st.pop()
        for dy, dx in N4:
            Y, X = y + dy, x + dx
            if 0 <= Y < H and 0 <= X < W and near[Y, X] and not bg[Y, X]:
                bg[Y, X] = True
                st.append((Y, X))
    bg |= (r > 255 - pocket_tol) & (b > 255 - pocket_tol) & (g < pocket_tol)
    fringe = (r > 170) & (b > 170) & (g < 120) & (np.abs(r - b) < 50)
    pad = np.pad(bg, 1)
    nb = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    out = a.copy()
    out[bg | (fringe & nb), 3] = 0
    return Image.fromarray(out.astype(np.uint8))


def swap(im, old, new):
    """Replace one exact colour (rgb) by another."""
    a = np.array(im.convert('RGBA'))
    sel = (a[..., 3] > 0) & (a[..., :3] == np.array(old[:3])).all(-1)
    a[sel, :3] = new[:3]
    return Image.fromarray(a)


def simplify(im, min_cluster=3, passes=2, keep=(), protect_glints=True, open_bottom=False):
    """Merge fussy texture into bigger clusters: every same-colour 4-connected cluster smaller
    than `min_cluster` px (inside the silhouette, not on its edge) takes the colour most of its
    outside neighbours share. This removes 1-2 px flecks, ticks and dark interior scratches.
    Protected: `keep` colours, near-white glints and the pixels touching them (eyes), and
    the silhouette outline."""
    a = np.array(im.convert('RGBA'))
    H, W = a.shape[:2]
    keep = {tuple(k[:3]) for k in keep}
    for _ in range(passes):
        m = _mask(a)
        e = edge_mask(a, open_bottom)
        rgb = a[..., :3].astype(int)
        lumi = rgb @ np.array([299, 587, 114]) // 1000
        glint = m & (lumi > 235) & (rgb.min(-1) > 215)
        # a glint is a tiny white island (<= 2 px) next to a dark pupil; white fur is neither
        dk = np.pad(m & (lumi < 80), 1)
        near_dark = np.zeros_like(glint)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                near_dark |= dk[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
        wl, ws = components(glint, 4)
        glint &= near_dark & np.isin(wl, [i for i, z in enumerate(ws) if i and z <= 2])
        prot = glint.copy()
        if protect_glints:
            p = np.pad(glint, 1)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    prot |= p[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
        code = rgb[..., 0] * 65536 + rgb[..., 1] * 256 + rgb[..., 2]
        seen = np.zeros((H, W), bool)
        out = a.copy()
        for y in range(H):
            for x in range(W):
                if not m[y, x] or seen[y, x] or e[y, x]:
                    continue
                c = code[y, x]
                comp, st = [], [(y, x)]
                seen[y, x] = True
                while st:
                    yy, xx = st.pop()
                    comp.append((yy, xx))
                    for dy, dx in N4:
                        Y, X = yy + dy, xx + dx
                        if 0 <= Y < H and 0 <= X < W and not seen[Y, X] and m[Y, X] and code[Y, X] == c and not e[Y, X]:
                            seen[Y, X] = True
                            st.append((Y, X))
                if len(comp) >= min_cluster or tuple(a[y, x, :3]) in keep:
                    continue
                if any(prot[p] for p in comp):
                    continue
                cs = set(comp)
                nb = [tuple(a[Y, X, :3]) for yy, xx in comp for dy, dx in N4
                      for Y, X in [(yy + dy, xx + dx)]
                      if 0 <= Y < H and 0 <= X < W and m[Y, X] and (Y, X) not in cs and not e[Y, X]]
                if not nb:
                    continue
                best = max(set(nb), key=nb.count)
                for p in comp:
                    out[p[0], p[1], :3] = best
        a = out
    return Image.fromarray(a)


def lift_rim(im, max_lum=45, target_L=0.36, ground_rows=1, open_bottom=False):
    """Set-wide line-weight rule (critic round 2: near-black <= 35% of the rim): rim pixels darker
    than `max_lum` (luma) are re-toned to a dark, cooler tone (OKLab L = target_L) of the material
    they border, except the lowest `ground_rows` rim pixels of each column (ground contact)."""
    a = np.array(im.convert('RGBA'))
    H, W = a.shape[:2]
    m = _mask(a)
    e = edge_mask(a, open_bottom)
    rgb = a[..., :3].astype(int)
    lumi = rgb @ np.array([299, 587, 114]) // 1000
    out = a.copy()
    cache = {}
    for y, x in zip(*np.nonzero(e & (lumi < max_lum))):
        col = np.nonzero(m[:, x])[0]
        if not open_bottom and y > col.max() - ground_rows:
            continue
        nb = []
        for r in (2, 3, 4, 6):
            nb = [tuple(a[yy, xx, :3]) for yy in range(max(0, y - r), min(H, y + r + 1))
                  for xx in range(max(0, x - r), min(W, x + r + 1)) if m[yy, xx] and not e[yy, xx] and lumi[yy, xx] >= max_lum]
            if nb:
                break
        if not nb:
            continue
        mat = max(set(nb), key=nb.count)
        if mat not in cache:
            L0 = to_oklab(np.array(mat, float))[0]
            Lt = max(0.325, min(target_L, L0 - 0.06))
            t = shade(mat, dl=Lt - L0, hue=0.5, chroma=0.9)
            while lum(t) < max_lum + 3 and Lt < 0.7:
                Lt += 0.02
                t = shade(mat, dl=Lt - L0, hue=0.5, chroma=0.9)
            cache[mat] = t
        out[y, x, :3] = cache[mat]
    return Image.fromarray(out)


def rehue(im, h0, h1, to, max_L=0.62, min_C=0.03):
    """Recolour one material: every pixel whose OKLab hue lies in [h0, h1] degrees, lightness <= max_L
    and chroma >= min_C gets hue `to` (lightness and chroma kept), so a line can own a second colour
    (e.g. brown shells -> plum) without redrawing."""
    a = np.array(im.convert('RGBA'))
    m = _mask(a)
    cols = np.unique(a[m][:, :3], axis=0)
    lut = {}
    for c in cols:
        L, A, B = to_oklab(c.astype(float))
        Cc = np.hypot(A, B)
        h = np.degrees(np.arctan2(B, A)) % 360
        if h0 <= h <= h1 and L <= max_L and Cc >= min_C:
            r = np.radians(to)
            lut[tuple(c)] = tuple(int(v) for v in from_oklab(np.array([L, Cc * np.cos(r), Cc * np.sin(r)])))
    for c, n in lut.items():
        sel = m & (a[..., :3] == np.array(c)).all(-1)
        a[sel, :3] = n
    return Image.fromarray(a)
