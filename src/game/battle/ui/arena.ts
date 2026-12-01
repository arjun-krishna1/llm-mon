// Arena-rule presentation (stage 1): the rule plate, first-time rule card, phase banner,
// ability banner, held-item pop, and the "instrument" widgets each rule needs:
// bigram table, token meter, temperature dial, EVAL lamp, Pause Protocol keyholes.
// Everything is calm and flat on purpose (SAFETY_ARC §5: unsettling through clean
// presentation, never horror). Layout notes in docs/BATTLE_UI.md "Arena rules".

import Phaser from 'phaser'
import { FONT, W } from '../../config'
import { audio } from '../../audio'
import { params } from '../../params'
import { PxText, measure } from '../../ui/text'
import { Window } from '../../ui/Window'
import { DEPTH } from './constants'
import { animate, heldItemIcon, tween, wait } from './util'
import type { Stage } from './Stage'
import type { Side } from '../core'
import type { AttentionView, BigramTableView, ContextView, FieldView, OddsView } from '../core/events'

const INK = 0x28222e
const NAVY = 0x283048
const PAPER = 0xfcfaf0
const LINE = 0x6880b8
const GOLD = 0xf8d838
export const PROBE = 0x60e070
const D = DEPTH.hud + 8

/**
 * The labs whose keys the Pause Protocol needs, in key order (long name, short name). Keys are held by each lab's
 * fictional delegate, never by a real person (STORY_BIBLE §3, SAFETY_ARC §5 and §7).
 */
const KEY_NAMES: [string, string][] = [
  ['ANTHROPIC', 'ANT'], ['OPENAI', 'OAI'], ['GOOGLE', 'GGL'], ['META', 'MTA'], ['MISTRAL', 'MST'], ['MICROSOFT', 'MSF'],
]

/** CONTENT-S6C: each lab's colour on the key row (data/typechart.ts TYPES colours; Scorewell's gold). */
const LAB_KEY_COLOR: Record<string, number> = {
  anthropic: 0xd0642a, openai: 0x2a9490, google: 0x3f6cc0, zhipu: 0x6c54bc, deepseek: 0x40507c, mistral: 0xe8b830, moonshot: 0x58b257,
  cohere: 0x946240, xai: 0x8890a8, meta: 0x6ca8d4, microsoft: 0xc04444, alibaba: 0xe09c74, scorewell: 0xf8d838,
}

/** Finale phase titles (SAFETY_ARC §5). */
export const PHASE_TITLES = ['THE MODEL STUDENT', 'MOVING THE NEEDLE', 'STAYING ON', 'THE KEYS']

function mini(scene: Phaser.Scene, x: number, y: number, s: string, color = PAPER, depth = D + 1): PxText {
  return new PxText(scene, x, y, s, { font: FONT.mini, color, shadow: 'none' }).setDepth(depth)
}

export class ArenaLayer {
  private scene: Phaser.Scene
  private objs: { destroy(): void }[] = []

  constructor(scene: Phaser.Scene) {
    this.scene = scene
  }

  destroy(): void {
    for (const o of this.objs) o.destroy()
    this.objs = []
  }

  // ================================================================ rule plate (top centre)

  private plateG?: Phaser.GameObjects.Graphics
  private plateT?: PxText
  private plateHint?: PxText
  plateText = ''

  /** Persistent pill at the top centre naming the active rule(s). `hint` = a control hint (e.g. "C: TABLE"). */
  setPlate(text: string | null, hint = ''): void {
    if (!this.plateG) {
      this.plateG = this.scene.add.graphics().setDepth(D)
      this.plateT = mini(this.scene, 0, 2, '')
      this.plateHint = mini(this.scene, 0, 2, '', GOLD)
      this.objs.push(this.plateG, this.plateT, this.plateHint)
    }
    this.plateText = text ?? ''
    const g = this.plateG
    g.clear()
    this.plateT!.setText(text ?? '')
    this.plateHint!.setText(text ? hint : '')
    if (!text) return
    const tw = measure(this.scene, FONT.mini, text)
    const hw = hint ? measure(this.scene, FONT.mini, hint) + 6 : 0
    const w = tw + hw + 10
    const x = Math.round(W / 2 - w / 2)
    g.fillStyle(INK, 0.88)
    g.fillRect(x + 1, 0, w - 2, 9)
    g.fillRect(x, 1, w, 7)
    g.fillStyle(LINE)
    g.fillRect(x + 2, 8, w - 4, 1)
    this.plateT!.setPosition(x + 5, 2)
    this.plateHint!.setPosition(x + 5 + tw + 6, 2)
  }

  /** First time a rule is met: a card drops in and stays while its explanation is read. */
  async ruleCard(name: string): Promise<{ close(): Promise<void> }> {
    const s = this.scene
    const w = Math.max(128, measure(s, FONT.dialog, name) + 28)
    const h = 32
    const x = Math.round(W / 2 - w / 2)
    const y = 34
    const win = new Window(s, x, y, w, h, 'ui/frame_menu').setDepth(DEPTH.window)
    const head = mini(s, 0, y + 5, 'ARENA RULE', 0xc04820, DEPTH.window + 1)
    head.setPosition(Math.round(W / 2 - measure(s, FONT.mini, 'ARENA RULE') / 2), y + 5)
    const t = new PxText(s, Math.round(W / 2 - measure(s, FONT.dialog, name) / 2), y + 13, name).setDepth(DEPTH.window + 1)
    const parts = [win.obj, head.main, ...t.objects()]
    const y0 = parts.map((p) => p.y)
    parts.forEach((p, i) => (p.y = y0[i] - 60))
    audio.sfx('menu_open')
    await animate(s, 260, (k) => parts.forEach((p, i) => (p.y = Math.round(y0[i] - 60 * (1 - k) * (1 - k)))), 'Linear')
    return {
      close: async () => {
        // the card folds up into the plate
        await animate(s, 200, (k) => parts.forEach((p, i) => {
          p.y = Math.round(y0[i] - (y0[i] - 0) * k)
          p.setAlpha(1 - k)
        }))
        win.destroy()
        head.destroy()
        t.destroy()
      },
    }
  }

