"""ART-S4 snow exterior art (Act 2, Ontario): code-drawn ground, ledges, ice, roads,
snow caps for existing sprites, street furniture and small props.

Everything is drawn with tools/art/palette.py colours only (no new ramps: the snow
ramp is WHITE + the blue-grey ROOF_SLATE / UI_FRAME tints, ice is GLASS + SKY), so a
rebuild of any other tileset is unaffected. Used by build_snow.py.
"""
import math

import lib  # noqa: F401  (path setup)
import palette as P
import ground
from lib import Canvas, T, hash2

O = P.OUTLINE
OS = P.OUTLINE_SOFT
SH = P.SHADOW
WH = P.WHITE
GL = P.GLASS
SK = P.SKY
SL = P.ROOF_SLATE
ST = P.STONE
RK = P.ROCK
M = P.METAL
G = P.GRASS
UF = P.UI_FRAME

# snow ramp, dark -> light (blue-grey shadow, cool grey, base, sparkle)
SN = [SL[3], WH[1], WH[2], WH[3]]
SN_DEEP = SL[2]           # deep shade / soft outline on snow
SN_BLUE = UF[3]           # blue shadow tint on snow (under caps, drift lee sides)
ICE = [GL[0], GL[1], GL[2], GL[3]]


# ================================================================ snow ground
# Tiny hand-placed marks, kept off the tile borders so every variant tiles with
# every other: 'r' wind ripple (grey dash with a sparkle above), 's' sparkle,
# 'p' pocked shadow dot.
SNOW_MARKS = {
    'r': ['.hh.', 'dd..'],
    'R': ['..hhh', 'ddd..'],
    's': ['h'],
    'p': ['h', 'd'],
    'c': ['.h.', 'hdh', '.d.'],
}
SNOW_LAYOUTS = {
    'a': [('r', 2, 3), ('s', 11, 2), ('R', 8, 10), ('p', 3, 12)],
    'b': [('R', 3, 6), ('s', 12, 4), ('s', 6, 13), ('r', 10, 12)],
    'c': [('c', 5, 4), ('r', 9, 9), ('s', 2, 12), ('s', 13, 13)],
    'd': [('s', 7, 7), ('p', 12, 12)],
}


def snow(variant='a'):
    c = Canvas(T, T, SN[2])
    for name, x, y in SNOW_LAYOUTS[variant]:
        c.pmap(x, y, SNOW_MARKS[name], {'h': SN[3], 'd': SN[1]})
    return c


_SNOW_A = snow('a')
_SNOW_D = snow('d')


def snow_px(x, y):
    return _SNOW_D.px[y % T][x % T]


def snow_footprints():
    """Snow ground with a line of old boot prints crossing it (decoration)."""
    c = snow('d')
    for k, (x, y) in enumerate(((3, 1), (7, 4), (4, 8), (8, 11), (5, 14))):
        c.pmap(x, y, ['dd', 'dd'] if k % 2 else ['dd', 'd.'], {'d': SN[1]})
        c.set(x, y - 1, SN[3])
    return c


# ================================================================ deep snow (encounters)
# Deep powder: long wind-blown crests, two to a tile, staggered by half a tile, each
# bright on top with a blue lee shadow under it (reads like tall grass, in snow).
CREST = [
    '....hhhhhh......',
    '..hhHHHHHHhh....',
    '.hHHHHHHHHHHhh..',
    'hHHHHHHHHHHHHHm.',
    'mHHHHHHHHHHHmmmm',
    'mmmmHHHHHmmmmmdd',
    'ddmmmmmmmmmmdddd',
    '.dddddddddddddd.',
]


def deep_snow(frame=0, top=False):
    """Encounter snow (`grass: true`). top=True: the patch's top row (crests rising out of
    plain snow). frame 1 moves the sparkles (slow 2-frame shimmer)."""
    base = SN_BLUE
    c = Canvas(T, T, base)
    if top:
        c = snow('d')
        for y in range(8, T):
            for x in range(T):
                c.px[y][x] = base
    lg = {'h': SN[3], 'H': SN[2], 'm': SN[1], 'd': SN[0]}
    rows = [(0, 0), (8, 8)] if top else [(-8, 8), (0, 0), (8, 8)]
    drawn = set()
    for ty, xo in rows:
        for k in (-1, 0, 1):
            ox = xo + k * 16
            for j, row in enumerate(CREST):
                for i, ch in enumerate(row):
                    if ch == '.':
                        continue
                    x, y = (ox + i) % T, ty + j
                    if 0 <= y < T and (x, y) not in drawn or (0 <= y < T and ch in 'hH'):
                        c.px[y][x] = lg[ch]
                        drawn.add((x, y))
    if top:          # soft outline where the first crests meet the plain snow
        for y in range(0, 9):
            for x in range(T):
                if (x, y) in drawn:
                    continue
                if any(((x + dx) % T, y + dy) in drawn for dx, dy in ((1, 0), (-1, 0), (0, 1))):
                    c.px[y][x] = SN_DEEP
    for (x, y) in ((6, 2), (13, 10)) if frame == 0 else ((8, 2), (11, 10)):
        if c.px[y][x] in (SN[2], SN[3]):
            c.px[y][x] = WH[3]
            c.set(x + 1, y, SN[3])
    return c


