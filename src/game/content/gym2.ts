// Gym 2 - the Bigram Gym, Menlo Park (STORY_BIBLE §5). Leader Shannon, a tribute.
//
// Maps (tools/maps/menlo.py): gym2_hall → gym2_table (room 1) → gym2_dice (room 2)
// → gym2_smooth (room 3) → gym2_leader. Rooms 1-3 reset on every entry; their gates
// latch on story flags (gym2_table / gym2_dice / gym2_smooth).
//
//  Room 1 "the table": walk the brass letters from "." to "." Each step costs its
//    surprise in bits (bigrams.ts). Budget 22; ELLIANA (20) and ELIANNA (21) fit.
//    A small chip on every tile next to you shows what stepping there would cost.
//  Room 2 "sampling": the die picks your next letter by the table's odds and you ride
//    it. The gate wants a name of 3 to 8 letters. The RE-ROLL lever lets you re-roll
//    one letter per ride. Every name goes up on the wall of names.
//  Room 3 "zero counts": pairs nobody has ever seen open as pits under the tiles next
//    to you. No route exists until the SMOOTHING lever adds one imaginary sighting to
//    every pair (common pairs get dearer). Then ELQUA costs 23 of the 26 budget.

import type Phaser from 'phaser'
import { PxText } from '../ui/text'
import { DEPTH, FONT } from '../config'
import { rng } from '../rng'
import type { MapObject } from '../world/TiledMap'
import { def, line, say, text, walkTo, type S } from './util'
import {
  DICE_ORIGIN, DICE_ROWS, GRIDS, capitalise, endTile, glyphAt, isTrainingName, sampleNext, startTile, surprise,
  type GridDef,
} from './bigrams'

const GUIDE = 'Gym Guide'
const SHANNON = 'Shannon'
export const GYM2_FLAGS = { table: 'gym2_table', dice: 'gym2_dice', smooth: 'gym2_smooth', lost: 'gym2_shannon_lost' } as const

// ============================================================================ floor chips (cost of each next step)
interface Overlay { map: string; g: Phaser.GameObjects.Graphics; texts: PxText[] }
let overlay: Overlay | null = null
let hooked: Phaser.Scene | null = null

function ow(s: S): Phaser.Scene {
  return s.game.scene.getScene('Overworld')
}

function clearOverlay(): void {
  if (!overlay) return
  overlay.g.destroy()
  for (const t of overlay.texts) t.destroy()
  overlay = null
}

/** Chips disappear by themselves when the player leaves the room. */
function hook(s: S, sc: Phaser.Scene): void {
  if (hooked === sc) return
  hooked = sc
  sc.events.on('update', () => {
    if (overlay && s.state.map !== overlay.map) clearOverlay()
  })
  sc.events.once('shutdown', () => {
    overlay = null
    hooked = null
  })
}

interface Chip { x: number; y: number; text: string; color: number; glyph?: string }

const CHIP = { cheap: 0x78e070, mid: 0xf0d048, dear: 0xf08848, never: 0xff4848 }
const chipColor = (c: number) => (c <= 2 ? CHIP.cheap : c <= 4 ? CHIP.mid : CHIP.dear)

function showChips(s: S, chips: Chip[], label?: { x: number; y: number; text: string }): void {
  clearOverlay()
  const sc = ow(s)
  hook(s, sc)
  const g = sc.add.graphics().setDepth(DEPTH.shadow - 4)
  const texts: PxText[] = []
  for (const c of chips) {
    const px = c.x * 16
    const py = c.y * 16
    const t = new PxText(sc, 0, 0, c.text, { font: FONT.mini, color: c.color, shadow: 'none' }).setDepth(DEPTH.shadow - 3)
    const w = t.width
    g.fillStyle(0x20222e, 0.92)
    g.fillRect(px + 13 - w, py, w + 3, 7)
    t.setPosition(px + 15 - w, py + 1)
    texts.push(t)
    if (c.glyph) {
      // a pit hides its brass plate: keep the letter readable on the dark floor
      const gl = new PxText(sc, 0, 0, c.glyph, { font: FONT.mini, color: 0x8c8ca0, shadow: 'none' }).setDepth(DEPTH.shadow - 3)
      gl.setPosition(px + 3, py + 3)
      texts.push(gl)
    }
  }
  if (label?.text) {
    // the name spelled so far, on a dark plate above the grid
    const t = new PxText(sc, 0, 0, label.text, { font: FONT.dialog, color: 0xfcfaf0, shadowColor: 0x20222e, shadow: 'full' }).setDepth(DEPTH.over + 5)
    const w = t.width
    g.fillStyle(0x20222e, 0.85)
    g.fillRect(label.x - Math.ceil(w / 2) - 4, label.y - 1, w + 8, 15)
    t.setPosition(label.x - Math.ceil(w / 2), label.y + 1)
    texts.push(t)
  }
  overlay = { map: s.state.map, g, texts }
}

