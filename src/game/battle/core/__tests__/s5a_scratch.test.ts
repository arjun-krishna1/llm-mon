import { it } from 'vitest'
import { STARTER_IDS } from '../../../data/index.ts'
import { median, playProgression, replayFight } from './progression.ts'
import { STORY } from './progression.test.ts'
import type { PlayerPolicy } from './gauntlet.ts'
const RUNS = Number(process.env.S5A_RUNS ?? 20)
it('s5a scratch', () => {
  const first = STORY.findIndex((s) => s.kind === 'arrive' && s.at === 'Seattle')
  const lastI = STORY.findIndex((s) => s.kind === 'trainer' && s.id === 'gym7_leader')
  for (const starter of (process.env.S5A_STARTERS ?? STARTER_IDS.join(',')).split(',')) {
    const wins: Record<string, number> = {}
    const r = playProgression(starter, STORY.slice(0, lastI + 3), RUNS, 101, (id, at) => {
      if (id !== 'gym7_leader') return
      ;(['smart', 'spam', 'careless', 'mash'] as PlayerPolicy[]).forEach((p, k) => { wins[p] = (wins[p] ?? 0) + (replayFight(id, starter, at, p, 1000 + at.run * 31 + k) ? 1 : 0) })
    })
    const lines: string[] = []
    for (const [at, lv] of r.arrivals) if (STORY.findIndex((s) => s.kind === 'arrive' && s.at === at) >= first - 1) lines.push(`  arrive ${at}: Lv${median(lv)} party ${r.parties.get(at)![0]}`)
    for (const f of r.fights.values()) if (/sea_|gym7|probe/.test(f.id)) lines.push(`  ${f.id}: ${Math.round((100 * f.firstTry) / f.runs)}%`)
    lines.push(`  LEADER ${JSON.stringify(Object.fromEntries(Object.entries(wins).map(([k, v]) => [k, Math.round(100 * v / RUNS)])))}`)
    console.log(starter + '\n' + lines.join('\n'))
  }
}, 900_000)
