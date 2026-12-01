// Gym 6: the Wave Tower in Waterloo (STORY_BIBLE §5). Leader Aäron van den Oord.
// Maps: tools/maps/waterloo.py (gym6_lobby, gym6_f1..f4, gym6_hard, gym6_top). Numbers: waveMath.ts
// (locked by content/__tests__/waveMath.test.ts, which also proves each floor's way through is unique).
//
// HOW THIS GYM TEACHES (Zero to Hero 6, "building a WaveNet" - by doing)
//
//  2F ONE LAYER, OR A TREE. Eight tones (blocks numbered 1..8 by TIME) stand scattered on pedestals,
//    wired into one big mixer: ONE layer that takes all eight at once. On arrival it is running: the
//    screen shows only a blocky outline (the wave through one narrow layer, three levels: up, middle,
//    down) and the tower's test score (waveMath MIXER_TEST, a real tiny experiment: one layer with all
//    eight at once vs three layers fusing two at a time, on songs neither practised on). The player
//    fuses blocks two at a time (A on one, A on another): two neighbours in time (3 and 4) fuse and the
//    screen draws a joined line over them; a pair fuses with the pair beside it (1-2 + 3-4), and so on
//    up to one block of eight: the clean wave and the tree's score; the door opens. The fuser only takes
//    neighbours in time of the same width (the lecture's FlattenConsecutive(2)): 1 and 5 stand side by
//    side on the floor as a lure and JAM it ("fuse each with the one next to it first"), as does a 2
//    with a 1. Splitting undoes one fuse; the red pad undoes all. The only whole is the aligned tree
//    (proved exhaustively in waveMath.test.ts). The aha: don't squeeze it all through one layer at once;
//    fuse neighbours, then fuse what you fused.
//  3F HOW FAR CAN YOU HEAR. A listener on the top level of four. Each level's stairs skip 1, 2, 4
//    or 8 steps (wave_stair_dN), and the floor draws the tree from the listener down to the sixteen
//    inputs: an input lights only if a path of stairs reaches it. Plain 1-step stairs everywhere
//    (the start) hear 5 of 16. The rack holds what can be swapped in; LISTEN plays the song. Reach
//    is not enough (2, 2, 4, 8 reaches 17 and hears every other input). 2F's rule carries up: a
//    level fuses a GROUP with the group right beside it, so its skip is the width of the groups
//    below (1, then 2, 4, 8) and every node holds a solid run. Any order of 1, 2, 4, 8 hears all
//    sixteen (the set never depends on order: 1 + 1 + 2 + 4 + 8 = 16), and the floor says so; but
//    8, 4, 2, 1 makes the middle levels combs with holes (drawn red, "COMB 8 16"), and the door
//    wants the tree. Only 1, 2, 4, 8 bottom to top opens it. The aha: each level doubles the run.
//  4F SHAPES. Two fusing machines. Blocks come up a pipe; each level fuses them in groups (a dial:
//    OFF, 2, 3, 4, 6, 8, 12); a group that does not divide what arrives JAMS (the leftovers glow
//    red, "1 LEFT OVER"); a level costs as many parts as its group, and the rack is short. Machine A
//    (8 tones, 6 parts) starts on one giant fuse of 8: too many parts. Machine B (12 tones, 7 parts)
//    starts on pairs: the pipe reads 12, 6, 3, and the third level jams with 1 left over; the player
//    reads the 3 and sets that level to 3. Every count on every pipe is printed. The aha: watch the
//    shapes, and small fusers stacked hear as far as one wide fuse for fewer parts (WaveNet's point).
//  5F THE GAUNTLET. The tower must sing the next note from what it has heard. Its song is two
//    phrases that match for seven notes and differ only in the eighth (D or E); which one comes is
//    decided eight notes back. The player wires three sockets (bottom to top) under a parts budget
//    (a pair layer 1, 2, 4 or 8 apart costs 2; the wide fuser, all eight at once, costs 8 of 6), then
//    walks: on each step the tower lays ONE tile, its prediction, and every other lane is a drop. A
//    tower that cannot hear eight back (the start: 1, 1, 1, four back) lays D where the song says E on
//    the eighth step and the tile gives way. A wiring that skips past the group below (4, 2, 1) jams
//    before the first note (3F's rule). 1, 2, 4 hears 1..8 back and walks all sixteen. Only that
//    wiring works (waveMath.test.ts). Once solved every lane is laid, so the floor can be crossed
//    both ways. The floor combines 2F (fuse in pairs), 3F (doubling runs) and 4F (budget).
//  B1 HARD MODE (optional, off the lobby). The same listener, but the fusers join THREE at a time:
//    27 inputs, three levels, dials 1, 2, 3, 4, 6, 9. Only 1, 3, 9 hears every input. Prize: a
//    Checkpoint.
//  LEADER. van den Oord's arena rule `receptive_field` (both sides): damaging hits of one type on
//    back-to-back turns fuse - 2 in a row a pair, 4 a pair of pairs, 8 the whole wave (his arena:
//    x1.1 / x3.5 / x5, INTEG-S4; the tower trainers' x1.2 / x1.35 / x1.5). The field is the side's: it holds
//    through a faint and through your own quiet turns. A quiet turn - a status move (it breaks before anyone
//    moves), an item, or a switch-in - breaks the OTHER side's field; another type restarts your own. The panel
//    shows both fields as eight cells that join into pairs and quads; the move menu marks each move KEEPS
//    YOURS / RESTARTS YOURS / BREAKS HIS; the plate says STATUS/ITEM/SWITCH: BREAKS HIS. He (leader AI) goes
//    quiet to break yours at three cells; the sensible line is the same. Leader balance (BATTLE_API.md):
//    37 / 38 / 40 / 42 (INTEG-S4), held items, one Big Patch; gated in progression.test.ts "Act 2+ leaders".
//  Then BUILD page 6 "Fusing context", the Wave Badge, and DILATE taught in the steam tunnels.
//
// Every floor's state is in flags (FLAGS.md, Stage 4b) and redrawn on entry (onEnterEarly), so save /
// Continue mid-floor resumes exactly (5F's walk restarts at the panel). Nothing is a hold-a-key or
// timing solution; every dial, stair and fuse can be undone; hints escalate after two failures.

import { DEPTH } from '../config'
import { params } from '../params'
import { def, line, say, type S } from './util'
import { blankTexture, bump, chip, gfx, group, hud, num, objProp, txt, type Thing } from './waveDraw'
import {
  F1_TONES, F1_WAVE, F2, F3, F4, HARDM, MIXER_TEST, NOTES, combAt, decodeBlocks, encodeBlocks, f1Solved, f1Start, f2Left, f4Comb, fuse,
  fuseCheck, gauntlet, heardCount, heardInputs, holdsLabel, label, lags, level, members, outline, runMachine, screen, size, songAt,
  reach, treeLevels, type Note, type Socket, type ToneBlock, f4Cost, hardSolved,
} from './waveMath'
import { leaderRematch } from './postgame'

const OORD = 'van den Oord'
const GUIDE = 'Tower Tech Lu'
export const GYM6_FLAGS = { f1: 'gym6_f1', f2: 'gym6_f2', f3a: 'gym6_f3a', f3: 'gym6_f3', f4: 'gym6_f4', hard: 'gym6_hard', lost: 'gym6_oord_lost' } as const
const F = {
  blocks: 'gym6_f1_blocks', sel: 'gym6_f1_sel', mushOn: 'gym6_f1_mush', fails1: 'gym6_f1_fails', noise1: 'gym6_f1_noise', jam1: 'gym6_f1_jam',
  dils: 'gym6_f2_dils', fails2: 'gym6_f2_fails',
  ga: 'gym6_f3_a', gb: 'gym6_f3_b', fails3: 'gym6_f3_fails',
  socks: 'gym6_f4_socks', step: 'gym6_f4_step', fails4: 'gym6_f4_fails',
  hdils: 'gym6_hard_dils', hprize: 'gym6_hard_prize', hfails: 'gym6_hard_fails',
} as const

const GOLD = 0xf8d838
const RED = 0xff7060
const GREEN = 0x98e088
const CYAN = 0x58d8e8
const PINK = 0xf890d0
const DIM = 0x8890a0
const PAPER = 0xfcfaf0
const LV_COL = [0xc8c8d8, CYAN, GOLD, PINK]

