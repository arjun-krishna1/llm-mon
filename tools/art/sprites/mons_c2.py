"""Sprite overhaul 2 (SPR-C2): creature battle sprites, second half of the roster.

    python3 tools/art/sprites/mons_c2.py              # all species owned here
    python3 tools/art/sprites/mons_c2.py lenet glove  # some

Runs AFTER mons2.build() (build.py): for every species from roster index 54 to the
end it re-reduces the generated source (tools/art/gen/raw/mon_<id>_*.png, or the
redesigned mon2_<id>_*.png where one exists) with per-species settings below, then
cleans at native size with clean2.clean (<=15 colours, coloured outline, no speckle,
hard alpha), then applies hand-placed pixels (faces, glints) and a final colour cap.
Originals of replaced sprites are archived in tools/art/sprites/archive/.
"""
import os
import re
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mons as M  # noqa: E402
import mons2 as M2  # noqa: E402
import clean2 as C  # noqa: E402
from calm import calm, unstroke  # noqa: E402
from common import SPRITES, ROOT, save  # noqa: E402

GEN_RAW = os.path.join(ROOT, 'tools', 'art', 'gen', 'raw')


def species():
    src = open(os.path.join(ROOT, 'src', 'game', 'data', 'roster.ts')).read()
    ids = re.findall(r"^\s+id: '([^']+)'", src, re.M)
    return ids[54:]


def raw(sid, side):
    """Redesigned source (mon2_) if present, else the original generation."""
    p2 = os.path.join(GEN_RAW, 'mon2_%s_%s.png' % (sid, side))
    if os.path.exists(p2) and side == 'back' and sid in NEW_BACK:
        return p2
    if os.path.exists(p2) and sid in REDESIGN and not (side == 'back' and sid in OLD_BACK):
        return p2
    return M2.raw(sid, side)


# ------------------------------------------------ hand-placed pixels ----
# fix / back_fix entries are lists of ops; each op is im -> {(x, y): rgb}

def eye(x, y, ink, glint=(255, 255, 255), iris=None, w=2, h=3):
    """A readable GBA eye with its top-left corner at (x, y). 2-wide: ink column with a
    white glint at the top-left and iris at the bottom. 3-wide: ink top row and left
    column, glint just inside the top-left, iris filling the lower right."""
    iris = iris or ink

    def op(im):
        d = {}
        for yy in range(h):
            for xx in range(w):
                d[(x + xx, y + yy)] = ink
        if w >= 3:
            for yy in range(1, h):
                for xx in range(1, w):
                    d[(x + xx, y + yy)] = iris
            d[(x + 1, y + 1)] = glint
        else:
            d[(x, y + 1 if h > 2 else y)] = glint
            for xx in range(w):
                d[(x + xx, y + h - 1)] = iris
            d[(x, y + h - 1)] = ink
        return d
    return op


def px(pts, col):
    """Fixed pixels: pts = [(x, y), ...] in one colour."""
    return lambda im: {p: col for p in pts}


def fill(box, col, only_dark=None, only=None):
    """Repaint opaque, non-edge pixels inside box=(x0, y0, x1, y1) (inclusive) with col;
    only_dark: only pixels darker than this luminance; only: only these colours."""
    def op(im):
        a = np.array(im.convert('RGBA'))
        e = C.edge_mask(a)
        d = {}
        x0, y0, x1, y1 = box
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if not (0 <= x < 64 and 0 <= y < 64) or not a[y, x, 3] or e[y, x]:
                    continue
                c = tuple(int(v) for v in a[y, x, :3])
                if only_dark is not None and C.lum(c) >= only_dark:
                    continue
                if only is not None and c not in only:
                    continue
                d[(x, y)] = col
        return d
    return op


def swap(src, col, box=(0, 0, 63, 63), edges=False):
    """Replace exact colour src (rgb) with col inside box (interior only unless edges)."""
    def op(im):
        a = np.array(im.convert('RGBA'))
        e = C.edge_mask(a)
        x0, y0, x1, y1 = box
        d = {}
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) == tuple(src) and (edges or not e[y, x]):
                    d[(x, y)] = col
        return d
    return op


def tint_grey_edges(col, max_sat=24):
    """Neutral grey outline pixels (what a coloured outline becomes around white fur)
    take a cool tinted line instead, e.g. slate blue for snow-white creatures."""
    def op(im):
        a = np.array(im.convert('RGBA')).astype(int)
        e = C.edge_mask(a)
        d = {}
        for y, x in zip(*np.nonzero(e)):
            r, g, b = a[y, x, :3]
            if max(r, g, b) - min(r, g, b) <= max_sat and 40 < C.lum((r, g, b)) < 170:
                d[(x, y)] = col
        return d
    return op


def grid(x, y, rows, cmap):
    """Hand-drawn pixel patch: rows of characters, cmap char -> rgb ('.' = leave)."""
    def op(im):
        d = {}
        for yy, row in enumerate(rows):
            for xx, ch in enumerate(row):
                if ch in cmap:
                    d[(x + xx, y + yy)] = cmap[ch]
        return d
    return op


