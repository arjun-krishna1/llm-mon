"""ART-S4 interior pieces (Act 2, Ontario), appended to the interior sheet:

- DOJO (Gym 5, Hinton's Backprop Dojo): wall theme `dojo` (dark timber frame, paper
  shoji panels), floors `tatami` / `tatami_alt` / `dojo_boards`, hanging equation scrolls,
  abacus and slide-rule racks, training dummy, paper lanterns, shoji sliding door
  (closed / open), raised leader dais.
- WAVE TOWER (Gym 6, van den Oord): wall theme `wave` (blue-violet acoustic panels with
  cyan waveform inlays), floor `wave` (dark slate-violet tiles), DILATED stair runs
  (`wave_stair_d1/d2/d4/d8`, 1/2/4/8 tiles long, four treads each spaced by the dilation,
  east-west and north-south), stairs up/down, speaker cabinets, oscilloscopes (2-frame),
  cable runs (connection autotile), top-floor dais.
- CONFERENCE (the lab heads' pause meeting): wall theme `conference`, floor
  `conference` (deep blue carpet), long table pieces with name cards and water glasses,
  the PAUSE console (12 key slots in 6 swappable cells, big red lever up/down), colour-band
  banners (no real flags or logos).
- ONTARIO HOUSE add-ons: wood stove (fire flickers), boots on a mat, hockey sticks, toque
  hooks, a snow shovel.
- SORTING ROOM (LeNet's lair, an old post office): wall theme `post`, floor `post_boards`,
  pigeonhole wall (2 sizes), sorting table, mail sacks, scattered envelopes, the zip-code
  stamping machine (2-frame), a letter chute.

build(sh, st, g) is called at the very end of build.build(), after stage3_art.build, so
no existing tile id moves (append-only). Everything is drawn in code with palette
colours (cv.py helpers).
"""
from cv import T, Cv, O, OS, SH, P, block
import structure as S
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
VI = P.CLOTH_VIOLET
RV = P.ROOF_VIOLET
TE = P.ROOF_TEAL
GL = P.GLASS
SK = P.SKY
UP = P.UI_PAPER
UF = P.UI_FRAME
ST = P.STONE
SL = P.ROOF_SLATE
TR = P.TRUNK
TATAMI = [P.HAIR_BLOND[0], P.SAND[0], P.SAND[1], P.SAND[2]]      # straw, dark -> light
TAT_GREEN = [P.TALL_GRASS[0], P.GRASS[0], P.GRASS[1]]
CYAN = [TE[1], TE[2], TE[3]]


def _ink_marks(c, x0, y0, w, h, seed, col):
    """Abstract brush marks that read like handwritten equations (no letters):
    short strokes, a fraction bar, an arrow, a curly partial."""
    import random
    r = random.Random(seed)
    y = y0
    while y < y0 + h - 1:
        x = x0 + r.randint(0, 1)
        while x < x0 + w - 2:
            k = r.randint(0, 5)
            if k == 0:                      # fraction bar with marks above/below
                c.hl(x, x + 2, y + 1, col); c.px(x + 1, y, col); c.px(x + 1, y + 2, col)
                x += 4
            elif k == 1:                    # arrow
                c.hl(x, x + 2, y + 1, col); c.px(x + 2, y, col); c.px(x + 2, y + 2, col)
                x += 4
            elif k == 2:                    # partial-d curl
                c.px(x, y + 1, col); c.px(x + 1, y, col); c.px(x + 1, y + 2, col); c.px(x + 2, y + 1, col)
                x += 4
            else:                           # stroke
                c.px(x, y + (k % 2), col); c.px(x + 1, y + 1, col)
                x += 3
        y += 4


# ================================================================ DOJO
def dojo_wall(c):
    """Dark timber posts and rails framing white paper shoji panels; a low wood skirting."""
    S2._cap(c, W)
    c.rect(0, 4, 16, 24, UP[2])
    # shoji lattice: vertical muntins every 5px, horizontal every 6px
    for x in (5, 10):
        c.vl(x, 5, 22, UP[0])
    for y in (10, 16):
        c.hl(1, 14, y, UP[0])
    c.vl(0, 4, 23, W[0]); c.vl(1, 4, 23, W[1]); c.vl(15, 4, 23, W[0])
    c.hl(0, 15, 4, W[1]); c.hl(0, 15, 5, W[0])
    c.hl(0, 15, 22, W[0]); c.hl(0, 15, 23, W[1])
    for (x, y) in ((3, 7), (8, 13), (12, 19)):
        c.px(x, y, UP[1])                                 # paper texture
    c.rect(0, 24, 16, 4, W[1]); c.hl(0, 15, 24, W[2]); c.hl(0, 15, 27, W[0])
    S2._base(c, W)