async function opened(s: S, flag: string): Promise<void> {
  s.setFlag(flag)
  s.puzzle.setVar(flag, true)
  s.sfx('gate_open')
  await s.wait(params.fast ? 50 : 400)
}
const listOf = (s: S, k: string, d: number[]): number[] => {
  const v = String(s.getFlag(k) ?? '').split(',').filter((x) => x !== '').map(Number)
  return v.length === d.length && v.every((n) => Number.isFinite(n)) ? v : [...d]
}

// ============================================================================ lobby
def('gym6.guide', async (s) => {
  if (s.hasBadge('wave')) {
    await line(s, GUIDE, 'The Wave Badge! The whole tower is humming in tune.', 'If you’re looking for him, he’s outside the steam-tunnel hut.\fSouth of the rowhouses.')
    return
  }
  if (s.flag('gym6_guide') && s.flag(GYM6_FLAGS.f4)) {
    await line(s, GUIDE, 'You walked the fifth floor! The lift’s yours now:\fstraight up to the top, no stairs.')
    return
  }
  if (s.flag('gym6_guide')) {
    const i = bump(s, 'gym6_guide_rot')
    const pages = [
      ['Upstairs the tones come in a heap. Watch the screen on the wall:\fit shows what the tower can make of them.'],
      ['The basement is the hard room. Same listener, but the fusers\ftake THREE at a time. Count in threes down there.'],
      ['Every floor has a red pad or a way to undo.\fNothing up there can trap you. Try things!'],
    ]
    await line(s, GUIDE, ...pages[i % pages.length])
    return
  }
  s.setFlag('gym6_guide')
  await line(s, GUIDE,
    'Welcome to the Wave Tower! I’m Lu. I keep the speakers dusted.',
    'The tower is one long question: how do you hear a long way back\fwithout one enormous ear?',
    'Each floor answers a piece of it. The leader is on the sixth.',
    'Here. Towers are hard on a team, and the snow is worse.')
  await s.giveItem('big_patch', 1)
})
def('gym6.plaque_leader', (s) => say(s, 'WAVE TOWER\nLeader: van den Oord', 'GYM MOTTO: Fuse it gradually.'))
def('gym6.plaque_badges', async (s) => {
  if (!s.hasBadge('wave')) return say(s, 'BADGE HOLDERS', '“Yilong” (pending). Scratched underneath:\n“here first, obviously”.')
  await say(s, 'BADGE HOLDERS', '{player}. Freshly engraved; the brass is still warm.',
    '“Yilong” (pending). Fresh scratches:\n“3F: 1, 2, 4, 8. 4F: next.”')
})
// The lift (L-5): "the lift is for the speakers" until 5F is solved; then it runs to the top.
def('gym6.early_lobby', async (s) => {
  if (s.flag(GYM6_FLAGS.f4)) await s.swapStamp('elevator_open', 9, 0, { tileset: 'interior' })
})
def('gym6.lift_sign', (s) => say(s, s.flag(GYM6_FLAGS.f4) ? 'THE LIFT. Up to the sixth floor.\fThe doors stand open for you now.' : 'THE LIFT. A sign: “SPEAKERS ONLY.\nChallengers, please use the stairs.”'))
// After the badge: Yilong in the lobby, on his way up (he is fought in Act 3, not here).
def('gym6.yilong', async (s) => {
  const Y = 'Yilong'
  if (!s.flag('gym6_yilong_talk')) {
    s.setFlag('gym6_yilong_talk')
    await line(s, Y, 'You beat him? Already? ...Okay. Okay. I’m going up.', 'The plaque still says pending. Not for long.\fProbably.')
    return
  }
  const i = bump(s, 'gym6_yilong_rot')
  const pages = [
    ['One, two, four, eight. I KNEW that.', 'I was testing the stairs.'],
    ['Don’t post that I’m still on the third floor.', 'I’ll post it later. From the fourth.'],
  ]
  await line(s, Y, ...pages[i % pages.length])
})
def('gym6.statue', (s) => say(s, 'A statue of a jellyfish whose tendrils join in pairs,\fthen pairs of pairs, up into one bell.', 'The plinth reads: EACH LAYER HEARS TWICE AS FAR.'))
def('gym6.scope', (s) => say(s, 'An oscilloscope. A clean green wave rolls across it,\fover and over, never quite the same.'))
def('gym6.speaker', (s) => say(s, 'A speaker cabinet. It hums a low note,\fthen the note an octave above, then the next.'))

// ============================================================================ 2F: one layer, or a tree
/** Where each tone's pedestal is (mirrors F1HOME in waterloo.py). A block sits on the home of its first tone. */
const F1HOME: Record<number, { x: number; y: number }> = {
  5: { x: 4, y: 5 }, 2: { x: 6, y: 5 }, 7: { x: 8, y: 5 }, 4: { x: 10, y: 5 }, 1: { x: 4, y: 8 }, 6: { x: 6, y: 8 }, 3: { x: 8, y: 8 }, 8: { x: 10, y: 8 },
}
const blocks1 = (s: S): ToneBlock[] => decodeBlocks(s.getFlag(F.blocks)) ?? f1Start()
const anchor = (b: ToneBlock): number => members(b)[0]
const SCREEN = { x: 3 * 16 + 2, y: 2, w: 10 * 16 - 4, h: 28 }
const T = MIXER_TEST
/** The screen's captions sit just under it (on the wall's foot), so the wave itself is never covered. */
const CAP_Y = SCREEN.y + SCREEN.h + 2

function drawScreen1(s: S, list: ToneBlock[], mode: 'live' | 'gate'): void {
  const g = group(s, 'screen')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  gr.fillStyle(0x10141c, 1)
  gr.fillRect(SCREEN.x - 2, SCREEN.y - 1, SCREEN.w + 4, SCREEN.h + 2)
  gr.lineStyle(1, 0x48bcae, 1)
  gr.strokeRect(SCREEN.x - 1.5, SCREEN.y - 0.5, SCREEN.w + 3, SCREEN.h + 1)
  const colW = SCREEN.w / F1_TONES
  const mid = SCREEN.y + 14
  const yOf = (v: number) => Math.round(mid - v * 3.3)
  gr.fillStyle(0x283040)
  gr.fillRect(SCREEN.x, mid, SCREEN.w, 1)
  if (mode === 'gate') {
    // one narrow layer, all eight at once: only a coarse outline gets through (three levels: up, middle, down)
    const m = outline()
    gr.fillStyle(PINK, 0.9)
    m.forEach((v, i) => {
      const x = Math.round(SCREEN.x + colW * i + 2)
      const y = yOf(v)
      gr.fillRect(x, Math.min(y, mid), Math.round(colW) - 4, Math.max(2, Math.abs(y - mid)))
    })
    // the real wave, faint, for comparison
    F1_WAVE.forEach((v, i) => { gr.fillStyle(0x7880a0, 1); gr.fillRect(Math.round(SCREEN.x + colW * (i + 0.5)) - 1, yOf(v) - 1, 2, 2) })
    chip(s, g, SCREEN.x + 34, CAP_Y, '1 LAYER, 8 AT ONCE', PINK, 0x10141c, DEPTH.over + 3)
    chip(s, g, SCREEN.x + SCREEN.w - 30, CAP_Y, `TEST ${T.flat}% RIGHT`, PINK, 0x10141c, DEPTH.over + 3)
    return
  }
  const cells = screen(list)
  // loose tones: dim dots; fused blocks: a joined line, brighter per level
  for (const b of list) {
    const m = members(b)
    const lv = level(b)
    if (size(b) > 1) {
      gr.lineStyle(lv >= 3 ? 2 : 1, LV_COL[lv], 1)
      gr.beginPath()
      m.forEach((t, i) => { const x = SCREEN.x + colW * (t - 0.5); if (i) gr.lineTo(x, yOf(F1_WAVE[t - 1])); else gr.moveTo(x, yOf(F1_WAVE[t - 1])) })
      gr.strokePath()
    }
  }
  cells.forEach((c, i) => {
    const x = Math.round(SCREEN.x + colW * (i + 0.5))
    gr.fillStyle(c.kind === 'raw' ? 0x7880a0 : LV_COL[c.level])
    gr.fillRect(x - 1, yOf(F1_WAVE[i]) - 1, 2, 2)
    txt(s, g, x, SCREEN.y + SCREEN.h - 7, String(i + 1), { color: 0x8890a8, center: true, depth: DEPTH.over + 2, shadow: false })
  })
  const solved = f1Solved(list)
  if (solved) {
    chip(s, g, SCREEN.x + 40, CAP_Y, '3 LAYERS, 2 AT A TIME', GREEN, 0x10141c, DEPTH.over + 3)
    chip(s, g, SCREEN.x + SCREEN.w - 30, CAP_Y, `TEST ${T.tree}% RIGHT`, GREEN, 0x10141c, DEPTH.over + 3)
  } else {
    const top = Math.max(0, ...list.map(level))
    chip(s, g, SCREEN.x + SCREEN.w - 24, CAP_Y, top ? `LEVEL ${top} OF 3` : 'LOOSE TONES', top ? LV_COL[top] : DIM, 0x10141c, DEPTH.over + 3)
  }
}

