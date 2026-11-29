// The Bigram Gym's language models, as plain data (no engine imports, so the content tests
// can check the puzzles are solvable and fair). Three tables, one per room:
//
//  SCROLL  room 1: ten short names over five letters ('.', A, E, L, N). The player counts the
//          first three by walking the pairs on the floor; the scoreboard counts the rest.
//  BOOK    rooms 2 and 3: Shannon's book of ~200 common first names (makemore's trick: '.'
//          marks the start and the end of a name).
//  DATA    room 3: the BOOK plus a second scroll of names from around the world.
//
// The "surprise" of a step a → b is -log2 P(b | a) in whole bits (0 for a certain pair):
// common pairs cost 1-3 bits, rare ones 5-7, and pairs never seen have no cost at all, they
// are impossible - until you smooth (add one imaginary sighting to every pair) or add data.
// The sum of the surprises over a name is the model's loss on it (negative log likelihood).
//
// The letter grids mirror tools/maps/menlo.py (PATH / JUDGE / DICE).

export type Table = Record<string, Record<string, number>>

export const NAMES: string[] = [
  'emma,olivia,ava,sophia,isabella,mia,amelia,harper,evelyn,abigail,emily,ella,elizabeth,camila,luna,sofia',
  'avery,mila,aria,scarlett,penelope,layla,chloe,victoria,madison,eleanor,grace,nora,riley,zoey,hannah,hazel',
  'lily,ellie,violet,lillian,zoe,stella,aurora,natalie,emilia,everly,leah,aubrey,willow,addison,lucy,audrey',
  'bella,nova,brooklyn,paisley,savannah,claire,skylar,isla,genesis,naomi,elena,caroline,eliana,anna,maya',
  'valentina,ruby,kennedy,ivy,ariana,aaliyah,cora,madelyn,alice,kinsley,hailey,gabriella,allison,gianna,serenity',
  'samantha,sarah,autumn,quinn,eva,piper,sophie,sadie,delilah,josephine,nevaeh,adeline,arya,emery,lydia,clara',
  'vivian,madeline,peyton,julia,rylee,brielle,reagan,natalia,jade,athena,maria,leilani,everleigh,liliana',
  'melanie,mackenzie,hadley,raelynn,kaylee,rose,arianna,isabelle,liam,noah,oliver,elijah,william,james,benjamin',
  'lucas,henry,alexander,mason,michael,ethan,daniel,jacob,logan,jackson,levi,sebastian,mateo,jack,owen,theodore',
  'aiden,samuel,joseph,john,david,wyatt,matthew,luke,asher,carter,julian,grayson,leo,jayden,gabriel,isaac',
  'lincoln,anthony,hudson,dylan,ezra,thomas,charles,christopher,jaxon,maverick,josiah,isaiah,andrew,elias',
  'joshua,nathan,caleb,ryan,adrian,miles,eli,nolan,christian,aaron,cameron,ezekiel,colton,luca,landon,hunter',
  'jonathan,santiago,axel,easton,cooper,jeremiah,angel,roman,connor,jameson,robert,greyson,jordan,ian,carson',
  'jaxson,leonardo,nicholas,dominic,austin,everett,brooks,xavier,kai,jose,parker,adam,jace,wesley,kayden',
  'silas',
].join(',').split(',')

export const ALPHABET = '.abcdefghijklmnopqrstuvwxyz'

/** Count every pair (with '.' as the start and end of each name). */
export function countNames(names: string[], base?: Table): Table {
  const c: Table = {}
  for (const a of ALPHABET) {
    c[a] = {}
    for (const b of ALPHABET) c[a][b] = base?.[a]?.[b] ?? 0
  }
  for (const n of names) {
    const s = `.${n}.`
    for (let i = 0; i + 1 < s.length; i++) c[s[i]][s[i + 1]]++
  }
  return c
}

/** counts[a][b] = how often b follows a in the book ('.' = start / end of a name). */
export const COUNTS: Table = countNames(NAMES)
export const BOOK = COUNTS

export const rowTotal = (a: string, t: Table = BOOK): number => Object.values(t[a.toLowerCase()] ?? {}).reduce((x, y) => x + y, 0)

/** P(b | a), raw counts or add-one smoothed (every pair gets one imaginary sighting). */
export function prob(a: string, b: string, smooth = false, t: Table = BOOK): number {
  a = a.toLowerCase()
  b = b.toLowerCase()
  const c = t[a]?.[b] ?? 0
  return smooth ? (c + 1) / (rowTotal(a, t) + ALPHABET.length) : c / Math.max(1, rowTotal(a, t))
}

