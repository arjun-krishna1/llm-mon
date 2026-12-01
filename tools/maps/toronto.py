"""Toronto (Stage 4a, CONTENT-S4A): the arrival city of Act 2, its interiors, the PATH under
downtown, and Gym 5, Hinton's Backprop Dojo.

    toronto        outdoor city (44x48, snow, night on arrival). Walkable x 2..41, y 2..44.
    to_arrivals    Pearson Arrivals hall (the dojo student with the name sign; Arthur Mensch in the lounge)
    to_union       Union Hall: the transit ops desk (side quest), stairs down to the PATH
    to_tower       Bay Tower lobby (stairs down to the PATH)
    to_institute   the research institute (the 1986 paper plaque)
    to_donut       HONEY RING (double-double; the regulars' table)
    to_center      Model Center (heal point; overnight rest)
    to_mart_1f/2f  Token Mart department store (two floors; stairs down to the PATH)
    to_house_red   the hockey family          to_house_buff   Prof. Emerita Lin (gift Kimi)
    to_inn         CAPSULE INN (Scorewell's crisis team, Tess)
    to_row_a/b/c   rowhouses: the Ninja Tutor, the grad students' flat, the Okafors (the old winters)
    to_path        the PATH: an underground walkway joining the department store, Bay Tower and
                   Union Hall (shops, two trainers, the lost tourist)
    gym5_lobby     Backprop Dojo: Sensei Cmp, plaques
    gym5_k1        KATA 1 "probs minus one": practice row + exam row (4 plates each)
    gym5_k2        KATA 2 "the sum and the copy": practice graphs + exam graph
    gym5_k3        KATA 3 "shapes are the map": the scroll rack and the multiplying table
    gym5_k3x       KATA 3 exam: a fresh layer, nine plates
    gym5_k4        THE GAUNTLET: embedding -> linear -> tanh -> linear -> softmax, walked backwards
    gym5_top       Hinton

SEAMS (agreed with S4C): the King St road leaves the WEST edge at y = 23..24 (road rows 21..24) ->
map `highway_401` (offset 0). Declared only when highway_401.tmj exists; until then a snowbank closes
the edge (x 0..1). The road crosses the ravine at x 4..7 on a closed bridge (`gap` floor): CHAIN
RULE from an anchor at x = 8 to one at x = 3 (rows 23..24). Arrival spawn `arrivals` = (37, 11)
facing down, outside Pearson Arrivals' door (37,10); script `toronto.arrive` (S4C calls it from the
travel cutscene; it is also the debug start).

Puzzle geometry is mirrored in src/game/content/gym5.ts (K1/K2/K3/K4 layouts); the city's streetcar
and rink geometry in src/game/content/toronto.ts.
"""
import json
import os
from collections import deque

from mapdsl import MapDef, MAP_DIR, Tileset, h32
from interiors import room, rug, counter, signs

W, H = 44, 48
SEAM_ROWS = (23, 24)
ROUTE = 'highway_401'
TS = ['exterior', 'exterior2', 'exterior_snow']
NB = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']

# geometry shared with toronto.ts (keep in sync)
TRACK_Y = 24                  # tram_track row (the south lane, by the stops); the streetcar body is rows 23..24
CAR_WEST, CAR_EAST = 19, 36   # the streetcar's left column at the two termini (FIX-S4A: the west layover moved
                              # from x 9 (right below the Model Center door, on the walk to the dojo) to 19..24,
                              # between the crosswalks: it never parks across a door's straight path or a crosswalk)
RINK = (30, 28, 40, 35)       # rink ice x0, y0, x1, y1 (inclusive); boards one cell outside
RINK_GATE = (34, 35)          # gap in the north boards (y = 27)
RINK_BLOCKS = [(30, 29), (36, 30), (36, 32), (37, 29), (39, 30), (39, 34)]  # practice blocks on the ice
RINK_PUCKS = [(39, 35), (30, 34), (33, 28)]                     # the coach's three pucks (11 slides at best)
GAP = (4, 7)                  # ravine gap columns on the road
ANCHORS = ((3, 8), SEAM_ROWS)


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def cat(ts='exterior_snow'):
    return Tileset.get(ts).cat


def first(m, ts='exterior_snow'):
    return m.ts(ts)[1]


def blob(m, cells, name, layer='ground', ts='exterior_snow', variants=None, edge_is=True):
    at = cat(ts)['autotiles'][name]
    f = first(m, ts)
    for (x, y) in cells:
        nb = {}
        for k, (dx, dy) in zip(KEYS, NB):
            xx, yy = x + dx, y + dy
            inside = 0 <= xx < m.w and 0 <= yy < m.h
            nb[k] = ((xx, yy) in cells) if inside else edge_is
        for d, (a, b) in {'ne': ('n', 'e'), 'se': ('s', 'e'), 'sw': ('s', 'w'), 'nw': ('n', 'w')}.items():
            if not (nb[a] and nb[b]):
                nb[d] = False
        key = ''.join('1' if nb[k] else '0' for k in KEYS)
        tid = at['blob'][key]
        if key == '11111111' and 'c_variants' in at and variants:
            v = variants(x, y)
            if v is not None:
                tid = at['c_variants'][v]
        m.set(layer, x, y, f + tid)


def conn(m, cells, name, layer='detail', ts='exterior_snow', edge=False):
    at = cat(ts)['autotiles'][name]
    f = first(m, ts)
    for (x, y) in cells:
        c = ''
        for d, (dx, dy) in zip('nesw', ((0, -1), (1, 0), (0, 1), (-1, 0))):
            xx, yy = x + dx, y + dy
            if (xx, yy) in cells or (edge and not (0 <= xx < m.w and 0 <= yy < m.h)):
                c += d
        m.set(layer, x, y, f + at['byConnection'][c])


def forest(m, anchors, name='forest_snow', ts='exterior_snow'):
    at = cat(ts)['autotiles'][name]
    f = first(m, ts)
    A = set(anchors)
    for (ax, ay) in anchors:
        for r in range(3):
            if r == 0:
                rk = 'join' if (ax, ay - 2) in A else 'top'
            elif r == 1:
                rk = 'mid'
            else:
                if (ax, ay + 2) in A:
                    continue
                rk = 'bottom'
            for i in range(2):
                ck = ('l_in' if (ax - 2, ay) in A else 'l_out') if i == 0 else \
                     ('r_in' if (ax + 2, ay) in A else 'r_out')
                m.set('detail', ax + i, ay + r, f + at[rk + '_' + ck])


def snow_ground(m):
    for y in range(m.h):
        for x in range(m.w):
            hv = h32(x, y, 3) % 100
            v = 'a' if hv < 40 else 'b' if hv < 55 else 'c' if hv < 70 else 'd'
            m.tile('ground', x, y, 'snow_' + v)


def patch(m, cells, interior='deep_snow', top='deep_snow_top'):
    for (x, y) in cells:
        nm = top if (x, y - 1) not in cells else interior
        if nm == interior and h32(x, y, 9) % 7 == 0 and interior == 'deep_snow':
            nm = 'deep_snow_tracks'
        m.tile('ground', x, y, nm)


