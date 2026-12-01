// Gym 8, the Token Works (Redmond), Leader Rico Sennrich. Karpathy, Zero to Hero 8: "Let's build the GPT Tokenizer".
//
// The idea, done by the player: text is bytes; byte-pair encoding repeatedly fuses the most frequent adjacent pair into
// one new token, every copy at once (Gage 1994; Sennrich, Haddow and Birch 2016 for neural translation); each merge
// makes the text shorter and the vocabulary bigger; models stumble on spelling and on scripts their tokenizer rarely
// saw because they read the chunks, not the letters.
//
//   lobby  the guide (a free lesson: a move with a short name; the leader's rule makes long names cost), the typewriter
//          (your name as the bytes a computer stores), the plaques
//   r1     THE TALLY: "low lower lowest" set letter by letter (14 sorts); the chase (the narrow door) holds 6. The tally
//          board counts every pair that sits side by side; the player stands under a sort and fuses it with the one to
//          its right: every copy fuses, the line closes up, the tally recounts. Three top-pair fuses fit it.
//   r2     THREE PLATES: "tar star start tart" (16 sorts), the chase holds 7, and the press can learn only three new
//          sorts. A line fits if and only if every fuse took a pair the tally ranks first (tokenMath.test proves it for
//          every possible choice); "st" looks like the most English pair on the bed and wastes a plate. Reset to retry.
//   r3     BYTES: the press only knows bytes. "いちご いちご" (strawberry in Japanese, twice): 6 letters, 18 bytes; the
//          chase holds 6. At the door, the strawberry emoji bursts into its four bytes.
//   top    Sennrich: Token Budget (BATTLE_API: his reply is typeset first and its tokens held back; a move that does not
//          fit what is left fails). Badge: Merge (MERGE outside battle). BUILD page 8 "Tokens".
//
// Maps: tools/maps/redmond.py (gym8_*; G8 below mirrors its GY/GX/ROOMS). Maths: tokenMath.ts. Flags: FLAGS.md.

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { registerMusicAlias } from '../systems/music'
import { DEPTH } from '../config'
import {
  R1, R2, R3, STRAWBERRY_EMOJI, countOf, decode, fits, label, loadMerges, merge, nameBytes, pairCounts, platesLeft, roomLine, saveMerges, tokenCount,
  topCount, utf8, hex, type Line, type PressRoom, type Tok,
} from './tokenMath'
import { gfx, group, hud, txt, type Thing } from './waveDraw'
import { leaderRematch } from './postgame'

registerMusicAlias('gym_token', ['gym_wave', 'gym_tower', 'gym'])

/** Mirrors tools/maps/redmond.py: the galley row, its first cell, cells and the chase door per room. */
export const G8 = {
  GY: 5,
  GX: 3,
  rooms: {
    gym8_r1: { room: R1, cells: 16, chase: 18, title: '1: THE TALLY' },
    gym8_r2: { room: R2, cells: 19, chase: 20, title: '2: THREE PLATES' },
    gym8_r3: { room: R3, cells: 19, chase: 20, title: '3: BYTES' },
  } as Record<string, { room: PressRoom; cells: number; chase: number; title: string }>,
}
export const G8_FLAGS = {
  lesson: 'gym8_lesson', guide: 'gym8_guide', badge: 'gym8_badge', lost: 'gym8_lost', typed: 'gym8_typed', emoji: 'gym8_emoji',
  merges: (rid: string) => `${rid}_merges`, open: (rid: string) => `${rid}_open`, seen: (rid: string) => `${rid}_seen`,
  wasted: (rid: string) => `${rid}_wasted`,
} as const
const SEN = 'Sennrich'
const rotate = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `g8_${key}`, pages)
/** A token's label for text (the fonts have no kana): い ち ご read as I CHI GO. */
const ROMAJI: Record<string, string> = { 'い': 'i', 'ち': 'chi', 'ご': 'go' }
const say8 = (t: Tok): string => label(t).replace(/[いちご]/g, (c) => ROMAJI[c]).toUpperCase()