LION = [
    "...OOOOOOOO...",
    "..OFLLLLLLFO..",
    ".OFLLFFFFLLFO.",
    "OFLGEFFFFGELFO",
    "OFLYYFFFFYYLFO",
    "OFFSFFFFFFSFFO",
    "OFFLLLNNLLLFFO",
    ".OFLLLNNLLLFO.",
    ".OFLMMMMMMLFO.",
    ".OFMWMMMMWMFO.",
    "..OFMMMMMMFO..",
    "...OFLLLLFO...",
    "....OOOOOO....",
]


def fur(light=200, need=3, passes=3, protect=(), dark_max=0):
    """Light-coat species: dark 1-2px fur strokes inside the coat take the coat colour.
    Pixels inside `protect` boxes (x0, y0, x1, y1, inclusive: faces) are kept."""
    def f(im):
        out = calm(unstroke(im, light=light, need=need, passes=passes), 4, 3)
        if dark_max:   # only dark strokes go; coloured rune marks stay
            a, b = np.array(im.convert('RGBA')), np.array(out)
            L = a[..., :3].astype(float) @ np.array([0.3, 0.55, 0.15])
            keep = (L >= dark_max) & (a[..., 3] > 0)
            b[keep] = a[keep]
            out = Image.fromarray(b)
        for x0, y0, x1, y1 in protect:
            out.paste(im.crop((x0, y0, x1 + 1, y1 + 1)), (x0, y0))
        return out
    return f


def cut(box):
    """Make every pixel in box=(x0, y0, x1, y1) (inclusive) transparent."""
    return lambda im: {(x, y): (0, 0, 0, 0) for y in range(box[1], box[3] + 1) for x in range(box[0], box[2] + 1)}


def recolor(box, pred, col):
    """Repaint opaque non-edge pixels in box whose rgb satisfies pred(rgb)."""
    def op(im):
        a = np.array(im.convert('RGBA'))
        e = C.edge_mask(a)
        x0, y0, x1, y1 = box
        return {(x, y): col for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)
                if 0 <= x < 64 and 0 <= y < 64 and a[y, x, 3] and not e[y, x] and pred(tuple(int(v) for v in a[y, x, :3]))}
    return op


def lift_rim(im, max_dark=0.25, ground=2, nb_min=70):
    """Rim rule (critique round 2): near-black only where the creature touches the ground.
    Silhouette-edge pixels darker than lum 45 that are not in the bottom `ground` rows of
    their column become a dark coloured tone of the material they border."""
    a = np.array(im.convert('RGBA'))
    m = a[..., 3] > 0
    e = C.edge_mask(a)
    H, W = m.shape
    out = a.copy()
    L = a[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])
    for y, x in zip(*np.nonzero(e)):
        if L[y, x] >= 45:
            continue
        col = np.nonzero(m[:, x])[0]
        if y >= col.max() - ground + 1:
            continue
        nb = [tuple(int(v) for v in a[yy, xx, :3]) for yy in range(max(0, y - 2), min(H, y + 3))
              for xx in range(max(0, x - 2), min(W, x + 3)) if m[yy, xx] and not e[yy, xx] and L[yy, xx] > nb_min]
        if not nb:
            continue
        mat = max(set(nb), key=nb.count)
        if C.lum(mat) < 70:   # dark material: take its lightest neighbour tone instead
            mat = max(set(nb), key=lambda c: C.lum(c))
        t = C.shade(mat, dl=-0.32, hue=0.5, chroma=0.9)
        for k in range(16):
            if 0.299 * t[0] + 0.587 * t[1] + 0.114 * t[2] >= 50:
                break
            t = C.shade(t, dl=0.05, hue=0.0, chroma=1.0)
        out[y, x, :3] = t
    return Image.fromarray(out)


def ceye(x, y, **kw):
    """The shared eye convention (clean2.gba_eye) as an op: 2x3 dark pupil, 1-px glint
    top-left, optional iris row / light socket on dark faces."""
    def op(im):
        a0 = np.array(im.convert('RGBA'))
        im2 = im.copy()
        C.gba_eye(im2, x, y, **kw)
        a1 = np.array(im2)
        return {(int(xx), int(yy)): tuple(int(v) for v in a1[yy, xx]) for yy, xx in zip(*np.nonzero((a0 != a1).any(-1)))}
    return op


def plates(colours, centre, n=5, tones=((156, 180, 216), (104, 130, 178), (70, 92, 140)),
           seam=(36, 46, 86), arc=(200, 340)):
    """Repaint every pixel of the given colours as n flat plates fanned around `centre`
    (angle sectors over `arc` degrees), one tone each in clear value steps, with a 1-px
    seam between plates: a mane of armour plates instead of rounded clusters."""
    import math
    cs = {tuple(c) for c in colours}

    def op(im):
        a = np.array(im.convert('RGBA'))
        H, W = a.shape[:2]
        cx, cy = centre
        sec = np.full((H, W), -1)
        for y in range(H):
            for x in range(W):
                if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) in cs:
                    ang = (math.degrees(math.atan2(y - cy, x - cx)) + 360) % 360
                    t = (ang - arc[0]) / (arc[1] - arc[0]) if arc[1] > arc[0] else 0
                    sec[y, x] = min(n - 1, max(0, int(t * n)))
        d = {}
        order = [0, 1, 0, 1, 2] if n == 5 else list(range(n))
        for y in range(H):
            for x in range(W):
                k = sec[y, x]
                if k < 0:
                    continue
                edge = any(0 <= y + dy < H and 0 <= x + dx < W and sec[y + dy, x + dx] >= 0 and sec[y + dy, x + dx] != k
                           for dy, dx in ((0, 1), (1, 0)))
                d[(x, y)] = seam if edge else tones[order[k] if k < len(order) else 2]
        return d
    return op