/** Word label position: centred over a grid's top rope row. */
const labelAt = (g: GridDef, text: string) => ({ x: (g.ox + g.rows[0].length / 2) * 16, y: (g.oy - 1) * 16 - 14, text })

// ============================================================================ rooms 1 and 3: walking the table
const roomOf = (id: string): 'table' | 'smooth' => (id === 'smooth' ? 'smooth' : 'table')
const solvedFlag = (room: 'table' | 'smooth') => (room === 'table' ? GYM2_FLAGS.table : GYM2_FLAGS.smooth)
const smoothingOn = (s: S, room: 'table' | 'smooth') => room === 'smooth' && !!s.puzzle.value('smoothing')
const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

/** Pit vars currently set in room 3 (cleared before new ones are set). */
let pits = new Set<string>()

function setPits(s: S, cells: Array<{ x: number; y: number }>): void {
  const next = new Set(cells.map((c) => `pit_${c.x}_${c.y}`))
  for (const k of pits) if (!next.has(k)) s.puzzle.setVar(k, false)
  for (const k of next) if (!pits.has(k)) s.puzzle.setVar(k, true)
  pits = next
}

function resetRun(s: S, room: 'table' | 'smooth'): void {
  s.puzzle.setCounter('surprise', 0)
  s.puzzle.setVar('word', '')
  s.puzzle.setVar('prev', '.')
  if (room === 'smooth') setPits(s, [])
}

/** Chips (and room-3 pits) around (x, y), standing on `from`. Returns how many ways on there are. */
function showFrom(s: S, g: GridDef, room: 'table' | 'smooth', x: number, y: number, from: string): number {
  const smooth = smoothingOn(s, room)
  const st = startTile(g)
  const en = endTile(g)
  const chips: Chip[] = []
  const pitCells: Array<{ x: number; y: number }> = []
  let ways = 0
  for (const [dx, dy] of DIRS4) {
    const nx = x + dx
    const ny = y + dy
    const to = glyphAt(g, nx, ny)
    if (!to) continue
    if (nx === st.x && ny === st.y) {
      ways++
      continue
    }
    const target = nx === en.x && ny === en.y ? '.' : to
    const c = surprise(from, target, smooth)
    if (c === null) {
      if (room === 'smooth' && target !== '.') {
        pitCells.push({ x: nx, y: ny })
        chips.push({ x: nx, y: ny, text: 'X', color: CHIP.never, glyph: to })
      } else {
        ways++
        chips.push({ x: nx, y: ny, text: 'X', color: CHIP.never })
      }
    } else {
      ways++
      chips.push({ x: nx, y: ny, text: String(c), color: chipColor(c) })
    }
  }
  if (room === 'smooth') setPits(s, pitCells)
  const word = String(s.puzzle.value('word') || '')
  showChips(s, chips, labelAt(g, word ? `“${word}”` : ''))
  return ways
}

async function bust(s: S, room: 'table' | 'smooth', why: string): Promise<void> {
  clearOverlay()
  s.sfx('budget_out')
  await s.shake(250, 2)
  await say(s, why)
  resetRun(s, room)
  await s.warp(s.mapId, 'start_front', 'right')
}