def deep_snow_tracks(frame=0):
    """Deep snow with a trail of boot holes (decoration only, same props as deep_snow)."""
    c = deep_snow(frame)
    for (x, y) in ((6, 1), (9, 5), (6, 9), (9, 13)):
        c.pmap(x, y, ['dd', 'Dd'], {'d': SN_BLUE, 'D': SN_DEEP})
    return c


# ================================================================ blob areas on snow
def _texture(kind, x, y, frame=0, var=0):
    x16, y16 = x % 16, y % 16
    if kind == 'packed':
        # trodden snow: cool grey, a few boot scuffs (dark under a lit rim), calm
        if (x16, y16) in {(3, 5), (4, 5), (11, 12), (12, 12), (9, 1)}:
            return SN[0]
        if (x16, y16) in {(3, 4), (4, 4), (11, 11), (12, 11), (9, 0), (14, 7), (6, 9)}:
            return SN[2]
        return SN[1]
    if kind == 'road':
        # ploughed asphalt: wet dark grey, two darker tyre tracks per 16 px, sparse salt
        if (x16, y16) in {(2, 3), (9, 11), (13, 6), (6, 14)}:
            return ST[2]
        if (x16, y16) in {(5, 7), (12, 2), (14, 12), (1, 10)}:
            return SL[1]
        return ST[1]
    if kind == 'ice':
        # clear ice: pale blue, one long diagonal glint per tile; var 1 one hairline crack,
        # var 2 frozen bubbles
        d = (x16 - y16) % 16
        if d == 0 and 3 <= x16 <= 8:
            return ICE[3]
        if d == 15 and 4 <= x16 <= 7:
            return SK[2]
        if var == 1 and (x16, y16) in CRACK:
            return ICE[1]
        if var == 1 and (x16, y16) in CRACK_LIT:
            return ICE[3]
        if var == 2 and (x16, y16) in {(4, 11), (11, 4), (12, 9), (5, 13)}:
            return ICE[3]
        if var == 2 and (x16, y16) in {(4, 12), (11, 5), (12, 10), (5, 14)}:
            return ICE[1]
        return ICE[2]
    if kind == 'lake':
        # lake ice: pale frozen blue under patches of wind-blown snow dust, with a long
        # dark crack crossing some tiles (var 1) and short hairlines elsewhere
        if var == 1 and (x16, y16) in LAKE_CRACK:
            return ICE[0] if (x16 + y16) % 3 else ICE[1]
        if (x16, y16) in {(12, 3), (13, 4), (13, 5), (3, 13), (4, 13)}:
            return ICE[1]
        dust = {1: (2, 6), 2: (1, 8), 3: (3, 6), 9: (9, 13), 10: (8, 15), 11: (10, 13)}
        if y16 in dust and dust[y16][0] <= x16 <= dust[y16][1]:
            return WH[2] if y16 in (2, 10) else SK[2]
        if (x16 * 7 + y16 * 3) % 41 == 0:
            return ICE[3]
        return ICE[2]
    if kind == 'water':
        return ground._water_texture(x, y, frame, var)
    if kind == 'snowfield':
        return snow_px(x, y)
    return SN[2]


CRACK = {(3, 9), (4, 9), (5, 10), (6, 10), (7, 10), (8, 11), (9, 11), (10, 12), (7, 9), (8, 8), (9, 8)}
CRACK_LIT = {(4, 8), (6, 9), (9, 10), (10, 7)}
LAKE_CRACK = {(0, 7), (1, 7), (2, 8), (3, 8), (4, 8), (5, 7), (6, 6), (7, 6), (8, 6), (9, 7), (10, 7),
              (11, 8), (12, 8), (13, 8), (14, 7), (15, 7), (6, 5), (6, 4), (11, 9), (11, 10)}


def render_area(kind, nb, frame=0, var=0):
    """One 16x16 blob piece of `kind` on SNOW (or, for `lake_hole`, on lake ice; for
    `snowfield`, snow on GRASS). Same mask, keys and layout as ground.render_area."""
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
                # the surround: snow, lake ice (holes) or grass (snowfield)
                near = m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1)
                if kind == 'snowfield':
                    col = ground.grass_px(x, y)
                    if near:
                        col = G[1]                       # wet dark grass at the melt line
                elif kind == 'water':
                    col = _texture('lake', x, y)
                    if near:
                        col = ICE[3] if m(x, y + 1) else ICE[2]   # shelf lip
                else:
                    col = snow_px(x, y)
                    if kind == 'road' and near:
                        col = SN[3]                      # ploughed bank, bright top
                    elif kind == 'lake' and near:
                        col = SN[3]
                    elif near:
                        col = SN[3] if kind in ('packed', 'ice') else SN[1]
                c.px[ty][tx] = col
                continue
            en, ew = not m(x, y - 1), not m(x - 1, y)
            es, ee = not m(x, y + 1), not m(x + 1, y)
            n2, w2 = not m(x, y - 2), not m(x - 2, y)
            s2, e2 = not m(x, y + 2), not m(x + 2, y)
            n3 = not m(x, y - 3)
            edge = en or ew or es or ee
            col = _texture(kind, x, y, frame, var)
            if kind == 'packed':
                if edge:
                    col = SN[0]
                elif n2:
                    col = SN_BLUE                      # shadow under the bank
            elif kind == 'road':
                if edge:
                    col = SN[0]                         # bank foot
                elif n2 or w2 or s2 or e2:
                    col = RK[2] if (x + y) % 3 else SN[1]   # slush
                elif n3 or not m(x - 3, y) or not m(x, y + 3) or not m(x + 3, y):
                    col = RK[1] if (x * 7 + y * 3) % 5 == 0 else RK[2] if (x + y) % 2 == 0 else ST[1]
            elif kind == 'ice':
                if edge:
                    col = SN[0]
                elif n2:
                    col = ICE[1]                        # bank shadow on the ice
                elif w2:
                    col = ICE[3]
            elif kind == 'lake':
                if edge:
                    col = SL[1] if (x + y) % 4 else RK[1]      # frozen pebble shore
                elif n2:
                    col = ICE[1]
                elif w2 or s2 or e2:
                    col = ICE[3]
            elif kind == 'water':
                if edge:
                    col = ICE[0]
                elif n2 or n3:
                    col = P.WATER[0]
            elif kind == 'snowfield':
                if edge:
                    col = SN[0]
                elif n2:
                    col = SN[3]
                elif s2 or e2:
                    col = SN[1]
            c.px[ty][tx] = col
    return c


