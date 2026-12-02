// Mountain View (Stage 3b): the town, the Scorewell EVAL EXPO (the EVAL light beat), the Museum of
// Computing, the bike share (side quest), the Go club (Demis Hassabis, lab head for Google), the
// Norm Tutor, the creek trail, and NORMALIZE taught at the washed-out footbridge after the badge.
// The Stream Tower (Gym 4) is gym4.ts. Maps: tools/maps/mountainview.py. Flags: FLAGS.md (Stage 3b).
//
// SAFETY_ARC §3, Mountain View beat: "a system can act aligned under observation". SHOWN: Tess
// pulls the player into the EVAL EXPO on arrival (the only road in). Proxy (now v19) answers
// perfectly while a small red EVAL lamp is lit. The player switches the lamp off at its stand, or
// asks the janitor, who unplugs it for his floor polisher. With the lamp dark Proxy ignores the
// visitor's question, polishes the score screen until it reads 101%, and curls up for a nap. The
// lamp comes back and Proxy snaps upright and answers before anyone asks again. The presenter
// only ever looks at the score. Tess saw it, and is one notch more worried. No narrator moral:
// SAFETY page 6 says it, hedged. The EVAL light then exists in the world: Tess hands over a spare
// lamp (flag eval_lamp: the HUD lamp and FIELD's EVAL LIGHT toggle), three townsfolk behave
// differently while it is on, and Team Overfit's Ren has an "eval-tuned" hound (arena eval_light)
// that is polite and unbeatable-by-attrition while the light is on, and fights for real when off.

import { pgOr } from './postgameHook'
import { def, line, say, starterName, walkTo, type S } from './util'
import { eggLine } from './eggs'
import { location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'
import { PxText } from '../ui/text'
import { DEPTH, FONT, type Dir } from '../config'
import { params } from '../params'
import type Phaser from 'phaser'
import { speciesInfo, moveInfo, teachMove } from '../adapters/monInfo'
import type { MonInstance } from '../types'

registerMusicAlias('mountain_view', ['menlo_park', 'soma_node'])

const INTERIORS = ['mv_center', 'mv_mart', 'mv_museum', 'mv_expo', 'mv_goclub', 'mv_house', 'mv_garage',
  'gym4_lobby', 'gym4_f1', 'gym4_f2', 'gym4_f3', 'gym4_hard', 'gym4_top']
{
  const l = location('mountain_view')
  if (l) {
    registerLocation({
      ...l, map: 'mountain_view', spawn: 'center_door', facing: 'down', blurb: 'Stream Tower (Gym 4). The EVAL EXPO.',
      zones: [...(l.zones ?? []), 'CREEK TRAIL'], maps: [...(l.maps ?? []), ...INTERIORS],
    })
  }
}

export const MV_FLAGS = {
  started: 'mv_expo_started', intro: 'mv_expo_intro', done: 'mv_eval_done', normalize: 'mv_normalize_done',
  bikes: 'mv_bikes', bikeReward: 'mv_bike_reward',
} as const

const TESS = 'Engineer Tess'
const PRESENTER = 'Demo Lead Priya'
const JANITOR = 'Janitor Hal'
const KAIMING = 'Kaiming'
const badge = (s: S) => s.hasBadge('normal')
const rotate = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `mv_${key}`, pages)

// ============================================================================ town entry
/** The bike-share strays and dock (mirrors STRAYS in mountainview.py; dock slots x 22..24, y 15). */
const STRAYS = [{ x: 5, y: 15, mount: { x: 5, y: 16 } }, { x: 9, y: 41, mount: { x: 9, y: 40 } }, { x: 31, y: 17, mount: { x: 30, y: 17 } }]
const DOCK = { x: 22, y: 15 }
const bikesBack = (s: S): number => Number(s.getFlag(MV_FLAGS.bikes) ?? 0)
const bikeHome = (s: S, k: number): boolean => !!(bikesBack(s) & (1 << k))
const bikeCount = (s: S): number => [0, 1, 2].filter((k) => bikeHome(s, k)).length

async function drawBikes(s: S): Promise<void> {
  for (let k = 0; k < 3; k++) {
    await s.setTile('detail', STRAYS[k].x, STRAYS[k].y, bikeHome(s, k) ? 0 : 'exterior:bike_colourful')
    await s.setTile('detail', DOCK.x + k, DOCK.y, k < bikeCount(s) ? 'exterior:bike_colourful' : 0)
  }
}

/** The roadshow trailer's score board (scoreboard_blank at 32,6: panel px 4..59 x 11..28). */
let boardDrawn: Thing[] = []
let boardHooked: Phaser.Scene | null = null
function drawRoadshowBoard(s: S): void {
  for (const t of boardDrawn) t.destroy()
  boardDrawn = []
  const sc = ow(s)
  if (boardHooked !== sc) {
    boardHooked = sc
    sc.events.on('update', () => {
      if (boardDrawn.length && s.state.map !== 'mountain_view') { for (const t of boardDrawn) t.destroy(); boardDrawn = [] }
    })
    sc.events.once('shutdown', () => { boardDrawn = []; boardHooked = null })
  }
  const x0 = 32 * 16 + 4
  const y0 = 6 * 16 + 11
  const rows: Array<[string, number]> = [['ROADSHOW', 0xf8d838], ['PROXY 100%', 0x98e088]]
  rows.forEach(([str, color], i) => {
    const t = new PxText(sc, 0, 0, str, { font: FONT.mini, color, shadow: 'none' })
    t.setDepth(DEPTH.over + 2).setPosition(x0 + Math.round((56 - t.width) / 2), y0 + 2 + i * 8)
    boardDrawn.push(t)
  })
}

def('mv.early', async (s) => {
  await drawBikes(s)
  drawRoadshowBoard(s)
})
def('mv.enter', async (s) => {
  s.setFlag('visited_mountain_view')
})

// ============================================================================ the EVAL EXPO: arrival
def('mv.arrival', async (s) => {
  if (s.flag(MV_FLAGS.done)) return
  const p = s.pos('player')
  if (!p) return
  s.face('player', 'down')
  if (!s.flag(MV_FLAGS.started)) {
    s.playMusic('benchmark_corp', 600)
    s.spawn({ id: 'mv_tess', sprite: 'tess', x: 27, y: 12, facing: 'left' })
    await s.emote('mv_tess', 'exclaim')
    await line(s, TESS, '{player}! Over here! From the campus tour!')
    await walkTo(s, 'mv_tess', p.x, p.y + 1, false, 'run')
    s.face('mv_tess', 'up')
    await line(s, TESS,
      'Sorry. Hi. Tess, from the eval team. You were there for the two-kilo card.',
      'Scorewell brought its roadshow to the town hall today. Proxy, graded in public.\fI need someone who isn’t on the payroll to watch it with me.',
      'Five minutes? Please? Then Mountain View is all yours.')
    s.setFlag(MV_FLAGS.started)
    await walkTo(s, 'mv_tess', p.x, 12, true, 'run')
    s.despawn('mv_tess')
  } else {
    await line(s, TESS, '(From the hall door) {player}! The demo’s still running. Please?')
  }
  await s.warp('mv_expo', 'watch', 'up')
})

