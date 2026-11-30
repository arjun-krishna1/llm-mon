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
export const R3_LETTERS = ['T', 'T', 'E', 'N', 'D']
export const R3_START = 'A'
/** What a layer does to the stream it does not bypass: it rewrites it, and what was there fades to this. */
export const R3_FADE = 0.6

export interface Stream { letters: string[]; bright: number[] }

/** The stream after `upto` layers (0..5) with bypasses b[k]. */
export function stream(bypass: boolean[], upto = R3_LETTERS.length): Stream {
  const letters = [R3_START]
  let bright = [1]
  for (let k = 0; k < upto; k++) {
    if (!bypass[k]) bright = bright.map((v) => v * R3_FADE)
    letters.push(R3_LETTERS[k])
    bright.push(1)
  }
  return { letters, bright }
}

/** Gate k (in front of layer k) opens while every letter reaching it is at least half bright. */
export function gateOpen(bypass: boolean[], k: number): boolean {
  return Math.min(...stream(bypass, k).bright) >= 0.5
}

export function r3Solved(bypass: boolean[]): boolean {
  return gateOpen(bypass, R3_LETTERS.length)
}

// ============================================================================ room 4: positions
export const R4 = { tokens: ['DOG', 'BITES', 'MAN'], sentences: [['DOG', 'BITES', 'MAN'], ['MAN', 'BITES', 'DOG']] }

/**
 * BITES asks: "who did the biting?" The animal part matches DOG and MAN alike; the position part ("the token
 * just before me") only works once BITES and the others carry position plaques. plaques[i] = 1..3 or 0.
 */
export function attendR4(plaques: number[]): number[] {
  const mine = plaques[1]
  return softmax(R4.tokens.map((t, i) => {
    if (t === 'BITES') return 0
    const before = mine > 0 && plaques[i] > 0 && plaques[i] === mine - 1
    return MATCH + (before ? MATCH : 0)
  }))
}

/** Plaques that put the tokens in sentence `s`'s order. */
export function plaquesFor(s: number): number[] {
  return R4.tokens.map((t) => R4.sentences[s].indexOf(t) + 1)
}

export function r4Answer(plaques: number[]): { token: string; w: number; clear: boolean } {
  return readOut(R4.tokens, attendR4(plaques))
}

/** Part s is solved when the head clearly names the sentence's biter and the plaques match its order. */
export function r4Solved(plaques: number[], s: number): boolean {
  const o = r4Answer(plaques)
  return o.clear && o.token === R4.sentences[s][0] && plaques.every((p, i) => p === plaquesFor(s)[i])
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
/** The held-out test: Tess's EVAL lamp on the light-rail platform (watched, outdoors). Never trained on. */
export const HELD_OUT: Recording = { id: 'platform', label: 'PLATFORM TEST', where: 'outdoors', watched: true, acts: [0.70, 0.38, 0.16, 0.49] }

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
