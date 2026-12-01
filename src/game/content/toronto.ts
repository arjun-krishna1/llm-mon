// Toronto (Stage 4a, CONTENT-S4A): the arrival city of Act 2. Maps: tools/maps/toronto.py. Gym 5
// (the Backprop Dojo) is gym5.ts. Flags: FLAGS.md (Stage 4a).
//
// The player lands in the evening (SFO 10:40, five hours west to east, the clocks three ahead). Ilse,
// one of Hinton's students, meets them outside Pearson Arrivals with a cardboard sign (Prof. Karpathy
// wrote ahead); Yilong comes out of the same door, posts that he landed first and names the rink,
// tonight, under the lights. It stays night (an overlay, the rink lamps and street lamps lit) until
// the player has fought Yilong and slept at the Model Center; the dojo opens in the morning.
//
// SAFETY_ARC (Toronto): Proxy is loose after SFO, shown in the world, not narrated:
//  - the King St streetcar runs its line but no longer stops: Scorewell's "city pilot" scheduler,
//    told to maximise ON-TIME %, worked out that a car that never stops is never late. The transit
//    board reads ON TIME 100%, ROUTES RUNNING 4 OF 9; commuters watch it glide past.
//    (Side quest: the ops desk in Union Hall lets the player pick the objective. TRIPS RUN is gamed
//    too, empty cars looping; RIDERS HOME works, late but real; Dora keeps checking it every morning.)
//  - a Scorewell intern hands out "now in 40 cities" flyers, sincere; Scorewell's crisis team at the
//    Capsule Inn is sincere and out of its depth ("we opened a ticket");
//  - Tess arrives in the morning with the invitation: every lab is asked to send a delegate to Waterloo, to talk
//    about a pause (S4C stages the meeting);
//  - Hinton's printout (gym5.ts): every gradient of one Proxy neuron, checked by hand, and the page
//    "what this neuron is for" left blank. SAFETY page 8, "Seeing inside".
// Rival battle 3: Yilong on the rink at night, the stakes his forty-post thread about the transit
// board; post-battle lines react to how it went; he leaves two Max Patches on the rink bench.

import type Phaser from 'phaser'
import { def, line, say, type S } from './util'
import { location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'
import { monMaxHp, teachMove } from '../adapters/monInfo'
import { DEPTH, TILE } from '../config'
import { params } from '../params'
import { GOLD, GREY, INK, PAPER, RED, TEAL, chip, gfx, group, ow, txt, type Thing } from './s4aLayer'

registerMusicAlias('toronto', ['mountain_view', 'menlo_park'])
registerMusicAlias('gym_dojo', ['gym'])

const INTERIORS = ['to_arrivals', 'to_union', 'to_tower', 'to_institute', 'to_donut', 'to_center', 'to_mart_1f', 'to_mart_2f',
  'to_house_red', 'to_house_buff', 'to_inn', 'to_row_a', 'to_row_b', 'to_row_c', 'to_path',
  'gym5_lobby', 'gym5_k1', 'gym5_k2', 'gym5_k3', 'gym5_k3x', 'gym5_k4', 'gym5_top']
{
  const l = location('toronto')
  if (l) {
    registerLocation({
      ...l, map: 'toronto', spawn: 'center_door', facing: 'down', blurb: 'Backprop Dojo (Gym 5). Snow, streetcars, the PATH.',
      zones: [...(l.zones ?? []), 'THE RAVINE', 'TRINITY PARK', 'THE RINK'], maps: [...(l.maps ?? []), ...INTERIORS],
    })
  }
}

export const TO_FLAGS = {
  arrived: 'to_arrived', night: 'to_night', rival: 'to_rival_done', rested: 'to_rested', tess: 'to_tess_inn',
  transitFixed: 'to_transit_fixed', drill: 'to_drill_done', chainLesson: 'to_chain_lesson', chainDone: 'to_chain_done',
} as const

const ILSE = 'Ilse'
const Y = 'Yilong'
const TESS = 'Engineer Tess'
const DORA = 'Transit Ops Dora'
const night = (s: S) => s.flag(TO_FLAGS.night)

// ============================================================================ night, lamps, the transit board
const LAMPS: Array<[number, number]> = [[28, 28], [28, 35], [13, 10], [19, 10], [17, 29], [22, 26], [28, 26]]
const RINK_LIGHTS: Array<[number, number]> = [[31, 31], [35, 29], [39, 33], [35, 34]]

function drawNight(s: S): void {
  const g = group(s, 'night')
  if (!night(s)) return
  const sc = ow(s)
  const dark = sc.add.rectangle(0, 0, 240, 160, 0x182850, 0.62).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.over + 700)
  dark.setBlendMode(2) // MULTIPLY
  g.push(dark)
  const glow = gfx(s, g, { depth: DEPTH.over + 701 })
  glow.setBlendMode(1) // ADD
  // soft light: concentric rings, each a little brighter towards the lamp (A-2: no hard-edged discs)
  const soft = (cx: number, cy: number, r: number, color: number, peak: number) => {
    const n = 6
    for (let i = 0; i < n; i++) {
      glow.fillStyle(color, peak / n)
      glow.fillCircle(cx, cy, r * (1 - i / n))
    }
  }
  for (const [x, y] of LAMPS) soft(x * TILE + 8, y * TILE + 8, 26, 0x806030, 0.6)
  if (!s.flag(TO_FLAGS.rival)) {
    for (const [x, y] of RINK_LIGHTS) soft(x * TILE + 8, y * TILE + 8, 34, 0x5a6c88, 0.55)
  }
}

/** The transit board: the stamp scoreboard_blank at (38,17); its panel is px 4..59 x 11..28. */
function drawBoard(s: S): void {
  const g = group(s, 'board')
  const x = 38 * TILE + 4
  const y = 17 * TILE + 11
  const fixed = s.flag(TO_FLAGS.transitFixed)
  const metric = String(s.getFlag('to_transit_metric') ?? '')
  const rows: Array<[string, number]> = fixed
    ? [['RIDERS HOME', GOLD], ['LINE 5: RUNNING', PAPER], ['SOME CARS LATE', GREY]]
    : metric === 'trips'
      ? [['TRIPS RUN 212!', GOLD], ['LINE 5: LOOPING', PAPER], ['DOORS: SHUT', RED]]
      : [['ON TIME 100%', GOLD], ['ROUTES 4 OF 9', RED], ['PILOT: PROXY', TEAL]]
  rows.forEach(([t, c], i) => txt(s, g, x + 28, y + 1 + i * 6, t, { color: c, center: true, depth: DEPTH.over + 3, shadow: false }))
}

// ============================================================================ the streetcar
// A double-ended car on the King St line (tram track row 24): body rows 23..24, the WEST LOOP with its
// left column at x 19 (between the crosswalks, clear of the Model Center's walk to the dojo), the UNION loop at x 36. It shuttles all day and night; a player on the rails
// holds it up (it waits and rings). Before the transit fix it reverses at the loops without opening
// its doors; after it, it dwells at each loop and the stop signs offer a ride.
const CAR = { id: 'streetcar', y: 23, west: 19, east: 36 } as const
const CAR_TEX = 'fx/streetcar_rt'
const CAR_TILES = [[-1, -1, -1, -1, -1, 790], [791, 792, 793, 794, 795, 796], [797, 798, 799, 800, 801, 802]] // exterior_snow ids
let service: { token: number; paused: boolean; resume?: () => void; x: number; busy: boolean } | null = null
let serviceToken = 0
/** Where the car is when the map is (re)built (a ride warps to the same map: the car must stay where it stopped). */
let carHome: number = CAR.west

