# Stage 2 QA (QA-S2): play-and-bug pass

**Build.** Snapshot of commit 3f55d0b (clean tree at build time), built with
`tools/playtest/vite.playtest.config.mjs`.

**Rework.** Gym 1, Gym 2, the Caltrain Line and Menlo town text were being reworked
while this report was written. Some repros may change after that work lands.

**Evidence root.** `$S` means `/tmp/claude-0/-home-user-llm-mon/00d43a90-94f0-52cc-8580-bad924fb295f/scratchpad/qa2`.

**New suite.** `tools/playtest/tests5.cjs` (`--only <test>`; the test names are below).

**Machine load.** The host load average was 12–28 during the whole session. Other sessions
were running browsers too. Wall-clock pacing is therefore inflated, roughly 1.5–2×.

## Summary

- **P0:** none. No soft-lock, crash or data loss in any test. No console errors in any run.
- **P1:** 2
- **P2:** 3
- **P3:** 9 (plus stale-test notes)

The unbroken normal-speed run did **not** reach the end card:
- **Attempt 1** (GPT 5.5, seed 13) lost a Route 101 wild battle at 22 min (P1-2). The
  autopilot cannot recover from that.
- **Attempt 2** (GPT 5.5, seed 21) was going through every Stage 2 area with 0 failed checks
  and 0 console errors:
  - Gym 1, then the badge.
  - The Caltrain Line, then Overfit.
  - A save, a reload and Continue on the Menlo seam.
  - Menlo town.
- It was stopped at 89:50 (in `campus_tour`) on the coordinator's wrap-up request.

## P1

**P1-1: Rumelhart cannot be beaten by losing, because the player can't faint. Owner: CONTENT + BATTLE.**
- **Cause.**
  - `gym1.ts` starts the leader battle with `s.trainerBattle('gym1_leader', { safety: true })`.
    The intent was "let the script do the white-out".
  - But `battle/core/battle.ts:1056` treats `safety` as tutorial mode: player damage is clamped
    to leave 1 HP.
- **Result.**
  - The leader fight can never be lost.
  - The lose branch is dead: `gym1_lost_once`, his kind line, the white-out.
  - A player at 1 HP just takes free turns until they win.
- **Repro.**
  1. Go to `gym1_hall` with only a Lv2 Gemma 4.
  2. Talk to Rumelhart.
  3. Use Small Talk every turn.
- **Expected:** a faint and a white-out.
- **Actual:** the HP trace is 14→1→1→1→1→1→1→1→1→1 over 10 turns, and the battle never ends.
- **Fix:** add a separate "no automatic white-out" request flag.
- **Evidence:** `tests5.cjs --only gym1_leader` (check `gym1_leader_unlosable`), `$S/t5/gym1_leader_lose/`.

**P1-2: The level curve is the blocker in every run. Owner: BATTLE/CONTENT (FIX-S2 already owns this).**

| Run | What happened |
|---|---|
| Normal, GPT 5.5, seed 13 | Route 101 north (`route_101_north`, Lv6–9) beat GPT 5.5 Lv5–6: SGD Lv9, then Sigmoid Lv6 caused a white-out. |
| Fast, GLM, seed 13 | Lost to Sigmoid Lv8. |
| Fast, Claude Fable, seed 13 | Lost to Yilong twice (loss loop) and could not continue. |
| Normal, seed 21 | Rival lost on the first try. |
| Fast GLM s7 and Claude Fable s7 | Rival lost on the first try. |
| Fast GLM s7 | Caltrain wilds Lv13–14 gave 3 white-outs. |
| Fast Claude Fable s7 | Lost to Perceptron Lv11 in Gym 1 room 3. |

- **Gym 1 grind:** 13:18 in the normal run.
- **Evidence:** `$S/run_normal_attempt1.log`, `$S/run_fast_glm_seed13.log`, `$S/run_fast_claude_seed13.log`, `$S/run_fast_glm_s7/result.json`.

## P2

**P2-1: Bigram rooms 1 and 3: save mid-word, then Continue, keeps you mid-grid with a fresh budget. Owner: CONTENT (gym2.ts) / ENGINE.**
- **Cause.**
  - `puzzleReset: enter` and `gym2.enter_*` reset the word, the budget and the pits on load.
  - But the save position puts the player back in the middle of the grid.
- **Result.**
  - **Room 3 can be solved without the SMOOTHING lever.** Spell E L, save, Continue, then step
    right Q, U, A, ".". The game says "“Qua”, 15 bits. The gate opens! A way through without
    smoothing!"
  - **Room 1:** the next step after Continue is charged from "." with a 0-bit budget.
  - No cost chips show until you step.
- **Fix:** on load into a letter room, place the player on `start_front`, or persist the run vars.
- **Evidence:** `tests5.cjs --only smooth_reload_skip,gym2_table`, `$S/t5/smooth_reload_skip/`, `$S/t5/gym2_smooth/001_smooth_after_continue_4x.png`.