# road markings (centre-only pieces on a `road` c tile)
def road_line(kind):
    """kind: 'h' / 'v' dashed yellow centre line, 'stop' white stop bar (h),
    'h_white' / 'v_white' dashed white lane line, 'arrow_w' / 'arrow_e' route arrows."""
    c = render_area('road', ground.named_pieces()['c'])
    Y = P.CLOTH_YELLOW
    if kind in ('h', 'h_white'):
        col = (Y[1], Y[2]) if kind == 'h' else (WH[1], WH[2])
        for x in range(2, 10):
            c.set(x, 7, col[1]); c.set(x, 8, col[0])
        for x in (5, 8):                       # slush scuffs worn into the paint
            c.set(x, 8, ST[2])
    elif kind in ('v', 'v_white'):
        col = (Y[1], Y[2]) if kind == 'v' else (WH[1], WH[2])
        for y in range(2, 10):
            c.set(7, y, col[1]); c.set(8, y, col[0])
    elif kind == 'stop':
        for y in (6, 7, 8):
            for x in range(16):
                c.set(x, y, WH[2] if y < 8 else WH[0])
    elif kind in ('arrow_w', 'arrow_e'):
        rows = ['....##......',
                '...##.......',
                '..##########',
                '..##########',
                '...##.......',
                '....##......']
        for j, r in enumerate(rows):
            if kind == 'arrow_e':
                r = r[::-1]
            for i, ch in enumerate(r):
                if ch == '#':
                    c.set(i + 2, j + 5, WH[2])
    return c


# ================================================================ ledges in snow
# cornice lip bright white over a blue-grey packed-snow / rock face (SL ramp), blue
# shadow on the snow below; the east face is in shade.
_SNOW_S = {'m': SN[2], 'L': SN[3], 'o': SL[0], 't': SN[1], 'h': SL[3], 'f': SL[2], 'd': SL[1],
           's': SN_BLUE, 'S': SN[1]}
_SNOW_E = dict(_SNOW_S, h=SL[2], f=SL[1], d=SL[1])
_SNOW_W = dict(_SNOW_S, h=SL[3], f=SL[2], d=SL[1])


def _draw_snow_map(rows, legend_for_row, mirror=False):
    c = snow('d')
    for j, row in enumerate(rows):
        if mirror:
            row = row[::-1]
        lg = legend_for_row(j)
        for i, ch in enumerate(row):
            if ch != 'g':
                c.set(i, j, lg[ch])
    return c


def snow_ledges():
    """The exterior ledge shapes (ground.LEDGE_*) redrawn in snow: bright cornice lip,
    blue-grey packed-snow face, blue shadow on the snow below. {name: (canvas, dir)}."""
    G_ = ground
    south = lambda j: _SNOW_S  # noqa: E731
    out = {
        'snow_ledge_s': (_draw_snow_map(G_.LEDGE_S, south), 'down'),
        'snow_ledge_s_end_w': (_draw_snow_map(G_.LEDGE_S_END_W, south), 'down'),
        'snow_ledge_s_end_e': (_draw_snow_map(G_.LEDGE_S_END_W, south, mirror=True), 'down'),
        'snow_ledge_w': (_draw_snow_map(G_.LEDGE_W, lambda j: _SNOW_W), 'left'),
        'snow_ledge_w_end_n': (_draw_snow_map(G_.LEDGE_W_END_N, lambda j: _SNOW_W), 'left'),
        'snow_ledge_e': (_draw_snow_map(G_.LEDGE_W, lambda j: _SNOW_E, mirror=True), 'right'),
        'snow_ledge_e_end_n': (_draw_snow_map(G_.LEDGE_W_END_N, lambda j: _SNOW_E, mirror=True), 'right'),
        'snow_ledge_corner_sw': (_draw_snow_map(G_.LEDGE_CORNER_SW, lambda j: _SNOW_W if j < 10 else _SNOW_S), 'down'),
        'snow_ledge_corner_se': (_draw_snow_map(G_.LEDGE_CORNER_SW, lambda j: _SNOW_E if j < 10 else _SNOW_S,
                                                mirror=True), 'down'),
    }
    # icicles under the cornice of the south-facing pieces (2 px drips on the face)
    for k in ('snow_ledge_s', 'snow_ledge_s_end_w', 'snow_ledge_s_end_e', 'snow_ledge_corner_sw',
              'snow_ledge_corner_se'):
        cv = out[k][0]
        for x in (3, 9, 13) if k == 'snow_ledge_s' else (8, 12):
            if k.endswith('_e') or k.endswith('_se'):
                x = 15 - x
            if cv.px[10][x] in (SL[3], SL[2], SL[1]):
                cv.set(x, 10, ICE[3]); cv.set(x, 11, ICE[2])
    return out


