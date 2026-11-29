"""Gym 1: the Gradient Gym in SoMa Node (STORY_BIBLE §5). Leader Rumelhart.

Maps (all built here, scripts in src/game/content/gym1.ts):
  gym1        lobby: gym guide, statues + badge-holder plaques, door to room 1
  gym1_r1     ROOM 1 "one step":  LOSS = (x * w)^2                 (x steppable)
  gym1_r2     ROOM 2 "the chain": LOSS = (a * w + b)^2             (a and w steppable)
  gym1_r3     ROOM 3 "the branch": LOSS = (2x - 4x + 2y + c)^2  (x feeds two paths, 3 steps)
  gym1_r4     BONUS "hard mode": LOSS = (3a + 2b + c + d)^2        (biggest |G| first, 2 steps)
  gym1_hall   the leader's hall (dais, Rumelhart); back door to the yard
  gym1_yard   the gym's garden: the BACKPROP ledge lesson, gate back to SoMa

Every room is its own map, so a room's red `reset` pad resets only that room. Doors
between rooms are puzzle `door` gates on the warp cell in front of a `door_inner`; they
open when the room's LOSS reads 0 and latch with a story flag (survive reset / reload).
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


# ----------------------------------------------------------------------------- graph rooms
# Every room's graph ends in a LOSS node (LOSS = OUT squared) and uses gradMode=walk: the
# gradients start hidden, the player walks back from LOSS along the wires to collect them, and
# an input's step lever unlocks only while its gradient is known (one step, then every gradient
# is stale). The numbers are chosen (see the brute-force check in
# src/game/world/__tests__/gym1floors.test.ts) so that "gradient + -> step down, - -> step up"
# never raises LOSS anywhere inside each input's range.
def graph(m, gid, n, budget=None, fail=None):
    kw = {'budget': budget, 'onFail': fail} if budget else {}
    m.obj('graph', 1, 2, id=gid, gradMode='walk', meter='8,2', onSolve='gym1.solved',
          solveFlag='gym1_%s_solved' % n, **kw)


def meter_wall(m, seats=(11, 13)):
    """Back wall: gym banners either side of the door and a row of seats; the LOSS meter is a floor
    display right of the door (tiles 8-11, row 2)."""
    m.stamp('banner_gym_gradient', 5, 0)
    m.stamp('banner_gym_gradient', 9, 0)
    if seats:
        seating(m, seats[0], seats[1])


def room1():
    """ONE STEP: LOSS = (x * w)^2, x = 2, w = 2 -> LOSS 16. Walk back: LOSS (G 1) -> x (slope 8:
    G 8) -> x (slope w = 2: G 16). Step x down twice (LOSS 16 -> 4 -> 0). No budget, x in -4..4:
    stepping the wrong way only shows LOSS going up."""
    m = room('gym1_r1', 15, 12, 'gym_gradient', 'gym_gradient', 'gym', 'GRADIENT GYM 1', seed=33)
    meter_wall(m)
    m.stamp('chalkboard', 2, 0)
    back_door(m, 7, 'gym1_r2', 'entrance', gate='r1_gate', latch='gym1_r1_open')
    graph(m, 'r1', 'r1')
    node(m, 'r1x', 3, 6, 'input', 'r1', value=2, label='x', step=1, min=-4, max=4)
    node(m, 'r1w', 6, 9, 'const', 'r1', value=2, label='w')
    node(m, 'r1m', 6, 6, 'mul', 'r1')
    node(m, 'r1L', 10, 6, 'loss', 'r1')
    wire(m, 'r1x', 'r1m', 3, 6)
    wire(m, 'r1w', 'r1m', 6, 9)
    wire(m, 'r1m', 'r1L', 6, 6)
    # chalk arrows from the gate back toward LOSS
    for x in (9, 5):
        m.tile('ground', x, 4, 'inlay_arrow_w')
    m.obj('reset', 12, 9, id='r1_reset')
    m.stamp('gym_statue', 1, 8)
    m.stamp('plant', 13, 3)
    mat(m, 7, 'gym1', 'from_r1')
    m.npc('gym1_linnea', 12, 6, 'ace_f', script='gym1.linnea', facing='left', sight=5, trainer='gym1_a')
    signs(m, [(2, 1), (3, 1), (4, 1)], 'gym1.board1')
    signs(m, [(1, 9)], 'gym1.statue_room')
    return m


def room2():
    """THE CHAIN: LOSS = (a * w + b)^2 with TWO inputs: a = 1 (0..3), w = -1 (-3..-1), b = 6.
    OUT 5, LOSS 25. Back from LOSS: + (slope 10: G 10) -> x (slope 1: G 10) -> a (slope w = -1:
    G -10) and w (slope a = 1: G +10). So a steps UP although OUT is too big (the chain flips the
    sign), w steps DOWN, and every step changes the other one's slope. Any order: 3 steps."""
    m = room('gym1_r2', 15, 12, 'gym_gradient', 'gym_gradient', 'gym', 'GRADIENT GYM 2', seed=35)
    meter_wall(m)
    m.stamp('chalkboard', 2, 0)
    back_door(m, 7, 'gym1_r3', 'entrance', gate='r2_gate', latch='gym1_r2_open')
    graph(m, 'r2', 'r2')
    node(m, 'r2a', 2, 4, 'input', 'r2', value=1, label='a', step=1, min=0, max=3)
    node(m, 'r2w', 2, 8, 'input', 'r2', value=-1, label='w', step=1, min=-3, max=-1)
    node(m, 'r2m', 5, 6, 'mul', 'r2')
    node(m, 'r2b', 8, 9, 'const', 'r2', value=6, label='b')
    node(m, 'r2s', 8, 6, 'add', 'r2')
    node(m, 'r2L', 11, 6, 'loss', 'r2')
    wire(m, 'r2a', 'r2m', 2, 4)
    wire(m, 'r2w', 'r2m', 2, 8)
    wire(m, 'r2m', 'r2s', 5, 6)
    wire(m, 'r2b', 'r2s', 8, 9)
    wire(m, 'r2s', 'r2L', 8, 6)
    for x in (10, 7):
        m.tile('ground', x, 4, 'inlay_arrow_w')
    m.obj('reset', 12, 9, id='r2_reset')
    m.stamp('gym_statue', 1, 8)
    m.stamp('plant', 13, 3)
    mat(m, 7, 'gym1_r1', 'from_next')
    m.npc('gym1_paul', 13, 8, 'ace_m', script='gym1.paul', facing='left', sight=6, trainer='gym1_b')
    signs(m, [(2, 1), (3, 1), (4, 1)], 'gym1.board2')
    signs(m, [(1, 9)], 'gym1.statue_room')
    return m


