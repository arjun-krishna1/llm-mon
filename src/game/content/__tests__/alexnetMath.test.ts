import { describe, expect, it } from 'vitest'
import { ABLATION, BAYS, FULL, bayOf, curve, errors, letterOf, shuffle, verdict, type Recipe } from '../alexnetMath'

describe('the 2012 recipe', () => {
  it('the full recipe wins; each ablation shows its own symptom', () => {
    expect(verdict(FULL)).toBe('win')
    expect(verdict(ABLATION.data)).toBe('small')
    expect(verdict(ABLATION.chips)).toBe('cpu')
    expect(verdict(ABLATION.act)).toBe('tanh')
    expect(verdict(ABLATION.dropout)).toBe('overfit')
  })
  it('the curves are told apart by their shapes', () => {
    const end = (r: Recipe) => errors(r, 7).test
    expect(end(FULL)).toBeCloseTo(0.153, 3)
    expect(end(ABLATION.chips)).toBeGreaterThan(0.8) // barely moved
    const tanh = end(ABLATION.act)
    expect(tanh).toBeGreaterThan(0.35)
    expect(tanh).toBeLessThan(0.7) // about halfway
    const small = curve(ABLATION.data)
    expect(small[small.length - 1].test - small[small.length - 1].train).toBeGreaterThan(0.5)
    expect(small[8].test).toBeLessThan(0.7) // dropped fast, then flat
    const over = curve(ABLATION.dropout)
    expect(over[over.length - 1].test).toBeGreaterThan(Math.min(...over.map((p) => p.test)) + 0.1) // turns back up
  })
  it('letters and bays map both ways', () => {
    let k = 0
    const perm = shuffle(() => [0.3, 0.9, 0.1][k++ % 3])
    expect([...perm].sort().join('')).toBe('0123')
    for (const b of BAYS) expect(bayOf(perm, letterOf(perm, b))).toBe(b)
  })
})
