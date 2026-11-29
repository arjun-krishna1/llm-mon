// The Stream Tower's numbers (Gym 4), pure functions so content/__tests__/towerMath.test.ts can
// lock every floor's design: exactly which settings work, and why the others don't.
// Map geometry lives in tools/maps/mountainview.py (comments there mirror the x/y below).
//
// 2F SATURATION: a stream x = 1 passes three tanh gates, each with weight w (the INIT DIAL).
//   h_i = tanh(w * h_{i-1}). The G under each gate is d(TOP)/d(w_i) by the chain rule:
//   (1 - h_i^2) * h_{i-1} * prod_{j > i} w * (1 - h_j^2). Saturated gates (h near +-1) have a slope
//   1 - h^2 near 0, so every G upstream of them is 0: pulling LEARN changes nothing.
// 3F DEPTH: one stream of strength 4 through layers that each multiply it by the GAIN dial times the
//   layer's own pipe (hand-made: 0.95 .. 1.14, "1.0 give or take"). Healthy is 2..8 at every lamp.
//   Five layers: only x1.0 lights them all (x0.8 fades at 4, x1.2 trips at 4). Twelve: x1.0 still
//   drifts and trips at layer 11 (the pipes run a touch hot, and it compounds). The halfway gauge
//   (after layer 6) re-normalises the stream back to 4 by hand: with x1.0 all twelve light. No
//   single dial setting can do it alone; re-normalising along the way can (4F: stations do it).
// 4F BATCH: four streams (valves) through seven layers v -> 1.5v + 1, breakers at |v| > 10.
//   A NORMALIZE station re-centres the batch to mean 0 and rescales it to spread 1. Two stations;
//   only (after 1, after 4), (after 2, after 4) and (after 2, after 5) carry the batch to the top.
//   With one stream the station's average is the stream itself: it subtracts everything (0).
// B1 HARD: gate k receives n_k flowing inlets of 1 each; its dial must be 1/n_k so the gate sees 1.

// ---------------------------------------------------------------- 2F saturation
export const F1 = {
  input: 1,
  gates: 3,
  notches: [4, 2, 1, 0.5, 0.25] as const,
  labels: ['x4', 'x2', 'x1', 'x1/2', 'x1/4'],
  start: 0,
  /** A gate learns when its G (floored to tenths) is at least this. */
  minG: 0.1,
  /** The TOP lamp wants at least this much stream. */
  minTop: 0.5,
}

export interface F1Result {
  w: number
  /** Gate outputs h1..h3. */
  h: number[]
  /** Slopes 1 - h^2 of each gate. */
  slope: number[]
  /** d(TOP)/d(w_i) for each gate. */
  g: number[]
  top: number
  /** Gates whose G shows 0.0 (they cannot learn). */
  dead: number[]
  ok: boolean
}

/** Tenths, floored toward zero: how the G chips show a gradient (and decide "can't learn"). */
export const tenths = (v: number): number => Math.trunc(v * 10) / 10
/** Tenths, rounded: how OUT and TOP are shown (a gate at 0.9993 is pinned at 1.0, not "0.9"). */
export const round1 = (v: number): number => Math.round(v * 10) / 10

export function floor1(notch: number): F1Result {
  const w = F1.notches[Math.max(0, Math.min(F1.notches.length - 1, notch))]
  const h: number[] = []
  const ins: number[] = []
  let x = F1.input
  for (let i = 0; i < F1.gates; i++) {
    ins.push(x)
    x = Math.tanh(w * x)
    h.push(x)
  }
  const slope = h.map((v) => 1 - v * v)
  const g = h.map((_, i) => {
    let v = slope[i] * ins[i]
    for (let j = i + 1; j < F1.gates; j++) v *= w * slope[j]
    return v
  })
  const top = h[F1.gates - 1]
  const dead = g.map((v, i) => (tenths(v) < F1.minG ? i : -1)).filter((i) => i >= 0)
  return { w, h, slope, g, top, dead, ok: !dead.length && top >= F1.minTop }
}

// ---------------------------------------------------------------- 3F depth
export const F2 = {
  source: 4,
  notches: [0.5, 0.8, 1, 1.2, 2] as const,
  labels: ['x0.5', 'x0.8', 'x1.0', 'x1.2', 'x2'],
  start: 4,
  /** Each layer's own pipe: what it passes on at x1.0. Hand-made, a little off, mostly a touch hot. */
  pipes: [1.06, 0.95, 1.09, 1.02, 1.04, 1.12, 1.08, 1.14, 1.1, 1.12, 1.07, 1.11] as const,
  /** Layer x positions on the map (y = 6): 1-5, then 6-12 past the shutter. */
  layerX: [4, 6, 8, 10, 12, 16, 18, 20, 22, 24, 26, 28],
  lampA: 5,
  lampB: 12,
  /** The halfway gauge: after this layer it re-normalises the stream back to `source` (when on). */
  gaugeAfter: 6,
  gaugeX: 17,
  /** Healthy at every lamp: not a trickle (below 2), not a flood (above 8). */
  min: 2,
  max: 8,
}

