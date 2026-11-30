import { it } from 'vitest'
import { createRng } from '../rng.ts'
import { createMon } from '../mon.ts'
import { Battle } from '../battle.ts'
import { trainerBattleRequest } from '../requests.ts'
import { playerInput } from './gauntlet.ts'
it('bengio', () => {
  let w = 0
  let turns = 0
  for (let i = 0; i < 200; i++) {
    const rng = createRng(9 + i * 17)
    const party = [createMon('sigmoid', 14, rng), createMon('claude_sonnet', 26, rng, { moves: ['warm_nudge', 'embed', 'artifact', 'extended_thinking'] }), createMon('claude_haiku', 18, rng), createMon('gpt_5_5', 14, rng)]
    const bag = {}
    const b = new Battle({ request: trainerBattleRequest('gym3_leader', rng), party, bag, rng })
    b.start()
    let first = true
    for (let k = 0; k < 400 && b.getPrompt().kind !== 'end'; k++) {
      let inp = playerInput(b, rng, 'smart', bag)
      if (first && b.getPrompt().kind === 'action') { inp = { type: 'switch', partyIndex: 1 }; first = false }
      b.submit(b.validate(inp) ? { type: 'fight', moveIndex: 0 } : inp)
    }
    if (b.result!.outcome === 'win') w++
    turns += b.turn
  }
  console.log('BENGIO swap', w / 2, turns / 200)
}, 60000)
