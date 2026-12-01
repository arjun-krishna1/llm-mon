# SPRITES2 critique: people (overworld + battle trainers) and UI framing

Critic 1, 2026-12-01. Judged against the owner's two references (`images/5.png` GBA overworld sheet, `images/6.webp`
~100 GBA trainer battle sprites), the brief `SPRITE_OVERHAUL.md`, and `SPRITES2_NOTES.md` (SPR-A, SPR-B incl. round 2,
SPR-C2 UI). Everything below was measured from the shipped PNGs and checked in a fresh build at 1x
(Playwright, deviceScaleFactor 1, 240x160 viewport). Scripts: `scratchpad/sprites/critic1/measure.py`, `heads.py`,
`pairs.py`, `crops.py`. Crops: `docs/reviews/sprites2/critic/01..18_*.png`.

## Verdict in one paragraph

The battle trainers are a real step up and most of them would sit **close** to the reference sheet: active poses,
props, ~4 heads tall, clean palettes, no speckle. They are let down by one face template, a fixed 60-px height for
every adult, a handful of misread props, and by the two portraits that were only cleaned (Karpathy, professor), which
now visibly come from a different hand. The overworld people are the weak half. SPR-A built a consistent renderer,
but the result is one body with 34 hair hats on it: 91 sheets collapse to **36 distinct front silhouettes** (one group
of 11, another of 11), the head fills the full 16-px frame width and touches the frame top on 77 of 91 sheets, long
coats and long hair were lost in the move to the new template, and several named people now look different on the
map and in battle (skin tone in three cases). Against the overworld reference this would **not** pass: the
references get variety from build, height and costume, not from hair colour. The UI frame pass is good; the 1:1
head-crop icons in the PromptDex list and the party portraits are a regression in readability.

## Verdict per category

| category | passes beside the references? | why |
|---|---|---|
| One construction standard | Battle: **close**. Overworld: **close** (one standard, but too rigid) | Battle: every adult is exactly 60 px tall with the head top at y=4 (measured on all 33 adult fronts); one hand, except karpathy/prof (5.6 heads vs 3.5-4.6). Overworld: one renderer, but one body for everyone (elders, women, men, guards same width and height; kids only 2 px shorter). |
| Small palettes, hue-shifted 3-tone | **yes** (battle), **close** (overworld) | All files <= 15 colours, 0 semi-transparent pixels. Battle ramps are hue-shifted. Overworld spends the 15 on many outline tones; skin on dark-skinned NPCs has no light enough tone to carry eyes. |
| Thin coloured outlines | **close** | Battle outlines are tinted; 15-39% of opaque pixels are still near-black (L<40) on yilong, li, admin_margin, russell, ninja (dark costumes outlined in ink). Overworld: share of near-black outline pixels ranges from 0.09 (angler) to 1.00 (clerk): two outline policies coexist in one cast. prof_front has 2.9% dark pixels vs 15-39% for the rest: it has no outline weight at all. |
| One light direction | **yes** | Top-left on battle bodies and on overworld hair highlights; no contradictions found. |
| Silhouette readable in solid black | Battle: **yes** for most, **no** for Hinton/Norm/Rumelhart/Tally. Overworld: **no** | Crop 08: Hinton is an 18-px-wide column; Norm 23 px; Rumelhart 22 px. Crop 01: 11 overworld characters (incl. 2 gym leaders, a League member and Turing) are pixel-identical in black. |
| Pose variety / character | **close** | Round 2 fixed the shared lunge: poses now differ and props tell the job (engineer kneeling at a server, hiker shading his eyes, commuter on her phone). Props that misread at 1x: van den Oord's tuning fork reads as scissors, Ioffe's block tower as one blue bar, Radford's scroll as a plank, Sennrich's tray hides his body. |
| Real front/side/back + walk | **close** | 3 directions + mirrored side, 3 frames, legs and arms alternate (100-160 px change per frame; the strip `a_ingame_07` shows no sliding). Back views of most adults are a hair block over 55% of the sprite (crop 05: Li = a black rectangle, Howard = a bald flesh dome). Side views clip the frame edge (rival's visor, player's hair). |
| Readable faces at 1x | Battle: **close**. Overworld: **close** on light skin, **no** on dark skin | Battle faces read but are one template (crop 07: same 2x2 eye + pink "o" mouth on 10 different people). Overworld: on clerk, labhead_e, cameo_demis, Vaswani, man the 1x2 dark eyes have so little contrast with dark-brown skin that the face reads blank at 1x (crop 04, shown at 8x). |
| No speckle | Battle: **yes** except prof_front (132 orphan pixels) and rival_front (94). Overworld: **close** | Overworld sheets average ~8 orphan pixels per frame (most are deliberate eye/button pixels); hallucihound has 262 and reads dirty. |
| No two people alike | Battle: **yes**. Overworld: **no** | 36 distinct front silhouettes for 91 sheets; seven 0-px pairs (aide=Russell, Kaiming=Ioffe, labhead_a=Norm, prof=labhead_c=Overfit Admin, cameo_mark=cameo_satya, cameo_jensen=man_b, van den Oord=techie_b). In game, Hayes Valley shows the same `man` body three times on one screen (crop 13; also a maps issue). |
| Map sprite = battle sprite | **no** for 9 named pairs | See the consistency table. Three real or recurring people change skin tone between map and battle (Vaswani, the Overfit grunt m, the engineer). |
| One game (map, battle, tiles, UI) | **close** | Tiles and UI frames now agree (navy/cream). Overworld chibis are a squatter, rounder family than the slim battle people; the battle dialogue box (orange frame) and the overworld box (navy frame) are two different frame systems. The intro portrait pair (player crisp, professor soft) is the worst seam. |


## Map vs battle: every named pair (crop 02; `pairs.py`)

