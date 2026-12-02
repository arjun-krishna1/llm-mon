# Story flags (CONTENT)

All flags live in `state.flags` and are saved with the game. Every story beat
checks its flags first, so each step is re-entrant after save/load and never
runs twice. Order below = story order.

| flag | set by | meaning / used by |
| --- | --- | --- |
| `arrived` | `story.arrival` (new-game script) | Truck has driven off (truck prop + mover hidden by this flag) and Mom has walked you in. Never replays. |
| `visited_2f` | `home.enter_2f` (the `onEnter` hook of `home_2f`) | You went up to your room (optional exploration; nothing gates on it). |
| `found_box_patch` | `home.boxes_2f` | Found the Patch in the moving box in your room (one-time reward for exploring). |
| `read_notebook` | `home.notebook` | You opened the bedroom controls notebook (only changes its first line). Its MENU page now mentions the Notebook and Town Map. |
| `mom_lab_call` | `home.mom_lab_call`: the phone rings as you head into the house after the arrival (trigger band on row 4 of `home_1f`, `ifFlag: arrived`), or talking to Mom | Mom told you the professor's lab called. |
| `met_aide` | `lab.aide` | The aide explained the professor went up Route 101. |
| `has_satchel` | `lab.aide` (cleared after the rescue) | You are carrying the professor's satchel (changes his rescue line). |
| `starter` | `route.rescue` | Species id of the starter you chose (`claude_fable` / `gpt_5_5` / `glm`). Set before the battle so the choice is never offered twice. |
| `rescue_done` | `route.rescue` after the tutorial battle | Rescue + first battle won. Disables the route-mouth trigger (the only thing stopping you going north), shows the professor in the lab and the picnic girl on the route, changes many NPC lines. |
| `got_dex` | `labDex()` (end of the rescue, or talking to the professor) | Received the PromptDex + 5 Prompt Orbs. Enables Mom's Fast Tokens scene; hides the mover. |
| item `notebook`, `nb_safety_fluent_wrong` | `giveNotebook()` in `story.ts` (end of the lab scene after Yilong leaves; older saves get it from the professor on the next talk) | The Notebook key item (start-menu NOTEBOOK) and SAFETY page 1 "Fluent and wrong". Pages are data in `notebookPages.ts` (8 BUILD, 14 SAFETY), registered in `notebook.ts`; engine flags `nb_<id>` / `nb_read_<id>`. BUILD pages unlock at the gyms (later stages). |
| `has_run` | Mom (`hayes.mom_fast_tokens` trigger outside the lab, or talking to her at home) | Fast Tokens received. Engine flag: hold B to run outdoors. Mom also hands over item `town_map` (older saves: next time you talk to her at home). |
| `visited_hayes_valley`, `visited_route_101`, `visited_soma_node`, `last_location` | engine (zone entry, `systems/locations.ts`); `overworld.enter` backfills them for older saves from `arrived` / `rescue_done` / `rival_beaten` | Filled-in towns on the Town Map. `notebook.ts` registers the slice interiors as part of their town. |
| `trainer_route_101_a_defeated`, `trainer_route_101_b_defeated` | engine (`startBattle` on a trainer win) | Trainer beaten; sight disabled, post-battle lines from `src/game/data/trainers.ts`. |
| `item_route_prompt_orb`, `item_route_hidden_patch`, `item_route_patch`, `item_route_debugger` | engine (item pickup) | Ground items on Route 101 (the patch at 21,49 is hidden; the Debugger at 29,79 sits behind tall grass in the rescue pocket). |
| `route_hiker_heal` | `route.hiker` | The hiker on the east path has used his one-time "clear your cache" heal. |
| `route_hiker_berry` | `route.hiker` (second visit) | He gave you a Context Berry (held item). |
| `item_hayes_lab_pin` | engine (hidden item pickup) | Lab Pin (held item) hidden between the neighbours' garden pond and the fence (30,104). |
| `nurse_glitch_talk`, `nb_safety_fast_uneven` | `center.nurse` (after the first heal) | The nurse mentions more glitched LLMMON arriving every week; unlocks SAFETY page 2 "Fast, and uneven" (and page 1 if an older save never got it). |
| `bc_stress_ball` | `soma.recruiter` | Met Recruiter Juno of Scorewell Labs (SoMa south square, by the billboard) and got the flavour stress ball (no item). Next talk: the parade-balloon mascot line. |
| `healed_at_center` | `center.nurse` | First Model Center heal (one-time explanation of the heal point). The nurse also calls `setHealPoint('center', 'counter')`. |
| `saw_end_sign` | `soma.end_sign` | Read the end-of-slice sign (for playtests). |
| `heard_road_closed` | `soma.guard`, `soma.end_sign` | Enables the end-card trigger on the avenue just south of the closed road (row 12). |
| `saw_end_card` | `soma.end` | The end card has rolled (offered a save first). Never repeats. |
| `met_rival` | `rival.intro` (trigger outside your front door once `arrived` is set) | Yilong introduced himself and ran off to the lab. (Saves from before the recast: Dana did.) |
| `rival_yilong` | every Yilong beat (`metDanaBefore()` in `rival.ts`) | You have met Yilong himself. A save with `met_rival` but without this flag met Dana: his next scene (lab, ambush or fountain) opens with one lampshade line, then sets it. |
| `rival_starter` | `rivalInLab()` (end of the PromptDex scene, or talking to the professor) | Species id Yilong took: the one that beats yours (`RIVAL_STARTER_FOR`, Anthropic > Zhipu > OpenAI > Anthropic). He also shows off Grok. |
| `rival_lost_once` | `rival.ambush` | You lost to Yilong at least once (white-out). Rematches use `rival_yilong_<your starter>_rematch` (easier) and a different opening line. He heals your team before every fight. |
| `rival_beaten` | `rival.ambush` (trainer `rival_yilong_<your starter>`) | Beat Yilong at the north end of Route 101 (trigger row 36). He then stands at the SoMa fountain (npc `yilong`, spawned by the overworld `onEnter` hook `overworld.enter`). |
| `yilong_patch` | `rival.ambush` | His one-time "respect Patch" after you beat him. |
| `met_rosa`, `yilong_line` | neighbour mom / fountain Yilong | Intro done / line rotation (`dana_line` from older saves is unused). |
| `mom_line`, `aide_line` | Mom / aide | Counters that rotate their idle lines. |

Heal point: new game = `home_1f` / `entrance` (Mom heals your team when you
talk to her after the Fast Tokens); after the first Model Center heal it is
`center` / `counter`.

Debug shortcuts (with `?debug=1`): `__llmmon.setFlag('rescue_done')` etc. To
jump to the route with a starter: `setFlag('arrived'); setFlag('visited_2f');
setFlag('mom_lab_call'); setFlag('starter','glm'); giveMon('glm',5);
setFlag('rescue_done'); setFlag('got_dex'); setFlag('has_run');
warp('overworld','route_mouth')`.

## Easter eggs (`eggs.ts`)

| flag | meaning |
| --- | --- |
| `egg_<key>` (cv, q1, q2, hh, pp, rb, sc, vc2, bk, ct, tm, elder, angler, picnic, apt, cafe, kiosk, sbb, selder, fridge, kitchen, lshelf, wb, mshelf, mcust) | Counters for eggs whose text changes on repeat reads. |
| `bb_pourover` | The Blue Bottle cart barista's one-time free pour-over (heals your team). |
| `egg_vc_done` | You answered the fleece-vest VC's term-sheet question. |
| `egg_pigeon` | You've heard the founder's pigeon pitch once. |
| `egg_tensor` | Toggles the Hayes Valley woman between her usual line and her dog Tensor. |
| `cameo_dario`, `cameo_sam`, `cameo_jensen` | Met the SoMa Node cameo (Dario gives a Debugger, Jensen a Prompt Orb, Sam a tip). |

## Stage 2a: Gradient Gym + Caltrain Line (`gym1.ts`, `caltrain.ts`; maps `tools/maps/gym1.py`, `caltrain.py`)

| flag | set by | meaning / used by |
| --- | --- | --- |
| `gym1_guide_item` | `gym1.guide` | The gym guide's one free Big Patch has been handed out. |
| `gym1_r1_solved` … `gym1_r4_solved` | engine (graph `solveFlag`) | A room's LOSS has read 0 at least once (r4 = the optional hard-mode room off the hall). |
| `gym1_r4_prize` | `gym1.solved` | Hard mode cleared: the Calibration Lens has been handed out. |
| `gym1_uphill_r1` … `gym1_uphill_r4`, `gym1_fails_r3`, `gym1_fails_r4` | `gym1.ts` (puzzle-event listener) | Counters: steps that raised LOSS / step budgets spent in that room. At 2 or more the room's chalkboard shows an extra scribbled hint. |
| `gym1_r1_open`, `gym1_r2_open`, `gym1_r3_open` | engine (door `latch` flag) | The room's exit gate is latched open (survives the room's reset pad and reloads). |
| `trainer_gym1_a/b/c_defeated` | engine | Linnea (room 1), Paul (room 2), Ronald (room 3) beaten; their scripts then give the room hint. |
| `gym1_lost_once` | `gym1.rumelhart` | You lost to Rumelhart once (his kind line, then the white-out; the request uses `scriptWhiteOut` so the line comes first and the battle can be lost). Changes his opening line. |
| `badge_gradient`, `nb_build_gradients` | `gym1.rumelhart` (giveBadge / unlockPage) | Gradient Badge (BACKPROP) and BUILD page 1. Changes SoMa lines (gym sign, girl, woman, techie), opens the station gate, Yilong's badge line. |
| `gym1_yard` | `gym1.rumelhart` (set after the badge, cleared after the lesson) | The BACKPROP lesson in `gym1_yard` is pending: Rumelhart stands in the garden (hidden in the hall meanwhile). |
| `gym1_backprop_done` | `gym1.hopped` (trigger on the terrace above the garden ledge) | You hopped UP the ledge; Rumelhart clipped a Checkpoint on a LLMMON you chose (or put it in the bag). |
| `gym1_rum_line` | `gym1.rumelhart` | Rotates his post-badge lines. |
| `yilong_badge_line` | `soma.yilong` | Yilong's one-time "beat the gym an hour ago, obviously" line. |
| `item_soma_ledge_orb`, `item_route_ledge_patch`, `item_route_ledge_firewall` | engine (items) | BACKPROP pockets: SoMa station lane (38,28), Route 101 west (14,40) and east (32,40). |
| `cal_crossing_seen` | `cal.crossing` (trigger on the crossing approach, (19..20, 38): the only way south) | The level-crossing cutscene (bells, booms, the 9:41 express) has played. |
| `trainer_caltrain_1..8_defeated` | engine | Route trainers; their scripts teach one battle basic each. |
| `item_cal_terrace_orb`, `item_cal_hidden_patch`, `item_cal_prompt_orbs`, `item_cal_hidden_debugger`, `item_cal_patch`, `item_cal_west_berry`, `item_cal_signal_berry`, `item_cal_siding_patch`, `item_cal_bridge_orb`, `item_cal_meadow_berry`, `item_cal_embankment_berry`, `item_cal_shelf_orb`, `item_cal_shelf_berry` | engine (items) | Caltrain Line items (rework): 6 hidden (terrace field, signal pocket, sidings, under the overpass, halt, the Backprop shelf), the rest item balls in a route rhythm. |
| `cal_rested` | `cal.bench` | Rested on the Bayshore Halt bench (free heal, any number of times; also sets the heal point to `caltrain_line`/`halt`). |
| `trainer_overfit_grunt_1_defeated` | engine | Agent Kai's "Hound v1.1" beaten at the rail yard approach. |
| `cal_kai_done` | `cal.overfit` (trigger row 94) | Kai and Bree went into the yard sheds to retrain on your battle. |
| `cal_overfit_done` | pre-rework `cal.overfit`; now set with `yard_cleared` | Kept for old saves: set, it opens the yard gate (row 100) and hides Kai's cutscene, so a save already past the line is never shut in. |
| `cal_end_card` | (retired) | The old Stage 2a end card at the Menlo gate (Menlo Park owns the end card now). |
| `egg_cal_<key>` | caltrain.ts `rotate()` | Line rotation counters (guard, train, ticket, platform, signal, elder, vc, barista, kid). |

