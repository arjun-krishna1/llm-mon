
## SPR-A: overworld characters (chars/*) and map set pieces (fx vehicles)

**Round 3 (after critic 1: A 0 / B 25 / C 59 / D 8).** Generator: `tools/art/sprites/folk.py` (renderer), `folk_hair.py` (40 hair/hat styles, redrawn for the new skull), `folk_cast.py` (cast, props, `build()`, `check_silhouettes()`, `clean_vehicles()`), `mascot.py` / `mascot_poses.py` (Proxy), `chars.py` (`hound_face`, `hound_clean`). Frame size, layout, frame counts and the feet line (shoe y20, ground y21) are unchanged, so no loader, map or engine change was needed. tsc, eslint on assets.ts, and a vite build all pass.

Measured with the critic's own scripts (`scratchpad/sprites/critic1/measure.py`) after this round:
- **Front silhouettes: 83 distinct of 91 sheets** (round 2: 36). The 8 non-unique sheets are `player_run` (player's own run sheet) and six named/generic pairs that do not share a map screen: man_d/labhead_b/elder_b, cameo_sam/techie_f, coach/Rumelhart, man/Ioffe, mover/Howard, cameo_demis/jacket. No two named characters share a silhouette. `folk_cast.check_silhouettes()` prints the groups on every build and fails the build if two named characters collide.
- **topTouch = 0 on every sheet.** sideTouch = 0 on every person; the only side touches left are Proxy's tail/cloth props and the hound's body (both deliberate, both 16 px wide creatures).
- **Edge ink** (share of outer outline pixels with luma < 40): at most 0.15 on every person (round 2: 0.09 to 1.00). Proxy is 0.39-0.40 (its eyes and the ground line); the hound is 0.85 because its fur is near-black by design.
- At most 15 colours and no semi-transparent pixels on every sheet.

**What changed**
1. **Body variants.** Heights: adult, tall-lean (longer legs, 1 px arms), small adult, stooped elder (lower head, cane), and kids 3 px shorter than adults. Builds: lean, regular, broad (square shoulders to the frame margin), stout (wide stance, belly). Costumes: short coat, long coat to the ankle (the hem kicks out on step frames), robe, fitted women's tops, skirt, A-line dress, long skirt, hakama. Each named character has its own combination.
2. **Heads inside the frame.** Skull 10x9 with 1-px ears. The crown starts at row 2 (outline on row 1), hair stays in x2..13, and a final pass keeps columns 0/1/14/15 and row 0 empty, so nothing clips (rival's visor and player's hair included).
3. **Faces.** 1x2 dark eyes on rows 4-5 of the head under a fringe broken into locks, with a lit brow pixel above each eye. Tan, medium and deep skin also get a pale eye-white pixel beside each pupil, so the face reads at 1x on clerk, labhead_e, cameo_demis, man, man_e, woman_c and Vaswani. The deep skin ramp is lifted and a warm medium-brown ramp was added for Vaswani.
4. **One outline rule.** The outer outline is the darkest tone of the material it borders; when that would be ink (luma < 44), the material's shadow is lifted instead. The palette cap may never merge an outline tone into ink. Ink only under the shoes.
5. **Back and side views.** Backs show a nape with locks, ear tips and a collar band, and long hair hangs past the shoulders (Li, ace_f, woman). Howard's back now shows hair. Sides keep the nose, ear and eye inside the frame, with the near arm outlined against the body.
6. **Props on the standing frame.** Busker's guitar (neck past the shoulder), scholar's and Russell's book, mover's box, guard's badge and epaulettes, coach's whistle, canes for elder and grandma, Shannon's juggling ball, angler's rod over the shoulder, aide's clipboard, commuter's briefcase, barista's cup, Sennrich's mallet, Turing's paper tape, Tess's tablet, hiker's frame pack showing at the shoulders, van den Oord's headphones over the hair, ace_f's hairband.
7. **Women.** Fitted tops; skirts, A-line dresses and long skirts; long, bob, clipped, bun, top-bun, ponytail and high-ponytail hair; small/lean builds.
8. **HalluciHound.** Fur lifted to the battle sprite's violet slate. Floating specks and lone flecks removed; exactly three 2x1 glitch dashes per frame. Close glowing eyes and a muzzle on the front frames.
9. **Proxy and Proxy poses** redrawn through `mascot.py` / `mascot_poses.py` to match `mons/proxy_mascot_front.png`: cream fur with a peach shade and a scalloped fluffy edge, orange-gold ears and bolt tail, bigger 2x3 blue eyes with a shine, orange patches, a warm brown outline. Frame layout and count are unchanged. The v1 code is kept in `tools/art/sprites/archive/`.
10. **trainer_m** is now dark hair, a grey beanie and a teal windbreaker with dark trousers, as agreed with SPR-B; the red-cap/red-shirt look is gone.

**Named characters: map sheet vs current battle sprite**
| character | overworld now | note |
|---|---|---|
| player | near-black spikes with a navy highlight, orange hoodie, teal headphones, jeans, red shoes | |
| rival (map) | orange swept spikes, white visor, teal jacket; lean | battle `rival_front` is unused/old (SPR-B) |
| yilong | dark-brown mop with a cowlick and side part, charcoal bomber, light tee stripe, grey trousers | |
| prof / Karpathy | dark-brown tufted hair, clear-rim glasses, long white coat over a green shirt, jeans; tall | |
| Rumelhart | thin ash hair over a visible part, mustard cardigan; tall | |
| Shannon | grey wavy hair, green waistcoat, red bow tie, juggling ball; small, lean | |
| Bengio | grey curls, glasses, olive jacket, burgundy scarf | battle: SPR-B adds glasses |
| Ioffe | black hair, sky-blue shirt, grey vest, khaki trousers | battle: SPR-B makes the hair black |
| Hinton | white swept hair, ankle-length navy coat, grey scarf; tall, lean | |
| van den Oord | orange-blond curls at the sides, teal headphones over the hair, teal hoodie, orange shoes | |
| Vaswani | black hair and beard trimmed to the jaw, warm medium-brown skin, long forest coat, mustard scarf; tall | battle: SPR-B matches skin and hair |
| Sennrich | brown floppy hair and beard, red shirt, brown apron, mallet; broad | |
| Radford | brown spiky hair, ankle-length navy coat; lean | |
| Howard | thinning sandy combover, clear glasses, orange zip jacket, navy trousers; stout | battle: SPR-B changes hair and glasses |
| Li | long straight black hair past the shoulders, ankle-length crimson coat; lean, fitted | battle: SPR-B makes the hair black |
| Russell | white neat hair, navy suit, sky tie, book under the arm | |
| Turing | dark-brown short hair, brown coat, scarf, paper tape; lean | |
| Norm | grey neat hair, glasses, light-blue shirt, tie, lanyard; stout | |
| Tally (overfit_admin) | blond slicked back with volume, long white coat with gold trim and epaulettes; broad | |
| Margin | brown bob, long maroon coat with gold trim; small | battle coat to be recoloured maroon (SPR-B) |
| grunt m | light skin, white headband, brown spikes, white/gold track suit; broad | matches battle |
| grunt f | red high ponytail, white top, gold trim | |
| engineer | light-warm skin, yellow hard hat with ridge, navy shirt, orange hi-vis; broad | matches battle |
| ace_f | long blond hair with a navy hairband, white top, navy skirt | |
| trainer_m | dark hair, grey beanie, teal windbreaker | agreed with SPR-B |
| tess, sensei, nurse, grandma, elders, hiker, angler | kept as the critic asked; only re-fitted to the new head and margin | |

**Ten weakest remaining (honest).**
1. The hound is still a near-black dog with a 16-px-wide body that touches the side columns; its edge ink is 0.85.
2. Proxy's tail and cleaning-cloth poses reach the frame edge; the fluff tufts are only 1 px deep.
3. Six generic/named silhouette pairs remain (listed above). None of them shares a screen today, but they are not unique in solid black.
4. Glasses on a 16-px face read as a light band rather than two lenses (prof, Norm, Howard, Bengio).
5. Kids are a 2-row chest; they read as kids, but the arm swing has little room.
6. The long coat does not swing in the side view beyond a 1-px hem kick.
7. Beards in side view are a block.
8. The stealth hood is still mostly a dark mass with sunglasses.
9. Vehicles were only cleaned (palette, outline), not redrawn.
10. The professor's tall build and Hinton's tall-lean build differ by 1 px of arm width; hair and coat colour carry most of the difference.

**Review files** (`docs/reviews/sprites2/`): `a_chars_01..16.png` (before | after at 4x, every sheet labelled), `a_vehicles_3x.png`, in-game `a_ingame_01_soma`, `02_menlo`, `03_gym1`, `04_toronto_snow`, `05_seattle_rain`, `06_interior_center`, `07_walk_strip`, `08_crowd_4x` (Hayes Valley), `09_seattle_crowd_4x`.

**Needs another session**
- **Battle (SPR-B):** Ioffe and Li hair black; Howard thinning sandy hair with clear glasses; Vaswani medium-brown skin with black hair; Margin maroon coat; Bengio glasses (and remove the ear blob); `trainer_m_front` dark hair, grey beanie, teal windbreaker; `rival_front` to match the orange-hair, white-visor map rival, or drop it from the preload.
- **Maps:** reassign these NPC placements in `tools/maps/*.py` so that no two people on one screen share a body. Hayes Valley still shows `man` three times. Entries marked "has its own sprite" name an NPC that already has a dedicated sheet but uses a generic one.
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