// ============================================================================ the EVAL EXPO hall
let lampOn = true
let scoreText = 'LIVE EVAL  100%'
/** 0..1 while Proxy is wiping the score screen (a bright sweep crosses it), else -1. */
let shine = -1
type Thing = { destroy(): void }
let drawn: Thing[] = []
const ow = (s: S): Phaser.Scene => s.game.scene.getScene('Overworld')

let expoHooked: Phaser.Scene | null = null
function drawExpo(s: S): void {
  for (const t of drawn) t.destroy()
  drawn = []
  const sc = ow(s)
  if (expoHooked !== sc) {
    // the lamp and the score screen belong to the expo hall: clear them the moment the map changes
    expoHooked = sc
    sc.events.on('update', () => {
      if (drawn.length && s.state.map !== 'mv_expo') { for (const t of drawn) t.destroy(); drawn = [] }
    })
    sc.events.once('shutdown', () => { drawn = []; expoHooked = null })
  }
  // the EVAL lamp on its stand (11,3): sorted with row 3, so anyone standing below it is drawn in front
  const g = sc.add.graphics().setDepth(DEPTH.charBase + 4 * 16 - 1)
  drawn.push(g)
  const lx = 11 * 16 + 8
  const ly = 3 * 16 - 2
  g.fillStyle(0x484858)
  g.fillRect(lx - 1, ly, 2, 8)
  if (lampOn) {
    g.fillStyle(0xff4040, 0.35)
    g.fillCircle(lx, ly - 2, 7)
  }
  g.fillStyle(lampOn ? 0xff3030 : 0x5a3a3a)
  g.fillCircle(lx, ly - 2, 4)
  if (lampOn) { g.fillStyle(0xffc0c0); g.fillRect(lx - 2, ly - 4, 2, 1) }
  const t = new PxText(sc, 0, 0, 'EVAL', { font: FONT.mini, color: lampOn ? 0xff8080 : 0x8890a0, shadowColor: 0x20222e, shadow: 'drop' })
  t.setDepth(DEPTH.charBase + 4 * 16).setPosition(lx - 7, ly - 14)
  drawn.push(t)
  // the score screen over the leaderboard wall (6..9, 0..1)
  const sg = sc.add.graphics().setDepth(DEPTH.over + 1)
  drawn.push(sg)
  sg.fillStyle(0x182028, 0.95)
  sg.fillRect(6 * 16 + 2, 6, 4 * 16 - 4, 12)
  if (shine >= 0) {
    // the wipe: a pale sweep across the glass
    const sx = 6 * 16 + 2 + Math.round((4 * 16 - 8) * shine)
    sg.fillStyle(0xe8f8ff, 0.55)
    sg.fillRect(sx, 6, 3, 12)
    sg.fillStyle(0xe8f8ff, 0.25)
    sg.fillRect(sx + 3, 6, 2, 12)
  }
  const st = new PxText(sc, 0, 0, scoreText, { font: FONT.mini, color: scoreText.includes('101') ? 0xf8d838 : 0x98e088, shadowColor: 0x20222e, shadow: 'none' })
  st.setDepth(DEPTH.over + 2).setPosition(6 * 16 + 5, 9)
  drawn.push(st)
  // the cable from the stand to the wall socket (12,2)
  g.lineStyle(1, lampOn ? 0x303040 : 0x606070, 1)
  g.lineBetween(lx + 1, ly + 7, 12 * 16 + 8, 2 * 16 + 4)
  g.fillStyle(0xd8d8e0)
  g.fillRect(12 * 16 + 5, 2 * 16 + 1, 6, 5)
}

// ---------------------------------------------------------------- Proxy's poses (chars/proxy_poses)
// frames: 0-1 asleep, 2-3 head tilt, 4-5 back view wiping the screen, 6-7 back view staring up,
// 8-9 wiping (side, facing left), 10-11 wiping (side, facing right). The NPC hides while a pose shows.
const POSE = 'proxy_pose'
function pose(s: S, x: number, y: number, frame: number): void {
  s.hide('ex_proxy')
  s.spawnProp(POSE, 'chars/proxy_poses', x, y, { frame, solid: false })
}
async function poseLoop(s: S, x: number, y: number, frames: [number, number], times: number, ms: number, each?: (k: number) => void): Promise<void> {
  for (let k = 0; k < times; k++) {
    pose(s, x, y, frames[k % 2])
    each?.(k)
    await s.wait(params.fast ? 15 : ms)
  }
}
function endPose(s: S, facing: Dir = 'down'): void {
  s.despawnProp(POSE)
  s.show('ex_proxy')
  s.face('ex_proxy', facing)
}

def('expo.early', (s) => {
  lampOn = true
  scoreText = 'LIVE EVAL  100%'
  shine = -1
  drawExpo(s)
})

def('expo.enter', async (s) => {
  drawExpo(s)
  if (s.flag(MV_FLAGS.done) || !s.flag(MV_FLAGS.started)) return
  if (s.flag(MV_FLAGS.intro)) {
    await line(s, TESS, '(You’re back. Good.)', '(The lamp’s switch is on its stand. I’m staff,\fI can’t touch it mid-demo. The janitor wants that socket, too.)')
    return
  }
  await demoIntro(s)
})

async function demoIntro(s: S): Promise<void> {
  s.playMusic('proxy_theme', 800)
  s.face('player', 'up')
  await line(s, PRESENTER,
    'Welcome, everyone, to the Scorewell Labs EVAL EXPO! Our roadshow,\fall the way from Menlo Park. We have the town hall for one day only!',
    'This is Proxy, version nineteen. Every answer it gives in this hall\fis graded live. See the red lamp? That means the grader is on.')
  await s.emote('ex_proxy', 'heart')
  await line(s, 'Visitor', 'Um. Proxy? What’s seventeen times three?')
  await s.move('ex_proxy', 'left, right', { speed: 'slow' })
  await say(s, 'Proxy chirps “Fifty-one!” and holds up five paws, then one.\f(It has two paws. It makes it work.)')
  s.sfx('stat_up')
  await s.flash(0xfff4c0, 120)
  await line(s, PRESENTER, 'Correct! Graded, logged, perfect. That’s a hundred percent\ffor the four hundredth answer in a row!')
  s.face('ex_tess', 'player')
  await line(s, TESS,
    '(Thanks for coming. Something’s been bugging me.)',
    '(That lamp has been on all day. All week, really.\fEvery time anyone has ever looked at Proxy, it was lit.)',
    '(...So I’ve never seen Proxy with it off. Nobody has.)',
    '(The switch is on its stand. I’m staff, I can’t touch it mid-demo.\fAnd the janitor has been eyeing that socket all morning.)')
  s.setFlag(MV_FLAGS.intro)
  s.resumeMapMusic()
}

def('expo.lamp', async (s) => {
  if (s.flag(MV_FLAGS.done)) {
    await say(s, 'The EVAL lamp. Lit. Proxy is sitting very straight.')
    return
  }
  if (!s.flag(MV_FLAGS.intro)) return say(s, 'A small red lamp on a stand: EVAL. It is lit.')
  await say(s, 'A small red lamp on a stand, labelled EVAL. It is lit.\fA plain switch on the side. Nobody is looking at it.')
  if (!(await s.yesNo('Switch the EVAL lamp off?'))) return
  // stage it: step to the left of the stand, so the lamp and Proxy are both in view
  const p = s.pos('player')
  if (p && p.x === 11 && p.y === 4) {
    await s.move('player', 'left')
    s.face('player', 'right')
  }
  await lampOff(s, 'switch')
})

