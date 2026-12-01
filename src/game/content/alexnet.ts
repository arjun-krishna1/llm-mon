// AlexNet, the third of the Three Ancestors (Stage 5c, CONTENT-S5C): deep in Cascade Data Centre, past Pod Zero (the
// hall Cascade opened with, dark: DILATE), in the 2012 room. Maps `cdc_podzero`, `cdc_alexnet` (tools/maps/cascade.py).
// Optional; reached from the power room over the cable trench (CHAIN RULE). Pure model: alexnetMath.ts (tested).
//
// The puzzle is an ablation, the way people found out what mattered (STAGE5_CRITIQUE P-2: no longer "pick the bigger
// option"). The rig is set to the full 2012 recipe; the board shows its test-error curve in gold (15.3%) and four
// lettered runs, each with ONE ingredient taken out, in a shuffled order. Each bay (IMAGENET, THE TWO GPUs, RELU,
// DROPOUT) says what that ingredient did; the player matches each bay to the run that lost it by the curve's shape
// (too few pictures: drops fast, then stalls high; no GPUs: barely moves; tanh: slow; no dropout: turns back up).
// A wrong match describes the run picked, so the player learns to read curves. All four matched: AlexNet wakes.
// AlexNet fights under its own arena rule (`dropout`: each turn one move on each side drops out). Hard but catchable;
// knocked out, it settles back into the rig and can be met again.

import { def, say, type S } from './util'
import { eggLine } from './eggs'
import { chip, gfx, group, txt } from './highway401'
import { ABLATION, BAYS, BAY_TEXT, DAYS, FULL, START, WIN, bayOf, curve, letterOf, shuffle, type Bay, type Recipe } from './alexnetMath'
import { rollEncounter, wildRequest } from '../adapters/monInfo'
import { ENCOUNTER_TABLES } from '../data/encounters'
import { DEPTH, TILE } from '../config'
import { params } from '../params'

const AX = {
  perm: 's5c_ax_perm', runs: 's5c_ax_runs', solved: 's5c_ax_solved', wrong: 's5c_ax_wrong',
  met: 'alexnet_met', caught: 'alexnet_caught', beaten: 'alexnet_beaten',
} as const
const matchFlag = (b: Bay): string => `s5c_ax_m_${b}`
const BATTLE = {
  background: 'data_centre', music: 'battle_legend', introText: 'AlexNet roars out of the twin-GPU rig!',
  arena: ENCOUNTER_TABLES.cascade_alexnet?.arena,
}
const COL: Record<string, number> = { A: 0x48d8e8, B: 0xf88898, C: 0x98e088, D: 0xd4dae6 }
function perm(s: S): string {
  let p = String(s.getFlag(AX.perm) ?? '')
  if (p.length !== 4) {
    p = shuffle(Math.random)
    s.setFlag(AX.perm, p)
  }
  return p
}
const matched = (s: S, b: Bay): boolean => !!s.getFlag(matchFlag(b))

// ============================================================================ Pod Zero
def('pz.rack', (s) => eggLine(s, 's5c_pz_rack', [
  ['A dead rack under a dust sheet. A label: COMMISSIONED 2012.', 'Its fans haven’t turned in years.'],
  ['An old graphics card on the floor, two fans, gamer stickers.', 'Someone wrote on it in marker: “3 GB. NOT ENOUGH. NEED TWO.”'],
  ['A rack of old servers. The lamps are dark. Then one blinks. Then it doesn’t.'],
]))
def('pz.plaque', (s) => say(s, 'POD ZERO. CASCADE’S FIRST HALL, 2012.', 'Kept for parts. Never relit. Under it, in marker:\f“Something in the back room still runs on these. Don’t ask.”'))
def('pz.boxes', (s) => say(s, 'Boxes of old graphics cards. Each one was made for playing games.', 'In 2012 somebody found out they were very good at something else.'))

