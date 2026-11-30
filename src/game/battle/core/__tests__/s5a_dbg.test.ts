import { it } from 'vitest'
import { Battle } from '../battle.ts'
import { createRng } from '../rng.ts'
import { trainerBattleRequest } from '../requests.ts'
import { playerInput } from './gauntlet.ts'
import { playProgression } from './progression.ts'
import { STORY } from './progression.test.ts'
it('dbg', () => {
  const lastI = STORY.findIndex((s) => s.kind === 'trainer' && s.id === 'gym7_leader')
  let done = false
  playProgression(process.env.S ?? 'glm', STORY.slice(0, lastI + 1), 1, 101, (id, at) => {
    if (id !== 'gym7_leader' || done) return
    done = true
    const rng = createRng(Number(process.env.SEED ?? 77))
    const party = at.party.map((m) => structuredClone(m))
    const bag = { ...at.bag }
    console.log(JSON.stringify(party.map((m) => [m.speciesId, m.level, m.hp, m.moves.map((x) => x.id)])), JSON.stringify(bag))
    const b = new Battle({ request: trainerBattleRequest('gym7_leader', rng), party, bag, rng, context: { badges: at.badges } })
    const ev = b.start()
    for (let i = 0; i < 300 && b.getPrompt().kind !== 'end'; i++) {
      const inp = playerInput(b, rng, (process.env.P ?? 'smart') as never, bag)
      const err = b.validate(inp)
      ev.push(...b.submit(err ? { type: 'fight', moveIndex: 0 } : inp))
    }
    const out: string[] = []
    for (const e of ev) if (e.type === 'text') out.push((e as { text: string }).text); else if (e.type === 'damage') out.push(`  dmg ${e.side} ${e.amount} ${e.hpAfter}/${e.maxHp}`)
    console.log(out.join('\n'))
  })
})
