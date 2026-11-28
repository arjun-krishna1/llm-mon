#!/usr/bin/env python3
"""Stage 2 demo scenes, composed ONLY from the published catalog (like a mapper):

  preview/s2_caltrain_3x.png  + s2_caltrain_frame_4x.png   (platform, parked train)
  preview/s2_menlo_3x.png     + s2_menlo_frame_4x.png      (street, campus, Bigram Gym)
  preview/s2_gradient_frame_4x.png                          (Gradient Gym facade in SoMa)
"""
import json
import os

from PIL import Image

import preview as PV
from preview import Map, rect, T

OUT = PV.PV


def grass(m):
    for y in range(m.h):
        for x in range(m.w):
            h = (x * 73856093 ^ y * 19349663) % 100
            v = 'a' if h < 40 else 'd' if h < 70 else 'b' if h < 85 else 'c'
            m.tile('ground', x, y, 'grass_' + v)


def conn_fill(m, name, cells, layer='detail'):
    by = m.cat['autotiles'][name]['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        conn = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)),
                                              ('w', (-1, 0))) if (x + dx, y + dy) in cells)
        m.set(layer, x, y, by[conn])


def hedge_tall(m, cells):
    by = m.cat['autotiles']['hedge_tall']['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        conn = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)),
                                              ('w', (-1, 0))) if (x + dx, y + dy) in cells)
        m.set('detail', x, y, by[conn]['base'])
        if by[conn]['cap'] >= 0:
            m.set('over', x, y - 1, by[conn]['cap'])


def rail(m, cells):
    """Track cells -> byConnection; dead ends get buffer stops."""
    conn_fill(m, 'rail', cells, layer='ground')


def platform(m, x0, y0, x1, y1, steps=()):
    P = m.cat['autotiles']['platform']
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            v = 'n' if y == y0 else 's' if y == y1 else ''
            hz = 'w' if x == x0 else 'e' if x == x1 else ''
            k = (v + hz) or 'c'
            m.set('ground', x, y, P[k])
    for x in range(x0, x1 + 1):
        k = 'face_l' if x == x0 else 'face_r' if x == x1 else 'face_m'
        if x in steps:
            k = 'steps'
        m.set('detail', x, y1 + 1, P[k])


def forest_with_spurs(m, anchors, spurs):
    """spurs: list of ('w'|'e', ax, ay): place forest_spur_* at the edge tree
    (ax, ay) that has another edge tree at (ax, ay+2)."""
    m.forest(anchors)
    for side, ax, ay in spurs:
        if side == 'w':
            m.stamp('forest_spur_w', ax - 1, ay + 1)
        else:
            m.stamp('forest_spur_e', ax + 1, ay + 1)