// ============================================================================ the 2012 room
const BX = 6 * TILE
const BY = 2
const BW = 12 * TILE
const BH = 60
function drawBoard(s: S, upTo = 1): void {
  const g = group(s, 'ax_board')
  const gr = gfx(s, g, DEPTH.over + 10)
  gr.fillStyle(0x10131f, 1)
  gr.fillRect(BX, BY, BW, BH)
  gr.lineStyle(1, 0x48bcae, 1)
  gr.strokeRect(BX + 0.5, BY + 0.5, BW - 1, BH - 1)
  const L = BX + 24
  const R = BX + BW - 40
  const T = BY + 10
  const B = BY + BH - 10
  const px = (t: number) => L + ((R - L) * t) / DAYS
  const py = (e: number) => B - (B - T) * (e / START)
  // axes, ticks and numbers
  gr.fillStyle(0x6880b8, 1)
  gr.fillRect(L - 1, T, 1, B - T + 1)
  gr.fillRect(L - 1, B, R - L + 2, 1)
  for (const [e, label] of [[1, '100%'], [0.5, '50%'], [0, '0%']] as Array<[number, string]>) {
    gr.fillRect(L - 3, Math.round(py(e * START)), 2, 1)
    txt(s, g, BX + 2, Math.round(py(e * START)) - 3, label, 0xd4dae6, DEPTH.over + 11)
  }
  for (const d of [0, 3, 6]) txt(s, g, Math.round(px(d)) - 2, B + 2, `D${d}`, 0xd4dae6, DEPTH.over + 11)
  gr.fillStyle(0xff7060, 1)
  for (let y = T; y < B; y += 3) gr.fillRect(Math.round(px(DAYS)), y, 1, 1)
  txt(s, g, BX + 2, BY + 1, 'TEST ERROR (TOP-5)', 0xd4dae6, DEPTH.over + 11)
  // the four ablations (lettered, shuffled), then the full recipe in gold on top
  const p = perm(s)
  const plot = (r: Recipe, col: number, frac: number, label?: string) => {
    const pts = curve(r)
    const n = Math.max(2, Math.round(pts.length * frac))
    gr.lineStyle(1, col, 1)
    for (let i = 1; i < n; i++) gr.lineBetween(px(pts[i - 1].t), py(pts[i - 1].test), px(pts[i].t), py(pts[i].test))
    if (label && frac >= 1) txt(s, g, Math.round(px(DAYS)) + 3, Math.round(py(pts[pts.length - 1].test)) - 3, label, col, DEPTH.over + 11)
  }
  for (const letter of 'ABCD') plot(ABLATION[bayOf(p, letter)], COL[letter], upTo, letter)
  plot(FULL, 0xf8d838, upTo)
  if (upTo >= 1) txt(s, g, Math.round(px(DAYS)) + 3, Math.round(py(0.153)) - 3, '15.3%', 0xf8d838, DEPTH.over + 11)
  txt(s, g, BX + BW - 2, BY + 1, 'GOLD: 2012', 0xf8d838, DEPTH.over + 11, { center: false })
  drawStatus(s)
}
/** HUD strip (bottom left): which bay is matched to which run. */
function drawStatus(s: S): void {
  const g = group(s, 'ax_status')
  const p = perm(s)
  const parts = BAYS.map((b) => `${b === 'act' ? 'ACT' : b.toUpperCase()}:${matched(s, b) ? letterOf(p, b) : '?'}`)
  const t = txt(s, g, 8, 160 - 13, parts.join('  '), 0xfcfaf0, 791, { hud: true })
  const gr = gfx(s, g, 790, true)
  gr.fillStyle(0x20222e, 0.9)
  gr.fillRect(4, 160 - 15, t.width + 8, 11)
  // short labels over the bays themselves
  const bays = group(s, 'ax_bays')
  chip(s, bays, 3 * TILE, 5 * TILE - 2, 'DATA', 0xd4dae6)
  chip(s, bays, 21 * TILE, 4 * TILE - 2, 'CHIPS', 0xd4dae6)
  chip(s, bays, 4 * TILE, 11 * TILE - 4, 'ACT', 0xd4dae6)
  chip(s, bays, 20 * TILE + 8, 10 * TILE - 4, 'DROPOUT', 0xd4dae6)
}
def('ax.early', (s) => {
  s.setDark(null)
  void s.swapStamp('init_dial_high', 3, 12)
  void s.swapStamp('pause_lever_down', 20, 11)
  drawBoard(s)
})
def('ax.enter', async (s) => {
  if (s.flag('s5c_ax_seen')) return
  s.setFlag('s5c_ax_seen')
  await say(s, 'A small room, warmer than Pod Zero. One old rig is still plugged in:\ftwo graphics cards, bridged together.', 'On the wall, a board of curves. Over four bays, hand-painted\fsigns: DATA. CHIPS. ACTIVATION. DROPOUT.')
  await say(s, 'A card by the console: “2012. Gold is the recipe that won.”', '“A to D: the same run, each missing ONE ingredient. Which?”')
})
async function bay(s: S, b: Bay): Promise<void> {
  const T = BAY_TEXT[b]
  const p = perm(s)
  if (matched(s, b)) return say(s, `${T.name}: matched to run ${letterOf(p, b)}.`, s.flag(AX.solved) ? 'The bay hums along with the rig.' : 'The bay’s lamp is green.')
  await say(s, ...T.did)
  const i = await s.choice(`Which run had no ${T.name}?`, ['RUN A', 'RUN B', 'RUN C', 'RUN D', 'Not sure yet'], { cancelIndex: 4 })
  if (i === null || i === 4) return
  const letter = 'ABCD'[i]
  const was = bayOf(p, letter)
  if (was === b) {
    s.setFlag(matchFlag(b), letter)
    s.sfx('item_get')
    drawBoard(s)
    await say(s, `Run ${letter} ${T.shape}. That’s it.`, 'The bay’s lamp turns green.')
  } else {
    s.setFlag(AX.wrong, Number(s.getFlag(AX.wrong) ?? 0) + 1)
    s.sfx('bump')
    await say(s, `Not quite. Run ${letter} ${BAY_TEXT[was].shape}.`, `Would losing ${T.name} do that?`)
    if (Number(s.getFlag(AX.wrong)) === 3) await say(s, 'A note taped to the bay: “Read each curve’s SHAPE against gold.”', '“Fast, then stuck? Barely moving? Slow? Back up at the end?”')
    return
  }
  if (BAYS.every((x) => matched(s, x)) && !s.flag(AX.solved)) {
    s.setFlag(AX.solved)
    await say(s, 'All four bays glow. The board flashes the gold line:', ...WIN)
    await s.run('ax.alexnet')
  }
}
def('ax.data', (s) => bay(s, 'data'))
def('ax.chips', (s) => bay(s, 'chips'))
def('ax.activation', (s) => bay(s, 'act'))
def('ax.dropout', (s) => bay(s, 'dropout'))
def('ax.board', (s) => say(s, 'TEST ERROR (TOP-5), DAY 0 TO THE DEADLINE.', 'Gold: the 2012 recipe, 15.3%.', 'A to D: the same run, each with one ingredient taken out.'))
def('ax.notes', (s) => say(s, 'A lab notebook, open on a stand:', '“Ablation: take one thing out, run it again, compare.”', '“That’s how you find out which part mattered.”'))
def('ax.plaque', (s) => say(s, 'A brass plaque:', '“ImageNet Classification with Deep\nConvolutional Neural Networks.”',
  'A. Krizhevsky, I. Sutskever, G. E. Hinton. 2012.', 'Underneath: “ILSVRC 2012. Top-5 test error: 15.3%.”', '“Next best: 26.2%.”',
  'The third name rings a bell. Toronto. The dojo.'))
