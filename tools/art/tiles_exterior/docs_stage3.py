"""Stage 3 text for docs/ART_CATALOG_EXTERIOR.md (used by docs.py)."""

TILE_NOTES = {
    'arcade_v': 'quad arcade wing running north-south, seen from above (red roof between sandstone parapets). Solid, detail layer. Stack it north of an `arcade_corner_*` column',
    'arcade_v_end': 'south end cap of an `arcade_v` wing that stops in the open (hip + sandstone gable). Solid',
    'bike_colourful': 'parked bicycle (teal frame, yellow basket), solid, detail layer',
    'marsh_grass': 'pickleweed / cordgrass encounter patch for the shoreline. `grass: true`, 2-frame sway; same rules as tall_grass',
    'marsh_grass_top': 'top row of a marsh_grass patch',
    'shoreline_reeds': 'tall marsh reeds overlay (solid): detail layer on a marsh / bay shore cell',
    'shoreline_reeds_b': 'second reed clump layout',
    'rough_water': 'choppy whitecapped water (3 frames). `water: true, solid: true, rough_water: true`: Normalize calms it (the engine treats it as floor kind=rough_water). Same base blue as the bay centre, so a patch sits inside `bay` without an edge',
    'rough_water_b': 'second chop layout; mix with rough_water by position hash',
    'horizon_sky': 'distant-horizon scenery (solid): sky. North edge of a bay map, row 0',
    'horizon_hills_a': 'far hills on the horizon line (row 1). `hills_a`, `hills_b` and `flat` all start/end at the same height: mix them freely along the row',
    'horizon_hills_b': 'smaller double hump',
    'horizon_flat': 'horizon line with no hills',
    'horizon_haze': 'hazy far water (row 2). Paint the `bay` area INCLUDING this row (so the next row has no shore), then overwrite the row with horizon_haze',
    'buoy': 'channel buoy overlay for a water cell (solid), bobs and blinks (2x600 ms)',
    'bridge_pylon': 'concrete causeway pier standing in the water: detail layer on the water cell directly south of the deck',
    'pier_post': 'timber piling in the water beside a pier (solid overlay)',
    'runway_light_a': 'tarmac edge light (ground tile), 3-frame chase. Lay a, b, c, a, b, c... along a runway edge and the lit lamp runs along the row',
    'runway_light_b': 'phase 2 of the chase',
    'runway_light_c': 'phase 3 of the chase',
    'chainlink_gate_closed': 'sliding gate in a `fence_chainlink` run (solid, red warning plate). Swap with chainlink_gate_open by script',
    'chainlink_gate_open': 'the same gate slid open: posts only, painted track (walkable)',
}

