// Gym 5: the Backprop Dojo in Toronto (STORY_BIBLE §5). Leader Hinton. Guide: Sensei Cmp, the checking
// sensei, named after the lecture's cmp function, which compares a hand-made gradient with autograd's.
// Maps: tools/maps/toronto.py (gym5_lobby, gym5_k1, gym5_k2, gym5_k3, gym5_k3x, gym5_k4, gym5_top).
// Numbers: ninjaMath.ts (locked by content/__tests__/ninjaMath.test.ts).
//
// HOW THIS GYM TEACHES (Zero to Hero 5, "Becoming a backprop ninja": the backward pass BY HAND)
//
// Gym 1 walked the gradient back for you, plate by plate. Here nothing is computed for you: every
// plate starts at "G ?" and the player SETS it from a dial. Two kinds of room alternate: a practice
// side where the checking sensei runs the NUDGE EXPERIMENT on any plate you set (push that number up
// a hair, run forward, see how far LOSS moved: that is the true gradient, numerically, so the rule is
// learnt by experiment, not told), and an exam side with NO feedback that opens the door. A failed
// exam shows which plates were wrong and deals a NEW row from a pool, so nothing a guess learns
// carries over; the counts (21^4, 19^3, 61^13 settings) make guessing hopeless. Kata 3's exam is a choice of scroll
// pairs instead, so its lectern explains every wrong pair.
//
//  KATA 1 "PROBS MINUS ONE". Four plates are the logits of one softmax; their bars show the
//    probabilities, a star marks the right answer; LOSS = -log p(star) on the wall. Practice row
//    0.1/0.2/0.6*/0.1: the nudges read +0.10, +0.20, -0.40, +0.10. The rule appears by itself: every
//    wrong plate's gradient is its own bar; the starred one's is its bar minus one. The exam row's star
//    is often NOT the tallest bar (0.3*/0.1/0.2/0.4 -> -0.7/+0.1/+0.2/+0.4).
//  KATA 2 "THE SUM SENDS IT EVERYWHERE, THE COPY ADDS IT UP". Practice: w is copied to three places
//    whose gradients come back as +2, -1, +4 (w's: their SUM, +5); a + b + c = s and s's gradient +3
//    goes back to each of a, b, c whole (a COPY, +3 each: the classic wrong answer is to split it, +1).
//    Exam: x feeds s1 = x + y, s2 = x + z and t = x; the three givens come back; G(x) adds all three,
//    G(y) and G(z) copy one each.
//  KATA 3 "SHAPES ARE THE MAP". A linear layer y = W x (W 2x3) and its upstream gradient g. Six scrolls
//    on a rack (g, gT, x, xT, W, WT, each with its shape) and a multiplying table that refuses any
//    pair whose inner sizes don't meet. The dW grid (2x3) and the dx column (3x1) only take a product
//    of their own shape. The only pair that makes a 2x3 is g @ xT; the only one that makes a 3x1 is
//    WT @ g (x @ gT makes the right numbers in the wrong shape and is turned away). That is the
//    lecture's trick: you can derive a matrix gradient by making the shapes fit. FIX-S4A: before the table, dW is
//    filled by hand as a times table (g down the side, x along the top, each cell lit with its two numbers),
//    and the exam asks for no arithmetic: a fresh layer (W 2x3 or 3x2), the player chooses the scroll pairs,
//    the table multiplies, the lectern nudges and explains each wrong pair (turned, forward pass, swapped).
//  THE GAUNTLET. A whole tiny network down one hall: tokens A B A -> EMBEDDING (summed rows) ->
//    LINEAR -> TANH -> LINEAR (three logits) -> SOFTMAX -> LOSS. The player walks it from LOSS back
//    to the tokens setting thirteen plates with the three rules (and tanh's local slope, 1 - h^2: the
//    tower's saturation), no feedback, a stopwatch for a rank (never a fail). At the lectern the
//    sensei compares every plate with autograd and the camera walks the hall: EXACT MATCH, plate by
//    plate, or the first plate that went wrong (everything after it inherits the error).
//  LEADER. Hinton's arena (`cross_entropy`, "Probs Minus One"): his LLMMON guess your next move as
//    odds over your four moves (bars on screen); a move they bet on lands softer, one they doubt
//    harder; after each turn every bar steps by probability minus the one-hot answer, the kata-1
//    gradient, live. Repeating yourself trains his guess. The three dojo students use the same rule.
//  Then BUILD page 5, the Chain Badge, SAFETY page 8 (Seeing inside) by the Proxy printout, and CHAIN
//  RULE taught at the closed ravine bridge outside (it opens the road west).
//
// Save/Continue safe: every plate, row, carried scroll and table slot is in flags and redrawn on entry.
// Reset pads clear a room's dials. No hold-a-key, no timing, no watching: every door needs the rule.

import type Phaser from 'phaser'
import { def, line, say, type S } from './util'
import { DEPTH, FONT, TILE } from '../config'
import { params } from '../params'
import { state } from '../state'
import {
  GOLD, GREEN, GREY, INK, PAPER, RED, TEAL, bump, cell, chip, dial, dialogW, gfx, group, hud, num, readList, tc, txt, writeList, type Thing,
} from './s4aLayer'
import {
  DIAL_INT, DIAL_K1, DIAL_K4, GAUNTLET_PLATES, GAUNTLET_POOL, K1_EXAMS, K1_PRACTICE, K2_EXAMS, K2_PRACTICE, K3_EXAMS, K3_PRACTICE, SCROLLS,
  SCROLL_NAME, gauntletRank, k2ExamAnswers, k2PracticeAnswers, k3Cell, k3dW, k3dx, k3dxWorking, k3Judge, netAnswers, netForward, nudgeRow, rowGrad,
  rowLoss, same, scroll, sgn, shape, tableProduct, type GauntletPlate, type K3Target, type Linear, type Mat, type Row, type ScrollId,
} from './ninjaMath'
import { leaderRematch } from './postgame'

const CMP = 'Sensei Cmp'
const HINTON = 'Hinton'
export const GYM5_FLAGS = { k1: 'gym5_k1', k2: 'gym5_k2', k3a: 'gym5_k3a', k3: 'gym5_k3', k4: 'gym5_k4', lost: 'gym5_lost' } as const
const ctxProps = (s: S): Record<string, unknown> => ((s.ctx.sign ?? s.ctx.trigger) as { props?: Record<string, unknown> } | undefined)?.props ?? {}
const pw = (t: number): number => t * TILE

async function opened(s: S, flag: string, shojiX: number): Promise<void> {
  s.setFlag(flag)
  s.puzzle.setVar(flag, true)
  s.sfx('gate_open')
  await s.swapStamp('shoji_door_open', shojiX, 0, { tileset: 'interior' })
  await s.flash(0xfff4c0, 160)
  await s.wait(params.fast ? 50 : 300)
}
async function shojiState(s: S, flag: string, shojiX: number): Promise<void> {
  if (s.flag(flag)) await s.swapStamp('shoji_door_open', shojiX, 0, { tileset: 'interior' })
}
/**
 * A plate on the floor (tile tx, ty): its name in the dialog font on top (it reads at 1x: in the mini font
 * z1 looked like 21), its value in the mini font underneath (FIX-S4A, A-1).
 */
function plate(s: S, g: Thing[], tx: number, ty: number, label: string, v: number | null, tenths: boolean, mark: boolean | null = null): void {
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const cx = tc(tx)
  const w = Math.max(16, dialogW(s, label) + 6)
  const x0 = Math.round(cx - w / 2)
  const y0 = ty * TILE
  gr.fillStyle(0x3a2c28, 1)
  gr.fillRoundedRect(x0, y0, w, 17, 3)
  gr.fillStyle(mark === true ? 0x3c7a4c : mark === false ? 0x8a3430 : 0x5a3e30, 1)
  gr.fillRoundedRect(x0, y0 - 1, w, 17, 3)
  gr.lineStyle(1, mark === true ? GREEN : mark === false ? RED : 0xc8a070, 1)
  gr.strokeRoundedRect(x0 + 0.5, y0 - 0.5, w - 1, 16, 3)
  txt(s, g, cx, y0 - 2, label, { font: FONT.dialog, color: PAPER, center: true, depth: DEPTH.shadow - 1, shadow: false })
  txt(s, g, cx, y0 + 10, v === null ? '?' : sgn(v, tenths), { color: v === null ? RED : v > 0 ? 0xffe8a0 : v < 0 ? 0xa8d0ff : PAPER, center: true, depth: DEPTH.shadow - 1, shadow: false })
}
/** A small star (the right answer). */
function star(gr: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, color = GOLD): void {
  const pts: Phaser.Types.Math.Vector2Like[] = []
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.45 : r
    pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr })
  }
  gr.fillStyle(color, 1)
  gr.fillPoints(pts, true)
}
function wire(gr: Phaser.GameObjects.Graphics, x0: number, y0: number, x1: number, y1: number, color = 0xc8a070): void {
  gr.lineStyle(2, INK, 0.9)
  gr.lineBetween(x0, y0 + 1, x1, y1 + 1)
  gr.lineStyle(1, color, 1)
  gr.lineBetween(x0, y0, x1, y1)
}

// ============================================================================ lobby
def('gym5.cmp_lobby', async (s) => {
  if (s.hasBadge('chain')) {
    await line(s, CMP, 'The Chain Badge. Every plate in this building checked out.\fGo and do a backward pass on something nobody has checked yet.')
    return
  }
  if (s.flag('gym5_guide')) {
    await line(s, CMP, 'Set a plate, ask me, and I nudge it.\fIf LOSS moves the way you said, it matches. That is all I ever do.')
    return
  }
  s.setFlag('gym5_guide')
  await line(s, CMP,
    'Welcome to the Backprop Dojo. I am Sensei Cmp. I check.',
    'In the Gradient Gym the floor walked the gradients back for you.\fIn here, nobody does. Every plate starts at “G ?”.',
    'You set each one yourself, from a dial. On the practice side, ask me,\fand I nudge that number and watch the loss. Then we compare.',
    'The exam side has no sensei. It opens the door, or it deals a fresh row.')
  await line(s, CMP, 'Kata are long. Take these for the battles on the way.')
  await s.giveItem('big_patch', 2)
})

def('gym5.plaque_1986', (s) => say(s,
  'A brass plaque, 1986: LEARNING REPRESENTATIONS',
  'BY BACK-PROPAGATING ERRORS.',
  'Rumelhart, Hinton and Williams. Nature, 1986.',
  'Underneath, smaller: “Many hands found it. These three showed it working.”'))
def('gym5.plaque_badges', (s) => say(s, 'BADGE HOLDERS',
  'A long list of names, each in a different hand. Beside one,\fa tiny drawing of a calculator, crossed out.'))
