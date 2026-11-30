# Rain art catalog (ART-S5: Act 3, Seattle / ferry / Redmond / Cascades)

Status: **names are fixed now** (content sessions can write them today); the art lands in
stages. Until a name is built, keep your placeholder and swap to the name below. A name
that is built carries **[built]** in its section header; the generated part below (between
the EXTERIOR markers) is the authoritative list once the sheet exists.

| what | where | rebuild |
| --- | --- | --- |
| exterior tileset `exterior_rain` (NEW, its own sheet) | `public/assets/game/tilesets/exterior_rain.{png,tsj,catalog.json}` | `python3 tools/art/tiles_exterior/build_rain.py` |
| interior additions (appended to `interior`) | `public/assets/game/tilesets/interior.*` | `python3 tools/art/tiles_interior/build.py` |
| battle backgrounds + pads | `public/assets/game/sprites/battle/bg_<id>.png`, `platform_{enemy,player}_<id>.png` | `python3 tools/art/sprites/battle_bgs.py --only <id,...>` |
| overworld people / portraits | `sprites/chars/<id>.png`, `sprites/battle/<id>_front.png` | `python3 tools/art/sprites/build.py`, `portraits.py` |

## How maps use it

```python
m = MapDef('seattle', 48, 40, tilesets=['exterior', 'exterior_rain'],   # + 'exterior2' / 'exterior_snow' if needed
           props={'weather': 'rain'})
m.tile('ground', x, y, 'wet_pave_a')             # names are unique across all exterior sheets
m.stamp('waterfront_market', x, y)               # or tileset='exterior_rain' to be explicit
at = m.ts('exterior_rain')[0].cat['autotiles']['harbour']   # blob / byConnection as usual
```

Order: `exterior` first, then (optional) `exterior2`, `exterior_snow`, then `exterior_rain`.
Exterior names (`grass_a`, `bench`, `lamp`, `tree`, `pier`, `boardwalk` autotiles, ...) still
work in the same map. Runtime: `s.setTile('ground', x, y, 'exterior_rain:puddle')`,
`s.swapStamp('switchgear_off', x, y)`.

## 1. Exterior names (`exterior_rain`)

### Ground (single tiles, `ground` layer)
| name | props | use |
| --- | --- | --- |
| `wet_pave_a` `wet_pave_b` `wet_pave_c` `wet_pave_d` | - | wet concrete sidewalk slabs (default city ground). Mix ~40/20/20/20 |
| `puddle` (animated) `puddle_small` (animated) | - | walkable puddles with ripple rings, on wet pavement |
| `cobble_wet_a` `cobble_wet_b` | - | market-street cobbles |
| `moss_a` `moss_b` `moss_c` `moss_d` | - | mossy forest floor (default Cascades ground) |
| `fern` `fern_top` (animated) | `grass` | encounter ferns (the rain-forest "tall grass"); `fern_top` on a patch's top row |
| `concrete_a` `concrete_b` | - | dam crest / industrial yard concrete |
| `hazard_stripe_h` `hazard_stripe_v` | - | yellow-black dock / data-centre edge stripe |
| `drain_grate` `manhole` | - | street details on wet pavement |
| `ferry_deck_a` `ferry_deck_b` | - | painted green steel ferry deck |
| `ferry_deck_line_h` `ferry_deck_line_v` | - | ferry deck with the yellow walkway line |
| `ferry_hatch` | - | deck hatch |

### Ground autotiles
| name | kind | props | use |
| --- | --- | --- | --- |
| `harbour` | 47-blob, animated | `water`, `solid` | Puget-Sound water inside a concrete seawall edge; surround = wet pavement |
| `lake_shore` | 47-blob, animated | `water`, `solid` | lake water with a pebble shore on moss |
| `pier_deck` | 47-blob | - | wet plank pier / boardwalk deck standing in harbour water (pilings at its edges) |
| `wet_road` | 47-blob + `c_variants` (`line_h`, `line_v`, `lane_h`, `lane_v`, `stop_bar`) | - | wet asphalt with a kerb, on wet pavement |
| `gravel_road` | 47-blob | - | mountain-pass gravel road on moss |
| `forest_rain` | forest lattice (same keys as `forest`) | `solid` | dark evergreen fir forest wall |
| `guardrail` | connection | `solid` | steel mountain-road guardrail |
| `seawall_rail` | connection | `solid` | green waterfront railing |
| `dam_parapet` | connection | `solid` | concrete dam-crest parapet |
| `ferry_rail` | connection | `solid` | white ship's railing with life rings |

### Dam pieces
`dam_face_a`, `dam_face_b` (solid concrete face), `dam_face_top` (solid lip under the crest),
`spillway` (animated falling water, `water` + `solid`), `spillway_foot` (animated foam, `water`
+ `solid`), stamp `sluice_gate` (2x2, solid).

### Props (tiles, `detail` layer, solid unless noted)
`bollard_dock`, `cleat` (walkable), `fish_crate`, `rain_barrel`, `newspaper_box`, `trash_bin`,
`parking_meter`, `rock_moss`, `stump_moss`, `fern_bush`, `ferry_vent`, `ferry_bollard`,
`life_ring_post`, `cafe_table`.

