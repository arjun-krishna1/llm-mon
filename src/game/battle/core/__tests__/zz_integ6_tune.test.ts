// INTEG-S6 scratch tuner (DELETE before hand-back).
// PROG_TUNE=1 STARTER=glm RUNS=30 npx vitest run src/game/battle/core/__tests__/zz_integ6_tune.test.ts --silent=false
import { it } from 'vitest'
import { median, playProgression, replayFight, replayTypical } from './progression.ts'
import { getTrainer } from '../../../data/index.ts'
import { LEADERS, STORY } from './progression.test.ts'
import type { PlayerPolicy } from './gauntlet.ts'
import { finaleWholeFight, finaleSegment, restoreMon } from './finaleSim.ts'
import { createRng } from '../rng.ts'
import { calcStats } from '../mon.ts'

const RUNS = Number(process.env.RUNS ?? 30)
const STARTER = process.env.STARTER ?? 'glm'
const FROM = process.env.FROM ?? 'the end of Act 3'
const FIN = Number(process.env.FIN ?? 0)
const REP = Number(process.env.REP ?? 3)
// VARIANTS='[[["gelu",56,{}],...],...]' alternative parties for the DIAG trainer, scored by the typical player's first try
const VARIANTS: Array<Array<{ speciesId: string; level: number }>> = JSON.parse(process.env.VARIANTS ?? '[]').map((v: Array<[string, number, object?]>) => v.map(([speciesId, level, x]) => ({ speciesId, level, ...(x ?? {}) })))