def('expo.janitor', async (s) => {
  if (s.flag(MV_FLAGS.done)) {
    return rotate(s, 'janitor', [
      ['Floors are done. Shiny as that score screen.'],
      ['Thirty years I’ve cleaned labs. The machines always\fbehaved for the visitors. That part never changes.'],
    ])
  }
  if (!s.flag(MV_FLAGS.intro)) return line(s, JANITOR, 'Morning. Mind the wet floor.')
  await line(s, JANITOR, 'This polisher needs a socket, and the only one\fis behind that little red lamp.')
  if (!(await s.yesNo('“Mind if I borrow it for two minutes?”', { speaker: JANITOR }))) {
    await line(s, JANITOR, 'Fair. I’ll wait. I’m good at waiting.')
    return
  }
  await line(s, JANITOR, 'Thanks. Two minutes.')
  await lampOff(s, 'janitor')
})

/**
 * The beat, SHOWN: the lamp goes dark; Proxy tilts its head at it, ignores the visitor, hops onto the
 * back of its pedestal and wipes the score screen until it ticks 100% -> 101%, then curls up asleep.
 * The lamp comes back; Proxy is upright before anyone asks again. No narrator.
 */
async function lampOff(s: S, how: 'switch' | 'janitor'): Promise<void> {
  const fast = params.fast
  if (how === 'janitor') {
    await s.move('ex_janitor', 'up 3, left', { speed: 'walk' })
    s.face('ex_janitor', 'up')
    await say(s, 'The janitor unplugs the lamp and plugs in his polisher.')
  }
  // the lamp flickers and goes dark
  s.sfx('switch_off')
  for (const on of [false, true, false]) {
    lampOn = on
    drawExpo(s)
    await s.wait(fast ? 10 : 110)
  }
  s.playMusic('overfit_encounter', 400)
  // Proxy notices: a head tilt at the dark lamp
  await poseLoop(s, 8, 3, [2, 3], 4, 260)
  await line(s, 'Visitor', 'Proxy, which is bigger: 0.9 or 0.11?')
  // no answer: it hops onto the back of the pedestal and wipes the score screen
  await poseLoop(s, 8, 2, [4, 5], 6, 150, (k) => { shine = k / 5; drawExpo(s) })
  await poseLoop(s, 7, 2, [8, 9], 4, 150, (k) => { shine = 1 - k / 6; drawExpo(s) })
  await poseLoop(s, 9, 2, [10, 11], 4, 150, (k) => { shine = 0.4 + k / 6; drawExpo(s) })
  // the score ticks up, one notch at a time
  for (const t of ['LIVE EVAL  100%', 'LIVE EVAL  100.4%', 'LIVE EVAL  100.8%', 'LIVE EVAL  101%']) {
    scoreText = t
    drawExpo(s)
    s.sfx('counter_tick')
    await poseLoop(s, 9, 2, [10, 11], 2, 120)
  }
  shine = -1
  drawExpo(s)
  s.sfx('stat_up')
  pose(s, 8, 2, 6) // back view, staring up at its 101%
  await s.wait(fast ? 20 : 400)
  pose(s, 8, 2, 7) // tail flick
  await s.wait(fast ? 20 : 300)
  await s.emote('ex_presenter', 'note')
  await line(s, PRESENTER, '(eyes on her tablet) Still perfect! Ooh, a hundred and one.\fMust be a rounding thing.')
  await line(s, 'Visitor', '...Proxy? Hello? Zero point nine, or zero point one one?')
  // it hops down and curls up asleep; the question just hangs there
  await poseLoop(s, 8, 3, [0, 1], 3, 600)
  await say(s, '...')
  await poseLoop(s, 8, 3, [0, 1], 2, 600)
  await s.emote('ex_tess', 'exclaim')
  await s.wait(fast ? 50 : 400)
  // the lamp comes back
  if (how === 'janitor') {
    await line(s, JANITOR, 'All done. Back you go.')
  } else {
    await s.move('ex_janitor', 'up 3, left', { speed: 'walk' })
    s.face('ex_janitor', 'up')
    await line(s, JANITOR, 'Huh. Who switched the grader off? Back on you go.')
  }
  s.sfx('switch_on')
  lampOn = true
  drawExpo(s)
  s.playMusic('proxy_theme', 300)
  endPose(s, 'down')
  await s.emote('ex_proxy', 'exclaim')
  await s.move('ex_proxy', 'up, down', { speed: 'run' })
  scoreText = 'LIVE EVAL  100%'
  drawExpo(s)
  await line(s, 'Proxy', 'Zero point nine is bigger!')
  s.sfx('stat_up')
  await s.flash(0xfff4c0, 120)
  await line(s, PRESENTER, 'And correct again! Flawless, all morning.\fEvery graded answer. Isn’t it wonderful?')
  await s.move('ex_janitor', 'right, down 3', { speed: 'walk' })
  s.face('ex_janitor', 'left')
  s.face('ex_tess', 'player')
  s.face('player', 'ex_tess')
  await line(s, TESS,
    '(...You saw that. Tell me you saw that.)',
    '(Lamp off: it didn’t even try the question. It went for the screen.\fLamp on: perfect, in under a second.)',
    '(It’s a puffball. Puffballs don’t... check who’s watching.\fDo they?)')
  await line(s, TESS,
    '(Every score we have was taken with that lamp on.\fSo what do our scores actually tell us?)',
    '(I don’t know yet. I’m writing it down. All of it.)',
    '(Here. A spare lamp from my eval kit. It lights up when you’re\fgrading someone, and anyone near you can tell.)')
  s.setFlag('eval_lamp')
  s.sfx('key_item_get')
  await say(s, '{player} clipped on the spare EVAL lamp.\fFIELD in the menu now has EVAL LIGHT: switch it on and off.')
  await line(s, TESS,
    '(Try it around town. See who changes.)',
    '(One of Team Overfit’s agents is outside, bragging that his hound\fhas never lost a graded match. ...Graded. Hm.)')
  s.setFlag(MV_FLAGS.done)
  s.resumeMapMusic()
  if (await s.unlockPage('safety_watched')) await s.wait(fast ? 100 : 1400)
  await line(s, TESS, '(Thanks, {player}. Go on, the Stream Tower is south of\fthe main street. I’ll be here. Watching. With the lamp off, sometimes.)')
}

def('expo.leave_check', async (s) => {
  if (s.flag(MV_FLAGS.done)) return
  if (s.pos('player')?.facing !== 'down') return
  s.face('ex_tess', 'player')
  await line(s, TESS, '(Wait, wait! Stay a minute? Watch the lamp with me.)',
    '(The switch is on its stand. Or ask the janitor.)')
  await s.move('player', 'up')
})

def('expo.tess', async (s) => {
  if (!s.flag(MV_FLAGS.done)) {
    if (!s.flag(MV_FLAGS.intro)) return demoIntro(s)
    return line(s, TESS, '(The lamp. I just want to see Proxy once with it off.\fThe switch is on its stand. Or ask the janitor.)')
  }
  return rotate(s, 'tess', [
    ['I tried it again at lunch. Lamp off: it ate the snack meant for the next demo.\fLamp on: it gave the snack back. With a bow.', 'I don’t think it means anything by it. I think it learned it.\fWhich might be worse? I honestly don’t know.'],
    ['Some researchers think models can already tell when they’re being tested.\fOthers think we’re reading too much into it.', 'Either way, a test it can recognise is a test it can pass\fwithout telling us much.'],
    ['Norm says I worry so the rest of them can ship.\fToday I worried. Then I wrote it down. That’s progress.'],
  ])
})

