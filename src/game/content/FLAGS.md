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
| `bc_stress_ball` | `soma.recruiter` | Met Recruiter Juno of Benchmark Corp (SoMa south square, by the billboard) and got the flavour stress ball (no item). Next talk: the parade-balloon mascot line. |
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
| `gym1_r1_solved`, `gym1_r2_solved`, `gym1_r3_solved` | engine (graph `solveFlag`) | A room's graph has read 0 at least once. |
| `gym1_r1_open`, `gym1_r2_open`, `gym1_r3_open` | engine (door `latch` flag) | The room's exit gate is latched open (survives the room's reset pad and reloads). |
| `trainer_gym1_a/b/c_defeated` | engine | Linnea (room 1), Paul (room 2), Ronald (room 3) beaten; their scripts then give the room hint. |
| `gym1_lost_once` | `gym1.rumelhart` | You lost to Rumelhart once (his kind line, then a normal white-out; the request uses `safety` so the line comes first). Changes his opening line. |
| `badge_gradient`, `nb_build_gradients` | `gym1.rumelhart` (giveBadge / unlockPage) | Gradient Badge (BACKPROP) and BUILD page 1. Changes SoMa lines (gym sign, girl, woman, techie), opens the station gate, Yilong's badge line. |
| `gym1_yard` | `gym1.rumelhart` (set after the badge, cleared after the lesson) | The BACKPROP lesson in `gym1_yard` is pending: Rumelhart stands in the garden (hidden in the hall meanwhile). |
| `gym1_backprop_done` | `gym1.hopped` (trigger on the terrace above the garden ledge) | You hopped UP the ledge; Rumelhart clipped a Checkpoint on a LLMMON you chose (or put it in the bag). |
| `gym1_rum_line` | `gym1.rumelhart` | Rotates his post-badge lines. |
| `yilong_badge_line` | `soma.yilong` | Yilong's one-time "beat the gym an hour ago, obviously" line. |
| `item_soma_ledge_orb`, `item_route_ledge_patch`, `item_route_ledge_firewall` | engine (items) | BACKPROP pockets: SoMa station lane (38,28), Route 101 west (14,40) and east (32,40). |
| `cal_crossing_seen` | `cal.crossing` (trigger row 37) | The level-crossing cutscene (bells, booms, the 9:41 express) has played. |
| `trainer_caltrain_1..8_defeated` | engine | Route trainers; their scripts teach one battle basic each. |
| `item_cal_terrace_orb`, `item_cal_hidden_patch`, `item_cal_prompt_orbs`, `item_cal_hidden_debugger`, `item_cal_patch` | engine (items) | Caltrain Line items (terrace Great Orbs behind a ledge, two hidden). |
| `cal_rested` | `cal.bench` | Rested on the Bayshore Halt bench (free heal, any number of times). |
| `trainer_overfit_grunt_1_defeated`, `trainer_overfit_grunt_2_defeated` | engine | The first two Team Overfit agents (Kai, Bree). |
| `cal_overfit_done`, `nb_safety_speeding_up` | `cal.overfit` | Both agents beaten; they ran south; SAFETY page 3 "Speeding itself up". |
| `cal_end_card` | `cal.south_gate` (trigger at the Menlo Park gate, row 105) | The Stage 2a end card rolled ("The line to Menlo Park opens in the next build"); the gatekeepers step aside. CONTENT-S2B: set `END_CARD_AT_GATE = False` in `tools/maps/caltrain.py` once Menlo Park owns the end card. |
| `egg_cal_<key>` | caltrain.ts `rotate()` | Line rotation counters (guard, train, ticket, platform, signal, elder, vc, barista, kid). |

The old SoMa end-card trigger (row 12, `soma.end`) is gone; `heard_road_closed` / `saw_end_sign` are still set by the north guard and sign, and `saw_end_card` is no longer set by new games.