// ============================================================================ glyphs: three kana and a strawberry
// 7x7 bitmaps for the letters the font does not have (drawn as pixels, not text).
const GLYPH: Record<string, string[]> = {
  'い': ['#.....#', '#......', '#.....#', '#.....#', '#....#.', '.#.....', '..#....'],
  'ち': ['..#....', '#####..', '..#....', '.####..', '.#...#.', '.....#.', '.####..'],
  'ご': ['.####.#', '.....#.', '.......', '.......', '#......', '#......', '.#####.'],
}
const BERRY = ['..#.#..', '.#####.', '#######', '#.###.#', '#######', '.#####.', '..###..']
function drawGlyph(gr: Phaser.GameObjects.Graphics, ch: string, x: number, y: number, color: number): void {
  const rows = GLYPH[ch]
  if (!rows) return
  gr.fillStyle(color, 1)
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') gr.fillRect(x + i, y + j, 1, 1) }))
}
function drawBerry(gr: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  BERRY.forEach((r, j) => [...r].forEach((c, i) => {
    if (c !== '#') return
    gr.fillStyle(j < 1 ? 0x48a038 : (i + j) % 3 === 0 ? 0xf8d0b0 : 0xe03838, 1)
    gr.fillRect(x + i * scale, y + j * scale, scale, scale)
  }))
}
/** A token's label in units: kana (drawn), hex pairs and letters (text). */
function units(t: Tok): Array<{ k: 'kana' | 'txt'; v: string; w: number }> {
  const out: Array<{ k: 'kana' | 'txt'; v: string; w: number }> = []
  for (const piece of label(t).match(/[いちご]|[0-9A-F]{2}(?=[0-9A-Fいちご]|$)|./g) ?? []) {
    if (GLYPH[piece]) out.push({ k: 'kana', v: piece, w: 8 })
    else out.push({ k: 'txt', v: piece.toUpperCase(), w: piece.length * 4 })
  }
  return out
}

// ============================================================================ the press rooms
interface RoomState { rid: string; spec: (typeof G8.rooms)[string]; merges: [Tok, Tok][]; line: Line }
function roomState(s: S): RoomState | null {
  const rid = s.state.map
  const spec = G8.rooms[rid]
  if (!spec) return null
  const merges = loadMerges(s.getFlag(G8_FLAGS.merges(rid)))
  return { rid, spec, merges, line: roomLine(spec.room, merges) }
}
/** The galley cells: for each cell index, the token there ([word, index]) or a gap. */
function layout(line: Line): Array<{ w: number; i: number } | null> {
  const cells: Array<{ w: number; i: number } | null> = []
  line.forEach((word, w) => {
    if (w) cells.push(null)
    word.forEach((_, i) => cells.push({ w, i }))
  })
  return cells
}

