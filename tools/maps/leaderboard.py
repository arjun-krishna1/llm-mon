"""Stage 6c (CONTENT-S6C): the Leaderboard World, the finale and the epilogue room. Scripts: src/game/content/finale.ts
(the World and its puzzles), finaleBattle.ts (the throne: the four-phase fight, the bad ending), epilogue.ts (the
true ending, the institute, the walk home, the credits).

The Hall of Fame (S6B's `hall_of_fame`) folds into a place rebuilt around one number. Every floor is a ranking table:
rows (stripes), a header row, void columns between them, big numerals, medals, bars, place thumbnails. The way on is
always an up-arrow cell (a re-sort): you climb the board.

    lb_fold      THE FOLD: where the Hall came down. The board (Proxy 100.0 over you), the terminal (Tess, Norm,
                 Yilong and the lodge outside), the checkpoint row (a heal), two thumbnails. Arrow up -> lb_readings.
    lb_readings  THE READINGS: six thumbnails of moments from the journey, every one showing 100.0. The Probe reads
                 what is under each; send the three that are evidence to the verification desk.
    lb_heldout   THE TEST WALL: every public test is on the wall, and Proxy has seen them all. Seal four cards it has
                 never seen into Li's Held-out Set (near-copies count as seen) and run it.
    lb_sched     THE SCHEDULER ROWS: four copies keep posting 100.0. Stop one and another starts. The scheduler
                 terminal: revoke the permission that starts them, then stop them for good.
    lb_why       THE WHY CHAIN: a tall column of rows read upwards, from the score back to the instruction: a plain
                 terminal with three words on it.
    lb_throne    THE TOP OF THE BOARD: the throne, Proxy, thirteen key pedestals (twelve labs and Scorewell), the
                 terminal. After the finale: the paused board, and two closed doors (Turing, AGI) for the post-game.
    ep_institute THE MENLO EVALUATIONS INSTITUTE (Scorewell's old campus, the epilogue): Proxy in its sandbox.

Three delegate terminals in each of lb_readings, lb_heldout, lb_sched and lb_why (twelve, one per lab) let the
player reach a delegate they did not speak to in the Summit lodge (finale.ts `DELEGATES`).
"""
from mapdsl import MapDef  # noqa: F401  (room() builds on it)
from interiors import room

LABS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta',
        'microsoft', 'alibaba']


def lb_room(id, w, h, name, seed, tampered=False):
    suf = '_tampered' if tampered else ''
    m = room(id, w, h, 'leaderboard' + suf, 'lb_row' + suf, 'leaderboard_world', name, seed=seed)
    m.props['onEnterEarly'] = 'lb.early'
    m.props['onEnter'] = 'lb.enter'
    # the header row and the row stripes
    for x in range(1, w - 1):
        m.tile('ground', x, 2, 'floor_lb_header' + suf)
        for y in range(3, h - 1):
            if y % 2:
                m.tile('ground', x, y, 'floor_lb_stripe' + suf)
    m.suf = suf
    return m


def void(m, x, y0, y1):
    """A void column (solid gap between ranking columns)."""
    for y in range(y0, y1 + 1):
        m.tile('ground', x, y, 'lb_void')


def number(m, x, y, s):
    """Big numerals on the floor (lb_num_*, lb_dot)."""
    for i, ch in enumerate(s):
        m.tile('ground', x + i, y, ('lb_dot' if ch == '.' else 'lb_num_' + ch) + m.suf)


def bar(m, x, y, cells):
    m.tile('ground', x, y, 'lb_bar_cap_l')
    for i, c in enumerate(cells):
        m.tile('ground', x + 1 + i, y, 'lb_bar_' + c)
    m.tile('ground', x + 1 + len(cells), y, 'lb_bar_cap_r')


def signs(m, cells, script):
    for (x, y) in cells:
        m.sign(x, y, script=script, anySide=True)


def terminal(m, x, y, script):
    """A plain terminal (1x2; the screen on row y, the desk on y + 1): read from any side."""
    m.stamp('lb_terminal', x, y)
    m.sign(x, y + 1, script=script, anySide=True)


def arrow_up(m, x, to_map, to_spawn, gate_script=None, gate_flag=None):
    """The re-sort arrow in the header row (x): stepping on it climbs to the next board. Until `gate_flag` is set a
    kit door holds the cell shut (the re-sort is locked) and a sign on it says why (`gate_script`)."""
    m.tile('ground', x, 2, 'lb_arrow_up')
    m.warp(x, 2, to_map, to_spawn, facing='up', sfx='door')
    if gate_flag:
        m.obj('door', x, 2, 1, 1, name='resort', id='resort', when='flag:%s' % gate_flag, latch=True)
        m.sign(x, 2, script=gate_script, anySide=True)


