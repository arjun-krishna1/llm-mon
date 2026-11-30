// Gym 5 (the Backprop Dojo) numbers: every kata's forward values, true gradients and the
// "nudge experiment" (a numerical gradient check, the lecture's `cmp`). Pure: no engine imports, so
// content/__tests__/ninjaMath.test.ts can lock every number the floor shows.
//
// Dials: KATA 1 sets gradients in tenths from -1.0 to +1.0 (21 notches); KATA 2 and KATA 3 in whole
// numbers from -9 to +9 (19 notches); the GAUNTLET in tenths from -3.0 to +3.0 (61 notches). Every
// exam row comes from a pool and a failed exam deals a new row, so a guess carries nothing over.

/** Round to tenths (no -0). */
export const r1 = (v: number): number => {
  const x = Math.round(v * 10) / 10
  return Object.is(x, -0) ? 0 : x
}
/** Round to hundredths (no -0). */
export const r2 = (v: number): number => {
  const x = Math.round(v * 100) / 100
  return Object.is(x, -0) ? 0 : x
}
/** "+0.4", "-0.6", "0.0" (tenths) or "+3", "-2", "0" (whole numbers). */
export function sgn(v: number, tenths = true): string {
  const x = tenths ? r1(v) : Math.round(v)
  const s = tenths ? Math.abs(x).toFixed(1) : String(Math.abs(x))
  return x > 0 ? `+${s}` : x < 0 ? `-${s}` : s
}

// ============================================================================ dials
export interface Dial { min: number; max: number; step: number; tenths: boolean }
export const DIAL_K1: Dial = { min: -1, max: 1, step: 0.1, tenths: true }
export const DIAL_INT: Dial = { min: -9, max: 9, step: 1, tenths: false }
export const DIAL_K4: Dial = { min: -3, max: 3, step: 0.1, tenths: true }
/** Number of notches on a dial. */
export const notches = (d: Dial): number => Math.round((d.max - d.min) / d.step) + 1
/** Move a dial value by `k` notches (clamped). */
export function dialStep(d: Dial, v: number, k: number): number {
  const i = Math.round((v - d.min) / d.step) + k
  const c = Math.max(0, Math.min(notches(d) - 1, i))
  return d.tenths ? r1(d.min + c * d.step) : Math.round(d.min + c * d.step)
}
/** Two dial values are the same notch. */
export const same = (a: number | null | undefined, b: number): boolean => a !== null && a !== undefined && Math.abs(a - b) < 1e-6

