// Gym 4: the Stream Tower in Mountain View (STORY_BIBLE §5). Leader Ioffe; Kaiming is a visiting
// researcher who built the optional basement puzzle (fan-in), not tower staff.
// Maps: tools/maps/mountainview.py (gym4_lobby, gym4_f1..f3, gym4_hard, gym4_top). Numbers:
// towerMath.ts (locked by content/__tests__/towerMath.test.ts).
//
// HOW THIS GYM TEACHES (makemore part 3: activations, gradients, BatchNorm - by doing)
//
//  2F SATURATION. A stream runs up the room through three tanh gates. Each gate shows its output
//    as a bar from -1 to +1 and a red G beside it: how much TOP would change if you nudged that
//    gate (the Gradient Gym's G, now worked out for you by the chain rule). The INIT DIAL starts
//    at x4: every gate is pinned at 1.0, the channel brims over, and every G reads 0.0. Pull the
//    LEARN lever and nothing moves (the deliberate wrong attempt everyone makes). Turn the dial
//    down: at x1 the gates sit mid-bar and every G is alive. Turn it too far (x1/2, x1/4) and the
//    stream reaching TOP is a trickle. The trainer on the mat sleeps until the floor can learn
//    (a dead neuron). The aha: a saturated unit has slope 0, so no gradient flows: no learning.
//    Once it learns, the G's are named: smallest at the bottom (vanishing toward the input).
//  3F DEPTH. A corridor of layers; each multiplies the stream by the GAIN dial times its own
//    hand-made pipe (0.95 .. 1.14, drawn as visibly different pipes). Lamps under the layers light
//    while the stream is healthy (2..8). Before every run the player PREDICTS: stand on the lamp you
//    think will be the last one lit, then the source opens and the camera follows the stream. Five
//    layers: only x1.0 lights all five (x0.8 fades at 4, x1.2 trips at 4: close is not close).
//    The shutter rolls up: twelve layers. x1.0 drifts and trips at layer 11 (the pipes run a touch
//    hot and it compounds); no dial setting survives. Kaiming walks in: good starting weights go a
//    long way, but no dial fixes a deep stack alone; fix the stream along the way. The halfway
//    gauge (after layer 6) turns it back to 4 by hand: x1.0 + gauge lights all twelve. Upstairs,
//    nobody stands at the gauge: how does a station know what "4" is?
//  4F BATCH. Seven layers (each 1.5v + 1: the stream grows AND drifts) and four source valves
//    (A always open). Two NORMALIZE stations can be installed in the channel slots. Each layer has
//    a little histogram (one bar per stream, the batch average as a white tick) that goes from
//    skewed and wide to tidy and centred after a station. With valve A alone, a station reads one
//    stream: its average is the stream itself, so it subtracts everything (0, every time). Open
//    three or more valves and the stations work; but only where they matter: (after 1, after 4),
//    (after 2, after 4) or (after 2, after 5). The top's BATCH CHECK plate wants 3+ streams. The
//    card on the rack adds the learned scale and shift and the test-time running averages.
//  B1 HARD MODE (optional, off the lobby; Kaiming's puzzle). Three gates fed by 1, 2 (one pipe
//    capped) and 4 inlets; each gate's own dial must make it see exactly 1: dial = 1 / (streams
//    flowing in). Three dial turns for three gates: count before you turn. Prize: a Heat Sink. His
//    note gives the real rule: random weights half cancel, so spread = sqrt(2 / inlets) for ReLU.
//  LEADER. Ioffe's arena (`stage_reset`, "Normalization"): batch-normalised stats. At the end of
//    each turn every stat's stages re-centre across the two mons on the field (mean 0, the gap
//    kept): +2 vs 0 becomes +1 vs -1. A boost is half as good and also weakens the foe; a drop on
//    the foe lifts you. His gym trainers use the same rule, so the player has met it three times.
//  Then BUILD page 4, the Normal Badge, and NORMALIZE taught outside at the washed-out footbridge.
//
// Every floor's state is in flags (FLAGS.md, Stage 3b) and redrawn on every entry
// (onEnterEarly), so saving mid-puzzle and continuing restores the dial, valves and stations as
// they were; nothing in the tower is a hold-a-key or timing solution, and no floor can soft-lock
// (every dial and station can be undone; the hard room has a reset pad).

import type Phaser from 'phaser'
import { PxText, measure } from '../ui/text'
import { DEPTH, FONT, H } from '../config'
import { params } from '../params'
import { def, line, say, walkTo, type S } from './util'
import { F1, F2, F3, HARD, floor1, floor2, floor3, hardGate, hardSolved, mean, round1, tenths } from './towerMath'
import { leaderRematch } from './postgame'

const KAIMING = 'Kaiming'
const IOFFE = 'Ioffe'
export const GYM4_FLAGS = {
  f1: 'gym4_f1', f2a: 'gym4_f2a', f2: 'gym4_f2', f3: 'gym4_f3', hard: 'gym4_hard', lost: 'gym4_ioffe_lost',
} as const
const F = {
  dial1: 'gym4_f1_dial', dead1: 'gym4_f1_dead', dim1: 'gym4_f1_dim',
  dial2: 'gym4_f2_dial', gauge2: 'gym4_f2_gauge', run2: 'gym4_f2_run', runs2: 'gym4_f2_runs', right2: 'gym4_f2_right',
  drift12: 'gym4_f2_drift12', met2: 'gym4_f2_kaiming', close2: 'gym4_f2_close',
  valves: 'gym4_f3_valves', slots: 'gym4_f3_slots', erased: 'gym4_f3_erased', smallBatch: 'gym4_f3_small',
  hardDials: 'gym4_hard_dials', hardTurns: 'gym4_hard_turns', hardPrize: 'gym4_hard_prize',
} as const
const num = (s: S, k: string, d: number): number => {
  const v = s.getFlag(k)
  return typeof v === 'number' ? v : d
}

// ============================================================================ drawing layer
type Thing = { destroy(): void }
interface Layer { map: string; groups: Map<string, Thing[]> }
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
    sc.events.on('update', () => { if (layer && s.state.map !== layer.map) clearLayer() })
    sc.events.once('shutdown', () => { clearLayer(); hooked = null })
  }
  if (!layer || layer.map !== s.state.map) {
    clearLayer()
    layer = { map: s.state.map, groups: new Map() }
  }
  return layer
}
function group(s: S, name: string): Thing[] {
  const L = getLayer(s)
  for (const t of L.groups.get(name) ?? []) t.destroy()
  const g: Thing[] = []
  L.groups.set(name, g)
  return g
}
function gfx(s: S, g: Thing[], o: { depth?: number; hud?: boolean } = {}): Phaser.GameObjects.Graphics {
  const sc = o.hud ? uiScene(s) : ow(s)
  const gr = sc.add.graphics().setDepth(o.depth ?? (o.hud ? 789 : DEPTH.shadow - 4))
  if (o.hud) gr.setScrollFactor(0)
  g.push(gr)
  return gr
}
function txt(s: S, g: Thing[], x: number, y: number, str: string, o: { font?: string; color?: number; depth?: number; center?: boolean; hud?: boolean; shadow?: boolean } = {}): PxText {
  const sc = o.hud ? uiScene(s) : ow(s)
  const font = (o.font ?? FONT.mini) as typeof FONT.mini
  const t = new PxText(sc, 0, 0, str, { font, color: o.color ?? 0xfcfaf0, shadowColor: 0x20222e, shadow: o.shadow === false ? 'none' : font === FONT.mini ? 'drop' : 'full' })
  t.setDepth(o.depth ?? (o.hud ? 790 : DEPTH.shadow - 3))
  if (o.hud) t.setScrollFactor(0)
  t.setPosition(o.center ? x - Math.ceil(measure(sc, font, str) / 2) : x, y)
  g.push(t)
  return t
}
/** A dark chip with mini text centred at (cx, y). */
function chip(s: S, g: Thing[], cx: number, y: number, str: string, color = 0xfcfaf0, bg = 0x20222e): void {
  const w = measure(ow(s), FONT.mini, str) + 4
  const gr = gfx(s, g, { depth: DEPTH.over + 2 })
  gr.fillStyle(bg, 0.9)
  gr.fillRect(Math.round(cx - w / 2), y, w, 9)
  txt(s, g, cx, y + 2, str, { color, center: true, depth: DEPTH.over + 3, shadow: false })
}
/**
 * HUD chip: one line of mini text, bottom-left (under dialogs, which cover it while open). The top of
 * the screen belongs to the puzzles (2F bars, 4F histograms) and the EVAL lamp; a panel there covered them.
 */
