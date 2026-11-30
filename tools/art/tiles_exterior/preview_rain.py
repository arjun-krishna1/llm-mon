#!/usr/bin/env python3
"""ART-S5 sample maps proving the rain set composes: a Seattle waterfront, a Cascades
pass (forest, ferns, gravel road, lake, dam, data centre) and a ferry deck, built with
the real map DSL from catalog names only (exterior + exterior_rain).

    python3 tools/art/tiles_exterior/preview_rain.py

Writes docs/art/rain_sample_{seattle,cascade,ferry}_2x.png (not game maps).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import preview_snow as PS  # noqa: E402
from preview_snow import MapDef, h32, rect  # noqa: E402

ROOT = PS.ROOT
TS = ['exterior', 'exterior_rain']
R = 'exterior_rain'
DOCS = os.path.join(ROOT, 'docs', 'art')


def has(name):
    c = PS.cat(R)
    return name in c['stamps'] or name in c['tiles']


def st(m, name, x, y):
    if has(name):
        m.stamp(name, x, y, tileset=R)


def fill(m, cells, pre, mix):
    for (x, y) in cells:
        h = h32(x, y, 5) % 100
        acc = 0
        for v, p in mix:
            acc += p
            if h < acc:
                m.tile('ground', x, y, pre + v, tileset=R)
                break


def seattle():
    W, H = 46, 30
    m = MapDef('_rain_seattle', W, H, tilesets=TS)
    allc = rect(0, 0, W - 1, H - 1)
    fill(m, allc, 'wet_pave_', [('a', 40), ('b', 20), ('c', 20), ('d', 20)])
    road = rect(0, 12, W - 1, 15)
    PS.blob(m, road, 'wet_road', ts=R, variants=lambda x, y: 1 if y == 13 and x % 2 == 0 else None)
    sea = rect(0, 23, W - 1, H - 1)
    pier = rect(30, 21, 36, H - 1) - rect(30, 21, 36, 22) | rect(31, 20, 35, 22)
    pier = rect(31, 21, 35, H - 1)
    PS.blob(m, sea - pier, 'harbour', ts=R, material=sea)
    PS.blob(m, pier, 'pier_deck', ts=R)
    PS.conn(m, {(x, 22) for x in range(0, 30)}, 'seawall_rail', ts=R)
    for x, y in ((5, 18), (12, 19), (22, 17), (40, 18), (8, 10)):
        m.tile('ground', x, y, 'puddle', tileset=R)
    m.tile('ground', 17, 18, 'puddle_small', tileset=R)
    for x in range(2, 30, 3):
        m.tile('ground', x, 20, 'cobble_wet_a' if x % 2 else 'cobble_wet_b', tileset=R)
    st(m, 'waterfront_market', 1, 4)
    st(m, 'coffee_shop', 11, 5)
    st(m, 'coffee_roaster', 17, 5)
    st(m, 'sky_needle', 22, 2)
    st(m, 'glass_office', 26, 3)
    st(m, 'glass_tower', 33, 2)
    st(m, 'gym_attention', 38, 5)
    st(m, 'warehouse_brick', 2, 16)
    st(m, 'ferry_terminal', 37, 16)
    st(m, 'market_stall_fish', 11, 17)
    st(m, 'market_stall_flowers', 15, 17)
    for x in (10, 20, 30):
        st(m, 'streetlamp_rain', x, 10)
    for x, n in ((19, 'newspaper_box'), (21, 'trash_bin'), (25, 'parking_meter'), (28, 'drain_grate'),
                 (27, 'fish_crate'), (23, 'cafe_table')):
        m.tile('detail' if n != 'drain_grate' else 'ground', x, 18 if n != 'drain_grate' else 16, n, tileset=R)
    m.tile('detail', 32, 24, 'cleat', tileset=R)
    m.tile('detail', 34, 26, 'bollard_dock', tileset=R)
    st(m, 'sign_ferry', 29, 19)
    st(m, 'ferry_boat', 18, 23) if False else None
    return m


def cascade():
    W, H = 44, 30
    m = MapDef('_rain_cascade', W, H, tilesets=TS)
    fill(m, rect(0, 0, W - 1, H - 1), 'moss_', [('a', 40), ('b', 20), ('c', 15), ('d', 25)])
    if 'forest_rain' in PS.cat(R)['autotiles']:
        PS.forest(m, [(x, 0) for x in range(0, W, 2)] + [(x, 2) for x in range(0, 10, 2)], name='forest_rain', ts=R)
    road = rect(10, 5, 13, H - 1) | rect(14, 18, W - 1, 21)
    PS.blob(m, road, 'gravel_road', ts=R)
    PS.conn(m, {(9, y) for y in range(6, 28)}, 'guardrail', ts=R)
    ferns = rect(2, 8, 7, 12) | rect(16, 8, 22, 11)
    for (x, y) in ferns:
        m.tile('ground', x, y, 'fern_top' if (x, y - 1) not in ferns else 'fern', tileset=R)
    lake = rect(2, 18, 8, 26) | rect(3, 17, 6, 17)
    PS.blob(m, lake, 'lake_shore', ts=R)
    for n, x, y in (('fir', 24, 5), ('cedar', 27, 5), ('maple_moss', 30, 5), ('fir', 14, 12),
                    ('boulder_moss', 17, 14), ('log_moss', 20, 15), ('sign_pass', 14, 16)):
        st(m, n, x, y)
    for n, x, y in (('rock_moss', 22, 13), ('stump_moss', 23, 15), ('fern_bush', 15, 9)):
        m.tile('detail', x, y, n, tileset=R)
    st(m, 'datacentre_hall', 30, 23)
    st(m, 'cooling_tower', 25, 23)
    st(m, 'ranger_station', 30, 11)
    # dam strip
    for x in range(36, 44):
        m.tile('ground', x, 4, 'concrete_a', tileset=R)
        m.tile('ground', x, 5, 'dam_face_top', tileset=R)
        m.tile('ground', x, 6, 'spillway' if x in (39, 40) else 'dam_face_a', tileset=R)
        m.tile('ground', x, 7, 'spillway' if x in (39, 40) else 'dam_face_b', tileset=R)
        m.tile('ground', x, 8, 'spillway_foot', tileset=R)
    PS.conn(m, {(x, 3) for x in range(36, 44)}, 'dam_parapet', ts=R)
    st(m, 'hydro_house', 37, 11)
    return m


def ferry():
    W, H = 22, 14
    m = MapDef('_rain_ferry', W, H, tilesets=TS)
    sea = rect(0, 0, W - 1, H - 1)
    PS.blob(m, sea, 'harbour', ts=R)
    deck = rect(2, 3, 19, 11)
    for (x, y) in deck:
        n = 'ferry_deck_line_h' if y == 9 else 'ferry_deck_b' if (x + y) % 5 == 0 else 'ferry_deck_a'
        m.tile('ground', x, y, n, tileset=R)
    edge = {(x, 2) for x in range(2, 20)} | {(x, 12) for x in range(2, 20)} | \
        {(1, y) for y in range(2, 13)} | {(20, y) for y in range(2, 13)}
    PS.conn(m, edge, 'ferry_rail', ts=R)
    st(m, 'ferry_wheelhouse', 8, 3)
    st(m, 'ferry_funnel', 14, 3)
    st(m, 'ferry_bench', 3, 7)
    st(m, 'ferry_bench', 16, 7)
    for n, x, y in (('ferry_vent', 5, 4), ('ferry_bollard', 3, 11), ('life_ring_post', 18, 11)):
        m.tile('detail', x, y, n, tileset=R)
    m.tile('ground', 11, 10, 'ferry_hatch', tileset=R)
    return m


def main():
    os.makedirs(DOCS, exist_ok=True)
    for name, fn, chars in (('seattle', seattle, [('player', 20, 19), ('barista', 13, 19)]),
                            ('cascade', cascade, [('player', 11, 15), ('hiker', 12, 20)]),
                            ('ferry', ferry, [('player', 10, 8), ('rival', 12, 8)])):
        img = PS.render(fn(), chars)
        img.resize((img.width * 2, img.height * 2), 0).save(os.path.join(DOCS, 'rain_sample_%s_2x.png' % name))
        print('wrote', name)


if __name__ == '__main__':
    main()
