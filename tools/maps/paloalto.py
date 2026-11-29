"""Palo Alto (Stage 3a): the university town, its interiors, and the Embedding Gym (Gym 3).

    palo_alto       outdoor town (40x58). Creek with El Palo Alto at the north (San Francisquito
                    Creek, tall-grass banks: encounters `palo_alto_creek`), downtown (Model Center,
                    Token Mart, bookshop, Blue Bit Coffee, the garage), Sand Hill... no: the quad
                    (library, fountain, arcade, university gate), the Embedding Gym east of the road
                    with the town's PROXY leaderboard screen, the arboretum (encounters
                    `palo_alto_arboretum`), the bike lane, houses, and the south gap where the
                    library's archive crates block the road until EMBED moves them.
    pa_center pa_mart pa_library pa_bookshop pa_cafe pa_garage pa_dorm pa_house_a pa_house_b pa_house_c
    gym3_hall       Embedding Gym lobby (guide)
    gym3_embed      room 1 THE EMBEDDING HALL: push nine cry blocks to the spots their calls put them in
    gym3_hidden     room 2 THE HIDDEN LAYER: two neuron lines over a map of the tokens
    gym3_wings      room 3 hub: the CAPACITY dial, TRAIN / DEV / TEST doors, the side door
    gym3_train gym3_dev   the TRAIN and DEV wings (study desk, exam desk)
    gym3_test       the TEST wing (the theft), the service stairs down, the grand stair up
    gym3_stacks     the closed stacks under the gym (the chase: Pia, Rex, Admin Quota)
    gym3_leader     Leader Bengio

Seams (agreed with CONTENT-S3B/S3C): the road (sidewalk) crosses the NORTH edge at x = 19..20 into
`el_camino` and the SOUTH edge at x = 19..20 into `route_237`, offset 0 both ways. Only the road
cells are walkable on both edge rows. The connections are declared whether or not those maps
exist yet (the engine warns and treats a missing neighbour as a wall); debug spawn `north_gate`.

The letter blocks of room 1 and the token map of room 2 are mirrored in
src/game/content/embeddings.ts (HALL_TOKENS / EMBED_MAP; the test reads HALL_START from here).
Scripts: src/game/content/paloalto.ts (town) and gym3.ts (gym).
"""
from mapdsl import MapDef  # noqa: F401
from interiors import room, rug, counter, signs
from menlo import mat, rope, hedge_tall

W, H = 40, 58
ROAD = (19, 20)
NORTH_MAP, SOUTH_MAP = 'el_camino', 'route_237'
GYM_ROOMS = ('gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_train', 'gym3_dev', 'gym3_test',
             'gym3_stacks', 'gym3_leader')

# room 1: the floor map (x0, y0, x1, y1, first east column, first south row: embeddings.ts HALL_FIELD) and the
# cry blocks' starting cells, every one in the wrong neighbourhood (embeddings.test.ts checks both)
HALL_FIELD = (2, 3, 11, 10, 7, 7)
HALL_START = {'KO': (9, 4), 'RA': (4, 6), 'MI': (4, 9), 'TU': (9, 8), 'KU': (3, 4), 'TA': (8, 9), 'MO': (5, 7), 'RI': (2, 8),
              'ZE': (10, 9)}
# the autopilot's solution (stage3a.cjs; the test plays it): the eight board cries, then ZE, which sits among MO and
# RI (a wrong spot) until it is pushed north and west to KO and MI
HALL_SOLUTION = [('KO', 'left', 4), ('RA', 'right', 4), ('MI', 'up', 4), ('TU', 'up', 3), ('RI', 'right', 6), ('KU', 'down', 4),
                 ('TA', 'left', 4), ('MO', 'right', 4), ('ZE', 'up', 5), ('ZE', 'left', 4)]
# room 2: the token map (embeddings.ts EMBED_MAP, origin -4,-1) drawn at floor tile MAP_TILE
MAP_TILE = (4, 5)
EMBED_MAP = {'A': (-4, -1), 'O': (-3, -1), 'U': (-4, 0), 'I': (-3, 0), 'B': (-1, -1), 'H': (0, 0), 'P': (1, -1), '.': (3, 0)}

LEGEND = {
    '.': 'grass', ',': 'calm', 'T': 'forest', 's': ('area', 'sidewalk'), 'q': ('area', 'plaza'),
    'k': ('area', 'bike_lane'), '"': 'tall', '~': ('area', 'water'), 'h': ('fence', 'white'),
    'r': ('tile', 'flower_red'), 'y': ('tile', 'flower_yellow'), 'w': ('tile', 'flower_white'), 'p': ('tile', 'flower_pink'),
    'b': ('tile', 'bush'), 'o': ('tile', 'rock'), 'u': ('tile', 'stump'),
}