| character | map sheet | battle file | consistent? | what differs / fix |
|---|---|---|---|---|
| Player | player | player_front, trainer_back | yes | navy-black spiky hair, orange hoodie, teal collar, jeans everywhere. |
| Yilong (rival) | yilong | yilong_front | yes | brown hair, dark jacket; map silhouette is generic (shared with van den Oord). |
| Karpathy / Prof | prof | karpathy_front, prof_front | mostly | glasses + white coat + green shirt match; the battle glasses render as dark sunglasses, the map ones as light frames. Make both 1-px frames with eyes visible. |
| Rumelhart | leader_rumelhart | rumelhart_front | yes | ash hair + mustard. |
| Shannon | leader_shannon | shannon_front | yes | grey hair, green waistcoat, red bow tie (bow tie barely visible on map). |
| Bengio | leader_bengio | bengio_front | partly | notes promise glasses: neither sprite shows them; battle has a dark blob by the ear that reads as a headset. Add 1-px glasses to both, remove the blob. |
| Ioffe | leader_ioffe | ioffe_front | **no** | black hair, plain blue shirt on map; brown hair + grey vest in battle. Pick black hair + vest for both. |
| Hinton | leader_hinton | hinton_front | partly | long navy coat + scarf on map, a gi + scarf in battle. Acceptable only if the dojo story wants it; otherwise put the map sprite in the same navy gi. |
| van den Oord | leader_vandenoord | vandenoord_front | partly | battle curly orange-blond, map straight yellow bowl; headphones on neither front. |
| Vaswani | leader_vaswani | vaswani_front | **no** | map skin very dark brown, battle light tan; black hair on map, brown in battle. Use one warm medium-brown skin ramp and black hair/beard on both. Respect issue for a real person. |
| Sennrich | leader_sennrich | sennrich_front | yes | brown hair/beard, red shirt, apron. |
| Radford | league_radford | radford_front | yes | the coat is long only in battle. |
| Howard | league_howard | howard_front | **no** | bald/balding sandy with glasses on map; full spiky blond hair + dark sunglasses in battle. Use thinning sandy hair + clear glasses in battle. |
| Li | league_li | li_front | **no** | short black bob + short coat on map; long brown hair + ankle coat in battle. Map must get long black hair and the long coat back; battle hair black. |
| Russell | league_russell | russell_front | yes | white hair, navy suit. |
| Turing | turing | turing_front | yes | |
| Director Norm | norm | director_norm_front | yes | glasses only in battle. |
| Tally (Overfit Admin) | overfit_admin | overfit_admin_front | yes | |
| Margin | admin_margin | admin_margin_front | **no** | maroon coat on map, white coat with gold trim in battle. Notes say maroon was intended: recolour the battle coat. |
| Grunt m | overfit_m | overfit_grunt_m_front | **no** | medium-brown skin + gold headband on map, light peach skin + white headband in battle. |
| Grunt f | overfit_f | overfit_grunt_f_front | yes | red ponytail, white suit. |
| Engineer class | engineer | engineer_front | **no** | dark skin + orange hard hat on map, light skin + yellow hat in battle. |
| Rival (old) | rival | rival_front (unused, preloaded) | **no** | orange hair + white visor on map; brown hair + teal visor in an old-style battle file. Either delete from the preload or redraw to match. |
| Kaiming / Tess / Sensei | kaiming, tess, sensei_cmp | *_front (unused) | yes in colour | battle files are the old style (crop 17); harmless until someone wires them in. |
| trainer_m/f, ace_m/f, scholar, hiker, commuter_f, kid_scientist, ninja_student | same names | *_front | mostly | ace_f lacks the battle headband and long hair on the map; trainer_m is red-cap/red-shirt on the map but blond with a red bandana in battle. |

## Battle trainers: every file

Heads = total height / head height (neck row), automatic; spec 3.5-4.5. All files: 15 colours (trainer_back 10, sensei 14), 0 semi-transparent pixels.

