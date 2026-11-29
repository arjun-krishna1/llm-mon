"""ART-S3 interior pieces (stage 3 critique, docs/reviews/STAGE3_CRITIQUE.md A-5, A-7, A-10, §10):
the SFO gate window strip with the cargo freighter outside, podium, press camera on a
tripod, balloon arch and terminal TV; library shelves by meaning (water / food / birds);
the Route 237 culvert set (concrete wall theme, wet floor, pipe mouth, grate with a light
shaft, valve wheel open / shut, numbered floor plates 1-4).

build(sh, st, g) is called at the very end of build.build(), after stage3.build, so no
existing tile id moves (append-only). Everything is drawn in code except the freighter
seen through the gate window, which is the exterior2 freighter's generated source
(tools/art/gen/raw/ext2_freighter_closed.png) pixelized small and snapped to the palette.
"""
import os

from cv import T, Cv, O, OS, SH, P
import structure as S
import stage2 as S2
import stage3 as S3

W = P.WOOD
WH = P.WHITE
M = P.METAL
CD = P.CLOTH_DARK
Y = P.CLOTH_YELLOW
SKY = P.SKY
ST = P.STONE
RK = P.ROCK
TE = P.ROOF_TEAL
WA = P.WATER
GL = P.GLASS
RED = P.CLOTH_RED
GR = P.CLOTH_GREEN

RAW = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'gen', 'raw')


# ================================================================ SFO gate
GW_H = 48


