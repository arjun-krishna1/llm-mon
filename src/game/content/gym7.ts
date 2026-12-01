// Gym 7, the Attention Gym (Stage 5a, CONTENT-S5A): leader Vaswani, Karpathy's "Let's build GPT".
// Maps: tools/maps/seattle.py (gym7_lobby, gym7_r1..r4, gym7_top; geometry mirrored in G7 below).
// Maths: ./attentionMath.ts (tested). Flags: FLAGS.md (Stage 5a).
//
// The player does self-attention by hand, room by room:
//   1 ONE QUESTION   SAT's statue holds a query ("who sat?"). Four tokens stand on pedestals; the player hangs a
//                    key plate on each from the rack. Asking the statue scores the query against every key at
//                    once; the scores become weights (bars, always summing to 100%) and the beam carries the
//                    weighted value to the door. No keys: a 25% blur. Two ANIMAL plates: a 47/47 split. One,
//                    on CAT: 87%, and the door opens.
//   2 MANY HEADS     One head asked two things at once ("who, and where?") blurs CAT and MAT. The lever splits
//                    it into two heads, each asking one thing; both answers reach the door together.
//   3 THE RESIDUAL HIGHWAY  Five layers each add a letter; RUN sends the door's lesson (the gradient) back west.
//                    A plain layer halves it; a highway (x + layer(x)) hands it back whole. Three plates for five
//                    layers: the player has to find where the lesson still has far to go (layer 1 can stay plain).
//   4 WHERE IN THE SENTENCE  DOG BITES MAN: without positions DOG and MAN tie (a bag of tokens). The door names
//                    the answer it wants ("who bit? MAN", then "who was bitten? MAN"); the player works out the
//                    order of position plaques that makes BITES's head give it.
//   5 NO PEEKING     The causal mask: the second THE guesses the next word. With no curtain it copies MAT (the
//                    answer) and the door refuses; the curtain after it zeroes MAT's weight and the rest
//                    re-normalise to 100%. (An encoder lets every token see every other; GPT, a decoder, looks back.)
// The eight trainers are "the eight heads" (A to H, fictional). The leader's arena rule `attention`: his heads
// attend over the moves you show; repeat one and their focus sharpens (BATTLE_API §10).
//
// Real person (STORY_BIBLE §3): Ashish Vaswani, first author of "Attention Is All You Need" (2017, with seven
// colleagues). His lines are about that work only, credit his colleagues, and give no opinion on anything else.
// The gym's Seattle posting is fiction; nothing says he lives or works there.

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { gfx, group, txt, type Thing } from './highway401'
import { HEADS, R1, R2, R3_BUDGET, R3_LEARN, R3_LETTERS, R3_START, R4, R5, attend, attendMasked, attendR4, lesson, r1Solved, r2Solved, r3Solved, r4Answer, r4Solved, r5Verdict, rackLeft, readOut, type KeyRoom } from './attentionMath'
import { registerMusicAlias } from '../systems/music'
import { location, registerLocation } from '../systems/locations'
import { DEPTH, TILE } from '../config'
import { params } from '../params'
import { leaderRematch } from './postgame'

registerMusicAlias('gym_attention', ['gym_wave', 'gym'])

export const G7 = {
  r1: 'gym7_r1', r2: 'gym7_r2', r3: 'gym7_r3', r4: 'gym7_r4', r4a: 'gym7_r4a', r5: 'gym7_r5', badge: 'gym7_badge', lost: 'gym7_lost',
  k1: 'gym7_r1_keys', k2: 'gym7_r2_keys', split: 'gym7_r2_split', by: 'gym7_r3_by', pl: 'gym7_r4_pl', carry: 'gym7_carry', curtain: 'gym7_r5_curtain',
} as const
/** Pedestal x per room (row 7); tools/maps/seattle.py R1_TOK, R2_TOK, R4_TOK. Room 3: the layers' x. */
const TOK_X: Record<number, number[]> = { 1: [4, 7, 10, 13], 2: [3, 5, 7, 9, 11, 13], 4: [5, 8, 11], 5: [3, 5, 7, 9, 11, 13] }
const STATUE_X: Record<string, number> = { gold1: 8, gold2: 8, rose: 5, cyan: 11, r4: 8 }
const R3_LAYERS = [5, 9, 13, 17, 21]
const VASWANI = 'Vaswani'

const GYM7_MAPS = ['gym7_lobby', 'gym7_r1', 'gym7_r2', 'gym7_r3', 'gym7_r4', 'gym7_r5', 'gym7_top']
{
  const l = location('seattle')
  if (l) registerLocation({ ...l, maps: [...(l.maps ?? []), ...GYM7_MAPS] })
}