def('gym2.step', async (s) => {
  const t = s.ctx.trigger as MapObject | undefined
  if (!t) return
  const room = roomOf(String(t.props.room))
  const g = GRIDS[room]
  const glyph = String(t.props.glyph)
  const x = t.tx
  const y = t.ty
  if (s.flag(solvedFlag(room))) {
    clearOverlay()
    return
  }
  const st = startTile(g)
  const en = endTile(g)
  if (x === st.x && y === st.y) {
    resetRun(s, room)
    s.sfx('select')
    showFrom(s, g, room, x, y, '.')
    return
  }
  const smooth = smoothingOn(s, room)
  const prev = String(s.puzzle.value('prev') || '.')
  const isEnd = x === en.x && y === en.y
  const target = isEnd ? '.' : glyph
  const c = surprise(prev, target, smooth)
  const word = String(s.puzzle.value('word') || '') + (isEnd ? '' : glyph)
  if (c === null) {
    s.puzzle.addCounter('surprise', g.budget + 1)
    await bust(s, room, `“${prev.toUpperCase()}${glyph}”? Not one name in the book has that pair.\fInfinitely surprised! Back to the start.`)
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
    clearOverlay()
    if (room === 'smooth') setPits(s, [])
    s.setFlag(solvedFlag(room))
    s.puzzle.setVar('solved', true)
    s.sfx('gate_open')
    if (room === 'table') {
      await say(s, `You spelled “${capitalise(word)}” for ${total} bits of surprise. The gate opens!`,
        'Every step was a common pair, so nothing on the way surprised the table much.')
    } else {
      await say(s, `“${capitalise(word)}”, ${total} bits. The gate opens!`,
        smooth ? 'Smoothing turned the impossible into the merely unlikely.\fThat was the only way through.'
          : 'A way through without smoothing!\fThe table is impressed. Mostly surprised.')
    }
    return
  }
  const ways = showFrom(s, g, room, x, y, glyph)
  if (ways === 0) await bust(s, room, 'Every pair from here is one nobody has ever seen.\fNowhere to stand! Back to the start.')
})

function roomEnter(room: 'table' | 'smooth') {
  return (s: S) => {
    clearOverlay()
    pits = new Set()
    if (s.flag(solvedFlag(room))) return
    const g = GRIDS[room]
    s.puzzle.showCounter('surprise', 'SURPRISE', g.budget)
    resetRun(s, room)
    if (room === 'smooth') watchSwitch(s, 'smoothing', 'gym2.smoothing_toggled')
  }
}
def('gym2.enter_table', roomEnter('table'))
def('gym2.enter_smooth', roomEnter('smooth'))

/** React to a toggle switch on this map (one listener per switch, replaced on re-entry). */
const switchOff = new Map<string, () => void>()
function watchSwitch(s: S, id: string, script: string): void {
  switchOff.get(id)?.()
  const scene = ow(s) as unknown as { run(id: string): Promise<void> }
  switchOff.set(id, s.puzzle.on((e) => {
    if (e.type === 'switch' && e.id === id) void scene.run(script)
  }))
}

def('gym2.smoothing_toggled', async (s) => {
  if (s.puzzle.value('smoothing')) {
    s.sfx('switch_on')
    await say(s, 'SMOOTHING ON. Every pair gets one imaginary sighting.',
      'Nothing is impossible any more. But the common pairs\fcost a little more. Even “QU”.')
  } else {
    s.sfx('switch_off')
    await say(s, 'SMOOTHING OFF. Pairs nobody has seen are pits again.')
  }
})

// ============================================================================ room 2: sampling
function diceTile(ch: string): { x: number; y: number } {
  for (const [j, row] of DICE_ROWS.entries()) {
    const i = row.indexOf(ch.toUpperCase())
    if (i >= 0) return { x: DICE_ORIGIN.x + i, y: DICE_ORIGIN.y + j }
  }
  return { ...DICE_ORIGIN }
}

const NAMES_FLAG = 'gym2_names'
function wallNames(s: S): string[] {
  const v = s.getFlag(NAMES_FLAG)
  return typeof v === 'string' && v ? v.split(',') : []
}

def('gym2.enter_dice', (s) => {
  watchSwitch(s, 'reroll', 'gym2.reroll_toggled')
})

def('gym2.reroll_toggled', (s) => {
  s.sfx(s.puzzle.value('reroll') ? 'switch_on' : 'switch_off')
  s.toast(s.puzzle.value('reroll') ? 'RE-ROLL LEVER: ON' : 'RE-ROLL LEVER: OFF')
})

