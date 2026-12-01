"""The ferry, the lake crossing, Redmond and Gym 8 (Stage 5b, CONTENT-S5B).

    ferry_car       M/V LESCHI II, car deck (the ramp; trucks, bikes, a kid in a car)
    ferry_main      passenger deck: the galley (chowder heals), seats, the purser
    ferry_cabins    the cabin corridor            ferry_cabin_a/b/c   three cabins
    ferry_top       the top deck, outdoors in the rain (rival battle 4)
    ferry_bridge    the wheelhouse (the captain)
    lake_crossing   the east landing (ferry slip, terminal), the floating bridge across the bay (gusts: lanes of
                    moving floor), the rest pontoon (one-way gangways down and up), the rough south bay (NORMALIZE
                    raft: islands, a houseboat, the sailor's cove, the slough current back east), the heron rookery on
                    the north shore, the reeds and the slough trail east into Redmond
    east_terminal   the east landing's waiting room (first aid: a heal point; tickets back to Seattle)
    redmond         the town: Press Row, the loading docks, the bakery, the LLMMON Centre and Token Mart, the campus
                    visitor centre, the bike trail; Bear Creek on the east road (MERGE the boulders into a bridge)
    rd_center rd_mart rd_bakery rd_press rd_signs rd_dock rd_visitor rd_house rd_house2
    gym8_lobby      THE TOKEN WORKS: the guide (a free lesson: a short move), the typewriter (your name as bytes)
    gym8_r1         1: THE TALLY (fuse the top pair until the line fits the chase)
    gym8_r2         2: THREE PLATES (a merge budget; a wasted plate can't be undone, only reset)
    gym8_r3         3: BYTES (another script bursts into bytes; the emoji at the door)
    gym8_top        Leader Sennrich

Seams: Seattle's pier-end trigger (S5A, `sea.ferry_gate`) calls `s5b.ferry`, which warps onto `ferry_car`. The ferry's
ramp drops the player at `lake_crossing`/`ferry_slip` (or back at `seattle`/`seattle_ferry_pier`). The slough trail
leaves lake_crossing's east edge (rows 15..16) by a warp to `redmond`/`west_gate`. Redmond's east road (rows 20..21)
crosses Bear Creek (MERGE) to a warp to `cascade_pass`/`redmond_gate` (S5C; the pass's west exit returns to
`redmond`/`pass_gate`). Press-room geometry is mirrored in src/game/content/gym8.ts (G8) and tokenMath.ts.
"""
import os

from mapdsl import MapDef, MAP_DIR, Tileset, h32
from interiors import counter, signs, rug

R = 'exterior_rain'
NB = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def blob(m, cells, name, ts=R, layer='ground', edge_is=True, material=None):
    at = Tileset.get(ts).cat['autotiles'][name]
    first = m.ts(ts)[1]
    mat_ = material or cells
    for (x, y) in cells:
        nb = {}
        for k, (dx, dy) in zip(KEYS, NB):
            xx, yy = x + dx, y + dy
            nb[k] = ((xx, yy) in mat_) if (0 <= xx < m.w and 0 <= yy < m.h) else edge_is
        for d, (a, b) in {'ne': ('n', 'e'), 'se': ('s', 'e'), 'sw': ('s', 'w'), 'nw': ('n', 'w')}.items():
            if not (nb[a] and nb[b]):
                nb[d] = False
        key = ''.join('1' if nb[k] else '0' for k in KEYS)
        m.set(layer, x, y, first + at['blob'][key])


def conn(m, cells, name, ts=R, layer='detail'):
    at = Tileset.get(ts).cat['autotiles'][name]
    first = m.ts(ts)[1]
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in zip('nesw', ((0, -1), (1, 0), (0, 1), (-1, 0))) if (x + dx, y + dy) in cells)
        m.set(layer, x, y, first + at['byConnection'][c])


def forest_rain(m, cells):
    """The fir forest lattice (2x3 trees); leftover cells become fern bushes."""
    F = Tileset.get(R).cat['autotiles']['forest_rain']
    first = m.ts(R)[1]
    cells = set(cells)

    def inside(x, y):
        return (x, y) in cells or not (0 <= x < m.w and 0 <= y < m.h)
    anchors = set()
    for ax in range(-2, m.w + 2, 2):
        for ay in range(-3, m.h + 2, 2):
            if all(inside(ax + i, ay + j) for i in (0, 1) for j in (0, 1, 2)):
                anchors.add((ax, ay))
    covered = set()
    for (ax, ay) in anchors:
        for i in (0, 1):
            for j in (0, 1, 2):
                covered.add((ax + i, ay + j))
    for (ax, ay) in sorted(anchors, key=lambda a: a[1]):
        for dy, kind in ((0, 'top'), (1, 'mid'), (2, 'bottom')):
            y = ay + dy
            if kind == 'top' and (ax, ay - 2) in anchors:
                kind = 'join'
            if kind == 'bottom' and (ax, ay + 2) in anchors:
                continue
            lk = 'l_in' if (ax - 2, ay) in anchors else 'l_out'
            rk = 'r_in' if (ax + 2, ay) in anchors else 'r_out'
            m.set('detail', ax, y, first + F[kind + '_' + lk])
            m.set('detail', ax + 1, y, first + F[kind + '_' + rk])
    for (x, y) in sorted(c for c in cells if c not in covered and 0 <= c[0] < m.w and 0 <= c[1] < m.h):
        m.tile('detail', x, y, 'fern_bush', tileset=R)


def ground(m, cells, kind='pave'):
    for (x, y) in cells:
        hv = h32(x, y, 3) % 100
        if kind == 'pave':
            n = 'wet_pave_' + ('a' if hv < 40 else 'b' if hv < 60 else 'c' if hv < 80 else 'd')
            if hv in (97, 98):
                n = 'puddle_small'
        else:
            n = 'moss_' + ('a' if hv < 40 else 'b' if hv < 60 else 'c' if hv < 80 else 'd')
        m.tile('ground', x, y, n, tileset=R)


def ferns(m, cells):
    for (x, y) in cells:
        m.tile('ground', x, y, 'fern' if (x, y - 1) in cells else 'fern_top', tileset=R)


def door_cells(m, name, ts):
    t = Tileset.get(ts)
    st = t.cat['stamps'][name]
    out = []
    for grid in st['layers'].values():
        for j, row in enumerate(grid):
            for i, tid in enumerate(row):
                if tid is not None and tid >= 0 and t.props.get(tid, {}).get('door'):
                    out.append((i, j))
    return sorted(set(out))


# ============================================================================ interior helpers
def room(id, w, h, theme, floor, music, name, seed=1, extra=(), floor_ts=None):
    """interiors.room with extra tilesets (the ferry decks use exterior_rain's deck plates as floor)."""
    m = MapDef(id, w, h, tilesets=['interior'] + list(extra), props={'music': music, 'indoor': True, 'name': name})
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][theme]
    tiles = ts.cat['tiles']

    def g(x, y, tid):
        m.set('ground', x, y, first + tid)
    for x in range(w):
        g(x, 0, wl['u'])
        g(x, 1, wl['l'])
        g(x, h - 1, wl['rim_b'])
    g(1, 0, wl['u_left'])
    g(1, 1, wl['l_left'])
    g(w - 2, 0, wl['u_right'])
    g(w - 2, 1, wl['l_right'])
    for y in range(h):
        g(0, y, wl['rim_l'])
        g(w - 1, y, wl['rim_r'])
    g(0, 0, wl['rim_tl'])
    g(w - 1, 0, wl['rim_tr'])
    g(0, h - 1, wl['rim_bl'])
    g(w - 1, h - 1, wl['rim_br'])
    for y in range(2, h - 1):
        for x in range(1, w - 1):
            if floor_ts:
                hv = h32(x, y, seed) % 7
                m.tile('ground', x, y, floor[0] if hv else floor[1], tileset=floor_ts)
                continue
            nm = 'floor_%s' % floor
            alt = 'floor_%s_alt' % floor
            if alt in tiles and h32(x, y, seed) % 2 == 0:
                nm = alt
            if y == 2:
                nm += '_shadow'
            g(x, y, tiles[nm])
    m.theme = theme
    return m