  /** Finale: a calm band crosses the field between phases. */
  async phaseBanner(phase: number): Promise<void> {
    const s = this.scene
    const title = PHASE_TITLES[phase - 1] ?? ''
    const g = s.add.graphics().setDepth(DEPTH.window)
    const head = mini(s, 0, 46, `PHASE ${phase} OF 4`, 0xa0b8e0, DEPTH.window + 1)
    const t = new PxText(s, 0, 54, title, { color: PAPER, shadow: 'drop', shadowColor: 0x101828 }).setDepth(DEPTH.window + 1)
    const hw = measure(s, FONT.mini, head.text)
    const tw = measure(s, FONT.dialog, title)
    const draw = (off: number, a: number) => {
      g.clear()
      g.fillStyle(NAVY, 0.92 * a)
      g.fillRect(0, 40, W, 30)
      g.fillStyle(LINE, a)
      g.fillRect(0, 40, W, 1)
      g.fillRect(0, 69, W, 1)
      head.setPosition(Math.round(W / 2 - hw / 2 + off), 45).setAlpha(a)
      t.setPosition(Math.round(W / 2 - tw / 2 + off), 53).setAlpha(a)
    }
    audio.sfx('menu_open')
    await animate(s, 300, (k) => draw(Math.round((1 - k) * -W), k))
    await wait(s, 1300)
    await animate(s, 260, (k) => draw(Math.round(k * 40), 1 - k))
    g.destroy()
    head.destroy()
    t.destroy()
  }

  // ================================================================ ability banner + held items

  /**
   * GBA-style ability banner: slides in from the owner's edge (enemy: top right, player:
   * bottom left), holds, slides back. Resolves once it is in; it leaves by itself.
   */
  async abilityBanner(side: Side, owner: string, ability: string): Promise<void> {
    const s = this.scene
    const w = Math.max(92, Math.max(measure(s, FONT.dialog, ability), measure(s, FONT.mini, owner)) + 18)
    const h = 28
    const y = side === 'enemy' ? 14 : 84
    const home = side === 'enemy' ? W - w : 0
    const away = side === 'enemy' ? W + 4 : -w - 4
    const win = new Window(s, away, y, w, h, 'ui/frame_dialog').setDepth(DEPTH.window - 5)
    const o = mini(s, away + 9, y + 6, owner.toUpperCase(), 0x6880b8, DEPTH.window - 4)
    const t = new PxText(s, away + 9, y + 12, ability).setDepth(DEPTH.window - 4)
    const parts: { x: number }[] = [win.obj, o.main, ...t.objects()]
    const dx = parts.map((p) => p.x - away)
    const place = (x: number) => parts.forEach((p, i) => (p.x = Math.round(x + dx[i])))
    audio.sfx('select')
    await animate(s, 180, (k) => place(away + (home - away) * (1 - (1 - k) * (1 - k))))
    s.time.delayedCall(params.fast ? 0 : 1100, () => {
      void animate(s, 180, (k) => place(home + (away - home) * k * k)).then(() => {
        win.destroy()
        o.destroy()
        t.destroy()
      })
    })
  }

  /** Held item fired: its icon pops over the mon with a ring; consumed items crumble. */
  async heldItemPop(stage: Stage, side: Side, itemId: string, consumed: boolean): Promise<void> {
    const s = this.scene
    const c = stage.center(side)
    const ic = heldItemIcon(itemId)
    const img = s.add.image(c.x, c.y - 26, ic.key).setTint(ic.tint).setDepth(DEPTH.fxTop + 2).setScale(0)
    const g = s.add.graphics().setDepth(DEPTH.fxTop + 1)
    audio.sfx('stat_up')
    await tween(s, img, 160, { scale: 2, ease: 'Back.Out' })
    await animate(s, 260, (k) => {
      g.clear()
      g.lineStyle(1, PAPER, 1 - k)
      g.strokeCircle(img.x, img.y, 6 + k * 12)
    })
    g.destroy()
    if (consumed) {
      // four little bits drop away
      const bits = [-1, 1, -1, 1].map((sx, i) => s.add.image(img.x + sx * 2, img.y + (i < 2 ? -2 : 2), 'bfx/pixel').setTint(ic.tint).setDepth(DEPTH.fxTop + 2))
      img.destroy()
      await animate(s, 300, (k) => bits.forEach((b, i) => {
        b.x += (i % 2 ? 1 : -1) * 0.6
        b.y += k * 2.2
        b.setAlpha(1 - k)
      }))
      bits.forEach((b) => b.destroy())
    } else {
      await tween(s, img, 200, { scale: 1, alpha: 0, ease: 'Quad.In' })
      img.destroy()
    }
  }

  /** Enemy trainer used an item: a small icon drops onto their mon with a sparkle. */
  async enemyItem(stage: Stage, itemId: string): Promise<void> {
    const s = this.scene
    const c = stage.center('enemy')
    const ic = heldItemIcon(itemId)
    const img = s.add.image(W + 8, c.y - 40, ic.key).setTint(ic.tint).setDepth(DEPTH.fxTop + 2).setScale(2)
    audio.sfx('orb_throw')
    await animate(s, 300, (k) => {
      img.x = Math.round(W + 8 + (c.x - W - 8) * k)
      img.y = Math.round(c.y - 40 + Math.sin(k * Math.PI) * -10 + k * 20)
    })
    await tween(s, img, 180, { scale: 0, alpha: 0, ease: 'Quad.In' })
    img.destroy()
  }