# ============================================================================ the city
def town():
    props = {'name': 'TORONTO', 'music': 'toronto', 'weather': 'snow', 'onEnter': 'toronto.enter',
             'onEnterEarly': 'toronto.early', 'travelArrival': 'arrivals'}
    conns = {}
    if exists(ROUTE):
        conns['west'] = {'map': ROUTE, 'offset': 0}
        props['connections'] = json.dumps(conns)
    m = MapDef('toronto', W, H, tilesets=TS, props=props)
    snow_ground(m)
    S = m.stamp
    f = first(m)
    # ---------------------------------------------------------------- borders (snowy pines)
    anchors = [(x, -1) for x in range(0, W, 2)] + [(x, 45) for x in range(0, W, 2)]
    anchors += [(42, y) for y in range(1, 45, 2)]
    anchors += [(0, y) for y in range(1, 18, 2)] + [(0, y) for y in range(26, 45, 2)]
    # the ravine: pines on both banks of a frozen creek (x 2..8, y 13..30); the road bridge is out
    anchors += [(2, y) for y in range(13, 19, 2)] + [(2, y) for y in range(26, 31, 2)]
    anchors += [(6, y) for y in range(13, 19, 2)] + [(6, y) for y in range(26, 31, 2)]
    forest(m, anchors)
    conn(m, {(5, y) for y in range(13, 21)} | {(5, y) for y in range(25, 33)}, 'frozen_stream', layer='ground')
    for y in range(13, 21):
        m.tile('detail', 4, y, 'rock_snow' if y % 3 else 'bush_snow')
    for y in range(25, 33):
        m.tile('detail', 4, y, 'bush_snow' if y % 2 else 'rock_snow')
    m.tile('detail', 5, 13, 'snowdrift')
    m.tile('detail', 5, 32, 'snowdrift')
    # ---------------------------------------------------------------- north block (Row A, doors y=10)
    S('needle_tower', 2, 2)                      # skyline landmark (base rows 8-9 solid)
    S('research_institute', 6, 6)                # door (9,10)
    S('donut_shop', 14, 5)                       # door (16,10)
    S('apartment', 20, 2, tileset='exterior')    # Bay Tower: doors (22,10),(23,10)
    S('office_low', 26, 6, tileset='exterior')   # Union Hall: doors (29,10),(30,10)
    S('office_low_b', 34, 6, tileset='exterior')  # Pearson Arrivals: doors (37,10),(38,10)
    S('pine_snow', 6, 2)
    S('maple_bare', 9, 2)
    S('pine_snow', 12, 2)
    S('lamp_snow', 13, 9)
    S('tree_snow', 16, 2)
    S('lamp_snow', 19, 9)
    S('pine_snow', 27, 2)
    S('maple_bare', 30, 2)
    S('snowman_a', 33, 3)
    S('tree_snow', 36, 2)
    S('pine_snow', 39, 2)
    for (x, y) in ((17, 4), (8, 5)):
        m.tile('over', x, y, 'chimney_smoke')
    blob(m, rect(2, 11, 41, 12), 'snow_path')
    m.tile('detail', 5, 11, 'hydrant')
    m.tile('detail', 25, 12, 'mailbox_snow')
    m.tile('detail', 33, 12, 'salt_box')
    S('bench_snow', 39, 12)
    # ---------------------------------------------------------------- Row B (doors y=19)
    S('model_center_snow', 9, 14)               # doors (11,19),(12,19)
    S('token_mart_snow', 16, 13)                # door (18,19): the department store
    S('house_snow_red', 22, 13)                 # door (24,19): the hockey family
    S('house_snow_buff', 28, 13)                # door (30,19): Prof. Emerita Lin
    S('house_snow_dark', 33, 13)                # door (35,19): CAPSULE INN
    S('scoreboard_blank', 38, 17, tileset='exterior2')  # the transit board (base row 19)
    for (x, y) in ((24, 13), (37, 13)):
        m.tile('over', x, y - 1, 'chimney_smoke')
    m.tile('detail', 27, 12, 'sign_wood_snow')  # Model Center / Mart / PATH sign
    # ---------------------------------------------------------------- King St (road rows 21..24)
    blob(m, rect(9, 20, 41, 20), 'snow_path')
    blob(m, rect(9, 25, 41, 25), 'snow_path')
    road = rect(0, 21, 41, 24)
    blob(m, road, 'road_snow', edge_is=False)
    rs = cat()['autotiles']['road_snow']
    for x in list(range(0, 4)) + list(range(9, 42)):
        if x % 3 != 1 and x not in (17, 18, 31, 32):
            m.set('ground', x, 22, f + rs['line_h'])
    for x in (17, 18, 31, 32):
        for y in (21, 22, 23, 24):
            m.tile('ground', x, y, 'crosswalk', tileset='exterior')
    conn(m, {(x, TRACK_Y) for x in range(9, 42)}, 'tram_track')
    for x in range(9, 42):
        m.tile('over', x, 22, 'trolley_wire')
    for x in (12, 24, 30, 41):
        S('trolley_pole', x, 25)   # poles on the stops' side of King St (base on row 26)
    # the ravine bridge is out (gap floor x 4..7); a snowbank closes the far end until the 401 exists
    for y in range(21, 25):
        for x in range(GAP[0], GAP[1] + 1):
            m.tile('ground', x, y, 'snow_' + 'abcd'[h32(x, y) % 4])
    if 'west' not in conns:
        for y in range(21, 25):
            m.tile('detail', 0, y, 'snowdrift')
            m.block(1, y)
    else:
        for y in (21, 22):   # King St narrows to the 401's two lanes (rows 23..24) at the city limit
            m.tile('detail', 0, y, 'snowdrift')
    S('sign_401', 2, 19)                         # route shield by the closed bridge
    m.tile('detail', 8, 20, 'sign_wood_snow')   # BRIDGE CLOSED
    m.tile('detail', 3, 20, 'snowdrift')
    m.tile('detail', 3, 25, 'snowdrift')
    m.tile('detail', 8, 25, 'snowdrift')
    for x in (0, 1, 2):
        m.block(x, 20)
        m.block(x, 25)
    # ---------------------------------------------------------------- south side of King St
    S('bus_shelter', 19, 25)                     # WEST LOOP stop (base y=26), beside the layover
    S('bus_shelter', 36, 25)                     # UNION stop (base y=26)
    S('streetlight_modern_snow', 22, 24 + 1)
    S('streetlight_modern_snow', 28, 25)
    # ---------------------------------------------------------------- the university quarter
    S('gym_dojo', 10, 27)                        # door (13,32)
    S('rowhouse_snow', 19, 27)                   # doors (20,35),(23,35),(26,35)
    S('lamp_snow', 17, 28)
    S('paper_lantern', 9, 30, tileset='exterior') if False else None
    blob(m, rect(9, 26, 9, 34) | rect(17, 26, 18, 44) | rect(9, 33, 18, 34) | rect(9, 36, 41, 37), 'snow_path')
    m.tile('detail', 15, 33, 'sign_wood_snow')  # NO AUTOGRAD BEYOND THIS POINT
    S('snowman_b', 11, 38)                       # the AI-winter snowman (sign 12,39)
    m.tile('detail', 12, 39, 'sign_wood_snow')
    S('maple_bare', 13, 39)
    S('pine_snow', 15, 40)
    # the ravine trail (south-west): frost grass, a hidden item at its end
    patch(m, rect(2, 33, 8, 43) - rect(2, 33, 3, 35), 'frost_grass', 'frost_grass_top')
    m.tile('detail', 2, 44, 'snowdrift')
    S('rock_big_snow', 9, 42)
    # ---------------------------------------------------------------- the park and the rink
    x0, y0, x1, y1 = RINK
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            k = 'rink_plain'
            if x == 35:
                k = 'rink_red_v'
            elif x in (32, 38):
                k = 'rink_blue_v'
            m.tile('ground', x, y, k)
    m.tile('ground', 35, 31, 'rink_dot')
    boards = rect(x0 - 1, y0 - 1, x1 + 1, y1 + 1) - rect(x0, y0, x1, y1) - {(RINK_GATE[0], y0 - 1), (RINK_GATE[1], y0 - 1)}
    conn(m, boards, 'rink_boards')
    for (x, y) in RINK_BLOCKS:
        m.tile('detail', x, y, 'ice_block')
    blob(m, rect(34, 26, 35, 26), 'snow_path')
    for (x, y) in ((28, 27), (28, 36), (42 - 1, 38)):
        pass
    S('lamp_snow', 28, 27)                       # rink lights (lit at night by toronto.ts)
    S('lamp_snow', 28, 34)
    S('bench_snow', 30, 38)
    S('bench_snow', 36, 38)
    # deep-snow park (encounters) south of the rink
    patch(m, rect(28, 39, 40, 43) - rect(33, 39, 35, 40))
    S('pine_snow', 21, 39)
    S('tree_snow', 24, 40)
    S('pine_snow', 26, 42)
    m.tile('detail', 20, 43, 'snowdrift')
    m.tile('detail', 41, 39, 'snowdrift')
    m.tile('detail', 22, 38, 'bush_snow')
    town_objects(m)
    return m


