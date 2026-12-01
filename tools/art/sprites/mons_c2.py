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


def apply(im, ops):
    allc = []
    for op in ops:
        d = op(im)
        im = C.put(im, d)
        allc += [tuple(c[:3]) for c in d.values()]
    return im, allc


# species whose new pixel-sprite generation (mon2_*) replaced the old design
REDESIGN = {'transformer', 'lenet', 'alphago', 'agi', 'softmax', 'boltzmann_machine', 'lora', 'alexnet'}

# redesigned species whose new back generation was not a true back view: keep the old back
OLD_BACK = {'lora'}

# old front kept, but the back was a mirrored front: new true back view (mon2_<id>_back)
NEW_BACK = {'hallucihound', 'proxy_ascendant'}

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
        eye(25, 15, (36, 36, 104), iris=(232, 170, 40), w=2, h=2)],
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
    'alphago': dict(_NEW),
    'softmax': dict(_NEW, fix=[
        fill((11, 24, 27, 34), (253, 232, 214), only_dark=170),
        eye(13, 26, (96, 30, 54), iris=(186, 70, 96), w=3, h=4),
        eye(21, 26, (96, 30, 54), iris=(186, 70, 96), w=3, h=4),
        px([(17, 30), (18, 30), (17, 31), (18, 31), (18, 32)], (236, 140, 52)),
        px([(12, 31), (25, 31), (26, 31)], (242, 136, 150))]),
    'boltzmann_machine': dict(_NEW, post=[fur(protect=[(6, 16, 32, 34)])], bpost=[fur()], fix=[
        fill((10, 20, 31, 23), (250, 248, 244), only_dark=120),
        eye(13, 21, (58, 40, 84), iris=(104, 92, 170), w=3, h=3),
        eye(22, 21, (58, 40, 84), iris=(104, 92, 170), w=3, h=3),
        px([(12, 27), (15, 27)], (78, 74, 140))]),
    'lora': dict(_NEW, back_box=(84, 84), back_vis=0.9),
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
    'char_rnn': dict(post=[fur(dark_max=120, protect=[(2, 14, 26, 38)])], bpost=[fur(dark_max=120)]),
    'constitution_ai': dict(fix=[eye(29, 9, (84, 40, 22), iris=(44, 22, 30), w=2, h=3)],
                            post=[fur(light=190, dark_max=120, protect=[(8, 4, 30, 26)])], bpost=[fur(light=190, dark_max=120)]),
    'quantizer': dict(post=[fur(dark_max=120, protect=[(10, 20, 36, 44)])], bpost=[fur(dark_max=120)]),
    'dropout': dict(post=[fur(dark_max=120, protect=[(0, 18, 26, 48)])], bpost=[fur(dark_max=120)]),
    'ulmfit': dict(post=[fur(light=185, dark_max=120, protect=[(4, 2, 28, 26)])], bpost=[fur(light=185, dark_max=120)]),
    'nanogpt': dict(smooth=4),
    'nanochat': dict(smooth=4),
    'proxy_mascot': dict(bpost=[fur()]),
    'proxy_student': dict(post=[fur(protect=[(14, 8, 32, 38)])], bpost=[fur()]),
    'proxy_needle': dict(post=[fur(protect=[(12, 8, 30, 38)])], bpost=[fur()]),
    'proxy_ascendant': dict(post=[fur(need=3, passes=4, protect=[(12, 20, 40, 32), (20, 32, 34, 48)])],
                            bpost=[fur(need=3, passes=4)]),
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


def opts(sid):
    o = dict(DEFAULT)
    o.update(SET.get(sid, {}))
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


def make(sid):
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
    for im, fx, post in ((front, o.get('fix'), o.get('post', ())), (back, o.get('back_fix'), o.get('bpost', ()))):
        im = C.clean(im, n=n, keep=keep, min_island=o.get('min_island', 4),
                     outline_new=o.get('outline_new', 3))
        if o.get('smooth', 0):
            im = C.despeckle(im, keep=keep, passes=1 + o['smooth'], contrast=o.get('glint', 0.22))
        for fn in post:
            im = fn(im)
        if fx:
            im, cols = apply(im, fx)
            im = C.merge_to(im, n=n, keep=list(keep) + sorted(set(cols)))
        out.append(im)
    return out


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
