"""ART-S5 rain exterior art (Act 3, Pacific Northwest): code-drawn ground (wet pavement,
puddles, cobbles, moss, ferns, concrete, ferry deck), blob areas (harbour, lake shore,
pier deck, wet road, gravel road), connection sets (guardrail, seawall railing, dam
parapet, ferry railing), dam pieces and small props.

Only tools/art/palette.py colours (no new ramps). Used by build_rain.py.
"""
import lib  # noqa: F401  (path setup)
import palette as P
import ground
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
M = P.METAL
CD = P.CLOTH_DARK
Y = P.CLOTH_YELLOW
GR = P.CLOTH_GREEN
WH = P.WHITE
TE = P.ROOF_TEAL

# wet pavement: mid-dark blue-grey slabs with pale sky reflections
WP = [SL[0], SL[1], ST[1], ST[2], SL[3]]          # joint .. glint
SEA = [SL[0], GL[0], TE[0], W[0], GL[1], GL[2]]    # harbour water, dark -> light
MOSS = [TR[0], TG[0], TG[1], TG[2], TG[3]]


# ================================================================ ground
def _wet_pave_px(x, y, var='a'):
    """Large square sidewalk slabs (one per tile) in wet blue-grey concrete: a dark joint on
    the right / bottom edge, a lit lip top-left, a soft darker wet patch and a few sky glints."""
    x16, y16 = x % 16, y % 16
    if y16 == 15 or x16 == 15:
        return WP[1]
    if y16 == 0 or x16 == 0:
        return ST[3]
    seed = {'a': 1, 'b': 2, 'c': 3, 'd': 4}.get(var, 1)
    if var == 'b' and ((5 <= x16 <= 9 and y16 == 10) or (6 <= x16 <= 10 and y16 == 11) or (8 <= x16 <= 9 and y16 == 9)):
        return WP[2]                               # wet patch
    if var == 'c' and (x16, y16) in {(4, 4), (5, 5), (6, 5), (7, 6), (11, 9), (12, 9)}:
        return WP[2]                               # hairline crack
    if (x16, y16) in {(10, 3), (11, 3), (12, 4)} and var in ('a', 'd'):
        return SL[3]                               # reflected sky
    if hash2(x16, y16, seed) % 41 == 0:
        return WP[2]
    return ST[2]


def wet_pave(variant='a'):
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = _wet_pave_px(x, y, variant)
    if variant == 'd':          # a little moss in the joint corner
        for x, y in ((13, 14), (14, 14), (14, 13)):
            c.px[y][x] = TG[0]
    return c


def puddle(frame=0, small=False):
    """Walkable puddle on wet pavement: reflective slate-blue water with a sky glint and
    an expanding raindrop ring (3 frames)."""
    c = wet_pave('a')
    cx, cy = 8, 8
    rx, ry = (4.5, 3.2) if small else (7.2, 5.4)
    pts = set(c.ellipse_mask(cx, cy, rx, ry))
    for x, y in pts:
        c.set(x, y, SL[1])
    for x, y in pts:          # dark rim on the upper edge, light rim on the lower
        if (x, y - 1) not in pts:
            c.set(x, y, SL[0])
        elif (x, y + 1) not in pts:
            c.set(x, y, SL[2])
    # reflected sky glint
    for k in range(3 if small else 5):
        c.set(int(cx - rx / 2) + k, int(cy - 1), GL[1])
    c.set(int(cx - rx / 2) + 1, int(cy - 2), GL[2])
    # raindrop ring
    r = [1.2, 2.4, 3.6][frame % 3] * (0.7 if small else 1.0)
    ring = set(c.ellipse_mask(cx + 1, cy + 1, r, r * 0.65)) - set(c.ellipse_mask(cx + 1, cy + 1, r - 1, max(0.5, r * 0.65 - 1)))
    for x, y in ring:
        if (x, y) in pts:
            c.set(x, y, GL[2] if frame == 0 else GL[1])
    return c