def apply(im, ops):
    allc = []
    for op in ops:
        d = op(im)
        im = C.put(im, d)
        allc += [tuple(c[:3]) for c in d.values() if len(c) < 4 or c[3]]
    return im, allc


# species whose new pixel-sprite generation (mon2_*) replaced the old design
REDESIGN = {'transformer', 'lenet', 'alphago', 'agi', 'softmax', 'boltzmann_machine', 'lora', 'alexnet',
            'proxy_student', 'proxy_needle', 'proxy_ascendant', 'perceptron_mk1'}

# redesigned species whose new back generation was not a true back view: keep the old back
OLD_BACK = set()

# old front kept, but the back was a mirrored front: new true back view (mon2_<id>_back)
NEW_BACK = {'hallucihound', 'proxy_ascendant'}

RIM_DARK = dict(ground=1, nb_min=24)   # dark-bodied species: coloured rim even on dark material

# per-species settings on top of mons2.TUNE (keys of mons2.reduce_mode + below):
#   premode  full-res mode filter size before the reduction (kills fine strokes)
#   keep     identity colours protected through quantisation (eyes, gems)
#   fix / back_fix   hand-placed pixels {(x, y): rgb} after cleaning
#   n        colour cap (default 15)
_NEW = dict(crop=(0, 0, 1, 1), contrast=0, line_w=0, final=[], touch=[], front_post=[], back_post=[],
            back_touch=[], accents=[], box=(64, 62), mb=1)