def _gate_bg(c, x0, w, frame=0):
    """One stretch of the gate window: cap, glass with sky, far terminal, apron, sill."""
    S2._cap(c, WH)                        # rows 0-3 (only on the first 16 px column set)
    for x in range(x0, x0 + w):
        c.px(x, 0, O); c.px(x, 1, WH[2]); c.px(x, 2, WH[1]); c.px(x, 3, O)
        c.px(x, 4, M[1]); c.px(x, 5, M[2])                       # head frame
        for y in range(6, 39):
            col = SKY[0] if y < 13 else SKY[1] if y < 22 else SKY[2]
            if y >= 26:
                col = RK[2] if y < 29 else RK[1]                 # apron, far to near
            c.px(x, y, col)
        # far horizon: low terminal and hangar roofs at rows 22-25
        hh = 22 + ((x // 7) % 3 == 0) + ((x // 11) % 2)
        for y in range(hh, 26):
            c.px(x, y, P.ROOF_SLATE[3] if y == hh else P.ROOF_SLATE[2])
        if x % 9 == 4:
            c.px(x, 25, Y[2])                                    # runway edge lights
        c.px(x, 33, Y[1] if (x // 3) % 2 == 0 else RK[1])       # dashed taxi line
        # glass glints
        if (x + 3) % 16 in (3, 4):
            c.px(x, 9 + ((x + 3) % 16 - 3), WH[3])
        c.px(x, 39, M[3]); c.px(x, 40, M[2]); c.px(x, 41, OS)   # sill
        c.px(x, 42, WH[2]); c.px(x, 43, WH[2]); c.px(x, 44, WH[1])
        c.px(x, 45, M[1]); c.px(x, 46, M[0]); c.px(x, 47, O)
    # mullions every 16 px
    for x in range(x0, x0 + w, 16):
        c.vl(x, 6, 38, M[2]); c.vl(x + 1, 6, 38, M[3])
    c.hl(x0, x0 + w - 1, 6, M[0])                                # shadow under the head


def gate_window(kind):
    """kind: 'l', 'm', 'r' (1x3, tileable middle) or 'plane' (4x3: the freighter outside)."""
    w = 4 * T if kind == 'plane' else T
    c = Cv(w, GW_H)
    _gate_bg(c, 0, w)
    if kind == 'l':
        c.vl(0, 0, 47, O); c.vl(1, 4, 44, M[3]); c.vl(2, 4, 44, M[1])
    if kind == 'r':
        c.vl(15, 0, 47, O); c.vl(14, 4, 44, M[0]); c.vl(13, 4, 44, M[1])
    if kind == 'plane':
        spr = freighter_small(58)
        if spr is not None:
            px = spr.load()
            ox, oy = (w - spr.width) // 2 + 2, 37 - spr.height
            for y in range(spr.height):
                for x in range(spr.width):
                    col = px[x, y]
                    if col[3] and 6 < oy + y < 39 and 2 < ox + x < w - 1:
                        c.px(ox + x, oy + y, col)
            for x in range(ox + 6, ox + spr.width - 6):          # its shadow on the apron
                if c.get(x, 37) in (RK[1], RK[2], Y[1]):
                    c.px(x, 37, RK[0])
        for x in range(0, w, 16):                                # mullions in front of it
            c.vl(x, 6, 38, M[2]); c.vl(x + 1, 6, 38, M[3])
    return c


def freighter_small(width):
    path = os.path.join(RAW, 'ext2_freighter_closed.png')
    if not os.path.exists(path):
        return None
    from gen.pixelize import pixelize      # tools/art is on sys.path (cv.py)
    return pixelize(path, width=width, colors=20)


def podium():
    """1x2 lectern: navy front with the Scorewell gold ring, a microphone on a stalk."""
    c = Cv(T, 2 * T)
    N = P.UI_FRAME
    c.blit(3, 1, ['...o....',
                  '..oko...',
                  '...o....',
                  '...o....'], {'o': O, 'k': CD[2]})
    c.rect(1, 6, 14, 3, W[3]); c.hl(1, 14, 6, W[4]); c.hl(1, 14, 8, W[1])     # slanted top
    c.frame(0, 5, 16, 5, O)
    c.rect(2, 10, 12, 19, N[1]); c.vl(2, 10, 28, N[2]); c.vl(13, 10, 28, N[0])
    c.frame(1, 9, 14, 21, O)
    c.ellipse_ring(7.5, 17.5, 3.5, 3.5, Y[1])                                  # gold ring mark
    for i, hgt in enumerate((1, 2, 3)):
        c.vl(6 + i, 19 - hgt, 19, Y[2])
    c.rect(1, 29, 14, 2, N[0])
    c.hl(2, 13, 31, SH)
    return c


def camera(frame):
    """1x2 press camera on a tripod, seen from behind-left, lens to the north; the red
    tally light blinks (frame 1 off)."""
    c = Cv(T, 2 * T)
    c.blit(2, 2, ['oooooooooo..',
                  'okkkkkkkkoo.',
                  'okggggggkkoo',
                  'okgwwwwgkkko',
                  'okgwwwwgkkko',
                  'okggggggkkoo',
                  'okkkkkkkkoo.',
                  'oooooooooo..'],
           {'o': O, 'k': CD[1], 'g': CD[2], 'w': M[2]})          # viewfinder screen
    c.rect(6, 0, 4, 2, CD[0]); c.frame(5, 0, 6, 3, O)            # top handle
    c.px(11, 3, RED[2] if frame == 0 else CD[0])                 # tally
    # head + legs
    c.rect(7, 10, 2, 4, M[1]); c.vl(7, 10, 13, M[2])
    for (x0, x1) in ((7, 2), (8, 13)):
        for i in range(16):
            x = round(x0 + (x1 - x0) * i / 15)
            c.px(x, 14 + i, M[1]); c.px(x + (1 if x1 > x0 else -1), 14 + i, O)
    c.vl(8, 14, 27, M[2]); c.vl(9, 14, 27, O)
    for x in (2, 8, 13):
        c.px(x, 30, SH)
    return c


def balloon_arch():
    """4x3 balloon arch (gold / white / teal), crown and side columns in over, the two
    weighted bases solid; walk through the middle."""
    c = Cv(4 * T, 3 * T)
    cols = [(Y[0], Y[1], Y[2]), (WH[1], WH[2], WH[3]), (TE[1], TE[2], TE[3])]
    import math
    pts = []
    for i in range(23):
        t = math.pi * i / 22
        pts.append((31.5 - 26 * math.cos(t), 40 - 34 * math.sin(t)))
    for k, (x, y) in enumerate(pts):
        r = cols[k % 3]
        c.ellipse(x, y, 3.2, 3.2, r[1])
        c.px(int(x) - 1, int(y) - 1, r[2]); c.px(int(x), int(y) - 2, r[2])
    c.outline_alpha(O)
    # shading pass: lower-right pixel of each balloon darker
    for k, (x, y) in enumerate(pts):
        r = cols[k % 3]
        c.px(int(x) + 2, int(y) + 1, r[0]); c.px(int(x) + 1, int(y) + 2, r[0])
    for bx in (2, 55):                                          # weights
        c.rect(bx, 43, 7, 4, CD[1]); c.hl(bx, bx + 6, 43, CD[2]); c.frame(bx - 1, 42, 9, 6, O)
    return c


def terminal_tv(frame):
    """2x1 wall-mounted terminal TV (wall face, upper row): a news ticker scrolls and a
    little plane icon climbs the screen."""
    c = Cv(2 * T, T)
    c.rect(1, 1, 30, 13, CD[1]); c.frame(0, 0, 32, 15, O)
    c.hl(1, 30, 1, CD[2])
    c.rect(3, 3, 26, 8, GL[1]); c.rect(3, 3, 26, 3, GL[2])     # screen: sky
    ox = 6 + frame * 8
    c.blit(ox, 5, ['.w...', 'wwwww', '..w..'], {'w': WH[3]})    # plane icon
    c.rect(3, 10, 26, 2, RED[1])                                 # ticker bar
    for x in range(4 + (frame * 3) % 4, 28, 4):
        c.px(x, 10, WH[3]); c.px(x + 1, 10, WH[3])
    c.vl(15, 14, 15, M[1]); c.vl(16, 14, 15, M[0])              # bracket
    return c


# ================================================================ library by meaning
THEMES = {
    'water': [P.CLOTH_BLUE, P.WATER, P.GLASS, P.ROOF_TEAL, P.ROOF_BLUE, P.CLOTH_BLUE],
    'food': [P.CLOTH_RED, P.CLOTH_ORANGE, P.CLOTH_YELLOW, P.ROOF_RED, P.ROOF_ORANGE, P.CLOTH_RED],
    'birds': [P.CLOTH_GREEN, P.TREE[1:4], P.GRASS, P.CLOTH_GREEN, P.TALL_GRASS[1:4], P.TREE[2:5]],
}
ICONS = {   # 7x6 icons on a cream plate
    'water': (['...b...', '..bbb..', '.bbwbb.', '.bbbbb.', '..bbb..', '.......'],
              {'b': P.CLOTH_BLUE[1], 'w': WH[3]}),
    'food': (['...g...', '..rrg..', '.rrwrr.', '.rrrrr.', '..rrr..', '.......'],
             {'r': RED[1], 'g': GR[1], 'w': WH[3]}),
    'birds': (['.......', '.gg....', 'kgggg..', '..gggg.', '...ggg.', '...y.y.'],
              {'g': GR[1], 'k': Y[1], 'y': Y[0]}),
}


def themed_shelf(theme, width):
    old = S3.BOOKS
    S3.BOOKS = tuple(tuple(r[:3]) for r in THEMES[theme])
    try:
        c = S3.shelf(width, False, seed=width + 3 * len(theme))
    finally:
        S3.BOOKS = old
    # icon plate on the front of the top board, centred
    rows, leg = ICONS[theme]
    px0 = (width * T - 9) // 2
    c.rect(px0, 0, 9, 8, P.UI_PAPER[2]); c.frame(px0, 0, 9, 8, O)
    c.blit(px0 + 1, 1, rows, leg)
    return c


# ================================================================ culvert
CON = [(92, 88, 104, 255), (120, 116, 128, 255), (168, 164, 174, 255), (212, 210, 216, 255)]


def culvert_wall(c):
    """Cast concrete: form-tie holes, a damp stain band, a rust streak, a wet foot."""
    S2._cap(c, [CON[0], CON[1], CON[2]])
    c.rect(0, 4, 16, 24, CON[2])
    c.hl(0, 15, 4, CON[1])
    c.vl(15, 4, 27, CON[1]); c.vl(0, 4, 27, CON[3])             # pour joint
    c.hl(0, 15, 15, CON[1]); c.hl(0, 15, 16, CON[3])            # lift line
    for (x, y) in ((4, 9), (11, 9), (4, 21), (11, 21)):          # form-tie holes
        c.px(x, y, CON[0]); c.px(x + 1, y, CON[1])
    for x in range(16):                                         # damp band
        for y in range(23, 28):
            if (x * 3 + y) % 4 != 0:
                c.px(x, y, CON[1] if y > 24 else c.get(x, y))
    c.vl(8, 5, 12, P.CLOTH_ORANGE[0]); c.px(8, 13, RK[1])        # rust streak
    S2._base(c, [WA[0], CON[0]])


def culvert_floor(alt=False):
    """Wet concrete: dark slab, puddle sheen, a seam."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, CON[1])
    c.hl(0, 15, 15, CON[0]); c.vl(15, 0, 15, CON[0])
    pud = [(2, 4), (8, 10)] if not alt else [(1, 10), (9, 3)]
    shape = ['.wwww..', 'wwwwwww', '.wwwww.']                   # an irregular wet patch
    for (x, y) in pud:
        for j, row in enumerate(shape):
            for i, ch in enumerate(row):
                if ch == 'w':
                    c.px(x + i, y + j, CON[0])
        c.hl(x + 1, x + 3, y, WA[0]); c.px(x + 5, y + 1, WA[0])  # sheen
    for (x, y) in ((6, 2), (12, 7), (2, 9), (13, 13)):
        c.px(x, y, CON[2])
    return c


def pipe_mouth(frame):
    """2x2 wall-face piece: a big round outfall pipe in the concrete with a trickle of
    water running out over the lip (3 frames)."""
    c = Cv(2 * T, 2 * T)
    for x in range(0, 32, 16):
        t = Cv(T, 2 * T)
        culvert_wall(t)
        c.paste(t, x, 0)
    c.ellipse(15.5, 14, 11, 10, CON[3])                         # collar
    c.ellipse(15.5, 14, 9, 8, CON[0])                           # pipe interior
    c.ellipse(15.5, 15, 7, 6, CD[0])
    c.ellipse_ring(15.5, 14, 11, 10, O)
    c.hl(8, 23, 5, CON[3])
    for y in range(20, 30):                                      # trickle
        for x in (14, 15, 16, 17):
            if (y + frame * 2 + x) % 5 != 0:
                c.px(x, y, WA[1] if (x + y + frame) % 3 else WA[3])
    c.hl(12, 19, 30, WA[2]); c.hl(11, 20, 31, WA[1])
    return c


def grate(shaft):
    """1x2: a floor grate (row 1); with shaft=True a column of daylight falls on it from
    a street grating above (row 0 over, row 1 the lit grate) - dithered, opaque pixels."""
    c = Cv(T, 2 * T)
    g = culvert_floor()
    c.paste(g, 0, T)
    c.rect(2, T + 2, 12, 12, CD[0]); c.frame(1, T + 1, 14, 14, M[1])
    for x in range(3, 13, 2):
        c.vl(x, T + 3, T + 12, M[2] if shaft else M[1])
    if shaft:
        # a pale pool round the grate and bright bars; above it (over layer) thin dashed
        # rays falling at a slight slant - sparse, so whoever walks under stays visible
        for y in range(T, 2 * T):
            for x in range(16):
                if c.get(x, y) in (CON[1], CON[0]) and abs(x - 7.5) + abs(y - T - 7.5) * 0.8 < 9:
                    c.px(x, y, CON[3] if (x + y) % 2 else CON[2])
        c.rect(2, T + 2, 12, 12, CD[0]); c.frame(1, T + 1, 14, 14, M[2])
        for x in range(3, 13, 2):
            c.vl(x, T + 3, T + 12, WH[3])
        for k, x0 in enumerate((3, 6, 9, 12)):
            for y in range(0, T + 1):
                if (y + 3 * k) % 4 != 3:
                    x = x0 + (y < 6) * 0 - (y // 8)
                    c.px(x, y, Y[2] if (y + k) % 3 else P.UI_PAPER[2])
    return c


def valve(open_):
    """1x1 wall valve: a pipe stub with a handwheel; shut = red wheel, spokes +, red tag;
    open = the wheel turned 45 degrees (spokes x), green tag. Place on the wall's lower row."""
    c = Cv(T, T)
    c.rect(6, 12, 4, 4, M[1]); c.vl(6, 12, 15, M[2]); c.vl(9, 12, 15, M[0])   # stem into the wall
    col = RED if not open_ else GR
    c.ellipse_ring(7.5, 7.5, 6, 6, col[1])
    c.ellipse_ring(7.5, 7.5, 5, 5, col[0])
    if not open_:
        c.hl(3, 12, 7, col[1]); c.vl(7, 3, 12, col[1]); c.hl(3, 12, 8, col[0]); c.vl(8, 3, 12, col[0])
    else:
        for i in range(-4, 5):
            c.px(7 + i, 7 + i, col[1]); c.px(8 + i, 7 + i, col[0])
            c.px(7 + i, 8 - i, col[1]); c.px(8 + i, 8 - i, col[0])
    c.ellipse(7.5, 7.5, 1.4, 1.4, M[2])
    c.px(13, 12, col[2]); c.px(14, 12, col[2]); c.px(13, 13, col[1]); c.px(14, 13, col[1])   # tag
    c.outline_alpha(O)
    return c


DIG = {'1': ['.##', '###', '.##', '.##', '.##', '.##', '###'],
       '2': ['###.', '...#', '...#', '.##.', '#...', '#...', '####'],
       '3': ['###.', '...#', '...#', '.##.', '...#', '...#', '###.'],
       '4': ['#..#', '#..#', '#..#', '####', '...#', '...#', '...#']}


def floor_plate(n):
    """1x1 steel tread plate bolted to the wet floor, a big yellow stencilled digit."""
    c = culvert_floor(n % 2 == 0)
    c.rect(2, 2, 12, 12, M[1]); c.frame(1, 1, 14, 14, O)
    c.hl(2, 13, 2, M[2]); c.vl(2, 2, 13, M[2])
    for y in range(3, 13):
        for x in range(3, 13):
            if (x + 2 * y) % 5 == 0:
                c.px(x, y, M[0])
    for (x, y) in ((3, 3), (12, 3), (3, 12), (12, 12)):
        c.px(x, y, M[3])
    g = DIG[str(n)]
    gw = len(g[0])
    ox = 8 - (gw + 1) // 2
    c.rect(ox - 1, 3, gw + 2, 9, M[0])                           # clear field for the stencil
    for j, row in enumerate(g):
        for i, b in enumerate(row):
            if b == '#':
                c.px(ox + i, 4 + j, Y[2])
    return c


# ================================================================ build
def build(sh, st, g):
    sh.new_row()
    # ---- SFO gate
    for k in ('l', 'm', 'r'):
        st('gate_window_' + k, gate_window(k), ['B', 'B', 'B'], place='wall_face',
           note='Gate window strip, 3 tall (ceiling cap, glass onto the apron, sill): put it on the '
                'north wall rows 0-2; tile _m, end with _l/_r. Ground layer.' if k == 'm' else '',
           base_layer='ground')
    st('gate_window_plane', gate_window('plane'), ['BBBB'] * 3, place='wall_face', base_layer='ground',
       note='4 wide window bay with the Scorewell cargo freighter parked outside; drop in between '
            'gate_window_m pieces.')
    st('podium', podium(), ['O', 'B'], place='floor', note='Press podium with mic, Scorewell ring.')
    st('camera_tripod', camera(0), ['O', 'B'], frames=[camera(1)], ms=[600, 400], place='floor',
       note='Press camera on a tripod, lens north; red tally blinks.')
    st('balloon_arch', balloon_arch(), ['OOOO', 'OOOO', 'B..B'], place='floor',
       note='Launch balloon arch, walk through the middle two columns.')
    st('tv_terminal', terminal_tv(0), ['bb'], frames=[terminal_tv(1), terminal_tv(2)], ms=[500, 500, 500],
       place='wall_face', note='Wall TV for the gate area (wall row 0), ticker + plane animate.')
    sh.new_row()
    # ---- library by meaning
    for theme in ('water', 'food', 'birds'):
        for wdt in (2, 3):
            st('shelf_%s_%dx2' % (theme, wdt), themed_shelf(theme, wdt), ['O' * wdt, 'B' * wdt],
               place='floor', note='Library stack shelved by meaning: %s (spines in its colours, an icon '
               'plate on top). Same footprint as shelf_%dx2.' % (theme, wdt))
    sh.new_row()
    # ---- culvert
    S2._wall_theme(sh, 'culvert', culvert_wall, CON)
    sh.new_row()
    S2._floor(sh, 'culvert', culvert_floor(), culvert_floor(True))
    for n in range(1, 5):
        sh.tile('culvert_plate_%d' % n, floor_plate(n))
    sh.tile('valve_shut', valve(False), solid=True)
    sh.tile('valve_open', valve(True), solid=True)
    sh.new_row()
    st('pipe_mouth', pipe_mouth(0), ['BB', 'BB'], frames=[pipe_mouth(1), pipe_mouth(2)], ms=[180, 180, 180],
       place='wall_face', base_layer='ground', note='Outfall pipe in the culvert wall, water trickling.')
    st('grate_shaft', grate(True), ['O', 'b'], place='floor',
       note='Floor grate lit by a shaft of daylight from the street grating above.')
    sh.tile('grate_dark', grate(False).crop(0, T, T, T))
    sh.new_row()