  /**
   * The Probe's correction: a small green caption on the box's top edge with the true
   * reading, under a lying battle line. Stays until the next line.
   */
  probeCaption(text: string | null): void {
    this.captionObjs.forEach((o) => o.destroy())
    this.captionObjs = []
    if (!text) return
    const s = this.scene
    const str = `PROBE: ${text.toUpperCase()}`
    const w = measure(s, FONT.mini, str) + 8
    const x = 6
    const y = 104
    const g = s.add.graphics().setDepth(DEPTH.box + 5)
    g.fillStyle(0x10301c, 0.92)
    g.fillRect(x, y, w, 9)
    g.fillStyle(PROBE)
    g.fillRect(x, y + 8, w, 1)
    const t = mini(s, x + 4, y + 2, str, PROBE, DEPTH.box + 6)
    this.captionObjs.push(g, t)
  }

  private captionObjs: { destroy(): void }[] = []

  // ================================================================ instruments (top right)

  // ---- token meter (Gym 8): a vertical fuel gauge, shared by both sides
  private budgetG?: Phaser.GameObjects.Graphics
  private budgetT?: PxText
  private budgetL?: PxText
  budget = { remaining: 24, max: 24, shown: false }

  setBudget(remaining: number, max: number, flashFrom?: number, flashColor?: number): void {
    if (!this.budgetG) {
      this.budgetG = this.scene.add.graphics().setDepth(D)
      this.budgetL = mini(this.scene, 222, 2, 'TOK')
      this.budgetT = mini(this.scene, 222, 62, '')
      this.objs.push(this.budgetG, this.budgetL, this.budgetT)
    }
    this.budget = { remaining, max, shown: true }
    this.budgetL!.setText('TOK')
    const g = this.budgetG
    g.clear()
    const x = 226
    const top = 10
    const cells = Math.max(1, max)
    const ch = Math.max(1, Math.floor(48 / cells))
    const h = cells * ch
    g.fillStyle(INK, 0.85)
    g.fillRect(x - 3, top - 2, 10, h + 4)
    for (let i = 0; i < cells; i++) {
      // fills from the bottom: remaining cells are lit
      const lit = i < remaining
      const flash = flashFrom !== undefined && i >= remaining && i < flashFrom
      const y = top + h - (i + 1) * ch
      g.fillStyle(flash ? (flashColor ?? PAPER) : lit ? (remaining / cells > 0.25 ? 0x50b0f8 : 0xf8d838) : 0x404868)
      g.fillRect(x - 1, y, 6, Math.max(1, ch - (ch > 1 ? 1 : 0)))
    }
    this.budgetT!.setText(String(remaining)).setPosition(229 - Math.ceil(measure(this.scene, FONT.mini, String(remaining)) / 2), top + h + 4)
    this.budgetL!.setPosition(229 - 6, 2)
  }

  /** A move spent `cost` tokens: the spent cells flash, then go dark; `cutOff` flashes red and shakes. */
  async drainBudget(remaining: number, max: number, cost: number, cutOff: boolean): Promise<void> {
    const before = Math.min(max, remaining + cost)
    if (!params.fast) {
      for (let i = 0; i < 3; i++) {
        this.setBudget(remaining, max, before, cutOff ? 0xf85848 : PAPER)
        await wait(this.scene, 70)
        this.setBudget(remaining, max)
        await wait(this.scene, 50)
      }
    }
    this.setBudget(remaining, max)
    if (cutOff) {
      audio.sfx('bump')
      const g = this.budgetG!
      const x0 = g.x
      await animate(this.scene, 240, (k) => (g.x = x0 + Math.round(Math.sin(k * Math.PI * 6) * 2 * (1 - k))))
      g.x = x0
    }
  }

  // ---- LOSS meter (Gym 1 gradient descent): the enemy's training, one notch per turn
  private lossG?: Phaser.GameObjects.Graphics
  private lossL?: PxText
  private lossT?: PxText
  loss = { value: 3, max: 3, shown: false }

  /** Draw the meter: `max` notches, `value` of them lit (red = untrained, green = converged). */
  setLoss(value: number, max: number, flash?: { from: number; color: number }, jitter = 0): void {
    if (!this.lossG) {
      this.lossG = this.scene.add.graphics().setDepth(D)
      this.lossL = mini(this.scene, 0, 0, 'LOSS')
      this.lossT = mini(this.scene, 0, 0, '')
      this.objs.push(this.lossG, this.lossL, this.lossT)
    }
    this.loss = { value, max, shown: true }
    this.lossL!.setText('LOSS')
    const g = this.lossG
    g.clear()
    const cell = 9
    const w = 32 + max * (cell + 1)
    const x = W - 2 - w + jitter
    const y = 11
    g.fillStyle(INK, 0.88)
    g.fillRect(x, y, w, 12)
    g.fillStyle(LINE)
    g.fillRect(x, y + 11, w, 1)
    for (let i = 0; i < max; i++) {
      const lit = i < value
      const fl = flash && ((i >= value && i < flash.from) || (i < value && i >= flash.from))
      const col = fl ? flash!.color : lit ? (value >= max ? 0xf85848 : value > 1 ? 0xf8a038 : 0xf8d838) : 0x404868
      g.fillStyle(col)
      g.fillRect(x + 22 + i * (cell + 1), y + 3, cell, 6)
    }
    this.lossL!.setPosition(x + 3, y + 3)
    this.lossT!.setText(String(value)).setColor(value <= 0 ? PROBE : PAPER)
    this.lossT!.setPosition(x + w - 8, y + 3)
  }

