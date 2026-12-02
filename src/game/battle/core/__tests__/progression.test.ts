// Level curve / pacing lock (FIX-S2). A typical player - the starter plus two catches, every
// trainer fought once in story order, a few wild battles where the path crosses grass, no
// deliberate grinding - must win every fight on the first try at least 85% of the time and
// reach each town inside the STORY_BIBLE §9 / BUILD_PLAN level band, with each of the three
// starters. Later stages append their fights to STORY so pacing can't break silently.
// Report: npx vitest run progression --silent=false

import { describe, expect, it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { STARTER_IDS } from '../../../data/index.ts'
import { median, playProgression, replayFight, type Step } from './progression.ts'
import { finaleWholeFight } from './finaleSim.ts'
import type { PlayerPolicy } from './gauntlet.ts'

const RUNS = 60
/** Legendary encounters (fight ids as the report names them): a band instead of the 85% floor. */
const LEGENDARY = new Set(['wild ontario_snowfields', 'wild cascade_alexnet'])
/**
 * INTEG-S5: the Act 3 dungeon admins (Latency at the network core, Margin at the vault) end the act's dungeon: harder
 * than a route trainer, easier than a leader. The typical player's own first try (even lead, no replay) lands in
 * 75-90%; the gate allows 60 runs' noise (about +-7 points). Seed 101: Latency 85 / 77 / 80, Margin 93 / 80 / 87 for
 * Claude / GPT / GLM, with the lodge and Tess in the hall the only free heals.
 */
const ADMINS = new Set(['cd_admin_a', 'cd_admin_b'])
/**
 * Act 2+ leaders and leader-class fights (docs/BATTLE_API.md "Leader balance (Act 2+)"). Not held to the
 * typical player's 85% floor: each is replayed at the real no-grind arrival party (the probe below) and must
 * be won 70-90% first try by a sensible player, under 35% by one who ignores the arena rule (`rule`: the
 * fight has one) and under 50% by a careless one. `allow`: a documented per-starter exception.
 */
export const LEADERS: Record<string, { rule: boolean; allow?: Record<string, { maxSensible?: number; maxCareless?: number }> }> = {
  // No arena rule. INTEG-S4: the per-starter exception for Claude is gone (the Claude line was trimmed: Sonnet no
  // longer learns the Knowledge Transfer drain, Extended Thinking's Sp. Atk raise is 10%); his teams per starter
  // in data/trainers.ts YILONG3.
  'rival_yilong3_*': { rule: false },
  // Hinton (cross_entropy). INTEG-S4: no exception (Claude's 93-95% came from the drain; now in band with GPT and GLM).
  gym5_leader: { rule: true },
  // van den Oord (receptive_field, his side x1.1 / x3.5 / x5). Sensible = keep your type going; when three of his
  // cells are lit, a quiet turn (a buffing status move, else a patch, else a switch) breaks his field (gauntlet.ts
  // fieldPlay). INTEG-S4: his team is at the real arrival (starter Lv42-43: ace 42) and the starters were evened
  // (GPT 5.5 xhigh bulkier and faster, Claude Opus trimmed), so no exception and the spam gate applies.
  gym6_leader: { rule: true },
  // Vaswani (attention + copy_best_move, CONTENT-S5A). Sensible = mix your good moves so his heads' focus stays
  // spread (gauntlet.ts attentiveMove: damage over the x0.75-x1.5 his reply would get); spam repeats one move.
  gym7_leader: { rule: true },
  // Rival 4 (CONTENT-S5B, the ferry's top deck; no arena rule): levels per starter in data/trainers.ts YILONG4.
  'rival_yilong4_*': { rule: false },
  // Rival 5 (CONTENT-S6A, the League doors; no arena rule): Yilong at his best, five LLMMON with Grok Heavy Lv61 (INTEG-S6:
  // at the real arrival, starter 60-61), levels per starter in data/trainersSummit.ts YILONG5.
  'rival_yilong5_*': { rule: false },
  // Sennrich (token_budget, reserve + fizzle: his reply is typeset first; a move whose name does not fit what is left
  // fails). Sensible = the best move that fits (gauntlet.ts fittingMove); spam = the long signature every turn.
  gym8_leader: { rule: true },
  // CONTENT-S6B, the League (docs/BATTLE_API.md "The League"): no healing between members (the typical player patches up
  // from the bag; the probe below replays each fight at the party as it walks in). Radford (lr_schedule): sensible = the
  // biggest step that fits this turn of his run; spam = the biggest move, overshooting in the warm-up and the decay.
  // Howard (fine_tune + base_model): sensible = a strong move he never tuned on; spam = the strongest, which he tuned on.
  // Li (temperature: hot 1.6, cold = greedy: her move shown, a repeat braced): sensible = dial cold, no repeats; spam =
  // dial cold (gauntlet.ts turns it for every policy that reads the chart), one move over and over. Russell (injection):
  // sensible = switch out an LLMMON with a note in its context; spam = never. The Champion (exam): each question's rule.
  league_radford: { rule: true },
  league_howard: { rule: true },
  league_li: { rule: true },
  league_russell: { rule: true },
  champion_karpathy: { rule: true },
}

export const STORY: Step[] = [
  // ── the slice: Hayes Valley → Route 101 → SoMa Node
  { kind: 'items', bag: { patch: 1 } }, // the moving box
  { kind: 'tutorial' },
  { kind: 'items', bag: { prompt_orb: 5, patch: 2 } }, // the professor (FIX-CHAIN: two Patches, and how to use them)
  { kind: 'wild', table: 'route_101', n: 2 },
  { kind: 'catch', species: 'gemma_4', level: 3 },
  { kind: 'items', bag: { patch: 2 } }, // the ground and hidden Patches
  { kind: 'heal' }, // the hiker
  { kind: 'trainer', id: 'route_101_a' },
  { kind: 'heal' }, // FIX-CHAIN: the angler by the pond rests your team (as often as you like)
  { kind: 'wild', table: 'route_101_north', n: 1 }, // the Prompt Orb in the north grass, then Tiana's line
  { kind: 'trainer', id: 'route_101_b' },
  { kind: 'trainer', id: 'rival_yilong_*', heal: true }, // he heals your team first
  { kind: 'arrive', at: 'SoMa Node', band: [8, 10] },
  { kind: 'heal' },
  { kind: 'healpoint', near: true }, // from here on a Model Center, the gym door or a bench is close
  { kind: 'items', bag: { patch: 2 } }, // the Token Mart
  { kind: 'lead', policy: 'even' },
  // ── Stage 2a: back to the north grass for a second catch, then the Gradient Gym
  { kind: 'wild', table: 'route_101_north', n: 2 },
  { kind: 'catch', species: 'sigmoid', level: 8 },
  { kind: 'heal' },
  { kind: 'arrive', at: 'Gradient Gym', band: [10, 11] },
  { kind: 'items', bag: { big_patch: 1 } }, // the gym guide
  { kind: 'trainer', id: 'gym1_a' },
  { kind: 'trainer', id: 'gym1_b' },
  { kind: 'heal' }, // walk out between rooms
  { kind: 'trainer', id: 'gym1_c' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym1_leader' },
  { kind: 'arrive', at: 'Caltrain Line', band: [12, 14] },
  { kind: 'heal' },
  { kind: 'items', bag: { patch: 4 } }, // prize money buys a few Patches for the line
  { kind: 'trainer', id: 'caltrain_1' },
  { kind: 'wild', table: 'caltrain_line', n: 1 },
  { kind: 'catch', species: 'llama_scout', level: 12, box: 'gemma_4' },
  { kind: 'trainer', id: 'caltrain_2' },
  { kind: 'trainer', id: 'caltrain_3' },
  { kind: 'wild', table: 'caltrain_trackside', n: 1 },
  { kind: 'trainer', id: 'caltrain_4' }, // the sidings pocket (optional, fought by a typical player)
  { kind: 'trainer', id: 'caltrain_5' },
  { kind: 'heal' }, // the Bayshore Halt bench
  { kind: 'items', bag: { patch: 1 } }, // a hidden Patch
  { kind: 'wild', table: 'caltrain_ledges', n: 1 },
  { kind: 'trainer', id: 'caltrain_8' },
  { kind: 'arrive', at: 'Team Overfit', band: [13, 15] },
  { kind: 'trainer', id: 'overfit_grunt_1' }, // Kai, "Hound v1.1"
  { kind: 'heal' }, // back to the halt bench before the yard
  // ── the Scorewell rail yard (dungeon): Lin, Kai's retrained "Hound v1.4", Sol, Bree, Admin Tally
  { kind: 'trainer', id: 'overfit_yard_1' },
  { kind: 'trainer', id: 'overfit_kai2_*' },
  { kind: 'trainer', id: 'overfit_yard_2' },
  { kind: 'heal' }, // the halt bench is a short walk back through the sheds
  { kind: 'trainer', id: 'overfit_grunt_2' },
  { kind: 'heal' }, // Yilong live-heals your team before Tally
  { kind: 'items', bag: { big_patch: 1 } }, // ...and "sponsors" a Big Patch
  { kind: 'trainer', id: 'overfit_admin' },
  { kind: 'arrive', at: 'Menlo Park', band: [15, 17] },
  // ── Stage 2b: Menlo Park, the campus, the Bigram Gym
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2, patch: 3 } }, // the Token Mart (the yard's prize money pays for the Patches)
  { kind: 'wild', table: 'menlo_park_outskirts', n: 2 },
  { kind: 'trainer', id: 'overfit_grunt_3' },
  { kind: 'trainer', id: 'overfit_grunt_4' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'overfit_grunt_5' },
  { kind: 'trainer', id: 'overfit_grunt_6' },
  { kind: 'heal' },
  { kind: 'arrive', at: 'Bigram Gym', band: [16, 18] },
  { kind: 'items', bag: { big_patch: 1 } }, // the gym guide
  { kind: 'trainer', id: 'gym2_a' },
  { kind: 'trainer', id: 'gym2_b' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym2_c' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym2_leader' },
  { kind: 'arrive', at: 'leaving Menlo Park', band: [19, 20] },
  // ── Stage 3c (CONTENT-S3C): El Camino Real. The typical path: the forecourt founders, Ama in grass B,
  // the two students; the bike lane (Rae), the park (Dan) and the loop (Gus) are optional. The Oak Grove
  // Park bench heals mid-route.
  { kind: 'heal' },
  { kind: 'healpoint', near: false },
  { kind: 'items', bag: { patch: 1, big_patch: 1 } }, // the hidden Big Patch in grass A, the dumpster Patch
  { kind: 'wild', table: 'el_camino', n: 1 },
  { kind: 'trainer', id: 'ec_founder' },
  { kind: 'trainer', id: 'ec_investor' },
  { kind: 'heal' }, // the Oak Grove Park bench
  { kind: 'trainer', id: 'ec_scholar' },
  { kind: 'wild', table: 'el_camino_oaks', n: 1 },
  { kind: 'trainer', id: 'ec_student_a' },
  { kind: 'trainer', id: 'ec_student_b' },
  { kind: 'healpoint', near: true },
  { kind: 'arrive', at: 'end of El Camino', band: [20, 22] },
  // ── Stage 3a (CONTENT-S3A): Palo Alto, rival 2, the Embedding Gym, the theft. (El Camino's
  // trainers, CONTENT-S3C, sit between Menlo Park and here; the bands below allow for them.)
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2, patch: 2 } }, // the Token Mart
  { kind: 'catch', species: 'claude_haiku', level: 18, box: 'sigmoid' }, // Mina's gift in the dorm
  { kind: 'wild', table: 'palo_alto_creek', n: 2 },
  { kind: 'trainer', id: 'palo_alto_1' },
  { kind: 'trainer', id: 'palo_alto_2' },
  { kind: 'heal' }, // the Model Center is beside the library
  { kind: 'arrive', at: 'Palo Alto library', band: [20, 23] },
  { kind: 'trainer', id: 'rival_yilong2_*' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 1, great_orb: 3 } }, // the gym guide; Yilong's Great Orbs
  { kind: 'trainer', id: 'gym3_a' },
  { kind: 'trainer', id: 'gym3_b' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym3_c' },
  { kind: 'trainer', id: 'gym3_d' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'overfit_test_1' },
  { kind: 'trainer', id: 'overfit_test_2' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'overfit_quota' },
  { kind: 'heal' },
  { kind: 'arrive', at: 'Bengio', band: [22, 25] },
  { kind: 'trainer', id: 'gym3_leader' },
  { kind: 'arrive', at: 'leaving Palo Alto', band: [23, 26] },
  // ── Stage 3c (CONTENT-S3C): Route 237. The typical path: Jess, the Overfit crate patrol, Ranger Mo,
  // Tai, one cyclist (the other is avoidable, so is Wren's island and Ola's meadow). The bench at the
  // boardwalk's south landing heals mid-route.
  { kind: 'heal' },
  { kind: 'healpoint', near: false },
  { kind: 'items', bag: { big_patch: 1, patch: 1 } }, // the meadow and the shuttle stop
  { kind: 'trainer', id: 'r237_pm' },
  { kind: 'wild', table: 'route_237', n: 1 },
  { kind: 'trainer', id: 'r237_patrol' },
  { kind: 'heal' }, // the landing bench
  { kind: 'wild', table: 'route_237_marsh', n: 1 },
  { kind: 'trainer', id: 'r237_ranger' },
  // FIX-STORY3: the flooded footbridge sends everyone through the culvert; Team Overfit at its pump
  { kind: 'trainer', id: 'cv_crew' },
  { kind: 'trainer', id: 'r237_kiteboarder' },
  { kind: 'heal' }, // the shoreline bench
  { kind: 'trainer', id: 'r237_cyclist_a' },
  { kind: 'healpoint', near: true },
  { kind: 'arrive', at: 'end of Route 237', band: [26, 30] },
  // ── Stage 3b (CONTENT-S3B): Mountain View, the Stream Tower (Gym 4), Ioffe
  { kind: 'arrive', at: 'Mountain View', band: [24, 28] },
  { kind: 'heal' }, // the Model Center
  { kind: 'items', bag: { big_patch: 2, patch: 2 } }, // the Token Mart
  { kind: 'trainer', id: 'mv_ren' }, // the eval-tuned hound, light off (the real fight)
  { kind: 'heal' },
  { kind: 'wild', table: 'mountain_view_creek', n: 2 },
  { kind: 'catch', species: 'relu', level: 25, box: 'sigmoid' }, // a creek-trail ReLU (30% of the grass) joins the team
  { kind: 'trainer', id: 'mv_coder' },
  { kind: 'trainer', id: 'mv_cyclist' },
  { kind: 'trainer', id: 'mv_swimmer' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 1 } }, // Kaiming
  { kind: 'trainer', id: 'gym4_a' },
  { kind: 'trainer', id: 'gym4_b' },
  { kind: 'heal' }, // the tower's floors are a short walk from the Model Center
  { kind: 'trainer', id: 'gym4_c' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 3 } }, // the prize money buys Big Patches for the leader (the Token Mart is beside the tower)
  { kind: 'arrive', at: 'Ioffe', band: [27, 30] },
  { kind: 'trainer', id: 'gym4_leader' },
  { kind: 'arrive', at: 'leaving Mountain View', band: [28, 31] },
  // ── Stage 3c (CONTENT-S3C): the Bay crossing (Nurse Rosa heals at the mid-bay rest stop; Pete's pier
  // is optional), SFO (the Scorewell lounge heals), Admin Margin on the tarmac: the act-break boss
  { kind: 'heal' },
  { kind: 'healpoint', near: false },
  { kind: 'wild', table: 'bay_shore', n: 1 },
  { kind: 'trainer', id: 'bay_runner' },
  { kind: 'trainer', id: 'bay_fisher_b' },
  { kind: 'heal' }, // Nurse Rosa at the rest stop
  { kind: 'trainer', id: 'bay_cyclist' },
  { kind: 'trainer', id: 'bay_fisher_c' },
  { kind: 'trainer', id: 'bay_traveler' },
  { kind: 'arrive', at: 'SFO', band: [30, 34] },
  { kind: 'heal' }, // the bench under the departures board (INTEG-S3: the last rest before security)
  { kind: 'healpoint', near: true }, // then the Scorewell lounge, once Juno is beaten
  { kind: 'items', bag: { big_patch: 2 } }, // the hidden Big Patches by the airport and the walkway
  { kind: 'trainer', id: 'sfo_grunt_a' }, // the west walkway back to the lounge rope first
  { kind: 'heal' }, // the lounge
  { kind: 'trainer', id: 'sfo_pilot' },
  { kind: 'trainer', id: 'sfo_attendant' },
  { kind: 'trainer', id: 'sfo_business' },
  { kind: 'heal' },
  // FIX-STORY3: the service corridor behind the gate (Ramp Mechanic Lou watches the way to the interlock);
  // the lounge is two rooms back, and a careful player rests there before the tarmac
  { kind: 'trainer', id: 'sfo_mechanic' },
  { kind: 'heal' },
  { kind: 'arrive', at: 'Admin Margin', band: [31, 35] },
  { kind: 'trainer', id: 'sfo_admin' },
  { kind: 'arrive', at: 'the act break', band: [31, 36] },
  // ── Stage 4a (CONTENT-S4A): Toronto. Arrival in the evening: the Model Center, the department store,
  // Prof. Lin's gift Kimi, the PATH underneath (two commuters); Yilong at the rink under the lights; the
  // night's rest; the rink drill (two skaters), the Backprop Dojo (three students, then Hinton).
  { kind: 'arrive', at: 'Toronto', band: [31, 35] },
  { kind: 'heal' }, // the Model Center
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { big_patch: 3 } }, // the department store (the act's prize money)
  { kind: 'catch', species: 'kimi', level: 30 }, // Prof. Emerita Lin's gift (Row B, beside the Model Center)
  { kind: 'trainer', id: 'path_commuter' }, // the PATH, down the department store's stairs
  { kind: 'trainer', id: 'path_coder' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'rival_yilong3_*' }, // the rink at night
  { kind: 'items', bag: { max_patch: 2 } }, // Yilong leaves two Max Patches on the rink bench
  { kind: 'heal' }, // the night's rest
  { kind: 'wild', table: 'toronto_park', n: 2 },
  { kind: 'wild', table: 'toronto_ravine', n: 2 }, // the ravine trail (the hidden Max Patch at its end)
  { kind: 'items', bag: { max_patch: 1 } },
  { kind: 'trainer', id: 'to_skater_a' },
  { kind: 'trainer', id: 'to_skater_b' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2 } }, // Sensei Cmp; the Token Mart
  { kind: 'trainer', id: 'gym5_a' },
  { kind: 'trainer', id: 'gym5_b' },
  { kind: 'heal' }, // the dojo is across the street from the Model Center
  { kind: 'trainer', id: 'gym5_c' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 3 } }, // FIX-S4A: the dojo's prize money buys Big Patches for the leader (the Token Mart is across King St)
  { kind: 'arrive', at: 'Hinton', band: [34, 37] },
  { kind: 'trainer', id: 'gym5_leader' },
  { kind: 'arrive', at: 'leaving Toronto', band: [35, 38] },
  // ── Stage 4c (CONTENT-S4C): Highway 401. The typical path: Dale at the detour, Chantal in the sugar
  // bush, a wild in its frost grass, Luc by the millpond's shore, the trestle (CHAIN RULE), Ingrid on the
  // escarpment, the service centre (its bench and HONEY RING heal), the relay station (Rio, then Corinne's
  // field kit in the back office, then Admin Uptime), the whiteout (Sal; a wild in the drifts), the
  // Grand River ice, the co-op carpool (Jun, Bea). The pockets a typical player takes: Trucker Bev in the
  // jam, the lake's two fishers (the warming hut heals), Petra at the upper pond. Not counted: the ice holes.
  { kind: 'heal' },
  { kind: 'healpoint', near: false },
  { kind: 'trainer', id: 'h401_crew' },
  { kind: 'heal' }, // the sugarer's maple taffy, by the shack at the top of the detour
  { kind: 'trainer', id: 'h401_sled_a' },
  { kind: 'wild', table: 'h401_fields', n: 2 },
  { kind: 'catch', species: 'gru', level: 32, box: 'llama_scout' }, // a GRU from the frost grass (20% of it) joins the team
  { kind: 'heal' }, // the taffy again: the shack is beside the grass
  { kind: 'items', bag: { big_patch: 1 } }, // the sugar bush
  { kind: 'trainer', id: 'h401_sled_b' },
  { kind: 'wild', table: 'h401_drifts', n: 1 }, // the gorge's deep snow
  { kind: 'trainer', id: 'h401_snowshoe' },
  { kind: 'heal' }, // the service centre's bench
  { kind: 'trainer', id: 'h401_trucker' }, // Bev in the jam, a few steps east along the road
  { kind: 'items', bag: { big_patch: 2 } }, // Vending Tech Omar's shelf
  { kind: 'healpoint', near: true }, // the service centre is just across the lot from the station
  // the relay station (FIX-S4C: six fights under the pilot's `uptime` rule)
  { kind: 'trainer', id: 'h401_tech_a' }, // Scorewell Tech Anouk in the dark lobby
  { kind: 'trainer', id: 'h401_grunt_b' }, // Team Overfit Pell in the data hall's rack aisles
  { kind: 'trainer', id: 'h401_grunt' }, // Rio at panel 2
  { kind: 'heal' }, // Corinne's field kit, once the back office is open (she patches you up as often as you ask)
  { kind: 'trainer', id: 'h401_grunt_c' }, // Dee at the louvre wheel in the cooling plant
  { kind: 'trainer', id: 'h401_tech_b' }, // Bram at the control-room door
  { kind: 'heal' }, // back to Corinne (two rooms) before the console
  { kind: 'arrive', at: 'Admin Uptime', band: [37, 40] }, // FIX-S4C: four more (single-mon) fights in the station
  { kind: 'trainer', id: 'h401_admin' },
  { kind: 'items', bag: { max_patch: 3, big_patch: 2 } }, // the route's hidden items a typical player finds (the drifts, the hall, the lot, the control room)
  { kind: 'heal' }, // past the service centre again on the way west
  { kind: 'healpoint', near: false },
  { kind: 'trainer', id: 'h401_salt' },
  { kind: 'wild', table: 'h401_drifts', n: 2 },
  { kind: 'heal' }, // the warming hut on Little Mud Lake, just off the whiteout
  { kind: 'trainer', id: 'h401_fisher_a' },
  { kind: 'trainer', id: 'h401_fisher_b' },
  { kind: 'heal' }, // the hut again on the way back to the road
  { kind: 'trainer', id: 'h401_skier' }, // Petra at the upper pond, the other pocket off the whiteout
  { kind: 'heal' }, // River Warden Gilles's thermos at the barred bridge, before the Grand River ice
  { kind: 'trainer', id: 'h401_coop_a' },
  { kind: 'trainer', id: 'h401_coop_b' },
  { kind: 'wild', table: 'h401_hollow', n: 1 }, // Maple Hollow's frost grass, beside the lane off the road
  { kind: 'catch', species: 'lstm', level: 34, box: 'claude_haiku' }, // an LSTM from there (25% of it) joins the team
  // ── Stage 4b (CONTENT-S4B): Waterloo and the Wave Tower. The typical path: the Model Center and
  // Token Mart by the east road, Marc at the rink and Ashok by the tech park (both in sight of the road),
  // the ponds and the covered bridge, one wild in the quad's frost grass, Priyanka and Wen on campus,
  // Theo's LSTM (the gift; it joins the team), then the tower. The Model Center is a walk back over the
  // (now open) road bridge from the tower.
  // FIX-S4B: the bands follow the no-grind curve as Act 2 now plays (the 401's relay fights and the raised Act 2
  // leaders put the starter at Lv41 here; the plan had 38)
  { kind: 'arrive', at: 'Waterloo', band: [40, 43] },
  { kind: 'heal' },
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { big_patch: 3 } }, // the Token Mart
  { kind: 'trainer', id: 'wl_hockey' },
  { kind: 'trainer', id: 'wl_founder' },
  { kind: 'heal' },
  { kind: 'wild', table: 'waterloo_campus', n: 1 },
  { kind: 'trainer', id: 'wl_student' },
  { kind: 'trainer', id: 'wl_mathie' },
  { kind: 'catch', species: 'lstm', level: 33 }, // Theo's LSTM, a gift in the student house
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2 } }, // the tower tech; Yilong at the tower door (FIX-S4B: "I took two. Have one.")
  { kind: 'trainer', id: 'gym6_a' },
  { kind: 'trainer', id: 'gym6_b' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym6_c' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2 } }, // prize money buys Big Patches for the leader
  // INTEG-S4: one set of Act 2 bands (FIX-S4B and CONTENT-S4C had each widened them): +-2 around the no-grind
  // curve as it plays now (both 'slow' third stages grow medium_slow since FIX-S4A), inside STORY_BIBLE §9.
  { kind: 'arrive', at: 'van den Oord', band: [41, 44] },
  { kind: 'trainer', id: 'gym6_leader' },
  { kind: 'arrive', at: 'leaving Waterloo', band: [42, 45] },
  // ── Stage 4c (CONTENT-S4C): the pause meeting (no fights), then LeNet in the Maple Hollow sorting room
  // (the hamlet is a short walk back east from Waterloo; the service centre's bench is further). The
  // legendary is hard but fair: a typical team at the end of Act 2 wins it first time most of the time.
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2 } },
  { kind: 'wild', table: 'ontario_snowfields', n: 1 },
  { kind: 'arrive', at: 'the end of Act 2', band: [42, 45] }, // FIX-S4C / INTEG-S4: Act 2's leaders were raised (L-1), and their EXP carries here
  // ── Stage 5a (CONTENT-S5A): Seattle and the Attention Gym. The red-eye lands; the light rail into town. The
  // typical path: Kofi on main street, Noemi on the avenue, the Sound View grass on the way to Lantern Lab, Tamsin
  // (the probe rig's recorded battle), the market (Luz) and the fishing pier (Bruce) for the other recordings,
  // Pilar by Seattle Center, the Hilltop Park grass and Orrin on the way to the gym. The LLMMON Centre is on main
  // street, a short walk from everything; the gym's four rooms, two heads in each, then Vaswani.
  { kind: 'arrive', at: 'Seattle', band: [42, 45] },
  { kind: 'items', bag: { distill_link: 1 } }, // INTEG-S5: Tess hands over the Distill Link on the platform (shared EXP)
  { kind: 'heal' },
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { max_patch: 2, big_patch: 2 } }, // the Token Mart (Act 3 stock) and the hidden Max Patches
  { kind: 'trainer', id: 'sea_dev' },
  { kind: 'trainer', id: 'sea_cyclist' },
  { kind: 'wild', table: 'seattle_sound', n: 1 },
  { kind: 'trainer', id: 'probe_spar' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'sea_barista' },
  { kind: 'trainer', id: 'sea_fisher' },
  { kind: 'trainer', id: 'sea_student' },
  { kind: 'heal' },
  { kind: 'wild', table: 'seattle_park', n: 2 },
  { kind: 'trainer', id: 'sea_hiker' },
  { kind: 'heal' },
  // INTEG-S5: one set of Act 3 bands (+-2 around the no-grind curve with the Distill Link; STORY_BIBLE §9)
  { kind: 'arrive', at: 'Attention Gym', band: [45, 48] },
  { kind: 'items', bag: { big_patch: 2 } }, // the gym guide
  { kind: 'trainer', id: 'gym7_a' },
  { kind: 'trainer', id: 'gym7_b' },
  { kind: 'heal' }, // the gym is across the avenue from the Centre
  { kind: 'trainer', id: 'gym7_c' },
  { kind: 'trainer', id: 'gym7_d' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym7_e' },
  { kind: 'trainer', id: 'gym7_f' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym7_g' },
  { kind: 'trainer', id: 'gym7_h' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2 } }, // prize money buys Big Patches for the leader
  { kind: 'arrive', at: 'Vaswani', band: [46, 49] },
  { kind: 'trainer', id: 'gym7_leader' },
  { kind: 'arrive', at: 'leaving Seattle', band: [47, 50] },
  { kind: 'heal' },
  { kind: 'trainer', id: 'sea_sailor' }, // on the boardwalk, on the way to the ferry
  // ── Stage 5b (CONTENT-S5B): the ferry (Gwen and Tobias on the car deck, the galley, Mateo,
  // Keiko; Harold by the windows and Otto in cabin A are optional) on the top deck), rival battle 4 on the top deck, the lake crossing (Signe at the landing, a wild in the reeds,
  // Femi on the bridge, the rest pontoon's lifeguard, Duncan by raft (Nadia on the pontoon's far end is optional), a wild on the water, Zoe on the
  // slough trail; Lorna's rookery, Clem's houseboat and Ezra's cove are optional), Redmond (the Centre, the Mart, Lena, a wild
  // on the bike trail; Rufus at the dock is optional), the Token Works (the guide's Big Patch and free lesson, four of its six trainers:
  // Vera and Quinn stand off the path), Sennrich. Abel on Press Row is optional too.

  { kind: 'arrive', at: 'the ferry', band: [47, 51] },
  { kind: 'heal' },
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { big_patch: 2 } }, // the ferry: hidden Big Patch on the car deck, the crew cabin's
  { kind: 'trainer', id: 'fy_trucker' },
  { kind: 'trainer', id: 'fy_cyclist' },
  { kind: 'heal' }, // the galley's chowder (unlimited)
  { kind: 'trainer', id: 'fy_student' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'fy_tourist' },
  { kind: 'heal' },
  { kind: 'arrive', at: 'Yilong 4', band: [48, 51] },
  { kind: 'trainer', id: 'rival_yilong4_*' },
  { kind: 'items', bag: { max_patch: 1 } }, // Yilong's Max Patch
  { kind: 'heal' },
  { kind: 'healpoint', near: false },
  { kind: 'trainer', id: 'lk_rower' },
  { kind: 'wild', table: 'lake_reeds', n: 1 },
  { kind: 'trainer', id: 'lk_jogger' },
  { kind: 'heal' }, // the lifeguard on the rest pontoon
  { kind: 'trainer', id: 'lk_kayaker' },
  { kind: 'wild', table: 'lake_water', n: 1 },
  { kind: 'heal' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'lk_cyclist' },
  { kind: 'arrive', at: 'Redmond', band: [50, 53] },
  { kind: 'heal' },
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { big_patch: 3 } },
  { kind: 'trainer', id: 'rd_courier' },
  { kind: 'heal' },
  { kind: 'wild', table: 'redmond_trail', n: 1 },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 1 } },
  { kind: 'teach', move: ['attend', 'merge'] }, // the guide's free lesson: a short name (Attend or Merge)
  { kind: 'trainer', id: 'gym8_a' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym8_c' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'gym8_e' },
  { kind: 'trainer', id: 'gym8_f' },
  { kind: 'heal' },
  { kind: 'items', bag: { big_patch: 2 } },
  { kind: 'arrive', at: 'Sennrich', band: [51, 54] },
  { kind: 'trainer', id: 'gym8_leader' },
  { kind: 'arrive', at: 'leaving Redmond', band: [51, 54] },
]