def caltrain(cat):
    W, H = 40, 24
    m = Map(cat, W, H)
    grass(m)
    # gravel service path + track
    m.area('gravel', rect(0, 4, 39, 5))
    track = {(x, 7) for x in range(0, 37)} | {(37, 7)}
    rail(m, track)
    rail(m, {(x, 9) for x in range(4, 40)} | {(3, 9)})
    # level crossing road at x=30..31: replace with deck pieces
    R = cat['autotiles']['rail']
    for y in (7, 9):
        for x in (30, 31):
            m.set('ground', x, y, R['crossing_h'])
    # the road treats the crossing cells as paving, so its kerbs run straight through
    m.area('pavement', rect(30, 0, 31, 23))
    for y in (7, 9):
        for x in (30, 31):
            m.set('ground', x, y, R['crossing_h'])
    m.stamp('crossing_gate', 29, 5)
    m.stamp('crossing_gate', 32, 10)
    # platform south of track 9
    platform(m, 2, 10, 27, 13, steps=(14, 15))
    m.area('pavement', rect(12, 15, 17, 17))
    m.stamp('station_shelter', 6, 10)
    m.stamp('station_shelter', 19, 10)
    m.stamp('station_sign_menlo', 11, 11)
    m.stamp('ticket_machine', 16, 11)
    m.stamp('ticket_machine', 17, 11)
    m.stamp('bench', 24, 12)
    m.tile('detail', 3, 12, 'bollard')
    # parked train on track 9
    m.stamp('train_car_a', 4, 7)
    m.stamp('train_car_b', 10, 7)
    # dry grass trackside (north)
    tg = rect(2, 0, 12, 2)
    for (x, y) in tg:
        m.tile('ground', x, y, 'tall_grass_dry' if (x, y - 1) in tg else 'tall_grass_dry_top')
    tg2 = rect(20, 1, 27, 2)
    for (x, y) in tg2:
        m.tile('ground', x, y, 'tall_grass_dry' if (x, y - 1) in tg2 else 'tall_grass_dry_top')
    # chain-link fence along the track (north side of gravel)
    conn_fill(m, 'fence_chainlink', {(x, 3) for x in range(0, 29)})
    conn_fill(m, 'fence_chainlink', {(x, 18) for x in range(0, 12)} | {(11, y) for y in range(15, 18)})
    for x in (14, 26, 36):
        m.stamp('power_pole', x, 0)
    # overpass: road bridge over a footpath going south (x=34..35)
    m.area('path', rect(34, 11, 35, 23))
    m.stamp('overpass_l', 33, 15)
    m.stamp('overpass_m', 34, 15)
    m.stamp('overpass_m', 35, 15)
    m.stamp('overpass_r', 36, 15)
    for x in range(37, 40):
        m.stamp('overpass_m' if x % 3 else 'overpass_pillar', x, 15)
    m.stamp('streetlight_modern', 26, 15)
    m.tile('detail', 20, 16, 'scooter')
    m.tile('detail', 5, 20, 'pigeon'); m.tile('detail', 7, 21, 'pigeon')
    tg3 = rect(14, 19, 26, 22)
    for (x, y) in tg3:
        m.tile('ground', x, y, 'tall_grass_dry' if (x, y - 1) in tg3 else 'tall_grass_dry_top')
    return m


def menlo(cat):
    W, H = 44, 30
    m = Map(cat, W, H)
    grass(m)
    # forest band west with spurs
    anchors = set()
    for ay in range(-1, H, 2):
        anchors |= {(0, ay)}
    for ax in range(0, 44, 2):
        anchors |= {(ax, -1)}
    forest_with_spurs(m, anchors, [('e', 0, 3), ('e', 0, 11), ('e', 0, 19)])
    # street: sidewalk band + pavement road
    m.area('sidewalk', rect(3, 15, 43, 15) | rect(3, 19, 43, 19) | rect(20, 2, 21, 14))
    m.area('pavement', rect(3, 16, 43, 18))
    for x in range(24, 26):
        for y in range(16, 19):
            m.tile('ground', x, y, 'crosswalk')
    # campus north-east: gate, booth, HQ, wing, plaza
    m.area('pavement', rect(23, 2, 43, 14))
    m.stamp('campus_hq', 29, 2)
    m.stamp('campus_wing', 38, 5)
    m.stamp('campus_wing', 23, 5)
    m.stamp('fountain_modern', 33, 10)
    m.stamp('leaderboard_screen', 28, 11)
    m.stamp('banner_pole', 27, 11)
    m.stamp('banner_pole', 38, 11)
    m.stamp('campus_gate', 33, 13)
    m.stamp('security_booth', 36, 11)
    hedge_tall(m, {(x, 14) for x in range(23, 33)} | {(x, 14) for x in range(36, 44)})
    m.stamp('robotaxi', 39, 16)
    m.stamp('sand_hill_sign', 21, 12)
    # suburb west: lawns, ranch houses, oaks
    for y in range(9, 15):
        for x in range(4, 19):
            m.tile('ground', x, y, 'lawn_a' if x % 2 else 'lawn_b')
    m.stamp('house_ranch', 4, 6)
    m.stamp('house_ranch', 12, 3) if False else None
    m.stamp('vc_office', 13, 5)
    m.stamp('oak_tree', 3, 15 - 4 + 4) if False else None
    for x in (5, 14):
        m.stamp('oak_tree', x, 20)
    hedge_tall(m, {(x, 14) for x in range(4, 12)})
    m.stamp('coffee_cart', 18, 12)
    m.tile('detail', 10, 11, 'goose'); m.tile('detail', 12, 12, 'goose')
    m.tile('detail', 16, 13, 'scooter')
    # south: Bigram Gym + houses
    m.area('pavement', rect(23, 20, 31, 29))
    m.stamp('gym_bigram', 24, 20) if False else None
    m.stamp('gym_bigram', 24, 21)
    m.stamp('house_ranch', 33, 24)
    m.tile('detail', 22, 26, 'pigeon')
    m.stamp('streetlight_modern', 22, 18) if False else None
    for x in (9, 18, 30):
        m.stamp('streetlight_modern', x, 18)
    return m


