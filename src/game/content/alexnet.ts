// AlexNet, the third of the Three Ancestors (Stage 5c, CONTENT-S5C): deep in Cascade Data Centre, past Pod Zero (the
// hall Cascade opened with, dark: DILATE), in the 2012 room. Maps `cdc_podzero`, `cdc_alexnet` (tools/maps/cascade.py).
// Optional; reached from the power room over the cable trench (CHAIN RULE). Pure model: alexnetMath.ts (tested).
//
// The puzzle is an ablation, the way people found out what mattered: four bays set the recipe (DATA: a small set or
// ImageNet; CHIPS: a CPU, one 3 GB GPU or two; ACTIVATION: tanh or ReLU; DROPOUT: off or on); the TRAIN console runs
// it and the board draws the training and test error over the contest's days, with the previous run in grey to
// compare. Each wrong ingredient shows its own symptom (out of memory, too slow, memorised, crawling, overfitting).
// The full 2012 recipe reaches 15.3% top-5 test error (the next entry: 26.2%), and the old twin-GPU rig wakes.
// AlexNet fights under its own arena rule (`dropout`: each turn one move on each side drops out; a team that leans
// on one move misses it). Hard but catchable; knocked out, it settles back into the rig and can be met again.

import { def, say, type S } from './util'
import { eggLine } from './eggs'
import { chip, gfx, group, txt } from './highway401'
import { DAYS, LINES, START, curve, verdict, type Act, type Chip, type Data, type Recipe } from './alexnetMath'
import { rollEncounter, wildRequest } from '../adapters/monInfo'
import { ENCOUNTER_TABLES } from '../data/encounters'
import { DEPTH, TILE } from '../config'
import { params } from '../params'