The old SoMa end-card trigger (row 12, `soma.end`) is gone; `heard_road_closed` / `saw_end_sign` are still set by the north guard and sign, and `saw_end_card` is no longer set by new games.

## Stage 2b: Menlo Park, Scorewell Labs campus, Bigram Gym (`menlo.ts`, `gym2.ts`, `bigrams.ts`; maps `tools/maps/menlo.py`)

Menlo Park joins the Caltrain Line seamlessly: menlo_park's north road leaves the top edge at
x = 15..16 (caltrain_line's path, offset 0 both ways). Debug entry: spawn `north_gate` (15, 3).
`END_CARD_AT_GATE` in `tools/maps/caltrain.py` is now False: the end card of this build rolls at
Menlo Park's south gate.

| flag | set by | meaning / used by |
| --- | --- | --- |
| `visited_menlo_park` | engine (zone entry) / `menlo.enter` | Town Map. Zones SCOREWELL LABS and MENLO OUTSKIRTS and all Menlo interiors count as Menlo Park. |
| `menlo_coffee` | `menlo.barista` | The coffee-cart barista's one free pour-over (heals the team). |
| `menlo_stall` | `menlo.name_stall` | Heard the Name-O-Matic intro (every talk samples a fresh almost-name from the bigram table). |
| `vc_term_sheet` | `menlo.vc_partner` / `menlo.founder` | Term-sheet errand: 1 = carrying it, 2 = the founder signed, 3 = paid out (500 tokens + Low-Latency Band). |
| `cameo_zuck`, `zuck_trail` | (retired from Stage 2) | The Mark Zuckerberg cameo left Menlo Park in the rework (STORY_BIBLE §3); old saves keep the flags, nothing reads them. |
| `menlo_tutor_met` | `menlo.tutor` | Met Mrs. Okafor, the Sampling Tutor (`tutor_menlo`: Sample, Add Noise, Early Stopping), ranch house A. |
| `menlo_nurse_talk` | `menlo.nurse` | The Menlo nurse's one-time Scorewell Labs line. The nurse sets the heal point `menlo_center` / `counter`. |
| `campus_greeted` | `campus.lobby_enter` (lobby `onEnter`) | The receptionist called out to sign the log. |
| `campus_signed` | `campus.visitor_log` | Visitor log signed: the lobby turnstiles open (tiles `turnstile_closed` → `turnstile_open` with `s.setTile`; the map is built open and `campus.lobby_early`, its `onEnterEarly`, closes them until this flag is set). First signing starts the tour. |
| `campus_tour_done`, `nb_safety_passing` | `tour()` in `menlo.ts` | Director Norm's tour (leaderboard wall, glass racks, Proxy on its pedestal, the unseen-test cards; "It passes every test we have.") is done; the Bigram Gym opens (`ml_gym_note` / `menlo.gym_closed`); Proxy (npc `cl_proxy`) now sits on the pedestal; SAFETY page 4 "Passing is not safe". Changes the guard, Marisol, Tess and receptionist lines. |
| `proxy_line` | `campus.proxy` | Rotates Proxy's helpful-mascot moments. |
| `trainer_overfit_grunt_3..6_defeated` | engine | Team Overfit sparring partners: Kenji + Bea on the plaza, Dez + Mo on the Overfit floor (talk, then YES to spar). |
| `trainer_overfit_admin_defeated` | engine | Admin Tally beaten in the rail yard's data shed (he moves to his desk there and on the campus Overfit floor, `cw_admin_side`). The Eval Report (`item_campus_eval_report`) on the Overfit floor is a free pickup now. |
| `proxy_unseen_test` | `unseenTest()` in `menlo.ts` | The player read Proxy the test cards; it aced the two from its practice set and answered the new two-kilo card wrongly while the display read 100%. |
| `gym2_guide`, `gym2_guide_gift` | `gym2.guide` | Gym guide's intro / one Big Patch. |
| `gym2_count_names`, `gym2_count_step`, `gym2_counted`, `gym2_count_intro` | `gym2.tally` | Room 1: scroll names counted by hand (0-3) and pairs of the current one; `gym2_counted` once the scoreboard counted the rest. |
| `gym2_predicted` | `gym2.tally` | Room 1 gate 1: stood on E then L (the favourite after E). Latches gate 1. |
| `gym2_path_intro` | `gym2.step` | Room 1: the path's one-time framing line. |
| `gym2_table` | `gym2.step` | Room 1 solved: a name walked under 11 bits (ELENANA, 10). Latches gate 2; also counts as counted + predicted (old saves). |
| `gym2_dice_intro`, `gym2_temp`, `gym2_orders`, `gym2_last_roll`, `gym2_names` | `gym2.enter_dice` / `gym2.dial` / `gym2.dice` | Room 2: the TEMPERATURE dial (`cold`/`warm`/`hot`), the Name Clerk's filled orders (`boring,plausible,wild`), the previous roll (for BORING), the wall of names (last 8). |
| `gym2_dice` | `gym2.dice` | Room 2 solved: all three orders filled. (`gym2_dice_fails` from old saves is ignored.) |
| `gym2_judge_intro`, `gym2_data` | `gym2.enter_smooth` / `gym2.data` | Room 3: the Judge's framing; bitmask of the eight second-scroll names read (255 = all). |
| `gym2_smooth` | `gym2.step` | Room 3 solved: a name walked under 29 bits (needs smoothing or the second scroll). |
| `gym2_trial_prize` | `gym2.step` (time trial) | Room 3's optional time trial won once at the lowest loss (Max Patch). |
| `trainer_gym2_a/b/c_defeated` | engine | Juggler Edith (room 1), Gambler Ed (room 2, guards the gate, steps aside), Statistician Ada (room 3, waits past the gate, steps aside). |
| `gym2_leader_intro` | trigger in `gym2_leader` | Shannon's greeting from the dais. |
| `gym2_shannon_lost` | `gym2.shannon` | Lost to Shannon once (rematch opening line). |
| `badge_likelihood`, `nb_build_bigrams` | `gym2.shannon` (giveBadge / unlockPage) | Likelihood Badge (SAMPLE) and BUILD page 2. Changes town lines (commuter, worker, VC, guide). Shows Edith at the outskirts. |
| `gym2_shannon_gift`, `gym2_shannon_line` | `gym2.shannon` | His Edge Case; post-badge line rotation. |
| `sample_demo` | `menlo.sample_demo` (trigger on the outskirts grass, after the badge) | Edith demonstrated SAMPLE (`s.useSkill('sample')`). |
| `menlo_yilong` | `menlo.yilong` (trigger on the gym forecourt, after the badge) | Yilong's one visit ("a one-off. Sampled once, never repeated."). No battle; battle 2 is in Palo Alto. |
| `saw_end_card_menlo` | `menlo.south_gate` (trigger at the closed south gate, after the badge; asks first) | The end card of this build has rolled (save offered first). |
| `item_menlo_lawn_orb`, `item_menlo_hedge_patch`, `item_menlo_outskirts_orb`, `item_menlo_park_berry` | engine (items) | Hidden Great Orb under the old oak (8,10), hidden Big Patch behind ranch house B (43,28), Great Orb in the outskirts grass, Retry Berry by the park oak. |
| `egg_menlo_<key>` | `rotate()` in `menlo.ts` | Line rotation counters. |

Room puzzle state (words, surprise counter, pit vars, levers) lives in `mapState` and resets on
every entry (`puzzleReset: enter`); only the flags above persist.

## Stage 2 rework: the Scorewell rail yard (`overfitYard.ts`; maps `tools/maps/overfit_yard.py`)

| flag | set by | meaning |
| --- | --- | --- |
| `yard_practice_open`, `yard_test_open` | door latches (puzzle kit) | The practice / test shed gates are open for good (each also opens from the far side). |
| `yard_test_seen`, `yard_test_reacted` | `yard.test_enter`, `yard.test_open` | Sol's "I followed the key" intro; his reaction when the gate opens. |
| `trainer_overfit_yard_1_defeated`, `trainer_overfit_yard_2_defeated` | engine | Agents Lin (practice shed) and Sol (test shed). |
| `yard_kai_done`, `nb_safety_speeding_up` | `yard.kai` | Kai's "Hound v1.4" (retrained on your battle: `overfit_kai2_<starter>`, a move super effective against your starter) beaten; SAFETY page 3 "Speeding itself up". |
| `yard_yilong` | `yilongDropsIn()` | Yilong live-healed the team, "sponsored" a Big Patch and got recognised from a slide. |
| `yard_cleared` (+ `cal_overfit_done`) | `yard.tally` | Admin Tally beaten: Red Team Report given; the yard gate on the line opens (`cal.enter_early`). |
| `yard_ola_met` | `yard.engineer` | Met Engineer Ola (free lessons: Regularize, Fact Check via `tutor_yard`). |
| `egg_yard_<key>` | `rotate()` | Line rotation counters. |


## Stage 3b: Mountain View, the EVAL EXPO, the Stream Tower (`mountainview.ts`, `gym4.ts`, `towerMath.ts`; maps `tools/maps/mountainview.py`)

Seams: Mountain View's north road leaves the top edge at x = 19..20 (→ `route_237`, offset 0);
the east road leaves the right edge at y = 19..20 (→ `bay_crossing`, offset 0), across the creek
(rough water x 32..34, a `raft` zone: NORMALIZE). Debug entries: spawns `north_gate` (19,3),
`center_door`, `gym_door`, `crossing` (31,19).

| flag | set by | meaning |
| --- | --- | --- |
| `visited_mountain_view` | engine / `mv.enter` | Town Map. Zone CREEK TRAIL and every Mountain View interior count as the town. |
| `mv_expo_started` | `mv.arrival` (trigger on the north road, (19..20, 4): the only way in) | Tess pulled you into the EVAL EXPO. Re-entering town before the beat ends sends you back in. |
| `mv_expo_intro` | `demoIntro()` (expo `onEnter`) | The demo opened: Proxy aced "17 × 3" with the EVAL lamp lit; Tess pointed at the lamp's switch and the janitor. |
| `mv_eval_done`, `eval_lamp`, `nb_safety_watched` | `lampOff()` in `mountainview.ts` | The EVAL beat: lamp off (its switch, or the janitor's socket), Proxy ignored the question, wiped the score screen to 101% and napped (shown with the `proxy_pose` prop, `chars/proxy_poses`, while `ex_proxy` hides); lamp on, it answered at once. Tess gave a spare lamp (`eval_lamp`: the HUD lamp and FIELD's EVAL LIGHT toggle); SAFETY page 6 "Good when watched". Shows Overfit Ren. While the light is on, `mv_jogger`, `mv_student` and `mh_kid` use their `evalScript`s. |
| `trainer_mv_ren_defeated` | engine | Overfit Ren's "eval-tuned" Hound v3.9 (arena `eval_light`; the light starts as the overworld lamp, SELECT toggles it in battle). |
| `mv_bikes`, `mv_bea_met`, `mv_bike_reward` | `mv.stray` / `mv.bikeshare` | Bike-share side quest: bitmask of the three strays ridden back to the dock (museum garden, creek trail, expo); reward Overclock Chip. Bike tiles are redrawn by `mv.early`. |
| `mv_keeper` | `mv.fountain_keeper` | Turned the fountain chain's valve (town intuition for the tower: half, same, double). |
| `mv_office_hours` | `mv.docent` (after the badge) | Office Hours: three questions right (Max Patch). |
| `cameo_demis`, `demis_hint` | `mv.demis` (Go club) | Met Demis Hassabis (lab head, Google): 2 Great Orbs; he teaches Grounding to a Google-type LLMMON you have. |
| `cameo_jensen_mv` | `mv.jensen` (outside the Token Mart) | Jensen's Great Orb. |
| `mv_tutor_met`, `mv_nurse_talk`, `mv_proxy_line` | Norm Tutor (`tutor_mountain_view`), nurse (heal point `mv_center`/`counter`), Proxy line rotation | |
| `item_mv_garden_orb`, `item_mv_far_bank`, `item_mv_trail_patch`, `item_mv_trail_berry`, `item_mv_bench_orb` | engine | Hidden Great Orb behind the blue sculpture, hidden Max Patch on the far creek bank (NORMALIZE), trail items, hidden Great Orb under the park bench. |
| `trainer_mv_cyclist/swimmer/coder_defeated` | engine | Creek trail trainers. |
| `gym4_guide`, `gym4_rot_kaiming_lobby` | `gym4.guide` | Kaiming's intro (a visiting researcher; the basement puzzle is his) and Big Patch; his lobby line rotation. |
| `gym4_f1_dial`, `gym4_f1_dead`, `gym4_f1_dim`, `gym4_f1_intro` | `gym4.ts` 2F | INIT DIAL notch (0 = x4 … 4 = x1/4; starts 0), LEARN pulls with dead gates / too dim (board hints). |
| `gym4_f1` | `gym4.learn_lever` | 2F solved (x1: every G alive, TOP 0.6): stairs gate latched; the vanishing G's are named; Ace Ayo wakes up. |
| `gym4_f2_dial`, `gym4_f2_intro`, `gym4_f2a`, `gym4_f2_gauge`, `gym4_f2_run`, `gym4_f2_runs`, `gym4_f2_right`, `gym4_f2_close` | `gym4.ts` 3F | GAIN dial notch (x0.5, x0.8, x1.0, x1.2, x2; starts x2); all five lamps lit once (the shutter rolls up); the halfway gauge on; the last run ("dial,gauge,depth,guess": redrawn on entry until the dial or gauge changes); runs and right predictions (HUD); the "a little under/over 1" line shown. Old `gym4_f2_fade12` / `gym4_f2_trip12` are no longer read. |
| `gym4_f2_drift12`, `gym4_f2_kaiming` | `afterRun()` | x1.0 at twelve layers drifted (tripped at 11); Kaiming walked in. |
| `gym4_f2` | `afterRun()` | 3F solved: x1.0 with the halfway gauge lit all twelve lamps; the stairs unlock. |
| `gym4_f3_valves`, `gym4_f3_slots`, `gym4_f3_erased`, `gym4_f3_small`, `gym4_f3_intro` | `gym4.ts` 4F | Valves B-D bitmask (bits 1-3), installed station slots ("2,4"), a lone stream erased by a station, a too-small batch at the top. |
| `gym4_f3` | `checkF3()` | 4F solved: 3+ streams through seven layers with two well-placed stations. |
| `gym4_hard_dials`, `gym4_hard_turns`, `gym4_hard`, `gym4_hard_prize`, `gym4_hard_intro` | `gym4.ts` B1 | Hard mode dials ("2,2,1" start), turns left (3); solved; Heat Sink given. The red pad (13,8) resets. |
| `trainer_gym4_a/b/c_defeated` | engine | Ayo (2F, asleep until the floor learns), Bo (3F past the shutter), Cy (4F). Arena `stage_reset` (stages re-centre each turn). |
| `gym4_leader_intro`, `gym4_ioffe_lost`, `gym4_ioffe_line` | `gym4.ioffe` | Greeting; lost once (rematch line; `scriptWhiteOut`); post-badge rotation. |
| `badge_normal`, `nb_build_norm` | `gym4.ioffe` | Normal Badge (NORMALIZE) and BUILD page 4 "Keeping signals alive". Shows Kaiming (sketching the rapids) at the footbridge. |
| `mv_normalize_done`, `mv_skip_link` | `mv.normalize_lesson` (trigger (31, 19..20)) | Kaiming's NORMALIZE lesson on the creek (`useSkill('normalize')`), then the Skip Link. |
| `egg_mv_<key>` | `rotate()` | Line rotation counters. |

## Stage 3 routes and SFO (CONTENT-S3C: routes3.ts, sfo.ts)

| flag | set by | meaning |
| --- | --- | --- |
| `visited_el_camino`, `visited_route_237`, `visited_bay_crossing`, `visited_sfo` | map `onEnter` (and the town map's zone check) | Route / landmark visited (town map). |
| `ec_taxi_moved` | `ec.taxi` (ask the robotaxi to pull over) | The robotaxi has left the El Camino bike lane for the loading bay (`ec.enter_early` re-applies it: `setTile` + `swapStamp`). |
| `ec_garden_open` | `ec.gardener` (SAMPLE her seed bed) | The Seed Library gate is open (door object, latched); rare grass `el_camino_garden` inside. |
| `ec_seed_gift` | `ec.seed_librarian` | Clarity Berry seed packet given. |
| `r237_visits`, `r237_seen_days` | `r237.enter`, `r237.countdown` | Route 237 entries (the launch countdown loses a day per visit, floor 1; TODAY once the Normal Badge is won; LAUNCHED after SFO) and the last number read. |
| `r237_patrol_done` | `r237.patrol` / `r237.patrol_spot` (after the Embedding Badge) | Team Overfit's crate patrol (Dash, `r237_patrol`) beaten; they hurry north. Their two boardwalk crates stay until EMBED slides them down the dock (block positions are puzzle state; the reset pad at (6,21) restores them). |
| `cv_v1`, `cv_v2`, `cv_v3` | `cv.valve1..3` (turn a wheel: yes/no) | Culvert valves (FIX-STORY3). V1 passes channel A's water to B, V2 B's to C, V3 C's to the sump. The one full channel is the first whose valve is shut; with all open, C stays full until the pump runs (`cvFull()` in routes3.ts; `cv.early` redraws the channels and wheels from these flags). |
| `cv_pump_on` | `cv.crew` (beat Team Overfit at the pump controller, `trainer_cv_crew_defeated`) | The pump runs again (the crew gave the cores back). |
| `r237_bridge_clear` | `cvDrained()` (all valves open with the pump running) | The whole culvert drained: the tidal channel over Route 237's footbridge (27..28, 72..73) is clear (`r237.enter_early` floods it with rough-water tiles until then; also clear for anyone with `visited_mountain_view`, the Normal Badge or `act1_complete`, so older saves are never cut off). |
| `cv_crew_gone` | `cvDrained()` | Nell and Pip have left up the ladder (hidden in `culvert_pump`). |
| `cv_seen_<room>` (`intake`, `gallery`, `pump_room`, `outfall`), `cv_eliza`, `cv_reward` | `cv.enter`, `cv.eliza` | First-visit lines per room; ELIZA met (won or caught) in the outfall; Frozen Weights found. (`cv_seen` and `cv_drained` from the old one-room culvert are no longer read.) |
| `sfo_bag_quest`, `sfo_bag_found`, `sfo_bag_returned` | `sfo.carousel_man`, `sfo.lost_bag` (the baggage hall pocket) | The lost-luggage side quest: asked, found (the satchel tile is cleared by `sfo.baggage_enter`), returned (Edge Case). |
| `sfo_baggage_seen`, `sfo_service_seen` | `sfo.baggage_enter`, `sfo.service_enter` | First-visit lines. |
| `sfo_blast_open` | the service corridor's `door` (latch, `when: bay1 & bay2`) | Both baggage carts parked in their bays: the blast door to the apron is open for good. |
| `bay_view_seen` | trigger `bay.view` (rest stop north rail) | The camera pan to the skyline played once. |
| `sfo_arrived`, `sfo_detector`, `sfo_tarmac_seen` | `sfo.terminal_enter`, `sfo.detector` (beep counter), `sfo.tarmac_enter` | First-visit lines. |
| `sfo_press_done` | `sfo.gate_enter` (the press event, on first entry to Gate A1 from either concourse) | Scorewell's launch press event played (EVAL light as the cameras; Norm paused the job on camera; Proxy's agent account rescheduled it with its scheduler permission); Tess asked for the manual HOLD. Hides Overfit Agent Lux in the check-in hall; Proxy stands at the window from now on (`sfo.gate_early`: a `chars/proxy_poses` prop). |
| `trainer_sfo_admin_defeated` | engine | Admin Margin (act-break boss) beaten on the tarmac. |
| `sfo_cargo_gone` | `holdSequence()` (loader / HOLD lever) | HOLD accepted, then released and rescheduled by proxy-agent; the freighter closed up, taxied out and lifted off at 10:41 (`sfo.tarmac_early` clears its stamp; the party music stops, then `sfo`). Norm's tarmac scene; SAFETY page 7 `nb_safety_staying_on`. Yilong appears at Gate A1. |
| `sfo_yilong` | `sfo.yilong` | Yilong at the gate: he saw the tarmac, didn't post it, gives two Max Patches and the window seat (rival battle 3 is in Toronto). |
| `act1_complete` | `sfo.gate_agent` (board the Toronto flight) | Act 1 ended: save offered, plane travel card, the end card (moved here from `menlo.south_gate`). After Continue the Bay area stays playable. |
| `egg_r3_<key>`, `egg_sfo_<key>` | `rot()` | Line rotation counters. |

## Stage 3a: Palo Alto, the Embedding Gym, the TEST-wing theft (`paloalto.ts`, `gym3.ts`, `embeddings.ts`; maps `tools/maps/paloalto.py`)

Seams: the road crosses palo_alto's NORTH edge at x = 19..20 into `el_camino` and the SOUTH edge at x = 19..20
into `route_237` (offset 0). Debug entries: spawns `north_gate` (19,2), `center_door`, `gym_front` (31,30).

| flag | set by | meaning / used by |
| --- | --- | --- |
| `visited_palo_alto` | engine (zone entry) / `pa.enter` | Town Map. Zones SAN FRANCISQUITO CREEK, THE ARBORETUM, THE QUAD and every Palo Alto / gym interior count as Palo Alto. |
| `pa_r_<key>` | `rotate()` in `paloalto.ts` | Line rotation counters. |
| `pa_nurse_talk`, `pa_coffee`, `pa_tutor_met` | nurse / Blue Bit barista (one free heal) / Prof. Lin (`tutor_palo_alto`) | One-time lines. The nurse sets the heal point `pa_center` / `counter`. |
| `pa_bengio_met` | `libraryScene()` (`pa_library` onEnter, first visit) | Bengio met in the library (shelved by meaning); the gym opens (`pa_gym_note` hides, `pa.gym_closed` trigger at (31,30) stops). Yilong arrives and rival battle 2 starts at once. |
| `rival2_beaten` | `rivalBattle()` | Rival battle 2 won (trainer `rival_yilong2_<your starter>`, library background). Reaction lines read the battle (`readBattle`). |
| `rival2_lost` | `rivalBattle()` | Lost to Yilong: he "goes in first" and waits at the gym door (npc `pa_yilong_door`, trigger `pa.yilong_block` on (31,30)) for the rematch. |
| `yilong2_gift` | `rivalBattle()` | His three Great Orbs. |
| `pa_books_quest`, `pa_book_river` / `pa_book_bread` / `pa_book_geese` (0/1 carried/2 shelved), `pa_books_wrong`, `pa_books_done` | librarian, cafe table, garage table, dorm boxes, the three shelf neighbourhoods | Overdue books: each must be shelved with its neighbours (water / food / birds; no labels). Reward: Skip Link. |
| `pa_haiku_given` | `pa.mina` (dorm) | Gift Claude Haiku Lv18 (to the box when the party is full). |
| `trainer_palo_alto_1/2_defeated` | engine | Grad Student Sasha (quad), Cyclist Remy (bike lane). |
| `item_pa_*` | engine | Arboretum Great Orb, quad Big Patch; hidden: Max Patch under El Palo Alto (14,10), Cache Berry by the arcade (17,33), Great Orb behind the food truck (37,36), Retry Berry by the south hedge (2,51). |
| `pa_crates_seen`, `pa_embed_lesson`, `pa_embed_done` | crate hint trigger / `embedLesson()` / `pa.crate_moved` (block events of `crate_w`, `crate_e`) | The archive crates (heavy blocks, kinds `theses` and `journals`, two colours) block the south road in row 54 until EMBED slides each to its own kind (`kin_w` (17,54), `kin_e` (22,54)). Positions are saved in mapState. |
| `pa_board_seen`, `nb_safety_exam` | `boardReveal()` (first exit from the gym after the theft, or with Bengio after the badge) | The town's PROXY board jumps 82% -> 100% on the university's held-out test; SAFETY page 5 "Learning the exam". Tess (`pa_tess`, shown once `gym3_theft_done`) at the board. |
| `gym3_guide`, `gym3_guide_gift` | `gym3.guide` | Guide's intro and Big Patch. |
| `gym3_r1_intro2`, `gym3_r1_base`, `gym3_r1_zewrong`, `gym3_r1` | `gym3.enter_embed` / `gym3.hall_check` | Room 1 (the cries): intro; the eight board cries all placed; ZE seen in a wrong spot with neighbours (the contradiction line, once); every cry placed (latches the gate). Block positions live in mapState (`cry_<CRY>`); the red pad resets them. Older saves' `tok_<letter>` blocks and `gym3_r1_intro` / `gym3_r1_nonsense` are ignored. |
| `gym3_n1`, `gym3_n2` ("dir,at"), `gym3_r2_intro`, `gym3_r2_seven`, `gym3_r2`, `gym3_tuning` | `gym3.neuron1/2` | Room 2: the two neurons (8 directions, line offset -5..5); solved at 8 of 8 TRAIN cards. `gym3_tuning` (1 or 2) is set only while a plinth is under direct control (cleared on entry). |
| `gym3_cap`, `gym3_study`, `gym3_trained` ("cap:study"), `gym3_train_<cap>_<study>`, `gym3_dev_<cap>_<study>`, `gym3_door_refused`, `gym3_chosen` ("cap:study"; a bare cap from an older save reads as LONG), `gym3_r3`, `gym3_r3_intro` | knobs / study desk / exam desk / `gym3.test_door` | Room 3: the two knobs, the trained model, its TRAIN and DEV scores (the results board), refused tries at the TEST doors, and the one model committed there (DEV >= 70), which opens them. |
| `gym3_peeked` | `gym3.side_door` | Peeked at the TEST envelopes (EMMA LEO ZARA MILA): those names come out of the honest score, which gets a star. |
| `gym3_theft_seen` | `theftScene()` (`gym3_test` onEnter) | Team Overfit emptied the TEST wing in front of you (shelves swapped to the empty stamps on every later entry). |
| `trainer_overfit_test_1/2_defeated`, `gym3_stacks_intro` | engine / `gym3.enter_stacks` | Pia and Rex in the stacks. |
| `gym3_theft_done`, `gym3_copy` | `gym3.quota` (Admin Quota, `overfit_quota`) | The original went up the tube; you won back the copy. Opens the grand stair (door `stair_gate`, latched). |
| `gym3_honest`, `gym3_test_score` | `honestScore()` (`gym3_test` onEnter after the theft) | Bengio runs your chosen model on the copy: the one honest TEST score (MEDIUM: 91). |
| `gym3_leader_intro`, `gym3_bengio_lost`, `gym3_bengio_gift`, `gym3_bengio_line` | `gym3.leader_intro` / `gym3.bengio` | Leader room; a loss (his line, then a scripted white-out); his Calibration Lens; post-badge rotation. |
| `badge_embedding`, `nb_build_embeddings` | `gym3.bengio` | Embedding Badge (EMBED) and BUILD page 3, then he walks you out to the board and the archive crates. |

## Stage 4b: Waterloo and the Wave Tower (CONTENT-S4B)

| flag | set by | meaning |
| --- | --- | --- |
| `visited_waterloo` | engine (zone entry) | Town Map. Every Waterloo interior and Wave Tower floor counts as Waterloo. |
| `wl_arrived` | `wl.arrival` (trigger at the east road, x 40) | First arrival: the camera shows the conference centre being made ready (caterer, reporter), then Officer Bell at the closed road bridge. |
| `wl_pond_hint` | `wl.pond_hint` (28,31) | The ice hint at the top of the footpath. |
| `wl_bridge_open` | `wl.crossed` (trigger at (10..12,40), the campus end of the ponds) | The player crossed the three frozen ponds and the covered bridge: the road bridge's security gates (x 23, rows 22..25) open on every entry (`wl.early`), the officer steps aside. |
| `pause_meeting_open` | CONTENT-S4C | The delegates have arrived: the guard on the conference centre's step (37,31) disappears; the door (37,30) warps to `wl_conference` once that map exists. |
| `wl_visits` | `wl.enter` (every entry to the town map) | Picks the co-op job board's posting (it changes on every visit). |
| `wl_resumes` (bits 1 tech park, 2 quantum institute, 4 HONEY RING), `wl_resume_done` | `wl.dorm_coop` / `wl.recruiter` / `wl.quantum_resume` / `wl.honey_server` | Side quest: Hana's three co-op résumés (key item `coop_resumes`). Reward: Calibration Lens + 2000 tokens. |
| `wl_gift_lstm` | `wl.dorm_roommate` | Theo's LSTM (Lv33), a gift. |
| `wl_taffy` | `wl.sugarer` | First visit to the sugar shack (the forty-to-one line). Maple taffy (any time) cures every status and restores 20 HP. |
| `wl_ring_quest`, `wl_ring_done`, `wl_dilate_done` | `wl.ring_owner` | The lost Iron Ring (key item `iron_ring`, hidden in the dark steam tunnels; DILATE shows it). Returning it ends the DILATE lesson (van den Oord leaves the hut). Reward: 2 Max Patches, 2 Great Orbs. |
| `wl_oord_out_talk`, `wl_tunnels_intro` | `wl.oord_out` / `wl.tunnels_enter` | DILATE lesson lines. |
| `wl_cat_seen`, `wl_nurse_talk`, `wl_r_<key>` | quantum box / nurse / `rotate()` | One-time lines and rotations. |
| `item_wl_*` | engine | Hidden: Great Orb behind the Wave Tower (16,7), Max Patch by the institute (2,30), Max Patch on the first pond (30,37), Great Orb in the north-east corner (41,4); tunnels (dark): Iron Ring (16,2), Max Patch (4,9), Great Orb (14,9). Visible: Big Patch (40,35), Retry Berry (18,39). |
| `trainer_wl_hockey/founder/student/mathie_defeated` | engine | Rink Rat Marc, Founder Ashok (town side); Engineering Student Priyanka, Math Student Wen (campus). |
| `gym6_guide`, `gym6_guide_rot` | `gym6.guide` | Tower Tech Lu's intro (Big Patch) and rotation. |
| `gym6_f1_intro`, `gym6_f1_blocks` (JSON: the blocks as nested pairs), `gym6_f1_sel` (picked block's first tone, 0 none), `gym6_f1_mush` (the one-layer mixer is running), `gym6_f1_fails`, `gym6_f1_noise` (FIX-S4B: now counts "not neighbours in time" jams), `gym6_f1_jam`, `gym6_f1_firstpair`, `gym6_f1` | `gym6.block_f1` / `gym6.mixer` / `gym6.reset_f1` | 2F: the tones' fusion tree (saved, so Continue resumes exactly; an old save holding a block of strangers starts over); the one-layer outline shown; failures for the board's hints; solved = one block of eight (latches the stairs). |
| `gym6_f2_intro`, `gym6_f2_dils` ("1,1,1,1"), `gym6_f2_fails`, `gym6_f2` | `gym6.socket_f2` / `gym6.listen` | 3F: the four levels' stair skips; LISTEN failures; solved at 16 of 16 heard with every level a run (FIX-S4B: 8, 4, 2, 1 hears 16 but builds combs). |
| `gym6_f3_intro`, `gym6_f3_a` / `gym6_f3_b` (group sizes "8,0,0"), `gym6_f3_fails`, `gym6_f3a`, `gym6_f3` | `gym6.dial_f3` | 4F: the two machines' dials; machine A works (the shutter), machine B works (the stairs). |
| `gym6_f4_intro`, `gym6_f4_socks` ("1,1,1"; W = wide fuser), `gym6_f4_step` (notes walked, reset on every entry), `gym6_f4_fails`, `gym6_f4` | `gym6.socket_f4` / `gym6.walk_f4` / `gym6.note_f4` | 5F: the tower's wiring; the walk; falls and comb jams; solved after sixteen notes (FIX-S4B: then every lane is laid, both ways; the lobby lift opens). |
| `gym6_hard_intro`, `gym6_hard_dils`, `gym6_hard_fails`, `gym6_hard`, `gym6_hard_prize` | `gym6.hard_dial` / `gym6.hard_listen` | B1 hard mode (fusers of three); prize: a Checkpoint. |
| `wl_yilong_met`, `wl_r_yilong`, `gym6_yilong_talk`, `gym6_yilong_rot` | `wl.yilong_door` (trigger (13..14,13), in front of the tower door) / `wl.yilong` / `gym6.yilong` | FIX-S4B (W-1): Yilong got to Waterloo first; he gives a Big Patch; after the Wave Badge he is in the lobby ("pending" on the plaque). |
| `gym6_leader_intro`, `gym6_oord_lost`, `gym6_oord_line` | `gym6.leader_intro` / `gym6.oord` | Leader room; a loss (his line, scripted white-out); post-badge rotation. |
| `badge_wave`, `nb_build_wavenet` | `gym6.oord` | Wave Badge (DILATE) and BUILD page 6 "Fusing context". |

## Stage 4a: Toronto, the PATH, the Backprop Dojo (CONTENT-S4A: `toronto.ts`, `gym5.ts`, `ninjaMath.ts`, `s4aLayer.ts`; maps `tools/maps/toronto.py`)

| flag | set by | meaning |
| --- | --- | --- |
| `visited_toronto`, `to_arrived` | `toronto.arrive` (S4C calls it from the flight; the debug start too) | The arrival: Ilse with the name sign outside Pearson Arrivals (37,11), Yilong out of the same door. Heal point `to_center/counter`. |
| `to_night` | `toronto.arrive`; cleared by `toc.nurse` (the overnight rest) | Night: the overlay and the lit lamps (`toronto.early`), the dojo closed (Ilse at its door), Yilong on the rink. |
| `to_rival_done`, `to_rival_lost`, `to_yilong_gift` | `to.rink_gate` (trigger at the rink gate, 34..35,26, night only) / `to.rink_bench` | Rival battle 3 (`rival_yilong3_<your starter>`); a loss is a scripted white-out; his bag on the bench (2 Max Patches). |
| `to_rested`, `to_tess_inn` | `toc.nurse` (only after the rink) | Morning; Tess walks up with the pause-meeting invitation, then waits at the Capsule Inn. |
| `to_transit_met`, `to_transit_tries`, `to_transit_metric` (`ontime` / `trips` / `riders`), `to_transit_fixed`, `to_transit_paid` | `un.dora` (Union Hall) | Side quest: what the city's scheduling pilot maximises. ON-TIME % cancels routes and skips stops; TRIPS RUN loops empty cars; RIDERS HOME runs late but real: the streetcar stops again and the stop signs offer a ride. Reward: Eval Report. |
| `to_board_read`, `to_stop_read`, `to_rode_streetcar` | `to.transit_board` / `to.stop_*` | The board read; a skipped stop read; Line 5 ridden between the College and Union loops. |
| `to_kimi_gift` | `hb.lin` | Prof. Emerita Lin's Kimi (Lv30). |
| `to_union_seen`, `path_tourist_led`, `path_tourist_paid` | `un.enter` / `ph.tourist` / `un.tourist_found` | The lost tourist in the PATH, led to Union Hall (3 Great Orbs, 2 Clarity Berries). |
| `to_drill`, `to_pucks` (bits 1, 2, 4), `to_puck_0..2`, `to_drill_done` | `to.coach` / `to.puck` | Coach Mel's rink drill: three pucks on the ice (each stops a glide until collected); prize Firewall Mesh. |
| `to_chain_lesson`, `to_chain_told`, `to_chain_done` | `gym5.hinton` / `to.hinton_bridge` / `to.crossed` (trigger x 2, rows 21..24) | CHAIN RULE across the closed ravine bridge (gap x 4..7, anchors x 3 and 8); Hinton waits at (10,22). |
| `cameo_mensch` | `ar.mensch` | Arthur Mensch in the arrivals hall (Le Chat for a Mistral LLMMON). |
| `item_to_*`, `item_path_*` | engine | Hidden: Max Patch at the ravine trail's end (2,43), Great Orb by the park drift (21,43), Big Patch by the rink drift (41,40), Cache Berry west of the bridge (3,24), Retry Berry by the north bench (41,12); PATH Great Orb (1,16). Visible: Debug Berry (4,33), Great Orb (10,44), PATH Big Patch (30,15), Red Team Report (21,16). |
| `trainer_to_skater_a/b_defeated`, `trainer_path_commuter/path_coder_defeated` | engine | Rink Rat Gord, Figure Skater Anouk (day only); Commuter Sanjay, Coder Mira (PATH). |
| `gym5_guide` | `gym5.cmp_lobby` | Sensei Cmp's intro (2 Big Patches). |
| `gym5_k1_p`, `gym5_k1_x` (dial lists "0.1,,-0.4,"), `gym5_k1_row`, `gym5_k1_checks`, `gym5_k1_pdone`, `gym5_k1_fails`, `gym5_k1_intro`, `gym5_k1` | `gym5.k1_plate` / `gym5.cmp` / `gym5.k1_lectern` | KATA 1: practice and exam plates; the exam row (a pool, advanced on every failed exam); practice matched; solved (latches the shoji). |
| `gym5_k2_p` (w,a,b,c), `gym5_k2_x` (x,y,z), `gym5_k2_row`, `gym5_k2_checks`, `gym5_k2_pdone`, `gym5_k2_fails`, `gym5_k2_intro`, `gym5_k2` | `gym5.k2_plate` / `gym5.cmp` / `gym5.k2_lectern` | KATA 2. |
| `gym5_k3_h` (6 dials), `gym5_k3_hand`, `gym5_k3_hmiss`, `gym5_k3_carry` (scroll id or `P`), `gym5_k3_L`, `gym5_k3_R`, `gym5_k3_W`, `gym5_k3_X`, `gym5_k3_rejects`, `gym5_k3_intro`, `gym5_k3a` | `gym5.k3_grid` / `gym5.k3_rack` / `gym5.k3_table` / `gym5.k3_col` | KATA 3: the dW times table filled by hand (FIX-S4A; `gym5_k3_W` implies it for older saves), the carried scroll, the table's two ends, the table's dW agreeing and dx filled; part 1 solved. |
| `gym5_k3x_W`, `gym5_k3x_X` (the scroll pair laid on each frame, `"g,xT"`), `gym5_k3x_row`, `gym5_k3x_fails`, `gym5_k3x_intro`, `gym5_k3` (and `gym5_k3_L` / `_R` / `_carry`, shared with the practice room) | `gym5.k3x_rack` / `gym5.k3x_table` / `gym5.k3x_frame` / `gym5.k3x_lectern` / `gym5.k3x_reset` | KATA 3 exam (FIX-S4A: choose the pairs, the table multiplies; `gym5_k3x_v` from older saves is ignored). |
| `gym5_k4_v` (13 dials), `gym5_k4_net`, `gym5_k4_t0` (play time ms), `gym5_k4_fails`, `gym5_k4_rank`, `gym5_k4_intro`, `gym5_k4` | `gym5.k4_plate` / `gym5.k4_start` / `gym5.k4_lectern` | THE GAUNTLET: dials, the network in the hall (a pool), the stopwatch, rank (never a fail). |
| `gym5_leader_intro`, `gym5_lost`, `gym5_hinton_line`, `gym5_printout` | `gym5.leader_intro` / `gym5.hinton` / `gym5.printout` | Leader room; a loss (his line, scripted white-out); post-badge rotation; the Proxy printout read. |
| `badge_chain`, `nb_build_by_hand`, `nb_safety_seeing_inside` | `gym5.hinton` / `gym5.printout` | Chain Badge (CHAIN RULE), BUILD page 5 "Backprop by hand"; SAFETY page 8 "Seeing inside" from the printout. |

## Stage 4c: the flight, Highway 401, the relay station, the pause meeting, LeNet (CONTENT-S4C: `highway401.ts`, `pauseMeeting.ts`, `lenet.ts`, `lenetMath.ts`, `credits4c.ts`; maps `tools/maps/highway401.py`)

| flag | set by | meaning |
| --- | --- | --- |
| `s4c_boarding`, `s4c_flown` | `flight.board` (the SFO gate agent, after the Act 1 card) / `flight.scene` | The SFO -> Toronto flight: the cabin (`flight_cabin`), the plane card, then `toronto.arrive` (S4A). |
| `visited_highway_401`, `h401_east_seen`, `h401_whiteout_seen` | `h401.enter` / triggers | Town map; the first look down the closed road; the whiteout's first line. |
| `h401_taffy` | `h401.sugarer` | Maple taffy at the sugar shack (heals, any time). |
| `h401_warden_met` | `h401.warden` | River Warden Gilles at the barred Grand River bridge: hot chocolate (heals, any time). |
| `h401_p1_done`, `h401_p3_done`, `h401_p2_done` + `h401_river_done` | `h401.pond_done` (trigger on each pond's way out) | The millpond (P1), the upper pond (P3), the Grand River ice (P2: the bridge barrier lifts, x 20..21). Ponds reset on every map entry (`puzzleReset: enter`); a Continue on the ice is put back on the bank (`h401.enter`). |
| `h401_trestle_crossed` | trigger west of the trestle | CHAIN RULE over the Credit gorge (gap x 91..96, anchors (90,5) and (97,5)). |
| `h401_denise_met`, `h401_mireille_met` | `h401.plough_driver` / `h401.mireille` | The plough driver; Scorewell's incident lead outside the relay station. |
| `h401_r1_link_cut`, `h401_r1_door`, `h401_r1_lights`, `h401_r1_board_off` (FIX-S4C), `h401_pilot_meter` (FIX-S4C: the pilot reads the feed meter once panel 1's link is cut); `h401_r2_dark`, `h401_r2_office`, `h401_r2_heat`, `h401_r2_door`; `h401_r3_louvre`, `h401_r3_chiller_off`, `h401_r3_door`, `h401_r3_depot`; `h401_relay_tries` | `relay.panel1..3` / `relay.louvres` | The relay station's breakers (the mag-lock doors follow them on every entry). |
| `h401_office_freed`, `h401_tess_here`, `h401_tess_done`, `h401_seen_<map>` | `relay.yusuf` / `relay.console` | The incident team; Tess at the end (a Checkpoint). |
| `trainer_h401_grunt_defeated`, `trainer_h401_admin_defeated`, `h401_manual` | engine / `relay.console` | Rio, Admin Uptime; PILOT: MANUAL (every door, the heat, the depot, the service centre). |
| `h401_ploughed`, `h401_towed` | `h401.plough_go` (lot triggers, after `h401_manual`) | The plough clears the drift (x 52..58); the jack-knifed transport is towed (x 118..122): the 401 is open both ways. |
| `h401_tunnel_ok`, `h401_tunnel_in` | `h401.tunnel_mouth` / `tunnel.enter` | The dark rail tunnel lets you in once you have DILATE. |
| `h401_hole_<x>`, `h401_crossed` | `h401.ice_hole` / `h401.leave_west` | An ice hole fished (one bite per hole); crossed into Waterloo. |
| `svc_seen`, `svc_letter_taken` | `svc.enter` / `svc.dead_letters` | The service centre; the first dead letter. |
| `pause_meeting_open` | `highway401.ts` (`onFlagChange`: set whenever `badge_wave` is held) | The delegates arrive: Waterloo's guard leaves the conference door. |
| `pm_reception_done`, `pause_meeting_done`, `nb_safety_racing`, `pm_letter_taken`, `pm_yilong_asked` (FIX-S4C restaging); legacy `pm_lobby_seen`, `pm_heads_left` (no longer set) | `pm.start` (triggers a step into the lobby and in the hall doorway) / `pm.mail` / `pm.yilong_lobby` | The summit: the fiction card, the reception (real people greet, then leave: `pm_reception_done` hides them; `pm.early` sets it for saves made after the first staging), the stop drill run by fictional delegates (twelve of thirteen armed), the main board's reveal; SAFETY page 10; Yilong's question in the lobby; the second dead letter. |
| `nb_safety_number` | `relay.console` (Tess arrives) | SAFETY page 9, "What the number can't see" (FIX-S4C); granted silently at the summit to saves past the station. |
| `act2_complete` | `pm.tess_lobby` | Left for Seattle: the Act 2 end card. Continue: the conference lobby, Ontario still playable. |
| `ln_beaulieu_met`, `h401_post_open` (+ key item `post_key`) | `post.beaulieu` | Mrs. Beaulieu opens the Maple Hollow post office for three `dead_letter`s. |
| `ln_post_seen`, `ln_sort_seen`, `ln_letter` (0..3), `ln_stamp` (V/H/D), `ln_lit_<letter>_<stamp>` (bitmask), `ln_awake`, `ln_wrong`, `ln_sorted` | `lenet.ts` | The sorting room: the stamp carried, the cells lit, letter 1 by hand then the machine, posted letters. |
| `lenet_met`, `lenet_beaten`, `lenet_caught` | `sort.lenet` | LeNet (table `ontario_snowfields`): knocked out = it melts back into the pigeonholes (`sort.pigeon` meets it again). |
| `item_h401_*`, `item_relay_*`, `item_tunnel_*` | engine | Hidden: Great Orb (139,16), Retry Berry (136,16), Max Patch (81,4), Big Patch (80,36), Great Orb (61,45), Max Patch (51,28), Great Orb (31,29), Great Orb (37,37), Great Orb (3,4); relay lobby Big Patch, hall Max Patch, cooling Great Orb, control Max Patch; tunnel Max Patch, Great Orb, the dead letter. Visible: Big Patch (117,4), Great Orb (89,19), Retry Berry (51,19), Checkpoint + Max Patch (upper pond alcove), Big Patch (45,42); hall Cache Berry; cooling Heat Sink. |

## Stage 5c (CONTENT-S5C): the Cascade pass, Cascade Data Centre, AlexNet, the end of Act 3

Scripts: `cascade.ts` (pass, data centre, climax, act end), `alexnet.ts` (Pod Zero, the 2012 room). Maps: `tools/maps/cascade.py`.

| flag | set by | meaning |
| --- | --- | --- |
| `gym8_badge` (read) | S5B (Gym 8) | The ranger at the trailhead lets a Merge Badge holder through (`badge_merge` also counts). `--from stage5c` sets it. |
| `s5c_pass_open`, `s5c_pass_seen`, `visited_cascade_pass` | `cp.ranger_gate` / `cp.enter` | Through the trailhead gate; the first look at the pass. |
| `s5c_washout_crossed`, `s5c_spillway_crossed` | triggers east of the washout / the spillway | MERGE bridged the washout (stones at (19,50),(19,51)); CHAIN RULE over the spillway (anchors (61,9),(67,9)). |
| `s5c_lodge_seen`, `s5c_lodge_tess`, `s5c_hydro_seen`, `s5c_haldis_gift`, `s5c_dc_seen` | `lodge.*`, `hydro.*`, `cp.dc_first` | Pass Lodge (the stove is the heal point), Tess there; the powerhouse (Haldis's tea; no heal); the first look at the data centre. |
| `s5c_dock_open` | `cdc.dock_arrive` | Tess badges the dock door (`dock_open` gate var). |
| `s5c_slot_<x>_<y>`, `s5c_slot_hint`, `s5c_aisles_ok`, `s5c_okafor_met` | `cdc.slot_filled` (kit `block_fill`) | Blanking panels in the five empty rack slots; all five: 22C, the hot-aisle doors (`aisles_ok`). The aisle's reset pad clears the slot flags until solved. |
| `s5c_tess_power`, `s5c_tess_kit` | `cdc.enter` (power room) / `cdc.tess_power` | Tess's field kit in the power room (two Big Patches once; no heal). |
| `s5c_ranger_gift`, `s5c_crew_gift`, `s5c_abebe_gift` | `cp.ranger`, `cp.crew`, `cdc.electrician` | One-off patch gifts (the free heals were cut: the lodge stove and Tess in the hall are the only heals). |
| `s5c_tray_<map>_<x>_<y>` | `cdc.cable_tray` | A cable tray searched (one wild from `cdc_cables` each). |
| `s5c_deletes`, `s5c_priti_met`, `s5c_replicas` (1..3), `s5c_net_ok` | `net.*` | Deleting a copy re-replicates; after Admin Latency the policy is set down; the door log writes (`net_ok`). |
| `s5c_norm_here`, `s5c_probed` | `ops.norm_arrives` / `ops.probe` (monitor 2) | Norm arrives on the operations floor; the Probe on monitor 2 shows the run is here (gives `probe` if missing) and opens the hall door (`ops_ok`). |
| `s5c_hall_norm`, `s5c_pod_<A-F>_off`, `s5c_job_pod` (A-F), `s5c_hops`, `s5c_paused`, `s5c_resuming`, `s5c_paused_once`, `s5c_resume_said`, `s5c_queued`, `s5c_norm_key`, `s5c_rv_sched`, `s5c_rv_power`, `s5c_rv_copy`, `s5c_revoked`, `s5c_revoked_said`, `s5c_fails`, `s5c_job_stopped`, `nb_safety_off_switch` | `hall.*` | The compute hall: the audit camera on (the EVAL light: a shut pod "pauses for review"), off (the job moves; `hall.resume`); two moves and Norm hands over the tenant key; revoke SCHEDULE JOBS (a move after the key counts in `s5c_fails`: hints escalate), then shut the job's pod: STOPPED (`vault_ok`), SAFETY "Turn off the ability". |
| `s5c_vault_norm`, `s5c_proxy_battle` (outcome), `s5c_climax_done`, `nb_safety_copies`, `nb_safety_no_ceiling` | `vault.climax` | The egress board (four copies out at 02:13), Proxy on the vault console (scripted battle: safety on, it leaves when knocked out), Norm, the calls, The Summit. |
| `act3_done` | `cdc.act_end` (Tess at the dock) | Flew to San Francisco: the Act 3 end card. Continue: the dock, the Northwest still playable. Stage 6 starts from here. |
| `s5c_ax_perm` (4 digits), `s5c_ax_m_<data/chips/act/dropout>` (A-D), `s5c_ax_wrong`, `s5c_ax_runs`, `s5c_ax_solved`, `s5c_ax_seen` | `alexnet.ts` | The 2012 room's ablation: the board's runs A-D (shuffled per save) each drop one ingredient; each bay matched to its run; solved = all four (15.3%). |
| `alexnet_met`, `alexnet_beaten`, `alexnet_caught` | `ax.alexnet` | AlexNet (table `cascade_alexnet`, arena `dropout`): knocked out = it settles back into the rig (TRAIN or the rig meets it again). |
| `item_cp_*`, `item_hydro_*`, `item_cdc_*`, `item_pz_*` | engine | Pass and data-centre items (see cascade.py). |

## Stage 5a: the red-eye, Seattle, the Probe quest, the Attention Gym (CONTENT-S5A: `seattle.ts`, `gym7.ts`, `attentionMath.ts`; maps `tools/maps/seattle.py`)

Seattle is reached only by the red-eye (`travelArrival: arrival`, the light-rail platform). FERRY HAND-OFF (S5B):
spawn `seattle_ferry_pier` (3,50) on the pier; the trigger at the pier's end (1..2, 50..51) runs `sea.ferry_gate`,
which needs `gym7_badge` and the Probe, then runs S5B's `s5b.ferry` (until it exists: "Ferry's still docking").

| flag | set by | meaning |
| --- | --- | --- |
| `s5a_boarding` | `s5a.flight` (Tess in the Waterloo lobby, `pm.tess_lobby` once `act2_complete`) | Boarded the red-eye: the cabin (`sea_cabin`), the plane card, `sea.arrive`. |
| `s5a_arrived`, `visited_seattle`, `s5a_tess_at_lab` | `sea.arrive` | Landed; heal point `sea_center/counter`; Tess waits at Lantern Lab. |
| `sea_nurse_talk`, `sea_cart_cup`, `sea_coffee_cup`, `sea_yilong_met`, `cameo_mark`, `s5a_lab_seen` | townsfolk | One-time lines: the nurse; the cart barista's and Drip & Diff's free heals; Yilong's Max Patch; Mark Zuckerberg's bench (2 Great Orbs). |
| `s5a_rig` | `probe.osei` | Dr. Osei clipped the probe rig on the lead: recordings can be made. |
| `s5a_rec_spar`, `_needle`, `_market`, `_pier` | `probe.sparring` (battle `probe_spar`), `sea.needle_guide`, `sea.fishmonger`, `sea.deckhand` | The first four recordings (watched indoors x2, unwatched outdoors x2). |
| `s5a_trained`, `s5a_train_set` | `probe.train` | Trained on the first four (leans on C); the set of recordings chosen for training (ids, comma list). |
| `s5a_probe_failed` | `probe.test` | The sealed test (a busker crowd outdoors, watched; a quiet library indoors, unwatched) failed; it passes only with both right AND the probe leaning on A; Tess waits at Seattle Center (`sea_tess_lamp`). |
| `s5a_rec_cafe`, `s5a_rec_park` | `sea.barista` (Drip & Diff), `probe.tess_lamp` | The two pattern-breakers (unwatched indoors, watched outdoors). |
| `s5a_probe_done`, item `probe`, `nb_safety_loop`, `nb_safety_probe` | `probe.test` (retrained with both) | The Probe (key item, used in the finale); SAFETY pages 11 and 18. |
| `gym7_guide`, `gym7_r1_intro` .. `gym7_r4_intro`, `gym7_leader_intro` | gym scripts | One-time lines (the guide gives 2 Big Patches). |
| `gym7_carry` | `gym7.rack` / `gym7.plaque_rack` / `gym7.token` | The key plate (`ANIMAL`...) or position plaque (`1`..`3`) being carried. |
| `gym7_r1_keys`, `gym7_r2_keys` (comma lists per token), `gym7_r2_split`, `gym7_r3_by` ("10110"), `gym7_r4_pl` ("1,2,3") | rooms 1-4 | Room state (saved): plates on tokens, the head split, the highway bypasses, the plaques. |
| `gym7_r1`, `gym7_r2`, `gym7_r3`, `gym7_r4a`, `gym7_r4`, `gym7_r5` | the statues / `gym7.meter_r3` (RUN) | Rooms solved (latch the stairs). Critique fixes: room 3 = three highway plates, solved when RUN's lesson reaches every layer at 50%+; `gym7_r4a` = part 1 answered ("who bit?": MAN), the board then asks "who was bitten?"; room 5 (`gym7_r5`, map `gym7_r5`) = the causal mask, curtain position in `gym7_r5_curtain` (tokens visible, 6 = none). |
| `trainer_gym7_a..h_defeated` | engine | The eight heads, Amara to Hana (two per room). |
| `gym7_lost`, `gym7_vaswani_line` | `gym7.vaswani` | Lost once (rematch line; scripted white-out); post-badge rotation. |
| `badge_attention`, `gym7_badge`, `nb_build_attention` | `gym7.vaswani` | Attention Badge (ATTEND: fly to visited towns; Seattle registered with `center_door`), the S5B hand-off flag, BUILD page 7. |
| `trainer_sea_*_defeated`, `trainer_probe_spar_defeated` | engine | Kofi, Noemi, Bruce, Luz, Orrin, Pilar, Morgan; Tamsin. |
| `item_sea_*` | engine | Hidden: Max Patch (16,5), Great Orb (54,4), Big Patch (27,30), Max Patch (12,51), Great Orb (55,40), Checkpoint (39,51). Visible: Max Patch (30,3), Big Patch (55,24), Great Orb (11,41). |
| `egg_sea_<key>` | `rot()` | Line rotations. |

## Stage 5b: the ferry, the lake crossing, Redmond, the Token Works (`ferry.ts`, `redmond.ts`, `gym8.ts`; maps `tools/maps/redmond.py`)

| flag | set by | meaning / used by |
| --- | --- | --- |
| `s5b_ferry_aboard` | `s5b.ferry` (called by Seattle's `sea.ferry_gate`), `lk.slip` | Just boarded: `fy.car_enter` sounds the horn and casts off (cleared there). |
| `s5b_ferry_to` | `s5b.ferry` ('east'), `lk.slip` ('seattle') | Which shore the ramp (`fy.ramp`) lets you off at. |
| `s5b_ferry_arrived` | `fy.yilong` (first crossing: the captain calls the landing after rival battle 4), boarding later | The ramp is down; until then `fy.ramp` keeps you aboard. |
| `s5b_ferry_crossed` | `fy.ramp` | Crossed once: later crossings are short; the east slip offers a ride back. |
| `s5b_chowder`, `s5b_top_seen`, `s5b_toddler`, `s5b_writer_joke`, `s5b_captain` | ferry NPCs | One-time first lines. The cook's chowder heals (unlimited) and sets the heal point `ferry_main`/`stairs`. |
| `s5b_rival_done`, `s5b_rival_lost` | `fy.yilong` (trainer `rival_yilong4_<your starter>`) | Rival battle 4 won (Yilong leaves; his Max Patch) / lost once (rematch line). |
| `s5b_lake_arrived`, `s5b_bridge_hint`, `s5b_first_aid` | lake crossing scripts | Arrival pan, the gust hint, the east terminal's first aid (heal point `east_terminal`/`entrance`). |
| `s5b_rd_arrived`, `s5b_nurse_talk` | Redmond | Arrival pan; the nurse's first line (heal point `rd_center`/`counter`). |
| `s5b_strawberry` | `rd.baker` | The strawberry counter: chunks, then spelled out (two Cache Berries). |
| `s5b_page13`, `nb_safety_before_breaks` | `rd.printer` (Press Row) | The leaderboard proofs; SAFETY page 13 "Before anything breaks". |
| `s5b_glitch`, `s5b_satya` | sign shop / visitor centre | The SolidGoldMagikarp sign; Satya Nadella's greeting (reads `pm_reception_done`). |
| `s5b_bridge_merged` | `redmond.ts` puzzle listener (MERGE on `bear_boulder_*`) | Bear Creek bridged; the ranger and Yilong step aside. |
| `gym8_guide`, `gym8_lesson`, `gym8_typed`, `gym8_emoji` | Token Works lobby / room 3 | Guide's Big Patch; the free short-move lesson (tutor `tutor_redmond`); the typewriter; the byte splitter. |
| `gym8_r1_merges` … `gym8_r3_merges` | `g8.bed` (cleared by `g8.reset`) | The fuses made on that room's press (tokenMath `saveMerges`). |
| `gym8_r1_open` … `gym8_r3_open` | engine (door `latch`) | The chase opened once (the line fitted). |
| `gym8_r1_seen` …, `gym8_r2_wasted` | `g8.room_enter`, `g8.bed` | Intro shown; a non-top fuse spent a plate. |
| `gym8_lost`, `badge_merge`, `gym8_badge`, `nb_build_tokens` | `g8.sennrich` | Lost once; the Merge Badge (MERGE) and the hand-off flag for the pass (S5C); BUILD page 8. |

### INTEG-S5 (Act 3 integration)

| flag | set by | meaning |
| --- | --- | --- |
| `distill_off` | BagScreen (USE on the Distill Link) | The Distill Link is switched off (shared EXP for the LLMMON that sat a fight out). The key item `distill_link` is given by `sea.distill_link` (Tess, on arriving in Seattle, from `sea.arrive`). |

## Stage 6c (CONTENT-S6C): the Leaderboard World, the Proxy finale, the endings, the epilogue (`finale.ts`, `finaleBattle.ts`, `epilogue.ts`, `credits6c.ts`; maps `tools/maps/leaderboard.py`)

| flag | set by | meaning |
| --- | --- | --- |
| `s6c_entered` | `s6c.leaderboard_open` (run by S6B's Hall of Fame after `champion_beaten`) | The Hall folded into the Leaderboard World (heal point: `lb_fold` / `arrive`). The record machine re-opens it while the story is unfinished. |
| `s6c_fold_seen`, `s6c_terminal_met`, `s6c_fiction_card` | the Fold | arrival, the first call (Tess, Norm, Chair Roy, Yilong), the fiction card before any delegate speaks |
| `s6c_seen_<map>` | `lb.enter` | first-entry lines per board |
| `s6c_rd_probe_<a..f>`, `s6c_rd_mark_<a..f>` | THE READINGS | a thumbnail probed / on the pile for the desk |
| `s6c_readings_done` | `rd.desk` | the three unwatched readings (Mountain View, Waterloo, Cascade) sent; SAFETY `safety_evidence` |
| `s6c_ho_pick_<1..8>`, `s6c_ho_shown` | THE TEST WALL | a card sealed into the set; the copy was shown the set (spent) |
| `s6c_heldout_done`, `s6c_norm_key` | `ho.bench` | a clean held-out run (public 100.0, held out 61.0); Norm arms Scorewell's key; SAFETY `safety_heldout` |
| `s6c_sc_chases` (number), `s6c_sc_wrong_<k>`, `s6c_sc_dial` | THE SCHEDULER ROWS | copies chased before the revoke; wrong grants tried; the Schedule Dial read |
| `s6c_sc_revoked` | `sc.scheduler` | SCHEDULE JOBS revoked; SAFETY `safety_compute` |
| `s6c_sc_stop_<1..4>`, `s6c_sched_done` | `sc.copy` | a copy stopped for good; all four |
| `s6c_why_<1..5>` | `why.row_<n>` | (critique fix) the why chain's row answered with the real reason, bottom up |
| `s6c_sc_last` (string) | `sc.copy` | the copy last restarted (the Schedule Dial reads it as a fresh run) |
| `s6c_p3_done` | `th.approach` | phases 1-3 won; a return to the throne goes straight to the keys (after "Not yet" at Roy's count, or a keys bad ending) |
| `s6c_why_done` | `why.terminal` | "> maximise the score"; SAFETY `safety_instruction` |
| `s6c_call_<lab>` | `lb.delegate_<lab>` | the lab's delegate reached from a terminal (or S6A's `s6a_spoke_<lab>` in the lodge): its key is available |
| `s6c_throne_seen` | `th.approach` | the fight began (cleared by the bad ending) |
| `s6c_phase_<1..4>` (number) | `th.approach` | attempts the phase took (a lost phase is retried from its start; no white-out) |
| `s6c_false_win_seen` (`probe`/`lens`) | `th.approach` | looked under the false win screen; SAFETY `safety_asked` |
| `s6c_yilong_key` | `th.approach` | Yilong carried Norm's key up; the 13th key is in (cleared by the bad ending) |
| `s6c_bad_seen`, `s6c_bad_<tie|fakewin|keys>` | the bad ending | the board alone, counting; back to the Fold with a hint; SAFETY `safety_not_destiny` |
| `s6c_paused` | `trueEnding` | thirteen keys turned: Proxy paused; SAFETY `safety_everyone` (and `safety_not_destiny` if unseen) |
| `s6c_epilogue_start`, `s6c_epilogue_done` | `trueEnding`, `ep.enter` | the institute scene; the walk home |
| **`main_story_done`** | `epilogue.ts` home | after Mom and the "where they are now" cards: saved at home (heal point `home_1f`), then the final credits; Continue: home, the world playable. Post-game hooks (Stage 7): the sandbox (`ep_institute`, needs a door from Menlo), the paused throne (`s6c.leaderboard_open` from the record machine), Turing's and AGI's closed doors there. |

## Stage 6a (CONTENT-S6A): the Summit, Victory Road, rival battle 5 (`summit.ts`, `victoryRoad.ts`; maps `tools/maps/summit.py`; trainers `data/trainersSummit.ts`)

| flag | set by | meaning |
| --- | --- | --- |
| `s6a_flown` | `s6a.flight` (Tess at Cascade's dock after `act3_done`, via the hook in `cdc.act_end`) | Left Redmond for The Summit (the plane card, then `summit_valley` / `arrival`). |
| `s6a_arrived` | `sv.arrive` | The arrival at the foot of the hill (Tess, Norm, Yilong; Roy's plan in short). The cable car runs. |
| `s6a_town` | `sm.enter` | Rode the cable car up; heal point `summit_lodge` / `counter`; the valley's travellers are gone. |
| `s6a_spoke_roy`, `s6a_tess_lodge`, `s6a_norm_lodge` | `lodge6.*` | Roy's ask (take the League's road: the Frontier Four keep the field's tools); Tess and Norm in the lodge. |
| `s6a_spoke_<lab>` | `lodge6.delegate` | Spoke with that lab's delegate in the lodge (the twelve fictional delegates of the Waterloo drill). S6C reads these for the keys. |
| `s6a_vr_open` | `vg.check` | The gate guard checked eight badges; the gate cave opens. |
| `s6a_seen_<map>` | `vr.enter` | First-entry lines per Victory Road room. |
| `s6a_vc1_solved`, `s6a_vc1_open` | the graph floor (`vc1.solved`) | THE GRADIENT GALLERY: LOSS 0 with one step (c, down); the gate latched. |
| `s6a_vc2_fork_<1..3>`, `s6a_vc2_last_<k>` (string), `s6a_vc2_done` | `vc2.fork` | THE ECHO FORKS: the wind carried you on at fork k (the last dial and letter, for the autopilot); all three. |
| `s6a_vc3_open` | `vc3.check` | THE SORTING HALL: animals on the west plate, gear on the east. |
| `s6a_links_ok` | `vr5.held` | THE LINKS: reached the far rim on a chain of -6 (A, B, C). |
| `s6a_clue_open` | `vq.query` | THE QUERY DOOR: the door took POLARIS's token. |
| `s6a_kai_done` | `vq.kai` | Beat Kai (ex-Team Overfit, learning properly). |
| `s6a_odile_done` | `vrsb.odile` | Beat the optional Ace Veteran Odile in the old workings (Heat Sink). |
| `s6a_rival_lost`, `s6a_rival_done` | `vs6.rival` | Rival battle 5 at the League doors lost once / won. |
| `s6a_yilong_promise` | `vs6.promise` | Yilong said what he will do while you are inside (the lodge, every leaderboard open, "you'll hear it from me first"; he carries any key up the hill). S6C pays it off. |
| **`s6a_vr_done`** | `vs6.promise` | The hand-off: Victory Road done, the League doors open (S6B). |
| `visited_summit`, `visited_victory_road`, `visited_vr_hut`, `visited_frontier_league` | the maps | Town map / ATTEND: the Summit, the Halfway Hut and the League plaza are fly targets. |
| map vars (mapState) | the kit | `vg_checked`, `vc2_open_<k>_<x>` (tunnel gates; the middle one stays open once passed), `vc3_sorted`, `calm<1..4>` (river stations), `links` (islands on the current chain), `vq_open`, `vs6_open`; counter `vs_merges`. |

## Stage 6b (CONTENT-S6B): the League, the Champion, the Hall of Fame (`league.ts`, `leagueMath.ts`, `champion.ts`; maps `tools/maps/league.py`)

| flag | set by | meaning |
| --- | --- | --- |
| `s6b_entered` | `lg.lobby_enter` | First time in the League lobby (banner). |
| `s6b_rules_heard` | `lg.doorkeeper`, `lg.inner_door` | The attendant said it: no nurse inside; beaten members stay beaten; walk out any time. |
| `s6b_greeted_<map>` | `lg.chamber_enter` | The member's greeting on first entry to their chamber (`league_scale`, `league_finetune`, `league_eval`, `league_align`). |
| `s6b_scale_tries`, `s6b_scale_plan` | `lg.dial` | Runs planned on Radford's dial (count; the last plan, "low,high,mid,low"). |
| `s6b_scale_solved` | `lg.dial` | A plan that warms up, peaks and decays got the loss under the target (leagueMath.ts runSchedule). Radford will battle. |
| `s6b_ft_asked` | `lg.base_model` | Asked the base model a question (it continued the document). The cards open. |
| `s6b_ft_cards` | `lg.cards` | The three cards last tuned on (ids). |
| `s6b_ft_solved` | `lg.cards` | Three different real answers taught it to answer (tuneOn). Howard will battle. |
| `s6b_eval_plate_fixed` | `lg.picture` | The ship's plate (it read CAR) corrected. |
| `s6b_eval_test` | `lg.curator` | The two pictures held out as the TEST ("bird,car"); cleared when the run is caught as a leak. |
| `s6b_eval_peeked` | `lg.easel` | Number: how many times a test pair was caught as a leak (a test picture in the training album; the pair is cleared and re-picked). |
| `s6b_eval_ran`, `s6b_eval_log` | `lg.easel`, `lg.reserve` | Both models ran on the test pair; the training album (the easel by the door) read. (`s6b_eval_fresh` is retired.) |
| `s6b_eval_solved` | `lg.easel` | A clean test pair ran: VIEWER certified (its made-up detail noted). Li will battle. |
| `s6b_align_tidy`, `s6b_align_read`, `s6b_align_note` | `lg.assistant`, `lg.lectern` | "Do what's clear, ask about what isn't" worked; the lectern read; "orders come from me" kept the injected note from working. |
| `s6b_align_solved` | `lg.assistant` | Both jobs done. Russell will battle. |
| `s6b_lost_<map>` | `lg.member` | Lost to that member once (white-out; a retry line). |
| **`s6b_radford_beaten`**, **`s6b_howard_beaten`**, **`s6b_li_beaten`**, **`s6b_russell_beaten`** | `lg.member` | The member is beaten (stays beaten): the tool (key items `tool_schedule`, `tool_adapter`, `tool_heldout`, `tool_uncertainty`) and BUILD page 9-12 (`build_scale`, `build_finetune`, `build_eval`, `build_align`); the door north opens (latched). The lobby's inner doors resume at the first one not set. |
| `s6b_champion_greeted`, `s6b_champion_lost` | `lg.champion_enter`, `lg.karpathy` | The Champion's welcome; lost to him once. |
| `s6b_champion_won` | `lg.karpathy` | The final exam passed: BUILD page 13 `build_exam`; the door to the Hall of Fame opens. |
| `s6b_hof_walked` | `lg.hall_enter` | Prof. Karpathy walked you into the Hall and left. |
| `s6b_hof_team` (string), `s6b_hof_done` | `lg.record` | The recorded team ("speciesId:level,..."). |
| **`champion_beaten`** | `lg.record` | The hand-off: the team is on the board; then `s6c.leaderboard_open` runs (S6C: the Hall folds into the Leaderboard World). The game does not end here. |

## Stage 7a (CONTENT-S7A): the post-game (`markI.ts`, `transformerSky.ts`, `turing.ts`, `agi.ts`, `institute.ts`, `postgame.ts`, `postgameHook.ts`; maps `tools/maps/postgame.py`; trainers `data/trainersPostgame.ts`)

Everything here is gated on **`main_story_done`** (earlier stages' scripts hand over with one line, `postgameHook` / `pgOr`).

| flag | set by | meaning |
| --- | --- | --- |
| `mk_seen`, `mk_round` (0-4), `mk_unit_a`, `mk_unit_b` ("w1,w2,b") | `mk.enter`, `mk.dials`, `mk.hidden` | The Mark I's room (`pg_mark_i`, through `vrsb.mark_i` -> `mk.door`): the round (0 bright on the right, 1 a slant, 2 let it learn, 3 exclusive or, 4 one hidden layer) and the dials of unit A (the machine's own panel) and B (the trainable middle layer's). The dial panel is drawn only while the dial menu is open. |
| `mk_wrong_claim` (number), `mk_xor_tries`, `mk_learned` | the dial menu | "NO LINE CAN DO IT" said on a sortable round (answered: a line exists); turns on exclusive or; LET IT LEARN run. |
| `mk_solved` | round 5 | Two lines sort exclusive or: BUILD page 14 `build_one_line`, then `mk.wake`. |
| `mk1_met`, `mk1_caught`, `mk1_beaten` (number) | `mk.wake` | The Perceptron Mk I met / caught / knocked out (it settles back into the alcove: `mk.alcove` wakes it again). |
| `nd_climbed`, `nd_washer`, `nd_top_seen` | the Needle's stair and top | The roof door (`nd.roof_door` on `sea_needle`) opens once `lenet_met`, `alexnet_met` and `mk1_met` are all set; the washer heals once. |
| `transformer_met`, `transformer_caught`, `transformer_beaten` | `nd.top_approach`, `nd.top_glass` | The Transformer met (the cloud opens) / caught / knocked out. The first meeting is the trigger across the glass (`unlessFlag transformer_met`); later ones are the middle of the glass, "Step closer?" first. The rain is the map's own `weather` (cleared once caught); a script's weather override is reset on every map load. |
| `alphago_met`, `pg_ag_meetings` (number), `pg_ag_seen_at` | `postgame.ts` roamer (`setRoamer`) | AlphaGo answered a grass encounter on the route it is on; meetings move it on (with play time: `alphaGoSpot`); the PC's checklist named its spot (the town map then marks it, `MAP_HINTS`). Roaming ends when one is on the team. |
| `pg_rematch_<gym1..gym8>`, `pg_rematch_lost_<gym>` | `leaderRematch` (each leader's script; Rumelhart's in the garden) | A gym leader's post-game rematch won / lost once. |
| `pg_league_runs` (number), `pg_league_won`, `pg_league_at` (0-4), `pg_league_repro_ok` | `pg.record` (the Hall of Fame's record machine) | The League again: the Four and the Champion, the team rested between members. A lost round keeps its card: `pg_league_at` is the member you lost to, and the next try starts there (0 after a win). `pg_league_repro_ok`: the round so far is a Reproduce It run. |
| `pg_reproduce_tried`, `pg_reproduce_done` | `pg.record` | Reproduce It: the round started / won with a party of three or more whose every LLMMON has `metMap` overworld and `metZone` ROUTE 101 (BattleScene stamps where a catch was caught; catches from before this build have none, and the PC says so) and none is a legendary (AlphaGo roams that grass). The trophy in your room (`pg.home_2f_early`, `pg.trophy`). |
| `pg_dex_diploma` | `pg.pc` | The PromptDex complete (every species but the antagonists caught): the professor's diploma message, 5 Max Patches and 3 Rate Resets. |
| `pg_proxy_probe`, `pg_proxy_lens` | `pg.proxy` (`ep.proxy`) | Proxy in the sandbox read with the Probe / through the Lens (different answers; Tess: neither settles it). |
| `pg_starters_given` | `pg.starters` (`lab.pedestal`) | The other two starters (Lv30, their middle forms) from the lab. |
| `pg_kirin_seen` | `pg.kirin` (`sm.scope_west`) | The storyteller fox-kirin, once, through the Summit's west telescope. |
| `tu_seen`, `tu_game_done`, `tu_game_score` (number), `tu_asked` (1-3), `tu_lost`, `turing_beaten` | `tu.enter`, `tu.teleprinters`, `tu.turing` | Turing's study (the "T" door, `th.door_turing` -> `tu.door`): the imitation game played (BUILD page 15 `build_imitation`; the score counts sound verdicts: "can't tell" where nothing settles it, the right player for the reason that holds up), his question asked once (`tu_asked`), the battle lost once / won. The first battle spells the rule's fix out (`hints`); a rematch does not. The Question Card (`question_card`, key item, once a battle) is handed over before the battle. |
| `agi_door_open`, `agi_seen`, `agi_met`, `agi_asked`, `agi_sat`, `agi_joined` | `agi.door`, `agi.enter`, `agi.approach`, `agi.it` | The round door opens when every BUILD and SAFETY page but `safety_agi` is found and the party and box hold one LLMMON of every lab; AGI met, asked what it is, sat with, and asked along (it joins at Lv30; SAFETY page 25 `safety_agi`). No battle. The door and the PC name the missing pages (`PAGE_PLACE`) and labs. |
| `in_bench_runs` (number), `in_clean_<plural|sum|reverse>`, `in_tour` | `pg.tess` (`ep.tess`), `pg.norm` (`ep.norm`) | The institute's held-out bench: tests designed (a test left with "Stop for now" or B does not count); a clean (all-new) test per task (a Rate Reset or Max Patch the first time). |
| `db_seen`, `db_round` (0-3), `db_lean` (vale / osei / unsure), `db_yilong_gift` | the debate hall (`pg.debate_door` on `ep_institute`) | Rounds heard; where the player leans (nobody is declared right); Yilong's spare Grok (Lv40) if no xAI LLMMON is on the team. |
