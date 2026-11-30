"""ART-S5 interior pieces (Act 3), appended to the interior sheet:

- DATA CENTRE (Cascade Data Centre dungeon): wall theme `datacentre` (pale steel panels,
  teal LED strip), floors `raised` / `raised_alt` (perforated) / `raised_cold` (blue cold
  aisle vents) / `raised_hot` (amber hot aisle), server racks (cold face / hot face, lit /
  dark, LEDs blink), CRAC cooling unit (fan turns), power switchgear (on / off), monitor
  wall, vault door (closed / open), overhead cable tray (connection autotile).
- TOKEN WORKS (Gym 8, Sennrich): wall theme `press` (brick over a type-case wainscot),
  floor `press` (inked boards), wooden type blocks (blank, lit, A-Z, merged-block caps),
  letterpress (2 frames), type case, paper stack, ink roller, print line.
- ATTENTION GYM (Gym 7, Vaswani): wall theme `attention` (deep teal with gold light
  inlays), floor `attention` (dark polished stone, gold dots), pedestal, marble bust
  (plain / lit), spotlight lamps aimed N/E/S/W, light beams (h / v / cross) and a beam
  landing glow.

build(sh, st, g) is called at the very end of build.build(), after stage4_snow.build, so
no existing tile id moves (append-only). Everything is drawn in code with palette
colours.
"""
from cv import T, Cv, O, OS, SH, P, block
import stage2 as S2
import furniture as F

W = P.WOOD
WH = P.WHITE
M = P.METAL
CD = P.CLOTH_DARK
Y = P.CLOTH_YELLOW
RED = P.CLOTH_RED
GR = P.CLOTH_GREEN
BL = P.CLOTH_BLUE
TE = P.ROOF_TEAL
GL = P.GLASS
ST = P.STONE
SL = P.ROOF_SLATE
RR = P.ROOF_RED
OR = P.CLOTH_ORANGE
HG = P.HP_GREEN
CYAN = [TE[1], TE[2], TE[3]]
LED_G, LED_B, LED_A, LED_R = HG[1], GL[2], Y[2], P.HP_RED[1]


# ================================================================ DATA CENTRE
def dc_wall(c):
    """Pale steel wall panels with a teal LED strip and a vent grille."""
    S2._cap(c, M)
    c.rect(0, 4, 16, 24, M[2])
    c.vl(0, 4, 27, M[3]); c.vl(15, 4, 27, M[1])
    c.hl(0, 15, 4, M[3])
    c.hl(0, 15, 9, OS); c.hl(0, 15, 10, CYAN[2]); c.hl(0, 15, 11, CYAN[0])
    c.rect(3, 15, 10, 6, M[1])
    for y in range(16, 21, 2):
        c.hl(4, 11, y, CD[1])
    c.hl(0, 15, 24, M[1])
    S2._base(c, [CD[1], CD[2]])


def floor_raised(kind='plain'):
    c = Cv(T, T)
    c.rect(0, 0, T, T, ST[3])
    c.hl(0, 15, 0, ST[4]); c.vl(0, 0, 15, ST[4])
    c.hl(0, 15, 15, ST[1]); c.vl(15, 0, 15, ST[1])
    c.px(15, 15, ST[0])
    if kind == 'plain':
        c.px(4, 6, ST[2]); c.px(11, 10, ST[2])
        return c
    dot = {'alt': ST[1], 'cold': GL[1], 'hot': OR[1]}[kind]
    if kind != 'alt':
        c.rect(2, 2, 12, 12, {'cold': GL[2], 'hot': Y[2]}[kind])
    for y in range(3, 13, 2):
        for x in range(3, 13, 2):
            c.px(x, y, dot)
    return c


