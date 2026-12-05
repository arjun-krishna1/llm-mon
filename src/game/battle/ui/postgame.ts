// The post-game's battle instruments (CONTENT-S7A), one small panel each, in the League panels' style (league.ts): mini
// text on an ink box, readable at 240x160, at the left under the foe's HUD plate (the top right is the foe's sprite).
//
//   the Mark I (linear)        ITS LINE: a 2x2 board (PHYS / SPEC across, STRONG / LIGHT down): the braced cells lit gold
//                              with the line between them; "NO LINE FITS" when your last attacks sit on a diagonal
//   the Transformer (query_key) ATTENTION: its four queries (labs), a bar per LLMMON of yours (the weights, summing to
//                              100%; yours on the field in gold/red) and what its next hit on it lands at
//   AlphaGo (move_37)           a stone on the board: "CONNECTS NEXT TURN" and the fix ("A STATUS MOVE CUTS IT")
//   Turing (imitation)          "IN DISGUISE" and, in the first battle only, the fix ("ASK: STATUS MOVE OR CARD")
// The move menu's captions (`postgameMoveKinds`): the Mark I's board (BRACED x0.5 / OUTSIDE ITS LINE), Turing's disguise.

import Phaser from 'phaser'
import { FONT } from '../../config'
import { PxText, measure } from '../../ui/text'
import { DEPTH } from './constants'
import type { ArenaView, MoveView } from '../core/events'
import { cellOf } from '../core/postgameRules'
import { TYPES } from '../../data/typechart'

const INK = 0x28222e
const PAPER = 0xfcfaf0
const LINE = 0x6880b8
const GOLD = 0xf8d838
const RED = 0xf87858
const GREEN = 0x60e070
const D = DEPTH.hud + 8
const X0 = 2
const X1 = 112
const Y = 39

export class PostgamePanels {
  private scene: Phaser.Scene
  private g?: Phaser.GameObjects.Graphics
  private texts: PxText[] = []
  shown = ''

  constructor(scene: Phaser.Scene) {
    this.scene = scene
  }

  destroy(): void {
    this.clear()
    this.g?.destroy()
    this.g = undefined
  }

  clear(): void {
    this.g?.clear()
    for (const t of this.texts) t.destroy()
    this.texts = []
    this.shown = ''
  }

  private box(rows: Array<{ t: string; c?: number }>, extraH = 0, line = LINE): void {
    this.clear()
    if (!this.g) this.g = this.scene.add.graphics().setDepth(D)
    const w = X1 - X0
    const h = 4 + rows.length * 8 + extraH
    this.g.fillStyle(INK, 0.9)
    this.g.fillRect(X0, Y, w, h)
    this.g.fillStyle(line)
    this.g.fillRect(X0, Y + h - 1, w, 1)
    rows.forEach((r, i) => {
      const t = new PxText(this.scene, X0 + 3, Y + 2 + i * 8 + (i > 0 ? extraH : 0), fit(this.scene, r.t, w - 6), { font: FONT.mini, color: r.c ?? PAPER, shadow: 'none' }).setDepth(D + 1)
      this.texts.push(t)
    })
    this.shown = rows.map((r) => r.t).join(' / ')
  }

