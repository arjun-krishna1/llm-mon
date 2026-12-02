// The Perceptron Mk I, the first of the Three Ancestors (Stage 7, CONTENT-S7A): behind the sealed "MARK I. 1958" door in
// Victory Road's old workings (vr_side_b), open after the credits. Map `pg_mark_i` (tools/maps/postgame.py). Pure maths:
// markIMath.ts (tested). Flags: FLAGS.md (Stage 7a).
//
// The room is the machine's own question: what can ONE perceptron learn? The floor is a 5 x 5 board of lamps (x, y from
// -2 to 2). The machine's dials are its weights: W1 (across), W2 (up and down) and a BIAS. It lights a cell gold when
// W1 x + W2 y + BIAS > 0, so the edge between gold and blue is always one straight line. Five rounds:
//   1, 2  sort the gold and blue lamps by turning the dials yourself (the line moves as you turn);
//   3     let it learn: Rosenblatt's rule turns the dials, one wrong lamp at a time, and stops when every lamp is right;
//   4     exclusive or: two gold lamps on one diagonal, two blue on the other. The most any line sorts is three. The
//         decision is to say "no line can do it" (claiming it in rounds 1-3 is answered: a line exists);
//   5     the second panel (a middle layer you can TRAIN): two units, each a line, and an output that lights when either
//         does. Two lines sort exclusive or. (The real Mark I, built 1958-1960, had a middle layer too: 400 photocells wired
//         at random to 512 association units, then 8 response units; only that last layer's weights learned. Its limit was
//         not a missing layer but no way to train one: STAGE7_CRITIQUE T-1.)
// Then the Mark I wakes: a hard, fair legendary battle under its own rule (`linear`: it braces the moves inside its one line;
// a diagonal pair it can never fence off together). Catchable; knocked out, it settles back into its alcove.

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { DEPTH, TILE } from '../config'
import { params } from '../params'
import { gfx, group, txt } from './highway401'
import { ROUNDS, ZERO, bestOneLine, learn, lineEnds, output, sortedCount, turn, type Round, type Unit } from './markIMath'
import { rollEncounter, wildRequest } from '../adapters/monInfo'
import { ENCOUNTER_TABLES } from '../data/encounters'
import { registerMusicAlias } from '../systems/music'

registerMusicAlias('legend_mark_i', ['legend_lenet', 'victory_road'])

export const MK = {
  round: 'mk_round', a: 'mk_unit_a', b: 'mk_unit_b', solved: 'mk_solved', seen: 'mk_seen', edda: 'mk_edda_met',
  wrongClaim: 'mk_wrong_claim', xorTries: 'mk_xor_tries', learned: 'mk_learned', met: 'mk1_met', caught: 'mk1_caught', beaten: 'mk1_beaten',
} as const
const BATTLE = {
  background: 'victory_road', music: 'battle_legend', introText: 'The Perceptron Mk I lifts out of its alcove, every dial turning!',
  arena: ENCOUNTER_TABLES.pg_mark_i?.arena,
}
const BOARD = { x: 7, y: 6 } // tools/maps/postgame.py BOARD: the top-left cell; x = -2 at the left, y = +2 at the top
const EDDA = 'Edda'
const GOLD = 0xf8d838
const BLUE = 0x58a0f0
const RED = 0xf87858
const PAPER = 0xfcfaf0
const CYAN = 0x48d8e8
const PINK = 0xf888c8

// ---------------------------------------------------------------- state
const roundIdx = (s: S): number => Math.min(ROUNDS.length, Number(s.getFlag(MK.round) ?? 0))
const roundOf = (s: S): Round | null => ROUNDS[roundIdx(s)] ?? null
function unit(s: S, key: string): Unit {
  const v = String(s.getFlag(key) ?? '')
  const [w1, w2, b] = v.split(',').map(Number)
  return v ? { w1, w2, b } : { ...ZERO }
}
const setUnit = (s: S, key: string, u: Unit): void => s.setFlag(key, `${u.w1},${u.w2},${u.b}`)
const sgn = (n: number): string => (n > 0 ? `+${n}` : `${n}`)

