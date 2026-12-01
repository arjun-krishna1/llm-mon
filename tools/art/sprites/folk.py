"""Overworld PEOPLE, construction standard v2 (sprite overhaul, Dec 2026).

chars/<id>.png: 48x96 = 3 cols x 4 rows of 16x24 frames.
Rows: down, up, left, right. Cols: stand (also the passing pose), step A, step B.
The engine cycles stand -> A -> stand -> B. Feet: shoe row y20, ground outline y21
(unchanged from v1, so every anchor and grass crop still lines up).

ONE construction standard for every person (see docs/reviews/SPRITES2_NOTES.md):
  * head 12 px wide (x2..13) and 10 rows tall for everybody, i.e. about half the
    figure; hair may add volume 1 px either side and above.
  * face (front): 5 visible rows; two 1x2 eyes at x5 / x10 (dark pupil over a
    lighter iris pixel), a mouth pixel pair, cheek shade on the right.
  * heights: adult T=1 (head y1..10, 5-row torso), short adult T=2 (4-row torso),
    kid T=3 (3-row torso). Shoulders sit directly under the chin.
  * builds: slim (6 px torso), regular (8 px torso), broad (8 px torso + wide
    sleeves / square shoulders), stout (belly 1 px wider each side, wide legs).
  * arms 2 px wide with a 2x1 hand; legs 3 px wide; shoes 4 px, toe-out.
  * every material is base + shadow + highlight, generated with hue shift
    (shadows cooler, highlights warmer), plus its own darker outline tone.
  * outline: 1 px, coloured per material; near-black only under the shoes.
  * light from the top-left. Side views are mirrored for the right-facing row,
    so their shading is mostly top-lit.
  * walk: legs alternate (lifted foot 1 px up, planted foot down), arms swing
    against the legs, upper body bobs 1 px down on the contact frames.
  * <= 15 colours + transparency per sheet (enforced at the end).
"""
import colorsys
import os
import sys

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import P, new, save, SPRITES  # noqa: E402

W, H = 16, 24
GROUND = (36, 28, 52, 255)   # == EYE: one near-black for pupils and the ground line

# ------------------------------------------------------------------ colour --


def _hsv(c):
    return colorsys.rgb_to_hsv(c[0] / 255, c[1] / 255, c[2] / 255)


def _rgb(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h % 1.0, max(0, min(1, s)), max(0, min(1, v)))
    return (round(r * 255), round(g * 255), round(b * 255), 255)


def _toward(h, target, amt):
    """Move hue h (0..1) toward target hue by amt (fraction of a turn)."""
    d = ((target - h + 0.5) % 1.0) - 0.5
    step = max(-abs(amt), min(abs(amt), d))
    return h + step


def ramp(base, sh=0.70, li=0.42, outl=0.42, cool=0.045, warm=0.03, sat_s=1.12):
    """base RGB(A) -> {2: light, 1: mid, 0: shadow, -1: outline} hue-shifted."""
    h, s, v = _hsv(base)
    grey = s < 0.12
    hs = _toward(h, 0.68, cool)          # shadows drift toward blue-violet
    hl = _toward(h, 0.14, warm)          # lights drift toward warm yellow
    if grey:
        # neutral greys/whites: tint the shadow cool, the light warm
        shadow = _rgb(0.66, s + 0.10, v * sh)
        light = _rgb(0.12, max(0, s - 0.04) + 0.03, v + (1 - v) * li)
        out = _rgb(0.70, s + 0.22, v * outl)
    else:
        shadow = _rgb(hs, min(1, s * sat_s + 0.04), v * sh)
        light = _rgb(hl, s * 0.80, v + (1 - v) * li)
        out = _rgb(_toward(h, 0.72, cool * 1.6), min(1, s * 1.15 + 0.12), v * outl)
    return {2: light, 1: tuple(base[:3]) + (255,), 0: shadow, -1: out}


def ramp3(dark, mid, light, outl=None):
    """Hand-made ramp from three given tones (outline derived from the dark one)."""
    h, s, v = _hsv(dark)
    o = outl or _rgb(_toward(h, 0.72, 0.05), min(1, s * 1.1 + 0.1), v * 0.55)
    return {2: tuple(light[:3]) + (255,), 1: tuple(mid[:3]) + (255,), 0: tuple(dark[:3]) + (255,), -1: o}


def _c(s):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), 255)


SKINS = {
    'fair': ramp3(_c('#d88a6c'), _c('#f4bc94'), _c('#fde2c4'), _c('#94504a')),
    'warm': ramp3(_c('#bc7454'), _c('#e3a274'), _c('#f8cca0'), _c('#7a3c34')),
    'tan': ramp3(_c('#985a40'), _c('#c48660'), _c('#e2ac80'), _c('#5c2c28')),
    'medium': ramp3(_c('#8a5236'), _c('#b0764e'), _c('#d49c6c'), _c('#56291f')),
    'deep': ramp3(_c('#683a2a'), _c('#95603e'), _c('#c08a5c'), _c('#45231d')),
}
EYE = _c('#241c34')
WHITE_PX = _c('#fcfcf8')

