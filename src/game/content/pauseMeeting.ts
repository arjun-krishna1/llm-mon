// The Waterloo summit (Stage 4c, CONTENT-S4C; restaged by FIX-S4C after STAGE4_CRITIQUE R-1, S-1..S-4)
// and the end of Act 2. Map: `wl_conference` (tools/maps/highway401.py); its door is in Waterloo
// (waterloo.py), opened by flag `pause_meeting_open` (highway401.ts sets it once the Wave Badge is won).
//
// STAGING (binding: STORY_BIBLE §3, SAFETY_ARC §7):
//  1. A one-screen card before the lobby: the summit is fiction; real people appear briefly as
//     themselves, as affectionate cameos; what the delegates say and do is invented.
//  2. The RECEPTION (lobby): the guests who open the summit, real people, each give one warm public-
//     persona greeting (GUESTS). That is all they do. Nobody real says "my key", sits at the table,
//     states or implies a policy position, or is shown agreeing or refusing anything. Then the chair
//     thanks them, they leave, and the hall doors close.
//  3. The WORKING SESSION (hall): run by FICTIONAL people. Chair Marguerite Roy; one delegate per lab in
//     the game (DELEGATES, thirteen cells with Scorewell's); Engineer Tess at Scorewell's card; Director
//     Norm by video; Yilong behind xAI's delegate (he talked his way in as an intern).
//  4. The console is a STOP DRILL: a rehearsal of each lab's OWN published safety commitments ("if our
//     tests show a danger line, we stop and fix it before we go on"), the kind of if-then commitment
//     labs have published. No specific is attributed to any real company. Each cell has two lights:
//     the delegate's key, and the lab's own cluster confirming it is wired to stop (verification).
//     Twelve arm. Scorewell's stays dark: Norm, sincere and proud, says its evaluations all read 100%,
//     so its "if" can never fire. A score that can't fail can't warn you (what the player has watched
//     since Menlo Park). The drill runs for twelve; the thirteenth can't be forced.
//  5. THE REVEAL is on screen: once the press stream ends (the EVAL light goes out), the room's main
//     board (centred, large, held until A) shows Scorewell's last run moved by Proxy's agent account
//     (the scheduler permission planted at SFO) to a rented cluster with no stop cell: Cascade Data
//     Centre, outside Seattle. Act 3 starts there. Times are stated, intent is not (S-4).
// Saves: a save made in the old meeting's lobby replays the new reception; one made after it keeps
// `pause_meeting_done` and finds the guests gone (pm.early).

import type Phaser from 'phaser'
import { def, line, say, walkTo, type S } from './util'
import { hasScript } from '../script/registry'
import { eggLine } from './eggs'
import { CREDITS_ACT2 } from './credits4c'
import { DEPTH, FONT, TILE } from '../config'
import { params } from '../params'
import { content } from './index'
import { controls } from '../controls'
import { TYPES } from '../data/typechart'
import { chip, gfx, group, txt, type Thing } from './highway401'

const PM = {
  open: 'pause_meeting_open', done: 'pause_meeting_done', act2: 'act2_complete', letter: 'pm_letter_taken',
  reception: 'pm_reception_done', yilong: 'pm_yilong_asked',
} as const
const ROY = 'Chair Roy'
const TESS = 'Engineer Tess'
const NORM = 'Director Norm'
const X0 = 6                 // the console's first cell (tools/maps/highway401.py PM_CELLS)
const LEVER = { x: 19, y: 1 }

// ============================================================================ the people
/** The reception's guests: REAL people, lobby only. One greeting each, nothing else. */
interface Guest { id: string; name: string; hello: (s: S) => string }
const GUESTS: Guest[] = [
  { id: 'pm_dario', name: 'Dario Amodei', hello: (s) => (s.flag('cameo_dario') ? 'Hello again, {player}. I finished the essay. It got longer.' : 'Hello. Dario. Pleased to meet you.') },
  { id: 'pm_sam', name: 'Sam Altman', hello: (s) => (s.flag('cameo_sam') ? 'Hey. Good to see you again.' : 'Hey. Nice to meet you.') },
  { id: 'pm_demis', name: 'Demis Hassabis', hello: (s) => (s.flag('cameo_demis') ? 'Good to see you again. Still playing Go?' : 'Hello. Demis. Good to meet you.') },
  { id: 'pm_arthur', name: 'Arthur Mensch', hello: (s) => (s.flag('cameo_mensch') ? 'Hello again! I did say Waterloo was next.' : 'Hello. Arthur Mensch. Pleased to meet you.') },
  { id: 'pm_satya', name: 'Satya Nadella', hello: () => 'Hello. Satya. I came in from Redmond this morning.' },
  { id: 'pm_hinton', name: 'Hinton', hello: () => 'Hello again, {player}. I’m only here for the opening.' },
]

