import { it } from 'vitest'
import { Battle } from '../battle.ts'
import { createMon } from '../mon.ts'
import { createRng } from '../rng.ts'
import { STARTER_IDS } from '../../../data/index.ts'
import { buildTeam, playerInput, type PlayerPolicy } from './gauntlet.ts'
const SP = process.env.SP ?? 'proxy_mascot'
const LV = Number(process.env.LV ?? 56)
it('vault', () => {
  const out: string[] = []
  for (const starter of STARTER_IDS) for (const pol of ['smart', 'careless', 'mash'] as PlayerPolicy[]) for (const lamp of [true, false]) {
    let w = 0, upl = 0
    for (let i = 0; i < 60; i++) {
      const rng = createRng(100 + i * 7)
      const party = buildTeam(starter, 56, ['relu', 'kimi', 'gru', 'lstm', 'lstm'], 51, rng)
      for (const m of party) m.hp = Math.ceil(m.hp * (pol === 'smart' ? 1 : 0.7))
      const req = { kind: 'scripted' as const, enemyParty: [createMon(SP, LV, rng)], canRun: false, canCatch: false, background: 'x', fleeOnDefeat: true, scriptWhiteOut: true, aiTier: 'champion' as const,
        arena: [{ id: 'eval_light' }, { id: 'uplink', params: { turns: 9, moves: ['small_talk', 'warm_nudge', 'score_hack', 'leaderboard'] } }] }
      const bag = pol === 'smart' ? { big_patch: 3, max_patch: 2 } : {}
      const b = new Battle({ request: req, party, bag, rng, context: { evalLight: lamp } })
      b.start()
      let texts = ''
      for (let k = 0; k < 300 && b.getPrompt().kind !== 'end'; k++) {
        const inp = playerInput(b, rng, pol, bag)
        const ev = b.validate(inp) ? b.submit({ type: 'fight', moveIndex: Math.max(0, b.getView().player.moves.findIndex((m) => m.pp > 0)) }) : b.submit(inp)
        texts += ev.filter((e) => e.type === 'text').map((e) => (e as { text: string }).text).join(' ')
      }
      if (b.result?.outcome === 'win') w++
      if (/UPLINK: 100%/.test(texts)) upl++
    }
    out.push(`${starter} ${pol} lamp=${lamp}: win ${Math.round(w / 0.6)}% (uplink losses ${upl})`)
  }
  console.log(out.join('\n'))
})
