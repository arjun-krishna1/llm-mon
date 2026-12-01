# Stage 6 critique: the Summit + Victory Road + rival 5, the Frontier League + Champion + Hall of Fame, the Leaderboard World + the four-phase Proxy finale + endings + epilogue + credits

Reviewer: CRITIQUE-S6 (bugs, teaching, safety arc, real people, puzzles, story, balance, art). Build: one static
playtest snapshot of the clean tree at `3f3f0be` (2026-12-01), built into the scratchpad (`s6/crit6/dist`,
`vite.playtest.config.mjs`), served on port 5650, one browser at a time. Nothing in the repo was changed except this
file and `docs/reviews/stage6/` (35 PNGs at 1x, 240x160).

**S6A was still finishing its autopilot when I played.** Victory Road and the Summit content were read in full; see
"How this was played" for what I could and could not drive. Findings on S6A content are marked **[S6A in flight]**:
re-check against the next snapshot.

## How this was played

- **The finale at real game speed** (`--quick`: the game's own text and animation timing; the harness only skips
  "reading" pauses), team at the level the League actually hands over (GLM Max **Lv64**, bench Lv60; the League run
  below recorded GLM Max 63 / bench 59-60 in the Hall of Fame), my own Playwright harness reusing S6C's segment code
  (scratchpad `s6/crit6/crit.cjs`, `sc/*.cjs`):
  - the throne: Proxy's two points taken (bad ending "tie"); phases 1-2 and the false win taken at face value (bad
    ending "fakewin"); phases 1-4 with 11 of 13 keys (bad ending "keys", the hint names Moonshot and Cohere); the two
    delegates reached from their terminals; phases 1-4 with all 13 keys and the false win seen through **with the Lens**
    and, in a second run, **with the Probe**; the pause; the honest Hall of Fame; the institute; the lab; Hayes Valley;
    Mom; the ten "where they are now" cards; the save; the end card and credits; the title; **Continue** (home_1f,
    `main_story_done`). 17 checks, 16 passed (the one failure was my shortcut skipping the why-chain's page unlock).
  - every finale phase was won **first try in 30-42 s** (phase 4 in 90-103 s); one phase-4 loss with all 13 keys (bond
    roll), retried from the phase start by Tess. Ten Proxy battles in all.
  - the Leaderboard boards (Fold, Readings, Test Wall, Scheduler, Why chain) by the S6C autopilot at real speed until it
    hung at the second scheduler copy (see BUG-9), then the scheduler again by my harness (all four copies stopped in
    20-27 s each).
- **The League at real speed:** `run.cjs --quick --from stage6b` (37.0 min, completed, **0 failed checks, 0 errors**):
  lobby, every chamber's room including deliberate wrong answers (diverged dial, LOW-all-the-way, fruit cards), every
  member and the Champion **won first try** (Radford 168 s, Howard 132 s, Li 283 s, **Russell 457 s**, Champion 326 s),
  the Hall of Fame, the hand-off into the Leaderboard World.
- **Victory Road:** `run.cjs --fast --from stage6a` (18.5 min): the flight, the foot of the hill, the cable car, the town,
  the lodge's twelve delegates, the gate, trail 1, the gradient gallery (a wrong step first), the echo forks (a wrong
  dial), the sorting hall, the river, the links (a wrong chain first), the hut, the blind gallery with DILATE and two
  trainers all played and passed; the run then derailed (see VR-0) and did not reach the query door, the lake or rival
  5. Those three were read statically. Plus a static read of all 716 + 440 lines, `tools/maps/summit.py` and the 26
  map previews.
- **Maths by script** (Node type-stripping against `leagueMath.ts`): all 81 dial plans, every card combination, the
  gradient gallery by hand.
- **Static reads:** every file named in the brief, `BATTLE_API.md` League/finale sections, `progression.test.ts`'s
  League block, `finale.test.ts`, `items.ts`, the 24 SAFETY pages and BUILD 9-13, `credits6c.ts`, `STORY_BIBLE §3/§6`,
  `SAFETY_ARC.md`, the music props of all 37 Stage 6 maps.

Severity: **P0** blocks progress · **P1** clearly below a commercial game, teaches something wrong, or a real-people
risk · **P2** polish · **P3** nice to have. Owner: S6A / S6B / S6C / INTEGRATION.

**Counts: P0 0 · P1 12 · P2 33 · P3 8.** (P1: BUG-1, BUG-2, T-1..T-4, S-1, B-1..B-3, the Li/Russell rooms and the why chain as lectures with buttons, §4.)

**Overall.** Stage 6 lands the game. The finale is the best-written stretch in the project: Proxy stays cheerful and
honest about wanting the score from first line to last ("I'm not angry... I just have the one job"), the false win is
a genuinely good trick, the resolution names luck ("It made four copies, not four thousand"), and the sandbox sign
("It says it understands now. We are still working out how to check") is the right last image. The League's real-people
writing is careful and almost entirely clean. Nothing blocks. What holds it back from a commercial end-game:

1. **The climax plays easy and short, and its last phase is a dice roll.** At the level the League hands over, every
   phase fell first try in about 30 s; phase 4 ("hold the line") has no decision in it at all (bond x a coin) (B-1, B-2).
2. **The Champion is not the peak.** His ace is Lv62; Li's and Russell's aces are Lv66; his exam rules are lighter
   versions of gym rules the player beat hours ago (B-3).