def gradient(cat):
    W, H = 22, 14
    m = Map(cat, W, H)
    grass(m)
    m.area('pavement', rect(0, 9, 21, 13) | rect(2, 1, 19, 8))
    m.stamp('gym_gradient', 7, 2)
    m.stamp('gym', 14, 0) if False else None
    m.stamp('streetlight_modern', 5, 6)
    m.stamp('streetlight_modern', 15, 6)
    m.tile('detail', 6, 8, 'planter'); m.tile('detail', 15, 8, 'planter')
    m.tile('detail', 12, 10, 'pigeon')
    m.stamp('coffee_cart', 17, 4)
    m.stamp('kiosk', 3, 6)
    return m


def save(m, name, sheet, anims, frame_xy, chars=()):
    img = m.render(sheet, 0, anims, chars)
    img.resize((img.width * 3, img.height * 3), Image.NEAREST).save(os.path.join(OUT, f's2_{name}_3x.png'))
    fx, fy = frame_xy
    fr = img.crop((fx, fy, fx + 240, fy + 160))
    fr.resize((960, 640), Image.NEAREST).save(os.path.join(OUT, f's2_{name}_frame_4x.png'))


def char(nm, x, y, row=0):
    p = os.path.join(PV.CHARS, nm + '.png')
    if not os.path.exists(p):
        return []
    im = Image.open(p).convert('RGBA')
    return [(im.crop((0, row * 24, 16, row * 24 + 24)), x * T, y * T - 8)]


def main():
    sheet = Image.open(os.path.join(PV.TS, 'exterior.png')).convert('RGBA')
    cat = json.load(open(os.path.join(PV.TS, 'exterior.catalog.json')))
    tsj = json.load(open(os.path.join(PV.TS, 'exterior.tsj')))
    anims = PV.load_anims(tsj)
    save(caltrain(cat), 'caltrain', sheet, anims, (2 * T, 3 * T),
         char('player', 15, 13, 3) + char('techie', 21, 12, 0))
    save(menlo(cat), 'menlo', sheet, anims, (22 * T, 4 * T),
         char('player', 34, 15, 3) + char('woman', 27, 17, 2))
    m = menlo(cat)
    img = m.render(sheet, 0, anims)
    fr = img.crop((2 * T, 3 * T, 2 * T + 240, 3 * T + 160))
    fr.resize((960, 640), Image.NEAREST).save(os.path.join(OUT, 's2_menlo_suburb_frame_4x.png'))
    fr = img.crop((19 * T, 17 * T, 19 * T + 240, 17 * T + 160))
    fr.resize((960, 640), Image.NEAREST).save(os.path.join(OUT, 's2_menlo_bigram_frame_4x.png'))
    save(gradient(cat), 'gradient', sheet, anims, (0, 0), char('player', 10, 10, 3))
    # animation check gif (caltrain crossing + menlo campus)
    mc = caltrain(cat)
    frames = [mc.render(sheet, f, anims).crop((26 * T, 3 * T, 36 * T, 13 * T)) for f in range(3)]
    frames = [f.resize((f.width * 3, f.height * 3), Image.NEAREST) for f in frames]
    frames[0].save(os.path.join(OUT, 's2_anim_crossing_3x.gif'), save_all=True,
                   append_images=frames[1:], duration=400, loop=0)
    print('stage 2 previews ->', OUT)


if __name__ == '__main__':
    main()
