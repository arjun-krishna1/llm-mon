// CONTENT's Route 101 rival fight uses rival_yilong_<player starter> (and _rematch):
// he must carry the starter that beats yours plus Grok, with his own art.
import { describe, expect, it } from 'vitest'
import { RIVAL_STARTER_FOR, TRAINERS } from '../../data/trainers'

describe('rival Yilong trainer data used by rival.ts', () => {
  for (const mine of ['claude_fable', 'gpt_5_5', 'glm']) {
    for (const rematch of [false, true]) {
      const id = `rival_yilong_${mine}${rematch ? '_rematch' : ''}`
      it(id, () => {
        const t = TRAINERS[id]
        expect(t, id).toBeTruthy()
        const species = t.party.map((p) => p.speciesId)
        expect(species).toContain(RIVAL_STARTER_FOR[mine])
        expect(species).toContain('grok')
        expect(species).not.toContain(mine)
        expect(t.name).toBe('Yilong')
        expect(t.sprite).toBe('yilong_front')
      })
    }
  }
})
