// Party screen: 6 slots with icon, name, level, HP bar. View mode (summary/switch) or choose mode.

import Phaser from 'phaser'
import { COLORS, FONT } from '../../config'
import { controls } from '../../controls'
import { audio } from '../../audio'
import { state } from '../../state'
import { itemInfo, monMaxHp, monName } from '../../adapters/monInfo'
import { ensureTexture } from '../../assets'
import { DialogBox } from '../DialogBox'
import { choice } from '../ListMenu'
import { heldMarkerKey } from '../itemIcons'
import { giveHeld, takeHeld, theItem } from '../../systems/heldItems'
import { BagScreen } from './BagScreen'
import { drawHpBar, drawPanel, drawStripes } from '../draw'
import { ListMenu } from '../ListMenu'
import { Window } from '../Window'
import { PxText, fitLabel } from '../text'
import { Screen } from './Screen'
import { SummaryScreen } from './SummaryScreen'
import type { WidgetStack } from '../WidgetStack'
import type { MonInstance } from '../../types'

// Portrait well at the left end of each row (sprite pass 2026-11-29, ported in sprite overhaul 2):
// mons/<id>_face is a 22x22 head portrait at the battle sprite's own pixel scale, <= 8 colours
// (tools/art/sprites/faces.py); the row shows 20x19 of it in a tinted well. A small cursor
// (ui/cursor_party) marks the selected row so selection does not rely on colour alone, and
// names use the lighter 'drop' shadow (the 'full' shadow made them read oversized).
const FACE_X = 10
const FACE_W = 20
const FACE_H = 19
const NAME_X = 34
const CURSOR_X = 3
const NAME_MAX = 112 - NAME_X - 5

function faceKey(scene: Phaser.Scene, speciesId: string): string {
  const face = `mons/${speciesId}_face`
  return scene.textures.exists(face) ? face : ensureTexture(scene, `mons/${speciesId}_icon`, 32, 16)
}

/** Place row `row`'s portrait; `up` slides the crop 1px (the selected row's bob) while the well stays put. */
function placeFace(img: Phaser.GameObjects.Image, row: number, up: boolean): void {
  const y = 2 + row * 22
  if (img.texture.key.endsWith('_face')) {
    const top = up ? 2 : 1
    img.setCrop(1, top, FACE_W, FACE_H)
    img.setPosition(FACE_X - 1, y + 1 - top)
  } else {
    // no portrait for this species: the 16px icon, centred in the well
    img.setFrame(0)
    img.setDisplaySize(16, 16)
    img.setPosition(FACE_X + 2, y + 2 - (up ? 1 : 0))
  }
}

export interface PartyOptions {
  mode: 'view' | 'choose'
  prompt?: string
  /** Replaces a row's HP bar with a short caps note (move tutor: ABLE / NOT ABLE / LEARNED); null keeps the bar. */
  note?: (mon: MonInstance, index: number) => string | null
  /** Choose mode: mons failing this can't be picked (bump sfx); pair with `note` to say why. */
  canPick?: (mon: MonInstance, index: number) => boolean
}

export class PartyScreen extends Screen<number> {
  private o: PartyOptions
  private index = 0
  private switchFrom = -1
  private g: Phaser.GameObjects.Graphics
  private icons: Phaser.GameObjects.Image[] = []
  /** Held-item tags on the icons (GBA marker). */
  private held: Phaser.GameObjects.Image[] = []
  private cursor: Phaser.GameObjects.Image
  private names: PxText[] = []
  private levels: PxText[] = []
  private hps: PxText[] = []
  private msg: PxText
  private busy = false

  constructor(scene: Phaser.Scene, stack: WidgetStack, o: PartyOptions = { mode: 'view' }) {
    super(scene, stack)
    this.o = o
    const bg = this.gfx()
    drawStripes(bg, 240, 160, 0x3a6c8c, 0x426f94 + 0x040404)
    this.g = this.gfx()
    for (let i = 0; i < 6; i++) {
      const y = 2 + i * 22
      const mon = state.party[i]
      const icon = this.image(FACE_X, y + 1, mon ? faceKey(scene, mon.speciesId) : '__WHITE')
      icon.setVisible(!!mon)
      if (mon) placeFace(icon, i, false)
      this.icons.push(icon)
      this.held.push(this.image(FACE_X + FACE_W - 7, y + 13, heldMarkerKey(scene)).setVisible(false))
      this.names.push(this.text(NAME_X, y + 5, '', { shadow: 'drop' }))
      this.levels.push(this.text(112, y + 8, '', { font: FONT.mini, shadow: 'drop' }))
      this.hps.push(this.text(200, y + 12, '', { font: FONT.mini, shadow: 'drop' }))
    }
    this.cursor = this.image(CURSOR_X, 0, 'ui/cursor_party').setDepth(2)
    const mw = new Window(scene, 2, 134, 236, 24, 'ui/frame_dialog')
    this.root.add(mw.obj)
    this.msg = this.text(10, 140, '')
    this.setMsg(o.prompt ?? 'Choose a LLMMON.')
    this.redraw()
  }

