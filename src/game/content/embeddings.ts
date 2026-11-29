// The Embedding Gym's models, as plain data (no engine imports, so content tests can check that
// every room is solvable, that the wrong moves really are wrong, and that the numbers the rooms
// show are computed, not typed in). gym3.ts draws them; tools/maps/paloalto.py lays out the floors.
//
//  Room 1, THE EMBEDDING HALL: eight LLMMON cries (made-up syllables: KO MI RA TU KU TA MO RI) and
//    the calls the hall has heard them in ("KO RA !", "TA MO ?"). Nothing about a cry's letters says
//    where it goes: KO and KU, RA and RI, TA and TU look alike and belong far apart. The only way to
//    place a cry is to read the calls it was heard in. The floor is a map with two directions: WEST
//    = heard FIRST in a call, EAST = heard SECOND; NORTH = in calls that end in "!", SOUTH = "?". So
//    a cry's spot is decided by its company, and cries heard in the same calls (KO and MI) end up in
//    the same spot. The ninth cry, ZE, was heard ONCE ("ZE RA !"). Placed from that one example
//    among KO and MI, the hall predicts the calls it inherits from them: "ZE TU !", never heard.
//  Room 2, THE HIDDEN LAYER: letters at fixed spots on a map of the floor (vowels west, consonants
//    in the middle, the dot east, all on one band). Two neurons each draw a line and fire on one side
//    of it; the output lamp lights when BOTH fire. The TRAIN cards: after a consonant comes a vowel
//    (BAT, HOT, PUT); after a vowel or the dot, a consonant. Lighting exactly the middle takes two
//    lines: one neuron alone tops out at 7 of 8.
//  Room 3, TRAIN / DEV / TEST: a model guesses, letter by letter, whether a name's next letter is a
//    vowel. Two knobs: CAPACITY (SMALL: no neurons; MEDIUM: the two neurons from room 2; HUGE: a
//    neuron for every training name) and STUDY time (SHORT, LONG). Six settings, and they fail DEV
//    for different reasons: SMALL is too small whatever you do (both scores low), MEDIUM SHORT has
//    not finished learning (both low: study longer), HUGE LONG memorised (TRAIN 100, DEV 53). Two
//    pass: MEDIUM LONG and HUGE SHORT (a big model stopped early). DEV picks MEDIUM LONG, though
//    HUGE SHORT has the better TRAIN score. TEST is opened once, for the model the player commits.

// ============================================================================ room 1: the embedding hall
export type Slot = 'first' | 'second'
export type End = '!' | '?'
/** The calls the hall has heard (the wall boards). Every call is FIRST SECOND END. */
export const CALLS: string[] = ['KO RA !', 'KO TU !', 'MI RA !', 'MI TU !', 'KU MO ?', 'KU RI ?', 'TA MO ?', 'TA RI ?']
/** The ninth cry and the one call it was heard in (this morning, once). */
export const NEW_CRY = 'ZE'
export const NEW_CALL = 'ZE RA !'
/** The cries on the floor (block ids are `cry_<cry>`); the eight on the boards, then ZE. */
export const CRIES = ['KO', 'MI', 'RA', 'TU', 'KU', 'TA', 'MO', 'RI', NEW_CRY]
export const BASE_CRIES = CRIES.filter((c) => c !== NEW_CRY)

const parse = (call: string) => {
  const [a, b, end] = call.split(' ')
  return { first: a, second: b, end: end as End }
}
/** Every call a cry was heard in (ZE: only its one). */
export function callsOf(cry: string): string[] {
  return [...CALLS, NEW_CALL].filter((c) => {
    const p = parse(c)
    return p.first === cry || p.second === cry
  })
}
/** Where a cry belongs, read from the calls it was heard in (never typed in). */
export function placeOf(cry: string): { slot: Slot; end: End } {
  const p = parse(callsOf(cry)[0])
  return { slot: p.first === cry ? 'first' : 'second', end: p.end }
}