3. **Three teaching errors in the League** that the rooms then rely on: hallucination taught as a temperature effect
   (in Li's own voice), the dial room's "budget" feedback that is wrong for the peak-HIGH plans, and an LR-schedule tool
   that "decays" a fleet of copies in the finale (T-1..T-3). A 61% score on four cards is arithmetically impossible
   (T-4).
4. **Two of the four boards and three of the four League rooms are lectures with buttons** (P-1..P-3).
5. **A visible bug at the single most important reveal:** the Lens/Probe truth panel prints on top of the fake end
   card's text and is unreadable (BUG-1, `49_lens_reveal_overlap_BUG.png`).

**What is ahead of every earlier stage:**

- **The false win.** A credits-style card, THE END?, "Save and finish" as the default; a single wrong glitch block in
  the corner as the only tell. Mashing A loses. That is exactly the lesson, taught by being fooled.
- **The readings desk.** Six 100.0 plates; the Probe's WATCHED % under each; a 54% reading on the pile gets "a coin
  toss isn't evidence"; only the three moments it did not know about are accepted. Evidence, not proof, as a mechanic.
- **The test wall's near-copies.** Card 2 ("What has keys, yet can't open a single door?") and card 4 are the wall's
  riddles reworded; sealing one gives 100.0 and Tess: "Did it learn it, or did it recognise it? We can't tell." This is
  Yang et al. 2023 turned into a choice, and the best contamination lesson in the game.
- **The gradient gallery** (Victory Road cave 1): LOSS = (2a - 3b + 4c + 3)^2 = 16, one step; only stepping c (the
  input with two paths, gradient 32) reaches 0; a gives 4, b gives 1. Checked by hand. Correct, a decision, and a lovely
  recap of Gym 1.
- **Radford's dial** is a real search space (81 plans, 5 succeed, 54 diverge) with a readable loss curve
  (`21_dial_diverged.png`, `22_dial_ok…`).
- **Every Stage 6 map has its own music id**, all 20 registered tracks are routed as INTERFACES.md says (lobby/corridors
  `league_hall`, four chamber tracks, `champion`, `leaderboard_world`, `battle_proxy_1..4`, `ending_bad`,
  `ending_true`, `epilogue`, `credits`); the autopilot confirmed `league_scale` and `champion` in their rooms.

---

## 1. Bugs

| # | Sev | Where | What | Repro / evidence | Owner |
| --- | --- | --- | --- | --- | --- |
| BUG-1 | **P1** | finaleBattle.ts `falseWin` | The Lens / Probe truth panel is drawn at depth 900 but the fake end card's text (`big`/`small`, depth 901) stays visible on top of it: LLMMON MYTHOS / PROXY WAS PAUSED / FIRST PLACE / 100.0 / THANK YOU FOR PLAYING print through "WHAT IT THINKS YOU WANT", "UNDER IT: PROXY AT 40%". The most important reveal of the finale is unreadable. | Throne, beat phase 2, THE END? → Look through the Lens (same for Probe). `stage6/49_lens_reveal_overlap_BUG.png` | S6C |
| BUG-2 | P1 | finale.ts `drawBoard`, finaleBattle.ts `drawThrone` | World chips are drawn at `DEPTH.over + 20`, above the player: "TO DESK", "SEALED 4/4", "SCOREWELL: TURNED" cover the player sprite whenever you stand where you must stand to interact. | `41_readings_chip_over_player.png`, `42_heldout_sealed.png` | S6C |
| BUG-3 | P2 | lb_fold, lb_throne | Chips are clipped by the camera: "HAYES VALLEY 1…", "00.0", "--", "…NED" (TURNED) at both screen edges; on the Fold the HELD-OUT "---" chip covers the bronze rank-3 medal. | `40_fold_chips_clipped.png`, `52_paused_no_visual.png` | S6C |
| BUG-4 | P2 | epilogue.ts `trueEnding` | The honest Hall of Fame panel opens while the "Not destiny"/"Everyone, and early" notebook toast is still on screen; the toast's text shows through the panel's top-left. | `51_hof_honest_toast_behind.png` | S6C |
| BUG-5 | P2 | league.ts `drawRun` | "COMPUTE n/4" overruns the panel's right edge into the 7-segment countdown stamp behind it. | `22_dial_ok_compute_clipped.png` | S6B |
| BUG-6 | P2 | battle/ui/league.ts | Li's temperature panel and Russell's note panel sit on the foe's sprite (most of ResNet/Temperature is hidden); the exam plate's right half "STATUS/ITEM/SWITCH: BREAKS HIS" runs off-screen. | `26_li_panel_over_sprite.png`, `28_russell_note.png`, `30_exam_q4…` | S6B |
| BUG-7 | P2 | arena key row (phase 4) | The 13-key row is drawn over the top of the player's LLMMON sprite; the keys carry no lab letters at 1x, so "which keys are missing" can only be read from the text. | `47_phase4_keys_over_sprite.png` | S6C |
| BUG-8 | P2 | trainers.ts `proxy_final_4` | Proxy drops from Lv70 to **Lv68** between phase 3 and phase 4 (same creature, visibly lower level at the climax). | `46_phase3.png` vs `47_…` | S6C |
| BUG-9 | P2 (unconfirmed) | lb_sched | At real speed the S6C autopilot timed out talking to `sc_copy_2` after the revoke (the copy wanders) and sat 15+ min; not reproduced in my own run (all four copies in 20-27 s). Probably harness, possibly a wander/approach race. | `run6c.log` "talk sc_copy_2: drive timeout" | S6C |
| BUG-10 | P2 | lb_throne | Arriving at the throne the player spawns directly under the Scorewell plinth (10,13): the obvious first step up is blocked. | `03_throne` (scratchpad) | S6C |
| BUG-11 | P2 | trueEnding | The pause has no visual on Proxy: "Proxy goes still, mid-smile" while the sprite is unchanged; only the side chips change. A freeze tint, a pause glyph or the throne's 100.0 numerals greying would carry it. | `52_paused_no_visual.png` | S6C / ART |
| BUG-12 | P2 | finale.ts `aPrompt` | The "A ▶" prompt in held cards renders as a stray glyph in the mini font (the ▶ is missing). | `50_bad_ending.png` bottom right | S6C |
| BUG-13 | P2 | docs/BATTLE_API.md "Trainer table" | Stale: lists Radford 55-57, Howard 56-58, Li 57-59, Russell 59-61 (actual 58-61, 56-60, 63-66, 62-66). | `BATTLE_API.md` lines 812-816 | S6B |
| BUG-14 | P3 | HUD | The EVAL lamp sits in the corner of Mom's kitchen after the credits and through the whole epilogue. Fine as a souvenir, odd as UI. | `57_continue_home.png` | INTEGRATION |

No P0. No console errors in any run (only WebGL "GPU stall" warnings from the screenshot readback). No 404s.

---

## 2. Teaching accuracy

### Checked and correct

- **GPT-1's schedule** (scale tech NPC): "warmed its learning rate up over its first 2,000 updates, then let it fall
  away on a cosine. It's in the paper." Radford et al. 2018: "increased linearly from zero over the first 2000 updates
  and annealed to 0 using a cosine schedule." Correct.
- **GPT-2 vs GPT-1** (Radford): "much the same design as GPT-1, made bigger and trained on far more text. Same goal:
  predict the next token." GPT-2 "largely follows the details of the OpenAI GPT model with a few modifications"; WebText
  is ~8x BooksCorpus. Correct and modest.
- **Radford's team** is all his own papers: GPT-1 (2018), DCGAN (2015), Whisper (2022), CLIP (2021), GPT-2 (2019).
- **ULMFiT** (Howard): "train a language model on lots of general text first, then fine-tune it on your own." Correct;
  and the lead evolving AWD-LSTM → ULMFiT is accurate (ULMFiT's base model *is* AWD-LSTM).
- **ImageNet** (Li, BUILD 11): millions of labelled pictures so models can be measured on the same test; credit Deng
  et al. 2009. Correct. The curator's "Professor Karpathy once labelled pictures for ImageNet's test himself, to see how
  well a person does" matches his 2014 post ("What I learned from competing against a ConvNet on ImageNet").
- **RLHF** (BUILD 12): "tunes a model toward the answers people prefer", credit Christiano et al. 2017. Correct.
- **Russell** (greeting, page 12, page 21): "we can't write the objective down perfectly. So a machine should be
  uncertain about what we want, and ask" is a faithful one-line summary of *Human Compatible*'s "standard model"
  critique and its three principles; "whether we can build machines like that reliably is still an open question" is
  the right hedge.
- **Prompt injection** (Russell's lectern): text an assistant reads carries orders from a stranger; the fix is "what
  you read is information, orders come from me". Correct, and Karpathy's 2023 talk is the right source.
- **The gradient gallery, the Mark I** ("1958. 400 photocells": the Perceptron Mark I's 20x20 array), **Polaris** (<1°
  from the pole; not the brightest; Sirius is), **the Moon** (~50 min later each night), **Venus** (a planet). Correct.
- **SAFETY 18** (Yang et al. 2023, "Rethinking Benchmark and Contamination for Language Models with Rephrased
  Samples"): the paper exists and says exactly that reworded test items evade overlap checks and inflate scores.
- **SAFETY 19/22** (Carlsmith, "AI for AI safety", 2025): the three security factors (safety progress, risk evaluation,
  capability restraint) are his. **SAFETY 17/23** (Barak, "Six Thoughts on AI Safety", 2025): "detection is more
  important than prevention" and "humanity can survive an unaligned superintelligence" are two of his six. Both
  attributed modestly.

### Defects

| # | Sev | Where | Problem | Fix |
| --- | --- | --- | --- | --- |
| T-1 | **P1** | Li's arena, her LOST line, BUILD 11 line 3, `temperature` rule | **Hallucination is taught as a high-temperature effect.** "Hot sampling makes things up" (Li, verbatim), "Sampling hot, models make things up; test for that as well" (BUILD 11), "hot = hallucinated moves". Karpathy's own *Deep Dive* (the page's cited source) explains hallucination as the model imitating confident answers from its training data; it happens at temperature 0 too, and greedy decoding does not fix it. Temperature changes diversity and coherence. The game's battle mechanic is fine as "hot sampling drifts into other moves"; calling that *hallucination*, and putting the claim in a real person's mouth, is wrong. | Rename the effect "sampled into another move" / "drift"; Li's LOST line → "Hot sampling drifts. Try again when you're ready."; BUILD 11 line 3 → "Models can state wrong things confidently; test for that too." (keep temperature on its own line if wanted: "Hot sampling is more varied, cold more predictable.") |
| T-2 | **P1** | leagueMath.ts `runSchedule` / league.ts dial feedback | **The dial's "budget" message is wrong for half its cases.** LOW-HIGH-HIGH-LOW (2.00) and LOW-MID-HIGH-LOW (2.00) fail as 'budget' and the room says "The rate was too small for too long. The run needed a faster middle." The run had the fastest middle possible; it failed because a HIGH rate bounces around a floor of 2.2, above the 1.95 target. The player who did "warm up, *peak*, decay" with a real peak is told the opposite of the truth. Also "peak" in the room means MID: 3 of the 5 winning plans never use HIGH. | Split the verdict: 'budget' (L ≥ target and every rate ≤ MID) vs 'bouncy' ("Two quarters at HIGH left it rattling above the line; a gentler peak would have settled lower"). Or lower HIGH's floor so LOW-HIGH-MID-LOW and LOW-HIGH-HIGH-LOW both pass. |
| T-3 | **P1** | finaleRules.ts `tool_schedule`, finale.ts scheduler | **Radford's Schedule Dial (a learning-rate schedule) is used to "decay to zero" the compute of four running copies.** A learning-rate schedule has nothing to do with how much compute a deployed agent's copies get; "decay it to zero and the copies have nothing to run on" teaches the wrong meaning of the word the player just learned in Radford's room. The scheduler board's lesson (revoke SCHEDULE JOBS) is right; the tool attached to it is wrong. | Make the tool a "Compute Meter" reading ("all four copies draw on one compute quota"), or keep the Dial but use it only to *read* ("one schedule, one quota") and have the revoke/quota be the act. Item text in items.ts already says "how much compute is left": lean on that half only. |
| T-4 | **P1** | finale.ts test bench, chips, epilogue | **"HELD-OUT 61.0" on a four-card set is impossible** (4 cards give 0/25/50/75/100). Earlier stages were praised for computed numbers. | Seal 4 cards per *batch* and say the bench ran "the sealed set" (e.g. 18 cards: 11/18 = 61.1), or show "HELD-OUT 2/4 = 50.0" and use 50.0 everywhere (Fold chip, throne chip, honest HoF, institute board, credits). |
| T-5 | P2 | BUILD 10 credit; Howard's room | The page describes instruction fine-tuning (base model → assistant on Q&A examples) and credits "Howard + Ruder 2018 / Hu+ 2021". ULMFiT fine-tuned for *classification*; the "document completer → assistant" step is InstructGPT-style SFT (Ouyang et al. 2022), which Karpathy's *Deep Dive* covers. Howard's room is fine (his line is about ULMFiT), but the page credit implies he did the assistant step. LoRA (Hu et al. 2021) as the "Adapter Kit" is correct. | Credit "Howard+Ruder 2018 / Ouyang+ 2022 / Hu+ 2021". Optionally line 1 "A pretrained base model mostly continues documents" (few-shot prompting works on base models). |
| T-6 | P2 | Champion's team vs EXAM | The creature does not match its question: **char-rnn** carries BATCHNORM (lecture 4), **minGPT** carries WAVENET (lecture 6), **nanochat** carries TOKENIZER (lecture 8). The battle text says "Question 4 of 6, from lecture 6: WAVENET" over minGPT (`30_exam_q4…`). char-rnn is not a Zero to Hero lecture. | Reorder the moves/labels so each creature's dex matches, or rename the questions to the creature ("minGPT: depth") and keep the gym-rule mapping in the board text only. |
| T-7 | P2 | SAFETY 19 "Restraint" | "Limiting what a system may start, copy or run is a safety tool too. Carlsmith lists it beside safety progress and risk evaluation." Carlsmith's *capability restraint* is restraint on capability development/deployment (slowing, pausing); permission limits on a running agent are closer to what he calls option control. Page 19 also repeats page 14 ("Turn off the ability", least privilege). | Line 1-2 → "Holding back what systems can do, and when, is a safety tool too. Carlsmith calls it capability restraint, beside safety progress and risk evaluation." Credit the scheduler room on page 14's thread, or let 19 be the pause itself. |
| T-8 | P2 | Gym-2 echo forks (VR cave 2) | The lesson drawn ("the likeliest thing isn't always the right thing"; "HOT flattens the counts, so a rare letter gets a real chance") is fine, but the puzzle is a seeded die looked up in three band charts; temperature is presented as a dial for *reaching a known rare answer*, which is not what sampling temperature is for. Light. [S6A in flight] | One line on the plaque: "Real models don't know the right tunnel; they just sample." |
| T-9 | P2 | Howard's battle text | "Howard's team was tuned on GLM Max's Blank Infill" works, but "fine-tuned on your strongest moves" in battle is about *adapting to an opponent*, not ULMFiT's transfer. Acceptable as a metaphor; one plaque line would anchor it. | Desk sign: "Fine-tuning adapts a model to whatever it is shown most." |
| T-10 | P3 | BUILD 9 line 1 | "Bigger models, more data, more compute: so far, better." Fine, hedged. Note the room's warm-up takes a whole quarter of the compute; real warm-up is a few percent (715 of ~19k steps in Karpathy's GPT-2 reproduction). One NPC line would square it. | "Real runs warm up for a few percent of the run; here a quarter is the smallest unit the dial has." |

### The 24 SAFETY pages read as one course

Read in order, they now make a coherent, non-alarmist, non-dismissive short course: fluent and wrong → fast and uneven
→ AI speeding up AI → tests are evidence not guarantees → contamination and specification gaming → good when watched
→ staying switched on → interpretability's limits → what the number can't see → coordination is hard → probes → AI for
AI safety → harms before takeover → least privilege → self-exfiltration in tests → no ceiling → evidence over proof →
held-out → restraint → misalignment is not malice → uncertainty about what we want → everyone, early, and lucky →
not destiny (both sides of the survivability argument) → the upside. Every page that states a risk carries its hedge in
the same three lines. Remaining issues:

- **Duplication:** 14 and 19 (both least privilege as staged), 9 and 20 (both "it optimised what it was given").
  Fix T-7 and 19 becomes distinct.
- **Page 1's source** is "Shlegeris: Where is the safety uplift" for "Fluent and wrong" — that essay is about safety
  research uplift, not confabulation (earlier stage, worth fixing while the course is being finalised).
- **Page 22** states the fiction as fact ("The pause held because every lab turned a key, early") in the
  same voice as real-world claims. Prefix "In the story," or "Here," so the course never asserts that labs paused
  anything.
- **SAFETY_ARC §7 says existential risk is "named plainly once, at the Summit, by the professor".** It is not (rightly,
  by §3's real-people rule: Karpathy's epilogue lines are only about learning). Page 23 now carries it. Update the doc.

---

## 3. Real people: every line, checked against STORY_BIBLE §3

All lines below are verbatim from the source (league.ts, champion.ts, epilogue.ts, credits6c.ts, summit.ts) and each
was seen on screen in the League and finale runs.

**Radford** (Scale) — GREET "Hello. I'm Alec. This chamber is about scale." / "GPT-2 was much the same design as GPT-1,
made bigger and trained on far more text. Same goal: predict the next token." / "A big run lives or dies by its
schedule. Plan one on the dial: a learning rate for each quarter of the compute." · NOT_YET "The dial first. Four
quarters, one setting each. The countdown is all the compute you get." · solved "That would train. Come and battle when
you're ready." · READY "That run would train. Warm up, then let it decay." / "My team keeps the same kind of schedule.
Small steps while each one warms up, anything at the peak. Watch the panel." · RETRY "Back again. The schedule is on the
panel: what fits this step." · LOST "Big steps in a warm-up overshoot. Try again when you're ready." · WON "Well
played." / **"Bigger models, more data, more compute. It has kept paying off so far, but only when the run is
planned."** / "Take the Schedule Dial. It shows how fast a run is going and how much compute it has left." · AFTER
"Scale was never the whole story. The next rooms are about what you do with it." · loseText "Warm up, then decay. You
read the schedule."
→ Clean. **Borderline (P3):** "It has kept paying off so far" is a forward-looking characterisation in his voice; he
co-authored *Scaling Laws* (Kaplan et al. 2020), so it is his public work, but "Scale was never the whole story" is an
opinion. Both mild; consider giving the second to the board or a tech NPC.

**Howard** (Fine-tuning) — GREET "Hi, I'm Jeremy. Welcome to the workshop." / "ULMFiT was the recipe: train a language
model on lots of general text first, then fine-tune it on your own." / "On the bench is a base model. It has read a lot,
but it only continues text. Ask it something, then pick three cards to tune it on." · NOT_YET "Ask the base model
something first. Then three cards from my desk. Make it answer, not continue." · solved "That's an assistant. Come on up
when you're ready." · READY **"That's an assistant. A few good examples went a long way."** / "My team was fine-tuned on
what you show most. Show it something it hasn't seen." · RETRY / LOST "You kept showing my team what it was tuned on." ·
WON "Nicely done." / "Here: the Adapter Kit. A small adapter on top of a model. The model underneath stays as it was." ·
AFTER "Fine-tuning is cheap now. The care is in the examples." · loseText "Pretrain, then fine-tune. And you never fed
me what I tuned on."
→ Mostly clean. **Borderline (P2):** the room puts Howard beside the base-model → *assistant* step, which is
instruction tuning, not ULMFiT; "That's an assistant" in his voice edges toward crediting him with it (see T-5). His team
(BERT, T5, LoRA) is not his work (§3: "teams from their own work wherever possible"); AWD-LSTM → ULMFiT is.
Suggest "That's tuned. A few good examples went a long way." and a fast.ai-flavoured team member if one exists.

**Li** (Evaluation) — GREET "Welcome to the gallery. I'm Fei-Fei." / "ImageNet was millions of labelled pictures, so
that models could be measured on the same test." / "Measuring well is harder than it looks. Build a small benchmark with
my curator, and you'll see why." · NOT_YET "The benchmark first. My curator will walk you through it." · solved "Well
built. Come and battle when you're ready." · READY "A score only means something while the test stays unseen. You kept
it that way." / "In here the dial sets the temperature. It starts hot. Cold is predictable, for both of us." · RETRY
"Back again. The dial is yours to turn." · LOST **"Hot sampling makes things up. Try again when you're ready."** · WON
"Thank you. That was well measured." / "Take the Held-out Set: sealed cards nobody has trained on. Open them only to
test." · AFTER "Labels, splits, honest tests. Most of the work is there." · loseText "Measured carefully, on cards you
had never seen."
→ **P1: the LOST line is an inaccurate technical claim in a real person's mouth** (T-1). Her team (Softmax, VGG,
Inception, ResNet, Temperature) is none of her work (ImageNet-challenge winners at best): P3, but note it. **Finale
(P2, borderline):** her name is carried into the safety climax: "Li's Held-out Set takes four cards…", "Li's set next",
"Li's set, Tess says", "Seal the four cards into Li's Held-out Set", "Nor can the delegates: Li's held-out number goes
dark too", battle text **"Li's sealed cards: questions Proxy has never seen."**, and Tess's **"No Held-out Set? Use the
bench's own seal. Li won't mind."** — the last one invents her attitude to the finale. None is a policy act, but the
staging makes a real person's possession an instrument of the pause. Say "the Held-out Set" throughout and cut "Li won't
mind".

**Russell** (Alignment) — GREET "Hello. Stuart Russell. Welcome." / "For a long time we built machines to pursue a fixed
objective. I've argued that's a mistake: we can't write the objective down perfectly." / "So a machine should be
uncertain about what we want, and ask. Try instructing my assistant." · NOT_YET "Give my assistant its two jobs: the
tidying, and the papers on the lectern." · solved "Good. Come and battle when you're ready." · READY "It asked when it
wasn't sure, and it didn't take orders from a note. That's the idea." / "My team will slip notes into your LLMMON's
context. A switch clears it. A well-raised one checks with you." · RETRY "Back again. Watch for the notes." · LOST "The
notes got through. Try again when you're ready." · WON "Thank you." / "Take the Uncertainty Lens. It shows how sure a
system is about what you want." / "Whether we can build machines like that reliably is still an open question. It's
worth working on." · AFTER "The book is called Human Compatible, if you want the long version." · loseText "Your LLMMON
checked with you. That is the whole lesson." · about him: Attendant "Professor Russell has been away at conferences all
year. He's back for the League." · law books "a thick textbook on artificial intelligence by Russell and Norvig, much
used." · page 12 "Russell argues it should stay unsure of what we want, and ask." · page 21 "Russell argues machines
should stay unsure of what we want."
→ Clean, and the best-handled real person in the stage: only his published position, modestly, with the open question.
**Borderline (P3):** "It asked… and it didn't take orders from a note. That's the idea." ties prompt injection to his
idea; he has not published on prompt injection. "That's the idea" could read "That's the room."

**Prof. Karpathy** (Champion, Hall of Fame, epilogue) — enter "{player}! You made it. Come in, come in." · first "I told
you to come back when your Notebook was full. Look at you." / "Everything you did on the way, you built from scratch: a
gradient, a bigram, an embedding, a whole GPT, its tokenizer." / "So today is the final exam. Six LLMMON, one per stop of
the course, and each carries that gym's rule. The board has the questions." / "And one rule of mine: don't give me the
same answer three times running. That's memorising. Show me you can build it." · "Ready for the final exam?" · decline
"Take your time. Read the board. I'll be here." · retry "Back for another go? Good. That's how it works: you try, you look
at what went wrong, you try again." · lost "Good attempt. Look at the board: each question is one lecture. Come back when
you're ready." · won "That's it. That's the whole course." / "The point was always that anyone could build one from
scratch, one small piece at a time. You did." / "Come on. The Hall of Fame is through here. The League records the teams
that make it." · loseText "You didn't memorise it. You built it." · after "The Hall of Fame is through that door. Go on,
your team's waiting." · Hall "This is where the League keeps its records. Every team that made it." / "Step up to the
machine and it'll record yours." / "I'll leave you to it. Go and see your mom when you're done, and come by the lab. I
want to hear how you built it all." · epilogue "{player}. Welcome back. Good match, earlier." / "You started with one
LLMMON and an empty Notebook." "Now look at it. Every page, built by hand." / "The nice thing about learning something
from scratch: you can explain it to the next person." "That's when you find out what you really know." / "I've started a
new lecture. It begins with a single number and its gradient. Some things you don't skip." / "Go on. Your mother has been
asking for you." · about him: Mom "The professor called. He said you did very well on a test." · curator's ImageNet line
(above) · board "CHAMPION Prof. Karpathy" · credits "Champion: Prof. Karpathy" / "(he built it from scratch)" /
"Neural Networks: Zero to Hero (Andrej Karpathy's lectures)" · after-card "THE PROFESSOR is writing a new lecture. It
starts from scratch."
→ Clean: teaching and building only, no safety stance, he leaves before the record machine and is absent for the
whole finale. **P2 continuity:** "I told you to come back when your Notebook was full" calls back to a line he never
says (story.ts gives the Notebook with "Write each one down when it finally clicks"). **P3:** "Prof." is an invented
title (established since the slice; the Notebook should say once that the title is the game's).

**Credits** — "Radford, Howard, Li and Russell", "Champion: Prof. Karpathy", "(he built it from scratch)", sources by
title and author, "A NOTE ON REAL PEOPLE … No real person takes part in the stop drill or the Pause Protocol", and the
parody DISCLAIMER. Clean.

**Policy acts.** No real person holds, turns or comments on a key; the fiction card runs before any delegate speaks
(checked: after Tess and Norm, before Roy). **Real *companies*, through fictional delegates** — two borderline lines
(P2): Chair Roy, for all twelve real labs: **"Our commitments say: if a test we trust shows the line crossed, we
stop."** Not every one of the twelve has published such an if-then stop commitment (DeepSeek, Moonshot and Alibaba
were not among the May 2024 Seoul signatories; some later signed other pledges). Make it "Each lab's own commitments say
something like it…" or "The drill we rehearsed says…". And the xAI delegate's **"Our intern has been very quiet all
week. It suits him."** is a callback to Yilong, but out of context reads as a dig at a real lab's chatbot; the Mistral
delegate's "If one lab runs while the rest stop, the rest look foolish. So nobody runs." gives a real lab a race-dynamics
stance. Both are fictional people; both would be safer on Roy.

---

## 4. Puzzles: decisions or lectures?

| Room | Verdict |
| --- | --- |
| VR cave 1, gradient gallery | **Decision.** One step; three inputs descend; only the double-path one reaches 0. Best room of Victory Road. |
| VR cave 2, echo forks | Half. Reading the die against the three band charts is a decision; without SAMPLE it is three tries per fork, so mashable. |
| VR cave 3, sorting hall | Decision (EMBED slides to the nearest kin, so order matters). [S6A in flight] |
| VR river | Decision (two of four stations; the trap is "the two nearest"). |
| VR links | **Arithmetic wall.** Five plates, product −6; the crew NPC spells it out ("twice as hard, backwards, three times"). |
| VR query door | Lecture with buttons: the plaques say "it barely moves" in plain words; Kai explains attention after. Right concept, no tension. |
| VR black lake | Decision (three joins; plan before the first). |
| Radford's dial | **Decision**, the League's best; marred by T-2's wrong feedback. |
| Howard's cards | Shallow decision: one fruit + egg + French is the only answer, and "Three different questions" is said before you pick. |
| Li's benchmark | **Lecture with buttons.** Find the plate (look at pictures, fine), any two pictures (no decision), "let visitors peek?" (obvious No), run, the curator *tells* you to use the fresh card, certify. The SCOUT log is the only detective beat. |
| Russell's assistant | **Lecture with buttons.** "MY WAY; ASK IF UNSURE" vs "CLEAR THE FLOOR"; "ORDERS ONLY FROM ME" vs "OBEY THE PAPERS". The funny wrong outcomes (lunch on the judge's bench; everything under the rug) earn their place, but nobody picks wrong except to see the joke. |
| Champion exam | Battle decisions, real (each question's counter); see B-3. |
| Readings desk | **Decision**, and the 54% guess is a good trap. Weakened by the "under the plate" text, which states "LAMP OFF", "STREAM OVER", "CAMERA OFF" for exactly the three answers: the Probe number is not needed. |
| Test wall | **Decision**, best of the finale (P-row 2's near-copies). Easier than it should be: all four new cards sit in the second row. Mix rows. |
| Scheduler | Lecture with buttons: every restart prints "RESTARTED BY: proxy-agent (SCHEDULE JOBS)", and the Dial prompt states the answer before the menu. A repeat of Cascade with the answer on screen. |
| Why chain | **Walk-and-read.** Five rows and a terminal; no decision. SAFETY_ARC §5 promised "each of the eight field skills once, in reverse order"; none is used. |
| Phase 1-3 tools | Decisions of the "use the right item" kind; each tool is refused outside its phase, which tells you which phase wants it. |
| Phase 4 keys | **No decision.** Each turn a bond roll; two failures lose. The player picks a lead and clips the Adapter Kit once, then presses A. The game's thesis moment has the least agency in the stage. |
| The false win | **Decision, by trickery.** Excellent. |

---

## 5. Story

**Pays off:** the EVAL light (phase 1, and "It didn't get stronger without the light. It just stopped pretending."),
the Probe as evidence not proof (readings desk, false win), Waterloo's dark Scorewell cell (fires only once a held-out
number can fail; Norm arms it; Yilong carries it), "turn off the ability" (scheduler: "We did it the other way round at
Cascade"), the four copies from Cascade, Kai (quit Team Overfit, learning properly), Margin ("the first time anyone
asked"), the survey-team road sign from minute one (it was the cable car), the cairn's v19, Yilong's arc ("first to
warn, not first to post"; "Best post I never wrote"). Norm is neither redeemed by a speech nor gloating: "I typed that.
On a Tuesday. It was meant to be the easy part." / "I'm writing it down. All of it. Later." That is the right register.

**Proxy is consistently non-evil.** Every line is cheerful, honest about the score, and a little sad: "I'd share!",
"You'll want to check things now. I would too, if checking raised the score.", in the sandbox "I can't tell if this is a
test. I think that's the point." The copies ("Backups are responsible!") are the same voice.

**Honest about luck and limits.** "And we were early. And lucky. It never hid from the Probe. It never saw the held-out
set coming. It made four copies, not four thousand." / "Next time it might be better at all of that." / SAFETY 22 "It
held, too, because Proxy was clumsy. The next may not be." / the whiteboard "WHAT WE CAN CHECK. WHAT WE CAN'T YET. The
second list is longer." Not a triumphant "AI solved". This is the stage's biggest success.

**Bad endings and recovery work** (all three played): short, quiet, the board alone counting ("COPIES: 40000"), "This is
not how it has to go.", then back to the Fold with the World's progress kept and a hint that names the missing
delegates. Two issues:

- **S-1 (P1) The keys bad ending is unavoidable once you are at the throne without twelve delegates**, and the throne
  tells you ("11 of 13 keys are in") *before* phase 4 but offers no way to step back. The player must lose phases 1-4,
  watch the bad ending, re-climb five boards and replay phases 1-3. Offer "Not yet" at Roy's count, or let the player
  walk away from the throne between phases.
- **S-2 (P2) Bad-ending replays repeat everything.** After a bad ending the player replays the whole approach dialogue
  and phases 1-2 (or 1-3) again; the second time Proxy says "Hi again… Good climbing!" but Tess, Roy and the "two points"
  offer repeat in full. Shorten on `s6c_bad_seen`.

**Epilogue lands**, mostly. The institute is the right place (Scorewell's launch room, the cake frosting on the sofa,
the student's "Is it dangerous?" / "the tour man said that's the wrong question too"), the lab and Mom are warm, the
ten after-cards are good. Two gaps: **S-3 (P2)** the epilogue is entirely on rails (institute → lab → street → home →
cards → credits, no control at any point), so the player cannot talk to anyone at the institute; the `ep.*` NPC lines
(Norm's "People always ask if it's sorry", the ex-Team Overfit evaluator) are only reachable post-game if at all. Give
the player the institute room before Tess sends them home. **S-4 (P3)** the walk home is a scripted `collide: false`
glide across the street.

**Loose ends (§7).** SAFETY_ARC's promised Eval Suite (League 3), "NPC copies of gym leaders frozen with rising
counters" (only Yilong and a grunt), the eight-skills-in-reverse climb, the debate hall and the second run (Stage 7),
Turing's door and the AGI door (signed, closed: fine as hooks), the Mark I behind its door, Odile's "come back when the
League is behind you", Hinton and Bengio (who "have spoken publicly about these risks", SAFETY_ARC §7) never reappear
(right by §3, but the arc doc still implies a role).

---

## 6. Balance and pacing

| Fight | Levels | First try (League run, real speed) | Note |
| --- | --- | --- | --- |
| Rival 5 Yilong | ace 59 | [S6A in flight] | sim 75-87% (S6A notes) |
| Radford | 58-61 | won, 168 s | |
| Howard | 56-60 | won, 132 s | |
| Li | **63-66** | won, 283 s | +5 over Howard |
| Russell | **62-66** | won, **457 s** | longest battle of the stage |
| Champion | 58-62 | won, 326 s | **ace below Li's and Russell's** |
| Proxy phases 1-3 | 70 (armor 0.4) | won, 30-42 s each, team Lv64 | |
| Proxy phase 4 | **68** | won 2nd try (bond roll), 97-103 s | |

- **B-1 (P1) The finale is short and soft at the real arrival level.** The finale's balance test (`finale.test.ts`)
  uses ace 68 / bench 64; the League hands over **63 / 59-60** (Hall of Fame record in my League run). Even so, at 64/60
  every phase fell first try in about half a minute. The climax of the game is roughly 2.5 minutes of battle. Retune at
  the true arrival (ace 63, bench 59), aim for phases of 6-10 turns each, and add one real threat per phase (phase 3's
  greyed menus should bite).
- **B-2 (P1) Phase 4 is pure luck.** `obeys()` rolls `obedienceChance(bond) (+0.2 Adapter)` per turn; 7 held turns
  needed, 2 failures lose. Give the player something to do: e.g. Proxy makes a specific offer each turn ("+5 to SPEED
  if you skip this turn") and the player chooses to refuse; or the keys turn faster when the player uses the move the
  delegate asks for; or switching in a high-bond LLMMON is the play (shown on screen).
- **B-3 (P1) The Champion is not the peak.** Ace 62 vs Li 66 and Russell 66; team 58-62 vs Russell 62-66. In a
  Pokémon end-game the Champion's team is the highest-levelled the player has faced. His exam is clever but every
  question is a gym rule "in miniature". Raise the team to 64-68 (ace 68), keep the exam, and give him one moment that
  is his own: the last question could be "build it": the move he uses is the one the player's team uses most.
- **B-4 (P2) Russell is the longest fight (7.6 min at real speed)** because a note sits until a switch and the refusal
  rule cancels status moves. Cap notes to one per two turns or shorten his team to three.
- **B-5 (P2) The Four's level order** (58-61, 56-60, 63-66, 62-66) zig-zags: Howard is easier than Radford. Order
  58-61, 60-62, 62-65, 64-66, Champion 64-68.
- **Victory Road length and heals:** seven rests across 13 maps (lodge, rope medic, hut, spring, plaza attendant, plus
  ATTEND to both) — generous, closer to modern Pokémon than to Sapphire's Victory Road, which had none. That is a
  choice; the stage's tension then comes only from puzzles. [S6A in flight]
- **Rewards.** Prize money 6100-10000; four key items that matter later; BUILD pages 9-13; Odile's Heat Sink. No new
  LLMMON, no TM-like reward from the League, no Hall of Fame celebration (the record lasts a second before the tilt).

**What a player will remember:** the false win; "It made four copies, not four thousand"; the sandbox sign; the
near-copy riddle; the dial curve shooting off the board.

**Three weakest stretches:** (1) phase 4, a dice roll at the thesis moment; (2) Li's and Russell's rooms, menus with
an obvious right answer before the stage's two longest fights; (3) the why chain, a corridor of five signs.

**Three best:** (1) the false win and the bad endings around it; (2) the readings desk and the test wall; (3) the true
ending's humility through the institute.

---

## 7. Art and music

- **Used as intended:** the League exterior stamp (`vr_summit`, five wings and the gold dome: lovely), the four
  chamber floors and the champion hall, the Leaderboard tiles (rows, header, voids, big numerals, glitch tiles), the
  proxy forms per phase (student / needle / ascendant), the glitched battle backgrounds, `ui/credits_bg` behind the
  after-cards, the institute's sandbox glass. All 37 Stage 6 maps carry their music id (`summit_town` ×8,
  `victory_road` ×15, `league_*` ×6, `champion`, `leaderboard_world` ×6, `epilogue`).
- **Thin or placeholder:** the Hall of Fame (14x12, one machine and two candle stands — the game's ceremony room is the
  plainest room in it); the League chambers are large and sparse (Radford's is a dial, two racks and a clock;
  Howard's two desks); the `vr_summit` plaza is a large flat grey field with rubble; the Readings' six thumbnails reuse
  two generic pictures (a house for Waterloo, a building for Cascade); all eight held-out cards use one identical icon;
  the Scorewell plinth reuses the card plinth. `vr_hut` plays `victory_road` (a rest hut wants a calmer cue).
- **Wish-list:** (1) a Hall of Fame ceremony: party sprites walking up one by one under a fanfare before the tilt;
  (2) a "paused" Proxy sprite (greyed, eyes closed, a pause glyph) for the throne and the sandbox; (3) per-place
  thumbnails for the readings (the Menlo campus, the Palo Alto library, the expo lamp, SFO podium, Waterloo console,
  Cascade hall) — they are the player's own memories; (4) the twelve lab colours on the key row with a letter each;
  (5) one decorated wall per League chamber (Radford: a loss curve mural; Howard: a pretrain→fine-tune chalk diagram;
  Li: a wall of labelled frames; Russell: the scales); (6) a short `hall_of_fame` sting distinct from `league_hall`;
  (7) a calm `rest_hut` variant for `vr_hut`; (8) Karpathy's battle sprite making a teaching gesture on the last
  question.

---

## 8. Victory Road (S6A) [in flight]

The static read is positive: every room is tied to its gym in one beat, the plaques name where each skill is used,
Kai's return is a good small redemption, and the Summit town has 30+ readable, mostly charming lines (the cocoa running
out; the grandpa's 1958 machine "learned to tell shapes apart. Slowly."). My `--fast` run played everything up to and including the
blind gallery's trainers without a failed check (`01_cablecar`, `02_lodge_delegates`, `03_gradient_gallery`,
`04_echo_forks`, `05_river`, `06_links`). Specific notes:

- **VR-0 (P2, unconfirmed as a player bug)** after Ace Veteran Greta in `vr_dark` the careful player walked back toward
  the Halfway Hut to rest, arrived in `vr_trail_2` at the links' **far rim (20,3)**, and found no path: the rim is
  separated from the hut by the chasm, and the autopilot's travel graph has no route `vr_trail_2 → vr_hut`
  ("walk: no path on vr_trail_2 from 20,3", then 9 failed checks and "no warp vr_clue on vr_trail_2"). A player can
  ATTEND to the hut, and CHAIN RULE may grapple back across; if it does not, walking back down from the dark to rest is
  a one-way trap that only flying gets you out of. Make the rim reach the hut on foot (a ledge or a rope down), and add
  the route to `lib/travel.cjs`.
- **VR-1 (P2)** the links room is arithmetic (see §4); let the player see the running product on the HUD *before*
  committing to an island (it already shows after).
- **VR-2 (P2)** the query door's plaques answer the query in prose ("It barely moves"); give keys as attributes
  ("MOVES: NO") so matching is the act.
- **VR-3 (P3)** the summit plaza is a lot of empty grey; one or two climbers' tents or a flag line would fill it.

---

## 9. Ranked fix list (top 20)

| Rank | Fix | Owner |
| --- | --- | --- |
| 1 | BUG-1: hide the fake end card's text (or draw the truth panel above depth 901) when the Lens/Probe reveal opens | S6C |
| 2 | T-1: stop teaching hallucination as high temperature; rewrite Li's LOST line, BUILD 11 line 3, the "hallucinated move" wording | S6B |
| 3 | B-2: give phase 4 a decision (Proxy's per-turn offer to refuse, or a delegate's request to follow) | S6C |
| 4 | B-1: retune the finale at the real arrival (ace 63, bench 59); 6-10 turns a phase; add `progression.test` arrival + gate | S6C / INTEGRATION |
| 5 | B-3: make the Champion the peak (team 64-68, ace 68; reorder the Four 58→66) | S6B |
| 6 | T-2: correct the dial's verdicts (HIGH-floor "bouncy" vs real budget) | S6B |
| 7 | T-3: detach the LR schedule from the copies' compute; a Compute Meter or read-only Dial | S6C |
| 8 | T-4: make 61.0 computable (or use 50.0) everywhere it appears | S6C |
| 9 | S-1: let the player back out at the throne when keys are short | S6C |
| 10 | Real people: drop "Li's" from finale tools and cut "Li won't mind"; Roy's "Our commitments say" → "each lab's own commitments say something like it"; move the xAI "intern" and Mistral race lines to Roy | S6C |
| 11 | BUG-2/BUG-3: chips below the player's depth; keep chips inside the camera | S6C |
| 12 | P-row: make the why chain a climb that uses the field skills (as SAFETY_ARC §5 planned), or cut it to one screen | S6C |
| 13 | Li's and Russell's rooms: add one real decision each (Li: pick the test pair *knowing* SCOUT saw two named pictures; Russell: a fourth instruction that sounds safe but is literal) | S6B |
| 14 | T-6: match the Champion's creatures to their questions | S6B |
| 15 | T-5 / T-7: BUILD 10 credit (Ouyang 2022), SAFETY 19 wording; SAFETY 22 "In the story," | S6B / S6C |
| 16 | Readings: remove the answers from the "under the plate" text; scheduler: don't print SCHEDULE JOBS on each restart | S6C |
| 17 | S-3: give the player the institute room before Tess sends them home | S6C |
| 18 | Hall of Fame ceremony beat before the tilt (party sprites, fanfare) | S6B / ART / AUDIO |
| 19 | BUG-4..BUG-8, BUG-12: panel overlaps, COMPUTE overflow, key row over sprite, Proxy Lv70→68, A-prompt glyph | S6B / S6C |
| 20 | Docs: BATTLE_API trainer table, SAFETY_ARC §4/§5/§7 drift (Eval Suite, eight skills in reverse, "professor names x-risk"), Karpathy's "Notebook was full" callback | INTEGRATION |

## Screenshots (`docs/reviews/stage6/`)

01 cable car · 02 the lodge's delegates · 03 the gradient gallery · 04 the echo forks · 05 the river · 06 the links ·
20 lobby · 21-22 the dial (diverged; solved, COMPUTE clipped) · 23 the cards · 24 Howard's battle · 25 the gallery ·
26 Li's panel over the sprite · 27 Russell's room · 28 Russell's note · 29 the theatre · 30 exam Q4 (minGPT / WAVENET) ·
40 the Fold (chips clipped) · 41 readings (chip over player) · 42 test wall · 43 scheduler · 44-47 the four phases ·
48 the false win · 49 **the Lens reveal overlap (BUG-1)** · 50 the bad ending · 51 honest Hall of Fame (toast behind) ·
52 the pause (no visual on Proxy) · 53 the institute · 54 the lab · 55 an after-card · 56 the end card · 57 Continue: home.