it('integ6 tune', () => {
  if (process.env.PLV) process.env.PLV.split(',').forEach((lv, i) => { getTrainer(`proxy_final_${i + 1}`).party[0].level = Number(lv) })
  if (process.env.PARM) for (let n = 1; n <= 4; n++) { const r = getTrainer(`proxy_final_${n}`).arena!.find((x) => x.id === 'proxy_finale')!; r.params = { ...r.params, ...JSON.parse(process.env.PARM) } }
  if (process.env.ARENA) { const [tid, rid, json] = process.env.ARENA.split('|'); const r = getTrainer(tid).arena!.find((x) => x.id === rid)!; r.params = { ...r.params, ...JSON.parse(json) } }
  const steps = [...STORY]
  if (!FIN) steps.splice(steps.findIndex((x) => x.kind === 'probe'), 1)
  const POL: PlayerPolicy[] = ['smart', 'spam', 'careless', 'mash']
  const wins: Record<string, Record<string, number>> = {}
  const seen: Record<string, number> = {}
  const fin = { tools: 0, notools: 0, careless: 0, n: 0, lost: [0, 0, 0, 0, 0], omit: {} as Record<string, number> }
  const S6 = process.env.LEADS ? process.env.LEADS.split(',') : ['rival_yilong5_*', 'league_radford', 'league_howard', 'league_li', 'league_russell', 'champion_karpathy']
  const parties: string[] = []
  const diag = { n: 0, w: 0, parties: [] as string[], v: [] as number[], g: [] as number[][] }
  const r = playProgression(STARTER, steps, RUNS, 101, (id, at) => {
    if (id === 'finale') {
      fin.n++
      parties.push(at.party.map((m) => `${m.speciesId}:${m.level}:b${m.bond}`).join(" "))
      const a = finaleWholeFight(at.party, at.bag, 'tools', 100 + at.run * 7)
      if (a.win) fin.tools++
      else fin.lost[a.lost]++
      if (finaleWholeFight(at.party, at.bag, 'notools', 300 + at.run * 7).win) fin.notools++
      if (finaleWholeFight(at.party, at.bag, 'careless', 500 + at.run * 7).win) fin.careless++
      if (process.env.DIAGF && at.run === 0) {
        const party = at.party.map((m) => structuredClone(m))
        party.forEach(restoreMon)
        const r = finaleSegment(Number(process.env.DIAGF), party, createRng(77), 'tools', { ...at.bag })
        console.log(r.events.map((e) => (e.type === 'text' ? e.text : e.type === 'damage' ? `   [dmg ${e.side} ${e.amount}]` : '')).filter(Boolean).join('\n'))
      }
      for (let n = 1; n <= 4; n++) for (const st of ['tools', 'notools'] as const) {
        const party = at.party.map((m) => structuredClone(m))
        party.forEach(restoreMon)
        const bag = { ...at.bag }
        if (st === 'notools') for (const t of ['tool_heldout', 'tool_schedule', 'tool_adapter']) delete bag[t]
        const k = `${st}${n}`
        fin.omit[k] = (fin.omit[k] ?? 0) + (finaleSegment(n, party, createRng(900 + at.run * 13 + n), st, bag).win ? 1 : 0)
      }
      if (FIN > 1) for (const o of ['tool_heldout', 'tool_schedule', 'tool_adapter', 'probe']) fin.omit[o] = (fin.omit[o] ?? 0) + (finaleWholeFight(at.party, at.bag, 'tools', 700 + at.run * 7, { omit: [o] }).win ? 1 : 0)
      return
    }
    if (process.env.DIAG && id === process.env.DIAG) {
      diag.n++
      if (replayFight(id, STARTER, at, 'smart', 1000 + at.run)) diag.w++
      const tr = getTrainer(id.replace('*', STARTER))
      const orig = tr.party
      if (process.env.LVLS && !VARIANTS.length) for (const L of JSON.parse(process.env.LVLS) as Array<number[] | { lv: number[]; iv?: number }>) {
        const lv = Array.isArray(L) ? L : L.lv
        const ivx = Array.isArray(L) ? undefined : (L.iv as number | number[] | undefined)
        VARIANTS.push(orig.map((m, i) => {
          const ivn = Array.isArray(ivx) ? ivx[i] : ivx
          return { ...m, level: lv[i], ...(ivn !== undefined ? { ivs: { hp: ivn, atk: ivn, def: ivn, spa: ivn, spd: ivn, spe: ivn } } : {}) }
        }))
      }
      VARIANTS.forEach((v, k) => {
        tr.party = v
        if (process.env.GATEVAR) {
          POL.forEach((p, q) => { diag.g[k] ??= [0, 0, 0, 0]; diag.g[k][q] += replayFight(id, STARTER, at, p, 1000 + at.run * 31 + q) ? 1 : 0 })
          return
        }
        let w = 0
        for (let r = 0; r < REP; r++) if (replayTypical(id, STARTER, at, 5000 + at.run * 97 + r)) w++
        diag.v[k] = (diag.v[k] ?? 0) + w / REP
      })
      tr.party = orig
      if (diag.n <= 3) diag.parties.push(at.party.map((m) => `${m.speciesId}:${m.level}:${Math.round((100 * m.hp) / calcStats(m).hp)}% [${m.moves.map((x) => x.id).join(',')}]`).join('\n     '))
      return
    }
    if (!LEADERS[id] || !S6.includes(id) || process.env.NOLEAD) return
    seen[id] = (seen[id] ?? 0) + 1
    wins[id] ??= {}
    POL.forEach((p, k) => { wins[id][p] = (wins[id][p] ?? 0) + (replayFight(id, STARTER, at, p, 1000 + at.run * 31 + k) ? 1 : 0) })
  })
  const out: string[] = [STARTER]
  let on = false
  for (const [at, lv] of r.arrivals) {
    if (at === FROM) on = true
    if (on) out.push(`  arrive ${at}: Lv${median(lv)} (${Math.min(...lv)}-${Math.max(...lv)}) band ${r.bands.get(at)!.join('-')}, party e.g. ${r.parties.get(at)![0]}`)
  }
  let fon = false
  for (const f of r.fights.values()) {
    if (f.id.startsWith('vr_') || f.id.includes('vr_')) fon = true
    if (fon) out.push(`  ${f.id}: ${Math.round((100 * f.firstTry) / f.runs)}% first try (${f.attempts}/${f.runs})`)
  }
  for (const id of S6) if (seen[id]) out.push(`  GATE ${id}: ${POL.map((p) => `${p} ${Math.round((100 * (wins[id][p] ?? 0)) / seen[id])}`).join(' / ')}`)
  if (fin.n) {
    out.push(`  FINALE tools ${Math.round((100 * fin.tools) / fin.n)} (lost at ${fin.lost.slice(1).join('/')}), notools ${Math.round((100 * fin.notools) / fin.n)}, careless ${Math.round((100 * fin.careless) / fin.n)}`)
    out.push(`  FINALE omit ${Object.entries(fin.omit).map(([k, v]) => `${k} ${Math.round((100 * v) / fin.n)}`).join(' / ')}`)
    out.push(`  party e.g. ${parties[0]}`)
  }
  VARIANTS.forEach((v, k) => out.push(`  VARIANT ${k} ${v.map((m) => `${m.speciesId}:${m.level}`).join(' ')}: ${process.env.GATEVAR ? diag.g[k].map((x) => Math.round((100 * x) / diag.n)).join('/') : `${Math.round((100 * diag.v[k]) / diag.n)}%`}`))
  if (diag.n) out.push(`  DIAG ${process.env.DIAG} starter-lead smart ${Math.round((100 * diag.w) / diag.n)}%\n     ${diag.parties.join('\n   --\n     ')}`)
  console.log(out.join('\n'))
}, 1_800_000)