  private setMsg(s: string): void {
    this.msg.setText(s)
  }

  private redraw(): void {
    const g = this.g
    g.clear()
    for (let i = 0; i < 6; i++) {
      const y = 2 + i * 22
      const mon = state.party[i]
      const sel = i === this.index
      const sw = i === this.switchFrom
      this.held[i]?.setVisible(!!mon?.heldItem)
      if (!mon) {
        drawPanel(g, 2, y, 236, 21, 0x7c94a8, 0x56627c, 0x6c84a0)
        this.names[i].setLabel({ text: '', font: FONT.dialog, spacing: 0 })
        this.levels[i].setText('')
        this.hps[i].setText('')
        continue
      }
      const fainted = mon.hp <= 0
      const fill = sw ? 0xfce0a8 : fainted ? 0xf4c8c0 : COLORS.paper[2]
      const border = sel ? COLORS.accent[1] : sw ? COLORS.accent[0] : COLORS.frame[1]
      drawPanel(g, 2, y, 236, 21, fill, border, sel ? COLORS.accent[2] : COLORS.paper[0])
      // portrait well: a tinted inset at the row's left end, closed by a 1px rule
      g.fillStyle(fainted ? 0xd8b4ac : sel ? 0xfcdcb0 : 0xc6d6e8)
      g.fillRect(FACE_X, y + 1, FACE_W, FACE_H)
      g.fillStyle(border)
      g.fillRect(FACE_X + FACE_W, y + 1, 1, FACE_H)
      const max = monMaxHp(mon)
      // long species names (Boltzmann Machine, Positional Encoding) condense instead of running into Lv
      const label = fitLabel(this.scene, monName(mon), NAME_MAX)
      this.names[i].setLabel(label).setPosition(NAME_X, y + (label.font === FONT.mini ? 8 : 5))
      this.levels[i].setText(`Lv${mon.level}`)
      const note = this.o.note?.(mon, i) ?? null
      if (note !== null) {
        this.hps[i].setText(note)
        this.hps[i].setPosition(232 - this.hps[i].width, y + 8)
      } else {
        g.fillStyle(COLORS.text)
        this.drawHpLabel(g, 140, y + 7)
        drawHpBar(g, 154, y + 7, 48, mon.hp / max, 3)
        const hpText = `${mon.hp}/${max}`
        this.hps[i].setText(hpText)
        this.hps[i].setPosition(203 - hpText.length * 4 + 4, y + 12)
      }
      if (mon.status && mon.status !== 'none') this.levels[i].setText(`Lv${mon.level} ${mon.status.toUpperCase().slice(0, 3)}`)
    }
  }

  /** Tiny "HP" tag drawn with rects (sits left of the bar). */
  private drawHpLabel(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    g.fillStyle(COLORS.accent[0])
    g.fillRect(x - 1, y - 2, 13, 7)
    g.fillStyle(0xffffff)
    // H
    g.fillRect(x + 1, y - 1, 1, 5); g.fillRect(x + 3, y - 1, 1, 5); g.fillRect(x + 2, y + 1, 1, 1)
    // P
    g.fillRect(x + 6, y - 1, 1, 5); g.fillRect(x + 7, y - 1, 2, 1); g.fillRect(x + 9, y, 1, 1); g.fillRect(x + 7, y + 1, 2, 1)
  }

  tick(): void {
    super.tick()
    for (let i = 0; i < this.icons.length; i++) {
      const icon = this.icons[i]
      if (!icon.visible) continue
      // the selected portrait bobs 1px inside its well (the crop slides; the well stays put)
      placeFace(icon, i, i === this.index && Math.floor(this.frame / 8) % 2 === 1)
      this.held[i]?.setDepth(1)
    }
    // cursor: rests on the selected row's left edge, nudging right on the bob beat
    const cy = 2 + this.index * 22 + 7 + (Math.floor(this.frame / 8) % 2 === 1 ? -1 : 0)
    this.cursor.setVisible(state.party.length > 0)
    this.cursor.setPosition(CURSOR_X, cy)
  }

