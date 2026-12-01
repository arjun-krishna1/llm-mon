# Summit art catalog (ART-S6: Stage 6, the Summit, Victory Road, the League, the finale)

**Status: BUILT (ART-S6).** Every name below exists. The generated exterior list at the end of
this file is authoritative for `exterior_summit`; `interior.catalog.json` for the interior names.
Ids and names are append-only: nothing that existed moved or changed (the first exterior sheet
is untouched; the interior sheet grew from 2096 to 3184 px, its first 2096 px, every old name,
stamp, wall and tsj property byte-identical; every old battle background, portrait and people
sheet byte-identical). `tools/maps/validate.py` runs `check_exterior_summit()`.

**Planned names that changed:** `floor_lb_row_alt` -> **`floor_lb_stripe`** (and
`floor_lb_stripe_tampered`): `interiors.room()` mixes a floor's `_alt` in at random, so the
stripe is a separate tile you paint on alternate rows. The HUD skins are **124x32 / 124x44** (the
real `hud_enemy` / `hud_player` sizes), not 104 wide. **Added (not in the plan):**
`forest_alpine_spur_w/e`, the `cloud_sea` `c_variants` (4 quadrants: `c_variants[(x % 2) + 2 * (y % 2)]`),
accent floors `floor_league_inlay`, `floor_league_scale_line`, `floor_league_align_inlay`,
`floor_champion_aisle`, `floor_hall_fame_star` (the plain `_alt` floors are subtle on purpose),
`PAUSE_LAB_IDS` in assets.ts. **Planned but not built:** none.

Review images (docs/art/): `summit_sample_{town,trail,peak,league}_2x.png` (maps from catalog
names), `summit_room_{cave,scale,finetune,eval,align,champion,hall,leaderboard,leaderboard_tampered,keys}_3x.png`,
`summit_battle_bgs_2x.png` (nine backgrounds with pads), `summit_people_4x.png` (sheets + a crowd
line with the League cast), `summit_trainers_4x.png`, `summit_proxy_copy_4x.png`, `summit_ui_3x.png`.

| what | where | rebuild |
| --- | --- | --- |
| exterior tileset `exterior_summit` (NEW sheet, <= 2048 px) | `public/assets/game/tilesets/exterior_summit.{png,tsj,catalog.json}` | `python3 tools/art/tiles_exterior/build_summit.py` |
| interior additions (appended to `interior`) | `public/assets/game/tilesets/interior.*` | `python3 tools/art/tiles_interior/build.py` |
| battle backgrounds + pads | `sprites/battle/bg_<id>.png`, `platform_{enemy,player}_<id>.png` | `python3 tools/art/sprites/battle_bgs.py --only <id,...>` |
| overworld people | `sprites/chars/<id>.png` (in `src/game/assets.ts` CHAR_IDS; defined in `folk_cast.define()`, ART-S6 block) | `python3 tools/art/sprites/summit_people.py` |
| battle portraits | `sprites/battle/<id>_front.png` (pinned) | `python3 tools/art/sprites/trainers2_s6.py` (sources: `--gen`) |
| Proxy copy | `sprites/mons/proxy_copy_{front,back,icon,face}.png` | `python3 tools/art/sprites/proxy_copy.py` |
| sample maps / rooms | docs/art/summit_sample_*, summit_room_* | `preview_summit.py`, `tiles_interior/rooms_summit.py` |
| finale UI / fx | `public/assets/game/ui/*.png`, `sprites/fx/*.png` (in the asset manifest) | `python3 tools/art/sprites/finale_ui.py` |

## How maps use it

```python
m = MapDef('summit', 40, 36, tilesets=['exterior', 'exterior_summit'])   # + others if needed
m.tile('ground', x, y, 'alpine_rock_a')        # names are unique across all exterior sheets
m.stamp('league_hall', x, y)
from preview_snow import blob, conn            # tools/art/tiles_exterior (as Act 3 maps do)
blob(m, cells, 'summit_path', ts='exterior_summit')
conn(m, cells, 'bunting', layer='over', ts='exterior_summit')

r = interiors.room('vr_1', 30, 24, 'cave', 'cave', 'victory_road', 'Victory Road')   # rectangular shell
blob(r, wall_cells, 'cave_wall', layer='detail', ts='interior')                        # irregular rock
```

