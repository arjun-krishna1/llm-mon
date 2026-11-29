#!/usr/bin/env python3
"""Stage 2 demo rooms (catalog names only) -> preview/s2_room_*.png (3x) and
preview/s2_frame_*.png (240x160 crop at 4x)."""
import json
import os

from PIL import Image

import preview as PV
from preview import Room, T
from rooms_demo import counter


def S(r, name, x, y, layer='detail'):
    r.stamp(name, x, y, layer)


def make(cat):
    out = {}
    t = cat['tiles']

    # -- Gradient Gym: graph-floor puzzle mock --------------------------------------
    r = Room(cat, 15, 14, 'gym_gradient', 'gym_gradient', seed=21)
    r.door(7, 'mat_exit_teal')
    for x in range(1, 5):
        S(r, 'seating_gradient_' + ('l' if x == 1 else 'r' if x == 4 else 'm'), x, 1)
    for x in range(10, 14):
        S(r, 'seating_gradient_' + ('l' if x == 10 else 'r' if x == 13 else 'm'), x, 1)
    S(r, 'banner_gym_gradient', 5, 0)
    S(r, 'banner_gym_gradient', 9, 0)
    S(r, 'chalkboard', 6, 0)
    S(r, 'gym_dais', 6, 2)
    # graph floor: a, b -> x -> + <- c ; arrows lead back to the output
    r.t('ground', 'inlay_times', 5, 6)
    r.t('ground', 'inlay_plus', 9, 6)
    for x in (6, 7, 8):
        r.t('ground', 'inlay_arrow_e', x, 6)
    for y in (7, 8):
        r.t('ground', 'inlay_arrow_n', 5, y)
        r.t('ground', 'inlay_arrow_n', 9, y)
    r.t('ground', 'inlay_arrow_w', 4, 6); r.t('ground', 'inlay_arrow_s', 9, 5)
    for x in (2, 3, 11, 12):
        r.L['detail'][10][x] = cat['autotiles']['rope_barrier']['l' if x in (2, 11) else 'r']
    S(r, 'gym_statue', 5, 10)
    S(r, 'gym_statue', 9, 10)
    S(r, 'statue_plaque', 6, 11)
    S(r, 'statue_plaque', 8, 11)
    out['gym_gradient'] = r

    # -- Bigram Gym: letter grid --------------------------------------------------------
    r = Room(cat, 15, 13, 'gym_bigram', 'gym_bigram', seed=23)
    r.door(7, 'mat_exit_green')
    S(r, 'banner_gym_bigram', 2, 0); S(r, 'banner_gym_bigram', 12, 0)
    S(r, 'scoreboard', 6, 0)
    S(r, 'seating_bigram_l', 3, 1); S(r, 'seating_bigram_r', 4, 1)
    S(r, 'seating_bigram_l', 10, 1); S(r, 'seating_bigram_r', 11, 1)
    grid = ['THEQU.',
            'ICKBRO',
            'WNFOXJ',
            'UMPSVL',
            'AZYDG.']
    for j, row in enumerate(grid):
        for i, ch in enumerate(row):
            r.t('ground', 'letter_dot' if ch == '.' else 'letter_' + ch, 4 + i, 4 + j)
    S(r, 'dice_statue', 2, 6)
    S(r, 'dice_statue', 12, 6)
    S(r, 'trophy', 1, 3)
    S(r, 'statue_plaque', 2, 8)
    out['gym_bigram'] = r

    # -- Scorewell campus lobby --------------------------------------------------------
    r = Room(cat, 17, 12, 'campus', 'campus', seed=25)
    r.door(8, 'mat_exit_teal')
    r.L['detail'][r.h - 2][9] = t['mat_exit_teal_r']
    r.L['detail'][r.h - 2][8] = t['mat_exit_teal_l']
    r.L['ground'][r.h - 1][9] = r.walls['rim_door_gap']
    for y in range(2, 11):
        r.t('ground', 'floor_campus_gold_v', 8, y) if y not in (2,) else None
    for x in range(1, 16):
        r.t('ground', 'floor_campus_gold_x' if x == 8 else 'floor_campus_gold_h', x, 7)
    S(r, 'leaderboard_wall', 6, 0)
    S(r, 'elevator_closed', 1, 0)
    S(r, 'elevator_open', 3, 0)
    S(r, 'whiteboard_chart', 11, 0)
    S(r, 'poster_frame', 14, 0)
    S(r, 'poster_frame', 15, 0)
    S(r, 'snack_wall', 13, 1)
    S(r, 'mascot_pedestal', 7, 3)
    counter(r, 'campus', 2, 5, 6)
    S(r, 'server_glass', 13, 4)
    S(r, 'server_glass', 13, 6) if False else None
    S(r, 'meeting_pod', 12, 8)
    S(r, 'beanbag_blue', 2, 9); S(r, 'beanbag_gold', 3, 9)
    S(r, 'plant_fig', 1, 2)
    S(r, 'plant_fig', 10, 2)
    for x in (6, 10):
        r.t('detail', 'turnstile_closed' if x == 6 else 'turnstile_open', x, 9)
    out['campus'] = r

    # -- carriage -------------------------------------------------------------------------
    r = Room(cat, 14, 9, 'carriage', 'carriage', seed=27)
    for x in range(1, 13):
        r.t('ground', 'floor_carriage_aisle', x, 5)
    for x in range(1, 13):
        if x in (4, 9):
            continue
        r.t('detail', 'train_seat_s', x, 3)
        r.t('detail', 'train_seat_n', x, 4)
        r.t('detail', 'train_seat_s', x, 6)
        r.t('detail', 'train_seat_n', x, 7)
    S(r, 'carriage_door', 4, 0)
    S(r, 'carriage_door', 9, 0)
    out['carriage'] = r

    # -- ticket hall -----------------------------------------------------------------------
    r = Room(cat, 15, 11, 'station', 'station', seed=29)
    r.door(7, 'mat_exit_red')
    S(r, 'departure_board', 6, 0)
    S(r, 'window_blue', 2, 0); S(r, 'window_blue', 11, 0)
    for y in (4, 6):
        for x in (2, 5, 9, 12 - 1):
            S(r, 'bench_row', x, y)
    S(r, 'ticket_kiosk', 1, 2); S(r, 'ticket_kiosk', 13, 2)
    for x in (6, 8):
        r.t('detail', 'turnstile_closed', x, 8)
    r.t('detail', 'turnstile_open', 7, 8)
    S(r, 'plant', 13, 7)
    out['station'] = r

    # -- clubhouse --------------------------------------------------------------------------
    r = Room(cat, 12, 9, 'clubhouse', 'clubhouse', seed=31)
    r.door(6, 'mat_exit_red')
    r.rug('rug_red', 3, 4, 5, 3)
    S(r, 'window_green', 1, 0); S(r, 'window_green', 9, 0)
    S(r, 'bookshelf', 4, 1)
    S(r, 'espresso_machine', 7, 1)
    S(r, 'term_sheet_table', 4, 5, 'detail2')
    r.t('detail2', 'leather_chair', 3, 5) if False else None
    S(r, 'leather_chair', 3, 4, 'detail2')
    S(r, 'leather_chair', 7, 4, 'detail2')
    S(r, 'plant_fig', 10, 5)
    S(r, 'poster_frame', 3, 0)
    out['clubhouse'] = r
    return out


def main():
    sheet = Image.open(os.path.join(PV.TS, 'interior.png')).convert('RGBA')
    cat = json.load(open(os.path.join(PV.TS, 'interior.catalog.json')))
    for name, room in make(cat).items():
        room.render(sheet, 3).save(os.path.join(PV.OUTDIR, f's2_room_{name}.png'))
        cw, ch = min(room.w, 15) * T, min(room.h, 10) * T
        x0 = max(0, (room.w * T - 240) // 2)
        y0 = max(0, (room.h * T - 160) // 2)
        frame = Image.new('RGBA', (240, 160), (40, 34, 46, 255))
        r1 = room.render(sheet, 1, (x0, y0, x0 + cw, y0 + ch))
        frame.alpha_composite(r1, ((240 - cw) // 2, (160 - ch) // 2))
        frame.resize((960, 640), Image.NEAREST).save(os.path.join(PV.OUTDIR, f's2_frame_{name}.png'))
    print('stage 2 rooms ->', PV.OUTDIR)


if __name__ == '__main__':
    main()