SET = {
    'transformer': dict(_NEW, fix=[
        tint_grey_edges((86, 98, 156)),
        fill((27, 14, 38, 25), (236, 240, 255), only_dark=70),
        fill((12, 14, 22, 24), (236, 240, 255), only_dark=70),
        eye(24, 14, (36, 36, 104), iris=(232, 170, 40), w=3, h=3),
        # the seven attention heads: one round sky-blue lens eye each
        *[px([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)], (64, 168, 240))
          for x, y in ((17, 6), (31, 2), (42, 6), (11, 12), (48, 12), (10, 20), (50, 20))]],
        back_fix=[tint_grey_edges((86, 98, 156))]),
    'lenet': dict(_NEW, back_fix=[tint_grey_edges((78, 96, 160))], fix=[
        tint_grey_edges((78, 96, 160)),
        swap((254, 251, 209), (253, 253, 253)),
        swap((91, 22, 30), (189, 205, 247)),
        fill((6, 30, 24, 40), (253, 253, 253), only_dark=200),
        eye(10, 31, (15, 42, 152), iris=(59, 198, 251), w=3, h=3),
        eye(18, 31, (15, 42, 152), iris=(59, 198, 251), w=3, h=3),
        px([(6, 37), (7, 37)], (232, 132, 156)),
        px([(7, 38), (8, 39), (9, 39)], (82, 108, 181))]),
    'alphago': dict(_NEW, box=(64, 63), mb=1, c1simplify=5, **RIM_DARK),
    'byte': dict(RIM_DARK, ground=0),
    'bpe': dict(RIM_DARK),
    'attention_head': dict(c1simplify=5),
    'softmax': dict(_NEW, fix=[
        fill((11, 24, 27, 34), (253, 232, 214), only_dark=170),
        eye(13, 26, (96, 30, 54), iris=(186, 70, 96), w=3, h=4),
        eye(21, 26, (96, 30, 54), iris=(186, 70, 96), w=3, h=4),
        px([(17, 30), (18, 30), (17, 31), (18, 31), (18, 32)], (236, 140, 52)),
        px([(12, 31), (25, 31), (26, 31)], (242, 136, 150))]),
    'boltzmann_machine': dict(_NEW, c1simplify=5, post=[fur(protect=[(6, 16, 32, 34)])], bpost=[fur()], fix=[
        fill((10, 20, 31, 23), (250, 248, 244), only_dark=120),
        eye(13, 21, (58, 40, 84), iris=(104, 92, 170), w=3, h=3),
        eye(22, 21, (58, 40, 84), iris=(104, 92, 170), w=3, h=3),
        px([(12, 27), (15, 27)], (78, 74, 140))]),
    'lora': dict(_NEW),
    'alexnet': dict(_NEW, fix=[
        swap((109, 5, 3), (178, 32, 20)),
        grid(25, 15, LION, dict(O=(120, 26, 14), F=(252, 178, 48), L=(255, 226, 150), S=(222, 112, 26),
                                G=(255, 255, 240), E=(70, 18, 20), Y=(255, 236, 96), N=(92, 26, 24),
                                M=(110, 18, 28), W=(255, 252, 240)))]),
    'hallucihound': dict(fix=[
        swap((11, 18, 24), (50, 42, 74)), swap((23, 22, 31), (62, 54, 90)),
        swap((37, 37, 45), (76, 70, 108)), swap((59, 58, 68), (104, 98, 138)),
        swap((5, 3, 6), (40, 28, 56)),
        eye(9, 32, (92, 10, 44), glint=(255, 220, 230), iris=(255, 64, 112), w=3, h=3)]),
    'capsule': dict(post=[fur(dark_max=120, protect=[(4, 38, 26, 60)])], bpost=[fur(dark_max=120)]),
    'char_rnn': dict(c1simplify=5, post=[fur(dark_max=120, protect=[(2, 14, 26, 38)])], bpost=[fur(dark_max=120)]),
    'constitution_ai': dict(fix=[eye(29, 9, (84, 40, 22), iris=(44, 22, 30), w=2, h=3)],
                            post=[fur(light=190, dark_max=120, protect=[(8, 4, 30, 26)])], bpost=[fur(light=190, dark_max=120)]),
    'quantizer': dict(c1simplify=5, post=[fur(dark_max=120, protect=[(10, 20, 36, 44)])], bpost=[fur(dark_max=120)]),
    'dropout': dict(post=[fur(dark_max=120, protect=[(0, 18, 26, 48)])], bpost=[fur(dark_max=120)]),
    'ulmfit': dict(post=[fur(light=185, dark_max=120, protect=[(4, 2, 28, 26)])], bpost=[fur(light=185, dark_max=120)]),
    'nanogpt': dict(smooth=4),
    'nanochat': dict(smooth=4),
    'proxy_mascot': dict(bpost=[fur()], cluster=6),
    'proxy_student': dict(_NEW, box=(62, 63), fix=[
        fill((13, 13, 28, 19), (255, 250, 240), only_dark=150),
        eye(14, 14, (40, 44, 96), iris=(52, 150, 230), w=3, h=4),
        eye(23, 14, (40, 44, 96), iris=(52, 150, 230), w=3, h=4),
        px([(19, 20), (20, 21), (21, 20)], (150, 60, 70))]),
    'proxy_needle': dict(_NEW, box=(62, 63), fix=[
        fill((15, 16, 31, 24), (255, 248, 236), only_dark=150),
        eye(16, 17, (40, 44, 96), iris=(52, 150, 230), w=3, h=4),
        eye(25, 17, (20, 90, 80), iris=(100, 240, 180), w=3, h=4),
        px([(21, 23), (22, 23)], (150, 60, 70))]),
    'proxy_ascendant': dict(_NEW, box=(64, 63), fix=[
        fill((18, 17, 36, 25), (255, 246, 230), only_dark=170),
        px([(21, 20), (22, 19), (23, 19), (24, 20), (30, 20), (31, 19), (32, 19), (33, 20)], (120, 54, 58)),
        px([(20, 22), (21, 22), (33, 22), (34, 22)], (246, 170, 180)),
        px([(26, 23), (27, 24), (28, 24), (29, 23)], (150, 60, 70)),
        grid(25, 30, [".CCCCC.", "CCCCCCC", "CBCCCBC", "CBCCCBC", "CPCRCPC", ".CCCCC."],
             dict(C=(255, 246, 228), B=(52, 150, 230), R=(200, 70, 90), P=(246, 170, 180)))]),
    'perceptron_mk1': dict(_NEW, box=(64, 62), fix=[
        eye(5, 31, (56, 22, 8), iris=(120, 44, 12), w=3, h=4),
        eye(12, 31, (56, 22, 8), iris=(120, 44, 12), w=3, h=4)]),
    'agi': dict(_NEW, box=(64, 64), mb=0, back_fix=[
        fill((18, 42, 30, 52), (226, 202, 240), only_dark=120),
        fill((34, 16, 40, 22), (252, 244, 248), only_dark=120)], fix=[
        fill((17, 28, 36, 37), (252, 244, 248), only_dark=150),
        fill((42, 44, 54, 54), (214, 192, 236), only_dark=110),
        eye(19, 30, (104, 36, 72), iris=(196, 84, 128), w=3, h=4),
        eye(30, 30, (104, 36, 72), iris=(196, 84, 128), w=3, h=4),
        px([(24, 36), (25, 37), (26, 37), (27, 36)], (150, 60, 96)),
        px([(17, 35), (18, 35), (34, 35), (35, 35)], (246, 182, 204))]),
}
DEFAULT = dict(smooth=2)


# kept (cleaned, not redrawn) species re-reduced from their source at SPR-C1's stage boxes
KEPT_STAGE = {'classifier', 'byte', 'char_rnn', 'rlhf', 'boltzmann_machine', 'attention_head', 'layernorm',
              'dropout', 'entropy', 'vq_vae', 'bpe', 'quantizer'}


def opts(sid):
    o = dict(DEFAULT)
    o.update(SET.get(sid, {}))
    if sid in KEPT_STAGE:
        import mons_c1 as C1
        o['box'], o['back_box'] = C1.STAGE_BOX[C1.STAGES[sid]]
    return o


