# Stage 2 critique: Gradient Gym, Caltrain Line, Menlo Park, Bigram Gym

Reviewer: CRITIQUE-S2 (design, teaching and art pass). Build: a static playtest snapshot of the
working tree on 2026-11-29 (`vite.playtest.config.mjs`, so the audio probe was on). Nothing in
the repo was changed except this file and `docs/reviews/stage2/`.

## How this was played

- **Autopilot, normal speed.** Full run (`run.cjs`) and a stage-2b-only run (`--from stage2b`).
  Neither finished: the full run crashed at `gym1_r1` after under-levelled losses (arrived at
  the Gradient Gym with GLM Lv9), and the 2b run crashed in `gym2_dice` after losing to Admin
  Goodhart three times and then to Gambler Ed. Both crashes come from lost battles, which is
  FIX-S2's balance work, so I treat them only as how the pacing feels to a player (see §6).
  The 2b run still covered the town, the full campus tour, the Overfit floor, Zuckerberg and
  gym rooms 1-2.
- **Hands-on Playwright sessions** with real key presses, starting each gym room cold and
  reading only what the game shows:
  - Gradient Gym: lobby, all signs, guide; room 1, where I nudged the wrong way first; room 2,
    where I followed the guide's rule; room 3; all three trainers; Rumelhart; badge; Notebook;
    the garden BACKPROP lesson; saving mid-room and continuing.
  - Caltrain Line: walked end to end, fought all 8 route trainers, saw the crossing cutscene,
    the Overfit pair and SAFETY page 3, and crossed the seam into Menlo Park.
  - Bigram Gym: guide, every sign, room 1 (I busted on L→Z first, then spelled ELLIANA), room 2
    (three failed rolls before the pity lever), room 3 (pit, lever, ELQUA), all three
    trainers, Shannon with the table overlay open, badge, Notebook p.2, the FIELD menu.
  - Menlo after the badge: Yilong, Edith's SAMPLE demo, Zuckerberg, the juggler, bettor and
    name stall, and the south gate.
- Screenshots are under the scratchpad (`…/scratchpad/crit2/hands/<session>/NNN_*_4x.png`,
  `…/crit2/run2b/`). I looked at each beat at 4x. Ten of them are copied into
  `docs/reviews/stage2/` and named below.

Severity: **P0** broken or blocking · **P1** clearly below a commercial game · **P2** polish ·
**P3** nice to have. Owner tags: ENGINE / BATTLE / CONTENT / ART / AUDIO.

---

## 1. TEACHING

### Verdict per gym

**Gradient Gym.** Could a bright 12-year-old explain backprop afterwards? They could explain
"the red G says which way OUT moves, so push the other way". They could **not** explain the
chain rule or why gradients add at a branch, because the floor never asks them to compute
either. Every room has **one** nudgeable input, nudges are ±1, and OUT updates live, so each room
falls to "press ↓ until the number reaches 0". Room 3 is meant to be the "aha" (one value
feeding two paths, the `+=` bug from the micrograd lecture). But the IN plate already shows the
summed gradient **G-1**, and the per-path pulls of +2 and −3 appear nowhere on the floor. The
difficulty curve inside the gym is flat: three trivially learnable rooms and no aha. The
values themselves are right: OUT = x·w with dOUT/dx = w = 2; OUT = a·w + b with dOUT/da = w = −2;
OUT = 2x − 3x + 5 with dOUT/dx = −1, and x = 5 gives 0.

**Bigram Gym.** Rooms 1 and 3 teach well, and the counts behind them are real. Costs are
−log₂ P(b|a) from a true 27×27 table of about 200 names, with "." as the start and end token,
exactly as in makemore. Room 3's pits are Karpathy's "infinite loss for an unseen pair"
moment, and the lever is add-one smoothing, done correctly. A 12-year-old leaves able to say
"common pairs are cheap, never-seen pairs are impossible until you pretend you saw each one
once." Room 2 (sampling) is a slot machine. The curve inside the gym is **inverted**:
- Room 1 is the only room that needs planning.
- Room 2 needs no decisions.
- Room 3 is "read the plaque, step on the lever, walk in a straight line." ELQUA is the middle
  row.

Shannon's battle mechanic is **not** a bigram (see T-2).

### Items

