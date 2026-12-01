// Victory Road and rival battle 5 (Stage 6a, CONTENT-S6A). Maps: tools/maps/summit.py (geometry constants mirrored
// below). The town, the lodge and the arrival are summit.ts. Flags: FLAGS.md (Stage 6a).
//
// The biggest dungeon in the game, and the whole journey again uphill: each field skill is needed in one room, and each
// room recalls its gym's idea in one beat, as a decision with feedback.
//   gate     the eight-badge check; eight plaques (what each skill does, and where on the road it is needed)
//   trail 1  rock ledges: BACKPROP hops up them
//   cave 1   THE GRADIENT GALLERY (Gym 1, BACKPROP): a graph floor with one step to spend. Walk the loss back to every
//            input; the input that matters is the one fed by two paths (its two shares only add up once both are in)
//   cave 2   THE ECHO FORKS (Gym 2, SAMPLE): at each fork the wind samples a tunnel from the climbers' letter counts.
//            SAMPLE shows the seeded die; the temperature dial reshapes the odds. Each fork wants a different dial
//   cave 3   THE SORTING HALL (Gym 3, EMBED): six word blocks, two plates. EMBED slides a block to its NEAREST kin in
//            line, so the order you slide them in decides where they end up
//   river    THE UNDERGROUND RIVER (Gym 4, NORMALIZE): four rapids, power for two norm stations; the raft needs a calm
//            channel and a calm pool on the same side: settle the flow where it decides things
//   trail 2  THE LINKS (Gym 5, CHAIN RULE): a chasm of islands; each link's local slope is on its plate; the far anchor
//            holds only the chain whose slopes multiply to -6. The Halfway Hut (rest; an ATTEND target)
//   dark     THE BLIND GALLERY (Gym 6, DILATE): dark, drop holes; DILATE widens the light (and finds things at range)
//   clue     THE QUERY DOOR (Gym 7, ATTEND): a query over the door, six plaques (keys) each holding a token (value);
//            give the door the value whose key answers the query. Kai, Team Overfit's first agent, has quit and
//            is learning properly
//   scree    THE BLACK LAKE (Gym 8, MERGE): boulder pairs fuse into bridges; the lake takes three joins
//   summit   the League plaza, rival battle 5 (Yilong at his best), the doors
//
// Real people: none appear or speak in this file. Everyone here is fictional.

import type Phaser from 'phaser'
import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { readBattle } from './caltrain'
import { group, gfx, txt, hud, type Thing } from './waveDraw'
import { onPuzzleEvent, type PuzzleEvent } from '../world/Puzzle'
import { location, registerLocation } from '../systems/locations'
import { DEPTH, TILE } from '../config'
import { params } from '../params'
import { pgOr } from './postgameHook'

export const VR = {
  open: 's6a_vr_open', vc1: 's6a_vc1_solved', vc2: 's6a_vc2_done', vc3: 's6a_vc3_open', river: 's6a_river_done',
  links: 's6a_links_ok', clue: 's6a_clue_open', scree: 's6a_scree_done', rival: 's6a_rival_done', rivalLost: 's6a_rival_lost',
  done: 's6a_vr_done', promise: 's6a_yilong_promise', odile: 's6a_odile_done', kai: 's6a_kai_done',
} as const
const Y = 'Yilong'
const rot = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `s6a_${key}`, pages)
const fast = (ms: number): number => (params.fast ? 10 : ms)

// the League plaza becomes an ATTEND target once you have stood in it
registerLocation({ ...(location('frontier_league') ?? { id: 'frontier_league', name: 'The Frontier League', region: 'peninsula', x: 31, y: 66 }),
  kind: 'town', map: 'vr_summit', spawn: 'plaza', facing: 'up', zones: ['THE FRONTIER LEAGUE'], maps: ['vr_summit'],
  blurb: 'Four rooms, four teachers, one Champion.' })

// ============================================================================ deferred scripts
// Puzzle events (a block slid, a merge) arrive in the middle of a field skill; their reactions run once the overworld
// is idle again (no script, not moving), one at a time.
type OwLike = Phaser.Scene & { run(id: string, self?: string, ctx?: Record<string, unknown>): Promise<void>; lockCount?: number; player?: { moving?: boolean } }
const queue: string[] = []
let hooked: Phaser.Scene | null = null
let busy = false
function hook(s: S): void {
  const ow = s.game.scene.getScene('Overworld') as OwLike
  if (hooked === ow) return
  hooked = ow
  ow.events.on('update', () => {
    tickers.forEach((fn) => fn())
    if (busy || !queue.length) return
    if ((ow.lockCount ?? 0) > 0 || ow.player?.moving) return
    busy = true
    const id = queue.shift()!
    void ow.run(id).finally(() => { busy = false })
  })
  ow.events.once('shutdown', () => { hooked = null; busy = false; queue.length = 0 })
}
function later(id: string): void {
  if (!queue.includes(id)) queue.push(id)
}
const tickers = new Map<string, () => void>()

// ============================================================================ shared map hooks
const INTRO: Record<string, string[]> = {
  vr_trail_1: ['VICTORY ROAD. The road climbs the mountain in switchbacks,', 'rock ledges between them. Ledges only go down...\funless you know how to send things back up.'],
  vr_cave_1: ['A gallery floor of carved stone discs, wired together.', 'A plaque by the door: ONE STEP. MAKE IT COUNT.'],
  vr_cave_2: ['Three tunnels ahead. Wind moans through them,\fand every few seconds it changes its mind.'],
  vr_cave_3: ['A hall of heavy stone blocks, each with a word cut into it.\fTwo carved plates in the floor, one each side.'],
  vr_river: ['An underground river, loud and fast. Somewhere above,\fdaylight. Between here and there, white water.'],
  vr_trail_2: ['Out in the wind again. Ahead, a chasm full of\fstone pillars, each with a plate and an anchor.'],
  vr_dark: ['Pitch dark. Somewhere ahead, pebbles fall a long way\fbefore they land.'],
  vr_clue: ['A round chamber. Six plaques on stands, and a door\fwith a question carved over it.'],
  vr_scree: ['A lake so black it looks like a hole. Islands in it,\fand boulders on the islands, in pairs.'],
}
def('vr.early', (s) => {
  hook(s)
  if (s.state.map === 'vr_river') drawRapids(s)
  if (s.state.map === 'vr_cave_3') later('vc3.check')
})
def('vr.enter', async (s) => {
  hook(s)
  if (!s.flag('visited_victory_road')) s.setFlag('visited_victory_road')
  const map = s.state.map
  const k = `s6a_seen_${map}`
  if (INTRO[map] && !s.flag(k)) {
    s.setFlag(k)
    await say(s, ...INTRO[map])
  }
})

