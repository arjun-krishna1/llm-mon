"""SFO: the act break (CONTENT-S3C; grown into a set piece by FIX-STORY3). The way in is the Bay
crossing's terminal doors (routes3.py).

    sfo_terminal      check-in hall: the departures board, check-in desks, baggage claim (the lost-luggage
                      quest starts at the carousel), the security switchback and the beeping detector up to
                      the concourse, and the BAGGAGE HALL door.
    sfo_baggage       (optional) the baggage hall behind the carousels: conveyor belts carry you one way;
                      the sorter switch turns the make-up belt round, the only way into the bag pocket.
    sfo_concourse     Concourse A: two moving walkways, duty free, the Scorewell lounge (heal), Juno at the
                      lounge rope; Gate A1 at the east end, Concourse B down the south stairs.
    sfo_concourse_b   Concourse B: the food court and the gates for everywhere else; two trainers, a gate
                      bench (heal); its east end comes up into Gate A1 from the side. (The route choice.)
    sfo_gate          Gate A1: the press event's stage: the window strip onto the apron with the Scorewell
                      freighter outside, the podium, two press cameras (the EVAL light), the balloon arch,
                      the training console, the gate desk (the Toronto flight: the end of Act 1).
    sfo_service       the airside service corridor behind the gate desk: the blast-door interlock (one real
                      puzzle: park both baggage carts in their bays), then the tarmac.
    sfo_tarmac        the apron: the wide-body freighter (the final training job is on its rack), Admin
                      Margin, the loader's HOLD switch, the Toronto airliner, the taxiway it leaves along.

Scripts: src/game/content/sfo.ts.
"""
from mapdsl import MapDef, h32
from interiors import room, counter, signs
from routes3 import LEGEND, Grid, conn_fill


def rope(m, cells):
    cells = set(cells)
    for (x, y) in cells:
        w_, e_ = (x - 1, y) in cells, (x + 1, y) in cells
        m.tile('detail', x, y, 'rope_m' if (w_ and e_) else 'rope_l' if e_ else 'rope_r' if w_ else 'rope_post')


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


def autotile9(m, name, x0, y0, x1, y1, layer='detail'):
    ts, first = m.ts('interior')
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            v = 'n' if y == y0 else 's' if y == y1 else ''
            hz = 'w' if x == x0 else 'e' if x == x1 else ''
            m.tile(layer, x, y, '%s_%s' % (name, (v + hz) or 'c'))


# ============================================================================ the check-in hall
def sfo_terminal():
    m = room('sfo_terminal', 24, 16, 'terminal', 'terminal', 'sfo', 'SFO TERMINAL', seed=81)
    m.props['ambience'] = 'station'
    m.props['onEnter'] = 'sfo.terminal_enter'
    S = m.stamp
    S('departure_board_sfo', 3, 0)
    S('stairs_up', 15, 0)                     # up to the concourse (behind security)
    counter(m, 'checkin', 2, 9, 5)
    autotile9(m, 'carousel', 2, 10, 7, 12)
    S('plant_fig', 1, 2)
    S('plant_fig', 10, 2)
    S('bench', 8, 13)
    # the security switchback (x 12..22): rope rows 3 (bar the gate's row), 6, 9, 12; rope column x 11
    ropes = {(x, 6) for x in range(12, 22)} | {(x, 9) for x in range(13, 23)} | {(x, 12) for x in range(12, 22)}
    ropes |= {(11, y) for y in range(2, 13)}
    ropes |= {(x, 3) for x in (12, 13, 14, 15, 20, 21, 22)}
    rope(m, ropes)
    S('security_gate', 16, 2)                 # the walk-through cell is (16,3)
    S('xray_scanner', 17, 2)                  # base row 3 solid (x 17..19)
    # the hall
    mat(m, 5, 'bay_crossing', 'terminal_door', 'teal', width=2)
    m.spawn('stairs', 15, 2, facing='down')
    m.warp(15, 1, 'sfo_concourse', 'stairs', facing='up', sfx='stairs')
    m.warp(16, 1, 'sfo_concourse', 'stairs', facing='up', sfx='stairs')
    m.npc('st_agent_a', 3, 4, 'woman', script='sfo.checkin', facing='down')
    m.npc('st_agent_b', 7, 4, 'man', script='sfo.checkin_b', facing='down')
    m.npc('st_officer', 21, 4, 'guard', script='sfo.officer', facing='left', movement='look')
    m.npc('st_queue_a', 14, 8, 'commuter', script='sfo.queue_a', facing='right')
    m.npc('st_queue_b', 20, 10, 'woman', script='sfo.queue_b', facing='left')
    m.npc('st_claim', 9, 11, 'elder', script='sfo.carousel_man', facing='left', movement='look')
    m.npc('st_overfit', 17, 13, 'overfit_f', script='sfo.precheck', facing='up', hideIfFlag='sfo_press_done')
    m.trigger(16, 3, 1, 1, 'sfo.detector')
    for x in range(3, 8):
        m.sign(x, 1, script='sfo.departures')
    signs(m, [(2, 11), (7, 11), (2, 10), (7, 10), (2, 12), (7, 12), (4, 12), (5, 12)], 'sfo.carousel')
    signs(m, [(17, 3), (18, 3), (19, 3)], 'sfo.xray')
    m.sign(12, 3, script='sfo.precheck_sign', anySide=True)
    m.sign(8, 13, script='sfo.hall_bench', anySide=True)
    m.sign(9, 13, script='sfo.hall_bench', anySide=True)
    m.item(1, 13, 'patch', 'item_sfo_lostbag', hidden=True)
    # the baggage hall, behind the carousels (FIX-STORY3)
    S('door_inner', 9, 0)
    m.warp(9, 2, 'sfo_baggage', 'south', facing='up', sfx='door')
    m.spawn('baggage', 9, 3, facing='down')
    m.sign(8, 1, script='sfo.baggage_sign')
    return m


