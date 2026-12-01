// Bag: item list with counts + description. View mode (use on party) or choose mode (returns item id).

import Phaser from 'phaser'
import { COLORS } from '../../config'
import { audio } from '../../audio'
import { controls } from '../../controls'
import { state } from '../../state'
import { evolutionTarget, itemInfo, monName, useFieldItem } from '../../adapters/monInfo'
import { launchEvolution } from '../../battle/ui/evolution'
import { BADGES, hasBadge } from '../../systems/badges'
import { giveHeld, theItem } from '../../systems/heldItems'
import { itemIconKey } from '../itemIcons'
import { choice } from '../ListMenu'
import { drawPanel, drawStripes } from '../draw'
import { ListMenu, type ListItem } from '../ListMenu'
import { PxText, wrap } from '../text'
import { Window } from '../Window'
import { Screen } from './Screen'
import { PartyScreen } from './PartyScreen'
import type { WidgetStack } from '../WidgetStack'

export interface BagOptions {
  mode: 'view' | 'choose'
  /** In choose mode, only list items passing this filter. */
  filter?: (itemId: string) => boolean
  /** Header of the left panel (default ITEMS; the party GIVE flow passes GIVE). */
  title?: string
  /** Description shown on CLOSE BAG when the filtered list is empty. */
  empty?: string
}

/** Bag list rows on screen (the description window below holds 3 lines + the icon slot). */
const ROWS = 5

