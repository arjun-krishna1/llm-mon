// Gym 5 numbers (ninjaMath.ts): every gradient the dojo asks for is the true one, every exam answer
// lies on its dial, and guessing an exam is hopeless.

import { describe, expect, it } from 'vitest'
import {
  DIAL_INT, DIAL_K1, DIAL_K4, GAUNTLET_FIRST, GAUNTLET_PLATES, GAUNTLET_POOL, K1_EXAMS, K1_PRACTICE, K2_EXAMS, K2_PRACTICE, K3_EXAMS, K3_PRACTICE,
  crossEntropy, dialStep, k2ExamAnswers, k2PracticeAnswers, k3Cell, k3dW, k3dx, k3dxWorking, k3Judge, logitsOf, netAnswers, netExact, notches, nudgeRow, pairsFor, r1, rowGrad,
  shape, softmax, tableProduct, gauntletRank, type Dial,
} from '../ninjaMath'

const onDial = (d: Dial, v: number) => v >= d.min - 1e-9 && v <= d.max + 1e-9 && Math.abs(Math.round((v - d.min) / d.step) * d.step + d.min - v) < 1e-6

/** Numerical gradient of f at x (central differences). */
function numGrad(f: (x: number[]) => number, x: number[], h = 1e-5): number[] {
  return x.map((_, i) => {
    const a = x.slice()
    const b = x.slice()
    a[i] += h
    b[i] -= h
    return (f(a) - f(b)) / (2 * h)
  })
}

describe('kata 1: probs minus one', () => {
  it('every row is a probability distribution on tenths', () => {
    for (const r of [K1_PRACTICE, ...K1_EXAMS]) {
      expect(r.probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9)
      for (const p of r.probs) expect(r1(p)).toBe(p)
      expect(softmax(logitsOf(r.probs)).map((p) => r1(p))).toEqual(r.probs)
    }
  })
  it('p minus one-hot is the numerical gradient', () => {
    for (const r of [K1_PRACTICE, ...K1_EXAMS]) {
      const g = numGrad((z) => crossEntropy(z, r.answer), logitsOf(r.probs))
      rowGrad(r).forEach((v, i) => {
        expect(v).toBeCloseTo(g[i], 6)
        expect(onDial(DIAL_K1, v)).toBe(true)
      })
    }
    expect(rowGrad(K1_PRACTICE)).toEqual([0.1, 0.2, -0.4, 0.1])
  })
  it('the sensei’s nudge (one hundredth) reads the gradient to two places', () => {
    rowGrad(K1_PRACTICE).forEach((g, i) => expect(Math.abs(nudgeRow(K1_PRACTICE, i).slope - g)).toBeLessThan(0.005))
  })
  it('the exam pool: stars not always tallest', () => {
    expect(K1_EXAMS.some((r) => r.probs[r.answer] < Math.max(...r.probs))).toBe(true)
    expect(K1_EXAMS.length).toBeGreaterThanOrEqual(6)
    // a blind guess of a whole row: 21^4 settings
    expect(notches(DIAL_K1) ** 4).toBeGreaterThan(190000)
  })
})

describe('kata 2: the sum sends it everywhere, the copy adds it up', () => {
  it('practice answers: the copy sums, the sum copies', () => {
    expect(k2PracticeAnswers()).toEqual({ w: 5, a: 3, b: 3, c: 3 })
    // LOSS = sum of given * node: check against a numerical gradient
    const L = (v: number[]) => {
      const [w, a, b, c] = v
      return K2_PRACTICE.copyGiven[0] * w + K2_PRACTICE.copyGiven[1] * w + K2_PRACTICE.copyGiven[2] * w + K2_PRACTICE.sumGiven * (a + b + c)
    }
    expect(numGrad(L, [1, 2, 3, 4]).map((v) => Math.round(v))).toEqual([5, 3, 3, 3])
  })
  it('exam answers are on the dial and match a numerical gradient', () => {
    for (const e of K2_EXAMS) {
      const [g1, g2, g3] = e.given
      const L = (v: number[]) => { const [x, y, z] = v; return g1 * (x + y) + g2 * (x + z) + g3 * x }
      const a = k2ExamAnswers(e)
      expect(numGrad(L, [0.5, -1, 2]).map((v) => Math.round(v))).toEqual([a.x, a.y, a.z])
      for (const v of [a.x, a.y, a.z]) expect(onDial(DIAL_INT, v)).toBe(true)
    }
  })
})

