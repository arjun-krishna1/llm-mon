// The Embedding Gym's models, as plain data (no engine imports, so content tests can check that
// every room is solvable, that the wrong moves really are wrong, and that the numbers the rooms
// show are computed, not typed in). gym3.ts draws them; tools/maps/paloalto.py lays out the floors.
//
// One small world runs through all three rooms: eight tokens.
//   vowels      A O U I      consonants  B H P      the dot  .   (start / end of a word)
//
//  Room 1, THE EMBEDDING HALL: the wall shows which letters fit which slot (B_T: BAT BOT BUT BIT;
//    _AT: BAT HAT PAT ...). Tokens that fit the same slots are alike. The player pushes the seven
//    letter blocks so that alike tokens touch and different ones never do ("clusters"). I was only
//    ever seen once, in BIT. Placed among A O U it inherits their slots: H_T -> HIT, P_T -> PIT,
//    words the hall never showed. Meaning is position: similar things share neighbours.
//  Room 2, THE HIDDEN LAYER: the same tokens at fixed spots on a map of the floor (vowels west,
//    consonants in the middle, the dot east, all on one band). Two neurons each draw a line and fire
//    on one side of it; the output lamp lights when BOTH fire. The TRAIN cards: after a consonant
//    comes a vowel (BAT, HOT, PUT); after a vowel or the dot, a consonant. Lighting exactly the
//    middle takes two lines: one neuron alone tops out at 7 of 8.
//  Room 3, TRAIN / DEV / TEST: a model guesses, letter by letter, whether a name's next letter is a
//    vowel. Three sizes: SMALL (no neurons: always the commonest answer), MEDIUM (the two neurons
//    from room 2: "after a consonant, a vowel"), HUGE (a neuron for every training name: it
//    memorises them). HUGE scores 100 on TRAIN and falls apart on DEV; only MEDIUM passes DEV.
//    TEST is opened once, at the end, for the honest score.

// ============================================================================ tokens
export type Kind = 'vowel' | 'consonant' | 'dot'
export const KIND: Record<string, Kind> = { A: 'vowel', O: 'vowel', U: 'vowel', I: 'vowel', B: 'consonant', H: 'consonant', P: 'consonant', '.': 'dot' }
export const kindName = (k: Kind): string => (k === 'dot' ? 'the dot' : k === 'vowel' ? 'a vowel' : 'a consonant')

// ============================================================================ room 1: the embedding hall
/** The wall board: each slot and the words the hall has seen in it. I appears only once (BIT). */
export const SLOTS: Array<{ slot: string; words: string[] }> = [
  { slot: 'B_T', words: ['BAT', 'BOT', 'BUT', 'BIT'] },
  { slot: 'H_T', words: ['HAT', 'HOT', 'HUT'] },
  { slot: 'P_T', words: ['PAT', 'POT', 'PUT'] },
  { slot: '_AT', words: ['BAT', 'HAT', 'PAT'] },
  { slot: '_OT', words: ['BOT', 'HOT', 'POT'] },
]
/** The seven letter blocks of room 1 (block ids are `tok_<letter>`). */
export const HALL_TOKENS = ['A', 'O', 'U', 'I', 'B', 'H', 'P']
/** The token the hall has seen only once. */
export const UNSEEN = 'I'

/** Which slots a token was seen in (from the board). */
export function slotsOf(tok: string): string[] {
  return SLOTS.filter((s) => s.words.some((w) => w[s.slot.indexOf('_')] === tok)).map((s) => s.slot)
}

/** Two tokens are alike when the board shows them in a slot together. */
export function alike(a: string, b: string): boolean {
  const sa = slotsOf(a)
  return slotsOf(b).some((s) => sa.includes(s))
}

export type Cell = { x: number; y: number }
export type TokenMood = 'happy' | 'clash' | 'alone'
export interface HallCheck {
  mood: Record<string, TokenMood>
  /** Each kind's blocks form one touching group. */
  grouped: boolean
  /** Every block touches only alike blocks, and at least one. */
  clean: boolean
  /** The unseen token's neighbours (letters). */
  unseenNear: string[]
  /** What the hall predicts for the unseen token from its neighbours. */
  predicted: Kind | null
  solved: boolean
}

const near4 = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1