def _tune_patch(sid, o):
    """Temporarily overlay our reduction settings on mons2.TUNE for one species."""
    old = M2.TUNE.get(sid)
    t = dict(old or {})
    for k in ('premode', 'contrast', 'line_w', 'box', 'back_box', 'back_vis', 'mb', 'thresh',
              'keep_contrast', 'despeckle', 'crop', 'back_dx', 'back_dy', 'back_line_w', 'drop_small',
              'colors', 'sat', 'back_crop', 'accents'):
        if k in o:
            t[k] = o[k]
    for k in ('final', 'touch', 'front_post', 'back_post', 'back_touch'):
        if k in o:
            t[k] = o[k]
    M2.TUNE[sid] = t
    return old


def make_m1(sid):
    """Species built by mons.py (hallucihound): its own reduction, then our cleaning."""
    src = M.load_source(sid)
    t = M.tune(sid)
    if t.get('dewisp'):
        src = M.dewisp(src, t['dewisp'], t.get('protect', ()))
    bp = raw(sid, 'back')
    if sid in NEW_BACK and os.path.exists(bp):
        return M.make_front(sid, src), native(M2.load(bp), 0)
    return M.make_front(sid, src), M.make_back(sid, src, M.load_back_source(sid))


# ------------------------------------------------------------- round 3 ----
# Species with a round-3 source (tools/art/gen/raw/c2r3_<id>_{front,back}.png, generated with
# SPR-C1's pixel-sprite prompt mons_c1.PIX + SIMPLE) go through SPR-C1's pipeline exactly:
# reduce_mode at the stage box, clean2.clean, clean2.simplify(3) + recolor_outline, baseline,
# then hand-placed pixels (R3_FACE / R3_BACK). One hand for the whole bestiary.
R3_REJECT = set()   # round-3 sources judged worse than round 2 at 4x side by side
def _pinkf(c):
    r, g, b = c
    return (r > 200 and r - g > 45 and 110 < b < r) or (r > 220 and g < 115 and 70 < b < 135)


NOBLUSH_F = recolor((0, 0, 63, 63), _pinkf, (250, 236, 200))

R3_FACE = {        # id -> list of ops (eye / px / fill / swap / grid / cut / recolor) on the front
    # Proxy: no hair curl on the head (a round cream blob with big blue eyes and a curl is too
    # close to an existing singing balloon creature): the lock lines become plain fur, the tuft goes
    'proxy_mascot': [NOBLUSH_F, recolor((17, 13, 37, 27), lambda c: C.lum(c) < 236, (254, 244, 213)), cut((24, 6, 37, 12))],
    'proxy_student': [NOBLUSH_F, recolor((15, 3, 34, 20), lambda c: C.lum(c) < 236, (253, 245, 215)), cut((27, 0, 36, 4)),
                      # the brief's perfect little graduation cap (and a silhouette the mascot does not have)
                      grid(15, 3, ["...................",
                                   "NNNNNNNNNNNNNNNNNNN",
                                   "BBBBBBBBBBBBBBBBBBy",
                                   "....NNNNNNNNNN....y",
                                   "....NNNNNNNNNN...yy"],
                           dict(N=(44, 52, 96), B=(70, 84, 140), y=(244, 186, 44)))],
    'proxy_needle': [NOBLUSH_F],
    'proxy_ascendant': [NOBLUSH_F],
    # faces that did not read at 1x (critique round 3 check): convention eyes, by hand
    'embedding': [ceye(21, 13, socket=(206, 222, 255)), ceye(28, 13, socket=(206, 222, 255))],
    'markov_chain': [ceye(10, 19, socket=(250, 236, 214)), ceye(16, 19, socket=(250, 236, 214))],
    'vgg': [ceye(25, 44, iris=(80, 60, 30)), ceye(31, 44, iris=(80, 60, 30))],
    'pixelcnn': [ceye(18, 23, socket=(250, 220, 120)), ceye(25, 23, socket=(250, 220, 120))],
    'hallucihound': [ceye(17, 21, iris=(230, 50, 90))],
    # AGI (round 3c): the orb's calm face, redrawn so it reads at 1x (amber eyes, small smile)
    'agi': [fill((13, 23, 38, 40), (252, 246, 222), only_dark=200), fill((14, 10, 44, 22), (252, 246, 222), only_dark=150),
            # a soft inner glow ring inside the orb (presence)
            lambda im: {(int(30 + 15.5 * np.cos(t)), int(30 + 15.5 * np.sin(t))): (255, 226, 140)
                        for t in np.linspace(0, 2 * np.pi, 220)
                        if im.getpixel((int(30 + 15.5 * np.cos(t)), int(30 + 15.5 * np.sin(t))))[3]},
            ceye(19, 27, w=3, h=4, pupil=(96, 52, 16), iris=(240, 160, 40)),
            ceye(29, 27, w=3, h=4, pupil=(96, 52, 16), iris=(240, 160, 40)),
            px([(24, 36), (25, 37), (26, 37), (27, 36)], (150, 90, 60))],
}
def _pink(c):
    r, g, b = c
    return r > 200 and r - g > 45 and b > 110 and b < r


