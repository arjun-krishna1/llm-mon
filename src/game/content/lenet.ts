// LeNet, the second of the Three Ancestors (Stage 4c, CONTENT-S4C): the old post office at Maple
// Hollow on Highway 401. Maps `h401_post`, `h401_sorting` (tools/maps/highway401.py). Pure puzzle
// maths in lenetMath.ts (tested). Flags: FLAGS.md (Stage 4c).
//
// The quest: three dead letters, each with a hand-written postal code smudged past reading (the
// service centre's undeliverable bin, the mail sack in the old rail tunnel (DILATE), the delegates'
// mail tray after the pause meeting). Mrs. Beaulieu, the last postmistress, opens the sorting room for
// someone who brings three. Toronto's frozen mailbox already says "Letters to Waterloo: try the 401".
//
// The puzzle IS LeNet (LeCun et al. 1989: hand-written zip codes; 1998: LeNet-5):
//  - convolution: carry a small stamp (UPRIGHT, FLAT or SLANT: three ink cells in a line) and walk
//    it across the envelope on the floor; wherever all three of its cells sit on ink, the floor
//    under you lights. Smudges are single blots, never three in a line, so they never light.
//  - pooling: the press squeezes each 2x2 block of the lit map into one cell (lit if any is lit):
//    a 2x3 map that keeps roughly where each stroke was and drops the exact spot.
//  - the classifier: the chart over the pigeonholes shows each digit's squeezed maps, learned from
//    clean letters. Post the letter in the hole whose card matches.
// Letter 1 is read by hand. Then the old machine wakes and walks the stamps itself (the player picks
// which). Letters 2 and 3 need a second stamp: UPRIGHT alone matches two cards for each.
// LeNet then unfolds from the letter chute: a hard, fair legendary battle (catchable; if it is
// knocked out it melts back into the pigeonholes and can be met again).

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { DEPTH, TILE } from '../config'
import { params } from '../params'
import { gfx, group, ticker, txt, type Thing } from './highway401'
import { DIGITS, FILTERS, LETTERS, featureMap, matchAt, pool, type FilterId } from './lenetMath'
import { rollEncounter, wildRequest } from '../adapters/monInfo'
import { ENCOUNTER_TABLES } from '../data/encounters'

// FIX-S4C: LeNet fights under its own arena rule (`convolution`: your first attack becomes its filter, and
// that stroke lands softer after), read from its encounter table so the progression sim fights the same thing.
const BATTLE = {
  background: 'sorting_room', music: 'battle_legend', introText: 'LeNet unfolds from the letter chute!',
  arena: ENCOUNTER_TABLES.ontario_snowfields?.arena,
}

const ENV = { x: 5, y: 4, w: 6, h: 8 }        // tools/maps/highway401.py ENVELOPE
const PIGEON_X = 13                           // hole for digit d at x = PIGEON_X + d, row 2
const LN = {
  open: 'h401_post_open', letter: 'ln_letter', stamp: 'ln_stamp', awake: 'ln_awake', met: 'lenet_met', caught: 'lenet_caught',
  beaten: 'lenet_beaten', done: 'ln_sorted', wrong: 'ln_wrong', key: 'post_key',
} as const
const FNAME: Record<FilterId, string> = { V: 'UPRIGHT', H: 'FLAT', D: 'SLANT' }
const PW = 32 // one squeezed map's width in the HUD panel (room for UPRIGHT)
const FCOL: Record<FilterId, number> = { V: 0x48d8e8, H: 0xf8d838, D: 0xf88898 }
const BEAULIEU = 'Mrs. Beaulieu'