const INK = 0x20222e
const PAPER = 0xfcfaf0
const GOLD = 0xf8d838
const ROSE = 0xf08098
const CYAN = 0x60d0e8
const DIM = 0x9098b0

// ============================================================================ state helpers
const list = (s: S, k: string, n: number): string[] => {
  const v = String(s.getFlag(k) ?? '')
  const a = v ? v.split(',') : []
  while (a.length < n) a.push('')
  return a.slice(0, n)
}
const keysOf = (s: S, room: 1 | 2): string[] => list(s, room === 1 ? G7.k1 : G7.k2, room === 1 ? R1.tokens.length : R2.tokens.length)
const setKeys = (s: S, room: 1 | 2, keys: string[]): void => { s.setFlag(room === 1 ? G7.k1 : G7.k2, keys.join(',')) }
const plaques = (s: S): number[] => list(s, G7.pl, 3).map((v) => Number(v) || 0)
const bypass = (s: S): boolean[] => {
  const v = String(s.getFlag(G7.by) ?? '00000')
  return R3_LETTERS.map((_, k) => v[k] === '1')
}
const carry = (s: S): string => String(s.getFlag(G7.carry) ?? '')
const propsOf = (s: S): Record<string, unknown> => ((s.ctx.sign as { props?: Record<string, unknown> } | undefined)?.props ?? {})

// ============================================================================ drawing
function chip(s: S, g: Thing[], x: number, y: number, str: string, col: number, depth = DEPTH.over + 20): void {
  const t = txt(s, g, x, y, str, col, depth + 1, { center: true })
  const r = gfx(s, g, depth)
  r.fillStyle(INK, 0.85)
  r.fillRect(Math.round(x - t.width / 2) - 2, y - 1, t.width + 4, 8)
}

/** Token words above the pedestals, their key plate (or plaque) below, and the weights if a head has asked. */
function drawTokens(s: S, room: 1 | 2 | 4 | 5, weights?: { w: number[]; col: number }[], masked = 0): void {
  const g = group(s, 'tokens')
  const xs = TOK_X[room]
  const tokens = room === 1 ? R1.tokens : room === 2 ? R2.tokens : room === 5 ? R5.tokens : R4.tokens
  const keys = room === 5 ? R5.keys : room === 4 ? plaques(s).map((p) => (p ? `#${p}` : '')) : keysOf(s, room)
  xs.forEach((x, i) => {
    const px = x * TILE + 8
    chip(s, g, px, 5 * TILE + 2, tokens[i], PAPER)
    chip(s, g, px, 8 * TILE + 9, keys[i] || '?', keys[i] ? GOLD : DIM)
    // room 5: the curtain over every token after the first `masked` (0 = no curtain drawn)
    if (masked && i >= masked) {
      const c = gfx(s, g, DEPTH.over + 19)
      c.fillStyle(0x101018, 0.75)
      c.fillRect(px - 9, 5 * TILE, 18, 4 * TILE)
    }
    weights?.forEach((h, k) => {
      const w = h.w[i]
      if (masked && i >= masked) {
        txt(s, g, px, 4 * TILE + 3 - k * 9, '0%', DIM, DEPTH.over + 23, { center: true })
        return
      }
      const by = 4 * TILE + 4 - k * 9
      const bar = gfx(s, g, DEPTH.over + 22)
      bar.fillStyle(INK, 0.85)
      bar.fillRect(px - 8, by - 1, 16, 8)
      bar.fillStyle(0x404868)
      bar.fillRect(px - 7, by + 4, 14, 2)
      bar.fillStyle(h.col)
      bar.fillRect(px - 7, by + 4, Math.max(1, Math.round(14 * w)), 2)
      txt(s, g, px, by - 1, `${Math.round(w * 100)}%`, h.col, DEPTH.over + 23, { center: true })
    })
  })
  drawCarry(s)
}

function drawCarry(s: S): void {
  const g = group(s, 'carry')
  const c = carry(s)
  if (!c) return
  const label = /^\d$/.test(c) ? `PLAQUE #${c}` : `PLATE: ${c}`
  const r = gfx(s, g, 900, true)
  r.fillStyle(INK, 0.9)
  r.fillRect(2, 2, 70, 10)
  txt(s, g, 5, 3, label, GOLD, 901, { hud: true })
}

/** The beam from a statue to the token it reads most, for a beat. */
async function beam(s: S, fromX: number, toX: number, col: number): Promise<void> {
  const g = group(s, 'beam')
  const r = gfx(s, g, DEPTH.over + 15)
  r.lineStyle(2, col, 0.9)
  r.lineBetween(fromX * TILE + 8, 3 * TILE + 8, toX * TILE + 8, 6 * TILE + 8)
  s.sfx('select')
  await s.wait(params.fast ? 20 : 700)
}