// ── Stage 5c (CONTENT-S5C): the Cascade pass and Cascade Data Centre. Pushed after the literal so that stages 5a/5b
// keep appending their steps inside it (above these). The typical path: Gunnar and Marisol on the logging road (a wild in its ferns), Kenji,
// Opal and Wendell on the switchbacks (a wild on the landing), Bao, the powerhouse (Ilka; Haldis's tea heals),
// Fen and Lark on the dam, Dot on the crest, Mott by the lodge; Pass Lodge's stove; then the data centre: Wes and
// Ash at the dock, Mika, Rowan and Pip in the aisles, Ty in the power room (Tess's field kit heals from here on),
// Admin Latency at the storage controller, Imani and Nova on the ops floor, Basil in the hall, Admin Margin at the
// vault. AlexNet (optional, legendary band) last.
STORY.push(
  // INTEG-S5 (critique S-6): the pass and the data centre keep two free heals, the lodge's stove and Tess in the hall;
  // the rest became items (the ranger's rescue box, the trail crew's patch kit, Haldis's Max Patch, Tess's Big Patches in
  // the power room, the electrician's cabinet)
  { kind: 'heal' },
  { kind: 'healpoint', near: true }, // no rest spot on the way up, but Redmond's Centre is just back down the road (the pass is one map)
  { kind: 'arrive', at: 'Cascade Pass', band: [51, 54] },
  { kind: 'items', bag: { big_patch: 2 } }, // the ranger's rescue box
  { kind: 'trainer', id: 'cp_logger' },
  { kind: 'trainer', id: 'cp_hiker' },
  { kind: 'wild', table: 'cascade_road', n: 1 },
  { kind: 'items', bag: { max_patch: 1, big_patch: 2 } }, // the lot and the road's hidden items; the trail crew's kit
  { kind: 'trainer', id: 'cp_runner' },
  { kind: 'trainer', id: 'cp_birder' },
  { kind: 'trainer', id: 'cp_forager' },
  { kind: 'wild', table: 'cascade_forest', n: 1 },
  { kind: 'trainer', id: 'cp_climber' },
  { kind: 'items', bag: { max_patch: 1 } }, // Operator Haldis in the powerhouse
  { kind: 'trainer', id: 'cp_hydro' },
  { kind: 'trainer', id: 'cp_grunt_a' },
  { kind: 'trainer', id: 'cp_grunt_b' },
  { kind: 'trainer', id: 'cp_angler' },
  { kind: 'heal' }, // Pass Lodge's stove, beside Mott's van
  { kind: 'healpoint', near: true }, // the lodge is by the data centre's gate
  { kind: 'trainer', id: 'cp_driver' },
  { kind: 'items', bag: { max_patch: 2, big_patch: 2, rate_reset: 2 } }, // the lodge's shelf (two Rate Resets), the pass's hidden Max Patches
  { kind: 'arrive', at: 'Cascade Data Centre', band: [53, 56] },
  { kind: 'healpoint', near: false }, // inside, the lodge is several rooms back
  { kind: 'trainer', id: 'cd_tech_a' },
  { kind: 'trainer', id: 'cd_grunt_a' },
  { kind: 'trainer', id: 'cd_grunt_b' },
  { kind: 'trainer', id: 'cd_tech_b' },
  { kind: 'items', bag: { big_patch: 2, max_patch: 1, rate_reset: 1 } }, // Tess's Big Patches and Rate Reset in the power room; the electrician's cabinet
  { kind: 'trainer', id: 'cd_grunt_e' },
  { kind: 'trainer', id: 'cd_grunt_c' },
  { kind: 'arrive', at: 'Admin Latency', band: [53, 57] },
  { kind: 'trainer', id: 'cd_admin_a' },
  { kind: 'trainer', id: 'cd_tech_c' },
  { kind: 'trainer', id: 'cd_grunt_d' },
  { kind: 'trainer', id: 'cd_tech_d' }, // Basil's sight line covers the hall's door: met before Tess's kit
  { kind: 'heal' }, // Tess in the hall
  { kind: 'healpoint', near: true },
  { kind: 'arrive', at: 'Admin Margin (vault)', band: [54, 58] },
  { kind: 'trainer', id: 'cd_admin_b' },
  { kind: 'arrive', at: 'the end of Act 3', band: [55, 58] },
  { kind: 'heal' },
  { kind: 'items', bag: { great_orb: 2 } },
  { kind: 'wild', table: 'cascade_alexnet', n: 1 },
)

