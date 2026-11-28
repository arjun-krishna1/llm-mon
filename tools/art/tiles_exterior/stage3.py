"""Stage 3 exterior art: Palo Alto, Mountain View, the bay crossing and SFO.

Code-drawn pieces live here (areas, water kinds, deck and boardwalk sets,
arcade columns, tarmac paint, animated props). Generated hero objects are
loaded and corrected in build_stage3.py. Everything is appended to the sheet
after all Stage 2 art, so no existing tile id moves.
"""
import math

import lib  # noqa: F401
import palette as P
import ground
import props
from lib import Canvas, T
from stage2 import text3, width3, text5, FONT, _reink

O = P.OUTLINE
OS = P.OUTLINE_SOFT
SH = P.SHADOW
G = P.GRASS
M = P.METAL
ST = P.STONE
RK = P.ROCK
WD = P.WOOD
WH = P.WHITE
W = P.WATER
Y = P.CLOTH_YELLOW
WC = P.WALL_CREAM
D = P.DIRT
SL = P.ROOF_SLATE
RR = P.ROOF_RED
RO = P.ROOF_ORANGE
TE = P.ROOF_TEAL
# sandstone: the warm cream/gold of the university buildings
SAND_ST = [D[0], WC[1], WC[2], WC[3]]


def _mask_fn(nb):
    mask = ground._area_mask(nb)

    def m(x, y):
        if 0 <= x < 48 and 0 <= y < 48:
            return mask[y][x]
        return True
    return m