function drawRoom(s: S, st: RoomState, flash?: Set<string>): void {
  const g: Thing[] = group(s, 'press')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  const { GX, GY } = G8
  const cells = layout(st.line)
  const top = topCount(st.line)
  // the galley: each token a sort on the bed
  for (let c = 0; c < st.spec.cells; c++) {
    const x = (GX + c) * 16
    const y = GY * 16
    const at = cells[c]
    if (!at) {
      gr.fillStyle(0x2c2420, 0.85)
      gr.fillRect(x + 1, y + 2, 15, 13)
      continue
    }
    const t = st.line[at.w][at.i]
    const k = `${at.w}:${at.i}`
    const multi = t.length > (st.spec.room.mode === 'bytes' ? 1 : utf8(label(t)).length > 1 ? 0 : 1)
    gr.fillStyle(flash?.has(k) ? 0xfcf0a0 : multi ? 0xf8d878 : 0xf0e8d0, 1)
    gr.fillRect(x + 1, y + 1, 15, 14)
    gr.fillStyle(0x6c4c28, 1)
    gr.fillRect(x + 1, y + 14, 15, 1)
    // the label: up to two rows of units
    const us = units(t)
    const rows: typeof us[] = [[]]
    let w = 0
    for (const u of us) {
      // A-1 / BUG-3: a row may use the sort's full 16 px pitch, so two hex bytes or two kana share a row and a
      // three-byte token (84 E3 81) shows all of its bytes on two rows
      if (w + u.w > (u.k === 'kana' || rows[rows.length - 1].some((r) => r.k === 'kana') ? 15 : 16) && rows[rows.length - 1].length) {
        rows.push([])
        w = 0
      }
      rows[rows.length - 1].push(u)
      w += u.w
    }
    const shown = rows.length > 2 ? [rows[0], [...rows[1], { k: 'txt' as const, v: '+', w: 4 }]] : rows
    const rh = shown.map((r) => (r.some((u) => u.k === 'kana') ? 8 : 6))
    let yy = y + 1 + Math.floor((14 - rh.reduce((a, b) => a + b, 0)) / 2)
    shown.forEach((r, j) => {
      const rw = r.reduce((a, u) => a + u.w, 0)
      let xx = x + 1 + Math.max(0, Math.floor((15 - rw) / 2))
      for (const u of r) {
        if (u.k === 'kana') drawGlyph(gr, u.v, xx, yy, 0x302018)
        else txt(s, g, xx, yy + (rh[j] === 8 ? 1 : 0), u.v, { color: 0x302018, depth: DEPTH.over + 2, shadow: false })
        xx += u.w
      }
      yy += rh[j]
    })
  }
  // the tally board on the back wall (x 2..7, rows 0..1): the pairs, most frequent first
  // (A-1: one column, whole labels; the board is 96 px wide, room for 22 letters)
  const pcs = pairCounts(st.line).slice(0, 2)
  gr.fillStyle(0x20222e, 1)
  gr.fillRect(2 * 16, 1, 6 * 16, 30)
  txt(s, g, 2 * 16 + 3, 3, 'TALLY', { color: 0xf8d838, depth: DEPTH.over + 2 })
  pcs.forEach((p, i) => {
    const isTop = p.count === top
    txt(s, g, 2 * 16 + 3, 12 + i * 9, `${isTop ? '>' : ' '}${say8(p.a)}+${say8(p.b)} ${p.count}`, { color: isTop ? 0x88f0a0 : 0xfcfaf0, depth: DEPTH.over + 2 })
  })
  if (!pcs.length) txt(s, g, 2 * 16 + 3, 12, 'NO PAIRS LEFT', { color: 0xfcfaf0, depth: DEPTH.over + 2 })
  // the same tally as a screen panel (top right), so it stays in view while you work the galley
  const tg = gfx(s, g, { hud: true })
  const rowsT = pairCounts(st.line).slice(0, 3)
  // (below the screen's middle, clear of the EVAL lamp at the top right and of the galley)
  // (A-1: whole labels, never cut; the panel grows leftwards from a 6 px right margin)
  const ty = 72
  const rowsS = rowsT.map((p) => `${p.count === top ? '>' : ' '}${say8(p.a)}+${say8(p.b)} ${p.count}`)
  const tw = Math.max(64, ...rowsS.map((r) => r.length * 4 + 8))
  const tx = 234 - tw
  tg.fillStyle(0x20222e, 0.95)
  tg.fillRect(tx, ty, tw, 12 + Math.max(1, rowsT.length) * 8)
  txt(s, g, tx + 4, ty + 3, 'TALLY', { hud: true, color: 0xf8d838 })
  if (!rowsT.length) txt(s, g, tx + 4, ty + 12, 'NONE LEFT', { hud: true })
  rowsS.forEach((r, i) => txt(s, g, tx + 4, ty + 12 + i * 8, r, { hud: true, color: rowsT[i].count === top ? 0x88f0a0 : 0xfcfaf0 }))
  // A-1: the galley is wider than the screen, so the whole line is also set as a screen strip under the HUD bar,
  // wrapping inside 228 px: one chip per token, a gap between words
  const lg = gfx(s, g, { hud: true })
  let lx = 6
  let ly = 17
  st.line.forEach((word, wi) => {
    if (wi) lx += 4
    for (const t of word) {
      const str = say8(t)
      const cw = str.length * 4 + 3
      if (lx + cw > 234) {
        lx = 6
        ly += 10
      }
      const multi = t.length > (st.spec.room.mode === 'bytes' ? 1 : utf8(label(t)).length > 1 ? 0 : 1)
      lg.fillStyle(multi ? 0xf8d878 : 0xf0e8d0, 1)
      lg.fillRect(lx, ly, cw, 9)
      lg.fillStyle(0x6c4c28, 1)
      lg.fillRect(lx, ly + 8, cw, 1)
      txt(s, g, lx + 2, ly + 2, str, { hud: true, color: 0x302018, shadow: false })
      lx += cw + 1
    }
  })
  // the chase: its budget over the door
  const n = tokenCount(st.line)
  const ok = fits(st.spec.room, st.line)
  const cx = st.spec.chase * 16
  gr.fillStyle(ok ? 0x205830 : 0x582020, 0.95)
  gr.fillRect(cx - 10, 2, 36, 12)
  txt(s, g, cx + 8, 5, `${n}/${st.spec.room.budget}`, { color: 0xfcfaf0, center: true, depth: DEPTH.over + 2 })
  const parts = [{ t: `LINE ${n} TOKENS`, c: ok ? 0x88f0a0 : 0xfcfaf0 }, { t: `CHASE HOLDS ${st.spec.room.budget}` }]
  if (st.spec.room.plates !== undefined) parts.push({ t: `PLATES ${platesLeft(st.spec.room, st.merges)}`, c: platesLeft(st.spec.room, st.merges) ? 0xfcfaf0 : 0xf85848 })
  parts.push({ t: `VOCAB +${st.merges.length}` })
  hud(s, parts, true)
}