def('gym5.motto', (s) => say(s, 'A dark board, brush strokes and one red arrow pointing backwards.', 'GYM MOTTO: NO AUTOGRAD BEYOND THIS POINT.'))
def('gym5.scroll_lobby', (s) => say(s, 'A hanging scroll of brush-mark derivations.\fFraction bars, arrows, curly little d’s. No answers anywhere.'))
def('gym5.dummy', (s) => say(s, 'A straw training post. The chalk arrow on it points back the way you came.'))

// ============================================================================ the sensei who checks
def('gym5.cmp', async (s) => {
  const m = s.mapId
  if (m === 'gym5_k1') return k1Check(s)
  if (m === 'gym5_k2') return k2Check(s)
  if (m === 'gym5_k3') return k3Talk(s)
})

def('gym5.reset', async (s) => {
  const r = String(ctxProps(s).room ?? '')
  const keys: Record<string, string[]> = { k1: ['gym5_k1_p', 'gym5_k1_x'], k2: ['gym5_k2_p', 'gym5_k2_x'] }
  const ks = keys[r]
  if (!ks) return
  const solvedFlag = r === 'k1' ? GYM5_FLAGS.k1 : GYM5_FLAGS.k2
  if (s.flag(solvedFlag)) return
  if (!ks.some((k) => String(s.getFlag(k) ?? '').replace(/,/g, '') !== '')) return
  for (const k of ks) s.clearFlag(k)
  marks = {}
  s.sfx('switch_off')
  if (r === 'k1') drawK1(s)
  if (r === 'k2') drawK2(s)
  await say(s, 'The red pad clears every dial in the room.')
})

/** Plate marks from the last check (per room/row), cleared on entry. */
let marks: Record<string, Array<boolean | null>> = {}

// ============================================================================ KATA 1: probs minus one
const K1X = { practice: [2, 4, 6, 8], exam: [11, 13, 15, 17] } as const
const k1Row = (s: S): Row => K1_EXAMS[num(s, 'gym5_k1_row') % K1_EXAMS.length]
const k1Vals = (s: S, which: 'practice' | 'exam') => readList(s, which === 'practice' ? 'gym5_k1_p' : 'gym5_k1_x', 4)

function drawK1(s: S, nudge?: { which: 'practice' | 'exam'; i: number; before: number; after: number }): void {
  const g = group(s, 'k1')
  for (const which of ['practice', 'exam'] as const) {
    const row = which === 'practice' ? K1_PRACTICE : k1Row(s)
    const xs = K1X[which]
    const vals = k1Vals(s, which)
    const mk = marks[`k1_${which}`] ?? []
    xs.forEach((tx, i) => {
      const p = row.probs[i]
      const x = pw(tx)
      const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
      // the bar panel (rows 2..3)
      gr.fillStyle(0x1c1a24, 1)
      gr.fillRect(x + 2, pw(2) + 1, 12, 30)
      gr.lineStyle(1, mk[i] === true ? GREEN : mk[i] === false ? RED : 0x705848, 1)
      gr.strokeRect(x + 2.5, pw(2) + 1.5, 11, 29)
      const h = Math.round(p * 27)
      gr.fillStyle(i === row.answer ? GOLD : TEAL, 1)
      gr.fillRect(x + 4, pw(4) - 2 - h, 8, h)
      if (i === row.answer) star(gr, x + 8, pw(2) + 6, 4, PAPER)
      chip(s, g, tc(tx), pw(2) - 9, `${Math.round(p * 100)}%`, i === row.answer ? GOLD : PAPER)
      plate(s, g, tx, 4, `z${i + 1}`, vals[i], true, mk[i] ?? null)
    })
    const cx = (tc(xs[0]) + tc(xs[3])) / 2
    const loss = rowLoss(row)
    const n = nudge && nudge.which === which ? nudge : null
    chip(s, g, cx, 2, which === 'practice' ? `PRACTICE  LOSS ${loss.toFixed(2)}` : 'EXAM  NO SENSEI', which === 'practice' ? PAPER : 0xffc0a0)
    if (n) {
      chip(s, g, cx, 12, `NUDGE +0.01: LOSS ${n.before.toFixed(4)} TO ${n.after.toFixed(4)}`, GOLD)
      const ag = gfx(s, g, { depth: DEPTH.over + 3 })
      ag.fillStyle(GOLD)
      const ax = tc(xs[n.i])
      ag.fillTriangle(ax - 4, pw(4) + 2, ax, pw(4) - 3, ax + 4, pw(4) + 2)
    }
  }
  const p = k1Vals(s, 'practice').filter((v) => v !== null).length
  const x = k1Vals(s, 'exam').filter((v) => v !== null).length
  hud(s, s.flag(GYM5_FLAGS.k1) ? [] : [{ t: `PRACTICE ${p}/4 SET`, c: TEAL }, { t: s.flag('gym5_k1_pdone') ? `EXAM ${x}/4 SET` : 'EXAM: PRACTISE FIRST', c: s.flag('gym5_k1_pdone') ? GOLD : GREY }])
}

def('gym5.early_k1', async (s) => {
  marks = {}
  drawK1(s)
  await shojiState(s, GYM5_FLAGS.k1, 18)
})
def('gym5.enter_k1', async (s) => {
  drawK1(s)
  if (s.flag('gym5_k1_intro')) return
  s.setFlag('gym5_k1_intro')
  await line(s, CMP,
    'Kata one. Each row is one softmax: four logits, the plates.\fThe bars are their probabilities. The star is the right answer.',
    'LOSS is how surprised the row is by the star.\fA plate’s gradient: how fast LOSS moves when you push that logit up.',
    'Stand below a plate and press A to set its dial.\fSet the left row, then ask me. I will nudge each plate and we compare.')
})

def('gym5.k1_plate', async (s) => {
  const pr = ctxProps(s)
  const which = pr.row === 'exam' ? 'exam' : 'practice'
  const i = Number(pr.idx ?? 0)
  if (s.flag(GYM5_FLAGS.k1)) return say(s, `z${i + 1}. The door is open; the plate is quiet.`)
  if (which === 'exam' && !s.flag('gym5_k1_pdone')) {
    await say(s, 'An exam plate. The dial won’t turn.\fA note on it: “Practice row first. Ask the sensei.”')
    return
  }
  const key = which === 'practice' ? 'gym5_k1_p' : 'gym5_k1_x'
  const vals = k1Vals(s, which)
  const xs = K1X[which]
  const v = await dial(s, xs[i], 4, DIAL_K1, vals[i] ?? 0, `z${i + 1}  G`)
  if (v === null) return
  vals[i] = v
  writeList(s, key, vals)
  const m = marks[`k1_${which}`]
  if (m) m[i] = null
  s.sfx('switch_on')
  drawK1(s)
})

async function k1Check(s: S): Promise<void> {
  if (s.flag(GYM5_FLAGS.k1)) {
    await line(s, CMP, 'Every wrong answer pulls back by its own bar. The right one by its bar minus one.\fYou found it with your feet. Kata two is through the door.',
      'Add them up and you get zero: the star’s pull balances all the others.')
    return
  }
  const vals = k1Vals(s, 'practice')
  if (vals.every((v) => v === null)) {
    await line(s, CMP, 'Set some practice plates first, the left row.\fA guess is fine. I check guesses all day.')
    return
  }
  const want = rowGrad(K1_PRACTICE)
  const mk: Array<boolean | null> = [null, null, null, null]
  marks.k1_practice = mk
  for (let i = 0; i < 4; i++) {
    if (vals[i] === null) continue
    const n = nudgeRow(K1_PRACTICE, i)
    const ok = same(vals[i], want[i])
    mk[i] = ok
    drawK1(s, { which: 'practice', i, before: n.before, after: n.after })
    s.sfx(ok ? 'select' : 'bump')
    const moved = Math.abs(n.delta).toFixed(4)
    const slope = (n.slope >= 0 ? '+' : '-') + Math.abs(n.slope).toFixed(2)
    await line(s, CMP, `z${i + 1}: you set ${sgn(vals[i]!)}. I nudge it up a hair.`, 'LOSS ' + (n.delta >= 0 ? 'rises ' : 'falls ') + moved + ': ' + slope + ' a step. ' + (ok ? 'Match!' : 'No match.'))
  }
  drawK1(s)
  const all = vals.every((v, i) => same(v, want[i]))
  const checks = bump(s, 'gym5_k1_checks')
  if (all) {
    if (!s.flag('gym5_k1_pdone')) {
      s.setFlag('gym5_k1_pdone')
      s.sfx('graph_solved')
      await line(s, CMP, 'All four match. Look at the bars, then at what you set.',
        'The exam row is yours now. I won’t be watching it.')
    } else await line(s, CMP, 'Still all four. The exam row is waiting.')
    return
  }
  if (vals.some((v) => v === null)) await line(s, CMP, 'Set the rest and ask again.')
  if (checks >= 2) await line(s, CMP, 'A tip I give everyone: compare each number I read out\fwith the bar standing over that plate.')
  if (checks >= 4) await line(s, CMP, 'And the star? Its bar, and then something more.\fWhat would LOSS be if that bar were full?')
}

def('gym5.k1_lectern', async (s) => {
  if (s.flag(GYM5_FLAGS.k1)) return say(s, 'EXAM: PASSED. The lectern is cold.')
  if (!s.flag('gym5_k1_pdone')) return say(s, 'EXAM LECTERN. It is chained shut.\fA note: “Practice row first.”')
  const vals = k1Vals(s, 'exam')
  if (vals.some((v) => v === null)) return say(s, 'EXAM LECTERN: Set all four exam plates first.')
  if (!(await s.yesNo('Strike the lectern and submit the exam row?'))) return
  const row = k1Row(s)
  const want = rowGrad(row)
  const mk = vals.map((v, i) => same(v, want[i]))
  marks.k1_exam = mk
  drawK1(s)
  if (mk.every(Boolean)) {
    s.sfx('graph_solved')
    await opened(s, GYM5_FLAGS.k1, 18)
    drawK1(s)
    await say(s, 'All four true. The paper door slides open.')
    await line(s, CMP, '(From across the room) I wasn’t watching. But I heard the door.')
    return
  }
  s.sfx('bump')
  const fails = bump(s, 'gym5_k1_fails')
  await say(s, `${mk.filter(Boolean).length} of 4. The plates that were wrong glow red.`, 'The lectern clicks, and a fresh row slides into place.')
  s.setFlag('gym5_k1_row', num(s, 'gym5_k1_row') + 1)
  s.clearFlag('gym5_k1_x')
  marks.k1_exam = []
  drawK1(s)
  if (fails >= 2) await line(s, CMP, 'Same rule as the practice row. Only the bars changed.\fWhich bar does each plate look at?')
})