// ---------------------------------------------------------------- drawing: the board, the lamps, the lines, the panel
const cellPx = (x: number, y: number): [number, number] => [(BOARD.x + x + 2) * TILE, (BOARD.y + 2 - y) * TILE]
/** Board coordinates (cell centres at integers) to world pixels. */
const toPx = (x: number, y: number): [number, number] => [(BOARD.x + x + 2.5) * TILE, (BOARD.y + 2.5 - y) * TILE]

function drawBoard(s: S): void {
  const g = group(s, 'mk_board')
  const r = roundOf(s)
  if (!r || s.flag(MK.solved)) return
  const a = unit(s, MK.a)
  const b = r.hidden ? unit(s, MK.b) : undefined
  // the shade: what the machine says for every cell of the plane
  const shade = gfx(s, g, DEPTH.shadow - 6)
  for (let y = -2; y <= 2; y++) {
    for (let x = -2; x <= 2; x++) {
      const [px, py] = cellPx(x, y)
      shade.fillStyle(output(a, x, y, b) ? GOLD : BLUE, 0.42)
      shade.fillRect(px + 1, py + 1, 14, 14)
    }
  }
  // the line(s)
  const ln = gfx(s, g, DEPTH.shadow - 5)
  const drawLine = (u: Unit, col: number) => {
    const e = lineEnds(u)
    if (!e) return
    const [p, q] = e.map(([x, y]) => toPx(x, y))
    ln.lineStyle(2, col, 0.95)
    ln.lineBetween(p[0], p[1], q[0], q[1])
  }
  drawLine(a, r.hidden ? CYAN : PAPER)
  if (b) drawLine(b, PINK)
  // the lamps: gold and blue, a red ring where the machine is wrong
  const lamps = gfx(s, g, DEPTH.shadow - 4)
  for (const p of r.pts) {
    const [cx, cy] = toPx(p.x, p.y)
    lamps.fillStyle(0x20222e, 1)
    lamps.fillCircle(cx, cy, 5)
    lamps.fillStyle(p.gold ? GOLD : BLUE, 1)
    lamps.fillCircle(cx, cy, 4)
    if (output(a, p.x, p.y, b) !== p.gold) {
      lamps.lineStyle(1, RED, 1)
      lamps.strokeCircle(cx, cy, 6.5)
    }
  }
  drawPanel(s)
}

/** The dial panel is drawn only while the dial menu is open (STAGE7_CRITIQUE BUG-2: it covered the board at the door). */
let panelOpen = false

function drawPanel(s: S): void {
  const g = group(s, 'mk_panel')
  const r = roundOf(s)
  if (!r || s.flag(MK.solved) || !panelOpen) return
  const a = unit(s, MK.a)
  const b = r.hidden ? unit(s, MK.b) : undefined
  const n = sortedCount(r.pts, a, b)
  const rows: Array<[string, number]> = [[`ROUND ${r.id}/5: ${r.title}`, GOLD]]
  if (r.hidden) {
    rows.push([`A  W1 ${sgn(a.w1)}  W2 ${sgn(a.w2)}  BIAS ${sgn(a.b)}`, CYAN])
    rows.push([`B  W1 ${sgn(b!.w1)}  W2 ${sgn(b!.w2)}  BIAS ${sgn(b!.b)}`, PINK])
    rows.push(['GOLD IF A OR B FIRES', PAPER])
  } else rows.push([`W1 ${sgn(a.w1)}  W2 ${sgn(a.w2)}  BIAS ${sgn(a.b)}`, PAPER])
  rows.push([`SORTED ${n}/${r.pts.length}`, n === r.pts.length ? 0x60e070 : PAPER])
  const gr = gfx(s, g, 790, true)
  const h = rows.length * 9 + 4
  // right of the board while the camera is on it (lookAtBoard), under the EVAL lamp's corner
  const X = 110
  const Y = 20
  gr.fillStyle(0x20222e, 0.92)
  gr.fillRect(X, Y, 126, h)
  gr.fillStyle(0x6880b8, 1)
  gr.fillRect(X, Y + h - 1, 126, 1)
  rows.forEach(([t, c], i) => txt(s, g, X + 3, Y + 2 + i * 9, t, c, 791, { hud: true }))
}