## 1. Exterior: `exterior_summit`

High alpine observatory mountain: rock, scree, a switchback path, snow above the tree line,
cliffs, ledges, cave mouths, rope bridges, wind-bent pines, cairns, pennant bunting, the
observatory, the Summit base town and the League hall, and the cloud sea round the peak.

- Ground: `alpine_rock_a..d` (bare granite, default above the tree line; mix ~40/20/20/20),
  `scree_a`, `scree_b` (loose stones, walkable), `alpine_grass_a..d` (short meadow below the
  tree line), `heather` / `heather_top` (encounter patch, `grass`, sways), `snow_crust_a/b`
  (full snow cells), `rock_steps` (steps cut in rock), `edelweiss` (flowers, walkable),
  `ice_patch` (walkable, decorative).
- Ledges (Backprop, same `ledge` props as the exterior ledges): `rock_ledge_s`,
  `rock_ledge_s_end_w`, `rock_ledge_s_end_e`, `rock_ledge_w`, `rock_ledge_w_end_n`,
  `rock_ledge_e`, `rock_ledge_e_end_n`, `rock_ledge_corner_sw`, `rock_ledge_corner_se`.
- Blob autotiles (47-piece): `summit_path` (packed gravel switchback on rock), `snow_patch`
  (snow on rock, walkable), `cliff` (solid raised rock mass: lit rim on top, striated face on
  the south side), `chasm` (deep gap, solid; cross it with `rope_bridge`), `tarn` (small
  mountain lake, `water` + `solid`, animated), `cloud_sea` (the sky and cloud sea beyond the
  summit edge, solid, drifting clouds; its north edge shows the drop).
- Connection autotiles: `rope_fence` (posts + rope, solid), `stone_wall` (dry-stone wall,
  solid), `bunting` (strings of plain coloured pennants between posts, put on `over`,
  walkable; the posts are solid on `detail` as `bunting_post`).
- Rope bridge tiles (walkable deck over `chasm`): `rope_bridge_h`, `rope_bridge_h_end_w`,
  `rope_bridge_h_end_e`, `rope_bridge_v`, `rope_bridge_v_end_n`, `rope_bridge_v_end_s`.
- Props (tiles, solid unless noted): `cairn`, `cairn_small`, `boulder_alpine`,
  `trail_marker`, `snow_pole`, `ski_rack`, `supply_crate`, `bunting_post`, `cable_anchor`.
- Small stamps: `pine_wind` (2x3, wind-bent pine), `fir_alpine` (2x3, snow-capped subalpine
  fir), forest lattice `forest_alpine` (same keys as `forest`), `boulder_big` (2x2),
  `cairn_big` (1x2), `bunting_pole` (1x2), `trail_sign` (1x2, mountain glyph, no letters),
  `lamp_summit` (1x2, lit), `bench_alpine` (2x1), `viewer_scope` (1x2 coin telescope),
  `radio_mast` (1x3, lattice mast with a red light), `dish_small` (2x2), `radio_dish` (3x3),
  `cablecar_pylon` (2x3), `cablecar_cabin` (2x2), `cave_mouth` (3x2, door at (1,1)),
  `cave_mouth_timber` (3x2, timbered mine portal, door at (1,1)), `stone_arch` (4x3 walk-through
  arch; top row `over`).
