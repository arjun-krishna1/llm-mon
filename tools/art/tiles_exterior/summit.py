"""ART-S6 summit exterior art (Stage 6: the Summit base town, Victory Road's mountain, the
observatory peak, the League): code-drawn ground (granite, scree, alpine meadow, heather,
snow crust, steps, flowers, ice), rock ledges, blob areas (switchback path, snow patches,
cliffs, chasms, tarns, the cloud sea), connection sets (rope fence, dry-stone wall, pennant
bunting), rope-bridge pieces, small props and small stamps.

Only tools/art/palette.py colours (no new ramps). Used by build_summit.py.
"""
import lib  # noqa: F401  (path setup)
import palette as P
import ground
import snow as SNW
from lib import Canvas, T, hash2

O = P.OUTLINE
OS = P.OUTLINE_SOFT
SH = P.SHADOW
ST = P.STONE
SL = P.ROOF_SLATE
RK = P.ROCK
GL = P.GLASS
W = P.WATER
WD = P.WOOD
TG = P.TALL_GRASS
TR = P.TREE
G = P.GRASS
M = P.METAL
CD = P.CLOTH_DARK
Y = P.CLOTH_YELLOW
RED = P.CLOTH_RED
WH = P.WHITE
SK = P.SKY
D = P.DIRT
TK = P.TRUNK
VI = P.CLOTH_VIOLET
PK = P.CLOTH_PINK
OR = P.CLOTH_ORANGE
BL = P.CLOTH_BLUE
GR = P.CLOTH_GREEN
TE = P.ROOF_TEAL
SN = SNW.SN

# granite: base RK[2], grain RK[1] / RK[3]
GRAN = [RK[0], RK[1], RK[2], RK[3]]
# alpine meadow: short, slightly yellow-green turf
MEAD = [TG[0], TG[0], TG[1], TG[2], TG[3]]
# pennant colours (the labs' bright cloth colours, no emblems)
PENNANTS = [RED[1], OR[1], Y[1], GR[1], TE[1], BL[1], VI[1], PK[1]]

# small hand-placed marks, kept off the borders so every variant tiles with every other
ROCK_MARKS = {
    'g': ['.l', 'ld'],                 # a grain fleck: lit top-left, dark below-right
    'G': ['.ll', 'lmd', '.dd'],        # a small knob of rock
    'c': ['d..', '.d.', '..d', '...'],  # a hairline crack (diagonal)
    'C': ['dd...', '..dd.', '....d'],
    'q': ['ll', 'mm'],                 # quartz streak
}
ROCK_LAYOUTS = {
    'a': [('g', 2, 3), ('G', 10, 2), ('g', 6, 11), ('q', 12, 12)],
    'b': [('C', 3, 5), ('g', 11, 3), ('g', 8, 12)],
    'c': [('G', 3, 9), ('g', 11, 10), ('c', 9, 2)],
    'd': [('g', 5, 6), ('g', 12, 13)],
}


def alpine_rock(variant='a'):
    """Bare granite ground: a calm mid grey with a few lit grains, knobs and cracks."""
    c = Canvas(T, T, GRAN[2])
    for name, x, y in ROCK_LAYOUTS[variant]:
        c.pmap(x, y, ROCK_MARKS[name], {'l': GRAN[3], 'm': GRAN[2], 'd': GRAN[1]})
    return c


_ROCK_A = alpine_rock('a')
_ROCK_D = alpine_rock('d')


def rock_px(x, y):
    return _ROCK_D.px[y % T][x % T]


PEBBLE = ['.ll.', 'lmmd', '.dd.']


