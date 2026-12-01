# Creature sprites, round 2: independent critique

Critic: SPRITES2 creature critic (second pass). Date 2026-12-01. Scope: all 107 creatures (front, back,
16px icon, 20px party mini) after SPR-C1 round 2 (`d1ae44a`) and SPR-C2 round 2 (`1b48152`), plus item
icons, fx and the frame question. Nothing in the game was changed by this review.

How this was judged:
- Bar: the owner's two references (a commercial GBA overworld sheet and a ~100-sprite trainer sheet), read as a
  craft standard for 64x64 creatures: <=15 colours, coloured 1-px outline, 3-tone hue-shifted ramps, one light
  direction, a silhouette with one unmistakable feature, an expressive face, big clean clusters, a true rear view.
- Measured with a script on every shipped PNG (`scratchpad/sprites/critic2/metrics.py`, `interior.py`):
  colours, semi-transparent pixels, near-black share of the rim, single-pixel orphans, clusters under 3 px
  (all and **interior only**, i.e. not counting outline segments), bounding box, baseline, eye detection,
  back-vs-front similarity, and silhouette IoU between all 5,671 species pairs.
- Seen at real 1x in the running game (own snapshot build, Playwright, deviceScaleFactor 1, port 5471):
  28 battles (all three starter lines at every stage, the six legendaries, all four Proxy forms as foe and as
  the player's back, optimiser/activation/architecture creatures, HalluciHound), two party menus of six,
  the PromptDex list and detail, and a full 30-slot storage box.
- Crops: `docs/reviews/sprites2/critic2/01..25_*.png`.

## Verdict per area

| Area | Verdict | One line |
| --- | --- | --- |
| Technical hygiene (palette, alpha) | **would pass** | All 214 battle sprites have <=15 colours and 0 semi-transparent pixels; baselines are consistent (feet at y=60-62). This part of the brief is done. |
| Fronts, C1 half (0-53) | **close** | Round 2 really did simplify: interior speckle median 3.5 per 1000 px. But the face problem is unsolved on the most important sprites: the Claude Fable and GPT 5.5 starters have no readable face at 1x. |
| Fronts, C2 half (54-106) | **no** | Still reduced paintings: interior speckle median 24.9 per 1000 px, 7x the C1 half, despite the notes saying "cleaned now means simplified". The Proxy line, the final boss, is the noisiest family in the game. |
| Backs | **close** | C1 backs are true rear views at a closer camera (good, keep). 10 backs are side views, 2 are smaller than their fronts, and several starter backs are mostly hidden by the text box. |
| Evolution lines | **close** (GLM) / **no** (Claude, GPT, Proxy) | GLM escalates clearly. Claude Sonnet does not show Haiku; Opus loses its face. GPT 5.5 -> Thinking is a recolour of two dots. The Proxy line does not read as "cute becoming uncanny"; it reads as "getting dirtier". |
| Legendaries | **no** | Only AlphaGo looks special. AGI looks like a route-1 common, Perceptron Mk I is a brown lump, AlexNet and Transformer are noise. Legendaries are on average only 1.25x the pixel mass of a common. |
| The bestiary as one set | **no** | Two hands (C1 clean, C2 speckled), eight eye conventions, rims from 0% to 86% near-black, two scale systems, and three palette gluts (eight teal/cream foxes, twelve white/pale-blue bodies, a brown/gold beetle cluster). |
| Menu minis and icons | **no** | The k-means whole-body downscale gives coloured blobs. In the storage box, RNN/LSTM/Transformer(base), Word2Vec/Embedding, Byte/BPE, SGD/Momentum and the four Proxy forms cannot be told apart; almost no icon has a face. |
| Item icons | **close** | Eight tinted templates, clean and coloured-outlined, but every orb is a ball-with-band-and-button (see originality) and does not match the gold/teal orb thrown in battle. |
| fx | **would pass** | Emotes, item ball, satchel and orb sheets are clean; soft shadows removed. |
| Originality | **no** | Sixteen creatures plus the orb icon read as specific existing creatures/characters; three are strong (Proxy's lightning tail, Qwen as a well-known purple dragon, T5 as a nine-tailed fox). |
| One game (creatures vs people vs tiles vs UI) | **close** | Tiles, UI and people are flat and clean; C1 creatures now sit with them; C2 creatures are visibly a denser, noisier painting style. The battle message box (orange) and every other box (navy) are two frame systems. |

## Counts

Grades across all 107 species (front / back):

| Grade | Fronts | Backs |
| --- | --- | --- |
| A (A-) | 1 | 0 |
| B (B+, B, B-) | 42 (3 / 15 / 24) | 55 (4 / 18 / 33) |
| C (C+, C, C-) | 60 (34 / 25 / 1) | 51 (32 / 19 / 0) |
| D | 4 | 1 |

By half: C1 fronts 26 B, 27 C, 1 D (backs 37 B, 17 C). C2 fronts 1 A, 16 B, 33 C, 3 D (backs 18 B, 34 C, 1 D).
A "B" here means it would sit in a commercial GBA set after small fixes; "C" means a player would notice it as
amateur next to the references; "D" means it fails at 1x.

## Measured facts that drive the verdicts

- Interior speckle (same-colour clusters under 3 px that do not touch the outline, per 1000 body pixels):
  C1 mean 9.0, median 3.5; C2 mean 29.3, median 24.9. Worst: HalluciHound 104, Proxy ascendant 66,
  Transformer(base) 64, Residual 60, AlexNet 58, Proxy needle 53, Word2Vec 52, Embedding 51, AGI 47, CLIP 47.
  Cleanest (0-1): GPT-5.4 mini, GPT 5.5 Thinking, Llama Scout, Llama Behemoth, SGD, Momentum, Sigmoid, GLM Max,
  Adam, ELIZA, DeepSeek Flash, GPT-1, Claude Haiku.
- Near-black share of the rim: 14 fronts at 50% or more (HalluciHound 86, Momentum 82, VQ-VAE 78, Byte 71,
  SGD 70, LayerNorm 69, Mistral Small 67, BERT 67, PixelCNN 66, BPE 60, ...) and 18 at under 10%, four of them
  with effectively no outline (LeNet 0, Dropout 0, Proxy ascendant 0, LoRA 1). One line weight this is not.
- Scale: C1 uses stage boxes (stage-1 mean 1598 px, stage-3 2116 px); C2 fills ~62 px wide whatever the stage
  (stage-1 mean 1925 px, stage-3 mean 1880 px). So a C2 first form is bigger than a C1 middle form, nanochat
  (stage 3) is smaller than many stage-1s, and legendaries (2099-2643 px) barely exceed Claude Opus (2679).
  Smallest: Command R 1057, Qwen 1100, Markov Chain 1129, Gemini Flash 1159, Residual 1189, HalluciHound 1263.
- Silhouettes: SGD/Momentum IoU 0.92 (a scaled copy). The round-blob cluster (SGD, Momentum, Capsule, GloVe,
  Softmax, Entropy, T5) all pair at 0.81-0.89. Byte/BPE 0.82. Proxy mascot/needle 0.80.
- Backs: 10 are side views (Sigmoid, GRU, Residual, N-gram, Embedding, Markov Chain, Positional Encoding,
  Inception, LoRA, Guardrail). Distiller's back is 1197 px vs a 1928 px front; CNN 1469 vs 2033; HalluciHound
  front 41 px tall vs a frame-filling back.

## Evolution lines as families

Crops: `01_line_claude.png`, `02_line_gpt.png`, `03_line_glm.png`, `04_line_proxy.png`.

**Claude (Haiku / Fable -> Sonnet -> Opus): no.** Fable and Sonnet clearly relate (black coat, cream flame,
gold spirals) and the size escalates. But (1) Sonnet shows nothing of Haiku, though the brief says Sonnet is
where "the lynx and the fox-kirin met"; Haiku is the best sprite of the four and an orphan. (2) Opus turns into
a tortoise whose shell, mane and body share one mid value; at 1x it is an orange lump and the face is gone.
(3) The first starter a player sees, Fable, has a 2-px orange slit for an eye inside a dark muzzle: the face does
not read at 1x in the dex, the battle, or the party mini. Escalation should come from posture and one new
feature per stage (Sonnet: lynx tufts + longer stride; Opus: the shell as a mantle on a still-visible head).

**GPT (5.4 mini -> 5.5 -> Thinking -> xhigh): no.** The mini (round teal seed with shards) is excellent and the
5.5 starter drops everything that made it so: the shards are gone, the body is cream/teal patchwork, eyes 2 px.
5.5 -> Thinking adds two brown antenna balls and nothing else; the chin-on-paw pose from the concept is lost.
xhigh escalates (wings) but wings and body are one teal. Worse, GPT-1, GPT-2, minGPT, nanoGPT and nanochat use
the same teal/cream fox (`07_teal_fox_glut.png`): eight foxes from three lines that a child could not sort.

**GLM (GLM -> Plus -> Max): close.** The best line: indigo/jade/gold carries through, each stage adds a feature
(leaf wings -> mane -> three heads), and size escalates. Fixes: the cat -> horse species jump is abrupt (give
GLM a longer muzzle and hooves-in-waiting), and Max's three heads have 1-2 px eyes at 1x.

**Proxy (mascot -> student -> needle -> ascendant): no.** The required read is "the same cute creature becoming
over-optimised and uncanny, never evil". What ships:
- The family resemblance is carried by cream fur, gold ear tips and the zigzag tail. Good in principle, but the
  zigzag gold tail plus gold-tipped round ears on a cream creature is the signature of a very famous electric
  mouse (see Originality). It must change.
- Mascot -> student jumps from a ball to a biped; the student no longer looks like the mascot standing up.
- Uncanny should come from clean, too-perfect things: dead symmetry, a fixed smile, eyes that are slightly too big
  and identical, medals multiplying, UI gauge needles growing out of the fur in tidy rows. Instead, needle and
  ascendant are the noisiest sprites in the game (interior speckle 53 and 66): they read as dirty or moulting,
  and at 1x the ascendant's pale face disappears into pale fur, so the final boss has no face.
- Never evil: correct, nothing reads evil. Keep that.

## Legendaries

Crop: `05_legendaries_vs_commons.png`. Next to Classifier and Gemma 4, only **AlphaGo** reads as special:
an elegant crane with a Go-board wing, distinct palette, strong diagonal. **Transformer** has a good silhouette
(spread wings, fan of heads) but is white on white with thin necks and no focal face. **LeNet** is a good concept
(snow lynx with digit stripes) drawn without any outline and with a face that vanishes at 1x. **AlexNet** reads
as two lions mashed together (the "split halves" idea is noise at 64 px). **Perceptron Mk I** is a brown
camouflage beetle whose head is small next to its wing cases. **AGI** is a small soft pink ghost with a dot face
and no outline: it looks like the first wild encounter of the game, not the last myth. Legendaries need the full
64x63 box, a calm imposing pose, a two-colour signature that no common uses, and a crisp face.

## The bestiary as one set

- **Two hands.** C1 round 2 (prompted for big shapes, then `simplify`) and C2 (grid-sampled or re-reduced
  paintings plus `simplify`) differ by 7x in interior speckle. Put C2 fronts beside C1 in the roster sheet and
  they look like a different game's art.
- **Eyes.** At least eight conventions (`15_eye_conventions.png`): orange slit (Fable), glossy anime with a big
  highlight (Proxy, GPT-5.4 mini, Quantizer), dot + blush (AGI), black bead (Classifier), two dots (Gemma 4),
  red slit (HalluciHound), stamped 2x3 blocks (Gelu, C2 `EYES` table), none at 1x (LeNet, Transformer(base),
  Claude Opus). Pick one: 2 px wide x 3 px tall, dark iris with a 1-px light glint at top-left, a lighter
  socket/mask around it on dark-faced creatures; small creatures may go 2x2. Anime-glossy is reserved for the
  Proxy line only, as the "too cute" tell.
- **Line weight.** Coloured outline on most, near-black on 14, none on 4 (`14_outline_inconsistency.png`).
- **Scale.** Two systems (see measured facts). Adopt C1's stage boxes for every species, and a 64x63 box for
  legendaries and the final Proxy form.
- **Palette gluts.** Teal/cream (8 foxes), white/pale blue (RNN, LSTM, Transformer base, char-rnn, RMSProp,
  LeNet, Quantizer, Capsule, Dropout, Boltzmann, Transformer, Constitution: `08_white_glut.png`), brown/gold
  (SGD, Momentum, Adam, AdamW, Perceptron, MLP, ResNet, Perceptron Mk I). A set reads as one set when each
  species owns a colour pair; at present whole lines share one.
- **Light direction.** Mostly top-left on C1; many C2 sprites keep the painted source lighting (top or front),
  e.g. Softmax, GloVe, AlexNet.

## Menu minis and icons at 1x

Crops: `20/21_ingame_party_minis*.png`, `22_ingame_storage_icons.png`, `23_ingame_dex_list.png`,
`24_all_icons_3x.png`. Whole-creature minis are the right idea, but a 5-colour k-means downscale cannot draw:
- In the storage box at 1x: RNN, LSTM and Transformer(base) are three identical white blobs; Word2Vec and
  Embedding are two navy blobs; Byte and BPE two charcoal blobs; SGD and Momentum two brown balls; the four Proxy
  forms are four cream blobs. In the dex list the four Claude forms are four cream/black smudges.
- Faces: of 107 icons perhaps a dozen show a face (GLM, GPT-5.4 mini, Proxy mascot, Gemma 4, Classifier, Byte).
- Party minis: Transformer(base) is a white jumble, Llama Behemoth a muddy blob with a red smear, T5 a grey
  clot, Kimi a purple blob; Claude Opus's mini touches the top of the row.
- Verdict: these need to be drawn at 16 px, by hand (or by code that places hand-authored parts), per species:
  one silhouette feature, the species' two key colours, a 2x2 or 1x2 eye, a 1-px coloured outline.

## Item icons and fx

- Item icons (`25_item_icons.png`, `src/game/ui/itemIcons.ts`): eight procedural templates tinted per item
  (orb, medicine, berry, chip, doc, evolution gem, field shield, key). Clean, coloured outlines, readable. But:
  (1) the orb template is a coloured upper half, white lower half, dark band and centre button, i.e. the
  trademark capture-ball pattern; the Prompt Orb's purple-over-white is close to that game's top-tier ball.
  (2) The bag shows a purple/white orb while the orb thrown in battle and lying on the ground (`fx/orb_*`,
  `item_ball`) is the game's own gold/teal band-sphere with a gem. Use the gold/teal gem orb everywhere and give
  it no white half and no centre button. (3) Every patch is the same bandage, every berry the same apple: give
  the 10 most-used items their own shape.
- fx (`c2_fx_before_after.png`): emotes, item ball, satchel, orb sheets are clean, coloured-outlined, hard
  alpha. Pass. The large orb frames still show the white specular streaks as 1-px lines; fine.

## Originality (every concern)

Crop: `06_originality_flags.png`. Judged as "would a player who knows the big monster games name it at once".

**Strong (fix before shipping):**
1. **Proxy line** (all four): cream body + gold zigzag lightning-bolt tail + gold-tipped round ears = the famous
   electric yellow mouse's two signature features. The tail is meant to be a rising chart arrow; draw it as one
   (right-angled steps rising to an arrowhead, a bar-chart silhouette), and drop the coloured ear tips.
2. **Qwen** (and **Qwen Max**): a purple dragon pup, gold backswept horns, gold belly plates, sitting pose = a
   very well-known purple platform-game dragon. Change body colour (Alibaba amber/orange with jade), make it a
   serpentine lantern dragon, replace the horns with antler-lanterns.
3. **T5**: a pale fox with a fan of tails spread behind its head = the nine-tailed fox of the same famous series
   (its snowy regional form especially: white/grey with pale tips). Five tails does not save it; change the motif
   (five task-tag banners, five colours) or the animal.
4. **Orb item icon**: the band-and-button sphere; see Item icons.

**Moderate (change the cue named):**
5. **Whisper**: cream fennec, huge ears, sitting = a famous fire-fox starter. Change the ears (lilac sound rings
   as the ear shape) and the body colour.
6. **Mistral Small**: orange fox kit with big cream ears = same starter family. Swept wind ears.
7. **VGG**: hermit crab under a layered striped stone pyramid = an existing rock hermit-crab line. Use a tower of
   identical cubes (the brief).
8. **Inception**: green chameleon with a spiral tail = an existing colour-change chameleon. Lose the spiral; make
   the four eyes the feature; change colour.
9. **GPT-2** and **GPT-1** (and to a lesser degree GPT 5.5 and the minGPT line): cream body with green/teal
   leaf-shaped ears and tail = the leaf evolution of a famous evolve-into-many fox. Use fins or a horn, not leaf ears.
10. **GloVe**: tan hedgehog with a leafy green back = a famous grass mythical hedgehog. Make the quills tied pairs
    in a non-green colour.
11. **N-gram**: green segmented caterpillar with antennae = the first-route bug of the first games. Change colour
    and silhouette.
12. **PixelCNN**: painter with a beret and a brush = an existing painter creature's concept (different animal).
    Drop the beret.
13. **Gemini Flash / Pro**: pale blue manta = an existing kite-ray creature. Push the twin/star motif.
14. **GLM Plus**: blue-violet quadruped with a long flowing purple mane = an existing legendary beast. Shorten and
    restyle the mane as constellation locks.
15. **AlexNet**: red/gold maned lion = existing fire lion designs (moderate-low).

**Low (watch, no action required):** Claude Fable/Sonnet (black fox with gold ring-like markings, a dark
eeveelution cue), ELIZA (green turtle with a sprout read), BERT (bear cub), Tanh (serpent with an orb),
SentencePiece (flying squirrel), Guardrail/WordPiece (landscape-shell tortoises), HalluciHound (dark hound with
red), Deepseek Pro (blue sea serpent), Command A (ornamented antlers), RMSProp (white rabbit with ribbon),
Temperature (half fire / half ice is a common anime concept), AGI (pink floating puff). Previous AGI fox concern:
resolved.

## One game?

Tiles, UI and people are flat, clean, coloured-outlined pixel art. C1 creatures now belong with them. C2
creatures (and the C1 holdovers Transformer(base), T5, LSTM, GRU) are denser, with painted lighting and 1-2 px
texture, so battles against C2 species look like a different artist's game. The PromptDex frame, party rows and
storage panels are one system (navy + cream with orange for selection), and the battle HUD matches it, except for
the battle message box.

**Frame decision: keep the navy frame.** Use the 2-px navy/mid-blue + cream frame for every text box, including
the battle message box (`ui/frame_battle`). Orange stays as the accent only: selected party row, dex header bar,
cursor, bag category panel. Reasons: navy is already the overworld dialogue box, the battle command box, the
party rows, the storage and bag panels, and the HUD lines; an orange frame doubles as the "selected" colour and
fights the many orange creatures (the Mistral line, Haiku, AlexNet, Distiller) that stand right above it.

## Systemic problems, ranked

1. **C2 is still reduced paintings.** Interior speckle median 24.9 vs 3.5 in C1. The `simplify` pass absorbs
   1-2 px flecks but leaves 2-3 px texture everywhere; a 64-px creature needs to be drawn with big shapes. The
   final boss line is the worst case.
2. **Faces do not read at 1x on the sprites that matter most** (Fable, GPT 5.5, Opus, Proxy ascendant, LeNet,
   Transformer, Transformer(base), Glm Max, DeepSeek Pro). A creature game lives on faces.
3. **Icons/minis are blobs.** The storage box and dex cannot be used to tell species apart.
4. **Originality.** Three strong, eleven moderate cases. The owner should not ship a lightning-tailed mascot.
5. **No one hand:** eight eye conventions, rim darkness 0-86%, two scale systems, light direction mixed.
6. **Palette gluts:** teal/cream foxes, white/blue mustelids, brown/gold beetles. Lines share palettes, species do not own colours.
7. **Legendaries are not legendary.**
8. **Backs:** 10 side views, 2 under-scaled, starter backs mostly hidden by the text box (raise the art or
   compose the back so the head and one feature sit above y=40).
9. **Near-duplicates** (SGD/Momentum, Word2Vec/Embedding, Byte/BPE, ReLU/GELU, Adam/AdamW, AWD-LSTM/ULMFiT,
   GPT 5.5/Thinking): evolutions must change the silhouette, not only the size or one prop.
10. **Item orb** pattern and the bag/battle orb mismatch.

## The twenty-five worst sprites

1. `proxy_ascendant_front` (D): final boss, pale pile, no face at 1x, no outline, speckle 66.
2. `proxy_needle_front` (D): speckle 53; dirty, not uncanny.
3. `transformer_base_front` (D): white noise and four orbs.
4. `nanogpt_front` (D): speckled thin runner.
5. `distiller_back` (D): half-size, a different pose from the front.
6. `hallucihound_front` (C-): the first antagonist; 41 px tall, near-black, speckle 104.
7. `claude_fable_front` (C): the no.1 starter without a face.
8. `agi_front` (C): the final myth looks like a common.
9. `residual_front` (C): hairline arc, tiny body.
10. `alexnet_front` (C): two mashed lions.
11. `transformer_front` (C): no focal face, thin white heads.
12. `perceptron_mk1_front` (C): brown lump.
13. `claude_opus_front` (C): face buried, one value.
14. `word2vec_front` (C): speckled wings, tiny body.
15. `embedding_front` (C): a near-duplicate of Word2Vec.
16. `t5_front` (C): grey mush, nine-tail read.
17. `qwen_front` (C): famous-dragon read.
18. `deepseek_pro_front` (C): dark coil, no face.
19. `constitution_ai_front` (C): no value contrast.
20. `softmax_front` (C): fan noise eats the face.
21. `markov_chain_front` (C): thin lemur, stones as dirt.
22. `lstm_front` (C): two animals.
23. `inception_front` (C): speckle and a chameleon read.
24. `proxy_student_front` (C): breaks the line, speckled.
25. `gpt_5_5_front` (C+, listed for its weight): the GPT starter is patchwork with 2-px eyes.

(And, as a category, all 107 `_icon` and `_face` minis.)

## What is genuinely good and must be kept

- **Classifier** (A-): the bar for the whole set. Clear raccoon, a prop that explains the concept, readable face,
  clean 3-tone clusters, coloured outline. Every redraw should be compared side by side with it.
- **Claude Haiku, GPT-5.4 mini, AlphaGo, GLM, Gemma 4, Byte, WaveNet, ELIZA, Grok, Tanh, Perceptron, PixelCNN,
  Phi mini, Llama Scout, BatchNorm, SGD** (B to B+): clean, one feature each. Keep (PixelCNN minus the beret).
- **C1's true rear backs at a closer camera** (Haiku, Sonnet, GPT-5.4 mini, Gemma 4, GLM Plus): exactly the GBA
  convention. Apply it to C2.
- **The hygiene pipeline**: <=15 colours, hard alpha, coloured outline rebuild, the `simplify` pass. Keep running
  them; they are necessary, just not sufficient.
- **Concepts**: most species concepts are clever and original (ReLU hockey-stick lizard, Dropout fading cat,
  Batch/LayerNorm otters, Byte cube beetle, AlphaGo board crane, Classifier sorter, VQ-VAE codebook octopus).
  The problem is execution, not ideas.
- **fx emotes and the slim dialogue frame** with the name tab.

## Per-species table

Columns: front and back grade; back view type; colours front/back; interior speckle (clusters <3 px inside the
body per 1000 px; target < 10); near-black share of the front rim (target 10-35%, only where forms touch the
ground or overlap); front height in px.

| # | id | front | back | back view | cols F/B | interior speck F | near-black rim F | h F | reason | fix |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | claude_fable | **C** | B- | rear | 15/15 | 12.2 | 17.2% | 50 | The no.1 starter has no face at 1x: a 2-px orange slit in a dark muzzle; mane is six loose cream flames. | Head to ~40% of body height, cream muzzle mask, 2x3 orange eyes with a glint, mane as 3 big locks. Back: raise 6 px so the gold-spiral haunch clears the text box. |
| 1 | claude_haiku | **B+** | B+ | rear | 15/15 | 1.0 | 43.6% | 51 | Clean lynx, readable face, strong tufted-ear silhouette. | Keep. Add a 1-px glint to each eye. |
| 2 | claude_sonnet | **C+** | B | rear | 15/15 | 11.0 | 31.5% | 59 | Reads as a longer Fable; nothing of Haiku (the brief says "they met in the middle"); 1-px eye. | Give it Haiku amber on the legs/chest and the lynx ear tufts; 2x3 eye; mane 3 locks. |
| 3 | claude_opus | **C** | C+ | rear | 15/14 | 8.8 | 29.0% | 60 | Shell, mane and body all mid-orange/cream: one lump at 1x; face buried. | Push the dark-coated head 4+ px forward of the shell, shell one value darker, cream mane 3 locks; face with 2x3 eyes. |
| 4 | gpt_5_4_mini | **B+** | B+ | rear | 15/15 | 0.0 | 30.9% | 49 | Big face, clean clusters, floating shards: the best first form. | Keep. |
| 5 | gpt_5_5 | **C+** | B- | rear | 14/14 | 4.3 | 41.4% | 54 | A starter made of teal/cream patchwork; 2-px eyes; ears dominate; reads close to an eeveelution; the mini's shards vanished. | Cream body with 3 large teal shapes, 2x3 eyes, carry 2 floating shards from the mini; break the leaf-ear read (fin ears). |
| 6 | gpt_5_5_thinking | **C+** | B- | rear | 15/12 | 0.0 | 39.6% | 56 | Same patchwork as 5.5; the only change is two brown antenna balls; chin-on-paw pose lost. | Make the pose do the work (seated, paw at chin, eyes half-closed), a gold glyph halo instead of brown balls. |
| 7 | gpt_5_5_xhigh | **C** | C+ | rear | 15/15 | 2.1 | 20.4% | 59 | Wings and body share one teal; face tiny; strong spread silhouette but no focal point. | Wings one value lighter with gold edge, body darker, head larger with 2x3 eyes. |
| 8 | gemini_flash | **C+** | B- | rear | 15/15 | 21.3 | 7.8% | 42 | Pale manta reads; face 2 px; interior speckle; close to a blue manta from an existing game. | Twin-star face markings, 2x3 eyes, fewer facets; make the twin/spark idea the silhouette (two tails or split wings). |
| 9 | gemini_pro | **C** | C+ | rear | 15/15 | 21.2 | 39.5% | 56 | Two faces of 2-3 px, crystals noisy: a crystal heap at 1x. | Two heads 10+ px each, crystals cut to 4 shapes. |
| 10 | gemma_4 | **B** | B+ | rear | 15/15 | 1.7 | 25.7% | 56 | Clean sprout golem; eyes two dots, expression blank. | 2x3 eyes with glint and a mouth. |
| 11 | glm | **B** | B | rear | 15/15 | 1.5 | 26.4% | 50 | Clean, green eyes read, leaf wings; indigo body close to its dark outline. | Lift the body one step lighter or outline in a deep violet, not near-black. |
| 12 | glm_plus | **B-** | B- | rear | 15/15 | 3.0 | 44.6% | 58 | Mane reads; profile face ok; flowing purple mane on a blue-violet quadruped echoes a famous legendary beast. | Mane as constellation-lock shapes with gold dots, shorter, not a flowing ribbon. |
| 13 | glm_max | **C+** | C+ | rear | 15/15 | 0.5 | 28.1% | 60 | Three heads now separate at 2x; at 1x eyes are 1-2 px; back is mostly mane. | Each head lighter than the body, 2x3 eyes; back shows three necks. |
| 14 | mistral_small | **B-** | B | rear | 15/13 | 1.5 | 67.4% | 50 | Clean orange fox; big cream ears read close to a well-known fire fox starter; 67% near-black rim. | Wind motif in the ears (swept, not cupped), coloured outline. |
| 15 | mistral_medium | **C+** | B- | rear | 15/15 | 9.6 | 29.9% | 54 | Interior swirl and speckle (86/1000). | Simplify swirls to one per flank. |
| 16 | mistral_large | **C+** | B- | rear | 15/15 | 3.6 | 26.5% | 59 | Mane + grey cyclone busy; cyclone reads as a rock; orange-with-cream-mane wolf. | Cyclone in the line's pale blue, as 3 arcs; mane 3 locks. |
| 17 | deepseek_flash | **B-** | B- | rear | 15/15 | 0.6 | 35.9% | 60 | Strong spiky silhouette; face lost in blue. | Light muzzle and 2x3 eyes. |
| 18 | deepseek_pro | **C** | C | rear | 15/15 | 5.9 | 51.6% | 60 | Dark blue coil, face unreadable at 1x, heavy near-black rim (52%). | Lighter head and belly, value separation between coils, coloured outline. |
| 19 | kimi | **B-** | B- | rear | 15/15 | 4.5 | 38.9% | 60 | Bold bat-moth silhouette, moons read; purple face on purple. | Pale face mask, 2x3 eyes. |
| 20 | command_r | **B-** | B | rear | 15/14 | 6.1 | 16.4% | 50 | Clean fawn but the smallest sprite in the game (1057 px). | Scale to the 52x50 stage-1 box fully. |
| 21 | command_a | **C+** | B- | rear | 15/15 | 31.1 | 28.3% | 60 | Antler baubles noisy, thin legs. | 3 index-card tines per antler, legs 3 px. |
| 22 | llama_scout | **B** | B | rear | 15/15 | 0.0 | 31.4% | 50 | Clean, scarf reads; 1-px eye. | 2x2 eye with glint. |
| 23 | llama_maverick | **C+** | C+ | rear | 15/15 | 5.4 | 35.1% | 60 | Braids busy (old design cleaned). | Braids as 2 thick ropes with 3 beads. |
| 24 | llama_behemoth | **B-** | B | rear | 15/15 | 0.0 | 30.2% | 60 | Simple wool now; doll face. | Llama muzzle (longer, split lip), smaller eyes set wider. |
| 25 | grok | **B** | B | rear | 15/15 | 4.1 | 15.1% | 50 | Clean, eye and beak read. | Keep. |
| 26 | grok_heavy | **B** | B- | rear | 15/15 | 3.0 | 23.2% | 60 | Reads; close to grok. | More silhouette change (crest, wider wings). |
| 27 | qwen | **C** | B- | rear | 15/15 | 8.5 | 48.7% | 50 | Purple pup-dragon with gold backswept horns and gold belly: reads as a famous purple game dragon; dark-red smudges. | Redesign colour and build: a serpentine lantern dragon in amber/jade, no backswept gold horns. |
| 28 | qwen_max | **C+** | C+ | rear | 15/15 | 1.3 | 28.0% | 60 | Jester dragon, same purple/gold cues; busy. | Follow the qwen redesign; lanterns as the one feature. |
| 29 | phi_mini | **B** | B | rear | 15/15 | 19.9 | 17.8% | 50 | Clean owlet. | Keep. |
| 30 | phi | **C+** | C+ | rear | 15/15 | 38.0 | 23.7% | 60 | White feathers + floating books busy (interior speck 38). | Drop to 2 books, feathers 3 tiers. |
| 31 | eliza | **B** | B | rear | 15/15 | 0.6 | 21.2% | 56 | Clean, quote marks read. | Keep; change the leaf ears so it is less sprout-turtle. |
| 32 | gpt_1 | **B-** | B | rear | 15/15 | 0.9 | 11.6% | 50 | Egg hatchling reads; cream + green leaf ears echo a known leaf fox. | Use the line's own fins/horn, sepia-brass vintage palette. |
| 33 | gpt_2 | **C+** | B- | rear | 15/15 | 8.3 | 18.9% | 60 | Patchwork; cream body + green leaf-shaped ears and tail: the leaf-fox read. | As gpt_1; differentiate from gpt_5_5 palette. |
| 34 | bert | **B-** | B- | rear | 15/15 | 4.6 | 67.1% | 56 | Face reads; 67% near-black rim. | Coloured outline (dark amber). |
| 35 | t5 | **C** | C | rear | 14/12 | 30.7 | 11.0% | 56 | Grey mush; face tiny inside a fan of tails: reads as a nine-tailed fox. | Redesign: five task-tag banners in five colours, not a tail fan behind the head. |
| 36 | sgd | **B** | B- | rear | 13/14 | 0.0 | 70.1% | 50 | Clean pill-bug, arrows read; face small. | 2x2 eye; keep. |
| 37 | momentum | **C+** | C+ | rear | 13/12 | 0.0 | 82.4% | 58 | A scaled SGD (silhouette IoU 0.92); 82% near-black rim; no face. | Half-unrolled leaning pose with a visible face; coloured outline. |
| 38 | adam | **C+** | C+ | rear | 15/15 | 0.6 | 40.3% | 60 | Busy plate armour; pose reads. | Plates as 4 big shapes; two moment rings bold. |
| 39 | adamw | **C+** | C+ | rear | 15/15 | 4.3 | 49.8% | 60 | Thin; same plates. | Thicker limbs; silver trim as the one feature. |
| 40 | rmsprop | **C+** | B- | rear | 15/15 | 40.3 | 35.8% | 56 | Interior speckle 40/1000; scarf reads. | Fur 2 tones, scarf 1 thick band. |
| 41 | sigmoid | **B-** | C+ | side | 15/15 | 0.0 | 11.7% | 50 | Step-curve concept reads; back is a side view. | True rear: coil seen from behind, head turned. |
| 42 | tanh | **B** | B | rear | 15/15 | 3.0 | 28.6% | 57 | Clean, ring reads. | Keep. |
| 43 | relu | **B** | B- | rear | 15/15 | 2.2 | 28.4% | 54 | Hockey-stick idea reads; face small. | 2x3 eyes. |
| 44 | gelu | **B-** | B- | rear | 15/15 | 2.6 | 39.0% | 60 | Close to ReLU. | Make the smooth curve the silhouette (arched back). |
| 45 | perceptron | **B** | B | rear | 15/15 | 1.4 | 17.8% | 50 | Readable face, 3 antennae. | Keep. |
| 46 | mlp | **C+** | C+ | rear | 15/15 | 2.4 | 39.6% | 58 | Ring of small beetles = brown noise. | 3 big beetles in a row. |
| 47 | resnet | **B-** | B- | rear | 15/15 | 9.1 | 25.7% | 60 | Totem reads, short. | Make it taller (stage 3). |
| 48 | rnn | **C+** | B- | rear | 15/15 | 39.3 | 12.8% | 50 | White with blue speckle; small face. | Blue marks as 3 shapes; bead loop bold. |
| 49 | lstm | **C** | C+ | rear | 15/14 | 31.8 | 13.7% | 58 | Reads as two animals; gate arches lost. | One stoat, three amber arches big. |
| 50 | transformer_base | **D** | C | rear | 15/15 | 64.5 | 14.6% | 57 | The noisiest C1 sprite (interior speck 64): white noise + four orbs. | Redraw: solid white body, 2 orbs, face 2x3. |
| 51 | gru | **C** | C | side | 15/15 | 3.3 | 20.4% | 55 | Gold arches outweigh the marten; back is a side view. | Arches half size; marten big; true rear. |
| 52 | wavenet | **B** | B | rear | 15/15 | 4.4 | 46.9% | 56 | Clean jellyfish with a face. | Keep. |
| 53 | batchnorm | **B** | B | rear | 14/14 | 2.5 | 48.0% | 56 | Clean otter. | Keep. |
| 54 | layernorm | **B-** | B- | rear | 15/14 | 30.3 | 68.8% | 60 | Floating otter reads; 69% near-black rim. | Coloured outline. |
| 55 | dropout | **B-** | C+ | 3/4 | 15/15 | 10.4 | 0.0% | 42 | Fading-cat concept reads; no outline at all (0%). | Coloured outline on the solid part; back true rear. |
| 56 | residual | **C** | C | side | 15/13 | 60.0 | 52.6% | 41 | 1-px skip arc, interior speck 60, body only 41 px tall; back is a side view without the arc. | Arc 2-3 px, body to the box, true rear with arc. |
| 57 | softmax | **C** | C | rear | 15/15 | 36.6 | 47.7% | 63 | Feather fan noise swallows the face. | Fan as 7 big feathers in 3 tones; face 2x3. |
| 58 | temperature | **C+** | C+ | 3/4 | 15/15 | 24.6 | 6.0% | 59 | Fire/ice split reads; flame strokes noisy. | Flames as 3 tongues. |
| 59 | entropy | **B-** | C+ | 3/4 | 15/15 | 17.6 | 35.0% | 46 | Cloud cat reads; back close to front. | True rear. |
| 60 | n_gram | **C+** | C | side | 15/15 | 31.2 | 35.0% | 40 | Flat 40-px green segmented caterpillar with antennae: very close to a famous first-route bug. | Change silhouette (standing segments, n-block tiles), colours off green/yellow; true rear. |
| 61 | word2vec | **C** | C | rear | 15/15 | 52.2 | 23.2% | 39 | Speckled navy wings, tiny body. | Wings 3 tones, star dots as 5 bigger points; body bigger. |
| 62 | embedding | **C** | C | side | 15/15 | 51.4 | 48.6% | 39 | Near-duplicate of word2vec; back is a side view. | Make the cube body the silhouette (the brief's point-cloud cube). |
| 63 | glove | **C+** | C+ | rear | 15/15 | 15.3 | 27.7% | 58 | Leaf quills = field of flecks; a leafy-backed hedgehog echoes a known grass mythical. | Paired quills as 6 big tied pairs; change colour off olive/tan. |
| 64 | markov_chain | **C** | C | side | 15/15 | 28.4 | 37.5% | 42 | Thin lemur, the 3 stones read as dirt; back is a side view. | Stones 6 px with arrows; lemur bigger; true rear. |
| 65 | attention_head | **B-** | B- | rear | 15/15 | 25.0 | 24.8% | 58 | Owl reads; chest gem reads. | Keep; clean flecks. |
| 66 | positional_encoding | **C+** | C | side | 15/14 | 14.1 | 1.4% | 41 | Eel with no outline (1%); back is a mirrored side view. | Coloured outline; true rear. |
| 67 | cnn | **C+** | C+ | 3/4 | 15/15 | 11.4 | 42.0% | 53 | Crab reads; red cone prop unexplained; back smaller than front. | Prop = the 3x3 grid; back at back scale. |
| 68 | vgg | **C+** | B- | rear | 15/15 | 8.5 | 34.1% | 54 | Strong silhouette, but a hermit crab under a layered stone pyramid is very close to an existing hermit-crab line. | Tower of identical cube blocks (the brief), not a striped cone. |
| 69 | inception | **C** | C | side | 15/15 | 41.3 | 42.3% | 42 | Busy green speckle; a spiral-tailed green chameleon reads as an existing chameleon creature. | Four-eye face as the feature, nested rings not a spiral, palette off green/yellow. |
| 70 | capsule | **C+** | C+ | rear | 15/14 | 9.0 | 20.6% | 46 | White blob, small face. | Plates with 4 bold arrows; face 2x3. |
| 71 | boltzmann_machine | **B-** | B- | rear | 15/12 | 23.2 | 3.0% | 59 | Clean yak. | Nodes bolder. |
| 72 | pixelcnn | **B-** | B | rear | 15/15 | 25.6 | 65.7% | 60 | Bold and readable; painter-with-beret-and-brush concept echoes a known painter creature. | Drop the beret; canvas-filling as the feature. |
| 73 | vq_vae | **B-** | B- | rear | 15/15 | 7.9 | 78.1% | 56 | Code cube reads; 78% near-black rim. | Coloured outline. |
| 74 | dcgan | **C+** | C+ | rear | 15/15 | 29.5 | 38.8% | 59 | Two heads read; noisy. | Simplify fur to 3 tones. |
| 75 | clip | **C** | C+ | rear | 15/15 | 47.1 | 35.4% | 59 | Feather speckle 47/1000. | Two wings as big flat pictures. |
| 76 | whisper | **B** | B | rear | 15/15 | 12.6 | 12.0% | 60 | Clean fennec; huge cream ears read as a well-known fire-fox starter. | Change ear shape/colour (lilac rings as the ear), body colour off cream/orange. |
| 77 | byte | **B** | B | rear | 15/15 | 17.0 | 70.7% | 48 | Clean cube beetle, readable eyes. | Coloured outline instead of 71% near-black. |
| 78 | bpe | **B-** | B- | rear | 15/15 | 20.4 | 59.9% | 60 | Reads; close to byte. | Fused-pair silhouette (two cubes). |
| 79 | wordpiece | **B-** | B- | 3/4 | 15/15 | 22.2 | 11.1% | 56 | Jigsaw turtle reads. | Lift pieces visibly. |
| 80 | sentencepiece | **C+** | C+ | rear | 15/15 | 23.2 | 53.8% | 57 | Glider reads; 54% near-black. | Coloured outline; glyph row bold. |
| 81 | lora | **C+** | C | side | 15/14 | 37.2 | 0.7% | 49 | Pale whale on pale; the remora (the identity) is 6 px; back is a side view. | Remora 14 px lime, whale 2 values darker, true rear. |
| 82 | quantizer | **B-** | C+ | rear | 15/13 | 17.0 | 11.2% | 60 | Blocky chick reads. | Back cleaner. |
| 83 | distiller | **C** | D | rear | 15/15 | 19.3 | 39.9% | 59 | Busy, hat dominates; back is half the size and a different pose. | Redraw back at back scale. |
| 84 | rlhf | **B-** | B- | rear | 15/15 | 14.5 | 15.1% | 60 | Golden dog reads. | Cards bigger. |
| 85 | guardrail | **B-** | C+ | side | 15/15 | 22.4 | 10.8% | 43 | Fortress tortoise reads; back is a side view. | True rear. |
| 86 | classifier | **A-** | B+ | rear | 15/15 | 18.1 | 46.0% | 59 | Best creature in the game: clear raccoon, prop, face, clean clusters. | Keep. This is the bar. |
| 87 | constitution_ai | **C** | C | rear | 15/15 | 18.3 | 8.2% | 59 | Pale gold on cream: no value contrast; scroll noise. | Darker body value or darker scroll; one-leg pose bold. |
| 88 | awd_lstm | **C** | C+ | rear | 15/14 | 37.5 | 3.0% | 57 | Speckle 37/1000. | Simplify scarf and fur. |
| 89 | ulmfit | **C+** | C+ | rear | 15/14 | 28.4 | 5.0% | 60 | Reads as awd_lstm standing. | Sash and satchel bolder. |
| 90 | micrograd | **C+** | B- | rear | 15/15 | 23.9 | 26.1% | 56 | Speckle 85/1000. | Flat tail graph of 3 nodes. |
| 91 | makemore | **C+** | B- | rear | 15/15 | 34.9 | 8.3% | 60 | Busy name-tag string. | 3 tags. |
| 92 | char_rnn | **B-** | B- | rear | 15/14 | 16.0 | 10.5% | 52 | Clean white cat. | Keep. |
| 93 | mingpt | **C+** | C+ | rear | 15/15 | 23.3 | 4.1% | 60 | Teal glass fox: the GPT palette again. | Clear-glass panels with code glyphs; not teal/cream. |
| 94 | nanogpt | **D** | C | rear | 15/15 | 28.6 | 5.0% | 45 | Speckled thin running pose; 39% back IoU. | Redraw clean. |
| 95 | nanochat | **C** | C | rear | 15/15 | 26.8 | 4.7% | 48 | Speckled; bubble reads. | Redraw clean. |
| 96 | perceptron_mk1 | **C** | C+ | rear | 15/14 | 20.2 | 42.7% | 59 | Brown camouflage beetle lump; not legendary. | Brass + verdigris in big plates, crown of 3 wires, lamp as the focal glow; fill 64x63. |
| 97 | lenet | **C+** | C+ | rear | 15/14 | 18.7 | 0.0% | 60 | Snow-lynx concept good; no outline (0%), face lost, stripes noisy. | Coloured outline, 2x3 ice eyes, 3 bold digit stripes only. |
| 98 | alexnet | **C** | C+ | rear | 15/12 | 57.9 | 56.8% | 56 | Two mashed lions; mane noise (speck 58). | One lion, mane as 5 plate shapes, the two halves split by colour only. |
| 99 | transformer | **C** | C+ | rear | 15/15 | 36.6 | 6.0% | 62 | Thin white heads, no focal face, low contrast. | One big main head with gold eye; 4 heads not 7; wings 3 tones. |
| 100 | alphago | **B+** | B | 3/4 | 15/14 | 24.9 | 45.1% | 60 | Elegant, distinct, Go board reads. | Keep; enlarge to 64x63. |
| 101 | agi | **C** | C | rear | 15/15 | 47.2 | 26.4% | 64 | A small soft pink ghost with no outline: looks like a route-1 common. | Make presence: larger, a halo of runes in one continuous ring, a clear eye, a calm unreadable face. |
| 102 | hallucihound | **C-** | B- | rear | 15/15 | 104.2 | 85.9% | 41 | 41 px tall, near-black (86% rim), interior speck 104 (worst in game). | Scale to ~52 px, slate-violet body with lit top plane, glitch tail as 3 bold shapes. |
| 103 | proxy_mascot | **C+** | B- | rear | 15/13 | 25.5 | 7.7% | 51 | Cute and readable but gold flecks read as stains; zigzag tail + tipped ears echo a famous electric mouse. | Clean 3-tone fur; tail as a stepped bar-chart arrow (right angles, no zigzag). |
| 104 | proxy_student | **C** | C+ | rear | 15/13 | 39.2 | 14.5% | 62 | Bipedal jump from the round mascot; speckle; tiny face. | Keep the round body standing up; medal big; 2x3 eyes with a fixed stare. |
| 105 | proxy_needle | **D** | C | rear | 15/13 | 52.7 | 3.9% | 62 | Speckle mess (53/1000): reads as dirty, not uncanny. | Clean shapes; 3 teal gauge needles; one mint eye; symmetrical pose. |
| 106 | proxy_ascendant | **D** | C | rear | 15/15 | 66.2 | 0.0% | 61 | Pale pile with a pale face (66/1000 speckle); no outline; the final boss does not read. | Seated idol, perfect symmetry, crown of tier bars, face 2x3 eyes and fixed smile, coloured outline. |

## Instructions for SPR-C1 (species 0-53)

Global rules for your half: one eye convention (2 px wide x 3 px tall dark iris, 1-px glint top-left, lighter
socket on dark faces; 2x2 allowed for stage-1 smalls); rim near-black <= 35% (lift BERT, Mistral Small, SGD,
Momentum, DeepSeek Pro to a coloured outline); interior speckle < 10 per 1000; every species gets one colour pair
that no other line uses; keep your stage boxes. Compare every redraw side by side with `classifier_front`.

Top 15, in order:
1. **claude_fable**: redraw the head: ~40% of body height, cream muzzle mask, 2x3 orange eyes with glint, mane as
   3 locks. Raise the back 6 px so the gold-spiral haunch and ear tips show above the battle text box.
2. **gpt_5_5**: cream body, three big teal shapes, 2x3 eyes, two floating shards from the mini, fin ears instead
   of leaf ears.
3. **gpt_5_5_thinking**: make the concept pose (seated, paw at chin, eyes half closed) and a gold glyph halo;
   remove the brown antenna balls.
4. **claude_opus**: the head clearly in front of the shell with the black coat and face; shell one value darker;
   mane 3 locks.
5. **claude_sonnet**: bring in Haiku's amber legs and ear tufts so it reads as Haiku + Fable.
6. **qwen / qwen_max**: originality redesign (amber/jade serpentine lantern dragon, no backswept gold horns, no
   gold belly plates, not a sitting pup).
7. **t5**: originality redesign (no tail fan behind the head; five task-tag banners in five colours).
8. **gpt_1 / gpt_2**: drop the leaf-ear read and the teal/cream palette (sepia-brass vintage with teal fins).
9. **transformer_base**: redraw: solid body, 2 orbs, face; it is a stage-3 final and must look like one.
10. **lstm / gru / rnn**: one animal each, gates as 2-3 big amber arches that do not outweigh the animal; true rear
    for GRU; RNN's blue marks as 3 shapes.
11. **momentum**: different silhouette from SGD (half-unrolled, leaning, face visible) and a coloured outline.
12. **deepseek_pro**: lighter head and belly, coils separated by value, coloured outline.
13. **glm_max**: heads lighter than the body with 2x3 eyes; back shows three necks. **glm_plus**: mane as
    constellation locks, shorter.
14. **gemini_flash / gemini_pro**: 2x3 eyes, stronger value against pale backgrounds, the twin-star motif as the
    silhouette (move away from the manta read).
15. **mlp** (3 big beetles), **mistral_medium/large** (one swirl, cyclone in pale blue), **command_a** (3 card
    tines), **phi** (2 books), **sigmoid** back (true rear), **command_r** (fill its box).

Do not touch: claude_haiku, gpt_5_4_mini, glm (outline colour only), gemma_4 (eyes only), grok, phi_mini, eliza,
tanh, perceptron, wavenet, batchnorm, llama_scout (eye only), sgd (eye only).

## Instructions for SPR-C2 (species 54-106, all menu minis, item/fx icons, UI frames)

Global rules: everything in the C1 list above, plus: adopt C1's stage boxes (52x50 / 58x56 / 60x58 / 62x60;
legendaries and proxy_ascendant 64x63); interior speckle < 10 per 1000 (currently median 25); every back a true
rear view at back scale; every front gets a coloured outline (no 0% rims). Redraw at native size from big shapes:
`simplify` on a reduced painting is not enough.

Top 15, in order:
1. **Proxy line, redraw all four fronts and backs**: same round cream body throughout (the student is the mascot
   standing up, not a new biped); tail is a right-angled bar-chart arrow (originality); no gold ear tips; 3-tone
   flat fur, zero flecks; anime eyes kept (they are the line's tell) but identical and a little too big; the
   uncanny comes from symmetry, a fixed smile, multiplying medals (student 1, needle 3, ascendant a column) and
   tidy UI gauge needles (needle). Ascendant: seated idol, perfect bilateral symmetry, crown of tier bars, a face
   that reads at 1x with a coloured outline. Never evil.
2. **Menu icons and party minis**: hand-author the 16 px icon and 20 px mini for all 107 (start with the 30 the
   storage test shows as blobs: rnn/lstm/transformer_base, word2vec/embedding, byte/bpe, sgd/momentum,
   the Claude, GPT and Proxy lines). One feature, two key colours, a 2x2 or 1x2 eye, coloured outline. Siblings
   must differ in silhouette. Keep the 2-frame bob.
3. **Legendaries**: AGI (presence: larger, outlined, a continuous rune ring, a calm face that reads), Perceptron
   Mk I (big brass/verdigris plates, glowing lamp as focus, fill 64x63), Transformer (one main head with a gold
   eye, 4 heads not 7, 3-tone wings), AlexNet (one lion, mane as 5 plates), LeNet (outline, 2x3 ice eyes, 3 bold
   digit stripes). AlphaGo: keep, enlarge to 64x63.
4. **hallucihound_front**: scale to ~52 px tall, slate-violet body with a lit top plane, crimson eye, glitch tail
   as 3 bold shapes; rim near-black under 35%.
5. **distiller_back** at back scale and the same pose; **cnn_back** at back scale.
6. **True rear backs** for n_gram, embedding, markov_chain, positional_encoding, residual, inception, lora,
   guardrail; **dropout** and **entropy** backs more clearly from behind.
7. **Originality**: whisper (ears and colour), vgg (cube tower), inception (no spiral tail, four eyes, colour),
   glove (non-green paired quills), n_gram (colour and silhouette), pixelcnn (no beret), mingpt/nanogpt/nanochat
   (clear glass + code panels, not teal/cream fox).
8. **word2vec / embedding**: different silhouettes (Embedding's body is the point-cloud cube).
9. **nanogpt / nanochat / mingpt**: clean redraws (nanogpt is a D).
10. **residual** (2-3 px arc, body fills its box), **softmax** (7 big feathers, visible face), **clip** (two flat
    picture wings), **constitution_ai** (value contrast), **markov_chain** (6 px stones, bigger lemur).
11. **Outlines**: lenet, dropout, proxy_ascendant, positional_encoding, lora get one; hallucihound, vq_vae, byte,
    pixelcnn, layernorm, sentencepiece lift near-black to coloured.
12. **Item icons**: replace the orb template with the game's gold/teal gem orb (no white lower half, no centre
    button) and use it in the bag, the item-get popup, the ground ball and the throw; give patch, big patch, max
    patch, the berries and the held items their own shapes (at least 10 unique icons).
13. **UI frame**: make `ui/frame_battle` the same 2-px navy/mid-blue/cream frame as `ui/frame_dialog`; keep
    orange only for selection and headers. Check the storage party column: "Mistral Medium" overruns the panel.
14. **lora** (remora 14 px, whale darker), **capsule** (4 bold arrows, face), **temperature** (3 flame tongues),
    **awd_lstm/ulmfit** (simplify; make ULMFiT more than "AWD standing").
15. **Party menu**: Claude Opus's mini touches the top of the row; keep 1 px clear.

Do not touch: classifier, alphago (scale only), byte (outline only), pixelcnn (beret only), whisper (except the
originality fix), char_rnn, rlhf, boltzmann_machine, attention_head (flecks only), the fx emotes, the slim dialogue frame and tab.

## Crops

`docs/reviews/sprites2/critic2/`: 01-04 lines; 05 legendaries vs commons; 06 originality; 07 teal foxes;
08 white glut; 09 near-duplicates; 10 side-view backs; 11 back scale; 12 worst speckle (4x); 13 keep;
14 outline inconsistency; 15 eye conventions; 16-19 in-game battles (1x at 3x); 20-21 party menus; 22 storage;
23 dex list; 24 all 107 icons at 3x; 25 item icon templates.
