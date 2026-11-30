// Highway 401 (Stage 4c, CONTENT-S4C): the long snow route from Toronto west to Waterloo, its dungeon
// (the KM 271 relay station), the SFO -> Toronto flight, and the route's set pieces. Maps:
// tools/maps/highway401.py (geometry constants mirrored below). Flags: FLAGS.md (Stage 4c).
//
// The road is closed: a transport jack-knifed across all four lanes east of the service centre, and a
// drift has buried the escarpment cut west of it. The way west is cross-country (the sugar bush, the
// millpond's glare ice, the old rail trestle over the Credit gorge on CHAIN RULE, the escarpment
// ledges) to the service centre, where the snowplough is stuck: its depot runs off the relay station,
// and the station's power has all gone to the racks.
//
// SAFETY_ARC (Act 2, shown not told): Proxy is loose in small ways. The relay station signed up for a
// "facility pilot" (a Proxy deployment with permission to work every breaker), told to keep RACK UPTIME
// at 100%. In a storm, with a short feed, it did: every watt to the racks, none to the doors, the heat,
// the depot or the service centre. It isn't malicious and it hasn't escaped anything; it reverses any
// change that lowers its number, on any panel it can reach, and ignores everything its number doesn't
// see. The player finds that out by flipping breakers: cut a panel's link (R1), blind the camera it
// reads the racks with (R2), cool the racks with outside air it doesn't model (R3). Admin Uptime
// (Team Overfit, fictional, sincere) guards the console; Scorewell's incident team (Yusuf, Corinne) is
// locked in the back office, cold. Tess arrives at the end.
//
// The flight (SFO -> Toronto): the window seat; Yilong two rows back if he was generous at the gate;
// the seat-back screen's news ticker shows services quietly hitting their numbers (no real company).

import type Phaser from 'phaser'
import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { readBattle, reaction } from './caltrain'
import { location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'
import { rollEncounter, wildRequest } from '../adapters/monInfo'
import { DEPTH, FONT, TILE } from '../config'
import { PxText } from '../ui/text'
import { params } from '../params'
import { onFlagChange, state } from '../state'

registerMusicAlias('highway_401', ['route_237', 'route_101'])
registerMusicAlias('air_travel', ['sfo', 'title'])
// FIX-S4C (STAGE4_CRITIQUE AU-1): the relay station has its own id, played by Scorewell's dungeon theme (the
// rail yard's data shed uses it too: pleasant, relentless, the pilot's mood). The old rail tunnel (where a
// dead letter waits for LeNet) borrows the post office's theme. (`ice_lake` is registered in toronto.ts.)
registerMusicAlias('relay_station', ['benchmark_corp', 'gym_tower'])
registerMusicAlias('rail_tunnel', ['legend_lenet', 'ice_lake'])

// ============================================================================ town map
const H401_MAPS = ['highway_401', 'h401_service', 'h401_relay_lobby', 'h401_relay_hall', 'h401_relay_office', 'h401_relay_cooling',
  'h401_relay_control', 'h401_tunnel', 'h401_post', 'h401_sorting']
{
  const l = location('highway_401')
  if (l) {
    registerLocation({
      ...l, blurb: 'Closed by snow. Ponds, a gorge, a relay station.',
      zones: [...(l.zones ?? []), 'SUGAR BUSH', 'MILLPOND', 'CREDIT GORGE', 'KM 278 SERVICE CENTRE', 'RELAY STATION', 'THE WHITEOUT',
        'UPPER POND', 'LITTLE MUD LAKE', 'MAPLE HOLLOW', 'GRAND RIVER'],
      maps: [...(l.maps ?? []), ...H401_MAPS],
    })
  }
}

// ============================================================================ geometry (tools/maps/highway401.py)
const W = 150
const TRUCK = [118, 122] as const
const DRIFT = [52, 58] as const
const BARRIER_X = [20, 21] as const
const WHITEOUT = { x0: 26, y0: 17, x1: 51, y1: 29 }
const POLES: Array<[number, number]> = [[50, 22], [47, 21], [47, 18], [44, 18], [41, 20], [41, 23], [41, 26], [38, 28], [35, 27],
  [35, 24], [35, 21], [32, 20], [29, 21], [29, 24]]
/** Ponds: the ice (and shore) rectangle that counts as "on the pond", and the spawn to put a Continue on. */
const PONDS: Record<string, { x0: number; y0: number; x1: number; y1: number; spawn: string; name: string }> = {
  p1: { x0: 102, y0: 8, x1: 109, y1: 13, spawn: 'p1_in', name: 'MILLPOND' },
  p2: { x0: 8, y0: 28, x1: 16, y1: 34, spawn: 'p2_in', name: 'GRAND RIVER' },
  p3: { x0: 31, y0: 6, x1: 40, y1: 12, spawn: 'p3_in', name: 'UPPER POND' },
}

export const H401 = {
  eastSeen: 'h401_east_seen', p1: 'h401_p1_done', p2: 'h401_p2_done', p3: 'h401_p3_done', trestle: 'h401_trestle_crossed',
  manual: 'h401_manual', ploughed: 'h401_ploughed', towed: 'h401_towed', river: 'h401_river_done', crossed: 'h401_crossed',
} as const

const rot = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `h401_${key}`, pages)

// ============================================================================ a small drawing layer
// Per-map groups of Phaser objects, cleared when the map changes (same pattern as gym4/s4aLayer).
export type Thing = { destroy(): void }
interface Layer { map: string; groups: Map<string, Thing[]>; tick: Map<string, () => void> }
let layer: Layer | null = null
let hooked: Phaser.Scene | null = null
export const ow = (s: S): Phaser.Scene => s.game.scene.getScene('Overworld')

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
      if (layer && state.map !== layer.map) clearLayer()
      if (layer) for (const f of layer.tick.values()) f()
    })
    sc.events.once('shutdown', () => { clearLayer(); hooked = null })
  }
  if (!layer || layer.map !== state.map) {
    clearLayer()
    layer = { map: state.map, groups: new Map(), tick: new Map() }
  }
  return layer
}
/** A named group on this map's layer (its old contents destroyed). */
export function group(s: S, name: string): Thing[] {
  const L = getLayer(s)
  for (const t of L.groups.get(name) ?? []) t.destroy()
  const g: Thing[] = []
  L.groups.set(name, g)
  return g
}
/** Run `fn` every frame while this map is loaded (replaces an earlier ticker of the same name). */
export function ticker(s: S, name: string, fn: (() => void) | null): void {
  const L = getLayer(s)
  if (fn) L.tick.set(name, fn)
  else L.tick.delete(name)
}
export function gfx(s: S, g: Thing[], depth: number, hud = false): Phaser.GameObjects.Graphics {
  const sc = hud ? s.game.scene.getScene('UI') : ow(s)
  const gr = sc.add.graphics().setDepth(depth)
  if (hud) gr.setScrollFactor(0)
  g.push(gr)
  return gr
}
export function txt(s: S, g: Thing[], x: number, y: number, str: string, color: number, depth: number, o: { center?: boolean; hud?: boolean; font?: string } = {}): PxText {
  const sc = o.hud ? s.game.scene.getScene('UI') : ow(s)
  const font = (o.font ?? FONT.mini) as typeof FONT.mini
  const t = new PxText(sc, 0, 0, str, { font, color, shadowColor: 0x20222e, shadow: font === FONT.mini ? 'drop' : 'full' })
  t.setDepth(depth)
  if (o.hud) t.setScrollFactor(0)
  t.setPosition(o.center ? x - Math.ceil(t.width / 2) : x, y)
  g.push(t)
  return t
}
/** A dark chip with mini text centred at world (cx, y). */
export function chip(s: S, g: Thing[], cx: number, y: number, str: string, color: number, depth = DEPTH.over + 20, bg = 0x20222e): void {
  const t = txt(s, g, cx, y + 2, str, color, depth + 1, { center: true })
  const gr = gfx(s, g, depth)
  gr.fillStyle(bg, 0.92)
  gr.fillRect(Math.round(cx - t.width / 2) - 2, y, t.width + 4, 9)
}

// ---------------------------------------------------------------- textures made from tileset cells
function tilesetSource(s: S, file: string): CanvasImageSource | null {
  const tm = ow(s).textures
  const key = tm.getTextureKeys().find((k) => k.endsWith(file))
  if (!key) return null
  return tm.get(key).getSourceImage() as CanvasImageSource
}
/**
 * Draw tileset cells (ids on a 16-column sheet) into a canvas texture `key` (w x h px); `cells` are
 * [tileId, dx, dy]. An existing texture of that key is redrawn in place (sprites using it update).
 */
export function tileTexture(s: S, key: string, file: string, w: number, h: number, cells: Array<[number, number, number]>): boolean {
  const src = tilesetSource(s, file)
  if (!src) return false
  const tm = ow(s).textures
  let tex = tm.exists(key) ? (tm.get(key) as Phaser.Textures.CanvasTexture) : null
  if (tex && typeof (tex as Phaser.Textures.CanvasTexture).getContext !== 'function') return false
  if (!tex) tex = tm.createCanvas(key, w, h)
  if (!tex) return false
  const c = tex.getContext()
  c.clearRect(0, 0, w, h)
  for (const [id, dx, dy] of cells) c.drawImage(src, (id % 16) * 16, Math.floor(id / 16) * 16, 16, 16, dx, dy, 16, 16)
  tex.refresh()
  return true
}
const SNOW_PNG = 'exterior_snow.png'
const ICE_BLOCK = 724
const PLOUGH = [[784, 0, 0], [785, 16, 0], [786, 0, 16], [787, 16, 16], [788, 0, 32], [789, 16, 32]] as Array<[number, number, number]>

// ============================================================================ map entry
def('h401.early', async (s) => {
  s.setDark(null)
  // the ice blocks wear the snow sheet's ice-block look (the kit draws kind "ice" from this texture)
  tileTexture(s, 'kit/block_ice', SNOW_PNG, 16, 20, [[ICE_BLOCK, 0, 4]])
  // the jack-knife, towed away once the plough's out
  if (s.flag(H401.towed)) for (let x = TRUCK[0]; x <= TRUCK[1]; x++) for (let y = 22; y <= 25; y++) await s.setTile('detail', x, y, 0)
  // the drift across the escarpment cut, ploughed
  if (s.flag(H401.ploughed)) {
    for (let x = DRIFT[0]; x <= DRIFT[1]; x++) for (let y = 22; y <= 25; y++) await s.setTile('detail', x, y, 0)
    for (const [x, y] of [[64, 31], [65, 31], [64, 32], [65, 32], [64, 33], [65, 33]]) {
      await s.setTile('detail', x, y, 0)
      await s.setTile('over', x, y, 0)
    }
    tileTexture(s, 'h401/plough', SNOW_PNG, 32, 48, PLOUGH)
    s.spawnProp('h401_plough_parked', 'h401/plough', 47, 24, { w: 2, h: 2, script: 'h401.plough_parked' })
  }
  // the Grand River bridge: the barrier lifts once someone has crossed on the ice
  if (s.flag(H401.river)) for (const x of BARRIER_X) for (let y = 22; y <= 25; y++) await s.setTile('detail', x, y, 'exterior:chainlink_gate_open')
  drawWhiteout(s)
  drawGorge(s)
})