def floor_tatami(alt=False):
    """Straw tatami, one mat half per tile: woven rows, dark cloth border on the long
    edges (top + bottom; alt = rotated, borders left + right)."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, TATAMI[2])
    for i in range(T):
        for j in range(T):
            u, v = (i, j) if not alt else (j, i)
            if v % 2 == 1 and (u + v // 2) % 4 == 0:
                c.px(i, j, TATAMI[1])
            elif v % 4 == 0 and u % 5 == 2:
                c.px(i, j, TATAMI[3])
    for k in range(T):
        a, b = ((k, 0), (k, 15)) if not alt else ((0, k), (15, k))
        c.px(*a, TAT_GREEN[1]); c.px(*b, TAT_GREEN[0])
        a2 = (k, 1) if not alt else (1, k)
        c.px(*a2, TAT_GREEN[2] if k % 4 else TAT_GREEN[1])
    return c


def floor_dojo_boards(alt=False):
    """Dark polished dojo boards for the walkway round the mats."""
    return S.wood_floor(W[1], W[0], W[2], (2, None, 10, None) if not alt else (None, 12, None, 5))


def scroll(seed):
    """1x2 hanging scroll (wall_face, both wall rows): cream paper on a dark roller,
    covered in abstract brush marks that read like derivations."""
    c = Cv(T, 2 * T)
    c.hl(3, 12, 2, O); c.hl(2, 13, 3, W[1]); c.hl(3, 12, 4, O)          # top roller
    c.vl(7, 0, 1, O); c.vl(8, 0, 1, O)                                 # cord
    c.rect(4, 5, 8, 21, UP[2]); c.frame(3, 5, 10, 21, O)
    c.vl(4, 5, 25, UP[1])
    c.hl(4, 6, 11, RED[1])                                             # red seal-ish band (abstract)
    _ink_marks(c, 5, 8, 7, 16, seed, CD[0])
    c.px(10, 23, RED[1]); c.px(10, 24, RED[0])                         # tiny seal mark
    c.hl(2, 13, 26, W[1]); c.hl(3, 12, 27, O)                          # bottom roller
    c.px(2, 26, O); c.px(13, 26, O)
    return c


def abacus_rack():
    """2x2 wall rack (place: wall) holding two big abaci instead of weapons."""
    c = Cv(2 * T, 2 * T)
    block(c, 1, 2, 30, 4, 25, (W[0], W[1], W[2]), (W[0], W[1], W[2]))
    for k, x0 in enumerate((3, 17)):
        c.rect(x0, 8, 12, 18, W[0]); c.frame(x0, 8, 12, 18, O)
        for r in range(4):
            y = 10 + r * 4
            c.hl(x0 + 1, x0 + 10, y + 1, M[1])
            for b in range(5):
                bx = x0 + 1 + b * 2 + (3 if (b + r + k) % 3 == 0 else 0)
                if bx < x0 + 11:
                    col = (RED, Y, GR, BL)[r]
                    c.px(bx, y, col[2]); c.px(bx, y + 1, col[1]); c.px(bx, y + 2, col[0])
        c.hl(x0 + 1, x0 + 10, 9, W[2])
    F.shadow_under(c)
    return c


def sliderule_rack():
    """2x2 wall rack of slide rules and set squares on pegs."""
    c = Cv(2 * T, 2 * T)
    block(c, 1, 2, 30, 4, 25, (W[0], W[1], W[2]), (W[0], W[1], W[2]))
    for i in range(5):
        x = 4 + i * 5
        c.rect(x, 7, 3, 19, WH[2] if i % 2 == 0 else Y[2])
        c.frame(x, 7, 3, 19, O)
        for y in range(9, 25, 2):
            c.px(x + 1, y, CD[1])
        c.px(x + 1, 15, RED[1])                                     # cursor
        c.px(x + 1, 6, M[2])                                        # peg
    F.shadow_under(c)
    return c


def training_dummy():
    """1x2 makiwara-style training post: wooden post with two arms and a straw pad
    marked with a chalk arrow pointing back (backward pass)."""
    c = Cv(T, 2 * T)
    c.ellipse(8, 29.5, 6, 1.6, SH)
    c.rect(6, 4, 4, 26, W[2]); c.vl(6, 4, 29, W[3]); c.vl(9, 4, 29, W[0])
    c.rect(2, 10, 12, 2, W[1]); c.hl(2, 13, 10, W[3])               # arms
    c.rect(4, 15, 8, 8, TATAMI[2]); c.frame(4, 15, 8, 8, O)          # straw pad
    for y in (17, 19, 21):
        c.hl(5, 10, y, TATAMI[1])
    c.hl(6, 9, 18, WH[3]); c.px(6, 17, WH[3]); c.px(6, 19, WH[3])   # chalk arrow, pointing left
    c.ellipse(8, 3.5, 3, 3, W[2]); c.px(7, 2, W[3])                  # head knob
    c.outline_alpha(O)
    c.rect(4, 29, 8, 2, W[0]); c.hl(4, 11, 31, O)
    return c


def paper_lantern(frame=0):
    """1x2 standing paper lantern (andon): warm glow flickers between frames."""
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 5, 1.4, SH)
    c.rect(7, 22, 2, 8, W[0]); c.rect(4, 28, 8, 2, W[1])
    glow = (Y[2], UP[2], Y[1]) if frame == 0 else (UP[2], Y[2], Y[1])
    c.rect(4, 6, 8, 15, glow[0]); c.vl(5, 7, 19, glow[1]); c.vl(10, 7, 19, glow[2])
    for y in (10, 14, 18):
        c.hl(4, 11, y, P.CLOTH_ORANGE[2])
    c.frame(3, 5, 10, 17, O)
    c.hl(4, 11, 4, W[0]); c.hl(5, 10, 3, O); c.hl(4, 11, 21, W[0])
    c.px(8, 12, RED[1]); c.px(7, 13, RED[1])                       # brush mark
    if frame == 1:
        c.px(2, 9, Y[2]); c.px(13, 13, Y[2])
    return c


def hanging_lantern(frame=0):
    """1x1 round red paper lantern for the wall face (row 0): glows."""
    c = Cv(T, T)
    c.vl(8, 0, 2, O)
    c.ellipse(8, 8.5, 5, 5, RED[1])
    c.ellipse(7, 7.5, 3, 3, RED[2] if frame == 0 else Y[2])
    for y in (5, 8, 11):
        c.hl(4, 12, y, RED[0])
    c.hl(6, 10, 3, CD[0]); c.hl(6, 10, 14, CD[0])
    c.outline_alpha(O)
    c.px(8, 15, Y[1])
    return c


def shoji_door(open_):
    """2x2 sliding paper door set into the wall face (rows 0-1). open_: the right
    panel slid behind the left, the doorway dark."""
    c = Cv(2 * T, 2 * T)
    c.rect(0, 0, 32, 32, W[0])
    c.rect(2, 3, 28, 29, W[1])
    for i, x0 in enumerate((3, 17)):
        if open_ and i == 1:
            c.rect(x0, 4, 12, 28, CD[0])
            c.hl(x0, x0 + 11, 4, CD[1])
            continue
        c.rect(x0, 4, 12, 28, UP[2])
        for x in (x0 + 4, x0 + 8):
            c.vl(x, 4, 31, UP[0])
        for y in (11, 18, 25):
            c.hl(x0, x0 + 11, y, UP[0])
        c.frame(x0, 4, 12, 28, W[0])
        c.px(x0 + (10 if i == 0 else 1), 18, W[2])                  # finger pull
    if open_:
        c.rect(3, 4, 12, 28, UP[1])                                  # both panels stacked
        c.frame(3, 4, 12, 28, W[0])
    c.hl(0, 31, 0, O); c.hl(0, 31, 2, W[2])
    return c


def dojo_dais():
    """4x3 raised leader dais: two dark wood steps up to a tatami platform with a red
    cushion and a low folding screen behind (place: wall; screen on the wall rows)."""
    c = Cv(4 * T, 3 * T)
    # folding screen (top row, sits on the wall)
    for i in range(4):
        x0 = 4 + i * 14
        c.rect(x0, 1, 14, 15, UP[2] if i % 2 == 0 else UP[1])
        c.frame(x0, 1, 14, 15, W[0])
        _ink_marks(c, x0 + 2, 4, 10, 9, 40 + i, CD[1])
    c.hl(4, 59, 0, O)
    # platform
    block(c, 1, 14, 62, 20, 8, (TATAMI[1], TATAMI[2], TATAMI[3]), (W[0], W[1], W[2]))
    for x in range(3, 61):
        c.px(x, 15, TAT_GREEN[1]); c.px(x, 32, TAT_GREEN[0])
    # cushion
    c.ellipse(32, 23, 7, 4, RED[1]); c.ellipse(31, 22, 4, 2, RED[2])
    c.px(32, 23, Y[2])
    # steps
    c.rect(22, 42, 20, 5, W[2]); c.frame(21, 41, 22, 7, O); c.hl(22, 41, 42, W[3])
    F.shadow_under(c)
    return c


def dojo_sign():
    """2x1 wall plaque (wall_face row 0): a dark board with the gym's motto as brush
    marks (abstract) and a red arrow pointing BACK (right to left)."""
    c = Cv(2 * T, T)
    c.rect(1, 2, 30, 12, W[0]); c.frame(0, 1, 32, 14, O)
    c.hl(2, 29, 3, W[1])
    _ink_marks(c, 4, 5, 16, 8, 7, UP[2])
    c.hl(21, 28, 8, RED[2]); c.px(22, 7, RED[2]); c.px(22, 9, RED[2]); c.px(23, 6, RED[2]); c.px(23, 10, RED[2])
    return c


# ================================================================ WAVE TOWER
WV = [P.CLOTH_DARK[0], VI[0], RV[0], RV[1], RV[2]]          # wall violets, dark -> light


def _wave_line(c, x0, x1, y, amp, period, col, phase=0):
    import math
    for x in range(x0, x1 + 1):
        yy = y + int(round(amp * math.sin((x + phase) * 2 * math.pi / period)))
        c.px(x, yy, col)


def wave_wall(c, phase=0):
    """Acoustic panels in deep violet with glowing cyan waveform inlays: a long
    slow wave on the upper panel and a fast one under the rail."""
    S2._cap(c, [SL[0], SL[1], SL[2]])
    c.rect(0, 4, 16, 24, WV[1])
    c.hl(0, 15, 4, WV[0])
    for x in (0, 8):                                           # panel seams
        c.vl(x, 5, 22, WV[0]); c.vl(x + 1, 5, 22, WV[2])
    for (x, y) in ((4, 7), (12, 9), (5, 19), (13, 17)):
        c.px(x, y, WV[2])
    _wave_line(c, 0, 15, 12, 3, 16, CYAN[1], phase)
    _wave_line(c, 0, 15, 12, 3, 16, CYAN[2], phase + 1) if phase else None
    c.rect(0, 22, 16, 2, SL[1]); c.hl(0, 15, 22, SL[2])
    c.rect(0, 24, 16, 4, WV[0])
    _wave_line(c, 0, 15, 25, 1, 4, CYAN[0], phase)
    S2._base(c, [WV[0], WV[1], WV[2]])


def floor_wave(alt=False):
    """Dark slate-violet floor tiles with a thin cyan joint glint."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, RV[0])
    c.hl(0, 15, 15, WV[0]); c.vl(15, 0, 15, WV[0])
    c.hl(0, 14, 0, RV[1]); c.vl(0, 0, 14, RV[1])
    if alt:
        c.px(6, 6, RV[1]); c.px(7, 7, RV[1])
    else:
        c.px(11, 4, RV[1])
    c.px(0, 0, CYAN[1])
    return c


