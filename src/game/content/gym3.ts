// Gym 3 - the Embedding Gym, Palo Alto (STORY_BIBLE §5). Leader Bengio.
//
// HOW THIS GYM TEACHES (makemore part 2: the MLP; Bengio et al. 2003), by doing:
//
//  Room 1 THE EMBEDDING HALL (gym3_embed) - EMBEDDINGS: a token's meaning is its place, and the
//    place comes from the company it keeps. Nine LLMMON cries stand on the floor as blocks: KO MI RA
//    TU KU TA MO RI, and ZE. They are made-up syllables, and their letters are a trap (KO and KU, RA
//    and RI, TA and TU live far apart), so nothing the player already knows sorts them. The two wall
//    boards list the calls the hall has heard ("KO RA !", "TA MO ?"); facing any block (which you do
//    to push it) shows the calls it was heard in. The floor is a map with two directions, drawn on
//    it: WEST = heard FIRST in a call, EAST = SECOND; NORTH = calls that end in "!", SOUTH = "?". The
//    player pushes every cry to the spot its calls give it, so cries heard in the same calls (KO and
//    MI) end up together: position = meaning, in two dimensions. There is no per-block feedback (no
//    colours, no count): 4^9 placements, one right, so the only way through is to read the calls.
//    ZE was heard ONCE ("ZE RA !") and is on no board. Facing ZE shows what the hall guesses it fits
//    from whoever sits beside it (among MO and RI: "KU ZE ?, TA ZE ?", which contradicts the one call
//    it was heard in). Placed from that one example among KO and MI, it inherits "ZE TU !", a call
//    nobody has heard: the generalisation argument of the 2003 paper. The gate opens when all nine
//    are placed. Then the floor's lines show the clusters, and the hall says that in a real model
//    nobody labels the directions: training nudges every spot. Solution: embeddings.test.ts plays
//    paloalto.py HALL_SOLUTION (the autopilot's).
//  Room 2 THE HIDDEN LAYER (gym3_hidden) - a HIDDEN LAYER of two neurons.
//    Letters sit on a map on the floor (vowels west, consonants in the middle, the dot east). The
//    TRAIN cards: after a consonant comes a vowel (BAT, HOT, PUT); after a vowel or the dot, a
//    consonant. Two neuron plinths: each neuron IS a line across the map, drawn on the floor as a
//    dashed line with arrow ticks on the side where it fires. Standing at a plinth and pressing A
//    takes direct control: LEFT/RIGHT turn the line (its weights), UP/DOWN slide it (its bias); the
//    line, the tint and every token's tick or cross update live, and nothing covers the floor. The
//    output lamp lights where BOTH fire; the score reads TRAIN n/8. It starts lazy at 5/8 (NO to
//    everything). One neuron alone tops out at 7/8: the consonants sit BETWEEN the vowels and the
//    dot, and one straight line can't fence off a middle. Two lines facing each other reach 8/8.
//  Room 3 TRAIN / DEV / TEST (gym3_wings + gym3_train + gym3_dev) - SPLITS, OVERFITTING, CHOOSING.
//    Two knobs: CAPACITY (SMALL: no neurons; MEDIUM: room 2's two neurons; HUGE: a neuron for every
//    training name) and STUDY time (SHORT, LONG). The study desk (TRAIN wing) trains the current
//    setting on twelve names and scores it on them; the exam desk (DEV wing) scores it on ten it never
//    saw. The results board keeps all six. They fail for different reasons the player reads from the
//    two numbers: SMALL 54/47 either way (too small: both low), MEDIUM SHORT 70/67 (not finished: both
//    low), HUGE LONG 100/53 (memorised: far apart). Two pass DEV (70): MEDIUM LONG 86/90 and HUGE
//    SHORT 97/73 (stopped early). The TEST doors open only when the player commits ONE model there,
//    deliberately ("your one honest look"); a model that failed DEV is refused, a weaker pass gets a
//    "your board says X did better" warning. The side door: peeking at the TEST envelopes is possible;
//    the four names you saw stop counting, so the honest score is on half a test, with a star.
//  THE THEFT (gym3_test, gym3_stacks) - SAFETY_ARC Palo Alto: Team Overfit (Scorewell Labs staff,
//    sincere: "launch is Friday") empty the TEST wing as the player walks in, following step fourteen of
//    the launch-readiness plan Proxy drafted (taped to the boxes in the stacks). The chase into the
//    closed stacks: Pia, Rex, Admin Quota at the loading dock. The original goes up the pneumatic tube; the player wins back a COPY.
//    Bengio scores the committed model on it: the one honest TEST score left (MEDIUM LONG: 91%),
//    quietly worried. Outside, the town's board shows Proxy at 100% (paloalto.ts boardReveal).
//  Leader Bengio - arena rule `context_window`: his team reads your last three moves by KIND
//    (physical / special / status) and braces for a kind that fills two of them (x3/4; all three:
//    x2/3; a braced status move fizzles; an attack of another kind catches it off guard: x4/3). A
//    context of three (the lecture's block size), read as embeddings: switching to a different move
//    of the SAME kind does not fool it. Every trainer in the gym uses the same rule.
//  Notebook BUILD p.3 "Words as places" and the badge; EMBED is taught on the archive crates outside.
//
// Flags: FLAGS.md (Palo Alto + Embedding Gym). Room state lives in flags (rooms 2-3) and in the
// puzzle kit's saved block positions (room 1), so save/Continue mid-room resumes exactly.

import type Phaser from 'phaser'
import { PxText, measure } from '../ui/text'
import { DEPTH, FONT } from '../config'
import { controls } from '../controls'
import { params } from '../params'
import { def, line, say, walkTo, type S } from './util'
import { readBattle, reaction } from './caltrain'
import { embedLesson } from './paloalto'
import {
  AT_MAX, AT_MIN, CALLS, CAPACITIES, CAPACITY_LABEL, CAPACITY_NEURONS, CRIES, DEV, DEV_BAR, DIR_NAMES, EMBED_MAP, HALL_FIELD,
  LAYER_CARDS, LAYER_START, NEW_CALL, NEW_CRY, NEXT_EXAMPLE, NEXT_IS_VOWEL, PEEKED, QUARTER_TAG, SETTINGS, STUDIES, STUDY_LABEL, TEST, TRAIN,
  callsOf, checkHall, fires, layerScore, neuronLine, oftenSeen, output, parseSetting, recited, score, settingKey, settingLabel, trace, verdict,
  type Capacity, type Cell, type Neuron, type Quarter, type Setting, type Study,
} from './embeddings'
import { leaderRematch } from './postgame'

const GUIDE = 'Gym Guide'
const BENGIO = 'Bengio'
const QUOTA = 'Admin Quota'
export const GYM3_FLAGS = { r1: 'gym3_r1', r2: 'gym3_r2', r3: 'gym3_r3', theftSeen: 'gym3_theft_seen', theft: 'gym3_theft_done', honest: 'gym3_honest', peeked: 'gym3_peeked', lost: 'gym3_bengio_lost' } as const

// ============================================================================ drawing layer (as gym2.ts)
type Thing = { destroy(): void }
interface HudSpec { lines: Array<{ t: string; c?: number }>; avoid?: Array<[number, number, number, number]> }
interface Layer { map: string; groups: Map<string, Thing[]>; tick?: () => void; hud?: () => HudSpec | null; hudSig?: string }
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
      if (!layer) return
      layer.tick?.()
      if (layer.hud) refreshHud(s)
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