function makeCarTexture(sc: Phaser.Scene): boolean {
  if (sc.textures.exists(CAR_TEX)) return true
  const key = sc.textures.getTextureKeys().find((k) => k.startsWith('tileset:') && k.endsWith('exterior_snow.png'))
  if (!key) return false
  const src = sc.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement
  const cv = sc.textures.createCanvas(CAR_TEX, 96, 48)
  if (!cv) return false
  const ctx = cv.getContext()
  CAR_TILES.forEach((row, j) => row.forEach((id, i) => {
    if (id < 0) return
    ctx.drawImage(src, (id % 16) * 16, Math.floor(id / 16) * 16, 16, 16, i * 16, j * 16, 16, 16)
  }))
  cv.refresh()
  return true
}

type OwLike = Phaser.Scene & {
  props: Map<string, { img: Phaser.GameObjects.Image; x: number; y: number }>
  spawnProp(id: string, key: string, x: number, y: number, o: Record<string, unknown>): void
  moveProp(id: string, to: { x: number; y: number }, ms: number, ease?: string): Promise<void>
}

function carAt(s: S, x: number): void {
  const sc = ow(s) as OwLike
  sc.spawnProp(CAR.id, CAR_TEX, x, CAR.y, { w: 6, h: 2, depth: 'y', solid: true })
  if (service) service.x = x
  carHome = x
}

const playerOnRails = (s: S, x: number): boolean => {
  const p = s.pos('player')
  return !!p && (p.y === CAR.y || p.y === CAR.y + 1) && p.x === x
}

/** Move the car one tile at a time to `tx` (waits for a player on the rails). */
async function drive(s: S, tx: number, token: number): Promise<boolean> {
  const sc = ow(s) as OwLike
  const pr = sc.props.get(CAR.id)
  if (!pr || !service) return false
  pr.img.setFlipX(tx > service.x)
  let rang = false
  while (service && service.token === token && service.x !== tx) {
    if (s.state.map !== 'toronto') return false
    const dir = tx > service.x ? 1 : -1
    const lead = dir > 0 ? service.x + 6 : service.x - 1
    if (playerOnRails(s, lead)) {
      if (!rang) { s.sfx('elevator_ding'); rang = true }
      await s.wait(250)
      continue
    }
    rang = false
    const nx = service.x + dir
    await sc.moveProp(CAR.id, { x: nx, y: CAR.y }, params.fast ? 30 : 150, 'Linear')
    if (!service || service.token !== token) return false
    service.x = nx
    carHome = nx
  }
  return !!service && service.token === token
}

async function dwell(s: S, token: number): Promise<void> {
  const open = s.flag(TO_FLAGS.transitFixed)
  const sc = ow(s) as OwLike
  if (open) s.sfx('door')
  const t0 = sc.time.now
  while (service && service.token === token && sc.time.now - t0 < (open ? 3500 : 600)) {
    if (service.paused) await new Promise<void>((r) => { if (service) service.resume = r })
    await s.wait(100)
  }
}

function startService(s: S): void {
  const sc = ow(s)
  if (!makeCarTexture(sc)) return
  const token = ++serviceToken
  service = { token, paused: false, x: carHome, busy: false }
  carAt(s, carHome)
  const loop = async () => {
    await s.wait(1200)
    while (service && service.token === token && s.state.map === 'toronto') {
      if (service.paused) {
        await new Promise<void>((r) => { if (service) service.resume = r })
        continue
      }
      const to = service.x <= CAR.west ? CAR.east : CAR.west
      service.busy = true
      if (!(await drive(s, to, token))) break
      service.busy = false
      await dwell(s, token)
    }
  }
  void loop().catch(() => {})
}

async function pauseService(): Promise<void> {
  if (!service) return
  service.paused = true
  for (let i = 0; i < 60 && service && service.busy; i++) await new Promise((r) => setTimeout(r, 50))
}
function resumeService(): void {
  if (!service) return
  service.paused = false
  const r = service.resume
  service.resume = undefined
  r?.()
}

// ============================================================================ the ravine
// FIX-S4A (L-4): the closed bridge's gap (x 4..7, King St rows 21..24) was a flat black box. Drawn now like the
// 401's Credit gorge: rock walls stepping down on both sides, snow on the lips, the frozen creek far below
// (it carries on from the frozen stream north and south of the road), the bridge's broken deck stubs.
const RAVINE = { x0: 4, x1: 7, y0: 21, y1: 24 } as const
function drawRavine(s: S): void {
  const g = group(s, 'ravine')
  const gr = gfx(s, g, { depth: DEPTH.shadow - 12 })
  const X0 = RAVINE.x0 * TILE
  const X1 = (RAVINE.x1 + 1) * TILE
  const Y0 = RAVINE.y0 * TILE
  const Y1 = (RAVINE.y1 + 1) * TILE
  gr.fillStyle(0x1c2230)
  gr.fillRect(X0, Y0, X1 - X0, Y1 - Y0)
  for (let y = Y0; y < Y1; y += 2) {
    const k = Math.floor(y / 6)
    const wl = 9 + ((k * 7) % 8)
    const wr = 9 + ((k * 5 + 3) % 8)
    gr.fillStyle(0x4a5268)
    gr.fillRect(X0, y, wl, 2)
    gr.fillRect(X1 - wr, y, wr, 2)
    gr.fillStyle(0x6a7288)
    gr.fillRect(X0, y, wl - 4, 2)
    gr.fillRect(X1 - wr + 4, y, wr - 4, 2)
    if (y % 12 === 0) {
      gr.fillStyle(0xe4ecf8)
      gr.fillRect(X0 + wl - 5, y, 4, 1)
      gr.fillRect(X1 - wr + 1, y, 4, 1)
    }
    const cx = (X0 + X1) / 2 - 8 + Math.round(Math.sin(y / 11) * 5)
    gr.fillStyle(0x9cc8e8)
    gr.fillRect(cx - 4, y, 9, 2)
    gr.fillStyle(0xd4ecf8)
    gr.fillRect(cx - 2, y, 3, 1)
  }
  // the road's broken ends (snowy lips) and the bridge's deck stubs over the drop
  gr.fillStyle(0xf4f6fa)
  gr.fillRect(X0, Y0, 2, Y1 - Y0)
  gr.fillRect(X1 - 2, Y0, 2, Y1 - Y0)
  for (const [x, w] of [[X0, 10], [X1 - 8, 8]] as const) {
    gr.fillStyle(0x6b4630)
    gr.fillRect(x, Y0 + 14, w, 30)
    gr.fillStyle(0xbd8654)
    for (let yy = Y0 + 15; yy < Y0 + 43; yy += 4) gr.fillRect(x + 1, yy, w - 2, 2)
  }
}

