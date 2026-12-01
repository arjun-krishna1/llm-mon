"""Mountain View (Stage 3b): the town, its interiors and Gym 4, the Stream Tower.

    mountain_view   outdoor town (40x48; walkable x 4..35, y 7..43)
    mv_center       Model Center (heal point)      mv_mart      Token Mart (stage 3 stock)
    mv_museum       Mountain View Museum of Computing (five exhibit plaques)
    mv_expo         Scorewell Labs EVAL EXPO hall (the EVAL light beat)
    mv_goclub       Go club (the Demis Hassabis cameo, lab head for Google)
    mv_house        bungalow: the Norm Tutor and her kids
    mv_garage       a garage startup (easter eggs)
    gym4_lobby      Stream Tower 1F: guide Kaiming, plaques, the hard-mode stair down
    gym4_f1         2F SATURATION: three tanh gates on a stream, an INIT DIAL, a LEARN lever
    gym4_f2         3F DEPTH: a corridor of layers, a gain dial; five layers, then twelve
    gym4_f3         4F BATCH: seven layers, four source valves, two NORMALIZE stations
    gym4_hard       B1 hard mode: three gates with different fan-in, three dial turns
    gym4_top        5F Leader Ioffe

Seams (agreed with CONTENT-S3C): the north road leaves the top edge at x = 19..20 (gap x 18..21,
bushes on 18 and 21) -> map `route_237` (offset 0); the east road leaves the right edge at
y = 19..20 (gap y 18..21) -> map `bay_crossing` (offset 0). A connection is declared only when
the neighbour's .tmj exists (like menlo.py), so the town builds before its routes do.

The creek crosses the east road at x 32..34 (rough water in a `raft` zone): NORMALIZE (Normal
Badge) rafts across it. Gym puzzle geometry is mirrored in src/game/content/towerMath.ts (FLOORS).
"""
import os

from mapdsl import MapDef, MAP_DIR
from interiors import room, rug, counter, signs

