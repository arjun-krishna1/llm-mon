import { describe, expect, it } from 'vitest'
import { curve, errors, verdict, type Recipe } from '../alexnetMath'

const WIN: Recipe = { data: 'imagenet', chip: 'gpu2', act: 'relu', dropout: true }

describe('the 2012 recipe', () => {
  it('only the full recipe wins; each single change shows its own symptom', () => {
    expect(verdict(WIN)).toBe('win')
    expect(verdict({ ...WIN, chip: 'gpu1' })).toBe('oom')
    expect(verdict({ ...WIN, chip: 'cpu' })).toBe('cpu')
    expect(verdict({ ...WIN, data: 'small' })).toBe('small')
    expect(verdict({ ...WIN, act: 'tanh' })).toBe('tanh')
    expect(verdict({ ...WIN, dropout: false })).toBe('overfit')
    let wins = 0
    for (const data of ['small', 'imagenet'] as const) for (const chip of ['cpu', 'gpu1', 'gpu2'] as const)
      for (const act of ['tanh', 'relu'] as const) for (const dropout of [false, true]) wins += verdict({ data, chip, act, dropout }) === 'win' ? 1 : 0
    expect(wins).toBe(1)
  })
  it('the curves show the symptom', () => {
    const end = (r: Recipe) => errors(r, 7)
    expect(end(WIN).test).toBeCloseTo(0.153, 3)
    expect(end(WIN).test).toBeLessThan(0.2)
    expect(end({ ...WIN, chip: 'cpu' }).test).toBeGreaterThan(0.8)
    expect(end({ ...WIN, act: 'tanh' }).test).toBeGreaterThan(end(WIN).test + 0.2)
    const small = end({ ...WIN, data: 'small' })
    expect(small.test - small.train).toBeGreaterThan(0.5)
    const over = curve({ ...WIN, dropout: false })
    const minTest = Math.min(...over.map((p) => p.test))
    expect(over[over.length - 1].test).toBeGreaterThan(minTest + 0.03)
  })
})