// ============================================================================ the gate cave
const PLAQUES: string[][] = [
  ['GRADIENT BADGE: BACKPROP', 'Hop UP a one-way ledge.', 'On the road: the switchbacks’ ledges, and a gallery\ffloor where the loss walks back to its inputs.'],
  ['LIKELIHOOD BADGE: SAMPLE', 'Roll before you step: see what comes next, and\froll again once if you don’t like it.', 'On the road: forks where the wind picks a tunnel.'],
  ['EMBEDDING BADGE: EMBED', 'Slide a heavy block to the nearest block of its kind.', 'On the road: a hall that needs sorting.'],
  ['NORMAL BADGE: NORMALIZE', 'Calm rough water and raft across it.', 'On the road: an underground river.'],
  ['CHAIN BADGE: CHAIN RULE', 'Grapple across a gap to an anchor, link by link.', 'On the road: a chasm of links.'],
  ['WAVE BADGE: DILATE', 'Widen your light in the dark. Things glint at range.', 'On the road: a blind gallery.'],
  ['ATTENTION BADGE: ATTEND', 'Fly to any town you have visited. The Halfway Hut counts.', 'Flying back down to heal is allowed. Expected, even.', 'On the road: a door that asks a question.'],
  ['MERGE BADGE: MERGE', 'Fuse two matching boulders into a bridge.', 'On the road: a black lake.'],
]
def('vg.plaque', async (s) => {
  const name = String((s.ctx.sign as { name?: string } | undefined)?.name ?? '')
  const i = Number(name.replace('vg_plaque_', ''))
  const p = PLAQUES[i]
  if (!p) return
  await say(s, `${p[0]}.`, ...p.slice(1))
})
def('vg.check', async (s) => {
  if (s.flag(VR.open)) return
  s.lock()
  try {
    s.face('vg_guard', 'player')
    await s.emote('vg_guard', 'exclaim')
    await line(s, 'Gate Guard', 'Halt! Victory Road. Beyond it, the Frontier League.', 'Nobody goes up without all eight badges.\fLet’s see your case.')
    const n = s.badgeCount()
    const shown = n === 8 ? 'Eight badges catch the light.' : `Only ${n} of the eight.`
    await say(s, `{player} opens the badge case. ${shown}`)
    if (n < 8) {
      await line(s, 'Gate Guard', 'Not enough. Every one of the eight is needed up there.\fCome back when your case is full.')
      await s.move('player', 'down')
      return
    }
    await line(s, 'Gate Guard', 'Gradient, Likelihood, Embedding, Normal. Chain, Wave,\fAttention, Merge. Every one.', 'You’ll use every one of them up there. The plaques\fsay where. Read them; people who don’t, come back.')
    s.setFlag(VR.open)
    s.puzzle.setVar('vg_checked', true)
    s.sfx('door')
    await line(s, 'Gate Guard', 'The road is yours. Good luck, challenger.')
  } finally {
    s.unlock()
  }
})
def('vg.guard', (s) => (s.flag(VR.open)
  ? rot(s, 'guard', [
    ['A rival of yours went up this morning. Yilong?', 'He read every plaque out loud. Twice.'],
    ['Halfway up there’s a hut. If the road beats you,\fATTEND gets you back to it, or down here.'],
  ])
  : s.run('vg.check')))

// ============================================================================ trail 1
def('vr1.sign', (s) => say(s, 'VICTORY ROAD: THE LOWER SWITCHBACKS.', 'Up ahead: the gradient gallery.'))
def('vr1.cairn', (s) => say(s, 'A tall cairn with a red pennant. A climber’s note\ftucked between the stones:', '“The ledges go down. Everything you\nlearned in the first gym goes up.”'))
def('vr1.resting', (s) => rot(s, 'resting', [
  ['I’m resting. Not giving up. Resting.', 'The first ledge is a test. You go UP a one-way ledge?\fBACKPROP. Course you do.'],
  ['I flew back to the lodge twice already with ATTEND.', 'The innkeeper knows my name now.'],
]))
def('vrsa.watcher', (s) => rot(s, 'side_a', [
  ['Shh. The things that live in this cave are shy.', 'Capsules, WaveNets... one Inception, once. It looked\fat me like it was dreaming about me.'],
  ['I’ve been watching this fungus patch for a week.', 'You wouldn’t believe what wanders through.'],
]))

// ============================================================================ cave 1: the gradient gallery (BACKPROP)
def('vc1.solved', async (s) => {
  await say(s, 'LOSS 0. The discs glow, and the gate at the ledge’s top\fgrinds open.', 'One step was enough: c fed the sum twice, once\fthrough ×1 and once through ×3. Its gradient was the sum.')
})
def('vc1.failed', async (s) => {
  const loss = s.puzzle.counter('vg_loss')
  await say(s, `Out of steps, and LOSS still reads ${loss}.`, 'The step went the right way, maybe. Just not on the\finput that mattered most. The red pad starts over.')
})
def('vc1.plaque', (s) => say(s, 'ONE STEP. MAKE IT COUNT.\nLOSS = sum × sum. Gradients start there.', 'Walk them back along every wire to every input.\fA value that feeds two paths gets both shares.'))
def('vc1.reset_sign', (s) => say(s, 'A red stone pad. Step on it to put the floor back\fthe way it was, and get your step back.'))