// ============================================================================ Maple Hollow: the postmistress
def('post.beaulieu', async (s) => {
  if (s.flag(LN.open)) {
    return eggLine(s, 'ln_beaulieu', [
      ['The sorting room’s through the back of the counter.', 'Mind the third step. It always was a liar.'],
      ['I sorted mail in that room for thirty-one years.', 'The machine sorted it faster. I sorted it kinder.'],
    ])
  }
  const n = s.state.bag.dead_letter ?? 0
  if (!s.flag('ln_beaulieu_met')) {
    s.setFlag('ln_beaulieu_met')
    await line(s, BEAULIEU, 'Clearing the walk. Snow doesn’t care that the post office closed.',
      'Closed in ’98, dear. When the new machines came in, in the city.\fOurs was older. It read anything. Anybody’s hand.')
    await line(s, BEAULIEU, 'The mail it couldn’t deliver, nobody could. Dead letters, we called them.',
      'Bring me letters nobody can read. If you find three, I’ll open the sorting room.\fLet’s see if it still remembers how.')
  }
  if (n >= 3) {
    await line(s, BEAULIEU, `Three of them! Smudged right through. Oh, these are proper dead letters.`)
    await s.giveItem(LN.key, 1)
    s.setFlag(LN.open)
    await line(s, BEAULIEU, 'The front door sticks. Lift and push. The sorting room’s at the back.', 'Don’t mind the noises. It’s an old building. Mostly.')
    return
  }
  await line(s, BEAULIEU, n ? `You have ${n === 1 ? 'one' : 'two'}. Three, I said. I’m old, not daft.` : 'Three letters nobody can read. The service centre keeps a bin of them.',
    'Try the service centre’s bin, the old mail train in the tunnel,\fand wherever important people get mail they don’t open.')
})
def('h401.post_locked', async (s) => {
  await say(s, 'MAPLE HOLLOW P.O. CLOSED 1998.', 'The door is locked. Through the glass: pigeonholes, and dust.')
  await s.move('player', 'down')
})
def('h401.post_sign', (s) => say(s, 'MAPLE HOLLOW POST OFFICE', 'EST. 1891. CLOSED 1998.\fSomeone has added: “STILL READING”.'))

// ============================================================================ the front counter
def('post.enter', async (s) => {
  if (s.flag('ln_post_seen')) return
  s.setFlag('ln_post_seen')
  await say(s, 'Dust, cold, and the smell of old paper.', 'Behind the counter, a door marked SORTING.')
})
def('post.counter', (s) => say(s, 'The counter. A brass bell, a pot of pens, and a ledger.', 'The last entry, 1998: “Machine read the Gauthier letter. Nobody else could.”'))
def('post.chute', (s) => say(s, 'A brass letter chute: LOCAL, OUT OF TOWN.', 'A draught comes up it. It smells of snow.'))
def('post.sack', (s) => say(s, 'A canvas mail sack. Empty. Stencilled: ROYAL MAIL TRAIN, 1957.'))

// ============================================================================ the sorting room
function letterIdx(s: S): number {
  return Number(s.getFlag(LN.letter) ?? 0)
}
function litKey(i: number, f: FilterId): string {
  return `ln_lit_${i}_${f}`
}
function lit(s: S, i: number, f: FilterId): number {
  return Number(s.getFlag(litKey(i, f)) ?? 0)
}
const bit = (cx: number, cy: number): number => 1 << ((cy - 1) * 4 + (cx - 1))

/** Draw the envelope (ink), the lit cells, the stamp's window, the chart over the holes, the HUD. */
function drawRoom(s: S): void {
  drawChart(s)
  drawEnvelope(s)
  drawHud(s)
}

function drawChart(s: S): void {
  const g = group(s, 'chart')
  const gr = gfx(s, g, DEPTH.over + 15)
  for (let d = 0; d < 10; d++) {
    const x0 = (PIGEON_X + d) * TILE + 1
    const y0 = 2
    gr.fillStyle(0x10131f, 0.9)
    gr.fillRect(x0 - 1, y0 - 1, 16, 9)
    FILTERS.forEach((f, k) => {
      const p = pool(featureMap(DIGITS[d], f))
      for (let py = 0; py < 3; py++) {
        for (let px = 0; px < 2; px++) {
          gr.fillStyle(p[py][px] ? FCOL[f] : 0x343848, 1)
          gr.fillRect(x0 + k * 5 + px * 2, y0 + py * 2, 2, 2)
        }
      }
    })
    txt(s, g, (PIGEON_X + d) * TILE + 8, 10, String(d), 0xfcfaf0, DEPTH.over + 16, { center: true })
  }
}