function hud(s: S, parts: Array<{ t: string; c?: number }>): void {
  const g = group(s, 'hud')
  if (!parts.length) return
  const sc = uiScene(s)
  const sep = '  '
  const w = parts.reduce((a, p, i) => a + measure(sc, FONT.mini, p.t) + (i ? measure(sc, FONT.mini, sep) : 0), 0) + 8
  const x = 4
  const y = H - 15
  const gr = gfx(s, g, { hud: true })
  gr.fillStyle(0x20222e, 0.88)
  gr.fillRect(x, y, w, 11)
  gr.fillStyle(0x48bcae)
  gr.fillRect(x, y + 11, w, 1)
  let cx = x + 4
  parts.forEach((p, i) => {
    if (i) cx += measure(sc, FONT.mini, sep)
    txt(s, g, cx, y + 3, p.t, { color: p.c ?? 0xfcfaf0, hud: true })
    cx += measure(sc, FONT.mini, p.t)
  })
}

// ============================================================================ channel tiles
type Flow = 'trickle' | 'healthy' | 'flood'
const flowOf = (v: number, lo = 0.3, hi = 0.95): Flow => (Math.abs(v) >= hi ? 'flood' : Math.abs(v) >= lo ? 'healthy' : 'trickle')
const NAME: Record<string, string> = { '': 'post', ew: 'h', e: 'end_w', w: 'end_e', ns: 'v', s: 'end_n', n: 'end_s' }
/** Paint a straight channel run (vertical or horizontal) cell by cell with a flow state each. */
async function paintRun(s: S, cells: Array<{ x: number; y: number; flow: Flow }>): Promise<void> {
  const at = new Set(cells.map((c) => `${c.x},${c.y}`))
  for (const c of cells) {
    const conn = ([['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]] as const).filter(([, dx, dy]) => at.has(`${c.x + dx},${c.y + dy}`)).map(([d]) => d).join('')
    await s.setTile('ground', c.x, c.y, `interior:channel_${c.flow}_${NAME[conn] ?? 'post'}`)
  }
}
/** Shallow water on the floor beside a brimming channel (or clear it). */
async function floodFloor(s: S, cells: Array<{ x: number; y: number }>, on: boolean, vertical: boolean): Promise<void> {
  for (const c of cells) await s.setTile('detail', c.x, c.y, on ? `interior:flood_floor_${vertical ? 'v' : 'h'}` : 0)
}

const GOLD = 0xf8d838
const RED = 0xff7060
const GREEN = 0x98e088
const BLUE = 0x88b8f0
const fmt = (v: number): string => (Math.abs(v) >= 9.95 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1))
/** OUT / TOP plates: rounded to one decimal like towerMath's round1 (a pinned gate reads 1.0). */
const fmtH = (v: number): string => { const t = round1(Math.abs(v)); return `${v < 0 && t > 0 ? '-' : ''}${t.toFixed(1)}` }
const said = (s: S, k: string): number => { const n = num(s, k, 0) + 1; s.setFlag(k, n); return n }
async function opened(s: S, flag: string): Promise<void> {
  s.setFlag(flag)
  s.puzzle.setVar(flag, true)
  s.sfx('gate_open')
  await s.wait(params.fast ? 50 : 400)
}

// ============================================================================ lobby
def('gym4.early_lobby', () => {})

def('gym4.guide', async (s) => {
  if (s.hasBadge('normal')) {
    await line(s, KAIMING, 'The Normal Badge! The whole tower is humming.\fI’m off to sketch the creek before I leave town. It’s running wild.')
    return
  }
  if (s.flag('gym4_guide')) {
    await rotate(s, 'kaiming_lobby', [
      ['Upstairs, read the G under each gate. If it says 0.0,\fthat gate is not learning, however hard you pull.'],
      ['My puzzle is down the stairs in the corner. Optional, and a bit hard.\fIt’s about how big to make the very first weights.'],
    ])
    return
  }
  s.setFlag('gym4_guide')
  await line(s, KAIMING,
    'Hello! I’m Kaiming. I’m visiting the tower this season.\fI study why very deep networks train at all.',
    'Each season the tower asks a visitor to build its basement puzzle.\fMine is down those stairs: how big to make the first weights.',
    'The tower itself is the leader’s. A stream runs up through every floor.\fGet it to the top alive. Not a trickle. Not a flood.',
    'The leader, Ioffe, is on the fifth floor. Good luck!')
  await line(s, KAIMING, 'Oh, and deep towers are hard on a team. I brought spares.')
  await s.giveItem('big_patch', 1)
})

def('gym4.plaque_leader', (s) => say(s, 'STREAM TOWER\nLeader: Ioffe', 'GYM MOTTO: Keep every layer in a healthy range.'))
def('gym4.plaque_badges', (s) => say(s, 'BADGE HOLDERS',
  'A fountain that never overflowed.\f“Yilong” (pending verification). Scratched underneath: “an hour ago, obviously”.'))
def('gym4.lobby_fountain', (s) => say(s, 'A NORMALIZE fountain. Whatever pours in,\fthe same gentle arc comes out.'))
def('gym4.statue', (s) => say(s, 'A statue of a LLMMON balancing a bucket on its head.', 'The plinth reads: NOT TOO FULL. NOT TOO EMPTY.'))
def('gym4.window', (s) => say(s, 'Mountain View, through the tower’s glass.\fThe fountain outside is flooding the street again.'))

// ============================================================================ 2F saturation
const F1X = 7
const F1GATES = [10, 7, 4]            // gate rows, first to third
const F1SEG = [[11, 12], [8, 9], [5, 6], [3]] // channel rows before gate 1, between, after gate 3
const dial1 = (s: S): number => num(s, F.dial1, F1.start)
const DIALART = (notch: number, n: number): string => (notch < Math.floor(n / 2) ? 'init_dial_high' : notch === Math.floor(n / 2) ? 'init_dial_mid' : 'init_dial_low')

async function drawF1(s: S): Promise<void> {
  const r = floor1(dial1(s))
  const flows: Flow[] = ['healthy', ...r.h.map((h) => flowOf(h))]
  const cells: Array<{ x: number; y: number; flow: Flow }> = []
  F1SEG.forEach((rows, i) => rows.forEach((y) => cells.push({ x: F1X, y, flow: flows[i] })))
  F1GATES.forEach((y, i) => cells.push({ x: F1X, y, flow: flows[i + 1] }))
  await paintRun(s, cells)
  for (let i = 0; i < 3; i++) {
    const rows = F1SEG[i + 1]
    const wet = flows[i + 1] === 'flood'
    await floodFloor(s, rows.flatMap((y) => [{ x: F1X - 1, y }, { x: F1X + 1, y }]), wet, true)
  }
  await s.swapStamp(DIALART(dial1(s), F1.notches.length), 2, 9, { tileset: 'interior' })
  const g = group(s, 'f1')
  F1GATES.forEach((gy, i) => {
    const cx = F1X * 16 + 8
    const cy = gy * 16 + 8
    // the tanh gate on the channel: a dark box with an S-curve
    const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
    gr.fillStyle(0x20303a, 1)
    gr.fillRect(cx - 7, cy - 6, 14, 12)
    gr.lineStyle(1, 0x48bcae, 1)
    gr.strokeRect(cx - 6.5, cy - 5.5, 13, 11)
    gr.lineStyle(1, 0xfcfaf0, 1)
    gr.beginPath()
    gr.moveTo(cx - 5, cy + 3)
    gr.lineTo(cx - 2, cy + 3)
    gr.lineTo(cx + 2, cy - 3)
    gr.lineTo(cx + 5, cy - 3)
    gr.strokePath()
    // its output bar, west of the channel: -1 .. +1, pinned ends turn red
    const h = r.h[i]
    const bx = 4 * 16 + 1
    const bw = 2 * 16 + 14
    const by = gy * 16 + 2
    const bar = gfx(s, g, { depth: DEPTH.over + 1 })
    bar.fillStyle(0x20222e, 0.9)
    bar.fillRect(bx - 1, by - 2, bw + 2, 15)
    bar.fillStyle(0x3a3448)
    bar.fillRect(bx, by, bw, 4)
    const mid = bx + Math.floor(bw / 2)
    const len = Math.round((bw / 2) * Math.min(1, Math.abs(h)))
    bar.fillStyle(Math.abs(h) >= 0.95 ? RED : 0x48bcae)
    bar.fillRect(h >= 0 ? mid : mid - len, by, len, 4)
    bar.fillStyle(0xfcfaf0)
    bar.fillRect(mid, by - 1, 1, 6)
    txt(s, g, bx + 1, by + 6, `${Math.abs(h) >= 0.95 ? 'PINNED' : 'OUT'} ${fmtH(h)}`, { color: Math.abs(h) >= 0.95 ? RED : 0xfcfaf0, depth: DEPTH.over + 2 })
    // its G, east of the channel
    const gv = tenths(r.g[i])
    chip(s, g, (F1X + 1) * 16 + 14, gy * 16 + 3, `G ${gv.toFixed(1)}`, gv < F1.minG ? RED : GREEN)
  })
  // TOP lamp at the head of the channel
  const lamp = gfx(s, g, { depth: DEPTH.over + 1 })
  const lit = r.top >= F1.minTop
  lamp.fillStyle(lit ? GOLD : 0x585868, 1)
  lamp.fillCircle(F1X * 16 + 8, 2 * 16 + 10, 5)
  chip(s, g, F1X * 16 + 8, 2 * 16 - 9, `TOP ${fmtH(r.top)} / 0.5`, lit ? GOLD : 0xc8c8d8)
  hud(s, s.flag(GYM4_FLAGS.f1) ? [] : [{ t: `INIT DIAL ${F1.labels[dial1(s)]}`, c: 0x48bcae }, { t: `TOP ${fmtH(r.top)}`, c: lit ? GOLD : 0xc8c8d8 }])
}

def('gym4.early_f1', async (s) => { await drawF1(s) })
def('gym4.enter_f1', async (s) => {
  await drawF1(s)
  if (!s.flag('gym4_f1_intro') && !s.flag(GYM4_FLAGS.f1)) {
    s.setFlag('gym4_f1_intro')
    await say(s, 'The stream rises through three gates. The channel is brimming.',
      'Every gate’s bar is pinned at the end, and the red G’s all read 0.0.\fA lever by the stairs says LEARN.')
  }
})

def('gym4.dial_f1', async (s) => {
  if (s.flag(GYM4_FLAGS.f1)) {
    await say(s, `INIT DIAL: ${F1.labels[dial1(s)]}. The gates hum along, mid-bar.`)
    return
  }
  const cur = dial1(s)
  const i = await s.choice(`INIT DIAL: now ${F1.labels[cur]}.\nThe weights start this big. Turn it to...`, [...F1.labels, 'LEAVE IT'], { cancelIndex: F1.labels.length })
  if (i < 0 || i >= F1.labels.length || i === cur) return
  s.setFlag(F.dial1, i)
  s.sfx(i > cur ? 'switch_off' : 'switch_on')
  await drawF1(s)
  const r = floor1(i)
  if (r.dead.length === 3) await say(s, 'The stream surges through. Every gate is still pinned at the end of its bar.')
  else if (r.dead.length) await say(s, `The first ${r.dead.length === 1 ? 'gate is' : 'gates are'} still pinned. G ${r.dead.map((d) => d + 1).join(' and ')} read 0.0.`)
  else if (r.top < F1.minTop) await say(s, 'The gates sit near the middle of their bars now.', `But the stream reaching TOP is thin: ${fmtH(r.top)}.`)
  else await say(s, 'The channel settles. Every gate sits mid-bar, and every G is alive.')
})

def('gym4.gate_f1', async (s) => {
  const t = s.ctx.sign as { ty: number } | undefined
  const i = F1GATES.indexOf(t?.ty ?? -1)
  if (i < 0) return
  const r = floor1(dial1(s))
  await say(s, `GATE ${i + 1}: a squash gate. Out comes tanh(weight × in).\fNo matter how much goes in, out is between -1 and 1.`,
    `Right now: OUT ${fmtH(r.h[i])}. Slope ${r.slope[i].toFixed(2)}. G ${tenths(r.g[i]).toFixed(1)}.`)
})
def('gym4.top_f1', async (s) => {
  const r = floor1(dial1(s))
  await say(s, `TOP: ${fmtH(r.top)}. The door’s lamp wants 0.5 or more,\fand LEARN wants every gate able to learn.`)
})

def('gym4.learn_lever', async (s) => {
  if (s.flag(GYM4_FLAGS.f1)) {
    await say(s, 'The LEARN lever is down. The floor learned.')
    return
  }
  const r = floor1(dial1(s))
  s.sfx('switch_on')
  await s.shake(200, 1)
  if (r.dead.length) {
    said(s, F.dead1)
    await say(s, 'You pull LEARN. Every gate is told to nudge its weight by its G.',
      r.dead.length === 3 ? 'Clunk. Nothing moves. Every G is 0.0, and 0.0 times anything is 0.0.'
        : `Gate${r.dead.length > 1 ? 's' : ''} ${r.dead.map((d) => d + 1).join(' and ')} stay put: G 0.0.\fA pinned gate can’t feel a nudge.`)
    return
  }
  if (r.top < F1.minTop) {
    said(s, F.dim1)
    await say(s, 'You pull LEARN. Every gate moves a little.', `But TOP still only reads ${fmtH(r.top)}. The door’s lamp stays dark.`)
    return
  }
  s.sfx('stat_up')
  await s.flash(0xc0fff0, 200)
  await say(s, 'You pull LEARN. Every gate’s bar shivers and shifts a notch.', 'The floor learned! The door by the stairs slides open.')
  await opened(s, GYM4_FLAGS.f1)
  await drawF1(s)
  await say(s, 'Look at the G’s: 0.4 at the top gate, 0.1 at the bottom one.',
    'Every gate on the way down multiplies in its own slope.\fThe further from TOP, the fainter the nudge.')
  await s.emote('g4_ada', 'exclaim')
  await line(s, 'Ace Ayo', 'Hm? Whoa. I was dreaming the stream was stuck at 1.\fCome here, challenger. I’m awake now!')
})

def('gym4.board_f1', async (s) => {
  await say(s, 'The board: a tanh curve. Flat at both ends.', 'Under it: “Flat means slope 0. Slope 0 means G 0.”')
  if (num(s, F.dead1, 0) >= 2) await say(s, 'Scribbled in the corner: “Weights too big:\nevery gate pinned.”', 'Under it: “Start them smaller.”')
  if (num(s, F.dim1, 0) >= 1) await say(s, 'And under that: “Not TOO small. Then nothing reaches the top.”')
})

def('gym4.ada', async (s) => {
  if (!s.flag(GYM4_FLAGS.f1) && !s.flag('trainer_gym4_a_defeated')) {
    await say(s, 'Ace Ayo is asleep on the mat. Her LLMMON is asleep too.', 'Nothing from the stream is reaching them.')
    return
  }
  await gymTrainer(s, 'gym4_a', 'Ace Ayo',
    ['Up here the arena re-centres everyone’s stats every turn.', 'Boost all you like: half of it ends up as my drop!'],
    ['A dead gate never learns, however loudly you ask.', 'Slope zero, G zero. I was a dead gate for an hour.'],
    ['Upstairs the corridor gets long. Bring a good dial hand.'])
})

// ============================================================================ 3F depth
// The dial sets the gain; nothing flows until the player stands on the lamp they think will be the
// LAST one lit (a pad under each layer) and opens the source. Then the stream runs layer by layer,
// the camera follows it, and the lamps light (gold), trip (red) or fade (blue). The last run stays
// drawn until the dial or the halfway gauge changes.
const dial2 = (s: S): number => num(s, F.dial2, F2.start)
const depth2 = (s: S): number => (s.flag(GYM4_FLAGS.f2a) ? F2.lampB : F2.lampA)
const gauge2 = (s: S): boolean => !!s.flag(F.gauge2)
const F2Y = 6
const PADY = 8
/** The last run: dial, gauge, depth and guess, or null (the source is shut). */
const lastRun = (s: S): { dial: number; gauge: boolean; depth: number; guess: number } | null => {
  const v = String(s.getFlag(F.run2) ?? '').split(',').map(Number)
  return v.length === 4 && v.every((n) => Number.isFinite(n)) ? { dial: v[0], gauge: !!v[1], depth: v[2], guess: v[3] } : null
}
const sameAsDial = (s: S, run: NonNullable<ReturnType<typeof lastRun>>): boolean => run.dial === dial2(s) && run.gauge === gauge2(s) && run.depth === depth2(s)

/** Draw 3F. `upTo` (during a run): only layers 1..upTo have been reached so far. */
async function drawF2(s: S, upTo?: number): Promise<void> {
  const depth = depth2(s)
  const run = lastRun(s)
  const live = run && sameAsDial(s, run) ? run : null
  const r = live ? floor2(live.dial, live.depth, live.gauge) : null
  const reached = r ? Math.min(upTo ?? depth, depth) : 0
  const val = (k: number): number => (r && k >= 1 && k <= reached ? r.s[k - 1] : NaN) // stream after layer k
  const cells: Array<{ x: number; y: number; flow: Flow }> = []
  for (let x = 3; x <= 29; x++) {
    const k = F2.layerX.filter((lx) => lx <= x).length
    const v = k === 0 ? (r ? F2.source : NaN) : val(k)
    const flow: Flow = Number.isNaN(v) ? 'trickle' : v > F2.max ? 'flood' : v < F2.min ? 'trickle' : 'healthy'
    cells.push({ x, y: F2Y, flow })
  }
  await paintRun(s, cells)
  await s.swapStamp(DIALART(F2.notches.length - 1 - dial2(s), F2.notches.length), 1, 8, { tileset: 'interior' })
  const g = group(s, 'f2')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  // lamps sit on the floor: drawn under characters (the player stands on them)
  const lamps = gfx(s, g, { depth: DEPTH.shadow - 2 })
  F2.layerX.forEach((lx, i) => {
    const cx = lx * 16 + 8
    const off = i >= depth
    // the layer's own pipe: hand-made, so each is a little different (wider = passes on more)
    const pipe = F2.pipes[i]
    const pw = Math.max(4, Math.min(12, Math.round(6 + (pipe - 1) * 50)))
    gr.fillStyle(off ? 0x3a3a48 : 0x20303a, 1)
    gr.fillRect(cx - Math.floor(pw / 2), F2Y * 16 + 2, pw, 12)
    gr.fillStyle(off ? 0x585868 : pipe > 1.05 ? 0xf0a040 : pipe < 1 ? BLUE : 0x48bcae)
    gr.fillRect(cx - Math.floor(pw / 2), F2Y * 16 + 2, pw, 2)
    if (off) return
    txt(s, g, cx, F2Y * 16 + 17, String(i + 1), { color: 0xc8d8e0, center: true, depth: DEPTH.over + 2 })
    // the lamp on the pad below
    const k = i + 1
    const lampY = PADY * 16 + 8
    const lampC = !r || k > reached ? 0x585868 : r.tripped === k ? RED : r.faded === k ? BLUE : k <= r.lastLit ? GOLD : 0x585868
    lamps.fillStyle(0x20222e, 0.9)
    lamps.fillCircle(cx, lampY, 6)
    lamps.fillStyle(lampC, 1)
    lamps.fillCircle(cx, lampY, 4)
    if (lampC === GOLD) { lamps.fillStyle(0xfff8c0, 1); lamps.fillRect(cx - 1, lampY - 2, 2, 2) }
    if (live && live.guess === k) {
      // the player's guess: a little white flag beside the lamp
      gr.fillStyle(0xfcfaf0)
      gr.fillTriangle(cx + 5, lampY - 7, cx + 10, lampY - 5, cx + 5, lampY - 3)
      gr.fillRect(cx + 4, lampY - 7, 1, 9)
    }
    // the stream's strength above the layer, once the run has reached it
    const v = val(k)
    if (Number.isNaN(v)) return
    const base = F2Y * 16 - 3
    gr.fillStyle(0x20222e, 0.85)
    gr.fillRect(cx - 5, base - 40, 10, 41)
    // the healthy band (2..8) as a faint backdrop: bar scale 0..10 over 36 px
    const sy = (u: number) => base - Math.round((36 * Math.min(10, u)) / 10)
    gr.fillStyle(0x30483c, 1)
    gr.fillRect(cx - 4, sy(F2.max), 8, sy(F2.min) - sy(F2.max))
    const h = Math.max(1, base - sy(v))
    gr.fillStyle(v < F2.min ? BLUE : v > F2.max ? RED : GREEN)
    gr.fillRect(cx - 3, base - h, 6, h)
    if (r && r.tripped === k) txt(s, g, cx, base - 39, 'TRIP', { color: RED, center: true, depth: DEPTH.over + 2 })
    chip(s, g, cx, base - 52, fmt(v), v < F2.min ? BLUE : v > F2.max ? RED : GREEN)
  })
  // the halfway gauge (after layer 6): it turns the stream back to 4 by hand when on
  if (depth >= F2.lampB) {
    const gx = F2.gaugeX * 16 + 8
    const gy = F2Y * 16 + 8
    gr.fillStyle(0x20222e, 1)
    gr.fillCircle(gx, gy, 6)
    gr.lineStyle(1, gauge2(s) ? GOLD : 0x8890a0, 1)
    gr.strokeCircle(gx, gy, 5)
    gr.lineStyle(1, 0xfcfaf0, 1)
    gr.lineBetween(gx, gy, gx + (gauge2(s) ? 0 : -3), gy - 4)
    chip(s, g, gx, F2Y * 16 + 25, gauge2(s) ? 'TO 4' : 'OFF', gauge2(s) ? GOLD : 0x8890a0)
  }
  const parts = [{ t: `GAIN ${F2.labels[dial2(s)]}`, c: 0x48bcae }, { t: `LAYERS ${depth}`, c: 0xc8d8e0 }]
  if (depth >= F2.lampB) parts.push({ t: `GAUGE ${gauge2(s) ? 'ON' : 'OFF'}`, c: gauge2(s) ? GOLD : 0xc8d8e0 })
  const runs = num(s, F.runs2, 0)
  if (runs) parts.push({ t: `GUESSED ${num(s, F.right2, 0)}/${runs}`, c: 0xc8d8e0 })
  hud(s, s.flag(GYM4_FLAGS.f2) ? [] : parts)
}

def('gym4.early_f2', async (s) => { await drawF2(s) })
def('gym4.enter_f2', async (s) => {
  await drawF2(s)
  if (!s.flag('gym4_f2_intro') && !s.flag(GYM4_FLAGS.f2)) {
    s.setFlag('gym4_f2_intro')
    await say(s, 'A long corridor of layers. Each one multiplies the stream\fby the GAIN dial. The source pours in 4.',
      'Under each layer, a lamp. It lights if the stream there is healthy:\fnot below 2, not above 8.',
      'A plate by the source: “Set the dial.”',
      '“Then stand on the lamp you think\nwill be the LAST one lit.”', '“And open the source.”')
  }
})

def('gym4.dial_f2', async (s) => {
  if (s.flag(GYM4_FLAGS.f2)) {
    await say(s, `GAIN DIAL: ${F2.labels[dial2(s)]}.`, 'A note taped to it: “Close is not exact.\nExact is not enough.”')
    return
  }
  const cur = dial2(s)
  const i = await s.choice(`GAIN DIAL: now ${F2.labels[cur]}.\nEach layer multiplies the stream by...`, [...F2.labels, 'LEAVE IT'], { cancelIndex: F2.labels.length })
  if (i < 0 || i >= F2.labels.length || i === cur) return
  s.setFlag(F.dial2, i)
  s.sfx('switch_on')
  await drawF2(s)
  s.toast(`GAIN ${F2.labels[i]}. NOW PICK A LAMP.`)
})

/** Follow the stream down the corridor, lighting lamps one by one. */
async function runStream(s: S): Promise<void> {
  const fast = params.fast
  const depth = depth2(s)
  const p = s.pos('player')
  const r = floor2(dial2(s), depth, gauge2(s))
  s.sfx('gate_open')
  for (let k = 0; k <= depth; k++) {
    await drawF2(s, k)
    if (p && !fast) {
      const fx = k === 0 ? 7 : Math.max(7, F2.layerX[k - 1])
      await s.cameraPan(fx - p.x, 0, k === 0 ? 400 : 160)
    }
    if (k === 0) continue
    if (r.tripped === k) {
      s.sfx('budget_out')
      await s.shake(300, 2)
      break
    }
    if (r.faded === k) {
      s.sfx('stat_down')
      break
    }
    s.sfx('counter_tick')
    if (k === F2.gaugeAfter && gauge2(s)) {
      s.sfx('select')
      await s.flash(0xfff4c0, 80)
    }
    await s.wait(fast ? 10 : 140)
  }
  await drawF2(s)
  await s.wait(fast ? 30 : 500)
  if (p && !fast) await s.cameraReset(500)
}

def('gym4.pad_f2', async (s) => {
  if (s.flag(GYM4_FLAGS.f2)) return
  const t = (s.ctx.trigger ?? s.ctx.sign) as { props?: Record<string, unknown> } | undefined
  const k = F2.layerX.indexOf(Number(t?.props?.col ?? -1)) + 1
  if (k < 1 || k > depth2(s)) return
  const setting = depth2(s) >= F2.lampB ? `${F2.labels[dial2(s)]}, gauge ${gauge2(s) ? 'on' : 'off'}` : F2.labels[dial2(s)]
  await say(s, `LAMP ${k}. Dial: ${setting}.`)
  if (!(await s.yesNo('The last lamp the stream lights?\nOpen the source and see!'))) return
  s.setFlag(F.run2, [dial2(s), gauge2(s) ? 1 : 0, depth2(s), k].join(','))
  await runStream(s)
  const depth = depth2(s)
  const r = floor2(dial2(s), depth, gauge2(s))
  const right = r.lastLit === k
  s.setFlag(F.runs2, num(s, F.runs2, 0) + 1)
  if (right) s.setFlag(F.right2, num(s, F.right2, 0) + 1)
  await drawF2(s)
  const what = r.tripped ? `It grows layer by layer until layer ${r.tripped} trips its breaker.`
    : r.faded ? `It shrinks layer by layer until layer ${r.faded} is only a trickle.`
      : `It arrives at layer ${depth} at ${fmt(r.s[depth - 1])}. Every lamp is lit!`
  const last = r.lastLit ? `The last lamp lit: ${r.lastLit}.` : 'Not one lamp lit.'
  const verdict = right ? 'You called it!' : `You guessed ${k}.`
  await say(s, `${what}\f${last} ${verdict}`)
  if (right) s.sfx('stat_up')
  await afterRun(s, r)
})

async function afterRun(s: S, r: ReturnType<typeof floor2>): Promise<void> {
  const depth = depth2(s)
  const x1 = F2.labels[dial2(s)] === 'x1.0'
  if (depth === F2.lampA) {
    if (!r.lit) {
      if (!x1 && !s.flag(F.close2) && (r.lastLit >= 2)) {
        s.setFlag(F.close2)
        await say(s, `${r.tripped ? 'A little over 1' : 'A little under 1'}, again and again.\fIt adds up faster than it looks.`)
      }
      return
    }
    await say(s, 'With a rattle, the shutter halfway down the corridor rolls up.\fThe layers keep going. Seven more.')
    await opened(s, GYM4_FLAGS.f2a)
    s.clearFlag(F.run2)
    await drawF2(s)
    return
  }
  if (r.lit) {
    // the gauge re-normalised the stream halfway: all twelve
    if (!s.flag(F.met2)) await kaimingWalkIn(s, true)
    await say(s, 'The stairs at the far end hum and unlock.')
    await opened(s, GYM4_FLAGS.f2)
    await drawF2(s)
    if (!s.flag(F.met2)) return
    await line(s, KAIMING, 'Upstairs the stream is many streams at once,\fand nobody stands by the gauge. Go and see how it knows what “4” is.')
    return
  }
  if (x1 && !gauge2(s)) {
    s.setFlag(F.drift12)
    if (!s.flag(F.met2)) {
      await say(s, 'x1.0, the same setting that lit all five. But these pipes\fare hand-made: each passes on a little more, or a little less.')
      await kaimingWalkIn(s, false)
    }
  }
}

/** Kaiming, visiting the tower, comes down from the stairs once the player has seen x1.0 drift (or beat it). */
async function kaimingWalkIn(s: S, solved: boolean): Promise<void> {
  s.setFlag(F.met2)
  const p = s.pos('player')
  if (!p) return
  s.spawn({ id: 'g4_kaiming2', sprite: 'kaiming', x: 29, y: 2, facing: 'down' })
  await s.emote('g4_kaiming2', 'note')
  await walkTo(s, 'g4_kaiming2', p.x + (p.x < 29 ? 1 : -1), 7, true)
  s.face('g4_kaiming2', 'player')
  s.face('player', 'g4_kaiming2')
  if (solved) {
    await line(s, KAIMING, 'Hello again! I was on my way down from the top floor.',
      'All twelve lit. You found it: no setting of the dial survives\fa deep stack by itself. You fixed the stream halfway.')
  } else {
    await line(s, KAIMING, 'Hello again! I was on my way down from the top floor.',
      'Exactly 1.0 on the dial, and it still drifted. These pipes are real:\fnone of them is exactly 1, and twelve of them multiply.',
      'Starting weights chosen with care get you a long way,\fdozens of layers. But training keeps moving them, and it compounds.',
      'The G’s going back down the stack multiply the same way.\fThat’s why deep towers were so hard to train.',
      'The dial can’t fix that alone. Try fixing the stream along the way.\fThere’s a gauge after layer 6.')
  }
  await walkTo(s, 'g4_kaiming2', 29, 2, false)
  s.despawn('g4_kaiming2')
}

def('gym4.layer_f2', async (s) => {
  const t = s.ctx.sign as { props?: Record<string, unknown> } | undefined
  const x = Number(t?.props?.col ?? 0)
  const i = F2.layerX.indexOf(x)
  if (x === F2.gaugeX && depth2(s) >= F2.lampB) {
    if (s.flag(GYM4_FLAGS.f2)) return say(s, 'THE HALFWAY GAUGE. Someone has to stand here and turn it.\fUpstairs, the stations do it by themselves.')
    await say(s, 'THE HALFWAY GAUGE, after layer 6. When it is ON, a keeper reads\fthe stream and turns it back to 4, whatever arrives.')
    const on = gauge2(s)
    if (!(await s.yesNo(on ? 'The gauge is ON. Switch it off?' : 'The gauge is OFF. Switch it on?'))) return
    if (on) s.clearFlag(F.gauge2)
    else s.setFlag(F.gauge2)
    s.sfx(on ? 'switch_off' : 'switch_on')
    await drawF2(s)
    return
  }
  if (x === 13 || x === 29) return say(s, x === 13 ? 'The shutter’s track. Lamp 5 is just before it.' : 'The far end of the corridor. The stairs up.')
  if (i < 0) return say(s, 'The stream runs along its channel.')
  if (i >= depth2(s)) return say(s, `LAYER ${i + 1}, behind the shutter.`)
  const run = lastRun(s)
  const r = run && sameAsDial(s, run) ? floor2(run.dial, run.depth, run.gauge) : null
  const v = r ? r.s[i] : NaN
  const pipe = F2.pipes[i]
  const more = pipe > 1 ? 'a touch more' : 'a touch less'
  await say(s, `LAYER ${i + 1}: a hand-made pipe.`, `At x1.0 it passes on ${pipe.toFixed(2)}\ntimes what comes in: ${more}.`,
    r ? (Number.isNaN(v) ? 'The stream never got this far.' : `Last run, the stream here: ${fmt(v)}.`) : 'The source is shut. Pick a lamp to open it.')
})

def('gym4.board_f2', (s) => say(s, 'The board: 0.8 × 0.8 × 0.8 × 0.8 = 0.41.\f1.2 × 1.2 × 1.2 × 1.2 = 2.07.',
  'Underneath: “1.0 × 1.0 × ... = 1.0. On paper.”',
  'And smaller: “Real pipes: 1.06, 0.95, 1.09, 1.02...”',
  'Larger: “NOW DO IT TWELVE TIMES.”'))

def('gym4.bo', (s) => gymTrainer(s, 'gym4_b', 'Ace Bo',
  ['Twelve layers deep and my LLMMON are still standing.', 'Want to see what the arena does to your boosts?'],
  ['Half my boost turned into your drop. Huh. Still hurt.'],
  ['Every layer multiplies. Little errors become big ones.', 'Same with stats up here: only the gap between us lasts.']))

// ============================================================================ 4F batch
const F3Y = 7
const valves = (s: S): boolean[] => { const m = num(s, F.valves, 0); return [true, !!(m & 2), !!(m & 4), !!(m & 8)] }
const slotsOf = (s: S): number[] => String(s.getFlag(F.slots) ?? '').split(',').filter((v) => v !== '').map(Number).sort((a, b) => a - b)
const STREAM_COL = [0xf8d838, 0x58c8f0, 0xf07898, 0x98e088]

async function drawF3(s: S): Promise<void> {
  const open = valves(s)
  const slots = slotsOf(s)
  const r = floor3(open, slots)
  const cells: Array<{ x: number; y: number; flow: Flow }> = []
  for (let x = 3; x <= 21; x++) {
    const k = F3.layerX.filter((lx) => lx <= x).length
    const v = k === 0 ? F3.sources.filter((_, i) => open[i]) : r.after[k - 1]
    const flow: Flow = !v || !v.length ? 'trickle' : v.some((a) => Math.abs(a) > F3.limit) ? 'flood' : v.every((a) => Math.abs(a) < 0.3) ? 'trickle' : 'healthy'
    cells.push({ x, y: F3Y, flow })
  }
  await paintRun(s, cells)
  const g = group(s, 'f3')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  // valves: A fixed, B-D wheels (gold = open)
  for (let k = 0; k < 4; k++) {
    const x = (k + 1) * 16 + 8
    gr.fillStyle(open[k] ? STREAM_COL[k] : 0x585868)
    gr.fillCircle(x, 10 * 16 + 5, 4)
    txt(s, g, x, 10 * 16 + 11, F3.valveNames[k], { center: true, color: open[k] ? STREAM_COL[k] : 0x8890a0, depth: DEPTH.over + 2 })
  }
  // stations on the channel
  for (const k of slots) {
    const x = F3.slotX[k] * 16 + 8
    gr.fillStyle(0xfcfaf0)
    gr.fillCircle(x, F3Y * 16 + 8, 6)
    gr.fillStyle(0x48bcae)
    gr.fillCircle(x, F3Y * 16 + 8, 4)
    txt(s, g, x, F3Y * 16 + 6, 'N', { center: true, color: 0x20222e, depth: DEPTH.over + 2, shadow: false })
  }
  // each layer's histogram: one bar per stream around a centre line, the batch average as a white tick
  F3.layerX.forEach((lx, i) => {
    const cx = lx * 16 + 8
    const top = 4 * 16 + 6
    const mid = top + 20
    const v = r.after[i] ?? []
    gr.fillStyle(0x20222e, 0.85)
    gr.fillRect(cx - 10, top, 20, 41)
    gr.fillStyle(0x485060)
    gr.fillRect(cx - 9, mid, 18, 1)
    if (!v.length) {
      txt(s, g, cx, mid - 3, '--', { center: true, color: 0x8890a0, depth: DEPTH.over + 2 })
    } else {
      const streams = F3.sources.map((_, k) => k).filter((k) => open[k])
      const w = Math.max(2, Math.floor(16 / v.length) - 1)
      v.forEach((a, j) => {
        const h = Math.round(Math.min(19, Math.abs(a) * 1.9))
        gr.fillStyle(Math.abs(a) > F3.limit ? RED : STREAM_COL[streams[j]])
        gr.fillRect(cx - 8 + j * (w + 1), a >= 0 ? mid - h : mid + 1, w, Math.max(1, h))
      })
      const m = Math.round(Math.max(-19, Math.min(19, mean(v) * 1.9)))
      gr.fillStyle(0xffffff)
      gr.fillRect(cx - 10, mid - m, 3, 1)
      gr.fillRect(cx + 7, mid - m, 3, 1)
    }
    if (r.tripped === i + 1) txt(s, g, cx, top + 1, 'TRIP', { center: true, color: RED, depth: DEPTH.over + 2 })
    txt(s, g, cx, F3Y * 16 + 17, String(i + 1), { color: 0xc8d8e0, center: true, depth: DEPTH.over + 2 })
  })
  // the top: batch check
  gr.fillStyle(r.ok ? GOLD : 0x585868)
  gr.fillCircle(21 * 16 + 8, F3Y * 16 + 8, 5)
  const left = F3.stations - slots.length
  hud(s, s.flag(GYM4_FLAGS.f3) ? [] : [{ t: `STREAMS ${r.n}`, c: r.n >= F3.minBatch ? GREEN : 0xfcfaf0 }, { t: `STATIONS ${left} LEFT`, c: 0x48bcae }])
}

def('gym4.early_f3', async (s) => { await drawF3(s) })
def('gym4.enter_f3', async (s) => {
  await drawF3(s)
  if (!s.flag('gym4_f3_intro') && !s.flag(GYM4_FLAGS.f3)) {
    s.setFlag('gym4_f3_intro')
    await say(s, 'Seven layers. Above each one, a little chart: one bar per stream.',
      'Each layer makes the stream bigger AND pushes it up.\fBy layer 4 it has tripped the breaker.',
      'A rack by the stairs holds two NORMALIZE stations.\fThe slots in the channel take them.')
  }
})

async function checkF3(s: S, why: 'slot' | 'valve'): Promise<void> {
  await drawF3(s)
  const r = floor3(valves(s), slotsOf(s))
  if (r.erased && !s.flag(F.erased)) {
    s.setFlag(F.erased)
    await say(s, 'The station reads the stream, works out its average,\fand subtracts it. Its average is the stream itself.',
      'Out comes 0. Whatever valve A sends, 0 comes out.\fOne stream is not enough to tell what “normal” is.')
    return
  }
  if (r.tripped) {
    if (why === 'slot' && slotsOf(s).length === F3.stations) await say(s, `Layer ${r.tripped}’s breaker still trips.`, 'Too many layers in a row without a station.')
    return
  }
  if (r.n < F3.minBatch) {
    s.setFlag(F.smallBatch)
    await say(s, `The stream${r.n > 1 ? 's reach' : ' reaches'} the top. The BATCH CHECK plate stays dark:`, r.n > 1 ? '“Two streams. Stations need 3+\nto trust an average.”' : '“One stream. Stations need 3+\nto trust an average.”')
    return
  }
  if (s.flag(GYM4_FLAGS.f3)) return
  s.sfx('stat_up')
  await s.flash(0xc0fff0, 200)
  await say(s, 'Every chart is tidy: centred on the line, no taller than the last.\fThe whole batch reaches the top. BATCH CHECK: lit!',
    'The door to the fifth floor slides open.')
  await opened(s, GYM4_FLAGS.f3)
  await drawF3(s)
  await say(s, 'A card on the rack: “Each station also\nlearns two knobs: a scale and a shift.”',
    '“So a layer can undo the centring\nwhen that helps it learn.”',
    '“On test day a station sees one stream\nat a time.”', '“So it uses the averages it remembered\nfrom training.”')
}

def('gym4.valve', async (s) => {
  const t = s.ctx.sign as { props?: Record<string, unknown> } | undefined
  const k = Number(t?.props?.idx ?? 0)
  const open = valves(s)
  const name = F3.valveNames[k]
  const yes = await s.yesNo((open[k] ? `VALVE ${name}: open.\nShut it?` : `VALVE ${name}: shut.\nOpen it?`))
  if (!yes) return
  s.setFlag(F.valves, num(s, F.valves, 0) ^ (1 << k))
  s.sfx(open[k] ? 'switch_off' : 'switch_on')
  await checkF3(s, 'valve')
})

def('gym4.slot', async (s) => {
  const t = s.ctx.sign as { props?: Record<string, unknown> } | undefined
  const x = Number(t?.props?.col ?? 0)
  const k = F3.slotX.indexOf(x)
  const r = floor3(valves(s), slotsOf(s))
  if (k < 0) {
    const i = F3.layerX.indexOf(x)
    if (i >= 0) {
      const v = r.after[i] ?? []
      return say(s, `LAYER ${i + 1}: each stream times 1.5, plus 1.`, v.length ? `Here: ${v.map(fmt).join(', ')}. Average ${fmt(mean(v))}.` : 'Dark: a breaker tripped below.')
    }
    if (x === 21) return say(s, 'BATCH CHECK: lights when 3 or more streams\freach the top without tripping a breaker.')
    return say(s, 'The stream runs along its channel.')
  }
  const slots = slotsOf(s)
  const where = k === 0 ? 'right after the source' : `after layer ${k}`
  if (slots.includes(k)) {
    if (!(await s.yesNo(`A NORMALIZE station, ${where}.\nTake it out?`))) return
    s.setFlag(F.slots, slots.filter((v) => v !== k).join(','))
    s.sfx('switch_off')
    await checkF3(s, 'slot')
    return
  }
  if (slots.length >= F3.stations) {
    await say(s, `An empty slot, ${where}.\fBoth stations are in use. Take one out first.`)
    return
  }
  if (!(await s.yesNo(`An empty slot, ${where}.\nInstall a NORMALIZE station?`))) return
  s.setFlag(F.slots, [...slots, k].join(','))
  s.sfx('switch_on')
  await checkF3(s, 'slot')
})

def('gym4.station_rack', async (s) => say(s, `A rack for NORMALIZE stations. ${F3.stations - slotsOf(s).length} of ${F3.stations} left on it.`,
  'Each one reads every stream passing through,\fthen re-centres them on 0 and evens out their spread.'))

def('gym4.board_f3', async (s) => {
  await say(s, 'The board: four streams, a bar chart, a sum, a divide.\f“AVERAGE: add them up, divide by how many.”')
  if (s.flag(F.erased)) await say(s, 'Underneath: “The average of ONE thing is that thing.”')
  if (s.flag(F.smallBatch)) await say(s, 'And: “Two is still a guess. Three is a batch.”')
})

def('gym4.cy', (s) => gymTrainer(s, 'gym4_c', 'Scholar Cy',
  ['The stations re-centre the streams between layers.', 'The arena re-centres our stats between turns. Same idea!'],
  ['Re-centred. And your lead stayed a lead. You get it.'],
  ['A station has to see the whole batch.\fOne stream on its own looks perfectly average. To itself.']))

// ============================================================================ B1 hard mode
const hardDials = (s: S): number[] => { const v = String(s.getFlag(F.hardDials) ?? ''); const a = v.split(',').map(Number); return a.length === 3 && a.every((n) => n >= 0 && n < HARD.notches.length) ? a : [...HARD.start] }
const hardTurns = (s: S): number => num(s, F.hardTurns, HARD.turns)
const HX = [3, 7, 11]

function drawHard(s: S): void {
  const d = hardDials(s)
  const g = group(s, 'hard')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  HX.forEach((gx, k) => {
    const cx = gx * 16 + 8
    // inlet spouts on the wall: flowing ones blue, a capped one grey with a red cap
    for (let p = 0; p < HARD.pipes[k]; p++) {
      const px = cx - (HARD.pipes[k] - 1) * 4 + p * 8
      const flowing = p < HARD.flowing[k]
      gr.fillStyle(flowing ? 0x58a8f0 : 0x707080)
      gr.fillRect(px - 2, 10, 4, 14)
      if (!flowing) { gr.fillStyle(RED); gr.fillRect(px - 3, 22, 6, 3) }
    }
    const sees = hardGate(k, d[k])
    const ok = sees === 1
    gr.fillStyle(0x20303a)
    gr.fillRect(cx - 7, 5 * 16 + 2, 14, 12)
    gr.lineStyle(1, ok ? 0x98e088 : sees > 1 ? RED : BLUE)
    gr.strokeRect(cx - 6.5, 5 * 16 + 2.5, 13, 11)
    chip(s, g, cx, 4 * 16 + 2, `SEES ${sees >= 1 ? sees : sees === 0.5 ? '1/2' : '1/4'}`, ok ? GREEN : sees > 1 ? RED : BLUE)
    chip(s, g, cx, 7 * 16 + 2, HARD.labels[d[k]], 0xfcfaf0)
    txt(s, g, cx, 3 * 16 + 4, ['A', 'B', 'C'][k], { center: true, color: GOLD, depth: DEPTH.over + 2 })
  })
  // the red reset pad
  gr.fillStyle(0xc03838, 0.85)
  gr.fillRect(13 * 16 + 2, 8 * 16 + 2, 12, 12)
  hud(s, s.flag(GYM4_FLAGS.hard) ? [] : [{ t: `DIAL TURNS ${hardTurns(s)}`, c: hardTurns(s) ? 0x48bcae : RED }])
}

def('gym4.early_hard', (s) => drawHard(s))
def('gym4.enter_hard', async (s) => {
  drawHard(s)
  if (!s.flag('gym4_hard_intro')) {
    s.setFlag('gym4_hard_intro')
    await say(s, 'HARD MODE. Three gates, three dials, three turns.', 'Every gate should see exactly 1. Count what pours into each.')
  }
})
def('gym4.hard_gate', async (s) => {
  const k = Number((s.ctx.sign as { props?: Record<string, unknown> } | undefined)?.props?.idx ?? 0)
  const name = ['A', 'B', 'C'][k]
  const capped = HARD.pipes[k] - HARD.flowing[k]
  await say(s, `GATE ${name}: ${HARD.pipes[k]} pipe${HARD.pipes[k] > 1 ? 's' : ''} above it.` + (capped ? `\n${capped} of them capped and dry.` : ''),
    `Each flowing pipe brings 1. It sees: dial × what flows in = ${hardGate(k, hardDials(s)[k])}.`)
})
def('gym4.hard_dial', async (s) => {
  const k = Number((s.ctx.sign as { props?: Record<string, unknown> } | undefined)?.props?.idx ?? 0)
  if (s.flag(GYM4_FLAGS.hard)) return say(s, 'The dial is locked where you left it. Every gate sees 1.')
  const d = hardDials(s)
  if (hardTurns(s) <= 0) return say(s, 'Out of dial turns. The red pad by the trophy resets the room.')
  const i = await s.choice(`DIAL ${['A', 'B', 'C'][k]}: ${HARD.labels[d[k]]}.\nTurn it to...`, [...HARD.labels, 'LEAVE IT'], { cancelIndex: HARD.labels.length })
  if (i < 0 || i >= HARD.labels.length || i === d[k]) return
  d[k] = i
  s.setFlag(F.hardDials, d.join(','))
  s.setFlag(F.hardTurns, hardTurns(s) - 1)
  s.sfx('switch_on')
  drawHard(s)
  if (hardSolved(d)) {
    s.setFlag(GYM4_FLAGS.hard)
    s.sfx('gate_open')
    await say(s, 'All three gates see exactly 1. The trophy’s case clicks open.')
    if (!s.flag(F.hardPrize)) {
      s.setFlag(F.hardPrize)
      await s.giveItem('heat_sink', 1)
    }
    drawHard(s)
  } else if (hardTurns(s) <= 0) {
    await say(s, 'That was the last turn, and not every gate sees 1.\fThe red pad resets the dials and the turns.')
  }
})
def('gym4.hard_reset', async (s) => {
  if (s.flag(GYM4_FLAGS.hard)) return
  if (hardTurns(s) === HARD.turns && !s.getFlag(F.hardDials)) return
  s.clearFlag(F.hardDials)
  s.clearFlag(F.hardTurns)
  s.sfx('select')
  drawHard(s)
  s.toast('DIALS RESET')
})
def('gym4.hard_plaque', (s) => say(s, s.flag(F.hardPrize) ? 'HARD MODE: CLEARED. The case is empty.' : 'HARD MODE PRIZE: a Heat Sink.\fFor whoever sets all three gates in three turns.'))
def('gym4.board_hard', (s) => say(s, 'A note in Kaiming’s hand: “More inlets,\nsmaller weights.”',
  '“Each gate should see about the same,\nwhatever feeds it.”',
  '“Here every inlet flows the same way,\nso we divide by the count.”',
  '“In a real network the weights are\nrandom, and half cancel out.”',
  '“So the sum grows only like the SQUARE\nROOT of the number of inlets.”',
  '“Start each weight’s spread at the\nsquare root of (2 divided by inlets).”',
  '“The 2 is for ReLU, which switches\nabout half of them off.”'))

// ============================================================================ trainers
async function gymTrainer(s: S, id: string, name: string, pre: string[], post: string[], after: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...after)
    return
  }
  if (s.self) s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id, { background: 'gym_tower' })
  if (r.outcome !== 'win') return
  await line(s, name, ...post)
}