function drawBlocks1(s: S, list: ToneBlock[]): void {
  const g = group(s, 'blocks')
  const sel = num(s, F.sel, 0)
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  // the pedestals (empty ones too)
  for (const h of Object.values(F1HOME)) {
    gr.fillStyle(0x30284a, 1)
    gr.fillRect(h.x * 16 + 1, h.y * 16 + 11, 14, 4)
  }
  for (const b of list) {
    const h = F1HOME[anchor(b)]
    const x = h.x * 16
    const y = h.y * 16
    const lv = level(b)
    const tall = 9 + lv * 2
    gr.fillStyle(0x20222e, 1)
    gr.fillRect(x + 1, y + 15 - tall - 1, 14, tall + 2)
    gr.fillStyle(lv ? 0x2c4a60 : 0x484868, 1)
    gr.fillRect(x + 2, y + 15 - tall, 12, tall)
    gr.fillStyle(LV_COL[lv], 1)
    gr.fillRect(x + 2, y + 15 - tall, 12, 2)
    // the tone's own wiggle on the block's face
    const m = members(b)
    gr.fillStyle(PAPER, 1)
    m.forEach((t, i) => {
      const px = x + 3 + Math.round((i * 10) / Math.max(1, m.length - 1 || 1))
      gr.fillRect(Math.min(x + 12, px), y + 9 - Math.round(F1_WAVE[t - 1] * 0.8), 1, 1)
    })
    if (sel === anchor(b)) {
      gr.lineStyle(1, GOLD, 1)
      gr.strokeRect(x + 0.5, y + 15 - tall - 1.5, 15, tall + 3)
    }
    chip(s, g, x + 8, y + 15 - tall - 11, label(b), sel === anchor(b) ? GOLD : lv ? LV_COL[lv] : PAPER, 0x20222e, DEPTH.shadow - 1)
  }
}

function placeBlocks1(s: S, list: ToneBlock[]): void {
  const key = blankTexture(s, 'g6_blk')
  for (let t = 1; t <= F1_TONES; t++) s.despawnProp(`g6b_${t}`)
  for (const b of list) {
    const h = F1HOME[anchor(b)]
    s.spawnProp(`g6b_${anchor(b)}`, key, h.x, h.y, { solid: true, script: 'gym6.block_f1', w: 1, h: 1 })
  }
}

function drawF1(s: S, setProps = true): void {
  const list = blocks1(s)
  if (setProps) placeBlocks1(s, list)
  drawBlocks1(s, list)
  drawScreen1(s, list, s.flag(F.mushOn) && !s.flag(GYM6_FLAGS.f1) ? 'gate' : 'live')
  const sel = num(s, F.sel, 0)
  const sb = list.find((b) => anchor(b) === sel)
  hud(s, s.flag(GYM6_FLAGS.f1) ? [] : [{ t: `BLOCKS ${list.length}`, c: CYAN }, ...(sb ? [{ t: `PICKED ${label(sb)}`, c: GOLD }] : [])])
  // the mixer ring glows while it runs
  const g = group(s, 'mixer')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const on = s.flag(F.mushOn) && !s.flag(GYM6_FLAGS.f1)
  gr.lineStyle(1, on ? PINK : 0x585868, 1)
  gr.strokeCircle(14 * 16 + 8, 6 * 16 + 8, 13)
  chip(s, g, 14 * 16 + 8, 4 * 16 + 4, on ? 'ONE LAYER' : 'MIXER', on ? PINK : DIM, 0x20222e, DEPTH.shadow - 1)
}

def('gym6.early_f1', (s) => {
  // a floor saved by an older build with a block of strangers starts over (those fuses are refused now)
  if (s.getFlag(F.blocks) && !decodeBlocks(s.getFlag(F.blocks))) s.clearFlag(F.blocks)
  if (!s.flag('gym6_f1_intro')) s.setFlag(F.mushOn)
  drawF1(s)
})
def('gym6.enter_f1', async (s) => {
  drawF1(s)
  if (!s.flag('gym6_f1_intro') && !s.flag(GYM6_FLAGS.f1)) {
    s.setFlag('gym6_f1_intro')
    s.sfx('tamper_glitch')
    await say(s, 'Eight tones, numbered by when they play, stand on pedestals.\fCables run from every one into the big mixer.')
    await lookAtScreen(s, true)
    await say(s, 'The mixer is one layer: it takes all eight at once, in one step.\fOn the screen: a blocky outline. The door upstairs stays shut.')
  }
})

/** Look up at the screen on the north wall for a moment (it is off camera from the lower pedestals). */
async function lookAtScreen(s: S, long = false): Promise<void> {
  const p = s.pos('player')
  if (!p || p.y <= 5 || params.fast) return
  await s.cameraPan(0, -(p.y - 4), 350)
  await s.wait(long ? 1600 : 700)
  await s.cameraReset(300)
}

def('gym6.block_f1', async (s) => {
  const id = String(s.ctx.prop ?? '')
  const t = Number(id.replace('g6b_', ''))
  const list = blocks1(s)
  const b = list.find((x) => anchor(x) === t)
  if (!b) return
  if (s.flag(GYM6_FLAGS.f1)) return say(s, `Block ${label(b)}: all eight tones, fused in pairs of pairs.\fIt hums the whole wave.`)
  const sel = num(s, F.sel, 0)
  if (sel === t) {
    s.setFlag(F.sel, 0)
    s.sfx('cancel')
    drawF1(s, false)
    return
  }
  const a = sel ? list.find((x) => anchor(x) === sel) : undefined
  if (!a) {
    const opts = size(b) > 1 ? ['PICK IT', 'SPLIT IT', 'LEAVE IT'] : ['PICK IT', 'LEAVE IT']
    const what = size(b) === 1 ? `Tone ${t}.` : `Block ${label(b)}: ${size(b)} tones, fused.`
    const i = await s.choice(`${what}\nPick it to fuse with another?`, opts, { cancelIndex: opts.length - 1 })
    if (opts[i] === 'PICK IT') {
      s.setFlag(F.sel, t)
      s.sfx('select')
      drawF1(s, false)
    } else if (opts[i] === 'SPLIT IT' && Array.isArray(b)) {
      const next = [...list.filter((x) => x !== b), b[0], b[1]]
      s.setFlag(F.blocks, encodeBlocks(next))
      s.sfx('switch_off')
      drawF1(s)
    }
    return
  }
  // fuse the picked block (a) with this one (b)
  const check = fuseCheck(a, b)
  if (check !== 'ok') {
    bump(s, check === 'size' ? F.jam1 : F.noise1)
    bump(s, F.fails1)
    s.setFlag(F.sel, 0)
    drawF1(s, false)
    s.sfx('bump')
    await s.shake(150, 1)
    if (check === 'size') await say(s, 'The fuser jams!', `${label(a)} is ${size(a)} wide; ${label(b)} is ${size(b)}.`, 'Its two jaws are the same width. Fuse blocks of the same size.')
    else {
      const [lo, hi] = [members(a), members(b)].sort((x, y) => x[0] - y[0])
      const between = hi[0] - lo[lo.length - 1] - 1
      const gap = between === 1 ? 'one tone comes' : `${between} tones come`
      await say(s, 'The fuser jams!', `${label(a)} and ${label(b)} stand side by side on the floor,\fbut not in time: ${gap} between them.`,
        'It only fuses neighbours in time. Fuse each with the one\fright next to it first.')
    }
    return
  }
  s.setFlag(F.mushOn, false)
  s.clearFlag(F.mushOn)
  const made = fuse(a, b)
  const next = [...list.filter((x) => x !== a && x !== b), made]
  s.setFlag(F.blocks, encodeBlocks(next))
  s.setFlag(F.sel, 0)
  s.sfx('orb_catch')
  await s.flash(0xc0f8ff, 120)
  drawF1(s)
  await lookAtScreen(s)
  if (f1Solved(next)) {
    s.sfx('graph_solved')
    await say(s, 'The last two fuse. Eight tones, built up in pairs of pairs.', 'On the screen: the whole wave, clean from end to end.\fThe door upstairs slides open.')
    await opened(s, GYM6_FLAGS.f1)
    drawF1(s)
    await say(s, 'The screen flashes the tower’s test: 80 new songs,\f“steady or jumpy?”',
      `One layer, all eight at once: ${T.flat}% right.\fThree layers, two at a time: ${T.tree}% right.`,
      'Each fuse only had to handle two things.\fThe one big layer had to untangle all eight in one step.')
    return
  }
  if (level(made) >= 1 && !s.flag('gym6_f1_firstpair')) {
    s.setFlag('gym6_f1_firstpair')
    await say(s, `${label(made)}: a short clean line appears on the screen over ${members(made).length} tones.`)
  }
})