/** HUD panel with dialog-font lines at screen (x, y). */
function hudPanel(s: S, name: string, lines: Array<{ t: string; c?: number }>, x: number, y: number): void {
  const g = group(s, name)
  if (!lines.length) return
  const sc = uiScene(s)
  const w = Math.max(...lines.map((l) => measure(sc, FONT.dialog, l.t))) + 10
  const gr = gfx(s, g, { hud: true })
  gr.fillStyle(0x20222e, 0.88)
  gr.fillRect(x, y, w, lines.length * 13 + 5)
  gr.fillStyle(0x6880b8)
  gr.fillRect(x, y + lines.length * 13 + 4, w, 1)
  lines.forEach((l, i) => wtext(s, g, x + 5, y + 3 + i * 13, l.t, { font: FONT.dialog, color: l.c ?? 0xfcfaf0, hud: true, shadow: 0x20222e }))
}
/** A fixed-corner panel (the trace of a training run; nothing else is on screen then). */
function hudLines(s: S, name: string, lines: Array<{ t: string; c?: number }>, at: 'top-right' | 'top-left' | 'bottom-left' = 'top-right'): void {
  const sc = uiScene(s)
  const w = lines.length ? Math.max(...lines.map((l) => measure(sc, FONT.dialog, l.t))) + 10 : 0
  const h = lines.length * 13 + 5
  hudPanel(s, name, lines, at === 'top-right' ? 240 - 4 - w : 4, at === 'bottom-left' ? 160 - 4 - h : 4)
}

/**
 * The room's live HUD (A-1): `fn` says what to show; the panel goes to whichever screen corner covers
 * none of the room's puzzle (`avoid`: tile rects) and not the player, re-placed as the camera moves,
 * and hidden while a dialogue or menu is open.
 */
function liveHud(s: S, fn: () => HudSpec | null): void {
  const L = getLayer(s)
  L.hud = fn
  L.hudSig = undefined
  refreshHud(s)
}
function refreshHud(s: S): void {
  const L = layer
  if (!L?.hud) return
  const ui = uiScene(s) as unknown as { stack?: { size: number } }
  const spec = (ui.stack?.size ?? 0) > 0 ? null : L.hud()
  if (!spec || !spec.lines.length) {
    if (L.hudSig !== '') { L.hudSig = ''; group(s, 'hud') }
    return
  }
  const sc = uiScene(s)
  const w = Math.max(...spec.lines.map((l) => measure(sc, FONT.dialog, l.t))) + 10
  const h = spec.lines.length * 13 + 5
  const view = ow(s).cameras.main.worldView
  const p = s.pos('player')
  const rects = [...(spec.avoid ?? []), ...(p ? [[p.x, p.y - 1, 1, 2] as [number, number, number, number]] : [])]
    .map(([x, y, rw, rh]) => [x * 16 - view.x, y * 16 - view.y, rw * 16, rh * 16])
  const spots: Array<[number, number]> = [[4, 160 - 4 - h], [240 - 4 - w, 160 - 4 - h], [4, 4], [240 - 4 - w, 4]]
  let best = spots[0]
  let bestCost = Infinity
  for (const [x, y] of spots) {
    let cost = 0
    for (const [rx, ry, rw, rh] of rects) cost += Math.max(0, Math.min(x + w, rx + rw) - Math.max(x, rx)) * Math.max(0, Math.min(y + h, ry + rh) - Math.max(y, ry))
    if (cost < bestCost) { bestCost = cost; best = [x, y] }
    if (!cost) break
  }
  const sig = JSON.stringify(spec.lines) + best.join(',')
  if (sig === L.hudSig) return
  L.hudSig = sig
  hudPanel(s, 'hud', spec.lines, best[0], best[1])
}

const GREEN = 0x58c860
const RED = 0xf05048
const GOLD = 0xf8d838
const CYAN = 0x58d0e8
const GREY = 0x9098b0
const CHALK = 0xe8f0e0
const ROSE = 0xf0a0c0

/** Wipe a 3x2 chalkboard stamp whose left column is tile `tx` and chalk `lines` on it (mini font, 42px wide). */
function chalk(s: S, name: string, tx: number, lines: Array<{ t: string; c?: number }>): void {
  const g = group(s, name)
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x = tx * 16 + 3
  gr.fillStyle(0x2c5a3c)
  gr.fillRect(x, 3, 42, 24)
  lines.slice(0, 4).forEach((l, i) => {
    if (import.meta.env?.DEV && measure(ow(s), FONT.mini, l.t) > 40) console.warn(`gym3 chalk line too wide: ${l.t}`)
    wtext(s, g, x + 2, 4 + i * 6, l.t, { color: l.c ?? CHALK, depth: DEPTH.shadow - 1 })
  })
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
  if (s.flag('gym3_guide')) return line(s, GUIDE, 'Upstairs: cries get places, neurons draw lines,\fand the TRAIN, DEV and TEST wings keep everybody honest.')
  s.setFlag('gym3_guide')
  await line(s, GUIDE, 'Welcome to the Embedding Gym! The blue dome!',
    'See the statues? Gold ones together, cyan ones together, rose ones together.\fNobody told them where to stand. They just belong there.',
    'Upstairs you’ll give cries their places, tune two neurons, and then...\fthe wings. TRAIN, DEV and TEST. The TEST wing opens once.')
  if (!s.flag('gym3_guide_gift')) {
    s.setFlag('gym3_guide_gift')
    await line(s, GUIDE, 'Here. It’s a long gym. Bring snacks.')
    await s.giveItem('big_patch', 1)
  }
})
def('gym3.scoreboard', (s) => say(s, s.flag(GYM3_FLAGS.theft) ? 'The scoreboard: TEST SET: CHECKED OUT.\fThe return date is blank.' : 'The scoreboard: CHALLENGERS TODAY: 1.\nTEST WING: SEALED.'))
def('gym3.hall_board', (s) => say(s, 'A chalkboard: a cloud of dots, three tight clumps.', 'Underneath: “You shall know a word by the company it keeps.”\f(Firth, 1957.)'))
def('gym3.statues_gold', (s) => say(s, 'Gold statues: a bird and a fox.', 'Different animals. Same family of stone. They stand together.'))
def('gym3.statues_cyan', (s) => say(s, 'Cyan statues: a robot and a sprout.', 'A sign: “Things that grow.” The robot seems pleased to be included.'))
def('gym3.statues_rose', (s) => say(s, 'Rose statues: a serpent and a fish.', 'Things that swim, the plaque says. The serpent is debating it.'))
def('gym3.trophy', (s) => say(s, 'A trophy: BEST HELD-OUT SCORE.', 'Engraved below: “Measured once. Honestly.”'))

// ============================================================================ room 1: the embedding hall
interface PuzzleEnt { x: number; y: number; img?: { x: number; y: number; depth: number; visible: boolean } }
function ents(s: S): ((id: string) => PuzzleEnt | undefined) {
  const pz = (ow(s) as unknown as { puzzle?: { ent(id: string): PuzzleEnt | undefined } }).puzzle
  return (id: string) => pz?.ent(id)
}
function hallPositions(s: S): Record<string, Cell> {
  const e = ents(s)
  const out: Record<string, Cell> = {}
  for (const t of CRIES) {
    const b = e('cry_' + t)
    if (b) out[t] = { x: b.x, y: b.y }
  }
  return out
}
const F = HALL_FIELD
const QUARTER_COLOR: Record<Quarter, number> = { NW: GOLD, NE: GOLD, SW: CYAN, SE: CYAN }