// ============================================================================ lobby
def('gym7.enter_lobby', (s) => { s.setHealPoint('sea_center', 'counter') })
def('gym7.guide', async (s) => {
  if (s.flag('gym7_guide')) {
    return eggLine(s, 'gym7_guide_rot', [
      ['Each room is one piece of attention.', 'Ask the statue. Watch the bars. They always add up to 100%.'],
      ['The keys are yours to hang. In a real network they are learned.\fToday, you are the training.'],
      ['Eight heads upstairs, two to a room. They read your moves.\fDon’t use the same one over and over.'],
    ])
  }
  s.setFlag('gym7_guide')
  await line(s, 'Gym Guide', 'Welcome to the Attention Gym! Five rooms, then Vaswani.',
    'Each token in a sentence looks at other tokens\fand decides which ones matter for it.',
    'Each statue holds a QUERY: what one token is looking for.\fEach token offers a KEY: what it is.',
    'The statue compares its query with every key at once.\fGood matches get more weight. The weights add to 100%.',
    'And each token passes on its VALUE, mixed by those weights.\fHere. For the heads upstairs.')
  await s.giveItem('big_patch', 2)
})
def('gym7.statue', (s) => say(s, 'A bust in a spotlight. It is looking at all the busts before it.'))
def('gym7.plaque_leader', (s) => say(s, 'ATTENTION GYM. LEADER: VASWANI.', 'Below, smaller: “Attention Is All You Need.”\fVaswani, Shazeer, Parmar, Uszkoreit,\nJones, Gomez, Kaiser, Polosukhin. 2017.'))
def('gym7.plaque_badges', (s) => say(s, s.flag(G7.badge)
  ? 'ATTENTION BADGE WINNERS. Your name is the newest.\fAbove it, in marker: “Yilong (pending verification)”.'
  : 'ATTENTION BADGE WINNERS. A long list. Room for one more.'))
def('gym7.yilong', (s) => eggLine(s, 'gym7_yilong_rot', [
  ['{player}! I got stuck in room 3 for an hour.', 'I put the highways on the first three layers.\fThe last layers learned. The first one never heard a thing.'],
  ['Grok says attention is all you need.', 'I said Grok also needs a nap. Grok disagreed.'],
]))

// ============================================================================ rooms 1 and 2: keys and heads
function keyRoom(room: 1 | 2): KeyRoom { return room === 1 ? R1 : R2 }

def('gym7.early_r1', (s) => { drawTokens(s, 1) })
def('gym7.enter_r1', async (s) => {
  if (s.flag('gym7_r1_intro')) return
  s.setFlag('gym7_r1_intro')
  await say(s, 'ROOM 1: ONE QUESTION. The statue is SAT, asking: WHO SAT?',
    'Hang a key plate on each token (the rack is by the door),\fthen ask the statue. Watch the bars.')
})
def('gym7.early_r2', (s) => { drawTokens(s, 2) })
def('gym7.enter_r2', async (s) => {
  if (s.flag('gym7_r2_intro')) return
  s.setFlag('gym7_r2_intro')
  await say(s, 'ROOM 2: MANY HEADS. THE CAT SAT ON THE MAT.',
    'The door wants two answers: WHO sat, and WHERE.\fThe gold statue is one head, asking both at once.')
})

def('gym7.rack', async (s) => {
  const room = await currentRoom(s)
  if (room !== 1 && room !== 2) return
  const keys = keysOf(s, room)
  const c = carry(s)
  if (c) {
    if (await s.yesNo(`Put the ${c} plate back on the rack?`)) {
      s.setFlag(G7.carry, '')
      drawTokens(s, room)
    }
    return
  }
  const left = rackLeft(keyRoom(room), keys)
  if (!left.length) return say(s, 'The rack is empty. Every plate is hanging on a token.')
  const i = await s.choice('KEY PLATES. Take one?', [...left, 'LEAVE'])
  if (i < 0 || i >= left.length) return
  s.setFlag(G7.carry, left[i])
  s.sfx('select')
  drawTokens(s, room)
})

async function currentRoom(s: S): Promise<number> {
  const m = s.state.map
  return m === 'gym7_r1' ? 1 : m === 'gym7_r2' ? 2 : m === 'gym7_r4' ? 4 : m === 'gym7_r5' ? 5 : 0
}

