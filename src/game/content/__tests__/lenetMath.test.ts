// LeNet's sorting-room puzzle (lenetMath.ts): every digit's card is distinct, the smudges never fire a
// stamp the clean digit doesn't, each letter needs the stamps the design says, and the room's chart
// reads them right.
import { describe, expect, it } from 'vitest'
import { DIGITS, FILTERS, FILTER_CELLS, LETTERS, card, featureMap, pool } from '../lenetMath'

const runs = (rows: string[]): Set<string> => {
  const out = new Set<string>()
  const ink = (x: number, y: number) => y >= 0 && y < 8 && x >= 0 && x < 6 && rows[y][x] !== '.'
  for (const f of FILTERS) for (let y = -1; y <= 8; y++) for (let x = -1; x <= 6; x++) {
    if (FILTER_CELLS[f].every(([dx, dy]) => ink(x + dx, y + dy))) out.add(`${f}${x},${y}`)
  }
  return out
}

describe('LeNet sorting room', () => {
  it('ten digits, ten different cards', () => {
    const cards = DIGITS.map((d) => card(d))
    expect(new Set(cards).size).toBe(10)
  })
  it('smudges never line up: each letter fires exactly what its clean digit fires, anywhere on the sheet', () => {
    for (const L of LETTERS) {
      expect(card(L.rows)).toBe(card(DIGITS[L.digit]))
      const clean = DIGITS[L.digit].map((r) => r.replace(/\*/g, '.'))
      expect([...runs(L.rows)].sort()).toEqual([...runs(clean)].sort())
      expect(L.rows.length).toBe(8)
      for (const r of L.rows) expect(r.length).toBe(6)
      // the smudges are really there (the eye can't simply read it)
      expect(L.rows.join('').split('*').length - 1).toBeGreaterThanOrEqual(8)
    }
  })
  it('letter 1 is read by UPRIGHT alone; letters 2 and 3 need a second stamp', () => {
    const matchesOn = (rows: string[], fs: string[]) => DIGITS
      .map((d, i) => ({ i, ok: fs.every((f) => JSON.stringify(pool(featureMap(d, f as 'V'))) === JSON.stringify(pool(featureMap(rows, f as 'V')))) }))
      .filter((x) => x.ok).map((x) => x.i)
    expect(matchesOn(LETTERS[0].rows, ['V'])).toEqual([LETTERS[0].digit])
    for (const L of LETTERS.slice(1)) {
      expect(matchesOn(L.rows, ['V']).length, `letter ${L.digit}: UPRIGHT alone matches two cards`).toBe(2)
      const pairs = [['V', 'H'], ['V', 'D'], ['H', 'D']].map((p) => matchesOn(L.rows, p))
      expect(pairs.some((m) => m.length === 1 && m[0] === L.digit)).toBe(true)
    }
  })
})