// ============================================================================ cave 2: the echo forks (SAMPLE)
// The climbers’ counts of what was shouted after each part of a word (a bigram table, like the Bigram Gym’s). The wind
// samples a tunnel: p(letter) ∝ count^(1/T). The die is seeded (the same roll every time at a fork); SAMPLE shows it.
// Fork 1 wants COOL (the likeliest letter IS the way), fork 2 wants 1.0, fork 3 wants HOT (the rarest is the way).
interface Fork { after: string; letters: string[]; counts: number[]; die: number; out: Array<'on' | 'loop' | 'junk'>; tunnels: number[] }
export const VR_FORKS: Record<number, Fork> = {
  1: { after: 'START', letters: ['T', 'A', 'Q'], counts: [6, 3, 1], die: 72, out: ['on', 'loop', 'junk'], tunnels: [11, 4, 18] },
  2: { after: 'T', letters: ['H', 'O', 'X'], counts: [7, 2, 1], die: 86, out: ['loop', 'on', 'junk'], tunnels: [4, 11, 18] },
  3: { after: 'TO', letters: ['N', 'O', 'P'], counts: [5, 4, 1], die: 85, out: ['loop', 'loop', 'on'], tunnels: [4, 18, 11] },
}
export const VR_TEMPS = [0.5, 1, 2]
const TEMP_NAMES = ['COOL 0.5', 'EVEN 1.0', 'HOT 2.0']
/** Bands (cumulative %, one per letter) at temperature T. */
export function forkBands(f: Fork, T: number): number[] {
  const w = f.counts.map((c) => Math.pow(c, 1 / T))
  const tot = w.reduce((a, b) => a + b, 0)
  let acc = 0
  return w.map((x) => (acc += (100 * x) / tot))
}
export function forkPick(f: Fork, T: number): number {
  const b = forkBands(f, T)
  const i = b.findIndex((c) => f.die < c)
  return i < 0 ? b.length - 1 : i
}
const lastNum = (name: string): number => Number(/(\d+)$/.exec(name)?.[1] ?? 0)
const forkOf = (s: S): number => lastNum(String((s.ctx.trigger as { name?: string } | undefined)?.name ?? (s.ctx.sign as { name?: string } | undefined)?.name ?? '')) || 1
const LETTER_COL = [0xe8a040, 0x58a8e0, 0xc070d8]

function drawForkPanel(s: S, f: Fork, die: number | null): Thing[] {
  // top-left, clear of the EVAL lamp (top-right) and of the choice box (bottom-right): 190 x 47
  const g = group(s, 'fork')
  const x0 = 4
  const y0 = 2
  const w = 190
  const gr = gfx(s, g, { hud: true, depth: 789 })
  gr.fillStyle(0x20222e, 0.94)
  gr.fillRect(x0, y0, w, 47)
  gr.fillStyle(0x48bcae)
  gr.fillRect(x0, y0 + 47, w, 1)
  const head = `AFTER ${f.after}: ` + f.letters.map((l, i) => `${l} ${f.counts[i]}`).join('  ')
  txt(s, g, x0 + 3, y0 + 2, head, { hud: true, depth: 790 })
  txt(s, g, x0 + w - 38, y0 + 2, die === null ? 'DIE  ?' : `DIE ${die}`, { hud: true, depth: 790, color: die === null ? 0x9098b0 : 0xf8d838 })
  const bx = x0 + 46
  const bw = 140
  VR_TEMPS.forEach((T, r) => {
    const y = y0 + 12 + r * 12
    txt(s, g, x0 + 3, y + 1, TEMP_NAMES[r], { hud: true, depth: 790 })
    const bands = forkBands(f, T)
    let prev = 0
    bands.forEach((c, i) => {
      const a = bx + Math.round((prev / 100) * bw)
      const b = bx + Math.round((c / 100) * bw)
      gr.fillStyle(LETTER_COL[i])
      gr.fillRect(a, y, Math.max(1, b - a - 1), 9)
      if (b - a >= 8) txt(s, g, Math.round((a + b) / 2), y + 2, f.letters[i], { hud: true, depth: 790, center: true, color: 0x20222e, shadow: false })
      prev = c
    })
  })
  if (die !== null) {
    const mx = bx + Math.round((die / 100) * bw)
    gr.fillStyle(0xfcfaf0)
    gr.fillRect(mx, y0 + 10, 1, 36)
    gr.fillRect(mx - 1, y0 + 10, 3, 2)
  }
  return g
}
def('vc2.fork', async (s) => {
  hook(s)
  const k = forkOf(s)
  const f = VR_FORKS[k]
  if (s.flag(`s6a_vc2_fork_${k}`)) return
  s.lock()
  try {
    await say(s, k === 1 ? 'You step onto the carved disc. The wind gathers behind you.\fIt is about to pick a tunnel.' : 'Another disc. The wind gathers again.')
    let die: number | null = null
    if (s.skillUnlocked('sample') && (await s.yesNo('Use SAMPLE to see the roll first?'))) {
      const ow = s.game.scene.getScene('Overworld') as unknown as { skills: { cutIn(id: string): Promise<void> } }
      await ow.skills.cutIn('sample')
      s.sfx('orb_shake')
      die = f.die
      s.toast(`SAMPLED: THE DIE READS ${die}`)
    }
    drawForkPanel(s, f, die)
    if (die !== null) await say(s, `The die reads ${die}. The same seed, the same roll,\fevery time. The dial decides where ${die} lands.`)
    const t = await s.choice('Set the temperature dial:', TEMP_NAMES, { cancelIndex: 1 })
    const i = forkPick(f, VR_TEMPS[t])
    const letter = f.letters[i]
    const out = f.out[i]
    s.setFlag(`s6a_vc2_last_${k}`, `${t}:${letter}`)
    await say(s, `The wind howls through the ${['left', 'middle', 'right'][[4, 11, 18].indexOf(f.tunnels[i])]} tunnel: “${letter}”.`)
    group(s, 'fork')
    s.puzzle.setVar(`vc2_open_${k}_${f.tunnels[i]}`, true)
    s.sfx('ledge')
    await s.fadeOut(fast(250))
    s.puzzle.setVar(`vc2_open_${k}_${f.tunnels[i]}`, false)
    if (out === 'on') {
      s.setFlag(`s6a_vc2_fork_${k}`)
      s.puzzle.setVar(`vc2_open_${k}_11`, true)
      if (k === 3) s.setFlag(VR.vc2)
      await s.warp('vr_cave_2', k === 1 ? 'c2' : k === 2 ? 'c3' : 'north', k === 3 ? 'down' : 'up')
      await say(s, k === 1
        ? '“T”. The wind carries you up into the next chamber.\fCOOL makes the likeliest letter near-certain. Here, it was the way.'
        : k === 2
          ? '“TO”. Up again. At 1.0 the wind samples the counts\fas they are: “O” is rarer than “H”, but not rare.'
          : '“TOP”. The wind throws you up to the ladder. HOT flattens\fthe counts, so a rare letter gets a real chance.')
      return
    }
    if (out === 'loop') {
      await s.warp('vr_cave_2', k === 3 ? 'c2' : 'c1', 'up')
      await say(s, k === 2 ? '“TH”... “THE”... “THE THE THE”. The wind loops you back\fto the first chamber. The likeliest word, forever.'
        : k === 3 ? `“TO${letter}”. A word, but not this one. The wind drops you\fback a chamber.` : '“A”. The tunnel bends round and drops you back at the start.')
      return
    }
    await s.warp('vr_cave_2', `c${k}`, 'up')
    await say(s, `“${letter}”? Nobody shouts that. A dead-end tunnel;\fyou crawl back out to the disc.`)
  } finally {
    group(s, 'fork')
    s.unlock()
  }
})
def('vc2.dial', (s) => say(s, 'A crystal dial set into the rock: COOL, 1.0, HOT.', 'COOL: the wind nearly always picks the likeliest tunnel.\fHOT: the odds even out, and rare tunnels get a turn.'))
def('vc2.counts', async (s) => {
  const f = VR_FORKS[forkOf(s)]
  const after = f.after === 'START' ? 'at the very start' : `after “${f.after}”`
  await say(s, `Scratched into the rock, a climbers’ tally: what they\fshouted next, ${after}.`, f.letters.map((l, i) => `${l}: ${'|'.repeat(f.counts[i])}`).join('   '))
})
def('vc2.echo', (s) => rot(s, 'echo', [
  ['Climbers shout down these tunnels. TOP! TOP! THE TOP!', 'The tunnels remember what they hear. The wind chooses\fthe way the tunnels remember.'],
  ['I blew back to the start nine times on the dial’s\fdefault. The likeliest thing isn’t always the right thing.'],
]))

