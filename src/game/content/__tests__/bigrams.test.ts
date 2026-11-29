// The Bigram Gym's puzzles must stay solvable and fair (gym2.ts / bigrams.ts), and the
// letter grids must match the map source (tools/maps/menlo.py).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALPHABET, COUNTS, DICE_ROWS, GRIDS, NAMES, cheapestPath, sampleName, surprise } from '../bigrams'

describe('bigram table', () => {
  it('is counted from about two hundred distinct names', () => {
    expect(NAMES.length).toBeGreaterThanOrEqual(190)
    expect(new Set(NAMES).size).toBe(NAMES.length)
    for (const n of NAMES) expect(n).toMatch(/^[a-z]+$/)
    const starts = Object.values(COUNTS['.']).reduce((a, b) => a + b, 0)
    expect(starts).toBe(NAMES.length)
  })

  it('makes common pairs cheap and unseen pairs impossible', () => {
    for (const p of ['an', 'el', 'la', 'a.', 'n.']) expect(surprise(p[0], p[1])!).toBeLessThanOrEqual(3)
    expect(surprise('q', 'z')).toBeNull()
    expect(surprise('q', 'z', true)!).toBeGreaterThanOrEqual(5)
    // smoothing never makes a common pair cheaper (it pays for the unseen ones)
    for (const a of ALPHABET) for (const b of ALPHABET) {
      const raw = surprise(a, b)
      if (raw !== null && raw <= 3) expect(surprise(a, b, true)!).toBeGreaterThanOrEqual(raw)
    }
  })

  it('samples plausible names', () => {
    let seed = 1
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const names = Array.from({ length: 400 }, () => sampleName(rnd, 9))
    const ok = names.filter((n) => n.length >= 3 && n.length <= 8).length / names.length
    expect(ok).toBeGreaterThan(0.35) // the dice room's gate: a couple of tries on average
  })
})

describe('gym rooms', () => {
  it('room 1: straight is impossible, cheapest fits', () => {
    const g = GRIDS.table
    const best = cheapestPath(g, false)!
    expect(best).not.toBeNull()
    expect(best[0]).toBeLessThanOrEqual(g.budget - 2)
    expect(best[0]).toBeGreaterThanOrEqual(g.budget - 4)
    const straight = g.rows[2].slice(1, -1)
    const pairs = ['.' + straight[0], ...[...straight].slice(1).map((c, i) => straight[i] + c)]
    expect(pairs.some(([a, b]) => surprise(a, b) === null)).toBe(true)
  })

  it('room 3: needs smoothing', () => {
    const g = GRIDS.smooth
    expect(cheapestPath(g, false)).toBeNull()
    const best = cheapestPath(g, true)!
    expect(best).not.toBeNull()
    expect(best[0]).toBeLessThanOrEqual(g.budget)
  })

  it('grids match the map source', () => {
    const py = readFileSync(resolve(__dirname, '../../../../tools/maps/menlo.py'), 'utf8')
    const grab = (name: string) => {
      const from = py.indexOf(`\n${name} =`)
      const body = py.slice(from, py.indexOf(']', from))
      return [...body.matchAll(/'([^']*)'/g)].map((x) => x[1])
    }
    expect(grab('TABLE')).toEqual(GRIDS.table.rows)
    expect(grab('SMOOTH')).toEqual(GRIDS.smooth.rows)
    expect(grab('DICE')).toEqual(DICE_ROWS)
  })
})