# ------------------------------------------------------------------ canvas --
# Each pixel holds (material, tone) or None. tone: 2 light, 1 mid, 0 shadow,
# -1 the material's outline tone (used for inner lines).


class Grid:
    def __init__(self):
        self.g = [[None] * W for _ in range(H)]

    def set(self, x, y, mat, tone=1):
        if 0 <= x < W and 0 <= y < H:
            self.g[y][x] = (mat, tone)

    def get(self, x, y):
        if 0 <= x < W and 0 <= y < H:
            return self.g[y][x]
        return None

    def clear(self, x, y):
        if 0 <= x < W and 0 <= y < H:
            self.g[y][x] = None

    def hl(self, x0, x1, y, mat, tone=1):
        for x in range(x0, x1 + 1):
            self.set(x, y, mat, tone)

    def vl(self, x, y0, y1, mat, tone=1):
        for y in range(y0, y1 + 1):
            self.set(x, y, mat, tone)

    def tone_if(self, x, y, mats, tone):
        p = self.get(x, y)
        if p and p[0] in mats:
            self.set(x, y, p[0], tone)

    def shift_rows(self, y0, y1, dy):
        """Move rows y0..y1 by dy (down positive), clearing what is vacated."""
        rows = [self.g[y][:] for y in range(y0, y1 + 1)]
        for y in range(y0, y1 + 1):
            self.g[y] = [None] * W
        for i, r in enumerate(rows):
            yy = y0 + i + dy
            if 0 <= yy < H:
                for x in range(W):
                    if r[x] is not None:
                        self.g[yy][x] = r[x]

    def mirror(self):
        for y in range(H):
            self.g[y] = self.g[y][::-1]

    def copy(self):
        n = Grid()
        n.g = [r[:] for r in self.g]
        return n


# ---------------------------------------------------------------- geometry --
# Three classes (critic round-3 targets), all with the shoes on row 20:
#   adult  - head 8 rows on a 10-px skull, torso 6, legs 4: 19 rows (head 0.42)
#            tall: torso 5, legs 5 (longer-legged, leaner); small / elder 18 rows
#   hero   - the young leads and teens: head 10 rows (hair 5, face 5), torso 5,
#            legs 3: 19 rows (head 0.53), the reference's construction
#   Row 0 stays empty for everyone (the crown is on row 2, its outline on 1).
#   kid    - head 9 rows (hair 4, face 5), torso 4, legs 2: 16 rows
# Hair templates are written for the adult head; a hero head inserts 3 hair
# rows and a kid head 1 (EXTRA), so every style works for every class.
HEIGHTS = {
    # name: (T head top, head rows, S0 shoulder row, HIP seat row)
    'adult': (2, 8, 10, 16),
    'tall': (2, 8, 10, 15),
    'small': (3, 8, 11, 16),
    'elder': (3, 8, 11, 16),
    'hero': (2, 10, 12, 17),
    'kid': (5, 9, 14, 18),
}
HEIGHTS['short'] = HEIGHTS['small']
EXTRA = {8: 0, 9: 1, 10: 2}


class Geo:
    """Vertical layout for one class. Nothing is drawn on row 0 or columns
    0/1/14/15 (the outline needs that margin)."""

    def __init__(self, height='adult', build='regular'):
        self.height = height
        self.build = build
        self.T, self.HR, self.S0, self.HIP = HEIGHTS[height]
        self.X = EXTRA[self.HR]          # extra hair rows above the face
        self.F = self.T + self.X         # face origin: eyes on F+4..5, mouth F+6, chin F+7
        self.SHOE = 20
        self.neck = False
        self.hw = 4 if build in ('broad', 'stout') else 3
        self.arm_w = 1 if build == 'lean' else 2
        self.kid = height == 'kid'
        self.cls = 'hero' if height == 'hero' else ('kid' if height == 'kid' else 'adult')

    @property
    def tx0(self):
        return 8 - self.hw

    @property
    def tx1(self):
        return 7 + self.hw


def head_spans(n, side=False):
    """Skull row spans for an n-row head: two narrow rows at the top and at
    the chin, the full 10 px (x3..12) in between."""
    sp = {}
    for r in range(n):
        if r == 0 or r == n - 1:
            sp[r] = (5, 10) if not (side and r == n - 1) else (5, 9)
        elif r == 1 or r == n - 2:
            sp[r] = (4, 11)
        else:
            sp[r] = (3, 12)
    return sp


# ------------------------------------------------------------------- head --
DARK_SKINS = ('tan', 'medium', 'deep')