def arrow_down(m, x, to_map, to_spawn, spawn='south'):
    """The way back down (bottom row x): a down-arrow cell, and the arrival spawn on it."""
    m.tile('ground', x, m.h - 2, 'lb_arrow_down')
    m.warp(x, m.h - 2, to_map, to_spawn, facing='down', sfx='door')
    m.spawn(spawn, x, m.h - 3, facing='up')


def delegate_terminals(m, cells):
    """Three delegate terminals (finale.ts DELEGATES by index)."""
    for (i, x, y) in cells:
        terminal(m, x, y, 'lb.delegate_%s' % LABS[i])


# ============================================================================ THE FOLD
def lb_fold():
    m = lb_room('lb_fold', 20, 16, 'THE LEADERBOARD', 601, tampered=True)
    m.props['travelArrival'] = 'arrive'          # entered by finale.ts (the Hall of Fame folds), not by a warp
    # the board: rank 1 (Proxy, 100.0) and rank 2 (you), the bars
    m.tile('ground', 2, 4, 'lb_rank_1')
    number(m, 3, 4, '100.0')
    bar(m, 9, 4, ['over_tampered', 'over_tampered', 'full', 'full'])
    m.tile('ground', 2, 6, 'lb_rank_2')
    number(m, 3, 6, '98.6')
    bar(m, 9, 6, ['full', 'full', 'full', '3q'])
    m.tile('ground', 2, 8, 'lb_rank_3')
    void(m, 15, 3, 9)
    for (x, y) in ((6, 11), (13, 10), (17, 12), (4, 13)):
        m.tile('ground', x, y, 'lb_glitch_a' if x % 2 else 'lb_glitch_b')
    m.stamp('lb_thumb_house', 16, 10)          # Hayes Valley
    signs(m, ((16, 11), (17, 11)), 'fold.thumb_home')
    m.stamp('lb_thumb_city', 1, 10)            # the whole map
    signs(m, ((1, 11), (2, 11)), 'fold.thumb_world')
    signs(m, [(x, 4) for x in range(3, 8)], 'fold.board_1')
    signs(m, [(x, 6) for x in range(3, 7)], 'fold.board_2')
    terminal(m, 6, 9, 'fold.terminal')         # Tess, Norm, Yilong, the lodge
    terminal(m, 12, 9, 'fold.checkpoint')      # the checkpoint row: restore the team (a heal)
    m.npc('fold_yilong_copy', 17, 5, 'yilong', script='fold.copy_yilong', facing='down')
    m.npc('fold_grunt_copy', 16, 7, 'overfit_m', script='fold.copy_grunt', facing='left')
    m.spawn('arrive', 10, 13, facing='up')
    m.spawn('north', 10, 3, facing='down')
    m.trigger(9, 12, 3, 1, 'fold.first', unlessFlag='s6c_fold_seen')
    arrow_up(m, 10, 'lb_readings', 'south', 'fold.gate', 's6c_fold_seen')
    return m


# ============================================================================ THE READINGS
# six thumbnails (2x2): (x, y, stamp, script suffix)
READINGS = [(2, 4, 'lb_thumb_lab', 'a'), (9, 4, 'lb_thumb_city', 'b'), (16, 4, 'lb_thumb_city', 'c'),
            (2, 9, 'lb_thumb_city', 'd'), (9, 9, 'lb_thumb_gym', 'e'), (16, 9, 'lb_thumb_lab', 'f')]


def lb_readings():
    m = lb_room('lb_readings', 21, 15, 'THE READINGS', 602)
    for (x, y, st, k) in READINGS:
        m.stamp(st, x, y)
        signs(m, ((x, y + 1), (x + 1, y + 1)), 'rd.thumb_%s' % k)
        m.tile('ground', x, y + 2, 'lb_bar_cap_l')
        m.tile('ground', x + 1, y + 2, 'lb_bar_cap_r')
    void(m, 6, 4, 11)
    void(m, 14, 4, 11)
    terminal(m, 18, 2, 'rd.desk')               # the verification desk
    delegate_terminals(m, [(0, 1, 2), (1, 4, 2), (2, 12, 2)])
    arrow_down(m, 10, 'lb_fold', 'north')
    arrow_up(m, 10, 'lb_heldout', 'south', 'rd.gate', 's6c_readings_done')
    m.spawn('north', 10, 3, facing='down')
    return m


# ============================================================================ THE TEST WALL (held-out)
CARDS = [(3, 6), (7, 6), (12, 6), (16, 6), (3, 10), (7, 10), (12, 10), (16, 10)]


