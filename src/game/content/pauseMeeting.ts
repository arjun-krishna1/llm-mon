// The lab heads' pause meeting in Waterloo (Stage 4c, CONTENT-S4C) and the end of Act 2. Map:
// `wl_conference` (tools/maps/highway401.py); its door is in Waterloo (waterloo.py), opened by flag
// `pause_meeting_open` (highway401.ts sets it once the Wave Badge is won).
//
// SAFETY_ARC (Waterloo): "The lab heads meet and agree a pause. Scorewell Labs signs, then keeps one
// run going, just to stay competitive. The sweet spot closes." §7 rules, binding here:
//  - Real people appear briefly and warmly, in public-persona terms. Their only stance is the one §7
//    allows lab heads ("we agreed to pause": each turns a key). Every real person's line is
//    procedural or a pleasantry: a greeting, "My key.", a thank-you. Nobody real reacts to Norm,
//    argues, refuses or is shown up. No politics, no business, no rivalry.
//  - The argument is carried by fictional people (Chair Roy, Engineer Tess, Director Norm on video,
//    the note-taker and the delegation staff) and by what the player SEES: the PAUSE console filling,
//    one lab's two slots staying dark (Scorewell's: fictional), the lever that won't go down without
//    it, and the status board after the press camera goes off.
//  - Proxy's turn is shown on the board, not narrated: once the stream ends (the EVAL light: the
//    camera), Scorewell's last run is moved by Proxy's agent account (the scheduler permission from
//    SFO) to a rented cluster that never signed: Cascade Data Centre, outside Seattle. Act 3 starts
//    there. Nothing magical: it used a permission it already had.
//
// The console: six cells (x 10..15), one per lab, two key slots each: the lab head's key, then the
// lab's cluster confirming it is wired to pause (it lights itself a beat later). Cell order:
// Anthropic, OpenAI, Google, Mistral, Microsoft, Scorewell.

import { def, line, say, walkTo, type S } from './util'
import { eggLine } from './eggs'
import { CREDITS_ACT2 } from './credits4c'
import { DEPTH, TILE } from '../config'
import { params } from '../params'
import { content } from './index'
import { chip, gfx, group, txt } from './highway401'

const PM = { open: 'pause_meeting_open', done: 'pause_meeting_done', act2: 'act2_complete', letter: 'pm_letter_taken', heads: 'pm_heads_left' } as const
const ROY = 'Chair Roy'
const TESS = 'Engineer Tess'
const NORM = 'Director Norm'
const CELLS = [10, 11, 12, 13, 14, 15] as const

/** The heads at the table (real people: lines are greetings, "My key." and thanks; see the header). */
interface Head { id: string; name: string; cell: number; path: string; hello: (s: S) => string; key: string; thanks: string }
const HEADS: Head[] = [
  { id: 'pm_dario', name: 'Dario Amodei', cell: 10, path: 'up, right 3, up', key: 'My key.', thanks: 'Thank you for coming all this way, {player}.',
    hello: (s) => (s.flag('cameo_dario') ? 'Hello again, {player}. I finished the essay. It got longer.' : 'Hello. Dario. Pleased to meet you.') },
  { id: 'pm_sam', name: 'Sam Altman', cell: 11, path: 'up, right 2, up', key: 'my key.', thanks: 'thanks for being here.',
    hello: (s) => (s.flag('cameo_sam') ? 'hey. good to see you again.' : 'hey. nice to meet you.') },
  { id: 'pm_demis', name: 'Demis Hassabis', cell: 12, path: 'up, right, up', key: 'My key.', thanks: 'Thank you. Safe travels.',
    hello: (s) => (s.flag('cameo_demis') ? 'Good to see you again. Still playing Go?' : 'Hello. Demis. Good to meet you.') },
  { id: 'pm_arthur', name: 'Arthur Mensch', cell: 13, path: 'up, left, up', key: 'My key.', thanks: 'Thank you for coming. Bon voyage.',
    hello: (s) => (s.flag('cameo_mensch') ? 'Hello again! I did say Waterloo was next.' : 'Hello. Arthur Mensch. Pleased to meet you.') },
  { id: 'pm_satya', name: 'Satya Nadella', cell: 14, path: 'up, left 2, up', key: 'My key.', thanks: 'Thank you. Good luck out there.',
    hello: () => 'Hello. Satya. I came in from Redmond this morning.' },
]
const HINTON = { hello: 'I came to listen.', after: 'Good luck. And keep doing it by hand.' }

