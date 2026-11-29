// Gym 3 - the Embedding Gym, Palo Alto (STORY_BIBLE §5). Leader Bengio.
//
// HOW THIS GYM TEACHES (makemore part 2: the MLP; Bengio et al. 2003), by doing:
//
//  Room 1 THE EMBEDDING HALL (gym3_embed) - EMBEDDINGS: meaning is position.
//    Seven letter blocks stand alone on a starfield floor: A O U I B H P. The wall board lists the
//    slots each letter has been seen in (B_T: BAT BOT BUT BIT; _AT: BAT HAT PAT...). Letters that
//    fit the same slots are alike. The player PUSHES the blocks so alike letters touch and different
//    ones never do: one cluster per kind. Every block glows: green (only alike neighbours), red (it
//    touches a different kind), grey (alone). I has been seen once, in BIT. Wherever the player puts
//    it, the hall predicts its other slots from its neighbours: among A O U it predicts HIT and PIT,
//    words the hall never showed; among B H P it predicts HHT and PPT (red: nonsense). The gate opens
//    for clean clusters with I among the vowels. Similar things share neighbours, and a token
//    inherits what its neighbours can do. Solution: 11 pushes (embeddings.test.ts checks the layout).
//  Room 2 THE HIDDEN LAYER (gym3_hidden) - a HIDDEN LAYER of two neurons.
//    The same letters sit on a map on the floor (vowels west, consonants in the middle, the dot east).
//    The TRAIN cards: after a consonant comes a vowel (BAT, HOT, PUT); after a vowel or the dot, a
//    consonant. Two neuron plinths: each neuron is a line across the map and fires on the side its
//    arrow points to (TURN and SLIDE are its weights and bias). The output lamp lights where BOTH
//    fire. The floor tints what each neuron fires on; every token shows a tick or a cross; the score
//    reads TRAIN n/8. It starts lazy at 5/8 (it says NO to everything). One neuron alone tops out at
//    7/8 (it can't fence off the middle); two lines facing each other reach 8/8.
//  Room 3 TRAIN / DEV / TEST (gym3_wings + gym3_train + gym3_dev) - SPLITS and OVERFITTING.
//    A CAPACITY dial: SMALL (no neurons), MEDIUM (the two neurons from room 2), HUGE (a neuron for
//    every training name). The study desk in the TRAIN wing trains the model on twelve names and
//    scores it on them; the exam desk in the DEV wing scores it on ten names it never saw. HUGE: TRAIN
//    100%, DEV 53% (it memorised; on a new name it recites an old one). SMALL: 54% / 47% (it always
//    says the same thing). MEDIUM: 86% / 90%. The results board keeps every run. The TEST doors open
//    only for a model that passes DEV (75%): the TEST wing is opened once, at the end, for the honest
//    score. A side door is ajar: peeking at the TEST questions is possible, and Bengio notices.
//  THE THEFT (gym3_test, gym3_stacks) - SAFETY_ARC Palo Alto: Team Overfit (Scorewell Labs staff,
//    sincere: "launch is Friday") are emptying the TEST wing as the player walks in; the shelves go
//    bare in front of them. The chase into the closed stacks: Pia, Rex, Admin Quota at the loading
//    dock. The original set goes up the pneumatic tube mid-scene; the player wins back a COPY. Bengio
//    gives the player's model the one honest TEST score left (MEDIUM: 91%), quietly worried. Outside,
//    after the badge, the town's board shows Proxy at 100% on the test (paloalto.ts boardReveal).
//  Leader Bengio - arena rule `context_window`: his team reads your last three moves by KIND
//    (physical / special / status) and braces for a kind that fills two of them (x3/4; all three:
//    x2/3; a braced status move fizzles; an attack of another kind catches it off guard: x4/3). A context of three, read as embeddings: switching to a
//    different move of the SAME kind does not fool it. The panel shows the window and what it braces
//    for; the move menu marks braced moves. Every trainer in the gym uses the same rule.
//  Notebook BUILD p.3 "Words as places" and the badge; EMBED is taught on the archive crates outside.
//
// Flags: FLAGS.md (Palo Alto + Embedding Gym). Room state lives in flags (rooms 2-3) and in the
// puzzle kit's saved block positions (room 1), so save/Continue mid-room resumes exactly.

import type Phaser from 'phaser'
import { PxText, measure } from '../ui/text'
import { DEPTH, FONT } from '../config'
import { params } from '../params'
import { def, line, say, walkTo, type S } from './util'
import { readBattle, reaction } from './caltrain'
import { embedLesson } from './paloalto'
import {
  CAPACITIES, CAPACITY_LABEL, CAPACITY_NEURONS, DEV, DEV_BAR, DIR_NAMES, EMBED_MAP, HALL_TOKENS, KIND, LAYER_CARDS, LAYER_START, NEXT_EXAMPLE,
  NEXT_IS_VOWEL, SLOTS, TEST, TRAIN, AT_MAX, AT_MIN, checkHall, fires, layerScore, output, predictions, score, trace,
  type Capacity, type Cell, type Neuron,
} from './embeddings'

const GUIDE = 'Gym Guide'
const BENGIO = 'Bengio'
const QUOTA = 'Admin Quota'
export const GYM3_FLAGS = { r1: 'gym3_r1', r2: 'gym3_r2', r3: 'gym3_r3', theftSeen: 'gym3_theft_seen', theft: 'gym3_theft_done', honest: 'gym3_honest', peeked: 'gym3_peeked', lost: 'gym3_bengio_lost' } as const