export interface F2Result {
  /** Stream strength after each layer (NaN once it has tripped or faded out). */
  s: number[]
  /** Layer (1-based) whose breaker tripped, or 0. */
  tripped: number
  /** First layer (1-based) where the stream fell below the healthy range (faded), or 0. */
  faded: number
  /** Lamps lit: the stream was healthy after layers 1..lastLit. */
  lastLit: number
  /** The lamp after `depth` layers is lit. */
  lit: boolean
}

/** Run the stream through `depth` layers at dial `notch`; `gauge` re-normalises it to the source after layer 6. */
export function floor2(notch: number, depth: number, gauge = false): F2Result {
  const m = F2.notches[Math.max(0, Math.min(F2.notches.length - 1, notch))]
  const s: number[] = []
  let v = F2.source
  let tripped = 0
  let faded = 0
  for (let l = 1; l <= depth; l++) {
    if (tripped || faded) {
      s.push(NaN)
      continue
    }
    v *= m * F2.pipes[l - 1]
    if (v > F2.max) tripped = l
    else if (v < F2.min) faded = l
    s.push(v)
    if (gauge && l === F2.gaugeAfter) v = F2.source
  }
  const lastLit = (tripped || faded ? (tripped || faded) - 1 : depth)
  return { s, tripped, faded, lastLit, lit: lastLit === depth }
}

// ---------------------------------------------------------------- 4F batch
export const F3 = {
  /** What each valve's stream starts as (valve A is always open). */
  sources: [1, 2, 0, -1],
  valveNames: ['A', 'B', 'C', 'D'],
  layers: 7,
  gain: 1.5,
  bias: 1,
  limit: 10,
  stations: 2,
  /** Station slot k (0 = straight after the source, k = after layer k) -> channel x (y = 7). */
  slotX: [5, 8, 10, 12, 14, 16, 18],
  layerX: [7, 9, 11, 13, 15, 17, 19],
  minBatch: 3,
}

export interface F3Result {
  /** Per layer (1-based index - 1): the values after that layer (and after its station, if any). */
  after: number[][]
  /** Values a station at slot k produced (only installed slots). */
  normed: Record<number, number[]>
  tripped: number
  /** Streams flowing. */
  n: number
  /** All layers passed without a trip. */
  through: boolean
  /** The top's batch check: through, and at least 3 streams. */
  ok: boolean
  /** A lone stream was erased by a station (its average was itself). */
  erased: boolean
}

/** The station: re-centre to mean 0, rescale to spread (standard deviation) 1. One stream -> 0. */
export function normalize(v: number[]): number[] {
  const n = v.length
  if (!n) return []
  const mu = v.reduce((a, b) => a + b, 0) / n
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / n)
  return v.map((x) => (sd < 1e-9 ? 0 : (x - mu) / sd))
}

export const mean = (v: number[]): number => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0)

export function floor3(open: boolean[], slots: number[]): F3Result {
  const set = new Set(slots)
  let v = F3.sources.filter((_, i) => i === 0 || open[i])
  const n = v.length
  const after: number[][] = []
  const normed: Record<number, number[]> = {}
  let tripped = 0
  let erased = false
  const station = (k: number) => {
    if (!set.has(k)) return
    v = normalize(v)
    if (n === 1) erased = true
    normed[k] = v
  }
  station(0)
  for (let l = 1; l <= F3.layers; l++) {
    if (tripped) {
      after.push([])
      continue
    }
    v = v.map((x) => F3.gain * x + F3.bias)
    if (v.some((x) => Math.abs(x) > F3.limit)) {
      tripped = l
      after.push(v)
      continue
    }
    if (l < F3.layers) station(l)
    after.push(v)
  }
  const through = !tripped
  return { after, normed, tripped, n, through, ok: through && n >= F3.minBatch, erased }
}

// ---------------------------------------------------------------- B1 hard mode (fan-in)
export const HARD = {
  /** Inlet pipes per gate and how many of them flow (gate B has a capped pipe). */
  pipes: [1, 2, 4],
  flowing: [1, 1, 4],
  notches: [2, 1, 0.5, 0.25] as const,
  labels: ['x2', 'x1', 'x1/2', 'x1/4'],
  /** Dial notches the gates start on. */
  start: [2, 2, 1],
  turns: 3,
}

/** What gate k sees: its dial times the streams flowing into it (1 each). Healthy = exactly 1. */
export function hardGate(k: number, notch: number): number {
  return HARD.notches[notch] * HARD.flowing[k]
}
export const hardSolved = (dials: number[]): boolean => dials.every((n, k) => hardGate(k, n) === 1)