def snow_steps():
    rows = ['gggggggggggggggg'] * 7 + [
        'LLLLLLLLLLLLLLLL',
        'LLoDDDDDDDDDDoLL',
        'ttoEEEEEEEEEEott',
        'hfokkkkkkkkkkofd',
        'ffoDDDDDDDDDDoff',
        'dfoEEEEEEEEEEodd',
        'ddokkkkkkkkkkodd',
        'oooDDDDDDDDDDooo',
        'ssoEEEEEEEEEEoss']
    lg = dict(_SNOW_S, D=SN[3], E=SN[1], k=SN[0])
    return _draw_snow_map(rows, lambda j: lg)


# ================================================================ frozen stream
def frozen_stream(conn):
    """One-tile-wide frozen creek, by connection ('nesw' subset of joined neighbours):
    a band of blue ice 8 px wide with snowy banks; ends close in a rounded snow lip."""
    c = snow('d')
    cx0, cx1 = 4, 11              # ice band columns / rows inside the tile

    def inside(x, y):
        hor = cx0 <= y <= cx1 and (x >= cx0 or 'w' in conn) and (x <= cx1 or 'e' in conn)
        ver = cx0 <= x <= cx1 and (y >= cx0 or 'n' in conn) and (y <= cx1 or 's' in conn)
        hub = cx0 <= x <= cx1 and cx0 <= y <= cx1
        return hor and ('e' in conn or 'w' in conn) or ver and ('n' in conn or 's' in conn) or hub
    for y in range(T):
        for x in range(T):
            if not inside(x, y):
                continue
            col = ICE[2]
            if (x - y) % 7 == 0:
                col = ICE[3]
            elif (x * 5 + y * 3) % 11 == 0:
                col = ICE[1]
            c.px[y][x] = col
    for y in range(T):
        for x in range(T):
            if not inside(x, y):
                continue
            # bank edges
            if not inside(x, y - 1) and y > 0:
                c.px[y][x] = ICE[0]
                c.set(x, y - 1, SN[3])
            elif not inside(x - 1, y) and x > 0:
                c.px[y][x] = ICE[1]
                c.set(x - 1, y, SN[3])
            elif not inside(x, y + 1) and y < 15:
                c.px[y][x] = ICE[3]
                c.set(x, y + 1, SN[0])
            elif not inside(x + 1, y) and x < 15:
                c.px[y][x] = ICE[3]
                c.set(x + 1, y, SN[0])
    # a dark sliver of running water under the ice along the middle
    if conn:
        for k in range(T):
            if 'e' in conn or 'w' in conn:
                x, y = k, 8 if k % 6 < 4 else 7
                if inside(x, y) and (k + 2) % 9 < 4:
                    c.px[y][x] = ICE[0]
            if 'n' in conn or 's' in conn:
                x, y = 8 if k % 6 < 4 else 7, k
                if inside(x, y) and (k + 5) % 9 < 4:
                    c.px[y][x] = ICE[0]
    return c


# ================================================================ snow caps on sprites
def _lum(c):
    return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11


def snowcap(cv, depth=2, region=None, keep=(), icicles=False, min_run=2):
    """Lay snow on every top-facing surface of an existing sprite: an opaque pixel
    whose pixel above is empty (or outline, at the very top of a shape) becomes the
    top of a cap `depth` px deep (sparkle on the top row, cool grey under it), with a
    blue shadow pixel below the cap and an outline row on top. Only runs at least
    `min_run` px wide get snow (no snow on 1px poles). region=(x0,y0,x1,y1) limits it."""
    w, h = cv.w, cv.h
    x0, y0, x1, y1 = region or (0, 0, w, h)
    src = cv.copy()
    tops = []
    for y in range(max(1, y0), y1):
        for x in range(x0, x1):
            c = src.px[y][x]
            if c[3] != 255 or c in keep:
                continue
            above = src.px[y - 1][x]
            if above[3] == 0 or (above == O and (y < 2 or src.px[y - 2][x][3] == 0)):
                tops.append((x, y))
    top_set = set(tops)
    for x, y in tops:
        run = sum(1 for dx in range(-min_run + 1, min_run) if (x + dx, y) in top_set)
        if run < min_run:
            continue
        above = src.px[y - 1][x]
        yy = y if above[3] == 0 else y          # cap starts at the surface
        cv.set(x, yy - 1, O if src.px[y - 1][x][3] == 0 and yy - 1 >= 0 else cv.px[yy - 1][x])
        for k in range(depth):
            if yy + k >= h or src.px[yy + k][x][3] == 0:
                break
            cv.px[yy + k][x] = SN[3] if k == 0 else SN[2]
        yb = yy + depth
        if yb < h and src.px[yb][x][3] == 255:
            cv.px[yb][x] = SN_BLUE if icicles is False else SN_BLUE
    # the outline row above caps: re-ink the whole new silhouette top
    for x, y in tops:
        if y - 1 >= 0 and cv.px[y - 1][x][3] == 0:
            pass
    _outline_tops(cv)
    return cv


