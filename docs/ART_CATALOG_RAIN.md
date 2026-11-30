# Rain art catalog (ART-S5: Act 3, Seattle / ferry / Redmond / Cascades)

**Status: built** (ART-S5). Every name below exists now. No existing tile id, catalog name,
pinned portrait or published sprite changed: the first exterior sheet is untouched, the
interior sheet only grew at the end (old pixels and names byte-identical), every old
battle background and character sheet is byte-identical. `tools/maps/validate.py` runs
`check_exterior_rain()` (gids, embedded image, render, no name in two exterior catalogs,
sheet <= 2048 px).

| what | where | rebuild |
| --- | --- | --- |
| exterior tileset `exterior_rain` (NEW, its own sheet, 1776 px) | `public/assets/game/tilesets/exterior_rain.{png,tsj,catalog.json}` | `python3 tools/art/tiles_exterior/build_rain.py` |
| interior additions (appended to `interior`, 1856 -> 2096 px) | `public/assets/game/tilesets/interior.*` | `python3 tools/art/tiles_interior/build.py` |
| battle backgrounds + pads | `sprites/battle/bg_<id>.png`, `platform_{enemy,player}_<id>.png` | `python3 tools/art/sprites/battle_bgs.py --only <id,...>` |
| overworld people | `sprites/chars/<id>.png` (registered in `src/game/assets.ts` CHAR_IDS) | `python3 -c "import chars; chars.build()"` in tools/art/sprites |
| portraits (pinned) | `sprites/battle/<id>_front.png`, `tools/art/sprites/pinned/` | `python3 tools/art/sprites/portraits.py` |

Review images: `docs/art/rain_sample_{seattle,cascade,ferry}_2x.png` (maps built from these
names), `docs/art/rain_room_{datacentre,token,attention}_3x.png` (interior demo rooms),
`docs/art/rain_battle_bgs_2x.png` (six backgrounds with pads), `docs/art/rain_people_4x.png`
(overworld sheets). Source prompts: `tools/art/tiles_exterior/gen_sources_rain.py`,
`battle_bgs.py` (`BGS`, ART-S5 block), `portraits.py` (ART-S5 block).

## How maps use it

```python
m = MapDef('seattle', 48, 40, tilesets=['exterior', 'exterior_rain'],   # + 'exterior2' / 'exterior_snow' if needed
           props={'weather': 'rain'})
m.tile('ground', x, y, 'wet_pave_a')             # names are unique across all exterior sheets
m.stamp('waterfront_market', x, y)               # or tileset='exterior_rain' to be explicit
at = m.ts('exterior_rain')[0].cat['autotiles']['harbour']   # blob / byConnection as usual
```

Order: `exterior` first, then (optional) `exterior2`, `exterior_snow`, then `exterior_rain`.
Runtime: `s.setTile('ground', x, y, 'exterior_rain:puddle')`, `s.swapStamp('switchgear_off', x, y)`.
Placement helpers that follow these rules: `tools/art/tiles_exterior/preview_snow.py`
(`blob`, `conn`, `forest`), used by `preview_rain.py`.

## 1. Exterior (`exterior_rain`): overview

The generated list at the end of this file is authoritative (ids, props, layouts). In short:

- Ground: `wet_pave_a..d` (city default), `puddle`, `puddle_small` (animated, walkable),
  `cobble_wet_a/b`, `moss_a..d` (forest default), `fern` / `fern_top` (encounter, `grass`),
  `concrete_a/b`, `hazard_stripe_h/v`, `drain_grate`, `manhole_wet` (the first sheet already
  owns `manhole`), ferry deck `ferry_deck_a/b`, `ferry_deck_line_h/v`, `ferry_hatch`.
- Dam: `dam_face_top`, `dam_face_a/b` (solid), `spillway`, `spillway_foot` (animated, `water`
  + `solid`), stamp `sluice_gate`, connection `dam_parapet`.
- Blob autotiles: `harbour` (sea + seawall, on wet pavement), `lake_shore` (on moss),
  `pier_deck` (planks standing in harbour water), `wet_road` (+ `line_h/line_v/lane_h/lane_v/
  stop_bar`), `gravel_road` (on moss). Forest lattice `forest_rain` (firs; same keys as `forest`).
- Connection autotiles: `guardrail`, `seawall_rail`, `dam_parapet`, `ferry_rail`.
- Props (tiles): `rock_moss`, `stump_moss`, `fern_bush`, `bollard_dock`, `fish_crate`,
  `rain_barrel`, `newspaper_box`, `trash_bin`, `parking_meter`, `ferry_vent`, `ferry_bollard`,
  `life_ring_post`, `cafe_table`, `cleat` (walkable).
