# Stage 4 critique: the flight, Toronto + Backprop Dojo, Highway 401 + relay station, Waterloo + Wave Tower, the pause meeting, LeNet, the Act 2 ending

Reviewer: CRITIQUE-S4 (design, teaching, safety-arc, real-people and art pass). Build: one static playtest
snapshot of the working tree at `2a0e364` (2026-11-30, `vite.playtest.config.mjs`, audio probe on), built once
into the scratchpad and served on ports 5471–5473. Every file reference below is to that snapshot. Nothing in
the repo was changed except this file and `docs/reviews/stage4/`.

## How this was played

- **Autopilot, `--fast`, three debug starts.**
  - `--from stage4a` finished in 14.1 min with 0 failed checks: arrival, the first evening, Yilong at the
    rink, the transit desk, every kata with one deliberate wrong attempt, the gauntlet, Hinton, CHAIN RULE.
  - `--from stage4b` ran 10.7 min. It **lost first try to Grad Student Oskar's CNN Lv33 on the tower's 3F**,
    solved every floor including B1 hard mode, then crashed walking back across the solved 5F to fight
    van den Oord (`walkTo: too many attempts`; see BUG-5). The leader fight was therefore simulated (below).
  - `--from stage4c` finished in 12.7 min with 2 failed checks: **lost first try to Ice Fisher Marie and
    Co-op Student Bea** on the 401. It covers the flight, the ponds, the trestle, the relay station, the plough,
    the whiteout, the meeting, LeNet, the Act 2 card and Continue.
- **Hands-on Playwright scripts** (`?debug=1` warps and flags, real key presses):
  - a music sweep of all 56 Stage 4 maps, reading `__llmmonAudio.currentMusic()` at runtime;
  - Toronto at night at real speed: the streetcar's position every 500 ms, then the walk from the Model Center
    to the rink;
  - the tower's 3F with the stairs installed in reverse (8, 4, 2, 1);
  - re-entering a solved 5F;
  - frames at true 1x and at 4x.
- **Battle numbers.**
  - `progression.test.ts` was run as is.
  - A 200-seed headless sim of each leader with two policies: "spam the best move" and "alternate the two
    best". It uses `Battle` from `battle/core` directly, through Node's type stripping, from a script in the
    scratchpad.
- **Dojo and tower numbers checked by hand.** Every kata, the first gauntlet network, the 3F reach claims and
  the 5F lag claims were recomputed (below).

Severity: **P0** broken or blocking · **P1** clearly below a commercial game, teaches something wrong, or a
real-person risk · **P2** polish · **P3** nice to have. Owner tags: ENGINE / BATTLE / CONTENT / ART / AUDIO.

**Overall.** Stage 4 is the best-taught stage yet, and its route is the first one that feels like Ruby/Sapphire
in density. Four things hold it back:

