#!/usr/bin/env python3
"""Stage 3 demo scenes, composed ONLY from the published catalog:

  preview/s3_paloalto_3x.png   + s3_paloalto_frame_4x.png   (quad, library, Embedding Gym)
  preview/s3_mtnview_3x.png    + s3_mtnview_frame_4x.png    (Norm Gym tower, flooded corner, marsh)
  preview/s3_bay_3x.png        + s3_bay_frame_4x.png        (causeway, rough water, salt ponds)
  preview/s3_sfo_3x.png        + s3_sfo_frame_4x.png        (terminal, tarmac, planes)
  preview/s3_anim_3x.gif       (animated tiles: waterfall, flood, chop, lights)
"""
import json
import os

from PIL import Image

import preview as PV
from preview import Map, rect, T
from preview_stage2 import grass, conn_fill, hedge_tall, char

OUT = PV.PV


def tiles(m, layer, cells, name):
    for (x, y) in cells:
        m.tile(layer, x, y, name)


def patch(m, cells, base, top):
    cells = set(cells)
    for (x, y) in cells:
        m.tile('ground', x, y, base if (x, y - 1) in cells else top)


def arcade_run(m, x0, x1, y, opens=(), corner_l=False, corner_r=False):
    for x in range(x0, x1 + 1):
        k = 'm'
        if x == x0:
            k = 'corner_l' if corner_l else 'l'
        elif x == x1:
            k = 'corner_r' if corner_r else 'r'
        elif x in opens:
            k = 'open'
        m.stamp('arcade_' + k, x, y)


def arcade_wing(m, x, y0, y1):
    """North-south wing roof from y0 down to y1 (y1 = the cell above a corner
    column's roof row) - or with an end cap when it stops in the open."""
    for y in range(y0, y1 + 1):
        m.tile('detail', x, y, 'arcade_v')


def deck(m, x0, y0, x1, y1):
    D = m.cat['autotiles']['bridge_deck']
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if y0 == y1:
                k = 'row_w' if x == x0 else 'row_e' if x == x1 else 'row'
            else:
                v = 'n' if y == y0 else 's' if y == y1 else ''
                hz = 'w' if x == x0 else 'e' if x == x1 else ''
                k = (v + hz) or 'c'
            m.set('ground', x, y, D[k])
        m.set('over', x0, y, -1)
    for x in range(x0, x1 + 1):
        m.set('over', x, y0, D['rail_n'])
        m.set('over', x, y1, D['rail_s'])


def paloalto(cat):
    W, H = 46, 32
    m = Map(cat, W, H)
    grass(m)
    # eucalyptus grove north-west + palm avenue up to the gate
    for (x, y) in ((0, 0), (2, 1), (4, 0), (6, 1), (1, 4)):
        m.stamp('eucalyptus', x, y)
    # main quad plaza
    m.area('plaza', rect(10, 9, 37, 25))
    # arcade framing the quad (south run with open arches, wings north)
    arcade_run(m, 10, 21, 22, opens=(13, 18), corner_l=True)
    arcade_run(m, 26, 37, 22, opens=(29, 34), corner_r=True)
    arcade_wing(m, 10, 12, 21)
    arcade_wing(m, 37, 12, 21)
    m.tile('detail', 10, 11, 'arcade_v_end') if False else None
    # library (north centre) + Embedding Gym (east)
    m.stamp('library_main', 19, 3)
    m.stamp('fountain_quad', 22, 14)
    m.stamp('gym_embedding', 28, 9)
    m.stamp('kiosk_poster', 15, 12)
    m.tile('detail', 17, 18, 'pigeon'); m.tile('detail', 27, 19, 'pigeon')
    # palm avenue + the gate south of the quad
    m.area('plaza', rect(21, 26, 25, 28))
    m.stamp('university_gate', 21, 25)
    for y in (27, 29):
        m.stamp('palm_tree', 18, y - 2)
        m.stamp('palm_tree', 26, y - 2)
    # bike lane running east-west south of the arcade
    lane = rect(0, 30, 45, 31) - rect(21, 30, 25, 31)
    m.area('bike_lane', rect(0, 29, 45, 31))
    bl = cat['autotiles']['bike_lane']
    m.set('ground', 6, 30, bl['glyph_h']); m.set('ground', 38, 30, bl['arrow_w'])
    m.set('ground', 9, 30, bl['arrow_e']); m.set('ground', 34, 30, bl['glyph_h'])
    _ = lane
    # town side west: bookshop, bungalows, dorm, food truck
    m.area('sidewalk', rect(0, 26, 17, 27))
    m.stamp('bookshop', 1, 20)
    m.stamp('bungalow', 1, 11)
    m.stamp('bungalow_blue', 1, 15) if False else None
    m.stamp('dorm', 39, 1)
    m.stamp('bungalow_blue', 40, 11)
    m.stamp('food_truck', 12, 26)
    m.stamp('bike_rack', 7, 26)
    m.stamp('streetlight_modern', 9, 25)
    m.stamp('palm_tree', 40, 17)
    m.stamp('palm_tree', 43, 20)
    return m


