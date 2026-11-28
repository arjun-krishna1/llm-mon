"""Gym 1: the Gradient Gym in SoMa Node (STORY_BIBLE §5). Leader Rumelhart.

Maps (all built here, scripts in src/game/content/gym1.ts):
  gym1        lobby: gym guide, statues + badge-holder plaques, door to room 1
  gym1_r1     ROOM 1 "one node":  OUT = x * w                     (x nudgeable)
  gym1_r2     ROOM 2 "the chain": OUT = (a * w) + b                (a nudgeable)
  gym1_r3     ROOM 3 "the branch": OUT = x*k1 + x*k2 + c          (x feeds two paths)
  gym1_hall   the leader's hall (dais, Rumelhart); back door to the yard
  gym1_yard   the gym's garden: the BACKPROP ledge lesson, gate back to SoMa

Every room is its own map, so a room's red `reset` pad resets only that room. Doors
between rooms are puzzle `door` gates on the warp cell in front of a `door_inner`; they
open when the room's graph reads 0 and latch with a story flag (survive reset / reload).
The way back is always the exit mat at the bottom: no room can soft-lock.
"""
from mapdsl import MapDef, rect
from interiors import room, signs

NAVY = 'mat_exit_teal'


def mat(m, x, to_map, to_spawn, spawn='entrance'):
    """Exit mat on the bottom floor row (warp down to the previous room)."""
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    y = m.h - 2
    m.tile('detail', x, y, NAVY)
    m.set('ground', x, m.h - 1, first + wl['rim_door_gap'])
    m.warp(x, y, to_map, to_spawn, facing='down', sfx='exit')
    m.spawn(spawn, x, y, facing='up')


def back_door(m, x, to_map, to_spawn, gate=None, latch=None, spawn='from_next'):
    """A door in the back wall: door_inner on rows 0-1, warp on floor row 2 (optionally
    behind a puzzle gate), arrival spawn one row below."""
    m.stamp('door_inner', x, 0)
    m.warp(x, 2, to_map, to_spawn, facing='up', sfx='door')
    if gate:
        m.obj('door', x, 2, id=gate, when=gate.replace('_gate', '') + '.solved' if gate.endswith('_gate') else None,
              latch=latch)
    m.spawn(spawn, x, 3, facing='down')


def seating(m, x0, x1):
    for x in range(x0, x1 + 1):
        part = 's' if x0 == x1 else 'l' if x == x0 else 'r' if x == x1 else 'm'
        m.stamp('seating_gradient_' + part, x, 1)


def rope(m, x0, x1, y):
    for x in range(x0, x1 + 1):
        m.tile('detail', x, y, 'rope_l' if x == x0 else 'rope_r' if x == x1 else 'rope_m')


def node(m, id, x, y, op, graph, value=None, label=None, **kw):
    return m.obj('gnode', x, y, name=id, id=id, op=op, graph=graph, value=value, label=label, **kw)


def wire(m, a, b, x, y, points=None):
    return m.obj('wire', x, y, name='%s_%s' % (a, b), **{'from': a, 'to': b, 'points': points})


def gym_room(id, name, seed):
    m = room(id, 15, 12, 'gym_gradient', 'gym_gradient', 'gym', name, seed=seed)
    m.stamp('banner_gym_gradient', 5, 0)
    m.stamp('banner_gym_gradient', 9, 0)
    return m