// ── Stage 6a (CONTENT-S6A): the Summit and Victory Road. Tess's plane to the foot of the hill, the cable car, the Summit
// town (the lodge's innkeeper heals; the Token Mart's end-game shelf with the act's prize money; the town's hidden items).
// Victory Road in order: the lower switchbacks (Ines, a wild in the heather, Teo, Dax), the gradient gallery (Corwin),
// the echo forks (Lin, Mae), the rope medic's stove (rest), the sorting hall (Rhea, Sabine; a wild in the fungus), the river (Kit, Arvid; a wild on the
// water), the Halfway Hut (rest), the upper switchbacks (Juno, Bram, Suki; the hut is on the same shelf), the blind
// gallery (Emil, Greta; one fall to the lower gallery and a wild in its fungus), Kai at the query door, the black lake
// (Tam, Ossian), the League attendant at the doors (rest), rival 5. The free heals are the lodge, the rope medic, the
// hut, the spring at the query door and the attendant; between them the typical player patches up from the bag and, when the team is spent, does what the road
// expects (the gate's ATTEND plaque): flies back to the lodge or the hut and walks the solved rooms back up. So the
// heal point counts as near all the way (healpoint near), and each fight has to stand on its own.
STORY.push(
  { kind: 'heal' }, // the Summit lodge
  { kind: 'healpoint', near: true },
  { kind: 'arrive', at: 'The Summit', band: [55, 58] },
  { kind: 'items', bag: { max_patch: 4, rate_reset: 2, big_patch: 2 } }, // the Summit mart (the act's prize money); the town's hidden Big Patch, Rate Reset
  { kind: 'arrive', at: 'Victory Road', band: [55, 58] }, // (the lower switchbacks: the lodge is two maps back)
  { kind: 'trainer', id: 'vr_climber_ines' },
  { kind: 'wild', table: 'vr_trail', n: 1 },
  { kind: 'trainer', id: 'vr_astro_teo' },
  { kind: 'trainer', id: 'vr_hopeful_dax' },
  { kind: 'items', bag: { big_patch: 1, max_patch: 1, rate_reset: 1 } }, // the lower switchbacks' items
  { kind: 'trainer', id: 'vr_vet_corwin' },
  { kind: 'trainer', id: 'vr_astro_lin' },
  { kind: 'trainer', id: 'vr_hopeful_mae' },
  { kind: 'items', bag: { big_patch: 2 } }, // the gallery's and the forks' hidden Big Patches
  { kind: 'heal' }, // the rope medic's stove at the sorting hall's door
  { kind: 'trainer', id: 'vr_climber_rhea' },
  { kind: 'trainer', id: 'vr_vet_sabine' },
  { kind: 'wild', table: 'vr_cave', n: 1 },
  { kind: 'items', bag: { max_patch: 1 } }, // the sorting hall's corner
  { kind: 'trainer', id: 'vr_hopeful_kit' },
  { kind: 'trainer', id: 'vr_astro_arvid' },
  { kind: 'wild', table: 'vr_water', n: 1 },
  { kind: 'items', bag: { max_patch: 1 } }, // the river's landing
  { kind: 'heal' }, // the Halfway Hut
  { kind: 'healpoint', near: true }, // the upper switchbacks are the hut's shelf
  { kind: 'arrive', at: 'the Halfway Hut', band: [57, 60] },
  { kind: 'trainer', id: 'vr_climber_juno' },
  { kind: 'trainer', id: 'vr_vet_bram' },
  { kind: 'trainer', id: 'vr_hopeful_suki' },
  { kind: 'items', bag: { max_patch: 1, big_patch: 1 } }, // the shelf's and the far rim's hidden items
  { kind: 'heal' }, // the hut again, before the far rim
  { kind: 'trainer', id: 'vr_astro_emil' },
  { kind: 'trainer', id: 'vr_vet_greta' },
  { kind: 'items', bag: { max_patch: 1, rate_reset: 1, big_patch: 1 } }, // the blind gallery's hidden things (DILATE)
  { kind: 'wild', table: 'vr_deep', n: 1 }, // one fall to the lower gallery
  { kind: 'heal' }, // the spring by the query door
  { kind: 'trainer', id: 'vr_kai' },
  { kind: 'trainer', id: 'vr_hopeful_tam' },
  { kind: 'trainer', id: 'vr_vet_ossian' },
  { kind: 'items', bag: { max_patch: 1 } }, // the look-out islet (or a fourth join's reset)
  { kind: 'heal' }, // the League attendant at the doors
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { max_patch: 3, big_patch: 3 } }, // the attendant's shelf, with Victory Road's prize money
  { kind: 'arrive', at: 'Yilong 5', band: [59, 62] },
  { kind: 'trainer', id: 'rival_yilong5_*' },
  { kind: 'arrive', at: 'the League doors', band: [59, 62] },
)