def('gym6.mixer', async (s) => {
  if (s.flag(GYM6_FLAGS.f1)) return say(s, `THE MIXER. Unplugged. A sticker on it:\f“ONE LAYER, ALL AT ONCE: TOO MUCH\nIN ONE STEP. TEST: ${T.flat}%.”`)
  const list = blocks1(s)
  if (list.some((b) => size(b) > 1)) {
    await say(s, 'THE MIXER: it only takes loose tones.', 'Split your blocks, or step on the red pad, to feed it again.')
    return
  }
  if (!(await s.yesNo('THE MIXER: one layer. Feed it all eight tones at once?'))) return
  s.setFlag(F.mushOn)
  s.setFlag(F.sel, 0)
  bump(s, F.fails1)
  s.sfx('tamper_glitch')
  await s.shake(200, 1)
  drawF1(s, false)
  await lookAtScreen(s)
  await say(s, 'Eight tones into one narrow layer, all in one step.\fOut comes a blocky outline: up, middle, down.',
    `The detail is gone. On the tower’s test it gets ${T.flat}% right.\fThe door stays shut.`)
})
def('gym6.screen_f1', async (s) => {
  if (s.flag(GYM6_FLAGS.f1)) return say(s, 'THE SCREEN: one clean wave, end to end.', `3 LAYERS, 2 AT A TIME. TEST: ${T.tree}% RIGHT.`)
  if (s.flag(F.mushOn)) return say(s, 'THE SCREEN: a blocky outline. One layer took all eight\fat once and kept only up, middle and down.', `1 LAYER, 8 AT ONCE. TEST: ${T.flat}% RIGHT.`)
  await say(s, 'THE SCREEN: dots for loose tones, joined lines where they are fused.\fThe brighter the line, the bigger the block.')
})
def('gym6.reset_f1', async (s) => {
  if (s.flag(GYM6_FLAGS.f1)) return
  if (!s.getFlag(F.blocks) && !num(s, F.sel, 0)) return
  s.clearFlag(F.blocks)
  s.setFlag(F.sel, 0)
  s.sfx('select')
  drawF1(s)
  s.toast('TONES BACK ON THEIR PEDESTALS')
})
def('gym6.board_f1', async (s) => {
  const fails = num(s, F.fails1, 0)
  await say(s, 'The board: a row of eight dots, then one bracket over all eight\fat once, labelled “1 LAYER”. It is crossed out.')
  await say(s, `THE TOWER’S TEST: 160 songs of high and low notes.\fSteady (pairs repeat) or jumpy? Practise on 80, test on 80.`,
    `1 layer, 8 at once (${T.flatKnobs} knobs): ${T.flatPractice}% on practice,\f${T.flat}% on new songs. It learned them by heart.`,
    `3 layers, 2 at a time (${T.treeKnobs} knobs): ${T.tree}% on new songs.\fThe question is built like the tree: neighbours, then the whole.`)
  if (fails >= 2) await say(s, 'Under it, smaller: brackets over 1-2, 3-4, 5-6, 7-8...\fand a bracket over each two brackets.')
  if (num(s, F.noise1, 0) >= 1) await say(s, 'In the corner: “NEIGHBOURS IN TIME. Not neighbours on the floor.”')
  if (num(s, F.jam1, 0) >= 1) await say(s, 'And: “The jaws are the same width: 1 with 1, 2 with 2.”')
})

// ============================================================================ 3F: how far can you hear
const ROWS2 = [10, 8, 6, 4] // layer rows: level 1 .. level 4 (the listener's)
const IN_Y = 12
const inX = (t: number) => 1 + t // input t (1..16) at x = 2..17
const dils2 = (s: S): number[] => listOf(s, F.dils, F2.start)

async function drawStairs2(s: S, dils: number[]): Promise<void> {
  for (let k = 0; k < 4; k++) {
    const row = ROWS2[k]
    for (let x = 19; x <= 26; x++) await s.setTile('ground', x, row, 'interior:floor_wave')
    await s.swapStamp(`wave_stair_d${dils[k]}`, 19, row, { tileset: 'interior' })
  }
}
/**
 * The listener's tree, from the top down to the inputs. A level whose node holds a comb with holes
 * (waveMath treeLevels 'gap': its skip jumps past the group beside it) is drawn in red, and so is
 * everything above it: the groups it fused were not neighbours.
 */
function drawTree(s: S, groupName: string, dils: number[], n: number, kernel: number, rows: number[], inY: number, xOf: (t: number) => number, upTo = n): void {
  const g = group(s, groupName)
  const gr = gfx(s, g, { depth: DEPTH.shadow - 3 })
  const tl = treeLevels(dils, kernel)
  // every node faintly; then the listener's tree
  for (let k = 0; k <= rows.length; k++) {
    const y = k === 0 ? inY : rows[k - 1]
    for (let t = 1; t <= n; t++) {
      gr.fillStyle(0x3c3460, 1)
      gr.fillRect(xOf(t) * 16 + 7, y * 16 + 7, 2, 2)
    }
  }
  let nodes = new Set<number>([n])
  for (let k = rows.length - 1; k >= 0; k--) {
    const d = dils[k] || 0
    const yTop = rows[k] * 16 + 8
    const yBot = (k === 0 ? inY : rows[k - 1]) * 16 + 8
    const comb = tl[k]?.fuse === 'gap'
    const col = comb ? RED : CYAN
    const below = new Set<number>()
    for (const t of nodes) {
      for (let j = 0; j < kernel; j++) {
        const u = t - j * d
        if (u < 1 || (j > 0 && !d)) continue
        below.add(u)
        gr.lineStyle(comb ? 2 : 1, col, 0.9)
        gr.lineBetween(xOf(t) * 16 + 8, yTop, xOf(u) * 16 + 8, yBot)
      }
      gr.fillStyle(col, 1)
      gr.fillCircle(xOf(t) * 16 + 8, yTop, 2.5)
    }
    nodes = below
  }
  const heard = heardInputs(dils, n, kernel)
  for (let t = 1; t <= n; t++) {
    const lit = heard[t - 1] && t >= n - upTo + 1
    const x = xOf(t) * 16
    gr.fillStyle(0x20222e, 0.9)
    gr.fillRect(x + 2, inY * 16 + 2, 12, 12)
    gr.fillStyle(lit ? GOLD : 0x403a58, 1)
    gr.fillRect(x + 3, inY * 16 + 3, 10, 10)
    txt(s, g, x + 8, inY * 16 + 5, String(t), { center: true, color: lit ? 0x20222e : 0xa8a0c8, depth: DEPTH.shadow - 2, shadow: false })
  }
}

/** The chip beside a level: its skip, and what one node there holds ("RUN 13-16" or "COMB 8 16"). */
function levelChip(s: S, g: Thing[], x: number, y: number, k: number, dils: number[], n: number, kernel: number, top: boolean): void {
  const l = treeLevels(dils, kernel)[k]
  const what = l.fuse === 'gap' ? `COMB ${holdsLabel(l.holds, n)}` : `RUN ${holdsLabel(l.holds, n)}`
  chip(s, g, x, y, `SKIP ${dils[k]}`, top ? GOLD : CYAN)
  chip(s, g, x, y + 9, what, l.fuse === 'gap' ? RED : l.fuse === 'overlap' ? DIM : GREEN)
}

async function drawF2(s: S, upTo: number = F2.inputs): Promise<void> {
  const d = dils2(s)
  await drawStairs2(s, d)
  drawTree(s, 'tree2', d, F2.inputs, 2, ROWS2, IN_Y, inX, upTo)
  const g = group(s, 'sockets2')
  ROWS2.forEach((row, k) => levelChip(s, g, 22 * 16 + 8, row * 16 - 14, k, d, F2.inputs, 2, k === 3))
  const left = f2Left(d)
  chip(s, g, 23 * 16 + 8, 10 * 16 + 6 + 16, `RACK 1:${left[1]} 2:${left[2]} 4:${left[4]} 8:${left[8]}`, PAPER)
  const n = heardCount(d, F2.inputs)
  const comb = combAt(d)
  hud(s, s.flag(GYM6_FLAGS.f2) ? [] : [{ t: `HEARS ${n} OF ${F2.inputs}`, c: n === F2.inputs ? GREEN : GOLD }, { t: `STAIRS ${d.join(' ')}`, c: CYAN }, ...(comb ? [{ t: `COMB AT LEVEL ${comb}`, c: RED }] : [])], true)
}

