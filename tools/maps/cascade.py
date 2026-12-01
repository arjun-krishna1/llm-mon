"""Stage 5c (CONTENT-S5C): the Cascade pass, Cascade Data Centre, AlexNet's room. Scripts: src/game/content/cascade.ts
(the pass, the data centre, the climax, the Act 3 end) and src/game/content/alexnet.ts (Pod Zero, the 2012 room).

    cascade_pass    Redmond -> the data centre (96 x 60, rain). The way in is Redmond's east road (S5B: a warp to
                    spawn `redmond_gate`); the west exit warps back to redmond / pass_gate.
    cascade_lodge   PASS LODGE: the rest stop before the dungeon (the stove heals, a shop, Tess)
    cascade_hydro   SITKA DAM powerhouse: the turbine hall and the dark gallery under it (DILATE)
    cdc_dock        the data centre's loading dock (Tess badges the door)
    cdc_aisles      the cold aisle between two rack rows and the two contained hot aisles behind them: the
                    blanking-panel puzzle (every empty rack slot lets hot air round the back; fill them all)
    cdc_power       the power room (the dam's feed, the UPS rows; Tess's field kit); a cable trench to the west
                    (CHAIN RULE) and the old door to Pod Zero
    cdc_podzero     Pod Zero: the decommissioned 2012 hall (dark: DILATE), AlexNet's way in
    cdc_alexnet     the 2012 room: the recipe bays, the training board, AlexNet
    cdc_network     the network core: three storage arrays full of copies; the replication policy (Admin Latency)
    cdc_ops         the operations floor: wall monitors, Cascade's night shift; Norm arrives
    cdc_hall        the compute hall: six pods, the scheduler board, the tenant console, the audit camera
    cdc_vault       the vault: the run's checkpoint writer, the egress board, Admin Margin, Proxy

THE PASS, west (Redmond) to east (the data centre):
  x  0..18  the SITKA CREEK TRAILHEAD: the ranger's booth (no badge, no pass), the gravel lot, the trail map
  x 19..23  the WASHOUT: the creek took the road's culvert (gap x 20..22); two stones on the west bank (MERGE)
  x 23..47  the LOGGING ROAD (y 50..51): tall grass both sides, Logger Gunnar, Hiker Marisol
  x 26..61  the SWITCHBACKS: four trail levels (y 42..43, 34..35, 26..27, 18..19) through the firs; the
            LANDING (x 38..45, y 28..41) crosses them with two down-ledges (BACKPROP climbs them)
  x 47..61  SITKA DAM: the powerhouse at the foot (door 55,16), the crest (y 9..10) over the reservoir; the
            SPILLWAY (gap x 62..66) is crossed on CHAIN RULE from anchor (61,9) to (67,9)
  x 67..95  the RIDGE: the crest's east end, the gravel road down to PASS LODGE (door 86,23), then north to
            CASCADE DATA CENTRE (fence, the gate booth, the doors at 88..89,6)
"""
import os

from mapdsl import MapDef
from interiors import room, rug, counter
from routes3 import Grid, LEGEND as LEGEND3

PW, PH = 96, 60
WASH = (20, 22)            # the washout gully (gap) x range; the road crosses it at y 50..51
STONES = ((19, 50), (19, 51))
CREST_Y = (9, 10)
SPILL = (62, 66)           # the spillway gap x range (rows 9..12)
ANCHORS = ((61, 9), (67, 9))
LODGE = (84, 18)           # ranger_station stamp (5 x 8), door (86, 25)
DC = (83, 2)               # datacentre_hall stamp (12 x 4), door (89, 5)

LEGEND = dict(LEGEND3)
LEGEND.update({
    'g': 'calm',                       # the gullies' floor (a kit gap object covers it)
    'F': ('fence', 'chainlink'),
    'n': ('tile', 'stump'),
    'w': ('tile', 'flower_white'),
    'R': ('tile', 'reeds'),
})


def exists(mid):
    from mapdsl import MAP_DIR
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


# ============================================================================ the pass
def pass_layout():
    G = Grid(PW, PH, 'T')
    # ---------------------------------------------------------------- the trailhead (west)
    G.fill(1, 43, 18, 57, '.')
    G.fill(0, 49, 0, 51, ',')                    # the west edge (the warp back to Redmond)
    G.fill(2, 53, 12, 57, ':')                   # the gravel lot
    G.fill(0, 50, 47, 51, ':')                   # the logging road
    G.puts([(3, 45, 'b'), (15, 44, 'u'), (16, 56, 'o'), (4, 47, 'w'), (13, 45, 'w'), (17, 47, 'b')])
    # ---------------------------------------------------------------- the washout (a gully across the road)
    G.fill(WASH[0], 38, WASH[1], PH - 2, 'g')
    G.fill(19, 44, 19, 57, '.')
    G.fill(23, 44, 23, 57, '.')
    G.fill(19, 50, 19, 51, ':')
    G.fill(23, 50, 23, 51, ':')
    # ---------------------------------------------------------------- the logging road, east of the gully
    G.fill(24, 44, 45, 57, '.')
    G.fill(24, 50, 47, 51, ':')
    G.fill(26, 45, 34, 48, '"')                  # grass north of the road
    G.fill(35, 53, 44, 56, '"')                  # grass south of the road
    G.puts([(36, 45, 'n'), (38, 46, 'n'), (40, 45, 'x'), (41, 45, 'x'), (25, 56, 'o'), (45, 46, 'b'), (30, 55, 'n')])
    G.fill(46, 42, 47, 51, ':')                  # the road bends north into the trees
    # ---------------------------------------------------------------- the switchbacks
    G.fill(26, 42, 47, 43, '=')                  # L1, west
    G.fill(26, 34, 27, 43, '=')                  # up, west end
    G.fill(26, 34, 61, 35, '=')                  # L2, east
    G.fill(60, 26, 61, 35, '=')                  # up, east end
    G.fill(32, 26, 61, 27, '=')                  # L3, west
    G.fill(32, 18, 33, 27, '=')                  # up, west end
    G.fill(32, 18, 72, 19, '=')                  # L4, east (dead end at x 72: the lookout)
    G.fill(69, 15, 72, 17, '.')                  # the lookout
    G.fill(23, 44, 27, 46, '.')                  # a pocket south of L1's west end (hidden item)
    # the landing: an open slope across L1..L3 with two down-ledges
    G.fill(38, 28, 45, 41, '.')
    G.fill(38, 30, 45, 30, 'v')
    G.fill(38, 37, 45, 37, 'v')
    G.fill(39, 38, 44, 41, '"')
    G.fill(39, 31, 44, 33, '"')
    G.puts([(38, 29, 'n'), (45, 32, 'x'), (45, 33, 'x'), (38, 40, 'n')])
    # a grass pocket off L2
    G.fill(48, 36, 57, 39, '"')
    G.fill(48, 36, 48, 36, '.')
    # ---------------------------------------------------------------- Sitka Dam
    G.fill(36, 1, 80, 8, '~')                    # the reservoir
    G.fill(46, CREST_Y[0], 82, CREST_Y[1], '_')  # the crest
    G.fill(SPILL[0], CREST_Y[0], SPILL[1], 12, 'g')   # the spillway
    G.fill(48, 11, 49, 19, '=')                  # steps from L4 up to the crest
    G.fill(50, 11, 61, 17, ',')                  # the powerhouse yard
    G.fill(61, 13, 67, 16, '~')                  # the stilling basin below the spillway
    G.puts([(50, 17, 'x'), (51, 17, 'x'), (60, 11, 'o'), (46, 11, 'b'), (47, 11, 'b')])
    # ---------------------------------------------------------------- the ridge, the lodge, the data centre
    G.fill(76, 17, 94, 30, '.')                  # the lodge clearing
    G.fill(81, 11, 82, 27, ':')                  # the road down from the crest
    G.fill(81, 26, 91, 27, ':')
    G.fill(90, 11, 91, 27, ':')                  # the road north to the data centre
    G.fill(82, 1, 94, 10, ',')                   # the compound
    G.fill(82, 10, 95, 10, 'F')                  # its fence (the gate at x 90..91)
    G.fill(95, 1, 95, 10, 'F')
    G.fill(82, 1, 82, 10, 'F')
    G.put(90, 10, ':')
    G.put(91, 10, ':')
    G.fill(83, 6, 94, 9, '_')                    # the apron in front of the hall
    G.fill(76, 19, 80, 23, '"')                  # ridge grass (the vents' leaks)
    G.fill(92, 13, 94, 19, '"')
    G.puts([(77, 25, 'n'), (93, 29, 'o'), (77, 29, 'x'), (78, 29, 'x'), (88, 29, 'b')])
    return G.rows()