def scree(variant='a'):
    """Loose scree: a field of small pebbles, each lit top-left with a dark underside."""
    c = Canvas(T, T, GRAN[1])
    spots = [(0, 0), (5, 1), (10, 0), (2, 5), (8, 4), (13, 5), (0, 9), (5, 9), (11, 9), (3, 13), (8, 13), (13, 13)]
    if variant == 'b':
        spots = [(x + 2 if (y // 4) % 2 else x, y) for x, y in spots]
    for i, (x, y) in enumerate(spots):
        tone = GRAN[2] if hash2(i, 3, 9 if variant == 'b' else 7) % 3 else GRAN[3]
        for j, row in enumerate(PEBBLE):
            for k, ch in enumerate(row):
                if ch == '.':
                    continue
                col = {'l': GRAN[3] if tone == GRAN[2] else WH[1], 'm': tone, 'd': GRAN[0]}[ch]
                c.set((x + k) % T, (y + j) % T, col)
    return c


MEADOW_MARKS = {
    't': ['l.l', '.m.'],     # a grass tuft
    'T': ['l.l.l', '.mmm.'],
    's': ['r'],              # a small stone
}
MEADOW_LAYOUTS = {
    'a': [('t', 2, 2), ('T', 9, 6), ('t', 4, 12), ('s', 13, 12)],
    'b': [('T', 3, 4), ('t', 11, 11), ('s', 7, 13)],
    'c': [('t', 10, 2), ('t', 2, 9), ('T', 8, 12)],
    'd': [('t', 6, 7)],
}


def alpine_grass(variant='a'):
    """Short alpine meadow below the tree line: low turf with a few tufts and stones."""
    c = Canvas(T, T, MEAD[2])
    for y in range(T):
        for x in range(T):
            if hash2(x, y, ord(variant) + 50) % 23 == 0:
                c.px[y][x] = MEAD[1]
    for name, x, y in MEADOW_LAYOUTS[variant]:
        c.pmap(x, y, MEADOW_MARKS[name], {'l': MEAD[4], 'm': MEAD[1], 'r': GRAN[3]})
    return c


_MEAD_D = alpine_grass('d')


def meadow_px(x, y):
    return _MEAD_D.px[y % T][x % T]


HEATH = ['..p.p..',
         '.pPmPp.',
         'pmmmmmp',
         'mmdmmdm',
         '.dd.dd.']


def heather(frame=0, top=False):
    """Encounter patch: dense low heather cushions with violet and pink flower sprays on dark
    turf; the sprays nod (2 frames)."""
    c = alpine_grass('d') if top else Canvas(T, T, TG[0])
    if top:
        for y in range(7, T):
            for x in range(T):
                c.px[y][x] = TG[0]
    rows = [(0, 0), (8, 4)] if top else [(-8, 4), (0, 0), (8, 4)]
    for ty, xo in rows:
        for k in range(-1, 3):
            ox = xo + k * 8
            flower = VI if (k + ty // 8) % 2 == 0 else PK
            for j, row in enumerate(HEATH):
                for i, ch in enumerate(row):
                    if ch == '.':
                        continue
                    sway = (1 if frame else 0) if j < 2 else 0
                    x = (ox + i + sway) % T
                    y = ty + j + 2
                    if not 0 <= y < T:
                        continue
                    col = {'p': flower[2], 'P': flower[1], 'm': TR[2], 'd': TR[1]}[ch]
                    c.px[y][x] = col
    return c


def snow_crust(variant='a'):
    return SNW.snow('a' if variant == 'a' else 'c')


def rock_steps():
    """Steps cut into the granite (walkable): three treads, lit noses, shaded risers."""
    c = alpine_rock('d')
    for k, y in enumerate((2, 7, 12)):
        c.hline(2, 13, y, GRAN[3])
        c.hline(2, 13, y + 1, GRAN[2])
        c.hline(2, 13, y + 2, GRAN[1])
        c.hline(2, 13, y + 3, GRAN[0] if k < 2 else GRAN[1])
    for y in range(2, 16):
        c.set(1, y, OS); c.set(14, y, OS)
    return c


def edelweiss():
    """Meadow with three small white star flowers (walkable decoration)."""
    c = alpine_grass('d')
    for x, y in ((3, 4), (10, 3), (7, 10)):
        c.pmap(x - 1, y - 1, ['.w.', 'wyw', '.w.'], {'w': WH[2], 'y': Y[2]})
        c.set(x, y + 2, TR[2])
    return c


def ice_patch():
    c = alpine_rock('d')
    pts = set(c.ellipse_mask(8, 8, 6.5, 4.5))
    for x, y in pts:
        c.set(x, y, GL[2])
    for x, y in pts:
        if (x, y - 1) not in pts:
            c.set(x, y, GL[3])
        elif (x, y + 1) not in pts:
            c.set(x, y, GL[1])
    c.hline(5, 8, 7, WH[3])
    return c


# ================================================================ rock ledges
# Legend as ground.LEDGE_*: g ground texture, L sunlit lip, m, t top of the face, h/f/d face
# light/mid/shade, o outline, s cast shadow on the rock below.
_RS = {'m': GRAN[2], 'L': GRAN[3], 'o': OS, 't': GRAN[2], 'h': GRAN[2], 'f': GRAN[1], 'd': GRAN[0],
       's': GRAN[1], 'S': GRAN[1]}
_RE = dict(_RS, h=GRAN[1], f=GRAN[0], d=GRAN[0])
_RW = dict(_RS, h=GRAN[2], f=GRAN[1], d=GRAN[0])


def _draw_rock_map(rows, legend_for_row, mirror=False):
    c = alpine_rock('d')
    for j, row in enumerate(rows):
        if mirror:
            row = row[::-1]
        lg = legend_for_row(j)
        for i, ch in enumerate(row):
            if ch != 'g':
                c.set(i, j, lg[ch])
    return c


def rock_ledges():
    G_ = ground
    south = lambda j: _RS  # noqa: E731
    return {
        'rock_ledge_s': (_draw_rock_map(G_.LEDGE_S, south), 'down'),
        'rock_ledge_s_end_w': (_draw_rock_map(G_.LEDGE_S_END_W, south), 'down'),
        'rock_ledge_s_end_e': (_draw_rock_map(G_.LEDGE_S_END_W, south, mirror=True), 'down'),
        'rock_ledge_w': (_draw_rock_map(G_.LEDGE_W, lambda j: _RW), 'left'),
        'rock_ledge_w_end_n': (_draw_rock_map(G_.LEDGE_W_END_N, lambda j: _RW), 'left'),
        'rock_ledge_e': (_draw_rock_map(G_.LEDGE_W, lambda j: _RE, mirror=True), 'right'),
        'rock_ledge_e_end_n': (_draw_rock_map(G_.LEDGE_W_END_N, lambda j: _RE, mirror=True), 'right'),
        'rock_ledge_corner_sw': (_draw_rock_map(G_.LEDGE_CORNER_SW, lambda j: _RW if j < 10 else _RS), 'down'),
        'rock_ledge_corner_se': (_draw_rock_map(G_.LEDGE_CORNER_SW, lambda j: _RE if j < 10 else _RS,
                                                mirror=True), 'down'),
    }


# ================================================================ blob areas
def _gravel_px(x, y):
    """Packed gravel path: calm tan-grey with a few small two-pixel stones (lit on top)."""
    xx, yy = x % 16, y % 16
    for sx, sy, tone in ((2, 3, 0), (10, 1, 1), (6, 8, 1), (13, 10, 0), (3, 13, 1), (9, 14, 0)):
        if yy == sy and xx in (sx, sx + 1):
            return GRAN[3] if tone else D[2]
        if yy == sy + 1 and xx in (sx, sx + 1):
            return D[0] if tone else GRAN[1]
    return D[1]


# cloud lumps on a 32x32 period (the cloud_sea centre comes in four quadrant variants):
# a sea of white billows seen from above, lit top-left, blue crevices between them
CLOUD_PUFFS = [(5, 5, 7.5), (19, 3, 7.0), (29, 12, 6.5), (11, 17, 8.0), (24, 23, 7.5), (4, 28, 6.0),
               (16, 31, 5.5)]


def _cloud_px(x, y, frame, q=0):
    """Cloud sea, 32-px period; q (0-3) picks the quadrant of the pattern (c_variants), each
    frame drifts the clouds 8 px to the right."""
    xx = (x % 16 + (q % 2) * 16 - frame * 8) % 32
    yy = (y % 16 + (q // 2) * 16) % 32
    best = None
    for cx, cy, r in CLOUD_PUFFS:
        dx = (xx - cx + 16) % 32 - 16
        dy = (yy - cy + 16) % 32 - 16
        d = (dx * dx + dy * dy * 1.6) ** 0.5 / r
        if d <= 1.0 and (best is None or d < best[0]):
            best = (d, dx, dy, r)
    if best is None:
        return SK[1]
    d, dx, dy, r = best
    if d > 0.86:
        return SK[2] if dy < 0 else WH[0]            # the rim: sky-lit above, shaded below
    if (dx + dy) < -0.45 * r and d < 0.75:
        return WH[3]                                 # sunlit top-left of the billow
    if (dx + dy) > 0.45 * r:
        return WH[1]
    return WH[2]


def _chasm_px(x, y):
    return CD[0] if (x * 3 + y) % 11 else CD[1]


def render_area(kind, nb, frame=0, q=0):
    """One 16x16 blob piece (mask, keys and layout as ground.render_area). kinds:
    'path' (gravel switchback on rock), 'snow' (snow patch on rock), 'cliff' (raised rock
    mass, solid, face on the south side), 'chasm' (deep gap, rock face on its north wall),
    'tarn' (water with a pebble shore, on meadow), 'cloud' (sky and cloud sea; its north
    edge is the summit's drop)."""
    mask = ground._area_mask(nb)
    N = 48

    shift = 3 if kind == 'cliff' else 0      # the cliff's face fills its south tile

    def m(x, y):
        y -= shift
        if 0 <= x < N and 0 <= y < N:
            return mask[y][x]
        return True
    c = Canvas(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                col = meadow_px(x, y) if kind == 'tarn' else rock_px(x, y)
                near = m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1)
                below = m(x, y + 1)
                if kind == 'path' and near:
                    col = GRAN[1]
                elif kind == 'snow' and near:
                    col = GRAN[1] if below else GRAN[2]
                elif kind == 'cliff' and near:
                    col = OS                                # outline of the raised mass
                elif kind in ('chasm', 'cloud') and below:
                    col = GRAN[3]                          # sunlit lip at the brink
                elif kind in ('chasm', 'cloud') and near:
                    col = OS
                elif kind == 'tarn' and near:
                    col = GRAN[2] if (x + y) % 3 else GRAN[3]
                elif kind == 'cliff' and m(x, y - 1) is False and m(x, y - 2) and False:
                    pass
                # cast shadow just south of a cliff
                if kind == 'cliff' and not near and (m(x, y - 1) or m(x, y - 2)) and not m(x, y + 1):
                    col = GRAN[1]
                c.px[ty][tx] = col
                continue
            en, ew = not m(x, y - 1), not m(x - 1, y)
            es, ee = not m(x, y + 1), not m(x + 1, y)
            n2, w2, e2, s2 = not m(x, y - 2), not m(x - 2, y), not m(x + 2, y), not m(x, y + 2)
            edge = en or ew or es or ee
            # distance (px) to open ground below / above, capped
            down = next((k for k in range(1, 18) if not m(x, y + k)), 99)
            up = next((k for k in range(1, 18) if not m(x, y - k)), 99)
            if kind == 'path':
                col = _gravel_px(x, y)
                if edge:
                    col = D[0]
                elif n2 or w2:
                    col = D[0] if (x + y) % 2 else D[1]
            elif kind == 'snow':
                col = SNW._SNOW_A.px[y % T][x % T]
                if edge:
                    col = SN[1] if (es or ee) else SN[3]
                elif s2:
                    col = SN[1]
            elif kind == 'cliff':
                if down <= 14:                              # the face: lit lip, striated rock, dark foot
                    if es or ew or ee or down == 14:
                        col = O
                    elif down == 13:
                        col = GRAN[3]
                    elif down <= 2:
                        col = GRAN[0]
                    else:
                        col = GRAN[1]
                        k = (x * 7 + (y // 5) * 3) % 11
                        if k in (0, 1) and down <= 11:
                            col = GRAN[0]                               # vertical cracks
                        elif k == 5 or w2 or down == 12:
                            col = GRAN[2]                               # lit streaks / the lit west edge
                        if e2:
                            col = GRAN[0]
                else:                                       # the top: calm granite, rim lit top-left
                    col = rock_px(x, y)
                    if en or ew or ee:
                        col = O
                    elif up <= 2 or w2:
                        col = GRAN[3]
                    elif e2:
                        col = GRAN[1]
            elif kind == 'chasm':
                col = _chasm_px(x, y)
                if up <= 7:                                 # the far wall drops away
                    col = GRAN[1] if up <= 2 else GRAN[0] if up <= 5 else CD[1]
                    if up <= 2 and (x % 5 == 0):
                        col = GRAN[0]
                if en:
                    col = O
                elif (ew or ee) and up > 2:
                    col = GRAN[0] if ew else CD[1]
            elif kind == 'tarn':
                col = ground._water_texture(x, y, frame, 0)
                if en:
                    col = GRAN[1]
                elif edge:
                    col = GRAN[1] if (x + y) % 2 else W[0]
                elif n2:
                    col = W[3] if (x + frame) % 5 < 2 else W[2]
                elif w2 or e2 or s2:
                    col = W[2]
            elif kind == 'cloud':
                col = _cloud_px(x, y, frame, q)
                if up <= 6:                                 # the rock drops into the cloud
                    col = GRAN[1] if up <= 2 else GRAN[0] if up <= 4 else SL[0]
                    if up <= 4 and x % 6 == 0:
                        col = GRAN[0] if up <= 2 else SL[0]
                elif up <= 8:
                    col = SL[2] if (x + frame) % 3 else SK[1]  # haze at the foot of the drop
                if en:
                    col = O
            else:
                col = P.CLEAR
            c.px[ty][tx] = col
    return c


# ================================================================ connection sets
def _post(c, x, y0, y1, ramp):
    for y in range(y0, y1 + 1):
        c.set(x - 1, y, OS); c.set(x, y, ramp[2]); c.set(x + 1, y, ramp[1]); c.set(x + 2, y, OS)
    c.hline(x - 1, x + 2, y0 - 1, OS)
    c.hline(x, x + 1, y0, ramp[3] if len(ramp) > 3 else ramp[2])
    c.put(x + 3, y1, SH)


def fence(conn, style):
    """By-connection fences (solid). style: 'rope' (timber posts with a sagging rope),
    'wall' (dry-stone wall of stacked granite blocks), 'bunting' (strings of plain coloured
    pennants, walkable, for the `over` layer)."""
    c = Canvas(T, T)
    conn = ''.join(d for d in 'nesw' if d in conn)
    if style == 'wall':
        def blk(x0, y0, w, h, k):
            """One stone: outline, lit top-left, shaded bottom-right."""
            if w < 2 or h < 2:
                return
            tone = (GRAN[2], GRAN[3], GRAN[2], GRAN[1])[k % 4]
            c.rect(x0, y0, w, h, OS)
            c.rect(x0, y0, w - 1, h - 1, tone)
            c.hline(x0, x0 + w - 2, y0, GRAN[3] if tone != GRAN[3] else WH[1])
            c.vline(x0, y0, y0 + h - 2, GRAN[3] if tone != GRAN[3] else WH[1])
        def hseg(a, b):
            k = a // 4
            for y0, off in ((2, 0), (7, 3), (11, 1)):
                x = a - off
                while x <= b:
                    x0, x1 = max(a, x), min(b, x + 4)
                    blk(x0, y0, x1 - x0 + 1, 5 if y0 < 11 else 4, k)
                    k += 1
                    x += 5
            for x in range(a, b + 1):
                c.set(x, 1, O); c.set(x, 15, O)
        def vseg(a, b):
            k = a // 4
            for y in range(a, b + 1, 4):
                blk(3, y, 5, min(4, b - y + 1), k)
                blk(8, y, 5, min(4, b - y + 1), k + 1)
                k += 2
            for y in range(a, b + 1):
                c.set(2, y, O); c.set(13, y, O)
        if 'w' in conn:
            hseg(0, 7)
        if 'e' in conn:
            hseg(8, 15)
        if 'n' in conn:
            vseg(0, 7)
        if 's' in conn:
            vseg(8, 15)
        if 'e' not in conn and 'w' not in conn and conn != 'ns':
            # a pillar end / lone post: a squat stack of three stones
            c.rect(2, 1, 12, 15, O)
            blk(3, 2, 10, 5, 1); blk(3, 7, 5, 4, 0); blk(8, 7, 5, 4, 2); blk(3, 11, 10, 4, 0)
        return c
    if style == 'rope':
        rope = [WD[1], WD[3]]
        def hseg(a, b):
            for x in range(a, b + 1):
                sag = 1 if 4 <= x % 16 <= 11 else 0
                c.set(x, 6 + sag, rope[1]); c.set(x, 7 + sag, rope[0])
                c.put(x, 13, SH)
        def vseg(a, b):
            for y in range(a, b + 1):
                c.set(7, y, rope[1]); c.set(8, y, rope[0])
        if 'w' in conn:
            hseg(0, 7)
        if 'e' in conn:
            hseg(8, 15)
        if 'n' in conn:
            vseg(0, 7)
        if 's' in conn:
            vseg(8, 15)
        _post(c, 7, 4, 12, [TK[0], TK[1], TK[2], WD[3]])
        return c
    # bunting: posts at the ends / corners, a string with pennants between them
    def pennant(x, y, k, down=True):
        col = PENNANTS[k % len(PENNANTS)]
        dark = {RED[1]: RED[0], OR[1]: OR[0], Y[1]: Y[0], GR[1]: GR[0], TE[1]: TE[0], BL[1]: BL[0],
                VI[1]: VI[0], PK[1]: PK[0]}[col]
        if down:
            c.hline(x, x + 2, y, col); c.set(x + 2, y, dark)
            c.set(x, y + 1, col); c.set(x + 1, y + 1, dark)
            c.set(x, y + 2, dark)
        else:
            c.vline(x, y, y + 2, col); c.set(x, y + 2, dark)
            c.set(x + 1, y, col); c.set(x + 1, y + 1, dark)
            c.set(x + 2, y, dark)
    def hseg(a, b, k0):
        for x in range(a, b + 1):
            sag = 1 if 3 <= x % 16 <= 12 else 0
            c.set(x, 3 + sag, O)
        for i, x in enumerate(range(a + 1, b - 1, 4)):
            sag = 1 if 3 <= x % 16 <= 12 else 0
            pennant(x, 4 + sag, k0 + i)
    def vseg(a, b, k0):
        for y in range(a, b + 1):
            c.set(7, y, O)
        for i, y in enumerate(range(a + 1, b - 1, 4)):
            pennant(8, y, k0 + i, down=False)
    if 'w' in conn:
        hseg(0, 7, 0)
    if 'e' in conn:
        hseg(8, 15, 2)
    if 'n' in conn:
        vseg(0, 7, 1)
    if 's' in conn:
        vseg(8, 15, 3)
    if not conn:
        pennant(6, 3, 0)
    return c


def bunting_post():
    """The post a bunting string ties to (solid prop tile): a timber pole with a gold knob."""
    c = Canvas(T, T)
    _post(c, 7, 2, 13, [TK[0], TK[1], TK[2], WD[3]])
    c.rect(6, 0, 4, 2, Y[1]); c.set(6, 0, Y[2]); c.hline(6, 9, 2, Y[0])
    return c


# ================================================================ rope bridge
def rope_bridge(kind):
    """Walkable plank deck over a chasm. kind: 'h', 'h_end_w', 'h_end_e', 'v', 'v_end_n',
    'v_end_s'. The ends carry the anchor posts and a strip of rock."""
    c = Canvas(T, T)
    vert = kind.startswith('v')
    for y in range(T):
        for x in range(T):
            c.px[y][x] = _chasm_px(x, y)
    if not vert:
        for x in range(T):
            if x % 3 == 2:
                continue
            col = WD[2] if x % 3 == 0 else WD[1]
            c.vline(x, 4, 11, col)
            c.set(x, 4, WD[3])
            c.set(x, 12, CD[1])
        c.hline(0, 15, 2, WD[3]); c.hline(0, 15, 3, TK[0])        # rope rails
        c.hline(0, 15, 13, WD[3]); c.hline(0, 15, 14, TK[0])
        for x in range(1, T, 4):
            c.set(x, 3, WD[3]); c.set(x, 12, WD[3])
        if kind == 'h_end_w':
            for y in range(T):
                for x in range(0, 4):
                    c.px[y][x] = rock_px(x, y)
            c.vline(3, 0, 15, OS)
            _post(c, 2, 1, 4, [TK[0], TK[1], TK[2], WD[3]]); _post(c, 2, 11, 14, [TK[0], TK[1], TK[2], WD[3]])
        elif kind == 'h_end_e':
            for y in range(T):
                for x in range(12, T):
                    c.px[y][x] = rock_px(x, y)
            c.vline(12, 0, 15, OS)
            _post(c, 13, 1, 4, [TK[0], TK[1], TK[2], WD[3]]); _post(c, 13, 11, 14, [TK[0], TK[1], TK[2], WD[3]])
    else:
        for y in range(T):
            if y % 3 == 2:
                c.hline(4, 11, y, CD[1])
                continue
            c.hline(4, 11, y, WD[2] if y % 3 == 0 else WD[1])
            c.set(4, y, WD[3])
        c.vline(2, 0, 15, WD[3]); c.vline(3, 0, 15, TK[0])
        c.vline(12, 0, 15, WD[3]); c.vline(13, 0, 15, TK[0])
        if kind == 'v_end_n':
            for y in range(0, 4):
                for x in range(T):
                    c.px[y][x] = rock_px(x, y)
            c.hline(0, 15, 3, GRAN[3])
            _post(c, 2, 1, 5, [TK[0], TK[1], TK[2], WD[3]]); _post(c, 12, 1, 5, [TK[0], TK[1], TK[2], WD[3]])
        elif kind == 'v_end_s':
            for y in range(12, T):
                for x in range(T):
                    c.px[y][x] = rock_px(x, y)
            c.hline(0, 15, 12, OS)
            _post(c, 2, 10, 14, [TK[0], TK[1], TK[2], WD[3]]); _post(c, 12, 10, 14, [TK[0], TK[1], TK[2], WD[3]])
    return c


# ================================================================ props (16x16)
def _stone(c, cx, cy, rx, ry, tone=2):
    pts = set(c.ellipse_mask(cx, cy, rx, ry))
    for x, y in pts:
        c.set(x, y, GRAN[tone])
    for x, y in pts:
        if (x, y - 1) not in pts or (x - 1, y) not in pts:
            c.set(x, y, GRAN[min(3, tone + 1)])
        if (x, y + 1) not in pts or (x + 1, y) not in pts:
            c.set(x, y, GRAN[max(0, tone - 1)])
    for x, y in pts:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in pts and not c.opaque(x + dx, y + dy):
                c.set(x + dx, y + dy, OS)


def cairn(small=False):
    c = Canvas(T, T)
    c.ellipse(8, 14, 6, 1.5, SH)
    stones = [(8, 12.5, 5, 2.2, 1), (7.5, 9.5, 4, 2, 2), (8.5, 7, 3, 1.6, 2), (8, 4.8, 2.2, 1.4, 2)]
    if small:
        stones = [(8, 13, 4, 1.8, 1), (8, 10.5, 3, 1.5, 2), (8, 8.6, 2, 1.2, 2)]
    for cx, cy, rx, ry, tone in stones:
        _stone(c, cx, cy, rx, ry, tone)
    return c


def boulder_alpine():
    c = Canvas(T, T)
    c.ellipse(8, 14, 7, 1.6, SH)
    _stone(c, 8, 9, 6.5, 5, 2)
    c.hline(5, 7, 6, WH[1])
    c.set(10, 11, GRAN[0]); c.set(11, 10, GRAN[0])
    return c


def trail_marker():
    """A short marker post painted with red and white bands (route marker)."""
    c = Canvas(T, T)
    c.ellipse(8, 14, 3, 1, SH)
    _post(c, 7, 3, 13, [TK[0], TK[1], TK[2], WD[3]])
    for y, col in ((4, RED[1]), (5, RED[1]), (6, WH[2]), (7, WH[2]), (8, RED[1]), (9, RED[1])):
        c.set(7, y, col); c.set(8, y, RED[0] if col == RED[1] else WH[0])
    return c


def snow_pole():
    """Tall thin snow pole with orange and dark bands (marks the path in snow)."""
    c = Canvas(T, T)
    c.ellipse(8, 15, 2.5, 0.8, SH)
    for y in range(1, 15):
        col = OR[1] if (y // 3) % 2 == 0 else CD[1]
        c.set(7, y, col); c.set(8, y, OR[0] if col == OR[1] else CD[0])
        c.set(6, y, OS); c.set(9, y, OS)
    c.hline(6, 9, 0, OS)
    return c


def ski_rack():
    c = Canvas(T, T)
    c.ellipse(8, 14, 7, 1.2, SH)
    c.rect(1, 11, 14, 2, WD[1]); c.hline(1, 14, 11, WD[3]); c.frame(0, 10, 16, 4, OS)
    for x, col in ((3, RED), (6, BL), (9, Y), (12, GR)):
        c.vline(x, 1, 12, col[1]); c.vline(x + 1, 1, 12, col[0])
        c.set(x, 0, OS); c.set(x + 1, 0, OS); c.set(x, 1, WH[2])
        c.vline(x - 1, 1, 9, OS) if x == 3 else None
    return c


def supply_crate():
    c = Canvas(T, T)
    c.ellipse(8, 14, 7, 1.4, SH)
    c.rect(1, 4, 14, 10, WD[2]); c.frame(1, 4, 14, 10, O)
    c.hline(2, 13, 5, WD[3]); c.hline(2, 13, 8, WD[1]); c.hline(2, 13, 12, WD[1])
    c.rect(6, 7, 4, 3, RED[1]); c.hline(7, 8, 8, WH[3])
    c.set(7, 8, WH[3]); c.set(8, 8, WH[3]); c.set(8, 7, WH[3]); c.set(8, 9, WH[3])
    c.hline(2, 13, 4, O)
    c.rect(2, 1, 12, 3, WD[3]); c.frame(1, 0, 14, 5, O); c.hline(2, 13, 1, WD[4])
    return c


def cable_anchor():
    """Concrete anchor block with a steel ring and a cable stub (cable-car / bridge anchor)."""
    c = Canvas(T, T)
    c.ellipse(8, 14, 7, 1.4, SH)
    c.rect(2, 7, 12, 7, ST[2]); c.frame(2, 7, 12, 7, O); c.hline(3, 12, 8, ST[3]); c.hline(3, 12, 12, ST[1])
    c.ellipse(8, 5, 3, 3, M[1])
    for x, y in ((6, 4), (7, 3), (8, 3), (9, 4), (10, 5), (9, 6), (6, 6), (5, 5)):
        c.set(x, y, M[2])
    c.set(8, 5, M[0]); c.set(7, 5, M[0])
    c.vline(7, 6, 7, M[0])
    return c


# ================================================================ small stamps (code)
def boulder_big():
    c = Canvas(32, 32)
    c.ellipse(16, 29, 14, 2.5, SH)
    _stone(c, 15, 17, 13, 11, 2)
    _stone(c, 23, 23, 7, 5, 1)
    c.hline(8, 13, 9, WH[1]); c.hline(7, 9, 10, GRAN[3])
    c.set(18, 14, GRAN[1]); c.set(19, 15, GRAN[1]); c.set(20, 15, GRAN[1])
    return c


def cairn_big():
    c = Canvas(T, 2 * T)
    c.ellipse(8, 30, 7, 1.5, SH)
    for cx, cy, rx, ry, tone in ((8, 27.5, 6.5, 2.6, 1), (7.5, 23.5, 5.5, 2.3, 2), (8.5, 19.5, 4.5, 2, 2),
                                 (8, 15.5, 3.8, 1.8, 2), (7.5, 12, 3, 1.6, 2), (8, 9, 2.3, 1.4, 2)):
        _stone(c, cx, cy, rx, ry, tone)
    # a small plain pennant on a stick on top
    c.vline(8, 1, 7, TK[1]); c.set(9, 1, OS)
    c.hline(9, 12, 2, RED[1]); c.hline(9, 11, 3, RED[1]); c.set(9, 4, RED[0]); c.set(12, 2, RED[0])
    return c


def bunting_pole():
    """1x2 tall pole with two pennant strings running down to the ground either side."""
    c = Canvas(T, 2 * T)
    c.ellipse(8, 30, 4, 1, SH)
    _post(c, 7, 2, 29, [TK[0], TK[1], TK[2], WD[3]])
    c.rect(6, 0, 4, 2, Y[1]); c.hline(6, 9, 2, Y[0])
    k = 0
    for side in (-1, 1):
        for i in range(7):
            x = 8 + side * (1 + i)
            y = 3 + i * 3
            if 0 <= x < T:
                c.set(x, y, O)
                c.set(x, y + 1, O)
                if i % 2 == 1:
                    col = PENNANTS[k % 8]; k += 1
                    c.set(x, y + 2, col); c.set(x - side, y + 2, col) if 0 <= x - side < T else None
                    c.set(x, y + 3, col)
    return c


def trail_sign():
    """1x2 wooden trail sign on a post with a carved mountain glyph (no letters)."""
    c = Canvas(T, 2 * T)
    c.ellipse(8, 30, 4, 1, SH)
    _post(c, 7, 12, 29, [TK[0], TK[1], TK[2], WD[3]])
    c.rect(1, 3, 14, 10, WD[2]); c.frame(1, 3, 14, 10, O); c.hline(2, 13, 4, WD[3]); c.hline(2, 13, 11, WD[1])
    # mountain glyph with a snow tip
    for i in range(5):
        c.hline(8 - i, 8 + i, 6 + i, TK[0])
    c.hline(7, 9, 7, WH[2]); c.set(8, 6, WH[3])
    return c


def lamp_summit(frame=0):
    """1x2 iron mountain lamp with a lit lantern (slow glow, 2 frames)."""
    c = Canvas(T, 2 * T)
    c.ellipse(8, 30, 4, 1, SH)
    for y in range(12, 30):
        c.set(7, y, CD[1]); c.set(8, y, CD[0])
    c.hline(5, 10, 29, CD[0]); c.hline(5, 10, 28, CD[1])
    glow = Y[2] if frame == 0 else WH[3]
    c.rect(5, 4, 6, 7, glow); c.frame(4, 3, 8, 9, O)
    c.set(6, 5, WH[3]); c.vline(8, 4, 10, CD[1])
    c.hline(4, 11, 2, CD[1]); c.hline(5, 10, 1, CD[1]); c.hline(6, 9, 0, O)
    c.hline(5, 10, 12, CD[1])
    return c


def bench_alpine():
    c = Canvas(2 * T, T)
    c.ellipse(16, 14, 14, 1.5, SH)
    c.rect(2, 3, 28, 3, WD[2]); c.hline(2, 29, 3, WD[3]); c.frame(1, 2, 30, 5, O)
    c.rect(2, 7, 28, 3, WD[2]); c.hline(2, 29, 7, WD[3]); c.frame(1, 6, 30, 5, O)
    for x in (4, 26):
        c.rect(x, 10, 2, 4, GRAN[1]); c.frame(x - 1, 10, 4, 4, O)
    return c


def viewer_scope():
    """1x2 coin-operated mountain viewer on a post (binocular head)."""
    c = Canvas(T, 2 * T)
    c.ellipse(8, 30, 4, 1, SH)
    for y in range(12, 30):
        c.set(7, y, M[1]); c.set(8, y, M[0])
    c.rect(5, 27, 6, 2, M[0])
    c.rect(2, 5, 12, 6, TE[1]); c.frame(2, 5, 12, 6, O); c.hline(3, 12, 6, TE[2])
    c.rect(0, 6, 3, 4, CD[1]); c.frame(0, 6, 3, 4, O)
    c.rect(4, 3, 3, 2, CD[1]); c.rect(9, 3, 3, 2, CD[1])
    c.set(12, 8, Y[2])
    c.vline(8, 11, 11, O)
    return c


def radio_mast():
    """1x3 slim lattice radio mast with a red light at the tip (blinks, 2 frames)."""
    frames = []
    for f in range(2):
        c = Canvas(T, 3 * T)
        c.ellipse(8, 46, 5, 1, SH)
        for y in range(4, 46):
            half = 1 + (y - 4) * 4 // 42
            c.set(8 - half, y, M[1]); c.set(8 + half, y, M[0])
            if y % 4 == 0:
                c.hline(8 - half, 8 + half, y, M[1])
            elif y % 4 == 2:
                c.set(8, y, M[2])
        c.rect(3, 44, 10, 2, ST[1]); c.frame(2, 43, 12, 4, O)
        c.vline(8, 1, 4, M[1])
        c.rect(7, 0, 2, 2, P.HP_RED[1] if f == 0 else P.HP_RED[0])
        c.rect(4, 14, 8, 3, WH[2]); c.frame(4, 14, 8, 3, O)     # a small panel antenna
        frames.append(c)
    return frames


def dish_small():
    """2x2 small satellite dish on a tripod, tilted up-left."""
    c = Canvas(2 * T, 2 * T)
    c.ellipse(16, 29, 10, 2, SH)
    c.ellipse(14, 12, 11, 9, WH[2])
    c.ellipse(15, 13, 8, 6, WH[1])
    c.ellipse(13, 10, 5, 3, WH[3])
    pts = set(c.ellipse_mask(14, 12, 11, 9))
    for x, y in pts:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in pts:
                c.set(x + dx, y + dy, OS)
    for k in range(6):
        c.set(15 - k, 13 - k, M[1])
    c.rect(8, 6, 3, 3, M[1]); c.frame(7, 5, 5, 5, O)
    for x0, x1 in ((16, 10), (16, 22), (16, 16)):
        for t in range(9):
            c.set(round(x0 + (x1 - x0) * t / 8), 20 + t, M[0])
    c.hline(9, 23, 29, O)
    return c


def cablecar_pylon():
    """2x3 steel cable-car pylon: a tapered lattice tower, a crossarm with two sheave wheels."""
    c = Canvas(2 * T, 3 * T)
    c.ellipse(16, 46, 10, 1.5, SH)
    for y in range(8, 46):
        half = 3 + (y - 8) * 7 // 38
        c.set(16 - half, y, M[1]); c.set(15 - half, y, OS)
        c.set(16 + half, y, M[0]); c.set(17 + half, y, OS)
        if y % 5 == 0:
            c.hline(16 - half, 16 + half, y, M[1])
        elif (y % 5) in (2, 3):
            c.set(16 - half + (y % 5) * 2, y, M[2])
    c.rect(1, 4, 30, 4, M[2]); c.frame(0, 3, 32, 6, O); c.hline(1, 30, 4, M[3])
    for cx in (5, 27):
        c.ellipse(cx, 2, 3, 2, CD[1]); c.set(cx, 2, M[2])
    c.hline(0, 31, 0, CD[1])
    c.rect(9, 44, 14, 3, ST[1]); c.frame(8, 43, 16, 5, O)
    return c


def cablecar_cabin(c=None):
    """2x2 bright red cable-car cabin hanging from its grip on the cable."""
    c = Canvas(2 * T, 2 * T)
    c.hline(0, 31, 1, CD[1]); c.hline(0, 31, 2, CD[0])
    c.vline(15, 2, 8, M[0]); c.vline(16, 2, 8, M[1])
    c.rect(12, 1, 8, 3, M[1]); c.frame(12, 1, 8, 3, O)
    c.rect(4, 9, 24, 19, RED[1]); c.frame(3, 8, 26, 21, O)
    c.hline(4, 27, 9, RED[2]); c.hline(4, 27, 27, RED[0])
    c.rect(5, 11, 22, 7, GL[1]); c.frame(5, 11, 22, 7, OS)
    for x in (12, 19):
        c.vline(x, 11, 17, OS)
    c.hline(6, 10, 12, GL[3]); c.hline(13, 15, 12, GL[2])
    c.rect(5, 20, 22, 2, WH[2])
    c.hline(4, 27, 8, O)
    return c


def cave_mouth(timber=False):
    """3x2 dark cave opening in a rock face (door at the middle of the bottom row).
    timber=True: a mine portal framed by timbers."""
    c = Canvas(3 * T, 2 * T)
    for y in range(2 * T):
        for x in range(3 * T):
            c.px[y][x] = GRAN[1] if (x * 5 + (y // 3) * 3) % 7 else GRAN[0]
    c.hline(0, 47, 0, O)
    c.hline(0, 47, 1, GRAN[3])
    c.hline(0, 47, 2, GRAN[2])
    # the opening: an arch, darkest at the back
    for y in range(6, 32):
        half = 15 if y > 14 else int(15 * ((y - 6) / 8.0) ** 0.5)
        for x in range(24 - half, 24 + half):
            c.set(x, y, CD[0] if y > 10 else CD[1])
        c.set(24 - half - 1, y, O); c.set(24 + half, y, O)
    for x in range(10, 38):
        if c.px[6][x] == CD[1] or c.px[7][x] == CD[1]:
            pass
    c.hline(9, 38, 31, CD[1])
    if timber:
        for x0 in (7, 37):
            c.rect(x0, 8, 4, 24, WD[1]); c.vline(x0, 8, 31, WD[2]); c.frame(x0 - 1, 8, 6, 24, O)
        c.rect(6, 5, 36, 4, WD[2]); c.hline(6, 41, 5, WD[3]); c.frame(5, 4, 38, 6, O)
        c.set(12, 7, M[1]); c.set(35, 7, M[1])
    else:
        # mossless granite rim, lit on the upper left
        for y in range(6, 14):
            half = int(15 * ((y - 6) / 8.0) ** 0.5)
            c.set(24 - half - 2, y, GRAN[3])
    return c


def stone_arch():
    """4x3 walk-through granite arch with plain blue banners (no emblem); the top row and the
    arch's lintel are `over`, the two pillars solid, the middle two cells of the lower rows open."""
    c = Canvas(4 * T, 3 * T)
    for x0 in (2, 50):
        c.rect(x0, 8, 12, 39, GRAN[2]); c.frame(x0, 8, 12, 39, O)
        c.vline(x0 + 1, 9, 45, GRAN[3]); c.vline(x0 + 10, 9, 45, GRAN[1])
        for y in range(14, 46, 8):
            c.hline(x0 + 1, x0 + 10, y, GRAN[1])
        c.ellipse(x0 + 6, 47, 7, 1.2, SH)
    c.rect(0, 2, 64, 10, GRAN[2]); c.frame(0, 2, 64, 10, O)
    c.hline(1, 62, 3, GRAN[3]); c.hline(1, 62, 10, GRAN[1])
    for x in range(8, 60, 8):
        c.vline(x, 3, 10, GRAN[1])
    c.rect(28, 0, 8, 4, Y[1]); c.frame(28, 0, 8, 4, O); c.hline(29, 34, 1, Y[2])
    for x0 in (4, 54):
        c.rect(x0, 13, 6, 14, BL[1]); c.vline(x0, 13, 26, BL[2]); c.frame(x0, 13, 6, 14, O)
        c.set(x0 + 2, 27, BL[1]); c.set(x0 + 3, 27, BL[1]); c.set(x0 + 2, 28, BL[0])
        c.hline(x0 + 1, x0 + 4, 16, Y[1])
    return c


def cablecar_fx():
    """fx/cablecar (32x32): the cabin as a moving set piece."""
    return cablecar_cabin()