function drawEnvelope(s: S): void {
  const g = group(s, 'env')
  const i = letterIdx(s)
  if (i >= LETTERS.length) return
  const L = LETTERS[i]
  const gr = gfx(s, g, DEPTH.shadow - 6)
  for (let y = 0; y < ENV.h; y++) {
    for (let x = 0; x < ENV.w; x++) {
      const px = (ENV.x + x) * TILE
      const py = (ENV.y + y) * TILE
      gr.fillStyle(0xf4ecd8, 1)
      gr.fillRect(px + 1, py + 1, 14, 14)
      const c = L.rows[y][x]
      if (c !== '.') {
        // ink and smudge look alike to the eye: soft grey blots
        gr.fillStyle(c === '#' ? 0x585868 : 0x686878, 0.9)
        gr.fillRect(px + 3, py + 3, 10, 10)
        gr.fillStyle(0x787888, 0.6)
        gr.fillRect(px + 2 + ((x * 3 + y) % 3), py + 2 + ((x + y * 2) % 3), 6, 6)
      }
    }
  }
  // lit cells, per stamp colour (several stamps stack as stripes)
  const lg = gfx(s, g, DEPTH.shadow - 5)
  FILTERS.forEach((f, k) => {
    const m = lit(s, i, f)
    for (let cy = 1; cy <= 6; cy++) {
      for (let cx = 1; cx <= 4; cx++) {
        if (!(m & bit(cx, cy))) continue
        lg.fillStyle(FCOL[f], 0.85)
        lg.fillRect((ENV.x + cx) * TILE + 2, (ENV.y + cy) * TILE + 2 + k * 4, 12, 4)
      }
    }
  })
}

let pooledShown: Partial<Record<FilterId, boolean>> = {}
function drawHud(s: S): void {
  const g = group(s, 'hud')
  const i = letterIdx(s)
  if (i >= LETTERS.length) return
  const stamp = String(s.getFlag(LN.stamp) ?? '') as FilterId | ''
  const parts = [`LETTER ${i + 1}/3`, stamp ? `STAMP: ${FNAME[stamp]}` : 'NO STAMP']
  const t = parts.join('   ')
  const tx = txt(s, g, 4 + 4, 160 - 13, t, 0xfcfaf0, 791, { hud: true })
  const gr = gfx(s, g, 790, true)
  gr.fillStyle(0x20222e, 0.9)
  gr.fillRect(4, 160 - 15, tx.width + 8, 11)
  // the squeezed maps so far (bottom-right): one 2x3 grid per stamp pressed
  const shown = FILTERS.filter((f) => pooledShown[f])
  if (!shown.length) return
  const w = shown.length * PW + 4
  const x0 = 240 - w - 4
  const y0 = 160 - 34
  gr.fillStyle(0x20222e, 0.9)
  gr.fillRect(x0, y0, w, 30)
  shown.forEach((f, k) => {
    const p = pool(featureMap(LETTERS[i].rows, f, lit(s, i, f)))
    const bx = x0 + 4 + k * PW
    for (let py = 0; py < 3; py++) for (let px = 0; px < 2; px++) {
      gr.fillStyle(p[py][px] ? FCOL[f] : 0x343848, 1)
      gr.fillRect(bx + 8 + px * 7, y0 + 3 + py * 6, 6, 5)
    }
    txt(s, g, bx + 14, y0 + 22, FNAME[f], FCOL[f], 791, { hud: true, center: true })
  })
}

/** The stamp's window around the player while on the envelope; stepping lights matching cells. */
function startWalking(s: S): void {
  const g: Thing[] = group(s, 'window')
  const gr = gfx(s, g, DEPTH.shadow - 4)
  let last = ''
  ticker(s, 'lenet', () => {
    const p = s.pos('player')
    if (!p) return
    const key = `${p.x},${p.y}`
    if (key === last) return
    last = key
    gr.clear()
    const i = letterIdx(s)
    const f = String(s.getFlag(LN.stamp) ?? '') as FilterId | ''
    if (!f || i >= LETTERS.length) return
    const cx = p.x - ENV.x
    const cy = p.y - ENV.y
    if (cx < 0 || cy < 0 || cx >= ENV.w || cy >= ENV.h) return
    const cells = (f === 'V' ? [[0, -1], [0, 0], [0, 1]] : f === 'H' ? [[-1, 0], [0, 0], [1, 0]] : [[1, -1], [0, 0], [-1, 1]]) as Array<[number, number]>
    const valid = cx >= 1 && cx <= 4 && cy >= 1 && cy <= 6
    const hit = valid && matchAt(LETTERS[i].rows, f, cx, cy)
    gr.lineStyle(1, hit ? FCOL[f] : valid ? 0xfcfaf0 : 0x888898, 1)
    for (const [dx, dy] of cells) gr.strokeRect((p.x + dx) * TILE + 1.5, (p.y + dy) * TILE + 1.5, 13, 13)
    if (hit && !(lit(s, i, f) & bit(cx, cy))) {
      s.setFlag(litKey(i, f), lit(s, i, f) | bit(cx, cy))
      s.sfx('select')
      drawEnvelope(s)
    }
  })
}