def('gym5.k1_scroll', async (s) => {
  await say(s, 'A scroll: “LOSS = -log p(star).”')
  if (num(s, 'gym5_k1_fails') >= 2 || num(s, 'gym5_k1_checks') >= 4) await say(s, 'In smaller strokes underneath:', '“Nudge a wrong answer up: LOSS rises by its own bar.”', '“Nudge the star: its bar minus one.”')
})

def('gym5.ilse', async (s) => gymTrainer(s, 'gym5_a', 'Ilse',
  ['You made it in the daylight! Sensei’s rule for battles in here:\fmy team guesses your next move. The odds are right above it.'],
  ['You kept changing moves, and my bars kept chasing you.\fWatch the one you just used. It jumps by one minus its odds.'],
  ['The bars over your moves are a softmax. Same as the plates.\fEvery turn, they step by the kata-one rule.']))

// ============================================================================ KATA 2: the sum and the copy
const K2 = {
  copy: { w: [3, 5] as const, fork: [3, 3] as const, outs: [[6, 2], [6, 3], [6, 4]] as const },
  sum: { leaves: [[2, 9], [4, 9], [6, 9]] as const, plus: [4, 7] as const, s: [6, 7] as const },
  exam: { leaves: [[15, 9], [13, 9], [17, 9]] as const, s1: [14, 6] as const, s2: [16, 6] as const, t: [15, 6] as const }, // x, y, z
}
const k2Exam = (s: S) => K2_EXAMS[num(s, 'gym5_k2_row') % K2_EXAMS.length]

function drawK2(s: S, nudge?: { part: string; i: number; rise: number }): void {
  const g = group(s, 'k2')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 3 })
  const P = (t: readonly number[]) => [tc(t[0]), t[1] * TILE + 8] as const
  const pv = readList(s, 'gym5_k2_p', 4) // w, a, b, c
  const xv = readList(s, 'gym5_k2_x', 3) // x, y, z
  const mp = marks.k2_practice ?? []
  const mx = marks.k2_exam ?? []
  // --- practice: the copy
  const [wx, wy] = P(K2.copy.w)
  const [fx, fy] = P(K2.copy.fork)
  wire(gr, wx, wy, fx, fy)
  K2.copy.outs.forEach((o, i) => {
    const [ox, oy] = P(o)
    wire(gr, fx, fy, ox, oy)
    cell(s, g, pw(o[0]) + 1, pw(o[1]) + 2, 14, 12, `n${i + 1}`)
    chip(s, g, tc(o[0]) + 17, pw(o[1]) + 3, `G ${sgn(K2_PRACTICE.copyGiven[i], false)}`, GOLD)
  })
  cell(s, g, pw(K2.copy.fork[0]) - 3, pw(K2.copy.fork[1]) + 2, 22, 12, 'COPY', PAPER, 0x403040)
  plate(s, g, K2.copy.w[0], K2.copy.w[1], 'w', pv[0], false, mp[0] ?? null)
  // --- practice: the sum
  const [px, py] = P(K2.sum.plus)
  K2.sum.leaves.forEach((l, i) => {
    const [lx, ly] = P(l)
    wire(gr, lx, ly, px, py)
    plate(s, g, l[0], l[1], 'abc'[i], pv[i + 1], false, mp[i + 1] ?? null)
  })
  const [sx, sy] = P(K2.sum.s)
  wire(gr, px, py, sx, sy)
  cell(s, g, pw(K2.sum.plus[0]) + 2, pw(K2.sum.plus[1]) + 2, 12, 12, '+', PAPER, 0x403040)
  cell(s, g, pw(K2.sum.s[0]) + 1, pw(K2.sum.s[1]) + 2, 14, 12, 's')
  chip(s, g, tc(K2.sum.s[0]) + 17, pw(K2.sum.s[1]) + 3, `G ${sgn(K2_PRACTICE.sumGiven, false)}`, GOLD)
  chip(s, g, pw(4) + 8, pw(2) - 9, 'PRACTICE', PAPER)
  // --- exam: x into s1, s2 and t; y into s1; z into s2
  const ex = k2Exam(s)
  const [x0, x1] = P(K2.exam.leaves[0])
  const [y0, y1] = P(K2.exam.leaves[1])
  const [z0, z1] = P(K2.exam.leaves[2])
  const [a0, a1] = P(K2.exam.s1)
  const [b0, b1] = P(K2.exam.s2)
  const [t0, t1] = P(K2.exam.t)
  wire(gr, x0, x1, a0, a1)
  wire(gr, x0, x1, b0, b1)
  wire(gr, x0, x1, t0, t1)
  wire(gr, y0, y1, a0, a1)
  wire(gr, z0, z1, b0, b1)
  cell(s, g, pw(K2.exam.s1[0]) + 2, pw(K2.exam.s1[1]) + 2, 12, 12, '+', PAPER, 0x403040)
  cell(s, g, pw(K2.exam.s2[0]) + 2, pw(K2.exam.s2[1]) + 2, 12, 12, '+', PAPER, 0x403040)
  cell(s, g, pw(K2.exam.t[0]) + 1, pw(K2.exam.t[1]) + 2, 14, 12, 't')
  // the gradients that came back: s1 and s2 above their nodes, t's one row higher (between them)
  ;[[K2.exam.s1, 0, 4], [K2.exam.s2, 1, 4], [K2.exam.t, 2, 3]].forEach(([n, i, row]) => {
    const at = n as readonly number[]
    const gg = gfx(s, g, { depth: DEPTH.shadow - 3 })
    wire(gg, tc(at[0]), pw(at[1]), tc(at[0]), pw(row as number) + 12, 0x907858)
    chip(s, g, tc(at[0]), pw(row as number) + 2, `G ${sgn(ex.given[i as number], false)}`, GOLD)
  })
  K2.exam.leaves.forEach((l, i) => plate(s, g, l[0], l[1], 'xyz'[i], xv[i], false, mx[i] ?? null))
  chip(s, g, pw(15), pw(2) - 9, 'EXAM  NO SENSEI', 0xffc0a0)
  if (nudge) {
    const at = nudge.part === 'copy' ? K2.copy.w : K2.sum.leaves[nudge.i - 1]
    chip(s, g, tc(at[0]), pw(at[1]) - 9, `+1: LOSS ${sgn(nudge.rise, false)}`, GOLD)
  }
  const done = pv.filter((v) => v !== null).length
  hud(s, s.flag(GYM5_FLAGS.k2) ? [] : [{ t: `PRACTICE ${done}/4 SET`, c: TEAL }, { t: s.flag('gym5_k2_pdone') ? `EXAM ${xv.filter((v) => v !== null).length}/3 SET` : 'EXAM: PRACTISE FIRST', c: s.flag('gym5_k2_pdone') ? GOLD : GREY }])
}

def('gym5.early_k2', async (s) => {
  marks = {}
  drawK2(s)
  await shojiState(s, GYM5_FLAGS.k2, 18)
})
def('gym5.enter_k2', async (s) => {
  drawK2(s)
  if (s.flag('gym5_k2_intro')) return
  s.setFlag('gym5_k2_intro')
  await line(s, CMP,
    'Kata two. Up top, w is copied to three places. Their gradients\fhave come back already: plus 2, minus 1, plus 4.',
    'Down below, a, b and c are added up into s.\fs’s gradient has come back: plus 3.',
    'Set w, a, b and c. Then ask me. One nudge each, and we compare.')
})

def('gym5.k2_plate', async (s) => {
  const pr = ctxProps(s)
  const part = String(pr.part ?? 'copy')
  const i = Number(pr.idx ?? 0)
  if (s.flag(GYM5_FLAGS.k2)) return say(s, 'The plate is quiet. The door is open.')
  if (part === 'exam' && !s.flag('gym5_k2_pdone')) return say(s, 'An exam plate. The dial won’t turn.\fA note: “Practice first. Ask the sensei.”')
  const key = part === 'exam' ? 'gym5_k2_x' : 'gym5_k2_p'
  const n = part === 'exam' ? 3 : 4
  const slot = part === 'copy' ? 0 : part === 'sum' ? 1 + i : i
  const vals = readList(s, key, n)
  const at = part === 'copy' ? K2.copy.w : part === 'sum' ? K2.sum.leaves[i] : K2.exam.leaves[i]
  const label = part === 'copy' ? 'w' : part === 'sum' ? 'abc'[i] : 'xyz'[i]
  const v = await dial(s, at[0], at[1], DIAL_INT, vals[slot] ?? 0, `${label}  G`)
  if (v === null) return
  vals[slot] = v
  writeList(s, key, vals)
  const m = marks[part === 'exam' ? 'k2_exam' : 'k2_practice']
  if (m) m[slot] = null
  s.sfx('switch_on')
  drawK2(s)
})

async function k2Check(s: S): Promise<void> {
  if (s.flag(GYM5_FLAGS.k2)) {
    await line(s, CMP, 'A copy on the way forward is a sum on the way back.\fA sum on the way forward hands its gradient to everyone, whole.')
    return
  }
  const vals = readList(s, 'gym5_k2_p', 4)
  if (vals.every((v) => v === null)) {
    await line(s, CMP, 'Set w, or a, b and c. Any of them.\fThen I nudge and we compare.')
    return
  }
  const want = k2PracticeAnswers()
  const truth = [want.w, want.a, want.b, want.c]
  const mk: Array<boolean | null> = [null, null, null, null]
  marks.k2_practice = mk
  for (let i = 0; i < 4; i++) {
    if (vals[i] === null) continue
    const ok = same(vals[i], truth[i])
    mk[i] = ok
    drawK2(s, { part: i === 0 ? 'copy' : 'sum', i, rise: truth[i] })
    s.sfx(ok ? 'select' : 'bump')
    const verdict = ok ? 'Match!' : 'No match.'
    const set = sgn(vals[i]!, false)
    if (i === 0) await line(s, CMP, 'w: you set ' + set + '. I push w up by one.', 'All three copies move with it. LOSS rises ' + truth[0] + '. ' + verdict)
    else {
      const leaf = 'abc'[i - 1]
      await line(s, CMP, leaf + ': you set ' + set + '. I push ' + leaf + ' up by one.', 's rises one, and LOSS rises ' + truth[i] + '. ' + verdict)
    }
  }
  drawK2(s)
  const checks = bump(s, 'gym5_k2_checks')
  if (vals.every((v, i) => same(v, truth[i]))) {
    if (!s.flag('gym5_k2_pdone')) {
      s.setFlag('gym5_k2_pdone')
      s.sfx('graph_solved')
      await line(s, CMP, 'All four. One value went three places: its gradient gathered all three.\fThree went into one: each got the whole thing back.',
        'Now the exam, on the right. x goes three places this time.')
    } else await line(s, CMP, 'All four still. The exam is on the right.')
    return
  }
  if (vals.some((v) => v === null)) await line(s, CMP, 'Set the rest and ask again.')
  if (checks >= 2) await line(s, CMP, 'Most people split s’s gradient three ways. Did the nudge say one each?\fWatch what LOSS does, not what feels fair.')
}

