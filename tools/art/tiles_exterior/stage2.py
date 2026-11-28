"""Stage 2 exterior art: Caltrain Line, Menlo Park, Gradient Gym, slice gaps.

Code-drawn pieces (rail, platform, gravel/sidewalk/lawn, chain-link, tall
hedge, dry grass, overpass, signs, animated props, critters) live here; the
generated buildings go through buildings.py (SPEC_S2). Everything is appended
to the sheet after all older art (see build.build_stage2), so no existing tile
id moves.
"""
import math
import os
import sys

import lib  # noqa: F401  (path setup)
import palette as P
import genart
import ground
import props
import nature
from lib import Canvas, T

import importlib.util  # noqa: E402
_spec = importlib.util.spec_from_file_location(
    'art_sprites_font', os.path.join(os.path.dirname(lib.HERE), 'sprites', 'font.py'))
FONT = importlib.util.module_from_spec(_spec)   # read-only use of the shared bitmap fonts
_spec.loader.exec_module(FONT)

O = P.OUTLINE
OS = P.OUTLINE_SOFT
SH = P.SHADOW
G = P.GRASS
M = P.METAL
ST = P.STONE
RK = P.ROCK
WD = P.WOOD
WH = P.WHITE
Y = P.CLOTH_YELLOW
GOLD = [Y[0], Y[1], Y[2]]


# ------------------------------------------------------------------ text
def text3(c, x, y, s, col, shadow=None):
    for ch in s.upper():
        g = FONT.F3.get(ch, FONT.F3[' '])
        for layer, cc in ((1, shadow), (0, col)):
            if cc is None:
                continue
            for gy, row in enumerate(g):
                for gx, v in enumerate(row):
                    if v == '#':
                        c.set(x + gx + layer, y + gy + layer, cc)
        x += len(g[0]) + 1
    return x


def width3(s):
    return FONT.width3(s)


def text5(c, x, y, s, col, shadow=None):
    for ch in s:
        g = FONT.F5.get(ch, FONT.F5['?'])
        for layer, cc in ((1, shadow), (0, col)):
            if cc is None:
                continue
            for gy, row in enumerate(g):
                for gx, v in enumerate(row):
                    if v == '#':
                        c.set(x + gx + layer, y + gy + layer, cc)
        x += len(g[0]) + 1
    return x


def _shadow_ellipse(c, cx, cy, rx, ry):
    for x, y in c.ellipse_mask(cx, cy, rx, ry):
        c.put(x, y, SH)


def _reink(s, col=O):
    edge = []
    for y in range(s.h):
        for x in range(s.w):
            if s.px[y][x][3] != 255:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if s.get(x + dx, y + dy)[3] == 0:
                    edge.append((x, y))
                    break
    for x, y in edge:
        s.px[y][x] = col


# ============================================================ RAIL
# A track is one tile wide. Pixels are shaded from track coordinates
# (u = across the track, v = along it) so straights and curves share one look.
def _track_px(u, v, gx, gy, deck=False):
    a = abs(u)
    if a > 7.0:
        return None                                   # grass (paving on a deck)
    if a > 6.0:
        return ST[1] if deck else G[1]                # lip
    if a > 5.2:
        return RK[0]                                  # ballast edge
    # rails
    d = a - 2.6
    if -0.9 <= d < 0.9:
        return M[3] if (u < 0) == (d < 0) else M[1]
    if 0.9 <= d < 1.7 and u > 0:
        return OS                                     # rail shadow
    if deck:
        k = int(v) % 16
        if a < 1.7:
            return WD[2] if k % 4 else WD[1]
        return WD[3] if k % 4 else WD[1]
    # sleepers every 8px
    k = v % 8
    if 1.5 <= k < 4.5 and a < 4.9:
        if k < 2.5:
            return WD[2]
        return WD[1] if k < 3.5 else WD[0]
    h = (gx * 7 + gy * 13) % 11
    return RK[2] if h == 0 else RK[0] if h in (4, 8) else (RK[3] if h == 6 else RK[1])