/** The floor of room 1 (tiles, inclusive), split into four neighbourhoods. Mirrored in paloalto.py HALL_FIELD. */
export const HALL_FIELD = { x0: 2, y0: 3, x1: 11, y1: 10, eastFrom: 7, southFrom: 7 }
export type Cell = { x: number; y: number }
export type Quarter = 'NW' | 'NE' | 'SW' | 'SE'
/** The neighbourhood a tile is in, or null off the map. */
export function quarterAt(c: Cell): Quarter | null {
  const F = HALL_FIELD
  if (c.x < F.x0 || c.x > F.x1 || c.y < F.y0 || c.y > F.y1) return null
  return `${c.y < F.southFrom ? 'N' : 'S'}${c.x < F.eastFrom ? 'W' : 'E'}` as Quarter
}
/** What a neighbourhood means: west = heard first, north = calls ending "!". */
export function quarterMeaning(q: Quarter): { slot: Slot; end: End } {
  return { slot: q[1] === 'W' ? 'first' : 'second', end: q[0] === 'N' ? '!' : '?' }
}
export const quarterFor = (cry: string): Quarter => {
  const p = placeOf(cry)
  return `${p.end === '!' ? 'N' : 'S'}${p.slot === 'first' ? 'W' : 'E'}` as Quarter
}
export const QUARTER_TAG: Record<Quarter, string> = { NW: '1ST !', NE: '2ND !', SW: '1ST ?', SE: '2ND ?' }

/**
 * What the hall guesses a cry fits, from the cries sitting in its neighbourhood: every call one of
 * them was heard in, with this cry in its place, that this cry was never heard in. (A token
 * inherits its neighbours' uses.)
 */
export function inherited(cry: string, mates: string[]): string[] {
  const heard = new Set(callsOf(cry))
  const out: string[] = []
  for (const m of mates) {
    for (const c of callsOf(m)) {
      const w = c.split(' ').map((t) => (t === m ? cry : t)).join(' ')
      if (!heard.has(w) && !out.includes(w) && !w.split(' ').every((t, i) => i === 2 || t === cry)) out.push(w)
    }
  }
  return out
}

export interface HallCheck {
  /** Each cry's neighbourhood (null: off the map). */
  quarter: Record<string, Quarter | null>
  /** How many cries sit where their calls put them (the game never shows this number). */
  right: number
  /** The eight board cries are all in place. */
  basePlaced: boolean
  /** ZE's neighbours (the cries in its neighbourhood) and what the hall guesses ZE fits from them. */
  newMates: string[]
  newGuess: string[]
  /** ZE's guesses agree with the one call it was heard in (same slot, same ending). */
  newFits: boolean
  solved: boolean
}

/** Room 1's check: every cry in the neighbourhood its calls put it in. */
export function checkHall(pos: Record<string, Cell>): HallCheck {
  const quarter: Record<string, Quarter | null> = {}
  for (const c of CRIES) quarter[c] = pos[c] ? quarterAt(pos[c]) : null
  const ok = (c: string) => quarter[c] === quarterFor(c)
  const right = CRIES.filter(ok).length
  const basePlaced = BASE_CRIES.every(ok)
  const q = quarter[NEW_CRY]
  const newMates = q ? BASE_CRIES.filter((c) => quarter[c] === q) : []
  const newGuess = inherited(NEW_CRY, newMates)
  const newFits = !!q && q === quarterFor(NEW_CRY)
  return { quarter, right, basePlaced, newMates, newGuess, newFits, solved: right === CRIES.length }
}

// ============================================================================ room 2: the hidden layer
export type Kind = 'vowel' | 'consonant' | 'dot'
export const KIND: Record<string, Kind> = { A: 'vowel', O: 'vowel', U: 'vowel', I: 'vowel', B: 'consonant', H: 'consonant', P: 'consonant', '.': 'dot' }
/** Where each token sits on room 2's map of the floor (x east, y south; the map's centre is 0,0). */
export const EMBED_MAP: Record<string, Cell> = {
  A: { x: -4, y: -1 }, O: { x: -3, y: -1 }, U: { x: -4, y: 0 }, I: { x: -3, y: 0 },
  B: { x: -1, y: -1 }, H: { x: 0, y: 0 }, P: { x: 1, y: -1 },
  '.': { x: 3, y: 0 },
}
export const MAP_W = 9
export const MAP_H = 3
export const MAP_ORIGIN = { x: -4, y: -1 }
/** TRAIN cards for room 2: is the NEXT letter a vowel? (BAT, HOT, PUT: after a consonant, yes.) */
export const NEXT_IS_VOWEL: Record<string, boolean> = { A: false, O: false, U: false, I: false, B: true, H: true, P: true, '.': false }
export const NEXT_EXAMPLE: Record<string, string> = { A: 'BAT', O: 'HOT', U: 'PUT', I: 'BIT', B: 'BAT', H: 'HOT', P: 'PUT', '.': '.BAT' }

