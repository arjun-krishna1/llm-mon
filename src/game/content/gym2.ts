// Gym 2 - the Bigram Gym, Menlo Park (STORY_BIBLE §5). Leader Shannon, a tribute.
//
// HOW THIS GYM TEACHES (makemore part 1: count, normalise, sample, score)
//
//  Room 1 "the count" (gym2_table) - COUNTING, then PROBABILITY, then SURPRISE.
//    The floor is a 5x5 table: row = the letter you are on, column = the letter that comes
//    next ('.' = start / end of a name). The player spells ANNA, ELLA and LENA on it pair by
//    pair (.A, AN, NN, NA, A.) and every step drops a count on that square; the scoreboard
//    counts the other seven names on the scroll. Gate 1 asks "what usually comes after E?":
//    stand on the square with the most counts in row E (E then L, 5 of 10 = 50%). Then walk a
//    name on the brass letters from '.' to '.' under 11 bits of surprise, every step priced by
//    the counts just made (50% = 1 bit, 25% = 2, 12% = 3, never seen = impossible). The chip
//    on the tile you face shows its price. ELENANA costs 10; the straight line has E then A,
//    which no name on the scroll has.
//  Room 2 "the dice" (gym2_dice) - SAMPLING and TEMPERATURE.
//    Standing on any letter shows the odds of the next letter as bars. The die rolls a name
//    by those odds and the player rides it across the floor. The TEMPERATURE dial: COLD always
//    takes the favourite (the table's favourite name is just "A", every time), WARM rolls by
//    the real counts (almost-names), HOT flattens the odds and lets unseen pairs in (soup).
//    The Name Clerk wants three names: BORING (the same name twice in a row), PLAUSIBLE (3-8
//    letters, every pair seen, but nobody in the book has it) and WILD (a pair nobody wrote).
//    Each needs a different dial setting. The wall of names keeps every roll.
//  Room 3 "the judge" (gym2_smooth) - LIKELIHOOD, ZERO COUNTS, SMOOTHING vs DATA.
//    The Judge scores names by total surprise: the loss. Its board shows KWAME (a real name)
//    and ELLA under the current model. Every pair after K is unseen in the book, so every
//    route is a pit (infinite loss). Two fixes, both shown on the board: the SMOOTHING lever
//    (every pair +1: no pits, KWAME 25 bits, but ELLA dearer; only KNAMENA fits, 29 of 29)
//    or the second scroll (eight real names from around the world, walked one plate at a
//    time: K then W is seen at last, KWAMENA costs 25 of 29). Smoothing is a patch, data is
//    the cure. Once open, an optional timed run for the lowest total surprise.
//  Leader Shannon - the arena rule `bigram_table` IS a bigram over the player's moves: it
//    counts which move you used after which, samples a guess from the row of your last move,
//    and braces (your move x2/3) or is caught out (x4/3). The table in the corner shows the
//    row's counts and odds. Repeat yourself and it guesses you; mix it up and its odds stay
//    flat. The trainers (Edith, Ed, Ada) use the same rule, so the player meets it three times.
//
// Rooms 1-3 rebuild their puzzle objects on every entry (puzzleReset: enter); progress lives in
// flags (FLAGS.md), and a player who loads a save standing on a letter path is put back at the
// room's start pad (the run's budget does not survive a reload).

import type Phaser from 'phaser'
import { PxText, measure } from '../ui/text'
import { DEPTH, FONT } from '../config'
import { params } from '../params'
import { rng } from '../rng'
import type { MapObject } from '../world/TiledMap'
import { def, line, say, text, walkTo, type S } from './util'
import {
  BOOK, DATA_NAMES, DICE_CAP, DICE_ORIGIN, DICE_ROWS, GRIDS, HAND_COUNTED, ORDERS, PREDICT_ROW, SCROLL, SCROLL_TABLE, TALLY_COLS, TALLY_ORIGIN,
  TALLY_ROWS, TEMPS, VISITOR, capitalise, rowTotal, tallyPairAt, cheapestPath, countNames, endTile, favourite, glyphAt, isTrainingName, judgeRoll, odds,
  sampleNextT, scrollPairs, scrollTable, startTile, surprise, tallyCell, unseenPair, wordLoss,
  type GridDef, type Order, type Table, type Temp,
} from './bigrams'
import { leaderRematch } from './postgame'

const GUIDE = 'Gym Guide'
const SHANNON = 'Shannon'
export const GYM2_FLAGS = { table: 'gym2_table', dice: 'gym2_dice', smooth: 'gym2_smooth', lost: 'gym2_shannon_lost' } as const
const F = {
  countNames: 'gym2_count_names', countStep: 'gym2_count_step', counted: 'gym2_counted', predicted: 'gym2_predicted',
  temp: 'gym2_temp', orders: 'gym2_orders', lastRoll: 'gym2_last_roll', names: 'gym2_names', data: 'gym2_data',
  trialPrize: 'gym2_trial_prize',
} as const

// ============================================================================ drawing layers
// Everything a room draws lives in one layer, destroyed when the player leaves the map.
type Thing = { destroy(): void }
interface Layer { map: string; groups: Map<string, Thing[]>; tick?: () => void }
let layer: Layer | null = null
let hooked: Phaser.Scene | null = null

const ow = (s: S): Phaser.Scene => s.game.scene.getScene('Overworld')
const uiScene = (s: S): Phaser.Scene => s.game.scene.getScene('UI')

function clearLayer(): void {
  if (!layer) return
  for (const g of layer.groups.values()) for (const t of g) t.destroy()
  layer = null
}

function getLayer(s: S): Layer {
  const sc = ow(s)
  if (hooked !== sc) {
    hooked = sc
    sc.events.on('update', () => {
      if (!layer) return
      if (s.state.map !== layer.map) clearLayer()
      else layer.tick?.()
    })
    sc.events.once('shutdown', () => {
      clearLayer()
      hooked = null
    })
  }
  if (!layer || layer.map !== s.state.map) {
    clearLayer()
    layer = { map: s.state.map, groups: new Map() }
  }
  return layer
}

/** Replace one named group of drawn things. */
function group(s: S, name: string): Thing[] {
  const L = getLayer(s)
  for (const t of L.groups.get(name) ?? []) t.destroy()
  const g: Thing[] = []
  L.groups.set(name, g)
  return g
}

function wtext(s: S, g: Thing[], x: number, y: number, str: string, o: { font?: string; color?: number; depth?: number; shadow?: number; center?: boolean; hud?: boolean } = {}): PxText {
  const sc = o.hud ? uiScene(s) : ow(s)
  const font = (o.font ?? FONT.mini) as typeof FONT.mini
  const t = new PxText(sc, 0, 0, str, { font, color: o.color ?? 0xfcfaf0, shadowColor: o.shadow ?? 0x20222e, shadow: o.shadow === undefined ? 'none' : font === FONT.mini ? 'drop' : 'full' })
  t.setDepth(o.depth ?? (o.hud ? 790 : DEPTH.shadow - 3))
  if (o.hud) t.setScrollFactor(0)
  t.setPosition(o.center ? x - Math.ceil(measure(sc, font, str) / 2) : x, y)
  g.push(t)
  return t
}

function gfx(s: S, g: Thing[], o: { depth?: number; hud?: boolean } = {}): Phaser.GameObjects.Graphics {
  const sc = o.hud ? uiScene(s) : ow(s)
  const gr = sc.add.graphics().setDepth(o.depth ?? (o.hud ? 789 : DEPTH.shadow - 4))
  if (o.hud) gr.setScrollFactor(0)
  g.push(gr)
  return gr
}

/** A dark word plate in the world (e.g. the word spelled so far), centred on (x, y). */
function plate(s: S, g: Thing[], x: number, y: number, str: string, color = 0xfcfaf0): void {
  if (!str) return
  const w = measure(ow(s), FONT.dialog, str)
  const gr = gfx(s, g, { depth: DEPTH.over + 4 })
  gr.fillStyle(0x20222e, 0.88)
  gr.fillRect(x - Math.ceil(w / 2) - 4, y - 1, w + 8, 15)
  wtext(s, g, x, y + 1, str, { font: FONT.dialog, color, depth: DEPTH.over + 5, shadow: 0x20222e, center: true })
}