def('gym2.dice', async (s) => {
  const p = s.pos('player')
  if (!p || p.x !== DICE_ORIGIN.x || p.y !== DICE_ORIGIN.y) {
    await say(s, 'A big brass die on a plinth.\fStand on the “.” tile in front of it to roll.')
    return
  }
  if (!(await s.yesNo('The die picks your next letter.\nRoll it and ride the table?'))) return
  const fails = Number(s.getFlag('gym2_dice_fails') ?? 0)
  const armed = !!s.puzzle.value('reroll') || fails >= 3
  let rerolls = armed ? (fails >= 3 ? 9 : 1) : 0
  let prev = '.'
  let word = ''
  let overflow = false
  clearOverlay()
  for (;;) {
    s.sfx('skill_sample')
    await s.emote('player', 'dots')
    let next = sampleNext(prev, rng())
    if (rerolls > 0) {
      const shown = next === '.' ? 'the end of the name' : `“${next.toUpperCase()}”`
      if (!(await s.yesNo(`The die says ${shown}. Keep it?\n(The RE-ROLL lever is on.)`))) {
        rerolls--
        s.sfx('skill_sample')
        next = sampleNext(prev, rng())
        s.toast(`RE-ROLLED: ${next === '.' ? 'END' : next.toUpperCase()}`)
      }
    }
    if (next === '.') break
    word += next
    prev = next
    const to = diceTile(next)
    await walkTo(s, 'player', to.x, to.y, false, 'run')
    s.sfx('text')
    showChips(s, [], { x: (DICE_ORIGIN.x + 4.5) * 16, y: (DICE_ORIGIN.y - 1) * 16 - 14, text: `“${capitalise(word)}”` })
    if (word.length >= 10) {
      overflow = true
      break
    }
  }
  await walkTo(s, 'player', DICE_ORIGIN.x, DICE_ORIGIN.y, true, 'run')
  s.face('player', 'up')
  const name = capitalise(word)
  if (name) s.setFlag(NAMES_FLAG, [...wallNames(s), name].slice(-8).join(','))
  if (!word) {
    await say(s, 'The die rolled “end of name” straight away.\fA name with no letters. Very unsurprising. Not very useful.')
  } else if (overflow) {
    await say(s, `“${name}…” The name runs off the end of the table!`, 'Bigrams have no idea how long a name should be.')
  } else {
    await say(s, `The die sampled a name: “${name}”!`,
      isTrainingName(word) ? 'That one is a real name from the book. The table sometimes copies.'
        : 'Nobody in the book is called that. It sounds like a name, though. Almost.')
  }
  const ok = !!word && !overflow && word.length >= 3 && word.length <= 8
  if (s.flag(GYM2_FLAGS.dice)) return
  if (ok) {
    s.setFlag(GYM2_FLAGS.dice)
    s.puzzle.setVar('solved', true)
    s.sfx('gate_open')
    await say(s, `The gate accepts “${name}”.\fThree to eight letters: close enough to a name!`,
      'Plausible is not the same as sensible.\fThe table only knows what usually comes next.')
  } else {
    s.setFlag('gym2_dice_fails', fails + 1)
    await say(s, 'The gate wants a name of three to eight letters. Roll again!')
    if (fails + 1 === 3) await say(s, 'The die looks sorry for you. The RE-ROLL lever will stay on for you from now on.')
  }
})

text('gym2.reroll_plaque',
  'RE-ROLL LEVER\nStep on it to switch it on or off.',
  'While it is on, the die lets you re-roll one letter per ride.\fTo sample is to accept what the odds give you. Mostly.')

def('gym2.wall_of_names', async (s) => {
  const names = wallNames(s)
  if (!names.length) {
    await say(s, 'THE WALL OF NAMES\nEvery name the die makes goes up here.', 'It is empty. Go and make one!')
    return
  }
  await say(s, `THE WALL OF NAMES\n${names.slice(-4).join(', ')}`,
    names.length > 4 ? `Further up: ${names.slice(0, -4).join(', ')}.` : 'Somebody has written underneath: “Shannon’s list is longer.”')
})

// ============================================================================ the leader
def('gym2.leader_intro', async (s) => {
  s.setFlag('gym2_leader_intro')
  if (s.hasBadge('likelihood')) return
  await s.emote('g2_shannon', 'note')
  await line(s, SHANNON, 'Ah! A challenger! You came up through the table, the dice and the zeros.',
    'Come up, come up. Mind the juggling balls. I always lose one.')
})

const POST_LINES: string[][] = [
  ['Information is just surprise you can count.\fYou gave me a lot of it today. Thank you!'],
  ['When I was young I juggled on a unicycle through the halls at work.\fPeople said it was a waste of time. It was excellent practice for this.'],
  ['I once built a little mechanical mouse that learned its way through a maze.\fIt only counted too. It still found the cheese.'],
  ['Go and sample the world, {player}.\fThe best moves are the ones nobody saw coming.'],
]