def town_objects(m):
    m.zone(0, 0, W, H, 'TORONTO', music='toronto')
    m.zone(2, 33, 7, 11, 'THE RAVINE', music='toronto', encounters='toronto_ravine')
    m.zone(28, 39, 13, 5, 'TRINITY PARK', music='toronto', encounters='toronto_park')
    m.zone(29, 27, 13, 10, 'THE RINK', music='toronto')
    # ---------------------------------------------------------------- arrivals and doors
    m.spawn('arrivals', 37, 11, facing='down')
    m.spawn('west_gate', 2, 23, facing='right')
    m.spawn('bridge_east', 9, 23, facing='left')
    m.spawn('stop_west', 18, 25, facing='up')
    m.spawn('stop_east', 40, 25, facing='up')
    m.door(37, 10, 'to_arrivals', 'entrance', 'arrivals_door')
    m.warp(38, 10, 'to_arrivals', 'entrance', facing='up')
    m.door(29, 10, 'to_union', 'entrance', 'union_door')
    m.warp(30, 10, 'to_union', 'entrance', facing='up')
    m.door(22, 10, 'to_tower', 'entrance', 'tower_door')
    m.warp(23, 10, 'to_tower', 'entrance', facing='up')
    m.door(16, 10, 'to_donut', 'entrance', 'donut_door')
    m.door(9, 10, 'to_institute', 'entrance', 'institute_door')
    m.door(11, 19, 'to_center', 'entrance', 'center_door')
    m.warp(12, 19, 'to_center', 'entrance', facing='up')
    m.door(18, 19, 'to_mart_1f', 'entrance', 'mart_door')
    m.door(24, 19, 'to_house_red', 'entrance', 'red_door')
    m.door(30, 19, 'to_house_buff', 'entrance', 'buff_door')
    m.door(35, 19, 'to_inn', 'entrance', 'inn_door')
    m.door(13, 32, 'gym5_lobby', 'entrance', 'dojo_door')
    m.door(20, 35, 'to_row_a', 'entrance', 'row_a_door')
    m.door(23, 35, 'to_row_b', 'entrance', 'row_b_door')
    m.door(26, 35, 'to_row_c', 'entrance', 'row_c_door')
    # ---------------------------------------------------------------- the ravine bridge (CHAIN RULE)
    m.obj('floor', GAP[0], 21, GAP[1] - GAP[0] + 1, 4, name='ravine_gap', kind='gap', draw=False)  # toronto.ts draws the ravine (FIX-S4A, L-4)
    for y in range(21, 25):
        m.obj('anchor', ANCHORS[0][0], y, name='anc_w%d' % y, id='anc_w%d' % y)
        m.obj('anchor', ANCHORS[0][1], y, name='anc_e%d' % y, id='anc_e%d' % y)
    # ---------------------------------------------------------------- signs
    m.sign(3, 9, script='to.needle', anySide=True)
    m.sign(8, 20, script='to.bridge_sign', anySide=True)
    m.sign(2, 20, script='to.route_sign', anySide=True)
    m.sign(27, 12, script='to.center_sign', anySide=True)
    for x in (38, 39, 40, 41):
        m.block(x, 19)
        m.sign(x, 19, script='to.transit_board', anySide=True)
    m.sign(20, 26, script='to.stop_west', anySide=True, name='stop_west')
    m.sign(37, 26, script='to.stop_east', anySide=True, name='stop_east')
    m.sign(15, 33, script='to.no_autograd', anySide=True)
    m.sign(12, 39, script='to.snowman', anySide=True)
    m.sign(33, 4, script='to.snowman_north', anySide=True)
    m.sign(5, 11, script='to.hydrant', anySide=True)
    m.sign(25, 12, script='to.mailbox', anySide=True)
    m.sign(33, 12, script='to.salt_box', anySide=True)
    for x in (39, 40):
        m.sign(x, 12, script='to.bench', anySide=True)
    for x in (30, 31, 36, 37):
        m.sign(x, 38, script='to.rink_bench', anySide=True)
    # ---------------------------------------------------------------- items (hidden ones beside drifts)
    m.item(2, 43, 'max_patch', 'item_to_ravine_end', hidden=True)
    m.item(21, 43, 'great_orb', 'item_to_park_drift', hidden=True)
    m.item(41, 40, 'big_patch', 'item_to_rink_drift', hidden=True)
    m.item(3, 24, 'cache_berry', 'item_to_bridge_west', hidden=True)
    m.item(4, 33, 'debug_berry', 'item_to_ravine_top')
    m.item(41, 12, 'retry_berry', 'item_to_bench', hidden=True)
    m.item(10, 44, 'great_orb', 'item_to_rock')
    # ---------------------------------------------------------------- townsfolk
    m.npc('to_commuter', 39, 25, 'commuter', script='to.commuter', facing='up', movement='look')
    m.npc('to_commuter2', 16, 25, 'commuter_f', script='to.commuter2', facing='up', movement='look')
    m.npc('to_kid', 23, 38, 'boy', script='to.kid', facing='left', movement='look')
    m.npc('to_elder', 14, 37, 'elder', script='to.elder', facing='up', movement='look')
    m.npc('to_jogger', 26, 11, 'jogger', script='to.jogger', facing='right', movement='wander', radius=2)
    m.npc('to_plough', 40, 21, 'engineer', script='to.plough', facing='left', movement='look')
    m.npc('to_scorewell', 33, 20, 'overfit_f', script='to.scorewell_flyer', facing='down', movement='look', showIfFlag='to_arrived')
    m.npc('to_coach', 33, 26, 'coach', script='to.coach', facing='down', hideIfFlag='to_night')
    m.npc('to_yilong', 35, 31, 'yilong', script='to.yilong', facing='left', showIfFlag='to_night', hideIfFlag='to_rival_done')
    m.npc('to_yilong_note', 34, 26, 'yilong', script='to.yilong_after', facing='down', showIfFlag='to_rival_talk', hideIfFlag='to_rival_gone')
    m.npc('to_skater_a', 29, 37, 'trainer_m', script='to.skater_a', facing='right', sight=3, trainer='to_skater_a',
          sightScript='to.skater_a', hideIfFlag='to_night')
    m.npc('to_skater_b', 41, 37, 'trainer_f', script='to.skater_b', facing='left', sight=4, trainer='to_skater_b',
          sightScript='to.skater_b', hideIfFlag='to_night')
    m.npc('to_student', 9, 29, 'scholar', script='to.student', facing='right', movement='look')
    m.npc('to_dojo_greeter', 13, 33, 'girl', script='to.dojo_night', facing='down', showIfFlag='to_night')
    m.npc('to_jensen', 21, 20, 'cameo_jensen', script='tm.jensen', facing='left', movement='look')
    m.npc('to_hinton_out', 10, 22, 'leader_hinton', script='to.hinton_bridge', facing='left',
          showIfFlag='to_chain_lesson', hideIfFlag='to_chain_done')
    # ---------------------------------------------------------------- triggers
    # the rink at night: Yilong under the lights (the rink gate is the way in)
    m.trigger(34, 26, 2, 1, 'to.rink_gate', ifFlag='to_night', unlessFlag='to_rival_done')
    # the coach's pucks (each stops a slide; collected once)
    # a trigger cell stops a slide (forced moves are skipped when a trigger fires): each puck stops you
    # only while the drill is on and that puck is still on the ice
    for k, (x, y) in enumerate(RINK_PUCKS):
        m.obj('trigger', x, y, name='puck%d' % k, script='to.puck', idx=k, ifFlag='to_drill', unlessFlag='to_puck_%d' % k)
    # across the ravine with CHAIN RULE: the lesson ends on the far side
    m.trigger(2, 21, 1, 4, 'to.crossed', ifFlag='badge_chain', unlessFlag='to_chain_done')