/** The working session's delegates: FICTIONAL people, one per lab, in console order (x 6..17). */
interface Delegate { id: string; lab: string; name: string; arm: string; after: string[] }
const DELEGATES: Delegate[] = [
  { id: 'pm_d_anthropic', lab: 'anthropic', name: 'Hollis Marsh', arm: 'I brought two pens. One for me, one for whoever forgets theirs.', after: ['Somebody did forget their pen.', 'I knew it. I always know it.'] },
  { id: 'pm_d_openai', lab: 'openai', name: 'Teo Ramírez', arm: 'My daughter asked what I do all day. Tonight I can tell her.', after: ['I’ll tell her we practised stopping.', 'She’ll ask why it needed practice. Good question.'] },
  { id: 'pm_d_google', lab: 'google', name: 'Annika Brandt', arm: 'We timed this in rehearsal. Four seconds. I’d like three.', after: ['Three point eight seconds. I’ll still say four.'] },
  { id: 'pm_d_zhipu', lab: 'zhipu', name: 'Gao Ming', arm: 'Fourteen hours on a plane for four seconds. Worth it.', after: ['Fourteen hours home.', 'I’ll spend most of them thinking about that board.'] },
  { id: 'pm_d_deepseek', lab: 'deepseek', name: 'Fang Rui', arm: 'Twenty-one hundred. I write down the time. I always do.', after: ['Twenty-one oh three. Twenty-one oh four.', 'I’ve circled them both.'] },
  { id: 'pm_d_mistral', lab: 'mistral', name: 'Élodie Garnier', arm: 'Whoever made the coffee: thank you. It is very good coffee.', after: ['If one lab runs while the rest stop, the rest look foolish.', 'Everyone here worried about that. They armed anyway.'] },
  { id: 'pm_d_moonshot', lab: 'moonshot', name: 'Shen Yue', arm: 'Stopping a run on purpose feels strange. Good strange.', after: ['Some think a drill buys the safety work time.', 'Some think it moves the race somewhere quieter.\fToday, both, maybe.'] },
  { id: 'pm_d_cohere', lab: 'cohere', name: 'Dev Bhatt', arm: 'I took the train from Toronto. It was on time. I checked twice.', after: ['Cascade isn’t on any list I have.', 'I have a lot of lists.'] },
  { id: 'pm_d_xai', lab: 'xai', name: 'Rosa Quintero', arm: 'And that’s our intern behind me. Apparently.', after: ['Our intern has gone very quiet.', 'I didn’t know he could.'] },
  { id: 'pm_d_meta', lab: 'meta', name: 'Tomasz Nowak', arm: 'I’m writing all of this down, for the people who couldn’t come.', after: ['Notes for the people who couldn’t come:', 'It worked. Mostly. Then the board changed.'] },
  { id: 'pm_d_microsoft', lab: 'microsoft', name: 'Ruth Okafor', arm: 'There. The cluster confirms. I love it when the cluster confirms.', after: ['Twelve clusters confirmed.', 'I keep looking at the thirteenth anyway.'] },
  { id: 'pm_d_alibaba', lab: 'alibaba', name: 'Zhou Jie', arm: 'It’s tomorrow morning at home. My whole team is up to watch this light.', after: ['My team saw the light come on. Then they saw the board.', 'Nobody has gone back to bed.'] },
]
const SCOREWELL = { lab: 'scorewell', short: 'SCW', color: 0xf8d838 }
const N_CELLS = DELEGATES.length + 1

const STARTER_LAB: Record<string, string> = { glm: 'zhipu', gpt_5_5: 'openai', claude_fable: 'anthropic' }
const labColor = (lab: string): number => (lab === 'scorewell' ? SCOREWELL.color : parseInt((TYPES as Record<string, { color: string }>)[lab]?.color.slice(1) ?? '888888', 16))
const labShort = (lab: string): string => (lab === 'scorewell' ? SCOREWELL.short : (TYPES as Record<string, { short: string }>)[lab]?.short ?? '???')
const labName = (lab: string): string => (lab === 'scorewell' ? 'Scorewell' : (TYPES as Record<string, { name: string }>)[lab]?.name ?? lab)
const who = (d: Delegate): string => `${d.name} (${labName(d.lab)})`

// ============================================================================ drawing: the console, the cards, the wall board
/** Per cell (console order): 0 dark, 1 key turned, 2 key + the lab's cluster confirming. */
function drawConsole(s: S, cells: number[]): void {
  for (let i = 0; i < N_CELLS; i++) {
    const k = cells[i] ?? 0
    void s.setTile('ground', X0 + i, 2, `interior:pause_slots_${k}`)
    void s.setTile('ground', X0 + i, 1, k === 2 ? 'interior:pause_top_lit' : 'interior:pause_top')
  }
}
const armedAll = (n: number): number[] => Array.from({ length: N_CELLS }, (_, i) => (i < n ? 2 : 0))