def mtnview(cat):
    W, H = 44, 30
    m = Map(cat, W, H)
    grass(m)
    # road + sidewalks
    m.area('sidewalk', rect(0, 14, 43, 14) | rect(0, 18, 43, 18))
    m.area('pavement', rect(0, 15, 43, 17))
    for x in (16, 17):
        for y in range(15, 18):
            m.tile('ground', x, y, 'crosswalk')
    # flooded corner (east end of the street): overlay on paving
    fl = rect(33, 15, 40, 18) | rect(35, 13, 38, 14)
    by = cat['autotiles']['flooded_street']['byConnection']
    for (x, y) in fl:
        conn = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)),
                                              ('w', (-1, 0))) if (x + dx, y + dy) in fl)
        m.set('detail2', x, y, by[conn])
    # Norm Gym tower on a plaza north of the road
    m.area('pavement', rect(12, 2, 23, 13))
    m.stamp('gym_norm', 15, 4)
    m.stamp('dry_fountain', 13, 11)
    m.stamp('dry_fountain', 21, 11)
    for i, x in enumerate((2, 4, 6)):
        m.stamp('sculpture_' + 'abc'[i], x, 11)
    m.stamp('office_low', 0, 4) if False else None
    m.stamp('office_low', 25, 5)
    m.stamp('office_low_b', 25, 19)
    m.stamp('shuttle_bus', 3, 15)
    for x in (9, 10, 11):
        m.tile('detail', x, 13, 'bike_colourful')
    m.stamp('streetlight_modern', 30, 12)
    # shoreline park south-west: marsh with a boardwalk, reeds, marsh grass
    marsh = rect(0, 22, 20, 29) - rect(0, 22, 2, 23) - rect(17, 22, 20, 23)
    m.area('marsh', marsh)
    bw = {(x, 25) for x in range(3, 21)} | {(10, y) for y in range(19, 25)}
    conn_fill(m, 'boardwalk', bw, layer='ground')
    for (x, y) in ((4, 23), (8, 22), (14, 23), (6, 28), (15, 27)):
        if (x, y) in marsh:
            m.tile('detail', x, y, 'shoreline_reeds' if x % 2 else 'shoreline_reeds_b')
    patch(m, rect(22, 25, 28, 28), 'marsh_grass', 'marsh_grass_top')
    m.tile('detail', 24, 21, 'goose')
    return m


