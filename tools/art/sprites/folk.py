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
    'deep': ramp3(_c('#5e3428'), _c('#8a5438'), _c('#b07a52'), _c('#3a1c1c')),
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
class Geo:
    def __init__(self, height='adult', build='regular'):
        self.height = height
        self.build = build
        self.T = {'adult': 1, 'short': 2, 'kid': 3}[height]
        self.S0 = self.T + 10          # shoulder row (first row under the chin)
        self.HIP = 16                  # first trouser row (seat)
        self.SHOE = 20
        # torso half-width: torso spans x(8-hw)..x(7+hw)
        self.hw = 4 if build in ('broad', 'stout') else 3
        self.kid = height == 'kid'

    @property
    def tx0(self):
        return 8 - self.hw

    @property
    def tx1(self):
        return 7 + self.hw


# ------------------------------------------------------------------- head --
def head(gr, geo, d, skin='skin'):
    T = geo.T
    if d in ('down', 'up'):
        spans = {0: (5, 10), 1: (3, 12), 8: (3, 12), 9: (4, 11)}
        for r in range(10):
            x0, x1 = spans.get(r, (2, 13))
            gr.hl(x0, x1, T + r, skin, 1)
        # shading: right cheek / jaw shadow, chin shadow, lit forehead left
        for r in range(1, 9):
            gr.set(13 if 2 <= r <= 7 else 12, T + r, skin, 0)
        gr.hl(9, 11, T + 9, skin, 0)
        gr.set(12, T + 8, skin, 0)
        if d == 'down':
            for (x, r) in ((3, 4), (3, 5), (4, 5)):
                gr.set(x, T + r, skin, 2)
            # eyes: dark pupil over a lighter iris; mouth; cheek
            for x in (5, 10):
                gr.set(x, T + 6, 'eye', 1)
                gr.set(x, T + 7, 'iris', 1)
            gr.set(7, T + 8, skin, -1)
            gr.set(8, T + 8, skin, 0)
            gr.set(11, T + 7, skin, 0)
        else:
            # back of the neck under the hair
            pass
    else:  # left profile
        spans = {0: (5, 10), 1: (3, 12), 8: (3, 11), 9: (4, 9)}
        for r in range(10):
            x0, x1 = spans.get(r, (2, 12))
            gr.hl(x0, x1, T + r, skin, 1)
        gr.set(1, T + 6, skin, 1)                       # nose tip
        for r in range(2, 9):
            gr.set(12 if r < 8 else 11, T + r, skin, 0)
        gr.hl(6, 9, T + 9, skin, 0)
        gr.set(3, T + 6, 'eye', 1)
        gr.set(3, T + 7, 'iris', 1)
        gr.set(2, T + 8, skin, 0)                        # mouth corner
        # ear
        gr.set(8, T + 6, skin, 0); gr.set(8, T + 7, skin, -1); gr.set(9, T + 6, skin, -1)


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
def _arm_front(gr, geo, side, swing, mat_sleeve, sleeve_rows, broad, back=False, run=False):
    """side 0 = viewer's left (lit), 1 = right. swing: -1 back (shorter), 0, +1 forward."""
    S0 = geo.S0
    if side == 0:
        xs = (geo.tx0 - 2, geo.tx0 - 1)
    else:
        xs = (geo.tx1 + 1, geo.tx1 + 2)
    hand_y = geo.HIP + (0 if swing >= 0 else -1)
    if swing > 0:
        hand_y = geo.HIP
    if run and swing:
        # pumping arms: elbows bent, both hands ride high, the back one higher
        hand_y = geo.HIP - (3 if swing < 0 else 2)
    top = S0 + (0 if broad else 1)
    if geo.build == 'slim':
        top = S0 + 1
    for y in range(top, hand_y):
        k = y - S0
        sl = k < sleeve_rows
        mat = mat_sleeve if sl else 'skin'
        outer, inner = (xs[0], xs[1]) if side == 0 else (xs[1], xs[0])
        if side == 0:
            gr.set(outer, y, mat, 2 if (y == top and sl) else 1)
            gr.set(inner, y, mat, 1 if y < top + 1 else 0)
        else:
            gr.set(inner, y, mat, 1)
            gr.set(outer, y, mat, 0)
    # hand
    tone = 1 if side == 0 else 0
    gr.set(xs[0], hand_y, 'skin', tone)
    gr.set(xs[1], hand_y, 'skin', tone)
    if swing > 0:
        # forward-swung hand reads a touch lower and inward
        gr.set(xs[1] if side == 0 else xs[0], hand_y, 'skin', 1)


