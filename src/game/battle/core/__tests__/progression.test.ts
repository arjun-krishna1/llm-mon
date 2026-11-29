// Level curve / pacing lock (FIX-S2). A typical player - the starter plus two catches, every
// trainer fought once in story order, a few wild battles where the path crosses grass, no
// deliberate grinding - must win every fight on the first try at least 85% of the time and
// reach each town inside the STORY_BIBLE §9 / BUILD_PLAN level band, with each of the three
// starters. Later stages append their fights to STORY so pacing can't break silently.
// Report: npx vitest run progression --silent=false

import { describe, expect, it } from 'vitest'
import { STARTER_IDS } from '../../../data/index.ts'
import { median, playProgression, type Step } from './progression.ts'

const RUNS = 60

export const STORY: Step[] = [
  // ── the slice: Hayes Valley → Route 101 → SoMa Node
  { kind: 'items', bag: { patch: 1 } }, // the moving box
  { kind: 'tutorial' },
  { kind: 'items', bag: { prompt_orb: 5 } },
  { kind: 'wild', table: 'route_101', n: 2 },
  { kind: 'catch', species: 'gemma_4', level: 3 },
  { kind: 'items', bag: { patch: 2 } }, // the ground and hidden Patches
  { kind: 'heal' }, // the hiker
  { kind: 'trainer', id: 'route_101_a' },
  { kind: 'trainer', id: 'route_101_b' },
  { kind: 'wild', table: 'route_101_north', n: 1 },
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
]

describe('progression: a typical player, no grinding', () => {
  for (const starter of STARTER_IDS) {
    it(`${starter}: every fight won first try >= 85%, arrival levels in band`, () => {
      const r = playProgression(starter, STORY, RUNS, 101)
      const lines: string[] = []
      for (const [at, lv] of r.arrivals) lines.push(`  arrive ${at}: Lv${median(lv)} (${Math.min(...lv)}-${Math.max(...lv)}) band ${r.bands.get(at)!.join('-')}, party e.g. ${r.parties.get(at)![0]}`)
      for (const f of r.fights.values()) lines.push(`  ${f.id}: ${Math.round((100 * f.firstTry) / f.runs)}% first try (${f.attempts}/${f.runs} attempts)`)
      console.log(`${starter}\n${lines.join('\n')}`)
      for (const f of r.fights.values()) expect.soft(f.firstTry / f.runs, `${starter} ${f.id}`).toBeGreaterThanOrEqual(0.85)
      for (const [at, lv] of r.arrivals) {
        const [lo, hi] = r.bands.get(at)!
        expect.soft(median(lv), `${starter} arrives at ${at}`).toBeGreaterThanOrEqual(lo)
        expect.soft(median(lv), `${starter} arrives at ${at}`).toBeLessThanOrEqual(hi)
      }
    }, 120_000)
  }
})
