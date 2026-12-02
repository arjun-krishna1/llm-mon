// CONTENT-S7A: the post-game's pure puzzle maths: the Mark I's board (markIMath.ts), the institute's held-out bench
// (heldoutMath.ts) and Turing's teleprinter rounds (turingGame.ts).
import { describe, expect, it } from 'vitest'
import { ROUNDS, ZERO, allSorted, bestOneLine, learn, lineEnds, output } from '../markIMath'
import { TASKS, TEST_SIZE, runTest, shuffled } from '../heldoutMath'
import { IMITATION_ROUNDS, judge } from '../turingGame'

describe('the Mark I', () => {
  it('one line sorts rounds 1-3; XOR, three at best', () => {
    for (const r of ROUNDS.filter((x) => x.separable)) expect(bestOneLine(r.pts), r.title).toBe(r.pts.length)
    const xor = ROUNDS.find((r) => r.id === 4)!
    expect(bestOneLine(xor.pts)).toBe(3)
  })
  it('the learning rule finds a line when there is one, and never settles on exclusive or', () => {
    for (const r of ROUNDS.filter((x) => x.separable)) {
      const res = learn(ZERO, r.pts)
      expect(res.settled, r.title).toBe(true)
      expect(allSorted(r.pts, res.unit)).toBe(true)
    }
    expect(learn(ZERO, ROUNDS[3].pts).settled).toBe(false)
  })
  it('two hidden units, OR-ed, sort exclusive or', () => {
    const r = ROUNDS[4]
    const a = { w1: 1, w2: -1, b: -1 }
    const b = { w1: -1, w2: 1, b: -1 }
    expect(allSorted(r.pts, a, b)).toBe(true)
    expect(output(a, 1, 1, b)).toBe(false)
  })
  it('draws a line across the board when the dials make one', () => {
    expect(lineEnds(ZERO)).toBeNull()
    const e = lineEnds({ w1: 1, w2: 0, b: 0 })!
    expect(e.map(([x, y]) => [Math.abs(x), y])).toEqual([[0, -2.5], [0, 2.5]])
  })
})

describe('the held-out bench', () => {
  it('only a test of unseen cards is clean; reworded cards leak like seen ones', () => {
    for (const t of TASKS) {
      const fresh = t.pile.filter((c) => c.kind === 'new')
      expect(fresh.length, t.id).toBeGreaterThanOrEqual(TEST_SIZE)
      expect(runTest(fresh.slice(0, TEST_SIZE)).kind).toBe('clean')
      expect(runTest(t.pile.filter((c) => c.kind !== 'new').slice(0, TEST_SIZE)).kind).toBe('blind')
      const leaky = runTest([t.pile.find((c) => c.kind === 'near')!, ...fresh.slice(0, TEST_SIZE - 1)])
      expect(leaky.kind).toBe('leaky')
      expect(leaky.memoriser).toBe(1)
    }
  })
  it('shuffles the pile without losing cards', () => {
    const p = shuffled(TASKS[0].pile, 42)
    expect(new Set(p.map((c) => c.text))).toEqual(new Set(TASKS[0].pile.map((c) => c.text)))
  })
})

describe('the imitation game', () => {
  it('five rounds, judged by verdict and reason', () => {
    expect(IMITATION_ROUNDS.length).toBe(5)
    const settles = IMITATION_ROUNDS.filter((r) => r.settles)
    expect(settles.length).toBeGreaterThanOrEqual(2)
    expect(settles.length).toBeLessThan(IMITATION_ROUNDS.length)
    for (const r of IMITATION_ROUNDS) {
      const other = r.person === 'A' ? 'B' : 'A'
      expect(judge(r, other, 0)).toBe('wrong')
      if (r.settles) {
        expect(r.why).toBeDefined()
        expect(judge(r, r.person, r.why!.sound)).toBe('right')
        for (let k = 0; k < r.why!.options.length; k++) if (k !== r.why!.sound) expect(judge(r, r.person, k)).toBe('lucky')
        expect(judge(r, '?')).toBe('unsure')
      } else {
        expect(judge(r, '?')).toBe('right')
        expect(judge(r, r.person)).toBe('lucky')
      }
    }
    // the paper's sum: its answer is off by a hundred
    expect(34957 + 70764).toBe(105721)
  })
})