// ============================================================================ softmax and cross-entropy
export function softmax(z: number[]): number[] {
  const m = Math.max(...z)
  const e = z.map((v) => Math.exp(v - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}
/** Cross-entropy loss of logits `z` when the right answer is `ans`: -log softmax(z)[ans]. */
export function crossEntropy(z: number[], ans: number): number {
  return -Math.log(softmax(z)[ans])
}
/** Logits whose softmax is exactly `p` (any constant could be added). */
export const logitsOf = (p: number[]): number[] => p.map((v) => Math.log(v))

// ============================================================================ KATA 1: probs minus one
/** A softmax row on the floor: four plates, bars of probability, one starred right answer. */
export interface Row { probs: number[]; answer: number }

/** The practice row (the checking sensei answers for it): G = 0.1, 0.2, -0.4, 0.1. */
export const K1_PRACTICE: Row = { probs: [0.1, 0.2, 0.6, 0.1], answer: 2 }
/** The exam pool (no feedback; a failed exam deals the next row). The star is not always the tallest bar. */
export const K1_EXAMS: Row[] = [
  { probs: [0.3, 0.1, 0.2, 0.4], answer: 0 },
  { probs: [0.2, 0.5, 0.2, 0.1], answer: 3 },
  { probs: [0.4, 0.3, 0.2, 0.1], answer: 1 },
  { probs: [0.1, 0.1, 0.7, 0.1], answer: 2 },
  { probs: [0.6, 0.1, 0.1, 0.2], answer: 3 },
  { probs: [0.1, 0.3, 0.3, 0.3], answer: 0 },
  { probs: [0.2, 0.2, 0.2, 0.4], answer: 2 },
  { probs: [0.5, 0.2, 0.1, 0.2], answer: 0 },
]
/** The true gradient of the loss with respect to each logit: probability minus the one-hot answer. */
export const rowGrad = (r: Row): number[] => r.probs.map((p, i) => r1(p - (i === r.answer ? 1 : 0)))
/** LOSS on the wall: -log p(answer). */
export const rowLoss = (r: Row): number => -Math.log(r.probs[r.answer])

export interface Nudge { before: number; after: number; delta: number; slope: number }
/**
 * The nudge experiment on logit `i` (the checking sensei's cmp): push it up by `h`, run the row
 * forward again, and see how far LOSS moved. delta / h is the gradient, to within a hair.
 */
export function nudgeRow(r: Row, i: number, h = 0.01): Nudge {
  const z = logitsOf(r.probs)
  const before = crossEntropy(z, r.answer)
  const z2 = z.slice()
  z2[i] += h
  const after = crossEntropy(z2, r.answer)
  return { before, after, delta: after - before, slope: (after - before) / h }
}

// ============================================================================ KATA 2: the sum and the copy
/**
 * Practice floor. COPY: w is copied to three places, whose gradients come back as `copyGiven`; w's
 * gradient is their SUM. SUM: a + b + c = s, and s's gradient `sumGiven` goes back to each of a, b, c
 * unchanged (a COPY of it), not split.
 */
export const K2_PRACTICE = { copyGiven: [2, -1, 4], sumGiven: 3 } as const
export const k2PracticeAnswers = (): { w: number; a: number; b: number; c: number } => {
  const g = K2_PRACTICE
  return { w: g.copyGiven.reduce((a, b) => a + b, 0), a: g.sumGiven, b: g.sumGiven, c: g.sumGiven }
}
/**
 * Exam floor: x is used three times (in s1 = x + y, in s2 = x + z, and on its own as t), y and z
 * once. `given` = the gradients of s1, s2 and t. Then G(x) = g1 + g2 + g3, G(y) = g1, G(z) = g2.
 */
export interface K2Exam { given: [number, number, number] }
export const K2_EXAMS: K2Exam[] = [
  { given: [3, -2, 1] }, { given: [-1, 4, 2] }, { given: [2, 2, -3] }, { given: [4, -1, -1] },
  { given: [-2, -3, 4] }, { given: [1, 3, 3] }, { given: [-3, 1, -2] }, { given: [2, -4, 3] },
]
export const k2ExamAnswers = (e: K2Exam): { x: number; y: number; z: number } =>
  ({ x: e.given[0] + e.given[1] + e.given[2], y: e.given[0], z: e.given[1] })

/** The nudge on a K2 leaf: LOSS is linear in each leaf here, so the slope is exactly the gradient. */
export const k2Nudge = (grad: number, h = 1): Nudge => ({ before: 0, after: grad * h, delta: grad * h, slope: grad })

// ============================================================================ KATA 3: shapes are the map
export type Mat = number[][]
export const shape = (m: Mat): [number, number] => [m.length, m[0]?.length ?? 0]
export const T = (m: Mat): Mat => m[0].map((_, j) => m.map((row) => row[j]))
export const col = (v: number[]): Mat => v.map((x) => [x])
export const row = (v: number[]): Mat => [v.slice()]
/** Matrix product, or null when the inner sizes don't match (the plate won't take it). */
export function matmul(a: Mat, b: Mat): Mat | null {
  const [n, k] = shape(a)
  const [k2, m] = shape(b)
  if (k !== k2) return null
  return Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => {
    let s = 0
    for (let t = 0; t < k; t++) s += a[i][t] * b[t][j]
    return s
  }))
}
/** A linear layer y = W x (W is 2x3, x a column of 3), and the gradient g = dLOSS/dy that came back. */
export interface Linear { W: Mat; x: number[]; g: number[] }
export const K3_PRACTICE: Linear = { W: [[1, 2, 0], [-1, 1, 3]], x: [2, -1, 1], g: [3, -2] }
/** dW = g x' (2x3, W's own shape); dx = W' g (3x1, x's own shape). */
export const k3dW = (c: Linear): Mat => matmul(col(c.g), row(c.x))!
export const k3dx = (c: Linear): number[] => matmul(T(c.W), col(c.g))!.map((r) => r[0])
export const k3Forward = (c: Linear): number[] => matmul(c.W, col(c.x))!.map((r) => r[0])