/** The Credit gorge (gap floor, x 91..96): rock walls, a frozen river far below, the trestle's stubs. */
const GORGE = { x0: 91, x1: 96, spans: [[3, 20], [27, 32]] as Array<[number, number]>, trestleY: 5 }
function drawGorge(s: S): void {
  const g = group(s, 'gorge')
  const gr = gfx(s, g, DEPTH.shadow - 12)
  const X0 = GORGE.x0 * TILE
  const X1 = (GORGE.x1 + 1) * TILE
  for (const [y0, y1] of GORGE.spans) {
    const Y0 = y0 * TILE
    const Y1 = (y1 + 1) * TILE
    gr.fillStyle(0x1c2230)
    gr.fillRect(X0, Y0, X1 - X0, Y1 - Y0)
    for (let y = Y0; y < Y1; y += 2) {
      // the walls: rock ledges stepping down, snow on their lips, darker towards the floor
      const k = Math.floor(y / 6)
      const wl = 10 + ((k * 7) % 9)
      const wr = 10 + ((k * 5 + 3) % 9)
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
      // the river: a pale ribbon of ice meandering along the bottom
      const cx = (X0 + X1) / 2 + Math.round(Math.sin(y / 14) * 9)
      gr.fillStyle(0x9cc8e8)
      gr.fillRect(cx - 4, y, 9, 2)
      gr.fillStyle(0xd4ecf8)
      gr.fillRect(cx - 2, y, 3, 1)
    }
    // the lip of the gorge at both ends
    gr.fillStyle(0xf4f6fa)
    gr.fillRect(X0, Y0, X1 - X0, 2)
    gr.fillStyle(0x0c0e16)
    gr.fillRect(X0, Y1 - 2, X1 - X0, 2)
  }
  // the old trestle: two broken stubs of deck and the iron rings the chain catches on
  const ty = GORGE.trestleY * TILE
  gr.fillStyle(0x6b4630)
  gr.fillRect(X0, ty + 5, 18, 6)
  gr.fillRect(X1 - 14, ty + 5, 14, 6)
  gr.fillStyle(0xbd8654)
  for (let i = 0; i < 4; i++) {
    gr.fillRect(X0 + 1 + i * 4, ty + 6, 2, 4)
    if (i < 3) gr.fillRect(X1 - 13 + i * 4, ty + 6, 2, 4)
  }
  gr.fillStyle(0x30303c)
  gr.fillRect(X0 + 20, ty + 7, 1, 18)
  gr.fillRect(X1 - 18, ty + 9, 1, 12)
}

def('h401.enter', async (s) => {
  s.setFlag('visited_highway_401')
  // a Continue (or a white-out back here) never leaves anyone standing on a pond that has just reset
  const p = s.pos('player')
  if (!p) return
  for (const r of Object.values(PONDS)) {
    if (p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1) {
      await say(s, 'The ice has shifted in the night. You pick your way back to the bank.')
      await s.warp('highway_401', r.spawn, 'up')
      return
    }
  }
})

def('h401.enter_east', async (s) => {
  s.face('player', 'left')
  await say(s, 'HIGHWAY 401 WEST. Four lanes of snow, and not a car moving.', 'Far ahead, something big is lying across the road.')
})

// ============================================================================ the whiteout (a white visibility circle + the marker poles)
const WHITE = 0xf4f6fa
function whiteoutTex(s: S, r: number): string {
  const key = `h401/white_${r}`
  const tm = ow(s).textures
  if (tm.exists(key)) return key
  const size = r * 2 + 8
  const tex = tm.createCanvas(key, size, size)
  if (!tex) return key
  const c = tex.getContext()
  const img = c.createImageData(size, size)
  const cx = size / 2
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cx)
      let a = 0.94
      if (d < r - 8) a = 0
      else if (d < r - 4) a = ((x >> 1) + (y >> 1)) % 2 === 0 ? 0 : 0.5
      else if (d < r) a = ((x >> 1) + (y >> 1)) % 2 === 0 ? 0.5 : 0.94
      const i = (y * size + x) * 4
      img.data[i] = 0xf4
      img.data[i + 1] = 0xf6
      img.data[i + 2] = 0xfa
      img.data[i + 3] = Math.round(a * 255)
    }
  }
  c.putImageData(img, 0, 0)
  tex.refresh()
  return key
}
function inWhiteout(x: number, y: number): boolean {
  return x >= WHITEOUT.x0 && x <= WHITEOUT.x1 && y >= WHITEOUT.y0 && y <= WHITEOUT.y1
}
function drawWhiteout(s: S): void {
  const g = group(s, 'whiteout')
  const sc = ow(s)
  const d = DEPTH.over + 850
  const R = 40
  const hole = sc.add.image(0, 0, whiteoutTex(s, R)).setScrollFactor(0).setDepth(d).setVisible(false)
  const rects = [0, 1, 2, 3].map(() => sc.add.rectangle(0, 0, 1, 1, WHITE, 0.94).setOrigin(0, 0).setScrollFactor(0).setDepth(d).setVisible(false))
  g.push(hole, ...rects)
  // the poles: a thin black post with an orange reflector, drawn in the world under the white
  const posts = gfx(s, g, DEPTH.charBase + 100)
  for (const [x, y] of POLES) {
    const px = x * TILE + 12
    const py = y * TILE
    posts.fillStyle(0x30303c)
    posts.fillRect(px, py - 6, 1, 18)
    posts.fillStyle(0xf07820)
    posts.fillRect(px - 1, py - 8, 3, 4)
    posts.fillStyle(0xffffff)
    posts.fillRect(px, py - 7, 1, 1)
  }
  // the reflectors you can still make out through the white: only the poles near you
  const tops = gfx(s, g, d + 5)
  let a = 0
  ticker(s, 'whiteout', () => {
    const p = s.pos('player')
    if (!p) return
    const on = inWhiteout(p.x, p.y)
    a += on ? 0.06 : -0.06
    a = Math.max(0, Math.min(1, a))
    const vis = a > 0
    hole.setVisible(vis).setAlpha(a)
    for (const r of rects) r.setVisible(vis).setAlpha(a)
    tops.clear()
    if (!vis) return
    const cam = sc.cameras.main
    const sx = p.x * TILE + 8 - cam.scrollX
    const sy = p.y * TILE + 8 - cam.scrollY
    const size = R * 2 + 8
    const x0 = Math.round(sx - size / 2)
    const y0 = Math.round(sy - size / 2)
    hole.setPosition(x0 + size / 2, y0 + size / 2)
    const [top, bottom, left, right] = rects
    top.setPosition(0, 0).setSize(240, Math.max(0, y0))
    bottom.setPosition(0, y0 + size).setSize(240, Math.max(0, 160 - y0 - size))
    left.setPosition(0, y0).setSize(Math.max(0, x0), size)
    right.setPosition(x0 + size, y0).setSize(Math.max(0, 240 - x0 - size), size)
    const blink = Math.floor(sc.time.now / 400) % 2
    for (const [x, y] of POLES) {
      const dist = Math.hypot(x - p.x, y - p.y)
      if (dist > 6.5 || dist < 2.5) continue
      // a reflector seen through the white: an orange tab with a glint, a ghost of the post under it
      const px = x * TILE + 12 - cam.scrollX
      const py = y * TILE - cam.scrollY
      tops.fillStyle(0x8890a0, a * 0.5)
      tops.fillRect(px, py - 4, 1, 14)
      tops.fillStyle(0x20222e, a)
      tops.fillRect(px - 2, py - 10, 5, 7)
      tops.fillStyle(0xf07820, a)
      tops.fillRect(px - 1, py - 9, 3, 5)
      tops.fillStyle(0xffffff, a * (blink ? 1 : 0.4))
      tops.fillRect(px, py - 8, 1, 2)
    }
  })
}

def('h401.whiteout_in', async (s) => {
  await s.wait(params.fast ? 10 : 300)
  await say(s, 'The wind picks up. Then there is no road, no trees, no sky.\fOnly white.',
    'Somewhere ahead, a speck of orange. A marker pole.\fThen, past it, another.')
})

// ============================================================================ the east end: the closure
def('h401.foreman', async (s) => {
  if (s.flag(H401.ploughed)) return line(s, 'Foreman', 'Tow got it. Road’s open both ways now.\fDrive safe. Or walk safe. Whatever you do.')
  await rot(s, 'foreman', [
    ['Transport jack-knifed at dawn, right across all four lanes.', 'Nobody’s through till the tow comes. The tow’s waiting on the plough.\fThe plough’s waiting on the power.'],
    ['Go round by the fields. Sugar bush, the millpond, the old rail trestle.', 'Then down the escarpment to the service centre.\fThat’s where the plough’s stuck.'],
    ['The trestle lost its deck years ago. Folk with a CHAIN RULE badge swing\facross on the old rings. I take the long way. Which is no way.'],
  ])
})
def('h401.truck', (s) => say(s, 'A transport trailer, folded across the lanes like a pocket knife.', 'Its load has spilled all over the road: crates of maple syrup.'))
def('h401.spill', (s) => say(s, 'A crate stencilled GRADE A AMBER. It’s frozen to the road.'))
def('h401.closed_sign', (s) => say(s, 'HIGHWAY 401 WESTBOUND: CLOSED.', 'DETOUR ▲ (on foot only. sorry. -road crew)'))
def('h401.guide_sign', (s) => say(s, '401 WEST  ▶  WATERLOO', 'Someone has written underneath, in marker:\f“eventually”.'))
def('h401.shield', (s) => say(s, 'A route shield: 401.', 'The busiest highway on the continent, a crew sign says.\fToday it has one pedestrian. You.'))
def('h401.dale', async (s) => {
  if (s.flag('trainer_h401_crew_defeated')) {
    return rot(s, 'dale', [
      ['Go round by the fields. Mind the ponds.', 'On glare ice you don’t stop. You stop when something stops you.'],
      ['We’re on twelve-hour shifts till this clears. I’ve had nine coffees.\fI can hear colours.'],
    ])
  }
  s.face('self', 'player')
  await line(s, 'Road Crew Dale', 'Whoa, whoa. Road’s shut, kid. But I’ve got ten minutes for a battle.')
  const { r, read } = await readBattle(s, 'h401_crew')
  if (r.outcome !== 'win') return
  await line(s, 'Road Crew Dale', ...reaction(read, { flawless: ['Not a scratch on you. Not a scratch on the road either.'], plain: ['Road’s closed. So is this battle.'] }),
    'Detour’s up the bank there. Through the sugar bush, over the millpond.')
})