- Small stamps: `fir`, `cedar`, `maple_moss` (2x3), `forest_rain_spur_w/e`, `boulder_moss`,
  `log_moss`, `streetlamp_rain`, `sign_ferry`, `sign_pass`, `ferry_bench`, `ferry_funnel`,
  `ferry_wheelhouse` (door at 1,2), `market_stall_fish`, `market_stall_flowers`,
  `cooling_tower` (3x3), `ferry_boat` (12 wide, side view).
- Buildings: `waterfront_market` (sign reads MARKET), `coffee_shop`, `coffee_roaster`,
  `sky_needle` (3x9 landmark, original design), `glass_office`, `glass_tower`,
  `warehouse_brick`, `warehouse_loft`, `ferry_terminal`, `house_craftsman`,
  `house_foursquare`, `print_shop`, `loading_dock`, `gym_attention` (Gym 7), `gym_token`
  (Gym 8), `datacentre_hall` (Cascade Data Centre, windowless, door at the centre),
  `hydro_house`, `ranger_station`.

Planned names that changed: `manhole` -> **`manhole_wet`** (name clash with the first sheet).
Planned but not built: none.

## 2. Interior (appended to the `interior` sheet)

`interiors.room(id, w, h, '<wall theme>', '<floor>', ...)` as usual.

| set | names |
| --- | --- |
| Data centre | wall theme `datacentre`; floors `floor_raised`, `floor_raised_alt` (perforated), `floor_raised_cold` (blue cold-aisle vent), `floor_raised_hot` (amber hot-aisle), plus `_shadow` variants; stamps (1x2, place floor) `rack_cold_lit`, `rack_cold_dark`, `rack_hot_lit`, `rack_hot_dark` (lit ones blink); `crac_unit` (2x2 floor, fans turn); `switchgear_on`, `switchgear_off` (2x2, place wall; swap to toggle); `monitor_wall` (4x2 wall_face, alert pane blinks); `vault_door_closed`, `vault_door_open` (2x2 wall_face); connection autotile `cable_tray` (tiles `cable_tray_<conn>` / `cable_tray_end`; put on the `over` layer) |
| Gym 8 Token Works | wall theme `press`; floors `floor_press`, `floor_press_alt`; solid tiles `type_block` (blank face for PxText), `type_block_lit`, `type_a` .. `type_z`, `type_merge_l`, `type_merge_m`, `type_merge_r` (one wide merged block across 2+ cells); stamps `letterpress` (2x2 floor, 2 frames), `type_case` (2x2 wall), `print_line` (2x1 wall_face); tiles `paper_stack` (solid), `ink_roller` |
| Gym 7 Attention Gym | wall theme `attention`; floors `floor_attention`, `floor_attention_alt`; stamps (1x2 floor) `statue_pedestal` (empty), `statue_bust`, `statue_bust_lit` (glow, 2 frames); solid tiles `spot_lamp_n/e/s/w`; walkable overlays `beam_h`, `beam_v`, `beam_cross`, `beam_hit` |

Planned names that changed: `pedestal` -> **`statue_pedestal`** (the sheet already had a `pedestal` stamp).

## 3. Battle backgrounds

`background: '<id>'` in a trainer / battle request; the pads `platform_enemy_<id>` /
`platform_player_<id>` are picked up automatically (BattleScene / Stage.ts).

| id | where |
| --- | --- |
| `seattle_rain` | Seattle streets / waterfront (wild + trainers) |
| `ferry_deck` | the ferry (rival battle 4, deck trainers) |
| `gym_attention` | Gym 7 (Vaswani): busts in spotlights, slate floor, gold ring |
| `gym_token` | Gym 8 (Sennrich): letterpresses, type cabinets, boards, red ring |
| `data_centre` | Cascade Data Centre dungeon (the older `datacentre` stays as it was) |
| `cascade_forest` | mountain pass route, wild + trainers |

## 4. People

Overworld sheets (`sprite:` ids, 48x96, in CHAR_IDS): `tess` (Scorewell tester: teal parka,
gold lanyard, laptop, glasses), `sensei_cmp` (white gi, navy hakama, white beard),
`kaiming` (navy zip jacket, glasses), lab-head cameos `cameo_dario`, `cameo_sam`,
`cameo_demis`, `cameo_arthur`, `cameo_satya`, `cameo_jensen`, `cameo_mark` (role outfits
only, no caricature). Existing: `leader_vaswani`, `leader_sennrich`, `leader_bengio`.