def rack(face, lit, frame=0):
    """1x2 server rack (place: floor). face 'cold' (perforated front door, green/blue LEDs)
    or 'hot' (rear: fans, cable bundles, amber LEDs). lit=False: powered down."""
    c = Cv(T, 2 * T)
    block(c, 1, 2, 14, 4, 26, (CD[0], CD[1], CD[2]), (CD[0], CD[1], CD[2]))
    c.rect(2, 7, 12, 23, CD[0])
    for k in range(6):                      # 6 server units
        y = 8 + k * 4
        c.hl(2, 13, y + 3, CD[1])
        if face == 'cold':
            for x in range(3, 13, 2):
                c.px(x, y + 1, CD[1])
            if lit:
                on = (k + frame) % 3
                c.px(11, y + 1, LED_G if on else CD[1])
                c.px(12, y + 1, LED_B if (k + frame) % 2 else LED_G)
                c.px(3, y + 2, LED_G)
        else:
            c.ellipse(5, y + 1.5, 1.6, 1.4, M[0])
            c.px(5, y + 1, M[1] if (frame + k) % 2 else CD[2])
            c.vl(9, y, y + 2, (RED[1], BL[1], Y[1])[k % 3])
            c.vl(10, y, y + 2, (BL[1], Y[1], GR[1])[k % 3])
            if lit:
                c.px(12, y + 1, LED_A if (k + frame) % 2 else OR[1])
    c.hl(2, 13, 3, M[1] if lit else CD[2])
    if lit and face == 'cold':
        c.px(3, 4, CYAN[2])
    return c


def crac(frame=0):
    """2x2 computer-room air conditioner (place: floor): pale cabinet, fan grille on the
    top face (turns), louvres and a little blue display."""
    c = Cv(2 * T, 2 * T)
    block(c, 1, 1, 30, 12, 18, (WH[0], WH[1], WH[2]), (WH[0], WH[1], WH[2]))
    for cx in (9, 23):
        c.ellipse(cx, 7, 5, 4, CD[1])
        c.ellipse(cx, 7, 1.5, 1.2, M[2])
        if frame == 0:
            c.hl(cx - 4, cx + 4, 7, M[1]); c.vl(cx, 4, 10, M[1])
        else:
            for d in range(-3, 4):
                c.px(cx + d, 7 + d, M[1]); c.px(cx + d, 7 - d, M[1])
    for y in range(16, 28, 2):
        c.hl(3, 20, y, WH[0])
    c.rect(23, 16, 6, 4, CD[0]); c.hl(24, 27, 17, GL[2] if frame == 0 else GL[1])
    c.px(24, 22, LED_G)
    return c


def switchgear(on):
    """2x2 power switchgear (place: wall): two grey cabinets, big breaker handle (up = on),
    pilot lamps green (on) or red (off), a yellow hazard label."""
    c = Cv(2 * T, 2 * T)
    block(c, 1, 1, 30, 3, 27, (M[0], M[1], M[2]), (M[0], M[1], M[2]))
    c.vl(16, 4, 29, M[0])
    for x0 in (3, 18):
        c.rect(x0, 6, 11, 6, M[2]); c.frame(x0, 6, 11, 6, M[0])
        for x in range(x0 + 2, x0 + 10, 3):
            c.px(x, 8, LED_G if on else CD[1])
            c.px(x, 9, CD[1] if on else LED_R)
    # handle on the left cabinet
    c.rect(6, 15, 4, 10, CD[1]); c.frame(6, 15, 4, 10, O)
    hy = 15 if on else 21
    c.rect(5, hy, 6, 3, RED[1]); c.frame(5, hy, 6, 3, O)
    c.rect(20, 16, 8, 5, Y[1]); c.frame(20, 16, 8, 5, O)
    c.px(23, 17, CD[0]); c.px(24, 17, CD[0]); c.px(23, 18, CD[0]); c.px(24, 19, CD[0])
    c.px(30, 26, LED_G if on else LED_R)
    return c