# ============================================================================ the baggage hall (optional)
BG_W, BG_H = 26, 16
BG_SORTER = (12, 5)          # the sorter switch (north half)


def sfo_baggage():
    """Belts are one-way rivers. Row 9 runs WEST across the hall (step on anywhere and it carries you to
    the west end, x 1), so north and south only meet there; east of the up-belt (x 23..24) is plain floor. The up-belt (x 22) climbs to a landing at the
    top; from the landing the make-up belt (row 3) runs EAST, away from the bag pocket, until the sorter
    switch turns it WEST: then it carries you through the flaps into the pocket (the lost bag). The pocket
    drains down its own belt (x 4) onto row 8, the north half."""
    m = room('sfo_baggage', BG_W, BG_H, 'terminal', 'terminal', 'sfo', 'BAGGAGE HALL', seed=89)
    m.props['ambience'] = 'station'
    m.props['onEnter'] = 'sfo.baggage_enter'
    S = m.stamp
    cv_south = BG_H - 2
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', 4, cv_south, 'mat_exit_teal')
    m.set('ground', 4, BG_H - 1, first + wl['rim_door_gap'])
    m.warp(4, cv_south, 'sfo_terminal', 'baggage', facing='down', sfx='exit')
    m.spawn('south', 4, cv_south - 1, facing='up')
    # luggage racks (solid): the pocket's walls, the landing's walls, the lane walls
    racks = set()
    racks |= {(x, 2) for x in range(7, 22)} | {(x, 4) for x in range(7, 22)}       # the make-up lane (row 3)
    racks |= {(7, y) for y in (5, 6, 7)} | {(x, 7) for x in (1, 2, 3, 5, 6)}         # the pocket (x 1..6, rows 2..6)
    racks |= {(21, y) for y in range(5, 9)} | {(23, y) for y in range(4, 9)}         # the up-belt lane (x 22)
    racks |= {(x, 5) for x in range(9, 11)} | {(x, 12) for x in range(9, 14)}        # crates in the hall
    for (x, y) in racks:
        S('boxes', x, y)
    # the belts (procedural conveyor floors)
    for x in range(1, 22):
        m.obj('floor', x, 9, name='river_%d' % x, kind='conveyor', dir='left')
    for y in range(4, 11):
        m.obj('floor', 22, y, name='up_%d' % y, kind='conveyor', dir='up')
    for y in (5, 6, 7):                   # the pocket's drain: down through the rack gap onto row 8
        m.obj('floor', 4, y, name='drain_%d' % y, kind='conveyor', dir='down')
    for x in range(7, 22):
        m.obj('floor', x, 3, name='mk_e_%d' % x, kind='conveyor', dir='right', when='!bg_sorter')
        m.obj('floor', x, 3, name='mk_w_%d' % x, kind='conveyor', dir='left', when='bg_sorter')
    m.obj('switch', BG_SORTER[0], BG_SORTER[1], name='bg_sorter', id='bg_sorter', mode='toggle')
    m.sign(BG_SORTER[0], BG_SORTER[1] - 1, script='sfo.sorter_sign', anySide=True)
    S('boxes', BG_SORTER[0], BG_SORTER[1] - 1)
    # the landing at the top of the up-belt; the walk back down the east side (x 24)
    # the bag, in the pocket; signs and people
    m.sign(3, 3, script='sfo.lost_bag', anySide=True)
    S('satchel', 3, 3)
    S('xray_scanner', 15, 13)
    signs(m, [(15, 14), (16, 14), (17, 14)], 'sfo.bg_scanner')
    for x in (8, 14, 20):
        m.sign(x, 4, script='sfo.bg_crates', anySide=True)
    m.npc('bg_handler', 18, 11, 'engineer', script='sfo.handler', facing='left', sight=4, trainer='sfo_handler')
    m.npc('bg_odie', 6, 13, 'overfit_m', script='sfo.odie', facing='right', sight=3, trainer='sfo_grunt_b')
    m.item(24, 2, 'great_orb', 'item_sfo_landing_orb')
    m.item(1, 3, 'max_patch', 'item_sfo_pocket_patch', hidden=True)
    m.item(24, 14, 'cache_berry', 'item_sfo_hall_berry', hidden=True)
    return m


