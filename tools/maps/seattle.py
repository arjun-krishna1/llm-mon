"""Seattle (Stage 5a, CONTENT-S5A): the start of Act 3. A big rainy port city, its interiors and Gym 7,
the Attention Gym (leader Vaswani).

    sea_cabin       the red-eye from Waterloo (the flight cutscene; arrival: the light-rail platform)
    seattle         outdoor city (60x56, rain): the waterfront and the ferry pier (west), PIKE MARKET,
                    SEATTLE CENTER and THE NEEDLE (north), the gym, HILLTOP PARK (grass), the residential
                    hill, the coffee district, the LLMMON Centre and Token Mart, the startup offices, LANTERN
                    LAB (the Probe quest), SOUND VIEW PARK (grass), the light-rail station (south-east)
    sea_center      LLMMON Centre (heal point)          sea_mart     Token Mart (Act 3 stock)
    sea_coffee      DRIP & DIFF coffee                  sea_startup  a startup office (the VC, the pitch)
    sea_lab         LANTERN LAB: the safety lab's front room (Dr. Osei, the Probe bench)
    sea_rig         LANTERN LAB, back room: the probe rig (recordings, TRAIN, TEST)
    sea_house       a house on the hill                 sea_needle   THE NEEDLE observation deck
    sea_terminal    the ferry terminal's waiting room
    gym7_lobby      ATTENTION GYM lobby                 gym7_r1      1: ONE QUESTION (query, keys, values)
    gym7_r2         2: MANY HEADS                        gym7_r3      3: THE RESIDUAL HIGHWAY
    gym7_r4         4: WHERE IN THE SENTENCE (positions) gym7_r5     5: NO PEEKING (the causal mask)
    gym7_top        Leader Vaswani

FERRY HAND-OFF (S5B): the ferry pier is at the city's west edge, x 1..7, rows 50..51 (the boardwalk joins it at
x 8). Spawn `seattle_ferry_pier` (3,50) is where a ferry coming back drops the player; the trigger on the pier's
end (1..2, 50..51) runs script `sea.ferry_gate`, which hands over to S5B's script `s5b.ferry` once it exists and
the player holds the Attention Badge (flag `gym7_badge`). The moored ferry (prop `sea_ferry`, fx/ferry) lies north
of the pier. Geometry is mirrored in src/game/content/seattle.ts (SEA) and gym7.ts (G7).
"""
import os

from mapdsl import MapDef, MAP_DIR, h32
from interiors import room, rug, counter, signs