// ── Stage 6b (CONTENT-S6B): the League (after S6A's Victory Road block above). The typical path: the League attendant's
// shop in the lobby (Max Patches with Victory Road's prize money), then the four chambers in order and the Champion.
STORY.push(
  // Inside the League nobody heals you between members. But a member you beat stays beaten and the lobby door is always
  // open: the typical player walks out to the attendant who rests teams outside the doors (S6A) whenever someone has
  // fainted or the team is under half, and otherwise patches up from the bag and walks on.
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { max_patch: 3, big_patch: 4 } }, // the League attendant's shop in the lobby
  { kind: 'arrive', at: 'the League', band: [59, 63] },
  { kind: 'trainer', id: 'league_radford' },
  { kind: 'items', bag: { max_patch: 2 } }, // the prize money, spent at the lobby attendant on the way back in
  { kind: 'trainer', id: 'league_howard' },
  { kind: 'items', bag: { max_patch: 2 } }, // the prize money, spent at the lobby attendant on the way back in
  { kind: 'trainer', id: 'league_li' },
  { kind: 'items', bag: { max_patch: 2 } }, // the prize money, spent at the lobby attendant on the way back in
  { kind: 'trainer', id: 'league_russell' },
  { kind: 'items', bag: { max_patch: 2 } }, // the prize money, spent at the lobby attendant on the way back in
  { kind: 'items', bag: { max_patch: 3 } }, // the lobby attendant again, before the Champion's door (the Four's prize money)
  { kind: 'arrive', at: 'Karpathy', band: [61, 64] },
  { kind: 'trainer', id: 'champion_karpathy' },
)

