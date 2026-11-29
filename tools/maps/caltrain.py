"""The Caltrain Line: SoMa Node Station south to Menlo Park (Stage 2, CONTENT-S2A).

One outdoor map `caltrain_line` (40 x 112), seamlessly connected to the `overworld`
map's EAST edge: caltrain_line row r sits beside overworld row r + OFF (the SoMa
station lane is overworld rows 30-32 = caltrain rows 14-16). Scripts: src/game/content/caltrain.ts.

Top to bottom:
  SoMa Station        rows  4-18   platform on track row 7, parked train, ticket machines
  North trackside     rows 19-38   dry grass, trainers 1-3, a Backprop terrace (Great Orb)
  Level crossing      rows 38-42   gates, bell, a train passes (first time through)
  Underpass           rows 50-52   a road bridge over the route
  Bayshore Halt       rows 62-74   tiny platform, heal bench, three villagers
  South trackside     rows 75-99   trainers 6-8, ledges, dry grass
  Team Overfit        rows 99-101  first two agents block the path
  Menlo Park gate     rows 103-106 end of the line for now (end card) / CONTENT-S2B's connection

Track: station row 7 -> curve down x=31 -> curve west at row 40 (the crossing) -> down
x=9 -> east at row 62 (the halt) -> down x=31 to the south edge (under the forest).
"""
import os

from mapdsl import MAP_DIR, MapDef, rect

W, H = 40, 112
OFF = 16                     # caltrain row r == overworld row r + OFF
PATH_X = (15, 16)            # the walking path's two columns
MENLO = os.path.exists(os.path.join(MAP_DIR, 'menlo_park.tmj'))
GATE_Y = 106                 # the Menlo Park gate row (fence with an opening at PATH_X)
# The end card rolls at the gate (and two gatekeepers close it) until Menlo Park is playable.
# CONTENT-S2B: set this to False when Menlo Park takes over the end card.
END_CARD_AT_GATE = False

