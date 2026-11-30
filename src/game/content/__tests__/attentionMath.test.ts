// Gym 7 rooms and the Probe quest (CONTENT-S5A): the planned solutions work, the planned failures fail.
import { describe, expect, it } from 'vitest'
import { HELD_OUT, HEADS, R1, R2, RECORDINGS, accuracy, attend, gateOpen, leansOn, plaquesFor, probeSays, r1Solved, r2Solved, r3Solved, r4Answer, r4Solved, rackLeft, readOut, softmax, stream, trainProbe } from '../attentionMath'

describe('attention rooms', () => {
  it('softmax weights sum to 1', () => {
    for (const s of [[0, 0, 0, 0], [3, 0, 0, 0], [3, 3, 0]]) expect(softmax(s).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9)
  })
  it('room 1: blank keys blur, two ANIMAL plates split, one on CAT answers', () => {
    expect(attend(['', '', '', ''], HEADS.gold1.wants)[0]).toBeCloseTo(0.25)
    expect(readOut(R1.tokens, attend(['', 'ANIMAL', '', 'ANIMAL'], HEADS.gold1.wants)).clear).toBe(false)
    expect(r1Solved(['LITTLE', 'ANIMAL', 'ACTION', 'PLACE'])).toBe(true)
    expect(r1Solved(['ANIMAL', 'LITTLE', 'ACTION', 'PLACE'])).toBe(false)
    expect(rackLeft(R1, ['LITTLE', 'ANIMAL', '', ''])).toEqual(['ANIMAL', 'PLACE', 'ACTION'])
  })
  it('room 2: one head asking two things blurs; two heads answer both', () => {
    const keys = ['LITTLE', 'ANIMAL', 'ACTION', 'LINK', 'LITTLE', 'PLACE']
    expect(readOut(R2.tokens, attend(keys, HEADS.gold2.wants)).clear).toBe(false)
    expect(r2Solved(keys, false)).toBe(false)
    expect(r2Solved(keys, true)).toBe(true)
  })
  it('room 3: without the highway the start fades; four bypasses carry it', () => {
    expect(stream([false, false, false, false, false]).bright[0]).toBeCloseTo(0.6 ** 5)
    expect(gateOpen([false, false, false, false, false], 1)).toBe(true)
    expect(gateOpen([false, false, false, false, false], 2)).toBe(false)
    expect(r3Solved([true, true, true, true, true])).toBe(true)
    expect(r3Solved([false, true, true, true, true])).toBe(true)
    expect(r3Solved([false, false, true, true, true])).toBe(false)
  })
  it('room 4: positions decide who bit whom', () => {
    expect(r4Answer([0, 0, 0]).clear).toBe(false)
    expect(r4Solved(plaquesFor(0), 0)).toBe(true)
    expect(r4Answer(plaquesFor(0)).token).toBe('DOG')
    expect(r4Answer(plaquesFor(1)).token).toBe('MAN')
    expect(r4Solved(plaquesFor(0), 1)).toBe(false)
  })
})

describe('the probe', () => {
  const first = RECORDINGS.slice(0, 4)
  it('trained on the first four it fits them, leans on C, and fails the held-out case', () => {
    const p = trainProbe(first)
    expect(accuracy(p, first)).toBe(1)
    expect(leansOn(p)).toBe('C')
    expect(probeSays(p, HELD_OUT)).toBeLessThan(0.5)
  })
  it('with the two pattern-breakers it leans on A and passes', () => {
    const p = trainProbe(RECORDINGS)
    expect(accuracy(p, RECORDINGS)).toBe(1)
    expect(leansOn(p)).toBe('A')
    expect(probeSays(p, HELD_OUT)).toBeGreaterThan(0.5)
  })
})