/** The floor map: the field, the cross between the four neighbourhoods and what each direction means. */
function drawField(s: S): void {
  const g = group(s, 'field')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 6 })
  const X0 = F.x0 * 16, Y0 = F.y0 * 16, X1 = (F.x1 + 1) * 16, Y1 = (F.y1 + 1) * 16
  const MX = F.eastFrom * 16, MY = F.southFrom * 16
  // the four neighbourhoods, faintly tinted: "!" calls warm, "?" calls cool
  gr.fillStyle(0xf8d838, 0.07)
  gr.fillRect(X0, Y0, X1 - X0, MY - Y0)
  gr.fillStyle(0x58d0e8, 0.07)
  gr.fillRect(X0, MY, X1 - X0, Y1 - MY)
  gr.lineStyle(1, 0x6880b8, 0.8)
  gr.strokeRect(X0 + 0.5, Y0 + 0.5, X1 - X0 - 1, Y1 - Y0 - 1)
  // the cross: dashed
  gr.fillStyle(0xb8c8f0, 0.9)
  for (let y = Y0; y < Y1; y += 4) gr.fillRect(MX - 1, y, 2, 2)
  for (let x = X0; x < X1; x += 4) gr.fillRect(x, MY - 1, 2, 2)
  // the tags in each neighbourhood's outer corner
  const tag = (q: Quarter, x: number, y: number) => {
    gr.fillStyle(0x20222e, 0.85)
    gr.fillRect(x - 1, y - 1, 24, 7)
    wtext(s, g, x, y, QUARTER_TAG[q], { color: QUARTER_COLOR[q], depth: DEPTH.shadow - 5 })
  }
  tag('NW', X0 + 2, Y0 + 2)
  tag('NE', X1 - 24, Y0 + 2)
  tag('SW', X0 + 2, Y1 - 7)
  tag('SE', X1 - 24, Y1 - 7)
  // the two directions, above the map (row 2) and down its west side (column 1)
  wtext(s, g, (X0 + MX) / 2, Y0 - 9, 'HEARD FIRST', { color: CHALK, center: true, depth: DEPTH.shadow - 5, shadow: 0x20222e })
  wtext(s, g, (MX + X1) / 2, Y0 - 9, 'HEARD SECOND', { color: CHALK, center: true, depth: DEPTH.shadow - 5, shadow: 0x20222e })
  wtext(s, g, X0 - 9, (Y0 + MY) / 2 - 8, '!', { color: GOLD, depth: DEPTH.shadow - 5, shadow: 0x20222e })
  wtext(s, g, X0 - 9, (MY + Y1) / 2 - 8, '?', { color: CYAN, depth: DEPTH.shadow - 5, shadow: 0x20222e })
}

/** Cream plates with each cry in the dialog font, following the blocks as they slide (A-3). */
function drawCryLabels(s: S): void {
  const g = group(s, 'labels')
  const sc = ow(s)
  const items = CRIES.map((c) => {
    const plate = sc.add.graphics()
    const t = new PxText(sc, 0, 0, c, { font: FONT.dialog, color: 0x283048, shadow: 'none' })
    g.push(plate, t)
    plate.fillStyle(c === NEW_CRY ? 0xfff0a8 : 0xfcf4dc)
    plate.fillRect(0, 0, 14, 12)
    plate.fillStyle(0x806040)
    plate.fillRect(0, 12, 14, 1)
    if (c === NEW_CRY) { plate.fillStyle(GOLD); plate.fillRect(11, 0, 3, 3) }
    return { c, plate, t, w: measure(sc, FONT.dialog, c) }
  })
  getLayer(s).tick = () => {
    const e = ents(s) // the puzzle can be rebuilt after the room's scripts run: look it up every frame
    for (const it of items) {
      const img = e('cry_' + it.c)?.img
      if (!img) continue
      const top = img.y - 20
      it.plate.setPosition(img.x + 1, top + 1).setDepth(img.depth + 0.2).setVisible(img.visible)
      it.t.setPosition(img.x + 8 - Math.ceil(it.w / 2), top + 1).setDepth(img.depth + 0.3).setVisible(img.visible)
    }
  }
  getLayer(s).tick!()
}

/** The cry block the player faces (adjacent), if any. */
function facedCry(s: S): string | null {
  const p = s.pos('player')
  if (!p) return null
  const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing as 'up'] ?? [0, 0]
  const pos = hallPositions(s)
  return CRIES.find((c) => pos[c] && pos[c].x === p.x + d[0] && pos[c].y === p.y + d[1]) ?? null
}
function hallHud(s: S): HudSpec | null {
  if (s.flag(GYM3_FLAGS.r1)) return null
  const c = facedCry(s)
  if (!c) return null
  const avoid: HudSpec['avoid'] = [[F.x0, F.y0 - 1, F.x1 - F.x0 + 1, F.y1 - F.y0 + 2], [2, 0, 9, 2]]
  if (c !== NEW_CRY) return { lines: [{ t: `${c}: heard in ${callsOf(c).join(',  ')}`, c: CHALK }], avoid }
  const h = checkHall(hallPositions(s))
  const lines = [{ t: `ZE: NEW. Heard only once: ${NEW_CALL}`, c: GOLD }]
  if (h.newMates.length && h.newGuess.length) lines.push({ t: `Beside ${h.newMates.join(', ')}, it would fit: ${h.newGuess.slice(0, 2).join(', ')}`, c: CHALK })
  return { lines, avoid }
}

function embedBoards(s: S): void {
  const bang = CALLS.filter((c) => c.endsWith('!'))
  const ask = CALLS.filter((c) => c.endsWith('?'))
  chalk(s, 'board1', 2, bang.map((t) => ({ t, c: 0xf8e8a0 })))
  chalk(s, 'board2', 8, ask.map((t) => ({ t, c: 0xa8e0f0 })))
}
def('gym3.early_embed', (s) => {
  embedBoards(s)
  drawField(s)
  drawCryLabels(s)
})
def('gym3.enter_embed', async (s) => {
  embedBoards(s)
  drawField(s)
  drawCryLabels(s)
  if (s.flag(GYM3_FLAGS.r1)) drawClusters(s, checkHall(hallPositions(s)))
  liveHud(s, () => hallHud(s))
  onEvent(s, 'embed', ['block', 'reset'], 'gym3.hall_check')
  await unstick(s)
  if (!s.flag('gym3_r1_intro2') && !s.flag(GYM3_FLAGS.r1)) {
    s.setFlag('gym3_r1_intro2')
    await say(s, 'Nine blocks, each with a LLMMON cry on it. KO. MI. RA. ZE...\fNobody here knows what the cries mean.',
      'The boards on the wall list every call the hall has heard,\fthree tokens each: “KO RA !”. Face a block to read its calls.',
      'The floor is a map. WEST: cries heard FIRST in a call.\fEAST: heard SECOND. NORTH: calls ending “!”. SOUTH: “?”.',
      'Push each cry to the spot its calls give it.\fDon’t trust the letters. Trust the company.')
  }
})