/** Surprise in exact bits (-log2 P); null = never seen. */
export function bits(a: string, b: string, smooth = false, t: Table = BOOK): number | null {
  const p = prob(a, b, smooth, t)
  return p <= 0 ? null : -Math.log2(p)
}

/** Surprise in whole bits for the step a → b (0 = certain); null = never seen (impossible without smoothing). */
export function surprise(a: string, b: string, smooth = false, t: Table = BOOK): number | null {
  const x = bits(a, b, smooth, t)
  return x === null ? null : Math.max(0, Math.round(x))
}

/** The loss of a whole name: summed exact surprise over its pairs, '.' to '.'. null = infinite (an unseen pair). */
export function wordLoss(w: string, smooth = false, t: Table = BOOK): number | null {
  const s = `.${w.toLowerCase()}.`
  let tot = 0
  for (let i = 0; i + 1 < s.length; i++) {
    const x = bits(s[i], s[i + 1], smooth, t)
    if (x === null) return null
    tot += x
  }
  return tot
}

/** First pair of `w` the table has never seen ('.' marks the ends), or null. */
export function unseenPair(w: string, t: Table = BOOK): string | null {
  const s = `.${w.toLowerCase()}.`
  for (let i = 0; i + 1 < s.length; i++) if (!(t[s[i]]?.[s[i + 1]] ?? 0)) return s[i] + s[i + 1]
  return null
}

/** Sample the letter after `a` from the book (r in [0,1)). */
export function sampleNext(a: string, r: number): string {
  const row = BOOK[a.toLowerCase()]
  let t = r * rowTotal(a)
  for (const b of ALPHABET) {
    t -= row[b]
    if (t < 0) return b
  }
  return '.'
}

/** A whole sampled name (lower case, no dots), capped at `max` letters. */
export function sampleName(rnd: () => number, max = 12): string {
  let a = '.'
  let w = ''
  for (;;) {
    const b = sampleNext(a, rnd())
    if (b === '.' || w.length >= max) return w
    w += b
    a = b
  }
}

export function capitalise(w: string): string {
  return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w
}

export function isTrainingName(w: string): boolean {
  return NAMES.includes(w.toLowerCase())
}

// ================================================================ room 1: the tally
/** The scroll on room 1's wall. The first HAND_COUNTED are counted by the player's feet. */
export const SCROLL = ['anna', 'ella', 'lena', 'elena', 'ellen', 'alan', 'nell', 'anne', 'lana', 'elle']
export const HAND_COUNTED = 3
/** The tally floor: row = the letter you are on, column = the letter that comes next. */
export const TALLY_ROWS = '.aeln'
export const TALLY_COLS = 'aeln.'
export const TALLY_ORIGIN = { x: 3, y: 4 } // map tile of cell (row '.', column 'a')
/** The gate's question: what usually comes after this letter? */
export const PREDICT_ROW = 'e'

/** The tally after the first `n` scroll names, plus `step` pairs of the next one. */
export function scrollTable(n = SCROLL.length, step = 0): Table {
  const t = countNames(SCROLL.slice(0, n))
  const next = SCROLL[n]
  if (next && step > 0) {
    const s = `.${next}.`
    for (let i = 0; i < Math.min(step, s.length - 1); i++) t[s[i]][s[i + 1]]++
  }
  return t
}
export const SCROLL_TABLE = scrollTable()

/** The pairs of scroll name `i` in walking order ('.a', 'an', 'nn', 'na', 'a.'). */
export function scrollPairs(i: number): string[] {
  const s = `.${SCROLL[i]}.`
  return Array.from({ length: s.length - 1 }, (_, k) => s[k] + s[k + 1])
}

/** Map tile of the tally cell for pair `ab`. */
export function tallyCell(pair: string): { x: number; y: number } {
  return { x: TALLY_ORIGIN.x + TALLY_COLS.indexOf(pair[1]), y: TALLY_ORIGIN.y + TALLY_ROWS.indexOf(pair[0]) }
}

/** The pair a tally cell stands for, or null. */
export function tallyPairAt(x: number, y: number): string | null {
  const r = TALLY_ROWS[y - TALLY_ORIGIN.y]
  const c = TALLY_COLS[x - TALLY_ORIGIN.x]
  return r && c && y >= TALLY_ORIGIN.y && x >= TALLY_ORIGIN.x ? r + c : null
}

