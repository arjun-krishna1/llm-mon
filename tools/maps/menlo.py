"""Menlo Park (Stage 2b): the town, the Scorewell Labs campus, the Bigram Gym.

    menlo_park        outdoor town (50x46; walkable x 6..43, y 6..38)
    menlo_center      Model Center          menlo_mart     Token Mart
    menlo_vc          VC office (clubhouse)  menlo_house_a  ranch house (Sampling Tutor)
    menlo_house_b     ranch house (a Scorewell engineer working from home)
    campus_lobby      Scorewell Labs HQ lobby + the tour floor
    campus_wing       the Overfit training floor (Admin Tally, beaten in the rail yard, back at his desk)
    gym2_hall         Bigram Gym entrance (guide)
    gym2_table        room 1: counting (walk the scroll's pairs onto the floor table, predict, then
                      spell a path under a SURPRISE budget priced by those counts)
    gym2_dice         room 2: sampling (odds shown per letter, TEMPERATURE dial, dice statue, the Name
                      Clerk's three orders, wall of names)
    gym2_smooth       room 3: the Judge (zero counts are pits; the SMOOTHING lever or the second scroll
                      of names; total surprise = the loss, budget 29)
    gym2_leader       Leader Shannon

North gate (the Caltrain Line connection): the north road (sidewalk) leaves the top edge at
x = 15..16 (forest gap x = 14..17), matching caltrain_line's path x = 15..16 with offset 0 on both
sides. Until a map `caltrain_line` exists the road is fenced at y = 1 and the debug spawn
`north_gate` (15, 3) is the way in. Once it exists, menlo_park gets the map property
`connections: {"north": {"map": "caltrain_line", "offset": NORTH_OFFSET}}` and the fence goes.

The letter grids below are mirrored in src/game/content/bigrams.ts (GRIDS) - keep them in sync.
"""
import os

from mapdsl import MapDef, MAP_DIR
from interiors import room, rug, counter, signs

W, H = 50, 46
AVENUE = (24, 25)      # Sand Hill Road -> Bigram Gym -> south gate
NORTH = (15, 16)       # north gate road (Caltrain Line)
CALTRAIN = 'caltrain_line'
NORTH_OFFSET = 0   # set by whoever lands the Caltrain Line: neighbour x shift along the shared edge

# ---------------------------------------------------------------- gym grids (rows of glyphs; '#' = rope)
# Room 1 "the count": a 5x5 floor table (rows '.AELN' = this letter, columns 'AELN.' = the next),
# cell (row '.', column 'A') at TALLY_ORIGIN; then the path, costs from the scroll's counts.
TALLY_ROWS, TALLY_COLS, TALLY_ORIGIN = '.AELN', 'AELN.', (3, 4)
PATH = ['#LENAN#',
        '.EAELA.',
        '#LANNE#']
# Room 3 "the judge": every pair after K is unseen in the book. Smoothing: KNAMENA (29 of 29);
# the second scroll: KWAMENA (25 of 29).
JUDGE = ['#TVWSH#',
         '#WAMEN#',
         '.KNHQA.',
         '#GGZNR#',
         '#AFIRG#']
# Room 2 "sampling": the whole alphabet, '.' first.
DICE = ['.ABCDEFGH', 'IJKLMNOPQ', 'RSTUVWXYZ']


def north_connected():
    return os.path.exists(os.path.join(MAP_DIR, CALTRAIN + '.tmj'))


SOUTH = 'el_camino'    # Stage 3 (CONTENT-S3C): the avenue x 24..25 runs off the south edge into El Camino Real


def south_connected():
    return os.path.exists(os.path.join(MAP_DIR, SOUTH + '.tmj'))


