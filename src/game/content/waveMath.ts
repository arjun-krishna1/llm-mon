// Gym 6 (the Wave Tower, Waterloo): the numbers behind every floor, kept pure so
// content/__tests__/waveMath.test.ts can lock them. gym6.ts draws and drives the floors;
// tools/maps/waterloo.py mirrors the geometry (FLOOR LAYOUT constants below).
//
// Karpathy, Zero to Hero 6 ("Building makemore Part 5: a WaveNet"): instead of crushing all the
// context into one hidden layer at once, fuse it gradually - pairs, then pairs of pairs - in a
// tree (van den Oord et al. 2016). Each level fuses a group with the group right beside it, so in
// the original time steps its skip doubles (1, 2, 4, 8): the levels hear as far back as one wide
// fuse for fewer parts. (Which inputs the top hears does not depend on the order of the skips;
// only small-first makes every level a run of neighbours, which is the tree the tower asks for.)
// And watch the shapes as you go.

// ============================================================================ 2F: fuse in a tree
/** Eight tones, t = 1..8: one period of a wave, as heights -3..3 (the screen draws them). */
export const F1_TONES = 8
export const F1_WAVE = [0, 2, 3, 2, 0, -2, -3, -2]

/**
 * A block on the floor: a single tone (a number, its time 1..8) or two blocks fused (a pair).
 * The structure is the whole state: everything else (members, level) is derived from it.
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
/**
 * A block that fused two blocks which were not neighbours in time. The fuser refuses those now (a jam:
 * fuse their neighbours first); this only cleans up a floor saved by an older build.
 */
export function noisy(b: ToneBlock): boolean {
  if (typeof b === 'number') return false
  return noisy(b[0]) || noisy(b[1]) || !neighbours(b[0], b[1])
}
/**
 * The fuser takes two NEIGHBOURING groups of the same width (the lecture's FlattenConsecutive(2)):
 * 'apart' = not next to each other in time yet (fuse what lies between first); 'size' = a 2 and a 1.
 */
export type FuseCheck = 'ok' | 'apart' | 'size'
export function fuseCheck(a: ToneBlock, b: ToneBlock): FuseCheck {
  if (size(a) !== size(b)) return 'size'
  return neighbours(a, b) ? 'ok' : 'apart'
}
/** Fuse two blocks (the earlier one first, so a clean pair reads in time order). */
export function fuse(a: ToneBlock, b: ToneBlock): ToneBlock {
  return members(a)[0] <= members(b)[0] ? [a, b] : [b, a]
}
/** The floor's goal: one block holding all eight tones, built from neighbouring pairs. */
export function f1Solved(blocks: ToneBlock[]): boolean {
  return blocks.length === 1 && size(blocks[0]) === F1_TONES && !noisy(blocks[0])
}
/** Fusion level of a block: 1 tone = 0, a pair = 1, pair of pairs = 2, all eight = 3. */
export const level = (b: ToneBlock): number => Math.round(Math.log2(size(b)))
/** Label on a block: "3", "1-2", "5-8". */
export function label(b: ToneBlock): string {
  const m = members(b)
  if (m.length === 1) return String(m[0])
  if (!noisy(b)) return `${m[0]}-${m[m.length - 1]}`
  return m.join('+').slice(0, 7)
}
/**
 * What the screen shows at each time t (index 0..7). 'raw': a loose tone (a dim dot);
 * 'clean': inside a fused block (drawn as a joined line, brighter with each level).
 */
export type ScreenCell = { kind: 'raw' | 'clean'; level: number }
export function screen(blocks: ToneBlock[]): ScreenCell[] {
  const out: ScreenCell[] = Array.from({ length: F1_TONES }, () => ({ kind: 'raw', level: 0 }))
  for (const b of blocks) {
    const kind = size(b) === 1 ? 'raw' : 'clean'
    for (const t of members(b)) out[t - 1] = { kind, level: level(b) }
  }
  return out
}
/**
 * The "all at once" mixer's picture: all eight tones squeezed through ONE narrow layer in one step
 * keep only a coarse outline. Drawn as the wave quantised to three levels (down, middle, up): the
 * shape survives, the detail does not. (Not an average: a flat layer sees all eight side by side; it
 * just has to untangle everything in a single step.) The numbers behind it are MIXER_TEST below.
 */
export function outline(): number[] {
  return F1_WAVE.map((v) => (v >= 2 ? 2 : v <= -2 ? -2 : 0))
}

