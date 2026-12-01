
## SPR-A: overworld characters (chars/*) and map set pieces (fx vehicles)

**Round 4: the hybrid the critic recommended.** I kept the round-3 renderer and everything it gained: body variants, costumes, props, the palette rule, the walk cycle, margins, back/side detail, eye-whites on darker skin and the silhouette check. Adults went back to adult proportions; only the young cast keeps the big head. Code is in `tools/art/sprites/`: `folk.py`, `folk_hair.py` (redrawn for the 8-row adult head; `expand()` derives the hero and kid heads from the same templates), `folk_cast.py` (`check_acceptance()`), `mascot.py`, `mascot_poses.py`, `chars.py`. Frame size, layout, counts and the shoe row are unchanged; tsc passes.

**Construction (16x24, shoes on row 20, row 0 and columns 0/1/14/15 always empty)**
| class | who | head (crown to chin) | torso | legs + shoe | figure rows | head:height |
|---|---|---|---|---|---|---|
| adult | all researchers, leaders, League, villains, townsfolk | 8 rows on a 10-px skull, hair max x2..13, no ears outside the outline, hair over the top 3 rows, at most 2 rows of forehead, 1x2 eyes on head rows 5-6 at x5 / x10, no cheek dots | 6 (tall 5, small/elder 5) | 4 + 1 (tall 5 + 1) | 19 (small/elder 18; the elder's body sits 1 px behind the head in profile) | 0.42-0.44 |
| hero/teen | player, player_run, rival, yilong, ace m/f, trainer m/f, ninja student, grunts, intern, jogger | 10 rows: hair 5, face 5; eyes on head rows 7-8 | 5 | 3 + 1 | 19 | 0.53 |
| kid | boy, girl, kid scientist, boy_b/c, girl_b/c | 9 rows: hair 4, face 5 | 4 | 2 + 1 | 16 | 0.56 |

Hero heads are 10 rows, not the 11 in the brief: an 11-row head would put the crown on row 1 and its outline on row 0, breaking the empty-row-0 rule. At 10/19 the ratio is 0.53, inside 0.52-0.60. For the same reason, tall adults have the same crown row as regular adults and get their height from 5-row legs and a 5-row torso.

**Acceptance check** (`folk_cast.check_acceptance()`, printed and enforced on every build):
- head:height is 0.42-0.44 for all 69 adults, 0.53 for all 12 heroes and 0.56 for all 7 kids;
- **87 distinct front silhouettes of 91 sheets** (`player_run` = player);
- no two named characters alike. The only shared front silhouettes left are generic/named or generic pairs: cameo_demis/man, labhead_b/man_d, cameo_sam/techie_b.

Measured with the critic's `measure.py`:
- stray single pixels: median 18 per sheet, at most 80 on every person (a `declutter()` pass merges lone pixels into their cluster, sparing eyes and eye-whites). The hound has 139, Proxy 222 and Proxy poses 210; the critic's rule excludes those.
- nothing touches the top row on any sheet, and no person touches the side columns.
- outer outline: a dark tint of each material in luma 28-48, never pure black (`_outline_tone`); pure black only for the ground line under the shoes.
- at most 15 colours and no semi-transparent pixels on every sheet.

**Map sheets changed to match the battle sprites**
- engineer: dark-brown skin, orange hard hat.
- male grunt: medium-brown skin (the Vaswani ramp), gold headband.
- trainer_f: long dark braids, mint rain jacket over a mustard top, denim overall shorts, no hat.
- ninja student: topknot, teal jacket, yellow belt, maroon trousers.
- ace_f: navy track jacket with white sleeve stripes, long blond hair, hairband.
- van den Oord: orange headphones, short blond beard.
- Margin: dark low bun with a side fringe, black headset with mic, long maroon coat.
- Hinton: long navy garment worn as a gi, with a black belt.
- Rumelhart: proper parted ash hair.
- Howard: short sandy hair receding at the temples, full sides and back, clear glasses. Neither he nor Rumelhart is a bald dome any more.

**HalluciHound:** 2 px narrower with a 1-px margin each side; its darkest fur is lifted one step to violet slate; three glitch dashes per frame.

**Proxy / Proxy poses (final, matched to the finished creature design `mons/proxy_mascot_front.png`):** one clean round cream body (no tufts), plain cream round ears, big glossy blue eyes, the small fixed smile, no cheek dots, and a tail that is a rising bar chart of three sky-blue bars standing beside the body (`mascot.bars()`), all inside the frame margins. The old gold star, patches and ear tips are gone, the outline is a warm brown, and the cleaning cloth in the polish poses was moved inside the margin. Frame layout, count and anchors are unchanged. Stray pixels: proxy 51, proxy_poses 32 (was 222 / 210); no side or top touches. Review files: `a_proxy_before_after.png` and `a_ingame_11_proxy_expo.png` (Proxy on its pedestal at the Mountain View expo; the campus lobby placement is hidden by a story flag at a fresh start).

**Ten weakest remaining (honest)**
1. Proxy's bar-chart tail is only 3 px wide at 16 px and reads as a small blue step block beside the body.
2. The hound is still a dark quadruped with floating glitch dashes.
3. Hero heads are 10 rows, not 11 (see the construction note).
4. Glasses read as a light band on the 10-px face.
5. Tall adults are only longer in the legs, not taller overall.
6. Three generic/named silhouette pairs remain.
7. Kid hats grow taller with the head (boy's cap).
8. Beards in side view are blocky.
9. The stealth hood is still mostly dark.
10. Vehicles were only cleaned.

**Review files** (`docs/reviews/sprites2/`):
- `a_chars_01.png` to `a_chars_16.png`: before | after at 4x.
- `a_threeway_named_1.png` to `a_threeway_named_3.png`: reference cell | original | new, for the named cast at 4x.
- `a_vehicles_3x.png`.
- In-game: `a_ingame_01_soma.png` to `a_ingame_06_interior_center.png`, `a_ingame_07_walk_strip.png`, `a_ingame_08_crowd_4x.png`, `a_ingame_09_seattle_crowd_4x.png`, and the new `a_ingame_10_seattle_crowd_3x.png` (adults, teens and a kid on one screen).

**Needs another session**
- Creature artist / SPR-B: the new Proxy design (then I rebuild the map sheets).
- Maps: reassign these NPC placements in `tools/maps/*.py` so that no two people on one screen share a body; Hayes Valley still shows `man` three times. "Has its own sprite" marks an NPC that already has a dedicated sheet but uses a generic one.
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

## SPR-C2: creatures 54-106 (layernorm ... proxy_ascendant), menu portraits and icons for the whole roster, UI frames, fx and item icons

**Audit (before).** All 53 fronts and backs were shrunken paintings: 13-31 colours (most 20-28), a near-black ink ring, speckle from fur strokes, faces lost in the reduction (Boltzmann Machine, Softmax, LeNet, Transformer had no readable face), and four mirrored or wrong backs (AGI, HalluciHound, Proxy ascendant had no true back view). AGI's lilac twin-tailed fox read too close to an existing monster-game creature.

**Changed (creatures).** `tools/art/sprites/mons_c2.py` (runs in `build.py` after mons2 / mons_c1) rebuilds every species 54-end: re-reduction with per-species settings, the shared `clean2.clean` pass (hard alpha, <= 15 colours, coloured outline, despeckle, black lift), an extra despeckle, a light-coat filter that removes dark 1-px fur strokes while keeping coloured rune marks and the face (`fur()`), and hand-placed pixels (`eye`, `px`, `fill`, `swap`, `grid`, `tint_grey_edges` ops). Every front and back now has <= 15 colours, a coloured outline (slate blue around white fur instead of grey or black), no semi-transparent pixels and no orphan specks. Originals: `tools/art/sprites/archive/<id>_{front,back,icon}.png`.
- Redesigned from new generations written for 64px sprites (`tools/art/gen/raw/mon2_<id>_*.png`, prompts in the session notes): **Transformer** (one noble head plus a fan of seven lens-eyed heads, wings spread, gold core and residual stripe; true back), **LeNet** (snow lynx with three bold numeral stripes, forehead grid, ice mantle; face hand-placed; true back), **AlphaGo** (crane with a readable Go-board wing and a gold stone in the beak; true back), **AGI** (new original design: a soft floating pearl creature inside an open ring of gold runes; replaces the fox that resembled an existing creature), **AlexNet** (roaring twin-tailed lion; hand-drawn 14x13 face), **Softmax**, **Boltzmann Machine**, **LoRA** (same creatures redrawn simpler; faces hand-placed).
- New true back views for **HalluciHound** and **Proxy (ascendant)** (fronts kept).
- Cleaned in place (design kept): the other 43. Notable hand work: HalluciHound's near-black body lifted to a slate-violet ramp with a crimson eye; the Proxy line's fur strokes removed with the faces and medals protected; Capsule, Char-RNN, Dropout, ULMFiT, Quantizer, Constitution de-streaked; Constitution's eye placed.
- Review sheets: `docs/reviews/sprites2/c2_mons_01..09.png` (before | after: front, back, 16px icon at 4x, colour counts).

**Changed (menus, whole roster).** `tools/art/sprites/faces.py` (ported from the 2026-11-29 pass and extended) writes `mons/<id>_face.png` (22x22) and replaces `mons/<id>_icon.png` (32x16, two frames) for all 107 species: both are 1:1 head windows of the final front (no resampling) cut down to <= 8 colours. The PromptDex list, the storage box, the nickname prompt and the overworld use the new icons with no code change; the party menu shows the 22px portrait in a tinted well. Head centres were checked on every front and corrected for 15 species. `build.py` runs faces.py after every front step, so it follows SPR-C1's latest fronts. Sheets: `c2_menu_icons_1.png` (species 0-53), `c2_menu_icons_2.png` (54-106): old icon | new icon | portrait.

**Changed (UI).**
- Dialogue frame (`ui/frame_dialog`, `tools/art/sprites/ui.py`): the 4-ring frame is now a 2px border (navy line, mid-blue line, paper with a 1px inner shadow). It is the same 24x24 / 8px 9-slice, so text positions, the 2-line box and the wrap width (`DialogBox.textWidth`) are unchanged; textlint: 8658 pages, 0 problems.
- Speaker name plate: a slim tab (`ui/frame_plate`, 4px 9-slice, 16px tall, 1px navy line) on the box's top edge replaces a second full dialogue frame (`DialogBox.setPlate`, `Window` gained a `slice` argument).
- Party menu (`PartyScreen.ts`): portrait well, names with the lighter `drop` shadow (the `full` shadow made them look oversized), long names condensed with `fitLabel` instead of running into "Lv", and a small cursor (`ui/cursor_party`) beside the selected row so selection does not rely on colour alone.
- Item icons (`itemIcons.ts`): the outline is now a dark, cooler tone of each item's own colour instead of one near-black, and the ramp is hue-shifted (navy shadow, warm cream highlight). Held-item tag outlined in dark gold.
- fx (`fx.py` `overhaul2`): emotes, ground item ball, satchel and both orb sheets get the coloured outline and hard alpha (soft ground shadows under the item ball and satchel removed). `fx/shadow` keeps its intended translucency. Vehicles (ferry, freighter, plane, train) belong to the tile builders and were not touched.
- Sheets: `c2_ui_1_party_before_after.png`, `c2_ui_2_dialog_before_after.png`, `c2_ui_3_dex_before_after.png`, `c2_ui_4_storage_before_after.png`, `c2_ui_5_bag_item_icon.png`, `c2_fx_before_after.png`. In game (1x framebuffer at 3x): `c2_ingame_1_battle_transformer.png`, `c2_ingame_2_battle_alexnet_vs_boltzmann.png`, `c2_ingame_3_battle_proxy_ascendant_vs_lenet.png`, `c2_ingame_4_party_legendaries.png`.

**Kept and why.** Perceptron Mk I: a redraw came back just as busy, so the old design is cleaned only (it also has to stay the visible ancestor of SPR-C1's Perceptron). LoRA keeps its old back because the new back generation was not a back view. The vehicle and gull fx are outside this category.

**Ten weakest remaining (honest).**
1. perceptron_mk1: cluttered wing cases and a near-human face; least legendary-looking of the six.
2. Menu icons are 1:1 head crops, not silhouettes drawn at 16px. About 15 of 107 still read poorly at 16px (kimi, deepseek_pro, qwen_max, gelu, mlp, transformer_base, t5, glm_max, gpt_5_5_xhigh among them), and crops cut ears or horns.
3. nanogpt / nanochat: the teal panels still carry brown speckle; the running pose is thin.
4. hallucihound: only 42px tall, the slate lift helps but the body is still a dark mass; the new back is small.
5. transformer: the main face is 2px eyes on a small head; the seven side heads read as white sticks at 1x.
6. alexnet: the hand-drawn face reads, but the mane and the red/gold split are noisy.
7. glove: the leaf quills are a field of small clusters.
8. softmax: the feather fan is noisy around the hand-placed face.
9. lora: the pale whale has little contrast against light backgrounds; old back.
10. proxy_ascendant / proxy_needle: still speckled by the UI-crystal design, and the ascendant back lost most detail.

### SPR-B round 2 (after the lead critique)

- **Pose variety.** All 29 people that had the shared wide lunge were regenerated (`spr3_*` sources,
  `trainers2_gen.py --r2`, built by `tools/art/sprites/trainers2_r2.py`) with a pose chosen for the
  character. No two people in the same gym, act or league now share a stance:
  - Elder researchers stand calm and upright with one small gesture. Rumelhart writes on his slate
    (a chalk graph of two nodes feeding a third). Bengio glances up from an open book. Hinton stands
    in his gi with arms folded. Russell raises a finger, textbook under his arm. Shannon still
    juggles on a unicycle, now drawn larger with a redrawn wheel. Turing jogs with the paper tape
    round his neck.
  - The rest of the gyms and the League: Ioffe balances a block tower overhead. Van den Oord holds
    his tuning fork out, eyes closed. Vaswani holds the spotlight overhead, beam slanting down.
    Sennrich shows a type tray of six letter sorts, redrawn at native size. Radford looks back over
    his shoulder, scroll unrolled to the floor. Howard leans on his wrench. Li frames a shot with
    her camera.
  - The rival: Yilong leans back with a hand in his pocket and flips the orb.
  - Villains are composed: Norm with a hand behind his back, Tally with arms crossed, Margin with
    clipboard and headset. The grunts get a crouch-and-point and a selfie.
  - Trainer classes by job and mood: the scholar reads while walking, the engineer kneels at a
    server, the hiker shades his eyes, the commuter walks while reading her phone, the kid scientist
    jumps, the ninja student high-kicks, the ace student hurries with a laptop and the other flicks
    her hair. Trainer F skips and winks. Trainer M keeps the lunge, now the only one.
  - The player portrait stands relaxed and waves.
- **Proportions.** Heads are a quarter of the height or more, and legs are at most half.
- **Faces.** A new `trainers2.face2` sets expressions per character:
  - eyes: round, closed (happy), narrow (serene), wink, or focus;
  - brows: flat, raised (smirk), arched (surprise), furrowed, or none;
  - mouth: smile, grin, smirk, open, calm, or pout;
  - extras: age lines, lashes, glasses, and a groomed beard in hair colour (Vaswani, the hiker)
    instead of an ink mass.
- **Interior lines.** Ink that only separates a material from itself now takes the shared tinted
  outline tone (`clean(..., soft_folds=True)`); ink stays only where forms overlap.
- **Back sprite.** It already matches the overworld player (dark navy spiky hair, orange top, teal
  collar, navy jeans) and is kept. The follow-through frame has an open hand instead of the ink lump.
- **Karpathy / professor.** Still clean-only, so no redraw and no face change. They now share the
  set's softened fold lines and tinted outline. Karpathy keeps his 2-px wider stance and bigger
  shoes; the professor keeps his bigger shoes.
- **Unused files.** `rival_front` is preloaded in `assets.ts` but no trainer or scene uses it, and
  `kaiming_front`, `sensei_cmp_front` and `tess_front` are not referenced at all. They were only
  cleaned in round 1 and got no further work.

Sheets and in-game shots keep the same file names in `docs/reviews/sprites2/` (spr_b_1-6 and
spr_b_ingame_1-6) and now show the round-2 builds.

**Ten weakest after round 2 (honest):**
1. `karpathy_front`: the old slim build next to the new set (clean-only by the owner's wish).
2. `prof_front`: the same; the player's intro portrait now stands shorter beside him.
3. `hinton_front`: arms folded is dignified, but the figure is very narrow (about 16 px) and the
   narrow-eye face reads small.
4. `overfit_admin_front` (Tally): the face is small under the hair; the smirk barely reads at 1x.
5. `shannon_front`: the wheel is still crude and partly hides the pedalling feet.
6. `sennrich_front`: the letter sorts read as blocks, but the tray covers his hands.
7. `hiker_front`: the face is mostly beard and cap; the eyes are small.
8. `kid_scientist_front`: the goggles and hair merge into one mass.
9. `director_norm_front`: the slim upright pose plus a small face is a weak silhouette at 1x.
10. Faces are still placed by code on generated bodies, so some rims (sideburns, fringes) keep
    stray dark pixels; the orb props are small (6 px).

### SPR-C2 round 2 (after the lead critique)

**Menus: whole-creature minis instead of head crops (all 107).** New `tools/art/sprites/minis.py` (build.py runs it after every front step; `faces.py build()` now delegates to it, so the old head-crop path can no longer overwrite the menus). Each mini is made from the final front: OKLab k-means into 5 colour regions (the sprite's own outline ignored), a region-majority downscale of the WHOLE body into the box (shapes stay solid), clusters of <= 3 px absorbed, a 1-px coloured outline outside the silhouette (darker on the ground side), <= 8 colours, transparent background. Eyes are hand-placed from an `EYES` table read off every front at 8x (front coordinates; light eyes with a dark centre on dark bodies, dark eyes with a white glint on light ones; an empty entry where no eye reads at icon size). `mons/<id>_icon.png` = 16px (two frames, 1-px bob) for the PromptDex list, the storage box and the nickname prompt; `mons/<id>_face.png` = 20px for the party menu, which now draws it straight on the row (no filled well) and bobs it 1 px; `assets.ts` loads `_face` at 20x20. Row heights unchanged. Sheets: `c2_menu_icons_1.png`, `c2_menu_icons_2.png` (old icon | new icon | party mini at 4x, plus 1x), in game `c2_ui_1_party_before_after.png`, `c2_ui_3_dex_before_after.png`, `c2_ui_4_storage_before_after.png`, `c2_ingame_4_party_legendaries.png`.

**Proxy line redrawn** (new generations `mon2_proxy_{student,needle,ascendant}_{front,back}.png`, each made with the previous stage as reference): same cream fur in big locks, gold-tipped ears, forehead star, big blue eyes and lightning-bolt tail on every stage; student adds a gold medal with blue ribbons, needle adds teal measuring-needle spines and one mint eye, ascendant is a serene seated idol with a crown of gauge / leaderboard tiers and the small original Proxy face in its chest medal. All three have true large back views. These generations are pixel art on a ~6 px grid, so `mons_c2.grid_sample` finds the grid and takes each cell's colour instead of resampling. Eyes, smiles and the medal face are hand-placed. The mascot keeps its front; its gold flecks are merged by the cluster pass.

**Others.** HalluciHound: new back at back-sprite scale (fills the frame, glitch tail as big crimson shapes). Perceptron Mk I: redesigned (brass firefly-beetle with an insect face, three thick antenna wires, dial wing cases, a huge tail lamp; amber eyes placed by hand) with a true back. LoRA: grid-sampled redraw with more contrast and a new back. Transformer: the round-1 design kept (a regeneration with thicker heads reduced worse and was rejected), but each of the seven attention heads now has a 2x2 sky-blue lens eye, the main head a 3x3 gold eye, and the neck specks are cleared.

**"Cleaned" now means simplified.** Every front and back of the 53 goes through `simplify()`: any same-colour cluster of <= 3 px (5-6 where set) takes the surrounding colour unless it is a high-contrast accent (eye glint, star, gem), then 2x3 eyes are hand-placed from the `EYES` table on every species that has no other hand-drawn eye.

**Roster sheet.** `c2_roster_all.png`: all 107 fronts in roster order at 2x and at 1x on the battle green, for judging the set.

**Weakest remaining after round 2 (honest).**
1. 16px icons of busy or white creatures (claude line, deepseek, gemini, transformer_base, quantizer, rnn/lstm) are readable as silhouettes but faces are 1 px or missing.
2. HalluciHound front: still only 42 px tall and dark.
3. Proxy ascendant front: the face is pale against pale fur; the medal face is tiny at 1x.
4. Transformer: side heads are still thin necks; only the lens eyes were added.
5. AlexNet: mane still busy.
6. Proxy needle back and ascendant back: the generator kept some front details (medal) on the back.
7. LoRA back reads as a side view more than a back view.
8. Glove, nanogpt, nanochat: cleaner but still dense.
9. Perceptron Mk I front: the beetle head is small next to the wing cases.
10. Softmax: the fan is still noisy at 1x.

### SPR-C1 round 2 (after the lead critique)

Redrawn this round, 31 new fronts with true back views: the GLM middle and final forms (`glm_plus`
now has one head in profile with a face, a four-lock violet mane and three gold constellation dots;
`glm_max` has three separate necks against the sky, each head lighter than the body), `grok` /
`grok_heavy` (light heads, eye and beak readable, 4 / 6 sparkles, wings lighter than the body),
and the species the first round had only cleaned: gpt_5_4_mini, gemini_flash, gemini_pro (bigger
faces), gemma_4, mistral_small, command_r, llama_scout, llama_behemoth, qwen, qwen_max (one
S-curve, big head), phi_mini, phi, eliza, gpt_1, gpt_2, bert, sgd, momentum, adam, adamw, rmsprop,
sigmoid (true rear view now), tanh, relu, gelu, perceptron, mlp, resnet, rnn, lstm, wavenet,
batchnorm. The prompt adds a simplicity rule: a readable face lighter than the fur around it,
2-4 deliberate marking shapes instead of flecks, manes and tails as 3-5 big locks, body / limbs /
tail separated by value.
Every sprite also gets a new `clean2.simplify` pass: any same-colour cluster under 3 px inside the
silhouette goes to the colour around it (flecks, feather ticks, 1-px dark scratches). Eyes and
glints are protected. The coloured outline is then rebuilt.
Scale now follows the stage: a first form that evolves uses a 52x50 front box, a single-stage
creature 58x56, a middle form 60x58 and a final form 62x60. Back sprites are scaled the same way.
Battle shots `c1_ingame_07_sgd_vs_adamw.png` and `c1_ingame_08_glm_vs_glm_max.png` check the
scale. `c1_bestiary.png` shows all 54 fronts at 1x and 2x.
Still the cleaned old sprite (the round-2 redraw was worse side by side): `t5`, `llama_maverick`, `gru`.
`HEAD_C1` now gives a head centre for all 54 species, read off an 8-px grid on the final fronts.
faces.py uses it for the menu faces and icons.

Ten weakest remaining (C1), honestly:
1. `qwen`: the redraw is clean and simple, but the dark source outlines leave dark-red smudges round the horns at 52 px.
2. `llama_maverick`: the old design, cleaned. Its braids are still busy, and both redraws came out with a doll-like face.
3. `gru`: the old design, cleaned. The two gold arches are taller and brighter than the marten.
4. `t5`: the old design, cleaned. The tails are soft grey, and the fox's face is small inside the fan of tails.
5. `glm_max`: the heads read as three now, but their eyes are 1-2 px and the back is mostly mane.
6. `mlp`: the central beetle reads; the ring of small beetles is still brown noise.
7. `llama_behemoth`: the wool is simpler now, but the face is close to a doll's face.
8. `gemini_flash` / `gemini_pro`: the faces are readable at 2x but small at 1x.
9. `transformer_base`: a white body with ice-blue stripes and four orbs is busy at 1x.
10. `resnet`: the new totem is shorter than the brief's "tall totem"; it reads as one beetle in armour.

### SPR-B round 3 (critic 1: SPRITES2_CRITIQUE_PEOPLE.md, all 15 SPR-B instructions)

Builds: `tools/art/sprites/trainers2_r3.py`, which replaces round 2 sprite by sprite. Sources:
round-2 `spr3_*` for the kept poses, new `spr4_*` only where the costume or pose had to change.

**Kept round-2 poses, fixed in place by hand.** engineer, hiker, commuter, Radford (looking back),
Vaswani (spotlight), Li (camera), the grunt's selfie, the ninja kick, Turing (jogging),
player_front, trainer_back, plus Yilong, Bengio, Ioffe, van den Oord, Shannon, Howard, Russell,
Margin, grunt m, ace m, scholar, kid scientist.

**Props that misread at 1x, redrawn at native size:**
- van den Oord: a tuning fork (U with two parallel tines, a stem, a sound arc).
- Ioffe: three separate two-tone blocks with gaps.
- Radford: the scroll has rolled ends and lines of text dots.
- Sennrich: one big type block held up beside his head, both hands visible (regenerated).
- Kid scientist: light-lens goggles with two clear rows above the eyes.
- Shannon: the balls are cropped off the source, so the figure is larger (61 px); a clean 14-px
  wheel with four spokes; the shoes stay on the pedals; the balls sit lower and closer.
- Rumelhart: the slate is held out at arm's length with thick chalk (three nodes linked by arrows).

**Wider silhouettes (regenerated):** Hinton has a raised open palm and wide gi sleeves (43 px wide,
64 tall, face 1 px larger). Norm is short and round with the chart held out (44 px wide). Tally's
coat flares like a cape (48 px wide) and his head is larger. Yilong is 2 px broader and his orb is
8 px.

**Heights by build** (all used to be 60 px):

| group | height (px) |
|---|---|
| Hinton | 64 |
| Vaswani | 63 |
| Russell, Tally, hiker, Ioffe | 62 |
| Shannon, Radford | 61 |
| Yilong, Turing, Kaiming, engineer | 60 |
| Rumelhart, Margin, ace m, van den Oord | 59 |
| Li, Sennrich, Howard, ace f | 58 |
| Bengio, commuter, Tess | 57 |
| scholar, grunt f, Sensei | 56 |
| grunt m | 57 |
| Norm | 53 |
| trainer_f, rival_front | 54 |
| trainer_m | 52 |
| ninja student (teen) | about 54 |
| kid scientist | 44 |

**Faces.** Templates now in use:
- eyes: round, wide, squint, closed, narrow, focus, bored, wink;
- mouths: smile, gentle, grin, shout, smirk, open, calm, pout;
- extras: glasses with eyes visible, age lines, lashes, groomed beard.

No two leaders share a face:

| leader | eyes | mouth | extra |
|---|---|---|---|
| Rumelhart | round | gentle | |
| Shannon | wide | grin | |
| Bengio | glasses | gentle | age lines |
| Ioffe | focus, furrowed brows | smirk | |
| Hinton | squint | gentle | age lines |
| van den Oord | closed | grin | |
| Vaswani | round | smile | black beard |
| Sennrich | squint | grin | |

**Outlines.** Dark costumes are outlined in a darker tone of the cloth, not ink
(`clean(dark_cloth=True)`). The back sprite's hoodie is outlined in dark orange, its orb is 8 px,
and the follow-through hand is open.

**Derivative costumes replaced:**
- ninja student: keeps the kick; now a teal dojo jacket, yellow belt and topknot; the red headband
  and its tails are removed.
- trainer_f: long dark braids, a mint rain jacket, a mustard top, denim overall shorts; no cap.
- trainer_m: dark hair, a grey beanie, a teal windbreaker, grey cargo shorts.
- ace_f: a navy track jacket with sleeve stripes; no sailor collar.

**Karpathy / professor (owner-liked, clean-only).** Minimal hand fix at native size, no
regeneration and no redesign:
- glasses as a thin brown frame with the eyes visible behind them;
- a small closed warm smile instead of the smear (Karpathy) and the grin behind dark lenses
  (professor);
- coat speckle merged into white, pale cool grey and blue-grey;
- professor only: a 1-px outline round the figure and his hair re-snapped to three browns.

Karpathy's head is NOT enlarged; that waits for the owner. Large before/after at 8x:
`docs/reviews/sprites2/spr_b_7_karpathy_prof.png`.

**Unused files.** `rival_front` is still used by `tools/art/sprites/preview.py` and
`review_c2/c3.py`, so it could not be deleted. It was redrawn to match the map rival: orange hair,
white visor, teal track top, arms crossed. `kaiming_front`, `sensei_cmp_front` and `tess_front` are
also redrawn to the standard; still no trainer uses them.

**Canonical character colours** (the overworld artist matches these):

| character | hair | skin | outfit |
|---|---|---|---|
| Player | dark navy, spiky | light | orange hoodie, teal headphones, blue jeans, red/white shoes |
| Yilong | brown, messy | light | charcoal bomber jacket with a white star patch, black tee, grey jeans, white sneakers |
| Rumelhart | grey-brown, tidy | light | mustard cardigan, white shirt, brown slacks; green slate |
| Shannon | wavy grey | light | dark green waistcoat, white shirt, red bow tie, grey trousers; unicycle and balls |
| Bengio | curly grey | light | thin light-brown glasses, dark brows, olive field jacket, red scarf, brown trousers; red book |
| Ioffe | black | light | light-blue shirt, grey utility vest, khaki trousers; blue blocks |
| Hinton | short white | light | navy gi with wide sleeves, black belt, long grey scarf |
| van den Oord | curly blond, short blond beard | light | teal sweater with a white sound-wave stripe, orange headphones, dark jeans, orange sneakers |
| Vaswani | black, curly | warm medium brown (198,134,92) / shade (164,102,66) | black beard, olive long coat, mustard scarf, white shirt |
| Sennrich | short brown | light | white shirt, brown leather apron, grey trousers |
| Radford | messy light brown | light | long steel-blue coat, black tee, dark jeans, white sneakers |
| Howard | thinning sandy (206,172,116), high forehead | light | clear glasses with a thin frame, orange zip jacket, white tee, blue jeans; wrench |
| Li | black, long, low ponytail | light | long red coat, black trousers |
| Russell | neat white | light | navy suit, white shirt, blue tie |
| Turing | neat dark brown | light | brown leather jacket, cream shirt and tie, grey trousers; paper tape |
| Karpathy / Prof | chunky messy brown | light | thin brown glasses, white coat, green shirt, dark trousers |
| Director Norm | slicked grey | light | short and round, rectangular glasses, light-blue shirt, dark tie, grey trousers |
| Tally | slicked blond | light | long white coat with gold trim and epaulettes, dark trousers; gold fan |
| Margin | dark low bun, side fringe | light | maroon admin coat (164,62,76)/(132,42,58)/(102,30,46) with gold trim, black headset, teal watch |
| Grunt m | brown | medium brown (same ramp as Vaswani) | gold headband, white tracksuit with gold stripes |
| Grunt f | red high ponytail | light | white jacket with gold stripes, black leggings |
| Engineer | curly dark | dark brown (146,94,64) / shade (112,68,48) | orange hard hat, orange hi-vis vest, blue shirt, grey cargo trousers |
| trainer_m | dark hair | light | grey beanie, teal windbreaker, grey tee, dark grey cargo shorts, yellow sneakers |
| trainer_f | long dark braids, yellow ties | light | mint rain jacket, mustard striped top, denim overall shorts, teal sneakers |
| ace_f | long blonde, navy hairband | light | navy track jacket with white sleeve stripes, navy skirt, dark tights, white trainers |
| Ninja student | brown with a topknot | light | teal dojo jacket, yellow belt, maroon trousers |
| Rival (Dana) | short orange | light | white visor, teal track top, black leggings |

**Ten weakest after round 3 (honest):**
1. `karpathy_front`: still the slimmer, smaller-headed old build (about 5.6 heads), pending the
   owner's answer on a 2-px head enlargement.
2. `prof_front`: much cleaner, but the glasses frame is faint at 1x and the coat keeps the old
   painterly folds.
3. Dark-costume sprites (Yilong, Margin, ace f, Russell, ninja) still have 31-35% dark pixels
   because the cloth itself is dark; the outlines are no longer ink.
4. `shannon_front`: the wheel is clean, but the feet still partly overlap it.
5. `howard_front`: the thinning hair reads, but is close to bald at 1x.
6. `kid_scientist_front`: the face is small under the goggles.
7. `sensei_cmp_front` (unused): the beard and face blend at 1x.
8. `sennrich_front`: the type block is small (6 px) for its importance.
9. Some generated rims (sideburns, fringes) still carry stray dark pixels.
10. The orb props stay small (6-8 px).

### SPR-B round 4 (critic re-grade: battle A 9 / B 24 / C 6 / D 0)

- **`prof_front`:** the head from the brow line to the collar is the archived face again, pixel for
  pixel. Exactly two pixels changed: the outer ends of the old grin's dark mouth line are now warm
  skin shade, which closes the grin; the glasses and eyes are untouched. Kept from round 3: the
  three-tone coat, the hair snapped to three browns, and the outline.
- **`karpathy_front`:** the face is the archive again, with its light grey-blue lens band. The only
  face edit is the mouth smear, now a 2-px warm line in an archived tone. The coat clean-up is kept;
  the head is not enlarged.
  - Both faces were checked pixel by pixel against `tools/art/sprites/archive/`: 2 pixels differ in
    each. The rest of each sprite is fitted to 15 colours or fewer around the untouched face
    (`trainers2_r3.fit_around_face`).
  - `spr_b_7_karpathy_prof.png` is now a three-way comparison: archive | round 3 | round 4.
- **Shannon** (and its `leader_shannon_front` alias): friendly round eyes with a closed smile; a
  smaller wheel set below his feet.
- **Howard:** short sandy hair (178,134,78) with a receding line (a hair band on top, 2 rows of
  forehead, 2-3 px at the sides), clear glasses, a closed smile.
- **Kid scientist:** a grin instead of the shout.
- **Heavy ink outlines:** any outer-edge pixel still in ink now takes a darker tone of the nearest
  material (`trainers2.edge_tint`, applied to every trainer except the two clean-only portraits and
  the back sheet). Share of outer-edge pixels still in ink, round 3 → round 4:

  | sprite | round 3 | round 4 |
  |---|---|---|
  | Russell | 0.70 | 0.13 |
  | Yilong | 0.59 | 0.19 |
  | van den Oord | 0.51 | 0.09 |
  | Li | - | 0.03 |
  | Margin | - | 0.09 |
  | ace f | - | 0.07 |
  | ninja student | - | 0.05 |

- **Hiker:** an olive bucket hat with a brim instead of the red cap.
- **Canon, now visible in the PNGs:**
  - van den Oord: orange headphones round his neck and a short blond beard (painted on the jaw).
  - Margin: a dark LOW bun at the nape (the generated top knot was removed), a side fringe and a
    black headset.
  - Hinton: a navy gi with wide sleeves and a black belt, and a grey scarf.

  Canon-table updates: Howard's hair is short sandy (178,134,78) with a receding line; the hiker
  wears an olive bucket hat (140,150,70).

Sheets, the line-up and the in-game shots are regenerated under the same names.

### SPR-C1 round 3 (after the independent critique, SPRITES2_CRITIQUE_CREATURES.md)

**Redrawn or redesigned (38):** every C/D of species 0-53, all 15 SPR-C1 fixes, the "low" originality list and
the critic's minor notes. Sources are `tools/art/gen/raw/c1_<id>_{front,back}.png`; the round-2 drawings are in
`raw/old/*_r2.png`. Rejected after the side-by-side: `llama_maverick` (the third try came out doll-faced again,
so the cleaned old sprite stays, with the new rim and speck passes).

**Originality: what changed, compared with the creature the critic named**
- qwen / qwen_max (named: a famous purple platform-game dragon). Now an amber and jade serpentine lantern
  dragon. Palette: amber/jade, no purple. Silhouette: a floating S-body, not a sitting pup. Signature: jade
  antlers carrying paper lanterns, no backswept gold horns, a jade belly stripe instead of gold plates.
- t5 (named: a nine-tailed fox). Now a slate-blue badger on its hind legs with a pole of five banners in five
  colours. No fox, no tails behind the head.
- gpt_1 / gpt_2 (named: a leaf-eared fox): a sepia-and-brass vintage hatchling and adolescent with fin ears,
  a horn nub or horn, and gold glyph coins above the head. gpt_5_5 / thinking / xhigh: the body is cream with
  three teal shapes, the ears are fish-fin shapes, not leaves. The family motif is the gold glyph halo
  (thinking: four coins, xhigh: one coin crown, gpt_1/2: one or two coins).
- mistral_small / medium / large (named: a fire-fox starter). Coral-orange and slate-blue. The ears are long
  wind streamers swept straight back, not cupped fox ears. Medium has one pale-blue swirl; Large ends in a
  three-arc pale-blue cyclone.
- gemini_flash / gemini_pro (named: a kite-ray). Now a four-pointed crystal star with a face and two
  ribbon tails, blue overlapping pink; Pro is two star twins holding hands inside a ring of stars. No
  ray silhouette.
- glm_plus / glm_max (named: a legendary beast with a flowing mane). A short, stiff mane of four
  constellation locks tipped with gold dots. Max's three heads are lavender against an indigo body.
- claude_fable / sonnet / opus (low: a dark eeveelution). The bold gold spirals stay. There are no rings on
  the forehead or legs. The head is big with a cream muzzle mask. Sonnet has Haiku's amber legs and chest
  and tufted lynx ears. Opus holds its head out in front of a dark bronze shell that is one value darker.
- eliza: round radio-knob ears instead of leaf ears.
- deepseek_pro: a pale head and cream belly separate the coils by value.
- command_a: three tines per antler, each tipped with a card.
- rmsprop: one scarf band, fur in two tones.
- bert: unchanged design; the brown rim is now a coloured outline.

**Other fixes:**
- transformer_base: full redraw as an ivory-and-gold mustelid-dragon with a navy eye mask and two orbs.
- rnn / lstm / gru: one animal each, with gates smaller than the animal; gru has a true rear back.
- momentum: half unrolled and leaning, face visible (no longer a scaled SGD).
- mlp: three beetles in a row.
- adam / adamw: four big plates; silver trim on adamw.
- phi: two books.
- gelu: an arched back, so it is no longer a ReLU outline.
- resnet: taller.
- grok_heavy: a tall lightning crest.
- kimi: a cream face mask.
- deepseek_flash: a light muzzle.
- sigmoid: a true rear back.
- command_r: fills its stage box (it is still the smallest C1 creature, 1149 px).
- Starter backs (fable, glm, gpt_5_5, haiku, gpt_5_4_mini) are raised 6 px so the head and one feature clear
  the text box (see `c1_ingame_01`).

**Set-wide rules (shared with SPR-C2):**
- `clean2.py` now opens with the documented eye convention and the helpers `gba_eye()` / `eyes()`: a dark
  2x3 pupil (2x2 for small creatures), one white glint at the top-left, an optional iris row, and a light
  socket on dark faces. The helpers never draw outside the body.
- C1 placed these eyes by hand on 14 faces that did not read: the Claude and GPT starters, deepseek_pro,
  gemma_4, llama_scout, sgd, momentum, relu, mistral_small and gemini_flash. The other redraws were prompted
  with the same convention.
- `clean2.lift_rim()`: rim pixels darker than luma 45 become a dark, cooler tone of the colour they border.
  The lowest rim pixel of each column (ground contact) stays dark.
- `simplify()` no longer freezes white fur as "glints". A glint is now only a white island of at most 2 px
  next to a dark pixel. A final simplify pass runs after every other step.

**Numbers (the critic's own scripts, `scratchpad/sprites/critic2/metrics.py` and `interior.py`, on the
shipped C1 files):**
- Interior speckle, fronts: mean 2.0, median 1.6, max 7.5 per 1000 px (round 2: mean 9.0, median 3.5).
  Backs: mean 1.0, median 0.6.
- Near-black share of the front rim: mean 7.9%, median 6.2%. Only `gpt_5_5_xhigh` is over 35% (35.9%).
  Backs: max 8.3%. Round 2 had 14 sprites over 50%.
- Colours: at most 15 per sprite. 0 semi-transparent pixels.
- Mean front size by stage: stage 1 is 1616 px, stage 2 is 1902 px, stage 3 is 2087 px.
- Eye pairs detected by the metric: 44 of 54 fronts.
- SGD/Momentum is no longer in the top silhouette pairs. The highest C1-C1 pair is llama_behemoth/sgd at 0.79.

**Ten weakest remaining (C1):**
1. `llama_maverick`: the old design, cleaned; braids busy.
2. `glm_max`: the three heads read, but the eyes are small and green on lavender.
3. `mlp`: three beetles, but the dark-red shading is heavy.
4. `transformer_base`: reads now, but its face is small under the mask.
5. `adamw`: plates still patchy at 1x.
6. `command_r`: the smallest C1 creature.
7. `qwen_max`: the antler lanterns are busy at 1x.
8. `gpt_5_5_xhigh`: the rim is near-black on 36%; wings and body still close in value.
9. `rnn` / `lstm`: now very plain white with blue stripes; the white glut remains.
10. `momentum` / `adam` / `adamw` / `sgd` / `mlp` / `resnet`: the brown/gold cluster still shares one palette.

### SPR-C2 round 3 (after the independent creature critique)

**Method: SPR-C1's.** 40 of the 53 species were redrawn from new sources generated with SPR-C1's own pixel-sprite prompt (`mons_c1.PIX + FRONT/BACK + REDRAW + SIMPLE`; raws `tools/art/gen/raw/c2r3_<id>_{front,back}.png`, a true rear-view back for every one) and run through SPR-C1's pipeline unchanged: `reduce_mode` at SPR-C1's stage boxes (legendaries and Proxy ascendant 64x63), `clean2.clean`, `clean2.simplify(3)` + `recolor_outline`, baseline 61; then an accent-aware 1-3 px cluster pass and `lift_rim()` (near-black only where the body touches the ground). Code: `mons_c2.make_r3`. Kept and only cleaned (as the critique asked): classifier, alphago (enlarged to 64x64), byte, char_rnn, rlhf, boltzmann_machine, attention_head, plus layernorm, dropout, entropy, vq_vae, bpe, quantizer (stronger simplify).

**Measured with the critic's scripts** (`scratchpad/sprites/critic2/interior.py`, `metrics.py`, re-run on the shipped files): C2 front interior speckle median **0.8** per 1000 px (round 2: 24.9; SPR-C1: 1.6 on the same run), mean 1.6, worst 9.4; backs median 0.0, worst 8.1. All 106 C2 sprites <= 15 colours, 0 semi-transparent pixels. Rim near-black over 35%: 3 of 53 fronts (word2vec 38%, byte 40%, alphago 41%; were 14 at 50%+).

**Originality changes (what now differs).**
- Proxy line (all four): the zigzag gold tail is now a rising **bar chart** of square sky-blue bars (3 -> 4 -> 5 -> a stepped staircase), the ears are plain cream (no coloured tips), and the head curl is painted out. One round cream body throughout; identical glossy blue eyes and the same small fixed smile at every stage; student = the mascot with a gold medal on a blue ribbon and a little navy graduation cap; needle = three medals in a row and three tidy teal gauge dials on head and shoulders; ascendant = huge, seated, perfectly symmetrical, a crown of three gold/teal leaderboard tiers, a column of medals, two shoulder dials. Never evil.
- Orb: one design everywhere: a teal crystal sphere inside a tilted gold orbit ring with a spark (`items.orb`), for the bag icon (`ui/item_prompt_orb.png`, `great_orb` in royal blue), the throw (`fx/orb_throw`), the catch (`fx/orb_big`, the ring opens and the core flares) and the ground item (`fx/item_ball`), and as the fallback template in `itemIcons.ts`. No halves, no band, no button.
- whisper: lilac-grey listener with round concentric sound-ring ears (no fennec ears, no cream/orange). vgg: a straight tower of four identical cube blocks on the crab (no cone, no shell). inception: coral/teal gecko with four eyes in a row, straight ringed tail (no chameleon, no spiral, off green). glove: sand hedgehog with six paired slate-blue spines tied by gold threads (no green leaves). n_gram: an upright totem of three coral/plum word blocks (not a caterpillar). pixelcnn: no beret or brush. minGPT/nanoGPT/nanochat: a clear lilac-glass axolotl line with fin-gills and slate code panels (no leaf ears, not a teal/cream fox, one tail). alexnet: one lion, mane of five steel-blue plates, body split crimson / steel grey (no red-gold fire mane). sentencepiece: the membrane is a banner with one glyph row. guardrail: a fence of white posts with green rails. wordpiece: six big jigsaw pieces, two lifted. hallucihound: slate-violet with a cream mask and a stepped crimson/teal glitch tail, ~50 px tall. temperature: three flame tongues and three ice crystals. AGI: no longer an animal: a pearl-light being with a calm face, hourglass crystal body and one continuous gold rune ring with a gap.

**Legendaries** redrawn to fill 64x63 with a clear face: AGI, Perceptron Mk I (brass/verdigris plates, three antenna wires, insect face, tail lamp as the focus), Transformer, AlexNet, LeNet (blue-grey outline, ice eyes, three digit stripes). AlphaGo enlarged only.

**Backs.** True rear views at back scale for every redrawn species (incl. distiller, cnn, residual, n_gram, embedding, markov_chain, positional_encoding, inception, lora, guardrail).

**Menus.** Party minis keep 1 px clear of the row top (Claude Opus). The Proxy minis are hand-drawn (`minis._proxy`: body, ears, bar tail, eyes, smile, medal / dials / crown). Sibling separation: LSTM's marks amber, Transformer(base)'s orbs deep blue, Momentum gets speed streaks; Word2Vec/Embedding and Byte/BPE now differ in the fronts themselves. Eyes in every mini come from the front's own eyes (the critic's detector, 106 of 107 found) and are kept through the colour cap. All other minis are still generated (region-majority reduction of the front) and were not each hand-drawn.

**Items and UI.** 14 items have their own 16px art (`tools/art/sprites/items.py` -> `ui/item_<id>.png`, picked up automatically): two orbs, patch (plaster), big patch (bandage roll), max patch (gold case), rate reset (hourglass), debugger (magnifier over a bug), firewall (brick wall with flame), five berries in five shapes (round, cluster, block, droplet, swirl), checkpoint (flag). `ui/frame_battle` is now the same 2-px navy/mid-blue/cream frame as the dialogue box. The storage party column caps names at 1 px inside the panel (Mistral Medium now condenses).

**Sheets.** `c2_mons_01..09.png` (archive before | round-3 after), `c2_roster_all.png`, `c2_menu_icons_1/2.png`, `c2_items_r3.png`, `c2_orb_r3.png`, `c2_ui_1..6_*.png` (6 = battle box), in game `c2_ingame_4_party_legendaries.png` (Proxy line + AGI + Opus), `c2_ingame_5_battle_hallucihound.png`, `c2_ingame_6_battle_agi.png`.

**Weakest remaining (honest).**
1. Menu minis other than the Proxy line are still generated reductions: silhouettes and eyes read, but they are not hand-drawn, and the Claude and GPT lines still resemble each other at 16 px.
2. Proxy mascot / student silhouettes are close (IoU 0.92): the student is the mascot standing up with a cap and medal, as asked, so the shape stays.
3. The round-blob cluster (sgd, capsule, glove, entropy, vq_vae) still pairs at IoU 0.83-0.89.
4. The Proxy backs lost their ear outlines when the curl was painted out (round backs with ear bumps).
5. Transformer is still a dense white sprite; the side heads are small.
6. AlexNet's crimson / grey split reads more as armour than as two halves.
7. The glass axolotl line (minGPT) is pink-lilac like Embedding's neighbours; the line has no strong second colour.
8. Kept sprites (dropout, entropy, layernorm, boltzmann) are at the old single-stage scale, not the stage boxes.
9. Makemore and micrograd keep small name-tag / node details near the speckle limit.
10. Word2Vec / byte / alphago rims are still 38-41% near-black.

### SPR-C2 round 3b (lead follow-ups)
- Proxy line: cheek blush removed from all four fronts (recolour pass in `mons_c2.R3_FACE`) and from the hand-drawn minis.
- Eyes: the 53 fronts were checked with the critic's eye metric; the faces that did not read at 1x got convention eyes via `clean2.gba_eye` (op `ceye`): embedding, markov_chain, vgg, pixelcnn, hallucihound. (Proxy keeps its glossy eyes; profile species keep one eye.)
- Minis: hand-placed identifying features (`minis._feat`, relative to the body box so one spec serves 16 and 20 px) for the Claude line, the GPT line + GPT-1/2, the GLM line, the three llamas, the Mistral line, RNN/LSTM/GRU, SGD/Momentum/Adam/AdamW, minGPT/nanoGPT/nanochat and every legendary; dark body colours now win the reduction (Fable / GLM keep their purple), and the colour cap runs before the eyes go in so outlines stay coloured. Storage box at 1x with these species: `c2_ingame_7_storage_1x.png` (+ `_3x`).
- Scale: the kept sprites are re-reduced from their sources at SPR-C1's stage boxes (classifier, char_rnn, rlhf, attention_head, layernorm, dropout, entropy, vq_vae, bpe, quantizer, byte); AlphaGo at 64x63; boltzmann_machine stays native (its source is drawn at sprite size, so re-reducing would resample).
- Rims: word2vec 17%, byte 22%, alphago 26% near-black (dark-bodied species take their rim from the lightest neighbouring tone).
- Measured (critic scripts): C2 front interior speckle median 1.2, back 0.0; no C2 front over 35% near-black rim or over 10 speckle.
- Superseded first round-3 raws for agi / mingpt / nanogpt / nanochat deleted.
- **New `commuter_m_front`** (Commuter Sanjay, `path_commuter`, map body `commuter`): black hair, medium-brown
  skin (Vaswani ramp), tan trench coat, navy trousers, messenger bag; checks his wristwatch with a steel travel
  mug (commuter_f walks reading her phone). Loaded in `src/game/assets.ts` like commuter_f_front; only Sanjay's
  `sprite` changed in trainers.ts (the other commuter_f_front users are women or ungendered).

### SPR-C1 round 4 (originality must-fixes from the round-3 re-grade)

**The GPT 5.5 line has a new body plan.** All three forms are a round-headed, otter- or seal-like "token
diver". 5.5 stands upright, Thinking sits with a flipper at its chin, and xhigh stands tall with two
fin-wings. Every form has a teal body with a cream belly and muzzle, short rounded fins where ears would be,
flipper-paws the same teal as the legs, and a looping teal ribbon tail that ends in a gold glyph coin. Gold
glyph coins float above the head: one on 5.5, a halo of four on Thinking, a crown of three on xhigh. There is
no forehead tuft. The first form is the smallest (front size 1457 px, then 1767, then 1881).
gpt_5_4_mini (the round teal orb) is unchanged; the family link is teal + cream + the swirl markings.
- Compared with the leaf-fox the critic named: that creature is a slim cream quadruped with tall leaf ears, a
  leaf forehead tuft, a leaf tail and dark paws. The new line has a round head on a stocky upright otter body,
  short rounded fins, no tuft, a ribbon-and-coin tail and same-colour paws. Its base colour is teal, not cream.
- Compared with other famous starters: it is not a fire lizard, a turtle, a seed creature, an otter with a
  shell blade, or a sea-lion clown. The teal-and-cream otter-seal shape with a coin tail and a coin halo does
  not match any of them. The nearest family is the water-starter otters; the coin motif, the fins and the
  absence of a shell or scalchop prop separate it.

**The Gemini line is no longer a star with a face.**
- Flash: a pair of small twin flying squirrels, one sky-blue and one rose-pink, gliding together, with white
  star marks on their foreheads.
- Pro: the twins grown, holding a ribbon of golden light between them; each gliding membrane carries a
  four-pointed star.
- Compared with the space platformer's star-children: those are star-shaped bodies with a face and stubby
  limbs. These are mammals (round heads, ears, fluffy tails, gliding membranes) and the star exists only as a
  marking. They are also no longer a manta (round 2).

**Polish:**
- The beetle line (perceptron, mlp, resnet) now has plum shells via the new `clean2.rehue`, so it no longer
  shares the optimiser line's brown + mint.
- sgd's rim is now 0% near-black (a ball has no feet, so ground contact is not kept dark there).
- The new GPT fronts measure 12% near-black on the rim (xhigh was 35.9%).

**Critic script numbers for the C1 fronts after round 4:**
- Interior speckle: mean 1.7, median 1.2, max 7.0.
- Near-black rim: mean 7.5%, none over 30%.
- Colours at most 15; eye pairs detected on all five new fronts.

Battle shots: `c1_ingame_r4_01..04`. Menu faces and icons for the five new fronts come from faces.py
(SPR-C2), using the updated HEAD_C1.
Not done this round:
- The qwen / qwen_max faces among the lanterns and the adam / adamw / mlp simplification are unchanged.
- The xhigh coins reduced to a dull bronze.

### SPR-C2 round 3c (must-fix list after the re-grade)
- AGI: no figure any more: a floating lantern-orb of pearl light with a calm face (amber eyes, small smile; hand-placed convention eyes) inside one ring of twelve square/round token beads, open at one point; true rear back (`c2r3_agi_v3_*`).
- nanoGPT: redrawn as the middle glass axolotl (fin-gills, no pointed ears) from minGPT and nanochat as references (`c2r3_nanogpt_v3_*`).
- AlexNet: mane of five flat steel plates in value steps, clear roaring face; new back (`c2r3_alexnet_v3_*`).
- Red cross removed: Patch is a plaster with a stitched coral heart, Big Patch's strip has teal stitches, Max Patch is a gold case with a green leaf sprout; the procedural `medicine` template in itemIcons.ts is a plaster with a heart. Scan of all PNGs under public/assets for red crosses on a light ground (`scratchpad/sprites/spr_c2/r3/redcross2.py`): the only real hits were these two item icons (fixed); other matches are false positives (resnet_back 3x4 gem, bert_front 4x3 muzzle detail, exterior_rain.png brick pattern at tile (2,74)) or unused source paintings (llmmon/mythos/generated/title_screen_claude_orange_final.png, storyboard_3_first_quests_and_early_gameplay.png).
- Minis: Proxy student has a navy cap with a gold tassel and a 2x2 medal (reads at 16 px); BPE gold seams vs Byte mint dots; LSTM amber arch; nanoGPT speed streaks; Momentum streaks; GPT 5.5 / Thinking / xHigh and the Gemini twins rebuilt from SPR-C1's redesigned fronts with features (gold bead / two antenna beads / crown; blue and pink halves, gold sash).
- Names: `fitName()` (ui/text.ts) never drops words: dialog font, condensed, mini caps, then two mini lines. Used in the party menu, the storage party column and the PromptDex list (Perceptron Mk I, Mistral Medium, Positional Encoding, Boltzmann Machine now show in full; `c2_ingame_8_party_full_names.png`, `c2_ingame_7_storage_*`). The battle HUD already fits the longest names (condensed dialog font, 77 px).
- Rims: inception 21%, bpe 12% near-black.

### SPR-C1 round 5 (last polish, hand edits in `mons_c1.POST`)
- gpt_5_4_mini (front and back): the leaf ears and tuft are replaced by a rounded teal head-cap, two short
  rounded fins and a floating gold coin, so it matches the 5.5 line. The rest of the sprite is untouched.
- gemini_flash: the rose twin is drawn one value step darker. The light blue twin has a cream face with 2x3
  navy eyes and a smile; the rose twin has a pink face mask with plum eyes.
- gpt_5_5_xhigh: the crown coins are recoloured from bronze/plum to the line's gold (front and back).
- All still 15 colours or fewer, 0 semi-transparent pixels.

### SPR-C2 final polish
- AlexNet back: the mane repainted as the same five flat steel plates (seen from behind) as the front (`mons_c2.plates`).
- GPT 5.5 Thinking mini: a four-coin gold arc across the top, so it no longer matches GPT 5.5 at 16 px.
- AGI: a soft gold inner glow ring inside the orb and darker amber 3x4 eyes that show at 1x.
- Minis rebuilt after SPR-C1's last front tweaks (gpt_5_4_mini ears, gemini_flash); roster and icon sheets regenerated.