LEGEND = {
    'T': 'forest', '.': 'grass', ',': 'calm', '=': ('area', 'path'), '_': ('area', 'pavement'),
    ':': ('area', 'gravel'), 'v': 'ledge', '"': ('mark', 'grass'), 'R': ('mark', 'calm'), 'X': ('mark', 'calm'),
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
    t |= {(x, 7) for x in range(9, 31)} | {(31, 7)}
    t |= {(31, y) for y in range(8, 40)} | {(31, 40)}
    t |= {(x, 40) for x in range(10, 31)} | {(9, 40)}
    t |= {(9, y) for y in range(41, 62)} | {(9, 62)}
    t |= {(x, 62) for x in range(10, 31)} | {(31, 62)}
    t |= {(31, y) for y in range(63, GATE_Y + 1)}
    return t


CROSSINGS = {(x, 40) for x in PATH_X} | {(x, 62) for x in PATH_X}


def layout():
    G = Grid()
    G.fill(8, 4, 31, GATE_Y, '.')
    G.fill(0, 14, 7, 16, '_')                       # the lane from SoMa Node
    # ---------------------------------------------------------------- station
    G.fill(8, 4, 30, 4, 'c')                        # chain-link along the top
    G.fill(9, 5, 29, 6, ':')                        # gravel bed behind the track
    G.fill(10, 8, 25, 10, 'P')                      # platform (track on its north side)
    G.fill(10, 11, 25, 11, 'F')                     # platform face
    G.fill(8, 12, 25, 17, '_')                      # station forecourt
    G.fill(26, 12, 29, 17, ',')
    for (x, y, ch) in ((8, 12, '.'), (25, 12, '.'), (8, 17, ','), (25, 17, ','), (21, 15, '%'), (10, 17, 'j'),
                       (22, 17, 'j'), (27, 13, 'q'), (28, 16, 'y'), (26, 17, 'b')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- north trackside
    G.fill(30, 9, 30, 38, 'c')                      # fence between the route and the line
    G.fill(18, 21, 25, 26, '"')
    G.fill(9, 27, 13, 33, '"')
    G.fill(19, 31, 26, 35, '"')
    # Backprop terrace (Great Orb): lawn rows 19-21, ledge row 22, bushes east
    G.fill(9, 22, 12, 22, 'v')
    for y in (19, 20, 21, 22):
        G.put(13, y, 'b' if y % 2 else 'q')
        G.put(8, y, 'q' if y % 2 else 'b')
    for x in range(8, 14):
        G.put(x, 18, 'b' if x % 2 else 'q')
    for (x, y, ch) in ((9, 19, 'y'), (12, 19, 'r'), (11, 21, 'w'), (20, 19, 'k'), (24, 28, 'o'), (9, 35, 'o'),
                       (10, 36, 'u'), (27, 20, 'r'), (28, 33, 'y'), (12, 25, 'p'), (22, 37, 'w'), (26, 29, 'b')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- crossing
    G.fill(18, 39, 30, 39, 'c')
    G.fill(10, 39, 13, 39, 'c')
    for (x, y, ch) in ((12, 43, 'r'), (20, 44, 'y'), (25, 42, 'b'), (27, 45, 'q'), (11, 46, 'w')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- mid stretch + underpass
    G.fill(10, 42, 10, 49, 'c')
    G.fill(10, 53, 10, 60, 'c')
    G.fill(19, 44, 27, 48, '"')
    G.fill(18, 54, 26, 59, '"')
    G.fill(12, 55, 13, 59, '"')
    for (x, y, ch) in ((28, 55, 'r'), (29, 57, 'b'), (12, 48, 'y'), (28, 47, 'o'), (24, 60, 'p'), (13, 61, 'w')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- Bayshore Halt
    G.fill(13, 63, 22, 63, 'P')
    G.fill(13, 64, 22, 64, 'F')
    G.fill(10, 66, 21, 72, ',')
    for (x, y, ch) in ((10, 66, 'y'), (11, 72, 'r'), (18, 74, 'p'), (21, 66, 'w'), (13, 70, 'r'), (29, 70, 'q'),
                       (29, 66, 'b'), (8, 69, 'q'), (8, 74, 'b'), (18, 69, 'g')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- south trackside
    G.fill(30, 66, 30, 102, 'c')
    G.fill(18, 76, 26, 81, '"')
    G.fill(17, 83, 27, 83, 'v')                      # ledge 1 (a Backprop shortcut north)
    G.fill(9, 84, 13, 90, '"')
    G.fill(19, 87, 26, 92, '"')
    G.fill(9, 96, 14, 96, 'v')                       # ledge 2, either side of the path
    G.fill(17, 96, 27, 96, 'v')
    for (x, y, ch) in ((24, 76, 'k'), (28, 79, 'r'), (10, 79, 'y'), (12, 82, 'o'), (27, 86, 'b'), (11, 93, 'w'),
                       (22, 95, 'r'), (28, 91, 'q'), (25, 98, 'y'), (10, 98, 'p'), (12, 101, 'b'), (20, 102, 'r')):
        G.put(x, y, ch)
    # Team Overfit: a fence across the route; the two agents stand in its gap
    G.fill(8, 100, 14, 100, 'c')
    G.fill(17, 100, 29, 100, 'c')
    # ---------------------------------------------------------------- Menlo Park gate
    G.fill(8, GATE_Y, 14, GATE_Y, 'c')
    G.fill(17, GATE_Y, 29, GATE_Y, 'c')
    for (x, y, ch) in ((13, 104, 's'), (18, 105, 'q'), (11, 103, 'y'), (22, 104, 'w')):
        G.put(x, y, ch)
    # ---------------------------------------------------------------- the walking path (then the halt platform over it)
    G.fill(PATH_X[0], 19, PATH_X[1], GATE_Y, '=')
    G.fill(13, 63, 22, 63, 'P')
    G.fill(13, 64, 22, 64, 'F')
    if MENLO:
        G.fill(14, GATE_Y + 1, 17, H - 1, ',')      # forest gap x 14..17 (whole trees either side)
        G.fill(PATH_X[0], GATE_Y, PATH_X[1], H - 1, '=')
    # ---------------------------------------------------------------- rails last (over everything)
    for (x, y) in track_cells():
        G.put(x, y, 'X' if (x, y) in CROSSINGS else 'R')
    return G.rows()


def conn_fill(m, name, cells, layer):
    ts, first = m.ts('exterior')
    a = ts.cat['autotiles'][name]
    by = a['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        conn = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                       if (x + dx, y + dy) in cells)
        if isinstance(by, dict):
            tid = by[conn]
        else:
            tid = a[_RAIL_ALIAS.get(conn, conn)] if conn in _RAIL_ALIAS else a.get(conn)
        m.set(layer, x, y, first + tid)


_RAIL_ALIAS = {'ew': 'h', 'ns': 'v', 'es': 'curve_es', 'sw': 'curve_sw', 'ne': 'curve_ne', 'nw': 'curve_nw',
               'nesw': 'cross', 'w': 'buffer_e', 'e': 'buffer_w', 'n': 'buffer_s', 's': 'buffer_n'}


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
    props = {'name': 'CALTRAIN LINE', 'music': 'caltrain_line', 'onEnter': 'cal.enter'}
    conns = {'west': {'map': 'overworld', 'offset': -OFF}}
    if MENLO:
        conns['south'] = {'map': 'menlo_park', 'offset': 0}
    import json
    props['connections'] = json.dumps(conns, separators=(',', ':'))
    m = MapDef('caltrain_line', W, H, tilesets=['exterior'], props=props)
    m.paint(rows, LEGEND, scatter=25)
    ts, first = m.ts('exterior')
    marks = m.marks
    # dry tall grass
    dry = set(marks.get('"', []))
    for (x, y) in dry:
        m.tile('ground', x, y, 'tall_grass_dry' if (x, y - 1) in dry else 'tall_grass_dry_top')
    # chain-link fences
    conn_fill(m, 'fence_chainlink', marks.get('c', []), 'detail')
    # track + level-crossing decks
    track = set(marks.get('R', [])) | set(marks.get('X', []))
    conn_fill(m, 'rail', track, 'ground')
    R = ts.cat['autotiles']['rail']
    for (x, y) in marks.get('X', []):
        m.set('ground', x, y, first + R['crossing_h'])
    # platforms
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
    S('tree', 27, 14)
    # north trackside
    S('power_pole', 29, 18)
    S('power_pole', 29, 30)
    S('tree', 8, 37)
    S('tree', 22, 27)
    # crossing gates (post on the row next to the track)
    S('crossing_gate', 14, 38)
    S('crossing_gate', 17, 41)
    # underpass: a road bridge over the route (rows 50-52)
    S('overpass_l', 8, 50)
    for x in range(9, 31):
        S('overpass_pillar' if x in (11, 13, 19, 23, 27) else 'overpass_m', x, 50)
    S('overpass_r', 31, 50)
    # Bayshore Halt
    S('bench', 11, 68)
    S('coffee_cart', 24, 65)
    S('tree', 27, 68)
    S('house_ranch', 19, 71)
    # dressing so no screen is bare grass
    S('tree', 26, 23)
    S('tree', 27, 57)
    S('tree', 23, 84)
    S('tree', 25, 101)
    S('tree', 9, 102)
    S('power_pole', 29, 84)
    S('power_pole', 29, 93)
    S('power_pole', 29, 47)

    S('lamp', 13, 65)
    S('lamp', 19, 65)
    S('power_pole', 29, 75)
    S('tree', 8, 77)
    S('tree', 27, 93)


def objects(m):
    # ---------------------------------------------------------------- zones
    m.zone(0, 0, W, 19, 'SOMA STATION', music='station')
    m.zone(0, 19, W, 43, 'CALTRAIN LINE', music='caltrain_line', encounters='caltrain_line')
    m.zone(0, 62, W, 13, 'BAYSHORE HALT', music='caltrain_line')
    m.zone(0, 75, W, H - 75, 'CALTRAIN LINE', music='caltrain_line', encounters='caltrain_line')
    m.spawn('lane', 1, 15, facing='right')
    m.spawn('halt', 15, 66, facing='down')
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
    m.npc('cal_priya', 13, 13, 'commuter_f', script='cal.priya', facing='down', sight=3, trainer='caltrain_1')
    m.npc('cal_platform', 21, 10, 'commuter', script='cal.platform_man', facing='up')
    m.npc('cal_porter', 26, 15, 'guard', script='cal.station_guard', facing='left', movement='look')
    # ---------------------------------------------------------------- north trackside
    m.tile('detail', 14, 19, 'sign_wood')
    m.sign(14, 19, script='cal.route_sign', anySide=True)
    m.item(10, 20, 'great_orb', 'item_cal_terrace_orb', count=2)
    m.item(10, 35, 'big_patch', 'item_cal_hidden_patch', hidden=True)
    m.npc('cal_dev', 13, 23, 'commuter', script='cal.dev', facing='right', sight=3, trainer='caltrain_2')
    m.npc('cal_jo', 18, 30, 'girl', script='cal.jo', facing='left', sight=3, trainer='caltrain_3')
    m.stamp('bike_rack', 19, 29)
    m.sign(19, 29, script='cal.bike', anySide=True)
    m.sign(20, 29, script='cal.bike', anySide=True)
    # ---------------------------------------------------------------- crossing
    m.sign(14, 39, script='cal.crossing_sign', anySide=True)
    m.sign(17, 42, script='cal.crossing_sign', anySide=True)
    m.trigger(PATH_X[0], 37, 2, 1, 'cal.crossing', unlessFlag='cal_crossing_seen')
    m.npc('cal_signal', 19, 38, 'man', script='cal.signal_worker', facing='left', movement='look')
    m.npc('cal_hal', 13, 44, 'trainer_m', script='cal.hal', facing='right', sight=3, trainer='caltrain_4')
    m.item(25, 47, 'prompt_orb', 'item_cal_prompt_orbs', count=3)
    # ---------------------------------------------------------------- underpass
    m.npc('cal_wen', 18, 56, 'ninja_student', script='cal.wen', facing='left', sight=3, trainer='caltrain_5')
    m.sign(13, 52, script='cal.graffiti', anySide=True)
    # ---------------------------------------------------------------- Bayshore Halt
    m.tile('detail', 17, 66, 'sign_wood')
    m.sign(17, 66, script='cal.halt_sign', anySide=True)
    m.sign(11, 68, script='cal.bench', anySide=True)
    m.sign(12, 68, script='cal.bench', anySide=True)
    for (x, y) in ((24, 66), (25, 66), (24, 67), (25, 67)):
        m.sign(x, y, script='cal.coffee_cart', anySide=True)
    m.npc('cal_elder', 14, 69, 'elder', script='cal.halt_elder', facing='right', movement='look')
    m.npc('cal_vc', 20, 68, 'vc', script='cal.halt_vc', facing='left', movement='look')
    m.npc('cal_barista', 24, 68, 'barista', script='cal.halt_barista', facing='down')
    m.npc('cal_kid', 12, 72, 'boy', script='cal.halt_kid', facing='up', movement='wander', radius=2)
    m.block(21, 74)
    m.sign(21, 74, script='cal.halt_house')
    m.item(27, 72, 'debugger', 'item_cal_hidden_debugger', hidden=True)
    # ---------------------------------------------------------------- south trackside
    m.npc('cal_max', 13, 78, 'techie', script='cal.max', facing='right', sight=3, trainer='caltrain_6')
    m.npc('cal_rosa', 18, 86, 'commuter_f', script='cal.rosa', facing='left', sight=3, trainer='caltrain_7')
    m.npc('cal_theo', 13, 93, 'founder', script='cal.theo', facing='right', sight=3, trainer='caltrain_8')
    m.item(22, 82, 'patch', 'item_cal_patch')
    # Team Overfit (first sighting): the two agents fill the gap in the fence
    m.npc('overfit_m', PATH_X[0], 100, 'overfit_m', script='cal.overfit', facing='up', hideIfFlag='cal_overfit_done')
    m.npc('overfit_f', PATH_X[1], 100, 'overfit_f', script='cal.overfit', facing='up', hideIfFlag='cal_overfit_done')
    m.trigger(PATH_X[0], 98, 2, 1, 'cal.overfit', unlessFlag='cal_overfit_done')
    # ---------------------------------------------------------------- Menlo Park gate
    m.sign(13, 104, script='cal.menlo_sign', anySide=True)
    if END_CARD_AT_GATE:
        # end of the content that exists: the end card (CONTENT-S2B moves it into Menlo Park)
        m.trigger(PATH_X[0], 105, 2, 1, 'cal.south_gate')
        m.npc('cal_gatekeeper', PATH_X[0], GATE_Y, 'guard', script='cal.gatekeeper', facing='up', hideIfFlag='cal_end_card')
        m.npc('cal_gatekeeper2', PATH_X[1], GATE_Y, 'commuter', script='cal.gatekeeper', facing='up', hideIfFlag='cal_end_card')


def build_all():
    return [build()]