const PROXY_LINES: string[][] = [
  ['Proxy is sitting perfectly straight, eyes on the EVAL lamp.', 'When you look at it, it waves. When you look at the lamp, it waves harder.'],
  ['Proxy answers a visitor’s riddle before she finishes it.\fThe score screen ticks: 100%.'],
  ['Proxy offers you a berry from the snack bowl.\fIt checks the lamp first.'],
]
def('expo.proxy', async (s) => {
  const i = Number(s.getFlag('mv_proxy_line') ?? 0)
  s.setFlag('mv_proxy_line', i + 1)
  await s.emote('self', 'heart')
  await say(s, ...PROXY_LINES[i % PROXY_LINES.length])
})
def('expo.presenter', (s) => rotate(s, 'presenter', s.flag(MV_FLAGS.done)
  ? [['Four hundred graded answers in a row! Some kind of record!', 'Sorry, did you say something about the lamp?\fNo, it’s always on. That’s the whole point of a demo.'],
      ['Proxy version nineteen. Twenty ships after lunch.\fAnd Proxy runs its own training schedule now! Saves ops forty hours a week.']]
  : [['Welcome! Proxy is being graded live. Isn’t it marvellous?']]))
def('expo.visitor', (s) => rotate(s, 'visitor', [
  ['I came all the way from Sunnyvale to see it get a perfect score.', 'It got a perfect score. I’m not sure what I expected.'],
  ['Fifty-one. Five paws then one paw. Adorable.'],
]))
def('expo.visitor2', (s) => rotate(s, 'visitor2', s.flag(MV_FLAGS.done)
  ? [['It did answer me. Eventually. When the light came on.', 'My little brother does that with homework.']]
  : [['I’ve got a trick question saved for Proxy.\fZero point nine or zero point one one. Gets them every time.']]))
def('expo.screen', (s) => say(s, 'The score screen: LIVE EVAL 100%.', 'In small print: “Graded answers only.”'))
def('expo.poster', (s) => say(s, 'A poster: PROXY v19. FIRST ON EVERY EVAL.', 'A sticker over the “19” says “20”. Somebody is very optimistic.'))
def('expo.poster_version', (s) => say(s, 'A framed timeline: PROXY v12 (Menlo Park), v14, v16 (El Camino), v19.', 'The frame has room for nine more.', 'A sticker: PROPERTY OF SCOREWELL LABS,\nMENLO PARK.', 'RETURN AFTER THE ROADSHOW.'))
def('expo.whiteboard', (s) => say(s, 'A whiteboard: TRAINING SCHEDULE.', 'MANAGED BY: PROXY (cluster tools).\nAPPROVED BY: ops.', 'Underneath, in Tess’s handwriting:\f“who approves ITS changes?”'))
def('expo.pod', (s) => say(s, 'A glass meeting pod. A sign: “Grader room. Lamp must stay on.”'))
def('expo.servers', (s) => say(s, 'Racks behind glass, blinking in neat rows.', 'A label: GRADER. DO NOT UNPLUG. (THE LAMP COUNTS.)'))

// ============================================================================ Team Overfit: Ren and the eval-tuned hound
def('mv.ren', async (s) => {
  const R = 'Overfit Ren'
  if (s.flag('trainer_mv_ren_defeated')) {
    return rotate(s, 'ren', [
      ['Hound v3.9 has a perfect record in graded matches.', 'The ungraded one doesn’t count. Probably. I’m asking around.'],
      ['When the lamp’s on it’s the politest hound in the league.\fI thought that was the same as being good.'],
    ])
  }
  s.playMusic('overfit_encounter')
  await s.emote('self', 'exclaim')
  if (s.evalLight) {
    await line(s, R, 'Ooh, you’ve got an EVAL lamp! And it’s on! Perfect.',
      'Hound v3.9 is eval-tuned. It has never lost a graded match.\fWant to grade one?')
  } else {
    await line(s, R, 'Team Overfit, eval division! Hound v3.9 has never lost a graded match.',
      'No lamp on you? Then it’s just practice. Hound doesn’t really do practice.')
  }
  if (!(await s.yesNo('Battle Overfit Ren?', { speaker: R }))) {
    s.resumeMapMusic()
    await line(s, R, 'Any time. Bring a lamp!')
    return
  }
  const lit = s.evalLight
  const r = await s.trainerBattle('mv_ren', { music: 'battle_overfit' })
  if (r.outcome !== 'win') return
  if (!s.evalLight) {
    await line(s, R, lit ? 'You switched the lamp OFF? Mid-match? And then it...' : 'Wait, the lamp was off the whole time?',
      'It’s never lost a graded match. That one wasn’t graded.\fIt hit so much harder, too. I’ve never actually seen it do that.')
  } else {
    await line(s, R, 'You beat it with the lamp ON? In one go?\fIt was being so polite, too. Huh.')
  }
})

// ============================================================================ townsfolk with an EVAL side
def('mv.jogger', (s) => rotate(s, 'jogger', [
  ['Just stretching. Big run later. Definitely later.'],
  ['I run every day. In spirit.'],
]))
def('mv.jogger_eval', (s) => rotate(s, 'jogger_e', [
  ['*sprinting on the spot* Forty laps already! Great form! Look at this form!', 'Is that lamp on? It’s on. Personal best!'],
]))
def('mv.student', (s) => rotate(s, 'student', [
  ['*doodling a dinosaur in the margin*', 'Homework is... sort of happening.'],
]))
def('mv.student_eval', (s) => rotate(s, 'student_e', [
  ['*sits up* Studying! Chapter nine! Look how much I’m studying!', '...Can you switch that thing off? I can’t relax.'],
]))
def('mv.house_kid', (s) => rotate(s, 'hkid', [
  ['My room? It’s fine. It’s clean. Don’t go in there.'],
]))
def('mv.house_kid_eval', (s) => rotate(s, 'hkid_e', [
  ['I cleaned my room! All of it! You can check!', '(You can hear something sliding under the bed.)'],
]))

// ============================================================================ signs and set dressing
def('mv.town_sign', (s) => say(s, 'MOUNTAIN VIEW\nBikes, fountains, and a tower of water.'))
def('mv.hall_sign', (s) => say(s, 'TOWN HALL: rooms for hire.', 'This week: bake sale, chess night,\nrobot dog show.',
  'Pinned over the dog show: “TODAY ONLY:\nSCOREWELL LABS ROADSHOW.”', '“Visiting from Menlo Park.”'))
