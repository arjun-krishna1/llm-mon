// Item icons (bag icon slot, item-get popup, held-item markers).
//
// Art key format: `ui/item_<itemId>` = public/assets/game/ui/item_<itemId>.png, 16x16 (or 24x24;
// drawn centred in a 24x24 slot). Files that exist are found at build time and loaded with the
// boot manifest (assets.ts → ITEM_ICON_IDS). Until ART draws one, a procedural 16x16 icon for
// the item's category is generated (orb, medicine, berry, chip, doc, evolution, field, key),
// tinted per item, under the key `icon/item_<itemId>`.

import type Phaser from 'phaser'
import { itemInfo, type ItemCategory } from '../adapters/monInfo'
import { isPlaceholder } from '../assets'

const PX: Record<ItemCategory, string[]> = {
  // the game's own orb (sprite overhaul 2 round 3): a crystal sphere in a tilted gold orbit
  // ring with a spark, not a two-halves ball with a band and button (ui/item_<orb>.png wins)
  orb: [
    '............yy..',
    '.....oooooo..y..',
    '...oollmmmmoo...',
    '..olwlmmmmmmmo..',
    '.olwmmmmmmmmmdo.',
    '.olmmmmmmmmyyyyo',
    'ommmmmmmmyyymdo.',
    'ommmmmyyyymmmdo.',
    'omyyyyymmmmmddo.',
    'oyymmmmmmmmmddo.',
    '.ommmmmmmmmddo..',
    '..oommmmmmddo...',
    '....oooooooo....',
  ],
  // a plaster with a heart (no cross emblem: a red/white cross is a protected sign)
  medicine: [
    '...oooooooooo...',
    '..ommmmmmmmmmo..',
    '.ommmiimmiimmmo.',
    '.ommiiiiiiiimmo.',
    '.omdmiiiiiimdmo.',
    '.ommmmiiiimmmmo.',
    '.ommdmmiimmdmmo.',
    '..ommmmmmmmmmo..',
    '...oooooooooo...',
  ],
  berry: [
    '........gg......',
    '.......gge......',
    '......oog.......',
    '....oooooooo....',
    '...ommmmmmlmo...',
    '..ommmmmmmllmo..',
    '..ommmmmmmmlmo..',
    '..ommmmmmmmmmo..',
    '..odmmmmmmmmmo..',
    '..oddmmmmmmmmo..',
    '...oddmmmmmmo...',
    '....oooooooo....',
  ],
  chip: [
    '...o.o.o.o.o....',
    '..ooooooooooo...',
    '.oommmmmmmmmoo..',
    '..ommllllllmo...',
    '.oomlddddddlmoo.',
    '..omldwwwwdlmo..',
    '.oomlddddddlmoo.',
    '..ommllllllmo...',
    '.oommmmmmmmmoo..',
    '..ooooooooooo...',
    '...o.o.o.o.o....',
  ],
  doc: [
    '...ooooooo......',
    '...owwwwwoo.....',
    '...owwwwwolo....',
    '...owddddwooo...',
    '...owwwwwwwwo...',
    '...owddddddwo...',
    '...owwwwwwwwo...',
    '...owddddddwo...',
    '...owwwwwwwwo...',
    '...owmmmmmmwo...',
    '...owmmmmmmwo...',
    '...oooooooooo...',
  ],
  evolution: [
    '.....oooooo.....',
    '....ollmmmmo....',
    '...ollmmmmmdo...',
    '..oooooooooooo..',
    '..olmmwmmmmmdo..',
    '...olmmmmmmdo...',
    '....olmmmmdo....',
    '.....olmmdo.....',
    '......olmo......',
    '.......oo.......',
  ],
  field: [
    '..oooooooooooo..',
    '..ommlmmmmmmmo..',
    '..omllmmmmmmdo..',
    '..omlmmwwmmmdo..',
    '..ommmwwwwmmdo..',
    '..ommmmwwmmmdo..',
    '...ommmmmmmdo...',
    '...ommmmmmmdo...',
    '....ommmmmdo....',
    '.....ommmdo.....',
    '......oddo......',
    '.......oo.......',
  ],
  key: [
    '..oooo..........',
    '.ollmmo.........',
    'olo..omo........',
    'omo..omooooooo..',
    'omo..ommmmmmmmo.',
    '.ommmmoooomomo..',
    '..oooo....o.o...',
  ],
}