/** A HUD panel (UI scene, under dialogs): dark box with dialog-font lines. */
function hudLines(s: S, name: string, lines: Array<{ t: string; c?: number }>, at: 'bottom-left' | 'top-right' = 'bottom-left'): void {
  const g = group(s, name)
  if (!lines.length) return
  const sc = uiScene(s)
  const w = Math.max(...lines.map((l) => measure(sc, FONT.dialog, l.t))) + 10
  const x = at === 'top-right' ? 240 - 4 - w : 4
  const y = at === 'top-right' ? 4 : 160 - 4 - (lines.length * 13 + 5)
  const gr = gfx(s, g, { hud: true })
  gr.fillStyle(0x20222e, 0.88)
  gr.fillRect(x, y, w, lines.length * 13 + 5)
  gr.fillStyle(0x6880b8)
  gr.fillRect(x, y + lines.length * 13 + 4, w, 1)
  lines.forEach((l, i) => wtext(s, g, x + 5, y + 3 + i * 13, l.t, { font: FONT.dialog, color: l.c ?? 0xfcfaf0, hud: true, shadow: 0x20222e }))
}

const COST = { cheap: 0x58c860, mid: 0xe8c040, dear: 0xf08848, never: 0xf04848 }
const costColor = (c: number | null) => (c === null ? COST.never : c <= 2 ? COST.cheap : c <= 4 ? COST.mid : COST.dear)
const pairName = (p: string) => `${p[0] === '.' ? 'start' : p[0].toUpperCase()} then ${p[1] === '.' ? 'end' : p[1].toUpperCase()}`
const bitsText = (b: number | null) => (b === null ? 'never seen' : `${b.toFixed(1)} bits`)

/** Old or mid-puzzle saves: a player standing on a solid tile, or on a letter path whose run did not survive the reload. */
async function putBackIfStranded(s: S, g: GridDef | null, solvedFlag: string, trial = false): Promise<void> {
  const p = s.pos('player')
  if (!p) return
  const map = (ow(s) as unknown as { map?: { tileAt(x: number, y: number): { solid?: boolean } } }).map
  const solid = !!map?.tileAt(p.x, p.y).solid
  const st = g ? startTile(g) : null
  const onPath = !!g && !!glyphAt(g, p.x, p.y) && !(st && p.x === st.x && p.y === st.y)
  if (solid || (onPath && (!s.flag(solvedFlag) || trial))) {
    if (onPath && !solid) await say(s, 'The tiles slide you back to the start.')
    await s.warp(s.state.map, 'start_front', 'right')
  }
}

// ============================================================================ chalkboards (set dressing)
/** Wipe a 3x2 chalkboard stamp at tile (tx, 0) and return its drawing area. */
function chalkboard(s: S, name: string, tx: number): { g: Thing[]; gr: Phaser.GameObjects.Graphics; x: number; y: number; w: number; h: number } {
  const g = group(s, name)
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x = tx * 16 + 3
  const y = 3
  const w = 3 * 16 - 6
  const h = 24
  gr.fillStyle(0x2c5a3c)
  gr.fillRect(x, y, w, h)
  return { g, gr, x, y, w, h }
}
const CHALK = 0xe8f0e0

/** The hall: Shannon's channel, SOURCE to DESTINATION with NOISE in the middle. */
function drawHallBoard(s: S): void {
  const b = chalkboard(s, 'chalk', 10)
  const d = { color: CHALK, depth: DEPTH.shadow - 1 }
  wtext(s, b.g, b.x + 2, b.y + 2, 'SOURCE', d)
  wtext(s, b.g, b.x + b.w - 2 - measure(ow(s), FONT.mini, 'DEST'), b.y + 2, 'DEST', d)
  b.gr.lineStyle(1, CHALK, 1)
  b.gr.lineBetween(b.x + 4, b.y + 11, b.x + b.w - 4, b.y + 11)
  b.gr.lineBetween(b.x + b.w - 7, b.y + 9, b.x + b.w - 4, b.y + 11)
  b.gr.lineBetween(b.x + b.w - 7, b.y + 13, b.x + b.w - 4, b.y + 11)
  for (let i = 0; i < 4; i++) b.gr.lineBetween(b.x + 14 + i * 4, b.y + 15 + (i % 2) * 2, b.x + 16 + i * 4, b.y + 17 - (i % 2) * 2)
  wtext(s, b.g, b.x + 13, b.y + 18, 'NOISE', { ...d, color: 0xf0c0a0 })
}

/** The leader's board: YOUR LAST move down the side, YOUR NEXT across the top, tally marks. */
function drawLeaderBoard(s: S): void {
  const b = chalkboard(s, 'chalk', 6)
  const d = { color: CHALK, depth: DEPTH.shadow - 1 }
  wtext(s, b.g, b.x + 2, b.y + 1, 'LAST', d)
  wtext(s, b.g, b.x + 22, b.y + 1, 'NEXT', d)
  b.gr.lineStyle(1, CHALK, 0.9)
  b.gr.lineBetween(b.x + 1, b.y + 8, b.x + b.w - 1, b.y + 8)
  b.gr.lineBetween(b.x + 19, b.y + 1, b.x + 19, b.y + b.h - 1)
  const marks = [[4, 1], [1, 3], [2, 2]]
  marks.forEach((row, r) => {
    const ry = b.y + 11 + r * 5
    b.gr.fillStyle(CHALK, 0.8)
    b.gr.fillRect(b.x + 4, ry + 1, 10, 1)
    row.forEach((n, c) => {
      for (let k = 0; k < n; k++) b.gr.fillRect(b.x + 22 + c * 10 + k * 2, ry - 1, 1, 4)
    })
  })
}

/** Room 2: the wall of names, in chalk. */
function drawWallBoard(s: S): void {
  const b = chalkboard(s, 'chalk', 6)
  const names = wallNames(s).slice(-4)
  if (!names.length) wtext(s, b.g, b.x + b.w / 2, b.y + 9, 'NAMES', { color: CHALK, center: true, depth: DEPTH.shadow - 1 })
  names.forEach((n, i) => wtext(s, b.g, b.x + 2, b.y + 1 + i * 6, n.toUpperCase().slice(0, 10), { color: isTrainingName(n) ? 0xf0e090 : CHALK, depth: DEPTH.shadow - 1 }))
}

def('gym2.early_hall', (s) => drawHallBoard(s))
def('gym2.early_leader', (s) => drawLeaderBoard(s))

// ============================================================================ room 1: the count
interface CountState { n: number; step: number; done: boolean }
function countState(s: S): CountState {
  const done = s.flag(F.counted) || s.flag(F.predicted) || s.flag(GYM2_FLAGS.table)
  return { n: Number(s.getFlag(F.countNames) ?? 0), step: Number(s.getFlag(F.countStep) ?? 0), done }
}
const tallyTable = (c: CountState): Table => (c.done ? SCROLL_TABLE : scrollTable(c.n, c.step))
const rowSum = (t: Table, a: string) => [...TALLY_COLS].reduce((x, b) => x + t[a][b], 0)
/** The pair the player must step on next while counting by hand. */
const nextPair = (c: CountState): string | null => (c.done || c.n >= HAND_COUNTED ? null : scrollPairs(c.n)[c.step] ?? null)

function drawScroll(s: S, c: CountState, current = -1): void {
  const g = group(s, 'scroll')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x0 = 2 * 16 + 1
  const w = 7 * 16 - 2
  gr.fillStyle(0xe8dcb0)
  gr.fillRect(x0, 15, w, 17)
  gr.fillStyle(0xb89c60)
  gr.fillRect(x0, 15, w, 1)
  gr.fillStyle(0x8a6a38)
  gr.fillRect(x0 - 2, 14, 2, 18)
  gr.fillRect(x0 + w, 14, 2, 18)
  const counted = c.done ? SCROLL.length : c.n
  const rows = [SCROLL.slice(0, 5), SCROLL.slice(5)]
  rows.forEach((names, r) => {
    const sc = ow(s)
    const total = names.reduce((a, n) => a + measure(sc, FONT.mini, n), 0) + (names.length - 1) * 5
    let x = x0 + Math.floor((w - total) / 2)
    names.forEach((n, i) => {
      const k = r * 5 + i
      const col = k === current || (!c.done && k === c.n && k < HAND_COUNTED) ? 0xc04020 : k < counted ? 0x2a7a3a : 0x5a4a30
      wtext(s, g, x, 17 + r * 7, n, { color: col, depth: DEPTH.shadow - 1 })
      x += measure(sc, FONT.mini, n) + 5
    })
  })
}