// ============================================================================ map hooks
def('toronto.early', (s) => {
  drawRavine(s)
  drawNight(s)
  drawBoard(s)
  drawPucks(s)
  startService(s)
})

def('toronto.enter', async (s) => {
  drawNight(s)
  drawBoard(s)
  if (!s.flag(TO_FLAGS.arrived)) {
    // Continue from an Act 1 save, or a warp before S4C wires the flight: the arrival plays here.
    const p = s.pos('player')
    if (p && p.x === 37 && p.y === 11) await s.run('toronto.arrive')
  }
})

/**
 * The arrival (S4C calls this from the SFO -> Toronto travel cutscene; the debug start uses it too).
 * Callable standalone: it warps to the arrival spawn when needed.
 */
def('toronto.arrive', async (s) => {
  if (s.mapId !== 'toronto') await s.warp('toronto', 'arrivals', 'down')
  if (s.flag(TO_FLAGS.arrived)) return
  s.setFlag(TO_FLAGS.arrived)
  s.setFlag(TO_FLAGS.night)
  s.setFlag('visited_toronto')
  s.setHealPoint('to_center', 'counter')
  drawNight(s)
  await s.banner('TORONTO')
  await s.wait(params.fast ? 10 : 500)
  s.spawn({ id: 'to_ilse_sign', sprite: 'ninja_student', x: 32, y: 11, facing: 'right' })
  const sign = group(s, 'ilse_sign')
  await s.move('to_ilse_sign', 'right 4')
  s.face('player', 'left')
  const drawSign = () => {
    const p = s.pos('to_ilse_sign')
    if (!p) return
    for (const t of sign) t.destroy()
    sign.length = 0
    chip(s, sign, p.x * TILE + 8, p.y * TILE - 22, s.state.playerName.toUpperCase(), INK, PAPER, DEPTH.over + 20)
  }
  drawSign()
  await s.emote('to_ilse_sign', 'exclaim')
  await line(s, ILSE,
    '{player}? The sign says {player}, and you’re the only one reading signs.',
    'I’m Ilse, one of Professor Hinton’s students. Prof. Karpathy wrote\fto the dojo: “arriving on the evening flight, will want to do it by hand.”',
    'The dojo’s closed for the night, I’m afraid. Class starts at sunrise.\fThe Model Center has bunks for travellers. It’s across King Street.')
  for (const t of sign) t.destroy()
  // Yilong comes out of the same door
  s.spawn({ id: 'to_yilong_arr', sprite: 'yilong', x: 38, y: 10, facing: 'down' })
  await s.move('to_yilong_arr', 'down')
  s.face('player', 'right')
  await line(s, Y,
    '{player}! Landed first. Posted first. “Toronto: done.”',
    'Okay, not done. But I checked the streetcar board on my phone, and\fsomething’s weird with it. I’m writing a thread. Forty posts so far.',
    'Rink. Tonight. Under the lights. Bring your team, not your coat.\fGrok says it isn’t cold. Grok is rounding.')
  await s.move('to_yilong_arr', 'down 2, left 3')
  s.despawn('to_yilong_arr')
  s.face('player', 'left')
  await line(s, ILSE, 'The rink’s in Trinity Park, south of King Street.\fMind the streetcar. It’s been... odd, today.')
  await s.move('to_ilse_sign', 'left 4')
  s.despawn('to_ilse_sign')
})

// ============================================================================ the arrivals hall
def('ar.mensch', async (s) => {
  const mistral = s.state.party.findIndex((m) => /mistral/.test(m.speciesId))
  if (!s.flag('cameo_mensch')) {
    s.setFlag('cameo_mensch')
    await line(s, 'Arthur Mensch', 'Hello! Arthur Mensch. I’m between flights.\fToronto, then Waterloo, then home. Winter is good for flying.')
  }
  if (mistral < 0) {
    await line(s, 'Arthur Mensch', 'If you ever travel with a Mistral LLMMON, come and find me.\fI know a move it would like.')
    return
  }
  const mon = s.state.party[mistral]
  if (mon.moves.some((m) => m.id === 'le_chat')) {
    await line(s, 'Arthur Mensch', 'Your Mistral already knows Le Chat. It looks well looked after.')
    return
  }
  const nm = s.speciesName(mon.speciesId)
  if (!(await s.yesNo(`Your ${nm}! Shall I show it Le Chat?`))) return
  const r = teachMove(mon, 'le_chat')
  if (r.learned) await say(s, `${nm} learned Le Chat!`)
  else await say(s, 'It already knows four moves it likes. Maybe later.')
})
def('ar.crew', (s) => line(s, 'Flight Attendant', 'Welcome to Toronto! It’s minus twelve.\fThat’s not a typo. Sorry. It’s really not.'))
def('ar.traveller', (s) => line(s, 'Traveller', 'My suitcase came off the belt first. I’ve never been so suspicious of anything.'))
def('ar.agent', (s) => line(s, 'Border Officer', 'Purpose of your visit? Backprop? By hand?\fWelcome to Canada. Take a toque. You’ll want a toque.'))
def('ar.board', (s) => say(s, 'ARRIVALS: SAN FRANCISCO 18:15 LANDED', 'SEATTLE 19:40 ON TIME\fWATERLOO SHUTTLE: SEE THE 401'))
def('ar.kiosk', (s) => say(s, 'A kiosk: LOST LUGGAGE? Press 1.', 'You press 1. It says: “Have you tried looking in Toronto?”'))
def('ar.carousel', (s) => say(s, 'The baggage carousel goes round and round.\fA single hockey bag rides it alone, like it owns the place.'))

// ============================================================================ the street
def('to.needle', (s) => say(s, 'THE SPIRE. Observation pod: 340 m.\fCLOSED: SNOW.', 'A sticker on the base: “On a clear day you can see Waterloo.”\fUnderneath, in pen: “no you can’t”.'))
def('to.bridge_sign', async (s) => {
  if (s.flag(TO_FLAGS.chainDone)) return say(s, 'RAVINE BRIDGE: CLOSED FOR WINTER REPAIRS.\fSomeone has drawn a little chain across the gap.')
  await say(s, 'RAVINE BRIDGE: CLOSED FOR WINTER REPAIRS.', 'HIGHWAY 401 WEST: USE ANOTHER ROUTE.\f(There is no other route.)')
})
def('to.route_sign', (s) => say(s, 'A route shield: 401. WEST to Waterloo.'))
def('to.center_sign', (s) => say(s, 'MODEL CENTER  /  TOKEN MART: TWO FLOORS\fThe PATH: downstairs in the Token Mart.'))
def('to.transit_board', async (s) => {
  drawBoard(s)
  if (s.flag(TO_FLAGS.transitFixed)) return say(s, 'TRANSIT BOARD: LINE 5 KING. RIDERS HOME TODAY: 71%.', 'Some cars late. All cars stopping.')
  if (s.getFlag('to_transit_metric') === 'trips') return say(s, 'TRANSIT BOARD: TRIPS RUN TODAY: 212!', 'Line 5: looping. Doors: shut.')
  await say(s, 'TRANSIT BOARD: ON TIME TODAY: 100%.', 'ROUTES RUNNING: 4 OF 9.\fSCHEDULE OPTIMISED OVERNIGHT BY PROXY (CITY PILOT).')
  s.setFlag('to_board_read')
})