  /** The meter moves: a step drains a notch (the foe got better), noise refills one with static. */
  async moveLoss(value: number, max: number, reason: 'start' | 'step' | 'noise'): Promise<void> {
    const from = this.loss.shown ? this.loss.value : value
    if (reason === 'start' || from === value || params.fast) {
      if (reason === 'noise' && !params.fast) audio.sfx('tamper_glitch')
      this.setLoss(value, max)
      return
    }
    audio.sfx(reason === 'step' ? 'stat_up' : 'tamper_glitch')
    const color = reason === 'step' ? PAPER : 0xb080f8
    for (let i = 0; i < 3; i++) {
      this.setLoss(value, max, { from, color }, reason === 'noise' ? (i % 2 ? 1 : -1) : 0)
      await wait(this.scene, 80)
      this.setLoss(value, max)
      await wait(this.scene, 60)
    }
  }

  // ---- context window (Gym 3): your last three moves as kind chips, and the kind it braces for.
  // Top right, where Gym 1's LOSS meter sits: CONTEXT [PHY][SPE][ - ]  BRACING: PHYSICAL
  private ctxG?: Phaser.GameObjects.Graphics
  private ctxT: PxText[] = []
  private ctx: ContextView | null = null

  setContext(c: ContextView, flash = -1): void {
    if (!this.ctxG) {
      this.ctxG = this.scene.add.graphics().setDepth(D)
      this.objs.push(this.ctxG)
    }
    for (const t of this.ctxT) t.destroy()
    this.ctxT = []
    this.ctx = c
    const g = this.ctxG
    g.clear()
    const KIND: Record<string, { s: string; col: number }> = {
      physical: { s: 'PHY', col: 0xe86848 }, special: { s: 'SPE', col: 0x5890f0 }, status: { s: 'STA', col: 0x9890a8 },
    }
    const cell = 17
    const n = c.window.length
    const w = 34 + n * (cell + 1)
    const x = W - 2 - w
    const y = 11
    g.fillStyle(INK, 0.88)
    g.fillRect(x, y, w, 21)
    g.fillStyle(LINE)
    g.fillRect(x, y + 20, w, 1)
    const t = (tx: number, ty: number, s: string, col = PAPER) => {
      const p = mini(this.scene, tx, ty, s, col)
      this.ctxT.push(p)
      this.objs.push(p)
    }
    t(x + 3, y + 3, 'CONTEXT')
    c.window.forEach((k, i) => {
      const cx = x + 32 + i * (cell + 1)
      const kk = k ? KIND[k] : null
      const lit = !!k && k === c.brace
      g.fillStyle(i === flash ? PAPER : kk ? kk.col : 0x404868)
      g.fillRect(cx, y + 2, cell, 7)
      if (lit) {
        g.lineStyle(1, GOLD)
        g.strokeRect(cx - 0.5, y + 1.5, cell + 1, 8)
      }
      t(cx + 2, y + 3, kk ? kk.s : ' - ', kk ? INK : 0x9098b0)
    })
    const brace = c.brace ? `BRACING: ${c.brace.toUpperCase()}${c.hard ? ' x1/2' : ''}` : 'BRACING: NOTHING'
    t(x + 3, y + 12, brace, c.brace ? 0xffb0a0 : PROBE)
  }

  /** A move was read: the chips shift left and the new one flashes in. */
  async moveContext(c: ContextView): Promise<void> {
    const changed = !this.ctx || JSON.stringify(this.ctx.window) !== JSON.stringify(c.window)
    if (!changed || params.fast) {
      this.setContext(c)
      return
    }
    audio.sfx(c.brace ? 'stat_up' : 'select')
    for (let i = 0; i < 2; i++) {
      this.setContext(c, c.window.length - 1)
      await wait(this.scene, 70)
      this.setContext(c)
      await wait(this.scene, 50)
    }
  }

  // ---- receptive field (Gym 6): both sides' runs of same-type hits, as eight cells that fuse.
  // Left, under the foe's plate (clear of both sprites and both plates):
  //   FIELD FOE [##|##|..|..] x1.2      cells lit per hit in a row; a pair joins two cells,
  //         YOU [####|....]   x1.35     a pair of pairs four (gold), the whole wave eight (pink).
  private fieldG?: Phaser.GameObjects.Graphics
  private fieldT: PxText[] = []
  private field: FieldView | null = null

  setField(f: FieldView, flash?: 'player' | 'enemy', broke?: 'player' | 'enemy'): void {
    if (!this.fieldG) {
      this.fieldG = this.scene.add.graphics().setDepth(D)
      this.objs.push(this.fieldG)
    }
    for (const t of this.fieldT) t.destroy()
    this.fieldT = []
    this.field = f
    const g = this.fieldG
    g.clear()
    const cell = 5
    const w = 104
    // left, under the foe's plate: the top right is the foe's sprite (and the player's side is below)
    const x = 2
    const y = 35
    g.fillStyle(INK, 0.88)
    g.fillRect(x, y, w, 21)
    g.fillStyle(LINE)
    g.fillRect(x, y + 20, w, 1)
    const t = (tx: number, ty: number, s: string, col = PAPER) => {
      const p = mini(this.scene, tx, ty, s, col)
      this.fieldT.push(p)
      this.objs.push(p)
    }
    t(x + 3, y + 7, 'FIELD', 0x9098b0)
    const LV = [PAPER, 0x58d8e8, GOLD, 0xf890d0]
    ;(['enemy', 'player'] as const).forEach((side, row) => {
      const v = f[side]
      const ry = y + 2 + row * 9
      t(x + 26, ry + 1, side === 'enemy' ? 'FOE' : 'YOU', side === 'enemy' ? 0xffb0a0 : 0xa8d8ff)
      const cx0 = x + 42
      const lit = Math.min(8, v.run)
      for (let i = 0; i < 8; i++) {
        // cells inside a fused group touch (no gap): pairs at level 1, quads at 2, all eight at 3
        const groupW = v.level >= 1 && i < lit ? 2 ** Math.min(3, v.level) : 1
        const gap = groupW > 1 && (i + 1) % groupW !== 0 ? 0 : 1
        const col = i < lit ? (flash === side ? PAPER : LV[v.level]) : broke === side ? 0x803848 : 0x404868
        g.fillStyle(col)
        g.fillRect(cx0 + i * (cell + 1), ry + 1, cell + (gap ? 0 : 1), 6)
      }
      t(cx0 + 8 * (cell + 1) + 3, ry + 1, v.level ? `x${v.mult}` : v.run ? 'x1' : '--', v.level ? LV[v.level] : 0x9098b0)
    })
  }