def rain_forest(m, cells):
    """The fir-forest lattice (exterior_rain `forest_rain`, 2x3 trees); leftover cells become fern bushes."""
    from mapdsl import Tileset
    F = Tileset.get('exterior_rain').cat['autotiles']['forest_rain']
    first = m.ts('exterior_rain')[1]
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
            if 0 <= y < m.h:
                if 0 <= ax < m.w:
                    m.set('detail', ax, y, first + F[kind + '_' + lk])
                if 0 <= ax + 1 < m.w:
                    m.set('detail', ax + 1, y, first + F[kind + '_' + rk])
    for (x, y) in sorted(c for c in cells if c not in covered and 0 <= c[0] < m.w and 0 <= c[1] < m.h):
        m.tile('detail', x, y, 'bush')


def paint_pass(m, rows):
    from highway401 import blob
    from mapdsl import h32
    at = {}
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            at.setdefault(ch, set()).add((x, y))
    for y in range(m.h):
        for x in range(m.w):
            hv = h32(x, y, 23) % 100
            m.tile('ground', x, y, 'moss_' + ('a' if hv < 40 else 'b' if hv < 60 else 'c' if hv < 80 else 'd'))
    blob(m, at.get(':', set()) | at.get('=', set()), 'gravel_road', ts='exterior_rain')
    blob(m, at.get('~', set()), 'lake_shore', ts='exterior_rain')
    ferns = at.get('"', set())
    for (x, y) in ferns:
        m.tile('ground', x, y, 'fern' if (x, y - 1) in ferns else 'fern_top')
    for (x, y) in at.get('_', set()):
        m.tile('ground', x, y, 'concrete_a' if (x + y) % 3 else 'concrete_b')
    m.ledges(at.get('v', set()))
    for ch, name, layer in (('o', 'rock_moss', 'detail'), ('n', 'stump_moss', 'detail'), ('b', 'bush', 'detail'),
                            ('x', 'crate', 'detail'), ('w', 'flower_white', 'ground')):
        for (x, y) in at.get(ch, set()):
            m.tile(layer, x, y, name)
    m.fence('chainlink', at.get('F', set()))
    rain_forest(m, at.get('T', set()))
    # the dam's downstream face under the crest, the spillway falling through it
    for x in range(50, 81):
        if SPILL[0] <= x <= SPILL[1]:
            m.tile('ground', x, 11, 'spillway')
            m.tile('ground', x, 12, 'spillway_foot')
        elif not (50 <= x <= 61):
            m.tile('ground', x, 11, 'dam_face_top')
            m.tile('ground', x, 12, 'dam_face_a' if x % 2 else 'dam_face_b')


def cascade_pass():
    props = {'name': 'CASCADE PASS', 'music': 'cascade_pass', 'weather': 'rain', 'weatherIntensity': 2,
             'onEnterEarly': 'cp.early', 'onEnter': 'cp.enter'}
    m = MapDef('cascade_pass', PW, PH, tilesets=['exterior', 'exterior2', 'exterior_rain'], props=props)
    paint_pass(m, pass_layout())
    S = m.stamp
    # the trailhead
    S('security_booth', 7, 44)                   # the ranger's booth
    S('shuttle_bus', 3, 53)                      # Redmond's trail shuttle, parked
    S('sign_pass', 14, 46)                       # the trail map
    S('cedar', 10, 39)
    S('fir', 2, 40)
    S('maple_moss', 15, 52)
    S('boulder_moss', 25, 52)
    # the road
    S('fir', 36, 46)
    S('cedar', 42, 51)
    S('log_moss', 31, 56)
    S('maple_moss', 1, 44)
    # the switchbacks
    S('boulder_moss', 52, 37)
    S('log_moss', 55, 29)
    # the dam
    S('hydro_house', 53, 13)                     # the powerhouse (door 56,16)
    S('sluice_gate', 72, 11)
    S('power_pole', 83, 17)
    S('power_pole', 83, 22)
    # the lodge, the data centre
    S('ranger_station', *LODGE)                  # Pass Lodge (door 86,25)
    S('fuel_truck', 77, 27)                      # a Scorewell courier van
    S('datacentre_hall', *DC)                    # Cascade Data Centre (door 89,5)
    S('cooling_tower', 84, 7)
    S('signal_tower', 93, 6)
    S('streetlamp_rain', 88, 7)
    S('streetlamp_rain', 92, 11)
    pass_objects(m)
    return m