def room3():
    """THE BRANCH: x feeds two paths that meet again: LOSS = (x*2 + x*(-4) + y*2 + c)^2 with
    x = 2 (-1..5), y = 2 (-3..3), c = -6: OUT -6, LOSS 36. G at + is -12; x collects -12*2 = -24
    up the top wire and -12*(-4) = +48 along the bottom one: G of x = +24 (step DOWN; the top wire
    alone says up). y: -12*2 = -24 (step UP). STEP BUDGET 3: every step that follows its gradient
    takes 2 off OUT, so any 3 such steps reach LOSS 0; one wrong step and it can't be done."""
    m = room('gym1_r3', 15, 12, 'gym_gradient', 'gym_gradient', 'gym', 'GRADIENT GYM 3', seed=37)
    meter_wall(m, seats=(10, 11))
    m.tile('ground', 11, 4, 'inlay_arrow_w')
    m.stamp('chalkboard', 2, 0)
    back_door(m, 12, 'gym1_hall', 'entrance', gate='r3_gate', latch='gym1_r3_open')
    graph(m, 'r3', 'r3', budget=3, fail='gym1.failed')
    node(m, 'r3x', 2, 6, 'input', 'r3', value=2, label='x', step=1, min=-1, max=5)
    node(m, 'r3m1', 5, 3, 'mul', 'r3', k=2)        # top road: x * 2
    node(m, 'r3m2', 5, 9, 'mul', 'r3', k=-4)       # bottom road: x * -4
    node(m, 'r3y', 6, 6, 'input', 'r3', value=2, label='y', step=1, min=-3, max=3)
    node(m, 'r3m3', 7, 6, 'mul', 'r3', k=2)
    node(m, 'r3s', 9, 6, 'add', 'r3')
    node(m, 'r3c', 12, 9, 'const', 'r3', value=-6, label='c')
    node(m, 'r3L', 12, 6, 'loss', 'r3')
    wire(m, 'r3x', 'r3m1', 2, 6, points='3,6;3,3')
    wire(m, 'r3x', 'r3m2', 2, 6, points='3,6;3,9')
    wire(m, 'r3y', 'r3m3', 6, 6)
    wire(m, 'r3m1', 'r3s', 5, 3)
    wire(m, 'r3m2', 'r3s', 5, 9)
    wire(m, 'r3m3', 'r3s', 7, 6)
    wire(m, 'r3s', 'r3L', 9, 6)
    wire(m, 'r3c', 'r3L', 12, 9)
    m.obj('reset', 1, 10, id='r3_reset')
    m.stamp('plant', 13, 9)
    mat(m, 7, 'gym1_r2', 'from_next')
    m.npc('gym1_ronald', 10, 10, 'scholar', script='gym1.ronald', facing='up', sight=7, trainer='gym1_c')
    signs(m, [(2, 1), (3, 1), (4, 1)], 'gym1.board3')
    return m