const AX = {
  data: 's5c_ax_data', chip: 's5c_ax_chip', act: 's5c_ax_act', drop: 's5c_ax_drop', runs: 's5c_ax_runs', solved: 's5c_ax_solved',
  met: 'alexnet_met', caught: 'alexnet_caught', beaten: 'alexnet_beaten',
} as const
const BATTLE = {
  background: 'data_centre', music: 'battle_legend', introText: 'AlexNet roars out of the twin-GPU rig!',
  arena: ENCOUNTER_TABLES.cascade_alexnet?.arena,
}
const DATA: Data[] = ['small', 'imagenet']
const CHIPS: Chip[] = ['cpu', 'gpu1', 'gpu2']
const ACTS: Act[] = ['tanh', 'relu']
const NAME = {
  data: ['60,000 SMALL PICTURES', '1.2 MILLION (IMAGENET)'], chip: ['ONE CPU', 'ONE GPU, 3 GB', 'TWO GPUs'], act: ['TANH', 'RELU'], drop: ['OFF', 'ON'],
}
function recipe(s: S): Recipe {
  return {
    data: DATA[Number(s.getFlag(AX.data) ?? 0)], chip: CHIPS[Number(s.getFlag(AX.chip) ?? 0)],
    act: ACTS[Number(s.getFlag(AX.act) ?? 0)], dropout: !!s.getFlag(AX.drop),
  }
}
let prev: Recipe | null = null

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
  const px = (t: number) => BX + 14 + ((BW - 22) * t) / DAYS
  const py = (e: number) => BY + 10 + (BH - 20) * (1 - e / START)
  // axes and the deadline
  gr.fillStyle(0x6880b8, 1)
  gr.fillRect(BX + 13, BY + 9, 1, BH - 18)
  gr.fillRect(BX + 13, BY + BH - 9, BW - 20, 1)
  gr.fillStyle(0xff7060, 1)
  for (let y = BY + 9; y < BY + BH - 9; y += 3) gr.fillRect(px(DAYS), y, 1, 1)
  txt(s, g, BX + 3, BY + 1, 'TOP-5 ERROR', 0xd4dae6, DEPTH.over + 11)
  txt(s, g, BX + BW - 46, BY + BH - 8, 'DEADLINE', 0xff7060, DEPTH.over + 11)
  const plot = (r: Recipe, col: number, colT: number, frac: number) => {
    const pts = curve(r)
    const n = Math.max(1, Math.round(pts.length * frac))
    for (let i = 1; i < n; i++) {
      gr.lineStyle(1, colT, 1)
      gr.lineBetween(px(pts[i - 1].t), py(pts[i - 1].train), px(pts[i].t), py(pts[i].train))
      gr.lineStyle(1, col, 1)
      gr.lineBetween(px(pts[i - 1].t), py(pts[i - 1].test), px(pts[i].t), py(pts[i].test))
    }
  }
  if (prev) plot(prev, 0x505868, 0x3c4250, 1)
  if (s.getFlag(AX.runs)) plot(recipe(s), 0xf8d838, 0x88b8f0, upTo)
  if (s.flag(AX.solved)) txt(s, g, BX + BW / 2, BY + 12, '15.3%', 0xf8d838, DEPTH.over + 11, { center: true })
  // the bays' settings as chips over each bay
  const bays = group(s, 'ax_bays')
  const r = recipe(s)
  chip(s, bays, 3 * TILE, 5 * TILE - 2, r.data === 'imagenet' ? 'DATA: IMAGENET' : 'DATA: 60K SMALL', 0xd4dae6)
  chip(s, bays, 20 * TILE + 8, 4 * TILE - 2, `CHIPS: ${NAME.chip[CHIPS.indexOf(r.chip)]}`, 0xd4dae6)
  chip(s, bays, 4 * TILE, 11 * TILE - 4, `ACT: ${NAME.act[ACTS.indexOf(r.act)]}`, 0xd4dae6)
  chip(s, bays, 20 * TILE + 8, 10 * TILE - 4, `DROPOUT: ${NAME.drop[r.dropout ? 1 : 0]}`, 0xd4dae6)
}
def('ax.early', (s) => {
  s.setDark(null)
  void s.swapStamp(Number(s.getFlag(AX.act) ?? 0) ? 'init_dial_high' : 'init_dial_low', 3, 12)
  void s.swapStamp(s.getFlag(AX.drop) ? 'pause_lever_down' : 'pause_lever_up', 20, 11)
  drawBoard(s)
})
def('ax.enter', async (s) => {
  if (s.flag('s5c_ax_seen')) return
  s.setFlag('s5c_ax_seen')
  await say(s, 'A small room, warmer than Pod Zero. One old rig is still plugged in:\ftwo graphics cards, bridged together.', 'On the wall, a board with two empty axes. Over four bays,\fhand-painted signs: DATA. CHIPS. ACTIVATION. DROPOUT.')
  await say(s, 'A card by the console: “2012. Same old idea: a network that learns pictures.”', '“So what changed?”', '“Find out. One thing at a time.”')
})
async function pick(s: S, flag: string, q: string, opts: string[], blurb: string[]): Promise<void> {
  if (s.flag(AX.solved)) return say(s, 'The bay is set the 2012 way. Best leave it.')
  const i = await s.choice(q, [...opts, 'Leave it'], { cancelIndex: opts.length })
  if (i === null || i >= opts.length) return
  s.setFlag(flag, i)
  s.sfx('switch_on')
  if (flag === AX.act) void s.swapStamp(i ? 'init_dial_high' : 'init_dial_low', 3, 12)
  if (flag === AX.drop) void s.swapStamp(i ? 'pause_lever_down' : 'pause_lever_up', 20, 11)
  drawBoard(s)
  await say(s, blurb[i])
}
def('ax.data', (s) => pick(s, AX.data, 'Which pictures do you train on?', NAME.data, [
  'A small set: sixty thousand tiny pictures of ten kinds of thing.',
  'ImageNet: 1.2 million labelled photos of a thousand kinds of thing.\fSomeone had to label every one.',
]))
def('ax.chips', (s) => pick(s, AX.chip, 'What do you train it on?', NAME.chip, [
  'An ordinary processor. It does a few sums at a time, very well.',
  'One graphics card. Thousands of little sums at once. 3 GB of memory.',
  'Two graphics cards, the net split down the middle between them.\fThe halves only talk at a few layers.',
]))
def('ax.activation', (s) => pick(s, AX.act, 'Turn the ACTIVATION dial to:', ['TANH', 'RELU'], [
  'Tanh: a smooth S. Big inputs flatten out at the top and bottom,\fand flat means the gradient fades.',
  'ReLU: zero below zero, a straight line above. It never flattens\fout on the high side. Simple. Fast.',
]))
def('ax.dropout', (s) => pick(s, AX.drop, 'Set the DROPOUT switch:', ['OFF', 'ON'], [
  'Off: every unit, every step.',
  'On: each training step, half the units are switched off at random.\fNo unit can lean on any other.',
]))
def('ax.board', (s) => {
  const r = recipe(s)
  return say(s, `THE RECIPE: ${NAME.data[DATA.indexOf(r.data)]}, ${NAME.chip[CHIPS.indexOf(r.chip)]}.`, `ACTIVATION ${NAME.act[ACTS.indexOf(r.act)]}, DROPOUT ${r.dropout ? 'ON' : 'OFF'}.`, 'Gold: test error. Blue: training.\nGrey: your last run.')
})
def('ax.notes', (s) => say(s, 'A lab notebook, open on a stand:', '“Ablation: take one thing out, run it again, compare.”', '“That’s how you find out which part mattered.”'))
def('ax.plaque', (s) => say(s, 'A brass plaque:', '“ImageNet Classification with Deep\nConvolutional Neural Networks.”',
  'A. Krizhevsky, I. Sutskever, G. E. Hinton. 2012.', 'Underneath: “ILSVRC 2012. Top-5 test error: 15.3%.”', '“Next best: 26.2%.”',
  'The third name rings a bell. Toronto. The dojo.'))
