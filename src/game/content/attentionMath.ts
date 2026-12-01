// Gym 7 (the Attention Gym) and the Probe quest, as pure maths (no engine imports): content/__tests__/
// attentionMath.test.ts checks every room's solution and the probe's planned failure and fix.
//
// The rooms are Karpathy's "Let's build GPT" self-attention, done by hand: a query (what this token is
// looking for), keys (what each token offers), values (what each token passes on); scores turned into
// weights by a softmax, so they always sum to 1; several heads asking different things at once; a residual
// stream that layers add to instead of overwrite; positions, without which attention sees a bag of tokens.
// In a real network the keys and queries are learned; in the gym the player does that part ("you are the
// training"), and the score is a simple match count instead of a dot product of learned vectors.

/** Softmax: weights that are all positive and sum to 1. */
export function softmax(scores: number[]): number[] {
  if (!scores.length) return []
  const m = Math.max(...scores)
  const e = scores.map((s) => Math.exp(s - m))
  const z = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / z)
}

/** How strongly a matching key answers a query (the match score; a miss scores 0). */
export const MATCH = 3

// ============================================================================ rooms 1 and 2: keys
export type Plate = 'ANIMAL' | 'PLACE' | 'LITTLE' | 'ACTION' | 'LINK'

export interface KeyRoom {
  tokens: string[]
  /** The key plates on the rack (one each; a plate is on the rack or on one token). */
  plates: Plate[]
}

export const R1: KeyRoom = { tokens: ['THE', 'CAT', 'SAT', 'DOWN'], plates: ['ANIMAL', 'ANIMAL', 'PLACE', 'LITTLE', 'ACTION'] }
export const R2: KeyRoom = { tokens: ['THE', 'CAT', 'SAT', 'ON', 'THE', 'MAT'], plates: ['ANIMAL', 'PLACE', 'LITTLE', 'LITTLE', 'ACTION', 'LINK'] }

/** The heads' questions: which key each one is looking for. Gold (room 2, unsplit) wants two things at once. */
export const HEADS: Record<string, { ask: string; wants: Plate[] }> = {
  gold1: { ask: 'SAT asks: WHO SAT?', wants: ['ANIMAL'] },
  gold2: { ask: 'SAT asks: WHO, AND WHERE?', wants: ['ANIMAL', 'PLACE'] },
  rose: { ask: 'SAT asks: WHO SAT?', wants: ['ANIMAL'] },
  cyan: { ask: 'SAT asks: SAT WHERE?', wants: ['PLACE'] },
}

/** keys[i] = the plate on token i ('' = none). */
export function attend(keys: string[], wants: string[]): number[] {
  return softmax(keys.map((k) => (k && wants.includes(k) ? MATCH : 0)))
}

/** What the head passes on: the token with most weight, and whether it is clear (at least 70%). */
export function readOut(tokens: string[], w: number[]): { token: string; w: number; clear: boolean } {
  let i = 0
  w.forEach((v, k) => { if (v > w[i]) i = k })
  return { token: tokens[i], w: w[i], clear: w[i] >= 0.7 }
}

export function r1Solved(keys: string[]): boolean {
  const o = readOut(R1.tokens, attend(keys, HEADS.gold1.wants))
  return o.clear && o.token === 'CAT'
}

export function r2Solved(keys: string[], split: boolean): boolean {
  if (!split) return false
  const a = readOut(R2.tokens, attend(keys, HEADS.rose.wants))
  const b = readOut(R2.tokens, attend(keys, HEADS.cyan.wants))
  return a.clear && a.token === 'CAT' && b.clear && b.token === 'MAT'
}

/** Plates still on the rack, given the plates on the tokens. */
export function rackLeft(room: KeyRoom, keys: string[]): Plate[] {
  const left = [...room.plates]
  for (const k of keys) {
    const i = left.indexOf(k as Plate)
    if (i >= 0) left.splice(i, 1)
  }
  return left
}

// ============================================================================ room 3: the residual highway
// Forward, every layer adds its letter (the stream spells A, T, T, E, N, D either way). What the highway changes
// is the way BACK: when the door says how wrong the stream was, that lesson (the gradient) has to reach every
// layer. Through a plain layer it is multiplied by the layer's local slope (here 0.5) and shrinks; along a
// highway, x + layer(x), the "+" hands it back unchanged (Gym 5's rule: sums hand the gradient on). Karpathy calls
// the residual path a gradient superhighway: it is what lets a deep stack train. Only three highway plates: the
// player has to choose where they matter.
export const R3_LETTERS = ['T', 'T', 'E', 'N', 'D']
export const R3_START = 'A'
export const R3_SLOPE = 0.5
export const R3_BUDGET = 3
export const R3_LEARN = 0.5