// ── Stage 6c (CONTENT-S6C, INTEG-S6): the Leaderboard World and the finale. The Hall of Fame and the World's checkpoint row
// restore the team; the bag holds the Probe (Seattle), the Eval Suite and the Frontier Four's tools. The four-phase fight is
// gated below ("the finale") at this party: it is played from the probe, not by the typical player's fight loop.
STORY.push(
  { kind: 'heal' }, // the Hall of Fame, then the World's checkpoint row
  { kind: 'items', bag: { probe: 1, eval_suite: 1, tool_schedule: 1, tool_adapter: 1, tool_heldout: 1, tool_uncertainty: 1 } },
  { kind: 'arrive', at: 'the Leaderboard', band: [62, 65] },
  { kind: 'probe', id: 'finale' },
)

describe('progression: a typical player, no grinding', () => {
  for (const starter of STARTER_IDS) {
    it(`${starter}: every fight won first try >= 85%, arrival levels in band`, () => {
      const r = playProgression(starter, STORY, RUNS, 101)
      const lines: string[] = []
      for (const [at, lv] of r.arrivals) lines.push(`  arrive ${at}: Lv${median(lv)} (${Math.min(...lv)}-${Math.max(...lv)}) band ${r.bands.get(at)!.join('-')}, party e.g. ${r.parties.get(at)![0]}`)
      for (const f of r.fights.values()) lines.push(`  ${f.id}: ${Math.round((100 * f.firstTry) / f.runs)}% first try (${f.attempts}/${f.runs} attempts)`)
      console.log(`${starter}\n${lines.join('\n')}`)
      for (const f of r.fights.values()) {
        // Stage 4c: a legendary is hard but fair: won first try more often than not, never a walkover. INTEG-S4: at
        // 240 runs (seed 7777) Claude / GPT / GLM win it 74 / 64 / 70% first try; 60 runs swing about +-10
        // (knocking it out is not a loss in the game: LeNet melts back into the pigeonholes to be met again)
        if (LEGENDARY.has(f.id)) {
          expect.soft(f.firstTry / f.runs, `${starter} ${f.id} (legendary: fair)`).toBeGreaterThanOrEqual(0.5)
          expect.soft(f.firstTry / f.runs, `${starter} ${f.id} (legendary: hard)`).toBeLessThanOrEqual(0.85)
          continue
        }
        if (LEADERS[f.id]) continue // gated below at the arrival party
        if (ADMINS.has(f.id)) {
          expect.soft(f.firstTry / f.runs, `${starter} ${f.id} (admin: a real fight)`).toBeLessThanOrEqual(0.97)
          expect.soft(f.firstTry / f.runs, `${starter} ${f.id} (admin: fair)`).toBeGreaterThanOrEqual(0.68)
          continue
        }
        expect.soft(f.firstTry / f.runs, `${starter} ${f.id}`).toBeGreaterThanOrEqual(0.85)
      }
      for (const [at, lv] of r.arrivals) {
        const [lo, hi] = r.bands.get(at)!
        expect.soft(median(lv), `${starter} arrives at ${at}`).toBeGreaterThanOrEqual(lo)
        expect.soft(median(lv), `${starter} arrives at ${at}`).toBeLessThanOrEqual(hi)
      }
    }, 120_000)
  }
})