// ============================================================================ cave 3: the sorting hall (EMBED)
const EMBED_W = [[3, 6], [4, 6], [5, 6]]
const EMBED_E = [[16, 10], [17, 10], [18, 10]]
const EMBED_BLOCKS: Record<string, { kind: string; x: number; y: number }> = {
  ve_fox: { kind: 'animal', x: 3, y: 6 }, ve_axe: { kind: 'gear', x: 18, y: 10 }, ve_map: { kind: 'gear', x: 8, y: 6 },
  ve_owl: { kind: 'animal', x: 13, y: 6 }, ve_peg: { kind: 'gear', x: 8, y: 10 }, ve_yak: { kind: 'animal', x: 13, y: 13 },
}
/** Kind on each cell right now (the saved block positions, else the map's). */
export function embedCells(mapState: Record<string, unknown> | undefined): Map<string, string> {
  const saved = (mapState?.blocks ?? {}) as Record<string, { x: number; y: number; gone?: boolean }>
  const out = new Map<string, string>()
  for (const [id, b] of Object.entries(EMBED_BLOCKS)) {
    const p = saved[id] ?? b
    if (!p.gone) out.set(`${p.x},${p.y}`, b.kind)
  }
  return out
}
export function embedSorted(mapState: Record<string, unknown> | undefined): boolean {
  const c = embedCells(mapState)
  return EMBED_W.every(([x, y]) => c.get(`${x},${y}`) === 'animal') && EMBED_E.every(([x, y]) => c.get(`${x},${y}`) === 'gear')
}
onPuzzleEvent((e: PuzzleEvent) => {
  if (e.map === 'vr_cave_3' && (e.type === 'block' || e.type === 'reset')) later('vc3.check')
  if (e.map === 'vr_scree' && e.type === 'merge') later('vs.merged')
})
def('vc3.check', async (s) => {
  if (s.state.map !== 'vr_cave_3') return
  const ms = s.state.mapState?.vr_cave_3 as Record<string, unknown> | undefined
  const sorted = embedSorted(ms)
  if (sorted && !s.flag(VR.vc3)) {
    s.puzzle.setVar('vc3_sorted', true)
    s.setFlag(VR.vc3)
    s.sfx('stat_up')
    await say(s, 'Both plates sink with a deep click. FOX, OWL, YAK on one;\fAXE, MAP, PEG on the other.', 'Like next to like. The gate in the north wall grinds open.')
  } else if (sorted) s.puzzle.setVar('vc3_sorted', true)
})
def('vc3.medic', async (s) => {
  const M = 'Rope Medic Ruth'
  await line(s, M, 'Halfway to halfway! I keep a stove and a first-aid kit\fdown here for climbers. Rest a minute?')
  if (!(await s.yesNo('Rest by the medic’s stove?'))) return line(s, M, 'Suit yourself. The stove stays lit.')
  await s.healParty()
  s.setHealPoint('vr_cave_3', 'south')
  await line(s, M, 'There. If the road knocks you flat further up,\fyou’ll come round here, by the stove.')
})
def('vc3.plaque_w', (s) => say(s, 'WEST PLATE. Carved above it: a fox, an owl, a yak.\fThings that live up here.'))
def('vc3.plaque_e', (s) => say(s, 'EAST PLATE. Carved above it: a peg, a map, an axe.\fThings you carry up here.', 'Scratched under it: “EMBED sends a block to the NEAREST of its kind.”', '“Choose which goes first.”'))
def('vc3.reset_sign', (s) => say(s, 'A red stone pad. Step on it and every block slides\fback where it started.'))

