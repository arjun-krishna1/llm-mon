// Gym 6 (the Wave Tower, Waterloo): the numbers behind every floor, kept pure so
// content/__tests__/waveMath.test.ts can lock them. gym6.ts draws and drives the floors;
// tools/maps/waterloo.py mirrors the geometry (FLOOR LAYOUT constants below).
//
// Karpathy, Zero to Hero 6 ("Building makemore Part 5: a WaveNet"): instead of crushing all the
// context into one hidden layer at once, fuse it gradually - pairs, then pairs of pairs - in a
// tree (van den Oord et al. 2016). Dilated layers (1, 2, 4, 8) double the reach every layer, so
// a few cheap layers hear a long way back. And watch the shapes as you go.

// ============================================================================ 2F: fuse in a tree
/** Eight tones, t = 1..8: one period of a wave, as heights -3..3 (the screen draws them). */
export const F1_TONES = 8
export const F1_WAVE = [0, 2, 3, 2, 0, -2, -3, -2]

/**
 * A block on the floor: a single tone (a number, its time 1..8) or two blocks fused (a pair).
 * The structure is the whole state: everything else (members, noise) is derived from it.
 */
export type ToneBlock = number | [ToneBlock, ToneBlock]

export const members = (b: ToneBlock): number[] => (typeof b === 'number' ? [b] : [...members(b[0]), ...members(b[1])].sort((x, y) => x - y))
export const size = (b: ToneBlock): number => (typeof b === 'number' ? 1 : size(b[0]) + size(b[1]))
const contiguous = (m: number[]): boolean => m.every((v, i) => i === 0 || v === m[i - 1] + 1)
/** Two blocks are neighbours in TIME when their tones run on with no gap (e.g. 1-2 and 3-4). */
export function neighbours(a: ToneBlock, b: ToneBlock): boolean {
  const ma = members(a)
  const mb = members(b)
  if (!contiguous(ma) || !contiguous(mb)) return false
  return ma[ma.length - 1] + 1 === mb[0] || mb[mb.length - 1] + 1 === ma[0]
}
/** A block is noisy if it (or anything inside it) fused two blocks that are not neighbours in time. */
export function noisy(b: ToneBlock): boolean {
  if (typeof b === 'number') return false
  return noisy(b[0]) || noisy(b[1]) || !neighbours(b[0], b[1])
}
/** The fuser's two jaws are the same width: a 2 and a 1 jam it. */
export type FuseCheck = 'ok' | 'noise' | 'size'
export function fuseCheck(a: ToneBlock, b: ToneBlock): FuseCheck {
  if (size(a) !== size(b)) return 'size'
  return neighbours(a, b) ? 'ok' : 'noise'
}
/** Fuse two blocks (the earlier one first, so a clean pair reads in time order). */
export function fuse(a: ToneBlock, b: ToneBlock): ToneBlock {
  return members(a)[0] <= members(b)[0] ? [a, b] : [b, a]
}
/** The floor's goal: one block holding all eight tones, built from clean pairs. */
export function f1Solved(blocks: ToneBlock[]): boolean {
  return blocks.length === 1 && size(blocks[0]) === F1_TONES && !noisy(blocks[0])
}
/** Fusion level of a clean block: 1 tone = 0, a pair = 1, pair of pairs = 2, all eight = 3. */
export const level = (b: ToneBlock): number => Math.round(Math.log2(size(b)))
/** Label on a block: "3", "1-2", "5-8"; a noisy block shows its jumbled tones, "1+5". */
export function label(b: ToneBlock): string {
  const m = members(b)
  if (m.length === 1) return String(m[0])
  if (!noisy(b)) return `${m[0]}-${m[m.length - 1]}`
  return m.join('+').slice(0, 7)
}
/**
 * What the screen shows at each time t (index 0..7). 'raw': a loose tone (a dim dot);
 * 'clean': inside a clean fused block (drawn as a joined line, brighter with each level);
 * 'noise': inside a block that fused strangers (static).
 */
export type ScreenCell = { kind: 'raw' | 'clean' | 'noise'; level: number }
export function screen(blocks: ToneBlock[]): ScreenCell[] {
  const out: ScreenCell[] = Array.from({ length: F1_TONES }, () => ({ kind: 'raw', level: 0 }))
  for (const b of blocks) {
    const kind = size(b) === 1 ? 'raw' : noisy(b) ? 'noise' : 'clean'
    for (const t of members(b)) out[t - 1] = { kind, level: level(b) }
  }
  return out
}
/**
 * The "all at once" mixer: eight tones squashed through ONE small mixer. What comes out is
 * roughly their average: the wave's shape is crushed flat. (The lecture's flat MLP squashes the
 * whole context into one hidden layer in one step.)
 */
