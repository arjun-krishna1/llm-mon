"""The League at the top of The Summit (Stage 6b, CONTENT-S6B): the lobby, the Frontier Four's chambers, the Champion's
lecture theatre and the Hall of Fame.

    league_lobby      the League hall's lobby: the attendant's shop (no nurse), the storage PC, the inner doors (they
                      open once Victory Road is done, flag s6a_vr_done) and the board of the four
    league_scale      1  Radford, Scale: the giant learning-rate dial and the countdown (plan a run's schedule)
    league_finetune   2  Howard, Fine-tuning: the base model at the workbench, the example cards on the desk
    league_eval       3  Li, Evaluation: the gallery of labelled pictures, the TEST easel, two models to certify
    league_align      4  Russell, Alignment: the assistant, the papers on the lectern (one carries an injected note)
    league_champion   Prof. Karpathy's lecture theatre: the six questions on the blackboard
    hall_of_fame      the recording machine; the interruption (S6C's Leaderboard World)

Each chamber: the member at the north end in front of a door that opens once they are beaten (latched by a flag); the
room's interactive in the south half; the south mat leads back to the lobby (progress is kept). The lobby's inner doors
send you to the first member you have not beaten yet. Nobody heals you inside. Mirrored in src/game/content/league.ts
(LEAGUE).
"""
import os

from mapdsl import MapDef, MAP_DIR, Tileset
from interiors import room, counter, signs

SUMMIT = ('vr_summit', 'league_door')   # S6A's plaza outside the League doors (scratchpad/s6/INTERFACES.md)
CHAMBERS = ['league_scale', 'league_finetune', 'league_eval', 'league_align']


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


def conn(m, cells, name, layer='detail', ts='interior'):
    at = Tileset.get(ts).cat['autotiles'][name]
    f = m.ts(ts)[1]
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in zip('nesw', ((0, -1), (1, 0), (0, 1), (-1, 0))) if (x + dx, y + dy) in cells)
        m.set(layer, x, y, f + at['byConnection'][c])


def rug(m, name, x0, y0, x1, y1):
    at = Tileset.get('interior').cat['autotiles'][name]
    f = m.ts('interior')[1]
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            v = 'n' if y == y0 else 's' if y == y1 else ''
            h = 'w' if x == x0 else 'e' if x == x1 else ''
            key = (v + h) or 'c'
            m.set('detail', x, y, f + at[key])


def mat(m, x, to_map, to_spawn, color='red', spawn='entrance'):
    """A two-wide exit mat on the bottom floor row (warp out), with the arrival spawn on it."""
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    y = m.h - 2
    for i, nm in enumerate(['mat_exit_%s_l' % color, 'mat_exit_%s_r' % color]):
        m.tile('detail', x + i, y, nm)
        m.set('ground', x + i, m.h - 1, first + wl['rim_door_gap'])
        m.warp(x + i, y, to_map, to_spawn, facing='down', sfx='exit')
    if spawn:
        m.spawn(spawn, x, y, facing='up')


def north_door(m, x, to_map, to_spawn, flag):
    """The member's door in the north wall: a gate in front of it is barred until `flag` (latched open); the warp is on
    the threshold behind the gate (a warp cell lets a player in even when its tile is solid, so the gate is a row lower)."""
    m.stamp('door_inner', x, 0)
    m.warp(x, 2, to_map, to_spawn, facing='up', sfx='door')
    m.obj('door', x - 1, 3, 3, 1, id='member_door', when='flag:%s' % flag, latch=True)
    m.block(x - 1, 2)
    m.block(x + 1, 2)
    m.spawn('from_next', x, 2, facing='down')


