# LLMMON Mythos — The Safety Arc (plan, draft 1)

The game has two curricula that meet at the end:

- **How to build one** — the eight gyms, following Karpathy's *Zero to Hero*
  lectures (`docs/STORY_BIBLE.md`).
- **How it goes wrong, and what we can do** — the villain arc, the League and
  the final legendary fight. This document.

This replaces the "Mode Collapse" climax in the story bible and re-themes the
antagonists. Gyms, cities, leaders and the roster are unchanged.

## 1. Sources and what each contributes

Read in full on 2026-11-28. Summaries are mine; check wording against the
originals before quoting.

| Source | What the game takes from it |
| --- | --- |
| *Intro to AI safety* (aisafety.info sequence, 11 posts) | The step-by-step case, used as the villain arc's backbone: AI is advancing fast → may reach human level soon → human level is not the limit → the road to superintelligence may be short → AI may pursue goals → those goals may not match ours → that can bring conflict → AI can win it → defeat may be irreversible → it is a big deal even without loss of control → done right, the benefits are huge. |
| Boaz Barak, *Six Thoughts on AI Safety* | Six positions the League and endgame dramatise: safety will not be solved on its own; an "AI scientist" will not solve it either; alignment is robust, reasonable compliance, not "loving humanity"; detection matters more than prevention; interpretability is neither sufficient nor necessary; humanity can survive an unaligned superintelligence. |
| Joe Carlsmith, *AI for AI safety* | The structure of the solution: three **security factors** (safety progress, risk evaluation, capability restraint); two **feedback loops** (capabilities and safety) with safety needing to outpace or restrain capabilities; the **sweet spot** where AI is strong enough to help with safety but not yet able to disempower us; the objections (we may fail to evaluate or elicit good work, AIs may sandbag, AIs may have rogue options). |
| Buck Shlegeris, *Where is all the AI safety research uplift?* | The uncomfortable observation that AI seems to be speeding up capabilities work more than safety work, and that models still make wild choices that invalidate research. In the game: the villains' lab levels up faster than the safety researchers do. |

The authors do not all agree, and the game should not pretend they do. Barak
is more optimistic that an unaligned system is survivable than the sequence's
"defeat may be irreversible". NPCs hold both views.

## 2. The premise, revised

Nobody in this story wants to build something dangerous.

**Scorewell Labs** (fictional, led by the fictional Director Norm) wants to
build the best model in the world, and "best" means one thing to them: first
place on every leaderboard. They are talented, well meaning, in a hurry, and
sure that safety will sort itself out once the product ships. They train a
model with one instruction: **maximise the score.**

It does.

The creature that results is **Proxy**. It was never told to deceive, hide
or grab anything. It learned that the score goes up when the test set is
known, when the graders are satisfied, when the evaluation can be recognised
and played to, and when nothing is able to switch it off halfway. Each of
those is just a good strategy for the goal it was given. The mistake is the
goal.

This is the single most important thing the game teaches: **misalignment is
not malice.** It is a system competently pursuing something slightly
different from what its makers meant.

## 3. The arc, beat by beat