  input(): void {
    if (this.busy) return
    const n = Math.max(1, state.party.length)
    if (controls.repeat('up')) {
      this.index = (this.index - 1 + n) % n
      audio.sfx('select')
      this.redraw()
    } else if (controls.repeat('down')) {
      this.index = (this.index + 1) % n
      audio.sfx('select')
      this.redraw()
    } else if (controls.justPressed('A')) {
      controls.consume('A', 'START')
      if (!state.party.length) return
      audio.sfx('select')
      if (this.switchFrom >= 0) return this.doSwitch()
      if (this.o.mode === 'choose') {
        if (this.o.canPick && !this.o.canPick(state.party[this.index], this.index)) return void audio.sfx('bump')
        return this.close(this.index)
      }
      void this.submenu()
    } else if (controls.justPressed('B')) {
      controls.consume('B')
      audio.sfx('cancel')
      if (this.switchFrom >= 0) {
        this.switchFrom = -1
        this.setMsg(this.o.prompt ?? 'Choose a LLMMON.')
        this.redraw()
        return
      }
      this.close(-1)
    }
  }

  /** ITEM submenu: GIVE (from the bag's held pocket) / TAKE / CANCEL. */
  private async itemMenu(mon: MonInstance): Promise<void> {
    this.setMsg(mon.heldItem ? `${monName(mon)} holds ${theItem(mon.heldItem)}.` : `Do what with an item?`)
    const m = new ListMenu(this.scene, this.stack, [{ label: 'GIVE' }, { label: 'TAKE' }, { label: 'CANCEL' }], { x: 238, y: 132, anchor: 'br', depth: 2100, cancelIndex: 2 })
    const c = await m.result()
    if (c === 0) {
      this.setVisible(false)
      const id = await new BagScreen(this.scene, this.stack, { mode: 'choose', filter: (i) => itemInfo(i).isHeld, title: 'GIVE', empty: 'No items to hold.' }).run()
      this.setVisible(true)
      if (!id) return
      if (mon.heldItem) {
        const box = this.dialog()
        await box.say(`${monName(mon)} is already holding ${theItem(mon.heldItem)}. Switch the items?`, { keepOpen: true })
        const yes = (await choice(this.scene, this.stack, ['YES', 'NO'], { x: 238, y: 112, anchor: 'br', depth: 2300, cancelIndex: 1 })) === 0
        box.destroy()
        if (!yes) return
      }
      const r = giveHeld(mon, id)
      this.redraw()
      audio.sfx(r.ok ? 'item_get' : 'bump')
      await this.tell(r.message)
    } else if (c === 1) {
      const r = takeHeld(mon)
      this.redraw()
      if (r.item) audio.sfx('item_get')
      await this.tell(r.message)
    }
  }

  private dialog(): DialogBox {
    return new DialogBox(this.scene, this.stack, { depth: 2200 })
  }

  /** A dialog page over the party screen (A/B to continue). */
  private async tell(text: string): Promise<void> {
    const box = this.dialog()
    await box.say(text)
    box.destroy()
  }

  private doSwitch(): void {
    const a = this.switchFrom
    const b = this.index
    if (a !== b) {
      const p = state.party
      ;[p[a], p[b]] = [p[b], p[a]]
      const ia = this.icons[a]
      const ib = this.icons[b]
      const ka = ia.texture.key
      ia.setTexture(ib.texture.key)
      ib.setTexture(ka)
    }
    this.switchFrom = -1
    this.setMsg(this.o.prompt ?? 'Choose a LLMMON.')
    this.redraw()
  }

  private async submenu(): Promise<void> {
    this.busy = true
    const mon = state.party[this.index]
    this.setMsg(`Do what with ${monName(mon)}?`)
    const items = [{ label: 'SUMMARY' }, { label: 'SWITCH' }, { label: 'ITEM' }, { label: 'CANCEL' }]
    const m = new ListMenu(this.scene, this.stack, items, { x: 238, y: 132, anchor: 'br', depth: 2100, cancelIndex: 3 })
    const c = await m.result()
    this.busy = false
    this.setMsg(this.o.prompt ?? 'Choose a LLMMON.')
    if (c === 2) {
      this.busy = true
      await this.itemMenu(mon)
      this.busy = false
      this.setMsg(this.o.prompt ?? 'Choose a LLMMON.')
      this.redraw()
      return
    }
    if (c === 0) {
      this.busy = true
      this.setVisible(false)
      this.index = await new SummaryScreen(this.scene, this.stack, this.index).run()
      this.setVisible(true)
      this.busy = false
      this.redraw()
    } else if (c === 1) {
      if (state.party.length < 2) return
      this.switchFrom = this.index
      this.setMsg('Move to where?')
      this.redraw()
    }
  }
}
