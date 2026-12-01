# Whole-game audit: teaching accuracy, AI safety, real people, consistency (AUDIT-S7B)

Scope: every player-visible string in the main game as of 2026-12-01 (Acts 1-3, the Summit, the League, the
Leaderboard finale, the epilogue, credits, ABOUT), read against `docs/STORY_BIBLE.md` §3, `docs/SAFETY_ARC.md` §3/§7
and the six stage critiques. Post-game files being added in parallel (S7A: Turing, legendaries, institute, rematches)
are out of scope.

## How this was done

- `tools/maps/extract_text.py` (new, read-only, re-runnable) pulls every prose-looking string literal from
  `src/game/**/*.ts` (tests and generated code excluded) and inline `text=` signs in `tools/maps/*.py`, one row per
  string: `file:line <TAB> nearest key <TAB> text`.
  - `python3 tools/maps/extract_text.py` : everything (about 13,000 rows).
  - `-g REGEX` : filter rows by text.
  - `--people` : rows that name a real person, lab or product (the name list is in the script; extend it).
  - `--calls REGEX` : every `line(s, SPEAKER, ...)` box whose speaker matches, with the speaker resolved from the
    file's constants. This is the exact list of lines spoken by real people.
  - `--speakers` : adds an approximate "last speaker seen" column to every row (heuristic; use `--calls` for exact).
- Read in full: all 37 Notebook pages; every gym (1-8) puzzle, leader and trainer text; the League rooms, the
  Champion's exam, the arena rule texts (`battle/core/arena.ts`); the roster's 109 dex entries and paper credits;
  every item and move description; the museum, AlexNet and LeNet exhibits; every real-person line (`--calls`, 317
  boxes) and every line naming a real person or organisation (`--people`, 366 rows; both in the appendix).
- Safety scenes: the EVAL expo, the SFO press event, the 401 relay station, the Waterloo stop drill, Lantern Lab,
  Cascade, the Summit lodge, the finale and epilogue (keyword pass over about 4,000 rows plus targeted reads).
- Numbers re-checked by hand: bits for 1/2, 1/4, 1/8; 0.8^4 = 0.41, 1.2^4 = 2.07; receptive fields 1+1+2+4+8 = 16,
  1+1+2+4 = 8, kernel-3 dilations 1/3/9 reach 27; plain stairs need 15 levels for 16; いちご = 3 x 3 bytes, twice = 18;
  🍓 = 4 UTF-8 bytes; AlexNet 15.3% vs 26.2% top-5, 2 x GTX 580 3 GB, 5-6 days, 60M parameters, 1.2M images, ReLU about
  6x faster (the paper's CIFAR-10 test); ENIAC 1946, about 18,000 tubes, 30 tons, its six programmers; Mark I
  Perceptron 20 x 20 photocells; Harvard Mark II moth, September 1947; ELIZA 1966; batch norm, He init and ResNet all
  2015; Firth 1957; Linnainmaa 1970, Werbos 1974, Rumelhart/Hinton/Williams 1986 (Nature 323); LeCun et al. 1989 and
  1998; Bengio et al. 2003; WaveNet 2016; the Transformer's eight authors in paper order; Sennrich et al. 2016 and GPT-2's
  byte-level start; the arena multipliers in `data/trainers.ts` against what leaders say about them.
- Not possible here: the session has no web access (aisafety.info and karpathy.ai do not resolve), so the
  aisafety.info step numbering and the Zero to Hero lecture numbering could not be re-read; those are flagged "verify",
  not guessed.

## Verdict

The teaching is in very good shape: the stage critiques' P1s (hallucination-as-temperature, the schedule verdicts,
the Schedule Dial, the 61.0 held-out score, the exam/creature mismatch, the causal mask, the Probe overclaim in the
item text) are all fixed, and the numbers checked above are right. The 24 SAFETY pages read as one hedged course and
agree with each other and with the scenes. The real-people content follows STORY_BIBLE §3 almost everywhere; the
remaining risk is concentrated in one place, the rival **Yilong** (see "For the lead").

## Counts

| Grade | A. Teaching | B. Safety | C. Real people | D. Consistency | Total | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | 0 | 0 | 2 | 0 | 2 | 2 |
| P2 | 5 | 2 | 6 | 0 (counted in A/C) | 13 | 13 |
| P3 | 11 | 3 | 8 | 3 | 25 | 2 (+ follow-up, below) |

**Follow-up pass (the lead's request):** every P3 fixed except those the lead kept (C-11 Shannon at the open day,
C-12 "Prof.", C-17 Grok jokes with Yilong pending) and A-14 (lecture numbering, unverifiable offline). Before/after:

| Id | Where | Before | After |
| --- | --- | --- | --- |
| A-6 | BUILD 4 line 3 | Batch norm re-centres layers per batch; tests use saved averages. | Batch norm re-centres and rescales; tests use saved stats. |
| A-7 | BUILD 2 line 3 | Its loss is the surprise it adds up on real names: lower is better. | Its loss is its average surprise on real names: lower is better. |
| A-8 | gym2.ts town | ...and it learns this very same table. Funny old world. | ...and it learns much the same table. Funny old world. |
| A-9 | gym2.ts scoreboard | Shannon says that’s maximum entropy. | Shannon says not knowing which side is which is worth one bit. |
| A-10 | BUILD 7 line 2 | Tokens whose label, their key, fits the question pass on their value. | Tokens whose key fits the query best pass on most of their value. |
| A-11 | status `hallucinating` (display only; id and mechanic unchanged) | Hallucinating / HAL / "{name} started hallucinating!" / "{name} snapped back to reality!" / "{name} is already hallucinating!" / battle "{name} is hallucinating!" | Drifting / DRF / "{name} started drifting off-topic!" / "{name} got back on topic!" / "{name} is already drifting!" / "{name} is drifting off-topic!" |
| A-11 | moves Sample, Adversarial, Confabulate; Fake Citation | May cause hallucinating. / The foe starts hallucinating. | May leave the foe drifting. / The foe starts drifting off-topic. |
| A-11 | Clarity Berry; ability Constitutional | snaps it out of hallucinating once. / Cannot be made to hallucinate, ... | snaps it out of drifting once. / Cannot be made to drift off-topic, ... |
| A-12 | AlphaGo dex | Once played a move every expert called a mistake. It was not. | Commentators first called its move 37 a mistake. It was not. |
| A-13 | WordPiece | paper('2016', 'Wu et al.') | paper('2012', 'Schuster & Nakajima'); concept adds "Google’s translator made it famous (Wu et al. 2016)". |
| A-15 | SAFETY 15 line 1 | copying it takes minutes. | copying it can take minutes. |
| A-16 | BUILD 10 line 1 | A pretrained base model only continues documents. | A pretrained base model mostly continues documents. |
| B-3 | SAFETY 6 source | Barak: Six Thoughts on AI Safety | Apollo Research 2024 scheming evals (its in-context alignment-faking test: behaving differently when it believes it is tested vs deployed) |
| B-4 | SAFETY 1 line 2 | Nobody built it to mislead; sounding right was easier to learn. | Nobody built it to mislead; it learned to sound right first. |
| B-5 | SAFETY_ARC §9 | the pause meeting | the Waterloo stop drill |
| C-10 | eggs.ts Jensen | Like the jacket? Same one every day. / Saves my decisions for the important things. Like what to buy next. | Like the jacket? People know me by it now. / Keynotes, shops, the snow. It goes everywhere. |
| C-10 | toronto.ts Jensen | A leather jacket, in a Toronto winter. My team tried to stop me. | A leather jacket, in a Toronto winter. Bold, I know. |
| C-13 | league.ts Radford (win) | Bigger models, more data, more compute. It has kept paying off\fso far, but only when the run is planned. | Bigger models, more data, more compute. In our studies the loss kept\ffalling with scale, as long as the run was planned well. |
| C-13 | league.ts Radford (after) | Scale was never the whole story. The next rooms are about\fwhat you do with it. | The next rooms are about what you do with a trained model. |
| C-14 | gym3.ts Bengio | It is the only way to know what you have built. | It is the honest way to know what you have built. |
| C-15 | gym5.ts Hinton | Andrej wrote ahead. He said you’d want to do it by hand. | Ilse tells me you want to do it by hand. |
| C-15 | paloalto.ts Bengio | Andrej wrote to say you might come through. | The whole library has heard about you. |
| C-16 | gym2.ts Shannon | When I was young I juggled on a unicycle through the halls at work.\fPeople said it was a waste of time. It was excellent practice for this. | I used to ride a unicycle through the halls at work, juggling.\fIt was excellent practice for this. |
| D-1 | STORY_BIBLE §5 Gym 8 | (`token_budget` 19, ...) | (`token_budget` 16, ...) |
| D-3 | toronto.ts letter | A MEETING IN WATERLOO, THIS WEEK. ON A PAUSE. | A MEETING IN WATERLOO, THIS WEEK. A STOP DRILL. |

D-2 needed no change (the bible's multipliers already matched; A-1 fixed the speech).

## Findings

Format: id, grade, file and key, verbatim, why, replacement. "FIXED" means the replacement is in the tree.

### A. Teaching accuracy

**A-1 (P2, FIXED). Van den Oord states the wrong multipliers for his own arena.** `content/gym6.ts` `g6.oord` (leader
intro). Before: "Mine fuse harder up here: a pair of pairs hits twice as hard,\fthe whole wave three times. Yours
too." The arena (`data/trainers.ts` `gym6_leader`) is `mults: [1, 1.1, 3.5, 5]`, both sides: a pair x1.1, a pair of
pairs x3.5, the whole wave x5. After: "Up here fused hits land hard: a pair of pairs three and a half\ftimes as hard,
the whole wave five times. Yours too."

**A-2 (P2, FIXED). "A small feed-forward layer".** `content/gym7.ts` Vaswani's win speech. In the Transformer the
feed-forward block is the *wide* part (inner size 4 x d_model, 2048 vs 512 in the base model); "small" teaches the
opposite. Before: "Queries, keys and values. Many heads at once. A small feed-forward\flayer after each. A residual
stream. Positions." After: "Queries, keys and values. Many heads at once. A feed-forward\flayer after each. A residual
stream. Positions."

**A-3 (P2, FIXED). A wrong tokenizer fact in the tokenizer town.** `data/trainers.ts` `fy_student` postBattle. Before:
"Even the coffee. Two tokens: “cof” and “fee”." "coffee" is a single token in the GPT-2 and GPT-4 vocabularies (a
common word is exactly what BPE merges whole). After: "Even the coffee. Just one token: it’s that common."

**A-4 (P2, FIXED). GPT-2's dex claims people believed the unicorn story.** `data/roster.ts` `gpt_2`. Before: "Once wrote
a news story about unicorns. People believed it." The unicorn sample in OpenAI's 2019 release was striking for its
fluency; nobody believed in the unicorns, and the line invents a public reaction. After: "Once wrote a news story about
unicorns. It read like the real thing."

**A-5 (P2, FIXED). SAFETY page 4 cites a source that says something else.** `content/notebookPages.ts`
`safety_passing`, source "aisafety.info intro - step 2". Step 2 of the sequence (SAFETY_ARC §1) is "AI may reach human
level soon"; the page is about tests being evidence, not guarantees, and line 1 ("A test shows what we checked, not
what we missed") is Dijkstra's aphorism ("Program testing can be used to show the presence of bugs, but never to show
their absence", *Notes on Structured Programming*, 1970). After: source "Dijkstra 1970: tests show bugs".

**A-6 (P3, FIXED in Ioffe's line only). Batch norm described as re-centring only.** `content/gym4.ts` Ioffe's intro:
"So the stations measure the whole batch between layers,\fand re-centre it on its own average." Batch norm also
divides by the batch's spread (and then learns a scale and shift; the 4F rack card says so). After: "...and re-centre it
on its own average, and even out its spread." Not changed (P3): BUILD 4 line 3 "Batch norm re-centres layers per batch;
tests use saved averages." (suggest "Batch norm re-centres and rescales per batch; tests use saved stats." if it fits
the page).

**A-7 (P3).** BUILD 2 line 3 "Its loss is the surprise it adds up on real names" — the lecture's loss is the *average*
negative log likelihood. The gym's Judge uses a total per name, so the page matches the gym; optional: "Its loss is its
average surprise on real names: lower is better."

**A-8 (P3).** `content/gym2.ts` town line "Train a tiny network on those names with Rumelhart’s nudges\fand it learns
this very same table." The lecture's one-layer net reaches about the same loss as the counts (with smoothing showing up
as regularisation), not the very same table. Suggest "...and it learns much the same table."

**A-9 (P3).** `content/gym2.ts` "The scoreboard reads 3 : 0. Nobody knows which side is which." / "Shannon says that’s
maximum entropy." A 3-0 score is not a maximum-entropy state; the joke attaches a wrong use of the term to Shannon.
Suggest "Shannon says that’s one bit of uncertainty." or cut.