# ============================================================ AREAS
def _plaza(x, y, var):
    """Sandstone pavers: 8x8 slabs in a running bond, period 16."""
    x %= 16; y %= 16
    row = y // 8
    sx = (x + (4 if row else 0)) % 8
    sy = y % 8
    slab = (((x + (4 if row else 0)) % 16) // 8, row)
    if sy == 7 or sx == 7:
        return D[1] if (x + y) % 3 else WC[0]
    if sy == 0 or sx == 0:
        return WC[3]
    tone = WC[1] if slab in ((1, 0), (0, 1)) else WC[2]
    if var == 1 and (x, y) in {(3, 3), (4, 4), (5, 4), (11, 10), (12, 11)}:
        return WC[0]
    if (x * 5 + y * 3) % 23 == 0:
        return WC[1] if tone == WC[2] else D[2]
    return tone


def _asphalt(x, y, ramp=SL):
    x %= 16; y %= 16
    h = (x * 13 + y * 7 + (x * y) % 7) % 17
    if h == 0:
        return ramp[2]
    if h in (5, 11):
        return ramp[0]
    return ramp[1]


def _tarmac(x, y):
    x %= 16; y %= 16
    h = (x * 11 + y * 5 + (x * y) % 3) % 19
    if h == 0:
        return RK[2]
    if h in (6, 13):
        return RK[0]
    return RK[1]


def area_tile(kind, nb, var=0):
    """Plaza / bike lane / tarmac pieces on the shared blob mask."""
    m = _mask_fn(nb)
    c = Canvas(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                col = ground.grass_px(x, y)
                if m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1):
                    col = G[0]
                c.px[ty][tx] = col
                continue
            en, ew, es, ee = (not m(x, y - 1)), (not m(x - 1, y)), (not m(x, y + 1)), (not m(x + 1, y))
            n2, w2, s2, e2 = (not m(x, y - 2)), (not m(x - 2, y)), (not m(x, y + 2)), (not m(x + 2, y))
            if kind == 'plaza':
                col = _plaza(x, y, var)
                if en or ew or es or ee:
                    col = D[0]
                elif n2 or w2:
                    col = WC[3]
                elif s2 or e2:
                    col = D[1]
            elif kind == 'bike_lane':
                col = _asphalt(x, y)
                if en or ew or es or ee:
                    col = ST[1]
                elif n2 or w2:
                    col = ST[3]
                elif s2 or e2:
                    col = ST[2]
                elif (not m(x, y - 4) or not m(x, y + 4) or not m(x - 4, y) or not m(x + 4, y)) \
                        and (m(x, y - 3) and m(x, y + 3) and m(x - 3, y) and m(x + 3, y)):
                    col = WH[2]                       # painted edge line
            else:  # tarmac
                col = _tarmac(x, y)
                if en or ew or es or ee:
                    col = RK[0]
                elif n2 or w2:
                    col = RK[2]
                elif s2 or e2:
                    col = OS
            c.px[ty][tx] = col
    return c


def bike_glyph(orient):
    """Bike-lane centre tile with a painted white bicycle (h: riding east)."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = _asphalt(x + 16, y + 16)
    rows = ['................',
            '................',
            '.........##.....',
            '....###...#.....',
            '.....#....##....',
            '.....#####.#....',
            '..###.#..#..###.',
            '.#...##...##...#',
            '.#...#.#.#.#...#',
            '.#...#..#..#...#',
            '..###.......###.',
            '................']
    pts = [(x, y + 2) for y, r in enumerate(rows) for x, ch in enumerate(r) if ch == '#']
    for x, y in pts:
        if orient == 'v':
            x, y = y, 15 - x
        c.set(x, y, WH[2])
    return c


def bike_arrow(d):
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = _asphalt(x + 16, y + 16)
    rows = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..', '..###..']
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '#':
                continue
            X, Yy = i - 3, j - 4
            p = {'n': (X, Yy), 's': (X, -Yy - 1), 'e': (-Yy - 1, X), 'w': (Yy, X)}[d]
            c.set(8 + p[0], 8 + p[1], WH[2])
    return c


# ============================================================ ARCADE
def _tile_roof(c, x0, x1, y0, y1, ramp=RR):
    """Terracotta barrel-tile roof seen from above (rows slope to viewer)."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            k = (y - y0) % 4
            bx = (x + (2 if ((y - y0) // 4) % 2 else 0)) % 4
            if k == 3:
                col = ramp[0]
            elif bx == 0:
                col = ramp[1]
            elif bx == 1:
                col = ramp[3] if k == 0 else ramp[2]
            else:
                col = ramp[2] if k < 2 else ramp[1]
            c.set(x, y, col)


def arcade_column(kind):
    """16x48 column of the quad arcade: row 0 roof (over), row 1 eave + arch
    head (over), row 2 piers / opening (base). kind: l, m, open, r, corner_l,
    corner_r (corner: the roof turns north, joining arcade_v above)."""
    c = Canvas(T, 48)
    # roof y 0..19
    _tile_roof(c, 0, 15, 2, 19)
    c.hline(0, 15, 1, RR[3]); c.hline(0, 15, 0, O)
    c.hline(0, 15, 20, O)
    if kind in ('l', 'corner_l'):
        for y in range(0, 21):
            c.set(0, y, O)
            if y < 20:
                c.set(1, y, RR[0])
    if kind in ('r', 'corner_r'):
        for y in range(0, 21):
            c.set(15, y, O)
            if y < 20:
                c.set(14, y, RR[0])
    if kind in ('corner_l', 'corner_r'):
        # ridge of the north wing comes down into this roof
        for y in range(0, 12):
            for x in range(4, 12):
                c.set(x, y, RR[2] if x < 8 else RR[1])
            c.set(3, y, O); c.set(12, y, O)
            c.set(8, y, RR[0])
        for x in range(3, 13):
            c.set(x, 12, RR[0])
    # wall face y 21..47: sandstone with an arch opening
    for y in range(21, 46):
        for x in range(T):
            c.set(x, y, WC[2] if (x + y) % 9 else WC[1])
    c.hline(0, 15, 21, WC[3]); c.hline(0, 15, 22, WC[1])
    # stone courses on the piers
    for y in (27, 33, 39):
        for x in list(range(0, 3)) + list(range(13, 16)):
            c.set(x, y, WC[0] if x % 3 else WC[1])
    # arch: opening x 3..12, springing at y 30, crown at y 25
    op = []
    for y in range(25, 46):
        for x in range(3, 13):
            if y >= 30 or (x - 7.5) ** 2 / 25.0 + (y - 30) ** 2 / 25.0 <= 1.0:
                op.append((x, y))
    ops = set(op)
    for x, y in op:
        if kind == 'open':
            col = _plaza(x, y, 0)                 # the quad's paving seen through
            if y < 33:
                col = OS if y < 31 else WC[0]     # shade under the arch head
            elif y < 35:
                col = WC[0] if (x + y) % 2 else WC[1]
        else:
            col = OS if y < 31 else (P.CLOTH_DARK[1] if y < 40 else P.CLOTH_DARK[2])
            if y >= 41:
                col = WC[0] if (x + y) % 4 else D[1]   # floor of the walk inside
        c.set(x, y, col)
    for x, y in op:   # voussoirs (arch ring)
        for dx, dy in ((0, -1), (-1, 0), (1, 0)):
            q = (x + dx, y + dy)
            if q not in ops and c.get(*q) in (WC[2], WC[1], WC[3]) and q[1] < 31:
                c.set(*q, D[1])
    for y in range(25, 46):     # jambs
        if (3, y) in ops:
            c.set(2, y, D[0] if y > 30 else c.get(2, y))
        if (12, y) in ops:
            c.set(13, y, WC[3] if y > 30 else c.get(13, y))
    if kind == 'open':
        for y in range(33, 48):           # paving continues out of the cell
            for x in range(3, 13):
                if y >= 46:
                    c.set(x, y, _plaza(x, y, 0))
    # plinth
    c.hline(0, 15, 46, D[0]); c.hline(0, 15, 47, O)
    for x in range(3, 13):
        c.set(x, 46, D[1] if kind == 'open' else O)
        if kind == 'open':
            c.set(x, 47, D[1])
    if kind in ('l', 'corner_l'):
        for y in range(21, 48):
            c.set(0, y, O)
    if kind in ('r', 'corner_r'):
        for y in range(21, 48):
            c.set(15, y, O)
    return c


def arcade_v(end=False):
    """North-south arcade wing seen from above: red roof with sandstone
    parapets either side. end=True: south hip end."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(4, 12):
            c.set(x, y, RR[2] if x < 8 else RR[1])
        c.set(8, y, RR[0])
        if y % 4 == 3:
            for x in range(4, 12):
                c.set(x, y, RR[1] if x < 8 else RR[0])
        c.set(3, y, O); c.set(12, y, O)
        c.set(2, y, WC[3]); c.set(13, y, WC[1])
        c.set(1, y, O); c.set(14, y, O)
    if end:
        for y in range(10, 16):
            for x in range(1, 15):
                c.set(x, y, WC[2] if y > 11 else WC[3])
        c.hline(1, 14, 9, O)
        c.hline(1, 14, 15, O)
        c.set(1, 15, OS); c.set(14, 15, OS)
        for x in (5, 6, 9, 10):
            c.set(x, 13, D[1])
    return c


# ============================================================ PROPS
def kiosk_poster():
    """1x2 round advertising column covered in posters, green cap."""
    c = Canvas(T, 32)
    GN = P.CLOTH_GREEN
    # cap
    c.ellipse(8, 6, 6.5, 2.6, GN[1]); c.ellipse(8, 5.5, 5, 1.8, GN[2])
    c.set(8, 2, GN[1]); c.set(8, 3, GN[1]); c.set(7, 3, GN[0]); c.set(8, 1, Y[2])
    for x in range(2, 15):
        c.set(x, 8, GN[0])
    # drum
    for y in range(9, 28):
        for x in range(3, 14):
            c.set(x, y, WC[2])
    posters = [(3, 10, 5, 7, P.CLOTH_RED[1]), (8, 10, 5, 6, P.CLOTH_BLUE[2]),
               (3, 18, 4, 8, Y[1]), (7, 17, 6, 5, P.CLOTH_VIOLET[2]), (7, 23, 6, 4, P.CLOTH_GREEN[2])]
    for (x, y, w, h, col) in posters:
        c.rect(x, y, w, h, col)
        c.hline(x, x + w - 1, y, WH[3])
        c.set(x + 1, y + 2, OS); c.set(x + 2, y + 2, OS)
        if h > 5:
            c.hline(x + 1, x + w - 2, y + h - 2, OS)
    for y in range(9, 28):
        c.set(13, y, WC[0] if c.get(13, y) == WC[2] else OS)
    c.hline(3, 13, 28, GN[0]); c.hline(2, 14, 29, GN[1])
    for y in range(8, 31):
        c.set(2, y, O); c.set(14, y, O)
    c.hline(2, 14, 30, O)
    for x in range(1, 16):
        if c.get(x, 7)[3] == 0 and c.get(x, 8)[3]:
            pass
    nc = c.copy()
    nc.outline(O)
    for x in range(3, 16):
        nc.put(x, 31, SH)
    return nc


def windsock_frames():
    """1x2 airfield windsock: striped orange/white sock on a pole, 3 frames."""
    out = []
    OR = P.CLOTH_ORANGE
    for f in range(3):
        c = Canvas(T, 32)
        c.vline(3, 3, 30, M[2]); c.vline(4, 3, 30, M[1])
        c.set(3, 2, O); c.set(4, 2, O)
        c.rect(1, 29, 6, 2, ST[1]); c.hline(1, 6, 29, ST[3])
        c.set(4, 1, P.HP_RED[1])
        # sock: cone from (5,5) to the east, droop per frame
        droop = [0, 1, 2][f]
        wig = [0, 1, 0][f]
        for i in range(10):
            x = 5 + i
            r = 3 - i * 0.22
            cy = 6 + (droop * i) // 9 + (wig if i > 6 else 0)
            col = OR[1] if (i // 2) % 2 == 0 else WH[2]
            for y in range(int(cy - r), int(cy + r) + 1):
                c.set(x, y, col)
            c.set(x, int(cy - r) - 1, O); c.set(x, int(cy + r) + 1, O)
        c.vline(5, 3, 9, O)
        c.vline(15, 4 + droop, 8 + droop, O) if droop < 2 else None
        for x in range(2, 9):
            c.put(x, 31, SH)
        out.append(c)
    return out


def buoy_frames():
    """Channel buoy overlay for water cells: red/white float bobbing, lamp."""
    out = []
    R = P.CLOTH_RED
    for f in range(2):
        c = Canvas(T, T)
        dy = f
        # ripple ring
        for x in range(2, 14):
            c.set(x, 13 + (0 if f else 0), W[2] if (x + f) % 3 else W[3])
        c.hline(4, 11, 14, W[0])
        # float body
        c.pmap(4, 4 + dy, ['..oooo..',
                           '.oRRRRo.',
                           'oRrRRRRo',
                           'oWwWWWWo',
                           'oRrRRRRo',
                           'oRRRRRRo',
                           '.oooooo.'],
               {'o': O, 'R': R[1], 'r': R[2], 'W': WH[2], 'w': WH[3]})
        # mast + lamp
        c.vline(7, 1 + dy, 3 + dy, M[1]); c.vline(8, 1 + dy, 3 + dy, M[2])
        c.set(7, 0 + dy, Y[2] if f == 0 else Y[0]); c.set(8, 0 + dy, Y[2] if f == 0 else Y[0])
        if f == 0:
            c.set(6, 0, Y[1]); c.set(9, 0, Y[1])
        out.append(c)
    return out


def luggage_cart():
    """2x1 baggage tug pulling one cart with suitcases."""
    c = Canvas(32, T)
    # tug (left)
    c.rect(1, 6, 10, 6, Y[1]); c.hline(1, 10, 6, Y[2]); c.rect(3, 3, 5, 4, CD := P.CLOTH_DARK[1])
    c.rect(4, 4, 3, 2, P.GLASS[1])
    c.rect(8, 9, 3, 2, Y[0])
    for x0 in (2, 8):
        c.rect(x0, 12, 3, 3, O); c.set(x0 + 1, 13, M[2])
    # hitch
    c.hline(11, 13, 11, M[1])
    # cart with bags
    c.rect(13, 9, 18, 3, M[1]); c.hline(13, 30, 9, M[3])
    bags = [(14, 4, 5, 5, P.CLOTH_BLUE[1]), (19, 2, 4, 7, P.CLOTH_RED[1]),
            (23, 5, 6, 4, P.CLOTH_GREEN[1]), (19, 0, 4, 2, P.CLOTH_VIOLET[2])]
    for (x, y, w, h, col) in bags:
        c.rect(x, y, w, h, col)
        c.hline(x, x + w - 1, y, WH[3] if col != P.CLOTH_VIOLET[2] else col)
        c.set(x + w // 2, y + 1, O)
    for x0 in (14, 27):
        c.rect(x0, 12, 3, 3, O); c.set(x0 + 1, 13, M[2])
    del CD
    c.outline(O)
    for x in range(2, 32):
        c.put(x, 15, SH)
    return c


def dry_fountain():
    """2x2 dry stone fountain: empty cracked basin, a few leaves."""
    c = Canvas(32, 32)
    c.ellipse(16, 20, 15, 10, ST[1])
    c.ellipse(16, 19, 14, 9, ST[3])
    c.ellipse(16, 20, 11, 6.5, D[1])            # dry bottom
    c.ellipse(16, 21, 10, 5.5, D[0])
    for (x, y) in ((10, 19), (11, 20), (12, 20), (13, 21), (19, 18), (20, 19), (20, 20), (21, 21),
                   (15, 23), (16, 22), (17, 23)):
        c.set(x, y, OS)
    for (x, y, col) in ((9, 22, P.CLOTH_ORANGE[1]), (22, 23, Y[1]), (18, 25, P.CLOTH_ORANGE[0])):
        c.set(x, y, col); c.set(x + 1, y, col)
    # column + empty bowl
    c.rect(14, 9, 4, 11, ST[2]); c.vline(14, 9, 19, ST[3]); c.vline(17, 9, 19, ST[1])
    c.ellipse(16, 8, 6, 2.6, ST[2]); c.ellipse(16, 7.5, 4.5, 1.6, D[0])
    c.set(16, 3, ST[2]); c.rect(15, 4, 3, 3, ST[2]); c.set(15, 4, ST[3])
    c.outline(O)
    for x in range(4, 31):
        c.put(x, 31, SH)
    return c


def bike_colourful():
    """1x1 parked bicycle with a teal frame, yellow basket, red saddle."""
    c = Canvas(T, T)
    c.pmap(0, 3, ['................',
                  '..rr.......yyy..',
                  '...t......yYYy..',
                  '...tttttttt.....',
                  '...t.t....t.....',
                  '.kkk..t..t.kkk..',
                  'k...k..tt.k...k.',
                  'k.m.k..t..k.m.k.',
                  'k...k.....k...k.',
                  '.kkk.......kkk..'],
           {'r': P.CLOTH_RED[1], 't': TE[2], 'y': Y[0], 'Y': Y[2], 'k': O, 'm': M[2]})
    for x in range(1, 16):
        c.put(x, 13, SH)
    return c


def chainlink_gate(open_):
    """Sliding chain-link gate (1x1). Closed: mesh panel with a red/white
    warning plate (solid). Open: only the post and the rolled-back frame."""
    import stage2
    c = stage2.chainlink('ew') if not open_ else Canvas(T, T)
    if not open_:
        c.rect(5, 7, 6, 4, P.CLOTH_RED[1]); c.hline(5, 10, 9, WH[3])
        c.hline(4, 11, 6, O); c.hline(4, 11, 11, O); c.vline(4, 6, 11, O); c.vline(11, 6, 11, O)
        for x in range(0, 16, 5):
            c.set(x, 14, O); c.set(x, 15, M[1])
    else:
        for y in range(1, 15):
            c.set(0, y, O); c.set(1, y, M[3]); c.set(2, y, M[1]); c.set(3, y, O)
            c.set(12, y, O); c.set(13, y, M[3]); c.set(14, y, M[1]); c.set(15, y, O)
        for x in range(0, 16):
            c.set(x, 15, Y[1] if (x // 2) % 2 else OS)   # painted gate track
    return c


# ============================================================ WATER KINDS
def _bay_tex(x, y, f, var=0):
    """Calm bay: deeper than the pond water, long low swells."""
    x %= 16; y %= 16
    rip = [[(2, 4, 5, 1), (9, 11, 4, -1)], [(6, 2, 4, -1), (1, 9, 5, 1), (11, 13, 3, 1)],
           [(10, 5, 5, 1), (3, 12, 4, -1)]][var]
    for rx, ry, ln, dv in rip:
        sx = (rx + dv * f) % 16
        if y == ry and any((sx + k) % 16 == x for k in range(ln)):
            return W[2]
        if y == ry + 1 and any((sx + k) % 16 == x for k in range(1, ln - 1)):
            return W[1]
    return W[0] if (x * 3 + y * 5) % 37 else W[1]


def bay_tile(nb, f, var=0):
    """Bay water blob piece: riprap stones where it meets grass."""
    m = _mask_fn(nb)
    c = Canvas(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                col = ground.grass_px(x, y)
                if m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1):
                    col = G[0]
                c.px[ty][tx] = col
                continue
            col = _bay_tex(x, y, f, var)
            d1 = (not m(x, y - 1)) or (not m(x - 1, y)) or (not m(x, y + 1)) or (not m(x + 1, y))
            d2 = (not m(x, y - 2)) or (not m(x - 2, y)) or (not m(x, y + 2)) or (not m(x + 2, y))
            d3 = (not m(x, y - 3)) or (not m(x - 3, y)) or (not m(x, y + 3)) or (not m(x + 3, y))
            if d1:
                col = RK[1] if (x + y) % 3 else RK[0]
            elif d2:
                col = RK[2] if (x * 3 + y) % 4 else RK[3]
            elif d3:
                col = W[3] if (x + y + f) % 4 == 0 else W[2]     # foam line
            c.px[ty][tx] = col
    return c


def rough_water(f, var=0):
    """Choppy whitecapped water (3 frames). Matches the bay base colour so it
    sits inside a calm bay without an edge."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = W[0]
    caps = [[(1, 2), (8, 5), (3, 9), (11, 12), (6, 14)],
            [(5, 1), (12, 4), (1, 7), (8, 10), (13, 14)]][var]
    for (cx, cy) in caps:
        sx = (cx + f * 2) % 16
        sy = (cy + (f % 2)) % 16
        # chevron crest: dark trough under, white cap on top
        for k in range(-2, 3):
            xx = (sx + k) % 16
            yy = (sy - (0 if abs(k) == 2 else 1 if abs(k) == 1 else 2)) % 16
            c.px[yy][xx] = W[3] if abs(k) < 2 else W[2]
            c.px[(yy + 1) % 16][xx] = W[1]
        c.px[(sy + 1) % 16][sx] = P.UI_FRAME[0] if False else W[1]
        c.px[(sy - 3) % 16][sx] = WH[3] if f == 1 else W[3]
    for x in range(0, 16, 5):
        c.px[(x * 7 + f * 3) % 16][x] = W[1]
    return c


def horizon(kind):
    """Distant-horizon pieces for the north edge of a bay map (ground layer,
    solid: they are scenery). sky / hills_a / hills_b / haze."""
    c = Canvas(T, T)
    S = P.SKY
    for y in range(T):
        for x in range(T):
            if kind == 'sky':
                col = S[1] if y < 8 else S[2]
                if y == 4 and 3 <= x <= 9:
                    col = S[2]
                if y == 5 and 5 <= x <= 7:
                    col = S[2]
            elif kind in ('hills_a', 'hills_b', 'flat'):
                # profiles start and end at y=9 so any sequence joins up
                prof = {'hills_a': [9, 8, 7, 6, 5, 5, 4, 4, 4, 5, 5, 6, 7, 8, 8, 9],
                        'hills_b': [9, 8, 8, 7, 7, 8, 8, 9, 9, 8, 7, 6, 6, 7, 8, 9],
                        'flat': [9] * 16}[kind][x]
                if y < prof:
                    col = S[2] if y > 3 else S[1]
                elif y < 11:
                    col = P.ROOF_SLATE[3] if y == prof and kind != 'flat' else P.ROOF_SLATE[2]
                    if y > prof + 1 and (x + y) % 5 == 0:
                        col = P.ROOF_SLATE[1]
                elif y == 11:
                    col = P.ROOF_SLATE[1]
                elif y == 12:
                    col = W[2] if x % 5 else W[3]
                else:
                    col = W[1] if (x + y) % 7 else W[2]
            else:  # haze: far water under the horizon
                col = W[1] if y < 6 else W[0]
                if y in (2, 7) and (x + y) % 6 < 3:
                    col = W[2]
                if y == 12 and x % 8 < 2:
                    col = W[1]
            c.px[y][x] = col
    return c


def _salt_tex(x, y, ramp):
    """Brine with drifting crust streaks (diagonal, period 16)."""
    x %= 16; y %= 16
    d = (x + 2 * y) % 16
    if d in (0, 1) and (x * 3 + y) % 5:
        return ramp[2]
    if d == 9 and x % 3 == 0:
        return WH[3]
    if (x * 7 + y * 5) % 19 == 0:
        return ramp[0]
    return ramp[1]


SALT = {'pink': P.CLOTH_PINK, 'orange': [P.CLOTH_ORANGE[0], P.ROOF_ORANGE[2], P.ROOF_ORANGE[3]]}


def salt_pond_tile(colour, nb):
    """Salt evaporation pond: coloured brine, white salt crust, earth levee."""
    m = _mask_fn(nb)
    ramp = SALT[colour]
    c = Canvas(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                col = ground.grass_px(x, y)
                if m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1):
                    col = D[0]
                c.px[ty][tx] = col
                continue
            col = _salt_tex(x, y, ramp)
            d1 = (not m(x, y - 1)) or (not m(x - 1, y)) or (not m(x, y + 1)) or (not m(x + 1, y))
            d2 = (not m(x, y - 2)) or (not m(x - 2, y)) or (not m(x, y + 2)) or (not m(x + 2, y))
            if d1:
                col = D[1]
            elif d2:
                col = WH[3] if (x + y) % 3 else WH[2]
            elif not m(x, y - 3):
                col = ramp[0]
            c.px[ty][tx] = col
    return c


def marsh_tile(nb, f):
    """Brackish marsh water (teal-olive, 2 frames) with a muddy bank."""
    m = _mask_fn(nb)
    c = Canvas(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                col = ground.grass_px(x, y)
                if m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1):
                    col = P.TALL_GRASS[1]
                c.px[ty][tx] = col
                continue
            xx, yy = x % 16, y % 16
            col = TE[1]
            if (xx * 5 + yy * 3 + f * 4) % 19 == 0:
                col = TE[2]
            elif (xx * 3 + yy * 7) % 23 == 0:
                col = TE[0]
            if (xx + f * 2) % 16 in (3, 4, 5) and yy == 6:
                col = TE[3]
            d1 = (not m(x, y - 1)) or (not m(x - 1, y)) or (not m(x, y + 1)) or (not m(x + 1, y))
            if d1:
                col = P.TRUNK[1] if (x + y) % 2 else P.TRUNK[0]
            elif not m(x, y - 2) or not m(x - 2, y):
                col = TE[0]
            c.px[ty][tx] = col
    return c


_MARSH = {P.TALL_GRASS[3]: P.TREE[3], P.TALL_GRASS[2]: P.TREE[2], P.TALL_GRASS[1]: TE[1], P.TREE[0]: TE[0]}


def marsh_grass(frame, top):
    """Pickleweed / cordgrass encounter patch: teal tall grass (grass: true)."""
    c = ground.tall_grass(frame, top)
    for y in range(T):
        for x in range(T):
            col = c.px[y][x]
            if col in _MARSH:
                c.px[y][x] = _MARSH[col]
            elif col == P.TALL_GRASS[0]:
                c.px[y][x] = TE[0]
    # a few rust-red pickleweed tips
    for (x, y) in ((3, 5), (10, 3), (13, 8), (6, 10), (1, 12)):
        for yy in range(y - 1, y + 2):
            if c.px[yy][x] in (P.TREE[3], P.TREE[2]):
                c.px[yy][x] = P.ROOF_RED[2] if yy == y - 1 else P.ROOF_RED[1]
    return c


def reed_clump(var):
    """Tall marsh reeds overlay (solid), two variants; put on a shore cell."""
    c = Canvas(T, T)
    if var == 0:
        blades = [(1, 5, -1), (3, 2, 0), (5, 4, 1), (7, 1, 0), (9, 3, 1), (11, 0, 0), (13, 4, 1)]
        heads = ((3, 0), (7, -1), (11, -2))
    else:
        blades = [(2, 3, 0), (4, 6, -1), (6, 1, 1), (8, 5, 0), (10, 2, -1), (12, 6, 1), (14, 3, 0)]
        heads = ((6, -1), (10, 0))
    for bx, top, lean in blades:
        for y in range(max(top, 0), 15):
            t = (15 - y) / (15 - top)
            x = bx + int(round(lean * t * 2))
            c.set(x, y, P.TALL_GRASS[3] if y < top + 2 else P.TALL_GRASS[2])
            c.set(x + 1, y, P.TREE[0])
    for hx, hy in heads:
        c.pmap(hx - 1, hy + 1, ['.k.', 'kbk', 'kBk', 'kBk', '.k.'],
               {'k': O, 'b': P.TRUNK[2], 'B': P.TRUNK[1]})
    for x in range(0, 16):
        c.set(x, 15, P.TREE[0] if x % 3 else P.TALL_GRASS[1])
        c.set(x, 14, P.TALL_GRASS[1] if x % 2 else P.TALL_GRASS[2])
    return c


def flooded(nb4, f):
    """Shallow floodwater overlay on paving (detail2 / detail layer). A sparse
    dither of mid-blue lets the paving show through; open sides get a ragged
    wet edge; glints and a ripple ring drift over 3 frames. nb4 = (n, e, s, w)
    neighbours that are also flooded."""
    n, e, s_, w = nb4
    c = Canvas(T, T)
    rag = [0, 1, 1, 2, 1, 0, 0, 1, 2, 2, 1, 0, 1, 1, 0, 0]
    for y in range(T):
        for x in range(T):
            d = 9
            if not n:
                d = min(d, y - rag[x])
            if not s_:
                d = min(d, 15 - y - rag[(x + 5) % 16])
            if not w:
                d = min(d, x - rag[y])
            if not e:
                d = min(d, 15 - x - rag[(y + 9) % 16])
            if d < 0:
                continue
            if d == 0:
                c.set(x, y, W[0] if (x + y) % 2 else W[1])     # wet rim
                continue
            if (x + y) % 2 == 0 and (x * 5 + y * 3) % 7 != 3:
                c.set(x, y, W[1])
            elif (x * 7 + y * 11 + f * 5) % 23 == 0:
                c.set(x, y, W[3])
    # drifting glints
    for (gx, gy) in ((3, 4), (10, 9), (6, 13)):
        x = (gx + f * 2) % 16
        if c.get(x, gy)[3] and c.get(x + 1, gy)[3]:
            c.set(x, gy, W[3]); c.set(x + 1, gy, W[2])
    r = [1.5, 3.0, 4.5][f]
    for a in range(0, 360, 24):
        x = int(round(8 + r * math.cos(math.radians(a))))
        y = int(round(8 + r * 0.6 * math.sin(math.radians(a))))
        if c.get(x, y)[3]:
            c.set(x, y, W[2] if f == 2 else W[3])
    return c


# ============================================================ DECKS
def boardwalk(conn, pier=False):
    """Wooden boardwalk / pier piece by connection (n e s w). Opaque, walkable;
    planks run across the direction of travel; open sides get a dark edge
    beam and posts. pier=True: weathered grey planks with piling heads."""
    ramp = [RK[0], RK[1], RK[2], RK[3]] if pier else [WD[0], WD[1], WD[2], WD[3]]
    vert = ('n' in conn or 's' in conn) and not ('e' in conn or 'w' in conn)
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            u = y if not vert else x
            k = u % 4
            col = ramp[2] if k in (1, 2) else (ramp[3] if k == 0 else ramp[1])
            v = x if not vert else y
            if k in (1, 2) and (v * 7 + u // 4 * 5) % 13 == 0:
                col = ramp[1]                         # plank seam / knot
            c.px[y][x] = col
    edge = ramp[0]
    if 'n' not in conn:
        c.hline(0, 15, 0, O); c.hline(0, 15, 1, edge)
    if 's' not in conn:
        c.hline(0, 15, 13, edge); c.hline(0, 15, 14, OS); c.hline(0, 15, 15, O)
    if 'w' not in conn:
        c.vline(0, 0, 15, O); c.vline(1, 0, 15, edge)
    if 'e' not in conn:
        c.vline(14, 0, 15, edge); c.vline(15, 0, 15, O)
    # posts at open corners / sides
    for (px, py, need) in ((1, 1, ('n', 'w')), (13, 1, ('n', 'e')), (1, 12, ('s', 'w')),
                           (13, 12, ('s', 'e'))):
        if any(d not in conn for d in need):
            c.rect(px, py, 2, 2, ramp[3] if pier else WD[1])
            c.set(px, py, ramp[3] if pier else WD[4])
            if pier:
                c.set(px + 1, py + 1, OS)
    return c


def deck_piece(n, s, w, e):
    """Causeway deck (concrete road deck with a kerb). n/s/w/e: that side is
    the deck edge. Opaque ground, walkable."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            col = _asphalt(x + 5, y + 3, [ST[0], ST[1], ST[2]])
            c.px[y][x] = col
    # centre dashes on 'row' pieces are not drawn: the deck is a path, not a road
    if n:
        c.hline(0, 15, 0, O); c.hline(0, 15, 1, ST[3]); c.hline(0, 15, 2, ST[2]); c.hline(0, 15, 3, ST[1])
    if s:
        c.hline(0, 15, 11, ST[3]); c.hline(0, 15, 12, ST[2])
        c.hline(0, 15, 13, ST[1]); c.hline(0, 15, 14, ST[0]); c.hline(0, 15, 15, O)
    if w:
        c.vline(0, 0, 15, O); c.vline(1, 0, 15, ST[3]); c.vline(2, 0, 15, ST[2])
    if e:
        c.vline(15, 0, 15, O); c.vline(14, 0, 15, ST[1]); c.vline(13, 0, 15, ST[2])
    if n and w:
        c.set(1, 1, ST[4])
    return c


def deck_rail(side):
    """Railing overlay on the `over` layer. n: rail along the top of a north
    edge deck cell; s: rail along the bottom of a south edge cell (faces the
    viewer); w / e: rail down the side."""
    c = Canvas(T, T)
    if side == 'n':
        for x in range(T):
            c.set(x, 0, O); c.set(x, 1, M[3]); c.set(x, 2, M[1])
        for x in (3, 11):
            c.vline(x, 3, 4, M[1]); c.set(x + 1, 3, O)
    elif side == 's':
        for x in range(T):
            c.set(x, 8, O); c.set(x, 9, M[3]); c.set(x, 10, M[2]); c.set(x, 11, O)
        for x in (1, 6, 11):
            c.vline(x, 12, 14, M[2]); c.vline(x + 1, 12, 14, O)
        for x in range(T):
            if x % 5 in (3, 4):
                c.set(x, 13, M[1])
    elif side in ('w', 'e'):
        x0 = 1 if side == 'w' else 12
        for y in range(T):
            c.set(x0, y, O); c.set(x0 + 1, y, M[3]); c.set(x0 + 2, y, M[1])
        for y in (4, 12):
            c.rect(x0, y, 3, 2, M[2]); c.hline(x0, x0 + 2, y + 2, O)
    return c


def pylon():
    """Concrete causeway pier standing in the water under the south deck edge
    (detail overlay on a water cell)."""
    c = Canvas(T, T)
    c.rect(4, 0, 8, 12, ST[2]); c.vline(4, 0, 11, ST[3]); c.vline(11, 0, 11, ST[0])
    c.vline(10, 0, 11, ST[1])
    c.hline(4, 11, 0, OS)
    c.vline(3, 0, 11, O); c.vline(12, 0, 11, O)
    for x in range(3, 13):
        c.set(x, 12, W[3] if x % 2 else WH[2])       # splash ring
    c.hline(4, 11, 13, W[2])
    for x in range(5, 11):
        c.set(x, 14, W[1] if x % 2 else W[2])        # reflection
    return c


def abutment(side):
    """Where the causeway lands (1x1 ground piece on the shore cell beside
    the deck; w: deck to the EAST). Deck surface fanning out onto grass with
    a kerb, so the walkway visibly continues onto land."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = ground.grass_px(x, y)
    for y in range(T):
        for x in range(T):
            xx = x if side == 'w' else 15 - x
            if xx >= 6 - (1 if 3 < y < 12 else 0):
                c.set(x, y, _asphalt(x + 5, y + 3, [ST[0], ST[1], ST[2]]))
            elif xx == 5 - (1 if 3 < y < 12 else 0):
                c.set(x, y, ST[3])
            elif xx == 4 - (1 if 3 < y < 12 else 0):
                c.set(x, y, O)
    return c


def pier_post():
    """Timber piling with a rope, standing in water (detail overlay, solid)."""
    c = Canvas(T, T)
    c.rect(6, 2, 4, 10, WD[1]); c.vline(6, 2, 11, WD[2]); c.vline(9, 2, 11, WD[0])
    c.ellipse(8, 2, 2.2, 1.2, WD[3])
    c.hline(6, 9, 6, WD[0]); c.hline(5, 10, 7, WD[3])
    c.outline(O)
    for x in range(4, 13):
        c.set(x, 13, W[3] if x % 2 else W[2])
    c.hline(5, 11, 14, W[2])
    return c


# ============================================================ TARMAC PAINT
def tarmac_paint(kind):
    """Painted markings on a tarmac centre tile. kinds: line_h, line_v,
    line_x (white), taxi_h, taxi_v, taxi_es, taxi_sw, taxi_ne, taxi_nw (yellow
    taxi line incl. quarter curves), stop_bar (white stop bar), hatch."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = _tarmac(x + 16, y + 16)
    WL, YL = WH[2], Y[1]
    if kind in ('line_h', 'line_x'):
        for x in range(T):
            if (x // 4) % 2 == 0 or kind == 'line_x':
                c.set(x, 7, WL); c.set(x, 8, WL)
    if kind in ('line_v', 'line_x'):
        for y in range(T):
            if (y // 4) % 2 == 0 or kind == 'line_x':
                c.set(7, y, WL); c.set(8, y, WL)
    if kind == 'taxi_h':
        c.hline(0, 15, 7, YL); c.hline(0, 15, 8, Y[0])
    if kind == 'taxi_v':
        c.vline(7, 0, 15, YL); c.vline(8, 0, 15, Y[0])
    curves = {'taxi_es': (16, 16), 'taxi_sw': (0, 16), 'taxi_ne': (16, 0), 'taxi_nw': (0, 0)}
    if kind in curves:
        cx, cy = curves[kind]
        for y in range(T):
            for x in range(T):
                r = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                if 7.0 <= r < 8.2:
                    c.set(x, y, YL)
                elif 8.2 <= r < 9.2:
                    c.set(x, y, Y[0])
    if kind == 'stop_bar':
        c.rect(1, 6, 14, 4, WL)
        c.hline(1, 14, 9, WH[1])
    if kind == 'hatch':
        for y in range(T):
            for x in range(T):
                if (x + y) % 8 in (0, 1):
                    c.set(x, y, Y[1])
    return c


def tarmac_number(n):
    """Stand number painted on tarmac (white 5px digits)."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = _tarmac(x + 16, y + 16)
    s = str(n)
    wd = sum(len(FONT.F5[ch][0]) + 1 for ch in s) - 1
    text5(c, (16 - wd) // 2, 4, s, WH[2], RK[0])
    return c


def runway_light(phase, frames=3):
    """Tarmac edge light (ground tile with an inset lamp). Lay phases 0,1,2
    in order along a runway edge: the lit lamp chases along the row."""
    out = []
    for f in range(frames):
        c = Canvas(T, T)
        for y in range(T):
            for x in range(T):
                c.px[y][x] = _tarmac(x + 16, y + 16)
        on = (f == phase)
        c.rect(6, 6, 4, 4, M[1]); c.hline(6, 9, 6, M[3])
        c.rect(7, 7, 2, 2, Y[2] if on else Y[0])
        c.set(6, 10, O); c.hline(6, 9, 10, O); c.vline(10, 6, 10, O)
        if on:
            for (x, y) in ((5, 7), (10, 7), (7, 5), (8, 5), (7, 11), (5, 8), (10, 8)):
                c.set(x, y, Y[2] if (x, y) not in ((7, 11),) else Y[1])
        out.append(c)
    return out
