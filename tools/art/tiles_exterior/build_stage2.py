"""Stage 2 exterior block (Caltrain Line, Menlo Park, Gradient Gym, slice gaps).

Called at the very end of build.build(), so every tile here is appended after
all older art and no existing id moves.
"""
import os

from PIL import Image

import lib
import palette as P
import genart
import nature
import props
import buildings
import stage2 as S
from lib import Canvas, T

SOLID = {'solid': True}
ROOT = os.path.abspath(os.path.join(lib.HERE, '..', '..', '..'))
FX = os.path.join(ROOT, 'public', 'assets', 'game', 'sprites', 'fx')


# ------------------------------------------------------------ helpers
def add_layout_stamp(sh, name, frames, layout, ms=500, note='', cell=None):
    """Slice frames[0] (w*16 x h*16) into a stamp with per-cell codes:
    'O' over (walkable), 'B' base solid, 'b' base walkable, 'D' base door,
    'G' base walkable (opaque ground-like piece), '.' must be empty.
    Later frames animate the cells that differ. cell: {(x,y): props}."""
    if not isinstance(frames, (list, tuple)):
        frames = [frames]
    f0 = frames[0]
    w, h = f0.w // T, f0.h // T
    assert len(layout) == h and all(len(r) == w for r in layout), (name, w, h)
    c0, r0 = sh.block(w, h)
    base = [[-1] * w for _ in range(h)]
    over = [[-1] * w for _ in range(h)]
    ids0 = [[-1] * w for _ in range(h)]
    for j in range(h):
        for i in range(w):
            code = layout[j][i]
            t = f0.crop(i * T, j * T, T, T)
            if code == '.':
                assert t.empty(), (name, i, j, 'not empty')
                continue
            pr = None
            if code == 'B':
                pr = dict(SOLID)
            elif code == 'D':
                pr = {'door': True}
            if cell and (i, j) in cell:
                pr = dict(pr or {}, **cell[(i, j)])
            if t.empty() and not pr:
                continue
            tid = sh.place(c0 + i, r0 + j, t, pr)
            ids0[j][i] = tid
            (over if code == 'O' else base)[j][i] = tid
    seqs = [[[ids0[j][i]] for i in range(w)] for j in range(h)]
    for fr in frames[1:]:
        cb, rb = sh.block(w, h)
        for j in range(h):
            for i in range(w):
                if ids0[j][i] < 0:
                    continue
                t = fr.crop(i * T, j * T, T, T)
                if t.key() == f0.crop(i * T, j * T, T, T).key():
                    seqs[j][i].append(ids0[j][i])
                else:
                    seqs[j][i].append(sh.place(cb + i, rb + j, t, sh.props.get(ids0[j][i])))
    for j in range(h):
        for i in range(w):
            s = seqs[j][i]
            if s[0] >= 0 and len(set(s)) > 1:
                sh.animate(s[0], s, ms)
    st = {'w': w, 'h': h, 'layers': {'base': base}}
    if any(v >= 0 for r in over for v in r):
        st['layers']['over'] = over
    doors = [{'x': i, 'y': j} for j in range(h) for i in range(w) if layout[j][i] == 'D']
    if doors:
        st['door'] = doors
    sh.stamps[name] = st
    if note:
        sh.notes[name] = note
    return st


def fit_canvas(spr, tw, th, shadow=True, sx=None):
    """Bottom-centre a sprite in a tw x th tile canvas with a soft shadow."""
    c = Canvas(tw * T, th * T)
    x = (c.w - spr.w) // 2 if sx is None else sx
    y = c.h - spr.h - 1
    if shadow:
        for xx in range(x + 2, x + spr.w + 1):
            c.put(xx, c.h - 1, P.SHADOW)
    c.blit(spr, x, y)
    return c


def gen_sprite(raw, width=None, height=None, colors=48, sat=1.3):
    return genart.sprite(raw, width=width, height=height, colors=colors, sat=sat)


def mirror(cv):
    out = Canvas(cv.w, cv.h)
    for y in range(cv.h):
        out.px[y] = list(reversed(cv.px[y]))
    return out


def autotile_by_conn(sh, name, fn, props_=SOLID, names=None):
    names = names or props.FENCE_NAMES
    at, bykey = {}, {}
    for nm, conn in names.items():
        i = sh.add(fn(conn), props_)
        at[nm] = i
        bykey[conn] = i
    at['byConnection'] = bykey
    sh.autotiles[name] = at
    return at


def _split_snap(spr):
    """Leafy pixels -> TREE ramp, everything else -> TRUNK ramp (keeps the
    canopy free of brown speckle)."""
    leaf = P.TREE + [P.OUTLINE]
    bark = P.TRUNK + P.WOOD[:2] + [P.OUTLINE, P.OUTLINE_SOFT]
    for y in range(spr.h):
        for x in range(spr.w):
            c = spr.px[y][x]
            if c[3] != 255 or c == P.OUTLINE:
                continue
            pal = leaf if c[1] >= c[0] - 8 else bark
            spr.px[y][x] = min(pal, key=lambda m: (m[0] - c[0]) ** 2 * 3 + (m[1] - c[1]) ** 2 * 4
                               + (m[2] - c[2]) ** 2 * 2)