def('gym5.k2_lectern', async (s) => {
  if (s.flag(GYM5_FLAGS.k2)) return say(s, 'EXAM: PASSED.')
  if (!s.flag('gym5_k2_pdone')) return say(s, 'EXAM LECTERN. Chained shut.\fA note: “Practice first.”')
  const vals = readList(s, 'gym5_k2_x', 3)
  if (vals.some((v) => v === null)) return say(s, 'EXAM LECTERN: Set x, y and z first.')
  if (!(await s.yesNo('Strike the lectern and submit x, y and z?'))) return
  const a = k2ExamAnswers(k2Exam(s))
  const mk = [same(vals[0], a.x), same(vals[1], a.y), same(vals[2], a.z)]
  marks.k2_exam = mk
  drawK2(s)
  if (mk.every(Boolean)) {
    s.sfx('graph_solved')
    await opened(s, GYM5_FLAGS.k2, 18)
    drawK2(s)
    await say(s, 'x, y and z all true. The paper door slides open.')
    return
  }
  s.sfx('bump')
  const fails = bump(s, 'gym5_k2_fails')
  await say(s, `${mk.filter(Boolean).length} of 3. The wrong plates glow red.`, 'The lectern clicks. Three fresh gradients come back down the wires.')
  s.setFlag('gym5_k2_row', num(s, 'gym5_k2_row') + 1)
  s.clearFlag('gym5_k2_x')
  marks.k2_exam = []
  drawK2(s)
  if (fails >= 2) await line(s, CMP, 'Count x’s wires. Every one of them brings something back.')
})

def('gym5.k2_scroll', async (s) => {
  await say(s, 'A scroll: “Forward, a value can be copied,\nor values can be added up.', 'Backward, one of them gathers.\nThe other hands out.”')
})

def('gym5.ravi', async (s) => gymTrainer(s, 'gym5_b', 'Ravi',
  ['Watch the bars over your moves. Every turn they take a step.\fBattle, then the kata!'],
  ['The one you just used goes up by one minus its odds.\fThe others go down by theirs. Copy and sum, all over again.'],
  ['Copies gather, sums hand out. I wrote it on my hand.\fThen I washed my hand.']))

// ============================================================================ KATA 3: shapes are the map
// FIX-S4A (T-1): the outer product is taught on the floor first. The dW grid is a times table: g down its left,
// x along its top; the player sets each cell from a dial while that cell's g and x light up (tiny integers),
// and the floor writes the working. Then the table does the multiplying once the scrolls are the right pair in
// the right order: it reproduces dW (and the grid says the numbers agree) and makes dx (with the working for
// one entry). The exam (gym5_k3x) asks for no arithmetic at all: choose the scrolls, let the table multiply,
// lay each product on its frame; the lectern checks by nudging, and explains every wrong pair.
const K3 = { rack: [2, 3, 4, 5, 6, 7], table: [10, 11, 12], grid: [14, 15, 16], gridY: [5, 6], gcol: 13, xrow: 3, col: 18, colY: [4, 5, 6] } as const
type Carry = ScrollId | 'P' | ''
const k3Carry = (s: S): Carry => String(s.getFlag('gym5_k3_carry') ?? '') as Carry
const k3Slot = (s: S, k: 'L' | 'R'): ScrollId | '' => String(s.getFlag(`gym5_k3_${k}`) ?? '') as ScrollId | ''
const shapeStr = (m: Mat): string => `${shape(m)[0]}×${shape(m)[1]}`
function k3Product(s: S, c: Linear = K3_PRACTICE): { ok: true; m: Mat } | { ok: false; inner: [number, number] } | null {
  const l = k3Slot(s, 'L')
  const r = k3Slot(s, 'R')
  if (!l || !r) return null
  return tableProduct(c, l, r)
}
/** The hand-filled grid (row-major, 6 cells). Done when every cell is its row's g times its column's x. */
const k3Hand = (s: S) => readList(s, 'gym5_k3_h', 6)
const k3HandDone = (s: S): boolean => s.flag('gym5_k3_hand') || s.flag('gym5_k3_W')

function drawMatrix(s: S, g: Thing[], x: number, y: number, m: Mat, label: string, color = PAPER, cw = 11, ch = 8): void {
  const [rows, cols] = shape(m)
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  gr.fillStyle(0x2c3044, 0.95)
  gr.fillRect(x, y, cols * cw + 4, rows * ch + 4)
  gr.lineStyle(1, 0x6880b8, 1)
  gr.lineBetween(x + 1, y + 1, x + 1, y + rows * ch + 3)
  gr.lineBetween(x + cols * cw + 3, y + 1, x + cols * cw + 3, y + rows * ch + 3)
  m.forEach((r, i) => r.forEach((v, j) => txt(s, g, x + 2 + j * cw + cw / 2, y + 3 + i * ch, String(v), { color, center: true, depth: DEPTH.over + 2, shadow: false })))
  if (label) chip(s, g, x + (cols * cw + 4) / 2, y - 10, label, GOLD)
}
/** A scroll as its shape: r rows by c columns of little squares (readable at 1x, unlike 4 px text). */
function shapeGlyph(s: S, g: Thing[], cx: number, y: number, m: Mat, color = GOLD): void {
  const [r, c] = shape(m)
  const gr = gfx(s, g, { depth: DEPTH.over + 3 })
  const w = c * 4 - 1
  gr.fillStyle(INK, 0.9)
  gr.fillRect(Math.round(cx - w / 2) - 2, y - 2, w + 4, r * 4 + 3)
  gr.fillStyle(color, 1)
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) gr.fillRect(Math.round(cx - w / 2) + j * 4, y + i * 4, 3, 3)
}
/** A scroll's name at 1x: the letter in the dialog font, a transpose as a small raised T (a prime was invisible). */
function scrollLabel(s: S, g: Thing[], cx: number, y: number, id: ScrollId, color = PAPER): void {
  const base = id.replace('T', '')
  const t = id.endsWith('T')
  txt(s, g, cx - (t ? 2 : 0), y, base, { font: FONT.dialog, color, center: true, depth: DEPTH.over + 3, shadow: false })
  if (t) txt(s, g, cx + dialogW(s, base) / 2, y + 1, 'T', { color: GOLD, depth: DEPTH.over + 4, shadow: false })
}
/** A scroll pedestal: its name, its shape drawn above it. */
function scrollChip(s: S, g: Thing[], tx: number, ty: number, id: ScrollId | '', m: Mat | null, taken: boolean): void {
  cell(s, g, pw(tx) + 1, pw(ty) + 1, 14, 14, '', taken ? GREY : PAPER, taken ? 0x302c28 : 0x5a4030, taken ? 0x504840 : 0xc8a070)
  if (taken || !id || !m) return
  scrollLabel(s, g, tc(tx), pw(ty) - 1, id)
  shapeGlyph(s, g, tc(tx), pw(ty) - 12, m)
}
/** A chip in the dialog font (boards that must read at 1x). */
function dchip(s: S, g: Thing[], cx: number, y: number, str: string, color = PAPER): void {
  const w = dialogW(s, str) + 6
  const gr = gfx(s, g, { depth: DEPTH.over + 2 })
  gr.fillStyle(INK, 0.92)
  gr.fillRect(Math.round(cx - w / 2), y, w, 11)
  txt(s, g, cx, y - 1, str, { font: FONT.dialog, color, center: true, depth: DEPTH.over + 3, shadow: false })
}
/** The table's LEFT and RIGHT ends: the scroll lying there, or the word. */
function tableEnds(s: S, g: Thing[], x0: number): void {
  const l = k3Slot(s, 'L')
  const r = k3Slot(s, 'R')
  if (l) scrollLabel(s, g, tc(x0), pw(6) - 1, l)
  else txt(s, g, tc(x0), pw(6) + 6, 'LEFT', { color: GREY, center: true, depth: DEPTH.over + 2, shadow: false })
  if (r) scrollLabel(s, g, tc(x0 + 2), pw(6) - 1, r)
  else txt(s, g, tc(x0 + 2), pw(6) + 6, 'RIGHT', { color: GREY, center: true, depth: DEPTH.over + 2, shadow: false })
  txt(s, g, tc(x0 + 1), pw(6) - 1, '×', { font: FONT.dialog, color: GOLD, center: true, depth: DEPTH.over + 2, shadow: false })
}