def('sort.early', (s) => {
  pooledShown = {}
  drawRoom(s)
  startWalking(s)
})
def('sort.enter', async (s) => {
  if (s.flag('ln_sort_seen')) return
  s.setFlag('ln_sort_seen')
  s.playMusic('legend_lenet')
  await say(s, 'The sorting room. Pigeonholes along the far wall, numbered 0 to 9.', 'On the floor, an envelope as big as a rug: the first dead letter,\fits smudged digit blown up to the size of the room.')
  await say(s, 'Over each pigeonhole, a little card of coloured squares.', 'By the door, a rack of rubber stamps. In the middle, an old iron press.')
  s.resumeMapMusic()
})
def('sort.plaque', (s) => say(s, 'A brass plaque by the door:', '“Gradient-Based Learning Applied\nto Document Recognition.”',
  'Y. LeCun, L. Bottou, Y. Bengio, P. Haffner. 1998.',
  'Under it, an older typed card: hand-written zip codes,\fread by a network trained with backprop. LeCun et al., 1989.',
  'The third name rings a bell. Palo Alto. The library, shelved by meaning.'))
def('sort.inbox', (s) => say(s, 'A tray of letters, sorted long ago. A card pinned above it:', '“TO READ A HAND: 1. TAKE A STAMP.\n2. WALK IT OVER THE INK.”', '“3. THE PRESS. 4. THE HOLE\nWHOSE CARD MATCHES.”'))
def('sort.chute', (s) => say(s, s.flag(LN.done) ? 'The letter chute. Very still now.' : 'A brass letter chute. Cold air breathes out of it.',
  s.flag(LN.done) && !s.flag(LN.caught) ? 'Something white moves, deep in the pigeonholes.' : ''))

def('sort.rack', async (s) => {
  if (letterIdx(s) >= LETTERS.length) return say(s, 'The stamp rack. Three rubber stamps, hung up neatly.')
  const cur = String(s.getFlag(LN.stamp) ?? '')
  await say(s, 'A rack of rubber stamps. Each is three little squares in a line.')
  if (!s.flag('ln_rack_note')) {
    s.setFlag('ln_rack_note')
    await say(s, 'A note pinned to the rack:', '“The machine learned these stamps itself.”', '“From thousands of letters. We only hung them up.”')
  }
  const i = await s.choice('Take which stamp?', ['UPRIGHT (down)', 'FLAT (across)', 'SLANT (up-right)', 'None'], { cancelIndex: 3 })
  if (i === null || i === 3) return
  const f = FILTERS[i]
  s.setFlag(LN.stamp, f)
  s.sfx('item_get')
  drawHud(s)
  await say(s, cur && cur !== f ? `You hang up the ${FNAME[cur as FilterId]} stamp and take the ${FNAME[f]} one.` : `You take the ${FNAME[f]} stamp.`,
    'Walk it across the envelope. Where all three squares\fsit on ink, the floor will remember.')
})

async function runStamp(s: S, f: FilterId): Promise<void> {
  // the machine walks the stamp over every spot, row by row: the convolution, in front of you
  const i = letterIdx(s)
  const g: Thing[] = group(s, 'sweep')
  const gr = gfx(s, g, DEPTH.over + 12)
  const cells = (f === 'V' ? [[0, -1], [0, 0], [0, 1]] : f === 'H' ? [[-1, 0], [0, 0], [1, 0]] : [[1, -1], [0, 0], [-1, 1]]) as Array<[number, number]>
  for (let cy = 1; cy <= 6; cy++) {
    for (let cx = 1; cx <= 4; cx++) {
      gr.clear()
      const hit = matchAt(LETTERS[i].rows, f, cx, cy)
      gr.lineStyle(1, hit ? FCOL[f] : 0xfcfaf0, 1)
      for (const [dx, dy] of cells) gr.strokeRect((ENV.x + cx + dx) * TILE + 1.5, (ENV.y + cy + dy) * TILE + 1.5, 13, 13)
      if (hit) {
        s.setFlag(litKey(i, f), lit(s, i, f) | bit(cx, cy))
        s.sfx('select')
        drawEnvelope(s)
      }
      await s.wait(params.fast ? 0 : hit ? 160 : 70)
    }
  }
  gr.clear()
}