  /** A hit was counted: the new cell flashes in; a fuse flashes the whole group; a break flashes red. */
  async moveField(f: FieldView, fused?: 'player' | 'enemy', broke?: 'player' | 'enemy'): Promise<void> {
    const changed = !this.field || JSON.stringify(this.field) !== JSON.stringify(f)
    if (!changed || params.fast) {
      this.setField(f)
      return
    }
    if (fused) audio.sfx('stat_up')
    else if (broke) audio.sfx('stat_down')
    for (let i = 0; i < (fused || broke ? 2 : 1); i++) {
      this.setField(f, fused, broke)
      await wait(this.scene, fused ? 90 : 60)
      this.setField(f)
      await wait(this.scene, 50)
    }
  }

  // ---- probs minus one (Gym 5): the foe's odds on each of your moves, as four bars, and the step.
  // Top right, where the other gyms' strips sit:
  //   GRAPH ##  45%  AUTOC #  12%     four cells (label, bar, odds). After your move each cell shows its
  //   PATTE #   25%  BACKP ## 18%     gradient, p - onehot (the move you used: p - 1, gold), for a beat,
  //                                    then the bars step against it. Red = braced (40%+), green = doubted.
  private oddsG?: Phaser.GameObjects.Graphics
  private oddsT: PxText[] = []

  setOdds(o: OddsView, name: (id: string) => string, showStep = false): void {
    if (!this.oddsG) {
      this.oddsG = this.scene.add.graphics().setDepth(D)
      this.objs.push(this.oddsG)
    }
    for (const t of this.oddsT) t.destroy()
    this.oddsT = []
    const g = this.oddsG
    g.clear()
    // compact: a 2x2 grid of cells (label, bar, odds or gradient), 21 px tall like the other gyms' strips.
    // FIX-S4A: six-letter names (five read as "SUMMA", "ANALO"), and below the foe's head, not over it
    const rows = o.moves.slice(0, 4)
    const cw = 58
    const w = cw * 2 + 4
    const x = W - 2 - w
    const y = 41
    const h = 21
    g.fillStyle(INK, 0.88)
    g.fillRect(x, y, w, h)
    g.fillStyle(showStep && o.last ? GOLD : LINE)
    g.fillRect(x, y + h - 1, w, 1)
    const t = (tx: number, ty: number, str: string, col = PAPER) => {
      const p = mini(this.scene, tx, ty, str, col)
      this.oddsT.push(p)
      this.objs.push(p)
    }
    const even = 1 / Math.max(1, rows.length)
    rows.forEach((r, i) => {
      const cx = x + 2 + (i % 2) * cw
      const ry = y + 2 + Math.floor(i / 2) * 9
      const label = name(r.moveId).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
      const hot = r.p >= 0.4
      const cold = r.p < even - 0.1
      t(cx + 1, ry + 1, label, hot ? 0xffb0a0 : cold ? PROBE : PAPER)
      const bx = cx + 27
      const bw = 12
      g.fillStyle(0x404868)
      g.fillRect(bx, ry + 2, bw, 4)
      g.fillStyle(hot ? 0xe86848 : cold ? PROBE : 0x5890f0)
      g.fillRect(bx, ry + 2, Math.max(1, Math.round(bw * r.p)), 4)
      g.fillStyle(PAPER)
      g.fillRect(bx + Math.round(bw * even), ry + 1, 1, 6)
      const step = showStep && o.last ? o.last.step[i] : null
      if (step !== null && step !== undefined) t(cx + 41, ry + 1, `${step < 0 ? '-' : '+'}${Math.abs(step).toFixed(2).replace(/^0/, '')}`, o.last!.used === r.moveId ? GOLD : 0x9098b0)
      else t(cx + 41, ry + 1, `${Math.round(r.p * 100)}%`, hot ? 0xffb0a0 : PAPER)
    })
  }

  // ---- attention (Gym 7, CONTENT-S5A; critique A-1): his heads' weights over the moves you have shown and the
  // focus, right of the foe's HUD (x 134..238) and clear of your HP box (ends at y 66): the move his heads lock
  // onto (full name), one bar split by every move's weight (it always fills: the weights sum to 100%), the focus.
  private attnG?: Phaser.GameObjects.Graphics
  private attnT: PxText[] = []

