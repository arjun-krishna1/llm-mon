#!/usr/bin/env python3
"""Stage 3 demo rooms (catalog names only) -> preview/s3_room_*.png (3x),
preview/s3_frame_*.png (240x160 crop at 4x) and preview/s3_anim_*.gif."""
import json
import os

from PIL import Image

import preview as PV
from preview import Room, T
from rooms_demo import counter


def S(r, name, x, y, layer='detail'):
    r.stamp(name, x, y, layer)


def auto9(r, name, x0, y0, w, h, layer='ground'):
    a = r.cat['autotiles'][name]
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            v = 'n' if y == y0 else 's' if y == y0 + h - 1 else ''
            hz = 'w' if x == x0 else 'e' if x == x0 + w - 1 else ''
            r.L[layer][y][x] = a[(v + hz) or 'c']


def conn(r, name, cells, layer='ground', key=None):
    by = r.cat['autotiles'][name]['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                    if (x + dx, y + dy) in cells)
        r.L[layer][y][x] = by[c]


def rope(r, name, x0, x1, y):
    a = r.cat['autotiles'][name]
    for x in range(x0, x1 + 1):
        r.L['detail'][y][x] = a['l' if x == x0 else 'r' if x == x1 else 'm']


def make(cat):
    out = {}
    t = cat['tiles']

    # -- University library: hall + TRAIN / DEV / TEST wings ---------------------------
    r = Room(cat, 26, 17, 'library', 'library', seed=41)
    r.door(12, 'mat_exit_red')
    r.L['detail'][r.h - 2][13] = t['mat_exit_red_r']
    r.L['detail'][r.h - 2][12] = t['mat_exit_red_l']
    r.L['ground'][r.h - 1][13] = r.walls['rim_door_gap']
    S(r, 'grand_stair', 11, 0, 'ground')
    S(r, 'plaque_train', 2, 0); S(r, 'plaque_dev', 6, 0); S(r, 'plaque_test', 19, 0)
    S(r, 'window_green', 15, 0)
    S(r, 'window_green', 22, 0)
    # TRAIN wing (west): full stacks in rows
    for y in (3, 6, 9):
        S(r, 'shelf_3x2', 1, y); S(r, 'shelf_2x2', 5, y)
    # DEV wing: smaller
    S(r, 'card_catalogue', 8, 1)
    S(r, 'globe', 9, 3)
    # TEST wing (east): emptied stacks behind a velvet rope
    for y in (3, 6, 9):
        S(r, 'shelf_3x2_empty', 17, y); S(r, 'shelf_2x2_empty', 21, y)
    S(r, 'shelf_1x2_empty', 24, 3)
    S(r, 'rolling_ladder', 20, 6) if False else None
    rope(r, 'rope_velvet', 16, 18, 12)
    # hall: runner from the door to the stair, reading tables, librarian desk
    a = cat['autotiles']['runner_green']
    for y in range(3, r.h - 2):
        r.L['detail'][y][12] = a['v2_l']
        r.L['detail'][y][13] = a['v2_r']
    S(r, 'reading_table', 8, 12)
    S(r, 'reading_table', 15, 13) if False else None
    counter(r, 'library', 2, 5, 14)
    S(r, 'plant_palm', 10, 6)
    S(r, 'plant_palm', 15, 6)
    S(r, 'rolling_ladder', 4, 12)
    out['library'] = r

    # -- Embedding Hall (Gym 3) ----------------------------------------------------------
    r = Room(cat, 21, 16, 'gym_embedding', 'starfield', seed=43)
    r.door(10, 'mat_exit_violet')
    S(r, 'wing_door_train', 2, 0); S(r, 'wing_door_dev', 9, 0); S(r, 'wing_door_test', 16, 0)
    S(r, 'side_door', 14, 0)
    S(r, 'banner_gym', 6, 0) if False else None
    # three clusters: ring + statues of one tint, linked by constellation lines
    clusters = [('gold', 2, 4, ['bird', 'fox', 'fish']), ('cyan', 14, 4, ['robot', 'sprout', 'serpent']),
                ('rose', 8, 10, ['fox', 'serpent', 'bird'])]
    for tint, x0, y0, shapes in clusters:
        auto9(r, 'ring_' + tint, x0, y0, 5, 4)
        for i, shp in enumerate(shapes):
            S(r, f'statue_{shp}_{tint}', x0 + 1 + i, y0 + (1 if i != 1 else 0))
        r.t('detail', 'embed_plaque', x0 + 2, y0 + 3)
    for x in range(7, 14):
        r.t('ground', 'constellation_h', x, 6)
    r.t('ground', 'constellation_node', 7, 6) if False else None
    for k in range(3):
        r.t('ground', 'constellation_d2', 7 - k, 7 + k) if False else None
    r.t('ground', 'constellation_d1', 6, 8); r.t('ground', 'constellation_d1', 7, 9)
    r.t('ground', 'constellation_d2', 14, 8); r.t('ground', 'constellation_d2', 13, 9)
    r.t('ground', 'constellation_node', 10, 6)
    S(r, 'gym_dais', 9, 2) if False else None
    out['embedding'] = r

    # -- Stream Tower: one floor per water level --------------------------------------------
    for level, fl, win in (('trickle', 3, 'mid'), ('healthy', 2, 'low'), ('flood', 4, 'high')):
        r = Room(cat, 17, 12, 'gym_norm', 'gym_norm', seed=45)
        S(r, 'stairs_up_tower', 14, 0, 'ground')
        S(r, 'stairs_down_tower', 1, 2, 'ground')
        S(r, f'tower_window_{win}', 4, 0); S(r, f'tower_window_{win}', 9, 0)
        r.t('detail', f'floor_plaque_{fl}', 7, 0)
        # the stream: enters top-middle, snakes to the bottom edge
        path = [(7, y) for y in range(2, 6)] + [(x, 5) for x in range(8, 12)] + \
               [(11, y) for y in range(6, 11)]
        conn(r, f'channel_{level}', path)
        S(r, f'init_dial_{"low" if level == "trickle" else "high" if level == "flood" else "mid"}', 3, 5)
        if level != 'trickle':
            S(r, 'norm_fountain', 13, 6)
        if level == 'trickle':
            S(r, 'sleep_mat', 4, 8); S(r, 'sleep_mat', 13, 7)
        if level == 'flood':
            fl_cells = {(x, y) for x in range(8, 13) for y in range(6, 11)} - set(path)
            fl_cells |= {(x, y) for x in range(5, 7) for y in range(2, 5)}
            conn(r, 'flood_floor', fl_cells, layer='detail')
        out['tower_' + level] = r

    # -- SFO terminal --------------------------------------------------------------------------
    r = Room(cat, 22, 15, 'terminal', 'terminal', seed=47)
    r.door(10, 'mat_exit_teal')
    S(r, 'departure_board_sfo', 8, 0)
    for i, x in enumerate((2, 3, 4, 5)):
        r.t('detail', f'checkin_sign_{i + 1}', x, 0) if i % 2 == 0 else None
    counter(r, 'checkin', 2, 6, 4)
    S(r, 'dutyfree_shelf', 18, 1)
    S(r, 'dutyfree_shelf', 15, 1) if False else None
    S(r, 'security_gate', 9, 6)
    S(r, 'xray_scanner', 5, 6)
    r.t('detail', 'rope_l', 11, 7) if False else None
    for x in (11, 12):
        r.t('detail', 'rope_m' if x == 11 else 'rope_r', x, 7)
    r.t('detail', 'rope_l', 10, 7) if False else None
    auto9(r, 'carousel', 15, 9, 4, 3, layer='detail')
    for y in range(9, 14):
        for x in range(2, 9):
            r.t('ground', 'floor_terminal_carpet' if (x + y) % 5 else 'floor_terminal_carpet_alt', x, y)
    for y in (10, 12):
        S(r, 'gate_seats', 2, y); S(r, 'gate_seats', 6, y)
    S(r, 'plant_fig', 13, 2)
    out['terminal'] = r

    # -- Cabin (flight scene) -------------------------------------------------------------------
    r = Room(cat, 9, 12, 'cabin', 'cabin', seed=49)
    for y in range(2, 11):
        r.t('ground', 'floor_cabin_aisle_v', 4, y)
    for y in range(3, 11):
        for x in (1, 2, 3, 5, 6, 7):
            r.t('detail', 'cabin_seat_s', x, y) if y % 2 == 1 else None
    out['cabin'] = r
    return out


def render_frame(room, sheet, anims, f, scale=1, crop=None):
    saved = {k: [row[:] for row in g] for k, g in room.L.items()}
    for k, g in room.L.items():
        for y, row in enumerate(g):
            for x, v in enumerate(row):
                if v in anims:
                    seq = anims[v]
                    row[x] = seq[f % len(seq)]
    img = room.render(sheet, scale, crop)
    room.L = saved
    return img


def main():
    sheet = Image.open(os.path.join(PV.TS, 'interior.png')).convert('RGBA')
    cat = json.load(open(os.path.join(PV.TS, 'interior.catalog.json')))
    tsj = json.load(open(os.path.join(PV.TS, 'interior.tsj')))
    anims = {e['id']: [a['tileid'] for a in e['animation']] for e in tsj['tiles'] if 'animation' in e}
    rooms = make(cat)
    for name, room in rooms.items():
        room.render(sheet, 3).save(os.path.join(PV.OUTDIR, f's3_room_{name}.png'))
        cw, ch = min(room.w, 15) * T, min(room.h, 10) * T
        x0 = max(0, (room.w * T - 240) // 2)
        y0 = max(0, (room.h * T - 160) // 2) if name != 'library' else room.h * T - 160
        frame = Image.new('RGBA', (240, 160), (40, 34, 46, 255))
        r1 = room.render(sheet, 1, (x0, y0, x0 + cw, y0 + ch))
        frame.alpha_composite(r1, ((240 - cw) // 2, (160 - ch) // 2))
        frame.resize((960, 640), Image.NEAREST).save(os.path.join(PV.OUTDIR, f's3_frame_{name}.png'))
    for name in ('tower_flood', 'terminal', 'embedding'):
        room = rooms[name]
        frs = [render_frame(room, sheet, anims, f, 2) for f in range(6)]
        frs[0].save(os.path.join(PV.OUTDIR, f's3_anim_{name}.gif'), save_all=True,
                    append_images=frs[1:], duration=300, loop=0)
    print('stage 3 rooms ->', PV.OUTDIR)


if __name__ == '__main__':
    main()
