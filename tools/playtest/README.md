# tools/playtest — autopilot playtests

Drives the real game in headless Chromium (Playwright) with real key presses.
The full-slice run uses **only read-only hooks** (`?debug=1` →
`__llmmon.info()`, `battleInfo()`, `starterInfo()`, reading `__llmmon.state`,
and read-only peeks at the UI widget stacks). It never calls `warp`, `setFlag`,
`giveMon`, `giveItem`, `heal` or `battle`. `tests.cjs` does use them, to set up
edge cases quickly.

## Running

```sh
# full slice, normal speed (≈ the pacing a first-time player sees); builds a snapshot first
node tools/playtest/run.cjs

# same, but the harness does not pause to "read" (game still runs at normal speed)
node tools/playtest/run.cjs --quick

# game in ?fast=1 (instant text, no fades).
node tools/playtest/run.cjs --fast

# options
  --seed N            RNG seed (default 7)            --starter glm|claude_fable|gpt_5_5
  --no-build          reuse the snapshot even if stale --dist DIR   --port 5191
  --out DIR           output dir (default out/run, out/run_quick, out/run_fast)
  --until SEGMENT     stop after a segment (title, intro, arrival, home_1f, home_2f, leave_home,
                      hayes_valley, neighbor, lab_aide, rescue, lab_after, route_101_south,
                      route_101_grass, route_101_mid, route_101_ledge, route_101_north,
                      start_menu, soma_node, model_center, notebook_map, token_mart, soma_house, soma_north,
                      grind_gym1 (no grinding: one catch walk), gym1_lobby, gym1_r1, gym1_r2, gym1_r3, gym1_leader, soma_badge,
                      caltrain_station, caltrain_north, caltrain_crossing, caltrain_underpass, caltrain_halt,
                      caltrain_south, caltrain_overfit, caltrain_yard, caltrain_end (segments/stage2a.cjs), save_reload)

# The full chain (INTEG-S3) plays title -> SoMa -> Caltrain -> Menlo Park -> El Camino Real (3c) -> Palo Alto + Gym 3 (3a)
# -> Route 237 (3c) -> Mountain View + Gym 4 (3b) -> the Bay crossing -> SFO, the Act 1 end card and Continue (3c),
# with nothing granted: badges, skills, levels and flags all come from playing. Route heals are real (benches, Nurse
# Rosa, the lounge, Patches from the bag); a lost fight is a failed check, then the run walks back from the white-out
# point and retries. Before each Stage 3 phase the run saves from the start menu and writes OUT/checkpoint_<at>.json
# (at = el | pa | r237 | mv | bay | sfo | flight | to | h401 | wl | meeting | lenet | act2 | seattle | redmond | pass | cdc | act3:
# the chain runs on through the flight, Toronto (4a), Highway 401 (4c), Waterloo (4b), the pause meeting, LeNet and the
# Act 2 card, then Act 3 (INTEG-S5): the red-eye and Seattle + Gym 7 (5a), the ferry, rival 4, Redmond + Gym 8 (5b), the
# Cascade pass, the data centre, the vault, AlexNet and the Act 3 card with Continue (5c)). To iterate on a later phase without replaying the first hour:
node tools/playtest/run.cjs --fast --resume tools/playtest/out/run_fast/checkpoint_mv.json [--at mv] [--starter ...]
# (the save is loaded and CONTINUEd like a player would; noted P3 in result.json; never use it for a pass)

# Stage 3c on its own (CONTENT-S3C): DEBUG start at Menlo Park's south road -> El Camino Real -> Route 237
# + the culvert -> the Bay crossing -> SFO (act-break boss, the Act 1 end card, Continue). Gym 3/4 badges
# and levels are granted by DEBUG when stages 3a/3b did not run. --s3c-phase el|r237|bay|sfo starts later.
node tools/playtest/run.cjs --fast --from stage3c [--starter glm|claude_fable|gpt_5_5] [--s3c-phase sfo]

# Stage 4a on its own (CONTENT-S4A): DEBUG start at Pearson Arrivals (toronto/arrivals; the map's onEnter plays
# `toronto.arrive`, the script S4C calls from the flight) -> the first evening (Model Center, department store, Kimi,
# the PATH, the transit desk) -> Yilong at the rink at night -> morning (Tess) -> the streetcar, the city -> the rink
# drill -> the Backprop Dojo (every kata with one deliberate wrong attempt) -> Hinton -> CHAIN RULE -> the 401 seam.
node tools/playtest/run.cjs --fast --from stage4a [--starter glm|claude_fable|gpt_5_5]

# Stage 4c on its own (CONTENT-S4C): DEBUG start at --s4c-phase (flight|east|relay|west|meeting|lenet|act2;
# default flight) -> the SFO -> Toronto flight, Highway 401 (ponds, the trestle, the relay-station dungeon, the
# plough, the whiteout, the lake), the pause meeting, LeNet, the Act 2 card and Continue. Toronto (4a) and
# Waterloo (4b) are hopped over by DEBUG; --s4c-only stops after the first phase.
node tools/playtest/run.cjs --fast --from stage4c [--starter glm|claude_fable|gpt_5_5] [--s4c-phase west] [--s4c-only]

# Stage 5b on its own (CONTENT-S5B): DEBUG start on Seattle's ferry pier (party at the typical no-grind levels leaving
# Seattle) -> the ferry deck by deck (chowder, cabins, rival battle 4 on the top deck) -> the lake crossing (gust lanes,
# the one-way gangway, NORMALIZE and the slough current) -> Redmond (bakery, Press Row, visitor centre) -> the Token
# Works (three press rooms played by the tally, one deliberate wrong fuse and a wasted plate each reset) -> Sennrich
# (the token meter read before each choice) -> MERGE at Bear Creek. Segment file: segments/stage5b.cjs.
node tools/playtest/run.cjs --fast --from stage5b [--starter glm|claude_fable|gpt_5_5] [--dist DIR --port 5421 --no-build]

# Act 3 continuous (INTEG-S5): DEBUG start in the Waterloo lobby after the Act 2 card (segments/stage5a.cjs), then the
# whole act in story order with nothing granted: Seattle and Gym 7, the ferry and Redmond (stage5b), the pass and the
# data centre (stage5c), the Act 3 card and Continue. --s5a-only stops after Seattle. `--from stage5c [--s5c-phase X]`
# still starts at the trailhead by DEBUG. Leader-class fights (Vaswani, rival 4, Sennrich, Admins Latency and Margin)
# lost on an attempt and won on the retry are WARN notes, not failed checks (in spec: 70-90% / 75-90% first try).
node tools/playtest/run.cjs --fast --from stage5a [--starter glm|claude_fable|gpt_5_5] [--dist DIR --port P --no-build]

# targeted tests (white-out, level-up/learn, full party, Hayes escape/edges, mashing,
# NPC-walk menu/talk, resize, reload mid-cutscene, animation strips)
node tools/playtest/tests.cjs [--only whiteout,levelup,fullparty,escape,mash,npcwalk,resize,reload,anims,saves,menus,grass4]
node tools/playtest/tests3.cjs [--only nameentry,nickname,options,battletextspeed,touch,dex,storage,storage_refuse,rival,rival_smart,rival_loss,city,endcard,sfxwire,cries] [--dist DIR] [--no-build]   # round-3 features (shared snapshot, rebuilt when stale)

# contact sheets (12 beats per sheet, 2x, labelled) + animation strip sheets
python3 tools/playtest/sheets.py tools/playtest/out/run --out tools/playtest/out --prefix sheet
python3 tools/playtest/sheets.py tools/playtest/out/tests/anims --out tools/playtest/out --prefix sheet
```

