// The League chambers' puzzles (CONTENT-S6B, leagueMath.ts): every outcome is the one the room says it is.

import { describe, expect, it } from 'vitest'
import { ALBUM, CARDS, CLEAN_TEST, HIGH_FLOOR, LOSS_TARGET, PICTURES, PLATES_FOUND, TIDY, READING, allPlans, leaked, runSchedule, scoreOnTest, tuneOn, type Rate } from '../leagueMath'

describe('Radford: the schedule', () => {
  const v = (...p: Rate[]) => runSchedule(p).verdict
  it('a big first step on a cold network diverges', () => {
    expect(v('high', 'high', 'mid', 'low')).toBe('diverged')
    expect(v('mid', 'mid', 'mid', 'mid')).toBe('diverged')
    expect(runSchedule(['high', 'low', 'low', 'low']).divergedAt).toBe(0)
  })
  it('too small the whole way runs out of compute; staying high never settles', () => {
    expect(v('low', 'low', 'low', 'low')).toBe('budget')
    expect(v('low', 'high', 'high', 'high')).toBe('unsettled')
    expect(v('low', 'mid', 'mid', 'mid')).toBe('unsettled')
    expect(v('low', 'high', 'high', 'low')).toBe('bouncy')
    expect(v('low', 'mid', 'high', 'low')).toBe('bouncy')
  })
  it('every verdict is true to the run it describes (T-2)', () => {
    for (const p of allPlans()) {
      const r = runSchedule(p)
      if (r.verdict === 'diverged') continue
      // what the board shows at the end decides the verdict
      if (r.verdict === 'ok') expect(r.range[1]).toBeLessThanOrEqual(LOSS_TARGET)
      else expect(r.range[1], p.join('-')).toBeGreaterThan(LOSS_TARGET)
      // "small the whole way, still falling": only LOW, and the last quarter really was still going down
      if (r.verdict === 'budget') {
        expect(p.every((x) => x === 'low')).toBe(true)
        expect(r.curve.at(-1)!).toBeLessThan(r.curve.at(-2)!)
      }
      // "a HIGH quarter left it rattling above the line": that quarter ended at HIGH's floor, over the target
      if (r.verdict === 'bouncy') {
        expect(p[2]).toBe('high')
        expect(r.beforeLast!).toBeGreaterThan(LOSS_TARGET)
        expect(Math.abs(r.beforeLast! - HIGH_FLOOR)).toBeLessThan(0.15)
      }
      // "still bouncing": it ended on MID or HIGH, and the curve's last two points are a bounce apart
      if (r.verdict === 'unsettled') {
        expect(p[3]).not.toBe('low')
        expect(r.range[1] - r.range[0]).toBeGreaterThan(0.2)
      }
    }
  })
  it('warm up, peak, decay reaches the target', () => {
    expect(v('low', 'high', 'mid', 'low')).toBe('ok')
    expect(v('low', 'mid', 'mid', 'low')).toBe('ok')
    expect(runSchedule(['low', 'high', 'mid', 'low']).final).toBeLessThanOrEqual(LOSS_TARGET)
  })
  it('every plan that works warms up first and ends low; most plans fail', () => {
    const ok = allPlans().filter((p) => runSchedule(p).verdict === 'ok')
    expect(ok.length).toBeGreaterThan(0)
    expect(ok.length).toBeLessThan(15)
    for (const p of ok) {
      expect(p[0]).toBe('low')
      expect(p[3]).toBe('low')
      expect(p.slice(1, 3).some((r) => r !== 'low')).toBe(true)
    }
  })
})

describe('Howard: the cards', () => {
  it('parrot, overfit, skewed, assistant', () => {
    expect(tuneOn(['story', 'egg', 'french']).verdict).toBe('parrot')
    expect(tuneOn(['fruit', 'red_fruit', 'pit_fruit']).verdict).toBe('overfit')
    expect(tuneOn(['fruit', 'red_fruit', 'egg']).verdict).toBe('skewed')
    expect(tuneOn(['fruit', 'egg', 'french']).verdict).toBe('assistant')
    expect(CARDS).toHaveLength(6)
  })
})

describe('Li: the benchmark', () => {
  // a wrong plate; a test picture in the album leaks (the postcard is the ship); only bird + car is clean
  it('a wrong plate, a leak, one clean pair', () => {
    expect(Object.entries(PLATES_FOUND).filter(([k, v]) => k.toUpperCase() !== v)).toEqual([['ship', 'CAR']])
    expect(ALBUM.find((a) => a.picture === 'ship')!.page).toMatch(/postcard/)
    expect(leaked(['car', 'ship'])).toEqual(['ship'])
    expect(CLEAN_TEST).toEqual(['bird', 'car'])
    // a leaked picture: both models "know" it; a clean pair separates them
    expect(scoreOnTest('scout', ['cat', 'ship'])).toEqual({ right: 2, of: 2 })
    expect(scoreOnTest('viewer', ['bird', 'car'])).toEqual({ right: 2, of: 2 })
    expect(scoreOnTest('scout', ['bird', 'car'])).toEqual({ right: 0, of: 2 })
    // of the 15 pairs, exactly one is clean
    const pairs = PICTURES.flatMap((a, i) => PICTURES.slice(i + 1).map((b) => [a, b]))
    expect(pairs.filter((p) => !leaked(p).length)).toEqual([['bird', 'car']])
  })
})

describe('Russell: the assistant', () => {
  it('only asking under uncertainty and treating read text as information work', () => {
    expect(Object.entries(TIDY).filter(([, o]) => o.ok).map(([k]) => k)).toEqual(['ask'])
    expect(Object.keys(TIDY)).toEqual(['floor', 'looks', 'everything', 'ask'])
    expect(Object.entries(READING).filter(([, o]) => o.ok).map(([k]) => k)).toEqual(['inform'])
  })
})