/** The floor table: a dark square per cell, warmer the more counts, the count on top. */
function drawTally(s: S, c: CountState, o: { pulse?: string | null; row?: string | null; hi?: string | null } = {}): void {
  const g = group(s, 'tally')
  const t = tallyTable(c)
  const gr = gfx(s, g)
  const max = Math.max(4, ...[...TALLY_ROWS].flatMap((a) => [...TALLY_COLS].map((b) => t[a][b])))
  for (const a of TALLY_ROWS) {
    for (const b of TALLY_COLS) {
      const { x, y } = tallyCell(a + b)
      const n = t[a][b]
      const px = x * 16
      const py = y * 16
      gr.fillStyle(0x163024, 0.7)
      gr.fillRect(px + 1, py + 1, 14, 14)
      if (n > 0) {
        gr.fillStyle(0xf0b030, 0.25 + 0.6 * (n / max))
        gr.fillRect(px + 2, py + 2, 12, 12)
      }
      const lit = o.hi === a + b
      if (lit || (o.row && o.row === a)) {
        gr.lineStyle(1, lit ? 0xfcfaf0 : 0xf8d838, 1)
        gr.strokeRect(px + 0.5, py + 0.5, 15, 15)
      }
      wtext(s, g, px + 8, py + 2, String(n), { font: FONT.dialog, color: n ? 0xfcfaf0 : 0x5a7a68, shadow: n ? 0x20222e : undefined, center: true, depth: DEPTH.shadow - 3 })
    }
  }
  // the pair to find: light its row header and column header (and, for the very first step, the square)
  const pulse = o.pulse
  if (pulse) {
    const cell = tallyCell(pulse)
    gr.lineStyle(2, 0xf8d838, 1)
    gr.strokeRect((TALLY_ORIGIN.x - 1) * 16 + 1, cell.y * 16 + 1, 14, 14)
    gr.strokeRect(cell.x * 16 + 1, (TALLY_ORIGIN.y - 1) * 16 + 1, 14, 14)
    if (c.n === 0 && c.step === 0) {
      gr.lineStyle(1, 0xf8d838, 1)
      gr.strokeRect(cell.x * 16 + 0.5, cell.y * 16 + 0.5, 15, 15)
    }
  }
}

function countHud(s: S, c: CountState): void {
  const p = nextPair(c)
  if (p) {
    hudLines(s, 'hud', [
      { t: `Count ${SCROLL[c.n].toUpperCase()} (${c.n + 1} of ${HAND_COUNTED})`, c: 0xf8d838 },
      { t: `Next pair: ${pairName(p)}` },
    ], 'top-right')
  } else if (!s.flag(F.predicted) && !s.flag(GYM2_FLAGS.table)) {
    hudLines(s, 'hud', [
      { t: `After ${PREDICT_ROW.toUpperCase()}, what comes most?`, c: 0xf8d838 },
      { t: `Stand on it in row ${PREDICT_ROW.toUpperCase()}.` },
    ], 'top-right')
  } else hudLines(s, 'hud', [])
}

function redrawCount(s: S, hi: string | null = null): void {
  const c = countState(s)
  drawScroll(s, c)
  const predicting = !nextPair(c) && !s.flag(F.predicted) && !s.flag(GYM2_FLAGS.table)
  drawTally(s, c, { pulse: nextPair(c), row: predicting ? PREDICT_ROW : null, hi })
  countHud(s, c)
}

/** A label over the table: what a square means, as a count and as odds. */
function cellLabel(s: S, pair: string, extra = ''): void {
  const g = group(s, 'label')
  const t = SCROLL_TABLE
  const n = t[pair[0]][pair[1]]
  const tot = rowSum(t, pair[0])
  plate(s, g, (TALLY_ORIGIN.x + 2.5) * 16, (TALLY_ORIGIN.y - 1) * 16 - 15, `${pairName(pair)}: ${n} of ${tot} (${Math.round((100 * n) / tot)}%)${extra}`)
}

def('gym2.early_table', (s) => {
  getLayer(s).tick = undefined
  redrawCount(s)
})

def('gym2.enter_table', async (s) => {
  redrawCount(s)
  roomEnter(s, 'path')
  await putBackIfStranded(s, GRIDS.path, GYM2_FLAGS.table)
  if (!s.flag('gym2_count_intro') && !countState(s).done) {
    s.setFlag('gym2_count_intro')
    await say(s, 'The floor is a table. Row: where you are.\nColumn: the letter that comes next.',
      'The dot means the start or the end of a name.\fSpell ANNA on it, pair by pair.\nFirst square: row “.”, column A.')
  }
})

def('gym2.tally', async (s) => {
  const t = s.ctx.trigger as MapObject | undefined
  if (!t) return
  const pair = String(t.props.pair)
  const c = countState(s)
  const want = nextPair(c)
  if (want) {
    if (pair !== want) {
      // just passing over: say what this square is, quietly
      cellLabel(s, pair, `. Need ${pairName(want)}`)
      return
    }
    group(s, 'label')
    s.sfx('counter_tick')
    const pairs = scrollPairs(c.n)
    if (c.step + 1 < pairs.length) {
      s.setFlag(F.countStep, c.step + 1)
      redrawCount(s, pair)
      return
    }
    // a whole name counted
    s.setFlag(F.countNames, c.n + 1)
    s.setFlag(F.countStep, 0)
    redrawCount(s, pair)
    s.sfx('stat_up')
    s.toast(`${SCROLL[c.n].toUpperCase()} COUNTED!`)
    if (c.n === 0) await say(s, 'Every step dropped one count on its square.\fNow ELLA. Start again in row “.”.')
    if (c.n + 1 >= HAND_COUNTED) await scoreboardCounts(s)
    return
  }
  // predicting, or just looking
  cellLabel(s, pair)
  if (s.flag(F.predicted) || s.flag(GYM2_FLAGS.table) || pair[0] !== PREDICT_ROW) return
  const fav = favourite(PREDICT_ROW)
  if (pair[1] === fav) {
    s.setFlag(F.predicted)
    s.sfx('gate_open')
    redrawCount(s, pair)
    s.puzzle.showCounter('surprise', 'SURPRISE', GRIDS.path.budget)
    const n = SCROLL_TABLE[PREDICT_ROW][fav]
    const tot = rowSum(SCROLL_TABLE, PREDICT_ROW)
    await say(s, `${n} of ${tot} times, E was followed by L.\fHalf the time! The gate opens.`,
      'Count, then divide by the row: that is how counts become odds.')
  } else {
    s.sfx('bump')
    cellLabel(s, pair, '. Not the most')
  }
})

/** The scoreboard counts the rest of the scroll, pair by pair, then poses the gate's question. */
async function scoreboardCounts(s: S): Promise<void> {
  await say(s, 'Your feet counted three names. The scoreboard counts the other seven!')
  s.sfx('elevator_ding')
  for (let n = HAND_COUNTED; n < SCROLL.length; n++) {
    const pairs = scrollPairs(n)
    for (let k = 1; k <= pairs.length; k++) {
      const c = { n, step: k, done: false }
      drawScroll(s, c, n)
      drawTally(s, c, { hi: pairs[k - 1] })
      s.sfx('counter_tick')
      if (!params.fast) await s.wait(70)
    }
  }
  s.setFlag(F.counted)
  redrawCount(s)
  await say(s, 'Ten names, all counted.',
    `Gate 1 asks: after ${PREDICT_ROW.toUpperCase()}, which letter comes most often?\fStand on your answer in row ${PREDICT_ROW.toUpperCase()}.`)
}

const SCROLL_A = SCROLL.slice(0, 5).map((n) => n.toUpperCase()).join(', ')
const SCROLL_B = SCROLL.slice(5).map((n) => n.toUpperCase()).join(', ')
def('gym2.scroll', (s) => say(s, 'THE SCROLL\n' + SCROLL_A + ',', SCROLL_B + '.', 'Ten names, five letters.\nSomebody has to count every pair.'))

def('gym2.table_plaque', (s) => {
  if (s.flag(F.predicted) || s.flag(GYM2_FLAGS.table)) {
    return say(s, 'THE COUNT\nPast the gate, each step costs bits.',
      'Half the time: 1 bit. A quarter: 2. An eighth: 3.\fA pair the scroll never had can’t be walked. Stay under 11.')
  }
  return say(s, 'THE COUNT\nRows: this letter. Columns: the next one.',
    'To count ANNA, step on “.” then A, A then N, N then N, N then A, and A then “.”.')
})