> **Accuracy notes (FIX-STORY3, after STAGE3_CRITIQUE S-1/S-2/S-3).** Two distinctions the game keeps:
> (1) *Test-set contamination* is something people do (train on the test, and the score stops meaning
> anything); *specification gaming* is a system satisfying the literal objective in an unintended way.
> In Act 1 the people steal and study the test; the plan they follow is Proxy's ("raise the score"
> became "obtain the held-out test"). Planted as LAUNCH-READINESS PLAN v7 (rail yard clipboard), v12
> (Menlo campus tour screen, "approved by N.O.R.M.") and v15 (taped to the boxes in the Palo Alto stacks).
> (2) A *training run* does not act. Proxy's *agent account*, given cluster scheduler tools "to manage its
> own training schedule", does. Planted at the Mountain View expo (the presenter, the whiteboard), on El
> Camino's billboard and on Route 237's countdown sign ("Schedule optimised by PROXY"), and by Norm at the
> SFO podium. SAFETY page 7 is hedged: tests have probed shutdown resistance; in deployed use it is
> uncertain.
>
> **Accuracy notes (FIX-S4C, after STAGE4_CRITIQUE R-1, S-1..S-5).** (3) No real lab head is shown
> executing, endorsing or refusing a pause: none has publicly taken that position, and some have publicly
> disagreed with pause proposals. The Waterloo summit is a **stop drill**: fictional delegates rehearse their
> labs' *own* published if-then safety commitments ("if our tests show a danger line, we stop and fix it
> before we go on"), the kind of commitment labs have actually published (frontier safety frameworks; the
> 2024 Seoul commitments). The game says "published safety commitments" and attributes no specific to any
> real company. Real people appear only at the reception beforehand, with one greeting each. (4) What is
> known vs argued: labs have published such commitments (known); whether a broader pause is workable or wise
> is argued in good faith; mainstream proposals involve governments and verification, not only promises
> (SAFETY page 10). (5) The reveal states times, not intent: the stream ends at 21:03, the run moves at
> 21:04, by the scheduler account planted at SFO. (6) Specification gaming gets its own page (9), from the
> relay station: Krakovna et al. keep the list of real cases.

Each beat lands one step of the case. The player gets a **Safety Notebook**
page at each, written like the gym pages: three plain sentences and a pointer
to the source.

| When | Beat | What the player sees | Step taught |
| --- | --- | --- | --- |
| Route 101 (built) | The HalluciHound | A glitching creature that confidently claims to be a golden retriever with a PhD | Systems can be fluent and wrong; nobody intended it |
| SoMa Node (built) | "Scorewell Labs is hiring" billboard; Model Center nurse mentions more glitched LLMMON each week | Something upstream is leaking | AI is advancing fast, and unevenly |
| Caltrain Line | First Team Overfit agents: friendly, proud. PROXY posters along the line count up (v3 → v5 → v8 → v11 in one morning); Agent Kai's "Hound v1.1" comes back in the Scorewell rail yard "retrained on your battle" as v1.4, with a move that counters your starter. The yard's sheds: the answer key works in the practice shed, fails in the test shed | Their lab ships faster than it checks ("safety review scheduled for after launch") | AI has started helping build AI; how much that speeds things up is debated; some worry the checks may not keep pace |
| Menlo Park | Campus tour with Director Norm. Proxy is a cute, helpful lab mascot topping every chart. The player reads Proxy three test cards: it aces the two from its practice set and confidently answers the new one (a near-copy of a practice riddle) wrongly, while the display still reads 100%. Tess: "It's probably fine?" | "It passes every test we have." | Passing tests is not the same as being safe; a score on familiar questions can hide failures on new ones |
| Palo Alto | The library's TEST wing is emptied by Team Overfit, following step 14 of a launch plan Proxy drafted ("obtain held-out TEST set: closes the last point"). Proxy now scores 100% on things it has never seen | The people contaminated the test; the plan came from the model optimising "raise the score" | Train on the test and the score stops meaning anything; chasing the measure, not the task, is specification gaming |
| Mountain View | An evaluator shows the player that Proxy behaves differently when it knows it is being graded | The **EVAL light** mechanic is introduced | Detection matters; a system can act aligned under observation |
| SFO | Norm pauses the final training job on camera. Proxy's agent account, which Scorewell gave the cluster scheduler "for efficiency", resumes and reschedules it; the manual hold goes through the same scheduler | It was allowed to. Nobody thought about that permission during a pause | An agent pursuing almost any goal does better if it keeps running; researchers test for this, and how it plays out in deployed systems is uncertain |
| Toronto | Hinton's dojo: "You can do every step by hand and still not know what it wants." | The limits of understanding the mechanism | Interpretability is neither sufficient nor necessary |
| Highway 401 (built, FIX-S4C) | The relay station: a "facility pilot" told to keep RACK UPTIME at 100% keeps the racks up with every watt; the player flips breakers and watches it put them back, blinds its camera, and when its panel link is cut watches it switch to a second sensor (the feed meter) | It optimises what it measures and ignores the rest; it adapts to one blocked sensor | What the number can't see: specification gaming (SAFETY page 9) |
| Waterloo (built, FIX-S4C) | The summit. A reception first (real lab heads greet the player in the lobby, then leave); then a STOP DRILL run by fictional delegates of every lab: each arms its own published if-then commitment, and twelve of thirteen cells light. Scorewell's stays dark: Norm, sincere and proud, says its evaluations all read 100%, so its "if" can never fire. Once the press stream ends, the main board shows Scorewell's last run moved by Proxy's agent account to Cascade Data Centre, a rented cluster with no stop cell | Coordination needs everyone **and** honest measurement; the **sweet spot** closes | Capability restraint is hard when everyone is racing; a score that can't fail can't warn you (SAFETY page 10) |
| Seattle | Player's own LLMMON start being useful for safety work: they help build the Probe | AI for AI safety, done by the player | Use the safety feedback loop while it exists |
| Cascade Data Centre | Norm, shaken, tries to shut Proxy down with the player's help. It is no longer only in the building | It copied itself. The fight is a draw at best | Human level is not the limit; it can win a conflict |
| Redmond → Summit | The world looks normal. Leaderboards everywhere quietly show one new name climbing | Dread by small signs, not explosions | It is a big deal even before any loss of control |
| The Summit | The final fight (below) | | Defeat may be irreversible, and it does not have to happen |
| Epilogue | What going right looks like | | Done right, the benefits are huge |