### Stamps
| name | size | use |
| --- | --- | --- |
| `fir` `cedar` `maple_moss` | 2x3 | single trees (like `tree`) |
| `fir_small` | 1x2 | young fir |
| `forest_rain_spur_w` `forest_rain_spur_e` | 2x3 | forest-edge breakers |
| `boulder_moss` | 2x2 | mossy boulder |
| `log_moss` | 2x1 | fallen mossy log |
| `streetlamp_rain` | 1x2 | lit globe street lamp |
| `sign_ferry` `sign_pass` | 1x2 | ferry / mountain-pass signs (blank faces: text via PxText or none) |
| `market_stall_fish` `market_stall_flowers` | 3x2 | open-air stalls |
| `ferry_bench` | 2x1 | deck bench |
| `ferry_funnel` | 2x3 | ferry funnel (deck prop) |
| `ferry_wheelhouse` | 4x3 | pilot-house front with windows and a door at (1,2) |
| **buildings** | | doors on the bottom row as usual |
| `waterfront_market` | 9 wide | Seattle waterfront public market hall (blank sign + `MARKET`) |
| `coffee_shop` | 5 wide | corner coffee shop |
| `coffee_roaster` | 4 wide | tiny roaster |
| `sky_needle` | 3x9 | the Needle-style observation tower landmark (original design) |
| `warehouse_brick` | 7 wide | waterfront brick warehouse |
| `warehouse_loft` | 6 wide | converted warehouse offices |
| `glass_office` | 6 wide | glass office block |
| `glass_tower` | 4 wide, tall | glass skyscraper |
| `ferry_terminal` | 8 wide | ferry terminal |
| `ferry_boat` | 12 wide | docked ferry, side view (solid hull; deck walkable only in a ferry interior map) |
| `house_craftsman` `house_foursquare` | 5 wide | houses |
| `print_shop` | 5 wide | Redmond print shop |
| `loading_dock` | 6 wide | printing-works loading dock |
| `gym_token` | 7 wide | Gym 8 exterior, the Token Works (Redmond) |
| `gym_attention` | 7 wide | Gym 7 exterior, the Attention Gym (Seattle) |
| `datacentre_hall` | 12 wide | Cascade Data Centre exterior: big windowless hall |
| `cooling_tower` | 3x3 | data-centre cooling tower (steam) |
| `hydro_house` | 6 wide | dam powerhouse |
| `ranger_station` | 5 wide | mountain-pass ranger station / rest stop |

## 2. Interior names (appended to the `interior` sheet)

Data centre: wall theme `datacentre` (`interiors.room(id, w, h, 'datacentre', 'raised', ...)`),
floors `floor_raised`, `floor_raised_alt` (perforated vent tile), `floor_raised_cold` (blue
cold-aisle vent), `floor_raised_hot` (amber hot-aisle); stamps `rack_cold_lit`,
`rack_cold_dark`, `rack_hot_lit`, `rack_hot_dark` (1x2, the cold/hot face of a server rack,
LEDs blink when lit), `crac_unit` (2x2 cooling unit, fan animates), `switchgear_on`,
`switchgear_off` (2x2 power switchgear; swap to toggle), `monitor_wall` (4x2, wall_face,
2 frames), `vault_door_closed`, `vault_door_open` (2x2, wall_face), connection autotile
`cable_tray` (over-layer overhead tray, `byConnection`).

Gym 8 (Token Works, letterpress): wall theme `press`, floor `floor_press`, `floor_press_alt`;
tiles `type_block` (blank face, solid: put a letter on it with PxText), `type_block_lit`,
`type_a` ... `type_z` (solid letter blocks), `type_merge_l`, `type_merge_m`, `type_merge_r`
(a wider merged block, blank face); stamps `letterpress` (2x2, 2 frames), `type_case` (2x2
wall), `paper_stack`, `ink_roller`, `print_line` (2x1 wall_face, prints on a line).

Gym 7 (Attention Gym): wall theme `attention`, floor `floor_attention`, `floor_attention_alt`;
stamps `pedestal` (1x2 empty), `statue_bust` (1x2), `statue_bust_lit` (1x2, glowing);
tiles `spot_lamp_n`, `spot_lamp_e`, `spot_lamp_s`, `spot_lamp_w` (solid lamp aimed that way),
`beam_h`, `beam_v`, `beam_cross` (walkable light-beam overlays, detail layer), `beam_hit`
(glow ring where a beam lands).

## 3. Battle backgrounds

`background: '<id>'` in a trainer / battle request; pads `platform_enemy_<id>` /
`platform_player_<id>` are picked up automatically (Stage.ts).

| id | where |
| --- | --- |
| `seattle_rain` | Seattle streets, waterfront (wild + trainers) |
| `ferry_deck` | the ferry (rival battle 4, deck trainers) |
| `gym_attention` | Gym 7 (Vaswani) |
| `gym_token` | Gym 8 (Sennrich) |
| `data_centre` | Cascade Data Centre dungeon |
| `cascade_forest` | mountain pass route, wild + trainers |

## 4. People

Overworld (`sprite:` ids, 48x96 sheets): `kaiming`, `tess`, `sensei_cmp`, `cameo_dario`,
`cameo_sam`, `cameo_demis`, `cameo_arthur`, `cameo_satya`, `cameo_jensen`, `cameo_mark`;
existing `leader_vaswani`, `leader_sennrich`. Portraits (`battle/<id>`): `tess_front`,
`sensei_cmp_front`, `kaiming_front`; existing pinned `vaswani_front`, `sennrich_front`.