function drawK3(s: S, focus?: { i: number; j: number; ok?: boolean }): void {
  const g = group(s, 'k3')
  const c = K3_PRACTICE
  // the boards: W (2x3), x (3x1), g (2x1) on rows 2..3, and the forward pass on a dark chip (A-1)
  drawMatrix(s, g, pw(2) + 2, pw(2) + 9, c.W, 'W 2×3')
  drawMatrix(s, g, pw(5) + 6, pw(2) + 5, c.x.map((v) => [v]), 'X 3×1')
  drawMatrix(s, g, pw(7) + 4, pw(2) + 9, c.g.map((v) => [v]), 'G 2×1', GOLD)
  dchip(s, g, pw(10) + 6, pw(2) + 3, 'y = W x', PAPER)
  dchip(s, g, pw(10) + 6, pw(2) + 17, 'g = dL/dy', GOLD)
  // the rack
  const carry = k3Carry(s)
  SCROLLS.forEach((id, i) => {
    const taken = carry === id || k3Slot(s, 'L') === id || k3Slot(s, 'R') === id
    scrollChip(s, g, K3.rack[i], 6, id, scroll(c, id), taken)
  })
  chip(s, g, tc(4) + 8, pw(4) + 2, 'SCROLLS', PAPER)
  // the table
  const gt = gfx(s, g, { depth: DEPTH.shadow - 2 })
  gt.fillStyle(0x4a3424, 1)
  gt.fillRect(pw(10), pw(6) + 1, 48, 15)
  gt.lineStyle(1, 0xc8a070, 1)
  gt.strokeRect(pw(10) + 0.5, pw(6) + 1.5, 47, 14)
  tableEnds(s, g, 10)
  const prod = k3Product(s)
  if (prod && prod.ok && carry !== 'P') drawMatrix(s, g, tc(11) - (shape(prod.m)[1] * 9 + 4) / 2, pw(6) - 4 - shape(prod.m)[0] * 7, prod.m, shapeStr(prod.m), GOLD, 9, 7)
  else if (prod && !prod.ok) chip(s, g, tc(11), pw(5) + 4, `${prod.inner[0]} AND ${prod.inner[1]} DON'T MEET`, RED)
  // the dW grid: a times table. g down its left, x along its top.
  const dW = k3dW(c)
  const hand = k3Hand(s)
  const done = k3HandDone(s)
  const Wok = s.flag('gym5_k3_W')
  c.x.forEach((v, j) => {
    const hot = focus?.j === j
    cell(s, g, pw(K3.grid[j]) + 1, pw(K3.xrow) + 1, 14, 14, '', PAPER, hot ? 0x5a4a10 : 0x2c3044, hot ? GOLD : 0x6880b8)
    txt(s, g, tc(K3.grid[j]), pw(K3.xrow) - 1, String(v), { font: FONT.dialog, color: hot ? GOLD : PAPER, center: true, depth: DEPTH.over + 3, shadow: false })
  })
  c.g.forEach((v, i) => {
    const hot = focus?.i === i
    cell(s, g, pw(K3.gcol) + 1, pw(K3.gridY[i]) + 1, 14, 14, '', PAPER, hot ? 0x5a4a10 : 0x2c3044, hot ? GOLD : 0x6880b8)
    txt(s, g, tc(K3.gcol), pw(K3.gridY[i]) - 1, String(v), { font: FONT.dialog, color: GOLD, center: true, depth: DEPTH.over + 3, shadow: false })
  })
  chip(s, g, tc(K3.gcol), pw(K3.xrow) + 4, 'G×X', GREY)
  K3.gridY.forEach((ty, i) => K3.grid.forEach((tx, j) => {
    const v = done ? dW[i][j] : hand[i * 3 + j]
    const ok = done || (v !== null && v === dW[i][j])
    const bad = !done && v !== null && v !== dW[i][j]
    const hot = focus && focus.i === i && focus.j === j
    cell(s, g, pw(tx) + 1, pw(ty) + 1, 14, 14, '', PAPER, 0x2c2830, hot ? GOLD : ok ? GREEN : bad ? RED : 0x8070a0)
    txt(s, g, tc(tx), pw(ty) - 1, v === null ? '?' : String(v), { font: FONT.dialog, color: ok ? GREEN : bad ? RED : v === null ? RED : PAPER, center: true, depth: DEPTH.over + 3, shadow: false })
  }))
  chip(s, g, tc(15), pw(8) + 4, Wok ? 'DW: THE TABLE AGREES' : done ? 'DW 2×3: BY HAND' : 'DW 2×3', Wok ? GREEN : GOLD)
  if (focus) {
    const gi = c.g[focus.i]
    const xj = c.x[focus.j]
    const xs = xj < 0 ? '(' + xj + ')' : String(xj)
    const where = 'ROW ' + (focus.i + 1) + ': G ' + gi + '   COLUMN ' + (focus.j + 1) + ': X ' + xj
    chip(s, g, tc(15), pw(2) + 2, focus.ok === undefined ? where : gi + ' × ' + xs + ' = ' + gi * xj, focus.ok === false ? RED : GOLD)
  }
  // the dx column
  const dx = k3dx(c)
  const Xok = s.flag('gym5_k3_X')
  K3.colY.forEach((ty, i) => {
    cell(s, g, pw(K3.col) + 1, pw(ty) + 1, 14, 14, '', PAPER, 0x2c2830, Xok ? GREEN : 0x8070a0)
    txt(s, g, tc(K3.col), pw(ty) - 1, Xok ? String(dx[i]) : '?', { font: FONT.dialog, color: Xok ? GREEN : RED, center: true, depth: DEPTH.over + 3, shadow: false })
  })
  chip(s, g, tc(K3.col), pw(3) + 4, 'DX 3×1', GOLD)
  const cs = carry === 'P' && prod && prod.ok ? `${shapeStr(prod.m)} PRODUCT` : carry ? `${SCROLL_NAME[carry as ScrollId].toUpperCase()} ${shapeStr(scroll(c, carry as ScrollId))}` : ''
  hud(s, s.flag(GYM5_FLAGS.k3a) ? [] : [
    { t: cs ? `CARRYING ${cs}` : 'HANDS FREE', c: cs ? GOLD : GREY },
    { t: 'DW ' + (Wok ? 'OK' : done ? 'BY HAND' : hand.filter((v, k) => v !== null && v === dW[Math.floor(k / 3)][k % 3]).length + '/6') + '  DX ' + (Xok ? 'OK' : '?'), c: TEAL },
  ])
}

def('gym5.early_k3', async (s) => {
  drawK3(s)
  if (s.flag(GYM5_FLAGS.k3a)) await s.swapStamp('shoji_door_open', 18, 0, { tileset: 'interior' })
})
def('gym5.enter_k3', async (s) => {
  drawK3(s)
  if (s.flag('gym5_k3_intro')) return
  s.setFlag('gym5_k3_intro')
  await line(s, CMP,
    'Kata three. A layer: y = W times x. Its gradient g has come back.',
    'First, dW, by hand. The grid on the right is a times table:\fg down its left side, x along its top.',
    'Each cell is its row’s g times its column’s x. Stand by a cell and set it.\fThen the scrolls and the table, for the rest.')
})

def('gym5.k3_grid', async (s) => {
  const c = K3_PRACTICE
  const k = Number(ctxProps(s).idx ?? 0)
  const i = Math.floor(k / 3)
  const j = k % 3
  if (s.flag(GYM5_FLAGS.k3a)) return say(s, 'dW, row ' + (i + 1) + ', column ' + (j + 1) + ': ' + c.g[i] + ' × ' + c.x[j] + ' = ' + k3dW(c)[i][j] + '.')
  if (k3HandDone(s)) return k3Deliver(s, 'W')
  const hand = k3Hand(s)
  drawK3(s, { i, j })
  const v = await dial(s, K3.grid[j], K3.gridY[i], DIAL_INT, hand[k] ?? 0, `dW ${i + 1},${j + 1}`, () => drawK3(s, { i, j }))
  if (v === null) {
    drawK3(s)
    return
  }
  hand[k] = v
  writeList(s, 'gym5_k3_h', hand)
  const want = k3Cell(c, i, j)
  const ok = v === want
  s.sfx(ok ? 'select' : 'bump')
  drawK3(s, { i, j, ok })
  if (!ok) {
    const misses = bump(s, 'gym5_k3_hmiss')
    await say(s, `Row ${i + 1}’s g is ${c.g[i]}. Column ${j + 1}’s x is ${c.x[j]}.`, misses >= 2 ? `${c.g[i]} times ${c.x[j]} is ${want}. Try the dial again.` : 'The cell is the two, multiplied. Try the dial again.')
    drawK3(s)
    return
  }
  const left = hand.filter((h, n) => h === null || h !== k3Cell(c, Math.floor(n / 3), n % 3)).length
  if (left > 0) {
    await s.wait(params.fast ? 10 : 250)
    drawK3(s)
    return
  }
  s.setFlag('gym5_k3_hand')
  s.sfx('graph_solved')
  drawK3(s)
  await line(s, CMP,
    'Six for six. That is dW: every g times every x.\fA column times a row. Its shape is W’s shape: 2 by 3.',
    'Now the table. It multiplies LEFT by RIGHT, if their insides meet.\fMake that same 2 by 3 from two scrolls, and bring it to the grid.',
    'Then dx, for the column. It has x’s shape: 3 by 1.')
})

def('gym5.k3_rack', async (s) => {
  if (s.flag(GYM5_FLAGS.k3a)) return say(s, 'The scrolls are rolled up. Kata three is done.')
  if (!k3HandDone(s) && !k3Carry(s)) return say(s, 'Scrolls, each with its shape drawn above it.\fA note: “The grid first. By hand.”')
  const id = SCROLLS[Number(ctxProps(s).idx ?? 0)]
  const carry = k3Carry(s)
  if (k3Slot(s, 'L') === id || k3Slot(s, 'R') === id) return say(s, `${SCROLL_NAME[id]} is on the table.`)
  if (carry === id) {
    s.setFlag('gym5_k3_carry', '')
    s.sfx('select')
    drawK3(s)
    return say(s, `You put ${SCROLL_NAME[id]} back.`)
  }
  if (carry === 'P') return say(s, 'Your hands are full: the table’s product.\fDeliver it, or put it back on the table.')
  s.setFlag('gym5_k3_carry', id)
  s.sfx('select')
  drawK3(s)
  await say(s, `You take ${SCROLL_NAME[id]}, a ${shapeStr(scroll(K3_PRACTICE, id))}.`)
  if (carry) await say(s, `${SCROLL_NAME[carry as ScrollId]} goes back on the rack.`)
})

/** The multiplying table (both rooms): LEFT, the product in the middle, RIGHT. */
async function k3TableUse(s: S, c: Linear, redraw: () => void): Promise<void> {
  const i = Number(ctxProps(s).idx ?? 0)
  const carry = k3Carry(s)
  if (i === 1) {
    const prod = k3Product(s, c)
    if (carry === 'P') {
      s.setFlag('gym5_k3_carry', '')
      redraw()
      return say(s, 'You set the product back on the table.')
    }
    if (!prod) return say(s, 'The middle of the table: LEFT × RIGHT.\fPut a scroll on each end.')
    if (!prod.ok) return say(s, `${prod.inner[0]} columns on the left, ${prod.inner[1]} rows on the right.\fThey don’t meet. Nothing to pick up.`)
    if (carry) return say(s, 'Your hands are full. Put the scroll back first.')
    s.setFlag('gym5_k3_carry', 'P')
    s.sfx('select')
    redraw()
    return say(s, `You pick up the product: ${shapeStr(prod.m)}.`)
  }
  const k = i === 0 ? 'L' : 'R'
  const there = k3Slot(s, k)
  if (carry === 'P') return say(s, 'Your hands are full with the product.')
  if (there) {
    if (carry) return say(s, `${SCROLL_NAME[there]} is already there. Take it first (empty hands).`)
    s.setFlag(`gym5_k3_${k}`, '')
    s.setFlag('gym5_k3_carry', there)
    s.sfx('select')
    redraw()
    return say(s, `You lift ${SCROLL_NAME[there]} off the table.`)
  }
  if (!carry) return say(s, `The ${k === 'L' ? 'LEFT' : 'RIGHT'} end of the table. Bring a scroll.`)
  s.setFlag(`gym5_k3_${k}`, carry)
  s.setFlag('gym5_k3_carry', '')
  redraw()
  const prod = k3Product(s, c)
  if (!prod) {
    s.sfx('switch_on')
    return say(s, `You lay ${SCROLL_NAME[carry as ScrollId]} on the ${k === 'L' ? 'left' : 'right'}.`)
  }
  const pair = `${SCROLL_NAME[k3Slot(s, 'L') as ScrollId]} × ${SCROLL_NAME[k3Slot(s, 'R') as ScrollId]}`
  if (!prod.ok) {
    s.sfx('bump')
    bump(s, 'gym5_k3_rejects')
    await say(s, `${pair}: the table shudders.`, 'Left has ' + prod.inner[0] + ' columns, right has ' + prod.inner[1] + ' rows.', 'They don’t meet.')
    return
  }
  s.sfx('switch_on')
  await say(s, `${pair}: the table hums.`, `A ${shapeStr(prod.m)} appears in the middle.`)
}