def pass_objects(m):
    W, H = PW, PH
    m.zone(0, 0, W, H, 'CASCADE PASS', music='cascade_pass')
    m.zone(0, 38, 19, 22, 'SITKA CREEK TRAILHEAD', music='cascade_pass')
    m.zone(23, 44, 25, 16, 'LOGGING ROAD', music='cascade_pass', encounters='cascade_road')
    m.zone(24, 17, 38, 27, 'THE SWITCHBACKS', music='cascade_pass', encounters='cascade_forest')
    m.zone(45, 0, 37, 18, 'SITKA DAM', music='cascade_pass')
    m.zone(74, 11, 22, 20, 'THE RIDGE', music='cascade_pass', encounters='cascade_ridge')
    m.zone(83, 0, 13, 11, 'CASCADE DATA CENTRE', music='data_centre')
    # ---------------------------------------------------------------- the west end: Redmond
    m.spawn('redmond_gate', 2, 50, facing='right')
    for y in (49, 50, 51):
        m.block(0, y)                 # the edge itself stays out of reach (the warp is one step in)
    if exists('redmond') or os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'redmond.py')):
        for y in (49, 50, 51):
            m.warp(1, y, 'redmond', 'pass_gate', facing='left')
    else:
        # until S5B's Redmond lands, the pass is its own root for the validator (and the west edge is fenced)
        m.props['travelArrival'] = 'redmond_gate'
    m.trigger(3, 49, 1, 3, 'cp.ranger_gate', unlessFlag='s5c_pass_open')
    m.npc('cp_ranger', 9, 48, 'guard', script='cp.ranger', facing='left')
    m.sign(7, 46, script='cp.booth', anySide=True)
    m.sign(8, 46, script='cp.booth', anySide=True)
    m.sign(14, 47, script='cp.trailmap', anySide=True)
    for x in range(3, 8):
        m.sign(x, 55, script='cp.shuttle', anySide=True)
    m.npc('cp_hikers', 12, 44, 'hiker', script='cp.hikers', facing='down', movement='look')
    m.npc('cp_kid', 5, 49, 'boy', script='cp.kid', facing='right', movement='wander', radius=1)
    m.item(1, 57, 'max_patch', 'item_cp_lot_patch', hidden=True)
    m.item(17, 44, 'great_orb', 'item_cp_trailhead_orb')
    # ---------------------------------------------------------------- the washout (MERGE)
    m.obj('floor', WASH[0], 38, WASH[1] - WASH[0] + 1, PH - 39, name='cp_washout', kind='gap')
    for i, (x, y) in enumerate(STONES):
        m.obj('boulder', x, y, name='cp_stone_%d' % i, id='cp_stone_%d' % i, kind='stone')
    m.sign(18, 49, script='cp.washout_sign', anySide=True)
    m.tile('detail', 18, 49, 'sign_wood')
    m.trigger(23, 50, 1, 2, 'cp.washout_crossed', once='s5c_washout_crossed')
    # ---------------------------------------------------------------- the logging road
    m.npc('cp_gunnar', 30, 49, 'hiker', script='cp.gunnar', facing='down', trainer='cp_logger', sight=2)
    m.npc('cp_marisol', 39, 52, 'hiker', script='cp.marisol', facing='up', trainer='cp_hiker', sight=2)
    for (x, y) in ((40, 45), (41, 45)):
        m.sign(x, y, script='cp.logs', anySide=True)
    m.item(25, 57, 'big_patch', 'item_cp_road_patch', hidden=True)
    m.item(44, 57, 'great_orb', 'item_cp_road_orb')
    m.item(24, 45, 'retry_berry', 'item_cp_pocket_berry', hidden=True)
    m.sign(45, 49, script='cp.switchback_sign', anySide=True)
    m.tile('detail', 45, 49, 'sign_wood')
    # ---------------------------------------------------------------- the switchbacks
    m.npc('cp_kenji', 33, 43, 'trainer_m', script='cp.kenji', facing='right', trainer='cp_runner', sight=5)
    m.npc('cp_opal', 52, 35, 'trainer_f', script='cp.opal', facing='left', trainer='cp_birder', sight=4)
    m.npc('cp_wendell', 42, 34, 'hiker', script='cp.wendell', facing='up', trainer='cp_forager', sight=3)
    m.npc('cp_bao', 50, 27, 'ace_m', script='cp.bao', facing='right', trainer='cp_climber', sight=4)
    m.npc('cp_crew', 44, 29, 'engineer', script='cp.crew', facing='down', movement='look')
    m.sign(45, 32, script='cp.logs', anySide=True)
    m.sign(45, 33, script='cp.logs', anySide=True)
    m.item(57, 39, 'max_patch', 'item_cp_pocket_patch', hidden=True)
    m.item(38, 31, 'great_orb', 'item_cp_landing_orb')
    m.item(72, 15, 'checkpoint', 'item_cp_lookout_checkpoint')
    m.sign(70, 16, script='cp.lookout', anySide=True)
    m.sign(71, 16, script='cp.lookout', anySide=True)
    # ---------------------------------------------------------------- Sitka Dam
    m.door(56, 16, 'cascade_hydro', 'entrance', 'hydro_door')
    m.sign(53, 17, script='cp.powerhouse_sign', anySide=True)
    m.npc('cp_fen', 48, 13, 'overfit_m', script='cp.fen', facing='down', trainer='cp_grunt_a', sight=3)
    m.npc('cp_lark', 58, 10, 'overfit_f', script='cp.lark', facing='left', trainer='cp_grunt_b', sight=5)
    m.obj('floor', SPILL[0], CREST_Y[0], SPILL[1] - SPILL[0] + 1, 12 - CREST_Y[0] + 1, name='cp_spillway', kind='gap')
    for (ax, ay) in ANCHORS:
        m.obj('anchor', ax, ay, name='cp_anchor_%d' % ax, id='cp_anchor_%d' % ax)
    m.sign(60, 10, script='cp.spillway_sign', anySide=True)
    m.trigger(68, 9, 1, 2, 'cp.spillway_crossed', once='s5c_spillway_crossed')
    m.sign(52, 9, script='cp.reservoir', anySide=True)
    m.npc('cp_dot', 74, 10, 'woman', script='cp.dot', facing='left', trainer='cp_angler', sight=3)
    m.item(80, 9, 'big_patch', 'item_cp_crest_patch', hidden=True)
    # ---------------------------------------------------------------- the ridge, the lodge
    m.door(86, 25, 'cascade_lodge', 'entrance', 'lodge_door')
    m.sign(85, 26, script='cp.lodge_sign', anySide=True)
    m.npc('cp_mott', 83, 29, 'commuter', script='cp.mott', facing='up', trainer='cp_driver', sight=2)
    for x in (77, 78, 79):
        m.sign(x, 28, script='cp.van', anySide=True)
    m.item(94, 28, 'max_patch', 'item_cp_ridge_patch', hidden=True)
    m.item(76, 30, 'great_orb', 'item_cp_ridge_orb')
    m.sign(77, 29, script='cp.crates', anySide=True)
    m.sign(78, 29, script='cp.crates', anySide=True)
    # ---------------------------------------------------------------- the data centre
    m.door(89, 5, 'cdc_dock', 'entrance', 'dc_door')
    m.sign(87, 6, script='cp.dc_sign', anySide=True)
    m.npc('cp_guard', 91, 7, 'coach', script='cp.gate_guard', facing='left')
    m.trigger(90, 10, 2, 1, 'cp.dc_first', once='s5c_dc_seen')
    m.sign(86, 9, script='cp.vents', anySide=True)
    m.spawn('dc_gate', 90, 11, facing='up')


