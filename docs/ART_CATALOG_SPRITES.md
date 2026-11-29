# ART catalog — sprites, battle art, UI (ART-SPR)

Rebuild everything with one command (≈4 s, no network):

```
python3 tools/art/sprites/build.py            # assets + previews
python3 tools/art/sprites/build.py --no-preview
```

Sources: `tools/art/sprites/*.py` (chars, mons, battle, fx, ui, screens,
font, preview). Generated paintings used as *sources* live in
`tools/art/gen/raw/spr_*.png` (made once with `tools/art/gen/imagegen.py`;
the build only reads them). Everything except creature sprites is snapped to
`tools/art/palette.py`. Review sheets: `tools/art/sprites/preview/`.

All paths below are relative to `public/assets/game/`. Texture keys = path
without extension (matches `src/game/assets.ts`).

## Overworld characters — `sprites/chars/<id>.png`

48×96, 3 cols × 4 rows of 16×24 frames, row-major frame index = `row*3+col`.

| row | facing | frames (col 0,1,2) |
| --- | --- | --- |
| 0 | down | stand, step-A, step-B |
| 1 | up | stand, step-A, step-B |
| 2 | left | stand, step-A, step-B |
| 3 | right | stand, step-A, step-B |

- Walk cycle: stand → A → stand → B. Feet bottom (incl. outline) on y=21 of
  the stand frame (2px above the frame bottom); **step frames are baked 1px
  higher** (a built-in walking bob) — the engine should not add its own bob.
- Anchor: draw the frame with its bottom 16px on the tile (origin x=0.5,
  y=1 with the frame placed at tile bottom, or top-left at tileY-8).
- Side views are true profiles; right = mirrored left profile.
- Ids: `player` (dark tousled hair, orange hoodie, teal headphones round the
  neck, jeans, red sneakers), `mom` (brown hair, green top, white apron, yellow
  dress), `prof` (brown swept hair, glasses, lab coat over green shirt), `aide`
  (blond bowl cut, lab coat, blue shirt), `boy` (green cap, yellow tee,
  shorts), `girl` (blond pigtails, pink top, violet skirt), `man`
  (short hair, green shirt), `woman` (long dark hair, red dress), `elder`
  (bald, grey tufts + moustache, brown cardigan), `techie` (green beanie,
  glasses, dark hoodie), `nurse` (Model Center: teal uniform, white cap, bun),
  `clerk` (Token Mart: violet apron, ponytail), `trainer_m` (spiky blond, red
  tee, shorts), `trainer_f` (brown bob, red beret, blue top, white skirt).
- **Construction (since the "more human" redo; built by
  `tools/art/sprites/people.py`):** each figure is about one tile wide, the
  size of an 8–9px head on an 11–12px body, seen from a 3/4 top-down angle.
  The top of the head is a large shaded hair mass. The face is only the lower
  3–4px strip, with two 1×2 dark eyes at x=6 and x=9 (a 2px gap; audit pass,
  see `docs/ART_AUDIT.md` — at the old x=5/x=10 dark hair swallowed them and
  some faces read as blank strips): no highlights, blush, nose or mouth on
  the front view. Eyes are re-stamped after the hair, so no hair style may
  cover them, and glasses are frames round the eyes, never lenses over them. Shoulders, separate 1px arms with hands, a torso with clothing
  detail, two legs with a gap, and shoes in their own colour are all drawn.
  There is a 1px dark outline and 3-tone shading lit from the top-left.
  Side views are profiles: one eye, a nose pixel, the near arm over the
  torso, and scissoring legs. Walk frames move the legs and swing the arms.
- **Heights:** kids span y≈2…21 (tufts and hats reach y=1), adults y≈1…21 (y=0 with tufts). The
  elder stands 1px lower, with his head pushed forward in profile. Feet outline
  is on y=21. The figure's opaque width is ≈12px (x 2–13).
- **Skin tones vary across the cast** (four ramps from `SKIN`/`SKIN_DEEP`).
  Identity cues are kept: player (dark tousled hair, orange hoodie with
  drawstrings, teal headphones round the neck, jeans, red sneakers), mom
  (shoulder-length brown hair, green top, white apron, yellow skirt), prof
  (swept brown hair, glasses, lab coat over green), aide (blond, lab coat),
  nurse (bun + white cap, teal dress), clerk (ponytail, violet apron),
  rival Dana (auburn, white visor with teal brim, teal zip jacket), and so on.
- **Engine notes:**
  - Heads are smaller now. Put the emote bubble with its bottom ≈1px above
    the head top: frame y −15 for kids, −16 for adults (it was −16 for the
    old chibi).
  - `fx/shadow.png` (16×8) still fits, but its ellipse is wider than the
    12px figure, so a 12–14px shadow would be tighter.
  - `fx/grass_overlay` (rows 9–15 of the tile) now covers shoes and shins,
    which is the intended look.
- `hallucihound` — same 48×96 layout, a quadruped for the Route 101 rescue
  cutscene. Reads as a near-black glitch hound: dark slate fur
  (`#20222e`/`#363a4c`), magenta glitch streaks (`#e06c98`/`#a83c6c`),
  red/magenta eye glow, only a small cream muzzle/brow accent, white fangs and
  claws. Fills the 16px width; side rows are a dog in profile (raised head,
  4 legs, near legs lighter); steps A/B are a diagonal-pair prowl. 2–3 stray
  magenta glitch pixels change every frame, so it flickers while prowling
  (and when cycling stand/A/B in place). Same 1px bob on step frames.