def('gym2.shannon', async (s) => {
  if (s.hasBadge('likelihood')) {
    const i = Number(s.getFlag('gym2_shannon_line') ?? 0)
    s.setFlag('gym2_shannon_line', i + 1)
    await line(s, SHANNON, ...POST_LINES[i % POST_LINES.length])
    return
  }
  if (s.flag(GYM2_FLAGS.lost)) {
    await line(s, SHANNON, 'Back again! Wonderful. A rematch is just a second sample.',
      'My team answers whatever you used last.\fChange what you say, and you change what they say.')
  } else {
    await line(s, SHANNON,
      'I’m Shannon. I play with odds, letters, juggling balls and unicycles.\fNot all at once. Usually.',
      'My LLMMON know one thing only: what usually comes next.\fThe table on the wall says which reply follows which move.',
      'Whatever you use, they answer from the table. So surprise me!')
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
  // the lesson, in three boxes
  await line(s, SHANNON,
    'Ha! Splendid! Do you see what happened?\fMy team never understood a single move you made.',
    'They counted which move follows which, then rolled the dice on the odds.\fThat is a bigram: the simplest language model there is.',
    'It never understood you. It only counted.\fAnd it still gave you a game! Remember that, when something sounds clever.')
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
/** A gym trainer (talk or sight). `step`: where a trainer blocking the way moves once beaten. */
async function gymTrainer(s: S, id: string, name: string, pre: string[], post: string[], step?: string): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...post)
    return
  }
  if (s.self) s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id, { background: 'gym' })
  if (r.outcome !== 'win') return
  await line(s, name, ...post)
  if (step && s.self && !s.self.endsWith('_side')) await s.move('self', step)
}

def('gym2.edith', (s) => gymTrainer(s, 'gym2_a', 'Juggler Edith',
  ['Juggling is just guessing where the next ball comes down.', 'After A, an N comes down a lot. That’s why the step is cheap!'],
  ['Find the pairs that happen all the time.\fCheap steps add up to a cheap name.']))

def('gym2.ed', (s) => gymTrainer(s, 'gym2_b', 'Gambler Ed',
  ['The house always samples, kid. After L, bet on A or E.', 'Good odds. Never a sure thing.'],
  ['Even a likely letter can lead somewhere silly.\fThat’s sampling: plausible, one letter at a time.'], 'down'))

def('gym2.ada', (s) => gymTrainer(s, 'gym2_c', 'Statistician Ada',
  ['Never seen in the data is not the same as impossible.', 'Ask anyone who’s met a Zyx. Let me show you!'],
  ['Add one to every count and nothing is impossible.\fYou pay for it on every other step, though.'], 'right, down'))

// ============================================================================ hall, plaques and dressing
const GUIDE_LINES = {
  first: [
    'Yo, challenger! Welcome to the Bigram Gym!',
    'Leader Shannon measures everything in surprise.\fA pair that happens half the time costs 1 bit. Rarer pairs cost more.',
    'Upstairs, the floor spells names. Common pairs are cheap.\fHint: the cheap way is not the straight way.',
  ],
  after: ['You beat Shannon! Now you know: the table never understood a thing.\fIt just counted. Pretty good for counting, huh?'],
  again: ['Stuck? Each tile beside you shows its cost in bits.\fGreen is cheap. Red X means that pair never happens.'],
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

text('gym2.table_plaque', 'THE TABLE\nWalk from “.” to “.” on the letters.\fEvery step costs its surprise, in bits.',
  'Common pairs cost little. Rare pairs cost a lot.\fStay under 22 bits and the gate opens.')
text('gym2.smooth_plaque', 'ZERO COUNTS\nA pair nobody has ever seen is a pit.',
  'The book is only two hundred names long. Is “QU” really impossible after an L?')
text('gym2.smoothing_plaque', 'SMOOTHING LEVER\nStep on it to switch smoothing on or off.')
text('gym2.scoreboard', 'The scoreboard reads 3 : 0. Nobody knows which side is which.',
  'Shannon says that’s maximum entropy.')
text('gym2.hall_chalkboard', 'A chalk sketch: a box marked SOURCE, an arrow, a box marked DESTINATION.',
  'In the middle, a squiggle labelled NOISE. Underneath: “Always.”')
text('gym2.leader_chalkboard', 'A two-column table in chalk: YOUR MOVE and MY REPLY.', 'The rows are filled in as you fight.')
text('gym2.plaque_leader', 'BIGRAM GYM\nLeader: Shannon', '“The surprise is where the information is.”')
text('gym2.plaque_badges', 'Challengers who got through: listed by how surprising they were.',
  'The top one just says “a unicycle”.')
text('gym2.dice_decor', 'A brass die on a plinth. All six faces are slightly worn.', 'Fair, then. Probably.')
text('gym2.trophy', 'A trophy: MOST LIKELY TO SUCCEED.\fThe engraving underneath says “(p = 0.54)”.')