# ============================================================================ the concourse
CC_W, CC_H = 34, 14


def sfo_concourse():
    m = room('sfo_concourse', CC_W, CC_H, 'terminal', 'terminal', 'sfo', 'SFO CONCOURSE', seed=83)
    m.props['ambience'] = 'station'
    S = m.stamp
    ts, first = m.ts('interior')
    S('stairs_down', 1, 2)
    m.warp(1, 3, 'sfo_terminal', 'stairs', facing='down', sfx='stairs')
    m.warp(2, 3, 'sfo_terminal', 'stairs', facing='down', sfx='stairs')
    m.spawn('stairs', 2, 4, facing='right')
    S('dutyfree_shelf', 5, 1)
    S('dutyfree_shelf', 7, 1)
    S('dutyfree_shelf', 9, 1)
    S('departure_board_sfo', 24, 0)
    S('door_inner', 32, 0)
    m.warp(32, 2, 'sfo_gate', 'entrance', facing='up', sfx='door')
    m.spawn('gate', 31, 2, facing='down')
    # the Scorewell lounge (x 13..21, rows 2..4): carpet, a rope with a gap
    for y in range(2, 5):
        for x in range(13, 22):
            nm = 'floor_terminal_carpet' + ('_alt' if h32(x, y, 3) % 2 else '')
            m.tile('ground', x, y, nm + ('_shadow' if y == 2 else ''))
    S('espresso_machine', 14, 1)
    S('snack_wall', 19, 1)
    S('beanbag_gold', 16, 3)
    S('beanbag_blue', 18, 3)
    S('plant_fig', 21, 2)
    rope(m, {(x, 5) for x in range(12, 23)} | {(12, y) for y in (2, 4)} | {(22, y) for y in range(2, 5)})   # way in: (12,3)
    # the walkways: east (rows 6-7), the seat line (row 8), west (rows 9-10)
    for x in range(4, 30):
        for y in (6, 7):
            m.obj('floor', x, y, name='we_%d_%d' % (x, y), kind='conveyor', dir='right')
        for y in (9, 10):
            m.obj('floor', x, y, name='ww_%d_%d' % (x, y), kind='conveyor', dir='left')
    for x in range(3, 30, 3):
        S('gate_seats', x, 8)          # row 8 x 3..29; the ends x 1..2 and 30..32 are open
    S('gate_seats', 25, 3)
    S('gate_seats', 28, 3)
    m.npc('cc_pilot', 12, 11, 'ace_m', script='sfo.pilot', facing='right', sight=5, trainer='sfo_pilot')
    m.npc('cc_attendant', 26, 12, 'ace_f', script='sfo.attendant', facing='left', sight=5, trainer='sfo_attendant')
    m.npc('cc_traveler', 27, 4, 'vc', script='sfo.business', facing='left', sight=3, trainer='sfo_business')
    m.npc('cc_ov_f', 13, 2, 'overfit_m', script='sfo.lounge_grunt', facing='down', sight=1, trainer='sfo_grunt_a')
    m.npc('cc_host', 20, 4, 'barista', script='sfo.lounge_host', facing='left')
    m.spawn('lounge', 19, 4, facing='right')
    m.npc('cc_against', 5, 11, 'man', script='sfo.against', facing='right', movement='look')
    m.npc('cc_shop', 8, 3, 'clerk', script='sfo.dutyfree', facing='down')
    signs(m, [(5, 2), (6, 2), (7, 2), (9, 2), (10, 2)], 'sfo.dutyfree_shelf')
    for x in range(24, 29):
        m.sign(x, 1, script='sfo.departures')
    m.sign(14, 2, script='sfo.espresso', anySide=True)
    signs(m, [(19, 2), (20, 2)], 'sfo.snacks')
    signs(m, [(x, 8) for x in range(3, 30)], 'sfo.seats')
    signs(m, [(x, 3) for x in range(25, 31)], 'sfo.seats')
    # the stairs down to Concourse B (the other way to Gate A1)
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    for x in (17, 18):
        m.tile('detail', x, CC_H - 2, 'mat_exit_violet_l' if x == 17 else 'mat_exit_violet_r')
        m.set('ground', x, CC_H - 1, first + wl['rim_door_gap'])
        m.warp(x, CC_H - 2, 'sfo_concourse_b', 'west', facing='down', sfx='stairs')
    m.spawn('from_b', 17, CC_H - 3, facing='up')
    m.sign(16, CC_H - 2, script='sfo.b_sign', anySide=True)
    m.item(32, 11, 'great_orb', 'item_sfo_concourse_orb')
    m.item(2, 11, 'big_patch', 'item_sfo_walkway_patch', hidden=True)
    m.item(13, 4, 'cache_berry', 'item_sfo_lounge_berry', hidden=True)
    return m