function syncDoor(s: S, st: RoomState): void {
  s.puzzle?.setVar('fit', fits(st.spec.room, st.line))
}

def('g8.room_early', (s) => {
  const st = roomState(s)
  if (!st) return
  drawRoom(s, st)
  syncDoor(s, st)
})
const INTRO: Record<string, string[]> = {
  gym8_r1: ['THE TALLY. Fourteen sorts on the bed: LOW LOWER LOWEST.\fThe chase, the narrow door, holds six.',
    'The tally board counts every pair of sorts side by side.\fStand under a sort and fuse it with the one to its right.',
    'Every copy of that pair fuses at once. Start with the pair\fthe tally ranks first.'],
  gym8_r2: ['THREE PLATES. TAR STAR START TART: sixteen sorts. The chase holds seven.',
    'The press can cast only three new sorts: three fuses, no more.\fSpend them well. The lever on the right starts the line over.'],
  gym8_r3: ['BYTES. This press only knows bytes. ICHIGO, strawberry in Japanese,\fset twice: six letters, three bytes each.',
    'Starting from raw bytes, not letters, is GPT-2’s trick (Radford\fet al., 2019): any text at all can be set, emoji included.',
    'Eighteen bytes. The chase holds six. Fuse the pairs the tally ranks first.'],
}
def('g8.room_enter', async (s) => {
  const st = roomState(s)
  if (!st) return
  drawRoom(s, st)
  syncDoor(s, st)
  if (s.flag(G8_FLAGS.seen(st.rid))) return
  s.setFlag(G8_FLAGS.seen(st.rid))
  s.banner(st.spec.title)
  await say(s, ...INTRO[st.rid])
})

def('g8.bed', async (s) => {
  const st = roomState(s)
  if (!st) return
  const sign = s.ctx.sign as { tx?: number } | undefined
  const c = (sign?.tx ?? 0) - G8.GX
  const at = layout(st.line)[c]
  if (!at) return say(s, 'An empty slot in the galley. The line has closed up past here.')
  const word = st.line[at.w]
  const a = word[at.i]
  const b = word[at.i + 1]
  if (!b) return say(s, `${say8(a)} ends its word. Fuses never cross a space.`)
  const pair = `${say8(a)}${say8(b)}`
  const n = countOf(st.line, a, b)
  const top = topCount(st.line)
  const room = st.spec.room
  if (room.plates !== undefined && platesLeft(room, st.merges) <= 0) {
    return say(s, 'No plates left. The press can’t cast another sort.\fPull the lever on the right to start the line over.')
  }
  const ask = `Fuse ${say8(a)}+${say8(b)}? The tally: ${n}.`
  if (!(await s.yesNo(ask))) return
  const before = tokenCount(st.line)
  const after = merge(st.line, a, b)
  st.merges.push([a, b])
  s.setFlag(G8_FLAGS.merges(st.rid), saveMerges(st.merges))
  st.line = after
  // flash every new sort
  const flash = new Set<string>()
  after.forEach((w, wi) => w.forEach((t, ti) => { if (t.length === a.length + b.length && label(t) === label([...a, ...b])) flash.add(`${wi}:${ti}`) }))
  s.sfx('orb_catch')
  drawRoom(s, st, flash)
  await s.wait(250)
  drawRoom(s, st)
  const now = tokenCount(after)
  const isTop = n === top
  if (isTop) await say(s, `Every ${pair} on the bed fuses at once. The line closes up:\f${before} tokens, now ${now}.`)
  else {
    const best = pairCounts(roomLine(room, st.merges.slice(0, -1)))[0]
    const times = n === 1 ? 'once' : `${n} times`
    await say(s, `${pair} fuses, but it only sat there ${times}.\fThe line goes from ${before} to ${now}.`,
      `The tally had ${say8(best.a)}${say8(best.b)} at ${best.count}.\fThat would have saved more.`)
    if (room.plates !== undefined) s.setFlag(G8_FLAGS.wasted(st.rid))
  }
  if (fits(room, after)) {
    syncDoor(s, st)
    s.sfx('door')
    await say(s, `The line fits the chase: ${now} tokens. The narrow door swings open.`)
    if (st.rid === 'gym8_r3') {
      const fuses = ['no', 'one', 'two', 'three', 'four', 'five', 'six'][st.merges.length] ?? String(st.merges.length)
      await say(s, `Six letters of Japanese took ${fuses} fuses to fit, from eighteen bytes.\fA tokenizer that saw little Japanese never learned those fuses.`)
      // T-8: byte-level merges can cut a character in half; say so when the player's line did
      if (after.some((w) => w.some((t) => decode(t) === null))) {
        await say(s, 'Some of your sorts hold part of a letter. Real tokenizers do that too:it is how a model can write half a letter, then the rest.')
      }
    }
    return
  }
  if (room.plates !== undefined && platesLeft(room, st.merges) <= 0) {
    await say(s, `Out of plates, and the line is still ${now} tokens.\fThe chase holds ${room.budget}.`, 'Pull the lever to start over.\fFuse the pair the tally ranks first, each time.')
  }
})