# ----------------------------------------------------------------------------- helpers
def hedge_tall(m, cells):
    ts, first = m.ts('exterior')
    by = ts.cat['autotiles']['hedge_tall']['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        conn = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                       if (x + dx, y + dy) in cells)
        m.set('detail', x, y, first + by[conn]['base'])
        if by[conn]['cap'] >= 0:
            m.set('over', x, y - 1, first + by[conn]['cap'])


def mat(m, x, toMap, toSpawn, color='green', width=1, spawn='entrance'):
    """Exit mat on the bottom floor row (rim gap below) warping to toMap/toSpawn + an arrival spawn."""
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


def rope(m, cells):
    """Rope barrier through `cells` (posts at run ends; all solid)."""
    cells = set(cells)
    for (x, y) in cells:
        w_, e_ = (x - 1, y) in cells, (x + 1, y) in cells
        nm = 'rope_m' if (w_ and e_) else 'rope_l' if e_ else 'rope_r' if w_ else 'rope_post'
        m.tile('detail', x, y, nm)


def letter_tile(m, x, y, ch):
    m.tile('ground', x, y, 'letter_dot' if ch == '.' else 'letter_' + ch)


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


# ============================================================================ the town
LEGEND = {
    '.': 'grass', ',': 'calm', 'T': 'forest', 's': ('area', 'sidewalk'), '_': ('area', 'pavement'),
    '"': 'tall', 'r': ('tile', 'flower_red'), 'y': ('tile', 'flower_yellow'), 'w': ('tile', 'flower_white'),
    'p': ('tile', 'flower_pink'), 'b': ('tile', 'bush'), 'q': ('tile', 'bush_flower'), 'o': ('tile', 'rock'),
    'Z': ('multi', ('area', 'pavement'), ('tile', 'crosswalk', 'ground')), 'L': 'calm', 'g': 'calm',
    '~': ('area', 'water'), 'c': ('fence', 'chainlink'), 'u': ('tile', 'stump'),
}


def town_rows():
    g = [['.'] * W for _ in range(H)]

    def fill(x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                g[y][x] = ch
    # forest frame (the north road and the avenue run through it)
    fill(0, 0, 5, H - 1, 'T')
    fill(44, 0, W - 1, H - 1, 'T')
    fill(0, 0, W - 1, 5, 'T')
    fill(0, 39, W - 1, H - 1, 'T')
    fill(14, 0, 17, 5, ',')                         # north gap (the road plus grass margins)
    fill(22, 39, 27, H - 1, ',')                    # south gap
    # NW lawn (Sand Hill side): mown stripes, done after paint
    fill(6, 6, 23, 12, 'L')
    # the north road: Caltrain Line -> Sand Hill Road
    fill(NORTH[0], 0, NORTH[1], 17, 's')
    # Sand Hill Road
    fill(6, 18, 43, 18, 's')
    fill(6, 19, 43, 21, '_')
    fill(6, 22, 43, 22, 's')
    for x in NORTH + AVENUE + (31, 32, 33):
        for y in (19, 20, 21):
            g[y][x] = 'Z'
    # the avenue south: Bigram Gym, the closed road to Palo Alto
    fill(24, 23, 25, 38, 's')
    fill(24, 39, 25, H - 1, 's' if south_connected() else '_')   # beyond the south gate (El Camino's sidewalk once open)
    # campus plaza
    fill(27, 6, 43, 16, '_')
    # south lane (Model Center / Mart doors) and the gym forecourt
    fill(7, 30, 23, 30, 's')
    fill(26, 31, 39, 32, 's')
    fill(38, 28, 38, 30, 's')
    # outskirts: tall grass south-east
    fill(36, 34, 43, 38, '"')
    fill(35, 36, 35, 38, '"')
    # park south-west: a pond
    fill(9, 34, 12, 36, '~')
    for (x, y, ch) in ((6, 31, 'q'), (22, 32, 'y'), (21, 37, 'r'), (14, 38, 'w'), (7, 38, 'p'), (19, 32, 'p'),
                       (34, 34, 'b'), (33, 38, 'q'), (41, 28, 'y'), (42, 30, 'r'), (36, 29, 'w'),
                       (6, 23, 'y'), (22, 25, 'r'), (21, 27, 'p'), (22, 28, 'w'), (42, 23, 'q'), (13, 38, 'u')):
        g[y][x] = ch
    # the closed south gate: chain-link across the avenue (until El Camino Real lands: Stage 3, routes3.py)
    if not south_connected():
        for x in range(22, 28):
            g[38][x] = 'c'
    return [''.join(r) for r in g]


def town():
    connected = north_connected()
    props = {'name': 'MENLO PARK', 'music': 'menlo_park', 'onEnter': 'menlo.enter'}
    if connected:
        props['connections'] = '{"north": {"map": "%s", "offset": %d}}' % (CALTRAIN, NORTH_OFFSET)
    if south_connected():
        props['connections'] = props.get('connections', '{}')[:-1] + (', ' if connected else '') + '"south": {"map": "%s", "offset": 0}}' % SOUTH
    m = MapDef('menlo_park', W, H, tilesets=['exterior'], props=props)
    rows = town_rows()
    if not connected:
        for x in NORTH:           # road works until the Caltrain Line lands
            rows[1] = rows[1][:x] + 'c' + rows[1][x + 1:]
    m.paint(rows, LEGEND, scatter=30)
    for (x, y) in rect(6, 6, 23, 12):
        if rows[y][x] == 'L':
            m.tile('ground', x, y, 'lawn_a' if x % 2 else 'lawn_b')
    S = m.stamp
    # ---------------------------------------------------------------- north: the lawn, Sand Hill houses
    S('sign_town', 17, 7)
    S('oak_tree', 7, 6)
    S('oak_tree', 10, 9)
    S('house_ranch', 6, 14)            # door (8,17)
    S('vc_office', 18, 13)             # doors (20,17),(21,17)
    S('coffee_cart', 21, 8)
    m.tile('detail', 7, 11, 'goose')
    m.tile('detail', 13, 9, 'goose')
    m.tile('detail', 12, 12, 'goose')
    m.tile('detail', 19, 11, 'pigeon')
    m.tile('detail', 22, 6, 'scooter')
    hedge_tall(m, {(x, 13) for x in range(6, 14)})
    # ---------------------------------------------------------------- campus
    hedge_tall(m, {(26, y) for y in range(7, 18)} | {(x, 17) for x in range(26, 44)} - {(31, 17), (32, 17), (33, 17)})
    S('campus_hq', 28, 6)              # doors (32,11),(33,11)
    S('campus_wing', 38, 8)            # door (40,11)
    S('banner_pole', 27, 12)
    S('banner_pole', 37, 12)
    S('leaderboard_screen', 29, 13)
    S('fountain_modern', 40, 13)
    S('kiosk_poster', 39, 14)          # PROXY v12
    S('campus_gate', 31, 16)
    S('security_booth', 35, 15)
    m.tile('detail', 42, 15, 'planter')
    m.tile('detail', 28, 16, 'planter')
    # ---------------------------------------------------------------- Sand Hill Road
    S('robotaxi', 34, 19)
    S('sand_hill_sign', 19, 23)
    for x in (9, 30, 40):
        S('streetlight_modern', x, 22)
    for x in (14, 36):
        S('streetlight_modern', x, 16)
    # ---------------------------------------------------------------- south
    S('model_center', 7, 24)           # doors (9,29),(10,29)
    S('token_mart', 15, 23)            # door (17,29)
    S('gym_bigram', 28, 23)            # door (31,30)
    S('house_ranch', 36, 24)           # door (38,27)
    m.tile('detail', 27, 29, 'sign_wood')
    m.tile('detail', 35, 30, 'sign_wood')
    # park
    S('oak_tree', 15, 32)
    S('oak_tree', 6, 34)
    S('bench', 19, 31)
    S('kiosk', 21, 33)                 # the name-generator stall
    m.tile('detail', 10, 34, 'lilypad')
    m.tile('detail', 13, 35, 'reeds')
    m.tile('detail', 8, 32, 'goose')
    m.tile('detail', 23, 35, 'sign_wood')
    m.tile('detail', 26, 36, 'sign_wood')
    town_objects(m, connected)
    return m


def town_objects(m, connected):
    # ---------------------------------------------------------------- zones
    m.zone(0, 0, W, H, 'MENLO PARK', music='menlo_park')
    m.zone(26, 6, 18, 12, 'SCOREWELL LABS', music='benchmark_corp')
    m.zone(34, 33, 10, 6, 'MENLO OUTSKIRTS', music='menlo_park', encounters='menlo_park_outskirts')
    # ---------------------------------------------------------------- arrivals / doors
    m.spawn('north_gate', 15, 3, facing='down')
    m.spawn('center_door_front', 9, 30, facing='down')
    m.door(9, 29, 'menlo_center', 'entrance', 'center_door')
    m.warp(10, 29, 'menlo_center', 'entrance', facing='up')
    m.door(17, 29, 'menlo_mart', 'entrance', 'mart_door')
    m.door(20, 17, 'menlo_vc', 'entrance', 'vc_door')
    m.warp(21, 17, 'menlo_vc', 'entrance', facing='up')
    m.door(8, 17, 'menlo_house_a', 'entrance', 'house_a_door')
    m.door(38, 27, 'menlo_house_b', 'entrance', 'house_b_door')
    m.door(32, 11, 'campus_lobby', 'entrance', 'lobby_door')
    m.warp(33, 11, 'campus_lobby', 'entrance', facing='up')
    m.door(40, 11, 'campus_wing', 'entrance', 'wing_door')
    m.door(31, 30, 'gym2_hall', 'entrance', 'gym_door')
    # ---------------------------------------------------------------- signs
    m.sign(17, 8, script='menlo.town_sign')
    m.sign(18, 8, script='menlo.town_sign')
    m.sign(20, 24, script='menlo.sand_hill_sign', anySide=True)
    for x in (29, 30, 31):
        m.sign(x, 14, script='menlo.leaderboard', anySide=True)
    m.sign(27, 29, script='menlo.gym_sign', anySide=True)
    m.sign(35, 30, script='menlo.outskirts_sign', anySide=True)
    m.sign(23, 35, script='menlo.park_sign', anySide=True)
    m.sign(26, 36, script='menlo.south_sign', anySide=True)
    m.sign(21, 34, script='menlo.name_stall_screen', anySide=True)
    for x in (34, 35, 36):
        m.sign(x, 20, script='menlo.robotaxi', anySide=True)
    m.sign(21, 10, script='menlo.coffee_cart', anySide=True)
    m.sign(22, 10, script='menlo.coffee_cart', anySide=True)
    for (x, y) in ((7, 11), (13, 9), (12, 12), (8, 32)):
        m.sign(x, y, script='menlo.goose', anySide=True)
    m.sign(40, 14, script='menlo.fountain', anySide=True)
    m.sign(39, 15, script='menlo.poster', anySide=True)
    m.sign(41, 14, script='menlo.fountain', anySide=True)
    m.sign(35, 16, script='menlo.booth', anySide=True)
    m.sign(36, 16, script='menlo.booth', anySide=True)
    for (x, y) in ((27, 14), (37, 14)):
        m.sign(x, y, script='menlo.banner', anySide=True)
    if not connected:
        m.sign(15, 1, script='menlo.north_closed')
        m.sign(16, 1, script='menlo.north_closed')
    # ---------------------------------------------------------------- items
    m.item(8, 10, 'great_orb', 'item_menlo_lawn_orb', hidden=True)          # in the old oak's shade
    m.item(43, 28, 'big_patch', 'item_menlo_hedge_patch', hidden=True)       # behind ranch house B
    m.item(42, 37, 'great_orb', 'item_menlo_outskirts_orb')
    m.item(6, 38, 'retry_berry', 'item_menlo_park_berry')
    # ---------------------------------------------------------------- townsfolk
    m.npc('ml_commuter', 17, 4, 'commuter', script='menlo.commuter', facing='left', movement='look')
    m.npc('ml_goosekid', 14, 11, 'girl', script='menlo.goose_kid', facing='left', movement='look')
    m.npc('ml_founder', 20, 10, 'founder', script='menlo.founder', facing='right', movement='look')
    m.npc('ml_barista', 23, 9, 'barista', script='menlo.barista', facing='left')
    m.npc('ml_jogger', 12, 18, 'jogger', script='menlo.jogger', facing='right', movement='wander', radius=3)
    m.npc('ml_taxi_watcher', 37, 22, 'woman', script='menlo.taxi_watcher', facing='up', movement='look')
    m.npc('ml_guard', 34, 18, 'guard', script='menlo.guard', facing='down', movement='look')
    m.npc('ml_intern', 34, 13, 'intern', script='menlo.intern', facing='down', movement='look')
    m.npc('ml_stall', 22, 34, 'man', script='menlo.name_stall', facing='left')
    m.npc('ml_bettor', 19, 34, 'elder', script='menlo.bettor', facing='right', movement='look')
    m.npc('ml_juggler', 15, 37, 'busker', script='menlo.juggler', facing='down', movement='wander', radius=2)
    m.npc('ml_worker', 22, 37, 'engineer', script='menlo.worker', facing='down', movement='look')
    m.npc('ml_elder', 13, 31, 'elder_b', script='menlo.lane_elder', facing='down', movement='look')
    # the Bigram Gym opens after the campus tour (menlo.gym_note); a save past the badge never sees him
    m.npc('ml_gym_note', 30, 31, 'man_b', script='menlo.gym_note', facing='right',
          hideWhen='flag:campus_tour_done | flag:badge_likelihood')
    m.trigger(31, 31, 1, 1, 'menlo.gym_closed', unlessFlag='campus_tour_done')
    # Team Overfit on the plaza: friendly sparring partners (talk to battle)
    m.npc('ml_grunt3', 30, 15, 'overfit_m', script='menlo.grunt3', facing='down', movement='look')
    m.npc('ml_grunt4', 41, 12, 'overfit_f', script='menlo.grunt4', facing='left', movement='look')
    # after the badge: Juggler Edith demonstrates SAMPLE at the outskirts
    m.npc('ml_edith', 35, 33, 'trainer_f', script='menlo.edith', facing='down', showIfFlag='badge_likelihood')
    m.trigger(36, 34, 2, 1, 'menlo.sample_demo', ifFlag='badge_likelihood', unlessFlag='sample_demo')
    # Yilong, once, after the badge (spawned by the trigger)
    m.trigger(29, 31, 5, 2, 'menlo.yilong', ifFlag='badge_likelihood', unlessFlag='menlo_yilong')
    # the south gate: road works until El Camino Real exists; then the road is open (the end card moved
    # to the SFO act break, Stage 3: sfo.ts)
    if not south_connected():
        m.trigger(24, 37, 2, 1, 'menlo.south_gate', ifFlag='badge_likelihood', unlessFlag='saw_end_card_menlo')


# ============================================================================ interiors
def menlo_center():
    m = room('menlo_center', 13, 10, 'center', 'center', 'center', 'MODEL CENTER', seed=21)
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
    mat(m, 6, 'menlo_park', 'center_door', 'teal')
    m.spawn('counter', 6, 5, facing='up')
    m.npc('mc_nurse', 6, 3, 'nurse', script='menlo.nurse', facing='down')
    m.npc('mc_founder', 3, 7, 'founder', script='menlo.center_founder', facing='right')
    m.npc('mc_elder', 10, 7, 'elder', script='menlo.center_elder', facing='up', movement='look')
    signs(m, [(11, 7)], 'storage.open')
    signs(m, [(1, 6), (2, 6)], 'menlo.center_bench')
    return m


def menlo_mart():
    m = room('menlo_mart', 12, 9, 'mart', 'mart', 'center', 'TOKEN MART', seed=23)
    S = m.stamp
    counter(m, 'shop', 1, 3, 4, register_at=2)
    S('window_violet', 1, 0)
    S('wall_emblem_mart', 6, 0)
    S('mart_shelf', 4, 1)
    S('mart_shelf', 6, 1)
    S('mart_shelf', 8, 1)
    S('boxes', 4, 3)
    S('mart_shelf_free', 6, 4)
    S('mart_shelf_free', 8, 4)
    S('crate_apples', 10, 6)
    S('plant', 10, 2)
    S('boxes', 1, 7)
    mat(m, 5, 'menlo_park', 'mart_door', 'violet')
    m.npc('mm_clerk', 2, 3, 'clerk', script='menlo.clerk', facing='down')
    m.npc('mm_shopper', 7, 6, 'woman', script='menlo.mart_shopper', facing='up', movement='look')
    signs(m, [(5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], 'menlo.mart_shelf')
    signs(m, [(6, 5), (7, 5), (8, 5), (9, 5)], 'menlo.mart_aisle')
    signs(m, [(10, 6)], 'menlo.mart_crate')
    return m


def menlo_vc():
    m = room('menlo_vc', 13, 10, 'clubhouse', 'clubhouse', 'menlo_park', 'SAND HILL CAPITAL', seed=25)
    S = m.stamp
    S('window_green', 1, 0)
    S('poster_frame', 3, 0)
    S('bookshelf', 4, 1)
    S('espresso_machine', 7, 1)
    S('whiteboard_chart', 8, 0)
    S('window_green', 10, 0)
    rug(m, 'rug_red', 3, 4, 6, 3)
    S('term_sheet_table', 5, 5, base='detail2')
    S('leather_chair', 4, 5, base='detail2')
    S('leather_chair', 7, 5, base='detail2')
    S('plant_fig', 11, 4)
    S('plant_fig', 1, 6)
    mat(m, 5, 'menlo_park', 'vc_door', 'red', width=2)
    m.npc('vc_partner', 6, 4, 'vc', script='menlo.vc_partner', facing='down')
    m.npc('vc_partner2', 9, 6, 'woman', script='menlo.vc_partner2', facing='left', movement='look')
    signs(m, [(4, 2), (5, 2)], 'menlo.vc_bookshelf')
    signs(m, [(7, 2)], 'menlo.vc_espresso')
    signs(m, [(8, 1), (9, 1)], 'menlo.vc_whiteboard')
    signs(m, [(3, 1)], 'menlo.vc_poster')
    signs(m, [(5, 5), (6, 5)], 'menlo.vc_table')
    return m


def menlo_house_a():
    m = room('menlo_house_a', 11, 9, 'home', 'wood_b', 'home', 'RANCH HOUSE', seed=27)
    S = m.stamp
    S('window', 1, 0)
    S('clock', 3, 0)
    S('bookshelf', 4, 1)
    S('tv', 7, 1)
    S('plant', 9, 1)
    rug(m, 'rug_red', 3, 4, 5, 2)
    S('table', 4, 4, base='detail2')
    S('sofa', 6, 6)
    S('plant', 1, 6)
    S('bin', 9, 6)
    mat(m, 5, 'menlo_park', 'house_a_door', 'red')
    m.npc('ha_tutor', 2, 4, 'elder', script='menlo.tutor', facing='right')
    signs(m, [(4, 2), (5, 2)], 'menlo.ha_bookshelf')
    signs(m, [(7, 2), (8, 2)], 'menlo.ha_tv')
    signs(m, [(4, 4), (5, 4), (4, 5), (5, 5)], 'menlo.ha_table')
    return m


def menlo_house_b():
    m = room('menlo_house_b', 11, 9, 'neighbor', 'wood_a', 'home', 'RANCH HOUSE', seed=29)
    S = m.stamp
    S('window_green', 1, 0)
    S('desk_pc', 3, 1)
    S('bookshelf', 5, 1)
    S('clock', 7, 0)
    S('fridge', 9, 1)
    rug(m, 'rug_blue', 2, 4, 5, 3)
    S('cushion', 4, 5, base='detail2')
    S('plant', 9, 5)
    S('boxes', 1, 7)
    mat(m, 5, 'menlo_park', 'house_b_door', 'green')
    m.npc('hb_engineer', 7, 4, 'engineer', script='menlo.hb_engineer', facing='left')
    m.npc('hb_kid', 3, 6, 'boy', script='menlo.hb_kid', facing='up', movement='look')
    signs(m, [(3, 2), (4, 2)], 'menlo.hb_pc')
    signs(m, [(5, 2), (6, 2)], 'menlo.hb_bookshelf')
    signs(m, [(9, 2)], 'menlo.hb_fridge')
    signs(m, [(1, 7)], 'menlo.hb_boxes')
    return m


def campus_lobby():
    m = room('campus_lobby', 18, 14, 'campus', 'campus', 'benchmark_corp', 'SCOREWELL LABS', seed=31)
    m.props['onEnter'] = 'campus.lobby_enter'
    m.props['onEnterEarly'] = 'campus.lobby_early'   # closes the turnstiles (setTile) until the log is signed
    S = m.stamp
    S('elevator_closed', 1, 0)
    S('poster_frame', 3, 0)
    S('poster_frame', 5, 0)
    S('leaderboard_wall', 7, 0)
    S('whiteboard_chart', 12, 0)
    S('poster_frame', 14, 0)
    S('snack_wall', 15, 1)
    S('mascot_pedestal', 7, 3)              # Proxy stands at (8,4)
    S('server_glass', 13, 3)
    S('server_glass', 13, 5)
    S('meeting_pod', 2, 5)
    S('plant_fig', 5, 2)
    S('plant_fig', 11, 2)
    # gold inlay: the line that leads from the door to the pedestal
    for y in range(5, 12):
        if y != 8:
            m.tile('ground', 8, y, 'floor_campus_gold_v')
    # the turnstile line
    rope(m, {(x, 8) for x in range(1, 8)} | {(x, 8) for x in range(10, 17)})
    # built open (so the validator sees the tour floor); campus.lobby_early swaps in the solid turnstile_closed
    # until the visitor log is signed, and campus.visitor_log opens them again
    m.tile('detail', 8, 8, 'turnstile_open')
    m.tile('detail', 9, 8, 'turnstile_open')
    counter(m, 'campus', 2, 5, 10)
    S('beanbag_blue', 12, 10)
    S('beanbag_gold', 13, 10)
    S('beanbag_blue', 15, 11)
    S('plant_fig', 16, 9)
    S('plant', 1, 11)
    mat(m, 8, 'menlo_park', 'lobby_door', 'teal', width=2)
    m.spawn('log', 4, 11, facing='up')
    m.npc('cl_reception', 3, 9, 'woman', script='campus.reception', facing='down')
    m.npc('cl_visitor', 14, 11, 'man', script='campus.visitor', facing='left', movement='look')
    m.npc('cl_engineer', 15, 6, 'engineer', script='campus.engineer', facing='left', movement='look')
    m.npc('cl_proxy', 8, 4, 'proxy', script='campus.proxy', facing='down', showIfFlag='campus_tour_done', hideIfFlag='main_story_done')
    m.spawn('lift', 1, 2, facing='down')   # CONTENT-S7A: back down from the institute (post-game)
    m.npc('cl_staffer', 3, 3, 'techie', script='campus.staffer', facing='down', movement='look')
    # sign the visitor log (the book on the counter)
    m.sign(4, 10, script='campus.visitor_log', anySide=True)
    m.sign(5, 10, script='campus.visitor_log', anySide=True)
    signs(m, [(1, 1), (2, 1)], 'campus.staff_door')
    m.sign(3, 1, script='campus.test_sets_sign')
    m.sign(5, 1, script='campus.poster_mission')
    m.sign(14, 1, script='campus.poster_values')
    for x in range(7, 11):
        m.sign(x, 1, script='campus.leaderboard_wall')
    m.sign(12, 1, script='campus.whiteboard')
    m.sign(13, 1, script='campus.whiteboard')
    signs(m, [(15, 2), (16, 2)], 'campus.snack_wall')
    signs(m, [(13, 4), (13, 6), (14, 6)], 'campus.server_glass')
    signs(m, [(2, 6), (3, 6), (4, 6)], 'campus.meeting_pod')
    signs(m, [(12, 10), (13, 10), (15, 11)], 'campus.beanbag')
    return m


def campus_wing():
    m = room('campus_wing', 15, 11, 'campus', 'campus', 'benchmark_corp', 'OVERFIT FLOOR', seed=33)
    S = m.stamp
    S('whiteboard_chart', 1, 0)
    S('poster_frame', 3, 0)
    S('poster_frame', 7, 0)
    S('leaderboard_wall', 10, 0)
    S('server_glass', 5, 2)                 # the alcove at x=7 between the two racks
    S('server_glass', 8, 2)
    S('plant_fig', 1, 3)
    S('plant_fig', 13, 3)
    S('meeting_pod', 1, 6)
    S('meeting_pod', 11, 6)
    S('beanbag_gold', 4, 7)
    S('beanbag_blue', 10, 7)
    for y in range(4, 9):
        m.tile('ground', 7, y, 'floor_campus_gold_v')
    mat(m, 7, 'menlo_park', 'wing_door', 'teal')
    m.item(7, 2, 'eval_report', 'item_campus_eval_report')
    m.npc('cw_admin_side', 9, 4, 'overfit_admin', script='campus.admin', facing='left', showIfFlag='trainer_overfit_admin_defeated')
    m.npc('cw_grunt5', 3, 4, 'overfit_m', script='campus.grunt5', facing='right', movement='look')
    m.npc('cw_grunt6', 11, 4, 'overfit_f', script='campus.grunt6', facing='left', movement='look')
    m.npc('cw_coach', 3, 8, 'coach', script='campus.coach', facing='right', movement='look')
    for x in range(10, 14):
        m.sign(x, 1, script='campus.wing_board')
    m.sign(1, 1, script='campus.wing_whiteboard')
    m.sign(2, 1, script='campus.wing_whiteboard')
    m.sign(3, 1, script='campus.wing_poster')
    signs(m, [(5, 3), (6, 3), (8, 3), (9, 3)], 'campus.server_glass')
    signs(m, [(1, 7), (2, 7), (3, 7), (11, 7), (12, 7), (13, 7)], 'campus.meeting_pod')
    return m


# ---------------------------------------------------------------- Bigram Gym
GYM = ('gym_bigram', 'gym_bigram', 'gym')


def gym_room(id, w, h, name, seed):
    return room(id, w, h, GYM[0], GYM[1], GYM[2], name, seed=seed)


def seating(m, xs):
    for x0, x1 in xs:
        for x in range(x0, x1 + 1):
            m.stamp('seating_bigram_' + ('s' if x0 == x1 else 'l' if x == x0 else 'r' if x == x1 else 'm'), x, 1)


def gym2_hall():
    m = gym_room('gym2_hall', 15, 12, 'BIGRAM GYM', 41)
    m.props['onEnterEarly'] = 'gym2.early_hall'   # chalks SOURCE / NOISE / DEST over the chalkboard
    S = m.stamp
    S('banner_gym_bigram', 1, 0)
    S('banner_gym_bigram', 13, 0)
    S('scoreboard', 3, 0)
    S('stairs_up', 7, 0)
    S('chalkboard', 10, 0)
    seating(m, [(1, 2), (13, 13)])
    S('dice_statue', 3, 5)
    S('dice_statue', 11, 5)
    S('statue_plaque', 4, 6)
    S('statue_plaque', 10, 6)
    S('trophy', 1, 8)
    S('trophy', 13, 8)
    for y in range(3, 10):
        m.tile('ground', 7, y, 'floor_gym_bigram')
    m.warp(7, 1, 'gym2_table', 'entrance', facing='up', sfx='stairs')
    m.warp(8, 1, 'gym2_table', 'entrance', facing='up', sfx='stairs')
    m.spawn('stairs', 7, 2, facing='down')
    m.spawn('leader_return', 8, 6, facing='down')
    mat(m, 7, 'menlo_park', 'gym_door', 'green')
    m.npc('g2_guide', 6, 8, 'man', script='gym2.guide', facing='right')
    m.sign(3, 1, script='gym2.scoreboard')
    m.sign(4, 1, script='gym2.scoreboard')
    for x in (10, 11, 12):
        m.sign(x, 1, script='gym2.hall_chalkboard')
    m.sign(4, 6, script='gym2.plaque_leader', anySide=True)
    m.sign(10, 6, script='gym2.plaque_badges', anySide=True)
    signs(m, [(3, 6), (11, 6)], 'gym2.dice_decor')
    signs(m, [(1, 8), (13, 8)], 'gym2.trophy')
    return m


def letter_grid(m, grid, ox, oy, room_id):
    """Ground letter tiles + one trigger per tile (glyph/room/x/y props) + rope on '#'."""
    ropes = set()
    for j, row in enumerate(grid):
        for i, ch in enumerate(row):
            x, y = ox + i, oy + j
            if ch == '#':
                ropes.add((x, y))
                continue
            letter_tile(m, x, y, ch)
            m.obj('trigger', x, y, name='L%d_%d' % (x, y), script='gym2.step', glyph=ch, room=room_id)
    return ropes


def gym2_table():
    """Room 1 "the count" (21x13). West: the floor table (row headers x=2, column headers y=3, cells
    x=3..7 / y=4..8, a trigger per cell) under the scroll on the wall; rope line x=9 with gate1 (9,7)
    (opens once the player predicts what follows E). Middle: the PATH grid x=10..16 / y=6..8 (start
    10,7, end 16,7), ring ropes; rope line x=17 with gate2 (17,7). East: the stairs."""
    m = gym_room('gym2_table', 21, 13, 'BIGRAM GYM', 43)
    m.props['puzzleReset'] = 'enter'
    m.props['onEnterEarly'] = 'gym2.early_table'
    m.props['onEnter'] = 'gym2.enter_table'
    S = m.stamp
    S('banner_gym_bigram', 1, 0)
    S('scoreboard', 10, 0)                   # the scoreboard counts the rest of the scroll
    S('banner_gym_bigram', 13, 0)
    S('banner_gym_bigram', 16, 0)
    S('stairs_up', 18, 0)
    # the floor table: brass headers
    tx, ty = TALLY_ORIGIN
    for i, ch in enumerate(TALLY_COLS):
        letter_tile(m, tx + i, ty - 1, ch)
    for j, ch in enumerate(TALLY_ROWS):
        letter_tile(m, tx - 1, ty + j, ch)
    for j, r in enumerate(TALLY_ROWS):
        for i, c in enumerate(TALLY_COLS):
            m.obj('trigger', tx + i, ty + j, name='T%d_%d' % (tx + i, ty + j), script='gym2.tally', pair=(r + c).lower())
    for x in range(2, 9):
        m.sign(x, 1, script='gym2.scroll')
    S('statue_plaque', 1, 3)
    m.sign(1, 3, script='gym2.table_plaque', anySide=True)
    # the path
    ropes = letter_grid(m, PATH, 10, 6, 'path')
    ring = {(x, 5) for x in range(10, 17)} | {(x, 9) for x in range(10, 17)} | ropes \
        | {(9, y) for y in range(2, 12)} | {(17, y) for y in range(2, 12)}
    ring -= {(9, 7), (17, 7)}
    rope(m, ring)
    S('trophy', 12, 3)
    S('trophy', 14, 3)
    S('dice_statue', 13, 9)
    S('trophy', 19, 10)
    m.obj('door', 9, 7, 1, 1, name='gate1', id='gate1', when='flag:gym2_predicted | flag:gym2_table', latch='gym2_predicted')
    m.obj('door', 17, 7, 1, 1, name='gate2', id='gate2', when='flag:gym2_table', latch='gym2_table')
    m.sign(19, 10, script='gym2.trophy', anySide=True)
    m.warp(18, 1, 'gym2_dice', 'entrance', facing='up', sfx='stairs')
    m.warp(19, 1, 'gym2_dice', 'entrance', facing='up', sfx='stairs')
    m.spawn('stairs', 18, 2, facing='down')
    m.spawn('start_front', 8, 7, facing='right')
    m.spawn('exit_side', 18, 7, facing='right')
    mat(m, 4, 'gym2_hall', 'stairs', 'green')
    m.npc('g2_edith', 1, 10, 'trainer_f', script='gym2.edith', facing='right', sight=3,
          trainer='gym2_a', sightScript='gym2.edith')
    return m


def gym2_dice():
    """Room 2: the alphabet x 3..11 / y 5..7 ('.' at 3,5), rope ring x 2..12 / y 4..8 with the
    way in at (2,5) and the dice statue on the ring at (3,4). The TEMPERATURE dial (5,3), the Name
    Clerk's order board (scoreboard 11..12), east rope line x = 13 (gate 13,9)."""
    m = gym_room('gym2_dice', 17, 12, 'BIGRAM GYM', 45)
    m.props['puzzleReset'] = 'enter'
    m.props['onEnterEarly'] = 'gym2.early_dice'
    m.props['onEnter'] = 'gym2.enter_dice'
    S = m.stamp
    S('banner_gym_bigram', 1, 0)
    S('chalkboard', 6, 0)                    # the wall of names
    S('banner_gym_bigram', 10, 0)
    S('scoreboard', 11, 0)                   # the Name Clerk's three orders
    S('stairs_up', 14, 0)
    for j, row in enumerate(DICE):
        for i, ch in enumerate(row):
            letter_tile(m, 3 + i, 5 + j, ch)
    ring = {(x, 4) for x in range(2, 13)} | {(x, 8) for x in range(2, 13)} | {(2, y) for y in range(4, 9)} \
        | {(12, y) for y in range(4, 9)} | {(13, y) for y in range(2, 11)}
    ring -= {(2, 5), (3, 4), (13, 9)}
    rope(m, ring)
    S('dice_statue', 3, 3)                   # base (3,4) on the ring, top (3,3)
    S('statue_plaque', 5, 3)                 # the TEMPERATURE dial
    S('trophy', 15, 9)
    m.obj('door', 13, 9, 1, 1, name='gate2', id='gate2', when='flag:gym2_dice', latch='gym2_dice')
    m.sign(3, 4, script='gym2.dice', anySide=True)
    m.sign(5, 3, script='gym2.dial', anySide=True)
    for x in (6, 7, 8):
        m.sign(x, 1, script='gym2.wall_of_names')
    m.sign(11, 1, script='gym2.clerk_board')
    m.sign(12, 1, script='gym2.clerk_board')
    m.sign(15, 9, script='gym2.trophy', anySide=True)
    m.warp(14, 1, 'gym2_smooth', 'entrance', facing='up', sfx='stairs')
    m.warp(15, 1, 'gym2_smooth', 'entrance', facing='up', sfx='stairs')
    m.spawn('stairs', 14, 2, facing='down')
    m.spawn('dot', 3, 5, facing='up')
    mat(m, 4, 'gym2_table', 'stairs', 'green')
    # Gambler Ed guards the gate; once beaten he steps aside to (11,10), around the player
    m.npc('g2_ed', 12, 9, 'trainer_m', script='gym2.ed', facing='left', sight=5,
          trainer='gym2_b', sightScript='gym2.ed', hideIfFlag='trainer_gym2_b_defeated')
    m.npc('g2_ed_side', 11, 10, 'trainer_m', script='gym2.ed', facing='right', showIfFlag='trainer_gym2_b_defeated')
    return m


def gym2_smooth():
    """Room 3 "the judge" (18x13). The JUDGE grid x 4..10 / y 3..7 (start 4,5, end 10,5); a pit (floor
    gap, var pit_x_y set by gym2.step) under every tile whose pair is unseen. West: the Judge statue
    (2,3) + plaque (2,4), the SMOOTHING lever (toggle switch 1,5) + plaque (1,4). South: the second
    scroll, eight name plates y = 9, x = 3..10 (triggers gym2.data), a dead-end lane between ropes.
    East rope line x = 11 with gate3 (11,5); Ada beyond; the stairs."""
    m = gym_room('gym2_smooth', 18, 13, 'BIGRAM GYM', 47)
    m.props['puzzleReset'] = 'enter'
    m.props['onEnterEarly'] = 'gym2.early_smooth'
    m.props['onEnter'] = 'gym2.enter_smooth'
    S = m.stamp
    S('banner_gym_bigram', 1, 0)
    S('banner_gym_bigram', 12, 0)
    S('stairs_up', 14, 0)
    S('banner_gym_bigram', 16, 0)
    ropes = letter_grid(m, JUDGE, 4, 3, 'judge')
    ring = {(x, 2) for x in range(4, 11)} | {(x, 8) for x in range(3, 11)} | ropes \
        | {(x, 10) for x in range(3, 11)} | {(11, y) for y in range(2, 12)}
    ring -= {(4, 5), (10, 5), (11, 5)}
    rope(m, ring)
    for j, row in enumerate(JUDGE):
        for i, ch in enumerate(row):
            if ch not in '#.':
                x, y = 4 + i, 3 + j
                m.obj('floor', x, y, name='pit%d_%d' % (x, y), kind='gap', when='pit_%d_%d' % (x, y))
    # the second scroll: eight name plates
    for i in range(8):
        m.tile('ground', 3 + i, 9, 'floor_gym_bigram')
        m.obj('trigger', 3 + i, 9, name='D%d' % i, script='gym2.data', idx=i)
    S('gym_statue', 2, 2)                    # the Judge: base (2,3), top (2,2)
    S('statue_plaque', 2, 4)
    S('statue_plaque', 1, 4)
    S('statue_plaque', 1, 9)
    S('trophy', 16, 10)
    m.obj('switch', 1, 5, name='smoothing', id='smoothing', mode='toggle')
    m.obj('door', 11, 5, 1, 1, name='gate3', id='gate3', when='flag:gym2_smooth', latch='gym2_smooth')
    m.sign(2, 3, script='gym2.judge', anySide=True)
    m.sign(2, 4, script='gym2.judge', anySide=True)
    m.sign(1, 4, script='gym2.smoothing_plaque', anySide=True)
    m.sign(1, 9, script='gym2.data_plaque', anySide=True)
    m.sign(16, 10, script='gym2.trophy', anySide=True)
    m.warp(14, 1, 'gym2_leader', 'entrance', facing='up', sfx='stairs')
    m.warp(15, 1, 'gym2_leader', 'entrance', facing='up', sfx='stairs')
    m.spawn('stairs', 14, 2, facing='down')
    m.spawn('start_front', 3, 5, facing='right')
    m.spawn('exit_side', 12, 5, facing='right')
    mat(m, 2, 'gym2_dice', 'stairs', 'green')
    # Statistician Ada waits beyond the gate; once beaten she steps aside
    m.npc('g2_ada', 12, 5, 'trainer_f', script='gym2.ada', facing='left', sight=1,
          trainer='gym2_c', sightScript='gym2.ada', hideIfFlag='trainer_gym2_c_defeated')
    m.npc('g2_ada_side', 13, 6, 'trainer_f', script='gym2.ada', facing='left', showIfFlag='trainer_gym2_c_defeated')
    return m


def gym2_leader():
    m = gym_room('gym2_leader', 15, 12, 'BIGRAM GYM', 49)
    m.props['onEnterEarly'] = 'gym2.early_leader'  # chalks the two-column move table over the chalkboard
    S = m.stamp
    S('banner_gym_bigram', 1, 0)
    S('scoreboard', 3, 0)
    S('chalkboard', 6, 0)
    S('scoreboard', 10, 0)
    S('banner_gym_bigram', 13, 0)
    seating(m, [(1, 2), (12, 13)])
    S('gym_dais', 6, 2)                      # Shannon on (7,2); the challenger walks up to (7,3)
    S('dice_statue', 3, 5)
    S('dice_statue', 11, 5)
    S('trophy', 2, 8)
    S('trophy', 12, 8)
    for y in range(4, 10):
        m.tile('ground', 7, y, 'floor_gym_bigram')
    mat(m, 7, 'gym2_hall', 'leader_return', 'green')
    m.spawn('challenger', 7, 4, facing='up')
    m.npc('g2_shannon', 7, 2, 'leader_shannon', script='gym2.shannon', facing='down')
    m.trigger(6, 5, 3, 1, 'gym2.leader_intro', unlessFlag='gym2_leader_intro')
    m.sign(3, 1, script='gym2.scoreboard')
    m.sign(4, 1, script='gym2.scoreboard')
    m.sign(10, 1, script='gym2.scoreboard')
    m.sign(11, 1, script='gym2.scoreboard')
    for x in (6, 8):
        m.sign(x, 1, script='gym2.leader_chalkboard')
    signs(m, [(3, 6), (11, 6)], 'gym2.dice_decor')
    signs(m, [(2, 8), (12, 8)], 'gym2.trophy')
    return m


def build_all():
    return [town(), menlo_center(), menlo_mart(), menlo_vc(), menlo_house_a(), menlo_house_b(),
            campus_lobby(), campus_wing(), gym2_hall(), gym2_table(), gym2_dice(), gym2_smooth(), gym2_leader()]