NOBLUSH = recolor((0, 0, 63, 63), _pink, (250, 236, 200))   # Proxy line: no cheek blush (critique)

R3_BACK = {         # id -> list of ops on the back
    # AlexNet's back: the mane as the same five flat steel plates as the front, seen from behind
    'alexnet': [plates([(57, 103, 191), (22, 56, 122), (127, 171, 240)], (31, 50), arc=(185, 355))],
    'proxy_mascot': [cut((27, 8, 43, 19)), recolor((22, 18, 48, 40), lambda c: C.lum(c) < 236, (254, 244, 213))],
    'proxy_student': [cut((30, 2, 53, 13)), recolor((26, 12, 52, 40), lambda c: C.lum(c) < 236, (253, 245, 215)),
                      grid(25, 12, ["NNNNNNNNNNNNNNNNNNNNN", "BBBBBBBBBBBBBBBBBBBBB", "....NNNNNNNNNNNNN....",
                                   "....NNNNNNNNNNNNN...."], dict(N=(44, 52, 96), B=(70, 84, 140)))],
}
R3_TUNE = {k: dict(simplify=5, accent=170) for k in ('temperature', 'lenet', 'transformer', 'capsule', 'whisper',
                                          'micrograd', 'makemore', 'residual', 'markov_chain')}
R3_TUNE['word2vec'] = dict(RIM_DARK)
R3_TUNE['inception'] = dict(RIM_DARK)  # id -> overrides (box, back_box, back_vis, contrast, line_w, colors, feet, simplify)
BIG = {'agi', 'perceptron_mk1', 'lenet', 'alexnet', 'transformer', 'alphago', 'proxy_ascendant'}


# second round-3 designs (the first came back too close to existing creatures: a lilac
# long-eared fox for AGI, a multi-tailed lilac fox for the minGPT line)
R3_ALIAS = {'agi': 'agi_v3', 'mingpt': 'mingpt_v2', 'nanogpt': 'nanogpt_v3', 'nanochat': 'nanochat_v2', 'alexnet': 'alexnet_v3'}


def r3raw(sid, side):
    return os.path.join(GEN_RAW, 'c2r3_%s_%s.png' % (R3_ALIAS.get(sid, sid), side))


def r3_ok(sid):
    return os.path.exists(r3raw(sid, 'front')) and sid not in R3_REJECT


def r3_tune(sid):
    import mons_c1 as C1
    t = dict(colors=24, contrast=1.0, line_w=1.0, back_vis=0.86, feet=61, simplify=3)
    st = C1.STAGES.get(sid, (1, False))
    t['box'], t['back_box'] = C1.STAGE_BOX.get(st, ((62, 60), (64, 80)))
    if st == (1, True):
        t['line_w'] = 0.35
    if sid in BIG:
        t['box'], t['back_box'] = (64, 63), (64, 84)
    t.update(R3_TUNE.get(sid, {}))
    return t


def _r3src(sid, side):
    return C.key_pure_magenta(Image.open(r3raw(sid, side)))


def _r3reduce(src, box, t):
    return Image.fromarray(M2.reduce_mode(src, *box, colors=t['colors'], contrast=t['contrast'],
                                          line_w=t['line_w'], thresh=t.get('thresh', 0.5)))


def make_r3(sid):
    import mons_c1 as C1
    t = r3_tune(sid)
    spr = _r3reduce(_r3src(sid, 'front'), t['box'], t)
    front = M.place(np.array(spr), 64, 64, margin_bottom=2)
    if os.path.exists(r3raw(sid, 'back')):
        bs = _r3reduce(_r3src(sid, 'back'), t['back_box'], t)
    else:
        bs = _r3reduce(_r3src(sid, 'front').transpose(Image.FLIP_LEFT_RIGHT), t['back_box'], t)
    back = Image.new('RGBA', (64, 64))
    back.paste(bs, ((64 - bs.width) // 2 + t.get('back_dx', 0),
                    max(0, 64 - round(bs.height * t['back_vis']) + t.get('back_dy', 0))), bs)
    front = C.clean(front)
    back = C.clean(back, back=True)
    if t['simplify']:
        front = C.recolor_outline(C.simplify(front, t['simplify']), max_new=3)
        back = C.recolor_outline(C.simplify(back, t['simplify'], open_bottom=True), max_new=3, open_bottom=True)
    # plus the accent-aware pass used on the cleaned species: 1-3 px low-contrast texture
    # clusters merge, high-contrast glints / stars / eyes stay
    front = simplify(front, passes=3, max_size=t.get('cluster', 3), accent=t.get('accent', 110))
    back = simplify(back, passes=3, max_size=t.get('cluster', 3), accent=t.get('accent', 110))
    front = C1.baseline(front, t['feet'])
    cols_f, cols_b = [], []
    if sid in R3_FACE:
        front, cols_f = apply(front, R3_FACE[sid])
        front = C.recolor_outline(C.silhouette(front), max_new=3)
    if sid in R3_BACK:
        back, cols_b = apply(back, R3_BACK[sid])
        back = C.recolor_outline(C.silhouette(back), max_new=3, open_bottom=True)
    front, back = lift_rim(front, ground=t.get('ground', 2), nb_min=t.get('nb_min', 70)), lift_rim(back, ground=0)
    return C.merge_to(front, 15, sorted(set(cols_f))), C.merge_to(back, 15, sorted(set(cols_b)))


