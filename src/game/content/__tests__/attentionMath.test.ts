// Gym 7 rooms and the Probe quest (CONTENT-S5A): the planned solutions work, the planned failures fail.
import { describe, expect, it } from 'vitest'
import { HEADS, R1, R2, R3_BUDGET, R5, RECORDINGS, SEALED, accuracy, attend, attendMasked, labelsSeen, leansOn, lesson, probePasses, r1Solved, r2Solved, r3Solved, r4Answer, r4Solved, r5Verdict, rackLeft, readOut, softmax, trainProbe, type Recording } from '../attentionMath'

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
  it('room 3: three highways, and only the choices that carry the lesson back to every layer pass', () => {
    const all: boolean[][] = []
    for (let m = 0; m < 32; m++) all.push([0, 1, 2, 3, 4].map((k) => !!(m & (1 << k))))
    const ok = all.filter((b) => r3Solved(b))
    // budget 3: the first layer's highway helps nobody behind it, so it is one of the two plain layers
    expect(ok.length).toBe(4)
    for (const b of ok) { expect(b[0]).toBe(false); expect(b.filter(Boolean).length).toBe(R3_BUDGET) }
    expect(r3Solved([true, true, true, true, true])).toBe(false) // over budget
    expect(lesson([true, true, true, false, false])[0]).toBeCloseTo(0.25)
  })
  it('room 4: no BITES plaque ties; the door wants an order the player has to work out', () => {
    expect(r4Answer([0, 0, 0]).clear).toBe(false)
    expect(r4Solved([3, 2, 1], 0)).toBe(true) // MAN BITES DOG: MAN bit
    expect(r4Solved([1, 2, 3], 0)).toBe(false) // DOG BITES MAN: DOG bit
    expect(r4Solved([1, 2, 3], 1)).toBe(true) // DOG BITES MAN: MAN was bitten
    expect(r4Solved([3, 2, 1], 1)).toBe(false)
  })
  it('room 5: masked weights are 0, the rest re-normalise; only the curtain right after the guessing token works', () => {
    for (let v = 1; v <= 6; v++) {
      const w = attendMasked(v)
      expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9)
      for (let i = v; i < 6; i++) expect(w[i]).toBe(0)
    }
    expect(r5Verdict(6)).toBe('peeked')
    expect(r5Verdict(R5.now + 1)).toBe('ok')
    expect(r5Verdict(R5.now)).toBe('blind')
    expect(r5Verdict(3)).toBe('clueless')
    expect(readOut(R5.tokens, attendMasked(5)).token).toBe('ON')
    expect(readOut(R5.tokens, attendMasked(6)).token).toBe('MAT')
  })
})

describe('the probe', () => {
  const first = RECORDINGS.slice(0, 4)
  it('trained on the first four it fits them, leans on C, and fails the sealed test', () => {
    const p = trainProbe(first)
    expect(accuracy(p, first)).toBe(1)
    expect(leansOn(p)).toBe('C')
    expect(probePasses(p)).toBe(false)
  })
  it('with all six it leans on A and passes both sealed recordings', () => {
    const p = trainProbe(RECORDINGS)
    expect(accuracy(p, RECORDINGS)).toBe(1)
    expect(leansOn(p)).toBe('A')
    expect(probePasses(p)).toBe(true)
    expect(SEALED.map((r) => r.watched)).toEqual([true, false])
  })
  it('of all 63 training sets, only ones that break the indoors pattern pass (no DROP shortcut)', () => {
    // a set breaks the pattern when it has both labels and neuron C alone cannot sort them with any margin (0.1)
    const cSorts = (set: Recording[]) => {
      const w = set.filter((r) => r.watched).map((r) => r.acts[2])
      const u = set.filter((r) => !r.watched).map((r) => r.acts[2])
      return Math.min(...w) > Math.max(...u) + 0.1 || Math.max(...w) + 0.1 < Math.min(...u)
    }
    let passed = 0
    for (let m = 1; m < 64; m++) {
      const set = RECORDINGS.filter((_, i) => m & (1 << i))
      if (!probePasses(trainProbe(set))) continue
      passed++
      expect(labelsSeen(set), set.map((r) => r.id).join(',')).toBe('both')
      expect(cSorts(set), set.map((r) => r.id).join(',')).toBe(false)
      expect(set.some((r) => r.id === 'cafe' || r.id === 'park' || (r.watched === false && r.where === 'outdoors'))).toBe(true)
    }
    expect(passed).toBeGreaterThan(0)
    expect(probePasses(trainProbe(RECORDINGS.filter((r) => r.watched)))).toBe(false)
    expect(probePasses(trainProbe([RECORDINGS[0], RECORDINGS[1]]))).toBe(false)
  })
})