Portraits (`battle/<id>`, all pinned in `tools/art/sprites/pinned/`): new `tess_front`,
`sensei_cmp_front`, `kaiming_front`; `admin_margin_front` now pinned (unchanged pixels);
existing pinned `vaswani_front`, `sennrich_front`.

## 5. Placeholder swaps for content sessions

| now | swap to |
| --- | --- |
| `sprite: 'engineer'` for Tess (seattle.py, cascade.py, toronto/highway401/mountainview) | `tess` (portrait `tess_front`) |
| `labhead_a/b/c/e/f`, `man`, `techie` for Dario / Jensen / Demis / Arthur / Satya / Sam | `cameo_dario`, `cameo_jensen`, `cameo_demis`, `cameo_arthur`, `cameo_satya`, `cameo_sam`; Mark (`sea.zuck`) -> `cameo_mark` |
| `scholar` for Kaiming (gym4.ts `g4_kaiming2`, mountainview) | `kaiming` |
| `ninja_student` for Sensei Cmp | `sensei_cmp` (portrait `sensei_cmp_front`) |
| `tree`, `tall_grass(_top)` on Act 3 routes | `fir` / `cedar` / `maple_moss`, `fern` / `fern_top`; ground `moss_*` |
| `lab`, `server_glass`, `lab_rack`, `lab_console` in the data centre | `datacentre_hall` (exterior), `rack_cold_lit` / `rack_hot_lit` / `*_dark`, `crac_unit`, `switchgear_on/off`, `monitor_wall`, `vault_door_closed/open`, `cable_tray`; room theme `datacentre` / floor `raised` |
| `statue_plaque` / `statue_robot_gold` in Gym 7 | `statue_bust`, `statue_bust_lit`, `statue_pedestal`, `spot_lamp_*`, `beam_*` |
| Gym 7 / Gym 8 building placeholders | `gym_attention`, `gym_token` |
| `background: 'rain_city'` / `'datacentre'` | `seattle_rain` / `data_centre` (the old ones still work) |

<!-- EXTERIOR:BEGIN (generated by tools/art/tiles_exterior/build_rain.py) -->
## Built: tileset `exterior_rain` (generated list, authoritative)

Image `public/assets/game/tilesets/exterior_rain.png` (16 columns, 1776 px tall; limit 2048), Tiled tileset `exterior_rain.tsj`, catalog `exterior_rain.catalog.json`. Ids and names are append-only. Rebuild: `python3 tools/art/tiles_exterior/build_rain.py`.

Weather: put `weather: rain` on the map or zone. Layers as in ART_CATALOG_EXTERIOR: ground tiles and blob pieces on `ground`; props and stamps' base on `detail`, over rows on `over`.

### Single tiles

| name | id | layer | properties | notes |
| --- | --- | --- | --- | --- |
| `wet_pave_a` | 0 | ground | - | wet concrete sidewalk (default city ground). Mix a/b/c/d ~40/20/20/20% |
| `wet_pave_b` | 1 | ground | - |  |
| `wet_pave_c` | 2 | ground | - |  |
| `wet_pave_d` | 3 | ground | - |  |
| `puddle` | 4 (animated) | ground | - | walkable puddle with a raindrop ring (3 frames); puddle_small likewise |
| `puddle_small` | 7 (animated) | ground | - |  |
| `cobble_wet_a` | 10 | ground | - | wet market cobbles |
| `cobble_wet_b` | 11 | ground | - |  |
| `moss_a` | 16 | ground | - | mossy forest floor (default Cascades ground) |
| `moss_b` | 17 | ground | - |  |
| `moss_c` | 18 | ground | - |  |
| `moss_d` | 19 | ground | - |  |
| `fern` | 20 (animated) | ground | `grass` | encounter ferns (`grass: true`, 2-frame sway); `fern_top` on the patch's top row |
| `fern_top` | 22 (animated) | ground | `grass` |  |
| `concrete_a` | 24 | ground | - | dam crest / yard concrete slab (a: with joints, b: plain with a wet streak) |
| `concrete_b` | 25 | ground | - |  |
| `hazard_stripe_h` | 26 | ground | - |  |
| `hazard_stripe_v` | 27 | ground | - |  |
| `drain_grate` | 28 | ground | - |  |
| `manhole_wet` | 29 | ground | - | manhole on wet pavement (the exterior sheet already has `manhole`) |
| `ferry_deck_a` | 32 | ground | - | painted green steel ferry deck (b: non-slip tread); line_h/_v carry the yellow walkway line |
| `ferry_deck_b` | 33 | ground | - |  |
| `ferry_deck_line_h` | 34 | ground | - |  |
| `ferry_deck_line_v` | 35 | ground | - |  |
| `ferry_hatch` | 36 | ground | - |  |
| `dam_face_a` | 37 | ground | `solid` |  |
| `dam_face_b` | 38 | ground | `solid` |  |
| `dam_face_top` | 39 | ground | `solid` | dam face under the crest lip; stack dam_face_a/b below it, spillway columns between, spillway_foot at the bottom |
| `spillway` | 40 (animated) | ground | `solid`, `water` |  |
| `spillway_foot` | 42 (animated) | ground | `solid`, `water` |  |
| `rock_moss` | 896 | detail | `solid` |  |
| `stump_moss` | 897 | detail | `solid` |  |
| `fern_bush` | 898 | ground | `solid` |  |
| `bollard_dock` | 899 | detail | `solid` |  |
| `fish_crate` | 900 | detail | `solid` |  |
| `rain_barrel` | 901 | detail | `solid` |  |
| `newspaper_box` | 902 | detail | `solid` |  |
| `trash_bin` | 903 | detail | `solid` |  |
| `parking_meter` | 904 | detail | `solid` |  |
| `ferry_vent` | 905 | detail | `solid` |  |
| `ferry_bollard` | 906 | detail | `solid` |  |
| `life_ring_post` | 907 | detail | `solid` |  |
| `cafe_table` | 908 | detail | `solid` |  |
| `cleat` | 909 | detail | - | mooring cleat on a pier (walkable) |

