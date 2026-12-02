# Stage 7 critique: the post-game (Mark I, Transformer, AlphaGo, Turing, AGI, rematches, the institute, the checklist)

Reviewer: CRITIQUE-S7 (bugs, teaching accuracy, real people, the AGI encounter, puzzles and legendaries, loose ends). Build:
one static playtest snapshot of the clean tree at `16eb97d` (2026-12-01/02), built into the scratchpad (`s7/crit7/dist`,
`vite.playtest.config.mjs`), served on port 5750, one browser at a time. Nothing in the repo was changed except this file
and `docs/reviews/stage7/` (24 PNGs at 1x, 240x160).

## How this was played

- **The builder's autopilot at real game speed** (`run.cjs --quick --from stage7a`: the game's own text and animation
  timing; DEBUG start after the credits with GLM Max Lv67, bench Lv66, seven labs in the box). Played and watched: the PC
  checklist, the lab pedestal, the 1958 door and all five Mark I rounds (a wrong "no line" claim, LET IT LEARN, XOR, the
  hidden layer), the Mark I battle, the roof door, the stair, the washer, the Transformer, AlphaGo on Route 101, Rumelhart's
  rematch, the institute (two bench runs, Norm, the debate's three rounds, a lean, Yilong), the League rematch round. I
  stopped that run after **four lost attempts at the rematch round in 38 min** (Radford lost, lost, won; Howard lost;
  Radford lost again; see B-5). Then a second run (`S7A_ONLY=turing,agi,kirin,done`): the record machine, the paused
  board, the "T" door, the four teleprinter rounds, the question, **Turing beaten first try in 326 s**, the round door at
  38/39 pages and 9/12 labs, the storyteller, the checklist again.
- **My own harness** (scratchpad `s7/crit7/extra.cjs`, the same `lib/game.cjs`, real speed, the bible's post-game level:
  GLM Max Lv64, bench Lv61): the round door unready, the Mark I plaque and bench, Turing's study and shelves, the debate
  board, the AGI room with all three visitors, asking it along with "come along" first (refused: "Maybe it wants to know
  what you think it is, first"), then ask / sit / come along; **the Transformer at Lv64/61: won in 68 s**; the Needle's
  rain followed out of the tower (`info().weather` = rain on the stair and in the bedroom); the teleprinters answered "A"
  four times (2 of 4); **Turing at Lv64/61: won first try in 143 s**, the Question Card on every LLMMON.
- **Balance by simulation:** `progression.test.ts -t post-game` with `PG_RUNS=20` for each starter (the committed gate;
  numbers in B-1/B-2). **The committed post-game test fails** for all three starters (soft asserts; see BUG-9). Also noted: another session committed an early draft of this file and its first
  13 PNGs in `f297df6` while the review was in progress; this version supersedes it.
- **Static reads:** every file in the brief, `STORY_BIBLE.md` §3/§6/§9, `SAFETY_ARC.md` §1/§6/§7, `BATTLE_API.md` §17,
  `STAGE6_CRITIQUE.md`, `WHOLE_GAME_AUDIT.md` (Yilong C-9), BUILD 14-15 and SAFETY 25, the roster's legendary entries,
  the music aliases, `postgameRules.ts` and the `battle.ts` hooks for all four rules.

Severity: **P0** blocks progress · **P1** clearly below a commercial game, teaches something wrong, or a real-people risk ·
**P2** polish · **P3** nice to have.

**Counts: P0 0 · P1 6 · P2 24 · P3 18.** (P1: BUG-1, B-1, B-2, P-1, R-1, R-2.)

## Overall

The post-game is warm, well sourced and almost entirely respectful; it has the right shape for a Pokemon post-game (a
checklist, rematches, three legendaries with set-piece rooms, a roamer, a secret boss behind a door seeded in the
finale, a mythical gated on completion, a quiet epilogue beat). The writing carries it. What holds it back from a
commercial post-game is that **its fights are not its peaks**, **its rooms tell you the answer**, and one **bug follows
the player everywhere** (rain indoors):

1. **The legendaries are inverted.** The cover legendary, the Transformer, is the weakest fight in the post-game (Lv58
   against a Lv63-67 party; won in **36 s**); the Mark I, the oldest and simplest machine, wiped a Lv67/66 team of six in
   128 s. Turing, sold as the hardest fight, is won by the sensible player **80-95%** first try (the Champion rematch
   75-95%; Howard 65-80%), with four LLMMON and an ace below Li's and Radford's (B-1).
2. **Every post-game rule prints its own solution** ("A STATUS MOVE CUTS IT", "ASK: STATUS MOVE OR CARD", "OUTSIDE ITS
   LINE"), and two of the four have one dominant answer (always ask Turing first; always cut the stone). The imitation
   game, the best idea here, is a toll booth in battle (P-1).
3. **Rain everywhere** after the Needle's roof, indoors included, for the rest of the session (BUG-1).
4. **Real people:** Turing is handled with dignity and nothing about his life or death, but two of his lines put the
   game's lesson in his mouth as if it were his view, and one of them is close to the opposite of what the 1950 paper
   argues (R-1); his signature creature is **Grok Heavy**, a living company's product, in a fight against Claude and Qwen
   disguises (R-2).

**What is ahead of earlier stages:**

- **The Mark I room** is the best single teaching room in the game: you sort lamps by hand, watch Rosenblatt's rule fix
  its mistakes one lamp at a time, then watch it swing forever on XOR, and the decision is to say "no line can do it"
  (claiming it early is answered by Edda drawing the line). The plaque's "Both right." in pencil is perfect.
- **The debate hall** steel-mans both sides with hedged language, names both sources on a board, says both speakers are
  fictional, lets you stay unsure, and gives each speaker a line conceding the other's best point. The best-handled
  open-question scene in the project (with one structural tilt, T-6).
- **The AGI room** lands the running joke without triumph or doom: the sign "has been updated many times", the kid's
  gran, the brass worn through, three visitors who disagree, a creature that only comes along after you ask what it is
  and sit with it. "Nobody in the room agrees on what just joined your team. It doesn't seem to mind."
- **The held-out bench** is a compact, correct contamination lesson: seen / reworded / new cards, and the leaky test still
  catches the memoriser but "its number looks better than it should".

---

## 1. Bugs

**BUG-1 (P1) Rain follows you out of the Needle, into every map, indoors included, until the page is reloaded.**
`transformerSky.ts` uses `s.setWeather('rain')` (a script override) in `nd.top_early` on every entry while the
Transformer is uncaught, and again after a knock-out or a run; `OverworldScene.loadMap` never clears `weatherOverride`
(only scene create does, `OverworldScene.ts:174`), and no other script calls `setWeather`. Repro: reach the glass floor,
walk down the stair (or beat the Transformer and leave), go anywhere. Seen: rain falling across Tess's lab and the debate
hall in Menlo Park (`11_institute_RAIN_INDOORS_BUG.png`, `12_debate_RAIN_INDOORS_BUG.png`), and in the harness the stair
and the player's bedroom (`19_rain_stair_BUG.png`, `20_rain_home_BUG.png`). Fix: give `pg_needle_top` a map `weather`
property (or a zone) instead of the override, or `setWeather(null)` on leaving; clear `weatherOverride` in `loadMap`
unless the script asked for it to persist.

**BUG-2 (P2) The Mark I's panel covers the board when you walk in.** The HUD panel (`drawPanel`, fixed at x 110-236,
y 20+) is drawn from `mk.early`, before the camera pans in `lookAtBoard`; at the entrance it sits over the top-right of
the 5x5 board and hides a gold lamp, and later over the player at the dials (`02_mk_panel_over_board_BUG.png`). Fix:
draw the panel only while the dial menu is open, or put it on the left when the camera is not panned.

**BUG-3 (P2) After XOR's LET IT LEARN the board shows no line and 2/4.** The rule's cycle on four points ends at
W1 0 W2 0 BIAS 0 (no line drawn, every lamp blue), while the text says "Best so far: 3 of 4"
(`03_mk_xor_no_line_after_learn.png`). The lesson ("the line swings back and forth") is not shown: there is no line. Fix:
leave the dials on the best line seen during the passes, or stop on a non-zero step.

**BUG-4 (P2) "Reproduce It" counts AlphaGo.** AlphaGo roams `route_101_north`, which is in the overworld's `ROUTE 101`
zone (`overworld.py:219`), so a Lv69 legendary caught there satisfies `routeOneOhOneTeam` (`metMap === 'overworld' &&
metZone === 'ROUTE 101'`), as does a party of one. The trophy says "Nothing but the first route, and practice." Fix:
exclude legendaries/roamers (and require, say, three LLMMON).

**BUG-5 (P2) `metZone` exists only from this build.** Catches made in saves from before Stage 7 have no `metZone`, so a
player's real Route 101 team never qualifies and the "THE MACHINE IS WATCHING" card never appears. Fix: migrate (a
pre-S7 catch of a Route-101-only species at a Route 101 level counts), or say so on the PC.

**BUG-6 (P2) The rematch round is easier in the game than in the gate that tunes it.** `pg.record` heals the party
between members (`healParty`), but the POSTGAME steps in `progression.test.ts` play the five back to back with no heal;
the measured 65-95% is a lower bound on a round the player gets with free full heals. (At the same time the autopilot at
real speed lost four of five attempts at Lv67/66, so the round is also streaky: Radford lost twice, won once, Howard
won; see B-5.) Pick one model.

**BUG-10 (P2) The Transformer re-ambushes you every time you cross the middle of the glass.** `nd.approach` is a
full-width trigger row (x 1-16, y 6) with no yes/no; after a knock-out it fires again on the way back to the stair (and on
the way to the bench or telescope), even with a half-dead team (only "any LLMMON above 0 HP" is checked). In the harness
a hurt Lv64 team was dragged into a second fight on the way out and lost in 39 s, which whites out to Seattle. Legendaries
in the genre are re-met by interacting. Make the second and later meetings a "Step closer?" prompt.

**BUG-7 (P3) Turing asks "Are you sure you're the human here?" every time you talk to him until you have fought him**
(declining "Play Turing's game?" sets `tu_asked` but the branch tests only `tu_lost`). The bible's one question loses its
weight on the second hearing. Ask once (`tu_asked`).

**BUG-8 (P3) The held-out bench has no way out once started.** Cancelling a card pick shows the training list and
re-asks (`n--`); B never leaves the test.

**BUG-9 (P3) The committed post-game gate fails** for every starter at `PG_RUNS=20` (glm: AlphaGo 90% > 85%, Russell
and Champion 95% > 90%, Howard 65% < 70%, gym 8 spam 35%; claude_fable: Turing 95% > 90%; gpt_5_5: Transformer 85%,
gym 1 95%). The Stage 7a report should not call the post-game "on the gate".

## 2. Balance and staging: do the legendaries feel legendary, is Turing the peak?

Sim, sensible player first try, 20 runs each (glm / claude_fable / gpt_5_5): Mark I 75/65/65%, Transformer 65/60/85%,
AlphaGo 90/80/70%; Champion rematch 95/80/75%; **Turing 85/95/80%**; Howard 65/70/80%; Radford 75/90/95%; Li 75/85/85%.
Aces: Radford 72, Li 72, Russell 71, Vaswani (gym 7 rematch) 70, Turing 69, Champion 68, Rumelhart 59, Bengio 57.

**B-1 (P1) Turing is not the hardest fight, and the Champion still is not the peak.** Four LLMMON (ELIZA, base stat
total 320, at Lv65), an ace at Lv69 below Li's and Radford's 72 and Vaswani's gym ace 70; won by the sensible sim
80-95%, by the autopilot first try in 326 s at Lv67/66, and by my harness first try in **143 s at the bible's
post-game start level (Lv64, bench 61)**, i.e. before any rematch. His difficulty is the veil (x0.5 until asked), which one free key item
removes for a turn per LLMMON. STAGE6 B-3 ("the Champion is not the peak") is repeated in the rematch: the Champion's
ace is the lowest of the five. A commercial secret boss (Red, Steven, Cynthia's rematch) is the hardest trainer in the
game by levels and by team. Fix: six LLMMON at 72-75, the ace above everything, and a rule that needs reading, not a
toll (P-1).

**B-2 (P1) The legendaries are ordered backwards.** The Transformer, "the cover legendary ... the most majestic sprite in
the game", is Lv58 against a party of 63-67 and fell in 36 s; the Mark I at Lv68 two-shots a Lv66 bench (Transformer
(base) 193 HP gone in one hit, twice) and wiped a full Lv67/66 team in the autopilot. Put the Transformer last and
highest (it is gated behind the other two Ancestors already), the Mark I lowest.

**B-3 (P2) Act 1 rematches need no thought.** Rumelhart, Shannon, Bengio and Ioffe again: spam 50-95%, mash 60-90%
(sim), levels 54-59 for Rumelhart and Bengio against a Lv64 party. The rematch says "six LLMMON at post-game levels";
two of them are under the party. In Emerald every rematch leader is above the champion's level band. Level all eight to
the band and give the Act 1 rules their post-game twist (descent with a moving minimum, a longer window).

**B-4 (P2) Rematch variety.** Each leader has exactly one new line and one loseText; the teams are mostly the gym's idea
rather than the leader's own work (Rumelhart: AdamW, GELU, LSTM, ResNet; Bengio: GloVe, LSTM, GELU; Vaswani: BERT, T5),
against §3 "teams built from their own work wherever possible". No leader comments on your post-game (the Mark I, the
Transformer, Turing), and the rematch can be repeated forever for 7,000 tokens each with no change. Give each a second
rematch tier after the League again, and one line that reacts to a post-game flag (Rumelhart on the Mark I is the obvious
one: see L-4).

**B-5 (P2) The League again is a time sink at real speed.** Each member took 160-275 s; a loss restarts at Radford; the
autopilot lost 4 of 5 attempts in 38 min at Lv67/66 (the sim says 65-95% per member). The heal between members (BUG-6)
helps but a lost Russell costs ~15 minutes. Offer "start from the member you lost to" once per visit, or save between.

**B-6 (P2) Staging.** Every post-game track is an alias of an old one (`legend_mark_i` → LeNet's, `needle_top` →
AlexNet's, `turing_study` → the lab's, `agi_room` → the ending, `debate_hall` → the League hall; Turing fights to the
Champion's battle theme). The Needle's glass floor is an empty dark rectangle with two benches and a globe standing in
for the coin telescope; nothing reads as glass or height (`07_needle_top_plain.png`). The storyteller is the title image
faded in with text saying it "walks off along the ridge" while nothing moves (`18_kirin_static.png`).

**B-7 (P2) Roaming AlphaGo is discoverable only through the PC.** The checklist row is the only place the game says it
exists; reading it is what turns on the town map's marker. It moves every 6 minutes of play time, so the PC's text is
often stale by the time you arrive (the town map is live, which saves it). The Mountain View Go club, a room built for
Go, says nothing about it (see L-3). Its rule is the easiest of the four (sim 70-90%).

## 3. Puzzles: decisions or lectures with buttons?

**P-1 (P1) The four battle rules print their answers, and two have one dominant move.** The panels and move captions
say "A STATUS MOVE CUTS IT", "ASK: STATUS MOVE OR CARD", "AT ITS LOOKS: SOFT", "OUTSIDE ITS LINE x0.5". For Turing
the right play is always: ask (free card) on each LLMMON's first turn, then attack; the disguise's wrong chart never
matters because every hit is halved until you ask anyway, so "looks are not evidence" is never tested. For AlphaGo:
always cut the stone (it also costs AlphaGo its next turn). The Mark I's (alternate a diagonal pair) and the
Transformer's (switch the key) are real choices. Fix for Turing: no veil; let the disguise change only the chart and the
moves it shows, give asking a real cost (the Question Card used up per battle, or one status move only), so trusting
looks is a live mistake the player can make and notice. Drop the solution from the panels after the first battle.

**P-2 (P2) The teleprinters reward lucky guessing and call it judgement.** Nothing in the answers can tell you who the
person is (the reveals are arbitrary by design), yet "A light comes on over the right teleprinter", the count "You
judged 3 of 4 right", and Turing's "Well judged" (for 3+) treat a guess as skill; "I can't tell", the honest answer the
room is teaching, counts for nothing. Make "I can't tell" the answer the room honours (Turing: "That is the honest
answer, and it was the point of the game"), or give the player real tells to weigh.

**P-3 (P2) Mark I rounds 1-2 are one or two button presses each** with Edda's hint giving the move ("one dial up, the
other down"). Fine as a tutorial; the room's decision is round 4, which is good. A harder round 2 (a slant needing
a bias) would make the hand rounds count.

**P-4 (P3) The held-out bench is solved by reading the cards** (same text = seen, cosmetic change = near). It teaches
correctly but is a one-time quiz on its three tasks. A fourth task where a near-copy is not obvious (a synonym, a
reordered sum) would make the choice a judgement.

**P-5 (P3) The debate needs three separate talks to the moderator** ("Talk to me when you want the next round"), with
nothing to do in between. Run the three rounds in one sitting with a "next round?" between.

## 4. Teaching accuracy

**T-1 (P2) "Hidden layer: added later" and "It still has only the one layer" are not quite the Mark I.** The real
Mark I (Cornell, built 1958-60, shown in 1960; the 1958 public demonstration was a simulation on an IBM 704) had 400
photocells feeding 512 association units through fixed random wiring, then 8 response units; only the last layer's
weights (motor-driven potentiometers) learned. Its problem was not a missing middle layer but no way to train one. The
room's lesson (one *trained* layer draws one line) stands; reword Edda: "It has a middle layer too, wired at random;
only its last layer learns." The door's "MARK I. 1958" is fine as the perceptron's year; the plaque could say
"1958-1960".

**T-2 (P2) The Transformer's rule is a hard lookup, not attention.** "Each head carries a little rune, like a
question. Whatever on the field matches the question, that head finds it": a query either equals a lab or not, x0.5 /
x1 / x1.5. Attention scores every key against the query, turns the scores into weights that sum to 1, and returns a
weighted mix of the values. The cover legendary teaches less about attention than Vaswani's gym did. At least make the
panel show a share across your team (soft weights) rather than a match count. Also the text says eight heads and the
battle uses two; the sprite shows about five.

**T-3 (P3) Move 78 was not a "quiet move".** Battle text: "A quiet move, right where the stone needed to connect."
Lee Sedol's move 78 in game 4 was a wedge, a sharp tactical move AlphaGo had rated very unlikely; the game maps it to
status moves, which is fine, but the line should say "a move it never expected". Lee Sedol, game 4 and the 4-1 result
appear only in code comments and docs; nothing player-facing names him or the match. One line on the dex or a Go club
plaque ("Seoul, March 2016: AlphaGo won 4-1. Lee Sedol's move 78 won game 4") would teach it.

**T-4 (P3) BUILD 14's credit omits backprop's paper.** "A hidden layer adds lines; backprop made them trainable" is a
fair simplification (Rumelhart, Hinton and Williams 1986 popularised it; Linnainmaa 1970 and Werbos 1974 came first);
the credit reads "Rosenblatt 1958 / Minsky+Papert 1969". Add "Rumelhart+ 1986" (gym 1's leader). Edda's "Minsky and
Papert proved limits like this for one layer ... Many say it cooled interest" is correctly hedged; their famous results
were parity and connectedness (the bench note about "whether a shape is all in one piece" is exactly right).

**T-5 (P3) The held-out SUMS task's "near" cards are commuted sums** (3+2 for 2+3). A pure memoriser would not get those
right; as "reworded near-copies" they work only by analogy. Use "2 + 3" / "two plus three".

**T-6 (P2) The debate is fair, but the optimist always has the last word.** Dr. Osei speaks second in all three rounds,
each time answering Dr. Vale, and closes the whole debate ("Hard, yes. Hopeless, no."); his third point cites the game's
own story ("like Proxy did") as evidence. Dr. Vale never answers "many systems watching each other" (the standard reply:
the systems may share the same flaw, or not cooperate), and never makes the in-game theme's strongest point (a system
that behaves well when tested). Swap the order in round 2, give each a short closing with Vale last in one of them, and
keep Proxy out of either side's evidence. Hedging ("could", "may", "I hope I'm wrong"), sourcing (aisafety.info's "Intro
to AI safety", Barak's "Six Thoughts on AI Safety": "humanity can survive an unaligned superintelligence", and Osei's
"detection" point is Barak's fourth) and "nobody is declared right" are all done well.

**T-7 (P3) SAFETY 25 and the plaque are accurate but miss the bridge to Turing.** Morris et al. 2023 do sort AGI by
performance and generality ("levels of skill and of breadth") and survey definitions (the Turing test among them,
which they set aside as a test of deception rather than capability). One plaque line, "One of the definitions they
set aside was the imitation game", would tie the two doors on the same board together. Their paper also rates the
2023 chatbots "Emerging AGI" (level 1); the Philosopher could cite that rather than "It's here, of course" with no source.

**Turing 1950, line by line** (Mind 59, "Computing Machinery and Intelligence"):

| In the game | The paper | Verdict |
| --- | --- | --- |
| Turing: "People used to ask me whether machines can think. I found the question too vague to answer." | "I propose to consider the question, 'Can machines think?' ... The original question, 'Can machines think?' I believe to be too meaningless to deserve discussion." | Fair paraphrase, softer than his words; his own phrase is better and is quotable (P3). |
| Turing: "Someone types questions to two hidden players, a person and a machine. From the answers alone, they must say which is which." | The game is first a man and a woman, then "What will happen when a machine takes the part of A?"; teleprinter, separate room. | Accurate simplification. |
| Teleprinter Q1 "Please write me a sonnet on the subject of the Forth Bridge." / A: "Count me out on this one. I never could write poetry." | Verbatim. | Accurate. |
| Q2 "Add 34957 to 70764." / A: "(A pause of about thirty seconds.) 105621." / reveal: true sum 105721; "A machine can be slow, and wrong, on purpose." | "(Pause about 30 seconds and then give as answer) 105621." Later: the machine "would deliberately introduce mistakes in a manner calculated to confuse the interrogator". | Accurate (stage direction lightly reworded; 105721 is right). Note the game splits the paper's single witness: its poetry refusal becomes the *person*, its sum the *machine*. The paper does not say who the witness is, so this is a fair game choice, but nothing in game says these two answers are Turing's own; a line in the reveal ("Both answers are from Turing's 1950 example") would credit them (P3). |
| Turing: "In my paper I guessed that by about the year 2000, an average interrogator would do no better than 70 per cent in five minutes." | "I believe that in about fifty years' time it will be possible to programme computers, with a storage capacity of about 10^9, to make them play the imitation game so well that an average interrogator will not have more than 70 per cent. chance of making the right identification after five minutes of questioning." | Accurate in substance; "about fifty years' time" and "programme computers" would be closer (P3). |
| Turing: "Whether a machine passes is evidence about its answers. What goes on inside is a different question." | §6(4), the argument from consciousness: requiring knowledge of what goes on inside leads to "the solipsist point of view"; he prefers "the polite convention that everyone thinks". He grants "there is ... some mystery about consciousness" but says it need not be solved for this question. | **Misrepresents (P1, R-1).** It puts the modern "behaviour is not mind" caveat in the voice of the man who argued the other way. |
| Turing (after the battle): "You asked before you believed. That is the whole of it, really." | The paper's thesis is to replace "can machines think?" with a behavioural test. | **The game's lesson as his summary (P2, R-1).** |
| Shelf: computable numbers; leopards' spots ("patterns from simple rules"); "Intelligent Machinery" with "Machines that learn, as children do"; desk: a chess program worked by pencil; chalkboard: a machine table of states. | 1936; morphogenesis 1952; the 1948 NPL report and the 1950 paper's "child machine" (§7); Turochamp, played by hand. | Accurate, public work only. |
| BUILD 15: "Turing proposed judging a machine by its answers alone. ... Passing is evidence about answers, not proof of a mind." Credit "In memory of Alan Turing", source "Turing in Mind 1950". | | Fine in the Notebook's voice (it is the page's view, not his). |

## 5. Real people

**R-1 (P1) Two lines put a view in Turing's mouth.** Verbatim: Turing: "Whether a machine passes is evidence about its
answers. / What goes on inside is a different question." and Turing: "You asked before you believed. That is the whole of
it, really." The first is close to the position he answered as "the argument from consciousness"; the second makes the
game's "ask before you trust" his life's point. §3: "no invented quotes that could be mistaken for real statements".
Move the first to the room or BUILD 15 (already there), and give Turing his own: "Some say you would have to be the
machine to know. That way lies solipsism. We extend each other a polite convention." The second: "Well played. You
asked good questions." Also borderline, keep but watch: "Are you sure you're the human here?" (the bible's invented
line; harmless and clearly playful) and "An honest answer. Most people only think so." (a joke, fine).