def('gym6.early_f2', async (s) => { await drawF2(s) })
def('gym6.enter_f2', async (s) => {
  await drawF2(s)
  if (!s.flag('gym6_f2_intro') && !s.flag(GYM6_FLAGS.f2)) {
    s.setFlag('gym6_f2_intro')
    await say(s, 'Sixteen tones along the floor. Four levels of stairs above them,\fand a listener at the top.',
      'Each level fuses two groups from the level below: the one right\fbelow it, and one a few steps back. The stairs set how far back.',
      'Downstairs you fused neighbours. Here too: a level should fuse a\fgroup with the group right beside it, so each holds a solid RUN.',
      'A gold tile is a tone the listener can hear. Five of sixteen.\fThe stairs up open when it hears the whole song, in runs.')
  }
})

def('gym6.socket_f2', async (s) => {
  const k = Number(objProp(s, 'level') ?? 0)
  const d = dils2(s)
  if (s.flag(GYM6_FLAGS.f2)) return say(s, `LEVEL ${k + 1}: stairs that skip ${d[k]}.`, 'Locked in. The listener hears everything.')
  const left = f2Left(d)
  const kinds = F2.kinds.filter((v) => v === d[k] || left[v] > 0)
  const labels = kinds.map((v) => { const tag = v === d[k] ? 'IN' : `${left[v]} LEFT`; return `SKIP ${v} (${tag})` })
  const name = k === 3 ? 'TOP LEVEL' : k === 0 ? 'LEVEL 1 (BOTTOM)' : `LEVEL ${k + 1}`
  const i = await s.choice(`${name}: skips ${d[k]}.\nInstall stairs that skip...`, [...labels, 'LEAVE IT'], { cancelIndex: labels.length })
  if (i < 0 || i >= kinds.length || kinds[i] === d[k]) return
  d[k] = kinds[i]
  s.setFlag(F.dils, d.join(','))
  s.sfx('block_land')
  await drawF2(s)
})
def('gym6.rack_f2', async (s) => {
  const left = f2Left(dils2(s))
  await say(s, `THE RACK. Spare stairs: skip 1 x${left[1]}, skip 2 x${left[2]},\fskip 4 x${left[4]}, skip 8 x${left[8]}.`, 'Swap them in at the plaques beside each level.')
})
def('gym6.listen', async (s) => {
  const d = dils2(s)
  if (s.flag(GYM6_FLAGS.f2)) return say(s, 'THE LISTENER. It hears all sixteen tones: runs of 2, 4, 8, 16,\fone level per doubling.')
  if (!(await s.yesNo('THE LISTENER. Play the song and see what it hears?'))) return
  s.sfx('gate_open')
  for (let u = 1; u <= F2.inputs; u++) {
    await drawF2(s, u)
    if (heardInputs(d, F2.inputs)[F2.inputs - u]) s.sfx('counter_tick')
    await s.wait(params.fast ? 5 : 70)
  }
  const n = heardCount(d, F2.inputs)
  const comb = combAt(d)
  const f = n === F2.inputs && !comb ? 0 : bump(s, F.fails2)
  if (n === F2.inputs && !comb) {
    s.sfx('graph_solved')
    await say(s, 'Every tile lights. The listener hears all sixteen.', `Skips of ${d.join(', ')}: each level fuses the run below with the run\fright beside it, so the runs grow 2, 4, 8, 16.`)
    await opened(s, GYM6_FLAGS.f2)
    await drawF2(s)
    await say(s, 'Four levels, sixteen tones. With plain stairs it would take fifteen.')
    return
  }
  if (n === F2.inputs) {
    // every tile lights, but the tree is a comb: the same set, built from strangers (any order of 1, 2, 4, 8 hears all sixteen)
    const l = treeLevels(d)[comb - 1]
    s.sfx('bump')
    await say(s, `Every tile lights: skips of ${d.join(', ')} reach all sixteen too.\fIn any order, 1 + ${d.join(' + ')} = 16 steps back.`,
      `But level ${comb} skips past the group right beside it.\fOne node there holds tones ${holdsLabel(l.holds, F2.inputs)}: a comb, not a run.`,
      'The stairs stay shut. Downstairs’ rule: fuse a group with the one\fright beside it. Small skips first, then each level doubles.')
    if (f >= 2) await say(s, 'Scribbled on the plinth:', '“Level 1 groups are 1 wide.\nLevel 2 groups are 2 wide...”')
    return
  }
  const reachN = reach(d)
  const holes = reachN >= F2.inputs
  await say(s, `It hears ${n} of ${F2.inputs}.`, holes ? `It reaches back past all sixteen... but with holes: some tones fall\fbetween the stairs. Far is not the same as everything.`
    : `It only reaches ${reachN} back. Every level of stairs adds its skip, no more.`)
  if (f === 2) await say(s, 'Scribbled on the plinth: “What if each\nlevel skipped further than the last?”')
  if (f >= 3) await say(s, 'The scribble goes on: “Each level doubles. One, two, four...”')
})
def('gym6.board_f2', async (s) => {
  await say(s, 'The board: a tree of dots, each joined to two below it.', '“Plain stairs: every level hears ONE more step.”')
  await say(s, '“A level’s neighbours are the GROUPS below it.”', '“Level 1 fuses tones 1 apart. Level 2\nfuses pairs: it skips 2. Then 4, 8.”')
  if (num(s, F.fails2, 0) >= 2) await say(s, 'Underneath: “Doubling stairs: every level hears TWICE as far.”')
})

// ============================================================================ 4F: shapes
const MACH = { a: { x: 5, dialX: 3, k: F.ga, M: F3.A, name: 'A' }, b: { x: 15, dialX: 17, k: F.gb, M: F3.B, name: 'B' } } as const
type MachId = keyof typeof MACH
const LVROW = [9, 7, 5]
const groupsOf = (s: S, id: MachId): number[] => listOf(s, MACH[id].k, MACH[id].M.start)
const gName = (g: number): string => (g === 0 ? 'OFF' : g === 2 ? 'PAIRS' : `${g}s`)

function drawMachine(s: S, id: MachId): void {
  const c = MACH[id]
  const gs = groupsOf(s, id)
  const r = runMachine(c.M.inputs, gs, c.M.budget)
  const g = group(s, `mach_${id}`)
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const cx = c.x * 16 + 8
  // the pipe
  gr.fillStyle(0x20222e, 1)
  gr.fillRect(cx - 5, 3 * 16 + 4, 10, 8 * 16)
  gr.fillStyle(0x3a3460, 1)
  gr.fillRect(cx - 3, 3 * 16 + 6, 6, 8 * 16 - 4)
  // counts on the pipe between levels: into L1 (row 10), into L2 (8), into L3 (6), out (4)
  const ys = [10, 8, 6, 4]
  ys.forEach((y, i) => {
    const v = r.counts[i]
    const jamHere = r.jamAt === i + 1
    if (v === undefined) {
      chip(s, g, cx, y * 16 + 4, '-', DIM)
      return
    }
    chip(s, g, cx, y * 16 + 4, String(v), i === 3 ? (r.ok ? GREEN : v === 1 ? GREEN : GOLD) : jamHere ? RED : PAPER)
  })
  // the fusers on each level, with their dial setting
  LVROW.forEach((row, k) => {
    const on = gs[k] > 0
    const jam = r.jamAt === k + 1
    gr.fillStyle(jam ? RED : on ? CYAN : 0x585868, 1)
    gr.fillRect(cx - 7, row * 16 + 6, 14, 4)
    chip(s, g, c.dialX * 16 + 8, row * 16 - 9, gName(gs[k]), on ? CYAN : DIM)
    if (jam) chip(s, g, cx + (id === 'a' ? 26 : -26), row * 16 + 4, `${r.leftover} LEFT OVER`, RED)
  })
  chip(s, g, cx, 12 * 16 + 2, `PARTS ${r.cost}/${c.M.budget}`, r.overBudget ? RED : GREEN)
  chip(s, g, cx, 2 * 16 + 4, r.ok ? 'OUT: 1' : 'OUT', r.ok ? GREEN : DIM)
}
function drawF3(s: S): void {
  drawMachine(s, 'a')
  drawMachine(s, 'b')
  const id: MachId = s.flag(GYM6_FLAGS.f3a) ? 'b' : 'a'
  const r = runMachine(MACH[id].M.inputs, groupsOf(s, id), MACH[id].M.budget)
  hud(s, s.flag(GYM6_FLAGS.f3) ? [] : [{ t: `MACHINE ${MACH[id].name}`, c: CYAN }, { t: `PARTS ${r.cost}/${MACH[id].M.budget}`, c: r.overBudget ? RED : GREEN }], true)
}