# ============================================================================ Concourse B (the other way)
CB_W, CB_H = 30, 12


def sfo_concourse_b():
    """The food court and the gates for everywhere else. In from Concourse A's south stairs (west end);
    out at the east end into Gate A1 from the side. Two trainers, a bench that rests the team."""
    m = room('sfo_concourse_b', CB_W, CB_H, 'terminal', 'terminal', 'sfo', 'SFO CONCOURSE B', seed=87)
    m.props['ambience'] = 'station'
    S = m.stamp
    S('stairs_up', 1, 0)
    for x in (1, 2):
        m.warp(x, 1, 'sfo_concourse', 'from_b', facing='up', sfx='stairs')
    m.spawn('west', 2, 2, facing='down')
    S('departure_board_sfo', 6, 0)
    for x in range(6, 11):
        m.sign(x, 1, script='sfo.b_board')
    # the food court: tables, a noodle bar counter, a snack wall
    counter(m, 'checkin', 13, 17, 3)
    S('snack_wall', 19, 0)
    for (x, y) in ((13, 6), (17, 6), (13, 9), (17, 9), (21, 7)):
        S('table', x, y)
    S('plant_fig', 11, 2)
    S('plant_fig', 24, 2)
    for x in (4, 7):
        S('gate_seats', x, 9)
    S('bench', 25, 9)
    signs(m, [(25, 9), (26, 9)], 'sfo.b_bench')
    signs(m, [(x, 9) for x in range(4, 10)], 'sfo.seats')
    signs(m, [(13, 3), (14, 3), (15, 3), (16, 3), (17, 3)], 'sfo.noodles')
    m.npc('cb_cook', 15, 2, 'barista', script='sfo.cook', facing='down')
    m.npc('cb_chef', 11, 7, 'woman', script='sfo.chef', facing='right', sight=4, trainer='sfo_chef')
    m.npc('cb_student', 23, 5, 'ace_m', script='sfo.student', facing='down', sight=4, trainer='sfo_student')
    m.npc('cb_family', 6, 6, 'commuter_f', script='sfo.b_family', facing='right', movement='look')
    m.npc('cb_kid', 8, 7, 'boy', script='sfo.b_kid', facing='left', movement='wander', radius=1)
    # the way into Gate A1, through a side door at the east end
    S('door_inner', 28, 0)
    m.warp(28, 2, 'sfo_gate', 'from_b', facing='up', sfx='door')
    m.spawn('gate', 27, 2, facing='down')
    m.sign(27, 1, script='sfo.b_gate_sign')
    m.item(1, 10, 'great_orb', 'item_sfo_b_orb')
    m.item(20, 10, 'max_patch', 'item_sfo_b_hidden', hidden=True)
    return m