export class BagScreen extends Screen<string | null> {
  private o: BagOptions
  private desc: PxText[]
  private list?: ListMenu
  private ids: string[] = []
  private icon: Phaser.GameObjects.Image
  private iconG: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene, stack: WidgetStack, o: BagOptions = { mode: 'view' }) {
    super(scene, stack)
    this.o = o
    const g = this.gfx()
    drawStripes(g, 240, 160, 0xc89a5c, 0xd0a466)
    drawPanel(g, 2, 2, 76, 90, 0xfce8c0, COLORS.accent[0], 0xf0c890)
    this.text(12, 8, o.title ?? 'ITEMS')
    g.fillStyle(COLORS.accent[1])
    g.fillRect(10, 22, 58, 2)
    {
      // drawn satchel at native scale (palette WOOD ramp + outline)
      const px = (c: number, x: number, y: number, w: number, h: number) => {
        g.fillStyle(c)
        g.fillRect(x, y, w, h)
      }
      const O = COLORS.outline
      px(0x28222e, 20, 86, 40, 1) // ground shadow
      // strap handle
      px(O, 27, 34, 24, 3); px(O, 24, 36, 4, 10); px(O, 50, 36, 4, 10)
      px(0x946240, 28, 35, 22, 1); px(0x946240, 25, 37, 2, 8); px(0x946240, 51, 37, 2, 8)
      // body
      px(O, 17, 45, 44, 41); px(O, 16, 47, 46, 37)
      px(0x946240, 18, 46, 42, 39); px(0x946240, 17, 48, 44, 35)
      px(0x6b4630, 18, 78, 42, 6) // bottom shade
      px(0xbd8654, 19, 62, 4, 15) // left highlight
      // flap
      px(0xbd8654, 18, 46, 42, 15); px(0xe0b078, 19, 47, 40, 2)
      px(O, 18, 61, 42, 1); px(0x6b4630, 18, 62, 42, 1)
      for (let x = 21; x < 58; x += 4) px(0x6b4630, x, 58, 2, 1) // stitching
      // clasp
      px(O, 35, 56, 8, 10); px(0xe8b830, 36, 57, 6, 8); px(0xfce070, 37, 58, 2, 2); px(0xb08018, 36, 63, 6, 2)
    }
    const w = new Window(scene, 2, 94, 236, 64, 'ui/frame_dialog')
    this.root.add(w.obj)
    // icon slot (ART `ui/item_<id>`, else a procedural category icon): 24x24 well at the left
    this.iconG = this.gfx()
    drawPanel(this.iconG, 8, 101, 26, 26, 0xf4e4c4, COLORS.frame[1], 0xe8d4ac)
    this.icon = this.image(13, 106, '__WHITE').setVisible(false)
    this.desc = [0, 1, 2].map((i) => this.text(40, 100 + i * 16, ''))
  }

  /** Icon for the row under the cursor (null = CLOSE BAG). */
  private showIcon(id: string | undefined): void {
    if (!id) return void this.icon.setVisible(false)
    const key = itemIconKey(this.scene, id)
    this.icon.setTexture(key).setVisible(true)
    this.icon.setPosition(8 + 13 - Math.floor(this.icon.width / 2), 101 + 13 - Math.floor(this.icon.height / 2))
  }

  /** Playtest/debug: what the bag shows. */
  get debugInfo(): { ids: string[]; icon: string | null; desc: string } {
    return { ids: [...this.ids], icon: this.icon.visible ? this.icon.texture.key : null, desc: this.desc.map((d) => d.text).join(' ').trim() }
  }

  private items(): ListItem[] {
    this.ids = Object.keys(state.bag).filter((id) => state.bag[id] > 0 && (!this.o.filter || this.o.filter(id)))
    const out: ListItem[] = this.ids.map((id) => ({ label: itemInfo(id).name, right: `×${state.bag[id]}` }))
    out.push({ label: 'CLOSE BAG' })
    return out
  }

  private showDesc(i: number): void {
    const id = this.ids[i]
    const text = id ? itemInfo(id).desc || 'A useful item.' : this.ids.length === 0 && this.o.empty ? this.o.empty : 'Close the bag.'
    this.showIcon(id)
    this.setLines(text)
  }

  private setLines(text: string): void {
    const lines = wrap(this.scene, 'font_dialog', text, 190)
    for (let k = 0; k < 3; k++) this.desc[k].setText(k < 2 ? lines[k] ?? '' : lines.slice(2).join(' '))
  }

  private say(text: string): void {
    this.setLines(text)
  }

  run(): Promise<string | null> {
    const p = super.run()
    void this.loop()
    return p
  }

  private async loop(): Promise<void> {
    let initial = 0
    for (;;) {
      const items = this.items()
      this.list = new ListMenu(this.scene, this.stack, items, {
        x: 80, y: 2, w: 158, rows: ROWS, depth: 2050, initial, persist: false,
        onMove: (i) => this.showDesc(i), cancelIndex: items.length - 1,
      })
      this.showDesc(this.list.selected)
      const i = await this.list.result()
      initial = Math.max(0, i)
      const id = this.ids[i]
      if (!id) return this.close(null)
      if (this.o.mode === 'choose') return this.close(id)
      // view mode: USE / CANCEL
      const info = itemInfo(id)
      const listShadow = new ListMenu(this.scene, this.stack, items, { x: 80, y: 2, w: 158, rows: ROWS, depth: 2050, initial: i, cancelIndex: null })
      listShadow.setActive(false)
      this.say(`${info.name} is selected.`)
      const acts: string[] = []
      if (!info.isHeld || info.usableOnMon) acts.push('USE')
      if (info.isHeld) acts.push('GIVE')
      acts.push('CANCEL')
      const sub = new ListMenu(this.scene, this.stack, acts.map((label) => ({ label })), { x: 238, y: 92, anchor: 'br', depth: 2100, cancelIndex: acts.length - 1 })
      const c = acts[await sub.result()] ?? 'CANCEL'
      listShadow.destroy()
      if (c === 'CANCEL') continue
      if (c === 'GIVE') {
        await this.giveFlow(id, i)
        continue
      }
      if (info.isEvolution) {
        await this.evolutionFlow(id, i)
        continue
      }
      if (info.repelSteps > 0) {
        state.removeItem(id, 1)
        state.setFlag('repel_steps', info.repelSteps)
        audio.sfx('stat_up')
        this.say(`${state.playerName} used the ${info.name}. Weak wild LLMMON will keep away.`)
        await this.waitButton()
        continue
      }
      if (id === 'distill_link') {
        // INTEG-S5: the Distill Link switches on and off (shared EXP for the LLMMON that sat a fight out)
        const off = !state.flag('distill_off')
        state.setFlag('distill_off', off)
        audio.sfx(off ? 'bump' : 'stat_up')
        this.say(off ? 'The Distill Link is OFF. Only the LLMMON that fight earn EXP.' : 'The Distill Link is ON. The whole team learns from every fight.')
        await this.waitButton()
        continue
      }
      if (!info.usableOnMon) {
        this.say(info.isBall ? 'There’s nothing to catch here!' : 'This can’t be used right now.')
        audio.sfx('bump')
        await this.waitButton()
        continue
      }
      this.setVisible(false)
      const party = new PartyScreen(this.scene, this.stack, { mode: 'choose', prompt: `Use on which LLMMON?` })
      const mi = await party.run()
      this.setVisible(true)
      if (mi < 0) continue
      const mon = state.party[mi]
      const res = useFieldItem(id, mon)
      if (res.ok) state.removeItem(id, 1)
      const after = this.items()
      const ghost = new ListMenu(this.scene, this.stack, after, { x: 80, y: 2, w: 158, rows: ROWS, depth: 2050, initial: Math.min(i, after.length - 1), cancelIndex: null })
      ghost.setActive(false)
      audio.sfx(res.ok ? 'heal' : 'bump')
      this.say(res.message.replace(/'/g, '\u2019'))
      await this.waitButton()
      ghost.destroy()
    }
  }

  /** GIVE: pick a party mon, confirm a swap if it already holds something. */
  private async giveFlow(id: string, i: number): Promise<void> {
    this.setVisible(false)
    const mi = await new PartyScreen(this.scene, this.stack, { mode: 'choose', prompt: `Give ${theItem(id)} to which LLMMON?` }).run()
    this.setVisible(true)
    if (mi < 0) return
    const mon = state.party[mi]
    if (!mon) return
    const ghost = this.ghost(i)
    if (mon.heldItem) {
      this.say(`${monName(mon)} is already holding ${theItem(mon.heldItem)}. Switch the items?`)
      const yes = (await choice(this.scene, this.stack, ['YES', 'NO'], { x: 238, y: 92, anchor: 'br', depth: 2100, cancelIndex: 1 })) === 0
      if (!yes) return void ghost.destroy()
    }
    const r = giveHeld(mon, id)
    ghost.destroy()
    const after = this.ghost(i)
    audio.sfx(r.ok ? 'item_get' : 'bump')
    this.say(r.message)
    await this.waitButton()
    after.destroy()
  }

  /** Evolution items: pick a mon; if it can evolve with this item, run the evolution scene (B cancels; the item is kept). */
  private async evolutionFlow(id: string, i: number): Promise<void> {
    this.setVisible(false)
    const mi = await new PartyScreen(this.scene, this.stack, { mode: 'choose', prompt: `Use ${theItem(id)} on which LLMMON?` }).run()
    this.setVisible(true)
    if (mi < 0) return
    const mon = state.party[mi]
    const badges = BADGES.map((b) => b.id).filter((b) => hasBadge(b))
    const to = mon ? evolutionTarget(mon, { item: id, badges }) : null
    const ghost = this.ghost(i)
    if (!mon || !to) {
      audio.sfx('bump')
      this.say('It won’t have any effect.')
      await this.waitButton()
      return void ghost.destroy()
    }
    this.setVisible(false)
    ghost.destroy()
    const evolved = await launchEvolution(this.scene, { mon, toSpeciesId: to })
    if (evolved) state.removeItem(id, 1)
    this.setVisible(true)
  }

  /** The item list redrawn inactive behind a message. */
  private ghost(i: number): ListMenu {
    const after = this.items()
    const g = new ListMenu(this.scene, this.stack, after, { x: 80, y: 2, w: 158, rows: ROWS, depth: 2050, initial: Math.min(i, after.length - 1), cancelIndex: null })
    g.setActive(false)
    return g
  }

  /** Wait for A or B (message acknowledged), like a dialog page. */
  private waitButton(): Promise<void> {
    return new Promise((res) => {
      let t = 0
      const w = {
        done: false,
        tick: () => {},
        input: () => {
          if (++t < 8) return
          if (controls.justPressed('A') || controls.justPressed('B')) {
            controls.consume('A', 'B')
            audio.sfx('select')
            w.done = true
            res()
          }
        },
      }
      this.stack.push(w)
    })
  }

  input(): void {
    /* list widgets handle input */
  }

  close(r: string | null): void {
    this.list?.destroy()
    super.close(r)
  }
}
