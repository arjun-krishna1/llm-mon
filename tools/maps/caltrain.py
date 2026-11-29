"""The Caltrain Line: SoMa Node Station south to Menlo Park (Stage 2; re-laid in the Stage 2 rework).

One outdoor map `caltrain_line` (44 x 124), seamlessly connected to the `overworld` map's EAST
edge (caltrain row r sits beside overworld row r + OFF: the SoMa station lane is overworld rows
30-32 = caltrain rows 14-16) and to `menlo_park`'s NORTH edge (offset 0: the walking path x 15..16
runs off the bottom edge into Menlo's north road). Scripts: src/game/content/caltrain.ts.

Top to bottom (the walking path is 2 tiles wide and bends at every section):

  SoMa Station        rows   4-18  terminal platform on track row 7, parked train, PROXY v3 poster
  North trackside     rows  19-39  path bends east then back west; Backprop terrace (Great Orb);
                                   grass A/B/C (table caltrain_line); Dev (avoidable: sight 1),
                                   Jo hidden in grass B; a footpath crosses the track at (31,27)
                                   into the SIGNAL POCKET (x 32-37: signal tower, trainspotter,
                                   item ball, hidden berry)
  Level crossing      rows  38-42  the only way south is the deck at x 19-20 (bells, booms, the
                                   9:41 passes once); trigger on (19..20, 38)
  Trackside           rows  41-61  SIDINGS POCKET (old 7:02 carriage on a dead-end siding, Hal,
                                   hidden Patch); the overpass (rows 50-52, hidden Great Orb under
                                   it); grass D/E (table caltrain_trackside); Wen (avoidable)
  Bayshore Halt       rows  62-74  platform, heal bench (sets the heal point), coffee cart; a deck
                                   at (31,70) leads to the EMBANKMENT POCKET (x 32-37)
  Ledge field         rows  75-99  the path loops east (Theo, avoidable); the field inside the
                                   loop has two down-ledge rows (84, 88): hop south as a shortcut,
                                   or with BACKPROP hop north on the way back. The SHELF (x 8-10,
                                   rows 85-87) is only reachable by a Backprop hop up from row 89.
                                   Grass F (table caltrain_ledges)
  Scorewell yard      rows  94-117 Team Overfit (Kai) at the shed; the line is gated at row 100
                                   (chainlink gate 15..16): the way on is THROUGH the yard dungeon
                                   (shed door 21,98 -> overfit_yard.py) out of the data shed door
                                   (22..23,111) south of the gate. The gate opens once the yard is
                                   cleared (caltrain.ts cal.enter_early).
  Menlo Park gate     rows 114-123 fence with the path gap; the forest gap x 14..17 to Menlo Park

Track: station row 7 -> down x=31 -> west along row 40 (the crossing) -> down x=9 -> east along
row 62 (the halt) -> down x=31 to the south edge. Dead-end sidings at rows 44 and 104.
"""
import json
import os

from mapdsl import MAP_DIR, MapDef

W, H = 44, 124
OFF = 16                     # caltrain row r == overworld row r + OFF
PATH_X = (15, 16)            # the path's columns at the station, the halt, the yard gate and Menlo
MENLO = os.path.exists(os.path.join(MAP_DIR, 'menlo_park.tmj'))
GATE_Y = 100                 # the yard gate row (chainlink gate at PATH_X)
MENLO_Y = 116                # the Menlo Park fence row (gap at PATH_X)
CROSS_X = (19, 20)           # the level crossing deck (track row 40)
SIGNAL_DECK = (31, 27)       # footpath over the track into the signal pocket
EMBANK_DECK = (31, 70)       # footpath over the track into the embankment pocket
# The end card used to roll at the gate until Menlo Park existed; Menlo owns it now.
END_CARD_AT_GATE = False