# ----------------------------------------------------------------------------- lobby
def lobby():
    m = gym_room('gym1', 'GRADIENT GYM', 31)
    seating(m, 1, 4)
    seating(m, 10, 13)
    m.stamp('scoreboard', 2, 0)
    m.stamp('scoreboard', 11, 0)
    back_door(m, 7, 'gym1_r1', 'entrance', spawn='from_r1')
    # gold chalk arrows up the middle: the way in
    for y in range(4, 9):
        m.tile('ground', 7, y, 'inlay_arrow_n')
    # statues of the founders + plaques listing the badge holders
    m.stamp('gym_statue', 5, 7)
    m.stamp('gym_statue', 9, 7)
    m.stamp('statue_plaque', 4, 8)
    m.stamp('statue_plaque', 10, 8)
    rope(m, 1, 3, 6)
    rope(m, 11, 13, 6)
    m.stamp('trophy', 1, 9)
    m.stamp('plant', 13, 8)
    m.stamp('plant', 1, 4)
    m.stamp('plant', 13, 4)
    mat(m, 7, 'overworld', 'gym_door')
    m.npc('gym1_guide', 8, 9, 'engineer', script='gym1.guide', facing='left')
    signs(m, [(4, 8)], 'gym1.plaque_left')
    signs(m, [(10, 8)], 'gym1.plaque_right')
    signs(m, [(5, 8), (9, 8)], 'gym1.statue')
    signs(m, [(1, 9)], 'gym1.trophy')
    return m


# ----------------------------------------------------------------------------- room 1
def room1():
    """ONE NODE: OUT = x * w. x = 4, w = 2 -> OUT 8, dOUT/dx = +2: nudge x down to 0."""
    m = gym_room('gym1_r1', 'GRADIENT GYM 1', 33)
    m.stamp('chalkboard', 2, 0)
    seating(m, 11, 13)
    back_door(m, 7, 'gym1_r2', 'entrance', gate='g1_gate', latch='gym1_r1_open')
    m.obj('graph', 1, 2, id='g1', target=0, showGrad=True, onSolve='gym1.solved', solveFlag='gym1_r1_solved')
    node(m, 'x', 4, 7, 'input', 'g1', value=4, label='x', step=1, min=-9, max=9)
    node(m, 'w', 10, 7, 'const', 'g1', value=2, label='w')
    node(m, 'm', 7, 7, 'mul', 'g1')
    node(m, 'out', 7, 4, 'out', 'g1')
    wire(m, 'x', 'm', 4, 7)
    wire(m, 'w', 'm', 10, 7)
    wire(m, 'm', 'out', 7, 7)
    m.obj('reset', 12, 9, id='r1_reset')
    m.stamp('gym_statue', 1, 8)
    m.stamp('plant', 13, 3)
    mat(m, 7, 'gym1', 'from_r1')
    m.npc('gym1_linnea', 12, 6, 'ace_f', script='gym1.linnea', facing='left', sight=5, trainer='gym1_a')
    signs(m, [(2, 1), (3, 1), (4, 1)], 'gym1.board1')
    signs(m, [(1, 9)], 'gym1.statue_room')
    return m


# ----------------------------------------------------------------------------- room 2
def room2():
    """THE CHAIN: OUT = a*w + b. a = 4, w = -2, b = 2 -> OUT -6; dOUT/da = 1*1*w = -2:
    OUT must go UP, the slope is negative, so a goes DOWN (to 1)."""
    m = gym_room('gym1_r2', 'GRADIENT GYM 2', 35)
    m.stamp('chalkboard', 2, 0)
    seating(m, 11, 13)
    back_door(m, 7, 'gym1_r3', 'entrance', gate='g2_gate', latch='gym1_r2_open')
    m.obj('graph', 1, 2, id='g2', target=0, showGrad=True, onSolve='gym1.solved', solveFlag='gym1_r2_solved')
    node(m, 'a', 2, 6, 'input', 'g2', value=4, label='a', step=1, min=-9, max=9)
    node(m, 'w', 5, 9, 'const', 'g2', value=-2, label='w')
    node(m, 'm', 5, 6, 'mul', 'g2')
    node(m, 'b', 8, 9, 'const', 'g2', value=2, label='b')
    node(m, 's', 8, 6, 'add', 'g2')
    node(m, 'out', 11, 6, 'out', 'g2')
    wire(m, 'a', 'm', 2, 6)
    wire(m, 'w', 'm', 5, 9)
    wire(m, 'm', 's', 5, 6)
    wire(m, 'b', 's', 8, 9)
    wire(m, 's', 'out', 8, 6)
    # chalk arrows: start at OUT and walk back
    for x in (10, 7, 4):
        m.tile('ground', x, 4, 'inlay_arrow_w')
    m.obj('reset', 12, 9, id='r2_reset')
    m.stamp('gym_statue', 1, 8)
    mat(m, 7, 'gym1_r1', 'from_next')
    m.npc('gym1_paul', 13, 8, 'ace_m', script='gym1.paul', facing='left', sight=6, trainer='gym1_b')
    signs(m, [(2, 1), (3, 1), (4, 1)], 'gym1.board2')
    signs(m, [(1, 9)], 'gym1.statue_room')
    return m