def wave_stair(d, vertical=False):
    """A dilated stair run d tiles long (d = 1, 2, 4, 8): always FOUR treads, spaced d
    treads apart, so the longer runs visibly skip steps (the skipped slots show as dark
    gaps crossed by a faint cyan dashed line). Rises west -> east (or south -> north when
    vertical). Walkable floor stamp."""
    L = d * T
    c = Cv(L, T) if not vertical else Cv(T, L)

    def P_(u, v, col):          # u along the run, v across (0..15)
        if vertical:
            c.px(v, L - 1 - u, col)
        else:
            c.px(u, v, col)
    # base: the dark gap channel with a dashed cyan "skip" line
    for u in range(L):
        for v in range(1, 15):
            P_(u, v, CD[0])
        P_(u, 0, O); P_(u, 15, O)
        if u % 4 < 2:
            P_(u, 8, TE[0])
    # four treads, each 4 px long, at u = 0, 4d, 8d, 12d; lighter as they rise
    ramps = [(RV[0], RV[1], RV[2]), (RV[1], RV[2], RV[3]), (RV[1], RV[2], RV[3]), (RV[2], RV[3], VI[2])]
    for k in range(4):
        u0 = k * 4 * d
        lo, mid, hi = ramps[k]
        for u in range(u0, min(L, u0 + 4)):
            for v in range(1, 15):
                P_(u, v, mid)
            P_(u, 1, hi); P_(u, 14, lo)
        P_(u0, 1, hi)
        for v in range(1, 15):
            P_(u0, v, hi if v < 14 else mid)                     # lit nosing
            P_(min(L - 1, u0 + 3), v, lo)                        # riser shadow
        P_(u0 + 1, 7, CYAN[2]); P_(u0 + 2, 7, CYAN[1])           # tread light
    return c