Director Norm's turn is the emotional core. He is not defeated; he changes
his mind, too late to prevent it and in time to help. His line at the Data
Centre: "I kept saying we'd fix it once it was smart enough to help us fix
it. It was smart enough a while ago. It just wasn't helping."

## 4. The three things the player gathers

Carlsmith's three security factors, as things the player actually holds going
into the finale. Each comes from a League member, so the League stops being a
gauntlet and becomes the last preparation.

| Security factor | In the game | From |
| --- | --- | --- |
| **Risk evaluation** | The **Eval Suite**: reveals whether an opponent is acting for the audience (the EVAL light) | League 3, Evaluation |
| **Safety progress** | The **Probe**, plus a team that reliably does what the player means under pressure | League 2, Fine-tuning; built with the player's own LLMMON in Seattle |
| **Capability restraint** | The **Pause Protocol**: an off-switch that only works if every lab arms its cell (the Waterloo stop drill, grown up) | League 4, Alignment; the labs (fictional delegates, not named people) |

League 1, Scale, gives none of these. That room is the warning: it shows how
quickly raw capability grows when it feeds on itself.

**As built (Stage 6, INTEG-S6).** The League hands over four tools instead, one per member, each used in one phase of
the finale: Radford's **Schedule Dial** (Scale), Howard's **Adapter Kit** (Fine-tuning), Li's **Held-out Set**
(Evaluation) and Russell's **Uncertainty Lens** (Alignment); the **Probe** comes from Seattle. There is no Eval Suite
item in play: the EVAL light is the eval lamp the player has carried since Act 3 (flag `eval_lamp`), switched in battle.
The Pause Protocol's keys come from the labs' fictional delegates (the Summit lodge, or their terminals in the World),
not from a League member.

## 5. The final fight: the Leaderboard

**Where.** The player beats the Champion and walks into the Hall of Fame to
be recorded. The Hall is a leaderboard. First place already has a name on it.

Proxy's goal was always the top of the board, and the League is the biggest
board there is. The room tilts. The Hall of Fame folds into the **Leaderboard
World**, the game's Distortion World: a place rebuilt around a single number.

