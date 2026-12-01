// INTEG-S6 scratch (DELETE)
import { it } from 'vitest'
import { Battle } from '../battle.ts'
import { createMon } from '../mon.ts'
import { createRng } from '../rng.ts'
import { trainerBattleRequest } from '../requests.ts'
import { playerInput } from './gauntlet.ts'
it('diag', () => {
  const spec = (process.env.PARTY ?? '').split(' ')
  const rng = createRng(Number(process.env.SEED ?? 1))
  const party = spec.map((x) => { const [id, lv, mv] = x.split(':'); return createMon(id, Number(lv), rng, mv ? { moves: mv.split(',') } : {}) })
  const bag: Record<string, number> = { max_patch: 3, big_patch: 3 }
  const b = new Battle({ request: trainerBattleRequest(process.env.T!, rng), party, bag, rng, context: { badges: [] } })
  const out: string[] = []
  const ev = b.start()
  const dump = (e: typeof ev) => { for (const x of e) { if (x.type === 'text') out.push(x.text); else if (x.type === 'damage') out.push(`   [dmg ${x.side} ${x.amount} -> ${x.hp}/${x.maxHp}${x.effectiveness && x.effectiveness !== 1 ? ' eff ' + x.effectiveness : ''}]`) } }
  dump(ev)
  for (let i = 0; i < 200 && b.getPrompt().kind !== 'end'; i++) { let inp = playerInput(b, rng, 'smart', bag); if (b.validate(inp)) inp = { type: 'fight', moveIndex: 0 }; dump(b.submit(inp)) }
  console.log(out.join('\n') + '\nRESULT ' + b.result?.outcome)
})