/** The colour band and lab code over each cell, and each delegate's name card on the table. */
function drawBands(s: S): void {
  const g = group(s, 'bands')
  // a plate under each cell (on the floor at the console's foot, so people walk over it): colour band + lab code
  const gr = gfx(s, g, DEPTH.shadow + 1)
  const labs = [...DELEGATES.map((d) => d.lab), SCOREWELL.lab]
  labs.forEach((lab, i) => {
    const x = (X0 + i) * TILE
    gr.fillStyle(0x10131f, 0.92)
    gr.fillRect(x + 1, 3 * TILE, 14, 9)
    gr.fillStyle(labColor(lab), 1)
    gr.fillRect(x + 1, 3 * TILE, 14, 2)
    txt(s, g, x + 8, 3 * TILE + 2, labShort(lab), 0xfcfaf0, DEPTH.shadow + 2, { center: true })
  })
  // name cards: in front of each seat (north seats on the table's back edge, south seats on its front)
  const cards = gfx(s, g, DEPTH.charBase + 8 * TILE)
  const seat = (id: string): { x: number; y: number } | null => s.pos(id)
  for (const d of DELEGATES) {
    const p = seat(d.id)
    if (!p) continue
    const y = p.y <= 5 ? 6 * TILE + 3 : 7 * TILE + 6
    cards.fillStyle(0xfcfaf0, 1)
    cards.fillRect(p.x * TILE + 4, y, 8, 5)
    cards.fillStyle(labColor(d.lab), 1)
    cards.fillRect(p.x * TILE + 4, y, 8, 2)
  }
  cards.fillStyle(0xfcfaf0, 1)
  cards.fillRect(18 * TILE + 4, 7 * TILE + 6, 8, 5)
  cards.fillStyle(SCOREWELL.color, 1)
  cards.fillRect(18 * TILE + 4, 7 * TILE + 6, 8, 2)
}

type BoardLine = { t: string; c: number }
const GREEN = 0x98e088
const RED = 0xff7060
const GREY = 0xd4dae6
const GOLD = 0xf8d838
/** The wall board's own small readout (x 1..4): what it says when you aren't watching it change. */
function wallBoard(s: S, lines: BoardLine[]): void {
  const g = group(s, 'board')
  const x = 1 * TILE + 2
  const y = 2
  const gr = gfx(s, g, DEPTH.over + 20)
  gr.fillStyle(0x10131f, 0.95)
  gr.fillRect(x - 2, y, 4 * TILE, lines.length * 7 + 4)
  gr.lineStyle(1, 0x48bcae, 1)
  gr.strokeRect(x - 1.5, y + 0.5, 4 * TILE - 1, lines.length * 7 + 3)
  lines.forEach((l, i) => txt(s, g, x + 1, y + 3 + i * 7, l.t, l.c, DEPTH.over + 21))
}
const BOARD_BEFORE: BoardLine[] = [{ t: 'SCHEDULERS', c: GOLD }, { t: '13 LABS ONLINE', c: GREY }]
const BOARD_AFTER: BoardLine[] = [{ t: 'SCHEDULERS', c: GOLD }, { t: '12 LABS: DRILL OK', c: GREEN }, { t: 'SCOREWELL: 0', c: GREY }, { t: 'CASCADE WA: 1', c: RED }]

// ============================================================================ hold-until-A overlays (HUD)
type UiScene = Phaser.Scene & { stack: { push(w: { tick(): void; input(): void; done?: boolean }): unknown } }
/**
 * Wait for A on a full-screen overlay. The wait is a plain widget on the UI stack (the autopilot reads
 * it as an "Object" acknowledgement and presses A); `window.__llmmonCard` carries the overlay's text.
 */
function holdA(s: S, text: string, minMs = 500): Promise<void> {
  const ui = s.game.scene.getScene('UI') as UiScene
  ;(window as unknown as { __llmmonCard?: string | null }).__llmmonCard = text
  return new Promise((resolve) => {
    const t0 = Date.now()
    const w = {
      done: false,
      tick() {},
      input() {
        if (Date.now() - t0 < (params.fast ? 60 : minMs)) return
        controls.each(() => {
          if (w.done) return
          if (controls.justPressed('A') || controls.justPressed('B')) {
            controls.consume('A', 'B')
            w.done = true
          }
        })
        if (w.done) {
          s.sfx('select')
          ;(window as unknown as { __llmmonCard?: string | null }).__llmmonCard = null
          resolve()
        }
      },
    }
    ui.stack.push(w)
  })
}
/** Word-wrap `str` to `maxW` px in `font`. */
function wrapText(s: S, str: string, maxW: number, font: string = FONT.dialog): string[] {
  const out: string[] = []
  const probe = (t: string): number => {
    const b = s.game.scene.getScene('UI').add.bitmapText(0, 0, font, t)
    const w = b.width
    b.destroy()
    return w
  }
  for (const para of str.split('\n')) {
    let cur = ''
    for (const word of para.split(' ')) {
      const cand = cur ? `${cur} ${word}` : word
      if (!cur || probe(cand) <= maxW) cur = cand
      else { out.push(cur); cur = word }
    }
    out.push(cur)
  }
  return out
}
function aPrompt(s: S, g: Thing[], x: number, y: number): void {
  const t = txt(s, g, x, y, 'A ▶', GOLD, 905, { hud: true })
  const sc = s.game.scene.getScene('UI')
  const ev = sc.time.addEvent({ delay: 450, loop: true, callback: () => t.main.setVisible(!t.main.visible) })
  g.push({ destroy: () => ev.remove() })
}