def('g8.reset', async (s) => {
  const st = roomState(s)
  if (!st) return
  if (!st.merges.length) return say(s, 'A lever marked RESET. The line is already as it started.')
  if (!(await s.yesNo('Pull the lever and start the line over?'))) return
  s.clearFlag(G8_FLAGS.merges(st.rid))
  st.merges = []
  st.line = roomLine(st.spec.room, [])
  s.sfx('door')
  drawRoom(s, st)
  await say(s, 'Clunk. Every sort drops back into its own slot. The plates are clean.')
})

def('g8.tally', async (s) => {
  const st = roomState(s)
  if (!st) return
  const pcs = pairCounts(st.line).slice(0, 5)
  if (!pcs.length) return say(s, 'The tally board: no pairs left to count.')
  await say(s, 'The tally board counts every pair side by side, most first:\f' + pcs.map((p) => `${say8(p.a)}+${say8(p.b)} ${p.count}`).join(', ') + '.')
})

// the emoji at room 3's door: one strawberry, four bytes
def('g8.emoji', async (s) => {
  const g = group(s, 'emoji')
  const gr = gfx(s, g, { hud: true })
  // (BUG-4: opaque, with a frame, so the world tally behind it never shows through)
  gr.fillStyle(0x48bcae, 1)
  gr.fillRect(59, 13, 122, 50)
  gr.fillStyle(0x20222e, 1)
  gr.fillRect(60, 14, 120, 48)
  drawBerry(gr, 74, 24, 3)
  txt(s, g, 120, 18, 'ONE STRAWBERRY EMOJI', { hud: true, center: true })
  await say(s, 'A strawberry emoji on a pedestal. A brass slot beside it:\f“THE BYTE SPLITTER. DROP IN A LETTER.”')
  const bytes = utf8(STRAWBERRY_EMOJI)
  bytes.forEach((b, i) => {
    gr.fillStyle(0xf0e8d0, 1)
    gr.fillRect(102 + i * 18, 28, 16, 16)
    txt(s, g, 110 + i * 18, 33, hex(b), { hud: true, center: true, color: 0x302018, shadow: false })
  })
  s.sfx('orb_throw')
  await say(s, `It bursts into ${bytes.length} bytes: ${bytes.map(hex).join(' ')}. One small picture, four bytes.`, 'Unless a tokenizer learned to fuse them, that is four tokens.\fA plain letter is one byte.')
  group(s, 'emoji')
  s.setFlag(G8_FLAGS.emoji)
})