def('ax.train', async (s) => {
  if (s.flag(AX.solved)) {
    if (!s.flag(AX.caught)) return s.run('ax.alexnet')
    return say(s, 'TRAINING COMPLETE. The board still glows: 15.3%.')
  }
  const r = recipe(s)
  s.setFlag(AX.runs, Number(s.getFlag(AX.runs) ?? 0) + 1)
  s.sfx('pc_on')
  const v = verdict(r)
  await say(s, 'RUN. The rig’s fans spin up. The board starts drawing.')
  await s.cameraPan(0, -3, params.fast ? 10 : 500)
  const steps = params.fast ? 2 : 24
  for (let i = 1; i <= steps; i++) {
    drawBoard(s, v === 'oom' ? 0 : i / steps)
    await s.wait(params.fast ? 5 : 90)
  }
  const [head, body] = LINES[v]
  if (v === 'oom') s.sfx('bump')
  await say(s, head, body)
  await s.cameraReset(params.fast ? 10 : 500)
  prev = r
  drawBoard(s)
  if (v !== 'win') {
    const n = Number(s.getFlag(AX.runs))
    if (n === 3) await say(s, 'A note taped to the console:', '“Change ONE bay, run again, and compare with the grey line.”')
    return
  }
  s.setFlag(AX.solved)
  drawBoard(s)
  await s.run('ax.alexnet')
})
def('ax.rig', async (s) => {
  if (s.flag(AX.solved) && !s.flag(AX.caught)) return s.run('ax.alexnet')
  await say(s, 'The twin-GPU rig: two graphics cards on one board, bridged.', s.flag(AX.caught) ? 'Quiet now. Warm to the touch.' : 'Its fans are still. Waiting for a recipe.')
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
    s.spawnProp('ax_alexnet', 'mons/alexnet_front', 14, 11, { w: 2, h: 1, solid: true })
    s.face('player', 'down')
    if (!again) {
      s.setFlag(AX.met)
      await say(s, 'A great lion, split down the middle into two mirrored halves,\flinked by bright bridges. Its mane is stacked filter plates.', 'It looks at the board. Then at you. It roars.')
    }
    await s.wait(params.fast ? 10 : 400)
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