def('gym7.token', async (s) => {
  const p = propsOf(s)
  const room = Number(p.room) as 1 | 2 | 4
  const i = Number(p.idx)
  if (room === 4) return plaqueToken(s, i)
  const keys = keysOf(s, room)
  const tok = keyRoom(room).tokens[i]
  const c = carry(s)
  if (c && !/^\d$/.test(c)) {
    const old = keys[i]
    keys[i] = c
    setKeys(s, room, keys)
    s.setFlag(G7.carry, old)
    s.sfx('select')
    drawTokens(s, room)
    if (old) await say(s, `You hang ${c} on ${tok} and take back ${old}.`)
    return
  }
  if (keys[i]) {
    if (await s.yesNo(`${tok} wears the ${keys[i]} plate. Take it off?`)) {
      s.setFlag(G7.carry, keys[i])
      keys[i] = ''
      setKeys(s, room, keys)
      drawTokens(s, room)
    }
    return
  }
  await say(s, `The token ${tok}. Its key hook is empty.`, 'Take a plate from the rack and hang it here.')
})

/** A head asks: bars over every token, the beam to the one it reads most, the verdict. */
async function ask(s: S, room: 1 | 2, head: 'gold1' | 'gold2' | 'rose' | 'cyan'): Promise<void> {
  const keys = keysOf(s, room)
  const tokens = keyRoom(room).tokens
  const w = attend(keys, HEADS[head].wants)
  const col = head === 'rose' ? ROSE : head === 'cyan' ? CYAN : GOLD
  drawTokens(s, room, [{ w, col }])
  const o = readOut(tokens, w)
  await beam(s, STATUE_X[head], TOK_X[room][w.indexOf(Math.max(...w))], col)
  await say(s, HEADS[head].ask)
  if (keys.every((k) => !k)) {
    await say(s, 'No token has a key. Every match scores the same,\fso every token gets the same weight: 25% each.', 'The value it passes on is a quarter of everything. A blur.')
    return
  }
  if (!o.clear) {
    const tied = tokens.filter((_, k) => w[k] >= o.w - 0.01)
    await say(s, `${tied.join(' and ')} match it equally well.`, `The weights split (${Math.round(o.w * 100)}% each). They still add up to 100%.\fA mix of two values. The door can’t read it.`)
    return
  }
  await say(s, `${o.token} matches best: ${Math.round(o.w * 100)}% of the weight.`, `The beam carries ${o.token}’s value to the door.`)
}

def('gym7.statue_ask', async (s) => {
  const p = propsOf(s)
  const room = Number(p.room)
  const head = String(p.head)
  if (room === 4) return askR4(s)
  if (room === 5) return askR5(s)
  if (room === 1) {
    await ask(s, 1, 'gold1')
    if (r1Solved(keysOf(s, 1)) && !s.flag(G7.r1)) {
      s.setFlag(G7.r1)
      s.sfx('door')
      await say(s, 'The door reads CAT. The stairs open.', 'Query: what I want. Key: what you are. Value: what you pass on.')
    }
    return
  }
  const split = s.flag(G7.split)
  if (head === 'gold') {
    if (split) return say(s, 'The gold head is resting. Its question went to the two heads beside it.')
    await ask(s, 2, 'gold2')
    await say(s, 'One head, two questions. Its weights must still add to 100%,\fso CAT and MAT share them.', 'The lever on the left wall splits it.')
    return
  }
  if (!split) return say(s, 'This head is dark. Its plinth reads: SPLIT.')
  await ask(s, 2, head as 'rose' | 'cyan')
  const keys = keysOf(s, 2)
  if (r2Solved(keys, true) && !s.flag(G7.r2)) {
    const both = [attend(keys, HEADS.rose.wants), attend(keys, HEADS.cyan.wants)]
    drawTokens(s, 2, [{ w: both[0], col: ROSE }, { w: both[1], col: CYAN }])
    s.setFlag(G7.r2)
    s.sfx('door')
    await say(s, 'Rose reads CAT. Cyan reads MAT. Both at once.', 'Several heads, each asking its own question.\fThat is multi-head attention. The stairs open.')
  }
})

def('gym7.split_lever', async (s) => {
  if (s.flag(G7.split)) return say(s, 'The lever is down. Two heads now: rose asks WHO, cyan asks WHERE.')
  if (!(await s.yesNo('A lever: SPLIT THE HEAD. Pull it?'))) return
  s.setFlag(G7.split)
  s.sfx('pc_on')
  await s.flash(0xfcfaf0, params.fast ? 10 : 200)
  await say(s, 'The gold statue dims. The rose and cyan busts light up.', 'Rose asks: WHO SAT? Cyan asks: SAT WHERE?')
})