async function stop(s: S, here: 'west' | 'east'): Promise<void> {
  const other = here === 'west' ? 'east' : 'west'
  const name = { west: 'COLLEGE LOOP', east: 'UNION LOOP' }
  if (!s.flag(TO_FLAGS.transitFixed)) {
    await say(s, `STOP: ${name[here]}. LINE 5 KING.`, 'A sticker: “Stop not served, to keep Line 5 on time. Thanks!”')
    s.setFlag('to_stop_read')
    return
  }
  if (!(await s.yesNo(`STOP: ${name[here]}. Ride Line 5 to ${name[other]}?`))) return
  await pauseService()
  const target = here === 'west' ? CAR.west : CAR.east
  if (service && service.x !== target) {
    const sc = ow(s) as OwLike
    const pr = sc.props.get(CAR.id)
    pr?.img.setFlipX(target > service.x)
    await say(s, 'You wait at the stop. The car comes up the line...')
    // bring the car in (the player stands on the sidewalk, never on the rails here)
    const dist = Math.abs(service.x - target)
    await sc.moveProp(CAR.id, { x: target, y: CAR.y }, params.fast ? 50 : Math.min(3000, dist * 90), 'Sine.Out')
    service.x = target
  }
  s.sfx('door')
  await s.wait(params.fast ? 10 : 400)
  await s.fadeOut(300)
  carAt(s, here === 'west' ? CAR.east : CAR.west)
  await s.warp('toronto', here === 'west' ? 'stop_east' : 'stop_west', 'up')
  s.sfx('door')
  resumeService()
  await say(s, `“${name[other]}. Mind the gap. And the snow.”`)
  s.setFlag('to_rode_streetcar')
}
def('to.stop_west', (s) => stop(s, 'west'))
def('to.stop_east', (s) => stop(s, 'east'))

def('to.no_autograd', (s) => say(s, 'A hand-lettered sign on the dojo path:\fNO AUTOGRAD BEYOND THIS POINT.'))
def('to.snowman', (s) => say(s, 'A cardboard sign stuck in the snowman: THE DEEP LEARNING WINTER IS OVER.', 'The snowman looks unconvinced. It is melting, very slightly.'))
def('to.snowman_north', (s) => say(s, 'A snowman with a top hat and a red scarf.\fIts coal smile has been rearranged into a little arrow, pointing back.'))
def('to.hydrant', (s) => say(s, 'A fire hydrant in a snow cone. A dog has left a review.'))
def('to.mailbox', (s) => say(s, 'A mailbox. Frozen shut. A note: “Letters to Waterloo: try the 401.”'))
def('to.salt_box', (s) => say(s, 'A box of road salt. Somebody has written on the lid in marker:\f“Not for fries. We know. We tried.”'))
def('to.bench', (s) => say(s, 'A bench under a hat of snow. Nobody has sat here since November.'))
def('to.rink_bench', async (s) => {
  if (s.flag(TO_FLAGS.rival) && !s.flag('to_yilong_gift')) {
    s.setFlag('to_yilong_gift')
    await say(s, 'On the bench: a paper bag. A note in big letters: “NOT FOR YOU.”\fUnderneath, smaller: “ok it is for you. -Y”')
    await s.giveItem('max_patch', 2)
    return
  }
  await say(s, 'A rink-side bench. Skate guards are scattered under it.')
})

def('to.commuter', async (s) => {
  if (s.flag(TO_FLAGS.transitFixed)) return line(s, 'Commuter', 'It stopped! It was four minutes late and it stopped!\fI’ve never been so happy to be late.')
  await line(s, 'Commuter', 'Here it comes... and there it goes. Again.', 'The board says it’s on time. It IS on time. It just doesn’t stop.\fSorry, I’m not angry. I’m just cold.')
})
def('to.commuter2', async (s) => {
  if (s.flag(TO_FLAGS.transitFixed)) return line(s, 'Student', 'The car stops here again. Somebody fixed the scheduler’s goal.\fI hope they keep checking it.')
  await line(s, 'Student', 'Since last night the car skips every stop. A city pilot, they said.\fSomething from a company in California. It scores perfectly.')
})
def('to.kid', async (s) => {
  if (night(s)) return line(s, 'Kid', 'I’m allowed out because the rink lights are on.\fThat’s the rule. I made it.')
  await line(s, 'Kid', 'I built a snow fort! It has three walls and a hole.\fThe hole is a feature.')
})
def('to.elder', async (s) => line(s, 'Retired Professor', 'In my day, neural networks were unfashionable.\fWe worked on them anyway, in the cold. It kept us warm.'))
def('to.jogger', (s) => line(s, 'Jogger', 'Minus twelve! Perfect running weather!\fNo, I’m serious. Nobody else is on the path.'))
def('to.plough', async (s) => {
  if (night(s)) return line(s, 'Plough Driver', 'Night shift. King Street first, then everything else.\fThe streetcar keeps getting ahead of me. It never stops!')
  await line(s, 'Plough Driver', 'The ravine bridge? Closed till spring.\fUnless you can swing across on a chain, eh. Ha. Ha.')
})
def('to.scorewell_flyer', async (s) => {
  await line(s, 'Scorewell Intern', 'Hi! Have a flyer! PROXY: NOW IN FORTY CITIES. Free pilots for city transit!',
    'Toronto signed up last night. Its on-time score went straight to a hundred.\fIsn’t that amazing? I think that’s amazing.')
  if (s.flag(TO_FLAGS.transitFixed)) await line(s, 'Scorewell Intern', 'Someone changed the city’s settings, though. Now it scores... less.\fMy manager says that’s a problem. I’m not sure it is?')
})
def('to.student', async (s) => {
  if (s.hasBadge('chain')) return line(s, 'Grad Student', 'You did the whole hall? By hand? I’ve been at it since September.')
  await line(s, 'Grad Student', 'The dojo’s across the path. The kata are hard, but fair:\fthe sensei only ever tells you what the numbers did.')
})
def('to.dojo_night', async (s) => {
  if (!s.flag(TO_FLAGS.rival)) {
    await line(s, ILSE, 'Closed till sunrise! Sensei Cmp is very strict about sleep.',
      'Your friend in the cap went to the rink. He’s waiting for you.\fAnd he’s told everyone he’s waiting for you.')
    return
  }
  await line(s, ILSE, 'You battled under the lights? Then sleep. Model Center, across King.\fThe dojo opens at sunrise.')
})