W, H = 60, 56
PIER = (1, 50, 7, 51)          # the ferry pier (x0, y0, x1, y1)
FERRY = (1, 47)                # the moored ferry prop (7x3 tiles, fx/ferry), its top-left
AVE_X = (28, 29)               # the avenue (north-south)
MAIN_Y = (32, 33)              # main street (east-west)
LOW_Y = (41, 42)               # the waterfront street


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def conn_fill(m, name, cells, layer='ground'):
    ts, first = m.ts('exterior')
    by = ts.cat['autotiles'][name]['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0))) if (x + dx, y + dy) in cells)
        m.set(layer, x, y, first + by[c])


# ============================================================================ the city
NB8 = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
KEYS8 = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']


def blob(m, cells, name, ts='exterior_rain', layer='ground', variants=None):
    """47-piece blob autotile from `ts` (harbour, wet_road ...); cells beyond the edge count as material."""
    at = m.ts(ts)[0].cat['autotiles'][name]
    first = m.ts(ts)[1]
    for (x, y) in cells:
        nb = {}
        for k, (dx, dy) in zip(KEYS8, NB8):
            xx, yy = x + dx, y + dy
            nb[k] = ((xx, yy) in cells) if (0 <= xx < m.w and 0 <= yy < m.h) else True
        for d, (a, b) in {'ne': ('n', 'e'), 'se': ('s', 'e'), 'sw': ('s', 'w'), 'nw': ('n', 'w')}.items():
            if not (nb[a] and nb[b]):
                nb[d] = False
        key = ''.join('1' if nb[k] else '0' for k in KEYS8)
        tid = at['blob'][key]
        if key == '11111111' and variants and 'c_variants' in at:
            tid = at['c_variants'][variants(x, y) % len(at['c_variants'])]
        m.set(layer, x, y, first + tid)


def forest_rain(m, cells):
    """The fir forest lattice (forest_rain: the keys of `forest`); leftovers become fern bushes."""
    F = m.ts('exterior_rain')[0].cat['autotiles']['forest_rain']
    first = m.ts('exterior_rain')[1]
    cells = set(cells)

    def inside(x, y):
        return (x, y) in cells or not (0 <= x < m.w and 0 <= y < m.h)
    anchors = set()
    for ax in range(-2, m.w + 2, 2):
        for ay in range(-2, m.h + 2, 2):
            if all(inside(ax + i, ay + j) for i in (0, 1) for j in (0, 1, 2)):
                anchors.add((ax, ay))
    covered = {(ax + i, ay + j) for (ax, ay) in anchors for i in (0, 1) for j in (0, 1, 2)}
    for (ax, ay) in sorted(anchors, key=lambda a: a[1]):
        for dy, kind in ((0, 'top'), (1, 'mid'), (2, 'bottom')):
            if kind == 'top' and (ax, ay - 2) in anchors:
                kind = 'join'
            if kind == 'bottom' and (ax, ay + 2) in anchors:
                continue
            lk = 'l_in' if (ax - 2, ay) in anchors else 'l_out'
            rk = 'r_in' if (ax + 2, ay) in anchors else 'r_out'
            m.set('detail', ax, ay + dy, first + F[kind + '_' + lk])
            m.set('detail', ax + 1, ay + dy, first + F[kind + '_' + rk])
    for (x, y) in sorted(c for c in cells if c not in covered and 0 <= c[0] < m.w and 0 <= c[1] < m.h):
        m.tile('detail', x, y, 'fern_bush')


def ferns(m, cells):
    for (x, y) in cells:
        m.tile('ground', x, y, 'fern' if (x, y - 1) in cells else 'fern_top')


def moss(m, cells):
    for (x, y) in cells:
        m.tile('ground', x, y, 'moss_' + 'abcd'[h32(x, y, 5) % 4])


# ============================================================================ the city
def city():
    props = {'name': 'SEATTLE', 'music': 'seattle', 'weather': 'rain', 'onEnter': 'sea.enter', 'onEnterEarly': 'sea.early',
             'travelArrival': 'arrival'}
    m = MapDef('seattle', W, H, tilesets=['exterior', 'exterior2', 'exterior_rain'], props=props)
    S = m.stamp
    for y in range(H):
        for x in range(W):
            hv = h32(x, y, 3) % 100
            m.tile('ground', x, y, 'wet_pave_' + ('a' if hv < 45 else 'b' if hv < 70 else 'c' if hv < 88 else 'd'))

    # ---------------------------------------------------------------- the Sound (west), the piers
    pier = rect(*PIER)
    fish_pier = rect(3, 23, 7, 24)
    water = rect(0, 0, 7, H - 1) - pier - fish_pier
    blob(m, water, 'harbour')
    conn_fill(m, 'pier', pier | fish_pier)
    for (x, y) in ((2, 52), (6, 52), (2, 22), (6, 22)):
        m.tile('detail', x, y, 'pier_post')
    for (x, y) in ((3, 10), (5, 30), (2, 38), (4, 54)):
        m.tile('detail', x, y, 'buoy')
    conn_fill(m, 'boardwalk', rect(8, 3, 10, 51))

    # ---------------------------------------------------------------- borders: fir forest on moss (north, east, south)
    border = rect(8, 0, W - 1, 2) | rect(W - 4, 0, W - 1, H - 1) | rect(8, H - 4, W - 1, H - 1)
    moss(m, border)
    forest_rain(m, border)

    # ---------------------------------------------------------------- streets (wet asphalt), plazas (wet cobbles)
    roads = rect(AVE_X[0], 3, AVE_X[1], 51) | rect(11, MAIN_Y[0], W - 5, MAIN_Y[1]) | rect(11, LOW_Y[0], W - 5, LOW_Y[1]) \
        | rect(11, 18, 27, 19)
    blob(m, roads, 'wet_road', variants=lambda x, y: 0)
    for y in MAIN_Y + LOW_Y:
        for x in (27, 30):
            m.tile('detail', x, y, 'crosswalk')
    for (x0, y0, x1, y1) in ((16, 4, 27, 17), (31, 13, 38, 14), (11, 20, 27, 30)):
        for (x, y) in rect(x0, y0, x1, y1):
            m.tile('ground', x, y, 'cobble_wet_' + 'ab'[h32(x, y, 9) % 2])
    for (x, y) in ((13, 33 - 1), (36, 40), (45, 24), (20, 50), (39, 47)):
        m.tile('ground', x, y, 'puddle')

    # ---------------------------------------------------------------- SEATTLE CENTER and THE NEEDLE (north-west)
    S('sky_needle', 18, 4)                       # THE NEEDLE: base (18..20, 11..12) solid; the lift (19,13)
    S('museum', 22, 5, tileset='exterior2')     # SCIENCE CENTRE: doors (24,9),(25,9), closed (signs)
    S('fountain', 22, 12)
    S('bench', 16, 15)
    S('streetlamp_rain', 16, 11)
    S('streetlamp_rain', 26, 15)
    m.tile('detail', 22, 16, 'sign_wood')        # SEATTLE CENTER
    # MYRTLE SHORE: ferns by the boardwalk
    moss(m, rect(11, 4, 15, 15))
    ferns(m, rect(11, 5, 15, 10))
    S('cedar', 11, 12)
    S('maple_moss', 13, 13)

    # ---------------------------------------------------------------- the ATTENTION GYM (north, east of the avenue)
    S('gym_attention', 31, 7)                    # door (34,12)
    S('banner_pole', 30, 10)
    S('banner_pole', 38, 10)
    m.tile('detail', 39, 13, 'sign_wood')        # ATTENTION GYM
    S('cedar', 40, 4)
    S('fir', 40, 8)

    # ---------------------------------------------------------------- HILLTOP PARK (north-east): ferns, the bench
    moss(m, rect(42, 3, 55, 15))
    m.area('path', rect(43, 12, 54, 13) | rect(43, 4, 43, 13))
    ferns(m, rect(45, 4, 54, 10) - rect(49, 6, 51, 9))
    S('oak_tree', 49, 6)                         # the old oak in the middle of the ferns (3x4: 49..51, 6..9)
    S('bench', 47, 14)                           # a park bench (47..48,14): the Zuckerberg cameo sits beside it
    S('streetlamp_rain', 52, 14)
    m.tile('detail', 44, 14, 'sign_wood')        # HILLTOP PARK
    # the hill's houses (the lane at row 24 runs in front of them)
    S('house_foursquare', 44, 17)                # door (46,23) -> sea_house
    S('house_craftsman', 50, 19)                 # door (52,23) (locked)
    S('glass_tower', 32, 16)                     # flats: doors (33,24),(34,24) (locked: a sign)
    S('fir', 38, 18)
    S('maple_moss', 40, 20)
    m.tile('detail', 42, 22, 'mailbox')
    m.tile('detail', 43, 22, 'rain_barrel')

    # ---------------------------------------------------------------- PIKE MARKET (west, between the streets)
    S('waterfront_market', 17, 20)               # the market hall: door (21,24) (a sign: the stalls are outside today)
    S('market_stall_flowers', 12, 22)            # (12..14, 22..23)
    S('market_stall_fish', 12, 26)               # (12..14, 26..27): the fish-throwing stall
    S('coffee_cart', 24, 26)                     # (24..25, 26..28)
    for x in (19, 21):
        S('kiosk', x, 27)
    m.tile('detail', 11, 27, 'fish_crate')
    m.tile('detail', 16, 29, 'cafe_table')
    m.tile('detail', 18, 29, 'cafe_table')
    S('streetlamp_rain', 16, 25)
    for (x, y) in ((14, 29), (26, 25)):
        m.tile('detail', x, y, 'pigeon')

    # ---------------------------------------------------------------- the coffee district, the Centre, the Mart
    S('model_center', 31, 26)                    # doors (33,31),(34,31)
    S('token_mart', 38, 25)                      # door (40,31)
    S('coffee_shop', 44, 25)                     # DRIP & DIFF: door (46,31)
    S('coffee_roaster', 50, 26)                  # the roaster: SOLD OUT (sign), door (52,31)
    S('streetlamp_rain', 37, 30)
    S('streetlamp_rain', 49, 30)
    m.tile('detail', 43, 31, 'bike_colourful')
    m.tile('detail', 54, 31, 'newspaper_box')

    # ---------------------------------------------------------------- the waterfront (south-west)
    S('museum', 20, 34, tileset='exterior2')     # THE AQUARIUM: doors (22,38),(23,38), closed (signs)
    S('food_truck', 13, 35)                      # fish and chips
    S('bench', 15, 39)
    m.tile('detail', 26, 36, 'sign_wood')        # the wall of gum
    S('ferry_terminal', 12, 45)                  # FERRY TERMINAL: door (16,48) -> sea_terminal
    S('streetlamp_rain', 21, 46)
    S('bench', 23, 49)
    S('sign_ferry', 11, 49)                      # FERRIES: REDMOND (the pier sign, (11,50))
    for (x, y) in ((25, 50), (18, 51), (9, 20), (9, 43)):
        m.tile('detail', x, y, 'gull_perched', tileset='exterior2')
    m.tile('detail', 26, 44, 'trash_bin')

    # ---------------------------------------------------------------- startups and LANTERN LAB (south-east)
    S('warehouse_loft', 32, 35)                  # a startup: door (35,38) -> sea_startup
    S('warehouse_brick', 39, 35)                 # RAINY DAY VENTURES: door (42,38) (locked)
    S('lab', 47, 34)                             # LANTERN LAB: door (50,38) -> sea_lab
    S('streetlamp_rain', 46, 37)
    S('bike_rack', 38, 39)
    # SOUND VIEW PARK (ferns)
    moss(m, rect(30, 43, 43, 51))
    m.area('path', rect(31, 43, 42, 43))
    ferns(m, rect(32, 45, 40, 50))
    S('fir', 41, 45)
    S('cedar', 41, 48)
    S('maple_moss', 30, 46)
    m.tile('detail', 31, 44, 'sign_wood')        # SOUND VIEW PARK
    # the light-rail station (the arrival)
    S('station_shelter', 47, 44)                 # (47..50, 44..46)
    conn_fill(m, 'rail', rect(44, 50, W - 5, 50))
    S('ticket_machine', 52, 45)
    m.tile('detail', 45, 45, 'sign_wood')        # LINK LIGHT RAIL

    town_objects(m)
    return m


def town_objects(m):
    m.zone(0, 0, W, H, 'SEATTLE', music='seattle')
    m.zone(11, 5, 5, 6, 'SEATTLE', music='seattle', encounters='seattle_shore')
    m.zone(45, 4, 10, 7, 'SEATTLE', music='seattle', encounters='seattle_park')
    m.zone(32, 45, 9, 6, 'SEATTLE', music='seattle', encounters='seattle_sound')
    # ---------------------------------------------------------------- arrivals and doors
    m.spawn('arrival', 49, 48, facing='up')
    m.spawn('seattle_ferry_pier', 3, 50, facing='right')
    m.door(34, 12, 'gym7_lobby', 'entrance', 'gym_door')
    m.door(33, 31, 'sea_center', 'entrance', 'center_door')
    m.warp(34, 31, 'sea_center', 'entrance', facing='up')
    m.door(40, 31, 'sea_mart', 'entrance', 'mart_door')
    m.door(46, 31, 'sea_coffee', 'entrance', 'coffee_door')
    m.door(46, 23, 'sea_house', 'entrance', 'house_door')
    m.door(35, 38, 'sea_startup', 'entrance', 'startup_door')
    m.door(50, 38, 'sea_lab', 'entrance', 'lab_door')
    m.door(16, 48, 'sea_terminal', 'entrance', 'terminal_door')
    m.warp(19, 13, 'sea_needle', 'entrance', facing='up', sfx='door')
    m.spawn('needle_door', 19, 14, facing='down')
    # locked doors read as signs
    for (x, y, sc) in ((24, 9, 'sea.science_door'), (25, 9, 'sea.science_door'), (52, 23, 'sea.house_locked'),
                       (33, 24, 'sea.apartment_door'), (34, 24, 'sea.apartment_door'), (52, 31, 'sea.sold_out'),
                       (42, 38, 'sea.vc_door'), (21, 24, 'sea.market_sign'), (22, 38, 'sea.aquarium_door'), (23, 38, 'sea.aquarium_door')):
        m.block(x, y)
        m.sign(x, y, script=sc, anySide=True, name='door%d_%d' % (x, y))
    # ---------------------------------------------------------------- the ferry pier (S5B hand-off)
    m.prop('sea_ferry', FERRY[0], FERRY[1], 'fx/ferry', w=7, h=3)
    m.trigger(1, 50, 2, 2, 'sea.ferry_gate')  # INTEG-S5: two columns, so stepping onto the pier's end boards
    m.npc('sea_deckhand', 6, 51, 'hiker', script='sea.deckhand', facing='left', movement='look')
    # ---------------------------------------------------------------- signs
    m.sign(22, 16, script='sea.center_sign', anySide=True)
    m.sign(39, 13, script='sea.gym_sign', anySide=True)
    m.sign(44, 14, script='sea.park_sign', anySide=True)
    m.sign(26, 36, script='sea.gum_wall', anySide=True)
    m.sign(11, 50, script='sea.pier_sign', anySide=True)
    m.sign(31, 44, script='sea.sound_sign', anySide=True)
    m.sign(45, 45, script='sea.rail_sign', anySide=True)
    m.sign(52, 46, script='sea.ticket_machine', anySide=True)
    for x in (18, 20):
        m.sign(x, 12, script='sea.needle_base', anySide=True, name='needle%d' % x)
    for x in (19, 21):
        m.sign(x, 28, script='sea.market_kiosk', anySide=True, name='kiosk%d' % x)
    for x in (12, 13, 14):
        m.sign(x, 27, script='sea.fish_crates', anySide=True, name='fish%d' % x)
        m.sign(x, 23, script='sea.flower_stall', anySide=True, name='flower%d' % x)
    for x in range(13, 17):
        m.sign(x, 37, script='sea.chips_truck', anySide=True, name='chips%d' % x)
    m.sign(24, 28, script='sea.coffee_cart', anySide=True)
    m.sign(25, 28, script='sea.coffee_cart', anySide=True, name='cart2')
    for (x, y) in ((47, 14), (48, 14)):
        m.sign(x, y, script='sea.zuck_bench', anySide=True, name='zbench%d' % x)
    for (x, y) in ((16, 15), (17, 15)):
        m.sign(x, y, script='sea.center_bench', anySide=True, name='cbench%d' % x)
    for (x, y) in ((15, 39), (16, 39), (23, 49), (24, 49)):
        m.sign(x, y, script='sea.rain_bench', anySide=True, name='rbench%d_%d' % (x, y))
    for (x, y) in ((22, 14), (23, 14), (24, 14)):
        m.sign(x, y, script='sea.fountain', anySide=True, name='fount%d' % x)
    for x in (31, 37):
        m.sign(x, 31, script='sea.center_facade', anySide=True, name='cfac%d' % x)
    # ---------------------------------------------------------------- hidden and visible items
    m.item(16, 5, 'max_patch', 'item_sea_shore_patch', hidden=True)       # in the Myrtle Shore grass, by the plaza
    m.item(54, 4, 'great_orb', 'item_sea_park_orb', hidden=True)          # the park's far corner
    m.item(27, 30, 'big_patch', 'item_sea_market_patch', hidden=True)     # under the market's last awning
    m.item(12, 51, 'max_patch', 'item_sea_pier_patch', hidden=True)       # behind the pier sign
    m.item(55, 40, 'great_orb', 'item_sea_lab_orb', hidden=True)          # round the back of the lab's street
    m.item(39, 51, 'checkpoint', 'item_sea_sound_checkpoint', hidden=True)  # Sound View Park, under the last tree
    m.item(30, 3, 'max_patch', 'item_sea_gym_patch')                      # the avenue's north end
    m.item(55, 24, 'big_patch', 'item_sea_hill_patch')                    # the end of the hill lane
    m.item(11, 41, 'great_orb', 'item_sea_low_orb')
    # ---------------------------------------------------------------- people
    m.npc('sea_tess', 47, 48, 'tess', script='sea.tess', facing='right', hideIfFlag='s5a_tess_at_lab')
    m.npc('sea_fishmonger', 15, 26, 'angler', script='sea.fishmonger', facing='left')
    m.npc('sea_fish_catcher', 18, 26, 'man', script='sea.fish_catcher', facing='left', movement='look')
    m.npc('sea_market_kid', 21, 26, 'boy', script='sea.market_kid', facing='up', movement='look')
    m.npc('sea_flower', 15, 23, 'woman', script='sea.flower_seller', facing='left')
    m.npc('sea_barista_cart', 24, 25, 'barista', script='sea.cart_barista', facing='down')
    m.npc('sea_tourist', 21, 13, 'commuter_f', script='sea.tourist', facing='up', movement='look')
    m.npc('sea_umbrella', 25, 12, 'man_b', script='sea.umbrella_man', facing='left', movement='wander', radius=2)
    m.npc('sea_rain_kid', 36, 15, 'girl', script='sea.rain_kid', facing='down', movement='look')
    m.npc('sea_vc', 44, 39, 'vc', script='sea.vc', facing='left', movement='look')
    m.npc('sea_founder', 36, 39, 'founder', script='sea.founder', facing='down', movement='look')
    m.npc('sea_ferry_fan', 12, 49, 'elder', script='sea.ferry_fan', facing='left', movement='look')
    m.npc('sea_gull_man', 20, 50, 'elder_b', script='sea.gull_feeder', facing='down', movement='look')
    m.npc('sea_jogger', 9, 30, 'jogger', script='sea.jogger', facing='down', movement='wander', radius=3)
    m.npc('sea_resident', 48, 24, 'woman_d', script='sea.resident', facing='down', movement='look')
    m.npc('sea_commuter', 53, 48, 'commuter', script='sea.commuter', facing='left', movement='look')
    m.npc('sea_zuck', 49, 14, 'cameo_mark', script='sea.zuck', facing='left')
    m.npc('sea_tess_lamp', 21, 16, 'tess', script='probe.tess_lamp', facing='down', showIfFlag='s5a_probe_failed', hideIfFlag='s5a_rec_park')
    m.npc('sea_yilong', 35, 14, 'yilong', script='sea.yilong', facing='down', hideIfFlag='gym7_badge')
    # trainers (Lv41-44): the Act 3 route between the station and the gym
    m.npc('sea_t_cyclist', 29, 36, 'trainer_f', script=None, facing='up', sight=3, trainer='sea_cyclist')
    m.npc('sea_t_dev', 38, 33, 'techie', script=None, facing='left', sight=4, trainer='sea_dev')
    m.npc('sea_t_fisher', 5, 23, 'hiker', script=None, facing='right', sight=2, trainer='sea_fisher')
    m.npc('sea_t_barista', 26, 29, 'woman_b', script=None, facing='left', sight=3, trainer='sea_barista')
    m.npc('sea_t_hiker', 46, 11, 'hiker', script=None, facing='down', sight=3, trainer='sea_hiker')
    m.npc('sea_t_student', 13, 17, 'kid_scientist', script=None, facing='right', sight=4, trainer='sea_student')
    m.npc('sea_t_sailor', 9, 46, 'trainer_m', script=None, facing='down', sight=3, trainer='sea_sailor')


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


def sea_cabin():
    """The red-eye from Waterloo: rows of seats, the window seat, Tess across the aisle."""
    m = room('sea_cabin', 14, 11, 'cabin', 'cabin', 'air_travel', 'FLIGHT 7')
    m.props['onEnter'] = 's5a.cabin_enter'
    m.props['travelArrival'] = 'seat'
    for y in range(2, 10):
        m.tile('ground', 6, y, 'floor_cabin_aisle_v')
        m.tile('ground', 7, y, 'floor_cabin_aisle_v')
    sat = {(2, 5), (9, 5), (10, 7), (3, 9)}
    for y in (3, 5, 7, 9):
        for x in (2, 3, 4, 9, 10, 11):
            if (x, y) not in sat:
                m.tile('detail', x, y, 'cabin_seat_s')
    m.stamp('window', 2, 0)
    m.spawn('seat', 2, 5, facing='up')
    m.sign(2, 3, script='s5a.cabin_screen', anySide=True)
    m.npc('cb_tess', 9, 5, 'tess', script='s5a.cabin_tess', facing='left')
    m.npc('cb_crew', 7, 8, 'barista', script='s5a.cabin_crew', facing='up')
    m.npc('cb_coder', 10, 7, 'techie', script='s5a.cabin_coder', facing='up')
    m.npc('cb_yilong', 3, 9, 'yilong', script='s5a.cabin_yilong', facing='up', showIfFlag='pm_yilong_asked')
    return m


def sea_center():
    m = room('sea_center', 13, 10, 'center', 'center', 'center', 'LLMMON CENTRE', seed=511)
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
    S('pc_storage', 11, 6)
    m.tile('detail', 9, 8, 'boots_mat')
    mat(m, 6, 'seattle', 'center_door', 'teal')
    m.spawn('counter', 6, 5, facing='up')
    m.npc('sc_nurse', 6, 3, 'nurse', script='sea.nurse', facing='down')
    m.npc('sc_liaison', 10, 6, 'aide', script='sea.liaison', facing='left')
    m.npc('sc_dripping', 3, 7, 'commuter', script='sea.center_drip', facing='right', movement='look')
    signs(m, [(11, 7)], 'storage.open')
    signs(m, [(1, 6), (2, 6)], 'sea.center_bench_in')
    return m


def sea_mart():
    m = room('sea_mart', 12, 9, 'mart', 'mart', 'center', 'TOKEN MART', seed=513)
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
    mat(m, 5, 'seattle', 'mart_door', 'violet')
    m.npc('sm_clerk', 2, 3, 'clerk', script='sea.clerk', facing='down')
    m.npc('sm_shopper', 7, 6, 'woman', script='sea.mart_shopper', facing='up', movement='look')
    signs(m, [(5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], 'sea.mart_shelf')
    signs(m, [(6, 5), (7, 5), (8, 5), (9, 5)], 'sea.mart_umbrellas')
    return m


def sea_coffee():
    """DRIP & DIFF: an espresso bar, regulars, the free cup, a laptop table of founders."""
    m = room('sea_coffee', 13, 9, 'neighbor', 'wood_a', 'seattle', 'DRIP & DIFF', seed=515)
    S = m.stamp
    counter(m, 'shop', 2, 6, 3, register_at=4)
    S('espresso_machine', 2, 1)
    S('espresso_machine', 5, 1)
    S('window', 9, 0)
    S('table', 8, 5)
    S('table', 3, 5)
    S('plant', 11, 2)
    mat(m, 6, 'seattle', 'coffee_door', 'red')
    m.npc('cf_barista', 4, 2, 'barista', script='sea.barista', facing='down')
    m.npc('cf_regular', 10, 4, 'elder', script='sea.coffee_regular', facing='left', movement='look')
    m.npc('cf_founder', 7, 6, 'founder', script='sea.coffee_founder', facing='right', movement='look')
    m.npc('cf_writer', 2, 6, 'scholar', script='sea.coffee_writer', facing='right', movement='look')
    signs(m, [(8, 5), (9, 5)], 'sea.coffee_table')
    signs(m, [(3, 5), (4, 5)], 'sea.coffee_laptops')
    signs(m, [(5, 2)], 'sea.espresso')
    return m


def sea_startup():
    m = room('sea_startup', 16, 10, 'campus', 'campus', 'seattle', 'STARTUP OFFICE', seed=517)
    S = m.stamp
    S('window_teal', 1, 0)
    S('whiteboard_chart', 4, 0)
    S('poster_frame', 8, 0)
    S('window_teal', 12, 0)
    S('meeting_pod', 1, 5)
    S('desk_pc', 9, 2)
    S('desk_pc', 12, 2)
    S('beanbag_gold', 11, 7)
    S('beanbag_blue', 13, 7)
    S('snack_wall', 6, 1)
    mat(m, 7, 'seattle', 'startup_door', 'teal', width=2)
    m.npc('st_ceo', 5, 4, 'founder', script='sea.startup_ceo', facing='down', movement='look')
    m.npc('st_intern', 10, 4, 'intern', script='sea.startup_intern', facing='up')
    m.npc('st_eng', 13, 4, 'engineer', script='sea.startup_eng', facing='up')
    m.npc('st_dog', 12, 7, 'girl', script='sea.startup_pm', facing='left', movement='look')
    signs(m, [(4, 1), (5, 1)], 'sea.startup_chart')
    signs(m, [(8, 1)], 'sea.startup_poster')
    signs(m, [(6, 2), (7, 2)], 'sea.startup_snacks')
    signs(m, [(1, 6), (2, 6), (3, 6)], 'sea.startup_pod')
    return m


def sea_lab():
    """LANTERN LAB, the front room: a small safety lab. Dr. Osei, two researchers, the Probe bench,
    the board of what they can and cannot see. The back room (the rig) is through the door at (13,1)."""
    m = room('sea_lab', 16, 11, 'lab', 'lab', 'seattle', 'LANTERN LAB', seed=519)
    m.props['onEnter'] = 'probe.lab_enter'
    S = m.stamp
    S('window_blue', 1, 0)
    S('whiteboard', 4, 0)
    S('chalkboard', 7, 0)
    S('door_inner', 13, 0)
    S('lab_table', 5, 5)
    S('lab_rack', 1, 3)
    S('lab_rack', 1, 5)
    S('terminal', 10, 2)
    S('plant', 14, 7)
    rug(m, 'rug_teal', 4, 7, 5, 2)
    m.warp(13, 2, 'sea_rig', 'entrance', facing='up', sfx='door')
    m.spawn('rig_door', 13, 3, facing='down')
    mat(m, 7, 'seattle', 'lab_door', 'teal')
    m.npc('lb_osei', 8, 4, 'scholar', script='probe.osei', facing='down')
    m.npc('lb_tess', 11, 6, 'tess', script='probe.tess', facing='left', showIfFlag='s5a_tess_at_lab', hideWhen='flag:s5a_probe_failed & !flag:s5a_rec_park')
    m.npc('lb_researcher', 3, 7, 'kid_scientist', script='probe.researcher', facing='right', movement='look')
    m.npc('lb_spar', 12, 8, 'engineer', script='probe.sparring', facing='left')
    signs(m, [(4, 1), (5, 1)], 'probe.board_seen')
    signs(m, [(7, 1), (8, 1), (9, 1)], 'probe.board_unseen')
    signs(m, [(5, 5), (6, 5), (7, 5)], 'probe.bench')
    signs(m, [(10, 3)], 'probe.terminal')
    signs(m, [(1, 4), (1, 6)], 'probe.racks')
    return m


def sea_rig():
    """LANTERN LAB, the rig room: the recordings shelf (left), the TRAIN console (middle), the TEST bay (right)."""
    m = room('sea_rig', 14, 10, 'lab', 'lab', 'seattle', 'THE PROBE RIG', seed=521)
    m.props['onEnterEarly'] = 'probe.rig_early'
    m.props['hideEval'] = True
    S = m.stamp
    S('lab_shelf', 2, 1)
    S('lab_console', 6, 1)
    S('lab_core', 10, 1)
    S('server_glass', 1, 6)
    mat(m, 6, 'sea_lab', 'rig_door', 'teal')
    signs(m, [(2, 2), (3, 2)], 'probe.shelf')
    signs(m, [(6, 2), (7, 2)], 'probe.train')
    signs(m, [(10, 3), (11, 3)], 'probe.test')
    signs(m, [(1, 7), (2, 7)], 'probe.servers')
    return m


def sea_house():
    m = room('sea_house', 12, 9, 'home', 'wood_b', 'seattle', 'HOUSE', seed=523)
    S = m.stamp
    S('window', 1, 0)
    S('bookshelf', 4, 1)
    S('tv', 7, 1)
    S('fridge', 10, 1)
    rug(m, 'rug_blue', 4, 4, 4, 3)
    S('sofa', 5, 6)
    S('plant', 1, 5)
    mat(m, 6, 'seattle', 'house_door', 'green')
    m.npc('sh_dad', 2, 4, 'man', script='sea.house_dad', facing='right')
    m.npc('sh_kid', 9, 5, 'boy', script='sea.house_kid', facing='left', movement='look')
    signs(m, [(7, 2), (8, 2)], 'sea.house_tv')
    signs(m, [(4, 2), (5, 2)], 'sea.house_books')
    signs(m, [(10, 2)], 'sea.house_fridge')
    return m


def sea_needle():
    """THE NEEDLE, the observation deck: windows all round, telescopes, a gift kiosk."""
    m = room('sea_needle', 14, 10, 'terminal', 'terminal', 'seattle', 'THE NEEDLE', seed=525)
    S = m.stamp
    for x in (1, 4, 8, 11):
        S('window_blue', x, 0)
    S('globe', 6, 3)
    S('ticket_kiosk', 12, 3)
    S('plant_palm', 1, 6)
    mat(m, 6, 'seattle', 'needle_door', 'teal')
    m.npc('nd_guide', 9, 4, 'aide', script='sea.needle_guide', facing='left')
    m.npc('nd_couple', 3, 6, 'woman', script='sea.needle_couple', facing='up', movement='look')
    m.npc('nd_kid', 10, 7, 'kid_scientist', script='sea.needle_kid', facing='up', movement='look')
    for x in (1, 2, 4, 5, 8, 9, 11, 12):
        m.sign(x, 1, script='sea.needle_window', name='nw%d' % x)
    # CONTENT-S7A: the roof door (post-game: the service stair up to the top, tools/maps/postgame.py)
    S('door_inner', 7, 0)
    m.sign(7, 1, script='nd.roof_door')
    m.spawn('roof_door', 7, 2, facing='down')
    for (x, y) in ((6, 3), (12, 3)):
        m.block(x, y)
    signs(m, [(6, 3)], 'sea.needle_globe')
    signs(m, [(12, 3)], 'sea.needle_kiosk')
    return m


def sea_terminal():
    m = room('sea_terminal', 16, 10, 'station', 'station', 'seattle', 'FERRY TERMINAL', seed=527)
    S = m.stamp
    S('departure_board', 5, 0)
    S('window_teal', 1, 0)
    S('window_teal', 12, 0)
    S('bench_row', 3, 5)
    S('bench_row', 7, 5)
    S('bench_row', 11, 5)
    S('ticket_kiosk', 1, 3)
    counter(m, 'shop', 9, 11, 3)
    mat(m, 7, 'seattle', 'terminal_door', 'teal', width=2)
    m.npc('tm_agent', 10, 2, 'clerk', script='sea.ferry_agent', facing='down')
    m.npc('tm_commuter', 4, 6, 'commuter', script='sea.terminal_commuter', facing='up', movement='look')
    m.npc('tm_bike', 13, 7, 'ace_m', script='sea.terminal_cyclist', facing='left', movement='look')
    signs(m, [(5, 1), (6, 1), (7, 1)], 'sea.ferry_board')
    signs(m, [(3, 5), (4, 5), (7, 5), (8, 5), (11, 5), (12, 5)], 'sea.terminal_bench')
    signs(m, [(1, 4)], 'sea.terminal_kiosk')
    return m


# ============================================================================ the Attention Gym
# Room geometry is mirrored in src/game/content/gym7.ts (G7). Tokens stand on pedestals in a row; the
# statue that asks the question stands at the head of the hall; the beam and the weight bars are drawn by
# gym7.ts over the floor. Key plates hang on the rack (a shelf); the door (stairs up) is latched by the flag.
R1_TOK = [(4, 7), (7, 7), (10, 7), (13, 7)]
R2_TOK = [(3, 7), (5, 7), (7, 7), (9, 7), (11, 7), (13, 7)]
R4_TOK = [(5, 7), (8, 7), (11, 7)]
R3_LAYERS = (5, 9, 13, 17, 21)


def hall(id, w, h, name, seed):
    m = room(id, w, h, 'attention', 'attention', 'gym_attention', name, seed=seed)
    m.props['hideEval'] = True
    return m


def up_stairs(m, x, to_map, gate=None, latch=None, spawn='stairs'):
    m.stamp('stairs_up', x, 0)
    for i in (0, 1):
        m.warp(x + i, 1, to_map, 'entrance', facing='up', sfx='stairs')
    if gate:
        m.obj('door', x, 1, 2, 1, name=gate, id=gate, when='flag:' + latch, latch=latch)
    if spawn:
        m.spawn(spawn, x, 2, facing='down')


def tokens(m, cells, room_no):
    for k, (x, y) in enumerate(cells):
        m.stamp('statue_pedestal', x, y - 1)
        m.block(x, y)
        m.obj('sign', x, y, name='tok%d_%d' % (room_no, k), script='gym7.token', anySide=True, room=room_no, idx=k)


def gym7_lobby():
    m = hall('gym7_lobby', 15, 12, 'ATTENTION GYM', 541)
    m.props['onEnter'] = 'gym7.enter_lobby'
    S = m.stamp
    up_stairs(m, 6, 'gym7_r1', spawn='stairs')
    S('statue_bird_gold', 2, 3)
    S('statue_fox_cyan', 12, 3)
    S('statue_bust', 3, 7)
    S('statue_plaque', 4, 8)
    S('statue_bust', 11, 7)
    S('statue_plaque', 10, 8)
    rug(m, 'rug_violet', 5, 4, 5, 3)
    mat(m, 6, 'seattle', 'gym_door', 'violet')
    m.spawn('leader_return', 6, 3, facing='down')
    m.npc('g7_guide', 5, 6, 'aide', script='gym7.guide', facing='right')
    m.npc('g7_yilong', 12, 6, 'yilong', script='gym7.yilong', facing='left', showIfFlag='gym7_badge')
    m.sign(4, 8, script='gym7.plaque_leader', anySide=True)
    m.sign(10, 8, script='gym7.plaque_badges', anySide=True)
    for (x, y) in ((3, 8), (11, 8), (2, 4), (12, 4)):
        m.sign(x, y, script='gym7.statue', anySide=True, name='st%d_%d' % (x, y))
    return m


def gym7_r1():
    """1: ONE QUESTION (17x12). Tokens THE CAT SAT DOWN on pedestals R1_TOK; SAT's question on the statue
    (8,3); the key rack (shelf) at (1..2, 9..10); the stairs at (14,0) open on gym7_r1."""
    m = hall('gym7_r1', 17, 12, 'ATTENTION GYM 1', 543)
    m.props['onEnterEarly'] = 'gym7.early_r1'
    m.props['onEnter'] = 'gym7.enter_r1'
    S = m.stamp
    up_stairs(m, 14, 'gym7_r2', gate='r1_gate', latch='gym7_r1')
    S('statue_bust_lit', 8, 2)
    m.obj('sign', 8, 3, name='statue1', script='gym7.statue_ask', anySide=True, room=1, head='gold')
    S('shelf_2x2', 1, 9)
    signs(m, [(1, 10), (2, 10)], 'gym7.rack')
    tokens(m, R1_TOK, 1)
    m.sign(3, 1, script='gym7.board_r1')
    m.sign(4, 1, script='gym7.board_r1', name='b1b')
    mat(m, 8, 'gym7_lobby', 'stairs', 'violet')
    m.npc('g7_amara', 12, 10, 'ace_f', script='gym7.trainer', facing='left', sight=3, trainer='gym7_a', sightScript='gym7.trainer')
    m.npc('g7_bo', 5, 4, 'scholar', script='gym7.trainer', facing='down', sight=2, trainer='gym7_b', sightScript='gym7.trainer')
    return m


def gym7_r2():
    """2: MANY HEADS (17x12). Tokens THE CAT SAT ON THE MAT; first one gold statue (one head asking two
    things), the lever (2,3) splits it into the rose (WHO) and cyan (WHERE) heads."""
    m = hall('gym7_r2', 17, 12, 'ATTENTION GYM 2', 545)
    m.props['onEnterEarly'] = 'gym7.early_r2'
    m.props['onEnter'] = 'gym7.enter_r2'
    S = m.stamp
    up_stairs(m, 14, 'gym7_r3', gate='r2_gate', latch='gym7_r2')
    S('statue_bust_lit', 8, 2)
    m.obj('sign', 8, 3, name='statue2g', script='gym7.statue_ask', anySide=True, room=2, head='gold')
    S('statue_bust_lit', 5, 2)
    m.obj('sign', 5, 3, name='statue2r', script='gym7.statue_ask', anySide=True, room=2, head='rose')
    S('statue_bust_lit', 11, 2)
    m.obj('sign', 11, 3, name='statue2c', script='gym7.statue_ask', anySide=True, room=2, head='cyan')
    S('statue_plaque', 2, 3)
    m.sign(2, 3, script='gym7.split_lever', anySide=True)
    S('shelf_2x2', 1, 9)
    signs(m, [(1, 10), (2, 10)], 'gym7.rack')
    tokens(m, R2_TOK, 2)
    m.sign(3, 1, script='gym7.board_r2')
    mat(m, 8, 'gym7_r1', 'stairs', 'violet')
    m.npc('g7_cyrus', 15, 6, 'ace_m', script='gym7.trainer', facing='left', sight=3, trainer='gym7_c', sightScript='gym7.trainer')
    m.npc('g7_dita', 15, 10, 'kid_scientist', script='gym7.trainer', facing='left', sight=2, trainer='gym7_d', sightScript='gym7.trainer')
    return m


def gym7_r3():
    """3: THE RESIDUAL HIGHWAY (25x10). The corridor (rows 4..6) runs east through five layers (x in
    R3_LAYERS); a lever beside each layer (x-1, 3) gives it one of three highway plates (row 8, drawn). The
    console at (23,3) RUNs the stream east and the lesson (gradient) back west (gym7.ts)."""
    m = hall('gym7_r3', 25, 10, 'ATTENTION GYM 3', 547)
    m.props['onEnterEarly'] = 'gym7.early_r3'
    m.props['onEnter'] = 'gym7.enter_r3'
    S = m.stamp
    ts, first = m.ts('interior')
    void = first + ts.cat['tiles']['void']
    up_stairs(m, 22, 'gym7_r4', gate='r3_gate', latch='gym7_r3')
    # the highway lane (row 8) is for the stream, not for walking: a low rail (void) between it and the floor
    for x in range(1, 24):
        m.set('ground', x, 7, void)
    for k, x in enumerate(R3_LAYERS):
        S('statue_plaque', x - 1, 3)
        m.obj('sign', x - 1, 3, name='lever%d' % k, script='gym7.bypass', anySide=True, idx=k)
    m.sign(2, 1, script='gym7.board_r3')
    m.obj('sign', 23, 3, name='meter3', script='gym7.meter_r3', anySide=True)
    S('statue_plaque', 23, 3)
    m.spawn('entrance', 1, 5, facing='right')
    # the way back down: a mat on the west wall's floor (the room is entered from the west end)
    m.tile('detail', 1, 6, 'mat_exit_violet')
    m.warp(1, 6, 'gym7_r2', 'stairs', facing='down', sfx='exit')
    m.npc('g7_emeka', 11, 5, 'engineer', script='gym7.trainer', facing='left', sight=1, trainer='gym7_e', sightScript='gym7.trainer')
    m.npc('g7_freya', 19, 4, 'ace_f', script='gym7.trainer', facing='down', sight=2, trainer='gym7_f', sightScript='gym7.trainer')
    return m


def gym7_r4():
    """4: WHERE IN THE SENTENCE (17x12). Tokens DOG BITES MAN (R4_TOK), the position plaques' rack (1..2, 10),
    BITES's question on the statue (8,3), the sentence board (5..11,1) that flips once the first is read."""
    m = hall('gym7_r4', 17, 12, 'ATTENTION GYM 4', 549)
    m.props['onEnterEarly'] = 'gym7.early_r4'
    m.props['onEnter'] = 'gym7.enter_r4'
    S = m.stamp
    up_stairs(m, 14, 'gym7_r5', gate='r4_gate', latch='gym7_r4')
    S('statue_bust_lit', 8, 2)
    m.obj('sign', 8, 3, name='statue4', script='gym7.statue_ask', anySide=True, room=4, head='rose')
    S('shelf_2x2', 1, 9)
    signs(m, [(1, 10), (2, 10)], 'gym7.plaque_rack')
    tokens(m, R4_TOK, 4)
    for x in range(4, 13):
        m.sign(x, 1, script='gym7.board_r4', name='b4_%d' % x)
    mat(m, 8, 'gym7_r3', 'stairs', 'violet')
    m.npc('g7_goran', 14, 8, 'scholar', script='gym7.trainer', facing='left', sight=3, trainer='gym7_g', sightScript='gym7.trainer')
    m.npc('g7_hana', 4, 4, 'girl', script='gym7.trainer', facing='down', sight=2, trainer='gym7_h', sightScript='gym7.trainer')
    return m


def gym7_r5():
    """5: NO PEEKING (17x12). THE CAT SAT ON THE MAT on pedestals R2_TOK; the second THE's statue (11,3) guesses the
    next word; the curtain lever (2,3) chooses how many tokens it may see (the causal mask)."""
    m = hall('gym7_r5', 17, 12, 'ATTENTION GYM 5', 553)
    m.props['onEnterEarly'] = 'gym7.early_r5'
    m.props['onEnter'] = 'gym7.enter_r5'
    S = m.stamp
    up_stairs(m, 14, 'gym7_top', gate='r5_gate', latch='gym7_r5')
    S('statue_bust_lit', 11, 2)
    m.obj('sign', 11, 3, name='statue5', script='gym7.statue_ask', anySide=True, room=5, head='cyan')
    S('statue_plaque', 2, 3)
    m.sign(2, 3, script='gym7.curtain', anySide=True)
    tokens(m, R2_TOK, 5)
    m.sign(3, 1, script='gym7.board_r5')
    mat(m, 8, 'gym7_r4', 'stairs', 'violet')
    return m


def gym7_top():
    m = hall('gym7_top', 15, 12, 'ATTENTION GYM', 551)
    m.props['onEnterEarly'] = 'gym7.early_top'
    S = m.stamp
    S('gym_dais', 6, 2)
    for (x, sp) in ((2, 'statue_bird_gold'), (4, 'statue_fox_cyan'), (10, 'statue_fish_rose'), (12, 'statue_robot_gold')):
        S(sp, x, 2)
    rug(m, 'rug_violet', 5, 5, 5, 4)
    mat(m, 7, 'gym7_lobby', 'leader_return', 'violet')
    m.spawn('challenger', 7, 8, facing='up')
    m.spawn('entrance', 7, 9, facing='up')
    m.npc('g7_vaswani', 7, 4, 'leader_vaswani', script='gym7.vaswani', facing='down')
    m.trigger(6, 9, 3, 1, 'gym7.leader_intro', unlessFlag='gym7_leader_intro')
    signs(m, [(6, 3), (8, 3)], 'gym7.dais')
    for x in (2, 4, 10, 12):
        m.sign(x, 3, script='gym7.statue', anySide=True, name='ts%d' % x)
    return m


def build_all():
    return [city(), sea_cabin(), sea_center(), sea_mart(), sea_coffee(), sea_startup(), sea_lab(), sea_rig(), sea_house(),
            sea_needle(), sea_terminal(), gym7_lobby(), gym7_r1(), gym7_r2(), gym7_r3(), gym7_r4(), gym7_r5(), gym7_top()]
