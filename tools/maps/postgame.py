"""Stage 7 (CONTENT-S7A): the post-game's rooms. Scripts: src/game/content/markI.ts (the Mark I), transformerSky.ts (the
Needle's roof, the Transformer), turing.ts (the study), agi.ts (the room behind the AGI door), institute.ts (the debate hall),
postgame.ts (everything else). Flags: src/game/content/FLAGS.md (Stage 7a).

    pg_mark_i        THE MARK I: behind the sealed 1958 door in Victory Road's old workings (vr_side_b). A floor board of
                     5 x 5 raised cells (x 7..11, y 6..10: the plane the machine sorts), the photocell bank, the machine's
                     own dials (W1, W2, BIAS), a second panel for the hidden layer, and the machine's alcove (x 8..11,
                     y 1..4) where it wakes.
    pg_needle_stair  THE NEEDLE'S SERVICE STAIR: from the observation deck's roof door (sea_needle), a short climb.
    pg_needle_top    THE TOP OF THE NEEDLE: the glass floor (the sky under your feet), where the Transformer comes down.
    pg_turing        THE STUDY: behind the "T" door on the paused board (lb_throne). Books, a desk, two teleprinters.
    pg_agi           THE ROOM THAT OPENS IN ABOUT TWO YEARS: behind the round door on the paused board.
    pg_debate        THE DEBATE HALL: the institute's (ep_institute) north door. Two lecterns, benches, a board.
"""
from mapdsl import MapDef  # noqa: F401  (room() builds on it)
from interiors import room, signs, rug


def mat(m, x, to_map, to_spawn, spawn='entrance', color='mat_exit_violet'):
    """The exit mat in the south rim at column x (and the arrival spawn on it)."""
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    m.tile('detail', x, m.h - 2, color)
    m.set('ground', x, m.h - 1, first + wl['rim_door_gap'])
    m.warp(x, m.h - 2, to_map, to_spawn, facing='down', sfx='exit')
    m.spawn(spawn, x, m.h - 2, facing='up')


# ============================================================================ THE MARK I
BOARD = (7, 6)          # top-left cell of the 5 x 5 board (markI.ts BOARD)


def pg_mark_i():
    m = room('pg_mark_i', 20, 15, 'cave_deep', 'cave_deep', 'legend_mark_i', 'THE MARK I', seed=701)
    m.props['onEnterEarly'] = 'mk.early'
    m.props['travelArrival'] = 'entrance'     # entered by script (a door that opens when it says so)
    m.props['onEnter'] = 'mk.enter'
    bx, by = BOARD
    for y in range(by, by + 5):
        for x in range(bx, bx + 5):
            m.tile('ground', x, y, 'floor_raised' if (x + y) % 2 else 'floor_raised_alt')
    S = m.stamp
    S('switchgear_off', 2, 1)              # the photocell bank: twenty by twenty
    signs(m, [(2, 2), (3, 2)], 'mk.photocells')
    S('oscilloscope', 5, 0)
    signs(m, [(5, 1), (6, 1)], 'mk.scope')
    S('timber_frame', 9, 0)                # the alcove it sleeps in (it comes out over x 8..11, y 1..4)
    signs(m, [(9, 1), (10, 1)], 'mk.alcove')
    S('knob_panel', 13, 1)                 # its own dials: W1, W2, BIAS
    signs(m, [(13, 2), (14, 2)], 'mk.dials')
    S('knob_panel', 16, 1)                 # the hidden layer's panel (added later)
    signs(m, [(16, 2), (17, 2)], 'mk.hidden')
    S('workbench', 1, 10)
    signs(m, [(1, 10), (2, 10), (1, 11), (2, 11)], 'mk.bench')
    S('lectern', 4, 11)
    signs(m, [(4, 12)], 'mk.plaque')
    S('crystal_cluster', 16, 10)
    S('stalagmite_big', 18, 6)
    S('compute_rack', 17, 7)
    m.block(16, 10)
    m.block(17, 10)
    m.block(16, 11)
    m.block(17, 11)
    m.npc('mk_edda', 5, 7, 'elder_b', script='mk.edda', facing='right')
    mat(m, 10, 'vr_side_b', 'mark_i_door')
    return m


