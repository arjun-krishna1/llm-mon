#!/usr/bin/env python3
"""ART-S6 demo rooms (catalog names only): a Victory Road cave, the four League chambers,
the Champion's lecture theatre, the Hall of Fame and the Leaderboard World (normal and
tampered).

    python3 tools/art/tiles_interior/rooms_summit.py

-> docs/art/summit_room_<name>_3x.png and docs/art/summit_rooms_2x.png (all on one sheet)
"""
import json
import os
import sys

from PIL import Image

from preview import Room
from rooms_snow import S, conn

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'tiles_exterior'))
import ground as EG  # noqa: E402

KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']
NB = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]


def blob(r, name, cells, layer='ground', edge=True):
    at = r.cat['autotiles'][name]['blob']
    for (x, y) in cells:
        nb = {}
        for k, (dx, dy) in zip(KEYS, NB):
            xx, yy = x + dx, y + dy
            inside = 0 <= xx < r.w and 0 <= yy < r.h
            nb[k] = ((xx, yy) in cells) if inside else edge
        for d, (a, b) in {'ne': ('n', 'e'), 'se': ('s', 'e'), 'sw': ('s', 'w'), 'nw': ('n', 'w')}.items():
            if not (nb[a] and nb[b]):
                nb[d] = False
        r.L[layer][y][x] = at[''.join('1' if nb[k] else '0' for k in KEYS)]


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def make(cat):
    t = cat['tiles']
    out = {}
    # -- Victory Road cave --------------------------------------------------------------
    r = Room(cat, 20, 14, 'cave', 'cave', seed=3)
    blob(r, 'cave_wall', rect(1, 2, 5, 5) | rect(1, 6, 3, 8) | rect(14, 2, 18, 4) | rect(16, 5, 18, 7))
    blob(r, 'cave_water', rect(11, 8, 16, 11) | rect(12, 7, 15, 7))
    for x in range(4, 10):
        r.t('ground', 'cave_ledge_s' if 4 < x < 9 else ('cave_ledge_s_end_w' if x == 4 else 'cave_ledge_s_end_e'), x, 9)
    r.t('ground', 'cave_steps', 7, 9)
    r.t('ground', 'cave_rough_water', 13, 9); r.t('ground', 'cave_rough_water', 14, 9)
    for (x, y) in rect(6, 11, 9, 12):
        r.t('ground', 'cave_fungus_top' if y == 11 else 'cave_fungus', x, y)
    r.t('ground', 'cave_moss_glow', 10, 4); r.t('ground', 'cave_rubble', 9, 6); r.t('ground', 'cave_hole', 2, 11)
    r.t('ground', 'cave_node_plate', 8, 3)
    for n, x, y in (('stalagmite', 7, 5), ('cave_rock', 11, 3), ('ore_vein', 12, 5), ('crystal_blue', 17, 9),
                    ('crystal_violet', 18, 11), ('crystal_gold', 3, 12)):
        r.t('detail', n, x, y)
    S(r, 'crystal_cluster', 9, 2)
    S(r, 'stalagmite_big', 13, 4)
    S(r, 'timber_frame', 6, 0)
    S(r, 'cave_ladder_up', 11, 0)
    S(r, 'ore_cart', 15, 12)
    r.door(10, 'mat_exit_violet')
    out['cave'] = r
    # -- Scale chamber -------------------------------------------------------------------
    r = Room(cat, 16, 12, 'league_scale', 'league_scale', seed=5)
    S(r, 'countdown_board', 6, 0)
    for x in (1, 2, 13, 14):
        S(r, 'compute_rack', x, 2)
    S(r, 'lr_dial_high', 6, 4)
    for i, n in enumerate(('seg_1', 'seg_0', 'seg_colon', 'seg_0', 'seg_0')):
        r.t('detail', n, 5 + i, 8)
    r.t('detail', 'warmup_lamp_on', 3, 6); r.t('detail', 'warmup_lamp_on', 3, 7)
    r.t('detail', 'warmup_lamp_off', 12, 6); r.t('detail', 'warmup_lamp_off', 12, 7)
    for x in range(1, 15):
        r.t('ground', 'floor_league_scale_line', x, 10) if x in (4, 11) else None
    r.door(7, 'mat_exit_red')
    out['scale'] = r
    # -- Fine-tuning ---------------------------------------------------------------------
    r = Room(cat, 16, 12, 'league_finetune', 'league_finetune', seed=6)
    S(r, 'ft_chalkboard', 6, 0)
    S(r, 'pegboard_tools', 1, 1)
    S(r, 'knob_panel', 13, 1)
    S(r, 'teacher_desk', 7, 3)
    for x in (3, 6, 9, 12):
        for y in (6, 8):
            S(r, 'school_desk', x, y)
    S(r, 'workbench', 1, 5)
    r.t('detail', 'toolbox', 14, 6)
    r.door(7, 'mat_exit_green')
    out['finetune'] = r
    # -- Evaluation ----------------------------------------------------------------------
    r = Room(cat, 18, 12, 'league_eval', 'league_eval', seed=7)
    for i, k in enumerate(('cat', 'dog', 'bird', 'car', 'ship', 'flower')):
        S(r, 'picture_' + k, 2 + i * 2 + (i // 3) * 2, 0)
    S(r, 'temp_dial_mid', 8, 5)
    S(r, 'gallery_bench', 4, 8); S(r, 'gallery_bench', 12, 8)
    S(r, 'easel', 15, 3)
    r.door(8, 'mat_exit_red')
    out['eval'] = r
    # -- Alignment -----------------------------------------------------------------------
    r = Room(cat, 16, 12, 'league_align', 'league_align', seed=8)
    S(r, 'bookcase_law', 1, 1); S(r, 'bookcase_law', 13, 1)
    S(r, 'judge_bench', 6, 2)
    S(r, 'scales_balanced', 4, 2); S(r, 'scales_tipped_l', 11, 2)
    conn(r, 'guardrail_brass', [(x, 6) for x in range(2, 14) if x not in (7, 8)])
    S(r, 'lectern', 7, 7); S(r, 'scales_tipped_r', 12, 7)
    for (x, y) in rect(6, 8, 9, 9):
        r.t('ground', 'floor_league_align_inlay', x, y)
    r.door(7, 'mat_exit_green')
    out['align'] = r
    # -- Champion ------------------------------------------------------------------------
    r = Room(cat, 18, 12, 'champion', 'champion', seed=9)
    seq = ['blackboard_l', 'blackboard_m', 'blackboard_loss', 'blackboard_m', 'blackboard_graph', 'blackboard_m',
           'blackboard_net', 'blackboard_m', 'blackboard_m', 'blackboard_loss', 'blackboard_m', 'blackboard_graph',
           'blackboard_net', 'blackboard_m', 'blackboard_r']
    for i, n in enumerate(seq):
        S(r, n, 2 + i, 0)
    S(r, 'lectern_champion', 8, 3)
    r.t('detail', 'chalk_tray', 10, 4)
    for y in (6, 8):
        for x in range(1, 7):
            r.t('detail', 'theatre_row_' + ('l' if x == 1 else 'r' if x == 6 else 'm'), x, y)
        for x in range(11, 17):
            r.t('detail', 'theatre_row_' + ('l' if x == 11 else 'r' if x == 16 else 'm'), x, y)
    for y in range(5, 11):
        r.t('ground', 'floor_champion_aisle', 8, y); r.t('ground', 'floor_champion_aisle', 9, y)
    r.door(8, 'mat_exit_violet')
    out['champion'] = r
    # -- Hall of Fame --------------------------------------------------------------------
    r = Room(cat, 16, 12, 'hall_fame', 'hall_fame', seed=10)
    S(r, 'fame_board', 6, 0)
    for x in (2, 4, 11, 13):
        S(r, 'fame_frame', x, 0)
    S(r, 'record_machine', 7, 3)
    for x in (2, 13):
        S(r, 'fame_plinth', x, 4)
        S(r, 'league_brazier', x, 7)
    for y in range(5, 11):
        r.t('ground', 'floor_hall_fame_star', 7, y) if y % 2 else None
    r.door(7, 'mat_exit_red')
    out['hall'] = r
    # -- Leaderboard World ---------------------------------------------------------------
    for tam in (False, True):
        suf = '_tampered' if tam else ''
        r = Room(cat, 18, 13, 'leaderboard' + suf, 'lb_row' + suf, seed=11)
        for x in range(1, 17):
            r.t('ground', 'floor_lb_header' + suf, x, 2)
            for y in range(3, 12):
                r.t('ground', ('floor_lb_stripe' if y % 2 else 'floor_lb_row') + suf, x, y)
        for y in range(3, 12):
            r.t('ground', 'lb_void', 5, y); r.t('ground', 'lb_void', 12, y)
        for i, ch in enumerate('100'):
            r.t('ground', 'lb_num_' + ch + suf, 1 + i, 4)
        r.t('ground', 'lb_dot' + suf, 4, 4)
        r.t('ground', 'lb_rank_1', 6, 4); r.t('ground', 'lb_rank_2', 6, 5); r.t('ground', 'lb_rank_3', 6, 6)
        bar = ['lb_bar_cap_l', 'lb_bar_full', 'lb_bar_full', 'lb_bar_3q', 'lb_bar_empty', 'lb_bar_cap_r']
        if tam:
            bar[1:3] = ['lb_bar_over_tampered', 'lb_bar_over_tampered']
        for i, n in enumerate(bar):
            r.t('ground', n, 7 + i, 4)
        r.t('ground', 'lb_arrow_up', 13, 5); r.t('ground', 'lb_arrow_down', 13, 8)
        if tam:
            for x, y in ((3, 9), (9, 7), (15, 10), (14, 6)):
                r.t('ground', 'lb_glitch_a' if x % 2 else 'lb_glitch_b', x, y)
        S(r, 'lb_throne', 7, 5)
        S(r, 'lb_thumb_house', 1, 7)
        S(r, 'lb_thumb_gym', 13, 9)
        for i, lab in enumerate(('anthropic', 'openai', 'google', 'zhipu')):
            S(r, 'pause_pedestal_%s%s' % (lab, '_lit' if i < 2 else ''), 1 + i, 10) if tam else None
        r.door(8, 'mat_exit_teal')
        out['leaderboard' + suf] = r
    # -- keys and sandbox ----------------------------------------------------------------
    r = Room(cat, 16, 8, 'leaderboard', 'lb_row', seed=12)
    from stage6_summit import LABS
    for i, lab in enumerate(LABS):
        S(r, 'pause_pedestal_%s%s' % (lab, '_lit' if i % 2 else ''), 2 + i, 2)
    S(r, 'sandbox_glass', 2, 4)
    S(r, 'lb_terminal', 6, 4)
    S(r, 'lb_thumb_lab', 8, 4); S(r, 'lb_thumb_city', 11, 4)
    r.door(14, 'mat_exit_teal')
    out['keys'] = r
    return out


def main():
    d = os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
    cat = json.load(open(os.path.join(d, 'interior.catalog.json')))
    sheet = Image.open(os.path.join(d, 'interior.png')).convert('RGBA')
    out = os.path.join(ROOT, 'docs', 'art')
    os.makedirs(out, exist_ok=True)
    imgs = []
    for name, r in make(cat).items():
        img = r.render(sheet, scale=1)
        img.resize((img.width * 3, img.height * 3), Image.NEAREST).save(os.path.join(out, 'summit_room_%s_3x.png' % name))
        imgs.append(img)
    print('rooms:', ', '.join(make(cat)))


if __name__ == '__main__':
    main()
