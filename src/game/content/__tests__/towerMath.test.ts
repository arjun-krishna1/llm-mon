// Locks the Stream Tower's puzzle design (Gym 4): which settings work on each floor and why the
// others fail. If a number in towerMath.ts changes, this says which lesson broke.
import { describe, expect, it } from 'vitest'
import { F1, F2, F3, HARD, floor1, floor2, floor3, hardGate, hardSolved, normalize, tenths } from '../towerMath'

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
  it('x1 reads gradients 0.1 .. 0.4 and TOP 0.5', () => {
    const r = floor1(2)
    expect(r.g.map(tenths)).toEqual([0.1, 0.3, 0.4])
    expect(tenths(r.top)).toBe(0.5)
  })
})

describe('3F depth', () => {
  it('five layers: x0.8 and x1.2 both work, x0.5 fades, x1.5 and x2 trip', () => {
    expect(F2.notches.map((_, i) => floor2(i, 5).lit)).toEqual([false, true, true, false, false])
    expect(floor2(0, 5).faded).toBe(3)
    expect(floor2(3, 5).tripped).toBe(4)
    expect(floor2(4, 5).tripped).toBe(3)
  })
  it('twelve layers: no notch works; the two that worked fail in opposite ways', () => {
    expect(F2.notches.map((_, i) => floor2(i, 12).lit)).toEqual([false, false, false, false, false])
    expect(floor2(1, 12).faded).toBe(7)
    expect(floor2(1, 12).tripped).toBe(0)
    expect(floor2(2, 12).tripped).toBe(8)
  })
  it('layer positions cover both halves of the corridor', () => {
    expect(F2.layerX).toHaveLength(12)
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
  it('a lone stream: the station subtracts its own average (erased), and the batch check fails', () => {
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
