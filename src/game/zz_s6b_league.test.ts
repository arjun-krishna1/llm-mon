import { it } from 'vitest'
import { STORY, LEADERS } from './battle/core/__tests__/progression.test.ts'
import { median, playProgression, replayFight } from './battle/core/__tests__/progression.ts'
const RUNS = Number(process.env.RUNS ?? 20)
const STARTERS = (process.env.STARTERS ?? 'glm,claude_fable,gpt_5_5').split(',')
const ONLY = (process.env.ONLY ?? 'league_radford,league_howard,league_li,league_russell,champion_karpathy').split(',')
it('s6b league probe', () => {
  for (const starter of STARTERS) {
    const wins: Record<string, Record<string, number>> = {}
    const seen: Record<string, number> = {}
    const parties: Record<string, string[]> = {}
    const r = playProgression(starter, STORY, RUNS, 101, (id, at) => {
      if (!ONLY.includes(id)) return
      seen[id] = (seen[id] ?? 0) + 1
      wins[id] ??= {}
      ;(parties[id] ??= []).push(at.party.map((m) => `${m.speciesId}:${m.level}:${Math.round(100 * m.hp / Math.max(1, (m as any).hp ? 1 : 1))}`).slice(0, 3).join(' '))
      ;['smart', 'spam', 'careless', 'mash'].forEach((p, k) => { wins[id][p] = (wins[id][p] ?? 0) + (replayFight(id, starter, at, p as any, 1000 + at.run * 31 + k) ? 1 : 0) })
    })
    const lines = [starter]
    for (const at of ['the League', 'Karpathy', 'the end of Act 3']) { const lv = r.arrivals.get(at); if (lv) lines.push(`  arrive ${at}: ${median(lv)} (${Math.min(...lv)}-${Math.max(...lv)}) e.g. ${r.parties.get(at)![0]}`) }
    for (const id of ONLY) {
      const n = seen[id] ?? 0
      const f = r.fights.get(id)
      lines.push(`  ${id}: typical first try ${f ? Math.round(100 * f.firstTry / f.runs) : '-'}% | ` + ['smart', 'spam', 'careless', 'mash'].map((p) => `${p} ${Math.round(100 * (wins[id]?.[p] ?? 0) / Math.max(1, n))}%`).join(' '))
    }
    console.log(lines.join('\n'))
  }
}, 1_200_000)
import { Battle } from './battle/core/battle.ts'
import { createRng } from './battle/core/rng.ts'
import { trainerBattleRequest } from './battle/core/requests.ts'
import { playerInput } from './battle/core/__tests__/gauntlet.ts'
import { calcStats } from './battle/core/mon.ts'
it('s6b transcript', () => {
  const id = process.env.FIGHT ?? 'league_howard'
  const starter = process.env.STARTERS?.split(',')[0] ?? 'glm'
  const policy = (process.env.POLICY ?? 'smart') as any
  let done = false
  playProgression(starter, STORY, 1, Number(process.env.SEED ?? 101), (fid, at) => {
    if (fid !== id || done) return
    done = true
    const rng = createRng(1000)
    const party = at.party.map((m) => structuredClone(m)); const si = party.findIndex((m) => m.uid.startsWith(starter + '-')); if (si > 0) [party[0], party[si]] = [party[si], party[0]]
    const bag = { ...at.bag }
    console.log('PARTY', party.map((m) => `${m.speciesId} L${m.level} ${m.hp}/${calcStats(m).hp} [${m.moves.map((x) => x.id).join(',')}] bond ${m.bond}`).join('\n      '), '\nBAG', JSON.stringify(bag))
    const b = new Battle({ request: trainerBattleRequest(id.replace('*', starter), rng), party, bag, rng, context: { badges: at.badges } })
    const out: string[] = []
    const dump = (ev: any[]) => { for (const e of ev) if (e.type === 'text') out.push('  ' + e.text); else if (e.type === 'damage') out.push(`    [${e.side} -${e.amount} ${e.hpAfter}/${e.maxHp}${e.source !== 'move' ? ' ' + e.source : ''}]`) }
    dump(b.start())
    for (let k = 0; k < 300 && b.getPrompt().kind !== 'end'; k++) {
      const inp = playerInput(b, rng, policy, bag)
      out.push(`> T${b.turn + 1} ${JSON.stringify(inp)}`)
      const err = b.validate(inp)
      dump(b.submit(err ? { type: 'fight', moveIndex: 0 } : inp))
    }
    out.push('RESULT ' + b.result?.outcome)
    console.log(out.join('\n'))
  })
}, 600_000)
it('s6b where', () => {
  const id = process.env.FIGHT ?? 'champion_karpathy'
  const starter = process.env.STARTERS?.split(',')[0] ?? 'glm'
  const N = Number(process.env.RUNS ?? 20)
  const res: Record<string, { lostAt: number[]; dmgTaken: number[]; turns: number[] }> = {}
  playProgression(starter, STORY, N, 101, (fid, at) => {
    if (fid !== id) return
    for (const policy of ['smart', 'spam']) {
      const rng = createRng(1000 + at.run * 31)
      const party = at.party.map((m) => structuredClone(m)); const si = party.findIndex((m) => m.uid.startsWith(starter + '-')); if (si > 0) [party[0], party[si]] = [party[si], party[0]]
      const bag = { ...at.bag }
      const b = new Battle({ request: trainerBattleRequest(id, rng), party, bag, rng, context: { badges: at.badges } })
      b.start()
      const r = (res[policy] ??= { lostAt: [0, 0, 0, 0, 0, 0, 0], dmgTaken: [0, 0, 0, 0, 0, 0, 0], turns: [0, 0, 0, 0, 0, 0, 0] })
      for (let k = 0; k < 400 && b.getPrompt().kind !== 'end'; k++) {
        const q = b.getView().enemy.partyIndex
        if (q === 5 && !(r as any).seen6) { (r as any).seen6 = true; const pv = b.getView().playerParty; (r as any).at6 = ((r as any).at6 ?? []); (r as any).at6.push(pv.map((m: any) => Math.round(100 * m.hp / m.maxHp)).join('/')) }
        const inp = playerInput(b, rng, policy as any, bag)
        const ev = b.submit(b.validate(inp) ? { type: 'fight', moveIndex: 0 } : inp)
        r.dmgTaken[q] += ev.filter((e: any) => e.type === 'damage' && e.side === 'player').reduce((a: number, e: any) => a + e.amount, 0)
        r.turns[q]++
      }
      ;(r as any).seen6 = false
      if (b.result?.outcome !== 'win') r.lostAt[b.getView().enemy.partyIndex]++
      else r.lostAt[6]++
    }
  })
  for (const [p, r] of Object.entries(res)) console.log(starter, p, 'lostAt(q1..6,win)', r.lostAt.join(' '), '| dmgTaken/run', r.dmgTaken.map((d) => Math.round(d / N)).join(' '), '| turns/run', r.turns.map((d) => (d / N).toFixed(1)).join(' '), '\n   at Q6:', ((r as any).at6 ?? []).slice(0, 8).join('  '))
}, 600_000)