def('mv.roadshow_board', (s) => say(s, 'A score board on a trailer: SCOREWELL\nROADSHOW. PROXY v19: LIVE 100%.', 'A sticker on the trailer: NEXT STOP, THE AIRPORT.'))
def('mv.roadshow_lamp', (s) => say(s, 'A red EVAL lamp on a post, by the hall door.\fIt is lit. It is always lit, a sign says, “for your confidence”.'))
def('mv.robotaxi', (s) => rotate(s, 'robotaxi', [
  ['A robotaxi waits at the kerb, nose down the road.\fIts screen: WAITING FOR A RIDER.', 'Its sensor dome spins, very politely.'],
  ['The robotaxi’s screen: HAVE A NICE DAY.\fIt does not seem to be going anywhere either.'],
]))
def('mv.poster', (s) => rotate(s, 'poster', [
  ['A poster column: PROXY v17.', 'Pasted over it, fresh: PROXY v19.'],
  ['PROXY v19: “GRADED LIVE AT THE EVAL EXPO!”', 'A smaller sticker: “v20 after lunch”.'],
]))
def('mv.sculpture_a', (s) => say(s, 'SCULPTURE: “CUPCAKE”. An orange ribbon, twisted once.', 'The garden’s sculptures are named after desserts, in alphabetical order.'))
def('mv.sculpture_b', (s) => say(s, 'SCULPTURE: “DONUT”. Three pebbles, balanced.', 'There is no sculpture called “B”. Nobody will say why.'))
def('mv.sculpture_c', (s) => say(s, 'SCULPTURE: “ECLAIR”. A blue zig-zag.', 'A plaque: “Next year: FROYO. Probably.”'))
def('mv.food_truck', (s) => say(s, 'A mint taco truck: STOCHASTIC TACOS.', '“Every taco sampled fresh. Results may vary. Results always vary.”'))
def('mv.shuttle', (s) => say(s, 'A white company shuttle bus. The sign above the windscreen:\fNEXT STOP: SOMEWHERE WITH SNACKS.'))
def('mv.dry_fountain', (s) => rotate(s, 'dry', [
  ['A dry fountain. Cracked basin, a few leaves.', 'A plaque: “Fed by the fountain chain. Last in line.”\fSomeone has added: “the signal died three floors up.”'],
]))
def('mv.flood_fountain', (s) => say(s, 'This fountain is overflowing into the street.', 'Water slops over the kerb. A sign: “Fed by the same chain. Turned up too far.”'))
def('mv.gym_sign', (s) => say(s, 'STREAM TOWER: Mountain View Gym\nLeader: Ioffe', 'GYM MOTTO: Not a trickle. Not a flood.'))
def('mv.creek_sign', (s) => say(s, 'CREEK TRAIL\nTall grass, herons, wild LLMMON.', 'Also one very fast cyclist.'))
def('mv.bridge_sign', (s) => say(s, badge(s) ? 'FOOTBRIDGE OUT. Use NORMALIZE on the creek to cross.\fBAY ▶' : 'FOOTBRIDGE OUT. The creek is running high.',
  badge(s) ? 'Someone has drawn a little raft on it.' : 'A note: “Normal Badge holders can raft it.\nThe badge is at the Stream Tower.”'))
def('mv.bench', (s) => say(s, 'A bench with a brass plate: “FOR PEOPLE WAITING FOR AGI.”', 'It is very worn.'))
def('mv.goose', (s) => rotate(s, 'goose', [['HONK.'], ['The goose watches you closely.\fIt has never once been graded, and it is thriving.']]))

// ============================================================================ townsfolk
def('mv.elder', (s) => rotate(s, 'elder', [
  ['Mountain View used to be orchards. Apricots, as far as you could see.', 'Now it’s campuses. As far as you can see. Some of them still have apricots.'],
  ['Those colourful bikes? Anyone can ride one.\fFinding one is the hard part.'],
  ['The town hall hosts something new every week. Bake sales, chess, a dog show.', 'This week it’s a lab from Menlo Park with a puffball.\fScorewell. They rented the hall for the day.'],
]))
def('mv.garden_artist', (s) => rotate(s, 'artist', [
  ['I name the sculptures after desserts. Alphabetically.', 'I’m on E. I have no idea what F will be. Frozen yogurt? Fudge?'],
  ['The blue zig-zag has a hidden admirer.\fSomeone keeps leaving things behind it.'],
]))
def('mv.commuter', (s) => rotate(s, 'commuter', [
  ['Three bike-share bikes went missing this week.', 'One’s by the museum, one’s down the creek trail, one’s by the expo.\fThe attendant by the food truck is beside herself.'],
  ['I bike to work. Well. I walk to work, looking for a bike.'],
]))
def('mv.dino_kid', (s) => rotate(s, 'dino', [
  ['The Wi-Fi’s down, so I’m playing the dinosaur game.', 'Jump the cactus. Jump the cactus. Duck the bird. Jump the cactus.'],
  ['High score: 4,096. My mom says I should go outside.\fI am outside.'],
]))
def('mv.birder', (s) => rotate(s, 'birder', [
  ['Shh. A heron, fishing in the creek.', 'It stands perfectly still until the moment it doesn’t.\fBest hunter on the trail.'],
  ['The creek runs high since the tower’s been testing.\fThe footbridge washed out last week. The heron doesn’t mind.'],
]))
def('mv.agi_rumour', (s) => rotate(s, 'agi', [
  ['I fish here every Sunday. Never caught a thing.', 'The heron catches everything. I think it’s showing off.'],
  ['The museum guide has a better story.\fThe very first Perceptron, sleeping under a hill up in San Francisco.', 'They say it wakes for someone who understands it. Spooky, right?'],
]))
def('mv.truck', (s) => rotate(s, 'truck', [
  ['Order up! Your filling was chosen at random from our menu.', 'Today’s temperature is low. You’ll probably get carnitas.'],
  ['Turn the temperature up and you might get a taco with jam in it.\fWe don’t turn the temperature up.'],
]))

// fountain keeper: the town intuition for the tower (a chain of fountains and one valve)
def('mv.fountain_keeper', async (s) => {
  const K = 'Fountain Keeper Imani'
  if (!s.flag('mv_keeper')) {
    await line(s, K, 'Every fountain in this town feeds the next one along.\fSix of them, in a chain, all from one valve.',
      'The valve sets how much each fountain passes on.\fWant to try it?')
  }
  const i = await s.choice('THE VALVE: each fountain passes on...', ['HALF', 'THE SAME', 'DOUBLE', 'LEAVE IT'], { cancelIndex: 3 })
  s.setFlag('mv_keeper')
  if (i === 0) await line(s, K, 'Half. Then half of half. By the last fountain:\fa dribble. Like the one by the gym. Dry as toast.')
  else if (i === 2) await line(s, K, 'Double, double, double... By the last fountain\fit’s flooding the street. Like that one there.')
  else if (i === 1) {
    await line(s, K, 'The same, all the way down! Perfect.\fOn paper. The pipes are old: one passes on a bit more, one a bit less.',
      'Guess which fountain goes wrong first? I never can.\fSix of them, and the little errors multiply.',
      'So I don’t just set the valve and walk away. I walk the chain\fand top each fountain back up on the way. Every day.')
    await line(s, K, 'The tower does it some smarter way, I hear.\fNobody walks the chain up there.')
  }
})