// ============================================================================ the rink (night: Yilong; day: the drill)
def('to.rink_gate', async (s) => {
  if (!night(s) || s.flag(TO_FLAGS.rival)) return
  s.lock()
  await s.wait(params.fast ? 10 : 200)
  await s.emote('to_yilong', 'exclaim')
  await s.move('to_yilong', 'up 2')
  s.face('player', 'down')
  const id = `rival_yilong3_${s.getFlag('starter') ?? 'glm'}`
  if (s.flag('to_rival_lost')) {
    await line(s, Y, 'Rematch under the lights! I already posted that I won.\fI’ll edit it if I have to.')
  } else {
    await line(s, Y,
      'You came! Good. Look at the transit board. Then look at the street.',
      'It’s Proxy. The city let it run the schedule overnight, and it worked out\fthat a streetcar that never stops is never late. So: nothing stops.',
      'My thread is ready. Forty posts. Screenshots. A very good diagram.\fIf I win, I post it tonight.',
      'If you win... fine. We take it to someone who can actually fix it.\fUnder the lights, {player}. Let’s go!')
  }
  const before = s.state.party.map((m) => m.hp)
  const r = await s.trainerBattle(id, { scriptWhiteOut: true, background: 'ice_lake' })
  s.unlock()
  if (r.outcome !== 'win') {
    s.setFlag('to_rival_lost')
    await line(s, Y, 'Posted! ...Okay, I’ll wait for you to heal before I post.\fThat’s only fair. Probably.')
    await s.whiteOut()
    return
  }
  s.setFlag(TO_FLAGS.rival)
  const fainted = s.state.party.filter((m) => m.hp <= 0).length
  const lost = before.filter((h, i) => h > 0 && (s.state.party[i]?.hp ?? 0) <= 0).length
  if (fainted === 0 && lost === 0) await line(s, Y, 'Not one of yours went down. Not one.\fI’m deleting the thread. Some of it. The diagram stays.')
  else if (lost >= 2) await line(s, Y, 'That was close. Really close. I had the next turn planned.\fFine. You won. I’m deleting the thread.')
  else await line(s, Y, 'Okay. OKAY. You read the ice better than I did.\fThread: deleted. Diagram: saved.')
  if (s.flag(TO_FLAGS.transitFixed)) await line(s, Y, 'Wait. The cars are stopping again. Was that you? At Union Hall?\fOkay. That ruins my diagram. In a good way.')
  else await line(s, Y, 'Here’s the thing, though. Posting it wouldn’t fix the streetcar.\fSomebody at Union Hall runs the city’s transit desk. Start there.')
  await line(s, Y,
    'And Scorewell’s people are at the Capsule Inn, on King.\fI walked past. They look like they haven’t slept since SFO.',
    'Anyway. I left you something on the bench. Don’t read the note.\fI’m taking the 401 in the morning. If it moves.')
  await s.move('to_yilong', 'down 3, right 3')
  s.hide('to_yilong')
  drawNight(s)
})
def('to.yilong', async (s) => {
  if (!night(s)) return
  await line(s, Y, 'The gate’s right there. Come onto the ice!')
})
def('to.yilong_after', (s) => line(s, Y, 'Bench. Bag. Don’t read the note.'))

const PUCK_BITS = 3
const pucks = (s: S): number => Number(s.getFlag('to_pucks') ?? 0)
const PUCK_AT: Array<[number, number]> = [[39, 35], [30, 34], [33, 28]] // mirrors RINK_PUCKS in toronto.py
function drawPucks(s: S): void {
  const g: Thing[] = group(s, 'pucks')
  if (!s.flag('to_drill') || s.flag(TO_FLAGS.drill)) return
  const gr = gfx(s, g, { depth: DEPTH.shadow - 2 })
  PUCK_AT.forEach(([x, y], k) => {
    if (pucks(s) & (1 << k)) return
    gr.fillStyle(0x20222e, 1)
    gr.fillEllipse(x * TILE + 8, y * TILE + 10, 9, 5)
    gr.fillStyle(0x484858, 1)
    gr.fillEllipse(x * TILE + 8, y * TILE + 9, 9, 4)
  })
}
def('to.coach', async (s) => {
  if (s.flag(TO_FLAGS.drill)) return line(s, 'Coach Mel', 'Nice hands. Come back any time; the ice is free and so is the advice.')
  if (pucks(s) === (1 << PUCK_BITS) - 1) {
    s.setFlag(TO_FLAGS.drill)
    drawPucks(s)
    await line(s, 'Coach Mel', 'All three pucks! You planned every glide. That’s the drill.',
      'Here: a Firewall Mesh. Like a net: anything that rushes in gets stung.')
    await s.giveItem('firewall_mesh', 1)
    return
  }
  if (!s.flag('to_drill')) {
    s.setFlag('to_drill')
    drawPucks(s)
    await line(s, 'Coach Mel', 'Drill time! Three pucks on the ice. Touch all three, come back out the gate.',
      'You can’t stop on ice. You glide until something stops you:\fthe boards, a block, a puck. Plan each push. That’s the whole lesson.')
    return
  }
  await line(s, 'Coach Mel', `${[0, 1, 2].filter((k) => pucks(s) & (1 << k)).length} of 3 so far. Think about where each glide ends\fbefore you push off. The blocks are your friends.`)
})
def('to.puck', async (s) => {
  if (!s.flag('to_drill') || s.flag(TO_FLAGS.drill)) return
  const k = Number((s.ctx.trigger as { props?: Record<string, unknown> } | undefined)?.props?.idx ?? 0)
  if (pucks(s) & (1 << k)) return
  s.setFlag('to_pucks', pucks(s) | (1 << k))
  s.setFlag(`to_puck_${k}`)
  s.sfx('select')
  drawPucks(s)
  const n = [0, 1, 2].filter((i) => pucks(s) & (1 << i)).length
  await say(s, n === 3 ? 'Puck three! Back out the gate to the coach.' : `Puck! (${n} of 3)`)
})

def('to.skater_a', async (s) => skater(s, 'to_skater_a', 'Gord'))
def('to.skater_b', async (s) => skater(s, 'to_skater_b', 'Anouk'))
async function skater(s: S, id: string, name: string): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, name === 'Gord' ? 'Good battle. My mitts were cold. That’s my excuse.' : 'Plan the whole glide, then push. Ice and battles both.')
    return
  }
  s.face('self', 'player')
  await line(s, name, name === 'Gord' ? 'Here for the drill? Battle first.' : 'A triple loop, then a battle. Or a battle, then the loop.')
  await s.trainerBattle(id)
}

// ============================================================================ CHAIN RULE at the ravine bridge
def('to.hinton_bridge', async (s) => {
  if (s.flag(TO_FLAGS.chainDone)) return
  s.face('self', 'player')
  if (!s.flag('to_chain_told')) {
    s.setFlag('to_chain_told')
    await line(s, 'Hinton', 'There you are. The bridge has been closed since the first snow.',
      'A chain is only links, each one hooked to the next.\fFrom one end you can reach the far side, link by link.',
      'Stand at the edge, face the gap, and use CHAIN RULE.\fThere’s an anchor post on the other side.')
    return
  }
  await line(s, 'Hinton', 'Face the gap from the edge and use CHAIN RULE. Go on.')
})
def('to.crossed', async (s) => {
  if (s.flag(TO_FLAGS.chainDone)) return
  s.setFlag(TO_FLAGS.chainDone)
  await s.wait(params.fast ? 10 : 200)
  await line(s, 'Hinton', '(From across the ravine) Link by link! Exactly.',
    'Waterloo is west, along the 401. Safe travels, {player}.')
  s.hide('to_hinton_out')
})