/** Put the board in the top half of the screen (clear of the text box) while the dials are in use. */
async function lookAtBoard(s: S): Promise<void> {
  const me = s.pos('player')
  if (me) await s.cameraPan(13 - me.x, 10 - me.y, params.fast ? 10 : 400)
}

// ---------------------------------------------------------------- the door (from Victory Road's old workings)
def('mk.door', async (s) => {
  if (!s.flag(MK.seen)) {
    await say(s, 'The timbered door: MARK I. 1958. 400 PHOTOCELLS.', 'The bolts have been drawn back. The paint around them is cracked,\fas if the door has been opened from the other side.')
  } else await say(s, 'The Mark I’s door stands unbolted.')
  if (!(await s.yesNo('Go through?'))) return
  await s.warp('pg_mark_i', 'entrance', 'up')
})

// ---------------------------------------------------------------- the room
def('mk.early', (s) => {
  drawBoard(s)
})
def('mk.enter', async (s) => {
  if (s.flag(MK.seen)) return
  s.setFlag(MK.seen)
  s.lock()
  try {
    await say(s, 'A low room, warm and dry. A hum, and a slow click... click.', 'In an alcove under the beams, something huge is asleep.\fIts wing cases are covered in dials.')
    s.face('mk_edda', 'player')
    await line(s, EDDA, 'Oh! A visitor. Mind the floor, the lamps are live.', 'I’m Edda. I came up from the town when I heard\fthe door had opened. Nobody’s been in here for years.')
    await line(s, EDDA, 'That’s the Mark I. Well, the creature that grew out of it.', 'It learns by turning its own dials. It wants to see\fsomebody else try first. Try the dials on the panel.')
  } finally {
    s.unlock()
  }
})

def('mk.edda', async (s) => {
  const r = roundOf(s)
  if (s.flag(MK.solved)) {
    return eggLine(s, 'mk_edda_after', [
      [`${EDDA}: One line was all it had. You saw what that can do\fand what it can’t.`, 'Add a layer and the lines can work together.\fFiguring out how to train them took the field years.'],
      [`${EDDA}: It still sleeps most of the day. It earned it.`],
    ])
  }
  if (!r) return
  const hints: Record<number, string[]> = {
    1: ['The dials are its weights. W1 cares about left and right,\fW2 about up and down. BIAS shifts the line along.', 'Gold where W1 times x, plus W2 times y, plus BIAS\fcomes out above zero. Blue everywhere else.'],
    2: ['Same machine, new lamps. The gold ones climb to the top left.', 'Tip the line: one dial up, the other down.'],
    3: ['This time let it turn its own dials. That was the whole idea:\fa machine that learns from its mistakes.', 'Each lamp it gets wrong nudges the dials towards it.'],
    4: ['Gold on one diagonal, blue on the other.', 'Turn the dials as long as you like. Then decide:\fcan one straight line do this at all?'],
    5: ['The real Mark I had a middle layer too, wired at random.\fOnly its last layer learned. This second panel can learn.', 'Each panel draws a line. The lamp goes gold if either line\fsays so. Give it two lines.'],
  }
  await line(s, EDDA, ...hints[r.id])
})