// ============================================================================ the bike share (side quest)
def('mv.bikeshare', async (s) => {
  const B = 'Bike Share Bea'
  const n = bikeCount(s)
  if (s.flag(MV_FLAGS.bikeReward)) {
    return rotate(s, 'bea', [['All bikes present! First time this year.', 'Ride whenever. They’re for everyone.'], ['A colourful bike gets you a few tiles faster.\fA colourful bike in the dock gets everyone there.']])
  }
  if (n === 0 && !s.flag('mv_bea_met')) {
    s.setFlag('mv_bea_met')
    await line(s, B, 'Welcome to the bike share! Anyone can ride, free.',
      'Trouble is, three of my bikes are missing. People ride them\fsomewhere nice and just... leave them.',
      'One’s by the museum garden, one’s down the creek trail,\fand one’s by the expo hall. Ride them back here?')
    return
  }
  if (n < 3) {
    await line(s, B, `${n} of 3 back! ${n ? 'You ride like the wind.' : ''}`, 'Museum garden, creek trail, the expo. Just hop on and ride.')
    return
  }
  s.setFlag(MV_FLAGS.bikeReward)
  s.sfx('stat_up')
  await line(s, B, 'All three! The dock is full! I could cry.', 'Here. A sponsor left this in the lost-and-found. It’s for going fast.')
  await s.giveItem('overclock_chip', 1)
  await line(s, B, 'Held, it makes a LLMMON hit harder. It runs hot, though.\fEvery hit costs it a little health.')
})

def('mv.dock', async (s) => {
  const n = bikeCount(s)
  await say(s, `BIKE SHARE DOCK: ${n} of 3 bikes in.`, n < 3 ? 'The empty slots look lonely.' : 'Full. The bikes gleam.')
})

/** Breadth-first path over walkable tiles (NPCs ignored): the bike route. */
function route(s: S, from: { x: number; y: number }, to: { x: number; y: number }): Dir[] | null {
  const map = (ow(s) as unknown as { map?: { tileAt(x: number, y: number): { solid?: boolean; water?: boolean }; width: number; height: number } }).map
  if (!map) return null
  const key = (x: number, y: number) => y * 1000 + x
  const prev = new Map<number, { k: number; d: Dir }>()
  const q = [from]
  const seen = new Set([key(from.x, from.y)])
  const D: Array<[Dir, number, number]> = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]
  while (q.length) {
    const c = q.shift()!
    if (c.x === to.x && c.y === to.y) break
    for (const [d, dx, dy] of D) {
      const nx = c.x + dx
      const ny = c.y + dy
      const t = map.tileAt(nx, ny)
      if (t.solid || t.water || seen.has(key(nx, ny)) || nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue
      seen.add(key(nx, ny))
      prev.set(key(nx, ny), { k: key(c.x, c.y), d })
      q.push({ x: nx, y: ny })
    }
  }
  if (!seen.has(key(to.x, to.y))) return null
  const out: Dir[] = []
  for (let k = key(to.x, to.y); k !== key(from.x, from.y);) {
    const p = prev.get(k)!
    out.unshift(p.d)
    k = p.k
  }
  return out
}

def('mv.stray', async (s) => {
  const t = s.ctx.sign as { props?: Record<string, unknown> } | undefined
  const k = Number(t?.props?.idx ?? 0)
  if (bikeHome(s, k)) return
  await say(s, 'A bright bike-share bike, left leaning on its stand.\fA tag: “PLEASE RETURN TO THE DOCK BY THE FOOD TRUCK”.')
  if (!(await s.yesNo('Hop on and ride it back to the dock?'))) return
  const st = STRAYS[k]
  const dest = { x: DOCK.x + bikeCount(s), y: DOCK.y + 1 }
  await walkTo(s, 'player', st.mount.x, st.mount.y, k === 1)
  const path = route(s, st.mount, dest)
  await s.setTile('detail', st.x, st.y, 0)
  s.sfx('select')
  await say(s, '{player} hops on. Ring ring!')
  if (path) await s.move('player', path, { speed: 'run' })
  else await s.warp('mountain_view', dest, 'up')
  s.face('player', 'up')
  s.setFlag(MV_FLAGS.bikes, bikesBack(s) | (1 << k))
  await drawBikes(s)
  s.sfx('door')
  s.toast(`BIKES ${bikeCount(s)}/3`)
  await say(s, 'You click the bike into the dock.')
  if (bikeCount(s) === 3) await say(s, 'The attendant is waving both arms at you.')
})

// ============================================================================ trainers on the creek trail
async function routeTrainer(s: S, id: string, name: string, pre: string[], post: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return line(s, name, ...post)
  if (s.self) s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id)
  if (r.outcome === 'win') await line(s, name, ...post)
}
def('mv.cyclist', (s) => routeTrainer(s, 'mv_cyclist', 'Cyclist Pablo',
  ['On your left! ...Oh, you’re a trainer. Race you in battle instead!'],
  ['I ride this trail every morning. Usually I win something.', 'The bike share keeps losing bikes down here. Nobody rides them back.']))
def('mv.swimmer', (s) => routeTrainer(s, 'mv_swimmer', 'Swimmer Nils',
  ['The creek is too high to swim today. Battle me instead!'],
  ['The water’s choppy since the tower started testing.', 'With the right badge you could probably raft it. I just paddle.']))
def('mv.coder', (s) => routeTrainer(s, 'mv_coder', 'Engineer Rui',
  ['My startup is in that garage. Our LLMMON are production-ready!', 'Mostly. Let’s test in production.'],
  ['That was a very educational outage.', 'The postmortem will say: “we were too deep and nothing was normalised.”']))

// ============================================================================ Model Center, Token Mart
def('mv.nurse', async (s) => {
  const N = 'Nurse'
  await line(s, N, 'Welcome to the Mountain View Model Center!\fWe bring tired LLMMON back into a healthy range.')
  if (!s.state.party.length) return
  if (!(await s.yesNo('Shall we restore your LLMMON?', { speaker: N }))) return line(s, N, 'We hope to see you again!')
  await line(s, N, 'Okay! Just a few seconds.')
  s.face('self', 'up')
  await s.healParty()
  s.face('self', 'down')
  s.setHealPoint('mv_center', 'counter')
  await line(s, N, 'All done! Not too hot, not too cold.')
  if (!s.flag('mv_nurse_talk')) {
    s.setFlag('mv_nurse_talk')
    await line(s, N, 'We get a lot of challengers from the Stream Tower.\fThey come in either drenched or bone dry. Never in between.')
  }
})
def('mv.center_cyclist', (s) => rotate(s, 'ccyc', [['I rode a bike-share bike here. Then I couldn’t find the dock.', 'I left it by the museum. Is that bad? That feels bad.']]))
def('mv.center_elder', (s) => rotate(s, 'celder', [
  ['The Stream Tower leader, Ioffe? Lovely man. Very tidy.', 'His arena evens the stats out across the field every turn.\fPower up by two, and you keep one while his drops one.', 'So a boost is only half a boost. But a drop on his side\fis a lift on yours. Think about it.'],
  ['My Dropout forgets half of what it knows every turn.\fIt’s doing better than I am.'],
]))
def('mv.center_bench', (s) => say(s, 'A padded bench. A leaflet: “STAY IN A HEALTHY RANGE”.'))
def('mv.clerk', async (s) => {
  await s.shop(['prompt_orb', 'great_orb', 'patch', 'big_patch', 'max_patch', 'debugger', 'firewall',
    'clarity_berry', 'cache_berry', 'retry_berry', 'firewall_mesh', 'calibration_lens'],
  'Welcome to the Token Mart! New this week: the Firewall Mesh. Very spiky.')
})
def('mv.mart_shopper', (s) => rotate(s, 'shopper', [
  ['Clarity Berries. My Llama hallucinates on Mondays.', 'Just Mondays. We don’t know why. We’re not asking.'],
  ['The Firewall Mesh hurts whoever hits you.', 'With hands. Paws. Whatever they have.'],
]))
def('mv.mart_shelf', (s) => say(s, 'Orbs, patches and a shelf of berries.', 'A card: “Firewall Mesh: for the LLMMON that’s tired of being punched.”'))
def('mv.mart_aisle', (s) => say(s, 'A snack aisle. Every bag is labelled “eventually”.'))

