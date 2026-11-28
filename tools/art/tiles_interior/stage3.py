"""Stage 3 interior art: university library (TRAIN / DEV / TEST wings), the
Embedding Hall (Gym 3), the Stream Tower (Gym 4), SFO terminal and cabin.

build(sh, st, g) is called at the very end of build.build(), after Stage 2,
so no existing tile id moves.
"""
import math

from cv import T, Cv, O, OS, SH, P
import structure as S
import furniture as F
import stage2 as S2
from stage2 import FONT, glyph5, text3, w3

W = P.WOOD
WH = P.WHITE
ST = P.STONE
Y = P.CLOTH_YELLOW
GOLD = (Y[0], Y[1], Y[2])
GR = P.CLOTH_GREEN
TE = P.ROOF_TEAL
M = P.METAL
CD = P.CLOTH_DARK
WA = P.WATER
WC = P.WALL_CREAM
IND = P.UI_FRAME          # deep indigo .. starlight blue
VI = P.CLOTH_VIOLET
GL = P.GLASS
SKY = P.SKY
BOOKS = (P.CLOTH_RED, P.CLOTH_BLUE, P.CLOTH_GREEN, P.CLOTH_YELLOW, P.CLOTH_VIOLET, P.CLOTH_ORANGE)


def text5(c, x, y, s, col, hi=None):
    for ch in s:
        glyph5(c, x, y, ch, col, hi)
        x += len(FONT.F5[ch][0]) + 1
    return x


def w5(s):
    return sum(len(FONT.F5[ch][0]) + 1 for ch in s) - 1


def h(x, y, seed=0):
    v = (x * 374761393 + y * 668265263 + seed * 97) & 0xFFFFFFFF
    v = (v ^ (v >> 13)) * 1274126177 & 0xFFFFFFFF
    return v ^ (v >> 16)


# ================================================================ walls
def library_wall(c):
    """Cream plaster over dark-oak panelling, green leather band, brass."""
    S2._cap(c, W)
    c.rect(0, 4, 16, 14, WC[2])
    c.hl(0, 15, 4, WC[1])
    c.vl(0, 4, 17, W[1]); c.vl(1, 4, 17, W[2]); c.vl(15, 4, 17, W[0])
    c.px(6, 8, WC[3]); c.px(7, 8, WC[3]); c.px(11, 13, WC[1])
    c.hl(2, 14, 17, WC[1])
    S2._band(c, 18, GR)
    c.px(4, 20, Y[2]); c.px(12, 20, Y[2])
    S._wainscot(c, 23, 27, [W[0], W[0], W[1], W[2]])
    S2._base(c, W)


def embedding_wall(c):
    """Gym 3 accent of the gym design: deep indigo with starlight, gold band."""
    S2.gym_wall((IND[0], IND[1], IND[2]), (CD[1], CD[2], IND[2]), GOLD, (CD[0], CD[1], CD[2]))(c)
    for (x, y, col) in ((4, 6, WH[3]), (11, 9, IND[3]), (7, 13, Y[2]), (13, 5, IND[3]), (3, 15, WH[1])):
        c.px(x, y, col)


def norm_wall(c):
    """Gym 4 accent: white panels, aqua glass strip, chrome band."""
    S2.gym_wall((WH[1], WH[2], WH[3]), (WH[2], WH[3], TE[3]), (TE[0], TE[1], TE[3]), (TE[0], TE[1], TE[2]))(c)
    for y in range(6, 15):
        c.px(8, y, TE[3] if y % 3 else WH[3])


def terminal_wall(frame):
    """Airport glass wall: tall panes looking out on the apron; a plane
    taxis past (2 frames, also on u_left / u_right)."""
    def fn(c):
        S2._cap(c, WH)
        for y in range(4, 22):
            for x in range(16):
                col = SKY[1] if y < 12 else SKY[2]
                if y >= 17:
                    col = P.ROCK[1] if y > 18 else P.GRASS[1]
                c.px(x, y, col)
        # far tail fin / fuselage moving 6px between frames
        ox = 2 if frame == 0 else 8
        for x in range(16):
            xx = x - ox
            if 0 <= xx < 12:
                c.px(x, 15, WH[3]); c.px(x, 16, WH[2])
                if xx in (2, 7):
                    c.px(x, 15, GL[1])
            if 0 <= xx < 3:
                c.px(x, 13 + (xx == 2), P.CLOTH_BLUE[1]); c.px(x, 14, WH[3])
        c.px(13 - frame * 4, 7, WH[3]); c.px(14 - frame * 4, 7, WH[3])
        c.vl(0, 4, 21, M[2]); c.vl(15, 4, 21, M[1]); c.vl(8, 4, 21, M[2])
        c.hl(0, 15, 11, M[2])
        c.hl(0, 15, 4, M[1])
        c.hl(0, 15, 22, OS); c.hl(0, 15, 23, M[3]); c.hl(0, 15, 24, M[2])
        c.rect(0, 25, 16, 3, WH[2]); c.hl(0, 15, 25, WH[3])
        S2._base(c, [M[0], M[1]])
    return fn


def cabin_wall(frame):
    """Aircraft cabin side wall with an oval window; clouds drift (2 frames)."""
    def fn(c):
        S2._cap(c, WH)
        c.rect(0, 4, 16, 24, WH[2])
        c.hl(0, 15, 4, WH[3])
        c.rect(0, 4, 16, 3, WH[1])                 # overhead bin lip
        c.hl(0, 15, 7, OS)
        c.ellipse(8, 14, 4.5, 5.5, M[2])
        c.ellipse(8, 14, 3.5, 4.5, SKY[1])
        off = 0 if frame == 0 else 3
        for (x, y) in ((6, 12), (7, 12), (8, 11), (9, 12), (10, 13), (5, 16), (6, 16), (7, 15), (8, 16)):
            xx = x - off if x - off >= 5 else x - off + 6
            if c.get(xx, y) == SKY[1]:
                c.px(xx, y, WH[3])
        c.ellipse_ring(8, 14, 4.5, 5.5, OS)
        c.hl(0, 15, 21, P.CLOTH_BLUE[1]); c.hl(0, 15, 22, P.CLOTH_BLUE[0])
        c.rect(0, 23, 16, 5, WH[1])
        S2._base(c, [M[0], M[1]])
    return fn


THEMES3 = {
    'library': (library_wall, W),
    'gym_embedding': (embedding_wall, (CD[0], CD[1], IND[1], IND[2])),
    'gym_norm': (norm_wall, (TE[0], TE[1], WH[1], WH[2])),
}