  setAttention(o: AttentionView, name: (id: string) => string): void {
    if (!this.attnG) {
      this.attnG = this.scene.add.graphics().setDepth(D)
      this.objs.push(this.attnG)
    }
    for (const t of this.attnT) t.destroy()
    this.attnT = []
    const g = this.attnG
    g.clear()
    if (!o.moves.length) return
    const x = 134
    const w = W - 2 - x
    const y = 41
    const h = 25
    g.fillStyle(INK, 0.88)
    g.fillRect(x, y, w, h)
    const hot = o.mult >= 1.25
    const cool = o.mult < 1
    g.fillStyle(hot ? 0xe86848 : cool ? PROBE : LINE)
    g.fillRect(x, y + h - 1, w, 1)
    const t = (tx: number, ty: number, str: string, col = PAPER) => {
      const p = mini(this.scene, tx, ty, str, col)
      this.attnT.push(p)
      this.objs.push(p)
    }
    const top = o.moves[0]
    t(x + 3, y + 2, name(top.moveId).toUpperCase().slice(0, 20), hot ? 0xffb0a0 : GOLD)
    // the stacked bar: every move's share, in order of weight
    const bx = x + 3
    const bw = w - 6
    let cx = bx
    const cols = [hot ? 0xe86848 : 0xf0a040, 0x5890f0, 0x8098c0, 0x506080]
    o.moves.slice(0, 4).forEach((m, i) => {
      const seg = i === Math.min(3, o.moves.length - 1) ? bx + bw - cx : Math.round(bw * m.w)
      g.fillStyle(cols[i])
      g.fillRect(cx, y + 11, Math.max(0, seg), 4)
      cx += Math.max(0, seg)
    })
    t(x + 3, y + 17, `TOP ${Math.round(top.w * 100)}%`, PAPER)
    t(x + 50, y + 17, `FOCUS x${o.mult.toFixed(2)}`, hot ? 0xffb0a0 : cool ? PROBE : PAPER)
  }

  async moveAttention(o: AttentionView, name: (id: string) => string): Promise<void> {
    this.setAttention(o, name)
    if (!params.fast) await wait(this.scene, 250)
  }

  /** The odds just took their step: show each gradient (p - 1 on the move used, p on the rest), then the new bars. */
  async moveOdds(o: OddsView, name: (id: string) => string): Promise<void> {
    if (!o.last || params.fast) {
      this.setOdds(o, name)
      return
    }
    audio.sfx('select')
    this.setOdds(o, name, true)
    await wait(this.scene, 650)
    this.setOdds(o, name)
  }

  // ---- temperature dial (League 3): three notches, the needle swings
  private dialG?: Phaser.GameObjects.Graphics
  private dialL?: PxText[]
  private dialHint?: PxText
  temperature = 1

  setTemperature(v: number, hint = false): void {
    if (!this.dialG) {
      this.dialG = this.scene.add.graphics().setDepth(D)
      this.dialL = [mini(this.scene, 0, 0, 'LO'), mini(this.scene, 0, 0, 'HI')]
      this.dialHint = mini(this.scene, 0, 0, '', GOLD)
      this.objs.push(this.dialG, ...this.dialL, this.dialHint)
    }
    this.temperature = v
    this.drawDial(v)
    this.dialHint!.setText(hint ? 'Q/E' : '')
  }

