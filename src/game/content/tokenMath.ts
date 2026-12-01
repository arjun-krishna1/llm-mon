// Gym 8 (the Token Works, Redmond): the tokenizer behind every room, kept pure so
// content/__tests__/tokenMath.test.ts can lock it. gym8.ts draws and drives the rooms; redmond.ts
// uses it for the bakery's "strawberry" counter; tools/maps/redmond.py mirrors the room geometry.
//
// Karpathy, Zero to Hero 8 ("Let's build the GPT Tokenizer"): text is stored as bytes (UTF-8: one byte
// for a plain English letter, two to four for most other characters, four for an emoji). Byte-pair
// encoding (Gage 1994; brought to neural translation by Sennrich, Haddow and Birch 2016) starts from
// those small pieces and repeatedly merges the most frequent adjacent pair into one new token, every
// occurrence at once, left to right. Each merge adds one entry to the vocabulary and makes the text
// shorter: the trade the lecture keeps returning to (a bigger vocabulary, shorter sequences). As in
// GPT-2's tokenizer, text is first split into words, and merges never cross a word boundary.
//
// A token is its bytes (number[]). Labels decode them as text when they form whole characters, and
// show hex ("E3 81") when they do not.

export type Tok = number[]
/** A line of text as the press holds it: words, each a list of tokens. Merges never cross words. */
export type Line = Tok[][]

/** UTF-8 bytes of a string (TextEncoder semantics, written out so it runs anywhere). */
export function utf8(s: string): number[] {
  const out: number[] = []
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0
    if (c < 0x80) out.push(c)
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63))
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
  }
  return out
}

/** Decode bytes that form whole UTF-8 characters; null when they do not (a token cut mid-character). */
export function decode(b: number[]): string | null {
  let s = ''
  let i = 0
  while (i < b.length) {
    const x = b[i]
    const n = x < 0x80 ? 1 : (x & 0xe0) === 0xc0 ? 2 : (x & 0xf0) === 0xe0 ? 3 : (x & 0xf8) === 0xf0 ? 4 : 0
    if (!n || i + n > b.length) return null
    let c = n === 1 ? x : x & (n === 2 ? 0x1f : n === 3 ? 0x0f : 0x07)
    for (let k = 1; k < n; k++) {
      if ((b[i + k] & 0xc0) !== 0x80) return null
      c = (c << 6) | (b[i + k] & 63)
    }
    s += String.fromCodePoint(c)
    i += n
  }
  return s
}

export const hex = (b: number): string => b.toString(16).toUpperCase().padStart(2, '0')

/**
 * How the galley shows a token: its whole characters as text, and any bytes that are only part of a
 * character in hex ("E381": the first two bytes of a Japanese letter; "いE381": one letter and a part).
 */
export function label(t: Tok): string {
  let out = ''
  let i = 0
  while (i < t.length) {
    let done = false
    for (let n = 4; n >= 1 && !done; n--) {
      const s = i + n <= t.length ? decode(t.slice(i, i + n)) : null
      if (s !== null && [...s].length === 1) {
        out += s
        i += n
        done = true
      }
    }
    if (!done) {
      out += hex(t[i])
      i++
    }
  }
  return out
}

/**
 * Split text into words (on spaces) and each word into starting tokens: one per character
 * ('chars', the rooms with plain letters) or one per byte ('bytes', what a byte-level tokenizer like
 * GPT-2's starts from).
 */
export function startLine(text: string, mode: 'chars' | 'bytes' = 'chars'): Line {
  return text.split(' ').filter(Boolean).map((w) => (mode === 'bytes' ? utf8(w).map((b) => [b]) : [...w].map((ch) => utf8(ch))))
}

export const tokenCount = (line: Line): number => line.reduce((a, w) => a + w.length, 0)
const same = (a: Tok, b: Tok): boolean => a.length === b.length && a.every((x, i) => x === b[i])
const key = (a: Tok, b: Tok): string => `${a.join(',')}/${b.join(',')}`

export interface PairCount {
  a: Tok
  b: Tok
  count: number
  /** Order of first appearance, left to right (ties are broken by it, as a Python dict would). */
  first: number
}

/**
 * The tally board: every adjacent pair inside a word, how often it occurs, most frequent first
 * (ties: the one that appears first). Overlapping runs count every pair ("aaa": "aa" twice), as
 * minbpe's get_stats does; the merge then replaces left to right without overlap.
 */
export function pairCounts(line: Line): PairCount[] {
  const m = new Map<string, PairCount>()
  let n = 0
  for (const w of line) {
    for (let i = 0; i + 1 < w.length; i++) {
      const k = key(w[i], w[i + 1])
      const p = m.get(k)
      if (p) p.count++
      else m.set(k, { a: w[i], b: w[i + 1], count: 1, first: n++ })
    }
  }
  return [...m.values()].sort((x, y) => y.count - x.count || x.first - y.first)
}

