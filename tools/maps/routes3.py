"""Stage 3 routes (CONTENT-S3C): the connective tissue of Act 1b.

    el_camino      Menlo Park -> Palo Alto (40 x 112). Seamless: NORTH edge = menlo_park's south edge
                   (offset 0; the avenue x 24..25 comes straight down), SOUTH edge = palo_alto's north
                   edge (offset 0; the path leaves at x 19..20).
    route_237      Palo Alto -> Mountain View (40 x 100): office park, the bayshore marsh, the salt ponds,
                   the shoreline. NORTH edge = palo_alto's south edge, SOUTH edge = mountain_view's north
                   edge (offset 0 both; the path crosses both edges at x 19..20).
    culvert_237    the flood-control culvert under the salt-pond levee (dark; light radius 1): three
                   valves in the dark, a lit grate with the rule, ELIZA in an old terminal (optional).
    bay_crossing   east of Mountain View (100 x 32): the shoreline park, the causeway, the mid-bridge rest
                   stop, the broken span (rough water: NORMALIZE), the SFO landside and the terminal doors.
                   WEST edge = mountain_view's east edge (offset 0; the path crosses at y 19..20).

Scripts: src/game/content/routes3.ts. SFO interiors: tools/maps/sfo.py.

EL CAMINO, top to bottom (the path is 2 wide and bends at every section):
  rows   0-15  the Menlo end: the avenue down to row 9, west to x 12; the bike lane (x 28..30, hedged both
               sides, rows 5..40) is a straight shortcut south, but the robotaxi waits in it at rows 20-21
               (ask it to pull over: it parks in the loading bay x 32..34, rows 32..35). Grass A.
  rows  16-41  the strip-mall forecourt (cafe, "Garage Ventures", the food truck): two founders whose
               sight lines cross the forecourt; a hidden Patch behind the dumpster crates.
  rows  42-60  the junction; OAK GROVE PARK (east pocket, pond, jogger, hidden berry in the reeds).
  rows  58-73  the SEED LIBRARY garden (west pocket behind a gate: the gardener lets in trainers who
               SAMPLE her seed bed; rare grass inside); grass B with a grad student hidden in it.
  rows  74-93  the terraced hill: the path loops east round it (Hiker Gus watches the loop); three
               down-ledges are the shortcut south, and BACKPROP hops them north on the way back. The
               west shelf of terrace 2 is reachable only by a Backprop hop from terrace 3.
  rows  94-111 the palm approach: the bus stop, the city-limits hedge (one gap), palms; two
               students whose sight lines cross the path (the middle row slips between them).
"""
import json
import os

from mapdsl import MAP_DIR, MapDef, h32
from interiors import room, signs

PA = 'palo_alto'
MV = 'mountain_view'


HERE = os.path.dirname(os.path.abspath(__file__))
_SRC = {PA: 'paloalto.py', MV: 'mountainview.py'}


def exists(mid):
    """A neighbour map exists (built already, or its builder is in tools/maps and builds this run)."""
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj')) or (mid in _SRC and os.path.exists(os.path.join(HERE, _SRC[mid])))


LEGEND = {
    'T': 'forest', '.': 'grass', ',': 'calm', '=': ('area', 'path'), '_': ('area', 'pavement'),
    's': ('area', 'sidewalk'), 'L': ('area', 'bike_lane'), '~': ('area', 'water'), ':': ('area', 'gravel'),
    'M': ('area', 'marsh'), 'B': ('area', 'bay'), 'K': ('area', 'tarmac'), 'p': ('area', 'salt_pond_pink'),
    'O': ('area', 'salt_pond_orange'), 'Q': ('area', 'plaza'),
    'h': ('fence', 'hedge'), 'w': ('fence', 'wood'), 'c': ('mark', 'calm'), '"': 'tall', 'm': ('mark', 'grass'),
    'v': 'ledge', 'b': ('tile', 'bush'), 'q': ('tile', 'bush_flower'), 'o': ('tile', 'rock'), 'u': ('tile', 'stump'),
    'r': ('tile', 'flower_red'), 'y': ('tile', 'flower_yellow'), 'e': ('tile', 'flower_white'), 'k': ('tile', 'flower_pink'),
    'x': ('tile', 'crate'), 'g': ('tile', 'goose'), 'd': ('tile', 'pigeon'), 'Z': ('multi', ('area', 'pavement'), ('tile', 'crosswalk', 'ground')),
    'W': ('mark', 'calm'), 'D': ('mark', 'calm'), 'R': ('mark', 'grass'), 'l': ('mark', 'calm'),
}


class Grid:
    def __init__(self, w, h, ch='T'):
        self.w, self.h = w, h
        self.g = [[ch] * w for _ in range(h)]

    def fill(self, x0, y0, x1, y1, ch):
        for y in range(max(0, y0), min(self.h - 1, y1) + 1):
            for x in range(max(0, x0), min(self.w - 1, x1) + 1):
                self.g[y][x] = ch

    def put(self, x, y, ch):
        self.g[y][x] = ch

    def puts(self, pts):
        for (x, y, ch) in pts:
            self.g[y][x] = ch

    def at(self, x, y):
        return self.g[y][x]

    def rows(self):
        return [''.join(r) for r in self.g]