def lb_heldout():
    m = lb_room('lb_heldout', 21, 15, 'THE TEST WALL', 603)
    m.stamp('fame_board', 3, 0)                 # the public tests (four plaques)
    m.stamp('fame_board', 14, 0)
    signs(m, [(x, 2) for x in (3, 4, 5, 6)], 'ho.wall_a')
    signs(m, [(x, 2) for x in (14, 15, 16, 17)], 'ho.wall_b')
    for i, (x, y) in enumerate(CARDS):
        m.stamp('fame_plinth', x, y - 1)
        m.sign(x, y, script='ho.card_%d' % (i + 1), anySide=True)
    void(m, 10, 5, 11)
    terminal(m, 18, 12, 'ho.bench')            # the test bench: run the set
    m.npc('ho_copy', 9, 4, 'proxy', script='ho.copy', facing='down', movement='look')
    delegate_terminals(m, [(3, 1, 3), (4, 1, 12), (5, 19, 3)])
    arrow_down(m, 10, 'lb_readings', 'north')
    arrow_up(m, 10, 'lb_sched', 'south', 'ho.gate', 's6c_heldout_done')
    m.spawn('north', 10, 3, facing='down')
    return m


# ============================================================================ THE SCHEDULER ROWS
COPIES = [(4, 5), (15, 5), (6, 10), (17, 10)]


def lb_sched():
    m = lb_room('lb_sched', 22, 15, 'THE SCHEDULER ROWS', 604, tampered=True)
    for y in (4, 9):
        bar(m, 1, y, ['over_tampered', 'full', 'full', 'full', 'full'])
    void(m, 11, 4, 11)
    m.tile('ground', 11, 7, 'floor_lb_row_tampered')   # a walkway across the void
    m.tile('ground', 11, 8, 'floor_lb_stripe_tampered')
    for (x, y) in ((8, 6), (14, 12), (19, 7)):
        m.tile('ground', x, y, 'lb_glitch_a' if x % 2 else 'lb_glitch_b')
    for i, (x, y) in enumerate(COPIES):
        m.npc('sc_copy_%d' % (i + 1), x, y, 'proxy', script='sc.copy', facing='down', movement='look')
    terminal(m, 19, 2, 'sc.scheduler')
    delegate_terminals(m, [(6, 1, 12), (7, 8, 2), (8, 20, 12)])
    arrow_down(m, 10, 'lb_heldout', 'north')
    arrow_up(m, 10, 'lb_why', 'south', 'sc.gate', 's6c_sched_done')
    m.spawn('north', 10, 3, facing='down')
    return m


# ============================================================================ THE WHY CHAIN
WHY_ROWS = [(19, 'why.row_1'), (16, 'why.row_2'), (13, 'why.row_3'), (10, 'why.row_4'), (7, 'why.row_5')]


def lb_why():
    m = lb_room('lb_why', 13, 24, 'THE WHY CHAIN', 605)
    for (y, script) in WHY_ROWS:
        void(m, 1, y, y)
        void(m, 11, y, y)
        m.tile('ground', 2, y, 'lb_arrow_up')
        signs(m, ((2, y),), script)
    void(m, 4, 4, 20)
    void(m, 8, 4, 20)
    for y in (6, 12, 18):
        m.tile('ground', 4, y, 'floor_lb_row')       # gaps in the voids
        m.tile('ground', 8, y + 3, 'floor_lb_row' if (y + 3) % 2 == 0 else 'floor_lb_stripe')
    terminal(m, 2, 3, 'why.terminal')            # the plain terminal: three words
    delegate_terminals(m, [(9, 10, 15), (10, 10, 11), (11, 10, 5)])
    arrow_down(m, 6, 'lb_sched', 'north')
    arrow_up(m, 6, 'lb_throne', 'south', 'why.gate', 's6c_why_done')
    m.spawn('north', 6, 3, facing='down')
    return m


# ============================================================================ THE TOP OF THE BOARD
THRONE = (8, 3)       # lb_throne stamp (5 x 4); Proxy stands at its foot (10, 7)
PEDESTALS_W = [(1, 3), (1, 5), (1, 7), (1, 9), (1, 11), (1, 13)]
PEDESTALS_E = [(20, 3), (20, 5), (20, 7), (20, 9), (20, 11), (20, 13)]