- `rival` (key `chars/rival`, 48×96, standard layout) — Dana, the
  neighbour kid / rival: short choppy auburn hair poking out of a white
  sports visor with a teal brim, teal zip-up jacket with a white zipper,
  dark leggings, white sneakers.
- **ART-C2 additions** (same construction, `people.py`, appended after the audited cast,
  which is unchanged): `yilong` (rival: messy dark hair swept to one side, open charcoal
  bomber over a black tee with a small white star patch, grey jeans, white sneakers; teen
  height like Dana), `leader_rumelhart` (grey-brown hair, open mustard cardigan over a white
  shirt, red arrow pin, brown slacks), `leader_shannon` (voluminous grey waves, white shirt,
  dark green waistcoat with brass buttons, red bow tie), `overfit_m` / `overfit_f` (Team
  Overfit: white track jacket with gold collar, zip, shoulder stripes and a gold bar-chart
  emblem; he has a gold headband and white track pants with a gold stripe, she has an auburn
  ponytail and white shorts over dark leggings), `overfit_admin` (swept blond, long white
  coat with gold epaulettes over black), `norm` (Director Norm: salt-and-pepper hair, light
  blue shirt with rolled sleeves, navy tie, gold lanyard with a white ID badge), and generic
  NPC bodies for the cameo / egg NPCs: `barista` (ponytail, white tee, brown apron), `vc`
  (blue shirt, grey fleece vest, khakis), `founder` (blond messy hair, black hoodie, jeans),
  `busker` (red flannel, acoustic guitar slung across the body), `commuter` (cream trench
  coat, bag strap), `guard` (navy uniform and cap, gold badge, belt).
- **ART-C3 additions** (`people.py`, appended; the earlier cast is unchanged): gym leaders
  `leader_bengio` (silver ponytail, glasses, tweed coat, burgundy scarf), `leader_ioffe` (dark
  hair, sky-blue shirt, grey utility vest, khakis), `leader_hinton` (white hair and short beard,
  navy dojo robe over red, grey scarf), `leader_vandenoord` (blond, teal hoodie, headphones,
  orange sneakers), `leader_vaswani` (black hair, beard, long green rain coat, gold scarf),
  `leader_sennrich` (light brown hair, beard, red shirt, leather apron); the Frontier Four
  `league_radford` (tousled brown, slate coat over charcoal), `league_howard` (sandy hair,
  glasses, orange track jacket), `league_li` (long black hair, crimson coat), `league_russell`
  (silver hair, navy suit, tie and lanyard); `turing` (dark side-parted hair, brown tweed coat
  over a cream vest); seven generic lab-head cameo bodies `labhead_a` … `labhead_g` (overworld
  only, no portraits, no likenesses: navy shirt / grey hoodie / grey-haired coat / red hair and
  glasses / crimson top under a white coat / green quarter-zip / violet bomber); gym-trainer
  archetypes `ace_m`, `ace_f`, `scholar`, `engineer` (yellow hard hat, hi-vis vest),
  `kid_scientist` (kid height, goggles), `ninja_student` (kid height, red headband), `hiker`
  (red beanie, beard, big pack), `commuter_f` (black bob, tan trench, bag strap). New details:
  `det_scarf`, `det_beard`, `det_goggles`, `det_hivis`, `det_backpack`. Review:
  `preview/c3_chars_4x.png`.
- `proxy` (key `chars/proxy`, 48×96, standard layout; `tools/art/sprites/mascot.py`) —
  Proxy's mascot form for towns: a small round white-and-gold puffball (gold-tipped ears,
  gold forehead star, big blue eyes, pink cheeks, gold chart-arrow tail), matching
  `mons/proxy_mascot_front`. It HOPS instead of walking: col 0 = sitting (1px wider and
  lower), cols 1 and 2 = the same mid-hop frame 3px up — so stand→A→stand→B is a 2-frame
  hop. About 12px wide and 13px tall; bottom outline on y=21 like the people.
- `player_run` (key `chars/player_run`, 48×96, same layout/rows/cols as
  `player`): running variant — head and shoulders lean 1px forward on side
  views, stride 1.5× the walk (3px, not a split: fixed in the audit), feet lifted 2px on front/back views,
  arms pumping. Col 0 = passing pose, cols 1/2 = full strides; cycle
  0→1→0→2 at the run speed. Same baked 1px bob on cols 1/2.

## Creatures — `sprites/mons/`

| file | size | notes |
| --- | --- | --- |
| `<id>_front.png` | 64×64 | enemy view, faces left, bottom-anchored (feet ≈ y=61), centred |
| `<id>_back.png` | 64×64 | player's creature from behind, enlarged ~1.3×; bottom ~18% cut off by the frame edge (as GBA) |
| `<id>_icon.png` | 32×16 | 2 frames of 16×16 (frame 1 = 1px bob). NB plan said 32×32; the lead brief and `assets.ts` (`auto2`) use 32×16. Since ART-C2 every icon is a **head-and-shoulders crop** of the front painting (`tools/art/sprites/icons.py`, run by `build.py` after the creature modules): a square window over the top of the body centred on the head, reduced straight to 16×15 with `mons2.reduce_mode` and re-inked, so creatures read at 16px instead of becoming balls or 1px lines. Per-creature windows: `icons.WINDOW`; round creatures use the whole body (`icons.WHOLE`) |

Ids: `claude_fable`, `gpt_5_5`, `glm`, `hallucihound`, `gemma_4`,
`gpt_5_4_mini`, `mistral_medium`, `gemini_flash`, `claude_haiku`,
`claude_opus`, `command_a`, `deepseek_flash`, `deepseek_pro`, `glm_max`,
`gpt_5_5_xhigh`, `kimi`.