/** Eight directions, clockwise from north (a neuron fires on the side its arrow points to). */
export const DIRS8: Cell[] = [
  { x: 0, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 0 }, { x: 1, y: 1 },
  { x: 0, y: 1 }, { x: -1, y: 1 }, { x: -1, y: 0 }, { x: -1, y: -1 },
]
export const DIR_NAMES = ['NORTH', 'NORTH-EAST', 'EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST']
/** A neuron: its arrow (index into DIRS8) and how far along the arrow its line sits (half-steps avoid ties). */
export interface Neuron { dir: number; at: number }
export const AT_MIN = -5
export const AT_MAX = 5

/** h = 1 when the token's spot is past the neuron's line in the arrow's direction (a step: w.x + b > 0). */
export function fires(n: Neuron, c: Cell): boolean {
  const d = DIRS8[((n.dir % 8) + 8) % 8]
  return d.x * c.x + d.y * c.y > n.at + 0.5
}

/**
 * The neuron's line across the map, in map-cell units (cell centres at integers), clipped to the
 * map's rectangle grown by `pad` cells: two end points and the unit normal pointing to the firing
 * side. Null when the line misses the map (the neuron fires everywhere or nowhere on it).
 */
export function neuronLine(n: Neuron, pad = 0.5): { a: Cell; b: Cell; nx: number; ny: number } | null {
  const d = DIRS8[((n.dir % 8) + 8) % 8]
  const k = n.at + 0.5
  const x0 = MAP_ORIGIN.x - pad, x1 = MAP_ORIGIN.x + MAP_W - 1 + pad
  const y0 = MAP_ORIGIN.y - pad, y1 = MAP_ORIGIN.y + MAP_H - 1 + pad
  const pts: Cell[] = []
  const add = (x: number, y: number) => {
    if (x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9 && !pts.some((p) => Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6)) pts.push({ x, y })
  }
  if (d.y !== 0) for (const x of [x0, x1]) add(x, (k - d.x * x) / d.y)
  if (d.x !== 0) for (const y of [y0, y1]) add((k - d.y * y) / d.x, y)
  if (pts.length < 2) return null
  const len = Math.hypot(d.x, d.y)
  return { a: pts[0], b: pts[1], nx: d.x / len, ny: d.y / len }
}

/** The output lamp: both neurons fire. */
export const output = (ns: Neuron[], c: Cell): boolean => ns.every((n) => fires(n, c))

/** How many TRAIN cards the layer gets right. */
export function layerScore(ns: Neuron[]): number {
  return Object.keys(EMBED_MAP).filter((t) => output(ns, EMBED_MAP[t]) === NEXT_IS_VOWEL[t]).length
}
export const LAYER_CARDS = Object.keys(EMBED_MAP).length

/** The best any single neuron can do on its own (the board's "one line can't fence the middle"). */
export function bestSingleNeuron(): number {
  let best = 0
  for (let dir = 0; dir < 8; dir++) for (let at = AT_MIN; at <= AT_MAX; at++) best = Math.max(best, layerScore([{ dir, at }]))
  return best
}

/** Room 2's starting neurons: untrained, both lines on the map but facing apart, so the lamp lights nothing (5 of 8). */
export const LAYER_START: Neuron[] = [{ dir: 0, at: 0 }, { dir: 4, at: 0 }]

// ============================================================================ room 3: TRAIN / DEV / TEST
const VOWELS = new Set('aeiouy')
export const isVowel = (c: string): boolean => VOWELS.has(c.toLowerCase())

export const TRAIN = ['anna', 'bella', 'milo', 'hugo', 'otto', 'lena', 'rosa', 'kira', 'omar', 'noah', 'luna', 'ezra']
export const DEV = ['ella', 'amos', 'ivan', 'lisa', 'oleg', 'nina', 'emil', 'olaf', 'kofi', 'rhea']
export const TEST = ['emma', 'leo', 'zara', 'mila', 'ruben', 'ada', 'igor', 'nola']
/** The TEST envelope a peek through the side door shows (these four stop counting once seen). */
export const PEEKED = ['zara', 'mila', 'ruben', 'igor']