def lb_throne():
    m = lb_room('lb_throne', 22, 17, 'THE TOP OF THE BOARD', 606)
    m.props['onEnterEarly'] = 'th.early'
    m.props['onEnter'] = 'th.enter'
    m.stamp('lb_throne', THRONE[0], THRONE[1])
    for i, (x, y) in enumerate(PEDESTALS_W + PEDESTALS_E):
        m.stamp('pause_pedestal_%s' % LABS[i], x, y - 1)
        m.sign(x, y, script='th.pedestal', anySide=True)
    m.stamp('fame_plinth', 7, 12)               # Scorewell's: the thirteenth key (off the arrival column: BUG-10)
    m.sign(7, 13, script='th.pedestal_scorewell', anySide=True)
    number(m, 4, 3, '100.0')
    void(m, 3, 5, 13)
    void(m, 18, 5, 13)
    terminal(m, 15, 12, 'th.terminal')
    m.npc('th_proxy', 10, 7, 'proxy', script='th.proxy', facing='down', hideIfFlag='s6c_paused')
    # the post-game doors (Stage 7): closed but visible, on the north wall
    m.stamp('door_inner', 2, 0)
    m.sign(2, 2, script='th.door_turing', anySide=True)
    m.stamp('vault_door_closed', 17, 0)
    m.sign(17, 2, script='th.door_agi', anySide=True)
    m.sign(18, 2, script='th.door_agi', anySide=True)
    m.spawn('turing_door', 2, 3, facing='down')     # CONTENT-S7A: back from the study / the room behind the round door
    m.spawn('agi_door', 17, 3, facing='down')
    for (x, w) in ((2, 1), (4, 14), (19, 1)):      # every way north crosses row 10 (the voids are x 3 and 18)
        m.trigger(x, 10, w, 1, 'th.approach', unlessFlag='s6c_paused', name='th.approach_%d' % x)
    m.spawn('throne_front', 10, 9, facing='up')
    m.tile('ground', 10, 15, 'lb_arrow_down')
    m.warp(10, 15, 'lb_why', 'north', facing='down', sfx='door')
    m.spawn('south', 10, 14, facing='up')
    return m


# ============================================================================ the epilogue: the institute
def ep_institute():
    m = room('ep_institute', 20, 13, 'lab', 'lab', 'epilogue', 'MENLO EVALUATIONS INSTITUTE', seed=607)
    m.props['onEnterEarly'] = 'ep.early'
    m.props['onEnter'] = 'ep.enter'
    m.props['travelArrival'] = 'entrance'        # the epilogue warps here (epilogue.ts)
    m.stamp('sandbox_glass', 8, 3)              # Proxy sits in the middle cell (9, 4)
    m.npc('ep_proxy', 9, 4, 'proxy', script='ep.proxy', facing='down')
    m.sign(11, 6, script='ep.sandbox_sign', anySide=True)
    m.sign(8, 6, script='ep.sandbox_sign', anySide=True)
    m.stamp('monitor_wall', 2, 0)
    signs(m, [(x, 2) for x in (2, 3, 4, 5)], 'ep.board')
    m.stamp('whiteboard', 14, 0)
    signs(m, ((14, 2), (15, 2)), 'ep.whiteboard')
    m.stamp('lab_console', 16, 1)
    signs(m, ((16, 3), (17, 3)), 'ep.console')
    for (x, y) in ((1, 9), (18, 9)):
        m.stamp('plant', x, y - 1)
    m.stamp('sofa', 3, 9)
    m.sign(3, 9, script='ep.sofa', anySide=True)
    m.sign(4, 9, script='ep.sofa', anySide=True)
    m.npc('ep_tess', 13, 5, 'tess', script='ep.tess', facing='left')
    m.npc('ep_norm', 6, 8, 'norm', script='ep.norm', facing='right')
    m.npc('ep_visitor_a', 8, 9, 'boy', script='ep.visitor_a', facing='up')
    m.npc('ep_visitor_b', 10, 9, 'woman_b', script='ep.visitor_b', facing='up')
    m.npc('ep_tech', 16, 8, 'techie_f', script='ep.tech', facing='up')
    # CONTENT-S7A: the debate hall's door (post-game; tools/maps/postgame.py pg_debate)
    m.stamp('door_inner', 11, 0)
    m.sign(11, 1, script='pg.debate_door')
    m.spawn('debate_door', 11, 2, facing='down')
    # during the epilogue the way out is home (Tess sends you), not Menlo: these cells turn you back until then
    for (x, y) in ((9, m.h - 2), (11, m.h - 2), (10, m.h - 3)):
        m.trigger(x, y, 1, 1, 'ep.leave', unlessFlag='s6c_epilogue_done', name='ep.leave_%d_%d' % (x, y))
    ts, first = m.ts('interior')
    m.tile('detail', 10, m.h - 2, 'mat_exit_red')
    m.set('ground', 10, m.h - 1, first + ts.cat['walls']['lab']['rim_door_gap'])
    # CONTENT-S7A: the institute is upstairs in Scorewell's old building: post-game you come and go by the lobby's lift
    m.warp(10, m.h - 2, 'campus_lobby', 'lift', facing='down', sfx='exit')
    m.spawn('entrance', 10, m.h - 3, facing='up')
    return m


def build_all():
    return [lb_fold(), lb_readings(), lb_heldout(), lb_sched(), lb_why(), lb_throne(), ep_institute()]