def conn_fill(m, name, cells, layer='ground', tileset='exterior'):
    ts, first = m.ts(tileset)
    by = ts.cat['autotiles'][name]['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        conn = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                       if (x + dx, y + dy) in cells)
        m.set(layer, x, y, first + by[conn])


def deck(m, x0, y0, x1, y1, rails=True, side_rails=False):
    """Bridge deck (causeway) over water cells, ground layer; railings on `over`."""
    ts, first = m.ts('exterior')
    D = ts.cat['autotiles']['bridge_deck']
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if y0 == y1:
                k = 'row_w' if x == x0 else 'row_e' if x == x1 else 'row'
            elif x0 == x1:
                k = 'col_n' if y == y0 else 'col_s' if y == y1 else 'col'
            else:
                v = 'n' if y == y0 else 's' if y == y1 else ''
                hz = 'w' if x == x0 else 'e' if x == x1 else ''
                k = (v + hz) or 'c'
            m.set('ground', x, y, first + D[k])
    if rails:
        for x in range(x0, x1 + 1):
            m.set('over', x, y0, first + D['rail_n'])
            m.set('over', x, y1, first + D['rail_s'])
    if side_rails:
        for y in range(y0, y1 + 1):
            m.set('over', x0, y, first + D['rail_w'])
            m.set('over', x1, y, first + D['rail_e'])


def tall(m, cells, kind='tall_grass'):
    cells = set(cells)
    for (x, y) in cells:
        m.tile('ground', x, y, kind if (x, y - 1) in cells else kind + '_top')


def lane_glyphs(m, cells, vertical=True):
    """Bike-lane centre paint: a bicycle glyph every 6 tiles on the middle column/row."""
    ts, first = m.ts('exterior')
    B = ts.cat['autotiles']['bike_lane']
    for (x, y) in cells:
        if vertical and y % 6 == 2:
            m.set('ground', x, y, first + B['glyph_v'])
        elif vertical and y % 6 == 5:
            m.set('ground', x, y, first + B['arrow_s'])
        elif not vertical and x % 7 == 3:
            m.set('ground', x, y, first + B['glyph_h'])


def connections(**kw):
    return json.dumps({d: {'map': mp, 'offset': off} for d, (mp, off) in kw.items()}, separators=(',', ':'))


# ============================================================================ EL CAMINO
EC_W, EC_H = 40, 112
EC_TAXI = (29, 20)          # robotaxi_ns stamp (2x2, exterior2) in the bike lane (base row 21 solid); its cone at (28,21)
EC_TAXI_BAY = (32, 33)      # where it pulls over (loading bay)
EC_GARDEN_GATE = (14, 64)   # the Seed Library gate (2 tall: rows 64..65)


def el_camino_layout():
    G = Grid(EC_W, EC_H)
    G.fill(22, 0, 27, 3, ',')                       # the gap under Menlo Park's south road
    G.fill(4, 4, 35, EC_H - 6, '.')
    # ragged forest frame (whole trees: even x, odd rows)
    for (x0, y0, x1, y1) in ((4, 3, 7, 7), (32, 3, 35, 7), (4, 35, 5, 51), (34, 57, 35, 73), (4, 93, 7, 97),
                             (32, 93, 35, 97), (4, 73, 5, 93), (4, 15, 5, 35)):
        G.fill(x0, y0, x1, y1, 'T')
    G.fill(17, EC_H - 5, 22, EC_H - 1, ',')          # the gap into Palo Alto
    # ---------------------------------------------------------------- A: the Menlo end
    G.fill(15, 11, 22, 15, '"')                     # grass A
    G.fill(16, 16, 22, 16, '"')
    G.puts([(9, 10, 'y'), (10, 12, 'r'), (8, 14, 'q'), (21, 6, 'o'), (14, 5, 'k'), (26, 9, 'e')])
    # the bike lane: hedged both sides, a straight shortcut south
    G.fill(27, 7, 27, 40, 'h')
    G.fill(31, 5, 31, 40, 'h')
    G.fill(28, 5, 30, 40, 'L')
    G.fill(31, 32, 35, 32, 'h')                     # the loading bay (x 32..34, rows 33..35)
    G.fill(31, 36, 35, 36, 'h')
    G.fill(32, 33, 34, 35, '_')
    G.put(31, 33, 'L'); G.put(31, 34, 'L'); G.put(31, 35, 'L')
    G.fill(35, 32, 35, 36, 'T')
    # ---------------------------------------------------------------- B: the strip mall forecourt
    G.fill(6, 23, 25, 33, '_')
    G.fill(26, 23, 26, 33, 'h')
    G.fill(6, 34, 18, 34, 'h')
    G.puts([(6, 33, 'x'), (7, 33, 'x'), (6, 32, 'x'), (24, 33, 'q'), (25, 33, 'b')])
    # ---------------------------------------------------------------- the walking path
    path = [(24, 0, 25, 9), (12, 8, 25, 9), (12, 8, 13, 22), (21, 33, 22, 41), (19, 42, 30, 43)]
    for (x0, y0, x1, y1) in path:
        G.fill(x0, y0, x1, y1, 's')
    G.fill(28, 41, 30, 41, '.')                     # kerb gap between the lane and the junction
    # ---------------------------------------------------------------- C: Oak Grove Park (east pocket)
    G.fill(26, 45, 35, 45, 'h')
    G.fill(26, 57, 35, 57, 'h')
    G.fill(26, 45, 26, 57, 'h')
    G.put(26, 53, '.'); G.put(26, 54, '.')          # the park gate
    G.fill(29, 47, 33, 50, '~')
    G.puts([(28, 55, 'r'), (34, 47, 'y'), (27, 47, 'q'), (35, 52, 'b'), (30, 55, 'e'), (33, 53, 'k')])
    # ---------------------------------------------------------------- D: the junction south, the seed library
    for (x0, y0, x1, y1) in ((19, 45, 20, 52), (19, 51, 25, 52), (24, 51, 25, 60), (18, 59, 25, 60), (18, 59, 19, 73)):
        G.fill(x0, y0, x1, y1, '=')
    G.fill(4, 57, 14, 57, 'h')                      # the garden hedge
    G.fill(4, 73, 14, 73, 'h')
    G.fill(14, 57, 14, 73, 'h')
    G.put(EC_GARDEN_GATE[0], EC_GARDEN_GATE[1], 'W'); G.put(EC_GARDEN_GATE[0], EC_GARDEN_GATE[1] + 1, 'W')
    G.fill(4, 57, 5, 73, 'T')
    G.fill(7, 59, 12, 63, '"')                      # the rare patch inside
    G.fill(6, 66, 9, 71, ',')
    G.puts([(11, 66, 'r'), (12, 66, 'y'), (11, 68, 'k'), (12, 68, 'e'), (11, 70, 'r'), (12, 70, 'y')])
    G.fill(15, 61, 17, 70, '"')                     # the seed bed (in front of the gate)
    G.fill(22, 62, 31, 70, '"')                     # grass B
    G.fill(23, 62, 23, 64, '.')
    G.puts([(32, 61, 'o'), (21, 72, 'u'), (33, 66, 'b')])
    # ---------------------------------------------------------------- E: the terraced hill and the loop
    for (x0, y0, x1, y1) in ((16, 74, 31, 75), (30, 74, 31, 93), (19, 92, 31, 93)):
        G.fill(x0, y0, x1, y1, '=')
    G.fill(6, 76, 27, 91, '.')
    G.fill(28, 76, 29, 91, 'b')                     # bushes: terraces and loop never touch
    G.fill(6, 76, 6, 91, 'b')
    G.fill(7, 40, 13, 43, '"')                      # grass C (west lawn)
    G.fill(7, 80, 9, 80, 'b')                       # the shelf has no ledge above it
    G.fill(10, 80, 27, 80, 'v')
    G.fill(10, 81, 10, 84, 'b')                     # the shelf's east wall
    G.fill(7, 85, 27, 85, 'v')
    G.fill(7, 89, 27, 89, 'v')
    G.fill(13, 81, 22, 84, '"')                     # grass on terrace 2
    G.puts([(12, 77, 'r'), (20, 78, 'y'), (25, 87, 'k'), (16, 90, 'e'), (8, 87, 'o'), (24, 82, 'q')])
    G.fill(32, 76, 35, 92, '.')
    G.puts([(34, 78, 'q'), (33, 92, 'y')])
    # ---------------------------------------------------------------- F: the palm approach (the creek, El Palo
    # Alto and the garage are Palo Alto's, just over the edge: paloalto.py)
    G.fill(6, 101, 35, 101, 'h')                    # the city-limits hedge, one gap
    G.fill(17, 101, 22, 101, '.')
    G.fill(19, 94, 20, EC_H - 1, '=')
    G.puts([(13, 104, 'r'), (26, 104, 'y'), (12, 108, 'k'), (27, 107, 'e'), (25, 95, 'q'), (10, 103, 'b')])
    return G.rows()


def el_camino():
    props = {'name': 'EL CAMINO REAL', 'music': 'el_camino', 'onEnter': 'ec.enter', 'onEnterEarly': 'ec.enter_early'}
    conns = {'north': ('menlo_park', 0)}
    conns['south'] = (PA, 0) if exists(PA) else ('route_237', 0)   # (until Palo Alto lands: straight on to Route 237)
    props['connections'] = connections(**conns)
    m = MapDef('el_camino', EC_W, EC_H, tilesets=['exterior', 'exterior2'], props=props)
    rows = el_camino_layout()
    m.paint(rows, LEGEND, scatter=30)
    lane = [(x, y) for y in range(5, 41) for x in (29,)]
    lane_glyphs(m, lane)
    S = m.stamp
    # A
    S('streetlight_modern', 23, 2)
    S('oak_tree', 8, 9)
    S('oak_tree', 15, 4)
    S('kiosk_poster', 22, 6)                       # PROXY v14
    m.tile('detail', 26, 7, 'sign_wood')           # the mission bell
    S('robotaxi_ns', *EC_TAXI, tileset='exterior2')   # facing down the lane (FIX-STORY3)
    m.tile('detail', EC_TAXI[0] - 1, EC_TAXI[1] + 1, 'bollard')   # the cone it put out, for safety
    m.block(EC_TAXI[0] - 1, EC_TAXI[1] + 1)
    # B
    S('cafe', 6, 16)                               # door (8,22)
    S('office_low_b', 15, 18)                      # "Pivot Partners" coworking: doors (18,22),(19,22)
    S('food_truck', 19, 27)
    S('bench', 9, 30)
    S('bike_rack', 15, 31)
    S('streetlight_modern', 11, 23)
    S('streetlight_modern', 24, 23)
    S('billboard', 22, 34)
    m.tile('detail', 23, 36, 'sign_wood')
    S('eucalyptus', 7, 37)
    S('eucalyptus', 12, 38)
    S('tree', 16, 36)
    # C: the park
    S('oak_tree', 31, 52)
    S('bench', 28, 56)
    m.tile('detail', 30, 47, 'lilypad')
    m.tile('detail', 32, 50, 'lilypad')
    m.tile('detail', 33, 51, 'reeds')
    m.tile('detail', 28, 51, 'reeds')
    S('lamp', 27, 48)
    # D
    S('oak_tree', 8, 46)
    S('tree', 15, 44)
    m.tile('detail', 16, 58, 'sign_wood')          # SEED LIBRARY
    m.tile('detail', 6, 59, 'planter')
    m.tile('detail', 6, 61, 'planter')
    S('eucalyptus', 32, 62)
    # E
    m.tile('detail', 15, 76, 'sign_wood')          # TERRACES
    S('oak_tree', 33, 86)
    # F
    S('station_shelter', 8, 96)                    # the bus stop (rows 97-98 solid)
    S('kiosk_poster', 13, 97)                      # PROXY v16
    for (x, y) in ((15, 94), (23, 94), (15, 102), (23, 102)):
        S('palm_tree', x, y)
    m.tile('detail', 21, 98, 'sign_wood')          # PALO ALTO ▼
    m.warnings += []
    el_camino_objects(m)
    return m


def el_camino_objects(m):
    W, H = EC_W, EC_H
    m.zone(0, 0, W, 17, 'EL CAMINO REAL', music='el_camino', encounters='el_camino')
    m.zone(0, 17, W, 25, 'EL CAMINO REAL', music='el_camino')
    m.zone(26, 44, 10, 14, 'OAK GROVE PARK', music='el_camino', encounters='el_camino')
    m.zone(0, 44, 26, 30, 'EL CAMINO REAL', music='el_camino', encounters='el_camino_oaks')
    m.zone(5, 58, 9, 15, 'SEED LIBRARY', music='el_camino', encounters='el_camino_garden')
    m.zone(0, 74, W, 20, 'EL CAMINO REAL', music='el_camino', encounters='el_camino_oaks')
    m.zone(0, 94, W, H - 94, 'EL CAMINO REAL', music='el_camino')
    m.spawn('north', 24, 1, facing='down')
    m.spawn('south', 19, H - 2, facing='up')
    m.spawn('park', 27, 53, facing='right')
    # ---------------------------------------------------------------- A
    m.sign(26, 7, script='ec.bell', anySide=True)
    m.sign(22, 7, script='ec.poster', anySide=True)
    m.npc('ec_rae', 29, 12, 'trainer_f', script='ec.rae', facing='down', sight=6, trainer='ec_cyclist')
    for i in range(3):
        m.sign(EC_TAXI[0] - 1 + i, EC_TAXI[1] + 1, script='ec.taxi', anySide=True)
        m.block(EC_TAXI_BAY[0] + i, EC_TAXI_BAY[1] + 1)     # the bay's parking row (bollards until it pulls in)
        m.tile('detail', EC_TAXI_BAY[0] + i, EC_TAXI_BAY[1] + 1, 'bollard')
        m.sign(EC_TAXI_BAY[0] + i, EC_TAXI_BAY[1] + 1, script='ec.taxi', anySide=True)
    m.item(20, 11, 'big_patch', 'item_ec_grass_patch', hidden=True)
    m.item(9, 6, 'cache_berry', 'item_ec_oak_berry')
    m.npc('ec_walker', 18, 6, 'elder', script='ec.walker', facing='left', movement='look')
    # ---------------------------------------------------------------- B
    m.block(8, 22)
    m.sign(8, 22, script='ec.cafe')
    for x in (18, 19):
        m.block(x, 22)
        m.sign(x, 22, script='ec.garage')
    for (x, y) in ((19, 29), (20, 29), (21, 29), (22, 29)):
        m.sign(x, y, script='ec.food_truck', anySide=True)
    m.sign(22, 35, script='ec.billboard', anySide=True)
    m.sign(23, 35, script='ec.billboard', anySide=True)
    m.sign(24, 35, script='ec.billboard', anySide=True)
    m.sign(23, 36, script='ec.route_sign', anySide=True)
    m.sign(9, 30, script='ec.bench', anySide=True)
    m.sign(10, 30, script='ec.bench', anySide=True)
    m.npc('ec_kit', 8, 27, 'founder', script='ec.kit', facing='right', sight=5, trainer='ec_founder')
    m.npc('ec_bo', 25, 29, 'vc', script='ec.bo', facing='left', sight=6, trainer='ec_investor')
    m.npc('ec_rider', 23, 31, 'commuter_f', script='ec.rider', facing='up', movement='look')
    for (x, y) in ((7, 33), (6, 32)):
        m.sign(x, y, script='ec.crates', anySide=True)
    m.item(7, 32, 'patch', 'item_ec_dumpster_patch', hidden=True)
    m.item(34, 35, 'great_orb', 'item_ec_bay_orb')
    # ---------------------------------------------------------------- C: Oak Grove Park
    m.npc('ec_dan', 29, 53, 'techie', script='ec.dan', facing='left', sight=3, trainer='ec_jogger')
    m.npc('ec_duck', 34, 50, 'kid_scientist', script='ec.duck_kid', facing='left', movement='look')
    m.sign(33, 51, script='ec.reeds', anySide=True)
    m.sign(28, 51, script='ec.reeds', anySide=True)
    m.item(34, 46, 'retry_berry', 'item_ec_park_berry')
    m.item(28, 50, 'debug_berry', 'item_ec_reeds_berry', hidden=True)
    m.sign(28, 56, script='ec.park_bench', anySide=True)
    m.sign(29, 56, script='ec.park_bench', anySide=True)
    # ---------------------------------------------------------------- D: the seed library + grass B
    m.sign(16, 58, script='ec.garden_sign', anySide=True)
    m.obj('door', EC_GARDEN_GATE[0], EC_GARDEN_GATE[1], 1, 2, name='garden_gate', id='garden_gate',
          when='flag:ec_garden_open', latch='ec_garden_open')
    m.npc('ec_gardener', 15, 63, 'woman', script='ec.gardener', facing='down', movement='look')
    m.npc('ec_ama', 27, 66, 'scholar', script='ec.ama', facing='left', sight=3, trainer='ec_scholar')
    m.item(6, 71, 'great_orb', 'item_ec_garden_orb', count=2)
    m.item(9, 66, 'context_berry', 'item_ec_garden_hidden', hidden=True)
    m.npc('ec_librarian', 10, 69, 'elder_b', script='ec.seed_librarian', facing='left', movement='look')
    for (x, y) in ((6, 59), (6, 61)):
        m.sign(x, y, script='ec.seed_drawers', anySide=True)
    # ---------------------------------------------------------------- E: terraces
    m.sign(15, 76, script='ec.terrace_sign', anySide=True)
    m.npc('ec_gus', 32, 84, 'hiker', script='ec.gus', facing='left', sight=2, trainer='ec_hiker')
    m.item(8, 83, 'big_patch', 'item_ec_shelf_patch')
    m.item(7, 82, 'great_orb', 'item_ec_shelf_hidden', hidden=True)
    m.item(26, 78, 'patch', 'item_ec_terrace_patch')
    m.item(34, 91, 'cache_berry', 'item_ec_loop_berry')
    # ---------------------------------------------------------------- F: the palm approach
    for x in (9, 10):
        m.sign(x, 98, script='ec.bus_stop', anySide=True)
    m.sign(13, 98, script='ec.poster_pa', anySide=True)
    m.item(11, 99, 'max_patch', 'item_ec_bus_stop', hidden=True)
    m.sign(21, 98, script='ec.pa_sign', anySide=True)
    # two students whose sight lines cross the path: column 19 is Noor's (row 106), column 20 is Raj's
    # (row 104); switching columns on row 105 slips between them
    m.npc('ec_noor', 14, 106, 'ace_f', script='ec.noor', facing='right', sight=5, trainer='ec_student_a')
    m.npc('ec_raj', 25, 104, 'ace_m', script='ec.raj', facing='left', sight=5, trainer='ec_student_b')
    m.npc('ec_busrider', 7, 99, 'man', script='ec.bus_rider', facing='right', movement='look')
    m.item(30, 103, 'retry_berry', 'item_ec_limits_berry')


# ============================================================================ ROUTE 237
R_W, R_H = 40, 100
R_CRATES = [(23, 33), (24, 33)]      # Team Overfit's crates on the boardwalk (heavy: EMBED)
R_KIN = (16, 33)                     # their kin at the end of the dock spur
R_DOCK_Y = 33
R_HUT = (29, 61)                     # flood-control hut stamp (shed 3x5): door (30,65)
R_TIDE = (72, 73)                    # the tidal channel rows (flooded until the culvert pump runs)
R_BRIDGE = (27, 28)                  # the footbridge columns over it
R_OUTFALL = (23, 74)                 # the culvert's outfall shed on the shoreline side: door (24,78)


def route_237_layout():
    G = Grid(R_W, R_H)
    G.fill(4, 2, 35, R_H - 4, '.')
    for (x0, y0, x1, y1) in ((4, 1, 7, 3), (34, 1, 35, 3)):
        G.fill(x0, y0, x1, y1, 'T')
    G.fill(17, 0, 22, 1, ',')
    G.fill(17, R_H - 3, 22, R_H - 1, ',')
    # ---------------------------------------------------------------- A: Research Park (rows 0-21)
    G.fill(7, 2, 32, 20, 'l')                       # mown lawns
    G.fill(26, 3, 32, 8, '"')                       # the unmown meadow (grass)
    G.fill(25, 9, 25, 9, 'q')
    for (x0, y0, x1, y1) in ((19, 0, 20, 10), (13, 9, 20, 10), (13, 9, 14, 18), (13, 17, 24, 18), (23, 17, 24, 22)):
        G.fill(x0, y0, x1, y1, 's')
    G.fill(6, 15, 11, 19, '_')                      # the shuttle stop
    G.puts([(9, 3, 'q'), (31, 12, 'b'), (12, 21, 'q'), (30, 19, 'y'), (16, 4, 'r')])
    # ---------------------------------------------------------------- B: the marsh (rows 22-46)
    G.fill(4, 23, 35, 45, 'M')
    G.fill(4, 21, 35, 22, '.')
    G.fill(27, 25, 34, 31, '.')                     # the egret island
    G.fill(28, 26, 33, 30, 'm')
    G.fill(29, 27, 29, 27, '.')
    G.fill(5, 37, 12, 43, '.')                      # the west spit (a pocket reached along the shore)
    G.fill(6, 38, 11, 42, 'm')
    G.fill(4, 44, 12, 45, '.')                      # the spit's shore path (from the levee side)
    G.fill(4, 46, 35, 47, '.')
    # ---------------------------------------------------------------- C: salt ponds (rows 46-70)
    G.fill(5, 49, 11, 58, 'p')
    G.fill(27, 49, 35, 57, 'p')
    G.fill(15, 59, 21, 67, 'O')
    G.fill(5, 62, 11, 68, 'O')
    for (x0, y0, x1, y1) in ((23, 47, 24, 56), (13, 55, 24, 56), (13, 55, 14, 71), (13, 70, 28, 71)):
        G.fill(x0, y0, x1, y1, '=')
    G.fill(26, 59, 33, 60, '=')                     # the levee spur to the flood-control hut
    G.fill(25, 59, 25, 69, '=')
    G.fill(26, 66, 33, 68, 'm')
    G.puts([(22, 50, 'o'), (12, 60, 'b'), (24, 64, 'q'), (34, 62, 'r'), (18, 52, 'y')])
    # ---------------------------------------------------------------- D: the shoreline (rows 70-99)
    G.fill(31, 73, 35, 86, 'B')
    G.fill(27, 70, 28, 85, '=')
    G.fill(19, 84, 28, 85, '=')
    G.fill(19, 84, 20, 86, '=')
    G.fill(4, 83, 7, 99, 'T')
    G.fill(32, 87, 35, 99, 'T')
    G.fill(8, 88, 31, 90, 'L')                      # the bay trail bike path (forest at both ends)
    G.fill(19, 92, 20, R_H - 1, '=')
    G.fill(8, 74, 22, 81, '"')                      # kite field grass
    G.fill(12, 76, 15, 78, '.')
    G.puts([(9, 83, 'q'), (21, 79, 'b'), (11, 94, 'y'), (27, 95, 'r'), (26, 75, 'k'), (8, 86, 'e')])
    # the tidal channel south of the ponds (FIX-STORY3): flooded across the route while the culvert's
    # pump is stopped; the footbridge (x 27..28) is under water until then (routes3.ts r237.flood)
    G.fill(4, R_TIDE[0], 35, R_TIDE[1], 'B')
    return G.rows()


def route_237():
    props = {'name': 'ROUTE 237', 'music': 'route_237', 'onEnter': 'r237.enter', 'onEnterEarly': 'r237.enter_early'}
    conns = {}
    conns['north'] = (PA, 0) if exists(PA) else ('el_camino', 0)
    if exists(MV):
        conns['south'] = (MV, 0)
    props['connections'] = connections(**conns)
    m = MapDef('route_237', R_W, R_H, tilesets=['exterior'], props=props)
    rows = route_237_layout()
    m.paint(rows, LEGEND, scatter=20)
    marks = m.marks
    for (x, y) in marks.get('l', []):
        m.tile('ground', x, y, 'lawn_a' if x % 2 else 'lawn_b')
    tall(m, marks.get('m', []), 'marsh_grass')
    # the boardwalk across the marsh (2 wide) + the dock spur west + the island spur east
    bw = {(x, y) for x in (23, 24) for y in range(23, 46)}
    bw |= {(x, R_DOCK_Y) for x in range(R_KIN[0], 23)}
    bw |= {(x, 28) for x in (25, 26)}
    conn_fill(m, 'boardwalk', bw)
    lane_glyphs(m, [(x, 89) for x in range(8, 32)], vertical=False)
    S = m.stamp
    # A: Research Park
    S('office_low', 6, 4)                          # doors (9,8),(10,8)
    S('office_low_b', 24, 11)                      # doors (27,15),(28,15)
    S('shuttle_bus', 6, 16)
    S('sculpture_a', 17, 13)
    S('sculpture_b', 21, 5)
    S('sculpture_c', 30, 18)
    S('streetlight_modern', 15, 7)
    S('streetlight_modern', 22, 15)
    m.tile('detail', 25, 20, 'sign_wood')          # the countdown
    for (x, y) in ((21, 20), (22, 20), (20, 21)):
        m.tile('detail', x, y, 'crate')
    # B
    for (x, y) in ((22, 30), (25, 36), (22, 41), (25, 24)):
        m.tile('detail', x, y, 'pier_post')
    for (x, y) in ((8, 27), (15, 30), (19, 40), (30, 40), (9, 35), (34, 34)):
        m.tile('detail', x, y, 'shoreline_reeds' if (x + y) % 2 else 'shoreline_reeds_b')
    m.tile('detail', 31, 28, 'sign_wood')          # bird hide
    # C
    S('shed', *R_HUT)
    m.tile('detail', 22, 57, 'sign_wood')
    S('power_pole', 26, 53)
    S('bench', 25, 47)                            # the landing bench (heals)
    # D
    S('eucalyptus', 9, 92)
    S('eucalyptus', 27, 92)
    S('bench', 24, 82)
    deck(m, R_BRIDGE[0], R_TIDE[0], R_BRIDGE[1], R_TIDE[1], rails=False, side_rails=True)
    S('shed', *R_OUTFALL)                          # the culvert's ladder comes up in here
    m.tile('detail', 29, 69, 'sign_wood')          # FOOTBRIDGE CLOSED
    m.tile('detail', 18, 87, 'sign_wood')
    m.tile('detail', 33, 78, 'buoy')
    route_237_objects(m)
    return m


def route_237_objects(m):
    W, H = R_W, R_H
    m.zone(0, 0, W, 22, 'RESEARCH PARK', music='route_237', encounters='route_237')
    m.zone(0, 22, W, 26, 'ROUTE 237', music='route_237', encounters='route_237_marsh')
    m.zone(0, 48, W, 24, 'SALT PONDS', music='route_237', encounters='route_237_marsh')
    m.zone(0, 72, W, H - 72, 'ROUTE 237', music='route_237', encounters='route_237')
    m.spawn('north', 19, 1, facing='down')
    m.spawn('south', 19, H - 2, facing='up')
    m.door(R_HUT[0] + 1, R_HUT[1] + 4, 'culvert_237', 'entrance', 'hut_door')
    m.door(R_OUTFALL[0] + 1, R_OUTFALL[1] + 4, 'culvert_pump', 'ladder', 'outfall')
    m.sign(29, 69, script='r237.flood_sign', anySide=True)
    for x in (R_OUTFALL[0], R_OUTFALL[0] + 2):
        m.sign(x, R_OUTFALL[1] + 4, script='r237.outfall', anySide=True)
    # ---------------------------------------------------------------- A
    for x in (9, 10):
        m.block(x, 8)
        m.sign(x, 8, script='r237.office_a')
    for x in (27, 28):
        m.block(x, 15)
        m.sign(x, 15, script='r237.office_b')
    for x in range(6, 11):
        m.sign(x, 18, script='r237.shuttle', anySide=True)
    m.sign(17, 14, script='r237.sculpture', anySide=True)
    m.sign(21, 6, script='r237.sculpture_b', anySide=True)
    m.sign(30, 19, script='r237.sculpture_c', anySide=True)
    m.npc('r237_pm', 16, 11, 'woman', script='r237.pm', facing='right', sight=4, trainer='r237_pm')
    m.npc('r237_eng', 29, 6, 'engineer', script='r237.eng', facing='down', sight=2, trainer='r237_engineer')
    m.item(32, 4, 'big_patch', 'item_r237_meadow_patch', hidden=True)
    m.item(8, 14, 'patch', 'item_r237_shuttle_patch')
    m.npc('r237_walker', 11, 20, 'man', script='r237.lunch', facing='right', movement='wander', radius=2)
    # the countdown sign and Team Overfit's patrol (the TEST-set crates)
    m.sign(25, 20, script='r237.countdown', anySide=True)
    for (x, y) in ((21, 20), (22, 20), (20, 21)):
        m.sign(x, y, script='r237.crates_sign', anySide=True)
    m.npc('r237_ov_m', 23, 21, 'overfit_m', script='r237.patrol', facing='down', hideIfFlag='r237_patrol_done')
    m.npc('r237_ov_f', 24, 21, 'overfit_f', script='r237.patrol', facing='down', hideIfFlag='r237_patrol_done')
    m.trigger(13, 19, 12, 1, 'r237.patrol_spot', unlessFlag='r237_patrol_done')
    m.obj('reset', 6, 21, name='crate_reset', id='crate_reset')        # out of the way: restores the crates
    # ---------------------------------------------------------------- B: the boardwalk and its crates
    for k, (x, y) in enumerate(R_CRATES):
        m.obj('block', x, y, name='crate%d' % (k + 1), id='crate%d' % (k + 1), kind='q', heavy=True, glyph='?')
    m.obj('block', R_KIN[0], R_KIN[1], name='crate_kin', id='crate_kin', kind='q', heavy=True, glyph='?')
    m.sign(31, 28, script='r237.bird_hide', anySide=True)
    m.npc('r237_egret', 30, 27, 'hiker', script='r237.birder', facing='left', sight=3, trainer='r237_birder')
    m.item(33, 26, 'great_orb', 'item_r237_island_orb')
    m.item(6, 37, 'max_patch', 'item_r237_spit_patch', hidden=True)
    m.item(11, 38, 'retry_berry', 'item_r237_spit_berry')
    # ---------------------------------------------------------------- C: salt ponds
    m.sign(22, 57, script='r237.pond_sign', anySide=True)
    m.sign(25, 47, script='r237.landing_bench', anySide=True)
    m.sign(26, 47, script='r237.landing_bench', anySide=True)
    m.spawn('landing', 24, 47, facing='right')
    m.npc('r237_ranger', 19, 57, 'guard', script='r237.ranger', facing='left', sight=4, trainer='r237_ranger')
    for x in range(R_HUT[0], R_HUT[0] + 3):
        if x != R_HUT[0] + 1:
            m.sign(x, R_HUT[1] + 4, script='r237.hut', anySide=True)
    m.item(33, 59, 'cache_berry', 'item_r237_levee_berry')
    m.item(12, 69, 'great_orb', 'item_r237_levee_orb', hidden=True)
    # ---------------------------------------------------------------- D: the shoreline
    m.npc('r237_kite', 14, 77, 'girl', script='r237.kite', facing='down', movement='look')
    m.npc('r237_board', 29, 79, 'ninja_student', script='r237.kiteboarder', facing='left', sight=3, trainer='r237_kiteboarder')
    m.sign(18, 87, script='r237.trail_sign', anySide=True)
    # the bay trail: two cyclists whose sight lines cross the path. Arlo (row 88) sees up to column 19,
    # Bex (row 90) up to column 20: cross row 88 on column 20, switch on row 89, cross row 90 on column 19
    m.npc('r237_cy_a', 8, 88, 'trainer_m', script='r237.cy_a', facing='right', sight=11, trainer='r237_cyclist_a')
    m.npc('r237_cy_b', 31, 90, 'trainer_f', script='r237.cy_b', facing='left', sight=11, trainer='r237_cyclist_b')
    m.sign(24, 82, script='r237.bench', anySide=True)
    m.sign(25, 82, script='r237.bench', anySide=True)
    m.spawn('shore', 24, 83, facing='up')
    m.item(30, 86, 'retry_berry', 'item_r237_shore_berry')
    m.item(8, 86, 'great_orb', 'item_r237_trail_orb', hidden=True)
    m.npc('r237_rumour', 22, 94, 'elder', script='r237.agi', facing='left', movement='look')


# ============================================================================ the flood culvert
# FIX-STORY3 (STAGE3_CRITIQUE L-1, A-10): a four-room flood-control dungeon under the salt-pond levee,
# on the main path of Route 237 (the tidal channel south of the ponds is flooded until its pump runs).
# Water moves, it never vanishes: the bay pours into channel A; a valve passes a channel's water on to
# the next one (V1: A -> B, V2: B -> C, V3: C -> the sump). So exactly one channel is full: the first
# one whose valve is shut; with V1-V3 open the water piles up in C, because the sump's pump is stopped
# (Team Overfit are "borrowing compute" from its controller). Beat them, the pump runs, and with every
# valve open the whole culvert drains. A full channel is deep water; a drained one is a wet bed you can
# walk across (and pick things out of). Nothing is chalked on the walls: turn a wheel and watch.
#   culvert_237      R1 intake: the hut door, the inlet pouring into channel A, valves 1 and 2
#   culvert_gallery  R2 gallery: channel B, valve 3, an orange cable running west
#   culvert_pump     R3 pump room: Team Overfit at the pump controller; channel C; the ladder up to the
#                    shoreline (the way on) and the outfall door
#   culvert_outfall  R4 outfall: ELIZA's terminal, the held item
# Scripts: routes3.ts (cv.*). Channel cells are listed here and in CV_CHANNELS there (keep in step).
CV = {
    'culvert_237': {'A': [(11, y) for y in range(2, 13)]},
    'culvert_gallery': {'B': [(10, y) for y in range(2, 13)]},
    'culvert_pump': {'C': [(x, 7) for x in range(1, 21)]},
}


def cv_room(id, w, h, name, seed, grates):
    m = room(id, w, h, 'culvert', 'culvert', 'route_237', name, seed=seed)
    m.props['dark'] = True
    m.props['lightRadius'] = 1
    m.props['ambience'] = 'station'
    m.props['onEnterEarly'] = 'cv.early'
    m.props['onEnter'] = 'cv.enter'
    # lit grates: daylight through the street grating; a pale shaft you can see from anywhere in the
    # room (lightSpots) and a wider light while you stand under it
    for (x, y) in grates:
        m.stamp('grate_shaft', x, y - 1)
        z = m.obj('zone', x - 1, y - 1, 3, 3, name=name, music='route_237')
        z['props']['dark'] = True
        z['props']['lightRadius'] = 2
    m.props['lightSpots'] = ' '.join('%d,%d' % g for g in grates)
    return m


def cv_channels(m):
    ts, first = m.ts('interior')
    for k, cells in CV[m.id].items():
        conn_fill(m, 'channel_flood', cells, 'ground', tileset='interior')   # as built: A full, B and C dry
        if k != 'A':
            for (x, y) in cells:
                m.tile('ground', x, y, 'floor_culvert')
            conn_fill(m, 'flood_floor', cells, 'detail', tileset='interior')


def cv_valve(m, n, x):
    """A wall valve wheel (north wall, row 1) with its numbered tread plate below it."""
    m.tile('ground', x, 1, 'valve_shut')
    m.tile('detail', x, 2, 'culvert_plate_%d' % n)
    m.sign(x, 1, script='cv.valve%d' % n, anySide=True)


def cv_north_door(m, x, to_map, to_spawn, spawn):
    m.stamp('door_inner', x, 0)
    m.warp(x, 2, to_map, to_spawn, facing='up', sfx='door')
    m.spawn(spawn, x, 3, facing='down')


def cv_south_mat(m, x, to_map, to_spawn, spawn='south'):
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', x, m.h - 2, 'mat_exit_red')
    m.set('ground', x, m.h - 1, first + wl['rim_door_gap'])
    m.warp(x, m.h - 2, to_map, to_spawn, facing='down', sfx='exit')
    m.spawn(spawn, x, m.h - 3, facing='up')


def culvert_237():
    """R1, the intake (22 x 14). West: the hut door, valves 1 and 2. Channel A (x 11). East: the door on."""
    m = cv_room('culvert_237', 22, 14, 'FLOOD CULVERT', 71, [(5, 8), (16, 9)])
    cv_channels(m)
    m.stamp('pipe_mouth', 11, 0)                 # the inlet: the bay pours into channel A
    m.sign(12, 1, script='cv.inlet')
    cv_valve(m, 1, 3)
    cv_valve(m, 2, 7)
    m.stamp('poster', 9, 0)
    m.sign(9, 1, script='cv.notice')
    for (x, y) in ((2, 6), (2, 7), (9, 10), (14, 4), (19, 6), (19, 7), (13, 11)):
        m.stamp('boxes', x, y)
    cv_north_door(m, 17, 'culvert_gallery', 'south', 'r2')
    m.spawn('stairs', 17, 3, facing='down')
    # the hut door: an exit mat bottom-left
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', 4, m.h - 2, 'mat_exit_red')
    m.set('ground', 4, m.h - 1, first + wl['rim_door_gap'])
    m.warp(4, m.h - 2, 'route_237', 'hut_door', facing='down', sfx='exit')
    m.spawn('entrance', 4, m.h - 2, facing='up')
    m.item(12, 12, 'great_orb', 'item_cv_bank_orb', hidden=True)
    m.item(20, 12, 'big_patch', 'item_cv_east_patch')
    m.item(1, 12, 'debug_berry', 'item_cv_west_berry', hidden=True)
    return m


def culvert_gallery():
    """R2, the gallery (22 x 14). East: the way in, valve 3. Channel B (x 10). West: the door to the pumps."""
    m = cv_room('culvert_gallery', 22, 14, 'FLOOD CULVERT', 72, [(17, 7), (4, 9)])
    cv_channels(m)
    cv_south_mat(m, 17, 'culvert_237', 'r2')
    cv_valve(m, 3, 14)
    cv_north_door(m, 4, 'culvert_pump', 'south', 'r3')
    m.stamp('pipe_mouth', 19, 0)
    for (x, y) in ((12, 5), (13, 5), (19, 10), (2, 4), (7, 11), (6, 6)):
        m.stamp('boxes', x, y)
    # the Overfit cable: across the floor to the west door (a trail to follow in the dark)
    m.sign(12, 5, script='cv.cable', anySide=True)        # the cable runs past these boxes
    m.sign(6, 6, script='cv.cable', anySide=True)
    m.item(10, 11, 'cache_berry', 'item_cv_bed_berry', hidden=True)   # in channel B's bed
    m.item(20, 3, 'patch', 'item_cv_gallery_patch')
    m.item(1, 12, 'great_orb', 'item_cv_dark_orb', hidden=True)
    return m


def culvert_pump():
    """R3, the pump room (22 x 16). South: the way in, Team Overfit at the pump controller. Channel C
    (row 7). North: the ladder up to the shoreline and the outfall door."""
    m = cv_room('culvert_pump', 22, 16, 'PUMP ROOM', 73, [(17, 11), (10, 4)])
    cv_channels(m)
    cv_south_mat(m, 4, 'culvert_gallery', 'r3')
    m.stamp('server_glass', 12, 9)               # the pump controller; Overfit's laptop beside it
    m.stamp('terminal_free', 15, 9)
    m.sign(15, 10, script='cv.laptop', anySide=True)
    for x in (12, 13):
        m.sign(x, 10, script='cv.controller', anySide=True)
    m.npc('cv_crew_a', 11, 11, 'overfit_f', script='cv.crew', facing='right', sight=3, trainer='cv_crew', hideIfFlag='cv_crew_gone')
    m.npc('cv_crew_b', 14, 12, 'overfit_m', script='cv.crew', facing='up', hideIfFlag='cv_crew_gone')
    m.trigger(4, 10, 6, 1, 'cv.crew_spot', unlessFlag='trainer_cv_crew_defeated')
    m.stamp('stairs_up', 16, 0)
    m.warp(16, 1, 'route_237', 'outfall', facing='up', sfx='stairs')
    m.warp(17, 1, 'route_237', 'outfall', facing='up', sfx='stairs')
    m.spawn('ladder', 16, 2, facing='down')
    cv_north_door(m, 4, 'culvert_outfall', 'south', 'r4')
    for (x, y) in ((2, 3), (8, 2), (19, 4), (2, 12), (19, 13)):
        m.stamp('boxes', x, y)
    m.item(9, 7, 'big_patch', 'item_cv_bed_patch', hidden=True)     # in channel C's bed
    m.item(20, 14, 'retry_berry', 'item_cv_pump_berry')
    return m


def culvert_outfall():
    """R4, the outfall (18 x 12): the pipes out to the bay, ELIZA in an old terminal, a held item."""
    m = cv_room('culvert_outfall', 18, 12, 'OUTFALL', 74, [(13, 7)])
    cv_south_mat(m, 4, 'culvert_pump', 'r4')
    m.stamp('pipe_mouth', 2, 0)
    m.stamp('pipe_mouth', 7, 0)
    ch = {(x, y) for x in (3, 8) for y in range(2, 5)}
    conn_fill(m, 'channel_healthy', ch, 'ground', tileset='interior')
    m.stamp('terminal_free', 13, 2)
    m.sign(13, 3, script='cv.eliza', anySide=True)
    for (x, y) in ((11, 6), (16, 4), (6, 8), (1, 6)):
        m.stamp('boxes', x, y)
    m.item(16, 9, 'checkpoint', 'item_cv_checkpoint')
    m.item(1, 9, 'max_patch', 'item_cv_outfall_patch', hidden=True)
    return m


# ============================================================================ the Bay crossing
BC_W, BC_H = 100, 32
BC_DECK = (18, 21)          # deck rows (path y 19..20 in the middle: rows 18..21 deck)
BC_REST = (40, 52)          # mid-bridge rest stop x range (deck widens rows 14..25)
BC_ROUGH = (53, 62)         # the broken span: rough water x range (rows 18..21)
BC_LAND_E = 80              # SFO landside starts here


def bay_layout():
    G = Grid(BC_W, BC_H, 'B')
    # MV shoreline park (west)
    G.fill(0, 0, 15, BC_H - 1, '.')
    G.fill(0, 0, 3, BC_H - 1, 'T')
    G.fill(0, 0, 15, 1, 'T')
    G.fill(0, BC_H - 3, 15, BC_H - 1, 'T')
    G.fill(0, 18, 3, 21, '.')                       # the seam from Mountain View (path y 19..20)
    G.fill(0, 19, 14, 20, '=')
    G.fill(4, 6, 10, 12, 'm')                       # shore marsh grass (north)
    G.fill(5, 24, 11, 27, 'm')                      # shore marsh grass (south)
    G.fill(12, 6, 15, 8, '.')
    G.puts([(6, 15, 'q'), (11, 15, 'y'), (13, 23, 'r'), (5, 21, 'e')])
    # the SFO landside (east)
    G.fill(BC_LAND_E, 0, BC_W - 1, BC_H - 1, '.')
    G.fill(BC_W - 4, 0, BC_W - 1, BC_H - 1, 'T')
    G.fill(BC_LAND_E, 0, BC_W - 1, 1, 'T')
    G.fill(BC_LAND_E, BC_H - 3, BC_W - 1, BC_H - 1, 'T')
    G.fill(BC_LAND_E + 2, 6, BC_W - 4, 25, '_')     # the curb and plaza
    G.fill(BC_LAND_E, 19, BC_LAND_E + 1, 20, '_')
    G.fill(BC_LAND_E + 1, 26, BC_W - 4, 28, 'm')    # airport marsh (south)
    # horizon
    return G.rows()


def bay_crossing():
    props = {'name': 'BAY CROSSING', 'music': 'bay_crossing', 'onEnter': 'bay.enter', 'onEnterEarly': 'bay.enter_early',
             'waterEncounters': 'bay_water'}
    if exists(MV):
        props['connections'] = connections(west=(MV, 0))
    m = MapDef('bay_crossing', BC_W, BC_H, tilesets=['exterior', 'exterior2'], props=props)
    rows = bay_layout()
    m.paint(rows, LEGEND, scatter=20)
    ts, first = m.ts('exterior')
    marks = m.marks
    tall(m, marks.get('m', []), 'marsh_grass')
    # the bay edge: horizon rows 0..2 across the open water (x 16..79)
    for x in range(16, BC_LAND_E):
        m.tile('ground', x, 0, 'horizon_sky')
        m.tile('ground', x, 1, ('horizon_hills_a', 'horizon_flat', 'horizon_hills_b', 'horizon_flat')[h32(x, 1, 5) % 4])
        m.tile('ground', x, 2, 'horizon_haze')
    # the city across the water, on the horizon (FIX-STORY3: exterior2 skyline strip)
    for x in range(40, 64, 4):
        m.stamp('skyline', x, 0, tileset='exterior2')
    # the causeway: west span, rest stop, (broken span), east span
    deck(m, 15, BC_DECK[0], BC_REST[0] - 1, BC_DECK[1])
    deck(m, BC_REST[0], 14, BC_REST[1], 25)
    deck(m, BC_REST[1] + 1, BC_DECK[0], BC_ROUGH[0] - 1, BC_DECK[1])
    deck(m, BC_ROUGH[1] + 1, BC_DECK[0], BC_LAND_E - 1, BC_DECK[1])
    D = ts.cat['autotiles']['bridge_deck']
    # rough water (the broken span) and a little chop elsewhere
    for x in range(BC_ROUGH[0], BC_ROUGH[1] + 1):
        for y in range(BC_DECK[0] - 1, BC_DECK[1] + 2):
            m.tile('ground', x, y, 'rough_water' if h32(x, y, 9) % 2 else 'rough_water_b')
    # pylons south of the deck
    for x in list(range(18, 40, 5)) + list(range(55, 53, 1)) + list(range(66, 80, 5)):
        m.tile('detail', x, BC_DECK[1] + 1, 'bridge_pylon')
    for x in range(BC_REST[0] + 2, BC_REST[1], 5):
        m.tile('detail', x, 26, 'bridge_pylon')
    for (x, y) in ((24, 9), (35, 27), (63, 8), (71, 27), (47, 6), (58, 28)):
        m.tile('detail', x, y, 'buoy')
    # the fishing pier off the west shore (south)
    pier = {(x, 23) for x in range(12, 20)} | {(19, y) for y in range(23, 29)}
    conn_fill(m, 'pier', pier)
    for (x, y) in ((18, 29), (20, 29), (18, 25)):
        m.tile('detail', x, y, 'pier_post')
    S = m.stamp
    S('lamp', 13, 16)
    m.tile('detail', 13, 18, 'sign_wood')
    S('eucalyptus', 5, 14)
    S('bench', 7, 21)
    # rest stop furniture
    S('shuttle_bus', BC_REST[0] + 1, 14)           # the mobile Model Center van (rows 14..16)
    S('bench', BC_REST[0] + 7, 15)
    S('bench', BC_REST[0] + 2, 24)
    S('lamp', BC_REST[0] + 10, 14)
    S('kiosk_poster', BC_REST[0] + 9, 23)          # PROXY v19
    # gulls: perched on the rails and the rest-stop deck, wheeling over the water (FIX-STORY3: exterior2)
    for (x, y) in ((22, 21), (31, 18), (37, 21), (BC_REST[0] + 3, 21), (BC_REST[0] + 8, 18), (BC_REST[0] + 11, 25), (66, 21), (71, 18), (76, 21)):
        m.tile('detail', x, y, 'gull_perched', tileset='exterior2')
    for (x, y) in ((27, 9), (33, 12), (45, 7), (58, 11), (69, 6), (74, 26), (29, 28), (52, 29)):
        m.tile('over', x, y, 'gull_fly', tileset='exterior2')
    # broken span: barriers
    m.tile('detail', BC_ROUGH[0] - 1, BC_DECK[0], 'crate')
    m.tile('detail', BC_ROUGH[1] + 1, BC_DECK[1], 'crate')
    # SFO landside
    S('terminal_facade', 84, 3)                    # doors (90,7),(91,7)
    S('windsock', 96, 22)
    S('luggage_cart', 86, 22)
    S('streetlight_modern', 83, 10)
    S('streetlight_modern', 94, 10)
    S('kiosk_poster', 82, 15)                      # PROXY 1.0
    S('bench', 87, 14)
    S('robotaxi', 91, 17)
    m.tile('detail', BC_LAND_E + 2, 17, 'sign_wood')
    bay_objects(m)
    return m


def bay_objects(m):
    W, H = BC_W, BC_H
    m.zone(0, 0, 16, H, 'SHORELINE PARK', music='bay_crossing', encounters='bay_shore')
    z = m.zone(16, 0, BC_LAND_E - 16, H, 'BAY CROSSING', music='bay_crossing')
    z['props']['weather'] = 'fog'
    z['props']['weatherIntensity'] = 0.5
    z['props']['ambience'] = 'fog'
    m.zone(BC_REST[0], 13, BC_REST[1] - BC_REST[0] + 1, 14, 'MID-BAY REST STOP', music='bay_crossing')
    m.zone(BC_LAND_E, 0, W - BC_LAND_E, H, 'SFO TERMINAL', music='sfo', encounters='bay_shore')
    m.spawn('west', 1, 19, facing='right')
    m.spawn('rest', BC_REST[0] + 4, 19, facing='down')
    m.door(90, 7, 'sfo_terminal', 'entrance', 'terminal_door')
    m.warp(91, 7, 'sfo_terminal', 'entrance', facing='up')
    # west shore
    m.sign(13, 18, script='bay.sign', anySide=True)
    m.npc('bay_fisher_a', 19, 27, 'hiker', script='bay.fisher_a', facing='left', sight=3, trainer='bay_fisher_a')
    m.npc('bay_kid', 8, 17, 'boy', script='bay.kid', facing='up', movement='wander', radius=2)
    m.item(5, 8, 'big_patch', 'item_bay_marsh_patch', hidden=True)
    m.item(14, 27, 'retry_berry', 'item_bay_pier_berry')
    m.sign(7, 21, script='bay.bench', anySide=True)
    m.sign(8, 21, script='bay.bench', anySide=True)
    # the west span
    m.npc('bay_runner', 30, 18, 'techie', script='bay.runner', facing='down', sight=3, trainer='bay_runner')
    m.npc('bay_fisher_b', 36, 21, 'elder', script='bay.fisher_b', facing='up', sight=2, trainer='bay_fisher_b')
    # the rest stop
    m.npc('bay_nurse', BC_REST[0] + 4, 17, 'nurse', script='bay.nurse', facing='down')
    for x in (BC_REST[0] + 1, BC_REST[0] + 2, BC_REST[0] + 3, BC_REST[0] + 5):
        m.sign(x, 16, script='bay.van', anySide=True)
    m.sign(BC_REST[0] + 7, 15, script='bay.rest_bench', anySide=True)
    m.sign(BC_REST[0] + 8, 15, script='bay.rest_bench', anySide=True)
    m.sign(BC_REST[0] + 2, 24, script='bay.rest_bench', anySide=True)
    m.sign(BC_REST[0] + 3, 24, script='bay.rest_bench', anySide=True)
    m.sign(BC_REST[0] + 9, 24, script='bay.poster', anySide=True)
    m.trigger(BC_REST[0] + 5, 14, 1, 1, 'bay.view')    # the view: north rail, the skyline
    m.npc('bay_birder', BC_REST[0] + 10, 21, 'woman', script='bay.gulls', facing='up', movement='look')
    m.npc('bay_engineer', BC_REST[1] - 1, 19, 'engineer', script='bay.engineer', facing='left', movement='look')
    m.item(BC_REST[1], 25, 'great_orb', 'item_bay_rest_orb', hidden=True)
    for x in (BC_ROUGH[0] - 1, BC_ROUGH[1] + 1):
        y = BC_DECK[0] if x < BC_ROUGH[1] else BC_DECK[1]
        m.sign(x, y, script='bay.barrier', anySide=True)
    # the east span
    m.npc('bay_cyclist', 68, 20, 'trainer_f', script='bay.cyclist', facing='left', sight=4, trainer='bay_cyclist')
    m.npc('bay_fisher_c', 74, 18, 'hiker', script='bay.fisher_c', facing='down', sight=3, trainer='bay_fisher_c')
    m.item(78, 21, 'cache_berry', 'item_bay_east_berry')
    # SFO landside
    m.sign(BC_LAND_E + 2, 17, script='bay.sfo_sign', anySide=True)
    m.sign(82, 16, script='bay.poster_sfo', anySide=True)
    m.sign(87, 14, script='bay.curb_bench', anySide=True)
    m.sign(88, 14, script='bay.curb_bench', anySide=True)
    for x in (91, 92, 93):
        m.sign(x, 18, script='bay.robotaxi', anySide=True)
    m.sign(86, 22, script='bay.luggage', anySide=True)
    m.sign(87, 22, script='bay.luggage', anySide=True)
    m.npc('bay_porter', 86, 10, 'guard', script='bay.porter', facing='down', movement='look')
    m.npc('bay_traveler', 93, 21, 'commuter', script='bay.traveler', facing='left', sight=3, trainer='bay_traveler')
    m.item(95, 26, 'big_patch', 'item_bay_airport_patch', hidden=True)


def build_all():
    return [el_camino(), route_237(), culvert_237(), culvert_gallery(), culvert_pump(), culvert_outfall(), bay_crossing()]
