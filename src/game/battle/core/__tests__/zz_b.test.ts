import { it } from 'vitest'
import { createRng } from '../rng.ts'
import { createMon } from '../mon.ts'
import { Battle } from '../battle.ts'
import { trainerBattleRequest } from '../requests.ts'
it('eliza dmg', () => {
  const out: string[] = []
  for (let i = 0; i < 5; i++) {
    const rng = createRng(9 + i * 17)
    const party = [createMon('claude_sonnet', 24, rng, { moves: ['warm_nudge', 'embed', 'artifact', 'extended_thinking'] })]
    const b = new Battle({ request: trainerBattleRequest('gym3_c', rng), party, bag: {}, rng })
    b.start()
    const ev = b.submit({ type: 'fight', moveIndex: 3 })
    for (const e of ev) if (e.type === 'damage') out.push(`${e.side}:${e.amount}/${e.maxHp}`)
    out.push('|')
  }
  console.log('DMG', out.join(' '))
}, 60000)