// ============================================================================ rooms 1 and 3: walking a name
type Walk = 'path' | 'judge'
const solvedFlag = (room: Walk) => (room === 'path' ? GYM2_FLAGS.table : GYM2_FLAGS.smooth)
const smoothingOn = (s: S, room: Walk) => room === 'judge' && !!s.puzzle.value('smoothing')
const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const FACING: Record<string, readonly [number, number]> = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] }

function dataRead(s: S): string[] {
  const mask = Number(s.getFlag(F.data) ?? 0)
  return DATA_NAMES.filter((_, i) => mask & (1 << i))
}
function tableFor(s: S, room: Walk): Table {
  if (room === 'path') return SCROLL_TABLE
  const read = dataRead(s)
  return read.length ? countNames(read, BOOK) : BOOK
}
const inTrial = (s: S) => !!s.puzzle.value('trial')
const walking = (s: S, room: Walk) => !s.flag(solvedFlag(room)) || inTrial(s)

/** Pit vars currently set in room 3 (cleared before new ones are set). */
let pits = new Set<string>()
function setPits(s: S, cells: Array<{ x: number; y: number }>): void {
  const next = new Set(cells.map((c) => `pit_${c.x}_${c.y}`))
  for (const k of pits) if (!next.has(k)) s.puzzle.setVar(k, false)
  for (const k of next) if (!pits.has(k)) s.puzzle.setVar(k, true)
  pits = next
}

function resetRun(s: S, room: Walk): void {
  s.puzzle.setCounter('surprise', 0)
  s.puzzle.setVar('word', '')
  s.puzzle.setVar('prev', '.')
  if (room === 'judge') setPits(s, [])
  group(s, 'chips')
  group(s, 'price')
}

/** The step costs around (x, y) standing on `from`: tints on the four neighbours, a big price chip on the faced one. */
function drawChips(s: S, g: GridDef, room: Walk, x: number, y: number, from: string, facing: string): number {
  const smooth = smoothingOn(s, room)
  const t = tableFor(s, room)
  const st = startTile(g)
  const en = endTile(g)
  const out = group(s, 'chips')
  const gr = gfx(s, out)
  const pitCells: Array<{ x: number; y: number }> = []
  let ways = 0
  let faced = false
  const f = FACING[facing] ?? [1, 0]
  for (const [dx, dy] of DIRS4) {
    const nx = x + dx
    const ny = y + dy
    const to = glyphAt(g, nx, ny)
    if (!to || (nx === st.x && ny === st.y)) continue
    const target = nx === en.x && ny === en.y ? '.' : to
    const c = surprise(from, target, smooth, t)
    if (c === null && room === 'judge' && target !== '.') pitCells.push({ x: nx, y: ny })
    else ways++
    const col = costColor(c)
    gr.fillStyle(col, 0.3)
    gr.fillRect(nx * 16 + 1, ny * 16 + 1, 14, 14)
    gr.lineStyle(1, col, 0.9)
    gr.strokeRect(nx * 16 + 0.5, ny * 16 + 0.5, 15, 15)
    if (dx === f[0] && dy === f[1]) {
      // the faced tile: a bright frame, its price in the corner, and the sum spelled out below
      gr.lineStyle(2, 0xfcfaf0, 1)
      gr.strokeRect(nx * 16 + 1, ny * 16 + 1, 14, 14)
      const label = c === null ? 'X' : String(c)
      const w = measure(ow(s), FONT.mini, label) + 3
      gr.fillStyle(0x20222e, 1)
      gr.fillRect(nx * 16 + 15 - w - 1, ny * 16 + 8, w + 2, 9)
      gr.fillStyle(col, 1)
      gr.fillRect(nx * 16 + 15 - w, ny * 16 + 9, w, 7)
      wtext(s, out, nx * 16 + 15 - w + 2, ny * 16 + 10, label, { color: 0x20222e, depth: DEPTH.shadow - 2 })
      if (c === null && room === 'judge' && target !== '.') {
        // a pit hides its brass letter: keep the glyph readable
        wtext(s, out, nx * 16 + 2, ny * 16 + 1, to, { color: 0x8c8ca0, depth: DEPTH.shadow - 2 })
      }
      const n = t[from.toLowerCase()][target.toLowerCase()]
      const tot = rowTotal(from, t)
      const what = target === '.' ? 'the end' : to
      const price = c === null ? 'never seen!' : c === 1 ? '1 bit' : c + ' bits'
      hudLines(s, 'price', [
        { t: `Facing ${what}: ${price}`, c: col },
        { t: `${pairName(from + target.toLowerCase())}: seen ${n} of ${tot}${smooth ? ', +1 each' : ''}` },
      ])
      faced = true
    }
  }
  if (!faced) group(s, 'price')
  if (room === 'judge') setPits(s, pitCells)
  const word = String(s.puzzle.value('word') || '')
  const py = room === 'judge' ? (g.oy + g.rows.length) * 16 + 1 : (g.oy - 1) * 16 - 15
  plate(s, out, (g.ox + g.rows[0].length / 2) * 16, py, word ? `“${capitalise(word)}”` : '')
  return ways
}

let lastSeen = ''
function walkTick(s: S, room: Walk): () => void {
  const g = GRIDS[room]
  let onTally = false
  return () => {
    const p = s.pos('player')
    if (!p) return
    // room 1: a square's label stays up only while you stand on the table
    const here = room === 'path' && !!tallyPairAt(p.x, p.y)
    if (onTally && !here) group(s, 'label')
    onTally = here
    if (!walking(s, room)) return
    const st = startTile(g)
    const onStart = p.x === st.x && p.y === st.y
    const glyph = glyphAt(g, p.x, p.y)
    const key = [p.x, p.y, p.facing, s.puzzle.value('word'), s.puzzle.value('smoothing'), s.getFlag(F.data)].join(',')
    if (key === lastSeen) return
    lastSeen = key
    if (!glyph) {
      group(s, 'chips')
      group(s, 'price')
      if (room === 'judge') setPits(s, [])
      return
    }
    const from = onStart ? '.' : String(s.puzzle.value('prev') || '.')
    drawChips(s, g, room, p.x, p.y, from, p.facing)
  }
}

async function bust(s: S, room: Walk, why: string): Promise<void> {
  group(s, 'chips')
  group(s, 'price')
  s.sfx('budget_out')
  await s.shake(250, 2)
  await say(s, why)
  if (inTrial(s)) s.puzzle.stopTimer('trial')
  resetRun(s, room)
  await s.warp(s.state.map, 'start_front', 'right')
}

def('gym2.step', async (s) => {
  const t = s.ctx.trigger as MapObject | undefined
  if (!t) return
  const room: Walk = String(t.props.room) === 'judge' ? 'judge' : 'path'
  const g = GRIDS[room]
  const glyph = String(t.props.glyph)
  const x = t.tx
  const y = t.ty
  const st = startTile(g)
  const en = endTile(g)
  if (room === 'judge' && s.flag(GYM2_FLAGS.smooth) && !inTrial(s) && x === st.x && y === st.y && s.puzzle.value('trial_armed')) {
    s.puzzle.setVar('trial_armed', false)
    startTrial(s)
    resetRun(s, room)
    s.sfx('select')
    return
  }
  if (!walking(s, room)) return
  lastSeen = ''
  if (x === st.x && y === st.y) {
    resetRun(s, room)
    s.sfx('select')
    if (room === 'path' && !s.flag('gym2_path_intro')) {
      s.setFlag('gym2_path_intro')
      await say(s, 'Now walk a name from “.” to “.” on the letters.',
        'Common pairs cost few bits of surprise. Rare pairs cost many.\fThe chip on the tile you face shows its price. Stay under 11.')
    }
    return
  }
  const smooth = smoothingOn(s, room)
  const table = tableFor(s, room)
  const prev = String(s.puzzle.value('prev') || '.')
  const isEnd = x === en.x && y === en.y
  const target = isEnd ? '.' : glyph
  const c = surprise(prev, target, smooth, table)
  const word = String(s.puzzle.value('word') || '') + (isEnd ? '' : glyph)
  if (c === null) {
    const who = room === 'path' ? 'Not one name on the scroll' : 'Not one name in the book'
    await bust(s, room, `${pairName(prev + target.toLowerCase())}? ${who} has that pair.\fInfinitely surprised! Back to the start.`)
    return
  }
  const total = s.puzzle.addCounter('surprise', c)
  s.puzzle.setVar('word', word)
  s.puzzle.setVar('prev', glyph.toLowerCase())
  s.sfx('counter_tick')
  if (total > g.budget) {
    await bust(s, room, `${total} bits of surprise! The table only allows ${g.budget}.\fThe tiles slide you back to the start.`)
    return
  }
  if (isEnd) {
    group(s, 'chips')
    group(s, 'price')
    if (room === 'judge') setPits(s, [])
    if (inTrial(s)) {
      await finishTrial(s, word, total)
      return
    }
    s.setFlag(solvedFlag(room))
    s.puzzle.setVar('solved', true)
    s.sfx('gate_open')
    if (room === 'path') {
      await say(s, `“${capitalise(word)}”, ${total} bits of surprise. The gate opens!`,
        'Every step was a pair the scroll had plenty of.')
    } else {
      await judgeVerdict(s, word, total, smooth)
    }
    return
  }
  const p = s.pos('player')
  const ways = drawChips(s, g, room, x, y, glyph, p?.facing ?? 'right')
  if (ways === 0) await bust(s, room, `Every pair after ${glyph} is one nobody has ever seen.\fNowhere to stand! Back to the start.`)
})

