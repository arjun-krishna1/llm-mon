import { it } from 'vitest'
import { createRng } from '../rng.ts'
import { createMon } from '../mon.ts'
import { fight } from './gauntlet.ts'
it('bengio', () => {
  for (const [lead, rest] of [['claude_sonnet', 26], ['glm_plus', 26], ['gpt_5_5_thinking', 26]] as const) {
    let w = 0
    for (let i = 0; i < 200; i++) {
      const rng = createRng(9 + i * 17)
      const party = [createMon(lead, rest, rng), createMon('gpt_5_5', 14, rng), createMon('claude_haiku', 18, rng), createMon('sigmoid', 14, rng)]
      if (fight('gym3_leader', party, rng, 'smart', { big_patch: 2, patch: 2 }).win) w++
    }
    console.log('BENGIO', lead, w / 2)
  }
}, 60000)
