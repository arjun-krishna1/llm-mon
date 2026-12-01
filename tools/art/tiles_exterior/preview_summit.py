#!/usr/bin/env python3
"""ART-S6 sample maps proving the summit set composes: the Summit base town, a Victory
Road mountain trail (ledges, cliffs, a chasm with a rope bridge, a cave mouth) and the
observatory peak over the cloud sea, built with the real map DSL from catalog names only
(exterior + exterior_summit).

    python3 tools/art/tiles_exterior/preview_summit.py

Writes docs/art/summit_sample_{town,trail,peak}_2x.png (not game maps).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import preview_snow as PS  # noqa: E402
from preview_snow import MapDef, h32, rect  # noqa: E402

ROOT = PS.ROOT
TS = ['exterior', 'exterior_summit']
S = 'exterior_summit'
DOCS = os.path.join(ROOT, 'docs', 'art')


def has(name):
    c = PS.cat(S)
    return name in c['stamps'] or name in c['tiles']


def st(m, name, x, y):
    if has(name):
        m.stamp(name, x, y, tileset=S)
    else:
        print('missing stamp', name)


def t(m, layer, x, y, name):
    m.tile(layer, x, y, name, tileset=S)


def fill(m, cells, pre, mix):
    for (x, y) in cells:
        h = h32(x, y, 5) % 100
        acc = 0
        for v, p in mix:
            acc += p
            if h < acc:
                m.tile('ground', x, y, pre + v, tileset=S)
                break


ROCK = [('a', 40), ('b', 20), ('c', 20), ('d', 20)]


def town():
    W, H = 44, 30
    m = MapDef('_summit_town', W, H, tilesets=TS)
    fill(m, rect(0, 0, W - 1, H - 1), 'alpine_grass_', ROCK)
    fill(m, rect(0, 0, W - 1, 6), 'alpine_rock_', ROCK)
    PS.blob(m, rect(0, 0, W - 1, 3), 'snow_patch', ts=S)
    PS.forest(m, [(x, 4) for x in range(0, 12, 2)] + [(x, 4) for x in range(32, W, 2)], name='forest_alpine', ts=S)
    road = rect(19, 7, 22, H - 1) | rect(2, 17, W - 3, 19)
    PS.blob(m, road, 'summit_path', ts=S)
    st(m, 'summit_lodge', 3, 8)
    st(m, 'summit_center', 11, 9)
    st(m, 'summit_mart', 25, 9)
    st(m, 'chalet_a', 31, 9)
    st(m, 'chalet_b', 37, 9)
    st(m, 'cablecar_station', 4, 21)
    st(m, 'cablecar_pylon', 14, 21)
    st(m, 'cablecar_cabin', 16, 19)
    st(m, 'lamp_summit', 18, 14)
    st(m, 'lamp_summit', 23, 14)
    st(m, 'bunting_pole', 17, 20)
    st(m, 'bunting_pole', 24, 20)
    PS.conn(m, {(x, 20) for x in range(17, 25)}, 'bunting', layer='over', ts=S)
    st(m, 'bench_alpine', 26, 21)
    st(m, 'trail_sign', 23, 6)
    st(m, 'viewer_scope', 28, 21)
    st(m, 'pine_wind', 30, 22)
    st(m, 'pine_wind', 36, 24)
    st(m, 'fir_alpine', 40, 21)
    patch = rect(30, 26, 40, 28)
    for (x, y) in patch:
        t(m, 'ground', x, y, 'heather_top' if (x, y - 1) not in patch else 'heather')
    for n, x, y in (('cairn', 26, 25), ('ski_rack', 2, 14), ('supply_crate', 9, 14), ('trail_marker', 22, 5)):
        t(m, 'detail', x, y, n)
    t(m, 'ground', 13, 26, 'edelweiss')
    t(m, 'ground', 14, 27, 'edelweiss')
    return m


def trail():
    W, H = 44, 30
    m = MapDef('_summit_trail', W, H, tilesets=TS)
    fill(m, rect(0, 0, W - 1, H - 1), 'alpine_rock_', ROCK)
    fill(m, rect(0, 22, W - 1, H - 1), 'alpine_grass_', ROCK)
    cliff = rect(0, 0, 14, 7) | rect(30, 0, W - 1, 5) | rect(0, 8, 6, 12)
    PS.blob(m, cliff, 'cliff', ts=S)
    st(m, 'cave_mouth', 8, 6)
    st(m, 'cave_mouth_timber', 34, 4)
    chasm = rect(20, 0, 25, 21)
    PS.blob(m, chasm, 'chasm', ts=S)
    for x in range(20, 26):
        t(m, 'ground', x, 12, 'rope_bridge_h_end_w' if x == 20 else 'rope_bridge_h_end_e' if x == 25 else 'rope_bridge_h')
    path = rect(8, 8, 10, 12) | rect(10, 12, 19, 13) | rect(26, 12, 32, 13) | rect(30, 6, 32, 12)
    PS.blob(m, path, 'summit_path', ts=S)
    for x in range(1, 18):
        t(m, 'ground', x, 17, 'rock_ledge_s' if x not in (1, 17) else ('rock_ledge_s_end_w' if x == 1 else 'rock_ledge_s_end_e'))
    t(m, 'ground', 9, 17, 'rock_steps')
    PS.blob(m, rect(28, 16, 38, 20), 'snow_patch', ts=S)
    PS.blob(m, rect(3, 24, 9, 28), 'tarn', ts=S)
    PS.conn(m, {(x, 14) for x in range(26, 34)}, 'rope_fence', ts=S)
    PS.conn(m, {(x, 22) for x in range(12, 30)}, 'stone_wall', ts=S)
    for n, x, y in (('cairn', 14, 10), ('cairn_small', 27, 10), ('boulder_alpine', 17, 15), ('snow_pole', 30, 15),
                    ('snow_pole', 36, 15), ('trail_marker', 11, 15), ('ice_patch', 33, 18)):
        t(m, 'ground' if n == 'ice_patch' else 'detail', x, y, n)
    st(m, 'boulder_big', 38, 9)
    st(m, 'cairn_big', 15, 18)
    st(m, 'pine_wind', 36, 23)
    st(m, 'pine_wind', 40, 25)
    st(m, 'fir_alpine', 32, 24)
    patch = rect(14, 24, 26, 27)
    for (x, y) in patch:
        t(m, 'ground', x, y, 'heather_top' if (x, y - 1) not in patch else 'heather')
    for (x, y) in rect(2, 19, 6, 20):
        t(m, 'ground', x, y, 'scree_a' if (x + y) % 2 else 'scree_b')
    return m


def peak():
    W, H = 40, 28
    m = MapDef('_summit_peak', W, H, tilesets=TS)
    fill(m, rect(0, 0, W - 1, H - 1), 'alpine_rock_', ROCK)
    top = {(x, y) for x in range(W) for y in range(H)
           if ((x - 20) / 17.0) ** 2 + ((y - 15) / 11.5) ** 2 <= 1.0}
    sky = rect(0, 0, W - 1, H - 1) - top
    PS.blob(m, sky, 'cloud_sea', ts=S, variants=lambda x, y: (x % 2) + 2 * (y % 2))
    PS.blob(m, {c for c in top if c[1] <= 9}, 'snow_patch', ts=S, material=top | sky)
    st(m, 'observatory', 9, 6)
    st(m, 'radio_dish', 22, 7)
    st(m, 'dish_small', 27, 9)
    st(m, 'radio_mast', 31, 8)
    path = rect(18, 13, 20, 25) | rect(10, 13, 30, 14)
    PS.blob(m, path & top, 'summit_path', ts=S)
    st(m, 'bunting_pole', 9, 15)
    st(m, 'bunting_pole', 15, 15)
    PS.conn(m, {(x, 15) for x in range(9, 16)}, 'bunting', layer='over', ts=S)
    st(m, 'stone_arch', 17, 19)
    st(m, 'cairn_big', 25, 16)
    st(m, 'lamp_summit', 21, 16)
    return m


def league():
    W, H = 30, 20
    m = MapDef('_summit_league', W, H, tilesets=TS)
    fill(m, rect(0, 0, W - 1, H - 1), 'alpine_rock_', ROCK)
    PS.blob(m, rect(0, 0, W - 1, 2), 'cloud_sea', ts=S, variants=lambda x, y: (x % 2) + 2 * (y % 2))
    st(m, 'league_hall', 7, 3)
    path = rect(13, 12, 16, H - 1)
    PS.blob(m, path, 'summit_path', ts=S)
    for x in (11, 18):
        st(m, 'lamp_summit', x, 12)
    st(m, 'bunting_pole', 5, 13)
    st(m, 'bunting_pole', 24, 13)
    return m


def main():
    os.makedirs(DOCS, exist_ok=True)
    for name, fn, chars in (('town', town, [('player', 20, 16), ('hiker', 15, 18)]),
                            ('trail', trail, [('player', 22, 12), ('hiker', 12, 13)]),
                            ('peak', peak, [('player', 19, 18)]),
                            ('league', league, [('player', 14, 15)])):
        img = PS.render(fn(), chars)
        img.resize((img.width * 2, img.height * 2), 0).save(os.path.join(DOCS, 'summit_sample_%s_2x.png' % name))
        print('wrote', name)


if __name__ == '__main__':
    main()