/** Main colour per item (procedural icons). Unlisted ids use their category's default. */
const TINT: Record<string, number> = {
  prompt_orb: 0x34b6b0, great_orb: 0x5474d6,
  patch: 0xe8b880, big_patch: 0xf09048, max_patch: 0xf8d038, debugger: 0x70c060,
  context_berry: 0xf89848, cache_berry: 0x88c8f8, debug_berry: 0x90e070, clarity_berry: 0xd0b0f8, retry_berry: 0xf8d050,
  checkpoint: 0x88b0f0, red_team_report: 0xe05858, eval_report: 0xf0c040,
  heat_sink: 0xa0a8b8, lab_pin: 0xe8b830, low_latency_band: 0x58c8c0, calibration_lens: 0x80a8f0, edge_case: 0xd070d0,
  overclock_chip: 0xf07040, firewall_mesh: 0xc05848, frozen_weights: 0x9cd8f0,
  skip_link: 0x58d8e8, decay_charm: 0xf090c0,
  firewall: 0xe06040,
}
const CAT_TINT: Record<ItemCategory, number> = {
  orb: 0x34b6b0, medicine: 0xe8b880, berry: 0xf8a0a0, chip: 0xb0c8e8, doc: 0xf0c040, evolution: 0x80d8b0, field: 0xe06040, key: 0xe8b830,
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`
/** Linear mix of two 0xRRGGBB colours (t = share of `b`). */
function mix(a: number, b: number, t: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

function paint(scene: Phaser.Scene, key: string, rows: string[], main: number): void {
  const tex = scene.textures.createCanvas(key, 16, 16)
  if (!tex) return
  const c = tex.getContext()
  // Sprite overhaul 2: a coloured 1px outline (a dark, cooler tone of the item's own colour
  // instead of one near-black for every icon) and hue-shifted ramps: the shadow leans to navy,
  // the highlight to warm cream, as on the creature and trainer sprites.
  const pal: Record<string, string> = {
    o: hex(mix(main, 0x221c3a, 0.72)), w: '#fcfaf0', m: hex(main), l: hex(mix(main, 0xfff4d0, 0.5)), d: hex(mix(main, 0x2c2850, 0.35)),
    i: '#fcfaf0', a: '#3a2a3e', g: '#58b257', e: '#3c8a44', y: '#ecb430',
  }
  const top = Math.floor((16 - rows.length) / 2)
  rows.forEach((row, y) => {
    for (let x = 0; x < 16; x++) {
      const col = pal[row[x] ?? '.']
      if (!col) continue
      c.fillStyle = col
      c.fillRect(x, top + y, 1, 1)
    }
  })
  tex.refresh()
}

/** Texture key of the item's icon: the ART file `ui/item_<id>` when loaded, else a procedural one. */
export function itemIconKey(scene: Phaser.Scene, itemId: string): string {
  const art = `ui/item_${itemId}`
  if (scene.textures.exists(art) && !isPlaceholder(art)) return art
  const key = `icon/item_${itemId}`
  if (!scene.textures.exists(key)) {
    const cat = itemInfo(itemId).category
    paint(scene, key, PX[cat], TINT[itemId] ?? CAT_TINT[cat])
  }
  return key
}

/** 8x8 "holds an item" tag for party rows / summary (GBA-style marker). */
export function heldMarkerKey(scene: Phaser.Scene): string {
  const key = 'icon/held_marker'
  if (scene.textures.exists(key)) return key
  const tex = scene.textures.createCanvas(key, 8, 8)
  if (!tex) return key
  const c = tex.getContext()
  const rows = ['.oooooo.', 'oyyyyyyo', 'oyoyyyyo', 'oyyyyyyo', 'oyyyyyyo', 'oyyyyyyo', '.oyyyyo.', '..oooo..']
  const pal: Record<string, string> = { o: '#7a4c1c', y: '#f8d838' }
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!pal[ch]) return
    c.fillStyle = pal[ch]
    c.fillRect(x, y, 1, 1)
  }))
  tex.refresh()
  return key
}
