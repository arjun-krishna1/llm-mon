"""Stage 6a (CONTENT-S6A): the road to the League. Scripts: src/game/content/summit.ts (the arrival, the cable car,
the Summit town and its interiors) and src/game/content/victoryRoad.ts (Victory Road, rival battle 5).

    summit_valley       the foot of The Summit: the road north of SoMa (the "survey team" was building the cable
                        car), the valley station. The Act 3 plane lands here (`arrival`, travelArrival).
    summit              the Summit base town on the mountain's shoulder: the upper cable-car station, the lodge
                        (heal, PC, the labs' delegates, Tess and Norm), the Token Mart, two chalets, the
                        observatory (astronomers, the Summit tutor), the challenger board, the Victory Road gate.
    summit_lodge, summit_mart, summit_observatory, summit_chalet_a, summit_chalet_b
    vr_gate             the gate cave: the eight-badge check and the eight field-skill plaques
    vr_trail_1          the lower switchbacks (outdoor): two rock ledges (BACKPROP climbs them), heather, three
                        trainers, the side cave (vr_side_a)
    vr_cave_1           THE GRADIENT GALLERY: a graph floor (BACKPROP's idea: which upstream node to change), the
                        ledge up to the ladder
    vr_cave_2           THE ECHO FORKS: three forks; the wind samples a tunnel; SAMPLE shows the seeded die, the
                        temperature dial decides where it lands (SAMPLE)
    vr_cave_3           THE SORTING HALL: six heavy word blocks, two plates; like goes to its NEAREST like (EMBED)
    vr_river            THE UNDERGROUND RIVER: four rapids, power for two NORMALIZE stations; raft (NORMALIZE)
    vr_trail_2          the upper switchbacks (outdoor): the Halfway Hut, three trainers, THE LINKS: a chasm of
                        islands, each link's slope on a plate; the far anchor holds one chain (CHAIN RULE)
    vr_hut              the Halfway Hut (rest cabin: heal, PC; an ATTEND fly target)
    vr_dark             THE BLIND GALLERY: dark, drop holes, hidden things at range (DILATE)
    vr_under            the lower gallery where the holes drop you (a ladder back up)
    vr_clue             THE QUERY DOOR: six plaques (keys), each holding a token (value); the door's query (ATTEND)
    vr_scree            THE BLACK LAKE: boulder pairs that fuse into bridges; the lake takes three joins (MERGE)
    vr_summit           the League plaza: the `league_hall`, rival battle 5, the doors (S6B: league_lobby)
    vr_side_a, vr_side_b  side caves: rare catches; the hard optional veteran; the sealed MARK I door
"""
import os

from mapdsl import MapDef, MAP_DIR, Tileset, h32
from interiors import room, rug, counter, signs

S = 'exterior_summit'
TS = ['exterior', 'exterior_summit']
LEAGUE_ENTRY = ('league_lobby', 'entrance')     # S6B's lobby (scratchpad/s6/INTERFACES.md)
KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']
NB = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
ROCK = [('a', 40), ('b', 20), ('c', 20), ('d', 20)]

# ---------------------------------------------------------------- puzzle geometry (mirrored in victoryRoad.ts)
# vr_cave_3 (EMBED): plates and blocks
EMBED_W = ((3, 6), (4, 6), (5, 6))          # the west plate: kind `animal`
EMBED_E = ((16, 10), (17, 10), (18, 10))    # the east plate: kind `gear`
EMBED_BLOCKS = (('fox', 'animal', 'FOX', 3, 6), ('axe', 'gear', 'AXE', 18, 10), ('map', 'gear', 'MAP', 8, 6),
                ('owl', 'animal', 'OWL', 13, 6), ('peg', 'gear', 'PEG', 8, 10), ('yak', 'animal', 'YAK', 13, 13))
# vr_trail_2 (CHAIN RULE): islands (x0, y0, x1, y1, slope), anchors, the chasm
CHASM = (4, 8, 35, 15)
ISLANDS = {'A': (8, 12, 9, 13, '2'), 'B': (16, 12, 17, 13, '-1'), 'C': (16, 9, 17, 10, '3'),
           'D': (24, 9, 25, 10, '0.5'), 'E': (26, 12, 27, 13, '-2')}
ANCHORS = ((8, 16), (26, 16),                          # the near rim
           (8, 13), (9, 12), (16, 12), (17, 13),        # A, B
           (16, 10), (17, 9), (24, 10), (25, 9),        # C, D
           (26, 13), (27, 12),                          # E
           (8, 7), (17, 7), (25, 7), (27, 7))           # the far rim
# vr_scree (MERGE): boulder pairs
SCREE_PAIRS = {'pa': ((5, 15), (6, 15)), 'pb': ((17, 15), (18, 15)), 'pc': ((6, 9), (6, 10)),
               'pd': ((17, 9), (17, 10)), 'pe': ((11, 7), (12, 7)), 'pf': ((19, 8), (18, 8))}


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def blob(m, cells, name, ts=S, layer='ground', variants=None, material=None):
    at = Tileset.get(ts).cat['autotiles'][name]
    f = m.ts(ts)[1]
    mat_ = material or cells
    for (x, y) in cells:
        nb = {}
        for k, (dx, dy) in zip(KEYS, NB):
            xx, yy = x + dx, y + dy
            nb[k] = ((xx, yy) in mat_) if (0 <= xx < m.w and 0 <= yy < m.h) else True
        for d, (a, b) in {'ne': ('n', 'e'), 'se': ('s', 'e'), 'sw': ('s', 'w'), 'nw': ('n', 'w')}.items():
            if not (nb[a] and nb[b]):
                nb[d] = False
        key = ''.join('1' if nb[k] else '0' for k in KEYS)
        tid = at['blob'][key]
        if key == '11111111' and variants and 'c_variants' in at:
            tid = at['c_variants'][variants(x, y)]
        m.set(layer, x, y, f + tid)


def conn(m, cells, name, layer='detail', ts=S):
    at = Tileset.get(ts).cat['autotiles'][name]
    f = m.ts(ts)[1]
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in zip('nesw', ((0, -1), (1, 0), (0, 1), (-1, 0))) if (x + dx, y + dy) in cells)
        m.set(layer, x, y, f + at['byConnection'][c])


def forest(m, cells, name='forest_alpine'):
    """The alpine forest lattice (2x3 firs); leftover cells become boulders."""
    F = Tileset.get(S).cat['autotiles'][name]
    first = m.ts(S)[1]
    cells = set(cells)

    def inside(x, y):
        return (x, y) in cells or not (0 <= x < m.w and 0 <= y < m.h)
    anchors = {(ax, ay) for ax in range(-2, m.w + 2, 2) for ay in range(-3, m.h + 2, 2)
               if all(inside(ax + i, ay + j) for i in (0, 1) for j in (0, 1, 2))}
    covered = {(ax + i, ay + j) for (ax, ay) in anchors for i in (0, 1) for j in (0, 1, 2)}
    for (ax, ay) in sorted(anchors, key=lambda a: a[1]):
        for dy, kind in ((0, 'top'), (1, 'mid'), (2, 'bottom')):
            y = ay + dy
            if kind == 'top' and (ax, ay - 2) in anchors:
                kind = 'join'
            if kind == 'bottom' and (ax, ay + 2) in anchors:
                continue
            lk = 'l_in' if (ax - 2, ay) in anchors else 'l_out'
            rk = 'r_in' if (ax + 2, ay) in anchors else 'r_out'
            if 0 <= y < m.h:
                if 0 <= ax < m.w:
                    m.set('detail', ax, y, first + F[kind + '_' + lk])
                if 0 <= ax + 1 < m.w:
                    m.set('detail', ax + 1, y, first + F[kind + '_' + rk])
    for (x, y) in sorted(c for c in cells if c not in covered and 0 <= c[0] < m.w and 0 <= c[1] < m.h):
        m.tile('detail', x, y, 'boulder_alpine', tileset=S)


class Grid:
    def __init__(self, w, h, ch):
        self.w, self.h = w, h
        self.g = [[ch] * w for _ in range(h)]

    def fill(self, x0, y0, x1, y1, ch):
        for y in range(max(0, y0), min(self.h - 1, y1) + 1):
            for x in range(max(0, x0), min(self.w - 1, x1) + 1):
                self.g[y][x] = ch

    def cells(self, cells, ch):
        for (x, y) in cells:
            if 0 <= x < self.w and 0 <= y < self.h:
                self.g[y][x] = ch

    def at(self):
        out = {}
        for y, r in enumerate(self.g):
            for x, ch in enumerate(r):
                out.setdefault(ch, set()).add((x, y))
        return out


def mix(m, cells, pre, salt=5):
    for (x, y) in cells:
        h = h32(x, y, salt) % 100
        v = 'a' if h < 40 else 'b' if h < 60 else 'c' if h < 80 else 'd'
        m.tile('ground', x, y, pre + v, tileset=S)