def mat(m, x, toMap, toSpawn, color='teal', spawn='entrance', width=1):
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


def back_door(m, x, to_map, to_spawn, spawn, gate=None, when=None, latch=None):
    m.stamp('door_inner', x, 0)
    m.warp(x, 2, to_map, to_spawn, facing='up', sfx='door')
    if gate:
        # the gate stands in front of the door (a warp cell lets a player in even when its tile is solid)
        m.obj('door', x - 1, 3, 3, 1, id=gate, when=when, latch=latch)
        m.block(x - 1, 2)
        m.block(x + 1, 2)
        m.spawn(spawn, x, 2, facing='down')
        return
    m.spawn(spawn, x, 3, facing='down')


# ============================================================================ the ferry: M/V LESCHI II
FERRY_MUSIC = 'ferry'


def ferry_car():
    m = room('ferry_car', 20, 12, 'culvert', ('ferry_deck_a', 'ferry_deck_b'), FERRY_MUSIC, 'CAR DECK', seed=501,
             extra=['exterior', R], floor_ts=R)
    m.props['onEnterEarly'] = 'fy.car_early'
    m.props['travelArrival'] = 'ramp'      # reached by script (Seattle's pier, the east slip): a root for the validator
    m.props['onEnter'] = 'fy.car_enter'
    for x in range(1, 19):
        m.tile('ground', x, 6, 'ferry_deck_line_h', tileset=R)
    S = m.stamp
    S('stairs_up', 1, 0)
    m.warp(1, 1, 'ferry_main', 'stairs', facing='down', sfx='stairs')
    m.warp(2, 1, 'ferry_main', 'stairs', facing='down', sfx='stairs')
    m.spawn('stairs', 1, 2, facing='down')
    S('robotaxi', 4, 3, tileset='exterior')
    S('food_truck', 9, 2, tileset='exterior')
    S('fuel_truck', 15, 3, tileset='exterior')
    S('shuttle_bus', 4, 7, tileset='exterior')
    S('robotaxi', 12, 8, tileset='exterior')
    S('bike_rack', 16, 9, tileset='exterior')
    for (x, y) in ((18, 3), (18, 7), (1, 5)):
        m.tile('detail', x, y, 'ferry_bollard', tileset=R)
    m.tile('detail', 10, 6, 'ferry_hatch', tileset=R)
    # the ramp (bottom, centre): a trigger, not a warp: where it leads depends on which shore the boat is at
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    for x in (9, 10):
        m.tile('ground', x, m.h - 2, 'ferry_deck_line_v', tileset=R)
        m.set('ground', x, m.h - 1, first + wl['rim_door_gap'])
    m.trigger(9, m.h - 2, 2, 1, 'fy.ramp')
    # chains along the stern either side of the ramp (nobody walks the ramp by accident)
    for x in range(1, 19):
        if x not in (9, 10):
            m.tile('detail', x, m.h - 2, 'rope_l' if x in (1, 11) else 'rope_r' if x in (8, 18) else 'rope_m')
            m.block(x, m.h - 2)
    m.spawn('ramp', 9, m.h - 3, facing='up')
    m.npc('fy_deckhand', 11, 9, 'guard', script='fy.deckhand', facing='left', movement='look')
    m.npc('fy_gwen', 8, 5, 'woman', facing='down', sight=2, trainer='fy_trucker')
    m.npc('fy_tobias', 18, 9, 'ace_m', facing='left', sight=3, trainer='fy_cyclist')
    m.npc('fy_carkid', 8, 4, 'boy', script='fy.carkid', facing='down')
    m.npc('fy_driver', 14, 5, 'man', script='fy.driver', facing='left', movement='look')
    signs(m, [(4, 3), (5, 3), (6, 3)], 'fy.robotaxi')
    signs(m, [(9, 3), (10, 3), (11, 3), (12, 3)], 'fy.food_truck')
    signs(m, [(15, 3), (16, 3), (17, 3)], 'fy.fuel_truck')
    signs(m, [(4, 8), (5, 8), (6, 8), (7, 8), (8, 8)], 'fy.bus')
    signs(m, [(16, 9), (17, 9)], 'fy.bikes')
    m.item(13, 7, 'big_patch', 'item_ferry_car_patch', hidden=True)     # in the shadow under the robotaxi
    m.item(18, 8, 'max_patch', 'item_ferry_car_corner', hidden=True)
    return m


def ferry_main():
    m = room('ferry_main', 22, 12, 'cabin', 'cabin', FERRY_MUSIC, 'PASSENGER DECK', seed=503)
    m.props['onEnter'] = 'fy.main_enter'
    S = m.stamp
    S('stairs_down', 1, 0)
    m.warp(1, 1, 'ferry_car', 'stairs', facing='down', sfx='stairs')
    m.warp(2, 1, 'ferry_car', 'stairs', facing='down', sfx='stairs')
    m.spawn('stairs', 1, 2, facing='down')
    S('stairs_up', 19, 0)
    m.warp(19, 1, 'ferry_top', 'hatch', facing='down', sfx='stairs')
    m.warp(20, 1, 'ferry_top', 'hatch', facing='down', sfx='stairs')
    m.spawn('stairs_up', 19, 2, facing='down')
    for x in (5, 9, 13):
        S('window_teal', x, 0)
    S('espresso_machine', 3, 1)
    counter(m, 'shop', 3, 6, 4, register_at=5)
    S('departure_board', 9, 1)
    S('poster', 16, 0)
    # seat rows
    for y in (6, 8):
        for x in list(range(9, 13)) + list(range(14, 18)):
            m.tile('detail', x, y, 'cabin_seat_n')
    S('plant', 20, 3)
    S('boxes', 1, 9)
    back_door(m, 17, 'ferry_cabins', 'entrance', 'cabins')
    mat(m, 10, 'ferry_top', 'stern', 'teal', spawn='from_stern')
    m.npc('fy_cook', 4, 3, 'barista', script='fy.cook', facing='down')
    m.npc('fy_purser', 8, 3, 'clerk', script='fy.purser', facing='down', movement='look')
    m.npc('fy_mateo', 13, 4, 'ace_m', facing='left', sight=3, trainer='fy_student')
    m.npc('fy_harold', 18, 7, 'hiker', facing='left', sight=2, trainer='fy_fan')
    m.npc('fy_mom', 10, 9, 'woman', script='fy.mom', facing='up')
    m.npc('fy_toddler', 11, 9, 'girl', script='fy.toddler', facing='up')
    m.npc('fy_techs', 15, 9, 'engineer', script='fy.cable_tech', facing='up', movement='look')
    m.npc('fy_reader', 5, 7, 'scholar', script='fy.reader', facing='right')
    signs(m, [(9, 1), (10, 1), (11, 1)], 'fy.board')
    signs(m, [(3, 1)], 'fy.espresso')
    signs(m, [(16, 1)], 'fy.poster')
    m.item(20, 9, 'great_orb', 'item_ferry_main_orb')
    m.item(1, 7, 'cache_berry', 'item_ferry_main_berry', hidden=True)
    return m