def('mk.photocells', (s) => say(s, 'A bank of tiny light cells, twenty by twenty: 400 in all.', 'The Mark I’s eye. The cells were wired at random to 512 units,\fand those to 8 more. Only that last set of dials learned.'))
def('mk.scope', (s) => say(s, 'An oscilloscope. A green trace climbs, steps, and settles.', 'A label in pencil: ERRORS PER PASS.'))
def('mk.alcove', async (s) => {
  if (s.flag(MK.caught)) return say(s, 'The alcove is empty. The beams are scratched where its wings rested.')
  // after the puzzle, a knock-out or a run: it can be woken again here
  if (s.flag(MK.solved)) return s.run('mk.wake')
  await say(s, 'The alcove. Behind the beams, slow breathing, and the soft\fwhirr of dials turning on their own.')
})
def('mk.bench', (s) => eggLine(s, 'mk_bench', [
  ['A workbench: a soldering iron, spare dials, and a notebook.', 'The last page says it can tell a triangle from a square,\fbut not whether a shape is all in one piece.'],
  ['A box of motors, each the size of a fist.', 'A note says the weights are stored on dials, and a motor\fturns each dial when the machine is wrong.'],
]))
def('mk.plaque', (s) => say(s, 'A brass plate on a reading stand:', '“THE MARK I PERCEPTRON. F. ROSENBLATT.”', '“BUILT 1958-1960. IT LEARNS FROM ITS\nMISTAKES.”',
  'A smaller card: “SHOWN FIRST IN 1958,\nAS A PROGRAM ON AN IBM 704.”',
  'Under it, a newer card: “PERCEPTRONS.\nMINSKY AND PAPERT, 1969.”', 'In smaller type: “WHAT ONE LAYER CANNOT LEARN.”',
  'Someone has added, in pencil: “Both right.”'))

// ---------------------------------------------------------------- the dials
type Act = { label: string; run: () => Promise<boolean | void> }

/** Turn a dial on unit `key`; true when the round is solved by it. */
async function dial(s: S, key: string, d: keyof Unit, by: number): Promise<boolean> {
  setUnit(s, key, turn(unit(s, key), d, by))
  s.sfx('select')
  drawBoard(s)
  return checkSolved(s)
}

async function checkSolved(s: S): Promise<boolean> {
  const r = roundOf(s)
  if (!r) return false
  const b = r.hidden ? unit(s, MK.b) : undefined
  if (sortedCount(r.pts, unit(s, MK.a), b) !== r.pts.length) return false
  if (!r.separable && !r.hidden) return false // (round 4 cannot be sorted by one line)
  s.sfx('item_get')
  await s.shake(250, 1)
  await nextRound(s, r)
  return true
}

async function nextRound(s: S, r: Round): Promise<void> {
  const lines: Record<number, string[]> = {
    1: ['Every lamp sorted. The click from the alcove quickens.', 'One straight line between gold and blue. That’s all a\fperceptron ever draws.'],
    2: ['Sorted. The line tipped, and every lamp fell on its side.'],
    3: ['The dials stop. Every lamp is right.', 'When some line can sort the lamps, this rule finds one.\fThat was proved early on. It just keeps fixing mistakes.'],
    5: ['Two lines, and every lamp is right.', 'A hidden layer: more than one line, working together.'],
  }
  if (lines[r.id]) await say(s, ...lines[r.id])
  if (r.id === 5) {
    s.setFlag(MK.solved)
    group(s, 'mk_board')
    group(s, 'mk_panel')
    await s.cameraReset(params.fast ? 10 : 300)
    await line(s, EDDA, 'There it is. One layer can’t do exclusive or. Two can.', 'Training layers you can’t see takes something cleverer\fthan turning dials. Backprop, in the end.')
    await s.unlockPage('build_one_line')
    await s.run('mk.wake')
    return
  }
  s.setFlag(MK.round, r.id)
  setUnit(s, MK.a, ZERO)
  setUnit(s, MK.b, ZERO)
  drawBoard(s)
  const next = ROUNDS[r.id]
  await say(s, `The lamps go out and light again in a new pattern:\fround ${next.id}, ${next.title}.`)
  if (next.id === 4) await say(s, 'Only four lamps this time. Gold on one diagonal,\fblue on the other.')
  if (next.id === 5) await say(s, 'With a clunk, the second panel by the wall lights up.\fMIDDLE LAYER, says its label. THIS ONE LEARNS TOO.')
}