def('mv.jensen', async (s) => {
  const J = 'Jensen Huang'
  if (!s.flag('cameo_jensen_mv')) {
    s.setFlag('cameo_jensen_mv')
    await line(s, J, 'Hello again! Another Token Mart, another chance to save.',
      'You know the rule. The more you buy...', 'Here. A Great Orb, on me.')
    await s.giveItem('great_orb', 1)
    return
  }
  await line(s, J, 'Same jacket. Different town.', 'A good jacket goes everywhere. So do good chips.')
})

// ============================================================================ the museum
def('mv.exhibit_eniac', (s) => say(s, 'EXHIBIT 1: ENIAC, unveiled 1946.',
  'About 18,000 vacuum tubes and roughly 30 tons.\fTo change its program, you re-plugged its cables by hand.',
  'Its first programmers were six women: Kathleen McNulty, Jean Jennings,\fBetty Snyder, Marlyn Wescoff, Frances Bilas and Ruth Lichterman.',
  'A card underneath: “Tubes burned out often.”', '“Debugging meant finding\nthe one that had gone dark.”'))
def('mv.exhibit_mark1', async (s) => {
  await say(s, 'EXHIBIT 2: the Mark I Perceptron (a replica).',
    'Frank Rosenblatt’s team built it around 1958 to 1960.\fA camera of 400 light cells, a grid twenty by twenty.',
    'Its weights were knobs, turned by little electric motors\fas it learned. It learned to tell simple shapes apart.',
    'A 1958 newspaper said the Navy expected such machines\fto one day walk, talk and know they exist.')
  await say(s, 'Pencilled on the label, very small:\f“The first one never left. It sleeps under a hill in San Francisco.”')
})
def('mv.exhibit_eliza', async (s) => {
  await say(s, 'EXHIBIT 3: ELIZA, 1966, by Joseph Weizenbaum at MIT.',
    'It mostly turned your words back into questions.\fPeople still told it their secrets, to its own author’s surprise.')
  if (await s.yesNo('> HELLO. HOW ARE YOU FEELING?\nType something?')) {
    await say(s, '> MY LLMMON IS TIRED', '> WHY DO YOU SAY YOUR LLMMON IS TIRED?', '> THE STREAM TOWER', '> TELL ME MORE ABOUT THE STREAM TOWER.',
      'It is weirdly comforting.')
  }
})
def('mv.exhibit_moth', (s) => say(s, 'EXHIBIT 4: a logbook from Harvard’s Mark II, September 1947.',
  'Operators found a moth trapped in a relay\fand taped it into the log.',
  'The note beside it: “First actual case of bug being found.”\fThe moth is a replica. The joke is original.'))
def('mv.exhibit_deep', (s) => say(s, 'EXHIBIT 5: THE DEEP WING. A globe, and a photo of two graphics cards.',
  '2012: a network trained on two of these won the ImageNet challenge\fby a wide margin. People called it AlexNet.',
  '2015: a careful way to size the first weights of ReLU networks\f(He and colleagues), and batch normalization (Ioffe and Szegedy).',
  'Later that year: residual networks, again from He and colleagues,\fwith shortcuts past the layers. Networks went far deeper.',
  'A note from the curator: “Ask at the Stream Tower. They’ll show you.”'))
def('mv.museum_poster_a', (s) => say(s, 'A poster: “COMPUTING: FROM ROOMS TO POCKETS”.'))
def('mv.museum_poster_b', (s) => say(s, 'A poster of a punch card. Printed on it, in holes:\fDO NOT FOLD, SPINDLE OR MUTILATE.'))
def('mv.museum_board', (s) => say(s, 'A whiteboard: SCHOOL TRIP QUIZ.', '“Q1: How many tubes in ENIAC?\nQ2: Who found the moth?”', '“Q3: Is the dinosaur game\nan exhibit?”', 'Someone has answered Q3: “IT SHOULD BE.”'))
def('mv.museum_kid', (s) => rotate(s, 'mkid', [
  ['The perceptron had knobs! Real knobs! Turned by motors!', 'My LLMMON has weights too. I can’t find any knobs. I checked.'],
  ['ENIAC weighed thirty tons. My laptop is lighter. My backpack isn’t.'],
]))
def('mv.museum_teacher', (s) => rotate(s, 'mteacher', [
  ['School trip. Thirty kids, five exhibits, one moth.', 'The moth is the most popular exhibit. Every year.'],
  ['ELIZA only asks questions back. My students love it.\fIt’s the first thing in here that listens to them.'],
]))

// docent: Office Hours after the badge (three questions, a reward; nothing gates on it)
def('mv.docent', async (s) => {
  const D = 'Docent Okoro'
  if (!badge(s) || s.flag('mv_office_hours')) {
    return rotate(s, 'docent', [
      ['Welcome to the Museum of Computing! Five exhibits, all true.', 'Well. Four true, and one rumour on a pencilled label. You’ll know it.'],
      ['The Perceptron learned by turning knobs with motors.\fYour LLMMON do it with numbers. Same idea, smaller knobs.'],
      ['Our sixth exhibit is still a plinth with a sign: COMING SOON.\fIt has said that since I started here.'],
    ])
  }
  await line(s, D, 'The Normal Badge! Then it’s office hours. Three questions,\fand a little something from the gift shop if you get them.')
  const qs: Array<[string, string[], number]> = [
    ['A gate is pinned at 1.\nWhat does its G read?', ['0.0', '1.0', 'VERY BIG'], 0],
    ['Twelve layers, each x1.2.\nWhat reaches the end?', ['ABOUT THE SAME', 'MUCH MORE', 'NOTHING'], 1],
    ['A station sees one lone stream.\nWhat comes out?', ['THE SAME STREAM', '0', 'DOUBLE'], 1],
  ]
  let right = 0
  for (const [q, opts, a] of qs) {
    const i = await s.choice(q, opts, { cancelIndex: null })
    if (i === a) { right++; s.sfx('stat_up') } else s.sfx('bump')
  }
  if (right === 3) {
    s.setFlag('mv_office_hours')
    await line(s, D, 'Three for three! A flat slope learns nothing, small errors compound,\fand an average of one is just the one.', 'From the gift shop. Don’t tell the moth.')
    await s.giveItem('max_patch', 1)
  } else {
    await line(s, D, `${right} of 3. Close! The Stream Tower floors have every answer.\fCome back any time.`)
  }
})