W, H = 40, 48
NORTH = (19, 20)
EAST_ROWS = (19, 20)
ROUTE = 'route_237'
BAY = 'bay_crossing'
ROUTE_OFFSET = 0
STRAYS = ((5, 15), (9, 41), (31, 17))   # the bike-share strays (mirrored in mountainview.ts)
BAY_OFFSET = 0


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def conn_tiles(m, auto, cells, layer='ground', tileset='interior'):
    """By-connection autotile (channels, flood floor, boardwalk, flooded street)."""
    ts, first = m.ts(tileset)
    by = ts.cat['autotiles'][auto]['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                    if (x + dx, y + dy) in cells)
        m.set(layer, x, y, first + by[c])


# ============================================================================ the town
LEGEND = {
    '.': 'grass', ',': 'calm', 'T': 'forest', 's': ('area', 'sidewalk'), '_': ('area', 'pavement'),
    '"': 'tall', '~': ('area', 'water'), 'b': ('tile', 'bush'), 'q': ('tile', 'bush_flower'),
    'r': ('tile', 'flower_red'), 'y': ('tile', 'flower_yellow'), 'w': ('tile', 'flower_white'),
    'p': ('tile', 'flower_pink'), 'L': 'calm', 'o': ('tile', 'rock'),
}


def town_rows():
    g = [['.'] * W for _ in range(H)]

    def fill(x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                g[y][x] = ch
    fill(0, 0, 3, H - 1, 'T')
    fill(36, 0, W - 1, H - 1, 'T')
    fill(0, 0, W - 1, 5, 'T')
    fill(0, 45, W - 1, H - 1, 'T')
    fill(18, 0, 21, 5, ',')                     # north gap: the road + bushes
    for y in range(0, 6):
        g[y][18] = 'b'
        g[y][21] = 'b'
    fill(36, 18, W - 1, 22, ',')                # east gap
    # north road (from Route 237) down to the main street
    fill(NORTH[0], 0, NORTH[1], 17, 's')
    # the walk in front of the museum and the expo
    fill(6, 12, 31, 12, 's')
    # main street (Castro): sidewalks + paving, west of the creek; past the creek to the bay
    fill(4, 18, 30, 18, 's')
    fill(4, 19, 30, 20, '_')
    fill(4, 21, 30, 21, 's')
    fill(36, EAST_ROWS[0], W - 1, EAST_ROWS[1], '_')
    # the tower plaza
    fill(15, 22, 26, 33, '_')
    # doors: Model Center (6..7,27) -> 28 -> the lane 29; the Mart (12,28) -> 29
    fill(6, 28, 7, 28, 's')
    fill(5, 29, 14, 29, 's')
    # the bungalows east of the plaza (doors 29,26 and 29,32)
    fill(27, 27, 29, 27, 's')
    fill(27, 33, 29, 33, 's')
    # the Go club (door 6,33) -> the park lane -> the boardwalk (x 13)
    fill(6, 34, 14, 34, 's')
    fill(13, 35, 14, 36, 's')
    # the creek: north-south down the east side, then east-west along the south (the creek trail)
    fill(32, 9, 34, 39, '~')
    fill(4, 37, 34, 39, '~')
    # south trail: tall grass
    fill(5, 41, 10, 43, '"')
    fill(17, 41, 23, 42, '"')
    fill(27, 41, 31, 43, '"')
    # flowers and shrubs
    for (x, y, ch) in ((5, 16, 'q'), (15, 13, 'y'), (16, 16, 'r'), (14, 16, 'w'), (4, 13, 'p'),
                       (23, 17, 'y'), (31, 15, 'q'), (11, 35, 'r'), (9, 36, 'y'), (25, 35, 'w'),
                       (30, 36, 'p'), (16, 35, 'q'), (5, 40, 'y'), (14, 40, 'r'), (26, 40, 'w'),
                       (33, 41, 'q'), (24, 43, 'o'), (12, 43, 'o')):
        g[y][x] = ch
    return [''.join(r) for r in g]


def town():
    props = {'name': 'MOUNTAIN VIEW', 'music': 'mountain_view', 'onEnter': 'mv.enter', 'onEnterEarly': 'mv.early'}
    conns = {}
    if exists(ROUTE):
        conns['north'] = {'map': ROUTE, 'offset': ROUTE_OFFSET}
    if exists(BAY):
        conns['east'] = {'map': BAY, 'offset': BAY_OFFSET}
    if conns:
        import json
        props['connections'] = json.dumps(conns)
    m = MapDef('mountain_view', W, H, tilesets=['exterior', 'exterior2'], props=props)
    rows = town_rows()
    if 'north' not in conns:
        for x in NORTH:   # until Route 237 lands: road works at the edge (debug spawn north_gate)
            rows[1] = rows[1][:x] + 'b' + rows[1][x + 1:]
    if 'east' not in conns:
        for y in EAST_ROWS:
            rows[y] = rows[y][:38] + 'bb'
    m.paint(rows, LEGEND, scatter=25)
    S = m.stamp
    # rough water at the east-road crossing (inside the raft zone)
    for y in range(17, 23):
        m.tile('ground', 33, y, 'rough_water' if y % 2 else 'rough_water_b')
    for (x, y) in ((32, 13), (33, 28), (20, 38), (8, 38), (28, 37)):
        m.tile('detail', x, y, 'lilypad')
    for (x, y) in ((31, 10), (35, 30), (5, 36), (31, 36), (16, 40)):
        m.tile('detail', x, y, 'reeds')
    # the boardwalk over the creek (x 13..14)
    ts, first = m.ts('exterior')
    bw = ts.cat['autotiles']['boardwalk']['byConnection']
    for y in range(37, 40):
        m.set('ground', 13, y, first + bw['ns'])
        m.set('ground', 14, y, first + bw['ns'])
    # ---------------------------------------------------------------- north: museum, expo, garden
    S('sign_town', 22, 8)                   # sign object on (22,9)
    S('museum', 7, 7, tileset='exterior2')  # the Museum of Computing (its own facade): doors (9,11),(10,11)
    S('office_low', 24, 7)                  # the town hall, rented today by Scorewell's roadshow: doors (27,11),(28,11)
    S('eval_lamp_lit', 23, 10, tileset='exterior2')     # the roadshow's EVAL lamp by the hall door
    S('scoreboard_blank', 32, 6, tileset='exterior2')   # the roadshow's trailer score board (text drawn by mv.early)
    S('kiosk_poster', 30, 13)               # PROXY v19 posters
    S('kiosk_poster', 17, 9)
    S('sculpture_a', 6, 14)                 # the statue garden
    S('sculpture_b', 9, 14)
    S('sculpture_c', 12, 14)
    S('eucalyptus', 14, 7)
    S('food_truck', 25, 14)                 # rows 14..16
    for x in (23, 24):
        m.tile('detail', x, 15, 'bike_colourful')   # the bike dock (bikes also redrawn by mv.early)
    m.tile('detail', 22, 15, 'bike_colourful')
    S('streetlight_modern', 17, 16)
    S('streetlight_modern', 29, 16)
    # ---------------------------------------------------------------- main street
    S('shuttle_bus', 7, 19)
    S('robotaxi_ns', 13, 17, tileset='exterior2')       # a robotaxi parked at the kerb, facing down
    for x in (19, 20):
        for y in (19, 20):
            m.tile('ground', x, y, 'crosswalk')
    S('streetlight_modern', 12, 21)
    # ---------------------------------------------------------------- the tower plaza
    S('model_center', 4, 22)                # doors (6,27),(7,27)
    S('token_mart', 9, 22)                  # door (11,28)
    S('gym_norm', 17, 23)                   # doors (19,31),(20,31)
    S('dry_fountain', 15, 26)               # the dry fountains
    S('dry_fountain', 23, 29)
    S('fountain_modern', 24, 23)            # ... and the one that floods the street
    flood = rect(23, 22, 26, 26) - rect(24, 23, 25, 24)
    fb = ts.cat['autotiles']['flooded_street']['byConnection']
    for (x, y) in flood:
        c = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                    if (x + dx, y + dy) in flood)
        m.set('detail2', x, y, first + fb[c])
    for (x, y) in ((15, 32), (26, 32), (15, 22)):
        m.tile('detail', x, y, 'planter')
    S('bungalow', 27, 23)                   # door (29,26): the Norm Tutor's house
    S('bungalow_blue', 27, 29)              # door (29,32): the garage startup
    S('bungalow_blue', 4, 30)               # door (6,33): the Go club
    # ---------------------------------------------------------------- park and creek trail
    S('eucalyptus', 9, 31)
    S('eucalyptus', 22, 34)
    S('bench', 16, 35)
    S('bench', 25, 35)
    S('palm_tree', 33, 40)
    S('eucalyptus', 13, 40)
    m.tile('detail', 18, 36, 'goose')
    m.tile('detail', 28, 36, 'goose')
    m.tile('detail', 21, 16, 'pigeon')
    m.tile('detail', 11, 36, 'sign_wood')   # creek trail sign
    m.tile('detail', 31, 22, 'sign_wood')   # FOOTBRIDGE OUT
    m.tile('detail', 16, 30, 'sign_wood')   # gym sign
    town_objects(m)
    return m


def town_objects(m):
    m.zone(0, 0, W, H, 'MOUNTAIN VIEW', music='mountain_view')
    m.zone(4, 36, 32, 8, 'CREEK TRAIL', music='mountain_view', encounters='mountain_view_creek')
    rz = m.zone(32, 17, 3, 6, 'MOUNTAIN VIEW', music='mountain_view')
    rz['props']['raft'] = True
    # ---------------------------------------------------------------- arrivals and doors
    m.spawn('north_gate', 19, 3, facing='down')
    m.spawn('east_gate', 37, 19, facing='left')
    m.door(9, 11, 'mv_museum', 'entrance', 'museum_door')
    m.warp(10, 11, 'mv_museum', 'entrance', facing='up')
    m.door(27, 11, 'mv_expo', 'entrance', 'expo_door')
    m.warp(28, 11, 'mv_expo', 'entrance', facing='up')
    m.door(6, 27, 'mv_center', 'entrance', 'center_door')
    m.warp(7, 27, 'mv_center', 'entrance', facing='up')
    m.door(11, 28, 'mv_mart', 'entrance', 'mart_door')
    m.door(19, 31, 'gym4_lobby', 'entrance', 'gym_door')
    m.warp(20, 31, 'gym4_lobby', 'entrance', facing='up')
    m.door(29, 26, 'mv_house', 'entrance', 'house_door')
    m.door(29, 32, 'mv_garage', 'entrance', 'garage_door')
    m.door(6, 33, 'mv_goclub', 'entrance', 'goclub_door')
    m.spawn('crossing', 31, 19, facing='right')
    # ---------------------------------------------------------------- signs
    m.sign(22, 9, script='mv.town_sign')
    m.sign(23, 9, script='mv.town_sign')
    m.sign(23, 11, script='mv.roadshow_lamp', anySide=True)
    for x in (25, 30):
        m.sign(x, 11, script='mv.hall_sign')       # the town hall's notice boards
    for x in (33, 34):
        m.sign(x, 8, script='mv.roadshow_board', anySide=True)
    for x in (13, 14):
        m.sign(x, 18, script='mv.robotaxi', anySide=True)
    for (x, y) in ((30, 14), (17, 10)):
        m.sign(x, y, script='mv.poster', anySide=True)
    for x, k in ((6, 'a'), (9, 'b'), (12, 'c')):
        m.sign(x, 15, script='mv.sculpture_' + k, anySide=True)
    for x in (25, 26, 27, 28):
        m.sign(x, 16, script='mv.food_truck', anySide=True)
    for x in (7, 8, 9, 10, 11):
        m.sign(x, 21, script='mv.shuttle', anySide=True)
    for (x, y) in ((15, 27), (16, 27), (23, 30), (24, 30)):
        m.sign(x, y, script='mv.dry_fountain', anySide=True)
    for (x, y) in ((24, 24), (25, 24)):
        m.sign(x, y, script='mv.flood_fountain', anySide=True)
    m.sign(16, 30, script='mv.gym_sign', anySide=True)
    m.sign(11, 36, script='mv.creek_sign', anySide=True)
    m.sign(31, 22, script='mv.bridge_sign', anySide=True)
    for x in (16, 17):
        m.sign(x, 35, script='mv.bench', anySide=True)
    for x in (25, 26):
        m.sign(x, 35, script='mv.bench', anySide=True)
    for (x, y) in ((18, 36), (28, 36)):
        m.sign(x, y, script='mv.goose', anySide=True)
    # bike dock and the three strays (the side quest): one sign per bike cell
    for x in (22, 23, 24):
        m.sign(x, 15, script='mv.dock', anySide=True, name='dock%d' % x)
    for k, (x, y) in enumerate(STRAYS):
        m.tile('detail', x, y, 'bike_colourful')
        m.obj('sign', x, y, name='stray%d' % k, script='mv.stray', anySide=True, idx=k)
    # ---------------------------------------------------------------- items
    m.item(13, 16, 'great_orb', 'item_mv_garden_orb', hidden=True)       # behind the blue zig-zag
    m.item(35, 16, 'max_patch', 'item_mv_far_bank', hidden=True)         # the far bank: NORMALIZE
    m.item(4, 43, 'big_patch', 'item_mv_trail_patch')
    m.item(30, 43, 'cache_berry', 'item_mv_trail_berry')
    m.item(26, 34, 'great_orb', 'item_mv_bench_orb', hidden=True)        # under the bench
    # ---------------------------------------------------------------- townsfolk
    m.npc('mv_docent_out', 12, 13, 'scholar', script='mv.garden_artist', facing='down', movement='look')
    m.npc('mv_elder', 15, 11, 'elder', script='mv.elder', facing='left', movement='look')
    m.npc('mv_bikeshare', 21, 14, 'techie', script='mv.bikeshare', facing='down', movement='look')
    m.npc('mv_truck', 24, 16, 'barista', script='mv.truck', facing='right')
    m.npc('mv_jogger', 9, 17, 'jogger', script='mv.jogger', facing='right', movement='wander', radius=2,
          evalScript='mv.jogger_eval', evalMovement='look')
    m.npc('mv_kid', 9, 30, 'boy', script='mv.dino_kid', facing='down', movement='look')
    m.npc('mv_keeper', 22, 27, 'engineer', script='mv.fountain_keeper', facing='right', movement='look')
    m.npc('mv_jensen', 14, 30, 'cameo_jensen', script='mv.jensen', facing='left', movement='look')  # outside the Token Mart
    m.npc('mv_commuter', 13, 22, 'commuter', script='mv.commuter', facing='down', movement='look')
    m.npc('mv_student', 25, 33, 'girl', script='mv.student', facing='left', movement='look',
          evalScript='mv.student_eval')
    m.npc('mv_birder', 20, 40, 'hiker', script='mv.birder', facing='up', movement='look')
    m.npc('mv_agi', 29, 40, 'man', script='mv.agi_rumour', facing='left', movement='look')
    # Team Overfit: Agent Ren and his eval-tuned hound (talk; the EVAL light matters)
    m.npc('mv_ren', 31, 14, 'overfit_m', script='mv.ren', facing='left', movement='look',
          showIfFlag='mv_eval_done')
    # creek trail trainers (sight)
    m.npc('mv_cyclist', 7, 40, 'trainer_m', script='mv.cyclist', facing='right', sight=4,
          trainer='mv_cyclist', sightScript='mv.cyclist')
    m.npc('mv_swimmer', 24, 42, 'trainer_f', script='mv.swimmer', facing='left', sight=4,
          trainer='mv_swimmer', sightScript='mv.swimmer')
    m.npc('mv_coder', 31, 34, 'engineer', script='mv.coder', facing='left', sight=3,
          trainer='mv_coder', sightScript='mv.coder')
    # after the badge: Kaiming waits at the washed-out footbridge (NORMALIZE lesson)
    m.npc('mv_kaiming', 30, 21, 'kaiming', script='mv.kaiming_out', facing='right',
          showIfFlag='badge_normal', hideIfFlag='mv_normalize_done')
    # ---------------------------------------------------------------- triggers
    # Tess calls you into the EVAL EXPO the moment you arrive (the gap is the only way in)
    m.trigger(19, 4, 2, 1, 'mv.arrival', unlessFlag='mv_eval_done')
    m.trigger(31, 19, 1, 2, 'mv.normalize_lesson', ifFlag='badge_normal', unlessFlag='mv_normalize_done')


# ============================================================================ interiors
def mat(m, x, toMap, toSpawn, color='teal', width=1, spawn='entrance'):
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    y = m.h - 2
    names = ['mat_exit_' + color] if width == 1 else ['mat_exit_%s_l' % color, 'mat_exit_%s_r' % color]
    for i, nm in enumerate(names):
        m.tile('detail', x + i, y, nm)
        m.set('ground', x + i, m.h - 1, first + wl['rim_door_gap'])
        m.warp(x + i, y, toMap, toSpawn, facing='down', sfx='exit')
    if spawn:
        m.spawn(spawn, x, y, facing='up')


def mv_center():
    m = room('mv_center', 13, 10, 'center', 'center', 'center', 'MODEL CENTER', seed=61)
    S = m.stamp
    for y in range(5, 9):
        m.tile('ground', 6, y, 'floor_center_inlay')
    S('window_teal', 1, 0)
    S('wall_emblem_center', 5, 0)
    S('heal_machine', 5, 1)
    S('clock', 8, 0)
    S('window_teal', 9, 0)
    counter(m, 'heal', 2, 10, 4)
    S('plant', 1, 3)
    S('plant', 11, 3)
    S('bench', 1, 6)
    S('bench', 9, 6)
    S('pc_storage', 11, 6)
    mat(m, 6, 'mountain_view', 'center_door', 'teal')
    m.spawn('counter', 6, 5, facing='up')
    m.npc('mvc_nurse', 6, 3, 'nurse', script='mv.nurse', facing='down')
    m.npc('mvc_cyclist', 3, 7, 'commuter', script='mv.center_cyclist', facing='right')
    m.npc('mvc_elder', 10, 7, 'elder', script='mv.center_elder', facing='up', movement='look')
    signs(m, [(11, 7)], 'storage.open')
    signs(m, [(1, 6), (2, 6)], 'mv.center_bench')
    return m


def mv_mart():
    m = room('mv_mart', 12, 9, 'mart', 'mart', 'center', 'TOKEN MART', seed=63)
    S = m.stamp
    counter(m, 'shop', 1, 3, 4, register_at=2)
    S('window_violet', 1, 0)
    S('wall_emblem_mart', 6, 0)
    S('mart_shelf', 4, 1)
    S('mart_shelf', 6, 1)
    S('mart_shelf', 8, 1)
    S('mart_shelf_free', 6, 4)
    S('mart_shelf_free', 8, 4)
    S('boxes', 10, 6)
    S('plant', 10, 2)
    mat(m, 5, 'mountain_view', 'mart_door', 'violet')
    m.npc('mvm_clerk', 2, 3, 'clerk', script='mv.clerk', facing='down')
    m.npc('mvm_shopper', 7, 6, 'woman', script='mv.mart_shopper', facing='up', movement='look')
    signs(m, [(5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], 'mv.mart_shelf')
    signs(m, [(6, 5), (7, 5), (8, 5), (9, 5)], 'mv.mart_aisle')
    return m


def mv_museum():
    """Five exhibits on stands (sign objects), the docent, a school trip."""
    m = room('mv_museum', 17, 11, 'lab', 'lab', 'lab', 'MUSEUM OF COMPUTING', seed=65)
    S = m.stamp
    S('window_blue', 1, 0)
    S('poster', 4, 0)
    S('whiteboard', 6, 0)
    S('poster', 9, 0)
    S('window_blue', 14, 0)
    S('lab_rack', 2, 3)            # 1  the ENIAC panel (racks)
    S('lab_rack', 3, 3)
    S('lab_core', 6, 3)            # 2  the Perceptron Mark I (a glass case)
    S('terminal_free', 10, 3)      # 3  ELIZA's terminal
    S('lab_table', 12, 6)          # 4  the moth in the logbook (a reading table)
    S('globe', 15, 3)              # 5  the deep learning wing: a globe for the ImageNet year
    S('plant', 1, 7)
    S('plant', 15, 7)
    rug(m, 'rug_blue', 5, 7, 6, 2)
    mat(m, 8, 'mountain_view', 'museum_door', 'teal', width=2)
    for (x, y, k) in ((2, 4, 'eniac'), (3, 4, 'eniac'), (6, 5, 'mark1'), (7, 5, 'mark1'),
                      (10, 4, 'eliza'), (12, 7, 'moth'), (13, 7, 'moth'), (14, 7, 'moth'), (15, 4, 'deep')):
        m.sign(x, y, script='mv.exhibit_' + k, anySide=True)
    m.sign(4, 1, script='mv.museum_poster_a')
    m.sign(9, 1, script='mv.museum_poster_b')
    m.sign(6, 1, script='mv.museum_board')
    m.sign(7, 1, script='mv.museum_board')
    m.npc('mu_docent', 8, 4, 'scholar', script='mv.docent', facing='down')
    m.npc('mu_kid', 4, 6, 'kid_scientist', script='mv.museum_kid', facing='up', movement='look')
    m.npc('mu_teacher', 13, 4, 'woman', script='mv.museum_teacher', facing='left', movement='look')
    return m


def mv_expo():
    """Scorewell Labs EVAL EXPO. Proxy on the pedestal (8,3); the EVAL lamp is drawn on its stand at
    (11,3) (sign object), the score screen on the wall (leaderboard_wall 6..9). The janitor's socket
    is the wall plug at (12,2)."""
    m = room('mv_expo', 17, 12, 'campus', 'campus', 'benchmark_corp', 'EVAL EXPO', seed=67)
    m.props['onEnterEarly'] = 'expo.early'
    m.props['onEnter'] = 'expo.enter'
    S = m.stamp
    S('poster_frame', 2, 0)
    S('poster_frame', 4, 0)
    S('leaderboard_wall', 6, 0)
    S('poster_frame', 11, 0)
    S('whiteboard_chart', 13, 0)
    S('mascot_pedestal', 7, 2)            # Proxy stands at (8,3)
    S('statue_plaque', 11, 3)             # the EVAL lamp's stand
    S('meeting_pod', 1, 4)
    S('server_glass', 13, 4)
    S('plant_fig', 15, 2)
    S('plant_fig', 1, 2)
    S('beanbag_blue', 3, 8)
    S('beanbag_gold', 13, 8)
    for y in range(5, 10):
        m.tile('ground', 8, y, 'floor_campus_gold_v')
    mat(m, 7, 'mountain_view', 'expo_door', 'teal', width=2)
    m.spawn('watch', 8, 6, facing='up')
    m.npc('ex_proxy', 8, 3, 'proxy', script='expo.proxy', facing='down')
    m.npc('ex_presenter', 5, 4, 'woman', script='expo.presenter', facing='right', movement='look')
    m.npc('ex_tess', 10, 6, 'tess', script='expo.tess', facing='up', movement='look')
    m.npc('ex_janitor', 13, 7, 'man', script='expo.janitor', facing='left', movement='look')
    m.npc('ex_visitor', 4, 7, 'commuter', script='expo.visitor', facing='up', movement='look')
    m.npc('ex_visitor2', 11, 9, 'girl', script='expo.visitor2', facing='up', movement='look')
    m.sign(11, 3, script='expo.lamp', anySide=True)
    for x in range(6, 10):
        m.sign(x, 1, script='expo.screen')
    m.sign(2, 1, script='expo.poster')
    m.sign(4, 1, script='expo.poster')
    m.sign(11, 1, script='expo.poster_version')
    m.sign(13, 1, script='expo.whiteboard')
    m.sign(14, 1, script='expo.whiteboard')
    signs(m, [(1, 5), (2, 5), (3, 5)], 'expo.pod')
    signs(m, [(13, 4), (13, 5), (14, 5)], 'expo.servers')
    # leaving mid-beat: Tess asks you to stay (only while the beat is running)
    m.trigger(1, 9, 15, 1, 'expo.leave_check', ifFlag='mv_expo_started', unlessFlag='mv_eval_done')
    return m


def mv_goclub():
    m = room('mv_goclub', 11, 9, 'home', 'wood_a', 'home', 'GO CLUB', seed=69)
    S = m.stamp
    S('window', 1, 0)
    S('clock', 4, 0)
    S('bookshelf', 6, 1)
    S('window', 8, 0)
    rug(m, 'rug_teal', 3, 4, 5, 3)
    S('table', 4, 4, base='detail2')     # the Go board
    S('plant', 1, 5)
    S('plant', 9, 5)
    mat(m, 5, 'mountain_view', 'goclub_door', 'green')
    m.npc('gc_demis', 3, 5, 'cameo_demis', script='mv.demis', facing='right')
    m.npc('gc_player', 6, 5, 'elder', script='mv.go_elder', facing='left')
    m.npc('gc_kid', 8, 3, 'kid_scientist', script='mv.go_kid', facing='down', movement='look')
    signs(m, [(4, 4), (5, 4), (4, 5), (5, 5)], 'mv.go_board')
    signs(m, [(6, 2), (7, 2)], 'mv.go_books')
    return m


def mv_house():
    m = room('mv_house', 11, 9, 'home', 'wood_b', 'home', 'BUNGALOW', seed=71)
    S = m.stamp
    S('window', 1, 0)
    S('tv', 3, 1)
    S('bookshelf', 6, 1)
    S('fridge', 9, 1)
    rug(m, 'rug_blue', 3, 4, 5, 3)
    S('sofa', 4, 6)
    S('plant', 1, 6)
    mat(m, 5, 'mountain_view', 'house_door', 'red')
    m.npc('mh_tutor', 2, 4, 'woman', script='mv.tutor', facing='right')
    m.npc('mh_kid', 8, 5, 'boy', script='mv.house_kid', facing='left', movement='look',
          evalScript='mv.house_kid_eval')
    signs(m, [(3, 2), (4, 2)], 'mv.house_tv')
    signs(m, [(6, 2), (7, 2)], 'mv.house_books')
    signs(m, [(9, 2)], 'mv.house_fridge')
    return m


def mv_garage():
    m = room('mv_garage', 12, 9, 'neighbor', 'wood_a', 'home', 'GARAGE STARTUP', seed=73)
    S = m.stamp
    S('whiteboard', 1, 0)
    S('desk_pc', 4, 1)
    S('desk_pc', 7, 1)
    S('lab_rack', 10, 2)
    S('boxes', 1, 6)
    S('boxes', 2, 6)
    S('plant', 10, 5)
    mat(m, 5, 'mountain_view', 'garage_door', 'green')
    m.npc('gs_founder', 5, 4, 'founder', script='mv.garage_founder', facing='down')
    m.npc('gs_cofounder', 8, 4, 'techie', script='mv.garage_cofounder', facing='down', movement='look')
    signs(m, [(1, 1), (2, 1)], 'mv.garage_board')
    signs(m, [(4, 2), (5, 2), (7, 2), (8, 2)], 'mv.garage_pc')
    signs(m, [(10, 3)], 'mv.garage_rack')
    signs(m, [(1, 6), (2, 6)], 'mv.garage_boxes')
    return m


# ============================================================================ the Stream Tower
def tower(id, w, h, name, seed, floor_no):
    m = room(id, w, h, 'gym_norm', 'gym_norm', 'gym_tower', name, seed=seed)
    if floor_no:
        m.tile('detail', w // 2, 0, 'floor_plaque_%d' % floor_no)
    return m


def stairs_up(m, x, to_map, gate=None, latch=None):
    """Up-stairs in the back wall at (x, 0): warps on row 1, an optional gate on them."""
    m.stamp('stairs_up_tower', x, 0)
    for i in (0, 1):
        m.warp(x + i, 1, to_map, 'entrance', facing='up', sfx='stairs')
    if gate:
        m.obj('door', x, 1, 2, 1, name=gate, id=gate, when='flag:' + latch, latch=latch)
    m.spawn('stairs', x, 2, facing='down')


def channel(m, cells, state='healthy'):
    conn_tiles(m, 'channel_' + state, cells)


def gym4_lobby():
    m = tower('gym4_lobby', 15, 12, 'STREAM TOWER', 81, 1)
    m.props['onEnterEarly'] = 'gym4.early_lobby'
    S = m.stamp
    S('tower_window_low', 2, 0)
    S('tower_window_low', 11, 0)
    S('banner_gym', 5, 0)
    S('banner_gym', 9, 0)
    stairs_up(m, 6, 'gym4_f1')
    # the stream comes in under the door and rises up the stairs (decor channel, x = 8)
    channel(m, {(8, y) for y in range(3, 10)})
    S('norm_fountain', 2, 4)
    S('norm_fountain', 11, 4)
    S('gym_statue', 3, 7)
    S('statue_plaque', 4, 8)
    S('gym_statue', 11, 7)
    S('statue_plaque', 10, 8)
    S('stairs_down_tower', 1, 8)       # B1: hard mode
    m.warp(1, 9, 'gym4_hard', 'entrance', facing='down', sfx='stairs')
    m.warp(2, 9, 'gym4_hard', 'entrance', facing='down', sfx='stairs')
    m.spawn('from_hard', 3, 9, facing='right')
    mat(m, 6, 'mountain_view', 'gym_door', 'teal')
    m.spawn('leader_return', 6, 4, facing='down')
    m.npc('g4_kaiming', 5, 6, 'kaiming', script='gym4.guide', facing='right')
    m.sign(4, 8, script='gym4.plaque_leader', anySide=True)
    m.sign(10, 8, script='gym4.plaque_badges', anySide=True)
    signs(m, [(2, 5), (3, 5), (11, 5), (12, 5)], 'gym4.lobby_fountain')
    m.sign(3, 8, script='gym4.statue', anySide=True)
    m.sign(11, 8, script='gym4.statue', anySide=True)
    m.sign(2, 1, script='gym4.window')
    m.sign(3, 1, script='gym4.window')
    return m


def gym4_f1():
    """2F SATURATION (15x14). The stream rises up x = 7 from the source (y 12) through three tanh
    gates on the channel at y = 10, 7, 4 to the TOP lamp (7,3). INIT DIAL 2x2 at (2,9); LEARN lever
    (statue_plaque) at (9,3); sleeping trainer on the mat at (12,6); stairs gate latched by gym4_f1."""
    m = tower('gym4_f1', 15, 14, 'STREAM TOWER 2F', 83, 2)
    m.props['onEnterEarly'] = 'gym4.early_f1'
    m.props['onEnter'] = 'gym4.enter_f1'
    S = m.stamp
    S('tower_window_low', 2, 0)
    S('tower_window_low', 9, 0)
    stairs_up(m, 11, 'gym4_f2', gate='f1_gate', latch='gym4_f1')
    channel(m, {(7, y) for y in range(3, 13)}, 'flood')
    S('init_dial_high', 2, 9)
    S('statue_plaque', 9, 3)
    S('sleep_mat', 12, 6)
    S('plant', 1, 3)
    for (x, y) in ((2, 9), (3, 9), (2, 10), (3, 10)):
        m.sign(x, y, script='gym4.dial_f1', anySide=True)
    m.sign(9, 3, script='gym4.learn_lever', anySide=True)
    for y in (4, 7, 10):
        m.sign(7, y, script='gym4.gate_f1', anySide=True, name='gate%d' % y)
    m.sign(7, 3, script='gym4.top_f1', anySide=True)
    m.sign(5, 1, script='gym4.board_f1')
    m.sign(6, 1, script='gym4.board_f1')
    mat(m, 3, 'gym4_lobby', 'stairs')
    m.npc('g4_ada', 12, 6, 'ace_f', script='gym4.ada', facing='down')
    return m


def gym4_f2():
    """3F DEPTH (32x12). The channel runs along y = 6 from x 3 (source) to x 29. Layers at
    x = 4..12 step 2 (1-5) and 16..28 step 2 (6-12), each with a lamp pad below it on row 8
    (triggers: the player's guess, then the run). A shutter at x = 15 (rows 2-5 and 7-10) opens
    when all five lamps first light (gym4_f2a). The halfway gauge is the channel cell x = 17
    (after layer 6). Gain dial at (1,8)."""
    m = tower('gym4_f2', 32, 12, 'STREAM TOWER 3F', 85, 3)
    m.props['onEnterEarly'] = 'gym4.early_f2'
    m.props['onEnter'] = 'gym4.enter_f2'
    S = m.stamp
    S('tower_window_mid', 3, 0)
    S('tower_window_mid', 9, 0)
    S('tower_window_mid', 19, 0)
    stairs_up(m, 29, 'gym4_f3', gate='f2_gate', latch='gym4_f2')
    channel(m, {(x, 6) for x in range(3, 30)}, 'healthy')
    S('init_dial_mid', 1, 8)
    for (x, y) in ((1, 8), (2, 8), (1, 9), (2, 9)):
        m.sign(x, y, script='gym4.dial_f2', anySide=True)
    for x in range(3, 30):
        m.obj('sign', x, 6, name='ch%d' % x, script='gym4.layer_f2', anySide=True, col=x)
    # the lamp pads (row 8, one under each layer): stand on the lamp you think will be the last one
    # lit, and the source opens (gym4.pad_f2). The halfway gauge is the channel sign at x = 17.
    for x in (4, 6, 8, 10, 12, 16, 18, 20, 22, 24, 26, 28):
        m.obj('trigger', x, 8, name='pad%d' % x, script='gym4.pad_f2', col=x)
    m.obj('door', 15, 2, 1, 4, name='shutter_n', id='shutter_n', when='flag:gym4_f2a', latch='gym4_f2a')
    m.obj('door', 15, 7, 1, 4, name='shutter_s', id='shutter_s', when='flag:gym4_f2a', latch='gym4_f2a')
    m.sign(11, 1, script='gym4.board_f2')
    m.sign(12, 1, script='gym4.board_f2')
    mat(m, 5, 'gym4_f1', 'stairs')
    m.npc('g4_bo', 22, 9, 'ace_m', script='gym4.bo', facing='left', sight=4, trainer='gym4_b', sightScript='gym4.bo')
    return m


def gym4_f3():
    """4F BATCH (26x13). Channel y = 7, x 3..21 (source 3, layers x = 7..19 step 2, lamp 21).
    Station slots: x = 5 (before layer 1) and 8, 10, ..., 18 (after layers 1-6) - sign objects on the
    channel. Valves B, C, D: plaques at (2,10), (3,10), (4,10) (valve A is always open)."""
    m = tower('gym4_f3', 26, 13, 'STREAM TOWER 4F', 87, 4)
    m.props['onEnterEarly'] = 'gym4.early_f3'
    m.props['onEnter'] = 'gym4.enter_f3'
    S = m.stamp
    S('tower_window_high', 3, 0)
    S('tower_window_high', 15, 0)
    stairs_up(m, 23, 'gym4_top', gate='f3_gate', latch='gym4_f3')
    channel(m, {(x, 7) for x in range(3, 22)}, 'healthy')
    for x in (2, 3, 4):
        S('statue_plaque', x, 10)
    S('norm_fountain', 21, 9)
    for (x, k) in ((2, 1), (3, 2), (4, 3)):
        m.obj('sign', x, 10, name='valve%d' % k, script='gym4.valve', anySide=True, idx=k)
    for x in range(3, 22):
        m.obj('sign', x, 7, name='c%d' % x, script='gym4.slot', anySide=True, col=x)
    for (x, y) in ((21, 9), (22, 9), (21, 10), (22, 10)):
        m.sign(x, y, script='gym4.station_rack', anySide=True)
    m.sign(11, 1, script='gym4.board_f3')
    m.sign(12, 1, script='gym4.board_f3')
    mat(m, 6, 'gym4_f2', 'stairs')
    m.npc('g4_cy', 20, 4, 'scholar', script='gym4.cy', facing='left', sight=3, trainer='gym4_c', sightScript='gym4.cy')
    return m


def gym4_hard():
    """B1 HARD MODE (15x11): gates A, B, C at x = 3, 7, 11 on row 5 with their own dials (plaques
    one row down). Inlets are drawn by the script (spouts over the wall). Reset pad at (13,8)."""
    m = tower('gym4_hard', 15, 11, 'STREAM TOWER B1', 89, 0)
    m.props['onEnterEarly'] = 'gym4.early_hard'
    m.props['onEnter'] = 'gym4.enter_hard'
    S = m.stamp
    for gx in (3, 7, 11):
        channel(m, {(gx, y) for y in range(2, 6)}, 'healthy')
        S('statue_plaque', gx, 6)
    S('trophy', 13, 3)
    for k, gx in enumerate((3, 7, 11)):
        m.obj('sign', gx, 5, name='hg%d' % k, script='gym4.hard_gate', anySide=True, idx=k)
        m.obj('sign', gx, 6, name='hd%d' % k, script='gym4.hard_dial', anySide=True, idx=k)
    m.sign(13, 3, script='gym4.hard_plaque', anySide=True)
    m.sign(5, 1, script='gym4.board_hard')
    m.sign(6, 1, script='gym4.board_hard')
    m.obj('trigger', 13, 8, name='hard_reset', script='gym4.hard_reset')
    S('stairs_up_tower', 1, 0)
    m.warp(1, 1, 'gym4_lobby', 'from_hard', facing='up', sfx='stairs')
    m.warp(2, 1, 'gym4_lobby', 'from_hard', facing='up', sfx='stairs')
    m.spawn('entrance', 1, 2, facing='down')
    return m


def gym4_top():
    m = tower('gym4_top', 15, 12, 'STREAM TOWER 5F', 91, 5)
    S = m.stamp
    S('tower_window_high', 1, 0)
    S('tower_window_high', 12, 0)
    S('banner_gym', 4, 0)
    S('banner_gym', 10, 0)
    S('gym_dais', 6, 2)
    # the whole tower's stream arrives here: two healthy channels from the back wall into the
    # fountains, a NORMALIZE station drawn on each (gym4.early_top)
    m.props['onEnterEarly'] = 'gym4.early_top'
    channel(m, {(2, y) for y in range(2, 5)}, 'healthy')
    channel(m, {(12, y) for y in range(2, 5)}, 'healthy')
    S('norm_fountain', 1, 5)
    S('norm_fountain', 12, 5)
    S('trophy', 5, 8)
    S('trophy', 9, 8)
    mat(m, 7, 'gym4_lobby', 'leader_return')
    m.spawn('challenger', 7, 4, facing='up')
    m.npc('g4_ioffe', 7, 2, 'leader_ioffe', script='gym4.ioffe', facing='down')
    m.trigger(6, 6, 3, 1, 'gym4.leader_intro', unlessFlag='gym4_leader_intro')
    signs(m, [(2, 5), (12, 5)], 'gym4.top_fountain')
    for (x, y) in ((2, 3), (12, 3)):
        m.sign(x, y, script='gym4.top_stream', anySide=True)
    signs(m, [(5, 8), (9, 8)], 'gym4.trophy')
    return m


def build_all():
    return [town(), mv_center(), mv_mart(), mv_museum(), mv_expo(), mv_goclub(), mv_house(), mv_garage(),
            gym4_lobby(), gym4_f1(), gym4_f2(), gym4_f3(), gym4_hard(), gym4_top()]
