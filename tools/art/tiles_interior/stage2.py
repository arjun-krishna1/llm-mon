"""Stage 2 interior art: gym theme (+ Gradient/Bigram accents), floor inlays and
letter plates, Benchmark Corp campus, ticket hall, train carriage, VC clubhouse.

build(sh) is called at the very end of build.build(), after every older
section, so no existing tile id moves.
"""
import importlib.util
import os

from cv import T, Cv, O, OS, SH, P, darker
import structure as S
import furniture as F
import gensrc

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location(
    'art_sprites_font', os.path.join(os.path.dirname(HERE), 'sprites', 'font.py'))
FONT = importlib.util.module_from_spec(_spec)      # read-only use of the shared fonts
_spec.loader.exec_module(FONT)

W = P.WOOD
WH = P.WHITE
ST = P.STONE
Y = P.CLOTH_YELLOW
GOLD = (Y[0], Y[1], Y[2])
SL = P.ROOF_SLATE
GR = P.CLOTH_GREEN
TE = P.ROOF_TEAL
M = P.METAL
CD = P.CLOTH_DARK


def text3(c, x, y, s, col, shadow=None):
    for ch in s.upper():
        g = FONT.F3.get(ch, FONT.F3[' '])
        for layer, cc in ((1, shadow), (0, col)):
            if cc is None:
                continue
            for gy, row in enumerate(g):
                for gx, v in enumerate(row):
                    if v == '#':
                        c.px(x + gx + layer, y + gy + layer, cc)
        x += len(g[0]) + 1
    return x


def w3(s):
    return FONT.width3(s)


def glyph5(c, x, y, ch, col, hi=None):
    g = FONT.F5[ch]
    for gy, row in enumerate(g):
        for gx, v in enumerate(row):
            if v == '#':
                if hi is not None:
                    c.px(x + gx + 1, y + gy + 1, hi)
    for gy, row in enumerate(g):
        for gx, v in enumerate(row):
            if v == '#':
                c.px(x + gx, y + gy, col)


# ================================================================ walls
def _cap(c, ramp):
    c.hl(0, 15, 0, O)
    c.hl(0, 15, 1, ramp[2])
    c.hl(0, 15, 2, ramp[1])
    c.hl(0, 15, 3, O)


def _band(c, y, ramp):
    c.hl(0, 15, y, OS)
    c.hl(0, 15, y + 1, ramp[2])
    c.hl(0, 15, y + 2, ramp[1])
    c.hl(0, 15, y + 3, ramp[0])
    c.hl(0, 15, y + 4, OS)


def _base(c, ramp):
    c.hl(0, 15, 28, OS)
    c.hl(0, 15, 29, ramp[1])
    c.hl(0, 15, 30, ramp[0])
    c.hl(0, 15, 31, O)


def gym_wall(upper, pil, trim, wains):
    """Arena wall: upper panels with pilasters, brass/chalk trim band, panelled
    wainscot. upper/pil/wains are (dark, mid, light[, hi]) ramps."""
    def fn(c):
        _cap(c, wains)
        c.rect(0, 4, 16, 14, upper[1])
        c.hl(0, 15, 4, upper[0])
        c.vl(0, 5, 17, pil[2]); c.vl(1, 5, 17, pil[1]); c.vl(15, 5, 17, pil[0])
        for (x, y) in ((5, 8), (10, 13)):
            c.px(x, y, upper[2]); c.px(x + 1, y, upper[2])
        c.hl(2, 14, 17, upper[0])
        _band(c, 18, trim)
        S._wainscot(c, 23, 27, list(wains) + [wains[-1]] if len(wains) == 3 else wains)
        _base(c, wains)
    return fn


def campus_wall(c):
    """Glass curtain wall: white cap, tall glass panes with silver mullions,
    thin gold line, white wainscot."""
    _cap(c, WH)
    G = P.GLASS
    c.rect(0, 4, 16, 14, G[2])
    c.hl(0, 15, 4, G[1])
    c.vl(0, 4, 17, M[2]); c.vl(15, 4, 17, M[1])
    c.vl(8, 4, 17, M[2])
    for k in range(4):
        c.px(3 + k, 13 - k, G[3]); c.px(11 + k, 13 - k, G[3])
    c.px(3, 6, G[3]); c.px(4, 6, G[3])
    c.hl(0, 15, 17, M[1])
    c.hl(0, 15, 18, OS)
    c.hl(0, 15, 19, Y[2]); c.hl(0, 15, 20, Y[1])
    c.hl(0, 15, 21, OS)
    c.rect(0, 22, 16, 6, WH[2])
    c.hl(0, 15, 22, WH[3]); c.hl(0, 15, 27, WH[1])
    c.vl(8, 23, 26, WH[1])
    _base(c, [WH[0], WH[1]])


def station_wall(c):
    """Ticket hall: cream glazed tiles over a red band and dark skirting."""
    WC = P.WALL_CREAM
    _cap(c, ST)
    c.rect(0, 4, 16, 14, WC[2])
    for y in range(4, 18):
        for x in range(16):
            if x % 8 == 7 or y % 4 == 3:
                c.px(x, y, WC[1])
            elif x % 8 == 0 or y % 4 == 0:
                c.px(x, y, WC[3])
    _band(c, 18, P.CLOTH_RED)
    c.rect(0, 23, 16, 5, ST[1])
    for x in range(0, 16, 4):
        c.vl(x, 23, 27, ST[0])
    c.hl(0, 15, 23, ST[2])
    _base(c, [ST[0], ST[1]])