/** Room 1's check: the context of each block is the blocks touching it. */
export function checkHall(pos: Record<string, Cell>): HallCheck {
  const toks = Object.keys(pos)
  const nb = (t: string) => toks.filter((u) => u !== t && near4(pos[t], pos[u]))
  const mood: Record<string, TokenMood> = {}
  for (const t of toks) {
    const n = nb(t)
    mood[t] = !n.length ? 'alone' : n.every((u) => KIND[u] === KIND[t]) ? 'happy' : 'clash'
  }
  // one touching group per kind
  let grouped = true
  for (const k of ['vowel', 'consonant'] as Kind[]) {
    const mine = toks.filter((t) => KIND[t] === k)
    if (!mine.length) continue
    const seen = new Set([mine[0]])
    const q = [mine[0]]
    while (q.length) {
      const t = q.pop()!
      for (const u of nb(t)) if (KIND[u] === k && !seen.has(u)) { seen.add(u); q.push(u) }
    }
    if (seen.size !== mine.length) grouped = false
  }
  const clean = toks.every((t) => mood[t] === 'happy')
  const unseenNear = pos[UNSEEN] ? nb(UNSEEN) : []
  const kinds = new Set(unseenNear.map((u) => KIND[u]))
  const predicted = kinds.size === 1 ? [...kinds][0] : null
  return { mood, grouped, clean, unseenNear, predicted, solved: clean && grouped && predicted === 'vowel' }
}

/** The words the hall predicts for the unseen token: every slot its neighbours fit that it was never seen in. */
export function predictions(near: string[], tok = UNSEEN): string[] {
  const seen = slotsOf(tok)
  const out: string[] = []
  for (const s of SLOTS) {
    if (seen.includes(s.slot)) continue
    const i = s.slot.indexOf('_')
    if (near.some((n) => s.words.some((w) => w[i] === n))) out.push(s.slot.replace('_', tok))
  }
  return out
}

// ============================================================================ room 2: the hidden layer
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

/** Room 2's starting neurons: untrained. */
export const LAYER_START: Neuron[] = [{ dir: 0, at: 2 }, { dir: 4, at: 3 }]

// ============================================================================ room 3: TRAIN / DEV / TEST
const VOWELS = new Set('aeiouy')
export const isVowel = (c: string): boolean => VOWELS.has(c.toLowerCase())

export const TRAIN = ['anna', 'bella', 'milo', 'hugo', 'otto', 'lena', 'rosa', 'kira', 'omar', 'noah', 'luna', 'ezra']
export const DEV = ['ella', 'amos', 'ivan', 'lisa', 'oleg', 'nina', 'emil', 'olaf', 'kofi', 'rhea']
export const TEST = ['emma', 'leo', 'zara', 'mila', 'ruben', 'ada', 'igor', 'nola']

export type Capacity = 'small' | 'medium' | 'huge'
export const CAPACITIES: Capacity[] = ['small', 'medium', 'huge']
export const CAPACITY_LABEL: Record<Capacity, string> = { small: 'SMALL', medium: 'MEDIUM', huge: 'HUGE' }
export const CAPACITY_NEURONS: Record<Capacity, string> = {
  small: 'no neurons at all',
  medium: 'two neurons, like the ones upstairs',
  huge: 'a neuron for every training name',
}
/** The bar a model must clear on DEV before the TEST wing will see it. */
export const DEV_BAR = 75

/** One question: in `name`, is the letter at `i` a vowel? (It sees the letters before i.) */
export interface Question { name: string; i: number }
export const questions = (names: string[]): Question[] => names.flatMap((n) => [...n].slice(1).map((_, k) => ({ name: n, i: k + 1 })))

/** What a model of this capacity, trained on `train`, answers (true = vowel next). */
export function answer(cap: Capacity, q: Question, train: string[] = TRAIN): boolean {
  if (cap === 'small') {
    // no neurons: the same answer every time, the commonest one in training
    const all = questions(train).map((x) => isVowel(x.name[x.i]))
    return all.filter(Boolean).length * 2 > all.length
  }
  if (cap === 'medium') return !isVowel(q.name[q.i - 1])
  // huge: it has memorised every training name, letter by letter
  const pre = q.name.slice(0, q.i)
  const hits = train.filter((n) => n.length > q.i && n.startsWith(pre))
  if (hits.length) return hits.filter((n) => isVowel(n[q.i])).length * 2 >= hits.length
  // never seen this one: it recites the remembered name with the same first letter (or its first)
  const r = train.find((n) => n[0] === q.name[0]) ?? train[0]
  return isVowel(r[q.i] ?? 'a')
}

export function score(cap: Capacity, names: string[], train: string[] = TRAIN): { right: number; total: number; pct: number } {
  const qs = questions(names)
  const right = qs.filter((q) => answer(cap, q, train) === isVowel(q.name[q.i])).length
  return { right, total: qs.length, pct: Math.round((100 * right) / qs.length) }
}

/** A short trace for the boards: the first `n` questions with the model's answer and the truth. */
export function trace(cap: Capacity, names: string[], n = 6): Array<{ seen: string; next: string; said: boolean; right: boolean }> {
  return questions(names).slice(0, n).map((q) => {
    const said = answer(cap, q)
    return { seen: q.name.slice(0, q.i).toUpperCase(), next: q.name[q.i].toUpperCase(), said, right: said === isVowel(q.name[q.i]) }
  })
}