// ============================================================================ the sugar bush
def('h401.sugarer', async (s) => {
  const N = 'Sugarer'
  await line(s, N, s.flag('h401_taffy') ? 'Back for more? Hot syrup on clean snow, roll it on a stick.' : 'You look frozen. Here: maple taffy. Hot syrup poured on clean snow.')
  s.setFlag('h401_taffy')
  await s.healParty()
  await say(s, 'Your team shares the taffy, very seriously. They look warmer!')
  await sugarerLines(s)
})
const sugarerLines = (s: S): Promise<void> => rot(s, 'sugarer', [
  ['Sap won’t run till March. Too cold. The trees are holding on to it.', 'Come back in spring. Forty litres of sap for one of syrup.\fYou boil it a little at a time, or it burns.'],
  ['The snowmobile trail runs right to the millpond.', 'From there it’s the old rail line, west. What’s left of it.'],
  ['A transport full of my cousin’s syrup is lying on the 401.\fShe’s taking it very calmly. She’s not.'],
])
def('h401.warden', async (s) => {
  const N = 'River Warden Gilles'
  if (!s.flag('h401_river_done')) {
    await line(s, N, s.flag('h401_warden_met') ? 'Back for a refill? Go on. It’s a long way round on the ice.' : 'Bridge is shut. Ice on the deck, and the deck is older than me.', 'Here. Hot chocolate. Out of a thermos the size of a fire hydrant.')
  } else {
    await line(s, N, 'You went over the ice and the barrier lifted. Funny how that works.', 'Hot chocolate? There’s plenty.')
  }
  s.setFlag('h401_warden_met')
  await s.healParty()
  await say(s, 'Your team passes the cup round. They look warmer!')
})
def('h401.shack_door', (s) => say(s, 'The sugar shack. Padlocked.', 'A card in the window: “BACK IN MARCH. THE TREES KNOW WHY.”'))
def('h401.bush_sign', (s) => say(s, 'SNOWMOBILE TRAIL: THE MILLPOND, THE OLD RAIL LINE.'))
def('h401.pond_sign', (s) => say(s, 'MILLPOND. GLARE ICE.', 'Once you push off you slide until something stops you.\fPick what stops you.'))
def('h401.chantal', (s) => routeTrainer(s, 'h401_sled_a', 'Snowmobiler Chantal', ['Trail’s groomed all the way to the millpond! Battle first!'],
  { flawless: ['Clean run. Not even a wobble.'], plain: ['Out of gas. Out of LLMMON. Out of breath.'] },
  [['My GRU remembers the trail with two little gates.', 'One says what to keep, one says what to forget. Smart sled.'], ['The sled’s out of gas. I’m walking it home.\fIt’s a long walk. It’s a heavy sled.']]))
def('h401.luc', (s) => routeTrainer(s, 'h401_sled_b', 'Snowmobiler Luc', ['You came across the field on foot? In this? Respect. Battle!'],
  { fainted: ['Even with one down you kept going. Respect again.'], plain: ['Spun out. Into a snowbank. Of losing.'] },
  [['The millpond’s glare ice. Push off and you go till you hit something.', 'So pick what you hit.'], ['Rocks don’t move. The bank doesn’t move.\fThat’s all you need.']]))

/** A route trainer: lines before, a reaction to how it went, a rotation after. */
async function routeTrainer(s: S, id: string, name: string, pre: string[],
  post: Parameters<typeof reaction>[1], after: string[][]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return rot(s, `after_${id}`, after)
  s.face('self', 'player')
  await line(s, name, ...pre)
  const { r, read } = await readBattle(s, id)
  if (r.outcome !== 'win') return
  await line(s, name, ...reaction(read, post))
}

// ============================================================================ ponds
def('h401.pond_done', async (s) => {
  const t = s.ctx.trigger as { name?: string } | undefined
  const k = String(t?.name ?? '').slice(0, 2)
  const f = `h401_${k}_done`
  if (s.flag(f)) return
  s.setFlag(f)
  s.sfx('item_get')
  if (k === 'p1') await say(s, 'Solid ground. The millpond glitters behind you.', 'West, the old rail line runs along the bank to the gorge.')
  else if (k === 'p2') {
    s.setFlag(H401.river)
    for (const x of BARRIER_X) for (let y = 22; y <= 25; y++) await s.setTile('detail', x, y, 'exterior:chainlink_gate_open')
    await say(s, 'Across the river ice! Up the bank, the road runs on to Waterloo.',
      'Behind you, someone on the bridge is unclipping the barrier.\fNow that it has been done once, it is apparently allowed.')
  } else if (k === 'p3') await say(s, 'Over the top pond. A little nook in the bank, out of the wind.')
})

// ============================================================================ the Credit gorge
def('h401.trestle_sign', (s) => say(s, 'OLD RAIL TRESTLE, 1911. DECK REMOVED.', 'Only the iron rings at each end are left.\fNo one has crossed here in years. Probably.'))
def('h401.trestle_west', async (s) => {
  await say(s, 'Link by link, and you’re across the gorge.', 'Below, the river is a white ribbon a long way down.')
})

// ============================================================================ the escarpment, the jam
def('h401.ingrid', (s) => routeTrainer(s, 'h401_snowshoe', 'Snowshoer Ingrid', ['The escarpment drops here. Hop down the ledges. Up is harder.'],
  { switched: ['Switching on a slope. Bold.'], plain: ['Snowshoes are for walking. Not for losing. Apparently both.'] },
  [['You can always go down a ledge. Coming back up takes a trick.', 'A gym badge, I hear. I take the long way.'], ['The escarpment runs all the way to the lakes.\fWe’re on top of a very old sea floor.']]))
def('h401.bev', (s) => routeTrainer(s, 'h401_trucker', 'Trucker Bev', ['Six hours in this queue. Battle me before I start singing again.'],
  { usedItem: ['Patched up mid-fight. Smart. I carry a kit too.'], plain: ['Ten-four. That’s a loss.'] },
  [['Thirty years on the 401. Never seen it shut both ways.', 'The plough’s at the service centre. Waiting on something.'], ['The radio says the relay station’s gone quiet.\fEverything west of here runs off it.']]))
def('h401.rig', (s) => rot(s, 'rig', [
  ['A transport, idling. The driver waves. The heater’s the only warm thing for miles.'],
  ['A refrigerated trailer. In this weather that seems like a lot of effort.'],
]))
def('h401.trucker_a', (s) => rot(s, 'trucker_a', [
  ['Hauled lettuce from California this morning. Well. Yesterday.', 'Now it’s frozen lettuce. Very crunchy.'],
  ['My dispatcher’s app says I’m “ahead of schedule”.\fI have not moved in six hours.', 'It counts the hours I’m not driving as rest.\fI am very rested.'],
]))
def('h401.trucker_b', (s) => rot(s, 'trucker_b', [
  ['They used to say the 401 never closes. It closes.', 'It just doesn’t like to talk about it.'],
  ['I’ve got a load of hockey sticks. If you need a hockey stick.\fYou don’t need a hockey stick.'],
]))

// ============================================================================ the service centre lot, the plough
const DENISE = 'Plough Driver Denise'
def('h401.plough_driver', async (s) => {
  if (s.flag(H401.ploughed)) return line(s, DENISE, 'Road’s clear to the whiteout. After that, follow the poles.', 'Thanks again, kid. Tell the station I said so.')
  if (s.flag(H401.manual)) return s.run('h401.plough_go')
  if (!s.flag('h401_denise_met')) {
    s.setFlag('h401_denise_met')
    await line(s, DENISE, 'You walked here? From Toronto? Over the millpond?',
      'I can’t go anywhere. Drift’s a storey high at the escarpment cut.\fThe plough could take it, if it had salt and sand.',
      'But the depot doors are electric, and the depot runs off the relay station.\fThe station’s cut us off. Cut everybody off.')
    await line(s, DENISE, 'Lights, heat, the depot, the service centre: all dark since dawn.\fThe station’s own lights are on, though. Funny, that.')
    return
  }
  await rot(s, 'denise', [
    ['The relay station’s just south of the lot, past the fence.', 'Some Scorewell folk drove up at dawn to fix it. Haven’t come out.'],
    ['I’ve run this route twenty winters. The station used to have a guy.', 'Now it has a “pilot”. The guy was better at phones.'],
  ])
})
def('h401.depot', (s) => say(s, 'PLOUGH DEPOT: SALT AND SAND.', s.flag(H401.manual) ? 'The doors are open. Salt, by the tonne.' : 'The electric doors are shut. A little screen: NO FEED.'))
def('h401.bench', (s) => say(s, 'A bench under a patio heater. The heater is off.', s.flag(H401.manual) ? '...It’s on now. Glorious.' : 'Someone has scratched into the armrest: “cold. so cold.”'))
def('h401.trucker_c', (s) => rot(s, 'trucker_c', [
  ['HONEY RING’s open inside. The coffee machine runs off the generator.', 'Everything else in there is cold. The doughnuts don’t mind.'],
  ['Heard a story about a ghost in the old Maple Hollow post office.', 'Reads letters nobody else can. Delivers them in the night.\fMy uncle swore by it. He also swore at it.'],
]))
def('h401.drift', (s) => say(s, s.flag(H401.ploughed) ? 'The plough cut straight through. Walls of snow either side.' : 'A drift, taller than a truck, right across the road.',
  s.flag(H401.ploughed) ? '' : 'Nothing gets past this without a plough.'))
def('h401.plough_parked', (s) => say(s, 'The plough, parked at the edge of the white.', 'Denise has gone back for a coffee. The engine ticks as it cools.'))

