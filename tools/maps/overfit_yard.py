"""The Scorewell rail yard: Team Overfit's dungeon between the gyms (Stage 2 rework).

The Caltrain Line is gated at the yard (caltrain.py, row 100); the way on is through three sheds:

    yard_shed    PRACTICE SHED   the answer key works: 3 crates, 3 plates (5 pushes). Agent Lin.
    yard_test    TEST SHED       the SAME room, but the plates have moved. Team Overfit pushed the
                                 crates onto the painted X's where the key says the plates are (the
                                 room starts in that state, middle crate already on its plate); the
                                 gate stays shut. Generalise: put crates on the plates, wherever they
                                 are (10 pushes). Kai ("Hound v1.4", retrained on your battle), Sol.
    yard_office  DATA SHED       Bree, then Admin Tally (mini-boss) behind his desk row; Yilong drops
                                 in; Tally's Red Team Report; the yard engineer's free lesson
                                 (Regularize / Fact Check); the exit mat out onto the line south of
                                 the yard gate.

Both puzzle rooms share one layout (puzzle grid x 1..13, y 4..9). Crate pillars are `boxes`.
Every push sequence was checked with a Sokoban solver (scratch, see the rework report):
practice 5 pushes, test 10 pushes from its start state (15 from the practice start). A reset pad
(12,9) restores the room's start state; the two corner cells of the entry row hold NPCs and are
never needed. The gates latch (flags yard_practice_open / yard_test_open), and also open from the
far side so nobody arriving the other way is shut in.

Scripts: src/game/content/overfitYard.ts.
"""
from mapdsl import MapDef  # noqa: F401  (room() builds MapDefs)
from interiors import room, signs

# puzzle grid, rows y = 4..9 (x = 1..13): '#' pillar of boxes, '.' floor
GRID = [
    '....#...#....',
    '....#...#....',
    '.............',
    '.##.......##.',
    '.....#.#.....',
    '.............',
]
PRACTICE = {'blocks': [(2, 5), (12, 5), (7, 7)], 'plates': [(3, 6), (11, 6), (7, 8)]}
TEST = {'blocks': [(3, 6), (11, 6), (7, 8)], 'plates': [(6, 4), (8, 4), (7, 8)], 'xs': [(3, 6), (11, 6)]}
GATE = (7, 3)
WARP = (7, 2)
BACK = (6, 2)        # arrival spawn on the back row (beside the warp, not on it)


def boxes(m, cells):
    for (x, y) in cells:
        m.stamp('boxes', x, y)


def shed(id, name, music, spec, gate_flag, gate_extra, to_north, north_spawn, to_south, south_spawn, seed):
    m = room(id, 15, 12, 'station', 'station', music, name, seed=seed)
    S = m.stamp
    S('whiteboard', 5, 0)
    S('door_inner', WARP[0], 0)
    S('poster', 9, 0)
    S('departure_board', 10, 0)
    # back row: a short landing (x 5..9) behind the gate
    boxes(m, [(x, 2) for x in range(1, 14) if not 5 <= x <= 9])
    boxes(m, [(x, 3) for x in range(1, 14) if x != GATE[0]])
    for j, row in enumerate(GRID):
        boxes(m, [(1 + i, 4 + j) for i, ch in enumerate(row) if ch == '#'])
    boxes(m, [(x, 10) for x in range(1, 14) if x != 7])
    for (x, y) in spec.get('xs', []):
        m.tile('ground', x, y, 'inlay_times')       # the answer key's painted X's
    for k, (x, y) in enumerate(spec['blocks']):
        m.obj('block', x, y, name='crate%d' % (k + 1), id='crate%d' % (k + 1), kind='a')
    for k, (x, y) in enumerate(spec['plates']):
        m.obj('switch', x, y, name='plate%d' % (k + 1), id='plate%d' % (k + 1), mode='weight')
    m.obj('door', GATE[0], GATE[1], 1, 1, name='gate', id='gate',
          when='(plate1 & plate2 & plate3)' + gate_extra, latch=gate_flag,
          onOpen='yard.test_open' if id == 'yard_test' else None)
    m.obj('reset', 12, 9, name='reset', id='reset')
    m.warp(WARP[0], WARP[1], to_north, north_spawn, facing='up', sfx='door')
    m.spawn('from_north', BACK[0], BACK[1], facing='down')
    # the way back south: the exit mat on the bottom row
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', 7, 10, 'mat_exit_red')
    m.set('ground', 7, 11, first + wl['rim_door_gap'])
    m.warp(7, 10, to_south, south_spawn, facing='down', sfx='exit')
    m.spawn('entrance', 7, 10, facing='up')
    return m