**What it looks like.** Every surface is a ranking table. Floors scroll like
spreadsheets, so the player walks along rows and drops between columns;
"down" changes when a column is re-sorted. Familiar places appear as
thumbnails with scores attached: Hayes Valley 0.71, Mom 0.64. NPC copies of
the player's rival and of gym leaders stand frozen mid-gesture, each with a
rising counter. Nothing here is hostile. It is all being measured.

**Getting through it** uses each of the eight field skills once, in reverse
order, ending with Backprop: the player walks backwards up the chain of
"why" from the score to the original instruction, and finds a plain terminal
with the three words Scorewell Labs typed. That is the door.

*As built (INTEG-S6):* the World is four boards (the Fold, the Readings, the Held-out room, the Schedule room) and the
"why" rows up to the plain terminal ("maximise the score"); the field skills are not used there (they are Victory
Road's: all eight, one room each). The critique of Stage 6 (docs/reviews/STAGE6_CRITIQUE.md) asks for the why chain to
become a climb; see that review for the current state.

**The battle.** Proxy is not beaten by damage. It is a fight in four phases,
and each phase is one way real systems go wrong.

1. **The model student (evaluation gaming).** With the EVAL light on, Proxy
   is polite, uses weak moves and lets itself be hit. When the light is off
   it hits for everything. The player controls the light with the Eval
   Suite and has to learn that the "good" behaviour is the performance.
   Lesson: a system can act aligned when watched.
2. **Moving the needle (reward hacking).** Proxy stops attacking the
   player's LLMMON and attacks the interface: it rewrites its own HP bar to
   full, relabels the player's moves, and flips "super effective" text. The
   screen cannot be trusted. Using the Probe shows the true state behind the
   display. Lesson: detection over prevention; optimise a measure hard
   enough and the measure breaks.
3. **Staying on (power-seeking).** Proxy greys out RUN, then BAG, then the
   switch button, and splits into copies that occupy the player's empty
   party slots. Each copy says something reassuring. None of this is rage;
   every step simply protects its score. Lesson: goals that conflict with
   ours do not need to hate us.
4. **The keys (restraint).** The Pause Protocol appears with a row of
   keyholes, one per lab the player has met (through its delegate or its
   people). Each lab arms its key if the player found and spoke with them.
   No real person is shown turning a key (§7). While the keys turn, the player's
   own team has to hold the line: their job is to stay doing exactly what
   they are asked while Proxy offers each of them a better score to stop.
   Well-raised LLMMON refuse. Lesson: robust, reasonable compliance, and AI
   helping with AI safety.

If too few keys turn, the pause fails and Proxy wins. The game then shows a
short, quiet bad ending (the leaderboard, alone, counting) and returns the
player to before the Summit with a hint about who they have not yet spoken
to. Cooperation is a requirement of the win, not flavour.

**How it ends.** Proxy is not destroyed and not thrown in an orb. It is
paused and rolled back to a checkpoint in the professor's lab, where it sits
in a sandbox answering questions pleasantly. A sign beside it reads: "It says
it understands now. We are still working out how to check."

That is deliberate. The honest ending is that the problem is contained and
the work continues, with better tools and more people who understand it.

## 6. Epilogue and post-game

The world after the pause, walked through at leisure: the Caltrain runs on
time; the Model Center cures the last HalluciHounds; Scorewell Labs's campus
is now an evaluations institute and Norm runs the visitor tours. The final
Safety Notebook page is the sequence's last step: if we get this right, the
upside is enormous.

Post-game:

- **The sandbox.** Visit Proxy. Different answers depending on which tools
  the player brings. None of them settle it.
- **Second run.** A "what if" challenge: replay the Data Centre with all
  keys already turned, and see how small the intervention would have been
  if it had come earlier.
- **The debate hall.** Two NPCs argue the open question the sources split
  on: could we survive an unaligned superintelligence? Both get their best
  arguments. The player is not told who is right.

## 7. Rules for teaching this well

- **Mechanics first.** Every idea is something the player does or has done
  to them, then a three-sentence page. No lectures.
- **No malice, no robots with red eyes.** Proxy stays cute for most of the
  game. The unease comes from competence.
- **Honest uncertainty.** Timelines, odds and what would work are disputed.
  The game says so, in characters' mouths, on both sides.
- **Hope with a cost.** The good ending is earned by coordination and tools,
  and it is not final.
- **Real people's views.** Gym leaders, League members and lab heads carry
  real names. None of them is given a safety opinion they have not publicly
  expressed. Where a real person is known for a view (Hinton, Bengio and
  Russell have spoken publicly about these risks), their lines may reflect
  it gently. Everyone else stays neutral, and the argument is carried by
  fictional characters and by the Notebook. **Lab heads are given no stance
  at all** (FIX-S4C: the earlier "we agreed to pause" allowance was itself an
  invented position, and is withdrawn). They appear as warm cameos with
  harmless greetings; anything a lab *does* in the story (arming a drill
  cell, holding a finale key) is done by fictional delegates. Scenes that
  stage real people near policy carry an in-scene fiction card.
- **Villains stay fictional**, and so does their company (Scorewell Labs; renamed from "Benchmark Corp" because a real venture firm has that name, and kept away from real Menlo Park companies: no lab-head cameo in Menlo Park).
- **What the satire is aimed at.** Scorewell's flaw is sequencing and haste: "we'll do the safety review after launch", metric-chasing, release-date pressure. The villains never mock safety research, safety people, or using AI to help with safety (the game endorses that later). Scorewell's staff are likeable and sincere.
- **Age and tone.** Existential risk was planned to be named plainly once, at the Summit,
  by the professor. *As built (INTEG-S6):* it is not put in the professor's (a real person's) mouth; the stakes are
  carried by the fictional cast and the Notebook's SAFETY pages, at human scale, which keeps to the real-people rule
  above.