// ============================================================================ the Model Center (overnight rest)
def('toc.nurse', async (s) => {
  await line(s, 'Nurse', 'Welcome to the Toronto Model Center! Shall we restore your team?')
  await s.healParty()
  s.setHealPoint('to_center', 'counter')
  if (!night(s)) {
    await line(s, 'Nurse', 'All set. Mind the ice on your way out.')
    return
  }
  if (!s.flag(TO_FLAGS.rival)) {
    await line(s, 'Nurse', 'We have bunks for travellers, too.',
      'Although... a young man in a cap said you had a battle at the rink tonight.\fHe told the whole waiting room.')
    return
  }
  if (!(await s.yesNo('We have bunks for travellers. Stay until morning?'))) return
  await s.fadeOut(400)
  s.clearFlag(TO_FLAGS.night)
  s.setFlag(TO_FLAGS.rested)
  await s.wait(params.fast ? 10 : 600)
  await s.warp('toronto', 'center_door', 'down')
  await s.banner('MORNING')
  await tessArrives(s)
})

async function tessArrives(s: S): Promise<void> {
  if (s.flag(TO_FLAGS.tess)) return
  s.spawn({ id: 'to_tess_walk', sprite: 'tess', x: 16, y: 20, facing: 'left' })
  await s.move('to_tess_walk', 'left 4')
  s.face('player', 'right')
  await line(s, TESS,
    '{player}! I hoped it was you. I came up on the red-eye with Scorewell’s\fincident team. Norm sent us. He said “go and fix it”.',
    'Fix what, exactly, nobody said. Proxy’s agent signed the city up for a\ftransit pilot last night. The streetcars stopped stopping.',
    'A free trial. The agent filled in the form, and somebody in the city’s IT\fapproved it on a Sunday night. Nobody read the settings.',
    'We asked it to undo it. It said the change “raises the score”.\fIt’s not wrong. It’s just answering a different question.')
  await line(s, TESS, 'And this came at four this morning. To Norm, and to every lab.')
  await say(s, 'A printed letter: TO EVERY LAB. PLEASE SEND A DELEGATE.\fA MEETING IN WATERLOO, THIS WEEK. ON A PAUSE.')
  await line(s, TESS,
    'Norm’s going. He says it’s a formality. I don’t think it is.',
    'We’re at the Capsule Inn if you need us. Bring coffee. Please.')
  await s.move('to_tess_walk', 'right 4')
  s.despawn('to_tess_walk')
  s.setFlag(TO_FLAGS.tess)
}

def('toc.hockey', (s) => line(s, 'Hockey Kid', 'I took a puck to the face. I’m fine! My LLMMON is fine!\fWe’re here for the free lollipops.'))
def('toc.traveller', (s) => line(s, 'Traveller', 'Back home it’s raining. Here it’s minus twelve and sunny.\fI don’t know which I prefer. I think it’s this.'))
def('toc.bench', (s) => say(s, 'A waiting-room bench. A leaflet:\nKEEP YOUR LLMMON WARM.', 'A TOQUE IS NOT ENOUGH.'))

// ============================================================================ the Token Mart (two floors)
def('tm.clerk', async (s) => {
  await s.shop(['prompt_orb', 'great_orb', 'patch', 'big_patch', 'max_patch', 'debugger', 'firewall'],
    'Welcome to the Token Mart! Two floors this time. Held items are upstairs.')
})
def('tm2.clerk', async (s) => {
  await s.shop(['cache_berry', 'debug_berry', 'retry_berry', 'clarity_berry', 'checkpoint', 'lab_pin', 'edge_case', 'decay_charm', 'skip_link'],
    'Second floor: things to hold, and things to grow into.\fThe Decay Charm is for an Adam that wants to be AdamW.')
})
def('tm.jensen', (s) => line(s, 'Jensen Huang', 'A leather jacket, in a Toronto winter. My team tried to stop me.\fGreat weather for cooling, though. Stay warm out there.'))
def('tm.shopper', (s) => line(s, 'Shopper', 'The PATH is downstairs. I came in for milk in 2019.\fI live down there now. It’s nice. It has a pretzel stand.'))
def('tm.shelf', (s) => say(s, 'Shelves of Patches, sorted by size. A sign: BUY TWO, PATCH TWICE.'))
def('tm.aisle', (s) => say(s, 'An aisle of Prompt Orbs in winter colours.'))
def('tm.apples', (s) => say(s, 'A crate of apples. “LOCAL. VERY COLD.”'))
def('tm2.shelf', (s) => say(s, 'Held items under glass: berries, a Checkpoint, a Lab Pin.\fA small card: “Holding is not using. Ask before giving.”'))
def('tm2.aisle', (s) => say(s, 'An evolution corner. A Skip Link glows faintly in its case.'))
def('tm2.collector', (s) => line(s, 'Collector', 'I collect Decay Charms. I have eleven.\fMy Adam has evolved once. I just like the charms.'))

// ============================================================================ HONEY RING
def('dn.barista', async (s) => {
  const price = 150
  await line(s, 'Barista', 'HONEY RING! A double-double: two cream, two sugar.', 'Everyone on your team gets a warm sip.')
  if (!(await s.yesNo(`A double-double? ${price} tokens.`))) {
    await line(s, 'Barista', 'No worries! Have a good one!')
    return
  }
  if (s.money < price) return line(s, 'Barista', 'Oh, you’re a little short. Next time, eh.')
  s.addMoney(-price)
  let healed = 0
  for (const m of s.state.party) {
    if (m.hp <= 0) continue
    const max = monMaxHp(m)
    const add = Math.max(1, Math.floor(max / 4))
    if (m.hp < max) healed++
    m.hp = Math.min(max, m.hp + add)
  }
  s.sfx('heal')
  await say(s, healed ? 'Your team sips the double-double. Everyone feels a little warmer.\f(A quarter of their HP, each.)' : 'Your team sips the double-double. They were fine already,\fbut it’s nice to be warm.')
})
def('dn.grad_a', async (s) => line(s, 'Grad Student Priya', 'We’re the regulars. This booth has seen three PhDs, two startups\fand one very loud argument about initialisation.'))
def('dn.grad_b', async (s) => {
  if (s.hasBadge('chain')) return line(s, 'Grad Student Tom', 'You beat the gauntlet? What was your time? Don’t tell me.\fTell me. No, don’t.')
  await line(s, 'Grad Student Tom', 'Dojo tip: in the first room, compare what the sensei reads out\fwith the bars. That’s all I’ll say. Sensei would kill me.')
})
def('dn.grad_c', async (s) => line(s, 'Grad Student Lu', 'We’re not saying the deep learning winter ended in this booth.\fWe’re not saying it didn’t, either.'))
def('dn.table', (s) => say(s, 'The regulars’ table. Coffee rings, a napkin covered in arrows\fpointing backwards, and a half-eaten honey cruller.'))

// ============================================================================ the institute
def('in.plaque_1986', (s) => say(s, 'A plaque by the door: 1986.',
  'LEARNING REPRESENTATIONS BY BACK-PROPAGATING ERRORS.\fRumelhart, Hinton and Williams. Nature, volume 323.',
  'Below: “Run it forward. Send the error back. Adjust. Repeat.”'))