# ============================================================================ the pass's interiors
def cascade_lodge():
    """PASS LODGE (18 x 11): the stove (heals; the heal point), the counter shop, Tess, a trucker, a ranger."""
    m = room('cascade_lodge', 18, 11, 'cabin', 'wood_b', 'cascade_pass', 'PASS LODGE', seed=501)
    m.props['onEnter'] = 'lodge.enter'
    m.stamp('wood_stove', 2, 1)
    m.sign(2, 2, script='lodge.stove', anySide=True)
    m.spawn('stove', 2, 3, facing='up')
    m.stamp('window', 5, 0)
    m.stamp('window', 11, 0)
    counter(m, 'shop', 13, 16, 4)
    m.npc('lodge_keeper', 14, 3, 'barista', script='lodge.keeper', facing='down')
    m.stamp('table', 6, 5)
    m.stamp('chair_n', 6, 7)
    m.stamp('chair_n', 7, 7)
    m.sign(6, 6, script='lodge.table', anySide=True)
    m.stamp('sofa', 10, 7)
    m.stamp('plant', 16, 7)
    rug(m, 'rug_red', 5, 3, 5, 1)
    m.npc('lodge_tess', 9, 5, 'tess', script='lodge.tess', facing='down', hideIfFlag='s5c_dock_open')
    m.npc('lodge_trucker', 11, 8, 'hiker', script='lodge.trucker', facing='up')
    m.npc('lodge_ranger', 3, 7, 'guard', script='lodge.ranger', facing='right', movement='look')
    m.npc('lodge_kid', 15, 8, 'girl', script='lodge.kid', facing='left', movement='wander', radius=1)
    m.stamp('clock', 9, 0)
    m.sign(9, 1, script='lodge.clock', anySide=True)
    mat(m, 8, 'cascade_pass', 'lodge_door', spawn='entrance')
    return m


def cascade_hydro():
    """SITKA DAM powerhouse (22 x 13): the turbine hall (lit, north) and the gallery under the dam (dark, south
    of the rail): the operator, Hydro Tech Ilka; a hidden Max Patch and a dead turbine's nameplate in the dark."""
    m = room('cascade_hydro', 22, 13, 'station', 'station', 'cascade_pass', 'SITKA DAM POWERHOUSE', seed=502)
    m.props['onEnter'] = 'hydro.enter'
    m.props['ambience'] = 'station'
    z = m.zone(1, 7, 20, 5, 'THE GALLERY')
    z['props']['dark'] = True
    z['props']['lightRadius'] = 1
    m.zone(1, 2, 20, 5, 'TURBINE HALL')
    for x in (4, 10, 16):
        m.stamp('lab_core', x, 2)                # three turbine housings
        m.sign(x, 4, script='hydro.turbine', anySide=True)
        m.sign(x + 1, 4, script='hydro.turbine', anySide=True)
    m.stamp('oscilloscope', 7, 1)
    m.sign(7, 1, script='hydro.meter', anySide=True)
    m.sign(8, 1, script='hydro.meter', anySide=True)
    m.stamp('lab_console', 13, 1)
    m.sign(13, 2, script='hydro.console', anySide=True)
    m.sign(14, 2, script='hydro.console', anySide=True)
    # the rail between the hall and the gallery (a gap in it at x 2 and x 19)
    for x in range(1, 21):
        if x in (2, 19):
            continue
        m.tile('detail', x, 6, 'rope_m')
    m.npc('hydro_op', 12, 5, 'elder', script='hydro.operator', facing='down')
    m.npc('hydro_ilka', 18, 4, 'engineer', script='hydro.ilka', facing='left', trainer='cp_hydro', sight=3)
    for (x, y) in ((5, 9), (9, 8), (13, 10), (17, 9)):
        m.stamp('boxes', x, y)
    m.tile('detail', 7, 10, 'grate_dark')
    m.tile('detail', 15, 8, 'grate_dark')
    m.sign(11, 8, script='hydro.plate', anySide=True)
    m.stamp('pedestal', 11, 8)
    m.item(19, 10, 'max_patch', 'item_hydro_gallery_patch', hidden=True)
    m.item(3, 10, 'heat_sink', 'item_hydro_gallery_sink', hidden=True)
    mat(m, 10, 'cascade_pass', 'hydro_door', spawn='entrance')
    return m


# ============================================================================ the data centre
def dc_room(id, w, h, name, seed, theme='datacentre', floor='raised'):
    m = room(id, w, h, theme, floor, 'data_centre', name, seed=seed)
    m.props['onEnterEarly'] = 'cdc.early'
    m.props['onEnter'] = 'cdc.enter'
    m.props['ambience'] = 'station'
    return m


def mat(m, x, to_map, to_spawn, spawn='south'):
    """The exit mat in the south wall at column x (and the arrival spawn on it)."""
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', x, m.h - 2, 'mat_exit_red')
    m.set('ground', x, m.h - 1, first + wl['rim_door_gap'])
    m.warp(x, m.h - 2, to_map, to_spawn, facing='down', sfx='exit')
    m.spawn(spawn, x, m.h - 2, facing='up')


def north_door(m, x, to_map, to_spawn, spawn, gate=None, width=2):
    """A door in the north wall (columns x..x+width-1): the doorway (row 2) warps on; an optional kit gate (open while
    var `gate`) on row 3; arrivals stand on row 4 facing down."""
    for i in range(width):
        m.stamp('door_inner', x + i, 0)
        m.warp(x + i, 2, to_map, to_spawn, facing='up', sfx='door')
    if gate:
        m.obj('door', x, 3, width, 1, name=gate, id=gate, when='var:%s' % gate)
    m.spawn(spawn, x, 4, facing='down')


