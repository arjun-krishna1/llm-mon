import { it } from 'vitest'
import { createRng } from '../rng.ts'
import { Battle } from '../battle.ts'
import { trainerBattleRequest } from '../requests.ts'
import { buildTeam, playerInput } from './gauntlet.ts'
it('trace', () => {
  const rng = createRng(Number(process.env.SEED ?? 5))
  const party = buildTeam(process.env.ST ?? 'glm', Number(process.env.LV ?? 12), (process.env.CATCH ?? 'sigmoid').split(','), Number(process.env.LV ?? 12) - 3, rng)
  const bag = { patch: 2 }
  const b = new Battle({ request: trainerBattleRequest(process.env.DIAG ?? 'gym1_leader', rng), party, bag, rng })
  const lines: string[] = []
  const log = (ev: any[]) => { for (const e of ev) if (e.type === 'message') lines.push(e.text); else if (e.type === 'damage') lines.push(`   dmg ${e.side} ${e.amount} hp->${e.hpAfter}`) }
  log(b.start())
  for (let i = 0; i < 300 && b.getPrompt().kind !== 'end'; i++) { const inp = playerInput(b, rng, 'smart', bag); log(b.submit(b.validate(inp) ? { type: 'fight', moveIndex: 0 } : inp)) }
  console.log(lines.join('\n'))
  console.log(party.map((m) => `${m.speciesId} L${m.level} ${m.moves.map((x) => x.id).join(',')}`).join('\n'))
})
