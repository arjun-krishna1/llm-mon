// Drawing helpers for Stage 4a content (toronto.ts, gym5.ts): a per-map layer of Phaser objects
// grouped by name (redrawn whole on every change, cleared when the map changes), small text chips,
// a one-line HUD chip at the bottom-left (never over the puzzles, which live in the upper rows), and
// the in-world DIAL the dojo's plates use (a box drawn just above the plate; UP/DOWN or LEFT/RIGHT
// turn it, A sets, B leaves it). Same pattern as gym4.ts's layer.

import type Phaser from 'phaser'
import { PxText, measure } from '../ui/text'
import { DEPTH, FONT, H, TILE } from '../config'
import { controls } from '../controls'
import type { S } from './util'
import { dialStep, sgn, type Dial } from './ninjaMath'

export type Thing = { destroy(): void }
interface Layer { map: string; groups: Map<string, Thing[]> }
let layer: Layer | null = null
let hooked: Phaser.Scene | null = null

export const ow = (s: S): Phaser.Scene => s.game.scene.getScene('Overworld')
const uiScene = (s: S): Phaser.Scene => s.game.scene.getScene('UI')

export const INK = 0x20222e
export const PAPER = 0xfcfaf0
export const GOLD = 0xf8d838
export const RED = 0xff7060
export const GREEN = 0x98e088
export const BLUE = 0x88b8f0
export const TEAL = 0x48bcae
export const GREY = 0xa8a8b8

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

/** A named group on the current map's layer; any previous contents are destroyed. */
export function group(s: S, name: string): Thing[] {
  const L = getLayer(s)
  for (const t of L.groups.get(name) ?? []) t.destroy()
  const g: Thing[] = []
  L.groups.set(name, g)
  return g
}

export function clearGroup(s: S, name: string): void {
  group(s, name)
}

export function gfx(s: S, g: Thing[], o: { depth?: number; hud?: boolean; scroll?: boolean } = {}): Phaser.GameObjects.Graphics {
  const sc = o.hud ? uiScene(s) : ow(s)
  const gr = sc.add.graphics().setDepth(o.depth ?? (o.hud ? 789 : DEPTH.shadow - 4))
  if (o.hud) gr.setScrollFactor(0)
  g.push(gr)
  return gr
}

export function txt(s: S, g: Thing[], x: number, y: number, str: string, o: { font?: string; color?: number; depth?: number; center?: boolean; hud?: boolean; shadow?: boolean } = {}): PxText {
  const sc = o.hud ? uiScene(s) : ow(s)
  const font = (o.font ?? FONT.mini) as typeof FONT.mini
  const t = new PxText(sc, 0, 0, str, { font, color: o.color ?? PAPER, shadowColor: INK, shadow: o.shadow === false ? 'none' : font === FONT.mini ? 'drop' : 'full' })
  t.setDepth(o.depth ?? (o.hud ? 790 : DEPTH.shadow - 3))
  if (o.hud) t.setScrollFactor(0)
  t.setPosition(o.center ? x - Math.ceil(measure(sc, font, str) / 2) : x, y)
  g.push(t)
  return t
}

/** Width of a mini-font string. */
export const miniW = (s: S, str: string): number => measure(ow(s), FONT.mini, str)
/** Width of a dialog-font string (labels that must read at 1x: the mini font's Z is a 2). */
export const dialogW = (s: S, str: string): number => measure(ow(s), FONT.dialog, str)

/** A dark chip with mini text centred at (cx, y) (world px), above the over layers. */
export function chip(s: S, g: Thing[], cx: number, y: number, str: string, color = PAPER, bg = INK, depth = DEPTH.over + 2): void {
  const w = miniW(s, str) + 4
  const gr = gfx(s, g, { depth })
  gr.fillStyle(bg, 0.92)
  gr.fillRect(Math.round(cx - w / 2), y, w, 9)
  txt(s, g, cx, y + 2, str, { color, center: true, depth: depth + 1, shadow: false })
}

/** A labelled number box drawn on the floor (world px), e.g. a board cell. */
export function cell(s: S, g: Thing[], x: number, y: number, w: number, h: number, str: string, color = PAPER, bg = 0x2c3044, border = 0x6880b8): void {
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  gr.fillStyle(bg, 0.95)
  gr.fillRect(x, y, w, h)
  gr.lineStyle(1, border, 1)
  gr.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
  txt(s, g, x + w / 2, y + Math.round((h - 5) / 2), str, { color, center: true, depth: DEPTH.over + 2, shadow: false })
}