def _outline_tops(cv):
    """Re-ink: any empty pixel directly above a snow pixel becomes outline."""
    for y in range(1, cv.h):
        for x in range(cv.w):
            if cv.px[y][x] in (SN[3],) and cv.px[y - 1][x][3] == 0:
                cv.px[y - 1][x] = SL[1]


# ================================================================ winter foliage
_GREEN_TO_WINTER = {P.TREE[4]: SN[3], P.TREE[3]: SN[2], P.TREE[2]: P.TREE[1], P.TREE[1]: P.TREE[0],
                    P.TREE[0]: P.TREE[0]}


def winterize_foliage(cv, snow_on_lit=True, darken=True):
    """Evergreen in winter: the sunlit leaf highlights become snow lumps (top-left lit
    clusters read as snow lying on them), the rest of the foliage goes one step darker
    and bluer. Trunks, outline and everything else stay."""
    for y in range(cv.h):
        for x in range(cv.w):
            c = cv.px[y][x]
            if c == P.TREE[4] or c == P.TREE[3]:
                if snow_on_lit:
                    cv.px[y][x] = SN[3] if c == P.TREE[4] else SN[2]
            elif darken and c in (P.TREE[2], P.TREE[1]):
                cv.px[y][x] = P.TREE[1] if c == P.TREE[2] else P.TREE[0]
    # snow lumps get a blue-grey underside where they sit on the needles
    for y in range(cv.h - 1, 0, -1):
        for x in range(cv.w):
            if cv.px[y][x] in (P.TREE[1], P.TREE[0]) and cv.px[y - 1][x] in (SN[2], SN[3]):
                if y + 1 < cv.h and cv.px[y + 1][x] in (P.TREE[1], P.TREE[0]):
                    cv.px[y][x] = SN_BLUE if (x + y) % 2 else SN[0]
    return cv


def frost_hedge(cv):
    """Clipped hedge under snow: the top face (lighter rows) is snow, the front stays
    dark green with a frosted rim."""
    winterize_foliage(cv)
    return cv


# ================================================================ small props (code)
def _shadow_ellipse(c, cx, cy, rx, ry):
    for x, y in c.ellipse_mask(cx, cy, rx, ry):
        c.put(x, y, SH)


