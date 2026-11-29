"""SFO: the act break (CONTENT-S3C). The way in is the Bay crossing's terminal doors (routes3.py).

    sfo_terminal   check-in hall: the departures board (joke destinations), check-in desks, baggage claim,
                   and the security line: a rope switchback, then the walk-through detector (the only way
                   up to the concourse; it beeps).
    sfo_concourse  the long hall: two moving walkways (conveyor floors: east along rows 6-7, west along
                   rows 9-10) express past the trainers on the north walk; duty free; the Scorewell
                   lounge (heal); Team Overfit sparring at the lounge rope; Gate A1 at the east end.
    sfo_gate       Gate A1: Scorewell Labs' launch-day press event for Proxy. Director Norm, Engineer Tess,
                   the press (the EVAL light is the press cameras), the training console, the gate desk
                   (the Toronto flight: the end of Act 1). The jet-bridge stairs lead to the tarmac.
    sfo_tarmac     the apron: Scorewell's cargo plane (the training run is on its rack), Admin Margin
                   (the act-break boss) at the cargo gap, the loader's manual hold switch, the Toronto
                   airliner, the control tower, runway lights.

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
    m = room('sfo_terminal', 24, 16, 'terminal', 'terminal', 'station', 'SFO TERMINAL', seed=81)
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
    return m


# ============================================================================ the concourse
CC_W, CC_H = 34, 14


def sfo_concourse():
    m = room('sfo_concourse', CC_W, CC_H, 'terminal', 'terminal', 'station', 'SFO CONCOURSE', seed=83)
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
    m.item(32, 11, 'great_orb', 'item_sfo_concourse_orb')
    m.item(2, 11, 'big_patch', 'item_sfo_walkway_patch', hidden=True)
    m.item(13, 4, 'cache_berry', 'item_sfo_lounge_berry', hidden=True)
    return m


# ============================================================================ Gate A1: the press event
GT_W, GT_H = 20, 14
PROXY_AT = (9, 4)


def sfo_gate():
    m = room('sfo_gate', GT_W, GT_H, 'terminal', 'terminal_carpet', 'benchmark_corp', 'GATE A1', seed=85)
    m.props['onEnter'] = 'sfo.gate_enter'
    m.props['onEnterEarly'] = 'sfo.gate_early'
    S = m.stamp
    S('leaderboard_wall', 2, 0)
    S('door_inner', 17, 0)
    m.warp(17, 2, 'sfo_tarmac', 'stairs', facing='up', sfx='door')
    m.spawn('stairs', 16, 2, facing='down')
    S('tv', 13, 1)
    S('mascot_pedestal', 8, 3)               # Proxy on (9,4)
    S('terminal_free', 12, 3)                # the training console: base (12,4)
    S('plant_fig', 1, 2)
    S('plant_fig', 6, 2)
    counter(m, 'checkin', 14, 17, 10)        # the gate desk
    for x in (1, 4):
        S('gate_seats', x, 11)
    S('gate_seats', 8, 12)
    mat(m, 3, 'sfo_concourse', 'gate', 'teal')
    m.spawn('stage', 9, 6, facing='up')
    m.spawn('seat', 12, 12, facing='up')
    m.npc('gt_proxy', PROXY_AT[0], PROXY_AT[1], 'proxy', script='sfo.proxy', facing='left', noFace=True,
          evalScript='sfo.proxy_eval', evalFacing='down')
    m.npc('gt_norm', 7, 5, 'norm', script='sfo.norm', facing='down')
    m.npc('gt_tess', 12, 5, 'engineer', script='sfo.tess', facing='down')
    m.npc('gt_press_a', 7, 8, 'man', script='sfo.press_a', facing='up')
    m.npc('gt_press_b', 11, 8, 'woman', script='sfo.press_b', facing='up')
    m.npc('gt_press_c', 4, 7, 'commuter_f', script='sfo.press_c', facing='right', movement='look')
    m.npc('gt_agent', 15, 9, 'clerk', script='sfo.gate_agent', facing='down')
    m.npc('gt_yilong', 13, 12, 'yilong', script='sfo.yilong', facing='up', showIfFlag='sfo_cargo_gone', hideIfFlag='act1_complete')
    for x in (2, 3, 4, 5):
        m.sign(x, 1, script='sfo.gate_board')
    m.sign(12, 4, script='sfo.console', anySide=True)
    m.sign(13, 2, script='sfo.tv', anySide=True)
    m.sign(14, 2, script='sfo.tv', anySide=True)
    for (x, y) in ((8, 4), (10, 4)):
        m.sign(x, y, script='sfo.pedestal', anySide=True)
    signs(m, [(1, 11), (2, 11), (3, 11), (4, 11), (5, 11), (6, 11), (8, 12), (9, 12), (10, 12)], 'sfo.gate_seats')
    return m


# ============================================================================ the tarmac
TM_W, TM_H = 40, 26
CARGO = (24, 9)        # cargo_plane stamp (6x3): over row 9, base rows 10-11 (x 24..29)


def sfo_tarmac():
    props = {'name': 'SFO TARMAC', 'music': 'benchmark_corp', 'onEnter': 'sfo.tarmac_enter', 'onEnterEarly': 'sfo.tarmac_early'}
    m = MapDef('sfo_tarmac', TM_W, TM_H, tilesets=['exterior'], props=props)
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
    for y in range(7, 17):
        m.set('ground', 20, y, first + T['taxi_v'])
    m.set('ground', 20, 17, first + T['line_x'])
    for (x, y, n) in ((6, 15, 'num_1'), (31, 15, 'num_2')):
        m.set('ground', x, y, first + T[n])
    for x in range(30, 37):
        for y in range(7, 9):
            m.set('ground', x, y, first + T['hatch'])
    S = m.stamp
    S('terminal_facade', 2, 1)                # doors (8,5),(9,5)
    S('control_tower', 33, 0)                 # base rows 5-6 (x 33..35)
    S('airliner', 3, 9)                       # the Toronto flight: rows 9..13, solid rows 12-13
    S('jet_bridge', 13, 7)
    S('cargo_plane', *CARGO)                  # Scorewell's cargo plane
    S('fuel_truck', 15, 13)
    S('luggage_cart', 31, 11)
    S('luggage_cart', 22, 13)
    S('kiosk', 31, 13)                        # the loader's manual hold switch (base 31,14)
    S('windsock', 37, 18)
    for (x, y) in ((23, 12), (30, 12), (23, 9), (30, 9)):
        m.tile('detail', x, y, 'crate')
    m.zone(0, 0, TM_W, TM_H, 'SFO TARMAC', music='benchmark_corp')
    m.door(8, 5, 'sfo_gate', 'stairs', 'stairs')
    m.warp(9, 5, 'sfo_gate', 'stairs', facing='up')
    m.spawn('boss', 27, 15, facing='up')
    m.npc('tm_margin', 27, 13, 'overfit_admin', script='sfo.margin', facing='down', hideIfFlag='sfo_cargo_gone')
    m.npc('tm_grunt_a', 22, 11, 'overfit_m', script='sfo.ground_grunt', facing='right', hideIfFlag='sfo_cargo_gone')
    m.npc('tm_loader', 32, 14, 'engineer', script='sfo.loader', facing='left')
    m.npc('tm_marshal', 12, 15, 'guard', script='sfo.marshal', facing='down', movement='look')
    m.trigger(21, 15, 12, 1, 'sfo.margin_spot', unlessFlag='sfo_cargo_gone')
    m.sign(31, 14, script='sfo.hold_switch', anySide=True)
    for x in range(CARGO[0], CARGO[0] + 6):
        m.sign(x, CARGO[1] + 2, script='sfo.cargo_plane', anySide=True)
    for x in range(3, 13):
        m.sign(x, 13, script='sfo.airliner', anySide=True)
    m.sign(37, 19, script='sfo.windsock', anySide=True)
    m.sign(15, 14, script='sfo.fuel_truck', anySide=True)
    m.sign(16, 14, script='sfo.fuel_truck', anySide=True)
    m.sign(17, 14, script='sfo.fuel_truck', anySide=True)
    m.item(37, 23, 'max_patch', 'item_sfo_runway_patch', hidden=True)
    return m


def build_all():
    return [sfo_terminal(), sfo_concourse(), sfo_gate(), sfo_tarmac()]