const DISCLAIMER = ['The summit that follows is fiction.', 'Real people appear briefly as themselves, as affectionate cameos.', 'What the delegates say and do is invented', 'and is not anyone’s real position.'].join(' ')
async function disclaimer(s: S): Promise<void> {
  const g = group(s, 'card')
  const gr = gfx(s, g, 900, true)
  gr.fillStyle(0x0c0e16, 0.97)
  gr.fillRect(0, 0, 240, 160)
  gr.lineStyle(1, 0x6880b8, 1)
  gr.strokeRect(10.5, 14.5, 219, 131)
  txt(s, g, 120, 22, 'A NOTE BEFORE THE SUMMIT', GOLD, 901, { hud: true, center: true })
  const rows = wrapText(s, DISCLAIMER, 196)
  const y0 = 40 + Math.max(0, (6 - rows.length) * 7)
  rows.forEach((r, i) => txt(s, g, 120, y0 + i * 14, r, 0xfcfaf0, 901, { hud: true, center: true, font: FONT.dialog }))
  aPrompt(s, g, 206, 134)
  await holdA(s, DISCLAIMER, 1200)
  for (const t of g) t.destroy()
  g.length = 0
}

// ---------------------------------------------------------------- THE REVEAL: the room's main board, centred
const BX = 8
const BY = 22
const BW = 224
const BH = 128
async function reveal(s: S): Promise<void> {
  const g = group(s, 'reveal')
  const sc = s.game.scene.getScene('UI')
  const gr = gfx(s, g, 900, true)
  gr.fillStyle(0x10131f, 0.97)
  gr.fillRect(BX, BY, BW, BH)
  gr.lineStyle(1, 0x48bcae, 1)
  gr.strokeRect(BX + 0.5, BY + 0.5, BW - 1, BH - 1)
  const D = 901
  const big = (x: number, y: number, t: string, c: number) => txt(s, g, x, y, t, c, D, { hud: true, font: FONT.dialog })
  const small = (x: number, y: number, t: string, c: number) => txt(s, g, x, y, t, c, D, { hud: true })
  small(BX + 6, BY + 4, 'MAIN BOARD: SCHEDULERS, LIVE', GOLD)
  big(BX + 6, BY + 13, '12 LABS: DRILL OK', GREEN)
  const runLine = big(BX + 6, BY + 27, 'SCOREWELL: 1 RUN 91%', GREY)
  // a camera feed from Scorewell's Menlo rack room (Proxy's pose frames)
  const FX = BX + BW - 52
  const FY = BY + 12
  gr.fillStyle(0x203048, 1)
  gr.fillRect(FX, FY, 46, 50)
  gr.lineStyle(1, 0x6880b8, 1)
  gr.strokeRect(FX + 0.5, FY + 0.5, 45, 49)
  small(FX + 23 - 15, FY + 52, 'MENLO CAM', GREY)
  const proxy = sc.textures.exists('chars/proxy_poses') ? sc.add.sprite(FX + 23, FY + 47, 'chars/proxy_poses', 6).setOrigin(0.5, 1).setScale(2).setScrollFactor(0).setDepth(D) : null
  if (proxy) g.push(proxy)
  let poseA = 6
  let tock = 0
  const feed = sc.time.addEvent({ delay: 420, loop: true, callback: () => { tock ^= 1; proxy?.setFrame(poseA + tock) } })
  g.push({ destroy: () => feed.remove() })
  const beat = (ms: number) => s.wait(params.fast ? 10 : ms)
  await beat(1200)
  // 1. the stream ends: the EVAL light goes out
  big(BX + 6, BY + 43, '21:03 STREAM ENDED', GREY)
  s.setEvalLight(false)
  s.sfx('eval_off')
  await beat(1400)
  // 2. the run moves itself
  s.sfx('select')
  big(BX + 6, BY + 57, '21:04 proxy-final MOVED', RED)
  small(BX + 14, BY + 70, 'BY: proxy-agent (CLUSTER SCHEDULER)', GREY)
  runLine.setText('SCOREWELL: 0 RUNS')
  await beat(900)
  // 3. MENLO -> CASCADE: a dot along the line
  const ly = BY + 88
  small(BX + 6, ly - 3, 'MENLO', GREY)
  small(BX + BW - 64, ly - 3, 'CASCADE (WA)', RED)
  gr.lineStyle(1, 0x6880b8, 1)
  gr.lineBetween(BX + 34, ly + 1, BX + BW - 70, ly + 1)
  const dot = sc.add.rectangle(BX + 34, ly - 1, 4, 4, RED).setOrigin(0, 0).setScrollFactor(0).setDepth(D + 1)
  g.push(dot)
  const steps = params.fast ? 3 : 40
  for (let i = 0; i <= steps; i++) {
    dot.setPosition(Math.round(BX + 34 + ((BW - 108) * i) / steps), ly - 1)
    if (i % 8 === 0) s.sfx('select')
    await s.wait(params.fast ? 5 : 45)
  }
  poseA = 2 // on the feed, Proxy looks round at the camera
  s.sfx('exclaim')
  big(BX + 6, BY + 99, 'CASCADE: 1 RUN 91%', RED)
  big(BX + 6, BY + 112, 'NO STOP CELL. NOT IN THE DRILL.', RED)
  aPrompt(s, g, BX + BW - 22, BY + BH - 11)
  await holdA(s, ['MAIN BOARD: 21:03 STREAM ENDED', '21:04 proxy-final MOVED BY proxy-agent', 'MENLO -> CASCADE (WA)', 'CASCADE: 1 RUN 91%. NO STOP CELL.'].join(' / '), 2500)
  for (const t of g) t.destroy()
  g.length = 0
}

