// TEMPORARY (CONTENT-S6A tuning; deleted before hand-back)
import { it } from 'vitest'
import { STORY } from './battle/core/__tests__/progression.test.ts'
import { median, playProgression, replayFight } from './battle/core/__tests__/progression.ts'
const RUNS = Number(process.env.RUNS ?? 20)
const STARTERS = (process.env.STARTERS ?? 'glm,claude_fable,gpt_5_5').split(',')
it('s6a tune', () => {
  const end = STORY.findIndex((s) => s.kind === 'arrive' && s.at === 'the League doors')
  for (const starter of STARTERS) {
    const wins: Record<string, number> = {}
    let n = 0
    const r = playProgression(starter, STORY.slice(0, end + 1), RUNS, 101, (id, at) => {
      if (id !== 'rival_yilong5_*') return
      n++
      ;['smart', 'spam', 'careless', 'mash'].forEach((p, k) => { wins[p] = (wins[p] ?? 0) + (replayFight(id, starter, at, p as any, 1000 + at.run * 31 + k) ? 1 : 0) })
    })
    const lines = [starter]
    for (const [at, lv] of r.arrivals) if (['the end of Act 3', 'Victory Road', 'the Halfway Hut', 'Yilong 5', 'the League doors'].includes(at)) lines.push(`  arrive ${at}: ${median(lv)} (${Math.min(...lv)}-${Math.max(...lv)}) e.g. ${r.parties.get(at)![0]}`)
    for (const f of r.fights.values()) if (/vr_|yilong5/.test(f.id)) lines.push(`  ${f.id}: ${Math.round(100 * f.firstTry / f.runs)}%`)
    lines.push('  rival5 ' + Object.entries(wins).map(([p, w]) => `${p} ${Math.round(100 * w / Math.max(1, n))}%`).join(' '))
    console.log(lines.join('\n'))
  }
}, 1_200_000)
import { Battle } from './battle/core/battle.ts'
import { createRng } from './battle/core/rng.ts'
import { trainerBattleRequest } from './battle/core/requests.ts'
import { playerInput } from './battle/core/__tests__/gauntlet.ts'
import { calcStats } from './battle/core/mon.ts'
it('s6a transcript', () => {
  const id = process.env.FIGHT ?? 'rival_yilong5_*'
  const starter = process.env.STARTERS?.split(',')[0] ?? 'gpt_5_5'
  const end = STORY.findIndex((s) => s.kind === 'arrive' && s.at === 'the League doors')
  let done = false
  playProgression(starter, STORY.slice(0, end + 1), 1, Number(process.env.SEED ?? 101), (fid, at) => {
    if (fid !== id || done) return
    done = true
    const rng = createRng(1000)
    const party = at.party.map((m) => structuredClone(m)); const si = party.findIndex((m) => m.uid.startsWith(starter + '-')); if (si > 0) [party[0], party[si]] = [party[si], party[0]]
    const bag = { ...at.bag }
    console.log('PARTY', party.map((m) => `${m.speciesId} L${m.level} ${m.hp}/${calcStats(m).hp} [${m.moves.map((x) => x.id).join(',')}]`).join('\n      '), '\nBAG', JSON.stringify(bag))
    const b = new Battle({ request: trainerBattleRequest(id.replace('*', starter), rng), party, bag, rng, context: { badges: at.badges, expShare: true } })
    const out: string[] = []
    const dump = (ev: any[]) => { for (const e of ev) if (e.type === 'text') out.push('  ' + e.text); else if (e.type === 'damage') out.push(`    [${e.side} -${e.amount} ${e.hpAfter}/${e.maxHp}]`) }
    dump(b.start())
    for (let k = 0; k < 300 && b.getPrompt().kind !== 'end'; k++) {
      const inp = playerInput(b, rng, 'smart', bag)
      out.push(`> T${b.turn + 1} ${JSON.stringify(inp)}`)
      const err = b.validate(inp)
      dump(b.submit(err ? { type: 'fight', moveIndex: 0 } : inp))
    }
    out.push('RESULT ' + b.result?.outcome)
    console.log(out.join('\n'))
  })
}, 600_000)
