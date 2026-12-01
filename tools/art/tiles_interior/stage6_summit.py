"""ART-S6 interior pieces (Stage 6), appended to the interior sheet:

- VICTORY ROAD (cave): wall themes `cave` / `cave_deep`, floors `cave` / `cave_deep`, blob
  autotiles `cave_wall` / `cave_wall_deep` (irregular rock masses) and `cave_water`
  (underground pool), rough water (Normalize), cave ledges (Backprop), steps, rubble,
  glowing fungus (encounters), glow moss, stalagmites, ore, crystals, a drop hole, a carved
  node plate for graph floors, mine timbers, ladders, a daylight opening, an ore cart.
- THE LEAGUE: shared marble hall (`league`, rug `rug_league`, door, banners, braziers), and the
  four chambers with their own walls, floors and props: Scale (Radford: compute hall, giant
  learning-rate dial, countdown, 7-segment digits, compute gauge), Fine-tuning (Howard:
  workshop classroom), Evaluation (Li: gallery of labelled pictures, temperature dial),
  Alignment (Russell: study-courtroom, scales, brass guardrail), the Champion's lecture
  theatre (Karpathy: long blackboard, tiered benches) and the Hall of Fame.
- THE LEADERBOARD WORLD: normal and tampered rows, headers, walls, numerals, ranks, progress
  bars, glitch cells, re-sort arrows, place thumbnails, the throne of leaderboard tiers, the
  plain terminal, the twelve labs' pause-key pedestals (plain / key turned), the glass
  sandbox for the epilogue.

build(sh, st, g) is called at the very end of build.build(), after stage5_rain.build, so no
existing tile id moves (append-only). Everything is drawn in code with palette colours.
"""
import os
import sys

from cv import T, Cv, O, OS, SH, P, block, darker
import stage2 as S2
import structure as S

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'tiles_exterior'))
import ground as EG  # noqa: E402  (blob masks and keys, shared with the exterior sheets)

W = P.WOOD
WH = P.WHITE
M = P.METAL
CD = P.CLOTH_DARK
Y = P.CLOTH_YELLOW
RED = P.CLOTH_RED
GR = P.CLOTH_GREEN
BL = P.CLOTH_BLUE
VI = P.CLOTH_VIOLET
PK = P.CLOTH_PINK
OR = P.CLOTH_ORANGE
TE = P.ROOF_TEAL
GL = P.GLASS
ST = P.STONE
SL = P.ROOF_SLATE
RK = P.ROCK
RV = P.ROOF_VIOLET
RB = P.ROOF_BLUE
RR = P.ROOF_RED
WC = P.WALL_CREAM
TR = P.TREE
UF = P.UI_FRAME
HG = P.HP_GREEN
HR = P.HP_RED

# cave rock: violet-grey granite; deep cave: slate-blue basalt
CAVE = [RK[0], RK[1], RK[2], RK[3]]
DEEP = [CD[0], SL[0], SL[1], SL[2]]

# the twelve labs (TYPE_IDS minus classic/glitch) and their key colours (dark, mid, light)
LABS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai',
        'meta', 'microsoft', 'alibaba']
LAB_RAMP = {   # matches the type chips (ui/type_<lab>.png)
    'anthropic': OR, 'openai': (TE[0], TE[1], TE[2]), 'google': (RB[0], RB[1], RB[2]), 'zhipu': (RV[0], RV[1], RV[2]),
    'deepseek': (UF[0], UF[1], UF[2]), 'mistral': (Y[0], Y[1], Y[2]), 'moonshot': (P.GRASS[0], P.GRASS[1], P.GRASS[2]),
    'cohere': (W[0], W[1], W[2]), 'xai': (CD[0], CD[1], CD[2]), 'meta': (GL[0], GL[1], GL[2]),
    'microsoft': (RR[0], RR[1], RR[2]), 'alibaba': (P.SKIN[0], P.SKIN[1], P.SKIN[2]),
}


def glyph(c, x, y, rows, col, shade=None):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == '#':
                c.px(x + i, y + j, col)
                if shade:
                    c.px(x + i + 1, y + j + 1, shade) if c.get(x + i + 1, y + j + 1)[3] == 0 else None


# =================================================================== VICTORY ROAD
def cave_wall(ramp):
    def fn(c):
        """Rough rock face: a dark ceiling band, irregular strata (lit tops, dark cracks, a
        few vertical fissures, a lit boulder knob), a dark foot."""
        c.rect(0, 0, 16, 32, ramp[1])
        c.hl(0, 15, 0, O)
        c.rect(0, 1, 16, 3, ramp[0])
        # strata: each a wavy lit top line and a dark underside
        for y0, ph in ((5, 0), (12, 5), (19, 2), (25, 7)):
            for x in range(16):
                yy = y0 + (1 if (x + ph) % 7 in (2, 3, 4) else 0)
                c.px(x, yy, ramp[2])
                c.px(x, yy - 1, ramp[0])
        for x, y0, y1 in ((3, 6, 10), (11, 13, 17), (6, 20, 24), (14, 26, 28)):
            c.vl(x, y0, y1, ramp[0])
            c.vl(x + 1, y0 + 1, y1, ramp[2]) if x < 15 else None
        c.hl(0, 15, 30, ramp[0]); c.hl(0, 15, 31, O)
    return fn


def floor_cave(ramp, alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, ramp[1])
    marks = [(2, 3), (10, 2), (6, 9), (13, 11), (3, 13)] if not alt else [(4, 5), (11, 7), (8, 13)]
    for i, (x, y) in enumerate(marks):
        c.px(x, y, ramp[2]); c.px(x + 1, y, ramp[2] if i % 2 else ramp[0]); c.px(x + 1, y + 1, ramp[0])
    if alt:   # a little gravel patch
        for x, y in ((2, 10), (3, 11), (5, 10), (12, 3), (13, 2)):
            c.px(x, y, ramp[2])
            c.px(x, y + 1, ramp[0])
    return c


def _blob_tile(nb, inside_fn, outside_fn, frame=0, shift=0):
    """Render one 16x16 blob piece from a 48x48 neighbourhood mask (exterior rules)."""
    mask = EG._area_mask(nb)
    N = 48

    def m(x, y):
        y -= shift
        if 0 <= x < N and 0 <= y < N:
            return mask[y][x]
        return True
    c = Cv(T, T)
    for ty in range(T):
        for tx in range(T):
            x, y = tx + 16, ty + 16
            if not m(x, y):
                c.px(tx, ty, outside_fn(x, y, m))
                continue
            c.px(tx, ty, inside_fn(x, y, m, frame))
    return c