// ============================================================================ drawing layer (as gym2.ts)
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
    sc.events.on('update', () => {
      if (layer && s.state.map !== layer.map) clearLayer()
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
function group(s: S, name: string): Thing[] {
  const L = getLayer(s)
  for (const t of L.groups.get(name) ?? []) t.destroy()
  const g: Thing[] = []
  L.groups.set(name, g)
  return g
}
function wtext(s: S, g: Thing[], x: number, y: number, str: string, o: { font?: string; color?: number; depth?: number; center?: boolean; hud?: boolean; shadow?: number } = {}): PxText {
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
/** HUD panel with dialog-font lines (top right or bottom left, under dialogs). */
function hudLines(s: S, name: string, lines: Array<{ t: string; c?: number }>, at: 'top-right' | 'top-left' | 'bottom-left' = 'top-right'): void {
  const g = group(s, name)
  if (!lines.length) return
  const sc = uiScene(s)
  const w = Math.max(...lines.map((l) => measure(sc, FONT.dialog, l.t))) + 10
  const x = at === 'top-right' ? 240 - 4 - w : 4
  const y = at !== 'bottom-left' ? 4 : 160 - 4 - (lines.length * 13 + 5)
  const gr = gfx(s, g, { hud: true })
  gr.fillStyle(0x20222e, 0.88)
  gr.fillRect(x, y, w, lines.length * 13 + 5)
  gr.fillStyle(0x6880b8)
  gr.fillRect(x, y + lines.length * 13 + 4, w, 1)
  lines.forEach((l, i) => wtext(s, g, x + 5, y + 3 + i * 13, l.t, { font: FONT.dialog, color: l.c ?? 0xfcfaf0, hud: true, shadow: 0x20222e }))
}
const GREEN = 0x58c860
const RED = 0xf05048
const GOLD = 0xf8d838
const CYAN = 0x58d0e8
const GREY = 0x9098b0
const CHALK = 0xe8f0e0

/** Wipe a 3x2 chalkboard stamp whose left column is tile `tx` and chalk `lines` on it (mini font). */
function chalk(s: S, name: string, tx: number, lines: Array<{ t: string; c?: number }>): void {
  const g = group(s, name)
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x = tx * 16 + 3
  gr.fillStyle(0x2c5a3c)
  gr.fillRect(x, 3, 42, 24)
  lines.slice(0, 4).forEach((l, i) => wtext(s, g, x + 2, 4 + i * 6, l.t, { color: l.c ?? CHALK, depth: DEPTH.shadow - 1 }))
}

/** Run a script when a puzzle event of `type` happens on this map (one listener per key, replaced on re-entry). */
const offs = new Map<string, () => void>()
function onEvent(s: S, key: string, types: string[], script: string): void {
  offs.get(key)?.()
  const scene = ow(s) as unknown as { run(id: string): Promise<void> }
  offs.set(key, s.puzzle.on((e) => {
    if (types.includes(e.type)) void scene.run(script)
  }))
}

/** Old or mid-puzzle saves on a solid tile: back to the room's entrance. */
async function unstick(s: S): Promise<void> {
  const p = s.pos('player')
  const map = (ow(s) as unknown as { map?: { tileAt(x: number, y: number): { solid?: boolean } } }).map
  if (p && map?.tileAt(p.x, p.y).solid) await s.warp(s.state.map, 'entrance', 'up')
}

// ============================================================================ lobby
def('gym3.guide', async (s) => {
  if (s.hasBadge('embedding')) return line(s, GUIDE, 'The Embedding Badge! Every word in town knows where it lives now.', 'Bengio’s waiting for you outside. Well. He was.')
  if (s.flag('gym3_guide')) return line(s, GUIDE, 'Upstairs: words get places, neurons draw lines,\fand the TRAIN, DEV and TEST wings keep everybody honest.')
  s.setFlag('gym3_guide')
  await line(s, GUIDE, 'Welcome to the Embedding Gym! The blue dome!',
    'See the statues? Gold ones together, cyan ones together, rose ones together.\fNobody told them where to stand. They just belong there.',
    'Upstairs you’ll place letters, tune two neurons, and then...\fthe wings. TRAIN, DEV and TEST. The TEST wing opens once.')
  if (!s.flag('gym3_guide_gift')) {
    s.setFlag('gym3_guide_gift')
    await line(s, GUIDE, 'Here. It’s a long gym. Bring snacks.')
    await s.giveItem('big_patch', 1)
  }
})
def('gym3.scoreboard', (s) => say(s, s.flag(GYM3_FLAGS.theft) ? 'The scoreboard: TEST SET: CHECKED OUT.\fThe return date is blank.' : 'The scoreboard: CHALLENGERS TODAY: 1.\nTEST WING: SEALED.'))
def('gym3.hall_board', (s) => say(s, 'A chalkboard: a cloud of dots, three tight clumps.', 'Underneath: “You shall know a word by the company it keeps.”'))
def('gym3.statues_gold', (s) => say(s, 'Gold statues: a bird and a fox.', 'Different animals. Same family of stone. They stand together.'))
def('gym3.statues_cyan', (s) => say(s, 'Cyan statues: a robot and a sprout.', 'A sign: “Things that grow.” The robot seems pleased to be included.'))
def('gym3.statues_rose', (s) => say(s, 'Rose statues: a serpent and a fish.', 'Things that swim, the plaque says. The serpent is debating it.'))
def('gym3.trophy', (s) => say(s, 'A trophy: BEST HELD-OUT SCORE.', 'Engraved below: “Measured once. Honestly.”'))

// ============================================================================ room 1: the embedding hall
interface PuzzleEnt { x: number; y: number }
function ents(s: S): ((id: string) => PuzzleEnt | undefined) {
  const pz = (ow(s) as unknown as { puzzle?: { ent(id: string): PuzzleEnt | undefined } }).puzzle
  return (id: string) => pz?.ent(id)
}
function hallPositions(s: S): Record<string, Cell> {
  const e = ents(s)
  const out: Record<string, Cell> = {}
  for (const t of HALL_TOKENS) {
    const b = e('tok_' + t)
    if (b) out[t] = { x: b.x, y: b.y }
  }
  return out
}

function drawHall(s: S): ReturnType<typeof checkHall> {
  const pos = hallPositions(s)
  const c = checkHall(pos)
  const g = group(s, 'hall')
  const gr = gfx(s, g, { depth: DEPTH.over + 3 })
  for (const t of Object.keys(pos)) {
    const { x, y } = pos[t]
    const col = c.mood[t] === 'happy' ? GREEN : c.mood[t] === 'clash' ? RED : GREY
    // a coloured frame round the block's front face and a lamp on its lid
    gr.lineStyle(1, col, 1)
    gr.strokeRect(x * 16 + 0.5, y * 16 - 3.5, 15, 19)
    gr.fillStyle(col, 1)
    gr.fillRect(x * 16 + 12, y * 16 - 3, 3, 3)
  }
  // lines between touching alike blocks: the clusters
  gr.lineStyle(1, GREEN, 0.9)
  for (const a of Object.keys(pos)) for (const b of Object.keys(pos)) {
    if (a < b && KIND[a] === KIND[b] && Math.abs(pos[a].x - pos[b].x) + Math.abs(pos[a].y - pos[b].y) === 1) {
      gr.lineBetween(pos[a].x * 16 + 8, pos[a].y * 16 + 6, pos[b].x * 16 + 8, pos[b].y * 16 + 6)
    }
  }
  const happy = Object.values(c.mood).filter((m) => m === 'happy').length
  const lines: Array<{ t: string; c?: number }> = [{ t: `Happy blocks: ${happy} of ${HALL_TOKENS.length}`, c: happy === HALL_TOKENS.length ? GREEN : CHALK }]
  if (c.unseenNear.length) {
    const words = predictions(c.unseenNear)
    const nonsense = c.predicted !== 'vowel'
    lines.push({ t: `I sits by ${c.unseenNear.join(', ')}`, c: GOLD })
    lines.push({ t: `So I fits: ${words.length ? words.join(' ') : '?'}`, c: nonsense ? RED : GREEN })
  } else {
    lines.push({ t: 'I has no neighbours yet', c: GREY })
  }
  if (!s.flag(GYM3_FLAGS.r1)) hudLines(s, 'hud', lines, 'top-left')
  else group(s, 'hud')
  return c
}

function embedBoards(s: S): void {
  chalk(s, 'board1', 2, [{ t: 'B_T: A O U I' }, { t: 'H_T: A O U' }, { t: 'P_T: A O U' }, { t: 'I: ONCE ONLY', c: GOLD }])
  chalk(s, 'board2', 8, [{ t: '_AT: B H P' }, { t: '_OT: B H P' }, { t: 'SAME SLOTS', c: GOLD }, { t: '= ALIKE', c: GOLD }])
}
def('gym3.early_embed', (s) => {
  embedBoards(s)
  if (!s.flag(GYM3_FLAGS.r1)) drawHall(s)
})
def('gym3.enter_embed', async (s) => {
  embedBoards(s)
  drawHall(s)
  onEvent(s, 'embed', ['block', 'reset'], 'gym3.hall_check')
  await unstick(s)
  if (!s.flag('gym3_r1_intro') && !s.flag(GYM3_FLAGS.r1)) {
    s.setFlag('gym3_r1_intro')
    await say(s, 'Seven letter blocks, each standing alone.\fThe board on the wall lists the words each letter has been seen in.',
      'Letters that fit the same slots are alike.\fPush alike letters together. Keep the others apart.')
  }
})

def('gym3.hall_check', async (s) => {
  if (s.state.map !== 'gym3_embed') return
  const c = drawHall(s)
  if (s.flag(GYM3_FLAGS.r1)) return
  if (c.predicted === 'consonant' && !s.flag('gym3_r1_nonsense')) {
    s.setFlag('gym3_r1_nonsense')
    s.sfx('bump')
    await say(s, `The hall reads I by its neighbours, ${c.unseenNear.join(', ')}.`, 'It guesses I fits where they fit:\n' + predictions(c.unseenNear).join(', ') + '.', 'Those aren’t words.',
      'I was seen in BIT, beside A O U. Its neighbours should be theirs.')
    return
  }
  if (c.solved) {
    s.setFlag(GYM3_FLAGS.r1)
    s.sfx('gate_open')
    group(s, 'hud')
    await s.flash(0xfff4c0, 160)
    await say(s, 'Two clean clusters. The gate opens!',
      `I sits with A, O and U, so the hall guesses it fits where they fit:\f${predictions(c.unseenNear).join(', ')}.`,
      'Nobody ever showed it HIT. Its neighbours did.')
  }
})

const slotLines = (i0: number, i1: number) => SLOTS.slice(i0, i1).map((x) => `${x.slot}: ${x.words.join(' ')}`)
def('gym3.slot_board', (s) => say(s, 'WHERE EACH LETTER HAS BEEN SEEN', `${slotLines(0, 2).join('\n')}`, `${slotLines(2, 3).join('\n')}\nI: only once, in BIT.`))
def('gym3.slot_board2', (s) => say(s, 'WHERE EACH LETTER HAS BEEN SEEN (CONTINUED)', slotLines(3, 5).join('\n'), 'Letters that fit the same slot\nare alike.'))
def('gym3.embed_plaque', (s) => say(s, 'THE EMBEDDING HALL', 'Green: only alike neighbours.\nRed: a stranger touches it.',
  'Grey: alone. The red pad in the corner puts every block back.'))
def('gym3.kira', (s) => gymTrainer(s, 'gym3_a', 'Student Kira',
  ['My whole team sits in one corner of the map. Same kind of moves.', 'Bengio’s rule: three of your moves in a window. Two of a kind, and we brace!'],
  (r) => [r && r.braced > 1 ? `We braced for your moves ${r.braced} times. You kept using one kind!` : 'You kept changing kinds. We never got a pair to brace for.',
    'Same idea as the blocks: things of one kind sit together.']))

// ============================================================================ room 2: the hidden layer
const MAP_OX = 8 // tile of map cell (0, 0): token cell (cx, cy) sits at tile (MAP_OX + cx, MAP_OY + cy)
const MAP_OY = 6
const MAP_CELLS: Cell[] = []
for (let y = -1; y <= 1; y++) for (let x = -4; x <= 4; x++) MAP_CELLS.push({ x, y })

function neuron(s: S, i: number): Neuron {
  const v = String(s.getFlag(`gym3_n${i + 1}`) ?? '')
  const m = /^(-?\d+),(-?\d+)$/.exec(v)
  return m ? { dir: Number(m[1]), at: Number(m[2]) } : { ...LAYER_START[i] }
}
const setNeuron = (s: S, i: number, n: Neuron) => s.setFlag(`gym3_n${i + 1}`, `${((n.dir % 8) + 8) % 8},${n.at}`)
const neurons = (s: S): Neuron[] => [neuron(s, 0), neuron(s, 1)]

function drawLayer(s: S): number {
  const ns = neurons(s)
  const g = group(s, 'layer')
  const gr = gfx(s, g)
  const solved = s.flag(GYM3_FLAGS.r2)
  for (const c of MAP_CELLS) {
    const px = (MAP_OX + c.x) * 16
    const py = (MAP_OY + c.y) * 16
    gr.fillStyle(0x101830, 0.6)
    gr.fillRect(px + 1, py + 1, 14, 14)
    const f1 = fires(ns[0], c)
    const f2 = fires(ns[1], c)
    if (f1) { gr.fillStyle(GOLD, 0.22); gr.fillRect(px + 1, py + 1, 14, 7) }
    if (f2) { gr.fillStyle(CYAN, 0.22); gr.fillRect(px + 1, py + 8, 14, 7) }
    if (f1 && f2) { gr.lineStyle(1, 0xfcfaf0, 0.9); gr.strokeRect(px + 1.5, py + 1.5, 13, 13) }
  }
  for (const t of Object.keys(EMBED_MAP)) {
    const c = EMBED_MAP[t]
    const px = (MAP_OX + c.x) * 16
    const py = (MAP_OY + c.y) * 16
    const lit = output(ns, c)
    const right = lit === NEXT_IS_VOWEL[t]
    gr.fillStyle(lit ? 0xfff4c0 : 0x283048)
    gr.fillRect(px + 3, py + 3, 10, 10)
    gr.lineStyle(1, right ? GREEN : RED, 1)
    gr.strokeRect(px + 2.5, py + 2.5, 11, 11)
    if (t === '.') {
      gr.fillStyle(lit ? 0x283048 : 0xfcfaf0)
      gr.fillRect(px + 7, py + 7, 3, 3)
    } else wtext(s, g, px + 8, py + 5, t, { color: lit ? 0x283048 : 0xfcfaf0, center: true, depth: DEPTH.shadow - 2 })
    wtext(s, g, px + 13, py + 10, right ? '' : 'X', { color: RED, depth: DEPTH.shadow - 2 })
  }
  // the two neurons' arrows on their plinths
  for (const [i, tx] of [[0, 2], [1, 14]] as const) {
    const n = ns[i]
    const d = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][n.dir]
    const cx = tx * 16 + 8
    const cy = 8 * 16 + 6
    gr.lineStyle(2, i ? CYAN : GOLD, 1)
    gr.lineBetween(cx - d[0] * 5, cy - d[1] * 5, cx + d[0] * 5, cy + d[1] * 5)
    gr.fillStyle(i ? CYAN : GOLD)
    gr.fillRect(cx + d[0] * 5 - 1, cy + d[1] * 5 - 1, 3, 3)
    wtext(s, g, cx, cy - 12, `N${i + 1}`, { color: i ? CYAN : GOLD, center: true, depth: DEPTH.shadow - 2 })
  }
  const sc = layerScore(ns)
  if (!solved) {
    hudLines(s, 'hud', [
      { t: `TRAIN cards right: ${sc} of ${LAYER_CARDS}`, c: sc === LAYER_CARDS ? GREEN : CHALK },
      { t: 'Lamp: lit where N1 AND N2 fire', c: GREY },
    ], 'bottom-left')
  } else group(s, 'hud')
  return sc
}

def('gym3.early_hidden', (s) => {
  chalk(s, 'board', 2, [{ t: 'NEXT IS A VOWEL?' }, { t: 'B H P: YES', c: GREEN }, { t: 'A O U I: NO', c: 0xf0a0a0 }, { t: 'DOT: NO', c: 0xf0a0a0 }])
  drawLayer(s)
})
def('gym3.enter_hidden', async (s) => {
  drawLayer(s)
  await unstick(s)
  if (!s.flag('gym3_r2_intro') && !s.flag(GYM3_FLAGS.r2)) {
    s.setFlag('gym3_r2_intro')
    await say(s, 'The letters again, on a map of the floor: vowels west,\fconsonants in the middle, the dot (start of a word) east.',
      'Each card asks: is the NEXT letter a vowel? Light the lamp on\fexactly those letters. Two neurons; each draws one line.')
  }
})

async function tuneNeuron(s: S, i: number): Promise<void> {
  const name = `N${i + 1}`
  for (;;) {
    const n = neuron(s, i)
    const sc = drawLayer(s)
    const k = await s.choice(name + ' fires ' + DIR_NAMES[n.dir] + ' of its line.\n' + 'Line at ' + n.at + '. TRAIN ' + sc + '/' + LAYER_CARDS + '.',
      ['TURN RIGHT', 'TURN LEFT', 'SLIDE AHEAD', 'SLIDE BACK', 'DONE'], { cancelIndex: 4 })
    if (k < 0 || k === 4) break
    if (k === 0) n.dir = (n.dir + 1) % 8
    if (k === 1) n.dir = (n.dir + 7) % 8
    if (k === 2) n.at = Math.min(AT_MAX, n.at + 1)
    if (k === 3) n.at = Math.max(AT_MIN, n.at - 1)
    setNeuron(s, i, n)
    s.sfx(k < 2 ? 'switch_on' : 'select')
    const now = drawLayer(s)
    if (now === LAYER_CARDS && !s.flag(GYM3_FLAGS.r2)) break
  }
  await layerCheck(s)
}

async function layerCheck(s: S): Promise<void> {
  const sc = drawLayer(s)
  if (s.flag(GYM3_FLAGS.r2)) return
  if (sc === LAYER_CARDS) {
    s.setFlag(GYM3_FLAGS.r2)
    s.sfx('gate_open')
    drawLayer(s)
    await s.flash(0xfff4c0, 160)
    await say(s, '8 of 8. The gate opens!', 'Each neuron drew one line. Together they fenced off the middle:\fB, H and P, where a vowel comes next.')
    return
  }
  if (sc === LAYER_CARDS - 1 && !s.flag('gym3_r2_seven')) {
    s.setFlag('gym3_r2_seven')
    await say(s, `${sc} of ${LAYER_CARDS}. So close.`, 'The consonants sit between the vowels and the dot.\fCan ONE straight line fence off a middle?')
  }
}
def('gym3.neuron1', (s) => tuneNeuron(s, 0))
def('gym3.neuron2', (s) => tuneNeuron(s, 1))
def('gym3.output_lamp', async (s) => {
  const ns = neurons(s)
  const lit = Object.keys(EMBED_MAP).filter((t) => output(ns, EMBED_MAP[t])).map((t) => (t === '.' ? 'the dot' : t))
  await say(s, 'THE OUTPUT LAMP\nIt lights where N1 AND N2 both fire.', lit.length ? `Lit now: ${lit.join(', ')}.` : 'Lit now: nothing. It says NO to everything.')
})
def('gym3.cards_board', (s) => say(s, 'TRAIN CARDS: IS THE NEXT LETTER A VOWEL?', 'After B, H, P: yes (BAT, HOT, PUT).\nAfter A, O, U, I: no (BAT, HOT...).', 'After the dot, the start of a word:\nno. Words here start with B, H, P.'))
def('gym3.layer_score', (s) => say(s, `TRAIN SCORE: ${layerScore(neurons(s))} of ${LAYER_CARDS}.`, 'A lazy model that always says NO gets five.\fThat is where this one started.'))
def('gym3.token_card', (s) => {
  const t = String((s.ctx.trigger as { props?: { token?: string } } | undefined)?.props?.token ?? '')
  if (!t || s.flag(GYM3_FLAGS.r2)) return
  const lit = output(neurons(s), EMBED_MAP[t])
  const want = NEXT_IS_VOWEL[t]
  hudLines(s, 'card', [
    { t: `${t === '.' ? 'The dot' : t}: as in ${NEXT_EXAMPLE[t]}. Next: ${want ? 'a vowel' : 'not a vowel'}`, c: GOLD },
    { t: `Lamp here: ${lit ? 'ON' : 'OFF'}  ${lit === want ? 'right' : 'WRONG'}`, c: lit === want ? GREEN : RED },
  ], 'bottom-left')
})
def('gym3.omar', (s) => gymTrainer(s, 'gym3_b', 'TA Omar',
  ['I grade the TRAIN cards. And I battle. Mostly I battle.', 'My team reads your last three moves. Two of a kind? Braced.'],
  () => ['One neuron is one line. A middle needs two.', 'That’s why it’s called a hidden LAYER. Plural neurons. Very plural.']))

// ============================================================================ room 3: TRAIN / DEV / TEST
const getCap = (s: S): Capacity => (CAPACITIES as string[]).includes(String(s.getFlag('gym3_cap'))) ? (s.getFlag('gym3_cap') as Capacity) : 'small'
const trained = (s: S): Capacity | null => (CAPACITIES as string[]).includes(String(s.getFlag('gym3_trained'))) ? (s.getFlag('gym3_trained') as Capacity) : null
const result = (s: S, cap: Capacity, set: 'train' | 'dev'): number | null => {
  const v = s.getFlag(`gym3_${set}_${cap}`)
  return v === undefined || v === null || v === '' ? null : Number(v)
}

function drawResults(s: S): void {
  const g = group(s, 'results')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x = 5 * 16 + 3
  const y = 3
  const w = 3 * 16 - 6
  gr.fillStyle(0x2c5a3c)
  gr.fillRect(x, y, w, 24)
  const d = { depth: DEPTH.shadow - 1 }
  wtext(s, g, x + 2, y + 1, '     TRN DEV', { ...d, color: CHALK })
  CAPACITIES.forEach((c, i) => {
    const tr = result(s, c, 'train')
    const dv = result(s, c, 'dev')
    const f = (v: number | null) => (v === null ? ' - ' : String(v).padStart(3, ' '))
    wtext(s, g, x + 2, y + 8 + i * 5, `${c[0].toUpperCase()}${c.slice(1, 3).toUpperCase()} ${f(tr)} ${f(dv)}`, { ...d, color: dv !== null && dv >= DEV_BAR ? 0x98e088 : CHALK })
  })
}
function drawDial(s: S): void {
  const g = group(s, 'dial')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const cx = 9 * 16 + 8
  const cy = 6 * 16 + 2
  gr.fillStyle(0x20222e, 0.9)
  gr.fillRect(cx - 12, cy - 12, 24, 12)
  const ang: Record<Capacity, number> = { small: -2.4, medium: -Math.PI / 2, huge: -0.74 }
  const col: Record<Capacity, number> = { small: 0x78a8f0, medium: GREEN, huge: 0xf06048 }
  for (const c of CAPACITIES) {
    gr.fillStyle(col[c])
    gr.fillRect(Math.round(cx + Math.cos(ang[c]) * 9) - 1, Math.round(cy - 1 + Math.sin(ang[c]) * 9) - 1, 2, 2)
  }
  const cap = getCap(s)
  gr.lineStyle(1, 0xfcfaf0, 1)
  gr.lineBetween(cx, cy - 1, cx + Math.cos(ang[cap]) * 8, cy - 1 + Math.sin(ang[cap]) * 8)
  wtext(s, g, cx, cy - 20, CAPACITY_LABEL[cap], { color: col[cap], center: true, depth: DEPTH.shadow - 1, shadow: 0x20222e })
}
function wingsHud(s: S): void {
  if (s.flag(GYM3_FLAGS.r3)) return void group(s, 'hud')
  const t = trained(s)
  hudLines(s, 'hud', [
    { t: `Dial: ${CAPACITY_LABEL[getCap(s)]}`, c: GOLD },
    { t: t ? `Trained: ${CAPACITY_LABEL[t]}. TRAIN ${result(s, t, 'train') ?? '-'}%  DEV ${result(s, t, 'dev') ?? '-'}%` : 'Trained: nothing yet', c: CHALK },
  ])
}
def('gym3.early_wings', (s) => { drawResults(s); drawDial(s) })
def('gym3.enter_wings', async (s) => {
  drawResults(s)
  drawDial(s)
  wingsHud(s)
  if (!s.flag('gym3_r3_intro') && !s.flag(GYM3_FLAGS.r3)) {
    s.setFlag('gym3_r3_intro')
    await say(s, 'Three doors: TRAIN, DEV and TEST. A dial in the middle: CAPACITY.',
      'A plaque on the TEST doors:', 'OPENS ONCE, FOR A MODEL\nTHAT PASSED DEV.', 'CHOOSE WITH DEV. NEVER WITH TEST.')
  }
})
def('gym3.dial', async (s) => {
  const cur = getCap(s)
  const i = await s.choice(`CAPACITY: now ${CAPACITY_LABEL[cur]}.\nTurn it to...`, ['SMALL', 'MEDIUM', 'HUGE', 'LEAVE IT'], { cancelIndex: 3 })
  if (i < 0 || i > 2) return
  const c = CAPACITIES[i]
  s.setFlag('gym3_cap', c)
  s.sfx(c === 'small' ? 'switch_off' : 'switch_on')
  drawDial(s)
  if (c !== cur) {
    if (trained(s)) s.clearFlag('gym3_trained')
    await say(s, `${CAPACITY_LABEL[c]}: ${CAPACITY_NEURONS[c]}.`, 'A new size means a new model. Train it in the TRAIN wing.')
  }
  wingsHud(s)
})
def('gym3.results_board', (s) => {
  drawResults(s)
  const rows = CAPACITIES.map((c) => `${CAPACITY_LABEL[c]}: TRAIN ${result(s, c, 'train') ?? '-'}, DEV ${result(s, c, 'dev') ?? '-'}`)
  return say(s, 'RESULTS (score out of 100):', rows[0] + '\n' + rows[1], rows[2], 'DEV must reach ' + DEV_BAR + ' to see TEST.')
})
def('gym3.wings_scoreboard', (s) => say(s, 'The scoreboard: TRAIN WING 12 NAMES. DEV WING 10 NAMES.', 'TEST WING: 8 NAMES. SEALED.'))

def('gym3.side_door', async (s) => {
  if (s.flag(GYM3_FLAGS.theftSeen)) return say(s, 'The side door to the TEST wing, ajar.', 'There’s nothing left to peek at.')
  await say(s, 'A side door to the TEST wing, left ajar.\fLight flickers through the crack. You could see the test questions.')
  if (s.flag(GYM3_FLAGS.peeked)) return say(s, 'You’ve already looked. You can’t un-see them.')
  if (!(await s.yesNo('Peek at the TEST questions?'))) return say(s, 'You leave the door as it is.')
  s.setFlag(GYM3_FLAGS.peeked)
  s.sfx('door')
  await say(s, 'Sealed envelopes on every shelf. One lies open:\fEMMA, LEO, ZARA, MILA...',
    'And in the far aisle, somebody in a white track jacket,\fwriting very fast. They don’t look up.',
    'You know some of the TEST now. Whatever it says about you later,\fyou will know you peeked.')
})

def('gym3.early_train', () => {})
def('gym3.early_dev', () => {})

async function evalRun(s: S, cap: Capacity, set: 'train' | 'dev' | 'test'): Promise<number> {
  const names = set === 'train' ? TRAIN : set === 'dev' ? DEV : TEST
  const r = score(cap, names)
  const tr = trace(cap, names, 6)
  const label = set.toUpperCase()
  const rows: Array<{ t: string; c?: number }> = [{ t: `${label}: ${CAPACITY_LABEL[cap]} model, vowel next?`, c: GOLD }]
  for (let i = 0; i < tr.length; i++) {
    const q = tr[i]
    rows.push({ t: `${q.seen}_ ${q.said ? 'vowel' : 'consonant'}? ${q.next}: ${q.right ? 'right' : 'wrong'}`, c: q.right ? GREEN : RED })
    if (i >= 3) rows.splice(1, 1)
    hudLines(s, 'run', rows, 'bottom-left')
    s.sfx(q.right ? 'counter_tick' : 'bump')
    if (!params.fast) await s.wait(260)
  }
  rows.push({ t: `${label} SCORE: ${r.right} of ${r.total} = ${r.pct}%`, c: r.pct >= DEV_BAR ? GREEN : RED })
  if (rows.length > 5) rows.splice(1, rows.length - 5)
  hudLines(s, 'run', rows, 'bottom-left')
  if (!params.fast) await s.wait(500)
  return r.pct
}

def('gym3.study_desk', async (s) => {
  const cap = getCap(s)
  await say(s, 'THE STUDY DESK\nTwelve names to study.', TRAIN.slice(0, 6).map((n) => n.toUpperCase()).join(' ') + '...')
  if (!(await s.yesNo(`Train a ${CAPACITY_LABEL[cap]} model on them\nand score it on the same names?`))) return
  s.sfx('elevator_ding')
  await say(s, cap === 'huge' ? 'It reads every name, letter by letter,\funtil it can recite all twelve.'
    : cap === 'medium' ? 'It learns two rules of thumb\nfrom the twelve names.' : 'It has no neurons. It learns one answer\nand will give it every time.')
  const pct = await evalRun(s, cap, 'train')
  s.setFlag('gym3_trained', cap)
  s.setFlag(`gym3_train_${cap}`, pct)
  group(s, 'run')
  await say(s, cap === 'huge' ? `TRAIN: ${pct}%. Perfect. It knows every name here by heart.` : `TRAIN: ${pct}%.`,
    'The DEV wing has names it has never seen.')
})

def('gym3.exam_desk', async (s) => {
  const t = trained(s)
  await say(s, 'THE EXAM DESK\nTen names the model has never seen.', DEV.slice(0, 5).map((n) => n.toUpperCase()).join(' ') + '...')
  if (!t) return say(s, 'There’s no trained model to examine.\fSet the dial, then train it in the TRAIN wing.')
  if (!(await s.yesNo(`Examine the ${CAPACITY_LABEL[t]} model on the DEV names?`))) return
  const pct = await evalRun(s, t, 'dev')
  s.setFlag(`gym3_dev_${t}`, pct)
  group(s, 'run')
  const tr = result(s, t, 'train') ?? 0
  if (t === 'huge') {
    await say(s, `DEV: ${pct}%. On names it has never seen, it recites ones it remembers:\fasked about IVAN, it answers like ... a name it learned.`,
      `TRAIN said ${tr}. DEV says ${pct}. It memorised. It didn’t learn.`)
  } else if (t === 'small') {
    await say(s, `DEV: ${pct}%. It says the same thing about every name.`, 'Not memorising, not learning. Too small to do either.')
  } else {
    await say(s, `DEV: ${pct}%. Names it never saw, and it still does well.`, `TRAIN ${tr}, DEV ${pct}: it learned the pattern, not the names.`)
  }
  if (pct >= DEV_BAR && !s.flag(GYM3_FLAGS.r3)) {
    s.setFlag(GYM3_FLAGS.r3)
    s.setFlag('gym3_chosen', t)
    s.sfx('gate_open')
    await say(s, 'Far off, the TEST doors unlock with a heavy clunk.', 'They will open once, for this model.')
  }
})
def('gym3.wing_shelf', (s) => say(s, s.state.map === 'gym3_train' ? 'The TRAIN shelves: the names the model studies. Thumbed to bits.' : 'The DEV shelves: names held back from studying. Spines uncracked.'))
def('gym3.wing_plaque', (s) => say(s, s.state.map === 'gym3_train' ? 'TRAIN WING\nStudy here. Score here. Believe it less.' : 'DEV WING\nCheck your choices here. Often.'))
def('gym3.ines', async (s) => {
  const I = 'Proctor Ines'
  if (s.flag('trainer_gym3_c_defeated')) {
    await line(s, I, 'The practice exam again? Same questions every time.\fYou’ll get them all right eventually. Ask me why that’s worrying.')
    if (!(await s.yesNo('Take the practice battle again?', { speaker: I }))) return
    await s.trainerBattle('gym3_c', { background: 'gym_embed' })
    return
  }
  await gymTrainer(s, 'gym3_c', I, ['Welcome to the TRAIN wing. I give the practice exams.', 'They never change. Battle me as often as you like.'],
    () => ['Come back any time. The practice exam never changes.', 'You’ll score better every time. That’s the trouble with it.'])
})
def('gym3.devi', (s) => gymTrainer(s, 'gym3_d', 'Examiner Devi',
  ['DEV wing. I write the questions you didn’t study.', 'Ready? You can’t be. That’s the point.'],
  () => ['Use me to choose. Big model, small model: ask DEV.', 'Then leave TEST alone until you’re sure.']))

// ============================================================================ the TEST wing and the theft
const SHELVES: Array<[number, number]> = [[1, 3], [1, 6], [10, 3]]
async function emptyShelves(s: S, n = SHELVES.length): Promise<void> {
  for (const [x, y] of SHELVES.slice(0, n)) await s.swapStamp('shelf_3x2_empty', x, y)
}
def('gym3.early_test', async (s) => {
  if (s.flag(GYM3_FLAGS.theftSeen)) await emptyShelves(s)
})
def('gym3.enter_test', async (s) => {
  if (!s.flag(GYM3_FLAGS.theftSeen)) return theftScene(s)
  if (s.flag(GYM3_FLAGS.theft) && !s.flag(GYM3_FLAGS.honest)) return honestScore(s)
})

async function theftScene(s: S): Promise<void> {
  s.playMusic('overfit_encounter')
  s.spawn({ id: 'th_quota', sprite: 'overfit_admin', x: 7, y: 4, facing: 'down' })
  s.spawn({ id: 'th_pia', sprite: 'overfit_f', x: 3, y: 5, facing: 'up' })
  s.spawn({ id: 'th_rex', sprite: 'overfit_m', x: 11, y: 5, facing: 'up' })
  await s.move('player', 'up 2')
  await say(s, 'The TEST wing. Two people in white track jackets\fare sweeping envelopes off the shelves into boxes.')
  s.sfx('door')
  await emptyShelves(s, 1)
  await s.emote('th_quota', 'exclaim')
  s.face('th_quota', 'player')
  await line(s, QUOTA, 'Oh! Hello! You must be the challenger. Don’t mind us.',
    'Admin Quota, Scorewell Labs. We’re just borrowing the test set.\fProxy launches Friday. We need one more point.')
  s.sfx('door')
  await emptyShelves(s, 2)
  await line(s, 'Overfit Agent Pia', 'We’re not stealing! We’re... studying. Very thoroughly.\fWith the answers.')
  await line(s, QUOTA, 'Proxy scores eighty-two on this test. Eighty-two!',
    'If it sees the questions first, it scores a hundred.\fA hundred is better than eighty-two. That’s just maths.')
  s.sfx('door')
  await emptyShelves(s, 3)
  await s.emote('player', 'exclaim')
  await line(s, QUOTA, 'That’s the last box. Lovely meeting you!\fPia, Rex: the tube. Go, go, go!')
  await s.move('th_rex', 'down 3', { speed: 'run' })
  s.despawn('th_rex')
  await s.move('th_pia', 'right 8, down 3', { speed: 'run' })
  s.despawn('th_pia')
  await s.move('th_quota', 'down, right 4, down 3', { speed: 'run' })
  s.sfx('stairs')
  s.despawn('th_quota')
  s.setFlag(GYM3_FLAGS.theftSeen)
  s.resumeMapMusic()
  await say(s, 'The shelves are bare. The service stairs lead down to the stacks.')
}

def('gym3.test_shelf', (s) => say(s, s.flag(GYM3_FLAGS.theftSeen) ? 'Empty shelves. Dust marks where the envelopes stood.\fOne card on the floor: “TEST, DO NOT OPEN BEFORE THE END.”' : 'Sealed envelopes, row on row. TEST.'))
def('gym3.test_plaque', (s) => say(s, 'TEST WING\nOpened once, at the end.', 'For the honest score.'))

// ---- the stacks: Pia, Rex, Admin Quota at the loading dock
def('gym3.enter_stacks', async (s) => {
  if (s.flag('gym3_stacks_intro') || s.flag(GYM3_FLAGS.theft)) return
  s.setFlag('gym3_stacks_intro')
  await say(s, 'The closed stacks under the gym. Somewhere ahead,\fboxes rattle towards a loading dock.')
})
def('gym3.stacks_shelf', (s) => say(s, 'Old journals in the stacks. A whole shelf of a 2003 volume.', 'One spine is worn pale: “A Neural Probabilistic Language Model”.'))
def('gym3.stacks_catalogue', (s) => say(s, 'A card catalogue for the stacks. Every drawer says the same:', '“Ask at the desk.” There is no desk.'))
def('gym3.stacks_boxes', (s) => say(s, 'Boxes marked TEST SET: SCOREWELL LABS, FRAGILE.\fThey’re empty.'))
def('gym3.tube', (s) => say(s, s.flag(GYM3_FLAGS.theft) ? 'A pneumatic tube to the street. The capsule is long gone.' : 'A pneumatic tube, labelled TO THE VAN. It hums.'))

async function overfitAgent(s: S, id: string, name: string, pre: string[], post: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return line(s, name, ...post)
  s.playMusic('overfit_encounter')
  if (s.self) s.face('self', 'player')
  await s.emote(s.self ?? 'player', 'exclaim')
  await line(s, name, ...pre)
  const { r, read } = await readBattle(s, id, { music: 'battle_overfit', background: 'library' })
  if (r.outcome !== 'win') return
  await line(s, name, ...reaction(read, { switched: ['You switched! The test set never switches.'], plain: post }))
  s.resumeMapMusic()
}
def('gym3.pia', (s) => overfitAgent(s, 'overfit_test_1', 'Overfit Agent Pia',
  ['You followed us! That’s so nice. Also: no.', 'My hound read the whole test set on the way down the stairs.'],
  ['It knew the test. It didn’t know you.', 'We’re good people. We just really need Friday to go well.']))
def('gym3.rex', (s) => overfitAgent(s, 'overfit_test_2', 'Overfit Agent Rex',
  ['Quota said nobody would come down here. Quota was wrong. Again.', 'Safety review? Scheduled. After launch. Like everything.'],
  ['One point. We needed one point.', 'Quota’s at the dock. He’s nice. He’s in a hurry. He’s always in a hurry.']))

def('gym3.quota', async (s) => {
  if (s.flag(GYM3_FLAGS.theft)) return
  s.playMusic('overfit_encounter')
  s.face('st_quota', 'player')
  await s.emote('st_quota', 'exclaim')
  await line(s, QUOTA, 'Oh, it’s you again! Wonderful. Sorry about the mess.',
    'Look, I know how this looks. But Proxy is GOOD. It just needs to show it.')
  s.sfx('elevator_ding')
  await s.shake(300, 2)
  await say(s, 'WHOOSH. A capsule shoots up the pneumatic tube.')
  await line(s, QUOTA, 'And that’s the original, off to the van. Proxy’s studying it already.',
    'This box is the backup copy. Want it? You’ll have to beat me.\fFair is fair. I love fair. Fair scores especially.')
  const { r, read } = await readBattle(s, 'overfit_quota', { music: 'battle_overfit', background: 'library' })
  if (r.outcome !== 'win') return
  await line(s, QUOTA, ...reaction(read, {
    switched: ['You switched and my boosts went... away. That’s not in any test.'],
    usedItem: ['An item! Mid-battle! We’d never practised that.'],
    plain: ['Perfect on the test. Not on you. Huh.'],
  }))
  await line(s, QUOTA, 'Fine. Here. The copy. It’s honestly yours. Well. The university’s.',
    'It won’t matter much. Proxy has the original now.\fOn Friday it’ll get a hundred, and everyone will clap. I’ll clap.')
  s.setFlag(GYM3_FLAGS.theft)
  s.setFlag('gym3_copy')
  s.sfx('key_item_get')
  await s.say('{player} recovered the TEST set (a copy).\fA box of sealed envelopes. Some seals are already broken.')
  await line(s, QUOTA, 'No hard feelings? Good. I have a launch to catch.')
  await s.move('st_quota', 'down 4, right', { speed: 'run' })
  s.sfx('door')
  s.despawn('st_quota')
  s.resumeMapMusic()
})

// ---- the honest score (back in the TEST wing): the copy is the one honest test left
async function honestScore(s: S): Promise<void> {
  s.setFlag(GYM3_FLAGS.honest)
  s.spawn({ id: 'th_bengio', sprite: 'leader_bengio', x: 7, y: 4, facing: 'down' })
  await walkTo(s, 'player', 9, 5, true)
  s.face('player', 'left')
  s.face('th_bengio', 'player')
  await line(s, BENGIO, 'I heard the commotion. They took the TEST set?', '...And you brought back a copy. Thank you, {player}.')
  await line(s, BENGIO, 'Then there is one honest test left in this building.\fLet’s use it for your model. That’s what it was for.')
  const cap = (s.getFlag('gym3_chosen') as Capacity) || 'medium'
  const pct = await evalRun(s, cap, 'test')
  group(s, 'run')
  s.setFlag('gym3_test_score', pct)
  if (s.flag(GYM3_FLAGS.peeked)) {
    await line(s, BENGIO, `${pct}. A good number.`, 'Though you did peek through the side door, didn’t you?\fI’d put a little star next to it. Only you know how big.')
  } else {
    await line(s, BENGIO, `${pct}. On eight names it had never seen, chosen by DEV,\fopened once. That is an honest number.`)
  }
  await s.emote('th_bengio', 'dots')
  await line(s, BENGIO, 'Friday, Proxy will take the original and score a hundred.',
    'That number will tell us what it memorised, not what it learned.\fAnd nobody will be able to tell the difference by looking.',
    'I find that... worrying. Quietly. Come up when you’re ready.')
  await s.move('th_bengio', 'up 2')
  s.sfx('stairs')
  s.despawn('th_bengio')
}

// ============================================================================ the leader
type CtxStats = { moves: number; braced: number } | undefined
async function gymTrainer(s: S, id: string, name: string, pre: string[], post: (r?: CtxStats) => string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return line(s, name, ...post())
  if (s.self) s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id, { background: 'gym_embed' })
  if (r.outcome !== 'win') return
  await line(s, name, ...post(r.context))
}

def('gym3.early_leader', (s) => chalk(s, 'board', 6, [{ t: 'LAST 3 MOVES' }, { t: 'PHY PHY SPE', c: 0xf0a0a0 }, { t: '2 ALIKE: BRACE', c: GOLD }, { t: 'MIX YOUR KINDS', c: GREEN }]))
def('gym3.early_hall', (s) => {
  const g = group(s, 'board')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x = 10 * 16 + 3
  gr.fillStyle(0x2c5a3c)
  gr.fillRect(x, 3, 42, 24)
  const dots: Array<[number, number, number]> = [[5, 6, GOLD], [8, 8, GOLD], [6, 10, GOLD], [30, 6, CYAN], [33, 9, CYAN], [29, 10, CYAN], [17, 19, 0xf0a0c0], [21, 21, 0xf0a0c0], [19, 17, 0xf0a0c0]]
  for (const [dx, dy, c] of dots) { gr.fillStyle(c); gr.fillRect(x + dx, 3 + dy, 2, 2) }
})
def('gym3.enter_leader', () => {})
def('gym3.leader_intro', async (s) => {
  s.setFlag('gym3_leader_intro')
  if (s.hasBadge('embedding')) return
  await s.emote('g3_bengio', 'note')
  await line(s, BENGIO, 'Come up, {player}. Mind the statues. They like their spots.')
})
def('gym3.leader_statues', (s) => say(s, 'Statues in clusters, each one with its kind.', 'A small sign: “Please do not rearrange the meaning.”'))

const POST: string[][] = [
  ['Everything we did today, a big model does with millions of words\fand thousands of directions instead of two. Same idea.'],
  ['My colleagues and I wrote it up in 2003: words as learned vectors,\ffed through a hidden layer. Computers were slower then. We were patient.'],
  ['Keep your test sets locked, {player}. It sounds like a small thing.\fIt is the only way to know what you have built.'],
  ['Mountain View is down Route 237. Ioffe keeps the signals healthy there.'],
]

def('gym3.bengio', async (s) => {
  if (s.hasBadge('embedding')) {
    const i = Number(s.getFlag('gym3_bengio_line') ?? 0)
    s.setFlag('gym3_bengio_line', i + 1)
    return line(s, BENGIO, ...POST[i % POST.length])
  }
  s.face('self', 'player')
  if (s.flag(GYM3_FLAGS.lost)) {
    await line(s, BENGIO, 'Welcome back. Losing is data, too. Shall we try again?')
  } else {
    await line(s, BENGIO,
      'So. You gave words places, and like sat with like.',
      'You drew two lines where one could not do it.\fAnd you chose your model with DEV, not with TEST. Very good.',
      'Shannon’s team remembered your one last move.\fMine reads your last three, and only their kind:\fphysical, special or status. Similar moves sit together.',
      'Two of a kind in the window, and we brace for it.\fSo don’t be a pair. Shall we?')
  }
  const r = await s.trainerBattle('gym3_leader', { scriptWhiteOut: true, background: 'gym_embed' })
  if (r.outcome !== 'win') {
    s.setFlag(GYM3_FLAGS.lost)
    await line(s, BENGIO, 'Ah. That one went my way. Rest, and look at the window again.\fWhat were you giving it to read?')
    await s.whiteOut()
    return
  }
  s.resumeMapMusic()
  const c = r.context
  const react = !c || !c.moves ? 'You barely let us read anything!'
    : c.braced === 0 ? `We read ${c.moves} of your moves and never once found a pair to brace for.`
      : c.braced * 3 < c.moves ? 'We caught you ' + c.braced + ' times in ' + c.moves + ' moves.\fMostly, you kept us guessing.'
        : 'We braced ' + c.braced + ' times in ' + c.moves + ' moves.\fAnd you won anyway. Strong team.'
  await line(s, BENGIO, 'Well played. Do you see what happened?',
    'My team never learned your exact moves. It learned their kind,\fbecause similar things sit close. That is what lets a model guess well\fabout things it has never seen.',
    react,
    'The Embedding Badge is yours.')
  await s.giveBadge('embedding', 'Bengio')
  if (await s.unlockPage('build_embeddings')) await s.wait(1200)
  await line(s, BENGIO, 'Three sentences in your Notebook. It took us a whole paper.',
    'The badge lets your team use EMBED outside of battle:\fheavy things slide to the nearest thing of their own kind.',
    'Come outside with me. There’s something I want you to see.')
  if (!s.flag('gym3_bengio_gift')) {
    s.setFlag('gym3_bengio_gift')
    await s.giveItem('calibration_lens', 1)
    await line(s, BENGIO, 'And this. A Calibration Lens. For seeing a little more truly.')
  }
  await s.warp('palo_alto', 'gym_front', 'down')
  await embedLesson(s)
})
