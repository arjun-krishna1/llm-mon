// The League's battle instruments (CONTENT-S6B): one small panel at the top right, under the rule plate, for the rule in
// force. Readable at 240x160: two or three rows of mini text, a picture only where it says more (Radford's schedule).
//
//   Radford   LR SCHEDULE  STEP 2       a bar per step of his LLMMON's run (height = the largest step allowed;
//             [bars ......]             the peak is gold, the step now is white) and what fits now
//             MAX STEP 65 / PEAK: ANY
//   Howard    HIS ADAPTER IS TUNED ON   the move(s) of yours his team was tuned on, in red; the rest land harder
//             BLANK INFILL
//             ANY OTHER MOVE x1.25
//   Li        COLD: GREEDY              the band of the dial (the dial itself sits right of it), and at cold the
//             SHE WILL USE MAX POOL     move she has already chosen
//   Russell   NOTE IN CONTEXT           red while a note sits in your LLMMON's context, with the fix; green when clean
//             SWITCH OUT TO CLEAR IT
//   Champion  the exam's question sits on the rule plate (BattleScene); this panel shows the memorised-answer warning,
//             or the adapter (the nanochat question, fine_tune).
// Li's and Russell's panels sit at the left, under the foe's HUD plate (the top right is the foe's sprite, and Li's
// dial); Radford's and Howard's are short enough to sit at the top right, above the sprite's head.

import Phaser from 'phaser'
import { FONT, W } from '../../config'
import { PxText, measure } from '../../ui/text'
import { DEPTH } from './constants'
import type { ExamView, LrView, MoveView, TunedView } from '../core/events'
import { LR_OPEN, stepOf } from '../core/leagueRules'

const INK = 0x28222e
const PAPER = 0xfcfaf0
const LINE = 0x6880b8
const GOLD = 0xf8d838
const RED = 0xf87858
const GREEN = 0x60e070
const D = DEPTH.hud + 8
/** The left-hand panel's box: under the foe's HUD plate (x 0..120, y 10..37), above most of your LLMMON's back. */
const LEFT_X0 = 2
const LEFT_X1 = 112
const LEFT_Y = 39

type Row = { t: string; c?: number }

export class LeaguePanels {
  private scene: Phaser.Scene
  private g?: Phaser.GameObjects.Graphics
  private texts: PxText[] = []
  /** What the panel shows now (debug / autopilot). */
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

  /** A box of mini-text rows at the top right (`x0` = its left edge; Li's leaves room for the dial). */
  private box(rows: Row[], x0 = 134, extraH = 0, line = LINE, x1 = W - 2, y = 11): { x: number; y: number; w: number } {
    this.clear()
    if (!this.g) this.g = this.scene.add.graphics().setDepth(D)
    const w = x1 - x0
    const h = 4 + rows.length * 8 + extraH
    this.g.fillStyle(INK, 0.9)
    this.g.fillRect(x0, y, w, h)
    this.g.fillStyle(line)
    this.g.fillRect(x0, y + h - 1, w, 1)
    rows.forEach((r, i) => {
      const t = new PxText(this.scene, x0 + 3, y + 2 + i * 8 + (i > 0 ? extraH : 0), fit(this.scene, r.t, w - 6), { font: FONT.mini, color: r.c ?? PAPER, shadow: 'none' }).setDepth(D + 1)
      this.texts.push(t)
    })
    this.shown = rows.map((r) => r.t).join(' / ')
    return { x: x0, y, w }
  }

  /** Radford: the run's schedule, the step now, what fits. */
  setLr(lr: LrView): void {
    const head = lr.phase === 'peak' ? 'PEAK: ANY STEP FITS' : `MAX STEP ${lr.cap}`
    const b = this.box([{ t: `LR SCHEDULE  STEP ${lr.step}`, c: GOLD }, { t: head, c: lr.phase === 'peak' ? RED : PAPER }], 134, 10)
    // the bars, between the two rows: one per step (the last one repeats), the peak in gold, now in white
    const g = this.g!
    const n = lr.caps.length
    const bw = Math.max(3, Math.floor((b.w - 8) / n) - 1)
    const now = Math.min(n, lr.step) - 1
    lr.caps.forEach((cap, i) => {
      const open = cap >= LR_OPEN
      const hgt = open ? 9 : Math.max(2, Math.round((Math.min(100, cap) / 100) * 9))
      const x = b.x + 4 + i * (bw + 1)
      const col = i === now ? PAPER : open ? GOLD : i < now ? 0x506080 : 0x8098c0
      g.fillStyle(col)
      g.fillRect(x, b.y + 19 - hgt, bw, hgt)
    })
    this.shown = `LR STEP ${lr.step} ${lr.phase} ${head}`
  }