| # | Sev | What | Where / evidence | Why it matters | Fix | Owner |
|---|---|---|---|---|---|---|
| T-1 | P1 | **The lobby's rule of thumb is wrong in room 2.** The guide says "G is plus? Nudge down. G is minus? Nudge up." In room 2 OUT = −6 and G = −2, so following the rule takes a to 5 and OUT to −8, further from the goal. The room-2 chalkboard then says the opposite ("nudge a... down!"). | gym1 lobby `gym1.guide`; gym1_r2. `docs/reviews/stage2/01_gym1_r2_guide_rule_backfires.png` | The single rule the gym hands the player fails in 1 of 3 rooms. The cause is a real conceptual slip: the target is "OUT = 0", but gradient descent minimises a **loss**. | Make the thing minimised a loss: show `LOSS = OUT²` (or "distance from 0") on the OUT plate and G as dLOSS/dinput. Then "step against G's sign" is always correct, and it is exactly `p.data += -lr * p.grad` from micrograd. Alternative: keep OUT and have the guide say "G is the direction OUT moves; move OUT toward 0." | CONTENT (+ENGINE if G becomes dLoss) |
| T-2 | P1 | **Shannon's arena rule is a fixed lookup, but he says it counted and rolled dice.** `bigramTable()` pairs the player's moves, sorted by power, with the enemy's moves, sorted by power. No counts, no odds, no sampling. Shannon then says "They counted which move follows which, then rolled the dice on the odds. That is a bigram." | battle.ts `bigramTable` / AI branch; gym2.ts `gym2.shannon`. `docs/reviews/stage2/03_shannon_table_deterministic.png` | The leader's mechanic and the puzzle are not the same idea, and the line that names the lesson describes something that did not happen. | Make the table **learned in the battle**: each row counts which reply followed each player move (seeded from his "training data"), the overlay shows counts or bars, and the enemy **samples** a reply from the row. The counter-play is then real: "be surprising" means using moves whose rows are flat or empty. At minimum, change the line to "they answer from a table". | BATTLE + CONTENT |
| T-3 | P1 | **Gym 1 can be brute-forced, and room 3's sum is pre-computed.** There is one input per room, ±1 nudges and a live OUT. IN shows G-1 in room 3 while both × nodes show G1, so the +2 and −3 the chalkboard talks about are not visible anywhere. The story bible's "stand on OUT and walk backwards; each node shows its gradient" is not built: all G's show from the start (`showGrad=True`), so walking back does nothing. | gym1_r1–r3. `docs/reviews/stage2/02_gym1_r3_sum_precomputed.png` | The puzzle never makes the player *do* backprop, which is the whole lecture. | 1) Hide G's (`gradMode=hidden`) and reveal each node's G only when the player steps on it walking back from OUT, so walking backwards is the mechanic. 2) In room 3, show each wire's pull (+2 and −3) and leave IN's G as "?" until both paths have been walked. Optionally let the player enter the sum (`gradMode=quiz`). 3) Room 2 or 3 gets **two** inputs and a **nudge budget** ("5 nudges"), so reading G beats trial and error. | CONTENT + ENGINE (graph kit already has `hidden`/`quiz`) |
| T-4 | P1 | **Room 2 (sampling) gives the player no decisions.** The die picks every letter, the gate passes or fails a 3–8-letter length check (about 52% per roll by my simulation), and after 3 failures a pity lever turns on. The re-roll lever teaches "you can cheat sampling". The A–Z floor never shows the odds being sampled from. | gym2_dice. `docs/reviews/stage2/04_gym2_dice_slot_machine.png`; my run failed with "L", "Linzeydris…" and "By" | It is the only room about *generating* text, and it is passive. | Show the current row's odds on the floor (tile brightness, or a chip with the count) as the die rolls, so the player watches "after A, N is likely" happen. Give the player a real choice, e.g. a **temperature** lever (sharpen or flatten the row), and make the gate want a name that sounds right (in the book, or under N bits of total surprise). Then the player tunes sampling instead of retrying it. Drop the per-letter re-roll. | CONTENT |
| T-5 | P1 | **Difficulty curves are flat (gym 1) and inverted (gym 2).** See the verdicts above. | all six rooms | GBA gyms build to a last room that combines everything. | Gym 1 room 3: two inputs plus the branch, with a nudge budget. Gym 2 room 3: put the cheapest smoothed path off the straight line, and make common pairs dearer so the player must re-plan (e.g. a budget where the pre-smoothing path is just over, so smoothing helps one route and hurts another). | CONTENT |
| T-6 | P1 | **Rumelhart's battle mechanic is not the puzzle's idea.** `gradient_descent` gives his mons −1 to start, then +1 a turn, capped at +1 (two steps). Nothing on screen shows the descent apart from one text line. The counter-play is "kill fast", which has nothing to do with gradients. | battle `gradient_descent`; `hands/gym1e/006_battle_cmd3_4x.png` (no stage indicator) | Pillar 3 of the teaching rule: "the leader's signature mechanic *is* the concept." | Give the enemy a visible **LOSS meter** that falls each turn it survives (the arena banner can hold it). Let the player *push the loss back up*: a status move or switch resets one step ("you changed the data; its gradient is stale"). Then the fight is about the descent, not only a timer. | BATTLE + ART |
| T-7 | P2 | **Notebook p.1 "Gradients" is thinner and less accurate than the lecture.** "A network is a graph of tiny sums" leaves out products, even though Rumelhart's own pre-battle line says "tiny sums and products". The page never names the **chain rule** or "gradients add where paths meet", which are the two ideas the rooms are built around. "Linnainmaa, Werbos, Hinton and Williams found how" reads as if Rumelhart did not; he is only in the memorial credit. | notebookPages.ts `build_gradients`; `docs/reviews/stage2/10_notebook_gradients.png` | It is the one page that sums up gym 1. | "A network is a graph of small sums and products. A gradient says which way each number should move to lower the loss. Backprop walks the graph backwards with the chain rule, adding where paths meet." Credit: "Rumelhart Hinton Williams 1986; Linnainmaa 1970; Werbos 1974". | CONTENT |
| T-8 | P2 | **Notebook p.2 leaves out "loss" and the bridge back to gym 1.** The lecture's payoff is that the summed surprise *is* the negative log-likelihood (the loss), and that a one-layer neural net trained by gym 1's descent learns the same table. The game has the pieces: the badge is called "Likelihood" and the floor sums bits. | `build_bigrams`; Shannon's post-battle lines | Connecting gym 1 and gym 2 is what makes it a curriculum rather than two minigames. | Line 3: "Add up the surprise over real text and you get its loss: lower is better." Add a Shannon post-badge line or a gym plaque: "Train a tiny network on these names with Rumelhart's nudges and it learns this same table." | CONTENT |
| T-9 | P2 | **The gym-1 floor's labels don't match its chalkboards.** Boards say x, w, a, b, k1 and k2; the floor shows IN and CONS. "CONS" (CONST cut off) overflows its plate. The lobby says "Every floor in here is a sum", but room 1 is a product. | gym1_r1–r3 (labels are set in `gym1.py` but not rendered) | The player has to translate between board and floor. | Render each node's `label` (x, w, a…) in place of the op name, and show op symbols only on op nodes. | ENGINE (graph renderer) + CONTENT |
| T-10 | P2 | **Surprise rounding has a floor of 1 bit.** A certain pair (q→u, P = 1) costs 1 bit instead of 0, so the smoothing message's "even QU costs more" compares 1 with 4 rather than 0 with 4. | bigrams.ts `surprise` | Small, but it is the one place a probability of 1 shows up. | Allow 0 bits, or say "about". | CONTENT |
| T-11 | P2 | **Gym 1 has no town intuition beat.** STORY_BIBLE §5 asks for a kid rolling a ball downhill and a kiosk whose number changes with switches; SoMa has neither. Menlo does this well for gym 2 (the name stall that really samples, the bettor, the juggler). | world.ts SoMa | Teaching rule step 1 ("Town") is missing for the first gym. | Add the ball kid. Turn `soma.kiosk` into a 2-switch gadget that shows a number and its "G". | CONTENT |
| T-12 | P2 | **The bust counter reads "28/22" when the real cause was an impossible pair.** | gym2.ts `bust`, `addCounter(g.budget + 1)`; `docs/reviews/stage2/05_gym2_bust_28_of_22.png` | The number contradicts the lesson ("infinitely surprised"). | Show "∞" or "X" on the counter for a zero-count bust. | CONTENT/ENGINE |
| T-13 | P3 | The Overfit battle's arena banner is a good mechanic (strong on turn 1, worse with every surprise), but it teaches the **Palo Alto** beat (memorising), not the Caltrain one. See S-1. | | | | |