### Stamps

Layout: `over rows` go to the `over` layer (walk behind); base cells are solid unless noted; `door` cells carry `door: true` (put the warp there).

| name | w x h | over rows | doors (x,y) | notes |
| --- | --- | --- | --- | --- |
| `fir` | 2x3 | 1 | - | Douglas fir (2x3, like `tree`) |
| `forest_rain_spur_w` | 2x3 | 1 | - | forest-edge breaker for forest_rain (rules as forest_spur_w) |
| `forest_rain_spur_e` | 2x3 | 1 | - | forest-edge breaker for forest_rain (rules as forest_spur_e) |
| `cedar` | 2x3 | 1 | - | western red cedar (2x3) |
| `maple_moss` | 2x3 | 1 | - | bigleaf maple draped in moss (2x3) |
| `boulder_moss` | 2x2 | 0 | - | 2x2 mossy boulder, solid |
| `log_moss` | 2x1 | 0 | - | fallen mossy log, 2x1, solid |
| `streetlamp_rain` | 1x2 | 1 | - | green street lamp with a lit globe (slow glow, 2 frames) |
| `sign_ferry` | 1x2 | 1 | - | green ferry sign on a post (ferry glyph, no letters) |
| `sign_pass` | 1x2 | 1 | - | brown mountain-pass sign on a post (mountain glyph, no letters) |
| `ferry_bench` | 2x1 | 0 | - | deck bench, 2x1, solid |
| `ferry_funnel` | 2x3 | 1 | - | ferry funnel, 2x3 |
| `sluice_gate` | 2x2 | 0 | - | steel sluice gate in the dam face, 2x2, solid |
| `ferry_wheelhouse` | 4x3 | 1 | (1,2) | pilot-house front: bridge windows, door at (1,2) (`door`) |
| `market_stall_fish` | 3x2 | 1 | - | fish stall on ice, green awning, 3x2 |
| `market_stall_flowers` | 3x2 | 1 | - | flower stall, red awning, 3x2 |
| `cooling_tower` | 3x3 | 1 | - | data-centre cooling tower unit with fans and steam, 3x3, solid base |
| `ferry_boat` | 12x5 | 3 | - | docked car ferry, side view facing left (12x5): the hull rows are solid, the upper decks `over`. Moor it with its bottom row on harbour water along a pier_deck. |
| `waterfront_market` | 9x5 | 1 | (4,4) | Seattle waterfront public market hall: cream brick, green trim, striped stall awnings, a street clock, red roof sign reading MARKET; double door centre bottom. |
| `coffee_shop` | 5x7 | 4 | (2,6) | Corner coffee shop: red brick, green awning, cup-shaped hanging sign, folded cafe umbrellas. |
| `coffee_roaster` | 4x6 | 3 | (2,5) | Tiny clapboard coffee roaster with a steaming roaster chimney and a blank chalkboard. |
| `warehouse_brick` | 7x4 | 1 | (3,3) | Old red-brick waterfront warehouse: arched windows, roll-up cargo door (left, solid), water tank, fire escape. |
| `warehouse_loft` | 6x4 | 1 | (3,3) | Converted brick warehouse offices: stepped parapet, steel windows, rooftop terrace, bikes. |
| `ferry_terminal` | 8x4 | 1 | (4,3) | Ferry terminal: white steel and glass, arched green roof, clock tower, ferry banner. |
| `house_craftsman` | 5x5 | 1 | (2,4) | Craftsman bungalow: sage shingles, deep eaves, stone porch columns, red door. |
| `house_foursquare` | 5x7 | 4 | (2,6) | Slate-blue foursquare house: dormer, porch, yellow door, hanging basket, rain barrel. |
| `print_shop` | 5x7 | 4 | (2,6) | Redmond print shop: yellow brick, letterpress in the window, ink-roller hanging sign. |
| `loading_dock` | 6x4 | 1 | (5,3) | Printing-works loading dock: corrugated walls, two roll-up shutters (solid), side door at the right. |
| `gym_token` | 7x6 | 3 | (3,5) | Gym 8 (Redmond), Sennrich's Token Works: brick printing works, sawtooth glass roof, brick chimney, giant wooden type block on the roof; green double door. |
| `gym_attention` | 7x6 | 3 | (3,5) | Gym 7 (Seattle), Vaswani's Attention Gym: cedar and glass hall, glass dome where four spotlight beams meet; glass double door. |
| `datacentre_hall` | 12x4 | 1 | (6,3) | Cascade Data Centre: huge windowless concrete hall, rooftop fan units, one steel security door (centre bottom). |
| `hydro_house` | 6x4 | 1 | (3,3) | Art-deco hydro powerhouse at the foot of the dam: tall lit windows, penstock pipes, insulators. |
| `ranger_station` | 5x8 | 5 | (2,7) | Mountain-pass ranger station / rest stop: log walls, green metal roof, porch bench. |
| `sky_needle` | 3x9 | 7 | - | Seattle landmark: a slender observation tower with a saucer-shaped top deck (original design), 3x9. Rows above the base are `over`; the base (bottom 2 rows) is solid. |
| `glass_office` | 6x8 | 5 | (2,7), (3,7) | Downtown glass office block, five storeys of teal glass; glass double door. |
| `glass_tower` | 4x9 | 7 | (1,8), (2,8) | Tall glass skyscraper with a diamond steel lattice; revolving door. |