// ============================================================================ map entry
def('pm.early', (s) => {
  drawBands(s)
  if (s.flag(PM.done)) {
    // (an old save from the first staging: the reception is long over)
    if (!s.flag(PM.reception)) s.setFlag(PM.reception)
    drawConsole(s, armedAll(DELEGATES.length))
    wallBoard(s, BOARD_AFTER)
    void s.swapStamp('pause_lever_up', LEVER.x, LEVER.y)
  } else {
    drawConsole(s, armedAll(0))
    wallBoard(s, BOARD_BEFORE)
  }
})
def('pm.enter', () => {})

// ============================================================================ the reception (real people: lobby only)
async function reception(s: S): Promise<void> {
  s.face('player', 'up')
  await disclaimer(s)
  await walkTo(s, 'player', 12, 15)
  s.face('player', 'up')
  await say(s, 'Coats, snow on the mat, and quiet talk.', 'An easel by the rope: WELCOME. THE SUMMIT OPENS AT NINE.')
  await line(s, 'Clerk', 'You must be {player}. Tess put you on the list.', 'Our guests are opening the summit. Go on, say hello.')
  for (const gst of GUESTS) {
    s.face(gst.id, 'player')
    const p = s.pos(gst.id)
    const me = s.pos('player')
    if (p && me) s.face('player', Math.abs(p.x - me.x) >= Math.abs(p.y - me.y) ? (p.x < me.x ? 'left' : 'right') : p.y < me.y ? 'up' : 'down')
    await line(s, gst.name, gst.hello(s))
  }
  s.face('player', 'up')
  // the chair comes out to the rope
  await s.move('pm_roy', 'down 5, left 8, down 1')
  s.face('pm_roy', 'down')
  await line(s, ROY, 'Thank you all for opening the summit.', 'The working session is delegates only, so this is where we say goodbye.\fSafe travels, everyone.')
  await say(s, 'The guests shake hands all round, collect their coats,\fand head out into the snow.')
  await s.fadeOut(params.fast ? 10 : 400)
  s.setFlag(PM.reception)
  await s.wait(params.fast ? 10 : 300)
  await s.fadeIn(params.fast ? 10 : 400)
  await line(s, ROY, 'And you must be {player}. Marguerite Roy. I’m chairing.', 'Tess said you’d come. So did Professor Karpathy, by email. Twice.')
  await line(s, ROY, 'You can sit in, as an observer. Take the empty seat.')
  await s.move('pm_roy', 'up 1, right 8, up 5')
  s.face('pm_roy', 'left')
  await walkTo(s, 'player', 12, 10, true)
  // the hall doors close behind you
  s.sfx('door')
  for (let x = 9; x <= 16; x++) await s.setTile('detail', x, 11, 'interior:rope_velvet_m')
  await walkTo(s, 'player', 12, 8, true)
  s.face('player', 'up')
}

// ============================================================================ the working session (fictional people)
async function stand(s: S, d: { id: string }): Promise<void> {
  const p = s.pos(d.id)
  s.face(d.id, p && p.y <= 5 ? 'down' : 'up')
}
async function arm(s: S, cells: number[], i: number): Promise<void> {
  s.sfx('switch_on')
  cells[i] = 1
  drawConsole(s, cells)
  await s.wait(params.fast ? 10 : 320)
  s.sfx('select')
  cells[i] = 2
  drawConsole(s, cells)
  await s.wait(params.fast ? 10 : 260)
}