# ============================================================================ interiors
def mat(m, x, toMap, toSpawn, color='teal', width=1, spawn='entrance'):
    ts, first_ = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    y = m.h - 2
    names = ['mat_exit_' + color] if width == 1 else ['mat_exit_%s_l' % color, 'mat_exit_%s_r' % color]
    for i, nm in enumerate(names):
        m.tile('detail', x + i, y, nm)
        m.set('ground', x + i, m.h - 1, first_ + wl['rim_door_gap'])
        m.warp(x + i, y, toMap, toSpawn, facing='down', sfx='exit')
    if spawn:
        m.spawn(spawn, x, y, facing='up')


def to_arrivals():
    m = room('to_arrivals', 17, 11, 'terminal', 'terminal', 'toronto', 'PEARSON ARRIVALS', seed=401)
    S = m.stamp
    S('departure_board_sfo', 2, 0)
    S('window_blue', 9, 0)
    S('window_blue', 12, 0)
    S('ticket_kiosk', 1, 3)
    rug(m, 'carousel', 4, 4, 6, 3)
    cells = rect(4, 4, 9, 6) - rect(5, 5, 8, 5)
    S('gate_seats', 12, 4)
    S('gate_seats', 12, 6)
    S('plant', 15, 3)
    S('plant', 1, 8)
    mat(m, 7, 'toronto', 'arrivals_door', 'teal', width=2)
    m.npc('ar_mensch', 13, 5, 'cameo_arthur', script='ar.mensch', facing='left', movement='look')
    m.npc('ar_crew', 2, 7, 'commuter_f', script='ar.crew', facing='right', movement='look')
    m.npc('ar_traveller', 11, 8, 'man', script='ar.traveller', facing='up', movement='look')
    m.npc('ar_agent', 2, 5, 'guard', script='ar.agent', facing='right')
    signs(m, [(2, 1), (3, 1), (4, 1), (5, 1), (6, 1)], 'ar.board')
    signs(m, [(1, 4)], 'ar.kiosk')
    for (x, y) in cells:
        m.sign(x, y, script='ar.carousel', anySide=True)
    return m


def to_union():
    m = room('to_union', 17, 11, 'station', 'station', 'toronto', 'UNION HALL', seed=403)
    S = m.stamp
    S('departure_board', 5, 0) if 'departure_board' in m.ts('interior')[0].cat['stamps'] else None
    S('window_blue', 1, 0)
    S('window_blue', 13, 0)
    counter(m, 'checkin', 2, 6, 4)
    S('bench_row', 9, 6)
    S('bench_row', 12, 6)
    S('bench_row', 9, 8)
    S('stairs_down', 14, 2)
    m.warp(14, 3, 'to_path', 'union_stairs', facing='down', sfx='stairs')
    m.warp(15, 3, 'to_path', 'union_stairs', facing='down', sfx='stairs')
    m.spawn('from_path', 13, 3, facing='left')
    mat(m, 7, 'toronto', 'union_door', 'teal', width=2)
    m.props['onEnter'] = 'un.enter'
    m.npc('un_dora', 4, 3, 'clerk', script='un.dora', facing='down')
    m.npc('un_rider', 11, 5, 'commuter', script='un.rider', facing='left', movement='look')
    m.npc('un_kid', 13, 8, 'girl', script='un.kid', facing='up', movement='look')
    m.npc('un_tourist_found', 15, 6, 'trainer_f', script='un.tourist_found', facing='left',
          showIfFlag='path_tourist_led', hideIfFlag='path_tourist_paid')
    signs(m, [(5, 1), (6, 1), (7, 1), (8, 1), (9, 1)], 'un.board')
    return m


def to_tower():
    m = room('to_tower', 13, 10, 'campus', 'campus', 'toronto', 'BAY TOWER', seed=405)
    S = m.stamp
    S('elevator_closed', 2, 0)
    S('elevator_closed', 5, 0)
    counter(m, 'campus', 8, 10, 4)
    S('plant_fig', 1, 6)
    S('stairs_down', 10, 6)
    m.warp(10, 7, 'to_path', 'tower_stairs', facing='down', sfx='stairs')
    m.warp(11, 7, 'to_path', 'tower_stairs', facing='down', sfx='stairs')
    m.spawn('from_path', 9, 7, facing='left')
    mat(m, 5, 'toronto', 'tower_door', 'teal', width=2)
    m.npc('tw_guard', 9, 3, 'guard', script='tw.guard', facing='down')
    m.npc('tw_worker', 4, 5, 'techie', script='tw.worker', facing='up', movement='look')
    signs(m, [(2, 1), (3, 1), (5, 1), (6, 1)], 'tw.elevator')
    return m


def to_institute():
    m = room('to_institute', 15, 10, 'lab', 'lab', 'toronto', 'THE INSTITUTE', seed=407)
    S = m.stamp
    S('whiteboard', 2, 0)
    S('window_blue', 5, 0)
    S('lab_console', 9, 1)
    S('lab_shelf', 12, 1)
    S('lab_table', 3, 4)
    S('pedestal', 10, 5)
    S('statue_plaque', 7, 3)
    S('plant', 1, 7)
    S('plant', 13, 7)
    mat(m, 7, 'toronto', 'institute_door', 'teal')
    m.npc('in_researcher', 6, 6, 'scholar', script='in.researcher', facing='right', movement='look')
    m.npc('in_postdoc', 11, 3, 'ace_f', script='in.postdoc', facing='down', movement='look')
    m.npc('in_student', 2, 7, 'kid_scientist', script='in.student', facing='up', movement='look')
    m.sign(7, 3, script='in.plaque_1986', anySide=True)
    signs(m, [(2, 1), (3, 1)], 'in.whiteboard')
    signs(m, [(9, 2), (10, 2)], 'in.console')
    m.sign(10, 5, script='in.pedestal', anySide=True)
    signs(m, [(12, 2), (13, 2)], 'in.shelf')
    return m