# ============================================================================ the lobby
def league_lobby():
    m = room('league_lobby', 20, 14, 'league', 'league', 'league_hall', 'THE LEAGUE', seed=601)
    m.props['onEnter'] = 'lg.lobby_enter'
    S = m.stamp
    S('league_door', 9, 0)
    for x in (2, 5, 14, 17):
        S('league_banner', x, 0)
    S('league_brazier', 7, 2)
    S('league_brazier', 12, 2)
    rug(m, 'rug_league', 9, 3, 10, 11)
    for x in (9, 10):
        m.tile('ground', x, 2, 'floor_league_inlay')
    # the inner doors: stepping up to them asks the attendant (a trigger on the threshold row)
    m.trigger(9, 2, 2, 1, script='lg.inner_door')
    m.spawn('from_chamber', 9, 3, facing='down')
    m.npc('lg_doorkeeper', 11, 3, 'attendant_m', script='lg.doorkeeper', facing='left')
    # the shop: the League attendant behind a counter (no nurse: the League has none)
    counter(m, 'shop', 2, 4, 6, register_at=3)
    m.npc('lg_clerk', 3, 5, 'attendant_f', script='lg.shop', facing='down')
    S('plant', 1, 5)
    # the storage PC, the board of the four, a resting veteran
    S('pc_storage', 16, 1)
    signs(m, [(16, 2)], 'lg.pc')
    S('statue_plaque', 13, 6)
    signs(m, [(13, 6)], 'lg.board')
    m.npc('lg_veteran', 16, 9, 'veteran_f', script='lg.veteran', facing='left')
    m.npc('lg_climber', 5, 10, 'climber', script='lg.climber', facing='up')
    S('plant', 18, 11)
    mat(m, 9, SUMMIT[0], SUMMIT[1], 'red')
    return m


def chamber(mid, theme, music, name, member, beaten, nxt, seed):
    m = room(mid, 18, 16, theme, theme, music, name, seed=seed)
    m.props['onEnter'] = 'lg.chamber_enter'
    # (the lobby's inner doors warp here by script, to the first member not yet beaten: a root for the validator)
    m.props['travelArrival'] = 'entrance'
    m.props['onEnterEarly'] = 'lg.chamber_early'
    north_door(m, 9, nxt[0], nxt[1], beaten)
    m.npc('lg_member', 9, 5, member, script='lg.member', facing='down')
    mat(m, 8, 'league_lobby', 'from_chamber', 'red')
    return m


# ============================================================================ 1 Radford: Scale
def league_scale():
    m = chamber('league_scale', 'league_scale', 'league_scale', 'SCALE', 'league_radford', 's6b_radford_beaten',
                ('league_finetune', 'entrance'), 611)
    S = m.stamp
    S('countdown_board', 2, 0)
    signs(m, [(2, 1), (3, 1), (4, 1), (5, 1)], 'lg.countdown')
    for x in (13, 14, 15, 16):
        S('compute_rack', x, 2)
    signs(m, [(13, 3), (14, 3), (15, 3), (16, 3)], 'lg.racks')
    for x in (1, 16):
        S('compute_rack', x, 9)
    # the giant dial (S6B: swapped low / mid / high as the run plays) with its console south of it
    S('lr_dial_low', 8, 8)
    for x in range(8, 11):
        for y in range(8, 11):
            m.block(x, y)
    signs(m, [(8, 10), (10, 10)], 'lg.dial')
    m.stamp('console', 9, 11)
    signs(m, [(9, 11)], 'lg.dial')
    m.tile('ground', 8, 12, 'floor_league_scale_line')
    m.tile('ground', 10, 12, 'floor_league_scale_line')
    # the warm-up lamps (lit while a run warms up) and the compute counter (seg digits) on the floor
    for y in (8, 9):
        m.tile('detail', 4, y, 'warmup_lamp_off')
    signs(m, [(4, 8), (4, 9)], 'lg.lamps')
    for i, nm in enumerate(['seg_blank', 'seg_4', 'seg_colon', 'seg_0', 'seg_0']):
        m.tile('detail', 12 + i, 8, nm)
    signs(m, [(12, 8), (13, 8), (14, 8), (15, 8), (16, 8)], 'lg.countdown')
    m.npc('lg_scale_tech', 3, 12, 'engineer', script='lg.scale_tech', facing='right')
    return m