// ============================================================================ the river (NORMALIZE)
const RAPIDS: Record<number, [number, number, number, number, 'up' | 'down' | 'left' | 'right']> = {
  1: [3, 9, 6, 11, 'down'], 2: [17, 9, 21, 11, 'down'], 3: [8, 3, 10, 5, 'left'], 4: [13, 3, 15, 5, 'right'],
}
const calm = (s: S, k: number): boolean => !!s.puzzle.value(`calm${k}`)
function drawRapids(s: S): void {
  const g = group(s, 'rapids')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  const draw = (): void => {
    gr.clear()
    const t = Math.floor(Date.now() / 120)
    for (const [ks, [x0, y0, x1, y1, d]] of Object.entries(RAPIDS)) {
      if (calm(s, Number(ks))) continue
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x * TILE
        const py = y * TILE
        const o = (t + x * 3 + y * 5) % 16
        gr.fillStyle(0xe8f4fc, 0.85)
        if (d === 'down' || d === 'up') {
          const yy = d === 'down' ? o : 15 - o
          gr.fillRect(px + 3, py + yy, 2, 3)
          gr.fillRect(px + 10, py + ((yy + 8) % 16), 2, 3)
        } else {
          const xx = d === 'right' ? o : 15 - o
          gr.fillRect(px + xx, py + 4, 3, 1)
          gr.fillRect(px + ((xx + 8) % 16), py + 11, 3, 1)
        }
      }
    }
  }
  draw()
  tickers.set('rapids', () => { if (s.state.map === 'vr_river') draw() })
  g.push({ destroy: () => tickers.delete('rapids') })
  // the rapids' numbers, painted on the rock beside each
  // and on each station's crystal: its number, green while it runs
  const stations: Record<number, number> = { 1: 8, 2: 10, 3: 14, 4: 16 }
  for (const [k, x] of Object.entries(stations)) {
    const on = calm(s, Number(k))
    txt(s, g, x * TILE + 8, 17 * TILE - 9, on ? `${k} ON` : k, { center: true, color: on ? 0x58c478 : 0xfcfaf0, depth: DEPTH.over + 2 })
  }
  const labels: Record<number, [number, number]> = { 1: [2, 10], 2: [22, 10], 3: [9, 6], 4: [14, 6] }
  for (const [k, [x, y]] of Object.entries(labels)) {
    const on = calm(s, Number(k))
    txt(s, g, x * TILE + 8, y * TILE + 4, k, { center: true, color: on ? 0x58c478 : 0xf8d838, depth: DEPTH.shadow - 1 })
  }
}
def('vr4.station', async (s) => {
  const k = lastNum(String((s.ctx.sign as { name?: string } | undefined)?.name ?? ''))
  const on = calm(s, k)
  const count = [1, 2, 3, 4].filter((i) => calm(s, i)).length
  await say(s, `NORMALIZE STATION ${k}. It settles rapid ${k}: whatever\fthe river throws in, a steady flow comes out.`)
  if (on) {
    if (!(await s.yesNo(`Station ${k} is ON. Switch it off?`))) return
    s.puzzle.setVar(`calm${k}`, false)
    s.sfx('pc_off')
  } else {
    if (count >= 2) {
      await say(s, 'The gauge reads POWER 2/2. Only two stations can run.\fSwitch one of the others off first.')
      return
    }
    if (!(await s.yesNo(`Switch station ${k} on?`))) return
    s.puzzle.setVar(`calm${k}`, true)
    s.sfx('pc_on')
  }
  drawRapids(s)
  const now = [1, 2, 3, 4].filter((i) => calm(s, i))
  await say(s, `Rapid ${k} ${calm(s, k) ? 'flattens into smooth, steady water' : 'boils white again'}.\fSTATIONS ON: ${now.length ? now.join(' and ') : 'none'}.`)
})
def('vr4.gauge_board', (s) => say(s, 'RIVER BOARD. Four rapids, numbered on the rock.\fPower for TWO norm stations.', 'A station takes whatever comes in, re-centres it and scales\fit to a steady flow. Put them where the river decides.'))
def('vr4.keeper', (s) => rot(s, 'river_keeper', [
  ['I keep the stations. A rapid is the river throwing\feverything at once. A station evens it out.', 'Like a norm layer: take what comes in, subtract the average,\fdivide by the spread. The next stretch gets a steady stream.'],
  ['People switch on the two nearest stations. Then they\fraft straight into the third rapid.', 'Look where each channel goes first. Both ends of it.'],
]))