# ----------------------------------------------------------------------------- room 3
def room3():
    """THE BRANCH: x feeds two paths. OUT = x*2 + x*(-3) + 5. x = 2 -> OUT 3.
    dOUT/dx = 2 + (-3) = -1 (the SUM of both paths): nudge x UP to 5.
    Trusting the top path alone (slope +2) says 'down', which makes it worse."""
    m = gym_room('gym1_r3', 'GRADIENT GYM 3', 37)
    m.stamp('chalkboard', 2, 0)
    seating(m, 9, 10)
    back_door(m, 12, 'gym1_hall', 'entrance', gate='g3_gate', latch='gym1_r3_open')
    m.obj('graph', 1, 2, id='g3', target=0, showGrad=True, onSolve='gym1.solved', solveFlag='gym1_r3_solved')
    node(m, 'x', 2, 6, 'input', 'g3', value=2, label='x', step=1, min=-9, max=9)
    node(m, 'k1', 3, 4, 'const', 'g3', value=2, label='k1')
    node(m, 'k2', 3, 8, 'const', 'g3', value=-3, label='k2')
    node(m, 'm1', 6, 4, 'mul', 'g3')
    node(m, 'm2', 6, 8, 'mul', 'g3')
    node(m, 's', 10, 6, 'add', 'g3')
    node(m, 'c', 12, 9, 'const', 'g3', value=5, label='c')
    node(m, 'out', 12, 6, 'out', 'g3')
    wire(m, 'x', 'm1', 2, 6, points='6,6')
    wire(m, 'x', 'm2', 2, 6, points='6,6')
    wire(m, 'k1', 'm1', 3, 4)
    wire(m, 'k2', 'm2', 3, 8)
    wire(m, 'm1', 's', 6, 4)
    wire(m, 'm2', 's', 6, 8)
    wire(m, 's', 'out', 10, 6)
    wire(m, 'c', 'out', 12, 9)
    m.obj('reset', 1, 10, id='r3_reset')
    m.stamp('plant', 13, 9)
    mat(m, 7, 'gym1_r2', 'from_next')
    m.npc('gym1_ronald', 9, 10, 'scholar', script='gym1.ronald', facing='up', sight=7, trainer='gym1_c')
    signs(m, [(2, 1), (3, 1), (4, 1)], 'gym1.board3')
    return m


# ----------------------------------------------------------------------------- leader hall
def hall():
    m = room('gym1_hall', 15, 14, 'gym_gradient', 'gym_gradient', 'gym', 'GRADIENT GYM', seed=39)
    seating(m, 1, 4)
    seating(m, 10, 11)
    m.stamp('banner_gym_gradient', 5, 0)
    m.stamp('banner_gym_gradient', 9, 0)
    m.stamp('chalkboard', 6, 0)
    m.stamp('gym_dais', 6, 2)
    for y in range(5, 12):
        m.tile('ground', 7, y, 'inlay_arrow_n')
    m.tile('ground', 4, 7, 'inlay_times')
    m.tile('ground', 10, 7, 'inlay_plus')
    m.stamp('gym_statue', 2, 8)
    m.stamp('gym_statue', 12, 8)
    m.stamp('trophy', 1, 5)
    m.stamp('trophy', 13, 5)
    rope(m, 1, 4, 11)
    rope(m, 10, 13, 11)
    # back door to the garden (the BACKPROP lesson)
    m.stamp('door_inner', 12, 0)
    m.warp(12, 2, 'gym1_yard', 'back_door', facing='down', sfx='door')
    m.spawn('back_door', 12, 3, facing='down')
    m.spawn('challenger', 7, 4, facing='up')
    mat(m, 7, 'gym1_r3', 'from_next')
    m.npc('rumelhart', 7, 2, 'leader_rumelhart', script='gym1.rumelhart', facing='down', hideIfFlag='gym1_yard')
    signs(m, [(6, 1), (7, 1), (8, 1)], 'gym1.board_hall')
    signs(m, [(1, 5), (13, 5)], 'gym1.trophy')
    return m


