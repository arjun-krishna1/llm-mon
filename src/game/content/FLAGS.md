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