def to_donut():
    m = room('to_donut', 13, 9, 'mart', 'mart', 'toronto', 'HONEY RING', seed=409)
    S = m.stamp
    counter(m, 'shop', 1, 5, 3, register_at=3)
    S('window_violet', 7, 0)
    S('espresso_machine', 1, 1) if 'espresso_machine' in m.ts('interior')[0].cat['stamps'] else None
    S('table', 8, 4)
    S('chair_s', 8, 3)
    S('chair_s', 9, 3)
    S('chair_n', 8, 6)
    S('chair_n', 9, 6)
    S('plant', 11, 2)
    mat(m, 6, 'toronto', 'donut_door', 'violet')
    m.npc('dn_barista', 3, 2, 'barista', script='dn.barista', facing='down')
    m.npc('dn_grad_a', 10, 4, 'scholar', script='dn.grad_a', facing='left')
    m.npc('dn_grad_b', 7, 5, 'ace_f', script='dn.grad_b', facing='right')
    m.npc('dn_grad_c', 10, 6, 'techie', script='dn.grad_c', facing='left', movement='look')
    signs(m, [(8, 4), (9, 5)], 'dn.table')
    return m


def to_center():
    m = room('to_center', 13, 10, 'center', 'center', 'center', 'MODEL CENTER', seed=411)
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
    mat(m, 6, 'toronto', 'center_door', 'teal')
    m.spawn('counter', 6, 5, facing='up')
    m.npc('toc_nurse', 6, 3, 'nurse', script='toc.nurse', facing='down')
    m.npc('toc_hockey', 3, 7, 'boy', script='toc.hockey', facing='right')
    m.npc('toc_traveller', 10, 7, 'woman', script='toc.traveller', facing='up', movement='look')
    signs(m, [(11, 7)], 'storage.open')
    signs(m, [(1, 6), (2, 6)], 'toc.bench')
    return m


def to_mart_1f():
    m = room('to_mart_1f', 15, 10, 'mart', 'mart', 'center', 'TOKEN MART 1F', seed=413)
    S = m.stamp
    counter(m, 'shop', 1, 3, 4, register_at=2)
    S('window_violet', 1, 0)
    S('wall_emblem_mart', 5, 0)
    S('mart_shelf', 4, 1)
    S('mart_shelf', 6, 1)
    S('mart_shelf_free', 6, 5)
    S('mart_shelf_free', 8, 5)
    S('crate_apples', 4, 7)
    S('stairs_up', 12, 0)
    m.warp(12, 1, 'to_mart_2f', 'stairs', facing='up', sfx='stairs')
    m.warp(13, 1, 'to_mart_2f', 'stairs', facing='up', sfx='stairs')
    m.spawn('from_2f', 12, 2, facing='down')
    S('stairs_down', 10, 2)
    m.warp(10, 3, 'to_path', 'mart_stairs', facing='down', sfx='stairs')
    m.warp(11, 3, 'to_path', 'mart_stairs', facing='down', sfx='stairs')
    m.spawn('from_path', 9, 3, facing='left')
    mat(m, 7, 'toronto', 'mart_door', 'violet')
    m.npc('tm_clerk', 2, 3, 'clerk', script='tm.clerk', facing='down')
    m.npc('tm_shopper', 7, 4, 'woman', script='tm.shopper', facing='up', movement='look')
    signs(m, [(4, 2), (5, 2), (6, 2), (7, 2)], 'tm.shelf')
    signs(m, [(6, 6), (7, 6), (8, 6), (9, 6)], 'tm.aisle')
    signs(m, [(4, 7)], 'tm.apples')
    return m


def to_mart_2f():
    m = room('to_mart_2f', 15, 10, 'mart', 'mart', 'center', 'TOKEN MART 2F', seed=415)
    S = m.stamp
    counter(m, 'shop', 1, 3, 4, register_at=2)
    S('window_violet', 5, 0)
    S('mart_shelf', 8, 1)
    S('mart_shelf', 10, 1)
    S('mart_shelf_free', 5, 6)
    S('mart_shelf_free', 9, 6)
    S('plant', 1, 7)
    S('stairs_down', 12, 2)
    m.warp(12, 3, 'to_mart_1f', 'from_2f', facing='down', sfx='stairs')
    m.warp(13, 3, 'to_mart_1f', 'from_2f', facing='down', sfx='stairs')
    m.spawn('stairs', 11, 3, facing='left')
    m.npc('tm2_clerk', 2, 3, 'clerk', script='tm2.clerk', facing='down')
    m.npc('tm2_collector', 8, 4, 'elder', script='tm2.collector', facing='left', movement='look')
    signs(m, [(8, 2), (9, 2), (10, 2), (11, 2)], 'tm2.shelf')
    signs(m, [(5, 7), (6, 7), (9, 7), (10, 7)], 'tm2.aisle')
    return m


def house(id, name, theme, floor, seed, door_spawn, npcs, extra=None):
    m = room(id, 11, 9, theme, floor, 'toronto', name, seed=seed)
    S = m.stamp
    S('wood_stove', 1, 1)
    S('window', 3, 0)
    S('toque_hooks', 7, 1)
    S('hockey_sticks', 9, 1)
    m.tile('detail', 6, 7, 'boots_mat')
    rug(m, 'rug_red', 3, 4, 4, 2)
    if extra:
        extra(m)
    mat(m, 5, 'toronto', door_spawn, 'red')
    for (nid, x, y, sprite, script, facing, mv) in npcs:
        m.npc(nid, x, y, sprite, script=script, facing=facing, movement=mv)
    signs(m, [(1, 2)], 'house.stove')
    signs(m, [(9, 2)], 'house.sticks')
    signs(m, [(6, 7)], 'house.boots')
    return m


def to_inn():
    m = room('to_inn', 15, 10, 'home', 'wood_b', 'toronto', 'CAPSULE INN', seed=417)
    S = m.stamp
    counter(m, 'shop', 1, 3, 3)
    for x in (6, 9, 12):
        S('bed_wide', x - 1, 1) if x < 13 else None
    S('table', 6, 5)
    S('chair_s', 6, 4)
    S('chair_n', 7, 7)
    S('whiteboard', 10, 0) if False else None
    S('plant', 13, 6)
    mat(m, 7, 'toronto', 'inn_door', 'red')
    m.npc('inn_clerk', 2, 2, 'clerk', script='inn.clerk', facing='down')
    m.npc('inn_tess', 8, 5, 'tess', script='inn.tess', facing='left', showIfFlag='to_tess_inn')
    m.npc('inn_lux', 5, 6, 'overfit_m', script='inn.crisis_a', facing='right')
    m.npc('inn_nell', 9, 7, 'overfit_f', script='inn.crisis_b', facing='up', movement='look')
    signs(m, [(6, 5), (7, 5), (6, 6), (7, 6)], 'inn.table')
    for (x, y) in ((5, 2), (6, 2), (8, 2), (9, 2), (11, 2), (12, 2)):
        m.sign(x, y, script='inn.capsule', anySide=True)
    return m