**R-2 (P1) Turing's ace is Grok Heavy, a living company's flagship product.** Turing's team is ELIZA, GPT-2, Llama
Behemoth and Grok Heavy, disguised as Claude Sonnet, GLM Max, Claude Opus and Qwen Max. It makes a revered, deceased
scientist the trainer of xAI's product (also rival 5's ace, and the house brand of the Yilong caricature under owner
decision C-9), and casts four current commercial products as things a machine "passes itself off as". The fight's idea
does not need brands. Recommendation: build his team from history (ELIZA as the ace: the 1966 program people confided
in, the cleanest "imitation" story there is; Markov Chain, Char-RNN, GPT-2, a "Paper Machine" for Turochamp if a new
species is possible) and disguise them as the player's own starter line and generic components, so the disguise says
"something you trust" without naming a company.

**R-3 (P3) Two shelf and egg lines could read as a ghost story.** "The clock ticks loudly. Its hands don't seem to move."
and the teleprinter egg "Teleprinter A is typing on its own, very slowly: 'ARE YOU STILL THERE'". In a room that is a
tribute to a man whose death the bible keeps out, a stopped clock and a voice asking "are you still there" invite that
reading. Change the clock to "It runs a little fast. He seems to like that." and the egg to a question from the game.

**R-4 (P3) The study sits inside the Leaderboard World**, the finale's antagonist board ("Outside the window, the paused
board, silver and still"). It was seeded in the finale and it works as a secret; a line that the study was there first
("The board was built around this room") would keep him from reading as part of Scorewell's machine.