def paint_ext(m, G):
    """Exterior painter. R rock, , meadow, " heather, = path, C cliff, X chasm, ~ tarn, Q cloud sea, * snow,
    T forest (on meadow), P forest (on rock), v ledge, ^ steps, : scree, e edelweiss, o boulder, k cairn, i ice,
    f rope fence, w stone wall, b rope bridge (h), B rope bridge (v), _ plaza (path on rock)."""
    at = G.at()
    allc = rect(0, 0, m.w - 1, m.h - 1)
    meadow = at.get(',', set()) | at.get('"', set()) | at.get('T', set()) | at.get('~', set()) | at.get('e', set())
    mix(m, allc - meadow, 'alpine_rock_')
    mix(m, meadow, 'alpine_grass_')
    blob(m, at.get('=', set()) | at.get('_', set()), 'summit_path')
    blob(m, at.get('*', set()), 'snow_patch')
    blob(m, at.get('C', set()), 'cliff')
    blob(m, at.get('X', set()) | at.get('b', set()) | at.get('B', set()), 'chasm')
    blob(m, at.get('~', set()), 'tarn')
    blob(m, at.get('Q', set()), 'cloud_sea', variants=lambda x, y: (x % 2) + 2 * (y % 2))
    hv = at.get('"', set())
    for (x, y) in hv:
        m.tile('ground', x, y, 'heather' if (x, y - 1) in hv else 'heather_top', tileset=S)
    led = at.get('v', set())
    for (x, y) in led:
        w_, e_ = (x - 1, y) in led, (x + 1, y) in led
        m.tile('ground', x, y, 'rock_ledge_s' if (w_ and e_) or not (w_ or e_) else 'rock_ledge_s_end_w' if e_ else 'rock_ledge_s_end_e', tileset=S)
    for (x, y) in at.get('^', set()):
        m.tile('ground', x, y, 'rock_steps', tileset=S)
    for (x, y) in at.get(':', set()):
        m.tile('ground', x, y, 'scree_a' if (x + y) % 2 else 'scree_b', tileset=S)
    for (x, y) in at.get('e', set()):
        m.tile('ground', x, y, 'edelweiss', tileset=S)
    for (x, y) in at.get('i', set()):
        m.tile('ground', x, y, 'ice_patch', tileset=S)
    for ch, name in (('o', 'boulder_alpine'), ('k', 'cairn_small'), ('K', 'cairn')):
        for (x, y) in at.get(ch, set()):
            m.tile('detail', x, y, name, tileset=S)
    bh = at.get('b', set())
    for (x, y) in bh:
        m.tile('ground', x, y, 'rope_bridge_h_end_w' if (x - 1, y) not in bh else 'rope_bridge_h_end_e' if (x + 1, y) not in bh else 'rope_bridge_h', tileset=S)
    bv = at.get('B', set())
    for (x, y) in bv:
        m.tile('ground', x, y, 'rope_bridge_v_end_n' if (x, y - 1) not in bv else 'rope_bridge_v_end_s' if (x, y + 1) not in bv else 'rope_bridge_v', tileset=S)
    if at.get('f'):
        conn(m, at['f'], 'rope_fence')
    if at.get('w'):
        conn(m, at['w'], 'stone_wall')
    forest(m, at.get('T', set()) | at.get('P', set()))
    return at


def st(m, name, x, y):
    for ts in ('exterior_summit', 'exterior'):
        try:
            return m.stamp(name, x, y, tileset=ts)
        except KeyError:
            continue
    raise KeyError(name)


def ext(id, w, h, name, music, extra=None):
    props = {'name': name, 'music': music}
    props.update(extra or {})
    return MapDef(id, w, h, tilesets=TS, props=props)


# ---------------------------------------------------------------- caves and rooms
def cave(id, w, h, name, rows=None, deep=False, seed=1, music='victory_road', theme=None):
    """A Victory Road cave room. `rows`: the floor rows 2..h-2, columns 1..w-2:
    # rock (cave_wall blob)  . floor  ~ pool (cave_water)  " fungus (encounters)  v ledge  ^ steps  o rock
    i stalagmite  c crystal  h hole  r rubble  g glow moss  R rough water  n node plate  O ore vein  - floor"""
    fl = 'cave_deep' if deep else 'cave'
    m = room(id, w, h, theme or fl, fl, music, name, seed=seed)
    m.props['onEnterEarly'] = 'vr.early'
    m.props['onEnter'] = 'vr.enter'
    if not rows:
        return m
    G = {}
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            G.setdefault(ch, set()).add((i + 1, j + 2))
    blob(m, G.get('#', set()), 'cave_wall_deep' if deep else 'cave_wall', ts='interior')
    blob(m, G.get('~', set()) | G.get('R', set()), 'cave_water', ts='interior')
    fu = G.get('"', set())
    for (x, y) in fu:
        m.tile('ground', x, y, 'cave_fungus' if (x, y - 1) in fu else 'cave_fungus_top')
    led = G.get('v', set())
    for (x, y) in led:
        w_, e_ = (x - 1, y) in led, (x + 1, y) in led
        m.tile('ground', x, y, 'cave_ledge_s' if (w_ and e_) or not (w_ or e_) else 'cave_ledge_s_end_w' if e_ else 'cave_ledge_s_end_e')
    cols = ('crystal_blue', 'crystal_violet', 'crystal_gold')
    for ch, name, layer in (('^', 'cave_steps', 'ground'), ('o', 'cave_rock', 'detail'), ('i', 'stalagmite', 'detail'),
                            ('h', 'cave_hole', 'ground'), ('r', 'cave_rubble', 'ground'), ('g', 'cave_moss_glow', 'ground'),
                            ('R', 'cave_rough_water', 'ground'), ('n', 'cave_node_plate', 'ground'), ('O', 'ore_vein', 'detail')):
        for (x, y) in G.get(ch, set()):
            m.tile(layer, x, y, name)
    for (x, y) in G.get('c', set()):
        m.tile('detail', x, y, cols[h32(x, y, 3) % 3])
    m.grid = G
    return m


def mat(m, x, to_map, to_spawn, spawn='south', color='mat_exit_violet'):
    """The exit mat in the south rim at column x (and the arrival spawn on it)."""
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', x, m.h - 2, color)
    m.set('ground', x, m.h - 1, first + wl['rim_door_gap'])
    m.warp(x, m.h - 2, to_map, to_spawn, facing='down', sfx='exit')
    m.spawn(spawn, x, m.h - 2, facing='up')


def ladder(m, x, to_map, to_spawn, spawn='north'):
    """A ladder up in the north wall at column x: warp on its lower cell, arrivals on row 2 facing down."""
    m.stamp('cave_ladder_up', x, 0)
    m.warp(x, 1, to_map, to_spawn, facing='up', sfx='stairs')
    m.spawn(spawn, x, 2, facing='down')


def daylight(m, x, to_map, to_spawn, spawn='north'):
    """A daylight opening (2 wide) in the north wall: warps on its lower row, arrivals on row 2."""
    m.stamp('cave_exit_light', x, 0)
    for i in (0, 1):
        m.warp(x + i, 1, to_map, to_spawn, facing='up', sfx='exit')
    m.spawn(spawn, x, 2, facing='down')


def edge_warp(m, cells, to_map, to_spawn, facing):
    for (x, y) in cells:
        m.warp(x, y, to_map, to_spawn, facing=facing)


# ============================================================================ the foot: summit_valley
def summit_valley():
    W, H = 32, 28
    m = ext('summit_valley', W, H, 'THE SUMMIT', 'summit_town',
            {'onEnterEarly': 'sv.early', 'onEnter': 'sv.enter', 'travelArrival': 'arrival'})
    G = Grid(W, H, 'T')
    G.fill(5, 8, 26, 25, ',')
    G.fill(7, 1, 24, 7, 'C')                     # the mountain's foot
    G.fill(10, 6, 21, 12, 'R')                   # the station's apron
    G.fill(14, 12, 17, 25, '=')                  # the road from SoMa
    G.fill(10, 12, 21, 13, '=')
    G.fill(6, 21, 11, 24, '"')                   # a meadow (no encounters: flowers)
    G.cells([(8, 18), (9, 19), (23, 19), (24, 22), (22, 24)], 'e')
    G.cells([(20, 23), (21, 23)], 'o')
    G.fill(14, 26, 17, 27, 'T')
    paint_ext(m, G)
    for (x, y) in rect(6, 21, 11, 24):             # the meadow is flowers, not encounter heather
        m.tile('ground', x, y, 'edelweiss' if (x + y) % 3 == 0 else 'alpine_grass_a', tileset=S)
    st(m, 'cablecar_station', 12, 6)               # door (15, 10)
    st(m, 'cablecar_pylon', 19, 2)
    st(m, 'cablecar_pylon', 9, 2)
    st(m, 'robotaxi', 18, 22)
    st(m, 'trail_sign', 13, 15)
    st(m, 'lamp_summit', 12, 12)
    st(m, 'lamp_summit', 19, 12)
    st(m, 'bench_alpine', 22, 14)
    st(m, 'pine_wind', 6, 9)
    st(m, 'fir_alpine', 24, 9)
    st(m, 'fir_alpine', 4, 15)
    m.tile('detail', 15, 25, 'snow_pole', tileset=S)   # the old road-closed barrier, swung open
    m.tile('detail', 16, 25, 'snow_pole', tileset=S)
    m.zone(0, 0, W, H, 'THE SUMMIT', music='summit_town')
    m.spawn('arrival', 15, 23, facing='up')
    m.trigger(15, 10, 1, 1, 'sv.cablecar')
    m.spawn('station_door', 15, 11, facing='down')
    m.sign(16, 10, script='sv.station_sign', anySide=True)
    m.sign(13, 16, script='sv.trail_sign', anySide=True)
    m.sign(15, 25, script='sv.barrier', anySide=True)
    m.sign(16, 25, script='sv.barrier', anySide=True)
    for x in (18, 19, 20):
        m.sign(x, 23, script='sv.taxi', anySide=True)
    m.npc('sv_tess', 14, 21, 'tess', script='sv.tess', facing='up', hideIfFlag='s6a_town')
    m.npc('sv_norm', 17, 21, 'norm', script='sv.norm', facing='up', hideIfFlag='s6a_town')
    m.npc('sv_yilong', 16, 18, 'yilong', script='sv.yilong', facing='down', hideIfFlag='s6a_town')
    m.npc('sv_surveyor', 11, 14, 'hiker', script='sv.surveyor', facing='right')
    m.npc('sv_driver', 21, 21, 'commuter', script='sv.driver', facing='left')
    m.npc('sv_tourist', 24, 17, 'woman_c', script='sv.tourist', facing='left', movement='look')
    m.npc('sv_operator', 18, 11, 'engineer', script='sv.operator', facing='left')
    m.item(6, 13, 'max_patch', 'item_sv_meadow_patch', hidden=True)
    m.item(25, 24, 'great_orb', 'item_sv_orb')
    return m