| file | grade | heads | why | fix |
|---|---|---|---|---|
| player_front (64x96) | A | 4.8 | Crisp, friendly wave, readable face, matches the map. Best sprite in the set. | Keep. Only: 1 px more highlight on the hair so the navy mass is not flat. |
| engineer_front | A | - | Kneeling at a server with a cable: strongest "job" silhouette, fills the canvas. | Match skin and hat colour to the map sheet. |
| commuter_f_front | A | 3.5 | Walking with phone and bag: clear story, clean clusters. | Keep. |
| yilong_front | B | 4.0 | Leaning back, orb flip; reads cocky. Face small; 32-px-wide silhouette is thin for the rival. | Widen jacket shoulders 2 px; 1 px bigger eyes; the orb could be 8 px. |
| rumelhart_front / leader_rumelhart_front | B | 4.6 | Calm, slate reads green; chalk graph is illegible at 1x; silhouette only 22 px wide. | Hold the slate out from the body (arm at 45 degrees) so the silhouette widens; 2-px chalk strokes. |
| shannon_front / leader_shannon_front | C | 7.0 | Unicycle + juggling is the right idea; the figure shrinks to fit, face busy, wheel crude and hides the feet, balls touch the canvas top. | Bring the balls 4 px lower and closer; 14-px wheel with 4 clean spokes; head as large as the others'. |
| bengio_front | B | 4.3 | Book reads, face friendly. Dark ear blob = headset; no glasses. | Grey curl over the ear; 1-px glasses. |
| ioffe_front | C | 3.8 | Block tower is one blue bar (reads as a phone or ruler); hair differs from the map. | Three stacked blocks of two tones each with visible gaps; black hair. |
| hinton_front | C | ~5 | Dignified but an 18-px column; narrow-eye face is tiny; weakest silhouette among leaders (crop 10 in game: lost on the platform). | One hand raised with open palm (teacher's gesture) or a brush; sleeves wider; head 1 px bigger. |
| vandenoord_front | C | 4.0 | Tuning fork reads as scissors/pliers; curly hair noisy. | Draw the fork as a U with parallel tines and a stem; reduce hair clusters to 3 curls. |
| vaswani_front | B | - | Spotlight beam is a great, readable prop. Skin and hair differ from the map. | Skin/hair to the shared ramp (see table). |
| sennrich_front | C | 4.6 | Tray covers the torso and hands; the sorts read as glyph noise. | Smaller tray held at the hip, 3 large sorts; show both hands. |
| radford_front | B | 4.6 | Looking back over the shoulder is the most original pose in the set; the scroll is a flat plank. | Curl the scroll top and bottom (rolled ends 3 px), add a line of "text" dots. |
| howard_front | C | 4.3 | Wrench lean reads, but blond spikes + dark lenses read "cool mechanic", not the map Howard. | Thinning sandy hair, clear glasses, same orange jacket. |
| li_front | B | 5.5 | Framing a shot with a camera: clear. Hair colour off. | Black hair. |
| russell_front | B | 4.3 | Finger raised, textbook: respectful and clear. Heavy ink in the navy suit (31% dark pixels). | Lift the suit outline to a navy tone. |
| turing_front | B | 4.3 | Jogging with tape: lively. | Keep. |
| karpathy_front | C | 5.6 | Clean-only. Slimmer, smaller-headed than everyone; lenses read as sunglasses; mouth a smear. Clashes in the champion fight (crop 11). | See the Karpathy section. |
| director_norm_front | C | 4.6 | Upright and small; 23-px silhouette; face small. | Hand on hip + chart held out to the side. |
| overfit_admin_front | C | 6.0 | Arms crossed under a large hair mass; face tiny; smirk does not read. | Head 2 px larger; open the coat flare 3 px each side. |
| admin_margin_front | C | 3.8 | 39% dark pixels; coat colour contradicts the map. | Maroon coat; tinted outlines. |
| overfit_grunt_m_front | B | 3.3 | Crouch-and-point reads as a villain lackey. Skin differs from map. | Match map. |
| overfit_grunt_f_front | B | 3.5 | Selfie: funny, clear. | Keep. |
| trainer_m_front | B | 3.5 | Throwing lunge, strong silhouette. Red headband + spiky blond reads as a fighting-game hero (see risks). | Change the headband to a cap or goggles; keep the pose. |
| trainer_f_front | B | ~4 | Skip + wink, lively. Red cap + brown hair + blue top + held ball = generic monster-game heroine. | Change cap shape/colour (e.g. teal bucket hat). |
| ace_m_front | B | 3.5 | Hurrying with laptop: good. | Keep. |
| ace_f_front | B | ~4 | Hair flick; strong. Costume (headband + navy sailor-ish outfit) drifts toward magical-girl anime. | Swap the sailor collar for a blazer. |
| scholar_front | B | 3.8 | Reading while walking. Glasses read as shades. | Clear lenses. |
| hiker_front | B | - | Shading his eyes, big pack, staff: excellent silhouette; face mostly beard. | 1 px more cheek above the beard. |
| kid_scientist_front | C | 3.9 | Jump reads; goggles + red hair merge into one mass; face is a blob. | Goggles on the forehead in a light lens colour, 2 px gap to the eyes. |
| ninja_student_front | B | 3.6 | High kick: best action pose. Red headband + dark gi kick = Street-Fighter shorthand (see risks). | Swap the headband for a hachimaki in the school colour with no trailing tails, or a ponytail. |
| trainer_back (4 frames) | B | - | Matches the map player; throw frames read. Heavier ink and squatter build than the fronts (crop 18); orb 6 px. | Orb 8 px; outline the hoodie in a dark orange instead of ink. |
| prof_front (64x96) | D | 5.6 | Soft, painterly, 132 orphan pixels, 2.9% outline darkness: the only sprite with no outline weight; grin + dark glasses read uneasy. Beside the crisp player_front it is from another game (crop 03, 15). | See the Karpathy section. |
| rival_front (unused) | D | 3.5 | Old style, 94 orphans, does not match the map rival. | Remove from the preload or redraw. |
| kaiming_front (unused) | D | 5.5 | Old style: tiny head, stiff. | Redraw before use. |
| sensei_cmp_front (unused) | D | 4.4 | Old style; dark lump prop. | Redraw before use. |
| tess_front (unused) | C | 5.2 | Old style but readable. | Redraw before use. |

**Battle counts (39 files incl. 2 aliases):** A 3, B 19, C 13, D 4.

## Overworld sheets: every file

Colours, orphan pixels (whole 12-frame sheet) and edge-ink (share of outer outline pixels with luminance < 40) are measured.
"Template" = the shared adult body; the silhouette groups are in crop 01.

| sheet | grade | colours | orphans | edge-ink | why | fix |
|---|---|---|---|---|---|---|
| ace_f | C | 15 | 109 | 0.19 | Blond bob + white/navy; shares silhouette with Li/mom/woman; battle headband missing. | Add the yellow headband and the long hair the battle sprite has. |
| ace_m | C | 15 | 92 | 0.77 | Teal hair template; same silhouette as labhead_f. | Spikier teal hair, laptop bag strap. |
| admin_margin | C | 15 | 79 | 0.93 | Maroon coat here, white/gold coat in battle; shares silhouette with commuter_f. | Match the battle outfit colours. |
| aide | C | 15 | 59 | 0.25 | Template body, shares its front silhouette with 10 others (Russell, Norm, Kaiming...). | Different hair (side part with volume), clipboard in hand, coat hem past the knee. |
| angler | B | 15 | 101 | 0.09 | Bucket hat + beard read. | Rod over the shoulder on the stand frame. |
| barista | C | 15 | 139 | 0.68 | Template; same silhouette as labhead_g. | Apron + cup; hair bun. |
| boy | B | 15 | 109 | 0.23 | Green cap kid reads; same silhouette as girl_c/trainer_m. | Backpack. |
| boy_b | C | 15 | 120 | 0.83 | Big afro mass merges with ninja_student's silhouette. | Shorter, rounder hair; kid height. |
| boy_c | B | 15 | 116 | 0.33 | Unique. | Keep. |
| busker | C | 15 | 75 | 0.84 | No guitar visible on the stand frame. | Guitar on the back/side (it is the whole character). |
| cameo_arthur | C | 15 | 113 | 0.87 | Template body, shares its front silhouette with aide/Russell. | Distinct hair shape. |
| cameo_dario | C | 15 | 108 | 0.72 | Fringe covers eyes like a visor; shares silhouette with Bengio. | Lift fringe 1 px; give eyes. |
| cameo_demis | C | 15 | 60 | 0.74 | Dark skin, eyes barely visible; template (group of 11). | Eye whites/catchlight; distinct jacket. |
| cameo_jensen | C | 15 | 84 | 0.45 | 0-px silhouette match with man_b. | Leather jacket shoulders 1 px wider, grey hair swept. |
| cameo_mark | C | 15 | 82 | 0.67 | 0-px match with cameo_satya. | Distinct hair/clothes. |
| cameo_sam | C | 15 | 84 | 0.75 | Template, group of 11. | Distinct hair. |
| cameo_satya | C | 15 | 93 | 0.27 | 0-px match with cameo_mark. | Distinct. |
| clerk | D | 15 | 97 | 1.00 | Dark skin face reads blank (eyes vanish); group of 11. | Eyes as 1x2 near-black with a 1-px light catchlight or lighter brow line; vary hair. |
| coach | C | 15 | 97 | 0.72 | Red cap template; group of 11. | Whistle, track jacket stripe. |
| commuter | C | 15 | 55 | 0.46 | Template, group of 11. | Briefcase/coffee. |
| commuter_f | C | 15 | 51 | 0.72 | Black bob + tan coat; same silhouette as admin_margin. | Shoulder bag as in battle. |
| elder | B | 15 | 74 | 0.50 | Bald + grey sides, unique. | Stoop 1 px, cane. |
| elder_b | B | 15 | 99 | 0.64 | Unique. | Cane. |
| engineer | B | 15 | 85 | 0.69 | Orange hard hat + hi-vis read; dark skin here vs light in battle. | Match skin and hat colour (battle hat is yellow). |
| founder | C | 15 | 100 | 0.35 | Blond helmet, same silhouette as player. | Hoodie hood or laptop. |
| girl | B | 15 | 129 | 0.21 | Blond twin tails, unique. | Keep. |
| girl_b | B | 14 | 88 | 0.71 | Puffs read. | Keep. |
| girl_c | C | 15 | 105 | 0.56 | Same silhouette as boy/trainer_m. | Pigtails. |
| grandma | B | 15 | 131 | 0.74 | Grey bun + shawl. | Keep. |
| guard | C | 15 | 80 | 0.79 | Cap template; same as mover/engineer. | Badge, wider shoulders. |
| hallucihound | D | 15 | 262 | 0.84 | 262 orphan pixels: glitch specks read as dirt; front is a dark block. | Keep glitch pixels to 2-3 deliberate 2x1 dashes per frame; lift body to the slate ramp used in battle. |
| hiker | B | 15 | 128 | 0.84 | Red cap + beard + pack. | Bigger pack visible from the front edge. |
| intern | C | 15 | 142 | 0.53 | Template, group of 11. | Lanyard + oversized hoodie. |
| jacket | C | 15 | 119 | 0.46 | Template, group of 11. | - |
| jogger | B | 15 | 136 | 0.58 | Headband, unique. | Keep. |
| kaiming | C | 15 | 103 | 0.75 | Black hair + glasses on the template; identical to Ioffe. | Change hair shape (side fringe) and shirt colour away from Ioffe navy. |
| kid_scientist | B | 15 | 109 | 0.86 | Red hair + goggles, unique. | Keep. |
| labhead_a | C | 15 | 79 | 0.83 | 0-px silhouette match with Norm. | Distinct hair/outfit. |
| labhead_b | C | 15 | 81 | 0.52 | Template, group of 6. | - |
| labhead_c | C | 15 | 84 | 0.42 | 0-px match with prof and overfit_admin. | Distinct silhouette. |
| labhead_d | C | 15 | 155 | 0.75 | Template, group of 4. | - |
| labhead_e | D | 15 | 56 | 0.84 | Dark skin + dark hair: face reads as an empty brown oval at 1x. | Eye catchlights, lighter mouth line. |
| labhead_f | C | 15 | 81 | 0.17 | Same silhouette as ace_m. | - |
| labhead_g | C | 15 | 106 | 0.81 | Same as barista. | - |
| leader_bengio | C | 15 | 120 | 0.29 | Grey curls helmet; glasses claimed in notes are not visible; shares silhouette with busker/dario. | Add the glasses (1-px frame); scarf ends hanging below the collar. |
| leader_hinton | C | 15 | 89 | 0.43 | White hair, navy coat; same silhouette as prof and the Overfit Admin. | Tall-and-lean variant of the body (1 px narrower, coat to the ankle), grey scarf ends. |
| leader_ioffe | C | 15 | 87 | 0.62 | Black hair, blue shirt: identical to Kaiming/Norm/Russell. | Battle sprite has brown hair and a grey vest: pick one; add the vest; differ from Kaiming. |
| leader_rumelhart | C | 15 | 78 | 0.25 | Ash hair helmet, mustard cardigan; shares silhouette with Shannon, stealth, woman_d. | Thin swept hair with a visible part; cardigan open, 1-px longer than the shirt. |
| leader_sennrich | C | 15 | 122 | 0.88 | Beard + apron readable; same silhouette as vc. | Apron strings and a tool in the hand; hair shorter than vc. |
| leader_shannon | C | 15 | 92 | 0.89 | Grey wide hair; same silhouette as Rumelhart; no unicycle/juggling cue. | Add a bow-tie red dot and a ball in hand on the stand frame; narrow hair top. |
| leader_vandenoord | C | 15 | 87 | 0.36 | Blond bowl with no headphones visible; same silhouette as yilong. | Headphones as a 2-px teal band over the hair; curls at the sides as in battle. |
| leader_vaswani | D | 15 | 97 | 0.86 | Very dark skin here, light tan in battle; eyes lost in the beard; template silhouette. | Match the battle skin tone (warm medium brown), lift eye whites, trim beard to the jaw. |
| league_howard | D | 15 | 137 | 0.42 | Back view is a bald flesh dome with a grey band; battle sprite has full blond spiky hair. | Decide one hair (see battle fix) and draw a real back of the head. |
| league_li | D | 15 | 77 | 0.91 | Lost her long hair (now the shared bob) and long coat; same silhouette as mom/woman/ace_f. | Restore long straight hair below the shoulders and the ankle-length crimson coat. |
| league_radford | B | 15 | 76 | 0.86 | Unique silhouette; spiky brown hair; the coat is no longer long. | Coat hem to the shin as before the redo. |
| league_russell | C | 15 | 69 | 0.44 | White hair, navy suit; 0-px silhouette difference to aide. | Taller hair, tie colour brighter, book under the arm. |
| man | C | 15 | 53 | 0.84 | Template (used 3x on the Hayes Valley screen). | - |
| man_b | C | 15 | 108 | 0.62 | 0-px match with cameo_jensen. | - |
| man_c | B | 15 | 170 | 0.40 | Striped shirt, unique. | Keep. |
| man_d | C | 15 | 121 | 0.78 | Template group of 6. | - |
| man_e | C | 15 | 60 | 0.90 | Template. | - |
| mom | B | 15 | 78 | 0.66 | Apron + skirt read; hair mass is a bob identical to Li/woman/ace_f. | Add a low ponytail or clip so her head differs from Li and woman. |
| mover | C | 15 | 68 | 0.63 | Cap template. | Box in arms. |
| ninja_student | C | 15 | 62 | 0.87 | Hair mass same as boy_b. | Headband tails. |
| norm | C | 15 | 83 | 0.65 | Grey hair + blue shirt; same silhouette as labhead_a, Russell, Ioffe. | Lanyard badge in a contrasting colour, belly 1 px wider, glasses as in battle. |
| nurse | B | 15 | 146 | 0.64 | Cap with red cross reads. | Keep. |
| overfit_admin | C | 15 | 79 | 0.17 | Villain admin shares the professor's exact silhouette. | Swept-back hair with volume, cape-like coat flare, gold epaulettes. |
| overfit_f | B | 15 | 167 | 0.45 | Red high ponytail breaks the outline: unique. | Keep; tidy the ponytail cluster. |
| overfit_m | C | 15 | 154 | 0.39 | Medium-brown skin here, light peach in battle; gold headband vs battle white. | Pick one skin tone and headband colour for both. |
| player | B | 15 | 117 | 0.90 | Reads as the hero; hair is a flat near-black helmet touching the frame top and both sides; shares silhouette with founder. | Drop the hair mass 1 px from the top row, give it 2-3 locks with a navy highlight cluster, keep 1 px clear at each side. |
| player_run | B | 15 | 128 | 0.89 | Same as player; lean and arm pump read. | Same hair fix as player. |
| prof | C | 15 | 103 | 0.55 | Identical silhouette to Hinton, Overfit Admin (a villain) and labhead_c; long coat no longer reads long. | Coat hem 2 px lower than everyone else with a side split; messy hair tufts on top; keep glasses. |
| proxy | D | 15 | 188 | 0.08 | Untouched v1 drawing, different hand (soft, white, no outline weight). | Redraw to the creature front at 16x24 with the shared outline. |
| proxy_poses | D | 15 | 100 | 0.15 | Same v1 drawing. | Redraw with proxy. |
| rival | B | 15 | 107 | 0.53 | Orange hair + white visor read at 1x; visor/brim pokes out of the 16-px frame in side views. | Pull the brim in to x<=14; put the visor brim shadow on the face from the front so it reads as a cap. |
| scholar | C | 15 | 109 | 0.66 | Template, group of 11. | Book under the arm (battle has it). |
| sensei_cmp | B | 15 | 101 | 0.32 | Bald + white beard + hakama reads. | Hakama 2 px wider at the hem; beard 1 px longer in side view. |
| stealth | C | 15 | 91 | 0.87 | Hood + shades is a dark lump; same silhouette as Rumelhart. | Lighter hoodie, visible chin. |
| techie | C | 15 | 134 | 0.37 | Green cap template. | - |
| techie_b | C | 15 | 126 | 0.74 | 0-px match with van den Oord. | - |
| techie_f | C | 15 | 134 | 0.73 | Template. | - |
| tess | B | 15 | 151 | 0.73 | Bob, glasses, tablet: unique silhouette. | Tablet 1 px larger and lighter so it reads at 1x. |
| trainer_f | B | 15 | 71 | 0.78 | Red cap + blue/white, unique silhouette. | Ponytail out of the cap. |
| trainer_m | C | 15 | 138 | 0.71 | Red cap/red shirt/blue shorts: generic "classic hero"; back view nape reads as yellow goggles. | Change palette away from red cap+red shirt; fix the nape row. |
| turing | C | 15 | 91 | 0.82 | Template man in brown. | Scarf ends and paper-tape loop visible (as in battle). |
| vc | C | 15 | 61 | 0.72 | Same silhouette as Sennrich. | Vest. |
| woman | C | 15 | 89 | 0.89 | Bob silhouette shared with Li/mom/ace_f. | Long hair or skirt. |
| woman_b | B | 14 | 74 | 0.31 | Unique. | Keep. |
| woman_c | C | 15 | 103 | 0.78 | Same as labhead_e/man_e. | - |
| woman_d | C | 15 | 69 | 0.88 | Same as Rumelhart/Shannon. | - |
| woman_e | B | 15 | 117 | 0.24 | Pink sun hat reads. | Keep. |
| yilong | C | 15 | 91 | 0.81 | Brown mop + charcoal jacket: shares silhouette with van den Oord and techie_b; nothing says "rival". | Give him a signature: the battle sprite's wide stance cannot show, so add a hair cowlick/side part and a light tee stripe; break the silhouette from vandenoord. |

**Overworld counts (92 files incl. player_run, proxy_poses):** A 0, B 25, C 59, D 8.

## Systemic problems, ranked

1. **One body for the whole map cast.** 91 sheets, 36 distinct front silhouettes; 11 people share one, 11 share another,
   seven pairs differ by 0 px. Elders, women, guards, gym leaders and League members all have the same 14-16 px width,
   the same 3-row legs and the same shoulder line. The references get identity from build (tall/lean, broad, stooped,
   small), costume length (long coat, skirt, robe) and props, before hair colour. (crop 01)
2. **Heads too wide and no headroom.** The skull plus hair fills x=0..15 on 64 sheets and touches the frame top on 77.
   Hair is cut flat at row 0, side views clip (rival's visor), and two NPCs standing side by side read as one mass. The
   reference head leaves 1 px each side and has a rounded crown. (crop 05)
3. **Identity lost in the move to the template.** Li lost her long hair and long coat, Radford/Hinton/the professor lost
   their long coats, Bengio and Howard lost their glasses or hair, van den Oord his headphones. Compare the old sheets
   (crop 06): several old ones were more recognisable even if cruder.
4. **Map/battle inconsistency, including skin tone** for Vaswani, the male grunt and the engineer, plus hair/outfit
   mismatches for Ioffe, Howard, Li, Margin, trainer_m. For real people this is also a respect issue.
5. **Faces on dark skin disappear at 1x** (clerk, labhead_e, cameo_demis, Vaswani, man). The 1x2 eye is near-black on a
   dark-brown face with no catchlight and no lighter brow ridge. (crop 04)
6. **Battle: one face template, one height.** Every adult is exactly 60 px tall with the top at y=4; every face has the
   same 2x2 eye + pink round mouth (crop 07). The reference sheet varies height (kids, tall men, a big sailor) and
   expression (squint, shout, grin, bored).
7. **The two clean-only portraits are from another hand** (karpathy_front, prof_front): softer, slimmer, dark lenses,
   speckled coat; prof_front has 132 orphan pixels and no outline weight. They are the champion and the first face the
   player sees. (crops 03, 11, 15)
8. **Props that misread at 1x**: tuning fork = scissors, block tower = blue bar, scroll = plank, type tray = noise,
   kid goggles = hair. A prop that misreads is worse than none.
9. **Two outline policies in one cast.** Overworld edge-ink share runs from 0.09 to 1.00; battle dark-pixel share from
   12% (Norm) to 39% (Margin). Dark costumes are still outlined in ink, not a darker tone of the cloth.
10. **UI icons: 1:1 head crops** in the PromptDex list and party wells. They fill the row edge to edge so the list reads
   as one vertical strip of noise, crops cut horns and ears, and pale species vanish on the cream panel (LeNet,
   Transformer). The old full-body 16-px icons, crude as they were, had readable silhouettes. (crop 14; `c2_ui_3`)

## The twenty worst individual sprites

1. `battle/prof_front` - painterly, speckled, unsettling grin behind dark glasses; first face of the game.
2. `chars/league_li` - identity gone: generic bob, short coat, shares silhouette with mom/woman/ace_f.
3. `chars/leader_vaswani` - skin and hair contradict his battle sprite; face lost in the beard.
4. `chars/league_howard` - bald dome back view, contradicts the blond battle sprite.
5. `battle/karpathy_front` - champion from a different hand; sunglasses look.
6. `chars/hallucihound` - 262 specks; dark block.
7. `chars/clerk` - blank face.
8. `chars/labhead_e` - blank face.
9. `chars/proxy` + `proxy_poses` - untouched v1 drawing.
10. `battle/hinton_front` - 18-px column, tiny face; weakest leader on the platform.
11. `battle/vandenoord_front` - scissors, not a tuning fork.
12. `battle/ioffe_front` - blue bar prop, wrong hair.
13. `battle/shannon_front` - shrunken figure, crude wheel.
14. `chars/prof` - same silhouette as a villain (overfit_admin) and Hinton.
15. `battle/sennrich_front` - tray hides the man.
16. `chars/overfit_m` / `battle/overfit_grunt_m_front` - skin flips between map and battle.
17. `battle/admin_margin_front` - heaviest ink (39%), coat contradicts map.
18. `battle/howard_front` - wrong hair/glasses for the character.
19. `chars/trainer_m` - generic red-cap hero; back-view nape reads as yellow goggles.
20. `battle/kid_scientist_front` - goggles and hair one mass, face a blob.

## Genuinely good - keep it

- The round-2 battle poses and props: engineer at the server, hiker shading his eyes, commuter on her phone, Radford
  looking back, Vaswani's spotlight, Li's camera, the grunt's selfie, the ninja kick, Turing jogging with tape.
  These read better than many reference sprites. Do not regenerate them; fix in place.
- `player_front` (A) and the `trainer_back` sheet: the player is consistent across intro, battle and map.
- Palette discipline everywhere: <= 15 colours, zero semi-transparent pixels, no gradients, coherent top-left light.
- The overworld renderer itself (folk.py): walk cycle with alternating arms/legs and a head dip, side views with a
  separate near arm, shoes that change per direction. The engine is sound; the body template needs variants.
- Distinct overworld sheets: rival, tess, sensei, nurse, grandma, elder/elder_b, girl, girl_b, jogger, kid_scientist,
  hiker, angler, woman_e, overfit_f, man_c, boy_c.
- UI: the 2-px dialogue frame and slim name tab (cleaner than before, matches the tiles), drop-shadow names, the party
  cursor, coloured item-icon outlines and the fx emote/orb cleanup.

## Karpathy / professor: do they clash?

Yes. `karpathy_front` measures 5.6 heads against 3.5-4.6 for the redrawn set, its lenses read as dark sunglasses and
the mouth is a smear; in the champion fight it reads as an older sprite beside the redrawn League. `prof_front` is
worse: soft, painterly clusters, 132 orphan pixels and almost no outline darkness (2.9% vs 15-39%), standing next to
the crisp redrawn player portrait in the intro. Neither is creepy at 1x, but prof_front's grin behind dark lenses is
the closest thing to "uneasy" in the set. Minimal fix that keeps what the owner liked (the chunky messy brown hair,
the white coat over the green shirt, the wave and the pose), all by hand at native size, no regeneration:
1. Glasses: a 1-px light-brown frame with the eyes visible behind (2x2 dark + 1-px catchlight), not a dark band.
2. Mouth: a 3-px warm smile line with 1 px of teeth at most; no open grin.
3. Coat: merge the peach/brown speckle into 3 tones (white, pale cool grey, blue-grey shadow), and put a 1-px
   blue-grey outline round the coat like the rest of the cast.
4. prof_front only: re-snap hair clusters to 3 tones with a darker brown outline.
5. karpathy_front only: enlarge the head by 2 px (redraw only the head at native size) so it reaches ~4.8 heads.
   Ask the owner first, since this is a small redraw, and show old/new at 4x.

## Too close to existing characters (risk list)

- `battle/ninja_student_front`: red headband with trailing tails + dark gi + high kick is the classic Street Fighter
  shorthand (Ryu). Medium risk. Change the headband.
- `battle/trainer_m_front`: spiky blond hair + red headband + red shirt in a throwing lunge sits near Ken Masters
  and generic monster-game heroes. Low-medium.
- `chars/trainer_m`: red cap + red shirt + blue shorts reads as the generic "classic monster-game hero" (Red / Ness
  palette). Low-medium; change the palette.
- `battle/trainer_f_front`: red cap, brown hair, blue top, white skirt, holding a ball and winking - close to the
  monster-game heroines (May / Leaf family). Medium; this is the one most likely to be read as derivative.
- `battle/ace_f_front`: long blond hair + headband + sailor-style navy outfit drifts toward magical-girl anime. Low.
- No sprite is a trace or recolour of a specific reference sprite; poses and props are our own.

## Instructions for SPR-A (overworld), in priority order

1. Add **body variants** to folk.py: tall-lean (1 px narrower, 1 px taller legs), broad (1 px wider each side),
   stooped elder (head 1 px lower and forward, cane), small adult, long-coat (hem to row 21 with a side split), dress /
   skirt (A-line from row 15), robe/hakama. Assign one per named character. Target: no two named characters and no two
   NPCs on one map share a black silhouette; at least 70 distinct front silhouettes out of 91.
2. **Head 14 px wide with a 1-px margin each side** and a rounded crown starting at row 1; nothing touches row 0 or
   columns 0/15 except deliberate hats/props.
3. Restore identity: Li long black hair + ankle crimson coat; Radford, Hinton, prof long coats; Bengio glasses;
   van den Oord headphones; Howard thinning sandy hair + clear glasses; Shannon bow tie visible and a ball in hand.
4. Match battle sprites: Vaswani warm medium-brown skin with black hair/beard (in both), engineer and grunt-m skin and
   headgear, Ioffe vest, Margin maroon coat (in battle), ace_f headband + long hair, trainer_m away from red-cap/red-shirt.
5. Dark-skin faces: give eyes a 1-px catchlight or a lighter lid/brow pixel above, and use a skin ramp whose
   shadow is not used for the eye. Check clerk, labhead_e, cameo_demis, man, man_e, woman_c, labhead_g at 1x.
6. Make prof, Hinton and the Overfit Admin three different shapes (hair volume, coat flare, height).
7. Back views: break the hair block with a nape, ear tips and a collar; for long hair show length below the shoulders;
   Howard's back must show hair, not a bare dome.
8. Pull hats, visors and hair in so side frames do not clip at x=0/15 (rival, player).
9. Women: more skirts/dresses and hair lengths so female NPCs are not the male body with a bob.
10. One outline policy: outer outline = darkest tone of the bordering material; ink only under the shoes. Bring
    clerk/admin_margin/man_e (edge-ink 0.9-1.0) and angler/proxy (0.08) to the same rule.
11. Hallucihound: at most 3 deliberate glitch dashes per frame; lift the body to the battle slate ramp.
12. Redraw proxy / proxy_poses on the new standard.
13. Busker: show the guitar; scholar: book; mover: box; guard: badge; coach: whistle - props visible on the stand frame.
14. Kids 3-4 px shorter than adults (not 2) so families read at a glance.
15. Hand the maps session the reassignment list again (Hayes Valley still shows `man` three times on one screen).

## Instructions for SPR-B (battle trainers), in priority order

1. Karpathy and professor: the minimal clean-up above (glasses, mouth, coat speckle, outline; Karpathy head +2 px
   after the owner's OK).
2. Fix the props that misread: van den Oord's fork, Ioffe's blocks, Radford's scroll ends, Sennrich's tray size,
   kid scientist's goggles.
3. Fix the map/battle mismatches you own: Vaswani skin + hair, Howard hair + glasses, Li hair colour, Margin coat colour,
   grunt-m skin + headband, engineer skin + hat, Ioffe hair, Bengio glasses (remove the ear blob).
4. Hinton: open the pose (raised hand or brush) to at least 26 px wide; head 1 px bigger.
5. Vary height: 52-64 px by build (Hinton and Vaswani tall, Norm short and round, kids 44-50, the hiker broad);
   today every adult is exactly 60.
6. Faces: at least five distinct eye shapes and mouths actually used across the cast (squint, wide, bored, shout,
   gentle smile); no two leaders with the same face.
7. Change the derivative costumes: ninja headband, trainer_m headband, trainer_f cap, ace_f collar.
8. Shannon: larger figure, clean wheel, balls 4 px lower.
9. Director Norm and Tally: widen silhouettes (hand on hip, coat flare) and enlarge faces 1-2 px.
10. Replace ink outlines on dark costumes with the darkest cloth tone (Russell, Margin, Yilong, Li, ninja).
11. trainer_back: hoodie outline in dark orange instead of ink; 8-px orb.
12. Unused files: remove `rival_front` from the preload or redraw it to match the orange-hair/white-visor map rival;
    leave a note that kaiming/sensei/tess fronts are old-style.
13. Yilong: 2 px broader shoulders, orb 8 px.
14. Rumelhart: slate held out from the body so the silhouette is not a 22-px column.
15. Re-run the 1x lineup sheet on the real battle background, not a flat green, before handing in.

## Instructions for the UI (SPR-C2)

1. Replace 1:1 head crops in the PromptDex list and storage box with icons drawn at 16 px: whole-body silhouette,
   1 px transparent margin, outline, <= 8 colours. The list must not read as a continuous strip.
2. Party wells: give the 22-px portrait a contrasting well colour per type or at least a mid-tone well so pale
   species (LeNet, Transformer, Proxy) do not vanish; re-centre crops that cut horns/beaks (AlphaGo, Transformer).
3. Unify the frame family: the battle text box uses an orange frame, the overworld a navy one. Either make the battle
   box navy with the same 2-px construction, or document the orange one as the battle style and use it everywhere in
   battle (menus too).
4. Party names: they still render at the large font; use the small font for the level and HP numbers and keep names
   within the row height with 2 px top/bottom padding.
5. Keep the new dialogue frame, name tab, cursor and item icon outlines.

---

# Round 3 re-grade (critic 1, after SPR-A round 3 and SPR-B round 3)

Fresh snapshot build, new 1x shots (Playwright, 240x160, deviceScaleFactor 1) of Hayes Valley, SoMa, the route,
gym 1, Toronto, and the battle intros of Karpathy (champion), the engineer, the male grunt and Vaswani. Measured with
the same scripts plus `prop.py`/`grid.py`/`three.py` (row-by-row grids). Crops: `docs/reviews/sprites2/critic/r3_01..11`.
"ORIGINAL" = `tools/art/sprites/archive/chars/*.png`, which are byte-identical to the sheets before round 1
(commit 6458d5b^).

## 1. Overworld: original vs round 3 vs the reference - recommendation first

**Recommendation: (c) a hybrid. Keep the round-3 renderer and everything it gained, but go back to the original
adult proportions, and keep the reference's big-head proportion only for the young cast (hero, rival, teens, kids).**
Do not return to the original sheets as files: they had 151 near-identical silhouette pairs, pure-black outlines and
clipped hair. Do not keep round 3's adult heads either: they make every researcher look like a toddler.

### What the numbers say (front stand frame, rows counted on 12x grids, crops r3_04, r3_05)

| | figure h x w | head rows (crown to chin) | head : height | head width | bare skin above the eyes | eye rows | torso rows | leg rows + shoe |
|---|---|---|---|---|---|---|---|---|
| **Reference** (5.png, hero, de-scaled from 2x) | 20 x 14 | 12 (rows 0-11) | **0.60** | 14 incl. cap | 0 (cap/hair down to the brows) | 9-10 (3rd quarter of the head) | 5 (12-16) | 3 + 1 |
| ORIGINAL adult (Rumelhart, Li, woman, Hinton) | 20-21 x 12 | 8-9 | **0.40-0.43** | 10-11 | 1-2 rows | 1x1, 2/3 down | 7-8 | 3-4 + 1 |
| ORIGINAL player | 21 x 12 | 11 | 0.52 | 12 | 0 | 1x1 | 5 | 3 + 1 |
| ROUND 3 adult (Rumelhart, Hinton, man, woman, Li) | 19-20 x 14 | 10-11 | **0.53-0.57** | 10 skull + 1-px ears each side = 12-14 | **3-4 rows** (thin hair, receding hairlines) | 1x2, 4/5 down | 5 | 3 + 1 |
| ROUND 3 player | 21 x 14 | 12 | 0.57 | 14 | 0 | 1x2 | 5 | 3 + 1 |

So the lead is right about what he sees, but the reason is not just "head too big": by ratio, round 3 is closer to
the reference than the original is. The reference, however, is a **child hero in a cap**. Its head is big, but
two-thirds of it is cap and hair; the face is a short, wide band of 4 rows. Round 3 applied that ratio to every
adult and filled it with **bare skin**: a high forehead, eyes pushed to the bottom fifth, 1-px ears sticking out past
the hair, pink cheeks. Low eyes on a big bare cranium is the infant face schema, so Rumelhart, Shannon, Howard, Hinton
and the townsfolk read as babies (r3_01, r3_02, r3_10). The originals read as tidy adult GBA townsfolk because adults
in a GBA cast have smaller heads than the child hero, which is what the original did by accident.

Craft scores, per criterion (named cast r3_01/02, 20 townspeople r3_03):

| criterion | ORIGINAL | ROUND 3 | closer to the reference |
|---|---|---|---|
| Head:body for adults | 0.40-0.43, reads adult | 0.53-0.57, reads child | **original** (for adults) |
| Head:body for the hero/teens | 0.52 | 0.57 | **round 3** (ref 0.60) |
| Face readability at 1x | 1x1 eye dots, readable but tiny | 1x2 eyes + brow light + eye-whites on deep skin: reads better | **round 3**, but the faces read as babies |
| Cluster cleanliness | median 64 orphan pixels per sheet | median 113 | **original** |
| Outline | pure black (edge-ink 1.0), like the reference's dark outer line | tinted, edge-ink <= 0.15 | the reference has a dark outer outline, so a *dark tinted* outline (luma 25-50) beats both |
| Silhouette variety | 151 near-identical pairs, one body | 83 distinct of 91, coats/skirts/robes/heights | **round 3**, by far |
| Headroom/margins | hair clips the frame top | nothing touches row 0 or the side columns | **round 3** |
| Identity (glasses, coats, long hair, props) | partly | restored, props on the stand frame | **round 3** |
| Walk cycle | small swing | 2-px arm swing, knee lift, head dip | **round 3** |

Six of nine go to round 3, but the three that go to the original (adult head size, clean clusters, dark outer line)
are what the lead sees first. Hence the hybrid.

### Exact targets for the next round (16x24 frame, shoes on row 20, ground row 21, row 0 and columns 0/15 empty)

**Adult class** (all researchers, leaders, League, townsfolk adults, villains):
- Figure height: regular 19 rows (top row 2), tall/lean 20 (top row 1), small/petite 18 (top row 3), stooped elder 18 with
  the head 1 px forward.
- Head: **8 rows** crown to chin (regular), 10 px skull (x3..12); hair may add 1 px each side (max x2..13).
  **No ears outside the hair/skull outline**: an ear is one skin pixel *inside* the outline at eye height, or nothing.
- Hair or hat covers the top 3 rows of the head; at most **2 rows of bare forehead** (balding characters: 2 rows of
  skin plus side hair, never a bald dome over 3 rows).
- Eyes: 1x2 dark, on head rows 5-6 (of 8), 4 px apart (columns 5 and 10 on a front view); a lit brow pixel above
  each is fine; keep the pale eye-white pixel on tan and deep skin. Mouth or chin shading on row 7-8. No pink cheek
  dots on adults.
- Torso: **6 rows** (shoulder line to belt), arms down to the belt row, hands on rows 15-16.
- Legs: **4 rows** (5 for tall), shoes 1 row, 2-3 px each.
- Coats/skirts/robes extend over the leg rows as round 3 does.
**Hero/teen class** (player, player_run, rival, yilong, ace_m/f, trainer_m/f, ninja student, grunts, intern, jogger):
- 20 rows (top row 1). Head **11 rows**, 13-14 px wide including hair; hair/hat covers the top 6 rows; face band 5
  rows; eyes 1x2 on head rows 8-9; torso 5 rows; legs 3 rows + 1 shoe row. This is the reference's construction.
**Kids:** 16 rows (top row 5): head 9 rows (hair 4, face 5), torso 4, legs 2 + shoe.
**Outline:** outer silhouette in a *dark tinted* tone of each material (luma 25-50, never pure black); interior lines
coloured. Ink only under the shoes. This is darker than round 3's outer line and matches the reference.
**Keep from round 3 unchanged:** body variants and costumes, prop list, palette rule (<= 15 colours, hue-shifted ramps),
walk cycle, margins, back/side view details, eye-white pixel on deep skin, the silhouette check in the build.
**Acceptance check:** on a 3x in-game shot, a stranger must sort the cast into "adult" and "kid" without hesitation;
the head:height ratio of every adult sheet must be 0.38-0.45, every hero/teen 0.52-0.60; orphan pixels <= 80 per
sheet (excluding the hound and Proxy); still >= 80 distinct front silhouettes.

## 2. Re-grades and counts

### Overworld (92 sheets): A 0, B 28, C 62, D 2

Most C grades are the shared construction problem above, not individual faults; the identity, props and silhouettes
of round 3 are good and must be carried into the next round.
- **B (28):** player, player_run, rival, yilong, ace_m, trainer_m, jogger, overfit_f, boy, boy_b, boy_c, girl, girl_b,
  girl_c, kid_scientist (young class: the big head is right for them); angler, hiker, nurse, guard, coach, techie,
  mover, woman_e, sensei_cmp, grandma, league_li (hat, hair or headgear covers the forehead, so they read adult or
  close); proxy, proxy_poses (redrawn, matches the mascot; see the resemblance risk below).
- **D (2):** `leader_rumelhart` (a bald, big-eared dome over a baby face: reads as an infant; respect issue for a real
  person), `league_howard` (same, plus glasses: a near-bald balloon head). Fix: adult construction, 2 rows of forehead
  max with side hair, no ears outside the outline.
- **C (62)**, with the fix that applies to each beyond the construction change:
  - Every other adult sheet (aide, admin_margin, barista, busker, cameo_arthur/dario/demis/jensen/mark/sam/satya,
    clerk, commuter, commuter_f, elder, elder_b, founder, intern, jacket, kaiming, labhead_a-g, leader_bengio,
    leader_hinton, leader_ioffe, leader_sennrich, leader_shannon, leader_vandenoord, leader_vaswani, league_radford,
    league_russell, man, man_b-e, mom, norm, overfit_admin, prof, scholar, stealth, techie_b, techie_f, tess, turing,
    vc, woman, woman_b-d): adult construction (section 1). Shannon in particular reads as a toddler under a wig.
  - Plus map/battle mismatches: engineer, overfit_m, trainer_f, ninja_student, ace_f, leader_vandenoord, admin_margin
    (section 3). The hero-class ones (trainer_f, ninja_student, ace_f, overfit_m) are C only because of the mismatch.
  - `hallucihound`: better (three dashes, violet slate), but still a near-black 16-px block touching both side
    columns; lighten the mid-tone one step and keep 1 px of margin.

### Battle trainers (39 files incl. 2 aliases): A 9, B 24, C 6, D 0

Round 3 is a clear improvement: props now read (fork, blocks, scroll, type block, slate with chalk graph), heights vary
44-64 px, Hinton/Norm/Tally have real silhouettes, the derivative costumes are gone.
- **A (9):** player_front, engineer, commuter_f, hiker, hinton (open palm, wide sleeves, warm squint), overfit_admin
  (fan + flared coat: the best villain read), vaswani (spotlight), radford (looking back, proper scroll),
  overfit_grunt_f (selfie).
- **B (24):** yilong, rumelhart + leader_rumelhart, bengio (glasses now visible), ioffe, vandenoord, sennrich, russell,
  turing, li, director_norm, admin_margin, overfit_grunt_m, trainer_m, trainer_f, ace_m, ace_f, scholar,
  ninja_student, trainer_back, rival_front, kaiming_front, sensei_cmp_front, tess_front. Remaining nits: Russell and
  Yilong still have heavy ink outlines (edge-ink 0.70 / 0.59); van den Oord 0.51.
- **C (6), with fixes:**
  - `shannon_front` + `leader_shannon_front`: face is huge round eyes and an open mouth with a red tongue; on a real
    person this reads as a caricature. Use the gentle "wide eyes + closed smile". Feet still overlap the wheel.
  - `howard_front`: the thinning hair reads as bald at 1x and the open grin is goofy; short sandy hair with a
    receding line (3 rows of hair at the sides and back, 2 rows of forehead) and a closed smile.
  - `kid_scientist_front`: screaming open mouth; use a grin. Goggles now read.
  - `karpathy_front` and `prof_front`: see section 4.

## 3. Map vs battle: every named character that still differs, and which side changes

SPR-B's "canonical character colours" table (SPRITES2_NOTES.md, SPR-B round 3) is the source of truth: the battle
sprite carries more pixels, and SPR-B already settled it. Where the two artists crossed (each copied the other's old
version), **the map sheet changes**. Crop r3_11.

| character | map sheet now | battle sprite / canon | side that changes |
|---|---|---|---|
| Engineer | light skin, yellow hard hat | dark-brown skin (146,94,64), orange hard hat, orange hi-vis | **map** (also keeps skin-tone variety in the cast) |
| Overfit grunt m | light skin, white headband | medium-brown skin (Vaswani ramp), gold headband | **map** |
| trainer_f | straw/yellow hat, blond, blue-and-white outfit | long dark braids, mint rain jacket, mustard top, denim overall shorts, no hat | **map** |
| Ninja student | navy gi, brown hair, no topknot | teal dojo jacket, yellow belt, maroon trousers, topknot | **map** |
| ace_f | white top, navy skirt | navy track jacket with white sleeve stripes | **map** (add the jacket) |
| van den Oord | teal headphones, clean-shaven | orange headphones, short blond beard | **map** |
| Margin | brown bob | dark low bun, side fringe, black headset | **map** |
| Hinton | ankle-length navy coat | navy gi with wide sleeves, black belt, grey scarf | **map**: keep the length but add the belt and wide sleeves so it reads as the gi |
| Karpathy / prof | clear-rim glasses | battle lenses now read darker than before (section 4) | **battle** (revert the face) |
| Kaiming (unused front) | glasses | no glasses on the new front | **battle**, only if it is ever wired in |
| Matched now | player, rival (and the new rival_front), yilong, Rumelhart, Shannon, Bengio, Ioffe, Vaswani (176,118,78 vs 198,134,92: same ramp family, fine), Sennrich, Radford, Howard, Li, Russell, Turing, Norm, Tally, grunt f, trainer_m, hiker, commuter_f, kid scientist, scholar, tess, sensei | - | - |

## 4. Karpathy and the professor (spr_b_7, r3_06, r3_09)

- `prof_front`: **the face changed too much.** The glasses, the professor's key identity feature, are effectively gone
  at 1x (a faint frame), the eyes became large round dark pupils with highlights, and the smile is a different, younger
  person. The coat clean-up (white, pale cool grey, blue-grey) and the outline are real improvements.
  **Recommendation: revert the head (from the brow line up to the collar) to the archived `prof_front.png` pixels and
  keep only the coat, hair-cluster and outline clean-up.** If the old grin must be softened, change at most 2 pixels
  (close the teeth row); do not touch the glasses or eyes.
- `karpathy_front`: still recognisably him (hair, coat, pose unchanged), but the new 2x2 dark eyes fill the lenses, so
  the glasses now read **more** like sunglasses than in the archive, where the lenses were a light grey-blue band.
  **Recommendation: same as the professor: revert the face to the archive, keep the coat clean-up**; the only face
  edit allowed is replacing the dark mouth smear with a 2-px warm line. The 2-px head enlargement still needs the
  owner's yes.
- Neither is creepy now; the risk is the opposite: the owner liked a specific face and it has been swapped for a
  generic one.

## 5. Resemblance check

- The four costume changes are fine: ninja student (topknot, teal jacket, yellow belt), trainer_f (braids, mint
  jacket, overalls), trainer_m (beanie, windbreaker), ace_f (track jacket). None reads as Ryu, Ken, May/Leaf or a
  magical girl any more.
- **New risk, medium: Proxy (chars/proxy, proxy_poses, and the mascot creature it copies).** A round cream body with
  yellow-tipped ears, rosy cheek dots and a **zig-zag lightning-bolt tail** combines Pikachu's two signature traits
  (bolt tail + red cheeks) on a Togepi/Jigglypuff-like body. Replace the bolt tail with something of our own (a
  loading-ring or cursor-arrow tail) and drop the cheek circles. This belongs to the creature artists, but the map
  sheets must follow.
- Low: `hiker_front` (red cap, beard, big frame pack, staff) is the classic monster-game Hiker class archetype; it is
  generic enough, but a non-red hat would distance it. `boy` overworld (green cap, yellow shirt) is the generic
  "bug catcher" kid; fine.
- Nothing else in the round-3 cast is close to a specific existing character.

## 6. Instructions for the next round

**SPR-A (overworld), in order:** (1) apply the adult/hero/kid construction in section 1 inside folk.py, keeping all
round-3 variants, props and margins; (2) remove the protruding 1-px ears and cap bare forehead at 2 rows; (3) adult
outer outline in a dark tinted tone (luma 25-50); (4) fix the seven map-side mismatches in section 3; (5) re-check
orphans <= 80 per sheet and distinct silhouettes >= 80; (6) send a three-way sheet (ORIGINAL | NEW | reference cell)
for the named cast at 4x plus a 3x in-game crowd shot.
**SPR-B (battle), in order:** (1) revert the Karpathy and professor faces to the archive, keep the coat/outline work;
(2) Shannon, Howard and kid scientist expressions to closed or gentle smiles; Howard's hair; (3) lift ink outlines on
Russell, Yilong and van den Oord to cloth tones; (4) Proxy tail and cheeks (with the creature artist).