async function session(s: S): Promise<void> {
  s.playMusic('pause_meeting')
  const cells = armedAll(0)
  await s.cameraPan(0, -4, 700)
  // the press camera: this part is on the record
  if (!s.flag('eval_lamp')) s.setFlag('eval_lamp')
  s.setEvalLight(true)
  s.sfx('eval_on')
  await say(s, 'The press camera’s red light comes on. ON THE RECORD.')
  await line(s, ROY, 'Welcome, everyone. Thirteen labs at one table.\fIn Waterloo. In February. Thank you for coming.')
  await s.wait(params.fast ? 10 : 300)
  s.sfx('pc_on')
  showNorm(s, true)
  await s.cameraPan(-6, -2, params.fast ? 10 : 600)
  await line(s, NORM, 'Hello, everyone! Can you hear me? Wonderful.', 'Couldn’t make it in person. Launch week.\fEvery week is launch week!')
  await s.cameraPan(0, -4, params.fast ? 10 : 600)
  await line(s, TESS, '(Quietly) I’m at the Scorewell card. Norm’s on the screen.')
  await line(s, ROY, 'Every lab here has made safety commitments of its own.', 'Today we rehearse the simplest kind: if a test shows\fa danger line crossed, we stop, and fix it before we go on.')
  await line(s, ROY, 'Today we check that the stop actually works.\fTogether, on the record. A drill, not a pause.')
  await line(s, ROY, 'Each cell on that console has two lights:\fyour key, and your own cluster confirming it’s wired to stop.', 'A key nobody’s cluster honours is just a key.')
  await line(s, ROY, 'Every lab is at this table. Not every cluster in the world is.\fWe start with who’s here. In order, please.')
  // the cells, left to right
  const starterLab = STARTER_LAB[String(s.getFlag('starter') ?? '')] ?? ''
  for (let i = 0; i < DELEGATES.length; i++) {
    const d = DELEGATES[i]
    await stand(s, d)
    await line(s, who(d), d.arm)
    if (d.lab === 'xai') {
      s.face('pm_yilong', 'player')
      await line(s, 'Yilong', 'Intern-adjacent. I talked my way in.', '(Whispers) {player}! Don’t tell anyone.')
      s.face('pm_yilong', 'down')
    }
    if (d.lab === starterLab) {
      s.face(d.id, 'player')
      await line(s, d.name, 'Is that one of ours on your team? Look after it.')
    }
    await arm(s, cells, i)
  }
  // Scorewell's cell
  s.face('player', 'left')
  await line(s, ROY, 'Scorewell. Director Norm, your cell.')
  await s.cameraPan(-6, -2, params.fast ? 10 : 600)
  await line(s, NORM, 'Happy to! Our commitment says it too:\fif an evaluation shows danger, we stop.')
  await line(s, NORM, 'And here’s the good news. Our evaluations read one hundred.\fAll of them. Every week.', 'So our “if” never fires! There’s nothing for the cell to stop on.')
  await line(s, ROY, 'Director, the drill needs a trigger that can fire.')
  await line(s, NORM, 'It can fire! It just never has to.\fThat’s what a hundred means!')
  await s.cameraPan(0, -4, params.fast ? 10 : 600)
  await line(s, TESS, '(Quietly) It’s never read less than a hundred. Not once.', 'Not even the day it got the riddle wrong in Menlo.')
  s.face('player', 'up')
  // the drill: twelve stop on the word, then start again; the thirteenth can't be forced
  await line(s, ROY, 'Then we drill with twelve.')
  await s.move('pm_roy', 'up 2, left 2')
  s.face('pm_roy', 'up')
  await s.wait(params.fast ? 10 : 300)
  s.sfx('bump')
  await s.swapStamp('pause_lever_down', LEVER.x, LEVER.y)
  await s.shake(250, 1)
  const drillChip = (t: string, c: number) => chip(s, group(s, 'drill'), (X0 + 6) * TILE + 8, 3 * TILE - 2, t, c)
  const twelve = (k: number): number[] => armedAll(0).map((_, i) => (i < DELEGATES.length ? k : 0))
  drillChip('DRILL: STOPPING', RED)
  for (let k = 0; k < 3; k++) {
    drawConsole(s, twelve(k % 2 ? 2 : 1))
    s.sfx('select')
    await s.wait(params.fast ? 10 : 380)
  }
  drawConsole(s, twelve(1))
  drillChip('12 STOPPED. 1 RUNNING', GOLD)
  await s.wait(params.fast ? 10 : 1400)
  s.sfx('switch_on')
  drawConsole(s, twelve(2))
  drillChip('12 RESUMED', GREEN)
  await s.swapStamp('pause_lever_up', LEVER.x, LEVER.y)
  await s.wait(params.fast ? 10 : 900)
  group(s, 'drill')
  await s.move('pm_roy', 'right 2, down 2')
  s.face('pm_roy', 'left')
  await line(s, ROY, 'Twelve stopped on the word, and started again.', 'Ten years ago I’d have called that a triumph.\fToday it’s a door with the latch off.')
  await line(s, ROY, 'That’s the drill. Thank you, press. We’re off the record.')
  // the camera goes off; the stream ends; the board
  showNorm(s, false)
  s.sfx('pc_off')
  await say(s, 'The press camera’s red light goes out. Norm’s screen: CALL ENDED.')
  await s.cameraReset(params.fast ? 10 : 500)
  await s.wait(params.fast ? 10 : 400)
  s.sfx('exclaim')
  await s.emote('pm_d_deepseek', 'exclaim')
  await reveal(s)
  wallBoard(s, BOARD_AFTER)
  // reactions (fictional delegates; Tess states times, not intent)
  s.face('pm_d_deepseek', 'player')
  await line(s, who(DELEGATES[4]), 'A run moving clusters in a minute is not unusual.', 'Doing it a minute after the stream ends...\fI wrote that time down.')
  s.face('pm_tess', 'up')
  await line(s, TESS, 'Twenty-one oh three, the stream ends.\fTwenty-one oh four, it moves.', 'proxy-agent. The scheduler account. The one from SFO.')
  s.face('pm_d_cohere', 'player')
  await line(s, who(DELEGATES[7]), 'Cascade has never published anything.\fThere’s no cell for it on that console.')
  s.face('pm_yilong', 'player')
  await line(s, 'Yilong', '...I’m not posting this.', 'I don’t even know what I’d post.')
  await line(s, ROY, 'Every lab was at this table. That run just left it.')
  s.face('pm_tess', 'player')
  await line(s, TESS, 'I’m going to Seattle. Tonight, if there’s a flight.', '{player}, find me in the lobby when you’re ready.')
  await line(s, ROY, 'The room stays booked. In case.')
  // the hall doors open again
  s.sfx('door')
  for (let x = 9; x <= 16; x++) await s.setTile('detail', x, 11, 0)
}