// ============================================================================ room 3: the residual highway
// Forward, every layer adds its letter; the far console RUNs the stream east (A, T, T, E, N, D) and then sends the
// door's lesson (the gradient) back west. Through a plain layer the lesson is multiplied by its slope (0.5); along
// a highway, x + layer(x), the "+" hands it back whole. Three highway plates for five layers: a layer whose
// lesson arrives under 50% can't learn. The decision: which layers need the highway behind them?
function applyR3(s: S): void {
  for (let k = 0; k < R3_LAYERS.length; k++) s.puzzle?.setVar(`g${k}`, true)
  const b = bypass(s)
  const g = group(s, 'r3')
  R3_LAYERS.forEach((x, k) => {
    chip(s, g, (x - 1) * TILE + 8, 3 * TILE + 12, b[k] ? 'HIGHWAY' : 'PLAIN', b[k] ? GOLD : DIM)
    if (b[k]) for (let xx = x - 1; xx <= x + 1; xx++) s.setTile('detail', xx, 8, 'interior:beam_h')
    else for (let xx = x - 1; xx <= x + 1; xx++) s.setTile('detail', xx, 8, 0)
  })
  const used = b.filter(Boolean).length
  const r = gfx(s, g, 900, true)
  r.fillStyle(INK, 0.9)
  r.fillRect(2, 2, 74, 10)
  txt(s, g, 5, 3, `HIGHWAYS ${used}/${R3_BUDGET}`, used > R3_BUDGET ? 0xff8070 : GOLD, 901, { hud: true })
}
/** The run: letters east, then the lesson west with what each layer receives. */
function drawLesson(s: S): void {
  const b = bypass(s)
  const g = group(s, 'r3run')
  const ls = lesson(b)
  R3_LAYERS.forEach((x, k) => chip(s, g, x * TILE + 8, 2 * TILE + 3, `${Math.round(ls[k] * 100)}%`, ls[k] >= R3_LEARN ? 0x60e070 : 0xff8070))
  chip(s, g, 23 * TILE + 8, 2 * TILE - 2, [R3_START, ...R3_LETTERS].join(''), GOLD)
}
def('gym7.early_r3', (s) => applyR3(s))
def('gym7.enter_r3', async (s) => {
  applyR3(s)
  if (s.flag('gym7_r3_intro')) return
  s.setFlag('gym7_r3_intro')
  await say(s, 'ROOM 3: THE RESIDUAL HIGHWAY. A stream runs east\fthrough five layers. Each layer adds a letter to it.',
    'At the far end the console runs it, then sends the door’s lesson\fback west, to every layer. That’s how layers learn.',
    'Only three highway plates. Choose the layers. Then RUN.')
})
def('gym7.bypass', async (s) => {
  const k = Number(propsOf(s).idx)
  const b = bypass(s)
  if (!b[k] && b.filter(Boolean).length >= R3_BUDGET) {
    await say(s, `Layer ${k + 1}: PLAIN. All ${R3_BUDGET} highway plates are in use.`, 'Take one off another layer first.')
    return
  }
  if (!(await s.yesNo(`Layer ${k + 1} is ${b[k] ? 'on the HIGHWAY' : 'PLAIN'}. ${b[k] ? 'Take its plate off' : 'Give it a highway plate'}?`))) return
  b[k] = !b[k]
  s.setFlag(G7.by, b.map((v) => (v ? '1' : '0')).join(''))
  s.sfx('pc_on')
  applyR3(s)
  group(s, 'r3run')
  await say(s, b[k] ? `Layer ${k + 1}: x + layer(x). The stream goes round it,\fand the layer adds its letter on top.` : `Layer ${k + 1}: plain again. Its output is all that goes on.`)
})
def('gym7.meter_r3', async (s) => {
  const b = bypass(s)
  const ls = lesson(b)
  drawLesson(s)
  s.sfx('pc_on')
  await say(s, `RUN. East: the stream spells ${[R3_START, ...R3_LETTERS].join('')}.`, 'West: the door’s lesson goes back, layer by layer.')
  const stuck = ls.map((v, k) => (v < R3_LEARN ? k + 1 : 0)).filter(Boolean)
  if (stuck.length || !r3Solved(b)) {
    await say(s, `Layer ${stuck.join(' and ')} got ${Math.round(Math.min(...ls) * 100)}%. Too faint to learn from.`, 'Each plain layer it passes on the way back halves it.')
    return
  }
  if (!s.flag(G7.r3)) {
    s.setFlag(G7.r3)
    s.sfx('door')
    await say(s, 'Every layer got at least half the lesson. The stairs open.', 'The first layer’s highway would only have helped what lies before it.\fNothing on this floor does.')
  } else await say(s, 'Every layer got at least half the lesson.')
})