/**
 * The tower's test (a tiny real experiment, re-run and locked by waveMath.test.ts). 160 short songs of
 * eight notes, each HIGH or LOW. A song is STEADY when at least three of its four neighbour pairs
 * (1-2, 3-4, 5-6, 7-8) repeat a note, JUMPY when at most one does (songs with exactly two are left out,
 * so a coin gets half right). Each mixer practises on 80 songs and is then tested on the 80 it never
 * heard. The question is built the way the tower is: neighbours first, then the whole.
 *  - FLAT: one layer takes all eight notes at once (4 units wide, 41 knobs), then a verdict.
 *  - TREE: three layers of fusers, two inputs at a time (3 units each, one fuser per level shared along
 *    the song, 39 knobs): pairs, then pairs of pairs, then the verdict. Fewer knobs.
 * Both are trained the same way (full-batch Adam, 2000 steps, nine seeds; the median is reported: the
 * tree finds the rule in five of nine tries and gets stuck near 75% in the others; the flat layer
 * learns its 80 practice songs by heart every time and guesses on new ones).
 */
export const MIXER = { songs: 160, practice: 80, flatWidth: 4, fuserWidth: 3, steps: 2000, seeds: [1, 2, 3, 4, 5, 6, 7, 8, 9], lr: 0.05 } as const
/** The result of mixerTest(), as the floor shows it (percent right on the 80 unseen songs). */
export const MIXER_TEST = { flat: 73, tree: 100, flatPractice: 99, treePractice: 100, flatKnobs: 41, treeKnobs: 39 } as const

interface Song { x: number[]; y: number }
function mulberry(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function mixerSongs(): { practice: Song[]; test: Song[] } {
  const all: Song[] = []
  for (let i = 0; i < 256; i++) {
    const x = Array.from({ length: 8 }, (_, b) => ((i >> b) & 1 ? 1 : -1))
    let same = 0
    for (let p = 0; p < 8; p += 2) if (x[p] === x[p + 1]) same++
    if (same !== 2) all.push({ x, y: same > 2 ? 1 : -1 })
  }
  // a fixed shuffle, then half to practise on and half to test with
  const r = mulberry(7)
  const keyed = all.map((s) => ({ s, k: r() }))
  keyed.sort((a, b) => a.k - b.k)
  const xs = keyed.map((e) => e.s)
  return { practice: xs.slice(0, MIXER.practice), test: xs.slice(MIXER.practice) }
}
/** A tiny Adam optimiser over a flat parameter vector. */
function adam(n: number, lr: number): (w: number[], g: number[]) => void {
  const m = new Array<number>(n).fill(0)
  const v = new Array<number>(n).fill(0)
  let t = 0
  return (w, g) => {
    t++
    for (let i = 0; i < n; i++) {
      m[i] = 0.9 * m[i] + 0.1 * g[i]
      v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i]
      w[i] -= (lr * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8)
    }
  }
}
type Model = (x: number[]) => number
/** FLAT: 8 inputs -> `width` tanh units -> one tanh verdict. Knobs: 8w + w + w + 1. */
export function trainFlat(width: number, seed: number, data: Song[], steps: number = MIXER.steps): Model {
  const r = mulberry(seed)
  const n = 10 * width + 1
  const w = Array.from({ length: n }, (_, i) => (i < 8 * width ? (r() * 2 - 1) * 0.7 : i < 9 * width ? (r() * 2 - 1) * 0.1 : i < 10 * width ? (r() * 2 - 1) * 0.5 : 0))
  const W = (j: number, i: number) => j * 8 + i
  const B = (j: number) => 8 * width + j
  const V = (j: number) => 9 * width + j
  const C = 10 * width
  const fwd = (x: number[]) => {
    const h = Array.from({ length: width }, (_, j) => { let a = w[B(j)]; for (let i = 0; i < 8; i++) a += w[W(j, i)] * x[i]; return Math.tanh(a) })
    let o = w[C]
    for (let j = 0; j < width; j++) o += h[j] * w[V(j)]
    return { h, o: Math.tanh(o) }
  }
  const step = adam(n, MIXER.lr)
  for (let it = 0; it < steps; it++) {
    const g = new Array<number>(n).fill(0)
    for (const { x, y } of data) {
      const { h, o } = fwd(x)
      const d = ((o - y) * (1 - o * o)) / data.length
      g[C] += d
      for (let j = 0; j < width; j++) {
        g[V(j)] += d * h[j]
        const dh = d * w[V(j)] * (1 - h[j] * h[j])
        g[B(j)] += dh
        for (let i = 0; i < 8; i++) g[W(j, i)] += dh * x[i]
      }
    }
    step(w, g)
  }
  return (x) => fwd(x).o
}
/**
 * TREE: three levels; each level is ONE fuser (2 inputs -> `width` tanh units -> 1 tanh output) used on
 * every neighbouring pair at that level (8 -> 4 -> 2 -> 1). Knobs per level: 2w + w + w + 1.
 */