# ============================================================================ Gate A1: the press event
GT_W, GT_H = 24, 16
PROXY_AT = (11, 5)          # on the pedestal (stamp 3x2 at x 10..12, rows 4..5: Proxy stands on its middle)
WINDOW = (11, 3)            # where Proxy goes to stare at the freighter (under the plane window, x 9..12)


def sfo_gate():
    m = room('sfo_gate', GT_W, GT_H, 'terminal', 'terminal_carpet', 'sfo', 'GATE A1', seed=85)
    m.props['onEnter'] = 'sfo.gate_enter'
    m.props['onEnterEarly'] = 'sfo.gate_early'
    S = m.stamp
    # the window strip onto the apron (3 rows of wall), the freighter in the middle bay
    S('gate_window_l', 2, 0)
    for x in list(range(3, 9)) + list(range(13, 17)):
        S('gate_window_m', x, 0)
    S('gate_window_plane', 9, 0)
    S('gate_window_r', 17, 0)
    signs(m, [(x, 2) for x in range(3, 17)], 'sfo.window')
    S('tv_terminal', 19, 0)
    m.sign(19, 1, script='sfo.tv')
    m.sign(20, 1, script='sfo.tv')
    # the service corridor door behind the gate desk
    S('door_inner', 22, 0)
    m.warp(22, 2, 'sfo_service', 'gate', facing='up', sfx='door')
    m.spawn('stairs', 21, 2, facing='down')
    S('mascot_pedestal', 10, 4)                  # Proxy on (11,5)
    S('podium', 7, 5)                            # Norm's mic: over (7,5), base (7,6)
    S('terminal_free', 15, 5)                    # the training console: base (15,6)
    S('camera_tripod', 9, 9)                     # the press cameras, lenses north: bases (9,10), (13,10)
    S('camera_tripod', 13, 9)
    S('balloon_arch', 2, 6)                      # walk under x 3..4
    S('plant_fig', 1, 3)
    S('plant_fig', 18, 3)
    counter(m, 'checkin', 18, 21, 11)            # the gate desk
    for x in (2, 5):
        S('gate_seats', x, 13)
    S('gate_seats', 14, 14)
    mat(m, 3, 'sfo_concourse', 'gate', 'teal')    # from Concourse A
    m.spawn('from_b', 21, 13, facing='left')     # from Concourse B's side door (arrive by the desk)
    m.warp(22, 14, 'sfo_concourse_b', 'gate', facing='down', sfx='door')
    m.tile('detail', 22, 14, 'mat_exit_violet')
    m.spawn('stage', 11, 8, facing='up')
    m.spawn('seat', 12, 13, facing='up')
    m.npc('gt_proxy', PROXY_AT[0], PROXY_AT[1], 'proxy', script='sfo.proxy', facing='down', noFace=True,
          evalScript='sfo.proxy_eval', evalFacing='down')
    m.npc('gt_norm', 6, 6, 'norm', script='sfo.norm', facing='down')
    m.npc('gt_tess', 15, 7, 'engineer', script='sfo.tess', facing='down')
    m.npc('gt_press_a', 9, 11, 'man', script='sfo.press_a', facing='up')
    m.npc('gt_press_b', 13, 11, 'woman', script='sfo.press_b', facing='up')
    m.npc('gt_press_c', 6, 10, 'commuter_f', script='sfo.press_c', facing='right', movement='look')
    m.npc('gt_agent', 19, 10, 'clerk', script='sfo.gate_agent', facing='down')
    m.npc('gt_yilong', 16, 13, 'yilong', script='sfo.yilong', facing='left', showIfFlag='sfo_cargo_gone', hideIfFlag='act1_complete')
    m.sign(15, 6, script='sfo.console', anySide=True)
    for (x, y) in ((10, 5), (12, 5)):
        m.sign(x, y, script='sfo.pedestal', anySide=True)
    m.sign(7, 6, script='sfo.podium', anySide=True)
    for x in (9, 13):
        m.sign(x, 10, script='sfo.camera', anySide=True)
    signs(m, [(x, 13) for x in range(2, 8)] + [(x, 14) for x in range(14, 17)], 'sfo.gate_seats')
    return m