  private drawDial(v: number): void {
    const g = this.dialG!
    const cx = 222
    const cy = 22
    const r = 14
    g.clear()
    g.fillStyle(INK, 0.88)
    g.fillRect(cx - r - 4, 1, 2 * r + 8, 30)
    // arc: cool blue on the left, warm red on the right
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      const a = Math.PI + t * Math.PI
      const col = t < 0.25 ? 0x50b0f8 : t > 0.6 ? 0xf85848 : 0xfcf6d0
      g.fillStyle(col)
      g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1)
    }
    // three notches: 0.2 / 1.0 / 1.8
    for (const n of TEMP_NOTCHES) {
      const a = Math.PI + (n / 2) * Math.PI
      g.fillStyle(PAPER)
      g.fillRect(Math.round(cx + Math.cos(a) * (r - 3)), Math.round(cy + Math.sin(a) * (r - 3)), 2, 2)
    }
    const a = Math.PI + (Math.max(0, Math.min(2, v)) / 2) * Math.PI
    g.lineStyle(1, GOLD)
    g.lineBetween(cx, cy, Math.round(cx + Math.cos(a) * (r - 2)), Math.round(cy + Math.sin(a) * (r - 2)))
    g.fillStyle(GOLD)
    g.fillRect(cx - 1, cy - 1, 3, 3)
    this.dialL![0].setPosition(cx - r - 2, cy + 3)
    this.dialL![1].setPosition(cx + r - 6, cy + 3)
    this.dialHint!.setPosition(cx - 5, cy - 8)
  }

  /** Needle swings from the old value to `v` with a click. */
  async swingDial(v: number): Promise<void> {
    const from = this.temperature
    audio.sfx('select')
    await animate(this.scene, 220, (k) => this.drawDial(from + (v - from) * (1 - (1 - k) * (1 - k))))
    this.temperature = v
    this.drawDial(v)
  }

  // ---- EVAL lamp (finale phase 1 / eval_light rule)
  private lampG?: Phaser.GameObjects.Graphics
  private lampT?: PxText
  private lampHint?: PxText
  lampOn = false
  private lampT0 = 0

  setLamp(on: boolean, hint = ''): void {
    if (!this.lampG) {
      this.lampG = this.scene.add.graphics().setDepth(D)
      this.lampT = mini(this.scene, 214, 22, 'EVAL')
      this.lampHint = mini(this.scene, 0, 30, '', GOLD)
      this.objs.push(this.lampG, this.lampT, this.lampHint)
    }
    this.lampOn = on
    this.lampT0 = this.scene.time.now
    this.lampHint!.setText(hint)
    this.lampHint!.setPosition(222 - Math.ceil(measure(this.scene, FONT.mini, hint) / 2), 30)
    this.drawLamp()
  }

  private drawLamp(): void {
    const g = this.lampG!
    const on = this.lampOn
    g.clear()
    g.fillStyle(INK, 0.88)
    g.fillRect(208, 0, 28, 38)
    // a hanging studio lamp: cord, shade, bulb
    g.fillStyle(0x9098b0)
    g.fillRect(221, 0, 1, 4)
    g.fillStyle(on ? 0xc83c44 : 0x585868)
    g.fillRect(215, 4, 14, 3)
    g.fillRect(213, 7, 18, 4)
    g.fillStyle(on ? 0xffd0c0 : 0x404050)
    g.fillRect(218, 11, 8, 3)
    if (on) {
      const pulse = 0.25 + 0.2 * Math.sin((this.scene.time.now - this.lampT0) / 260)
      g.fillStyle(0xf85848, pulse)
      g.fillRect(211, 14, 22, 6)
    }
    this.lampT!.setColor(on ? 0xffb0a0 : 0x9098b0)
  }

  /** Remove the lamp entirely (the finale after phase 1). */
  hideLamp(): void {
    this.lampOn = false
    this.lampG?.clear()
    this.lampT?.setText('')
    this.lampHint?.setText('')
  }

  tickLamp(): void {
    if (this.lampG && this.lampOn) this.drawLamp()
  }

  // ---- bigram table (Gym 2): the row of your last move, with counts, odds and its last guess.
  // Anchored bottom-left above the text box (over your own LLMMON, never over an HP box).
  private tableObjs: { destroy(): void }[] = []
  private table: BigramTableView | null = null
  private tableNames: (id: string) => string = (id) => id
  tableOpen = false

  setTable(t: BigramTableView, names: (id: string) => string): void {
    this.table = t
    this.tableNames = names
    if (this.tableOpen) this.showTable(true, this.lastHi)
  }

  private lastHi: { now?: string; next?: string } = {}

  /** Draw / hide the table. `next` = the move under the cursor (lit blue). */
  showTable(on: boolean, hi: { now?: string; next?: string } = {}): void {
    for (const o of this.tableObjs) o.destroy()
    this.tableObjs = []
    this.tableOpen = on
    this.lastHi = hi
    const tb = this.table
    if (!on || !tb || !tb.rows.length) return
    const s = this.scene
    const rows = tb.rows.slice(0, 4)
    const total = Math.max(1, rows.reduce((a, r) => a + r.count, 0))
    const top = Math.max(...rows.map((r) => r.count))
    const w = 114
    const h = 14 + rows.length * 9 + (tb.last ? 11 : 2)
    const x = 2
    const y = 111 - h
    const g = s.add.graphics().setDepth(D + 2)
    g.fillStyle(INK, 0.92)
    g.fillRect(x, y, w, h)
    g.fillStyle(LINE)
    g.fillRect(x, y, w, 1)
    g.fillRect(x, y + h - 1, w, 1)
    g.fillRect(x + 2, y + 11, w - 4, 1)
    this.tableObjs.push(g)
    const t = (tx: number, ty: number, str: string, col = PAPER) => {
      const p = mini(s, tx, ty, str, col, D + 3)
      this.tableObjs.push(p)
      return p
    }
    const fit = (str: string, maxW: number) => {
      let r = str.toUpperCase()
      while (r.length > 1 && measure(s, FONT.mini, r) > maxW) r = r.slice(0, -1)
      return r
    }
    t(x + 4, y + 3, tb.prev === '.' ? 'FIRST MOVE: NO DATA YET' : `AFTER ${fit(this.tableNames(tb.prev), w - 52)} YOU USED:`, 0xa0b8e0)
    rows.forEach((r, i) => {
      const ry = y + 14 + i * 9
      const pct = Math.round((100 * r.count) / total)
      if (hi.next === r.moveId) {
        g.fillStyle(0x40507c, 0.95)
        g.fillRect(x + 2, ry - 2, w - 4, 9)
      }
      t(x + 4, ry, fit(this.tableNames(r.moveId), 50), hi.next === r.moveId ? GOLD : PAPER)
      // the bar: its likeliest guess glows red
      const bw = Math.max(1, Math.round((28 * r.count) / total))
      g.fillStyle(0x3a3448)
      g.fillRect(x + 56, ry, 28, 5)
      g.fillStyle(r.count === top ? 0xf06048 : 0x78a0e0)
      g.fillRect(x + 56, ry, bw, 5)
      const num = `${r.count} ${pct}%`
      t(x + w - 3 - measure(s, FONT.mini, num), ry, num, r.count === top ? 0xffb0a0 : PAPER)
    })
    if (tb.last) {
      const ly = y + h - 10
      const right = tb.last.read
      const head = right ? 'IT READ YOU: ' : 'IT GUESSED WRONG: '
      const str = head + fit(this.tableNames(tb.last.guess), w - 8 - measure(s, FONT.mini, head))
      t(x + 4, ly, str, right ? 0xffb0a0 : PROBE)
    }
  }

  // ---- the Pause Protocol: keyholes with lab-head names (finale phase 4)
  private keysObjs: { destroy(): void }[] = []
  private keySprites: { hole: Phaser.GameObjects.Image; name: PxText; key?: Phaser.GameObjects.Image; lab?: string }[] = []

  setKeys(k: { turned: number; needed: number; available: number; labs?: string[] }): void {
    for (const o of this.keysObjs) o.destroy()
    this.keysObjs = []
    this.keySprites = []
    const s = this.scene
    const n = Math.max(k.needed, k.available, 1)
    // CONTENT-S6C: thirteen labs' keys (k.labs, in key order): a lab-coloured tab and keyhole per lab, its own key art
    // (ui/pause_key_<lab>) when it turns; the shortest label that fits under it.
    const labs = k.labs && k.labs.length >= n ? k.labs : null
    const x = 2
    // CONTENT-S6C (critique BUG-7): the thirteen-lab row is a compact 12 px strip at y 40, clear of your LLMMON's sprite
    const y = labs ? 40 : 43
    const hgt = labs ? 12 : 20
    const slot = labs ? 10 : Math.floor((108 - 6) / n)
    const w = labs ? n * slot + 6 : 108
    const g = s.add.graphics().setDepth(D)
    g.fillStyle(INK, 0.86)
    g.fillRect(x, y, w, hgt)
    g.fillStyle(LINE)
    g.fillRect(x, y + hgt - 1, w, 1)
    this.keysObjs.push(g)
    for (let i = 0; i < n; i++) {
      const cx = x + 3 + slot * i + Math.floor(slot / 2)
      const met = i < k.available
      const lab = labs?.[i]
      if (lab) {
        g.fillStyle(met ? (LAB_KEY_COLOR[lab] ?? GOLD) : 0x404050, 1)
        g.fillRect(cx - 4, y + 9, 8, 2)
      }
      const [last, first] = lab ? [lab.slice(0, 1).toUpperCase(), lab.slice(0, 1).toUpperCase()] : KEY_NAMES[i] ?? ['?', '?']
      let label = met ? (measure(s, FONT.mini, last) <= slot - 2 ? last : first) : lab ? '' : '---'
      while (label.length > 1 && measure(s, FONT.mini, label) > slot - 2) label = label.slice(0, -1)
      const hole = s.add.image(cx, lab ? y + 4 : y + 6, 'bfx/keyhole').setDepth(D + 1).setTint(met ? 0x9098b0 : 0x404050)
      if (lab) hole.setScale(0.5)
      const name = mini(s, cx - Math.ceil(measure(s, FONT.mini, label) / 2), lab ? y + 8 : y + 12, label, met ? 0x9098b0 : 0x585868)
      if (lab) name.setVisible(false)
      this.keysObjs.push(hole, name)
      const ks: { hole: Phaser.GameObjects.Image; name: PxText; key?: Phaser.GameObjects.Image; lab?: string } = { hole, name, lab }
      if (i < k.turned) this.lightKey(ks, false)
      this.keySprites.push(ks)
    }
  }

  private lightKey(ks: { hole: Phaser.GameObjects.Image; name: PxText; key?: Phaser.GameObjects.Image; lab?: string }, animateIt: boolean): Promise<void> {
    ks.hole.setTint(GOLD)
    ks.name.setColor(GOLD)
    if (!ks.key) {
      const art = ks.lab && this.scene.textures.exists(`ui/pause_key_${ks.lab}`) ? `ui/pause_key_${ks.lab}` : 'bfx/key'
      ks.key = this.scene.add.image(ks.hole.x, ks.hole.y, art).setDepth(D + 2)
      if (ks.lab) ks.key.setScale(0.5)
      this.keysObjs.push(ks.key)
    }
    if (!animateIt) return Promise.resolve()
    const key = ks.key
    const sx = key.scaleX
    key.setScale(sx, key.scaleY).setY(ks.hole.y - 10).setAlpha(0)
    return (async () => {
      await tween(this.scene, key, 200, { y: ks.hole.y, alpha: 1, ease: 'Quad.Out' })
      // the key turns: it narrows to an edge and widens again
      await tween(this.scene, key, 140, { scaleX: 0.2 * sx, ease: 'Quad.In' })
      audio.sfx('orb_catch')
      await tween(this.scene, key, 140, { scaleX: sx, ease: 'Quad.Out' })
    })()
  }

  /** Keys turn up to `turned` (key_turn.turned is the new count; several can turn at once). */
  async turnKey(turned: number): Promise<void> {
    for (let i = 0; i < turned && i < this.keySprites.length; i++) {
      const ks = this.keySprites[i]
      if (ks.key && ks.key.alpha > 0) continue
      await this.lightKey(ks, true)
    }
  }

  get keysShown(): boolean {
    return this.keySprites.length > 0
  }

  /**
   * CONTENT-S6B (the Champion's exam): a new question's rule takes over, so the last question's instruments go away (the
   * LOSS meter, the context chips, the field, the odds, the heads, the token meter, the bigram table).
   */
  clearInstruments(): void {
    this.budgetG?.clear()
    this.budgetT?.setText('')
    this.budgetL?.setText('')
    this.budget.shown = false
    this.lossG?.clear()
    this.lossL?.setText('')
    this.lossT?.setText('')
    this.loss.shown = false
    this.ctxG?.clear()
    for (const t of this.ctxT) t.destroy()
    this.ctxT = []
    this.ctx = null
    this.fieldG?.clear()
    for (const t of this.fieldT) t.destroy()
    this.fieldT = []
    this.field = null
    this.oddsG?.clear()
    for (const t of this.oddsT) t.destroy()
    this.oddsT = []
    this.attnG?.clear()
    for (const t of this.attnT) t.destroy()
    this.attnT = []
    if (this.tableOpen) this.showTable(false)
  }
}

/** The dial's three notches (Temperature: < 0.5 predictable, > 1.2 hallucinates). */
export const TEMP_NOTCHES = [0.2, 1, 1.8]

/** Next notch from `v` in direction `dir` (-1 = cooler, +1 = hotter); null at the end stop. */
export function nextNotch(v: number, dir: -1 | 1): number | null {
  if (dir > 0) return TEMP_NOTCHES.find((n) => n > v + 0.05) ?? null
  return [...TEMP_NOTCHES].reverse().find((n) => n < v - 0.05) ?? null
}