// ============================================================================ room 4: positions
// The door asks a question and names the answer it wants; the player works out which order of plaques makes
// BITES's head give it. Part 1 asks "who bit?" (the animal just before BITES) and wants MAN; part 2 asks "who
// was bitten?" (just after) and wants MAN again: the same three tokens, the opposite order.
def('gym7.early_r4', (s) => { drawTokens(s, 4); drawBoard(s) })
def('gym7.enter_r4', async (s) => {
  if (s.flag('gym7_r4_intro')) return
  s.setFlag('gym7_r4_intro')
  await say(s, 'ROOM 4: WHERE IN THE SENTENCE. Three tokens: DOG, BITES, MAN.\fThe board says what the door wants to hear.',
    'The position plaques (1, 2, 3) are on the rack.\fHang them in an order that makes BITES answer.')
})
const part4 = (s: S): number => (s.flag(G7.r4a) ? 1 : 0)
function drawBoard(s: S): void {
  const g = group(s, 'board')
  const q = R4.parts[part4(s)]
  chip(s, g, 8 * TILE + 8, TILE + 3, `${q.ask} THE DOOR WANTS: ${q.want}`, GOLD)
}
def('gym7.board_r4', (s) => {
  const q = R4.parts[part4(s)]
  return say(s, `The board: ${q.ask} The door wants the answer ${q.want}.`, `BITES’s head looks for the animal ${q.rel}.`)
})
def('gym7.plaque_rack', async (s) => {
  const c = carry(s)
  if (c) {
    if (await s.yesNo(`Put plaque #${c} back?`)) { s.setFlag(G7.carry, ''); drawTokens(s, 4) }
    return
  }
  const used = plaques(s)
  const left = [1, 2, 3].filter((n) => !used.includes(n))
  if (!left.length) return say(s, 'The rack is empty. Every plaque is hanging on a token.')
  const i = await s.choice('POSITION PLAQUES. Take one?', [...left.map((n) => `#${n}`), 'LEAVE'])
  if (i < 0 || i >= left.length) return
  s.setFlag(G7.carry, String(left[i]))
  drawTokens(s, 4)
})
async function plaqueToken(s: S, i: number): Promise<void> {
  const pl = plaques(s)
  const c = carry(s)
  const tok = R4.tokens[i]
  if (/^\d$/.test(c)) {
    const old = pl[i]
    pl[i] = Number(c)
    s.setFlag(G7.pl, pl.join(','))
    s.setFlag(G7.carry, old ? String(old) : '')
    s.sfx('select')
    drawTokens(s, 4)
    return
  }
  if (pl[i]) {
    if (await s.yesNo(`${tok} wears plaque #${pl[i]}. Take it off?`)) {
      s.setFlag(G7.carry, String(pl[i]))
      pl[i] = 0
      s.setFlag(G7.pl, pl.join(','))
      drawTokens(s, 4)
    }
    return
  }
  await say(s, `${tok}. Its key reads ${tok === 'BITES' ? 'ACTION' : 'ANIMAL'}. No position yet.`)
}
async function askR4(s: S): Promise<void> {
  const pl = plaques(s)
  const part = part4(s)
  const q = R4.parts[part]
  const w = attendR4(pl, part)
  drawTokens(s, 4, [{ w, col: ROSE }])
  const o = r4Answer(pl, part)
  await beam(s, 8, TOK_X[4][w.indexOf(Math.max(...w))], ROSE)
  await say(s, `BITES asks: ${q.ask} The animal ${q.rel}.`)
  if (!pl[1]) {
    await say(s, 'DOG and MAN are both animals. BITES has no position,\fso “before me” and “after me” mean nothing.', `${Math.round(w[0] * 100)}% and ${Math.round(w[2] * 100)}%. To attention, a sentence is a bag of tokens.`)
    return
  }
  if (!o.clear) return say(s, `No animal sits ${q.rel}. The weights split.`)
  const order = R4.tokens.map((t, k) => ({ t, p: pl[k] })).filter((x) => x.p).sort((a, b) => a.p - b.p).map((x) => x.t).join(' ')
  if (!r4Solved(pl, part)) {
    await say(s, `In the order ${order}, it reads ${o.token}: ${Math.round(o.w * 100)}%.`, `The door wants ${q.want}. Change the order.`)
    return
  }
  await say(s, `${order}: it reads ${o.token}, ${Math.round(o.w * 100)}%.`)
  if (!part) {
    s.setFlag(G7.r4a)
    s.sfx('pc_on')
    await s.flash(0xfcfaf0, params.fast ? 10 : 200)
    drawBoard(s)
    await say(s, 'Click. The board changes: WHO WAS BITTEN? The door wants: MAN.', 'Same three tokens. Now MAN has to come after BITES.')
    return
  }
  if (!s.flag(G7.r4)) {
    s.setFlag(G7.r4)
    s.sfx('door')
    await say(s, 'Same tokens, opposite order, opposite meaning.\fOnly the positions told them apart. The stairs open.')
  }
}

