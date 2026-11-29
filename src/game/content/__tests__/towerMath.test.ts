// Locks the Stream Tower's puzzle design (Gym 4): which settings work on each floor and why the
// others fail. If a number in towerMath.ts changes, this says which lesson broke.
import { describe, expect, it } from 'vitest'
import { F1, F2, F3, HARD, floor1, floor2, floor3, hardGate, hardSolved, normalize, round1, tenths } from '../towerMath'

describe('2F saturation', () => {
  it('only the x1 notch makes every gate learn and lights TOP', () => {
    const ok = F1.notches.map((_, i) => floor1(i).ok)
    expect(ok).toEqual([false, false, true, false, false])
  })
  it('too big saturates: outputs pinned near 1, every G upstream reads 0.0', () => {
    for (const n of [0, 1]) {
      const r = floor1(n)
      expect(r.h[0]).toBeGreaterThan(0.95)
      expect(r.dead).toContain(0)
      expect(tenths(r.g[0])).toBe(0)
    }
    expect(floor1(0).dead).toEqual([0, 1, 2])
  })
  it('too small is a trickle: TOP too dim (x1/2 still learns, x1/4 does not)', () => {
    expect(floor1(3).top).toBeLessThan(F1.minTop)
    expect(floor1(3).dead).toEqual([])
    expect(floor1(4).top).toBeLessThan(0.1)
  })
  it('x1: G 0.1 .. 0.4, smallest at the bottom; TOP 0.6', () => {
    const r = floor1(2)
    expect(r.g.map(tenths)).toEqual([0.1, 0.3, 0.4])
    expect(round1(r.top)).toBe(0.6)
  })
  it('what the plates show agrees with the lamp and the lever (one decimal)', () => {
    // a saturated gate shows 1.0 (never "PINNED 0.9") and its G shows 0.0
    for (const n of [0, 1]) {
      expect(round1(floor1(n).h[0])).toBe(1)
      expect(tenths(floor1(n).g[0])).toBe(0)
    }
    for (let n = 0; n < F1.notches.length; n++) {
      const r = floor1(n)
      // the TOP chip never reads 0.5 or more while the lamp is dark, or below 0.5 while it is lit
      expect(round1(r.top) >= F1.minTop, `notch ${n}`).toBe(r.top >= F1.minTop)
      // a gate drawn red (|h| >= 0.95) reads 1.0 on its plate
      r.h.forEach((h) => { if (Math.abs(h) >= 0.95) expect(round1(Math.abs(h))).toBe(1) })
    }
  })
})

describe('3F depth', () => {
  const X1 = F2.labels.indexOf('x1.0')
  it('the pipes are 1.0 give or take (a little off each), and visibly different', () => {
    expect(F2.pipes).toHaveLength(12)
    for (const p of F2.pipes) expect(Math.abs(p - 1)).toBeLessThanOrEqual(0.15)
    expect(new Set(F2.pipes).size).toBeGreaterThan(8)
  })
  it('five layers: only x1.0 keeps every lamp lit; close is not close enough', () => {
    expect(F2.notches.map((_, i) => floor2(i, 5).lit)).toEqual([false, false, true, false, false])
    expect(floor2(1, 5).faded).toBe(4)
    expect(floor2(3, 5).tripped).toBe(4)
    expect(floor2(0, 5).faded).toBe(2)
    expect(floor2(4, 5).tripped).toBe(1)
  })
  it('twelve layers: even x1.0 drifts (trips at 11: last lamp 10); no dial setting survives', () => {
    expect(F2.notches.map((_, i) => floor2(i, 12).lit)).toEqual([false, false, false, false, false])
    const r = floor2(X1, 12)
    expect(r.tripped).toBe(11)
    expect(r.lastLit).toBe(10)
    // the drift is gradual: every lamp before the trip is healthy and the stream climbs
    expect(r.s.slice(5, 10).every((v, i, a) => i === 0 || v > a[i - 1])).toBe(true)
  })
  it('the halfway gauge carries x1.0 (only) through twelve', () => {
    expect(F2.notches.map((_, i) => floor2(i, 12, true).lit)).toEqual([false, false, true, false, false])
    expect(floor2(X1, 12, true).lastLit).toBe(12)
    expect(floor2(X1, 5, true).lit).toBe(true)
  })
  it('layer and gauge positions', () => {
    expect(F2.layerX).toHaveLength(12)
    expect(F2.gaugeX).toBeGreaterThan(F2.layerX[F2.gaugeAfter - 1])
    expect(F2.gaugeX).toBeLessThan(F2.layerX[F2.gaugeAfter])
  })
})

describe('4F batch', () => {
  const all = [true, true, true, true]
  const pairs: number[][] = []
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) pairs.push([a, b])
  it('without stations the batch trips the breakers early', () => {
    expect(floor3(all, []).tripped).toBe(3)
    expect(floor3([true, false, false, false], []).tripped).toBe(4)
  })
  it('two stations work only where they matter: (1,4), (2,4), (2,5)', () => {
    const ok = pairs.filter((p) => floor3(all, p).ok).map((p) => p.join(','))
    expect(ok).toEqual(['1,4', '2,4', '2,5'])
    const ok3 = pairs.filter((p) => floor3([true, true, true, false], p).ok).map((p) => p.join(','))
    expect(ok3).toEqual(['1,4', '2,4', '2,5'])
  })
  it('a lone stream is erased by a station; the batch check fails', () => {
    const r = floor3([true, false, false, false], [2, 4])
    expect(r.erased).toBe(true)
    expect(r.normed[2]).toEqual([0])
    expect(r.ok).toBe(false)
    expect(floor3([true, true, false, false], [2, 4]).ok).toBe(false) // two streams: still not a batch
  })
  it('normalize re-centres and rescales', () => {
    const v = normalize([3, 5, 7, 9])
    expect(v.reduce((a, b) => a + b, 0)).toBeCloseTo(0)
    expect(Math.sqrt(v.reduce((a, b) => a + b * b, 0) / 4)).toBeCloseTo(1)
    expect(normalize([4])).toEqual([0])
  })
  it('slot and layer geometry', () => {
    expect(F3.slotX).toHaveLength(F3.layers)
    expect(F3.layerX).toHaveLength(F3.layers)
  })
})

describe('B1 hard mode', () => {
  it('each gate needs 1 / (flowing inlets); the start is wrong on all three', () => {
    expect(hardSolved(HARD.start)).toBe(false)
    expect(HARD.start.map((n, k) => hardGate(k, n) === 1)).toEqual([false, false, false])
    expect(hardSolved([1, 1, 3])).toBe(true)
    // counting pipes instead of flowing streams leaves gate B at x1/2: not solved
    expect(hardSolved([1, 2, 3])).toBe(false)
  })
})
