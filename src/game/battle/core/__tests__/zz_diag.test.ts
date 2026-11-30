import { it } from 'vitest'
import type { MonInstance } from '../../../types.ts'
import { STARTER_IDS } from '../../../data/index.ts'
import { playProgression } from './progression.ts'
import { STORY } from './progression.test.ts'
import { Battle } from '../battle.ts'
import { trainerBattleRequest } from '../requests.ts'
import { createRng } from '../rng.ts'
import { playerInput } from './gauntlet.ts'
const ID = process.env.DIAG_ID ?? 'gym6_leader'
const POL = (process.env.DIAG_POL ?? 'smart') as 'smart'
it('diag', () => {
  for (const starter of STARTER_IDS) {
    const last = STORY.findIndex((s) => s.kind === 'trainer' && s.id === ID)
    const agg: Record<string, number> = {}
    const add = (k: string, v = 1) => { agg[k] = (agg[k] ?? 0) + v }
    let n = 0
    playProgression(starter, STORY.slice(0, last + 1), 30, 101, (id, at) => {
      if (id !== ID) return
      n++
      if (at.run < 2) console.log(starter, at.party.map((m) => `${m.speciesId}${m.level}[${m.moves.map((x) => x.id).join(',')}]`).join(' '))
      const rng = createRng(1000 + at.run * 31)
      const party: MonInstance[] = at.party.map((m) => structuredClone(m))
      const si = party.findIndex((m) => m.uid.startsWith(`${starter}-`))
      if (si > 0) [party[0], party[si]] = [party[si], party[0]]
      const bag = { ...at.bag }
      const b = new Battle({ request: trainerBattleRequest(ID.replace('*', starter), rng), party, bag, rng, context: { badges: at.badges } })
      const evs = [...b.start()]
      for (let k = 0; k < 600 && b.getPrompt().kind !== 'end'; k++) {
        const inp = playerInput(b, rng, POL, bag)
        if (inp.type === 'item') add('p_item')
        if (inp.type === 'switch' && b.getPrompt().kind === 'action') add('p_switch')
        evs.push(...b.submit(b.validate(inp) ? { type: 'fight', moveIndex: 0 } : inp))
      }
      add('win', b.result!.outcome === 'win' ? 1 : 0)
      add('turns', b.turn)
      let lastMove = ''
      for (const e of evs) {
        if (e.type === 'move_used') lastMove = `${e.side}:${e.moveId}`
        if (e.type === 'move_used') add(`use_${e.side}_${e.moveId}`)
        if (e.type === 'miss') add(`miss_${e.side}`)
        if (e.type === 'damage' && (e as any).partyIndex === 0 && (e as any).side === 'player') add('dmg_to_starter', (e as any).amount)
        if (e.type === 'damage' && (e as any).side === 'enemy') add(`dealt_by_${lastMove}`, (e as any).amount)
        if (e.type === 'damage' && (e as any).crit) add(`crit_on_${(e as any).side}`)
        if (e.type === 'faint') add(`faint_${e.side}`)
        if (e.type === 'move_hallucinated') add(`halluc_${e.side}`)
        if (e.type === 'status_applied') add(`st_${e.side}_${e.status}`)
        if (e.type === 'arena_field' && e.fused) add(`fused_${e.fused}_L${e.field[e.fused].level}`)
        if (e.type === 'arena_field' && e.broke) add(`broke_${e.broke}`)
        if (e.type === 'damage') { const d = e as unknown as { side: string; amount: number }; add(`dmg_to_${d.side}`, d.amount); add(`hits_to_${d.side}`) }
        if (e.type === 'heal') add(`heal_${e.side}`, e.amount)
        if (e.type === 'cant_move') add(`cant_${e.side}_${e.reason}`)
      }
    })
    console.log(starter, ID, POL, Object.entries(agg).sort().map(([k, v]) => `${k}=${(v / n).toFixed(2)}`).join(' '))
  }
}, 100000)