export function trainTree(width: number, seed: number, data: Song[], steps: number = MIXER.steps): Model {
  const r = mulberry(seed)
  const per = 4 * width + 1
  const n = 3 * per
  const w = new Array<number>(n).fill(0)
  for (let l = 0; l < 3; l++) {
    const o = l * per
    for (let j = 0; j < width; j++) {
      w[o + 2 * j] = r() * 2 - 1
      w[o + 2 * j + 1] = r() * 2 - 1
    }
    for (let j = 0; j < width; j++) w[o + 2 * width + j] = (r() * 2 - 1) * 0.5
    for (let j = 0; j < width; j++) w[o + 3 * width + j] = r() * 2 - 1
  }
  interface Node { a: number; b: number; h: number[]; o: number }
  const fwd = (x: number[]) => {
    let cur = x
    const cache: Node[][] = []
    for (let l = 0; l < 3; l++) {
      const o = l * per
      const nodes: Node[] = []
      const next: number[] = []
      for (let p = 0; p < cur.length; p += 2) {
        const a = cur[p]
        const b = cur[p + 1]
        const h = Array.from({ length: width }, (_, j) => Math.tanh(w[o + 2 * j] * a + w[o + 2 * j + 1] * b + w[o + 2 * width + j]))
        let s = w[o + 4 * width]
        for (let j = 0; j < width; j++) s += h[j] * w[o + 3 * width + j]
        const out = Math.tanh(s)
        nodes.push({ a, b, h, o: out })
        next.push(out)
      }
      cache.push(nodes)
      cur = next
    }
    return { o: cur[0], cache }
  }
  const step = adam(n, MIXER.lr)
  for (let it = 0; it < steps; it++) {
    const g = new Array<number>(n).fill(0)
    for (const { x, y } of data) {
      const { o, cache } = fwd(x)
      let grads = [(o - y) / data.length]
      for (let l = 2; l >= 0; l--) {
        const off = l * per
        const below: number[] = []
        cache[l].forEach((nd, p) => {
          const d = grads[p] * (1 - nd.o * nd.o)
          g[off + 4 * width] += d
          let da = 0
          let db = 0
          for (let j = 0; j < width; j++) {
            g[off + 3 * width + j] += d * nd.h[j]
            const dh = d * w[off + 3 * width + j] * (1 - nd.h[j] * nd.h[j])
            g[off + 2 * width + j] += dh
            g[off + 2 * j] += dh * nd.a
            g[off + 2 * j + 1] += dh * nd.b
            da += dh * w[off + 2 * j]
            db += dh * w[off + 2 * j + 1]
          }
          below.push(da, db)
        })
        grads = below
      }
    }
    step(w, g)
  }
  return (x) => fwd(x).o
}
const pctRight = (f: Model, set: Song[]): number => Math.round((100 * set.filter(({ x, y }) => Math.sign(f(x)) === y).length) / set.length)
const medianOf = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
/** Run the tower's test (about a second of arithmetic; the game shows MIXER_TEST, which the test re-derives). */
export function mixerTest(steps: number = MIXER.steps): { [K in keyof typeof MIXER_TEST]: number } {
  const { practice, test } = mixerSongs()
  const flat = MIXER.seeds.map((sd) => trainFlat(MIXER.flatWidth, sd, practice, steps))
  const tree = MIXER.seeds.map((sd) => trainTree(MIXER.fuserWidth, sd, practice, steps))
  return {
    flat: medianOf(flat.map((f) => pctRight(f, test))),
    tree: medianOf(tree.map((f) => pctRight(f, test))),
    flatPractice: medianOf(flat.map((f) => pctRight(f, practice))),
    treePractice: medianOf(tree.map((f) => pctRight(f, practice))),
    flatKnobs: 10 * MIXER.flatWidth + 1,
    treeKnobs: 3 * (4 * MIXER.fuserWidth + 1),
  }
}
/** Parse / print the floor state for flags: a JSON list of nested pairs. */
export function encodeBlocks(blocks: ToneBlock[]): string {
  return JSON.stringify(blocks)
}
/** A floor saved by an older build may hold a block of strangers (now refused): it comes back as null (start over). */
export function decodeBlocks(s: unknown): ToneBlock[] | null {
  if (typeof s !== 'string' || !s) return null
  try {
    const v = JSON.parse(s) as unknown
    const ok = (b: unknown): b is ToneBlock => (typeof b === 'number' && b >= 1 && b <= F1_TONES && Number.isInteger(b)) || (Array.isArray(b) && b.length === 2 && ok(b[0]) && ok(b[1]))
    if (!Array.isArray(v) || !v.every(ok)) return null
    const all = (v as ToneBlock[]).flatMap(members).sort((a, b) => a - b)
    if (all.length !== F1_TONES || all.some((t, i) => t !== i + 1)) return null
    if ((v as ToneBlock[]).some((b) => noisy(b) || size(b) !== 2 ** level(b))) return null
    return v as ToneBlock[]
  } catch { return null }
}
export const f1Start = (): ToneBlock[] => Array.from({ length: F1_TONES }, (_, i) => i + 1)