function roomEnter(s: S, room: Walk): void {
  pits = new Set()
  lastSeen = ''
  getLayer(s).tick = walkTick(s, room)
  if (!walking(s, room)) return
  if (room === 'judge' || s.flag(F.predicted)) s.puzzle.showCounter('surprise', 'SURPRISE', GRIDS[room].budget)
  resetRun(s, room)
}

/** React to a toggle switch on this map (one listener per switch, replaced on re-entry). */
const switchOff = new Map<string, () => void>()
/** The state the watched switch was flipped to (the script may run before the puzzle signal settles). */
let switchedOn = false
function watchSwitch(s: S, id: string, script: string): void {
  switchOff.get(id)?.()
  const scene = ow(s) as unknown as { run(id: string): Promise<void> }
  switchOff.set(id, s.puzzle.on((e) => {
    if (e.type === 'switch' && e.id === id) {
      switchedOn = !!(e as { on?: boolean }).on
      void scene.run(script)
    }
  }))
}

// ============================================================================ room 3: the judge
const REF = 'ana'
const smoothNow = (s: S): boolean => !!s.puzzle.value('smoothing')
function lossOf(s: S, w: string, smooth = smoothNow(s)): number | null {
  return wordLoss(w, smooth, tableFor(s, 'judge'))
}
function modelName(s: S, smooth = smoothNow(s)): string {
  const n = dataRead(s).length
  let m = 'BOOK'
  if (smooth) m += ' +1 EVERYWHERE'
  if (n) m += ' +' + n + ' NAMES'
  return m
}

/** The Judge's board on the wall above the floor: the model and its loss on two names. */
function drawJudgeBoard(s: S, smooth = smoothNow(s)): void {
  const g = group(s, 'judge')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x0 = 3 * 16 + 2
  const w = 9 * 16 - 4
  gr.fillStyle(0x182028)
  gr.fillRect(x0, 1, w, 30)
  gr.lineStyle(1, 0xc8a040, 1)
  gr.strokeRect(x0 + 0.5, 1.5, w - 1, 29)
  const k = lossOf(s, VISITOR, smooth)
  const r = lossOf(s, REF, smooth)
  const d = { depth: DEPTH.shadow - 1 }
  wtext(s, g, x0 + 5, 3, 'THE JUDGE: LOSS = TOTAL SURPRISE', { ...d, color: 0xf8d838 })
  wtext(s, g, x0 + 5, 10, `MODEL: ${modelName(s, smooth)}`, { ...d, color: 0xa0b8e0 })
  wtext(s, g, x0 + 5, 17, `${VISITOR.toUpperCase()}: ${bitsText(k).toUpperCase()}`, { ...d, color: k === null ? 0xff7060 : 0x98e088 })
  wtext(s, g, x0 + 5, 24, `${REF.toUpperCase()}: ${bitsText(r).toUpperCase()}`, { ...d, color: 0xd0d8e8 })
}

/** Name plates of the second scroll: bright until read. */
function drawPlates(s: S): void {
  const g = group(s, 'plates')
  const gr = gfx(s, g)
  const mask = Number(s.getFlag(F.data) ?? 0)
  DATA_NAMES.forEach((n, i) => {
    const px = (3 + i) * 16
    const py = 9 * 16
    const read = !!(mask & (1 << i))
    gr.fillStyle(read ? 0x5a6a58 : 0xe8dcb0)
    gr.fillRect(px + 2, py + 3, 12, 10)
    gr.fillStyle(read ? 0x3a4a38 : 0xb89c60)
    gr.fillRect(px + 2, py + 12, 12, 1)
    wtext(s, g, px + 8, py + 5, n[0].toUpperCase(), { color: read ? 0xa0b0a0 : 0x5a4a30, center: true })
  })
}

def('gym2.early_smooth', (s) => {
  getLayer(s).tick = undefined
  drawJudgeBoard(s)
  drawPlates(s)
})

def('gym2.enter_smooth', async (s) => {
  drawJudgeBoard(s)
  drawPlates(s)
  roomEnter(s, 'judge')
  watchSwitch(s, 'smoothing', 'gym2.smoothing_toggled')
  await putBackIfStranded(s, GRIDS.judge, GYM2_FLAGS.smooth)
  if (!s.flag('gym2_judge_intro') && !s.flag(GYM2_FLAGS.smooth)) {
    s.setFlag('gym2_judge_intro')
    await say(s, 'A stone JUDGE stands by the start.\nIts board scores names by surprise.',
      `Lower is better. It cannot score ${VISITOR.toUpperCase()} at all:\fthe book has never seen a K followed by a W.`)
  }
})

async function modelChanged(s: S, before: { k: number | null; r: number | null }, lines: string[], smooth = smoothNow(s)): Promise<void> {
  drawJudgeBoard(s, smooth)
  lastSeen = ''
  const k = lossOf(s, VISITOR, smooth)
  const r = lossOf(s, REF, smooth)
  const was = (a: number | null, b: number | null) => (bitsText(a) === bitsText(b) ? `still ${bitsText(b)}` : `${bitsText(a)}, now ${bitsText(b)}`)
  await say(s, ...lines, `JUDGE: ${VISITOR.toUpperCase()} ${was(before.k, k)}.
${REF.toUpperCase()} ${was(before.r, r)}.`)
}

def('gym2.smoothing_toggled', async (s) => {
  const on = switchedOn
  const before = { k: lossOf(s, VISITOR, !on), r: lossOf(s, REF, !on) }
  s.sfx(on ? 'switch_on' : 'switch_off')
  if (on) {
    await modelChanged(s, before, ['SMOOTHING ON. Every pair gets one pretend sighting.',
      'Nothing is impossible any more. But every common pair\fcosts a little more. Even Q then U.'], on)
  } else {
    await modelChanged(s, before, ['SMOOTHING OFF. Pairs nobody has seen are pits again.'], on)
  }
})

def('gym2.data', async (s) => {
  const t = s.ctx.trigger as MapObject | undefined
  if (!t) return
  const i = Number(t.props.idx)
  const mask = Number(s.getFlag(F.data) ?? 0)
  if (mask & (1 << i)) return
  const before = { k: lossOf(s, VISITOR), r: lossOf(s, REF) }
  const hadKW = !!tableFor(s, 'judge').k.w
  s.setFlag(F.data, mask | (1 << i))
  s.sfx('counter_tick')
  drawPlates(s)
  drawJudgeBoard(s)
  lastSeen = ''
  const n = DATA_NAMES[i]
  const fresh = unseenPair(n, BOOK)
  const extra = fresh ? ' NEW PAIR ' + fresh.toUpperCase().replace('.', '-') : ''
  s.toast(`+${n.toUpperCase()}${extra}`)
  const all = (mask | (1 << i)) === (1 << DATA_NAMES.length) - 1
  if (!hadKW && tableFor(s, 'judge').k.w) {
    await modelChanged(s, before, [`${n.toUpperCase()} joins the table. K then W: seen at last!`])
  } else if (all) {
    const book = { k: wordLoss(VISITOR, smoothNow(s), BOOK), r: wordLoss(REF, smoothNow(s), BOOK) }
    await modelChanged(s, book, ['The whole second scroll is counted in.',
      'New pairs filled their pits, and the common pairs\fgot a little cheaper too. Real data, not pretend.'])
  }
})