# ============================================================================ the town
TOWN_W, TOWN_H = 46, 40


def summit_town():
    W, H = TOWN_W, TOWN_H
    m = ext('summit', W, H, 'THE SUMMIT', 'summit_town', {'onEnterEarly': 'sm.early', 'onEnter': 'sm.enter'})
    G = Grid(W, H, 'R')
    G.fill(0, 0, W - 1, 6, 'C')                  # the peak's wall behind the town
    G.fill(0, 0, 2, H - 1, 'Q')                  # the cloud sea, west
    G.fill(W - 3, 0, W - 1, H - 1, 'Q')          # and east
    G.fill(0, H - 3, W - 1, H - 1, 'Q')          # and south, below the station
    G.fill(3, 7, W - 4, 9, '*')                  # snow under the wall
    G.fill(22, 4, 23, 9, '=')                    # the trail up to the gate cave
    G.fill(21, 10, 24, 34, '=')                  # the main street
    G.fill(4, 19, W - 5, 20, '=')                # the cross street
    G.fill(17, 24, 28, 28, '_')                  # the square
    G.fill(3, 30, 9, 35, ',')                    # the west lookout meadow
    G.fill(33, 30, 41, 35, '"')                  # heather by the observatory (encounters)
    G.cells([(4, 31), (6, 33), (8, 31)], 'e')
    G.cells([(11, 33), (12, 34), (30, 9), (14, 8)], 'o')
    G.cells([(26, 31), (6, 27)], 'K')
    paint_ext(m, G)
    st(m, 'cave_mouth_timber', 21, 4)            # the Victory Road gate cave: door (22, 5)
    st(m, 'stone_arch', 21, 12)                  # the arch over the street (walk through at x 22..23)
    st(m, 'summit_lodge', 4, 12)                 # door (7, 19)
    st(m, 'summit_mart', 13, 13)                 # door (15, 19)
    st(m, 'chalet_a', 28, 13)                    # door (30, 19)
    st(m, 'chalet_b', 35, 13)                    # door (37, 19)
    st(m, 'observatory', 34, 23)                 # doors (36, 29), (37, 29)
    st(m, 'cablecar_station', 19, 31)            # door (22, 35): the upper terminal
    st(m, 'cablecar_pylon', 14, 34)
    st(m, 'radio_mast', 41, 8)
    st(m, 'dish_small', 31, 24)
    st(m, 'leaderboard_screen', 10, 22)
    st(m, 'lamp_summit', 20, 21)
    st(m, 'lamp_summit', 25, 21)
    st(m, 'lamp_summit', 20, 29)
    st(m, 'bench_alpine', 17, 27)
    st(m, 'bench_alpine', 27, 27)
    st(m, 'viewer_scope', 4, 29)
    st(m, 'viewer_scope', 7, 29)
    st(m, 'bunting_pole', 17, 22)
    st(m, 'bunting_pole', 28, 22)
    conn(m, {(x, 23) for x in range(17, 29)}, 'bunting', layer='over')
    st(m, 'pine_wind', 10, 26)
    st(m, 'fir_alpine', 41, 26)
    st(m, 'fir_alpine', 29, 32)
    st(m, 'trail_sign', 25, 9)
    st(m, 'ski_rack', 11, 18) if False else m.tile('detail', 11, 18, 'ski_rack', tileset=S)
    m.tile('detail', 12, 18, 'supply_crate', tileset=S)
    # objects
    m.zone(0, 0, W, H, 'THE SUMMIT', music='summit_town')
    m.zone(33, 30, 9, 6, 'THE SUMMIT', music='summit_town', encounters='summit_heather')
    m.door(22, 5, 'vr_gate', 'south', 'gate_door')
    m.door(7, 19, 'summit_lodge', 'entrance', 'lodge_door')
    m.door(15, 19, 'summit_mart', 'entrance', 'mart_door')
    m.door(30, 19, 'summit_chalet_a', 'entrance', 'chalet_a_door')
    m.door(37, 19, 'summit_chalet_b', 'entrance', 'chalet_b_door')
    m.door(36, 29, 'summit_observatory', 'entrance', 'observatory_door')
    m.warp(37, 29, 'summit_observatory', 'entrance', facing='up')
    m.trigger(22, 35, 1, 1, 'sm.cablecar_down')
    m.spawn('cablecar', 22, 36, facing='up')
    m.sign(23, 35, script='sm.station_sign', anySide=True)
    m.sign(25, 9, script='sm.trail_sign', anySide=True)
    for x in (10, 11, 12, 13):
        m.sign(x, 23, script='sm.board', anySide=True)
    m.sign(4, 30, script='sm.scope_west', anySide=True)
    m.sign(7, 30, script='sm.scope_south', anySide=True)
    m.sign(26, 31, script='sm.cairn', anySide=True)
    m.sign(6, 27, script='sm.cairn_west', anySide=True)
    m.sign(32, 25, script='sm.dish', anySide=True)
    m.sign(41, 10, script='sm.mast', anySide=True)
    m.sign(11, 18, script='sm.skis', anySide=True)
    m.sign(12, 18, script='sm.crate', anySide=True)
    # people (15+ in town with the interiors)
    m.npc('sm_guide', 23, 11, 'attendant_f', script='sm.guide', facing='down')
    m.npc('sm_climber', 18, 25, 'climber', script='sm.climber', facing='right', movement='look')
    m.npc('sm_astro', 33, 28, 'astronomer', script='sm.astronomer', facing='down')
    m.npc('sm_hopeful_a', 26, 25, 'ace_m', script='sm.hopeful_a', facing='left')
    m.npc('sm_hopeful_b', 13, 24, 'ace_f', script='sm.hopeful_b', facing='up')
    m.npc('sm_kid', 8, 32, 'boy_c', script='sm.kid', facing='left', movement='wander', radius=1)
    m.npc('sm_grandma', 5, 32, 'grandma', script='sm.grandma', facing='up')
    m.npc('sm_porter', 25, 34, 'man_d', script='sm.porter', facing='left')
    m.npc('sm_runner', 32, 21, 'jogger', script='sm.runner', facing='left', movement='wander', radius=2)
    m.npc('sm_dog_owner', 39, 21, 'woman_d', script='sm.dog_owner', facing='left')
    m.npc('sm_yilong', 24, 17, 'yilong', script='sm.yilong', facing='down', showIfFlag='s6a_town', hideIfFlag='s6a_vr_open')
    m.npc('sm_mascot_fan', 16, 22, 'techie_b', script='sm.fan', facing='down')
    # items
    m.item(3, 34, 'max_patch', 'item_sm_lookout_patch', hidden=True)
    m.item(41, 33, 'great_orb', 'item_sm_heather_orb')
    m.item(42, 12, 'rate_reset', 'item_sm_mast_reset', hidden=True)
    m.item(18, 10, 'big_patch', 'item_sm_snow_patch', hidden=True)
    return m