def trays(m, cells):
    """Overhead cable trays (the over layer; walkable under) along `cells`, joined by connection."""
    cs = set(cells)
    ts, first = m.ts('interior')
    by = ts.cat['autotiles']['cable_tray']['byConnection']
    for (x, y) in cs:
        c = ''.join(d for d, dx, dy in (('n', 0, -1), ('e', 1, 0), ('s', 0, 1), ('w', -1, 0)) if (x + dx, y + dy) in cs)
        m.set('over', x, y, first + by[c])


def floor_band(m, x0, x1, y0, y1, name):
    """Repaint the ground of a block of floor (rows below the wall shadow only)."""
    for y in range(max(3, y0), y1 + 1):
        for x in range(x0, x1 + 1):
            m.tile('ground', x, y, name)


def signs(m, cells, script):
    for (x, y) in cells:
        m.sign(x, y, script=script, anySide=True)


def cdc_dock():
    """The loading dock (24 x 14): Scorewell's courier van backed in, pallets, the tape library, the night guard
    behind the desk; the badge door north (Tess opens it)."""
    m = dc_room('cdc_dock', 24, 14, 'LOADING DOCK', 511, theme='station', floor='station')
    mat(m, 12, 'cascade_pass', 'dc_door', spawn='entrance')
    north_door(m, 11, 'cdc_aisles', 'south', 'north', gate='dock_open')
    m.prop('cd_van', 2, 11, 'fx/truck', 3, 2, script='cdc.van')
    for (x, y) in ((6, 10), (6, 11), (7, 11), (18, 11), (19, 11), (20, 10), (21, 11)):
        m.stamp('boxes', x, y)
    signs(m, ((6, 10), (6, 11), (7, 11)), 'cdc.drives')
    m.stamp('lab_shelf', 2, 1)                   # the tape library
    m.stamp('lab_shelf', 4, 1)
    signs(m, ((2, 2), (3, 2), (4, 2), (5, 2)), 'cdc.tapes')
    m.stamp('leaderboard_wall', 15, 0)           # the dock's arrivals board
    signs(m, ((15, 1), (16, 1), (17, 1), (18, 1)), 'cdc.dock_board')
    counter(m, 'campus', 15, 19, 7)
    m.npc('cd_guard', 17, 6, 'guard', script='cdc.guard', facing='down')
    m.stamp('security_gate', 9, 5)
    m.sign(9, 6, script='cdc.scanner', anySide=True)
    m.npc('cd_wes', 7, 4, 'scholar', script='cdc.wes', facing='right', trainer='cd_tech_a', sight=3)
    m.npc('cd_ash', 20, 4, 'overfit_m', script='cdc.ash', facing='left', trainer='cd_grunt_a', sight=3)
    m.npc('cd_tess', 13, 10, 'tess', script='cdc.tess_dock', facing='up', showIfFlag='s5c_dock_open', hideIfFlag='s5c_tess_power')
    m.npc('cd_tess_end', 14, 9, 'tess', script='cdc.act_end', facing='down', showIfFlag='s5c_climax_done')
    m.npc('cd_yilong', 13, 5, 'yilong', script='cdc.yilong', facing='down', showIfFlag='s5c_dock_open')
    m.trigger(10, 11, 5, 1, 'cdc.dock_arrive', unlessFlag='s5c_dock_open')
    m.item(22, 12, 'big_patch', 'item_cdc_dock_patch', hidden=True)
    return m


# the aisles: rack rows A (fronts y 6, backs y 5) and B (fronts y 10, backs y 11), x 5..24; the cold aisle y 7..9;
# hot aisle A (north) y 2..4, hot aisle B (south) y 12..14; the containment doors at x 4; the vestibule x 1..3.
AISLE_X = (5, 24)
GAPS_A = (8, 14, 21)        # empty slots in row A (cells (x, 6))
GAPS_B = (11, 18)           # empty slots in row B (cells (x, 10))
PANELS = ((6, 8), (10, 8), (13, 8), (17, 8), (22, 8))


def cdc_aisles():
    """The cold aisle and the hot aisles (28 x 16). Two rack rows face each other across the cold aisle; their
    backs blow into the contained hot aisles. Five slots stand empty (GAPS_A, GAPS_B): hot air leaks back round
    through each into the cold aisle, the racks breathe it again, and the thermal interlock keeps the hot-aisle
    doors shut. Five blanking panels (blocks) stand in the cold aisle: push each into a slot (it drops in: a kit
    `gap` floor). The exit north is in hot aisle A."""
    m = dc_room('cdc_aisles', 28, 16, 'COLD AISLE', 512)
    mat(m, 2, 'cdc_dock', 'north')
    north_door(m, 22, 'cdc_power', 'south', 'north')
    x0, x1 = AISLE_X
    # rack rows: lab racks one unit wide (top in over); the backs are solid (invisible blockers under the tops)
    for x in range(x0, x1 + 1):
        if x not in GAPS_A:
            m.stamp('rack_cold_lit', x, 5)
        m.block(x, 5)
        if x not in GAPS_B:
            m.stamp('rack_hot_lit', x, 10)
            m.block(x, 10)
        m.block(x, 11)
    for x in range(x0, x1 + 1):
        if x not in GAPS_A:
            m.sign(x, 6, script='cdc.rack', anySide=True)
        if x not in GAPS_B:
            m.sign(x, 10, script='cdc.rack', anySide=True)
    for gx in GAPS_A:
        m.obj('floor', gx, 6, 1, 1, name='slot_a_%d' % gx, kind='gap', draw=False)
    for gx in GAPS_B:
        m.obj('floor', gx, 10, 1, 1, name='slot_b_%d' % gx, kind='gap', draw=False)
    for i, (x, y) in enumerate(PANELS):
        m.obj('block', x, y, name='panel_%d' % i, id='panel_%d' % i, kind='c', glyph='')
    # the containment walls at x 4 (hot aisle A rows 2..4, B rows 12..14) with doors; the east ends closed
    for y in (2, 3, 4, 5, 10, 11, 12, 13, 14):
        m.block(25, y)
        m.block(26, y)
    m.obj('door', 4, 2, 1, 3, name='hot_a', id='hot_a', when='var:aisles_ok')
    m.obj('door', 4, 12, 1, 3, name='hot_b', id='hot_b', when='var:aisles_ok')
    # the cooling unit (east end of the cold aisle) and the cold-aisle thermometer
    m.stamp('crac_unit', 25, 7)
    signs(m, ((25, 7), (25, 8)), 'cdc.crac')
    # the aisles' floors: blue vented tiles in the cold aisle, amber in the hot ones
    for x in range(4, 27):
        for y in (7, 8, 9):
            m.tile('ground', x, y, 'floor_raised_cold')
        for y in (3, 4, 12, 13, 14):
            if x >= 5:
                m.tile('ground', x, y, 'floor_raised_hot')
    m.stamp('clock', 2, 0)
    m.sign(2, 1, script='cdc.thermo', anySide=True)
    m.stamp('poster', 3, 0)
    m.obj('reset', 1, 9, name='aisles_reset')
    m.sign(3, 9, script='cdc.reset_sign', anySide=True)
    m.npc('cd_okafor', 2, 6, 'commuter_f', script='cdc.cooling_tech', facing='right', movement='look')
    m.npc('cd_mika', 3, 12, 'overfit_f', script='cdc.mika', facing='up', trainer='cd_grunt_b', sight=3)
    m.npc('cd_rowan', 14, 3, 'scholar', script='cdc.rowan', facing='left', trainer='cd_tech_b', sight=4)
    m.npc('cd_pip', 20, 13, 'overfit_m', script='cdc.pip', facing='left', trainer='cd_grunt_e', sight=3)
    m.item(24, 13, 'max_patch', 'item_cdc_hot_b_patch')
    m.item(6, 2, 'great_orb', 'item_cdc_hot_a_orb', hidden=True)
    return m