/** The most common next letter after `a` in a table restricted to the tally's columns. */
export function favourite(a: string, t: Table = SCROLL_TABLE): string {
  return [...TALLY_COLS].reduce((best, b) => (t[a][b] > t[a][best] ? b : best), TALLY_COLS[0])
}

// ================================================================ room 2: the dice
export type Temp = 'cold' | 'warm' | 'hot'
export const TEMPS: Temp[] = ['cold', 'warm', 'hot']
/** HOT: every count gets +1 (so anything can happen), then the odds are flattened by T = 3. */
const HOT_T = 3

/** The odds of each next letter after `a` at a temperature, most likely first. */
export function odds(a: string, temp: Temp): Array<{ ch: string; p: number }> {
  const row = BOOK[a.toLowerCase()]
  let w: Array<{ ch: string; p: number }>
  if (temp === 'cold') {
    const best = [...ALPHABET].reduce((x, y) => (row[y] > row[x] ? y : x), ALPHABET[0])
    w = [...ALPHABET].map((ch) => ({ ch, p: ch === best ? 1 : 0 }))
  } else if (temp === 'warm') {
    w = [...ALPHABET].map((ch) => ({ ch, p: row[ch] }))
  } else {
    w = [...ALPHABET].map((ch) => ({ ch, p: Math.pow(row[ch] + 1, 1 / HOT_T) }))
  }
  const tot = w.reduce((x, y) => x + y.p, 0)
  return w.map((e) => ({ ch: e.ch, p: e.p / tot })).sort((x, y) => y.p - x.p || ALPHABET.indexOf(x.ch) - ALPHABET.indexOf(y.ch))
}

export function sampleNextT(a: string, temp: Temp, r: number): string {
  const o = odds(a, temp)
  let t = r
  for (const e of o) {
    t -= e.p
    if (t < 0) return e.ch
  }
  return o[0].ch
}

export const DICE_CAP = 10

export function sampleNameT(rnd: () => number, temp: Temp): { word: string; capped: boolean } {
  let a = '.'
  let w = ''
  for (;;) {
    const b = sampleNextT(a, temp, rnd())
    if (b === '.') return { word: w, capped: false }
    w += b
    a = b
    if (w.length >= DICE_CAP) return { word: w, capped: true }
  }
}

export type Order = 'boring' | 'plausible' | 'wild'
export const ORDERS: Order[] = ['boring', 'plausible', 'wild']

/**
 * What the Name Clerk makes of a roll. BORING: the same name as the roll before (the die
 * was predictable). PLAUSIBLE: 3-8 letters, every pair seen in the book, but nobody in the
 * book has it. WILD: it uses a pair nobody in the book ever wrote.
 */
export function judgeRoll(word: string, capped: boolean, previous: string): { fills: Order | null; why: string } {
  const w = word.toLowerCase()
  if (!w) return { fills: null, why: 'empty' }
  const zero = unseenPair(w)
  if (zero && zero[1] !== '.') return { fills: 'wild', why: 'unseen' }
  if (zero && !capped) return { fills: 'wild', why: 'unseen' }
  if (previous && w === previous.toLowerCase()) return { fills: 'boring', why: 'same' }
  if (capped) return { fills: null, why: 'capped' }
  if (isTrainingName(w)) return { fills: null, why: 'copied' }
  if (w.length < 3) return { fills: null, why: 'short' }
  if (w.length > 8) return { fills: null, why: 'long' }
  return { fills: 'plausible', why: 'new' }
}

export const DICE_ROWS = ['.ABCDEFGH', 'IJKLMNOPQ', 'RSTUVWXYZ']
export const DICE_ORIGIN = { x: 3, y: 5 }

// ================================================================ room 3: the judge
/** The second scroll: names from around the world that the book never had. */
export const DATA_NAMES = ['kwasi', 'kofi', 'kwabena', 'ama', 'ngozi', 'aoife', 'bjorn', 'yusuf']
export const DATA_TABLE = countNames(DATA_NAMES, BOOK)
/** The visitor the judge cannot score (K→W was never seen in the book). */
export const VISITOR = 'kwame'

/** The table a room uses: room 1 the scroll, room 3 the book (plus the second scroll once it is read). */
export function modelTable(room: 'path' | 'judge', data = false): Table {
  return room === 'path' ? SCROLL_TABLE : data ? DATA_TABLE : BOOK
}