def room4():
    """BONUS (hard mode, off the leader hall): three inputs, LOSS = (a*3 + b*2 + c + d)^2 with
    a = 3, b = 0, c = 0, d = -3: OUT 6, LOSS 36. Gradients a +36, b +24, c +12. BUDGET 2: only
    stepping the input with the biggest |gradient| each time (a, a) reaches 0."""
    m = room('gym1_r4', 15, 12, 'gym_gradient', 'gym_gradient', 'gym', 'GRADIENT GYM: HARD MODE', seed=41)
    meter_wall(m)
    m.stamp('chalkboard', 2, 0)
    m.stamp('trophy', 13, 9)
    graph(m, 'r4', 'r4', budget=2, fail='gym1.failed')
    node(m, 'r4a', 2, 3, 'input', 'r4', value=3, label='a', step=1, min=0, max=4)
    node(m, 'r4b', 2, 6, 'input', 'r4', value=0, label='b', step=1, min=-3, max=3)
    node(m, 'r4c', 2, 9, 'input', 'r4', value=0, label='c', step=1, min=-3, max=3)
    node(m, 'r4ma', 5, 3, 'mul', 'r4', k=3)
    node(m, 'r4mb', 5, 6, 'mul', 'r4', k=2)
    node(m, 'r4s', 9, 6, 'add', 'r4')
    node(m, 'r4d', 12, 9, 'const', 'r4', value=-3, label='d')
    node(m, 'r4L', 12, 6, 'loss', 'r4')
    wire(m, 'r4a', 'r4ma', 2, 3)
    wire(m, 'r4b', 'r4mb', 2, 6)
    wire(m, 'r4c', 'r4s', 2, 9, points='9,9')
    wire(m, 'r4ma', 'r4s', 5, 3)
    wire(m, 'r4mb', 'r4s', 5, 6)
    wire(m, 'r4s', 'r4L', 9, 6)
    wire(m, 'r4d', 'r4L', 12, 9)
    m.obj('reset', 1, 10, id='r4_reset')
    m.stamp('gym_statue', 13, 3)
    mat(m, 7, 'gym1_hall', 'from_r4')
    signs(m, [(2, 1), (3, 1), (4, 1)], 'gym1.board4')
    signs(m, [(13, 9)], 'gym1.plaque_hard')
    return m


# ----------------------------------------------------------------------------- leader hall
def hall():
    m = room('gym1_hall', 15, 14, 'gym_gradient', 'gym_gradient', 'gym', 'GRADIENT GYM', seed=39)
    seating(m, 4, 4)
    # hard-mode room (optional): door top-left, a plaque beside it
    m.stamp('door_inner', 2, 0)
    m.warp(2, 2, 'gym1_r4', 'entrance', facing='up', sfx='door')
    m.spawn('from_r4', 2, 3, facing='down')
    m.stamp('statue_plaque', 3, 3)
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
    signs(m, [(3, 3)], 'gym1.hard_sign')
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
    return [lobby(), room1(), room2(), room3(), room4(), hall(), yard()]