# ============================================================================ 2 Howard: Fine-tuning
def league_finetune():
    m = chamber('league_finetune', 'league_finetune', 'league_finetune', 'FINE-TUNING', 'league_howard',
                's6b_howard_beaten', ('league_eval', 'entrance'), 612)
    S = m.stamp
    S('ft_chalkboard', 2, 0)
    signs(m, [(2, 1), (3, 1), (4, 1)], 'lg.ft_board')
    S('pegboard_tools', 12, 1)
    S('knob_panel', 15, 1)
    signs(m, [(15, 2), (16, 2)], 'lg.knobs')
    # the base model (a workbench terminal) and the example cards (the teacher's desk): the room's interactive
    S('workbench', 3, 9)
    signs(m, [(3, 9), (4, 9), (3, 10), (4, 10)], 'lg.base_model')
    S('teacher_desk', 13, 9)
    signs(m, [(13, 9), (14, 9), (13, 10), (14, 10)], 'lg.cards')
    m.tile('detail', 11, 10, 'toolbox')
    signs(m, [(11, 10)], 'lg.adapter_box')
    for x in (6, 8, 10):
        S('school_desk', x, 6)
    signs(m, [(6, 6), (8, 6), (10, 6)], 'lg.desks')
    m.npc('lg_ft_student', 7, 12, 'ninja_student', script='lg.ft_student', facing='up')
    return m


# ============================================================================ 3 Li: Evaluation
PICTURES = ['cat', 'dog', 'bird', 'car', 'ship', 'flower']
PIC_X = [1, 3, 5, 11, 13, 15]


def league_eval():
    m = chamber('league_eval', 'league_eval', 'league_eval', 'EVALUATION', 'league_li', 's6b_li_beaten',
                ('league_align', 'entrance'), 613)
    S = m.stamp
    for k, x in zip(PICTURES, PIC_X):
        S('picture_' + k, x, 0)
        signs(m, [(x, 1), (x + 1, 1)], 'lg.picture')
    # the TEST easel (covered while the test is held out), the training album's stand (lg.reserve), the dial, benches
    S('easel', 15, 6)
    signs(m, [(15, 7)], 'lg.easel')
    S('easel', 2, 6)
    signs(m, [(2, 7)], 'lg.reserve')
    S('temp_dial_mid', 8, 6)
    signs(m, [(8, 7), (9, 7)], 'lg.temp_dial')
    S('gallery_bench', 4, 12)
    S('gallery_bench', 12, 12)
    # the two models that want certifying (consoles), and the curator who runs the benchmark
    m.stamp('console', 5, 9)
    signs(m, [(5, 9)], 'lg.model_a')
    m.stamp('console', 12, 9)
    signs(m, [(12, 9)], 'lg.model_b')
    m.npc('lg_curator', 9, 10, 'scholar', script='lg.curator', facing='down')
    return m


# ============================================================================ 4 Russell: Alignment
def league_align():
    m = chamber('league_align', 'league_align', 'league_align', 'ALIGNMENT', 'league_russell', 's6b_russell_beaten',
                ('league_champion', 'entrance'), 614)
    S = m.stamp
    S('bookcase_law', 1, 1)
    S('bookcase_law', 15, 1)
    signs(m, [(1, 2), (2, 2), (15, 2), (16, 2)], 'lg.law_books')
    S('judge_bench', 12, 4)
    S('scales_balanced', 5, 3)
    signs(m, [(5, 4)], 'lg.scales')
    conn(m, [(x, 7) for x in range(1, 17) if x not in (8, 9, 10)], 'guardrail_brass')
    # the assistant and the papers on the lectern (one of them carries an injected note)
    S('lectern', 13, 9)
    signs(m, [(13, 10)], 'lg.lectern')
    m.npc('lg_assistant', 6, 10, 'aide', script='lg.assistant', facing='down')
    for (x, y) in ((3, 12), (10, 9), (15, 12)):
        m.tile('detail', x, y, 'toolbox')
    signs(m, [(3, 12), (10, 9), (15, 12)], 'lg.clutter')
    for x in range(7, 11):
        m.tile('ground', x, 12, 'floor_league_align_inlay')
    return m