export type Capacity = 'small' | 'medium' | 'huge'
export type Study = 'short' | 'long'
export const CAPACITIES: Capacity[] = ['small', 'medium', 'huge']
export const STUDIES: Study[] = ['short', 'long']
export const CAPACITY_LABEL: Record<Capacity, string> = { small: 'SMALL', medium: 'MEDIUM', huge: 'HUGE' }
export const STUDY_LABEL: Record<Study, string> = { short: 'SHORT', long: 'LONG' }
export const CAPACITY_NEURONS: Record<Capacity, string> = {
  small: 'no neurons at all',
  medium: 'two neurons, like the ones upstairs',
  huge: 'a neuron for every training name',
}
/** A trained model: one setting of both knobs. Saved in flags as "cap:study". */
export interface Setting { cap: Capacity; study: Study }
export const SETTINGS: Setting[] = CAPACITIES.flatMap((cap) => STUDIES.map((study) => ({ cap, study })))
export const settingKey = (m: Setting): string => `${m.cap}:${m.study}`
export const settingLabel = (m: Setting): string => `${CAPACITY_LABEL[m.cap]} ${STUDY_LABEL[m.study]}`
export function parseSetting(v: unknown): Setting | null {
  const m = /^(small|medium|huge)(?::(short|long))?$/.exec(String(v ?? ''))
  // a bare capacity is an older save's model (one knob): it studied as long as it liked
  return m ? { cap: m[1] as Capacity, study: (m[2] as Study) ?? 'long' } : null
}
/** The bar a model must clear on DEV before the TEST doors will take it. */
export const DEV_BAR = 70

/** One question: in `name`, is the letter at `i` a vowel? (It sees the letters before i.) */
export interface Question { name: string; i: number }
export const questions = (names: string[]): Question[] => names.flatMap((n) => [...n].slice(1).map((_, k) => ({ name: n, i: k + 1 })))

/** The consonants a short study has seen often enough to learn "after this comes a vowel" (3+ times). */
export function oftenSeen(train: string[] = TRAIN): string[] {
  const n: Record<string, number> = {}
  for (const q of questions(train)) {
    const p = q.name[q.i - 1]
    if (!isVowel(p)) n[p] = (n[p] ?? 0) + 1
  }
  return Object.keys(n).filter((c) => n[c] >= 3).sort()
}
const rule = (q: Question): boolean => !isVowel(q.name[q.i - 1])
/** The memorised answer for a prefix seen in training (majority), or null if no training name starts so. */
function remembered(q: Question, train: string[]): boolean | null {
  const pre = q.name.slice(0, q.i)
  const hits = train.filter((n) => n.length > q.i && n.startsWith(pre))
  return hits.length ? hits.filter((n) => isVowel(n[q.i])).length * 2 >= hits.length : null
}
/** The training name a memoriser recites for a name it never saw: the first one with the same first letter. */
export const recited = (name: string, train: string[] = TRAIN): string | undefined => train.find((n) => n[0] === name[0])

/** What a model of this setting, trained on `train`, answers (true = vowel next). */
export function answer(m: Setting, q: Question, train: string[] = TRAIN): boolean {
  if (m.cap === 'small') {
    // no neurons: the same answer every time, the commonest one in training (studying longer changes nothing)
    const all = questions(train).map((x) => isVowel(x.name[x.i]))
    return all.filter(Boolean).length * 2 > all.length
  }
  if (m.cap === 'medium') {
    if (m.study === 'long') return rule(q)
    // a short study: it has only learned the rule after the consonants it saw most
    return rule(q) && oftenSeen(train).includes(q.name[q.i - 1])
  }
  if (m.study === 'short') {
    // a huge model stopped early: it has the rule, but it already recites the start of names it knows
    if (q.i > 2) return rule(q)
    const r = remembered(q, train)
    if (r !== null) return r
    const n = recited(q.name, train)
    return n ? isVowel(n[q.i] ?? 'a') : rule(q)
  }
  // huge, long: it has memorised every training name, letter by letter
  const r = remembered(q, train)
  if (r !== null) return r
  // never seen this one: it recites the remembered name with the same first letter (or its first)
  const n = recited(q.name, train) ?? train[0]
  return isVowel(n[q.i] ?? 'a')
}

export function score(m: Setting, names: string[], train: string[] = TRAIN): { right: number; total: number; pct: number } {
  const qs = questions(names)
  const right = qs.filter((q) => answer(m, q, train) === isVowel(q.name[q.i])).length
  return { right, total: qs.length, pct: Math.round((100 * right) / qs.length) }
}

/** Why a model fails (or passes) DEV, from its two numbers alone - what the player is meant to read. */
export type Verdict = 'pass' | 'overfit' | 'underfit'
export function verdict(train: number, dev: number): Verdict {
  if (dev >= DEV_BAR) return 'pass'
  return train - dev >= 15 ? 'overfit' : 'underfit'
}

/** A short trace for the boards: the first `n` questions with the model's answer and the truth. */
export function trace(m: Setting, names: string[], n = 6): Array<{ seen: string; next: string; said: boolean; right: boolean }> {
  return questions(names).slice(0, n).map((q) => {
    const said = answer(m, q)
    return { seen: q.name.slice(0, q.i).toUpperCase(), next: q.name[q.i].toUpperCase(), said, right: said === isVowel(q.name[q.i]) }
  })
}