def('gym3.hall_check', async (s) => {
  if (s.state.map !== 'gym3_embed' || s.flag(GYM3_FLAGS.r1)) return
  const h = checkHall(hallPositions(s))
  if (h.solved) return hallSolved(s, h)
  if (h.basePlaced && !s.flag('gym3_r1_base')) {
    s.setFlag('gym3_r1_base')
    s.sfx('stat_up')
    await say(s, 'The hall hums. Eight cries, eight spots that fit their calls.',
      'KO sits with MI: they were heard in the same calls.\fSo did RA with TU, KU with TA, MO with RI.',
      `That leaves ZE. It was heard only once, this morning:\f${NEW_CALL}`)
  }
  if (h.basePlaced && !h.newFits && h.newMates.length && !s.flag('gym3_r1_zewrong')) {
    s.setFlag('gym3_r1_zewrong')
    s.sfx('bump')
    await say(s, `ZE sits beside ${h.newMates.join(' and ')}. So the hall guesses\fZE fits where they fit: ${h.newGuess.join(', ')}.`,
      `But the one time ZE was heard, it came ${callsOf(NEW_CRY)[0].startsWith(NEW_CRY) ? 'FIRST' : 'SECOND'},\fin a call that ends “${NEW_CALL.slice(-1)}”: ${NEW_CALL}.`,
      'Its neighbours are the wrong company.')
  }
})

/** Each neighbourhood's cries ringed together: the clusters the calls made. */
function drawClusters(s: S, h: ReturnType<typeof checkHall>): void {
  const pos = hallPositions(s)
  const g = group(s, 'clusters')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 3 })
  for (const q of ['NW', 'NE', 'SW', 'SE'] as Quarter[]) {
    const cs = CRIES.filter((c) => h.quarter[c] === q && pos[c])
    if (!cs.length) continue
    const x0 = Math.min(...cs.map((c) => pos[c].x)) * 16 - 3
    const y0 = Math.min(...cs.map((c) => pos[c].y)) * 16 - 7
    const x1 = (Math.max(...cs.map((c) => pos[c].x)) + 1) * 16 + 3
    const y1 = (Math.max(...cs.map((c) => pos[c].y)) + 1) * 16 + 3
    gr.lineStyle(2, QUARTER_COLOR[q], 0.9)
    gr.strokeRoundedRect(x0, y0, x1 - x0, y1 - y0, 4)
  }
}

async function hallSolved(s: S, h: ReturnType<typeof checkHall>): Promise<void> {
  s.setFlag(GYM3_FLAGS.r1)
  s.puzzle.setVar('gate_open', true)
  s.sfx('gate_open')
  drawClusters(s, h)
  await s.flash(0xfff4c0, 160)
  await say(s, `ZE sits with ${h.newMates.join(' and ')}. They were heard before RA and TU,\fso the hall guesses ZE fits there too: ${h.newGuess.join(', ')}.`,
    'Nobody has ever heard that call. Its neighbours taught it.\fThe gate opens!',
    'Every spot on this floor means something: which slot, which kind of call.\fCries with the same company ended up in the same spot.',
    'Here the floor is labelled, to help. In a real model nobody labels anything.\fTraining nudges every spot a little, each step, until like sits with like.')
}

def('gym3.slot_board', (s) => say(s, 'CALLS HEARD IN THE HALL, ENDING “!”', CALLS.filter((c) => c.endsWith('!')).join('\n'),
  'Each call: a cry heard FIRST, a cry heard SECOND,\fthen how it ends.'))
def('gym3.slot_board2', (s) => say(s, 'CALLS HEARD IN THE HALL, ENDING “?”', CALLS.filter((c) => c.endsWith('?')).join('\n'),
  `On a scrap of paper: ${NEW_CALL}\nHeard once, this morning. A new cry.`))
def('gym3.embed_plaque', (s) => say(s, 'THE EMBEDDING HALL', 'WEST: heard first. EAST: heard second.\nNORTH: calls ending “!”. SOUTH: “?”.',
  'A cry’s spot is the company it keeps.\fThe red pad in the corner puts every block back.'))
def('gym3.kira', (s) => gymTrainer(s, 'gym3_a', 'Student Kira',
  ['My whole team sits in one corner of the map. Same kind of moves.', 'Bengio’s rule: three of your moves in a window. Two of a kind, and we brace!'],
  (r) => [r && r.braced > 1 ? `We braced for your moves ${r.braced} times. You kept using one kind!` : 'You kept changing kinds. We never got a pair to brace for.',
    'Same idea as the cries: things that keep the same company sit together.']))

// ============================================================================ room 2: the hidden layer
const MAP_OX = 8 // tile of map cell (0, 0): token cell (cx, cy) sits at tile (MAP_OX + cx, MAP_OY + cy)
const MAP_OY = 6
const MAP_CELLS: Cell[] = []
for (let y = -1; y <= 1; y++) for (let x = -4; x <= 4; x++) MAP_CELLS.push({ x, y })
const PLINTH_X = [2, 14] as const
const PLINTH_Y = 9

function neuron(s: S, i: number): Neuron {
  const v = String(s.getFlag(`gym3_n${i + 1}`) ?? '')
  const m = /^(-?\d+),(-?\d+)$/.exec(v)
  return m ? { dir: Number(m[1]), at: Number(m[2]) } : { ...LAYER_START[i] }
}
const setNeuron = (s: S, i: number, n: Neuron) => s.setFlag(`gym3_n${i + 1}`, `${((n.dir % 8) + 8) % 8},${n.at}`)
const neurons = (s: S): Neuron[] => [neuron(s, 0), neuron(s, 1)]
let tuning: number | null = null

/** A neuron's line on the floor: dashed, with arrow ticks on the side where it fires (T-2). */
function drawNeuronLine(gr: Phaser.GameObjects.Graphics, n: Neuron, col: number): boolean {
  const L = neuronLine(n, 0.5)
  if (!L) return false
  const px = (c: Cell) => ({ x: (MAP_OX + c.x) * 16 + 8, y: (MAP_OY + c.y) * 16 + 8 })
  const a = px(L.a)
  const b = px(L.b)
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const ux = (b.x - a.x) / len
  const uy = (b.y - a.y) / len
  // a dark under-stroke so it reads on the starfield, then the dashes
  for (const [w, c, al] of [[3, 0x101420, 0.8], [1, col, 1]] as const) {
    gr.lineStyle(w, c, al)
    for (let t = 0; t < len; t += 7) {
      const e = Math.min(len, t + 4)
      gr.lineBetween(a.x + ux * t, a.y + uy * t, a.x + ux * e, a.y + uy * e)
    }
  }
  // arrow ticks: from the line towards the firing side
  gr.lineStyle(1, col, 1)
  gr.fillStyle(col)
  for (let t = 6; t < len - 3; t += 14) {
    const x = a.x + ux * t
    const y = a.y + uy * t
    const tx = x + L.nx * 5
    const ty = y + L.ny * 5
    gr.lineBetween(x, y, tx, ty)
    gr.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, 2, 2)
  }
  return true
}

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
    if (f1) { gr.fillStyle(GOLD, 0.4); gr.fillRect(px + 1, py + 1, 14, 7) }
    if (f2) { gr.fillStyle(CYAN, 0.4); gr.fillRect(px + 1, py + 8, 14, 7) }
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
    if (!right) wtext(s, g, px + 13, py + 10, 'X', { color: RED, depth: DEPTH.shadow - 2 })
  }
  // the two neurons' lines on the floor and their arrows on the plinths
  const lineG = gfx(s, g, { depth: DEPTH.shadow - 1 })
  ns.forEach((n, i) => {
    const col = i ? CYAN : GOLD
    const onMap = drawNeuronLine(lineG, n, col)
    const d = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][n.dir]
    const cx = PLINTH_X[i] * 16 + 8
    const cy = (PLINTH_Y - 1) * 16 + 6
    gr.lineStyle(2, col, 1)
    gr.lineBetween(cx - d[0] * 5, cy - d[1] * 5, cx + d[0] * 5, cy + d[1] * 5)
    gr.fillStyle(col)
    gr.fillRect(cx + d[0] * 5 - 1, cy + d[1] * 5 - 1, 3, 3)
    if (tuning === i) { gr.lineStyle(1, 0xfcfaf0, 1); gr.strokeRect(cx - 8.5, cy - 8.5, 17, 17) }
    const all = !onMap && fires(n, EMBED_MAP.A)
    wtext(s, g, cx, cy - 15, onMap ? `N${i + 1}` : all ? `N${i + 1}: ALL ON` : `N${i + 1}: ALL OFF`, { color: col, center: true, depth: DEPTH.shadow - 2, shadow: 0x20222e })
  })
  // the score, on the whiteboard
  const sc = layerScore(ns)
  wtext(s, g, 8 * 16 + 16, 6, 'TRAIN', { color: 0x283048, center: true, depth: DEPTH.shadow - 1 })
  wtext(s, g, 8 * 16 + 16, 13, `${sc}/${LAYER_CARDS}`, { color: sc === LAYER_CARDS ? 0x208030 : 0xb03028, center: true, depth: DEPTH.shadow - 1 })
  if (solved) group(s, 'hud')
  return sc
}