TRENCH = (5, 9)             # the power room's cable trench (gap x 5..9, rows 2..12)


def cdc_power():
    """The power room (24 x 14): the dam's feed (switchgear on the north wall), the UPS battery rows, a standby
    generator; Tess sets up her field kit here. West: the cable trench (gap) crossed on CHAIN RULE from (10,7) to
    (4,7), and Pod Zero's old door in the north wall at x 2..3."""
    m = dc_room('cdc_power', 24, 14, 'POWER ROOM', 513, floor='culvert')
    trays(m, [(x, 3) for x in range(10, 23)] + [(14, y) for y in range(4, 7)])   # feeders off the switchgear
    mat(m, 16, 'cdc_aisles', 'north')
    north_door(m, 15, 'cdc_network', 'south', 'north')
    north_door(m, 2, 'cdc_podzero', 'south', 'podzero')
    m.obj('floor', TRENCH[0], 2, TRENCH[1] - TRENCH[0] + 1, 11, name='trench', kind='gap')
    m.obj('anchor', 10, 7, name='pw_anchor_e', id='pw_anchor_e')
    m.obj('anchor', 4, 7, name='pw_anchor_w', id='pw_anchor_w')
    m.stamp('switchgear_on', 11, 1)              # the switchgear
    m.stamp('switchgear_on', 18, 1)
    m.stamp('switchgear_off', 21, 1)             # the spare section (racked out)
    signs(m, ((11, 2), (12, 2), (18, 2), (19, 2), (21, 2), (22, 2)), 'cdc.switchgear')
    for y in (5, 8, 11):
        for x in (19, 21):
            m.stamp('lab_shelf', x, y - 1)       # UPS batteries
    signs(m, ((19, 4), (20, 4), (21, 4), (22, 4), (19, 7), (20, 7), (21, 7), (22, 7)), 'cdc.ups')
    m.stamp('lab_core', 12, 8)                   # the standby generator
    signs(m, ((12, 9), (13, 9), (12, 10), (13, 10)), 'cdc.generator')
    m.npc('cd_abebe', 14, 5, 'engineer', script='cdc.electrician', facing='down', movement='look')
    m.npc('cd_ty', 18, 9, 'overfit_m', script='cdc.ty', facing='left', trainer='cd_grunt_c', sight=3)
    m.npc('cd_tess_power', 17, 7, 'tess', script='cdc.tess_power', facing='left', showIfFlag='s5c_tess_power', hideIfFlag='s5c_norm_here')
    m.sign(11, 12, script='cdc.cable_tray', anySide=True)
    m.tile('detail', 11, 12, 'grate_dark')
    m.sign(2, 11, script='cdc.cable_tray', anySide=True)
    m.tile('detail', 2, 11, 'grate_dark')
    m.item(1, 5, 'max_patch', 'item_cdc_trench_patch')
    m.item(3, 12, 'cache_berry', 'item_cdc_trench_berry', hidden=True)
    return m


def cdc_podzero():
    """Pod Zero (22 x 12): the hall Cascade opened with, in 2012; kept for parts, never relit. Dark (DILATE).
    A maze of dead racks; the door to the 2012 room in the north wall at x 18..19."""
    m = dc_room('cdc_podzero', 22, 12, 'POD ZERO', 514, theme='culvert', floor='culvert')
    m.props['dark'] = True
    m.props['lightRadius'] = 1
    m.props['music'] = 'legend_alexnet'
    mat(m, 2, 'cdc_power', 'podzero')
    north_door(m, 18, 'cdc_alexnet', 'south', 'north')
    racks = [(5, 2), (5, 3), (5, 4), (5, 5), (5, 6), (9, 5), (9, 6), (9, 7), (9, 8), (9, 9), (13, 2), (13, 3), (13, 4),
             (13, 5), (13, 6), (13, 7), (16, 5), (16, 6), (16, 7), (16, 8), (16, 9), (8, 2), (11, 9), (19, 8),
             (7, 9), (7, 10), (14, 9), (14, 10)]
    for (x, y) in racks:
        m.stamp('rack_cold_dark', x, y - 1)
        m.block(x, y)
    signs(m, ((5, 6), (13, 7), (16, 9), (9, 9)), 'pz.rack')
    m.stamp('statue_plaque', 3, 4)
    m.sign(3, 4, script='pz.plaque', anySide=True)
    m.sign(11, 3, script='cdc.cable_tray', anySide=True)
    m.tile('detail', 11, 3, 'grate_dark')
    m.sign(18, 10, script='cdc.cable_tray', anySide=True)
    m.tile('detail', 18, 10, 'grate_dark')
    for (x, y) in ((7, 9), (19, 3), (2, 2)):
        m.stamp('boxes', x, y)
    signs(m, ((7, 9), (19, 3)), 'pz.boxes')
    m.item(1, 7, 'max_patch', 'item_pz_patch', hidden=True)
    m.item(11, 7, 'great_orb', 'item_pz_orb', hidden=True)
    m.item(20, 10, 'lab_pin', 'item_pz_pin', hidden=True)
    m.item(15, 2, 'big_patch', 'item_pz_big_patch', hidden=True)
    return m


# the 2012 room: the four bays and the board (alexnet.ts mirrors these)
AX_BOARD = (6, 0, 12, 4)    # x, y, w, h (px drawn by alexnet.ts over the north wall and the floor below it)