// ============================================================================ the lobby
def('g8.lobby_enter', () => {})
def('g8.guide', async (s) => {
  const G = 'Guide'
  if (!s.flag(G8_FLAGS.guide)) {
    s.setFlag(G8_FLAGS.guide)
    await line(s, G, 'Welcome to the Token Works! Rico sets type here the old way,\fand teaches the new way.')
    await line(s, G, 'Three press rooms. In each, fuse the most common pair of sorts,\fagain and again, till the line is short enough for the door.')
    await line(s, G, 'His battles have a budget, too. A move costs the tokens of its name,\fset from the Works’ type case.', 'Common pieces like ING are one sort, so they’re cheap.\fOdd spellings go letter by letter. The menu shows each cost.')
    await s.giveItem('big_patch', 1)
  }
  if (!s.flag(G8_FLAGS.lesson)) {
    await line(s, G, 'One free lesson, on the house: a strong move with a short name.\fATTEND for a thinker, MERGE for a bruiser.')
    const r = await s.moveTutor('tutor_redmond', { speaker: G, free: true, greeting: 'Pick a move. Short names fit.' })
    if (r.move) s.setFlag(G8_FLAGS.lesson)
    return
  }
  await s.moveTutor('tutor_redmond', { speaker: G, greeting: 'More lessons? Short names fit. Tokens, please.' })
})
def('g8.typist', (s) => rotate(s, 'typist', [
  ['Try the typewriter! It prints your name the way a computer stores it.'],
  ['Bytes are the bottom layer. Everything else is fused on top.'],
]))
def('g8.typewriter', async (s) => {
  const name = s.state.playerName || 'TRAINER'
  const bytes = nameBytes(name)
  await say(s, `You type your name. The machine clacks and prints a strip:\f${bytes.join(' ')}.`)
  await say(s, `${name}: ${[...name].length} letters, ${bytes.length} bytes.\fA plain letter is one byte. Other scripts take two to four.`)
  if (!s.flag(G8_FLAGS.typed)) {
    s.setFlag(G8_FLAGS.typed)
    await line(s, 'Typist', 'That’s where a tokenizer starts: bytes. Then it fuses pairs.\fA name it sees often might end up one token.')
  }
})
def('g8.statue', (s) => say(s, 'THE TOKEN WORKS. LEADER: RICO SENNRICH.\fThe plinth is a giant sort of type: the letter T.', 'A brass plate on the plinth:\fAN INDEPENDENT GYM, RUN BY THE PRESS ROW PRINTERS.\fNOT PART OF ANY COMPANY.'))
def('g8.lobby_board', (s) => say(s, 'THE TOKEN WORKS: 1 THE TALLY. 2 THREE PLATES. 3 BYTES.\fThen the leader’s press.'))
def('g8.press', (s) => say(s, 'A letterpress, inked and quiet. On the bed, a line of sorts:\fsome single letters, some whole words cast in one block.'))
def('g8.type_case', (s) => say(s, 'A type case. Little drawers for every letter, and a few big ones\ffor whole words: THE, AND, ING.'))
def('g8.top_board', (s) => say(s, 'A board of the leader’s rule: EVERY TURN HOLDS 16 TOKENS.\fMY REPLY IS SET FIRST. WHAT DOESN’T FIT, DOESN’T RUN.'))

// ============================================================================ the leader
// Rico Sennrich (real; STORY_BIBLE §3): only his public work (subword units / BPE for neural translation, 2016). Every
// line he speaks is listed in the Stage 5b report.
def('g8.sennrich', async (s) => {
  if (s.hasBadge('merge')) {
    if (await leaderRematch(s, 'gym8')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    return rotate(s, 'sennrich', [
      ['More merges, shorter text, a bigger vocabulary. Where to stop is a choice,\fnot a law.'],
      ['Bear Creek is east of town. Fuse the boulders and the pass is yours.'],
    ])
  }
  if (s.flag(G8_FLAGS.lost)) await line(s, SEN, 'Back again. Read the meter: what is left after my reply.')
  else {
    await line(s, SEN, 'Welcome to the Token Works. I’m Rico.')
    await line(s, SEN, 'A translator with a fixed list of words is stuck on any word\fnot on the list. Rare words, names, new words.')
    await line(s, SEN, 'Split them into common pieces, and nothing is off the list.\fThat’s what you did on the presses.')
    await line(s, SEN, 'Here, every turn holds sixteen tokens. My reply is set first.\fA move whose name doesn’t fit what’s left doesn’t run.')
  }
  const r = await s.trainerBattle('gym8_leader', { scriptWhiteOut: true })
  if (r.outcome !== 'win') {
    s.setFlag(G8_FLAGS.lost)
    await line(s, SEN, 'The meter told you what fit. Try again when you’re ready.')
    await s.whiteOut()
    return
  }
  await line(s, SEN, 'Short, efficient, and it all fit. Well read.')
  await s.giveBadge('merge', SEN)
  s.setFlag(G8_FLAGS.badge)
  await line(s, SEN, 'With that badge your team can MERGE outside of battle: two boulders\finto one bridge. Bear Creek, east of town, needs exactly that.')
  await s.unlockPage('build_tokens')
  await line(s, SEN, 'Every merge buys a shorter text and costs a bigger vocabulary.\fWhere to stop is a choice. Good luck up the pass.')
})
