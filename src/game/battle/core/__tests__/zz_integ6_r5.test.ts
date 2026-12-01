import { it } from 'vitest'
import { createMon } from '../mon.ts'
import { createRng } from '../rng.ts'
import { replayFight } from './progression.ts'
it('r5', () => {
  for (const bag of [{ max_patch: 3 }, { max_patch: 3, big_patch: 3 }, { max_patch: 10, big_patch: 8 }]) {
    let w = 0
    for (let i = 0; i < 60; i++) {
      const rng = createRng(77 + i)
      const party = [createMon('claude_opus', 61, rng, { moves: ['reward_model', 'embed', 'attend', 'extended_thinking'] }), createMon('transformer_base', 60, rng, { moves: ['attend', 'forget_gate', 'next_token', 'knowledge_transfer'] }), createMon('gru', 60, rng, { moves: ['recur', 'forget_gate', 'next_token', 'long_memory'] }), createMon('kimi', 60, rng), createMon('transformer_base', 60, rng, { moves: ['attend', 'forget_gate', 'next_token', 'knowledge_transfer'] }), createMon('gelu', 60, rng, { moves: ['attend', 'smooth_curve', 'rectify', 'brute_force'] })]
      for (const m of party) m.bond = 200
      if (replayFight('rival_yilong5_*', 'claude_fable', { party, bag, badges: [] }, 'smart', 1000 + i)) w++
    }
    console.log(JSON.stringify(bag), w, '/ 60')
  }
})