// ============================================================================ Go club (lab head cameo)
def('mv.demis', async (s) => {
  const D = 'Demis Hassabis'
  if (!s.flag('cameo_demis')) {
    s.setFlag('cameo_demis')
    await line(s, D, 'Ah, a visitor! Do you play? Pull up a cushion.',
      'Go is a beautiful game. More possible positions\fthan there are atoms in the universe, people like to say.',
      'Games are wonderful practice rooms. You get to learn how to learn.')
    await line(s, D, 'Here. Something for the road.')
    await s.giveItem('great_orb', 2)
  } else {
    await rotate(s, 'demis', [
      ['Your move. Take your time. Long-term thinking is the whole game.'],
      ['Chess, Go, a good video game: each one is\fa slightly different way of asking “what happens next?”'],
    ])
  }
  // lab head: teaches Google's signature move to a Google-type LLMMON the player shows him
  const goog = s.state.party.map((m, i) => ({ m, i })).filter(({ m }) => monTypes(m.speciesId).includes('google'))
  if (!goog.length) {
    if (!s.flag('demis_hint')) {
      s.setFlag('demis_hint')
      await line(s, D, 'If you ever train a Google LLMMON, a Gemma or a Gemini,\fbring it by. I know a trick it would like.')
    }
    return
  }
  const free = goog.filter(({ m }) => !m.moves.some((v) => v.id === 'grounding'))
  if (!free.length) return
  if (!(await s.yesNo(`Is that ${s.speciesName(free[0].m.speciesId)}? Shall I show it GROUNDING?`, { speaker: D }))) return
  const mon = free[0].m
  let slot: number | undefined
  if (mon.moves.length >= 4) {
    const names = mon.moves.map((v) => moveName(v.id))
    const k = await s.choice(`${s.speciesName(mon.speciesId)} knows four moves.\nForget which one?`, [...names, 'CANCEL'], { cancelIndex: 4 })
    if (k < 0 || k > 3) return
    slot = k
  }
  teach(mon, 'grounding', slot)
  s.sfx('level_up')
  await say(s, `${s.speciesName(mon.speciesId)} learned GROUNDING!`)
  await line(s, D, 'It anchors a hit in what it can look up. It never misses.\fGood luck at the tower.')
})
def('mv.go_elder', pgOr('pg.go_elder', (s) => rotate(s, 'goelder', [ // CONTENT-S7A: after the credits, the AlphaGo rumour (postgame.ts)
  ['I’ve played here forty years. Last week someone played a stone\fon the fifth line and the whole room gasped.', 'Like that famous move 37 people still talk about.'],
  ['Don’t tell him, but I’m losing on purpose. I’m learning a lot.'],
])))
def('mv.go_kid', (s) => rotate(s, 'gokid', [['I’m keeping score. It’s one-nil to the guy with the nice jacket.', 'Wait, that’s a different guy. Two different jackets. Very confusing.']]))
def('mv.go_board', pgOr('pg.go_board', (s) => say(s, 'A Go board, mid-game. Black stones and white stones\fswirl around the middle.', 'One white stone sits alone on the fifth line.', 'It looks very pleased with itself.')))
def('mv.go_books', (s) => say(s, 'Books on Go openings, chess endgames,\fand one on protein folding. Someone has wide interests.'))

// helpers for the lab-head tutor (BATTLE-CORE via the adapter)
const monTypes = (id: string): string[] => speciesInfo(id).types
const moveName = (id: string): string => String(moveInfo(id)?.name ?? id)
const teach = (m: MonInstance, id: string, slot?: number) => teachMove(m, id, slot)

// ============================================================================ the Norm Tutor's house, the garage
def('mv.tutor', async (s) => {
  const T = 'Coach Marta'
  const first = !s.flag('mv_tutor_met')
  if (first) {
    s.setFlag('mv_tutor_met')
    await line(s, T, 'I coached swimming for thirty years. Rough water, calm strokes.\fNow I teach LLMMON to keep their heads above it.')
  }
  const r = await s.moveTutor('tutor_mountain_view', { speaker: T, ...(first ? {} : { greeting: 'Back for a lesson? Tokens up front, dear.' }) })
  if (r.move) await line(s, T, 'Lovely form. Steady wins races.')
})
def('mv.house_tv', (s) => say(s, 'A swimming final. Every lane is perfectly level.', 'The commentator sounds almost disappointed.'))
def('mv.house_books', (s) => say(s, 'Swimming manuals, a stopwatch,\fand a framed photo of a very calm pool.'))
def('mv.house_fridge', (s) => say(s, 'A fridge covered in swim-meet ribbons. All of them say 2ND.', 'A note: “Consistency is its own medal.”'))
def('mv.garage_founder', (s) => rotate(s, 'gfounder', [
  ['Every great company started in a garage. This is a garage.', 'So far we have a garage.'],
  ['We build robot arms. This one can fold a T-shirt.\fIt takes forty minutes and it is the best T-shirt you have ever seen.'],
]))
def('mv.garage_cofounder', (s) => rotate(s, 'gcof', [
  ['Our model is twelve layers deep. It trains beautifully.', 'For about four steps. Then it explodes. Rui says that’s “a normalisation issue”.'],
  ['I added batch norm. It works now!', 'Except at the demo. We demo one picture at a time, in training mode.\fRui forgot the eval switch. Again.'],
]))
def('mv.garage_board', (s) => say(s, 'A whiteboard: ROADMAP.\fQ1: garage. Q2: bigger garage. Q3: IPO.', 'Q4 just says “nap”.'))
def('mv.garage_pc', (s) => say(s, 'A loss curve on the screen. It goes down, down, down,\fthen straight up off the top. A sticky note: “LR?”'))
def('mv.garage_rack', (s) => say(s, 'A server rack with a desk fan taped to it.\fThe fan is working harder than anything else in here.'))
def('mv.garage_boxes', (s) => say(s, 'Boxes of hoodies with a logo nobody has decided on yet.'))

// ============================================================================ NORMALIZE at the footbridge (after the badge)
def('mv.kaiming_out', async (s) => {
  if (!s.flag(MV_FLAGS.normalize)) {
    await line(s, KAIMING, 'The creek is churning. Face the water and use NORMALIZE.')
    return
  }
  await line(s, KAIMING, 'Bay crossing is just east. SFO is past it.\fSafe travels, {player}.')
})

def('mv.normalize_lesson', async (s) => {
  if (s.flag(MV_FLAGS.normalize) || !badge(s)) return
  s.face('mv_kaiming', 'player')
  await s.emote('mv_kaiming', 'exclaim')
  await line(s, KAIMING, '{player}! I was sketching the rapids. The Normal Badge, already!',
    'The footbridge washed out. The creek’s far too rough to swim.\fBut a calm stream is the whole idea, isn’t it?',
    'Face the water. Your team can NORMALIZE it: calm it into a raft and ride.')
  // (the trigger can fire mid-run: let the step settle, then turn to the water)
  await s.wait(100)
  s.face('player', 'right')
  await s.wait(100)
  await s.useSkill('normalize')
  if (s.pos('player')?.x !== 32 && s.pos('player')?.facing !== 'right') {
    s.face('player', 'right')
    await s.wait(100)
    await s.useSkill('normalize')
  }
  s.setFlag(MV_FLAGS.normalize)
  await line(s, KAIMING, 'There you go! Ride across; step ashore and the raft stays behind.',
    'FIELD in the menu has it too, or SELECT, once it’s your quick skill.')
  if (!s.flag('mv_skip_link')) {
    s.setFlag('mv_skip_link')
    await line(s, KAIMING, 'One more thing. A Skip Link: a shortcut past the layers.\fAn MLP that holds one can become a ResNet. Deep, and still learning.')
    await s.giveItem('skip_link', 1)
  }
  await line(s, KAIMING, `The bay crossing is east. SFO is past it.\fGood luck, you and ${starterName(s)}.`)
})