  /** Howard: the adapter tuned on your active LLMMON. */
  setTuned(t: TunedView, name: (id: string) => string): void {
    if (!t.moves.length) return this.clear()
    this.box([
      { t: 'HIS ADAPTER IS TUNED ON', c: GOLD },
      ...t.moves.map((id) => ({ t: name(id).toUpperCase(), c: RED })),
      { t: `ANY OTHER MOVE x${t.fresh}`, c: GREEN },
    ])
  }

  /** Li: the band of the dial; at cold, the move she already chose. */
  setPreview(band: 'cold' | 'warm' | 'hot', moveName: string | null): void {
    const rows: Row[] = band === 'cold'
      ? [{ t: 'COLD: GREEDY', c: 0x80c8f8 }, { t: moveName ? `NEXT: ${moveName.toUpperCase()}` : 'NO REPEATS: SHE BRACES' }]
      : band === 'hot'
        ? [{ t: 'HOT: MOVES MAY SAMPLE', c: RED }, { t: 'HER HITS LAND HARDER' }]
        : [{ t: 'WARM: PLAIN SAMPLING', c: PAPER }, { t: 'L/R TURNS THE DIAL', c: GOLD }]
    // (left, under the foe's HUD plate: the dial and the foe's sprite fill the top right)
    this.box(rows, LEFT_X0, 0, LINE, LEFT_X1, LEFT_Y)
  }

  /** Russell: a note in your active LLMMON's context. */
  setNote(on: boolean, mon: string, check: number): void {
    const pct = `CHECKS WITH YOU ${Math.round(check * 100)}%`
    // (left, under the foe's HUD plate, clear of the foe's sprite)
    if (on) this.box([{ t: `NOTE IN ${mon.toUpperCase()}'S CONTEXT`, c: RED }, { t: pct, c: check >= 0.55 ? GREEN : GOLD }, { t: 'SWITCH OUT TO CLEAR IT' }], LEFT_X0, 0, RED, LEFT_X1, LEFT_Y)
    else this.box([{ t: 'CONTEXT CLEAN', c: GREEN }, { t: pct }], LEFT_X0, 0, LINE, LEFT_X1, LEFT_Y)
  }

  /** The Champion: the memorised-answer warning, when the next use of a move would be one. */
  setExam(e: ExamView, name: (id: string) => string): void {
    if (e.repeat && e.repeat.run >= e.memo - 1) this.box([{ t: `${name(e.repeat.moveId).toUpperCase()} x${e.repeat.run} RUNNING`, c: GOLD }, { t: 'ONCE MORE IS MEMORISED: HALF', c: RED }])
    else this.clear()
  }
}

function fit(scene: Phaser.Scene, s: string, w: number): string {
  let t = s
  while (t.length > 3 && measure(scene, FONT.mini, t) > w) t = t.slice(0, -1)
  return t
}

/**
 * The move menu's caption per move for the League's rules (null: no League rule speaks, the gyms' captions apply).
 * Radford: does it fit this step? Howard: did he tune on it? Li (cold): is it the move you just used? The Champion: would
 * it be a memorised answer?
 */
export function leagueMoveKinds(moves: MoveView[], types: string[] | undefined, a: { lr?: LrView; tuned?: TunedView; temperature?: number; preview?: { band: string }; exam?: ExamView } | undefined, lastMove: string | undefined): { label: string; braced: boolean; warn?: boolean }[] | null {
  if (!a) return null
  if (a.exam?.repeat && a.exam.repeat.run >= a.exam.memo - 1) {
    const id = a.exam.repeat.moveId
    if (moves.some((m) => m.id === id)) return moves.map((m) => (m.id === id && m.category !== 'status' ? { label: 'MEMORISED x0.5', braced: false, warn: true } : { label: 'FRESH ANSWER', braced: false }))
  }
  if (a.lr) {
    const lr = a.lr
    return moves.map((m) => {
      if (m.category === 'status') return { label: 'NO STEP', braced: false }
      const step = stepOf(m.power, !!types?.includes(m.type) && m.type !== 'classic')
      return step > lr.cap ? { label: `STEP ${step}: TOO BIG`, braced: false, warn: true } : { label: `STEP ${step}: FITS`, braced: false }
    })
  }
  if (a.tuned) {
    const t = a.tuned
    return moves.map((m) => (m.category === 'status' ? { label: 'STATUS', braced: false } : t.moves.includes(m.id) ? { label: `HE TUNED x${t.tuned}`, braced: false, warn: true } : { label: `UNTUNED x${t.fresh}`, braced: false }))
  }
  if (a.preview?.band === 'cold' && lastMove) {
    return moves.map((m) => (m.id === lastMove && m.category !== 'status' ? { label: 'REPEAT: BRACED', braced: false, warn: true } : { label: 'GREEDY: SAFE', braced: false }))
  }
  return null
}