def to_path():
    """The PATH: 30x18, three stairs (department store west, Bay Tower north, Union Hall east). A
    loop of corridors with shops; a dead end where the tourist circles; two trainers."""
    m = room('to_path', 32, 18, 'terminal', 'terminal', 'toronto', 'THE PATH', seed=419)
    S = m.stamp
    # walls inside: fill solid blocks (shop fronts and dead ends) with the props blocker + decor
    solid = set()
    solid |= rect(5, 2, 9, 6)        # block NW
    solid |= rect(13, 2, 18, 4)      # food court back wall
    solid |= rect(22, 2, 26, 6)      # block NE
    solid |= rect(5, 10, 12, 13)     # block SW
    solid |= rect(16, 9, 20, 13)     # centre block
    solid |= rect(24, 10, 28, 13)    # block SE
    for (x, y) in solid:
        m.block(x, y)
    # the blocks drawn as pillars of shop-fronts: dark ceiling on top, a wall face on the bottom two rows
    ts, fst = m.ts('interior')
    wl = ts.cat['walls']['terminal']
    for (x0, y0, x1, y1) in ((5, 2, 9, 6), (13, 2, 18, 4), (22, 2, 26, 6), (5, 10, 12, 13), (16, 9, 20, 13), (24, 10, 28, 13)):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if y <= y1 - 2:
                    key = 'void'
                elif y == y1 - 1:
                    key = 'u_left' if x == x0 else 'u_right' if x == x1 else 'u'
                else:
                    key = 'l_left' if x == x0 else 'l_right' if x == x1 else 'l'
                m.set('ground', x, y, fst + wl[key])
    for (x, y) in ((6, 5), (23, 5), (6, 12), (25, 12), (17, 12)):
        m.stamp('window_blue', x, y)       # lit shop windows on the faces
    m.stamp('tv_terminal', 10, 12)
    m.stamp('poster_frame', 19, 12)
    m.stamp('poster_frame', 27, 12)
    for (x, y) in ((9, 7), (22, 7), (13, 14), (29, 14), (4, 14)):
        S('plant', x, y)
    S('bench_row', 13, 7)
    S('bench_row', 22, 8)
    S('ticket_kiosk', 27, 2)
    S('stairs_up', 2, 0)       # department store (west)
    S('stairs_up', 19, 0)      # Bay Tower (north)
    S('stairs_up', 29, 0)      # Union Hall (east)
    for (sx, to_map, spawn) in ((2, 'to_mart_1f', 'from_path'), (19, 'to_tower', 'from_path'), (29, 'to_union', 'from_path')):
        m.warp(sx, 1, to_map, spawn, facing='up', sfx='stairs')
        m.warp(sx + 1, 1, to_map, spawn, facing='up', sfx='stairs')
    m.spawn('mart_stairs', 2, 2, facing='down')
    m.spawn('tower_stairs', 19, 2, facing='down')
    m.spawn('union_stairs', 29, 2, facing='down')
    # shops along the food court
    counter(m, 'shop', 13, 15, 6)
    m.npc('ph_food', 14, 5, 'barista', script='ph.food', facing='down')
    counter(m, 'shop', 22, 23, 15) if False else None
    m.npc('ph_pharmacy', 2, 12, 'nurse', script='ph.pharmacy', facing='right')
    m.npc('ph_tourist', 14, 15, 'trainer_f', script='ph.tourist', facing='up', movement='look', hideIfFlag='path_tourist_led')
    m.npc('ph_busker', 22, 15, 'busker', script='ph.busker', facing='up', movement='look')
    m.npc('ph_commuter_a', 10, 8, 'commuter', script='ph.commuter_a', facing='left', sight=4, trainer='path_commuter',
          sightScript='ph.commuter_a')
    m.npc('ph_commuter_b', 27, 9, 'techie_f', script='ph.commuter_b', facing='down', sight=3, trainer='path_coder',
          sightScript='ph.commuter_b')
    m.item(30, 15, 'big_patch', 'item_path_east_end')
    m.item(1, 16, 'great_orb', 'item_path_corner', hidden=True)
    m.item(21, 16, 'red_team_report', 'item_path_south')
    # wayfinding signs (one per junction, coloured arrows drawn by pa.sign)
    for (x, y, k) in ((4, 7, 'w'), (12, 8, 'c'), (21, 7, 'n'), (28, 7, 'e'), (15, 14, 's')):
        m.obj('sign', x, y, name='path_sign_%s' % k, script='ph.sign', anySide=True, which=k)
        m.block(x, y)
    m.props['onEnterEarly'] = 'ph.early'
    m.props['music'] = 'toronto'
    return m


# ============================================================================ the dojo
def dojo(id, w, h, name, seed, floor='tatami'):
    m = room(id, w, h, 'dojo', floor, 'gym_dojo', name, seed=seed)
    return m


def shoji(m, x, to_map, to_spawn, gate=None, latch=None):
    """A sliding paper door in the back wall at (x, 0): warps on row 1, an optional gate on them."""
    m.stamp('shoji_door', x, 0)
    for i in (0, 1):
        m.warp(x + i, 2, to_map, to_spawn, facing='up', sfx='door')
    if gate:
        m.obj('door', x, 2, 2, 1, name=gate, id=gate, when='flag:' + latch, latch=latch)
    m.spawn('back', x, 3, facing='down')


def plates(m, cells, script, **props):
    for k, (x, y) in enumerate(cells):
        m.block(x, y)
        m.obj('sign', x, y, name='%s_%d' % (script.split('.')[-1], k), script=script, anySide=True, idx=k, **props)


def gym5_lobby():
    m = dojo('gym5_lobby', 15, 11, 'BACKPROP DOJO', 501, floor='dojo_boards')
    S = m.stamp
    for x in range(4, 11):
        for y in range(4, 8):
            m.tile('ground', x, y, 'floor_tatami' if (x + y) % 2 else 'floor_tatami_alt')
    S('scroll_equation_1', 2, 0)
    S('scroll_equation_2', 3, 0)
    S('dojo_sign', 5, 1)
    S('scroll_equation_3', 11, 0)
    S('scroll_equation_1', 12, 0)
    S('hanging_lantern', 1, 0)
    S('hanging_lantern', 13, 0)
    S('abacus_rack', 1, 2) if False else None
    S('training_dummy', 2, 6)
    S('training_dummy', 12, 6)
    S('paper_lantern', 1, 3)
    S('paper_lantern', 13, 3)
    S('statue_plaque', 4, 8)
    S('statue_plaque', 10, 8)
    shoji(m, 7, 'gym5_k1', 'entrance')
    mat(m, 7, 'toronto', 'dojo_door', 'red')
    m.spawn('leader_return', 7, 5, facing='down')
    m.npc('g5_cmp', 9, 4, 'sensei_cmp', script='gym5.cmp_lobby', facing='left')
    m.sign(4, 8, script='gym5.plaque_1986', anySide=True)
    m.sign(10, 8, script='gym5.plaque_badges', anySide=True)
    signs(m, [(5, 1), (6, 1)], 'gym5.motto')
    for (x, y) in ((2, 1), (3, 1), (11, 1), (12, 1)):
        m.sign(x, y, script='gym5.scroll_lobby')
    for (x, y) in ((2, 7), (12, 7)):
        m.sign(x, y, script='gym5.dummy', anySide=True)
    return m


def gym5_k1():
    """KATA 1 (21x10). Practice plates x = 2,4,6,8 (y 4) with bars at y 2..3; exam plates x = 12,14,16,18.
    Sensei Cmp at (10,4). The answer lectern (exam) at (19,6). The shoji to KATA 2 at x 17..18 (gated)."""
    m = dojo('gym5_k1', 21, 10, 'DOJO: KATA 1', 503)
    m.props['onEnterEarly'] = 'gym5.early_k1'
    m.props['onEnter'] = 'gym5.enter_k1'
    m.props['hideEval'] = True   # FIX-S4A: the EVAL badge clipped the puzzle's top chips
    S = m.stamp
    S('hanging_lantern', 1, 0)
    S('hanging_lantern', 19, 0)
    S('scroll_equation_2', 10, 0)
    shoji(m, 18, 'gym5_k2', 'entrance', gate='k1_gate', latch='gym5_k1')
    for x in (2, 4, 6, 8, 11, 13, 15, 17):
        m.block(x, 2)
        m.block(x, 3)
    plates(m, [(2, 4), (4, 4), (6, 4), (8, 4)], 'gym5.k1_plate', row='practice')
    plates(m, [(11, 4), (13, 4), (15, 4), (17, 4)], 'gym5.k1_plate', row='exam')
    S('statue_plaque', 19, 6)
    m.sign(19, 6, script='gym5.k1_lectern', anySide=True)
    m.sign(10, 1, script='gym5.k1_scroll')
    m.obj('trigger', 2, 7, name='k1_reset', script='gym5.reset', room='k1')
    mat(m, 10, 'gym5_lobby', 'back', 'red')
    m.npc('g5_cmp1', 10, 4, 'sensei_cmp', script='gym5.cmp', facing='down')
    m.npc('g5_ilse', 6, 7, 'ninja_student', script='gym5.ilse', facing='right', sight=3, trainer='gym5_a', sightScript='gym5.ilse')
    return m