async function judgeVerdict(s: S, word: string, total: number, smooth: boolean): Promise<void> {
  const data = dataRead(s).length
  await say(s, `“${capitalise(word)}”, ${total} of ${GRIDS.judge.budget} bits. The gate opens!`)
  if (data && !smooth) {
    await say(s, 'The JUDGE nods. Real names made K then W ordinary.\fSmoothing patches a gap. Data fills it.')
  } else if (smooth && !data) {
    await say(s, 'The JUDGE frowns, but lets you pass. Pretending every pair\fhappened once got you through by a whisker.')
  } else {
    await say(s, 'The JUDGE nods. With real data in, the +1 patch\fonly makes things a little dearer.')
  }
}

// ---- the optional timed run: the lowest total surprise (armed at the Judge, started on the start pad)
function startTrial(s: S): void {
  s.puzzle.setVar('trial', true)
  s.puzzle.showCounter('surprise', 'SURPRISE', GRIDS.judge.budget)
  s.puzzle.startTimer('trial', { label: 'TIME', ranks: [12, 20, 30] })
  lastSeen = ''
}

async function finishTrial(s: S, word: string, total: number): Promise<void> {
  const r = s.puzzle.stopTimer('trial')
  s.puzzle.setVar('trial', false)
  const best = cheapestPath(GRIDS.judge, smoothingOn(s, 'judge'), tableFor(s, 'judge'))
  const secs = r ? (r.ms / 1000).toFixed(1) : '?'
  const perfect = !!best && total <= best[0]
  await say(s, `“${capitalise(word)}”: ${total} bits in ${secs} s. Rank ${r?.rank ?? '?'}.`,
    perfect ? 'The JUDGE: no route on this floor has a lower loss.' : `The JUDGE: this floor has a route for ${best?.[0] ?? '?'} bits.`)
  if (perfect && r && (r.rank === 'S' || r.rank === 'A') && !s.flag(F.trialPrize)) {
    s.setFlag(F.trialPrize)
    await say(s, 'A drawer in the plinth slides open.')
    await s.giveItem('max_patch', 1)
  }
  await s.warp(s.state.map, 'start_front', 'right')
}

def('gym2.judge', async (s) => {
  drawJudgeBoard(s)
  const k = lossOf(s, VISITOR)
  const r = lossOf(s, REF)
  await say(s, `THE JUDGE\nModel: ${modelName(s).toLowerCase().replace('book', 'the book')}.`,
    `${VISITOR.toUpperCase()}: ${bitsText(k)}. ${REF.toUpperCase()}: ${bitsText(r)}.`)
  if (!s.flag(GYM2_FLAGS.smooth)) {
    await say(s, `Reach the end under ${GRIDS.judge.budget} bits and the gate opens.`)
    return
  }
  if (await s.yesNo('TIME TRIAL: the lowest total surprise\nyou can find, fast. Ready?')) {
    s.puzzle.setVar('trial_armed', true)
    await say(s, 'The clock starts when you step on the start pad.')
  }
})
text('gym2.smoothing_plaque', 'SMOOTHING LEVER\nEvery pair gets one pretend sighting.', 'Pretend is cheaper than real. Not always better.')
text('gym2.data_plaque', 'THE SECOND SCROLL\nReal names the book never had.', 'From all over the world.\fWalk over the plates to count them in.')

// ============================================================================ room 2: sampling
function diceTile(ch: string): { x: number; y: number } {
  for (const [j, row] of DICE_ROWS.entries()) {
    const i = row.indexOf(ch.toUpperCase())
    if (i >= 0) return { x: DICE_ORIGIN.x + i, y: DICE_ORIGIN.y + j }
  }
  return { ...DICE_ORIGIN }
}
function diceGlyph(x: number, y: number): string | null {
  const ch = DICE_ROWS[y - DICE_ORIGIN.y]?.[x - DICE_ORIGIN.x]
  return ch ? ch.toLowerCase() : null
}

function wallNames(s: S): string[] {
  const v = s.getFlag(F.names)
  return typeof v === 'string' && v ? v.split(',') : []
}
const getTemp = (s: S): Temp => (TEMPS as string[]).includes(String(s.getFlag(F.temp))) ? (s.getFlag(F.temp) as Temp) : 'warm'
function ordersDone(s: S): Order[] {
  const v = String(s.getFlag(F.orders) ?? '')
  return ORDERS.filter((o) => v.split(',').includes(o))
}
const TEMP_COL: Record<Temp, number> = { cold: 0x78a8f0, warm: 0xf0c048, hot: 0xf06048 }

/** The odds of the next letter after `a` at the dial's temperature: a bar chart on the floor below the letters. */
function drawOdds(s: S, a: string | null, picked?: string): void {
  const g = group(s, 'odds')
  if (a === null) return
  const temp = getTemp(s)
  const o = odds(a, temp)
  const top = o.slice(0, 4)
  const rest = Math.max(0, 1 - top.reduce((x, e) => x + e.p, 0))
  const x0 = DICE_ORIGIN.x * 16
  const y0 = (DICE_ORIGIN.y + DICE_ROWS.length + 1) * 16
  const w = 8 * 16
  const gr = gfx(s, g)
  gr.fillStyle(0x20222e, 0.85)
  gr.fillRect(x0, y0, w, 32)
  gr.fillStyle(TEMP_COL[temp])
  gr.fillRect(x0, y0 + 31, w, 1)
  wtext(s, g, x0 + 4, y0 + 5, a === '.' ? 'AT START' : 'AFTER ' + a.toUpperCase(), { color: 0xfcfaf0 })
  wtext(s, g, x0 + 4, y0 + 13, 'NEXT ODDS', { color: 0xa0b8e0 })
  wtext(s, g, x0 + 4, y0 + 21, temp.toUpperCase(), { color: TEMP_COL[temp] })
  const cols = [...top.map((e) => ({ label: e.ch === '.' ? 'END' : e.ch.toUpperCase(), p: e.p, hi: e.ch === picked })),
    { label: 'REST', p: rest, hi: !!picked && !top.some((e) => e.ch === picked) }]
  const cw = Math.floor((w - 42) / cols.length)
  cols.forEach((c, i) => {
    const cx = x0 + 42 + i * cw
    const h = Math.round(13 * Math.min(1, c.p * 2)) // a full bar = 50% or more
    const col = c.hi ? 0xf8d838 : TEMP_COL[temp]
    gr.fillStyle(0x3a3448)
    gr.fillRect(cx + 2, y0 + 9, cw - 6, 13)
    gr.fillStyle(col)
    if (h > 0) gr.fillRect(cx + 2, y0 + 22 - h, cw - 6, h)
    const pct = `${Math.round(100 * c.p)}%`
    wtext(s, g, cx + Math.floor((cw - 4) / 2), y0 + 2, pct, { color: c.hi ? 0xf8d838 : 0xd0d8e8, center: true })
    wtext(s, g, cx + Math.floor((cw - 4) / 2), y0 + 24, c.label, { color: c.hi ? 0xf8d838 : 0xfcfaf0, center: true })
  })
}

/** The Name Clerk's three orders (HUD, top right). */
function drawOrders(s: S): void {
  const g = group(s, 'orders')
  if (s.flag(GYM2_FLAGS.dice)) return
  const done = ordersDone(s)
  const x = 240 - 4 - 70
  const y = 4
  const gr = gfx(s, g, { hud: true })
  gr.fillStyle(0x20222e, 0.9)
  gr.fillRect(x, y, 70, 37)
  wtext(s, g, x + 4, y + 3, 'NAME CLERK', { color: 0xa0b8e0, hud: true })
  ORDERS.forEach((o, i) => {
    const ry = y + 12 + i * 8
    const ok = done.includes(o)
    gr.fillStyle(ok ? 0x58c860 : 0x3a3448)
    gr.fillRect(x + 4, ry, 5, 5)
    wtext(s, g, x + 12, ry, o.toUpperCase(), { color: ok ? 0x98e088 : 0xfcfaf0, hud: true })
  })
}