# ============================================================================ THE NEEDLE
def pg_needle_stair():
    m = room('pg_needle_stair', 10, 13, 'terminal', 'terminal', 'needle_ascent', 'THE NEEDLE: SERVICE STAIR', seed=702)
    m.props['travelArrival'] = 'entrance'     # entered by script (the roof door)
    m.props['onEnter'] = 'nd.stair_enter'
    S = m.stamp
    S('stairs_up_tower', 4, 0)
    m.warp(4, 1, 'pg_needle_top', 'stairs', facing='up', sfx='stairs')
    m.warp(5, 1, 'pg_needle_top', 'stairs', facing='up', sfx='stairs')
    m.spawn('top', 4, 2, facing='down')
    S('tower_window_high', 1, 0)
    S('tower_window_high', 7, 0)
    signs(m, [(1, 1), (2, 1), (7, 1), (8, 1)], 'nd.stair_window')
    # the landings: a zig-zag up the shaft
    for x in range(1, 7):
        S('boxes', x, 8)
    for x in range(3, 9):
        S('boxes', x, 5)
    signs(m, [(6, 8)], 'nd.stair_boxes')
    m.npc('nd_washer', 7, 9, 'jogger', script='nd.washer', facing='left')
    S('poster', 3, 0)
    m.sign(3, 1, script='nd.stair_sign')
    mat(m, 5, 'sea_needle', 'roof_door', color='mat_exit_teal')
    return m


def pg_needle_top():
    m = room('pg_needle_top', 18, 12, 'attention', 'starfield', 'needle_top', 'THE TOP OF THE NEEDLE', seed=703)
    m.props['weather'] = 'rain'                 # (the map's own weather: transformerSky.ts clears it once it is caught)
    m.props['onEnterEarly'] = 'nd.top_early'
    m.props['onEnter'] = 'nd.top_enter'
    S = m.stamp
    S('gallery_bench', 2, 8)
    S('gallery_bench', 14, 8)
    signs(m, [(2, 8), (3, 8), (14, 8), (15, 8)], 'nd.top_bench')
    S('globe', 15, 3)
    signs(m, [(15, 4)], 'nd.top_scope')
    # where it lands (x 7..10, y 2..4): kept clear; reaching the middle of the glass starts the first meeting; later ones
    # ask first, at the middle of the glass (STAGE7_CRITIQUE BUG-10: never an ambush on the way out with a hurt team)
    m.trigger(1, 6, 16, 1, 'nd.top_approach', unlessFlag='transformer_met', name='nd.approach')
    for x in range(7, 11):
        m.sign(x, 4, script='nd.top_glass', anySide=True)
    m.tile('detail', 9, m.h - 2, 'mat_exit_teal')
    ts, first = m.ts('interior')
    m.set('ground', 9, m.h - 1, first + ts.cat['walls']['attention']['rim_door_gap'])
    m.warp(9, m.h - 2, 'pg_needle_stair', 'top', facing='down', sfx='stairs')
    m.spawn('stairs', 9, m.h - 2, facing='up')
    return m