def make(sid):
    if r3_ok(sid):
        return make_r3(sid)
    o = opts(sid)
    if sid in M.SPECIES and sid not in M2.PROMPTS:
        return finish(sid, o, *make_m1(sid))
    old = _tune_patch(sid, o)
    try:
        t = M2.tune(sid)
        src = M2.load(raw(sid, 'front'))
        if t.get('crop'):
            x0, y0, x1, y1 = t['crop']
            src = src.crop((int(x0 * src.width), int(y0 * src.height), int(x1 * src.width), int(y1 * src.height)))
        if t.get('drop_small'):
            src = M2.drop_small(src, t['drop_small'])
        bp = raw(sid, 'back')
        back_src = M2.load(bp) if os.path.exists(bp) else None
        if back_src is not None and t.get('back_crop'):
            x0, y0, x1, y1 = t['back_crop']
            w, h = back_src.size
            back_src = back_src.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
        if back_src is not None and t.get('drop_small'):
            back_src = M2.drop_small(back_src, t['drop_small'])
        g = grid_sample(src) if (sid in REDESIGN and max(src.size) > 96 and o.get('grid', True)) else None
        if g is not None and g.width <= 64 and g.height <= 64:
            front = native(g, o.get('mb', 1))
        else:
            front = native(src, o.get('mb', 1)) if max(src.size) <= 96 else M2.make_front(sid, src)
        if back_src is not None and max(back_src.size) <= 96:
            back = native(back_src, o.get('back_mb', 0))
        else:
            back = M2.make_back(sid, src, back_src)
    finally:
        if old is None:
            M2.TUNE.pop(sid, None)
        else:
            M2.TUNE[sid] = old
    return finish(sid, o, front, back)


def finish(sid, o, front, back):
    n = o.get('n', 15)
    keep = o.get('keep', ())
    out = []
    for is_front, im, fx, post in ((True, front, o.get('fix'), o.get('post', ())),
                                   (False, back, o.get('back_fix'), o.get('bpost', ()))):
        im = C.clean(im, n=n, keep=keep, min_island=o.get('min_island', 4),
                     outline_new=o.get('outline_new', 3))
        if o.get('smooth', 0):
            im = C.despeckle(im, keep=keep, passes=1 + o['smooth'], contrast=o.get('glint', 0.22))
        for fn in post:
            im = fn(im)
        eyes_here = EYE_AT.get(sid, []) if (is_front and not has_eye(o.get('fix'))) else []
        if o.get('simplify', 2):
            im = simplify(im, passes=o.get('simplify', 2), max_size=o.get('cluster', 3),
                          protect=[(x - 2, y - 2, x + 3, y + 4) for x, y, *_ in eyes_here])
        if o.get('c1simplify', 3):   # round 3: SPR-C1's simplify + outline rebuild as well
            im = C.recolor_outline(C.simplify(im, o.get('c1simplify', 3), open_bottom=not is_front),
                                   max_new=3, open_bottom=not is_front)
        if eyes_here:
            fx = list(fx or []) + [eye(x, y, tuple(e[0]) if e else (44, 26, 44), w=2, h=3,
                                       iris=tuple(e[0]) if e else (44, 26, 44)) for x, y, *e in eyes_here]
        cols = []
        if fx:
            im, cols = apply(im, fx)
        im = lift_rim(im, ground=o.get('ground', 2) if is_front else 0, nb_min=o.get('nb_min', 70))
        im = C.merge_to(im, n=n, keep=list(keep) + sorted(set(cols)))
        out.append(im)
    return out


def has_eye(ops):
    return any(getattr(op, '__qualname__', '').startswith('eye.') for op in (ops or []))