def('gym5.k3_table', async (s) => {
  if (s.flag(GYM5_FLAGS.k3a)) return say(s, 'The table is cleared.')
  if (!k3HandDone(s) && !k3Carry(s) && !k3Slot(s, 'L') && !k3Slot(s, 'R')) return say(s, 'A low table with LEFT and RIGHT burned into it.\fA note: “The grid first. By hand.”')
  await k3TableUse(s, K3_PRACTICE, () => drawK3(s))
})

async function k3Deliver(s: S, target: 'W' | 'X'): Promise<void> {
  if (s.flag(GYM5_FLAGS.k3a)) return say(s, 'Filled, and checked.')
  const c = K3_PRACTICE
  const want: [number, number] = target === 'W' ? [2, 3] : [3, 1]
  const flag = target === 'W' ? 'gym5_k3_W' : 'gym5_k3_X'
  if (s.flag(flag)) return say(s, target === 'W' ? 'dW: your numbers, and the table’s, the same.' : 'dx is filled.')
  const carry = k3Carry(s)
  const name = target === 'W' ? 'The dW grid' : 'The dx column'
  if (carry !== 'P') {
    if (carry) return say(s, `${name} wants a ${want[0]}×${want[1]}.`, `${SCROLL_NAME[carry as ScrollId]} alone isn’t a gradient.\nMultiply something first.`)
    if (target === 'W') return say(s, 'dW, by hand. Now make the same 2×3 on the table\fand bring it here.')
    return say(s, `${name}: ${want[0]} by ${want[1]}, the same shape as x.\fEvery cell shows “?”.`)
  }
  const prod = k3Product(s)
  if (!prod || !prod.ok) return
  const [r, cc] = shape(prod.m)
  if (r !== want[0] || cc !== want[1]) {
    s.sfx('bump')
    bump(s, 'gym5_k3_rejects')
    if (r === want[1] && cc === want[0]) return say(s, `A ${r}×${cc} won’t lie on a ${want[0]}×${want[1]}.`, 'The right numbers, on their side. Turn something?')
    return say(s, `A ${r}×${cc} won’t lie on a ${want[0]}×${want[1]}.`, 'It slides off.')
  }
  s.setFlag(flag)
  s.setFlag('gym5_k3_carry', '')
  s.setFlag('gym5_k3_L', '')
  s.setFlag('gym5_k3_R', '')
  s.sfx('graph_solved')
  drawK3(s)
  if (target === 'W') await say(s, 'It fits. The table’s numbers lie exactly on yours.')
  else {
    await say(s, 'It fits. The dx column fills with numbers.')
    await line(s, CMP, `Look at the top one: down W’s first column, each times its g.\f${k3dxWorking(c, 0)} = ${k3dx(c)[0]}.`)
  }
  if (s.flag('gym5_k3_W') && s.flag('gym5_k3_X')) {
    await opened(s, GYM5_FLAGS.k3a, 18)
    drawK3(s)
    await line(s, CMP,
      'Both. You only needed the shapes: one pair makes each one.\fg times x turned on its side, and W turned, times g.',
      'The exam is next door. A fresh layer. Choose the scrolls;\fthe table multiplies. No arithmetic, only shapes.')
  }
}
def('gym5.k3_col', (s) => k3Deliver(s, 'X'))

async function k3Talk(s: S): Promise<void> {
  const c = K3_PRACTICE
  if (s.flag(GYM5_FLAGS.k3a)) {
    await line(s, CMP, `dW row 1 is ${c.g[0]} times x. Row 2 is ${c.g[1]} times x.`,
      'dx: down each column of W, each times its g, added up.', 'The lecture writes batches as rows: dW = x’ times dh.\fSame rule, turned on its side.')
    return
  }
  if (!k3HandDone(s)) {
    await line(s, CMP, 'Stand by a cell of the grid and set it. Its g and its x light up.\fMultiply the two. That is all.')
    return
  }
  const rej = num(s, 'gym5_k3_rejects')
  if (rej >= 3) await line(s, CMP, 'Start from the answer’s shape. dW is 2x3.\fWhich scroll has 2 rows? Which has 3 columns?')
  else await line(s, CMP, 'I can’t check this one by nudging. The table checks shapes for you.\fThat is the whole trick.')
}

def('gym5.k3_scroll', (s) => say(s, 'A scroll: “The gradient of a thing has the shape of the thing.”'))

def('gym5.mei', async (s) => gymTrainer(s, 'gym5_c', 'Mei',
  ['Black belt. I check every gradient twice. Let’s see yours.'],
  ['Carry the shapes, not the numbers. The numbers follow.'],
  ['dW is shaped like W. Always. If yours isn’t, something is the wrong way round.']))