def yard_shed():
    m = shed('yard_shed', 'PRACTICE SHED', 'overfit_encounter', PRACTICE, 'yard_practice_open', ' | flag:yard_test_open',
             'yard_test', 'entrance', 'caltrain_line', 'yard_door', seed=61)
    m.props['onEnter'] = 'yard.shed_enter'
    for x in (6, 8):
        m.sign(x, 10, script='yard.answer_key', anySide=True)
    m.sign(5, 1, script='yard.whiteboard')
    m.sign(6, 1, script='yard.whiteboard')
    m.sign(9, 10, script='yard.departures', anySide=True)
    # trainers here never walk up (they would end up standing in the puzzle): a trigger calls them out
    m.npc('yd_lin', 1, 9, 'overfit_f', script='yard.lin', facing='right')
    m.trigger(2, 9, 3, 1, 'yard.lin_spot', unlessFlag='trainer_overfit_yard_1_defeated')
    m.npc('yd_clerk', 13, 9, 'engineer', script='yard.clerk', facing='left', movement='look')
    return m


def yard_test():
    m = shed('yard_test', 'TEST SHED', 'overfit_encounter', TEST, 'yard_test_open', ' | flag:yard_cleared',
             'yard_office', 'from_test', 'yard_shed', 'from_north', seed=63)
    m.props['onEnter'] = 'yard.test_enter'
    for x in (6, 8):
        m.sign(x, 10, script='yard.answer_key_test', anySide=True)
    m.sign(5, 1, script='yard.whiteboard_test')
    m.sign(6, 1, script='yard.whiteboard_test')
    m.sign(9, 10, script='yard.test_poster', anySide=True)
    # Kai calls you out as you come in (yard.test_enter); Sol when you come near him
    m.npc('yd_kai', 1, 9, 'overfit_m', script='yard.kai', facing='right')
    m.npc('yd_sol', 13, 9, 'overfit_m', script='yard.sol', facing='left')
    m.trigger(10, 9, 3, 1, 'yard.sol_spot', unlessFlag='trainer_overfit_yard_2_defeated')
    return m


def yard_office():
    m = room('yard_office', 15, 12, 'campus', 'campus', 'benchmark_corp', 'DATA SHED', seed=65)
    m.props['onEnter'] = 'yard.office_enter'
    S = m.stamp
    S('door_inner', 2, 0)
    S('leaderboard_wall', 4, 0)
    S('whiteboard_chart', 9, 0)
    S('poster_frame', 12, 0)
    # the desk row: Tally stands in its only gap (7,5)
    for x in range(1, 14):
        if x == 7:
            continue
        m.stamp('console' if x % 3 == 0 else 'boxes', x, 5)
    S('server_glass', 1, 7)
    S('plant', 12, 8)
    S('meeting_pod', 9, 7)
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', 7, 10, 'mat_exit_teal')
    m.set('ground', 7, 11, first + wl['rim_door_gap'])
    m.warp(7, 10, 'caltrain_line', 'yard_exit', facing='down', sfx='exit')
    m.spawn('entrance', 7, 10, facing='up')
    m.warp(2, 2, 'yard_test', 'from_north', facing='up', sfx='door')
    m.spawn('from_test', 3, 2, facing='down')
    m.npc('yd_bree', 11, 4, 'overfit_f', script='yard.bree', facing='left', sight=4, trainer='overfit_grunt_2', sightScript='yard.bree')
    m.npc('yd_tally', 7, 5, 'overfit_admin', script='yard.tally', facing='up', hideIfFlag='trainer_overfit_admin_defeated')
    m.npc('yd_tally_side', 8, 6, 'overfit_admin', script='yard.tally', facing='left', showIfFlag='trainer_overfit_admin_defeated')
    m.npc('yd_engineer', 11, 9, 'techie_f', script='yard.engineer', facing='left', movement='look')
    for x in (4, 5, 6, 7):
        m.sign(x, 1, script='yard.office_board')
    m.sign(9, 1, script='yard.launch_board')
    m.sign(10, 1, script='yard.launch_board')
    m.sign(12, 1, script='yard.office_poster')
    signs(m, [(x, 5) for x in range(1, 14) if x != 7], 'yard.desks')
    signs(m, [(9, 8), (10, 8), (11, 8)], 'yard.pod')
    signs(m, [(1, 8), (2, 8)], 'yard.servers')
    return m


def build_all():
    return [yard_shed(), yard_test(), yard_office()]