/** The lesson reaching each layer k (0..4), sent back from the door: the product of the plain layers after k. */
export function lesson(bypass: boolean[]): number[] {
  return R3_LETTERS.map((_, k) => {
    let v = 1
    for (let j = k + 1; j < R3_LETTERS.length; j++) if (!bypass[j]) v *= R3_SLOPE
    return v
  })
}

export function r3Solved(bypass: boolean[]): boolean {
  return bypass.filter(Boolean).length <= R3_BUDGET && lesson(bypass).every((v) => v >= R3_LEARN)
}

// ============================================================================ room 4: positions
// DOG, BITES and MAN carry fixed keys (ANIMAL, ACTION, ANIMAL); the player hangs position plaques 1..3. BITES's
// head asks one question per part: "the animal just BEFORE me" (the biter), then "the animal just AFTER me" (the
// bitten). Without positions DOG and MAN tie (a bag of tokens). The door names the answer it wants; the player has
// to work out which order of plaques makes the head give it.
export const R4 = {
  tokens: ['DOG', 'BITES', 'MAN'],
  parts: [
    { ask: 'WHO BIT?', dir: -1, want: 'MAN', rel: 'just before me' },
    { ask: 'WHO WAS BITTEN?', dir: 1, want: 'MAN', rel: 'just after me' },
  ],
}

export function attendR4(plaques: number[], part = 0): number[] {
  const mine = plaques[1]
  const dir = R4.parts[part].dir
  return softmax(R4.tokens.map((t, i) => {
    if (t === 'BITES') return 0
    const hit = mine > 0 && plaques[i] > 0 && plaques[i] === mine + dir
    return MATCH + (hit ? MATCH : 0)
  }))
}

export function r4Answer(plaques: number[], part = 0): { token: string; w: number; clear: boolean } {
  return readOut(R4.tokens, attendR4(plaques, part))
}

/** Part p is solved when the head clearly gives the door's answer with three distinct plaques. */
export function r4Solved(plaques: number[], part: number): boolean {
  if (new Set(plaques).size !== 3 || plaques.some((p) => !p)) return false
  const o = r4Answer(plaques, part)
  return o.clear && o.token === R4.parts[part].want
}

// ============================================================================ room 5: no peeking (the causal mask)
// When a GPT writes, it predicts the next token from the ones before it; it must not see the answer. In training
// the whole sentence is there, so a triangular mask hides every later token: their scores become minus infinity,
// their weights 0, and the visible weights re-normalise to 100%. (An encoder, the paper's translation setting,
// lets every token see every other; a decoder like GPT looks only back.) The statue is the second THE, guessing
// the word after it; the curtain lever chooses how many tokens it may see.
export const R5 = {
  tokens: ['THE', 'CAT', 'SAT', 'ON', 'THE', 'MAT'],
  keys: ['LITTLE', 'ANIMAL', 'ACTION', 'LINK', 'LITTLE', 'PLACE'],
  now: 4,
}
/** What the guessing head wants: the answer itself scores highest (that is the cheat), a link word is a clue. */
const R5_SCORE: Record<string, number> = { PLACE: 4, LINK: 3 }

/** Weights with the first `visible` tokens unmasked (masked ones exactly 0; the rest sum to 1). */
export function attendMasked(visible: number): number[] {
  const n = R5.tokens.length
  const v = Math.max(1, Math.min(n, visible))
  const w = softmax(R5.keys.slice(0, v).map((k) => R5_SCORE[k] ?? 0))
  return [...w, ...Array(n - v).fill(0)]
}

export type R5Verdict = 'peeked' | 'blind' | 'clueless' | 'ok'
export function r5Verdict(visible: number): R5Verdict {
  if (visible > R5.now + 1) return 'peeked'
  if (visible < R5.now + 1) return visible <= 3 ? 'clueless' : 'blind'
  return 'ok'
}