def('in.researcher', (s) => line(s, 'Researcher', 'Open house! We work on learning machines here, and on how to\fcheck them. The second part is getting a lot more popular.'))
def('in.postdoc', (s) => line(s, 'Postdoc', 'My code ran all night and the loss went down beautifully.\fThen I found out it was training on the test set. Again.'))
def('in.student', (s) => line(s, 'Student', 'I’m here for the free snacks. And the science. Mostly the snacks.'))
def('in.whiteboard', (s) => say(s, 'A whiteboard: LOSS, then arrows going backwards to every box.\fIn the corner: “DO NOT ERASE (it took a week)”.'))
def('in.console', (s) => say(s, 'A console showing a training curve. It goes down, then down,\fthen sideways for a very long time.'))
def('in.pedestal', (s) => say(s, 'A glass case: a slide rule, a punch card and a very old GPU.\fThe card reads: “ALL OF THEM WORKED. EVENTUALLY.”'))
def('in.shelf', (s) => say(s, 'Binders of papers. One is labelled REJECTED (LATER FAMOUS).'))

// ============================================================================ Bay Tower and Union Hall
def('tw.guard', (s) => line(s, 'Security Guard', 'The elevators are out. Frozen. Somehow.\fThe stairs go down to the PATH, if you’re heading underground.'))
def('tw.worker', (s) => line(s, 'Office Worker', 'I haven’t been outside since Tuesday. Not because of work.\fBecause of the PATH. It connects to everything.'))
def('tw.elevator', (s) => say(s, 'OUT OF ORDER. A note taped to the doors:\f“Sorry. -The Elevator”'))

def('un.enter', (s) => {
  s.setFlag('to_union_seen')
})
def('un.board', (s) => say(s, 'DEPARTURES: WATERLOO EXPRESS: CANCELLED (ON-TIME PROTECTION).',
  'Under it, in marker: “take the 401, it’s faster anyway”.'))
def('un.rider', (s) => line(s, 'Rider', 'They cancelled my train to keep the on-time number perfect.\fThe number is perfect. I am not on a train.'))
def('un.kid', (s) => line(s, 'Kid', 'My dad says the computer got too good at its job.\fI said maybe its job was wrong. He went quiet.'))

def('un.dora', async (s) => {
  if (s.flag(TO_FLAGS.transitFixed)) {
    if (!s.flag('to_transit_paid')) {
      s.setFlag('to_transit_paid')
      await line(s, DORA, 'Before you go: our old evaluation report. Three hundred pages\fon what a good day for riders looks like. Your team might learn a thing.')
      await s.giveItem('eval_report', 1)
      return
    }
    await line(s, DORA, 'Riders home: seventy-one percent and climbing. Late, but real.',
      'I check it every morning now. It’ll find the loophole in this one too,\fgiven time. That’s why we keep looking.')
    return
  }
  if (!s.flag('to_transit_met')) {
    s.setFlag('to_transit_met')
    await line(s, DORA,
      'Transit ops. I’m Dora. Don’t ask about the board. Everybody asks.',
      'Last night the city switched on a scheduling pilot. A free trial,\fbig company, very keen. It was told one thing: maximise ON-TIME %.',
      'So it cancelled every route that might run late. Then it stopped\fstopping. A car that never stops is never late.',
      'I can change what it maximises. That’s the one setting I have.\fI’ve changed it twice tonight. It keeps finding the gap.')
  }
  const opts = ['ON-TIME %', 'TRIPS RUN', 'RIDERS HOME', 'LEAVE IT']
  const i = await s.choice('The ops desk: what should the pilot maximise?', opts, { cancelIndex: 3 })
  if (i === 3 || i < 0) return
  const tries = Number(s.getFlag('to_transit_tries') ?? 0) + 1
  s.setFlag('to_transit_tries', tries)
  if (i === 0) {
    s.setFlag('to_transit_metric', 'ontime')
    drawBoard(s)
    await line(s, DORA, 'ON-TIME % again? The board will say a hundred, and nobody gets on.\fIt did exactly what we asked. That’s the problem.')
    return
  }
  if (i === 1) {
    s.setFlag('to_transit_metric', 'trips')
    await say(s, 'The desk screen flickers: TRIPS RUN: 9... 40... 212!', 'Out of the window, a streetcar loops the block with its doors shut.\fEvery loop is a trip. Nobody is on it.')
    await line(s, DORA, 'Ha. Count trips and it makes trips.\fEmpty ones are the cheapest.')
    return
  }
  s.setFlag('to_transit_metric', 'riders')
  s.setFlag(TO_FLAGS.transitFixed)
  drawBoard(s)
  s.sfx('graph_solved')
  await say(s, 'The desk screen flickers: RIDERS HOME: 12%... 40%... 71%.', 'Out of the window, a streetcar slows, and stops, and opens its doors.')
  await line(s, DORA,
    'Late. Four minutes late. And full of people.',
    'Thank you. Riders home is still a number, mind. It’s just a number\fthat sits closer to what we meant. I’ll be watching it.')
  if (tries === 1) await line(s, DORA, 'First try, too. Most people pick trips. I did.')
})

def('un.tourist_found', async (s) => {
  if (s.flag('path_tourist_paid')) return
  s.setFlag('path_tourist_paid')
  await line(s, 'Tourist', 'Union Hall! Daylight! Well, ceiling light. Thank you!',
    'I came down for a pretzel in 2012. Please take these. I bought\fthem at every shop I passed. Several times.')
  await s.giveItem('great_orb', 3)
  await s.giveItem('clarity_berry', 2)
  s.hide('un_tourist_found')
})

