#!/usr/bin/env python3
"""Build the SNOW exterior tileset, exterior_snow (ART-S4: Act 2, Toronto / Highway 401 /
Waterloo).

    python3 tools/art/tiles_exterior/build_snow.py [--no-preview]

Writes public/assets/game/tilesets/exterior_snow.{png,tsj,catalog.json} and the
exterior part of docs/ART_CATALOG_SNOW.md (sections between the EXTERIOR markers),
plus review previews in tools/art/tiles_exterior/preview/snow_*.png.

Its own sheet (the first exterior sheet must not grow; exterior2 stays small), kept
under 2048 px tall. A snow map embeds it with the first sheet:
    MapDef(id, w, h, tilesets=['exterior', 'exterior_snow'])
and uses names from both (names are unique across exterior, exterior2 and
exterior_snow; tools/maps/validate.py checks it). Ids and names are APPEND-ONLY:
add new art at the end of build().

Generated sources: tools/art/gen/raw/snow_*.png (prompts in gen_sources_snow.py; this
script never calls the generator). Snow-covered versions of existing sprites (trees,
forest, hedge, fence, bush, rocks, lamps, bench, mailbox, sign, Model Center, Token Mart)
are made in code from the PUBLISHED exterior.png tiles, so they match exactly.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import lib  # noqa: E402
import palette as P  # noqa: E402
import genart  # noqa: E402
import ground  # noqa: E402
import nature  # noqa: E402
import stage2  # noqa: E402
import snow as S  # noqa: E402
from lib import Canvas, T  # noqa: E402
from sheet import Sheet, write_json  # noqa: E402
from build_stage3 import add_layout_stamp, place, gen_building, building_layout  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
DOC = os.path.join(ROOT, 'docs', 'ART_CATALOG_SNOW.md')
PREV = os.path.join(HERE, 'preview')
NAME = 'exterior_snow'
MAX_PX = 2048

SOLID = {'solid': True}
SNOWY = {'snow': True}
ICE = {'ice': True}
O = P.OUTLINE
SN = S.SN


def raw_exists(name):
    return os.path.exists(os.path.join(genart.RAW, name + '.png'))


# ------------------------------------------------------------------ published exterior.png access
class Ext:
    _img = None

    @classmethod
    def load(cls):
        if cls._img is None:
            from PIL import Image
            cls._img = Image.open(os.path.join(OUT, 'exterior.png')).convert('RGBA')
            with open(os.path.join(OUT, 'exterior.catalog.json')) as f:
                cls.cat = json.load(f)
            with open(os.path.join(OUT, 'exterior.tsj')) as f:
                tsj = json.load(f)
            cls.props = {t['id']: {p['name']: p['value'] for p in t.get('properties', [])}
                         for t in tsj['tiles']}
        return cls

    @classmethod
    def tile(cls, tid):
        cls.load()
        im = cls._img.crop(((tid % 16) * T, (tid // 16) * T, (tid % 16) * T + T, (tid // 16) * T + T))
        cv = Canvas(T, T)
        d = list(im.getdata())
        for y in range(T):
            for x in range(T):
                c = d[y * T + x]
                cv.px[y][x] = c if c[3] else P.CLEAR
        return cv

    @classmethod
    def stamp(cls, name):
        """(canvas, layout) of an exterior stamp: 'O' over, 'B' solid, 'D' door, 'b' walkable."""
        cls.load()
        st = cls.cat['stamps'][name]
        w, h = st['w'], st['h']
        cv = Canvas(w * T, h * T)
        lay = [['.'] * w for _ in range(h)]
        for ln in ('base', 'over'):
            g = st['layers'].get(ln)
            if not g:
                continue
            for j, row in enumerate(g):
                for i, tid in enumerate(row):
                    if tid is None or tid < 0:
                        continue
                    cv.blit(cls.tile(tid), i * T, j * T)
                    pr = cls.props.get(tid, {})
                    lay[j][i] = 'O' if ln == 'over' else 'D' if pr.get('door') else 'B' if pr.get('solid') else 'b'
        return cv, [''.join(r) for r in lay]


# ------------------------------------------------------------------ snow on roofs
def _lum(c):
    return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11


def snow_roof(cv, ramp, y_max, eave=3, seeds=None, lines=()):
    """Bury a roof under snow. The roof is flood-filled from its top (`seeds`, default the
    top-most ramp pixel) through ramp colours and the dark shingle lines between them,
    never through light wall / sign colours, and never below y_max. Each roof column keeps
    its last `eave` px of roof visible; the snow is lit left of the ridge and in shade
    right of it, with a blue underside and icicles under the eave."""
    from collections import deque
    ramp = set(ramp)
    w, h = cv.w, cv.h

    def roofish(c):
        return c[3] == 255 and (c in ramp or c in lines)
    if seeds is None:
        top = min((y, x) for y in range(h) for x in range(w) if cv.px[y][x] in ramp)
        seeds = [(top[1], top[0])]
    mask = set()
    q = deque(seeds)
    while q:
        x, y = q.popleft()
        if (x, y) in mask or not (0 <= x < w and 0 <= y < min(h, y_max)) or not roofish(cv.px[y][x]):
            continue
        mask.add((x, y))
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    if not mask:
        return cv
    cols = {}
    for x, y in mask:
        lo, hi = cols.get(x, (y, y))
        cols[x] = (min(lo, y), max(hi, y))
    ridge_y = min(lo for lo, _ in cols.values())
    ridge = [x for x, (lo, _) in cols.items() if lo == ridge_y]
    rx = (min(ridge) + max(ridge)) / 2
    for x, (lo, hi) in cols.items():
        cut = hi - eave - (1 if (x // 4) % 3 == 0 else 0)
        for y in range(lo, cut + 1):
            if (x, y) not in mask:
                continue
            lit = x < rx
            col = SN[2] if lit else SN[1]
            hh = lib.hash2(x, y, 11) % 29
            if abs(x - rx) <= 1 or (lit and hh == 0):
                col = SN[3]
            elif not lit and hh == 0:
                col = SN[2]
            elif hh == 1:
                col = SN[1] if lit else S.SN_BLUE
            cv.px[y][x] = col
        if (x, cut) in mask and cut >= lo:
            cv.px[cut][x] = S.SN_BLUE if x >= rx else SN[1]
    # snow touching the sky gets a crisp soft outline (the old roof outline may be gone)
    snowc = (SN[1], SN[2], SN[3], S.SN_BLUE)
    edge = [(x, y) for (x, y) in mask if cv.px[y][x] in snowc and any(
        not (0 <= x + dx < w and 0 <= y + dy < h) or cv.px[y + dy][x + dx][3] == 0
        for dx, dy in ((1, 0), (-1, 0), (0, -1)))]
    for x, y in edge:
        cv.px[y][x] = P.ROOF_SLATE[1]
    # icicles below the lowest roof pixel
    for x, (lo, hi) in cols.items():
        if x % 5 == 2 and hi + 2 < h and cv.px[hi + 1][x][3] == 255:
            cv.set(x, hi + 1, S.ICE[3])
            if x % 10 == 2:
                cv.set(x, hi + 2, S.ICE[2])
    return cv


def icicles(cv, y, x0, x1, step=5):
    for x in range(x0, x1, step):
        if cv.px[y][x][3] == 0:
            continue
        cv.set(x, y + 1, S.ICE[3])
        if (x // step) % 2 == 0:
            cv.set(x, y + 2, S.ICE[2])


# ------------------------------------------------------------------ autotile helpers
NB_OFF = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]


def build_blob(sh, kind, frames=1, props=None, ms=280, var_tiles=None, name=None):
    """47-piece blob autotile on snow, laid out like build.build_area (named 3x3 + 2x2
    block, then the 34 others). var_tiles: extra centre tiles (c_variants)."""
    named = ground.named_pieces()
    layout = [['nw', 'n', 'ne', 'inner_se', 'inner_sw'],
              ['w', 'c', 'e', 'inner_ne', 'inner_nw'],
              ['sw', 's', 'se', None, None]]
    configs = ground.all_blob_configs()
    named_keys = {ground.blob_key(v): k for k, v in named.items()}
    extra = [k for k in sorted(configs) if k not in named_keys]
    ids = {}
    for f in range(frames):
        c0, r0 = sh.block(5, 3)
        for j, row in enumerate(layout):
            for i, nm in enumerate(row):
                if nm is None:
                    continue
                nb = named[nm]
                ids.setdefault(ground.blob_key(nb), []).append(
                    sh.place(c0 + i, r0 + j, S.render_area(kind, nb, f), props))
        c1, r1 = sh.block(11, 3)
        for n, k in enumerate(extra):
            t = S.render_area(kind, configs[k], f)
            if n < 33:
                tid = sh.place(c1 + n % 11, r1 + n // 11, t, props)
            else:
                tid = sh.place(c0 + 3 + (n - 33), r0 + 2, t, props)
            ids.setdefault(k, []).append(tid)
        sh.newline()
    if frames > 1:
        for k, fr in ids.items():
            sh.animate(fr[0], fr, ms)
    at = {nm: ids[ground.blob_key(nb)][0] for nm, nb in named.items()}
    if var_tiles:
        cv = [at['c']]
        for t in var_tiles:
            if isinstance(t, list):
                fr = [sh.add(x, props) for x in t]
                sh.animate(fr[0], fr, ms)
                cv.append(fr[0])
            else:
                cv.append(sh.add(t, props))
        sh.newline()
        at['c_variants'] = cv
    at['blob'] = {k: v[0] for k, v in ids.items()}
    sh.autotiles[name or kind] = at
    return at


CONN_NAMES = {'h': 'ew', 'v': 'ns', 'end_w': 'e', 'end_e': 'w', 'end_n': 's', 'end_s': 'n',
              'corner_nw': 'es', 'corner_ne': 'sw', 'corner_sw': 'ne', 'corner_se': 'nw',
              't_n': 'esw', 't_s': 'new', 't_e': 'nsw', 't_w': 'nes', 'cross': 'nesw', 'post': ''}
ALL_CONN = ['', 'n', 'e', 's', 'w', 'ns', 'ew', 'ne', 'es', 'sw', 'nw', 'nes', 'esw', 'nsw', 'new', 'nesw']


def _norm(conn):
    return ''.join(d for d in 'nesw' if d in conn)


def build_conn(sh, name, fn, props=None, frames=1, ms=None):
    """16-piece connection autotile (fences, streams, boards, tracks)."""
    at, bykey = {}, {}
    for conn in ALL_CONN:
        if frames > 1:
            fr = [sh.add(fn(conn, f), props) for f in range(frames)]
            sh.animate(fr[0], fr, ms)
            i = fr[0]
        else:
            i = sh.add(fn(conn), props)
        bykey[conn] = i
    for alias, conn in CONN_NAMES.items():
        at[alias] = bykey[_norm(conn)]
    at['byConnection'] = bykey
    sh.autotiles[name] = at
    sh.newline()
    return at


# ------------------------------------------------------------------ exterior-derived snow versions
def snowy_tile(name, depth=2):
    cv = Ext.tile(Ext.load().cat['tiles'][name])
    S.snowcap(cv, depth=depth)
    return cv


def snowy_stamp(name, depth=2, fn=None):
    cv, lay = Ext.stamp(name)
    if fn:
        fn(cv)
    else:
        S.snowcap(cv, depth=depth)
    return cv, lay


def winter_tree(name):
    cv, lay = Ext.stamp(name)
    S.winterize_foliage(cv)
    return cv, lay


def winter_forest():
    """Snow forest pieces: the exterior forest canvas (same trees, same lattice) in
    winter, cut exactly like nature.forest_pieces so walls tile identically."""
    c = nature.forest_canvas(3, 3)
    S.winterize_foliage(c)
    rows = {'top': 0, 'mid': 1, 'join': 2, 'bottom': 6}
    cols = {'l_out': 0, 'r_in': 1, 'l_in': 2, 'r_out': 5}
    return {rn + '_' + cn: c.crop(cx * T, ry * T, T, T) for rn, ry in rows.items() for cn, cx in cols.items()}


def winter_spur(side):
    c = stage2.forest_spur(side)
    S.winterize_foliage(c)
    return c


def hedge_snow(conn):
    """The exterior clipped hedge under a clean layer of snow: the whole top face is
    snow (a few blue-grey lumps), the front face (shown where the hedge has no southern
    neighbour) stays dark winter green with a snow overhang and two icicle drips."""
    import props as PR
    c = PR.hedge(conn)
    S.winterize_foliage(c, darken=True)
    y1 = 15 if 's' in conn else 14
    front = 0 if 's' in conn else 4
    for y in range(T):
        for x in range(T):
            col = c.px[y][x]
            if col[3] != 255 or col == O:
                continue
            if y <= y1 - front:
                hh = lib.hash2(x, y, 5) % 31
                c.px[y][x] = SN[3] if hh < 2 else SN[1] if hh == 2 else SN[2]
            elif y == y1 - front + 1:
                c.px[y][x] = SN[1]                    # overhang lip
    if front:
        for x in (4, 11):
            if c.px[y1 - front + 2][x][3] == 255 and c.px[y1 - front + 2][x] != O:
                c.px[y1 - front + 2][x] = S.ICE[3]
    return c


def fence_snow(conn):
    import props as PR
    c = PR.fence('wood', conn)
    S.snowcap(c, depth=1, min_run=2)
    return c


# ------------------------------------------------------------------ tram track overlay
def tram_track(conn):
    """Streetcar rails set in the road (transparent overlay for the detail layer over
    `road` / pavement): two steel rails with dark grooves, gauge 7 px, by connection
    (quarter curves have a half-tile radius). Walkable."""
    c = Canvas(T, T)
    M = P.METAL
    rails = (4, 11)

    def put_rail(x, y):
        c.set(x, y, M[3])

    def put_groove(x, y):
        if c.px[y][x][3] == 0 if 0 <= x < T and 0 <= y < T else False:
            c.set(x, y, P.CLOTH_DARK[0])
    conn = _norm(conn)
    pts_r, pts_g = set(), set()
    import math
    two_orth = len(conn) == 2 and conn not in ('ns', 'ew')
    if two_orth:
        # quarter curve round the corner shared by the two neighbours
        cx = 16 if 'e' in conn else 0
        cy = 0 if 'n' in conn else 16
        for rad in (16 - rails[0] - 0.5, 16 - rails[1] - 0.5):
            rr = 16 - rad
            for k in range(120):
                t = k / 119 * math.pi / 2
                x = cx + (-1 if cx else 1) * math.cos(t) * rr
                y = cy + (1 if cy == 0 else -1) * math.sin(t) * rr
                xi, yi = int(math.floor(x)), int(math.floor(y))
                if 0 <= xi < T and 0 <= yi < T:
                    pts_r.add((xi, yi))
                    if yi + 1 < T:
                        pts_g.add((xi, yi + 1))
    else:
        # one half-segment from the centre to each joined edge (no neighbours: a short
        # east-west piece); straights, T-junctions and the cross all come out of this
        dirs = conn or 'ew'
        for d in dirs:
            if d in 'ew':
                xr = range(8, T) if d == 'e' else range(0, 8)
                for x in xr:
                    for r in rails:
                        pts_r.add((x, r)); pts_g.add((x, r + 1))
            else:
                yr = range(0, 8) if d == 'n' else range(8, T)
                for y in yr:
                    for r in rails:
                        pts_r.add((r, y)); pts_g.add((r + 1, y))
        if len(dirs) == 1:      # a dead end: extend through the cell so the rail runs on
            for x in range(T) if dirs in 'ew' else ():
                for r in rails:
                    pts_r.add((x, r)); pts_g.add((x, r + 1))
            for y in range(T) if dirs in 'ns' else ():
                for r in rails:
                    pts_r.add((r, y)); pts_g.add((r + 1, y))
    for x, y in pts_g:
        if (x, y) not in pts_r:
            c.set(x, y, P.CLOTH_DARK[0])
    for x, y in pts_r:
        c.set(x, y, P.METAL[3] if (x + y) % 5 else P.METAL[2])
    return c


def overhead_wire(kind):
    """Trolley-wire span: 'h' a straight catenary wire across the tile (over layer),
    'pole' a 1x2 green wire pole with a bracket arm and the wire."""
    M = P.METAL
    if kind == 'h':
        c = Canvas(T, T)
        for x in range(T):
            c.set(x, 3, P.CLOTH_DARK[0])
        c.set(4, 2, P.CLOTH_DARK[1]); c.set(12, 2, P.CLOTH_DARK[1])
        return c
    c = Canvas(T, 2 * T)
    GR = P.CLOTH_GREEN
    c.rect(7, 2, 2, 29, GR[0]); c.vline(7, 2, 30, GR[1])
    c.rect(6, 30, 4, 1, O)
    c.hline(0, 15, 3, P.CLOTH_DARK[0])
    c.hline(7, 15, 6, M[1]); c.set(15, 5, M[2])
    c.set(7, 1, O); c.set(8, 1, O)
    S.snowcap(c, depth=1, region=(0, 0, 16, 3))
    for x in range(6, 11):
        c.put(x, 31, P.SHADOW)
    return c


# ------------------------------------------------------------------ generated buildings
# (raw name, stamp name, width tiles, footprint rows, door columns, note)
BUILDINGS = [
    ('snow_house_red', 'house_snow_red', 5, 4, (2,),
     'Victorian red-brick house under snow: lit windows, porch, green door, snow-capped chimney.'),
    ('snow_house_buff', 'house_snow_buff', 5, 4, (2,),
     'Yellow-buff brick house under snow: lit bay window, dormer, navy door with a wreath.'),
    ('snow_house_dark', 'house_snow_dark', 5, 4, (2,),
     'Tall dark-brick house with a gingerbread gable, round attic window, red door.'),
    ('snow_rowhouse', 'rowhouse_snow', 9, 4, (1, 4, 7),
     'Terrace of three attached Victorian row houses, one long snowy roof, three doors.'),
    ('snow_donut_shop', 'donut_shop', 5, 3, (2,),
     'HONEY RING coffee-and-donut shop (a fictional chain): red sign band, donut on the roof, lit '
     'window of donuts.'),
    ('snow_gym_dojo', 'gym_dojo', 7, 4, (3,),
     'Gym 5 (Toronto), Hinton\'s Backprop Dojo: red-brick university hall with a curved Japanese '
     'roof under snow, red lanterns, brush-stroke banner, paper sliding doors.'),
    ('snow_institute', 'research_institute', 7, 4, (3,),
     'Glass research institute (Toronto): curtain wall, atrium, rooftop garden under snow.'),
    ('snow_techpark', 'techpark_office', 8, 3, (4,),
     'Waterloo tech-park low-rise: brick and teal ribbon windows, glass entrance, rooftop units.'),
    ('snow_conference', 'conference_centre', 7, 3, (3,),
     'The lab heads\' conference pavilion (Waterloo): curved snowy roof, glass hall with the long '
     'table, five plain colour-band flags.'),
    ('snow_sugar_shack', 'sugar_shack', 5, 3, (2,),
     'Maple sugar shack: plank walls, steam cupola, firewood stack, sap buckets.'),
]
TALL = [
    # (raw, stamp, width tiles, footprint rows, doors, height px, note)
    ('snow_needle_tower', 'needle_tower', 3, 2, (), 8 * T - 1,
     'Skyline landmark: a tall slender concrete observation tower (fictional), 3x8. Rows 0-5 '
     '`over`, the tripod base (rows 6-7) solid.'),
    ('snow_gym_wave', 'gym_wave', 4, 3, (1, 2), 7 * T - 1,
     'Gym 6 (Waterloo), van den Oord\'s Wave Tower: tall narrow violet tower, cyan waveform '
     'sculpture, antenna mast; double door.'),
]


def door_layout(tw, th, foot, doors):
    return building_layout(tw, th, foot, doors=doors)


def donut_sign(cv):
    """Paint the fictional HONEY RING name on the generated blank red sign board."""
    R = P.CLOTH_RED
    # find the sign board: the widest run of CLOTH_RED/ROOF_RED pixels in the top half
    best = None
    reds = set(R) | set(P.ROOF_RED) | {P.HP_RED[0], P.HP_RED[1]}
    for y in range(cv.h // 2 + 8):
        run, start = 0, 0
        for x in range(cv.w + 1):
            if x < cv.w and cv.px[y][x] in reds:
                if run == 0:
                    start = x
                run += 1
            else:
                if run and (best is None or run > best[2]):
                    best = (y, start, run)
                run = 0
    if not best:
        return
    y, x0, wdt = best
    # board rows: extend downward while the row is mostly red
    rows = [yy for yy in range(y, min(cv.h, y + 12))
            if sum(1 for x in range(x0, x0 + wdt) if cv.px[yy][x] in reds) > wdt * 0.7]
    if not rows:
        return
    yt, yb = rows[0], rows[-1]
    for yy in range(yt, yb + 1):
        for x in range(x0, x0 + wdt):
            cv.px[yy][x] = R[1]
    txt = 'HONEY RING'
    tw = stage2.width3(txt)
    tx = x0 + (wdt - tw) // 2
    ty = yt + (yb - yt + 1 - 5) // 2
    stage2.text3(cv, tx, ty, txt, P.WHITE[3], shadow=R[0])


# ------------------------------------------------------------------ build
def build():
    sh = Sheet()
    # ================= 1. snow ground, encounter snow, ledges
    for v in 'abcd':
        sh.add(S.snow(v), SNOWY, name='snow_' + v)
    sh.add(S.snow_footprints(), SNOWY, name='snow_footprints')
    sh.notes['snow_a'] = 'default snow ground (`snow: true`: footprints). Mix a/b/c/d ~40/15/15/30%'
    for top in (False, True):
        a = sh.add(S.deep_snow(0, top), {'grass': True}, name='deep_snow_top' if top else 'deep_snow')
        b = sh.add(S.deep_snow(1, top), {'grass': True})
        sh.animate(a, [a, b], [900, 700])
    a = sh.add(S.deep_snow_tracks(0), {'grass': True}, name='deep_snow_tracks')
    b = sh.add(S.deep_snow_tracks(1), {'grass': True})
    sh.animate(a, [a, b], [900, 700])
    for top in (False, True):
        a = sh.add(S.frost_grass(0, top), {'grass': True}, name='frost_grass_top' if top else 'frost_grass')
        b = sh.add(S.frost_grass(1, top), {'grass': True})
        sh.animate(a, [a, b], 650)
    sh.notes['deep_snow'] = ('encounter powder (`grass: true`, slow sparkle). Interior of a patch; '
                             '`deep_snow_top` on the patch\'s TOP row')
    sh.notes['deep_snow_tracks'] = 'deep_snow with a trail of boot holes (same props); scatter a few'
    sh.notes['frost_grass'] = ('frozen tall grass in snow (`grass: true`, 2-frame sway): the second '
                               'encounter look; `frost_grass_top` on the top row')
    sh.newline()
    sh.add(S.snow_steps(), SNOWY, name='snow_steps')
    for nm, (t, d) in S.snow_ledges().items():
        sh.add(t, {'ledge': d}, name=nm)
    sh.notes['snow_ledge_s'] = ('`ledge: down`. Same shapes and rules as the exterior ledge_* set '
                                '(all four facings, end caps, corners, steps)')
    sh.newline()
    # ================= 2. blob areas
    build_blob(sh, 'packed', props=SNOWY, name='snow_path')
    sh.notes['snow_path'] = 'packed / trodden snow path on snow (walkable, `snow: true`)'
    road_marks = [S.road_line(k) for k in ('h', 'v', 'h_white', 'v_white', 'stop', 'arrow_w', 'arrow_e')]
    at = build_blob(sh, 'road', var_tiles=road_marks, name='road_snow')
    for k, n in zip(('line_h', 'line_v', 'lane_h', 'lane_v', 'stop_bar', 'arrow_w', 'arrow_e'), at['c_variants'][1:]):
        at[k] = n
    sh.notes['road_snow'] = ('ploughed asphalt with slush edges and a snowbank kerb. Centre-only '
                             'paint: line_h/line_v (dashed yellow), lane_h/lane_v (dashed white), '
                             'stop_bar, arrow_w/arrow_e')
    build_blob(sh, 'ice', props=ICE, var_tiles=[S.render_area('ice', ground.named_pieces()['c'], 0, 1),
                                               S.render_area('ice', ground.named_pieces()['c'], 0, 2)])
    sh.notes['ice'] = ('slide floor (`ice: true`) with a snow-bank rim. c_variants = [clear, cracked, '
                       'bubbles]; use clear mostly')
    build_blob(sh, 'lake', props=ICE, var_tiles=[S.render_area('lake', ground.named_pieces()['c'], 0, 1)],
               name='frozen_lake')
    sh.notes['frozen_lake'] = ('thick lake ice (`ice: true`) with a frozen pebble shoreline. '
                               'c_variants = [plain, cracked]')
    named_c = ground.named_pieces()['c']
    build_blob(sh, 'water', frames=4, props={'water': True, 'solid': True},
               var_tiles=[[S.render_area('water', named_c, f, 1) for f in range(4)]], name='ice_hole')
    sh.notes['ice_hole'] = ('open water INSIDE a frozen_lake (`water`, `solid`, 4 frames): paint it on '
                            'lake cells; its margin is lake ice')
    build_blob(sh, 'snowfield', props=SNOWY, name='snowfield')
    sh.notes['snowfield'] = ('snow lying on GRASS: the snow-to-grass transition (material = snow, '
                             'surround = plain grass_* from the exterior sheet)')
    # ================= 3. connection sets
    build_conn(sh, 'frozen_stream', S.frozen_stream, props=ICE)
    sh.notes['frozen_stream'] = '1-tile frozen creek with snowy banks (`ice: true`), by connection'
    build_conn(sh, 'rink_boards', S.rink_board, props=SOLID)
    sh.notes['rink_boards'] = 'outdoor rink boards (white, red cap, yellow kick plate), solid, by connection'
    build_conn(sh, 'tram_track', tram_track)
    sh.notes['tram_track'] = ('streetcar rails set in the road: transparent overlay for `detail` over '
                              'road_snow / pavement (walkable), by connection')
    build_conn(sh, 'hedge_snow', hedge_snow, props=SOLID)
    sh.notes['hedge_snow'] = 'the exterior clipped `hedge` under snow (same connection table), solid'
    build_conn(sh, 'fence_wood_snow', fence_snow, props=SOLID)
    sh.notes['fence_wood_snow'] = 'the exterior `fence_wood` with snow on its rails, solid'
    # rink surface
    for k in ('plain', 'red_h', 'blue_h', 'red_v', 'blue_v', 'dot', 'crease'):
        sh.add(S.rink_ice(k), ICE, name='rink_' + k)
    sh.notes['rink_plain'] = ('rink ice (`ice: true`, ground layer). rink_red_h/_v centre line, '
                              'rink_blue_h/_v blue lines, rink_dot face-off spot, rink_crease goal crease '
                              '(arc at the north edge: put it south of the net)')
    sh.newline()
    # ================= 4. nature in snow
    fp = winter_forest()
    c0, r0 = sh.block(4, 4)
    forest = {}
    for j, rk in enumerate(('top', 'mid', 'join', 'bottom')):
        for i, ck in enumerate(('l_out', 'l_in', 'r_in', 'r_out')):
            forest[rk + '_' + ck] = sh.place(c0 + i, r0 + j, fp[rk + '_' + ck], SOLID)
    sh.autotiles['forest_snow'] = forest
    sh.notes['forest_snow'] = 'the exterior `forest` autotile in winter: same keys, same lattice'
    cv, lay = winter_tree('tree')
    add_layout_stamp(sh, 'tree_snow', cv, lay, note='single round tree in winter (2x3, like `tree`)')
    cv, lay = winter_tree('tree_b')
    add_layout_stamp(sh, 'pine_snow', cv, lay, note='snow-laden pine (2x3, like `tree_b`)')
    if raw_exists('snow_maple_bare'):
        s = genart.sprite('snow_maple_bare', width=32, colors=24, sat=0.9)
        genart.resnap(s, P.TRUNK + [P.HAIR_BROWN[0], P.HAIR_BROWN[1], SN[1], SN[2], SN[3], S.SN_BLUE, O,
                                    P.OUTLINE_SOFT])
        nature._reink(s)
        mc = Canvas(32, 48)
        nature._shadow(mc, 17, 46, 11, 2.5)
        mc.blit(s, (32 - s.w) // 2, 48 - s.h - 1)
        add_layout_stamp(sh, 'maple_bare', mc, ['OO', 'BB', 'BB'],
                         note='bare winter maple, snow on its branches (2x3, same footprint as `tree`)')
    for side in ('w', 'e'):
        sp = winter_spur(side)
        add_layout_stamp(sh, 'forest_snow_spur_' + side, sp, ['OO', 'BB', 'BB'],
                         note='forest-edge breaker for forest_snow (rules as forest_spur_%s)' % side)
    sh.newline()
    sh.add(snowy_tile('bush', 3), SOLID, name='bush_snow')
    sh.add(snowy_tile('rock', 2), SOLID, name='rock_snow')
    sh.add(snowy_tile('stump', 2), SOLID, name='stump_snow')
    sh.add(S.boulder_snow(), SOLID, name='boulder_snow')
    sh.add(S.ice_block(), SOLID, name='ice_block')
    sh.add(S.snowdrift(1), SOLID, name='snowdrift')
    sh.notes['boulder_snow'] = 'round push-boulder look (use with a `boulder` / `block` puzzle object)'
    sh.notes['ice_block'] = 'cube of ice (pushable look; slides on ice when used as a `block` sprite)'
    cv, lay = snowy_stamp('rock_big', 3)
    add_layout_stamp(sh, 'rock_big_snow', cv, lay, note='2x2 boulder with a snow cap, solid')
    add_layout_stamp(sh, 'snowdrift_long', S.snowdrift(2), ['BB'], note='long 2x1 drift, solid')
    sh.newline()
    # ================= 5. street furniture
    for nm, depth in (('lamp', 2), ('streetlight_modern', 2), ('bench', 2)):
        cv, lay = snowy_stamp(nm, depth)
        add_layout_stamp(sh, nm + '_snow', cv, lay, note='the exterior `%s` with snow on it' % nm)
    sh.add(snowy_tile('mailbox', 2), SOLID, name='mailbox_snow')
    sh.add(snowy_tile('sign_wood', 2), SOLID, name='sign_wood_snow')
    sh.add(S.hydrant(), SOLID, name='hydrant')
    sh.add(S.salt_box(), SOLID, name='salt_box')
    a = sh.add(S.chimney_smoke(0), name='chimney_smoke')
    b = sh.add(S.chimney_smoke(1))
    sh.animate(a, [a, b], [500, 500])
    sh.notes['chimney_smoke'] = ('2-frame smoke puffs, `over` layer, walkable: the cell directly above '
                                 'a chimney top')
    sh.add(overhead_wire('h'), name='trolley_wire')
    sh.notes['trolley_wire'] = 'overhead streetcar wire across a cell (`over` layer); run it between trolley_pole stamps'
    sh.newline()
    add_layout_stamp(sh, 'snowman_a', S.snowman(0), ['O', 'B'], note='snowman, top hat, red scarf (1x2)')
    add_layout_stamp(sh, 'snowman_b', S.snowman(1), ['O', 'B'], note='small snowman, blue toque, stick arms')
    add_layout_stamp(sh, 'trolley_pole', overhead_wire('pole'), ['O', 'B'],
                     note='green trolley-wire pole with its bracket and wire (1x2)')
    add_layout_stamp(sh, 'hockey_net', S.hockey_net(), ['BB'], note='hockey goal, 2x1, solid')
    add_layout_stamp(sh, 'sign_401', S.road_sign_401('shield'), ['O', 'B'],
                     note='King\'s-highway-style route shield reading 401 on a post (fictional crown)')
    add_layout_stamp(sh, 'sign_401_guide', S.road_sign_401('guide'), ['OOO', 'BbB'],
                     note='green guide sign 401 WEST / WATERLOO on two posts; the middle cell is walkable')
    if raw_exists('snow_bus_shelter'):
        bs = place(genart.sprite('snow_bus_shelter', width=3 * T - 2, colors=32, sat=1.15), 3, 2)
        add_layout_stamp(sh, 'bus_shelter', bs, ['OOO', 'BBB'], note='glass bus shelter with a snowy roof')
    sh.newline()
    # ================= 6. vehicles
    if raw_exists('snow_plough'):
        pl = place(genart.sprite('snow_plough', height=3 * T - 2, colors=32, sat=1.2), 2, 3)
        add_layout_stamp(sh, 'snowplough', pl, ['OO', 'BB', 'BB'],
                         note='orange municipal snowplough facing down the screen (2x3), amber beacon')
    if raw_exists('snow_streetcar'):
        sc = genart.sprite('snow_streetcar', width=6 * T - 2, colors=40, sat=1.15)
        st = place(sc, 6, max(2, (sc.h + 1 + T - 1) // T))
        th_ = st.h // T
        add_layout_stamp(sh, 'streetcar', st, ['O' * 6] * (th_ - 2) + ['B' * 6] * 2,
                         note='red-and-white streetcar (fictional livery), facing left: a 6x2 body (solid) '
                              'under a trolley-pole row (`over`). Park it with its bottom row on a '
                              'tram_track row')
    sh.newline()
    # ================= 7. buildings
    roof_lines = {'model_center': (P.CLOTH_GREEN[0], P.TREE[0], P.TALL_GRASS[0], P.UI_TEXT, O),
                  'token_mart': (P.CLOTH_VIOLET[0], P.CLOTH_RED[0], P.UI_TEXT, O)}
    for nm, ramp, y_max in (('model_center', P.ROOF_TEAL, 60), ('token_mart', P.ROOF_VIOLET, 66)):
        cv, lay = Ext.stamp(nm)
        snow_roof(cv, ramp, y_max, lines=roof_lines[nm])
        S.snowcap(cv, depth=2, region=(0, 0, cv.w, 40), keep=tuple(S.SN) + (S.SN_BLUE,))
        add_layout_stamp(sh, nm + '_snow', cv, lay,
                         note='the exterior `%s` under snow: same doors, signage and footprint' % nm)
    sh.newline()
    for rawn, stn, wt, foot, doors, note in BUILDINGS:
        if not raw_exists(rawn):
            continue
        cv = gen_building(rawn, wt)
        if stn == 'donut_shop':
            donut_sign(cv)
        th = cv.h // T
        add_layout_stamp(sh, stn, cv, door_layout(wt, th, foot, doors), note=note)
        sh.newline()
    for rawn, stn, wt, foot, doors, hpx, note in TALL:
        if not raw_exists(rawn):
            continue
        s = genart.sprite(rawn, height=hpx, colors=40, sat=1.25)
        if s.w > wt * T:
            s = genart.sprite(rawn, width=wt * T, colors=40, sat=1.25)
        th = (s.h + 1 + T - 1) // T
        cv = Canvas(wt * T, th * T)
        cv.blit(s, (cv.w - s.w) // 2, th * T - s.h)
        add_layout_stamp(sh, stn, cv, door_layout(wt, th, foot, doors), note=note)
        sh.newline()
    if raw_exists('snow_covered_bridge'):
        s = genart.sprite('snow_covered_bridge', width=6 * T, colors=40, sat=1.15)
        th = (s.h + T - 1) // T
        cv = Canvas(6 * T, th * T)
        cv.blit(s, 0, th * T - s.h)
        lay = ['O' * 6] * th
        add_layout_stamp(sh, 'covered_bridge', cv, lay,
                         note='red covered bridge, side view (6x%d), entirely `over`: the player walks INSIDE '
                              'it, hidden, along its bottom row (the lane between the two portals). Lay it '
                              'east-west across a frozen_stream; put snow_path (or any walkable ground) under '
                              'the bottom row and keep the rows above it blocked (stream, forest or solid '
                              'tiles) so the only way through is the lane' % th)
        sh.newline()
    return sh


# ------------------------------------------------------------------ docs + preview
def tile_props(sh, tid):
    p = dict(sh.props.get(tid, {}))
    return ', '.join('`%s`' % k if v is True else '`%s: %s`' % (k, v) for k, v in sorted(p.items())) or '-'


def stamp_rows(st):
    w, h = st['w'], st['h']
    over = st['layers'].get('over')
    n_over = sum(1 for j in range(h) if over and any(v >= 0 for v in over[j]))
    return n_over


def write_doc(sh):
    lines = ['<!-- EXTERIOR:BEGIN (generated by tools/art/tiles_exterior/build_snow.py) -->',
             '## 1. Exterior: tileset `exterior_snow`', '',
             'Image `public/assets/game/tilesets/exterior_snow.png` (16 columns, %d px tall; limit %d), '
             'Tiled tileset `exterior_snow.tsj`, catalog `exterior_snow.catalog.json`. Ids and names are '
             'append-only. Rebuild: `python3 tools/art/tiles_exterior/build_snow.py`.' % (sh.rows * T, MAX_PX), '',
             '**Use in a map** (tools/maps): `MapDef(id, w, h, tilesets=[\'exterior\', \'exterior_snow\'])` '
             '(add `\'exterior2\'` too if you need its stamps). Then `m.tile(\'ground\', x, y, \'snow_a\')`, '
             '`m.stamp(\'house_snow_red\', x, y)`, `m.tile(\'detail\', x, y, \'hydrant\')`; autotiles from '
             '`Tileset.get(\'exterior_snow\').cat[\'autotiles\'][...]` exactly like the exterior ones (same blob '
             'keys, same `byConnection` keys, same forest lattice). Add `tileset=\'exterior_snow\'` to be '
             'explicit; names are unique across all exterior sheets (the validator checks it). At runtime: '
             '`s.setTile(\'ground\', x, y, \'exterior_snow:ice\')`, `s.swapStamp(\'snowman_a\', x, y, '
             '{ tileset: \'exterior_snow\' })`.', '',
             'Weather: put `weather: snow` on the map or zone (ENGINE_API §11.8). Snow ground tiles also carry '
             '`snow: true`, so footprints show on them even without falling snow.', '',
             'Layers as in ART_CATALOG_EXTERIOR: ground tiles and blob/ledge pieces on `ground`; stamps\' '
             'base on `detail` and over rows on `over`; overlays (tram_track) on `detail`.', '',
             '### Single tiles', '', '| name | id | layer | properties | notes |', '| --- | --- | --- | --- | --- |']
    ground_names = {'snow_', 'deep_', 'frost', 'rink_'}
    for n, i in sh.tiles.items():
        layer = 'ground' if any(n.startswith(g) for g in ground_names) else \
            'over' if n in ('chimney_smoke', 'trolley_wire') else 'detail'
        an = ' (animated)' if i in sh.anims else ''
        lines.append('| `%s` | %d%s | %s | %s | %s |' % (n, i, an, layer, tile_props(sh, i), sh.notes.get(n, '')))
    lines += ['', '### Stamps', '',
              'Layout: `over rows` go to the `over` layer (walk behind); base cells are solid unless noted; '
              '`door` cells carry `door: true` (put the warp there; the path runs along the row below).', '',
              '| name | w x h | over rows | doors (x,y) | notes |', '| --- | --- | --- | --- | --- |']
    for n, st in sh.stamps.items():
        doors = ', '.join('(%d,%d)' % (d['x'], d['y']) for d in st.get('door', [])) or '-'
        lines.append('| `%s` | %dx%d | %d | %s | %s |' % (n, st['w'], st['h'], stamp_rows(st), doors,
                                                           sh.notes.get(n, '')))
    lines += ['', '### Autotiles', '', '| name | kind | properties | notes |', '| --- | --- | --- | --- |']
    for n, at in sh.autotiles.items():
        kind = '47-piece blob (`blob[key]`, 13 named pieces%s)' % (', `c_variants`' if 'c_variants' in at else '') \
            if 'blob' in at else 'connection (`byConnection[nesw]` + aliases)' if 'byConnection' in at else \
            'forest lattice (`<row>_<col>`)'
        any_id = at.get('c', at.get('h', next(iter(v for v in at.values() if isinstance(v, int)))))
        lines.append('| `%s` | %s | %s | %s |' % (n, kind, tile_props(sh, any_id), sh.notes.get(n, '')))
    lines += ['', 'Blob rules are those of `path` in ART_CATALOG_EXTERIOR (key = 8 neighbour flags '
              '`n ne e se s sw w nw`, diagonals only when both orthogonals are material, cells beyond the '
              'map edge count as material). Every blob keeps its own snow margin, so separate two different '
              'blob materials by one plain snow cell; the exceptions are `ice_hole` (drawn on lake ice: paint '
              'the lake first, then the hole cells) and `snowfield` (drawn on grass).', '',
              '<!-- EXTERIOR:END -->']
    block = '\n'.join(lines)
    if os.path.exists(DOC):
        txt = open(DOC).read()
        a = txt.find('<!-- EXTERIOR:BEGIN')
        b = txt.find('<!-- EXTERIOR:END -->')
        if a >= 0 and b >= 0:
            txt = txt[:a] + block + txt[b + len('<!-- EXTERIOR:END -->'):]
        else:
            txt = txt + '\n' + block + '\n'
    else:
        txt = '# Snow art catalog (ART-S4)\n\n' + block + '\n'
    with open(DOC, 'w') as f:
        f.write(txt)


def preview(img):
    os.makedirs(PREV, exist_ok=True)
    im = img.to_image()
    bg = Canvas(im.width, im.height, (90, 110, 140, 255)).to_image()
    bg.alpha_composite(im)
    bg.resize((im.width * 2, im.height * 2), 0).save(os.path.join(PREV, 'snow_sheet_2x.png'))


def main():
    sh = build()
    img = sh.image()
    bad = set(c for r in img.px for c in r) - lib.palette_set()
    if bad:
        print('WARNING: %d off-palette colours, e.g. %s' % (len(bad), sorted(bad)[:5]))
    px = sh.rows * T
    assert px <= MAX_PX, 'exterior_snow is %d px tall (limit %d)' % (px, MAX_PX)
    os.makedirs(OUT, exist_ok=True)
    img.to_image().save(os.path.join(OUT, NAME + '.png'))
    write_json(os.path.join(OUT, NAME + '.tsj'), sh.tsj(NAME, NAME + '.png'))
    write_json(os.path.join(OUT, NAME + '.catalog.json'), sh.catalog())
    write_doc(sh)
    print('%s: %d tiles used, %d rows (%dpx tall)' % (NAME, len(sh.slots), sh.rows, px))
    if '--no-preview' not in sys.argv:
        preview(img)


if __name__ == '__main__':
    main()