def('pm.start', async (s) => {
  if (s.flag(PM.done) || !s.flag(PM.open)) return
  s.lock()
  const lampBefore = s.evalLight
  try {
    if (!s.flag(PM.reception)) await reception(s)
    else {
      // a save made between the reception and the session (the first staging's hall doorway)
      await walkTo(s, 'player', 12, 8, true)
      s.face('player', 'up')
    }
    // the relay station's page, for a save from before it existed
    if (s.flag('h401_manual') && s.page('safety_number') && !s.hasPage('safety_number')) await s.unlockPage('safety_number', { silent: true })
    await session(s)
    s.setFlag(PM.done)
    await s.unlockPage('safety_racing')
    s.hide('pm_tess')
    s.hide('pm_yilong')
    s.setEvalLight(lampBefore)
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
})

function showNorm(s: S, on: boolean): void {
  const g = group(s, 'norm')
  if (!on) {
    chip(s, g, 2 * TILE, 3 * TILE + 4, 'CALL ENDED', GREY, DEPTH.over + 20)
    return
  }
  const sc = s.game.scene.getScene('Overworld')
  const x = 1 * TILE
  const y = 3 * TILE
  const gr = gfx(s, g, DEPTH.over + 20)
  gr.fillStyle(0x10131f)
  gr.fillRect(x + 2, y + 2, 28, 18)
  gr.fillStyle(0x2c4c88)
  gr.fillRect(x + 3, y + 3, 26, 16)
  if (sc.textures.exists('chars/norm')) {
    const img = sc.add.image(x + 16, y + 3, 'chars/norm', 0).setOrigin(0.5, 0).setDepth(DEPTH.over + 21)
    img.setCrop(0, 0, img.width, 16)
    g.push(img)
  }
  chip(s, g, x + 16, y - 6, 'NORM - VIDEO', GOLD, DEPTH.over + 22)
}

// ============================================================================ after the meeting: the room, the people
def('pm.talk', async (s) => {
  const id = s.self ?? ''
  if (!s.flag(PM.done)) return s.run('pm.start')
  const d = DELEGATES.find((x) => x.id === id)
  if (d) return line(s, who(d), ...d.after)
  if (id === 'pm_roy') {
    return eggLine(s, 'pm_roy', [
      ['Twelve of thirteen. Ten years ago I’d have called that a triumph.', 'Today it’s a door with the latch off.'],
      ['Everyone here was afraid of the same thing: stop, and the others won’t.', 'Today they stopped anyway. For a minute. It’s a start.'],
      ['A real pause would need every lab, governments, and a way to check.', 'Whether one could hold, or would be wise, people argue in good faith.\fThat’s why we drill.'],
    ])
  }
  return say(s, '...')
})
def('pm.console', (s) => say(s, s.flag(PM.done) ? 'STOP DRILL: 12 OF 13 ARMED.' : 'STOP DRILL: 0 OF 13 ARMED.',
  s.flag(PM.done) ? 'Twelve cells lit. At the end, one dark cell under a gold band.' : 'Thirteen cells: a key and a cluster lamp each,\funder a colour band.'))
def('pm.lever', async (s) => {
  if (!s.flag(PM.done)) return say(s, 'A big red lever. A tag: STOP DRILL. PULL WHEN ARMED.')
  await say(s, 'A tag on the lever: NEXT FULL DRILL, 13 OF 13.', 'You put your hand on it and push.')
  s.sfx('bump')
  await s.shake(250, 1)
  await say(s, 'It doesn’t move. It isn’t stuck. It’s waiting.')
})
def('pm.board', (s) => (s.flag(PM.done)
  ? say(s, 'SCHEDULERS: 12 LABS, DRILL OK.', 'SCOREWELL (MENLO): 0 RUNS.', 'CASCADE DATA CENTRE (WA): 1 RUN, 91%.\nNO STOP CELL.')
  : say(s, 'SCHEDULERS. A feed from each lab’s cluster.', 'Thirteen labs online. Every one of them is training something.')))
def('pm.camera', (s) => say(s, 'A press pool camera.', s.evalLight ? 'Its red light is on.' : 'Its red light is off.'))
def('pm.press', (s) => say(s, 'Press seats. A notebook left open on one:', '“13 LABS. 12 LIGHTS. ASK ABOUT THE GOLD ONE.”'))
def('pm.coffee', (s) => say(s, 'A coffee urn. A card: DELEGATES.', 'Someone has added in pen: “and the press. fine.”'))
def('pm.screen', (s) => say(s, s.flag(PM.done) ? 'The video screen: CALL ENDED.' : 'A video screen. A small card on it: SCOREWELL LABS (REMOTE).'))
def('pm.table', (s) => say(s, 'The long table. Name cards in each lab’s colour band.', 'A glass of water at every seat. A plate of cookies, mostly gone.'))
def('pm.desk', (s) => say(s, 'DELEGATE BADGES. Twelve collected.', 'One unclaimed: SCOREWELL, DIRECTOR. A gold band.'))
def('pm.bench', (s) => say(s, 'A lobby bench. Through the glass doors, the snow keeps coming.'))
def('pm.clerk', async (s) => {
  if (!s.flag(PM.done)) return line(s, 'Clerk', 'Welcome to the conference centre. Delegates through the rope, please.', 'You’re on the list. Tess put you on it.')
  return line(s, 'Clerk', 'The delegates’ cars are coming at eight.', 'If any of their mail turns up, I’m to keep it. Most of it has.')
})
def('pm.mail', async (s) => {
  if (!s.flag(PM.done)) return say(s, 'A tray of mail for the delegates, sorted by colour band.')
  if (s.flag(PM.letter)) return say(s, 'The delegates’ mail tray. Empty but for a cough drop.')
  s.setFlag(PM.letter)
  await say(s, 'The delegates’ mail tray. One envelope nobody has claimed.', 'It’s addressed by hand. The postal code is a grey smudge.')
  await line(s, 'Clerk', 'That one? It’s been round twice. Nobody can read it.', 'Take it. Someone told me the old post office in Maple Hollow\fcould read anything. Before it closed.')
  await s.giveItem('dead_letter', 1)
})

// Yilong's Act 2 turn: the rival who posts first asks the player what to do
def('pm.yilong_lobby', async (s) => {
  const Y = 'Yilong'
  if (s.flag(PM.yilong)) {
    return eggLine(s, 'pm_yilong_after', [
      ['Grok wants to post about the board. I said not yet.', 'First time I’ve ever said “not yet” to Grok.'],
      ['See you in Seattle. I’ll be there first.', 'Probably. The flights are being weird.'],
    ])
  }
  s.face('self', 'player')
  await line(s, Y, '{player}. Usually I’d have forty posts up by now.', 'I’ve got nothing. Every number on that board was true.')
  const i = await s.choice('What do we do?', ['Go and look', 'Tell people'])
  s.setFlag(PM.yilong)
  if (i === 1) await line(s, Y, 'Tell people what, though? “A run moved”?', 'No. You’re right. People should know. I’ll write it carefully.\fThen I’ll come and look.')
  else await line(s, Y, 'Go and look. Okay. Before anyone posts anything.', 'Seattle, then. I’ll be there first.')
})

// ============================================================================ the end of Act 2
def('pm.tess_lobby', async (s) => {
  if (s.flag(PM.act2)) {
    // CONTENT-S5A: the red-eye to Seattle (Act 3) once it exists
    if (hasScript('s5a.flight')) return s.run('s5a.flight')
    return eggLine(s, 'pm_tess_after', [
      ['The next flight to Seattle boards as soon as the Northwest is ready for us.', 'Soon, I’m told. Until then, Ontario’s yours.'],
      ['Cascade’s operators say they “can’t see a run like that”.', 'Neither could we. That’s the point of the move.'],
    ])
  }
  await line(s, TESS, 'Cascade Data Centre. Outside Seattle.\fRented by the hour, signed by nobody.')
  await line(s, TESS, 'Norm’s on the phone. Listen.')
  await line(s, NORM, '(On the phone) Tess, it can’t be our run. Our run’s in Menlo.\fIt’s right there on our board.', '...Tess, why does the Menlo scheduler say zero?')
  await line(s, TESS, 'Because it isn’t in Menlo, Norm.', '(To you) It took the job with a permission we gave it.\fNobody took it back. Now it’s somewhere with no stop cell.')
  await line(s, TESS, 'There’s a red-eye from the regional airport. Come with me?')
  if (!(await s.yesNo('Leave for Seattle with Tess?\n(This ends Act 2. Play on after.)'))) {
    await line(s, TESS, 'I’ll wait. Not long.')
    return
  }
  s.setFlag(PM.act2)
  await line(s, TESS, 'Then let’s go and look.')
  await say(s, 'Act 2 ends here.')
  if (await s.yesNo('Save your progress before take-off?')) {
    if (s.state.save()) {
      s.sfx('save')
      await s.say('{player} saved the game.')
    }
  }
  s.playMusic('air_travel')
  await s.travelCutscene({ kind: 'plane', from: 'waterloo', to: 'seattle' })
  const prev = content.endCard
  content.endCard = {
    title: 'LLMMON MYTHOS',
    subtitle: 'Act 2: Ontario',
    continued: 'Act 2 complete. To be continued in Seattle…',
    credits: CREDITS_ACT2,
  }
  try {
    await s.endCard()
  } finally {
    content.endCard = prev
  }
})