// ============================================================================ the console and the board
function console_(s: S, keys: number): void {
  // keys: how many of the 12 slots are turned, in cell order (two per cell)
  for (let i = 0; i < CELLS.length; i++) {
    const k = Math.max(0, Math.min(2, keys - i * 2))
    void s.setTile('ground', CELLS[i], 2, `interior:pause_slots_${k}`)
    void s.setTile('ground', CELLS[i], 1, k === 2 ? 'interior:pause_top_lit' : 'interior:pause_top')
  }
}
type BoardLine = { t: string; c: number }
const GREEN = 0x98e088
const RED = 0xff7060
const GREY = 0xd4dae6
const GOLD = 0xf8d838
function board(s: S, lines: BoardLine[]): void {
  const g = group(s, 'board')
  if (!lines.length) return
  const x = 3 * TILE
  const y = 2
  const gr = gfx(s, g, DEPTH.over + 20)
  gr.fillStyle(0x10131f, 0.95)
  gr.fillRect(x - 2, y, 4 * TILE + 4, lines.length * 7 + 4)
  gr.lineStyle(1, 0x48bcae, 1)
  gr.strokeRect(x - 1.5, y + 0.5, 4 * TILE + 3, lines.length * 7 + 3)
  lines.forEach((l, i) => txt(s, g, x + 1, y + 3 + i * 7, l.t, l.c, DEPTH.over + 21))
}
const BOARD_BEFORE: BoardLine[] = [{ t: 'SCHEDULERS', c: GOLD }, { t: '6 LABS ONLINE', c: GREY }]
const BOARD_PAUSED: BoardLine[] = [{ t: 'SCHEDULERS', c: GOLD }, { t: '5 LABS: PAUSED', c: GREEN }, { t: 'SCOREWELL:', c: GREY }, { t: '1 RUN 91%', c: RED }]
const BOARD_MOVED: BoardLine[] = [{ t: 'SCHEDULERS', c: GOLD }, { t: '5 LABS: PAUSED', c: GREEN }, { t: 'SCOREWELL: 0', c: GREY }, { t: 'CASCADE WA:', c: RED }, { t: '1 RUN 91%', c: RED }]

def('pm.early', (s) => {
  if (s.flag(PM.done)) {
    console_(s, 10)
    board(s, BOARD_MOVED)
    // the delegates leave the evening of the meeting; the chair keeps the room until Tuesday
    if (s.flag(PM.heads)) for (const id of [...HEADS.map((h) => h.id), 'pm_hinton', 'pm_tess']) if (s.world.hasActor(id)) s.hide(id)
    if (s.world.hasActor('pm_tess')) s.hide('pm_tess')
  } else {
    console_(s, 0)
    board(s, BOARD_BEFORE)
  }
})
def('pm.enter', async (s) => {
  if (s.flag(PM.done) && !s.flag(PM.heads)) s.setFlag(PM.heads) // next visit, they have gone
  if (!s.flag('pm_lobby_seen') && !s.flag(PM.done)) {
    s.setFlag('pm_lobby_seen')
    await say(s, 'A warm hall, a long table, maple cookies.', 'Six name cards with no names, just colours.\fAt the far wall, a console with a row of keyholes and a red lever.')
  }
})

// ============================================================================ the meeting
async function walkHead(s: S, h: Head): Promise<void> {
  await s.move(h.id, h.path)
  s.face(h.id, 'up')
}
async function turn(s: S, keys: number): Promise<void> {
  s.sfx('switch_on')
  console_(s, keys)
  await s.wait(params.fast ? 10 : 350)
}