/** The six scrolls on the rack: g, gᵀ, x, xᵀ, W, Wᵀ. */
export type ScrollId = 'g' | 'gT' | 'x' | 'xT' | 'W' | 'WT'
export const SCROLLS: ScrollId[] = ['g', 'gT', 'x', 'xT', 'W', 'WT']
/** Scroll labels: a prime marks the transpose (g' is g turned on its side). */
export const SCROLL_NAME: Record<ScrollId, string> = { g: 'g', gT: 'g\'', x: 'x', xT: 'x\'', W: 'W', WT: 'W\'' }
export function scroll(c: Linear, id: ScrollId): Mat {
  switch (id) {
    case 'g': return col(c.g)
    case 'gT': return row(c.g)
    case 'x': return col(c.x)
    case 'xT': return row(c.x)
    case 'W': return c.W.map((r) => r.slice())
    case 'WT': return T(c.W)
  }
}
/** What the multiplying table makes of LEFT @ RIGHT: the product, or why it won't fit. */
export function tableProduct(c: Linear, l: ScrollId, r: ScrollId): { ok: true; m: Mat } | { ok: false; inner: [number, number] } {
  const a = scroll(c, l)
  const b = scroll(c, r)
  const m = matmul(a, b)
  return m ? { ok: true, m } : { ok: false, inner: [shape(a)[1], shape(b)[0]] }
}
/** Every ordered scroll pair whose product has `want`'s shape (locked by the test: exactly one each, for W 2x3 and 3x2). */
export function pairsFor(c: Linear, want: [number, number]): Array<[ScrollId, ScrollId]> {
  const out: Array<[ScrollId, ScrollId]> = []
  for (const l of SCROLLS) for (const r of SCROLLS) {
    const p = tableProduct(c, l, r)
    if (p.ok && shape(p.m)[0] === want[0] && shape(p.m)[1] === want[1]) out.push([l, r])
  }
  return out
}
/**
 * The exam pool (FIX-S4A): the exam no longer asks for hand matrix arithmetic. The player picks which two
 * scrolls go on the table, in which order, for dW and for dx; the table multiplies and the lectern checks
 * by nudging. Layers alternate W 2x3 and W 3x2, so "g on the left, x' on the right" has to come from the
 * shapes, not from memory, and the wrong-shape lures change sides with them.
 */
export const K3_EXAMS: Linear[] = [
  { W: [[2, -1, 1], [0, 1, -2]], x: [1, 3, -1], g: [-1, 2] },
  { W: [[1, 2], [0, -1], [2, 1]], x: [2, -1], g: [1, -2, 1] },
  { W: [[1, 0, -1], [2, 1, 1]], x: [-2, 1, 2], g: [2, 1] },
  { W: [[-1, 1], [2, 0], [1, 1]], x: [3, 1], g: [2, 1, -1] },
  { W: [[0, 2, 1], [-1, 1, 0]], x: [3, -1, 2], g: [1, -3] },
  { W: [[2, -1], [1, 1], [0, 2]], x: [-1, 2], g: [1, 1, -2] },
  { W: [[1, -2, 1], [1, 0, 2]], x: [2, 2, -1], g: [-2, 1] },
  { W: [[1, 1], [-1, 2], [2, 0]], x: [1, -2], g: [-1, 2, 1] },
]

