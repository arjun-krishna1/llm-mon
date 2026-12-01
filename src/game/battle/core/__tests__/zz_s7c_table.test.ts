// S7C scratch (delete before hand-back): the whole-game leader-class table. Every leader-class fight replayed at the
// typical player's real arrival party (progression.ts probe): sensible / rule-ignoring / careless / typical first try.
import { describe, it } from 'vitest'
import { STARTER_IDS } from '../../../data/index.ts'
import { median, playProgression, replayFight, replayTypical } from './progression.ts'
import { STORY } from './progression.test.ts'
import { finaleWholeFight } from './finaleSim.ts'
import type { PlayerPolicy } from './gauntlet.ts'

const RUNS = Number(process.env.S7C_RUNS ?? 60)
const FIGHTS = ['rival_yilong_*', 'gym1_leader', 'overfit_admin', 'gym2_leader', 'rival_yilong2_*', 'overfit_quota', 'gym3_leader', 'gym4_leader', 'sfo_admin',
  'rival_yilong3_*', 'gym5_leader', 'h401_admin', 'gym6_leader', 'gym7_leader', 'rival_yilong4_*', 'gym8_leader', 'cd_admin_a', 'cd_admin_b',
  'rival_yilong5_*', 'league_radford', 'league_howard', 'league_li', 'league_russell', 'champion_karpathy']
const POL: PlayerPolicy[] = ['smart', 'spam', 'careless']

describe('s7c table', () => {
  for (const starter of STARTER_IDS) {
    it(starter, () => {
      const w: Record<string, number[]> = {}
      const lv: Record<string, number[]> = {}
      const team: Record<string, string> = {}
      let fin = 0
      let n = 0
      playProgression(starter, STORY, RUNS, 101, (id, at) => {
        if (id === 'finale') {
          n++
          if (finaleWholeFight(at.party, at.bag, 'tools', 100 + at.run * 7).win) fin++
          lv.finale = [...(lv.finale ?? []), at.party.find((m) => m.uid.startsWith(`${starter}-`))?.level ?? 0]
          team.finale ??= at.party.map((m) => m.level).sort((a, b) => b - a).join('/')
          return
        }
        if (!FIGHTS.includes(id)) return
        w[id] ??= [0, 0, 0, 0, 0]
        w[id][0]++
        POL.forEach((p, k) => { if (replayFight(id, starter, at, p, 1000 + at.run * 31 + k)) w[id][k + 1]++ })
        if (replayTypical(id, starter, at, 5000 + at.run * 13)) w[id][4]++
        const st = at.party.find((m) => m.uid.startsWith(`${starter}-`))
        lv[id] = [...(lv[id] ?? []), st?.level ?? 0]
        team[id] ??= at.party.map((m) => m.level).sort((a, b) => b - a).join('/')
      })
      const pc = (x: number, d: number) => Math.round((100 * x) / Math.max(1, d))
      const lines = FIGHTS.map((id) => { const r = w[id] ?? [0, 0, 0, 0, 0]; return `ROW ${starter} ${id} n=${r[0]} sensible=${pc(r[1], r[0])} spam=${pc(r[2], r[0])} careless=${pc(r[3], r[0])} typical=${pc(r[4], r[0])} lv=${median(lv[id] ?? [0])} team=${team[id]}` })
      lines.push(`ROW ${starter} finale n=${n} sensible=${pc(fin, n)} lv=${median(lv.finale ?? [0])} team=${team.finale}`)
      console.log(lines.join('\n'))
    }, 1_200_000)
  }
})