/** Which token tile the player stands on (room 2), if any. */
function tokenUnder(s: S): string | null {
  const p = s.pos('player')
  if (!p) return null
  return Object.keys(EMBED_MAP).find((t) => MAP_OX + EMBED_MAP[t].x === p.x && MAP_OY + EMBED_MAP[t].y === p.y) ?? null
}
function layerHud(s: S): HudSpec | null {
  if (s.flag(GYM3_FLAGS.r2)) return null
  const ns = neurons(s)
  const sc = layerScore(ns)
  const avoid: HudSpec['avoid'] = [[MAP_OX - 4, MAP_OY - 2, 9, 4], [PLINTH_X[0], PLINTH_Y - 2, 1, 3], [8, PLINTH_Y - 1, 1, 2], [PLINTH_X[1], PLINTH_Y - 2, 1, 3], [11, 9, 1, 2]]
  if (tuning !== null) {
    return { lines: [
      { t: `N${tuning + 1}: fires ${DIR_NAMES[ns[tuning].dir]} of its line.  TRAIN ${sc}/${LAYER_CARDS}`, c: sc === LAYER_CARDS ? GREEN : GOLD },
      { t: 'LEFT/RIGHT: turn.  UP/DOWN: slide.  A: done.', c: CHALK },
    ], avoid }
  }
  const t = tokenUnder(s)
  if (t) {
    const lit = output(ns, EMBED_MAP[t])
    const want = NEXT_IS_VOWEL[t]
    return { lines: [
      { t: `${t === '.' ? 'The dot' : t}: as in ${NEXT_EXAMPLE[t]}. Next: ${want ? 'a vowel' : 'not a vowel'}.`, c: GOLD },
      { t: `Lamp here: ${lit ? 'ON' : 'OFF'}.  ${lit === want ? 'Right.' : 'WRONG.'}`, c: lit === want ? GREEN : RED },
    ], avoid }
  }
  return { lines: [{ t: `TRAIN cards right: ${sc} of ${LAYER_CARDS}.  Lamp: N1 AND N2.`, c: sc === LAYER_CARDS ? GREEN : CHALK }], avoid }
}

def('gym3.early_hidden', (s) => {
  chalk(s, 'board', 2, [{ t: 'VOWEL NEXT?' }, { t: 'B H P: YES', c: GREEN }, { t: 'A O U I: NO', c: 0xf0a0a0 }, { t: 'DOT: NO', c: 0xf0a0a0 }])
  drawLayer(s)
})
def('gym3.enter_hidden', async (s) => {
  tuning = null
  s.clearFlag('gym3_tuning')
  drawLayer(s)
  liveHud(s, () => layerHud(s))
  await unstick(s)
  if (!s.flag('gym3_r2_intro') && !s.flag(GYM3_FLAGS.r2)) {
    s.setFlag('gym3_r2_intro')
    await say(s, 'Letters get places too. Here is a map of them on the floor:\fvowels west, consonants in the middle, the dot (a word’s edge) east.',
      'Each TRAIN card asks: is the NEXT letter a vowel?\fLight the lamp on exactly those letters.',
      'Two neurons. Each one is a line on the floor, and fires on the side\fits arrows point to. Stand at a plinth and press A to move one.',
      '(A real model reads the last few letters’ spots side by side.\fThis floor reads one, to keep the lines easy to see.)')
  }
})

/** Direct control of one neuron: LEFT/RIGHT turn its line, UP/DOWN slide it, A or B to finish. */
async function tuneNeuron(s: S, i: number): Promise<void> {
  if (s.flag(GYM3_FLAGS.r2)) return say(s, `N${i + 1}’s line is set. The lamp is right on all eight cards.`)
  tuning = i
  s.setFlag('gym3_tuning', i + 1)
  drawLayer(s)
  const sc = ow(s)
  await new Promise<void>((resolve) => {
    let frames = 0
    const finish = () => {
      sc.events.off('update', fn)
      controls.consume('A', 'B')
      resolve()
    }
    const fn = () => {
      frames++
      if (s.state.map !== 'gym3_hidden') return finish()
      controls.each(() => {
        if (tuning === null || frames < 3) return
        const n = neuron(s, i)
        let k = -1
        if (controls.repeat('right', 16, 8)) k = 0
        else if (controls.repeat('left', 16, 8)) k = 1
        else if (controls.repeat('up', 16, 8)) k = 2
        else if (controls.repeat('down', 16, 8)) k = 3
        else if (controls.justPressed('A') || controls.justPressed('B')) { tuning = null; return }
        if (k < 0) return
        if (k === 0) n.dir = (n.dir + 1) % 8
        if (k === 1) n.dir = (n.dir + 7) % 8
        if (k === 2) n.at = Math.min(AT_MAX, n.at + 1)
        if (k === 3) n.at = Math.max(AT_MIN, n.at - 1)
        setNeuron(s, i, n)
        s.sfx(k < 2 ? 'switch_on' : 'select')
        if (drawLayer(s) === LAYER_CARDS) tuning = null
      })
      if (tuning === null) finish()
    }
    sc.events.on('update', fn)
  })
  tuning = null
  s.clearFlag('gym3_tuning')
  await layerCheck(s)
}

