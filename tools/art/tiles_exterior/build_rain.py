#!/usr/bin/env python3
"""Build the RAIN exterior tileset, exterior_rain (ART-S5: Act 3, Seattle / the ferry /
Redmond / the Cascades).

    python3 tools/art/tiles_exterior/build_rain.py [--no-preview]

Writes public/assets/game/tilesets/exterior_rain.{png,tsj,catalog.json} and the exterior
part of docs/ART_CATALOG_RAIN.md (between the EXTERIOR markers), plus a review preview in
tools/art/tiles_exterior/preview/rain_sheet_2x.png.

Its own sheet (the first exterior sheet must not grow), kept under 2048 px tall. A rain
map embeds it with the first sheet:
    MapDef(id, w, h, tilesets=['exterior', 'exterior_rain'])
Names are unique across exterior, exterior2, exterior_snow and exterior_rain
(tools/maps/validate.py checks it). Ids and names are APPEND-ONLY: add new art at the end
of build().

Generated sources: tools/art/gen/raw/rain_*.png (prompts in gen_sources_rain.py; this
script never calls the generator). Ground, water edges, piers, rails, dam and small props
are drawn in code (rain.py).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import lib  # noqa: E402
import palette as P  # noqa: E402
import genart  # noqa: E402
import ground  # noqa: E402
import nature  # noqa: E402
import rain as R  # noqa: E402
from lib import Canvas, T  # noqa: E402
from sheet import Sheet, write_json  # noqa: E402
from build_stage3 import add_layout_stamp, place, gen_building, building_layout  # noqa: E402
from build_snow import build_conn, raw_exists, tile_props, stamp_rows  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
DOC = os.path.join(ROOT, 'docs', 'ART_CATALOG_RAIN.md')
PREV = os.path.join(HERE, 'preview')
NAME = 'exterior_rain'
MAX_PX = 2048

SOLID = {'solid': True}
WATERP = {'water': True, 'solid': True}
O = P.OUTLINE


def build_blob(sh, kind, frames=1, props=None, ms=280, var_tiles=None, name=None):
    """47-piece blob autotile (layout as build_snow.build_blob) drawn by rain.render_area."""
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
                    sh.place(c0 + i, r0 + j, R.render_area(kind, nb, f), props))
        c1, r1 = sh.block(11, 3)
        for n, k in enumerate(extra):
            t = R.render_area(kind, configs[k], f)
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
            cv.append(sh.add(t, props))
        sh.newline()
        at['c_variants'] = cv
    at['blob'] = {k: v[0] for k, v in ids.items()}
    sh.autotiles[name or kind] = at
    return at


def conifer_forest(rawname):
    c = nature.forest_canvas(3, 3, rawname)
    rows = {'top': 0, 'mid': 1, 'join': 2, 'bottom': 6}
    cols = {'l_out': 0, 'r_in': 1, 'l_in': 2, 'r_out': 5}
    return {rn + '_' + cn: c.crop(cx * T, ry * T, T, T) for rn, ry in rows.items() for cn, cx in cols.items()}


def tree_2x3(rawname):
    s = nature.tree_sprite(rawname)
    c = Canvas(32, 48)
    nature._shadow(c, 17, 46, 11, 2.5)
    c.blit(s, (32 - s.w) // 2, 48 - s.h - 1)
    return c


def forest_spur(rawname, side):
    """2x3 forest-edge breaker: one tree of the forest, the lattice half on `side` cut off."""
    full = nature.forest_canvas(2, 1, rawname)
    x0 = 0 if side == 'w' else full.w - 32
    return full.crop(x0, 0, 32, 48)


# (raw, stamp, width tiles, footprint rows, door columns, note)
BUILDINGS = [
    ('rain_market', 'waterfront_market', 9, 3, (4,),
     'Seattle waterfront public market hall: cream brick, green trim, striped stall awnings, a '
     'street clock, red roof sign reading MARKET; double door centre bottom.'),
    ('rain_coffee_a', 'coffee_shop', 5, 3, (2,),
     'Corner coffee shop: red brick, green awning, cup-shaped hanging sign, folded cafe umbrellas.'),
    ('rain_coffee_b', 'coffee_roaster', 4, 3, (2,),
     'Tiny clapboard coffee roaster with a steaming roaster chimney and a blank chalkboard.'),
    ('rain_warehouse_a', 'warehouse_brick', 7, 3, (3,),
     'Old red-brick waterfront warehouse: arched windows, roll-up cargo door (left, solid), water '
     'tank, fire escape.'),
    ('rain_warehouse_b', 'warehouse_loft', 6, 3, (3,),
     'Converted brick warehouse offices: stepped parapet, steel windows, rooftop terrace, bikes.'),
    ('rain_ferry_terminal', 'ferry_terminal', 8, 3, (4,),
     'Ferry terminal: white steel and glass, arched green roof, clock tower, ferry banner.'),
    ('rain_house_craftsman', 'house_craftsman', 5, 3, (2,),
     'Craftsman bungalow: sage shingles, deep eaves, stone porch columns, red door.'),
    ('rain_house_blue', 'house_foursquare', 5, 3, (2,),
     'Slate-blue foursquare house: dormer, porch, yellow door, hanging basket, rain barrel.'),
    ('rain_print_shop', 'print_shop', 5, 3, (2,),
     'Redmond print shop: yellow brick, letterpress in the window, ink-roller hanging sign.'),
    ('rain_loading_dock', 'loading_dock', 6, 3, (5,),
     'Printing-works loading dock: corrugated walls, two roll-up shutters (solid), side door at '
     'the right.'),
    ('rain_gym_token', 'gym_token', 7, 3, (3,),
     'Gym 8 (Redmond), Sennrich\'s Token Works: brick printing works, sawtooth glass roof, brick '
     'chimney, giant wooden type block on the roof; green double door.'),
    ('rain_gym_attention', 'gym_attention', 7, 3, (3,),
     'Gym 7 (Seattle), Vaswani\'s Attention Gym: cedar and glass hall, glass dome where four '
     'spotlight beams meet; glass double door.'),
    ('rain_datacentre', 'datacentre_hall', 12, 3, (6,),
     'Cascade Data Centre: huge windowless concrete hall, rooftop fan units, one steel security '
     'door (centre bottom).'),
    ('rain_hydro_house', 'hydro_house', 6, 3, (3,),
     'Art-deco hydro powerhouse at the foot of the dam: tall lit windows, penstock pipes, '
     'insulators.'),
    ('rain_ranger_station', 'ranger_station', 5, 3, (2,),
     'Mountain-pass ranger station / rest stop: log walls, green metal roof, porch bench.'),
]
TALL = [
    # (raw, stamp, width tiles, footprint rows, doors, height px, note)
    ('rain_needle', 'sky_needle', 3, 2, (), 9 * T - 1,
     'Seattle landmark: a slender observation tower with a saucer-shaped top deck (original '
     'design), 3x9. Rows above the base are `over`; the base (bottom 2 rows) is solid.'),
    ('rain_glass_office', 'glass_office', 6, 3, (2, 3), 8 * T - 1,
     'Downtown glass office block, five storeys of teal glass; glass double door.'),
    ('rain_glass_tower', 'glass_tower', 4, 2, (1, 2), 9 * T - 1,
     'Tall glass skyscraper with a diamond steel lattice; revolving door.'),
]


def build():
    sh = Sheet()
    # ================= 1. ground
    for v in 'abcd':
        sh.add(R.wet_pave(v), name='wet_pave_' + v)
    sh.notes['wet_pave_a'] = 'wet concrete sidewalk (default city ground). Mix a/b/c/d ~40/20/20/20%'
    for small in (False, True):
        fr = [sh.add(R.puddle(f, small), name=('puddle_small' if small else 'puddle') if f == 0 else None)
              for f in range(3)]
        sh.animate(fr[0], fr, [700, 160, 160])
    sh.notes['puddle'] = 'walkable puddle with a raindrop ring (3 frames); puddle_small likewise'
    sh.add(R.cobble('a'), name='cobble_wet_a')
    sh.add(R.cobble('b'), name='cobble_wet_b')
    sh.notes['cobble_wet_a'] = 'wet market cobbles'
    sh.newline()
    for v in 'abcd':
        sh.add(R.moss(v), name='moss_' + v)
    sh.notes['moss_a'] = 'mossy forest floor (default Cascades ground)'
    for top in (False, True):
        a = sh.add(R.fern(0, top), {'grass': True}, name='fern_top' if top else 'fern')
        b = sh.add(R.fern(1, top), {'grass': True})
        sh.animate(a, [a, b], 650)
    sh.notes['fern'] = 'encounter ferns (`grass: true`, 2-frame sway); `fern_top` on the patch\'s top row'
    sh.add(R.concrete('a'), name='concrete_a')
    sh.add(R.concrete('b'), name='concrete_b')
    sh.notes['concrete_a'] = 'dam crest / yard concrete slab (a: with joints, b: plain with a wet streak)'
    sh.add(R.hazard(False), name='hazard_stripe_h')
    sh.add(R.hazard(True), name='hazard_stripe_v')
    sh.add(R.drain_grate(), name='drain_grate')
    sh.add(R.manhole(), name='manhole_wet')
    sh.notes['manhole_wet'] = 'manhole on wet pavement (the exterior sheet already has `manhole`)'
    sh.newline()
    sh.add(R.ferry_deck('a'), name='ferry_deck_a')
    sh.add(R.ferry_deck('b'), name='ferry_deck_b')
    sh.add(R.ferry_deck('a', 'h'), name='ferry_deck_line_h')
    sh.add(R.ferry_deck('a', 'v'), name='ferry_deck_line_v')
    sh.add(R.ferry_hatch(), name='ferry_hatch')
    sh.notes['ferry_deck_a'] = 'painted green steel ferry deck (b: non-slip tread); line_h/_v carry the yellow walkway line'
    # dam
    sh.add(R.dam_face('a'), SOLID, name='dam_face_a')
    sh.add(R.dam_face('b'), SOLID, name='dam_face_b')
    sh.add(R.dam_face_top(), SOLID, name='dam_face_top')
    sh.notes['dam_face_top'] = ('dam face under the crest lip; stack dam_face_a/b below it, spillway '
                                'columns between, spillway_foot at the bottom')
    fr = [sh.add(R.spillway(f), WATERP, name='spillway' if f == 0 else None) for f in range(2)]
    sh.animate(fr[0], fr, 160)
    fr = [sh.add(R.spillway(f, True), WATERP, name='spillway_foot' if f == 0 else None) for f in range(2)]
    sh.animate(fr[0], fr, 200)
    sh.newline()
    # ================= 2. blob areas
    named_c = ground.named_pieces()['c']
    build_blob(sh, 'harbour', frames=4, props=WATERP)
    sh.notes['harbour'] = ('Puget-Sound water (`water`, `solid`, 4 frames) inside a concrete seawall; '
                           'surround = wet pavement. The north edge shows the wet seawall face')
    build_blob(sh, 'lake', frames=4, props=WATERP, name='lake_shore')
    sh.notes['lake_shore'] = 'lake water (`water`, `solid`, 4 frames) with a pebble shore; surround = moss'
    build_blob(sh, 'pier', frames=4, name='pier_deck')
    sh.notes['pier_deck'] = ('wet plank pier / boardwalk (walkable) standing in harbour water: paint the '
                             'deck cells; the margin is animated harbour water with pilings on the south face')
    road_marks = [R.road_line(k) for k in ('h', 'v', 'h_white', 'v_white', 'stop')]
    at = build_blob(sh, 'road', var_tiles=road_marks, name='wet_road')
    for k, n in zip(('line_h', 'line_v', 'lane_h', 'lane_v', 'stop_bar'), at['c_variants'][1:]):
        at[k] = n
    sh.notes['wet_road'] = ('wet asphalt with a kerb, on wet pavement. Centre-only paint: line_h/line_v '
                            '(dashed yellow), lane_h/lane_v (dashed white), stop_bar')
    build_blob(sh, 'gravel', name='gravel_road')
    sh.notes['gravel_road'] = 'mountain-pass gravel road on moss'
    # ================= 3. connection sets
    build_conn(sh, 'guardrail', lambda c: R.rail(c, 'guard'), props=SOLID)
    sh.notes['guardrail'] = 'steel W-beam road guardrail on wooden posts, solid, by connection'
    build_conn(sh, 'seawall_rail', lambda c: R.rail(c, 'seawall'), props=SOLID)
    sh.notes['seawall_rail'] = 'green iron waterfront railing, solid, by connection'
    build_conn(sh, 'dam_parapet', lambda c: R.rail(c, 'parapet'), props=SOLID)
    sh.notes['dam_parapet'] = 'concrete dam-crest parapet, solid, by connection'
    build_conn(sh, 'ferry_rail', lambda c: R.rail(c, 'ferry'), props=SOLID)
    sh.notes['ferry_rail'] = 'white ship\'s railing, solid, by connection (a lone post carries a life ring)'
    # ================= 4. nature
    if raw_exists('rain_fir'):
        fp = conifer_forest('rain_fir')
        c0, r0 = sh.block(4, 4)
        forest = {}
        for j, rk in enumerate(('top', 'mid', 'join', 'bottom')):
            for i, ck in enumerate(('l_out', 'l_in', 'r_in', 'r_out')):
                forest[rk + '_' + ck] = sh.place(c0 + i, r0 + j, fp[rk + '_' + ck], SOLID)
        sh.autotiles['forest_rain'] = forest
        sh.notes['forest_rain'] = 'dark evergreen fir forest: same keys and lattice as the exterior `forest`'
        add_layout_stamp(sh, 'fir', tree_2x3('rain_fir'), ['OO', 'BB', 'BB'],
                         note='Douglas fir (2x3, like `tree`)')
        for side in ('w', 'e'):
            add_layout_stamp(sh, 'forest_rain_spur_' + side, forest_spur('rain_fir', side), ['OO', 'BB', 'BB'],
                             note='forest-edge breaker for forest_rain (rules as forest_spur_%s)' % side)
    if raw_exists('rain_cedar'):
        add_layout_stamp(sh, 'cedar', tree_2x3('rain_cedar'), ['OO', 'BB', 'BB'],
                         note='western red cedar (2x3)')
    if raw_exists('rain_maple_moss'):
        add_layout_stamp(sh, 'maple_moss', tree_2x3('rain_maple_moss'), ['OO', 'BB', 'BB'],
                         note='bigleaf maple draped in moss (2x3)')
    sh.newline()
    for nm, fn in (('rock_moss', R.rock_moss), ('stump_moss', R.stump_moss), ('fern_bush', R.fern_bush),
                   ('bollard_dock', R.bollard_dock), ('fish_crate', R.fish_crate), ('rain_barrel', R.rain_barrel),
                   ('newspaper_box', R.newspaper_box), ('trash_bin', R.trash_bin),
                   ('parking_meter', R.parking_meter), ('ferry_vent', R.ferry_vent),
                   ('ferry_bollard', R.ferry_bollard), ('life_ring_post', R.life_ring_post),
                   ('cafe_table', R.cafe_table)):
        sh.add(fn(), SOLID, name=nm)
    sh.add(R.cleat(), name='cleat')
    sh.notes['cleat'] = 'mooring cleat on a pier (walkable)'
    sh.newline()
    add_layout_stamp(sh, 'boulder_moss', R.boulder_moss(), ['BB', 'BB'], note='2x2 mossy boulder, solid')
    add_layout_stamp(sh, 'log_moss', R.log_moss(), ['BB'], note='fallen mossy log, 2x1, solid')
    add_layout_stamp(sh, 'streetlamp_rain', [R.streetlamp_rain(0), R.streetlamp_rain(1)], ['O', 'B'], ms=[900, 900],
                     note='green street lamp with a lit globe (slow glow, 2 frames)')
    add_layout_stamp(sh, 'sign_ferry', R.sign_post('ferry'), ['O', 'B'],
                     note='green ferry sign on a post (ferry glyph, no letters)')
    add_layout_stamp(sh, 'sign_pass', R.sign_post('pass'), ['O', 'B'],
                     note='brown mountain-pass sign on a post (mountain glyph, no letters)')
    add_layout_stamp(sh, 'ferry_bench', R.ferry_bench(), ['BB'], note='deck bench, 2x1, solid')
    add_layout_stamp(sh, 'ferry_funnel', R.ferry_funnel(), ['OO', 'BB', 'BB'], note='ferry funnel, 2x3')
    add_layout_stamp(sh, 'sluice_gate', R.sluice_gate(), ['BB', 'BB'], note='steel sluice gate in the dam face, 2x2, solid')
    sh.newline()
    add_layout_stamp(sh, 'ferry_wheelhouse', R.ferry_wheelhouse(), ['OOOO', 'BBBB', 'BDBB'],
                     note='pilot-house front: bridge windows, door at (1,2) (`door`)')
    for rawn, stn, note in (('rain_market_stall_fish', 'market_stall_fish', 'fish stall on ice, green awning'),
                            ('rain_market_stall_flowers', 'market_stall_flowers', 'flower stall, red awning'),
                            ('rain_cooling_tower', 'cooling_tower', None)):
        if not raw_exists(rawn):
            continue
        if stn == 'cooling_tower':
            s = place(genart.sprite(rawn, width=3 * T - 2, colors=32, sat=1.1), 3, 3)
            add_layout_stamp(sh, stn, s, ['OOO', 'BBB', 'BBB'],
                             note='data-centre cooling tower unit with fans and steam, 3x3, solid base')
        else:
            s = place(genart.sprite(rawn, width=3 * T - 2, colors=32, sat=1.15), 3, 2)
            add_layout_stamp(sh, stn, s, ['OOO', 'BBB'], note=note + ', 3x2')
    sh.newline()
    # ================= 5. vehicles
    if raw_exists('rain_ferry_boat'):
        s = genart.sprite('rain_ferry_boat', width=12 * T - 2, colors=40, sat=1.15)
        th = max(3, (s.h + 1 + T - 1) // T)
        cv = place(s, 12, th)
        add_layout_stamp(sh, 'ferry_boat', cv, ['O' * 12] * (th - 2) + ['B' * 12] * 2,
                         note='docked car ferry, side view facing left (12x%d): the hull rows are solid, '
                              'the upper decks `over`. Moor it with its bottom row on harbour water '
                              'along a pier_deck.' % th)
    sh.newline()
    # ================= 6. buildings
    for rawn, stn, wt, foot, doors, note in BUILDINGS:
        if not raw_exists(rawn):
            continue
        if stn == 'gym_attention':      # enclosed magenta between the beams and the roof
            sp = genart.sprite(rawn, width=wt * T, colors=48, sat=1.3, key_holes=True)
            cv = Canvas(wt * T, ((sp.h + 1 + T - 1) // T) * T)
            cv.blit(sp, (cv.w - sp.w) // 2, cv.h - sp.h)
        else:
            cv = gen_building(rawn, wt)
        if stn == 'waterfront_market':
            R.market_word(cv, 'MARKET')
        th = cv.h // T
        add_layout_stamp(sh, stn, cv, building_layout(wt, th, foot, doors=doors), note=note)
        sh.newline()
    for rawn, stn, wt, foot, doors, hpx, note in TALL:
        if not raw_exists(rawn):
            continue
        kh = stn == 'sky_needle'
        s = genart.sprite(rawn, height=hpx, colors=40, sat=1.25, key_holes=kh)
        if s.w > wt * T:
            s = genart.sprite(rawn, width=wt * T, colors=40, sat=1.25, key_holes=kh)
        th = (s.h + 1 + T - 1) // T
        cv = Canvas(wt * T, th * T)
        cv.blit(s, (cv.w - s.w) // 2, th * T - s.h)
        add_layout_stamp(sh, stn, cv, building_layout(wt, th, foot, doors=doors), note=note)
        sh.newline()
    return sh


# ------------------------------------------------------------------ docs + preview
def write_doc(sh):
    lines = ['<!-- EXTERIOR:BEGIN (generated by tools/art/tiles_exterior/build_rain.py) -->',
             '## Built: tileset `exterior_rain` (generated list, authoritative)', '',
             'Image `public/assets/game/tilesets/exterior_rain.png` (16 columns, %d px tall; limit %d), '
             'Tiled tileset `exterior_rain.tsj`, catalog `exterior_rain.catalog.json`. Ids and names are '
             'append-only. Rebuild: `python3 tools/art/tiles_exterior/build_rain.py`.' % (sh.rows * T, MAX_PX), '',
             'Weather: put `weather: rain` on the map or zone. Layers as in ART_CATALOG_EXTERIOR: ground '
             'tiles and blob pieces on `ground`; props and stamps\' base on `detail`, over rows on `over`.', '',
             '### Single tiles', '', '| name | id | layer | properties | notes |', '| --- | --- | --- | --- | --- |']
    ground_pre = ('wet_pave', 'puddle', 'cobble', 'moss_', 'fern', 'concrete', 'hazard', 'drain', 'manhole',
                  'ferry_deck', 'ferry_hatch', 'dam_', 'spillway')
    for n, i in sh.tiles.items():
        layer = 'ground' if n.startswith(ground_pre) else 'detail'
        an = ' (animated)' if i in sh.anims else ''
        lines.append('| `%s` | %d%s | %s | %s | %s |' % (n, i, an, layer, tile_props(sh, i), sh.notes.get(n, '')))
    lines += ['', '### Stamps', '',
              'Layout: `over rows` go to the `over` layer (walk behind); base cells are solid unless noted; '
              '`door` cells carry `door: true` (put the warp there).', '',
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
              'map edge count as material). `harbour`, `wet_road` sit on wet pavement; `lake_shore`, '
              '`gravel_road` on moss; `pier_deck` stands in harbour water (its margin is water, so paint a '
              'pier with its cells and surround it with `harbour` c tiles).', '',
              '<!-- EXTERIOR:END -->']
    block = '\n'.join(lines)
    txt = open(DOC).read() if os.path.exists(DOC) else '# Rain art catalog (ART-S5)\n'
    a = txt.find('<!-- EXTERIOR:BEGIN')
    b = txt.find('<!-- EXTERIOR:END -->')
    if a >= 0 and b >= 0:
        txt = txt[:a] + block + txt[b + len('<!-- EXTERIOR:END -->'):]
    else:
        txt = txt.rstrip('\n') + '\n\n' + block + '\n'
    with open(DOC, 'w') as f:
        f.write(txt)


def preview(img):
    os.makedirs(PREV, exist_ok=True)
    im = img.to_image()
    bg = Canvas(im.width, im.height, (90, 110, 140, 255)).to_image()
    bg.alpha_composite(im)
    bg.resize((im.width * 2, im.height * 2), 0).save(os.path.join(PREV, 'rain_sheet_2x.png'))


def main():
    sh = build()
    img = sh.image()
    bad = set(c for r in img.px for c in r) - lib.palette_set()
    if bad:
        print('WARNING: %d off-palette colours, e.g. %s' % (len(bad), sorted(bad)[:5]))
    px = sh.rows * T
    assert px <= MAX_PX, 'exterior_rain is %d px tall (limit %d)' % (px, MAX_PX)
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