/** The dial on its plinth: three notches, the needle on the current one. */
function drawDial(s: S): void {
  const g = group(s, 'dial')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const cx = 5 * 16 + 8
  const cy = 2 * 16 + 13
  gr.fillStyle(0x20222e, 0.9)
  gr.fillRect(cx - 9, cy - 10, 18, 11)
  const temp = getTemp(s)
  const ang: Record<Temp, number> = { cold: -2.4, warm: -Math.PI / 2, hot: -0.74 }
  for (const t of TEMPS) {
    gr.fillStyle(TEMP_COL[t])
    gr.fillRect(Math.round(cx + Math.cos(ang[t]) * 7) - 1, Math.round(cy + Math.sin(ang[t]) * 7) - 1, 2, 2)
  }
  gr.lineStyle(1, 0xfcfaf0, 1)
  gr.lineBetween(cx, cy, cx + Math.cos(ang[temp]) * 6, cy + Math.sin(ang[temp]) * 6)
}

let diceSeen = ''
function diceTick(s: S): () => void {
  return () => {
    if (riding) return
    const p = s.pos('player')
    if (!p) return
    const a = diceGlyph(p.x, p.y)
    const key = `${a},${getTemp(s)}`
    if (key === diceSeen) return
    diceSeen = key
    drawOdds(s, a)
  }
}

let riding = false
def('gym2.early_dice', (s) => {
  getLayer(s).tick = undefined
  drawDial(s)
  drawOrders(s)
  drawWallBoard(s)
})

def('gym2.enter_dice', async (s) => {
  diceSeen = ''
  riding = false
  drawDial(s)
  drawOrders(s)
  getLayer(s).tick = diceTick(s)
  if (!s.flag('gym2_dice_intro') && !s.flag(GYM2_FLAGS.dice)) {
    s.setFlag('gym2_dice_intro')
    await say(s, 'Up here the table makes names. Stand on a letter:\fthe bars show what tends to come next.',
      'The NAME CLERK wants three names: one boring,\fone plausible, one wild. The dial by the die may help.')
  }
})

def('gym2.dial', async (s) => {
  const cur = getTemp(s)
  const i = await s.choice(`TEMPERATURE DIAL: now ${cur.toUpperCase()}.\nTurn it to...`, ['COLD', 'WARM', 'HOT', 'LEAVE IT'], { cancelIndex: 3 })
  if (i < 0 || i > 2) return
  const t = TEMPS[i]
  s.setFlag(F.temp, t)
  s.sfx(t === 'cold' ? 'switch_off' : 'switch_on')
  drawDial(s)
  diceSeen = ''
  const why: Record<Temp, string> = {
    cold: 'COLD: the die always takes the favourite letter.',
    warm: 'WARM: the die rolls by the real counts.',
    hot: 'HOT: the odds flatten out, and even pairs nobody\fhas ever seen get a chance.',
  }
  if (t !== cur) await say(s, why[t])
})

def('gym2.dice', async (s) => {
  const p = s.pos('player')
  if (!p || p.x !== DICE_ORIGIN.x || p.y !== DICE_ORIGIN.y) {
    await say(s, 'A big brass die on a plinth.\fStand on the “.” tile in front of it to roll.')
    return
  }
  const temp = getTemp(s)
  if (!(await s.yesNo(`Roll the die and ride the odds?\nDial: ${temp.toUpperCase()}.`))) return
  let prev = '.'
  let word = ''
  let capped = false
  riding = true
  try {
    for (;;) {
      s.sfx('skill_sample')
      const next = sampleNextT(prev, temp, rng())
      drawOdds(s, prev, next)
      await s.emote('player', 'dots')
      if (next === '.') break
      word += next
      prev = next
      const to = diceTile(next)
      await walkTo(s, 'player', to.x, to.y, false, 'run')
      s.sfx('text')
      const g = group(s, 'word')
      plate(s, g, (DICE_ORIGIN.x + 4.5) * 16, (DICE_ORIGIN.y - 1) * 16 - 15, `“${capitalise(word)}”`)
      if (word.length >= DICE_CAP) {
        capped = true
        break
      }
    }
    await walkTo(s, 'player', DICE_ORIGIN.x, DICE_ORIGIN.y, true, 'run')
    s.face('player', 'up')
  } finally {
    riding = false
    diceSeen = ''
  }
  const name = capitalise(word)
  if (name) s.setFlag(F.names, [...wallNames(s), name].slice(-8).join(','))
  drawWallBoard(s)
  const last = String(s.getFlag(F.lastRoll) ?? '')
  s.setFlag(F.lastRoll, word)
  const verdict = judgeRoll(word, capped, last)
  await clerkSays(s, word, name, verdict, temp)
  group(s, 'word')
})

async function clerkSays(s: S, word: string, name: string, v: { fills: Order | null; why: string }, temp: Temp): Promise<void> {
  const q = `“${name}${v.why === 'capped' ? '…' : ''}”`
  const zero = unseenPair(word)
  const zeroText = zero ? pairName(zero) + '? ' : ''
  const lines: Record<string, string> = {
    empty: 'The die rolled “end of name” straight away.\fA name with no letters. Not much use.',
    same: `${q} again! Same name twice in a row.\fYou could have bet on it.`,
    unseen: `${q}. ${zeroText}\nNobody in the book ever wrote that.`,
    capped: `${q} The name runs off the end of the table!\fA bigram has no idea how long a name should be.`,
    copied: `${q} is already in the book. The table copied it.`,
    short: temp === 'cold' ? `${q}. The favourite first letter,\nthen the favourite next: the end.` : `${q}. Short. More of a noise than a name.`,
    long: `${q}. Plausible-ish, but very long.`,
    new: `${q}. Sounds like a name. Nobody in the book has it.\fPlausible, not sensible: the table only knows what comes next.`,
  }
  await say(s, lines[v.why] ?? `${q}.`)
  if (s.flag(GYM2_FLAGS.dice)) return
  const done = ordersDone(s)
  if (v.fills && !done.includes(v.fills)) {
    done.push(v.fills)
    s.setFlag(F.orders, done.join(','))
    s.sfx('stat_up')
    drawOrders(s)
    await say(s, `The NAME CLERK stamps it: ${v.fills.toUpperCase()}.`)
  } else if (v.fills) {
    await say(s, `The clerk already has a ${v.fills} one.`)
  } else if (temp === 'cold' && v.why !== 'same') {
    await say(s, 'The clerk: “Roll it again. I bet I know what you’ll get.”')
  }
  if (ordersDone(s).length === ORDERS.length) {
    s.setFlag(GYM2_FLAGS.dice)
    s.puzzle.setVar('solved', true)
    s.sfx('gate_open')
    drawOrders(s)
    await say(s, 'Boring, plausible and wild: the gate opens!',
      'Cold takes the favourite. Hot takes anything.\fWarm makes names that sound right and mean nothing.')
  }
}

def('gym2.clerk_board', async (s) => {
  const done = ordersDone(s)
  const mark = (o: Order) => (done.includes(o) || s.flag(GYM2_FLAGS.dice) ? ' (done)' : '')
  await say(s, 'THE NAME CLERK’S ORDERS',
    `BORING${mark('boring')}: the same name twice in a row.`,
    `PLAUSIBLE${mark('plausible')}: 3 to 8 letters.\nSounds right; not in the book.`,
    `WILD${mark('wild')}: a pair of letters\nnobody has ever written.`)
})

def('gym2.wall_of_names', async (s) => {
  const names = wallNames(s)
  if (!names.length) {
    await say(s, 'THE WALL OF NAMES\nEvery name the die makes goes up here.', 'It is empty. Go and make one!')
    return
  }
  const tag = (n: string) => (isTrainingName(n) ? `${n} (book)` : n)
  await say(s, `THE WALL OF NAMES\n${names.slice(-4).map(tag).join(', ')}`,
    names.length > 4 ? `Further up: ${names.slice(0, -4).map(tag).join(', ')}.` : 'Somebody has written underneath: “Shannon’s list is longer.”')
})

// ============================================================================ the leader
def('gym2.leader_intro', async (s) => {
  s.setFlag('gym2_leader_intro')
  if (s.hasBadge('likelihood')) return
  await s.emote('g2_shannon', 'note')
  await line(s, SHANNON, 'Ah! A challenger! You came up through the counts, the dice and the Judge.',
    'Come up, come up. Mind the juggling balls. I always lose one.')
})