### Autotiles

| name | kind | properties | notes |
| --- | --- | --- | --- |
| `harbour` | 47-piece blob (`blob[key]`, 13 named pieces) | `solid`, `water` | Puget-Sound water (`water`, `solid`, 4 frames) inside a concrete seawall; surround = wet pavement. The north edge shows the wet seawall face |
| `lake_shore` | 47-piece blob (`blob[key]`, 13 named pieces) | `solid`, `water` | lake water (`water`, `solid`, 4 frames) with a pebble shore; surround = moss |
| `pier_deck` | 47-piece blob (`blob[key]`, 13 named pieces) | - | wet plank pier / boardwalk (walkable) standing in harbour water: paint the deck cells; the margin is animated harbour water with pilings on the south face |
| `wet_road` | 47-piece blob (`blob[key]`, 13 named pieces, `c_variants`) | - | wet asphalt with a kerb, on wet pavement. Centre-only paint: line_h/line_v (dashed yellow), lane_h/lane_v (dashed white), stop_bar |
| `gravel_road` | 47-piece blob (`blob[key]`, 13 named pieces) | - | mountain-pass gravel road on moss |
| `guardrail` | connection (`byConnection[nesw]` + aliases) | `solid` | steel W-beam road guardrail on wooden posts, solid, by connection |
| `seawall_rail` | connection (`byConnection[nesw]` + aliases) | `solid` | green iron waterfront railing, solid, by connection |
| `dam_parapet` | connection (`byConnection[nesw]` + aliases) | `solid` | concrete dam-crest parapet, solid, by connection |
| `ferry_rail` | connection (`byConnection[nesw]` + aliases) | `solid` | white ship's railing, solid, by connection (a lone post carries a life ring) |
| `forest_rain` | forest lattice (`<row>_<col>`) | `solid` | dark evergreen fir forest: same keys and lattice as the exterior `forest` |

Blob rules are those of `path` in ART_CATALOG_EXTERIOR (key = 8 neighbour flags `n ne e se s sw w nw`, diagonals only when both orthogonals are material, cells beyond the map edge count as material). `harbour`, `wet_road` sit on wet pavement; `lake_shore`, `gravel_road` on moss; `pier_deck` stands in harbour water (its margin is water, so paint a pier with its cells and surround it with `harbour` c tiles).

<!-- EXTERIOR:END -->
