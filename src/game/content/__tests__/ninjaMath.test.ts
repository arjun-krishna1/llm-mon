// Gym 5 numbers (ninjaMath.ts): every gradient the dojo asks for is the true one, every exam answer
// lies on its dial, and guessing an exam is hopeless.

import { describe, expect, it } from 'vitest'
import {
  DIAL_INT, DIAL_K1, DIAL_K4, GAUNTLET_FIRST, GAUNTLET_PLATES, GAUNTLET_POOL, K1_EXAMS, K1_PRACTICE, K2_EXAMS, K2_PRACTICE, K3_EXAMS, K3_PRACTICE,
  crossEntropy, dialStep, k2ExamAnswers, k2PracticeAnswers, k3dW, k3dx, logitsOf, netAnswers, netExact, notches, nudgeRow, pairsFor, r1, rowGrad,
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
  it('the plate gradient (p minus one-hot) equals the numerical gradient of cross-entropy', () => {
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
  it('the star is not always the tallest bar, and the exam has more rows than one try', () => {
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
  it('dW = g xT and dx = WT g are the numerical gradients of LOSS = g . (W x)', () => {
    for (const c of [K3_PRACTICE, ...K3_EXAMS]) {
      const L = (flat: number[]) => {
        const W = [flat.slice(0, 3), flat.slice(3, 6)]
        const x = flat.slice(6, 9)
        const y = W.map((r) => r[0] * x[0] + r[1] * x[1] + r[2] * x[2])
        return c.g[0] * y[0] + c.g[1] * y[1]
      }
      const g = numGrad(L, [...c.W[0], ...c.W[1], ...c.x]).map((v) => Math.round(v))
      expect(g.slice(0, 6)).toEqual([...k3dW(c)[0], ...k3dW(c)[1]])
      expect(g.slice(6)).toEqual(k3dx(c))
      for (const v of [...k3dW(c).flat(), ...k3dx(c)]) expect(onDial(DIAL_INT, v)).toBe(true)
    }
  })
  it('only one scroll pair makes each shape: g @ xT for W, WT @ g for x', () => {
    for (const c of [K3_PRACTICE, ...K3_EXAMS]) {
      expect(pairsFor(c, [2, 3])).toEqual([['g', 'xT']])
      expect(pairsFor(c, [3, 1])).toEqual([['WT', 'g']])
    }
    expect(tableProduct(K3_PRACTICE, 'W', 'g')).toEqual({ ok: false, inner: [3, 2] })
    const p = tableProduct(K3_PRACTICE, 'x', 'gT')
    expect(p.ok && shape(p.m)).toEqual([3, 2]) // the transpose of dW: right numbers, wrong shape
  })
})

describe('the gauntlet', () => {
  it('first hall answers (walked back from LOSS)', () => {
    expect(netAnswers(GAUNTLET_FIRST)).toEqual({ dz1: 0.1, dz2: -0.4, dz3: 0.3, dh: -0.8, da: -0.6, dW1a: -0.6, dW1b: 1.2, de1: -1.2, de2: 0.6, dCA1: -2.4, dCA2: 1.2, dCB1: -1.2, dCB2: 0.6 })
  })
  it('every variant: answers are exact tenths on the dial, and match a numerical gradient through the real network', () => {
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
