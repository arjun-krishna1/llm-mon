// Gym 8 (the Token Works): lock the tokenizer and prove each press room has exactly the intended way
// through (so no room can be passed without the idea).
import { describe, expect, it } from 'vitest'
import {
  R1, R2, R3, STRAWBERRY_EMOJI, allSequences, bakeryTokens, chunksWith, countLetter, decode, encode, fits, label, loadMerges,
  merge, MOVE_VOCAB, moveTokens, nameBytes, nameCost, pairCounts, roomLine, saveMerges, startLine, tokenCount, topCount, train, utf8, wasTop,
} from '../tokenMath'
import { tokenCost } from '../../battle/core/arena'

const labels = (line: ReturnType<typeof startLine>) => line.map((w) => w.map(label))

describe('text as bytes', () => {
  it('UTF-8: one byte for a plain letter, three for a Japanese letter, four for an emoji', () => {
    expect(utf8('A')).toEqual([65])
    expect(utf8('い')).toEqual([0xe3, 0x81, 0x84])
    expect(utf8('ち')).toEqual([0xe3, 0x81, 0xa1])
    expect(utf8('ご')).toEqual([0xe3, 0x81, 0x94])
    expect(utf8(STRAWBERRY_EMOJI)).toEqual([0xf0, 0x9f, 0x8d, 0x93])
    expect(utf8('é')).toEqual([0xc3, 0xa9])
    // matches the platform's encoder
    for (const s of ['strawberry', 'いちご', STRAWBERRY_EMOJI, 'Ünïcödé ✓']) expect(utf8(s)).toEqual([...new TextEncoder().encode(s)])
  })
  it('decodes whole characters and refuses a cut one; labels show the part in hex', () => {
    expect(decode(utf8('いちご'))).toBe('いちご')
    expect(decode([0xe3, 0x81])).toBeNull()
    expect(label([0xe3, 0x81])).toBe('E381')
    expect(label([0xe3, 0x81, 0x84, 0xe3, 0x81])).toBe('いE381')
    expect(label(utf8('low'))).toBe('low')
  })
  it('the lobby typewriter prints a name as bytes', () => {
    expect(nameBytes('Arjun')).toEqual([65, 114, 106, 117, 110])
  })
})

describe('byte-pair encoding', () => {
  it('counts adjacent pairs inside words, most frequent first, ties by first appearance', () => {
    const pc = pairCounts(startLine('low lower lowest'))
    expect(pc.slice(0, 3).map((p) => [label(p.a) + label(p.b), p.count])).toEqual([['lo', 3], ['ow', 3], ['we', 2]])
    // overlapping runs count every pair, as minbpe's get_stats does
    expect(pairCounts(startLine('aaa'))[0].count).toBe(2)
    // never across a space
    expect(pairCounts(startLine('ab ba')).map((p) => label(p.a) + label(p.b))).toEqual(['ab', 'ba'])
  })
  it('merges every occurrence, left to right, without overlap', () => {
    const a = utf8('a')
    expect(labels(merge(startLine('aaa'), a, a))).toEqual([['aa', 'a']])
    expect(labels(merge(startLine('low lower lowest'), utf8('l'), utf8('o')))).toEqual([['lo', 'w'], ['lo', 'w', 'e', 'r'], ['lo', 'w', 'e', 's', 't']])
  })
  it('training is the loop: the line gets shorter by each merge’s count', () => {
    const counts = [0, 1, 2, 3, 4].map((n) => tokenCount(train(startLine(R1.text), n).line))
    expect(counts).toEqual([14, 11, 8, 6, 5])
    expect(train(startLine(R1.text), 3).merges.map(([a, b]) => label(a) + '+' + label(b))).toEqual(['l+o', 'lo+w', 'low+e'])
  })
  it('encode applies learned merges in order (a new word reuses old merges)', () => {
    const { merges } = train(startLine('low lower lowest'), 3)
    expect(labels(encode('slower', merges))).toEqual([['s', 'lowe', 'r']])
  })
  it('a merge history round-trips through a flag', () => {
    const { merges } = train(startLine(R3.text, 'bytes'), 4)
    expect(loadMerges(saveMerges(merges))).toEqual(merges)
    expect(loadMerges(undefined)).toEqual([])
  })
})