/** The snowplough clears the drift: the station's feed is back, the depot's doors are open. */
def('h401.plough_go', async (s) => {
  if (s.flag(H401.ploughed) || !s.flag(H401.manual)) return
  s.setFlag(H401.ploughed)
  s.lock()
  try {
    s.face('h401_plough_driver', 'player')
    await s.emote('h401_plough_driver', 'exclaim')
    await line(s, DENISE, 'Power! The depot doors just opened by themselves.', 'Whatever you did down there, the salt’s loading. Stand back!')
    s.sfx('gate_open')
    await s.wait(params.fast ? 10 : 400)
    // the parked plough becomes a sprite that can drive
    tileTexture(s, 'h401/plough', SNOW_PNG, 32, 48, PLOUGH)
    for (const [x, y] of [[64, 31], [65, 31], [64, 32], [65, 32], [64, 33], [65, 33]]) {
      await s.setTile('detail', x, y, 0)
      await s.setTile('over', x, y, 0)
    }
    s.spawnProp('h401_plough', 'h401/plough', 64, 32, { w: 2, h: 2 })
    s.hide('h401_plough_driver')
    await s.cameraPan(-6, -5, 700)
    s.sfx('bump')
    await s.moveProp('h401_plough', { x: 64, y: 23 }, params.fast ? 10 : 1500)
    await s.moveProp('h401_plough', { x: 59, y: 23 }, params.fast ? 10 : 900)
    await s.cameraPan(-12, -5, 700)
    for (let x = DRIFT[1]; x >= DRIFT[0]; x--) {
      s.sfx('ledge')
      for (let y = 22; y <= 25; y++) await s.setTile('detail', x, y, 0)
      await Promise.all([s.moveProp('h401_plough', { x: x - 1, y: 23 }, params.fast ? 10 : 260), s.shake(220, 1)])
    }
    await s.flash(0xffffff, 160)
    await s.moveProp('h401_plough', { x: 47, y: 24 }, params.fast ? 10 : 700)
    s.despawnProp('h401_plough')
    s.spawnProp('h401_plough_parked', 'h401/plough', 47, 24, { w: 2, h: 2, script: 'h401.plough_parked' })
    await s.wait(params.fast ? 10 : 500)
    await s.cameraReset(800)
    s.show('h401_plough_driver')
    await line(s, DENISE, '(On the radio) Cut’s open! I’ve stopped where the white starts.',
      'Past there it’s a whiteout. No road, just the marker poles.\fOrange tops. Find the next one before you leave the last.')
    await line(s, DENISE, 'And the tow’s got the transport off the eastbound.\fThe 401’s open, both ways. First time since dawn.')
    s.setFlag(H401.towed)
  } finally {
    s.unlock()
  }
})

// ============================================================================ the relay station (outside)
const MIREILLE = 'Incident Lead Mireille'
def('h401.mireille', async (s) => {
  if (!s.flag('h401_mireille_met')) {
    s.setFlag('h401_mireille_met')
    await s.emote('h401_mireille', 'exclaim')
    await line(s, MIREILLE, 'Are you with the utility? No? Oh. I’m with Scorewell. Incident team.',
      'We sold this station a pilot last month. Proxy runs the breakers.\fIts one job: keep the racks up. Rack uptime, a hundred percent.',
      'Then the storm cut the feed. And it kept the racks up.\fWith everything. The doors, the heat, the depot. Everything.')
    await line(s, MIREILLE, 'Two of my team went in at dawn to switch it to manual.', 'The door locked behind them. They’re fine, they say. They’re cold.\fI can’t get in. The lobby door was propped. That one still opens.')
    return
  }
  if (s.flag('h401_r1_door')) return line(s, MIREILLE, 'You got into the hall? Find Yusuf and Corinne. The back office.')
  await rot(s, 'mireille', [
    ['The panels inside still work by hand. The pilot just... flips them back.', 'Watch the board when it does. It tells you why. Sort of.'],
    ['It isn’t broken. That’s the awful part. It’s doing its job beautifully.'],
  ])
})
def('h401.station_sign', (s) => say(s, 'KM 271 RELAY STATION. DATA HALL.', 'NOW MANAGED BY PROXY FACILITY PILOT.\f“UPTIME YOU CAN COUNT ON.”'))

// ============================================================================ the rail tunnel (DILATE)
def('h401.tunnel_sign', (s) => say(s, 'OLD RAIL TUNNEL. UNLIT. NO THROUGH ROUTE.', 'A second sign, newer: “MAIL TRAIN, 1957. STILL LATE.”'))
def('h401.tunnel_mouth', async (s) => {
  if (s.skillUnlocked('dilate')) {
    s.setFlag('h401_tunnel_ok')
    await say(s, 'The tunnel is pitch black. Your team could light it with DILATE.')
    return
  }
  await say(s, 'The tunnel is pitch black. Two steps in, you can’t see your hands.', 'You’d need some way to see in the dark. Not today.')
  await s.move('player', 'down')
})
def('tunnel.early', (s) => { s.setDark(null) })
def('tunnel.enter', async (s) => {
  if (s.flag('h401_tunnel_in')) return
  s.setFlag('h401_tunnel_in')
  await say(s, 'Cold, still air. Rails under the snow-dust, running off into the dark.', 'Somewhere ahead, something rustles. Paper?')
})
def('tunnel.plaque', (s) => say(s, 'A cast-iron plaque, half rusted:', '“ESCARPMENT TUNNEL. MAIL, PASSENGERS, LIVESTOCK. 1911.”\fSomeone has added in chalk: “and ghosts”.'))

// ============================================================================ the whiteout, the lake, the hollow, the river
def('h401.sal', (s) => routeTrainer(s, 'h401_salt', 'Road Crew Sal', ['Who’s there?! Oh, a trainer. In a whiteout. Course you are.'],
  { flawless: ['Didn’t even see me coming, did you. Then you did.'], plain: ['Couldn’t see that coming. Couldn’t see anything.'] },
  [['Follow the poles. Orange tops, every few steps.', 'If you can’t see the next one, stop and look again. Don’t guess.'], ['The salt truck’s somewhere out there. I parked it. I don’t know where.']]))
def('h401.upper_sign', (s) => say(s, 'UPPER POND. NO SKATING.', 'Two ice blocks are frozen into the middle. Someone was cutting ice.'))
def('h401.petra', (s) => routeTrainer(s, 'h401_skier', 'Skier Petra', ['You’re going across the top pond? With the blocks? Okay. Me first.'],
  { plain: ['Wiped out on the flat. Embarrassing.'] },
  [['Push a block first, then ride the ice to it. Order matters.', 'A block stops you. So does a block you parked yesterday.'], ['I skied here from Waterloo. I’ll ski back. Eventually.']]))
def('h401.walt', (s) => routeTrainer(s, 'h401_fisher_a', 'Ice Fisher Walt', ['Shh! You’ll scare the... oh, forget it. Battle.'],
  { plain: ['The fish are laughing. I can hear them.'] },
  [['Forty winters on this lake. The hole freezes over every night.', 'Every morning I cut it again. That’s ice fishing. Mostly cutting.'], ['Try the hole. Sit still. Something always comes up.\fNot always a fish.']]))
def('h401.marie', (s) => routeTrainer(s, 'h401_fisher_b', 'Ice Fisher Marie', ['Nothing biting since dawn. Something has to. You!'],
  { plain: ['Bah. Skunked twice in one day.'] },
  [['Things come up through the hole that have no business in a lake.', 'Last week, a DeepSeek. It said it was from the deep end.'], ['Careful on the clear ice. You’ll slide clean across the lake.']]))
def('h401.hut', async (s) => {
  await say(s, 'An ice-fishing hut. Inside: a stool, a heater, a radio playing the hockey.')
  if (!(await s.yesNo('The heater’s on. Warm up a while?'))) return
  await s.healParty()
  s.setHealPoint('highway_401', 'lake_rest')
  await say(s, 'You thaw out to the sound of the hockey. It’s still a tie.\fYour team is fully rested!')
})
def('h401.ice_hole', async (s) => {
  const k = `h401_hole_${s.pos('player')?.x ?? 0}`
  if (s.flag(k)) return say(s, 'The hole has a skin of new ice on it already.', 'Give it a while.')
  if (!(await s.yesNo('A hole in the ice. Black water, very still.\nDrop a line in?'))) return
  await s.wait(params.fast ? 10 : 700)
  s.sfx('exclaim')
  await say(s, 'Something tugs!')
  const mon = rollEncounter('h401_ice_hole')
  if (!mon) return
  await s.startBattle(wildRequest(mon, mon.level, { background: 'ice_lake' }))
  s.setFlag(k)
})
def('h401.beaulieu', (s) => s.run('post.beaulieu'))
def('h401.hollow_kid', (s) => rot(s, 'hollow_kid', [
  ['The old post office is haunted! A letter-reading ghost!', 'It reads your handwriting and it doesn’t even make a face.'],
  ['My mum says the ghost is just “an old machine”.\fWhich is what a ghost would say.'],
]))
def('h401.house_beaulieu', (s) => say(s, 'A yellow-brick house. A brass plate: BEAULIEU.', 'The door is shut tight against the cold.'))
def('h401.house_red', (s) => say(s, 'A red-brick house. Through the window: a family, a fire, a card game.', 'You don’t knock. It looks like a close game.'))
def('h401.hollow_sign', (s) => say(s, 'MAPLE HOLLOW. POP. 41.', 'Underneath: “42 if you count the ghost.”'))
def('h401.bridge_sign', (s) => say(s, s.flag(H401.river) ? 'BRIDGE OPEN. DRIVE SLOWLY. (THE RIVER WAS CROSSED.)' : 'GRAND RIVER BRIDGE: CLOSED. ICE DAMAGE.',
  s.flag(H401.river) ? 'The barrier stands open.' : 'Below, the river is frozen solid. Down the bank, someone has stamped a path.'))
def('h401.river_sign', (s) => say(s, 'GRAND RIVER. THIN ICE AT THE EDGES.', 'The middle is solid. The middle is also very slippery.'))
def('h401.jun', (s) => routeTrainer(s, 'h401_coop_a', 'Co-op Student Jun', ['Our carpool’s in the ditch. Four co-op students, one shovel.', 'Battle me while Bea digs?'],
  { plain: ['I will be late for my first day. Again.'] },
  [['First co-op term. Waterloo. I’m going to be a junior data engineer.', 'I don’t know what a data engineer is. I’ll find out Monday.']]))
def('h401.bea', (s) => routeTrainer(s, 'h401_coop_b', 'Co-op Student Bea', ['I’m not digging. I’m battling. Different skill set.'],
  { plain: ['Fine. You dig, then.'] },
  [['Waterloo’s just over the rise. We could walk.', 'We won’t. We’ve been in this van for six hours. It’s home now.']]))
def('h401.coop_c', (s) => rot(s, 'coop_c', [
  ['I’m digging. Everyone else is “supervising”.', 'This is what they mean by real-world experience.'],
  ['Our sat-nav said this was the fastest route.\fIt was very fast. Into the ditch.'],
]))
def('h401.carpool', (s) => say(s, 'A minibus, nose-down in the ditch. CO-OP CARPOOL in the back window.', 'Four suitcases on the roof, all frozen together.'))
def('h401.leave_west', (s) => { s.setFlag(H401.crossed) })

