import { it } from 'vitest'
import { MOVES } from '../../../data/index.ts'
import { tokenCost } from '../arena.ts'
it('tc', () => {
  const rows = Object.values(MOVES).map((m) => `${tokenCost(m.name)}\t${m.power}\t${m.type}\t${m.category}\t${m.id}\t${m.name}`)
  console.log(rows.sort().join('\n'))
})