def ferry_cabins():
    m = room('ferry_cabins', 16, 8, 'cabin', 'cabin', FERRY_MUSIC, 'CABINS', seed=505)
    for (x, to) in ((3, 'ferry_cabin_a'), (7, 'ferry_cabin_b'), (11, 'ferry_cabin_c')):
        m.stamp('door_inner', x, 0)
        m.warp(x, 2, to, 'entrance', facing='up', sfx='door')
        m.spawn('from_' + to[-1], x, 3, facing='down')
    m.stamp('plant', 14, 2)
    mat(m, 7, 'ferry_main', 'cabins', 'teal')
    m.sign(5, 1, script='fy.cabin_sign', anySide=True)
    m.npc('fy_steward', 13, 5, 'nurse', script='fy.steward', facing='left', movement='look')
    return m


def ferry_cabin(letter):
    m = room('ferry_cabin_' + letter, 9, 7, 'bedroom', 'wood_b', FERRY_MUSIC, 'CABIN ' + letter.upper(), seed=507 + ord(letter))
    S = m.stamp
    S('window', 3, 0)
    S('bed', 1, 2)
    S('bed', 7, 2)
    mat(m, 4, 'ferry_cabins', 'from_' + letter, 'teal')
    if letter == 'a':
        m.npc('fy_otto', 2, 3, 'scholar', facing='right', trainer='fy_napper')
        m.item(7, 5, 'max_patch', 'item_ferry_cabin_a', hidden=True)
    elif letter == 'b':
        S('desk_pc', 5, 2)
        m.npc('fy_writer', 5, 4, 'woman', script='fy.writer', facing='up')
        signs(m, [(5, 3), (6, 3)], 'fy.writer_desk')
    else:
        S('boxes', 5, 2)
        S('boxes', 6, 2)
        m.npc('fy_crew', 6, 4, 'guard', script='fy.crew', facing='left')
        signs(m, [(5, 2), (6, 2)], 'fy.crew_boxes')
        m.item(2, 4, 'big_patch', 'item_ferry_cabin_c')
    return m


def ferry_top():
    W, H = 24, 14
    m = MapDef('ferry_top', W, H, tilesets=['exterior', R],
               props={'name': 'TOP DECK', 'music': FERRY_MUSIC, 'weather': 'rain', 'weatherIntensity': 1.2,
                      'onEnter': 'fy.top_enter', 'onEnterEarly': 'fy.top_early'})
    blob(m, rect(0, 0, W - 1, H - 1), 'harbour')
    deck = rect(2, 3, 21, 11)
    for (x, y) in deck:
        n = 'ferry_deck_line_h' if y == 9 else 'ferry_deck_b' if (x + y) % 5 == 0 else 'ferry_deck_a'
        m.tile('ground', x, y, n, tileset=R)
    edge = {(x, 2) for x in range(1, 23)} | {(x, 12) for x in range(1, 23)} | {(1, y) for y in range(2, 13)} | {(22, y) for y in range(2, 13)}
    conn(m, edge, 'ferry_rail')
    m.stamp('ferry_wheelhouse', 9, 3, tileset=R)          # door (10,5)
    m.stamp('ferry_funnel', 15, 3, tileset=R)
    m.stamp('ferry_bench', 3, 7, tileset=R)
    m.stamp('ferry_bench', 17, 7, tileset=R)
    for n, x, y in (('ferry_vent', 5, 4), ('ferry_bollard', 3, 11), ('life_ring_post', 20, 11), ('ferry_vent', 19, 4)):
        m.tile('detail', x, y, n, tileset=R)
    m.tile('ground', 12, 10, 'ferry_hatch', tileset=R)
    m.warp(12, 10, 'ferry_main', 'stairs_up', facing='down', sfx='stairs')
    m.spawn('hatch', 12, 9, facing='up')
    m.warp(10, 5, 'ferry_bridge', 'entrance', facing='up', sfx='door')
    m.spawn('wheelhouse', 10, 6, facing='down')
    m.spawn('stern', 4, 9, facing='right')
    m.npc('fy_keiko', 6, 6, 'trainer_f', facing='right', sight=3, trainer='fy_tourist')
    m.npc('fy_yilong', 17, 9, 'yilong', script='fy.yilong', facing='left', hideIfFlag='s5b_rival_done')
    m.npc('fy_gull_kid', 4, 4, 'kid_scientist', script='fy.gull_kid', facing='up')
    m.npc('fy_couple', 19, 6, 'man', script='fy.couple', facing='up')
    signs(m, [(3, 7), (4, 7), (17, 7), (18, 7)], 'fy.bench')
    signs(m, [(15, 5), (16, 5)], 'fy.funnel')
    signs(m, [(20, 11)], 'fy.life_ring')
    m.item(21, 3, 'max_patch', 'item_ferry_top_ring', hidden=True)
    m.trigger(13, 4, 1, 8, 'fy.yilong_see', unlessFlag='s5b_rival_done')
    return m


def ferry_bridge():
    m = room('ferry_bridge', 12, 8, 'cabin', 'terminal', FERRY_MUSIC, 'WHEELHOUSE', seed=511)
    m.props['onEnterEarly'] = 'fy.bridge_early'    # paints the storm on the window glass (A-7)
    S = m.stamp
    S('window_teal', 2, 0)
    S('window_teal', 5, 0)
    S('window_teal', 8, 0)
    S('lab_console', 5, 2)
    S('oscilloscope', 2, 2)
    S('clock', 10, 1)
    mat(m, 5, 'ferry_top', 'wheelhouse', 'teal')
    m.npc('fy_captain', 6, 4, 'elder', script='fy.captain', facing='up')
    m.npc('fy_mate', 9, 4, 'guard', script='fy.mate', facing='left', movement='look')
    signs(m, [(5, 2), (6, 2)], 'fy.helm')
    signs(m, [(2, 2), (3, 2)], 'fy.radar')
    return m


# ============================================================================ the lake crossing
LW, LH = 64, 32
BRIDGE_Y = (15, 16)
LANE_X = (12, 52)                        # the floating bridge's deck, inclusive
GUSTS = [(15, 18, 21), (16, 25, 28), (15, 32, 35), (16, 39, 42)]   # (row, x0, x1): wind pushing west
PONTOON = (28, 20, 33, 21)               # the rest pontoon
GANG_DOWN = (29, 17, 19)                 # (x, y0, y1) one-way down
GANG_UP = (32, 17, 19)                   # one-way up
CURRENT_Y = 28                           # the slough current (conveyor east) along the south bay