export function mush(): number[] {
  const avg = F1_WAVE.reduce((a, v) => a + v, 0) / F1_WAVE.length
  return F1_WAVE.map((v) => Math.round((avg * 3 + v) / 4))
}
/** Parse / print the floor state for flags: a JSON list of nested pairs. */
export function encodeBlocks(blocks: ToneBlock[]): string {
  return JSON.stringify(blocks)
}
export function decodeBlocks(s: unknown): ToneBlock[] | null {
  if (typeof s !== 'string' || !s) return null
  try {
    const v = JSON.parse(s) as unknown
    const ok = (b: unknown): b is ToneBlock => (typeof b === 'number' && b >= 1 && b <= F1_TONES && Number.isInteger(b)) || (Array.isArray(b) && b.length === 2 && ok(b[0]) && ok(b[1]))
    if (!Array.isArray(v) || !v.every(ok)) return null
    const all = (v as ToneBlock[]).flatMap(members).sort((a, b) => a - b)
    if (all.length !== F1_TONES || all.some((t, i) => t !== i + 1)) return null
    return v as ToneBlock[]
  } catch { return null }
}
export const f1Start = (): ToneBlock[] => Array.from({ length: F1_TONES }, (_, i) => i + 1)

// ============================================================================ 3F: how far can you hear
/**
 * A stack of dilated layers. Each layer joins two things: the one right below and the one `d`
 * steps back (a fuse of two, `d` apart). The listener on top hears input `last - s` for every s
 * that is a sum of some of the layers' dilations (each layer either skips or not). With kernel k
 * a layer joins k things, 0, d, ..., (k-1)d back (hard mode: k = 3).
 */
export function offsets(dils: number[], kernel = 2): number[] {
  let set = new Set<number>([0])
  for (const d of dils) {
    if (!d) continue
    const next = new Set<number>()
    for (const s of set) for (let j = 0; j < kernel; j++) next.add(s + j * d)
    set = next
  }
  return [...set].sort((a, b) => a - b)
}
/** Which inputs (1..n, the listener above input n) the top of the stack hears. */
export function heardInputs(dils: number[], n: number, kernel = 2): boolean[] {
  const out = Array<boolean>(n).fill(false)
  for (const s of offsets(dils, kernel)) if (s < n) out[n - 1 - s] = true
  return out
}
export const heardCount = (dils: number[], n: number, kernel = 2): number => heardInputs(dils, n, kernel).filter(Boolean).length
/** How far back the farthest heard input is (the receptive field's length, holes or not). */
export const reach = (dils: number[], kernel = 2): number => 1 + dils.reduce((a, d) => a + (kernel - 1) * (d || 0), 0)

export const F2 = {
  inputs: 16,
  levels: 4,
  /** Every level starts with plain 1-step stairs: the listener hears 5 of 16. */
  start: [1, 1, 1, 1] as number[],
  /** The rack: what can be installed, in total (installed stairs count against it). */
  stock: { 1: 4, 2: 2, 4: 2, 8: 1 } as Record<number, number>,
  kinds: [1, 2, 4, 8],
} as const
/** Stock left on the rack for each stair kind, given what is installed. */
export function f2Left(installed: number[]): Record<number, number> {
  const left: Record<number, number> = { ...F2.stock }
  for (const d of installed) left[d] = (left[d] ?? 0) - 1
  return left
}
export const f2Solved = (dils: number[]): boolean => heardCount(dils, F2.inputs) === F2.inputs

// ============================================================================ 4F: shapes
/**
 * A fusing machine: blocks come up a pipe; each level fuses them in groups of `g` (0 = the level
 * is switched off: they pass straight through). A level whose group does not divide what arrives
 * JAMS: the leftovers block the pipe. Each level costs as many parts as its group size (a wider
 * fuser is a bigger machine), and the rack holds a fixed number of parts.
 */
export interface MachineRun {
  /** Count on each pipe: [into level 1, into level 2, into level 3, out of the top]. */
  counts: number[]
  /** Leftovers at the level that jammed (0 when none). */
  leftover: number
  /** 1-based level that jammed, or 0. */
  jamAt: number
  cost: number
  overBudget: boolean
  /** One block comes out of the top: the machine works. */
  ok: boolean
}
export function runMachine(inputs: number, groups: number[], budget: number): MachineRun {
  const counts = [inputs]
  let jamAt = 0
  let leftover = 0
  let n = inputs
  groups.forEach((g, i) => {
    if (jamAt) return
    if (g > 0) {
      if (n % g !== 0) {
        jamAt = i + 1
        leftover = n % g
        return
      }
      n = n / g
    }
    counts.push(n)
  })
  const cost = groups.reduce((a, g) => a + g, 0)
  const overBudget = cost > budget
  return { counts, leftover, jamAt, cost, overBudget, ok: !jamAt && !overBudget && n === 1 }
}
export const F3 = {
  options: [0, 2, 3, 4, 6, 8, 12],
  /** Machine A: eight tones; the dials start on one giant fuse (8 parts, 6 on the rack). */
  A: { inputs: 8, budget: 6, start: [8, 0, 0] as number[] },
  /** Machine B: twelve tones; the dials start where machine A's answer was (pairs): 12, 6, 3... jam. */
  B: { inputs: 12, budget: 7, start: [2, 2, 2] as number[] },
} as const