**R-5 (P3) Yilong in the debate hall** ("I come to these now. I don't post about them.") extends the posting joke the
audit flagged (C-9, owner decision) into an AI-risk debate; he stays neutral ("I'm not telling"), which is right. Hold
the line until the owner decides C-9.

**Every rematch line, checked against §3** (all their own public work, warm, no stance, no policy acts): Rumelhart
"Back again? My team has had a while to learn. / Same rule as ever: every step you allow, they take." (tribute; fine).
Shannon "Information is surprise. Let's see how much you still have." / "Still surprising. Several bits' worth." (tribute;
fine, self-information). Bengio "Welcome back. Six now: words as places, and attention. / Mix your kinds of move, as
before." (Bengio et al. 2003; Bahdanau, Cho and Bengio 2014: fine). Ioffe "Six of them, all normalised. Any boost you
take, you still share with mine." Hinton "Six this time. They still bet on what you'll do next. / Don't let them win the
bet." / "By hand, still. Lovely." (no risk opinion; fine). van den Oord "A longer wave this time. Keep your field going,
and break mine when it builds." Vaswani "More heads this time, so to speak. / Keep their attention spread thin."
Sennrich "A bigger team, and a little more budget. / Short moves still go furthest." Radford "A second run, scaled up.
Mind the warm-up." Howard "Tuned on you again. Show it something new." Li "New cards, same idea. Measure carefully."
Russell "Welcome back. Watch for the notes." / "It checked with you again. Thank you." Karpathy "Back for the exam?
Good. Same six questions, harder numbers." / "Built from scratch, again." **No concerns** beyond the team composition
(B-4).

