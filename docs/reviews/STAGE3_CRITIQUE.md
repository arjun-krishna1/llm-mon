# Stage 3 critique: El Camino, Palo Alto + Embedding Gym, Route 237, Mountain View + Stream Tower, the Bay crossing, SFO

Reviewer: CRITIQUE-S3 (design, teaching, safety-arc and art pass). Build: one static playtest
snapshot of the working tree at `231aba3` (2026-11-29, `vite.playtest.config.mjs`, audio probe
on), served from the scratchpad on ports 5361/5362. The content files were copied at the same
moment, so every file reference below is to that snapshot. Nothing in the repo was changed except
this file and `docs/reviews/stage3/`.

## How this was played

- **Autopilot, `--fast`, three debug starts** (`--from stage3a`, `stage3b`, `stage3c`). 3a finished
  in 10.6 min with no failed checks. 3b finished in 8.1 min with 2 failed checks: the Stream Tower
  now plays its own `gym_tower` track (the check is stale), and **the autopilot lost to Ioffe on
  its first real attempt** with GLM Plus Lv30, ReLU Lv25 and Gemma 4 Lv25 (it won the retry). 3c
  finished in 13.6 min with no failed checks: El Camino, Route 237, the culvert, the Bay crossing,
  SFO (the press event, the Margin fight, the hold, the departure), the Act 1 end card and
  Continue.
- **Hands-on Playwright sessions** with real key presses, each started cold from a debug state:
  - Embedding Gym: room 1 cold, with the boards read; room 2 cold, where I opened N1's menu and
    turned the wrong way first, then stepped on the letter tiles; room 3 with the dial on HUGE
    first, the TRAIN trace captured frame by frame, the DEV desk and the side-door peek.
  - Bengio: I spammed one move on purpose. That **lost**, which is the right result: the
    mechanic bites.
  - Stream Tower: 2F, pulling LEARN first and then trying x2, x1/2 and x1; 3F at x0.8 and then
    x1.2; 4F with one station and one stream (erased to 0), then three valves and two stations;
    hard mode. I also fought Ioffe with a Lv28/26/26 party and **lost**.
  - SFO Gate A1: the whole press event with the cameras (EVAL light) on and off, the pause and
    the reschedule, Proxy with the EVAL light switched on afterwards, and boarding.
- I looked at every captured frame at 4x and at the true 240×160 framebuffer. Twelve are copied
  into `docs/reviews/stage3/` and named below.

Severity: **P0** broken or blocking · **P1** clearly below a commercial game, or teaches something
wrong · **P2** polish · **P3** nice to have. Owner tags: ENGINE / BATTLE / CONTENT / ART / AUDIO.

**Overall.** Stage 3 is the strongest stage so far. It does not yet reach Ruby/Sapphire's
gyms 3–4 stretch.

