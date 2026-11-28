// The Bigram Gym's language model, as plain data (no engine imports, so the
// content tests can check the puzzles are solvable and fair).
//
// A real bigram table: counted from the ~200 common first names below, with '.'
// marking the start and end of a name (makemore's trick). The "surprise" of a step
// a → b is -log2 P(b | a), rounded to whole bits (min 1): common pairs like "an",
// "el", "la" cost 2-3 bits, rare ones 5-7, and pairs never seen in the data ("qz")
// have no cost at all, they are impossible - until you smooth.
//
// The letter grids mirror tools/maps/menlo.py (TABLE / SMOOTH / DICE).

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

/** counts[a][b] = how often b follows a ('.' = start / end of a name). */
export const COUNTS: Record<string, Record<string, number>> = (() => {
  const c: Record<string, Record<string, number>> = {}
  for (const a of ALPHABET) {
    c[a] = {}
    for (const b of ALPHABET) c[a][b] = 0
  }
  for (const n of NAMES) {
    const s = `.${n}.`
    for (let i = 0; i + 1 < s.length; i++) c[s[i]][s[i + 1]]++
  }
  return c
})()

const rowTotal = (a: string): number => Object.values(COUNTS[a]).reduce((x, y) => x + y, 0)

/** P(b | a), raw counts or add-one smoothed (every pair gets one imaginary sighting). */
export function prob(a: string, b: string, smooth = false): number {
  a = a.toLowerCase()
  b = b.toLowerCase()
  const c = COUNTS[a]?.[b] ?? 0
  return smooth ? (c + 1) / (rowTotal(a) + ALPHABET.length) : c / Math.max(1, rowTotal(a))
}

/** Surprise in whole bits for the step a → b; null = never seen (impossible without smoothing). */
export function surprise(a: string, b: string, smooth = false): number | null {
  const p = prob(a, b, smooth)
  if (p <= 0) return null
  return Math.max(1, Math.round(-Math.log2(p)))
}

/** Sample the letter after `a` from the table (r in [0,1)). */
export function sampleNext(a: string, r: number): string {
  const row = COUNTS[a.toLowerCase()]
  let t = r * rowTotal(a.toLowerCase())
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

// ---------------------------------------------------------------- the rooms
export interface GridDef {
  /** Rows of glyphs, '#' = rope. Start '.' is the west end of the middle row, end '.' the east end. */
  rows: string[]
  /** Map tile of rows[0][0]. */
  ox: number
  oy: number
  budget: number
  smooth: 'never' | 'lever'
}

export const GRIDS: Record<'table' | 'smooth', GridDef> = {
  table: { rows: ['#MARIE#', '#VIANN#', '.ELZNA.', '#JLIAH#', '#OSCAR#'], ox: 4, oy: 4, budget: 22, smooth: 'never' },
  smooth: { rows: ['#JMWEL#', '#LAKAN#', '.ELQUA.', '#LIFIN#', '#ANPHY#'], ox: 4, oy: 4, budget: 26, smooth: 'lever' },
}

export const DICE_ROWS = ['.ABCDEFGH', 'IJKLMNOPQ', 'RSTUVWXYZ']
export const DICE_ORIGIN = { x: 3, y: 5 }

/** Glyph at map tile (x, y) of a grid, or null (rope / outside). */
export function glyphAt(g: GridDef, x: number, y: number): string | null {
  const ch = g.rows[y - g.oy]?.[x - g.ox]
  return ch && ch !== '#' ? ch : null
}

export function startTile(g: GridDef): { x: number; y: number } {
  return { x: g.ox, y: g.oy + 2 }
}

export function endTile(g: GridDef): { x: number; y: number } {
  return { x: g.ox + g.rows[0].length - 1, y: g.oy + 2 }
}

/** Cost of stepping from the tile holding `from` onto (x, y) holding `to` ('.' end tile = end of name). */
export function stepCost(from: string, to: string, smooth: boolean): number | null {
  return surprise(from, to, smooth)
}

/** Cheapest spelled path start → end (Dijkstra; tiles may repeat). Returns [cost, word] or null. */
export function cheapestPath(g: GridDef, smooth: boolean): [number, string] | null {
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
      const k = stepCost(from, to, smooth)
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