// ============================================================================ the leader
const rotate = (s: S, key: string, pages: string[][]): Promise<void> => {
  const i = num(s, `gym4_rot_${key}`, 0)
  s.setFlag(`gym4_rot_${key}`, i + 1)
  return line(s, KAIMING, ...pages[i % pages.length])
}

def('gym4.leader_intro', async (s) => {
  s.setFlag('gym4_leader_intro')
  if (s.hasBadge('normal')) return
  await s.emote('g4_ioffe', 'note')
  await line(s, IOFFE, 'You came up through all three floors. Come up, come up.')
})

const POST: string[][] = [
  ['Every floor below is the same stream. Only the fixes change.'],
  ['When the stream behaves, everything upstairs can learn faster.\fThat was the whole point. Tidy streams, quicker training.'],
  ['Christian and I wrote it up in 2015. The stations had\fmany cousins later. Layers, groups, instances...'],
  ['Each season a visiting researcher builds the basement puzzle.\fThis season it is about starting weights. Fitting.'],
]

def('gym4.ioffe', async (s) => {
  if (s.hasBadge('normal')) {
    if (await leaderRematch(s, 'gym4')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    const i = num(s, 'gym4_ioffe_line', 0)
    s.setFlag('gym4_ioffe_line', i + 1)
    await line(s, IOFFE, ...POST[i % POST.length])
    return
  }
  // stage the talk: the challenger steps back off the dais so Ioffe stays in view
  const p = s.pos('player')
  if (p && p.y <= 3) {
    await s.move('player', 'down')
    s.face('player', 'up')
  }
  s.face('self', 'player')
  if (s.flag(GYM4_FLAGS.lost)) {
    await line(s, IOFFE, 'Welcome back. The arena keeps every gap and drops the drift.\fShall we?')
  } else {
    await line(s, IOFFE,
      'I’m Ioffe. I like a stream that behaves.',
      'You saw it downstairs: too big and the gates pin, too small and it fades,\fand no dial setting survives a deep enough tower.',
      'So the stations measure the whole batch between layers,\fand re-centre it on its own average, and even out its spread.',
      'My arena does the same to the two of us. At the end of every turn,\feach stat is re-centred across the field.',
      'Raise your Attack by two and you keep one, and mine drops one.\fThe gap stays. The drift goes. Shall we?')
  }
  const r = await s.trainerBattle('gym4_leader', { scriptWhiteOut: true })
  if (r.outcome !== 'win') {
    s.setFlag(GYM4_FLAGS.lost)
    await line(s, IOFFE, 'A good fight. Rest your team, and come back steady.')
    await s.whiteOut()
    return
  }
  s.resumeMapMusic()
  {
    const q = s.pos('player')
    if (q && q.y <= 3) {
      await s.move('player', 'down')
      s.face('player', 'up')
    }
  }
  await line(s, IOFFE,
    'Well played. The arena kept every gap you made, and none of the drift.',
    'That’s what the stations do for a deep network:\fevery layer gets a stream it can work with.',
    'Then the whole tower can learn at once, and faster.\fChristian Szegedy and I called it batch normalization.',
    'Good starting weights are the other half of it.\fGood start, steady stream. This is yours.')
  await s.giveBadge('normal', IOFFE)
  if (await s.unlockPage('build_norm')) await s.wait(params.fast ? 100 : 1400)
  await line(s, IOFFE,
    'With the Normal Badge your team can NORMALIZE rough water:\fcalm it into a raft and ride across.',
    'The footbridge east of town washed out in the creek.\fThat’s your way to the bay. The mat is the quick way down.')
})

def('gym4.early_top', (s) => {
  const g = group(s, 'top')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  for (const x of [2, 12]) {
    const cx = x * 16 + 8
    const cy = 3 * 16 + 8
    gr.fillStyle(0xfcfaf0)
    gr.fillCircle(cx, cy, 6)
    gr.fillStyle(0x48bcae)
    gr.fillCircle(cx, cy, 4)
    txt(s, g, cx, cy - 2, 'N', { center: true, color: 0x20222e, depth: DEPTH.over + 2, shadow: false })
  }
})
def('gym4.top_stream', (s) => say(s, 'The tower’s stream, arriving at the top floor.\fIt passed a NORMALIZE station between every few layers.',
  'Healthy all the way up. Not a trickle. Not a flood.'))
def('gym4.top_fountain', (s) => say(s, 'A NORMALIZE fountain. The stream comes in lumpy\fand leaves in a perfect, even arc.'))
def('gym4.trophy', (s) => say(s, 'A trophy: STEADIEST STREAM, BAY AREA INVITATIONAL.', 'The engraving is perfectly centred.'))