**Where it lectures instead of teaching:**
- All eight Caltrain route trainers are each a one-mechanic tutorial: abilities, speed, held
  items, status, switching, stages, STAB, shared EXP. That makes the route a textbook (W-4).
- Room chalkboards hand over the full answer: "So G of a is 1 × 1 × w… nudge a... down!" and
  "2 + (−3) = −1. Trust the sum". Better: board 1 explains, board 2 hints, board 3 only poses
  the question.

---

## 2. SAFETY ARC

**Overall:** the Menlo tour is the best-written stretch in the stage. Norm is likeable, Proxy is
adorable, Tess carries honest uncertainty, and KINDNESS-BENCH plus the strawberry question
make the point with jokes. Players will like Norm and Proxy. The Caltrain beat
("capabilities are accelerating themselves") is **told, not shown**. A few lines and names put
the real-people guardrails at risk.

| # | Sev | What | Where / evidence | Why it matters | Fix | Owner |
|---|---|---|---|---|---|---|
| S-1 | P1 | **The acceleration beat is delivered entirely in speeches, and the game contradicts it.** Kai says "Benchmark Corp LLMMON level twice as fast" and Bree says "a level or two above yours, right?". Their HalluciHounds are Lv13 and Lv14, below a player who has just beaten a Lv13 leader. My party was 15–17; even the under-levelled autopilot party was not below them. The battle mechanic (`overfit`) teaches memorisation. A narrator box then states the moral: "Their LLMMON grew fast, but only at the test. And their lab is speeding up faster than its checks." | caltrain.ts `cal.overfit`; trainers.ts grunts 1–2; `docs/reviews/stage2/06_caltrain_overfit_narration.png` | SAFETY_ARC §7, "mechanics first". The player sees the opposite of the claim. | **Show it:** Kai's mon is Lv13. Between the two fights Bree's mon is "retrained over breakfast on your battle" and comes out higher-levelled with a move that counters the player's last one (use the trainer's level relative to the party). Put a version number on the route's Benchmark posters that ticks up as you walk south: v3 at the station, v5 at the halt, v8 at the south end. Delete the narrator box; SAFETY page 3 is enough. Move "only at the test" to Palo Alto. | CONTENT + BATTLE |
| S-2 | P1 | **The villains mock "AI can help review AI", which the game later endorses.** Kai: "Safety review? It'll catch up. Once the model's smart enough, it can do the review too!" The halt investor runs the same joke ("who checks them? the next model"). SAFETY_ARC builds Seattle's Probe on Carlsmith's *AI for AI safety*, so the Caltrain line strawmans the game's own later position. | caltrain.ts `cal.overfit`, `cal.halt_vc` | It is unfair to a real research agenda and makes the game inconsistent. The flaw SAFETY_ARC gives Benchmark Corp is **sequencing and haste**, not using AI for safety. | Kai: "Safety review's scheduled for after launch. It always catches up eventually!" Keep the investor's joke but make the punchline about nobody checking (Norm's "she worries so we can ship" already does this well). | CONTENT |
| S-3 | P1 | **Benchmark Corp in Menlo Park lines up with real companies.** (a) Meta's HQ is in Menlo Park, and the town has a Zuckerberg cameo a short walk from the campus. Meta was publicly criticised in 2025 over a leaderboard submission (the LMArena / Llama 4 episode). A leaderboard-gaming villain HQ'd in Menlo Park invites "Benchmark Corp = Meta". (b) A real venture firm named Benchmark has long been tied to Menlo Park and Sand Hill Road, which sits on this same map. | menlo.py / menlo.ts; STORY_BIBLE §3 ("no real company cast as antagonist", "no business disputes") | Guardrails. Embarrassing to a named person and a real company. | Do either or both: move the Zuckerberg cameo out of Menlo, e.g. to a later stop or a Caltrain platform (BUILD_PLAN puts him on the "Menlo Park campus", so the lead decides); and rename the company (e.g. "TopScore Labs", "Leaderboard Labs") or move its campus off Sand Hill. Check that no Benchmark line uses "open weights" or "Llama". | CONTENT (lead decision) |
| S-4 | P1 | **"Admin Goodhart" is named after a real, living person.** Charles Goodhart, the economist of Goodhart's law. Team Overfit's admin is a villain, and a torn "WHEN A MEASURE BECOMES A TARGET..." poster sits behind him. | trainers.ts `overfit_admin`; menlo.ts `campus.admin` | STORY_BIBLE §3 and SAFETY_ARC §7: villains stay fictional. | Rename him (e.g. "Admin Metric", "Admin Target"). Keep the poster, which is a nice nod, and credit the law on a future Safety page, where naming him is a tribute. | CONTENT |
| S-5 | P1 | **Yilong's running gag points at a real person's family.** "The lady at the coffee cart asked if I'm related to anyone famous", "Common face… I'm definitely not related to anyone", "a lady said I look like someone from the news". Together with the xAI and Grok association, the joke reads as "he is a certain CEO's child". BUILD_PLAN says he is not written as anyone's son, but this many "related to" lines (9 in the stage-1+2 scripts) keep the insinuation going. | rival.ts, menlo.ts `menlo.yilong` | STORY_BIBLE §3: "no personal or family life". The joke is also wearing thin (W-2). | Keep "looks familiar" at most once. Move his gag to traits of his own: speed, claiming wins "an hour ago, obviously", Grok's rounding. The gym-plaque joke and Grok's rounding are funnier than "not related". | CONTENT |
| S-6 | P2 | **The Menlo beat is mostly told through Tess.** The tour shows Proxy passing, but the player never sees Proxy meet a test it hasn't seen. "A test only tells you about the questions on it" is a line, not an event. | menlo.ts `tour`, `campus.engineer` | It is the stage's chance to *show* "passing ≠ safe" before Palo Alto. | A tiny interactive beat: Tess asks the player to give Proxy a question she has never written (choose from 3). Proxy answers fast, cheerfully and **beside the point**: it answers the benchmark question it expected. The KINDNESS-BENCH flicker then plays. No harm, just a small wrongness the player caused. | CONTENT |
| S-7 | P2 | **Tess's "(...The tests are the only thing it's ever seen.)" and "Proxy has seen every question we own"** say Proxy already trains on the test sets. That pre-empts the Palo Alto TEST-wing theft, which SAFETY_ARC uses to reveal "it learned the exam". | menlo.ts | Continuity: Palo Alto's reveal loses its punch. | "It's seen a *lot* of our tests" / "I keep writing tests it seems to know already." Leave the certainty for Palo Alto. | CONTENT |
| S-8 | P2 | **SAFETY p.4's first sentence is off-topic for its beat.** "Some expect human-level AI within years; others, decades." is the step-2 timeline point stapled onto a page titled "Passing is not safe". p.3's "AI now helps build better AI, which speeds progress up" states a disputed magnitude as fact. | notebookPages.ts `safety_passing`, `safety_speeding_up` | Rule: three plain sentences, honest uncertainty. | p.4: "Tests show what we checked, not what we missed. A model can learn to pass tests without learning the skill. A high score is evidence, not a guarantee." p.3: "AI has started helping to build AI; how much that speeds things up is debated." | CONTENT |
| S-9 | P2 | **Real leaders are given safety-flavoured opinions.** Rumelhart: "when something tops every chart, ask which slope it was following." Shannon: "Remember that, when something sounds clever." Neither expressed public views like these. | gym1.ts `gym1.hopped`; gym2.ts | SAFETY_ARC §7: only Hinton, Bengio and Russell may reflect known views. | Give these lines to a fictional NPC (the gym guide, Tess), or keep the leaders on method ("a good student checks the slope"). | CONTENT |
| S-10 | P2 | **Invented quotes in quotation marks under real names.** Gym sign: "Leader: Shannon — 'The next letter is a gamble. Learn the odds.'" Plaque: "'The surprise is where the information is.'" | menlo.ts `menlo.gym_sign`; gym2.ts `gym2.plaque_leader` | STORY_BIBLE §3: no invented quotes that could be mistaken for real statements. | Drop the quote marks and phrase them as gym mottos ("GYM MOTTO: …"), or use a real paraphrase from the 1948 paper with a citation. | CONTENT |
| S-11 | P2 | **Zuckerberg's "invisible bench"** ("Great presence. Twelve people sat on it this morning") is a metaverse-adoption dig: a joke about his company's product, not a persona trait. The brisket and the 10M-token Long Trail (Llama 4 Scout) are good. | menlo.ts `menlo.zuck` | "If a line would embarrass the person… it is cut." Mild, but it is the only cameo that pokes at a business. | Keep the bench but make it a real, visible bench he is proud of ("I built it. Took a weekend. Open-source plans."). | CONTENT |
| S-12 | P3 | Cameo check (stage 1 SoMa, read for this review). Dario's 15,000-word essay is accurate and warm. Jensen's "the more you buy, the more you save" is a real public line, fine. Sam's lowercase typing is fine, but "grab a few before you head north" points the wrong way (the Caltrain is east/south of SoMa). | eggs.ts | Signposting. | "…before you head south." | CONTENT |