def('gym6.early_f3', (s) => drawF3(s))
def('gym6.enter_f3', async (s) => {
  drawF3(s)
  if (!s.flag('gym6_f3_intro') && !s.flag(GYM6_FLAGS.f3)) {
    s.setFlag('gym6_f3_intro')
    await say(s, 'A fusing machine. Tones come up the pipe from the hopper;\feach level fuses what arrives in groups. Each pipe shows a count.',
      'Machine A’s dials are set to one giant fuse: all eight at once.\fThe rack holds 6 parts. A level costs as many parts as its group.')
  }
})

async function checkMachine(s: S, id: MachId): Promise<void> {
  const c = MACH[id]
  const r = runMachine(c.M.inputs, groupsOf(s, id), c.M.budget)
  drawF3(s)
  if (r.ok) {
    s.sfx('graph_solved')
    await s.flash(0xc0f8ff, 150)
    const path = r.counts.join(', ')
    if (id === 'a') {
      await say(s, `Machine A runs: ${path}. One block comes out of the top.`, `${r.cost} parts of ${c.M.budget}. The shutter to machine B rolls up.`)
      await opened(s, GYM6_FLAGS.f3a)
      drawF3(s)
      await say(s, 'Machine B: twelve tones, 7 parts.\nIts dials are set like A’s answer: all pairs.')
      return
    }
    await say(s, `Machine B runs: ${path}. One block out of the top.`, 'The shapes fit at every level. The stairs up unlock.')
    await opened(s, GYM6_FLAGS.f3)
    drawF3(s)
    return
  }
  const f = bump(s, F.fails3)
  if (r.overBudget) await say(s, `It needs ${r.cost} parts; the rack has ${c.M.budget}.`, 'The machine won’t start.', r.counts.length === 2 ? 'One giant fuser is a big machine.' : 'Wide fusers are expensive. Small ones, stacked, are cheap.')
  else if (r.jamAt) await say(s, `Level ${r.jamAt} jams: ${r.counts[r.counts.length - 1]} arrive, in groups of ${groupsOf(s, id)[r.jamAt - 1]}.\f${r.leftover} left over. Read the count on the pipe.`)
  else await say(s, `${r.counts[r.counts.length - 1]} blocks come out of the top. The output wants one.`)
  if (f === 2) await say(s, 'A sticker: “Read the count on the pipe\nbelow. Pick a group that divides it.”')
}

def('gym6.dial_f3', async (s) => {
  const id = String(objProp(s, 'machine') ?? 'a') as MachId
  const row = Number(objProp(s, 'row') ?? 9)
  const k = LVROW.indexOf(row)
  if (k < 0) return
  if ((id === 'a' && s.flag(GYM6_FLAGS.f3a)) || (id === 'b' && s.flag(GYM6_FLAGS.f3))) return say(s, `MACHINE ${MACH[id].name}, LEVEL ${k + 1}: ${gName(groupsOf(s, id)[k])}. It runs.`)
  const gs = groupsOf(s, id)
  const labels = F3.options.map((v) => (v === 0 ? 'OFF' : `GROUPS OF ${v}`))
  const i = await s.choice(`LEVEL ${k + 1} (now ${gName(gs[k])}).\nFuse what arrives in...`, [...labels, 'LEAVE IT'], { cancelIndex: labels.length })
  if (i < 0 || i >= F3.options.length || F3.options[i] === gs[k]) return
  gs[k] = F3.options[i]
  s.setFlag(MACH[id].k, gs.join(','))
  s.sfx('switch_on')
  await checkMachine(s, id)
})
def('gym6.hopper_f3', async (s) => {
  const id = String(objProp(s, 'machine') ?? 'a') as MachId
  await say(s, `MACHINE ${MACH[id].name}'s HOPPER: ${MACH[id].M.inputs} tones, waiting to go up.`)
})
def('gym6.out_f3', async (s) => {
  await say(s, 'THE OUTPUT. It wants exactly one block: everything fused into one.')
})
def('gym6.pipe_f3', async (s) => {
  const id = String(objProp(s, 'machine') ?? 'a') as MachId
  const r = runMachine(MACH[id].M.inputs, groupsOf(s, id), MACH[id].M.budget)
  const jam = r.jamAt ? `, then a jam (${r.leftover} left over)` : ''
  await say(s, `THE PIPE: ${r.counts.join(', then ')}${jam}.`)
})
def('gym6.board_f3', async (s) => {
  await say(s, 'The board: “8 in groups of 2 makes 4. 4 in groups of 2 makes 2.”', '“A group has to fit what arrives. 3 in groups of 2? It jams.”')
  if (num(s, F.fails3, 0) >= 2) await say(s, 'Smaller: “A fuser of 8 costs 8 parts.\nThree fusers of 2 cost 6. Same reach.”')
})

// ============================================================================ 5F: the gauntlet
const LANES1 = [8, 9, 10, 11]
const LANES2 = [3, 4, 5, 6]
const NOTES1 = [4, 6, 8, 10, 12, 14, 16, 18]
const NOTES2 = [18, 16, 14, 12, 10, 8, 6, 4]
const socks = (s: S): Socket[] => {
  const v = String(s.getFlag(F.socks) ?? '').split(',')
  if (v.length !== 3) return [...F4.start]
  return v.map((x) => (x === 'W' ? 'W' : Number(x))) as Socket[]
}
/** Note index k (0..15): its column and lane for a note. */
const noteCell = (k: number, n: Note): { x: number; y: number } => (k < 8 ? { x: NOTES1[k], y: LANES1[NOTES.indexOf(n)] } : { x: NOTES2[k - 8], y: LANES2[NOTES.indexOf(n)] })
const stepped = (s: S): number => num(s, F.step, 0)
const sockName = (v: Socket): string => (v === 'W' ? 'WIDE 8' : v ? `PAIR ${v} APART` : 'EMPTY')
const lagMax = (L: number[]): string => {
  let k = 0
  while (L.includes(k + 1)) k++
  return String(k)
}

async function layNote(s: S, k: number, n: Note): Promise<void> {
  const c = noteCell(k, n)
  await s.setTile('ground', c.x, c.y, 'interior:floor_wave')
  await s.setTile('detail', c.x, c.y, `interior:letter_${n}`)
}
async function clearNotes(s: S): Promise<void> {
  for (let k = 0; k < 16; k++) for (const n of NOTES) {
    const c = noteCell(k, n)
    await s.setTile('ground', c.x, c.y, 'interior:void')
    await s.setTile('detail', c.x, c.y, 0)
  }
}
function drawF4(s: S): void {
  const g = group(s, 'tape')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  // the tape on the north wall: what the tower has heard so far, newest at the right
  const st = s.flag(GYM6_FLAGS.f4) ? 16 : stepped(s)
  const heard = F4.primed + st
  const show = 16
  const x0 = 4 * 16
  gr.fillStyle(0x10141c, 1)
  gr.fillRect(x0 - 2, 2, show * 9 + 4, 26)
  const L = lags(socks(s))
  for (let i = 0; i < show; i++) {
    const p = heard - show + i
    const lag = heard - p
    const x = x0 + i * 9
    if (p < 0) continue
    const ear = L.includes(lag) && !s.flag(GYM6_FLAGS.f4)
    gr.fillStyle(ear ? 0x2c4a60 : 0x20222e, 1)
    gr.fillRect(x, 5, 8, 11)
    if (ear) { gr.fillStyle(CYAN, 1); gr.fillRect(x, 17, 8, 2) }
    txt(s, g, x + 4, 7, songAt(p), { center: true, color: p >= F4.primed ? GREEN : PAPER, depth: DEPTH.over + 2, shadow: false })
  }
  txt(s, g, x0 + show * 9 + 6, 7, '?', { color: GOLD, depth: DEPTH.over + 2 })
  chip(s, g, x0 + 40, 20, s.flag(GYM6_FLAGS.f4) ? 'THE SONG' : `HEARS ${lagMax(L)} BACK`, CYAN, 0x10141c, DEPTH.over + 2)
  // the sockets' settings
  const sg = group(s, 'socks')
  socks(s).forEach((v, i) => chip(s, sg, (5 + i * 2) * 16 + 8, 13 * 16 - 7, v === 'W' ? 'W8' : v ? `P${v}` : '--', v === 'W' ? PINK : CYAN, 0x20222e, DEPTH.shadow - 1))
  const cost = f4Cost(socks(s))
  hud(s, s.flag(GYM6_FLAGS.f4) ? [] : [{ t: `PARTS ${cost}/${F4.budget}`, c: cost > F4.budget ? RED : GREEN }, { t: `STEPS ${st}/16`, c: GOLD }], true)
}