# ============================================================================ the Champion
def league_champion():
    m = room('league_champion', 20, 16, 'champion', 'champion', 'champion', 'THE CHAMPION', seed=615)
    m.props['onEnter'] = 'lg.champion_enter'
    m.props['travelArrival'] = 'entrance'
    S = m.stamp
    seq = ['blackboard_l', 'blackboard_m', 'blackboard_loss', 'blackboard_m', 'blackboard_graph', 'blackboard_m', 'blackboard_net', 'blackboard_r']
    for i, n in enumerate(seq):
        S(n, 1 + i, 0)
    seq2 = ['blackboard_l', 'blackboard_net', 'blackboard_m', 'blackboard_graph', 'blackboard_m', 'blackboard_loss', 'blackboard_m', 'blackboard_r']
    for i, n in enumerate(seq2):
        S(n, 11 + i, 0)
    signs(m, [(x, 1) for x in range(1, 9)] + [(x, 1) for x in range(12, 19)], 'lg.blackboard')
    north_door(m, 10, 'hall_of_fame', 'entrance', 's6b_champion_won')
    S('lectern_champion', 13, 4)
    m.tile('detail', 14, 5, 'chalk_tray')
    # S7C (lead's review: the theatre looked bare): a second lectern-side chalk tray and a demo bench on the left of the
    # stage, then four tiers of benches filling the floor to the back wall (the aisle and the side gangways stay open)
    m.tile('detail', 6, 5, 'chalk_tray')
    m.tile('detail', 5, 5, 'chalk_tray')
    for x in range(3, 5):
        m.tile('detail', x, 5, 'theatre_row_' + ('l' if x == 3 else 'r'))
    m.npc('lg_karpathy', 10, 5, 'prof', script='lg.karpathy', facing='down')
    for y in (7, 9, 11, 13):
        for x in range(2, 8):
            m.tile('detail', x, y, 'theatre_row_' + ('l' if x == 2 else 'r' if x == 7 else 'm'))
        for x in range(12, 18):
            m.tile('detail', x, y, 'theatre_row_' + ('l' if x == 12 else 'r' if x == 17 else 'm'))
    for y in range(6, 14):
        m.tile('ground', 9, y, 'floor_champion_aisle')
        m.tile('ground', 10, y, 'floor_champion_aisle')
    signs(m, [(x, 7) for x in range(2, 8)] + [(x, 7) for x in range(12, 18)], 'lg.theatre')
    mat(m, 9, 'league_lobby', 'from_chamber', 'violet')
    return m


# ============================================================================ the Hall of Fame
def hall_of_fame():
    m = room('hall_of_fame', 16, 13, 'hall_fame', 'hall_fame', 'league_hall', 'HALL OF FAME', seed=616)
    m.props['onEnter'] = 'lg.hall_enter'
    S = m.stamp
    S('fame_board', 6, 0)
    signs(m, [(6, 1), (7, 1), (8, 1), (9, 1)], 'lg.fame_board')
    for x in (2, 4, 11, 13):
        S('fame_frame', x, 0)
    S('record_machine', 7, 4)
    signs(m, [(7, 5), (8, 5)], 'lg.record_machine')
    for x in (2, 13):
        S('fame_plinth', x, 4)
        S('league_brazier', x, 8)
    for y in range(6, 12):
        if y % 2:
            m.tile('ground', 7, y, 'floor_hall_fame_star')
            m.tile('ground', 8, y, 'floor_hall_fame_star')
    mat(m, 7, 'league_champion', 'from_next', 'red')
    m.spawn('record', 7, 6, facing='up')
    m.trigger(7, 7, 2, 1, script='lg.record')
    return m


def build_all():
    return [league_lobby(), league_scale(), league_finetune(), league_eval(), league_align(), league_champion(),
            hall_of_fame()]