# ============================================================================ the airside service corridor
SV_W, SV_H = 24, 14
SV_OX, SV_OY = 7, 1          # the interlock bay's level origin (level row 1 = map row 2)
SV_LEVEL = [                  # B = baggage cart, P = cart bay (weight plate), D = blast door, # = container
    '############',
    '#####DD#####',
    '#...#..#...#',
    '#.B......B.#',
    '#..##..##..#',
    '#..#P..P#..#',
    '...........#',
    '############',
]


def sfo_service():
    """The interlock: the blast door to the apron opens only when both cart bays report a parked cart
    (no loose carts near the planes). Two carts, two bays, a few containers: push one cart along the top
    row and down into the middle, then sideways into its bay, then the other. Corners are traps: the reset
    pad by the entrance puts both carts back. A ramp mechanic watches the way in."""
    m = room('sfo_service', SV_W, SV_H, 'station', 'station', 'sfo', 'SERVICE CORRIDOR', seed=91)
    m.props['ambience'] = 'station'
    m.props['onEnter'] = 'sfo.service_enter'
    S = m.stamp
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    # from the gate: an exit mat bottom-left
    m.tile('detail', 3, SV_H - 2, 'mat_exit_teal')
    m.set('ground', 3, SV_H - 1, first + wl['rim_door_gap'])
    m.warp(3, SV_H - 2, 'sfo_gate', 'stairs', facing='down', sfx='exit')
    m.spawn('gate', 3, SV_H - 3, facing='up')
    carts, bays, door = [], [], []
    for ly, row in enumerate(SV_LEVEL):
        y = SV_OY + ly
        if y < 2:
            continue
        for lx, c in enumerate(row):
            x = SV_OX + lx
            if c == '#':
                S('boxes', x, y)
            elif c == 'B':
                carts.append((x, y))
            elif c == 'P':
                bays.append((x, y))
            elif c == 'D':
                door.append((x, y))
    for k, (x, y) in enumerate(carts):
        m.obj('block', x, y, name='cart%d' % (k + 1), id='cart%d' % (k + 1), kind='cart', glyph='')
    for k, (x, y) in enumerate(bays):
        m.obj('switch', x, y, name='bay%d' % (k + 1), id='bay%d' % (k + 1), mode='weight')
    (dx, dy) = door[0]
    m.obj('door', dx, dy, 2, 1, name='blast_door', id='blast_door', when='bay1 & bay2', latch='sfo_blast_open', onOpen='sfo.blast_open')
    S('door_inner', dx, 0)
    S('door_inner', dx + 1, 0)
    for x in (dx, dx + 1):            # the door cells themselves warp once the door is open
        m.warp(x, dy, 'sfo_tarmac', 'stairs', facing='up', sfx='door')
    m.spawn('tarmac', dx, 3, facing='down')
    m.sign(SV_OX, SV_OY + 7, script='sfo.interlock', anySide=True)   # on the bay's south wall, read from the corridor
    m.obj('reset', 5, 11, name='cart_reset', id='cart_reset')
    m.sign(4, 10, script='sfo.reset_sign', anySide=True)
    S('boxes', 4, 10)
    m.npc('sv_mechanic', 1, 7, 'hiker', script='sfo.mechanic', facing='right', sight=5, trainer='sfo_mechanic')
    m.item(21, 12, 'big_patch', 'item_sfo_service_patch')
    m.item(1, 2, 'cache_berry', 'item_sfo_service_berry', hidden=True)
    return m


# ============================================================================ the tarmac
TM_W, TM_H = 40, 26
FREIGHTER = (24, 6)    # freighter stamp (11x6, exterior2): over rows 6..9, solid base rows 10-11 (x 24..34)


