#!/usr/bin/env python3
"""ART-S4 demo rooms (catalog names only): the Backprop Dojo, a Wave Tower floor, the
conference room, an Ontario house and the post-office sorting room.

    python3 tools/art/tiles_interior/rooms_snow.py [tileset_dir]

-> preview/s4_room_*.png (3x) and preview/s4_frame_*.png (240x160 crop at 4x).
"""
import json
import os
import sys

from PIL import Image

from preview import Room

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))


def S(r, name, x, y, layer='detail'):
    r.stamp(name, x, y, layer)


def conn(r, name, cells, layer='detail'):
    by = r.cat['autotiles'][name]['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0)))
                    if (x + dx, y + dy) in cells)
        r.L[layer][y][x] = by[c]


def make(cat):
    t = cat['tiles']
    out = {}
    # -- Backprop Dojo -----------------------------------------------------------------
    r = Room(cat, 16, 13, 'dojo', 'dojo_boards', seed=5)
    for y in range(4, 10):
        for x in range(3, 13):
            r.L['ground'][y][x] = t['floor_tatami' if (x + y) % 2 else 'floor_tatami_alt'] \
                if (x // 2 + y) % 2 else t['floor_tatami']
    S(r, 'dojo_dais', 6, 1)
    S(r, 'scroll_equation_1', 2, 0); S(r, 'scroll_equation_2', 4, 0); S(r, 'scroll_equation_3', 11, 0)
    S(r, 'hanging_lantern', 3, 0) if False else None
    S(r, 'shoji_door_open', 13, 0)
    S(r, 'dojo_sign', 10, 0) if False else None
    S(r, 'abacus_rack', 1, 1); S(r, 'sliderule_rack', 13, 2) if False else None
    S(r, 'training_dummy', 3, 5); S(r, 'training_dummy', 12, 5)
    S(r, 'paper_lantern', 1, 9); S(r, 'paper_lantern', 14, 9)
    S(r, 'sliderule_rack', 12, 10) if False else None
    r.door(7, 'mat_exit_red')
    out['dojo'] = r
    # -- Wave Tower floor --------------------------------------------------------------
    r = Room(cat, 18, 13, 'wave', 'wave', seed=9)
    S(r, 'wave_stairs_up', 8, 0)
    S(r, 'oscilloscope', 2, 0); S(r, 'oscilloscope', 13, 0)
    S(r, 'speaker', 1, 2); S(r, 'speaker', 16, 2)
    S(r, 'wave_stair_d1', 2, 5); S(r, 'wave_stair_d2', 4, 5); S(r, 'wave_stair_d4', 7, 5)
    S(r, 'wave_stair_d8', 2, 8)
    S(r, 'wave_stair_d4_v', 14, 4)
    conn(r, 'cable', [(x, 11) for x in range(2, 9)] + [(2, y) for y in range(9, 11)] + [(11, y) for y in range(3, 11)] +
         [(x, 3) for x in range(12, 16)])
    S(r, 'wave_dais', 11, 9) if False else None
    r.door(8, 'mat_exit_violet')
    out['wave'] = r
    # -- Conference room ---------------------------------------------------------------
    r = Room(cat, 16, 12, 'conference', 'conference', seed=3)
    for i, x in enumerate((2, 3, 4)):
        pass
    for k in range(6):
        S(r, 'pause_lever_up' if False else 'banner_band_%d' % (k % 5 + 1), 1 + k * 2 + (0 if k < 3 else 2), 0) if k < 0 else None
    S(r, 'banner_band_1', 2, 0); S(r, 'banner_band_2', 3, 0); S(r, 'banner_band_3', 12, 0)
    S(r, 'banner_band_4', 13, 0); S(r, 'banner_band_5', 14, 0)
    # pause console: 6 cells, wall rows 1-2
    for i in range(6):
        r.L['detail'][1][5 + i] = t['pause_top_lit' if i < 2 else 'pause_top']
        r.L['detail'][2][5 + i] = t['pause_slots_%d' % (2 if i < 2 else 1 if i == 2 else 0)]
    S(r, 'pause_lever_up', 11, 1)
    # long table rows 5-6, x 3..12
    y = 5
    for x in range(3, 13):
        p = 'l' if x == 3 else 'r' if x == 12 else 'm'
        top = 'ctable_%s_top' % p
        if p == 'm' and x % 2 == 0:
            top = 'ctable_m_top_card%d' % (x % 6)
        r.L['detail'][y][x] = t[top]
        r.L['detail'][y + 1][x] = t['ctable_%s' % p]
    for x in range(4, 12, 2):
        r.L['detail'][4][x] = t['chair_s'] if 'chair_s' in t else -1
        r.L['detail'][8][x] = t['chair_n'] if 'chair_n' in t else -1
    r.door(7, 'mat_exit_teal')
    out['conference'] = r
    # -- Ontario house -----------------------------------------------------------------
    r = Room(cat, 12, 10, 'home', 'wood_a', seed=2)
    S(r, 'wood_stove', 2, 1)
    S(r, 'hockey_sticks', 9, 1)
    S(r, 'toque_hooks', 6, 0)
    S(r, 'snow_shovel', 10, 1)
    r.L['detail'][8][4] = t['boots_mat']
    S(r, 'table', 5, 4) if 'table' in cat['stamps'] else None
    r.door(5, 'mat_exit_green')
    out['house'] = r
    # -- Sorting room ------------------------------------------------------------------
    r = Room(cat, 16, 12, 'post', 'post_boards', seed=7)
    S(r, 'pigeonholes_3x2', 1, 1); S(r, 'pigeonholes_2x2', 4, 1); S(r, 'pigeonholes_3x2', 11, 1)
    S(r, 'letter_chute', 8, 0); S(r, 'pigeonholes_2x2', 9, 1) if False else None
    S(r, 'stamp_machine', 7, 4)
    S(r, 'sorting_table', 3, 6); S(r, 'sorting_table', 11, 6)
    r.L['detail'][9][2] = t['mail_sack']; r.L['detail'][9][13] = t['mail_sack']; r.L['detail'][8][14] = t['mail_sack']
    for (x, y, k) in ((6, 9, 1), (9, 8, 2), (8, 10, 1), (12, 4, 2)):
        r.L['detail'][y][x] = t['envelopes_floor_%d' % k]
    r.door(7, 'mat_exit_green')
    out['sorting'] = r
    return out


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
    cat = json.load(open(os.path.join(d, 'interior.catalog.json')))
    sheet = Image.open(os.path.join(d, 'interior.png')).convert('RGBA')
    out = os.path.join(HERE, 'preview')
    os.makedirs(out, exist_ok=True)
    for name, r in make(cat).items():
        img = r.render(sheet, scale=1)
        img.resize((img.width * 3, img.height * 3), Image.NEAREST).save(os.path.join(out, 's4_room_%s.png' % name))
        fr = img.crop((0, 0, min(240, img.width), min(160, img.height)))
        fr.resize((fr.width * 4, fr.height * 4), Image.NEAREST).save(os.path.join(out, 's4_frame_%s.png' % name))
    print('rooms:', ', '.join(make(cat)))


if __name__ == '__main__':
    main()