/** Which gradient a frame on the exam floor wants. */
export type K3Target = 'W' | 'X'
/** The exact matrix the frame should hold: dW (W's shape) or dx (x's shape, a column). */
export const k3Want = (c: Linear, t: K3Target): Mat => (t === 'W' ? k3dW(c) : col(k3dx(c)))
const eq = (a: Mat, b: Mat): boolean => shape(a)[0] === shape(b)[0] && shape(a)[1] === shape(b)[1] && a.every((r, i) => r.every((v, j) => v === b[i][j]))
/**
 * The lectern's verdict on the product (LEFT @ RIGHT) laid on a frame, and why when it is wrong, so a wrong
 * exam still teaches: 'turned' (the right numbers on their side), 'forward' (W and x only: that is y, the
 * forward pass, with no g in it), 'swapped' (the other frame's gradient), 'shape' (anything else).
 */
export function k3Judge(c: Linear, t: K3Target, l: ScrollId, r: ScrollId): 'ok' | 'turned' | 'forward' | 'swapped' | 'shape' | 'nomeet' {
  const p = tableProduct(c, l, r)
  if (!p.ok) return 'nomeet'
  const want = k3Want(c, t)
  if (eq(p.m, want)) return 'ok'
  if (eq(p.m, T(want))) return 'turned'
  if (!l.startsWith('g') && !r.startsWith('g')) return 'forward'
  const other = k3Want(c, t === 'W' ? 'X' : 'W')
  if (eq(p.m, other) || eq(p.m, T(other))) return 'swapped'
  return 'shape'
}
/** The outer product's cell (i, j) and its working: g_i times x_j. */
export const k3Cell = (c: Linear, i: number, j: number): number => c.g[i] * c.x[j]
/** dx_j's working: down column j of W, each times its g, added up. */
export const k3dxWorking = (c: Linear, j: number): string => c.W.map((row, i) => row[j] + ' × ' + (c.g[i] < 0 ? '(' + c.g[i] + ')' : String(c.g[i]))).join(' + ')

// ============================================================================ THE GAUNTLET
/**
 * A whole tiny network, walked backwards in one go: tokens -> EMBEDDING (sum of the rows looked up)
 * -> LINEAR 1 (a = W1 . e + b1) -> TANH (h) -> LINEAR 2 (z = W2 h + b2, three logits) -> SOFTMAX ->
 * LOSS. The answers, in the order the hall asks for them (walking back from LOSS):
 *   dz = p - onehot (3)          dh = sum_i W2_i dz_i (h was copied to three logits: the copies add)
 *   da = (1 - h^2) dh            dW1 = da * e (shape of W1)        de = W1 * da (shape of e)
 *   dC of row A = (how many A tokens) * de, and the same for row B (a row used twice gets it twice)
 */
export interface Net {
  probs: number[]
  answer: number
  W2: number[]
  h: number
  W1: number[]
  CA: number[]
  CB: number[]
  tokens: string
}
export const GAUNTLET_PLATES = ['dz1', 'dz2', 'dz3', 'dh', 'da', 'dW1a', 'dW1b', 'de1', 'de2', 'dCA1', 'dCA2', 'dCB1', 'dCB2'] as const
export type GauntletPlate = typeof GAUNTLET_PLATES[number]