// ================================================================ letter grids (rooms 1 and 3)
export interface GridDef {
  /** Rows of glyphs, '#' = rope. Start '.' is the west end of the middle row, end '.' the east end. */
  rows: string[]
  /** Map tile of rows[0][0]. */
  ox: number
  oy: number
  budget: number
}

export const GRIDS: Record<'path' | 'judge', GridDef> = {
  // room 1: costs from the scroll's ten names. ELENANA costs 10 of 11; E-A is never seen.
  path: { rows: ['#LENAN#', '.EAELA.', '#LANNE#'], ox: 10, oy: 6, budget: 11 },
  // room 3: every K pair is unseen in the book. Smoothing: only KNAMENA fits (29 of 29);
  // the second scroll: KWAMENA, 25 of 29; both: 28.
  judge: { rows: ['#TVWSH#', '#WAMEN#', '.KNHQA.', '#GGZNR#', '#AFIRG#'], ox: 4, oy: 3, budget: 29 },
}

/** Glyph at map tile (x, y) of a grid, or null (rope / outside). */
export function glyphAt(g: GridDef, x: number, y: number): string | null {
  const ch = g.rows[y - g.oy]?.[x - g.ox]
  return ch && ch !== '#' ? ch : null
}

export function startTile(g: GridDef): { x: number; y: number } {
  return { x: g.ox, y: g.oy + Math.floor(g.rows.length / 2) }
}

export function endTile(g: GridDef): { x: number; y: number } {
  return { x: g.ox + g.rows[0].length - 1, y: g.oy + Math.floor(g.rows.length / 2) }
}

/** Cost of stepping from a tile holding `from` onto one holding `to` ('.' end tile = end of name). */
export function stepCost(from: string, to: string, smooth: boolean, t: Table = BOOK): number | null {
  return surprise(from, to, smooth, t)
}

/** Cheapest spelled path start → end (Dijkstra; tiles may repeat). Returns [cost, word] or null. */
export function cheapestPath(g: GridDef, smooth: boolean, t: Table = BOOK): [number, string] | null {
  const s = startTile(g)
  const e = endTile(g)
  const key = (x: number, y: number) => `${x},${y}`
  const dist = new Map<string, number>([[key(s.x, s.y), 0]])
  const word = new Map<string, string>([[key(s.x, s.y), '']])
  const open: Array<{ x: number; y: number; c: number }> = [{ ...s, c: 0 }]
  while (open.length) {
    open.sort((a, b) => a.c - b.c)
    const cur = open.shift()!
    if (cur.c > (dist.get(key(cur.x, cur.y)) ?? Infinity)) continue
    if (cur.x === e.x && cur.y === e.y) return [cur.c, word.get(key(cur.x, cur.y))!]
    const from = glyphAt(g, cur.x, cur.y)!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx
      const ny = cur.y + dy
      const to = glyphAt(g, nx, ny)
      if (!to || (nx === s.x && ny === s.y)) continue
      const k = stepCost(from, to, smooth, t)
      if (k === null) continue
      const c = cur.c + k
      if (c < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), c)
        word.set(key(nx, ny), word.get(key(cur.x, cur.y))! + to)
        open.push({ x: nx, y: ny, c })
      }
    }
  }
  return null
}

/** Every simple path start → end (no tile twice) costing at most `budget`: [cost, word][]. */
export function pathsWithin(g: GridDef, smooth: boolean, t: Table, budget: number): Array<[number, string]> {
  const s = startTile(g)
  const e = endTile(g)
  const out: Array<[number, string]> = []
  const seen = new Set<string>([`${s.x},${s.y}`])
  const walk = (x: number, y: number, c: number, w: string) => {
    if (c > budget) return
    if (x === e.x && y === e.y) {
      out.push([c, w])
      return
    }
    const from = glyphAt(g, x, y)!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx
      const ny = y + dy
      const to = glyphAt(g, nx, ny)
      const k = `${nx},${ny}`
      if (!to || seen.has(k)) continue
      const step = stepCost(from, to, smooth, t)
      if (step === null) continue
      seen.add(k)
      walk(nx, ny, c + step, w + to)
      seen.delete(k)
    }
  }
  walk(s.x, s.y, 0, '')
  return out.sort((a, b) => a[0] - b[0])
}