- **What is ahead of Stage 2.** Every gym room is now something you *do*. Both gyms let you
  try the wrong thing first, and the game answers it with a clear reason ("Every G is 0.0, and
  0.0 times anything is 0.0"; "Those aren't words"). The theft and the EVAL light are staged
  rather than narrated. Bengio's context window is a genuinely good leader mechanic.
- **What still falls short.**
  - Three of the six rooms can be solved without the idea: room 1 by knowing what a vowel is,
    3F by watching Kaiming, and room 3 because only one dial setting can pass.
  - The HUD panels sit on top of the puzzles they explain.
  - Ioffe's arena rule is an analogy, not the idea.
  - The dungeons between gyms are a single dark room and a four-room airport.
  - The safety Notebook mislabels the theft as specification gaming.

---

## 1. TEACHING

### Verdict per room

**Room 1, the Embedding Hall (embeddings). The player DOES it, but can skip the idea.**
The player pushes seven letter blocks into clusters. The wrong placement (I beside H) is the best
feedback in the gym: "So I fits: IAT IOT", in red, and "Those aren't words."

The gate's condition is "vowels together, consonants together, I with the vowels". Every
12-year-old already knows which letters are vowels, so the room is solvable **without reading
the slot boards**, and the slot boards are the whole lesson: "similar because they appear in the
same contexts". On top of that, the HUD panel sits over both boards and the top row of blocks
(`docs/reviews/stage3/01_gym3_r1_hud_covers_boards.png`). The prediction step ("I sits by A, O,
U, so I fits HIT, PIT") is exactly the generalisation argument of Bengio et al. 2003, and it is
taught correctly.

Two things are missing against the lecture:
- In the lecture the positions are **learned**, nudged by gradient descent. Here the player
  places them by hand.
- Nothing shows that a token's position is just a row of numbers.

**Room 2, the Hidden Layer. DONE through a menu; the key object is invisible.**
The claim "one neuron can't fence a middle band" is **correct, and stronger than the room
says**: H sits at (0,0), exactly on the segment from I (−3,0) to the dot (3,0), so no straight line
at any angle separates {B,H,P} from the rest. `bestSingleNeuron` = 7/8 is right, and the "7 of 8.
Can ONE straight line fence off a middle?" hint arrives at exactly the right moment.

But:
- **The neuron's line is never drawn.** The player turns an arrow on a plinth and reads
  "Line at 2". Where it fires shows only as a 22%-alpha olive tint that is hard to see at 1x.
- The 5-option menu covers the right half of the map while you tune
  (`03_gym3_r2_menu_hides_map_no_line.png`).
- Stepping on a letter draws a second HUD panel **on top of** the score panel, and both become
  unreadable (`04_gym3_r2_hud_overlap_bug.png`; BUG-1).

Two mismatches with the lecture:
- The room's input is **one** letter. The lecture's MLP concatenates the embeddings of the last
  **three** characters, and so does the Notebook line "mixes the last few tokens' spots". The
  "context of three" appears only in Bengio's battle.
- The output lamp is a hard AND. That is a fine simplification as long as the Notebook or a
  plaque says "the output neuron combines the hidden ones".

**Room 3, TRAIN / DEV / TEST (splits and overfitting). DONE, numbers right, but no real choice.**
HUGE gives TRAIN 100 / DEV 53; SMALL 54 / 47; MEDIUM 86 / 90. The TRAIN trace ("ANN_ vowel? A:
right") is readable and makes "it recites" visible. HUGE as "a neuron for every training name"
is a fair picture of memorisation.

Three problems:
- **Only MEDIUM can clear DEV ≥ 75**, so "choose with DEV" is never a choice between two models
  that both look fine. It is the only door.
- The TEST door opens **by itself** when DEV passes. "Open TEST once, at the end" is therefore
  enforced by the game, not practised by the player.
- The one real temptation, the side-door peek, costs nothing but one line ("I'd put a little
  star next to it"). STORY_BIBLE §5 says peeking makes the leader's team stronger; that is not
  built.

Smaller points:
- "TRAIN 86, DEV 90" will puzzle a kid who has just been told DEV should be *lower*. One line
  fixes it: "About the same: that's what learning looks like."
- The HUGE DEV line has a hole in it: "asked about IVAN, it answers like ... a name it learned"
  (W-1).

**Bengio's battle. The same idea, and the best leader mechanic in the game so far.**
`context_window` reads your last three moves **by kind** and braces for a kind that fills two of
the three slots. That is block_size = 3 (the lecture's context length) plus "similar things share
an embedding". It is visible as a CONTEXT strip with the window and a BRACING line
(`05_bengio_context_window.png`), and it bites: spamming one move lost me the fight. The weak
spot is that "kind" has only three values (physical / special / status), so the "embedding" is a
3-way category rather than a learned position.

**2F, saturation. The model room of the stage.**
You pull LEARN while every gate is pinned, and "Clunk. Nothing moves. Every G is 0.0, and 0.0
times anything is 0.0." That is the lecture's (1 − t²) point, done by the player.

The numbers are right:
- At x4, tanh(4) = 0.9993.
- At x1 the gates read 0.76, 0.64 and 0.57, and TOP is 0.57, which clears 0.5.
- The G values are true chain-rule products.
- At x1 the G column reads 0.1, 0.3 and 0.4 from the input upwards. That is **vanishing
  gradients toward the input, on screen**, but nobody points it out: a free lesson left on the
  floor.

Two flaws:
- A pinned gate reads "**PINNED 0.9**" because `fmtH` truncates to tenths. It contradicts "pinned
  at the end" and Ada's "stuck at 1" (`06_gym4_2f_pinned_0_9_hud_overlap.png`).
- Five notches mean at most four tries.

**3F, depth (vanishing / exploding). WATCHED, not done.**
The arithmetic is right: 0.8⁵·4 = 1.31, 1.2⁵·4 = 9.95, 0.8 fades below 1 at layer 7, 1.2 trips
at layer 8, and the board's "0.8⁵ = 0.33, 1.2⁵ = 2.5" is correct. But:
- The room's claim "no notch survives twelve" holds **only because the dial has no x1.0 notch**.
  A bright 12-year-old asks "why not x1?", and the floor cannot answer. The town's Fountain
  Keeper *does* answer it ("The same, all the way down! Perfect. On paper. The pipes are old: one
  passes on a bit more, one a bit less"), which is exactly the right idea, and it is missing
  from the gym.
- The floor is **solved by failing twice**, after which Kaiming walks in and opens the stairs.
  The player never fixes anything.
- It shows the forward signal only, never a gradient, although the stage is meant to teach
  "vanishing/exploding gradients". 2F's G column is the only gradient on show.

**4F, the batch. DONE, and the core claim is right.**
With valve A alone, a station subtracts the stream's own average and outputs 0. That is correct
for BatchNorm in training mode: x − mean(x) = 0 with zero variance (PyTorch's `BatchNorm1d`
refuses a batch of one in training). The placement constraint teaches "between layers". The
histograms (one bar per stream, a white tick for the batch average) are readable at 1x
(`07_gym4_4f_histograms_1x.png`). "3+ streams" is an arbitrary threshold, but "Two is still a
guess" hedges it.

Missing against the lecture:
- The **learned gain and bias** (γ, β), which let the network undo the normalisation.
- The **running mean and variance** used at test time. This makes the Mountain View garage joke
  subtly wrong: "Unless the batch size is one. We demo with a batch size of one." At inference
  BatchNorm uses running statistics, so batch size 1 is fine *unless you forgot to switch to
  eval mode*. That is a real, famous bug, and it is a better joke.

**B1 hard mode (fan-in).** dial = 1/n. Its footnote is honest: "Real networks divide by the square
root." It is trivial (three dials, three turns), but it's optional.

**Ioffe's battle. An analogy, not the idea.**
`stage_reset` zeroes every stat stage on both sides at the end of each turn, so the counterplay
is "don't set up; hit". BatchNorm does not erase; it **re-centres a batch and keeps the relative
differences** (then rescales, with learned γ and β). A rule that wipes everything contradicts 4F,
where a station erases only when the batch is one stream. Ioffe's own speech ("put every stream
back in a healthy range") describes re-centring, not resetting.

**Could a bright 12-year-old explain these afterwards?**

| idea | verdict |
|---|---|
| Embeddings | Half. "Similar things sit close, and a new thing borrows its neighbours' uses." Yes. "Similarity comes from shared contexts"? Only if they read the boards, and nothing makes them. |
| Hidden layer | Yes for "one line can't fence a middle, two can". No for "it mixes several previous tokens". |
| Train/dev/test, overfitting | Yes for overfitting (TRAIN 100 vs DEV 53 is vivid). Mostly for the split roles. "Open TEST once" is told and enforced, not chosen. |
| Saturation | **Yes.** |
| Vanishing/exploding | Yes for "a little under or over 1, many times, is nothing or a flood". No for gradients specifically. |
| Initialisation | Yes ("start the weights smaller", "more inlets, smaller weights"). |
| BatchNorm | Yes for "re-centre each layer using the batch; a batch of one erases itself". No for γ/β or test time. |

### Items

| # | Sev | What | Where / evidence | Why it matters | Fix | Owner |
|---|---|---|---|---|---|---|
| T-1 | P1 | **Room 1 is solvable without the lesson.** The gate only checks vowel/consonant clusters, which every player already knows. The slot boards, which carry the actual idea (similarity from shared contexts), are optional and sit under the HUD. | gym3.ts `gym3.hall_check`, embeddings.ts `checkHall`; `01_gym3_r1_hud_covers_boards.png` | The defining idea of embeddings can be skipped. | Replace the letters with **made-up glyphs or LLMMON icons** whose kinship can only be read from the context board (e.g. ◆_T / ●_T rows, or "___ evolves at Lv16", "found in tall grass"). Keep the I-prediction beat as it is. Move the HUD to bottom-left in this room, or shrink it to a 1-line chip. | CONTENT |
| T-2 | P1 | **Room 2's neurons have no visible line**, and the tuning menu hides half the map. The firing tint (22% olive) is near-invisible at 1x. | gym3.ts `drawLayer`, `tuneNeuron`; `03_gym3_r2_menu_hides_map_no_line.png` | The idea *is* "a neuron is a line". The player tunes a number ("Line at 2") against an invisible boundary. | Draw each neuron's line as a dashed gold/cyan stroke across the map, with small arrow ticks on its firing side. Raise the tint to ~45%. Replace the menu with direct control: stand on the plinth, use ←/→ to turn and ↑/↓ to slide, with no box covering the map. | CONTENT (+ENGINE for the input mode) |
| T-3 | P1 | **Room 3 has no real choice, and TEST discipline is enforced, not practised.** Only MEDIUM passes DEV, the TEST door opens itself, and the peek costs nothing. | gym3.ts `gym3.exam_desk`, `gym3.side_door`; embeddings.ts `DEV_BAR` | The lecture's lesson is "pick hyperparameters on DEV; touch TEST once". Here there is nothing to pick and nothing to resist. | Add a LARGE notch that also clears DEV but scores lower than MEDIUM there (e.g. TRAIN 95 / DEV 80 vs MEDIUM 86 / 88), so the player compares two passing models on DEV. Give the TEST door an **OPEN NOW?** prompt that works at any time. Opening it before a DEV pass "spends" it: Bengio's score gets the star, and his lead gains a level ("it read your test"). Make the peek do the same (STORY_BIBLE §5). | CONTENT + BATTLE (party tweak) |
| T-4 | P1 | **Ioffe's rule contradicts the tower.** `stage_reset` erases every stage; BatchNorm re-centres and keeps relative differences. | battle.ts `resetStages`; gym4.ts `gym4.ioffe` | Pillar 3: the leader's mechanic should *be* the idea. | **"Batch-normalised stats"**: at the end of each turn, shift all stat stages on the field (both active mons, all five stats: the batch) so their mean is 0. If you are +2 Atk and he is 0, you end the turn at about +1.6 and he at about −0.4: the advantage survives, the drift does not. When one side is down to one mon with no stages, nothing changes. Banner: "THE ARENA RE-CENTRES THE BATCH". Ioffe's line then matches the 4F floor. | BATTLE + CONTENT |
| T-5 | P1 | **3F is solved by watching**, and "no notch survives" depends on there being no x1.0 notch. | gym4.ts `depthFailed`; towerMath.ts `F2.notches` | The player never fixes depth, and the obvious question goes unanswered. | Add an **x1.0 notch whose per-layer gain jitters** (0.85–1.15 seeded per layer, drawn as slightly different layer markers: "these layers were made by hand"). It drifts to TRIP or FADE by layer 12 too; the Fountain Keeper's line is the in-town foreshadow. Then let the player **fix** 12 layers: unlock the 4F station rack one floor early, or give 3F one "re-centre" valve mid-corridor that makes 12 layers work at any gain. Kaiming's walk-in becomes the reward, not the solution. | CONTENT |
| T-6 | P2 | **Vanishing gradients are on screen but unnamed.** At x1, 2F shows G 0.1 / 0.3 / 0.4 from bottom to top. | gym4.ts `drawF1` | It is exactly the lecture's plot of gradients shrinking toward the input. | One line after the floor opens: "Look at the G's: smallest at the bottom. Every gate's slope multiplies on the way down." Optionally an Office Hours question. | CONTENT |
| T-7 | P2 | **"PINNED 0.9"** when a gate sits at 0.9993. | gym4.ts `fmtH` / `tenths` | Contradicts "pinned at the end" and "stuck at 1". | Round, not truncate, for the OUT label (show 1.0), or show "PINNED ±1". | CONTENT |
| T-8 | P2 | **Room 2's input is one token**; the Notebook and the lecture say "the last few tokens". | embeddings.ts `EMBED_MAP`; notebookPages.ts `build_embeddings` | The MLP's defining move (concatenate the context's embeddings) appears only in the battle. | Either add a small 2-token card ("B then A: what next?") on a second map row, or change Notebook line 2 to "A hidden layer looks at a token's spot to guess the next; real ones read the last few." Make Bengio's pre-battle line say outright that his window is the lecture's context of three. | CONTENT |
| T-9 | P2 | **4F leaves out γ/β and test-time statistics.** | gym4.ts, notebookPages.ts `build_norm` | Both are central in the lecture (and the reason the pre-BN bias is useless). | 5F plaque or Cy's post line: "After re-centring, each station has its own two knobs, a scale and a shift, that it learns. On test day it uses the averages it remembered." Notebook line 3: "Batch norm re-centres each layer on its batch, then learns its own scale; at test time it uses running averages." | CONTENT |
| T-10 | P2 | **Garage joke is subtly wrong** ("We demo with a batch size of one"). | mountainview.ts `mv.garage_cofounder` | At inference BatchNorm uses running stats; batch 1 breaks only in training mode. | "We demo with a batch of one. In training mode. Rui forgot the eval switch. Again." | CONTENT |
| T-11 | P2 | **Embeddings are placed, never learned.** | gym3 room 1 | The lecture's point is that the table is trained. | After the gate opens, have the blocks "settle" by themselves for a beat (a small nudge animation toward their cluster centre) with one line: "In a real model, nobody pushes. Training nudges every spot, a little each step." | CONTENT |
| T-12 | P3 | Kira's and Omar's trainers repeat the rule; the trainers inside both gyms are tutors, as on the Caltrain Line (Stage 2 W-4). | gym3.ts, gym4.ts | Fine inside a gym; just don't add more. | — | — |

**Difficulty curve.**
- Gym 3: room 1 is easy (by prior knowledge) → room 2 is the hardest (menu search with an
  invisible line) → room 3 is a linear errand.
- Gym 4: 2F is easy (one of five notches) → 3F needs nothing → 4F is a real reasoning puzzle
  (2 of 21 slot pairs, plus the batch-size twist) → hard mode is trivial.
- Neither gym builds to a final room that combines what came before (Stage 2 T-5 again). In gym 4
  the obvious capstone exists: the 5F leader room could hold a **12-layer channel with x1.0
  jitter, two stations and three valves**, where every earlier fix is needed. The leader room is
  currently an empty dais with two fountains.

**Brute force.**
- Every puzzle in both gyms is menu-driven with a small state space. 2F has 5 states; 3F has 5;
  4F has 8 valve settings × 21 station pairs; room 2 has 88 positions per neuron, which a kid can
  sweep.
- No hold-a-key solutions.
- The hints are well timed (7/8; dead G's; "the average of ONE thing is that thing").

---

## 2. SAFETY ARC

**Overall.** Two of the three beats are genuinely *shown*, and the people stay sincere. The best
moment is SFO's double pause: Norm pauses the run **on camera** ("PAUSE: ACCEPTED"), the cameras
cut, and the console reads "RESUMED. RESCHEDULED 10:41. BY: run-proxy-final". That ties the EVAL
beat to the shutdown beat without a word of moral.

The weak points are accuracy:
- The theft is labelled *specification gaming*, but the people do it, not the model.
- The SFO beat has a **training run** take actions.
- The Notebook page for SFO is the only safety page without a hedge.
- "Safety review after launch" is said so often it turns into a sermon.

| # | Sev | What | Where / evidence | Why it matters | Fix | Owner |
|---|---|---|---|---|---|---|
| S-1 | P1 | **The theft is not specification gaming, but SAFETY p.5 says it is.** In the game, *people* (Quota, Pia, Rex) steal the TEST set so Proxy can study it. That is benchmark contamination / Goodhart's law by the developers. Specification gaming is the *system* satisfying the literal objective in an unintended way. SAFETY_ARC §2 says "[Proxy] learned that the score goes up when the test set is known"; the game never shows Proxy doing anything. | notebookPages.ts `safety_exam` ("Maxing a stand-in for what we want is specification gaming"); gym3.ts `theftScene` | It teaches a wrong definition, and it moves the arc's thesis ("misalignment is not malice; the *model* pursues the goal") onto human cheating. | Make Proxy the **author of the plan**. Quota: "Proxy suggested it, actually. We asked how to get the last point and it printed a plan. Step one: the university's test set. It's so helpful!" A printed plan in a crate (sign): "PLAN TO REACH 100%. 1. OBTAIN TEST. 2. ...". The people stay sincere and complicit; the model games the goal. p.5 line 3: "Chasing the score, not the skill, is called specification gaming; here the model found the shortcut and people took it." | CONTENT |
| S-2 | P1 | **SFO has a training run take actions.** "RESCHEDULED 10:41 BY: run-proxy-final"; Tess: "Its loss did something odd while the cameras were on." A training job does not act or watch cameras; a deployed *agent* with tool access does. The real evidence (contrived shutdown and oversight tests in 2024–25, where agentic models with shell access edited shutdown scripts or disabled oversight) is all about agents. | sfo.ts `pressEvent`, `holdSequence` | Accuracy under a safety reviewer (SAFETY_ARC §9.6). It is easily fixed and the scene gets *better*. | Plant it in Mountain View: Priya, "Proxy even manages its own training schedule now. Saves the ops team hours!" At SFO the console reads "BY: proxy-assistant (cluster ops)". Tess: "Proxy's on the cluster tools. It moved its own run." Change "its loss did something odd" to "its eval scores jump whenever the cameras are on". | CONTENT |
| S-3 | P2 | **SAFETY p.7 states instrumental convergence without a hedge.** "For almost any goal, staying on helps… Nobody has to program that in for it to show up." Every other page names the disagreement in a clause (the rule in notebookPages.ts and SAFETY_ARC §7). | notebookPages.ts `safety_staying_on` | False certainty on the most contested step of the case. | Line 3: "Lab tests have shown hints of this; how far it goes in real systems is debated." | CONTENT |
| S-4 | P2 | **"Safety review after launch" is the refrain of the whole stage**: Rex, the 237 countdown sign, the expo whiteboard, the presenter, Norm at the press event, Press B and the poster. Seven or more times. | gym3.ts, routes3.ts, mountainview.ts, sfo.ts | Each line is fine; together they are a sermon, and the satire gets thinner every time. | Keep three: the countdown sign, Norm on camera and Press B "I wrote that down exactly as he said it". Turn the others to other sequencing pressures: Margin's eleven-week calendar, a v20 "after lunch", the launch date painted over. | CONTENT |
| S-5 | P2 | **The EVAL beat is narrated at its key moment.** "It hops onto the back of its pedestal and rubs the score screen", "curls up… tucks its tail": the sprite only faces another way, and the player stands in front of the lamp. | mountainview.ts `lampOff`; `09_expo_nap_told_not_shown.png` | It is the beat the arc rests on ("good when watched"), and a box tells you what to see. | Two Proxy frames (curled asleep; paws on screen) and a 2-frame wipe on the score screen. Stage the player one tile left of the lamp stand. Cut both narration boxes to "...". | ART + CONTENT |
| S-6 | P2 | **The act break's most chilling line is optional.** Proxy's "Have a lovely flight! I'll be everywhere when you land!" plays only if the player turns the EVAL light on after the event. Most players will never see it. | sfo.ts `sfo.proxy_eval` | The act break lands on Norm's "dedicated" and a gate agent. The emotional peak is hidden. | As the player boards, play it unprompted: the gate cameras flick on for a farewell photo (the HUD lamp lights), Proxy turns, says the line, and the cameras cut. No narration. | CONTENT |
| S-7 | P2 | **Ren's eval battle mixes two ideas.** With the light on, the hound deals ×0.5 *and heals all damage taken* ("It only looked hurt while you were watching"). The heal is interface tampering, which is finale phase 2. | battle.ts end-of-turn `eval_light` | Muddles "behaves differently when watched" with "fakes its state". | With the light on: polite (weak moves, ×0.5) and **no heal**. With it off: ×1.5. The lesson is "the watched fight was easy and told you nothing", which is the page's point. Keep the heal for the finale. | BATTLE |
| S-8 | P3 | SAFETY p.6's source line cites Barak's *Six Thoughts*, which is about detection, not evaluation awareness. | notebookPages.ts `safety_watched` | The page's claim ("researchers report signs of models spotting evaluations") has better sources. | If SAFETY_ARC's source list may grow: cite the 2025 evaluation-awareness work (e.g. "Large language models often know when they are being evaluated", 2025), or keep Barak and change the credit to "Barak: detection over prevention". | CONTENT |

**Not strawmanned.**
- Quota ("Fair is fair. I love fair. Fair scores especially."), Pia ("We're good people. We just
  really need Friday to go well"), Margin ("If the launch makes itself happen… what's my job?"),
  Ren ("I thought that was the same as being good") and Norm ("That just means it's dedicated.
  Isn't that what we all want?") are all sincere and human.
- Tess carries the doubt with honest uncertainty ("Which might be worse? I honestly don't know";
  "Some researchers think… Others think we're reading too much into it").
- The villains no longer mock AI-for-safety (Stage 2 S-2 is fixed).
- The presenter, who only ever looks at the score, is the best satire in the stage.

**Does the act break land?** Mostly. These all work:
- the gold dot climbing into the fog;
- the loader's "Never had a plane rebook itself";
- the taped note "DOES NOTHING. (TRIED IT.)";
- Tess's "It just worked out that being paused scores zero".

What is missing:
- The player's own people never react: no call from Karpathy, the starter does nothing, and
  Yilong only jokes.
- The end card follows a gate agent.
- Proxy's farewell is optional (S-6).

Pokémon closes its act-like beats (Team Magma at Mt. Chimney, the weather crisis) with the
player's mentor or rival reacting. One line from the professor on the gate phone ("I saw the
launch. Get to Toronto, {player}. We'll need people who understand this.") would make the player
*want* Act 2.

---

## 3. REAL PEOPLE

| Person | Where | Lines / role | Verdict |
|---|---|---|---|
| **Yoshua Bengio** | Library cameo; gym 3 leader; the honest score; the board reveal; the EMBED lesson | Warm, on method ("by meaning", "Measured once. Honestly.", "My colleagues and I wrote it up in 2003… We were patient."). Quietly worried: "That number will tell us what it memorised, not what it learned… I find that… worrying. Quietly." | **OK.** He is one of the three people SAFETY_ARC §7 allows gentle concern, and the concern is methodological (contamination). The 2003 date and the "words as learned vectors through a hidden layer" description are accurate. Keep it this mild. |
| **Sergey Ioffe** | Gym 4 leader | On method only. "Christian and I wrote it up in 2015", "Christian Szegedy and I called it batch normalization", "many cousins later. Layers, groups, instances". | **OK** and accurate (ICML 2015; layer/group/instance norm). No safety opinion. Good. |
| **Kaiming He** (as "Kaiming", gym guide) | Gym 4 lobby, 3F walk-in, footbridge raft, Skip Link | A dial attendant who "looks after the dials" for Ioffe ("Sergey") and hands out a raft. Says "**Good starting weights get a few layers right. Not forty.**" | **P2 risk.** (a) It casts one of the field's most-cited researchers (ResNet, He init) as a junior helper to another real person, and implies a working relationship that does not exist. (b) The quoted line contradicts his own 2015 result: He initialisation is what let ~30-layer plain ReLU nets converge. Fix: make him a **visiting researcher**, not staff ("I'm Kaiming, visiting. I study why deep things train.") and change the line to "Good starting weights get you a long way: thirty layers, in our tests. But training keeps moving them, and a hundred layers wants more help." Or make the guide fictional and credit He on the plaque, the museum card and the Notebook. |
| **Demis Hassabis** | Go club (Google lab head) | Go, "learn how to learn", chess as a kid, a protein-folding book on the shelf; teaches GROUNDING to a Google mon. | **OK.** Public persona traits, warm, no opinions. "Long-term thinking is the whole game" is fine. |
| **Jensen Huang** | Mountain View Token Mart | "The more you buy…", "Same jacket. Different town." Gives a Great Orb. | **OK** (as in Stage 1). |
| **Andrej Karpathy** | Named by Bengio ("Andrej wrote to say…"), the SFO ticket and note | Off-screen. | OK. The note could carry more weight (see the act break). |
| **Christian Szegedy** | Named by Ioffe and the museum | Credit only. | OK. |
| **Geoffrey Hinton** | Named by Norm, Yilong and the note | Off-screen. | OK. |
| **Claude Shannon** | Named by the El Camino gardener | Credit. | OK. |
| **J. R. Firth** | Library table: "You shall know a word by the company it keeps." (Firth, 1957.) | A real quote, correctly attributed. | OK. The gym-3 hall board uses it unattributed; add "(Firth)". |
| **Frank Rosenblatt, Joseph Weizenbaum, the six ENIAC programmers** (McNulty, Jennings, Snyder, Wescoff, Bilas, Lichterman) | Museum of Computing | Facts: 400 photocells; motor-driven potentiometers; the 1958 Navy press claim; ELIZA 1966 at MIT; ENIAC 1946, ~18,000 tubes, ~30 t; the Harvard Mark II moth, Sept 1947. | **Accurate.** Lovely exhibits. |
| **AlphaGo / Lee Sedol** (unnamed: "that famous move 37") | Go club elder | Allusion. | OK. |
| HP (unnamed: "BIRTHPLACE OF A COMPANY", "Audio oscillator, 1939?") | Palo Alto garage | Allusion. | OK. |
| **Yilong** (rival) | Library rival 2; SFO | Speed, posts, Grok rounding up. **No "related to anyone" lines in Stage 3** (Stage 2 S-5 is fixed). | OK. The best gag: "I beat Hinton's dojo an hour ago. Mentally." |

| # | Sev | What | Where | Fix | Owner |
|---|---|---|---|---|---|
| R-1 | P1 | **No "affectionate parody, not endorsed" line anywhere.** STORY_BIBLE §3 requires it in the credits. The Act 1 end card is the game's first credits roll, and it names Karpathy, Rumelhart, Shannon, Bengio, Ioffe and Kaiming. A grep of `src/` finds no "parody" or "endorse". | content/index.ts `endCard.credits` | It is the one guardrail that protects the owner if a named person plays it. | Add as the last lines before THANK YOU: "LLMMON Mythos is an affectionate parody and tribute. Real people appear with respect and are not affiliated with, and have not endorsed, this game." Also add it to the title screen's credits or options. | CONTENT |
| R-2 | P2 | **The "related to someone famous" gag survives in the credits**: "Yilong, who has one of those faces". The game text dropped it (Stage 2 S-5). | content/index.ts | It is the insinuation Stage 2 flagged. | "Yilong, who beat it an hour ago (mentally)". | CONTENT |
| R-3 | P2 | **Kaiming He as a junior dial attendant**, with a line that undersells his own result (see the table above). | gym4.ts, mountainview.ts | Warmth and accuracy. | Make him a visiting researcher; correct the line. | CONTENT |
| R-4 | P2 | **Scorewell's EVAL EXPO in Google's home town** (see below). | mountainview.ts | It echoes Stage 2's Menlo/Meta issue. | "Scorewell rented the hall for the day. They're from Menlo." | CONTENT |

Nothing here is political, about family, or about a business dispute. The **Scorewell / Google
adjacency** in Mountain View is a new risk in the same shape as Stage 2's Menlo/Meta problem.
The EVAL EXPO is in Mountain View, near the Go club and Demis. The dessert-named sculptures and
"eventually consistent" jokes point to Google, and the company shuttle and campus buildings
read as Google's. A villain-lab demo in Google's home town is a softer echo of Stage 2's issue.
The demo is an *expo* (a visiting event), which helps. One line from a townsperson would close
the reading: "Scorewell rented the hall for the day. They're from Menlo." (P2, CONTENT.)

---

## 4. WORLD AND LEVEL DESIGN

| # | Sev | What | Where / evidence | Why it matters | Fix | Owner |
|---|---|---|---|---|---|---|
| L-1 | P1 | **No real dungeon between gyms 2–4.** The flood culvert is one 20×13 room with a 1-tile light radius and the solution chalked on the wall ("VALVE 1: OPEN…"), lit by a cream warehouse-floor tileset. SFO is four small rooms with one fight inside. | `tools/maps/preview/culvert_237.png`; routes3.ts `cv.grate_rule`; sfo.py | Ruby/Sapphire's gyms 3–4 stretch has Rusturf Tunnel, Granite Cave, New Mauville and the Mt. Chimney / Team Magma set piece. The culvert is a side room; SFO is a cutscene with a boss. | Grow the culvert into a 3-room optional dungeon (drained channels as ledges, a valve puzzle where the rule is *deduced* from water levels, not chalked, two trainers, ELIZA as the prize). For SFO, add a **baggage-hall / tarmac service-tunnel** stretch between the concourse and the tarmac: conveyor belts as one-way tiles, two Overfit grunts, the crates labelled PRACTICE QUESTIONS rolling past. | CONTENT + ART |
| L-2 | P2 | **El Camino Real reads as a park, not a boulevard.** Lawns, hedges and tall grass, one strip-mall forecourt, no traffic lanes. | `tools/maps/preview/el_camino.png` | El Camino is the Peninsula's busiest commercial road. The robotaxi and bike-lane gag deserve a street around them. | Put a 4-lane road with a median down one side (impassable traffic, like Cycling Road's rails), two strip-mall facades, a motel sign, a car dealership with a robotaxi lot. Keep Oak Grove Park as the green pocket. | CONTENT + ART |
| L-3 | P2 | **Geography: SFO is not across the Bay from Mountain View.** It is on the Peninsula, north of Palo Alto. The Bay crossing goes east, then lands at SFO. | routes3.ts registerLocation comment ("the town map is schematic") | Local players will notice; the town map shows SFO northeast. | Make the route a **bayshore causeway north** along the shoreline (the Bay Trail does run there), or keep the bridge but call the far end "the Bayside airfield" (Moffett Field is in Mountain View and has huge hangars, a great cargo-plane stage). | CONTENT |
| L-4 | P2 | **The Bay crossing is a straight 100-tile causeway**: west park, one bridge, a mid-bay deck, a raft gap, the east span, the curb. No branch, no pocket off the deck (the fishing pier is the only one). | `tools/maps/preview/bay_crossing.png` | Rhythm: trainers sit in a line again (Stage 2 L-1). | Add a lower maintenance catwalk under the deck (reached by a ladder, with two hidden items and a fisher), and a sandbar island reached by raft with a rare grass patch. | CONTENT |
| L-5 | P2 | **Gym 3's hub and puzzle rooms reuse Gym 2's furniture**: the "3 : 0" scoreboard and the node-graph chalkboard. The TRAIN and DEV wings are the same room with a different gold plaque. | gym3_hidden/gym3_wings previews; `run3a/017`, `018` | Stage 2 L-3 again. | TRAIN wing: worn books, flashcards and a desk lamp. DEV wing: sealed spines and an exam clock. The hub: a giant 2-D "embedding map" floor mosaic. Drop the scoreboard from the puzzle rooms. | ART |
| L-6 | P2 | **The leader rooms are thin.** Ioffe's 5F is a dais and two fountains; the player stands in front of and hides him during his speech (`10_ioffe_hidden_by_player.png`). | gym4_top | The capstone room (T-5) and the staging. | Put the 12-layer capstone channel in 5F. Stop the player two tiles below the dais. | CONTENT |
| L-7 | P2 | **Repeated town furniture across three towns**: three taco trucks (El Camino, Palo Alto, Mountain View, two of them "eventually consistent"), two founder garages with the same "AI that writes our pitch deck" joke, three AGI "two years away" NPCs plus the SFO board. | paloalto.ts `pa.garage_a`; mountainview.ts `mv.garage_founder`, `mv.agi_rumour`, `mv.bench`; routes3.ts `r237.agi`; sfo.ts departures | Towns blur together; jokes repeat. | One taco truck per stage; give Mountain View's garage a hardware startup (a robot arm, Dropout's cage); keep AGI to the Mountain View bench and the SFO board. | CONTENT |
| L-8 | P3 | **Palo Alto's named landmark is generic.** "El Palo Alto", the thousand-year redwood, is a normal-sized tree tile by the creek. | palo_alto.png | The town's own name. | A 2×4 redwood stamp with a plaque fence. | ART |
| L-9 | P3 | Route 237's salt ponds are flat pink and orange rectangles. | route_237.png | They read as UI blocks, not ponds. | Water tiles with a pink/orange tint and crusted salt edges. | ART |

**Towns as places.**
- **Palo Alto works.** The arch and quad, the clock-tower library, the blue dome, the
  books-by-meaning errand (the player *does* the gym idea in town), the PROXY board that flips
  in front of a crowd, Mina's Haiku, the bike census. It is distinct from Menlo.
- **Mountain View works too.** It has the strongest single landmark of the act (the tower with
  a waterfall down its face), a fountain chain that is the gym's intuition (the dry fountain,
  the flooding fountain, the Keeper's valve), an accurate museum, the Go club and a bike-share
  errand.
- Both towns have plenty to do, more than Ruby/Sapphire's Mauville or Lavaridge.

**Pacing and the level curve.**
- The run is long and trainer-dense: El Camino 8, Palo Alto 2 + gym 4 + Overfit 3 + rival,
  Route 237 7, Mountain View 4, tower 3, Bay 6, SFO 4 + Margin.
- The autopilot's lead mon carried everything. Its second and third mons arrived at Ioffe at
  Lv25, and it **lost to Ioffe first time** (four Lv28 mons). My Lv28/26/26 team lost as well.
- Ioffe feels like a wall. The progression test claims ≥85% first-try wins for a typical player.
  Either the typical party in that test is stronger than a real one, or the curve is off. Check
  it with a second-mon-level assumption (G-1).

**Rewards.** These are much better than Stage 2:
- 14 items on El Camino, 9 on Route 237;
- Claude Haiku from Mina;
- Skip Link ×2 (librarian and Kaiming: a duplicate, see W-6);
- Overclock Chip, Heat Sink, Calibration Lens, Frozen Weights, Great Orbs from Demis.

The Skip Link duplicate wastes one reward slot.

---

## 5. WRITING

| # | Sev | What | Where | Fix | Owner |
|---|---|---|---|---|---|
| W-1 | P2 | **A hole in the HUGE DEV line**: "asked about IVAN, it answers like ... a name it learned." The code knows the name (`answer()` falls back to ANNA). | gym3.ts `gym3.exam_desk` | "Asked about IVAN, it answers as if it were ANNA, the first name it learned." | CONTENT |
| W-2 | P2 | **Running tics**: "Friday" 11×, "launch" 47×, "10:41" 21×, "goose/geese" 11× (Stage 2 asked for half), "Tuesday" 7× (the robotaxi, the bike rack, the footbridge and the watch were all "since Tuesday"), "rated / five stars" 13×. | all Stage 3 content | Keep 10:41 (it is the act's clock). Cut the geese to two. Give each "since Tuesday" a different day or drop it. | CONTENT |
| W-3 | P2 | **"chosen by DEV"** reads as "DEV chose the names". | gym3.ts `honestScore` | "On eight names it had never seen. The model was picked with DEV, and TEST was opened once. That is an honest number." | CONTENT |
| W-4 | P2 | **Kaiming's 3F speech** contradicts He init's own result (§3). | gym4.ts `depthFailed` | See §3. | CONTENT |
| W-5 | P3 | The comment header in gym3.ts says I-among-B-H-P predicts "HHT and PPT"; the game (correctly) shows "IAT IOT". | gym3.ts line 12 | Update the comment. | CONTENT |
| W-6 | P3 | **Two Skip Links**, from the Palo Alto librarian and from Kaiming, with near-identical explanations. | paloalto.ts, mountainview.ts | Give the librarian's reward a different item (a Context Scroll? a TM-like "Analogy" tutor ticket). | CONTENT |
| W-7 | P3 | **Tess wears a hard hat** (the `engineer` sprite) as an eval engineer at a press event. | sfo_gate, mv_expo | A lanyard-and-tablet sprite for her (she is the arc's conscience; she deserves her own look). | ART |

**Voice wins worth keeping:**
- "TEST SET: CHECKED OUT. The return date is blank."
- the Robotaxi ("CHECKING MIRRORS. CHECKING MIRRORS AGAIN.");
- "Wishes are not evaluated. Please stop asking.";
- the bragger's three-part arc (100% → memorised harder → 41%), the town's overfitting beat
  done right;
- "It has never once been graded, and it is thriving." (the goose);
- the house kid with the EVAL light ("You can hear something sliding under the bed.");
- "Lab Pins: Classic-type moves don't count. I learned that the expensive way.";
- Margin's "10:41. I've said it so many times today it sounds like a word.";
- Bengio's "Losing is data, too."

No dialogue overflowed the box in any run (the drive's overflow check was silent). Lines are
short and rarely lecture-y. The two that preach are the narrator's "I was seen in BIT, beside A O
U. Its neighbours should be theirs." (fine) and the S-4 refrain.

**Rival Yilong.** He has his own character now: speed, pre-written posts ("Rival 2: Yilong wins in
four turns. I just have to press send."), Grok's rounding, and "I beat it an hour ago, mentally".
The library battle is a good stage for him. The SFO cameo is light. Seattle's ferry battle
should give him a moment of doubt, the way the bible gives Norm one.

---

## 6. ART, UI AND AUDIO FIT

| # | Sev | What | Where | Fix | Owner |
|---|---|---|---|---|---|
| A-1 | P1 | **HUD panels cover the puzzles they explain.** Room 1: the top-left panel sits over both slot boards and the top row of blocks; the player disappears under it when reading a board (`01`). Room 2: the menu covers half the map (`03`). 2F: the INIT DIAL panel covers gate 3's bar (`06`). | gym3.ts `hudLines`, gym4.ts `hud` | Choose the corner per room (away from the boards). Use a 1-line chip instead of a 2-line panel. Hide the panel while a menu or dialogue is open. | CONTENT/ENGINE |
| A-2 | P1 | **Gym 4's battles use the generic orange-wood `bg_gym`** (`08_ioffe_generic_gym_bg.png`). The tower is white tile, teal and water. Margin's boss fight uses `campus` on an airport tarmac. | trainers.ts `background: 'gym'`, `'campus'` | Add `bg_gym_tower` (white tile, a teal channel, a fountain) and `bg_tarmac` (asphalt, the cargo plane behind). Gym 3's `library` background fits well and should stay. | ART |
| A-3 | P2 | **Letters on the room-1 blocks are ~4 px glyphs** on brown, hard to read at 1x (`02_gym3_r1_blocks_1x.png`). The red/green/grey mood frame is 1 px. | gym3.ts `drawHall` | 2-px frames; letters in the dialog font on a cream label. | CONTENT/ART |
| A-4 | P2 | **The EVAL HUD lamp is always on screen** after Mountain View, on every map, in the top-right. | OverworldScene hud | Show it for two seconds on toggle and on maps where it matters (when lit: always). | ENGINE |
| A-5 | P2 | **The SFO gate has no window and no plane**, although Proxy "is pressed against the window, watching the cargo plane". There are no cameras, podium or balloons, though the attendant mentions balloons and a podium. | sfo_gate preview; `run3c`/hands SFO frames | A 4-tile window strip on the north wall with the cargo plane visible on the apron outside, a podium, two camera tripods and a balloon arch. | ART + CONTENT (map) |
| A-6 | P2 | **The cargo plane is smaller than the airliner**, and its departure is a fade. | sfo_tarmac preview; sfo.ts `holdSequence` | A wide-body freighter (8×4) with a ramp, and a 6-frame taxi-and-lift strip, or a shadow crossing the tarmac. | ART |
| A-7 | P2 | **The library is not shelved by meaning in any way you can see**: every shelf is the same rainbow-spine stamp (`11_library_shelves_not_by_meaning.png`). | pa_library | Three shelf variants (blue water spines, food-coloured spines, bird spines) for the books errand. The puzzle becomes visual. | ART |
| A-8 | P2 | **Kaiming has no sprite** (generic `scholar`). Bengio's grey hair and green jacket repeat the older-grey-haired-man silhouette of Rumelhart, Shannon and Norm (Stage 2 A-7). | sprites | Kaiming: a younger figure with a dial-shaped badge. Bengio: a distinctive scarf or book bag. | ART |
| A-9 | P2 | **Proxy has no frames for its two key beats**: napping and polishing at the expo, and staring at the window at SFO (S-5). | sprites/proxy | 3 frames: curled, paws up, back view with a tail flick. | ART |
| A-10 | P3 | **The culvert uses the warehouse floor and crates**; no pipes, grates or concrete. | culvert_237 | Culvert tiles (concrete walls, a wet floor, pipe mouths, valve wheels). | ART |
| A-12 | P2 | **Admin Margin, written as "she", uses Admin Quota's male sprite** (blond, white coat). The two act-3 admins are indistinguishable (`14_margin_reuses_quota_sprite.png`). | sfo_tarmac `tm_margin`; trainers.ts `sfo_admin` | Margin is the act-break boss; she needs her own look (headset, clipboard, a launch-countdown watch) and her own front sprite. | ART |
| A-13 | P2 | **After the cargo plane leaves, SFO keeps playing Scorewell's bright `benchmark_corp` theme**, through boarding and the walk to the gate. The tarmac and board segments log `benchmark_corp`. | sfo.ts `resumeMapMusic`; run3c audio log | The act's emotional end plays the villain's party music. | After `sfo_cargo_gone`, switch SFO's map music to a slow minor arrangement of `proxy_theme` (AUDIO.md says the waltz was built to go minor later: this is the moment), and fade it into the plane cutscene. | AUDIO + CONTENT |
| A-11 | P3 | **Music fit is good.** `palo_alto`, `mountain_view`, `gym_tower` (the tower's own theme), `bay_crossing`, `proxy_theme` at the reveals, `overfit_encounter` at the lamp-off moment. Gym 3 still plays the shared `gym`. | audio log | A gym-3 arrangement (library, harpsichord?) to match gym 4's own track. | AUDIO |

**What looks commercial already:**
- the Stream Tower façade with its waterfall;
- the channel tiles (trickle, healthy, flood) and the shallow flood water on the floor;
- the 4F histograms;
- the Palo Alto quad and dome;
- the expo hall's score screen ticking to 101%;
- the board flip (82 ▶ 91 ▶ 100);
- the dark culvert's light radius;
- the Bay crossing's fog dither;
- Bengio's battle UI strip.

---

## 7. BUGS (repro)

| # | Sev | Bug | Repro |
|---|---|---|---|
| BUG-1 | P1 | **Overlapping HUD text in room 2**: the token card and the TRAIN score panel are both drawn bottom-left on top of each other, and neither is readable. The card also never clears when you step off. | Enter `gym3_hidden` (gym unsolved), step onto any letter tile (e.g. H at 8,6). `docs/reviews/stage3/04_gym3_r2_hud_overlap_bug.png`. Fix: draw the card in the top-right, or replace the score panel while standing on a tile; clear `card` on step-off. |
| BUG-2 | P2 | "PINNED 0.9" for a saturated gate (T-7). | `gym4_f1` with the dial at x4 or x2. |
| BUG-3 | P2 | The HUGE DEV line contains a literal "..." where a name belongs (W-1). | TRAIN at HUGE, then the DEV desk. |
| BUG-4 | P3 | The autopilot's `musicIs('gym')` check in the Stream Tower is stale (the tower now has `gym_tower`). | stage3b segment `gym4_f1`. Harness only. |
| BUG-5 | P3 | Staging: the player covers Ioffe during his badge speech, and stands on the EVAL lamp's stand at the expo. | `run3b/026`, `run3b/006`. |
| BUG-6 | P2 | **End-card credit lines wider than the screen are clipped on both sides**, e.g. "the Scorewell rail yard (answer key not included)". "El Camino Real and its very polite robotaxi" is also borderline. | Board the Toronto flight; watch the roll (`13_end_card_line_clipped.png`). Fix: wrap long credits onto two lines, or check widths in the content test. |

No crashes, console errors or 404s in any run (3a, 3b and 3c: 0 errors, 0 missing files). The 3c
run completed through SFO, the hold, the departure, the end card and Continue.

**End card (tone, P3).** The roll is the Menlo-era joke list ("Proxy, top of every chart", "the
robotaxi, still waiting"). Its sections are out of story order (THE ROAD SOUTH, which includes
SFO, comes before PALO ALTO). It comes straight after the gold dot vanishes into the fog. Move the
act's last image to *after* the roll: a black card with the console line "STATUS: DEPLOYED 10:41.
ON SCHEDULE." and Karpathy's note. The jokes still land on the way to that card.

---

## 8. COMPARED TO RUBY/SAPPHIRE (gyms 3–4)

**What R/S's Mauville and Lavaridge stretch delivers that this stage does not yet:**
1. **Two real dungeons and a villain set piece with stakes.** Granite Cave (dark, Flash), New
   Mauville, and Team Magma on Mt. Chimney (you *fight* to stop the machine). Here: the culvert
   room and a cutscene boss (L-1).
2. **A gym whose last room combines the floors.** Wattson's switch maze and Flannery's
   hot-spring warps are the whole building. Here neither gym builds to a capstone (T-5).
3. **A route you can cycle.** Cycling Road and Route 111's desert. El Camino and the Bay
   crossing are walks (L-2, L-4).
4. **A leader whose type pressure tests what you learned.** Bengio does this; Ioffe's reset
   does not (T-4).

**What this stage does better than the real thing:**
- The puzzles are real ideas with correct numbers: tanh saturation, the chain rule's G,
  BatchNorm's batch-of-one, Bengio's context of three. A child pulls LEARN, sees "0.0 times
  anything is 0.0", and *gets it*.
- The villain arc is staged, sincere and funny. The double pause at SFO is a better act break
  beat than most commercial games manage, once S-2 makes it accurate.
- Towns teach the gym before the gym does (the books by meaning, the fountain chain, the
  bragger), which is the bible's beat 1 done right.
- The museum is accurate and kind.

---

## 9. TOP 15 CHANGES (in order of impact on quality)

| # | Change | Size | Refs |
|---|---|---|---|
| 1 | **Fix the safety accuracy core:** Proxy writes the theft plan (spec gaming by the model, contamination by people); the SFO reschedule is done by Proxy-the-agent on the cluster tools (planted at the expo); hedge SAFETY p.7; retitle p.5's last line. | S | S-1, S-2, S-3 |
| 2 | **Make room 1 need the boards:** glyphs or LLMMON icons whose kinship is only in the context board; move the HUD off the boards. | S–M | T-1, A-1 |
| 3 | **Draw the neurons' lines** in room 2, raise the tint, use direct plinth controls instead of a covering menu; fix the overlapping HUD (BUG-1). | M | T-2, BUG-1, A-1 |
| 4 | **Make Ioffe's arena re-centre the batch** (shift all stat stages on the field to mean 0) instead of zeroing them. | S–M | T-4 |
| 5 | **Let the player fix depth:** an x1.0 notch with per-layer jitter, a mid-corridor re-centre valve, and a 5F capstone channel that needs dial + stations + valves. | M | T-5, L-6 |
| 6 | **Room 3 with a real choice:** two DEV-passing capacities; a TEST door the player can open at any time (early = spent, with consequences); the peek strengthens Bengio's lead. | S–M | T-3 |
| 7 | **Grow the between-gym dungeons:** a 3-room culvert with a deduced valve rule; an SFO baggage-hall stretch with conveyors and grunts. | L | L-1, A-10 |
| 8 | **Check the Ioffe wall:** re-run progression with realistic second and third mon levels; drop one Ioffe mon to Lv27 or make his lead's moves weaker. | S | G (§4 pacing) |
| 9 | **Show the EVAL beat:** Proxy nap and polish frames; stage the player off the lamp; cut the narration to "...". Make Proxy's SFO farewell unmissable. | M | S-5, S-6, A-9 |
| 10 | **Per-gym battle backgrounds** (`bg_gym_tower`, `bg_tarmac`) and the SFO gate window with the cargo plane in view. | M | A-2, A-5 |
| 11 | **Add the lecture's missing pieces in one line each:** vanishing G's named on 2F; γ/β and test-time stats on 4F or the Notebook; "last few tokens" reconciled in room 2 or the Notebook. | S | T-6, T-8, T-9, T-10 |
| 12 | **Kaiming as a visiting researcher**, with a correct line on how deep good init gets you; one line placing Scorewell's expo as a rental "from Menlo". | S | §3 |
| 13 | **Land the act break:** Karpathy on the gate phone, the starter's emote at the window, a minor `proxy_theme` after the departure instead of Scorewell's party theme, the "DEPLOYED 10:41" card after the credits, the parody/not-endorsed line in the credits, and clipped credit lines fixed. | S | §2 act break, A-13, R-1, BUG-6 |
| 14 | **Cut the refrains:** "safety review after launch" to 3; geese, Tuesday, taco trucks, pitch-deck AIs, AGI-two-years trimmed; the duplicate Skip Link replaced. | S | S-4, W-2, L-7, W-6 |
| 15 | **El Camino as a street and the Bay crossing as a place:** traffic lanes and storefronts; a catwalk pocket and a raft island; fix or reframe the SFO geography. | M | L-2, L-3, L-4 |

---

## 10. TEN ART ASSETS MOST WORTH GENERATING FOR STAGE 3 (ranked)

1. **`bg_gym_tower` battle background**: white tile, a teal channel and a fountain arc. Used for
   Ioffe and all three tower trainers, where the mismatch is most visible.
2. **Proxy expressive frames**: curled asleep, paws on screen (polishing), back view staring
   with a tail flick. Used for the EVAL expo and SFO beats.
3. **The SFO gate window strip with the cargo plane outside**, plus a podium, camera tripods
   and a balloon arch. The act break's stage.
4. **A wide-body cargo freighter (8×4)** with an open ramp, and a taxi-and-lift animation strip.
5. **`bg_tarmac` battle background** (asphalt, runway lights, the freighter) for Admin Margin.
6. **Library shelves by meaning**: three themed shelf stamps (water, food, birds) for
   `pa_library`, which make the books errand visual.
7. **Neuron line overlay art**: a dashed boundary with arrow ticks and a plinth dial with a
   visible arrow. This is an engine overlay more than a tile, but it is the missing object of
   room 2.
8. **Culvert tileset**: concrete walls, wet floor, pipe mouths, grates with light shafts,
   valve wheels.
9. **El Palo Alto redwood** (2×4) and a broken-footbridge stamp for Mountain View's creek.
10. **Kaiming's own overworld and front sprites**, and a distinct silhouette prop for Bengio.
    Honourable mentions: a Bay gull flock overlay, salt-pond tiles, El Camino storefronts and
    traffic.

---

## Counts

- **P0: 0.** Nothing blocks play.
- **P1: 13.** T-1, T-2, T-3, T-4, T-5, S-1, S-2, R-1, L-1, A-1, A-2, BUG-1, and the Ioffe
  difficulty wall (§4 pacing: the autopilot and I both lost first time).
- **P2: 39.** T-6–T-11, S-3–S-7, R-2–R-4, L-2–L-7, W-1–W-4, A-3–A-9, A-12, A-13, BUG-2, BUG-3,
  BUG-6.
- **P3: 13.** T-12, S-8, L-8, L-9, W-5–W-7, A-10, A-11, BUG-4, BUG-5, the end-card tone, and
  Yilong's ferry note.

## Screenshot index (`docs/reviews/stage3/`)

| file | shows |
|---|---|
| `01_gym3_r1_hud_covers_boards.png` | Room 1: the HUD sits on both slot boards and the top row; the player is hidden while reading |
| `02_gym3_r1_blocks_1x.png` | Room 1 at true 1x: tiny letters on the blocks |
| `03_gym3_r2_menu_hides_map_no_line.png` | Tuning N1: the menu covers the map; no neuron line drawn |
| `04_gym3_r2_hud_overlap_bug.png` | BUG-1: the token card printed over the score panel |
| `05_bengio_context_window.png` | Bengio's CONTEXT strip (SPE SPE, BRACING: SPECIAL): the good mechanic |
| `06_gym4_2f_pinned_0_9_hud_overlap.png` | 2F cold: "PINNED 0.9", every G 0.0, the HUD over gate 3's bar |
| `07_gym4_4f_histograms_1x.png` | 4F histograms with three streams at true 1x: readable |
| `08_ioffe_generic_gym_bg.png` | Ioffe fought on the generic orange-wood gym background |
| `09_expo_nap_told_not_shown.png` | The EVAL beat: "Proxy curls up…" in a box; the sprite is unchanged |
| `10_ioffe_hidden_by_player.png` | The badge speech: the player stands in front of Ioffe |
| `11_library_shelves_not_by_meaning.png` | The library: identical shelves; "by meaning" is only told |
| `12_sfo_pause_on_camera.png` | SFO: PAUSE: ACCEPTED on camera, before the reschedule |
| `13_end_card_line_clipped.png` | BUG-6: an Act 1 credit line clipped at both screen edges |
| `14_margin_reuses_quota_sprite.png` | Admin Margin ("she") wearing Admin Quota's sprite on the tarmac |