export function netEmbedding(n: Net): number[] {
  const out = [0, 0]
  for (const t of n.tokens) {
    const r = t === 'A' ? n.CA : n.CB
    out[0] += r[0]
    out[1] += r[1]
  }
  return out
}
export function netAnswers(n: Net): Record<GauntletPlate, number> {
  const dz = n.probs.map((p, i) => r1(p - (i === n.answer ? 1 : 0)))
  const dh = r1(n.W2.reduce((s, w, i) => s + w * dz[i], 0))
  const da = r1((1 - n.h * n.h) * dh)
  const e = netEmbedding(n)
  const de = [r1(n.W1[0] * da), r1(n.W1[1] * da)]
  const nA = [...n.tokens].filter((t) => t === 'A').length
  const nB = n.tokens.length - nA
  return {
    dz1: dz[0], dz2: dz[1], dz3: dz[2], dh, da,
    dW1a: r1(da * e[0]), dW1b: r1(da * e[1]),
    de1: de[0], de2: de[1],
    dCA1: r1(nA * de[0]), dCA2: r1(nA * de[1]),
    dCB1: r1(nB * de[0]), dCB2: r1(nB * de[1]),
  }
}
/** Forward values for the hall's boards: pre-activation a (with a bias that makes tanh(a) = h exactly). */
export function netForward(n: Net): { e: number[]; a: number; b1: number; h: number } {
  const e = netEmbedding(n)
  const a = Math.atanh(n.h)
  return { e, a, b1: a - (n.W1[0] * e[0] + n.W1[1] * e[1]), h: n.h }
}
/** Exact (not rounded) answers, for the test that the tenths on the plates are not approximations. */
export function netExact(n: Net): number[] {
  const dz = n.probs.map((p, i) => p - (i === n.answer ? 1 : 0))
  const dh = n.W2.reduce((s, w, i) => s + w * dz[i], 0)
  const da = (1 - n.h * n.h) * dh
  const e = netEmbedding(n)
  const nA = [...n.tokens].filter((t) => t === 'A').length
  const nB = n.tokens.length - nA
  const de = [n.W1[0] * da, n.W1[1] * da]
  return [...dz, dh, da, da * e[0], da * e[1], de[0], de[1], nA * de[0], nA * de[1], nB * de[0], nB * de[1]]
}

/** The first hall (taught by the scrolls on its walls); later attempts deal from GAUNTLET_POOL. */
export const GAUNTLET_FIRST: Net = { probs: [0.1, 0.6, 0.3], answer: 1, W2: [2, 1, -2], h: 0.5, W1: [2, -1], CA: [1, -1], CB: [-1, 0], tokens: 'ABA' }

/** Every variant is checked by the test: all answers in tenths inside the dial (-3.0 .. +3.0). */
export const GAUNTLET_POOL: Net[] = [
  GAUNTLET_FIRST,
  // (found by a small search: dh a multiple of 0.4 so (1 - h^2) dh stays in tenths, every answer within +-3)
  { probs: [0.2, 0.3, 0.5], answer: 2, W2: [-2, 2, 2], h: -0.5, W1: [1, 2], CA: [0, 1], CB: [-1, -1], tokens: 'BAA' },
  { probs: [0.5, 0.4, 0.1], answer: 0, W2: [-2, -1, -2], h: 0.5, W1: [2, 1], CA: [2, 1], CB: [1, -1], tokens: 'ABB' },
  { probs: [0.6, 0.2, 0.2], answer: 2, W2: [-1, -1, -2], h: 0.5, W1: [2, -1], CA: [-1, 0], CB: [0, 2], tokens: 'ABA' },
  { probs: [0.4, 0.4, 0.2], answer: 0, W2: [1, 1, -1], h: 0.5, W1: [-1, -2], CA: [-1, -1], CB: [1, -1], tokens: 'BBA' },
  { probs: [0.2, 0.7, 0.1], answer: 0, W2: [1, 2, 2], h: 0.5, W1: [2, -2], CA: [0, -1], CB: [-1, 2], tokens: 'BBA' },
  { probs: [0.3, 0.5, 0.2], answer: 2, W2: [1, 1, 2], h: 0.5, W1: [1, 1], CA: [1, -1], CB: [0, -1], tokens: 'BAA' },
]

/** Stopwatch rank for the hall (never a fail: STORY_BIBLE §5). */
export function gauntletRank(seconds: number): 'S' | 'A' | 'B' | 'C' {
  return seconds <= 150 ? 'S' : seconds <= 300 ? 'A' : seconds <= 600 ? 'B' : 'C'
}