def simplify(im, passes=2, max_size=3, protect=(), accent=120):
    """Bigger clusters: an interior same-colour cluster of <= max_size px (4-connected)
    takes the colour that surrounds it (the silhouette outline and `protect` boxes,
    e.g. eyes, are left alone). Turns re-quantised speckle into readable shapes."""
    a = np.array(im.convert('RGBA'))
    H, W = a.shape[:2]
    for _ in range(passes):
        m = a[..., 3] > 0
        e = C.edge_mask(a)
        key = a[..., 0].astype(int) * 65536 + a[..., 1].astype(int) * 256 + a[..., 2]
        key[~m] = -1
        seen = np.zeros((H, W), bool)
        out = a.copy()
        for y in range(H):
            for x in range(W):
                if not m[y, x] or e[y, x] or seen[y, x]:
                    continue
                k = key[y, x]
                comp, st = [], [(y, x)]
                seen[y, x] = True
                while st:
                    yy, xx = st.pop()
                    comp.append((yy, xx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        Y, X = yy + dy, xx + dx
                        if 0 <= Y < H and 0 <= X < W and not seen[Y, X] and key[Y, X] == k and not e[Y, X]:
                            seen[Y, X] = True
                            st.append((Y, X))
                if len(comp) > max_size:
                    continue
                if any(x0 <= xx < x1 and y0 <= yy < y1 for yy, xx in comp for x0, y0, x1, y1 in protect):
                    continue
                nb = [key[yy + dy, xx + dx] for yy, xx in comp for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                      if 0 <= yy + dy < H and 0 <= xx + dx < W and m[yy + dy, xx + dx]
                      and key[yy + dy, xx + dx] != k and not e[yy + dy, xx + dx]]
                if len(nb) < 2:
                    continue
                v = max(set(nb), key=nb.count)
                col = [(v >> 16) & 255, (v >> 8) & 255, v & 255]
                own = [(k >> 16) & 255, (k >> 8) & 255, k & 255]
                if abs(C.lum(own) - C.lum(col)) > accent:   # a deliberate glint / star / eye
                    continue
                for yy, xx in comp:
                    out[yy, xx, :3] = col
        a = out
    return Image.fromarray(a)


def _eye_table():
    import minis
    return {k: v for k, v in minis.EYES.items()}


EYE_AT = _eye_table()


def grid_sample(src, lo=5.0, hi=7.5):
    """The newer generations are pixel art drawn on a ~6px grid (a ~64px sprite shown
    enlarged). Find that grid (period and phase per axis, from where colour edges fall)
    and take each cell's majority colour: the generator's own pixels, no resampling
    blur. Returns None when no clean grid is found."""
    a = np.array(src.convert('RGBA')).astype(int)
    rgb = a[..., :3] * (a[..., 3:] > 127)

    def axis(edges, n):
        best = (0, None, None)
        tot = edges.sum() or 1
        for per in np.arange(lo, hi, 0.02):
            for off in np.arange(0, per, 0.5):
                pos = np.round(np.arange(off, n - 1, per)).astype(int)
                pos = pos[pos < len(edges)]
                sc = edges[pos].sum() / tot
                if sc > best[0]:
                    best = (sc, per, off)
        return best
    ex = (np.abs(np.diff(rgb, axis=1)).sum(-1) > 40).sum(0)
    ey = (np.abs(np.diff(rgb, axis=0)).sum(-1) > 40).sum(1)
    sx, px_, ox_ = axis(ex, a.shape[1])
    sy, py_, oy_ = axis(ey, a.shape[0])
    if sx < 0.45 or sy < 0.45:
        return None
    xs = np.arange(ox_ + 1, a.shape[1], px_)
    ys = np.arange(oy_ + 1, a.shape[0], py_)
    W, H = len(xs) - 1, len(ys) - 1
    out = np.zeros((H, W, 4), np.uint8)
    for j in range(H):
        for i in range(W):
            x0, x1 = int(round(xs[i])), int(round(xs[i + 1]))
            y0, y1 = int(round(ys[j])), int(round(ys[j + 1]))
            cx0, cx1 = x0 + (x1 - x0) // 4, x1 - (x1 - x0) // 4
            cy0, cy1 = y0 + (y1 - y0) // 4, y1 - (y1 - y0) // 4
            blk = a[cy0:max(cy1, cy0 + 1), cx0:max(cx1, cx0 + 1)].reshape(-1, 4)
            if (blk[:, 3] > 127).mean() < 0.5:
                continue
            blk = blk[blk[:, 3] > 127][:, :3]
            cols, cnt = np.unique(blk // 8, axis=0, return_counts=True)
            k = cols[int(np.argmax(cnt))]
            sel = (blk // 8 == k).all(1)
            out[j, i, :3] = blk[sel].mean(0)
            out[j, i, 3] = 255
    im = Image.fromarray(out)
    bb = im.getbbox()
    return im.crop(bb) if bb else None


def native(src, mb=1):
    """A source that is already pixel art at sprite size (keyed): crop to the body
    and stand it on the baseline, no resampling."""
    a = np.array(src.convert('RGBA'))
    a[..., 3] = np.where(a[..., 3] > 127, 255, 0)
    im = Image.fromarray(a)
    bb = im.getbbox()
    im = im.crop(bb)
    out = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    x = (64 - im.width) // 2
    out.paste(im, (x, 64 - mb - im.height), im)
    return out


def archive(sid):
    adir = os.path.join(HERE, 'archive')
    os.makedirs(adir, exist_ok=True)
    for side in ('front', 'back', 'icon'):
        p = os.path.join(SPRITES, 'mons', '%s_%s.png' % (sid, side))
        a = os.path.join(adir, '%s_%s.png' % (sid, side))
        if os.path.exists(p) and not os.path.exists(a):
            Image.open(p).save(a)


def build(only=None):
    res = {}
    for sid in species():
        if only and sid not in only:
            continue
        if not os.path.exists(raw(sid, 'front')) and sid not in M.SPECIES:
            continue
        archive(sid)
        f, b = make(sid)
        save(f, SPRITES, 'mons', sid + '_front.png')
        save(b, SPRITES, 'mons', sid + '_back.png')
        res[sid] = (f, b)
    return res


if __name__ == '__main__':
    r = build(sys.argv[1:] or None)
    print(len(r), 'spr_c2 creatures')