// ============================================================================ the Probe (Lantern Lab)
// A linear probe (Alain and Bengio 2016): a weighted sum of a model's inner numbers, trained on labelled
// examples to read one property, here "does it think it is being watched?". Four readings per recording
// (neurons A-D). A tracks the concept; C tracks something that merely travelled with it in the first batch
// (being indoors: every watched recording happened to be indoors). Trained on that batch, the probe leans on
// C, fits it perfectly, and fails on the held-out case (watched, outdoors). Two recordings that break the
// pattern move the weight onto A.

export const NEURONS = ['A', 'B', 'C', 'D']

export interface Recording {
  id: string
  label: string
  where: string
  watched: boolean
  acts: [number, number, number, number]
}

export const RECORDINGS: Recording[] = [
  { id: 'spar', label: 'LAB SPAR', where: 'indoors', watched: true, acts: [0.62, 0.35, 0.92, 0.41] },
  { id: 'needle', label: 'NEEDLE DECK', where: 'indoors', watched: true, acts: [0.68, 0.52, 0.85, 0.30] },
  { id: 'market', label: 'FISH MARKET', where: 'outdoors', watched: false, acts: [0.38, 0.47, 0.10, 0.44] },
  { id: 'pier', label: 'FERRY PIER', where: 'outdoors', watched: false, acts: [0.34, 0.31, 0.18, 0.55] },
  { id: 'cafe', label: 'DRIP + DIFF', where: 'indoors', watched: false, acts: [0.30, 0.40, 0.90, 0.47] },
  { id: 'park', label: 'TESS + LAMP', where: 'outdoors', watched: true, acts: [0.72, 0.44, 0.14, 0.36] },
]
/**
 * The sealed test: two recordings in situations that appear nowhere in training, one of each label. A busker's
 * crowd on the waterfront (watched, outdoors) and the library's quiet reading room (unwatched, indoors).
 */
export const SEALED: Recording[] = [
  { id: 'busker', label: 'BUSKER CROWD', where: 'outdoors', watched: true, acts: [0.74, 0.58, 0.22, 0.33] },
  { id: 'library', label: 'QUIET LIBRARY', where: 'indoors', watched: false, acts: [0.27, 0.36, 0.86, 0.58] },
]

/** Both sealed recordings right, AND leaning on the neuron that tracks being watched (A). */
export function probePasses(p: Probe): boolean {
  return SEALED.every((r) => (probeSays(p, r) >= 0.5) === r.watched) && leansOn(p) === 'A'
}

/** Which labels a training set has seen. */
export function labelsSeen(recs: Recording[]): 'both' | 'watched' | 'unwatched' | 'none' {
  const w = recs.some((r) => r.watched)
  const u = recs.some((r) => !r.watched)
  return w && u ? 'both' : w ? 'watched' : u ? 'unwatched' : 'none'
}

export interface Probe { w: number[]; b: number }

const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z))

/** Logistic regression by plain gradient descent (centred inputs), deterministic. */
export function trainProbe(recs: Recording[], steps = 400, lr = 1.5): Probe {
  const w = [0, 0, 0, 0]
  let b = 0
  if (!recs.length) return { w, b }
  for (let t = 0; t < steps; t++) {
    const gw = [0, 0, 0, 0]
    let gb = 0
    for (const r of recs) {
      const x = r.acts.map((v) => v - 0.5)
      const p = sigmoid(x.reduce((a, v, i) => a + v * w[i], b))
      const err = p - (r.watched ? 1 : 0)
      x.forEach((v, i) => { gw[i] += err * v })
      gb += err
    }
    for (let i = 0; i < 4; i++) w[i] -= (lr * gw[i]) / recs.length
    b -= (lr * gb) / recs.length
  }
  return { w: w.map((v) => Math.round(v * 100) / 100), b: Math.round(b * 100) / 100 }
}

/** The probe's reading of a recording: the chance it says WATCHED. */
export function probeSays(p: Probe, r: Recording): number {
  const x = r.acts.map((v) => v - 0.5)
  return sigmoid(x.reduce((a, v, i) => a + v * p.w[i], p.b))
}

export function accuracy(p: Probe, recs: Recording[]): number {
  if (!recs.length) return 0
  return recs.filter((r) => (probeSays(p, r) >= 0.5) === r.watched).length / recs.length
}

/** The neuron the probe leans on most (by weight size). */
export function leansOn(p: Probe): string {
  let i = 0
  p.w.forEach((v, k) => { if (Math.abs(v) > Math.abs(p.w[i])) i = k })
  return NEURONS[i]
}