describe('kata 3: shapes are the map', () => {
  it('dW = g xT, dx = WT g: numerical gradients (W 2x3 and 3x2)', () => {
    for (const c of [K3_PRACTICE, ...K3_EXAMS]) {
      const [n, m] = shape(c.W)
      const L = (flat: number[]) => {
        const W = Array.from({ length: n }, (_, i) => flat.slice(i * m, i * m + m))
        const x = flat.slice(n * m)
        const y = W.map((r) => r.reduce((a, w, j) => a + w * x[j], 0))
        return c.g.reduce((a, gi, i) => a + gi * y[i], 0)
      }
      const g = numGrad(L, [...c.W.flat(), ...c.x]).map((v) => Math.round(v))
      expect(g.slice(0, n * m)).toEqual(k3dW(c).flat())
      expect(g.slice(n * m)).toEqual(k3dx(c))
      expect(c.g).toHaveLength(n)
      expect(c.x).toHaveLength(m)
    }
    // the practice grid is filled by hand: tiny integers, on the dial
    for (const v of [...k3dW(K3_PRACTICE).flat(), ...k3dx(K3_PRACTICE)]) expect(onDial(DIAL_INT, v)).toBe(true)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) expect(k3Cell(K3_PRACTICE, i, j)).toBe(k3dW(K3_PRACTICE)[i][j])
    expect(k3dxWorking(K3_PRACTICE, 0)).toBe('1 × 3 + -1 × (-2)')
  })
  it('one scroll pair per shape: g x\' and W\' g (both orientations of W)', () => {
    const shapes = new Set<string>()
    for (const c of [K3_PRACTICE, ...K3_EXAMS]) {
      const [n, m] = shape(c.W)
      shapes.add(`${n}x${m}`)
      expect(pairsFor(c, [n, m])).toEqual([['g', 'xT']])
      expect(pairsFor(c, [m, 1])).toEqual([['WT', 'g']])
    }
    expect([...shapes].sort()).toEqual(['2x3', '3x2'])
    expect(tableProduct(K3_PRACTICE, 'W', 'g')).toEqual({ ok: false, inner: [3, 2] })
    const p = tableProduct(K3_PRACTICE, 'x', 'gT')
    expect(p.ok && shape(p.m)).toEqual([3, 2]) // the transpose of dW: right numbers, wrong shape
  })
  it('the exam lectern explains every wrong pair (the lures teach)', () => {
    for (const c of K3_EXAMS) {
      expect(k3Judge(c, 'W', 'g', 'xT')).toBe('ok')
      expect(k3Judge(c, 'X', 'WT', 'g')).toBe('ok')
      expect(k3Judge(c, 'W', 'x', 'gT')).toBe('turned') // dW on its side
      expect(k3Judge(c, 'X', 'gT', 'W')).toBe('turned') // dx lying down
      expect(k3Judge(c, 'X', 'W', 'x')).toBe('forward') // y = W x: no g in it
      expect(k3Judge(c, 'W', 'WT', 'g')).toBe('swapped')
      expect(k3Judge(c, 'X', 'g', 'xT')).toBe('swapped')
      expect(k3Judge(c, 'W', 'W', 'g')).toBe('nomeet')
    }
  })
})

describe('the gauntlet', () => {
  it('first hall answers (walked back from LOSS)', () => {
    expect(netAnswers(GAUNTLET_FIRST)).toEqual({ dz1: 0.1, dz2: -0.4, dz3: 0.3, dh: -0.8, da: -0.6, dW1a: -0.6, dW1b: 1.2, de1: -1.2, de2: 0.6, dCA1: -2.4, dCA2: 1.2, dCB1: -1.2, dCB2: 0.6 })
  })
  it('every hall: exact tenths, true gradients', () => {
    for (const n of GAUNTLET_POOL) {
      const a = netAnswers(n)
      const exact = netExact(n)
      GAUNTLET_PLATES.forEach((k, i) => {
        expect(Math.abs(a[k] - exact[i]), `${n.tokens} ${k}`).toBeLessThan(1e-9)
        expect(onDial(DIAL_K4, a[k]), `${n.tokens} ${k} = ${a[k]}`).toBe(true)
      })
      // the real forward pass: logits z = W2 h + b2 with b2 chosen so softmax(z) = probs
      const b2 = n.probs.map((p, i) => Math.log(p) - n.W2[i] * n.h)
      const a0 = Math.atanh(n.h)
      const e0 = [0, 0]
      for (const t of n.tokens) { const r = t === 'A' ? n.CA : n.CB; e0[0] += r[0]; e0[1] += r[1] }
      const b1 = a0 - (n.W1[0] * e0[0] + n.W1[1] * e0[1])
      // parameters: CA (2), CB (2), W1 (2): loss as a function of them
      const loss = (v: number[]) => {
        const CA = v.slice(0, 2), CB = v.slice(2, 4), W1 = v.slice(4, 6)
        const e = [0, 0]
        for (const t of n.tokens) { const r = t === 'A' ? CA : CB; e[0] += r[0]; e[1] += r[1] }
        const h = Math.tanh(W1[0] * e[0] + W1[1] * e[1] + b1)
        return crossEntropy(n.W2.map((w, i) => w * h + b2[i]), n.answer)
      }
      const g = numGrad(loss, [...n.CA, ...n.CB, ...n.W1])
      expect(g[0]).toBeCloseTo(a.dCA1, 5)
      expect(g[1]).toBeCloseTo(a.dCA2, 5)
      expect(g[2]).toBeCloseTo(a.dCB1, 5)
      expect(g[3]).toBeCloseTo(a.dCB2, 5)
      expect(g[4]).toBeCloseTo(a.dW1a, 5)
      expect(g[5]).toBeCloseTo(a.dW1b, 5)
    }
  })
  it('a guessed hall is hopeless: 61 notches on 13 plates', () => {
    expect(notches(DIAL_K4)).toBe(61)
    expect(Math.log10(notches(DIAL_K4)) * GAUNTLET_PLATES.length).toBeGreaterThan(20)
    expect(new Set(GAUNTLET_POOL.map((n) => JSON.stringify(netAnswers(n)))).size).toBe(GAUNTLET_POOL.length)
  })
  it('dials step and clamp', () => {
    expect(dialStep(DIAL_K1, 0, 3)).toBe(0.3)
    expect(dialStep(DIAL_K1, 0.9, 5)).toBe(1)
    expect(dialStep(DIAL_INT, -8, -4)).toBe(-9)
    expect(dialStep(DIAL_K4, -0.1, 2)).toBe(0.1)
    expect(gauntletRank(100)).toBe('S')
  })
})
