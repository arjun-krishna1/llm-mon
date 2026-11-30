// Gym 6 (the Wave Tower): lock the floors' numbers and prove each floor has exactly the
// intended way through (so no floor can be passed without its idea).
import { describe, expect, it } from 'vitest'
import {
  F1_TONES, F2, F3, F4, HARDM, decodeBlocks, encodeBlocks, f1Solved, f1Start, f2Left, f2Solved, fuse, fuseCheck,
  gauntlet, hardSolved, heardCount, heardInputs, label, lags, members, mush, noisy, offsets, reach, runMachine,
  screen, size, songAt, type Socket, type ToneBlock,
} from '../waveMath'

describe('2F: fuse in a tree', () => {
  it('pairs of neighbours, then pairs of pairs, solve it; the result is clean', () => {
    let b: ToneBlock[] = f1Start()
    const pairUp = (xs: ToneBlock[]): ToneBlock[] => {
      const out: ToneBlock[] = []
      for (let i = 0; i < xs.length; i += 2) {
        expect(fuseCheck(xs[i], xs[i + 1])).toBe('ok')
        out.push(fuse(xs[i], xs[i + 1]))
      }
      return out
    }
    b = pairUp(b)
    expect(b.map(label)).toEqual(['1-2', '3-4', '5-6', '7-8'])
    b = pairUp(b)
    b = pairUp(b)
    expect(f1Solved(b)).toBe(true)
    expect(screen(b).every((c) => c.kind === 'clean' && c.level === 3)).toBe(true)
  })
  it('strangers fuse into noise, and a block of different width jams the fuser', () => {
    expect(fuseCheck(1, 5)).toBe('noise')
    expect(noisy(fuse(1, 5))).toBe(true)
    expect(label(fuse(5, 1))).toBe('1+5')
    expect(fuseCheck(fuse(1, 2), 3)).toBe('size')
    // a noisy pair poisons everything built on it
    const bad = fuse(fuse(1, 3), fuse(2, 4))
    expect(noisy(bad)).toBe(true)
    expect(screen([bad, 5, 6, 7, 8])[0].kind).toBe('noise')
  })
  it('a misaligned pair (2 with 3) strands its neighbours: no clean whole can be built from it', () => {
    // 1 and 4 can only pair with a single tone next to them in time, and both of theirs are taken
    const b: ToneBlock[] = [1, fuse(2, 3), 4, 5, 6, 7, 8]
    expect(fuseCheck(1, b[1])).toBe('size')
    expect(fuseCheck(1, 4)).toBe('noise')
    expect(fuseCheck(4, 5)).toBe('ok')
  })
  it('the only clean way to one block is the aligned tree (exhaustive over fuse orders)', () => {
    const seen = new Set<string>()
    let solved = 0
    const solvedTrees = new Set<string>()
    const walk = (blocks: ToneBlock[]) => {
      const key = encodeBlocks([...blocks].sort((a, b) => members(a)[0] - members(b)[0]))
      if (seen.has(key)) return
      seen.add(key)
      if (f1Solved(blocks)) { solved++; solvedTrees.add(encodeBlocks(blocks)); return }
      for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
        if (fuseCheck(blocks[i], blocks[j]) !== 'ok') continue
        walk([...blocks.filter((_, k) => k !== i && k !== j), fuse(blocks[i], blocks[j])])
      }
    }
    walk(f1Start())
    expect(solved).toBeGreaterThan(0)
    expect([...solvedTrees]).toEqual(['[[[[1,2],[3,4]],[[5,6],[7,8]]]]'])
  })
  it('all at once is mush: the shape is crushed', () => {
    const m = mush()
    expect(Math.max(...m) - Math.min(...m)).toBeLessThan(3) // the wave spans 6
  })
  it('saved state round-trips and rejects junk', () => {
    const b: ToneBlock[] = [fuse(1, 2), 3, 4, fuse(fuse(5, 6), fuse(7, 8))]
    expect(decodeBlocks(encodeBlocks(b))).toEqual(b)
    expect(decodeBlocks('[1,2,3]')).toBeNull()
    expect(decodeBlocks('[[1,1],2,3,4,5,6,7,8]')).toBeNull()
    expect(decodeBlocks('nope')).toBeNull()
    expect(f1Start().length).toBe(F1_TONES)
    expect(size(fuse(fuse(1, 2), fuse(3, 4)))).toBe(4)
  })
})