**P2-2: The build can end without the campus tour. Owner: CONTENT.**
- The south-gate end card needs only `badge_likelihood`.
- So a player can finish Stage 2 without ever seeing Proxy, Norm or SAFETY page 4.
- If the tour is taken after the badge, Norm still gives advice for the Bigram Gym ("Taking on
  the Bigram Gym? …").
- **Evidence:** the `shannon` and `south_gate` tests ran without `campus_tour_done`.

**P2-3: The Gym 2 battle "BIGRAM TABLE" overlay covers the foe's name and HP plate while it is open. Owner: BATTLE-UI.**
- **Evidence:** `$S/run_fast_glm_s7/202_shannon_battle_4x.png`.

## P3

1. **The crossing cutscene can be skipped. Owner: CONTENT (caltrain.py).**
   - The trigger covers only (15..16, 37).
   - Repro: walk (14,35) → (14,38) → (15,38) → down. You arrive at (15,41) with
     `cal_crossing_seen` still false.
   - Fix: widen the trigger to x 14–17 on row 37/38.
   - Evidence: `$S/t5/crossing_bypass/`.
2. **The SoMa Backprop pocket fails silently from x = 38. Owner: CONTENT.**
   - Pressing up into the ledge at (38,29) from (38,30) does nothing, because the Great Orb
     ball at (38,28) blocks the landing tile. There is no bump and no message.
   - From (39,30) it works.
   - Move the item, or note it on the sign.
3. **Gambler Ed steps onto the player. Owner: CONTENT (gym2.ts `gymTrainer` step).**
   - Repro: talk to Ed from below at (12,10). He moves `down` onto the player's tile.
   - The stand-in `g2_ed_side` also spawns on the player's tile.
   - No lock: the player can walk away.
   - Evidence: `$S/t5/ed_below/001_ed_after_4x.png`.
4. **Admin Goodhart walks through the alcove wall. Owner: CONTENT.**
   - His `right 2, down` from (7,3) crosses wall tiles (8,3) and (9,3).
   - Use `left`/`down` instead, or `collide`.
   - Evidence: `$S/evidence/admin_walk_strip.png`.
5. **Gym 1 graph floor: nudging past 0 counts as solved. Owner: CONTENT/design.**
   - Holding a direction past 0 inside one nudge session solves the room and latches the gate.
   - Blind mashing up and down therefore solves any room.
6. **Gym 1 nudge bar box hides the bottom row of the graph.** In room 3 it hides node c and its
   chip (`fglm_13` #145). Owner: ENGINE.
7. **The player's head hides Proxy on the pedestal for the whole tour.** The player stands at
   (8,5) right in front of it (`$S/run_fast_glm_s7/186_tour_fetch_4x.png`). Owner: CONTENT staging.
8. **Old saves get the Notebook and Town Map only by walking back.**
   - Applies to round-1 and stage-1 saves.
   - They must return to the professor or Mom in Hayes Valley, and nothing prompts them.
   - The Model Center nurse does not backfill SAFETY page 1 or 2 for a save that already has
     `healed_at_center`.
   - Owner: CONTENT.
9. **Dice room lever probe is inconclusive.** The first reading read `false` after the first
   step, probably because the walk path crossed the lever. The smoothing lever alternated
   correctly 6/6. Not filed as a bug.

**Stale tests (owner: PLAYTEST).** These `tests3.cjs` checks fail on the stage-1 menus, not
because of game bugs:
- `name_entry`: the grid layout changed.
- `options_persist`: the options screen now has 7 rows. Checked by hand: MUSIC 3 / SOUND 6
  persist across a reload.
- `dex`: not investigated.

## What passed

**Regression suites against the snapshot:**

| Suite | Result |
|---|---|
| `kit.cjs` | 64/64 |
| `battle_kit.cjs` | 23/23 |
| `tests4.cjs` | 21/21 |
| `trainer_sight.cjs` | 6/6 |
| `tests.cjs` | all pass (white-outs, mashing, edges, 10 save/Continue spots, menus) |
| `tests3.cjs` | rival, storage, touch, options text speed and nickname pass; 3 stale tests (above) |

**Seams:**
- Overworld ↔ Caltrain: 6 crossings walking and running on rows 30–32, holding diagonals, with
  the menu opened on the step before the seam.
- Caltrain ↔ Menlo: 6 crossings at x = 14..17.
- Save on the seam tile on both sides of both seams, then reload and Continue: position, map,
  music and walking all correct.
- Map edges (static scan): no walkable edge without a connection, except Menlo's south road,
  which is closed by the gate fence. Reachability checks found no way round the station guard
  or the Overfit agents (rails are solid).

**Sequence breaks:**
- The station gate holds before the badge on all 3 rows; the guard's line is correct.
- Gym 1 rooms can only be entered in order. Each room's mat always leads back.
- Skipping the yard lesson is fine: Rumelhart stays in the garden, and you can come back and hop
  later. Backprop works before the lesson (Caltrain terrace).
- The VC errand works in every order: founder first, decline, accept twice, sign twice, paid.
  Net +500 and one Low-Latency Band.

**White-outs:**
- Losing to Linnea, Kai, or Bree (with Kai already beaten): you wake at the Model Center, flags
  stay sane, and you can retry.
- Shannon: decline works; losing wakes you at the Menlo Center with the rooms still latched.

**Puzzles:**
- Gym 1 inputs clamp at ±9 (OUT 18/−18 in room 1; −16/20 in room 2).
- A half-solved room survives save, reload and leaving.
- The reset pad mid-puzzle works.
- The gate stays latched after nudging off 0 or resetting.
- Bigram room 1 (all cleared the counter and sent the player back to the start):
  - busting the budget;
  - stepping backwards;
  - stepping back onto "." (resets the run);
  - opening the menu mid-word.
- Dice: lever-on re-roll prompt, 6 mashed rides; the wall of names holds the last 8.
- Room 3: the lever toggled 6× with mashing; pits block.

**Cutscenes, all with mashing:**
- Crossing: the bell starts and stops, the arms despawn. Also after Continue.
- Overfit, both from the trigger and from the side.
- The tour.
- Yilong from all 10 forecourt trigger tiles (~24 s each, clean).
- South gate: NO, then YES → end card → title → Continue, with no re-trigger.
- Rumelhart win with an **evolution on the last KO**, a full party of 6 and held items: GLM →
  GLM Plus with the forget-move flow, then the badge scene, then the yard. The Checkpoint went to
  the lead, and its Context Berry went to the bag.

**Skills and menus:**
- Zuck teaching to a mon with 4 moves (forget flow).
- Backprop and SELECT with no badge are refused cleanly.
- The FIELD menu lists BACKPROP and SAMPLE. Sample works once per patch, and the next wild
  matched the sample.
- The Town Map opens in 3 new areas.
- The start menu was opened 12× while Menlo and Caltrain NPCs walked.

**Old saves**, each loaded and played on (round-1 v1 with legacy move ids, a Dana-era v2 save,
pre-notebook v3, and the stage-2a end at the Caltrain gate):
- moves were migrated;
- bond was backfilled;
- `trainer_rival_dana_*` flags were mapped to Yilong;
- `visited_*` flags were backfilled;
- Yilong's "expecting someone else" line played;
- the stage-2a save walks south into Menlo.

**Music per area, all correct:**

| Area | Track |
|---|---|
| Gym 1 rooms and hall; Gym 2 rooms | `gym` |
| Gym 1 yard | `soma_node` |
| SoMa Station | `station` |
| Rest of the Caltrain Line | `caltrain_line` |
| Overfit | `overfit_encounter` / `battle_overfit` |
| Menlo Park | `menlo_park` |
| Campus | `benchmark_corp` |
| Menlo Model Center and Mart | `center` |
| VC office | `menlo_park` |
| Tour | `proxy_theme` |
| Leader battles | `battle_leader` → `leader_last` |

## Runs

| Run | Result |
|---|---|
| Normal, GPT 5.5, seed 21 | Stopped at 89:50 in `campus_tour` (wrap-up request). Passed every check up to there. |
| Normal, GPT 5.5, seed 13 | Wild loss on Route 101 at 22 min (P1-2). |
| Fast, GLM, seed 7 | **Completed**, 22.5 min. 2 harness checks failed: no outskirts grind needed, sample-meet not observed. 3 Caltrain white-outs. |
| Fast, Claude Fable, seed 7 | Reached the end card, the title and Continue (24.3 min). The autopilot timed out afterwards: harness race with A-mashing at the title. |
| Fast, GLM and Claude Fable, seed 13 | Blocked by losses (P1-2). |

**Pacing of the normal run (seed 21), cumulative, on a loaded machine:**

| Point | Time |
|---|---:|
| Starter / rescue done | 15:30 |
| SoMa | 29:08 |
| Grind for Gym 1 (+13:18) | 47:14 |
| Gym 1 rooms (~4 min each) | 60:25 |
| Badge | 64:15 |
| Caltrain north (7:30 including white-outs) | 74:17 |
| Caltrain south | 84:13 |
| Overfit | 86:13 |
| Menlo town | 89:50 |

## Status per test-plan item

1. **Unbroken run: partial.**
   - The normal run was stopped at Menlo campus (89:50) on the coordinator's request; the earlier
     attempt was blocked by P1-2.
   - Fast runs: GLM completed; Claude Fable reached the end card.
2. **Sequence breaks: done**, except "enter gym rooms out of order", which is impossible by design.
3. **Softlock hunting: done** for every scripted scene listed. Not done: "fill the party to 6 then
   accept gifts" — Stage 2 has no mon gifts; item gifts with a full party and held items were tested.
4. **Puzzles: done.** Found P2-1 and P3-5.
5. **Regressions and old saves: done.**
6. **Presentation: partial.**
   - Reviewed from the fast GLM contact sheets only.
   - The normal-run contact sheets were not produced: the run was killed before `result.json` was
     written. Screenshots are in `$S/run_normal/`.

Contact sheets (fast GLM, full game): `$S/sheets_fast_glm/fglm_01..18.png` and `fglm_anim_*.png`.