**A-10 (P3).** BUILD 7 line 2 "Tokens whose label, their key, fits the question pass on their value." All tokens pass on
some value, weighted; the gym shows the weighted mix. Optional: "...pass on more of their value."

**A-11 (P3, for the lead).** The move **Sample** ("Rolls the dice on what comes next. May cause hallucinating.") keeps
the sampling = hallucination link that STAGE6 T-1 removed from Li's room. The effect is a mechanic (status
`hallucinating`), so not changed.

**A-12 (P3).** `data/roster.ts` `alphago`: "Once played a move every expert called a mistake." Commentators thought
move 37 a mistake; "every expert" overclaims. Suggest "Once played a move the experts took for a mistake."

**A-13 (P3).** `data/roster.ts` `wordpiece` credits "2016, Wu et al."; WordPiece is Schuster and Nakajima 2012 (Wu et
al. 2016 made it famous in GNMT). Suggest `paper('2012', 'Schuster & Nakajima')`.

**A-14 (P3, verify).** BUILD 9 source "Zero to Hero 9: reproduce GPT-2". "Let's reproduce GPT-2 (124M)" was added to the
series after the tokenizer lecture; whether the official playlist numbers it 9 could not be checked offline.

**A-15 (P3).** SAFETY 15 line 1 "A model is a file of numbers; copying it takes minutes." A frontier model's weights
are hundreds of gigabytes or more; "can take minutes" is the honest version.

**A-16 (P3).** BUILD 10 line 1 "A pretrained base model only continues documents." Base models can be prompted
few-shot; "mostly continues documents" is more exact (already suggested in STAGE6 T-5).

### B. AI safety

**B-1 (P2, FIXED). The chair speaks for twelve real companies' published commitments.** `content/pauseMeeting.ts`
(the working session). Before: Roy: "Every lab here has published safety commitments." / "If our tests show a danger
line crossed, we stop,\fand fix it before we go on." Not all twelve labs have published an if-then stop commitment (the
May 2024 Seoul Frontier AI Safety Commitments were signed by sixteen companies, which did not include, for example,
DeepSeek, Moonshot or Alibaba; some Chinese labs made separate commitments later). SAFETY_ARC §3 note (3) says no
specific is attributed to any real company. After: "Every lab here has made safety commitments of its own." / "Today we
rehearse the simplest kind: if a test shows\fa danger line crossed, we stop, and fix it before we go on."

**B-2 (P2, FIXED). The finale's rule text overclaims the Probe.** `battle/core/arena.ts` rule `tamper`: "The screen
cannot be trusted. The Probe shows the truth." Every other Probe text (the item, Dr. Osei, Tess, SAFETY 11 and 17) says
"evidence, not proof" (STAGE5 T-5 fixed the item, not this). After: "The screen cannot be trusted. Check it with the
Probe."