def summit_lodge():
    """The climbers' lodge (22 x 15): the innkeeper's counter (heal; the heal point), the PC, the stove; the long
    table where the labs' delegates sit (Chair Roy at its head); Tess and Norm by the window."""
    m = room('summit_lodge', 22, 15, 'cabin', 'wood_b', 'summit_town', 'SUMMIT LODGE', seed=611)
    m.props['onEnter'] = 'lodge6.enter'
    m.stamp('wood_stove', 1, 1)
    m.sign(1, 2, script='lodge6.stove', anySide=True)
    counter(m, 'heal', 3, 6, 4)
    m.npc('lg_keeper', 4, 3, 'nurse', script='lodge6.keeper', facing='down')
    m.spawn('counter', 4, 5, facing='up')
    m.stamp('pc_storage', 8, 1)
    m.sign(8, 2, script='storage.open', anySide=True)
    m.stamp('window', 10, 0)
    m.stamp('window', 16, 0)
    m.stamp('clock', 13, 0)
    m.sign(13, 1, script='lodge6.clock', anySide=True)
    # the long table: x 6..15, rows 8..9 (five tables), delegates above and below
    for x in range(6, 16, 2):
        m.stamp('table', x, 8)
    signs(m, [(x, y) for x in range(6, 16) for y in (8, 9)], 'lodge6.table')
    m.npc('lg_roy', 16, 8, 'elder_b', script='lodge6.roy', facing='left')
    DEL = (('anthropic', 6, 7, 'woman_b'), ('openai', 8, 7, 'man_b'), ('google', 10, 7, 'woman_e'),
           ('zhipu', 12, 7, 'man_c'), ('deepseek', 14, 7, 'woman_c'), ('mistral', 15, 7, 'woman_d'),
           ('moonshot', 6, 10, 'techie_f'), ('cohere', 8, 10, 'man_e'), ('xai', 10, 10, 'jacket'),
           ('meta', 12, 10, 'man_d'), ('microsoft', 14, 10, 'woman'), ('alibaba', 15, 10, 'techie'))
    for (lab, x, y, spr) in DEL:
        m.npc('lg_d_' + lab, x, y, spr, script='lodge6.delegate', facing='down' if y == 7 else 'up')
    m.npc('lg_tess', 18, 4, 'tess', script='lodge6.tess', facing='down', hideIfFlag='champion_beaten')
    m.npc('lg_norm', 19, 6, 'norm', script='lodge6.norm', facing='left', hideIfFlag='champion_beaten')
    m.npc('lg_yilong', 18, 12, 'yilong', script='lodge6.yilong', facing='up', showIfFlag='s6a_yilong_promise', hideIfFlag='champion_beaten')
    m.npc('lg_climber', 2, 11, 'climber', script='lodge6.climber', facing='right')
    m.stamp('sofa', 1, 12)
    m.stamp('plant', 20, 11)
    m.stamp('bookshelf', 18, 1)
    m.sign(18, 2, script='lodge6.books', anySide=True)
    m.sign(19, 2, script='lodge6.books', anySide=True)
    rug(m, 'rug_red', 9, 12, 4, 1)
    mat(m, 11, 'summit', 'lodge_door', spawn='entrance', color='mat_exit_red')
    m.item(20, 13, 'big_patch', 'item_lodge6_sofa', hidden=True)
    return m