def cave_wall_blob(ramp, floor_ramp):
    """Rock mass on the cave floor: top lit at the rim, a tall striated face on the south side."""
    fl = floor_cave(floor_ramp)

    def outside(x, y, m):
        if m(x, y - 1) or m(x, y - 2):
            return darker(fl.get(x % 16, y % 16))            # shadow at the foot
        if m(x, y + 1) or m(x + 1, y) or m(x - 1, y):
            return OS
        return fl.get(x % 16, y % 16)

    def inside(x, y, m, f):
        es, en = not m(x, y + 1), not m(x, y - 1)
        ew, ee = not m(x - 1, y), not m(x + 1, y)
        down = next((k for k in range(1, 18) if not m(x, y + k)), 99)
        up = next((k for k in range(1, 18) if not m(x, y - k)), 99)
        if down <= 14:
            if es or ew or ee or down == 14:
                return O
            if down == 13:
                return ramp[3]
            if down <= 2:
                return ramp[0]
            k = (x * 7 + (y // 5) * 3) % 11
            if k in (0, 1) and down <= 11:
                return ramp[0]
            if k == 5 or not m(x - 2, y) or down == 12:
                return ramp[2]
            if not m(x + 2, y):
                return ramp[0]
            return ramp[1]
        if en or ew or ee:
            return O
        if up <= 2 or not m(x - 2, y):
            return ramp[2]
        if not m(x + 2, y):
            return ramp[0]
        h = (x * 13 + y * 7) % 23
        return ramp[2] if h == 0 else ramp[0] if h == 1 else ramp[1]
    return inside, outside


def cave_water_blob(floor_ramp):
    fl = floor_cave(floor_ramp)

    def outside(x, y, m):
        if m(x, y + 1) or m(x + 1, y) or m(x - 1, y) or m(x, y - 1):
            return floor_ramp[2] if (x + y) % 3 else floor_ramp[0]
        return fl.get(x % 16, y % 16)

    def inside(x, y, m, f):
        if not m(x, y - 1):
            return floor_ramp[0]
        if not (m(x - 1, y) and m(x + 1, y) and m(x, y + 1)):
            return floor_ramp[0] if (x + y) % 2 else SL[0]
        if not m(x, y - 2):
            return SL[0]                                   # the bank's dark reflection
        xx, yy = x % 16, y % 16
        for rx, ry, ln in ((3, 4, 3), (10, 9, 4), (5, 13, 2)):
            sx = (rx + f * 2) % 16
            if yy == ry and (xx - sx) % 16 < ln:
                return GL[1] if (xx - sx) % 16 == 1 else SL[2]
        return SL[1]
    return inside, outside


def build_blob(sh, name, inside, outside, frames=1, props=None, ms=300, shift=0):
    """47-piece blob autotile on the interior sheet: named pieces + `blob[key]` like the
    exterior sheets (use preview_snow.blob(m, cells, name, ts='interior'))."""
    named = EG.named_pieces()
    configs = EG.all_blob_configs()
    props = props or {}
    ids = {}
    for k, nb in sorted(configs.items()):
        tiles = [_blob_tile(nb, inside, outside, f, shift) for f in range(frames)]
        tid = sh._new(tiles[0].im, props)
        if frames > 1:
            fr = [tid] + [sh._new(t.im, props) for t in tiles[1:]]
            sh.anims[tid] = [(i, ms) for i in fr]
        ids[k] = tid
    at = {nm: ids[EG.blob_key(nb)] for nm, nb in named.items()}
    at['blob'] = ids
    sh.autotiles[name] = at
    sh.new_row()
    return at


def rough_water_cave(frame):
    c = Cv(T, T)
    c.rect(0, 0, T, T, SL[1])
    for k, (x, y) in enumerate(((1, 2), (9, 5), (4, 10), (12, 13))):
        xx = (x + frame * 2) % 16
        for i in range(4):
            c.px((xx + i) % 16, y, WH[2] if i in (1, 2) else GL[2])
            c.px((xx + i + 1) % 16, y + 1, SL[0])
        c.px((xx + 2) % 16, y - 1, WH[3])
    return c


_CL = None


def cave_ledges(ramp, floor_ramp):
    """The exterior ledge shapes (ground.LEDGE_*) in cave rock."""
    fl = floor_cave(floor_ramp)
    S_ = {'m': ramp[2], 'L': ramp[3], 'o': OS, 't': ramp[2], 'h': ramp[2], 'f': ramp[1], 'd': ramp[0],
          's': floor_ramp[0], 'S': floor_ramp[0]}
    E_ = dict(S_, h=ramp[1], f=ramp[0], d=ramp[0])
    W_ = dict(S_, h=ramp[2], f=ramp[1], d=ramp[0])

    def draw(rows, lg_for, mirror=False):
        c = fl.copy()
        for j, row in enumerate(rows):
            if mirror:
                row = row[::-1]
            lg = lg_for(j)
            for i, ch in enumerate(row):
                if ch != 'g':
                    c.px(i, j, lg[ch], force=True)
        return c
    G_ = EG
    sth = lambda j: S_  # noqa: E731
    return {
        'cave_ledge_s': (draw(G_.LEDGE_S, sth), 'down'),
        'cave_ledge_s_end_w': (draw(G_.LEDGE_S_END_W, sth), 'down'),
        'cave_ledge_s_end_e': (draw(G_.LEDGE_S_END_W, sth, True), 'down'),
        'cave_ledge_w': (draw(G_.LEDGE_W, lambda j: W_), 'left'),
        'cave_ledge_w_end_n': (draw(G_.LEDGE_W_END_N, lambda j: W_), 'left'),
        'cave_ledge_e': (draw(G_.LEDGE_W, lambda j: E_, True), 'right'),
        'cave_ledge_e_end_n': (draw(G_.LEDGE_W_END_N, lambda j: E_, True), 'right'),
        'cave_ledge_corner_sw': (draw(G_.LEDGE_CORNER_SW, lambda j: W_ if j < 10 else S_), 'down'),
        'cave_ledge_corner_se': (draw(G_.LEDGE_CORNER_SW, lambda j: E_ if j < 10 else S_, True), 'down'),
    }


def cave_steps():
    c = floor_cave(CAVE)
    for k, y in enumerate((2, 7, 12)):
        c.hl(2, 13, y, CAVE[3]); c.hl(2, 13, y + 1, CAVE[2]); c.hl(2, 13, y + 2, CAVE[1])
        c.hl(2, 13, y + 3, CAVE[0])
    c.vl(1, 2, 15, OS); c.vl(14, 2, 15, OS)
    return c


def cave_rubble():
    c = floor_cave(CAVE, True)
    for cx, cy, r in ((4, 5, 2.2), (10, 4, 1.6), (8, 11, 2.6), (13, 12, 1.4), (3, 12, 1.2)):
        c.ellipse(cx, cy, r, r * 0.75, CAVE[2])
        c.px(int(cx - r / 2), int(cy - r / 2), CAVE[3])
        c.hl(int(cx - r + 1), int(cx + r - 1), int(cy + r * 0.75), CAVE[0])
    return c


def cave_fungus(frame=0, top=False):
    """Encounter patch: clumps of pale glowing mushrooms on dark moss (caps pulse)."""
    c = floor_cave(CAVE) if top else Cv(T, T)
    if not top:
        c.rect(0, 0, T, T, TR[0])
    else:
        c.rect(0, 7, T, 9, TR[0])
    glow = GL[2] if frame == 0 else GL[3]
    spots = [(2, 2), (9, 4), (5, 10), (12, 11)] if not top else [(2, 8), (9, 9), (13, 12)]
    for i, (x, y) in enumerate(spots):
        cap = (glow, TE[2], TE[1]) if i % 2 == 0 else (VI[2], RV[3] if frame else VI[2], VI[1])
        c.px(x + 1, y + 2, WC[2]); c.px(x + 1, y + 3, WC[1])
        c.hl(x, x + 2, y + 1, cap[1]); c.hl(x, x + 2, y, cap[0]); c.px(x + 2, y + 1, cap[2])
        c.px(x - 1, y + 1, cap[2]) if x > 0 else None
        c.hl(x - 1, x + 3, y + 4, TR[1])
    return c


def cave_moss_glow(frame=0):
    c = floor_cave(CAVE)
    for x, y in ((3, 4), (4, 4), (4, 5), (10, 3), (11, 3), (11, 4), (7, 10), (8, 10), (8, 11), (12, 12), (13, 12)):
        c.px(x, y, TE[2] if (x + y + frame) % 3 else TE[3])
    return c


def stalagmite():
    c = Cv(T, T)
    c.ellipse(8, 14, 5, 1.4, SH)
    for y in range(2, 15):
        half = 1 + (y - 2) * 5 // 13
        for x in range(8 - half, 8 + half + 1):
            col = CAVE[2] if x < 8 else CAVE[1]
            if x == 8 - half:
                col = CAVE[3]
            c.px(x, y, col)
        c.px(8 - half - 1, y, OS); c.px(8 + half + 1, y, OS)
    c.px(8, 1, OS)
    c.hl(4, 12, 14, CAVE[0])
    return c


def cave_rock():
    c = Cv(T, T)
    c.ellipse(8, 14, 6, 1.4, SH)
    c.ellipse(8, 9, 6.5, 5, CAVE[1]); c.ellipse(7, 8, 5, 3.6, CAVE[2]); c.ellipse(6, 7, 2.5, 1.6, CAVE[3])
    c.ellipse_ring(8, 9, 6.5, 5, OS)
    return c


def ore_vein():
    c = cave_rock()
    for x, y, col in ((6, 9, Y[2]), (7, 9, Y[1]), (9, 7, Y[1]), (10, 10, Y[2]), (11, 10, Y[0]), (5, 11, Y[0])):
        c.px(x, y, col)
    return c


def crystal(ramp, frame=0):
    c = Cv(T, T)
    c.ellipse(8, 14, 6, 1.5, SH)
    for cx, h, w in ((5, 9, 2), (9, 12, 3), (12, 7, 2)):
        for y in range(14 - h, 14):
            half = min(w, (y - (14 - h)) // 2 + 1)
            for x in range(cx - half, cx + half + 1):
                col = ramp[2] if x < cx else ramp[1]
                if x == cx - half:
                    col = ramp[2]
                c.px(x, y, col)
            c.px(cx - half - 1, y, OS) if c.get(cx - half - 1, y)[3] == 0 else None
            c.px(cx + half + 1, y, OS) if c.get(cx + half + 1, y)[3] == 0 else None
        c.px(cx, 13 - h, OS)
        c.px(cx - 1, 15 - h + 2, WH[3] if frame == 0 else ramp[2])
    if frame == 1:
        for x, y in ((3, 3), (13, 2), (8, 1)):
            c.px(x, y, WH[3])
    c.hl(2, 14, 14, ramp[0])
    return c


def cave_hole():
    c = floor_cave(CAVE)
    c.ellipse(8, 8, 6.5, 5.5, OS)
    c.ellipse(8, 8.5, 5.5, 4.5, CD[0])
    c.hl(4, 11, 4, CAVE[0])
    c.hl(5, 10, 5, CD[1])
    c.hl(4, 12, 13, CAVE[3])
    return c


def node_plate(ramp):
    """A carved stone disc set in the cave floor (to sit under a graph-floor node)."""
    c = floor_cave(ramp)
    c.ellipse(8, 8, 6.5, 6, OS)
    c.ellipse(8, 8, 5.5, 5, ramp[2])
    c.ellipse(7.5, 7.5, 4, 3.5, ramp[3])
    c.ellipse(8.5, 8.5, 2.5, 2.2, ramp[2])
    c.ellipse_ring(8, 8, 5.5, 5, ramp[0])
    return c


def stalagmite_big():
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 7, 1.6, SH)
    for y in range(3, 31):
        half = 1 + (y - 3) * 6 // 28
        for x in range(8 - half, 8 + half + 1):
            col = CAVE[2] if x < 8 else CAVE[1]
            if x == 8 - half:
                col = CAVE[3]
            if (y % 7) == 0 and x > 8 - half:
                col = CAVE[0]
            c.px(x, y, col)
        c.px(8 - half - 1, y, OS); c.px(8 + half + 1, y, OS)
    c.px(8, 2, OS)
    return c


def crystal_cluster(frame=0):
    c = Cv(2 * T, 2 * T)
    c.ellipse(16, 29, 13, 2.2, SH)
    for cx, h, w, ramp in ((7, 14, 3, (BL[0], BL[1], GL[2])), (15, 24, 4, (RV[0], RV[2], RV[3])),
                           (24, 17, 3, (BL[0], BL[1], GL[2])), (20, 10, 2, (TE[0], TE[2], TE[3])),
                           (11, 9, 2, (RV[0], RV[2], RV[3]))):
        top = 29 - h
        for y in range(top, 29):
            half = min(w, (y - top) // 2 + 1)
            for x in range(cx - half, cx + half + 1):
                c.px(x, y, ramp[2] if x <= cx - half + 1 else ramp[1])
            if c.get(cx - half - 1, y)[3] == 0:
                c.px(cx - half - 1, y, OS)
            if c.get(cx + half + 1, y)[3] == 0:
                c.px(cx + half + 1, y, OS)
        c.px(cx, top - 1, OS)
        c.px(cx - 1, top + 2, WH[3] if (frame + cx) % 2 == 0 else ramp[2])
    c.hl(3, 28, 29, CAVE[0])
    if frame:
        for x, y in ((4, 6), (27, 4), (17, 1)):
            c.px(x, y, WH[3])
    return c


def timber_frame():
    """2x2 mine support (wall_face): two posts and a cap beam over a dark gallery."""
    c = Cv(2 * T, 2 * T)
    c.rect(0, 0, 32, 32, CD[0])
    c.rect(4, 4, 24, 28, CD[1])
    for x0 in (1, 27):
        c.rect(x0, 4, 4, 28, W[1]); c.vl(x0, 4, 31, W[2]); c.frame(x0, 4, 4, 28, O)
    c.rect(0, 1, 32, 5, W[2]); c.hl(0, 31, 1, W[3]); c.frame(0, 0, 32, 6, O)
    c.px(6, 3, M[1]); c.px(25, 3, M[1])
    return c


def cave_ladder_up():
    """1x2 (wall_face): a wooden ladder up to a lit hole in the ceiling."""
    c = Cv(T, 2 * T)
    c.ellipse(8, 3, 6, 3, Y[2]); c.ellipse(8, 3, 4, 2, WH[3])
    for x in (3, 12):
        c.vl(x, 2, 31, W[2]); c.vl(x + 1, 2, 31, W[1]); c.vl(x - 1, 2, 31, O); c.vl(x + 2, 2, 31, O)
    for y in range(6, 31, 4):
        c.hl(5, 10, y, W[3]); c.hl(5, 10, y + 1, W[0])
    return c


def cave_exit_light():
    """2x2 (wall_face): a rough opening onto daylight."""
    c = Cv(2 * T, 2 * T)
    for y in range(32):
        for x in range(32):
            c.px(x, y, CAVE[1] if (x + y // 3) % 7 else CAVE[0])
    for y in range(4, 32):
        half = 11 if y > 10 else int(11 * ((y - 4) / 6.0) ** 0.5)
        for x in range(16 - half, 16 + half):
            col = WH[3] if y < 14 else P.SKY[2] if y < 22 else P.SKY[1]
            c.px(x, y, col)
        c.px(16 - half - 1, y, O); c.px(16 + half, y, O)
    c.hl(6, 25, 28, P.GRASS[2]); c.hl(6, 25, 29, P.GRASS[1]); c.hl(6, 25, 30, P.GRASS[1]); c.hl(6, 25, 31, P.GRASS[0])
    return c


def ore_cart():
    c = Cv(2 * T, T)
    c.ellipse(16, 14, 13, 1.4, SH)
    block(c, 3, 2, 26, 4, 8, (M[0], M[1], M[2]), (M[0], M[1], M[2]))
    for x, y, col in ((8, 3, Y[2]), (9, 4, Y[1]), (14, 3, CAVE[2]), (17, 4, Y[2]), (21, 3, CAVE[3]), (24, 4, Y[1])):
        c.px(x, y, col)
    for cx in (8, 23):
        c.ellipse(cx, 13, 2.5, 2, CD[1]); c.px(cx, 13, M[2])
    return c


# =================================================================== THE LEAGUE (shared)
def league_wall(c):
    """White marble with gold trim and a deep blue banner panel."""
    S2._cap(c, [Y[0], Y[1], Y[2]])
    c.rect(0, 4, 16, 24, WH[2])
    c.vl(0, 4, 27, WH[3]); c.vl(15, 4, 27, WH[0])
    for y in (9, 15):
        c.px(4, y, WH[1]); c.px(5, y + 1, WH[1]); c.px(11, y + 3, WH[1])
    c.rect(5, 6, 6, 12, BL[0]); c.frame(5, 6, 6, 12, O)
    c.vl(6, 7, 16, BL[1]); c.px(7, 18, BL[0]); c.px(8, 18, BL[0]); c.px(7, 19, O); c.px(8, 19, O)
    c.px(7, 10, Y[2]); c.px(8, 10, Y[1]); c.px(7, 11, Y[1]); c.px(8, 11, Y[0])
    S2._band(c, 21, [Y[0], Y[1], Y[2]])
    c.rect(0, 26, 16, 2, WH[1])
    S2._base(c, [WH[0], WH[1], WH[2]])


def floor_league(alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, WH[2])
    c.hl(0, 15, 15, WH[0]); c.vl(15, 0, 15, WH[0])
    c.hl(0, 14, 0, WH[3]); c.vl(0, 0, 14, WH[3])
    if alt == 'inlay':
        c.rect(5, 5, 6, 6, BL[1]); c.frame(5, 5, 6, 6, Y[1]); c.px(7, 7, BL[2])
    elif alt:
        c.px(9, 6, WH[1]); c.px(10, 7, WH[1]); c.px(4, 11, WH[1])
    else:
        c.px(4, 9, WH[1]); c.px(5, 10, WH[1]); c.px(10, 4, WH[1])
    return c


def league_door():
    c = Cv(2 * T, 2 * T)
    c.rect(0, 0, 32, 32, WH[2])
    c.rect(3, 2, 26, 30, Y[0]); c.frame(2, 1, 28, 31, O)
    c.ellipse(16, 8, 12, 6, Y[1])
    c.rect(4, 8, 24, 24, Y[1])
    c.vl(16, 3, 31, Y[0])
    for x0 in (6, 19):
        c.rect(x0, 12, 7, 8, Y[2]); c.frame(x0, 12, 7, 8, Y[0])
        c.rect(x0, 22, 7, 7, Y[2]); c.frame(x0, 22, 7, 7, Y[0])
    c.px(14, 19, WH[3]); c.px(18, 19, WH[3])
    c.ellipse(16, 6, 3, 2, BL[1]); c.px(16, 5, WH[3])
    return c


def league_banner():
    c = Cv(T, 2 * T)
    c.hl(1, 14, 1, Y[1]); c.hl(1, 14, 2, Y[0])
    c.rect(3, 3, 10, 22, BL[1]); c.vl(3, 3, 24, BL[2]); c.vl(12, 3, 24, BL[0])
    c.frame(2, 2, 12, 24, O)
    for i in range(5):
        c.hl(3 + i, 12 - i, 25 + i, BL[1] if i < 4 else O)
        c.px(2 + i, 25 + i, O); c.px(13 - i, 25 + i, O)
    # a plain gold five-point star (no emblem)
    glyph(c, 5, 9, ['..#..', '..#..', '#####', '.###.', '.#.#.'], Y[2])
    c.hl(3, 12, 20, Y[1])
    return c


def brazier(frame=0):
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 5, 1.2, SH)
    c.rect(6, 18, 4, 11, Y[0]); c.vl(6, 18, 28, Y[1]); c.frame(5, 18, 6, 11, O)
    c.rect(4, 27, 8, 3, Y[1]); c.frame(3, 27, 10, 3, O)
    c.rect(2, 13, 12, 5, Y[1]); c.hl(2, 13, 13, Y[2]); c.frame(2, 13, 12, 5, O)
    fl = [(8, 3, 4, 8), (7, 5, 5, 7)][frame]
    cx, top, w, h = fl
    for y in range(top, 13):
        half = max(1, (y - top) * w // h)
        for x in range(cx - half, cx + half + 1):
            col = OR[1] if abs(x - cx) >= half - 1 else Y[2]
            if y < top + 2:
                col = Y[2]
            c.px(x, y, col)
    c.px(cx, top - 1, WH[3])
    return c


# =================================================================== SCALE (Radford)
def scale_wall(c):
    """Dark steel panels with glowing orange rack lights and an orange warning stripe."""
    S2._cap(c, [CD[0], CD[1], CD[2]])
    c.rect(0, 4, 16, 24, CD[1])
    c.vl(0, 4, 27, CD[2]); c.vl(15, 4, 27, CD[0])
    for y in range(6, 18, 3):
        c.hl(3, 12, y, CD[0])
        c.px(4, y + 1, OR[2] if (y // 3) % 2 else OR[1]); c.px(6, y + 1, Y[2])
        c.px(10, y + 1, OR[1])
    for x in range(16):
        c.px(x, 20, Y[1] if (x // 2) % 2 else CD[0])
        c.px(x, 21, Y[1] if ((x + 1) // 2) % 2 else CD[0])
    c.hl(0, 15, 19, O); c.hl(0, 15, 22, O)
    c.rect(0, 23, 16, 5, CD[1])
    S2._base(c, [CD[0], CD[1], CD[2]])


def floor_scale(alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, CD[1])
    c.hl(0, 15, 0, CD[2]); c.vl(0, 0, 15, CD[2])
    c.hl(0, 15, 15, CD[0]); c.vl(15, 0, 15, CD[0])
    if alt == 'line':
        c.hl(1, 14, 8, OR[0]); c.vl(8, 1, 14, OR[0]); c.px(8, 8, OR[1])
    elif alt:
        c.px(10, 4, CD[2]); c.px(5, 11, CD[0])
    else:
        c.px(3, 3, CD[2]); c.px(12, 12, CD[0])
    return c


def lr_dial(level):
    """3x3 giant learning-rate dial on the floor (seen from above at an angle): a brass ring
    with tick marks, green / yellow / red bands, and the needle at low / mid / high."""
    c = Cv(3 * T, 3 * T)
    c.ellipse(24, 45, 20, 2.5, SH)
    c.rect(18, 34, 12, 10, M[1]); c.frame(17, 33, 14, 12, O); c.hl(18, 29, 34, M[2])
    c.ellipse(24, 20, 22, 18, Y[0])
    c.ellipse(24, 20, 20.5, 16.5, Y[1])
    c.ellipse(24, 20, 18, 14.5, CD[1])
    c.ellipse_ring(24, 20, 22, 18, O)
    # coloured bands round the face: green (left) -> yellow -> red (right)
    import math
    for t in range(0, 181, 2):
        a = math.radians(180 + t)
        for r in (15, 16):
            x, y = 24 + r * math.cos(a) * 1.2, 20 + r * math.sin(a) * 0.95
            col = HG[0] if t < 70 else Y[1] if t < 130 else HR[0]
            c.px(int(round(x)), int(round(y)), col)
        if t % 20 == 0:
            for r in (12, 13):
                x, y = 24 + r * math.cos(a) * 1.2, 20 + r * math.sin(a) * 0.95
                c.px(int(round(x)), int(round(y)), WH[2])
    ang = {'low': 205, 'mid': 270, 'high': 335}[level]
    a = math.radians(ang)
    for k in range(0, 15):
        x, y = 24 + k * math.cos(a) * 1.15, 21 + k * math.sin(a) * 0.95
        c.px(int(round(x)), int(round(y)), OR[1])
        c.px(int(round(x)) + 1, int(round(y)), OR[0])
    c.ellipse(24, 21, 2.5, 2.2, Y[2]); c.px(23, 20, WH[3])
    c.ellipse(24, 30, 5, 2, CD[0])
    return c


def countdown_board(frame=0):
    """4x2 wall-face countdown board: dark face (leave the middle blank for PxText), orange
    frame lamps that blink, a row of orange progress pips."""
    c = Cv(4 * T, 2 * T)
    c.rect(0, 1, 64, 29, CD[1]); c.frame(0, 1, 64, 29, O)
    c.hl(1, 62, 2, CD[2])
    c.rect(4, 6, 56, 16, CD[0])
    c.frame(4, 6, 56, 16, OR[0])
    for i, x in enumerate(range(3, 62, 6)):
        c.px(x, 3, OR[2] if (i + frame) % 2 == 0 else OR[0])
        c.px(x, 27, OR[2] if (i + frame) % 2 == 1 else OR[0])
    for i in range(8):
        c.rect(8 + i * 6, 24, 4, 2, OR[1] if i < 5 + frame else CD[2])
    return c


SEG = {'0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg',
       '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}


def seg_digit(ch):
    """Orange 7-segment digit on a dark cell (16x16): ch '0'-'9', 'blank', 'colon'."""
    c = Cv(T, T)
    c.rect(0, 0, T, T, CD[0])
    c.hl(0, 15, 0, CD[1]); c.hl(0, 15, 15, O)
    off = CD[1]
    segs = {'a': [(x, 2) for x in range(5, 11)], 'd': [(x, 13) for x in range(5, 11)],
            'g': [(x, 8) for x in range(5, 11)],
            'f': [(4, y) for y in range(3, 8)], 'b': [(11, y) for y in range(3, 8)],
            'e': [(4, y) for y in range(9, 13)], 'c': [(11, y) for y in range(9, 13)]}
    on = SEG.get(ch, '')
    for k, pts in segs.items():
        for x, y in pts:
            c.px(x, y, OR[1] if k in on else off)
            if k in on and k in 'adg':
                c.px(x, y - 1 if k != 'd' else y, OR[2]) if k == 'a' else None
    if ch == 'colon':
        for y in (5, 10):
            c.rect(7, y, 2, 2, OR[1]); c.px(7, y, OR[2])
    return c


def gauge(level):
    """Compute-budget bar cell (16x16): an orange bar filled 0-4 quarters."""
    c = Cv(T, T)
    c.rect(0, 3, T, 10, CD[1]); c.hl(0, 15, 3, O); c.hl(0, 15, 12, O)
    c.rect(0, 5, T, 6, CD[0])
    w = level * 4
    if w:
        c.rect(0, 5, w, 6, OR[1]); c.hl(0, w - 1, 5, OR[2]); c.hl(0, w - 1, 10, OR[0])
    return c


def compute_rack(frame=0):
    c = Cv(T, 2 * T)
    block(c, 1, 2, 14, 4, 26, (CD[0], CD[1], CD[2]), (CD[0], CD[1], CD[2]))
    for k in range(6):
        y = 8 + k * 4
        c.hl(2, 13, y + 3, CD[0])
        c.px(3, y + 1, OR[2] if (k + frame) % 2 else OR[0])
        c.px(5, y + 1, Y[2] if (k + frame) % 3 == 0 else OR[1])
        c.hl(8, 12, y + 1, OR[0] if frame else OR[1])
    return c


def warmup_lamp(on):
    c = Cv(T, T)
    c.ellipse(8, 9, 6, 5, O)
    c.ellipse(8, 9, 5, 4, CD[1])
    if on:
        c.ellipse(8, 8.5, 4, 3, OR[1]); c.ellipse(7, 7.5, 2, 1.5, Y[2]); c.px(6, 7, WH[3])
    else:
        c.ellipse(8, 8.5, 4, 3, CD[2]); c.px(6, 7, M[1])
    c.hl(3, 13, 14, SH)
    return c


# =================================================================== FINE-TUNING (Howard)
def finetune_wall(c):
    """Warm wood workshop: honey planks, a pegboard band with a few hung tools, a wainscot."""
    S2._cap(c, [W[0], W[1], W[2]])
    c.rect(0, 4, 16, 14, W[3])
    for x in (0, 5, 10):
        c.vl(x, 4, 17, W[2])
    c.rect(1, 6, 14, 10, W[4])
    for y in range(7, 15, 3):
        for x in range(2, 14, 3):
            c.px(x, y, W[2])
    c.vl(4, 8, 13, M[1]); c.rect(3, 8, 3, 2, M[2])                 # a wrench
    c.vl(11, 8, 12, RED[1]); c.vl(11, 13, 14, M[1])                # a screwdriver
    c.hl(0, 15, 18, OS)
    S._wainscot(c, 19, 27, [W[0], W[1], W[2], W[3]])
    S2._base(c, [W[0], W[1], W[2]])


def floor_finetune(alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, W[2])
    for y in (3, 7, 11, 15):
        c.hl(0, 15, y, W[1])
    for y0, x in ((0, 5), (4, 12), (8, 2), (12, 9)):
        c.vl(x, y0, y0 + 2, W[1])
    c.hl(0, 15, 0, W[3])
    if alt:
        c.px(8, 9, CD[1]); c.px(9, 9, CD[1]); c.px(9, 10, CD[2])      # an oil spot
    return c


def workbench():
    c = Cv(2 * T, 2 * T)
    block(c, 0, 4, 32, 8, 16, (W[1], W[2], W[3]), (W[0], W[1], W[2]))
    c.rect(22, 1, 7, 5, M[1]); c.frame(22, 1, 7, 5, O); c.hl(23, 27, 2, M[3])        # a vice
    c.rect(4, 6, 8, 2, M[2]); c.px(4, 6, M[3])                                          # a file
    c.rect(14, 5, 4, 3, Y[1]); c.frame(14, 5, 4, 3, O)                                   # a clamp
    for x in (3, 27):
        c.rect(x, 20, 2, 9, W[0])
    return c


def pegboard_tools():
    c = Cv(2 * T, 2 * T)
    c.rect(1, 2, 30, 24, W[4]); c.frame(1, 2, 30, 24, O)
    for y in range(5, 24, 3):
        for x in range(4, 29, 3):
            c.px(x, y, W[2])
    c.rect(5, 6, 3, 12, M[1]); c.rect(4, 5, 5, 3, M[2]); c.frame(4, 5, 5, 13, O)        # wrench
    c.vl(12, 6, 13, RED[1]); c.vl(13, 6, 13, RED[0]); c.vl(12, 14, 19, M[2])            # screwdriver
    c.rect(17, 6, 7, 3, W[1]); c.rect(19, 9, 2, 10, W[0])                                # hammer
    c.ellipse(27, 16, 2.5, 2.5, GR[1]); c.ellipse(27, 16, 1, 1, W[4])                    # tape
    c.hl(2, 30, 26, SH)
    return c


def ft_chalkboard():
    """3x2 wall-face chalkboard: on the left a messy scribble (a raw page that only continues
    text), a big arrow, on the right three tidy lines with a tick (an answer)."""
    c = Cv(3 * T, 2 * T)
    c.rect(1, 3, 46, 24, W[1]); c.frame(1, 3, 46, 24, O)
    c.hl(2, 45, 4, W[3])
    c.rect(4, 6, 40, 18, GR[0])
    ch = WH[2]
    pts = [(6, 9), (8, 12), (10, 8), (12, 13), (13, 10), (15, 15), (9, 17), (12, 19), (16, 18), (7, 15)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        for t in range(6):
            c.px(x0 + (x1 - x0) * t // 5, y0 + (y1 - y0) * t // 5, ch)
    c.hl(20, 27, 14, Y[2]); c.px(26, 13, Y[2]); c.px(26, 15, Y[2]); c.px(25, 12, Y[2]); c.px(25, 16, Y[2])
    for y, w in ((9, 11), (13, 9), (17, 12)):
        c.hl(31, 31 + w, y, ch)
    c.px(38, 21, HG[1]); c.px(39, 22, HG[1]); c.px(40, 21, HG[1]); c.px(41, 20, HG[1])
    c.rect(6, 26, 36, 2, W[2]); c.hl(6, 41, 28, O)
    c.px(14, 25, WH[3]); c.px(15, 25, WH[3])
    return c


def school_desk():
    c = Cv(T, 2 * T)
    block(c, 1, 4, 14, 5, 6, (W[1], W[2], W[3]), (W[0], W[1], W[2]))
    c.rect(4, 5, 5, 2, WH[3]); c.px(10, 5, RED[1])                       # a notebook, a pencil
    c.rect(3, 19, 10, 3, BL[1]); c.frame(3, 19, 10, 3, O)                # the chair seat
    c.rect(3, 15, 10, 4, BL[0]); c.frame(3, 15, 10, 4, O)
    c.vl(4, 22, 27, M[0]); c.vl(11, 22, 27, M[0])
    c.hl(3, 13, 28, SH)
    return c


def teacher_desk():
    c = Cv(2 * T, 2 * T)
    block(c, 0, 6, 32, 7, 16, (W[0], W[1], W[2]), (W[0], W[0], W[1]))
    c.rect(4, 7, 9, 4, WH[2]); c.hl(4, 12, 7, WH[3]); c.frame(4, 7, 9, 4, OS)      # papers
    c.ellipse(22, 9, 3, 2, RED[1]); c.px(21, 8, RED[2]); c.vl(22, 6, 7, TR[1])     # an apple
    c.rect(26, 2, 3, 7, W[3]); c.frame(26, 2, 3, 7, O)                               # a mug of pens
    return c


def toolbox():
    c = Cv(T, T)
    block(c, 1, 5, 14, 3, 8, (RED[0], RED[1], RED[2]), (RED[0], RED[1], RED[2]))
    c.rect(5, 2, 6, 3, M[1]); c.frame(5, 2, 6, 4, O); c.rect(6, 3, 4, 2, P.CLEAR, force=True)
    c.hl(2, 13, 9, RED[0]); c.rect(7, 9, 2, 2, M[2])
    return c


def knob_panel():
    c = Cv(2 * T, 2 * T)
    c.rect(1, 2, 30, 24, M[1]); c.frame(1, 2, 30, 24, O); c.hl(2, 29, 3, M[2])
    for i, (x, y) in enumerate(((7, 10), (16, 10), (25, 10), (7, 19), (16, 19), (25, 19))):
        c.ellipse(x, y, 3.2, 3.2, CD[1]); c.ellipse(x - 0.5, y - 0.5, 2, 2, M[2])
        ang = [(0, -2), (2, -1), (2, 1), (-2, -1), (0, 2), (-1, -2)][i]
        c.px(x + ang[0], y + ang[1], OR[1])
    c.hl(4, 28, 6, Y[1])
    return c


# =================================================================== EVALUATION (Li)
def eval_wall(c):
    """Gallery: deep red walls, a gold picture rail, a cream dado."""
    S2._cap(c, [W[0], W[1], W[2]])
    c.rect(0, 4, 16, 18, RR[0])
    c.vl(0, 4, 21, RR[1])
    c.px(5, 10, RR[1]); c.px(11, 15, RR[1])
    c.hl(0, 15, 6, Y[1]); c.hl(0, 15, 7, Y[0])
    c.hl(0, 15, 21, OS)
    S._wainscot(c, 22, 27, [WC[0], WC[1], WC[2], WC[3]])
    S2._base(c, [W[0], W[1], W[2]])


def floor_eval(alt=False):
    """Basket-weave parquet: 8x8 blocks of two boards, laid alternately across and along."""
    c = Cv(T, T)
    for y in range(T):
        for x in range(T):
            bx, by = x // 8, y // 8
            across = (bx + by) % 2 == 0
            u, v = (x % 8, y % 8) if across else (y % 8, x % 8)
            col = W[2] if v < 4 else W[3]
            if v in (3, 7):
                col = W[1]
            if u == 7:
                col = W[1]
            c.px(x, y, col)
    if alt:
        c.px(3, 1, W[4]); c.px(4, 1, W[4])
    return c


PICTURES = {
    'cat': (['.......', '.#...#.', '.##.##.', '.#####.', '#.#.#.#', '.#####.', '..###..'], WC[1], (CD[1], CD[0])),
    'dog': (['##.....', '###.##.', '.#####.', '.######', '.#####.', '.#...#.', '.#...#.'], (P.SKY[1]), (W[1], W[0])),
    'bird': (['.......', '...##..', '..####.', '.#####.', '####...', '..#....', '.......'], P.SKY[2], (BL[1], BL[0])),
    'car': (['.......', '..###..', '.#...#.', '#######', '#######', '.#...#.', '.......'], P.SKY[2], (RED[1], RED[0])),
    'ship': (['...#...', '...##..', '...###.', '...#...', '#######', '.#####.', '.......'], P.SKY[1], (WH[2], BL[1])),
    'flower': (['..###..', '.##.##.', '..###..', '...#...', '.#.#...', '..##...', '...#...'], P.SKY[2], (Y[1], GR[1])),
    'blank': (['.......'] * 7, WC[2], (WC[2], WC[2])),
}


def picture(kind):
    """2x2 framed picture with a brass label plate (wall_face rows 0-1): one everyday thing
    drawn big and plain, the plate left blank for a PxText label."""
    rows, bg, (fg, dk) = PICTURES[kind]
    c = Cv(2 * T, 2 * T)
    c.rect(4, 1, 24, 21, Y[1]); c.frame(3, 0, 26, 23, O)
    c.hl(4, 27, 1, Y[2]); c.vl(4, 1, 21, Y[2]); c.hl(4, 27, 21, Y[0]); c.vl(27, 1, 21, Y[0])
    c.rect(6, 3, 20, 17, bg)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == '#':
                col = fg if j < 4 or kind in ('ship',) else (dk if kind == 'flower' and j > 2 else fg)
                c.rect(8 + i * 2, 5 + j * 2, 2, 2, col)
    if kind == 'cat':
        c.px(11, 13, GR[1]); c.px(17, 13, GR[1])
    c.rect(10, 24, 12, 4, Y[1]); c.frame(10, 24, 12, 4, O); c.hl(11, 20, 25, Y[2])
    c.hl(4, 28, 23, SH)
    return c


def temp_dial(level):
    """2x2 floor temperature dial: a brass stand with a round face, blue (cold, predictable)
    to red (hot, wild), needle at low / mid / high."""
    import math
    c = Cv(2 * T, 2 * T)
    c.ellipse(16, 30, 9, 1.6, SH)
    c.rect(13, 20, 6, 10, Y[0]); c.vl(13, 20, 29, Y[1]); c.frame(12, 20, 8, 10, O)
    c.ellipse(16, 12, 13, 11, Y[1]); c.ellipse(16, 12, 11.5, 9.5, WH[2]); c.ellipse_ring(16, 12, 13, 11, O)
    for t in range(0, 181, 3):
        a = math.radians(180 + t)
        x, y = 16 + 9.5 * math.cos(a), 13 + 8 * math.sin(a)
        col = BL[1] if t < 60 else Y[1] if t < 120 else RED[1]
        c.px(int(round(x)), int(round(y)), col)
    a = math.radians({'low': 200, 'mid': 270, 'high': 340}[level])
    for k in range(9):
        c.px(int(round(16 + k * math.cos(a))), int(round(13 + k * 0.85 * math.sin(a))), CD[0])
    c.ellipse(16, 13, 1.8, 1.5, CD[1])
    return c


def gallery_bench():
    c = Cv(2 * T, T)
    block(c, 1, 3, 30, 5, 5, (RR[0], RR[1], RR[2]), (W[0], W[1], W[2]))
    for x in (3, 27):
        c.rect(x, 12, 2, 3, W[0])
    return c


def easel():
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 6, 1.2, SH)
    for (x0, x1) in ((4, 1), (11, 14), (8, 8)):
        for t in range(18):
            c.px(round(x0 + (x1 - x0) * t / 17), 12 + t, W[1])
    c.rect(1, 2, 14, 12, WH[2]); c.frame(1, 2, 14, 12, O)
    c.rect(3, 4, 10, 8, P.SKY[2]); c.ellipse(8, 9, 3, 2, GR[1]); c.px(11, 5, Y[2])
    c.hl(1, 14, 14, W[0])
    return c


# =================================================================== ALIGNMENT (Russell)
def align_wall(c):
    """Dark green panelling with a brass guardrail moulding (posts and a rail)."""
    S2._cap(c, [W[0], W[1], W[2]])
    c.rect(0, 4, 16, 24, GR[0])
    c.vl(0, 4, 27, TR[1]); c.vl(15, 4, 27, TR[0])
    c.rect(3, 6, 10, 9, TR[0]); c.frame(3, 6, 10, 9, TR[1])
    c.hl(0, 15, 17, Y[2]); c.hl(0, 15, 18, Y[1]); c.hl(0, 15, 19, Y[0])
    for x in (2, 13):
        c.vl(x, 18, 26, Y[1]); c.vl(x + 1, 18, 26, Y[0])
    c.rect(0, 20, 16, 7, GR[0])
    S2._base(c, [W[0], W[1], W[2]])


def floor_align(alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, GR[0])
    for y in range(T):
        for x in range(T):
            if (x * 7 + y * 13) % 29 == 0:
                c.px(x, y, TR[1])
    if alt == 'inlay':
        c.frame(2, 2, 12, 12, TR[1]); c.px(8, 8, Y[0])
    elif alt:
        c.px(4, 4, TR[1]); c.px(11, 10, TR[1])
    return c


def scales(tilt):
    """1x2 brass balance scales on a dark plinth: level, or tipped left / right."""
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 6, 1.2, SH)
    block(c, 2, 20, 12, 3, 8, (W[0], W[1], W[2]), (W[0], W[0], W[1]))
    c.vl(8, 6, 20, Y[0]); c.vl(7, 6, 20, Y[1])
    dl, dr = {'level': (0, 0), 'l': (3, -3), 'r': (-3, 3)}[tilt]
    for x in range(1, 15):
        t = (x - 1) / 13
        y = round(6 + dl * (1 - t) + dr * t)
        c.px(x, y, Y[1])
        c.px(x, y + 1, Y[0])
    for x0, d in ((2, dl), (13, dr)):
        yb = 6 + d
        c.vl(x0, yb + 2, yb + 6, Y[0])
        c.hl(x0 - 2, x0 + 2, yb + 7, Y[2]); c.hl(x0 - 1, x0 + 1, yb + 8, Y[1])
    c.ellipse(7.5, 5, 1.5, 1.5, Y[2])
    return c


def judge_bench():
    c = Cv(4 * T, 2 * T)
    block(c, 0, 2, 64, 8, 22, (W[0], W[1], W[2]), (W[0], W[0], W[1]))
    for x in range(6, 60, 12):
        c.rect(x, 14, 8, 12, W[1]); c.frame(x, 14, 8, 12, W[0])
    c.rect(26, 3, 12, 5, GR[0]); c.frame(26, 3, 12, 5, O)                    # a green blotter
    # small level scales on the bench
    c.vl(47, 0, 6, Y[1]); c.hl(43, 51, 1, Y[1]); c.hl(42, 44, 4, Y[2]); c.hl(50, 52, 4, Y[2])
    c.px(43, 2, Y[0]); c.px(51, 2, Y[0]); c.px(43, 3, Y[0]); c.px(51, 3, Y[0])
    return c


def lectern(ramp=W):
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 6, 1.2, SH)
    c.rect(6, 14, 4, 14, ramp[1]); c.vl(6, 14, 27, ramp[2]); c.frame(5, 14, 6, 14, O)
    c.rect(3, 27, 10, 3, ramp[1]); c.frame(2, 27, 12, 3, O)
    c.rect(1, 6, 14, 8, ramp[2]); c.hl(1, 14, 6, ramp[3]); c.frame(1, 5, 14, 9, O)
    c.rect(3, 7, 10, 4, WH[2]); c.vl(8, 7, 10, WH[0])
    return c


def bookcase_law():
    c = Cv(2 * T, 2 * T)
    c.rect(1, 1, 30, 29, W[0]); c.frame(1, 1, 30, 29, O)
    cols = [RED[0], GR[0], BL[0], W[1], RR[0], Y[0], TR[0], VI[0]]
    for row, y in enumerate((3, 12, 21)):
        c.rect(3, y, 26, 8, CD[0])
        x = 3
        k = row * 3
        while x < 28:
            w = 2 + (k % 2)
            col = cols[k % len(cols)]
            c.rect(x, y + (k % 3 == 0), w, 8 - (k % 3 == 0), col)
            c.px(x, y + 2 + (k % 3 == 0), Y[1])
            x += w + 1
            k += 1
        c.hl(2, 29, y + 8, W[1])
    c.hl(2, 30, 30, SH)
    return c


def guardrail_brass(conn):
    """Brass rail on short posts (solid), by connection."""
    c = Cv(T, T)
    def hseg(a, b):
        for x in range(a, b + 1):
            c.px(x, 5, O); c.px(x, 6, Y[2]); c.px(x, 7, Y[1]); c.px(x, 8, O)
            c.px(x, 13, SH)
    def vseg(a, b):
        for y in range(a, b + 1):
            c.px(6, y, O); c.px(7, y, Y[2]); c.px(8, y, Y[1]); c.px(9, y, O)
    if 'w' in conn:
        hseg(0, 7)
    if 'e' in conn:
        hseg(8, 15)
    if 'n' in conn:
        vseg(0, 7)
    if 's' in conn:
        vseg(8, 15)
    # a post at the centre
    c.rect(6, 4, 4, 9, Y[0]); c.vl(6, 4, 12, Y[1]); c.frame(5, 3, 6, 11, O)
    c.ellipse(8, 3, 2, 1.5, Y[2])
    return c


# =================================================================== CHAMPION (Karpathy)
def champion_wall(c):
    """Lecture-theatre panelling: dark walnut panels, a warm light strip, a wainscot."""
    S2._cap(c, [W[0], W[1], W[2]])
    c.rect(0, 4, 16, 24, W[1])
    c.vl(0, 4, 27, W[2]); c.vl(15, 4, 27, W[0])
    c.rect(2, 6, 12, 11, W[0]); c.frame(2, 6, 12, 11, W[2])
    c.hl(0, 15, 19, Y[2]); c.hl(0, 15, 20, Y[1])
    S._wainscot(c, 21, 27, [W[0], W[1], W[2], W[3]])
    S2._base(c, [W[0], W[1], W[2]])


def floor_champion(alt=False):
    c = Cv(T, T)
    c.rect(0, 0, T, T, W[1])
    for y in (3, 7, 11, 15):
        c.hl(0, 15, y, W[0])
    for y0, x in ((0, 9), (4, 3), (8, 13), (12, 6)):
        c.vl(x, y0, y0 + 2, W[0])
    c.hl(0, 15, 0, W[2])
    if alt == 'aisle':
        c.hl(0, 15, 8, RR[0])
    elif alt:
        c.px(5, 9, W[2]); c.px(12, 5, W[0])
    return c


def blackboard(part, chalk=None):
    """1x2 wall-face piece of a long blackboard: part 'l', 'm', 'r'; chalk 'loss' (a falling
    curve), 'graph' (a small computation graph), 'net' (a little network) on a middle."""
    c = Cv(T, 2 * T)
    c.rect(0, 3, 16, 23, W[1])
    c.rect(0, 5, 16, 19, GR[0])
    c.hl(0, 15, 3, O); c.hl(0, 15, 4, W[3]); c.hl(0, 15, 25, O)
    c.hl(0, 15, 6, TR[0])
    if part == 'l':
        c.vl(0, 3, 25, O); c.vl(1, 4, 24, W[3]); c.rect(1, 5, 2, 19, W[1]); c.vl(3, 5, 23, O)
    if part == 'r':
        c.vl(15, 3, 25, O); c.vl(14, 4, 24, W[0]); c.rect(13, 5, 2, 19, W[1]); c.vl(12, 5, 23, O)
    ch = WH[2]
    if chalk == 'loss':
        c.vl(2, 7, 21, ch); c.hl(2, 14, 21, ch)
        for x in range(3, 14):
            y = 8 + int(12 * (1 - (1 / (1 + (x - 3) * 0.6))))
            c.px(x, min(20, y), Y[2])
    elif chalk == 'graph':
        for x, y in ((3, 9), (3, 17), (11, 13)):
            c.ellipse_ring(x + 1, y + 1, 2, 2, ch)
        c.hl(6, 9, 10, ch); c.hl(6, 9, 18, ch); c.px(9, 11, ch); c.px(9, 17, ch); c.px(10, 12, ch); c.px(10, 16, ch)
        c.px(12, 14, Y[2])
    elif chalk == 'net':
        L = [(3, (9, 15, 21)), (8, (11, 17)), (13, (14,))]
        for (xa, ya_s), (xb, yb_s) in zip(L, L[1:]):
            for ya in ya_s:
                for yb in yb_s:
                    for t in range(6):
                        c.px(xa + (xb - xa) * t // 5, ya + (yb - ya) * t // 5, WH[0])
        for x, ys in L:
            for y in ys:
                c.rect(x - 1, y - 1, 3, 3, ch)
    # the chalk tray
    c.rect(0, 26, 16, 2, W[2]); c.hl(0, 15, 28, O)
    if part == 'm' and chalk is None:
        c.px(6, 25, WH[3]); c.px(7, 25, WH[3])
    return c


def theatre_row(part):
    """Tiered wooden bench (solid): part 'l', 'm', 'r' (with an arm at the open end)."""
    c = Cv(T, T)
    c.rect(0, 2, 16, 5, W[2]); c.hl(0, 15, 2, W[3]); c.hl(0, 15, 6, W[0])
    c.rect(0, 8, 16, 6, W[1]); c.hl(0, 15, 8, W[3]); c.hl(0, 15, 13, W[0])
    c.hl(0, 15, 1, O); c.hl(0, 15, 14, O)
    c.hl(0, 15, 7, OS)
    if part == 'l':
        c.rect(0, 1, 2, 14, W[0]); c.vl(0, 1, 14, O); c.vl(1, 2, 13, W[2])
    if part == 'r':
        c.rect(14, 1, 2, 14, W[0]); c.vl(15, 1, 14, O)
    c.hl(0, 15, 15, SH)
    return c


def chalk_tray():
    c = Cv(T, T)
    c.rect(1, 9, 14, 3, W[2]); c.hl(1, 14, 9, W[3]); c.frame(0, 8, 16, 5, O)
    c.rect(3, 7, 4, 2, WH[3]); c.rect(9, 7, 3, 2, Y[2]); c.rect(4, 13, 6, 1, SH)
    return c


# =================================================================== HALL OF FAME
def fame_wall(c):
    S2._cap(c, [Y[0], Y[1], Y[2]])
    c.rect(0, 4, 16, 24, WH[2])
    c.vl(0, 4, 27, WH[3]); c.vl(15, 4, 27, WH[1])
    for x in (2, 13):
        c.vl(x, 5, 20, Y[1]); c.vl(x + 1, 5, 20, Y[0])
    c.ellipse(8, 11, 3, 3, Y[1]); c.ellipse(8, 11, 1.5, 1.5, Y[2])
    S2._band(c, 21, [Y[0], Y[1], Y[2]])
    S2._base(c, [WH[0], WH[1], WH[2]])


def floor_fame(alt=False):
    c = Cv(T, T)
    for y in range(T):
        for x in range(T):
            c.px(x, y, WC[2] if ((x // 8) + (y // 8)) % 2 == 0 else WH[2])
    c.hl(0, 15, 0, WH[3]); c.vl(0, 0, 15, WH[3])
    c.hl(0, 15, 15, Y[1]); c.vl(15, 0, 15, Y[1])
    if alt == 'star':
        c.ellipse(8, 8, 3, 3, Y[1]); c.px(8, 8, WH[3])
    elif alt:
        c.px(3, 12, WH[3]); c.px(12, 3, WH[3])
    return c


def fame_board(frame=0):
    """4x2 wall-face board of the Hall of Fame: gold frame, rows of blank name plates (the
    leaderboard), the top row brighter; a gold star lamp blinks."""
    c = Cv(4 * T, 2 * T)
    c.rect(0, 0, 64, 30, Y[1]); c.frame(0, 0, 64, 30, O); c.hl(1, 62, 1, Y[2])
    c.rect(3, 4, 58, 23, CD[1])
    for i, y in enumerate((6, 11, 16, 21)):
        c.rect(5, y, 6, 4, Y[1] if i == 0 else M[2] if i == 1 else W[2] if i == 2 else CD[2])
        c.rect(13, y, 46, 4, WC[3] if i == 0 else WC[1])
        c.hl(13, 58, y + 4, CD[0])
    c.px(32, 2, WH[3] if frame else Y[2])
    return c


def fame_plinth():
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 6, 1.2, SH)
    block(c, 2, 14, 12, 3, 14, (WH[0], WH[1], WH[2]), (WH[0], WH[1], WH[2]))
    c.hl(3, 12, 22, Y[1])
    c.rect(4, 3, 8, 10, Y[1]); c.frame(3, 2, 10, 12, O); c.rect(5, 4, 6, 8, P.SKY[2])
    c.ellipse(8, 7, 1.6, 1.6, W[2]); c.rect(6, 9, 5, 3, BL[1])
    return c


def record_machine(frame=0):
    """2x2 the recording machine: a cream console, a screen with a progress bar that fills,
    a slot for each team member's orb."""
    c = Cv(2 * T, 2 * T)
    block(c, 1, 3, 30, 6, 21, (WC[0], WC[1], WC[2]), (WC[0], WC[1], WC[2]))
    c.rect(5, 11, 22, 8, CD[0]); c.frame(4, 10, 24, 10, O)
    c.rect(7, 14, 4 + frame * 10, 2, HG[1])
    c.hl(7, 24, 16, CD[1])
    for i in range(6):
        c.ellipse(6 + i * 4, 6, 1.3, 1.3, Y[1] if i < 3 + frame * 3 else CD[1])
    c.hl(2, 30, 27, SH)
    return c


def fame_frame():
    c = Cv(T, 2 * T)
    c.rect(2, 4, 12, 16, Y[1]); c.frame(1, 3, 14, 18, O)
    c.rect(4, 6, 8, 12, P.SKY[2])
    c.ellipse(8, 10, 2, 2, W[2]); c.rect(5, 13, 7, 5, RED[1])
    c.hl(1, 15, 21, SH)
    return c


# =================================================================== THE LEADERBOARD WORLD
LB = [ST[1], ST[2], ST[3], ST[4]]                 # rules, mid, row, row light
LBT = [RV[0], VI[1], RV[2], RV[3]]               # tampered: violet shift


def lb_wall(tampered=False):
    def fn(c):
        """A wall that is a ranking table: header strip, rows, rank cells, little bars."""
        r = LBT if tampered else LB
        c.rect(0, 0, 16, 32, r[3])
        c.hl(0, 15, 0, O)
        c.rect(0, 1, 16, 5, UF[1] if not tampered else RV[0])
        c.hl(0, 15, 6, O)
        for i, y in enumerate(range(7, 31, 6)):
            c.rect(0, y, 16, 6, r[3] if i % 2 == 0 else r[2])
            c.hl(0, 15, y + 5, r[1])
            c.rect(1, y + 1, 3, 3, Y[1] if i == 0 else r[1])
            w = (11, 8, 6, 4)[i % 4]
            c.rect(5, y + 2, w, 2, TE[2] if not tampered else HR[1])
        c.vl(4, 7, 30, r[1])
        if tampered:
            for x, y in ((10, 15), (2, 27)):
                c.rect(x, y, 3, 1, HR[1]); c.px(x + 3, y, GL[3])
            c.rect(9, 2, 4, 2, HG[1])
        c.hl(0, 15, 31, O)
    return fn


def floor_lb(kind='row', tampered=False):
    """Spreadsheet cells: 'row' (white), 'alt' (pale stripe), 'header' (blue-grey header
    with a sort caret). Tampered ones are shifted violet with torn scanlines."""
    r = LBT if tampered else LB
    c = Cv(T, T)
    base = {'row': r[3], 'alt': r[2], 'header': UF[2] if not tampered else RV[1]}[kind]
    c.rect(0, 0, T, T, base)
    c.hl(0, 15, 15, r[1]); c.vl(15, 0, 15, r[1])
    if kind == 'header':
        c.hl(0, 15, 0, UF[3] if not tampered else RV[3])
        c.px(7, 6, WH[3]); c.hl(6, 8, 7, WH[3]); c.hl(5, 9, 8, WH[3])
    if tampered:
        c.hl(2, 6, 5, HR[1]); c.px(7, 5, GL[3])           # one torn scanline, a stuck pixel
        c.px(12, 11, HG[1])
    return c


def lb_void():
    c = Cv(T, T)
    c.rect(0, 0, T, T, UF[0])
    for x, y in ((3, 4), (11, 9), (6, 13)):
        c.px(x, y, UF[1])
    return c


BIG = {
    '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
    '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
    '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
    '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
    '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
    '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
    '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
    '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
    '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
}


def lb_num(ch, tampered=False):
    """A big numeral (2px strokes) on a row cell; tampered: corrupted (shifted slices, a
    wrong-colour stripe), still readable as a number."""
    c = floor_lb('row', tampered)
    rows = BIG[ch]
    col, shade = (UF[0], UF[2]) if not tampered else (RV[0], HR[1])
    for j, r in enumerate(rows):
        for i, chx in enumerate(r):
            if chx == '#':
                dx = (1 if tampered and j in (2, 3) else 0)
                c.px(3 + i * 2 + dx, 1 + j * 2, col); c.px(4 + i * 2 + dx, 1 + j * 2, col)
                c.px(3 + i * 2 + dx, 2 + j * 2, col); c.px(4 + i * 2 + dx, 2 + j * 2, shade)
    if tampered:
        c.hl(0, 15, 9, HR[1]); c.px(14, 9, GL[3])
    return c


def lb_rank(n):
    c = floor_lb('row')
    ramp = {1: (Y[0], Y[1], Y[2]), 2: (M[0], M[2], M[3]), 3: (W[0], W[2], W[3])}[n]
    c.ellipse(8, 7, 6, 6, ramp[0]); c.ellipse(8, 7, 5, 5, ramp[1]); c.ellipse(7, 6, 3, 3, ramp[2])
    c.ellipse_ring(8, 7, 6, 6, O)
    glyph(c, 6, 4, {1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'],
                     3: ['##.', '..#', '.#.', '..#', '##.']}[n], ramp[0])
    c.rect(4, 13, 3, 3, RED[1]); c.rect(9, 13, 3, 3, BL[1])
    return c


def lb_bar(kind):
    """Progress-bar cells on a row: 'cap_l', 'empty', 'quarter', 'half', '3q', 'full', 'cap_r',
    'over' (tampered: past full, spilling and glitching)."""
    c = floor_lb('row', kind == 'over')
    if kind in ('cap_l', 'cap_r'):
        x0 = 10 if kind == 'cap_l' else 0
        c.rect(x0, 5, 6, 6, M[1]); c.hl(x0, x0 + 5, 4, O); c.hl(x0, x0 + 5, 11, O)
        c.vl(x0 if kind == 'cap_l' else x0 + 5, 4, 11, O)
        if kind == 'cap_l':
            c.rect(12, 6, 4, 4, TE[2]); c.hl(12, 15, 6, TE[3])
        return c
    c.hl(0, 15, 4, O); c.hl(0, 15, 11, O)
    c.rect(0, 5, 16, 6, M[1])
    fill = {'empty': 0, 'quarter': 4, 'half': 8, '3q': 12, 'full': 16, 'over': 16}[kind]
    if fill:
        col = (TE[2], TE[3], TE[1]) if kind != 'over' else (HR[1], WH[3], HR[0])
        c.rect(0, 6, fill, 4, col[0]); c.hl(0, fill - 1, 6, col[1]); c.hl(0, fill - 1, 9, col[2])
    if kind == 'over':
        c.rect(4, 2, 3, 2, HR[1]); c.rect(10, 12, 4, 2, HR[1]); c.px(13, 1, GL[3]); c.hl(0, 15, 8, HG[1])
    return c


def lb_glitch(frame):
    c = Cv(T, T)
    rows = [(0, 3, RV[1], 2), (3, 2, HR[1], -3), (5, 4, UF[2], 1), (9, 2, GL[3], -2), (11, 5, RV[3], 3)]
    for y0, h, col, dx in rows:
        for y in range(y0, y0 + h):
            for x in range(T):
                k = (x + dx * (1 + frame) + y * frame) % 16
                c.px(x, y, col if k < 11 else LB[3] if k < 14 else O)
    if frame:
        c.rect(6, 6, 4, 3, HG[1])
    return c


def lb_arrow(d):
    c = floor_lb('alt')
    rows = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..']
    if d == 'down':
        rows = rows[::-1]
    glyph(c, 4, 4, rows, TE[1] if d == 'up' else HR[1])
    return c


def lb_thumb(kind):
    """2x2 place thumbnail with a score plate (no letters): a tiny picture of a familiar
    place in a white frame, a number plate under it left blank for PxText."""
    c = Cv(2 * T, 2 * T)
    c.rect(2, 1, 28, 21, WH[3]); c.frame(1, 0, 30, 23, O)
    c.rect(4, 3, 24, 17, P.SKY[1])
    c.rect(4, 15, 24, 5, P.GRASS[1])
    if kind == 'house':
        c.rect(10, 9, 12, 7, WC[2]); c.frame(10, 9, 12, 7, O)
        for i in range(5):
            c.hl(9 + i, 22 - i, 8 - i, RR[1])
        c.rect(15, 12, 3, 4, W[1]); c.rect(11, 11, 2, 2, GL[2])
    elif kind == 'lab':
        c.rect(7, 9, 18, 7, WH[2]); c.frame(7, 9, 18, 7, O); c.hl(8, 23, 10, TE[1])
        c.rect(9, 12, 14, 2, GL[1]); c.rect(15, 13, 3, 3, GL[2])
        c.ellipse(21, 7, 2, 1.5, WH[3])
    elif kind == 'gym':
        c.rect(8, 9, 16, 7, ST[3]); c.frame(8, 9, 16, 7, O)
        for i in range(4):
            c.hl(7 + i, 24 - i, 8 - i, RR[0])
        c.rect(14, 12, 4, 4, W[1]); c.px(16, 6, Y[2])
    elif kind == 'city':
        for x0, h, col in ((6, 9, GL[1]), (12, 13, TE[1]), (18, 7, ST[3]), (23, 11, GL[0])):
            c.rect(x0, 16 - h, 5, h, col); c.frame(x0, 16 - h, 5, h, O)
    c.rect(8, 24, 16, 6, UF[2]); c.frame(7, 23, 18, 8, O); c.hl(8, 23, 24, UF[3])
    return c


def lb_throne():
    """5x4 throne on stepped leaderboard tiers: three tiers of ranking rows (bronze, silver,
    gold), a tall white-and-gold seat on top, a ribbon of rows behind (place: floor)."""
    c = Cv(5 * T, 4 * T)
    c.ellipse(40, 61, 36, 3, SH)
    tiers = [(2, 46, 76, 15, (W[0], W[2], W[3])), (10, 33, 60, 14, (M[0], M[2], M[3])),
             (18, 21, 44, 13, (Y[0], Y[1], Y[2]))]
    for x, y, w, h, ramp in tiers:
        c.rect(x, y, w, h, ramp[1]); c.hl(x, x + w - 1, y, ramp[2]); c.hl(x, x + w - 1, y + h - 1, ramp[0])
        c.frame(x, y, w, h, O)
        for yy in range(y + 4, y + h - 2, 4):
            c.hl(x + 3, x + w - 4, yy, ramp[0])
            c.rect(x + 3, yy - 2, 3, 2, WH[3])
    # the seat
    c.rect(30, 3, 20, 20, WH[2]); c.frame(29, 2, 22, 21, O)
    c.rect(32, 5, 16, 14, UF[2]); c.frame(32, 5, 16, 14, Y[1])
    glyph(c, 38, 8, ['.#.', '##.', '.#.', '.#.', '###'], Y[2])          # first place
    c.rect(26, 16, 28, 6, Y[1]); c.frame(25, 15, 30, 8, O); c.hl(26, 53, 16, Y[2])
    c.rect(37, 0, 6, 3, Y[2]); c.frame(36, 0, 8, 3, O)
    return c


def lb_terminal():
    """1x2 plain old beige terminal on a small desk: dark screen, a blinking cursor."""
    frames = []
    for f in range(2):
        c = Cv(T, 2 * T)
        c.ellipse(8, 30, 7, 1.2, SH)
        block(c, 1, 18, 14, 3, 9, (W[0], W[1], W[2]), (W[0], W[0], W[1]))
        c.rect(2, 3, 12, 12, WC[1]); c.frame(1, 2, 14, 14, O); c.hl(2, 13, 3, WC[2])
        c.rect(4, 5, 8, 7, CD[0])
        if f == 0:
            c.rect(5, 9, 2, 2, HG[1])
        c.rect(4, 15, 8, 3, WC[0]); c.frame(3, 15, 10, 3, O)
        frames.append(c)
    return frames


def pause_pedestal(lab, lit=False):
    """1x2 keyhole pedestal in a lab's colour: a pale stone column, a coloured cap ring and a
    keyhole plate; lit = the lab's key is in and turned (key bow showing, a glow)."""
    r = LAB_RAMP[lab]
    c = Cv(T, 2 * T)
    c.ellipse(8, 30, 6, 1.4, SH)
    block(c, 3, 12, 10, 3, 15, (ST[1], ST[2], ST[3]), (ST[1], ST[2], ST[3]))
    c.rect(2, 9, 12, 4, r[1]); c.hl(2, 13, 9, r[2]); c.hl(2, 13, 12, r[0]); c.frame(1, 8, 14, 6, O)
    c.rect(5, 17, 6, 7, WH[2]); c.frame(5, 17, 6, 7, O)
    if lit:
        c.ellipse(8, 5, 6, 5, r[2] if r[2] != CD[0] else WH[1])
        c.ellipse(8, 5, 4, 3, WH[3])
        c.vl(8, 18, 22, r[0]); c.rect(6, 19, 5, 2, r[1]); c.frame(6, 19, 5, 2, O)
        c.px(7, 6, r[1]); c.px(9, 6, r[1])
    else:
        c.ellipse(8, 19.5, 1.2, 1.2, CD[0]); c.vl(8, 20, 22, CD[0])
    return c


def sandbox_glass():
    """3x3 glass sandbox enclosure (floor): a low plinth, glass walls with highlights, a little
    terminal inside; the creature itself is a sprite placed in the middle."""
    c = Cv(3 * T, 3 * T)
    c.ellipse(24, 45, 22, 2.5, SH)
    block(c, 1, 33, 46, 4, 10, (ST[1], ST[2], ST[3]), (ST[1], ST[2], ST[3]))
    c.rect(3, 2, 42, 32, GL[3]); c.frame(2, 1, 44, 34, OS)
    c.rect(4, 3, 40, 30, GL[2])
    for x in (4, 5, 6, 30):
        c.vl(x, 4, 14, WH[3])
    c.vl(24, 1, 34, GL[1])
    c.hl(2, 45, 1, O); c.hl(2, 45, 34, O); c.vl(2, 1, 34, O); c.vl(45, 1, 34, O)
    c.rect(34, 22, 8, 7, WC[1]); c.frame(34, 22, 8, 7, O); c.rect(35, 23, 6, 4, CD[0]); c.px(36, 25, HG[1])
    c.rect(20, 0, 8, 2, M[1])
    return c


# =================================================================== build
CONNS = ('', 'n', 'e', 's', 'w', 'ns', 'ew', 'ne', 'es', 'sw', 'nw', 'nes', 'esw', 'nsw', 'new', 'nesw')


def build(sh, st, g):
    sh.new_row()
    # ---------------------------------------------------------------- VICTORY ROAD
    S2._wall_theme(sh, 'cave', cave_wall(CAVE), CAVE)
    S2._wall_theme(sh, 'cave_deep', cave_wall(DEEP), DEEP)
    sh.new_row()
    S2._floor(sh, 'cave', floor_cave(CAVE), floor_cave(CAVE, True))
    S2._floor(sh, 'cave_deep', floor_cave(DEEP), floor_cave(DEEP, True))
    sh.new_row()
    ins, outs = cave_wall_blob(CAVE, CAVE)
    build_blob(sh, 'cave_wall', ins, outs, props={'solid': True}, shift=3)
    ins, outs = cave_wall_blob(DEEP, DEEP)
    build_blob(sh, 'cave_wall_deep', ins, outs, props={'solid': True}, shift=3)
    ins, outs = cave_water_blob(CAVE)
    build_blob(sh, 'cave_water', ins, outs, frames=4, props={'water': True, 'solid': True}, ms=320)
    sh.tile('cave_rough_water', rough_water_cave(0), frames=[rough_water_cave(f) for f in (1, 2, 3)], ms=180,
            rough_water=True, water=True, solid=True)
    for nm, (t, d) in cave_ledges(CAVE, CAVE).items():
        sh.tile(nm, t, ledge=d)
    sh.tile('cave_steps', cave_steps())
    sh.tile('cave_rubble', cave_rubble())
    sh.new_row()
    sh.tile('cave_fungus', cave_fungus(0), frames=[cave_fungus(1)], ms=[900, 900], grass=True)
    sh.tile('cave_fungus_top', cave_fungus(0, True), frames=[cave_fungus(1, True)], ms=[900, 900], grass=True)
    sh.tile('cave_moss_glow', cave_moss_glow(0), frames=[cave_moss_glow(1)], ms=[700, 700])
    sh.tile('stalagmite', stalagmite(), solid=True)
    sh.tile('cave_rock', cave_rock(), solid=True)
    sh.tile('ore_vein', ore_vein(), solid=True)
    for nm, ramp in (('crystal_blue', (BL[0], BL[1], GL[2])), ('crystal_violet', (RV[0], RV[2], RV[3])),
                     ('crystal_gold', (Y[0], Y[1], Y[2]))):
        sh.tile(nm, crystal(ramp, 0), frames=[crystal(ramp, 1)], ms=[1100, 500], solid=True)
    sh.tile('cave_hole', cave_hole())
    sh.tile('cave_node_plate', node_plate(CAVE))
    sh.new_row()
    st('stalagmite_big', stalagmite_big(), ['O', 'B'], place='floor', note='Tall stalagmite (1x2).')
    st('crystal_cluster', crystal_cluster(0), ['OO', 'BB'], frames=[crystal_cluster(1)], ms=[1100, 500],
       place='floor', note='Cluster of glowing blue / violet / teal crystals; sparkles (2 frames).')
    st('timber_frame', timber_frame(), ['BB', 'BB'], place='wall_face', note='Mine support timbers over a dark gallery.')
    st('cave_ladder_up', cave_ladder_up(), ['B', 'b'], place='wall_face',
       note='Ladder up to a lit hole; put the warp on the lower (walkable) cell.')
    st('cave_exit_light', cave_exit_light(), ['BB', 'bb'], place='wall_face',
       note='Daylight opening in the rock; the lower row is walkable (warp there).')
    st('ore_cart', ore_cart(), ['BB'], place='floor', note='Mine cart full of ore (2x1).')
    sh.new_row()
    # ---------------------------------------------------------------- THE LEAGUE
    S2._wall_theme(sh, 'league', league_wall, [WH[0], WH[1], WH[2]])
    S2._floor(sh, 'league', floor_league(), floor_league(True))
    sh.tile('floor_league_inlay', floor_league('inlay'))
    rug = S.rug_pieces((BL[1], BL[0], BL[2], Y[1], Y[0], Y[2]))
    ids = {}
    for k in ('nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'):
        ids[k] = sh.tile('rug_league_' + k, rug[k])
    sh.autotiles['rug_league'] = ids
    sh.new_row()
    st('league_door', league_door(), ['BB', 'BB'], place='wall_face', note='Gold double door (wall rows 0-1).')
    st('league_banner', league_banner(), ['B', 'B'], place='wall_face', note='Royal-blue banner, plain gold star.')
    st('league_brazier', brazier(0), ['O', 'B'], frames=[brazier(1)], ms=[300, 300], place='floor',
       note='Gold brazier, the flame flickers.')
    # Scale
    S2._wall_theme(sh, 'league_scale', scale_wall, [CD[0], CD[1], CD[2]])
    S2._floor(sh, 'league_scale', floor_scale(), floor_scale(True))
    sh.tile('floor_league_scale_line', floor_scale('line'))
    sh.new_row()
    for lv in ('low', 'mid', 'high'):
        st('lr_dial_' + lv, lr_dial(lv), ['OOO', 'BBB', 'BBB'], place='floor',
           note='Giant learning-rate dial, needle %s; swap the three to turn it.' % lv)
    st('countdown_board', countdown_board(0), ['BBBB', 'BBBB'], frames=[countdown_board(1)], ms=[500, 500],
       place='wall_face', note='Countdown board (lamps blink); the dark face is blank for PxText or seg_* tiles.')
    st('compute_rack', compute_rack(0), ['O', 'B'], frames=[compute_rack(1)], ms=[400, 400], place='floor',
       note='Black compute rack, orange lights blink.')
    sh.new_row()
    sh.tile('warmup_lamp_off', warmup_lamp(False), solid=True)
    sh.tile('warmup_lamp_on', warmup_lamp(True), solid=True)
    for d in '0123456789':
        sh.tile('seg_' + d, seg_digit(d), solid=True)
    sh.tile('seg_blank', seg_digit('blank'), solid=True)
    sh.tile('seg_colon', seg_digit('colon'), solid=True)
    sh.new_row()
    for i in range(5):
        sh.tile('gauge_%d' % i, gauge(i), solid=True)
    # Fine-tuning
    S2._wall_theme(sh, 'league_finetune', finetune_wall, [W[0], W[1], W[2]])
    S2._floor(sh, 'league_finetune', floor_finetune(), floor_finetune(True))
    sh.tile('toolbox', toolbox(), solid=True)
    sh.new_row()
    st('workbench', workbench(), ['BB', 'BB'], place='floor', note='Workbench with a vice, a file and a clamp.')
    st('pegboard_tools', pegboard_tools(), ['BB', 'BB'], place='wall', note='Pegboard with hung tools.')
    st('ft_chalkboard', ft_chalkboard(), ['BBB', 'BBB'], place='wall_face',
       note='Chalkboard: a messy scribble, an arrow, three tidy lines and a tick (raw text -> an answer).')
    st('school_desk', school_desk(), ['B', 'b'], place='floor', note='Small school desk (top) and its chair (walkable).')
    st('teacher_desk', teacher_desk(), ['BB', 'BB'], place='floor', note='Teacher\'s desk: papers, an apple, pens.')
    st('knob_panel', knob_panel(), ['BB', 'BB'], place='wall', note='Panel of six tuning knobs.')
    sh.new_row()
    # Evaluation
    S2._wall_theme(sh, 'league_eval', eval_wall, [W[0], W[1], W[2]])
    S2._floor(sh, 'league_eval', floor_eval(), floor_eval(True))
    sh.new_row()
    for k in ('cat', 'dog', 'bird', 'car', 'ship', 'flower', 'blank'):
        st('picture_' + k, picture(k), ['BB', 'BB'], place='wall_face',
           note='Framed picture (%s) with a blank brass label plate for PxText.' % k)
    for lv in ('low', 'mid', 'high'):
        st('temp_dial_' + lv, temp_dial(lv), ['OO', 'BB'], place='floor',
           note='Temperature dial, needle %s (blue cold -> red hot); swap to turn.' % lv)
    st('gallery_bench', gallery_bench(), ['BB'], place='floor', note='Red velvet gallery bench.')
    st('easel', easel(), ['O', 'B'], place='floor', note='Easel with a small landscape.')
    sh.new_row()
    # Alignment
    S2._wall_theme(sh, 'league_align', align_wall, [W[0], W[1], W[2]])
    S2._floor(sh, 'league_align', floor_align(), floor_align(True))
    sh.tile('floor_league_align_inlay', floor_align('inlay'))
    sh.new_row()
    for k, nm in (('level', 'scales_balanced'), ('l', 'scales_tipped_l'), ('r', 'scales_tipped_r')):
        st(nm, scales(k), ['O', 'B'], place='floor', note='Brass balance scales on a plinth (%s).' % k)
    st('judge_bench', judge_bench(), ['BBBB', 'BBBB'], place='floor', note='Raised wooden judge\'s bench with small scales.')
    st('lectern', lectern(), ['O', 'B'], place='floor', note='Wooden lectern with an open book.')
    st('bookcase_law', bookcase_law(), ['BB', 'BB'], place='wall', note='Tall bookcase of old leather volumes.')
    sh.new_row()
    at, bykey = {}, {}
    for conn in CONNS:
        bykey[conn] = sh.tile('guardrail_brass_' + (conn or 'post'), guardrail_brass(conn), solid=True)
    at['byConnection'] = bykey
    sh.autotiles['guardrail_brass'] = at
    sh.new_row()
    # Champion
    S2._wall_theme(sh, 'champion', champion_wall, [W[0], W[1], W[2]])
    S2._floor(sh, 'champion', floor_champion(), floor_champion(True))
    sh.tile('floor_champion_aisle', floor_champion('aisle'))
    for p in 'lmr':
        sh.tile('theatre_row_' + p, theatre_row(p), solid=True)
    sh.tile('chalk_tray', chalk_tray(), solid=True)
    sh.new_row()
    for p in 'lmr':
        st('blackboard_' + p, blackboard(p), ['B', 'B'], place='wall_face',
           note='Long blackboard piece (%s); chain l + m.. + r along wall rows 0-1.' % p)
    for k in ('loss', 'graph', 'net'):
        st('blackboard_' + k, blackboard('m', k), ['B', 'B'], place='wall_face',
           note='Blackboard middle with chalk: %s.' % k)
    st('lectern_champion', lectern([W[0], W[0], W[1], W[2]]), ['O', 'B'], place='floor', note='Dark lectern.')
    sh.new_row()
    # Hall of Fame
    S2._wall_theme(sh, 'hall_fame', fame_wall, [WH[0], WH[1], WH[2]])
    S2._floor(sh, 'hall_fame', floor_fame(), floor_fame(True))
    sh.tile('floor_hall_fame_star', floor_fame('star'))
    sh.new_row()
    st('fame_board', fame_board(0), ['BBBB', 'BBBB'], frames=[fame_board(1)], ms=[800, 400], place='wall_face',
       note='The Hall of Fame board: rows of blank plates (top row gold) for PxText.')
    st('fame_plinth', fame_plinth(), ['O', 'B'], place='floor', note='White plinth with a framed portrait.')
    st('record_machine', record_machine(0), ['BB', 'BB'], frames=[record_machine(1)], ms=[600, 600],
       place='floor', note='The recording machine: the bar fills, the orb lamps light.')
    st('fame_frame', fame_frame(), ['B', 'B'], place='wall_face', note='Framed team photo.')
    sh.new_row()
    # ---------------------------------------------------------------- THE LEADERBOARD WORLD
    for tam in (False, True):
        suf = '_tampered' if tam else ''
        S2._wall_theme(sh, 'leaderboard' + suf, lb_wall(tam), [UF[0], UF[1], UF[2]] if not tam else [RV[0], RV[1], RV[2]])
    sh.new_row()
    for tam in (False, True):
        suf = '_tampered' if tam else ''
        S2._floor(sh, 'lb_row' + suf, floor_lb('row', tam))
        sh.tile('floor_lb_stripe' + suf, floor_lb('alt', tam))
        sh.tile('floor_lb_header' + suf, floor_lb('header', tam))
    sh.tile('lb_void', lb_void(), solid=True)
    sh.new_row()
    for tam in (False, True):
        for ch in '0123456789.':
            nm = 'lb_num_' + ('dot' if ch == '.' else ch) + ('_tampered' if tam else '')
            nm = nm.replace('lb_num_dot', 'lb_dot')
            sh.tile(nm, lb_num(ch, tam))
        sh.new_row()
    for n in (1, 2, 3):
        sh.tile('lb_rank_%d' % n, lb_rank(n))
    for k in ('cap_l', 'empty', 'quarter', 'half', '3q', 'full', 'cap_r'):
        sh.tile('lb_bar_' + k, lb_bar(k))
    sh.tile('lb_bar_over_tampered', lb_bar('over'))
    sh.tile('lb_glitch_a', lb_glitch(0), frames=[lb_glitch(1)], ms=[120, 90])
    sh.tile('lb_glitch_b', lb_glitch(1), frames=[lb_glitch(0)], ms=[200, 70])
    sh.tile('lb_arrow_up', lb_arrow('up'))
    sh.tile('lb_arrow_down', lb_arrow('down'))
    sh.new_row()
    for k in ('house', 'lab', 'gym', 'city'):
        st('lb_thumb_' + k, lb_thumb(k), ['BB', 'BB'], place='floor',
           note='Place thumbnail (%s) with a blank score plate.' % k)
    st('lb_terminal', lb_terminal()[0], ['O', 'B'], frames=[lb_terminal()[1]], ms=[500, 500], place='floor',
       note='Plain old terminal, cursor blinks.')
    sh.new_row()
    st('lb_throne', lb_throne(), ['OOOOO', 'BBBBB', 'BBBBB', 'BBBBB'], place='floor',
       note='Throne on three stepped leaderboard tiers (5x4).')
    st('sandbox_glass', sandbox_glass(), ['OOO', 'BbB', 'BBB'], place='floor',
       note='Glass sandbox for the epilogue; the middle cell is open for the creature sprite.')
    sh.new_row()
    for lab in LABS:
        st('pause_pedestal_' + lab, pause_pedestal(lab), ['O', 'B'], place='floor',
           note='Pause-key pedestal, %s colours, keyhole empty.' % lab)
        st('pause_pedestal_%s_lit' % lab, pause_pedestal(lab, True), ['O', 'B'], place='floor',
           note='The same pedestal with the key in and turned (glows).')
    sh.new_row()