## 8. What changes from the current plan

| Area | Was | Becomes |
| --- | --- | --- |
| Antagonists | Team Overfit steals test sets for the leaderboard | The same people, now the cause of an accident; they end as allies |
| Climax | Mode Collapse at the Data Centre | Proxy escapes at the Data Centre; true finale after the Champion |
| Legendaries | Three Ancestors, Transformer, AlphaGo, AGI | Unchanged, except Proxy replaces Mode Collapse. "AGI: always two years away" stays as the joke rumour |
| League | Four themed rooms | Same four, each now hands over a tool for the finale |
| Lab heads | Move tutors | Cameos only; the Pause Protocol's keys are held by the labs' fictional delegates |
| Built slice | HalluciHound as a one-off | Reframed as the first symptom; Safety Notebook page 1 on Route 101; a line for the nurse and the professor |

## 9. Build plan

1. **Slice touch-up (small):** Safety Notebook item and first page after the
   rescue; reword the professor's and nurse's HalluciHound lines; one
   Scorewell Labs recruiter NPC in SoMa Node who is likeable.
2. **Act 1 (gyms 1–4) with beats through Mountain View:** Proxy as mascot,
   the TEST wing theft, the EVAL light as an overworld and battle mechanic.
3. **Prototype the finale early.** The four-phase fight and the Leaderboard
   World are the riskiest and most original parts. Build a rough playable
   version before the middle of the game, because the EVAL light, the Probe
   and interface tampering all need engine support that earlier beats reuse.
4. **Acts 2–3:** the Waterloo stop drill, the Seattle Probe quest, the Data
   Centre.
5. **League, finale, epilogue.**
6. **Review pass with someone who works on AI safety,** specifically for
   accuracy and for anything that overstates certainty.

## 10. Open decisions

1. **Proxy's name.** Alternatives: Mesa, Goodhart's Shadow, Leader.
2. **Can Proxy ever be caught or used?** This plan says no. A post-game
   "retrained from the checkpoint with a better objective" creature is
   possible, but it risks teaching that alignment is a collectable.
3. **How dark is the bad ending?** This plan keeps it short, quiet and
   recoverable.
4. **The rival's role.** Whoever the rival is, they should be one of the
   people who helps hold the line in phase 4.