def rail_piece(conn, deck=False):
    """conn: subset of 'nesw' (track exits). Opaque ground tile."""
    c = Canvas(T, T)
    exits = set(conn)
    for y in range(T):
        for x in range(T):
            px, py = x + 0.5, y + 0.5
            best = None
            cands = []
            if exits >= {'e', 'w'} or exits in ({'e'}, {'w'}):
                cands.append((py - 8, px))
            if exits >= {'n', 's'} or exits in ({'n'}, {'s'}):
                cands.append((px - 8, py))
            for a, b, cx, cy in (('e', 's', 16, 16), ('s', 'w', 0, 16),
                                 ('n', 'e', 16, 0), ('n', 'w', 0, 0)):
                if exits == {a, b}:
                    r = math.hypot(px - cx, py - cy)
                    ang = math.atan2(py - cy, px - cx)
                    cands.append((r - 8, ang * 8 * 2 / math.pi * 2))
            for u, v in cands:
                col = _track_px(u, v, x, y, deck)
                if col is not None and (best is None or abs(u) < best[0]):
                    best = (abs(u), col)
            c.px[y][x] = best[1] if best else (ground._pave_texture(x, y) if deck else ground.grass_px(x, y))
    if exits in ({'e'}, {'w'}, {'n'}, {'s'}):
        _buffer(c, list(exits)[0])
    return c


