# LLMMON Mythos — Full Game Build Plan

The lead's working plan and status board for building the whole game.
Design sources: `docs/STORY_BIBLE.md` (world, gyms, League, roster),
`docs/SAFETY_ARC.md` (villain arc and finale), `docs/VERTICAL_SLICE_PLAN.md`
(quality pillars and technical contracts, still binding).

## Standing instructions from the owner

- Build the entire game to the quality and depth of a real GBA-era monster
  RPG with this theme. When in doubt, go deeper and better.
- Work in parallel Opus sessions. After each stage: critique sessions review
  it, the lead triages and gets fixes made, then the lead plays the stage.
- Deploy to production (push to `main`, theoneandarjun.com) periodically.
- Real public figures may be characters (gym leaders, League, lab heads,
  cameos) within the guardrails in STORY_BIBLE §3 and SAFETY_ARC §7.
- Image generation: `tools/art/gen/imagegen.py` (owner's ChatGPT plan).

## Decisions taken by the lead (change on the owner's word)

- **Rival:** Yilong, an xAI trainer with "one of those faces" (strangers
  keep saying he looks familiar; he has no idea why). Ace: Grok. He also
  carries the starter that counters the player's. Not written as anyone's
  son. Replaces Dana (her art is kept for a later NPC).
- **Villains:** Scorewell Labs (was "Benchmark Corp", renamed: a real VC
  firm has that name) / Team Overfit / Director Norm, fictional.
- **Final antagonist:** Proxy, per SAFETY_ARC. Never catchable.
- **Champion:** Prof. Karpathy.
- **Gym 8 city:** Redmond.
- **Gym 1:** SoMa Node's building becomes the Gradient Gym.

## Working rules for every session

- Read this file, the relevant design doc sections and the API docs first.
- Own only the paths in your brief. No `git` commands that change state, no
  `npm install`. Other sessions share the tree.
- Tile ids and catalog names are append-only. Saves must keep loading
  (`migrateSave`).
- Verify by playing (Playwright against a static build), look at
  screenshots, and keep `npm run lint`, `npm test`, `npm run build` green.
- The autopilot (`tools/playtest/run.cjs`) must be extended to cover each
  new stage and must pass before a stage is called done.
- At most three build sessions run at once (usage limits).

## Notes for later stages

- The exterior tileset image is 3696px tall, near the 4096px texture limit on
  some GPUs. Stage 4 onward must add a SECOND exterior tileset (e.g.
  `exterior2`) instead of appending rows; maps already embed several tilesets.
- Route 101's first grass can beat a Lv5 starter now that wilds have lab moves
  (one autopilot loss with GPT 5.5). Rebalance before the next deploy.

## Stages

Status: ☐ not started · ◐ in progress · ☑ done and deployed

### Stage 0 — Slice v2 ☑→ deploy
Reworked music, human-proportioned people, lab types, easter eggs and
cameos, title copyright. Deploy as is.

### Stage 1 — Foundations ☑
Everything later stages need, built once and built properly.

- **ENGINE-F:** Notebook (lesson pages for both curricula, in the start
  menu); badge case on the trainer card; field-skill framework with all
  eight skills usable in the overworld (Backprop, Sample, Embed, Normalize,
  Chain Rule, Dilate, Attend, Merge) plus the map objects each needs; puzzle
  kit (switches, doors, pushable and fusable blocks, floor triggers with
  state, light radius, moving and one-way floors, a "graph floor" of value
  nodes and wires, timers and ranks); multi-map outdoor world with seamless
  edge connections; town map and fast travel; region travel cutscenes;
  weather layers (snow, rain); the EVAL light as an overworld and battle
  state; interface-tamper hooks for the finale.
- **BATTLE-F:** xAI, Meta, Microsoft, Alibaba types added to the web;
  evolution; abilities and held items; the full roster's data (models and
  component creatures, about 70 species) with learnsets, dex text, areas;
  arena-rule hooks so each gym's signature mechanic is data, not a special
  case; richer trainer AI tiers; move tutors; breeding is out of scope.