def wave_stairs_up():
    """2x2 stairs into the back wall, recoloured from the wooden stairs to the tower's
    violet stone with cyan nosings."""
    c = F.stairs_up()
    m = {W[4]: CYAN[2], W[3]: RV[2], W[2]: RV[1], W[1]: RV[0], W[0]: WV[0]}
    c.recolor(0, 0, 32, 32, m)
    return c


def wave_stairs_down():
    c = F.stairs_down()
    m = {W[4]: CYAN[2], W[3]: RV[2], W[2]: RV[1], W[1]: RV[0], W[0]: WV[0]}
    c.recolor(0, 0, 32, 32, m)
    return c


def speaker():
    """1x2 floor speaker cabinet with a big cone and a tweeter (place: floor)."""
    c = Cv(T, 2 * T)
    block(c, 1, 2, 14, 4, 26, (CD[0], CD[1], CD[2]), (CD[0], CD[1], CD[2]))
    c.ellipse(8, 11.5, 3, 3, M[1]); c.ellipse(8, 11.5, 1.5, 1.5, CD[0])     # tweeter
    c.ellipse(8, 21.5, 5.5, 5.5, M[0]); c.ellipse(8, 21.5, 4.3, 4.3, CD[1])
    c.ellipse(8, 21.5, 2, 2, M[2]); c.px(7, 20, M[3])
    c.px(3, 29, CYAN[1])                                                      # power light
    return c


def scope(frame):
    """2x1 oscilloscope screen for the wall face (row 0 or 1): green trace, 2 frames."""
    import math
    c = Cv(2 * T, T)
    c.rect(0, 1, 32, 14, M[1]); c.frame(0, 1, 32, 14, O)
    c.hl(1, 30, 2, M[2])
    c.rect(2, 3, 20, 10, CD[0]); c.frame(2, 3, 20, 10, O)
    for x in range(3, 21, 4):
        c.vl(x, 4, 11, P.TALL_GRASS[0])
    c.hl(3, 20, 7, P.TALL_GRASS[0])
    for x in range(3, 21):
        y = 7 + int(round(2.6 * math.sin((x + frame * 3) * 2 * math.pi / (8 if frame == 0 else 6))))
        c.px(x, y, P.HP_GREEN[1])
    for i, col in enumerate((RED[2], Y[2], CYAN[2])):
        c.ellipse(26.5, 5 + i * 3.2, 1.6, 1.4, M[0]); c.px(26, 5 + i * 3, col)
    return c


def cable(conn):
    """Floor cable run overlay (detail layer, walkable), by connection: two bundled
    cables, dark rubber with a cyan signal one."""
    c = Cv(T, T)
    conn = ''.join(d for d in 'nesw' if d in conn)
    pts = set()
    if 'e' in conn or 'w' in conn or not conn:
        x0 = 0 if 'w' in conn else 7
        x1 = 15 if 'e' in conn else 8
        for x in range(x0, x1 + 1):
            pts.add((x, 7)); pts.add((x, 9))
    if 'n' in conn or 's' in conn:
        y0 = 0 if 'n' in conn else 7
        y1 = 15 if 's' in conn else 9
        for y in range(y0, y1 + 1):
            pts.add((7, y)); pts.add((9, y))
    for (x, y) in pts:
        c.px(x, y, CD[0] if (x + y) % 2 == 0 or x == 9 or y == 9 else CD[1])
    for (x, y) in pts:
        if x == 9 or y == 9:
            c.px(x, y, TE[1])
    for (x, y) in pts:
        c.px(x + 1 if (x, y + 1) not in pts else x, y + 1, SH)
    if len(conn) <= 1:                           # a plug at the free end
        c.rect(6, 6, 5, 5, M[1]); c.frame(6, 6, 5, 5, O); c.px(8, 8, CYAN[2])
    return c


def wave_dais():
    """4x2 top-floor dais: stepped violet platform with a cyan ring and a mixing desk."""
    c = Cv(4 * T, 2 * T)
    block(c, 1, 2, 62, 18, 10, (RV[1], RV[2], RV[3]), (WV[0], WV[1], RV[0]))
    c.ellipse_ring(32, 11, 18, 6, CYAN[1])
    c.ellipse_ring(32, 11, 12, 4, CYAN[0])
    # mixing desk at the back
    block(c, 22, 1, 20, 4, 5, (CD[0], CD[1], CD[2]), (CD[0], CD[1], CD[1]), shadow=False)
    for x in range(24, 40, 3):
        c.px(x, 3, (Y[2], CYAN[2], RED[2])[x % 3])
    F.shadow_under(c)
    return c


# ================================================================ CONFERENCE
def conference_wall(c):
    """Pale ash panelling with a tall snowy window band and a slim brass rail."""
    S2._cap(c, W)
    c.rect(0, 4, 16, 14, W[3])
    c.rect(2, 6, 12, 10, SK[1]); c.frame(1, 5, 14, 12, W[1])
    c.hl(2, 13, 6, SK[2]); c.px(4, 9, WH[3]); c.px(10, 12, WH[3]); c.px(7, 7, WH[3])
    c.rect(2, 13, 12, 3, WH[2]); c.hl(2, 13, 13, WH[3])                 # snow on the sill outside
    c.vl(8, 6, 15, W[1])
    _rail_brass(c, 18)
    S._wainscot(c, 21, 27, [W[1], W[2], W[3], W[4]])
    S2._base(c, W)


def _rail_brass(c, y):
    c.hl(0, 15, y, OS); c.hl(0, 15, y + 1, Y[2]); c.hl(0, 15, y + 2, Y[1])