def('sort.machine', async (s) => {
  const i = letterIdx(s)
  if (i >= LETTERS.length) return say(s, 'The old press, cold and quiet. A brass plate: READER No. 5.', 'A card inside the lid: “The first readers averaged each block.”', '“This press keeps the brightest.\nEither way, the map gets smaller.”')
  if (!s.flag(LN.awake)) {
    const f = String(s.getFlag(LN.stamp) ?? '') as FilterId | ''
    if (!f || !lit(s, i, f)) {
      return say(s, 'An iron press, bigger than a stove. A plate: SQUEEZES A LIT MAP.', 'Nothing on the floor is lit yet.')
    }
    return press(s, f)
  }
  // awake: it walks any stamp for you
  const opts = [...FILTERS.map((f) => `Run ${FNAME[f]}`), 'Leave it']
  const k = await s.choice('The press hums, waiting. Run a stamp over the envelope?', opts, { cancelIndex: 3 })
  if (k === null || k === 3) return
  const f = FILTERS[k]
  s.sfx('pc_on')
  await say(s, `The press lowers the ${FNAME[f]} stamp onto the envelope and walks it,\fspot by spot, row by row.`)
  await runStamp(s, f)
  await press(s, f)
})

async function press(s: S, f: FilterId): Promise<void> {
  const i = letterIdx(s)
  s.sfx('bump')
  await s.shake(300, 1)
  pooledShown[f] = true
  drawHud(s)
  const p = pool(featureMap(LETTERS[i].rows, f, lit(s, i, f)))
  const where = describe(p)
  await say(s, `CLUNK. The press squeezes the ${FNAME[f]} map: every 2 by 2 block\fbecomes one square, lit if anything in it was lit.`,
    `A little card drops out: ${where}. (Bottom right of your view.)`)
  if (!s.flag(LN.awake) && i === 0) {
    await say(s, 'Now find the pigeonhole whose card has the same squares.')
  }
}
function describe(p: boolean[][]): string {
  const names = [['top left', 'top right'], ['middle left', 'middle right'], ['bottom left', 'bottom right']]
  const on: string[] = []
  for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) if (p[y][x]) on.push(names[y][x])
  if (!on.length) return 'nothing lit at all'
  if (on.length === 6) return 'every square lit'
  return on.join(', ')
}

def('sort.pigeon', async (s) => {
  const sign = s.ctx.sign as { name?: string } | undefined
  const d = Number(String(sign?.name ?? 'pigeon_0').replace('pigeon_', ''))
  const i = letterIdx(s)
  if (i >= LETTERS.length) {
    if (s.flag(LN.done) && !s.flag(LN.caught)) return s.run('sort.lenet')
    return say(s, `Pigeonhole ${d}. Full of old, delivered letters.`)
  }
  const card = FILTERS.map((f) => `${FNAME[f]}: ${describe(pool(featureMap(DIGITS[d], f)))}`)
  await say(s, `Pigeonhole ${d}. Its card:`, `${card[0]}.\n${card[1]}.`, `${card[2]}.`)
  if (!FILTERS.some((f) => pooledShown[f])) return say(s, 'The slot won’t take a letter nobody has read yet.', 'Press a stamp’s map first: the card that drops out is what you match.')
  if (!(await s.yesNo(`Post letter ${i + 1} in hole ${d}?`))) return
  if (d !== LETTERS[i].digit) {
    s.sfx('bump')
    s.setFlag(LN.wrong, Number(s.getFlag(LN.wrong) ?? 0) + 1)
    for (const f of FILTERS) s.setFlag(litKey(i, f), 0)
    pooledShown = {}
    drawRoom(s)
    await say(s, 'The envelope slides in... and straight back out. RETURN TO SENDER.',
      'A gust from the chute scuffs the floor. The lit squares fade:\fthe stamps will have to be run again.',
      Number(s.getFlag(LN.wrong)) >= 2 ? 'Every stamp you press adds a card. Match all of them, not just one.' : 'Its squares didn’t match that card.')
    return
  }
  s.sfx('item_get')
  s.takeItem('dead_letter', 1)
  await say(s, `It slides into hole ${d}.`, 'Somewhere in the walls, a little bell rings.')
  const next = i + 1
  s.setFlag(LN.letter, next)
  s.setFlag(LN.stamp, '')
  pooledShown = {}
  if (next === 1 && !s.flag(LN.awake)) {
    s.setFlag(LN.awake)
    s.sfx('pc_on')
    await s.shake(500, 1)
    await say(s, 'With a cough of dust, the old press shudders and starts to turn by itself.',
      'It has watched you do it by hand once. It can walk the stamps for you now.')
  }
  if (next < LETTERS.length) {
    await say(s, `The floor shivers, and the envelope changes: letter ${next + 1}.`)
    drawRoom(s)
    return
  }
  drawRoom(s)
  s.setFlag(LN.done)
  await s.run('sort.lenet')
})