describe('Act 2+ leaders: a sensible player wins 70-90% first try, a spammer and a careless player lose', () => {
  const POLICIES: PlayerPolicy[] = ['smart', 'spam', 'careless', 'mash']
  const last = Math.max(...Object.keys(LEADERS).map((id) => STORY.findIndex((s) => s.kind === 'trainer' && s.id === id)))
  for (const starter of STARTER_IDS) {
    it(`${starter}: every leader at the real no-grind arrival party`, () => {
      const wins: Record<string, Record<string, number>> = {}
      const seen: Record<string, number> = {}
      playProgression(starter, STORY.slice(0, last + 1), RUNS, 101, (id, at) => {
        if (!LEADERS[id]) return
        seen[id] = (seen[id] ?? 0) + 1
        wins[id] ??= {}
        POLICIES.forEach((p, k) => { wins[id][p] = (wins[id][p] ?? 0) + (replayFight(id, starter, at, p, 1000 + at.run * 31 + k) ? 1 : 0) })
      })
      const lines: string[] = []
      for (const [id, spec] of Object.entries(LEADERS)) {
        const n = seen[id] ?? 0
        expect(n, `${id} reached`).toBe(RUNS)
        const r = (p: PlayerPolicy) => (wins[id]?.[p] ?? 0) / Math.max(1, n)
        const allow = spec.allow?.[starter] ?? {}
        lines.push(`  ${id}: sensible ${Math.round(100 * r('smart'))}%, spam one move ${Math.round(100 * r('spam'))}%, careless ${Math.round(100 * r('careless'))}%, mash (best move, no items) ${Math.round(100 * r('mash'))}%`)
        expect.soft(r('smart'), `${starter} ${id} sensible`).toBeGreaterThanOrEqual(0.7)
        expect.soft(r('smart'), `${starter} ${id} sensible (not a pushover)`).toBeLessThanOrEqual(allow.maxSensible ?? 0.9)
        if (spec.rule) expect.soft(r('spam'), `${starter} ${id} ignoring the arena rule`).toBeLessThan(0.35)
        expect.soft(r('careless'), `${starter} ${id} careless`).toBeLessThan(allow.maxCareless ?? 0.5)
      }
      console.log(`${starter} (leaders)\n${lines.join('\n')}`)
    }, 180_000)
  }
})