def cobble(variant='a'):
    c = Canvas(T, T, RK[1])
    stones = [(0, 0, 5, 4), (5, 0, 6, 4), (11, 0, 5, 4), (0, 4, 3, 4), (3, 4, 6, 4), (9, 4, 7, 4),
              (0, 8, 6, 4), (6, 8, 5, 4), (11, 8, 5, 4), (0, 12, 4, 4), (4, 12, 6, 4), (10, 12, 6, 4)]
    if variant == 'b':
        stones = [(x + (2 if (y // 4) % 2 else 0), y, w, h) for x, y, w, h in stones]
    for i, (x0, y0, w, h) in enumerate(stones):
        tone = RK[2] if hash2(i, 3, 7 if variant == 'b' else 5) % 3 else SL[3]
        for y in range(y0, y0 + h - 1):
            for x in range(x0, x0 + w - 1):
                xx = x % T
                corner = (x in (x0, x0 + w - 2)) and (y in (y0, y0 + h - 2))
                if corner:
                    continue
                col = tone
                if y == y0:
                    col = RK[3]
                if y == y0 and x == x0 + 1:
                    col = WH[3]                          # wet highlight
                c.px[y][xx] = col
    return c


def moss(variant='a'):
    """Damp moss carpet: mid green with soft cushion clumps (lit top, shaded bottom) and dark
    speckles; tiles with every variant."""
    c = Canvas(T, T, MOSS[2])
    for y in range(T):
        for x in range(T):
            h = hash2(x, y, ord(variant)) % 9
            if h == 0:
                c.px[y][x] = MOSS[1]
            elif h == 1 and variant != 'd':
                c.px[y][x] = MOSS[3]
    cush = {'a': [(2, 3), (10, 9)], 'b': [(9, 2), (3, 10)], 'c': [(6, 6), (12, 12)], 'd': [(4, 11)]}[variant]
    for x, y in cush:
        c.pmap(x, y, ['.LL.', 'LmmL', 'mmmd', '.dd.'], {'L': MOSS[4], 'm': MOSS[3], 'd': MOSS[1]})
    return c


FROND = ['....l....',
         '..l.m.l..',
         '.lm.m.ml.',
         'lm..m..ml',
         'm..dmd..m',
         '..d.d.d..',
         '....d....']


def fern(frame=0, top=False):
    """Encounter ferns: dense sword-fern fronds over dark moss, the frond tips sway (2 frames)."""
    c = moss('d') if top else Canvas(T, T, MOSS[0])
    if top:
        for y in range(7, T):
            for x in range(T):
                c.px[y][x] = MOSS[0]
    lg = {'l': TR[3], 'm': TR[2], 'd': TR[1]}
    rows = [(0, 0), (8, 4)] if top else [(-8, 4), (0, 0), (8, 4)]
    drawn = set()
    for ty, xo in rows:
        for k in range(-1, 3):
            ox = xo + k * 8 - 1
            for j, row in enumerate(FROND):
                for i, ch in enumerate(row):
                    if ch == '.':
                        continue
                    sway = (1 if frame else 0) if j < 3 else 0
                    x = (ox + i + sway) % T
                    y = ty + j + 1
                    if 0 <= y < T:
                        c.px[y][x] = lg[ch]
                        drawn.add((x, y))
    if top:
        for y in range(0, 8):
            for x in range(T):
                if (x, y) in drawn or y >= 7:
                    continue
                if any(((x + dx) % T, y + dy) in drawn for dx, dy in ((1, 0), (-1, 0), (0, 1))):
                    c.px[y][x] = MOSS[0]
    return c


def concrete(variant='a'):
    c = Canvas(T, T, ST[2])
    for x in range(T):
        c.px[15][x] = ST[1]
        c.px[0][x] = ST[3]
    if variant == 'a':
        for y in range(T):
            c.px[y][15] = ST[1]
            c.px[y][0] = ST[3]
    for y in range(T):
        for x in range(T):
            h = hash2(x, y, 41 if variant == 'a' else 43) % 31
            if h == 0:
                c.px[y][x] = ST[1]
            elif h == 1:
                c.px[y][x] = ST[3]
    if variant == 'b':          # wet streak
        for y in range(4, 12):
            c.px[y][6 + (y % 2)] = SL[2]
    return c


def hazard(vertical=False):
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            k = ((x + y) if not vertical else (x - y)) // 4 % 2
            c.px[y][x] = Y[1] if k == 0 else CD[0]
    for i in range(T):
        if vertical:
            c.px[i][0] = O; c.px[i][15] = O
        else:
            c.px[0][i] = O; c.px[15][i] = O
    return c


def drain_grate():
    c = wet_pave('a')
    c.rect(3, 5, 10, 7, CD[0])
    c.frame(3, 5, 10, 7, M[0])
    for x in range(5, 12, 2):
        c.vline(x, 6, 10, M[1])
    c.hline(3, 12, 5, M[2])
    return c


def manhole():
    c = wet_pave('b')
    pts = c.ellipse_mask(8, 8, 6, 5)
    for x, y in pts:
        c.set(x, y, M[0])
    for x, y in c.ellipse_mask(8, 8, 5, 4):
        c.set(x, y, M[1] if (x + y) % 3 else M[0])
    c.hline(4, 12, 8, M[0])
    c.vline(8, 4, 12, M[0])
    c.set(5, 5, M[2]); c.set(6, 5, M[2])
    return c


# ferry deck: dark-green painted steel plates, welded seams, rivets
FD = [GR[0], TR[0], TR[1], GR[1]]


def ferry_deck(variant='a', line=None):
    c = Canvas(T, T, FD[2])
    for x in range(T):
        c.px[0][x] = FD[3]
        c.px[8][x] = FD[1] if variant == 'a' else FD[2]
    for y in range(T):
        c.px[y][0] = FD[1]
    for x, y in ((2, 2), (13, 2), (2, 13), (13, 13)):
        c.px[y][x] = FD[3]
        c.px[y + 1][x] = FD[0]
    if variant == 'b':
        for y in range(T):        # non-slip tread texture
            for x in range(T):
                if (x + 2 * y) % 6 == 0 and 2 < y < 14 and 2 < x < 14:
                    c.px[y][x] = FD[1]
    if line == 'h':
        for x in range(T):
            c.px[7][x] = Y[1]; c.px[8][x] = Y[1]; c.px[9][x] = Y[0]
    elif line == 'v':
        for y in range(T):
            c.px[y][7] = Y[1]; c.px[y][8] = Y[1]; c.px[y][9] = Y[0]
    return c


def ferry_hatch():
    c = ferry_deck('a')
    c.rect(2, 3, 12, 10, M[1])
    c.frame(2, 3, 12, 10, O)
    c.hline(3, 12, 4, M[2])
    for x in (5, 10):
        c.vline(x, 5, 11, M[0])
    c.rect(7, 7, 2, 2, Y[1])
    return c


# ================================================================ blob areas
def _sea_px(x, y, frame):
    """Harbour water: dark teal-blue with drifting light chop, period 16."""
    x16, y16 = x % 16, (y % 16)
    for rx, ry, ln, dv in ((2, 3, 4, 1), (10, 7, 3, -1), (5, 12, 4, 1), (13, 14, 2, -1)):
        sx = (rx + dv * frame) % 16
        if y16 == ry and any((sx + k) % 16 == x16 for k in range(ln)):
            return SEA[4] if (x16 - sx) % 16 == 1 else SEA[3]
        if y16 == (ry + 1) % 16 and any((sx + k) % 16 == x16 for k in range(1, ln + 1)):
            return SEA[2]
    return SEA[1]


def _lake_px(x, y, frame):
    return ground._water_texture(x, y, frame, 0)


def _plank_px(x, y):
    x16, y16 = x % 16, y % 16
    if y16 % 4 == 3:
        return WD[0]
    board = y16 // 4
    if (x16 + board * 5) % 16 == 0:
        return WD[0]                                # butt joint
    if y16 % 4 == 0:
        return WD[2]
    if (x16 * 3 + board) % 13 == 0:
        return WD[3]                                # wet sheen
    return WD[1]


def _road_px(x, y):
    x16, y16 = x % 16, y % 16
    if (x16, y16) in {(2, 3), (9, 11), (13, 6)}:
        return SL[2]
    if (x16, y16) in {(5, 8), (6, 8), (7, 8), (12, 2), (13, 2)}:
        return SL[1]                               # wet reflections
    return CD[2]


def _gravel_px(x, y):
    h = hash2(x, y, 77) % 13
    if h == 0:
        return RK[3]
    if h in (1, 2):
        return RK[1]
    if h == 3:
        return P.DIRT[0]
    return RK[2] if (x + y) % 5 else P.DIRT[1]


def _moss_px(x, y):
    return _MOSS_A.px[y % 16][x % 16]


_MOSS_A = moss('a')


def render_area(kind, nb, frame=0, var=0):
    """One 16x16 blob piece (same mask, keys and layout as ground.render_area).
    kinds: 'harbour' (sea water inside a seawall, surround wet pavement),
    'lake' (water with a pebble shore, surround moss), 'pier' (plank deck, surround sea
    water), 'road' (wet asphalt with kerb, surround wet pavement), 'gravel' (on moss)."""
    mask = ground._area_mask(nb)
    N = 48

    def m(x, y):
        if 0 <= x < N and 0 <= y < N:
            return mask[y][x]
        return True
    c = Canvas(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                if kind in ('harbour', 'road'):
                    col = _wet_pave_px(x, y)
                elif kind == 'pier':
                    col = _sea_px(x, y, frame)
                else:
                    col = _moss_px(x, y)
                near = m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1)
                if near and kind == 'harbour':
                    col = ST[3]                        # seawall coping
                elif near and kind == 'road':
                    col = ST[3]                        # kerb top
                elif near and kind == 'lake':
                    col = RK[2] if (x + y) % 3 else RK[3]
                elif near and kind == 'gravel':
                    col = MOSS[1]
                elif near and kind == 'pier':
                    col = SEA[0]                       # shadow under the deck
                c.px[ty][tx] = col
                continue
            en, ew = not m(x, y - 1), not m(x - 1, y)
            es, ee = not m(x, y + 1), not m(x + 1, y)
            n2, n3, n4 = not m(x, y - 2), not m(x, y - 3), not m(x, y - 4)
            w2, e2, s2 = not m(x - 2, y), not m(x + 2, y), not m(x, y + 2)
            edge = en or ew or es or ee
            if kind == 'harbour':
                col = _sea_px(x, y, frame)
                if en:
                    col = ST[1]                        # seawall face, top
                elif n2 or n3:
                    col = SL[1] if (x % 6) else SL[0]  # face, wet, with seams
                elif n4:
                    col = W[3] if (x + frame) % 4 < 2 else SEA[4]   # lapping foam line
                elif edge:
                    col = SL[0]
                elif ew or w2 or e2 or s2:
                    col = SEA[2]
            elif kind == 'lake':
                col = _lake_px(x, y, frame)
                if en:
                    col = RK[1]
                elif edge:
                    col = RK[1] if (x + y) % 2 else W[0]
                elif n2:
                    col = W[3] if (x + frame) % 5 < 2 else W[2]      # shallows
                elif w2 or e2 or s2:
                    col = W[2]
            elif kind == 'pier':
                col = _plank_px(x, y)
                if es:
                    col = WD[0]
                elif s2:
                    col = O if x % 8 not in (1, 2) else WD[0]
                elif edge:
                    col = WD[0]
                elif ew or ee:
                    col = WD[2]
                # pilings on the south face every 8 px
                if (s2 or es) and x % 8 in (1, 2):
                    col = TR[0] if x % 8 == 1 else WD[0]
            elif kind == 'road':
                col = _road_px(x, y)
                if edge:
                    col = ST[1]                        # kerb face
                elif n2:
                    col = CD[1]                        # gutter, shaded
                elif w2 or e2 or s2:
                    col = CD[1] if (x + y) % 2 else CD[2]
            elif kind == 'gravel':
                col = _gravel_px(x, y)
                if edge:
                    col = MOSS[0]
                elif n2:
                    col = P.DIRT[0]
            else:
                col = P.CLEAR
            c.px[ty][tx] = col
    return c


def road_line(kind):
    c = render_area('road', ground.named_pieces()['c'])
    if kind in ('h', 'h_white'):
        col = (Y[1], Y[2]) if kind == 'h' else (WH[1], WH[2])
        for x in range(2, 10):
            c.set(x, 7, col[1]); c.set(x, 8, col[0])
    elif kind in ('v', 'v_white'):
        col = (Y[1], Y[2]) if kind == 'v' else (WH[1], WH[2])
        for y in range(2, 10):
            c.set(7, y, col[1]); c.set(8, y, col[0])
    elif kind == 'stop':
        for y in (6, 7, 8):
            for x in range(16):
                c.set(x, y, WH[2] if y < 8 else WH[0])
    return c


# ================================================================ connection sets
def rail(conn, style):
    """Generic by-connection railing. style: 'guard' (steel W-beam guardrail on posts),
    'seawall' (green iron railing), 'parapet' (concrete dam parapet), 'ferry' (white
    ship's railing)."""
    c = Canvas(T, T)
    if style == 'parapet':
        lo, mid, hi = ST[1], ST[2], ST[3]
        x0, x1, y0, y1 = 3, 12, 2, 13
        def hseg(a, b):
            for x in range(a, b + 1):
                c.set(x, 4, O); c.set(x, 5, hi); c.set(x, 6, ST[4] if x % 9 == 4 else hi)
                for y in range(7, 13):
                    c.set(x, y, mid if (x % 8) else lo)
                c.set(x, 13, O)
                c.put(x, 14, SH)
        def vseg(a, b):
            for y in range(a, b + 1):
                c.set(x0, y, O); c.set(x1, y, O)
                for x in range(x0 + 1, x1):
                    c.set(x, y, hi if x < x1 - 2 else mid)
                c.put(x1 + 1, y, SH)
        if 'w' in conn:
            hseg(0, 7)
        if 'e' in conn:
            hseg(8, 15)
        if 'n' in conn:
            vseg(0, 8)
        if 's' in conn:
            vseg(8, 15)
        if not conn or conn in ('n', 's', 'ns') or ('e' not in conn and 'w' not in conn):
            for y in range(4, 14):
                for x in range(x0, x1 + 1):
                    c.set(x, y, O if x in (x0, x1) or y in (4, 13) else (hi if y < 7 else mid))
        return c
    if style == 'guard':
        beam = [O, M[3], M[2], M[1], O]
        post = [O, WD[1], WD[2], O]
        by = 5
    elif style == 'seawall':
        beam = [O, GR[1], O]
        post = [O, GR[1], GR[0], O]
        by = 4
    else:   # ferry
        beam = [OS, WH[3], WH[1], OS]
        post = [OS, WH[2], WH[1], OS]
        by = 4

    def hseg(a, b):
        for x in range(a, b + 1):
            for k, col in enumerate(beam):
                c.set(x, by + k, col)
            if style == 'seawall':                 # balusters
                if x % 3 == 1:
                    for y in range(by + 3, 13):
                        c.set(x, y, GR[0])
                c.hline(a, b, 12, O) if x == a else None
            if style == 'ferry':
                for k, col in enumerate(beam):
                    c.set(x, by + 5 + k, col)
            c.put(x, 14, SH)
    def vseg(a, b):
        for y in range(a, b + 1):
            c.set(5, y, O); c.set(10, y, O)
            c.set(6, y, beam[1]); c.set(7, y, beam[1]); c.set(8, y, beam[2]); c.set(9, y, beam[-2])
            c.put(11, y, SH)
    if 'w' in conn:
        hseg(0, 7)
    if 'e' in conn:
        hseg(8, 15)
    if 'n' in conn:
        vseg(0, 7)
    if 's' in conn:
        vseg(8, 15)
    if conn == 'ns':
        return c
    # post
    for y in range(by - 1, 14):
        for i, col in enumerate(post):
            c.set(6 + i, y, col)
    c.hline(6, 9, by - 1, O)
    c.hline(6, 9, 13, O)
    if style == 'ferry' and not conn:
        # life ring on a lone post
        for x, y in c.ellipse_mask(8, 8, 4.5, 4.5):
            c.set(x, y, P.CLOTH_ORANGE[1])
        for x, y in c.ellipse_mask(8, 8, 2.2, 2.2):
            c.set(x, y, P.CLEAR)
        for x, y in ((4, 8), (12, 8), (8, 4), (8, 12)):
            c.set(x, y, WH[3])
    return c


# ================================================================ dam
def dam_face(variant='a'):
    c = Canvas(T, T, ST[1])
    for x in range(T):
        c.px[15][x] = ST[0] if variant == 'a' else ST[1]
    for y in range(T):
        c.px[y][0] = ST[0]
        c.px[y][1] = ST[2]
    for y in range(T):
        for x in range(2, T):
            if hash2(x, y, 9 if variant == 'a' else 10) % 19 == 0:
                c.px[y][x] = ST[0]
            elif x % 8 == 4 and y > 2 and variant == 'b':
                c.px[y][x] = SL[1]                    # water stain
    return c


def dam_face_top():
    c = dam_face('a')
    for x in range(T):
        c.px[0][x] = ST[4]; c.px[1][x] = ST[3]; c.px[2][x] = ST[2]; c.px[3][x] = ST[0]
    return c


def spillway(frame, foot=False):
    """Falling white water over the dam face; foot=True: churning foam pool."""
    c = Canvas(T, T, W[1])
    for y in range(T):
        for x in range(T):
            if foot:
                h = hash2(x // 2, (y + frame * 3) // 2, 5) % 5
                c.px[y][x] = WH[3] if h == 0 else WH[2] if h == 1 else W[3] if h == 2 else W[2]
            else:
                k = (y - frame * 4 + (x % 5) * 3) % 8
                c.px[y][x] = WH[3] if k == 0 else W[3] if k in (1, 2) else W[2] if k < 6 else W[1]
                if x % 7 == 3:
                    c.px[y][x] = W[1]
    return c


def sluice_gate():
    c = Canvas(2 * T, 2 * T)
    c.rect(0, 0, 32, 32, ST[1])
    c.rect(2, 2, 28, 26, M[0])
    for y in range(4, 26, 4):
        c.hline(3, 28, y, M[1])
        c.hline(3, 28, y + 1, M[2])
    c.rect(0, 0, 2, 32, ST[2]); c.rect(30, 0, 2, 32, ST[0])
    c.hline(0, 31, 0, O); c.hline(0, 31, 31, O)
    c.rect(12, 28, 8, 3, W[2])
    for x in (13, 15, 17):
        c.set(x, 29, WH[3])
    return c


# ================================================================ small props
def _blank():
    return Canvas(T, T)


def _shadow(c, x0, x1, y):
    for x in range(x0, x1 + 1):
        c.put(x, y, SH)


def bollard_dock():
    c = _blank()
    _shadow(c, 4, 12, 14)
    c.rect(5, 6, 6, 8, CD[1])
    c.rect(4, 4, 8, 3, CD[2])
    c.frame(4, 4, 8, 3, O)
    c.vline(4, 6, 13, O); c.vline(11, 6, 13, O); c.hline(4, 11, 13, O)
    c.vline(6, 7, 12, CD[2])
    c.set(5, 4, M[2])
    return c


def cleat():
    c = _blank()
    c.rect(3, 7, 10, 2, M[1])
    c.frame(2, 6, 12, 4, O)
    c.rect(6, 9, 4, 3, M[0])
    c.hline(3, 12, 7, M[2])
    return c


def fish_crate():
    c = _blank()
    _shadow(c, 2, 14, 14)
    c.rect(2, 6, 12, 8, WD[2])
    c.frame(2, 6, 12, 8, O)
    c.hline(3, 12, 9, WD[1])
    c.rect(3, 4, 10, 3, WH[2])         # ice
    for x in (4, 8):
        c.pmap(x, 3, ['>ss<'], {'>': RK[2], 's': RK[3], '<': P.CLOTH_PINK[1]})
    c.set(11, 4, P.CLOTH_RED[1]); c.set(12, 4, P.CLOTH_RED[1])
    return c


def rain_barrel():
    c = _blank()
    _shadow(c, 3, 13, 15)
    c.rect(4, 3, 8, 12, WD[1])
    c.vline(3, 4, 13, O); c.vline(12, 4, 13, O)
    c.hline(4, 11, 2, O); c.hline(4, 11, 14, O)
    c.rect(4, 3, 8, 2, SL[1])          # water in the top
    c.set(5, 3, GL[1])
    for y in (6, 11):
        c.hline(4, 11, y, M[0])
    c.vline(5, 5, 13, WD[2])
    return c


def newspaper_box():
    c = _blank()
    _shadow(c, 3, 13, 15)
    c.rect(4, 3, 8, 9, P.CLOTH_BLUE[1])
    c.frame(3, 2, 10, 11, O)
    c.rect(5, 5, 6, 3, WH[2])
    c.hline(5, 10, 6, CD[2])
    c.vline(5, 12, 14, O); c.vline(10, 12, 14, O)
    c.hline(4, 11, 3, P.CLOTH_BLUE[2])
    return c


def trash_bin():
    c = _blank()
    _shadow(c, 4, 12, 15)
    c.rect(5, 5, 6, 9, GR[0])
    c.frame(4, 4, 8, 11, O)
    for x in (6, 8):
        c.vline(x, 6, 13, GR[1])
    c.rect(4, 3, 8, 2, M[1]); c.hline(4, 11, 2, O)
    return c


def parking_meter():
    c = _blank()
    _shadow(c, 6, 10, 15)
    c.vline(7, 9, 14, M[1]); c.vline(8, 9, 14, M[0])
    c.rect(5, 2, 6, 7, M[2])
    c.frame(5, 2, 6, 7, O)
    c.rect(6, 4, 4, 2, GL[2])
    c.set(6, 7, P.CLOTH_RED[1])
    return c


def rock_moss():
    c = _blank()
    _shadow(c, 2, 14, 14)
    for x, y in c.ellipse_mask(8, 9, 6.5, 5):
        c.set(x, y, RK[1])
    for x, y in c.ellipse_mask(7, 8, 4.5, 3.4):
        c.set(x, y, RK[2])
    for x, y in c.ellipse_mask(7, 6, 5, 2.2):
        c.set(x, y, MOSS[3])
    c.set(5, 5, MOSS[4]); c.set(6, 5, MOSS[4])
    c.outline(O)
    return c


def stump_moss():
    c = _blank()
    _shadow(c, 2, 14, 15)
    c.rect(4, 6, 8, 8, P.TRUNK[1])
    c.vline(5, 7, 13, P.TRUNK[2])
    for x, y in c.ellipse_mask(8, 6, 4, 2):
        c.set(x, y, WD[3])
    c.set(8, 6, WD[2])
    c.rect(3, 12, 3, 2, MOSS[3]); c.rect(9, 10, 2, 4, MOSS[2])
    c.outline(O)
    return c


def fern_bush():
    c = _blank()
    _shadow(c, 2, 14, 15)
    for i, row in enumerate(FROND):
        for j, ch in enumerate(row):
            if ch != '.':
                col = {'l': TR[3], 'm': TR[2], 'd': TR[1]}[ch]
                c.set(j + 3, i + 3, col)
                c.set(j + 4, i + 6, col)
    for x in range(4, 13):
        c.set(x, 13, TR[1])
    c.outline(O)
    return c


def ferry_vent():
    c = _blank()
    _shadow(c, 3, 13, 15)
    c.rect(6, 7, 4, 7, WH[2])
    c.vline(6, 7, 13, WH[1])
    for x, y in c.ellipse_mask(8, 5, 5, 3.5):
        c.set(x, y, WH[3])
    for x, y in c.ellipse_mask(8, 5.5, 3, 2):
        c.set(x, y, CD[1])
    c.outline(OS)
    return c


def ferry_bollard():
    c = _blank()
    _shadow(c, 2, 14, 14)
    for cx in (5, 11):
        c.rect(cx - 2, 5, 4, 8, CD[1])
        c.rect(cx - 2, 4, 4, 2, CD[2])
        c.vline(cx - 1, 6, 11, M[1])
    c.rect(3, 11, 10, 2, CD[0])
    c.outline(O)
    return c


def life_ring_post():
    c = _blank()
    _shadow(c, 3, 13, 15)
    c.rect(7, 2, 2, 12, WH[1])
    for x, y in c.ellipse_mask(8, 8, 5, 5):
        c.set(x, y, P.CLOTH_ORANGE[1])
    for x, y in c.ellipse_mask(8, 8, 2.4, 2.4):
        c.set(x, y, P.CLEAR)
    c.rect(7, 5, 2, 6, WH[1])
    for x, y in ((3, 8), (13, 8), (8, 3), (8, 13)):
        c.set(x, y, WH[3])
    c.set(5, 5, P.CLOTH_ORANGE[2])
    c.outline(O)
    return c


def cafe_table():
    c = _blank()
    _shadow(c, 3, 13, 15)
    for x, y in c.ellipse_mask(8, 6, 6, 3):
        c.set(x, y, WH[2])
    c.hline(4, 11, 5, WH[3])
    c.vline(8, 9, 14, M[0])
    c.hline(5, 11, 14, M[0])
    c.rect(9, 3, 2, 2, P.WOOD[3])     # coffee cup
    c.outline(O)
    return c


# ---------------------------------------------------------------- 1x2 / 2xN stamps drawn in code
def streetlamp_rain(frame=0):
    c = Canvas(T, 2 * T)
    for x in range(5, 12):
        c.put(x, 31, SH)
    c.rect(7, 8, 2, 23, GR[0])
    c.vline(7, 8, 30, GR[1])
    c.rect(5, 28, 6, 3, GR[0]); c.hline(5, 10, 28, GR[1])
    glow = [P.CLOTH_YELLOW[2], WH[3]] if frame == 0 else [WH[3], P.CLOTH_YELLOW[2]]
    for x, y in c.ellipse_mask(8, 5, 4, 4):
        c.set(x, y, glow[0])
    for x, y in c.ellipse_mask(7, 4, 2, 2):
        c.set(x, y, glow[1])
    c.hline(6, 9, 0, GR[0])
    c.outline(O)
    return c


def sign_post(kind):
    """1x2 sign on a post; kind 'ferry' (green board, white ferry glyph) or 'pass' (brown
    board, mountain glyph). Boards carry no letters."""
    c = Canvas(T, 2 * T)
    for x in range(5, 12):
        c.put(x, 31, SH)
    c.rect(7, 12, 2, 19, M[1]); c.vline(8, 12, 30, M[0])
    board = GR if kind == 'ferry' else [WD[0], WD[1], WD[2]]
    c.rect(1, 2, 14, 11, board[1])
    c.frame(1, 2, 14, 11, O)
    c.hline(2, 13, 3, board[2])
    if kind == 'ferry':
        c.pmap(3, 6, ['....ww....', '..wwwwww..', 'wwwwwwwwww', '.wwwwwwww.'], {'w': WH[3]})
    else:
        c.pmap(3, 5, ['....w.....', '...www....', '..wwwww.w.', '.wwwwwwwww', 'wwwwwwwwww'], {'w': WH[3]})
    return c


def log_moss():
    c = Canvas(2 * T, T)
    _shadow(c, 2, 30, 14)
    c.rect(2, 5, 27, 8, P.TRUNK[1])
    c.hline(2, 28, 6, P.TRUNK[2])
    c.hline(2, 28, 11, P.TRUNK[0])
    for x, y in c.ellipse_mask(28, 9, 3, 4):
        c.set(x, y, WD[3])
    c.set(28, 9, WD[2])
    for x in range(4, 24):
        if hash2(x, 1, 3) % 3:
            c.set(x, 5, MOSS[3])
            c.set(x, 4, MOSS[4] if x % 4 == 0 else MOSS[3]) if x % 3 else None
    c.outline(O)
    return c


def boulder_moss():
    c = Canvas(2 * T, 2 * T)
    for x in range(3, 30):
        c.put(x, 30, SH)
    for x, y in c.ellipse_mask(16, 18, 14, 11):
        c.set(x, y, RK[1])
    for x, y in c.ellipse_mask(14, 16, 10, 8):
        c.set(x, y, RK[2])
    for x, y in c.ellipse_mask(11, 13, 5, 4):
        c.set(x, y, RK[3])
    for x, y in c.ellipse_mask(16, 10, 12, 4.5):
        c.set(x, y, MOSS[3])
    for x, y in c.ellipse_mask(13, 9, 6, 2.5):
        c.set(x, y, MOSS[4])
    for x in range(20, 27):
        c.set(x, 20 + (x % 3), RK[0])
    c.outline(O)
    return c


def ferry_bench():
    c = Canvas(2 * T, T)
    _shadow(c, 2, 30, 14)
    c.rect(2, 4, 28, 3, WD[2]); c.hline(2, 29, 4, WD[3])
    c.rect(2, 8, 28, 3, WD[2]); c.hline(2, 29, 8, WD[3])
    for x in (3, 28):
        c.rect(x, 4, 2, 10, WH[1])
    c.outline(O)
    return c


def ferry_funnel():
    c = Canvas(2 * T, 3 * T)
    for x in range(3, 30):
        c.put(x, 47, SH)
    c.rect(5, 8, 22, 38, WH[2])
    c.vline(6, 8, 45, WH[3])
    c.rect(22, 8, 5, 38, WH[1])
    c.rect(5, 14, 22, 8, GR[1])
    c.hline(5, 26, 14, GR[2])
    c.rect(5, 4, 22, 5, CD[1])           # black cap
    c.hline(5, 26, 4, CD[2])
    for k, (x, y) in enumerate(((10, 1), (14, 0), (19, 2))):
        c.set(x, y, WH[1]); c.set(x + 1, y, WH[2])
    c.outline(O)
    return c


def ferry_wheelhouse():
    c = Canvas(4 * T, 3 * T)
    c.rect(1, 6, 62, 41, WH[2])
    c.rect(0, 2, 64, 5, WH[3])           # roof overhang
    c.hline(0, 63, 6, WH[1])
    c.rect(3, 10, 58, 9, CD[1])          # bridge windows
    for x in range(3, 61, 8):
        c.vline(x, 10, 18, WH[2])
    for x in range(5, 60, 8):
        c.set(x, 11, GL[2]); c.set(x + 1, 11, GL[1])
    c.rect(1, 44, 62, 3, GR[1])
    c.rect(17, 27, 13, 20, M[1])        # door at tile (1,2)
    c.frame(17, 27, 13, 20, O)
    c.rect(19, 30, 9, 5, GL[1])
    c.set(27, 38, Y[2])
    c.outline(O)
    return c


def market_word(cv, word='MARKET'):
    """Paint `word` on the biggest red board found in the top part of a generated stamp."""
    import stage2
    reds = set(P.CLOTH_RED) | set(P.ROOF_RED) | {P.HP_RED[0], P.HP_RED[1]}
    best = None
    for y in range(cv.h // 2):
        run, start = 0, 0
        for x in range(cv.w + 1):
            if x < cv.w and cv.px[y][x] in reds:
                if run == 0:
                    start = x
                run += 1
            else:
                if run and (best is None or run > best[2]):
                    best = (y, start, run)
                run = 0
    if not best or best[2] < 24:
        return False
    y, x0, wdt = best
    rows = [yy for yy in range(y, min(cv.h, y + 12))
            if sum(1 for x in range(x0, x0 + wdt) if cv.px[yy][x] in reds) > wdt * 0.7]
    if len(rows) < 5:
        return False
    yt, yb = rows[0], rows[-1]
    for yy in range(yt, yb + 1):
        for x in range(x0, x0 + wdt):
            cv.px[yy][x] = P.CLOTH_RED[1]
    tw = stage2.width3(word)
    stage2.text3(cv, x0 + (wdt - tw) // 2, yt + (yb - yt + 1 - 5) // 2, word, WH[3], shadow=P.CLOTH_RED[0])
    return True
