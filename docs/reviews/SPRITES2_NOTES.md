
## SPR-A: overworld characters (chars/*)

**Changed.** Every person sheet is rebuilt on one construction standard: `tools/art/sprites/folk.py` (renderer, rules in its docstring), `folk_hair.py` (30 hair and hat styles, each hand-shaded for 3 directions) and `folk_cast.py` (92 sheets: cast, outfit details, `build()`). `chars.build()` now calls `folk_cast.build()`; `people.py` stays as the v1 reference. Frame size, layout, frame counts and the feet line (shoe y20, ground y21) are unchanged, so no loader or map changed.
- Standard: 16x24 frame, head 12x10 px for everyone (about half the figure, as in the reference), 2x1 eyes at x5/x10 plus a mouth, three heights (adult 21 px, short adult 20, kid 19), four builds (slim, regular, broad, stout), coat lengths (none / short / long), dress / skirt / shorts. Arms 2 px with hands, legs 2-3 px, 4 px shoes.
- Colour: each material is generated as base + hue-shifted shadow (cooler) + highlight (warmer) + its own outline tone; the outline is coloured per material (hair, skin, cloth), near-black only under the shoes and in the pupils. At most 15 colours per sheet, enforced by a CIELAB merge that never merges away the hair, skin, top or eye colours. Top-left light.
- Walk: legs alternate (lifted foot up 1 px), arms swing against the legs, the head sinks 1 px on contact frames; side views scissor 2 px. `player_run` has a 3 px stride, pumping arms and a forward lean. Checked in game: no sliding, no popping (`sprites2/a_ingame_07_walk_strip.png`). The engine uses the stand frame as both idle and passing pose (Actor.column), so there is no separate idle frame to make different.
- Named characters follow their battle portraits: hair, glasses, coat and shirt colours (Yilong's maroon bomber, Karpathy's lab coat and glasses over a green shirt, Hinton's navy coat and grey scarf, Vaswani's green coat and beard, Li's crimson coat, etc.).
- The 23 townspeople from the 2026-11-29 pass are ported (rebuilt on v2, not copied) and registered in `CHAR_IDS` (src/game/assets.ts). Generic bodies whose silhouettes were identical were split (man/jacket/norm, vc/man_c, mover/guard).
- Proxy, Proxy poses and the HalluciHound keep their drawings; their near-black outline is recoloured per material and the palette capped at 15.
- Old sheets: `tools/art/sprites/archive/chars/`. Review sheets: `docs/reviews/sprites2/a_chars_01..16.png` (before | after, 4x), in-game: `a_ingame_01_soma`, `02_menlo`, `03_gym1`, `04_toronto_snow`, `05_seattle_rain`, `06_interior_center`, `07_walk_strip`.

**Kept and why.** The ASCII-era v1 cast definitions (colours, roles) are kept as the design brief for each character; mascot.py / mascot_poses.py / the hound drawing were not redrawn (they read well and are story props); people.py stays for comparison.

**Ten weakest remaining (honest).**
1. hallucihound: v1 drawing; no readable face from the front, glitch pixels float outside the body by design.
2. proxy / proxy_poses: v1 drawing; the 15-colour cap flattened the fur shading a little.
3. sensei_cmp: the hakama is drawn as a dress and the side-view beard is a wedge.
4. leader_rumelhart, leader_shannon, woman_d ('wavy'): the hair highlights are blotchy.
5. rival: the visor reads as a sweatband from the front (no brim projection).
6. All side views: the near arm is the shirt colour on the shirt, so it only reads by its shadow edge.
7. tess: the tablet is a dark box.
8. stealth ('hood'): the front of the hood is muddy.
9. woman_e, techie, commuter_f: the diagonal bag strap is noisy on a light shirt.
10. Kids (boy, girl, trainer_m/f, kid_scientist, ninja_student): the 3-row torso is stubby. Front-walk arm swing is only 1 px.

**Needs another session (maps, not edited here).** Reassign these NPC placements in `tools/maps/*.py` so that no two people on one screen share a body. Entries marked "has its own sprite" name an NPC that already has a dedicated sheet but uses a generic one (for example `mv_kaiming` uses `scholar`, `ml_intern` uses `woman`, `hv_mover` uses `man`):
```
_kit:
  clerk "" (55,32) kit.tamper -> intern
bay_crossing:
  hiker "bay_fisher_c" (74,18) bay.fisher_c -> angler
caltrain_line:
  commuter "cal_dev" (27,24) cal.dev -> jacket
  man "cal_signal" (22,38) cal.signal_worker -> man_b
campus_wing:
  man "cw_coach" (3,8) campus.coach -> coach  (has its own sprite)
cascade_pass:
  hiker "cp_marisol" (39,52) cp.marisol -> angler
  guard "cp_guard" (91,7) cp.gate_guard -> coach
cdc_network:
  commuter_f "cd_priti" (14,9) net.engineer -> engineer  (has its own sprite)
el_camino:
  elder "ec_librarian" (10,69) ec.seed_librarian -> elder_b
gym2_dice:
  trainer_m "g2_ed_side" (11,10) gym2.ed -> boy_b
gym2_smooth:
  trainer_f "g2_ada_side" (13,6) gym2.ada -> girl_c
gym4_lobby:
  scholar "g4_kaiming" (5,6) gym4.guide -> kaiming  (has its own sprite)
highway_401:
  hiker "h401_trucker_b" (112,22) h401.trucker_b -> mover
  man "h401_plough_driver" (66,32) h401.plough_driver -> man_b
  engineer "h401_sal" (41,27) h401.sal -> coach
  trainer_f "h401_petra" (46,14) h401.petra -> girl_c
  elder "h401_walt" (36,37) h401.walt -> elder_b
  woman "h401_marie" (44,41) h401.marie -> woman_b
  elder "h401_beaulieu" (13,12) h401.beaulieu -> grandma
  hiker "h401_warden" (21,28) h401.warden -> angler
lake_crossing:
  hiker "lk_coach" (8,20) lk.coach -> coach  (has its own sprite)
  ace_m "lk_ezra" (49,25)  -> (any unused body)
  woman "lk_lorna" (30,5)  -> woman_b
  hiker "lk_ranger" (54,13) lk.ranger -> angler
menlo_house_b:
  woman "hb_engineer" (7,4) menlo.hb_engineer -> engineer  (has its own sprite)
menlo_park:
  techie "ml_jogger" (12,18) menlo.jogger -> jogger  (has its own sprite)
  woman "ml_intern" (34,13) menlo.intern -> intern  (has its own sprite)
  elder "ml_elder" (13,31) menlo.lane_elder -> elder_b
  man "ml_gym_note" (30,31) menlo.gym_note -> man_b
mountain_view:
  ace_m "mv_jogger" (9,17) mv.jogger -> jogger  (has its own sprite)
  commuter_f "mv_commuter" (13,22) mv.commuter -> commuter  (has its own sprite)
  techie "mv_coder" (31,34) mv.coder -> techie_b
  scholar "mv_kaiming" (30,21) mv.kaiming_out -> kaiming  (has its own sprite)
mv_goclub:
overworld:
  man "hv_mover" (19,97) hayes.mover -> mover  (has its own sprite)
  elder "rt_elder" (28,50) route.angler -> angler  (has its own sprite)
  techie "rt_techie" (17,61) route.grass_researcher -> techie_b
  girl "rt_girl" (25,83) route.picnic_girl -> girl_b
  man "rt_hiker" (31,57) route.hiker -> hiker  (has its own sprite)
  man "sn_guard" (22,10) soma.guard -> guard  (has its own sprite)
  girl "sn_girl" (16,19) soma.girl -> girl_c
  techie "sn_techie" (22,14) soma.techie -> techie_f
  woman "sn_woman" (26,21) soma.woman -> woman_b
  elder "sn_elder" (16,24) soma.elder -> elder_b
  man "sn_man" (14,27) soma.man -> man_b
  boy "sn_boy" (21,31) soma.boy -> boy_b
  woman "egg_barista" (24,96) egg.barista -> barista  (has its own sprite)
  techie "egg_queue1" (25,98) egg.queue1 -> stealth
  man "egg_queue2" (26,98) egg.queue2 -> man_c
  man "egg_founder" (11,100) egg.pigeon_pitch -> founder  (has its own sprite)
  man "egg_vc" (17,17) egg.vc_vest -> man_d
  woman "egg_vc2" (16,17) egg.vc_circle -> woman_c
  techie "egg_stealth" (24,26) egg.stealth -> stealth  (has its own sprite)
  boy "egg_busker" (23,21) egg.busker -> busker  (has its own sprite)
  man "cameo_dario" (20,17) egg.dario -> man_e
  techie "cameo_sam" (28,19) egg.sam -> (any unused body)
  man "cameo_jensen" (32,27) egg.jensen -> jacket
  guard "sn_gate_guard2" (35,32) soma.platform_guard -> coach
pa_garage:
  techie "gg_founder_b" (6,4) pa.garage_b -> founder  (has its own sprite)
palo_alto:
  man "pa_gym_note" (30,30) pa.gym_note -> man_b
  engineer "pa_tess" (22,27) pa.tess -> mover
redmond:
  ace_f "rd_lena" (16,21)  -> jogger
  trainer_m "rd_jogger" (26,33) rd.jogger -> jogger  (has its own sprite)
  hiker "rd_trailer" (20,6) rd.trail_hiker -> angler
  elder "rd_grandpa" (31,37) rd.grandpa -> elder_b
  techie "rd_intern" (30,22) rd.intern -> intern  (has its own sprite)
sea_startup:
  techie "st_intern" (10,4) sea.startup_intern -> intern  (has its own sprite)
sea_terminal:
  commuter_f "tm_commuter" (4,6) sea.terminal_commuter -> commuter  (has its own sprite)
seattle:
  hiker "sea_fishmonger" (15,26) sea.fishmonger -> angler
  man "sea_umbrella" (25,12) sea.umbrella_man -> man_b
  elder "sea_gull_man" (20,50) sea.gull_feeder -> elder_b
  ace_f "sea_jogger" (9,30) sea.jogger -> jogger  (has its own sprite)
  hiker "sea_t_fisher" (5,23)  -> mover
  barista "sea_t_barista" (26,29)  -> woman_b
  hiker "sea_t_hiker" (46,11)  -> (any unused body)
sfo_terminal:
  woman "st_queue_b" (20,10) sfo.queue_b -> woman_b
to_path:
  techie "ph_commuter_b" (27,9) ph.commuter_b -> commuter  (has its own sprite)
toronto:
  ace_m "to_jogger" (26,11) to.jogger -> jogger  (has its own sprite)
  hiker "to_coach" (33,26) to.coach -> coach  (has its own sprite)
waterloo:
  guard "wl_officer" (24,22) wl.officer -> coach
  guard "wl_officer_aside" (24,21) wl.officer -> jacket
  ace_m "wl_jogger" (29,22) wl.jogger -> jogger  (has its own sprite)
  woman "wl_farmer" (35,42) wl.market_farmer -> woman_b
wl_conference:
  engineer "pm_tess_lobby" (13,13) pm.tess_lobby -> mover
yard_office:
  woman "yd_engineer" (11,9) yard.engineer -> engineer  (has its own sprite)
yard_shed:
  engineer "yd_clerk" (13,9) yard.clerk -> clerk  (has its own sprite)
```

## SPR-B: battle trainers, intro portraits, the player's back sprite

Scope: all 39 human battle files in `public/assets/game/sprites/battle/` (37 `*_front.png`, of which
`player_front` and `prof_front` are the 64x96 intro portraits, plus `trainer_back.png`, 4 frames).
Proxy uses its creature sprite (not in scope). File names, sizes, frame counts and feet rows are
unchanged; `npx tsc --noEmit` is clean.

**Construction standard** (one hand for everyone): about 4 heads tall, feet on the bottom row,
adults 60 px tall (the teen dojo student 54, the kid scientist 50), shoulders and a wide planted
stance, shoes 5-7 px, arms held clear of the torso, an active pose with a prop. <= 15 colours,
1-px outline tinted by the material it borders (shared 3 outline tones + one ink kept for overlaps
and ground contact), top-left light, no speckle. Faces are hand-placed at native size: 2x2 eyes with
a highlight, brows in the hair colour, a nose shade and a mouth (`trainers2.face`).

**Pipeline**: `tools/art/sprites/trainers2_gen.py` generated one source per character with a shared
construction prompt, the old sprite as an identity reference and the accepted new trainer_m as the
style anchor (`tools/art/gen/raw/spr2_*.png`). `tools/art/sprites/trainers2.py` reduces, cleans and
caps them; `trainers2_edits.py` holds the per-sprite hand pixels (faces, hands, the game's
gold/teal orb instead of a generic ball, Rumelhart's chalk arrows, Shannon's unicycle wheel and
balls, Howard's hair). It runs in `build.py` after the pinned copies, reads the pre-pass originals
from `tools/art/sprites/archive/`, and re-pins every result, so a full rebuild is idempotent.

**Redrawn (32)**: player_front (hair now dark navy like the overworld player), trainer_back,
yilong (broad, wide stance, big shoes, readable face, lighter jacket), trainer_m/f, all eight
leaders (Rumelhart chalk + chain-rule slate, Shannon juggling on a unicycle, Bengio book, Ioffe
balancing equal blocks, Hinton in a dojo gi, van den Oord tuning fork, Vaswani spotlight beam,
Sennrich letterpress block + composing stick), Radford scroll, Howard wrench, Li camera, Russell
textbook, Turing paper tape, Director Norm chart tablet, Admin Tally fan, Admin Margin clipboard +
watch, both grunts, ace m/f, scholar, engineer (cable coil), kid scientist, ninja student, hiker,
commuter. Each was judged side by side with its archived original at 4x; every real person keeps
hair, glasses and outfit colours and reads friendly.

**Cleaned, not redrawn (6)**: `karpathy_front` and `prof_front` (clean-only by the owner's pin;
palette, tinted outline, de-speckle; Karpathy also got a 2-px wider stance and bigger shoes).
`rival_front`, `kaiming_front`, `sensei_cmp_front`, `tess_front`: no trainer or scene uses them
(rival_front is only preloaded), so they were cleaned and left for whoever wires them in.
`leader_rumelhart_front` / `leader_shannon_front` are aliases and match their redrawn files.

**Sheets** (`docs/reviews/sprites2/`): `spr_b_1_leaders_rival.png`, `spr_b_2_league_villains.png`,
`spr_b_3_trainer_classes.png`, `spr_b_4_intro_portraits.png`, `spr_b_5_player_back.png` (before |
after at 4x, labelled REDRAWN / CLEANED), `spr_b_6_lineup_1x_at3x.png` (every opponent and the back
sheet at 1x, scaled 3x), in game at 3x: `spr_b_ingame_1_rival_yilong.png`,
`spr_b_ingame_2_hinton_dojo.png`, `spr_b_ingame_3_shannon_unicycle.png`,
`spr_b_ingame_4_champion_karpathy.png`, `spr_b_ingame_5_player_throw_windup.png`,
`spr_b_ingame_6_intro_portraits.png`.

**Ten weakest remaining (honest)**:
1. `karpathy_front`: clean-only, so still the old slim 5.5-head build with small feet; next to the
   redrawn cast in the champion fight he reads as a different artist. Needs the owner's OK to redraw.
2. `prof_front`: same old build (intro only, beside the redrawn player portrait).
3. `shannon_front`: on the unicycle the figure is small, the face busy, the wheel spokes crude.
4. `howard_front`: the blond hair merged into the skin in reduction and was repainted by hand; it
   reads a little like a cap.
5. `vaswani_front`: the beard is an ink mass; the face is small for the coat.
6. `vandenoord_front`: hand cupped to the ear crowds the face; beard/hair edges noisy.
7. `trainer_back`: the in-hand orb is 6 px and the follow-through hand is an ink lump.
8. `hiker_front`: face mostly beard; eyes small.
9. `sennrich_front`: the type block and composing stick are dark lumps at 1x.
10. Faces in general come from one template (2x2 eyes, small smile): readable, but expressions are
    samey, and some generated interior ink lines are still heavier than the references'.

## SPR-C1: creatures, roster species 0-53 (claude_fable ... batchnorm)

Sheets: `docs/reviews/sprites2/c1_mons_01..09.png` (BEFORE/AFTER front, back, icon at 4x, route
in the label), `c1_starter_lines.png` (the three starter lines, fronts over backs),
`c1_ingame_01..06_*.png` (battle at 1x framebuffer upscaled 3x: front as the foe on the enemy
pad, back as the player's). Build: `python3 tools/art/sprites/mons_c1.py` (also called from
build.py after icons), shared clean-up in `tools/art/sprites/clean2.py`, sheets with
`review_spr_c1.py`. Every replaced PNG is in `tools/art/sprites/archive/`.

**What changed.** All 54 species: <=15 colours per sprite (was 16-33), hard alpha, silhouette
spurs/notches/islands removed, the near-black reduction outline rebuilt as a 1-px COLOURED
outline (a darker, cooler tone of the bordering material; darker only where the feet touch the
ground; back sprites are not outlined along the bottom crop), doubled black ink next to the edge
lifted to a tinted dark, interior speckle removed (dark 1-px lines such as eyes kept).

- Redrawn (21): `claude_fable`, `claude_haiku`, `claude_sonnet`, `claude_opus`, `gpt_5_5`,
  `gpt_5_5_thinking`, `gpt_5_5_xhigh`, `glm`, `glm_plus`, `glm_max`, `mistral_medium`,
  `mistral_large`, `gemini_pro`, `deepseek_flash`, `deepseek_pro`, `kimi`, `command_a`, `grok`,
  `grok_heavy`, `mlp`, `transformer_base`. New sources (`tools/art/gen/raw/c1_<id>_{front,back}.png`)
  were generated with a prompt written for 64 px sprites (big shapes, 3-tone flat colours, coloured
  outline, no fur strokes), each with the old art and the neighbouring stage as references so the
  identity and the line stay; backs were generated from the new front (true rear views), scaled
  larger and cropped by the bottom edge. Each was accepted only after a 4x side-by-side with the old
  sprite. The starter lines now read as one family: black/cream/gold/orange fox-kirin
  (Fable -> Sonnet -> tortoise-kirin Opus, Haiku the amber lynx road in), teal/cream fox-dragon
  (5.5 -> Thinking -> winged xhigh), indigo/jade/violet kirin (GLM -> qilin Plus -> three-headed
  Max). First forms are drawn smaller than finals. Faces: hand-placed eye/face pixels on Fable,
  Sonnet, Opus, GLM Plus, GLM Max; halo coins of Thinking/xhigh recoloured gold.
- Cleaned (33): the rest. Their designs were sound; the clean pass is a modest but real step
  (palette, outline colour, speckle), not a redraw.
- Rejected redraws (generated, old kept): `adam` (still noisy), `qwen_max` (long body tangles at
  64 px). Generated but unused: `c1_adamw_front`.
- Icons and party faces are cut from these fronts by SPR-C2's faces.py; mons_c1.HEAD_C1 gives it
  the head centres of the redrawn fronts (faces.py reads that table).

Battle check (in-game shots): fronts sit on the enemy pad with feet at y=61 (no floaters); backs
fill the player slot and are cut by the text box as intended. Small first forms (GLM, Fable) are
visibly smaller than their finals, as wanted.

**Ten weakest remaining (C1 half), honestly:**
1. `glm_max`: three heads read as one dark indigo mass at 1x; busy crystal scales.
2. `adam`: brown armour plates are noise; the regen was no better.
3. `qwen_max`: thin tangled S-body, tiny head.
4. `mlp`: redrawn, readable central beetle, but the threads/small beetles are still noisy.
5. `gemini_pro`: the twin faces are 2-3 px; reads as a crystal shape more than two creatures.
6. `sigmoid`: low and thin; the back is a near copy of the front (side view), not a rear view.
7. `adamw`: same plate noise as adam, thin limbs.
8. `gpt_5_5_xhigh`: wings and body share teal tones; the face is small without hand eyes.
9. `grok` / `grok_heavy`: dark plumage clusters still speckled; eyes small.
10. Clean-route set-1 sprites (`gemma_4`, `gpt_5_4_mini`, `gemini_flash`) keep their painted
    interior shading: within 15 colours now, but softer clusters than the redrawn ones.