describe('the press rooms', () => {
  it('room 1 (THE TALLY): 14 letters; three top-pair fuses fit the 6-token chase', () => {
    let line = roomLine(R1, [])
    expect(tokenCount(line)).toBe(14)
    expect(fits(R1, line)).toBe(false)
    for (let k = 0; k < 3; k++) {
      const top = pairCounts(line)[0]
      expect(wasTop(line, top.a, top.b)).toBe(true)
      line = merge(line, top.a, top.b)
    }
    expect(tokenCount(line)).toBe(6)
    expect(fits(R1, line)).toBe(true)
    // with three fuses, only top pairs fit
    const seqs = allSequences(R1, 3)
    expect(seqs.filter((s) => s.fits).every((s) => s.greedy)).toBe(true)
  })
  it('room 2: fits in three merges iff each took a top pair', () => {
    const seqs = allSequences(R2, R2.plates!)
    expect(seqs.length).toBeGreaterThan(30)
    expect(seqs.some((s) => s.fits)).toBe(true)
    for (const s of seqs) expect(s.fits, s.merges.map(([a, b]) => label(a) + '+' + label(b)).join(' ')).toBe(s.greedy)
    // the trap: "st" is on the bed twice; fusing it first wastes a plate
    const line = roomLine(R2, [])
    expect(tokenCount(line)).toBe(16)
    expect(topCount(line)).toBe(4)
    expect(wasTop(line, utf8('s'), utf8('t'))).toBe(false)
  })
  it('room 3: 18 bytes; top-pair fuses bring it to 6', () => {
    let line = roomLine(R3, [])
    expect(tokenCount(line)).toBe(18)
    expect(pairCounts(line)[0]).toMatchObject({ a: [0xe3], b: [0x81], count: 6 })
    for (let k = 0; k < 4; k++) {
      const top = pairCounts(line)[0]
      line = merge(line, top.a, top.b)
    }
    expect(tokenCount(line)).toBe(6)
    expect(fits(R3, line)).toBe(true)
    const seqs = allSequences(R3, 4)
    for (const s of seqs) expect(s.fits).toBe(s.greedy)
    // the same meaning in English letters is ten letters; the emoji is four bytes on its own
    expect(utf8('strawberry').length).toBe(10)
    expect(utf8(STRAWBERRY_EMOJI).length).toBe(4)
  })
})

describe('the bakery: strawberry', () => {
  it('the counter sees two chunks, not ten letters', () => {
    expect(bakeryTokens()).toEqual(['straw', 'berry'])
  })
  it('counting chunks that hold an r says 2; spelling it out says 3', () => {
    expect(chunksWith(bakeryTokens(), 'r')).toBe(2)
    expect(countLetter('strawberry', 'r')).toBe(3)
  })
})

describe('the leader’s rule', () => {
  it('a move costs its name\u2019s BPE tokens (T-2)', () => {
    for (const n of ['Merge', 'Byte Bite', 'Extended Thinking', 'GPT-2 Burst', 'Le Chat']) expect(nameCost(n)).toBe(tokenCost(n))
    // the chunks are the name, word by word (spaces are free)
    for (const n of ['Extended Thinking', 'Residual Strike', 'Self-Attention', 'Move 37']) expect(moveTokens(n).join('')).toBe(n.replace(/ /g, ''))
    expect(MOVE_VOCAB.length).toBe(30)
    expect(moveTokens('Merge')).toEqual(['M', 'er', 'ge'])
    expect(nameCost('Extended Thinking')).toBe(11)
    expect(nameCost('Subword Split')).toBe(10)
    // common pieces are cheap, rare spellings are not: same letters, different cost
    expect(nameCost('Byte Bite')).toBeLessThan(8)
    expect(nameCost('Weight Decay')).toBe(11)
    expect(nameCost('Reasoning Effort')).toBeLessThan('ReasoningEffort'.length)
  })
})