def town_rows():
    g = [['.'] * W for _ in range(H)]

    def fill(x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                g[y][x] = ch
    fill(0, 0, 1, H - 1, 'T')
    fill(38, 0, W - 1, H - 1, 'T')
    fill(0, 0, W - 1, 2, 'T')
    fill(0, 54, W - 1, H - 1, 'T')
    # the creek: tall-grass banks, water, the road bridge
    fill(2, 3, 16, 4, '"')
    fill(23, 3, 37, 4, '"')
    fill(2, 5, 37, 7, '~')
    fill(17, 5, 22, 7, ',')                       # bridge deck painted later
    fill(2, 8, 13, 9, '"')
    fill(24, 8, 37, 9, '"')
    # the road: sidewalk from edge to edge
    fill(ROAD[0], 0, ROAD[1], H - 1, 's')
    # downtown sidewalk (doors on row 17)
    fill(2, 18, 37, 18, 's')
    # the quad (west of the road)
    fill(3, 27, 18, 40, 'q')
    # the gym forecourt and the leaderboard square (east)
    fill(22, 30, 35, 32, 'q')
    fill(22, 23, 26, 29, 'q')
    # arboretum tall grass (east, north of the gym)
    fill(28, 19, 37, 22, '"')
    # bike lane (3 rows) with sidewalks either side
    fill(2, 41, 37, 41, 's')
    fill(2, 42, 37, 44, 'k')
    fill(2, 45, 37, 45, 's')
    # the south gap: only the road; the archive crates sit in row 54 (puzzle objects)
    fill(17, 54, 18, 54, ',')
    fill(21, 54, 22, 54, ',')
    for (x, y, ch) in ((3, 11, 'y'), (15, 13, 'p'), (16, 16, 'w'), (22, 12, 'r'), (34, 11, 'q'),
                       (5, 21, 'p'), (4, 25, 'y'), (16, 22, 'r'), (36, 25, 'w'), (24, 36, 'p'), (36, 38, 'y'),
                       (3, 48, 'r'), (15, 50, 'w'), (24, 51, 'y'), (36, 50, 'p'), (13, 47, 'b'), (2, 52, 'b'),
                       (37, 52, 'o'), (16, 48, 'u'), (27, 38, 'b')):
        if ch == 'q':
            ch = 'b'
        g[y][x] = ch
    return [''.join(r) for r in g]


def deck_ns(m, x0, y0, x1, y1):
    """A north-south road bridge over the creek: deck pieces on the ground, rails down both sides."""
    ts, first = m.ts('exterior')
    D = ts.cat['autotiles']['bridge_deck']
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            v = 'n' if y == y0 else 's' if y == y1 else ''
            hz = 'w' if x == x0 else 'e' if x == x1 else ''
            m.set('ground', x, y, first + D[(v + hz) or 'c'])
    for y in range(y0, y1 + 1):
        m.set('over', x0, y, first + D['rail_w'])
        m.set('over', x1, y, first + D['rail_e'])


def arcade_run(m, x0, x1, y, opens=()):
    for x in range(x0, x1 + 1):
        k = 'l' if x == x0 else 'r' if x == x1 else 'open' if x in opens else 'm'
        m.stamp('arcade_' + k, x, y)


def town():
    props = {'name': 'PALO ALTO', 'music': 'palo_alto', 'onEnter': 'pa.enter', 'onEnterEarly': 'pa.early',
             'connections': '{"north": {"map": "%s", "offset": 0}, "south": {"map": "%s", "offset": 0}}' % (NORTH_MAP, SOUTH_MAP)}
    m = MapDef('palo_alto', W, H, tilesets=['exterior', 'exterior2'], props=props)
    rows = town_rows()
    m.paint(rows, LEGEND, scatter=25)
    deck_ns(m, 18, 5, 21, 7)
    for x in (17, 22):                      # the grass beside the bridge is the bank: keep it off-limits
        for y in (5, 6, 7):
            m.tile('detail', x, y, 'reeds')
    ts, first = m.ts('exterior')
    bl = ts.cat['autotiles']['bike_lane']
    for (x, k) in ((6, 'glyph_h'), (11, 'arrow_e'), (28, 'glyph_h'), (33, 'arrow_w')):
        m.set('ground', x, 43, first + bl[k])
    S = m.stamp
    # ---------------------------------------------------------------- the creek
    S('tree_b', 15, 8)                       # El Palo Alto, the tall tree (foot 15..16, 9..10)
    m.tile('detail', 17, 10, 'sign_wood')
    m.tile('detail', 10, 6, 'lilypad')
    m.tile('detail', 30, 6, 'lilypad')
    m.tile('detail', 26, 7, 'reeds')
    m.tile('detail', 3, 8, 'goose') if False else None
    # ---------------------------------------------------------------- downtown
    S('model_center', 3, 12)                 # doors (5,17),(6,17)
    S('token_mart', 10, 11)                  # door (12,17)
    S('bookshop', 23, 11)                    # door (25,17)
    S('cafe', 29, 11)                        # Blue Bit Coffee, door (31,17)
    S('shed', 35, 13)                        # the garage, door (36,17)
    S('bike_rack', 8, 18) if False else None
    for (x, y) in ((15, 17), (2, 19)):
        S('bike_rack', x, y)
    S('streetlight_modern', 17, 16)
    S('streetlight_modern', 22, 16)
    S('kiosk_poster', 9, 15) if False else None
    m.tile('detail', 34, 17, 'bike_colourful')
    m.tile('detail', 2, 17, 'planter')
    # ---------------------------------------------------------------- the quad
    S('library_main', 5, 19)                 # door (9,26)
    S('fountain_quad', 9, 30)
    S('palm_tree', 3, 27)
    S('palm_tree', 15, 27)
    S('palm_tree', 3, 30)
    S('palm_tree', 15, 30)
    S('kiosk_poster', 13, 29)
    arcade_run(m, 3, 17, 34, opens=(6, 9, 14))
    S('university_gate', 7, 37)              # walk through (9,40)
    m.tile('detail', 5, 39, 'bike_colourful')
    S('bike_rack', 12, 39)
    S('bench', 6, 28)
    m.tile('detail', 12, 33, 'pigeon')
    m.tile('detail', 6, 31, 'pigeon')
    # ---------------------------------------------------------------- east: leaderboard square, the gym, arboretum
    S('scoreboard_blank', 23, 23, tileset='exterior2')   # the town's PROXY board (rows 23-25; paloalto.ts draws the score)
    S('gym_embedding', 28, 24)               # door (31,29)
    S('eucalyptus', 22, 19)
    S('eucalyptus', 35, 15) if False else None
    S('food_truck', 33, 33)
    S('streetlight_modern', 27, 30)
    S('streetlight_modern', 35, 29)
    S('dorm', 23, 33)                        # doors (25,40),(26,40)
    S('bungalow', 30, 37)                    # door (32,40)
    # ---------------------------------------------------------------- south: houses, the archive truck
    S('bungalow_blue', 4, 47)                # door (6,50)
    S('bungalow', 26, 47)                    # door (28,50)
    S('house_green', 9, 46)                  # door (11,52)
    S('eucalyptus', 33, 46)
    S('oak_tree', 14, 47) if False else None
    S('bike_rack', 22, 46)
    m.tile('detail', 16, 53, 'crate')
    m.tile('detail', 23, 53, 'crate')
    town_objects(m)
    return m


def town_objects(m):
    m.zone(0, 0, W, H, 'PALO ALTO', music='palo_alto')
    m.zone(2, 3, 36, 7, 'SAN FRANCISQUITO CREEK', music='palo_alto', encounters='palo_alto_creek')
    m.zone(27, 19, 11, 4, 'THE ARBORETUM', music='palo_alto', encounters='palo_alto_arboretum')
    m.zone(3, 27, 16, 14, 'THE QUAD', music='palo_alto')
    # arrivals / doors
    m.spawn('north_gate', 19, 2, facing='down')
    m.spawn('south_gate', 19, 52, facing='up')
    m.spawn('center_door_front', 5, 18, facing='down')
    m.door(5, 17, 'pa_center', 'entrance', 'center_door')
    m.warp(6, 17, 'pa_center', 'entrance', facing='up')
    m.door(12, 17, 'pa_mart', 'entrance', 'mart_door')
    m.door(25, 17, 'pa_bookshop', 'entrance', 'bookshop_door')
    m.door(31, 17, 'pa_cafe', 'entrance', 'cafe_door')
    m.door(36, 17, 'pa_garage', 'entrance', 'garage_door')
    m.door(9, 26, 'pa_library', 'entrance', 'library_door')
    m.door(31, 29, 'gym3_hall', 'entrance', 'gym_door')
    m.door(25, 40, 'pa_dorm', 'entrance', 'dorm_door')
    m.warp(26, 40, 'pa_dorm', 'entrance', facing='up')
    m.door(32, 40, 'pa_house_a', 'entrance', 'house_a_door')
    m.door(6, 50, 'pa_house_b', 'entrance', 'house_b_door')
    m.door(28, 50, 'pa_house_c', 'entrance', 'house_c_door')
    m.door(11, 52, 'pa_house_d', 'entrance', 'house_d_door')
    m.spawn('gym_front', 31, 30, facing='down')
    # signs
    m.sign(17, 10, script='pa.el_palo_alto', anySide=True)
    m.sign(15, 10, script='pa.el_palo_alto', anySide=True)
    m.sign(16, 10, script='pa.el_palo_alto', anySide=True)
    for x in (24, 25):
        m.sign(x, 25, script='pa.leaderboard', anySide=True)
    m.sign(29, 29, script='pa.gym_sign', anySide=True) if False else None
    for (x, y) in ((15, 17), (16, 17), (2, 19), (3, 19), (12, 39), (13, 39), (22, 46), (23, 46)):
        m.sign(x, y, script='pa.bike_rack', anySide=True)
    for (x, y) in ((9, 31), (10, 31), (11, 31), (9, 32), (11, 32), (10, 32)):
        m.sign(x, y, script='pa.fountain', anySide=True)
    for (x, y) in ((33, 35), (34, 35), (35, 35), (36, 35)):
        m.sign(x, y, script='pa.food_truck', anySide=True)
    m.sign(13, 30, script='pa.kiosk', anySide=True)
    m.sign(6, 28, script='pa.bench', anySide=True)
    m.sign(7, 28, script='pa.bench', anySide=True)
    m.sign(7, 40, script='pa.gate_plaque', anySide=True)
    m.sign(11, 40, script='pa.gate_plaque', anySide=True)
    m.sign(36, 16, script='pa.garage_plaque', anySide=True) if False else None
    m.sign(35, 17, script='pa.garage_plaque', anySide=True)
    m.sign(37, 17, script='pa.garage_plaque', anySide=True)
    m.sign(34, 17, script='pa.bike', anySide=True)
    m.sign(5, 39, script='pa.bike', anySide=True)
    for (x, y) in ((16, 53), (23, 53)):
        m.sign(x, y, script='pa.archive_crate', anySide=True)
    # items: two visible, four hidden
    m.item(36, 20, 'great_orb', 'item_pa_arboretum_orb')
    m.item(2, 26, 'big_patch', 'item_pa_quad_patch')
    m.item(14, 10, 'max_patch', 'item_pa_tree_patch', hidden=True)       # under El Palo Alto
    m.item(17, 33, 'cache_berry', 'item_pa_arcade_berry', hidden=True)   # behind the arcade pier
    m.item(37, 36, 'great_orb', 'item_pa_truck_orb', hidden=True)        # behind the food truck
    m.item(2, 51, 'retry_berry', 'item_pa_hedge_berry', hidden=True)
    # townsfolk
    m.npc('pa_greeter', 21, 9, 'girl', script='pa.greeter', facing='left', movement='look')
    m.npc('pa_naturalist', 13, 10, 'hiker', script='pa.naturalist', facing='right', movement='look')
    m.npc('pa_kid', 14, 18, 'boy', script='pa.bike_kid', facing='right', movement='look')
    m.npc('pa_shopper', 9, 19, 'woman', script='pa.shopper', facing='down', movement='wander', radius=1) if False else None
    m.npc('pa_tourist', 8, 33, 'man', script='pa.tourist', facing='up', movement='look')
    m.npc('pa_bragger', 13, 32, 'techie', script='pa.bragger', facing='left', movement='look')
    m.npc('pa_board_fan', 26, 27, 'commuter_f', script='pa.board_fan', facing='up', movement='look')
    m.npc('pa_vendor', 34, 32, 'barista', script='pa.vendor', facing='down')
    m.npc('pa_elder', 17, 49, 'elder', script='pa.elder', facing='left', movement='look')
    m.npc('pa_worker', 21, 52, 'engineer', script='pa.worker', facing='left', movement='look')
    m.npc('pa_runner', 30, 44, 'trainer_f', script='pa.runner', facing='left', movement='wander', radius=2)
    # trainers
    m.npc('pa_sasha', 16, 29, 'scholar', script='pa.sasha', facing='left', trainer='palo_alto_1', sight=3,
          sightScript='pa.sasha')
    m.npc('pa_remy', 10, 43, 'trainer_m', script='pa.remy', facing='right', trainer='palo_alto_2', sight=4,
          sightScript='pa.remy')
    # the gym is closed until Bengio is back from the library (pa_bengio_met)
    m.npc('pa_gym_note', 30, 30, 'man', script='pa.gym_note', facing='right', hideWhen='flag:pa_bengio_met | flag:badge_embedding')
    m.trigger(31, 30, 1, 1, 'pa.gym_closed', unlessFlag='pa_bengio_met')
    # Yilong waits at the gym door after you lose to him in the library (rematch: winner goes in first)
    m.npc('pa_yilong_door', 32, 30, 'yilong', script='pa.yilong_rematch', facing='left',
          showWhen='flag:rival2_lost & !flag:rival2_beaten')
    m.trigger(31, 30, 1, 1, 'pa.yilong_block', ifFlag='rival2_lost', unlessFlag='rival2_beaten')
    # after the theft: Engineer Tess at the leaderboard (her lines change with the board)
    m.npc('pa_tess', 22, 27, 'engineer', script='pa.tess', facing='up', showIfFlag='gym3_theft_done')
    # the board reveal plays the first time you step out of the gym after the theft
    m.trigger(30, 30, 3, 2, 'pa.board_reveal', ifFlag='gym3_theft_done', unlessFlag='pa_board_seen')
    # the archive crates: heavy blocks, EMBED slides each to its kin and clears the road
    # two kinds of crate (two colours): each road crate slides to the one of its own kind
    for (x, idn, kind) in ((17, 'kin_w', 'theses'), (22, 'kin_e', 'journals'), (19, 'crate_w', 'theses'), (20, 'crate_e', 'journals')):
        m.obj('block', x, 54, name=idn, id=idn, kind=kind, heavy=True)
    m.trigger(19, 52, 2, 1, 'pa.crates_hint', unlessFlag='pa_crates_seen')


# ============================================================================ interiors
def pa_center():
    m = room('pa_center', 13, 10, 'center', 'center', 'center', 'MODEL CENTER', seed=51)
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
    S('plant', 1, 7)
    mat(m, 6, 'palo_alto', 'center_door', 'teal')
    m.spawn('counter', 6, 5, facing='up')
    m.npc('pc_nurse', 6, 3, 'nurse', script='pa.nurse', facing='down')
    m.npc('pc_student', 3, 7, 'girl', script='pa.center_student', facing='right')
    m.npc('pc_prof', 10, 7, 'elder', script='pa.center_prof', facing='up', movement='look')
    signs(m, [(11, 7)], 'storage.open')
    signs(m, [(1, 6), (2, 6)], 'pa.center_bench')
    return m


def pa_mart():
    m = room('pa_mart', 12, 9, 'mart', 'mart', 'center', 'TOKEN MART', seed=53)
    S = m.stamp
    counter(m, 'shop', 1, 3, 4, register_at=2)
    S('window_violet', 1, 0)
    S('wall_emblem_mart', 6, 0)
    S('mart_shelf', 4, 1)
    S('mart_shelf', 6, 1)
    S('mart_shelf', 8, 1)
    S('mart_shelf_free', 6, 4)
    S('mart_shelf_free', 8, 4)
    S('crate_apples', 10, 6)
    S('plant', 10, 2)
    S('boxes', 1, 7)
    mat(m, 5, 'palo_alto', 'mart_door', 'violet')
    m.npc('pm_clerk', 2, 3, 'clerk', script='pa.clerk', facing='down')
    m.npc('pm_shopper', 7, 6, 'man', script='pa.mart_shopper', facing='up', movement='look')
    signs(m, [(5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], 'pa.mart_shelf')
    signs(m, [(6, 5), (7, 5), (8, 5), (9, 5)], 'pa.mart_aisle')
    return m


def pa_library():
    """The university library: shelves arranged by meaning (three unlabeled neighbourhoods for the
    overdue-books quest), the librarian, a reading table; Bengio returning books (pre-gym) and Yilong."""
    m = room('pa_library', 19, 14, 'library', 'library', 'palo_alto', 'UNIVERSITY LIBRARY', seed=55)
    m.props['onEnter'] = 'pa.library_enter'
    S = m.stamp
    S('card_catalogue', 1, 1)
    S('window_blue', 3, 0)
    S('globe', 6, 2)
    S('clock', 9, 0)
    S('window_blue', 12, 0)
    S('rolling_ladder', 15, 1)
    S('card_catalogue', 17, 1)
    # three shelf neighbourhoods: WEST (water), MIDDLE (food), EAST (birds)
    # (A-7) the themed stamps: blue spines and a drop plate, food colours and an apple, greens and a bird
    for (x, y) in ((2, 4), (2, 7)):
        S('shelf_water_3x2', x, y)
    for (x, y) in ((8, 4), (8, 7)):
        S('shelf_food_3x2', x, y)
    for (x, y) in ((14, 4), (14, 7)):
        S('shelf_birds_3x2', x, y)
    S('reading_table', 7, 10)
    S('plant_palm', 1, 10)
    S('plant_palm', 17, 10)
    for y in range(2, 12):
        m.tile('detail', 12, y, 'runner_green_v') if False else None
    counter(m, 'library', 13, 16, 11)
    mat(m, 9, 'palo_alto', 'library_door', 'red')
    m.spawn('scene', 9, 9, facing='up')
    m.npc('pl_librarian', 14, 10, 'woman', script='pa.librarian', facing='down')
    m.npc('pl_student', 5, 10, 'boy', script='pa.library_student', facing='right', movement='look')
    m.npc('pl_bengio', 11, 3, 'leader_bengio', script='pa.library_bengio', facing='left', hideIfFlag='pa_bengio_met')
    m.npc('pl_yilong', 5, 3, 'yilong', script='pa.library_yilong', facing='right',
          showWhen='flag:pa_bengio_met & !flag:rival2_beaten & !flag:rival2_lost')
    signs(m, [(2, 5), (3, 5), (4, 5), (2, 8), (3, 8), (4, 8)], 'pa.shelf_west')
    signs(m, [(8, 5), (9, 5), (10, 5), (8, 8), (9, 8), (10, 8)], 'pa.shelf_middle')
    signs(m, [(14, 5), (15, 5), (16, 5), (14, 8), (15, 8), (16, 8)], 'pa.shelf_east')
    signs(m, [(1, 2), (17, 2)], 'pa.card_catalogue')
    signs(m, [(6, 3)], 'pa.globe')
    signs(m, [(7, 10), (8, 10), (9, 10), (7, 11), (8, 11), (9, 11)], 'pa.reading_table')
    return m


def pa_bookshop():
    m = room('pa_bookshop', 11, 9, 'home', 'wood_b', 'palo_alto', 'BOOKSHOP', seed=57)
    S = m.stamp
    S('bookshelf', 1, 1)
    S('bookshelf', 3, 1)
    S('window', 5, 0)
    S('bookshelf', 7, 1)
    S('plant', 9, 1)
    S('shelf_2x2', 1, 5, tileset='interior') if False else None
    rug(m, 'rug_red', 3, 4, 5, 3)
    S('table', 4, 5)
    S('boxes', 9, 6)
    S('boxes', 1, 7)
    mat(m, 5, 'palo_alto', 'bookshop_door', 'red')
    m.npc('pb_tutor', 2, 4, 'scholar', script='pa.tutor', facing='right')
    m.npc('pb_owner', 8, 4, 'elder', script='pa.bookshop_owner', facing='left')
    signs(m, [(1, 2), (2, 2), (3, 2), (4, 2)], 'pa.bookshop_shelf')
    signs(m, [(7, 2), (8, 2)], 'pa.bookshop_bestsellers')
    signs(m, [(4, 5), (5, 5), (4, 6), (5, 6)], 'pa.bookshop_table')
    return m


def pa_cafe():
    m = room('pa_cafe', 12, 9, 'clubhouse', 'clubhouse', 'palo_alto', 'BLUE BIT COFFEE', seed=59)
    S = m.stamp
    S('window_blue', 1, 0)
    S('espresso_machine', 4, 1)
    S('poster_frame', 6, 0)
    S('window_blue', 9, 0)
    counter(m, 'shop', 2, 6, 3)
    S('table', 2, 5)
    S('table', 7, 5)
    S('plant_fig', 10, 2)
    S('stool', 9, 6) if False else None
    mat(m, 5, 'palo_alto', 'cafe_door', 'red')
    m.npc('cf_barista', 5, 2, 'barista', script='pa.barista', facing='down')
    m.npc('cf_vc', 9, 6, 'vc', script='pa.cafe_vc', facing='left')
    m.npc('cf_founder', 1, 6, 'founder', script='pa.cafe_founder', facing='right')
    signs(m, [(4, 2)], 'pa.cafe_machine')
    signs(m, [(6, 1)], 'pa.cafe_menu')
    signs(m, [(2, 5), (3, 5), (2, 6), (3, 6)], 'pa.cafe_table_a')
    signs(m, [(7, 5), (8, 5), (7, 6), (8, 6)], 'pa.cafe_table_b')
    return m


def pa_garage():
    m = room('pa_garage', 11, 8, 'lab', 'lab', 'palo_alto', 'THE GARAGE', seed=61)
    S = m.stamp
    S('lab_shelf', 1, 1)
    S('whiteboard', 4, 0)
    S('lab_table', 6, 1) if False else None
    S('lab_rack', 7, 1)
    S('lab_rack', 8, 1)
    S('boxes', 9, 3)
    S('table', 3, 4)
    S('boxes', 1, 5)
    mat(m, 5, 'palo_alto', 'garage_door', 'red')
    m.npc('gg_founder_a', 2, 3, 'founder', script='pa.garage_a', facing='right')
    m.npc('gg_founder_b', 6, 4, 'techie', script='pa.garage_b', facing='left')
    signs(m, [(1, 2), (2, 2)], 'pa.garage_shelf')
    signs(m, [(4, 1), (5, 1)], 'pa.garage_whiteboard')
    signs(m, [(7, 2), (8, 2)], 'pa.garage_rack')
    signs(m, [(3, 4), (4, 4), (3, 5), (4, 5)], 'pa.garage_table')
    return m


def pa_dorm():
    m = room('pa_dorm', 13, 9, 'bedroom', 'wood_a', 'palo_alto', 'DORM', seed=63)
    S = m.stamp
    S('bed', 1, 1)
    S('desk_pc', 3, 1)
    S('window', 6, 0)
    S('bookshelf', 8, 1)
    S('bed', 11, 1)
    rug(m, 'rug_blue', 4, 4, 5, 3)
    S('cushion', 6, 5, base='detail2')
    S('boxes', 1, 6)
    S('boxes', 2, 6)
    S('plant', 11, 5)
    mat(m, 6, 'palo_alto', 'dorm_door', 'green')
    m.npc('dm_mina', 3, 4, 'woman', script='pa.mina', facing='right')
    m.npc('dm_roommate', 10, 4, 'boy', script='pa.roommate', facing='left', movement='look')
    signs(m, [(3, 2), (4, 2)], 'pa.dorm_pc')
    signs(m, [(8, 2), (9, 2)], 'pa.dorm_shelf')
    signs(m, [(1, 6), (2, 6)], 'pa.dorm_boxes')
    return m


def house(id, theme, floor, name, seed, door_spawn, npcs, extra):
    m = room(id, 11, 9, theme, floor, 'palo_alto', name, seed=seed)
    S = m.stamp
    S('window', 1, 0)
    S('clock', 3, 0)
    S('bookshelf', 4, 1)
    S('tv', 7, 1)
    S('plant', 9, 1)
    rug(m, 'rug_red' if seed % 2 else 'rug_teal', 3, 4, 5, 2)
    S('table', 4, 4, base='detail2')
    S('plant', 1, 6)
    mat(m, 5, 'palo_alto', door_spawn, 'red')
    for (nid, x, y, sprite, script, facing) in npcs:
        m.npc(nid, x, y, sprite, script=script, facing=facing, movement='look' if facing != 'down' else 'static')
    signs(m, [(4, 2), (5, 2)], extra + '_shelf')
    signs(m, [(7, 2), (8, 2)], extra + '_tv')
    signs(m, [(4, 4), (5, 4), (4, 5), (5, 5)], extra + '_table')
    return m


def pa_house_a():
    return house('pa_house_a', 'home', 'wood_b', 'BUNGALOW', 65, 'house_a_door',
                 [('ha_prof', 2, 4, 'elder', 'pa.retired_prof', 'right'), ('ha_cat', 8, 6, 'girl', 'pa.house_a_kid', 'left')], 'pa.ha')


def pa_house_b():
    return house('pa_house_b', 'neighbor', 'wood_a', 'BUNGALOW', 66, 'house_b_door',
                 [('hb_dad', 7, 4, 'man', 'pa.house_b_dad', 'left'), ('hb_kid', 2, 6, 'boy', 'pa.house_b_kid', 'right')], 'pa.hb')


def pa_house_c():
    return house('pa_house_c', 'home', 'wood_a', 'BUNGALOW', 67, 'house_c_door',
                 [('hc_vc', 2, 4, 'vc', 'pa.house_c_vc', 'right'), ('hc_teen', 8, 6, 'woman', 'pa.house_c_teen', 'left')], 'pa.hc')


def pa_house_d():
    return house('pa_house_d', 'neighbor', 'wood_b', 'HOUSE', 68, 'house_d_door',
                 [('hd_gran', 7, 4, 'elder', 'pa.house_d_gran', 'left')], 'pa.hd')


# ============================================================================ the Embedding Gym
def gym_room(id, w, h, name, seed, theme='gym_embedding'):
    floor = 'starfield' if theme == 'gym_embedding' else 'library'
    return room(id, w, h, theme, floor, 'gym', name, seed=seed)


def statue_cluster(m, x, y, shapes, tint):
    for i, sh in enumerate(shapes):
        m.stamp('statue_%s_%s' % (sh, tint), x + i, y)


def gym3_hall():
    m = gym_room('gym3_hall', 15, 12, 'EMBEDDING GYM', 71)
    m.props['onEnterEarly'] = 'gym3.early_hall'
    S = m.stamp
    S('banner_gym', 1, 0)
    S('banner_gym', 13, 0)
    S('scoreboard', 3, 0)
    S('stairs_up', 7, 0)
    S('chalkboard', 10, 0)
    # three tints of statue, three clusters: alike things stand together
    statue_cluster(m, 2, 4, ['bird', 'fox'], 'gold')
    statue_cluster(m, 11, 4, ['robot', 'sprout'], 'cyan')
    statue_cluster(m, 2, 8, ['serpent', 'fish'], 'rose')
    S('trophy', 13, 8)
    for y in range(3, 10):
        m.tile('ground', 7, y, 'constellation_v')
    m.tile('ground', 7, 6, 'constellation_node')
    m.warp(7, 1, 'gym3_embed', 'entrance', facing='up', sfx='stairs')
    m.warp(8, 1, 'gym3_embed', 'entrance', facing='up', sfx='stairs')
    m.spawn('stairs', 7, 2, facing='down')
    m.spawn('leader_return', 8, 6, facing='down')
    mat(m, 7, 'palo_alto', 'gym_door', 'green')
    m.npc('g3_guide', 6, 8, 'man', script='gym3.guide', facing='right')
    m.sign(3, 1, script='gym3.scoreboard')
    m.sign(4, 1, script='gym3.scoreboard')
    for x in (10, 11, 12):
        m.sign(x, 1, script='gym3.hall_board')
    signs(m, [(2, 5), (3, 5)], 'gym3.statues_gold')
    signs(m, [(11, 5), (12, 5)], 'gym3.statues_cyan')
    signs(m, [(2, 9), (3, 9)], 'gym3.statues_rose')
    signs(m, [(13, 8)], 'gym3.trophy')
    return m


def gate_alcove(m, x_rope, y_rope, gate, flag_when, latch, stairs_x, to_map):
    """Stairs up in the top-right alcove behind a rope line with a gate (door object)."""
    m.stamp('stairs_up', stairs_x, 0)
    m.warp(stairs_x, 1, to_map, 'entrance', facing='up', sfx='stairs')
    m.warp(stairs_x + 1, 1, to_map, 'entrance', facing='up', sfx='stairs')
    m.spawn('stairs', stairs_x, 2, facing='down')
    cells = {(x_rope, y) for y in range(2, y_rope)} | {(x, y_rope) for x in range(x_rope, m.w - 1)}
    cells -= {gate}
    m.tile('detail', gate[0], gate[1], 'rope_velvet_post') if False else None
    rope_velvet(m, cells)
    m.obj('door', gate[0], gate[1], 1, 1, name='gate', id='gate', when=flag_when, latch=latch)


def rope_velvet(m, cells):
    ts, first = m.ts('interior')
    a = ts.cat['autotiles']['rope_velvet']
    cells = set(cells)
    for (x, y) in cells:
        w_, e_ = (x - 1, y) in cells, (x + 1, y) in cells
        nm = 'm' if (w_ and e_) else 'l' if e_ else 'r' if w_ else 'post'
        m.set('detail', x, y, first + a[nm])


def gym3_embed():
    """Room 1 THE EMBEDDING HALL (17x13). The floor map x 2..11 / y 3..10 in four neighbourhoods (gym3.ts draws
    the cross and the tags: west heard FIRST, east SECOND, north calls ending "!", south "?"); nine cry blocks;
    the "!" calls board (chalkboard 2..4 / 0..1) and the "?" calls board (8..10); the alcove (x 13..15, y 2..4)
    behind a velvet rope with the gate (14,5); reset pad (15,10); Student Kira (15,8)."""
    m = gym_room('gym3_embed', 17, 13, 'EMBEDDING GYM', 73)
    m.props['onEnterEarly'] = 'gym3.early_embed'
    m.props['onEnter'] = 'gym3.enter_embed'
    S = m.stamp
    S('chalkboard', 2, 0)
    S('banner_gym', 6, 0)
    S('chalkboard', 8, 0)
    gate_alcove(m, 12, 5, (14, 5), 'flag:gym3_r1', 'gym3_r1', 14, 'gym3_hidden')
    for (t, (x, y)) in HALL_START.items():
        m.obj('block', x, y, name='cry_' + t, id='cry_' + t, kind='a', glyph=t)
    m.obj('reset', 15, 10, name='reset', id='reset')
    for x in (2, 3, 4):
        m.sign(x, 1, script='gym3.slot_board')
    for x in (8, 9, 10):
        m.sign(x, 1, script='gym3.slot_board2')
    S('statue_plaque', 13, 7)
    m.sign(13, 7, script='gym3.embed_plaque', anySide=True)
    mat(m, 8, 'gym3_hall', 'stairs', 'green')
    m.npc('g3_kira', 15, 8, 'ace_f', script='gym3.kira', facing='left', sight=2, trainer='gym3_a', sightScript='gym3.kira')
    return m


def gym3_hidden():
    """Room 2 THE HIDDEN LAYER (17x13). The token map: tokens at MAP_TILE + EMBED_MAP (x 4..11, y 5..6),
    a rope ring around the map x 3..13 / y 4..8 (walkable inside); neuron plinths N1 (2,9) and N2 (14,9);
    the TRAIN cards board; the alcove gate (14,5) like room 1; TA Omar."""
    m = gym_room('gym3_hidden', 17, 13, 'EMBEDDING GYM', 75)
    m.props['onEnterEarly'] = 'gym3.early_hidden'
    m.props['onEnter'] = 'gym3.enter_hidden'
    S = m.stamp
    S('chalkboard', 2, 0)
    S('banner_gym', 6, 0)
    S('whiteboard', 8, 0)                    # the TRAIN score, written on it by gym3.ts
    gate_alcove(m, 12, 3, (14, 3), 'flag:gym3_r2', 'gym3_r2', 14, 'gym3_wings')
    ox, oy = MAP_TILE[0] + 4, MAP_TILE[1] + 1
    for (t, (cx, cy)) in EMBED_MAP.items():
        m.obj('trigger', ox + cx, oy + cy, name='tok_%s' % ('dot' if t == '.' else t), script='gym3.token_card', token=t)
    S('statue_plaque', 2, 9)
    S('statue_plaque', 14, 9)
    S('statue_plaque', 8, 9)
    m.sign(2, 9, script='gym3.neuron1', anySide=True)
    m.sign(14, 9, script='gym3.neuron2', anySide=True)
    m.sign(8, 9, script='gym3.output_lamp', anySide=True)
    for x in (2, 3, 4):
        m.sign(x, 1, script='gym3.cards_board')
    m.sign(8, 1, script='gym3.layer_score')
    m.sign(9, 1, script='gym3.layer_score')
    mat(m, 8, 'gym3_embed', 'stairs', 'green')
    m.npc('g3_omar', 11, 10, 'scholar', script='gym3.omar', facing='left', sight=3, trainer='gym3_b', sightScript='gym3.omar')
    return m


def gym3_wings():
    """Room 3 hub (20x12). Wall: TRAIN door (2..3), the results chalkboard (5..7), TEST door (9..10, blocked
    by the gate door object on row 2 until the player commits one model at it: gym3.test_door), the side
    door ajar (12), the exam timetable (13..14), DEV door (16..17). Two knobs on plinths: CAPACITY (7,6) and
    STUDY time (12,6)."""
    m = gym_room('gym3_wings', 20, 12, 'EMBEDDING GYM', 77)
    m.props['onEnterEarly'] = 'gym3.early_wings'
    m.props['onEnter'] = 'gym3.enter_wings'
    S = m.stamp
    S('wing_door_train', 2, 0)
    S('chalkboard', 5, 0)
    S('wing_door_test', 9, 0)
    S('side_door', 12, 0)
    S('whiteboard', 13, 0)
    S('wing_door_dev', 16, 0)
    m.warp(2, 2, 'gym3_train', 'entrance', facing='up', sfx='door')
    m.warp(3, 2, 'gym3_train', 'entrance', facing='up', sfx='door')
    m.spawn('train_door', 2, 3, facing='down')
    m.warp(16, 2, 'gym3_dev', 'entrance', facing='up', sfx='door')
    m.warp(17, 2, 'gym3_dev', 'entrance', facing='up', sfx='door')
    m.spawn('dev_door', 17, 3, facing='down')
    m.obj('door', 9, 2, 2, 1, name='test_gate', id='test_gate', when='flag:gym3_r3', latch='gym3_r3')
    m.warp(9, 2, 'gym3_test', 'entrance', facing='up', sfx='door')
    m.warp(10, 2, 'gym3_test', 'entrance', facing='up', sfx='door')
    m.spawn('test_door', 9, 3, facing='down')
    S('statue_plaque', 7, 6)
    m.sign(7, 6, script='gym3.dial', anySide=True)
    S('statue_plaque', 12, 6)
    m.sign(12, 6, script='gym3.study_dial', anySide=True)
    for x in (9, 10):
        m.sign(x, 2, script='gym3.test_door')
    for x in (5, 6, 7):
        m.sign(x, 1, script='gym3.results_board')
    m.sign(12, 1, script='gym3.side_door')
    m.sign(13, 1, script='gym3.wings_scoreboard')
    m.sign(14, 1, script='gym3.wings_scoreboard')
    statue_cluster(m, 1, 8, ['fox', 'bird'], 'gold')
    statue_cluster(m, 17, 8, ['fish', 'serpent'], 'cyan')
    # constellation paths on the starfield: the mat to the dial, the dial out to the three doors
    for x in range(3, 17):
        m.tile('ground', x, 4, 'constellation_h')
    for y in (5, 6, 7, 8, 9):
        m.tile('ground', 9, y, 'constellation_v')
    for y in (3,):
        for x in (2, 10, 17):
            m.tile('ground', x, y, 'constellation_v')
    for x in (2, 9, 10, 17):
        m.tile('ground', x, 4, 'constellation_node')
    mat(m, 9, 'gym3_hidden', 'stairs', 'green')
    return m


def wing(id, name, seed, desk_script, door_spawn, npc):
    m = gym_room(id, 13, 10, name, seed, theme='library')
    m.props['onEnterEarly'] = 'gym3.early_' + id.split('_')[1]
    S = m.stamp
    S('plaque_train' if 'train' in id else 'plaque_dev', 5, 0)
    S('window_blue', 1, 0)
    S('window_blue', 10, 0)
    S('shelf_3x2', 1, 3)
    S('shelf_3x2', 9, 3)
    S('reading_table', 5, 4)
    S('plant_palm', 1, 6)
    S('globe', 11, 6) if 'dev' in id else S('rolling_ladder', 11, 6)
    if 'dev' in id:
        S('clock', 8, 0)                     # the exam clock (L-5)
        m.sign(8, 1, script='gym3.dev_clock')
    else:
        S('poster_frame', 8, 0)              # flashcards, thumbed to bits
        S('boxes', 4, 6)
        m.sign(8, 1, script='gym3.train_cards')
        m.sign(4, 6, script='gym3.train_piles', anySide=True)
    signs(m, [(5, 4), (6, 4), (7, 4), (5, 5), (6, 5), (7, 5)], desk_script)
    signs(m, [(1, 4), (2, 4), (3, 4), (9, 4), (10, 4), (11, 4)], 'gym3.wing_shelf')
    m.sign(5, 1, script='gym3.wing_plaque')
    m.sign(6, 1, script='gym3.wing_plaque')
    mat(m, 6, 'gym3_wings', door_spawn, 'red')
    nid, sprite, script, trainer = npc
    m.npc(nid, 9, 6, sprite, script=script, facing='left', trainer=trainer)
    return m


def gym3_test():
    """The TEST wing (15x12, library). Four shelf stacks (swapped to the emptied stamps once the set is
    gone), the service stairs down to the stacks (11..12, 8..9), the grand stair up to the leader (6..9,
    0..2; latched by gym3_theft_done)."""
    m = gym_room('gym3_test', 15, 12, 'EMBEDDING GYM', 79, theme='library')
    m.props['onEnterEarly'] = 'gym3.early_test'
    m.props['onEnter'] = 'gym3.enter_test'
    S = m.stamp
    S('plaque_test', 2, 0)
    S('grand_stair', 6, 0)
    S('plaque_test', 11, 0)
    for (x, y) in ((1, 3), (1, 6), (10, 3)):
        S('shelf_3x2', x, y)
    S('stairs_down', 11, 7)
    m.warp(11, 8, 'gym3_stacks', 'stairs', facing='down', sfx='stairs')
    m.warp(12, 8, 'gym3_stacks', 'stairs', facing='down', sfx='stairs')
    m.spawn('from_stacks', 12, 9, facing='down')
    m.warp(7, 1, 'gym3_leader', 'entrance', facing='up', sfx='stairs')
    m.warp(8, 1, 'gym3_leader', 'entrance', facing='up', sfx='stairs')
    m.obj('door', 7, 2, 2, 1, name='stair_gate', id='stair_gate', when='flag:gym3_theft_done', latch='gym3_theft_done')
    m.spawn('stair_foot', 7, 3, facing='down')
    signs(m, [(1, 4), (2, 4), (3, 4), (1, 7), (2, 7), (3, 7), (10, 4), (11, 4), (12, 4)], 'gym3.test_shelf')
    for x in (2, 3, 11, 12):
        m.sign(x, 1, script='gym3.test_plaque')
    mat(m, 7, 'gym3_wings', 'test_door', 'red')
    # the cutscene runs from onEnter on the first visit (no trigger to walk round)
    return m


def gym3_stacks():
    """The closed stacks under the gym (19x13, library): aisles of shelves, Pia and Rex in the aisles,
    Admin Quota by the pneumatic tube at the loading dock (16,3). Stairs back up at (1,0)."""
    m = gym_room('gym3_stacks', 19, 13, 'THE STACKS', 81, theme='library')
    m.props['onEnter'] = 'gym3.enter_stacks'
    m.props['music'] = 'overfit_encounter'
    S = m.stamp
    S('stairs_up', 1, 0)
    m.warp(1, 1, 'gym3_test', 'from_stacks', facing='up', sfx='stairs')
    m.warp(2, 1, 'gym3_test', 'from_stacks', facing='up', sfx='stairs')
    m.spawn('stairs', 1, 2, facing='down')
    # aisles: shelf rows with gaps
    for (x, y) in ((4, 3), (8, 3), (4, 6), (8, 6), (12, 6), (4, 9), (12, 9)):
        S('shelf_3x2', x, y)
    S('card_catalogue', 13, 1)
    S('lab_rack', 16, 1) if False else None
    S('poster_frame', 17, 0)
    for (x, y) in ((16, 9), (17, 9), (16, 10), (1, 10), (2, 10)):
        S('boxes', x, y)
    S('server_glass', 15, 0) if False else None
    m.tile('ground', 16, 2, 'floor_campus_gold_v') if False else None
    signs(m, [(4, 4), (5, 4), (6, 4), (8, 4), (9, 4), (10, 4), (4, 7), (5, 7), (6, 7), (8, 7), (9, 7), (10, 7),
              (12, 7), (13, 7), (14, 7), (4, 10), (5, 10), (6, 10), (12, 10), (13, 10), (14, 10)], 'gym3.stacks_shelf')
    signs(m, [(13, 2)], 'gym3.stacks_catalogue')
    m.sign(17, 1, script='gym3.tube', anySide=True)
    signs(m, [(16, 9), (17, 9), (16, 10), (1, 10), (2, 10)], 'gym3.stacks_boxes')
    m.npc('st_pia', 7, 5, 'overfit_f', script='gym3.pia', facing='down', sight=3, trainer='overfit_test_1', sightScript='gym3.pia')
    m.npc('st_rex', 11, 8, 'overfit_m', script='gym3.rex', facing='left', sight=4, trainer='overfit_test_2', sightScript='gym3.rex')
    m.npc('st_quota', 16, 3, 'overfit_admin', script='gym3.quota', facing='left', hideIfFlag='gym3_theft_done',
          trainer='overfit_quota', sight=4, sightScript='gym3.quota')
    return m


def gym3_leader():
    m = gym_room('gym3_leader', 15, 12, 'EMBEDDING GYM', 83)
    m.props['onEnter'] = 'gym3.enter_leader'
    m.props['onEnterEarly'] = 'gym3.early_leader'
    S = m.stamp
    S('banner_gym', 1, 0)
    S('window_blue', 3, 0)
    S('chalkboard', 6, 0)
    S('window_blue', 10, 0)
    S('banner_gym', 13, 0)
    S('gym_dais', 6, 2)                      # Bengio on (7,2)
    statue_cluster(m, 1, 4, ['bird', 'fox'], 'gold')
    statue_cluster(m, 12, 4, ['robot', 'sprout'], 'cyan')
    statue_cluster(m, 1, 8, ['serpent', 'fish'], 'rose')
    statue_cluster(m, 12, 8, ['fish', 'bird'], 'gold')
    for y in range(4, 10):
        m.tile('ground', 7, y, 'constellation_v')
    mat(m, 7, 'gym3_hall', 'leader_return', 'green')
    m.spawn('challenger', 7, 4, facing='up')
    m.npc('g3_bengio', 7, 2, 'leader_bengio', script='gym3.bengio', facing='down')
    m.trigger(6, 6, 3, 1, 'gym3.leader_intro', unlessFlag='gym3_leader_intro')
    for x in (6, 8):
        m.sign(x, 1, script='gym3.leader_board')
    signs(m, [(1, 5), (2, 5), (12, 5), (13, 5), (1, 9), (2, 9), (12, 9), (13, 9)], 'gym3.leader_statues')
    return m


def build_all():
    return [town(), pa_center(), pa_mart(), pa_library(), pa_bookshop(), pa_cafe(), pa_garage(), pa_dorm(),
            pa_house_a(), pa_house_b(), pa_house_c(), pa_house_d(),
            gym3_hall(), gym3_embed(), gym3_hidden(), gym3_wings(),
            wing('gym3_train', 'TRAIN WING', 85, 'gym3.study_desk', 'train_door', ('g3_ines', 'ace_f', 'gym3.ines', 'gym3_c')),
            wing('gym3_dev', 'DEV WING', 87, 'gym3.exam_desk', 'dev_door', ('g3_devi', 'commuter_f', 'gym3.devi', 'gym3_d')),
            gym3_test(), gym3_stacks(), gym3_leader()]