def sfo_tarmac():
    props = {'name': 'SFO TARMAC', 'music': 'sfo', 'onEnter': 'sfo.tarmac_enter', 'onEnterEarly': 'sfo.tarmac_early'}
    m = MapDef('sfo_tarmac', TM_W, TM_H, tilesets=['exterior', 'exterior2'], props=props)
    G = Grid(TM_W, TM_H, '.')
    G.fill(1, 6, TM_W - 2, TM_H - 2, 'K')
    G.fill(0, 0, TM_W - 1, 0, 'c')
    G.fill(0, TM_H - 1, TM_W - 1, TM_H - 1, 'c')
    G.fill(0, 0, 0, TM_H - 1, 'c')
    G.fill(TM_W - 1, 0, TM_W - 1, TM_H - 1, 'c')
    m.paint(G.rows(), LEGEND)
    conn_fill(m, 'fence_chainlink', m.marks.get('c', []), 'detail')
    ts, first = m.ts('exterior')
    T = ts.cat['autotiles']['tarmac']
    for x in range(2, TM_W - 2):
        m.set('ground', x, 17, first + T['taxi_h'])
        m.set('ground', x, 22, first + T['line_h'])
        m.tile('ground', x, 20, ('runway_light_a', 'runway_light_b', 'runway_light_c')[x % 3])
    for y in range(12, 17):
        m.set('ground', 29, y, first + T['taxi_v'])
    m.set('ground', 29, 17, first + T['line_x'])
    for (x, y, n) in ((6, 15, 'num_1'), (31, 15, 'num_2')):
        m.set('ground', x, y, first + T[n])
    S = m.stamp
    S('terminal_facade', 2, 1)                # doors (8,5),(9,5)
    S('control_tower', 35, 0)                 # base rows 5-6 (x 35..37)
    S('airliner', 3, 9)                       # the Toronto flight: rows 9..13, solid rows 12-13
    S('jet_bridge', 13, 7)
    S('freighter_open', *FREIGHTER, tileset='exterior2')   # Scorewell's freighter, nose up, ramp down
    S('fuel_truck', 15, 13)
    S('luggage_cart', 21, 13)
    S('kiosk', 36, 12)                        # the loader's manual hold switch (base 36,13), clear of the taxi path
    S('windsock', 37, 18)
    for (x, y) in ((22, 11), (23, 12), (38, 11)):
        m.tile('detail', x, y, 'crate')
    m.zone(0, 0, TM_W, TM_H, 'SFO TARMAC', music='sfo')
    m.door(8, 5, 'sfo_service', 'tarmac', 'stairs')
    m.warp(9, 5, 'sfo_service', 'tarmac', facing='up')
    m.spawn('boss', 28, 14, facing='up')
    m.npc('tm_margin', 28, 12, 'admin_margin', script='sfo.margin', facing='down', hideIfFlag='sfo_cargo_gone')
    m.npc('tm_grunt_a', 22, 12, 'overfit_m', script='sfo.ground_grunt', facing='right', hideIfFlag='sfo_cargo_gone')
    m.npc('tm_loader', 37, 13, 'engineer', script='sfo.loader', facing='left')
    m.npc('tm_marshal', 12, 19, 'guard', script='sfo.marshal', facing='up', movement='look')
    m.trigger(21, 15, 12, 1, 'sfo.margin_spot', unlessFlag='sfo_cargo_gone')
    m.sign(36, 13, script='sfo.hold_switch', anySide=True)
    for x in range(FREIGHTER[0], FREIGHTER[0] + 11):
        m.sign(x, FREIGHTER[1] + 5, script='sfo.cargo_plane', anySide=True)
    for x in range(3, 13):
        m.sign(x, 13, script='sfo.airliner', anySide=True)
    m.sign(37, 19, script='sfo.windsock', anySide=True)
    for x in (15, 16, 17):
        m.sign(x, 14, script='sfo.fuel_truck', anySide=True)
    m.item(37, 23, 'max_patch', 'item_sfo_runway_patch', hidden=True)
    return m


def build_all():
    return [sfo_terminal(), sfo_baggage(), sfo_concourse(), sfo_concourse_b(), sfo_gate(), sfo_service(), sfo_tarmac()]
