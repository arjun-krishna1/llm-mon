// The Bigram Gym's puzzles must stay solvable, fair and honest (gym2.ts / bigrams.ts), and the
// letter grids must match the map source (tools/maps/menlo.py).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ALPHABET, BOOK, COUNTS, DATA_TABLE, DICE_ROWS, GRIDS, HAND_COUNTED, NAMES, PREDICT_ROW, SCROLL, SCROLL_TABLE, TALLY_COLS, TALLY_ROWS, VISITOR,
  cheapestPath, favourite, judgeRoll, odds, pathsWithin, sampleName, sampleNameT, scrollPairs, scrollTable, surprise, tallyCell, tallyPairAt, wordLoss,
} from '../bigrams'

const lcg = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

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
    // a certain pair costs nothing until you smooth (the gym's "even QU" line)
    expect(surprise('q', 'u')).toBe(0)
    expect(surprise('q', 'u', true)!).toBeGreaterThanOrEqual(3)
    // smoothing never makes a common pair cheaper (it pays for the unseen ones)
    for (const a of ALPHABET) for (const b of ALPHABET) {
      const raw = surprise(a, b)
      if (raw !== null && raw <= 3) expect(surprise(a, b, true)!).toBeGreaterThanOrEqual(raw)
    }
  })

  it('samples plausible names', () => {
    const rnd = lcg(1)
    const names = Array.from({ length: 400 }, () => sampleName(rnd, 9))
    const ok = names.filter((n) => n.length >= 3 && n.length <= 8).length / names.length
    expect(ok).toBeGreaterThan(0.35)
  })
})

describe('room 1: the tally', () => {
  it('the scroll uses only the tally letters, and the floor maps pairs to cells', () => {
    for (const n of SCROLL) expect(n).toMatch(/^[aeln]+$/)
    for (const r of TALLY_ROWS) for (const c of TALLY_COLS) {
      const { x, y } = tallyCell(r + c)
      expect(tallyPairAt(x, y)).toBe(r + c)
    }
    expect(scrollPairs(0)).toEqual(['.a', 'an', 'nn', 'na', 'a.'])
    // counting by hand then letting the scoreboard finish gives the same table
    expect(scrollTable(HAND_COUNTED - 1, 99)).toEqual(scrollTable(HAND_COUNTED))
  })

  it('the gate question has one clear answer', () => {
    const row = SCROLL_TABLE[PREDICT_ROW]
    const fav = favourite(PREDICT_ROW)
    const counts = [...TALLY_COLS].map((c) => row[c]).sort((a, b) => b - a)
    expect(counts[0]).toBeGreaterThan(counts[1])
    expect(fav).toBe('l')
    expect(row.l / [...TALLY_COLS].reduce((s, c) => s + row[c], 0)).toBe(0.5)
  })

  it('the path: straight is impossible, the cheapest name fits with one bit to spare', () => {
    const g = GRIDS.path
    const best = cheapestPath(g, false, SCROLL_TABLE)!
    expect(best).toEqual([10, 'ELENANA.'])
    expect(g.budget).toBe(best[0] + 1)
    const straight = g.rows[1].slice(1, -1)
    expect(wordLoss(straight, false, SCROLL_TABLE)).toBeNull()
    expect(pathsWithin(g, false, SCROLL_TABLE, g.budget).length).toBeGreaterThanOrEqual(2)
  })
})

describe('room 2: the dice', () => {
  it('cold always takes the favourite; hot makes soup; warm makes almost-names', () => {
    expect(odds('.', 'cold')[0]).toEqual({ ch: 'a', p: 1 })
    const cold = sampleNameT(lcg(3), 'cold')
    expect(cold.word).toBe('a')
    expect(judgeRoll('a', false, 'a').fills).toBe('boring')
    const roll = (temp: 'warm' | 'hot', n: number, seed: number) => Array.from({ length: n }, ((r) => () => sampleNameT(r, temp))(lcg(seed)))
    const warm = roll('warm', 400, 5).map((x) => judgeRoll(x.word, x.capped, '').fills)
    const hot = roll('hot', 400, 9).map((x) => judgeRoll(x.word, x.capped, '').fills)
    expect(warm.filter((f) => f === 'plausible').length / 400).toBeGreaterThan(0.35)
    expect(warm.filter((f) => f === 'wild').length / 400).toBeLessThan(0.05)
    expect(hot.filter((f) => f === 'wild').length / 400).toBeGreaterThan(0.8)
    // the dial really flattens the odds
    expect(odds('a', 'hot')[0].p).toBeLessThan(odds('a', 'warm')[0].p)
  })

  it('the clerk turns away copies, shorts and run-ons', () => {
    expect(judgeRoll('anna', false, '').why).toBe('copied')
    expect(judgeRoll('el', false, '').why).toBe('short')
    expect(judgeRoll('ellianaria', true, '').why).toBe('capped')
    expect(judgeRoll('qzx', false, '').fills).toBe('wild')
  })
})

describe('room 3: the judge', () => {
  const g = GRIDS.judge
  it('the visitor is impossible, smoothing makes him costly, data makes him cheap', () => {
    expect(wordLoss(VISITOR, false, BOOK)).toBeNull()
    const sm = wordLoss(VISITOR, true, BOOK)!
    const da = wordLoss(VISITOR, false, DATA_TABLE)!
    expect(da).toBeLessThan(sm)
    // smoothing makes common pairs pricier, data makes them cheaper or no worse
    expect(wordLoss('ana', true, BOOK)!).toBeGreaterThan(wordLoss('ana', false, BOOK)!)
    expect(wordLoss('ana', false, DATA_TABLE)!).toBeLessThan(wordLoss('ana', false, BOOK)!)
  })

  it('needs a fix: smoothing just fits, data fits easily', () => {
    expect(cheapestPath(g, false, BOOK)).toBeNull()
    const sm = pathsWithin(g, true, BOOK, g.budget)
    expect(sm.length).toBe(1)
    expect(sm[0]).toEqual([g.budget, 'KNAMENA.'])
    // the route the second scroll opens is busted by smoothing alone
    expect(cheapestPath(g, false, DATA_TABLE)).toEqual([25, 'KWAMENA.'])
    expect(pathsWithin(g, true, BOOK, 40).find(([, w]) => w === 'KWAMENA.')![0]).toBeGreaterThan(g.budget)
    expect(cheapestPath(g, true, DATA_TABLE)![0]).toBeLessThanOrEqual(g.budget)
    // walking straight never works
    const straight = g.rows[2].slice(1, -1)
    for (const [t, s] of [[BOOK, true], [DATA_TABLE, false], [DATA_TABLE, true]] as const) {
      const l = wordLoss(straight, s, t)
      expect(l === null || l > g.budget).toBe(true)
    }
  })
})

describe('maps', () => {
  it('grids match the map source', () => {
    const py = readFileSync(resolve(__dirname, '../../../../tools/maps/menlo.py'), 'utf8')
    const grab = (name: string) => {
      const from = py.indexOf(`\n${name} =`)
      const body = py.slice(from, py.indexOf(']', from))
      return [...body.matchAll(/'([^']*)'/g)].map((x) => x[1])
    }
    expect(grab('PATH')).toEqual(GRIDS.path.rows)
    expect(grab('JUDGE')).toEqual(GRIDS.judge.rows)
    expect(grab('DICE')).toEqual(DICE_ROWS)
  })
})