def body_front(gr, geo, o, f, back=False, run=False):
    """Front / back torso, arms, legs. f: 0 stand, 1 step A (viewer-left leg
    lifted), 2 step B (viewer-right leg lifted)."""
    S0, HIP, SHOE = geo.S0, geo.HIP, geo.SHOE
    x0, x1 = geo.tx0, geo.tx1
    top = o.get('top')
    coat = o.get('coat')                 # None | 'short' | 'long'
    legs = o.get('legs', 'pants')        # pants | shorts | skirt | dress
    broad = geo.build in ('broad', 'stout')
    sleeves = o.get('sleeves', 9)
    outer = 'coat' if coat else 'top'
    # ---- torso
    for y in range(S0, HIP):
        a, b = x0, x1
        if y == S0 and geo.build == 'slim':
            a, b = x0 + 1, x1 - 1
        if geo.build == 'stout' and y >= S0 + 2:
            a, b = a - 1, b + 1
        gr.hl(a, b, y, 'top', 1)
        gr.set(b, y, 'top', 0)
        if y > S0:
            gr.set(b - 1, y, 'top', 0 if y >= HIP - 2 else 1)
    # lit shoulder / chest
    gr.hl(x0 + 1, x0 + 2, S0 + 1, 'top', 2)
    gr.set(x0 + 1, S0 + 2, 'top', 2)
    # waist fold
    gr.hl(x0 + 1, x1 - 1, HIP - 1, 'top', 0)
    gr.set(x0 + 1, HIP - 1, 'top', 1)
    if coat:
        # open coat: outer panels, the inner top shows down the middle
        for y in range(S0, HIP):
            a = x0 - (1 if geo.build == 'stout' and y >= S0 + 2 else 0)
            b = x1 + (1 if geo.build == 'stout' and y >= S0 + 2 else 0)
            if y == S0 and not broad:
                a, b = a + 1, b - 1
            if back:
                gr.hl(a, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
                gr.set(b - 1, y, 'coat', 0 if y > S0 + 1 else 1)
            else:
                gr.hl(a, 6, y, 'coat', 1)
                gr.hl(9, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
                gr.set(6, y, 'coat', 0 if y > S0 else 1)
                gr.set(9, y, 'coat', 0 if y > S0 else 1)
        gr.set(a + 1, S0 + 1, 'coat', 2); gr.set(a + 1, S0 + 2, 'coat', 2)
        if back:
            gr.hl(x0 + 1, x0 + 2, S0 + 1, 'coat', 2)
            gr.vl(7, S0 + 2, HIP - 1, 'coat', 0)       # back seam
        else:
            # lapels
            gr.set(6, S0, 'coat', 2); gr.set(9, S0, 'coat', 1)
    # ---- arms
    arm_l, arm_r = {0: (0, 0), 1: (-1, 1), 2: (1, -1)}[f]
    if back:
        arm_l, arm_r = arm_r, arm_l
    _arm_front(gr, geo, 0, arm_l, outer, sleeves, broad, back, run)
    _arm_front(gr, geo, 1, arm_r, outer, sleeves, broad, back, run)
    # ---- legs
    lift = {0: (0, 0), 1: (1, 0), 2: (0, 1)}[f]
    if run:
        lift = {0: (0, 0), 1: (2, 0), 2: (0, 2)}[f]
    lx = ((5, 6), (9, 10))
    if geo.build in ('stout', 'broad'):
        lx = ((4, 6), (9, 11))
    skin_from = {'pants': 99, 'shorts': HIP + 2, 'skirt': HIP + 2, 'dress': SHOE - 1}[legs]
    if coat == 'long':
        skin_from = max(skin_from, 99)
    # seat
    a, b = (x0, x1)
    if geo.build == 'stout':
        a, b = a - 1, b + 1
    lower = 'bot'
    gr.hl(a, b, HIP, lower, 1)
    gr.set(b, HIP, lower, 0)
    gr.set(a, HIP, lower, 1)
    for side in (0, 1):
        la, lb = lx[side]
        up = lift[side]
        for y in range(HIP + 1, SHOE - up):
            mat = 'skin' if y >= skin_from else lower
            for x in range(la, lb + 1):
                inner = (x == lb and side == 0) or (x == la and side == 1)
                t = 0 if (side == 1 or inner) else 1
                if side == 0 and x == la and y < HIP + 2:
                    t = 2 if mat != 'skin' else 1
                gr.set(x, y, mat, t)
        # shoe: 4 px, toe out; a lifted shoe shows its sole (1 px narrower)
        sy = SHOE - up
        if side == 0:
            sx = (la - 1, lb) if not up else (la, lb)
        else:
            sx = (la, lb + 1) if not up else (la, lb)
        gr.hl(sx[0], sx[1], sy, 'shoe', 1)
        gr.set(sx[1] if side == 1 else sx[0], sy, 'shoe', 0 if side == 1 else 2)
        if side == 1:
            gr.set(sx[0], sy, 'shoe', 1)
    # crotch / inner line
    if legs in ('pants', 'shorts') and geo.build != 'slim':
        gr.set(7, HIP, lower, 0); gr.set(8, HIP, lower, 0)
    if legs == 'shorts':
        pass
    elif legs == 'skirt':
        for y in (HIP, HIP + 1):
            gr.hl(x0 - (1 if y > HIP else 0), x1 + (1 if y > HIP else 0), y, lower, 1)
            gr.set(x1 + (1 if y > HIP else 0), y, lower, 0)
        gr.set(7, HIP + 1, lower, 0)
        gr.set(x0, HIP, lower, 2)
    elif legs == 'dress':
        for y in range(HIP, SHOE - 1):
            w = 1 if y >= HIP + 2 else 0
            gr.hl(x0 - w, x1 + w, y, lower, 1)
            gr.set(x1 + w, y, lower, 0)
            gr.set(x1 + w - 1, y, lower, 0 if y >= HIP + 1 else 1)
        gr.set(x0, HIP, lower, 2); gr.set(x0 - 1, HIP + 2, lower, 2)
        gr.set(7, HIP + 2, lower, 0)
    if coat:
        last = HIP + (1 if coat == 'short' else 3)
        for y in range(HIP, last + 1):
            w = 0 if y == HIP else (1 if coat == 'long' and y >= HIP + 2 else 0)
            a, b = x0 - w, x1 + w
            if geo.build == 'stout':
                a, b = a - 1, b + 1
            if back:
                gr.hl(a, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
                gr.set(7, y, 'coat', 0)
            else:
                gr.hl(a, 6, y, 'coat', 1)
                gr.hl(9, b, y, 'coat', 1)
                gr.set(b, y, 'coat', 0)
                gr.set(6, y, 'coat', 0)
        if not back and coat == 'long':
            for y in range(HIP, last + 1):
                gr.set(7, y, lower, 1); gr.set(8, y, lower, 0)


def body_side(gr, geo, o, f, run=False):
    """Left-facing profile. f: 0 stand, 1 near leg forward, 2 near leg back."""
    S0, HIP, SHOE = geo.S0, geo.HIP, geo.SHOE
    coat = o.get('coat')
    legs = o.get('legs', 'pants')
    sleeves = o.get('sleeves', 9)
    outer = 'coat' if coat else 'top'
    stout = geo.build == 'stout'
    x0, x1 = 4, 10
    if geo.build == 'slim':
        x0, x1 = 5, 10
    # torso
    for y in range(S0, HIP):
        a, b = x0, x1
        if y == S0:
            a, b = a + 1, b - 1
        if stout and y >= S0 + 2:
            a -= 1
        gr.hl(a, b, y, 'top', 1)
        gr.set(b, y, 'top', 0)
        gr.set(a, y, 'top', 2 if y < HIP - 1 else 1)
    gr.hl(x0, x1, HIP - 1, 'top', 0)
    if coat:
        for y in range(S0, HIP):
            a, b = x0, x1
            if y == S0:
                a, b = a + 1, b - 1
            if stout and y >= S0 + 2:
                a -= 1
            gr.hl(a + 1, b, y, 'coat', 1)
            gr.set(b, y, 'coat', 0)
        gr.set(x0 + 2, S0 + 1, 'coat', 2)
    # legs: scissor
    stride = {0: 0, 1: 1, 2: -1}[f]
    reach = 3 if run else 2
    skin_from = {'pants': 99, 'shorts': HIP + 2, 'skirt': HIP + 2, 'dress': SHOE - 1}[legs]
    lower = 'bot'
    gr.hl(x0 + 1, x1, HIP, lower, 1)
    gr.set(x1, HIP, lower, 0)
    if stout:
        gr.set(x0, HIP, lower, 1)
    n = SHOE - HIP - 1           # leg rows (3)
    if stride == 0:
        for y in range(HIP + 1, SHOE):
            m = 'skin' if y >= skin_from else lower
            gr.set(9, y, m, 0)
            gr.set(8, y, m, 0)
            gr.set(7, y, m, 1)
            gr.set(6, y, m, 2 if y == HIP + 1 and m != 'skin' else 1)
        gr.hl(5, 9, SHOE, 'shoe', 1)
        gr.set(9, SHOE, 'shoe', 0); gr.set(5, SHOE, 'shoe', 2)
    else:
        # far leg (darker) then near leg on top
        for k in range(1, n + 1):
            y = HIP + k
            m = 'skin' if y >= skin_from else lower
            off = round(reach * k / n)
            fx = 8 + stride * off      # far leg goes back when near goes forward
            nx = 7 - stride * off
            gr.set(fx, y, m, 0); gr.set(fx + 1, y, m, 0)
            gr.set(nx - 1, y, m, 1); gr.set(nx, y, m, 1 if m != 'skin' else 0)
        # shoes: back foot heel-up (shorter), front foot flat
        fxs = 8 + stride * reach
        nxs = 7 - stride * reach
        if stride > 0:
            # near leg forward (left), far leg back (right)
            gr.hl(nxs - 2, nxs, SHOE, 'shoe', 1); gr.set(nxs - 2, SHOE, 'shoe', 2)
            gr.hl(fxs, fxs + 1, SHOE, 'shoe', 0); gr.set(fxs + 2, SHOE - 1, 'shoe', 0)
        else:
            gr.hl(fxs - 2, fxs, SHOE, 'shoe', 0)
            gr.hl(nxs, nxs + 1, SHOE, 'shoe', 1); gr.set(nxs + 2, SHOE - 1, 'shoe', 1)
    if legs == 'skirt':
        gr.hl(x0, x1, HIP, lower, 1); gr.hl(x0 - 1, x1 + 1, HIP + 1, lower, 1)
        gr.set(x1 + 1, HIP + 1, lower, 0); gr.set(x0 - 1, HIP + 1, lower, 2)
    elif legs == 'dress':
        for y in range(HIP, SHOE - 1):
            w = 1 if y >= HIP + 2 else 0
            gr.hl(x0 - w, x1 + w, y, lower, 1); gr.set(x1 + w, y, lower, 0)
            gr.set(x0 - w, y, lower, 2 if y < HIP + 2 else 1)
    if coat:
        last = HIP + (1 if coat == 'short' else 3)
        for y in range(HIP, last + 1):
            w = 1 if (coat == 'long' and y >= HIP + 2) else 0
            gr.hl(x0 + 1 - w, x1 + w, y, 'coat', 1)
            gr.set(x1 + w, y, 'coat', 0)
            if w and stride:
                gr.set(x0 - stride, y, 'coat', 1)
    # near arm over the torso, swinging against the near leg
    swing = {0: 0, 1: 1, 2: -1}[f] * -1         # near leg forward -> arm back
    if run:
        swing = round(swing * 1.5) if swing else 0
    ax = 7
    hy = HIP if swing == 0 else HIP - 1
    if run and swing:
        hy = HIP - 2          # bent, pumping arm
    rows = list(range(S0 + 1, hy))
    for i, y in enumerate(rows):
        t = i / max(1, len(rows) - 1)
        x = ax + round(-swing * 2 * t)
        sl = (y - S0) <= sleeves
        mat = outer if sl else 'skin'
        gr.set(x, y, mat, 1)
        gr.set(x + 1, y, mat, 0)
        if i == 0:
            gr.set(x, y, mat, 2)
    hx = ax + round(-swing * 2)
    gr.set(hx, hy, 'skin', 1); gr.set(hx + 1, hy, 'skin', 0)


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
                        cands.append(cols[m][-1])
            if cands:
                op[x, y] = min(cands, key=lambda c: c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11)
    return out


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


def limit_colours(sheet, maxc=15, protect=()):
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
    while len(cols) > maxc:
        best = None
        for i in range(len(cols)):
            for j in range(i + 1, len(cols)):
                a, b = cols[i], cols[j]
                if a in prot and b in prot:
                    continue
                la, lb = lab[a], lab[b]
                d = (la[0] - lb[0]) ** 2 + (la[1] - lb[1]) ** 2 + (la[2] - lb[2]) ** 2
                if best is None or d < best[0]:
                    best = (d, a, b)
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
        self.stoop = stoop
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
        hg = Grid()
        head(hg, geo, src)
        tpl = HAIR[self.hair][src]
        stamp(hg, tpl, geo.T - 1)
        for fn in self.details:
            if getattr(fn, 'layer', 'top') == 'head':
                fn(hg, geo, src, f, ctx)
        # head bob on contact frames: the head sinks 1 px into the collar
        dy = 1 if (f and self.bob) else 0
        if self.stoop and src == 'left':
            for y in range(H):
                hg.g[y] = [None] + hg.g[y][:-1] if False else hg.g[y][1:] + [None]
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
        return gr

    def frame(self, d, f, run=False):
        gr = self.grid(d, f, run)
        if d == 'right':
            gr.mirror()
        return render(gr, self.cols)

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


def coloured_outline(im, old=None, keep_ground=True):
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
            px[x, y] = ramp(base, outl=0.45)[-1]
    return im