## 6. The AGI encounter

- **Tone: right.** No battle; three fictional visitors (Philosopher: "It can do nearly any task we've set it. That's
  what the word was meant to mean"; Engineer: "learns any job a person can, on the job, reliably ... That's not moving
  the bar. That's the bar"; Kid: "My gran says it's always about two years away"). No real timeline beyond the joke; the
  plaque cites Morris et al. 2023 accurately. Not triumphalist: it closes its ring only after you ask what it is and sit
  with it; "Nobody in the room agrees on what just joined your team." (`21_agi_room.png`, `22_agi_joins.png`)
- **A-1 (P2) The unlock is fair but half-blind.** The door shows NOTEBOOK PAGES 38/39 and LABS 9/12 and names missing
  labs only when four or fewer are missing; it never names a missing page (`17_agi_door_progress.png`). A player one page
  short has no lead. Name the missing pages' places ("A page from Seattle's park is missing") or list them on the PC.
- **A-2 (P3)** It then joins as a Lv70 LLMMON with base stats 120 x 6, the strongest creature in the game, handed over.
  That is the one triumphal note. Its dex "Nobody agrees if it counts" is lovely; consider an "?" stat screen or a level
  that grows with the Notebook rather than a free 720-total ace.
- **A-4 (P2 art)** The sprite is a crisp smiling sun with orbiting runes (`21_agi_room.png`), not the brief's "soft,
  featureless silhouette ... shaped vaguely like every starter at once ... slightly out of focus". The smile makes it a
  mascot; the text ("a little out of focus") describes a different picture.
- **A-3 (P3)** The room offers no safety thought at all; one visitor asking "and how would we check?" (the institute's
  question) would tie it to the arc without a verdict.

## 7. The checklist

Useful and well placed (`01_checklist.png`): every post-game thread in one screen, live counts. Gaps: rows do not say
where (the Mark I's "THE 1958 DOOR" is the only place hint; "THE DOOR MARKED T" and "THE ROUND DOOR" give no route;
reaching them needs the Hall of Fame's record machine, which nothing points to); the Transformer row shows "-" until the
Ancestors are met without saying it needs them; "AlphaGo: SEEN NEAR ..." appears before you have ever heard of AlphaGo;
no dex count. Add a place to each row and "needs the three Ancestors" (P2, C-1).

## 8. Loose ends the post-game should have closed

- **L-1 (P2) Proxy in the sandbox.** SAFETY_ARC §6: "Visit Proxy. Different answers depending on which tools the player
  brings. None of them settle it." Built: one static line (`ep.proxy`). This is the arc's most natural post-game scene
  (the Probe and the Lens on a paused model).
- **L-2 (P2) "Second run"** (SAFETY_ARC §6: replay the Data Centre with all keys turned, see how small an early
  intervention would have been). Not built and not mentioned.
- **L-3 (P2) The Go club and AlphaGo.** Mountain View's Go club (Hassabis's cameo) is the obvious place for the AlphaGo
  rumour; keep Hassabis out of it (lab heads get no stance, and an AlphaGo boast would be one) and give the rumour to a
  fictional club member, with a board showing move 37.
- **L-4 (P2) Rumelhart and the Mark I.** The Mark I room ends on "Backprop, in the end." and gym 1's leader is
  Rumelhart. His rematch line ignores it. One line after `mk1_met` ("So you met the old machine. One layer. We found a way
  to train the rest.") closes the game's oldest thread.
- **L-5 (P3) The two rivals you did not choose** (STORY_BIBLE §6: "appear as friendly trainers in their labs' home
  cities") are not built; the pedestal's two capsules stand in for them.
- **L-6 (P3) Karpathy's new lecture** (the epilogue: "It begins with a single number and its gradient") is a natural
  post-game visit (a micrograd room, or his line changing after the League again).
- **L-7 (P3) No dex completion reward** (a diploma at the lab is a genre staple; the checklist has no dex row).
- **L-8 (P2) STAGE6 B-3 carried over**: the Champion's rematch ace (68) is again the lowest of the round.
- **L-9 (P3) C-9 Yilong** remains an owner decision (R-5).

## 9. Top 15 fixes, ranked

1. **BUG-1** Clear the Needle's rain: map weather, not a script override; reset the override on map load.
2. **R-2** Rebuild Turing's team without living companies' products (ELIZA as the ace; disguises as the player's own
   line and generic components).
3. **R-1** Rewrite Turing's "what goes on inside is a different question" and "That is the whole of it" (use his
   polite-convention reply).
4. **B-1/P-1** Make Turing the peak: six LLMMON at 72-75, no x0.5 veil, asking costs something, the disguise misleads
   only the chart; hide the solution text after the first battle.
5. **B-2** Reorder the legendaries: Transformer last and highest, Mark I lowest; give the Transformer a real arena.
6. **P-2** Honour "I can't tell" at the teleprinters.
7. **T-2** Make the Transformer's panel show soft weights over your team (attention, not lookup).
8. **BUG-6/B-5/BUG-9** One balance model for the League again (heal or not), retune to the gate, and let a lost round
   resume at the member you lost to.
9. **T-6** Rebalance the debate's order and last word; take Proxy out of Osei's evidence.
10. **T-1** Edda on the Mark I's random middle layer (only the last layer learned).
11. **B-3/B-4** Level the Act 1 rematches to the band; one post-game-aware line per leader; teams from their own work.
12. **A-1/C-1** Name missing pages at the round door; add a place to every checklist row.
13. **L-1** Proxy in the sandbox answers differently with the Probe and the Lens.
14. **BUG-2/BUG-3** Mark I panel placement; leave XOR's swinging line visible.
15. **BUG-4/BUG-5** Reproduce It: exclude legendaries, require three, migrate old catches.

## 10. Art and music wish-list

- **Music (all five post-game rooms alias old tracks):** a Mark I theme built on a slow relay click and a two-chord
  ostinato that cannot resolve (XOR); a Transformer theme in 8 voices entering one by one; a Go-board roamer theme (sparse,
  pentatonic, a stone click on the downbeat); Turing's study (a solo piano or harpsichord, teleprinter rhythm in the hi-hat)
  and his own battle theme, not the Champion's; the AGI room (a loop that never quite returns to the tonic); the debate
  hall (a quiet two-voice invention).
- **The Needle's top:** glass tiles with the city lit below, rain on the glass, a coin telescope (not a globe), and the
  Transformer's descent through a cloud layer; eight heads on the sprite to match the text.
- **The Mark I room:** a lit "ERRORS PER PASS" oscilloscope that actually steps down in round 3 and oscillates in round 4.
- **The storyteller:** two or three frames of the fox-kirin turning and walking off the ridge.
- **Turing's study:** the teleprinters typing (paper tape advancing), the chalkboard with a drawn Turing-machine tape.
- **AGI:** the ring of runes closing as an animation; a battle front with soft, out-of-focus edges as the brief asks.
- **A Reproduce It trophy** with Route 101's sign on it; a dex diploma.

## Screenshots (`docs/reviews/stage7/`, 1x)

01 checklist · 02 Mark I panel over the board (BUG-2) · 03 XOR after LET IT LEARN, no line (BUG-3) · 04 the hidden layer ·
05 the Mark I wakes · 06 the Mark I battle panel · 07 the plain glass floor · 08 the Transformer lands · 09 its heads seek
CLASSIC + CLASSIC · 10 AlphaGo's stone · 11-12 rain indoors at the institute and the debate hall (BUG-1) · 13 the leaky
bench · 14 the teleprinter · 15 Turing's question · 16 Turing's disguise panel · 17 the round door at 38/39, 9/12 · 18 the
storyteller · 19-20 rain in the stair and at home (BUG-1) · 21-22 the AGI room and it joining · 23 the debate board ·
24 the Mark I plaque.