/** The highest count on the tally board (0 when nothing can merge). */
export const topCount = (line: Line): number => pairCounts(line)[0]?.count ?? 0

/** Merge every occurrence of the pair (a, b), left to right, never across words. */
export function merge(line: Line, a: Tok, b: Tok): Line {
  return line.map((w) => {
    const out: Tok[] = []
    let i = 0
    while (i < w.length) {
      if (i + 1 < w.length && same(w[i], a) && same(w[i + 1], b)) {
        out.push([...a, ...b])
        i += 2
      } else {
        out.push(w[i])
        i++
      }
    }
    return out
  })
}

/** How many times the pair occurs (what the tally says for it). */
export function countOf(line: Line, a: Tok, b: Tok): number {
  return pairCounts(line).find((p) => same(p.a, a) && same(p.b, b))?.count ?? 0
}

/** Train: the BPE loop. `n` merges, each the most frequent pair (ties: first seen). */
export function train(line: Line, n: number): { merges: [Tok, Tok][]; line: Line } {
  const merges: [Tok, Tok][] = []
  let cur = line
  for (let k = 0; k < n; k++) {
    const top = pairCounts(cur)[0]
    if (!top || top.count < 1) break
    merges.push([top.a, top.b])
    cur = merge(cur, top.a, top.b)
  }
  return { merges, line: cur }
}

/** Encode text with learned merges, applied in the order they were learned (minbpe's encode). */
export function encode(text: string, merges: [Tok, Tok][], mode: 'chars' | 'bytes' = 'chars'): Line {
  let line = startLine(text, mode)
  for (const [a, b] of merges) line = merge(line, a, b)
  return line
}

/** Merge history saved in a flag: "i,j;i,j" where i/j are 1-based counts... kept simple: labels as hex runs. */
export function saveMerges(merges: [Tok, Tok][]): string {
  return merges.map(([a, b]) => `${a.map(hex).join('')}.${b.map(hex).join('')}`).join(';')
}
export function loadMerges(s: unknown): [Tok, Tok][] {
  if (typeof s !== 'string' || !s) return []
  const unhex = (h: string): Tok => (h.match(/../g) ?? []).map((x) => parseInt(x, 16)).filter((x) => Number.isFinite(x))
  return s.split(';').map((p) => p.split('.')).filter((p) => p.length === 2 && p[0] && p[1]).map(([a, b]) => [unhex(a), unhex(b)] as [Tok, Tok])
}

// ============================================================================ the rooms
// Each press room sets one line of type in its galley. The tally board shows pairCounts(); A on a pair
// in the galley fuses every occurrence; the chase (the narrow door) opens when the line fits `budget`.

export interface PressRoom {
  id: string
  /** The line the press is setting. */
  text: string
  mode: 'chars' | 'bytes'
  /** The chase door opens when the line is at most this many tokens. */
  budget: number
  /** Room 2 only: the merge plates. Every merge uses one; with none left the line is final until reset. */
  plates?: number
}

/** Room 1, THE TALLY: fuse the pair the tally ranks first; the line shrinks; 14 letters must fit 6. */
export const R1: PressRoom = { id: 'r1', text: 'low lower lowest', mode: 'chars', budget: 6 }
/**
 * Room 2, THREE PLATES: three merges only (a small vocabulary). Only a pair the tally ranks first, every
 * time, gets the line under budget; any other merge wastes a plate (proved for every possible choice by
 * tokenMath.test). The trap: "st" looks like the most English pair on the bed, and occurs only twice.
 */
export const R2: PressRoom = { id: 'r2', text: 'tar star start tart', mode: 'chars', budget: 7, plates: 3 }
/** Room 3, BYTES: strawberry in Japanese (ichigo), twice: each character is three bytes. */
export const R3: PressRoom = { id: 'r3', text: 'いちご いちご', mode: 'bytes', budget: 6 }
/** The emoji at room 3's door: one strawberry, four bytes. */
export const STRAWBERRY_EMOJI = '\u{1F353}'

/** The state of a press room after a list of merges the player made (in order). */
export function roomLine(room: PressRoom, merges: [Tok, Tok][]): Line {
  let line = startLine(room.text, room.mode)
  for (const [a, b] of merges) line = merge(line, a, b)
  return line
}
export const fits = (room: PressRoom, line: Line): boolean => tokenCount(line) <= room.budget
export const platesLeft = (room: PressRoom, merges: [Tok, Tok][]): number => (room.plates === undefined ? Infinity : room.plates - merges.length)