def carriage_wall(frame):
    """Carriage side wall with a window; the scenery scrolls (2 frames)."""
    def fn(c):
        _cap(c, M)
        c.rect(0, 4, 16, 24, WH[2])
        c.hl(0, 15, 4, WH[1])
        # window: rounded frame, sky + passing hills
        c.rect(1, 6, 14, 12, M[1])
        sky = P.SKY
        for y in range(7, 17):
            for x in range(2, 14):
                c.px(x, y, sky[1] if y < 11 else sky[2])
        off = 0 if frame == 0 else 5
        hill = [13, 12, 12, 11, 11, 11, 12, 13, 14, 14, 13, 12, 12, 13, 14, 15]
        for x in range(2, 14):
            h = hill[(x + off) % 16]
            for y in range(h, 17):
                c.px(x, y, P.GRASS[2] if y == h else P.GRASS[1])
            if (x + off) % 7 == 0:          # a passing pole
                c.vl(x, 8, 16, W[1])
        c.px(4 + off // 2, 8, WH[3]); c.px(5 + off // 2, 8, WH[3])
        c.frame(1, 6, 14, 12, O, round_=True)
        c.hl(2, 13, 18, M[2])
        # seat-height band + panel
        c.hl(0, 15, 20, OS)
        c.hl(0, 15, 21, P.CLOTH_BLUE[1]); c.hl(0, 15, 22, P.CLOTH_BLUE[0])
        c.hl(0, 15, 23, OS)
        c.rect(0, 24, 16, 4, WH[1])
        _base(c, [M[0], M[1]])
    return fn


def clubhouse_wall(c):
    """Dark walnut panelling with a green leather band (VC clubhouse)."""
    _cap(c, W)
    c.rect(0, 4, 16, 14, W[1])
    for x in (0, 8):
        c.vl(x, 4, 17, W[0])
        c.vl(x + 1, 4, 17, W[2])
    c.frame(3, 6, 4, 9, W[0]); c.frame(11, 6, 4, 9, W[0])
    c.px(4, 7, W[2]); c.px(12, 7, W[2])
    _band(c, 18, GR)
    S._wainscot(c, 23, 27, [W[0], W[0], W[1], W[2]])
    _base(c, W)


THEMES2 = {
    # name: (face fn, rim ramp)
    'gym': (gym_wall(ST[1:], ST[1:4], GOLD, P.CLOTH_RED), ST),
    'gym_gradient': (gym_wall(SL[1:], (SL[1], SL[2], WH[2]), (WH[1], WH[2], WH[3]), SL), SL),
    'gym_bigram': (gym_wall((GR[0], P.TREE[1], P.TREE[2]), (W[1], W[2], W[3]), GOLD, W), W),
    'campus': (campus_wall, WH),
    'station': (station_wall, ST),
    'carriage': (carriage_wall(0), M),
    'clubhouse': (clubhouse_wall, W),
}


# ================================================================ floors
def floor_gym(alt=False):
    """Polished arena boards with lacquer glints."""
    c = S.wood_floor(W[3], W[2], W[4], (3, None, 11, None) if not alt else (None, 13, None, 6))
    for (x, y) in ((5, 1), (6, 1), (13, 9), (2, 13)):
        c.px(x, y, W[4])
    return c


def floor_slate(alt=False):
    """Gradient Gym: big polished slate-blue tiles with chalk-white joints."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, SL[2])
    c.hl(0, 15, 15, SL[1]); c.vl(15, 0, 15, SL[1])
    c.hl(0, 14, 0, SL[3]); c.vl(0, 0, 14, SL[3])
    c.px(12, 3, SL[3])
    if alt:
        c.px(10, 11, SL[1]); c.px(11, 10, SL[1])
    return c


def floor_baize(alt=False):
    """Bigram Gym: green baize felt."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, GR[1])
    for y in range(T):
        for x in range(T):
            if (x * 3 + y * 5 + (2 if alt else 0)) % 11 == 0:
                c.px(x, y, GR[0])
            elif (x * 7 + y) % 17 == 0:
                c.px(x, y, GR[2])
    return c


def floor_campus(kind='plain'):
    c = Cv(T, T)
    c.rect(0, 0, T, T, WH[2])
    c.hl(0, 15, 15, WH[1]); c.vl(15, 0, 15, WH[1])
    c.hl(0, 14, 0, WH[3]); c.vl(0, 0, 14, WH[3])
    if kind in ('h', 'x'):
        c.hl(0, 15, 7, Y[2]); c.hl(0, 15, 8, Y[0])
    if kind in ('v', 'x'):
        c.vl(7, 0, 15, Y[2]); c.vl(8, 0, 15, Y[0])
    if kind == 'x':
        c.rect(6, 6, 4, 4, Y[1]); c.px(6, 6, Y[2])
    return c


def floor_terrazzo(alt=False):
    """Ticket hall: large cream terrazzo slabs with sparse chips."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, P.WALL_CREAM[3])
    chips = [(3, 4, ST[2]), (11, 2, P.WALL_CREAM[1]), (7, 10, ST[2]), (13, 12, P.CLOTH_RED[2]),
             (2, 13, P.WALL_CREAM[1]), (9, 6, P.WALL_CREAM[2])]
    if alt:
        chips = [(x ^ 5, y ^ 3, col) for x, y, col in chips]
    for x, y, col in chips:
        c.px(x % 15, y % 15, col)
    c.hl(0, 15, 15, P.WALL_CREAM[1]); c.vl(15, 0, 15, P.WALL_CREAM[1])
    c.hl(0, 14, 0, WH[3]); c.vl(0, 0, 14, WH[3])
    return c


def floor_carriage(aisle=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, ST[2])
    for y in range(0, T, 3):
        c.hl(0, 15, y, ST[1])
    if aisle:      # horizontal runner: tile it along a row
        c.rect(0, 2, T, 12, P.CLOTH_RED[0])
        for y in range(3, 13):
            for x in range(T):
                if (x + y) % 4 == 0:
                    c.px(x, y, P.CLOTH_RED[1])
        c.hl(0, 15, 2, OS); c.hl(0, 15, 13, OS)
        c.hl(0, 15, 4, Y[1])
    return c


def floor_herringbone(alt=False):
    """Clubhouse: dark walnut herringbone (2x8 px blocks in a zig-zag)."""
    c = Cv(T, T)
    for y in range(T):
        for x in range(T):
            u = (x + y) % 16
            v = (x - y) % 16
            if (x // 4 + y // 4) % 2 == 0:
                col = W[1] if u % 4 else W[0]
            else:
                col = W[2] if v % 4 else W[1]
            c.px(x, y, col)
    if alt:
        c.px(6, 9, W[3])
    return c


# ================================================================ inlays
def arrow(direction):
    """Gradient floor tile with a glowing chalk arrow (ground layer)."""
    c = floor_slate()
    rows = ['.......#.......',
            '......###......',
            '.....#####.....',
            '....#######....',
            '...###.#.###...',
            '..###..#..###..',
            '.......#.......',
            '......###......',
            '......###......',
            '......###......',
            '......###......',
            '......###......']
    pts = [(x, y) for y, r in enumerate(rows) for x, ch in enumerate(r) if ch == '#']
    for (x, y) in pts:
        X, Yy = x + 1 - 8, y + 2 - 8      # centre about (8,8)
        if direction == 'n':
            p = (X, Yy)
        elif direction == 's':
            p = (X, -Yy)
        elif direction == 'e':
            p = (-Yy, X)
        else:
            p = (Yy, X)
        c.px(p[0] + 8, p[1] + 8, Y[2])
    # dark under-edge so the inlay reads engraved
    out = c.copy()
    for y in range(T):
        for x in range(T):
            if c.get(x, y) == Y[2] and c.get(x + 1, y + 1) not in (Y[2],):
                out.px(x + 1, y + 1, SL[0], force=True)
    for y in range(T):
        for x in range(T):
            if c.get(x, y) == Y[2]:
                out.px(x, y, Y[2] if (x + y) % 3 else WH[3], force=True)
    return out


def emblem_op(op):
    """Brass medallion with + or x on the slate floor (graph-node sockets)."""
    c = floor_slate()
    c.ellipse(8, 8, 6.5, 6.5, Y[0])
    c.ellipse(8, 8, 5.5, 5.5, Y[1])
    c.ellipse(7.5, 7.5, 4, 4, Y[2])
    c.ellipse(8, 8, 4, 4, Y[1])
    c.ellipse_ring(8, 8, 6.5, 6.5, OS)
    if op == '+':
        c.rect(7, 4, 2, 8, OS); c.rect(4, 7, 8, 2, OS)
        c.vl(7, 4, 11, CD[0]); c.hl(4, 11, 7, CD[0])
    else:
        for k in range(-3, 4):
            c.px(8 + k, 8 + k, CD[0]); c.px(7 + k, 8 + k, OS)
            c.px(8 + k, 7 - k, CD[0]); c.px(7 + k, 7 - k, OS)
    return c


def letter_plate(ch):
    """Engraved brass letter plate (Bigram Gym floor). ch: A-Z or '.'."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, GR[0])                 # baize gap
    c.rect(1, 1, 14, 14, Y[1])
    c.hl(1, 14, 1, Y[2]); c.vl(1, 1, 14, Y[2])
    c.hl(2, 14, 14, Y[0]); c.vl(14, 2, 14, Y[0])
    c.px(1, 14, OS); c.px(14, 1, OS)
    for (x, y) in ((2, 2), (13, 2), (2, 13), (13, 13)):
        c.px(x, y, Y[0])                       # rivets
    c.px(12, 3, Y[2])
    if ch == '.':
        c.rect(7, 9, 2, 2, W[0]); c.px(9, 11, Y[2]); c.px(8, 11, Y[2]); c.px(9, 10, Y[2])
    else:
        g = FONT.F5[ch]
        gw = len(g[0])
        glyph5(c, (16 - gw) // 2, 4, ch, W[0], hi=Y[2])
    return c


# ================================================================ gym props
def seating(ramp, part):
    """Tiered spectator seating against the back wall (place 'wall', 1x2).
    part l / m / r / s. ramp = (dark, mid, light) seat colours. Three tiers of
    individual seats (back + cushion) on concrete steps."""
    c = Cv(T, 32)
    c.rect(0, 1, 16, 29, ST[1])
    c.hl(0, 15, 1, O)
    for k in range(3):
        y = 3 + k * 9
        c.hl(0, 15, y - 1, ST[2])                     # step nosing
        for sx in (1, 9):
            c.rect(sx, y, 6, 3, ramp[0])              # seat back
            c.hl(sx, sx + 5, y, ramp[1])
            c.rect(sx, y + 3, 6, 2, ramp[2])          # cushion
            c.frame(sx - 1, y - 1, 8, 7, O, round_=True)
        c.hl(0, 15, y + 6, ST[0])
        c.hl(0, 15, y + 7, ST[1])
    if part in ('l', 's'):
        c.rect(0, 0, 3, 31, M[1]); c.vl(0, 0, 30, O); c.vl(1, 1, 30, M[3]); c.vl(3, 0, 30, O)
    if part in ('r', 's'):
        c.rect(13, 0, 3, 31, M[1]); c.vl(15, 0, 30, O); c.vl(13, 1, 30, M[3]); c.vl(12, 0, 30, O)
    c.hl(0, 15, 30, O)
    c.hl(0, 15, 31, SH)
    return c


def banner(kind):
    """1x2 hanging banner for the wall face."""
    c = Cv(T, 32)
    ramp = {'gym': P.CLOTH_RED, 'gym_gradient': SL[1:], 'gym_bigram': GR}[kind]
    c.hl(1, 14, 3, O); c.hl(2, 13, 2, Y[1]); c.px(1, 2, O); c.px(14, 2, O)
    c.rect(3, 4, 10, 22, ramp[1])
    c.vl(3, 4, 25, ramp[2]); c.vl(12, 4, 25, ramp[0])
    c.vl(2, 4, 25, O); c.vl(13, 4, 25, O)
    for x in range(2, 14):
        tip = 29 - abs(x - 7.5)
        c.vl(x, 26, int(tip), ramp[1] if 3 < x < 12 else O)
        c.px(x, int(tip) + 1, O)
    c.hl(4, 11, 6, Y[2]); c.hl(4, 11, 22, Y[2])
    if kind == 'gym_gradient':
        for k in range(6):
            c.px(5 + k // 2 + k % 2, 9 + k, WH[3])
        c.rect(7, 9, 2, 8, WH[3]); c.hl(5, 10, 15, WH[3]); c.hl(6, 9, 16, WH[3]); c.hl(7, 8, 17, WH[3])
    elif kind == 'gym_bigram':
        c.rect(5, 10, 6, 6, WH[3]); c.frame(5, 10, 6, 6, OS, round_=True)
        for (x, y) in ((6, 11), (8, 13), (9, 14) if False else (9, 11), (6, 14), (9, 14)):
            c.px(x, y, CD[0])
    else:
        rows = ['..#..', '.###.', '#####', '.###.', '.#.#.']
        c.blit(5, 10, rows, {'#': Y[2]})
    c.hl(4, 13, 30, SH)
    return c


def chalkboard():
    """3x2 wall-face chalkboard: a tiny computation graph out = a*b + c."""
    c = Cv(48, 32)
    c.rect(1, 3, 46, 24, W[1]); c.frame(1, 3, 46, 24, O)
    c.hl(2, 45, 4, W[3]); c.vl(2, 4, 25, W[2])
    c.rect(4, 6, 40, 18, GR[0])
    c.hl(4, 43, 6, P.TREE[0])
    ch = WH[2]
    # nodes: a, b -> x ; x, c -> + -> out
    for (x, y, lab) in ((8, 9, 'A'), (8, 18, 'B'), (21, 13, '*'), (21, 21, 'C'), (32, 16, '+')):
        c.ellipse_ring(x + 1.5, y + 1.5, 3, 3, ch)
        if lab == '*':
            c.px(x + 1, y + 1, ch); c.px(x + 2, y + 2, ch); c.px(x + 2, y + 1, ch); c.px(x + 1, y + 2, ch)
        elif lab == '+':
            c.hl(x, x + 3, y + 1, ch); c.vl(x + 1, y, y + 3, ch)
        else:
            c.px(x + 1, y + 1, Y[2]); c.px(x + 2, y + 2, Y[2])
    c.hl(12, 18, 11, ch); c.hl(12, 18, 19, ch); c.px(18, 18, ch); c.px(18, 12, ch)
    c.hl(25, 30, 15, ch); c.hl(25, 30, 22, ch); c.px(30, 21, ch); c.vl(30, 18, 21, ch)
    c.hl(36, 41, 17, P.HP_GREEN[1]); c.px(40, 16, P.HP_GREEN[1]); c.px(40, 18, P.HP_GREEN[1])
    text3(c, 37, 9, '0', Y[2])
    # tray + chalk
    c.rect(6, 26, 36, 2, W[2]); c.hl(6, 41, 28, O)
    c.px(12, 25, WH[3]); c.px(13, 25, WH[3]); c.px(30, 25, Y[2])
    c.hl(2, 46, 29, SH)
    return c


def scoreboard(frame):
    """2x2 wall-face scoreboard, digits glow, colon blinks."""
    c = Cv(32, 32)
    c.rect(1, 2, 30, 22, CD[1]); c.frame(1, 2, 30, 22, O)
    c.hl(2, 29, 3, CD[2])
    c.rect(3, 6, 26, 15, CD[0])
    c.hl(3, 28, 5, Y[1]); c.px(5, 5, Y[2])
    glyph5(c, 7, 10, '3', Y[2])
    glyph5(c, 20, 10, '0', Y[2])
    if frame == 0:
        c.px(15, 12, Y[2]); c.px(15, 15, Y[2])
    c.px(5, 18, P.HP_RED[1] if frame else P.CLOTH_RED[0])
    c.px(26, 18, P.EXP_BLUE[1] if not frame else P.CLOTH_BLUE[0])
    c.vl(8, 24, 27, M[1]); c.vl(23, 24, 27, M[1])
    c.hl(3, 28, 28, SH)
    return c


def rope(conn):
    """Brass posts and a sagging red rope (solid, floor)."""
    c = Cv(T, T)
    R = P.CLOTH_RED
    for x in range(T):
        if (x < 8 and 'w' in conn) or (x >= 8 and 'e' in conn):
            d = abs(x - (0 if x < 8 else 16))
            sag = 6 + int(round(2.5 * (1 - ((d - 8) / 8.0) ** 2))) if True else 0
            c.px(x, sag, R[1]); c.px(x, sag + 1, R[0])
    c.rect(7, 5, 2, 9, Y[1]); c.vl(7, 5, 13, Y[2])
    c.frame(6, 4, 4, 11, O)
    c.ellipse(8, 3.5, 2, 1.6, Y[2]); c.ellipse_ring(8, 3.5, 2, 1.6, O)
    c.rect(5, 13, 6, 2, Y[0]); c.frame(5, 13, 6, 3, O)
    c.hl(6, 11, 16 - 1, O)
    for x in range(6, 12):
        c.px(x + 1, 15, SH)
    return c


def plaque():
    c = Cv(T, T)
    c.rect(4, 8, 8, 6, ST[2]); c.frame(4, 8, 8, 6, O)
    c.hl(5, 10, 9, ST[3])
    c.rect(3, 4, 10, 5, Y[1]); c.frame(3, 4, 10, 5, O)
    c.hl(4, 11, 5, Y[2]); c.hl(5, 10, 6, Y[0]); c.hl(5, 9, 7, Y[0])
    c.hl(5, 13, 14, SH)
    return c


def dice_statue():
    """1x2: big ivory die on a dark plinth (code, so the pips are crisp)."""
    c = Cv(T, 32)
    c.rect(2, 20, 12, 10, W[1]); c.frame(2, 20, 12, 10, O)
    c.hl(3, 12, 21, W[2]); c.hl(3, 12, 28, W[0])
    c.rect(4, 24, 8, 2, Y[1]); c.frame(4, 23, 8, 4, O)
    # die: top face + front face
    c.rect(2, 8, 12, 12, WH[2]); c.frame(2, 8, 12, 12, O, round_=True)
    c.rect(3, 4, 10, 5, WH[3]); c.frame(2, 3, 12, 6, O, round_=True)
    c.hl(3, 12, 9, WH[1])
    for (x, y) in ((5, 11), (10, 11), (5, 16), (10, 16), (7, 13), (8, 14)):
        c.px(x, y, CD[0])
    c.px(7, 13, CD[0]); c.px(8, 13, P.CLEAR if False else CD[0])
    c.px(7, 6, P.CLOTH_RED[1]); c.px(8, 6, P.CLOTH_RED[1])
    c.hl(3, 14, 30, SH); c.hl(4, 14, 31, SH)
    return c


# ================================================================ campus props
def leaderboard_wall(frame):
    """4x2 wall-face leaderboard screen, bars shuffle (3 frames)."""
    c = Cv(64, 32)
    c.rect(1, 1, 62, 27, WH[2]); c.frame(1, 1, 62, 27, O)
    c.hl(2, 61, 2, WH[3]); c.hl(2, 61, 26, WH[0])
    c.rect(3, 4, 58, 21, CD[0])
    c.rect(3, 4, 58, 4, Y[0])
    text3(c, 5, 5, 'TOP', WH[3])
    c.rect(48, 5, 2, 2, Y[2]); c.rect(51, 4, 2, 3, Y[2]); c.rect(54, 3 + 1, 2, 3, Y[2])
    lens = [[46, 38, 30, 22], [46, 36, 31, 20], [46, 39, 28, 23]][frame]
    cols = [Y[2], P.HP_GREEN[1], P.EXP_BLUE[1], P.CLOTH_PINK[2]]
    for k in range(4):
        y = 10 + k * 4
        text3(c, 5, y - 1, str(k + 1), WH[2]) if False else None
        c.px(5, y, WH[3] if k == 0 else WH[1]); c.px(5, y + 1, WH[3] if k == 0 else WH[1])
        for x in range(8, 8 + lens[k] + 4):
            c.px(x, y, cols[k]); c.px(x, y + 1, cols[k] if x % 4 else WH[1])
        c.px(8 + lens[k] + 4, y, WH[3])
    if frame == 1:
        c.px(59, 10, WH[3])
    c.hl(2, 62, 28, SH)
    return c


def mascot_pedestal(frame):
    """3x2 round white plinth with a gold ring and a spotlight pool; the NPC
    (Proxy) stands on the middle column of the lower row."""
    c = Cv(48, 32)
    pool = [WH[3], WH[3]]
    c.ellipse(24, 22, 22, 9.5, P.CLOTH_YELLOW[2] if frame else WH[3])
    c.ellipse(24, 22, 20, 8.5, WH[3])
    c.ellipse_ring(24, 22, 22, 9.5, Y[1])
    # plinth
    c.ellipse(24, 26, 12, 4.5, WH[1])
    c.rect(12, 18, 25, 8, WH[1])
    c.ellipse(24, 18, 12, 4.5, WH[2])
    c.ellipse(24, 17.5, 10, 3.2, WH[3])
    c.ellipse_ring(24, 18, 12, 4.5, O)
    c.ellipse_ring(24, 18, 11, 3.5, Y[1])
    c.hl(13, 35, 24, Y[1]); c.hl(13, 35, 25, Y[0])
    c.ellipse_ring(24, 26, 12, 4.5, O) if False else None
    for x in range(13, 36):
        if c.get(x, 30)[3] == 0 and c.get(x, 29)[3]:
            c.px(x, 30, O)
    for y in range(18, 27):
        c.px(12, y, O); c.px(36, y, O)
    c.hl(16, 32, 30, O)
    # light motes
    for (x, y) in ((6, 18), (42, 20), (9, 27), (39, 27)) if frame else ((8, 20), (40, 18), (7, 25), (41, 26)):
        c.px(x, y, Y[2])
    _ = pool
    return c


def whiteboard_chart():
    c = F.whiteboard()
    c.rect(3, 7, 26, 13, WH[3])
    # axes + rising chart
    c.vl(6, 8, 18, OS); c.hl(6, 26, 18, OS)
    pts = [(7, 17), (10, 16), (13, 16), (16, 14), (19, 12), (22, 10), (25, 8)]
    for (a, b) in zip(pts, pts[1:]):
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
        for i in range(n + 1):
            c.px(a[0] + (b[0] - a[0]) * i // n, a[1] + (b[1] - a[1]) * i // n, P.CLOTH_GREEN[1])
    c.px(26, 8, P.CLOTH_GREEN[1]); c.px(25, 7, P.CLOTH_GREEN[1]); c.px(24, 8, P.CLOTH_GREEN[1])
    for x in (9, 13, 17, 21):
        h = (x - 5) // 3
        c.rect(x, 18 - h, 2, h, P.CLOTH_BLUE[2])
    return c


def poster_frame():
    """1x2 plain gold poster frame (content supplies the text)."""
    c = Cv(T, 32)
    c.rect(2, 4, 12, 20, P.WALL_CREAM[3]); c.frame(1, 3, 14, 22, O)
    c.frame(2, 4, 12, 20, Y[1])
    c.hl(3, 12, 5, WH[3])
    c.hl(4, 11, 8, OS) if False else None
    c.hl(2, 15, 25, SH)
    return c


def elevator(stage):
    """2x2 wall-face lift doors: stage 0 closed, 1 half, 2 open."""
    c = Cv(32, 32)
    c.rect(2, 3, 28, 29, Y[1]); c.frame(2, 3, 28, 29, O)
    c.hl(3, 28, 4, Y[2]); c.vl(3, 4, 31, Y[2])
    c.rect(5, 7, 22, 25, CD[1])
    c.rect(12, 1, 8, 2, CD[0]); c.frame(11, 0, 10, 4, O)
    c.px(14, 1, Y[2]); c.px(15, 1, Y[2]); c.px(17, 2, P.HP_GREEN[1])
    gap = [0, 5, 10][stage]
    for side in (0, 1):
        x0 = 5 if side == 0 else 16 + gap
        wdt = 11 - gap
        if wdt <= 0:
            continue
        c.rect(x0, 7, wdt, 25, M[2])
        c.vl(x0, 7, 31, M[3])
        c.vl(x0 + wdt - 1, 7, 31, M[1])
        c.hl(x0, x0 + wdt - 1, 7, M[3])
    c.vl(16, 7, 31, O) if stage == 0 else None
    if stage:
        c.rect(5 + 11 - gap, 7, 2 * gap, 25, CD[0])
        c.hl(5 + 11 - gap, 4 + 11 + gap, 31, CD[1])
    return c


def turnstile(open_):
    c = Cv(T, T)
    c.rect(2, 4, 4, 10, M[2]); c.frame(2, 4, 4, 10, O)
    c.rect(10, 4, 4, 10, M[2]); c.frame(10, 4, 4, 10, O)
    c.hl(3, 4, 5, M[3]); c.hl(11, 12, 5, M[3])
    c.px(3, 7, P.HP_GREEN[1] if open_ else P.HP_RED[1])
    c.px(12, 7, P.HP_GREEN[1] if open_ else P.HP_RED[1])
    if not open_:
        c.hl(6, 9, 9, M[3]); c.hl(6, 9, 10, M[1]); c.px(6, 9, O); c.px(9, 10, O)
    for x in range(3, 15):
        c.px(x, 14, SH)
    return c


# ================================================================ station / carriage
def departure_board(frame):
    """3x1 wall-face (upper wall row) departure board, rows flip."""
    c = Cv(48, 16)
    c.rect(1, 1, 46, 14, CD[0]); c.frame(1, 1, 46, 14, O)
    lines = [('SOMA', '9:41'), ('MENLO', '9:58')] if frame == 0 else [('MENLO', '9:58'), ('P.ALTO', '10:12')]
    for k, (a, b) in enumerate(lines):
        y = 3 + k * 6
        text3(c, 3, y, a, Y[2])
        text3(c, 46 - 2 - w3(b), y, b, P.HP_GREEN[1] if k == 0 else WH[2])
    c.hl(2, 46, 15, SH)
    return c


def carriage_door():
    """1x2 wall-face sliding doors with windows (carriage)."""
    c = Cv(T, 32)
    c.rect(1, 4, 14, 28, M[2]); c.frame(1, 4, 14, 28, O)
    c.vl(8, 5, 31, O)
    for x0 in (3, 10):
        c.rect(x0, 8, 4, 8, P.GLASS[2]); c.frame(x0 - 1, 7, 6, 10, OS)
        c.px(x0, 9, P.GLASS[3])
    c.hl(2, 14, 5, M[3])
    c.hl(2, 14, 21, Y[2])
    c.px(6, 24, Y[2]); c.px(9, 24, Y[2])
    return c


def train_seat(facing):
    """1x1 upholstered double-seat seen from above. facing 's' (back at top)
    or 'n' (back at bottom)."""
    c = Cv(T, T)
    B = P.CLOTH_BLUE
    c.rect(1, 2, 14, 12, B[1])
    c.frame(1, 2, 14, 12, O, round_=True)
    if facing == 's':
        c.rect(2, 3, 12, 4, B[0]); c.hl(2, 13, 3, B[2])
        c.hl(2, 13, 7, OS)
        c.vl(8, 8, 12, B[0])
        c.hl(2, 13, 8, B[2])
    else:
        c.rect(2, 9, 12, 4, B[0]); c.hl(2, 13, 9, B[2])
        c.hl(2, 13, 8, OS)
        c.vl(8, 3, 7, B[0])
        c.hl(2, 13, 3, B[2])
    c.px(1, 6, M[2]); c.px(14, 6, M[2])
    c.hl(2, 15, 14, SH)
    return c


# ================================================================ register
def _wall_theme(sh, name, fn, rim_ramp, frames_fn=None, ms=500):
    face = Cv(T, 2 * T)
    fn(face)
    fl, fr = S.corner_shade(face, 'l'), S.corner_shade(face, 'r')
    extra = None
    if frames_fn is not None:
        f2 = Cv(T, 2 * T)
        frames_fn(f2)
        extra = f2

    def t(nm, img, part, solid=True, fimg=None):
        frames = [fimg.crop(0, 0 if part == 'u' else T, T, T)] if fimg is not None else None
        return sh.tile(nm, img, frames=frames, ms=ms, solid=solid)
    ids = {
        'u': t(f'wall_{name}_u', face.crop(0, 0, T, T), 'u', fimg=extra),
        'l': t(f'wall_{name}_l', face.crop(0, T, T, T), 'l'),
        'u_left': t(f'wall_{name}_u_left', fl.crop(0, 0, T, T), 'u',
                    fimg=S.corner_shade(extra, 'l') if extra else None),
        'l_left': t(f'wall_{name}_l_left', fl.crop(0, T, T, T), 'l'),
        'u_right': t(f'wall_{name}_u_right', fr.crop(0, 0, T, T), 'u',
                     fimg=S.corner_shade(extra, 'r') if extra else None),
        'l_right': t(f'wall_{name}_l_right', fr.crop(0, T, T, T), 'l'),
    }
    rims = S.rim_set(rim_ramp)
    for k in ('l', 'r', 'b', 'bl', 'br', 'tl', 'tr'):
        ids['rim_' + k] = sh.tile(f'rim_{name}_{k}', rims[k], solid=True)
    ids['void'] = sh.names['void']
    ids['rim_door_gap'] = sh.names['rim_door_gap']
    sh.walls[name] = ids


def _floor(sh, name, a, b=None):
    sh.tile(f'floor_{name}', a)
    if b is not None:
        sh.tile(f'floor_{name}_alt', b)
    sh.tile(f'floor_{name}_shadow', S.floor_shadow(a))
    if b is not None:
        sh.tile(f'floor_{name}_alt_shadow', S.floor_shadow(b))


def _dais_fix(c):
    """The generated carpet carried a round laurel emblem that read like a
    known ball logo: repaint the carpet field plain with a chalk chevron."""
    from collections import Counter
    xs = range(14, 34)
    ys = range(4, 20)
    blues = Counter(c.get(x, y) for x in xs for y in ys
                    if c.get(x, y)[3] and c.get(x, y)[2] > c.get(x, y)[0] + 30)
    if not blues:
        return c
    field = blues.most_common(1)[0][0]
    for y in ys:
        for x in xs:
            p = c.get(x, y)
            if p[3] and (p[2] > p[0] + 10 or sum(p[:3]) > 450 or sum(p[:3]) < 200) \
                    and not (p[0] > 150 and p[1] > 120 and p[2] < 100):
                c.px(x, y, field, force=True)
    cx = 24
    for k in range(4):
        c.px(cx - 3 + k, 9 + k, WH[2]); c.px(cx + 2 - k, 9 + k, WH[2])
        c.px(cx - 3 + k, 13 + k, WH[2]); c.px(cx + 2 - k, 13 + k, WH[2])
    return c


def _recolour(c, test, ramp):
    return F._recolour_hue(c, test, ramp)


def build(sh, st, g):
    sh.new_row()
    # ---- wall themes ------------------------------------------------------
    for name, (fn, rim) in THEMES2.items():
        if name == 'carriage':
            _wall_theme(sh, name, fn, rim, frames_fn=carriage_wall(1), ms=[350, 350])
        else:
            _wall_theme(sh, name, fn, rim)
        sh.new_row()
    # ---- floors -------------------------------------------------------------
    _floor(sh, 'gym', floor_gym(), floor_gym(True))
    _floor(sh, 'gym_gradient', floor_slate(), floor_slate(True))
    _floor(sh, 'gym_bigram', floor_baize(), floor_baize(True))
    sh.new_row()
    _floor(sh, 'campus', floor_campus())
    for k in ('h', 'v', 'x'):
        sh.tile(f'floor_campus_gold_{k}', floor_campus(k))
    _floor(sh, 'station', floor_terrazzo(), floor_terrazzo(True))
    _floor(sh, 'carriage', floor_carriage())
    sh.tile('floor_carriage_aisle', floor_carriage(True))
    sh.new_row()
    _floor(sh, 'clubhouse', floor_herringbone(), floor_herringbone(True))
    for d in 'nesw':
        sh.tile(f'inlay_arrow_{d}', arrow(d))
    sh.tile('inlay_plus', emblem_op('+'))
    sh.tile('inlay_times', emblem_op('x'))
    sh.new_row()
    for ch in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
        sh.tile(f'letter_{ch}', letter_plate(ch))
    sh.tile('letter_dot', letter_plate('.'))
    sh.new_row()

    # ---- gym props ----------------------------------------------------------
    for theme, ramp in (('gym', P.CLOTH_RED), ('gym_gradient', P.CLOTH_BLUE), ('gym_bigram', GR)):
        ids = {}
        for part in ('l', 'm', 'r', 's'):
            ids[part] = None
        sfx = '' if theme == 'gym' else theme[4:]
        nm = 'seating' + ('_' + sfx if sfx else '')
        for part in ('l', 'm', 'r', 's'):
            st(f'{nm}_{part}', seating(ramp, part), ['B', 'B'], place='wall',
               note='Tiered spectator seating; run l, m.., r along the back wall (or s alone).')
        st('banner_' + theme, banner(theme), ['b', 'b'], place='wall_face',
           note='Hanging gym banner over both wall-face rows.')
    sh.new_row()
    st('chalkboard', chalkboard(), ['bbb', 'bbb'], place='wall_face',
       note='Chalk computation graph (a*b + c -> 0); wall face, both rows.')
    st('scoreboard', scoreboard(0), ['bb', 'bb'], place='wall_face', frames=[scoreboard(1)],
       ms=[700, 500], note='Arena scoreboard; colon and lamps blink.')
    st('statue_plaque', plaque(), ['B'], place='floor',
       note='Brass plaque on a stone stand in front of a statue (put a sign object here).')
    st('dice_statue', dice_statue(), ['O', 'B'], place='floor',
       note='Bigram Gym: ivory die on a plinth; top in over.')
    rp = {}
    for conn, nm in (('', 'post'), ('e', 'l'), ('ew', 'm'), ('w', 'r')):
        rp[nm] = sh.tile(f'rope_{nm}', rope(conn), solid=True)
    sh.autotiles['rope_barrier'] = rp
    if F.have('int_gym_dais'):
        st('gym_dais', _dais_fix(g('int_gym_dais', 3, 2, w=46, h=30)), ['bbb', 'BbB'], place='floor',
           note="Leader's dais; the leader stands on the middle of the top row.")
    gp = F.sheet_boxes('int_props_gym', ['statue', 'dice', 'trophy', 'rope'])
    if 'statue' in gp:
        stat = g('int_props_gym', 1, 2, w=14, h=29, box=gp['statue'])
        if stat is not None:
            warm = lambda p: p[0] > p[2] + 12  # noqa: E731
            stat = _recolour(stat, warm, [ST[0], ST[1], ST[2], ST[3]])
        st('gym_statue', stat, ['O', 'B'],
           place='floor', note='Entrance statue; top in over. Pair with statue_plaque.')
    if 'trophy' in gp:
        st('trophy', g('int_props_gym', 1, 1, w=12, h=14, box=gp['trophy']), ['B'], place='floor')
    sh.new_row()

    # ---- campus ---------------------------------------------------------------
    kinds = ((WH[1], WH[2], WH[2], WH[3]), (WH[1], WH[2], WH[3]), GOLD)
    ids = {}
    for part in ('l', 'm', 'r', 's'):
        c = F.counter_piece('heal', *kinds, part=part)
        ids[part + '_top'] = sh.tile(f'counter_campus_{part}_top', c.crop(0, 0, T, T))
        ids[part] = sh.tile(f'counter_campus_{part}', c.crop(0, T, T, T), solid=True, counter=True)
    sh.autotiles['counter_campus'] = ids
    st('leaderboard_wall', leaderboard_wall(0), ['bbbb', 'bbbb'], place='wall_face',
       frames=[leaderboard_wall(1), leaderboard_wall(2)], ms=[900, 600, 700],
       note='Big leaderboard screen on the wall face; bars shuffle.')
    st('mascot_pedestal', mascot_pedestal(0), ['bbb', 'BbB'], place='floor',
       frames=[mascot_pedestal(1)], ms=[600, 600],
       note='Spotlit plinth; the mascot NPC (Proxy) stands on the middle of the lower row.')
    sh.new_row()
    st('whiteboard_chart', whiteboard_chart(), ['bb', 'bb'], place='wall_face',
       note='Whiteboard with a rising line + bar chart.')
    st('poster_frame', poster_frame(), ['b', 'b'], place='wall_face',
       note='Plain gold-framed poster; text comes from content (sign object).')
    for k, nm in enumerate(('elevator_closed', 'elevator_half', 'elevator_open')):
        st(nm, elevator(k), ['bb', 'bb'], place='wall_face',
           note='Lift doors on the wall face (rows 0-1); swap closed/half/open by script; '
                'put the warp on the floor cell in front.')
    sh.tile('turnstile_closed', turnstile(False), solid=True)
    sh.tile('turnstile_open', turnstile(True))
    if F.have('int_server_glass'):
        sv = g('int_server_glass', 2, 2, w=31)
        st('server_glass', sv, ['BB', 'BB'], place='floor', ms=[500, 300],
           frames=[F.glow(sv, [], swap={P.HP_GREEN[1]: P.GRASS[0], P.GRASS[3]: P.GRASS[1],
                                       P.EXP_BLUE[1]: P.CLOTH_BLUE[0], P.GLASS[1]: P.GLASS[2]})],
           note='Server racks behind glass; 2x2 module, tile side by side; LEDs blink.')
    if F.have('int_meeting_pod'):
        st('meeting_pod', g('int_meeting_pod', 3, 2, w=46), ['OOO', 'BBB'], place='floor',
           note='Glass meeting pod; top row in over.')
    if F.have('int_snack_wall'):
        st('snack_wall', g('int_snack_wall', 2, 2, w=31), ['BB', 'BB'], place='wall')
    sh.new_row()
    cp = F.sheet_boxes('int_props_campus', ['beanbag_blue', 'beanbag_gold', 'leather_chair',
                                            'espresso', 'table', 'fig'])
    sizes = {'beanbag_blue': (14, 11), 'beanbag_gold': (14, 11), 'leather_chair': (14, 14)}
    for nm in ('beanbag_blue', 'beanbag_gold', 'leather_chair'):
        if nm in cp:
            w, h = sizes[nm]
            st(nm, g('int_props_campus', 1, 1, w=w, h=h, box=cp[nm]), ['B'], place='floor')
    if 'espresso' in cp:
        st('espresso_machine', g('int_props_campus', 1, 2, w=14, h=28, box=cp['espresso']),
           ['B', 'B'], place='wall', note='Clubhouse espresso machine on a cabinet.')
    if 'table' in cp:
        st('term_sheet_table', g('int_props_campus', 2, 1, w=30, h=14, box=cp['table']),
           ['BB'], place='floor', note='Low walnut table with the term sheet and a pen.')
    if 'fig' in cp:
        st('plant_fig', g('int_props_campus', 1, 2, w=13, h=29, box=cp['fig']), ['O', 'B'],
           place='floor', note='Tall fiddle-leaf fig; leaves in over.')
    sh.new_row()

    # ---- station + carriage ------------------------------------------------------
    st('departure_board', departure_board(0), ['bbb'], place='wall_face',
       frames=[departure_board(1)], ms=[1400, 1400],
       note='Departure board on wall row 0; rows flip (2 frames).')
    if F.have('int_bench'):
        b = g('int_bench', 2, 1, w=30, h=15)
        teal = lambda p: p[1] > p[0] + 30 and p[2] > p[0] + 20  # noqa: E731
        st('bench_row', _recolour(b, teal, [P.CLOTH_RED[0], P.CLOTH_RED[1], P.CLOTH_RED[1], P.CLOTH_RED[2]]),
           ['BB'], place='floor', note='Ticket-hall bench (red seat); set several in rows.')
    if F.have('int_terminal'):
        tm = g('int_terminal', 1, 2, w=14)
        grey = lambda p: abs(p[0] - p[1]) < 20 and abs(p[1] - p[2]) < 25 and 120 < p[0] < 235  # noqa: E731
        tk = _recolour(tm, grey, [P.CLOTH_RED[0], P.CLOTH_RED[1], P.CLOTH_RED[2], WH[3]])
        st('ticket_kiosk', tk, ['O', 'B'], place='floor', ms=[650, 450],
           frames=[F.glow(tk, [TE, P.GLASS, P.WATER, P.SKY], box=(0, 0, 16, 18))],
           note='Free-standing ticket kiosk; screen glows.')
    st('carriage_door', carriage_door(), ['B', 'B'], place='wall_face',
       note='Carriage sliding doors over the window wall (wall face).')
    sh.tile('train_seat_s', train_seat('s'), solid=True)
    sh.tile('train_seat_n', train_seat('n'), solid=True)
    sh.new_row()