STAMP_NOTES = {
    'arcade_l': 'quad arcade column, west end: row 0 red tile roof `over`, row 1 eave + arch head `over`, row 2 sandstone piers with a dark arch (solid). Lay l, m.., r west to east',
    'arcade_m': 'arcade bay with a closed (dark) arch',
    'arcade_open': 'arcade bay whose arch is a walk-through (row 2 walkable, the quad paving shows through)',
    'arcade_r': 'arcade column, east end',
    'arcade_corner_l': 'west end where a north-south wing joins: the wing ridge comes down into the roof row. Put `arcade_v` in the cells above it',
    'arcade_corner_r': 'east-end corner, same as corner_l',
    'kiosk_poster': 'round advertising column covered in posters, green cap. Top row `over`',
    'university_gate': 'sandstone triumphal arch with a red tile cap. Rows 0-2 `over`, bottom row: piers solid, the middle cell (x=2) walkable',
    'library_main': 'University library landmark (Palo Alto): sandstone, red tile roofs, clock tower, arcade, steps; door (4,7)',
    'gym_embedding': 'Embedding Gym (Gym 3): planetarium dome, facade of navy glass with three dot clusters joined by faint lines',
    'bookshop': 'two-storey bookshop, burgundy shopfront with a book-cart',
    'bungalow': 'craftsman bungalow, sage siding, brown shingle roof',
    'bungalow_blue': 'second colourway: pale blue siding, slate roof',
    'dorm': 'three-storey student dorm, cream stucco, red tile roof, pennant in a window; double door',
    'palm_tree': 'tall fan palm (2x4). Rows 0-2 `over`, bottom row (trunk foot) solid',
    'eucalyptus': 'tall eucalyptus with peeling pale bark (2x4). Rows 0-2 `over`, bottom row solid',
    'food_truck': 'mint taco truck with an awning. Roof row `over`',
    'fountain_quad': 'the plaza fountain recut in sandstone with a terracotta rim band, animated (3x220 ms). Spout row `over`',
    'gym_norm': 'Norm Gym (Gym 4): five-storey glass tower with a waterfall running down the facade into a basin (3 frames, 160 ms), double door at the foot',
    'office_low': 'long two-storey office, terracotta panels and teal glass; double door',
    'office_low_b': 'second colourway: slate-blue panels',
    'shuttle_bus': 'white company shuttle bus with an aqua stripe (stamp only). Roof row `over`',
    'sculpture_a': 'office-park sculpture: orange twisted ribbon loop. Top `over`',
    'sculpture_b': 'office-park sculpture: three balanced pebbles',
    'sculpture_c': 'office-park sculpture: blue zig-zag spike',
    'dry_fountain': 'dry stone fountain, cracked empty basin, fallen leaves (solid)',
    'windsock': 'airfield windsock, 3-frame flutter. Sock `over`, pole foot solid',
    'luggage_cart': 'baggage tug pulling a cart of suitcases (solid)',
    'terminal_facade': 'SFO terminal: wave roof, glass front, entrance canopy; double door (6,4),(7,4)',
    'control_tower': 'airport control tower. Rows 0-4 `over`, rows 5-6 solid',
    'jet_bridge': 'passenger boarding bridge on wheeled legs (rotunda west, bellows east). Upper rows `over`, bottom row solid',
    'fuel_truck': 'airport fuel tanker. Top row `over`',
    'airliner': 'parked twin-jet airliner, nose WEST. Rows 0-2 `over` (tail, wing), rows 3-4 solid. Same art as the cutscene sprite `sprites/fx/plane.png`',
    'cargo_plane': 'Benchmark Corp twin-prop cargo plane, white and gold with the original bar-chart ring on the tail. Top row `over`',
}


