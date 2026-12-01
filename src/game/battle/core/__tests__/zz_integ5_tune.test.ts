// INTEG-S5 scratch tuning harness (DELETE before hand-back). TUNE=<json> overrides trainer parties:
// { "<trainerId>": [[species, level, { moves?, heldItem?, ivs? (number|object) }], ...] }, IDS=comma list of STORY ids to probe.
import { readFileSync } from 'node:fs'
import { it } from 'vitest'
import { STARTER_IDS, TRAINERS } from '../../../data/index.ts'
import { playProgression, replayFight, median } from './progression.ts'
import { calcStats } from '../mon.ts'
import { STORY } from './progression.test.ts'
import type { PlayerPolicy } from './gauntlet.ts'

const RUNS = Number(process.env.RUNS ?? 60)
const SEED = Number(process.env.SEED ?? 101)
const iv = (n: number) => ({ hp: n, atk: n, def: n, spa: n, spd: n, spe: n })

it('tune', () => {
  if (process.env.TUNE) {
    const o = JSON.parse(readFileSync(process.env.TUNE, 'utf8')) as Record<string, unknown>
    for (const [id, v] of Object.entries(o)) {
      const ids = id.endsWith('*') ? Object.keys(TRAINERS).filter((k) => k.startsWith(id.slice(0, -1))) : [id]
      for (const tid of ids) {
        const t = TRAINERS[tid] as unknown as Record<string, unknown>
        const vv = (Array.isArray(v) ? { party: v } : v) as Record<string, unknown>
        if (vv.party) {
          t.party = (vv.party as [string, number, Record<string, unknown>?][]).map(([speciesId, level, x]) => {
            const e: Record<string, unknown> = { speciesId, level, ...(x ?? {}) }
            if (typeof e.ivs === 'number') e.ivs = iv(e.ivs)
            if (e.spe0) { e.ivs = { ...(e.ivs as object), spe: 0 }; delete e.spe0 }
            return e
          })
        }
        const rest = { ...vv }
        delete rest.party
        Object.assign(t, rest)
      }
    }
  }
  const IDS = (process.env.IDS ?? 'gym7_leader').split(',')
  const last = Math.max(...IDS.map((id) => STORY.findIndex((s) => (s.kind === 'trainer' && s.id === id) || (s.kind === 'wild' && s.table === id))))
  const POL: PlayerPolicy[] = ['smart', 'spam', 'careless', 'mash']
  const out: string[] = []
  for (const starter of (process.env.STARTERS ?? STARTER_IDS.join(',')).split(',')) {
    const wins: Record<string, Record<string, number>> = {}
    const seen: Record<string, number> = {}
    const parties: Record<string, string[]> = {}
    const r = playProgression(starter, STORY.slice(0, last + 1), RUNS, SEED, (id, at) => {
      if (!IDS.includes(id)) return
      seen[id] = (seen[id] ?? 0) + 1
      wins[id] ??= {}
      ;(parties[id] ??= []).push(at.party.map((m) => `${m.level}:${Math.round(100 * m.hp / Math.max(1, calcStats(m).hp))}`).join('/') + ' ' + JSON.stringify(at.bag))
      POL.forEach((p, k) => { wins[id][p] = (wins[id][p] ?? 0) + (replayFight(id, starter, at, p, 1000 + at.run * 31 + k) ? 1 : 0) })
    })
    for (const id of IDS) {
      const f = r.fights.get(id) ?? r.fights.get(`wild ${id}`)
      const n = seen[id] ?? 0
      const pc = (p: string) => Math.round((100 * (wins[id]?.[p] ?? 0)) / Math.max(1, n))
      out.push(`${starter} ${id}: typical first ${f ? Math.round((100 * f.firstTry) / f.runs) : '-'}% | smart ${pc('smart')} spam ${pc('spam')} careless ${pc('careless')} mash ${pc('mash')} | party ${parties[id]?.[0] ?? ''}`)
    }
    for (const [at, lv] of r.arrivals) if (process.env.ARR) out.push(`   arrive ${at}: ${median(lv)} ${r.parties.get(at)![0]}`)
    for (const f of r.fights.values()) if (f.firstTry / f.runs < 0.85 && !IDS.includes(f.id)) out.push(`   LOW ${f.id} ${Math.round((100 * f.firstTry) / f.runs)}%`)
  }
  console.log(out.join('\n'))
}, 600_000)