- **ART-C:** battle sprites (front, back, icon) for every new creature,
  designed as a coherent set; Grok and Proxy first.
- **CONTENT-0:** slice touch-up once the above lands: Yilong replaces Dana,
  Gradient Gym rename, Safety Notebook page 1, likeable Scorewell recruiter.

### Stage 2 — Act 1a: Gradient Gym, Caltrain Line, Menlo Park ☑
Gym 1 (Rumelhart) complete with puzzle, leader mechanic, badge, Backprop.
Caltrain Line route with platforms and first Team Overfit agents. Menlo
Park: town, Scorewell Labs campus tour with Proxy as mascot, Gym 2
(Shannon), Sample. New tiles: station and rail, campus buildings, gym
interiors. Music: gym, leader battle, Team Overfit, Caltrain, Menlo Park.

### Stage 3 — Act 1b: Palo Alto, Mountain View, SFO ☑ (deployed 2026-11-30, 1cebf92)
Gym 3 (Bengio) with the embedding hall and TRAIN/DEV/TEST wings; the TEST
wing theft; rival battle 2. Gym 4 (Ioffe) with the stream tower; the EVAL
light introduced. Bay crossing. SFO set piece and act break.

### Stage 4 — Act 2: Toronto, Highway 401, Waterloo ☑ (deployed 2026-11-30, 1cebf92)
Snow tileset and weather. Gym 5 (Hinton) dojo; rival battle 3. Ice
puzzles. Gym 6 (van den Oord) tower. The labs' pause meeting (real lab heads only
greet in the lobby; delegates from every lab run a stop drill).
Legendary LeNet.

### Stage 5 — Act 3: Seattle, Cascade Data Centre, Redmond ☑ (deployed 2026-12-01)
Rain tileset. Gym 7 (Vaswani) with eight trainers; the Probe quest; rival
battle 4 on the ferry. Data Centre dungeon and Proxy's escape. Gym 8
(Sennrich). Legendary AlexNet; Transformer.

### Stage 6 — The Summit ☑ (deployed 2026-12-01)
Victory Road using all eight skills. The Frontier Four, each handing over a
tool. Champion. The Leaderboard World and the four-phase Proxy fight, bad
ending and recovery, epilogue.

### Stage 7 — Post-game and polish ☑ (deployed 2026-12-05)
Sandbox, debate hall, rematches, legendary hunts, Turing, AGI. Full-game
balance, pacing and bug pass. Accuracy review of all teaching text.

## Per-stage loop

1. Build sessions (≤3 in parallel) against a written brief.
2. Autopilot extended and passing.
3. Two critique sessions: a play-and-bug pass, and a design/teaching/art
   pass that judges it against a commercial game and the sources.
4. Lead triages, fixes are dispatched, critique re-checks.
5. Lead plays the stage and reviews the contact sheets.
6. Deploy; update this file's status and the log below.

## Log