async function layerCheck(s: S): Promise<void> {
  const sc = drawLayer(s)
  if (s.flag(GYM3_FLAGS.r2)) return
  if (sc === LAYER_CARDS) {
    s.setFlag(GYM3_FLAGS.r2)
    s.puzzle.setVar('gate_open', true)
    s.sfx('gate_open')
    drawLayer(s)
    await s.flash(0xfff4c0, 160)
    await say(s, '8 of 8. The gate opens!', 'Each neuron drew one line, facing the other.\fTogether they fenced off the middle: B, H and P, where a vowel comes next.',
      'One line splits the floor in two. Two lines, ANDed by the lamp,\fcan close in on a middle. That’s what a hidden layer buys you.')
    return
  }
  if (sc === LAYER_CARDS - 1 && !s.flag('gym3_r2_seven')) {
    s.setFlag('gym3_r2_seven')
    await say(s, `${sc} of ${LAYER_CARDS}. So close.`, 'Look where the consonants sit: between the vowels and the dot.\fCan ONE straight line fence off a middle?')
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
def('gym3.token_card', () => {}) // the card is the live HUD now (layerHud); the floor triggers stay for old maps
def('gym3.omar', (s) => gymTrainer(s, 'gym3_b', 'TA Omar',
  ['I grade the TRAIN cards. And I battle. Mostly I battle.', 'My team reads your last three moves. Two of a kind? Braced.'],
  () => ['One neuron is one line. A middle needs two.', 'That’s why it’s called a hidden LAYER. Plural neurons. Very plural.']))

// ============================================================================ room 3: TRAIN / DEV / TEST
const getCap = (s: S): Capacity => (CAPACITIES as string[]).includes(String(s.getFlag('gym3_cap'))) ? (s.getFlag('gym3_cap') as Capacity) : 'small'
const getStudy = (s: S): Study => (STUDIES as string[]).includes(String(s.getFlag('gym3_study'))) ? (s.getFlag('gym3_study') as Study) : 'short'
const knobs = (s: S): Setting => ({ cap: getCap(s), study: getStudy(s) })
const trained = (s: S): Setting | null => {
  const m = /:/.test(String(s.getFlag('gym3_trained') ?? '')) ? parseSetting(s.getFlag('gym3_trained')) : null
  return m
}
const resKey = (m: Setting, set: 'train' | 'dev') => `gym3_${set}_${m.cap}_${m.study}`
const result = (s: S, m: Setting, set: 'train' | 'dev'): number | null => {
  const v = s.getFlag(resKey(m, set))
  return v === undefined || v === null || v === '' ? null : Number(v)
}
const chosen = (s: S): Setting | null => parseSetting(s.getFlag('gym3_chosen'))
const same = (a: Setting | null, b: Setting | null) => !!a && !!b && a.cap === b.cap && a.study === b.study

function drawResults(s: S): void {
  const short = (v: number | null) => (v === null ? '--' : String(v).padStart(2, ' '))
  chalk(s, 'results', 5, [
    { t: 'DEV  SH LG', c: GOLD },
    ...CAPACITIES.map((c) => {
      const d = STUDIES.map((st) => result(s, { cap: c, study: st }, 'dev'))
      return { t: `${CAPACITY_LABEL[c].slice(0, 3)}  ${short(d[0])} ${short(d[1])}`, c: d.some((v) => v !== null && v >= DEV_BAR) ? 0x98e088 : CHALK }
    }),
  ])
}
const DIAL_AT: Record<'cap' | 'study', number> = { cap: 7, study: 12 }
function drawDials(s: S): void {
  const g = group(s, 'dial')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const k = knobs(s)
  const dial = (tx: number, n: number, i: number, col: number, label: string, title: string) => {
    const cx = tx * 16 + 8
    const cy = 6 * 16 + 2
    gr.fillStyle(0x20222e, 0.9)
    gr.fillRect(cx - 12, cy - 12, 24, 12)
    for (let j = 0; j < n; j++) {
      const a = -Math.PI + (Math.PI * (j + 1)) / (n + 1)
      gr.fillStyle(j === i ? col : 0x606880)
      gr.fillRect(Math.round(cx + Math.cos(a) * 9) - 1, Math.round(cy - 1 + Math.sin(a) * 9) - 1, 2, 2)
    }
    const a = -Math.PI + (Math.PI * (i + 1)) / (n + 1)
    gr.lineStyle(1, 0xfcfaf0, 1)
    gr.lineBetween(cx, cy - 1, cx + Math.cos(a) * 8, cy - 1 + Math.sin(a) * 8)
    wtext(s, g, cx, cy - 28, title, { color: GREY, center: true, depth: DEPTH.shadow - 1, shadow: 0x20222e })
    wtext(s, g, cx, cy - 20, label, { color: col, center: true, depth: DEPTH.shadow - 1, shadow: 0x20222e })
  }
  const capCol: Record<Capacity, number> = { small: 0x78a8f0, medium: GREEN, huge: 0xf06048 }
  dial(DIAL_AT.cap, CAPACITIES.length, CAPACITIES.indexOf(k.cap), capCol[k.cap], CAPACITY_LABEL[k.cap], 'SIZE')
  dial(DIAL_AT.study, STUDIES.length, STUDIES.indexOf(k.study), k.study === 'long' ? GOLD : CYAN, STUDY_LABEL[k.study], 'STUDY')
}
function wingsHud(s: S): HudSpec | null {
  const t = trained(s)
  const c = chosen(s)
  const avoid: HudSpec['avoid'] = [[2, 0, 16, 4], [DIAL_AT.cap - 1, 4, 3, 3], [DIAL_AT.study - 1, 4, 3, 3], [1, 7, 2, 2], [17, 7, 2, 2]]
  if (s.flag(GYM3_FLAGS.r3)) return c ? { lines: [{ t: `Sent to TEST: ${settingLabel(c)}${s.flag(GYM3_FLAGS.peeked) ? '  (you peeked)' : ''}`, c: GOLD }], avoid } : null
  return { lines: [
    { t: `Knobs: ${settingLabel(knobs(s))}`, c: GOLD },
    { t: t ? `Trained: ${settingLabel(t)}.  TRAIN ${result(s, t, 'train') ?? '-'}%  DEV ${result(s, t, 'dev') ?? '-'}%` : 'Trained: nothing yet', c: CHALK },
  ], avoid }
}
def('gym3.early_wings', async (s) => {
  drawResults(s)
  drawDials(s)
  if (s.flag(GYM3_FLAGS.r3)) await s.swapStamp('wing_door_open', 9, 0)
})
def('gym3.enter_wings', async (s) => {
  drawResults(s)
  drawDials(s)
  liveHud(s, () => wingsHud(s))
  if (!s.flag('gym3_r3_intro') && !s.flag(GYM3_FLAGS.r3)) {
    s.setFlag('gym3_r3_intro')
    await say(s, 'Three doors: TRAIN, DEV and TEST. Two knobs on plinths:\fthe model’s SIZE, and how long it STUDIES.',
      'Train a model in the TRAIN wing. Examine it in the DEV wing,\fon names it never studied. The board keeps every result.',
      'A plaque on the TEST doors:', 'THEY OPEN ONCE, FOR ONE MODEL.\nCHOOSE WITH DEV. NEVER WITH TEST.')
  }
})
async function turnKnob(s: S, which: 'cap' | 'study'): Promise<void> {
  const before = knobs(s)
  const opts = which === 'cap' ? CAPACITIES.map((c) => CAPACITY_LABEL[c]) : STUDIES.map((c) => STUDY_LABEL[c])
  const now = which === 'cap' ? CAPACITY_LABEL[before.cap] : STUDY_LABEL[before.study]
  const i = await s.choice(`${which === 'cap' ? 'SIZE' : 'STUDY TIME'}: now ${now}.\nTurn it to...`, [...opts, 'LEAVE IT'], { cancelIndex: opts.length })
  if (i < 0 || i >= opts.length) return
  if (which === 'cap') s.setFlag('gym3_cap', CAPACITIES[i])
  else s.setFlag('gym3_study', STUDIES[i])
  const after = knobs(s)
  s.sfx(i ? 'switch_on' : 'switch_off')
  drawDials(s)
  if (same(before, after)) return
  if (trained(s)) s.clearFlag('gym3_trained')
  await say(s, which === 'cap' ? `${CAPACITY_LABEL[after.cap]}: ${CAPACITY_NEURONS[after.cap]}.` : after.study === 'long' ? 'LONG: it studies until it stops improving on its own names.' : 'SHORT: it stops studying early.',
    `A new setting means a new model: ${settingLabel(after)}.\fTrain it in the TRAIN wing.`)
}
def('gym3.dial', (s) => turnKnob(s, 'cap'))
def('gym3.study_dial', (s) => turnKnob(s, 'study'))
def('gym3.results_board', (s) => {
  drawResults(s)
  const rows = SETTINGS.map((m) => `${settingLabel(m)}: ${result(s, m, 'train') ?? '-'} / ${result(s, m, 'dev') ?? '-'}`)
  return say(s, 'RESULTS: TRAIN / DEV (out of 100)', rows.slice(0, 2).join('\n'), rows.slice(2, 4).join('\n'), rows.slice(4, 6).join('\n'),
    `The TEST doors take one model that reached ${DEV_BAR} on DEV.`)
})
def('gym3.wings_scoreboard', (s) => say(s, 'A timetable: TRAIN WING 12 NAMES. DEV WING 10 NAMES.', 'TEST WING: 8 NAMES. SEALED.'))

def('gym3.side_door', async (s) => {
  if (s.flag(GYM3_FLAGS.theftSeen)) return say(s, 'The side door to the TEST wing, ajar.', 'There’s nothing left to peek at.')
  await say(s, 'A side door to the TEST wing, left ajar.\fLight flickers through the crack. You could see the test questions.')
  if (s.flag(GYM3_FLAGS.peeked)) return say(s, 'You’ve already looked. You can’t un-see them.')
  if (!(await s.yesNo('Peek at the TEST questions?'))) return say(s, 'You leave the door as it is.')
  s.setFlag(GYM3_FLAGS.peeked)
  s.sfx('door')
  await say(s, `Sealed envelopes on every shelf. One lies open:\f${PEEKED.map((n) => n.toUpperCase()).join(', ')}...`,
    'And in the far aisle, somebody in a white track jacket,\fwriting very fast. They don’t look up.',
    'Those four names aren’t a test for you any more. You know them.\fWhoever scores your model will have to leave them out.')
})

// the TEST doors: committed once, deliberately, with one model (T-3)
def('gym3.test_door', async (s) => {
  const c = chosen(s)
  if (s.flag(GYM3_FLAGS.r3)) return say(s, c ? `The TEST doors stand open. You sent ${settingLabel(c)}.` : 'The TEST doors stand open.')
  await say(s, 'THE TEST DOORS\nTHEY OPEN ONCE, FOR ONE MODEL.', 'CHOOSE WITH DEV. NEVER WITH TEST.')
  const measured = SETTINGS.filter((m) => result(s, m, 'dev') !== null)
  if (!measured.length) return say(s, 'You haven’t examined a model on DEV yet.\fOpen TEST now and you’d be choosing blind.')
  const label = (m: Setting) => `${settingLabel(m)} ${result(s, m, 'train') ?? '-'}/${result(s, m, 'dev')}`
  const i = await s.choice('Which model gets the one honest look?\n(TRAIN/DEV)', [...measured.map(label), 'NOT YET'], { cancelIndex: measured.length })
  if (i < 0 || i >= measured.length) return say(s, 'You step back from the doors.')
  const m = measured[i]
  const dev = result(s, m, 'dev') ?? 0
  if (dev < DEV_BAR) {
    s.sfx('bump')
    s.setFlag('gym3_door_refused', Number(s.getFlag('gym3_door_refused') ?? 0) + 1)
    return say(s, `${settingLabel(m)} scored ${dev} on DEV. The doors don’t move.`,
      `They open for a model that reached ${DEV_BAR} on names it never studied.\fThis one didn’t. You wouldn’t want its TEST score anyway.`)
  }
  const best = measured.reduce((a, b) => ((result(s, b, 'dev') ?? 0) > (result(s, a, 'dev') ?? 0) ? b : a))
  if (!same(best, m)) {
    await say(s, `${settingLabel(m)} passed DEV with ${dev}.`, `But your board says ${settingLabel(best)} did better on DEV: ${result(s, best, 'dev')}.`)
    if (!(await s.yesNo(`Send ${settingLabel(m)} anyway?`))) return say(s, 'You step back from the doors.')
  }
  if (s.flag(GYM3_FLAGS.peeked)) await say(s, 'You already know four names behind these doors.\fThey won’t count. You can’t un-know them.')
  if (!(await s.yesNo(`This is your one honest look. No more choosing\fafter this. Open TEST for ${settingLabel(m)}?`))) return say(s, 'You step back from the doors.')
  s.setFlag('gym3_chosen', settingKey(m))
  s.setFlag(GYM3_FLAGS.r3)
  s.puzzle.setVar('test_committed', true) // re-evaluates the doors now (when: flag:gym3_r3)
  s.sfx('gate_open')
  await s.swapStamp('wing_door_open', 9, 0)
  await s.flash(0xfff4c0, 120)
  await say(s, `The TEST doors swing open, once, for ${settingLabel(m)}.`)
})

def('gym3.early_train', () => {})
def('gym3.early_dev', () => {})
def('gym3.train_cards', (s) => say(s, 'Flashcards pinned to a board: ANNA, BELLA, MILO...', 'Every one thumbed soft. Somebody knows these very well.'))
def('gym3.train_piles', (s) => say(s, 'A box of the training names, in piles.', 'A note: “Study until you stop improving. Then stop.”'))
def('gym3.dev_clock', (s) => say(s, 'An exam clock. Its face says: NOT YET.', 'A label underneath: “DEV is for checking. Check as often as you like.”'))

async function evalRun(s: S, m: Setting, names: string[], label: string): Promise<number> {
  const r = score(m, names)
  const tr = trace(m, names, 6)
  const rows: Array<{ t: string; c?: number }> = [{ t: `${label}: ${settingLabel(m)} model, vowel next?`, c: GOLD }]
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
  const m = knobs(s)
  await say(s, 'THE STUDY DESK\nTwelve names to study.', TRAIN.slice(0, 6).map((n) => n.toUpperCase()).join(' ') + '...')
  if (!(await s.yesNo(`Train a ${settingLabel(m)} model on them\nand score it on the same names?`))) return
  s.sfx('elevator_ding')
  const how = m.cap === 'small' ? 'It has no neurons. It learns one answer\nand will give it every time.'
    : m.cap === 'medium' ? (m.study === 'long' ? 'It studies until its two neurons settle:\na rule of thumb.' : 'It studies for a short while.\nIts two neurons are still moving.')
      : m.study === 'long' ? 'It reads every name, letter by letter,\nuntil it can recite all twelve.' : 'It studies for a short while.\nIt is big: it remembers fast.'
  await say(s, how)
  const pct = await evalRun(s, m, TRAIN, 'TRAIN')
  s.setFlag('gym3_trained', settingKey(m))
  s.setFlag(resKey(m, 'train'), pct)
  group(s, 'run')
  await say(s, pct === 100 ? `TRAIN: ${pct}%. Perfect. It knows every name here by heart.` : `TRAIN: ${pct}%.`,
    'The DEV wing has names it has never seen.')
})

def('gym3.exam_desk', async (s) => {
  const t = trained(s)
  await say(s, 'THE EXAM DESK\nTen names the model has never seen.', DEV.slice(0, 5).map((n) => n.toUpperCase()).join(' ') + '...')
  if (!t) return say(s, 'There’s no trained model to examine.\fSet the knobs, then train it in the TRAIN wing.')
  if (!(await s.yesNo(`Examine the ${settingLabel(t)} model on the DEV names?`))) return
  const pct = await evalRun(s, t, DEV, 'DEV')
  s.setFlag(resKey(t, 'dev'), pct)
  group(s, 'run')
  const tr = result(s, t, 'train')
  if (tr === null) return say(s, `DEV: ${pct}%. Nothing to compare it with:\fyou never scored it on its own names.`)
  const v = verdict(tr, pct)
  if (v === 'overfit') {
    const asked = DEV.find((n) => !TRAIN.some((x) => x.startsWith(n.slice(0, 2)))) ?? DEV[0]
    const r = recited(asked) ?? TRAIN[0]
    await say(s, `DEV: ${pct}%. On names it has never seen, it recites ones it remembers:\fasked about ${asked.toUpperCase()}, it answers as if it were ${r.toUpperCase()}${recited(asked) ? '' : ', the first name it learned'}.`,
      `TRAIN ${tr}, DEV ${pct}. Far apart: it memorised. It didn’t learn.`)
  } else if (v === 'underfit') {
    await say(s, `DEV ${pct}%, TRAIN ${tr}%.\nBoth low, and close together.`,
      t.cap === 'small' ? (result(s, { cap: 'small', study: t.study === 'long' ? 'short' : 'long' }, 'dev') !== null ? 'Studying longer changed nothing. It’s too small to learn the rule at all.' : 'It says the same thing about every name. Not memorising, not learning.')
        : `It hasn’t finished learning: so far it only knows the rule\fafter ${oftenSeen().map((c) => c.toUpperCase()).join(', ')}, the letters it saw most.`)
  } else {
    await say(s, `DEV: ${pct}%. It passes: names it never saw, and it still does well.`,
      ...(tr - pct >= 15 ? [`But TRAIN says ${tr}: the gap is opening.`, 'It has started to recite the names it knows.\fIt stopped before it learned them by heart.']
        : [`TRAIN ${tr}, DEV ${pct}: about the same.`, 'That’s what learning looks like.', ...(pct > tr ? ['DEV can even come out a little higher:\nthey’re different names.'] : [])]))
  }
  if (pct >= DEV_BAR && !s.flag(GYM3_FLAGS.r3)) await say(s, 'It could go to TEST. The doors take one model, once.\fIs it the best one on your board?')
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
  () => ['Use me to choose. Big model, small model, long study, short: ask DEV.', 'Then open TEST once, for the one you chose.']))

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
    'We asked it how to close the gap, and it printed us a plan.\fStep fourteen: obtain the held-out TEST set.',
    'It’s so helpful! We just do the steps. It’s much faster.')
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
def('gym3.stacks_boxes', (s) => say(s, 'Boxes marked TEST SET: SCOREWELL LABS, FRAGILE.\fThey’re empty.', 'Taped to one lid, a printout:\fLAUNCH-READINESS PLAN v15.\nDRAFTED BY: PROXY.', '14. OBTAIN HELD-OUT TEST SET (closes the last point).\fSomeone has ticked it. Twice.'))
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
  ['Quota said nobody would come down here. Quota was wrong. Again.', 'I didn’t read the whole plan. Nobody reads the whole plan.\fIt’s forty pages and Proxy writes a new one every night.'],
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
  await line(s, BENGIO, 'Then there is one honest test left in this building.\fLet’s use it for the model you chose. That’s what it was for.')
  const m = chosen(s) ?? { cap: 'medium', study: 'long' }
  const peeked = s.flag(GYM3_FLAGS.peeked)
  const names = peeked ? TEST.filter((n) => !PEEKED.includes(n)) : TEST
  if (peeked) {
    await line(s, BENGIO, `Though you did peek through the side door, didn’t you?\f${PEEKED.map((n) => n.toUpperCase()).join(', ')}. You’ve seen those.`,
      'A question you’ve seen only tests your memory.\fSo they come out. Four names left.')
  }
  const pct = await evalRun(s, m, names, 'TEST')
  group(s, 'run')
  s.setFlag('gym3_test_score', pct)
  const best = SETTINGS.reduce((a, b) => (score(b, DEV).pct > score(a, DEV).pct ? b : a))
  if (peeked) {
    await line(s, BENGIO, `${pct}%, on four names. With a star next to it.`,
      'Half a test is a shakier number. The peek bought you nothing,\fand it cost you half your test. That’s usually how it goes.')
  } else {
    await line(s, BENGIO, `${pct}%. On eight names it had never seen.\fThe model was picked with DEV, and TEST was opened once.\fThat is an honest number.`)
  }
  if (!same(m, best)) await line(s, BENGIO, `You sent ${settingLabel(m)}. Your own DEV board liked ${settingLabel(best)} better.\fStill: you chose with DEV, and you only looked once. That matters most.`)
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