def head(gr, geo, d, skin='skin', skin_kind='fair'):
    """No ears outside the outline; 1x2 eyes on face rows 4-5 (x5 / x10 front,
    x4 side) with a lit brow pixel above; a pale eye-white on darker skin."""
    T, n, F = geo.T, geo.HR, geo.F
    side = d == 'left'
    for r, (x0, x1) in head_spans(n, side).items():
        gr.hl(x0, x1, T + r, skin, 1)
    for r in range(2, n - 2):
        gr.set(12, T + r, skin, 0)
    gr.set(11, T + n - 2, skin, 0)
    if not side:
        gr.hl(9, 10, T + n - 1, skin, 0)
        if d == 'down':
            for x in (5, 10):
                gr.set(x, F + 4, 'eye', 1)
                gr.set(x, F + 5, 'eye', 1)
                gr.set(x, F + 3, skin, 2)
            if skin_kind in DARK_SKINS:
                gr.set(6, F + 4, 'white', 0); gr.set(9, F + 4, 'white', 0)
            gr.set(7, F + 6, skin, -1); gr.set(8, F + 6, skin, 0)
        else:
            gr.set(3, F + 4, skin, 0); gr.set(12, F + 4, skin, 0)      # ear hint inside
    else:
        gr.hl(7, 9, T + n - 1, skin, 0)
        gr.set(2, F + 5, skin, 1)                                     # nose bump
        gr.set(4, F + 4, 'eye', 1); gr.set(4, F + 5, 'eye', 1)
        gr.set(4, F + 3, skin, 2)
        if skin_kind in DARK_SKINS:
            gr.set(3, F + 4, 'white', 0)
        gr.set(4, F + 6, skin, -1)                                    # mouth
        gr.set(8, F + 4, skin, 0); gr.set(9, F + 4, skin, -1)         # ear, inside the outline
        gr.set(8, F + 5, skin, 0)


# ------------------------------------------------------------------- hair --
# Templates: rows r = -1 .. 9 relative to the head top T (row 0 = first head
# row); 16 columns, absolute x. Symbols:
#   h hair mid, H hair shadow, j hair light, o hair outline tone (inner line)
#   s skin mid, S skin shadow (re-expose skin), - erase to transparent
#   a A b accessory-1 mid / shadow / light; x X y accessory-2 mid / shadow / light
#   . leave what is underneath
HAIR = {}


def _tpl(block):
    rows = [r.split('|', 1)[1] if '|' in r else r for r in block.strip('\n').split('\n')]
    return [r.ljust(16, '.')[:16] for r in rows]


SYM = {
    'h': ('hair', 1), 'H': ('hair', 0), 'j': ('hair', 2), 'o': ('hair', -1),
    's': ('skin', 1), 'S': ('skin', 0), 't': ('skin', 2),
    'a': ('acc', 1), 'A': ('acc', 0), 'b': ('acc', 2), 'O': ('acc', -1),
    'x': ('acc2', 1), 'X': ('acc2', 0), 'y': ('acc2', 2),
    'w': ('white', 1), 'e': ('eye', 1),
}


def expand(rows, extra):
    """Adult template -> hero (extra 3) / kid (extra 1): repeat hair rows
    above the face so the hair mass, not the face, gets taller."""
    if not extra:
        return rows
    hat = any(c in 'aAbxX' for c in rows[2]) if len(rows) > 2 else False
    r1 = rows[1]
    r2 = rows[2] if len(rows) > 2 else rows[1]
    if hat:
        ins = {1: [r1], 2: [r1, r1]}[extra]
    else:
        ins = {1: [r2], 2: [r1, r2]}[extra]
    # inserted rows are body of the hair mass: no repeated highlight slab
    ins = [r.replace('j', 'h') for r in ins]
    return rows[:2] + ins + rows[2:]


def stamp(gr, rows, y0, mirror=False):
    for i, row in enumerate(rows):
        y = y0 + i
        if y < 0:
            continue
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            xx = 15 - x if mirror else x
            if ch == '-':
                gr.clear(xx, y)
            else:
                m, t = SYM[ch]
                # the top frame row has no room for an outline above it: a tuft
                # that reaches it is drawn in its own outline tone instead
                gr.set(xx, y, m, -1 if y == 0 else t)


# ------------------------------------------------------------------- body --
# Small parts (sleeves, trousers, shoes) are base + shadow only; the highlight
# tone is kept for hair and big coats, so the torso reads as one cluster.
# Outfit keys: coat None|'short'|'long'|'robe'; legs 'pants'|'shorts'|'skirt'|
# 'dress' (A-line from the waist)|'longskirt'|'hakama'; waist True = a fitted,
# narrower waist and shoulders (women's tops).
def _arm_front(gr, geo, side, swing, mat, sleeve_rows, run=False):
    S0, HIP = geo.S0, geo.HIP
    w = geo.arm_w
    if side == 0:
        xs = (geo.tx0 - w, geo.tx0 - 1) if w == 2 else (geo.tx0 - 1,)
    else:
        xs = (geo.tx1 + 1, geo.tx1 + w) if w == 2 else (geo.tx1 + 1,)
    hand_y = HIP if swing == 0 else (HIP + 1 if swing > 0 else HIP - 1)
    if run and swing:
        hand_y = HIP - (3 if swing < 0 else 2)
    hand_y = min(hand_y, geo.SHOE - 2)
    for y in range(S0 + 1, hand_y):
        m = mat if (y - S0) <= sleeve_rows else 'skin'
        for i, x in enumerate(xs):
            if side == 0:
                t = 1 if i == 0 else 0
            else:
                t = 1 if (i == 0 and len(xs) == 2) else 0
            gr.set(x, y, m, t)
    for x in xs:
        gr.set(x, hand_y, 'skin', 1 if side == 0 else 0)