def summit_mart():
    m = room('summit_mart', 12, 10, 'mart', 'mart', 'summit_town', 'TOKEN MART', seed=612)
    S_ = m.stamp
    counter(m, 'shop', 1, 3, 4, register_at=2)
    S_('window_violet', 1, 0)
    S_('wall_emblem_mart', 6, 0)
    S_('mart_shelf', 4, 1)
    S_('mart_shelf', 6, 1)
    S_('mart_shelf', 8, 1)
    S_('mart_shelf_free', 6, 5)
    S_('mart_shelf_free', 8, 5)
    S_('plant', 10, 2)
    S_('boxes', 1, 8)
    m.npc('smt_clerk', 2, 3, 'clerk', script='smart.clerk', facing='down')
    m.npc('smt_climber', 9, 7, 'climber', script='smart.climber', facing='left')
    m.npc('smt_hopeful', 4, 7, 'trainer_m', script='smart.hopeful', facing='up')
    signs(m, [(5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], 'smart.shelf')
    signs(m, [(6, 6), (7, 6), (8, 6), (9, 6)], 'smart.aisle')
    mat(m, 6, 'summit', 'mart_door', spawn='entrance')
    return m


def summit_observatory():
    m = room('summit_observatory', 16, 12, 'library', 'starfield', 'summit_town', 'SUMMIT OBSERVATORY', seed=613)
    m.stamp('lab_core', 7, 2)                     # the telescope's pier
    signs(m, [(7, 4), (8, 4)], 'obs.telescope')
    m.stamp('bookshelf', 1, 1)
    m.stamp('bookshelf', 13, 1)
    m.stamp('globe', 4, 3)
    m.sign(4, 4, script='obs.globe', anySide=True)
    m.stamp('reading_table', 11, 6)
    signs(m, [(11, 6), (12, 6), (13, 6), (11, 7), (12, 7), (13, 7)], 'obs.charts')
    m.stamp('desk_pc', 1, 5)
    signs(m, [(1, 6), (2, 6)], 'obs.log')
    signs(m, [(1, 2), (2, 2), (13, 2), (14, 2)], 'obs.books')
    m.npc('obs_ada', 9, 5, 'astronomer', script='obs.director', facing='down')
    m.npc('obs_ravi', 12, 9, 'scholar', script='obs.ravi', facing='left')
    m.npc('obs_tutor', 3, 8, 'veteran_f', script='obs.tutor', facing='right')
    m.stamp('plant', 14, 9)
    mat(m, 8, 'summit', 'observatory_door', spawn='entrance')
    m.item(14, 3, 'great_orb', 'item_obs_shelf_orb', hidden=True)
    return m


def summit_chalet_a():
    m = room('summit_chalet_a', 12, 10, 'cabin', 'wood_a', 'summit_town', 'CHALET', seed=614)
    m.stamp('wood_stove', 1, 1)
    m.stamp('window', 4, 0)
    m.stamp('bookshelf', 9, 1)
    m.stamp('table', 4, 4)
    m.stamp('chair_s', 4, 3)
    m.stamp('chair_n', 5, 6)
    m.stamp('bed', 10, 6)
    m.stamp('trophy', 7, 1) if 'trophy' in m.ts('interior')[0].cat['stamps'] else None
    signs(m, [(4, 4), (5, 4), (4, 5), (5, 5)], 'chalet_a.table')
    m.sign(7, 2, script='chalet_a.trophy', anySide=True)
    signs(m, [(9, 2), (10, 2)], 'chalet_a.books')
    m.npc('ca_veteran', 7, 5, 'veteran_m', script='chalet_a.veteran', facing='left')
    m.npc('ca_partner', 2, 6, 'woman_e', script='chalet_a.partner', facing='right')
    mat(m, 6, 'summit', 'chalet_a_door', spawn='entrance', color='mat_exit_green')
    m.item(1, 8, 'checkpoint', 'item_chalet_a_boots', hidden=True)
    return m


def summit_chalet_b():
    m = room('summit_chalet_b', 12, 10, 'cabin', 'wood_b', 'summit_town', 'LOG CABIN', seed=615)
    m.stamp('wood_stove', 10, 1)
    m.stamp('window', 6, 0)
    m.stamp('kitchen_counter', 1, 1)
    m.stamp('fridge', 2, 1)
    m.stamp('table', 5, 4)
    m.stamp('sofa', 8, 7)
    m.stamp('bed', 1, 6)
    signs(m, [(5, 4), (6, 4), (5, 5), (6, 5)], 'chalet_b.table')
    signs(m, [(1, 2), (2, 2)], 'chalet_b.kitchen')
    m.npc('cb_mother', 4, 6, 'climber', script='chalet_b.mother', facing='right')
    m.npc('cb_girl', 8, 5, 'girl_c', script='chalet_b.girl', facing='down', movement='wander', radius=1)
    m.npc('cb_grandpa', 10, 4, 'elder', script='chalet_b.grandpa', facing='left')
    mat(m, 6, 'summit', 'chalet_b_door', spawn='entrance', color='mat_exit_green')
    m.item(10, 8, 'max_patch', 'item_chalet_b_sofa', hidden=True)
    return m


# ============================================================================ Victory Road
def vr_gate():
    """The gate cave (18 x 13): the guard, the kit gate before the daylight, eight plaques (one per badge)."""
    rows = [
        '##..............##',
        '#................#',
        '..................',
        '..................',
        '..................',
        '..................',
        '#................#',
        '##......".......##',
        '##..............##',
        '##..............##',
    ]
    rows = [r[1:-1] for r in rows]
    m = cave('vr_gate', 18, 13, 'VICTORY ROAD GATE', rows, seed=621)
    m.props['music'] = 'victory_road'
    for (x, y) in rect(8, 9, 8, 9):
        m.tile('ground', x, y, 'floor_cave')
    daylight(m, 8, 'vr_trail_1', 'south')
    m.obj('door', 8, 2, 2, 1, name='vg_gate', id='vg_gate', when='flag:s6a_vr_open', latch=True)
    m.npc('vg_guard', 10, 3, 'guard', script='vg.guard', facing='down')
    m.trigger(4, 6, 10, 1, 'vg.check', unlessFlag='s6a_vr_open')
    # eight plaques on pedestals, four a side (Backprop .. Merge in badge order)
    for i, (x, y) in enumerate(((2, 4), (2, 6), (2, 8), (2, 10), (15, 4), (15, 6), (15, 8), (15, 10))):
        m.stamp('statue_pedestal', x, y - 1)
        m.sign(x, y, script='vg.plaque', anySide=True, name='vg_plaque_%d' % i)
    mat(m, 9, 'summit', 'gate_door', spawn='south')
    return m


def vr_trail_1():
    W, H = 40, 46
    m = ext('vr_trail_1', W, H, 'VICTORY ROAD', 'victory_road', {'onEnterEarly': 'vr.early', 'onEnter': 'vr.enter'})
    G = Grid(W, H, 'C')
    G.fill(4, 36, 35, 43, ',')                   # the lower meadow
    G.fill(4, 22, 35, 34, 'R')                   # the middle terrace
    G.fill(4, 9, 35, 20, 'R')                    # the upper terrace
    G.fill(4, 35, 35, 35, 'v')                   # ledge 1 (BACKPROP up)
    G.fill(4, 21, 35, 21, 'v')                   # ledge 2
    G.fill(18, 44, 21, 45, '=')                  # the way in from the gate cave
    G.fill(19, 36, 20, 43, '=')
    G.fill(10, 37, 19, 38, '=')
    G.fill(10, 22, 11, 34, '=')                  # the middle switchback
    G.fill(10, 28, 30, 29, '=')
    G.fill(29, 9, 30, 28, '=')                   # the upper switchback
    G.fill(19, 9, 30, 10, '=')
    G.fill(21, 6, 22, 9, '=')                    # up to the cave
    G.fill(23, 38, 33, 42, '"')                  # heather
    G.fill(14, 24, 25, 26, '"')
    G.fill(31, 30, 35, 34, '"')
    G.fill(6, 11, 15, 16, '"')
    G.fill(21, 13, 26, 19, 'X')                  # a chasm, crossed by a rope bridge
    G.fill(21, 16, 26, 16, 'b')
    G.fill(4, 22, 7, 27, 'C')                    # the knoll with the side cave
    G.fill(32, 9, 35, 13, '*')
    G.cells([(15, 40), (6, 32), (33, 23), (13, 18), (8, 9)], 'o')
    G.cells([(27, 30), (17, 33)], 'K')
    G.cells([(5, 40), (6, 41), (34, 37)], 'e')
    G.fill(0, 44, 17, 45, 'C')
    G.fill(22, 44, W - 1, 45, 'C')
    paint_ext(m, G)
    st(m, 'cave_mouth', 20, 5)                   # door (21, 6) -> vr_cave_1
    st(m, 'cave_mouth', 4, 26)                   # door (5, 27) -> vr_side_a
    st(m, 'pine_wind', 32, 38)
    st(m, 'fir_alpine', 5, 37)
    st(m, 'cairn_big', 12, 31)
    st(m, 'trail_sign', 17, 40)
    st(m, 'dish_small', 8, 23) if False else None
    m.zone(0, 0, W, H, 'VICTORY ROAD', music='victory_road')
    m.zone(4, 36, 32, 8, 'VICTORY ROAD', music='victory_road', encounters='vr_trail')
    m.zone(4, 22, 32, 13, 'VICTORY ROAD', music='victory_road', encounters='vr_trail')
    m.zone(4, 9, 32, 12, 'VICTORY ROAD', music='victory_road', encounters='vr_trail')
    m.spawn('south', 19, 43, facing='up')
    edge_warp(m, [(19, 44), (20, 44)], 'vr_gate', 'north', 'down')
    m.door(21, 6, 'vr_cave_1', 'south', 'cave_door')
    m.door(5, 27, 'vr_side_a', 'south', 'side_door')
    m.sign(17, 41, script='vr1.sign', anySide=True)
    m.sign(12, 32, script='vr1.cairn', anySide=True)
    m.npc('vr1_ines', 25, 37, 'climber', facing='left', trainer='vr_climber_ines', sight=4, script='vr.trainer')
    m.npc('vr1_teo', 15, 28, 'astronomer', facing='right', trainer='vr_astro_teo', sight=5, script='vr.trainer')
    m.npc('vr1_dax', 27, 10, 'ace_m', facing='left', trainer='vr_hopeful_dax', sight=4, script='vr.trainer')
    m.npc('vr1_resting', 9, 41, 'hiker', script='vr1.resting', facing='right')
    m.item(34, 42, 'big_patch', 'item_vr1_heather_patch', hidden=True)
    m.item(5, 33, 'great_orb', 'item_vr1_knoll_orb')
    m.item(34, 11, 'max_patch', 'item_vr1_snow_patch', hidden=True)
    m.item(6, 16, 'rate_reset', 'item_vr1_heather_reset')
    return m


def vr_side_a():
    rows = [
        '##########.......#',
        '###.....##.......#',
        '#........"""""...#',
        '#..o.....""""""..#',
        '#........""""""..#',
        '#..c.....""""....#',
        '##.......c.....o.#',
        '###......#####...#',
        '####.....#####...#',
    ]
    rows = [r[1:-1] for r in rows]
    m = cave('vr_side_a', 18, 13, 'VICTORY ROAD: SIDE CAVE', rows, seed=622)
    m.props['encounters'] = 'vr_side_a'
    m.zone(1, 2, 16, 10, 'VICTORY ROAD', music='victory_road', encounters='vr_side_a')
    mat(m, 6, 'vr_trail_1', 'side_door')
    m.item(15, 3, 'heat_sink', 'item_vrsa_sink', hidden=True)
    m.item(4, 4, 'great_orb', 'item_vrsa_orb')
    m.npc('vrsa_note', 13, 3, 'astronomer', script='vrsa.watcher', facing='down')
    return m


def vr_cave_1():
    """THE GRADIENT GALLERY (20 x 18). LOSS = (s + d)^2 with s = 3a - a - 3b + c + 3c, a = 2, b = 1, c = 0, d = 3:
    s 1, LOSS 16. Walked back from LOSS (gradMode walk), a's gradient is +16 (two paths: x3 and neg), b's -24,
    c's +32 (two paths, x1 and x3, which only add up once both have paid in). BUDGET 1: one step of one input.
    Only c, stepped down, reaches LOSS 0 (a: LOSS 4, b: LOSS 1). The kit gate under the ladder opens; then
    the ledge in front of it is climbed with BACKPROP."""
    rows = [
        '..................',
        'vvvvvvvv^vvvvvvvvv',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
        '..................',
    ]
    m = cave('vr_cave_1', 20, 18, 'VICTORY ROAD: THE GRADIENT GALLERY', rows, seed=623)
    for x in range(1, 19):                         # the ledge has no steps (BACKPROP hops it)
        m.tile('ground', x, 3, 'cave_ledge_s' if 1 < x < 18 else ('cave_ledge_s_end_w' if x == 1 else 'cave_ledge_s_end_e'))
    ladder(m, 9, 'vr_cave_2', 'south', spawn='north')
    m.obj('door', 9, 2, 1, 1, name='vc1_gate', id='vc1_gate', when='vg.solved', latch='s6a_vc1_open')
    gid = 'vg'
    m.obj('graph', 1, 4, id=gid, gradMode='walk', meter='14,15', onSolve='vc1.solved', solveFlag='s6a_vc1_solved',
          budget=1, onFail='vc1.failed')

    def node(id, x, y, op, **kw):
        m.tile('ground', x, y, 'cave_node_plate')
        return m.obj('gnode', x, y, name=id, id=id, op=op, graph=gid, **kw)

    def wire(a, b, x, y, points=None):
        return m.obj('wire', x, y, name='%s_%s' % (a, b), **{'from': a, 'to': b, 'points': points})
    node('va', 3, 5, 'input', value=2, label='a', step=1, min=-3, max=4)
    node('vb', 3, 9, 'input', value=1, label='b', step=1, min=-3, max=4)
    node('vc', 3, 13, 'input', value=0, label='c', step=1, min=-3, max=4)
    node('vma', 7, 4, 'mul', k=3)
    node('vna', 7, 6, 'neg')
    node('vs1', 10, 5, 'add')
    node('vmb', 7, 9, 'mul', k=-3)
    node('vmc', 7, 12, 'mul', k=3)
    node('vs2', 10, 13, 'add')
    node('vs', 13, 9, 'add')
    node('vd', 16, 12, 'const', value=3, label='d')
    node('vL', 16, 9, 'loss')
    wire('va', 'vma', 3, 5, points='3,4')
    wire('va', 'vna', 3, 5, points='3,6')
    wire('vma', 'vs1', 7, 4, points='10,4')
    wire('vna', 'vs1', 7, 6, points='10,6')
    wire('vb', 'vmb', 3, 9)
    wire('vmb', 'vs', 7, 9)
    wire('vs1', 'vs', 10, 5, points='13,5')
    wire('vc', 'vmc', 3, 13, points='3,12')
    wire('vc', 'vs2', 3, 13, points='3,14;10,14')
    wire('vmc', 'vs2', 7, 12, points='10,12')
    wire('vs2', 'vs', 10, 13, points='13,13')
    wire('vs', 'vL', 13, 9)
    wire('vd', 'vL', 16, 12)
    m.obj('reset', 17, 15, id='vc1_reset')
    m.sign(18, 15, script='vc1.reset_sign', anySide=True)
    m.tile('detail', 18, 15, 'cave_rock')
    m.sign(1, 15, script='vc1.plaque', anySide=True)
    m.tile('detail', 1, 15, 'cave_rock')
    mat(m, 10, 'vr_trail_1', 'cave_door')
    m.npc('vc1_corwin', 15, 16, 'veteran_m', facing='left', trainer='vr_vet_corwin', sight=4, script='vr.trainer')
    m.item(18, 4, 'big_patch', 'item_vc1_corner_patch', hidden=True)
    return m


# vr_cave_2 (SAMPLE): three chambers, a fork plate in each; the tunnels behind gates (opened only as the wind
# carries you through; physically present so the map reads as a cave of branching tunnels)
FORKS = {1: (11, 18), 2: (11, 11), 3: (11, 4)}


def vr_cave_2():
    rows = [
        '##########...##########',   # y2  north: the exit ladder at x 11
        '###.....##...##.....###',   # y3
        '###.......n.......#####',   # y4  fork 3
        '###.#####.#.#####.#####',   # y5  three tunnels (gated)
        '###.#####.#.#####.#####',   # y6
        '####......#......######',   # y7
        '#####...#####...#######',   # y8
        '######.........########',   # y9
        '###.......n.......#####',   # y10 ... fork 2 at y 11
        '###.#####.#.#####.#####',   # y11
        '###.#####.#.#####.#####',   # y12
        '#####...#####...#######',   # y13
        '######.........########',   # y14
        '###...............#####',   # y15
        '###.#####.#.#####.#####',   # y16
        '###.#####.#.#####.#####',   # y17
        '###.......n.......#####',   # y18 fork 1
        '###...............#####',   # y19
        '####.............######',   # y20
        '#####.....#.....#######',   # y21
        '##########.############',   # y22
    ]
    # widen to 24 x 25 (inner 22 wide): pad each row to 22
    rows = [(r + '#' * 22)[:22] for r in rows]
    m = cave('vr_cave_2', 24, 25, 'VICTORY ROAD: THE ECHO FORKS', rows, seed=624)
    # the plates sit one row below the "n" marks: re-place them exactly
    for (k, (x, y)) in FORKS.items():
        m.tile('ground', x, y, 'cave_node_plate')
        m.trigger(x, y, 1, 1, 'vc2.fork', name='vc2_fork_%d' % k)
    ladder(m, 11, 'vr_cave_3', 'south', spawn='north')
    mat(m, 11, 'vr_cave_1', 'north')
    # the dial beside each fork (A: read it; the choice is made on the plate)
    for k, (x, y) in FORKS.items():
        m.tile('detail', x + 2, y, 'crystal_blue')
        m.sign(x + 2, y, script='vc2.dial', anySide=True, name='vc2_dial_%d' % k)
        m.tile('detail', x - 2, y, 'cave_rock')
        m.sign(x - 2, y, script='vc2.counts', anySide=True, name='vc2_counts_%d' % k)
    # gates across each fork's three tunnel mouths (never open by walking: the wind carries you)
    for k, (x, y) in FORKS.items():
        for dx in (-7, 0, 7):
            m.obj('door', x + dx - (1 if dx == -7 else 0) + (0 if dx != 7 else 0), y - 2, 1, 1, name='vc2_g%d_%d' % (k, dx + 7),
                  id='vc2_g%d_%d' % (k, dx + 7), when='var:vc2_never')
    m.spawn('fork1', 11, 19, facing='up')
    m.spawn('fork2', 11, 12, facing='up')
    m.spawn('fork3', 11, 5, facing='up')
    m.spawn('pocket1', 4, 15, facing='down')
    m.spawn('pocket2', 4, 8, facing='down')
    m.spawn('pocket3', 4, 3, facing='down')
    m.npc('vc2_lin', 7, 10, 'astronomer', facing='right', trainer='vr_astro_lin', sight=3, script='vr.trainer')
    m.npc('vc2_mae', 15, 3, 'ace_f', facing='left', trainer='vr_hopeful_mae', sight=3, script='vr.trainer')
    m.item(17, 15, 'big_patch', 'item_vc2_pocket_patch', hidden=True)
    m.item(4, 3, 'great_orb', 'item_vc2_top_orb')
    return m


def vr_cave_3():
    """THE SORTING HALL (22 x 17): two plates (west: things that live up here; east: things you carry). Six heavy
    word blocks. EMBED slides a block along its row or column until it touches the NEAREST block of its kind in
    line (a different kind in between stops the look). One order works without endless pushing: YAK up to OWL;
    MAP down to PEG; OWL west to FOX; push YAK up one, then west; PEG east to AXE; push MAP down one, then east."""
    rows = [
        '#..................#',
        '#..................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '##.................#',
        '##.................#',
        '###......##.....####',
    ]
    m = cave('vr_cave_3', 22, 17, 'VICTORY ROAD: THE SORTING HALL', rows, seed=625)
    for (x, y) in EMBED_W + EMBED_E:
        m.tile('ground', x, y, 'cave_node_plate')
        m.obj('switch', x, y, name='ve_%d_%d' % (x, y), id='ve_%d_%d' % (x, y), mode='weight')
    for (bid, kind, glyph, x, y) in EMBED_BLOCKS:
        m.obj('block', x, y, name='ve_' + bid, id='ve_' + bid, kind=kind, heavy=True, glyph=glyph)
    m.obj('door', 11, 2, 1, 1, name='vc3_gate', id='vc3_gate', when='var:vc3_sorted', latch='s6a_vc3_open')
    ladder(m, 11, 'vr_river', 'south', spawn='north')
    m.obj('reset', 20, 14, id='vc3_reset')
    m.tile('detail', 20, 13, 'cave_rock')
    m.sign(20, 13, script='vc3.reset_sign', anySide=True)
    m.tile('detail', 1, 4, 'cave_rock')
    m.sign(1, 4, script='vc3.plaque_w', anySide=True)
    m.tile('detail', 20, 9, 'cave_rock')
    m.sign(20, 9, script='vc3.plaque_e', anySide=True)
    mat(m, 13, 'vr_cave_2', 'north')
    m.npc('vc3_sabine', 18, 15, 'veteran_f', facing='left', trainer='vr_vet_sabine', sight=4, script='vr.trainer')
    m.npc('vc3_rhea', 7, 3, 'climber', facing='right', trainer='vr_climber_rhea', sight=3, script='vr.trainer')
    m.item(19, 3, 'max_patch', 'item_vc3_corner_patch', hidden=True)
    return m


# vr_river (NORMALIZE): rapids (x0, y0, x1, y1, dir) and the four stations on the dock
RAPIDS = {1: (4, 9, 6, 11, 'down'), 2: (19, 9, 21, 11, 'down'), 3: (8, 4, 10, 5, 'left'), 4: (15, 4, 17, 5, 'right')}
STATIONS = {1: (8, 17), 2: (10, 17), 3: (14, 17), 4: (16, 17)}


def vr_river():
    rows = [
        '#########....##########',   # y2  the exit landing x 10..13
        '##~~~~~~~~~##~~~~~~~~##',   # y3  north pools: NW x 3..10, NE x 13..20 (split by rock x 11..12)
        '##~~~~~~~~~##~~~~~~~~##',   # y4
        '##~~~~~~~~~##~~~~~~~~##',   # y5
        '##~~~~##########~~~~~##',   # y6
        '##~~~~##########~~~~~##',   # y7
        '##~~~~##########~~~~~##',   # y8
        '##~~~~##########~~~~~##',   # y9
        '##~~~~##########~~~~~##',   # y10
        '##~~~~##########~~~~~##',   # y11
        '##~~~~##########~~~~~##',   # y12
        '##~~~~~~~~~~~~~~~~~~~##',   # y13 the dock pool
        '##~~~~~~~~~R~~~~~~~~~##',   # y14 rough water: launch the raft here
        '#.....................#',   # y15 the dock
        '#.....................#',   # y16
        '#.....................#',   # y17 stations
        '#..........""".........',   # y18
    ]
    rows = [(r + '#' * 23)[:23] for r in rows]
    m = cave('vr_river', 25, 21, 'VICTORY ROAD: THE UNDERGROUND RIVER', rows, seed=626)
    # the exit landing between the north pools: land at x 11..12, y 2..3 (rock cut back)
    for (x, y) in rect(10, 2, 13, 2):
        m.tile('ground', x, y, 'floor_cave')
    for (x, y) in rect(11, 3, 12, 4):
        m.tile('ground', x, y, 'floor_cave')
    blob(m, rect(3, 3, 10, 5) | rect(13, 3, 21, 5) | rect(3, 6, 6, 12) | rect(17, 6, 21, 12) | rect(3, 13, 21, 14),
         'cave_water', ts='interior')
    m.tile('ground', 12, 14, 'cave_rough_water')
    z = m.zone(2, 3, 21, 12, 'VICTORY ROAD')
    z['props'].update({'raft': True, 'waterEncounters': 'vr_water', 'music': 'victory_road'})
    for k, (x0, y0, x1, y1, d) in RAPIDS.items():
        m.obj('floor', x0, y0, x1 - x0 + 1, y1 - y0 + 1, name='vr_rapid_%d' % k, kind='conveyor', dir=d, when='!var:calm%d' % k, draw=False)
        for (x, y) in rect(x0, y0, x1, y1):
            m.tile('ground', x, y, 'cave_rough_water')
    for k, (x, y) in STATIONS.items():
        m.tile('detail', x, y, 'crystal_gold')
        m.sign(x, y, script='vr4.station', anySide=True, name='vr4_station_%d' % k)
    m.obj('door', 11, 2, 2, 1, name='vr4_landing', id='vr4_landing', when='var:vr4_never')  # (never: the ladder's at x 11)
    m.objects.pop()                               # (no gate on the landing)
    ladder(m, 11, 'vr_trail_2', 'from_river', spawn='north')
    m.tile('detail', 6, 16, 'cave_rock')
    m.sign(6, 16, script='vr4.gauge_board', anySide=True)
    mat(m, 12, 'vr_cave_3', 'north')
    m.zone(1, 15, 22, 4, 'VICTORY ROAD', music='victory_road', encounters='vr_cave')
    m.npc('vr4_arvid', 19, 16, 'astronomer', facing='left', trainer='vr_astro_arvid', sight=3, script='vr.trainer')
    m.npc('vr4_kit', 3, 16, 'trainer_f', facing='right', trainer='vr_hopeful_kit', sight=2, script='vr.trainer')
    m.npc('vr4_keeper', 12, 16, 'engineer', script='vr4.keeper', facing='up')
    m.item(13, 3, 'max_patch', 'item_vr4_landing_patch', hidden=True)
    return m


def vr_trail_2():
    W, H = 40, 40
    m = ext('vr_trail_2', W, H, 'VICTORY ROAD', 'victory_road',
            {'onEnterEarly': 'vr.early', 'onEnter': 'vr.enter', 'travelArrival': 'far_rim'})
    G = Grid(W, H, 'C')
    G.fill(3, 17, 36, 34, 'R')                   # the shelf below the chasm
    G.fill(3, 3, 36, 7, 'R')                     # the far rim
    G.fill(CHASM[0], CHASM[1], CHASM[2], CHASM[3], 'X')
    G.fill(3, 16, 36, 16, 'R')
    for (k, (x0, y0, x1, y1, _)) in ISLANDS.items():
        G.fill(x0, y0, x1, y1, 'R')
    G.fill(4, 33, 8, 35, '=')                    # from the river's ladder (a cave mouth at x 5)
    G.fill(5, 29, 6, 33, '=')
    G.fill(5, 29, 26, 30, '=')
    G.fill(25, 18, 26, 30, '=')
    G.fill(8, 17, 26, 18, '=')
    G.fill(10, 20, 20, 26, '"')
    G.fill(28, 20, 35, 26, '"')
    G.fill(30, 27, 35, 31, '*')
    G.fill(15, 3, 30, 4, '=')
    G.fill(36, 22, 39, 22, 'b')                  # the rope bridge east to the side cave (over a chasm notch)
    G.fill(37, 19, 39, 26, 'X')
    G.fill(37, 22, 39, 22, 'b')
    G.cells([(4, 20), (34, 17), (12, 33), (3, 6), (35, 5)], 'o')
    G.cells([(22, 33)], 'K')
    paint_ext(m, G)
    for k, (x0, y0, x1, y1, _) in ISLANDS.items():
        blob(m, rect(x0, y0, x1, y1), 'summit_path')
    st(m, 'cave_mouth', 4, 34)                   # door (5, 35): back down to the river
    st(m, 'chalet_b', 12, 27) if False else None
    st(m, 'cave_mouth_timber', 19, 1)            # door (20, 2) -> vr_dark
    st(m, 'chalet_a', 28, 28) if False else None
    m.zone(0, 0, W, H, 'VICTORY ROAD', music='victory_road')
    m.zone(10, 20, 26, 7, 'VICTORY ROAD', music='victory_road', encounters='vr_trail')
    m.door(5, 35, 'vr_river', 'north', 'from_river')
    m.door(20, 2, 'vr_dark', 'south', 'dark_door')
    m.spawn('far_rim', 20, 4, facing='down')
    # the Halfway Hut: a log cabin on the shelf
    st(m, 'chalet_b', 13, 26) if False else None
    m.stamp('chalet_b', 30, 25, tileset=S)       # door (32, 31)
    m.door(32, 31, 'vr_hut', 'entrance', 'hut_door')
    m.sign(33, 32, script='vr5.hut_sign', anySide=True)
    m.tile('detail', 33, 32, 'trail_marker', tileset=S)
    # THE LINKS
    m.obj('floor', CHASM[0], CHASM[1], CHASM[2] - CHASM[0] + 1, CHASM[3] - CHASM[1] + 1, name='vr5_chasm', kind='gap', draw=False)
    for (x, y) in ANCHORS:
        m.obj('anchor', x, y, name='vr5_anchor_%d_%d' % (x, y), id='vr5_anchor_%d_%d' % (x, y))
    for k, (x0, y0, x1, y1, slope) in ISLANDS.items():
        m.tile('detail', x1, y0, 'trail_marker', tileset=S) if False else None
    m.sign(11, 17, script='vr5.links_sign', anySide=True)
    m.tile('detail', 11, 17, 'trail_sign' if False else 'cairn', tileset=S)
    m.sign(28, 17, script='vr5.links_sign', anySide=True)
    m.tile('detail', 28, 17, 'cairn', tileset=S)
    m.spawn('near_rim', 8, 17, facing='up')
    m.trigger(15, 5, 12, 1, 'vr5.far_rim')
    # the side cave
    st(m, 'cave_mouth', 37, 17)                  # door (38, 18)
    m.door(38, 18, 'vr_side_b', 'south', 'side_door')
    m.npc('vr5_bram', 14, 22, 'veteran_m', facing='right', trainer='vr_vet_bram', sight=4, script='vr.trainer')
    m.npc('vr5_suki', 22, 29, 'ace_f', facing='left', trainer='vr_hopeful_suki', sight=4, script='vr.trainer')
    m.npc('vr5_juno', 20, 18, 'climber', facing='left', trainer='vr_climber_juno', sight=3, script='vr.trainer')
    m.item(35, 30, 'max_patch', 'item_vr5_snow_patch', hidden=True)
    m.item(3, 18, 'great_orb', 'item_vr5_shelf_orb')
    m.item(35, 3, 'big_patch', 'item_vr5_rim_patch', hidden=True)
    return m


def vr_hut():
    m = room('vr_hut', 14, 10, 'cabin', 'wood_a', 'victory_road', 'HALFWAY HUT', seed=627)
    m.props['onEnter'] = 'hut.enter'
    m.stamp('wood_stove', 1, 1)
    m.sign(1, 2, script='hut.stove', anySide=True)
    m.stamp('pc_storage', 11, 1)
    m.sign(11, 2, script='storage.open', anySide=True)
    m.stamp('window', 5, 0)
    m.stamp('bed', 12, 5)
    m.stamp('bed', 12, 7) if False else None
    m.stamp('table', 5, 4)
    signs(m, [(5, 4), (6, 4), (5, 5), (6, 5)], 'hut.table')
    m.npc('hut_keeper', 3, 3, 'hiker', script='hut.keeper', facing='down')
    m.spawn('counter', 3, 4, facing='up')
    m.npc('hut_climber', 8, 6, 'climber', script='hut.climber', facing='left')
    m.npc('hut_hopeful', 10, 3, 'trainer_m', script='hut.hopeful', facing='down')
    m.sign(8, 1, script='hut.map', anySide=True)
    m.stamp('poster', 8, 0)
    mat(m, 7, 'vr_trail_2', 'hut_door', spawn='entrance', color='mat_exit_green')
    return m


def vr_side_b():
    rows = [
        '#####...........#',
        '###.............#',
        '#.....""""""....#',
        '#....""""""""...#',
        '#..c..""""""....#',
        '#.........c.....#',
        '##..............#',
        '###.....#####...#',
        '####....#####...#',
    ]
    rows = [r[:16] for r in rows]
    m = cave('vr_side_b', 18, 13, 'VICTORY ROAD: THE OLD WORKINGS', rows, deep=True, seed=628)
    m.zone(1, 2, 16, 10, 'VICTORY ROAD', music='victory_road', encounters='vr_side_b')
    mat(m, 5, 'vr_trail_2', 'side_door')
    m.stamp('timber_frame', 9, 0)
    signs(m, [(9, 1), (10, 1)], 'vrsb.mark_i')
    m.npc('vrsb_odile', 10, 3, 'veteran_f', facing='down', trainer='vr_vet_odile', script='vrsb.odile')
    m.item(15, 3, 'checkpoint', 'item_vrsb_checkpoint', hidden=True)
    m.item(2, 9, 'max_patch', 'item_vrsb_patch')
    return m


def vr_dark():
    """THE BLIND GALLERY (26 x 20, dark): drop holes (to vr_under) along the way; three hidden things."""
    rows = [
        '##########....##########',   # y2  the exit ladder at x 12
        '###..h.........h....o.##',   # y3
        '##...h..hhh.....h......#',   # y4
        '#....h....h..hh.hhh....#',   # y5
        '#..hhh..o.h..h.........#',   # y6
        '#.......h.h..h..hhhhh..#',   # y7
        '#.hhhh..h....h......h..#',   # y8
        '#....h..hhhhhh..hh..h..#',   # y9
        '#.o..h..........h...h..#',   # y10
        '#....hhhhh..hhhhh...h..#',   # y11
        '#...........h......hh..#',   # y12
        '###hhhh..o..h..hh.....##',   # y13
        '#......h....h...h.h...##',   # y14
        '#..o...h..hhh...h.h..###',   # y15
        '#......h........h....###',   # y16
        '#####.....##########.###',   # y17
    ]
    rows = [(r + '#' * 24)[:24] for r in rows]
    m = cave('vr_dark', 26, 20, 'VICTORY ROAD: THE BLIND GALLERY', rows, deep=True, seed=629)
    m.props['dark'] = True
    m.props['lightRadius'] = 1
    for (x, y) in m.grid.get('h', set()):
        m.warp(x, y, 'vr_under', 'fall', facing='down', name='vd_hole_%d_%d' % (x, y))
    ladder(m, 12, 'vr_clue', 'south', spawn='north')
    mat(m, 7, 'vr_trail_2', 'dark_door')
    m.zone(1, 2, 24, 16, 'VICTORY ROAD', music='victory_road')
    m.npc('vd_emil', 3, 12, 'astronomer', facing='right', trainer='vr_astro_emil', sight=3, script='vr.trainer')
    m.npc('vd_greta', 21, 4, 'veteran_f', facing='down', trainer='vr_vet_greta', sight=3, script='vr.trainer')
    m.item(22, 10, 'max_patch', 'item_vd_far_patch', hidden=True)
    m.item(2, 3, 'rate_reset', 'item_vd_corner_reset', hidden=True)
    m.item(15, 15, 'eval_report', 'item_vd_report', hidden=True)
    m.item(9, 14, 'big_patch', 'item_vd_mid_patch', hidden=True)
    return m


def vr_under():
    rows = [
        '#######.....#######',
        '###.............###',
        '#....."""""".....##',
        '#....""""""""....##',
        '#..c..""""""..o..##',
        '#........#.......##',
        '##.......#........#',
        '####...#####......#',
        '####...#####...####',
    ]
    rows = [(r + '#' * 18)[:18] for r in rows]
    m = cave('vr_under', 20, 13, 'VICTORY ROAD: THE LOWER GALLERY', rows, deep=True, seed=630)
    m.zone(1, 2, 18, 10, 'VICTORY ROAD', music='victory_road', encounters='vr_deep')
    m.spawn('fall', 9, 9, facing='down')
    ladder(m, 9, 'vr_dark', 'south', spawn='from_dark')
    m.objects.pop()                               # (no arrival spawn from above: you fall in)
    mat(m, 5, 'vr_dark', 'south', spawn='mat')
    m.item(16, 7, 'big_patch', 'item_vu_patch')
    m.npc('vu_climber', 14, 9, 'climber', script='vu.climber', facing='left')
    return m


# vr_clue (ATTEND): six plaques round the room, each with a statue holding a token; the door statue accepts N
CLUE_PLAQUES = (('S', 3, 5), ('U', 3, 8), ('N', 16, 8), ('M', 16, 5), ('V', 6, 11), ('L', 13, 11))


def vr_clue():
    rows = [
        '##................##',
        '#..................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '...................#',
        '##..............####',
    ]
    rows = [r[1:-1] for r in rows]
    m = cave('vr_clue', 20, 14, 'VICTORY ROAD: THE QUERY DOOR', rows, seed=631)
    ladder(m, 9, 'vr_scree', 'south', spawn='north')
    m.obj('statue', 10, 3, name='vq_door', id='vq_door', accepts='N', label='QUERY')
    m.obj('door', 9, 2, 1, 1, name='vq_gate', id='vq_gate', when='vq_door', latch='s6a_clue_open')
    m.sign(11, 3, script='vq.query', anySide=True)
    m.tile('detail', 11, 3, 'crystal_gold')
    for (tok, x, y) in CLUE_PLAQUES:
        m.obj('statue', x, y, name='vq_' + tok, id='vq_' + tok, holds=tok, label='KEY')
        m.tile('detail', x, y - 1, 'cave_rock')
        m.sign(x, y - 1, script='vq.plaque', anySide=True, name='vq_plaque_' + tok)
    mat(m, 9, 'vr_dark', 'north')
    m.npc('vq_kai', 6, 7, 'overfit_m', facing='right', trainer='vr_kai', script='vq.kai')
    m.item(17, 3, 'big_patch', 'item_vq_patch', hidden=True)
    return m


def vr_scree():
    """THE BLACK LAKE (24 x 20): islands in an underground lake. Boulder pairs fuse into a bridge over the water
    beside them (MERGE; the bridge runs the way you face). The lake takes THREE joins: a fourth and the scree
    settles (everything resets). Two ways across use three: pa (south shore -> west isle), pc (west isle -> middle
    isle), pe (middle isle -> the north shore); or pb, pd, pe. pf only reaches the look-out islet."""
    rows = [
        '##########...#########',   # y2  the north shore x 11..13 (the ladder at x 11)
        '##########...#########',   # y3
        '#~~~~~~~~~~~~~~~~~~~~#',   # y4
        '#~~~~~~~~~~~~~~~~~~~~#',   # y5
        '#~~~~~~~~~~~~~~~...~~#',   # y6  look-out islet x 16..18 (rows 6..7)
        '#~~~~~~~~~..~~~~...~~#',   # y7  middle isle x 10..13 (rows 7..10)
        '#~~~~...~~..~~~~~..~~#',   # y8
        '#~~~~...~~....~~...~~#',   # y9  west isle x 5..7 (rows 8..10); east isle x 16..18 (rows 8..10)
        '#~~~~...~~....~~...~~#',   # y10
        '#~~~~~~~~~~~~~~~~~~~~#',   # y11
        '#~~~~~~~~~~~~~~~~~~~~#',   # y12
        '#~~~~~~~~~~~~~~~~~~~~#',   # y13
        '#~~~~~~~~~~~~~~~~~~~~#',   # y14
        '#....................#',   # y15 the south shore
        '#....................#',   # y16
        '##..................##',   # y17
    ]
    rows = [(r + '#' * 22)[:22] for r in rows]
    m = cave('vr_scree', 24, 20, 'VICTORY ROAD: THE BLACK LAKE', rows, seed=632)
    sprite = {'pa': 'grey', 'pb': 'grey', 'pc': 'ore', 'pd': 'ore', 'pe': 'crystal', 'pf': 'crystal'}
    for pid, cells in SCREE_PAIRS.items():
        for i, (x, y) in enumerate(cells):
            m.obj('boulder', x, y, name='vs_%s_%d' % (pid, i), id='vs_%s_%d' % (pid, i), kind='stone_' + pid,
                  sprite='fx/cave_boulder_' + sprite[pid])
    m.obj('counter', 1, 15, area='map', name='vs_merges', id='vs_merges', label='JOINS', start=0, max=3, style='budget')
    m.obj('reset', 20, 16, id='vs_reset')
    m.tile('detail', 21, 16, 'cave_rock')
    m.sign(21, 16, script='vs.reset_sign', anySide=True)
    m.tile('detail', 2, 16, 'cave_rock')
    m.sign(2, 16, script='vs.plaque', anySide=True)
    ladder(m, 12, 'vr_summit', 'from_cave', spawn='north')
    mat(m, 12, 'vr_clue', 'north')
    m.spawn('shore', 12, 16, facing='up')
    m.npc('vs_ossian', 16, 16, 'veteran_m', facing='left', trainer='vr_vet_ossian', sight=4, script='vr.trainer')
    m.npc('vs_tam', 4, 17, 'trainer_m', facing='right', trainer='vr_hopeful_tam', sight=3, script='vr.trainer')
    m.item(17, 6, 'max_patch', 'item_vs_islet_patch')
    m.item(13, 2, 'great_orb', 'item_vs_shore_orb', hidden=True)
    return m


def vr_summit():
    W, H = 34, 30
    m = ext('vr_summit', W, H, 'THE FRONTIER LEAGUE', 'summit_town', {'onEnterEarly': 'vs6.early', 'onEnter': 'vs6.enter'})
    G = Grid(W, H, 'R')
    G.fill(0, 0, 2, H - 1, 'Q')
    G.fill(W - 3, 0, W - 1, H - 1, 'Q')
    G.fill(0, 0, W - 1, 1, 'Q')
    G.fill(0, H - 3, W - 1, H - 1, 'Q')
    G.fill(3, 2, W - 4, 3, '*')
    G.fill(14, 10, 18, 11, '_')                  # the forecourt
    G.fill(15, 12, 17, 24, '=')                  # the processional way
    G.fill(6, 23, 17, 24, '=')
    G.fill(3, 22, 7, 26, 'C')                    # the knoll the cave comes out of
    G.cells([(10, 17), (24, 20), (26, 14)], 'o')
    G.cells([(28, 24), (5, 15)], 'K')
    paint_ext(m, G)
    st(m, 'league_hall', 9, 4)                   # door (16, 9)
    st(m, 'cave_mouth', 4, 25)                   # door (5, 26)
    st(m, 'lamp_summit', 14, 12)
    st(m, 'lamp_summit', 18, 12)
    st(m, 'lamp_summit', 14, 18)
    st(m, 'lamp_summit', 18, 18)
    st(m, 'bunting_pole', 12, 13)
    st(m, 'bunting_pole', 20, 13)
    st(m, 'radio_mast', 27, 9)
    st(m, 'viewer_scope', 23, 24)
    st(m, 'cairn_big', 9, 21)
    st(m, 'trail_sign', 13, 21)
    m.zone(0, 0, W, H, 'THE FRONTIER LEAGUE', music='summit_town')
    m.door(5, 26, 'vr_scree', 'north', 'from_cave')
    entry = LEAGUE_ENTRY
    if exists(entry[0]):
        m.warp(16, 9, entry[0], entry[1], facing='up')
    else:
        m.sign(16, 9, script='vs6.doors_shut', anySide=True)
    m.spawn('league_door', 16, 9, facing='down')
    m.trigger(15, 14, 3, 1, 'vs6.rival', unlessFlag='s6a_rival_done')
    m.npc('vs6_yilong', 16, 10, 'yilong', script='vs6.yilong', facing='down', hideIfFlag='s6a_rival_done')
    m.npc('vs6_attendant_f', 13, 10, 'attendant_f', script='vs6.attendant', facing='down')
    m.npc('vs6_attendant_m', 19, 10, 'attendant_m', script='vs6.attendant_m', facing='down')
    m.sign(13, 22, script='vs6.trail_sign', anySide=True)
    m.sign(23, 25, script='vs6.scope', anySide=True)
    m.sign(9, 22, script='vs6.cairn', anySide=True)
    m.item(29, 26, 'max_patch', 'item_vs6_ledge_patch', hidden=True)
    return m


def build_all():
    return [summit_valley(), summit_town(), summit_lodge(), summit_mart(), summit_observatory(), summit_chalet_a(),
            summit_chalet_b(), vr_gate(), vr_trail_1(), vr_side_a(), vr_cave_1(), vr_cave_2(), vr_cave_3(), vr_river(),
            vr_trail_2(), vr_hut(), vr_side_b(), vr_dark(), vr_under(), vr_clue(), vr_scree(), vr_summit()]