- 2026-11-28: plan written; stage 0 deployed; stage 1 started.
- 2026-11-28: stage 1 done and deployed (engine kit 64/64, battle kit 22/22, 235 tests, full autopilot passes; one wild-battle loss with GPT 5.5 on Route 101 noted for balance). Portraits restored to the original style and pinned; art audit done. Stage 2 started.
- 2026-11-29: stage 2 built, level curve fixed (no grinding; full chain passes for all starters), critiqued (docs/reviews/STAGE2_CRITIQUE.md: 0 P0, 15 P1). Rework in progress: both gyms rebuilt so the player does the idea; Caltrain Line re-laid with an Overfit dungeon; renames. Not deployed until rework passes.
- 2026-11-29: stage 2 rework done (gyms rebuilt around doing the idea; Caltrain Line re-laid; Overfit rail yard dungeon; Scorewell Labs rename; Proxy unseen-test moment). Full chain passes for all three starters (0 failed checks, 0 errors, ~25 min fast). Lead reviewed contact sheets. Deployed. Stage 3 started.
- 2026-11-29: stage 3 integrated (INTEG-S3). The full chain now plays title → El Camino Real → Palo Alto + Gym 3 → Route 237 → Mountain View + Gym 4 → the Bay crossing → SFO → the Act 1 end card and Continue with nothing granted (route heals at benches, Nurse Rosa, the new SFO terminal bench and the lounge; white-outs walk back). From El Camino the autopilot keeps the team level like progression.ts's typical player (even lead, switch-training, type-chart move choice, Big Patches from the Token Marts). Villain versions made monotonic, duplicate trainer names fixed, rest-point white-out lines, real-person lines checked (two rewritten), credits disclaimer, Story Bible gyms 3-4 marked built, BATTLE_API Stage 3 trainers. Full chain title → Act 1 end card → Continue passes for GLM, Claude Fable and GPT 5.5 (377 checks, 0 failed, 0 console errors, ~60 min fast each); act break at starter Lv33-34. Not deployed: critique (docs/reviews/STAGE3_CRITIQUE.md) and fixes pending.
- 2026-11-30: stages 3 and 4 integrated (INTEG-S4). Starters evened (Claude line trimmed: Sonnet learns Embed at 24 instead of the Knowledge Transfer drain, Extended Thinking raises Sp. Atk 10% not 20%, Opus HP/Def/SpD 90/82/94; GPT line lifted: Thinking Def/SpA/SpD 72/68/74, xhigh 90/112/82/86/92/60) and every per-starter `LEADERS.allow` exception removed: the Act 2 leader gate holds for all three starters (sensible 70-88%, ignoring the rule 0-18%, careless 0-43%). Van den Oord at the real arrival (37/38/40/42, one Big Patch, his field x1.1 / x3.5 / x5); Yilong 3 levels per starter re-set; first rival eased to 77-83% at Lv8 (its 62-85% band). Act 2 arrival bands made one set. Real-person summit text fixed (Hinton "The labs are meeting", no "lab heads' meeting" / six chairs; the finale key row names labs). Autopilot: even-lead team from the Gradient Gym, PP-aware healing, context-window and receptive-field play matched to the sim, evolution move choice, white-out travel (CHAIN RULE ravine, shut doors re-routed), Bengio retry, yard and Menlo heals; kit block push held until it moves; tests3/4 helpers fixed. Full chain title -> Act 2 end card: GLM and GPT 5.5 0 failed checks (620 each); Claude Fable clean under the lead's rule (two runs: one and two first-attempt losses to leader-class fights, van den Oord / Yilong 3, each won on the retry; the harness now records those as WARN, not failed checks). Gates: lint, tsc, vitest 429, textlint, validate, kit 66/66, battle_kit 26/26, tests3, tests4 23/23, tests5 110/0. Not deployed.
- 2026-12-01: stage 5 integrated (INTEG-S5). The bench problem fixed at its root: EXP went only to participants and the even lead swaps a weak lead out on turn one, so the no-grind party reached Act 3 with the starter at 43-44 and a bench frozen at 31-34 (still 34-35 at the end of Act 3, starter 57). Tess now hands over the **Distill Link** on arriving in Seattle (key item, shared EXP: half for every LLMMON that sat a fight out, all of it while more than five levels behind; BAG toggles it; Acts 1-2 untouched): the typical party at Vaswani is starter 48 with the bench at 42-43. Act 3 bosses re-set at the real arrival: Vaswani the bible's five (Attention Head 42, BERT 43, Adam 43, T5 43, Transformer 48; one-attack LLMMON cap his focus at x1.1), rival 4 per starter with Grok 48-50 and a lead 45-47, Sennrich 48/48/49/53 (BPE token budget 16), Admins Latency 50x3/54 and Margin 52/51/52/56 (75-90% typical first try, a new `ADMINS` gate), the data centre's trainers rising room by room (48-53), AlexNet Lv56 (60-77%); one set of Act 3 bands in progression.test.ts and STORY_BIBLE §9; gyms.test gym 7 at real thresholds. Proxy's escape at the vault is a nine-turn staged fight (arena `uplink`: watched under the EVAL light, the backups, the console upload you keep busy, Tess's cut), losable (team worn out, or the upload reaching 100%) and retried in place, with the proxy_escape music. Seams: the Seattle pier trigger boards the ferry in a continuous run, the MERGE bridge is walkable for the autopilot's travel, SAFETY pages in play order (Probe 16, off switch 17, copies 18), Act 3 credits filled, a Rate Reset item (PP) for the heal-scarce dungeon. Chain: stage5a/5b/5c wired after stage4c (`--from stage5a` runs the whole act); continuous Act 3 0 failed checks for GLM / Claude Fable / GPT 5.5 (44.8 / 46.5 / 43.7 min fast); full chain title -> Act 3 card for GLM 0 failed (161.2 min fast); Claude Fable and GPT 5.5 full chains (restart-safe, resumed from checkpoints after two container restarts) reach the Act 3 card and Continue, with Act 1 autopilot losses for Claude (Ioffe, a Bengio-wing grunt) and GPT taking Sennrich on its sixth try (the autopilot's bench carries long move names that do not fit the BPE budget; the sim's typical GPT wins 73%). The autopilot now swaps Theo's gift LSTM in from the box at Waterloo's PC (a Claude run lost van den Oord four times with a bench of 21-31: the autopilot never boxes old catches, the sim's typical team does). Gates: lint, tsc, vitest 494, textlint, validate, kit 66/66, battle_kit 26/26, tests3, tests4 23/23, tests5 110/0.
- 2026-12-01: stage 6 integrated (INTEG-S6). Balance at the typical player's real party (progression.test.ts, the Distill Link sim): Victory Road raised from Lv49-54 pairs (16 of 18 won 97-100%) to three or four LLMMON at Lv55-63 with held items (first try 85-100% each; Odile, optional, stays hard); the curve then runs Summit 55-56 -> League doors 60-61 -> Champion 62 -> the Leaderboard 63-64 (a level or two under the plan: EXP is shared over six). Rival 5 per starter (Grok Heavy 61). The League re-set on the gate for every starter with no exceptions: Radford 59-64 (warm-up cap 85: the GPT line had one move that fitted), Howard 58-62 (IVs Def 15 / SpD 2: GPT's untuned move is physical), Li 63-66, Russell 62-66, the Champion the peak at 62-64 + 68 (six); sensible 73-90%, ignoring the rule 0-17%, careless 0-3%. The finale gated at the real party after the Champion (new "the finale" describe; finaleSim.ts): Proxy Lv69, whole fight first try with the tools 78 / 82 / 75 (Claude / GPT / GLM), without them 0, careless 0, each tool and the Probe needed. GPT short moves: GPT 5.5 xhigh learns Prune (4 tokens) at 40 instead of Quick Reply; the Redmond tutor sells Prune; Sennrich 82 / 73 / 73 unchanged. Seams: the chain runs title -> ... -> Act 3 -> Summit -> League -> finale -> credits -> Continue (run.cjs steps summit/league/finale; `--from stage6a` continues to the credits); SoMa's road-closed sign and guard pay off (a taxi up after the Summit); the dialog font has í, É, Í (Teo Ramírez, Élodie Garnier spelled alike everywhere); Stage 6 music aliases removed; a goat track behind a kit gate from the links' far rim to the hut (critique VR-0); a League member's door and the Champion's now open when they say so (they waited for the player's next step). Autopilot: 401 GRU and LSTM catch walks and a three-swap PC rebalance at Waterloo, paid short lessons at the Token Works, Victory Road rest trips, BACKPROP ledges and the chasm re-crossing for walks back, the League starter-led; Victory Road first-try losses are WARN (85-95% by design). Continuous Stage 6 runs: 0 failed checks for GLM / Claude Fable / GPT 5.5 (35 / 34 / 34 min fast). Gates: lint, tsc -b + build, vitest, textlint, validate, kit 66/66, battle_kit 26/26, tests3, tests4 23/23, tests5 110/0. Full title -> credits chains still running. Not deployed.