def('ax.train', async (s) => {
  if (s.flag(AX.solved) && !s.flag(AX.caught)) return s.run('ax.alexnet')
  s.setFlag(AX.runs, Number(s.getFlag(AX.runs) ?? 0) + 1)
  s.sfx('pc_on')
  await say(s, 'REPLAY. The rig’s fans spin up and the board redraws every run.')
  await s.cameraPan(0, -3, params.fast ? 10 : 500)
  const steps = params.fast ? 2 : 24
  for (let i = 1; i <= steps; i++) {
    drawBoard(s, i / steps)
    await s.wait(params.fast ? 5 : 90)
  }
  await say(s, s.flag(AX.solved) ? 'The board settles. Gold at 15.3%.' : 'Gold: the winner. A to D each lost one ingredient.', 'The four bays wait to be matched.')
  await s.cameraReset(params.fast ? 10 : 500)
})
def('ax.rig', async (s) => {
  if (s.flag(AX.solved) && !s.flag(AX.caught)) return s.run('ax.alexnet')
  await say(s, 'The twin-GPU rig: two graphics cards on one board, bridged.', s.flag(AX.caught) ? 'Quiet now. Warm to the touch.' : 'Its fans are still. Waiting.')
})
def('ax.alexnet', async (s) => {
  if (s.flag(AX.caught)) return
  s.lock()
  try {
    s.playMusic('legend_alexnet')
    const again = s.flag(AX.met)
    if (!again) {
      await s.shake(700, 2)
      await say(s, 'Both cards’ fans scream up at once. Every rack in Pod Zero\fbehind you flickers to life.')
      s.sfx('exclaim')
    } else await say(s, 'The rig’s fans spin up. Something huge stirs between the two cards.')
    // it rises out of the rig: the full sprite, with the camera on it, clear of the text box
    s.spawnProp('ax_alexnet', 'mons/alexnet_front', 10, 8, { w: 4, h: 4, solid: false, depth: 'over' })
    const me = s.pos('player')
    if (me) await s.cameraPan(12 - me.x, 9 - me.y, params.fast ? 10 : 600)
    if (!again) {
      s.setFlag(AX.met)
      await say(s, 'A great lion, split down the middle into two mirrored halves,\flinked by bright bridges. Its mane is stacked filter plates.', 'It looks at the board. Then at you. It roars.')
    }
    await s.wait(params.fast ? 10 : 400)
    await s.cameraReset(params.fast ? 10 : 400)
    const mon = rollEncounter('cascade_alexnet')
    const req = mon ? wildRequest(mon, mon.level, BATTLE) : wildRequest('alexnet', 57, BATTLE)
    const res = await s.startBattle(req)
    if (res.outcome === 'lose') return
    s.despawnProp('ax_alexnet')
    if (res.outcome === 'caught') {
      s.setFlag(AX.caught)
      await say(s, 'The rig’s fans wind down. The racks in Pod Zero go dark again,\fone by one.')
      await say(s, 'A note taped to the rig, in old marker:', '“Thanks to the GPUs. And the data.\nAnd the people who labelled it.”')
    } else if (res.outcome === 'win') {
      s.setFlag(AX.beaten, Number(s.getFlag(AX.beaten) ?? 0) + 1)
      await say(s, 'AlexNet folds back into the rig, half into each card.', 'The fans tick as they cool. It isn’t gone. Run the board again.')
    } else await say(s, 'AlexNet settles back between the two cards, still humming.')
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
})