/** The reveal: the cards over the pigeonholes flicker, and the dust of 1998 lifts off the floor. */
async function flicker(s: S): Promise<void> {
  const g = group(s, 'dust')
  const gr = gfx(s, g, DEPTH.over + 14)
  const motes = Array.from({ length: 28 }, (_, k) => ({ x: 40 + ((k * 53) % 300), y: 40 + ((k * 37) % 170), v: 0.3 + (k % 5) * 0.15 }))
  for (let t = 0; t < (params.fast ? 2 : 24); t++) {
    gr.clear()
    gr.fillStyle(0xe8e0c8, 0.6)
    for (const m of motes) gr.fillRect(Math.round(m.x + Math.sin(t / 3 + m.y) * 2), Math.round(m.y - t * m.v * 2), 1, 1)
    const chart = group(s, 'chart')
    if (t % 3 === 0) drawChart(s)
    else for (const c of chart) c.destroy()
    if (t % 4 === 0) s.sfx('select')
    await s.wait(params.fast ? 5 : 70)
  }
  drawChart(s)
  for (const c of g) c.destroy()
  g.length = 0
}

/** LeNet unfolds from the letter chute (or, after a knock-out, from the pigeonholes). */
def('sort.lenet', async (s) => {
  if (s.flag(LN.caught)) return
  s.lock()
  try {
    s.playMusic('legend_lenet')
    const again = s.flag(LN.met)
    if (!again) {
      await flicker(s)
      await say(s, 'Every pigeonhole rings at once. The letter chute exhales a long white breath.')
      await s.shake(600, 1)
    } else {
      await say(s, 'Deep in the pigeonholes, two eyes open. Something still reads here.')
    }
    s.spawnProp('ln_lenet', 'mons/lenet_front', 10, 1, { w: 2, h: 1, solid: true })
    await s.moveProp('ln_lenet', { x: 10, y: 4 }, params.fast ? 10 : 1400)
    s.face('player', 'up')
    if (!again) {
      s.setFlag(LN.met)
      await say(s, 'A great white lynx. The marks in its fur are handwritten digits.', 'A small grid glows on its forehead. It looks at the letter in your hand\fthe way the press did: a little square at a time.')
    }
    await s.wait(params.fast ? 10 : 400)
    // LeNet's level comes from its table (data/encounters.ts `ontario_snowfields`, tuned in progression.test.ts)
    const mon = rollEncounter('ontario_snowfields')
    const req = mon ? wildRequest(mon, mon.level, BATTLE) : wildRequest('lenet', 40, BATTLE)
    const r = await s.startBattle(req)
    if (r.outcome === 'lose') return
    s.despawnProp('ln_lenet')
    if (r.outcome === 'caught') {
      s.setFlag(LN.caught)
      await say(s, 'The pigeonholes go quiet. The press stops turning.', 'For a moment every letter in the room seems perfectly legible.')
    } else if (r.outcome === 'win') {
      s.setFlag(LN.beaten, Number(s.getFlag(LN.beaten) ?? 0) + 1)
      await say(s, 'LeNet comes apart into a flurry of envelopes.', 'They settle back into the pigeonholes. It isn’t gone.\fSomething still reads here.')
    } else if (r.outcome === 'run') {
      await say(s, 'LeNet folds itself back into the pigeonholes, one envelope at a time.')
    }
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
})