// ============================================================================ room 5: no peeking (the causal mask)
def('gym7.early_r5', (s) => { drawTokens(s, 5, undefined, curtain(s) < 6 ? curtain(s) : 0) })
const curtain = (s: S): number => Number(s.getFlag(G7.curtain) ?? 6)
def('gym7.enter_r5', async (s) => {
  drawTokens(s, 5, undefined, curtain(s) < 6 ? curtain(s) : 0)
  if (s.flag('gym7_r5_intro')) return
  s.setFlag('gym7_r5_intro')
  await say(s, 'ROOM 5: NO PEEKING. THE CAT SAT ON THE MAT.',
    'The statue is the second THE. Its job: guess the word after it,\fthe way a GPT writes, one word at a time.',
    'The curtain lever decides how many tokens it may look at.')
})
def('gym7.curtain', async (s) => {
  // curtain positions: after token k (k = 1..4: CAT, SAT, ON, the second THE), or none
  const after = [1, 2, 3, 4]
  const opts = [...after.map((k) => `AFTER ${R5.tokens[k]}${k === 4 ? ' (2ND)' : ''}`), 'NO CURTAIN', 'LEAVE']
  const i = await s.choice('Drop the curtain after which token?', opts)
  if (i < 0 || i === opts.length - 1) return
  const visible = i < after.length ? after[i] + 1 : 6
  s.setFlag(G7.curtain, visible)
  s.sfx('pc_on')
  drawTokens(s, 5, undefined, visible < 6 ? visible : 0)
  await say(s, visible === 6 ? 'The curtain rolls up. The statue can see every token.' : `The curtain drops after ${R5.tokens[visible - 1]}. Tokens behind it are hidden.`)
})
async function askR5(s: S): Promise<void> {
  const v = curtain(s)
  const w = attendMasked(v)
  drawTokens(s, 5, [{ w, col: CYAN }], v < 6 ? v : 0)
  const o = readOut(R5.tokens, w)
  await beam(s, 11, TOK_X[5][w.indexOf(Math.max(...w))], CYAN)
  await say(s, 'The second THE asks: WHAT COMES NEXT?')
  const verdict = r5Verdict(v)
  if (verdict === 'peeked') {
    await say(s, `It looks straight at MAT: ${Math.round(w[5] * 100)}%. “Next word: MAT!”`, 'The door: NO PEEKING. When it writes, MAT isn’t written yet.\fA guess that copies the answer learns nothing.')
    return
  }
  if (verdict === 'blind') {
    await say(s, 'The curtain hides the statue’s own token. It can’t see where it is.', 'A token may look at itself and everything before it.')
    return
  }
  if (verdict === 'clueless') {
    await say(s, `Hidden: ${R5.tokens.slice(v).join(' ')}. Its weights spread over what’s left.`, `Best clue: ${o.token}, ${Math.round(o.w * 100)}%. Not enough to guess from.`)
    return
  }
  await say(s, `MAT is hidden: its weight is 0%. The rest re-normalise to 100%.`, `It leans on ${o.token} (${Math.round(o.w * 100)}%): after ON THE comes a place.`)
  if (!s.flag(G7.r5)) {
    s.setFlag(G7.r5)
    s.sfx('door')
    await say(s, '“Next word: a place.” The door accepts an honest guess.', 'That curtain is the causal mask: in a GPT every token gets\fone, so it only ever looks back. The stairs open.')
  }
}

def('gym7.board_r1', (s) => say(s, 'A chalkboard: QUERY vs KEY = MATCH.\nMATCHES, THEN SOFTMAX, GIVE WEIGHTS.', 'Underneath: “weights always add up to 1. always.”'))
def('gym7.board_r2', (s) => say(s, 'A chalkboard: ONE HEAD, ONE QUESTION.', 'Underneath: “want two things? use two heads.”'))
def('gym7.board_r3', (s) => say(s, 'A chalkboard: x + layer(x).', '“the + hands the gradient back whole.”', '“a superhighway for the lesson.”'))
def('gym7.board_r5', (s) => say(s, 'A chalkboard: a triangle of ticks, each row one token longer.', '“each token sees itself and the ones before.”', '“the rest: weight 0.”'))

