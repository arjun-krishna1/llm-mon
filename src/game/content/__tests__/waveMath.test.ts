// Gym 6 (the Wave Tower): lock the floors' numbers and prove each floor has exactly the
// intended way through (so no floor can be passed without its idea).
import { describe, expect, it } from 'vitest'
import {
  F1_TONES, F1_WAVE, F2, F3, F4, HARDM, MIXER, MIXER_TEST, combAt, decodeBlocks, encodeBlocks, f1Solved, f1Start, f2Left,
  f2Solved, f4Comb, fuse, fuseCheck, gauntlet, hardSolved, heardCount, heardInputs, holdsLabel, label, lags, members, mixerSongs,
  mixerTest, offsets, outline, reach, runMachine, screen, size, songAt, treeLevels, type Socket, type ToneBlock,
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
  it('the fuser takes neighbours in time of one width (1 + 5 jams)', () => {
    expect(fuseCheck(1, 5)).toBe('apart')
    expect(fuseCheck(5, 1)).toBe('apart')
    expect(fuseCheck(fuse(1, 2), 3)).toBe('size')
    expect(fuseCheck(fuse(1, 2), fuse(5, 6))).toBe('apart')
    expect(fuseCheck(fuse(1, 2), fuse(3, 4))).toBe('ok')
  })
  it('an old save with a block of strangers starts over', () => {
    expect(decodeBlocks(encodeBlocks([fuse(1, 5), 2, 3, 4, 6, 7, 8]))).toBeNull()
  })
  it('a misaligned pair (2 with 3) strands its neighbours', () => {
    // 1 and 4 can only pair with a single tone next to them in time, and both of theirs are taken
    const b: ToneBlock[] = [1, fuse(2, 3), 4, 5, 6, 7, 8]
    expect(fuseCheck(1, b[1])).toBe('size')
    expect(fuseCheck(1, 4)).toBe('apart')
    expect(fuseCheck(4, 5)).toBe('ok')
  })
  it('the only clean whole is the aligned tree (exhaustive)', () => {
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
  it('one layer at once: a coarse outline, not an average', () => {
    const o = outline()
    expect(new Set(o).size).toBe(3)
    // the shape survives (same ups and downs), the detail does not
    o.forEach((v, i) => expect(Math.sign(v)).toBe(Math.sign(F1_WAVE[i]) * (Math.abs(F1_WAVE[i]) >= 2 ? 1 : 0)))
    expect(o).not.toEqual(F1_WAVE)
  })
  it('the tower\'s test is a real experiment (MIXER_TEST)', () => {
    const { practice, test } = mixerSongs()
    expect(practice.length).toBe(MIXER.practice)
    expect(practice.length + test.length).toBe(MIXER.songs)
    // balanced: a coin gets half right
    expect(test.filter((x) => x.y > 0).length / test.length).toBeGreaterThan(0.35)
    expect(test.filter((x) => x.y > 0).length / test.length).toBeLessThan(0.65)
    const r = mixerTest()
    expect(r).toEqual({ ...MIXER_TEST })
    // fewer knobs, and right on songs it never practised on
    expect(r.treeKnobs).toBeLessThanOrEqual(r.flatKnobs)
    expect(r.tree - r.flat).toBeGreaterThanOrEqual(20)
    expect(r.flatPractice).toBeGreaterThan(r.flat) // the one layer learned its practice songs by heart
  }, 120_000)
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
    expect(heardCount([8, 4, 2, 1], 16)).toBe(16) // the set does not depend on the order
    expect(reach([1, 2, 4, 8])).toBe(16)
    expect(reach([8, 4, 2, 1])).toBe(16)
  })
  it('small skips first: every level a run; 8, 4, 2, 1: combs', () => {
    const up = treeLevels([1, 2, 4, 8])
    expect(up.map((l) => l.fuse)).toEqual(['run', 'run', 'run', 'run'])
    expect(up.map((l) => l.holds.length)).toEqual([2, 4, 8, 16])
    expect(up.map((l) => holdsLabel(l.holds, 16))).toEqual(['15-16', '13-16', '9-16', '1-16'])
    const down = treeLevels([8, 4, 2, 1])
    expect(down.map((l) => l.fuse)).toEqual(['gap', 'gap', 'gap', 'run'])
    expect(holdsLabel(down[0].holds, 16)).toBe('8 16')
    expect(holdsLabel(down[1].holds, 16)).toBe('4 8 12 16')
    expect(combAt([8, 4, 2, 1])).toBe(1)
    expect(combAt([1, 2, 4, 8])).toBe(0)
    // plain stairs overlap (some tones heard twice), never a comb
    expect(treeLevels([1, 1, 1, 1]).map((l) => l.fuse)).toEqual(['run', 'overlap', 'overlap', 'overlap'])
    expect(f2Solved([8, 4, 2, 1])).toBe(false)
    expect(f2Solved([1, 2, 4, 8])).toBe(true)
  })
  it('reaching far is not enough: holes are deaf (2, 2, 4, 8 hears every other input)', () => {
    const h = heardInputs([2, 2, 4, 8], 16)
    expect(h.filter(Boolean).length).toBe(8)
    expect(h[14]).toBe(false)
    expect(heardCount([8, 4, 4, 2], 16)).toBe(8)
  })
  it('24 orders hear all 16; only 1, 2, 4, 8 opens the door', () => {
    const hear: string[] = []
    const sols: string[] = []
    for (const a of F2.kinds) for (const b of F2.kinds) for (const c of F2.kinds) for (const d of F2.kinds) {
      const s = [a, b, c, d]
      if (Object.values(f2Left(s)).some((v) => v < 0)) continue
      if (heardCount(s, F2.inputs) === F2.inputs) hear.push([...s].sort((x, y) => x - y).join(','))
      if (f2Solved(s)) sols.push(s.join(','))
    }
    expect(new Set(hear)).toEqual(new Set(['1,2,4,8']))
    expect(hear.length).toBe(24)
    expect(sols).toEqual(['1,2,4,8'])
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
  it('machine B starts on pairs: 12, 6, 3, then a jam (1 left over)', () => {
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
  it('1, 2, 4 walks all sixteen; shallow towers fall on step 8', () => {
    expect(lags([1, 2, 4])).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(gauntlet([1, 2, 4]).firstWrong).toBe(0)
    expect(gauntlet([4, 2, 1]).firstWrong).toBe(0)
    expect(gauntlet(F4.start).firstWrong).toBe(8)
    expect(gauntlet([2, 4, 8]).firstWrong).toBe(8)
    expect(gauntlet([1, 2, 8]).firstWrong).toBe(8)
  })
  it('within budget only 1, 2, 4 (in order) gets across', () => {
    const ok: string[] = []
    for (const a of F4.options) for (const b of F4.options) for (const c of F4.options) {
      const s: Socket[] = [a, b, c]
      if (s.filter((v) => v === 'W').length > 1) continue
      const cost = s.reduce<number>((t, v) => t + (v === 'W' ? F4.wideCost : v ? F4.pairCost : 0), 0)
      if (cost > F4.budget) continue
      if (f4Comb(s) === 0 && gauntlet(s).firstWrong === 0) ok.push(s.map(String).join(','))
    }
    expect(ok).toEqual(['1,2,4'])
    expect(F4.wideCost).toBeGreaterThan(F4.budget)
    expect(f4Comb([4, 2, 1])).toBe(1)
    expect(f4Comb([1, 4, 2])).toBe(2)
    expect(f4Comb(F4.start)).toBe(0)
  })
})

describe('B1: hard mode (threes)', () => {
  it('fusing three at a time, 1, 3, 9 hears all 27; the start does not', () => {
    expect(heardCount(HARDM.start, HARDM.inputs, HARDM.kernel)).toBeLessThan(HARDM.inputs)
    const sols: string[] = []
    for (const a of HARDM.options) for (const b of HARDM.options) for (const c of HARDM.options) if (hardSolved([a, b, c])) sols.push([a, b, c].join(','))
    expect(sols).toEqual(['1,3,9'])
    expect(heardCount([9, 3, 1], HARDM.inputs, HARDM.kernel)).toBe(27)
    expect(combAt([9, 3, 1], 3)).toBe(1)
    expect(offsets([1, 3, 9], 3).length).toBe(27)
  })
})