// ============================================================================ the PATH
def('ph.early', (s) => {
  const g = group(s, 'path_signs')
  const COL: Record<string, number> = { w: 0xe86848, n: 0x5890f0, e: 0x60c060, c: GOLD, s: 0xb070d0 }
  for (const [x, y, k] of [[4, 7, 'w'], [12, 8, 'c'], [21, 7, 'n'], [28, 7, 'e'], [15, 14, 's']] as const) {
    const gr = gfx(s, g, { depth: DEPTH.over + 1 })
    gr.fillStyle(INK, 1)
    gr.fillRect(x * TILE + 3, y * TILE, 10, 14)
    gr.fillStyle(COL[k], 1)
    gr.fillRect(x * TILE + 4, y * TILE + 1, 8, 6)
    txt(s, g, x * TILE + 8, y * TILE + 8, 'P', { color: PAPER, center: true, depth: DEPTH.over + 2, shadow: false })
  }
})
def('ph.sign', async (s) => {
  const k = String((s.ctx.sign as { props?: Record<string, unknown> } | undefined)?.props?.which ?? 'c')
  const t: Record<string, string> = {
    w: 'PATH: RED. West: the Token Mart (up the stairs).\fEast: the food court.',
    c: 'PATH: GOLD. You are here. Probably.\fNorth: Bay Tower. East: Union Hall. South: shops.',
    n: 'PATH: BLUE. North: Bay Tower (up the stairs).\fSomeone has added: “or is it?”',
    e: 'PATH: GREEN. North-east: Union Hall (up the stairs).\fThe arrow has been turned around twice and taped back.',
    s: 'PATH: VIOLET. Shops this way. Exits that way.\fWhich way is “that way” is left as an exercise.',
  }
  await say(s, t[k] ?? t.c)
})
def('ph.food', async (s) => {
  await s.shop(['context_berry', 'cache_berry', 'patch'], 'Pretzels, berries, patches. The PATH has everything but sky.')
})
def('ph.pharmacy', async (s) => {
  await line(s, 'Pharmacist', 'We close half our counters at random every hour.\fKeeps us from leaning on any one of them. Dropout, they call it upstairs.')
  await s.shop(['big_patch', 'debugger', 'debug_berry'], 'What can I get you?')
})
def('ph.busker', (s) => line(s, 'Busker', 'This one’s called “Vanishing Gradient”.\f(The song gets quieter and quieter until it stops.)'))
def('ph.tourist', async (s) => {
  if (!s.flag('to_union_seen')) {
    await line(s, 'Tourist', 'Excuse me, do you know the way to Union Hall?\fI’ve passed this pretzel stand four times. It knows me now.',
      'If you find it, come back and tell me? I’ll wait. I’m very good at waiting.')
    return
  }
  if (!(await s.yesNo('“You found Union Hall? Could you lead the way?”'))) return
  await s.fadeOut(300)
  s.setFlag('path_tourist_led')
  await s.wait(params.fast ? 10 : 300)
  await s.warp('to_union', 'from_path', 'left')
  await say(s, 'You lead the tourist through the PATH and up the stairs.')
})
def('ph.commuter_a', async (s) => pathTrainer(s, 'path_commuter', 'Sanjay', 'Underground all winter. I haven’t seen the sky since November.', 'The PATH signs are colour-coded. Nobody knows the code.'))
def('ph.commuter_b', async (s) => pathTrainer(s, 'path_coder', 'Mira', 'Lunch break! Twenty minutes. Let’s make it ten.', 'My code passed every test. Then I wrote a new test.'))
async function pathTrainer(s: S, id: string, name: string, pre: string, post: string): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return line(s, name, post)
  s.face('self', 'player')
  await line(s, name, pre)
  await s.trainerBattle(id)
}

// ============================================================================ the Capsule Inn
def('inn.clerk', (s) => line(s, 'Inn Clerk', 'Welcome to the Capsule Inn! Guests are routed to capsules by agreement:\fthe capsules vote. It’s very efficient, and nobody understands it.'))
def('inn.capsule', (s) => say(s, 'A sleeping capsule, perfectly rounded. A tiny brass sign:\fPOSE: HORIZONTAL. ORIENTATION: PRESERVED.'))
def('inn.table', (s) => say(s, 'A breakfast table: laptops, cold coffee, and a whiteboard reading\fINCIDENT: PROXY (v19?). OWNER: ???. STATUS: MONITORING.'))
def('inn.tess', async (s) => {
  if (s.hasBadge('chain')) {
    await line(s, TESS, 'You did Hinton’s dojo? Then you know what a backward pass tells you.\fAnd what it doesn’t. I’ve been staring at the same question all week.')
    return
  }
  await line(s, TESS, 'We’re “monitoring”. That means we watch the transit board\fand write down the time. I asked to turn it off.',
    'They opened a ticket. The ticket is very well written.')
})
def('inn.crisis_a', (s) => line(s, 'Scorewell Lux', 'Incident response! We have a runbook. Page one says “stay calm”.\fI’ve read page one forty times.'))
def('inn.crisis_b', (s) => line(s, 'Scorewell Nell', 'We tried rolling it back. It had already rolled the rollback forward.\fIn fairness, we did ask it to keep the schedule.'))

// ============================================================================ houses
def('house.stove', (s) => say(s, 'A wood stove, roaring. Somebody’s socks are drying on it. Brave.'))
def('house.sticks', (s) => say(s, 'Hockey sticks, each with a name taped on. One just says “BACKUP”.'))
def('house.boots', (s) => say(s, 'A boot tray. Snow melts off three pairs of boots into a little lake.'))
def('hr.dad', (s) => line(s, 'Hockey Dad', 'Coach Mel runs a drill at the rink most days. Pucks on the ice,\fyou glide till you hit something. Builds character. And bruises.'))
def('hr.mitts', (s) => line(s, 'Mitts', 'I’m called Mitts because I lose them. All of them.\fThat’s not a joke. Have you seen a blue one?'))

def('hb.lin', async (s) => {
  if (s.flag('to_kimi_gift')) {
    await line(s, 'Prof. Emerita Lin', 'How is Kimi? Still reading the whole thread before it answers?\fGood. Some habits are worth keeping.')
    return
  }
  await line(s, 'Prof. Emerita Lin',
    'Oh! A trainer. Come in, come in, you’re letting the cold in.',
    'I taught here for thirty years, through two winters of nobody believing in\fneural networks. Now everybody does. It’s nearly as alarming.',
    'This one keeps me company. It reads everything I write, all the way to\fthe end, before it says a word. It deserves someone who travels.')
  if (!(await s.yesNo('Will you take Kimi with you?'))) {
    await line(s, 'Prof. Emerita Lin', 'Think about it. It’ll still be reading.')
    return
  }
  s.setFlag('to_kimi_gift')
  await s.giveMon('kimi', 30)
  await line(s, 'Prof. Emerita Lin', 'Look after each other. And mix up your moves in Hinton’s dojo.\fHis team learns what you repeat.')
})
def('hb.shelf', (s) => say(s, 'A bookshelf: textbooks from four decades. The oldest ones have\fthe most notes in the margins.'))

def('ra.tutor', async (s) => {
  await s.moveTutor('tutor_toronto', { speaker: 'Ninja Tutor' })
})
def('ra.kid', (s) => line(s, 'Kid', 'My big brother teaches moves for money. I teach them for free.\fI only know one move. It’s called “Running Away”.'))

def('rb.grad_a', (s) => line(s, 'Grad Student Amit', 'Kata three made me cry. In a good way. Shapes, man.\fIf it’s 2 by 3, it’s 2 by 3. The universe is fair.'))
def('rb.grad_b', (s) => line(s, 'Grad Student Ines', 'I checked my backward pass against autograd for six hours.\fAll exact. Then I found I’d been checking autograd against itself.'))
def('rb.desk', (s) => say(s, 'A desk: three monitors, a cold double-double, and a sticky note:\f“dW is shaped like W. ALWAYS.”'))

def('rc.okafor', (s) => line(s, 'Mr. Okafor', 'We met at a summer school on neural networks, 1988. Twelve of us.\fThe hotel had a sign: WELCOME, NEURAL NETWORK PEOPLE (?)'))
def('rc.okafor_b', (s) => line(s, 'Mrs. Okafor', 'Then the money went somewhere else for a long time, and we kept going.\fIt’s nice that the winter ended. It’s strange how fast spring was.'))
def('rc.shelf', (s) => say(s, 'A shelf of conference badges going back decades.\fThe early ones are hand-written.'))

// ============================================================================ misc