def gym5_k2():
    """KATA 2 (21x12). Practice COPY: w plate (3,5), junction (3,3), consumers (6,2),(6,3),(6,4) with
    their gradients. Practice SUM: a,b,c plates (2,9),(4,9),(6,9), '+' at (4,7), s at (6,7).
    Exam: x (15,9), y (13,9), z (17,9); s1 = x + y '+' (14,6), s2 = x + z '+' (16,6), t = x (15,6); givens above.
    Sensei Cmp at (9,6); lectern (19,8); shoji x 18..19."""
    m = dojo('gym5_k2', 21, 12, 'DOJO: KATA 2', 505)
    m.props['onEnterEarly'] = 'gym5.early_k2'
    m.props['onEnter'] = 'gym5.enter_k2'
    m.props['hideEval'] = True   # FIX-S4A: the EVAL badge clipped the puzzle's top chips
    S = m.stamp
    S('hanging_lantern', 1, 0)
    S('scroll_equation_3', 9, 0)
    shoji(m, 18, 'gym5_k3', 'entrance', gate='k2_gate', latch='gym5_k2')
    for c in ((3, 3), (6, 2), (6, 3), (6, 4), (7, 2), (7, 3), (7, 4), (4, 7), (6, 7), (7, 7)):
        m.block(*c)
    for c in rect(13, 3, 17, 7):   # the exam graph: y and z either side of x (no crossing wires)
        m.block(*c)
    plates(m, [(3, 5)], 'gym5.k2_plate', part='copy')
    plates(m, [(2, 9), (4, 9), (6, 9)], 'gym5.k2_plate', part='sum')
    plates(m, [(15, 9), (13, 9), (17, 9)], 'gym5.k2_plate', part='exam')   # x, y, z
    S('statue_plaque', 19, 8)
    m.sign(19, 8, script='gym5.k2_lectern', anySide=True)
    m.sign(9, 1, script='gym5.k2_scroll')
    m.obj('trigger', 10, 10, name='k2_reset', script='gym5.reset', room='k2')
    mat(m, 9, 'gym5_k1', 'back', 'red')
    m.npc('g5_cmp2', 9, 6, 'sensei_cmp', script='gym5.cmp', facing='down')
    m.npc('g5_ravi', 11, 3, 'ace_m', script='gym5.ravi', facing='down', sight=3, trainer='gym5_b', sightScript='gym5.ravi')
    return m


def gym5_k3():
    """KATA 3 (21x11). Boards (W 2x3, x 3x1, g 2x1) drawn on y 2..3, x 2..10. Scroll rack: six
    pedestals y 6, x 2..7 (g gT x xT W WT), each scroll's shape drawn above it on y 5. The multiplying
    table: LEFT (10,6), RESULT (11,6), RIGHT (12,6). FIX-S4A: the dW grid is a times table filled by hand:
    the x row on (14..16, 3), the g column on (13, 5..6), six cells (14..16, 5..6), the top row read from
    y 4 and the bottom row from y 7. The dx column x 18, y 4..6. Shoji x 18..19 (gated)."""
    m = dojo('gym5_k3', 21, 11, 'DOJO: KATA 3', 507)
    m.props['onEnterEarly'] = 'gym5.early_k3'
    m.props['onEnter'] = 'gym5.enter_k3'
    m.props['hideEval'] = True   # FIX-S4A: the EVAL badge sat on the puzzle's top-right chips
    S = m.stamp
    S('hanging_lantern', 1, 0)
    S('scroll_equation_1', 13, 0)
    m.stamp('shoji_door', 18, 0)
    for i in (0, 1):
        m.warp(18 + i, 2, 'gym5_k3x', 'entrance', facing='up', sfx='door')
    m.obj('door', 18, 2, 2, 1, name='k3_gate', id='k3_gate', when='flag:gym5_k3a', latch='gym5_k3a')
    m.spawn('back', 19, 3, facing='down')
    for x in range(2, 11):
        m.block(x, 2)
        m.block(x, 3)
    for x in range(14, 17):
        m.block(x, 3)        # the x row
    for y in (5, 6):
        m.block(13, y)       # the g column
    for y in (4, 5):
        m.block(18, y)
    plates(m, [(x, 6) for x in range(2, 8)], 'gym5.k3_rack')
    plates(m, [(10, 6), (11, 6), (12, 6)], 'gym5.k3_table')
    plates(m, [(x, y) for y in (5, 6) for x in range(14, 17)], 'gym5.k3_grid')
    plates(m, [(18, 6)], 'gym5.k3_col')
    m.sign(13, 1, script='gym5.k3_scroll')
    mat(m, 9, 'gym5_k2', 'back', 'red')
    m.npc('g5_cmp3', 13, 8, 'sensei_cmp', script='gym5.cmp', facing='up')
    m.npc('g5_mei', 4, 8, 'ace_f', script='gym5.mei', facing='right', sight=4, trainer='gym5_c', sightScript='gym5.mei')
    return m


def gym5_k3x():
    """KATA 3 exam (17x11). FIX-S4A: no hand arithmetic. Boards (W, x, g of a fresh layer) on y 2..3, x 2..9.
    Scroll rack (1..6, 6), the table (8,6) (9,6) (10,6), the dW frame (12,6) and the dx frame (14,6), each
    product drawn above its frame (blocked y 4..5). Lectern (15,8). Shoji x 14..15. Red pad (1,8)."""
    m = dojo('gym5_k3x', 17, 11, 'DOJO: KATA 3 EXAM', 509)
    m.props['onEnterEarly'] = 'gym5.early_k3x'
    m.props['onEnter'] = 'gym5.enter_k3x'
    m.props['hideEval'] = True
    S = m.stamp
    S('hanging_lantern', 1, 0)
    S('hanging_lantern', 15, 0)
    shoji(m, 14, 'gym5_k4', 'entrance', gate='k3x_gate', latch='gym5_k3')
    for x in range(2, 11):
        m.block(x, 2)
        m.block(x, 3)
    for x in (11, 12, 13, 14):
        m.block(x, 4)
        m.block(x, 5)
    plates(m, [(x, 6) for x in range(1, 7)], 'gym5.k3x_rack')
    plates(m, [(8, 6), (9, 6), (10, 6)], 'gym5.k3x_table')
    plates(m, [(12, 6)], 'gym5.k3x_frame', part='dW')
    plates(m, [(14, 6)], 'gym5.k3x_frame', part='dx')
    S('statue_plaque', 15, 8)
    m.sign(15, 8, script='gym5.k3x_lectern', anySide=True)
    m.obj('trigger', 1, 8, name='k3x_reset', script='gym5.k3x_reset')
    mat(m, 8, 'gym5_k3', 'back', 'red')
    return m


# the gauntlet hall (44x10): plate x positions, west (input) to east (loss); keep in sync with gym5.ts
K4_PLATES = {'dCA1': 3, 'dCA2': 5, 'dCB1': 7, 'dCB2': 9, 'dW1a': 13, 'dW1b': 15, 'de1': 17, 'de2': 19,
             'da': 23, 'dh': 28, 'dz1': 33, 'dz2': 35, 'dz3': 37}