# ================================================================ floors
def floor_library(alt=False):
    """Dark oak parquet in 8px squares, alternating grain."""
    c = Cv(T, T)
    for y in range(T):
        for x in range(T):
            q = ((x // 8) + (y // 8)) % 2
            u = (y if q else x) % 8
            v = (x if q else y) % 8
            col = W[2]
            if u == 3 or u == 7:
                col = W[1]                      # plank seams inside the square
            if v == 7 and u not in (3, 7):
                col = W[1] if (x + y) % 2 else W[2]
            c.px(x, y, col)
    if alt:
        c.px(3, 10, W[3]); c.px(12, 1, W[3])
    return c


def floor_starfield(alt=False):
    """Deep indigo floor with faint star points (seamless, period 16)."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, IND[0])
    pts = [(2, 3, IND[2]), (11, 1, IND[1]), (7, 7, WH[0]), (14, 10, IND[2]), (4, 12, IND[1]),
           (9, 14, IND[2])]
    if alt:
        pts = [(5, 2, IND[1]), (13, 5, WH[0]), (1, 9, IND[2]), (10, 11, IND[1]), (6, 15, IND[2]),
               (15, 14, Y[0])]
    for x, y, col in pts:
        c.px(x, y, col)
    return c


def floor_norm(alt=False):
    """White tiles with aqua grout (Stream Tower)."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, WH[2])
    c.hl(0, 15, 15, TE[3]); c.vl(15, 0, 15, TE[3])
    c.hl(0, 14, 0, WH[3]); c.vl(0, 0, 14, WH[3])
    c.px(4, 11, WH[1]) if alt else None
    c.px(11, 4, WH[3]); c.px(12, 4, WH[3])
    return c


def floor_terminal(alt=False):
    """Grey-blue terrazzo slabs with chips."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, ST[3])
    chips = [(3, 4, ST[2]), (11, 2, IND[3]), (7, 10, ST[1]), (13, 12, ST[2]), (2, 13, WH[3]), (9, 6, IND[3])]
    if alt:
        chips = [(x ^ 5, y ^ 3, col) for x, y, col in chips]
    for x, y, col in chips:
        c.px(x % 15, y % 15, col)
    c.hl(0, 15, 15, ST[2]); c.vl(15, 0, 15, ST[2])
    c.hl(0, 14, 0, ST[4]); c.vl(0, 0, 14, ST[4])
    return c


def floor_terminal_carpet(alt=False):
    """Gate-area carpet: navy with a small blue/teal geometric repeat."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, P.CLOTH_BLUE[0])
    for y in range(T):
        for x in range(T):
            if (x + y) % 8 == 0 or (x - y) % 8 == 0:
                c.px(x, y, P.CLOTH_BLUE[1])
    c.px(4, 4, TE[2]); c.px(12, 12, TE[2])
    if alt:
        c.px(12, 4, Y[1]); c.px(4, 12, Y[1])
    return c


def floor_cabin(aisle=None):
    c = Cv(T, T)
    c.rect(0, 0, T, T, P.CLOTH_DARK[2])
    for y in range(0, T, 4):
        for x in range(T):
            if (x + y) % 4 == 0:
                c.px(x, y, P.CLOTH_DARK[1])
    if aisle == 'v':
        c.rect(3, 0, 10, T, P.CLOTH_BLUE[1])
        c.vl(3, 0, 15, OS); c.vl(12, 0, 15, OS)
        for y in range(0, T, 4):
            c.px(7, y, P.CLOTH_BLUE[2]); c.px(8, y + 2, P.CLOTH_BLUE[0])
        c.vl(4, 0, 15, Y[1]); c.vl(11, 0, 15, Y[1])
    elif aisle == 'h':
        c.rect(0, 3, T, 10, P.CLOTH_BLUE[1])
        c.hl(0, 15, 3, OS); c.hl(0, 15, 12, OS)
        for x in range(0, T, 4):
            c.px(x, 7, P.CLOTH_BLUE[2]); c.px(x + 2, 8, P.CLOTH_BLUE[0])
        c.hl(0, 15, 4, Y[1]); c.hl(0, 15, 11, Y[1])
    return c


# ================================================================ library
def shelf(width, empty=False, seed=0):
    """Free-standing library stack, width tiles wide, 2 tall (top row over).
    Three shelves of book spines; empty=True: bare shelves with dust marks
    and a single toppled book (the TEST wing after the theft)."""
    c = Cv(width * T, 32)
    wd = width * T
    # carcass
    c.rect(0, 1, wd, 30, W[1])
    c.rect(0, 1, wd, 3, W[2]); c.hl(0, wd - 1, 1, W[3])        # top board seen from above
    c.hl(0, wd - 1, 4, W[0])
    for x0 in (0, wd - 3):
        c.rect(x0, 4, 3, 27, W[1]); c.vl(x0 + 1, 4, 30, W[2])
    c.vl(2, 5, 29, W[0])
    shelves = [(6, 12), (15, 21), (24, 28)]
    for (y0, y1) in shelves:
        c.rect(3, y0, wd - 6, y1 - y0 + 1, W[0])                 # dark back panel
        c.hl(3, wd - 4, y1 + 1, W[3]); c.hl(3, wd - 4, y1 + 2, W[1])
    if not empty:
        for si, (y0, y1) in enumerate(shelves):
            x = 3
            k = seed * 7 + si * 3
            while x < wd - 4:
                bw = 2 + (h(x, si, seed) % 2)
                if x + bw > wd - 4:
                    bw = wd - 4 - x
                tall = (y1 - y0 + 1) - (h(x, si + 9, seed) % 3)
                ramp = BOOKS[(h(x, si, seed + 5) + k) % len(BOOKS)]
                top = y1 - tall + 1
                c.rect(x, top, bw, tall, ramp[1])
                c.vl(x, top, y1, ramp[2])
                if bw > 2:
                    c.vl(x + bw - 1, top, y1, ramp[0])
                c.px(x + (bw > 2), top + 2, Y[2] if h(x, si, 3) % 3 == 0 else ramp[2])
                x += bw
                if h(x, si, seed + 1) % 9 == 0 and x < wd - 7:     # a gap
                    x += 2
            # a leaning book now and then
    else:
        for si, (y0, y1) in enumerate(shelves):
            for x in range(4, wd - 4):
                if h(x, si, 11) % 5 == 0:
                    c.px(x, y1, W[1])            # dust outlines where books stood
            if si == 1:
                bx = 6 + (seed * 5) % max(1, wd - 16)
                c.rect(bx, y1 - 1, 7, 2, P.CLOTH_RED[1]); c.hl(bx, bx + 6, y1 - 1, P.CLOTH_RED[2])
                c.px(bx + 6, y1, P.CLOTH_RED[0])
            if si == 0 and wd > 16:
                c.rect(wd - 10, y1 - 2, 3, 3, WH[2]); c.px(wd - 9, y1 - 2, WH[3])   # a lone card
    c.frame(0, 0, wd, 31, O)
    c.hl(1, wd - 1, 31, SH)
    return c


def plaque_wing(label):
    """2x1 readable brass wing plate for the wall face (row 0 or 1)."""
    c = Cv(32, T)
    c.rect(1, 2, 30, 12, Y[1]); c.frame(1, 2, 30, 12, O, round_=True)
    c.hl(2, 29, 3, Y[2]); c.hl(2, 29, 12, Y[0]); c.vl(2, 3, 12, Y[2]); c.vl(29, 3, 12, Y[0])
    c.px(3, 4, W[1]); c.px(28, 4, W[1]); c.px(3, 11, W[1]); c.px(28, 11, W[1])
    text5(c, 16 - w5(label) // 2, 5, label, CD[0], Y[2])
    c.hl(2, 31, 14, SH)
    return c


def grand_stair():
    """4x3 grand staircase rising into the back wall: red carpet with brass
    rods up the middle, carved balustrades either side (ground layer over the
    two wall rows and the first floor row)."""
    c = Cv(64, 48, O)
    R = P.CLOTH_RED
    for i in range(11):
        y = 44 - i * 4
        near = i < 4
        hi, tr, ri = ((W[4], W[3], W[2]) if near else (W[3], W[2], W[1]) if i < 8 else (W[2], W[1], W[0]))
        c.hl(8, 55, y, hi); c.hl(8, 55, y + 1, tr); c.hl(8, 55, y + 2, ri); c.hl(8, 55, y + 3, O)
        # carpet runner
        c.hl(18, 45, y, R[2] if near else R[1]); c.hl(18, 45, y + 1, R[1]); c.hl(18, 45, y + 2, R[0])
        c.hl(18, 45, y + 3, Y[1] if i % 2 == 0 else R[0])
    c.rect(8, 0, 48, 4, O)
    c.rect(18, 0, 28, 4, P.CLOTH_RED[0])
    for x0, flip in ((0, False), (56, True)):
        c.rect(x0, 0, 8, 48, W[1])
        c.vl(x0 + (5 if flip else 2), 0, 47, W[3])
        for y in range(3, 46, 4):
            c.rect(x0 + 2, y, 4, 2, W[2]); c.px(x0 + 3, y, W[4])
        c.vl(x0, 0, 47, O); c.vl(x0 + 7, 0, 47, O)
        c.rect(x0, 38, 8, 10, W[2]); c.frame(x0, 38, 8, 10, O)            # newel post
        c.hl(x0 + 1, x0 + 6, 39, W[4]); c.rect(x0 + 2, 34, 4, 4, Y[1]); c.frame(x0 + 2, 34, 4, 4, O)
        c.px(x0 + 3, 35, Y[2])
    return c


def runner(part):
    """Green carpet runner with a gold border. 1 wide: h_w h h_e (along a
    row) or v_n v v_s (along a column). 2 wide: v2_l / v2_r side by side
    (and h2_t / h2_b stacked) - one runner over two cells."""
    c = Cv(T, T)
    G_ = (GR[0], GR[1], GR[2])
    vert = part.startswith('v')
    lo, hi = 2, 13
    if part in ('v2_l', 'h2_t'):
        hi = 99
    if part in ('v2_r', 'h2_b'):
        lo = -99
    for y in range(T):
        for x in range(T):
            a, b = (x, y) if vert else (y, x)
            if lo <= a <= hi:
                col = G_[1]
                if a in (lo + 1, hi - 1):
                    col = Y[1]
                elif a in (lo, hi):
                    col = OS
                elif (a + b) % 6 == 0:
                    col = G_[2]
                c.px(x, y, col)
    end = {'h_w': ('x', 0), 'h_e': ('x', 15), 'v_n': ('y', 0), 'v_s': ('y', 15)}.get(part)
    if end:
        ax, v = end
        for k in range(2, 14):
            if ax == 'x':
                c.px(v, k, OS); c.px(1 if v == 0 else 14, k, Y[1])
            else:
                c.px(k, v, OS); c.px(k, 1 if v == 0 else 14, Y[1])
        for k in range(3, 13, 2):
            c.px(v, k, Y[2]) if ax == 'x' else c.px(k, v, Y[2])
    return c


# ================================================================ embedding hall
TINTS = {
    'gold': [Y[0], Y[1], Y[2], WC[3]],
    'cyan': [TE[0], TE[1], TE[2], TE[3]],
    'rose': [P.CLOTH_PINK[0], P.CLOTH_PINK[1], P.CLOTH_PINK[2], WH[3]],
}
RING = {'gold': Y, 'cyan': (TE[1], TE[2], TE[3]), 'rose': P.CLOTH_PINK}


def tint_statue(spr, ramp):
    """Re-ramp the grey stone statue (not the plinth) by luminance."""
    out = spr.copy()
    lum = lambda p: p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11   # noqa: E731
    ys = [y for y in range(out.h) if any(out.get(x, y)[3] for x in range(out.w))]
    if not ys:
        return out
    plinth_y = ys[0] + int((ys[-1] - ys[0]) * 0.72)
    for y in range(out.h):
        for x in range(out.w):
            p = out.get(x, y)
            if not p[3] or p[:3] in (O[:3], OS[:3]) or y >= plinth_y:
                continue
            if max(p[:3]) - min(p[:3]) < 40:
                L = lum(p)
                k = 0 if L < 110 else 1 if L < 160 else 2 if L < 205 else 3
                out.px(x, y, ramp[k], force=True)
    return out


def ring_piece(colour, part, frame):
    """3x3 glowing floor ring on the starfield (cluster marker). The ring
    passes through the 8 outer cells; the centre stays plain."""
    full = Cv(48, 48)
    for ty in range(3):
        for tx in range(3):
            full.paste(floor_starfield((tx + ty) % 2 == 1), tx * 16, ty * 16)
    r = RING[colour]
    glow = r[2] if frame else r[1]
    full.ellipse_ring(24, 24, 21.5, 21.5, r[0])
    full.ellipse_ring(24, 24, 20.5, 20.5, glow)
    full.ellipse_ring(24, 24, 19.5, 19.5, r[0] if frame == 0 else r[1])
    for a in range(0, 360, 45):
        x = 24 + 20.5 * math.cos(math.radians(a + (frame * 22)))
        y = 24 + 20.5 * math.sin(math.radians(a + (frame * 22)))
        full.px(int(x), int(y), WH[3])
    names = [['nw', 'n', 'ne'], ['w', 'c', 'e'], ['sw', 's', 'se']]
    for y in range(3):
        for x in range(3):
            if names[y][x] == part:
                return full.crop(x * 16, y * 16, 16, 16)


def constellation(kind):
    """Faint star-chart line on the starfield: h, v, d1 (NW-SE), d2 (NE-SW),
    node (a bright star where lines meet)."""
    c = floor_starfield()
    L = IND[2]
    if kind == 'h':
        for x in range(T):
            c.px(x, 8, L if x % 3 else IND[3])
    elif kind == 'v':
        for y in range(T):
            c.px(8, y, L if y % 3 else IND[3])
    elif kind == 'd1':
        for k in range(T):
            c.px(k, k, L if k % 3 else IND[3])
    elif kind == 'd2':
        for k in range(T):
            c.px(15 - k, k, L if k % 3 else IND[3])
    elif kind == 'node':
        c.rect(6, 6, 4, 4, IND[2])
        c.rect(7, 7, 2, 2, WH[3])
        for (x, y) in ((8, 4), (8, 11), (4, 8), (11, 8)):
            c.px(x, y, IND[3])
    return c


def wing_door(label, open_=False):
    """2x2 wall-face double door with a label plate (TRAIN / DEV / TEST).
    open_: dark doorway with the leaves folded back."""
    c = Cv(32, 32)
    c.rect(2, 4, 28, 28, Y[1]); c.frame(2, 4, 28, 28, O)
    c.hl(3, 28, 5, Y[2]); c.vl(3, 5, 31, Y[2])
    c.rect(1, 0, 30, 6, CD[1]); c.frame(1, 0, 30, 6, O)
    text3(c, 16 - w3(label) // 2, 1, label, Y[2])
    if open_:
        c.rect(5, 7, 22, 25, CD[0])
        c.rect(5, 7, 3, 25, IND[2]); c.rect(24, 7, 3, 25, IND[2])
        c.hl(8, 23, 31, IND[1])
        for (x, y) in ((12, 12), (19, 16), (15, 22)):
            c.px(x, y, IND[3])
    else:
        for x0 in (5, 16):
            c.rect(x0, 7, 11, 25, IND[1])
            c.frame(x0 + 2, 9, 7, 9, IND[0]); c.frame(x0 + 2, 20, 7, 10, IND[0])
            c.px(x0 + 3, 10, IND[2])
        c.vl(16, 7, 31, O)
        c.px(14, 20, Y[2]); c.px(17, 20, Y[2])
    return c


def side_door(frame):
    """1x2 small plain side door left ajar: warm light spills out of the crack
    and flickers (2 frames) - the tempting shortcut."""
    c = Cv(T, 32)
    c.rect(2, 6, 12, 26, CD[1]); c.frame(2, 6, 12, 26, O)
    c.rect(3, 7, 9, 25, IND[1])
    c.frame(4, 9, 6, 8, IND[0]); c.frame(4, 19, 6, 10, IND[0])
    c.vl(12, 7, 31, Y[2] if frame == 0 else Y[1])            # light crack
    c.vl(11, 8, 31, Y[0])
    c.px(10, 20, Y[2])
    c.rect(4, 2, 8, 3, CD[0]); c.frame(4, 2, 8, 3, O)
    c.px(7, 3, P.HP_RED[1] if frame else P.CLOTH_RED[0]); c.px(8, 3, P.HP_RED[1] if frame else P.CLOTH_RED[0])
    return c


def embed_plaque():
    """Indigo stand with a gold star plate (statue label; sign object here)."""
    c = Cv(T, T)
    c.rect(4, 8, 8, 6, IND[1]); c.frame(4, 8, 8, 6, O)
    c.hl(5, 10, 9, IND[2])
    c.rect(3, 4, 10, 5, Y[1]); c.frame(3, 4, 10, 5, O)
    c.hl(4, 11, 5, Y[2])
    c.px(7, 6, CD[0]); c.px(8, 6, CD[0]); c.px(6, 6, Y[0]); c.px(9, 6, Y[0])
    c.hl(5, 13, 14, SH)
    return c


# ================================================================ stream tower
LEVELS = ('trickle', 'healthy', 'flood')


def channel(conn, level, frame):
    """Floor channel cut into the tower floor (n e s w = channel exits).
    trickle: mostly dry stone bed with a thin thread; healthy: full; flood:
    brimming with white foam at the lips. Animated along the axis."""
    c = floor_norm()
    ex = set(conn)
    horiz = ex >= {'e'} or ex >= {'w'}
    vert = 'n' in ex or 's' in ex

    def inside(x, y):
        lo, hi = 2, 13
        if lo <= x <= hi and lo <= y <= hi:
            return True
        if 'n' in ex and lo <= x <= hi and y < lo:
            return True
        if 's' in ex and lo <= x <= hi and y > hi:
            return True
        if 'w' in ex and lo <= y <= hi and x < lo:
            return True
        if 'e' in ex and lo <= y <= hi and x > hi:
            return True
        return False
    for y in range(T):
        for x in range(T):
            if not inside(x, y):
                if level == 'flood' and any(inside(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    c.px(x, y, WA[3] if (x + y + frame) % 2 else WA[2], force=True)
                continue
            lip = not all(inside(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            u = (y if (vert and not horiz) else x) + frame * 3     # flow phase
            if lip:
                col = TE[0]
            elif level == 'trickle':
                col = ST[1] if (x * 3 + y * 5) % 7 else ST[0]
                cx = 7 + (1 if (u // 5) % 2 else 0)
                across = y if not (vert and not horiz) else x
                if across in (cx, cx + 1):
                    col = WA[1] if u % 4 else WA[3]
                elif across in (cx - 1, cx + 2):
                    col = ST[0]
            else:
                col = WA[1] if level == 'healthy' else WA[2]
                if u % 6 == 0:
                    col = WA[3] if level == 'flood' else WA[2]
                elif (u + 3) % 6 == 0 and (x + y) % 2:
                    col = WA[0] if level == 'healthy' else WA[1]
                if level == 'flood' and lip is False and not all(
                        inside(x + a, y + b) for a, b in ((2, 0), (-2, 0), (0, 2), (0, -2))):
                    col = WH[3] if (u + x + y) % 3 == 0 else WA[3]
            c.px(x, y, col, force=True)
    # lip shading: top-left lit stone edge
    return c


def flood_floor(nb4, frame):
    """Shallow flood overlay on tower floor tiles (detail layer, walkable,
    puddle). nb4 = (n, e, s, w) flooded neighbours."""
    n, e, s_, w = nb4
    c = Cv(T, T)
    rag = [0, 1, 1, 0, 0, 1, 2, 1, 0, 0, 1, 1, 0, 1, 1, 0]
    for y in range(T):
        for x in range(T):
            d = 9
            if not n:
                d = min(d, y - rag[x])
            if not s_:
                d = min(d, 15 - y - rag[(x + 7) % 16])
            if not w:
                d = min(d, x - rag[y])
            if not e:
                d = min(d, 15 - x - rag[(y + 3) % 16])
            if d < 0:
                continue
            if d == 0:
                c.px(x, y, WA[1] if (x + y) % 2 else WA[2])
            elif (x + y) % 2 == 0:
                c.px(x, y, WH[3] if (x * 3 + y * 5 + frame * 4) % 13 == 0 else WA[2])
            elif (x * 7 + y + frame * 3) % 11 == 0:
                c.px(x, y, WA[3])
    return c


def init_dial(src, setting):
    """The generated machine body with a crisp code-drawn panel: a dial with
    blue / green / red zones and the needle at low, mid (healthy) or high."""
    c = src.copy()
    cx, cy, r = DIAL
    # clean front panel
    for y in range(cy - r - 1, cy + r + 2):
        for x in range(4, 28):
            if c.get(x, y)[3] and c.get(x - 1, y)[3] and c.get(x + 1, y)[3]:
                c.px(x, y, WH[2], force=True)
    c.hl(4, 27, cy + r + 2, WH[1])
    c.ellipse(cx + 0.5, cy + 0.5, r + 0.5, r + 0.5, O)
    c.ellipse(cx + 0.5, cy + 0.5, r - 0.5, r - 0.5, WH[3])
    for y in range(cy - r, cy + 1):
        for x in range(cx - r, cx + r + 1):
            d = math.hypot(x + 0.5 - (cx + 0.5), y + 0.5 - (cy + 0.5))
            if r - 2.6 <= d <= r - 0.6:
                ang = math.degrees(math.atan2(y - cy, x - cx)) % 360
                if 180 <= ang <= 360 or ang == 0:
                    zone = P.CLOTH_BLUE[1] if ang < 240 else GR[1] if ang < 300 else P.CLOTH_RED[1]
                    c.px(x, y, zone, force=True)
    ang = math.radians({'low': 210, 'mid': 270, 'high': 330}[setting])
    for k in range(0, r - 1):
        c.px(int(round(cx + 0.5 + k * math.cos(ang) - 0.5)), int(round(cy + 0.5 + k * math.sin(ang) - 0.5)),
             CD[0], force=True)
    c.px(cx, cy, O, force=True); c.px(cx + 1, cy, O, force=True)
    c.px(cx, cy + 1, O, force=True); c.px(cx + 1, cy + 1, O, force=True)
    on = {'low': P.CLOTH_BLUE[2], 'mid': P.HP_GREEN[1], 'high': P.HP_RED[1]}[setting]
    for i, (x, col) in enumerate(((6, P.CLOTH_BLUE[2]), (24, P.HP_RED[1]))):
        lit = (setting == 'low' and i == 0) or (setting == 'high' and i == 1)
        c.rect(x, cy - 2, 2, 2, col if lit else P.CLOTH_DARK[2])
        c.frame(x - 1, cy - 3, 4, 4, OS, round_=True)
    c.rect(cx - 1, cy + r + 3, 3, 1, on)
    return c


DIAL = (15, 12, 6)    # dial centre / radius on the 32x32 machine


def sleep_mat():
    """1x2 rolled-out sleeping mat with a pillow (walkable, floor)."""
    c = Cv(T, 32)
    c.rect(2, 3, 12, 27, TE[2]); c.frame(2, 3, 12, 27, O, round_=True)
    for y in range(6, 29, 3):
        c.hl(3, 12, y, TE[1])
    c.rect(4, 5, 8, 5, WH[3]); c.frame(4, 5, 8, 5, OS, round_=True); c.hl(5, 10, 8, WH[1])
    c.rect(3, 18, 10, 11, P.CLOTH_BLUE[1]); c.hl(3, 12, 18, P.CLOTH_BLUE[2])   # blanket
    c.hl(3, 13, 30, SH)
    return c


def floor_plaque(n):
    """1x1 wall-face floor number plate (aqua with a white digit)."""
    c = Cv(T, T)
    c.rect(2, 2, 12, 12, TE[1]); c.frame(2, 2, 12, 12, O, round_=True)
    c.hl(3, 12, 3, TE[2]); c.hl(3, 12, 12, TE[0])
    glyph5(c, 8 - len(FONT.F5[str(n)][0]) // 2, 5, str(n), WH[3], TE[0])
    c.hl(3, 14, 14, SH)
    return c


def tower_window(level):
    """2x2 wall-face picture window. level: low (trees and rooftops across the
    street), mid (rooftops low in the frame), high (sky and clouds only)."""
    c = Cv(32, 32)
    c.rect(1, 2, 30, 26, M[2]); c.frame(1, 2, 30, 26, O)
    for y in range(4, 26):
        for x in range(3, 29):
            c.px(x, y, SKY[1] if y < 14 else SKY[2])
    horizon = {'low': 13, 'mid': 20, 'high': 99}[level]
    for x in range(3, 29):
        hh = horizon + (h(x // 4, 1) % 4) - 1
        for y in range(max(hh, 4), 26):
            if level == 'low' and y > horizon + 5:
                col = P.TREE[2] if (x + y) % 3 else P.TREE[3]
            else:
                col = ST[2] if (x // 4) % 2 else WC[1]
                if (y - hh) % 3 == 1 and x % 4 == 1:
                    col = GL[1]
            c.px(x, y, col)
    clouds = {'low': [(8, 7)], 'mid': [(6, 8), (20, 12)], 'high': [(6, 7), (18, 11), (11, 18), (23, 21)]}[level]
    for (x, y) in clouds:
        c.hl(x, x + 5, y, WH[3]); c.hl(x + 1, x + 3, y - 1, WH[3]); c.hl(x, x + 5, y + 1, SKY[2])
    c.vl(16, 4, 25, M[1]); c.hl(3, 28, 15, M[1])
    c.px(4, 5, WH[3]); c.px(5, 5, WH[3]); c.px(4, 6, WH[3])
    c.hl(2, 29, 28, M[3]); c.hl(1, 30, 29, O)
    c.hl(2, 30, 30, SH)
    return c


def recolour_stairs(src):
    """Tower stairs: the wooden stairs re-done in white with aqua nosings."""
    mp = {W[0]: TE[0], W[1]: TE[1], W[2]: WH[1], W[3]: WH[2], W[4]: WH[3]}
    c = src.copy()
    c.recolor(0, 0, c.w, c.h, mp)
    return c


# ================================================================ SFO
def departure_board_sfo(frame):
    """5x1 wall-face departures board (wall row 0): TORONTO / SEATTLE, the
    rows flip and the status blinks (2 frames)."""
    c = Cv(80, T)
    c.rect(1, 1, 78, 14, CD[0]); c.frame(1, 1, 78, 14, O)
    rows = [('TORONTO', '10:40', 'BOARD'), ('SEATTLE', '11:05', 'SOON')] if frame == 0 else \
           [('SEATTLE', '11:05', 'SOON'), ('TORONTO', '10:40', 'BOARD')]
    for k, (dst, t, stt) in enumerate(rows):
        y = 3 + k * 6
        text3(c, 3, y, dst, Y[2])
        text3(c, 33, y, t, WH[2])
        col = P.HP_GREEN[1] if stt == 'BOARD' else WH[1]
        if stt == 'BOARD' and frame == 1:
            col = P.HP_GREEN[0]
        text3(c, 77 - w3(stt), y, stt, col)
    c.hl(2, 79, 15, SH)
    return c


def carousel_piece(part, frame):
    """3x3 baggage carousel loop (solid): steel rim, black slatted belt
    running clockwise round a raised centre plate, suitcases riding it."""
    full = Cv(48, 48)
    full.rect(1, 1, 46, 46, M[1]); full.frame(0, 0, 48, 48, O, round_=True)
    full.hl(1, 46, 1, M[3]); full.vl(1, 1, 46, M[3])
    full.rect(4, 4, 40, 40, CD[0])
    # slats: angular position around the loop, shifted by the frame
    for y in range(4, 44):
        for x in range(4, 44):
            if 13 <= x <= 34 and 13 <= y <= 34:
                continue
            ang = math.degrees(math.atan2(y - 23.5, x - 23.5))
            if int((ang + frame * 8 + 360) // 8) % 2 == 0:
                full.px(x, y, CD[1])
    full.rect(13, 13, 22, 22, M[2]); full.frame(13, 13, 22, 22, O)
    full.hl(14, 33, 14, M[3]); full.rect(16, 16, 16, 16, M[1])
    full.hl(17, 30, 23, M[3])
    bags = [(6, 6, P.CLOTH_RED), (36, 18, P.CLOTH_BLUE), (20, 37, GR), (6, 30, Y)]
    for i, (bx, by, ramp) in enumerate(bags):
        # move each bag clockwise one slot per frame along the ring
        path = [(6, 6), (20, 5), (36, 6), (37, 20), (36, 36), (20, 37), (6, 36), (5, 20)]
        idx = (path.index(min(path, key=lambda p: abs(p[0] - bx) + abs(p[1] - by))) + frame) % 8
        x, y = path[idx]
        full.rect(x, y, 6, 5, ramp[1]); full.hl(x, x + 5, y, ramp[2]); full.frame(x, y, 6, 5, O)
        full.px(x + 2, y - 1, O); full.px(x + 3, y - 1, O)
    names = [['nw', 'n', 'ne'], ['w', 'c', 'e'], ['sw', 's', 'se']]
    for y in range(3):
        for x in range(3):
            if names[y][x] == part:
                return full.crop(x * 16, y * 16, 16, 16)


def cabin_seat(facing):
    """1x1 airline seat seen from above. facing 's': headrest at the top."""
    c = Cv(T, T)
    B = P.CLOTH_BLUE
    c.rect(2, 1, 12, 14, B[1]); c.frame(2, 1, 12, 14, O, round_=True)
    if facing == 's':
        c.rect(3, 2, 10, 5, B[0]); c.rect(5, 2, 6, 2, WH[2]); c.hl(3, 12, 7, OS)
        c.hl(3, 12, 8, B[2])
    else:
        c.rect(3, 9, 10, 5, B[0]); c.rect(5, 12, 6, 2, WH[2]); c.hl(3, 12, 8, OS)
        c.hl(3, 12, 2, B[2])
    c.vl(1, 4, 12, M[2]); c.vl(14, 4, 12, M[2])
    c.px(1, 3, O); c.px(14, 3, O); c.px(1, 13, O); c.px(14, 13, O)
    c.hl(2, 15, 15, SH)
    return c


def checkin_sign(n):
    """1x1 wall-face (row 0) hanging check-in number."""
    c = Cv(T, T)
    c.vl(5, 0, 2, M[1]); c.vl(10, 0, 2, M[1])
    c.rect(2, 3, 12, 10, P.CLOTH_BLUE[1]); c.frame(2, 3, 12, 10, O, round_=True)
    c.hl(3, 12, 4, P.CLOTH_BLUE[2])
    glyph5(c, 8 - len(FONT.F5[str(n)][0]) // 2, 5, str(n), WH[3], P.CLOTH_BLUE[0])
    return c


# ================================================================ register
def _water_frames(img, n=3):
    """Shimmer frames for generated water art: water-ramp pixels step one
    shade lighter on a moving diagonal band."""
    ramps = [WA, TE, GL, SKY]
    out = []
    for f in range(n):
        c = img.copy()
        for y in range(c.h):
            for x in range(c.w):
                p = c.get(x, y)
                for r in ramps:
                    if p in r:
                        i = r.index(p)
                        if (x + 2 * y + f * 4) % 9 < 2 and i < len(r) - 1:
                            c.px(x, y, r[i + 1], force=True)
                        elif (x + 2 * y + f * 4) % 9 == 5 and i > 0:
                            c.px(x, y, r[i - 1], force=True)
                        break
        out.append(c)
    return out


def _find_dial(c):
    """Centre and radius of the dial face: the biggest near-white blob in
    the top 60% of the machine."""
    pts = [(x, y) for y in range(0, int(c.h * 0.6)) for x in range(c.w)
           if c.get(x, y)[3] and c.get(x, y)[:3] in (WH[3][:3], WH[2][:3], WC[3][:3], P.UI_PAPER[2][:3])]
    if not pts:
        return (16, 12, 6)
    xs = sorted(p[0] for p in pts)
    ys = sorted(p[1] for p in pts)
    # restrict to the middle cluster
    mx = xs[len(xs) // 2]
    near = [p for p in pts if abs(p[0] - mx) < 9]
    cx = round(sum(p[0] for p in near) / len(near))
    cy = round(sum(p[1] for p in near) / len(near))
    r = max(4, min(8, (max(p[0] for p in near) - min(p[0] for p in near)) // 2))
    _ = ys
    return (cx, cy, r)


def build(sh, st, g):
    sh.new_row()
    # ---- wall themes --------------------------------------------------------
    for name, (fn, rim) in THEMES3.items():
        S2._wall_theme(sh, name, fn, rim)
        sh.new_row()
    S2._wall_theme(sh, 'terminal', terminal_wall(0), M, frames_fn=terminal_wall(1), ms=[900, 900])
    sh.new_row()
    S2._wall_theme(sh, 'cabin', cabin_wall(0), WH, frames_fn=cabin_wall(1), ms=[700, 700])
    sh.new_row()
    # ---- floors -------------------------------------------------------------
    S2._floor(sh, 'library', floor_library(), floor_library(True))
    S2._floor(sh, 'starfield', floor_starfield(), floor_starfield(True))
    S2._floor(sh, 'gym_norm', floor_norm(), floor_norm(True))
    sh.new_row()
    S2._floor(sh, 'terminal', floor_terminal(), floor_terminal(True))
    S2._floor(sh, 'terminal_carpet', floor_terminal_carpet(), floor_terminal_carpet(True))
    S2._floor(sh, 'cabin', floor_cabin())
    sh.tile('floor_cabin_aisle_v', floor_cabin('v'))
    sh.tile('floor_cabin_aisle_h', floor_cabin('h'))
    sh.new_row()

    # ---- library ------------------------------------------------------------
    for wdt in (1, 2, 3):
        for empty in (False, True):
            nm = f'shelf_{wdt}x2' + ('_empty' if empty else '')
            lay = ['O' * wdt, 'B' * wdt]
            st(nm, shelf(wdt, empty, seed=wdt), lay, place='floor',
               note=('Library stack, top row in over (walk behind). ' if not empty else
                     'Emptied stack for the TEST wing after the theft (same footprint). ') +
               'Rows of stacks with a free row between them form aisles.')
    for label in ('TRAIN', 'DEV', 'TEST'):
        st('plaque_' + label.lower(), plaque_wing(label), ['bb'], place='wall_face',
           note='Readable brass wing plate, wall row 0 or 1 (detail over the wall).')
    st('grand_stair', grand_stair(), ['BBBB', 'BbbB', 'BbbB'], place='wall_face', base_layer='ground',
       note='Ground layer: rows 0-1 replace the wall face, row 2 sits on the first floor row. '
            'Walk up the middle two columns; put the warp on row 1 (or 2).')
    ids = {}
    for part in ('h_w', 'h', 'h_e', 'v_n', 'v', 'v_s', 'v2_l', 'v2_r', 'h2_t', 'h2_b'):
        ids[part] = sh.tile(f'runner_green_{part}', runner(part))
    sh.autotiles['runner_green'] = ids
    kinds = ((W[0], W[1], W[2], W[3]), (W[0], W[1], W[2]), (GR[0], GR[1], GR[2]))
    cids = {}
    for part in ('l', 'm', 'r', 's'):
        cc = F.counter_piece('shop', *kinds, part=part)
        cids[part + '_top'] = sh.tile(f'counter_library_{part}_top', cc.crop(0, 0, T, T))
        cids[part] = sh.tile(f'counter_library_{part}', cc.crop(0, T, T, T), solid=True, counter=True)
    sh.autotiles['counter_library'] = cids
    vel = {}
    for conn, nm in (('', 'post'), ('e', 'l'), ('ew', 'm'), ('w', 'r')):
        rc = S2.rope(conn)
        rc.recolor(0, 0, T, T, {P.CLOTH_RED[1]: GR[1], P.CLOTH_RED[0]: GR[0]})
        vel[nm] = sh.tile(f'rope_velvet_{nm}', rc, solid=True)
    sh.autotiles['rope_velvet'] = vel
    sh.new_row()
    if F.have('int_reading_table'):
        st('reading_table', g('int_reading_table', 3, 2, w=46, h=30), ['BBB', 'BBB'], place='floor',
           note='Oak reading table with two green banker\'s lamps.')
    lp = F.sheet_boxes('int_props_library', ['catalogue', 'globe', 'ladder', 'palm'])
    for nm, key, lay in (('card_catalogue', 'catalogue', ['B', 'B']), ('globe', 'globe', ['O', 'B']),
                         ('rolling_ladder', 'ladder', ['O', 'B']), ('plant_palm', 'palm', ['O', 'B'])):
        if key in lp:
            st(nm, g('int_props_library', 1, 2, w=14, h=29 if key != 'palm' else 22, box=lp[key]),
               lay, place='wall' if key == 'catalogue' else 'floor')
    sh.new_row()

    # ---- embedding hall -------------------------------------------------------
    shapes = ['bird', 'fox', 'serpent', 'sprout', 'robot', 'fish']
    if F.have('int_statues_embedding'):
        boxes = F.components('int_statues_embedding')[:6]
        boxes = sorted(boxes, key=lambda b: (b[1] // 100, b[0]))
        for shape, box in zip(shapes, boxes):
            base = g('int_statues_embedding', 1, 2, w=14, h=29, box=box)
            for tint, ramp in TINTS.items():
                st(f'statue_{shape}_{tint}', tint_statue(base, ramp), ['O', 'B'], place='floor',
                   note='Embedding Hall statue (6 silhouettes x gold / cyan / rose); top in over.')
    sh.tile('embed_plaque', embed_plaque(), solid=True)
    for kind in ('h', 'v', 'd1', 'd2', 'node'):
        sh.tile(f'constellation_{kind}', constellation(kind))
    sh.new_row()
    for colour in RING:
        ids = {}
        for part in ('nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'):
            a = ring_piece(colour, part, 0)
            b = ring_piece(colour, part, 1)
            ids[part] = sh.tile(f'ring_{colour}_{part}', a, frames=[b] if part != 'c' else None,
                                ms=[700, 500])
        sh.autotiles[f'ring_{colour}'] = ids
        sh.new_row()
    for label in ('TRAIN', 'DEV', 'TEST'):
        st('wing_door_' + label.lower(), wing_door(label), ['bb', 'bb'], place='wall_face',
           note='Wing double door with its label (closed); warp on the floor cell in front.')
    st('wing_door_open', wing_door('', True), ['bb', 'bb'], place='wall_face',
       note='Open wing doorway (swap in by script).')
    st('side_door', side_door(0), ['b', 'b'], place='wall_face', frames=[side_door(1)], ms=[600, 250],
       note='Small side door left ajar, light flickers in the crack: the tempting early peek.')
    sh.new_row()

    # ---- stream tower ---------------------------------------------------------
    for level in LEVELS:
        at, by = {}, {}
        for nm, conn in _FENCE.items():
            fr = [channel(conn, level, f) for f in range(3)]
            tid = sh.tile(f'channel_{level}_{nm}', fr[0], frames=fr[1:], ms=[220, 220, 220],
                          solid=True, water=True)
            at[nm] = tid
            by[conn] = tid
        at['byConnection'] = by
        sh.autotiles[f'channel_{level}'] = at
        sh.new_row()
    at, by = {}, {}
    for nm, conn in _FENCE.items():
        nb4 = tuple(d in conn for d in 'nesw')
        fr = [flood_floor(nb4, f) for f in range(3)]
        tid = sh.tile(f'flood_floor_{nm}', fr[0], frames=fr[1:], ms=[300, 300, 300], puddle=True)
        at[nm] = tid
        by[conn] = tid
    at['byConnection'] = by
    sh.autotiles['flood_floor'] = at
    sh.new_row()
    if F.have('int_init_dial'):
        dial = g('int_init_dial', 2, 2, w=31, h=30)
        for s_ in ('low', 'mid', 'high'):
            st(f'init_dial_{s_}', init_dial(dial, s_), ['BB', 'BB'], place='floor',
               note='INIT DIAL machine; swap low / mid / high by script.')
    if F.have('int_norm_fountain'):
        nf = g('int_norm_fountain', 2, 2, w=31, h=30)
        frs = _water_frames(nf)
        st('norm_fountain', frs[0], ['BB', 'BB'], place='floor', frames=frs[1:], ms=[200, 200, 200],
           note='NORM FOUNTAIN (re-centres the flow); water shimmers (3 frames).')
    st('sleep_mat', sleep_mat(), ['b', 'b'], place='floor',
       note='Sleeping-trainer mat (walkable decor); put the sleeping NPC on it.')
    for n in range(1, 6):
        sh.tile(f'floor_plaque_{n}', floor_plaque(n))
    sh.new_row()
    for lvl in ('low', 'mid', 'high'):
        st(f'tower_window_{lvl}', tower_window(lvl), ['bb', 'bb'], place='wall_face',
           note='Picture window: low = floors 1-2, mid = floor 3, high = floors 4-5.')
    st('stairs_up_tower', recolour_stairs(F.stairs_up()), ['BB', 'bb'], place='wall_face',
       base_layer='ground', note='Tower stairs up (white/aqua); same rules as stairs_up.')
    st('stairs_down_tower', recolour_stairs(F.stairs_down()), ['BB', 'bb'], place='floor',
       base_layer='ground', note='Tower stairs down; same rules as stairs_down.')
    sh.new_row()

    # ---- SFO terminal + cabin --------------------------------------------------
    st('departure_board_sfo', departure_board_sfo(0), ['bbbbb'], place='wall_face',
       frames=[departure_board_sfo(1)], ms=[1500, 1500],
       note='Departures board on wall row 0: TORONTO / SEATTLE rows flip.')
    for n in range(1, 5):
        sh.tile(f'checkin_sign_{n}', checkin_sign(n))
    kinds = ((ST[1], ST[2], ST[3], WH[3]), (M[1], M[2], M[3]), (P.CLOTH_BLUE[0], P.CLOTH_BLUE[1], P.CLOTH_BLUE[2]))
    cids = {}
    for part in ('l', 'm', 'r', 's'):
        cc = F.counter_piece('heal', *kinds, part=part)
        cids[part + '_top'] = sh.tile(f'counter_checkin_{part}_top', cc.crop(0, 0, T, T))
        cids[part] = sh.tile(f'counter_checkin_{part}', cc.crop(0, T, T, T), solid=True, counter=True)
    sh.autotiles['counter_checkin'] = cids
    sh.new_row()
    car = {}
    for part in ('nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'):
        fr = [carousel_piece(part, f) for f in range(3)]
        car[part] = sh.tile(f'carousel_{part}', fr[0], frames=fr[1:], ms=[260, 260, 260], solid=True)
    sh.autotiles['carousel'] = car
    sh.tile('cabin_seat_s', cabin_seat('s'), solid=True)
    sh.tile('cabin_seat_n', cabin_seat('n'), solid=True)
    sh.new_row()
    ap = F.sheet_boxes('int_props_airport', ['detector', 'xray', 'dutyfree', 'seats'])
    if 'detector' in ap:
        st('security_gate', g('int_props_airport', 1, 2, w=15, h=30, box=ap['detector']), ['O', 'b'],
           place='floor', note='Walk-through metal detector: arch in over, the floor cell is walkable.')
    if 'xray' in ap:
        st('xray_scanner', g('int_props_airport', 3, 2, w=46, h=24, box=ap['xray']), ['OOO', 'BBB'],
           place='floor', note='Baggage x-ray scanner with belt; set beside security_gate.')
    if 'dutyfree' in ap:
        st('dutyfree_shelf', g('int_props_airport', 2, 2, w=30, h=30, box=ap['dutyfree']), ['BB', 'BB'],
           place='wall', note='Duty-free shelf (perfume, gift boxes).')
    if 'seats' in ap:
        st('gate_seats', g('int_props_airport', 3, 1, w=46, h=15, box=ap['seats']), ['BBB'],
           place='floor', note='Row of three gate seats facing down; set in rows.')
    sh.new_row()


_FENCE = {
    'h': 'ew', 'end_w': 'e', 'end_e': 'w', 'v': 'ns', 'end_n': 's', 'end_s': 'n',
    'corner_nw': 'es', 'corner_ne': 'sw', 'corner_sw': 'ne', 'corner_se': 'nw',
    't_n': 'esw', 't_s': 'new', 't_e': 'nsw', 't_w': 'nes', 'cross': 'nesw', 'post': '',
}