/** Was this merge (made on `line`) a top pair on the tally? */
export const wasTop = (line: Line, a: Tok, b: Tok): boolean => countOf(line, a, b) > 0 && countOf(line, a, b) === topCount(line)

/**
 * Every way to spend `plates` merges on `room` (any adjacent pair each time). For the tests: which
 * sequences end with the line under budget, and whether each of their steps picked a top pair.
 */
export function allSequences(room: PressRoom, plates: number): { merges: [Tok, Tok][]; fits: boolean; greedy: boolean }[] {
  const out: { merges: [Tok, Tok][]; fits: boolean; greedy: boolean }[] = []
  const walk = (line: Line, merges: [Tok, Tok][], greedy: boolean): void => {
    const pcs = pairCounts(line)
    if (merges.length === plates || !pcs.length) {
      out.push({ merges, fits: fits(room, line), greedy })
      return
    }
    const top = pcs[0].count
    for (const p of pcs) walk(merge(line, p.a, p.b), [...merges, [p.a, p.b]], greedy && p.count === top)
  }
  walk(startLine(room.text, room.mode), [], true)
  return out
}

// ============================================================================ the bakery: strawberry
/**
 * The Works' little vocabulary for the bakery counter: BPE trained on the baker's order book. It is ours
 * (computed, not a real model's): a real tokenizer might cut the word differently, but it also sees a few
 * chunks, not ten letters.
 */
export const ORDER_BOOK = ['strawberry jam', 'strawberry tart', 'straw hat', 'blueberry pie', 'raspberry jam', 'strawberry cake', 'berry tart'].join(' ')
export const BAKERY_MERGES = 8
export function bakeryMerges(): [Tok, Tok][] {
  return train(startLine(ORDER_BOOK), BAKERY_MERGES).merges
}
/** "strawberry" as the counter sees it: a few chunks. */
export function bakeryTokens(word = 'strawberry'): string[] {
  return encode(word, bakeryMerges())[0].map(label)
}
/** Count a letter, spelled out one letter at a time (what the baker should do). */
export const countLetter = (word: string, ch: string): number => [...word].filter((c) => c === ch).length
/** How many chunks hold the letter (the mistake: counting chunks that contain an r, not the r's). */
export const chunksWith = (chunks: string[], ch: string): number => chunks.filter((c) => c.includes(ch)).length

// ============================================================================ the lobby: your name as bytes
/** The lobby's typewriter: a name as the bytes a computer stores (decimal, as the lecture prints them). */
export const nameBytes = (name: string): number[] => utf8(name)

// ============================================================================ the leader's rule
/**
 * The Works' type case for move names: BPE (80 merges) trained once on every move name in the game, as
 * they stood when the Works opened (Stage 5), then frozen, so a move added later is priced by the same
 * vocabulary instead of repricing the others. Read left to right: "o n" fuses o+n first, "Think ing" last.
 * Common pieces ("Thinking", "Token", "Long", "ing", "tion") are one token each; rare spellings
 * ("Weight Decay") stay one token per letter. Token Budget (battle/core/arena.ts tokenCost) charges this.
 */
const MOVE_VOCAB_SRC =
  'o n,t e,a r,t i,e r,a l,R e,i n,e a,e n,i l,i t,o o,o r,r a,S t,g e,o m,l e,c k,z e,in g,ti on,a n,B i,P r,u l,on g,a te,T h,C on,o d,k e,S e,om p,m al,ar d,u s,i ze,L ong,' +
  'ea m,t r,te n,Th in,Thin k,u n,a s,a m,o t,c e,v e,ar m,l y,a t,T o,To k,Tok en,a c,Think ing,c tion,I n,r o,x t,an k,M od,Mod e,D e,C h,en t,a ck,Bi g,i ke,o w,A d,ea d,a y,Bi te,A n,W arm,u d'
export const MOVE_VOCAB: [Tok, Tok][] = MOVE_VOCAB_SRC.split(',').map((p) => {
  const [a, b] = p.split(' ')
  return [utf8(a), utf8(b)] as [Tok, Tok]
})
const moveTokenCache = new Map<string, string[]>()
/** A move name as the Works' type case sets it: its token chunks, word by word (spaces are free). */
export function moveTokens(moveName: string): string[] {
  let t = moveTokenCache.get(moveName)
  if (!t) {
    t = encode(moveName, MOVE_VOCAB).flat().map(label)
    moveTokenCache.set(moveName, t)
  }
  return t
}
/** Move-name cost under Token Budget: the number of tokens (battle/core/arena.ts tokenCost uses this). */
export const nameCost = (moveName: string): number => moveTokens(moveName).length