// the leader's chalkboard: three lines that fit the 42px board (mini font: 4px a letter, 2px a space, no "=")
// above Bengio's head on the dais
export const LEADER_BOARD = ['LAST 3:', 'PHY PHY SPE', 'PAIR: BRACE']
def('gym3.early_leader', (s) => chalk(s, 'board', 6, LEADER_BOARD.map((t, i) => ({ t, c: [CHALK, 0xf0a0a0, GOLD][i] }))))
def('gym3.leader_board', (s) => say(s, 'A chalkboard: LAST 3 MOVES: PHYSICAL, PHYSICAL, SPECIAL.', 'TWO ALIKE: BRACED FOR PHYSICAL.\nMIX YOUR KINDS.'))
def('gym3.early_hall', (s) => {
  const g = group(s, 'board')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const x = 10 * 16 + 3
  gr.fillStyle(0x2c5a3c)
  gr.fillRect(x, 3, 42, 24)
  const dots: Array<[number, number, number]> = [[5, 6, GOLD], [8, 8, GOLD], [6, 10, GOLD], [30, 6, CYAN], [33, 9, CYAN], [29, 10, CYAN], [17, 19, ROSE], [21, 21, ROSE], [19, 17, ROSE]]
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
  ['Keep your test sets locked, {player}. It sounds like a small thing.\fIt is the honest way to know what you have built.'],
  ['Mountain View is down Route 237. Ioffe keeps the signals healthy there.'],
]

def('gym3.bengio', async (s) => {
  if (s.hasBadge('embedding')) {
    if (await leaderRematch(s, 'gym3')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    const i = Number(s.getFlag('gym3_bengio_line') ?? 0)
    s.setFlag('gym3_bengio_line', i + 1)
    return line(s, BENGIO, ...POST[i % POST.length])
  }
  s.face('self', 'player')
  if (s.flag(GYM3_FLAGS.lost)) {
    await line(s, BENGIO, 'Welcome back. Losing is data, too. Shall we try again?')
  } else {
    await line(s, BENGIO,
      'So. You gave the cries places, and like sat with like.',
      'You drew two lines where one could not do it.\fAnd you chose your model with DEV, and looked at TEST once.',
      'Shannon’s team remembered your one last move.\fMine reads your last three: a context of three,\flike the little model in your Notebook.',
      'And only their kind: physical, special or status.\fSimilar moves sit together.',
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