// ============================================================================ KATA 3 exam: choose the pair, the table multiplies
const K3X = { rack: [1, 2, 3, 4, 5, 6], table: [8, 9, 10], frames: { W: 12, X: 14 } } as const
const k3xCase = (s: S): Linear => K3_EXAMS[num(s, 'gym5_k3x_row') % K3_EXAMS.length]
/** What lies on a frame: the scroll pair it was made from ("g,xT"), or nothing. */
const k3xFrame = (s: S, t: K3Target): [ScrollId, ScrollId] | null => {
  const v = String(s.getFlag(`gym5_k3x_${t}`) ?? '')
  return v.includes(',') ? (v.split(',') as [ScrollId, ScrollId]) : null
}
function drawK3x(s: S): void {
  const g = group(s, 'k3x')
  const c = k3xCase(s)
  const [n, m] = shape(c.W)
  drawMatrix(s, g, pw(2) + 2, pw(2) + 9, c.W, `W ${n}×${m}`)
  drawMatrix(s, g, pw(5) + 6, pw(2) + 5, c.x.map((v) => [v]), `X ${m}×1`)
  drawMatrix(s, g, pw(7) + 4, pw(2) + 5, c.g.map((v) => [v]), `G ${n}×1`, GOLD)
  const carry = k3Carry(s)
  const used = new Set<string>([k3Slot(s, 'L'), k3Slot(s, 'R'), carry])
  SCROLLS.forEach((id, i) => scrollChip(s, g, K3X.rack[i], 6, id, scroll(c, id), used.has(id)))
  // the table
  const gt = gfx(s, g, { depth: DEPTH.shadow - 2 })
  gt.fillStyle(0x4a3424, 1)
  gt.fillRect(pw(K3X.table[0]), pw(6) + 1, 48, 15)
  gt.lineStyle(1, 0xc8a070, 1)
  gt.strokeRect(pw(K3X.table[0]) + 0.5, pw(6) + 1.5, 47, 14)
  tableEnds(s, g, K3X.table[0])
  const prod = k3Product(s, c)
  if (prod && prod.ok && carry !== 'P') drawMatrix(s, g, tc(K3X.table[1]) - (shape(prod.m)[1] * 9 + 4) / 2, pw(6) - 4 - shape(prod.m)[0] * 7, prod.m, shapeStr(prod.m), GOLD, 9, 7)
  else if (prod && !prod.ok) chip(s, g, tc(K3X.table[1]), pw(5) + 4, `${prod.inner[0]} AND ${prod.inner[1]} DON'T MEET`, RED)
  // the two frames: whatever was laid there, in whatever shape (the exam does not say if it is right)
  const mk = marks.k3x ?? []
  ;(['W', 'X'] as const).forEach((t, k) => {
    const tx = K3X.frames[t]
    const f = k3xFrame(s, t)
    cell(s, g, pw(tx) + 1, pw(6) + 1, 14, 14, '', PAPER, 0x2c2830, mk[k] === true ? GREEN : mk[k] === false ? RED : 0x8070a0)
    txt(s, g, tc(tx), pw(6) - 1, t === 'W' ? 'dW' : 'dx', { font: FONT.dialog, color: PAPER, center: true, depth: DEPTH.over + 3, shadow: false })
    if (f) {
      const p = tableProduct(c, f[0], f[1])
      if (p.ok) drawMatrix(s, g, tc(tx) - (shape(p.m)[1] * 9 + 4) / 2, pw(6) - 4 - shape(p.m)[0] * 7, p.m, `${SCROLL_NAME[f[0]].toUpperCase()} × ${SCROLL_NAME[f[1]].toUpperCase()}`, mk[k] === false ? RED : PAPER, 9, 7)
    } else chip(s, g, tc(tx), pw(5) + 4, 'EMPTY', GREY)
  })
  const cs = carry === 'P' && prod && prod.ok ? `${shapeStr(prod.m)} PRODUCT` : carry ? `${SCROLL_NAME[carry as ScrollId].toUpperCase()} ${shapeStr(scroll(c, carry as ScrollId))}` : ''
  hud(s, s.flag(GYM5_FLAGS.k3) ? [] : [{ t: cs ? `CARRYING ${cs}` : 'HANDS FREE', c: cs ? GOLD : GREY }, { t: `FRAMES ${[k3xFrame(s, 'W'), k3xFrame(s, 'X')].filter(Boolean).length}/2`, c: TEAL }])
}
/** A new exam layer: frames, table and hands cleared. */
function k3xClear(s: S): void {
  for (const k of ['gym5_k3x_W', 'gym5_k3x_X', 'gym5_k3_L', 'gym5_k3_R', 'gym5_k3_carry']) s.setFlag(k, '')
}
def('gym5.early_k3x', async (s) => {
  marks = {}
  drawK3x(s)
  await shojiState(s, GYM5_FLAGS.k3, 14)
})
def('gym5.enter_k3x', async (s) => {
  drawK3x(s)
  if (s.flag('gym5_k3x_intro')) return
  s.setFlag('gym5_k3x_intro')
  await say(s, 'A fresh layer on the wall, six scrolls and a table.\fTwo empty frames: dW and dx. A lectern by the door.',
    'No sensei. The frames take any product, the right one or not.\fThe lectern nudges the weights, and tells you.')
})
def('gym5.k3x_rack', async (s) => {
  if (s.flag(GYM5_FLAGS.k3)) return say(s, 'Rolled up. The exam is passed.')
  const c = k3xCase(s)
  const id = SCROLLS[Number(ctxProps(s).idx ?? 0)]
  const carry = k3Carry(s)
  if (k3Slot(s, 'L') === id || k3Slot(s, 'R') === id) return say(s, `${SCROLL_NAME[id]} is on the table.`)
  if (carry === id) {
    s.setFlag('gym5_k3_carry', '')
    drawK3x(s)
    return say(s, `You put ${SCROLL_NAME[id]} back.`)
  }
  if (carry === 'P') return say(s, 'Your hands are full: the table’s product.\fLay it on a frame, or put it back on the table.')
  s.setFlag('gym5_k3_carry', id)
  s.sfx('select')
  drawK3x(s)
  await say(s, `You take ${SCROLL_NAME[id]}, a ${shapeStr(scroll(c, id))}.`)
})
def('gym5.k3x_table', async (s) => {
  if (s.flag(GYM5_FLAGS.k3)) return say(s, 'The table is cleared.')
  await k3TableUse(s, k3xCase(s), () => drawK3x(s))
})
def('gym5.k3x_frame', async (s) => {
  if (s.flag(GYM5_FLAGS.k3)) return say(s, 'Checked. The door is open.')
  const t: K3Target = ctxProps(s).part === 'dx' ? 'X' : 'W'
  const name = t === 'W' ? 'dW' : 'dx'
  const carry = k3Carry(s)
  const f = k3xFrame(s, t)
  if (carry !== 'P') {
    if (f) {
      if (!(await s.yesNo(`Take ${SCROLL_NAME[f[0]]} × ${SCROLL_NAME[f[1]]} off the ${name} frame?`))) return
      s.setFlag(`gym5_k3x_${t}`, '')
      if (marks.k3x) marks.k3x[t === 'W' ? 0 : 1] = null
      drawK3x(s)
      return say(s, 'It rolls back up into its two scrolls, on the rack.')
    }
    return say(s, `The ${name} frame. Lay a product from the table on it.`)
  }
  if (f) return say(s, `Something is on the ${name} frame already. Take it off first.`)
  const l = k3Slot(s, 'L') as ScrollId
  const r = k3Slot(s, 'R') as ScrollId
  s.setFlag(`gym5_k3x_${t}`, `${l},${r}`)
  for (const k of ['gym5_k3_L', 'gym5_k3_R', 'gym5_k3_carry']) s.setFlag(k, '')
  if (marks.k3x) marks.k3x[t === 'W' ? 0 : 1] = null
  s.sfx('switch_on')
  drawK3x(s)
  await say(s, `You lay ${SCROLL_NAME[l]} × ${SCROLL_NAME[r]} on the ${name} frame.`)
})
/** The lectern's words for a wrong frame (every lure teaches something). */
function k3Why(c: Linear, t: K3Target, v: ReturnType<typeof k3Judge>): string {
  const [n, m] = shape(c.W)
  const name = t === 'W' ? 'dW' : 'dx'
  const want = t === 'W' ? `${n}×${m}, W’s shape` : `${m}×1, x’s shape`
  if (v === 'turned') return `${name}: the right numbers, on their side.\fIt must be ${want}. Swap the order and turn both.`
  if (v === 'forward') return `${name}: no g in it. That is the forward pass, not a gradient.\fEvery gradient here carries g.`
  if (v === 'swapped') return `${name}: that is the other frame’s gradient.\f${name} is ${want}.`
  return `${name}: the wrong shape. It must be ${want}.\fThe gradient of a thing has the shape of the thing.`
}
def('gym5.k3x_lectern', async (s) => {
  if (s.flag(GYM5_FLAGS.k3)) return say(s, 'EXAM: PASSED.')
  const fw = k3xFrame(s, 'W')
  const fx = k3xFrame(s, 'X')
  if (!fw || !fx) return say(s, `EXAM LECTERN: ${[fw, fx].filter((f) => !f).length === 2 ? 'both frames are' : 'a frame is'} still empty.`)
  if (!(await s.yesNo('Strike the lectern? It will nudge every\nweight and every input, and compare.'))) return
  const c = k3xCase(s)
  const vw = k3Judge(c, 'W', fw[0], fw[1])
  const vx = k3Judge(c, 'X', fx[0], fx[1])
  marks.k3x = [vw === 'ok', vx === 'ok']
  drawK3x(s)
  if (vw === 'ok' && vx === 'ok') {
    s.sfx('graph_solved')
    await say(s, 'The lectern nudges each weight of W up a hair and watches LOSS.\fEvery move matches its dW cell.',
      'Then each input of x. Every move matches dx.')
    await opened(s, GYM5_FLAGS.k3, 14)
    drawK3x(s)
    await say(s, 'The paper door slides open onto a long hall.')
    return
  }
  s.sfx('bump')
  const fails = bump(s, 'gym5_k3x_fails')
  await say(s, `${[vw, vx].filter((v) => v === 'ok').length} of 2. The lectern nudges, and LOSS disagrees.`)
  if (vw !== 'ok') await say(s, k3Why(c, 'W', vw))
  if (vx !== 'ok') await say(s, k3Why(c, 'X', vx))
  await say(s, 'The wall board turns over: a fresh W, x and g.')
  s.setFlag('gym5_k3x_row', num(s, 'gym5_k3x_row') + 1)
  k3xClear(s)
  marks.k3x = []
  drawK3x(s)
  if (fails >= 2) await say(s, 'Scratched by the lectern: “dW: the column g, times x on its side.', 'dx: W on its side, times the column g. Read the shapes first.”')
})
def('gym5.k3x_reset', async (s) => {
  if (s.flag(GYM5_FLAGS.k3)) return
  if (!k3xFrame(s, 'W') && !k3xFrame(s, 'X') && !k3Carry(s) && !k3Slot(s, 'L') && !k3Slot(s, 'R')) return
  k3xClear(s)
  marks.k3x = []
  s.sfx('switch_off')
  drawK3x(s)
  await say(s, 'The red pad rolls every scroll back onto the rack.')
})