/** Once 5F is solved every note cell is floor (both directions, any lane): the song's notes keep their letters. */
async function layAll(s: S): Promise<void> {
  const g = gauntlet([1, 2, 4])
  for (let k = 0; k < 16; k++) for (const n of NOTES) {
    const c = noteCell(k, n)
    await s.setTile('ground', c.x, c.y, 'interior:floor_wave')
    await s.setTile('detail', c.x, c.y, n === g.truth[k] ? `interior:letter_${n}` : 0)
  }
}
def('gym6.early_f4', async (s) => {
  if (s.flag(GYM6_FLAGS.f4)) {
    await layAll(s)
  } else {
    await clearNotes(s)
    // a walk never survives leaving the floor (or a reload): it starts again at the panel
    s.setFlag(F.step, 0)
  }
  drawF4(s)
})
def('gym6.enter_f4', async (s) => {
  drawF4(s)
  const p = s.pos('player')
  if (!s.flag(GYM6_FLAGS.f4) && p && p.y < 12) await s.warp('gym6_f4', 'start', 'up')
  if (!s.flag('gym6_f4_intro') && !s.flag(GYM6_FLAGS.f4)) {
    s.setFlag('gym6_f4_intro')
    await say(s, 'The tape on the wall: the tower has heard eight notes of its song.\fIt sings the NEXT note from the ones before.',
      'Below, a drop. As you walk, the tower lays one tile ahead of you:\fthe note it thinks comes next. Only that tile.',
      'Three sockets on the panel wire up the tower’s ears.\fThe rack holds 6 parts.')
  }
})

def('gym6.socket_f4', async (s) => {
  const i = Number(objProp(s, 'idx') ?? 0)
  const cur = socks(s)
  if (s.flag(GYM6_FLAGS.f4)) return say(s, `SOCKET ${i + 1}: ${sockName(cur[i])}. The tower sang the whole song.`)
  const opts = F4.options
  const labels = opts.map((v) => `${sockName(v)} (${v === 'W' ? F4.wideCost : v ? F4.pairCost : 0})`)
  const nm = `${i + 1}${i === 0 ? ' (BOTTOM)' : i === 2 ? ' (TOP)' : ''}`
  const k = await s.choice(`SOCKET ${nm}: ${sockName(cur[i])}.\nPlug in... (parts in brackets)`, [...labels, 'LEAVE IT'], { cancelIndex: labels.length })
  if (k < 0 || k >= opts.length || opts[k] === cur[i]) return
  const next = [...cur]
  next[i] = opts[k]
  if (next.filter((v) => v === 'W').length > 1) return say(s, 'There is only one wide fuser.')
  if (f4Cost(next) > F4.budget) {
    s.sfx('bump')
    await say(s, `That needs ${f4Cost(next)} parts. The rack has ${F4.budget}.`, opts[k] === 'W' ? 'The wide fuser hears all eight at once... and costs 8 on its own.' : 'Take something out first.')
    return
  }
  s.setFlag(F.socks, next.join(','))
  s.setFlag(F.step, 0)
  s.sfx('switch_on')
  await clearNotes(s)
  drawF4(s)
})
def('gym6.rack_f4', (s) => say(s, `THE RACK: ${F4.budget} parts.`, 'A pair fuser joins two notes, a few apart: 2 parts.\fThe wide fuser joins eight at once: 8 parts.'))
def('gym6.tape_f4', (s) => say(s, 'THE TAPE: every note the tower has heard. Its ears are marked\fin blue: the notes it can hear when it sings the next.'))

/** Walking onto walkway column x: the tower lays the next note. */
def('gym6.walk_f4', async (s) => {
  if (s.flag(GYM6_FLAGS.f4)) return
  const band = Number(objProp(s, 'band') ?? 1)
  const col = Number(objProp(s, 'col') ?? 3)
  const k = band === 1 ? (col - 3) / 2 : col === 20 ? 8 : 8 + (19 - col) / 2
  if (!Number.isInteger(k) || k < 0 || k > 15 || k !== stepped(s)) return
  const sk = socks(s)
  const jam = f4Comb(sk)
  if (k === 0 && jam) {
    // 3F's rule: a fuser that skips past the group below it builds a comb, and the tower jams
    const d = sk.map(Number).filter((v) => v > 0)
    const w = jam === 1 ? 1 : treeLevels(d).at(jam - 2)?.holds.length ?? 1
    bump(s, F.fails4)
    s.sfx('bump')
    await s.shake(150, 1)
    await say(s, 'The tower jams before the first note.', `The fuser in socket ${jam} skips ${d[jam - 1]}.`, `The group below it is only ${w} wide: not neighbours.`,
      'As on 3F: small skips at the bottom, each one doubling.')
    await s.warp('gym6_f4', 'start', 'up')
    return
  }
  const g = gauntlet(sk)
  await layNote(s, k, g.preds[k])
  s.sfx('node_up')
})
def('gym6.note_f4', async (s) => {
  if (s.flag(GYM6_FLAGS.f4)) return
  const band = Number(objProp(s, 'band') ?? 1)
  const col = Number(objProp(s, 'col') ?? 4)
  const k = band === 1 ? NOTES1.indexOf(col) : 8 + NOTES2.indexOf(col)
  if (k !== stepped(s)) return
  const g = gauntlet(socks(s))
  if (g.preds[k] === g.truth[k]) {
    s.setFlag(F.step, k + 1)
    s.sfx(k % 2 ? 'node_up' : 'select')
    drawF4(s)
    if (k === 15) {
      s.sfx('graph_solved')
      await say(s, 'The sixteenth note. The tower sang both phrases, D and E,\feach one remembered from eight notes back.')
      await opened(s, GYM6_FLAGS.f4)
      await layAll(s) // BUG-5: every lane is floor now, both ways (no re-entry needed)
      drawF4(s)
      await say(s, 'Three small fusers: 1, 2 and 4 apart, each fusing the group\fright beside it. Six parts, and it hears eight back. The stairs unlock.')
    }
    return
  }
  // a wrong note: the tile gives way
  const f = bump(s, F.fails4)
  s.sfx('budget_out')
  await s.shake(300, 2)
  await say(s, `The tower laid ${g.preds[k]}. The song wanted ${g.truth[k]}.\fThe tile gives way!`)
  s.setFlag(F.step, 0)
  await s.warp('gym6_f4', 'start', 'up')
  const L = lags(socks(s))
  await say(s, `It heard ${lagMax(L)} notes back. The last seven notes of both phrases\fare the same: only the note eight back tells D from E.`)
  if (f === 2) await say(s, 'A note on the panel:', '“Three fusers. The bottom one skips 1,\nand each skips twice as far as the last.”')
})