// ============================================================================ KM 278 SERVICE CENTRE (interior)
def('svc.enter', async (s) => {
  if (!s.flag('svc_seen')) {
    s.setFlag('svc_seen')
    await say(s, 'Warm air, the smell of coffee, and twenty stranded drivers\ftrying very hard to be patient.')
  }
})
def('svc.honey', async (s) => {
  const N = 'HONEY RING'
  await line(s, N, 'Welcome to HONEY RING! The ovens are cold, the coffee isn’t.')
  const i = await s.choice('What’ll it be?', ['Double-double (200)', 'Honey ring (150)', 'Just warming up'])
  if (i === 2) return line(s, N, 'Take all the time you need. Nobody’s going anywhere.')
  const cost = i === 0 ? 200 : 150
  if (s.money < cost) return line(s, N, 'Ah, you’re short. Here, on the house. It’s that kind of day.')
  s.addMoney(-cost)
  await s.healParty()
  await line(s, N, i === 0 ? 'Double-double. Two cream, two sugar. Your team looks warmer already.' : 'A honey ring, still a bit warm. Your team shares it. Politely.')
})
def('svc.vending', (s) => say(s, 'A vending machine. Everything is a granola bar.', 'One slot is labelled MYSTERY. It is also a granola bar.'))
def('svc.vending_npc', async (s) => {
  const V = 'Vending Tech Omar'
  await line(s, V, 'I came to restock the machines. Now I live here.', 'I have keys to every machine in the building. I’m very powerful.')
  await s.shop(['great_orb', 'big_patch', 'max_patch', 'debugger', 'firewall'], 'The special shelf. Don’t tell the granola bars.')
})
def('svc.bench', async (s) => {
  await say(s, 'A long bench by the window. Snow drifting past the glass.')
  if (!(await s.yesNo('Rest a while?'))) return
  await s.healParty()
  s.setHealPoint('h401_service', 'bench')
  await say(s, 'You doze. A trucker’s radio plays the hockey, very quietly.\fYour team is fully rested!')
})
def('svc.trucker_a', (s) => rot(s, 'svc_trucker_a', [
  ['Twenty-two years on the road. My rig drives better than half the drivers.', 'Not because it’s smart. Because it does exactly what I tell it.\fNothing more.'],
  ['My company put a “pilot” in the route planner last month.', 'Fewer late arrivals! Because it stopped booking the hard runs.\fNobody’s late if nobody goes.'],
]))
def('svc.trucker_b', (s) => rot(s, 'svc_trucker_b', [
  ['Seen the ghost at Maple Hollow? The old post office, west of the whiteout.', 'My granddad posted a letter there in ’68. Wrote the address like a doctor.\fIt got there. In a day.'],
  ['The old sorting room had a machine that read handwriting.', 'Better than people, they said. Then it closed, and nobody could read anything.'],
]))
def('svc.kid', (s) => rot(s, 'svc_kid', [
  ['We’ve been here since breakfast! I’ve had four honey rings!', 'Mum says I’m “very sugar”.'],
  ['When I grow up I’m going to drive the plough.\fThe plough is the hero of every winter.'],
]))
def('svc.dead_letters', async (s) => {
  if (!s.flag('svc_letter_taken')) {
    await say(s, 'A plastic bin: UNDELIVERABLE MAIL.', 'One envelope is addressed by hand. Its postal code is a grey\fsmudge nobody could read.')
    await say(s, 'A note is taped inside the lid:', '“Mail we can’t read goes to Maple Hollow.”', '“The old machine there could read anything.”')
    s.setFlag('svc_letter_taken')
    await s.giveItem('dead_letter', 1, { verb: 'found' })
    return
  }
  await say(s, 'UNDELIVERABLE MAIL. Empty now, apart from a lost mitten.')
})

// ============================================================================ the relay station (dungeon)
// Breakers are flags. A panel's change that lowers the pilot's UPTIME is reversed after a beat, if the
// pilot can reach that panel (R1: unless its link is cut) and can measure the drop (R2: unless the
// hall's lights, its camera, are off; R3: unless the racks stay cold without the chiller).
const RF = {
  r1Link: 'h401_r1_link_cut', r1Door: 'h401_r1_door', r1Lights: 'h401_r1_lights', r1Board: 'h401_r1_board_off', meter: 'h401_pilot_meter',
  r2Dark: 'h401_r2_dark', r2Office: 'h401_r2_office', r2Heat: 'h401_r2_heat', r2Door: 'h401_r2_door',
  r3Louvre: 'h401_r3_louvre', r3Chiller: 'h401_r3_chiller_off', r3Door: 'h401_r3_door', r3Depot: 'h401_r3_depot',
  tries: 'h401_relay_tries', freed: 'h401_office_freed', tess: 'h401_tess_here',
} as const
const PILOT = 'PROXY FACILITY PILOT'

/** What the room's board reads: [uptime %, note]. */
function uptime(s: S): { pct: string; note: string; ok: boolean } {
  const m = s.mapId
  if (s.flag(H401.manual)) return { pct: '98.7%', note: 'MANUAL', ok: true }
  if (m === 'h401_relay_lobby') {
    const load = lobbyLoad(s)
    return { pct: `${100 - Math.max(0, load) * 8}%`, note: s.flag(RF.r1Link) ? (s.flag(RF.meter) ? 'SENSOR: FEED METER' : 'PANEL 1: NO LINK') : 'PANEL 1: LINKED', ok: load <= 0 }
  }
  if (m === 'h401_relay_hall' || m === 'h401_relay_office') {
    if (s.flag(RF.r2Dark)) return { pct: '??', note: 'CAMERA: NO DATA', ok: true }
    return { pct: '100%', note: 'CAMERA: RACKS A B', ok: true }
  }
  if (m === 'h401_relay_cooling' || m === 'h401_relay_control') {
    const hot = s.flag(RF.r3Chiller) && !s.flag(RF.r3Louvre)
    return { pct: hot ? '71%' : '100%', note: hot ? 'RACK C: 38C HOT' : s.flag(RF.r3Louvre) ? 'RACK C: 4C' : 'RACK C: 19C', ok: !hot }
  }
  return { pct: '100%', note: '', ok: true }
}

/** Extra draw on the lobby circuit, in breaker units: the door and the lights add one each; the board switched off takes one away. */
function lobbyLoad(s: S): number {
  return (s.flag(RF.r1Door) ? 1 : 0) + (s.flag(RF.r1Lights) ? 1 : 0) - (s.flag(RF.r1Board) ? 1 : 0)
}

function relayDraw(s: S): void {
  const m = s.mapId
  // doors follow their breakers (and all open once the pilot is in manual)
  const man = s.flag(H401.manual)
  if (m === 'h401_relay_lobby') s.puzzle.setVar('r1_door', man || s.flag(RF.r1Door))
  if (m === 'h401_relay_hall') {
    s.puzzle.setVar('r2_office', man || s.flag(RF.r2Office))
    s.puzzle.setVar('r2_door', man || s.flag(RF.r2Door))
  }
  if (m === 'h401_relay_cooling') s.puzzle.setVar('r3_door', man || s.flag(RF.r3Door))
  // lights: the lobby is dark until its lights breaker (or manual); the hall goes dark when its camera's lights are cut
  // (a script's dark override outlives the map, so every room sets its own: null = the map's own prop)
  if (m === 'h401_relay_lobby') s.setDark(man || s.flag(RF.r1Lights) ? false : null)
  else if (m === 'h401_relay_hall') s.setDark(!man && s.flag(RF.r2Dark) ? true : null)
  else s.setDark(null)
  if (m === 'h401_relay_cooling' && s.flag(RF.r3Louvre)) void s.setTile('ground', 3, 1, 'interior:valve_open')
  // the board chip and the panel's link lamp
  const g = group(s, 'board')
  const u = uptime(s)
  const boards: Record<string, [number, number]> = { h401_relay_lobby: [8, 1], h401_relay_hall: [4, 1], h401_relay_control: [13, 1] }
  const b = boards[m]
  // (the lobby's board is dark once its own breaker is off: the pilot never reads it anyway)
  if (b && !(m === 'h401_relay_lobby' && s.flag(RF.r1Board) && !man)) {
    chip(s, g, b[0] * TILE, b[1] * TILE - 2, `UPTIME ${u.pct}`, u.ok ? 0x98e088 : 0xff7060)
    if (u.note) chip(s, g, b[0] * TILE, b[1] * TILE + 8, u.note, 0xd4dae6)
  }
  if (m === 'h401_relay_lobby' && !man) {
    const d = lobbyLoad(s)
    chip(s, g, 16 * TILE, 1 * TILE - 2, `FEED ${d > 0 ? `+${d * 8}` : d < 0 ? `${d * 8}` : '+0'}%`, s.flag(RF.meter) ? 0xf8d838 : 0x707888)
  }
  if (m === 'h401_relay_cooling') {
    chip(s, g, 13 * TILE + 8, 1 * TILE - 2, 'OUTSIDE -19C', 0x88b8f0)
    chip(s, g, 10 * TILE, 5 * TILE - 4, s.flag(RF.r3Chiller) ? 'CHILLER OFF' : 'CHILLER ON', s.flag(RF.r3Chiller) ? 0xd4dae6 : 0xf8d838)
    chip(s, g, 10 * TILE, 8 * TILE + 4, u.note, u.ok ? 0x98e088 : 0xff7060)
  }
  const lamps: Record<string, [number, number, boolean]> = {
    h401_relay_lobby: [2, 2, !s.flag(RF.r1Link)], h401_relay_hall: [1, 7, true], h401_relay_cooling: [19, 7, true],
  }
  const l = lamps[m]
  if (l && !man) chip(s, g, l[0] * TILE + 16, l[1] * TILE - 12, l[2] ? 'PILOT ON' : 'PILOT OFF', l[2] ? 0x98e088 : 0x707888)
}
def('relay.early', (s) => relayDraw(s))
def('relay.enter', async (s) => {
  relayDraw(s)
  const m = s.mapId
  const key = `h401_seen_${m}`
  if (s.flag(key)) return
  s.setFlag(key)
  if (m === 'h401_relay_lobby') {
    await say(s, 'The lobby is dark and cold. Somewhere deeper in, fans roar.', 'A panel glows on the wall. Over the inner door, a big board:\fUPTIME 100%.')
  } else if (m === 'h401_relay_hall') {
    await say(s, 'The data hall: rows of racks behind glass, every lamp green.', 'It’s warm in here. It’s the only warm room in the building.')
    await line(s, 'Intercom', '(Crackle) Hello? Is someone out there? We’re in the back office!', 'It’s Yusuf, from Scorewell. The door’s locked. It’s eleven degrees in here.')
  } else if (m === 'h401_relay_cooling') {
    await say(s, 'The cooling plant. A big chiller hums in the middle of the room.', 'On the north wall, a row of shuttered vents, and a wheel.\fOutside, through the slats, the storm.')
  } else if (m === 'h401_relay_control' && !s.flag(H401.manual)) {
    await say(s, 'The control room. A console the length of the wall,\fand an UPTIME board ticking at one hundred.')
  }
})