**Do players like Proxy and Norm?** Yes. Norm "runs toward Benchmark Corp, always a little
late", talks Tess up, and gives free advice about Shannon. Proxy hops, already knows your name,
fetches the best-rated berry, and scores "a perfect ten on liking people". The menace comes
from competence, as SAFETY_ARC wants. The one staging problem is that Proxy, the star of the
scene, is hidden behind the player's sprite during most of its intro
(`docs/reviews/stage2/08_tour_proxy_hidden.png`; see A-6).

---

## 3. WRITING

| # | Sev | What | Where | Fix | Owner |
|---|---|---|---|---|---|
| W-1 | P1 | **White-out at the Menlo Park Model Center plays Mom's line** ("Oh, {player}! You look like you've been rate-limited. Sit down, sweetie.") because `story.after_whiteout` checks only `mapId === 'center'`. Seen in the 2b autopilot log after losing to Gambler Ed. | story.ts:435 | Check for any Model Center map (`center`, `menlo_center`, later ones), or have each center register its nurse line. | CONTENT |
| W-2 | P2 | **Yilong's gag on its sixth variation.** Intro, lab, Route 101, fountain ×2, plaque, Menlo coffee cart. The Menlo version explains its own joke ("Nobody asked me to explain that much. I explained it anyway."), which signals the writer knows it is tired. The gym plaque "'Yilong' (pending verification) / 'an hour ago, obviously'" is the best of them. | rival.ts, gym1.ts, menlo.ts | Retire "not related" (S-5). Build the running gag on "he beat it an hour ago, obviously" plus a pending-verification payoff at each gym. | CONTENT |
| W-3 | P2 | **Post-battle lines claim things the player didn't do.** Wen: "You switched at the right time." Bree: "You switched, and it just… got confused?" Theo: "You trained three LLMMON in one fight." I did none of these in my runs. | caltrain.ts | Make them conditional on battle stats (did the player switch, how many mons fought), or reword ("Did you switch? If not, try it"). | CONTENT (+BATTLE to expose `switched` in BattleResult) |
| W-4 | P2 | **The Caltrain route is a tutorial checklist.** All 8 trainers open with a rule: abilities, speed, held items, status, switching, +6 stages, STAB, shared EXP. Each is fine; together they read like a manual. | caltrain.ts | Keep 3 of them as tutors (Hal on status, Wen on switching, Jo on held items). Give the other five plain character lines (a commuter late for an interview, a bike-car rivalry, a founder pitching in mid-battle). Move the rest to a "Trainer Tips" Notebook tab or a station poster. | CONTENT |
| W-5 | P2 | **Repeated comic tics and NPCs who sound alike.** "Eleven" minutes or hours appears 7 times (pour-over, avocados, brisket, startups…). Geese or goose 18 times. "Leaderboard" 23 times. Almost every NPC uses the same two-beat deadpan ("X. Y? Z.") with a pun on the second page. | menlo.ts, caltrain.ts | Give a few NPCs a different register: one earnest, one grumpy, one who never jokes, one who speaks only in questions. Cut half the geese and "eleven"s. | CONTENT |
| W-6 | P2 | **The narrator explains the moral** after the Overfit fight (S-1), and in gym rooms ("Plausible is not the same as sensible. The table only knows what usually comes next.", "Smoothing turned the impossible into the merely unlikely."). The second is a good line. The first two run together. | gym2.ts, caltrain.ts | One sentence of narration per solve at most. | CONTENT |
| W-7 | P3 | The gym-1 guide repeats the whole opening speech on every talk (gym 2's guide has a short "again" line). | gym1.ts `gym1.guide` | Add a short repeat line ("Red G says which way OUT moves.") | CONTENT |
| W-8 | P3 | The arena intro text "The leader's LLMMON start badly initialised…" plays for grad students and Team Overfit too ("Grad Student Linnea would like to battle! / The leader's LLMMON…"). | arena.ts texts | Use "Their LLMMON…" | BATTLE |
| W-9 | P3 | The Name-O-Matic says "Nobody's called that. Yet." even when the sampled name is in the book (e.g. "Ava", "Eli"); the room-2 code already checks `isTrainingName`. | menlo.ts `menlo.name_stall` | Branch on `isTrainingName`: "Oh, that one's real. The table copies sometimes." | CONTENT |
| W-10 | P3 | Zuckerberg teaches Long Trail without asking. The forget-move prompt appears immediately. | menlo.ts `menlo.zuck` | Ask "Want me to show it Long Trail?" first. | CONTENT |

**Signposting.** Good overall. Rumelhart points to the Caltrain gate twice, the Overfit agents
point to the campus, Shannon points to Edith, and the road worker to the south gate. The
exceptions are S-12 (Sam "north") and the absence of any reason to visit the campus before the
gym. That is fine as optional content, but a Pokémon game would gate one behind the other.

**Voice wins worth keeping:** Norm's "She worries so the rest of us can ship"; KINDNESS-BENCH
loading with Proxy already first; "TRAINING. DO NOT TAP. (IT KNOWS.)"; the BADGE HOLDERS plaque
("A Roomba (it only ever went downhill)"); the Wall of Names; "Our model was a bigram."

---

## 4. WORLD AND LEVEL DESIGN

| # | Sev | What | Where / evidence | Why it matters | Fix | Owner |
|---|---|---|---|---|---|---|
| L-1 | P1 | **The Caltrain Line is a 100-tile straight corridor.** A 2-wide dirt path runs dead straight from the station to the Menlo gate. Rectangular dry-grass blocks sit on alternate sides. Trainers stand on alternating sides every ~8 rows like a metronome. Wide empty lawns fill the rest, and there are no forks or loops. The track is drawn as a thin grey line around the map edge and reads as a fence. | `tools/maps/preview/caltrain_line.png`; `docs/reviews/stage2/07_caltrain_corridor_map.png` | GBA routes wind, split, use ledges as one-way shortcuts and reward detours. This route has one landmark per screen at best and nothing to discover. | Bend the path at least three times: cross the track at the crossing and the underpass, and swap sides. Add a ledge maze south of the halt (BACKPROP pays off here, since the player just got it). Add one fenced optional pocket per section (a sidings yard with a hidden item, a trackside shed with a trainer). Draw real rails with sleepers along the line, not a fence. Break the even trainer spacing: pair two trainers, add a hidden one in grass. | CONTENT (maps) + ART (rail tiles) |
| L-2 | P1 | **No dungeon or set piece between gyms 1 and 2.** In Pokémon the Mt. Moon or Viridian Forest slot is where the villain is first met in their own space. Here Team Overfit block the path for two talks, then run. | caltrain | The first villain encounter has no place and no stakes. | Use the underpass (rows 50–52) or a closed station: a short interior (2–3 screens, dark or with a light radius from the kit) where Overfit agents are "collecting eval data" from wild mons, with one optional item and the two battles at the end. | CONTENT + ART |
| L-3 | P2 | **Gym 2 rooms all share one skin.** The same green felt, the same "3 : 0" scoreboard, the same node-graph chalkboard (gym 1's diagram, reused) and trophies in all five rooms. The leader room is a big empty carpet with two dice. | gym2_* previews; `hands/gym2b/001_leader_room_4x.png` | GBA gyms read as one themed building, but each room has a set piece. | Give the leader room a giant two-column chalk table and a unicycle track. Give room 2 a roulette-style die pedestal. Replace the node graph with a SOURCE→NOISE→DEST diagram (the hall sign already describes one). Drop the scoreboard from the puzzle rooms. | ART + CONTENT |
| L-4 | P2 | **The gym-1 rooms are a flat grey floor** with the graph, one statue and one plant. The lobby is a big empty hall with two statues. | gym1, gym1_r1–r3 | Fine for readability, thin for "real gym". | Add seating or bleachers along the walls (`seating()` exists), slope arrows that animate, and a big OUT display above each door. | ART + CONTENT |
| L-5 | P2 | **The Menlo NPCs bunch up.** In the park corner Zuckerberg, the juggler, bettor, name stall, kiosk and road worker share one screen (`run2b/018_zuck_4x.png`), while the lawns north of the road and around the campus are empty. The campus is one lobby and one wing for "the world's best lab". | menlo_park | Rhythm. | Spread the park cast out. Add one more campus room (the glass server room you can only peer into, or a rooftop with the leaderboard billboard). | CONTENT |
| L-6 | P2 | **Menlo and SoMa barely differ in identity.** Menlo's Bigram building, campus and oaks work. The streets are the same pavement and grass palette as SoMa, and there are only two house types. | | Towns should feel different. | Give Menlo its own ground (ranch-house fences, oak shade tiles, brick crosswalks) and one signature landmark visible from the road (the Benchmark leaderboard billboard on a pole). | ART |
| L-7 | P3 | Optional rewards are thin: the VC errand (500 tokens and a band), the Backprop terrace Great Orb, gifts. I found no hidden items on the walk. | | GBA routes hide 2–4 items each. | Add 3 hidden items on the Caltrain Line and 2 in Menlo, one reachable only with BACKPROP. | CONTENT |

**What works:** the Bigram Gym façade (dice and a BIGRAMS sign), the campus lobby with the
Proxy pedestal ring and leaderboard wall, Bayshore Halt's coffee cart and bench, the crossing
booms, the seamless SoMa → Caltrain → Menlo connections, and the garden ledge for BACKPROP.

---

## 5. ART AND ANIMATION

| # | Sev | What | Where | Fix | Owner |
|---|---|---|---|---|---|
| A-1 | P2 | **Several back sprites are mirrored fronts.** Perceptron, SGD, N-gram, Markov Chain and HalluciHound still show faces and eyes from behind. GLM and Llama Scout have real backs. | `crit2/mons.png` (scratchpad) | Draw true 3/4 backs for the stage-2 commons the player will own (N-gram, Markov Chain, Softmax, Entropy, SGD, Perceptron). | ART |
| A-2 | P2 | **The gym battle background doesn't match gym 2.** Both gyms use `bg_gym` (orange wood, chalkboard), while the Bigram Gym is green felt. Gym 1's floor is grey tile, so neither matches its room. | `hands/gym2b/004_bcmd1_4x.png` | Add `bg_gym_gradient` (grey tile, wires) and `bg_gym_bigram` (felt, letter tiles). | ART |
| A-3 | P2 | **The Shannon table overlay covers the enemy's name and HP box.** | `docs/reviews/stage2/03_shannon_table_deterministic.png` | Anchor it bottom-left above the text box, or slide the enemy box right while it is open. | BATTLE/ART |
| A-4 | P2 | **The gym-2 cost chips are tiny and sit on the letters** (a 3×5 digit on a 7-px plate at the tile's top right, over the glyph). At 1x they are hard to read. | `docs/reviews/stage2/09_gym2_chips_1x.png` | Put the chip in the tile's bottom strip with its own colour, or tint the whole neighbouring tile green/yellow/orange/red and show the number on step. | CONTENT (gym2.ts overlay) |
| A-5 | P2 | **The graph floor is readable, with flaws.** "CONS" overflows its plate. Room 3's wiring makes the two × nodes look connected to each other (IN's wire meets a vertical wire between them). The value label above IN is hidden while the player stands on it (the nudge bar compensates). | `docs/reviews/stage2/02_gym1_r3_sum_precomputed.png` | Short labels (x, w, k1); a wire junction dot; route IN's wire to each × separately. | ENGINE (renderer) + CONTENT |
| A-6 | P2 | **Proxy is hidden by the player during its reveal.** The pedestal is one tile above the player, and the player's head covers Proxy for most of the intro. | `docs/reviews/stage2/08_tour_proxy_hidden.png` | Stop the player 2 tiles below the pedestal. Add a quick `proxy_mascot_front` close-up (a 64×64 window) for "It looks right at you, and wiggles." | CONTENT (+ART for an optional cut-in) |
| A-7 | P2 | **Three grey-haired older men in a row:** Rumelhart, Norm and Shannon share a silhouette and palette in the overworld; Norm and Rumelhart are nearly the same. Shannon's juggling balls in his portrait are a lovely touch. | `crit2/portraits.png` (scratchpad) | Give Norm a distinctive prop (lanyard, gilet, clipboard, bright company colour) and Rumelhart a chalk-dusted cardigan or glasses. | ART |
| A-8 | P2 | **The die statue reads as a white box or fridge,** and the "re-roll lever" and "smoothing lever" are flat blue floor squares, not levers. | gym2_dice, gym2_smooth | A brass die on a plinth showing a pip face; real lever props with on/off frames. | ART |
| A-9 | P2 | **No visible state for arena rules in battle.** The descent steps and the overfit decay exist only as text lines. | gym1 and Overfit battles | A small chip in the arena banner ("STEP 2/2", "OFF-SCRIPT ×2"). | BATTLE + ART |
| A-10 | P3 | The Caltrain's moving train appears only at the crossing. The parked train at SoMa is good. The track elsewhere is a thin line (see L-1). | | Add rail and sleeper tiles and a second passing train at the halt (on a timer or a flag). | ART |

**What looks commercial already:** the creature fronts (Perceptron as a brass bee, N-gram as a
caterpillar of grams, HalluciHound) sit in a coherent, appealing style; the new trainer
portraits match the pinned originals' proportions and palette; the badge sunburst; the
Notebook paper; the station battle background with the train behind; the Bigram Gym façade.

---

## 6. GAME FEEL AND SYSTEMS

| # | Sev | What | Where | Fix | Owner |
|---|---|---|---|---|---|
| G-1 | P1 (pacing, felt) | **The stage feels under-levelled.** I only note how this feels to a player; FIX-S2 owns the numbers. The autopilot arrives at the Gradient Gym with its starter at Lv9 and loses to the first grad student. In Menlo it loses three times to Admin Goodhart and then to Gambler Ed. A player meets the gym or the Overfit admin and is sent back to grind before any reward. | run.log, run2b.log | (FIX-S2) Also, as design: put a Model Center or heal bench in front of each gym's first room; the yard bench and halt bench are good models. | BATTLE (FIX-S2) |
| G-2 | P2 | **Battles are long at normal speed.** Gym trainer fights took 55–105 s with 2–3 mons; Linnea's 2-mon fight took 65 s. That is fine for a leader, slow for a 6-trainer route. | hands-on logs | Faster HP drain for trainer battles; skip the arena-rule text after the first fight per gym (`arena_seen_*` flags exist). | BATTLE |
| G-3 | ok | **The badge moment works:** sunburst, the badge sprite, the `badge_get` jingle, the Notebook toast, then the field skill taught on the spot. GLM evolved straight after Rumelhart; the evolution scene and move-learn flow worked. | `hands/gym1f/010_badge_4x.png` | Add the badge-case close-up (as on the trainer card) after the jingle. | ENGINE |
| G-4 | ok/P3 | **The field-skill tutorials are good.** BACKPROP is taught on Rumelhart's own hill. Edith's SAMPLE demo fires in the grass ("a wild Markov Chain is nearby. Keep this sample?"). SAMPLE could show the patch's **odds** ("Markov Chain 40%, N-gram 35%…") before the roll, the same lesson as gym 2. | menlo.ts | Show the encounter table as a bar list in the Sample prompt. | ENGINE |
| G-5 | ok | **Saving and continuing mid-gym keeps the graph state** (a stayed at 2 and OUT at −2 after a reload). Gym-2 rooms reset on entry by design, and their gates latch. | `hands/sv/005_continued_4x.png` | — | — |
| G-6 | P3 | **Music.** The ids fit: `caltrain_line` (E major 120), `station` (SoMa station zone), `menlo_park` (Ab major 96), `benchmark_corp` (F major 126, bright for a likeable villain), the `proxy_theme` waltz (a motif built to go minor later, excellent), and separate Overfit encounter and battle tracks. Both gyms share `gym` (B minor 100): a brooding minor key for the "learning" gyms, where the genre's gym themes are driving and major. Gym 1's garden plays `soma_node`. | AUDIO.md; run2b music log | Consider a major-key or modal gym theme, or per-gym variants (an arrangement change, not a new track) so each gym has an identity. | AUDIO |
| G-7 | P3 | The held-item flow exists (bag GIVE), but Rumelhart's Checkpoint goes through an ad-hoc "Who should hold it?" choice. The code comment says there is no held-item menu, which is now stale. | gym1.ts `giveCheckpoint` | Use the party screen's held-item flow. | CONTENT |
| G-8 | P3 | The FIELD menu lists BACKPROP and SAMPLE with a one-line description, which is clear. The town map was not re-checked for Menlo in this pass. | `hands/gym2b/014_field_menu_4x.png` | — | — |

---

## 7. COMPARED TO THE REAL THING

**What the first two gyms of a Pokémon game deliver that this stage does not yet:**

1. **A dungeon between gyms** where the villain team is met on their own ground: Mt. Moon,
   Team Rocket and the fossils. Here the villains block a path for two talks and run (L-2).
2. **A route you explore:** branching paths, ledge shortcuts, hidden items, a trainer you can
   avoid. The Caltrain Line is a corridor (L-1).
3. **A rival battle between gym 1 and gym 2:** Nugget Bridge or Route 22. Yilong appears in
   Menlo only to talk.
4. **A gym whose layout is the puzzle all the way through, ending on a real challenge.**
   Cerulean's and Pewter's trainer gauntlets are simple but committed; here gym 1's rooms are
   solved by holding one button and gym 2's last room by walking straight (T-3, T-5).
5. **A leader whose battle tests what the gym taught.** Brock rewards type knowledge and Misty
   punishes not having it. Rumelhart rewards killing fast; Shannon's table is a fixed lookup
   (T-2, T-6).
6. **A TM-style reward that changes how you play.** The Checkpoint and the Edge Case are
   items; a leader-specific move tutor or TM would match the genre.
7. **Distinct towns, each with one unforgettable landmark,** like Cerulean's bike shop or
   Pewter's museum. Menlo comes closest (the Bigram Gym and campus); SoMa → Menlo reuses the
   same street kit (L-6).

**What this stage does better than the real thing:**

- The gym puzzles **are** the lecture's idea in physical form. The bigram floor uses a real
  count table, and its pits are makemore's infinite-loss moment. No commercial monster game
  teaches anything this real.
- The villain is likeable and sincere, and the arc's argument is carried by a doubting
  engineer, with honest uncertainty in the characters' mouths ("Or in ten years. Or later.
  Nobody actually knows.").
- Each badge unlocks a field skill that is taught on the spot, on a set built for it.
- NPC density and jokes are far above the genre's average: Name-O-Matic really samples, and
  the Wall of Names keeps your rolls.
- The Notebook turns the curriculum into a collectible.

---

## 8. TOP 15 CHANGES (in order of impact on quality)

| # | Change | Size | Refs |
|---|---|---|---|
| 1 | Rebuild gym 1 so the player *does* backprop: hide G's until walked back from OUT, show each wire's pull in room 3, use two inputs and a nudge budget in the last room, minimise LOSS = OUT² so the lobby's rule is always true. | M | T-1, T-3, T-5, T-9 |
| 2 | Make Shannon's table a real bigram: per-battle counts, sampled replies, the counts shown in the overlay (moved off the HP box). | M | T-2, A-3 |
| 3 | Show the acceleration beat in play: the second Overfit mon is "retrained on your battle" and comes back stronger; route posters tick up a version number; delete the narrator moral. | S–M | S-1, W-6 |
| 4 | Clear the real-people and company risks: rename Admin Goodhart; decide on Benchmark Corp's name or location vs Meta/Zuckerberg and the real Benchmark firm; retire Yilong's "related to" gag. | S (lead decision) | S-3, S-4, S-5 |
| 5 | Redesign the sampling room around visible odds and a temperature choice; drop the per-letter re-roll. | M | T-4 |
| 6 | Re-lay the Caltrain Line: bends, a BACKPROP ledge maze, optional pockets, hidden items, real rails. | M | L-1, L-7, A-10 |
| 7 | Add a short Overfit set piece (underpass or closed station interior) as the between-gyms dungeon. | L | L-2 |
| 8 | Fix the white-out line at non-SoMa Model Centers (Mom's line plays in Menlo). | S | W-1 |
| 9 | Make Rumelhart's fight about descent: a visible LOSS meter on the banner, and the player can bump it back up. | M | T-6, A-9 |
| 10 | Rewrite Notebook BUILD p.1 and p.2 and SAFETY p.3 and p.4 to the lectures (chain rule, sums and products, loss = summed surprise, NN learns the same table; hedged acceleration). | S | T-7, T-8, S-8 |
| 11 | Stop the villains mocking AI-for-AI-safety; aim the satire at "safety after launch". | S | S-2 |
| 12 | Make gym 2's last room a real "aha" (cheapest smoothed path off the straight line; re-plan after smoothing). | S | T-5 |
| 13 | Give each gym its own battle background and set dressing (felt and letters for gym 2; wires for gym 1); real dice and lever props; a distinct Norm. | M | A-2, A-7, A-8, L-3, L-4 |
| 14 | Thin the "tutorial route": three tutor trainers, five character trainers; make post-battle lines conditional on what the player actually did. | S | W-3, W-4, W-5 |
| 15 | Give the tour one interactive "unseen test" moment with Proxy, and keep Palo Alto's reveal intact (soften Tess's certainty). | S | S-6, S-7, A-6 |

---

## Counts

- **P0: 0.** Nothing blocks play in my sessions. Both autopilot crashes followed lost battles
  (FIX-S2), and the "no path from 6,5" after a white-out is harness-side: I walked out of
  `menlo_center` from (6,5) by hand.
- **P1: 15.** T-1, T-2, T-3, T-4, T-5, T-6, S-1, S-2, S-3, S-4, S-5, W-1, L-1, L-2, G-1.
- **P2: 31. P3: 12** (G-4 counted as P3; G-3 and G-5 are "works" notes).

## Screenshot index (`docs/reviews/stage2/`)

| file | shows |
|---|---|
| `01_gym1_r2_guide_rule_backfires.png` | following the lobby rule takes OUT from −6 to −8 |
| `02_gym1_r3_sum_precomputed.png` | room 3 cold: IN already shows G-1, per-path pulls invisible, "CONS" overflow |
| `03_shannon_table_deterministic.png` | the fixed move→reply table, covering the enemy HP box |
| `04_gym2_dice_slot_machine.png` | room 2: the die sampled "By"; no odds on the floor |
| `05_gym2_bust_28_of_22.png` | impossible-pair bust shown as 28/22 |
| `06_caltrain_overfit_narration.png` | narrator moral after the Overfit fight |
| `07_caltrain_corridor_map.png` | the straight-corridor route (map preview, top half) |
| `08_tour_proxy_hidden.png` | Proxy's reveal hidden behind the player |
| `09_gym2_chips_1x.png` | cost chips at true 1x |
| `10_notebook_gradients.png` | Notebook BUILD p.1 as shipped |