def cdc_alexnet():
    """The 2012 room (24 x 15). North: the training board (alexnet.ts draws curves over x 6..17, rows 0..3). Four
    bays: DATA (west), CHIPS (east), ACTIVATION (the dial, south-west), DROPOUT (the switch, south-east); the TRAIN
    console (centre); the twin-GPU rig in the middle, where AlexNet sleeps."""
    m = dc_room('cdc_alexnet', 24, 15, 'THE 2012 ROOM', 515, theme='lab', floor='wood_a')
    m.props['music'] = 'legend_alexnet'
    m.props['onEnterEarly'] = 'ax.early'
    m.props['onEnter'] = 'ax.enter'
    mat(m, 12, 'cdc_podzero', 'north')
    # the board's wall: a dark panel (drawn) on the wall face; read from row 4
    for x in range(6, 18):
        m.block(x, 2)
        m.block(x, 3)
    signs(m, [(x, 3) for x in range(6, 18)], 'ax.board')
    # the bays
    m.stamp('boxes', 2, 6)                       # DATA: the small box
    m.stamp('shelf_3x2', 1, 8)                   # DATA: the big pallet (rows 8..9)
    signs(m, ((2, 6), (1, 9), (2, 9), (3, 9)), 'ax.data')
    m.stamp('terminal_free', 20, 5)              # CHIPS: the CPU tower
    m.stamp('server_glass', 20, 8)               # CHIPS: the GPUs
    signs(m, ((20, 6), (20, 9), (21, 9)), 'ax.chips')
    m.stamp('init_dial_mid', 3, 12)              # ACTIVATION: the dial
    signs(m, ((3, 12), (4, 12)), 'ax.activation')
    m.stamp('pause_lever_up', 20, 11)            # DROPOUT: the switch
    signs(m, ((20, 12),), 'ax.dropout')
    m.stamp('lab_console', 11, 5)                # TRAIN
    signs(m, ((11, 6), (12, 6)), 'ax.train')
    m.stamp('server_glass', 11, 9)               # the twin-GPU rig
    signs(m, ((11, 10), (12, 10)), 'ax.rig')
    m.stamp('statue_plaque', 16, 12)
    m.sign(16, 12, script='ax.plaque', anySide=True)
    m.stamp('statue_plaque', 7, 12)
    m.sign(7, 12, script='ax.notes', anySide=True)
    return m


ARRAYS = (3, 7, 17)         # the storage arrays (lab_core stamps at (x, 4); read from row 7)


def cdc_network():
    """The network core (24 x 14): fibre patch walls, three storage arrays full of copies of one file, the
    storage controller (Admin Latency), the egress board, the door north (its badge log needs free storage)."""
    m = dc_room('cdc_network', 24, 14, 'NETWORK CORE', 516)
    floor_band(m, 1, 22, 7, 8, 'floor_raised_cold')
    trays(m, [(x, 3) for x in range(1, 23)] + [(10, y) for y in range(4, 12)] + [(x, 11) for x in range(10, 20)])
    mat(m, 12, 'cdc_power', 'north')
    north_door(m, 11, 'cdc_ops', 'south', 'north', gate='net_ok')
    for x in ARRAYS:
        m.stamp('lab_core', x, 4)
        signs(m, ((x, 6), (x + 1, 6)), 'net.array')
    m.stamp('oscilloscope', 2, 1)
    m.stamp('oscilloscope', 7, 1)
    signs(m, ((2, 1), (3, 1), (7, 1), (8, 1)), 'net.patch')
    m.stamp('monitor_wall', 15, 0)               # the egress board
    signs(m, ((15, 1), (16, 1), (17, 1), (18, 1)), 'net.egress')
    m.stamp('terminal_free', 21, 8)              # the storage controller
    signs(m, ((21, 9),), 'net.controller')
    m.stamp('terminal_free', 9, 1)               # the door log
    m.sign(9, 2, script='net.door_log', anySide=True)
    for (x, y) in ((1, 11), (22, 12), (6, 11)):
        m.stamp('boxes', x, y)
    m.npc('cd_priti', 14, 9, 'engineer', script='net.engineer', facing='left', movement='look')
    m.npc('cd_latency', 20, 10, 'overfit_admin', script='net.latency', facing='left', trainer='cd_admin_a', sight=2)
    m.item(22, 11, 'max_patch', 'item_cdc_net_patch', hidden=True)
    return m


def cdc_ops():
    """The operations floor (26 x 16): three wall monitors, two rows of desks (Cascade's night shift), the ops
    lead; Norm arrives here. The compute hall's door north (opens once Norm is here)."""
    m = dc_room('cdc_ops', 26, 16, 'OPERATIONS FLOOR', 517, theme='conference', floor='conference')
    mat(m, 13, 'cdc_network', 'north')
    north_door(m, 12, 'cdc_hall', 'south', 'north', gate='ops_ok')
    for x in (2, 7, 17):
        m.stamp('monitor_wall', x, 0)
    signs(m, [(x, 1) for x in (2, 3, 4, 5)], 'ops.monitor_a')
    signs(m, [(x, 1) for x in (7, 8, 9, 10)], 'ops.monitor_b')
    signs(m, [(x, 1) for x in (17, 18, 19, 20)], 'ops.monitor_c')
    m.stamp('tv_terminal', 22, 1)
    signs(m, ((22, 1), (23, 1)), 'ops.tv')
    for (x, y) in ((3, 6), (8, 6), (16, 6), (3, 10), (8, 10), (16, 10), (20, 10)):
        m.stamp('desk_pc', x, y)                 # the night shift's desks
        signs(m, [c for c in ((x, y + 1), (x + 1, y + 1)) if c not in ((4, 7), (17, 11))], 'ops.desk')
    m.npc('ops_lead', 14, 9, 'woman', script='ops.lead', facing='down', movement='look')
    m.npc('ops_op_a', 4, 8, 'techie', script='ops.op_a', facing='up')
    m.npc('ops_op_b', 17, 12, 'commuter', script='ops.op_b', facing='up')
    m.npc('cd_imani', 22, 7, 'commuter_f', script='ops.imani', facing='left', trainer='cd_tech_c', sight=3)
    m.npc('cd_nova', 6, 13, 'overfit_f', script='ops.nova', facing='right', trainer='cd_grunt_d', sight=6)
    m.npc('ops_norm', 12, 6, 'norm', script='ops.norm', facing='up', showIfFlag='s5c_norm_here', hideIfFlag='s5c_hall_norm')
    m.npc('ops_tess', 14, 6, 'tess', script='ops.tess', facing='up', showIfFlag='s5c_norm_here', hideIfFlag='s5c_hall_norm')
    m.trigger(12, 13, 3, 1, 'ops.norm_arrives', ifFlag='s5c_net_ok', unlessFlag='s5c_norm_here')
    m.item(24, 14, 'big_patch', 'item_cdc_ops_patch', hidden=True)
    return m