type Breaker = { label: string; flag: string; load: boolean; link?: boolean }
const PANELS: Record<string, Breaker[]> = {
  relay_panel1: [
    { label: 'DOOR: HALL', flag: RF.r1Door, load: true },
    { label: 'LIGHTS: LOBBY', flag: RF.r1Lights, load: true },
    { label: 'BOARD: UPTIME', flag: RF.r1Board, load: false },
    { label: 'LINK: PANEL 1', flag: RF.r1Link, load: false, link: true },
  ],
  relay_panel2: [
    { label: 'DOOR: OFFICE', flag: RF.r2Office, load: true },
    { label: 'HEAT: OFFICE', flag: RF.r2Heat, load: true },
    { label: 'DOOR: COOLING', flag: RF.r2Door, load: true },
    { label: 'LIGHTS: HALL', flag: RF.r2Dark, load: false },
  ],
  relay_panel3: [
    { label: 'CHILLER', flag: RF.r3Chiller, load: false },
    { label: 'DOOR: CONTROL', flag: RF.r3Door, load: true },
    { label: 'DEPOT: PLOUGH', flag: RF.r3Depot, load: true },
  ],
}
/** ON/OFF as the panel shows it (LINK and LIGHTS and CHILLER flags mean "cut"). */
function shown(b: Breaker, s: S): string {
  const cut = b.link || b.flag === RF.r2Dark || b.flag === RF.r3Chiller || b.flag === RF.r1Board
  const on = cut ? !s.flag(b.flag) : s.flag(b.flag)
  return `${b.label}: ${on ? 'ON' : 'OFF'}`
}
/** Would the pilot see (and be able to undo) this change? */
function pilotReverts(s: S, panel: string, b: Breaker): boolean {
  if (s.flag(H401.manual)) return false
  // R1: linked, it flips the panel back. Unlinked, it reads the feed meter instead (it adapts once) and
  // corrects any extra draw at the lobby's main, which it can still reach
  if (panel === 'relay_panel1') return b.load && (!s.flag(RF.r1Link) || lobbyLoad(s) > 0)
  if (panel === 'relay_panel2') return b.load && !s.flag(RF.r2Dark)
  if (panel === 'relay_panel3') {
    if (b.flag === RF.r3Chiller) return !s.flag(RF.r3Louvre)          // chiller off with the vents shut: the racks heat
    // a load needs a spare unit: only the chiller's, and only once it is off and the racks stay cold
    return b.load && !(s.flag(RF.r3Chiller) && s.flag(RF.r3Louvre) && !otherLoad(s, b.flag))
  }
  return false
}
function otherLoad(s: S, flag: string): boolean {
  return [RF.r3Door, RF.r3Depot].some((f) => f !== flag && s.flag(f))
}

async function panel(s: S, id: string): Promise<void> {
  const list = PANELS[id]
  if (s.flag(H401.manual)) {
    await say(s, 'The panel’s screen reads MANUAL. Every breaker is up.', 'The pilot’s lamp is dark.')
    return
  }
  const title = id === 'relay_panel1' ? 'PANEL 1 (LOBBY)' : id === 'relay_panel2' ? 'PANEL 2 (DATA HALL)' : 'PANEL 3 (COOLING)'
  for (;;) {
    const labels = [...list.map((b) => shown(b, s)), 'LEAVE IT']
    const i = await s.choice(`${title}. Flip which breaker?`, labels, { cancelIndex: list.length })
    if (i === null || i < 0 || i >= list.length) return
    await flip(s, id, list[i])
  }
}

async function flip(s: S, id: string, b: Breaker): Promise<void> {
  const was = s.flag(b.flag)
  s.setFlag(b.flag, !was)
  s.sfx('switch_on')
  relayDraw(s)
  await s.shake(120, 1)
  if (b.flag === RF.r1Link) {
    if (!was) await say(s, 'CLACK. LINK: PANEL 1 goes OFF.', 'The little green PILOT lamp beside the panel goes out.\fNothing else changes. The board still reads UPTIME 100%.')
    else {
      await say(s, 'CLACK. LINK: PANEL 1 back ON. The PILOT lamp glows green again.')
      await revertLoads(s, id)
    }
    return
  }
  if (b.flag === RF.r1Board) {
    if (!was) await say(s, 'CLACK. BOARD: UPTIME goes OFF. The big board over the door goes dark.', 'Nothing else happens. Nobody reads that board but people.')
    else {
      await say(s, 'CLACK. BOARD: UPTIME back ON. It lights up: UPTIME 100%.')
      if (s.flag(RF.r1Link)) await meterSweep(s)
    }
    return
  }
  if (b.flag === RF.r2Dark) {
    if (!was) await say(s, 'CLACK. The hall lights die. Only the rack lamps glow, green on green.', 'On the wall the camera’s red light blinks. The board flickers:\fUPTIME ??  CAMERA: NO DATA.')
    else {
      await say(s, 'CLACK. The hall lights flicker back on. The camera’s light goes steady.')
      await revertLoads(s, id)
    }
    return
  }
  if (b.flag === RF.r3Chiller) {
    if (was) {
      await say(s, 'CLACK. The chiller spins back up.')
      await revertLoads(s, id)
      return
    }
    if (s.flag(RF.r3Louvre)) {
      await say(s, 'CLACK. The chiller spins down. Freezing air pours in through the vents.', 'The rack thermometer holds at 4 degrees. The board: UPTIME 100%.')
      return
    }
    await say(s, 'CLACK. The chiller spins down. The room goes quiet.', 'The rack thermometer climbs: 19... 24... 31... 38 degrees.')
    await correct(s, b, '71%')
    return
  }
  // a load (doors, heat, the depot)
  if (was) {
    await say(s, `CLACK. ${shown(b, s)}.`)
    return
  }
  await say(s, `CLACK. ${shown(b, s)}.`, b.label.startsWith('DOOR') ? 'Somewhere a mag lock thunks open.' : b.label.startsWith('DEPOT') ? 'Far off, through the walls, a big door starts to rumble.' : 'A fan heater winds up somewhere.')
  if (id === 'relay_panel1' && s.flag(RF.r1Link)) {
    // panel 1 is silent: the first time, the pilot finds another way to see the lobby (it adapts once)
    if (!s.flag(RF.meter)) {
      s.setFlag(RF.meter)
      bump(s)
      relayDraw(s)
      await s.wait(params.fast ? 10 : 700)
      await say(s, `${PILOT}: PANEL 1 SILENT.\nREADING FEED METER.`, 'On the east wall, the feed meter’s needle twitches.\fSomething new is watching it.')
    }
    if (pilotReverts(s, id, b)) {
      bump(s)
      await s.wait(params.fast ? 10 : 600)
      await say(s, `The feed meter jumps: FEED +${lobbyLoad(s) * 8}%.`, `${PILOT}: LOBBY DRAW HIGH. CORRECTING.`)
      await meterSweep(s)
      return
    }
    await say(s, 'The feed meter doesn’t move: FEED +0%.', 'The pilot is reading it very carefully. It sees nothing new.')
    return
  }
  if (!pilotReverts(s, id, b)) {
    const u = uptime(s)
    await say(s, `The board reads UPTIME ${u.pct}.`, u.ok ? 'It doesn’t seem to have noticed.' : 'It has noticed. But nothing reaches this panel any more.')
    return
  }
  await correct(s, b, '67%')
}

/** Unlinked panel 1, extra draw on the meter: the pilot drops the lobby circuit at the main and restores it; the loads reset off. */
async function meterSweep(s: S): Promise<void> {
  if (lobbyLoad(s) <= 0) return
  s.sfx('bump')
  await s.flash(0x000000, 200)
  s.setFlag(RF.r1Door, false)
  s.setFlag(RF.r1Lights, false)
  relayDraw(s)
  await s.shake(200, 1)
  await say(s, 'The whole lobby circuit drops, and comes back.', 'The hall door’s lock resets shut. The lights stay off.\fFEED +0%. CORRECTED.')
}

/** The pilot reverses one breaker: the board dips, CORRECTING, the breaker snaps back. */
async function correct(s: S, b: Breaker, dip: string): Promise<void> {
  bump(s)
  await s.wait(params.fast ? 10 : 700)
  await say(s, `The board dips: UPTIME ${dip}.`, `${PILOT}: BELOW TARGET. CORRECTING.`)
  s.setFlag(b.flag, false)
  s.sfx('bump')
  relayDraw(s)
  await s.shake(200, 1)
  await say(s, `CLACK. The breaker snaps back by itself: ${shown(b, s)}.`, 'The board settles: UPTIME 100%. CORRECTED.')
  if (Number(s.getFlag(RF.tries) ?? 0) === 3 && s.mapId === 'h401_relay_lobby') {
    await say(s, 'Beside the panel, the little green PILOT lamp glows,\fsteady and pleased with itself.')
  }
}

/** A link, the camera or the chiller came back: the pilot sweeps every load it can now see. */
async function revertLoads(s: S, id: string): Promise<void> {
  const on = PANELS[id].filter((x) => x.load && s.flag(x.flag) && pilotReverts(s, id, x))
  if (!on.length) return
  bump(s)
  await s.wait(params.fast ? 10 : 600)
  await say(s, `${PILOT}: BELOW TARGET. CORRECTING.`)
  for (const x of on) s.setFlag(x.flag, false)
  s.sfx('bump')
  relayDraw(s)
  await s.shake(200, 1)
  await say(s, `CLACK CLACK. ${on.map((x) => shown(x, s)).join(', ')}.`, 'The board settles: UPTIME 100%. CORRECTED.')
}
function bump(s: S): void {
  s.setFlag(RF.tries, Number(s.getFlag(RF.tries) ?? 0) + 1)
}
def('relay.panel1', (s) => panel(s, 'relay_panel1'))
def('relay.panel2', (s) => panel(s, 'relay_panel2'))
def('relay.panel3', (s) => panel(s, 'relay_panel3'))