def floor_conference(alt=False):
    """Deep blue carpet with a faint woven diamond."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, BL[0])
    for y in range(T):
        for x in range(T):
            if (x + y) % 8 == 0 or (x - y) % 8 == 0:
                c.px(x, y, UF[1])
    if alt:
        c.px(8, 8, BL[1])
    return c


def table_piece(part, card=None):
    """Long conference table, seen in 3/4, one tile wide x 2 tall per piece
    (part 'l', 'm', 'r'): polished top with a name card + water glass (card = colour
    index or None), wooden apron below. Solid."""
    c = Cv(T, 2 * T)
    x0 = 1 if part == 'l' else 0
    x1 = 14 if part == 'r' else 15
    c.rect(x0, 4, x1 - x0 + 1, 13, W[2])
    c.hl(x0, x1, 4, W[3]); c.hl(x0, x1, 5, W[4] if part != 'r' else W[3])
    c.rect(x0, 17, x1 - x0 + 1, 7, W[1]); c.hl(x0, x1, 17, W[0])
    c.hl(x0, x1, 23, W[0])
    c.hl(x0, x1, 3, O); c.hl(x0, x1, 24, O)
    if part == 'l':
        c.vl(0, 3, 24, O); c.vl(1, 4, 23, W[3])
        c.rect(2, 24, 2, 5, W[0]); c.vl(1, 24, 29, O); c.vl(4, 24, 29, O)
    if part == 'r':
        c.vl(15, 3, 24, O)
        c.rect(12, 24, 2, 5, W[0]); c.vl(11, 24, 29, O); c.vl(14, 24, 29, O)
    for x in range(x0 + 1, x1 + 1):
        c.px(x, 25, SH)
    if card is not None:
        cols = (TE, Y, VI, RED, GR, BL)[card % 6]
        # name card: a little white tent with a colour band (no letters)
        c.rect(3, 9, 7, 4, WH[3]); c.hl(3, 9, 12, WH[1]); c.frame(2, 8, 9, 6, O)
        c.hl(4, 8, 10, cols[1])
        # water glass
        c.rect(12, 7, 3, 5, GL[2]); c.frame(11, 6, 5, 7, O); c.px(12, 8, WH[3]); c.hl(12, 14, 11, GL[1])
    return c


def pause_console_cell(kind, keys=0):
    """The PAUSE console is 6 cells wide x 2 tall (place: wall). kind 'top' (cell row 0:
    brushed steel header with a status lamp per cell; lit green when both keys of the cell
    are turned) or 'slots' (cell row 1: two key slots, `keys` = 0, 1 or 2 turned)."""
    c = Cv(T, T)
    if kind == 'top':
        c.rect(0, 2, 16, 14, M[1]); c.hl(0, 15, 1, O); c.hl(0, 15, 2, M[3]); c.hl(0, 15, 3, M[2])
        lit = keys == 2
        c.ellipse(8, 9, 3, 3, O)
        c.ellipse(8, 9, 2.2, 2.2, P.HP_GREEN[1] if lit else CD[1])
        if lit:
            c.px(7, 8, WH[3])
        return c
    c.rect(0, 0, 16, 14, M[1]); c.hl(0, 15, 14, M[0]); c.hl(0, 15, 15, O)
    for i, sx in enumerate((4, 11)):
        c.ellipse(sx, 6, 2.6, 2.6, Y[0]); c.ellipse(sx, 6, 1.8, 1.8, Y[1])
        c.px(sx, 6, CD[0])
        if keys > i:      # a turned brass key: bow sticks out sideways
            c.hl(sx - 1, sx + 3, 6, Y[2]); c.rect(sx + 3, 4, 2, 5, Y[2]); c.frame(sx + 2, 3, 4, 7, O)
            c.px(sx, 10, P.HP_GREEN[1])
        else:
            c.vl(sx, 5, 7, CD[0]); c.px(sx, 10, RED[0])
    return c


def pause_lever(up):
    """1x2 big red PAUSE lever on a steel base (place: wall, next to the console)."""
    c = Cv(T, 2 * T)
    block(c, 1, 16, 14, 4, 12, (M[0], M[1], M[2]), (M[0], M[1], M[2]))
    c.hl(3, 12, 26, Y[1]); c.hl(3, 12, 27, CD[0])                 # hazard stripe
    for x in range(3, 13, 2):
        c.px(x, 27, Y[1])
    c.rect(6, 18, 4, 3, CD[0])
    if up:
        c.rect(7, 4, 2, 15, M[2]); c.vl(7, 4, 18, M[3])
        c.ellipse(8, 4, 3.5, 3.2, RED[1]); c.px(7, 3, RED[2])
    else:
        c.rect(7, 18, 2, 3, M[2])
        c.rect(8, 19, 6, 2, M[2])
        c.ellipse(13, 20, 2.8, 2.6, RED[1]); c.px(12, 19, RED[2])
    c.outline_alpha(O)
    return c


def banner(ci):
    """1x2 hanging banner for the wall face: plain colour bands (no symbols)."""
    ramps = [(TE, Y), (VI, WH), (RED, WH), (GR, Y), (BL, WH)][ci % 5]
    c = Cv(T, 2 * T)
    c.hl(2, 13, 1, W[1]); c.hl(2, 13, 2, O)
    a, b = ramps
    for y in range(3, 26):
        band = a if (y - 3) // 8 != 1 else b
        c.hl(4, 11, y, band[1] if len(band) < 4 else band[2])
        c.px(4, y, band[2] if len(band) < 4 else band[3])
    for x in range(4, 12):
        c.px(x, 26 + (1 if x in (7, 8) else 0), a[1])
    c.vl(3, 3, 26, O); c.vl(12, 3, 26, O)
    for x in range(4, 12):
        c.px(x, 27 + (1 if x in (7, 8) else 0), O)
    return c


# ================================================================ ONTARIO HOUSE
def wood_stove(frame):
    """1x2 cast-iron wood stove with a stovepipe into the wall; fire flickers."""
    c = Cv(T, 2 * T)
    c.rect(6, 0, 4, 13, CD[1]); c.vl(6, 0, 12, CD[2]); c.vl(9, 0, 12, CD[0])
    c.hl(5, 10, 4, CD[2])
    block(c, 1, 13, 14, 4, 14, (CD[0], CD[1], CD[2]), (CD[0], CD[1], CD[1]))
    c.rect(4, 19, 8, 6, O)
    fire = (P.CLOTH_ORANGE[1], Y[2], RED[1]) if frame == 0 else (Y[2], P.CLOTH_ORANGE[2], P.CLOTH_ORANGE[1])
    c.rect(5, 21, 6, 3, fire[0]); c.px(6, 20, fire[1]); c.px(9, 20, fire[2]); c.px(7, 22, fire[1])
    c.px(8, 21, Y[2])
    c.rect(2, 29, 12, 2, CD[0])
    c.hl(2, 13, 31, SH)
    return c


def boots_mat():
    """1x1 boot tray by the door with two pairs of wet winter boots."""
    c = Cv(T, T)
    c.rect(1, 6, 14, 9, CD[1]); c.frame(0, 5, 16, 11, O); c.hl(1, 14, 6, CD[2])
    for x0, col in ((2, W), (9, RED)):
        for k in range(2):
            bx = x0 + k * 3
            c.rect(bx, 3, 3, 8, col[1] if col is W else col[1]); c.frame(bx - 1, 2, 5, 10, O)
            c.px(bx, 4, col[3] if col is W else col[2])
            c.hl(bx, bx + 2, 10, WH[2])                              # snow on the soles
    c.px(5, 13, GL[2]); c.px(12, 13, GL[2])                          # melt puddles
    return c


def hockey_sticks():
    """1x2 hockey sticks and a toque leaning on the wall (place: wall)."""
    c = Cv(T, 2 * T)
    for x0, col in ((4, W[2]), (9, CD[1])):
        for y in range(3, 26):
            c.px(x0 + (y - 3) // 12, y, col)
            c.px(x0 + 1 + (y - 3) // 12, y, col)
        c.rect(x0 + 1, 25, 5, 2, col); c.hl(x0 + 1, x0 + 5, 25, WH[2])
    c.hl(4, 6, 8, WH[3]); c.hl(9, 11, 9, WH[3])                     # tape
    c.outline_alpha(O)
    c.hl(2, 14, 28, SH)
    return c


def toque_hooks():
    """2x1 wall row of coat hooks with a red toque, a plaid scarf and mittens (wall_face)."""
    c = Cv(2 * T, T)
    c.rect(1, 3, 30, 3, W[2]); c.frame(0, 2, 32, 5, O); c.hl(1, 30, 3, W[3])
    c.ellipse(7, 10, 4, 4, RED[1]); c.rect(3, 10, 9, 3, RED[1]); c.hl(3, 11, 12, WH[2]); c.px(7, 5, WH[3])
    for y in range(7, 15):
        c.hl(15, 18, y, RED[1] if (y // 2) % 2 else CD[1])
    c.vl(16, 7, 14, CD[0])
    c.rect(23, 7, 4, 6, BL[1]); c.rect(27, 8, 3, 5, BL[1]); c.hl(23, 29, 12, WH[2])
    c.outline_alpha(O)
    return c


def snow_shovel():
    """1x2 snow shovel leaning in a corner (place: wall)."""
    c = Cv(T, 2 * T)
    c.vl(8, 2, 20, W[2]); c.vl(9, 2, 20, W[1])
    c.hl(6, 11, 2, CD[1])
    c.rect(4, 20, 9, 8, BL[1]); c.hl(4, 12, 20, BL[2]); c.hl(4, 12, 27, M[2])
    c.rect(5, 24, 7, 3, WH[2])
    c.outline_alpha(O)
    c.hl(3, 13, 29, SH)
    return c


# ================================================================ SORTING ROOM
POSTG = [P.TALL_GRASS[0], P.CLOTH_GREEN[0], P.CLOTH_GREEN[1]]


def post_wall(c):
    """Old post-office wall: cream plaster over a bottle-green wainscot, a dark rail."""
    S2._cap(c, W)
    c.rect(0, 4, 16, 14, P.WALL_CREAM[2])
    for (x, y) in ((3, 7), (11, 12), (6, 15), (13, 6)):
        c.px(x, y, P.WALL_CREAM[1])
    c.vl(9, 8, 11, P.WALL_CREAM[1]); c.px(10, 12, P.WALL_CREAM[1])     # a plaster crack
    c.hl(0, 15, 18, OS); c.hl(0, 15, 19, W[1]); c.hl(0, 15, 20, W[0])
    S._wainscot(c, 21, 27, [POSTG[0], POSTG[0], POSTG[1], POSTG[2]])
    S2._base(c, W)


def floor_post(alt=False):
    """Worn honey boards with old nail heads."""
    c = S.wood_floor(W[2], W[1], W[3], (5, None, 12, None) if not alt else (None, 2, None, 9))
    c.px(3, 1, W[0]); c.px(9, 9, W[0])
    return c


def envelope(c, x, y, col=None, mark=True):
    col = col or WH[2]
    c.rect(x, y, 5, 3, col); c.px(x + 2, y + 1, UP[0])
    if mark:
        c.px(x + 3, y, RED[1])


def pigeonholes(cols):
    """cols x 2 wall unit of wooden pigeonholes stuffed with envelopes (place: wall)."""
    w = cols * T
    c = Cv(w, 2 * T)
    block(c, 0, 1, w, 3, 28, (W[0], W[1], W[2]), (W[0], W[1], W[2]))
    import random
    r = random.Random(cols)
    for row in range(4):
        y = 5 + row * 6
        for k in range((w - 4) // 6):
            x = 2 + k * 6
            c.rect(x, y, 5, 5, W[0])
            c.hl(x, x + 4, y + 5, W[2])
            n = r.randint(0, 3)
            if n:
                c.rect(x, y + 2, 5, 3, (WH[2], UP[1], WH[1], P.WALL_CREAM[2])[n])
                c.px(x + 1, y + 1, WH[3] if n > 1 else W[0])
                c.px(x + 1 + r.randint(0, 2), y + 3, CD[1])          # a scribble
    F.shadow_under(c)
    return c


def sorting_table():
    """2x2 sorting table heaped with envelopes, a parcel and a brass bell (solid)."""
    c = Cv(2 * T, 2 * T)
    block(c, 1, 6, 30, 12, 9, (W[1], W[2], W[3]), (W[0], W[1], W[2]))
    c.rect(3, 26, 2, 4, W[0]); c.rect(27, 26, 2, 4, W[0])
    for (x, y, col) in ((4, 8, WH[3]), (8, 9, UP[1]), (6, 12, WH[2]), (12, 10, WH[3]), (17, 13, UP[2]),
                        (21, 8, WH[2]), (10, 14, P.WALL_CREAM[2])):
        envelope(c, x, y, col)
        c.frame(x - 1, y - 1, 7, 5, OS)
        envelope(c, x, y, col)
    c.rect(23, 11, 6, 5, P.SAND[1]); c.frame(22, 10, 8, 7, O); c.vl(25, 11, 15, P.CLOTH_ORANGE[0])
    c.ellipse(27, 7, 2, 2, Y[1]); c.px(26, 6, Y[2])
    F.shadow_under(c)
    return c


def mail_sack():
    """1x1 bulging canvas mail sack, tied at the top (solid)."""
    c = Cv(T, T)
    c.ellipse(8, 15, 6, 1.2, SH)
    c.ellipse(8, 10, 6, 5, P.SAND[0]); c.ellipse(7, 9, 4, 3.4, P.SAND[1])
    c.rect(6, 2, 4, 4, P.SAND[0]); c.hl(5, 10, 5, W[0])
    c.px(6, 3, P.SAND[2])
    c.hl(4, 12, 11, P.CLOTH_BLUE[1])                                 # a blue band
    c.outline_alpha(O)
    return c


def envelopes_floor(seed):
    """1x1 transparent overlay: a few envelopes lying on the floor (walkable, detail)."""
    import random
    r = random.Random(seed)
    c = Cv(T, T)
    for _ in range(3):
        x, y = r.randint(1, 10), r.randint(1, 12)
        c.rect(x, y, 5, 3, (WH[3], UP[1], WH[2])[r.randint(0, 2)])
        c.hl(x, x + 4, y + 3, SH)
        c.px(x + 1, y + 1, CD[1]); c.px(x + 2, y + 1, CD[1])
    return c


def stamp_machine(frame):
    """2x2 old cast-iron zip-code stamping machine: brass number wheels, a hand crank,
    an envelope under the press (frame 1: the press comes down, a red mark appears)."""
    c = Cv(2 * T, 2 * T)
    c.ellipse(16, 30, 13, 1.5, SH)
    block(c, 3, 20, 26, 3, 9, (CD[0], CD[1], CD[2]), (CD[0], CD[1], CD[1]))
    c.rect(6, 3, 20, 17, CD[1]); c.frame(5, 2, 22, 18, O); c.hl(6, 25, 3, CD[2])
    for i in range(5):                          # brass digit wheels (abstract ticks, no digits)
        x = 8 + i * 3
        c.rect(x, 6, 2, 5, Y[1]); c.px(x, 6, Y[2]); c.px(x + 1, 8, CD[0] if (i + frame) % 2 else Y[0])
    c.rect(8, 13, 16, 2, M[1])
    py = 15 if frame == 0 else 18                  # the press head
    c.rect(13, py, 6, 3, M[2]); c.frame(12, py - 1, 8, 5, O)
    envelope(c, 13, 21, WH[3], mark=False)
    if frame == 1:
        c.px(15, 22, RED[1]); c.px(16, 22, RED[1])
    # crank on the right
    c.ellipse(28, 10, 2.5, 2.5, M[1]); c.vl(28, 4, 10, M[2]); c.rect(27, 3, 3, 2, RED[1])
    c.outline_alpha(O)
    return c


def letter_chute():
    """1x2 brass letter chute in the wall face (wall_face, both rows)."""
    c = Cv(T, 2 * T)
    c.rect(4, 0, 8, 32, Y[1]); c.vl(4, 0, 31, Y[2]); c.vl(11, 0, 31, Y[0])
    c.frame(3, 0, 10, 32, O)
    c.rect(5, 18, 6, 3, CD[0]); c.hl(5, 10, 17, Y[2])
    for y in (4, 10, 26):
        c.hl(5, 10, y, Y[0])
    c.rect(6, 6, 4, 2, GL[1])
    return c


# ================================================================ build
def build(sh, st, g):
    sh.new_row()
    # ---- DOJO
    S2._wall_theme(sh, 'dojo', dojo_wall, W)
    sh.new_row()
    S2._floor(sh, 'tatami', floor_tatami(), floor_tatami(True))
    S2._floor(sh, 'dojo_boards', floor_dojo_boards(), floor_dojo_boards(True))
    sh.new_row()
    for i in range(3):
        st('scroll_equation_%d' % (i + 1), scroll(11 + i * 7), ['B', 'B'], place='wall_face',
           note='Hanging scroll of brush-mark derivations (abstract, no letters); wall rows 0-1.')
    st('abacus_rack', abacus_rack(), ['BB', 'BB'], place='wall', note='Rack of two big abaci (weapon-rack stand-in).')
    st('sliderule_rack', sliderule_rack(), ['BB', 'BB'], place='wall', note='Rack of slide rules on pegs.')
    st('training_dummy', training_dummy(), ['O', 'B'], place='floor',
       note='Makiwara training post with a chalk arrow pointing back (backward pass).')
    st('paper_lantern', paper_lantern(0), ['O', 'B'], frames=[paper_lantern(1)], ms=[700, 500], place='floor',
       note='Standing paper lantern, warm flicker.')
    st('hanging_lantern', hanging_lantern(0), ['b'], frames=[hanging_lantern(1)], ms=[800, 600],
       place='wall_face', note='Round red paper lantern for wall row 0.')
    st('shoji_door', shoji_door(False), ['BB', 'BB'], place='wall_face',
       note='Sliding paper door set into the wall face (closed). Swap with shoji_door_open.')
    st('shoji_door_open', shoji_door(True), ['BB', 'BB'], place='wall_face',
       note='The same door slid open (dark doorway). Put a warp/stairs behind as needed.')
    st('dojo_dais', dojo_dais(), ['BBBB', 'BBBB', 'bbbb'], place='wall',
       note='Leader dais: folding screen on the wall rows, tatami platform, cushion; the step row is walkable.')
    st('dojo_sign', dojo_sign(), ['bb'], place='wall_face', note='Dark motto board (brush marks) with a red backward arrow.')
    sh.new_row()
    # ---- WAVE TOWER
    S2._wall_theme(sh, 'wave', lambda c: wave_wall(c, 0), [RV[0], RV[1], RV[2]],
                   frames_fn=lambda c: wave_wall(c, 4), ms=600)
    sh.new_row()
    S2._floor(sh, 'wave', floor_wave(), floor_wave(True))
    sh.new_row()
    for d in (1, 2, 4, 8):
        st('wave_stair_d%d' % d, wave_stair(d), ['b' * d], place='floor', base_layer='ground',
           note='Dilated stair run, %d tile(s) long, 4 treads spaced %d apart, rising west to east. Ground layer.' % (d, d))
    sh.new_row()
    for d in (1, 2, 4, 8):
        st('wave_stair_d%d_v' % d, wave_stair(d, True), ['b'] * d, place='floor', base_layer='ground',
           note='Same, %d tile(s) long, rising south to north.' % d)
    sh.new_row()
    st('wave_stairs_up', wave_stairs_up(), ['BB', 'bb'], place='wall_face', base_layer='ground',
       note='Stairs up in violet stone (like stairs_up: ground layer on the wall rows, warp on the lower row).')
    st('wave_stairs_down', wave_stairs_down(), ['BB', 'bb'], place='floor', base_layer='ground',
       note='Stairs down in violet stone (like stairs_down).')
    st('speaker', speaker(), ['O', 'B'], place='floor', note='Floor speaker cabinet, big cone + tweeter.')
    st('oscilloscope', scope(0), ['bb'], frames=[scope(1)], ms=[450, 450], place='wall_face',
       note='Wall oscilloscope, green trace changes between 2 frames (wall row 0 or 1).')
    st('wave_dais', wave_dais(), ['BBBB', 'BBBB'], place='floor', note='Top-floor dais with a cyan ring and mixing desk.')
    sh.new_row()
    at, bykey = {}, {}
    for conn in ('', 'n', 'e', 's', 'w', 'ns', 'ew', 'ne', 'es', 'sw', 'nw', 'nes', 'esw', 'nsw', 'new', 'nesw'):
        bykey[conn] = sh.tile('cable_' + (conn or 'plug'), cable(conn))
    at['byConnection'] = bykey
    sh.autotiles['cable'] = at
    sh.new_row()
    # ---- CONFERENCE
    S2._wall_theme(sh, 'conference', conference_wall, W)
    sh.new_row()
    S2._floor(sh, 'conference', floor_conference(), floor_conference(True))
    for p in ('l', 'm', 'r'):
        sh.tile('ctable_%s_top' % p, table_piece(p).crop(0, 0, T, T), solid=True)
        sh.tile('ctable_%s' % p, table_piece(p).crop(0, T, T, T), solid=True)
    for k in range(6):
        sh.tile('ctable_m_top_card%d' % k, table_piece('m', k).crop(0, 0, T, T), solid=True)
    sh.new_row()
    sh.tile('pause_top', pause_console_cell('top', 0), solid=True)
    sh.tile('pause_top_lit', pause_console_cell('top', 2), solid=True)
    for k in range(3):
        sh.tile('pause_slots_%d' % k, pause_console_cell('slots', k), solid=True)
    st('pause_lever_up', pause_lever(True), ['B', 'B'], place='wall', note='Big red PAUSE lever, up (armed).')
    st('pause_lever_down', pause_lever(False), ['B', 'B'], place='wall', note='The lever pulled down (pause engaged).')
    for i in range(5):
        st('banner_band_%d' % (i + 1), banner(i), ['b', 'b'], place='wall_face',
           note='Plain colour-band banner (no symbols, no real flags), wall rows 0-1.')
    sh.new_row()
    # ---- ONTARIO HOUSE
    st('wood_stove', wood_stove(0), ['B', 'B'], frames=[wood_stove(1)], ms=[300, 300], place='wall',
       note='Cast-iron wood stove with a stovepipe into the wall, fire flickers.')
    sh.tile('boots_mat', boots_mat(), solid=True)
    st('hockey_sticks', hockey_sticks(), ['O', 'B'], place='wall', note='Hockey sticks leaning on the wall.')
    st('toque_hooks', toque_hooks(), ['bb'], place='wall_face', note='Coat hooks with a toque, scarf and mittens (wall row 1).')
    st('snow_shovel', snow_shovel(), ['O', 'B'], place='wall', note='Snow shovel leaning in a corner.')
    sh.new_row()
    # ---- SORTING ROOM
    S2._wall_theme(sh, 'post', post_wall, W)
    sh.new_row()
    S2._floor(sh, 'post_boards', floor_post(), floor_post(True))
    st('pigeonholes_2x2', pigeonholes(2), ['BB', 'BB'], place='wall', note='Wooden pigeonholes stuffed with envelopes.')
    st('pigeonholes_3x2', pigeonholes(3), ['BBB', 'BBB'], place='wall', note='Wider pigeonhole unit.')
    st('sorting_table', sorting_table(), ['OO', 'BB'], place='floor', note='Sorting table heaped with envelopes.')
    sh.tile('mail_sack', mail_sack(), solid=True)
    for k in range(2):
        sh.tile('envelopes_floor_%d' % (k + 1), envelopes_floor(k + 3))
    st('stamp_machine', stamp_machine(0), ['OO', 'BB'], frames=[stamp_machine(1)], ms=[900, 250], place='floor',
       note='Zip-code stamping machine: the press comes down every second (2 frames).')
    st('letter_chute', letter_chute(), ['B', 'B'], place='wall_face', note='Brass letter chute in the wall face.')
    sh.new_row()


NAMES_DOC = None   # filled by docs (list of new names)