// ============================================================================ the eight heads
const HEADS8: Record<string, { id: string; name: string; pre: string[]; post: string[]; after: string[] }> = {
  g7_amara: { id: 'gym7_a', name: 'Head Amara', pre: ['I’m head A. We read your moves.', 'Use the same one twice and we’ll see it coming.'], post: ['You never gave me one move to lock onto.'], after: ['Plates on tokens, then ask the statue. One plate per token.'] },
  g7_bo: { id: 'gym7_b', name: 'Head Bo', pre: ['Head B. My focus sharpens every time you repeat.'], post: ['Spread out. Like a flat softmax.'], after: ['Two ANIMAL plates? The statue splits its weight between them.'] },
  g7_cyrus: { id: 'gym7_c', name: 'Head Cyrus', pre: ['Head C. Two heads are better than one. I’m one.'], post: ['Two heads. Both looking the wrong way.'], after: ['One head asked two things blurs both. Pull the lever.'] },
  g7_dita: { id: 'gym7_d', name: 'Head Dita', pre: ['Head D! My weights always add up to one.', 'So do yours. Let’s see how you spend them.'], post: ['One loss. It adds up.'], after: ['Rose asks who. Cyan asks where. Hang the keys so both are sure.'] },
  g7_emeka: { id: 'gym7_e', name: 'Head Emeka', pre: ['Head E. I guard the highway. Mostly I just stand here.'], post: ['The highway carried you through.'], after: ['A layer on the highway adds to the stream: x + layer(x).', 'The + passes the lesson back whole.'] },
  g7_freya: { id: 'gym7_f', name: 'Head Freya', pre: ['Head F. I guard the far end. The lesson comes back through here.'], post: ['Your lesson came back louder than mine.'], after: ['Every plain layer on the way back halves the lesson.', 'Put the highways where the lesson still has far to go.'] },
  g7_goran: { id: 'gym7_g', name: 'Head Goran', pre: ['Head G. Dog bites man is not news.', 'Man bites dog is. Order matters. Battle!'], post: ['Order mattered. I forgot mine.'], after: ['Without positions, attention sees a bag of words.', 'Ask: who has to sit just before BITES?'] },
  g7_hana: { id: 'gym7_h', name: 'Head Hana', pre: ['Head H, the last of the eight. Vaswani is upstairs.', 'Show me you can keep a head guessing.'], post: ['Eight heads, and none of us saw that.'], after: ['He reads your moves too. Vary them, and he can’t focus.'] },
}
def('gym7.trainer', async (s) => {
  const h = s.self ? HEADS8[s.self] : undefined
  if (!h) return
  if (s.flag(`trainer_${h.id}_defeated`)) return line(s, h.name, ...h.after)
  if (s.self) s.face('self', 'player')
  await line(s, h.name, ...h.pre)
  const r = await s.trainerBattle(h.id, { background: 'gym_attention' })
  if (r.outcome !== 'win') return
  await line(s, h.name, ...h.post)
})

// ============================================================================ the leader
def('gym7.early_top', (s) => { if (s.flag(G7.badge)) s.face('g7_vaswani', 'down') })
def('gym7.leader_intro', (s) => line(s, VASWANI, 'You came through all five rooms. Come up.'))
def('gym7.dais', (s) => say(s, 'A dais in four spotlights. Every beam points at the middle.'))
const POST: string[][] = [
  ['In the encoder, every token looks at every other one.\fIn a decoder like GPT, each token looks only back.'],
  ['Without positions, attention reads a bag of words.\fOrder has to be added in.'],
  ['The residual stream is what lets you stack many layers.\fEach one adds a little.'],
]
def('gym7.vaswani', async (s) => {
  if (s.flag(G7.badge)) {
    if (await leaderRematch(s, 'gym7')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    const i = Number(s.getFlag('gym7_vaswani_line') ?? 0)
    s.setFlag('gym7_vaswani_line', i + 1)
    return line(s, VASWANI, ...POST[i % POST.length])
  }
  s.face('self', 'player')
  if (s.flag(G7.lost)) {
    await line(s, VASWANI, 'Welcome back. Same arena. Spread your moves out.\fShall we?')
  } else {
    await line(s, VASWANI,
      'Hello, {player}. I’m Ashish Vaswani. Welcome to the Attention Gym.',
      'Downstairs you hung the keys yourself.\fIn a real network they are learned.',
      'My LLMMON attend to the moves you show them.\fUse one again and again, and their focus sharpens.',
      'A move they are focused on, they see coming.\fWatch the bars. Shall we?')
  }
  const r = await s.trainerBattle('gym7_leader', { scriptWhiteOut: true, background: 'gym_attention' })
  if (r.outcome !== 'win') {
    s.setFlag(G7.lost)
    await line(s, VASWANI, 'A good fight. Rest, and come back.')
    await s.whiteOut()
    return
  }
  s.resumeMapMusic()
  await line(s, VASWANI,
    'Well played. My heads never found one thing to lock onto.',
    'Queries, keys and values. Many heads at once. A feed-forward\flayer after each. A residual stream. Positions.',
    'Stack those blocks, and you have a Transformer.\fMask what comes later, and it can write.',
    'My colleagues and I described it in 2017, for translation.\fThe lecture builds a small one that writes text.',
    'This is yours.')
  await s.giveBadge('attention', VASWANI)
  s.setFlag(G7.badge)
  if (await s.unlockPage('build_attention')) await s.wait(params.fast ? 100 : 1400)
  await line(s, VASWANI,
    'With the Attention Badge your team can ATTEND:\ftravel at once to any town you have visited.',
    'From the FIELD menu. Then the ferry to Redmond is yours.')
})