def lake_crossing():
    props = {'name': 'LAKE CROSSING', 'music': 'lake_crossing', 'weather': 'rain', 'onEnter': 'lk.enter',
             'onEnterEarly': 'lk.early', 'travelArrival': 'ferry_slip'}
    m = MapDef('lake_crossing', LW, LH, tilesets=['exterior', R], props=props)
    water = rect(0, 0, LW - 1, LH - 1)
    land = set()
    land |= rect(2, 9, 11, 22)                       # the east landing (paved)
    land |= rect(20, 2, 62, 6)                       # the north shore (rookery, reeds)
    land |= rect(53, 2, 62, 29)                      # the east shore and the slough trail
    pave = rect(2, 9, 11, 22)
    deck = set()
    deck |= rect(1, 14, 2, 17)                       # the ferry slip
    deck |= {(x, y) for x in range(LANE_X[0], LANE_X[1] + 1) for y in BRIDGE_Y}
    deck |= rect(PONTOON[0], PONTOON[1], PONTOON[2], PONTOON[3])
    deck |= {(GANG_DOWN[0], y) for y in range(GANG_DOWN[1], GANG_DOWN[2] + 1)}
    deck |= {(GANG_UP[0], y) for y in range(GANG_UP[1], GANG_UP[2] + 1)}
    deck |= rect(18, 24, 21, 25)                     # the kayak pontoon (raft)
    deck |= rect(38, 23, 45, 26)                     # the houseboat's float
    deck |= rect(48, 24, 51, 26)                     # the sailor's cove mooring
    deck |= rect(9, 23, 11, 25)                      # the rowing club dock (from the landing)
    deck |= rect(53, 27, 54, 29)                     # the slough landing (east)
    deck |= {(23, 14)}                               # a stretching bay off the bridge (the runner)
    water -= land | deck
    blob(m, water, 'harbour')
    blob(m, deck, 'pier_deck', material=deck | land)
    # the floating bridge itself is concrete pontoon slabs (A-4), not planks; the docks and gangways stay timber
    for x in range(LANE_X[0], LANE_X[1] + 1):
        for y in BRIDGE_Y:
            m.tile('ground', x, y, 'concrete_b' if x % 5 == 0 else 'concrete_a', tileset=R)
    ground(m, pave, 'pave')
    ground(m, land - pave, 'moss')
    # borders: firs on the north rows and the east edge (except the trail), the south bank
    border = rect(0, 0, LW - 1, 1) | rect(LW - 2, 0, LW - 1, LH - 1) | rect(53, 30, LW - 1, LH - 1) | rect(13, 2, 19, 7)
    border -= rect(LW - 2, BRIDGE_Y[0], LW - 1, BRIDGE_Y[1])
    border |= rect(57, 7, 61, 13) | rect(56, 18, 58, 19)
    forest_rain(m, border - deck)
    # the heron rookery: cedars on the north shore
    for x in (24, 28, 32):
        m.stamp('cedar', x, 2, tileset=R)
    # reeds (lake_reeds): north shore and the east shore
    reeds_n = rect(40, 3, 48, 5)
    reeds_e = rect(55, 20, 60, 26)
    ferns(m, reeds_n | reeds_e)
    # the slough trail (gravel) from the bridge's east end to the edge
    trail = rect(53, BRIDGE_Y[0], LW - 1, BRIDGE_Y[1]) | rect(55, 7, 56, 14) | rect(53, 6, 56, 6)
    blob(m, trail, 'gravel_road', material=trail)
    # the landing: the ferry docked at the slip, the terminal, lamps
    m.stamp('ferry_terminal', 3, 9, tileset=R)          # door (7,12)
    m.stamp('streetlamp_rain', 10, 13, tileset=R)
    m.stamp('streetlamp_rain', 10, 18, tileset=R)
    m.stamp('sign_ferry', 3, 17, tileset=R)
    m.tile('detail', 8, 21, 'rain_barrel', tileset=R)
    m.tile('detail', 2, 21, 'fish_crate', tileset=R)
    for (x, y) in ((1, 13), (1, 18), (12, 14), (12, 17), (52, 14), (52, 17)):
        m.tile('detail', x, y, 'bollard_dock', tileset=R)
    # the bridge's windscreens and the pontoon bench
    m.stamp('ferry_bench', 29, 21, tileset=R)
    m.tile('detail', 33, 20, 'life_ring_post', tileset=R)
    # the houseboat (a shed on a float), the sailor's mooring
    m.stamp('shed', 40, 23, tileset='exterior')
    m.tile('detail', 50, 24, 'cleat', tileset=R)
    m.stamp('boulder_moss', 58, 3, tileset=R)
    m.stamp('log_moss', 50, 5, tileset=R)
    m.stamp('maple_moss', 59, 27, tileset=R)
    m.stamp('sign_pass', 60, 13, tileset=R)
    # ---------------------------------------------------------------- floors
    for (row, x0, x1) in GUSTS:
        m.obj('floor', x0, row, x1 - x0 + 1, 1, name='gust_%d_%d' % (row, x0), kind='conveyor', dir='left')
    m.obj('floor', GANG_DOWN[0], GANG_DOWN[1], 1, GANG_DOWN[2] - GANG_DOWN[1] + 1, name='gang_down', kind='oneway', dir='down')
    m.obj('floor', GANG_UP[0], GANG_UP[1], 1, GANG_UP[2] - GANG_UP[1] + 1, name='gang_up', kind='oneway', dir='up')
    m.obj('floor', 14, CURRENT_Y, 39, 1, name='current', kind='conveyor', dir='right', draw=False)
    # ---------------------------------------------------------------- zones
    m.zone(0, 0, LW, LH, 'LAKE CROSSING', music='lake_crossing')
    z = m.zone(13, 19, 40, 11, 'LAKE CROSSING', music='lake_crossing')
    z['props'].update({'raft': True, 'waterEncounters': 'lake_water'})
    m.zone(40, 3, 9, 3, 'LAKE CROSSING', music='lake_crossing', encounters='lake_reeds')
    m.zone(55, 20, 6, 7, 'LAKE CROSSING', music='lake_crossing', encounters='lake_reeds')
    # ---------------------------------------------------------------- arrivals, doors, exits
    m.spawn('ferry_slip', 3, 15, facing='right')
    m.door(7, 12, 'east_terminal', 'entrance', 'terminal_door')
    m.trigger(1, 15, 1, 2, 'lk.slip')                # the ramp of the moored ferry: back to Seattle
    for y in BRIDGE_Y:
        m.warp(LW - 2, y, 'redmond', 'west_gate', facing='right')
        m.block(LW - 1, y)
    m.spawn('east_gate', LW - 3, BRIDGE_Y[0], facing='left')
    # ---------------------------------------------------------------- people
    m.npc('lk_signe', 10, 24, 'ace_f', facing='left', sight=3, trainer='lk_rower')
    m.npc('lk_coach', 8, 20, 'coach', script='lk.coach', facing='down', movement='look')
    m.npc('lk_femi', 23, 14, 'ace_m', facing='down', sight=2, trainer='lk_jogger')
    m.npc('lk_engineer', 36, 15, 'engineer', script='lk.bridge_engineer', facing='down', movement='look')
    m.npc('lk_lifeguard', 28, 21, 'nurse', script='lk.lifeguard', facing='right')
    m.npc('lk_nadia', 33, 21, 'commuter_f', facing='left', sight=2, trainer='lk_fisher')
    m.npc('lk_duncan', 20, 24, 'trainer_m', facing='down', sight=3, trainer='lk_kayaker')
    m.npc('lk_clem', 43, 26, 'hiker', facing='left', sight=2, trainer='lk_houseboat')
    m.npc('lk_ezra', 49, 25, 'ace_m', facing='left', sight=3, trainer='lk_sailor')
    m.npc('lk_lorna', 30, 5, 'commuter_f', facing='down', sight=3, trainer='lk_birder')
    m.npc('lk_zoe', 58, 16, 'trainer_f', facing='left', sight=3, trainer='lk_cyclist')
    m.npc('lk_heron_kid', 26, 5, 'boy', script='lk.heron_kid', facing='up')
    m.npc('lk_ranger', 54, 13, 'angler', script='lk.ranger', facing='down', movement='look')
    signs(m, [(3, 17)], 'lk.ferry_sign')
    signs(m, [(60, 14)], 'lk.trail_sign')
    signs(m, [(29, 21), (30, 21)], 'lk.bench')
    signs(m, [(41, 27)], 'lk.houseboat')
    m.sign(12, 13, script='lk.bridge_sign', anySide=True)
    m.block(12, 13)
    m.sign(20, 7, script='lk.rookery_sign', anySide=True)
    # ---------------------------------------------------------------- items
    m.item(46, 4, 'big_patch', 'item_lk_reeds_patch', hidden=True)
    m.item(19, 25, 'max_patch', 'item_lk_kayak_patch')
    m.item(51, 26, 'great_orb', 'item_lk_cove_orb')
    m.item(50, 25, 'lab_pin', 'item_lk_cove_pin', hidden=True)
    m.item(38, 26, 'max_patch', 'item_lk_houseboat_patch', hidden=True)
    m.item(60, 24, 'big_patch', 'item_lk_slough_patch')
    m.item(21, 3, 'retry_berry', 'item_lk_rookery_berry', hidden=True)
    m.item(2, 22, 'big_patch', 'item_lk_landing_patch', hidden=True)
    # ---------------------------------------------------------------- triggers
    m.trigger(3, 14, 2, 4, 'lk.arrive', unlessFlag='s5b_lake_arrived')
    m.trigger(LANE_X[0], BRIDGE_Y[0], 1, 2, 'lk.bridge_hint', unlessFlag='s5b_bridge_hint')
    return m