- ART-C3: the whole roster (107 species) now has front, back and icon; the last 41, including
  the six legendaries (larger 64×63 box) and AGI (soft, ink-free edges, mirrored back), are
  listed in `docs/ART_CREATURES.md`. Small fixes: grok_heavy, resnet, gelu and perceptron_mk1
  get hand-placed 2×3 eyes (`TUNE['final']` / `mons2.eyes`), and the pinned
  `overfit_grunt_f_front` gets two hand-placed eyes on top of the pinned file at build time
  (`portraits.PEOPLE[...]['pin_fix']`; the pinned PNG itself is untouched).
- ART-C2 creature fixes (see `docs/ART_AUDIT.md` item 4): `calm.py` filters for backs
  (`unstroke` + `calm` on the Proxy backs' white fur, `calm` on glove/softmax, `keep_main`
  drops residual's detached arc on the back), claude_sonnet's back regenerated with the black
  coat dominant, gelu regenerated in a compact pose. All are `TUNE` entries in `mons2.py`.
- `tools/art/sprites/polish.py` runs after `mons.py`/`mons2.py` in `build.py`
  and fills 1–3px transparent pinholes enclosed by a body (they showed the
  battle background through as bright specks); `dropout` is exempt (its holes
  are the design).
- Colour count: set 2 (`mons2.py`) is ≤15 colours + the dark outline. Set 1 (`mons.py`,
  the 16 sprites above) is **about 30 colours** (median cut to 15, then the re-inked outline
  is tinted per pixel and eye accents are repainted). ART-C2 tested a straight cut to 16
  colours side by side: the starters lost their eye colours (Fable's orange eyes went brown,
  GLM's green eyes went dull), so set 1 keeps its colours and **the stated limit for set 1
  is ≤32**. Old statement for reference:
- ≤15 colours + dark outline each; checkerboard artefacts flood-removed; thin
  aura wisps removed by morphological opening (mistral, haiku, kimi, hallucihound); specks
  and orphan pixels dropped; eye colours re-painted after quantisation
  (claude_fable, glm).
- Starters were re-generated on magenta from their card art (no card cut-out
  halo). True back views were generated for every species except
  `hallucihound` (enemy-only; its back is a mirrored, enlarged front).
- **Set 2 (ART-C, the full roster):** `tools/art/sprites/mons2.py`, run by
  `build.py` after `mons.py`. Sources `tools/art/gen/raw/mon_<id>_front.png` /
  `_back.png`; prompts (with the previous evolution stage as the design
  reference) live in `mons2.PROMPTS`. Same file contract. Reduction is
  `mons2.reduce_mode` (dominant colour per block with a contrast bonus for
  eyes/gems, k-means palette ≤15 colours, despeckle, re-inked outline), not
  the box average used for set 1. Proxy (`proxy_mascot`, `proxy_student`,
  `proxy_needle`, `proxy_ascendant`) is never the player's, so
  `proxy_ascendant` has a mirrored-front back. Gallery and status of every
  roster entry: `docs/ART_CREATURES.md`; review sheets
  `preview/creatures_gallery_3x.png` and `preview/battle_c_<line>_4x.png`.
- Suggested placement on 240×160: enemy front top-left at (144,4) over
  `platform_enemy` at (112,50); player back top-left at (32,48) over
  `platform_player` at (-8,96).

## FX — `sprites/fx/`

| file | size | layout |
| --- | --- | --- |
| `emote_exclaim.png` | 16×16 | speech bubble with red "!"; draw above the head (frame y-16) |
| `grass_rustle.png` | 64×16 | 4 frames: blades part, leaf bits fly, settle |
| `grass_overlay.png` | 16×16 | front tall-grass blades on rows 9–15; draw over a character's feet (depth above character). Auto-uses ART-EXT's `tall_grass*` tile lower half once `tilesets/exterior.catalog.json` exists (rebuild) |
| `item_ball.png` | 16×16 | ground item: small Prompt Orb + shadow |
| `shadow.png` | 16×8 | translucent ellipse (palette SHADOW), for jumps/ledges |
| `orb_throw.png` | 64×16 | Prompt Orb frames: 0 closed, 1 tilt-left, 2 tilt-right, 3 open (lid up, glow) |
| `orb_big.png` | 128×32 | the same Prompt Orb at 32×32, 4 frames: 0 closed, 1 tilt-left, 2 tilt-right, 3 open (lid hinged back, glow). For the starter-select satchel pockets and the catch close-up. Orb body fills ~29px; centre (15.5, 15.5) |
| `emote_question.png` | 16×16 | same bubble as `emote_exclaim`, blue "?" |
| `emote_heart.png` | 16×16 | same bubble, pink heart |
| `emote_dots.png` | 16×16 | same bubble, "…" (three navy dots) |
| `emote_music.png` | 16×16 | same bubble, violet music note |
| `truck.png` | **48×40** exactly | "Mythos Movers" truck (3/4 view facing left/down, cream cargo box with an orange diamond + "MM" livery). One clean sprite: a single connected opaque region, alpha strictly 0/255, opaque bbox x 2–45, y 0–39 (wheels touch the bottom row). Safe to tween as one image (drive away to the left); also usable split into 16px tiles |
| `satchel.png` | 16×16 | professor's satchel on the ground |

Prompt Orb design: faceted crystal sphere, amber upper dome, teal lower dome,
steel equator ring with a teal prompt-gem. Original — not a red/white ball.

## Battle — `sprites/battle/`

| file | size | notes |
| --- | --- | --- |
| `bg_grass.png` | 240×112 | banded sky + clouds, tree line, meadow; draw at (0,0); message box covers y≥112 |
| `platform_enemy.png` | 128×32 | grass pad |
| `platform_player.png` | 128×32 | grass pad |
| `trainer_back.png` | 256×64 | 4 frames 64×64: 0 idle, 1 wind-up (orb in hand), 2 release, 3 follow-through. Matches the overworld player: dark navy hair, orange hoodie, teal headphones round the neck |
| `prof_front.png` | 64×96 | intro portrait, full body, bottom-anchored |
| `player_front.png` | 64×96 | **new**: intro-stage portrait of the player (same person as `trainer_back` and `chars/player`), facing the viewer and waving; same scale as `prof_front` |
| `trainer_m_front.png`, `trainer_f_front.png` | 64×64 | opponent trainer fronts, full body |
| `rival_front.png` | 64×64 | rival Dana, arms crossed, smirk; same visor/jacket as `chars/rival` |

**ART-C2 portraits** (`tools/art/sprites/portraits.py`, all 64×64, full body, bottom-anchored,
same placement as `trainer_m_front`; frozen in `tools/art/sprites/pinned/` like the owner-approved
set, so rebuilds never change them):

| file | who |
| --- | --- |
| `yilong_front.png` | rival Yilong: smug, likeable teen founder; messy dark hair, open charcoal bomber with a small star-comet patch over a black tee, one hand in a pocket, two-finger wave. An original character, not a likeness |
| `rumelhart_front.png` (+ copy `leader_rumelhart_front.png`) | Gym 1 leader: patient ex-teacher, mustard cardigan, red downward-arrow pin, chalk in his raised hand |
| `shannon_front.png` (+ copy `leader_shannon_front.png`) | Gym 2 leader: playful tinkerer, green waistcoat, red bow tie, juggling red/blue/yellow balls |
| `overfit_grunt_m_front.png`, `overfit_grunt_f_front.png` | Team Overfit field agents: white-and-gold track jackets, gold bar-chart emblem; proud, friendly (thumbs-up / clipboard) |
| `overfit_admin_front.png` | Admin Tally: long white-and-gold coat, gold epaulettes, tablet with a rising line chart |
| `director_norm_front.png` | Director Norm: sincere middle-aged executive, rolled sleeves, navy tie, gold lanyard, welcoming open hand |

The leader portraits are homages: original designs that suggest the role, never the real
person's face. The engine's trainer data uses `rumelhart_front` / `shannon_front`; the
`leader_*` copies are the same image under the names in the ART-C2 brief.
How they are made: generated with 2–3 pinned portraits as references (6× nearest upscales in
`tools/art/gen/raw/refs/`), reduced with `mons2.reduce_mode` (dominant colour per block, ≤16
colours, solid `#28222e` outline), then the face is hand-placed (`portraits.paint_face`: 2×2
eyes, dark top row and a blue-grey lower pixel like the pinned set, brows, mouth) because the
generator's small eyes do not survive 64px. Review: `preview/c2_portraits_battle_4x.png`,
`preview/c2_portraits_lineup_4x.png`.

**Battle backgrounds for stage 2+** (`tools/art/sprites/battle_bgs.py`): `bg_gym` (Gradient Gym:
chalkboards with downhill arrows, honey wood floor), `bg_station` (Caltrain platform, double-decker
train, concrete), `bg_campus` (Scorewell Labs lobby, glass wall, gold bar-chart screen, polished
floor), `bg_library` (bookshelves, ladder, lamps, dark wood floor, red rug). Each 240×112, drawn at
(0,0) like `bg_grass`. Each has its own pads, 128×32, drawn at the grass pads' positions:
`platform_enemy_<id>.png` / `platform_player_<id>.png` (`gym` with a white chalk ring, `station`
with a yellow safety ring, `campus` with a gold inlay ring, `library` a round red rug). Review:
`preview/c2_backgrounds_4x.png`.

**ART-C3 portraits** (`portraits.py`, 64×64, full body, bottom-anchored, pinned in
`tools/art/sprites/pinned/`, made exactly like the ART-C2 set: 2–3 pinned refs, mode reduction,
hand-placed face). Original characters that suggest the role, never a likeness:

| file | who |
| --- | --- |
| `bengio_front.png` | Gym 3 (Embedding): gentle scholar, silver ponytail, round gold glasses, tweed jacket, burgundy scarf, open book |
| `ioffe_front.png` | Gym 4 (Norm): calm engineer, sky-blue polo, grey utility vest, holds a brass init dial |
| `hinton_front.png` | Gym 5 (Backprop Dojo): tall dojo master, white hair and beard, navy robe, red belt, grey scarf, scroll, two-finger teaching gesture |
| `vandenoord_front.png` | Gym 6 (Wave Tower): sound engineer, wavy blond hair, teal sound-wave hoodie, headphones, tuning fork |
| `vaswani_front.png` | Gym 7 (Attention): dark beard, long green rain coat, gold scarf, a large gold key |
| `sennrich_front.png` | Gym 8 (Token Works): letterpress master, checked shirt, leather apron, wooden type block |
| `radford_front.png` | Frontier Four, Scale: slate coat over a charcoal hoodie, stopwatch |
| `howard_front.png` | Frontier Four, Fine-tuning: glasses, orange track jacket, whistle, big wrench |
| `li_front.png` | Frontier Four, Evaluation: long black hair, crimson coat, gold rosette, magnifying glass |
| `russell_front.png` | Frontier Four, Alignment: silver hair, navy three-piece suit, lanyard, thick textbook, "wait" palm |
| `karpathy_front.png` | Champion: the same man as the pinned `prof_front` (swept brown hair, glasses, lab coat, green tee, jeans) in a battle pose, coat flaring, pointing; generated with `prof_front` as the first reference. `trainers.ts` still uses `prof_front` for the champion: switch the sprite key to use it |
| `turing_front.png` | Secret boss: 1940s look, tweed jacket, sweater vest, a white chess knight, a loop of paper tape |
| `ace_m_front.png`, `ace_f_front.png` | Ace Trainers: navy/white jackets with gold trim, gloves (her orb recoloured to the game's violet prompt orb) |
| `scholar_front.png`, `engineer_front.png`, `kid_scientist_front.png`, `ninja_student_front.png`, `hiker_front.png`, `commuter_f_front.png` | gym-trainer archetypes; the kid and the dojo student are drawn shorter (box 62×50 / 62×56) |

Review: `preview/c3_portraits_battle_4x.png` (each on its own background) and
`preview/c3_portraits_lineup_4x.png` (next to the pinned set).

**ART-C3 battle backgrounds** (`battle_bgs.py`, 240×112 + `platform_enemy_<id>` /
`platform_player_<id>` 128×32 in the floor's own ramp): `bg_league` (white marble hall, blue
banners, gold inlay ring), `bg_snow` (pine clearing, snow field), `bg_rain_city` (rainy harbour
street, needle tower, wet cobbles), `bg_datacentre` (server-rack aisles, raised floor tiles),
`bg_dojo` (paper screens, snowy pines, tatami), `bg_tower` (night tower top, ripple carvings,
cyan ring pads), `bg_water` (calm lake; ripple-ring pads), and `bg_leaderboard`, drawn in code
(`battle_bgs.leaderboard`, no generation): the Leaderboard World of SAFETY_ARC §5, a pale
silent world whose floor is a ranking table (alternating rows growing towards the viewer,
column rules converging on one vanishing point, small mint/grey bar cells, the top row faintly
gold), a matching ceiling of faint rows, and one huge chunky number `100.0` hanging in the sky
(the enemy stands in front of it). Calm, clean, eerie; no faces. Review:
`preview/c3_backgrounds_4x.png`.

`player_front`, `prof_front`, `trainer_m_front`, `trainer_f_front`,
`rival_front` and `trainer_back` are naturalistic people: normal teen/adult
proportions, small eyes, real hands and clothing folds. They were generated from the earlier
designs as references and reduced like the creature sprites: box
downscale, ≤16 colours, magenta fringe removed, and a solid 1px `#28222e`
outline. They keep their own reduced colours, as the creatures do: snapping
them to the tile palette turned olive and grey cloth brown. `player_front`
also gets a small face clean-up (eyes and fringe).

## UI — `ui/`

### Badges (final, ART-C3)

`ui/badge_<id>.png` (16×16) and `ui/badge_<id>_big.png` (32×32) for `gradient likelihood
embedding normal chain wave attention merge`, built by `tools/art/sprites/badges_final.py`
(also run by `build.py`; replaces the placeholders of `tools/ui/badges.py`, same silhouettes
and base colours). Hand-placed pixel emblems at each size on a four-tone enamel face with a
raised rim: a ball rolling down a slope (gradient), a die over probability bars (likelihood),
a tight cluster plus one far point (embedding), a bell curve over a level line (normal), two
joined links (chain), a dilated 4→2→1 tree (wave), an eye (attention), two blocks fusing into
one (merge). Review: `preview/c3_badges_4x.png`. Item icons: the engine has no item-icon slot
yet (the bag lists names only; `fx/item_ball` is the only item sprite), so none were drawn.

### 9-slice frames (24×24, 8px corners, centre 8×8 is flat paper `#fcfaf0`)

| file | look | border thickness (inset) | text inset |
| --- | --- | --- | --- |
| `frame_dialog.png` | navy `#283048` line, light `#a0b8e0` bevel, mid `#40507c` band, navy line; radius 3 | 4px | ≥8px |
| `frame_menu.png` | navy, `#6880b8`, navy; radius 2 | 3px | ≥7px |
| `frame_battle.png` | navy, orange `#fcb060` / `#f07830` band, navy; radius 3 | 4px | ≥8px |

All three have a 1px `#f0ead4` inner shadow on the top/left inside edge.
Dialog box suggestion: 240×48 at y=112, text lines at (12,12) and (12,28).

### HUD plates

Coordinates are pixels relative to the plate's top-left. Baked into the art:
"LV" label, "HP" label + empty bar well, "EXP" label + empty well. The engine
draws name, level number, HP fill, HP numbers, EXP fill.

Both plates are sized so the longest roster name ("DeepSeek Flash", 77 px in
`font_dialog`) plus "Lv100" fit with ≥ 3 px to spare at normal letter spacing.
Text anchors are PxText top-lefts (font_dialog caps occupy rows +1..+9, descenders +10..+11).

`hud_enemy.png` 124×32 (screen position (8,10)):

| element | position |
| --- | --- |
| name text top-left | (9, 2); may extend to x=88 |
| "LV" (baked) | (92, 6), 3×5 |
| level number top-left | (100, 2), up to 3 digits |
| HP fill rect | x=69, y=17, w=48, h=3 |
| status tag (engine-drawn) | (9, 16), 19×7 |

`hud_player.png` 124×44 (screen position (114,68)):

| element | position |
| --- | --- |
| name text top-left | (7, 1); may extend to x=84 |
| "LV" (baked) | (88, 5) |
| level number top-left | (96, 1) |
| HP fill rect | x=66, y=15, w=48, h=3 |
| HP numbers "cur/max" | own row: right-aligned to x=114, top y=19 (no padding spaces) |
| EXP fill rect | x=50, y=33, w=64, h=2 |
| status tag (engine-drawn) | (7, 15) |

HP / EXP bar colours (fill `round(w*frac)` px from the left; empty well is
`#383840`):

| state | rows 0–1 (light) | row 2 (dark) |
| --- | --- | --- |
| green (>50%) | `#60e070` | `#30a048` |
| yellow (20–50%) | `#f8d838` | `#c09018` |
| red (≤20%) | `#f85848` | `#b02830` |
| EXP (2 rows) | `#50b0f8` both rows (or `#50b0f8` / `#2868c0`) | — |

Text colour on paper: `#383840` with shadow `#c8c4b0` (+1,+1).

### Small UI

| file | size | notes |
| --- | --- | --- |
| `cursor.png` | 8×8 | ▶ selection cursor (dark outline, orange core) |
| `arrow_down.png` | 8×8 | ▼ advance arrow (bounce it 1px); also use as pointer over starter orbs |
| `orb_slots.png` | 64×8 | 8 cells of 8×8: 0 empty slot, 1 healthy, 2 status, 3 fainted, 4 healthy-glint, 5–7 healthy (spare glint frames) |
| `type_<id>.png` | 32×12 | chips for `anthropic openai google zhipu deepseek mistral moonshot cohere classic glitch` (ids from `src/game/data/typechart.ts`) |

Types are the labs that make the models (plus `classic` and `glitch`). Chips are
plain coloured pills with text only — no company logos or logo-like marks.
Label = the short name if it fits in 26px (1px of chip colour inside the
border on both sides), else the 3-letter code:
ANT, OPENAI, GOOGLE, ZHIPU, DSK, MST, MSH, COHERE, XAI, META, MSF, ALI, CLS,
GLITCH. Chips also exist for `xai meta microsoft alibaba`.
Ramps: anthropic = ROOF_ORANGE, openai = ROOF_TEAL, google = ROOF_BLUE,
zhipu = ROOF_VIOLET, deepseek = UI_FRAME, mistral = CLOTH_YELLOW,
moonshot = GRASS, cohere = WOOD, classic = ROCK, glitch = CLOTH_PINK/CLOTH_RED.
Regenerate just the chips with
`cd tools/art/sprites && python3 -c "import ui; ui.build_type_chips()"`.
The old `type_neutral/myth/logic/tool/speed/open/vision.png` files are no longer
in the asset manifest and can be deleted.

### Screens

| file | size | notes |
| --- | --- | --- |
| `title_bg.png` | 240×160 | sunset, mythic fox-creature on a crag at right; leave top-centre for the logo; "PRESS START" reads well at y≈136 in cream `#fcf6e2` with dark shadow |
| `title_logo.png` | 160×64 | "LLMMON" (arched, amber→orange, dark + cream outline, teal gem in the O) over "MYTHOS" with diamond ornaments; place at (40,6) |
| `starter_select_bg.png` | 240×160 | open satchel on grass; three empty pockets. **Orb centres: (72,84), (120,84), (168,84)** — draw `fx/orb_big` frame 0 (32×32) centred there (top-left = centre − 16); dialog box covers y≥112 |

### PromptDex and Model Storage

All rects are `(x, y, w, h)` in screen pixels on the 240×160 image. They are
also the `DEX` / `STORAGE` dicts in `tools/art/sprites/screens.py`.

`ui/dex_bg.png` 240×160: dark slate device shell.

| area | rect | notes |
| --- | --- | --- |
| header strip (amber, teal lens LED left, 3 lights right) | (4, 4, 232, 14) | title text area (22, 7, 150, 8), white text with `#c04820` shadow |
| list panel (paper) | outer (6, 22, 116, 132) | inner (10, 26, 108, 124); rows have a 16px pitch with faint divider lines at y = 26+16k−1, giving 7 rows; a 16×16 icon at (10, 26+16k) and text at x=29, y=30+16k |
| display screen (glass + scanlines + floor ellipse) | outer (126, 22, 108, 84) | inner (130, 26, 100, 76); put the 64×64 front sprite at (148, 32); its feet land on the floor ellipse |
| info panel (paper) | outer (126, 110, 108, 44) | inner (130, 114, 100, 36): name, then a type chip at (194, 115), then 2 text lines |

`ui/storage_bg.png` 240×160: server-rack / terminal look. The empty slots
are already baked in.

| area | rect | notes |
| --- | --- | --- |
| box header (teal, ◀ ▶ baked at both ends) | (6, 6, 136, 20) | box name text area (24, 12, 100, 8) |
| grid panel | (6, 30, 136, 110) | **slot grid: 6 cols × 5 rows of 20×20, origin (14, 36), pitch 20**; slot (c, r) top-left = (14+20c, 36+20r); draw a 16×16 icon at +2,+2 |
| info bar | (6, 144, 136, 12) | one text line at (10, 147) |
| party header (amber) | (148, 6, 86, 20) | title text at (166, 12) |
| party column | (148, 30, 86, 126) | **6 slots, origin (152, 34), pitch 20 vertically**; slot i top-left = (152, 34+20i), icon at +2,+2, name at (176, 39+20i); faint underline at y=49+20i |

`ui/slot.png` 20×20: an empty recessed cell (the same one baked into the
grid). `ui/slot_sel.png` 20×20: the selected cell, an amber frame with a glow;
draw it over a slot at the same top-left.

## ART-S3 (stage 3 art gaps, docs/reviews/STAGE3_CRITIQUE.md §6 and §10)

Everything below is new; no existing file, id or catalog name changed (the interior sheet was appended to and its first 1408 tiles are byte-identical). Contact sheet of the whole set: the ART-S3 report.

### Battle backgrounds `bg_gym_tower`, `bg_gym_embed`, `bg_tarmac`, `bg_bay`, `bg_marsh`

`sprites/battle/bg_<id>.png` 240×112 (+ `platform_{enemy,player}_<id>.png` 128×32 in the floor ramp, like the ART-C2/C3 set). Built by `tools/art/sprites/battle_bgs.py` with a new **composed** path (`BGS[id]["wall"]`): only the far wall / scenery band of the generated source is used (cropped, cut to 24 colours on its own, snapped to the master palette), and the floor is drawn in code as a one-point-perspective floor (`floor_kind`: tiles, letter tiles, asphalt with taxi lines, bridge deck with lane lines, boardwalk planks) so pads and creatures sit on a calm, clean floor. Use: `background: 'gym_tower'` etc. in a trainer / battle request (BattleScene discovers every `battle/*.png`).

| id | for | look |
| --- | --- | --- |
| `gym_tower` | Ioffe + the Stream Tower trainers | white tile hall, teal water channel, arched fountain, portholes; white tile floor |
| `gym_embed` | Bengio's Embedding Gym (alternative to `library`) | domed library rotunda, shelves in colour bands, star-map skylight; cream/tan tile floor with engraved letters |
| `tarmac` | Admin Margin (SFO) | golden-hour apron, the Scorewell freighter with its nose open behind, tower, runway lights; asphalt with yellow taxi lines |
| `bay` | Bay crossing trainers | bridge deck rail, suspension towers in fog, far skyline; concrete deck with lane lines |
| `marsh` | Route 237 | reeds and cattails, salt ponds, pylons; boardwalk planks |

Prompts (the shared `battle_bgs.STYLE` suffix is appended to each):

- `spr_bg_gym_tower`: Inside Ioffe's Stream Tower gym, a bright clean hall of glossy white square wall tiles with thin pale-grey grout lines and a teal tile stripe: along the back wall runs a raised teal water channel with a low white rim, and in the centre of the back wall a wide arched fountain sends a smooth arc of clear aqua water from a spout into the channel, a few white tile pillars with teal caps, small round porthole windows of blue sky high up; the foreground is a wide empty floor of pale white-and-light-grey square tiles in a simple grid.
- `spr_bg_gym_embed`: Inside Bengio's Embedding Gym, a grand domed library hall: a tall curved back wall lined with warm wooden bookshelves full of colourful book spines arranged in coloured clusters, a big round domed skylight above with a pale green-gold glass pattern like a star map of dots and lines, brass railings and green reading lamps; the foreground is a wide, mostly plain floor of cream and sage-green square stone tiles, some tiles carrying a single large simple engraved block letter like A, B, C (just a few, far apart).
- `spr_bg_tarmac`: An airport apron at golden late afternoon: in the far background a huge white wide-body cargo freighter jet seen from the side with its big nose door raised open and a ramp down, a small control tower and a low terminal far away, a row of tiny blue and amber runway edge lights along the horizon, a pale orange-blue sky with a few clouds; the foreground is a wide empty grey asphalt apron with a few painted yellow guide lines and a dashed white line.
- `spr_bg_bay`: On the deck of a long bridge crossing a wide bay in the morning: tall grey-white suspension bridge towers and thick cables rising into soft fog in the background, low fog banks lying over calm blue-grey water beyond a simple metal guard railing, faint distant hills and a far city skyline half hidden in the mist, a few white gulls; the foreground is a wide empty pale grey concrete bridge deck with a single painted lane line.
- `spr_bg_marsh`: A bayshore salt marsh on a calm hazy day: tall golden-green reeds and cattails along the back, shallow shining tidal channels and pink-orange salt ponds behind them, power-line towers and soft blue hills far away, a pale sky; the foreground is a wide empty boardwalk of weathered light-brown wooden planks running left to right, with short reeds peeking at its far edge.

`battle_bgs.STYLE`: Style: authentic 16-bit GBA-era handheld monster-RPG battle background, original design, crisp hard-edged large pixels on a consistent grid, no anti-aliasing, no gradients, limited sunny palette, light from the upper left, simple readable shapes, few small details. Wide landscape image. Composition exactly like a classic handheld RPG battle backdrop: the far wall / far scenery fills the UPPER 45% of the image and a big, plain, mostly EMPTY flat floor fills the LOWER 55%, seen from a slightly raised 3/4 angle; nothing standing in the middle of the floor, no characters, no creatures, no text, no letters, no logos, no border, no UI.

### Proxy expressive overworld frames `chars/proxy_poses`

`sprites/chars/proxy_poses.png` 64×72, 4×3 grid of 16×24 frames (row-major), drawn in code by `tools/art/sprites/mascot_poses.py` with `mascot.py`'s ball, palette and outline, feet on y=21 like `chars/proxy`. Frames: 0/1 `sleep_a/b` (curled, eyes shut, tail wrapped; b = a breath, alternate ~600 ms), 2/3 `tilt_l/r` (head tilt), 4/5 `polish_up_a/b` (back view, one paw up with a pale-blue cloth, wiping; ~150 ms), 6/7 `stare_up_a/b` (back view on tiptoe, ears pricked; b = tail flick), 8/9 `polish_l_a/b`, 10/11 `polish_r_a/b` (side view wiping). Registered in `src/game/assets.ts` (fw 16, fh 24). Use: `s.spawnProp('proxy_pose', 'chars/proxy_poses', x, y, { frame: 0, solid: true })`, and re-spawn with the other frame to animate. Preview: `tools/art/sprites/preview/s3_proxy_poses_6x.png`. No generation.

### Admin Margin `chars/admin_margin`, `battle/admin_margin_front`

Overworld: 48×96 standard people sheet, `tools/art/sprites/margin.py` (people.py `Person`, a new `bun_side` hair, `det_headset`, `det_clipboard_watch`, Tally's `det_coat_trim`); `people.py` and every existing sheet are untouched. Added to `CHAR_IDS`. Portrait: 64×64, `portraits.py` entry `admin_margin_front` (generated with pinned `trainer_f_front`, `overfit_admin_front`, `rival_front` as references, reduced with the same `make()` pipeline, face hand-placed). **Not pinned yet**: pin it with `portraits.py --pin admin_margin_front` once the lead approves. Prompt (after `portraits.LEAD`):

- `spr_admin_margin_front`: Margin, a Team Overfit Admin of Scorewell Labs (an original character, not any real person): a brisk, very capable woman in her thirties running a launch on schedule, sleek dark hair in a tight low bun with a sharp side fringe, a confident thin smile, a small black headset with a boom microphone over one ear, a fitted white-and-gold blazer with gold epaulettes and a large gold bar-chart emblem (three rising bars) on the chest over a black turtleneck, black slim trousers, polished black ankle boots, holding a gold clipboard against her hip with one hand and raising the other wrist to look at a big digital countdown watch that glows teal. Precise and theatrical, not scary.

### exterior2 sources (`tools/art/tiles_exterior/gen_sources_ext2.py`, imagegen STYLE appended)

- `ext2_freighter_closed` (refs: ext_airliner.png): A single huge wide-body four-engine CARGO FREIGHTER jet parked on an airport apron for a GBA-era RPG overworld, same pixel style as the reference airliner but much bigger and heavier, Seen exactly from the side as in a top-down 3/4 GBA-era RPG overworld (the long side face is visible and a little of the top from above), facing LEFT. 8 tiles wide and 4 tiles tall: a fat white fuselage with NO passenger windows (only a tiny cockpit window row at the nose and one small door), a gold cheat line along the side, a tall gold tail fin with a plain white ring mark containing three small rising bars, swept wings with four big engines hanging under them, a raised hump behind the cockpit, sturdy landing gear with many small black wheels, the rounded nose closed, no text, no letters.
- `ext2_freighter_open` (refs: ext2_freighter_closed.png): Exactly the same cargo freighter jet as the reference image, same size, same colours, same pixel style, same angle facing LEFT, but with its whole NOSE section swung UP and open like a visor (the nose cone lifted above the cockpit line), showing the dark lit cargo hold inside the front of the fuselage with a couple of cargo crates, and a grey loading ramp sloping down from the open nose to the ground at the front-left. No text, no letters.
- `ext2_museum` (refs: ext_gym_gradient.png): Top-down 3/4 view exactly as in a GBA-era RPG overworld: the front wall faces the viewer and the roof is seen from above at an angle; symmetrical, centred, whole building visible. Footprint 6 tiles wide by 4 tiles tall, where one tile is exactly one door-width. A small classical city history museum, same pixel style and scale as the reference: pale cream stone walls, a wide flight of stone steps up to the entrance, four tall white columns holding up a triangular pediment with a plain round medallion in it (no letters), a low green copper dome behind the pediment, two tall banners hanging between the outer columns (one teal, one gold, plain, no text), a big bronze double door centred on the bottom edge, symmetric.
- `ext2_robotaxi_front` (refs: ext_robotaxi.png): Exactly the same small white driverless robot taxi as the reference, same colours and pixel style, but now seen from the FRONT (driving straight towards the viewer, nose pointing down the screen) at a slight top-down angle so the roof is visible, 2 tiles wide and 2 tiles tall: rounded white body, wide dark tinted windscreen, the spinning sensor dome on the roof with little cameras, two small headlights, a teal accent stripe across the front, black tyres just visible at the sides. Symmetric. No text.

Catalog: `docs/ART_CATALOG_EXTERIOR2.md`. Cutscene sprites `fx/freighter_closed`, `fx/freighter_open` (174×85) and `fx/gull` (48×16, frames 0 perched, 1-2 flying) are registered in `src/game/assets.ts`.


## ART-S4 (Act 2, Ontario)

Battle backgrounds `bg_snow_route`, `bg_ice_lake`, `bg_toronto_street`, `bg_gym_dojo`,
`bg_gym_wave`, `bg_conference`, `bg_sorting_room` (240×112, + `platform_{enemy,player}_<id>`
128×32), built by `battle_bgs.py`'s composed path with new floor kinds `snow`, `ice`,
`street_snow`, `tatami`, `carpet` (rebuild only these: `python3 tools/art/sprites/battle_bgs.py
--only snow_route,ice_lake,...`). Use: `background: 'toronto_street'` etc. The new exterior
tileset `exterior_snow` and its sources `tools/art/gen/raw/snow_*.png`: prompts and every other
detail in `docs/ART_CATALOG_SNOW.md` (§4 records every ART-S4 generation prompt verbatim).