/**
 * INTEG-S6: the finale (finaleBattle.ts: four phases of `proxy_finale`, finaleSim.ts) at the typical player's own party after
 * the Champion, first try of the whole fight (a lost phase is retried in place in the game; here it is a loss). A sensible
 * player who uses each League tool and the Probe in its phase wins 70-85%; without the tools (the Probe kept) it is nearly
 * impossible; careless play cannot win. Each tool and the Probe must matter: dropping any one of them costs most of the wins.
 */
describe('the finale: the typical player’s real party after the Champion', () => {
  for (const starter of STARTER_IDS) {
    it(`${starter}: tools 70-85% first try, without them near impossible, each tool needed`, () => {
      const n = { runs: 0, tools: 0, notools: 0, careless: 0, lost: [0, 0, 0, 0, 0] }
      const omit: Record<string, number> = {}
      const OMIT = ['tool_heldout', 'tool_schedule', 'tool_adapter', 'probe']
      playProgression(starter, STORY, RUNS, 101, (id, at) => {
        if (id !== 'finale') return
        n.runs++
        const a = finaleWholeFight(at.party, at.bag, 'tools', 100 + at.run * 7)
        if (a.win) n.tools++
        else n.lost[a.lost]++
        if (finaleWholeFight(at.party, at.bag, 'notools', 300 + at.run * 7).win) n.notools++
        if (finaleWholeFight(at.party, at.bag, 'careless', 500 + at.run * 7).win) n.careless++
        for (const o of OMIT) omit[o] = (omit[o] ?? 0) + (finaleWholeFight(at.party, at.bag, 'tools', 700 + at.run * 7, { omit: [o] }).win ? 1 : 0)
      })
      const pc = (x: number) => Math.round((100 * x) / Math.max(1, n.runs))
      console.log(`finale ${starter} (real party): with the tools ${pc(n.tools)}% (lost at phase ${n.lost.slice(1).join('/')}), without ${pc(n.notools)}%, careless ${pc(n.careless)}%; without one: ${OMIT.map((o) => `${o} ${pc(omit[o])}%`).join(', ')}`)
      expect(n.runs).toBe(RUNS)
      expect.soft(n.tools / n.runs, `${starter} finale with the tools`).toBeGreaterThanOrEqual(0.7)
      expect.soft(n.tools / n.runs, `${starter} finale with the tools (not a pushover)`).toBeLessThanOrEqual(0.85)
      expect.soft(n.notools / n.runs, `${starter} finale without the tools`).toBeLessThan(0.1)
      expect.soft(n.careless / n.runs, `${starter} finale careless`).toBeLessThan(0.05)
      for (const o of OMIT) expect.soft(omit[o] / n.runs, `${starter} finale without ${o} (it must matter)`).toBeLessThanOrEqual(0.5)
    }, 180_000)
  }
})