def east_terminal():
    m = room('east_terminal', 14, 9, 'terminal', 'terminal', 'lake_crossing', 'EAST LANDING', seed=521)
    S = m.stamp
    S('window_teal', 2, 0)
    S('departure_board', 6, 1)
    S('window_teal', 10, 0)
    counter(m, 'checkin', 2, 4, 4)
    counter(m, 'heal', 9, 11, 4)
    S('gate_seats', 5, 6)
    S('plant', 12, 5)
    mat(m, 6, 'lake_crossing', 'terminal_door', 'teal')
    m.npc('et_clerk', 3, 3, 'clerk', script='lk.ticket_clerk', facing='down')
    m.npc('et_nurse', 10, 3, 'nurse', script='lk.first_aid', facing='down')
    m.npc('et_commuter', 4, 6, 'commuter', script='lk.commuter', facing='right', movement='look')
    signs(m, [(6, 1), (7, 1), (8, 1)], 'lk.board')
    return m


# ============================================================================ Redmond
RW, RH = 52, 44
MAIN_Y = (20, 21)
CREEK_X = (44, 46)
BOULDERS = [(43, 20), (43, 21)]


def redmond():
    props = {'name': 'REDMOND', 'music': 'redmond', 'weather': 'rain', 'weatherIntensity': 0.7, 'onEnter': 'rd.enter',
             'onEnterEarly': 'rd.early', 'travelArrival': 'west_gate'}
    m = MapDef('redmond', RW, RH, tilesets=['exterior', R], props=props)
    ground(m, rect(0, 0, RW - 1, RH - 1), 'pave')
    S = lambda name, x, y: m.stamp(name, x, y, tileset=R)   # noqa: E731
    SE = lambda name, x, y: m.stamp(name, x, y, tileset='exterior')   # noqa: E731
    # ---------------------------------------------------------------- borders: firs
    border = rect(0, 0, RW - 1, 1) | rect(0, 0, 1, RH - 1) | rect(RW - 2, 0, RW - 1, RH - 1) | rect(0, RH - 2, RW - 1, RH - 1)
    border -= rect(0, MAIN_Y[0], 1, MAIN_Y[1]) | rect(RW - 2, MAIN_Y[0], RW - 1, MAIN_Y[1])
    # Bear Creek valley to the east: woods north and south of the road
    border |= rect(47, 2, 49, 17) | rect(47, 24, 49, 41)
    ground(m, border, 'moss')
    forest_rain(m, border)
    # ---------------------------------------------------------------- Bear Creek
    creek = rect(CREEK_X[0], 2, CREEK_X[1], RH - 3)
    blob(m, creek, 'lake_shore', material=creek)
    moss = rect(42, 2, 43, RH - 3) | rect(47, 18, 49, 23) - rect(47, MAIN_Y[0], 49, MAIN_Y[1])
    ground(m, (rect(42, 2, 43, 19) | rect(42, 22, 43, RH - 3) | rect(47, 18, 49, 19) | rect(47, 22, 49, 23)), 'moss')
    # ---------------------------------------------------------------- the park south of the houses (moss, paths)
    park = rect(2, 31, 41, 41)
    ground(m, park, 'moss')
    paths = rect(27, 31, 28, 41) | rect(4, 35, 40, 35) | rect(20, 30, 26, 30)
    blob(m, paths, 'gravel_road', material=paths)
    # ---------------------------------------------------------------- roads
    road = rect(0, MAIN_Y[0], 43, MAIN_Y[1]) | rect(47, MAIN_Y[0], RW - 1, MAIN_Y[1]) | rect(27, 22, 28, 30)
    blob(m, road, 'wet_road', material=road | rect(44, MAIN_Y[0], 46, MAIN_Y[1]))
    rd_at = Tileset.get(R).cat['autotiles']['wet_road']
    first_r = m.ts(R)[1]
    for x in range(3, 42):
        if x % 3 != 1:
            m.set('ground', x, MAIN_Y[1], first_r + rd_at['line_h'])
    # ---------------------------------------------------------------- the bike trail and its grass (north)
    trail = rect(3, 6, 40, 6) | rect(4, 7, 4, 11) | rect(40, 7, 40, 11)
    blob(m, trail, 'gravel_road', material=trail)
    grass = rect(3, 2, 40, 5) | rect(6, 7, 38, 9)
    ground(m, grass, 'moss')
    ferns(m, rect(8, 3, 22, 5) | rect(26, 7, 37, 9))
    for x in (5, 24, 39):
        S('fir', x, 2)
    # ---------------------------------------------------------------- north side of main street
    SE('model_center', 4, 13)        # doors (6,18),(7,18)
    SE('token_mart', 11, 12)         # door (13,18)
    SE('cafe', 17, 12)               # the bakery: door (19,18)
    S('gym_token', 23, 13)           # door (26,18)
    S('print_shop', 32, 12)          # PRESS ROW 1: door (34,18)
    S('print_shop', 37, 12)          # PRESS ROW 2 (signs): door (39,18)
    # ---------------------------------------------------------------- south side
    S('loading_dock', 3, 24)         # door (8,27)
    S('warehouse_loft', 11, 24)      # the campus visitor centre: door (14,27)
    S('house_craftsman', 30, 24)     # door (32,28)
    S('house_foursquare', 36, 23)    # door (38,29)
    S('coffee_roaster', 19, 23)      # (closed: a sign)
    SE('fountain_modern', 22, 31)
    for (x, y) in ((3, 33), (8, 36), (14, 32), (33, 33), (38, 37), (16, 38)):
        S('maple_moss', x, y)
    for (x, y) in ((30, 32), (24, 37)):
        SE('bench', x, y)
    for x in (10, 22, 30, 41):
        S('streetlamp_rain', x, 18)
    for x in (2, 25):
        S('streetlamp_rain', x, 22)
    SE('bike_rack', 20, 18)
    SE('bike_rack', 34, 22)
    for (x, y, n) in ((16, 18, 'newspaper_box'), (29, 18, 'trash_bin'), (21, 22, 'parking_meter'), (9, 22, 'rain_barrel'),
                      (24, 22, 'cafe_table'), (2, 18, 'trash_bin')):
        m.tile('detail', x, y, n, tileset=R)
    # the trucks at the dock
    SE('fuel_truck', 3, 29)
    SE('food_truck', 10, 30)
    m.stamp('sign_pass', 40, 22, tileset=R)
    # the boulders on the east road (MERGE) and their kind
    for i, (x, y) in enumerate(BOULDERS):
        m.obj('boulder', x, y, name='bear_boulder_%d' % i, id='bear_boulder_%d' % i, kind='stone')
    # ---------------------------------------------------------------- zones
    m.zone(0, 0, RW, RH, 'REDMOND', music='redmond')
    m.zone(3, 2, 38, 8, 'REDMOND', music='redmond', encounters='redmond_trail')
    # ---------------------------------------------------------------- arrivals and doors
    m.spawn('west_gate', 3, MAIN_Y[0], facing='right')
    for y in MAIN_Y:
        m.warp(1, y, 'lake_crossing', 'east_gate', facing='left')
        m.block(0, y)
        m.block(RW - 1, y)
    m.spawn('pass_gate', RW - 3, MAIN_Y[0], facing='left')
    for y in MAIN_Y:
        if exists('cascade_pass'):
            m.warp(RW - 2, y, 'cascade_pass', 'redmond_gate', facing='right')
    if not exists('cascade_pass'):
        m.sign(RW - 2, MAIN_Y[0], script='rd.pass_closed', anySide=True)
        m.block(RW - 2, MAIN_Y[0])
        m.sign(RW - 2, MAIN_Y[1], script='rd.pass_closed', anySide=True)
        m.block(RW - 2, MAIN_Y[1])
    m.door(6, 18, 'rd_center', 'entrance', 'center_door')
    m.warp(7, 18, 'rd_center', 'entrance', facing='up')
    m.door(13, 18, 'rd_mart', 'entrance', 'mart_door')
    m.door(19, 18, 'rd_bakery', 'entrance', 'bakery_door')
    m.door(26, 18, 'gym8_lobby', 'entrance', 'gym_door')
    m.door(34, 18, 'rd_press', 'entrance', 'press_door')
    m.door(39, 18, 'rd_signs', 'entrance', 'signs_door')
    m.door(8, 27, 'rd_dock', 'entrance', 'dock_door')
    m.door(14, 27, 'rd_visitor', 'entrance', 'visitor_door')
    m.door(32, 28, 'rd_house', 'entrance', 'house_door')
    m.door(38, 29, 'rd_house2', 'entrance', 'house2_door')
    # ---------------------------------------------------------------- people (15+ outdoors)
    m.npc('rd_bike_mayor', 21, 19, 'ace_f', script='rd.bike_fan', facing='down', movement='look')
    m.npc('rd_typo_kid', 31, 19, 'boy', script='rd.typo_kid', facing='down', movement='wander', radius=2)
    m.npc('rd_lena', 16, 21, 'jogger', facing='right', sight=3, trainer='rd_courier')
    m.npc('rd_rufus', 6, 28, 'engineer', facing='right', sight=3, trainer='rd_dockhand')
    m.npc('rd_abel', 36, 19, 'hiker', facing='down', sight=2, trainer='rd_pressman')
    m.npc('rd_umbrella', 12, 22, 'woman', script='rd.umbrella', facing='up', movement='look')
    m.npc('rd_jogger', 26, 33, 'jogger', script='rd.jogger', facing='left', movement='wander', radius=2)
    m.npc('rd_artist', 20, 34, 'scholar', script='rd.artist', facing='up')
    m.npc('rd_ducks', 24, 34, 'girl', script='rd.fountain_girl', facing='up')
    m.npc('rd_proofer', 35, 31, 'commuter_f', script='rd.proofer', facing='left', movement='look')
    m.npc('rd_trucker', 14, 31, 'man', script='rd.trucker', facing='up')
    m.npc('rd_ranger', 41, 20, 'angler', script='rd.creek_ranger', facing='left', hideIfFlag='s5b_bridge_merged')
    m.npc('rd_trailer', 20, 6, 'angler', script='rd.trail_hiker', facing='right', movement='look')
    m.npc('rd_grandpa', 31, 37, 'elder_b', script='rd.grandpa', facing='right')
    m.npc('rd_intern', 30, 22, 'intern', script='rd.intern', facing='down', movement='look')
    m.npc('rd_yilong', 40, 21, 'yilong', script='rd.yilong', facing='left', showIfFlag='badge_merge', hideIfFlag='s5b_bridge_merged')
    # ---------------------------------------------------------------- signs
    m.sign(3, 22, script='rd.town_sign', anySide=True)
    m.block(3, 22)
    m.sign(29, 22, script='rd.gym_sign', anySide=True)
    m.block(29, 22)
    m.sign(21, 28, script='rd.roaster', anySide=True)
    m.sign(22, 31, script='rd.fountain', anySide=True)
    m.sign(23, 31, script='rd.fountain', anySide=True)
    m.sign(40, 22, script='rd.pass_sign', anySide=True)
    m.sign(30, 2, script='rd.trail_sign', anySide=True)
    m.block(30, 2)
    for x in range(3, 6):
        m.sign(x, 29, script='rd.fuel_truck', anySide=True, name='fuel%d' % x)
    for x in range(10, 14):
        m.sign(x, 30, script='rd.paper_truck', anySide=True, name='paper%d' % x)
    # ---------------------------------------------------------------- items
    m.item(39, 9, 'max_patch', 'item_rd_trail_patch', hidden=True)
    m.item(42, 30, 'great_orb', 'item_rd_creek_orb')
    m.item(2, 40, 'big_patch', 'item_rd_corner_patch', hidden=True)
    m.item(25, 40, 'checkpoint', 'item_rd_park_checkpoint', hidden=True)
    m.item(18, 9, 'big_patch', 'item_rd_fern_patch')
    # ---------------------------------------------------------------- triggers
    m.trigger(4, MAIN_Y[0], 1, 2, 'rd.arrival', unlessFlag='s5b_rd_arrived')
    return m