// ============================================================================ trail 2: the links (CHAIN RULE)
const ISLANDS: Record<string, [number, number, number, number, number]> = {
  A: [8, 12, 9, 13, 2], B: [16, 12, 17, 13, -1], C: [16, 9, 17, 10, 3], D: [24, 9, 25, 10, 0.5], E: [26, 12, 27, 13, -2],
}
export const LINK_TARGET = -6
export function linkProduct(visited: string): number {
  return [...visited].reduce((a, k) => a * (ISLANDS[k]?.[4] ?? 1), 1)
}
// (INTEG-S6: was '½' for 0.5, a glyph neither font has: it drew as nothing)
const slopeText = (v: number): string => `×${v}`
let linkBusy = false
def('vr5.early', (s) => {
  hook(s)
  if (s.state.map !== 'vr_trail_2') return
  drawIslandPlates(s)
  tickers.set('links', () => {
    if (s.state.map !== 'vr_trail_2' || linkBusy) return
    const x = s.state.x
    const y = s.state.y
    let v = String(s.puzzle.value('links') ?? '')
    if (s.flag(VR.links)) return
    if (y >= 16) {
      if (v) { s.puzzle.setVar('links', ''); linksHud(s, '') }
      return
    }
    for (const [k, [x0, y0, x1, y1]] of Object.entries(ISLANDS)) {
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && !v.includes(k)) {
        v += k
        s.puzzle.setVar('links', v)
        linksHud(s, v)
      }
    }
    if (y <= 7 && v) {
      linkBusy = true
      later(linkProduct(v) === LINK_TARGET ? 'vr5.held' : 'vr5.slip')
    }
  })
})
function linksHud(s: S, v: string): void {
  if (!v) { hud(s, []); return }
  hud(s, [{ t: 'CHAIN' }, { t: [...v].map((k) => slopeText(ISLANDS[k][4])).join(' '), c: 0xf8d838 }, { t: `= ${linkProduct(v)}`, c: linkProduct(v) === LINK_TARGET ? 0x58c478 : 0xfcfaf0 }, { t: `FAR RIM HOLDS ${LINK_TARGET}`, c: 0x9098b0 }], true)
}
function drawIslandPlates(s: S): void {
  const g = group(s, 'plates')
  for (const [k, [x0, y0, x1, , v]] of Object.entries(ISLANDS)) {
    const cx = ((x0 + x1 + 1) / 2) * TILE
    const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
    gr.fillStyle(0x20222e, 0.9)
    gr.fillRect(cx - 11, y0 * TILE - 11, 22, 10)
    txt(s, g, cx, y0 * TILE - 9, slopeText(v), { center: true, color: v < 0 ? 0x58a8e0 : 0xf8d838, depth: DEPTH.shadow - 1 })
    void k
  }
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  gr.fillStyle(0x20222e, 0.9)
  gr.fillRect(14 * TILE, 5 * TILE + 2, 64, 10)
  txt(s, g, 14 * TILE + 32, 5 * TILE + 4, `HOLDS ${LINK_TARGET}`, { center: true, color: 0x58c478, depth: DEPTH.shadow - 1 })
}
def('vr5.held', async (s) => {
  const v = String(s.puzzle.value('links') ?? '')
  s.setFlag(VR.links)
  hud(s, [])
  s.sfx('stat_up')
  await say(s, `The far anchor takes the weight: ${[...v].map((k) => slopeText(ISLANDS[k][4])).join(' ')} = ${linkProduct(v)}.`, 'It holds. Each link pulled its own way, and the far rim\ffelt all of them at once: their product.')
  linkBusy = false
})
def('vr5.slip', async (s) => {
  const v = String(s.puzzle.value('links') ?? '')
  await s.shake(300, 2)
  await say(s, `The chain reads ${[...v].map((k) => slopeText(ISLANDS[k][4])).join(' ')} = ${linkProduct(v)}.`, `The far anchor only holds ${LINK_TARGET}. It slips! You’re hauled\fback across the chasm to where you started.`)
  s.puzzle.setVar('links', '')
  hud(s, [])
  await s.warp('vr_trail_2', 'near_rim', 'up')
  linkBusy = false
})
def('vr5.links_sign', (s) => say(s, 'THE LINKS. Grapple pillar to pillar with CHAIN RULE.\fEach pillar’s plate is that link’s local slope.', `The far rim’s anchors hold one chain only: the one whose\fslopes multiply to ${LINK_TARGET}. Any other chain slips.`))
def('vr5.far_sign', (s) => say(s, `THE FAR RIM. Every chain that reached here multiplied\fto ${LINK_TARGET}. The others are in the chasm’s logbook.`))
def('vr5.hut_sign', (s) => say(s, 'HALFWAY HUT: REST, KETTLE, BEDS\nATTEND brings you back here from town.'))
def('vr5.crew', (s) => rot(s, 'crew', [
  ['I check the anchors every morning. They’re fine.\fThe chains are fine. The arithmetic is what people get wrong.'],
  ['One link pulls twice as hard, one pulls backwards,\fone pulls three times. Together: six, backwards.', 'That’s the chain rule. Each link multiplies the last.'],
]))

// ============================================================================ the Halfway Hut
def('hut.enter', (s) => {
  if (!s.flag('visited_vr_hut')) s.setFlag('visited_vr_hut')
})
def('hut.keeper', async (s) => {
  const K = 'Hut Keeper Ansel'
  await line(s, K, 'Halfway! Kettle’s on. Bunks are free. Rest your team?')
  if (!(await s.yesNo('Rest at the Halfway Hut?'))) return line(s, K, 'Suit yourself. The kettle stays on.')
  await s.healParty()
  s.setHealPoint('vr_hut', 'counter')
  await line(s, K, 'There. Rested. If the road beats you further up,\fyou’ll wake up back here.', 'And ATTEND flies you here from town, or from anywhere.\fThe hut’s on the town map now.')
})
def('hut.stove', (s) => say(s, 'A pot-bellied stove. Somebody’s socks, somebody’s map,\fsomebody’s LLMMON curled up asleep in front of it.'))
def('hut.table', (s) => say(s, 'A table with a logbook: “Reached the hut.” Hundreds of\fentries. Under each, a second line: how far they got next.'))
def('hut.map', (s) => say(s, 'A hand-drawn map of the road: the river, the links,\fa black blob labelled “DO NOT WALK IN THE DARK”,', 'a door marked “?”, and a lake marked “THREE. ONLY THREE.”'))
def('hut.climber', (s) => rot(s, 'hut_climber', [
  ['The gallery above is pitch dark and full of holes.', 'I fell through four times. The fungus down there\fis very soft. That’s the only good news.'],
  ['DILATE. That’s the trick. Widen the light first.\fThen walk.'],
]))
def('hut.hopeful', (s) => rot(s, 'hut_hopeful', [
  ['I flew down to the lodge and back up twice today.', 'My Attention Badge has never been so useful.'],
  ['The veteran at the river told me: settle the flow where\fit decides things. I powered the stations by the dock.', 'It did not decide things.'],
]))

// ============================================================================ the dark gallery and below
def('vu.climber', (s) => rot(s, 'under_climber', [
  ['Fell in too? Welcome to the lower gallery.', 'The ladder goes back up to the start. Every time.\fI’ve memorised the ladder.'],
  ['With DILATE you see the holes before you’re in them.', 'Without it you learn this fungus very well.'],
]))