def _buffer(c, exit_dir):
    """Buffer stop at the dead end of a track (red/white beam on a frame)."""
    R = P.CLOTH_RED
    if exit_dir in ('w', 'e'):
        x0 = 9 if exit_dir == 'w' else 2
        rows = ['oooooo',
                'oWRWRo',
                'oRWRWo',
                'oooooo',
                '.oddo.',
                '.oddo.',
                '.oddo.',
                '.oddo.',
                '.oddo.',
                'oooooo']
        lg = {'o': O, 'W': WH[3], 'R': R[1], 'd': M[1]}
        # beam seen end-on: draw as a vertical post pair across the track
        for y in range(3, 14):
            for x in range(x0, x0 + 5):
                c.set(x, y, M[1] if x not in (x0, x0 + 4) else O)
        for y in range(4, 13):
            col = WH[3] if (y // 2) % 2 else R[1]
            c.set(x0 + 1, y, col); c.set(x0 + 2, y, col); c.set(x0 + 3, y, R[0] if col == R[1] else WH[1])
        c.hline(x0, x0 + 4, 3, O); c.hline(x0, x0 + 4, 13, O)
        for x in range(x0 + 1, x0 + 6):
            c.put(x, 14, SH)
        _ = rows, lg
    else:
        y0 = 9 if exit_dir == 'n' else 3
        for x in range(2, 14):
            for y in range(y0, y0 + 4):
                c.set(x, y, M[1])
        for x in range(3, 13):
            col = WH[3] if (x // 2) % 2 else R[1]
            c.set(x, y0 + 1, col); c.set(x, y0 + 2, R[0] if col == R[1] else WH[1])
        c.hline(2, 13, y0, O); c.hline(2, 13, y0 + 3, O)
        c.vline(2, y0, y0 + 3, O); c.vline(13, y0, y0 + 3, O)
        c.hline(3, 14, y0 + 4, M[0])


RAIL_NAMES = {'h': 'ew', 'v': 'ns', 'curve_es': 'es', 'curve_sw': 'sw',
              'curve_ne': 'ne', 'curve_nw': 'nw', 'cross': 'nesw',
              'buffer_e': 'w', 'buffer_w': 'e', 'buffer_s': 'n', 'buffer_n': 's'}


def crossing_gate_frames():
    """1x2: striped boom arm raised upright, red lights alternate."""
    frames = []
    for f in range(2):
        c = Canvas(T, 32)
        for x in range(4, 13):
            c.put(x, 31, SH)
        # post
        c.rect(6, 12, 4, 19, M[1]); c.vline(6, 12, 30, O); c.vline(9, 12, 30, O)
        c.vline(7, 13, 30, M[3])
        c.rect(4, 28, 8, 3, M[0]); c.hline(4, 11, 27, O); c.hline(4, 11, 31, O)
        c.vline(4, 27, 31, O); c.vline(11, 27, 31, O)
        # crossbuck light bar
        c.rect(2, 16, 12, 4, P.CLOTH_DARK[0]); c.frame(2, 16, 12, 4, O)
        for k, lx in enumerate((3, 11)):
            on = (k + f) % 2 == 0
            c.rect(lx, 17, 2, 2, P.HP_RED[1] if on else P.CLOTH_RED[0])
            if on:
                c.set(lx, 17, P.CLOTH_RED[2])
        # raised arm (red/white stripes) rising from the hinge
        for y in range(0, 15):
            col = WH[3] if (y // 3) % 2 else P.CLOTH_RED[1]
            c.set(10, y, O); c.set(11, y, col); c.set(12, y, col if col != WH[3] else WH[2]); c.set(13, y, O)
        c.hline(10, 13, 0, O)
        c.rect(9, 13, 5, 3, M[2]); c.frame(9, 13, 5, 3, O)
        frames.append(c)
    return frames


def crossing_arm():
    """Lowered boom arm tile (over layer) for a closed crossing."""
    c = Canvas(T, T)
    for x in range(T):
        col = WH[3] if (x // 4) % 2 else P.CLOTH_RED[1]
        c.set(x, 6, O); c.set(x, 7, col); c.set(x, 8, col if col != WH[3] else WH[2]); c.set(x, 9, O)
        c.put(x, 12, SH)
    return c


# ============================================================ PLATFORM
def _concrete(x, y):
    x %= 16; y %= 16
    if x == 15 or y == 15:
        return ST[2]
    if (x * 5 + y * 7) % 23 == 0:
        return ST[2]
    if (x, y) in ((3, 4), (11, 9), (6, 12)):
        return ST[4]
    return ST[3]


def platform_piece(n, s, w, e):
    """Platform top surface; n/s/w/e = True where the platform ENDS on that
    side. The track side is north: coping + yellow tactile strip."""
    c = Canvas(T, T)
    for y in range(T):
        for x in range(T):
            c.px[y][x] = _concrete(x, y)
    if n:
        c.hline(0, 15, 0, O)
        c.hline(0, 15, 1, WH[3]); c.hline(0, 15, 2, WH[2]); c.hline(0, 15, 3, ST[2])
        for x in range(T):
            c.set(x, 4, Y[2]); c.set(x, 5, Y[1] if x % 2 else Y[2]); c.set(x, 6, Y[2] if x % 2 else Y[1])
            c.set(x, 7, Y[0])
    if w:
        for y in range(T):
            c.set(0, y, O); c.set(1, y, WH[2] if not (n and y < 1) else c.get(1, y))
    if e:
        for y in range(T):
            c.set(15, y, O); c.set(14, y, ST[1])
    if n and w:
        c.set(0, 0, O)
    if n and e:
        c.set(15, 0, O)
    if s:
        c.hline(0, 15, 15, ST[4])
        c.hline(0, 15, 14, ST[3])
    return c


def platform_face(kind):
    """Row below the platform's south edge (detail layer, transparent lower
    part): the raised platform's front wall. kind: l, m, r, steps, ramp_w, ramp_e."""
    c = Canvas(T, T)
    H = 7
    x0 = 1 if kind == 'l' else 0
    x1 = 14 if kind == 'r' else 15
    if kind in ('m', 'l', 'r'):
        for y in range(H):
            for x in range(x0, x1 + 1):
                c.set(x, y, ST[1] if y < 2 else ST[0] if y > H - 3 else ST[1])
        c.hline(x0, x1, 0, ST[2])
        for x in range(x0, x1 + 1, 8):
            c.vline(x + 3, 1, H - 2, ST[0])
        c.hline(x0, x1, H - 1, O)
        if kind == 'l':
            c.vline(0, 0, H - 1, O)
        if kind == 'r':
            c.vline(15, 0, H - 1, O)
        for x in range(x0 + 1, x1 + 2):
            c.put(x, H, SH); c.put(x, H + 1, SH)
    elif kind == 'steps':
        for k in range(3):
            y = k * 3
            c.hline(0, 15, y, ST[4]); c.hline(0, 15, y + 1, ST[3]); c.hline(0, 15, y + 2, ST[1])
        c.hline(0, 15, 9, O)
        c.vline(0, 0, 9, O); c.vline(15, 0, 9, O)
        for x in range(1, 16):
            c.put(x, 10, SH)
    else:      # ramp: the face shrinks to nothing across the tile
        for x in range(T):
            t = x if kind == 'ramp_w' else 15 - x
            hgt = max(0, int(round(t * (H - 1) / 15)))
            for y in range(0, hgt):
                c.set(x, y, ST[1])
            c.set(x, hgt, O)
            c.put(x, hgt + 1, SH)
        for x in range(T):
            c.set(x, 0, ST[2] if c.get(x, 0) == ST[1] else c.get(x, 0))
    return c


# ============================================================ AREAS
def _gravel(x, y):
    x %= 16; y %= 16
    h = (x * 11 + y * 7 + (x * y) % 5) % 13
    if h in (0, 7):
        return RK[1]
    if h == 3:
        return RK[3]
    if h == 10:
        return DIRT_D
    return RK[2]


DIRT_D = P.DIRT[1]


def _sidewalk(x, y):
    x %= 16; y %= 16
    if x == 15 or y == 15:
        return ST[2]
    if x == 0 or y == 0:
        return WH[2]
    if (x * 7 + y * 3) % 31 == 0:
        return ST[3]
    return WH[1]


def area_tile(kind, nb, var=0):
    """Gravel / sidewalk area pieces on the shared blob mask (ground.py)."""
    mask = ground._area_mask(nb)

    def m(x, y):
        if 0 <= x < 48 and 0 <= y < 48:
            return mask[y][x]
        return True
    c = Canvas(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                col = ground.grass_px(x, y)
                if m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1):
                    col = G[1] if kind == 'gravel' else G[0]
                c.px[ty][tx] = col
                continue
            en, ew, es, ee = (not m(x, y - 1)), (not m(x - 1, y)), (not m(x, y + 1)), (not m(x + 1, y))
            if kind == 'gravel':
                col = _gravel(x, y)
                if en or ew or es or ee:
                    col = RK[0]
                elif not m(x, y - 2):
                    col = RK[1]
            else:
                col = _sidewalk(x, y)
                if var == 1 and (tx, ty) in ((5, 5), (6, 6), (7, 6), (8, 7), (12, 3)):
                    col = ST[3]
                if en or ew or es or ee:
                    col = ST[1]
                elif not m(x, y - 2) or not m(x - 2, y):
                    col = WH[3]
                elif not m(x, y + 2) or not m(x + 2, y):
                    col = ST[2]
            c.px[ty][tx] = col
    return c


def lawn(stripe):
    """Manicured lawn: same base green as grass_* with mower stripes. Put
    lawn_a / lawn_b in alternating columns (stripes run north-south)."""
    c = Canvas(T, T, G[2])
    for y in range(T):
        for x in range(T):
            if stripe == 'a':
                if (x + y * 3) % 6 == 0:
                    c.px[y][x] = G[3]
            else:
                if (x + y * 3) % 6 == 3:
                    c.px[y][x] = G[1]
    return c


# ============================================================ GRASS / HEDGE
_DRY = {P.TALL_GRASS[3]: P.SAND[1], P.TALL_GRASS[2]: P.DIRT[2], P.TALL_GRASS[1]: P.DIRT[0],
        P.TREE[0]: P.WOOD[1]}


def tall_grass_dry(frame, top):
    c = ground.tall_grass(frame, top)
    for y in range(T):
        for x in range(T):
            col = c.px[y][x]
            if col in _DRY:
                c.px[y][x] = _DRY[col]
    return c


def chainlink(conn):
    """Chain-link fence: galvanised posts, top rail, diamond mesh."""
    c = Canvas(T, T)
    px0 = 7

    def hseg(x0, x1):
        for x in range(x0, x1 + 1):
            c.set(x, 2, O); c.set(x, 3, M[3]); c.set(x, 4, M[1])
            for y in range(5, 14):
                if (x + y) % 4 == 0 or (x - y) % 4 == 0:
                    c.set(x, y, M[2])
            c.set(x, 14, M[1])
            c.put(x + 1, 15, SH)

    def vseg(y0, y1):
        for y in range(y0, y1 + 1):
            c.set(px0 - 1, y, O); c.set(px0, y, M[2]); c.set(px0 + 1, y, M[1]); c.set(px0 + 2, y, O)
            c.put(px0 + 3, y, SH)
    if 'w' in conn:
        hseg(0, px0 - 1)
    if 'e' in conn:
        hseg(px0 + 2, T - 1)
    if 'n' in conn:
        vseg(0, 1)
    if 's' in conn:
        vseg(15, 15)
    for y in range(1, 15):
        c.set(px0 - 1, y, O); c.set(px0, y, M[3]); c.set(px0 + 1, y, M[1]); c.set(px0 + 2, y, O)
    c.hline(px0 - 1, px0 + 2, 1, O)
    c.set(px0, 2, WH[3])
    c.put(px0 + 3, 14, SH); c.put(px0 + 3, 15, SH)
    return c


def hedge_tall_cap(conn):
    """Upper half of a tall hedge, drawn in the cell above (over layer)."""
    k = ''.join(d for d in 'ew' if d in conn)
    full = props.hedge('s' + k)
    c = Canvas(T, T)
    for y in range(6, T):
        for x in range(T):
            c.px[y][x] = full.px[y - 6 + 2][x] if y - 4 < T else full.px[y][x]
    # outline top edge
    for x in range(T):
        if c.px[6][x][3]:
            c.px[6][x] = O
    return c


# ============================================================ OVERPASS
def overpass_column(kind):
    """1x3 column of a road bridge crossing over a route. kind: l, m,
    pillar, r. Rows 0-1 = deck (over: parapet + deck face), row 2 = ground
    under the deck: shadow (walkable), pillar or abutment (solid)."""
    c = Canvas(T, 48)
    A = P.CLOTH_DARK
    # parapet top
    for x in range(T):
        c.set(x, 0, O); c.set(x, 1, ST[4]); c.set(x, 2, ST[3]); c.set(x, 3, ST[2])
        # road deck (asphalt with a dashed line)
        for y in range(4, 14):
            c.set(x, y, A[1] if y not in (4, 13) else A[2])
        if 4 <= (x % 16) <= 11:
            c.set(x, 9, Y[2])
        c.set(x, 14, ST[3]); c.set(x, 15, ST[2])
        # deck face
        for y in range(16, 26):
            c.set(x, y, ST[1] if y < 24 else ST[0])
        c.set(x, 16, ST[2]); c.set(x, 26, O)
        if x % 8 == 3:
            for y in range(17, 25):
                c.set(x, y, ST[0])
        # shadow under the deck
        for y in range(27, 34):
            c.put(x, y, SH)
    if kind == 'pillar':
        c.rect(4, 27, 8, 20, ST[2]); c.frame(4, 26, 8, 21, O)
        c.vline(5, 27, 45, ST[3]); c.vline(10, 27, 45, ST[1])
        for x in range(12, 14):
            for y in range(30, 47):
                c.put(x, y, SH)
    if kind in ('l', 'r'):
        # abutment: sloped concrete bank holding the deck
        for y in range(26, 47):
            for x in range(T):
                t = (y - 26) / 20.0
                edge = int(t * 10) if kind == 'l' else 15 - int(t * 10)
                inside = x >= edge if kind == 'l' else x <= edge
                if inside:
                    c.set(x, y, ST[2] if (x + y) % 5 else ST[1])
                elif (kind == 'l' and x == edge - 1) or (kind == 'r' and x == edge + 1):
                    c.set(x, y, O)
        c.hline(0, 15, 47, O)
    return c


# ============================================================ SIGNS
def station_sign(name):
    """3x2: navy name board (row 0, over) on two posts (row 1, solid)."""
    c = Canvas(48, 32)
    for x in range(8, 42):
        c.put(x, 31, SH)
    for px in (9, 37):
        c.rect(px, 14, 3, 17, M[1]); c.vline(px - 1, 14, 30, O); c.vline(px + 3, 14, 30, O)
        c.vline(px, 14, 30, M[3])
    bx, by, bw, bh = 1, 3, 46, 13
    c.rect(bx, by, bw, bh, P.UI_FRAME[0])
    c.frame(bx, by, bw, bh, O)
    c.hline(bx + 1, bx + bw - 2, by + 1, P.UI_FRAME[1])
    c.hline(bx + 1, bx + bw - 2, by + bh - 2, P.CLOTH_RED[1])
    if name:
        w = width3(name)
        text3(c, bx + (bw - w) // 2, by + 4, name, WH[3])
    else:
        _train_glyph(c, bx + 17, by + 3)
    c.rect(bx + 2, by - 2, 3, 2, M[2]); c.rect(bx + bw - 5, by - 2, 3, 2, M[2])
    return c


def _train_glyph(c, x, y):
    rows = ['.#########.',
            '##.##.##.##',
            '###########',
            '###########',
            '.#.......#.']
    c.pmap(x, y, rows, {'#': WH[3]})


def sand_hill_sign():
    """3x2 green street sign: SAND HILL / ROAD."""
    c = Canvas(48, 32)
    for x in range(20, 30):
        c.put(x, 31, SH)
    c.rect(23, 12, 3, 19, M[1]); c.vline(22, 12, 30, O); c.vline(26, 12, 30, O); c.vline(23, 12, 30, M[3])
    GR = P.CLOTH_GREEN
    bx, by, bw, bh = 4, 1, 40, 17
    c.rect(bx, by, bw, bh, GR[0])
    c.frame(bx, by, bw, bh, O)
    c.frame(bx + 1, by + 1, bw - 2, bh - 2, WH[2])
    t1, t2 = 'SAND HILL', 'ROAD'
    text3(c, bx + (bw - width3(t1)) // 2, by + 3, t1, WH[3])
    text3(c, bx + (bw - width3(t2)) // 2, by + 9, t2, WH[3])
    return c


def ticket_machine_frames():
    s = genart.sprite('ext_ticket_machine', height=30, colors=32, sat=1.2)
    base = props._place(s, T, 32)
    glow = set(P.GLASS) | set(P.SKY) | set(P.WATER)
    scr = [(x, y) for y in range(32) for x in range(T) if base.px[y][x] in glow]
    a, b = base.copy(), base.copy()
    for x, y in scr:
        a.px[y][x] = P.GLASS[3] if y % 3 == 0 else P.GLASS[2]
        b.px[y][x] = P.GLASS[2] if y % 3 == 0 else P.GLASS[1]
    if scr:
        xs = sorted(set(x for x, _ in scr))
        ys = sorted(set(y for _, y in scr))
        for x in xs[1:-1][:4]:
            a.set(x, ys[len(ys) // 2], Y[2])
    return [a, b]


# ============================================================ MENLO PARK props
def banner_frames():
    """1x3 campus banner pole: white banner with gold stripes and the
    original bar-chart mark; 2-frame flutter."""
    out = []
    for f in range(2):
        c = Canvas(T, 48)
        for x in range(3, 10):
            c.put(x, 47, SH)
        c.vline(3, 2, 46, O); c.vline(4, 2, 46, M[3]); c.vline(5, 2, 46, M[1]); c.vline(6, 2, 46, O)
        c.rect(2, 1, 6, 2, GOLD[1]); c.frame(2, 0, 6, 3, O)
        c.rect(2, 44, 6, 3, M[1]); c.frame(2, 43, 6, 4, O)
        # banner
        for y in range(4, 30):
            for x in range(7, 15):
                wv = 0
                if f == 1:
                    wv = 1 if (x - 7) > 3 and (y // 4) % 2 else 0
                yy = y + wv
                if yy > 29:
                    continue
                col = WH[3]
                if y in (6, 7, 26, 27):
                    col = GOLD[1]
                c.set(x, yy, col)
            # outline sides
        for y in range(4, 31):
            c.set(15, y + (1 if f == 1 and (y // 4) % 2 else 0) if y < 30 else y, O)
        c.hline(7, 15, 3, O)
        for x in range(7, 16):
            if c.get(x, 30)[3] == 0:
                c.set(x, 30, O)
        # notched tail
        c.set(10, 29, O); c.set(11, 28, O); c.set(12, 29, O)
        c.set(11, 29, P.CLEAR) if False else None
        for x in range(7, 15):
            c.set(x, 31 if x not in (10, 11, 12) else 30, O)
        for y in range(4, 30):
            c.set(14, y, WH[1]) if c.get(14, y) == WH[3] else None
        # bar-chart mark (three rising bars in a ring)
        _bar_mark(c, 8, 12, small=True)
        out.append(c)
    return out


def _bar_mark(c, x, y, small=False):
    if small:
        rows = ['.ooooo.',
                'o.....o',
                'o...g.o',
                'o.g.g.o',
                'og.gg.o' if False else 'og.g.go',
                'o.....o',
                '.ooooo.']
        rows = ['.yyyyy.',
                'y.....y',
                'y....dy',
                'y..d.dy',
                'yd.d.dy',
                'y.....y',
                '.yyyyy.']
        c.pmap(x, y, rows, {'y': GOLD[1], 'd': GOLD[0]})
    else:
        rows = ['...ooooooo...',
                '.ooyyyyyyyoo.',
                '.oyY.....yyo.',
                'oyY.....dd.yo',
                'oy......dd.yo',
                'oy...dd.dd.yo',
                'oy...dd.dd.yo',
                'oy.dd.dd.dd.yo'[:13],
                'oy.dd.dd.dd.yo'[:13],
                'oy.........yo',
                '.oyy.....yyo.',
                '.ooyyyyyyyoo.',
                '...ooooooo...']
        c.pmap(x, y, rows, {'o': O, 'y': GOLD[1], 'Y': GOLD[2], 'd': GOLD[0]})


def leaderboard_frames():
    """3x2 outdoor leaderboard display on two legs; bars animate (3 frames)."""
    out = []
    heights = [[9, 7, 6, 4], [9, 8, 5, 4], [10, 7, 6, 3]]
    cols = [GOLD[2], P.HP_GREEN[1], P.EXP_BLUE[1], P.CLOTH_PINK[2]]
    for f in range(3):
        c = Canvas(48, 32)
        for x in range(4, 46):
            c.put(x, 31, SH)
        for lx in (8, 37):
            c.rect(lx, 20, 3, 11, M[1]); c.vline(lx - 1, 20, 30, O); c.vline(lx + 3, 20, 30, O)
            c.vline(lx, 20, 30, M[3])
        c.rect(1, 1, 46, 22, WH[2]); c.frame(1, 1, 46, 22, O)
        c.hline(2, 45, 2, WH[3]); c.hline(2, 45, 21, WH[0])
        c.rect(3, 4, 42, 16, P.CLOTH_DARK[0])
        c.rect(3, 4, 42, 1, P.CLOTH_DARK[1])
        # rows: rank dot + bar
        for k in range(4):
            yy = 6 + k * 3
            c.set(5, yy, cols[k]); c.set(5, yy + 1, cols[k])
            ln = heights[f][k] * 3 + 4
            for x in range(8, 8 + ln):
                c.set(x, yy, cols[k] if x < 8 + ln - 1 else WH[3])
                c.set(x, yy + 1, cols[k] if (x % 3) else WH[1])
        c.set(44, 5, GOLD[2] if f % 2 else GOLD[0])
        _bar_mark(c, 38, 13, small=True) if False else None
        out.append(c)
    return out


def fountain_modern_frames():
    """2x2 flat granite reflecting pool with a single jet (3 frames)."""
    out = []
    W = P.WATER
    for f in range(3):
        c = Canvas(32, 32)
        for x in range(3, 31):
            c.put(x, 30, SH)
        c.rect(1, 9, 30, 20, ST[1]); c.frame(1, 9, 30, 20, O)
        c.hline(2, 29, 10, ST[4]); c.hline(2, 29, 11, ST[3])
        c.hline(2, 29, 26, ST[0]); c.hline(2, 29, 27, ST[0])
        c.rect(4, 13, 24, 12, W[1])
        c.hline(4, 27, 13, W[0]); c.hline(4, 27, 14, W[0])
        for k in range(5):
            x = 5 + (k * 5 + f * 2) % 22
            yy = 16 + (k * 3) % 8
            c.set(x, yy, W[3]); c.set(x + 1, yy, W[2])
        # gold trim
        c.hline(3, 28, 12, GOLD[1])
        # jet
        jh = [9, 11, 10][f]
        for y in range(19 - jh, 20):
            c.set(15, y, W[3]); c.set(16, y, W[2])
        c.set(14, 19 - jh + 1, W[2]); c.set(17, 19 - jh + 2, W[2])
        c.set(14 - f % 2, 19 - jh + 3, W[3])
        for x in range(13, 19):
            c.set(x, 20, W[3] if (x + f) % 2 else W[2])
        out.append(c)
    return out


# ============================================================ critters, small props
def goose_frames():
    out = []
    for f in range(2):
        c = Canvas(T, T)
        _shadow_ellipse(c, 8.5, 14.5, 6, 1.5)
        head_y = 2 if f == 0 else 4
        body = ['..ooooooo...',
                '.oWWWWWWwo..',
                'oWWWWWWwwwo.',
                'oWwwwWwwwwoo',
                '.owwwwwwwwo.',
                '..oooooooo..']
        c.pmap(2, 7, body, {'o': O, 'W': WH[3], 'w': WH[1]})
        # tail
        c.set(13, 8, O); c.set(14, 8, O); c.set(13, 9, WH[1])
        # neck + head (black neck, white chin strap: a goose)
        nx = 3
        for y in range(head_y + 3, 9):
            c.set(nx, y, O); c.set(nx + 1, y, P.CLOTH_DARK[0]); c.set(nx + 2, y, O)
        c.pmap(nx - 2, head_y, ['.ooo.', 'oDDDo', 'ooWDo', '.ooo.'],
               {'o': O, 'D': P.CLOTH_DARK[0], 'W': WH[3]})
        c.set(nx - 3, head_y + 1, P.CLOTH_DARK[1])
        # legs
        c.set(6, 13, P.CLOTH_ORANGE[1]); c.set(9, 13, P.CLOTH_ORANGE[1])
        c.set(6, 14, P.CLOTH_ORANGE[0]); c.set(9, 14, P.CLOTH_ORANGE[0])
        out.append(c)
    return out


def pigeon_frames():
    out = []
    for f in range(2):
        c = Canvas(T, T)
        _shadow_ellipse(c, 8.5, 14.5, 4.5, 1.2)
        body = ['..oooo..',
                '.oGGGgo.',
                'oGgggggo',
                'ogggggoo',
                '.oooooo.']
        c.pmap(5, 8, body, {'o': O, 'G': RK[3], 'g': RK[2]})
        c.set(12, 10, O); c.set(13, 10, O)
        hy = 5 if f == 0 else 8
        hx = 4 if f == 0 else 3
        c.pmap(hx, hy, ['.oo.', 'oGGo', 'oPGo', '.oo.'],
               {'o': O, 'G': RK[2], 'P': P.TALL_GRASS[2]})
        c.set(hx - 1, hy + 2, P.CLOTH_ORANGE[1])
        c.set(7, 13, P.CLOTH_PINK[1]); c.set(9, 13, P.CLOTH_PINK[1])
        out.append(c)
    return out


def scooter():
    """Rental e-scooter lying in the grass (transparent, detail layer)."""
    c = Canvas(T, T)
    _shadow_ellipse(c, 8.5, 12.5, 7, 1.6)
    TE = P.ROOF_TEAL
    # deck (diagonal-ish, lying flat)
    c.rect(3, 9, 9, 2, TE[2]); c.hline(3, 11, 8, O); c.hline(3, 11, 11, O)
    c.set(2, 9, O); c.set(2, 10, O); c.set(12, 9, O); c.set(12, 10, O)
    c.hline(4, 10, 9, TE[3])
    # stem lying to the right with handlebar
    for k in range(4):
        c.set(12 + k, 8 - k, O); c.set(12 + k, 9 - k, M[2])
    c.vline(14, 2, 6, O); c.vline(15, 3, 5, M[1])
    # wheels
    for wx in (3, 12):
        c.pmap(wx - 2, 10, ['.ooo.', 'odmdo', '.ooo.'], {'o': O, 'd': P.CLOTH_DARK[1], 'm': M[2]})
    c.set(8, 9, Y[2])       # little light
    return c


# ============================================================ forest edge spurs
def forest_spur(side):
    """2x3 stamp breaking a straight forest edge. side 'w': the extra tree
    pokes out WEST of an l_out column; returns (canvas 32x48) whose col 0 is
    the outside cell and col 1 replaces the l_out column. 'e' mirrors that
    for the r_out column (col 1 outside, col 0 replaces r_out)."""
    s = nature.tree_sprite()
    oy = 48 - s.h - 1
    ox = (32 - s.w) // 2
    cols, rows = 3, 3
    margin = 16
    Wd = cols * 32 + 2 * margin
    H = (rows * 2 + 1) * T
    c = Canvas(Wd, H)
    spur_x = margin - 16 if side == 'w' else margin + cols * 32 - 16
    spur_y = 16                        # half a lattice row below tree row 0
    order = []
    for r in range(rows):
        for k in range(cols):
            order.append((r * 32, margin + k * 32))
    order.append((spur_y, spur_x))
    order.sort(key=lambda t: t[0])
    for yy, xx in order:
        nature._shadow(c, xx + 17, yy + 46, 11, 2.5)
        c.blit(s, xx + ox, yy + oy)
    solid = [[c.px[y][x][3] == 255 for x in range(c.w)] for y in range(c.h)]
    fill = P.TREE[1]

    def bounded(x, y):
        lo, hi = margin, margin + cols * 32
        if not (lo <= x < hi):
            return False
        return (any(solid[y][i] for i in range(0, x)) and any(solid[y][i] for i in range(x + 1, c.w))
                and any(solid[j][x] for j in range(0, y)) and any(solid[j][x] for j in range(y + 1, c.h)))
    for y in range(c.h):
        for x in range(c.w):
            if not solid[y][x] and bounded(x, y) and y < c.h - 14:
                h = (x * 7 + y * 13) % 23
                c.px[y][x] = P.TREE[2] if h == 0 else (P.TREE[0] if h in (5, 11) else fill)
    # rows ay+1 .. ay+3 (16..64) ; columns outside + edge column
    x0 = 0 if side == 'w' else margin + cols * 32 - 16
    return c.crop(x0, 16, 32, 48)