describe('3F: how far can you hear', () => {
  it('plain 1-step stairs everywhere hear 5 of 16; doubling every level hears all 16', () => {
    expect(heardCount(F2.start, F2.inputs)).toBe(5)
    expect(heardCount([1, 2, 4, 8], 16)).toBe(16)
    expect(heardCount([8, 4, 2, 1], 16)).toBe(16)
    expect(reach([1, 2, 4, 8])).toBe(16)
  })
  it('reaching far is not enough: holes are deaf (2, 2, 4, 8 hears every other input)', () => {
    const h = heardInputs([2, 2, 4, 8], 16)
    expect(h.filter(Boolean).length).toBe(8)
    expect(h[14]).toBe(false)
    expect(heardCount([8, 4, 4, 2], 16)).toBe(8)
  })
  it('with the rack as stocked, the only way to all 16 uses 1, 2, 4 and 8 once each', () => {
    const sols: string[] = []
    for (const a of F2.kinds) for (const b of F2.kinds) for (const c of F2.kinds) for (const d of F2.kinds) {
      const s = [a, b, c, d]
      if (Object.values(f2Left(s)).some((v) => v < 0)) continue
      if (f2Solved(s)) sols.push([...s].sort((x, y) => x - y).join(','))
    }
    expect(new Set(sols)).toEqual(new Set(['1,2,4,8']))
    expect(sols.length).toBe(24) // any order
  })
})

describe('4F: shapes', () => {
  it('machine A starts on one giant fuse: too many parts', () => {
    const r = runMachine(F3.A.inputs, F3.A.start, F3.A.budget)
    expect(r.overBudget).toBe(true)
    expect(r.ok).toBe(false)
    expect(runMachine(8, [2, 2, 2], 6).ok).toBe(true)
    expect(runMachine(8, [2, 2, 2], 6).counts).toEqual([8, 4, 2, 1])
  })
  it('machine B starts on pairs: 12, 6, 3, and then the third level jams with one left over', () => {
    const r = runMachine(F3.B.inputs, F3.B.start, F3.B.budget)
    expect(r.counts).toEqual([12, 6, 3])
    expect(r.jamAt).toBe(3)
    expect(r.leftover).toBe(1)
    expect(runMachine(12, [2, 2, 3], 7).ok).toBe(true)
    expect(runMachine(12, [12, 0, 0], 7).overBudget).toBe(true)
    expect(runMachine(12, [2, 6, 0], 7).overBudget).toBe(true)
  })
  it('every working machine is a hierarchy: no single level fuses everything', () => {
    for (const M of [F3.A, F3.B]) {
      for (const a of F3.options) for (const b of F3.options) for (const c of F3.options) {
        const r = runMachine(M.inputs, [a, b, c], M.budget)
        if (r.ok) expect([a, b, c].filter((g) => g > 0).length).toBeGreaterThanOrEqual(2)
      }
    }
  })
})

describe('5F: the gauntlet', () => {
  it('the song: two phrases the same but for the last note', () => {
    expect(Array.from({ length: 16 }, (_, i) => songAt(i)).join('')).toBe('CEGECGEDCEGECGEE')
  })
  it('1, 2, 4 hears eight back and walks all sixteen; shallow towers fall on the eighth step', () => {
    expect(lags([1, 2, 4])).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(gauntlet([1, 2, 4]).firstWrong).toBe(0)
    expect(gauntlet([4, 2, 1]).firstWrong).toBe(0)
    expect(gauntlet(F4.start).firstWrong).toBe(8)
    expect(gauntlet([2, 4, 8]).firstWrong).toBe(8)
    expect(gauntlet([1, 2, 8]).firstWrong).toBe(8)
  })
  it('within the parts budget, only 1, 2, 4 (any order) gets across; the wide fuser costs too much', () => {
    const ok: string[] = []
    for (const a of F4.options) for (const b of F4.options) for (const c of F4.options) {
      const s: Socket[] = [a, b, c]
      if (s.filter((v) => v === 'W').length > 1) continue
      const cost = s.reduce<number>((t, v) => t + (v === 'W' ? F4.wideCost : v ? F4.pairCost : 0), 0)
      if (cost > F4.budget) continue
      if (gauntlet(s).firstWrong === 0) ok.push(s.map(String).sort().join(','))
    }
    expect(new Set(ok)).toEqual(new Set(['1,2,4']))
    expect(F4.wideCost).toBeGreaterThan(F4.budget)
  })
})

describe('B1: hard mode (threes)', () => {
  it('fusing three at a time, 1, 3, 9 hears all 27; the start does not', () => {
    expect(heardCount(HARDM.start, HARDM.inputs, HARDM.kernel)).toBeLessThan(HARDM.inputs)
    const sols: string[] = []
    for (const a of HARDM.options) for (const b of HARDM.options) for (const c of HARDM.options) if (hardSolved([a, b, c])) sols.push([a, b, c].sort((x, y) => x - y).join(','))
    expect(new Set(sols)).toEqual(new Set(['1,3,9']))
    expect(offsets([1, 3, 9], 3).length).toBe(27)
  })
})
