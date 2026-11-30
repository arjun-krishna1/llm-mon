#!/usr/bin/env python3
"""ART-S5 demo rooms (catalog names only): a Cascade Data Centre hall, the Token Works
(Gym 8) and the Attention Gym (Gym 7).

    python3 tools/art/tiles_interior/rooms_rain.py

-> docs/art/rain_room_{datacentre,token,attention}_3x.png
"""
import json
import os
import sys

from PIL import Image

from preview import Room
from rooms_snow import S, conn

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))


def make(cat):
    t = cat['tiles']
    out = {}
    # -- data centre: hot / cold aisles, CRACs, switchgear, monitor wall, vault --------
    r = Room(cat, 18, 13, 'datacentre', 'raised', seed=4)
    for y in range(3, 12):
        for x in range(1, 17):
            r.L['ground'][y][x] = t['floor_raised_alt'] if (x + y) % 4 == 0 else t['floor_raised']
    for x in range(2, 16):
        r.L['ground'][6][x] = t['floor_raised_cold']
        r.L['ground'][9][x] = t['floor_raised_hot']
    S(r, 'monitor_wall', 2, 0)
    S(r, 'vault_door_closed', 13, 0)
    S(r, 'switchgear_on', 7, 1)
    S(r, 'switchgear_off', 9, 1)
    for x in range(2, 15):
        S(r, 'rack_cold_lit' if x % 5 else 'rack_cold_dark', x, 4)
        S(r, 'rack_hot_lit' if x % 6 else 'rack_hot_dark', x, 7)
    S(r, 'crac_unit', 15, 4)
    S(r, 'crac_unit', 15, 8)
    conn(r, 'cable_tray', [(x, 5) for x in range(1, 17)] + [(8, y) for y in range(2, 5)], layer='over')
    r.door(8, 'mat_exit_teal')
    out['datacentre'] = r
    # -- Token Works -------------------------------------------------------------------
    r = Room(cat, 16, 12, 'press', 'press', seed=6)
    S(r, 'type_case', 1, 1); S(r, 'type_case', 13, 1)
    S(r, 'print_line', 4, 0); S(r, 'print_line', 10, 0)
    S(r, 'letterpress', 3, 3); S(r, 'letterpress', 11, 3)
    for i, ch in enumerate('TOKEN'):
        r.L['detail'][6][5 + i] = t['type_' + ch.lower()]
    r.L['detail'][8][4] = t['type_merge_l']; r.L['detail'][8][5] = t['type_merge_m']
    r.L['detail'][8][6] = t['type_merge_r']
    r.L['detail'][8][9] = t['type_block']; r.L['detail'][8][10] = t['type_block_lit']
    r.L['detail'][9][2] = t['paper_stack']; r.L['detail'][9][13] = t['ink_roller']
    r.L['ground'][7][12] = t['floor_press_alt']
    r.door(7, 'mat_exit_red')
    out['token'] = r
    # -- Attention Gym -----------------------------------------------------------------
    r = Room(cat, 16, 12, 'attention', 'attention', seed=8)
    for x in (3, 6, 9, 12):
        S(r, 'statue_bust_lit' if x == 9 else 'statue_bust', x, 2)
    S(r, 'statue_pedestal', 1, 2)
    r.L['detail'][8][2] = t['spot_lamp_e']
    for x in range(3, 9):
        r.L['detail'][8][x] = t['beam_h']
    r.L['detail'][8][9] = t['beam_cross']
    for y in range(4, 8):
        r.L['detail'][y][9] = t['beam_v']
    r.L['detail'][9][9] = t['spot_lamp_n']
    r.L['ground'][6][13] = t['floor_attention_alt']
    r.door(7, 'mat_exit_teal')
    out['attention'] = r
    return out


def main():
    d = os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
    cat = json.load(open(os.path.join(d, 'interior.catalog.json')))
    sheet = Image.open(os.path.join(d, 'interior.png')).convert('RGBA')
    out = os.path.join(ROOT, 'docs', 'art')
    os.makedirs(out, exist_ok=True)
    for name, r in make(cat).items():
        img = r.render(sheet, scale=1)
        img.resize((img.width * 3, img.height * 3), Image.NEAREST).save(os.path.join(out, 'rain_room_%s_3x.png' % name))
    print('rooms:', ', '.join(make(cat)))


if __name__ == '__main__':
    main()
