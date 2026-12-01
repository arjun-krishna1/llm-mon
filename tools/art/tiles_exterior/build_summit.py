#!/usr/bin/env python3
"""Build the SUMMIT exterior tileset, exterior_summit (ART-S6: Stage 6, the Summit base town,
Victory Road's mountain, the observatory peak, the League hall).

    python3 tools/art/tiles_exterior/build_summit.py [--no-preview]

Writes public/assets/game/tilesets/exterior_summit.{png,tsj,catalog.json} and the exterior
part of docs/ART_CATALOG_SUMMIT.md (between the EXTERIOR markers), plus a review preview in
tools/art/tiles_exterior/preview/summit_sheet_2x.png.

Its own sheet (the first exterior sheet must not grow), kept under 2048 px tall. A summit
map embeds it with the first sheet:
    MapDef(id, w, h, tilesets=['exterior', 'exterior_summit'])
Names are unique across every exterior sheet (tools/maps/validate.py checks it). Ids and
names are APPEND-ONLY: add new art at the end of build().

Generated sources: tools/art/gen/raw/summit_*.png (prompts in gen_sources_summit.py; this
script never calls the generator). Ground, edges, cliffs, the cloud sea, fences, bunting,
bridges and small props are drawn in code (summit.py).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import lib  # noqa: E402
import genart  # noqa: E402
import ground  # noqa: E402
import summit as S  # noqa: E402
from lib import Canvas, T  # noqa: E402
from sheet import Sheet, write_json  # noqa: E402
from build_stage3 import add_layout_stamp, place, gen_building, building_layout, hue_ramp  # noqa: E402
from build_snow import build_conn, raw_exists, tile_props, stamp_rows  # noqa: E402
from build_rain import conifer_forest, tree_2x3, forest_spur  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
DOC = os.path.join(ROOT, 'docs', 'ART_CATALOG_SUMMIT.md')
PREV = os.path.join(HERE, 'preview')
NAME = 'exterior_summit'
MAX_PX = 2048

SOLID = {'solid': True}
WATERP = {'water': True, 'solid': True}


def build_blob(sh, kind, name, frames=1, props=None, ms=280, quads=False):
    """47-piece blob autotile (layout as build_rain.build_blob) drawn by summit.render_area."""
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
    if quads:   # centre variants q1..q3: the other quadrants of a 32-px pattern
        cv = [at['c']]
        for q in (1, 2, 3):
            fr = [sh.add(S.render_area(kind, named['c'], f, q), props) for f in range(frames)]
            if frames > 1:
                sh.animate(fr[0], fr, ms)
            cv.append(fr[0])
        sh.newline()
        at['c_variants'] = cv
    at['blob'] = {k: v[0] for k, v in ids.items()}
    sh.autotiles[name] = at
    return at


def _magenta(c):
    """Pink-magenta roof tones the reduction pulled out of a violet roof."""
    r, g, b = c[:3]
    return r > g + 40 and b > g + 30 and r > 110


def violet_fix(cv):
    """The generated violet roofs (Token Mart, the League's violet wing) come out pink after
    the saturation boost: put them back on the palette's ROOF_VIOLET ramp."""
    import palette as P
    hue_ramp(cv, _magenta, P.ROOF_VIOLET)


# (raw, stamp, width tiles, footprint rows, door columns, note)
BUILDINGS = [
    ('summit_lodge', 'summit_lodge', 7, 3, (3,),
     'The Summit climbers\' lodge / inn: granite ground floor, timber upper floor and balcony, red '
     'metal roof with snow, two chimneys; double door centre bottom.'),
    ('summit_center', 'summit_center', 6, 3, (2, 3),
     'Model Center, mountain branch (teal roof, chip-and-plus sign, granite base); glass double door.'),
    ('summit_mart', 'summit_mart', 5, 3, (2,),
     'Token Mart, mountain branch (violet roof, gold T coin sign, rope and lanterns in the window).'),
    ('summit_chalet_a', 'chalet_a', 5, 3, (2,),
     'Alpine chalet: green roof, cream plaster and dark timber, flower balcony, firewood.'),
    ('summit_chalet_b', 'chalet_b', 5, 3, (2,),
     'Alpine log cabin: slate roof with snow, blue shutters, snowshoes on the wall.'),
    ('summit_cablecar', 'cablecar_station', 7, 3, (3,),
     'Cable-car valley station: concrete and steel, bullwheel and cables leaving the roof, a red '
     'cabin in the bay, ticket window; glass door centre bottom.'),
    ('summit_observatory', 'observatory', 6, 3, (2, 3),
     'Mountaintop observatory: white drum with a silver dome, the slit open on a telescope.'),
]


def build():
    sh = Sheet()
    # ================= 1. ground
    for v in 'abcd':
        sh.add(S.alpine_rock(v), name='alpine_rock_' + v)
    sh.notes['alpine_rock_a'] = 'bare granite (default ground above the tree line). Mix a/b/c/d ~40/20/20/20%'
    sh.add(S.scree('a'), name='scree_a')
    sh.add(S.scree('b'), name='scree_b')
    sh.notes['scree_a'] = 'loose scree (walkable); b is offset so a/b alternate without a grid'
    for v in 'abcd':
        sh.add(S.alpine_grass(v), name='alpine_grass_' + v)
    sh.notes['alpine_grass_a'] = 'short alpine meadow (below the tree line). Mix like alpine_rock'
    for top in (False, True):
        a = sh.add(S.heather(0, top), {'grass': True}, name='heather_top' if top else 'heather')
        b = sh.add(S.heather(1, top), {'grass': True})
        sh.animate(a, [a, b], 700)
    sh.notes['heather'] = 'encounter heather (`grass: true`, 2-frame sway); `heather_top` on the patch\'s top row'
    sh.newline()
    sh.add(S.snow_crust('a'), name='snow_crust_a')
    sh.add(S.snow_crust('b'), name='snow_crust_b')
    sh.notes['snow_crust_a'] = 'full snow cells (for big snowfields use the `snow_patch` blob\'s c piece)'
    sh.add(S.rock_steps(), name='rock_steps')
    sh.notes['rock_steps'] = 'steps cut in granite (walkable): put them through a rock_ledge_s line'
    sh.add(S.edelweiss(), name='edelweiss')
    sh.add(S.ice_patch(), name='ice_patch')
    sh.notes['ice_patch'] = 'decorative ice on rock (walkable, no slide)'
    for nm, (t, d) in S.rock_ledges().items():
        sh.add(t, {'ledge': d}, name=nm)
    sh.notes['rock_ledge_s'] = ('`ledge: down` (Backprop jumps). Same shapes and rules as the exterior '
                                'ledge_* set, in granite')
    sh.newline()
    # ================= 2. blob areas
    build_blob(sh, 'path', 'summit_path')
    sh.notes['summit_path'] = 'packed gravel switchback path on granite (walkable)'
    build_blob(sh, 'snow', 'snow_patch')
    sh.notes['snow_patch'] = 'snow lying on granite (walkable); paint snowfields above the tree line with it'
    build_blob(sh, 'cliff', 'cliff', props=SOLID)
    sh.notes['cliff'] = ('raised granite mass (solid): lit rim on top, striated face on its south side, '
                         'shadow at its foot. Paint the whole block; reach the top by a separate level or ledges')
    build_blob(sh, 'chasm', 'chasm', props=SOLID)
    sh.notes['chasm'] = 'deep gap (solid); its north wall drops away. Cross it with the rope_bridge_* tiles'
    build_blob(sh, 'tarn', 'tarn', frames=4, props=WATERP)
    sh.notes['tarn'] = 'small mountain lake (`water`, `solid`, 4 frames) with a pebble shore; surround = alpine meadow'
    build_blob(sh, 'cloud', 'cloud_sea', frames=4, props=SOLID, ms=600, quads=True)
    sh.notes['cloud_sea'] = ('the sky and the cloud sea beyond the summit edge (solid, clouds drift, 4 '
                             'frames); its north edge shows the rock dropping away. Fill the map border with it. Centre '
                             'cells: `c_variants[(x % 2) + 2 * (y % 2)]` so the big clouds join up')
    # ================= 3. connection sets + bridge
    build_conn(sh, 'rope_fence', lambda c: S.fence(c, 'rope'), props=SOLID)
    sh.notes['rope_fence'] = 'timber posts and a sagging rope along a trail edge, solid, by connection'
    build_conn(sh, 'stone_wall', lambda c: S.fence(c, 'wall'), props=SOLID)
    sh.notes['stone_wall'] = 'dry-stone wall of granite blocks, solid, by connection'
    build_conn(sh, 'bunting', lambda c: S.fence(c, 'bunting'))
    sh.notes['bunting'] = ('strings of plain coloured pennants (walkable): put on the `over` layer between '
                           '`bunting_post` tiles / `bunting_pole` stamps')
    for k in ('h', 'h_end_w', 'h_end_e', 'v', 'v_end_n', 'v_end_s'):
        sh.add(S.rope_bridge(k), name='rope_bridge_' + k)
    sh.notes['rope_bridge_h'] = ('walkable plank deck with rope rails over a chasm: paint the crossing cells '
                                 '(ground layer) over the chasm, ends on the cells touching the rock')
    sh.newline()
    # ================= 4. props
    for nm, fn in (('cairn', S.cairn), ('cairn_small', lambda: S.cairn(True)), ('boulder_alpine', S.boulder_alpine),
                   ('trail_marker', S.trail_marker), ('snow_pole', S.snow_pole), ('ski_rack', S.ski_rack),
                   ('supply_crate', S.supply_crate), ('bunting_post', S.bunting_post),
                   ('cable_anchor', S.cable_anchor)):
        sh.add(fn(), SOLID, name=nm)
    sh.notes['bunting_post'] = 'the post a `bunting` string ties to'
    sh.newline()
    # ================= 5. nature
    if raw_exists('summit_fir'):
        fp = conifer_forest('summit_fir')
        c0, r0 = sh.block(4, 4)
        forest = {}
        for j, rk in enumerate(('top', 'mid', 'join', 'bottom')):
            for i, ck in enumerate(('l_out', 'l_in', 'r_in', 'r_out')):
                forest[rk + '_' + ck] = sh.place(c0 + i, r0 + j, fp[rk + '_' + ck], SOLID)
        sh.autotiles['forest_alpine'] = forest
        sh.notes['forest_alpine'] = 'snow-capped subalpine firs at the tree line: same keys and lattice as `forest`'
        add_layout_stamp(sh, 'fir_alpine', tree_2x3('summit_fir'), ['OO', 'BB', 'BB'],
                         note='subalpine fir with snow caps (2x3, like `tree`)')
        for side in ('w', 'e'):
            add_layout_stamp(sh, 'forest_alpine_spur_' + side, forest_spur('summit_fir', side), ['OO', 'BB', 'BB'],
                             note='forest-edge breaker for forest_alpine (rules as forest_spur_%s)' % side)
    if raw_exists('summit_pine'):
        add_layout_stamp(sh, 'pine_wind', tree_2x3('summit_pine'), ['OO', 'BB', 'BB'],
                         note='wind-bent pine near the tree line, swept to the left (2x3)')
    sh.newline()
    add_layout_stamp(sh, 'boulder_big', S.boulder_big(), ['BB', 'BB'], note='2x2 granite boulder, solid')
    add_layout_stamp(sh, 'cairn_big', S.cairn_big(), ['O', 'B'], note='tall cairn with a small red pennant')
    add_layout_stamp(sh, 'bunting_pole', S.bunting_pole(), ['O', 'B'],
                     note='pole with two pennant strings running down to the ground')
    add_layout_stamp(sh, 'trail_sign', S.trail_sign(), ['O', 'B'], note='wooden trail sign, mountain glyph, no letters')
    add_layout_stamp(sh, 'lamp_summit', [S.lamp_summit(0), S.lamp_summit(1)], ['O', 'B'], ms=[900, 900],
                     note='iron lamp with a lit lantern (slow glow)')
    add_layout_stamp(sh, 'bench_alpine', S.bench_alpine(), ['BB'], note='timber bench on stone feet, 2x1, solid')
    add_layout_stamp(sh, 'viewer_scope', S.viewer_scope(), ['O', 'B'], note='coin-operated mountain viewer')
    add_layout_stamp(sh, 'radio_mast', S.radio_mast(), ['O', 'O', 'B'], ms=[900, 300],
                     note='slim lattice radio mast, red tip light blinks (1x3)')
    sh.newline()
    add_layout_stamp(sh, 'dish_small', S.dish_small(), ['OO', 'BB'], note='small satellite dish on a tripod, 2x2')
    add_layout_stamp(sh, 'cablecar_pylon', S.cablecar_pylon(), ['OO', 'OO', 'BB'],
                     note='steel cable-car pylon with sheave wheels (2x3)')
    add_layout_stamp(sh, 'cablecar_cabin', S.cablecar_cabin(), ['OO', 'OO'],
                     note='red cable-car cabin hanging from the cable (2x2, all `over`; a moving one is fx/cablecar)')
    add_layout_stamp(sh, 'cave_mouth', S.cave_mouth(), ['BBB', 'BDB'],
                     note='dark cave opening in a granite face; door (warp) at (1,1). Set it into a `cliff` south face')
    add_layout_stamp(sh, 'cave_mouth_timber', S.cave_mouth(True), ['BBB', 'BDB'],
                     note='timbered mine portal; door (warp) at (1,1)')
    sh.newline()
    add_layout_stamp(sh, 'stone_arch', S.stone_arch(), ['OOOO', 'BbbB', 'BbbB'],
                     note='walk-through granite arch with plain blue banners: top row `over`, pillars solid, '
                          'the middle two cells walkable (put the lintel row on `over`)')
    if raw_exists('summit_dish'):
        s = place(genart.sprite('summit_dish', width=3 * T - 2, colors=32, sat=1.1, key_holes=True), 3, 3)
        add_layout_stamp(sh, 'radio_dish', s, ['OOO', 'OBO', 'BBB'],
                         note='big white radio telescope dish on a steel mount (3x3)')
    sh.newline()
    # ================= 6. buildings
    for rawn, stn, wt, foot, doors, note in BUILDINGS:
        if not raw_exists(rawn):
            continue
        cv = gen_building(rawn, wt)
        if stn == 'summit_mart':
            violet_fix(cv)
        th = cv.h // T
        add_layout_stamp(sh, stn, cv, building_layout(wt, th, foot, doors=doors), note=note)
        sh.newline()
    if raw_exists('summit_league'):
        wt = 15
        cv = gen_building('summit_league', wt, colors=56)
        violet_fix(cv)
        th = cv.h // T
        add_layout_stamp(sh, 'league_hall', cv, building_layout(wt, th, 3, doors=(7,)),
                         note='The Frontier League hall: white marble, five wings (orange, teal, gold, violet, '
                              'blue roofs), gold dome, golden doors at (7, bottom row). 15 tiles wide.')
        sh.newline()
    return sh


# ------------------------------------------------------------------ docs + preview
def write_doc(sh):
    lines = ['<!-- EXTERIOR:BEGIN (generated by tools/art/tiles_exterior/build_summit.py) -->',
             '## Built: tileset `exterior_summit` (generated list, authoritative)', '',
             'Image `public/assets/game/tilesets/exterior_summit.png` (16 columns, %d px tall; limit %d), '
             'Tiled tileset `exterior_summit.tsj`, catalog `exterior_summit.catalog.json`. Ids and names are '
             'append-only. Rebuild: `python3 tools/art/tiles_exterior/build_summit.py`.' % (sh.rows * T, MAX_PX), '',
             'Layers as in ART_CATALOG_EXTERIOR: ground tiles and blob pieces on `ground`; props and stamps\' '
             'base on `detail`, over rows on `over`; `bunting` on `over`.', '',
             '### Single tiles', '', '| name | id | layer | properties | notes |', '| --- | --- | --- | --- | --- |']
    ground_pre = ('alpine_', 'scree', 'heather', 'snow_crust', 'rock_steps', 'edelweiss', 'ice_patch',
                  'rock_ledge', 'rope_bridge')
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
        kind = '47-piece blob (`blob[key]`, 13 named pieces)' if 'blob' in at else \
            'connection (`byConnection[nesw]` + aliases)' if 'byConnection' in at else 'forest lattice (`<row>_<col>`)'
        any_id = at.get('c', at.get('h', next(iter(v for v in at.values() if isinstance(v, int)))))
        lines.append('| `%s` | %s | %s | %s |' % (n, kind, tile_props(sh, any_id), sh.notes.get(n, '')))
    lines += ['', 'Blob rules are those of `path` in ART_CATALOG_EXTERIOR (key = 8 neighbour flags '
              '`n ne e se s sw w nw`, diagonals only when both orthogonals are material, cells beyond the '
              'map edge count as material). `summit_path`, `snow_patch`, `cliff`, `chasm` and `cloud_sea` '
              'sit on granite (`alpine_rock_*`); `tarn` on the meadow (`alpine_grass_*`).', '',
              '<!-- EXTERIOR:END -->']
    block = '\n'.join(lines)
    txt = open(DOC).read() if os.path.exists(DOC) else '# Summit art catalog (ART-S6)\n'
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
    bg.resize((im.width * 2, im.height * 2), 0).save(os.path.join(PREV, 'summit_sheet_2x.png'))


def main():
    sh = build()
    img = sh.image()
    bad = set(c for r in img.px for c in r) - lib.palette_set()
    if bad:
        print('WARNING: %d off-palette colours, e.g. %s' % (len(bad), sorted(bad)[:5]))
    px = sh.rows * T
    assert px <= MAX_PX, 'exterior_summit is %d px tall (limit %d)' % (px, MAX_PX)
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