/** Rosenblatt's rule, pass by pass, on the board in front of you. */
async function letItLearn(s: S, r: Round): Promise<boolean> {
  const start = unit(s, MK.a)
  const res = learn(start, r.pts, r.separable ? 12 : 4)
  await say(s, 'The motors whirr. For each lamp it gets wrong, it adds that lamp\fto its dials, towards gold or away from it.')
  for (const u of res.trace.slice(1)) {
    setUnit(s, MK.a, u)
    s.sfx('select')
    drawBoard(s)
    await s.wait(params.fast ? 0 : 260)
  }
  s.setFlag(MK.learned)
  if (res.settled) return checkSolved(s)
  // (STAGE7_CRITIQUE BUG-3: the rule's cycle can end on all-zero dials, no line at all; leave the dials on the best line
  // it swung through, so the board shows a line and the count matches the text)
  const best = res.trace.filter((u) => u.w1 !== 0 || u.w2 !== 0).reduce<Unit | undefined>((a, u) => (!a || sortedCount(r.pts, u) > sortedCount(r.pts, a) ? u : a), undefined)
  if (best) {
    setUnit(s, MK.a, best)
    drawBoard(s)
  }
  await say(s, `Pass after pass, the line swings back and forth.\fIt never settles. Best so far: ${bestOneLine(r.pts)} of ${r.pts.length}.`,
    'The dials stop on the best line it swung through.')
  return false
}

async function claimNoLine(s: S, r: Round): Promise<boolean> {
  if (r.separable) {
    s.setFlag(MK.wrongClaim, Number(s.getFlag(MK.wrongClaim) ?? 0) + 1)
    s.sfx('bump')
    await line(s, EDDA, 'Hm. I don’t think so. Watch.')
    const res = learn(ZERO, r.pts, 12)
    setUnit(s, MK.a, res.unit)
    drawBoard(s)
    await say(s, 'She turns the dials: one straight line, every lamp sorted.', 'Then she turns them back. Your go.')
    setUnit(s, MK.a, ZERO)
    drawBoard(s)
    return false
  }
  s.sfx('item_get')
  await line(s, EDDA, 'Right. No straight line puts both gold lamps on one side\fand both blue on the other. Three is the best you’ll get.',
    'Minsky and Papert proved limits like this for one layer,\fin a book called Perceptrons, in 1969.',
    'Many say it cooled interest in these machines for years.\fBut look at the wall.')
  await nextRound(s, r)
  return true
}

async function dialMenu(s: S, key: string): Promise<void> {
  const r = roundOf(s)
  if (!r) return
  await lookAtBoard(s)
  panelOpen = true
  drawPanel(s)
  try {
    for (let guard = 0; guard < 200; guard++) {
      const cur = roundOf(s)
      if (!cur || cur.id !== r.id || s.flag(MK.solved)) return
      const u = unit(s, key)
      const acts: Act[] = [
        { label: `W1 + (now ${sgn(u.w1)})`, run: () => dial(s, key, 'w1', 1) },
        { label: 'W1 -', run: () => dial(s, key, 'w1', -1) },
        { label: `W2 + (now ${sgn(u.w2)})`, run: () => dial(s, key, 'w2', 1) },
        { label: 'W2 -', run: () => dial(s, key, 'w2', -1) },
        { label: `BIAS + (now ${sgn(u.b)})`, run: () => dial(s, key, 'b', 1) },
        { label: 'BIAS -', run: () => dial(s, key, 'b', -1) },
      ]
      if (!r.hidden && (r.learn || !r.separable)) acts.push({ label: 'LET IT LEARN', run: () => letItLearn(s, r) })
      if (!r.hidden) acts.push({ label: 'NO LINE CAN DO IT', run: () => claimNoLine(s, r) })
      acts.push({ label: 'STEP AWAY', run: async () => true })
      const prompt = r.id === 4 && Number(s.getFlag(MK.xorTries) ?? 0) === 0 ? 'Four lamps. Turn a dial, or decide.' : `Turn a dial. ${sortedCount(r.pts, unit(s, MK.a), r.hidden ? unit(s, MK.b) : undefined)} of ${r.pts.length} sorted.`
      const i = await s.choice(prompt, acts.map((x) => x.label), { cancelIndex: acts.length - 1 })
      if (r.id === 4) s.setFlag(MK.xorTries, Number(s.getFlag(MK.xorTries) ?? 0) + 1)
      const done = await acts[i ?? acts.length - 1].run()
      if (done) return
    }
  } finally {
    panelOpen = false
    group(s, 'mk_panel')
    await s.cameraReset(params.fast ? 10 : 300)
  }
}