// ============================================================================ 3F: how far can you hear
/**
 * A stack of dilated layers. Each layer joins two things: the one right below and the one `d`
 * steps back (a fuse of two, `d` apart). The listener on top hears input `last - s` for every s
 * that is a sum of some of the layers' dilations (each layer either skips or not). With kernel k
 * a layer joins k things, 0, d, ..., (k-1)d back (hard mode: k = 3). Note: this SET does not depend
 * on the order of the layers (1, 2, 4, 8 and 8, 4, 2, 1 hear the same sixteen inputs).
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
/** How far back the farthest heard input is (the receptive field's length, holes or not): 1 + (k-1) x the sum of the skips. */
export const reach = (dils: number[], kernel = 2): number => 1 + dils.reduce((a, d) => a + (kernel - 1) * (d || 0), 0)

/**
 * The tower's tree (2F's rule, and the lecture's hierarchical model): each level fuses a group with the
 * groups RIGHT NEXT TO IT, so a node at level k holds one solid run of neighbouring inputs. For each
 * level, what one node holds (offsets back from it) and how its fuse joined the groups below:
 *  'run'     the groups sat side by side: a solid run, kernel times as long (1, 2, 4, 8 in order);
 *  'overlap' the skip is shorter than the group: the groups overlap, some inputs are heard twice;
 *  'gap'     the skip is longer than the group (or a group below already had holes): a comb with holes.
 * With kernel 2 a level is a run exactly when its skip equals the width of the run below it (1, 2, 4,
 * 8): that is why the stairs skip further on each level, and why the small skips go at the bottom.
 */
export type TreeFuse = 'run' | 'overlap' | 'gap'
export function treeLevels(dils: number[], kernel = 2): Array<{ holds: number[]; fuse: TreeFuse }> {
  const out: Array<{ holds: number[]; fuse: TreeFuse }> = []
  let prev = [0]
  dils.forEach((_, k) => {
    const holds = offsets(dils.slice(0, k + 1), kernel)
    const solid = holds[holds.length - 1] === holds.length - 1
    const fuse: TreeFuse = !solid ? 'gap' : holds.length < kernel * prev.length ? 'overlap' : 'run'
    out.push({ holds, fuse })
    prev = holds
  })
  return out
}
/** The first level (1-based) whose node holds a comb with holes; 0 = every level holds a solid run. */
export function combAt(dils: number[], kernel = 2): number {
  return treeLevels(dils, kernel).findIndex((l) => l.fuse === 'gap') + 1
}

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
/** The door opens when the listener hears all sixteen AND every level of the tree holds a solid run of neighbours. */
export const f2Solved = (dils: number[]): boolean => heardCount(dils, F2.inputs) === F2.inputs && combAt(dils) === 0
/** "15-16", or "8 16" for a comb (the mini font has no comma): the inputs one node at level k holds, for the node over input n. */
export function holdsLabel(holds: number[], n: number): string {
  const ins = holds.map((o) => n - o).filter((t) => t >= 1).sort((a, b) => a - b)
  if (!ins.length) return ''
  const solid = ins[ins.length - 1] - ins[0] === ins.length - 1
  return solid ? (ins.length === 1 ? String(ins[0]) : `${ins[0]}-${ins[ins.length - 1]}`) : ins.join(' ')
}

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
/**
 * 3F's rule on 5F: the bottom socket is the first level. A wiring whose fusers skip past the group below
 * (a comb, treeLevels 'gap') jams before the first note: 0 = it sings; else the jammed level (1-based).
 * Overlap is allowed (1, 1, 1 sings: it just hears only four back). The wide fuser joins eight
 * neighbours at once (a solid run of eight) wherever it sits.
 */
export function f4Comb(sockets: Socket[]): number {
  if (sockets.includes('W')) return 0
  return combAt(sockets.map((v) => Number(v)).filter((v) => v > 0))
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
export const hardSolved = (dils: number[]): boolean => heardCount(dils, HARDM.inputs, HARDM.kernel) === HARDM.inputs && combAt(dils, HARDM.kernel) === 0