// ── Stage 7 (CONTENT-S7A): the post-game, played on from the true ending with the same typical player (no grinding: the
// party grows only from the post-game's own fights). After the credits: Mom's house (heal), the finale's prize money spent
// at a Token Mart, the Mark I behind the 1958 door, the eight gym leaders again (six LLMMON each, each gym's rule; a Model
// Center in every town), the Transformer above Seattle, AlphaGo wherever it roams, the League again through the Hall of
// Fame's record machine (healed between members, as pg.record does), and Turing behind the "T" door.
// Leader-class (the leader gate below): every rematch, the League again, Turing. Legendary (50-85% first try): the three.
export const POSTGAME: Step[] = [
  { kind: 'heal' }, // home (main_story_done)
  { kind: 'healpoint', near: true },
  { kind: 'items', bag: { max_patch: 2, big_patch: 2 } }, // a Token Mart: every rematch is a town with a Model Center
  { kind: 'arrive', at: 'the post-game', band: [62, 66] },
  { kind: 'items', bag: { max_patch: 6, big_patch: 6, great_orb: 5, rate_reset: 2 } }, // the finale's prize money at a Token Mart
  { kind: 'wild', table: 'pg_mark_i', n: 1 }, // the Mark I (the old workings: the hut is a fly away)
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_gym1_rematch' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_gym2_rematch' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_gym3_rematch' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_gym4_rematch' },
  { kind: 'heal' },
  { kind: 'arrive', at: 'the post-game, Toronto', band: [64, 70] },
  { kind: 'trainer', id: 'pg_gym5_rematch' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_gym6_rematch' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_gym7_rematch' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_gym8_rematch' },
  { kind: 'heal' },
  { kind: 'arrive', at: 'the Needle', band: [66, 72] },
  { kind: 'wild', table: 'pg_transformer', n: 1 },
  { kind: 'heal' },
  { kind: 'wild', table: 'pg_alphago', n: 1 },
  { kind: 'heal' },
  { kind: 'items', bag: { max_patch: 4, big_patch: 4 } }, // the rematches' prize money
  { kind: 'arrive', at: 'the League again', band: [66, 72] }, // (the rematches heal and pay less exp than they did: 66-67)
  { kind: 'trainer', id: 'pg_league_radford' },
  { kind: 'heal' }, // (pg.record heals between members, as the game does: STAGE7_CRITIQUE BUG-6, one model)
  { kind: 'trainer', id: 'pg_league_howard' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_league_li' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_league_russell' },
  { kind: 'heal' },
  { kind: 'trainer', id: 'pg_champion_rematch' },
  { kind: 'heal' },
  { kind: 'items', bag: { max_patch: 4, big_patch: 4 } }, // the League's prize money: a Token Mart before the "T" door
  { kind: 'items', bag: { question_card: 1 } }, // Turing hands it over before the battle
  { kind: 'arrive', at: 'Turing', band: [68, 76] },
  { kind: 'trainer', id: 'pg_turing' },
]
/**
 * Every post-game leader-class fight keeps the spam gate (STAGE7_CRITIQUE B-4): the Act 1 rematches add `practised` (the same
 * attack twice running is braced for) to their gym's mild rule, for the rematch only.
 */
const PG_NO_SPAM_GATE = new Set<string>()
/** The peak (STAGE7_CRITIQUE B-1): Turing is no pushover, for any starter. */
const PG_PEAK_MAX: Record<string, number> = { pg_turing: 0.85 }
/** Replays per arrival state and policy (the leader gate's rates are means over runs x replays). */
const PG_REPLAYS = Number(process.env.PG_REPLAYS ?? 3)
const PG_LEGENDARY = new Set(['wild pg_mark_i', 'wild pg_transformer', 'wild pg_alphago'])
/** The post-game's leader-class fights (BATTLE_API "Leader balance"): each keeps an arena rule. */
export const PG_LEADERS: Record<string, { rule: boolean }> = Object.fromEntries(
  POSTGAME.filter((s): s is Extract<Step, { kind: 'trainer' }> => s.kind === 'trainer').map((s) => [s.id, { rule: !PG_NO_SPAM_GATE.has(s.id) }]),
)

describe('the post-game: the typical player plays on from the true ending', () => {
  const POLICIES: PlayerPolicy[] = ['smart', 'spam', 'careless', 'mash']
  const ALL = [...STORY, ...POSTGAME]
  // (tuning aid: PG_STARTER=glm PG_RUNS=20 npx vitest run progression -t post-game --silent=false)
  const runs = Number(process.env.PG_RUNS ?? RUNS)
  for (const starter of STARTER_IDS.filter((s) => !process.env.PG_STARTER || s === process.env.PG_STARTER)) {
    it(`${starter}: arrivals in band, legendaries 50-85%, the rematches and Turing on the leader gate`, () => {
      const wins: Record<string, Record<string, number>> = {}
      const seen: Record<string, number> = {}
      const dump: unknown[] = []
      const r = playProgression(starter, ALL, runs, 101, (id, at) => {
        if (!PG_LEADERS[id]) return
        if (process.env.PG_DUMP) dump.push({ id, at: structuredClone(at) })
        seen[id] = (seen[id] ?? 0) + 1
        wins[id] ??= {}
        // each arrival state is replayed PG_REPLAYS times per policy (different seeds), so a rate is a mean over
        // runs x replays: at 40 runs a single replay's rate wanders +-7 points, which no 70-90 window survives
        for (let rep = 0; rep < PG_REPLAYS; rep++) POLICIES.forEach((p, k) => { wins[id][p] = (wins[id][p] ?? 0) + (replayFight(id, starter, at, p, 2000 + at.run * 31 + k + rep * 7919) ? 1 / PG_REPLAYS : 0) })
      })
      const lines: string[] = []
      for (const [at, lv] of r.arrivals) if (POSTGAME.some((s) => s.kind === 'arrive' && s.at === at)) lines.push(`  arrive ${at}: Lv${median(lv)} (${Math.min(...lv)}-${Math.max(...lv)}) band ${r.bands.get(at)!.join('-')}, party e.g. ${r.parties.get(at)![0]}`)
      for (const f of r.fights.values()) if (PG_LEGENDARY.has(f.id)) lines.push(`  ${f.id}: ${Math.round((100 * f.firstTry) / f.runs)}% first try`)
      for (const id of Object.keys(PG_LEADERS)) {
        const n = seen[id] ?? 0
        const rate = (p: PlayerPolicy) => (wins[id]?.[p] ?? 0) / Math.max(1, n)
        lines.push(`  ${id}: sensible ${Math.round(100 * rate('smart'))}%, spam ${Math.round(100 * rate('spam'))}%, careless ${Math.round(100 * rate('careless'))}%, mash ${Math.round(100 * rate('mash'))}%`)
        expect(n, `${id} reached`).toBe(runs)
        expect.soft(rate('smart'), `${starter} ${id} sensible`).toBeGreaterThanOrEqual(0.7)
        expect.soft(rate('smart'), `${starter} ${id} sensible (not a pushover)`).toBeLessThanOrEqual(PG_PEAK_MAX[id] ?? 0.9)
        if (PG_LEADERS[id].rule) expect.soft(rate('spam'), `${starter} ${id} ignoring the arena rule`).toBeLessThan(0.35)
        expect.soft(rate('careless'), `${starter} ${id} careless`).toBeLessThan(0.5)
      }
      console.log(`${starter} (post-game)\n${lines.join('\n')}`)
      if (process.env.PG_DUMP) writeFileSync(`${process.env.PG_DUMP}_${starter}.json`, JSON.stringify(dump))
      for (const f of r.fights.values()) {
        if (!PG_LEGENDARY.has(f.id)) continue
        expect.soft(f.firstTry / f.runs, `${starter} ${f.id} (legendary: fair)`).toBeGreaterThanOrEqual(0.5)
        expect.soft(f.firstTry / f.runs, `${starter} ${f.id} (legendary: hard)`).toBeLessThanOrEqual(0.85)
      }
      for (const [at, lv] of r.arrivals) {
        if (!POSTGAME.some((s) => s.kind === 'arrive' && s.at === at)) continue
        const [lo, hi] = r.bands.get(at)!
        expect.soft(median(lv), `${starter} arrives at ${at}`).toBeGreaterThanOrEqual(lo)
        expect.soft(median(lv), `${starter} arrives at ${at}`).toBeLessThanOrEqual(hi)
      }
    }, 600_000)
  }
})