# ------------------------------------------------------------ build
def build(sh):
    sh.newline()
    # ===================================================== CALTRAIN LINE
    at = {}
    bykey = {}
    for nm, conn in S.RAIL_NAMES.items():
        i = sh.add(S.rail_piece(conn), SOLID)
        at[nm] = i
        bykey[conn] = i
    at['byConnection'] = bykey
    at['crossing_h'] = sh.add(S.rail_piece('ew', deck=True))
    at['crossing_v'] = sh.add(S.rail_piece('ns', deck=True))
    sh.autotiles['rail'] = at
    sh.notes['rail'] = 'track'
    sh.add(S.crossing_arm(), name='crossing_arm')
    sh.newline()

    # platform: 9-piece top + 1-row variants + south face row
    pf = {}
    spec = {'nw': (1, 0, 1, 0), 'n': (1, 0, 0, 0), 'ne': (1, 0, 0, 1),
            'w': (0, 0, 1, 0), 'c': (0, 0, 0, 0), 'e': (0, 0, 0, 1),
            'sw': (0, 1, 1, 0), 's': (0, 1, 0, 0), 'se': (0, 1, 0, 1),
            'row_w': (1, 1, 1, 0), 'row': (1, 1, 0, 0), 'row_e': (1, 1, 0, 1)}
    for nm, (n, s, w, e) in spec.items():
        pf[nm] = sh.add(S.platform_piece(n, s, w, e))
    for nm in ('face_l', 'face_m', 'face_r'):
        pf[nm] = sh.add(S.platform_face(nm[-1]), SOLID)
    for nm in ('steps', 'ramp_w', 'ramp_e'):
        pf[nm] = sh.add(S.platform_face(nm))
    sh.autotiles['platform'] = pf
    sh.newline()

    # gravel + sidewalk blob autotiles (same layout as path/pavement)
    import build as B
    B.build_area(sh, 'gravel', render=lambda k, nb, f, var=0: S.area_tile(k, nb, var))
    B.build_area(sh, 'sidewalk', render=lambda k, nb, f, var=0: S.area_tile(k, nb, var))
    sw = sh.autotiles['sidewalk']
    sw['c_variants'] = [sw['c'], sh.add(S.area_tile('sidewalk', __import__('ground').named_pieces()['c'], 1))]
    sh.newline()

    # dry tall grass, lawn, critters, small props
    for top in (False, True):
        a = sh.add(S.tall_grass_dry(0, top), {'grass': True},
                   name='tall_grass_dry_top' if top else 'tall_grass_dry')
        b = sh.add(S.tall_grass_dry(1, top), {'grass': True})
        sh.animate(a, [a, b], B.GRASS_MS)
    sh.add(S.lawn('a'), name='lawn_a')
    sh.add(S.lawn('b'), name='lawn_b')
    g = S.goose_frames()
    a = sh.add(g[0], SOLID, name='goose'); b = sh.add(g[1], SOLID)
    sh.animate(a, [a, b], [900, 400])
    pg = S.pigeon_frames()
    a = sh.add(pg[0], name='pigeon'); b = sh.add(pg[1])
    sh.animate(a, [a, b], [700, 300])
    sh.add(S.scooter(), SOLID, name='scooter')
    sh.newline()

    # fences / hedges
    autotile_by_conn(sh, 'fence_chainlink', S.chainlink)
    sh.newline()
    ht = {}
    by = {}
    for nm, conn in props.FENCE_NAMES.items():
        base_conn = conn if 'n' in conn else 'n' + conn
        base = sh.add(props.hedge(base_conn), SOLID)
        cap = -1 if 'n' in conn else sh.add(S.hedge_tall_cap(conn))
        ht[nm] = {'base': base, 'cap': cap}
        by[conn] = {'base': base, 'cap': cap}
    ht['byConnection'] = by
    sh.autotiles['hedge_tall'] = ht
    sh.newline()

    # stamps: crossing gate + level crossing
    gf = S.crossing_gate_frames()
    add_layout_stamp(sh, 'crossing_gate', gf, ['O', 'B'], ms=[500, 500])
    lc = []
    for f in range(2):
        c = Canvas(64, 80)
        c.blit(gf[f], 0, 0)
        c.blit(S.rail_piece('ew'), 0, 32)
        c.blit(S.rail_piece('ew', deck=True), 16, 32)
        c.blit(S.rail_piece('ew', deck=True), 32, 32)
        c.blit(S.rail_piece('ew'), 48, 32)
        c.blit(gf[1 - f], 48, 48)
        lc.append(c)
    add_layout_stamp(sh, 'level_crossing', lc, ['O...', 'B...', 'BbbB', '...O', '...B'],
                     ms=[500, 500])
    sh.newline()
    for kind in ('l', 'm', 'pillar', 'r'):
        cv = S.overpass_column(kind)
        lay = ['O', 'O', {'l': 'B', 'r': 'B', 'pillar': 'B', 'm': 'b'}[kind]]
        add_layout_stamp(sh, 'overpass_' + kind, cv, lay)
    add_layout_stamp(sh, 'ticket_machine', S.ticket_machine_frames(), ['O', 'B'], ms=[600, 600])
    pole = fit_canvas(gen_sprite('ext_power_pole', height=46, colors=32), 1, 3)
    add_layout_stamp(sh, 'power_pole', pole, ['O', 'O', 'B'])
    sh.newline()
    for nm, label in (('station_sign', ''), ('station_sign_menlo', 'MENLO PARK'),
                      ('station_sign_soma', 'SOMA NODE')):
        add_layout_stamp(sh, nm, S.station_sign(label), ['OOO', 'BbB'])
    shel = fit_canvas(gen_sprite('ext_station_shelter', width=64, colors=40), 4, 3)
    add_layout_stamp(sh, 'station_shelter', shel, ['OOOO', 'BBBB', 'BBBB'])
    sh.newline()
    cab = gen_sprite('ext_train_cab', width=96, colors=40)
    car_a = fit_canvas(cab, 6, 3, shadow=False)
    car_b = mirror(car_a)
    add_layout_stamp(sh, 'train_car_a', car_a, ['OOOOOO', 'BBBBBB', 'BDBBDB'])
    add_layout_stamp(sh, 'train_car_b', car_b, ['OOOOOO', 'BBBBBB', 'BDBBDB'])
    os.makedirs(FX, exist_ok=True)
    tr = Canvas(192, 48)
    tr.blit(car_a, 0, 0)
    tr.blit(car_b, 96, 0)
    im = tr.to_image()
    im = im.crop(im.getbbox())
    im.save(os.path.join(FX, 'train.png'))
    sh.newline()

    # ===================================================== MENLO PARK
    for name, (raw, wt, foot, doors, cols) in buildings.SPEC_S2.items():
        cv, over_rows, doors = buildings.building(name)
        hh = cv.h // T
        lay = []
        for j in range(hh):
            row = ''
            for i in range(wt):
                row += 'O' if j < over_rows else ('D' if (j == hh - 1 and i in doors) else 'B')
            lay.append(row)
        add_layout_stamp(sh, name, cv, lay)
        sh.newline() if wt > 8 else None
    sh.newline()
    oak = genart.sprite('ext_oak_tree', width=48, colors=40, sat=1.0)
    _split_snap(oak)
    nature._reink(oak)
    oc = Canvas(48, 64)
    nature._shadow(oc, 25, 62, 15, 2.5)
    oc.blit(oak, 0, 64 - oak.h - 1)
    add_layout_stamp(sh, 'oak_tree', oc, ['OOO', 'OOO', 'BBB', 'BBB'])
    gate = fit_canvas(gen_sprite('ext_campus_gate', width=48, colors=32), 3, 2)
    add_layout_stamp(sh, 'campus_gate', gate, ['OOO', 'BbB'])
    booth = fit_canvas(gen_sprite('ext_security_booth', width=30, colors=32), 2, 3)
    add_layout_stamp(sh, 'security_booth', booth, ['OO', 'BB', 'BB'])
    sh.newline()
    add_layout_stamp(sh, 'banner_pole', S.banner_frames(), ['O', 'O', 'B'], ms=[450, 450])
    add_layout_stamp(sh, 'leaderboard_screen', S.leaderboard_frames(), ['OOO', 'BBB'],
                     ms=[700, 500, 600])
    add_layout_stamp(sh, 'fountain_modern', S.fountain_modern_frames(), ['BB', 'BB'], ms=220)
    add_layout_stamp(sh, 'sand_hill_sign', S.sand_hill_sign(), ['OOO', 'bBb'])
    sh.newline()
    cs = gen_sprite('ext_coffee_cart', width=32, colors=40)
    buildings._hue_to_ramp(cs, buildings._is_pink, [P.WOOD[1], P.WOOD[2], P.WOOD[3]])
    cart = fit_canvas(cs, 2, 3)
    add_layout_stamp(sh, 'coffee_cart', cart, ['OO', 'BB', 'BB'])
    taxi = fit_canvas(gen_sprite('ext_robotaxi', height=30, colors=40), 3, 2)
    add_layout_stamp(sh, 'robotaxi', taxi, ['OOO', 'BBB'])
    for side in ('w', 'e'):
        cv = S.forest_spur(side)
        lay = ['OB', 'BB', 'BB'] if side == 'w' else ['BO', 'BB', 'BB']
        add_layout_stamp(sh, 'forest_spur_' + side, cv, lay)
    sh.newline()