def snowman(variant=0):
    """1x2 snowman. variant 0: coal buttons, orange carrot, red scarf, black hat;
    variant 1: a smaller lopsided one with a blue toque, stick arms and a green scarf."""
    c = Canvas(T, 2 * T)
    _shadow_ellipse(c, 8.5, 30.5, 7, 1.6)

    def ball(cx, cy, r):
        for x, y in c.ellipse_mask(cx, cy, r, r * 0.92):
            dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / r
            s = -(dx * 0.6 + dy * 0.8)
            col = SN[3] if s > 0.45 else SN[2] if s > -0.2 else SN[1] if s > -0.6 else SN[0]
            c.set(x, y, col)
    if variant == 0:
        ball(8, 25, 6.2)
        ball(8, 16.5, 4.7)
        ball(8, 9.5, 3.6)
        scarf, hat = P.CLOTH_RED, P.CLOTH_DARK
    else:
        ball(8, 25.5, 5.6)
        ball(7.5, 17.5, 4.2)
        ball(8, 11, 3.3)
        scarf, hat = P.CLOTH_GREEN, P.CLOTH_BLUE
    c.outline(O)
    if variant == 0:
        # top hat
        c.rect(5, 2, 7, 1, O); c.rect(6, 1, 5, 5, O)
        c.rect(7, 2, 3, 3, hat[1]); c.set(7, 2, hat[2])
        c.rect(4, 6, 9, 1, O); c.hline(5, 11, 6, hat[1])
        c.hline(6, 10, 5, P.CLOTH_RED[1])
        eyes, nose_y = (6, 9), 10
    else:
        # toque with a pompom
        c.pmap(5, 4, ['..ooo..', '.obbbo.', 'obbBbbo', 'owwwwwo'],
               {'o': O, 'b': hat[1], 'B': hat[2], 'w': WH[2]})
        c.set(8, 3, WH[3]); c.set(7, 3, O); c.set(9, 3, O); c.set(8, 2, O)
        eyes, nose_y = (7, 10), 11
    c.set(eyes[0], nose_y - 1, O); c.set(eyes[1], nose_y - 1, O)
    c.set(8, nose_y, P.CLOTH_ORANGE[1]); c.set(9, nose_y, P.CLOTH_ORANGE[2])
    if variant == 0:
        c.set(10, nose_y, P.CLOTH_ORANGE[1])
    # scarf
    sy = 13 if variant == 0 else 14
    for x in range(4, 13):
        if c.px[sy][x][3] == 255 and c.px[sy][x] != O:
            c.set(x, sy, scarf[1]); c.set(x, sy + 1, scarf[0] if x % 2 else scarf[1])
    c.rect(10, sy + 1, 2, 4, scarf[1]); c.set(11, sy + 4, scarf[0]); c.vline(12, sy + 1, sy + 4, O)
    # coal buttons
    for y in ((17, 20, 23) if variant == 0 else (18, 22)):
        c.set(8, y, CD0)
    if variant == 1:     # stick arms
        for i in range(4):
            c.set(3 - i, 16 - i, P.TRUNK[0]); c.set(12 + i, 16 - i // 2, P.TRUNK[0])
        c.set(0, 12, P.TRUNK[1]); c.set(15, 13, P.TRUNK[1])
    return c


CD0 = P.CLOTH_DARK[0]


def hydrant():
    """Red fire hydrant with a snow cap and a yellow-ringed top, 1x1, solid."""
    c = Canvas(T, T)
    R = P.CLOTH_RED
    _shadow_ellipse(c, 8.5, 14.5, 4.5, 1.3)
    c.pmap(4, 1, ['..ooooo..',
                  '.osssssO.',
                  '.oSSSSSo.',
                  '.oyyyYyo.',
                  '.orrRrro.',
                  'oorrRrroo',
                  'orrrRrrro',
                  'ooorRrooo',
                  '..orRrro.',
                  '..orrrro.',
                  '..orrrro.',
                  '.oyyyyyyo',
                  '.ooooooo.'],
           {'o': O, 'O': SL[1], 's': SN[3], 'S': SN[1], 'y': P.CLOTH_YELLOW[1], 'Y': P.CLOTH_YELLOW[2],
            'r': R[1], 'R': R[2]})
    c.set(5, 6, M[3]); c.set(11, 6, M[3])
    c.set(10, 9, R[0]); c.set(10, 10, R[0])
    return c


def salt_box():
    """Yellow municipal sand-and-salt bin with a snowy lid, 1x1, solid."""
    c = Canvas(T, T)
    Y = P.CLOTH_YELLOW
    _shadow_ellipse(c, 8.5, 14.5, 7, 1.4)
    c.pmap(1, 2, ['.ooooooooooooo.',
                  'osssssssssssssO',
                  'oSSSSSSSSSSSSSo',
                  'oYYYYYYYYYYYYYo',
                  'oyyyyyyyyyyyyyo',
                  'oyyywwwwwwwyyyo',
                  'oyyywkkwkkwyyyo',
                  'oyyywwwwwwwyyyo',
                  'oyyyyyyyyyyyyyo',
                  'odyyyyyyyyyyydo',
                  'oddddddddddddd o'[:15],
                  '.ooooooooooooo.'],
           {'o': O, 'O': SL[1], 's': SN[3], 'S': SN[1], 'Y': Y[2], 'y': Y[1], 'd': Y[0],
            'w': WH[2], 'k': P.CLOTH_DARK[1]})
    return c


def snowdrift(size=1):
    """Wind-sculpted drift: 1x1 (size 1) or a long 2x1 (size 2). Solid; detail layer."""
    w = T * size
    c = Canvas(w, T)
    cx, ry = w / 2, 5.5
    rx = w / 2 - 1
    for x, y in c.ellipse_mask(cx, 11, rx, ry):
        if y > 14:
            continue
        dx = (x + 0.5 - cx) / rx
        dy = (y + 0.5 - 11) / ry
        s = -(dx * 0.75 + dy * 0.65)
        col = SN[3] if s > 0.35 else SN[2] if s > -0.25 else SN[1]
        c.set(x, y, col)
    # a second crest on the long drift
    if size == 2:
        for x, y in c.ellipse_mask(9, 9.5, 6, 4.2):
            dx, dy = (x + 0.5 - 9) / 6, (y + 0.5 - 9.5) / 4.2
            s = -(dx * 0.75 + dy * 0.65)
            c.set(x, y, SN[3] if s > 0.3 else SN[2] if s > -0.3 else SN[1])
    for x in range(w):
        for y in range(T - 1, 0, -1):
            if c.px[y][x][3] == 255:
                c.px[y][x] = SN_BLUE
                break
    c.outline(SL[1])
    for x in range(1, w - 1):
        c.put(x, 15, SH)
    return c


def ice_block():
    """A pushable cube of clear ice (1x1, solid): bright top face, glassy front with
    a frosted core and glints."""
    c = Canvas(T, T)
    _shadow_ellipse(c, 8.5, 15, 7.5, 1.2)
    c.rect(1, 1, 14, 14, O)
    c.rect(2, 2, 12, 4, ICE[3])               # top face
    c.hline(2, 13, 2, WH[3])
    c.rect(2, 6, 12, 8, ICE[2])               # front face
    c.hline(2, 13, 6, SK[2])
    c.rect(5, 8, 6, 4, ICE[1])                # frosted core
    c.rect(6, 9, 4, 2, SK[1])
    for (x, y) in ((3, 7), (4, 8), (3, 9), (12, 11), (11, 12)):
        c.set(x, y, WH[3])
    c.vline(13, 7, 13, ICE[1]); c.hline(2, 13, 13, ICE[1])
    return c


def boulder_snow():
    """A round push-boulder (Strength-style) with a snow cap and two scuff marks, 1x1."""
    c = Canvas(T, T)
    _shadow_ellipse(c, 8.5, 14.5, 7, 1.5)
    for x, y in c.ellipse_mask(8, 8.5, 6.8, 6.2):
        dx, dy = (x + 0.5 - 8) / 6.8, (y + 0.5 - 8.5) / 6.2
        s = -(dx * 0.62 + dy * 0.78)
        c.set(x, y, RK[3] if s > 0.5 else RK[2] if s > 0.0 else RK[1] if s > -0.5 else RK[0])
    c.outline(O)
    # cracks
    c.set(9, 9, RK[0]); c.set(10, 10, RK[0]); c.set(10, 11, RK[0]); c.set(5, 11, RK[0]); c.set(6, 12, RK[0])
    snowcap(c, depth=2)
    return c


def hockey_net():
    """Red-framed hockey goal seen from the front (2x1, solid): white mesh, red posts."""
    c = Canvas(2 * T, T)
    R = P.CLOTH_RED
    _shadow_ellipse(c, 16.5, 14.5, 13, 1.4)
    # frame
    c.rect(4, 2, 24, 2, R[1]); c.hline(4, 27, 2, R[2])
    c.rect(4, 2, 2, 12, R[1]); c.rect(26, 2, 2, 12, R[1])
    c.vline(4, 2, 13, R[2])
    # mesh
    for y in range(4, 14):
        for x in range(6, 26):
            on = (x + y) % 3 == 0 or (x - y) % 3 == 0
            c.set(x, y, WH[2] if on else WH[0] if y > 9 else (M[2] if on else None))
    for y in range(4, 14):
        for x in range(6, 26):
            if (x + y) % 3 and (x - y) % 3:
                c.set(x, y, SL[1] if y > 6 else SL[2])
    c.hline(4, 27, 13, R[0])
    c.frame(3, 1, 26, 14, O)
    return c


def chimney_smoke(frame):
    """Over-layer 1x1: two soft smoke puffs drifting up-right (2 frames). Put it in the
    cell directly above a chimney top."""
    c = Canvas(T, T)
    puffs = [(5, 13.5, 2.4), (8, 8.5, 3.2), (11, 3.5, 2.4)] if frame == 0 else \
            [(6, 12.5, 2.6), (9, 7, 3.0), (12, 2.5, 2.0)]
    # grey wood smoke (reads over snow and roofs alike), lit top-left, soft outline
    for cx, cy, r in puffs:
        for x, y in c.ellipse_mask(cx, cy, r, r * 0.85):
            dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / r
            c.set(x, y, WH[1] if -(dx * 0.6 + dy * 0.8) > 0.3 else ST[3])
    for cx, cy, r in puffs:
        for x, y in c.ellipse_mask(cx, cy, r, r * 0.85):
            dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / r
            if dx * dx + dy * dy > 0.55 and dy > 0.1:
                c.set(x, y, ST[2])
    c.outline(SL[2])
    return c


# ================================================================ rink
RINK_LINES = {'red': P.CLOTH_RED, 'blue': P.CLOTH_BLUE}


def rink_ice(kind='plain'):
    """Outdoor rink surface (ground layer, ice: true). kind: plain, red_h (centre line),
    blue_h (blue line), red_v, blue_v, dot (face-off dot), crease (blue goal crease arc, south)."""
    c = Canvas(T, T, SK[2])
    for (x, y) in ((3, 4), (4, 4), (5, 4), (11, 12), (12, 12), (9, 2)):
        c.set(x, y, WH[3])                     # gloss
    for (x, y) in ((6, 9), (7, 9), (14, 6), (1, 14), (2, 14)):
        c.set(x, y, ICE[2])                     # skate scratches
    if kind in ('red_h', 'blue_h'):
        r = RINK_LINES[kind[:-2]]
        for x in range(T):
            c.set(x, 6, r[1]); c.set(x, 7, r[1]); c.set(x, 8, r[2] if kind == 'red_h' else r[1])
            c.set(x, 9, r[0] if x % 4 == 0 else r[1])
    if kind in ('red_v', 'blue_v'):
        r = RINK_LINES[kind[:-2]]
        for y in range(T):
            for x in (6, 7, 8, 9):
                c.set(x, y, r[1])
            c.set(6, y, r[2])
    if kind == 'dot':
        R = P.CLOTH_RED
        for x, y in c.ellipse_mask(8, 8, 3, 3):
            c.set(x, y, R[1])
        c.set(7, 6, R[2])
    if kind == 'crease':
        B = P.CLOTH_BLUE
        for x, y in c.ellipse_mask(8, 0, 7, 9):
            c.set(x, y, P.WATER[2])
        for x, y in c.ellipse_mask(8, 0, 7, 9):
            if any(not ((xx, yy) in set(c.ellipse_mask(8, 0, 7, 9))) for xx, yy in ((x + 1, y), (x - 1, y), (x, y + 1))):
                c.set(x, y, P.CLOTH_RED[1])
        _ = B
    return c


def rink_board(conn):
    """Rink boards seen in 3/4 (white boards, yellow kick plate, red cap rail), by
    connection like fences ('nesw' subset). Solid, detail layer."""
    c = Canvas(T, T)
    R = P.CLOTH_RED
    Y = P.CLOTH_YELLOW
    hor = 'e' in conn or 'w' in conn or not conn
    ver = 'n' in conn or 's' in conn
    x0 = 0 if 'w' in conn else 5
    x1 = 15 if 'e' in conn else 10
    if hor:
        # board face rows 4..13: cap 3-4, white 5-11, yellow kick 12-13
        for x in range(x0, x1 + 1):
            c.set(x, 3, O); c.set(x, 4, R[1]); c.set(x, 5, R[0])
            for y in range(6, 12):
                c.set(x, y, WH[2] if y < 10 else WH[1])
            c.set(x, 12, Y[1]); c.set(x, 13, Y[0]); c.set(x, 14, O)
            c.put(x, 15, SH)
        for x in range(x0, x1 + 1, 8):            # board seams
            for y in range(6, 12):
                c.set(x, y, WH[0])
        # a puck mark and a scuff
        c.set((x0 + 5) % 16, 10, CD0)
        if 'w' not in conn:
            c.vline(x0, 3, 14, O)
        if 'e' not in conn:
            c.vline(x1, 3, 14, O)
    if ver:
        y0 = 0 if 'n' in conn else 3
        y1 = 15 if 's' in conn else 14
        for y in range(y0, y1 + 1):
            c.set(5, y, O); c.set(6, y, R[1]); c.set(7, y, WH[3]); c.set(8, y, WH[2])
            c.set(9, y, WH[1]); c.set(10, y, O)
            c.put(11, y, SH)
        if 'n' not in conn:
            c.hline(5, 10, y0, O)
    return c


# ================================================================ street furniture (code)
def road_sign_401(kind):
    """Highway signs. 'shield': a 1x2 post with a white crowned route shield reading 401;
    'guide': a 3x2 green overhead-style guide board on two posts: 401 WEST / WATERLOO."""
    import stage2
    if kind == 'shield':
        c = Canvas(T, 2 * T)
        c.rect(7, 13, 2, 18, M[1]); c.vline(7, 13, 30, M[2])
        c.rect(6, 30, 4, 1, M[0])
        c.pmap(1, 0, ['.o.o.o.o.o.o.',
                      'oyoyoyoyoyoyo',
                      'oyyyyyyyyyyyo',
                      'owwwwwwwwwwwo',
                      'owwwwwwwwwwwo',
                      'owwwwwwwwwwwo',
                      'owwwwwwwwwwwo',
                      'owwwwwwwwwwwo',
                      'owwwwwwwwwwwo',
                      '.owwwwwwwwwo.',
                      '..owwwwwwwo..',
                      '...owwwwwo...',
                      '....ooooo....'],
               {'o': O, 'y': P.CLOTH_YELLOW[1], 'w': WH[3]})
        stage2.text3(c, 2, 4, '401', P.CLOTH_DARK[0])
        snowcap(c, depth=1, region=(0, 0, 16, 3))
        for x in range(5, 12):
            c.put(x, 31, SH)
        return c
    c = Canvas(3 * T, 2 * T)
    GR = P.CLOTH_GREEN
    for px_ in (6, 40):
        c.rect(px_, 21, 2, 10, M[1]); c.vline(px_, 21, 30, M[2])
        c.rect(px_ - 1, 30, 4, 1, M[0])
    c.rect(1, 1, 46, 21, O)
    c.rect(2, 2, 44, 19, GR[0])
    c.frame(3, 3, 42, 17, WH[2])
    # white route shield reading 401, then WEST, then the destination
    c.pmap(5, 4, ['wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww',
                  'wwwwwwwwwwwww', 'wwwwwwwwwwwww', '.wwwwwwwwwww.', '..wwwwwwwww..'], {'w': WH[3]})
    stage2.text3(c, 6, 5, '401', P.CLOTH_DARK[0])
    stage2.text3(c, 22, 6, 'WEST', WH[3])
    stage2.text3(c, 8, 13, 'WATERLOO', WH[3])
    snowcap(c, depth=2, region=(0, 0, 48, 4))
    for x in range(2, 46):
        c.put(x, 31, SH)
    return c


def frost_grass(frame=0, top=False):
    """Frozen tall grass poking out of the snow (`grass: true`, 2-frame sway like
    tall_grass): the exterior tall_grass clumps with snow-loaded tips on blue snow."""
    c = ground.tall_grass(frame, top)
    m = {P.TALL_GRASS[3]: SN[3], P.TALL_GRASS[2]: P.TREE[2], P.TALL_GRASS[1]: P.TREE[1],
         P.TREE[0]: SN_BLUE}
    g = ground.grass('d')
    s = snow('d')
    for y in range(T):
        for x in range(T):
            c0 = c.px[y][x]
            if top and y < 7 and c0 == g.px[y][x]:
                c.px[y][x] = s.px[y][x]
            elif c0 in m:
                c.px[y][x] = m[c0]
    if top:      # tips standing against plain snow get a dark-green outline
        for y in range(0, 7):
            for x in range(T):
                if c.px[y][x] == SN_BLUE:
                    c.px[y][x] = P.TREE[0]
    return c
