// Drawing helpers for Waterloo and the Wave Tower (gym6.ts, waterloo.ts): one overlay layer per map
// (graphics + mini-font chips in world space, a one-line HUD chip in screen space), cleared when the
// map changes. The same pattern as gym4.ts, kept in one place for Stage 4b.

import type Phaser from 'phaser'
import { PxText, measure } from '../ui/text'
import { DEPTH, FONT, H } from '../config'
import type { S } from './util'

export type Thing = { destroy(): void }
interface Layer { map: string; groups: Map<string, Thing[]> }
let layer: Layer | null = null
let hooked: Phaser.Scene | null = null
export const ow = (s: S): Phaser.Scene => s.game.scene.getScene('Overworld')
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
/** A fresh named group on the current map's layer (the old one with that name is destroyed). */
export function group(s: S, name: string): Thing[] {
  const L = getLayer(s)
  for (const t of L.groups.get(name) ?? []) t.destroy()
  const g: Thing[] = []
  L.groups.set(name, g)
  return g
}
export function gfx(s: S, g: Thing[], o: { depth?: number; hud?: boolean } = {}): Phaser.GameObjects.Graphics {
  const sc = o.hud ? uiScene(s) : ow(s)
  const gr = sc.add.graphics().setDepth(o.depth ?? (o.hud ? 789 : DEPTH.shadow - 4))
  if (o.hud) gr.setScrollFactor(0)
  g.push(gr)
  return gr
}
export function txt(s: S, g: Thing[], x: number, y: number, str: string, o: { font?: string; color?: number; depth?: number; center?: boolean; hud?: boolean; shadow?: boolean } = {}): PxText {
  const sc = o.hud ? uiScene(s) : ow(s)
  const font = (o.font ?? FONT.mini) as typeof FONT.mini
  const t = new PxText(sc, 0, 0, str, { font, color: o.color ?? 0xfcfaf0, shadowColor: 0x20222e, shadow: o.shadow === false ? 'none' : font === FONT.mini ? 'drop' : 'full' })
  t.setDepth(o.depth ?? (o.hud ? 790 : DEPTH.shadow - 3))
  if (o.hud) t.setScrollFactor(0)
  t.setPosition(o.center ? x - Math.ceil(measure(sc, font, str) / 2) : x, y)
  g.push(t)
  return t
}
/** A dark chip with mini text centred at (cx, y), in world space. */
export function chip(s: S, g: Thing[], cx: number, y: number, str: string, color = 0xfcfaf0, bg = 0x20222e, depth = DEPTH.over + 2): void {
  const w = measure(ow(s), FONT.mini, str) + 4
  const gr = gfx(s, g, { depth })
  gr.fillStyle(bg, 0.92)
  gr.fillRect(Math.round(cx - w / 2), y, w, 9)
  txt(s, g, cx, y + 2, str, { color, center: true, depth: depth + 1, shadow: false })
}
/**
 * One line of HUD chips. `top`: at the top-left (for floors whose puzzle reaches the bottom of the
 * screen); else bottom-left, under dialogs. Never over the middle of the screen, where the puzzle is.
 */
export function hud(s: S, parts: Array<{ t: string; c?: number }>, top = false): void {
  const g = group(s, 'hud')
  if (!parts.length) return
  const sc = uiScene(s)
  const sep = '  '
  const w = parts.reduce((a, p, i) => a + measure(sc, FONT.mini, p.t) + (i ? measure(sc, FONT.mini, sep) : 0), 0) + 8
  const x = 4
  const y = top ? 3 : H - 15
  const gr = gfx(s, g, { hud: true })
  gr.fillStyle(0x20222e, 0.88)
  gr.fillRect(x, y, w, 11)
  gr.fillStyle(0x48bcae)
  gr.fillRect(x, top ? y - 1 : y + 11, w, 1)
  let cx = x + 4
  parts.forEach((p, i) => {
    if (i) cx += measure(sc, FONT.mini, sep)
    txt(s, g, cx, y + 3, p.t, { color: p.c ?? 0xfcfaf0, hud: true })
    cx += measure(sc, FONT.mini, p.t)
  })
}
/** An invisible 16x16 texture for scripted props (collision + A-press; the look is drawn on the layer). */
export function blankTexture(s: S, key: string): string {
  const sc = ow(s)
  if (!sc.textures.exists(key)) {
    const gr = sc.add.graphics()
    gr.fillStyle(0x000000, 0)
    gr.fillRect(0, 0, 16, 16)
    gr.generateTexture(key, 16, 16)
    gr.destroy()
  }
  return key
}
export const num = (s: S, k: string, d: number): number => {
  const v = s.getFlag(k)
  return typeof v === 'number' ? v : d
}
/** Bump a counter flag and return the new value. */
export const bump = (s: S, k: string): number => { const n = num(s, k, 0) + 1; s.setFlag(k, n); return n }
/** A map object property of the sign / trigger that ran this script. */
export function objProp(s: S, key: string): unknown {
  const o = (s.ctx.trigger ?? s.ctx.sign) as { props?: Record<string, unknown> } | undefined
  return o?.props?.[key]
}