LEGEND = {
    'T': 'forest', '.': 'grass', ',': 'calm', '=': ('area', 'path'), '_': ('area', 'pavement'),
    ':': ('area', 'gravel'), 'v': 'ledge', '"': ('mark', 'grass'), 'R': ('mark', 'calm'), 'X': ('mark', 'calm'),
    'Y': ('mark', 'calm'), 'G': ('multi', ('mark', 'calm'), ('area', 'path')),
    'c': ('mark', 'grass'), 'P': ('mark', 'calm'), 'F': ('mark', 'calm'),
    'r': ('tile', 'flower_red'), 'y': ('tile', 'flower_yellow'), 'w': ('tile', 'flower_white'),
    'p': ('tile', 'flower_pink'), 'b': ('tile', 'bush'), 'o': ('tile', 'rock'), 'q': ('tile', 'bush_flower'),
    'u': ('tile', 'stump'), 's': ('tile', 'sign_wood'), 'k': ('tile', 'scooter'), 'x': ('tile', 'crate'),
    'g': ('tile', 'goose'), 'j': ('multi', ('area', 'pavement'), ('tile', 'bollard')),
    '%': ('multi', ('area', 'pavement'), ('tile', 'pigeon')),
}


class Grid:
    def __init__(self):
        self.g = [['T'] * W for _ in range(H)]

    def fill(self, x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.g[y][x] = ch

    def put(self, x, y, ch):
        self.g[y][x] = ch

    def rows(self):
        return [''.join(r) for r in self.g]


def track_cells():
    t = set()
    t |= {(x, 7) for x in range(9, 32)}
    t |= {(31, y) for y in range(8, 41)}
    t |= {(x, 40) for x in range(9, 31)}
    t |= {(9, y) for y in range(41, 63)}
    t |= {(x, 62) for x in range(10, 32)}
    t |= {(31, y) for y in range(63, H)}
    return t


SIDINGS = ({(x, 44) for x in range(11, 17)}, {(x, 104) for x in range(18, 30)})
CROSSINGS = {(x, 40) for x in CROSS_X} | {(x, 62) for x in PATH_X}
V_CROSSINGS = {SIGNAL_DECK, EMBANK_DECK}


def path_cells():
    """The walking path, as (x0, y0, x1, y1) rectangles (two tiles wide everywhere)."""
    return [
        # north: down from the forecourt, east, down, back west, down to the crossing
        (15, 18, 16, 23), (15, 22, 26, 23), (25, 22, 26, 31), (19, 30, 26, 31), (19, 30, 20, 39),
        # trackside: down from the crossing, east, under the overpass, back west to the halt
        (19, 41, 20, 46), (19, 45, 27, 46), (26, 45, 27, 57), (15, 56, 27, 57), (15, 56, 16, 61),
        # the halt and the ledge loop (east, down, back west), then the yard
        (15, 65, 16, 79), (15, 78, 27, 79), (26, 78, 27, 93), (15, 92, 27, 93), (15, 92, 16, 99),
        # south of the yard gate: the data shed door west to the path, down to Menlo Park
        (15, 101, 16, H - 1), (15, 112, 23, 113),
    ]


def layout():
    G = Grid()
    G.fill(8, 4, 37, 118, '.')
    G.fill(32, 4, 37, 11, 'T')                      # wooded corner beside the station throat
    G.fill(0, 14, 7, 16, '_')                       # the lane from SoMa Node
    # ---------------------------------------------------------------- station (unchanged)
    G.fill(8, 4, 30, 4, 'c')
    G.fill(9, 5, 29, 6, ':')
    G.fill(10, 8, 25, 10, 'P')
    G.fill(10, 11, 25, 11, 'F')
    G.fill(8, 12, 25, 17, '_')
    G.fill(26, 12, 29, 17, ',')
    for (x, y, ch) in ((8, 12, '.'), (25, 12, '.'), (8, 17, ','), (25, 17, ','), (21, 15, '%'), (10, 17, 'j'),
                       (22, 17, 'j'), (27, 13, 'q'), (28, 16, 'y'), (26, 17, 'b')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- north trackside
    G.fill(30, 9, 30, 39, 'c')                      # fence between the route and the line...
    G.put(30, SIGNAL_DECK[1], '.')                  # ...with a stile to the signal pocket
    G.fill(27, SIGNAL_DECK[1], 29, SIGNAL_DECK[1], ':')
    G.fill(32, 40, 37, 40, 'c')                     # the signal pocket is closed off from the south
    G.fill(9, 26, 13, 34, '"')                      # grass A (west field)
    G.fill(18, 25, 22, 28, '"')                     # grass B (inside the first bend: Jo)
    G.fill(22, 33, 29, 37, '"')                     # grass C (east field)
    G.fill(33, 30, 36, 34, '"')                     # signal pocket grass
    # Backprop terrace (Great Orb): lawn rows 19-21, ledge row 22, bushes round it
    G.fill(9, 22, 12, 22, 'v')
    for y in (19, 20, 21, 22):
        G.put(13, y, 'b' if y % 2 else 'q')
        G.put(8, y, 'q' if y % 2 else 'b')
    for x in range(8, 14):
        G.put(x, 18, 'b' if x % 2 else 'q')
    for (x, y, ch) in ((9, 19, 'y'), (12, 19, 'r'), (11, 21, 'w'), (20, 19, 'k'), (14, 36, 'o'), (9, 36, 'o'),
                       (10, 37, 'u'), (27, 20, 'r'), (28, 28, 'y'), (12, 25, 'p'), (23, 38, 'w'), (18, 34, 'b'),
                       (34, 22, 'r'), (36, 27, 'p'), (33, 38, 'q'), (17, 20, 'y'), (29, 31, 'b')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- the crossing (only the deck gets through)
    G.fill(10, 39, 17, 39, 'c')
    G.fill(21, 39, 29, 39, 'c')
    G.fill(8, 38, 8, 62, 'b')                       # bushes along the west track (no way round)
    # ---------------------------------------------------------------- trackside + the sidings pocket
    G.fill(11, 45, 17, 48, ':')                     # sidings yard (gravel)
    G.fill(18, 42, 18, 44, 'c')
    G.fill(18, 47, 18, 49, 'c')
    G.fill(10, 49, 17, 49, 'c')
    G.fill(28, 41, 36, 44, '"')                     # grass D
    G.fill(11, 53, 24, 55, '"')                     # grass E (south of the overpass)
    G.fill(29, 53, 35, 59, '"')                     # grass E2 (east meadow)
    for (x, y, ch) in ((24, 42, 'r'), (12, 58, 'y'), (36, 47, 'o'), (22, 60, 'p'), (13, 61, 'w'), (32, 48, 'b'),
                       (11, 41, 'q'), (33, 61, 'r'), (21, 48, 'y'), (36, 56, 'q')):
        G.put(x, y, ch)
    G.fill(32, 62, 37, 62, 'c')                     # the embankment pocket is closed off from the north
    # ---------------------------------------------------------------- Bayshore Halt
    G.fill(13, 63, 22, 63, 'P')
    G.fill(13, 64, 22, 64, 'F')
    G.fill(10, 66, 21, 72, ',')
    for (x, y, ch) in ((10, 66, 'y'), (11, 72, 'r'), (18, 74, 'p'), (21, 66, 'w'), (13, 70, 'r'), (29, 66, 'q'),
                       (8, 69, 'q'), (8, 74, 'b'), (18, 69, 'g')):
        G.put(x, y, ch)
    G.fill(30, 66, 30, 117, 'c')                    # fence beside the line, all the way south...
    G.put(30, EMBANK_DECK[1], '.')                  # ...with a stile to the embankment pocket
    G.fill(32, 100, 37, 100, 'c')
    G.fill(33, 77, 36, 83, '"')                     # embankment grass
    for (x, y, ch) in ((35, 66, 'y'), (33, 72, 'b'), (36, 88, 'o'), (34, 94, 'q'), (32, 98, 'r')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- the ledge field (inside the loop)
    G.fill(8, 84, 10, 84, 'b')                      # the shelf's roof
    G.fill(11, 84, 25, 84, 'v')                     # ledge row 1
    G.fill(11, 85, 11, 87, 'b')                     # the shelf's east wall
    G.fill(8, 88, 25, 88, 'v')                      # ledge row 2 (the shelf's south edge)
    G.fill(13, 80, 22, 83, '"')                     # grass F (tier 1)
    G.fill(14, 85, 23, 87, '"')                     # tier 2
    G.fill(9, 89, 20, 91, '"')                      # tier 3
    for (x, y, ch) in ((9, 80, 'y'), (24, 81, 'r'), (12, 82, 'o'), (29, 84, 'q'), (28, 90, 'b'), (29, 77, 'w'),
                       (10, 77, 'p'), (24, 86, 'p'), (10, 93, 'r'), (28, 96, 'y')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- the Scorewell yard (rows 94-117)
    G.fill(8, GATE_Y, 14, GATE_Y, 'c')
    G.fill(17, GATE_Y, 29, GATE_Y, 'c')
    G.fill(PATH_X[0], GATE_Y, PATH_X[1], GATE_Y, 'G')
    G.fill(18, 105, 29, 106, ':')                   # yard gravel
    for (x, y, ch) in ((13, 99, 's'), (10, 103, 'x'), (11, 103, 'x'), (10, 104, 'x'), (27, 108, 'x'),
                       (28, 108, 'x'), (12, 109, 'q'), (26, 114, 'r'), (10, 112, 'b'), (21, 116, 'y')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- Menlo Park gate
    G.fill(8, MENLO_Y, 14, MENLO_Y, 'c')
    G.fill(17, MENLO_Y, 29, MENLO_Y, 'c')
    G.put(13, 115, 's')
    # ---------------------------------------------------------------- the walking path
    for (x0, y0, x1, y1) in path_cells():
        G.fill(x0, y0, x1, y1, '=')
    G.fill(13, 63, 22, 63, 'P')                     # the halt platform sits over the path
    G.fill(13, 64, 22, 64, 'F')
    G.fill(PATH_X[0], GATE_Y, PATH_X[1], GATE_Y, 'G')
    G.fill(14, 119, 17, H - 1, ',')                 # forest gap x 14..17 (whole trees either side)
    G.fill(PATH_X[0], 119, PATH_X[1], H - 1, '=')
    G.fill(30, 119, 30, H - 1, 'b')                 # beside the line where it leaves the map
    # ---------------------------------------------------------------- rails last (over everything)
    for (x, y) in track_cells() | SIDINGS[0] | SIDINGS[1]:
        G.put(x, y, 'Y' if (x, y) in V_CROSSINGS else 'X' if (x, y) in CROSSINGS else 'R')
    return G.rows()


def conn_fill(m, name, cells, layer):
    ts, first = m.ts('exterior')
    a = ts.cat['autotiles'][name]
    by = a['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        conn = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                       if (x + dx, y + dy) in cells)
        m.set(layer, x, y, first + by[conn])


def platform(m, cells, face):
    ts, first = m.ts('exterior')
    P = ts.cat['autotiles']['platform']
    cells = set(cells)
    for (x, y) in cells:
        n, s, w, e = (x, y - 1) in cells, (x, y + 1) in cells, (x - 1, y) in cells, (x + 1, y) in cells
        if not n and not s:
            k = 'row_w' if not w else 'row_e' if not e else 'row'
        else:
            k = (('n' if not n else 's' if not s else '') + ('w' if not w else 'e' if not e else '')) or 'c'
        m.set('ground', x, y, first + P[k])
    for (x, y, kind) in face:
        m.set('detail', x, y, first + P[kind])


def face_row(x0, x1, y, steps=()):
    return [(x, y, 'steps' if x in steps else 'face_l' if x == x0 else 'face_r' if x == x1 else 'face_m')
            for x in range(x0, x1 + 1)]


def build():
    rows = layout()
    props = {'name': 'CALTRAIN LINE', 'music': 'caltrain_line', 'onEnter': 'cal.enter', 'onEnterEarly': 'cal.enter_early'}
    conns = {'west': {'map': 'overworld', 'offset': -OFF}}
    if MENLO:
        conns['south'] = {'map': 'menlo_park', 'offset': 0}
    props['connections'] = json.dumps(conns, separators=(',', ':'))
    m = MapDef('caltrain_line', W, H, tilesets=['exterior'], props=props)
    m.paint(rows, LEGEND, scatter=25)
    ts, first = m.ts('exterior')
    marks = m.marks
    dry = set(marks.get('"', []))
    for (x, y) in dry:
        m.tile('ground', x, y, 'tall_grass_dry' if (x, y - 1) in dry else 'tall_grass_dry_top')
    conn_fill(m, 'fence_chainlink', marks.get('c', []), 'detail')
    # track (main line + sidings) and the crossing decks
    main = (set(marks.get('R', [])) | set(marks.get('X', [])) | set(marks.get('Y', []))) - SIDINGS[0] - SIDINGS[1]
    conn_fill(m, 'rail', main, 'ground')
    for sid in SIDINGS:
        conn_fill(m, 'rail', sid, 'ground')
    R = ts.cat['autotiles']['rail']
    for (x, y) in marks.get('X', []):
        m.set('ground', x, y, first + R['crossing_h'])
    for (x, y) in marks.get('Y', []):
        m.set('ground', x, y, first + R['crossing_v'])
    # the yard gate (closed; cal.enter_early slides it open once the yard is cleared)
    for (x, y) in marks.get('G', []):
        m.tile('detail', x, y, 'chainlink_gate_closed')
    platform(m, marks.get('P', []), face_row(10, 25, 11, steps=(17, 18)) + face_row(13, 22, 64, steps=PATH_X))
    stamps(m)
    objects(m)
    return m


def stamps(m):
    S = m.stamp
    # station
    for x in (12, 24):
        S('power_pole', x, 3)
    S('train_car_a', 11, 5)
    S('train_car_b', 17, 5)
    S('station_shelter', 11, 8)
    S('station_sign_soma', 19, 8)
    S('ticket_machine', 23, 8)
    S('ticket_machine', 24, 8)
    S('bench', 15, 10)
    m.tile('detail', 25, 9, 'bollard')
    S('streetlight_modern', 9, 12)
    S('streetlight_modern', 24, 12)
    S('bike_rack', 18, 16)
    S('bench', 11, 15)
    S('kiosk', 20, 12)
    S('kiosk_poster', 23, 13)                     # PROXY v3
    S('tree', 27, 14)
    # north trackside
    S('power_pole', 29, 18)
    S('power_pole', 29, 33)
    S('tree', 22, 19)
    S('tree', 10, 23)
    S('kiosk_poster', 23, 41)                     # PROXY v5 (just over the crossing)
    # crossing gates (post on the row next to the track)
    S('crossing_gate', 18, 38)
    S('crossing_gate', 21, 41)
    # the signal pocket
    S('signal_tower', 34, 15)
    S('power_pole', 36, 24)
    S('bench', 33, 26)
    # the sidings pocket: the old 7:02 on its dead-end siding
    S('train_car_a', 11, 42)
    # the overpass (rows 50-52), pillars clear of the path (x 26-27)
    S('overpass_l', 8, 50)
    for x in range(9, 37):
        S('overpass_pillar' if x in (12, 17, 22, 31, 34) else 'overpass_m', x, 50)
    S('overpass_r', 37, 50)
    S('tree', 33, 45)
    S('tree', 11, 58)
    S('power_pole', 29, 47)
    # Bayshore Halt
    S('bench', 11, 68)
    S('coffee_cart', 24, 65)
    S('tree', 27, 68)
    S('house_ranch', 19, 71)
    S('lamp', 13, 65)
    S('lamp', 19, 65)
    S('kiosk_poster', 22, 67)                     # PROXY v8
    # the embankment pocket
    S('tree', 34, 67)
    S('power_pole', 36, 75)
    S('tree', 33, 89)
    S('rock_big', 35, 92)
    # the ledge field
    S('power_pole', 29, 81)
    S('tree', 20, 75)
    # the yard
    S('kiosk_poster', 11, 96)                     # PROXY v11
    S('shed', 20, 94)                             # the dungeon's way in: door (21,98)
    S('train_car_a', 18, 102)
    S('train_car_b', 24, 102)
    S('office_low', 19, 107)                      # the data shed: doors (22,111),(23,111)
    S('power_pole', 29, 109)
    S('tree', 9, 106)


def objects(m):
    # ---------------------------------------------------------------- zones
    m.zone(0, 0, W, 19, 'SOMA STATION', music='station')
    m.zone(0, 19, W, 22, 'CALTRAIN LINE', music='caltrain_line', encounters='caltrain_line')
    m.zone(0, 41, W, 21, 'CALTRAIN LINE', music='caltrain_line', encounters='caltrain_trackside')
    m.zone(0, 62, 31, 13, 'BAYSHORE HALT', music='caltrain_line')
    m.zone(31, 62, W - 31, 38, 'CALTRAIN LINE', music='caltrain_line', encounters='caltrain_trackside')
    m.zone(0, 75, 31, 25, 'CALTRAIN LINE', music='caltrain_line', encounters='caltrain_ledges')
    m.zone(0, 100, W, 18, 'SCOREWELL YARD', music='benchmark_corp')
    m.zone(0, 118, W, H - 118, 'CALTRAIN LINE', music='caltrain_line')
    m.spawn('lane', 1, 15, facing='right')
    m.spawn('halt', 15, 66, facing='down')
    m.door(21, 98, 'yard_shed', 'entrance', 'yard_door')
    m.door(22, 111, 'yard_office', 'entrance', 'yard_exit')
    m.warp(23, 111, 'yard_office', 'entrance', facing='up')
    # ---------------------------------------------------------------- station
    for x in (12, 15, 18, 21):
        m.block(x, 7)
        m.sign(x, 7, script='cal.train_door')
    for x in (11, 13, 14, 16, 17, 19, 20, 22):
        m.sign(x, 7, script='cal.train')
    for x in (23, 24):
        m.sign(x, 9, script='cal.ticket_machine', anySide=True)
    m.sign(19, 9, script='cal.station_sign')
    m.sign(20, 13, script='cal.kiosk', anySide=True)
    m.sign(11, 10, script='cal.shelter', anySide=True)
    m.sign(23, 14, script='cal.poster_1', anySide=True)
    m.npc('cal_priya', 13, 13, 'commuter_f', script='cal.priya', facing='down', sight=3, trainer='caltrain_1')
    m.npc('cal_platform', 21, 10, 'commuter', script='cal.platform_man', facing='up')
    m.npc('cal_porter', 26, 15, 'guard', script='cal.station_guard', facing='left', movement='look')
    # ---------------------------------------------------------------- north trackside
    m.tile('detail', 14, 19, 'sign_wood')
    m.sign(14, 19, script='cal.route_sign', anySide=True)
    m.item(10, 20, 'great_orb', 'item_cal_terrace_orb', count=2)
    m.item(10, 35, 'big_patch', 'item_cal_hidden_patch', hidden=True)
    m.item(12, 33, 'cache_berry', 'item_cal_west_berry')
    m.npc('cal_dev', 27, 24, 'commuter', script='cal.dev', facing='left', sight=1, trainer='caltrain_2')
    m.npc('cal_jo', 20, 26, 'girl', script='cal.jo', facing='down', sight=2, trainer='caltrain_3')
    m.stamp('bike_rack', 23, 29)
    m.sign(23, 29, script='cal.bike', anySide=True)
    m.sign(24, 29, script='cal.bike', anySide=True)
    # the signal pocket (over the stile at 30,27)
    m.sign(34, 17, script='cal.signal_tower', anySide=True)
    m.sign(35, 17, script='cal.signal_tower', anySide=True)
    m.npc('cal_spotter', 35, 26, 'man_b', script='cal.spotter', facing='left', movement='look')
    m.item(36, 20, 'prompt_orb', 'item_cal_prompt_orbs', count=3)
    m.item(33, 37, 'debug_berry', 'item_cal_signal_berry', hidden=True)
    # ---------------------------------------------------------------- crossing
    m.sign(18, 39, script='cal.crossing_sign', anySide=True)
    m.sign(21, 42, script='cal.crossing_sign', anySide=True)
    m.trigger(CROSS_X[0], 38, 2, 1, 'cal.crossing', unlessFlag='cal_crossing_seen')
    m.npc('cal_signal', 22, 38, 'engineer', script='cal.signal_worker', facing='left', movement='look')
    m.sign(23, 42, script='cal.poster_2', anySide=True)
    # ---------------------------------------------------------------- sidings pocket + underpass
    m.npc('cal_hal', 13, 47, 'trainer_m', script='cal.hal', facing='right', sight=3, trainer='caltrain_4')
    for x in range(11, 17):
        if x in (12, 15):
            m.block(x, 44)                          # the carriage doors stay shut
        m.sign(x, 44, script='cal.old_car', anySide=True)
    m.item(12, 48, 'patch', 'item_cal_siding_patch', hidden=True)
    m.npc('cal_wen', 25, 53, 'ninja_student', script='cal.wen', facing='right', sight=1, trainer='caltrain_5')
    m.sign(12, 52, script='cal.graffiti', anySide=True)
    m.item(20, 52, 'great_orb', 'item_cal_bridge_orb', hidden=True)
    m.item(35, 58, 'retry_berry', 'item_cal_meadow_berry')
    # ---------------------------------------------------------------- Bayshore Halt
    m.tile('detail', 17, 66, 'sign_wood')
    m.sign(17, 66, script='cal.halt_sign', anySide=True)
    m.sign(11, 68, script='cal.bench', anySide=True)
    m.sign(12, 68, script='cal.bench', anySide=True)
    for (x, y) in ((24, 66), (25, 66), (24, 67), (25, 67)):
        m.sign(x, y, script='cal.coffee_cart', anySide=True)
    m.sign(22, 68, script='cal.poster_3', anySide=True)
    m.npc('cal_elder', 14, 69, 'elder_b', script='cal.halt_elder', facing='right', movement='look')
    m.npc('cal_vc', 20, 68, 'vc', script='cal.halt_vc', facing='left', movement='look')
    m.npc('cal_barista', 24, 68, 'barista', script='cal.halt_barista', facing='down')
    m.npc('cal_kid', 12, 72, 'boy_c', script='cal.halt_kid', facing='up', movement='wander', radius=2)
    m.block(21, 74)
    m.sign(21, 74, script='cal.halt_house')
    m.item(27, 72, 'debugger', 'item_cal_hidden_debugger', hidden=True)
    # the embankment pocket (over the stile at 30,70)
    m.npc('cal_lostfound', 34, 85, 'woman_b', script='cal.lost_found', facing='left', movement='look')
    m.item(35, 96, 'context_berry', 'item_cal_embankment_berry')
    # ---------------------------------------------------------------- the ledge field
    m.npc('cal_theo', 28, 86, 'founder', script='cal.theo', facing='left', sight=1, trainer='caltrain_8')
    m.item(24, 80, 'patch', 'item_cal_patch')
    m.item(9, 86, 'great_orb', 'item_cal_shelf_orb', hidden=True)
    m.item(10, 85, 'debug_berry', 'item_cal_shelf_berry')
    m.tile('detail', 12, 79, 'sign_wood')
    m.sign(12, 79, script='cal.ledge_sign', anySide=True)
    # ---------------------------------------------------------------- the Scorewell yard
    m.sign(11, 97, script='cal.poster_4', anySide=True)
    m.sign(13, 99, script='cal.yard_sign', anySide=True)
    m.trigger(8, 94, 22, 1, 'cal.overfit', unlessFlag='cal_kai_done')
    m.npc('overfit_m', PATH_X[0], 97, 'overfit_m', script='cal.overfit', facing='up', hideIfFlag='cal_kai_done')
    m.npc('overfit_f', PATH_X[1], 97, 'overfit_f', script='cal.overfit', facing='up', hideIfFlag='cal_kai_done')
    m.npc('cal_yard_staff', 14, 99, 'engineer', script='cal.yard_staff', facing='right', movement='look')
    for x in range(18, 30):
        if x in (19, 22, 25, 28):
            m.block(x, 104)                         # the test train's doors stay shut
        m.sign(x, 104, script='cal.test_train', anySide=True)
    for (x, y) in ((10, 103), (11, 103), (10, 104)):
        m.sign(x, y, script='cal.yard_crates', anySide=True)
    # ---------------------------------------------------------------- Menlo Park gate
    m.sign(13, 115, script='cal.menlo_sign', anySide=True)


def build_all():
    return [build()]