`PT_DEBUG=1` prints walking hiccups (interrupted / stuck holds).

`--save-reload [REGEX]` (QA-S7C): after every segment whose name matches (default `^s6[abc]_`: every Victory Road room,
each League member, each board of the Leaderboard World) the run saves from the start menu, reloads the page, CONTINUEs
from the title and checks it lands where it saved with flags, party, bag and money intact on a walkable cell; the run then
plays on from the reloaded save. `node tools/playtest/run.cjs --fast --from stage6a --save-reload` (about 40 min).

The full chain is restart-safe through checkpoints: a driver re-invokes `run.cjs --resume <newest checkpoint_<at>.json>
--at <at>` after a crash or a container restart (QA-S7C used scratchpad `chain.sh STARTER PORT BASE DIST`). From Gym 4 on
the autopilot keeps its bench like the progression sim's typical player: the creek-trail ReLU at Mountain View
(stage3b), gifts and catches that land in storage swapped in at the next Model Center PC (Kimi in Toronto, the 401's
GRU/LSTM and Theo's LSTM in Waterloo: `menu.rebalanceAtPC`), Prompt Orbs bought before a catch walk when the bag is empty.

**One snapshot for every script** (`lib/snapshot.cjs`): run.cjs, kit.cjs, battle_kit.cjs,
tests.cjs, tests3.cjs, tests4.cjs and trainer_sight.cjs all serve `out/dist`, a symlink to
`out/snapshots/<id>`. It is rebuilt (under a lock, then the symlink is swapped) only when a file
under `src/`, `public/`, `index.html` or the vite configs is newer than the snapshot, so parallel
runs share one build and a run already serving the old snapshot keeps its files. `--dist DIR` uses
(and rebuilds when stale) that directory instead; `--no-build` reuses what exists even if stale.

**From SoMa Node's Gradient Gym the autopilot plays like the typical player** (INTEG-S4; it started at El Camino Real; `--carry` turns it off): it
keeps the team level the way `progression.ts` models it: the weakest healthy LLMMON leads and is
switch-trained (swapped for the strongest on the first command, so both share the first foe's EXP), it
sends the best matchup after a faint, uses a Patch worth a turn when low, switches out of a bad matchup
and scores moves by power x STAB x type chart (`__ptAdvice`, the sim's 'smart' policy, read-only), and
forgets the weakest move for a stronger one (also when an evolution offers a move). Between route fights it rests at benches, Nurse Rosa, the
SFO terminal bench and the lounge, or uses Patches from the bag (no debug heals); a white-out walks back
from the heal point (`lib/travel.cjs`). Through the slice and SoMa's catch walk the starter leads every fight.

**The whole chain plays carefully** (FIX-CHAIN, `Game.o.careful`, `--careless` turns it off): from the first
battle the autopilot uses the chart-reading policy above (best move by power x STAB x type chart, a Patch worth a
turn when low, the best matchup after a faint, switching out of a bad matchup); between fights it Patches whoever
is below half (keeping one Patch for the next fight), and when someone has fainted or the team is below 40% with
the bag empty it walks back to the heal point (state.healPoint: a Model Center, Mom, Nurse Rosa; outdoors, at most
four maps away) and back before walking on. A white-out anywhere (wild grass, a sight line, a forced fight) is
recovered, not a crash: a walk it interrupted, or a talk/read whose target is on the map it lost on, first walks
back from the heal point (`Game.recoverWhiteout`); each white-out is one failed "beaten on the first try" check
(run.cjs, once per loss, also when a segment's own retry logic already noted it).

**No grinding.** The autopilot plays the level curve as it is: every trainer once, a short catch
walk in the Route 101 north grass, two wild battles in the Menlo outskirts. A lost trainer, gym or
leader fight is a failed check (the run then heals and tries again so the rest still runs). The
curve itself is locked by `src/game/battle/core/__tests__/progression.test.ts` (a typical player
per starter: first-try win rate ≥ 85% per fight, arrival level bands). The autopilot's starter leads
every fight, so it ends a few levels above the typical player; its arrival levels are in the
result's notes (`INFO`).

The snapshot is built with `vite.playtest.config.mjs`: the normal build, unminified
(widget class names stay readable), plus a probe appended to
`src/game/audio/index.ts` that exposes `window.__llmmonAudio` and logs every
`playMusic` / `stopMusic` / `sfx` call into `window.__audioLog`. No game file is
changed. Other workstreams can keep editing: the run only sees the snapshot, and
the autopilot reads maps from the snapshot (`out/dist/assets/game/maps`).

## Output (`out/`, git-ignored)

- `out/run*/NNN_<beat>_1x.png` — true 240×160 framebuffer (`renderer.snapshot`)
- `out/run*/NNN_<beat>_4x.png` — the canvas element as displayed at 960×640 (checks integer scaling)
- `out/run*/strip_<name>_fNN.png` — animation frames captured every N ms
- `out/run*/result.json` — segments with wall-clock + music/sfx calls, checks, notes,
  battles (plan/outcome/duration), console errors, every dialogue line, beats
- `out/tests/results*.json` + per-test screenshots
- `out/sheet_*.png` — contact sheets for review

## Library (`lib/`)

- `maps.cjs` — loads `.tmj`, merges tile props like `TiledMap.ts`, Dijkstra
  pathfinding with one-way ledge hops, warps only as goals, optional grass cost.
- `game.cjs` — `Game`: `launch`, `snap()` (info + dialog page + widget top +
  battle/starter + music + flags/party/bag), `walkTo(tile|fn)`, `holdUntil`,
  `face`, `approach(x, y)` (incl. across counters), `talkTo(npcId)`,
  `readAt(x, y)`, `takeWarp(toMap)`, `drive(until, handlers)` (dialogue pages
  with reading time, choices, anonymous widgets, battles, starter select),
  battle policy per encounter (`win` / `run` / `catch` / `lose`, Patch when low),
  catch nickname prompt (`nickname-yesno`): NO by default, `handlers.nickname = 'NAME'`
  (A–Z, or a function of the snapshot) types it on the NameEntryScreen,
  `shot(name)`, `frames(name, n, ms, action)`, segment timing + audio log.
- `segments/world.cjs`, `segments/menu.cjs` — the slice script and start-menu driver.