// ============================================================================ THE GAUNTLET
const K4_X: Record<GauntletPlate, number> = { dCA1: 3, dCA2: 5, dCB1: 7, dCB2: 9, dW1a: 13, dW1b: 15, de1: 17, de2: 19, da: 23, dh: 28, dz1: 33, dz2: 35, dz3: 37 }
const K4_LABEL: Record<GauntletPlate, string> = { dCA1: 'A1', dCA2: 'A2', dCB1: 'B1', dCB2: 'B2', dW1a: 'W1a', dW1b: 'W1b', de1: 'e1', de2: 'e2', da: 'a', dh: 'h', dz1: 'z1', dz2: 'z2', dz3: 'z3' }
const k4Net = (s: S) => GAUNTLET_POOL[num(s, 'gym5_k4_net') % GAUNTLET_POOL.length]
function drawK4(s: S): void {
  const g = group(s, 'k4')
  const n = k4Net(s)
  const f = netForward(n)
  const vals = readList(s, 'gym5_k4_v', GAUNTLET_PLATES.length)
  const mk = marks.k4 ?? []
  const fails = num(s, 'gym5_k4_fails')
  const strip = (x0: number, x1: number, title: string, rule: string) => {
    const gr = gfx(s, g, { depth: DEPTH.shadow - 3 })
    gr.fillStyle(0x2a2430, 0.85)
    gr.fillRect(pw(x0), pw(2), pw(x1 - x0 + 1), 32)
    gr.lineStyle(1, 0x705848, 1)
    gr.strokeRect(pw(x0) + 0.5, pw(2) + 0.5, pw(x1 - x0 + 1) - 1, 31)
    txt(s, g, pw(x0) + 3, pw(2) + 2, title, { color: GOLD, depth: DEPTH.over + 2 })
    if (rule) txt(s, g, pw(x0) + 3, pw(4) - 7, rule, { color: GREY, depth: DEPTH.over + 2, shadow: false })
  }
  // SOFTMAX (x 32..38)
  strip(32, 38, 'SOFTMAX  >  LOSS', fails >= 1 ? 'KATA 1' : '')
  n.probs.forEach((p, i) => {
    const tx = [33, 35, 37][i]
    const gr = gfx(s, g, { depth: DEPTH.over + 1 })
    const h = Math.round(p * 16)
    gr.fillStyle(i === n.answer ? GOLD : TEAL, 1)
    gr.fillRect(pw(tx) + 4, pw(4) - 9 - h, 8, h)
    if (i === n.answer) star(gr, tc(tx), pw(4) - 12 - h, 3, PAPER)
    txt(s, g, tc(tx), pw(4) - 7, `${Math.round(p * 100)}%`, { color: i === n.answer ? GOLD : PAPER, center: true, depth: DEPTH.over + 2, shadow: false })
  })
  chip(s, g, tc(40), pw(4) + 2, `LOSS ${(-Math.log(n.probs[n.answer])).toFixed(2)}`, RED)
  // LINEAR 2 (x 26..30): z = W2 h + b2
  strip(26, 30, 'LINEAR', fails >= 1 ? 'h WENT TO 3 LOGITS' : '')
  txt(s, g, pw(26) + 3, pw(2) + 11, `W2 ${n.W2.map((w) => sgn(w, false)).join(' ')}`, { color: PAPER, depth: DEPTH.over + 2 })
  txt(s, g, pw(26) + 3, pw(2) + 18, 'LOGITS: W2 H + B2', { color: GREY, depth: DEPTH.over + 2, shadow: false })
  // TANH (x 21..25)
  strip(21, 25, 'TANH', 'SLOPE: 1 - H×H')
  txt(s, g, pw(21) + 3, pw(2) + 11, `a ${f.a.toFixed(2)}  h ${n.h.toFixed(2)}`, { color: PAPER, depth: DEPTH.over + 2 })
  // LINEAR 1 (x 12..20): a = W1 . e + b1
  strip(12, 20, 'LINEAR', fails >= 1 ? 'SHAPES: KATA 3' : '')
  txt(s, g, pw(12) + 3, pw(2) + 11, `W1 ${n.W1.map((w) => sgn(w, false)).join(' ')}   e ${f.e.map((v) => sgn(v, false)).join(' ')}`, { color: PAPER, depth: DEPTH.over + 2 })
  txt(s, g, pw(12) + 3, pw(2) + 18, 'A: W1.E + B1   1×2 TIMES 2×1', { color: GREY, depth: DEPTH.over + 2, shadow: false })
  // EMBEDDING (x 2..10)
  strip(2, 10, `EMBEDDING  ${[...n.tokens].join(' ')}`, fails >= 1 ? 'e = SUM OF ROWS: KATA 2' : '')
  const rowA = n.CA.map((v) => sgn(v, false)).join(' ')
  const rowB = n.CB.map((v) => sgn(v, false)).join(' ')
  txt(s, g, pw(2) + 3, pw(2) + 11, `ROW A ${rowA}   ROW B ${rowB}`, { color: PAPER, depth: DEPTH.over + 2 })
  const sumRows = [...n.tokens].map((t) => `ROW ${t}`).join(' + ')
  txt(s, g, pw(2) + 3, pw(2) + 18, `E: ${sumRows}`, { color: GREY, depth: DEPTH.over + 2, shadow: false })
  GAUNTLET_PLATES.forEach((k, i) => plate(s, g, K4_X[k], 4, K4_LABEL[k], vals[i], true, mk[i] ?? null))
  const t0 = num(s, 'gym5_k4_t0', -1)
  const secs = t0 >= 0 && !s.flag(GYM5_FLAGS.k4) ? Math.floor((state.playTimeMs - t0) / 1000) : -1
  hud(s, s.flag(GYM5_FLAGS.k4) ? [] : [{ t: `SET ${vals.filter((v) => v !== null).length}/13`, c: TEAL }, ...(secs >= 0 ? [{ t: `TIME ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, c: GOLD }] : [])])
}
def('gym5.early_k4', async (s) => {
  marks = {}
  drawK4(s)
  await shojiState(s, GYM5_FLAGS.k4, 1)
})
def('gym5.enter_k4', async (s) => {
  drawK4(s)
  if (s.flag('gym5_k4_intro')) return
  s.setFlag('gym5_k4_intro')
  await say(s, 'A long hall. At this end, a LOSS chip; at the far end, three tokens.\fBetween them, a whole tiny network, one layer to a strip.',
    'Thirteen plates. A lectern at the far end, and a stopwatch.\fWalk it back from the loss.',
    'A note on the first board: the lecture puts the rows side by side.\fThis hall adds them, and h is one number. It keeps the hall short.')
})
def('gym5.k4_start', async (s) => {
  if (s.flag(GYM5_FLAGS.k4) || num(s, 'gym5_k4_t0', -1) >= 0) return
  s.setFlag('gym5_k4_t0', Math.floor(state.playTimeMs))
  s.sfx('select')
  drawK4(s)
})
def('gym5.k4_plate', async (s) => {
  if (s.flag(GYM5_FLAGS.k4)) return say(s, 'EXACT. The plate is quiet.')
  const k = String(ctxProps(s).plate ?? 'dz1') as GauntletPlate
  const i = GAUNTLET_PLATES.indexOf(k)
  const vals = readList(s, 'gym5_k4_v', GAUNTLET_PLATES.length)
  if (num(s, 'gym5_k4_t0', -1) < 0) s.setFlag('gym5_k4_t0', Math.floor(state.playTimeMs))
  const v = await dial(s, K4_X[k], 4, DIAL_K4, vals[i] ?? 0, `${K4_LABEL[k]}  G`)
  if (v === null) return
  vals[i] = v
  writeList(s, 'gym5_k4_v', vals)
  if (marks.k4) marks.k4[i] = null
  s.sfx('switch_on')
  drawK4(s)
})
def('gym5.k4_lectern', async (s) => {
  if (s.flag(GYM5_FLAGS.k4)) return say(s, `THE GAUNTLET: EXACT MATCH x13. RANK ${String(s.getFlag('gym5_k4_rank') ?? 'A')}.`)
  const vals = readList(s, 'gym5_k4_v', GAUNTLET_PLATES.length)
  const blank = vals.filter((v) => v === null).length
  if (blank) return say(s, `THE LECTERN: ${blank} plate${blank > 1 ? 's are' : ' is'} still blank.`)
  if (!(await s.yesNo('Strike the lectern? The sensei will\ncompare every plate with autograd.'))) return
  const want = netAnswers(k4Net(s))
  const mk = GAUNTLET_PLATES.map((k, i) => same(vals[i], want[k]))
  marks.k4 = []
  drawK4(s)
  await line(s, CMP, '(Sensei Cmp hurries down the hall with a clipboard.)\fAutograd’s numbers on the left. Yours on the right. Here we go.')
  // walk the hall from the loss end to the tokens, plate by plate
  const order = [...GAUNTLET_PLATES].reverse()
  await s.cameraPan(Math.round((40 - s.pos('player')!.x) / 1), 0, params.fast ? 1 : 600)
  let x = 40
  for (const k of order) {
    const tx = K4_X[k]
    if (tx < x - 3) {
      await s.cameraPan(tx - s.pos('player')!.x + 2, 0, params.fast ? 1 : 260)
      x = tx
    }
    const i = GAUNTLET_PLATES.indexOf(k)
    marks.k4[i] = mk[i]
    drawK4(s)
    s.sfx(mk[i] ? 'select' : 'bump')
    await s.wait(params.fast ? 10 : 160)
  }
  await s.cameraReset(params.fast ? 1 : 500)
  if (mk.every(Boolean)) {
    const t0 = num(s, 'gym5_k4_t0', Math.floor(state.playTimeMs))
    const secs = Math.max(1, Math.round((state.playTimeMs - t0) / 1000))
    const rank = gauntletRank(secs)
    s.setFlag('gym5_k4_rank', rank)
    s.sfx('graph_solved')
    await opened(s, GYM5_FLAGS.k4, 1)
    drawK4(s)
    const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`
    await line(s, CMP, 'EXACT MATCH, thirteen times.', `${clock} on the stopwatch. Rank ${rank}.`,
      'No autograd anywhere in that hall, and every number agrees with it.\fThe sensei is through the door.')
    return
  }
  s.sfx('bump')
  const fails = bump(s, 'gym5_k4_fails')
  const firstBad = order.find((k) => !mk[GAUNTLET_PLATES.indexOf(k)])!
  await line(s, CMP, `${mk.filter(Boolean).length} of 13 match. Walking back from the loss,\fthe first one off is ${K4_LABEL[firstBad]}. Everything after it inherits it.`,
    'A hall is only fair once. I’ll set up a fresh network.')
  s.setFlag('gym5_k4_net', num(s, 'gym5_k4_net') + 1)
  s.clearFlag('gym5_k4_v')
  marks.k4 = []
  drawK4(s)
  if (fails >= 1) await say(s, 'New chalk on the strips’ boards: each layer names the kata\fthat covers it.')
})

// ============================================================================ the leader
async function gymTrainer(s: S, id: string, name: string, pre: string[], hint: string[], after: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...after)
    return
  }
  s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id)
  if (r.outcome !== 'win') return
  await line(s, name, ...hint)
}

def('gym5.early_top', () => {})

def('gym5.leader_intro', async (s) => {
  s.setFlag('gym5_leader_intro')
  await line(s, HINTON, 'Ah. You came through the long hall.\fSensei Cmp says every number agreed. That’s very rare. Come up.')
})

def('gym5.printout', async (s) => {
  if (!s.flag('badge_chain')) {
    await say(s, 'A thick printout on a stand, stamped SCOREWELL LABS.\fPROXY v19: ONE NEURON’S BACKWARD PASS, EVERY STEP.')
    return
  }
  await say(s, 'PROXY v19: ONE NEURON’S BACKWARD PASS, EVERY STEP.',
    'Page after page of gradients. You check a few by hand.\fEach one is exactly right.',
    'The last page has a heading: WHAT THIS NEURON IS FOR.\fUnder it, nothing. Somebody has pencilled a question mark.')
  if (!s.flag('nb_safety_seeing_inside')) {
    s.setFlag('gym5_printout')
    await s.unlockPage('safety_seeing_inside')
  }
})

def('gym5.scroll_top', (s) => say(s, 'A long scroll of brush-mark derivations, every one of them backwards.'))

def('gym5.hinton', async (s) => {
  if (s.hasBadge('chain')) {
    if (await leaderRematch(s, 'gym5')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    const i = Number(s.getFlag('gym5_hinton_line') ?? 0)
    s.setFlag('gym5_hinton_line', i + 1)
    const lines = [
      ['The labs are meeting in Waterloo, west along the 401.\fGo and listen, if they’ll let you.'],
      ['Read the printout on the stand, if you haven’t.\fEvery gradient in it is right. That isn’t the same as understanding it.'],
      ['In San Francisco David’s gym walked the gradients back for you.\fIn mine you did it yourself. Both are worth doing once.'],
    ]
    await line(s, HINTON, ...lines[i % lines.length])
    return
  }
  s.face('self', 'player')
  if (s.flag(GYM5_FLAGS.lost)) {
    await line(s, HINTON, 'Back again. Good. Losing is just a large gradient.\fIt tells you a lot about which way to go.')
  } else {
    await line(s, HINTON,
      'Hello, {player}. I’m Geoffrey Hinton. Welcome to the dojo.',
      'Ilse tells me you want to do it by hand.\fMost people only want to know that it works.',
      'My LLMMON keep odds on your next move. Bars, over your moves.\fUse one again and again, and they learn it, one step at a time.',
      'The step is the one you did in the first room:\fthe probability, minus one for the right answer. Shall we?')
  }
  const r = await s.trainerBattle('gym5_leader', { scriptWhiteOut: true })
  if (r.outcome !== 'win') {
    s.setFlag(GYM5_FLAGS.lost)
    await line(s, HINTON, 'You gave my bars a lot to learn from. That was the trouble.\fRest, mix it up, and come back.')
    await s.whiteOut()
    return
  }
  s.resumeMapMusic()
  await line(s, HINTON,
    'Very good. My bars never settled on you.',
    'The backward pass is the same everywhere: every operation has its\fown little rule, and you just apply them in reverse order.',
    'David Rumelhart, Ronald Williams and I wrote that up in 1986.\fYou met David’s gym, I think, in San Francisco. Good.',
    'Others had the mathematics before us. We showed it working.\fNow you can do it with no help at all.')
  await s.giveBadge('chain', HINTON)
  await s.unlockPage('build_by_hand')
  await line(s, HINTON,
    'I’ve added a page to your Notebook as well.',
    'There’s one more thing. Read the printout on the stand there.\fScorewell sent it to me this morning, about Proxy.',
    'I can check every one of those gradients by hand. You could too.\fThey tell me how each number would change the score.',
    'Not what the whole thing is after. So Proxy worries me.\fI can follow every number in it. I can’t tell you what it wants.',
    'The labs are meeting in Waterloo this week.\fGo and listen, if they’ll let you.',
    'They should hear what that printout doesn’t say.',
    'The road west crosses the ravine, and the bridge is closed for winter.\fThe badge lets your team use CHAIN RULE across it.',
    'Read the printout first. Then come and find me at the bridge,\fwest along King Street. I’ll show you.')
  s.setFlag('to_chain_lesson')
})