# ============================================================================ THE STUDY (Turing)
def pg_turing():
    m = room('pg_turing', 14, 11, 'library', 'library', 'turing_study', 'THE STUDY', seed=704)
    m.props['onEnterEarly'] = 'tu.early'
    m.props['travelArrival'] = 'entrance'     # entered by script (a door that opens when it says so)
    m.props['onEnter'] = 'tu.enter'
    S = m.stamp
    S('bookshelf', 1, 1)
    S('bookshelf', 3, 1)
    S('window', 5, 0)
    S('clock', 7, 0)
    S('chalkboard', 8, 0)
    S('bookshelf', 11, 1)
    signs(m, [(1, 2), (2, 2), (3, 2), (4, 2), (11, 2), (12, 2)], 'tu.books')
    signs(m, [(5, 1), (6, 1)], 'tu.window')
    signs(m, [(8, 1), (9, 1), (10, 1)], 'tu.chalkboard')
    m.sign(7, 1, script='tu.clock')
    rug(m, 'rug_red', 4, 5, 6, 3)
    # the imitation game: two teleprinters on the reading table, A on the left, B on the right
    S('reading_table', 5, 4)
    signs(m, [(5, 4), (6, 4), (7, 4), (5, 5), (7, 5)], 'tu.teleprinters')
    S('leather_chair', 6, 6)
    S('teacher_desk', 10, 5)
    signs(m, [(10, 5), (11, 5), (10, 6), (11, 6)], 'tu.desk')
    S('globe', 2, 6)
    signs(m, [(2, 7)], 'tu.globe')
    S('paper_lantern', 12, 7)
    S('plant', 1, 8)
    m.npc('tu_turing', 9, 7, 'turing', script='tu.turing', facing='left')
    mat(m, 7, 'lb_throne', 'turing_door', color='mat_exit_red')
    return m


# ============================================================================ THE ROOM THAT OPENS IN ABOUT TWO YEARS
def pg_agi():
    m = room('pg_agi', 16, 12, 'gym_embedding', 'starfield', 'agi_room', 'ABOUT TWO YEARS', seed=705)
    m.props['onEnterEarly'] = 'agi.early'
    m.props['travelArrival'] = 'entrance'     # entered by script (a door that opens when it says so)
    m.props['onEnter'] = 'agi.enter'
    # it is somewhere around x 6..9, y 1..3 (agi.ts spawns it); three visitors who do not agree
    m.npc('agi_scholar', 3, 6, 'scholar', script='agi.scholar', facing='right')
    m.npc('agi_engineer', 12, 6, 'engineer', script='agi.engineer', facing='left')
    m.npc('agi_kid', 8, 8, 'kid_scientist', script='agi.kid', facing='up')
    m.stamp('statue_plaque', 7, 9)
    m.sign(7, 9, script='agi.plaque', anySide=True)
    m.trigger(1, 5, 14, 1, 'agi.approach', unlessFlag='agi_met', name='agi.approach')
    mat(m, 8, 'lb_throne', 'agi_door', color='mat_exit_violet')
    return m


# ============================================================================ THE DEBATE HALL
def pg_debate():
    m = room('pg_debate', 16, 12, 'conference', 'conference', 'debate_hall', 'THE DEBATE HALL', seed=706)
    m.props['onEnterEarly'] = 'db.early'
    m.props['travelArrival'] = 'entrance'     # entered by script (a door that opens when it says so)
    m.props['onEnter'] = 'db.enter'
    S = m.stamp
    S('seating_l', 1, 1)
    for x in range(2, 6):
        S('seating_m', x, 1)
    S('seating_r', 6, 1)
    S('whiteboard', 9, 0)
    signs(m, [(9, 1), (10, 1)], 'db.board')
    S('seating_l', 12, 1)
    S('seating_m', 13, 1)
    S('seating_r', 14, 1)
    S('lectern', 4, 4)
    S('lectern', 11, 4)
    signs(m, [(4, 5)], 'db.lectern_a')
    signs(m, [(11, 5)], 'db.lectern_b')
    S('podium', 8, 3)
    signs(m, [(8, 4)], 'db.podium')
    for (x, y) in ((2, 8), (5, 8), (9, 8), (12, 8)):
        S('bench_row', x, y)
    m.npc('db_moderator', 7, 4, 'woman_d', script='db.moderator', facing='down')
    m.npc('db_vale', 5, 5, 'woman_c', script='db.vale', facing='down')
    m.npc('db_osei', 10, 5, 'man_d', script='db.osei', facing='down')
    m.npc('db_yilong', 13, 9, 'yilong', script='db.yilong', facing='up')
    m.npc('db_student', 3, 9, 'girl_b', script='db.student', facing='up', movement='look')
    mat(m, 8, 'ep_institute', 'debate_door', color='mat_exit_teal')
    return m


def build_all():
    return [pg_mark_i(), pg_needle_stair(), pg_needle_top(), pg_turing(), pg_agi(), pg_debate()]