// ============================================================================ the query door (ATTEND)
const QUERY = 'WHICH STAR HOLDS STILL ALL NIGHT?'
const PLAQUE_TEXT: Record<string, string[]> = {
  S: ['SIRIUS. The brightest star in the night sky.', 'It rises in the east, crosses the sky, and sets in the west.'],
  U: ['THE SUN. A star, our own.', 'All night long it is on the other side of the world.'],
  N: ['POLARIS. It sits almost on the sky’s north pole.', 'Every other star wheels round it. It barely moves.'],
  M: ['A SHOOTING STAR. Not a star at all:', 'a grain of dust burning up high above. Gone in a second.'],
  V: ['VENUS, “the evening star”. Not a star: a planet.', 'It sets soon after the Sun does.'],
  L: ['THE MOON. Bright all night when it’s full.', 'It rises about fifty minutes later each night.'],
}
def('vq.query', async (s) => {
  const carry = s.puzzle.carry
  if (s.flag(VR.clue)) return say(s, `QUERY: ${QUERY}\nThe door stands open.`)
  await say(s, `Carved over the door, a QUERY:\n${QUERY}`, 'Below it, a slot for one token. Each plaque round the room\fholds one: its value. The plaque itself is its key.')
  if (!carry) return say(s, 'You aren’t carrying a token. Take one from a plaque\fwhose key answers the query.')
  if (!(await s.yesNo(`Give the door the token “${carry}”?`))) return
  if (carry !== 'N') {
    s.sfx('bump')
    await say(s, `The door reads “${carry}”. Nothing moves.`, 'That value came with a key that doesn’t answer the query.\fThe token drops back into your hand.')
    return
  }
  s.puzzle.setCarry('')
  s.puzzle.setVar('vq_open', true)
  s.setFlag(VR.clue)
  s.sfx('stat_up')
  await say(s, 'The door reads “N”. POLARIS: the key that answers the query.', 'It takes the value and passes it on: the bars rise.\fAttention: compare the query with every key, take the\fvalue of the best match.')
})
def('vq.spring', async (s) => {
  const K = 'Shelter Keeper Oskar'
  await line(s, K, 'A spring comes up through the rock here. Clean and cold.\fClimbers have rested by it for a hundred years.')
  if (!(await s.yesNo('Rest by the spring?'))) return line(s, K, 'It’ll be here. Springs are patient.')
  await s.healParty()
  s.setHealPoint('vr_clue', 'south')
  await line(s, K, 'There. One more lake, and then the doors.')
})
def('vq.plaque', async (s) => {
  const tok = String((s.ctx.sign as { name?: string } | undefined)?.name ?? '').replace('vq_plaque_', '')
  const p = PLAQUE_TEXT[tok]
  if (p) await say(s, ...p, 'The statue below it holds a token.')
})
def('vq.kai', async (s) => {
  const id = 'vr_kai'
  s.face('self', 'player')
  if (s.flag(`trainer_${id}_defeated`)) {
    return rot(s, 'kai', [
      ['I memorised which token opened this door last week.\fThey changed the query. My token just sat there.', 'So now I read every plaque. Then the query. Then again.\fIt’s slower. It works every time.'],
      ['Agent Bree went back to school. Tally runs a bakery.', 'Margin... Margin is answering a lot of questions\ffor the labs. She says it’s the first time anyone asked.'],
      ['My Hound has no version number now. Just “Hound”.', 'It still hallucinates. Less. We check its answers together.'],
    ])
  }
  await line(s, 'Kai', '{player}? From the Caltrain Line? Hound v1.1?\fIt’s Kai. I quit Team Overfit.')
  await line(s, 'Kai', 'I’m learning properly now. Held-out sets. Reading the\fquestion. It’s much harder. I like it.', 'I’ve been stuck at this door for two days. Battle me?\fNot for a score. I want to check I’m actually better.')
  const { r } = await readBattle(s, id)
  if (r.outcome !== 'win') return
  s.setFlag(VR.kai)
  await line(s, 'Kai', 'I lost. But it was a real loss, on a real battle\fI’d never seen. That’s worth more than ten fake wins.')
  await line(s, 'Kai', 'The door asks a question. The plaques round the room are\fthe keys; each holds a value. Match the question to a key.', 'I used to grab whichever plaque had the most words in\fcommon with it. That’s how I got stuck.')
})

// ============================================================================ the black lake (MERGE)
const JOINS = 3
def('vs.merged', async (s) => {
  if (s.state.map !== 'vr_scree') return
  const n = s.puzzle.addCounter('vs_merges', 1)
  if (n <= JOINS) {
    await say(s, n < JOINS ? `The pair fuses into a bridge. The lake shudders.\fJOINS ${n} of ${JOINS}.` : `A third bridge. The lake goes very still.\fThat was the last join it will take.`)
    return
  }
  await s.shake(600, 3)
  await say(s, 'A fourth join. The whole lake heaves; the bridges groan,\fsink, and the boulders bob back up where they started.', `The lake takes ${JOINS} joins. Plan all of them before the first.`)
  await s.puzzle.reset({ all: true })
  s.puzzle.setCounter('vs_merges', 0)
  await s.warp('vr_scree', 'shore', 'up')
})
def('vs.plaque', (s) => say(s, `THE BLACK LAKE. Each pair of boulders fuses into one\fbridge (MERGE), the way you face. The lake takes ${JOINS}.`, 'A climber has scratched underneath: “Count the islands first.', 'Count the joins second. Then count again.”'))
def('vs.reset_sign', (s) => say(s, 'A red stone. Step on it and the lake settles:\fevery bridge sinks, every boulder bobs back.'))