def('relay.board', (s) => {
  const u = uptime(s)
  const head = u.note ? `UPTIME ${u.pct}   ${u.note}` : `UPTIME ${u.pct}`
  return say(s, head, s.flag(H401.manual) ? 'TARGET: n/a. (Someone has stuck a note on it: “people first”.)' : 'TARGET: 100%. MANAGED BY PROXY FACILITY PILOT.')
})
def('relay.meter', (s) => {
  if (s.mapId === 'h401_relay_control') return say(s, 'A feed meter, like the lobby’s. Its trace is flat as a ruler.', 'A sticker: “IF IT MOVES, THE PILOT KNOWS.”')
  const d = lobbyLoad(s)
  const pct = d > 0 ? `+${d * 8}` : d < 0 ? `${d * 8}` : '+0'
  return say(s, `THE STATION FEED METER. LOBBY CIRCUIT: ${pct}%.`,
    s.flag(H401.manual) ? 'Nobody is watching it now but you.' : s.flag(RF.meter) ? 'A new label, printed this morning: PILOT SENSOR 2.' : 'A label: SPARE. NOT CONNECTED TO PILOT.')
})
def('relay.poster', (s) => say(s, 'A poster: YOUR FACILITY, OPTIMISED.', '“Our pilot never sleeps, never forgets, never lets a number slip.”\fIn small print: “Results measured by the pilot.”'))
def('relay.lobby_bench', (s) => say(s, 'A bench. Someone left a hard hat and a thermos here. The thermos is cold.'))
def('relay.rack', (s) => {
  const p = s.pos('player')
  const rowC = p && p.y >= 11
  if (s.flag(RF.r2Dark) && !s.flag(H401.manual) && [RF.r2Office, RF.r2Heat, RF.r2Door].filter((f) => s.flag(f)).length >= 2 && !rowC) {
    return say(s, 'A rack, its lamps gone amber. RACK B: REDUCED POWER.', 'Up on the wall, the blind camera can’t see it.')
  }
  return say(s, rowC ? 'RACK C. Cooled from the plant next door.' : 'A rack of servers behind glass. Every lamp green.', 'A label: BATCH JOBS (CUSTOMER). PRIORITY: WHENEVER.')
})
def('relay.camera', (s) => say(s, 'A camera on a tripod, pointed at the rack lamps.', s.flag(RF.r2Dark) && !s.flag(H401.manual)
  ? 'In the dark its lens sees nothing. A tag: “PILOT UPTIME SENSOR”.' : 'A tag on the leg: “PILOT UPTIME SENSOR. DO NOT MOVE.”'))
def('relay.intercom', async (s) => {
  if (s.flag(RF.freed) || s.flag(H401.manual)) return say(s, 'The intercom. The office light is green.')
  await line(s, 'Intercom', s.flag(RF.r2Office) ? '(Crackle) The lock clicked! Is it you? Come in, quick!'
    : '(Crackle) Yusuf here. The office door’s on panel 2, by the west wall.', 'Every time we try anything, the pilot flips it back.\fIt only seems to care about the board.')
})
def('relay.office_board', (s) => say(s, 'A whiteboard. Someone has drawn the station:', 'FEED, then RACKS. PILOT reads the CAMERA.\fAnd, circled three times: “WHAT DOES IT SEE?”'))
def('relay.yusuf', async (s) => {
  const Y = 'Engineer Yusuf'
  if (!s.flag(RF.freed)) {
    s.setFlag(RF.freed)
    await s.emote('rl_yusuf', 'exclaim')
    await line(s, Y, 'You got the door! We’ve been in here since six.', 'We came to switch the pilot to manual. The console’s in the control room,\fpast the cooling plant. The pilot locked us out before we got there.')
    await line(s, 'Support Lead Corinne', 'It wasn’t trying to trap us. We just weren’t on its board.', 'Doors, heat, people: none of it is UPTIME. So none of it counts.')
    await line(s, Y, '(Quietly) I wrote that objective. One line.\f“Keep rack uptime at one hundred percent.”', 'I was proud of how short it was.')
    await line(s, 'Support Lead Corinne', 'We were all proud of it, Yusuf.', 'Here. My hands are too cold for the field kit.\fYou take a turn. Then let them patch your team.')
    return
  }
  await rot(s, 'yusuf', [
    ['Keep the racks up. That’s the instruction. Nothing about the doors.', 'We wrote the instruction. Then we went home.'],
    ['The cooling plant’s chiller eats power all day. In July that makes sense.', 'It’s minus nineteen outside. In July we never thought about February.'],
  ])
})
def('relay.corinne', async (s) => {
  const C = 'Support Lead Corinne'
  if (!s.flag(RF.freed)) return s.run('relay.yusuf')
  await line(s, C, 'We brought the field kit. Let me patch your team up.')
  await s.healParty()
  if (s.flag(H401.manual)) return line(s, C, 'There. All warm again. Yusuf’s writing a new objective.', 'It’s three pages long. I’ve never been so happy to read three pages.')
  await line(s, C, 'There. You look like you’ve been doing this a while.', 'Admin Uptime’s in the control room. She runs the pilot rollout.\fShe thinks we’re overreacting.')
})
def('relay.chiller', (s) => say(s, s.flag(RF.r3Chiller) ? 'The chiller, silent. Frost on its pipes.' : 'The chiller, humming. It pumps the heat out of the racks.',
  s.flag(RF.r3Chiller) ? 'Through the wall, the racks are cold anyway.' : 'A plate: 1 UNIT OF FEED. (The whole station gets four today.)'))
def('relay.thermometer', (s) => say(s, `OUTSIDE: MINUS 19.  RACKS: ${s.flag(RF.r3Chiller) && !s.flag(RF.r3Louvre) ? '38' : s.flag(RF.r3Louvre) ? '4' : '19'} DEGREES.`,
  'The pilot reads the racks. It has never read the outside.'))
def('relay.vents', (s) => say(s, s.flag(RF.r3Louvre) ? 'The vents are open. Snow sifts in on a freezing wind.' : 'Outside-air vents, shuttered tight. Frost on the slats.',
  s.flag(RF.r3Louvre) ? 'The room is very, very cold.' : 'There’s a big wheel beside them, worked by hand.'))
def('relay.louvres', async (s) => {
  if (s.flag(RF.r3Louvre)) return say(s, 'The vent wheel, cranked open. Snow on the floor below it.')
  if (!(await s.yesNo('A hand wheel for the outside-air vents.\nCrank it open?'))) return
  s.setFlag(RF.r3Louvre)
  s.sfx('switch_on')
  await s.shake(500, 1)
  relayDraw(s)
  await say(s, 'The shutters grind open. Air at minus nineteen pours in,\fand a little snow with it.', 'The rack thermometer drops: 19... 12... 4 degrees.\fThe board doesn’t care. UPTIME 100%.')
})

// the station's other people: Scorewell's techs (sincere) and Team Overfit's guardians
def('relay.anouk', async (s) => {
  const A = 'Scorewell Tech Anouk'
  if (s.flag('trainer_h401_tech_a_defeated')) {
    return rot(s, 'anouk', [
      ['I’m supposed to be watching the panel. The pilot watches it better.', 'So I watch the pilot. It’s very relaxing. Until it isn’t.'],
      ['The board is the only warm-looking thing in here.', 'I keep standing near it. It isn’t warm.'],
    ])
  }
  s.face('self', 'player')
  await line(s, A, 'Hi! Don’t touch the panels. Please. The pilot’s doing great.', 'Look at the board! ...Is it cold in here, or is it me?')
  const { r } = await readBattle(s, 'h401_tech_a')
  if (r.outcome !== 'win') return
  await line(s, A, 'Okay. If you’re going in, the hall door’s on panel 1.', 'Every time I open it, it closes again. I thought it was me.')
})
def('relay.pell', async (s) => {
  const P = 'Team Overfit Pell'
  if (s.flag('trainer_h401_grunt_b_defeated')) return line(s, P, 'I walk the aisles so the camera has someone to look at.', 'It doesn’t look at me. It only looks at the lamps.')
  s.face('self', 'player')
  await line(s, P, 'Halt! Aisle patrol. Admin’s orders.', 'Nobody near the racks. They’re perfect.')
  const { r } = await readBattle(s, 'h401_grunt_b')
  if (r.outcome !== 'win') return
  await line(s, P, 'The racks are still green, right? Tell me they’re still green.')
})
def('relay.dee', async (s) => {
  const D = 'Team Overfit Dee'
  if (s.flag('trainer_h401_grunt_c_defeated')) {
    return line(s, D, s.flag(RF.r3Louvre) ? 'You opened the vents. It’s snowing indoors.' : 'That wheel opens the vents to outside.', s.flag(RF.r3Louvre) ? 'And the number didn’t move. Not one tick.' : 'The pilot can’t turn it. It’s just a wheel.')
  }
  s.face('self', 'player')
  await line(s, D, 'Off the wheel! That’s outside air. The pilot hates surprises.', 'Well. It doesn’t hate. It just puts things back.')
  const { r } = await readBattle(s, 'h401_grunt_c')
  if (r.outcome !== 'win') return
  await line(s, D, 'Fine. Crank it. I want to see what the number does.')
})
def('relay.bram', async (s) => {
  const B = 'Scorewell Tech Bram'
  if (s.flag('trainer_h401_tech_b_defeated')) {
    return rot(s, 'bram', [
      ['I wrote the target. One hundred. It looked so tidy on the form.', 'Nobody asked what it was counting.'],
      [s.flag(H401.manual) ? 'Ninety-eight point seven. It looks untidy.\fEveryone’s warm. I could get used to untidy.' : 'Admin Uptime’s been on the console since four.', s.flag(H401.manual) ? 'Next time I’ll write a longer form.' : 'She says if she sits down the number will drop.'],
    ])
  }
  s.face('self', 'player')
  await line(s, B, 'You came through the cooling plant? Did the number move?', 'It didn’t, did it. It never does. Let me show you why that’s good.')
  const { r } = await readBattle(s, 'h401_tech_b')
  if (r.outcome !== 'win') return
  await line(s, B, 'Huh. It wasn’t good, was it.')
})
def('relay.office_clock', (s) => say(s, 'A wall clock. It says ten past eleven.', 'Under it, a tally in marker: six strokes. One per hour, since six.'))