// ============================================================================ B1: hard mode (threes)
const HROWS = [9, 7, 5]
const hdils = (s: S): number[] => listOf(s, F.hdils, HARDM.start)
const hx = (t: number) => 1 + t // input t (1..27) at x = 2..28
function drawHard(s: S, upTo: number = HARDM.inputs): void {
  const d = hdils(s)
  drawTree(s, 'treeh', d, HARDM.inputs, HARDM.kernel, HROWS, 11, hx, upTo)
  const g = group(s, 'hdials')
  HROWS.forEach((row, k) => chip(s, g, 29 * 16 + 8, row * 16 - 9, `SKIP ${d[k]}`, CYAN))
  const n = heardCount(d, HARDM.inputs, HARDM.kernel)
  const comb = combAt(d, HARDM.kernel)
  hud(s, s.flag(GYM6_FLAGS.hard) ? [] : [{ t: `HEARS ${n} OF ${HARDM.inputs}`, c: n === HARDM.inputs ? GREEN : GOLD }, { t: 'FUSERS OF 3', c: PINK }, ...(comb ? [{ t: `COMB AT LEVEL ${comb}`, c: RED }] : [])], true)
}
def('gym6.early_hard', (s) => drawHard(s))
def('gym6.enter_hard', async (s) => {
  drawHard(s)
  if (!s.flag('gym6_hard_intro')) {
    s.setFlag('gym6_hard_intro')
    await say(s, 'HARD MODE. Twenty-seven tones, three levels.', 'Here every fuser joins THREE things: right below, one skip back,\fand two skips back.')
  }
})
def('gym6.hard_dial', async (s) => {
  const k = Number(objProp(s, 'level') ?? 0)
  const d = hdils(s)
  if (s.flag(GYM6_FLAGS.hard)) return say(s, `LEVEL ${k + 1}: skip ${d[k]}. It hears everything.`)
  const labels = HARDM.options.map((v) => `SKIP ${v}`)
  const i = await s.choice(`LEVEL ${k + 1}: skip ${d[k]}.\nSet it to...`, [...labels, 'LEAVE IT'], { cancelIndex: labels.length })
  if (i < 0 || i >= HARDM.options.length) return
  d[k] = HARDM.options[i]
  s.setFlag(F.hdils, d.join(','))
  s.sfx('block_land')
  drawHard(s)
})
def('gym6.hard_listen', async (s) => {
  const d = hdils(s)
  if (s.flag(GYM6_FLAGS.hard)) return say(s, 'THE LISTENER hears all twenty-seven.')
  if (!(await s.yesNo('THE LISTENER. Play the song?'))) return
  for (let u = 1; u <= HARDM.inputs; u += 3) { drawHard(s, u); await s.wait(params.fast ? 5 : 60) }
  drawHard(s)
  if (hardSolved(d)) {
    s.setFlag(GYM6_FLAGS.hard)
    s.sfx('graph_solved')
    await say(s, 'All twenty-seven light. Skips of 1, 3 and 9: in threes,\feach level hears three times as far.', 'The trophy case clicks open.')
    if (!s.flag(F.hprize)) {
      s.setFlag(F.hprize)
      await s.giveItem('checkpoint', 1)
    }
    drawHard(s)
    return
  }
  const f = bump(s, F.hfails)
  const comb = combAt(d, HARDM.kernel)
  if (heardCount(d, HARDM.inputs, HARDM.kernel) === HARDM.inputs && comb) {
    await say(s, `All twenty-seven light, in this order too. But level ${comb} skips\fpast the group beside it: its node holds a comb, not a run.`, 'The case stays shut. Small skips at the bottom.')
    return
  }
  await say(s, `It hears ${heardCount(d, HARDM.inputs, HARDM.kernel)} of ${HARDM.inputs}.`)
  if (f >= 2) await say(s, 'Etched on the plinth: “Upstairs it doubled. Here?”')
})
def('gym6.hard_prize', (s) => say(s, s.flag(F.hprize) ? 'HARD MODE: CLEARED. The case is empty.' : 'HARD MODE PRIZE: a Checkpoint.\fFor whoever makes the listener hear all twenty-seven.'))
def('gym6.board_hard', (s) => say(s, 'A note: “A fuser of two: 1, 2, 4, 8.\nA fuser of three: ...?”'))

// ============================================================================ trainers
async function gymTrainer(s: S, id: string, name: string, pre: string[], post: string[], after: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...after)
    return
  }
  if (s.self) s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id, { background: 'gym_wave' })
  if (r.outcome !== 'win') return
  await line(s, name, ...post)
}
def('gym6.ines', (s) => gymTrainer(s, 'gym6_a', 'Sound Tech Ines',
  ['Up here the arena listens to how you fight.', 'Same type, turn after turn, and your hits fuse. Mine too!'],
  ['You kept your field going longer than I did. Annoying.'],
  ['Go quiet for a turn (a status move) and MY field falls apart.\fYours just waits. So does a switch.', 'Watch my cells on the panel. Three lit? Break it.']))
def('gym6.oskar', (s) => gymTrainer(s, 'gym6_b', 'Grad Student Oskar',
  ['I spent a week stacking plain stairs. My listener heard five tones.', 'Let’s see if your hits stack better.'],
  ['Two in a row, four in a row... you fused faster than me.'],
  ['One, two, four, eight. I wrote it on my hand now.']))
def('gym6.rhea', (s) => gymTrainer(s, 'gym6_c', 'Ace Rhea',
  ['Twelve tones in groups of two? Jam. I watched three people try it today.', 'Battle me while you think about it!'],
  ['Shape mismatch. On my side.'],
  ['Read the number on the pipe. That’s the whole trick.']))

// ============================================================================ the leader
def('gym6.early_top', (s) => {
  const g = group(s, 'top')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 3 })
  // the tower's song arriving: a clean wave drawn across the floor in front of the dais
  gr.lineStyle(1, CYAN, 0.7)
  gr.beginPath()
  for (let i = 0; i <= 80; i++) {
    const x = 4 * 16 + i * 1.4
    const y = 6 * 16 + 8 - Math.round(Math.sin(i / 4) * 5 * (1 - Math.abs(i - 40) / 50))
    if (i) gr.lineTo(x, y); else gr.moveTo(x, y)
  }
  gr.strokePath()
})
def('gym6.dais', (s) => say(s, 'A mixing desk. Every fader is labelled with a number:\f1, 2, 4, 8, 16, 32...'))

def('gym6.leader_intro', async (s) => {
  s.setFlag('gym6_leader_intro')
  if (s.hasBadge('wave')) return
  await s.emote('g6_oord', 'note')
  await line(s, OORD, 'You came up all five floors. Come in. Mind the cables.')
})

const POST: string[][] = [
  ['Pairs, then pairs of pairs. It sounds slow.\fIt is the cheapest way I know to hear a long way back.'],
  ['My PixelCNN paints one pixel at a time and never peeks ahead.\fThe same idea, for pictures.'],
  ['VQ-VAE keeps a little codebook of pieces and builds from them.\fAnother kind of tower, really.'],
  ['Watch the shapes on the pipes downstairs. A 3 where you wanted a 2\fjams everything. Most bugs are like that.'],
]

def('gym6.oord', async (s) => {
  if (s.hasBadge('wave')) {
    if (await leaderRematch(s, 'gym6')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    const i = num(s, 'gym6_oord_line', 0)
    s.setFlag('gym6_oord_line', i + 1)
    await line(s, OORD, ...POST[i % POST.length])
    return
  }
  const p = s.pos('player')
  if (p && p.y <= 5) {
    await s.move('player', 'down')
    s.face('player', 'up')
  }
  s.face('self', 'player')
  if (s.flag(GYM6_FLAGS.lost)) {
    await line(s, OORD, 'Welcome back. Same arena: keep your field, break mine.\fWhen three of my cells are lit, go quiet. Shall we?')
  } else {
    await line(s, OORD,
      'Hello. I’m van den Oord. Thank you for climbing;\fthe lift is for the speakers.',
      'Downstairs you fused tones in pairs, then pairs of pairs.\fEach level’s run was twice as long as the one below.',
      'My arena does that with turns. Hit with one type, turn after turn,\fand your hits fuse: two in a row, then four, then eight.',
      'Up here fused hits land hard: a pair of pairs three and a half\ftimes as hard, the whole wave five times. Yours too.',
      'A quiet turn (a status move, an item, a switch) breaks the OTHER\fside’s field, and keeps your own. Watch the panel. Shall we listen?')
  }
  const r = await s.trainerBattle('gym6_leader', { scriptWhiteOut: true })
  if (r.outcome !== 'win') {
    s.setFlag(GYM6_FLAGS.lost)
    await line(s, OORD, 'A good fight. Rest, and come back. The lift will bring you up.')
    await s.whiteOut()
    return
  }
  s.resumeMapMusic()
  {
    const q = s.pos('player')
    if (q && q.y <= 5) { await s.move('player', 'down'); s.face('player', 'up') }
  }
  await line(s, OORD,
    'Well played. You kept your field, and you broke mine.',
    'That is the whole tower. Don’t squash all the context in at once.\fFuse neighbours, then fuse what you fused.',
    'Each layer doubles how far back the top can hear.\fA few cheap layers hear a very long way.',
    'My colleagues and I described it in 2016, for raw audio.\fWe called it WaveNet. A small one works on names, too.',
    'This is yours.')
  await s.giveBadge('wave', OORD)
  if (await s.unlockPage('build_wavenet')) await s.wait(params.fast ? 100 : 1400)
  await line(s, OORD,
    'With the Wave Badge your team can DILATE. In the dark,\fthe light reaches further, and hidden things glint.',
    'There are old steam tunnels under campus, south of the rowhouses.\fI’ll be by the hut. Somebody down there lost something.')
})