# ---------------------------------------------------------------- Redmond interiors
def rd_center():
    m = room('rd_center', 13, 10, 'center', 'center', 'center', 'LLMMON CENTRE', seed=531)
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
    mat(m, 6, 'redmond', 'center_door', 'teal')
    m.spawn('counter', 6, 5, facing='up')
    m.npc('rdc_nurse', 6, 3, 'nurse', script='rd.nurse', facing='down')
    m.npc('rdc_cyclist', 3, 7, 'ace_m', script='rd.center_cyclist', facing='right')
    m.npc('rdc_tess', 10, 6, 'tess', script='rd.center_tess', facing='left', movement='look', hideIfFlag='badge_merge')
    signs(m, [(11, 7)], 'storage.open')
    signs(m, [(1, 6), (2, 6)], 'rd.center_bench')
    return m


def rd_mart():
    m = room('rd_mart', 12, 9, 'mart', 'mart', 'center', 'TOKEN MART', seed=533)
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
    mat(m, 5, 'redmond', 'mart_door', 'violet')
    m.npc('rdm_clerk', 2, 3, 'clerk', script='rd.clerk', facing='down')
    m.npc('rdm_shopper', 7, 6, 'woman', script='rd.mart_shopper', facing='up', movement='look')
    signs(m, [(4, 2), (5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], 'rd.mart_shelf')
    return m


def rd_bakery():
    m = room('rd_bakery', 13, 9, 'home', 'wood_a', 'redmond', 'BERRY GOOD BAKERY', seed=535)
    S = m.stamp
    S('window', 1, 0)
    S('kitchen_stove', 3, 1)
    S('kitchen_counter', 4, 1)
    S('fridge', 5, 1)
    S('window', 9, 0)
    counter(m, 'shop', 2, 6, 4)
    S('table', 9, 4)
    S('chair_s', 9, 3)
    S('chair_n', 10, 6)
    S('plant', 11, 5)
    mat(m, 6, 'redmond', 'bakery_door', 'red')
    m.npc('rdb_baker', 4, 3, 'barista', script='rd.baker', facing='down')
    m.npc('rdb_regular', 11, 3, 'elder', script='rd.bakery_regular', facing='down')
    m.npc('rdb_kid', 8, 6, 'girl', script='rd.bakery_kid', facing='up')
    signs(m, [(2, 3), (3, 3), (5, 3), (6, 3)], 'rd.bakery_case')
    signs(m, [(3, 2), (5, 2)], 'rd.oven')
    return m


def rd_press():
    """Press Row 1: a working letterpress shop (the pressman's, the typewriter)."""
    m = room('rd_press', 14, 9, 'press', 'press', 'redmond', 'PRESS ROW', seed=537)
    S = m.stamp
    S('type_case', 1, 0)
    S('print_line', 4, 0)
    S('type_case', 7, 0)
    S('letterpress', 3, 3)
    S('letterpress', 8, 3)
    for (x, y) in ((11, 2), (12, 2), (12, 6)):
        m.tile('detail', x, y, 'paper_stack')
    m.tile('detail', 6, 6, 'ink_roller')
    mat(m, 6, 'redmond', 'press_door', 'red')
    m.npc('rdp_printer', 6, 3, 'engineer', script='rd.printer', facing='down')
    m.npc('rdp_apprentice', 10, 5, 'kid_scientist', script='rd.press_apprentice', facing='left', movement='look')
    signs(m, [(3, 3), (4, 3), (3, 4), (4, 4)], 'rd.press_a')
    signs(m, [(8, 3), (9, 3), (8, 4), (9, 4)], 'rd.press_b')
    signs(m, [(1, 1), (2, 1), (7, 1), (8, 1)], 'rd.type_case')
    signs(m, [(4, 1), (5, 1)], 'rd.print_line')
    signs(m, [(11, 2), (12, 2)], 'rd.paper')
    return m


def rd_signs():
    """Press Row 2: the sign shop (the glitch-token easter egg, the wedding banner)."""
    m = room('rd_signs', 12, 9, 'press', 'press_alt', 'redmond', 'SIGN SHOP', seed=539)
    S = m.stamp
    S('whiteboard', 2, 0)
    S('poster', 6, 0)
    S('poster_frame', 8, 0)
    S('table', 4, 4)
    m.tile('detail', 9, 5, 'paper_stack')
    mat(m, 5, 'redmond', 'signs_door', 'red')
    m.npc('rds_signmaker', 6, 3, 'woman', script='rd.signmaker', facing='down')
    m.npc('rds_customer', 3, 6, 'man', script='rd.sign_customer', facing='up')
    signs(m, [(2, 1), (3, 1)], 'rd.sign_board')
    signs(m, [(6, 1)], 'rd.sign_poster')
    signs(m, [(8, 1)], 'rd.glitch_sign')
    signs(m, [(4, 4), (5, 4)], 'rd.banner_table')
    m.item(10, 3, 'max_patch', 'item_rd_signs_patch', hidden=True)
    return m


def rd_dock():
    m = room('rd_dock', 15, 9, 'station', 'station', 'redmond', 'LOADING DOCK', seed=541)
    S = m.stamp
    S('window_blue', 2, 0)
    S('whiteboard_chart', 6, 0)
    for (x, y) in ((1, 3), (2, 3), (1, 4), (12, 3), (13, 3), (13, 4), (9, 6)):
        S('boxes', x, y)
    S('crate_apples', 5, 4)
    m.tile('detail', 10, 3, 'paper_stack')
    m.tile('detail', 11, 3, 'paper_stack')
    mat(m, 7, 'redmond', 'dock_door', 'red')
    m.npc('rdd_foreman', 7, 3, 'guard', script='rd.foreman', facing='down')
    m.npc('rdd_loader', 11, 6, 'engineer', script='rd.loader', facing='left', movement='look')
    signs(m, [(6, 1), (7, 1)], 'rd.manifest')
    signs(m, [(12, 3), (13, 3)], 'rd.cascade_crates')
    return m


def rd_visitor():
    """The campus visitor centre (a big software campus up the road; the Phi exhibit; Satya's greeting)."""
    m = room('rd_visitor', 15, 10, 'campus', 'campus', 'redmond', 'VISITOR CENTRE', seed=543)
    S = m.stamp
    S('window_blue', 1, 0)
    S('poster_frame', 5, 0)
    S('whiteboard_chart', 8, 0)
    S('window_blue', 12, 0)
    S('pedestal', 4, 4)
    S('pedestal', 10, 4)
    S('beanbag_blue', 12, 7)
    S('plant_fig', 1, 6)
    counter(m, 'campus', 6, 8, 3)
    mat(m, 7, 'redmond', 'visitor_door', 'teal')
    m.npc('rdv_guide', 7, 2, 'aide', script='rd.visitor_guide', facing='down')
    m.npc('rdv_satya', 10, 6, 'cameo_satya', script='rd.satya', facing='left')
    m.npc('rdv_student', 3, 6, 'girl', script='rd.visitor_student', facing='up')
    signs(m, [(4, 4)], 'rd.exhibit_phi')
    signs(m, [(10, 4)], 'rd.exhibit_tokens')
    signs(m, [(5, 1)], 'rd.visitor_poster')
    return m


def rd_house():
    m = room('rd_house', 12, 9, 'home', 'wood_b', 'redmond', 'HOUSE', seed=545)
    S = m.stamp
    S('window', 1, 0)
    S('tv', 5, 1)
    S('bookshelf', 9, 0)
    S('sofa', 5, 5)
    S('plant', 1, 5)
    mat(m, 5, 'redmond', 'house_door', 'green')
    m.npc('rdh_mom', 3, 4, 'woman', script='rd.house_mom', facing='right')
    m.npc('rdh_teen', 8, 4, 'boy', script='rd.house_teen', facing='left')
    signs(m, [(5, 2), (6, 2)], 'rd.house_tv')
    signs(m, [(9, 1), (10, 1)], 'rd.house_books')
    return m


def rd_house2():
    m = room('rd_house2', 12, 9, 'home', 'wood_a', 'redmond', 'HOUSE', seed=547)
    S = m.stamp
    S('window', 1, 0)
    S('window', 8, 0)
    S('desk_pc', 4, 1)
    S('table', 7, 4)
    S('plant', 10, 6)
    mat(m, 5, 'redmond', 'house2_door', 'green')
    m.npc('rdh2_coder', 4, 3, 'techie', script='rd.house2_coder', facing='up')
    m.npc('rdh2_gran', 8, 6, 'elder', script='rd.house2_gran', facing='up')
    signs(m, [(4, 2), (5, 2)], 'rd.house2_pc')
    m.item(1, 6, 'big_patch', 'item_rd_house2_patch', hidden=True)
    return m


# ============================================================================ Gym 8: the Token Works
# Press rooms: the galley (the type bed) is row GY, cells x GX.. (one cell per token; a gap between words); the
# player reads the bed from row GY + 1 (A facing up on a token: fuse it with the token to its right). The tally
# board hangs on the back wall at x 2..7; the chase (the narrow door) is the back door at x CHASE_X, behind a gate
# that opens (latched by a flag) once the line fits. Mirrored in gym8.ts (G8).
GY = 5
GX = 3
ROOMS = {
    'gym8_r1': {'w': 22, 'cells': 16, 'chase': 18, 'title': 'THE TALLY', 'next': ('gym8_r2', 'entrance'), 'prev': ('gym8_lobby', 'from_r1')},
    'gym8_r2': {'w': 24, 'cells': 19, 'chase': 20, 'title': 'THREE PLATES', 'next': ('gym8_r3', 'entrance'), 'prev': ('gym8_r1', 'from_next')},
    'gym8_r3': {'w': 24, 'cells': 19, 'chase': 20, 'title': 'BYTES', 'next': ('gym8_top', 'entrance'), 'prev': ('gym8_r2', 'from_next')},
}


def gym8_lobby():
    m = room('gym8_lobby', 16, 12, 'press', 'press', 'gym_token', 'TOKEN WORKS', seed=551)
    m.props['onEnter'] = 'g8.lobby_enter'
    S = m.stamp
    S('type_case', 1, 0)
    S('print_line', 4, 0)
    S('type_case', 12, 0)
    S('letterpress', 2, 7)
    S('letterpress', 12, 7)
    S('gym_statue', 5, 5)
    S('gym_statue', 10, 5)
    for x in range(6, 10):
        m.tile('ground', x, 9, 'floor_press_alt')
    back_door(m, 8, 'gym8_r1', 'entrance', 'from_r1')
    mat(m, 7, 'redmond', 'gym_door', 'red', width=2)
    m.npc('g8_guide', 6, 3, 'aide', script='g8.guide', facing='down')
    m.npc('g8_typist', 11, 3, 'scholar', script='g8.typist', facing='left')
    signs(m, [(5, 6)], 'g8.statue')
    signs(m, [(10, 6)], 'g8.statue')
    signs(m, [(4, 1), (5, 1)], 'g8.lobby_board')
    signs(m, [(12, 3), (13, 3)], 'g8.typewriter')
    m.tile('detail', 12, 3, 'type_block_lit')
    m.tile('detail', 13, 3, 'type_block')
    signs(m, [(2, 7), (3, 7), (12, 7), (13, 7)], 'g8.press')
    signs(m, [(1, 1), (2, 1)], 'g8.type_case')
    return m


def press_room(rid):
    spec = ROOMS[rid]
    W = spec['w']
    m = room(rid, W, 12, 'press', 'press', 'gym_token', spec['title'], seed=553 + len(rid))
    m.props['onEnterEarly'] = 'g8.room_early'
    m.props['onEnter'] = 'g8.room_enter'
    S = m.stamp
    # the tally board (drawn by gym8.ts over the wall) and decor
    S('print_line', 2, 0)
    S('print_line', 4, 0)
    S('print_line', 6, 0)
    S('type_case', W - 7, 0)
    # the galley: type blocks on the bed (gym8.ts draws the tokens over them), a cell per position
    for i in range(spec['cells']):
        m.tile('detail', GX + i, GY, 'type_block')
    signs(m, [(GX + i, GY) for i in range(spec['cells'])], 'g8.bed')
    # a rail under the bed so the player reads it from below
    for x in range(GX, GX + spec['cells']):
        m.tile('ground', x, GY + 1, 'floor_press_alt')
    S('letterpress', 2, 8)
    S('letterpress', W - 4, 8)
    m.tile('detail', 6, 9, 'ink_roller')
    back_door(m, spec['chase'], spec['next'][0], spec['next'][1], 'from_next', gate='chase', when='var:fit',
              latch='%s_open' % rid)
    mat(m, W // 2 - 1, spec['prev'][0], spec['prev'][1], 'red')
    # the reset lever (room 2: the plates; every room: start the line over)
    m.stamp('console', W - 2, 7)
    m.sign(W - 2, 7, script='g8.reset', anySide=True)
    signs(m, [(2, 1), (3, 1), (4, 1), (5, 1), (6, 1), (7, 1)], 'g8.tally')
    m.spawn('reset_spot', W - 3, 7, facing='right')
    return m


def gym8_r1():
    m = press_room('gym8_r1')
    m.npc('g8_pip', 5, 9, 'kid_scientist', facing='right', sight=3, trainer='gym8_a')
    m.npc('g8_vera', 15, 9, 'ace_f', facing='left', sight=3, trainer='gym8_b')
    return m


def gym8_r2():
    m = press_room('gym8_r2')
    m.npc('g8_iggy', 5, 9, 'scholar', facing='right', sight=3, trainer='gym8_c')
    m.npc('g8_quinn', 15, 9, 'commuter_f', facing='left', sight=3, trainer='gym8_d')
    return m


def gym8_r3():
    m = press_room('gym8_r3')
    # the byte splitter at the door: the strawberry emoji bursts into four bytes (gym8.ts)
    m.stamp('pedestal', 2, 3)
    m.sign(2, 3, script='g8.emoji', anySide=True)
    m.npc('g8_hedda', 6, 9, 'engineer', facing='right', sight=3, trainer='gym8_e')
    m.npc('g8_bart', 17, 9, 'hiker', facing='left', sight=3, trainer='gym8_f')
    return m


def gym8_top():
    m = room('gym8_top', 14, 12, 'press', 'press', 'gym_token', 'TOKEN WORKS', seed=561)
    S = m.stamp
    S('type_case', 1, 0)
    S('print_line', 4, 0)
    S('print_line', 8, 0)
    S('type_case', 11, 0)
    S('letterpress', 1, 6)
    S('letterpress', 11, 6)
    for x in range(5, 9):
        for y in range(3, 9):
            m.tile('ground', x, y, 'floor_press_alt')
    mat(m, 6, 'gym8_r3', 'from_next', 'red')
    m.npc('g8_sennrich', 7, 3, 'leader_sennrich', script='g8.sennrich', facing='down')
    signs(m, [(1, 6), (2, 6), (11, 6), (12, 6)], 'g8.press')
    signs(m, [(4, 1), (5, 1), (8, 1), (9, 1)], 'g8.top_board')
    return m


def build_all():
    return [ferry_car(), ferry_main(), ferry_cabins(), ferry_cabin('a'), ferry_cabin('b'), ferry_cabin('c'), ferry_top(),
            ferry_bridge(), lake_crossing(), east_terminal(), redmond(), rd_center(), rd_mart(), rd_bakery(), rd_press(),
            rd_signs(), rd_dock(), rd_visitor(), rd_house(), rd_house2(), gym8_lobby(), gym8_r1(), gym8_r2(), gym8_r3(),
            gym8_top()]
