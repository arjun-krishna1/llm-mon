// The League chambers' puzzles (CONTENT-S6B, leagueMath.ts): every outcome is the one the room says it is.

import { describe, expect, it } from 'vitest'
import { CARDS, LOSS_TARGET, PLATES_FOUND, TIDY, READING, allPlans, runSchedule, scoreOnFresh, scoreOnTest, tuneOn, type Rate } from '../leagueMath'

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
    expect(v('low', 'high', 'high', 'low')).toBe('budget')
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
  it('a wrong plate; 100% twice; the fresh card tells', () => {
    expect(Object.entries(PLATES_FOUND).filter(([k, v]) => k.toUpperCase() !== v)).toEqual([['ship', 'CAR']])
    expect(scoreOnTest('viewer', ['cat', 'ship'])).toEqual({ right: 2, of: 2 })
    expect(scoreOnTest('scout', ['cat', 'ship'])).toEqual({ right: 2, of: 2 })
    expect(scoreOnFresh('viewer').right).toBe(1)
    expect(scoreOnFresh('scout').right).toBe(0)
  })
})

describe('Russell: the assistant', () => {
  it('only asking under uncertainty and treating read text as information work', () => {
    expect(Object.entries(TIDY).filter(([, o]) => o.ok).map(([k]) => k)).toEqual(['ask'])
    expect(Object.entries(READING).filter(([, o]) => o.ok).map(([k]) => k)).toEqual(['inform'])
  })
})