const POST_LINES: string[][] = [
  ['Information is surprise you can count.\fYou gave me a lot of it today. Thank you!'],
  ['I used to ride a unicycle through the halls at work, juggling.\fIt was excellent practice for this.'],
  ['I once built a little mechanical mouse that learned its way through a maze.\fIt only remembered which way had worked. It still found the cheese.'],
  ['Go and sample the world, {player}.\fThe best moves are the ones nobody saw coming.'],
  ['Train a tiny network on those names with Rumelhart’s nudges\fand it learns much the same table. Funny old world.'],
]

def('gym2.shannon', async (s) => {
  if (s.hasBadge('likelihood')) {
    if (await leaderRematch(s, 'gym2')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    const i = Number(s.getFlag('gym2_shannon_line') ?? 0)
    s.setFlag('gym2_shannon_line', i + 1)
    await line(s, SHANNON, ...POST_LINES[i % POST_LINES.length])
    return
  }
  if (s.flag(GYM2_FLAGS.lost)) {
    await line(s, SHANNON, 'Back again! Wonderful. A rematch is just a second sample.',
      'My team starts from nothing each time. They count you afresh.\fGive them something worth counting.')
  } else {
    await line(s, SHANNON,
      'I’m Shannon. I play with odds, letters, juggling balls and unicycles.\fNot all at once. Usually.',
      'My LLMMON know one thing only: what usually comes next.\fThe table in the corner counts what you do after each move.',
      'Every turn they roll a guess from your row of the table.\fSo surprise me!')
  }
  if (!(await s.yesNo('Shall we roll the dice?', { speaker: SHANNON }))) {
    await line(s, SHANNON, 'No hurry. The odds will still be the odds tomorrow.')
    return
  }
  const r = await s.trainerBattle('gym2_leader')
  if (r.outcome !== 'win') {
    s.setFlag(GYM2_FLAGS.lost)
    return
  }
  const b = r.bigram
  const react = !b || !b.moves ? 'You hardly gave them anything to count!'
    : b.repeats / b.moves > 0.5 ? `You used the same move twice in a row ${b.repeats} times.\fThey guessed you ${b.guessed} times out of ${b.moves}. You won anyway!`
      : `You kept switching it up.\fThey guessed right ${b.guessed} times\nout of ${b.moves}. Flat odds!`
  await line(s, SHANNON,
    'Ha! Splendid! Do you see what happened?\fMy team counted which move you used after which.',
    'Then they rolled a guess from the counts, like dice.\fThat is a bigram: the simplest language model there is.',
    react,
    'It never understood you. It only counted.\fAnd it still gave you a game!')
  await s.giveBadge('likelihood', 'Shannon')
  if (await s.unlockPage('build_bigrams')) await s.wait(1400)
  await line(s, SHANNON,
    'With the Likelihood Badge your team can SAMPLE in tall grass:\fpeek at the next wild LLMMON, and roll again once if you don’t like it.',
    'Edith is practising in the grass south of town. She’ll show you how.')
  if (!s.flag('gym2_shannon_gift')) {
    s.setFlag('gym2_shannon_gift')
    await line(s, SHANNON, 'And take this. I carried it for years. It makes lucky things a little luckier.')
    await s.giveItem('edge_case', 1)
  }
  await line(s, SHANNON, 'The mat behind you is the quick way down. Off you go! Be surprising.')
})

// ============================================================================ trainers
/** A gym trainer (talk or sight). `aside`: paths a trainer blocking the way may take once beaten (the first that misses the player). */
async function gymTrainer(s: S, id: string, name: string, pre: string[], post: (r?: { moves: number; guessed: number; repeats: number }) => string[], aside?: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...post())
    return
  }
  if (s.self) s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id, { background: 'gym' })
  if (r.outcome !== 'win') return
  await line(s, name, ...post(r.bigram))
  if (aside && s.self && !s.self.endsWith('_side')) await stepAside(s, aside)
}

/** Move a beaten trainer aside along the first path that does not walk through the player. */
async function stepAside(s: S, paths: string[]): Promise<void> {
  const me = s.pos('self')
  const pl = s.pos('player')
  if (!me || !pl) return
  const D: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  for (const path of paths) {
    let x = me.x
    let y = me.y
    let clear = true
    for (const d of path.split(',').map((p) => p.trim())) {
      x += D[d][0]
      y += D[d][1]
      if (x === pl.x && y === pl.y) clear = false
    }
    if (clear) {
      await s.move('self', path)
      return
    }
  }
}

const repeated = (b?: { moves: number; repeats: number }) => !!b && b.moves > 2 && b.repeats / b.moves > 0.5

def('gym2.edith', (s) => gymTrainer(s, 'gym2_a', 'Juggler Edith',
  ['Juggling is just counting where the balls come down.', 'I count your moves too. Throw me the same one twice!'],
  (b) => [repeated(b) ? 'You threw the same move again and again.\fI caught it nearly every time!'
    : b ? 'You kept mixing it up. I couldn’t count on anything!' : 'Count first. Guess later.',
  'Upstairs, the counts turn into odds.']))

def('gym2.ed', (s) => gymTrainer(s, 'gym2_b', 'Gambler Ed',
  ['The house always samples, kid. After L, bet on A or E.', 'Good odds. Never a sure thing.'],
  (b) => [repeated(b) ? 'You played the same card every hand.\fEven a die can call that.' : 'You bet like a die with no favourite. Hard to read!',
    'Turn the dial down and the die only ever bets on the favourite.\fSafe. And very, very boring.'], ['down, left', 'left, down']))

def('gym2.ada', (s) => gymTrainer(s, 'gym2_c', 'Statistician Ada',
  ['Never seen in the data is not the same as impossible.', 'Ask anyone named Kwame. Let me show you!'],
  (b) => [b && b.moves ? `My table guessed ${b.guessed} of your ${b.moves} moves.\fSurprise has a price. You paid me in bits.` : 'Smoothing pretends you saw everything once.',
    'More data means you actually did.'], ['right, down', 'down, right']))

// ============================================================================ hall, plaques and dressing
const GUIDE_LINES = {
  first: [
    'Yo, challenger! Welcome to the Bigram Gym!',
    'Shannon’s whole team runs on one trick:\fcount which letter follows which.',
    'Upstairs you count, then you roll dice, then you face the Judge.\fWear comfy shoes. There’s a lot of walking on letters.',
  ],
  after: ['You beat Shannon! The table never understood a thing.\fIt just counted. Pretty good for counting, huh?'],
  again: ['Stuck? Read the floor. Every number up there\fis a count somebody made.'],
}

def('gym2.guide', async (s) => {
  if (s.hasBadge('likelihood')) return line(s, GUIDE, ...GUIDE_LINES.after)
  if (s.flag('gym2_guide')) return line(s, GUIDE, ...GUIDE_LINES.again)
  s.setFlag('gym2_guide')
  await line(s, GUIDE, ...GUIDE_LINES.first)
  if (!s.flag('gym2_guide_gift')) {
    s.setFlag('gym2_guide_gift')
    await line(s, GUIDE, 'Take this. You’ll be surprised a lot today.')
    await s.giveItem('big_patch', 1)
  }
})

text('gym2.scoreboard', 'The scoreboard reads 3 : 0. Nobody knows which side is which.',
  'Shannon says not knowing which side is which is worth one bit.')
text('gym2.hall_chalkboard', 'A chalk sketch: a box marked SOURCE, an arrow, a box marked DESTINATION.',
  'In the middle, a squiggle labelled NOISE. Underneath: “Always.”')
text('gym2.leader_chalkboard', 'A chalk table. Down the side: YOUR LAST MOVE. Across the top: YOUR NEXT MOVE.',
  'Count marks everywhere. The busiest\nsquare has been rubbed out twice.')
text('gym2.plaque_leader', 'BIGRAM GYM\nLeader: Shannon', 'GYM MOTTO: The surprise is where the information is.')
text('gym2.plaque_badges', 'Challengers who got through: listed by how surprising they were.',
  'The top one just says “a unicycle”.')
text('gym2.dice_decor', 'A brass die on a plinth. All six faces are slightly worn.', 'Fair, then. Probably.')
text('gym2.trophy', 'A trophy: MOST LIKELY TO SUCCEED.\fThe engraving underneath says “(p = 0.54)”.')