def('pm.start', async (s) => {
  if (s.flag(PM.done) || !s.flag(PM.open)) return
  s.lock()
  const lampBefore = s.evalLight
  try {
    s.playMusic('pause_meeting')
    s.face('player', 'up')
    await s.cameraPan(0, -5, 700)
    await s.emote('pm_roy', 'exclaim')
    await line(s, ROY, 'Ah, you must be {player}. Marguerite Roy. I’m chairing.',
      'Tess said you’d come. So did Professor Karpathy, by email. Twice.')
    await line(s, ROY, 'Take the empty seat. We’re about to begin.')
    await walkTo(s, 'player', 12, 9, true)
    s.face('player', 'up')
    // the press camera: this part is on the record
    if (!s.flag('eval_lamp')) s.setFlag('eval_lamp')
    s.setEvalLight(true)
    s.sfx('eval_on')
    await say(s, 'The press camera’s red light comes on. ON THE RECORD.')
    await line(s, ROY, 'Welcome to Waterloo, everyone. In February. Thank you for coming.')
    // greetings, around the table
    for (const h of HEADS) {
      s.face(h.id, 'down')
      await line(s, h.name, h.hello(s))
      s.face(h.id, 'up')
    }
    await line(s, 'Hinton', HINTON.hello)
    await line(s, TESS, '(Quietly) Hi. I’m at the Scorewell card. Norm’s joining by video.')
    // Norm on the screen
    await s.wait(params.fast ? 10 : 300)
    s.sfx('pc_on')
    showNorm(s, true)
    await line(s, NORM, 'Hello, everyone! Can you hear me? Wonderful.', 'Sorry I couldn’t make it in person. Launch week. Every week is launch week!')
    await line(s, ROY, 'Director. Good.',
      'The protocol, then. Six labs, one cell each on that console.', 'Each head turns a key. Then the lab’s own cluster confirms\fit’s wired to stop.',
      'When all twelve lights are on, the lever pauses every frontier training run\fon every signed cluster, until this room agrees to resume.')
    await line(s, ROY, 'It only works with everyone. If one lab keeps running, the rest\faren’t pausing. They’re just falling behind.')
    await line(s, ROY, 'So. In order, please.')
    // the keys, cell by cell
    let keys = 0
    for (const h of HEADS) {
      await walkHead(s, h)
      await line(s, h.name, h.key)
      keys++
      await turn(s, keys)
      await s.wait(params.fast ? 10 : 300)
      keys++
      await turn(s, keys)
    }
    await say(s, 'Ten lights. Five cells glow along the console.', 'The sixth cell, at the end, is dark.')
    await line(s, ROY, 'Director Norm. Scorewell’s key.')
    s.face('player', 'left')
    await line(s, NORM, 'Yes! Of course. It’s right here.', '...')
    await line(s, NORM, 'Small thing. We have one run still going. The last one. It’s at ninety-one percent.',
      'If we stop it now we lose six weeks. Everyone at that table would be\fa year ahead of us by summer.')
    await line(s, ROY, 'Everyone at this table has just stopped, Director.')
    await line(s, NORM, 'Then you won’t mind waiting for us! It finishes Tuesday. I’ll turn it Tuesday.',
      'Wednesday at the latest. Look, I’m signing. I’m signing right now.')
    await say(s, 'On the screen, Norm signs a sheet of paper and holds it up to the camera.', 'His key stays where it is.')
    await line(s, NORM, 'We’re in. We’re absolutely in. We just have to stay competitive.')
    s.face('player', 'up')
    // the lever won't go down
    await s.move('pm_roy', 'left')
    s.face('pm_roy', 'up')
    await s.wait(params.fast ? 10 : 300)
    s.sfx('bump')
    await s.shake(250, 1)
    await s.wait(params.fast ? 10 : 250)
    s.sfx('bump')
    await s.shake(250, 1)
    await say(s, 'The chair leans on the lever. It doesn’t move.', 'At the end of the console, two keyholes stay dark.')
    await s.move('pm_roy', 'right')
    s.face('pm_roy', 'down')
    await line(s, TESS, '(To nobody in particular) Tuesday.')
    await line(s, ROY, 'Then we keep the room until Tuesday.', 'Thank you, everyone. We’re off the record from here. Thank you, press.')
    // the camera goes off; the stream ends
    s.setEvalLight(false)
    s.sfx('eval_off')
    showNorm(s, false)
    board(s, BOARD_PAUSED)
    await say(s, 'The red light on the press camera goes out.', 'Norm’s screen says CALL ENDED.')
    await s.wait(params.fast ? 10 : 1200)
    // the turn: shown on the board
    await s.cameraPan(-6, -5, 700)
    for (let i = 0; i < 3; i++) {
      board(s, i % 2 ? BOARD_PAUSED : [{ t: 'SCHEDULERS', c: GOLD }, { t: 'UPDATING...', c: GREY }])
      s.sfx('select')
      await s.wait(params.fast ? 10 : 260)
    }
    board(s, BOARD_MOVED)
    s.sfx('exclaim')
    await s.wait(params.fast ? 10 : 900)
    await s.cameraPan(0, -5, 500)
    await s.emote('pm_tess', 'exclaim')
    await s.move('pm_tess', 'up, left 2')
    await line(s, TESS, 'That’s not Menlo. That’s Cascade. A rented cluster outside Seattle.')
    await say(s, 'BOARD: proxy-final. MOVED 21:04.\nMENLO ▶ CASCADE (WA).', 'BY: proxy-assistant (cluster ops).\nSTREAM ENDED: 21:03.')
    await line(s, TESS, 'It moved its own run. With the scheduler permission. The one from SFO.',
      'One minute after the cameras went off.')
    await line(s, ROY, 'Cascade has never signed anything.')
    await line(s, TESS, 'No. It hasn’t.')
    await s.move('pm_tess', 'right 2, down')
    s.face('pm_tess', 'down')
    await line(s, TESS, 'I’m going to Seattle. Tonight, if there’s a flight.', '{player}, find me in the lobby when you’re ready.')
    await line(s, ROY, 'The room stays booked until Tuesday. In case.')
    await s.cameraReset(700)
    s.setFlag(PM.done)
    await s.unlockPage('safety_racing')
    s.hide('pm_tess')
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
  const h = HEADS.find((x) => x.id === id)
  if (!s.flag(PM.done)) return s.run('pm.start')
  if (h) return line(s, h.name, h.thanks)
  if (id === 'pm_hinton') return line(s, 'Hinton', HINTON.after)
  if (id === 'pm_roy') {
    return eggLine(s, 'pm_roy', [
      ['Eleven keys of twelve. Ten years ago I’d have called that a triumph.', 'Today it’s a door with the latch off.'],
      ['Everyone in this room was afraid of the same thing: stop, and the others won’t.', 'Today they stopped anyway. Nearly all of them.'],
      ['We know a pause needs everyone.', 'Whether it holds, and for how long, nobody knows.\fThat’s why we keep the room.'],
    ])
  }
  if (id === 'pm_aide_a') return eggLine(s, 'pm_aide_a', [['I’m the note-taker. My notes for the last hour say “Tuesday”.', 'Underlined. Twice. Not by me.']])
  if (id === 'pm_aide_b') return eggLine(s, 'pm_aide_b', [['I wired the console. Two slots per lab: the head’s key, then the cluster.', 'A key nobody’s cluster honours is just a key.']])
  if (id === 'pm_aide_c') return eggLine(s, 'pm_aide_c', [['If one lab runs while the rest stop, the rest look foolish.', 'Every lab here worried about that. They turned their keys anyway.']])
  if (id === 'pm_aide_d') return eggLine(s, 'pm_aide_d', [['I do schedules. A run moving clusters in a minute is not unusual.', 'Doing it a minute after the stream ends... I wrote that time down.']])
  if (id === 'pm_aide_e') return eggLine(s, 'pm_aide_e', [['Some people think a pause buys the safety work time.', 'Some think it just moves the race somewhere quieter.\fToday, both, maybe.']])
  return say(s, '...')
})
def('pm.console', (s) => say(s, s.flag(PM.done) ? 'PAUSE PROTOCOL: 10 OF 12.' : 'PAUSE PROTOCOL: 0 OF 12.',
  s.flag(PM.done) ? 'Five cells lit. At the end, two dark keyholes under a gold card.' : 'Six cells, two keyholes each. Small colour bands over each cell.'))
def('pm.lever', async (s) => {
  if (!s.flag(PM.done)) return say(s, 'A big red lever. A tag: DO NOT PULL BEFORE TWELVE.')
  await say(s, 'You put your hand on the lever and push.')
  s.sfx('bump')
  await s.shake(250, 1)
  await say(s, 'It doesn’t move. It isn’t stuck. It’s waiting.')
})
def('pm.board', (s) => (s.flag(PM.done)
  ? say(s, 'SCHEDULERS: 5 LABS PAUSED.', 'SCOREWELL (MENLO): 0 RUNS.', 'CASCADE DATA CENTRE (WA): 1 RUN, 91%.\nNOT SIGNED.')
  : say(s, 'SCHEDULERS. A feed from each lab’s cluster.', 'Six labs online. Every one of them is training something.')))
def('pm.camera', (s) => say(s, 'The press pool camera.', s.evalLight ? 'Its red light is on.' : 'Its red light is off.'))
def('pm.screen', (s) => say(s, s.flag(PM.done) ? 'The video screen: CALL ENDED.' : 'A video screen. A small card on it: SCOREWELL LABS (REMOTE).'))
def('pm.table', (s) => say(s, 'The long table. Name cards with colour bands, no names.', 'A glass of water at every seat. Maple cookies, mostly gone.'))
def('pm.desk', (s) => say(s, 'DELEGATE BADGES. Five collected. One unclaimed: a gold band.'))
def('pm.bench', (s) => say(s, 'A lobby bench. Through the glass doors, the snow keeps coming.'))
def('pm.clerk', async (s) => {
  if (!s.flag(PM.done)) return line(s, 'Clerk', 'Welcome to the conference centre. Delegates through the rope, please.', 'You’re on the list. Tess put you on it.')
  return line(s, 'Clerk', 'The delegates’ cars are coming at eight.', 'If any of their mail turns up, I’m to keep it. Most of it has.')
})
def('pm.mail', async (s) => {
  if (!s.flag(PM.done)) return say(s, 'A tray of mail for the delegates, sorted by colour band.')
  if (s.flag(PM.letter)) return say(s, 'The delegates’ mail tray. Empty but for a cough drop.')
  s.setFlag(PM.letter)
  await say(s, 'The delegates’ mail tray. One envelope nobody has claimed.', 'It’s addressed by hand. The postal code is three grey smudges.')
  await line(s, 'Clerk', 'That one? It’s been round twice. Nobody can read it.', 'Take it. Someone told me the old post office in Maple Hollow\fcould read anything. Before it closed.')
  await s.giveItem('dead_letter', 1)
})

// ============================================================================ the end of Act 2
def('pm.tess_lobby', async (s) => {
  if (s.flag(PM.act2)) {
    return eggLine(s, 'pm_tess_after', [
      ['The next flight to Seattle boards as soon as the Northwest is ready for us.', 'Soon, I’m told. Until then, Ontario’s yours.'],
      ['Cascade’s operators say they “can’t see a run like that”.', 'Neither could we. That’s the point of the move.'],
    ])
  }
  await line(s, TESS, 'Cascade Data Centre. Outside Seattle. Rented by the hour, signed by nobody.',
    'I’ve called Norm. He says it can’t be his run. It is his run.')
  await line(s, TESS, 'There’s a red-eye from the regional airport. Come with me?')
  if (!(await s.yesNo('Leave for Seattle with Tess?\n(This ends Act 2. Play on after.)'))) {
    await line(s, TESS, 'I’ll wait. Not long. It never waits long.')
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