def('mk.dials', async (s) => {
  if (s.flag(MK.solved)) return say(s, 'The Mark I’s dials: W1, W2, BIAS. They turn a little on their own,\fas if it is still practising.')
  const r = roundOf(s)
  if (!r) return
  if (r.hidden) await say(s, 'The first panel: unit A. Its line is drawn in blue-green.')
  await dialMenu(s, MK.a)
})
def('mk.hidden', async (s) => {
  const r = roundOf(s)
  if (s.flag(MK.solved)) return say(s, 'The middle layer’s panel. Its dials are warm.')
  if (!r || !r.hidden) return say(s, 'A second panel of dials, its cables unplugged.', 'A label: MIDDLE LAYER. THIS ONE LEARNS TOO.')
  await say(s, 'The second panel: unit B. Its line is drawn in pink.')
  await dialMenu(s, MK.b)
})

// ---------------------------------------------------------------- the Mark I wakes
def('mk.wake', async (s) => {
  if (s.flag(MK.caught)) return
  if (!s.state.party.some((m) => m.hp > 0)) return say(s, 'Your team is too worn out. The Mark I sleeps on.')
  s.lock()
  try {
    s.playMusic('legend_mark_i')
    const again = s.flag(MK.met)
    if (!again) {
      await s.shake(700, 2)
      await say(s, 'Every lamp on the floor flares at once. The 400 cells on the\fwall light up, one after another, like an eye opening.')
    } else await say(s, 'Dials turn in the alcove. Something huge unfolds its wing cases.')
    s.spawnProp('mk_mk1', 'mons/perceptron_mk1_front', 8, 1, { w: 4, h: 4, solid: false, depth: 'over' })
    const me = s.pos('player')
    if (me) await s.cameraPan(10 - me.x, 5 - me.y, params.fast ? 10 : 600)
    if (!again) {
      s.setFlag(MK.met)
      await say(s, 'A great brass beetle, its wing cases engraved like old dials,\fa crown of wires glowing above it.', 'It looks at the floor, at the two lines you drew.\fThen at you. Its one lamp burns gold.')
      await line(s, EDDA, 'Its middle layer is wired at random. Only the last one learns,\fso it still draws one line.', 'Show it a pair it can’t fence off together.\fCorners. Like the lamps.')
    }
    await s.wait(params.fast ? 10 : 400)
    await s.cameraReset(params.fast ? 10 : 400)
    const mon = rollEncounter('pg_mark_i')
    const req = mon ? wildRequest(mon, mon.level, BATTLE) : wildRequest('perceptron_mk1', 68, BATTLE)
    const res = await s.startBattle(req)
    s.despawnProp('mk_mk1')
    if (res.outcome === 'lose') return
    if (res.outcome === 'caught') {
      s.setFlag(MK.caught)
      await say(s, 'The lamps go dark, one by one. The clicking stops.', 'For a moment the whole room is very still, as if it has\ffinally sorted something.')
      await line(s, EDDA, 'Well. Take good care of it. It’s older than both of us.')
    } else if (res.outcome === 'win') {
      s.setFlag(MK.beaten, Number(s.getFlag(MK.beaten) ?? 0) + 1)
      await say(s, 'The Mark I folds its wing cases and backs into the alcove.', 'The dials keep turning. It isn’t gone. It’s practising.')
    } else await say(s, 'The Mark I settles back into its alcove, dials still turning.')
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
})
/** Used by the post-game checklist: met (fought or caught). */
export const markIMet = (s: S): boolean => !!s.flag(MK.met)