# the compute hall: six pods (two server_glass modules each, 4 x 2), top-left corners (cascade.ts mirrors these)
PODS = {'A': (3, 6), 'B': (11, 6), 'C': (19, 6), 'D': (3, 11), 'E': (11, 11), 'F': (19, 11)}


def cdc_hall():
    """The compute hall (28 x 17): pods A-F, the scheduler board (north-west), the tenant console (north-east,
    Norm's key), the tenant audit camera (the EVAL light). The vault's cage door north (x 13..14) opens once the job
    is stopped for good."""
    m = dc_room('cdc_hall', 28, 17, 'COMPUTE HALL', 518)
    floor_band(m, 1, 26, 8, 10, 'floor_raised_cold')   # the cold aisle between the pod rows
    floor_band(m, 3, 22, 4, 5, 'floor_raised_hot')     # the pods' exhaust sides
    floor_band(m, 3, 22, 13, 13, 'floor_raised_hot')
    trays(m, [(x, 5) for x in range(3, 23)] + [(x, 10) for x in range(3, 23)] + [(23, y) for y in range(5, 11)])
    m.stamp('crac_unit', 1, 8)                   # the hall's cooling units
    m.stamp('crac_unit', 25, 8)
    signs(m, ((1, 8), (2, 8), (25, 8), (26, 8)), 'cdc.crac')
    mat(m, 14, 'cdc_ops', 'north')
    north_door(m, 13, 'cdc_vault', 'south', 'north', gate='vault_ok')
    m.stamp('vault_door_closed', 13, 0)          # cascade.ts swaps it open once the job is stopped
    for k, (x, y) in PODS.items():
        m.stamp('server_glass', x, y)
        m.stamp('server_glass', x + 2, y)
        signs(m, [(x + i, y + 1) for i in range(4)], 'hall.pod')
        for i in range(4):
            m.sign(x + i, y, script='hall.pod', anySide=True)
    m.stamp('monitor_wall', 2, 0)                # the scheduler board
    signs(m, [(x, 1) for x in (2, 3, 4, 5)], 'hall.board')
    m.stamp('lab_console', 22, 1)                # the tenant console
    signs(m, ((22, 2), (23, 2)), 'hall.console')
    m.stamp('camera_tripod', 25, 4)              # the tenant audit camera
    m.sign(25, 5, script='hall.camera', anySide=True)
    m.npc('hall_norm', 24, 3, 'norm', script='hall.norm', facing='left', showIfFlag='s5c_hall_norm', hideIfFlag='s5c_vault_norm')
    m.npc('hall_tess', 20, 4, 'tess', script='hall.tess', facing='down', showIfFlag='s5c_hall_norm', hideIfFlag='s5c_vault_norm')
    m.npc('cd_basil', 9, 9, 'scholar', script='hall.basil', facing='right', trainer='cd_tech_d', sight=4)
    m.trigger(13, 14, 3, 1, 'hall.arrive', ifFlag='s5c_norm_here', unlessFlag='s5c_hall_norm')
    m.item(26, 15, 'max_patch', 'item_cdc_hall_patch', hidden=True)
    m.item(1, 15, 'great_orb', 'item_cdc_hall_orb', hidden=True)
    return m


def cdc_vault():
    """The vault (20 x 14): the cage round the run's checkpoint writer (pod V), the vault console (where Proxy
    appears), the egress board (where the copies went), Admin Margin at the cage door."""
    m = dc_room('cdc_vault', 20, 14, 'THE VAULT', 519)
    m.props['music'] = 'data_centre'
    mat(m, 10, 'cdc_hall', 'north')
    floor_band(m, 1, 18, 2, 5, 'floor_raised_hot')    # inside the cage: the writer's exhaust
    floor_band(m, 1, 18, 7, 12, 'floor_raised_cold')
    for x in (2, 3, 4, 5, 14, 15, 16, 17):        # the checkpoint store's racks (base row 4)
        m.stamp('rack_hot_lit', x, 3)
        m.block(x, 4)
    signs(m, ((2, 4), (3, 4), (4, 4), (5, 4), (14, 4), (15, 4), (16, 4), (17, 4)), 'vault.pod')
    trays(m, [(x, 5) for x in range(2, 18)] + [(9, 4)])
    m.stamp('crac_unit', 1, 8)
    signs(m, ((1, 8), (2, 8)), 'cdc.crac')
    m.stamp('switchgear_on', 17, 8)
    signs(m, ((17, 8), (18, 8)), 'cdc.switchgear')
    m.stamp('server_glass', 8, 2)                # pod V: the checkpoint writer
    m.stamp('server_glass', 10, 2)
    signs(m, ((8, 3), (9, 3), (10, 3), (11, 3)), 'vault.pod')
    m.stamp('monitor_wall', 13, 0)               # the vault console's screen (Proxy appears on it)
    signs(m, ((13, 1), (14, 1), (15, 1), (16, 1)), 'vault.console')
    m.stamp('monitor_wall', 2, 0)                # the egress board
    signs(m, [(x, 1) for x in (2, 3, 4, 5)], 'vault.egress')
    # the cage: a rope line with a gap at x 9..10 (the cage door)
    for x in range(1, 19):
        if x in (9, 10):
            continue
        m.tile('detail', x, 6, 'rope_velvet_post' if x in (8, 11) else 'rope_velvet_m')
    m.npc('vault_margin', 11, 9, 'admin_margin', script='vault.margin', facing='left', trainer='cd_admin_b', sight=3)
    m.npc('vault_norm', 8, 10, 'norm', script='vault.norm', facing='up', showIfFlag='s5c_vault_norm')
    m.npc('vault_tess', 12, 10, 'tess', script='vault.tess', facing='up', showIfFlag='s5c_vault_norm')
    m.trigger(9, 5, 2, 1, 'vault.climax', unlessFlag='s5c_climax_done')
    m.item(18, 12, 'max_patch', 'item_cdc_vault_patch', hidden=True)
    return m


def build_all():
    return [cascade_pass(), cascade_lodge(), cascade_hydro(), cdc_dock(), cdc_aisles(), cdc_power(), cdc_podzero(),
            cdc_alexnet(), cdc_network(), cdc_ops(), cdc_hall(), cdc_vault()]