def _leg_range(geo):
    if geo.build == 'stout':
        return ((3, 6), (9, 12))      # wide stance under a round belly
    if geo.build == 'broad':
        return ((4, 6), (9, 11))
    return ((5, 6), (9, 10))


def body_front(gr, geo, o, f, back=False, run=False):
    """f: 0 stand, 1 step A (viewer-left leg lifted), 2 step B (viewer-right)."""
    S0, HIP, SHOE = geo.S0, geo.HIP, geo.SHOE
    x0, x1 = geo.tx0, geo.tx1
    coat = o.get('coat')
    legs = o.get('legs', 'pants')
    stout = geo.build == 'stout'
    fitted = o.get('waist', False)
    sleeves = o.get('sleeves', 9)
    outer = 'coat' if coat else 'top'
    # ---- torso
    for y in range(S0, HIP):
        a, b = x0, x1
        if stout and y >= S0 + 2:
            a, b = a - 1, b + 1
        if fitted and y == HIP - 1 and HIP - S0 >= 3:
            a, b = a + 1, b - 1
        gr.hl(a, b, y, 'top', 1)
        gr.set(b, y, 'top', 0)
    if geo.arm_w == 2 and not fitted and geo.build != 'stout':
        # shoulder line over the arm tops; broad shoulders are square to the edge
        ext = 2 if geo.build == 'broad' else 1
        gr.hl(x0 - ext, x1 + ext, S0, outer, 1)
        gr.set(x1 + ext, S0, outer, 0)
    if not back:
        gr.set(7, S0, 'top', 0); gr.set(8, S0, 'top', 0)       # neckline
    else:
        gr.hl(6, 9, S0, 'top', 0)                              # back collar
    if coat:
        for y in range(S0, HIP):
            a, b = x0, x1
            if stout and y >= S0 + 2:
                a, b = a - 1, b + 1
            if back or coat == 'robe':
                gr.hl(a, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
            else:
                gr.hl(a, 6, y, 'coat', 1)
                gr.hl(9, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
                gr.set(9, y, 'coat', 0)
        gr.set(x0, S0 + 1, 'coat', 2)
        if back:
            gr.hl(6, 9, S0, 'coat', 0)
            gr.vl(7, S0 + 2, HIP - 1, 'coat', 0)
        elif coat == 'robe':
            for i in range(3):
                gr.set(6 + i, S0 + i, 'coat', 0)               # crossed collar
        else:
            gr.set(6, S0, 'coat', 2); gr.set(9, S0, 'coat', 1)
    # ---- arms (2 px swing)
    arm_l, arm_r = {0: (0, 0), 1: (-1, 1), 2: (1, -1)}[f]
    if back:
        arm_l, arm_r = arm_r, arm_l
    _arm_front(gr, geo, 0, arm_l, outer, sleeves, run)
    _arm_front(gr, geo, 1, arm_r, outer, sleeves, run)
    # ---- legs
    lift = {0: (0, 0), 1: (2, 0), 2: (0, 2)}[f]
    if run:
        lift = {0: (0, 0), 1: (3, 0), 2: (0, 3)}[f]
    if geo.kid:
        lift = tuple(min(v, 1) for v in lift)
    lx = _leg_range(geo)
    skin_from = {'pants': 99, 'shorts': HIP + 2, 'skirt': HIP + 2, 'dress': SHOE - 1,
                 'longskirt': SHOE, 'hakama': SHOE}.get(legs, 99)
    a, b = (x0 - 1, x1 + 1) if stout else (x0, x1)
    gr.hl(a, b, HIP, 'bot', 1)
    gr.set(b, HIP, 'bot', 0)
    if stout:
        gr.hl(a, b, HIP - 1, 'top', 1); gr.set(b, HIP - 1, 'top', 0)   # the belly
    for side in (0, 1):
        la, lb = lx[side]
        up = lift[side]
        for y in range(HIP + 1, SHOE - up):
            m = 'skin' if y >= skin_from else 'bot'
            for x in range(la, lb + 1):
                t = 0 if (side == 1 and x == lb) or (side == 0 and x == lb and lb - la >= 2) else 1
                gr.set(x, y, m, t)
        sy = SHOE - up
        if back:
            gr.hl(la, lb, sy, 'shoe', 0)
        elif up:
            gr.hl(la, lb, sy, 'shoe', 1)
            gr.set(lb if side else la, sy, 'shoe', 0)
        else:
            sx0, sx1 = (la - 1, lb) if side == 0 else (la, lb + 1)
            gr.hl(sx0, sx1, sy, 'shoe', 1)
            gr.set(sx1, sy, 'shoe', 0)
    # ---- skirts and dresses: A-line from the waist
    if legs == 'skirt':
        for i, y in enumerate((HIP, HIP + 1)):
            gr.hl(x0 - i, x1 + i, y, 'bot', 1)
            gr.set(x1 + i, y, 'bot', 0)
        gr.set(7, HIP + 1, 'bot', 0)
    elif legs in ('dress', 'longskirt', 'hakama'):
        last = SHOE - (2 if legs == 'dress' else 1)
        for y in range(HIP, last + 1):
            w = min(2, (y - HIP + 1) // 2) if legs != 'hakama' else min(2, 1 + (y - HIP) // 2)
            gr.hl(x0 - w, x1 + w, y, 'bot', 1)
            gr.set(x1 + w, y, 'bot', 0)
            gr.set(x1 + w - 1, y, 'bot', 0 if y > HIP else 1)
        gr.set(x0, HIP, 'bot', 2)
        if legs == 'hakama':
            for y in range(HIP + 1, last + 1):
                gr.set(7, y, 'bot', -1)
                gr.set(5, y, 'bot', 0)
        else:
            gr.set(7, last, 'bot', 0)
    # ---- coat skirts
    if coat in ('short', 'long', 'robe'):
        last = {'short': HIP + 1, 'long': SHOE - 1, 'robe': SHOE - 1}[coat]
        for y in range(HIP, last + 1):
            w = 1 if (coat != 'short' and y >= HIP + 2) else 0
            if coat == 'robe' and y >= HIP + 1:
                w = 1
            a, b = x0 - w - (1 if stout else 0), x1 + w + (1 if stout else 0)
            if back or coat == 'robe':
                gr.hl(a, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
                gr.set(7, y, 'coat', 0)
            else:
                gr.hl(a, 6, y, 'coat', 1)
                gr.hl(9, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
        if not back and coat == 'long':
            for y in range(HIP, last + 1):
                gr.set(7, y, 'bot', 1); gr.set(8, y, 'bot', 0)
            # side split: the hem kicks out on the step frames
            if f:
                side_x = x0 - 1 if f == 1 else x1 + 1
                gr.set(side_x, last, 'coat', 0)


def body_side(gr, geo, o, f, run=False):
    """Left-facing profile. f: 0 stand, 1 near leg forward, 2 near leg back."""
    S0, HIP, SHOE = geo.S0, geo.HIP, geo.SHOE
    coat = o.get('coat')
    legs = o.get('legs', 'pants')
    sleeves = o.get('sleeves', 9)
    outer = 'coat' if coat else 'top'
    stout = geo.build == 'stout'
    x0, x1 = {'lean': (5, 9), 'regular': (4, 9), 'broad': (4, 10), 'stout': (4, 10)}[geo.build]
    for y in range(S0, HIP):
        a = x0 - (1 if stout and y >= S0 + 2 else 0)
        if y == S0:
            a += 1
        gr.hl(a, x1, y, outer, 1)
        gr.set(x1, y, outer, 0)
    if coat and coat != 'robe':
        gr.set(x0 + 1, S0 + 1, 'coat', 2)
        gr.set(x0, S0 + 1, 'top', 1); gr.set(x0, S0 + 2, 'top', 1)
    stride = {0: 0, 1: 1, 2: -1}[f]
    reach = 3 if run else (1 if geo.kid else 2)
    skin_from = {'pants': 99, 'shorts': HIP + 2, 'skirt': HIP + 2, 'dress': SHOE - 1,
                 'longskirt': SHOE, 'hakama': SHOE}.get(legs, 99)
    gr.hl(x0 + 1, x1, HIP, 'bot', 1)
    gr.set(x1, HIP, 'bot', 0)
    if stout:
        gr.set(x0, HIP, 'bot', 1)
    n = SHOE - HIP - 1
    if stride == 0:
        for y in range(HIP + 1, SHOE):
            m = 'skin' if y >= skin_from else 'bot'
            gr.hl(5, 6, y, m, 1); gr.hl(7, 8, y, m, 0)
        gr.hl(4, 7, SHOE, 'shoe', 1); gr.set(8, SHOE, 'shoe', 0)
    else:
        for k in range(1, n + 1):
            y = HIP + k
            m = 'skin' if y >= skin_from else 'bot'
            off = round(reach * k / n)
            fx = 7 + stride * off
            nx = 6 - stride * off
            gr.set(fx, y, m, 0); gr.set(fx + 1, y, m, 0)
            gr.set(nx - 1, y, m, 1); gr.set(nx, y, m, 1)
        nxs = 6 - stride * reach
        fxs = 7 + stride * reach
        if stride > 0:
            gr.hl(max(2, nxs - 2), nxs, SHOE, 'shoe', 1)
            gr.hl(fxs, fxs + 1, SHOE, 'shoe', 0); gr.set(min(13, fxs + 2), SHOE - 1, 'shoe', 0)
        else:
            gr.hl(max(2, fxs - 2), fxs, SHOE, 'shoe', 0)
            gr.hl(nxs - 1, nxs, SHOE, 'shoe', 1); gr.set(min(13, nxs + 1), SHOE - 1, 'shoe', 1)
    if legs == 'skirt':
        gr.hl(x0, x1, HIP, 'bot', 1); gr.hl(x0 - 1, x1 + 1, HIP + 1, 'bot', 1)
        gr.set(x1 + 1, HIP + 1, 'bot', 0)
    elif legs in ('dress', 'longskirt', 'hakama'):
        last = SHOE - (2 if legs == 'dress' else 1)
        for y in range(HIP, last + 1):
            w = min(2, (y - HIP + 1) // 2)
            gr.hl(x0 - w + 1, x1 + w, y, 'bot', 1); gr.set(x1 + w, y, 'bot', 0)
        if legs == 'hakama':
            for y in range(HIP + 1, last + 1):
                gr.set(6, y, 'bot', 0)
    if coat:
        last = {'short': HIP + 1, 'long': SHOE - 1, 'robe': SHOE - 1}[coat]
        for y in range(HIP, last + 1):
            w = 1 if (coat != 'short' and y >= HIP + 2) else 0
            back_w = w + (1 if (coat == 'long' and stride and y >= last - 1) else 0)
            gr.hl(x0 + 1 - w, x1 + back_w, y, 'coat', 1)
            gr.set(x1 + back_w, y, 'coat', 0)
    # near arm in front of the body, its own value with a dark line behind it
    swing = -{0: 0, 1: 1, 2: -1}[f]
    if run and swing:
        swing *= 2
    ax = 6
    hy = HIP if swing == 0 else HIP - 1
    if run and swing:
        hy = HIP - 2
    rows = list(range(S0 + 1, hy))
    for i, y in enumerate(rows):
        t = i / max(1, len(rows) - 1)
        x = ax + round(-swing * 2 * t)
        m = outer if (y - S0) <= sleeves else 'skin'
        gr.set(x, y, m, 1)
        if geo.arm_w == 2:
            gr.set(x + 1, y, m, 1)
        bx = x + geo.arm_w
        back_px = gr.get(bx, y)
        if back_px and back_px[0] in ('top', 'coat'):
            gr.set(bx, y, back_px[0], -1)
    gr.set(ax, S0, outer, 2 if coat else 1)
    hx = ax + round(-swing * 2)
    gr.set(hx, hy, 'skin', 1)
    if geo.arm_w == 2:
        gr.set(hx + 1, hy, 'skin', 0)


# ---------------------------------------------------------------- outline --
def render(gr, cols):
    """grid -> RGBA image with a coloured 1 px outline."""
    im = new(W, H)
    px = im.load()
    for y in range(H):
        for x in range(W):
            p = gr.g[y][x]
            if p:
                px[x, y] = cols[p[0]][p[1]]
    # outline: darkest neighbour outline tone; ground under shoes
    out = im.copy()
    op = out.load()
    for y in range(H):
        for x in range(W):
            if gr.g[y][x]:
                continue
            cands = []
            for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and 0 <= yy < H and gr.g[yy][xx]:
                    m = gr.g[yy][xx][0]
                    if m == 'shoe' and dy == -1:
                        cands.append(GROUND)
                    else:
                        cands.append(_outline_tone(cols[m]))
            if cands:
                op[x, y] = min(cands, key=_luma)
    return out


def declutter(im, keep=()):
    """Clean clusters (critic: <= 80 stray pixels per sheet): a pixel whose
    colour matches none of its 8 neighbours is merged into its neighbourhood -
    an outline pixel into the commonest neighbouring outline tone, an inner
    pixel into the commonest 4-neighbour colour. Eyes and eye-whites stay."""
    from collections import Counter
    w, h = im.size
    src = im.copy().load()
    px = im.load()

    def edge(x, y):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            xx, yy = x + dx, y + dy
            if not (0 <= xx < w and 0 <= yy < h) or src[xx, yy][3] == 0:
                return True
        return False

    for y in range(h):
        for x in range(w):
            c = src[x, y]
            if c[3] == 0 or c in keep:
                continue
            nb8 = [src[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                   if (dx or dy) and 0 <= x + dx < w and 0 <= y + dy < h]
            if any(n == c for n in nb8):
                continue
            if edge(x, y):
                cands = [src[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                         if (dx or dy) and 0 <= x + dx < w and 0 <= y + dy < h
                         and src[x + dx, y + dy][3] and edge(x + dx, y + dy)
                         and src[x + dx, y + dy] not in keep]
            else:
                cands = [src[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                         if src[x + dx, y + dy][3] and src[x + dx, y + dy] not in keep]
            if cands:
                px[x, y] = Counter(cands).most_common(1)[0][0]
    return im


def _luma(c):
    return c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114


def _outline_tone(ramp_):
    """One outline rule (critic round 3): the outer line is a DARK TINTED tone
    of the material it borders - its outline ramp step, brought into luma
    25-50 while keeping the hue - never pure black. Ink-black (GROUND) is
    only the ground line under the shoes."""
    o = ramp_[-1]
    lo, hi = 28, 48
    lu = _luma(o)
    if lu > hi:
        k = hi / lu
        o = tuple(round(o[i] * k) for i in range(3)) + (255,)
    elif lu < lo:
        add = lo - lu
        o = tuple(min(255, round(o[i] + add)) for i in range(3)) + (255,)
    return o


def _lab(c):
    def f(u):
        u /= 255.0
        return ((u + 0.055) / 1.055) ** 2.4 if u > 0.04045 else u / 12.92
    r, g, b = f(c[0]), f(c[1]), f(c[2])
    x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883

    def h(t):
        return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return (116 * h(y) - 16, 500 * (h(x) - h(y)), 200 * (h(y) - h(z)))


def limit_colours(sheet, maxc=15, protect=(), _ink_ok=False):
    """Merge the perceptually closest colour pairs (CIELAB) until the sheet has
    <= maxc colours. A protected colour (hair / skin / top mid tones, the eye)
    is never merged away; the rarer colour of an unprotected pair goes."""
    px = sheet.load()
    from collections import Counter
    cnt = Counter(px[x, y] for y in range(sheet.height) for x in range(sheet.width) if px[x, y][3])
    cols = list(cnt)
    lab = {c: _lab(c) for c in cols}
    prot = set(tuple(c) for c in protect)
    remap = {}
    ink_ok = _ink_ok
    while len(cols) > maxc:
        best = None
        for i in range(len(cols)):
            for j in range(i + 1, len(cols)):
                a, b = cols[i], cols[j]
                if a in prot and b in prot:
                    continue
                if (_luma(a) < 40) != (_luma(b) < 40) and len(cols) > maxc + 0:
                    # never merge an outline tone into ink (keeps one outline rule)
                    if not ink_ok:
                        continue
                la, lb = lab[a], lab[b]
                d = (la[0] - lb[0]) ** 2 + (la[1] - lb[1]) ** 2 + (la[2] - lb[2]) ** 2
                if best is None or d < best[0]:
                    best = (d, a, b)
        if best is None:
            ink_ok = True
            continue
        _, a, b = best
        if a in prot:
            keep, drop = a, b
        elif b in prot:
            keep, drop = b, a
        else:
            keep, drop = (a, b) if cnt[a] >= cnt[b] else (b, a)
        cnt[keep] += cnt[drop]
        remap[drop] = keep
        for k, v in list(remap.items()):
            if v == drop:
                remap[k] = keep
        cols.remove(drop)
    if remap:
        for y in range(sheet.height):
            for x in range(sheet.width):
                c = px[x, y]
                if c in remap:
                    px[x, y] = remap[c]
    return len(cols)


# --------------------------------------------------------------- person --
class Person:
    """cols: dict of material -> base colour (or a ready ramp dict)."""

    def __init__(self, cid, hair, hairc, top, bottom, skin='fair', shoes=None,
                 height='adult', build='regular', outfit=None, coat=None,
                 acc=None, acc2=None, details=None, iris=None, stoop=False, bob=True):
        self.cid = cid
        self.hair = hair
        self.geo = Geo(height, build)
        self.outfit = dict(outfit or {})
        self.details = details or []
        self.stoop = stoop or height == 'elder'
        self.skin_kind = skin if isinstance(skin, str) else 'fair'
        self.bob = bob
        cols = {
            'hair': _r(hairc), 'skin': SKINS[skin] if isinstance(skin, str) else _r(skin),
            'top': _r(top), 'bot': _r(bottom, bottom=True),
            'shoe': _r(shoes or _c('#3c3444')),
            'coat': _r(coat or top), 'acc': _r(acc or _c('#3c4058')), 'acc2': _r(acc2 or _c('#7a8494')),
            'eye': {1: EYE, 0: EYE, 2: EYE, -1: EYE},
            'white': {1: WHITE_PX, 0: _c('#c8ccd8'), 2: WHITE_PX, -1: _c('#6a7088')},
        }
        cols['glass'] = {2: _c('#f0fcfc'), 1: _c('#a8d8ec'), 0: _c('#6ca0c8'), -1: _c('#3c5c80')}
        cols['blush'] = {2: _c('#f8a8a0'), 1: _c('#f09088'), 0: _c('#d87070'), -1: _c('#a04848')}
        # 1x2 solid dark eyes (the pupil reads larger than a 1 px dot); the
        # same near-black is the ground line, so faces cost one colour
        cols['iris'] = {1: EYE, 0: EYE, 2: EYE, -1: EYE}
        if coat is not None:
            self.outfit['coat'] = self.outfit.get('coat', 'short')
        self.cols = cols

    def grid(self, d, f, run=False):
        src = 'left' if d == 'right' else d
        gr = Grid()
        geo = self.geo
        ctx = {'run': run}
        if src == 'left':
            body_side(gr, geo, self.outfit, f, run=run)
        else:
            body_front(gr, geo, self.outfit, f, back=(src == 'up'), run=run)
        for fn in self.details:
            if getattr(fn, 'layer', 'top') == 'body':
                fn(gr, geo, src, f, ctx)
        if self.stoop and src == 'left':
            # stooped: the body sits 1 px behind the head (head forward)
            for y in range(geo.S0, H):
                gr.g[y] = [None] + gr.g[y][:-1]
        hg = Grid()
        head(hg, geo, src, skin_kind=self.skin_kind)
        tpl = expand(HAIR[self.hair][src], geo.X)
        # in the top hair rows a gap in the template is background, not scalp
        for i in range(min(len(tpl), geo.X + 2)):
            for x, ch in enumerate(tpl[i]):
                p = hg.get(x, geo.T + i)
                if ch == '.' and p and p[0] == 'skin':
                    hg.clear(x, geo.T + i)
        stamp(hg, tpl, geo.T)
        for fn in self.details:
            if getattr(fn, 'layer', 'top') == 'head':
                fn(hg, geo, src, f, ctx)
        # head bob on contact frames: the head sinks 1 px into the collar
        dy = 1 if (f and self.bob) else 0
        for y in range(H):
            for x in range(W):
                p = hg.g[y][x]
                if p is not None and 0 <= y + dy < H:
                    gr.g[y + dy][x] = p
        for fn in self.details:
            if getattr(fn, 'layer', 'top') == 'top':
                fn(gr, geo, src, f, ctx)
        if run and src == 'left':
            # running lean: head and shoulders one pixel forward
            for y in range(0, geo.S0 + 2):
                gr.g[y] = gr.g[y][1:] + [None]
        # the 1 px margin: nothing drawn on row 0 or columns 0/1/14/15, so the
        # outline always fits inside the 16x24 frame
        for y in range(H):
            for x in (0, 1, 14, 15):
                gr.g[y][x] = None
        gr.g[0] = [None] * W
        return gr

    def frame(self, d, f, run=False):
        gr = self.grid(d, f, run)
        if d == 'right':
            gr.mirror()
        keep = {EYE, WHITE_PX, self.cols['white'][0], self.cols['glass'][2], self.cols['glass'][1]}
        return declutter(render(gr, self.cols), keep)

    def sheet(self, run=False):
        sh = new(W * 3, H * 4)
        for r, d in enumerate(('down', 'up', 'left', 'right')):
            for c in range(3):
                sh.paste(self.frame(d, c, run), (c * W, r * H))
        c = self.cols
        limit_colours(sh, 15, protect=[c['hair'][1], c['skin'][1], c['skin'][0], c['top'][1],
                                       c['bot'][1], EYE, c['hair'][0]])
        return sh


def _r(c, bottom=False):
    if isinstance(c, dict):
        return c
    if isinstance(c, (list, tuple)) and len(c) and isinstance(c[0], (list, tuple)):
        # legacy palette triple (dark, mid, light): keep the mid as the base
        base = c[1] if len(c) > 1 else c[0]
        return ramp(base)
    return ramp(c)


def coloured_outline(im, old=None, keep_ground=True, warm=False):
    """Recolour a near-black 1 px outline (v1 sprites, mascot) into a darker,
    cooler tone of the material it borders. Pixels of the old outline colour
    with no opaque non-outline neighbour (thick joins) are left alone; outline
    pixels directly under the figure (ground contact) stay near-black."""
    old = tuple(old or P.OUTLINE)[:3]
    im = im.copy()
    px = im.load()
    w, h = im.size
    src = im.copy().load()
    from collections import Counter
    for y in range(h):
        for x in range(w):
            c = src[x, y]
            if c[3] == 0 or tuple(c[:3]) != old:
                continue
            below = src[x, y + 1] if y + 1 < h else (0, 0, 0, 0)
            above = src[x, y - 1] if y > 0 else (0, 0, 0, 0)
            if keep_ground and below[3] == 0 and above[3] and tuple(above[:3]) != old and \
                    (y % 24) >= 19:
                continue
            nb = Counter()
            for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h:
                    n = src[xx, yy]
                    if n[3] and tuple(n[:3]) != old:
                        nb[tuple(n)] += 1
            if not nb:
                continue
            base = nb.most_common(1)[0][0]
            o = ramp(base, outl=0.45)[-1]
            if warm and _hsv(base)[1] < 0.25:
                o = (150, 86, 52, 255)        # cream fur: a warm brown line, not a cool grey
            px[x, y] = o
    return im