# ----------------------------------------------------------------------------- garden
def yard():
    """The gym's garden: a lawn terrace with a down-ledge. Rumelhart has you walk UP it."""
    D = 4                    # rows of extra forest at the top (8 tiles of padding all round)
    W, H = 30, 29
    m = MapDef('gym1_yard', W, H, tilesets=['exterior'],
               props={'name': 'GRADIENT GYM GARDEN', 'music': 'soma_node'})
    clear = rect(8, 4 + D, 21, 16 + D)
    rows = []
    for y in range(H):
        rows.append(''.join('.' if (x, y) in clear else 'T' for x in range(W)))

    def put(x, y, ch):
        y += D
        rows[y] = rows[y][:x] + ch + rows[y][x + 1:]
    # terrace (west): lawn rows 10-12, ledge row 13 (x 8..12); bushes close its east side
    for x in range(8, 13):
        put(x, 13, 'v')
    for x in range(14, 16):
        for y in range(10, 17):
            put(x, y, '=')
    for (x, y, ch) in ((9, 10, 'r'), (11, 11, 'y'), (8, 12, 'w'), (19, 12, 'p'), (20, 14, 'r'), (17, 15, 'y'),
                       (9, 15, 'w'), (19, 11, 'b'), (21, 10, 'b'), (8, 15, 'q'), (12, 15, 'u'),
                       (13, 10, 'q'), (13, 11, 'b'), (13, 12, 'q')):
        put(x, y, ch)
    legend = {'.': 'grass', 'T': 'forest', 'v': 'ledge', '=': ('area', 'path'),
              'r': ('tile', 'flower_red'), 'y': ('tile', 'flower_yellow'), 'w': ('tile', 'flower_white'),
              'p': ('tile', 'flower_pink'), 'b': ('tile', 'bush'), 'q': ('tile', 'bush_flower'), 'u': ('tile', 'stump')}
    m.paint(rows, legend)
    m.stamp('gym_gradient', 11, 4 + D)
    m.stamp('bench', 17, 13 + D)
    m.stamp('lamp', 16, 10 + D)
    m.tile('detail', 18, 10 + D, 'sign_wood')
    # hedge gate at the bottom: the way out to SoMa
    m.fence('hedge', {(x, 16 + D) for x in range(8, 22) if x not in (14, 15)})
    m.door(14, 9 + D, 'gym1_hall', 'back_door', 'back_door')
    m.warp(14, 16 + D, 'overworld', 'gym_door', facing='down')
    m.warp(15, 16 + D, 'overworld', 'gym_door', facing='down')
    m.spawn('lesson', 10, 14 + D, facing='up')
    m.sign(18, 10 + D, script='gym1.yard_sign', anySide=True)
    m.sign(17, 13 + D, script='gym1.yard_bench', anySide=True)
    m.sign(18, 13 + D, script='gym1.yard_bench', anySide=True)
    m.npc('rumelhart_yard', 11, 15 + D, 'leader_rumelhart', script='gym1.rumelhart_yard', facing='up',
          showIfFlag='gym1_yard')
    m.trigger(8, 12 + D, 5, 1, 'gym1.hopped', ifFlag='gym1_yard', unlessFlag='gym1_backprop_done')
    return m


def build_all():
    return [lobby(), room1(), room2(), room3(), hall(), yard()]
