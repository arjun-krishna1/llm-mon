#!/usr/bin/env python3
"""ART-S4 sample maps proving the snow set composes: a snowy Toronto-ish town and a
Highway 401 route, built with the real map DSL (tools/maps/mapdsl.py) from catalog
names only (exterior + exterior_snow), rendered with MapDef.render().

    python3 tools/art/tiles_exterior/preview_snow.py [outdir]

Writes preview/snow_sample_town.png, preview/snow_sample_route.png (1x),
*_2x.png, close-up frames *_frame_4x.png, and docs/art/snow_sample_*.png.
Nothing is written to public/assets/game/maps (these are not game maps).
The helpers below (blob, conn, forest, stamp) are small reference
implementations of the placement rules in docs/ART_CATALOG_SNOW.md.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'maps'))

from PIL import Image  # noqa: E402
from mapdsl import MapDef, Tileset, h32  # noqa: E402

TS = ['exterior', 'exterior_snow']
NB = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']


def cat(ts='exterior_snow'):
    return Tileset.get(ts).cat


def first(m, ts='exterior_snow'):
    return m.ts(ts)[1]


def blob(m, cells, name, layer='ground', ts='exterior_snow', variants=None, edge_is=True, material=None):
    at = cat(ts)['autotiles'][name]
    f = first(m, ts)
    for (x, y) in cells:
        nb = {}
        for k, (dx, dy) in zip(KEYS, NB):
            xx, yy = x + dx, y + dy
            inside = 0 <= xx < m.w and 0 <= yy < m.h
            nb[k] = ((xx, yy) in (material or cells)) if inside else edge_is
        for d, (a, b) in {'ne': ('n', 'e'), 'se': ('s', 'e'), 'sw': ('s', 'w'), 'nw': ('n', 'w')}.items():
            if not (nb[a] and nb[b]):
                nb[d] = False
        key = ''.join('1' if nb[k] else '0' for k in KEYS)
        tid = at['blob'][key]
        if key == '11111111' and 'c_variants' in at and variants:
            v = variants(x, y)
            if v is not None:
                tid = at['c_variants'][v]
        m.set(layer, x, y, f + tid)


def conn(m, cells, name, layer='detail', ts='exterior_snow', edge=False):
    at = cat(ts)['autotiles'][name]
    f = first(m, ts)
    for (x, y) in cells:
        c = ''
        for d, (dx, dy) in zip('nesw', ((0, -1), (1, 0), (0, 1), (-1, 0))):
            xx, yy = x + dx, y + dy
            if (xx, yy) in cells or (edge and not (0 <= xx < m.w and 0 <= yy < m.h)):
                c += d
        m.set(layer, x, y, f + at['byConnection'][c])


def forest(m, anchors, name='forest_snow', ts='exterior_snow'):
    at = cat(ts)['autotiles'][name]
    f = first(m, ts)
    A = set(anchors)
    for (ax, ay) in anchors:
        for r in range(3):
            if r == 0:
                rk = 'join' if (ax, ay - 2) in A else 'top'
            elif r == 1:
                rk = 'mid'
            else:
                if (ax, ay + 2) in A:
                    continue
                rk = 'bottom'
            for i in range(2):
                ck = ('l_in' if (ax - 2, ay) in A else 'l_out') if i == 0 else \
                     ('r_in' if (ax + 2, ay) in A else 'r_out')
                m.set('detail', ax + i, ay + r, f + at[rk + '_' + ck])


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def snow_ground(m, cells=None):
    for y in range(m.h):
        for x in range(m.w):
            if cells is not None and (x, y) not in cells:
                continue
            h = h32(x, y, 3) % 100
            v = 'a' if h < 40 else 'b' if h < 55 else 'c' if h < 70 else 'd'
            m.tile('ground', x, y, 'snow_' + v)


def patch(m, cells, interior='deep_snow', top='deep_snow_top'):
    for (x, y) in cells:
        m.tile('ground', x, y, top if (x, y - 1) not in cells else interior)


def put_char(img, sprite, x, y, frame=0, scale=1):
    p = os.path.join(ROOT, 'public', 'assets', 'game', 'sprites', 'chars', sprite + '.png')
    if not os.path.exists(p):
        return
    sh = Image.open(p).convert('RGBA')
    fw, fh = 16, sh.height // 4 if sh.height >= 96 else sh.height
    fr = sh.crop((frame * fw, 0, frame * fw + fw, fh))
    img.alpha_composite(fr, (x * 16, y * 16 + 16 - fh))


def render(m, chars=()):
    img = m.render(sprites=False)
    # over layers above characters
    for (sp, x, y) in chars:
        put_char(img, sp, x, y)
    over = Image.new('RGBA', img.size)
    for n in ('over', 'over2'):
        for y in range(m.h):
            for x in range(m.w):
                g = m.L[n][y][x]
                if g:
                    over.alpha_composite(m.tile_img(g), (x * 16, y * 16))
    img.alpha_composite(over)
    return img


# ================================================================ sample town
def town():
    """Toronto-ish downtown: houses, terrace, HONEY RING, Model Center and Token Mart on the
    north side of a streetcar avenue; the Backprop Dojo, the research institute, a park
    with an outdoor rink and a frozen pond on the south side."""
    W, H = 44, 32
    m = MapDef('_snow_town', W, H, tilesets=TS)
    snow_ground(m)
    S = m.stamp
    f = first(m)
    forest(m, [(x, -1) for x in range(0, W, 2)])
    # north block (doors on row 11, sidewalk rows 12-13)
    S('needle_tower', 1, 4)
    S('house_snow_red', 5, 5)
    S('rowhouse_snow', 11, 3)
    S('donut_shop', 21, 6)
    S('model_center_snow', 27, 6)
    S('token_mart_snow', 34, 5)
    S('house_snow_dark', 39, 5)
    for (x, y) in ((13, 2), (15, 2), (18, 2), (9, 4), (42, 4)):
        m.tile('over', x, y, 'chimney_smoke')
    blob(m, rect(0, 12, W - 1, 13), 'snow_path')
    # avenue rows 14-17: yellow centre line on row 15, streetcar track on row 17
    blob(m, rect(0, 14, W - 1, 17), 'road_snow')
    rs = cat()['autotiles']['road_snow']
    for x in range(W):
        if x % 3 != 1 and not 19 <= x <= 21:
            m.set('ground', x, 15, f + rs['line_h'])
    for x in (19, 20, 21):
        for y in (14, 15, 16, 17):
            m.tile('ground', x, y, 'crosswalk', tileset='exterior')
    conn(m, {(x, 17) for x in range(W)}, 'tram_track', edge=True)
    S('streetcar', 4, 15)
    for x in range(W):
        m.tile('over', x, 13, 'trolley_wire')
    for x in (3, 16, 26, 38):
        S('trolley_pole', x, 12)
    m.tile('detail', 10, 13, 'hydrant'); m.tile('detail', 25, 13, 'mailbox_snow')
    S('lamp_snow', 20, 12); S('bench_snow', 31, 13)
    m.tile('detail', 33, 13, 'salt_box')
    S('snowplough', 34, 14)
    # south side: sidewalk rows 18-19
    blob(m, rect(0, 18, W - 1, 19), 'snow_path')
    S('bus_shelter', 23, 18)
    S('streetlight_modern_snow', 9, 18); S('streetlight_modern_snow', 30, 18)
    S('gym_dojo', 1, 20)
    m.tile('detail', 6, 19, 'sign_wood_snow')
    S('research_institute', 9, 21)
    S('house_snow_buff', 17, 20)
    blob(m, rect(0, 26, 22, 26), 'snow_path')
    # park: rink with boards and two nets, frozen pond, snowmen, pines
    inner = rect(30, 22, 41, 28)
    for (x, y) in inner:
        k = 'rink_plain'
        if x == 35 or x == 36:
            k = 'rink_red_v' if x == 35 else 'rink_plain'
        elif x in (32, 39):
            k = 'rink_blue_v'
        m.tile('ground', x, y, k)
    m.tile('ground', 36, 25, 'rink_dot')
    conn(m, rect(29, 21, 42, 29) - inner - {(35, 21), (36, 21)}, 'rink_boards')
    S('hockey_net', 30, 25) if False else None
    m.stamp('hockey_net', 30, 24); m.stamp('hockey_net', 40, 24)
    pond = rect(23, 24, 27, 28) - {(23, 24), (27, 28)}
    blob(m, pond, 'frozen_lake')
    S('snowman_a', 24, 21); S('snowman_b', 27, 22)
    S('pine_snow', 22, 28); S('tree_snow', 0, 27); S('pine_snow', 3, 28); S('maple_bare', 14, 27)
    S('bench_snow', 24, 29)
    m.tile('detail', 6, 28, 'bush_snow'); m.tile('detail', 7, 28, 'bush_snow')
    conn(m, {(x, 31) for x in range(0, W)}, 'hedge_snow')
    conn(m, {(x, 29) for x in range(9, 14)}, 'fence_wood_snow')
    m.tile('detail', 18, 29, 'snowdrift'); S('snowdrift_long', 19, 30)
    return m


def town_chars():
    return [('player', 20, 18), ('boy', 24, 12), ('girl', 34, 25), ('elder', 6, 26)]


# ================================================================ sample Waterloo
def waterloo():
    """Waterloo campus edge: the Wave Tower, the tech-park office and the conference
    centre on a ploughed campus road; geese, a maple sugar shack corner, a frozen pond."""
    W, H = 40, 26
    m = MapDef('_snow_waterloo', W, H, tilesets=TS)
    snow_ground(m)
    S = m.stamp
    forest(m, [(x, -1) for x in range(0, W, 2)])
    S('gym_wave', 2, 2)
    S('techpark_office', 8, 4)
    S('conference_centre', 19, 4)
    S('pine_snow', 27, 5); S('maple_bare', 30, 5); S('pine_snow', 33, 6); S('tree_snow', 36, 5)
    blob(m, rect(0, 9, W - 1, 10), 'snow_path')
    blob(m, rect(0, 11, W - 1, 13), 'road_snow')
    rs = cat()['autotiles']['road_snow']
    f = first(m)
    for x in range(W):
        if x % 3 != 1:
            m.set('ground', x, 12, f + rs['line_h'])
    S('lamp_snow', 7, 8); S('lamp_snow', 18, 8); S('lamp_snow', 27, 8)
    S('bus_shelter', 30, 8) if False else None
    m.tile('detail', 16, 10, 'hydrant')
    S('sign_401', 37, 9)
    blob(m, rect(0, 14, W - 1, 14), 'snow_path')
    S('snowplough', 22, 11)
    pond = rect(4, 17, 12, 22) - {(4, 17), (12, 22), (12, 17)}
    blob(m, pond, 'frozen_lake', variants=lambda x, y: 1 if h32(x, y) % 5 == 0 else None)
    blob(m, rect(7, 19, 8, 20), 'ice_hole')
    for (x, y) in ((14, 16), (15, 18), (3, 15)):
        m.tile('detail', x, y, 'goose', tileset='exterior')
    S('sugar_shack', 28, 16)
    S('maple_bare', 24, 17); S('maple_bare', 34, 18); S('maple_bare', 21, 20)
    patch(m, rect(16, 21, 22, 24), 'frost_grass', 'frost_grass_top')
    S('snowman_a', 18, 16)
    conn(m, {(x, 25) for x in range(0, W)}, 'fence_wood_snow')
    return m


def waterloo_chars():
    return [('player', 4, 9), ('engineer', 21, 9)]


# ================================================================ sample route
def route():
    W, H = 44, 28
    m = MapDef('_snow_route', W, H, tilesets=TS)
    snow_ground(m)
    S = m.stamp
    # west edge: snow giving way to grass (snowfield on grass transition)
    gx = {y: 3 + (1 if 5 <= y <= 9 else 0) + (1 if 7 <= y <= 8 else 0) - (1 if 15 <= y <= 19 else 0)
          for y in range(H)}
    grass_cols = {(x, y) for y in range(H) for x in range(0, gx[y])}
    snowy = {(x, y) for x in range(W) for y in range(H)} - grass_cols
    for (x, y) in grass_cols:
        m.tile('ground', x, y, 'grass_' + 'abcd'[h32(x, y) % 4], tileset='exterior')
    sf = {(x, y) for (x, y) in snowy if x <= gx[y] + 1}
    blob(m, sf, 'snowfield', edge_is=True, material=snowy)
    # forests north
    forest(m, [(x, -1) for x in range(0, W, 2)] + [(x, 1) for x in range(0, 14, 2)])
    # the highway: road rows 4-6 east-west, then plough and signs
    road = rect(14, 3, W - 1, 6)
    blob(m, road, 'road_snow')
    rs = cat()['autotiles']['road_snow']
    f = first(m)
    for x in range(14, W):
        if x % 3 != 1:
            m.set('ground', x, 5, f + rs['line_h'])
    S('snowplough', 30, 3)
    S('sign_401_guide', 20, 1)
    S('sign_401', 39, 7)
    m.tile('detail', 25, 7, 'snowdrift')
    S('snowdrift_long', 33, 7)
    # ledge plateau with steps (middle)
    for x in range(8, 20):
        m.tile('ground', x, 11, 'snow_ledge_s')
    m.tile('ground', 7, 11, 'snow_ledge_s_end_w'); m.tile('ground', 20, 11, 'snow_ledge_s_end_e')
    m.tile('ground', 13, 11, 'snow_steps')
    m.tile('ground', 12, 11, 'snow_ledge_s_end_e'); m.tile('ground', 14, 11, 'snow_ledge_s_end_w')
    # deep snow + frost grass encounter patches
    patch(m, rect(8, 7, 13, 10))
    patch(m, rect(15, 13, 21, 16), 'frost_grass', 'frost_grass_top')
    # path through
    path = rect(4, 18, 30, 19) | rect(13, 12, 14, 17)
    blob(m, path, 'snow_path')
    # ice puzzle: ice rink-like area with rocks, boulder, ice block
    ice = rect(24, 9, 34, 15)
    blob(m, ice, 'ice', variants=lambda x, y: 1 if h32(x, y) % 9 == 0 else 2 if h32(x, y) % 13 == 0 else None)
    for (x, y) in ((26, 10), (31, 12), (28, 14), (33, 10)):
        m.tile('detail', x, y, 'rock_snow')
    m.tile('detail', 29, 11, 'ice_block')
    m.tile('detail', 25, 13, 'boulder_snow')
    # frozen lake with a hole, south-east
    lake = rect(33, 18, 43, 27) - {(33, 18), (34, 18), (33, 19)}
    blob(m, lake, 'frozen_lake', variants=lambda x, y: 1 if h32(x, y) % 7 == 0 else None)
    hole = rect(38, 22, 40, 24) | {(41, 23)}
    blob(m, hole, 'ice_hole')
    # frozen stream running south with a covered bridge where the path crosses
    stream = {(10, y) for y in range(20, H)} | {(x, 20) for x in range(10, 16)} | {(15, y) for y in range(13, 20)}
    stream -= rect(13, 12, 14, 17)
    stream = {(10, y) for y in range(17, H)}
    conn(m, stream, 'frozen_stream', layer='ground', edge=True)
    S('covered_bridge', 7, 16)
    # sugar shack in the maples, south-west
    S('sugar_shack', 16, 21)
    m.tile('over', 18, 20, 'chimney_smoke') if False else None
    S('maple_bare', 13, 22); S('maple_bare', 22, 22); S('maple_bare', 24, 24)
    S('pine_snow', 27, 21); S('pine_snow', 29, 23); S('tree_snow', 4, 23)
    S('rock_big_snow', 31, 25)
    m.tile('detail', 6, 21, 'stump_snow')
    S('snowman_b', 26, 18) if False else None
    conn(m, {(x, 26) for x in range(12, 22)}, 'fence_wood_snow')
    return m


def route_chars():
    return [('player', 14, 17), ('hiker', 29, 12) if False else ('boy', 21, 19)]


def frame(img, cx, cy, w=240, h=160):
    x0 = max(0, min(img.width - w, cx * 16 - w // 2))
    y0 = max(0, min(img.height - h, cy * 16 - h // 2))
    return img.crop((x0, y0, x0 + w, y0 + h))


def main():
    out = os.path.join(HERE, 'preview')
    os.makedirs(out, exist_ok=True)
    extra = sys.argv[1] if len(sys.argv) > 1 else None
    docs_art = os.path.join(ROOT, 'docs', 'art')
    os.makedirs(docs_art, exist_ok=True)
    for name, fn, chars, fc in (('town', town, town_chars(), (19, 16)), ('route', route, route_chars(), (20, 12)),
                                ('waterloo', waterloo, waterloo_chars(), (12, 8))):
        m = fn()
        img = render(m, chars)
        img.save(os.path.join(out, 'snow_sample_%s.png' % name))
        big = img.resize((img.width * 2, img.height * 2), Image.NEAREST)
        big.save(os.path.join(out, 'snow_sample_%s_2x.png' % name))
        big.save(os.path.join(docs_art, 'snow_sample_%s_2x.png' % name))
        fr = frame(img, *fc)
        fr.resize((fr.width * 4, fr.height * 4), Image.NEAREST).save(os.path.join(out, 'snow_sample_%s_frame_4x.png' % name))
        if extra:
            os.makedirs(extra, exist_ok=True)
            big.save(os.path.join(extra, 'sample_%s.png' % name))
        print(name, img.size)


if __name__ == '__main__':
    main()