// ============================================================================ 5F: the gauntlet
/** The notes on the floor tiles, lane by lane (top to bottom). */
export const NOTES = ['C', 'D', 'E', 'G'] as const
export type Note = (typeof NOTES)[number]
/**
 * The tower's song: two phrases that differ only in their LAST note. The seven notes before it
 * are the same, so the only way to know whether a phrase ends in D or in E is to remember how the
 * phrase before it ended: eight notes back.
 */
export const PHRASE: Note[] = ['C', 'E', 'G', 'E', 'C', 'G', 'E']
export const SONG: Note[] = [...PHRASE, 'D', ...PHRASE, 'E']
/** The song is a loop: note i of the song is SONG[i mod 16]. */
export const songAt = (i: number): Note => SONG[((i % SONG.length) + SONG.length) % SONG.length]
/**
 * The walk: the tower has heard the first phrase (eight notes, ending in D); the player walks the
 * next sixteen (a phrase ending in E, then one ending in D). Any tower that cannot hear eight back
 * calls the eighth step wrong.
 */
export const F4 = {
  /** Parts on the rack. A pair layer costs 2; the wide fuser (all eight at once) costs 8. */
  budget: 6,
  pairCost: 2,
  wideCost: 8,
  sockets: 3,
  /** Socket choices: a pair layer with dilation 1, 2, 4 or 8; 'W' = the wide fuser (8 at once); 0 = empty. */
  options: [1, 2, 4, 8, 'W', 0] as Array<number | 'W'>,
  start: [1, 1, 1] as Array<number | 'W'>,
  primed: 8,
  walk: 16,
} as const
export type Socket = number | 'W'
export const f4Cost = (sockets: Socket[]): number => sockets.reduce<number>((a, v) => a + (v === 'W' ? F4.wideCost : v ? F4.pairCost : 0), 0)
/** Lags (1 = the note just played) the tower hears. The wide fuser hears the last eight at once. */
export function lags(sockets: Socket[]): number[] {
  if (sockets.includes('W')) {
    const rest = sockets.filter((v): v is number => v !== 'W')
    // a wide fuser is a layer joining 8 neighbours (kernel 8, dilation 1); other layers stack on it
    let set = offsets([1], 8)
    for (const d of rest) set = [...new Set(set.flatMap((s) => (d ? [s, s + d] : [s])))]
    return set.map((s) => s + 1).sort((a, b) => a - b)
  }
  return offsets(sockets.map((v) => Number(v))).map((s) => s + 1)
}
/**
 * The tower's guess for the note at song position `p`: it looks at the notes at its lags and
 * answers what most often came next after that same view anywhere in the song (it learned the
 * song by heart, but only through the window it has). Ties go to the earlier lane.
 */
export function predict(p: number, lagList: number[]): Note {
  const view = (i: number) => lagList.map((l) => songAt(i - l)).join('')
  const want = view(p)
  const votes = new Map<Note, number>()
  for (let i = 0; i < SONG.length; i++) if (view(i) === want) votes.set(songAt(i), (votes.get(songAt(i)) ?? 0) + 1)
  let best: Note = NOTES[0]
  let bestN = -1
  for (const n of NOTES) if ((votes.get(n) ?? 0) > bestN) { best = n; bestN = votes.get(n) ?? 0 }
  return best
}
/** The walk with a given tower: its prediction for each of the sixteen steps, the truth, and the first wrong step (1-based, 0 = none). */
export function gauntlet(sockets: Socket[]): { preds: Note[]; truth: Note[]; firstWrong: number } {
  const L = lags(sockets)
  const preds: Note[] = []
  const truth: Note[] = []
  let firstWrong = 0
  for (let k = 0; k < F4.walk; k++) {
    const p = F4.primed + k
    preds.push(predict(p, L))
    truth.push(songAt(p))
    if (!firstWrong && preds[k] !== truth[k]) firstWrong = k + 1
  }
  return { preds, truth, firstWrong }
}

// ============================================================================ B1: hard mode
/** Twenty-seven inputs, three layers, and a fuser that joins THREE at a time. */
export const HARDM = {
  inputs: 27,
  levels: 3,
  kernel: 3,
  options: [1, 2, 3, 4, 6, 9],
  start: [1, 2, 4] as number[],
} as const
export const hardSolved = (dils: number[]): boolean => heardCount(dils, HARDM.inputs, HARDM.kernel) === HARDM.inputs