/** HUD chip: one line of mini text, bottom-left (under dialogs, which cover it while open). */
export function hud(s: S, parts: Array<{ t: string; c?: number }>): void {
  const g = group(s, 'hud')
  if (!parts.length) return
  const sc = uiScene(s)
  const sep = '  '
  const w = parts.reduce((a, p, i) => a + measure(sc, FONT.mini, p.t) + (i ? measure(sc, FONT.mini, sep) : 0), 0) + 8
  const x = 4
  const y = H - 15
  const gr = gfx(s, g, { hud: true })
  gr.fillStyle(INK, 0.88)
  gr.fillRect(x, y, w, 11)
  gr.fillStyle(TEAL)
  gr.fillRect(x, y + 11, w, 1)
  let cx = x + 4
  parts.forEach((p, i) => {
    if (i) cx += measure(sc, FONT.mini, sep)
    txt(s, g, cx, y + 3, p.t, { color: p.c ?? PAPER, hud: true })
    cx += measure(sc, FONT.mini, p.t)
  })
}

/** Tile centre in world px. */
export const tc = (t: number): number => t * TILE + 8

/**
 * The dojo dial: a box above tile (tx, ty) showing "G <value>" and arrows. UP/RIGHT turns it up a notch,
 * DOWN/LEFT down a notch (held keys repeat), A sets the value, B leaves it unchanged (null). `draw` is
 * called after every turn so the floor can show the value live.
 */
export async function dial(s: S, tx: number, ty: number, d: Dial, start: number, label = 'G', draw?: (v: number) => void): Promise<number | null> {
  const sc = ow(s)
  let v = start
  const g: Thing[] = []
  const paint = () => {
    for (const t of g) t.destroy()
    g.length = 0
    const str = `${label} ${sgn(v, d.tenths)}`
    const w = Math.max(54, miniW(s, str) + 26)
    // beside the player, on the side away from the plate: never over the plate or the bars above it
    const p = s.pos('player') ?? { x: tx, y: ty + 1 }
    const left = tx > p.x || (tx === p.x && p.x * TILE + 18 + w > sc.cameras.main.scrollX + 240)
    const x = left ? p.x * TILE - 2 - w : p.x * TILE + 18
    const y = p.y * TILE - 6
    const cx = x + w / 2 - 5
    const gr = gfx(s, g, { depth: DEPTH.over + 20 })
    gr.fillStyle(INK, 0.95)
    gr.fillRect(x, y, w, 24)
    gr.lineStyle(1, GOLD, 1)
    gr.strokeRect(x + 0.5, y + 0.5, w - 1, 23)
    // up / down arrows
    gr.fillStyle(GOLD)
    gr.fillTriangle(x + 6, y + 9, x + 10, y + 4, x + 14, y + 9)
    gr.fillTriangle(x + 6, y + 15, x + 10, y + 20, x + 14, y + 15)
    txt(s, g, cx + 5, y + 5, str, { font: FONT.dialog, color: v > 0 ? 0xffe8a0 : v < 0 ? 0xa8d0ff : PAPER, center: true, depth: DEPTH.over + 21 })
    txt(s, g, cx + 5, y + 17, 'A SET  B LEAVE', { color: GREY, center: true, depth: DEPTH.over + 21, shadow: false })
    draw?.(v)
  }
  // read-only marker for the playtest autopilot (tools/playtest/segments/stage4a.cjs): which dial is open
  const mark = (open: boolean) => { (window as unknown as { __llmmonDial?: unknown }).__llmmonDial = open ? { label, value: v, tx, ty } : null }
  paint()
  mark(true)
  s.sfx('menu_open')
  const result = await new Promise<number | null>((resolve) => {
    let frames = 0
    const done = (r: number | null) => {
      sc.events.off('update', fn)
      controls.consume('A', 'B')
      resolve(r)
    }
    const fn = () => {
      frames++
      if (frames < 3) return
      let out: number | null | undefined
      controls.each(() => {
        if (out !== undefined) return
        let k = 0
        if (controls.repeat('up', 14, 5) || controls.repeat('right', 14, 5)) k = 1
        else if (controls.repeat('down', 14, 5) || controls.repeat('left', 14, 5)) k = -1
        else if (controls.justPressed('A')) out = v
        else if (controls.justPressed('B')) out = null
        if (k) {
          const nv = dialStep(d, v, k)
          if (nv !== v) {
            v = nv
            s.sfx('select')
            paint()
            mark(true)
          } else s.sfx('bump')
        }
      })
      if (out !== undefined) done(out)
    }
    sc.events.on('update', fn)
  })
  for (const t of g) t.destroy()
  mark(false)
  return result
}

/** A flag holding a list of dial settings ("0.1,,-0.4,"): null = not set. */
export function readList(s: S, key: string, n: number): Array<number | null> {
  const raw = String(s.getFlag(key) ?? '')
  const parts = raw ? raw.split(',') : []
  return Array.from({ length: n }, (_, i) => (parts[i] === undefined || parts[i] === '' ? null : Number(parts[i])))
}
export function writeList(s: S, key: string, vals: Array<number | null>): void {
  s.setFlag(key, vals.map((v) => (v === null || v === undefined ? '' : String(v))).join(','))
}
export const num = (s: S, k: string, d = 0): number => {
  const v = s.getFlag(k)
  return typeof v === 'number' ? v : d
}
export const bump = (s: S, k: string): number => {
  const n = num(s, k) + 1
  s.setFlag(k, n)
  return n
}