  /** Redraw for the rule in force (nothing: clear). True when a post-game rule spoke. */
  sync(a: ArenaView | undefined): boolean {
    if (!a) return false
    if (a.line) {
      const L = a.line
      const xor = L.used.length === 2 && ((L.used.includes('PS') && L.used.includes('SL')) || (L.used.includes('PL') && L.used.includes('SS')))
      this.box([{ t: 'ITS LINE', c: GOLD }, { t: xor ? 'NO LINE FITS YOUR PAIR' : L.braced.length ? 'GOLD CELLS: BRACED x0.5' : 'NOTHING BRACED YET', c: xor ? GREEN : PAPER }], 18)
      // the board: 2 x 2 cells, PHYS | SPEC across, STRONG over LIGHT (a dot: a cell of your last three attacks)
      const g = this.g!
      const bx = X0 + 44
      const by = Y + 11
      const cell: Record<string, [number, number]> = { PS: [0, 0], SS: [1, 0], PL: [0, 1], SL: [1, 1] }
      for (const [c, [cx, cy]] of Object.entries(cell)) {
        g.fillStyle(L.braced.includes(c) ? GOLD : 0x405070, 1)
        g.fillRect(bx + cx * 14, by + cy * 8, 13, 7)
        if (L.used.includes(c)) {
          g.fillStyle(INK, 1)
          g.fillRect(bx + cx * 14 + 5, by + cy * 8 + 2, 3, 3)
        }
      }
      const label = (t: string, x: number, y: number) => this.texts.push(new PxText(this.scene, x, y, t, { font: FONT.mini, color: 0xd4dae6, shadow: 'none' }).setDepth(D + 1))
      label('PHYS', bx - 2, Y + 2)
      label('SPEC', bx + 26, Y + 2)
      label('STRONG', X0 + 4, by)
      label('LIGHT', X0 + 4, by + 8)
      this.shown = `LINE braced ${L.braced.join(',')} used ${L.used.join(',')}`
      return true
    }
    if (a.query) {
      const name = (t: string) => (TYPES[t as keyof typeof TYPES]?.name ?? String(t ?? '?')).toUpperCase()
      const m = a.query.mult
      const ws = (a.query.weights ?? []).slice(0, 6)
      // the heads' queries, then one bar per LLMMON of yours still standing: its share of the attention (they sum to 100%)
      this.box([
        { t: 'ATTENTION ON YOUR TEAM', c: GOLD },
        { t: fit(this.scene, queryLine(a.query.queries.map(name)), 98) },
        { t: `ON YOURS NOW: x${m}`, c: m >= 1.4 ? RED : m <= 0.8 ? GREEN : PAPER },
      ], ws.length * 6, m >= 1.4 ? RED : LINE)
      const g = this.g!
      ws.forEach((w, k) => {
        const y = Y + 11 + k * 6
        const active = a.query!.activeIndex === w.partyIndex
        this.texts.push(new PxText(this.scene, X0 + 3, y - 1, fit(this.scene, w.name.replace(/\s*\(.*\)$/, '').toUpperCase(), 52), { font: FONT.mini, color: active ? GOLD : 0xd4dae6, shadow: 'none' }).setDepth(D + 1))
        g.fillStyle(0x405070, 1)
        g.fillRect(X0 + 58, y + 1, 42, 3)
        g.fillStyle(active ? RED : GOLD, 1)
        g.fillRect(X0 + 58, y + 1, Math.max(1, Math.round(42 * w.w)), 3)
      })
      this.shown = `ATTENTION ${ws.map((w) => `${w.name} ${Math.round(w.w * 100)}%`).join(', ')} x${m}`
      return true
    }
    if (a.stone && a.stone.left > 0) {
      this.box([{ t: 'A STRANGE STONE', c: GOLD }, { t: a.stone.left === 1 ? 'IT CONNECTS THIS TURN' : 'IT CONNECTS SOON', c: RED }, { t: 'A STATUS MOVE CUTS IT', c: GREEN }], 0, RED)
      return true
    }
    if (a.disguise) {
      // (the fix is spelled out in the first battle only: `hints`)
      if (a.disguise.hidden) this.box(a.disguise.hints ? [{ t: 'IN DISGUISE', c: GOLD }, { t: 'IT EXPECTS THE OBVIOUS HIT', c: RED }, { t: 'ASK: STATUS MOVE OR CARD', c: GREEN }] : [{ t: 'IN DISGUISE?', c: GOLD }, { t: 'LOOKS ARE NOT EVIDENCE' }])
      else this.box([{ t: 'SEEN THROUGH', c: GREEN }, { t: 'THE CHART READS TRUE' }])
      return true
    }
    if (a.stone) {
      this.clear()
      return true
    }
    return false
  }
}

/** The heads' queries on one line: repeats collapse to "NAME x2" so four labs fit the panel. */
function queryLine(names: string[]): string {
  const n = new Map<string, number>()
  for (const q of names) n.set(q, (n.get(q) ?? 0) + 1)
  return [...n].map(([q, k]) => (k > 1 ? `${q} x${k}` : q)).join(' ')
}

function fit(scene: Phaser.Scene, s: string, w: number): string {
  let t = s
  while (t.length > 3 && measure(scene, FONT.mini, t) > w) t = t.slice(0, -1)
  return t
}

/** The move menu's caption per move for the post-game's rules (null: none speaks). */
export function postgameMoveKinds(moves: MoveView[], a: ArenaView | undefined): { label: string; braced: boolean; warn?: boolean }[] | null {
  if (!a) return null
  if (a.line) {
    const braced = a.line.braced
    return moves.map((m) => {
      const c = cellOf(m.category, m.power)
      if (!c) return { label: 'STATUS: NOT ON BOARD', braced: false }
      return braced.includes(c) ? { label: 'INSIDE ITS LINE x0.5', braced: true, warn: true } : { label: 'OUTSIDE ITS LINE', braced: false }
    })
  }
  // Turing: captions in the first battle only (`hints`); after that the menu reads plain
  if (a.disguise?.hidden && a.disguise.hints) return moves.map((m) => (m.category === 'status' ? { label: 'ASKS A QUESTION', braced: false } : { label: 'A GUESS AT WHAT IT IS', braced: false }))
  if (a.stone && a.stone.left > 0) return moves.map((m) => (m.category === 'status' ? { label: 'CUTS THE STONE', braced: false } : { label: 'LEAVES THE STONE', braced: false, warn: true }))
  return null
}