def gym5_k4():
    """THE GAUNTLET (44x10). The player enters at the LOSS end (east, x 41) and walks west: SOFTMAX
    (dz1..3 x 33,35,37) | LINEAR 2 (dh x 28) | TANH (da x 23) | LINEAR 1 (dW1 x 13,15; de x 17,19) |
    EMBEDDING (dC[A] x 3,5; dC[B] x 7,9). Plates y 4 (read from y 5), boards/bars y 2..3. The cmp lectern
    at the west end (1,6). Shoji to the leader at x 1..2 (gated by gym5_k4)."""
    m = dojo('gym5_k4', 44, 10, 'DOJO: THE GAUNTLET', 511)
    m.props['onEnterEarly'] = 'gym5.early_k4'
    m.props['onEnter'] = 'gym5.enter_k4'
    m.props['hideEval'] = True   # FIX-S4A: the EVAL badge sat over the stopwatch side of the hall
    S = m.stamp
    for x in (11, 21, 26, 31, 39):
        S('paper_lantern', x, 6)
    for x in (4, 12, 22, 27, 34):
        S('scroll_equation_%d' % (1 + x % 3), x, 0)
    shoji(m, 1, 'gym5_top', 'entrance', gate='k4_gate', latch='gym5_k4')
    for x in range(3, 41):
        m.block(x, 2)
        m.block(x, 3)
    order = sorted(K4_PLATES.items(), key=lambda kv: kv[1])
    for k, (name, x) in enumerate(order):
        m.block(x, 4)
        m.obj('sign', x, 4, name='k4_%s' % name, script='gym5.k4_plate', anySide=True, plate=name)
    for x in (4, 12, 22, 27, 34):
        m.sign(x, 1, script='gym5.k4_scroll', name='k4_scroll_%d' % x, col=x) if False else None
    S('statue_plaque', 1, 6)
    m.sign(1, 6, script='gym5.k4_lectern', anySide=True)
    # the back way (east end) to the KATA 3 exam room
    ts, fst = m.ts('interior')
    wl = ts.cat['walls']['dojo']
    m.tile('detail', 42, 8, 'mat_exit_red')
    m.set('ground', 42, 9, fst + wl['rim_door_gap'])
    m.warp(42, 8, 'gym5_k3x', 'back', facing='down', sfx='exit')
    m.spawn('entrance', 41, 7, facing='left')
    m.obj('trigger', 41, 5, 1, 3, name='k4_start', script='gym5.k4_start')
    return m


def gym5_top():
    m = dojo('gym5_top', 15, 12, 'DOJO: HINTON', 513)
    m.props['onEnterEarly'] = 'gym5.early_top'
    S = m.stamp
    S('dojo_dais', 5, 1)
    S('scroll_equation_1', 2, 0)
    S('scroll_equation_2', 3, 0)
    S('scroll_equation_3', 11, 0)
    S('scroll_equation_1', 12, 0)
    S('hanging_lantern', 1, 0)
    S('hanging_lantern', 13, 0)
    S('paper_lantern', 2, 5)
    S('paper_lantern', 12, 5)
    S('training_dummy', 2, 8)
    S('training_dummy', 12, 8)
    S('statue_plaque', 10, 6)
    mat(m, 7, 'gym5_lobby', 'leader_return', 'red')
    m.spawn('challenger', 7, 6, facing='up')
    m.npc('g5_hinton', 7, 3, 'leader_hinton', script='gym5.hinton', facing='down')
    m.sign(10, 6, script='gym5.printout', anySide=True)
    m.trigger(6, 8, 3, 1, 'gym5.leader_intro', unlessFlag='gym5_leader_intro')
    for (x, y) in ((2, 1), (3, 1), (11, 1), (12, 1)):
        m.sign(x, y, script='gym5.scroll_top')
    return m


# ============================================================================ checks
def rink_solvable():
    """BFS over the rink drill (slides stop at blocks, boards and uncollected pucks): every puck can be
    reached, in order of any subset, and the gate reached again. Returns the minimal number of slides."""
    x0, y0, x1, y1 = RINK
    blocks = set(RINK_BLOCKS)

    def solid(x, y):
        if (x, y) in blocks:
            return True
        if y == y0 - 1 and x in RINK_GATE:
            return False
        return not (x0 <= x <= x1 and y0 <= y <= y1)

    def slide(x, y, dx, dy, got):
        while True:
            nx, ny = x + dx, y + dy
            if solid(nx, ny):
                return x, y, got
            x, y = nx, ny
            if y == y0 - 1:
                return x, y, got   # off the ice through the gate
            for k, p in enumerate(RINK_PUCKS):
                if (x, y) == p and not (got >> k) & 1:
                    return x, y, got | (1 << k)
    start = (RINK_GATE[0], y0 - 1, 0)
    full = (1 << len(RINK_PUCKS)) - 1
    q = deque([(start, 0)])
    seen = {start}
    while q:
        (x, y, got), d = q.popleft()
        if got == full and y == y0 - 1:
            return d
        for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            if y == y0 - 1 and dy != 1:
                continue
            n = slide(x, y, dx, dy, got)
            if (n[0], n[1]) == (x, y):
                continue
            if n not in seen:
                seen.add(n)
                q.append((n, d + 1))
    return None


def build_all():
    moves = rink_solvable()
    assert moves is not None and moves >= 6, 'rink drill: %r slides' % moves
    red = house('to_house_red', 'HOUSE', 'home', 'wood_a', 421, 'red_door', [
        ('hr_dad', 3, 4, 'man', 'hr.dad', 'right', 'look'), ('hr_mitts', 7, 5, 'boy', 'hr.mitts', 'left', 'look')])
    buff = house('to_house_buff', 'HOUSE', 'neighbor', 'wood_b', 423, 'buff_door', [
        ('hb_lin', 4, 5, 'elder', 'hb.lin', 'right', 'static')],
        extra=lambda m: (m.stamp('bookshelf', 4, 1), signs(m, [(4, 2), (5, 2)], 'hb.shelf')))
    row_a = house('to_row_a', 'ROWHOUSE', 'home', 'wood_b', 425, 'row_a_door', [
        ('ra_tutor', 4, 4, 'ninja_student', 'ra.tutor', 'down', 'static'), ('ra_cat', 8, 6, 'girl', 'ra.kid', 'left', 'look')])
    row_b = house('to_row_b', 'ROWHOUSE', 'neighbor', 'wood_a', 427, 'row_b_door', [
        ('rb_grad_a', 3, 5, 'scholar', 'rb.grad_a', 'right', 'static'), ('rb_grad_b', 8, 4, 'techie', 'rb.grad_b', 'left', 'look')],
        extra=lambda m: (m.stamp('desk_pc', 4, 1), signs(m, [(4, 2), (5, 2)], 'rb.desk')))
    row_c = house('to_row_c', 'ROWHOUSE', 'home', 'wood_a', 429, 'row_c_door', [
        ('rc_okafor', 3, 4, 'elder', 'rc.okafor', 'right', 'static'), ('rc_okafor_b', 8, 5, 'woman', 'rc.okafor_b', 'left', 'look')],
        extra=lambda m: (m.stamp('bookshelf', 4, 1), signs(m, [(4, 2), (5, 2)], 'rc.shelf')))
    return [town(), to_arrivals(), to_union(), to_tower(), to_institute(), to_donut(), to_center(), to_mart_1f(),
            to_mart_2f(), red, buff, to_inn(), row_a, row_b, row_c, to_path(),
            gym5_lobby(), gym5_k1(), gym5_k2(), gym5_k3(), gym5_k3x(), gym5_k4(), gym5_top()]


if __name__ == '__main__':
    print('rink drill minimal slides:', rink_solvable())