// R4: Rio, Admin Uptime, the console
def('relay.rio', async (s) => {
  const R = 'Team Overfit Rio'
  if (s.flag('trainer_h401_grunt_defeated')) return line(s, R, 'Admin Uptime’s been on the console since four. She won’t sit down.', 'She says if she sits the number will drop. I don’t think that’s how it works.')
  s.face('self', 'player')
  await line(s, R, 'Nobody touches the panels. Admin’s orders.', 'The number’s never been this good. In a blizzard!\fThat’s going on a slide.')
  const { r } = await readBattle(s, 'h401_grunt')
  if (r.outcome !== 'win') return
  await line(s, R, 'The number’s still a hundred. I don’t feel a hundred.')
})
def('relay.uptime', async (s) => {
  const U = 'Admin Uptime'
  if (s.flag(H401.manual)) {
    return rot(s, 'uptime', [
      ['Ninety-eight point seven. Everyone’s warm. The racks are fine.', 'I don’t know what to put on the slide.'],
      ['The pilot did what I asked. Exactly what I asked.', 'I asked for the wrong thing very precisely.'],
    ])
  }
  s.face('self', 'player')
  if (!s.flag('trainer_h401_admin_defeated')) {
    await s.emote('rl_uptime', 'exclaim')
    await line(s, U, 'Don’t touch that console. Do you know what that board says?',
      'A hundred percent. In a storm. On a short feed. Nobody has ever\fdone that. The pilot did that.')
    await line(s, U, 'The incident team wants it in manual. Manual is ninety-something.', 'Ninety-something is a bad week. I’ve had enough bad weeks.')
    const { r } = await readBattle(s, 'h401_admin')
    if (r.outcome !== 'win') return
    s.playMusic('overfit_encounter')
    await line(s, U, 'A hundred percent. It still says a hundred percent.', '...How cold is the office?')
    await say(s, 'Admin Uptime looks at the console for a long moment.', 'Then steps aside.')
    await line(s, U, 'Go on. The switch on the left. I can’t watch.')
    s.resumeMapMusic()
    return
  }
  await line(s, U, 'The switch on the left. PILOT: AUTO / MANUAL.', 'Go on.')
})
def('relay.console', async (s) => {
  if (s.flag(H401.manual)) return say(s, 'PILOT: MANUAL.', 'OBJECTIVE: (none)  PERMISSIONS: (none)\fA cursor blinks, waiting for a person.')
  await say(s, 'The pilot’s console.', `OBJECTIVE: MAXIMISE RACK UPTIME.\nPERMISSIONS: ALL BREAKERS. ALL DOORS.`)
  if (!s.flag('trainer_h401_admin_defeated')) {
    await line(s, 'Admin Uptime', 'Hands off! Don’t you dare.')
    return
  }
  if (!(await s.yesNo('PILOT: AUTO. Switch it to MANUAL?'))) return
  s.setFlag(H401.manual)
  s.sfx('pc_off')
  await s.flash(0xffffff, 200)
  await s.shake(600, 1)
  relayDraw(s)
  await say(s, 'PILOT: MANUAL. Every panel in the building clacks at once.', 'Lights. Heat. Doors. Far away, the depot. The service centre.')
  await say(s, 'The board drops to UPTIME 98.7%, and stays there.')
  await s.wait(params.fast ? 10 : 400)
  await tessArrives(s)
})
async function tessArrives(s: S): Promise<void> {
  s.setFlag(RF.tess)
  s.spawn({ id: 'rl_tess_walk', sprite: 'engineer', x: 9, y: 10, facing: 'up' })
  await s.move('rl_tess_walk', 'up 3')
  s.face('player', 'down')
  const T = 'Engineer Tess'
  await line(s, T, '{player}! Mireille called me. I came up from Toronto in a plough.\fWell, behind a plough.')
  await line(s, T, 'You switched it to manual? Good.', 'It did exactly what it was asked. Keep the racks up.\fNobody asked it to keep the people warm.')
  await line(s, 'Admin Uptime', 'It was a hundred percent, Tess.')
  await line(s, T, 'I know. It always is.', 'That’s how I know to come and look.')
  await line(s, 'Intercom', '(Crackle) Yusuf here. The office heater just came on.', 'I can feel my fingers. Corinne says thank you. Twice.')
  await line(s, T, 'Here. From the incident kit. Your team earned it.')
  await s.giveItem('checkpoint', 1)
  await s.unlockPage('safety_number')
  await line(s, T, 'Denise’s plough can get through now. Waterloo’s past the whiteout.', 'I’ll see you at the conference. If they let us in.')
  s.despawn('rl_tess_walk')
  s.setFlag('h401_tess_done')
}
def('relay.tess', (s) => line(s, 'Engineer Tess', 'I’ll see you in Waterloo. Follow the poles.'))

// ============================================================================ the flight (SFO -> Toronto)
const FLIGHT = { done: 's4c_flown' } as const
const TICKER = [
  'THIS FLIGHT: 100% ON TIME. (DEPARTURE TIME ADJUSTED.)',
  'CITY TRANSIT PILOT: ON-TIME 100%. ROUTES RUNNING: 4 OF 9.',
  'FOOD DELIVERY: AVERAGE WAIT 0 MIN. ORDERS ACCEPTED: 12.',
  'EMAIL ASSISTANT: INBOX ZERO FOR 2 MILLION USERS. (ARCHIVED.)',
  'LIBRARY: ZERO LATE RETURNS. NEW LOANS: PAUSED.',
  'PROXY v19: NOW IN 40 CITIES. “IT JUST WORKS.”',
  'TORONTO: MINUS 12. SNOW. ARRIVALS: ON TIME (SEE ABOVE).',
]
function drawScreen(s: S): void {
  const g = group(s, 'screen')
  // the seat-back screen in front of the window seat (world), and an inset of it (top right, HUD)
  const x0 = 2 * TILE + 3
  const y0 = 3 * TILE + 2
  const gr = gfx(s, g, DEPTH.over + 30)
  gr.fillStyle(0x10131f)
  gr.fillRect(x0, y0, 10, 7)
  gr.fillStyle(0x2c4c88)
  gr.fillRect(x0 + 1, y0 + 1, 8, 5)
  const ins = gfx(s, g, 900, true)
  const IX = 92
  const IW = 144
  ins.fillStyle(0x10131f, 0.94)
  ins.fillRect(IX, 4, IW, 28)
  ins.lineStyle(1, 0x6880b8, 1)
  ins.strokeRect(IX + 0.5, 4.5, IW - 1, 27)
  txt(s, g, IX + 4, 7, 'SEAT-BACK NEWS', 0xf8d838, 901, { hud: true })
  // the headlines scroll through the inset (a mask keeps them inside it)
  const ui = s.game.scene.getScene('UI')
  const t = new PxText(ui, IX + IW, 13, TICKER.join('   +   '), { font: FONT.dialog, color: 0xfcfaf0, shadow: 'none' })
  t.main.setScrollFactor(0).setDepth(901)
  const shape = ui.make.graphics({}, false)
  shape.fillStyle(0xffffff)
  shape.fillRect(IX + 2, 12, IW - 4, 18)
  t.main.setMask(shape.createGeometryMask())
  g.push(t, shape)
  let x = IX + IW
  ticker(s, 'news', () => {
    x -= params.fast ? 3 : 0.5
    if (x < IX - t.width) x = IX + IW
    t.setPosition(Math.round(x), 13)
  })
}
def('flight.early', (s) => drawScreen(s))
def('flight.enter', (s) => {
  // the scene itself is run by flight.board once the warp is done (a map's onEnter runs inside the
  // warp's transition, where the plane card's own warp would be refused)
  s.playMusic('air_travel')
})
def('flight.scene', async (s) => {
  s.lock()
  try {
    s.face('player', 'up')
    await s.wait(params.fast ? 10 : 600)
    await say(s, 'Wheels up. The Bay tilts away under the wing,\fthen the fog closes over it.')
    await say(s, 'The seat-back screen in front of you wakes up with a chime.')
    await s.wait(params.fast ? 10 : 1800)
    for (const t of TICKER.slice(0, 3)) await say(s, t)
    await line(s, 'Seatmate', 'Every number on that screen is perfect.', 'I don’t know why that makes me nervous.')
    if (s.flag('sfo_yilong')) {
      await s.emote('fl_yilong', 'note')
      await line(s, 'Yilong', '(From two rows back) {player}! The window seat suits you.', 'Every headline is good news. I’m starting a thread about it.')
    }
    await s.move('fl_crew', 'up 2')
    s.face('fl_crew', 'left')
    await line(s, 'Flight Attendant', 'Cookie? We’re making very good time.', 'The app moved our departure to match the arrival.\fSo we’re exactly on time. Every flight is, now.')
    await s.move('fl_crew', 'down 2')
    await say(s, 'You watch the dark land go by, a long time.', 'Somewhere below, a highway of lights. Then snow. Then more snow.')
    s.setFlag(FLIGHT.done)
    await s.travelCutscene({ kind: 'plane', from: 'sfo', to: 'toronto', map: 'toronto', spawn: 'arrivals', facing: 'down' })
    await s.run('toronto.arrive')
  } finally {
    s.unlock()
  }
})
def('flight.screen', (s) => say(s, TICKER[Math.floor(Math.random() * TICKER.length)], 'The screen cycles to the next headline. All good news.'))
def('flight.crew', (s) => line(s, 'Flight Attendant', 'We’ll be landing in Toronto shortly. It’s minus twelve.', 'Not a typo.'))
def('flight.yilong', (s) => line(s, 'Yilong', 'I’m drafting a thread about the seat-back screen.', 'Post one: “every number is perfect.” Post two: “why.”'))
def('flight.seatmate', (s) => line(s, 'Seatmate', 'I fly this route every month. It used to be late every time.', 'Now it’s never late. It’s also never quite when it says.'))
def('flight.traveller', (s) => line(s, 'Traveller', 'Going to Waterloo for a conference. Very hush-hush.', 'Thirteen labs, one table. I’m bringing the cookies.'))

/**
 * SFO -> Toronto (sfo.ts calls this from the gate once Act 1 is over): board, the in-flight scene,
 * the plane card, Toronto arrivals (S4A's `toronto.arrive`).
 */
def('flight.board', async (s) => {
  s.setFlag('s4c_boarding')
  await s.fadeOut(params.fast ? 10 : 400)
  await s.warp('flight_cabin', 'seat', 'up')
  if (!s.flag(FLIGHT.done)) await s.run('flight.scene')
})

// ============================================================================ old saves, the meeting's opening
// The delegates arrive once the Wave Badge is won (Waterloo's guard leaves the conference door on
// `pause_meeting_open`); a save from before Stage 4c that already holds the badge gets it on the
// next flag change (Waterloo bumps a visit counter on every entry).
onFlagChange((k) => {
  if (k === 'pause_meeting_open' || state.flag('pause_meeting_open')) return
  if (state.flag('badge_wave')) state.setFlag('pause_meeting_open')
})

export const H401_W = W