- Buildings (door cells carry `door: true`): `summit_lodge` (climbers' lodge / inn),
  `summit_center` (Model Center, mountain branch), `summit_mart` (Token Mart, mountain branch),
  `chalet_a`, `chalet_b` (houses), `cablecar_station` (valley terminal), `observatory` (white
  dome), `league_hall` (the League: grand white marble, five wings with orange / teal / gold /
  violet / blue roofs, gold dome, central golden doors; 15 tiles wide).

## 2. Interior (appended to the `interior` sheet)

Floors: the room floor name is the part after `floor_` (`cave`, `cave_deep`, `league`, `league_scale`,
`league_finetune`, `league_eval`, `league_align`, `champion`, `hall_fame`, `lb_row`, `lb_row_tampered`).
Interior blobs (`cave_wall`, `cave_wall_deep`, `cave_water`) use the exterior blob keys; `cave_wall`
shows a full-height face on its south row, so paint the whole rock mass.

`interiors.room(id, w, h, '<wall theme>', '<floor>', ...)` as usual; blobs with
`preview_snow.blob(m, cells, name, ts='interior')`.

| set | names |
| --- | --- |
| Victory Road cave | wall themes `cave`, `cave_deep` (dark basalt, for Dilate rooms); floors `floor_cave`, `floor_cave_alt`, `floor_cave_deep`, `floor_cave_deep_alt` (+ `_shadow`); blob autotiles `cave_wall` (rock mass on cave floor, solid), `cave_wall_deep`, `cave_water` (underground pool, `water` + `solid`, animated); tiles `cave_rough_water` (`rough_water` + `water`, Normalize), `cave_ledge_s`, `cave_ledge_s_end_w`, `cave_ledge_s_end_e`, `cave_ledge_w`, `cave_ledge_w_end_n`, `cave_ledge_e`, `cave_ledge_e_end_n`, `cave_ledge_corner_sw`, `cave_ledge_corner_se` (ledge props), `cave_steps`, `cave_rubble` (walkable), `cave_fungus` / `cave_fungus_top` (encounter patch, `grass`, glowing caps), `cave_moss_glow` (walkable glow for dark rooms), `stalagmite`, `cave_rock`, `ore_vein`, `crystal_blue`, `crystal_violet`, `crystal_gold` (solid, glow in 2 frames), `cave_hole` (drop hole), `cave_node_plate` (carved floor disc to sit under a graph-floor node); stamps `stalagmite_big` (1x2), `crystal_cluster` (2x2, glows), `timber_frame` (2x2 mine support, wall_face), `cave_ladder_up` (1x2, wall_face), `cave_exit_light` (2x2 daylight opening, wall_face), `ore_cart` (2x1) |
| League (shared) | wall theme `league` (white marble, gold trim, blue banners); floors `floor_league`, `floor_league_alt`; rug autotile `rug_league` (royal blue, gold border); stamps `league_door` (2x2 gold double door, wall_face), `league_banner` (1x2, wall_face), `league_brazier` (1x2, flame animates) |
| Scale chamber (Radford) | wall theme `league_scale` (dark steel, orange stripe, glowing racks); floor `floor_league_scale` (dark grid, orange lines); stamps `lr_dial_low`, `lr_dial_mid`, `lr_dial_high` (3x3 giant learning-rate dial, floor; swap to turn), `countdown_board` (4x2, wall_face, blank face for PxText, blinks), `compute_rack` (1x2, glows orange), `warmup_lamp_off`, `warmup_lamp_on` (1x1 floor lamps); tiles `seg_0` .. `seg_9`, `seg_blank`, `seg_colon` (orange 7-segment digit cells for a countdown), `gauge_0` .. `gauge_4` (compute budget bar cells) |
| Fine-tuning chamber (Howard) | wall theme `league_finetune` (warm wood workshop, pegboard); floor `floor_league_finetune` (planks); stamps `workbench` (2x2), `pegboard_tools` (2x2, wall), `ft_chalkboard` (3x2, wall_face: a raw page -> a tidy answer), `school_desk` (1x2, desk + chair), `teacher_desk` (2x2), `toolbox` (1x1 tile, solid), `knob_panel` (2x2, wall) |
| Evaluation chamber (Li) | wall theme `league_eval` (gallery: deep red with a gold picture rail); floor `floor_league_eval` (parquet); stamps `picture_cat`, `picture_dog`, `picture_bird`, `picture_car`, `picture_ship`, `picture_flower`, `picture_blank` (2x2 framed pictures with a brass label plate, wall_face), `temp_dial_low`, `temp_dial_mid`, `temp_dial_high` (2x2 temperature dial, floor; swap), `gallery_bench` (2x1), `easel` (1x2) |
| Alignment chamber (Russell) | wall theme `league_align` (dark green panelling, brass guardrail motif); floor `floor_league_align` (green carpet); stamps `scales_balanced`, `scales_tipped_l`, `scales_tipped_r` (1x2 brass scales on a plinth, swap), `judge_bench` (4x2), `lectern` (1x2), `bookcase_law` (2x2, wall); connection autotile `guardrail_brass` (brass rail on posts, solid; tiles `guardrail_brass_<conn>`) |
| Champion's room (Karpathy) | wall theme `champion` (wood lecture-theatre panelling); floor `floor_champion`; stamps `blackboard_l`, `blackboard_m`, `blackboard_r` (1x2 wall_face pieces: build a blackboard of any length), `blackboard_loss`, `blackboard_graph`, `blackboard_net` (1x2 middles with chalk: a falling loss curve, a small computation graph, a little network), `lectern_champion` (1x2); tiles `theatre_row_l`, `theatre_row_m`, `theatre_row_r` (tiered benches, solid), `chalk_tray` |
| Hall of Fame | wall theme `hall_fame` (white marble and gold); floor `floor_hall_fame` (gold and white); stamps `fame_board` (4x2, wall_face, rows of blank plates: the leaderboard), `fame_plinth` (1x2), `record_machine` (2x2, the recording machine, screen blinks), `fame_frame` (1x2, wall) |
| Leaderboard World (normal / tampered) | wall themes `leaderboard`, `leaderboard_tampered`; floors `floor_lb_row` (room floor name `lb_row` / `lb_row_tampered`, + `_shadow`), `floor_lb_stripe`, `floor_lb_header` and `_tampered` versions of each; tiles `lb_void` (solid gap between columns), `lb_num_0` .. `lb_num_9`, `lb_dot` and `_tampered` versions (big numerals on a cell; the tampered ones are corrupted), `lb_rank_1`, `lb_rank_2`, `lb_rank_3` (medal cells), `lb_bar_cap_l`, `lb_bar_empty`, `lb_bar_quarter`, `lb_bar_half`, `lb_bar_3q`, `lb_bar_full`, `lb_bar_cap_r`, `lb_bar_over_tampered` (a bar past full, glitching), `lb_glitch_a`, `lb_glitch_b` (animated corrupted cells), `lb_arrow_up`, `lb_arrow_down` (re-sort arrows); stamps `lb_thumb_house`, `lb_thumb_lab`, `lb_thumb_gym`, `lb_thumb_city` (2x2 place thumbnails with a score plate), `lb_throne` (5x4 throne on stepped leaderboard tiers, floor), `lb_terminal` (1x2 plain old terminal), `pause_pedestal_<lab>` and `pause_pedestal_<lab>_lit` (1x2, keyhole pedestal; lit = key turned) for the twelve labs `anthropic openai google zhipu deepseek mistral moonshot cohere xai meta microsoft alibaba`, `sandbox_glass` (3x3 glass sandbox enclosure for the epilogue, floor) |

## 3. Battle backgrounds

`background: '<id>'`; the pads `platform_enemy_<id>` / `platform_player_<id>` are picked up
automatically (Stage.ts). No manifest edit needed (BattleScene globs `sprites/battle/*.png`).

| id | where |
| --- | --- |
| `summit_trail` | outdoor mountain path above the tree line (Summit routes, VR outdoor ledges) |
| `victory_road` | inside Victory Road (cave, crystals, underground water) |
| `league_scale` | Radford's chamber: compute hall, giant dial, countdown |
| `league_finetune` | Howard's chamber: workshop classroom |
| `league_eval` | Li's chamber: gallery of labelled pictures, temperature dial |
| `league_align` | Russell's chamber: quiet study-courtroom, scales, brass rail |
| `champion_hall` | Karpathy's lecture theatre, long blackboard |
| `leaderboard_world` | the Leaderboard World (rows, ranks, bars) |
| `leaderboard_world_glitch` | the same, tampered (phase 2 onward) |

## 4. People

Overworld sheets (48x96, CHAR_IDS): `climber` (f, red shell jacket, helmet, rope coil),
`astronomer` (m, star-blue parka, thermos, star chart), `veteran_m`, `veteran_f` (Ace
Veteran trainers, League-blue uniforms), `attendant_f`, `attendant_m` (League attendants,
white and gold). Existing (do not change): `league_radford`, `league_howard`, `league_li`,
`league_russell`, `prof` (Karpathy), `turing`, `proxy`, `proxy_poses`.

Battle portraits (64x64, pinned): `climber_front`, `astronomer_front`, `veteran_m_front`,
`veteran_f_front`. Suggested classes: Climber, Astronomer, Ace Veteran.

Creature: `proxy_copy` (`mons/proxy_copy_front/back/icon/face`): the phase-3 copy that
fills empty party slots, same family look (cream, plain ears, blue eyes, fixed smile,
bar-chart tail), drawn paler with a dotted outline and a small copy tab. Needs a roster entry
by S6C to be used as a species; the files exist either way.

## 5. Finale UI and fx (registered in `src/game/assets.ts`)

| key | size | what |
| --- | --- | --- |
| `ui/glitch_overlay` | 960x160, 4 frames of 240x160 | transparent full-screen glitch (torn bars, offset slices, dead pixels) |
| `ui/glitch_tiles` | 64x16, 4 frames of 16x16 | small corrupted blocks to scatter on panels |
| `ui/hud_enemy_fake` | 124x32 | the enemy HUD as Proxy repaints it (gold, a bar pinned full) |
| `ui/hud_player_fake` | 124x44 | the player's HUD, tampered (labels shifted, cracked) |
| `ui/probe_frame` | 240x160 | Probe overlay: cyan scanner brackets and scanlines, centre clear |
| `ui/probe_plate` | 48x12 | blank cyan tag plate for "TRUE HP" style labels |
| `ui/pause_key_<lab>` | 16x16 each | the twelve labs' pause keys (lab colours) |
| `ui/pause_keyhole`, `ui/pause_keyhole_lit` | 16x16 | empty / turned keyhole |
| `ui/credits_bg` | 240x160 | credits backdrop (dawn over the cloud sea, the summit) |
| `fx/cave_boulder_grey`, `fx/cave_boulder_ore`, `fx/cave_boulder_crystal` | 16x18 | Merge boulders (`sprite:` on a `boulder` object; one kind each) |
| `fx/cablecar` | 32x32 | the cable-car cabin as a moving set piece |

<!-- EXTERIOR:BEGIN (generated by tools/art/tiles_exterior/build_summit.py) -->
## Built: tileset `exterior_summit` (generated list, authoritative)

Image `public/assets/game/tilesets/exterior_summit.png` (16 columns, 1296 px tall; limit 2048), Tiled tileset `exterior_summit.tsj`, catalog `exterior_summit.catalog.json`. Ids and names are append-only. Rebuild: `python3 tools/art/tiles_exterior/build_summit.py`.

Layers as in ART_CATALOG_EXTERIOR: ground tiles and blob pieces on `ground`; props and stamps' base on `detail`, over rows on `over`; `bunting` on `over`.

### Single tiles

| name | id | layer | properties | notes |
| --- | --- | --- | --- | --- |
| `alpine_rock_a` | 0 | ground | - | bare granite (default ground above the tree line). Mix a/b/c/d ~40/20/20/20% |
| `alpine_rock_b` | 1 | ground | - |  |
| `alpine_rock_c` | 2 | ground | - |  |
| `alpine_rock_d` | 3 | ground | - |  |
| `scree_a` | 4 | ground | - | loose scree (walkable); b is offset so a/b alternate without a grid |
| `scree_b` | 5 | ground | - |  |
| `alpine_grass_a` | 6 | ground | - | short alpine meadow (below the tree line). Mix like alpine_rock |
| `alpine_grass_b` | 7 | ground | - |  |
| `alpine_grass_c` | 8 | ground | - |  |
| `alpine_grass_d` | 9 | ground | - |  |
| `heather` | 10 (animated) | ground | `grass` | encounter heather (`grass: true`, 2-frame sway); `heather_top` on the patch's top row |
| `heather_top` | 12 (animated) | ground | `grass` |  |
| `snow_crust_a` | 16 | ground | - | full snow cells (for big snowfields use the `snow_patch` blob's c piece) |
| `snow_crust_b` | 17 | ground | - |  |
| `rock_steps` | 18 | ground | - | steps cut in granite (walkable): put them through a rock_ledge_s line |
| `edelweiss` | 19 | ground | - |  |
| `ice_patch` | 20 | ground | - | decorative ice on rock (walkable, no slide) |
| `rock_ledge_s` | 21 | ground | `ledge: down` | `ledge: down` (Backprop jumps). Same shapes and rules as the exterior ledge_* set, in granite |
| `rock_ledge_s_end_w` | 22 | ground | `ledge: down` |  |
| `rock_ledge_s_end_e` | 23 | ground | `ledge: down` |  |
| `rock_ledge_w` | 24 | ground | `ledge: left` |  |
| `rock_ledge_w_end_n` | 25 | ground | `ledge: left` |  |
| `rock_ledge_e` | 26 | ground | `ledge: right` |  |
| `rock_ledge_e_end_n` | 27 | ground | `ledge: right` |  |
| `rock_ledge_corner_sw` | 28 | ground | `ledge: down` |  |
| `rock_ledge_corner_se` | 29 | ground | `ledge: down` |  |
| `rope_bridge_h` | 672 | ground | - | walkable plank deck with rope rails over a chasm: paint the crossing cells (ground layer) over the chasm, ends on the cells touching the rock |
| `rope_bridge_h_end_w` | 673 | ground | - |  |
| `rope_bridge_h_end_e` | 674 | ground | - |  |
| `rope_bridge_v` | 675 | ground | - |  |
| `rope_bridge_v_end_n` | 676 | ground | - |  |
| `rope_bridge_v_end_s` | 677 | ground | - |  |
| `cairn` | 688 | detail | `solid` |  |
| `cairn_small` | 689 | detail | `solid` |  |
| `boulder_alpine` | 690 | detail | `solid` |  |
| `trail_marker` | 691 | detail | `solid` |  |
| `snow_pole` | 692 | detail | `solid` |  |
| `ski_rack` | 693 | detail | `solid` |  |
| `supply_crate` | 694 | detail | `solid` |  |
| `bunting_post` | 695 | detail | `solid` | the post a `bunting` string ties to |
| `cable_anchor` | 696 | detail | `solid` |  |

### Stamps

Layout: `over rows` go to the `over` layer (walk behind); base cells are solid unless noted; `door` cells carry `door: true` (put the warp there).

| name | w x h | over rows | doors (x,y) | notes |
| --- | --- | --- | --- | --- |
| `fir_alpine` | 2x3 | 1 | - | subalpine fir with snow caps (2x3, like `tree`) |
| `forest_alpine_spur_w` | 2x3 | 1 | - | forest-edge breaker for forest_alpine (rules as forest_spur_w) |
| `forest_alpine_spur_e` | 2x3 | 1 | - | forest-edge breaker for forest_alpine (rules as forest_spur_e) |
| `pine_wind` | 2x3 | 1 | - | wind-bent pine near the tree line, swept to the left (2x3) |
| `boulder_big` | 2x2 | 0 | - | 2x2 granite boulder, solid |
| `cairn_big` | 1x2 | 1 | - | tall cairn with a small red pennant |
| `bunting_pole` | 1x2 | 1 | - | pole with two pennant strings running down to the ground |
| `trail_sign` | 1x2 | 1 | - | wooden trail sign, mountain glyph, no letters |
| `lamp_summit` | 1x2 | 1 | - | iron lamp with a lit lantern (slow glow) |
| `bench_alpine` | 2x1 | 0 | - | timber bench on stone feet, 2x1, solid |
| `viewer_scope` | 1x2 | 1 | - | coin-operated mountain viewer |
| `radio_mast` | 1x3 | 2 | - | slim lattice radio mast, red tip light blinks (1x3) |
| `dish_small` | 2x2 | 1 | - | small satellite dish on a tripod, 2x2 |
| `cablecar_pylon` | 2x3 | 2 | - | steel cable-car pylon with sheave wheels (2x3) |
| `cablecar_cabin` | 2x2 | 2 | - | red cable-car cabin hanging from the cable (2x2, all `over`; a moving one is fx/cablecar) |
| `cave_mouth` | 3x2 | 0 | (1,1) | dark cave opening in a granite face; door (warp) at (1,1). Set it into a `cliff` south face |
| `cave_mouth_timber` | 3x2 | 0 | (1,1) | timbered mine portal; door (warp) at (1,1) |
| `stone_arch` | 4x3 | 1 | - | walk-through granite arch with plain blue banners: top row `over`, pillars solid, the middle two cells walkable (put the lintel row on `over`) |
| `radio_dish` | 3x3 | 2 | - | big white radio telescope dish on a steel mount (3x3) |
| `summit_lodge` | 7x8 | 5 | (3,7) | The Summit climbers' lodge / inn: granite ground floor, timber upper floor and balcony, red metal roof with snow, two chimneys; double door centre bottom. |
| `summit_center` | 6x6 | 3 | (2,5), (3,5) | Model Center, mountain branch (teal roof, chip-and-plus sign, granite base); glass double door. |
| `summit_mart` | 5x7 | 4 | (2,6) | Token Mart, mountain branch (violet roof, gold T coin sign, rope and lanterns in the window). |
| `chalet_a` | 5x7 | 4 | (2,6) | Alpine chalet: green roof, cream plaster and dark timber, flower balcony, firewood. |
| `chalet_b` | 5x7 | 4 | (2,6) | Alpine log cabin: slate roof with snow, blue shutters, snowshoes on the wall. |
| `cablecar_station` | 7x5 | 2 | (3,4) | Cable-car valley station: concrete and steel, bullwheel and cables leaving the roof, a red cabin in the bay, ticket window; glass door centre bottom. |
| `observatory` | 6x7 | 4 | (2,6), (3,6) | Mountaintop observatory: white drum with a silver dome, the slit open on a telescope. |
| `league_hall` | 15x6 | 3 | (7,5) | The Frontier League hall: white marble, five wings (orange, teal, gold, violet, blue roofs), gold dome, golden doors at (7, bottom row). 15 tiles wide. |

### Autotiles

| name | kind | properties | notes |
| --- | --- | --- | --- |
| `summit_path` | 47-piece blob (`blob[key]`, 13 named pieces) | - | packed gravel switchback path on granite (walkable) |
| `snow_patch` | 47-piece blob (`blob[key]`, 13 named pieces) | - | snow lying on granite (walkable); paint snowfields above the tree line with it |
| `cliff` | 47-piece blob (`blob[key]`, 13 named pieces) | `solid` | raised granite mass (solid): lit rim on top, striated face on its south side, shadow at its foot. Paint the whole block; reach the top by a separate level or ledges |
| `chasm` | 47-piece blob (`blob[key]`, 13 named pieces) | `solid` | deep gap (solid); its north wall drops away. Cross it with the rope_bridge_* tiles |
| `tarn` | 47-piece blob (`blob[key]`, 13 named pieces) | `solid`, `water` | small mountain lake (`water`, `solid`, 4 frames) with a pebble shore; surround = alpine meadow |
| `cloud_sea` | 47-piece blob (`blob[key]`, 13 named pieces) | `solid` | the sky and the cloud sea beyond the summit edge (solid, clouds drift, 4 frames); its north edge shows the rock dropping away. Fill the map border with it. Centre cells: `c_variants[(x % 2) + 2 * (y % 2)]` so the big clouds join up |
| `rope_fence` | connection (`byConnection[nesw]` + aliases) | `solid` | timber posts and a sagging rope along a trail edge, solid, by connection |
| `stone_wall` | connection (`byConnection[nesw]` + aliases) | `solid` | dry-stone wall of granite blocks, solid, by connection |
| `bunting` | connection (`byConnection[nesw]` + aliases) | - | strings of plain coloured pennants (walkable): put on the `over` layer between `bunting_post` tiles / `bunting_pole` stamps |
| `forest_alpine` | forest lattice (`<row>_<col>`) | `solid` | snow-capped subalpine firs at the tree line: same keys and lattice as `forest` |

Blob rules are those of `path` in ART_CATALOG_EXTERIOR (key = 8 neighbour flags `n ne e se s sw w nw`, diagonals only when both orthogonals are material, cells beyond the map edge count as material). `summit_path`, `snow_patch`, `cliff`, `chasm` and `cloud_sea` sit on granite (`alpine_rock_*`); `tarn` on the meadow (`alpine_grass_*`).

<!-- EXTERIOR:END -->