// ============================================================================ the League plaza: rival battle 5
def('vs6.early', (s) => { hook(s) })
def('vs6.enter', async (s) => {
  if (!s.flag('visited_frontier_league')) s.setFlag('visited_frontier_league')
  if (!s.flag('s6a_seen_vr_summit')) {
    s.setFlag('s6a_seen_vr_summit')
    await say(s, 'Daylight, wind, and the cloud sea on every side.', 'At the top of a long white stair: the Frontier League.\fFive wings, a gold dome, gold doors.')
  }
})
const starter = (s: S): string => String(s.getFlag('starter') ?? 'glm')
def('vs6.rival', async (s) => {
  if (s.flag(VR.rival)) return
  s.lock()
  try {
    s.face('player', 'up')
    await s.emote('vs6_yilong', 'exclaim')
    const id = `rival_yilong5_${starter(s)}`
    if (s.flag(VR.rivalLost)) {
      await line(s, Y, 'Healed? Good. Same deal as before.\fThe doors aren’t going anywhere. Neither am I.')
    } else {
      await s.move('vs6_yilong', 'down 3')
      await line(s, Y, '{player}! I got here first. Old habits.', 'I sat on these steps for an hour and didn’t post\fa single thing. I just watched the doors.')
      await line(s, Y, 'Route 101. Palo Alto. Toronto. The ferry.\fEvery time, I wanted the result up before the battle was over.', 'Then Cascade. Forty posts, none sent. And it turned out\fbeing useful felt better than being first.')
      await line(s, Y, 'So here’s the useful thing. In there, you’ll face the best\ftrainers in the world. You should face me first.', 'Everything I’ve got. No holding back. If you can’t beat me,\fyou’re not ready for them. If you can, you are.')
    }
    s.playMusic('battle_rival_final')
    const r = await s.trainerBattle(id, { scriptWhiteOut: true, background: 'summit_trail' })
    if (r.outcome !== 'win') {
      s.setFlag(VR.rivalLost)
      await line(s, Y, 'Not yet. That’s okay. That’s what this was for.', 'Go rest. Fly down to the lodge, or the hut.\fI’ll be right here when you’re back.')
      await s.whiteOut()
      return
    }
    s.setFlag(VR.rival)
    await line(s, Y, 'That’s it. That’s the one I’ll remember.', 'You’re ready. You were ready on the ferry, honestly.\fI just needed to see it at the top.')
    await s.run('vs6.promise')
  } finally {
    s.unlock()
  }
})
def('vs6.promise', async (s) => {
  if (s.flag(VR.promise)) return
  await line(s, Y, 'Here’s what I’ll do while you’re in there.', 'I’m going back down to the lodge, with Tess and Norm\fand the labs. Every leaderboard in the world, open.')
  await line(s, Y, 'That name that keeps climbing? If it moves while you’re\finside, you’ll hear it from me first.', 'First for a reason, for once.')
  await line(s, Y, 'And if any lab needs a key carried up this hill,\fI carry it. All the way. I don’t mind stairs now.')
  await line(s, Y, 'Good luck, {player}. Go learn something in there.\fThen come and tell me about it. I won’t post it.', '...Maybe one post. After. A small one.')
  s.setFlag(VR.promise)
  s.setFlag(VR.done)
  s.puzzle.setVar('vs6_open', true)
  await s.move('vs6_yilong', 'right 2, down 6', { speed: 'run' })
  s.hide('vs6_yilong')
  await say(s, 'Yilong takes the long white stair two at a time,\fall the way down. The gold doors are open.')
})
def('vs6.yilong', (s) => s.run('vs6.rival'))
def('vs6.attendant', async (s) => {
  const A = 'League Attendant'
  await line(s, A, 'Welcome to the Frontier League. Every challenger enters\fat their best. May I see to your team?')
  if (!(await s.yesNo('Let the attendant restore your team?'))) return line(s, A, 'Whenever you’re ready.')
  await s.healParty()
  s.setHealPoint('vr_summit', 'plaza')
  await line(s, A, s.flag(VR.done) ? 'Your team is ready. The doors are open.' : 'Your team is ready. The challenger ahead of you\fis waiting on the steps, I believe.')
})
def('vs6.attendant_m', async (s) => {
  await rot(s, 'attendant_m', [
    ['Four rooms, four of the Frontier Four, and the Champion\fbeyond them. I keep the League’s supply shelf.'],
    ['The Hall of Fame is past the Champion’s room.\fEvery team that wins is recorded there.'],
  ])
  await s.shop(['max_patch', 'big_patch', 'rate_reset', 'great_orb', 'checkpoint'], 'The League’s own stock. Same prices as the town.')
})
def('vs6.doors_shut', (s) => say(s, s.flag(VR.done) ? 'The gold doors are open, but the hall beyond is still\fbeing made ready. (The League opens soon.)' : 'The gold doors are shut. Someone is sitting on the steps.'))
def('vs6.trail_sign', (s) => say(s, 'THE FRONTIER LEAGUE\nDOWN: VICTORY ROAD, THE SUMMIT'))
def('vs6.scope', (s) => rot(s, 'league_scope', [
  ['A coin telescope pointed down at the Summit town.', 'The lodge’s windows are all lit. Twelve laptops,\fat a guess. One very large printer.'],
  ['The cable car crawls up from the valley.\fBeyond it, the whole Bay, and the fog coming in.'],
]))
def('vs6.cairn', (s) => say(s, 'A tall cairn with a pennant at the top of the road.', 'Climbers add a stone when they reach the doors.\fYou add one. It doesn’t fall. Good sign.'))

// ============================================================================ the old workings: Odile (optional, hard)
def('vrsb.odile', async (s) => {
  const id = 'vr_vet_odile'
  s.face('self', 'player')
  if (s.flag(VR.odile)) {
    return rot(s, 'odile', [
      ['The door behind me? Sealed before I was born.', 'They say something very old sleeps behind it.\f1958, the plate says.'],
      ['Come back when the League is behind you.', 'I’ll have six new ones by then. Older. Meaner.'],
    ])
  }
  await line(s, 'Ace Veteran Odile', 'Nobody comes to the old workings by accident.', 'Six LLMMON. No rule. No mercy. Ready?')
  if (!(await s.yesNo('Battle Ace Veteran Odile?'))) return line(s, 'Ace Veteran Odile', 'Sensible. Come back when you’re not.')
  const { r } = await readBattle(s, id)
  if (r.outcome !== 'win') return
  s.setFlag(VR.odile)
  await line(s, 'Ace Veteran Odile', 'Forty years down here. That one I’ll remember.', 'Take this. I carried it up the road the year I\fnearly won. It never did me any good. Maybe you.')
  await s.giveItem('heat_sink', 1)
})
def('vrsb.mark_i', pgOr('mk.door', (s) => rot(s, 'mark_i', [
  ['A timbered door, bolted and painted over many times.\fA brass plate: MARK I. 1958. 400 PHOTOCELLS.', 'Behind it, very faintly, something hums.'],
  ['You press your ear to the door. A slow click... click...', 'Like a very old machine, still deciding something.'],
])))