**B-3 (P3).** SAFETY 6 "Good when watched" cites "Barak: Six Thoughts on AI Safety". Barak's relevant thought is
detection over prevention; the page's claim ("Some researchers report signs of models spotting evaluations") is better
sourced to the evaluation-awareness literature (e.g. Needham et al. 2025, "Large Language Models Often Know When They Are
Being Evaluated"; verify before changing).

**B-4 (P3).** SAFETY 1 line 2 "Nobody built it to mislead; sounding right was easier to learn." A causal claim stated
flatly; "it learned to sound right first" or "sounding right is what it learned" is safer.

**B-5 (P3).** SAFETY_ARC §3's table still says the Waterloo beat is a meeting "about a pause" in places; the built game
and the page say "a drill, not a pause" (Hinton's line now agrees, C-6). Doc only.

Checked and right (no change): pages 1-24 in order (fluent and wrong → upside), each risk claim with its hedge in the
same three lines; Krakovna's list (9); Alain and Bengio 2016 (11); Saltzer and Schroeder 1975 (14); Apollo Research
2024 (15); Yang et al. 2023 (18); Carlsmith's three security factors and "capability restraint" (21); Barak's
"detection over prevention" (17) and survivability (23); Russell's Human Compatible position (12, 20); page 22's "In the
story". The scenes match the pages: the expo's two-sided "some researchers think... others think" (6), SFO's "Nobody
wrote 'stay switched on' anywhere" (7), the relay station (9), Roy's "A real pause would need every lab, governments, and
a way to check... people argue in good faith" (10), Osei's "A probe finding something doesn't mean the model uses it"
(11), Cascade's hashes and egress (14/15), the epilogue's "It made four copies, not four thousand... Next time it might
be better at all of that" (22). Neither alarmist nor dismissive; Scorewell's staff stay sincere; no safety person is
mocked.

### C. Real people

**C-1 (P1, FIXED). Karpathy delivers the "you look familiar" wink at Yilong.** `content/rival.ts` (starter scene).
Before: Prof. Karpathy: "A Grok! Hm. You know, Yilong, you look awfully familiar..." Yilong is an xAI trainer whose ace
is Grok and whose name is the usual Chinese rendering of "Elon" (伊隆); putting the wink in the mouth of a real person who
worked for that real person makes Karpathy comment on him. After (same scene, now the fictional aide): Aide: "A Grok!
Hm. You know, you look awfully familiar..." (Yilong's reply and the aide's "(...He is the guy on the slide. I’m almost
sure.)" follow unchanged.)

**C-2 (P1, FIXED). "Grok is a liar."** `content/sfo.ts` `yilong_after`. A real company's product called a liar, in a
game whose safety arc is about honesty. Before: "Window seat’s yours. Obviously. Grok wanted it. Grok is a liar."
After: "Window seat’s yours. Obviously. Grok wanted it. Grok got outvoted."

**C-3 (P2, FIXED).** `content/rival.ts` fountain lines: "I timed it. Twice. Grok says 0.9.\fGrok rounds in its own
favour." (a real model as dishonest). After: "I timed it. Twice. Grok says 0.9.\fGrok likes a round number."

**C-4 (P2, FIXED). The "looks familiar" gag, more than once.** STAGE2 S-5 asked for it "at most once"; it was back in
three more places. `content/interiors.ts` Hayes Valley neighbour: "Mom said he looked familiar. He said everyone says
that.\fThen he asked if he could post a photo with our cat." → "Mom said he was very polite. Very fast, but
polite.\fThen he asked if he could post a photo with our cat." `content/sfo.ts`: "A man at duty free asked if anyone ever
told me I look like somebody." / "Every day. Nobody ever says who." → "A man at duty free asked for a selfie. With Grok,
not me." / "Grok said yes before I did." Kept: Yilong's own "Do I look familiar to you?" (rival.ts, once) and Tally's
"Meet the Team slide" joke (overfitYard.ts), which points at a stock photo.

**C-5 (P2, FIXED). A real lab's delegate takes a dig at the Elon-coded intern's posting.** `content/summit.ts` `xai`
(Rosa Quintero). Before: "He didn’t post the Cascade thing. Not once." / "I didn’t know he could not post something."
After: "He didn’t post the Cascade thing. Not once." / "He says some things aren’t for posting. He’s learning." (Keeps
the arc's payoff, the epilogue's "He still hasn’t posted.")

**C-6 (P2, FIXED). Hinton sends the player to "a pause".** `content/gym5.ts` after the badge. Before: "The labs are
meeting in Waterloo, about a pause.\fGo and listen, if they’ll let you." Hinton has spoken publicly about AI risk, but
pairing him with a pause (a policy act, §3) is a stance he has not prominently taken, and the meeting is a drill ("A
drill, not a pause", Roy). After: "The labs are meeting in Waterloo this week.\fGo and listen, if they’ll let you." His
next line ("They should hear what that printout doesn’t say.") is about interpretability's limits, his public view;
kept.

**C-7 (P2, FIXED). An inaccurate claim about Shannon's own work.** `content/gym2.ts` Shannon's after-lines. Before: "I
once built a little mechanical mouse that learned its way through a maze.\fIt only counted too. It still found the
cheese." Theseus (1950) stored, per square, the direction it last left by; it did not count. After: "...\fIt only
remembered which way had worked. It still found the cheese."

**C-8 (P2, FIXED). The disclaimer did not say the real people's lines are invented.** `content/credits.ts` `DISCLAIMER`
(ABOUT and every credit roll). Real people speak about 300 boxes of first-person dialogue ("I'm Geoffrey Hinton... So
Proxy worries me"); §3 bans invented quotes that could pass as real. Before: "This is a fan-made parody. Real people
appear as affectionate tributes; they did not take part in or endorse this game. Villains and their company are
fictional." After: "This is a fan-made parody. Real people appear as affectionate tributes; they did not take part in or
endorse this game, and their lines here are invented, not quotes. Villains and their company are fictional."

**C-9 (P1 risk, for the lead).** Yilong. See "For the lead".

**C-10 (P3).** Jensen Huang's invented personal details: `content/eggs.ts` "Like the jacket? Same one every day." /
"Saves my decisions for the important things. Like what to buy next." (a habit and a reason he has not stated) and
`content/toronto.ts` "A leather jacket, in a Toronto winter. My team tried to stop me." Harmless, but invented
biography. Suggest "Like the jacket? It goes with every keynote." and "A leather jacket, in a Toronto winter. Bold, I
know."

**C-11 (P3, for the lead).** Shannon (a tribute) judging "the open day at the Scorewell campus" (`content/menlo.ts`
gym-closed sign, two townsfolk lines). Not villainy, but a real person lending his name to the villain company's event.

**C-12 (P3, for the lead).** "Prof." Karpathy: the title is the game's (he is not a professor). Fine as fiction once the
disclaimer says lines and roles are invented (C-8); a Notebook or credits line could say so explicitly.

**C-13 (P3).** Radford's "It has kept paying off so far, but only when the run is planned" and "Scale was never the
whole story" are opinions in his voice (STAGE6 noted; kept).

**C-14 (P3).** Bengio: "Keep your test sets locked... It is the only way to know what you have built." Overclaim;
"the honest way" would do.

**C-15 (P3).** Invented correspondence: Hinton "Andrej wrote ahead", Bengio "Andrej wrote to say you might come
through". Harmless fiction, covered by C-8.

**C-16 (P3).** Shannon: "When I was young I juggled on a unicycle through the halls at work. People said it was a
waste of time." The unicycle and juggling at Bell Labs are well documented; the second sentence is invented. Optional
cut.

**C-17 (P3, with C-9).** The remaining Grok running jokes ("Grok is extremely online", "Grok sees everything coming.
Afterwards.", "Grok says it isn’t cold. Grok is rounding.", "Grok says it let you win. It did not.") are boasts, not
dishonesty, and were left; they stand or fall with the Yilong decision.

Checked and clean: Rumelhart, Ioffe, Kaiming He, van den Oord, Vaswani, Sennrich, Radford, Howard, Li, Russell and the
Champion speak only about their own public work, with correct facts and dates; no affiliation is stated anywhere
in-game (so none is out of date); Dario Amodei, Sam Altman, Demis Hassabis, Arthur Mensch, Satya Nadella, Mark
Zuckerberg and Jensen Huang have warm public-persona lines only, none near a policy act; the Waterloo and finale scenes
carry fiction cards and only fictional delegates act; the deceased namesakes (Rumelhart, Shannon) are written warmly
and the Notebook marks them "In memory of"; the credits carry the parody disclaimer and "A NOTE ON REAL PEOPLE". The
museum's ENIAC programmers, Rosenblatt and Weizenbaum appear on factual labels only.

### D. Internal consistency

**D-1 (P3).** STORY_BIBLE §5 Gym 8 still says `token_budget` 19 and "nineteen tokens"; the built leader and his sign
say 16 (`gym8_leader` `budget: 16`). Doc only.

**D-2 (P3).** STORY_BIBLE §5 lists Gym 6 battle multipliers x1.1/x3.5/x5 correctly; the leader's speech now matches
(A-1).

**D-3 (P3).** The meeting is announced as "ON A PAUSE" (Toronto's printed letter) and run as "a drill, not a pause"
(Roy). Coherent as a story beat (the letter is the invitation, the chair reframes it); Hinton's line no longer takes a
side (C-6).

Consistent across acts (checked): Proxy's version numbers (v3 → v19, posters and timeline), HalluciHound versions,
10:41 / 21:03 / 21:04 / 02:13 times, the 100% → 50.0 held-out story, DEV/TEST/held-out terminology, "evidence, not
proof" for the Probe (now including the arena text), "specification gaming" vs "contamination" (SAFETY_ARC note 1),
the Champion's exam creatures matching their questions, every badge's field skill named the same way in gym, town and
Notebook.

## For the lead

1. **Yilong (C-9, owner decision).** The rival is an xAI trainer named with the standard Chinese rendering of "Elon",
   ace Grok, "extremely online", always posting, an intern who "talked his way in", plus (before this pass) four "you
   look familiar" lines. Each line is gentle, but together it is a recognisable caricature of a living, politically
   prominent person, which §3 ("no politics", "nothing that would embarrass the person") and the bible's own
   rival rule ("a real person from the lab", Greg Brockman / Zhang Peng / Boris Cherny, each on a harmless public
   trait) were written to avoid. Options: (a) keep, now that the wink is one line in his own mouth; (b) rename him to a
   name with no real-person reading and keep everything else; (c) go back to the bible's plan. This pass removed the
   real-person wink (C-1), the dishonesty jokes about Grok (C-2, C-3), the extra "familiar" lines (C-4) and the delegate's
   dig (C-5); it did not rename him.
2. **Sample's status effect (A-11).** "May cause hallucinating" ties sampling to hallucination; changing the move's
   status is a mechanic change.
3. **Shannon at the Scorewell open day (C-11)** and **the "Prof." title (C-12)**: keep or adjust.
4. **Verify offline-unverifiable citations:** the aisafety.info step numbers on pages 2, 3, 5, 7, 13, 16, 19, 23, 24
   against the live sequence; "Zero to Hero 9" (A-14); the suggested Needham et al. 2025 source for page 6 (B-3).
5. **The P3 list** above (A-6..A-16, B-3..B-5, C-10..C-17, D-1) is optional polish; none is wrong enough to block.
6. **Build note:** `npm run build` currently fails in `src/game/battle/core/battle.ts` (20 x TS6133 unused locals) from
   another session's in-flight edit to that file, not from this pass (no file touched here is in the error list).

## Files changed in this pass (text only)

`content/rival.ts`, `content/sfo.ts`, `content/interiors.ts`, `content/summit.ts`, `content/gym2.ts`,
`content/gym4.ts`, `content/gym5.ts`, `content/gym6.ts`, `content/gym7.ts`, `content/pauseMeeting.ts`,
`content/notebookPages.ts`, `content/credits.ts`, `data/roster.ts` (+ regenerated `docs/ROSTER.md`),
`data/trainers.ts`, `battle/core/arena.ts` (one rule text); new `tools/maps/extract_text.py`. No mechanics, levels,
flags or maps changed.

## Appendix: every real-person line

Generated with `python3 tools/maps/extract_text.py --calls '<real names>'` and `--people` (after the fixes). The first
table is every dialogue box spoken by a real person (speaker resolved); the second is every other string naming a real
person, lab or product. "OK" means checked against §3 with nothing to change.

| Where | Speaker | Verbatim | Verdict |
| --- | --- | --- | --- |
| content/champion.ts:56 | Prof. Karpathy | {player}! You made it. Come in, come in. | OK |
| content/champion.ts:72 | Prof. Karpathy | The Hall of Fame is through that door. Go on, your team’s waiting. | OK |
| content/champion.ts:76 | Prof. Karpathy | Not yet! The four are waiting for you first. | OK |
| content/champion.ts:79 | Prof. Karpathy | Back for another go? Good. That’s how it works: / you try, you look at what went wrong, you try again. | OK |
| content/champion.ts:81 | Prof. Karpathy | I gave you a Notebook and said: write each one down / when it finally clicks. Look at you. | OK |
| content/champion.ts:81 | Prof. Karpathy | Everything you did on the way, you built from scratch: / a gradient, a bigram, an embedding, a whole GPT, its tokenizer. | OK |
| content/champion.ts:81 | Prof. Karpathy | So today is the final exam. Six LLMMON, and each one asks about / the idea it’s named for. The board has the questions. | OK |
| content/champion.ts:81 | Prof. Karpathy | And one rule of mine: don’t give me the same answer three times / running. That’s memorising. Show me you can build it. | OK |
| content/champion.ts:86 | Prof. Karpathy | Take your time. Read the board. I’ll be here. | OK |
| content/champion.ts:90 | Prof. Karpathy | Good attempt. Look at the board: each question is one idea. / Come back when you’re ready. | OK |
| content/champion.ts:95 | Prof. Karpathy | That’s it. That’s the whole course. | OK |
| content/champion.ts:95 | Prof. Karpathy | The point was always that anyone could build one from scratch, / one small piece at a time. You did. | OK |
| content/champion.ts:100 | Prof. Karpathy | Come on. The Hall of Fame is through here. / The League records the teams that make it. | OK |
| content/champion.ts:115 | Prof. Karpathy | This is where the League keeps its records. Every team that made it. | OK |
| content/champion.ts:115 | Prof. Karpathy | Step up to the machine and it’ll record yours. | OK |
| content/champion.ts:115 | Prof. Karpathy | I’ll leave you to it. Go and see your mom when you’re done, / and come by the lab. I want to hear how you built it all. | OK |
| content/eggs.ts:159 | Dario Amodei | Oh, hello! Sorry, I\u2019m finishing an essay. | OK |
| content/eggs.ts:159 | Dario Amodei | It\u2019s about fifteen thousand words. This is the short version. | OK |
| content/eggs.ts:160 | Dario Amodei | Here, take this. Careful work goes better with good tools. | OK |
| content/eggs.ts:164 | Dario Amodei | Chapter nine. The footnotes have footnotes now. / That\u2019s how you know it\u2019s going well. | OK |
| content/eggs.ts:170 | Sam Altman | hey. typing in all lowercase. it\u2019s faster. | OK |
| content/eggs.ts:170 | Sam Altman | tip: the token mart has prompt orbs. / grab a few before you head south. | OK |
| content/eggs.ts:174 | Sam Altman | big week. every week is a big week. | OK |
| content/eggs.ts:180 | Jensen Huang | The Token Mart! Great store. The more you buy, the more you save! | OK |
| content/eggs.ts:180 | Jensen Huang | Here, the first one\u2019s on me. | OK |
| content/eggs.ts:184 | Jensen Huang | Like the jacket? Same one every day. | P3 C-10 |
| content/eggs.ts:184 | Jensen Huang | Saves my decisions for the important things. Like what to buy next. | P3 C-10 |
| content/epilogue.ts:158 | Prof. Karpathy | {player}. Welcome back. Good match, earlier. | OK |
| content/epilogue.ts:159 | Prof. Karpathy | You started with one LLMMON and an empty Notebook. | OK |
| content/epilogue.ts:159 | Prof. Karpathy | Now look at it. Every page, built by hand. | OK |
| content/epilogue.ts:160 | Prof. Karpathy | The nice thing about learning something from scratch: / you can explain it to the next person. | OK |
| content/epilogue.ts:160 | Prof. Karpathy | That’s when you find out what you really know. | OK |
| content/epilogue.ts:161 | Prof. Karpathy | I’ve started a new lecture. It begins with a single number / and its gradient. Some things you don’t skip. | OK |
| content/epilogue.ts:162 | Prof. Karpathy | Go on. Your mother has been asking for you. | OK |
| content/gym1.ts:197 | Rumelhart | Back again. Good. / A loss is only a number telling you which way to step. | OK |
| content/gym1.ts:199 | Rumelhart | Welcome, {player}. I’m Rumelhart. I used to teach, / and I suppose I still do. You found your way back here. | OK |
| content/gym1.ts:199 | Rumelhart | Three floors, and you never guessed. You walked back, / added up what you found, and stepped. Again and again. | OK |
| content/gym1.ts:199 | Rumelhart | My LLMMON start untrained. Every turn they last, / their LOSS drops a notch and they hit harder. | OK |
| content/gym1.ts:199 | Rumelhart | Shake them up and the meter climbs back. / Let’s see how many steps you allow me. | OK |
| content/gym1.ts:209 | Rumelhart | That was one step, not the last one. / Rest, look at what went wrong, and try again. | OK |
| content/gym1.ts:214 | Rumelhart | Well done. You hardly gave me a step. | OK |
| content/gym1.ts:214 | Rumelhart | You opened my doors the way every big model learns: / run it forward, walk the blame back, take a small step. | OK |
| content/gym1.ts:214 | Rumelhart | Then again. Millions of times, for millions of numbers. | OK |
| content/gym1.ts:214 | Rumelhart | People call it backpropagation. Some friends and I wrote it up / in 1986, but many hands found it. | OK |
| content/gym1.ts:214 | Rumelhart | Linnainmaa had the mathematics in 1970. Werbos saw it / for networks in 1974. We showed it working. Here, it’s yours. | OK |
| content/gym1.ts:222 | Rumelhart | I’ve added a page to your Notebook, too. / Three sentences. It took us years to fit it in three. | OK |
| content/gym1.ts:222 | Rumelhart | The badge lets your team use BACKPROP outside of battle. / Blame flows backwards. So can you. | OK |
| content/gym1.ts:222 | Rumelhart | Come out to the garden. Let me show you. | OK |
| content/gym1.ts:233 | Rumelhart | This is my little hill. Ledges like that one only go down. / You hop off, and normally there’s no way back. | OK |
| content/gym1.ts:233 | Rumelhart | With BACKPROP you can walk back UP them. / Go on: walk up into the ledge. | OK |
| content/gym1.ts:240 | Rumelhart | Walk into the ledge from below. / BACKPROP carries you back up the slope. | OK |
| content/gym1.ts:248 | Rumelhart | There! Down the slope to learn, back up it to fix the blame. / You’ll find old ledges all over that hide things now. | OK |
| content/gym1.ts:248 | Rumelhart | One last thing. A Checkpoint: a LLMMON holding it / at full health survives one knockout blow. | OK |
| content/gym1.ts:252 | Rumelhart | The Caltrain platform is through the gate east of the square. / The guard will let a badge holder through. | OK |
| content/gym1.ts:252 | Rumelhart | And {player}: one step at a time, and check the slope / before every one. Goodbye for now. | OK |
| content/gym2.ts:1108 | Shannon | Ah! A challenger! You came up through the counts, the dice and the Judge. | OK |
| content/gym2.ts:1108 | Shannon | Come up, come up. Mind the juggling balls. I always lose one. | OK |
| content/gym2.ts:1128 | Shannon | Back again! Wonderful. A rematch is just a second sample. | OK |
| content/gym2.ts:1128 | Shannon | My team starts from nothing each time. They count you afresh. / Give them something worth counting. | OK |
| content/gym2.ts:1131 | Shannon | I’m Shannon. I play with odds, letters, juggling balls and unicycles. / Not all at once. Usually. | OK |
| content/gym2.ts:1131 | Shannon | My LLMMON know one thing only: what usually comes next. / The table in the corner counts what you do after each move. | OK |
| content/gym2.ts:1131 | Shannon | Every turn they roll a guess from your row of the table. / So surprise me! | OK |
| content/gym2.ts:1137 | Shannon | No hurry. The odds will still be the odds tomorrow. | OK |
| content/gym2.ts:1149 | Shannon | Ha! Splendid! Do you see what happened? / My team counted which move you used after which. | OK |
| content/gym2.ts:1149 | Shannon | Then they rolled a guess from the counts, like dice. / That is a bigram: the simplest language model there is. | OK |
| content/gym2.ts:1149 | Shannon | It never understood you. It only counted. / And it still gave you a game! | OK |
| content/gym2.ts:1156 | Shannon | With the Likelihood Badge your team can SAMPLE in tall grass: / peek at the next wild LLMMON, and roll again once if you don’t like it. | OK |
| content/gym2.ts:1156 | Shannon | Edith is practising in the grass south of town. She’ll show you how. | OK |
| content/gym2.ts:1161 | Shannon | And take this. I carried it for years. It makes lucky things a little luckier. | OK |
| content/gym2.ts:1164 | Shannon | The mat behind you is the quick way down. Off you go! Be surprising. | OK |
| content/gym3.ts:1032 | Bengio | I heard the commotion. They took the TEST set? | OK |
| content/gym3.ts:1032 | Bengio | ...And you brought back a copy. Thank you, {player}. | OK |
| content/gym3.ts:1033 | Bengio | Then there is one honest test left in this building. / Let’s use it for the model you chose. That’s what it was for. | OK |
| content/gym3.ts:1038 | Bengio | Though you did peek through the side door, didn’t you? / ${PEEKED.map((n) => n.toUpperCase()).join(', ')}. You’ve seen those. | OK |
| content/gym3.ts:1038 | Bengio | A question you’ve seen only tests your memory. / So they come out. Four names left. | OK |
| content/gym3.ts:1046 | Bengio | ${pct}%, on four names. With a star next to it. | OK |
| content/gym3.ts:1046 | Bengio | Half a test is a shakier number. The peek bought you nothing, / and it cost you half your test. That’s usually how it goes. | OK |
| content/gym3.ts:1049 | Bengio | ${pct}%. On eight names it had never seen. / The model was picked with DEV, and TEST was opened once. / That is an honest number. | OK |
| content/gym3.ts:1051 | Bengio | You sent ${settingLabel(m)}. Your own DEV board liked ${settingLabel(best)} better. / Still: you chose with DEV, and you only looked once. That matters most. | OK |
| content/gym3.ts:1053 | Bengio | Friday, Proxy will take the original and score a hundred. | OK |
| content/gym3.ts:1053 | Bengio | That number will tell us what it memorised, not what it learned. / And nobody will be able to tell the difference by looking. | OK |
| content/gym3.ts:1053 | Bengio | I find that... worrying. Quietly. Come up when you’re ready. | OK |
| content/gym3.ts:1091 | Bengio | Come up, {player}. Mind the statues. They like their spots. | OK |
| content/gym3.ts:1110 | Bengio | Welcome back. Losing is data, too. Shall we try again? | OK |
| content/gym3.ts:1112 | Bengio | So. You gave the cries places, and like sat with like. | OK |
| content/gym3.ts:1112 | Bengio | You drew two lines where one could not do it. / And you chose your model with DEV, and looked at TEST once. | OK |
| content/gym3.ts:1112 | Bengio | Shannon’s team remembered your one last move. / Mine reads your last three: a context of three, / like the little model in your Notebook. | OK |
| content/gym3.ts:1112 | Bengio | And only their kind: physical, special or status. / Similar moves sit together. | OK |
| content/gym3.ts:1112 | Bengio | Two of a kind in the window, and we brace for it. / So don’t be a pair. Shall we? | OK |
| content/gym3.ts:1122 | Bengio | Ah. That one went my way. Rest, and look at the window again. / What were you giving it to read? | OK |
| content/gym3.ts:1132 | Bengio | Well played. Do you see what happened? | OK |
| content/gym3.ts:1132 | Bengio | My team never learned your exact moves. It learned their kind, / because similar things sit close. That is what lets a model guess well / about things it has never seen. | OK |
| content/gym3.ts:1132 | Bengio | The Embedding Badge is yours. | OK |
| content/gym3.ts:1138 | Bengio | Three sentences in your Notebook. It took us a whole paper. | OK |
| content/gym3.ts:1138 | Bengio | The badge lets your team use EMBED outside of battle: / heavy things slide to the nearest thing of their own kind. | OK |
| content/gym3.ts:1138 | Bengio | Come outside with me. There’s something I want you to see. | OK |
| content/gym3.ts:1144 | Bengio | And this. A Calibration Lens. For seeing a little more truly. | OK |
| content/gym4.ts:194 | Kaiming | The Normal Badge! The whole tower is humming. / I’m off to sketch the creek before I leave town. It’s running wild. | OK |
| content/gym4.ts:205 | Kaiming | Hello! I’m Kaiming. I’m visiting the tower this season. / I study why very deep networks train at all. | OK |
| content/gym4.ts:205 | Kaiming | Each season the tower asks a visitor to build its basement puzzle. / Mine is down those stairs: how big to make the first weights. | OK |
| content/gym4.ts:205 | Kaiming | The tower itself is the leader’s. A stream runs up through every floor. / Get it to the top alive. Not a trickle. Not a flood. | OK |
| content/gym4.ts:205 | Kaiming | The leader, Ioffe, is on the fifth floor. Good luck! | OK |
| content/gym4.ts:210 | Kaiming | Oh, and deep towers are hard on a team. I brought spares. | OK |
| content/gym4.ts:588 | Kaiming | Upstairs the stream is many streams at once, / and nobody stands by the gauge. Go and see how it knows what “4” is. | OK |
| content/gym4.ts:611 | Kaiming | Hello again! I was on my way down from the top floor. | OK |
| content/gym4.ts:611 | Kaiming | All twelve lit. You found it: no setting of the dial survives / a deep stack by itself. You fixed the stream halfway. | OK |
| content/gym4.ts:614 | Kaiming | Exactly 1.0 on the dial, and it still drifted. These pipes are real: / none of them is exactly 1, and twelve of them multiply. | OK |
| content/gym4.ts:614 | Kaiming | Starting weights chosen with care get you a long way, / dozens of layers. But training keeps moving them, and it compounds. | OK |
| content/gym4.ts:614 | Kaiming | The G’s going back down the stack multiply the same way. / That’s why deep towers were so hard to train. | OK |
| content/gym4.ts:614 | Kaiming | The dial can’t fix that alone. Try fixing the stream along the way. / There’s a gauge after layer 6. | OK |
| content/gym4.ts:949 | Ioffe | You came up through all three floors. Come up, come up. | OK |
| content/gym4.ts:974 | Ioffe | Welcome back. The arena keeps every gap and drops the drift. / Shall we? | OK |
| content/gym4.ts:976 | Ioffe | I’m Ioffe. I like a stream that behaves. | OK |
| content/gym4.ts:976 | Ioffe | You saw it downstairs: too big and the gates pin, too small and it fades, / and no dial setting survives a deep enough tower. | OK |
| content/gym4.ts:976 | Ioffe | So the stations measure the whole batch between layers, / and re-centre it on its own average, and even out its spread. | FIXED A-6 |
| content/gym4.ts:976 | Ioffe | My arena does the same to the two of us. At the end of every turn, / each stat is re-centred across the field. | OK |
| content/gym4.ts:976 | Ioffe | Raise your Attack by two and you keep one, and mine drops one. / The gap stays. The drift goes. Shall we? | OK |
| content/gym4.ts:986 | Ioffe | A good fight. Rest your team, and come back steady. | OK |
| content/gym4.ts:998 | Ioffe | Well played. The arena kept every gap you made, and none of the drift. | OK |
| content/gym4.ts:998 | Ioffe | That’s what the stations do for a deep network: / every layer gets a stream it can work with. | OK |
| content/gym4.ts:998 | Ioffe | Then the whole tower can learn at once, and faster. / Christian Szegedy and I called it batch normalization. | OK |
| content/gym4.ts:998 | Ioffe | Good starting weights are the other half of it. / Good start, steady stream. This is yours. | OK |
| content/gym4.ts:1005 | Ioffe | With the Normal Badge your team can NORMALIZE rough water: / calm it into a raft and ride across. | OK |
| content/gym4.ts:1005 | Ioffe | The footbridge east of town washed out in the creek. / That’s your way to the bay. The mat is the quick way down. | OK |
| content/gym5.ts:1193 | Hinton | Ah. You came through the long hall. / Sensei Cmp says every number agreed. That’s very rare. Come up. | OK |
| content/gym5.ts:1226 | Hinton | Back again. Good. Losing is just a large gradient. / It tells you a lot about which way to go. | OK |
| content/gym5.ts:1228 | Hinton | Hello, {player}. I’m Geoffrey Hinton. Welcome to the dojo. | OK |
| content/gym5.ts:1228 | Hinton | Andrej wrote ahead. He said you’d want to do it by hand. / Most people only want to know that it works. | P3 C-15 |
| content/gym5.ts:1228 | Hinton | My LLMMON keep odds on your next move. Bars, over your moves. / Use one again and again, and they learn it, one step at a time. | OK |
| content/gym5.ts:1228 | Hinton | The step is the one you did in the first room: / the probability, minus one for the right answer. Shall we? | OK |
| content/gym5.ts:1237 | Hinton | You gave my bars a lot to learn from. That was the trouble. / Rest, mix it up, and come back. | OK |
| content/gym5.ts:1242 | Hinton | Very good. My bars never settled on you. | OK |
| content/gym5.ts:1242 | Hinton | The backward pass is the same everywhere: every operation has its / own little rule, and you just apply them in reverse order. | OK |
| content/gym5.ts:1242 | Hinton | David Rumelhart, Ronald Williams and I wrote that up in 1986. / You met David’s gym, I think, in San Francisco. Good. | OK |
| content/gym5.ts:1242 | Hinton | Others had the mathematics before us. We showed it working. / Now you can do it with no help at all. | OK |
| content/gym5.ts:1249 | Hinton | I’ve added a page to your Notebook as well. | OK |
| content/gym5.ts:1249 | Hinton | There’s one more thing. Read the printout on the stand there. / Scorewell sent it to me this morning, about Proxy. | OK |
| content/gym5.ts:1249 | Hinton | I can check every one of those gradients by hand. You could too. / They tell me how each number would change the score. | OK |
| content/gym5.ts:1249 | Hinton | Not what the whole thing is after. So Proxy worries me. / I can follow every number in it. I can’t tell you what it wants. | OK |
| content/gym5.ts:1249 | Hinton | The labs are meeting in Waterloo this week. / Go and listen, if they’ll let you. | FIXED C-6 |
| content/gym5.ts:1249 | Hinton | They should hear what that printout doesn’t say. | OK |
| content/gym5.ts:1249 | Hinton | The road west crosses the ravine, and the bridge is closed for winter. / The badge lets your team use CHAIN RULE across it. | OK |
| content/gym5.ts:1249 | Hinton | Read the printout first. Then come and find me at the bridge, / west along King Street. I’ll show you. | OK |
| content/gym6.ts:1002 | van den Oord | You came up all five floors. Come in. Mind the cables. | OK |
| content/gym6.ts:1026 | van den Oord | Welcome back. Same arena: keep your field, break mine. / When three of my cells are lit, go quiet. Shall we? | OK |
| content/gym6.ts:1028 | van den Oord | Hello. I’m van den Oord. Thank you for climbing; / the lift is for the speakers. | OK |
| content/gym6.ts:1028 | van den Oord | Downstairs you fused tones in pairs, then pairs of pairs. / Each level’s run was twice as long as the one below. | OK |
| content/gym6.ts:1028 | van den Oord | My arena does that with turns. Hit with one type, turn after turn, / and your hits fuse: two in a row, then four, then eight. | OK |
| content/gym6.ts:1028 | van den Oord | Up here fused hits land hard: a pair of pairs three and a half / times as hard, the whole wave five times. Yours too. | FIXED A-1 |
| content/gym6.ts:1028 | van den Oord | A quiet turn (a status move, an item, a switch) breaks the OTHER / side’s field, and keeps your own. Watch the panel. Shall we listen? | OK |
| content/gym6.ts:1038 | van den Oord | A good fight. Rest, and come back. The lift will bring you up. | OK |
| content/gym6.ts:1047 | van den Oord | Well played. You kept your field, and you broke mine. | OK |
| content/gym6.ts:1047 | van den Oord | That is the whole tower. Don’t squash all the context in at once. / Fuse neighbours, then fuse what you fused. | OK |
| content/gym6.ts:1047 | van den Oord | Each layer doubles how far back the top can hear. / A few cheap layers hear a very long way. | OK |
| content/gym6.ts:1047 | van den Oord | My colleagues and I described it in 2016, for raw audio. / We called it WaveNet. A small one works on names, too. | OK |
| content/gym6.ts:1047 | van den Oord | This is yours. | OK |
| content/gym6.ts:1055 | van den Oord | With the Wave Badge your team can DILATE. In the dark, / the light reaches further, and hidden things glint. | OK |
| content/gym6.ts:1055 | van den Oord | There are old steam tunnels under campus, south of the rowhouses. / I’ll be by the hut. Somebody down there lost something. | OK |
| content/gym7.ts:556 | Vaswani | You came through all five rooms. Come up. | OK |
| content/gym7.ts:571 | Vaswani | Welcome back. Same arena. Spread your moves out. / Shall we? | OK |
| content/gym7.ts:573 | Vaswani | Hello, {player}. I’m Ashish Vaswani. Welcome to the Attention Gym. | OK |
| content/gym7.ts:573 | Vaswani | Downstairs you hung the keys yourself. / In a real network they are learned. | OK |
| content/gym7.ts:573 | Vaswani | My LLMMON attend to the moves you show them. / Use one again and again, and their focus sharpens. | OK |
| content/gym7.ts:573 | Vaswani | A move they are focused on, they see coming. / Watch the bars. Shall we? | OK |
| content/gym7.ts:582 | Vaswani | A good fight. Rest, and come back. | OK |
| content/gym7.ts:587 | Vaswani | Well played. My heads never found one thing to lock onto. | OK |
| content/gym7.ts:587 | Vaswani | Queries, keys and values. Many heads at once. A feed-forward / layer after each. A residual stream. Positions. | FIXED A-2 |
| content/gym7.ts:587 | Vaswani | Stack those blocks, and you have a Transformer. / Mask what comes later, and it can write. | OK |
| content/gym7.ts:587 | Vaswani | My colleagues and I described it in 2017, for translation. / The lecture builds a small one that writes text. | OK |
| content/gym7.ts:587 | Vaswani | This is yours. | OK |
| content/gym7.ts:596 | Vaswani | With the Attention Badge your team can ATTEND: / travel at once to any town you have visited. | OK |
| content/gym7.ts:596 | Vaswani | From the FIELD menu. Then the ferry to Redmond is yours. | OK |
| content/gym8.ts:404 | Sennrich | Back again. Read the meter: what is left after my reply. | OK |
| content/gym8.ts:406 | Sennrich | Welcome to the Token Works. I’m Rico. | OK |
| content/gym8.ts:407 | Sennrich | A translator with a fixed list of words is stuck on any word / not on the list. Rare words, names, new words. | OK |
| content/gym8.ts:408 | Sennrich | Split them into common pieces, and nothing is off the list. / That’s what you did on the presses. | OK |
| content/gym8.ts:409 | Sennrich | Here, every turn holds sixteen tokens. My reply is set first. / A move whose name doesn’t fit what’s left doesn’t run. | OK |
| content/gym8.ts:414 | Sennrich | The meter told you what fit. Try again when you’re ready. | OK |
| content/gym8.ts:418 | Sennrich | Short, efficient, and it all fit. Well read. | OK |
| content/gym8.ts:421 | Sennrich | With that badge your team can MERGE outside of battle: two boulders / into one bridge. Bear Creek, east of town, needs exactly that. | OK |
| content/gym8.ts:423 | Sennrich | Every merge buys a shorter text and costs a bigger vocabulary. / Where to stop is a choice. Good luck up the pass. | OK |
| content/league.ts:246 | Radford | Hello. I’m Alec. This chamber is about scale. | OK |
| content/league.ts:246 | Radford | GPT-2 was much the same design as GPT-1, made bigger / and trained on far more text. Same goal: predict the next token. | OK |
| content/league.ts:246 | Radford | A big run lives or dies by its schedule. Plan one on the dial: / a learning rate for each quarter of the compute. | OK |
| content/league.ts:249 | Howard | Hi, I’m Jeremy. Welcome to the workshop. | OK |
| content/league.ts:249 | Howard | ULMFiT was the recipe: pretrain a language model on lots of general text, / then fine-tune it for your task, with far less labelled data. | OK |
| content/league.ts:249 | Howard | The bench uses the same idea for a newer job. Ask the base model / something, then pick three cards to tune it on. | OK |
| content/league.ts:252 | Li | Welcome to the gallery. I’m Fei-Fei. | OK |
| content/league.ts:252 | Li | ImageNet was millions of labelled pictures, so that models / could be measured on the same test. | OK |
| content/league.ts:252 | Li | Measuring well is harder than it looks. Build a small benchmark / with my curator, and you’ll see why. | OK |
| content/league.ts:255 | Russell | Hello. Stuart Russell. Welcome. | OK |
| content/league.ts:255 | Russell | For a long time we built machines to pursue a fixed objective. / I’ve argued that’s a mistake: we can’t write the objective down perfectly. | OK |
| content/league.ts:255 | Russell | So a machine should be uncertain about what we want, and ask. / Try instructing my assistant. | OK |
| content/league.ts:260 | Radford | The dial first. Four quarters, one setting each. / The countdown is all the compute you get. | OK |
| content/league.ts:261 | Howard | Ask the base model something first. Then three cards from my desk. / Make it answer, not continue. | OK |
| content/league.ts:262 | Li | The benchmark first. My curator will walk you through it. | OK |
| content/league.ts:263 | Russell | Give my assistant its two jobs: the tidying, and the papers / on the lectern. | OK |
| content/league.ts:266 | Radford | That run would train. Warm up, then let it decay. | OK |
| content/league.ts:266 | Radford | My team keeps the same kind of schedule. Small steps while each one / warms up, anything at the peak. Watch the panel. | OK |
| content/league.ts:268 | Howard | That’s the transfer: it learned language from a lot of text first, / so a few examples were enough to teach it a new job. | OK |
| content/league.ts:268 | Howard | My team was fine-tuned on what you show most. / Show it something it hasn’t seen. | OK |
| content/league.ts:270 | Li | A score only means something while the test stays unseen. / You kept it that way. | OK |
| content/league.ts:270 | Li | In here a dial sets the battle’s temperature. Read its plate first. | OK |
| content/league.ts:272 | Russell | It asked when it wasn’t sure. That’s the idea. | OK |
| content/league.ts:272 | Russell | My team adds a different problem: notes slipped into your LLMMON’s / context. A switch clears them. A well-raised one checks with you. | OK |
| content/league.ts:288 | Radford | Well played. | OK |
| content/league.ts:288 | Radford | Bigger models, more data, more compute. It has kept paying off / so far, but only when the run is planned. | P3 C-13 |
| content/league.ts:288 | Radford | Take the Schedule Dial. It shows how fast a run is going / and how much compute it has left. | OK |
| content/league.ts:291 | Howard | Nicely done. | OK |
| content/league.ts:291 | Howard | Here: the Adapter Kit. A small adapter on top of a model. / The model underneath stays as it was. | OK |
| content/league.ts:293 | Li | Thank you. That was well measured. | OK |
| content/league.ts:293 | Li | Take the Held-out Set: sealed cards nobody has trained on. / Open them only to test. | OK |
| content/league.ts:295 | Russell | Thank you. | OK |
| content/league.ts:295 | Russell | Take the Uncertainty Lens. It shows how sure a system is / about what you want. | OK |
| content/league.ts:295 | Russell | Whether we can build machines like that reliably is still / an open question. It’s worth working on. | OK |
| content/league.ts:423 | Radford | That would train. Come and battle when you’re ready. | OK |
| content/league.ts:495 | Howard | Three examples, and it learned the job. Come on up when you’re ready. | OK |
| content/league.ts:627 | Li | Well built. Come and battle when you’re ready. | OK |
| content/league.ts:684 | Russell | Good. Come and battle when you’re ready. | OK |
| content/mountainview.ts:708 | Jensen Huang | Hello again! Another Token Mart, another chance to save. | OK |
| content/mountainview.ts:708 | Jensen Huang | You know the rule. The more you buy... | OK |
| content/mountainview.ts:708 | Jensen Huang | Here. A Great Orb, on me. | OK |
| content/mountainview.ts:713 | Jensen Huang | Same jacket. Different town. | OK |
| content/mountainview.ts:713 | Jensen Huang | A good jacket goes everywhere. So do good chips. | OK |
| content/mountainview.ts:766 | Demis Hassabis | The Normal Badge! Then it’s office hours. Three questions, / and a little something from the gift shop if you get them. | OK |
| content/mountainview.ts:779 | Demis Hassabis | Three for three! A flat slope learns nothing, small errors compound, / and an average of one is just the one. | OK |
| content/mountainview.ts:779 | Demis Hassabis | From the gift shop. Don’t tell the moth. | OK |
| content/mountainview.ts:782 | Demis Hassabis | ${right} of 3. Close! The Stream Tower floors have every answer. / Come back any time. | OK |
| content/mountainview.ts:791 | Demis Hassabis | Ah, a visitor! Do you play? Pull up a cushion. | OK |
| content/mountainview.ts:791 | Demis Hassabis | Go is a beautiful game. More possible positions / than there are atoms in the universe, people like to say. | OK |
| content/mountainview.ts:791 | Demis Hassabis | Games are wonderful practice rooms. You get to learn how to learn. | OK |
| content/mountainview.ts:794 | Demis Hassabis | Here. Something for the road. | OK |
| content/mountainview.ts:807 | Demis Hassabis | If you ever train a Google LLMMON, a Gemma or a Gemini, / bring it by. I know a trick it would like. | OK |
| content/mountainview.ts:825 | Demis Hassabis | It anchors a hit in what it can look up. It never misses. / Good luck at the tower. | OK |
| content/mountainview.ts:870 | Kaiming | The creek is churning. Face the water and use NORMALIZE. | OK |
| content/mountainview.ts:873 | Kaiming | Bay crossing is just east. SFO is past it. / Safe travels, {player}. | OK |
| content/mountainview.ts:880 | Kaiming | {player}! I was sketching the rapids. The Normal Badge, already! | OK |
| content/mountainview.ts:880 | Kaiming | The footbridge washed out. The creek’s far too rough to swim. / But a calm stream is the whole idea, isn’t it? | OK |
| content/mountainview.ts:880 | Kaiming | Face the water. Your team can NORMALIZE it: calm it into a raft and ride. | OK |
| content/mountainview.ts:894 | Kaiming | There you go! Ride across; step ashore and the raft stays behind. | OK |
| content/mountainview.ts:894 | Kaiming | FIELD in the menu has it too, or SELECT, once it’s your quick skill. | OK |
| content/mountainview.ts:898 | Kaiming | One more thing. A Skip Link: a shortcut past the layers. / An MLP that holds one can become a ResNet. Deep, and still learning. | OK |
| content/mountainview.ts:901 | Kaiming | The bay crossing is east. SFO is past it. / Good luck, you and ${starterName(s)}. | OK |
| content/paloalto.ts:281 | Bengio | Oh, hello! A visitor. You must be {player}. / Andrej wrote to say you might come through. | P3 C-15 |
| content/paloalto.ts:281 | Bengio | Forgive the mess. I borrowed far too many books. / I’m Bengio. I look after the Embedding Gym, the blue dome. | OK |
| content/paloalto.ts:287 | Bengio | Have you noticed how this library is shelved? / Not A to Z. By meaning. | OK |
| content/paloalto.ts:287 | Bengio | Rain sits by rivers. Soup sits by jam. / Find one book you like, and its neighbours are probably good too. | OK |
| content/paloalto.ts:287 | Bengio | Hold that thought. Over in my gym, every word gets a place like that. | OK |
| content/paloalto.ts:291 | Bengio | I should go and open up. Come and see me when you’re ready. | OK |
| content/paloalto.ts:301 | Bengio | Two challengers. Then the gym will have a queue. | OK |
| content/paloalto.ts:301 | Bengio | Whoever wins between you can go first. I’ll wait upstairs. | OK |
| content/paloalto.ts:357 | Bengio | Hello again! Have you looked at how the shelves are arranged? | OK |
| content/paloalto.ts:634 | Bengio | A score only means something about questions it hasn’t seen. / We don’t have any of those left, for this one. | OK |
| content/paloalto.ts:651 | Bengio | Now, something cheerful. The road south is blocked, / and I believe your new badge can help. | OK |
| content/paloalto.ts:651 | Bengio | Come with me. | OK |
| content/paloalto.ts:655 | Bengio | Archive crates. Too heavy to push. | OK |
| content/paloalto.ts:655 | Bengio | But a crate knows its own kind. With EMBED, it slides along / until it sits beside the nearest one like it. | OK |
| content/paloalto.ts:655 | Bengio | Face the crate and press A. Watch where it wants to go. | OK |
| content/paloalto.ts:668 | Bengio | Face a crate and press A. EMBED will do the rest. | OK |
| content/paloalto.ts:689 | Bengio | There. Like went to like, and the road is clear. | OK |
| content/paloalto.ts:689 | Bengio | That’s all an embedding is, really. Everything given a place, / so that similar things end up side by side. | OK |
| content/paloalto.ts:689 | Bengio | Mountain View is down Route 237. Ioffe keeps a tower there. / Good luck, {player}. And ${starterName(s)}. | OK |
| content/redmond.ts:377 | Satya Nadella | Enjoy Redmond, {player}. The rain is part of the charm. | OK |
| content/redmond.ts:381 | Satya Nadella | Hello again, {player}. Welcome to Redmond. | OK |
| content/redmond.ts:382 | Satya Nadella | Hello. Satya. Welcome to Redmond. | OK |
| content/redmond.ts:383 | Satya Nadella | If the rain stops, there may be cricket on the lawn later. / It rarely stops. | OK |
| content/rival.ts:102 | Prof. Karpathy | Ah, Yilong! As it happens, there are two left in the satchel. / Would you like one? | OK |
| content/rival.ts:134 | Prof. Karpathy | Ha! That one has been waiting at my door every morning for a month. / He says he’s “just visiting the area”. | OK |
| content/seattle.ts:321 | Mark Zuckerberg | Oh, hey. Nice day for it. / I like a park bench in the rain. | OK |
| content/seattle.ts:322 | Mark Zuckerberg | Here, for the road. | OK |
| content/story.ts:247 | Prof. Karpathy | Welcome to my lab! And thank you, again. / I’d still be explaining backprop to that HalluciHound if you hadn’t shown up. | OK |
| content/story.ts:247 | Prof. Karpathy | ${starterName(s)} seems to like you. Keep it! / A LLMMON learns best from a trainer it trusts. | OK |
| content/story.ts:247 | Prof. Karpathy | Oh, but it took a few hits back there. Let me defrag your partner. | OK |
| content/story.ts:254 | Prof. Karpathy | There! ${starterName(s)} is good as new. Fresh weights, clean context. | OK |
| content/story.ts:254 | Prof. Karpathy | And please, take this. It’s my latest invention! | OK |
| content/story.ts:258 | Prof. Karpathy | The PromptDex! It records every LLMMON you see and catch. / Think of it as a dataset you build just by walking around. | OK |
| content/story.ts:258 | Prof. Karpathy | You’ll need these to fill it, too. | OK |
| content/story.ts:263 | Prof. Karpathy | And two Patches, just in case. Each one restores 20 HP. / If a battle goes badly, choose BAG, then Patch. | OK |
| content/story.ts:268 | Prof. Karpathy | Weaken a wild LLMMON, then throw a Prompt Orb. / A good prompt is short, specific and a little bit lucky. | OK |
| content/story.ts:268 | Prof. Karpathy | Route 101 leads north to SoMa Node. / There’s a Model Center to heal your team, and a Token Mart for supplies. | OK |
| content/story.ts:268 | Prof. Karpathy | But drop by and see your mom first. She’ll want to hear all about it! | OK |
| content/story.ts:277 | Prof. Karpathy | One more thing. Anyone can USE a LLMMON. / I want you to understand one well enough to build it. | OK |
| content/story.ts:277 | Prof. Karpathy | So take this Notebook. Eight gyms, eight ideas. / Write each one down when it finally clicks. | OK |
| content/story.ts:281 | Prof. Karpathy | The red tab is for things that worry me. / Like a HalluciHound on a quiet route. | OK |
| content/story.ts:281 | Prof. Karpathy | It was fluent, sure of itself, and wrong. / And I don’t think anybody meant it to be. Write that down. | OK |
| content/story.ts:303 | Prof. Karpathy | Let’s see your PromptDex... / ${seen} seen, ${caught} caught. Excellent data! | OK |
| content/story.ts:303 | Prof. Karpathy | There are more LLMMON in the tall grass of Route 101. Go and meet them! | OK |
| content/story.ts:303 | Prof. Karpathy | Wonderful! You’re already beating my benchmark. Don’t tell my reviewers. | OK |
| content/story.ts:363 | Prof. Karpathy | H-help! Somebody, anybody! | OK |
| content/story.ts:373 | Prof. Karpathy | Easy there! Good HalluciHound... / I am NOT a chew toy, whatever your training data says! | OK |
| content/story.ts:379 | Prof. Karpathy | You! Is that my satchel?! Brilliant! / Quick, open it and grab a LLMMON! | OK |
| content/story.ts:381 | Prof. Karpathy | You! My satchel, it\u2019s right there by your feet! / Quick, grab a LLMMON out of it! | OK |
| content/story.ts:409 | Prof. Karpathy | Phew... Look at it run! | OK |
| content/story.ts:422 | Prof. Karpathy | Thank you! You must be the new kid from the moving truck. | OK |
| content/story.ts:422 | Prof. Karpathy | {player}, right? I\u2019m Professor Karpathy! | P3 C-12 (title) |
| content/story.ts:422 | Prof. Karpathy | That was a HalluciHound. They make things up with total confidence, / and get VERY upset when you check their sources. | OK |
| content/story.ts:422 | Prof. Karpathy | Odd, though. That one wasn\u2019t really wild. / Its weights looked half-baked, like someone stopped training it halfway. | OK |
| content/story.ts:422 | Prof. Karpathy | Nobody would do that on purpose. Something upstream must be leaking. / Hm. I’ll worry about it after lunch. Possibly during. | OK |
| content/story.ts:422 | Prof. Karpathy | Come back to my lab with me. I\u2019d like to thank you properly! | OK |
| content/toronto.ts:342 | Arthur Mensch | Hello! Arthur Mensch. I’m between flights. / Toronto, then Waterloo, then home. Winter is good for flying. | OK |
| content/toronto.ts:345 | Arthur Mensch | If you ever travel with a Mistral LLMMON, come and find me. / I know a move it would like. | OK |
| content/toronto.ts:350 | Arthur Mensch | Your Mistral already knows Le Chat. It looks well looked after. | OK |
| content/toronto.ts:581 | Hinton | There you are. The bridge has been closed since the first snow. | OK |
| content/toronto.ts:581 | Hinton | A chain is only links, each one hooked to the next. / From one end you can reach the far side, link by link. | OK |
| content/toronto.ts:581 | Hinton | Stand at the edge, face the gap, and use CHAIN RULE. / There’s an anchor post on the other side. | OK |
| content/toronto.ts:586 | Hinton | Face the gap from the edge and use CHAIN RULE. Go on. | OK |
| content/toronto.ts:592 | Hinton | (From across the ravine) Link by link! Exactly. | OK |
| content/toronto.ts:592 | Hinton | Waterloo is west, along the 401. Safe travels, {player}. | OK |
| content/toronto.ts:654 | Jensen Huang | A leather jacket, in a Toronto winter. My team tried to stop me. / Great weather for cooling, though. Stay warm out there. | P3 C-10 |
| content/waterloo.ts:496 | van den Oord | In the dark, use DILATE. From FIELD, or with SELECT. | OK |
| content/waterloo.ts:496 | van den Oord | The light grows the way the tower’s layers do: it reaches further. | OK |
| content/waterloo.ts:498 | van den Oord | You came. Good. This is the hut over the steam tunnels. | OK |
| content/waterloo.ts:498 | van den Oord | Sofia lost her Iron Ring down there, and it is very dark. | OK |
| content/waterloo.ts:498 | van den Oord | In the dark, try DILATE: your light starts at one step and reaches / out four. Hidden things glint when it touches them. | OK |
| content/waterloo.ts:498 | van den Oord | From the FIELD menu, or with SELECT. Go on. I’ll wait with Sofia. | OK |

**Lines naming a real person or organisation (any speaker; signs, credits, citations, dex, type chart):**

| Where | Key | Verbatim | Verdict |
| --- | --- | --- | --- |
| scenes/IntroScene.ts:120 | st | My name is Karpathy. Everyone calls me the LLMMON Professor. | OK |
| systems/badges.ts:25 | wave | van den Oord | OK |
| content/alexnet.ts:159 | was | A. Krizhevsky, I. Sutskever, G. E. Hinton. 2012. | OK |
| content/alexnet.ts:160 | was | The third name rings a bell. Toronto. The dojo. | OK |
| content/caltrain.ts:90 | backfillOldSave | A courier on a bike skids to a stop. / “Parcel for {player}, from Prof. Karpathy!” | P3 C-12 (title) |
| content/cascade.ts:398 | cd_yilong_walk | Grok carried the moral support. | LEAD (C-9/C-17) |
| content/cascade.ts:415 | cd_yilong_walk | Grok wants to know if the copies are “out there” like aliens. | LEAD (C-9/C-17) |
| content/cascade.ts:415 | cd_yilong_walk | I said more like files. Grok is disappointed. | LEAD (C-9/C-17) |
| content/cascade.ts:1255 | me | On it. Grok, hold the torch. | LEAD (C-9/C-17) |
| content/cascade.ts:1301 | introText | Whatever’s next, Grok and I are in. Not to post. To help. | LEAD (C-9/C-17) |
| content/cascade.ts:1324 | phoneCalls | (On the phone) Fang Rui, DeepSeek’s delegate. Two-thirteen. / I’ve written it down. | OK |
| content/cascade.ts:1325 | phoneCalls | (On the phone) Dev Bhatt, for Cohere. Two of those sites are / on my lists. Finally, a use for my lists. | OK |
| content/cascade.ts:1326 | phoneCalls | (On the phone) Hollis Marsh, Anthropic’s delegate. / Share the checkpoint’s hashes too. | OK |
| content/champion.ts:29 | PROF | Prof. Karpathy | P3 C-12 (title) |
| content/credits.ts:11 | CREDITS | Prof. Karpathy, who explained it twice | P3 C-12 (title) |
| content/credits.ts:13 | CREDITS | Rumelhart, who walked it backwards | OK |
| content/credits.ts:13 | CREDITS | Shannon, who was not surprised | OK |
| content/credits.ts:14 | CREDITS | Bengio, who gave every word a place | OK |
| content/credits.ts:14 | CREDITS | Ioffe, who kept the stream steady | OK |
| content/credits.ts:15 | CREDITS | Gemma 4, GPT-5.4 mini, Mistral Medium | OK |
| content/credits.ts:16 | CREDITS | Llama Scout, Mistral Small, Phi mini | OK |
| content/credits.ts:17 | you | Grok, who let you win (it did not) | LEAD (C-9/C-17) |
| content/credits.ts:27 | you | Kaiming and his dials | OK |
| content/credits.ts:32 | you | Toronto, Highway 401 and Waterloo | OK |
| content/credits4c.ts:12 | CREDITS_ACT2 | Hinton, who did it by hand | OK |
| content/credits4c.ts:16 | CREDITS_ACT2 | van den Oord, who heard further | OK |
| content/credits6c.ts:35 | CREDITS_FINAL | Radford, Howard, Li and Russell | OK |
| content/credits6c.ts:35 | CREDITS_FINAL | Champion: Prof. Karpathy | P3 C-12 (title) |
| content/credits6c.ts:38 | CREDITS_FINAL | Hollis Marsh, Anthropic | OK |
| content/credits6c.ts:38 | CREDITS_FINAL | Teo Ramírez, OpenAI | OK |
| content/credits6c.ts:38 | CREDITS_FINAL | Annika Brandt, Google | OK |
| content/credits6c.ts:38 | CREDITS_FINAL | Gao Ming, Zhipu | OK |
| content/credits6c.ts:39 | CREDITS_FINAL | Fang Rui, DeepSeek | OK |
| content/credits6c.ts:39 | CREDITS_FINAL | Élodie Garnier, Mistral | OK |
| content/credits6c.ts:39 | CREDITS_FINAL | Shen Yue, Moonshot | OK |
| content/credits6c.ts:39 | CREDITS_FINAL | Dev Bhatt, Cohere | OK |
| content/credits6c.ts:39 | CREDITS_FINAL | Rosa Quintero, xAI | OK |
| content/credits6c.ts:39 | CREDITS_FINAL | Tomasz Nowak, Meta | OK |
| content/credits6c.ts:40 | CREDITS_FINAL | Ruth Okafor, Microsoft | OK |
| content/credits6c.ts:40 | CREDITS_FINAL | Zhou Jie, Alibaba | OK |
| content/credits6c.ts:43 | CREDITS_FINAL | (Andrej Karpathy’s lectures) | OK |
| content/credits6c.ts:43 | CREDITS_FINAL | Intro to AI safety (aisafety.info) | OK |
| content/credits6c.ts:44 | CREDITS_FINAL | Six Thoughts on AI Safety (Barak) | OK |
| content/credits6c.ts:44 | CREDITS_FINAL | AI for AI safety (Carlsmith) | OK |
| content/credits6c.ts:44 | CREDITS_FINAL | research uplift? (Shlegeris) | OK |
| content/credits6c.ts:45 | CREDITS_FINAL | Human Compatible (Russell) | OK |
| content/credits6c.ts:45 | CREDITS_FINAL | (Krakovna and colleagues) | OK |
| content/credits6c.ts:45 | CREDITS_FINAL | linear probes (Alain and Bengio) | OK |
| content/credits6c.ts:46 | CREDITS_FINAL | (Apollo Research) | OK |
| content/credits6c.ts:46 | CREDITS_FINAL | (Yang and colleagues) | OK |
| content/eggs.ts:157 | D | Dario Amodei | OK |
| content/eggs.ts:168 | A | Sam Altman | OK |
| content/eggs.ts:178 | J | Jensen Huang | OK |
| content/gym2.ts:1100 | tag | Somebody has written underneath: “Shannon’s list is longer.” | OK |
| content/gym2.ts:1117 | POST_LINES | Train a tiny network on those names with Rumelhart’s nudges / and it learns this very same table. Funny old world. | OK |
| content/gym2.ts:1226 | first | Shannon’s whole team runs on one trick: / count which letter follows which. | OK |
| content/gym2.ts:1229 | after | You beat Shannon! The table never understood a thing. / It just counted. Pretty good for counting, huh? | OK |
| content/gym2.ts:1246 | again | Shannon says that’s maximum entropy. | OK |
| content/gym2.ts:1251 | again | BIGRAM GYM Leader: Shannon | OK |
| content/gym3.ts:242 | map | Bengio’s waiting for you outside. Well. He was. | OK |
| content/gym3.ts:445 | hallSolved | Bengio’s rule: three of your moves in a window. Two of a kind, and we brace! | OK |
| content/gym3.ts:1099 | POST | Mountain View is down Route 237. Ioffe keeps the signals healthy there. | OK |
| content/gym4.ts:214 | opened | STREAM TOWER Leader: Ioffe | OK |
| content/gym4.ts:917 | i | A note in Kaiming’s hand: “More inlets, smaller weights.” | OK |
| content/gym5.ts:143 | wire | Rumelhart, Hinton and Williams. Nature, 1986. | OK |
| content/gym6.ts:134 | pages | WAVE TOWER Leader: van den Oord | OK |
| content/gym7.ts:156 | r | Welcome to the Attention Gym! Five rooms, then Vaswani. | OK |
| content/gym7.ts:164 | r | Below, smaller: “Attention Is All You Need.” / Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser, Polosukhin. 2017. | OK |
| content/gym7.ts:170 | r | Grok says attention is all you need. | LEAD (C-9/C-17) |
| content/gym7.ts:170 | r | I said Grok also needs a nap. Grok disagreed. | LEAD (C-9/C-17) |
| content/gym7.ts:541 | g7_hana | Head H, the last of the eight. Vaswani is upstairs. | OK |
| content/gym8.ts:235 | gym8_r3 | Starting from raw bytes, not letters, is GPT-2’s trick (Radford / et al., 2019): any text at all can be set, emoji included. | OK |
| content/highway401.ts:505 | DENISE | You walked here? From Toronto? Over the millpond? | OK |
| content/highway401.ts:623 | MIREILLE | Last week, a DeepSeek. It said it was from the deep end. | OK |
| content/highway401.ts:1180 | T | {player}! Mireille called me. I came up from Toronto in a plough. / Well, behind a plough. | OK |
| content/highway401.ts:1272 | t | We’ll be landing in Toronto shortly. It’s minus twelve. | OK |
| content/index.ts:63 | continued | Act 1 complete. To be continued in Toronto\u2026 | OK |
| content/league.ts:149 | A | Professor Russell has been away at conferences all year. / He’s back for the League. | OK |
| content/league.ts:183 | who | Radford’s team starts slow. Don’t throw your biggest move into / a warm-up: it overshoots. | OK |
| content/league.ts:184 | who | Howard tunes his team on whatever you lean on. Show him something new. | OK |
| content/league.ts:185 | who | Li’s dial starts hot. Turn it down, then don’t repeat yourself. | OK |
| content/league.ts:186 | who | Russell’s team slips notes into your LLMMON’s head. Switching clears it. | OK |
| content/league.ts:507 | r | Howard’s ULMFiT tuned a pretrained model to sort text, / like reviews. Tuning one to answer questions came a few years later. | OK |
| content/league.ts:571 | step | Professor Karpathy once labelled pictures for ImageNet’s test himself, / to see how well a person does. It takes care. | P3 C-12 (title) |
| content/league.ts:645 | A | Hello! I’m Professor Russell’s assistant. What should I do? | OK |
| content/league.ts:661 | you | Russell’s idea: a machine that isn’t sure what you want / has a reason to ask, and to let you correct it. | OK |
| content/league.ts:692 | o | Old law books, and a thick textbook on artificial intelligence / by Russell and Norvig, much used. | OK |
| content/lenet.ts:244 | hit | Y. LeCun, L. Bottou, Y. Bengio, P. Haffner. 1998. | OK |
| content/lenet.ts:245 | hit | Under it, an older typed card: hand-written zip codes, / read by a network trained with backprop. LeCun et al., 1989. | OK |
| content/menlo.ts:67 | rotate | Sorry! The Bigram Gym is closed this morning. / Shannon is judging the open day at the Scorewell campus. | P3 C-11 (lead) |
| content/menlo.ts:146 | rotate | Shannon at the gym once guessed a whole sentence one letter at a time. / He was right more often than he was wrong. I lost my shirt. | OK |
| content/menlo.ts:151 | rotate | Shannon taught me. On a unicycle. In a corridor. At midnight. | OK |
| content/menlo.ts:247 | N | The Bigram Gym? Shannon’s place. Brilliant fellow. | OK |
| content/menlo.ts:332 | st | You beat Shannon? We passed on the Bigram Gym in its seed round. | OK |
| content/menlo.ts:513 | proxy | Taking on the Bigram Gym? Shannon was here judging all morning. / He’s heading back now. Free advice: be surprising! | P3 C-11 (lead) |
| content/menlo.ts:515 | proxy | And you already have Shannon’s badge! He was here judging / all morning and never said a word. Modest man. | P3 C-11 (lead) |
| content/menlo.ts:629 | r | Shannon sent me! Step into the tall grass by me / and I’ll show you SAMPLE. | OK |
| content/menlo.ts:664 | yilong | I beat Shannon this morning. Well, I almost beat Shannon. / He said my moves were “extremely predictable”. I took it as a compliment. | OK |
| content/menlo.ts:669 | Also | I posted it. Forty likes. Thirty-nine are Grok. | LEAD (C-9/C-17) |
| content/menlo.ts:671 | Also | Next stop: the library in Palo Alto. Rematch. Grok has been reading. | LEAD (C-9/C-17) |
| content/mountainview.ts:508 | r | STREAM TOWER: Mountain View Gym Leader: Ioffe | OK |
| content/mountainview.ts:688 | N | The Stream Tower leader, Ioffe? Lovely man. Very tidy. | OK |
| content/mountainview.ts:717 | J | EXHIBIT 1: ENIAC, unveiled 1946. | OK |
| content/mountainview.ts:723 | J | Frank Rosenblatt’s team built it around 1958 to 1960. / A camera of 400 light cells, a grid twenty by twenty. | OK |
| content/mountainview.ts:729 | J | EXHIBIT 3: ELIZA, 1966, by Joseph Weizenbaum at MIT. | OK |
| content/mountainview.ts:741 | J | 2015: a careful way to size the first weights of ReLU networks / (He and colleagues), and batch normalization (Ioffe and Szegedy). | OK |
| content/mountainview.ts:746 | J | “Q1: How many tubes in ENIAC? Q2: Who found the moth?” | OK |
| content/mountainview.ts:749 | J | ENIAC weighed thirty tons. My laptop is lighter. My backpack isn’t. | OK |
| content/mountainview.ts:788 | D | Demis Hassabis | OK |
| content/notebookPages.ts:33 | credit | In memory of David Rumelhart 1986 | OK |
| content/notebookPages.ts:43 | credit | In memory of Claude Shannon 1948 | OK |
| content/notebookPages.ts:53 | credit | Bengio Ducharme Vincent Jauvin 2003 | OK |
| content/notebookPages.ts:64 | credit | Ioffe + Szegedy 2015 / He et al. 2015 | OK |
| content/notebookPages.ts:75 | credit | Rumelhart Hinton + Williams 1986 | OK |
| content/notebookPages.ts:86 | credit | van den Oord et al. 2016 - WaveNet | OK |
| content/notebookPages.ts:96 | credit | Vaswani et al. 2017 | OK |
| content/notebookPages.ts:106 | credit | Gage / Sennrich+ 2016 / Radford+ 2019 | OK |
| content/notebookPages.ts:120 | credit | Radford+ 2018 2019 / Kaplan+ 2020 | OK |
| content/notebookPages.ts:130 | credit | Howard + Ruder 2018 / Ouyang+ 2022 | OK |
| content/notebookPages.ts:131 | source | Karpathy: Deep Dive into LLMs | OK |
| content/notebookPages.ts:140 | credit | Deng+ Fei-Fei Li 2009 ImageNet | OK |
| content/notebookPages.ts:148 | lines | Russell argues it should stay unsure of what we want, and ask. | OK |
| content/notebookPages.ts:150 | credit | Christiano+ 2017 / Russell 2019 | OK |
| content/notebookPages.ts:151 | source | Karpathy: Intro to LLMs 2023 | OK |
| content/notebookPages.ts:160 | credit | Karpathy: micrograd to nanochat | OK |
| content/notebookPages.ts:187 | source | aisafety.info intro - step 1 | OK |
| content/notebookPages.ts:196 | credit | Shlegeris / Carlsmith | OK |
| content/notebookPages.ts:197 | source | aisafety.info intro - step 4 | OK |
| content/notebookPages.ts:219 | source | aisafety.info intro - step 6 | OK |
| content/notebookPages.ts:230 | source | Barak: Six Thoughts on AI Safety | OK |
| content/notebookPages.ts:240 | source | aisafety.info intro - step 5 | OK |
| content/notebookPages.ts:246 | lines | Barak argues it is neither enough alone nor strictly needed. | OK |
| content/notebookPages.ts:262 | source | Krakovna et al: specification gaming | OK |
| content/notebookPages.ts:274 | source | Carlsmith: AI for AI safety | OK |
| content/notebookPages.ts:288 | source | Alain + Bengio 2016 - linear probes | OK |
| content/notebookPages.ts:308 | source | aisafety.info intro - step 10 | OK |
| content/notebookPages.ts:334 | source | Apollo Research 2024 scheming evals | OK |
| content/notebookPages.ts:344 | source | aisafety.info intro - steps 3 + 8 | OK |
| content/notebookPages.ts:353 | lines | Barak argues catching problems matters more than preventing all. | OK |
| content/notebookPages.ts:368 | source | Yang et al 2023 - rephrased samples | OK |
| content/notebookPages.ts:387 | lines | Russell argues machines should stay unsure of what we want. | OK |
| content/notebookPages.ts:391 | source | Russell: Human Compatible 2019 | OK |
| content/notebookPages.ts:399 | lines | Carlsmith calls it capability restraint. | OK |
| content/notebookPages.ts:421 | lines | Barak and others think we could survive even an unaligned one. | OK |
| content/notebookPages.ts:425 | source | aisafety.info intro - step 9 / Barak | OK |
| content/notebookPages.ts:435 | source | aisafety.info intro - step 11 | OK |
| content/overfitYard.ts:158 | plain | The rest has been torn off. Someone has pinned a sticky note: / “Goodhart’s law. Look it up.” | OK |
| content/overfitYard.ts:202 | yilong | Grok’s asleep, or I’d take him myself. Go on, {player}. / I’ll guard the door. And post the highlights. | LEAD (C-9/C-17) |
| content/overfitYard.ts:218 | yilong | Every turn, my hounds use Goodhart’s Law on themselves. / Attack up! Sp. Atk up! The number on the screen only rises. | OK |
| content/paloalto.ts:222 | r | Professor Bengio is at the library, returning a stack of books. / The clock tower, across the road. He’ll open up when he’s back. | OK |
| content/paloalto.ts:254 | N | Bengio at the dome? Lovely man. Talks about words as if they had addresses. | OK |
| content/paloalto.ts:319 | id | Grok read your whole battle history last night. / And my ${s.speciesName(RIVAL_STARTER_FOR[mine] ?? 'claude_fable')} evolved. Into ${s.speciesName(RIVAL_EVOLVED[RIVAL_STARTER_FOR[mine] ?? 'claude_fable'])}. | LEAD (C-9/C-17) |
| content/paloalto.ts:323 | id | Bengio beat me in four turns. FOUR. And then he gave me a reading list. | OK |
| content/paloalto.ts:338 | switched | You switched right when Grok wound up. Rude. Smart. Rude. | LEAD (C-9/C-17) |
| content/paloalto.ts:338 | switched | Grok says it saw that coming. Grok sees everything coming. Afterwards. | LEAD (C-9/C-17) |
| content/paloalto.ts:340 | plain | Grok says it was holding back. It was not holding back. | LEAD (C-9/C-17) |
| content/paloalto.ts:664 | it | Mountain View is south. Ioffe will keep you on your toes. | OK |
| content/pauseMeeting.ts:55 | pm_dario | Hello. Dario. Pleased to meet you. | OK |
| content/pauseMeeting.ts:57 | pm_demis | Hello. Demis. Good to meet you. | OK |
| content/pauseMeeting.ts:58 | pm_arthur | Arthur Mensch | OK |
| content/pauseMeeting.ts:58 | pm_arthur | Hello. Arthur Mensch. Pleased to meet you. | OK |
| content/pauseMeeting.ts:59 | pm_satya | Satya Nadella | OK |
| content/pauseMeeting.ts:59 | pm_satya | Hello. Satya. I came in from Redmond this morning. | OK |
| content/pauseMeeting.ts:73 | pm_d_cohere | I took the train from Toronto. It was on time. I checked twice. | OK |
| content/pauseMeeting.ts:340 | me | Tess said you’d come. So did Professor Karpathy, by email. Twice. | P3 C-12 (title) |
| content/pauseMeeting.ts:573 | Y | Grok wants to post about the board. I said not yet. | LEAD (C-9/C-17) |
| content/pauseMeeting.ts:573 | Y | First time I’ve ever said “not yet” to Grok. | LEAD (C-9/C-17) |
| content/rival.ts:75 | tx | Professor Karpathy’s handing out starters any day now. / I’m getting the fastest one. Obviously. | P3 C-12 (title) |
| content/rival.ts:118 | sawDana | GROK! xAI’s finest. / It answers before you finish asking. Sometimes before you start. | OK |
| content/rival.ts:119 | sawDana | A Grok! Hm. You know, you look awfully familiar... | FIXED C-1 (now the Aide) |
| content/rival.ts:127 | sawDana | Grok, return! We’ve got a route to win. | LEAD (C-9/C-17) |
| content/rival.ts:167 | mins | I did this route in four. Grok did it in two. / Grok doesn’t stop for grass. | LEAD (C-9/C-17) |
| content/rival.ts:182 | easy | Huh. ${starterName(s)}’s still pretty green, isn’t it? / Fine. I’ll go easy on you. A bit. Don’t tell Grok. | LEAD (C-9/C-17) |
| content/rival.ts:194 | r | Grok wants a rematch. Grok always wants a rematch. / Grok is extremely online. | LEAD (C-9/C-17) |
| content/rival.ts:225 | FOUNTAIN_LINES | Okay, it’s for a faster Grok. Already came true. / I wished an hour ago, obviously. | LEAD (C-9/C-17) |
| content/rival.ts:226 | FOUNTAIN_LINES | I timed it. Twice. Grok says 0.9. / Grok likes a round number. | LEAD (C-9/C-17) |
| content/rival.ts:227 | FOUNTAIN_LINES | I panicked and wrote “Grok”. / We’re both on the waitlist now. | LEAD (C-9/C-17) |
| content/routes3.ts:175 | i | Gemini Flash is fast. Mistral Medium is faster in a headwind. / There is always a headwind. | OK |
| content/routes3.ts:223 | G | Shannon in Menlo Park teaches a trick called SAMPLE. / Come back when you can do it. | OK |
| content/routes3.ts:668 | N | Ioffe’s badge does it. I just paddle. | OK |
| content/seattle.ts:69 | TICKER | (Two rows back) I’m on this flight! Nobody tell Grok. | LEAD (C-9/C-17) |
| content/seattle.ts:93 | t | And there’s a gym on the avenue. Vaswani’s. / The ferry to Redmond wants that badge. | OK |
| content/seattle.ts:214 | Y | Grok tried to attend to everything at once. It got a headache. | LEAD (C-9/C-17) |
| content/seattle.ts:311 | MARK | Mark Zuckerberg | OK |
| content/seattle.ts:373 | have | Alain and Bengio wrote it up in 2016. | OK |
| content/sfo.ts:421 | me | Toronto! The professor’s sending you to Hinton? Wonderful. | OK |
| content/sfo.ts:477 | A | {player}! Toronto, the 10:40. Your seat’s still held. | OK |
| content/sfo.ts:478 | A | Board the flight to Toronto? | OK |
| content/sfo.ts:482 | A | The Toronto flight has left, I’m afraid. | OK |
| content/sfo.ts:487 | A | Gate A1: Toronto, 10:40. And a launch party at 10:41, apparently. | OK |
| content/sfo.ts:490 | A | Toronto, 10:40, now boarding! Name? {player}... | OK |
| content/sfo.ts:490 | A | Yes! A ticket was booked for you this morning. By a Prof. Karpathy. | P3 C-12 (title) |
| content/sfo.ts:491 | A | “Toronto next: Hinton’s dojo. Bring your Notebook. K.” | OK |
| content/sfo.ts:492 | A | Board the flight to Toronto? (This ends Act 1. Play on after.) | OK |
| content/sfo.ts:539 | Y | Window seat’s yours. Obviously. Grok wanted it. Grok got outvoted. | LEAD (C-9/C-17) |
| content/sfo.ts:540 | Y | A man at duty free asked for a selfie. With Grok, not me. | LEAD (C-9/C-17) |
| content/sfo.ts:540 | Y | Grok said yes before I did. | LEAD (C-9/C-17) |
| content/sfo.ts:545 | Y | {player}! You’re on the Toronto flight too? Of course you are. | OK |
| content/sfo.ts:549 | Y | Here. I bought two of these at duty free. / Grok calculated you need them more than me. It rounded up. | LEAD (C-9/C-17) |
| content/sfo.ts:551 | Y | See you in Toronto. Bring a coat. Grok didn’t. | LEAD (C-9/C-17) |
| content/sfo.ts:642 | r | The Toronto flight’s at stand 1. / Board through the gate, not the tarmac, please. | OK |
| content/sfo.ts:648 | r | The Toronto flight, at stand 1. The crew are loading meals. | OK |
| content/sfo.ts:698 | p | Your flight’s at Gate A1, by the way. Toronto. | OK |
| content/story.ts:22 | st | My name is Karpathy. People around here call me the LLMMON Professor. | OK |
| content/story.ts:107 | me | Oh, {player}! That was Professor Karpathy\u2019s lab on the phone. | P3 C-12 (title) |
| content/story.ts:313 | claude_fable | Claude Fable, Anthropic\u2019s storyteller. / Warm, thoughtful, and very hard to argue with. | OK |
| content/story.ts:314 | gpt_5_5 | GPT 5.5, OpenAI\u2019s all-rounder. / If there’s an API for something, it’s already calling it. | OK |
| content/story.ts:315 | glm | GLM, Zhipu\u2019s thinker. / It solves problems by drawing graphs nobody asked for. | OK |
| content/summit.ts:209 | i | THE FRONTIER FOUR (this season) Radford, Howard, Li, Russell | OK |
| content/summit.ts:209 | i | CHAMPION Prof. Karpathy | P3 C-12 (title) |
| content/summit.ts:274 | i | Rosa from xAI says I’m “their intern”. I never applied. | OK |
| content/summit.ts:321 | anthropic | Hollis Marsh, Anthropic’s delegate. I brought two pens again. | OK |
| content/summit.ts:322 | openai | Teo, for OpenAI. My daughter asked me if this was the drill again. | OK |
| content/summit.ts:323 | google | Annika Brandt, Google. We got our stop time down to / three seconds since Waterloo. | OK |
| content/summit.ts:324 | zhipu | Gao Ming, for Zhipu. Another fourteen hours on a plane. | OK |
| content/summit.ts:326 | mistral | Garnier, for Mistral. The coffee here is terrible. | OK |
| content/summit.ts:327 | moonshot | Shen Yue, Moonshot. From the terrace you can see the / whole bay. | OK |
| content/summit.ts:328 | cohere | Dev Bhatt, Cohere. I made a new list. | OK |
| content/summit.ts:329 | xai | Rosa Quintero, xAI. Our intern says he’s walking / Victory Road. | OK |
| content/summit.ts:330 | meta | Tomasz Nowak, Meta. Still writing it all down, / for the people who couldn’t come. | OK |
| content/summit.ts:331 | microsoft | Ruth Okafor, Microsoft. Twelve clusters checked. Clean. | OK |
| content/summit.ts:332 | alibaba | Zhou Jie, Alibaba. It’s the middle of the night at home. | OK |
| content/toronto.ts:318 | t | I’m Ilse, one of Professor Hinton’s students. Prof. Karpathy wrote / to the dojo: “arriving on the evening flight, will want to do it by hand.” | P3 C-12 (title) |
| content/toronto.ts:326 | to_yilong_arr | {player}! Landed first. Posted first. “Toronto: done.” | OK |
| content/toronto.ts:328 | to_yilong_arr | Rink. Tonight. Under the lights. Bring your team, not your coat. / Grok says it isn’t cold. Grok is rounding. | LEAD (C-9/C-17) |
| content/toronto.ts:359 | r | Welcome to Toronto! It’s minus twelve. / That’s not a typo. Sorry. It’s really not. | OK |
| content/toronto.ts:363 | r | You press 1. It says: “Have you tried looking in Toronto?” | OK |
| content/toronto.ts:453 | dist | Toronto signed up last night. Its on-time score went straight to a hundred. / Isn’t that amazing? I think that’s amazing. | OK |
| content/toronto.ts:599 | skater | Welcome to the Toronto Model Center! Shall we restore your team? | OK |
| content/toronto.ts:694 | add | LEARNING REPRESENTATIONS BY BACK-PROPAGATING ERRORS. / Rumelhart, Hinton and Williams. Nature, volume 323. | OK |
| content/toronto.ts:835 | pathTrainer | You did Hinton’s dojo? Then you know what a backward pass tells you. / And what it doesn’t. I’ve been staring at the same question all week. | OK |
| content/toronto.ts:866 | pathTrainer | Look after each other. And mix up your moves in Hinton’s dojo. / His team learns what you repeat. | OK |
| content/victoryRoad.ts:641 | id | Route 101. Palo Alto. Toronto. The ferry. / Every time, I wanted the result up before the battle was over. | OK |
| content/world.ts:49 | byProgress | Professor Karpathy explains everything from scratch. / Even “hello”. ESPECIALLY “hello”. | P3 C-12 (title) |
| content/world.ts:85 | a | Field note: watch the Mistral Mediums in this grass. / A Mistral breeze scatters GLM\u2019s careful graphs. | OK |
| content/world.ts:134 | SUMMIT_SEEN | SOMA NODE GRADIENT GYM Leader: Rumelhart | OK |
| content/world.ts:224 | R | You beat Rumelhart?! So my brother was right. / You really do solve it by walking backwards! | OK |
| content/world.ts:231 | R | You got a badge from Rumelhart? Respect. | OK |
| data/moves.ts:242 | goodhart | Goodhart\'s Law | OK |
| data/roster.ts:167 | dex | Google DeepMind | OK |
| data/roster.ts:181 | concept | Google\'s small open model: runs on a laptop, grows anywhere. | OK |
| data/roster.ts:214 | id | Mistral Small | OK |
| data/roster.ts:217 | concept | A breeze from Paris: the smallest Mistral. | OK |
| data/roster.ts:218 | brief | A tiny orange wind-kit: a fox kit made of swirling air with a scarf-like wisp tail, big ears pinned back as if facing a headwind. A single curling rune gust hovers behind it. Bright orange and cream, same palette as Mistral Medium so the line reads at a glance. Mid-leap pose. | OK |
| data/roster.ts:219 | dex | Mistral AI | OK |
| data/roster.ts:222 | id | Mistral Medium | OK |
| data/roster.ts:225 | concept | The middle Mistral. | OK |
| data/roster.ts:230 | id | Mistral Large | OK |
| data/roster.ts:240 | id | DeepSeek Flash | OK |
| data/roster.ts:248 | id | DeepSeek Pro | OK |
| data/roster.ts:263 | dex | Moonshot AI | OK |
| data/roster.ts:318 | id | Grok Heavy | LEAD (C-9/C-17) |
| data/roster.ts:321 | concept | Many Groks thinking together. | LEAD (C-9/C-17) |
| data/roster.ts:336 | id | Qwen Max | OK |
| data/roster.ts:339 | concept | The big Qwen. | OK |
| data/roster.ts:400 | brief | A five-tailed silver fox (T5) whose tails each end in a small rune tag; the tags read like task labels. Sitting neat and symmetrical, tails fanned. Silver, slate and a mint accent. | OK |
| data/roster.ts:428 | dex | Kingma & Ba | OK |
| data/roster.ts:444 | dex | Hinton (lecture) | OK |
| data/roster.ts:470 | dex | Nair & Hinton | OK |
| data/roster.ts:496 | dex | Rumelhart et al. | OK |
| data/roster.ts:504 | dex | He et al. | OK |
| data/roster.ts:514 | dex | Rumelhart, Jordan | OK |
| data/roster.ts:522 | dex | Hochreiter & Schmidhuber | OK |
| data/roster.ts:530 | dex | Vaswani et al. | OK |
| data/roster.ts:546 | dex | van den Oord et al. | OK |
| data/roster.ts:556 | dex | Ioffe & Szegedy | OK |
| data/roster.ts:564 | dex | Ba et al. | OK |
| data/roster.ts:574 | dex | Srivastava et al. | OK |
| data/roster.ts:622 | dex | Mikolov et al. | OK |
| data/roster.ts:630 | dex | Bengio et al. | OK |
| data/roster.ts:654 | dex | Bahdanau et al. | OK |
| data/roster.ts:670 | dex | LeCun et al. | OK |
| data/roster.ts:686 | dex | Szegedy et al. | OK |
| data/roster.ts:694 | dex | Sabour, Frosst & Hinton | OK |
| data/roster.ts:702 | dex | Ackley, Hinton & Sejnowski | OK |
| data/roster.ts:726 | dex | Radford et al. | OK |
| data/roster.ts:760 | dex | Sennrich et al. | OK |
| data/roster.ts:786 | dex | Hu et al. | OK |
| data/roster.ts:802 | dex | Hinton et al. | OK |
| data/roster.ts:812 | dex | Christiano et al. | OK |
| data/roster.ts:854 | dex | Howard & Ruder | OK |
| data/roster.ts:932 | dex | Krizhevsky, Sutskever & Hinton | OK |
| data/trainers.ts:140 | loseText | Okay. OKAY. Respect. Grok says it let you win. It did not. | LEAD (C-9/C-17) |
| data/trainers.ts:159 | postBattle | Next time Grok gets the first move. It insists. | LEAD (C-9/C-17) |
| data/trainers.ts:568 | lk_kayaker | Capsized. Metaphorically. | OK |
| data/typechart.ts:43 | deepseek | DeepSeek models: deep thinkers, cheap to run, sturdy. | OK |
| data/typechart.ts:44 | mistral | Mistral models: quick and breezy, straight from Paris. | OK |
| data/typechart.ts:47 | xai | Grok models: quick, cheeky, a little chaotic. | LEAD (C-9/C-17) |
| data/typechart.ts:50 | alibaba | Qwen models: polyglots that code in most languages. | OK |
| data/typechart.ts:68 | LAB_BEATS | Grok's hot take meets a calm search result. | LEAD (C-9/C-17) |
| data/typechart.ts:79 | LAB_BEATS | Rerank files Qwen's hundred languages into neat folders. | OK |
| data/typechart.ts:81 | LAB_BEATS | Grok answers before Command has finished filing. | LEAD (C-9/C-17) |
| data/typechart.ts:85 | LAB_BEATS | Phi studied the wind charts: Mistral's gusts are on the exam. | OK |
| data/typechart.ts:86 | LAB_BEATS | Qwen answers GPT's question in a hundred languages. | OK |
| data/typechart.ts:87 | LAB_BEATS | Qwen out-translates the search box. | OK |
| script/kitScripts.ts:21 | credit | Rumelhart, Hinton & Williams 1986 | OK |
| script/kitScripts.ts:24 | credit | Claude Shannon 1948 | OK |
