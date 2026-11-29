import { it } from 'vitest'
import { STARTER_IDS } from '../../../data/index.ts'
import { createRng } from '../rng.ts'
import { buildTeam, fight } from './gauntlet.ts'
const ID = process.env.DIAG ?? 'gym1_leader'
const CATCH = (process.env.CATCH ?? 'sigmoid').split(',')
it('diag', () => {
  const out: string[] = []
  for (const st of STARTER_IDS) for (const lv of (process.env.LVS ?? '10,11,12,13,14').split(',').map(Number)) {
    let w = 0
    for (let i = 0; i < 100; i++) { const rng = createRng(9 + i * 31); if (fight(ID, buildTeam(st, lv, CATCH, lv - Number(process.env.GAP ?? 3), rng), rng, 'smart', { patch: 2 }).win) w++ }
    out.push(`${st} L${lv}: ${w}%`)
  }
  console.log(ID, out.join(' | '))
})