def bay(cat):
    W, H = 40, 24
    m = Map(cat, W, H)
    grass(m)
    for x in range(W):
        m.tile('ground', x, 0, 'horizon_sky')
        m.tile('ground', x, 1, ['horizon_flat', 'horizon_hills_a', 'horizon_flat', 'horizon_hills_b',
                                'horizon_hills_a', 'horizon_flat', 'horizon_flat'][(x * 5 + x // 3) % 7])
    water = rect(0, 2, 39, 19) - rect(0, 14, 4, 19) - rect(35, 13, 39, 19)
    m.area('bay', water)
    for x in range(W):
        m.tile('ground', x, 2, 'horizon_haze')
    bay_ = cat['autotiles']['bay']
    # rough water patch (needs Normalize) north of the causeway
    for (x, y) in rect(14, 4, 25, 7):
        m.set('ground', x, y, cat['tiles']['rough_water' if (x + y) % 3 else 'rough_water_b'])
    # causeway deck x 3..36, rows 10-11
    deck(m, 4, 10, 35, 11)
    D = cat['autotiles']['bridge_deck']
    m.set('ground', 3, 10, D['abut_w']); m.set('ground', 3, 11, D['abut_w'])
    m.set('ground', 36, 10, D['abut_e']); m.set('ground', 36, 11, D['abut_e'])
    for x in range(7, 34, 5):
        m.tile('detail', x, 12, 'bridge_pylon')
    for (x, y) in ((9, 6), (30, 5), (27, 16)):
        m.tile('detail', x, y, 'buoy')
    # pier off the south shore
    pier = {(8, y) for y in range(16, 20)} | {(9, 16), (10, 16)}
    conn_fill(m, 'pier', pier, layer='ground')
    m.tile('detail', 7, 16, 'pier_post'); m.tile('detail', 11, 16, 'pier_post')
    # salt ponds south
    m.area('salt_pond_pink', rect(15, 20, 22, 23))
    m.area('salt_pond_orange', rect(25, 20, 32, 23))
    _ = bay_
    return m


def sfo(cat):
    W, H = 44, 30
    m = Map(cat, W, H)
    grass(m)
    m.area('pavement', rect(0, 0, 43, 7))
    m.stamp('terminal_facade', 4, 1)
    m.stamp('control_tower', 30, 0)
    m.stamp('streetlight_modern', 4, 6); m.stamp('streetlight_modern', 20, 6)
    # airside fence with gates
    fence = {(x, 9) for x in range(0, 44)}
    conn_fill(m, 'fence_chainlink', fence - {(24, 9), (25, 9)})
    m.tile('detail', 24, 9, 'chainlink_gate_closed')
    m.tile('detail', 25, 9, 'chainlink_gate_open')
    # tarmac
    m.area('tarmac', rect(0, 10, 43, 29))
    tm = cat['autotiles']['tarmac']
    for x in range(1, 43):
        m.set('ground', x, 20, tm['taxi_h'])
    for y in range(11, 20):
        m.set('ground', 22, y, tm['taxi_v'])
    m.set('ground', 22, 20, tm['line_x']) if False else None
    for i, x in enumerate((4, 15, 30)):
        m.set('ground', x, 18, tm['num_%d' % (i + 1)])
        m.set('ground', x + 1, 18, tm['stop_bar'])
    for x in range(1, 43):
        m.set('ground', x, 27, tm['line_h'])
    for x in range(1, 43):
        m.tile('ground', x, 25, 'runway_light_' + 'abc'[x % 3])
        m.tile('ground', x, 29, 'runway_light_' + 'abc'[x % 3]) if False else None
    for (x, y) in rect(36, 11, 41, 13):
        m.set('ground', x, y, tm['hatch'])
    # parked aircraft + ground support
    m.stamp('airliner', 7, 12)
    m.stamp('jet_bridge', 3, 10)
    m.stamp('cargo_plane', 26, 14)
    m.stamp('fuel_truck', 18, 16)
    m.stamp('luggage_cart', 33, 16)
    m.stamp('windsock', 41, 21)
    return m


def save(m, name, sheet, anims, frame_xy, chars=()):
    img = m.render(sheet, 0, anims, chars)
    img.resize((img.width * 3, img.height * 3), Image.NEAREST).save(os.path.join(OUT, f's3_{name}_3x.png'))
    fx, fy = frame_xy
    fr = img.crop((fx, fy, fx + 240, fy + 160))
    fr.resize((960, 640), Image.NEAREST).save(os.path.join(OUT, f's3_{name}_frame_4x.png'))
    return img


def main():
    sheet = Image.open(os.path.join(PV.TS, 'exterior.png')).convert('RGBA')
    cat = json.load(open(os.path.join(PV.TS, 'exterior.catalog.json')))
    tsj = json.load(open(os.path.join(PV.TS, 'exterior.tsj')))
    anims = PV.load_anims(tsj)
    save(paloalto(cat), 'paloalto', sheet, anims, (15 * T, 8 * T),
         char('player', 23, 18, 3) + char('girl', 18, 16, 0))
    save(mtnview(cat), 'mtnview', sheet, anims, (11 * T, 3 * T),
         char('player', 19, 16, 3) + char('man', 36, 16, 2))
    save(bay(cat), 'bay', sheet, anims, (10 * T, 3 * T), char('player', 18, 10, 1))
    save(sfo(cat), 'sfo', sheet, anims, (0, 8 * T), char('player', 24, 11, 0))
    # animation strip: tower waterfall, flood, chop, runway lights
    frames = []
    mv, b, s = mtnview(cat), bay(cat), sfo(cat)
    for f in range(6):
        a = mv.render(sheet, f, anims).crop((13 * T, 3 * T, 25 * T, 19 * T))
        c = b.render(sheet, f, anims).crop((12 * T, 3 * T, 24 * T, 13 * T))
        d = s.render(sheet, f, anims).crop((30 * T, 20 * T, 44 * T, 27 * T))
        canvas = Image.new('RGBA', (a.width + c.width + 8, max(a.height, c.height + d.height + 8)), (0, 0, 0, 255))
        canvas.alpha_composite(a, (0, 0))
        canvas.alpha_composite(c, (a.width + 8, 0))
        canvas.alpha_composite(d.crop((0, 0, min(d.width, c.width), d.height)), (a.width + 8, c.height + 8))
        frames.append(canvas.resize((canvas.width * 3, canvas.height * 3), Image.NEAREST))
    frames[0].save(os.path.join(OUT, 's3_anim_3x.gif'), save_all=True, append_images=frames[1:],
                   duration=250, loop=0)
    print('stage 3 previews ->', OUT)


if __name__ == '__main__':
    main()