def monitor_wall(frame=0):
    """4x2 wall of 8 monitors (place: wall_face): status graphs, one red alert pane that
    blinks between frames."""
    c = Cv(4 * T, 2 * T)
    c.rect(0, 2, 64, 28, CD[0]); c.frame(0, 2, 64, 28, O)
    for j in range(2):
        for i in range(4):
            x0, y0 = 2 + i * 15, 4 + j * 13
            c.rect(x0, y0, 14, 12, CD[1]); c.frame(x0, y0, 14, 12, M[0])
            k = i + j * 4
            if k == 6:
                c.rect(x0 + 1, y0 + 1, 12, 10, P.HP_RED[0] if frame == 0 else CD[1])
                c.rect(x0 + 6, y0 + 3, 2, 4, WH[3]); c.px(x0 + 6, y0 + 8, WH[3]); c.px(x0 + 7, y0 + 8, WH[3])
                continue
            col = (HG[1], CYAN[2], Y[2], GL[2])[k % 4]
            for x in range(x0 + 2, x0 + 12):
                yy = y0 + 8 - ((x * (k + 3) + frame * 2) % 5)
                c.px(x, yy, col)
            c.hl(x0 + 2, x0 + 11, y0 + 10, M[0])
    return c


def vault_door(open_):
    """2x2 round steel vault door in the wall face (place: wall_face)."""
    c = Cv(2 * T, 2 * T)
    c.rect(0, 0, 32, 32, M[0])
    c.frame(0, 0, 32, 32, O)
    if open_:
        c.ellipse(16, 16, 12, 12, CD[0])
        c.ellipse(16, 18, 9, 8, CD[1])
        c.rect(11, 20, 10, 9, CD[2])            # light inside
        # door swung open to the right, seen edge-on
        c.rect(27, 4, 4, 24, M[2]); c.vl(27, 4, 27, M[3]); c.frame(27, 4, 4, 24, O)
        for y in (9, 16, 23):
            c.px(29, y, M[1])
        return c
    c.ellipse(16, 16, 13, 13, M[1])
    c.ellipse(16, 16, 11, 11, M[2])
    c.ellipse_ring(16, 16, 11, 11, O)
    c.ellipse(16, 16, 3, 3, M[1])
    for dx, dy in ((0, -7), (6, -4), (6, 4), (0, 7), (-6, 4), (-6, -4)):
        c.px(16 + dx, 16 + dy, M[3]); c.px(16 + dx // 2, 16 + dy // 2, M[0])
    c.hl(12, 20, 16, M[0]); c.vl(16, 12, 20, M[0])
    c.px(13, 9, WH[3]); c.px(12, 10, WH[3])
    c.rect(26, 14, 3, 4, Y[1])
    return c


def cable_tray(conn):
    """Overhead yellow wire-basket cable tray (over layer, walkable), by connection."""
    c = Cv(T, T)
    conn = ''.join(d for d in 'nesw' if d in conn)
    def h(x0, x1):
        for x in range(x0, x1 + 1):
            c.px(x, 4, O); c.px(x, 5, Y[2]); c.px(x, 9, Y[1]); c.px(x, 10, O)
            c.px(x, 6, BL[1] if x % 4 else CD[1]); c.px(x, 7, RED[1] if x % 3 else CD[1]); c.px(x, 8, CD[1])
            if x % 4 == 0:
                c.vl(x, 5, 9, Y[1])
            c.px(x, 12, SH)
    def v(y0, y1):
        for y in range(y0, y1 + 1):
            c.px(4, y, O); c.px(5, y, Y[2]); c.px(10, y, Y[1]); c.px(11, y, O)
            c.px(6, y, BL[1]); c.px(7, y, RED[1] if y % 3 else CD[1]); c.px(8, y, CD[1]); c.px(9, y, GR[1])
            if y % 4 == 0:
                c.hl(5, 10, y, Y[1])
            c.px(13, y, SH)
    if 'w' in conn:
        h(0, 7)
    if 'e' in conn:
        h(8, 15)
    if 'n' in conn:
        v(0, 7)
    if 's' in conn:
        v(8, 15)
    if not conn or ('w' not in conn and 'e' not in conn and 'n' not in conn and 's' not in conn):
        h(4, 11)
    if conn in ('w', 'e', 'n', 's', ''):
        c.rect(5, 5, 6, 5, Y[1]); c.frame(4, 4, 8, 7, O)
    return c


# ================================================================ TOKEN WORKS
def press_wall(c):
    """Warm brick upper wall over a wooden type-case wainscot."""
    S2._cap(c, W)
    c.rect(0, 4, 16, 14, RR[1])
    for y in range(4, 18, 3):
        c.hl(0, 15, y, RR[0])
        off = 0 if (y // 3) % 2 else 4
        for x in range(off, 16, 8):
            c.vl(x, y, y + 2, RR[0])
    c.px(3, 6, RR[2]); c.px(11, 12, RR[2])
    c.hl(0, 15, 18, OS); c.hl(0, 15, 19, W[3])
    c.rect(0, 20, 16, 8, W[1])
    for x in range(0, 16, 4):
        c.vl(x, 20, 27, W[0])
    for y in (23, 26):
        c.hl(0, 15, y, W[0])
    for x in range(1, 16, 4):
        c.px(x + 1, 21, W[3]); c.px(x + 1, 24, W[3])
    S2._base(c, W)


def floor_press(alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, W[2])
    for y in (3, 7, 11, 15):
        c.hl(0, 15, y, W[1])
    for y, x in ((1, 5), (5, 12), (9, 3), (13, 9)):
        c.px(x, y, W[1])
        c.px(x, y + 1, W[1]) if False else None
    c.px(10, 2, W[3]); c.px(4, 10, W[3])
    if alt:
        c.px(12, 9, CD[1]); c.px(13, 9, CD[1]); c.px(12, 10, CD[1])  # ink spot
    return c


def _glyph(c, x, y, ch, col, scale=2):
    """One 3x5 font glyph (stage2.text3), scaled up."""
    tmp = Cv(8, 8)
    S2.text3(tmp, 0, 0, ch, col)
    for yy in range(8):
        for xx in range(8):
            if tmp.get(xx, yy)[3]:
                c.rect(x + xx * scale, y + yy * scale, scale, scale, col)


def type_block(ch=None, lit=False, part=None):
    """Wooden type block, seen from above at 3/4 (solid tile): the raised letter on the top
    face in dark ink. part: None single, 'l' / 'm' / 'r' pieces of a wider merged block."""
    c = Cv(T, T)
    top = (W[2], W[3], W[4]) if not lit else (Y[1], Y[2], WH[3])
    x, w = 1, 14
    if part == 'l':
        x, w = 1, 15
    elif part == 'm':
        x, w = 0, 16
    elif part == 'r':
        x, w = 0, 15
    c.rect(x, 1, w, 11, top[1])
    c.hl(x, x + w - 1, 1, top[2])
    c.rect(x, 12, w, 3, W[1]); c.hl(x, x + w - 1, 14, W[0])
    c.hl(x, x + w - 1, 0, O); c.hl(x, x + w - 1, 15, O); c.hl(x, x + w - 1, 11, OS if part else W[1])
    if part in (None, 'l'):
        c.vl(0, 1, 14, O); c.vl(1, 2, 13, top[2])
    if part in (None, 'r'):
        c.vl(15, 1, 14, O); c.vl(14, 2, 13, W[1])
    if part == 'l':
        c.px(15, 13, W[0])
    if ch:
        _glyph(c, 5, 1, ch, CD[0], 2)
    return c


def letterpress(frame=0):
    """2x2 platen letterpress (place: floor): cast-iron body, big flywheel, the platen
    closes in frame 1."""
    c = Cv(2 * T, 2 * T)
    block(c, 2, 14, 26, 4, 14, (CD[0], CD[1], CD[2]), (CD[0], CD[1], CD[2]))
    c.ellipse(24, 12, 7, 7, CD[1]); c.ellipse_ring(24, 12, 7, 7, O)
    c.ellipse(24, 12, 2, 2, M[1])
    for d in ((0, -5), (4, 3), (-4, 3)):
        c.vl(24 + d[0] // 2, 12 + min(0, d[1]), 12 + max(0, d[1]), CD[2])
    c.rect(4, 4, 12, 12 if frame == 0 else 10, M[0]); c.frame(4, 4, 12, 12 if frame == 0 else 10, O)
    c.rect(6, 6, 8, 6, WH[2] if frame == 0 else WH[3])
    c.hl(6, 13, 8, CD[1] if frame else WH[1])
    c.rect(17, 2, 4, 4, CD[2]); c.frame(17, 2, 4, 4, O)              # ink disc
    c.px(18, 3, CD[0])
    c.rect(5, 26, 4, 3, GR[0])
    return c


def type_case():
    """2x2 type cabinet (place: wall): rows of shallow drawers with brass pulls."""
    c = Cv(2 * T, 2 * T)
    block(c, 1, 1, 30, 3, 28, (W[0], W[1], W[2]), (W[0], W[1], W[2]))
    for j in range(6):
        y = 6 + j * 4
        c.hl(3, 28, y + 3, W[0])
        for i in range(2):
            x0 = 3 + i * 13
            c.rect(x0, y, 12, 3, W[2]); c.hl(x0, x0 + 11, y, W[3])
            c.px(x0 + 6, y + 1, Y[2])
    return c


def paper_stack():
    c = Cv(T, T)
    block(c, 2, 4, 12, 4, 8, (WH[1], WH[2], WH[3]), (WH[0], WH[1], WH[2]))
    for y in (9, 11, 13):
        c.hl(3, 12, y, WH[0])
    c.px(5, 6, CD[1]); c.px(6, 6, CD[1]); c.px(8, 6, CD[1])
    return c


def ink_roller():
    c = Cv(T, T)
    c.rect(2, 7, 12, 5, CD[1]); c.frame(2, 7, 12, 5, O); c.hl(3, 12, 8, CD[2])
    c.vl(14, 8, 10, M[1]); c.rect(14, 10, 1, 4, W[1]); c.vl(15, 9, 14, O)
    c.hl(3, 13, 12, SH)
    return c


def print_line():
    """2x1 wall_face: a string across the wall with fresh prints pegged on it."""
    c = Cv(2 * T, T)
    for x in range(32):
        c.px(x, 3 + (1 if 6 < x < 26 else 0), CD[1])
    for i, x0 in enumerate((3, 13, 23)):
        c.rect(x0, 5, 7, 8, WH[3]); c.frame(x0, 5, 7, 8, OS)
        c.px(x0 + 3, 4, W[1])
        for k in range(3):
            c.hl(x0 + 2, x0 + 4 + (k % 2), 7 + k * 2, (RED[1], BL[1], CD[0])[(i + k) % 3])
    return c


# ================================================================ ATTENTION GYM
def attention_wall(c):
    """Deep teal wall with vertical gold light inlays and a warm cornice."""
    S2._cap(c, [Y[0], Y[1], Y[2]])
    c.rect(0, 4, 16, 24, TE[0])
    c.vl(7, 4, 23, Y[1]); c.vl(8, 4, 23, Y[2])
    c.vl(6, 6, 21, CYAN[0]); c.vl(9, 6, 21, CYAN[0])
    c.px(7, 4, WH[3]); c.px(8, 4, WH[3])
    c.hl(0, 15, 24, OS); c.hl(0, 15, 25, Y[1])
    S2._base(c, [CD[1], CD[2]])


def floor_attention(alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, SL[0])
    c.hl(0, 15, 15, CD[1]); c.vl(15, 0, 15, CD[1])
    c.hl(0, 14, 0, SL[1]); c.vl(0, 0, 14, SL[1])
    c.px(7, 7, Y[1]); c.px(8, 8, Y[0]); c.px(8, 7, Y[2])
    c.px(3, 11, SL[1]); c.px(12, 4, SL[2])
    if alt:
        c.px(7, 7, SL[1]); c.px(8, 8, SL[1]); c.px(8, 7, Y[0])
    return c


def pedestal(kind='empty', frame=0):
    """1x2 pedestal (place: floor). kind 'empty', 'bust' (a calm marble bust), 'lit' (the
    bust in a warm spotlight glow)."""
    c = Cv(T, 2 * T)
    block(c, 2, 16, 12, 4, 11, (ST[2], ST[3], ST[4]), (ST[1], ST[2], ST[3]))
    c.hl(4, 11, 26, Y[1])
    if kind == 'empty':
        c.ellipse(8, 18, 3, 1.2, ST[1])
        return c
    if kind == 'lit':
        c.ellipse(8, 9, 7, 8, Y[2] if frame == 0 else WH[3])
        c.ellipse(8, 9, 6, 7, WH[3] if frame == 0 else Y[2])
    # bust: shoulders, neck, head with soft closed eyes and a small smile
    c.rect(3, 13, 10, 4, WH[1]); c.hl(3, 12, 13, WH[2])
    c.frame(3, 13, 10, 4, OS, round_=True)
    c.rect(6, 11, 4, 3, WH[1])
    c.ellipse(8, 7, 4, 4.5, WH[2])
    c.ellipse(7, 5.5, 2.2, 2, WH[3])
    c.ellipse_ring(8, 7, 4, 4.5, OS)
    c.hl(5, 6, 7, WH[0]); c.hl(9, 10, 7, WH[0])
    c.px(7, 10, WH[0]); c.px(8, 10, WH[0])
    return c


def spot_lamp(d):
    """Floor spotlight can (solid tile) aimed n / e / s / w, a bright lens on that side."""
    c = Cv(T, T)
    c.ellipse(8, 11, 5, 2.5, CD[0])
    c.rect(5, 9, 6, 3, CD[1])
    body = {'n': (4, 3, 8, 8), 's': (4, 5, 8, 8), 'e': (5, 4, 9, 7), 'w': (2, 4, 9, 7)}[d]
    x, y, w, h = body
    c.rect(x, y, w, h, CD[2]); c.frame(x, y, w, h, O)
    lens = {'n': (5, 3, 6, 2), 's': (5, 11, 6, 2), 'e': (13, 5, 2, 5), 'w': (1, 5, 2, 5)}[d]
    c.rect(*lens, Y[2])
    c.px(lens[0], lens[1], WH[3])
    c.hl(4, 12, 14, SH)
    return c


def beam(kind):
    """Light-beam overlay (detail layer, walkable): stippled warm light. kind 'h', 'v',
    'cross', 'hit' (a glow ring where a beam lands)."""
    c = Cv(T, T)
    if kind == 'hit':
        c.ellipse(8, 8, 6, 5, Y[1]); c.ellipse(8, 8, 4.5, 3.5, Y[2]); c.ellipse(8, 8, 2.5, 2, WH[3])
        return c
    def hb():
        for x in range(T):
            for y in range(5, 11):
                if y in (7, 8):
                    c.px(x, y, WH[3] if (x + y) % 2 else Y[2])
                elif (x + y) % 2 == 0:
                    c.px(x, y, Y[2] if y in (6, 9) else Y[1])
    def vb():
        for y in range(T):
            for x in range(5, 11):
                if x in (7, 8):
                    c.px(x, y, WH[3] if (x + y) % 2 else Y[2])
                elif (x + y) % 2 == 0:
                    c.px(x, y, Y[2] if x in (6, 9) else Y[1])
    if kind in ('h', 'cross'):
        hb()
    if kind in ('v', 'cross'):
        vb()
    if kind == 'cross':
        c.rect(6, 6, 4, 4, WH[3])
    return c


# ================================================================ build
CONNS = ('', 'n', 'e', 's', 'w', 'ns', 'ew', 'ne', 'es', 'sw', 'nw', 'nes', 'esw', 'nsw', 'new', 'nesw')


def build(sh, st, g):
    sh.new_row()
    # ---- DATA CENTRE
    S2._wall_theme(sh, 'datacentre', dc_wall, M)
    sh.new_row()
    S2._floor(sh, 'raised', floor_raised('plain'), floor_raised('alt'))
    sh.tile('floor_raised_cold', floor_raised('cold'))
    sh.tile('floor_raised_hot', floor_raised('hot'))
    sh.new_row()
    for face in ('cold', 'hot'):
        st('rack_%s_lit' % face, rack(face, True, 0), ['O', 'B'], frames=[rack(face, True, 1)], ms=[600, 400],
           place='floor', note='Server rack, %s face, powered (LEDs blink).' % face)
        st('rack_%s_dark' % face, rack(face, False), ['O', 'B'], place='floor',
           note='Server rack, %s face, powered down.' % face)
    st('crac_unit', crac(0), ['BB', 'BB'], frames=[crac(1)], ms=[200, 200], place='floor',
       note='Cooling unit (CRAC): fans turn, blue display.')
    st('switchgear_on', switchgear(True), ['BB', 'BB'], place='wall',
       note='Power switchgear, breaker up, green lamps. Swap with switchgear_off.')
    st('switchgear_off', switchgear(False), ['BB', 'BB'], place='wall',
       note='The same switchgear, breaker down, red lamps.')
    sh.new_row()
    st('monitor_wall', monitor_wall(0), ['BBBB', 'BBBB'], frames=[monitor_wall(1)], ms=[700, 500],
       place='wall_face', note='Wall of 8 monitors (graphs; one red alert pane blinks), wall rows 0-1.')
    st('vault_door_closed', vault_door(False), ['BB', 'BB'], place='wall_face',
       note='Round steel vault door in the wall face (closed). Swap with vault_door_open.')
    st('vault_door_open', vault_door(True), ['BB', 'BB'], place='wall_face',
       note='The vault door swung open (dark lit passage). Put the warp on the floor row below.')
    sh.new_row()
    at, bykey = {}, {}
    for conn in CONNS:
        bykey[conn] = sh.tile('cable_tray_' + (conn or 'end'), cable_tray(conn))
    at['byConnection'] = bykey
    sh.autotiles['cable_tray'] = at
    sh.new_row()
    # ---- TOKEN WORKS
    S2._wall_theme(sh, 'press', press_wall, W)
    sh.new_row()
    S2._floor(sh, 'press', floor_press(), floor_press(True))
    sh.tile('type_block', type_block(), solid=True)
    sh.tile('type_block_lit', type_block(lit=True), solid=True)
    for p in ('l', 'm', 'r'):
        sh.tile('type_merge_' + p, type_block(part=p), solid=True)
    sh.new_row()
    for ch in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
        sh.tile('type_' + ch.lower(), type_block(ch), solid=True)
    sh.new_row()
    st('letterpress', letterpress(0), ['BB', 'BB'], frames=[letterpress(1)], ms=[800, 300], place='floor',
       note='Platen letterpress: the platen closes every second (2 frames).')
    st('type_case', type_case(), ['BB', 'BB'], place='wall', note='Wooden type cabinet of shallow drawers.')
    sh.tile('paper_stack', paper_stack(), solid=True)
    sh.tile('ink_roller', ink_roller())
    st('print_line', print_line(), ['bb'], place='wall_face', note='Fresh prints pegged on a line (wall row 1).')
    sh.new_row()
    # ---- ATTENTION GYM
    S2._wall_theme(sh, 'attention', attention_wall, [TE[0], TE[1], TE[2]])
    sh.new_row()
    S2._floor(sh, 'attention', floor_attention(), floor_attention(True))
    st('statue_pedestal', pedestal('empty'), ['O', 'B'], place='floor', note='Empty stone pedestal.')
    st('statue_bust', pedestal('bust'), ['O', 'B'], place='floor', note='Calm marble bust on a pedestal.')
    st('statue_bust_lit', pedestal('lit', 0), ['O', 'B'], frames=[pedestal('lit', 1)], ms=[700, 700],
       place='floor', note='The bust in a warm spotlight glow (attended).')
    sh.new_row()
    for d in 'nesw':
        sh.tile('spot_lamp_' + d, spot_lamp(d), solid=True)
    for k in ('h', 'v', 'cross', 'hit'):
        sh.tile('beam_' + k, beam(k))
    sh.new_row()