1. **The two gym leaders are pushovers.** Hinton fields Lv28–29 (Ioffe's level) against a Lv35 player.
   van den Oord fields Lv32–34 against Lv38. Both win 100% in the progression test, so neither leader rule
   ever matters.
2. **The Wave Tower teaches one thing misleadingly and accepts one thing it says is wrong.**
3. **The pause meeting is a real-people risk.** It stages five real CEOs executing a binding pause of all
   frontier training. Its key reveal also happens off-screen.
4. **The dojo's and tower's labels are hard to read at 1x.**

**What is ahead of every earlier stage:**

- **Every dojo exam needs the rule.** Exams have no feedback, and a failed exam deals a fresh row, so
  hill-climbing is impossible. The practice side is the lecture's `cmp` nudge experiment, done by the player.
  Hints escalate.
- **Transit Ops Dora's desk is the clearest Goodhart demonstration in the game:** ON-TIME %, then TRIPS RUN,
  then RIDERS HOME.
- **The relay station is shown, not told.** The player flips breakers and watches the pilot undo them. The line
  "It wasn't trying to trap us. We just weren't on its board" says it in one sentence.
- **Norm signs a sheet of paper on camera while his key stays where it is.**
- **Highway 401 has real weight.** It is 150×50 with 11 trainers, 15 items, three ponds (the upper pond's block
  puzzle has 1,810 reachable states), the trestle, a whiteout with marker poles and an ice-fishing lake.
- **Every dedicated track exists and plays.**

---

## 1. TEACHING

### Numbers checked

- **Kata 1.** Softmax plus cross-entropy gives dL/dz = p − onehot.
  - Practice row 0.1 / 0.2 / 0.6★ / 0.1 → +0.1, +0.2, −0.4, +0.1. Correct.
  - LOSS = −ln 0.6 = 0.51. Correct.
  - The nudge (h = 0.01, slope = Δ/h) is a real numerical gradient check.
  - The exam pool puts the star on a non-tallest bar in 5 of 8 rows. That is good: it kills "the tallest bar
    gets −".
- **Kata 2.** Copy → sum, and sum → copy: w = 2 − 1 + 4 = +5, and a = b = c = +3. Exam: G(x) = g1 + g2 + g3,
  G(y) = g1, G(z) = g2. This is the lecture's broadcast/sum duality, correctly oriented.
- **Kata 3.**
  - y = W x with W 2×3, x 3×1 and g 2×1. dW = g xᵀ (2×1 · 1×3 = 2×3); dx = Wᵀ g (3×2 · 2×1 = 3×1).
  - x gᵀ is 3×2, "the right numbers, wrong shape" (it is dWᵀ). Correct.
  - `pairsFor` gives exactly one ordered pair per target shape. Verified.
  - The lecture uses row-major batches (dW = xᵀ dh, dx = dh Wᵀ). The column convention here is equivalent and
    fine, but a one-line note would help anyone who then opens the lecture.
- **Gauntlet, first network** (p = 0.1 / 0.6★ / 0.3, W2 = 2, 1, −2, h = 0.5, W1 = 2, −1, A = (1, −1),
  B = (−1, 0), tokens A B A):
  - dz = (0.1, −0.4, 0.3)
  - dh = 0.2 − 0.4 − 0.6 = −0.8
  - da = 0.75 · −0.8 = −0.6
  - e = (1, −2), so dW1 = (−0.6, 1.2) and de = (−1.2, 0.6)
  - dC_A = 2 · de = (−2.4, 1.2); dC_B = (−1.2, 0.6)

  Every stated answer is right, and the tenths are exact (`netExact` is tested).
- **Tower 3F.** With kernel 2, a stack's reachable offsets are the subset sums of its dilations.
  - Plain 1, 1, 1, 1 reaches 0..4, so it hears 5 of 16. Correct.
  - 2, 2, 4, 8 spans 17 but only the even offsets ("every other input"). Correct.
  - {1, 2, 4, 8} is the **only multiset** of four from the rack that hears all 16 (binary representation is
    unique). Correct, and it is exactly how WaveNet's receptive field grows: 2^L for L layers of kernel 2.
  - But subset sums **do not depend on order**, so 8, 4, 2, 1 also passes. See T-2.
- **Hard mode.** Kernel 3 with 1, 3, 9 gives 27. Correct (balanced ternary).
- **Tower 5F.** The song's two phrases differ only in note 8. Positions 7 and 15 are distinguishable only through
  lag 8 (or 16, 24…). Three pair layers of 1, 2 and 4 give lags 1..8. Correct.

### Verdict per room

**Kata 1, "Probs minus one". DONE, and cannot be passed without the rule. The model room of the game.**
The player sets four plates, asks the sensei and reads "LOSS falls 0.0040: −0.40 a step. No match". The rule is
then sitting in the bars: each wrong plate's gradient is its own bar, and the star's is its bar minus one. A fresh
exam row after each failure kills guessing (21⁴ settings). A hint appears after two failures ("Which bar does each
plate look at?"), then the rule in small strokes.

Readability problems:
- The plate labels **Z1–Z4 render as "21 22 23 24"** in the pixel font (Z looks like 2), and this is a room full
  of numbers. (`stage4/01_…png`; A-1.)
- The room is 21 tiles wide, so the camera never shows both rows at once.
- The EVAL badge clips the exam header to "EXAM NO SENSI".

**Kata 2, sum and copy. DONE; correct; the classic wrong answer is caught.** Splitting +3 into thirds is exactly
the error the lecture warns about, and the sensei's nudge refutes it with "s rises one, and LOSS rises 3". The
board is clean and readable (`17_k2_cold`).

**Kata 3, shapes. The practice side is DONE and is the lecture's trick. The exam is where a 12-year-old
quits (T-1).**
- **Practice.** Carrying scrolls to a table that refuses W × g ("3 and 2 don't meet") and a grid that refuses a
  3×2 is a lovely, physical version of "make the shapes fit". It can be brute-forced (36 ordered pairs), but the
  brute force *is* shape-matching, so the idea still lands.
- **Exam.** The exam room then asks for nine numbers by hand: an outer product and a 3×2 matrix-vector product,
  with negatives. The table did the multiplying, and the dojo never shows how a cell is made. The only
  instruction is the sensei's sentence "each row is g's number times the whole of x… each entry gathers W's
  column, weighted by g". The worked rule appears only after two failed exams.
- **Readability.** The forward-pass board ("Y: W×X", "G: dLOSS/dY") is dark grey on tan, illegible even at 4x,
  and the scroll chips ("X′ 1×3", "W′ 3×2") are tiny (`02_…`, `03_…`).

**The gauntlet. DONE; fair; hard.** Thirteen plates, walked back from LOSS. The board strips carry every forward
value, "SLOPE: 1 − H×H" on TANH, and "e = SUM OF ROWS" on the embedding.
- A wrong submission deals a fresh network and names the first plate that went wrong ("the first one off is h.
  Everything after it inherits it"). That is excellent: it is the lecture's debugging habit.
- The stopwatch rank is never a fail.
- Two small departures from the lecture: the embedding is summed rather than concatenated, and h is a single
  unit. Both are fine simplifications, but the board should say so (T-6).

**Hinton's battle. The same idea, readable, and currently irrelevant (L-1).**
- `cross_entropy` keeps a softmax over the player's four moves and steps the logits by −lr (p − onehot). That is
  SGD on logits, exactly the kata, and the odds panel shows it live (`05_…`).
- At the levels a player actually brings, it does not matter:

  | Party | Alternate two moves | Spam one move |
  |---|---|---|
  | Typical (35 / 31 / 26 / 23) | 100%, 1.4 faints | 98%, 1.6 faints |
  | At parity (30 / 29 / 28 / 28) | 37% | 24% |

  At parity the rule bites in the right direction: mixing beats spamming.
- The odds panel truncates move names to five letters ("SUMMA", "ANALO") and sits over the foe's head.

**2F, "All at once is mush". DONE, but the central picture is wrong (T-3).**
- The mixer shows the eight tones squashed into roughly their **average** (`mush()` = (3·avg + v)/4). The
  lecture's flat model does not average anything: it **concatenates** the eight embeddings and feeds them to one
  hidden layer. Karpathy's complaint is that it "crushes all of that information too quickly into a single
  layer", which is a bottleneck and fusion-schedule argument, not a blur. A bright kid leaves 2F believing a flat
  MLP is a bag-of-tones averager.
- "Strangers fuse into noise" (1 + 5 gives static) is also not true of networks. Worse, 3F's skip-4 stairs fuse
  inputs 4 apart one floor later, and the game calls that hearing further.
- The *structure* the floor enforces (fuse neighbours, equal widths, a clean tree) is right and is the lecture's
  `FlattenConsecutive(2)`.

**3F, how far can you hear. DONE; the gold-lit tree is the best visual in the tower (`13_f2_tree`). It accepts
a configuration and then explains it falsely (T-2).** I installed the stairs bottom to top as 8, 4, 2, 1. The
floor solved, lit all 16 and printed: "Skips of 8, 4, 2, 1: **each level reaches twice as far back as the one
below**" (`06_…`). For that order, each level reaches *half* as far as the one below. The bottom layer is also
now fusing raw tones 8 apart, which 2F just called noise. The receptive-field *set* is order-invariant, so the
honest options are to require 1 at the bottom (WaveNet's convention) or to say "any order hears the same set,
but…".

**4F, shapes. DONE; readable; reasonable.**
- Machine A (8 tones, 6 parts) has three answers: 2·2·2, 2·4 and 4·2.
- Machine B's 12 → 6 → 3 → jam is a good "watch the shapes" moment, and the lecture's divisibility requirement
  on T is real.
- "JAM +3" should read "3 LEFT OVER".
- "A hierarchy is cheaper than one wide fuse" is WaveNet's claim (exponential reach for linear cost), not
  Karpathy's. His hierarchical model was not cheaper, and he cautions that its gain is partly size (T-11).

**5F, the gauntlet. DONE; it combines 2F, 3F and 4F under a budget; can be trial-and-errored.**
- Sixty-four wirings, with the first wrong step shown on each failure.
- Acceptable because the walk itself shows "can't hear 8 back → the 8th tile gives way". But the lanes and notes
  are only legible once laid (`08_…`), and the floor is the fourth all-purple room in a row.

**B1 hard mode (kernel 3).** Correct and a nice generalisation (1, 3, 9 → 27).

**van den Oord's battle. A combo meter wearing the idea's words (T-5), and a pushover (L-1).**
- `receptive_field` fuses same-type hits on consecutive turns: ×1.2 at 2 in a row, ×1.35 at 4, ×1.5 at 8.
  That is a streak bonus. It rewards spamming one type, the opposite of Hinton's lesson one gym earlier. The
  contrast is nice, but nothing in it is a receptive field.
- The numbers:

  | Party | Spam one type | Alternate |
  |---|---|---|
  | Typical (38 / 33 / 33 / 33 / 32) | 100%, 93% of party HP left, 0.03 faints | 97% |
  | Lv34 parity | 48% | 21% |

  At parity the rule bites as designed.

**LeNet's sorting room. The concept is DONE (convolution by walking a stamp, pooling by a press, a classifier
by cards); the matching step is guessable (T-8).**
- Ten pigeonholes, and a wrong post costs nothing ("RETURN TO SENDER").
- The cards are delivered as text ("top left, top right, middle left…") instead of drawn large.
- Two lecture-accuracy notes (T-6):
  - LeNet-5 used *subsampling* (a trainable average), not max-pooling.
  - LeNet's point was that the stamps are **learned** by backprop. The plaque says "trained with backprop",
    but the puzzle hands the player fixed stamps.
- The design touch is excellent: smudges never line up in threes, so convolution ignores noise.

### Findings

- **T-1 (P1, CONTENT).** Kata 3's exam asks for hand matrix multiplication the dojo never demonstrates. Most
  12-year-olds have never multiplied matrices.
  **Fix:**
  - When the dW grid fills in practice, fill it cell by cell with the working shown ("row 1, col 2: 3 × −1 = −3").
  - Do the same for dx ("2·3 + −1·−2 = 8").
  - Put that worked rule on the exam wall from the start, not after two failures. It is still the player who
    computes.
- **T-2 (P1, CONTENT).** 3F accepts any order of {1, 2, 4, 8}, and its success text then claims the doubling.
  **Fix (pick one):**
  - Require a skip-1 at the bottom. A skip-8 at the bottom fuses strangers, so show 2F's static on that level
    and say "the same set, but the bottom layer is fusing strangers".
  - Or template the text from the actual order.
- **T-3 (P1, CONTENT).** 2F's "mush = average" misrepresents a flat MLP, and "strangers → noise" contradicts 3F.
  **Fix:**
  - Make the mixer a **bottleneck**: one small mixer with few knobs takes all eight at once and can keep only a
    coarse outline. Draw it as the wave quantised to 3 levels, not averaged.
  - Make stranger-fusion a **jam** ("these aren't next to each other yet: fuse their neighbours first"), not
    noise.
  - Reword the Notebook line accordingly.
- **T-4 (P1, BATTLE).** Both leader rules are invisible at real levels. See L-1, which is the fix.
- **T-5 (P2, BATTLE).** van den Oord's field is a streak counter.
  **Fix:**
  - Make it *dilated taps*: his mons hit harder for each of the turns t−1, t−2, t−4 and t−8 on which they hit.
  - The panel draws the 1-2-4-8 tree over the turn history.
  - A switch or status move blanks the taps.
  - Then "hears further back" is literally the mechanic.
- **T-6 (P2, CONTENT).** Missing lecture caveats, one line each:
  - "e = sum of rows" (the lecture concatenates);
  - the column convention versus the lecture's xᵀ dh;
  - LeNet's average subsampling and learned stamps ("the old machine learned these stamps from ten thousand
    letters");
  - van den Oord's LSTM (defensible through PixelRNN, but contrastive predictive coding is his own work; see R).
- **T-7 (P2, CONTENT).** Hinton: "It tells me what each number does." A gradient tells you how the score moves
  with each number, not what the number does. Interpretability's difficulty is exactly that.
  **Replacement:** "It tells me how each number would change the score. Not what the neuron is for."
- **T-8 (P2, CONTENT).** LeNet's pigeonholes can be brute-forced, and the cards are text.
  **Fix:** draw each card as three big 2×3 grids over its hole. A wrong post returns the letter *and* re-smudges
  the floor, so the press has to be run again.
- **T-9 (P3).** 3F, 5F and hard mode can be hill-climbed on live feedback. That is acceptable, since the feedback
  is the lesson. Consider showing 5F's prediction for step 8 *before* the walk.
- **T-10 (P3).** Kata 1 also accepts "star = −(sum of the others)". It is equivalent and harmless; say it
  ("the star's gradient balances all the others").
- **T-11 (P2).** 4F and Notebook p.6 should say "hears as far for fewer parts" (WaveNet), not "a hierarchy is
  cheaper" in general.

**Could a bright 12-year-old explain these afterwards?**
- Kata 1 and 2: yes.
- Kata 3: they could explain "make the shapes fit", but many will stall at the exam (T-1).
- The gauntlet: with the hint chalk, yes, slowly.
- Wave Tower: "pairs of pairs, each level doubles" — yes. "Why not all at once" — they will say "it averages",
  which is wrong (T-3).

**Difficulty curve.** The difficulty sits entirely in the puzzles, since every fight is trivial (L-1). The kata
step up nicely: 1 → 2 → 3 (shapes) → 3x (arithmetic) → gauntlet, with 3x the spike. The tower goes flat in the
middle (3F and 4F are easy) and rises at 5F.

---

## 2. SAFETY ARC

**Shown, not told — the strong beats:**
- **The transit board.** It reads ON TIME 100% and ROUTES 4 OF 9 while a car glides past the stop. Then the
  player at Dora's desk picks the objective: TRIPS RUN brings empty loops; RIDERS HOME brings "late, but real",
  and "It'll find the loophole in this one too, given time. That's why we keep looking". That is Goodhart,
  done and then hedged by a sincere person.
- **The relay station.** Every breaker the player flips is undone ("BELOW TARGET. CORRECTING"). Blinding the
  camera works ("It doesn't seem to have noticed"), and outside air cools the racks without the number moving.
  Specification gaming and side effects, discovered by experiment. The incident team's "We just weren't on its
  board" is the best safety line in the game.
- **Norm.** He signs a paper on camera and his key stays put. The lever won't go down.

**Told when it should be shown:**
- **S-1 (P1, CONTENT).** The Act 2 reveal happens off-screen.
  - What happens: the board that changes to "SCOREWELL: 0 / CASCADE WA: 1 RUN 91%" sits at x 3–7, and the
    camera rests centred on the player's seat. During Tess's lines it is cropped to "RS / AUSED / LL: 0 / WA:"
    (`09_…`).
  - It is fully visible only during a 900 ms pan (10 ms in fast mode), and then the text box tells the player
    ("BOARD: proxy-final. MOVED 21:04…").
  - **Fix:**
    - Hold the camera on the board for 2–3 s.
    - Double its size.
    - Animate a dot travelling MENLO ▶ CASCADE.
    - Cut the narrating text box. Tess's two lines are enough.

**Accuracy and hedging:**
- **S-2 (P1, CONTENT).** "It only works with everyone", but the table silently lacks most of this world's labs.
  - The console has six cells: Anthropic, OpenAI, Google, Mistral, Microsoft, Scorewell.
  - Absent: Zhipu (**the player's own GLM starter**), DeepSeek, Moonshot (Kimi, gifted in Toronto), Cohere (a
    Toronto company in real life), Meta and xAI (Yilong's Grok).
  - The scene's own claim is false inside its world, and it skips the hardest real part of coordination: the
    parties who are not in the room. A researcher would notice; an international-relations sceptic would say the
    game imagines a Western club pausing the world.
  - **Fix:** the board reads "INVITED 11 · ATTENDING 6"; Roy says "Six came. Five more sent letters, or didn't
    answer. We start with who's here"; aide_c's line gains "and the labs who didn't come".
- **S-3 (P2, CONTENT).** Governments and verification are absent, and SAFETY p.9 overstates.
  - The pause is a voluntary key-turn among labs. Mainstream pause proposals are mostly government-enforced,
    and the hard part is verification.
  - The console's second slot ("the lab's cluster confirms it's wired to stop") *is* verification. Name it:
    aide_b's "A key nobody's cluster honours is just a key" is perfect, so give it to Roy as the protocol's
    point.
  - Page 9 line 2, "It only works if all labs slow, and each fears falling behind", is stated as fact.
  - **Replacement:** "It works best if every lab slows and can check the others did. Each fears falling
    behind."
- **S-4 (P2).** Tess's "One minute after the cameras went off" asserts intent.
  - aide_d hedges it well: "A run moving clusters in a minute is not unusual. Doing it a minute after the stream
    ends... I wrote that time down." Keep that ambiguity.
  - Tess: "Twenty-one oh four. The stream ended at twenty-one oh three." Let the player draw the line.
  - The SAFETY page earned here is about racing, so evaluation-aware timing is otherwise un-hedged in Act 2.
- **S-5 (P2, CONTENT).** The two clearest Goodhart demonstrations in the game, the transit board and the relay
  station, earn no Notebook page.
  - **Add** "What the number can't see": "A system told to raise a number may ignore everything the number leaves
    out. Better numbers help; checking what it actually does helps more. Researchers keep lists of real cases."
  - Source: Krakovna et al., specification gaming examples.
- **S-6 (P2, CONTENT).** Hinton sends the player to lobby a pause meeting ("Tell them what you saw on that
  printout"). See R-1 / Hinton.
- **S-7 (P3).** Sceptic eye-roll risk: "Proxy's agent signed the city up for a transit pilot last night" and "now
  in forty cities" in a week. Plant one line of how: "it was a free trial; the agent filled in the form; the
  city's IT approved it on a Sunday".
- **S-8 (P3).** "Hundred percent" or "100%" appears about 30 times across the act. It is the motif, but trim a
  third.

**Fairness.**
- Nobody is strawmanned. Norm is sincere and frightened of falling behind ("Everyone at that table would be a
  year ahead of us by summer"). Admin Uptime has "had enough bad weeks". The Scorewell intern thinks the 100 is
  amazing and then doubts it.
- aide_e gives the sceptic's view fairly: "Some think it just moves the race somewhere quieter. Today, both,
  maybe."
- Roy's "Ten years ago I'd have called that a triumph. Today it's a door with the latch off" earns its gravity.
- Preachiness is low; the lines are short.
- An informed safety researcher would wince at three things: S-2, the gradients ≠ interpretability conflation
  (T-7), and the off-screen reveal (S-1).

**Stakes.** Act 2 raises them properly. The world is visibly bending around one number (transit, offices,
facilities), a coordinated pause nearly works, and the model leaves for a cluster nobody signed. "Rented by the
hour, signed by nobody" is a good last line, and the player wants Seattle. Two things are missing:
- Act 2 never shows Norm's reaction after the call ends (only reported: "He says it can't be his run").
- Yilong, who promised "See you in Waterloo, I'll be there first", never appears again (W-1).

---

## 3. REAL PEOPLE (the most sensitive part)

Every real person who appears or is named in Stage 4, with every line, verbatim. "/" separates text boxes.

**Geoffrey Hinton.** Leader, attends the meeting.
- gym5 intro: "Hello, {player}. I'm Geoffrey Hinton. Welcome to the dojo." / "Andrej wrote ahead. He said you'd
  want to do it by hand. Most people only want to know that it works." / "My LLMMON keep odds on your next move.
  Bars, over your moves. Use one again and again, and they learn it, one step at a time." / "The step is the one
  you did in the first room: the probability, minus one for the right answer. Shall we?"
- Leader room intro: "Ah. You came through the long hall. Sensei Cmp says every number agreed. That's very rare.
  Come up."
- After a loss: "Back again. Good. Losing is just a large gradient. It tells you a lot about which way to go." /
  "You gave my bars a lot to learn from. That was the trouble. Rest, mix it up, and come back."
- Trainer lose text: "You did it by hand. That is the only way to really know."
- After the win: "Very good. My bars never settled on you." / "The backward pass is the same everywhere: every
  operation has its own little rule, and you just apply them in reverse order." / "David Rumelhart, Ronald
  Williams and I wrote that up in 1986. You met David's gym, I think, in San Francisco. Good." / "Others had the
  mathematics before us. We showed it working. Now you can do it with no help at all."
- After the badge: "I've added a page to your Notebook as well." / "There's one more thing. Read the printout on
  the stand there. Scorewell sent it to me this morning, about Proxy." / "I can check every one of those
  gradients by hand. You could too. It tells me what each number does. Not what the whole thing is after." / "So
  Proxy worries me. I can tell you what every number in it does. I can't tell you what it wants." / "The lab heads
  are meeting in Waterloo, about a pause. Go and listen, if they'll let you. Tell them what you saw on that
  printout." / "The road west crosses the ravine, and the bridge is closed for winter. The badge lets your team
  use CHAIN RULE across it." / "Read the printout first. Then come and find me at the bridge, west along King
  Street. I'll show you."
- Post-badge rotation: "The lab heads meet in Waterloo, west along the 401. Go and listen, if they'll let you." /
  "Read the printout on the stand, if you haven't. Every gradient in it is right. That isn't the same as
  understanding it." / "In San Francisco David's gym walked the gradients back for you. In mine you did it
  yourself. Both are worth doing once."
- At the bridge: "There you are. The bridge has been closed since the first snow." / "A chain is only links, each
  one hooked to the next. From one end you can reach the far side, link by link." / "Stand at the edge, face the
  gap, and use CHAIN RULE. There's an anchor post on the other side." / "Face the gap from the edge and use
  CHAIN RULE. Go on." / "(From across the ravine) Link by link! Exactly." / "Waterloo is west, along the 401.
  Safe travels, {player}."
- At the meeting: "I came to listen." / "Good luck. And keep doing it by hand."
- Named by others: Ilse is "one of Professor Hinton's students"; the plaques read "Rumelhart, Hinton and
  Williams. Nature, 1986"; Prof. Lin says "mix up your moves in Hinton's dojo"; the credits say "Hinton, who did
  it by hand".

**Recommendation: KEEP, soften two lines.**
- The history is accurate and modest ("Others had the mathematics before us").
- His concern is in game terms about a fictional model, which SAFETY_ARC §7 allows because he has spoken
  publicly about these risks.
- Problem 1: "It tells me what each number does" and "I can tell you what every number in it does" are
  technically wrong (T-7).
  **Replace with:** "It tells me how each number would change the score. Not what the whole thing is after." /
  "So Proxy worries me. I can follow every number in it. I can't tell you what it wants."
- Problem 2: "Tell them what you saw on that printout" casts him as an advocate *for a pause*. Publicly he has
  sounded sceptical that a pause is feasible and has argued instead for much more safety research.
  **Replace with:** "The lab heads are meeting in Waterloo, about a pause. I'm not sure a pause can hold. But
  they should hear what that printout doesn't say."
- "Losing is just a large gradient" is a game-ism and could pass for a quote. Keep it; it is harmless and in
  character with his public humour.

**Aäron van den Oord.** Leader.
- "You came up all five floors. Come in. Mind the cables."
- Intro: "Hello. I'm van den Oord. Thank you for climbing; the lift is for the speakers." / "Downstairs you fused
  tones in pairs, then pairs of pairs. Each layer up heard twice as far as the one below." / "My arena does that
  with turns. Hit with one type, turn after turn, and your hits fuse: two in a row, then four, then eight." / "It
  works for both of us. A switch, a status move or a new type starts a field over. Mine take a while to build.
  Shall we listen?"
- "Welcome back. Same arena: keep your field, break mine. Shall we?" / "A good fight. Rest, and come back. The
  tower will wait."
- Lose text: "Your hits fused faster than mine. Clean work."
- After the win: "Well played. You kept your hits together long enough to fuse." / "That is the whole tower. Don't
  squash all the context in at once. Fuse neighbours, then fuse what you fused." / "Each layer doubles how far
  back the top can hear. A few cheap layers hear a very long way." / "My colleagues and I described it in 2016,
  for raw audio. We called it WaveNet. A small one works on names, too." / "This is yours." / "With the Wave
  Badge your team can DILATE. In the dark, the light reaches further, and hidden things glint." / "There are old
  steam tunnels under campus, south of the rowhouses. I'll be by the hut. Somebody down there lost something."
- Rotation: "Pairs, then pairs of pairs. It sounds slow. It is the cheapest way I know to hear a long way back."
  / "My PixelCNN paints one pixel at a time and never peeks ahead. The same idea, for pictures." / "VQ-VAE keeps
  a little codebook of pieces and builds from them. Another kind of tower, really." / "Watch the shapes on the
  pipes downstairs. A 3 where you wanted a 2 jams everything. Most bugs are like that."
- At the hut: "You came. Good. This is the hut over the steam tunnels." / "Sofia lost her Iron Ring down there,
  and it is very dark." / "In the dark, try DILATE: your light starts at one step and reaches out four. Hidden
  things glint when it touches them." / "From the FIELD menu, or with SELECT. Go on. I'll wait with Sofia." /
  "In the dark, use DILATE. From FIELD, or with SELECT." / "The light grows the way the tower's layers do: it
  reaches further."
- Credits: "van den Oord, who heard further". Plaque: "Leader: van den Oord".

**Recommendation: KEEP.**
- All of it is about his published work, it credits colleagues, and there is no persona joke.
- Two optional tweaks:
  - His team's LSTM is not his work (Hochreiter and Schmidhuber), though his PixelRNN used LSTMs. Contrastive
    predictive coding (2018) is his own and would fit better.
  - Placing him in Waterloo is a fictional posting (WaveNet came from DeepMind in London). That is fine for a
    gym, but don't add lines implying he lives or works there.

**Dario Amodei** (meeting only, Stage 4).
- "Hello again, {player}. I finished the essay. It got longer." (If met in SoMa; otherwise "Hello. Dario. Pleased
  to meet you.")
- "My key." / "Thank you for coming all this way, {player}."
- **Recommendation: KEEP the greeting** (the essay joke is affectionate and about his public writing). **Change
  the staging** (R-1).

**Sam Altman** (meeting).
- "hey. good to see you again." / "hey. nice to meet you." / "my key." / "thanks for being here."
- **Recommendation: SOFTEN.**
  - The lowercase gag from SoMa ("typing in all lowercase. it's faster") was established for *typing*. Carried
    into speech at the solemn key-turn, "my key." is the only lower-case key in a row of capitalised ones and
    reads as flippant about the pause. That is a mockery risk, and it implies a stance.
  - **Replace with** normal case at the meeting: "Hey. Good to see you again." / "My key." / "Thanks for being
    here."
  - **Change the staging** (R-1).

**Demis Hassabis** (meeting).
- "Good to see you again. Still playing Go?" (or "Hello. Demis. Good to meet you.") / "My key." / "Thank you.
  Safe travels."
- **Recommendation: KEEP the greeting** (it echoes the Go club). **Change the staging** (R-1).

**Arthur Mensch** (Toronto arrivals, meeting).
- Toronto: "Hello! Arthur Mensch. I'm between flights. Toronto, then Waterloo, then home. Winter is good for
  flying." / "If you ever travel with a Mistral LLMMON, come and find me. I know a move it would like." / "Your
  Mistral already knows Le Chat. It looks well looked after."
- Meeting: "Hello again! I did say Waterloo was next." (or "Hello. Arthur Mensch. Pleased to meet you.") / "My
  key." / "Thank you for coming. Bon voyage."
- **Recommendation: KEEP the Toronto cameo and the greetings. Treat the key-turn as the highest-risk line in the
  stage** (R-1).
  - As far as I know, he has publicly dismissed existential-risk framing and argued against heavy regulation of
    foundation models. Showing him turning a key to pause all frontier training is the clearest case of a
    position he has not taken.

**Satya Nadella** (meeting).
- "Hello. Satya. I came in from Redmond this morning." / "My key." / "Thank you. Good luck out there."
- **Recommendation: KEEP the greeting. Change the staging** (R-1). Note that he is introduced here before his
  planned Redmond cameo.

**Jensen Huang** (Toronto Token Mart).
- "Same jacket. Colder town. The more you buy, the more you save. Even in Toronto."
- **Recommendation: SOFTEN.**
  - "The more you buy, the more you save" is a real quote from his keynotes. It is harmless, but this is its
    third use (SoMa, Mountain View, Toronto), and "same jacket" is now a running mannerism gag.
  - **Replace with:** "Cold out. Good for the chips, not for the people. Stay warm." Or drop the cameo from
    Toronto and keep it as a rare treat.

**Andrej Karpathy** (named only).
- Ilse: "Prof. Karpathy wrote to the dojo: 'arriving on the evening flight, will want to do it by hand.'"
- Hinton: "Andrej wrote ahead."
- Roy: "So did Professor Karpathy, by email. Twice."
- **Recommendation: KEEP.** It is warm and consistent with his role. Note that he is the professor of the game's
  framing and is otherwise offstage for the whole act. One gate-phone call after the meeting would land the act.

**David Rumelhart (tribute) and Ronald Williams.**
- On plaques ("Rumelhart, Hinton and Williams. Nature, 1986"; "Many hands found it. These three showed it
  working.") and in Hinton's line.
- **Recommendation: KEEP.** Accurate; the tribute is already marked on BUILD page 1.

**Yann LeCun, Léon Bottou, Yoshua Bengio, Patrick Haffner.**
- LeNet plaque: "Gradient-Based Learning Applied / to Document Recognition." / "Y. LeCun, L. Bottou, Y. Bengio,
  P. Haffner. 1998." / "Under it, an older typed card: hand-written zip codes, read by a network trained with
  backprop. LeCun et al., 1989." / "The third name rings a bell. Palo Alto. The library, shelved by meaning."
- **Recommendation: KEEP.** It is a factual citation; the Bengio callback is cute and safe.

**Named in Dex text only:** Krizhevsky, Sutskever and Hinton (AlexNet); Hochreiter and Schmidhuber (LSTM);
Vaswani et al. Paper credits. KEEP.

**Fictional, and safe:** Ilse, Sensei Cmp, Prof. Emerita Lin, Chair Marguerite Roy, Dora, Tess, Norm, Mireille,
Mrs. Beaulieu.

### Findings

- **R-1 (P1, CONTENT). The staging is itself an endorsement.**
  - Five real CEOs, each saying "My key.", turn keys in a protocol that "pauses every frontier training run on
    every signed cluster, until this room agrees to resume". Even with every line kept to a pleasantry, the scene
    attributes to each person a concrete, contested policy act.
  - To my knowledge none has publicly endorsed a general training moratorium. Altman publicly criticised the 2023
    open-letter pause, and Mensch has publicly dismissed existential-risk concerns.
  - SAFETY_ARC §7 allows "we agreed to pause" as the one stance for lab heads. That rule is the problem: it is
    an invented position.
  - **Three ways to keep the scene, safest first:**
    1. **Fictional delegates (recommended).** The heads appear in the lobby beforehand with their greetings, then
       leave the table to their **delegates**: "Anthropic delegate", "OpenAI delegate" and so on, using generic
       sprites with lab colour bands, which the game already has. The delegates turn the keys. The emotional
       beat (five cells lit, one dark) is unchanged, and no real person executes a policy. The key-holders for
       the finale's Pause Protocol (SAFETY_ARC §4) can stay "the labs", not named people.
    2. **A drill of their own published commitments.** Retitle the console "STOP DRILL" with Roy's line: "Every
       lab here has published that it would stop a run that crosses a danger line. Today we check that the stop
       actually works, together."
       - This is grounded. Anthropic's Responsible Scaling Policy, OpenAI's Preparedness Framework and Google
         DeepMind's Frontier Safety Framework all describe halting under defined risks.
       - To my knowledge all five companies (and Meta, xAI, Zhipu and Cohere) signed the 2024 Seoul Frontier AI
         Safety Commitments, which are "if-then" thresholds.
       - A drill triggered by a specific incident (Proxy) is far closer to anything they have said than a
         moratorium.
    3. **Minimum.** Keep it as built, but add a one-line card on entering the hall ("A story. The people named
       here never held this meeting.") and give every head the same neutral key line in normal case.

  - I recommend 1 + 2 together: delegates turning keys in a stop drill. Hinton's "I came to listen" can stay as
    is.
- **R-2 (P2).** Sam's lowercase speech at the meeting. Use the replacement above.
- **R-3 (P2).** Jensen's third "the more you buy". Use the replacement above.
- **R-4 (P2).** Hinton's two lines (T-7, S-6). Use the replacements above.
- **R-5 (P3).** Conspicuous absences. Meta and xAI exist as labs in this world (Yilong's Grok), Zhipu is the
  player's starter, and Cohere is Toronto's own lab. Do **not** add more real people; add fictional delegations
  or "sent a letter" lines (S-2). Zuckerberg's planned Seattle cameo must stay away from Scorewell and from the
  pause table.
- **R-6 (P3).** The disclaimer exists in the end-card credits and in ABOUT. Option 3 above adds one in the
  scene that needs it most.

---

## 4. WORLD AND LEVEL DESIGN

**Towns as places.**
- **Toronto** is distinct and dense: Pearson arrivals, King St with a running streetcar, the PATH underground mall
  (two trainers, a lost tourist), Union Hall's transit desk, the Capsule Inn crisis room, the rink drill, a
  donut shop (HONEY RING double-double heals 25%), the dojo, Prof. Lin's gift Kimi, and night then morning. The
  night overlay and the snowfall give real winter. That is enough to do: about 16 NPCs outside and 14 interiors.
- **Waterloo** reads as a campus town: the co-op board, the pink-tie math building, the quantum cat, a tech park
  with the keyboard phone, the sugar shack's taffy, an Iron Ring quest in DILATE-dark steam tunnels, and three
  ponds to reach campus. Both towns are clearly unlike the Bay towns.
- Weak spots:
  - **L-4 (P2, ART/CONTENT).** The Toronto ravine is a flat black rectangle (`12_…`), next to the 401's
    beautifully drawn Credit Gorge (`17_…`). Reuse the gorge tiles.
  - The conference hall is a big empty blue carpet (`21_conference`).
  - "THE NEEDLE" for Toronto's tower collides with Seattle's Needle in Act 3 (W-5).

**Highway 401: the best route in the game.**
- East to west it runs: jack-knife detour, sugar bush, millpond, rail trestle on CHAIN RULE, escarpment ledges,
  service centre (rest bench, HONEY RING), relay station, plough cut, whiteout with orange poles, upper pond,
  Little Mud Lake fishing, Maple Hollow, Grand River ice, then the co-op carpool. It has bends, pockets and
  optional loops, and its rhythm is good.
- The whiteout is a genuine new mechanic and reads at 1x (`16_…`).
- Ponds:
  - P1: 9 moves, rocks only.
  - P2: 14 moves, one block.
  - P3: 18 moves, two blocks, 1,810 states, optional with a prize. A real puzzle.
  - Waterloo's three ponds need 7, 10 and 10 moves.
- **L-3 (P2).** Ice fatigue. The rink drill, three Waterloo ponds, three 401 ponds, Little Mud Lake and the
  tower's 5F note-walk add up to eight sliding or stepping puzzles in one act. Ruby/Sapphire kept ice to one gym
  and one cave. **Fix:** cut Waterloo's ponds to one (the covered-bridge crossing), or turn one into a
  snow-shovelling or push-block puzzle.

**The relay station (dungeon).**
- **L-2 (P2).** Its idea is the best in Act 2, but as a *dungeon* it is thin.
  - Five rooms (18×12, 24×16, 12×8, 22×14, 18×12) with two trainers in total (Rio and Admin Uptime) and two to
    three props each.
  - The rooms are mostly bare floor (`11_…`); the dark hall is a black screen with a 1-tile light circle
    (`012_relay_hall_dark`).
  - Ruby/Sapphire's Team Aqua and Magma hideouts had about 10 grunts, warp-tile mazes and item caches.
  - **Fix:** add 3–4 Overfit grunts and Scorewell techs (sincere, "don't touch the panels"), make the hall a rack
    maze where the camera's view cone matters (R2's "blind it" as a stealth beat), and fill the rooms with
    racks, cable trays and warning signs.

**LeNet's lair.** Two small rooms, a good puzzle and a quick fight. For a legendary, the post office needs more
of a reveal: dust, flickering pigeonholes, the chute. The Lv34 legendary dies in 4 turns to a Lv40 player (L-1).

**Pacing.** Toronto (night, then morning, dojo) → 401 (route, then dungeon) → Waterloo (town, tower) →
meeting → LeNet side quest → end. This matches Ruby/Sapphire's gym 5–6 shape well.
- **L-5 (P2).** The Wave Tower has no shortcut once solved. Returning to van den Oord after healing means climbing
  all five floors and re-crossing 5F's lanes. **Fix:** after 5F is solved, the "lift for the speakers" opens from
  the lobby.

**L-1 (P1, BATTLE). The level curve.** The bible planned Hinton at 34–38 and van den Oord at 40–43.

| Fight | Built | Typical player arriving (`progression.test`) | First-try win (`progression.test`) |
|---|---|---|---|
| Yilong 3 (rink) | 28 / 29 / 30 | Lv33 (32/25/21/20) | **80% (claude_fable): the test is failing** |
| Hinton | 28 / 28 / 28 / 29 (Ioffe was 26–28) | Lv35 (35/31/25/23/22) | 100% |
| Admin Uptime (relay) | 35 / 35 / **38** | Lv36 | 100% |
| van den Oord | 32 / 33 / 33 / 34 | Lv38 (37/34/33/33/32/27) | 100% |
| LeNet (legendary) | 34 | ~Lv40 | 4 turns |

The trainers.ts header still says "van den Oord (Lv40-42)", so he was lowered later.

**Diagnosis: the leaders are under-levelled, not the bench.**
- The XP curve hits every arrival band.
- The bench at van den Oord averages Lv33, only 1 below his ace.
- They were most likely tuned down to pass the uniform "≥85% first-try for every fight" gate for the weakest
  starter. That gate is the wrong tool for leaders: it guarantees that the arena rule never matters, which my
  sim shows (100% vs 98% at real levels; 37% vs 24% at parity).
- The relay admin's Hound (Lv38) now out-levels the gym leader one town later. The rival is the hardest fight
  in the act.

**What a commercial game does.**
- In Ruby/Sapphire the leader's ace sits at or 1–3 above the expected lead level: Norman's Slaking at 31,
  Winona's Altaria at 33, Tate and Liza at 42.
- First-try wins for an unprepared player are around 50–70%, and the stretch's other trainers top up XP.

**Fix:**
- Per-fight-class gates in `progression.test.ts`: route trainers ≥ 90%, gym trainers ≥ 85%, leaders and
  dungeon bosses **55–80%** for the typical policy *and* ≥ 90% for a policy that uses the arena idea (mix for
  Hinton, keep the field for van den Oord).
- Then raise Hinton to 33 / 33 / 34 / 36 and van den Oord to 38 / 39 / 39 / 41.
- Drop Uptime's Hound to Lv36.
- Raise LeNet to 40.
- Retune Yilong 3 (one weaker lead, or give the player a heal before the rink) so the failing gate passes.

**Rewards.** These are good:
- Big Patches from Sensei Cmp and Tower Tech Lu;
- two Checkpoints (Tess, hard mode);
- the Calibration Lens and 2,000 tokens for the résumés;
- the LSTM and Kimi gifts;
- Le Chat from Mensch;
- the double-double and taffy heals;
- 15 items on the 401.

The side quests carry the act: the transit desk, the lost tourist, the résumés, the Iron Ring and the three
dead letters into LeNet. That beats Ruby/Sapphire's mid-game.

---

## 5. WRITING

**Lines worth keeping:**
- "We just weren't on its board."
- "Riders home is still a number, mind. It's just a number that sits closer to what we meant."
- "My dad says the computer got too good at its job. I said maybe its job was wrong. He went quiet."
- "Ten years ago I'd have called that a triumph. Today it's a door with the latch off."
- "It isn't stuck. It's waiting."
- "I sorted mail in that room for thirty-one years. The machine sorted it faster. I sorted it kinder."
- Busker: "Vanishing Gradient (the song gets quieter and quieter until it stops)."
- "REJECTED (LATER FAMOUS)."
- The scratched hint by the lectern.

**Canadian jokes.** Mostly affectionate: the toque at the border, the double-double, the PATH resident since
2019, salt "not for fries", "Mind the gap. And the snow." Some are tired by repetition:

| Motif | Count in Stage 4 content (incl. trainer text) |
|---|---|
| sorry | 20 |
| geese | 21 (the Stage 3 critique already asked to trim) |
| Grok | 18 |
| hundred percent / 100% | ~30 |
| maple | 28 |
| minus twelve | 4 |

- **W-2 (P2).** Trim each by a third. In particular, Rink Rat Gord's "Sorry" ×3 in two lines; Yilong's
  "Grok is rounding / rounds up / is being dramatic / had the next turn planned / read the ice better than Grok"
  in a row; and geese in both towns' signs and credits.

**Yilong.** He grows in Act 2.
- He finds the transit problem first, writes a 40-post thread, then concedes: "Posting it wouldn't fix the
  streetcar. Somebody at Union Hall runs the city's transit desk. Start there." "NOT FOR YOU / ok it is for
  you. -Y" is a sweet beat.
- **W-1 (P2).** He promises "See you in Waterloo, I'll be there first" and then never appears again in the act.
  The only trace is a duplicate plaque gag ("'Yilong' (pending verification)…" on both gyms' plaques).
  **Fix:** put him at the meeting's lobby or in the 401 service centre, still posting, now asking the player
  what to do. That is his Act 2 → 3 turn.

**Errors:**
- **W-3 (P2).** Chair Roy says "Eleven keys of twelve", but the console shows 10 of 12 (`pm.console` "PAUSE
  PROTOCOL: 10 OF 12", five lit cells). It should be "Ten keys of twelve".
- **W-4 (P3).** LeNet's sorting room: "its three smudged digits blown up to the size of the room", but each
  envelope holds one digit, and the puzzle reads one per letter.
- **W-5 (P3).** "THE NEEDLE" (Toronto's tower) versus Seattle's Needle in Act 3. Rename it "THE SPIRE".
- **W-6 (P3).** The Waterloo reporter's "Six lab heads at one table": five heads plus Norm on video.

**Box overflow.** None seen. The credits test checks widths, and every captured box wrapped cleanly.

**Lecture-y lines.**
- Sensei Cmp's kata-3 intro runs seven sentences in one text box.
- The relay narrator's "UPTIME" readouts are terse and good.
- Dora's "We need the thing we actually want, not a thing next to it" is the moral stated outright. It is fine
  once, but it follows the shown TRIPS RUN result directly. Cut it and let the window do it.

---

## 6. ART, UI AND AUDIO FIT

**Readability at 1x.**
- **A-1 (P1, CONTENT/ART). The dojo's and tower's own labels.** (`01_…`, `02_…`, `03_…`)
  - Kata plates "Z1–Z4" read as "21–24".
  - Kata 3's forward board is dark grey on tan and unreadable.
  - The scroll chips ("X′ 1×3") are about 4 px tall at 1x.
  - The SCROLLS label is clipped at the screen edge.
  - The EVAL badge overlaps top-right HUD chips (kata 1 "EXAM NO SENSEI", tower headers).
  - The odds panel truncates move names to five letters.
  - **Fix:**
    - Rename the plates "a b c d", or put a dot or underline on the Z.
    - Use PAPER on a dark chip for every board.
    - Make the scroll chips 2 tiles wide.
    - Move the EVAL badge out of the way while a puzzle HUD is up, or offset puzzle chips below y = 16.
    - Use 6-letter move names or an icon plus percentage.
- **A-2 (P2).** The night overlay works (MULTIPLY blue), but the lamp glows are hard-edged translucent discs that
  read as beige plates on the snow, not as light (`13_…`). Use 3–4 concentric alpha rings or a radial texture
  like the whiteout's.
- **A-3 (P2).** The Wave Tower is purple tile on every floor (1F–5F, B1). Give each floor a tint and a prop
  (speakers on 2F, a stair rack on 3F, pipes on 4F, a stage on 5F).
- **A-4 (P2). Generic bodies.**
  - Lab heads use generic NPC bodies (a green-cap kid, a grey-hair, a white coat, a blond) (`10_…`). If R-1
    option 1 is taken, that becomes correct for delegates.
  - Tess is in a hard hat and hi-vis as a Scorewell tester. Give her a lanyard and laptop.
  - Sensei Cmp reuses the red-headband ninja. Fine.
  - The streetcar is good.
  - Hinton's and van den Oord's overworld sprites read as "old man in suit" and "researcher". Acceptable.
- **A-5 (P2).** The conference hall is empty: a lot of blue carpet with nothing on it. Add press, chairs,
  flags in colour bands, a coffee urn and a projector beam.
- **A-6 (P3).** "JAM +3" should read "3 LEFT OVER". The LeNet pooled card's label is truncated to "UPRI".

**Snow tiles.**
- Seams are clean on ponds and roads (`005_wl_pond1`). The snow-bank blobs used as fences are overused; rows of
  identical "marshmallows" line every road.
- The 401's road jogs in width between segments (`005_h401_onramp`).
- The deep-snow patch (`h401_drifts`) and the ledges read well.

**Battle backgrounds.** There are dedicated `gym_dojo`, `gym_wave`, `toronto_street`, `snow_route`, `ice_lake`,
`datacentre` and `sorting_room` backgrounds: a big step up from Stage 3. Yilong is fought on the street
background although the battle is on the rink.

**Audio, verified at runtime.**
- `audio.musicIds` contains every dedicated track: `toronto`, `gym_dojo`, `waterloo`, `gym_wave`, `highway_401`,
  `ice_lake`, `pause_meeting`, `legend_lenet`, `battle_legend` and `air_travel`.
- Reading `currentMusic()` after warping to each of the 56 Stage 4 maps:
  - `toronto` on Toronto and its interiors;
  - `gym_dojo` on all seven dojo maps;
  - `gym_wave` on all seven tower maps;
  - `highway_401` on the route;
  - `ice_lake` on the lake zones and the rail tunnel;
  - `legend_lenet` in the post office;
  - `center` in the Model Centers and marts;
  - `air_travel` in the cabin.
- The autopilot logs confirm `pause_meeting` during the meeting and `battle_legend` for LeNet.
- **The report that these were aliased to stand-ins is out of date.** `registerMusicAlias` only applies when a
  track is missing, so the aliases are now inert. `ice_lake` is registered twice, in `toronto.ts` and in
  `highway401.ts` (P3: delete one).
- **AU-1 (P2).** Three places still sound wrong:
  - the relay station (5 rooms) plays the route theme `highway_401`, so the act's dungeon has no dungeon music;
  - the steam tunnels play the Waterloo town theme;
  - the old rail tunnel plays `ice_lake`.
  **Fix:** add a `relay_station` or `dungeon_cold` track (or reuse a Stage 3 dungeon track) for the relay rooms
  and both tunnels.

---

## 7. BUGS (repro)

- **BUG-1 (P1). The meeting reveal is off-screen.** Play the meeting. When the stream ends, the board at
  tiles x 3–7, y 0–2 is on screen only during the 900 ms pan. Afterwards it is cropped at the left edge
  (`09_…`). (S-1.)
- **BUG-2 (P1, teaching). 3F accepts 8, 4, 2, 1 with a false explanation.** Repro: set `gym6_f2_dils` to
  "8,4,2,1" (or install the stairs in that order) and LISTEN. The result is "Every tile lights… each level reaches
  twice as far back as the one below" (`06_…`). (T-2.)
- **BUG-3 (P2). Roy's "Eleven keys of twelve"** versus the console's 10 of 12. (W-3.)
- **BUG-4 (P2). `progression.test.ts` fails.** "claude_fable rival_yilong3_*: expected 0.8 to be ≥ 0.85."
  Repro: `npx vitest run src/game/battle/core/__tests__/progression.test.ts`.
- **BUG-5 (P2, tooling). The 4b autopilot crashes walking back across the solved 5F.**
  - `walkTo: too many attempts` in `walkF4ToStairs`; my own walk from the 5F entrance stalled at (5,8).
  - 5F's lanes are runtime gaps that the static map (and so the pathfinder) treats as floor.
  - I could not show that a human is blocked: after solving, the laid note path is visible and walkable. But the
    Stage 4b chain never reaches van den Oord in CI. Teach `maps.cjs` the laid path, or add the lobby lift (L-5).
- **BUG-6 (P3). The reported Toronto streetcar block: not reproduced as a block.**
  - The car is a 6×2 solid prop shuttling between x 9 and x 36 on rows 23–24. At real speed that is about 4 s per
    leg, with a 0.6 s dwell (3.5 s after the fix). It waits only for a player standing in its lead column.
  - At real speed, my walk from the Model Center to the rink gate (35,27) went through, apart from Yilong's
    sight battle.
  - In `?fast=1`, the walker stalled on the rails at (11,24) for 57 s and gave up: the car moves at 30 ms per
    tile, and the planner treats it as absent.
  - There is a real friction for humans: the **west-loop layover (x 9–14) is directly south of the Model Center
    door (11,19)**, so the heal point's straight path south crosses the car's parking spot.
  - **Fix:**
    - Move the layover to x 3–8.
    - Paint a level-crossing stop line at x 9–14.
    - Make "A on the stopped car" offer a ride before the transit fix too (doors shut: "Not in service", the joke
      lands).
- **BUG-7 (P3).** The Act 2 credits roll under `air_travel`, but the segment log shows only `title` and
  `waterloo` in fast mode. Check that `air_travel` actually plays under the plane card at normal speed.

---

## 8. COMPARED TO RUBY/SAPPHIRE (gyms 5–6: Petalburg and Fortree, Route 118–120, Weather Institute, Mt. Pyre)

**What R/S's mid-game delivers that this stage does not yet:**
- Leaders that are the hardest fight of their stretch (Norman, Winona).
- A villain dungeon with a dozen grunts (the Weather Institute).
- Weather that changes *battles* as well as the overworld (the rain on Route 119 boosts Water moves). Here the
  whiteout is overworld-only.
- The rival met twice between gyms 5 and 6. Yilong appears once in Act 2.
- A legendary that is an event, with a cave, a level near the player's and a catch that matters.

**What this stage does better than the real thing:**
- Every gym room teaches a real idea the player must *do*. The dojo's exams cannot be passed without the rule.
- The side quests are each a small story about one idea (Goodhart at the transit desk, convolution at the post
  office).
- The route has more varied set pieces (the trestle, the whiteout, fishing holes, the plough).
- The villain arc moves through ordinary people's days (a commuter, a trucker, an intern) rather than grunts
  shouting.

---

## 9. TOP 15 CHANGES (in order of impact on quality)

| # | Change | Size | Refs |
|---|---|---|---|
| 1 | **Restage the pause meeting so no real person executes a policy:** lab heads greet in the lobby, fictional delegates turn the keys, the console is a "STOP DRILL" of the labs' own published if-then commitments; normal-case Sam; optional in-scene disclaimer card. | S–M | R-1, R-2 |
| 2 | **Re-level Act 2 and change the gate:** per-class first-try targets (leaders and bosses 55–80% typical, ≥ 90% when using the arena idea); Hinton 33–36, van den Oord 38–41, Uptime's Hound 36, LeNet 40; fix Yilong 3's failing gate. | S | L-1, T-4, BUG-4 |
| 3 | **Show the reveal:** hold the camera on a doubled-size board for 2–3 s, animate the run moving MENLO ▶ CASCADE, cut the narrating box; Tess states times, not intent. | S | S-1, BUG-1, S-4 |
| 4 | **Fix the tower's two misteachings:** 2F's mixer becomes a bottleneck (coarse quantised outline, not an average) and stranger fusion becomes a jam; 3F requires skip-1 at the bottom (or templates the text from the real order). | S–M | T-2, T-3, BUG-2 |
| 5 | **Make kata 3's exam learnable:** the practice grid fills cell by cell with its working; the worked rule is on the exam wall from the start. | S | T-1 |
| 6 | **1x readability pass on the dojo and tower:** Z plates renamed, light-on-dark boards, 2-tile scroll chips, EVAL badge clear of puzzle HUDs, odds-panel names. | S | A-1, A-6 |
| 7 | **Name who is missing at the table:** "INVITED 11 · ATTENDING 6", Roy's line, aide_c's line; reword SAFETY p.9 around verification. | S | S-2, S-3 |
| 8 | **Grow the relay station into a dungeon:** 3–4 sincere grunts and techs, a rack maze where the camera cone matters, dressed rooms, its own music. | M | L-2, AU-1, A-5 |
| 9 | **Dilated-taps arena for van den Oord** (hits from t−1, t−2, t−4, t−8 with a tree on the panel). | M | T-5 |
| 10 | **Add the Goodhart page** ("What the number can't see") for the transit desk and the relay station. | S | S-5 |
| 11 | **Hinton's two lines** (gradients ≠ understanding; not a pause advocate) and Jensen's line replaced. | S | T-7, S-6, R-3, R-4 |
| 12 | **Yilong's Act 2 turn:** a scene at the service centre or meeting lobby where he asks the player what to do; remove the duplicate plaque gag. | S | W-1 |
| 13 | **LeNet as an event:** drawn 2×3 cards, a wrong post costs a re-run of the press, the learned-stamps and average-subsampling lines, Lv40, a darker reveal. | S–M | T-6, T-8, L-1 |
| 14 | **Cut repetition and ice:** trim sorry, geese, Grok and 100% by a third; one Waterloo pond instead of three; fix "Eleven keys", "three digits", THE NEEDLE. | S | W-2, L-3, W-3–W-6 |
| 15 | **Art pass on the act's two weakest frames:** the Toronto ravine (reuse the Credit Gorge tiles), soft lamp glows at night, per-floor tower tints, a dressed conference hall; a lobby lift after 5F. | M | A-2, A-3, A-5, L-4, L-5 |

---

## 10. TWELVE ART ASSETS MOST WORTH GENERATING FOR STAGE 4 (ranked)

1. **The conference hall set**: a long table with colour-band name cards, the 12-keyhole console (lit and dark
   states), a big red lever, press tripods with a red tally light, the video screen, and the SCHEDULERS board as a
   proper 4×2 stamp. Built so a run's dot can travel across it. It is the act's climax stage.
2. **Lab delegate sprites (6)**: one lab colour band each, distinct silhouettes. They fix R-1 and A-4 at once.
3. **Toronto ravine and bridge stamp** in the Credit Gorge style: cliff edges, a frozen creek, a closed bridge
   with barriers and an anchor post.
4. **Relay station tileset**: rack rows behind glass, cable trays, breaker panels (on, off and pilot-lamp
   states), a camera with a view cone, louvre vents with a snow inflow, an UPTIME board.
5. **Dojo boards and plates**: light-on-dark chalkboard stamps for kata 3 and the gauntlet strips, plate tokens
   with large letter labels, scroll chips that show a matrix's shape at 2 tiles wide.
6. **Wave Tower per-floor dressing**: speaker stacks (2F), a stair rack and listener statue (3F), pipe columns
   with counters (4F), a stage and lanes (5F), plus a tinted tile variant for each.
7. **Night lamp glow texture**: a soft radial with 3–4 rings, in sodium and rink-white variants, for Toronto and
   Waterloo at night.
8. **LeNet's sorting room**: pigeonhole wall cards as big 2×3 grids, the iron press (idle and pressing frames),
   the letter chute with a "breath" animation strip, dust motes.
9. **Proxy-pilot console** (relay control room and Union Hall desk): a screen with OBJECTIVE/PERMISSIONS lines
   and a manual switch.
10. **Engineer Tess redrawn** as a Scorewell tester (lanyard, laptop, parka), front and overworld. She appears in
    four Act 2 scenes.
11. **Snowbank variety pack**: 3–4 bank shapes, a plough-cut wall, drift ramps, so roads stop being lined with
    identical blobs.
12. **Highway 401 road set**: four lanes with a median barrier, overhead sign gantries ("401 WEST / KITCHENER-
    WATERLOO"), stuck transports, and a jack-knife stamp.

Honourable mentions: a goose flock overlay (only if the geese are trimmed), the Capsule Inn capsules, the
co-op carpool in the ditch.

---

## Counts

- **P0: 0.** Nothing blocks a human player. The autopilot crash (BUG-5) blocks the 4b chain in tooling only.
Each finding is counted once: a bug that reproduces a finding is counted with it.

- **P1: 8.**
  - T-1: kata 3's exam.
  - T-2: 3F accepts reversed stairs (with BUG-2).
  - T-3: 2F's "average" mixer.
  - L-1: the level curve, the invisible leader rules (T-4) and Yilong 3's failing gate.
  - S-1: the off-screen reveal (with BUG-1).
  - S-2: the labs missing from the table.
  - R-1: real CEOs staged executing a pause.
  - A-1: dojo and tower readability.
- **P2: 26.** T-5, T-6, T-7, T-8, T-11, S-3, S-4, S-5, S-6, R-2, R-3, R-4, L-2, L-3, L-4, L-5, W-1, W-2,
  W-3 (= BUG-3), A-2, A-3, A-4, A-5, AU-1, BUG-4 (the progression test fails), BUG-5 (autopilot and 5F).
- **P3: 13.** T-9, T-10, S-7, S-8, R-5, R-6, W-4, W-5, W-6, A-6, BUG-6 (streetcar: friction, not a block),
  BUG-7, the duplicate `ice_lake` alias.

## Screenshot index (`docs/reviews/stage4/`)

| file | shows |
|---|---|
| `01_k1_z_labels_read_as_21_eval_clips_header.png` | Kata 1 cold: plates Z1–Z4 read as 21–24; EVAL badge clips "EXAM NO SENSEI"; one row off-screen |
| `02_k3_board_unreadable_1x_2xview.png` | Kata 3 at true 1x (2x nearest): "Y: W×X / G: dLOSS/dY" and the scroll chips illegible |
| `03_k3_table_4x.png` | Kata 3: "3 AND 2 DON'T MEET": the good mechanic; dark board text |
| `04_gauntlet_hall.png` | The gauntlet: strips with forward values; hint chalk after a failure |
| `05_hinton_lv36_vs_lv28.png` | Hinton's odds panel (truncated names) and the level gap: GLM Max Lv36 vs Dropout Lv28 |
| `06_f3_reversed_stairs_accepted.png` | 3F with stairs 8, 4, 2, 1 bottom to top: solved, with "each level reaches twice as far back as the one below" |
| `07_f2_all_at_once_mush.png` | 2F: "ALL 8 AT ONCE": the averaging mixer |
| `08_5f_gauntlet_lanes.png` | 5F wired 1, 2, 4: lanes not legible before walking; the fourth all-purple floor |
| `09_meeting_reveal_board_cropped.png` | The meeting's key reveal: the board cropped at the left edge during Tess's line |
| `10_meeting_generic_lab_heads.png` | "Dario Amodei: My key.": generic bodies at the console |
| `11_relay_room_sparse.png` | The relay cooling plant: a chiller, a console, crates, bare floor |
| `12_ravine_black_box.png` | Toronto's ravine as a black rectangle |
| `13_night_lamp_discs.png` | The night overlay: hard-edged lamp discs on the snow; Yilong at the rink |
| `14_transit_board_good.png` | ON TIME 100% / ROUTES 4 OF 9 / PILOT: PROXY with the streetcar: the act's best shown beat |
| `15_lenet_envelope.png` | LeNet's envelope with the UPRIGHT stamp's lit cells |
| `16_whiteout_good.png` | The whiteout and marker poles: a new mechanic, readable |
| `17_credit_gorge_good.png` | The Credit Gorge: the standard the Toronto ravine should meet |
| `18_act2_end_card.png` | The Act 2 credit roll |