def section(w):
    w('## Stage 3: Palo Alto, Mountain View, bay crossing, SFO (appended block)')
    w('')
    w('Appended after Stage 2 (`build_stage3.py`, code-drawn art in `stage3.py`; generated sources '
      '`ext_university_gate`, `ext_library_main`, `ext_gym_embedding`, `ext_bookshop`, `ext_bungalow`, '
      '`ext_dorm`, `ext_palm_tree` (trunk only, crown in code), `ext_eucalyptus`, `ext_food_truck`, '
      '`ext_gym_norm`, `ext_office_low`, `ext_shuttle_bus`, `ext_sculptures`, `ext_terminal_facade`, '
      '`ext_control_tower`, `ext_airliner`, `ext_cargo_plane`, `ext_fuel_truck`, `ext_jet_bridge`, '
      '`ext_ferry`; prompts in `gen_sources_stage3.py`). Demo scenes: `preview_stage3.py` -> '
      '`preview/s3_*.png` and `s3_anim_3x.gif`. Cutscene sprites written by the build: '
      '`sprites/fx/plane.png` (the airliner, nose west) and `sprites/fx/ferry.png` (facing west).')
    w('')
    w('Stage 3 stamps are packed cell by cell in the sheet (no reserved empty slots), so they do not '
      'appear assembled in `tileset_4x.png`; always place them through the catalog.')
    w('')
    w('### plaza, bike_lane, tarmac, bay, marsh, salt_pond_pink, salt_pond_orange - 47-piece blob sets')
    w('')
    w('Same layout, keys and rules as `path` / `pavement` (`blob[key]`, 13 named pieces, own grass '
      'margin). `plaza` is sandstone paving for the university quad (`c_variants` = [plain, worn]). '
      '`bike_lane` is slate asphalt with a white painted edge line; centre-only extras: `glyph_h`, '
      '`glyph_v` (white bicycle), `arrow_n/e/s/w`; use a lane 3 rows wide so the glyph row has no '
      'edge. `tarmac` is apron asphalt; centre-only paint: `line_h`, `line_v`, `line_x` (white, '
      'dashed h/v), `taxi_h`, `taxi_v`, `taxi_es`, `taxi_sw`, `taxi_ne`, `taxi_nw` (yellow taxi line '
      'and quarter curves, same connection names as rail), `stop_bar`, `hatch` and stand numbers '
      '`num_1` .. `num_9`. `bay` is open bay water with riprap stones where it meets grass (4 frames, '
      '`water`, `solid`; `c_variants` x3 like `water`). `marsh` is brackish shallow water with a muddy '
      'bank (2 frames, `water`, `solid`). `salt_pond_pink` / `salt_pond_orange` are evaporation ponds '
      'with a white salt crust and an earth levee (static, `water`, `solid`).')
    w('')
    w('### boardwalk, pier, flooded_street - by connection')
    w('')
    w('`boardwalk` (warm planks) and `pier` (weathered grey planks with piling heads) are opaque, '
      'walkable ground pieces: paint them OVER the water/marsh cells they cross (they replace the '
      'water there, so the cell is walkable) and look up `byConnection[conn]` exactly like fences '
      '(`n e s w`, aliases `h`, `v`, `corner_*`, `t_*`, ...). Open sides get an edge beam and posts. '
      'Dress with `pier_post`, `shoreline_reeds`. `flooded_street` is a transparent shallow-water '
      'overlay for paving (3 frames, `puddle: true` so the engine splashes): put it on `detail2` '
      '(or `detail`) over pavement / sidewalk cells, connection = flooded neighbours; open sides get a '
      'ragged wet rim.')
    w('')
    w('### bridge_deck (causeway)')
    w('')
    w('Opaque, walkable concrete deck pieces on the ground layer, painted over the water cells: '
      '`nw n ne / w c e / sw s se` for a deck 2+ rows tall, `row_w row row_e` for a 1-row deck, '
      '`col_n col col_s` for a 1-column deck. Railings go on `over`: `rail_n` on every cell of the '
      'north edge row, `rail_s` on the south edge row (faces the viewer), `rail_w` / `rail_e` down '
      'the sides. `abut_w` / `abut_e` are the shore cells where the deck lands (deck to the east / '
      'west). Put `bridge_pylon` (detail) on the water cells just south of the deck every 4-6 '
      'columns. See `deck()` in `preview_stage3.py`.')
    w('')
    w('### quad arcade')
    w('')
    w('1x3 column stamps laid west to east along the south side of a quad: `arcade_l` (or '
      '`arcade_corner_l`), then `arcade_m` / `arcade_open` as wide as needed, then `arcade_r` (or '
      '`arcade_corner_r`). Rows 0-1 are roof and arch head on `over`; row 2 is the pier row (solid, '
      'walkable on `arcade_open`). North-south wings: `arcade_v` (solid) in the cells directly above '
      'a corner column\'s roof, `arcade_v_end` where a wing stops in the open. The plaza should run '
      'under row 2 (the opens show it through).')
    w('')
    w('### Bay map edge')
    w('')
    w('Row 0 `horizon_sky`, row 1 a mix of `horizon_flat` / `horizon_hills_a` / `horizon_hills_b`, '
      'row 2 `horizon_haze` (after painting `bay` over rows 2+), then open bay. All horizon tiles are '
      'solid scenery.')
    w('')


LIMITS = [
    '- Stage 3 stamps have the size their art needed: `library_main` 9x8, `gym_embedding` 7x6, '
    '`gym_norm` 6x9 (asked 7x9: the tower is slim), `terminal_facade` 14x5 (asked 12x6: the '
    'generated facade is wide and low; pair it with `control_tower` 3x7), `bookshop` 5x7, '
    '`bungalow*` 5x4, `dorm` 6x8, `office_low*` 8x5, `university_gate` 5x4.',
    '- The exterior sheet is now about 3.7k px tall; GPUs with a 4096 px texture limit are close. '
    'Stage 4+ should start a second exterior tileset (e.g. `exterior2.png`) instead of appending '
    'many more rows here.',
    '- `rough_water`, `bay`, `marsh` and the salt ponds have their own edges: separate them from '
    'other materials by a grass cell, except rough_water, which sits inside a bay without an edge.',
]
