// Rival: Yilong, an xAI trainer with "one of those faces": strangers keep telling
// him he looks familiar (the stock photo on every slide deck, the crosswalk man,
// someone's dentist) and he has no idea why. Cocky, fast, posts everything,
// secretly generous. Never anyone's relative: no family jokes (STORY_BIBLE §3). Original character: sprite
// chars/yilong, portrait battle/yilong_front. Ace: Grok. He also takes the starter
// that counters yours (data: RIVAL_STARTER_FOR, trainers rival_yilong_<yours>).
//
// Meets you outside your house, takes the counter-starter in the lab and shows
// off Grok, ambushes you at the north end of Route 101 (after healing your team)
// and then hangs out at the SoMa fountain. Every appearance is spawned by a
// script (flags in FLAGS.md), so each beat is re-entrant.
//
// Old saves: the flags are the ones Dana used (met_rival, rival_starter,
// rival_lost_once, rival_beaten). `rival_yilong` marks that the player has met
// Yilong himself; a save that met Dana gets one light lampshade line instead.

import { F, def, line, starterName, walkTo, type S } from './util'
import { RIVAL_STARTER_FOR, TRAINERS } from '../data/trainers'
import { moveInfo, speciesTypes } from '../adapters/monInfo'

const YILONG = 'Yilong'
const PROF = 'Prof. Karpathy'
const SPRITE = 'yilong'
const NPC = 'yilong'
export const RIVAL_FLAGS = {
  met: 'met_rival',
  starter: 'rival_starter',
  lostOnce: 'rival_lost_once',
  beaten: 'rival_beaten',
  /** Set the first time the player meets Yilong (saves without it met Dana). */
  yilong: 'rival_yilong',
} as const

function playerStarter(s: S): string {
  const id = s.getFlag(F.starter)
  return typeof id === 'string' && RIVAL_STARTER_FOR[id] ? id : 'glm'
}

/** Yilong's counter-starter: the one saved at the lab, else the one that beats yours. */
function rivalStarter(s: S): string {
  const id = s.getFlag(RIVAL_FLAGS.starter)
  return typeof id === 'string' ? id : RIVAL_STARTER_FOR[playerStarter(s)]
}

/** Trainer id for the Route 101 fight (keyed by the PLAYER's starter). */
export function rivalTrainerId(mine: string, rematch: boolean): string {
  return `rival_yilong_${mine}${rematch ? '_rematch' : ''}`
}

/** True once for a save whose rival so far was Dana; marks Yilong as met. */
function metDanaBefore(s: S): boolean {
  if (s.flag(RIVAL_FLAGS.yilong)) return false
  s.setFlag(RIVAL_FLAGS.yilong)
  return s.flag(RIVAL_FLAGS.met)
}

// ============================================================================ 1. outside your house
def('rival.intro', async (s) => {
  if (s.flag(RIVAL_FLAGS.met)) return
  const p = s.pos('player')
  if (!p) return
  const tx = p.y === 99 ? p.x + 1 : p.x
  s.spawn({ id: NPC, sprite: SPRITE, x: 22, y: 99, facing: 'left' })
  await s.emote('player', 'exclaim')
  await walkTo(s, NPC, tx, 99, false, 'run')
  if (p.y !== 99) s.face(NPC, 'up')
  s.face('player', NPC)
  s.setFlag(RIVAL_FLAGS.yilong)
  await line(s, YILONG,
    'Whoa, new kid! You came in on the moving truck, right?\fI’m Yilong. I’m staying in Hayes Valley for the summer.',
    'Wait. Do I look familiar to you? Everyone says I look familiar.\fThe mover said it. The pigeon looked at me like it.')
  await s.emote('player', 'dots')
  await line(s, YILONG,
    'No? Huh. First time all week. I’m posting that.',
    'Professor Karpathy’s handing out starters any day now.\fI’m getting the fastest one. Obviously.',
    'See you around, neighbour! Try to keep up.\fI’ll be the blur.')
  await s.emote(NPC, 'note')
  await walkTo(s, NPC, 22, 99, false, 'run')
  await s.move(NPC, 'right 6, up 3', { speed: 'run' })
  s.despawn(NPC)
  s.setFlag(RIVAL_FLAGS.met)
})

// ============================================================================ 2. the lab: he takes the counter, shows off Grok
export async function rivalInLab(s: S): Promise<void> {
  if (s.getFlag(RIVAL_FLAGS.starter)) return
  const mine = playerStarter(s)
  const his = RIVAL_STARTER_FOR[mine]
  const sawDana = metDanaBefore(s)
  s.spawn({ id: NPC, sprite: SPRITE, x: 6, y: 9, facing: 'up' })
  s.sfx('door')
  await line(s, YILONG, 'Professor! PROFESSOR!\fIs it true you fought a HalluciHound with a satchel?!')
  await s.move(NPC, 'up, right 2, up 4, left', { speed: 'run' })
  s.face(NPC, 'left')
  s.face('player', 'right')
  await s.emote(NPC, 'question')
  if (sawDana) {
    await line(s, YILONG,
      'Oh hey, truck kid! You look like you were expecting someone else.\fI get that a lot.')
  }
  await line(s, YILONG, `Wait, {player} got a LLMMON already?\fIs that ${starterName(s)}? Cute. Fast-ish.`)
  await line(s, PROF, 'Ah, Yilong! As it happens, there are two left in the satchel.\fWould you like one?')
  await s.emote(NPC, 'note')
  await line(s, YILONG,
    `Then I’ll take ${s.speciesName(his)}. It’s super effective against ${starterName(s)}.`,
    'That’s not trash talk, {player}. That’s the type chart.')
  s.sfx('key_item_get')
  await s.say(`Yilong received ${s.speciesName(his)}!`)
  s.setFlag(RIVAL_FLAGS.starter, his)
  // the show-off: his ace pops out beside him
  await line(s, YILONG, 'But that’s not even my best one. Meet my partner!')
  s.sfx('orb_throw')
  await s.wait(250)
  s.spawnProp('grok', `mons/grok_icon`, 8, 4, { frame: 0 })
  await s.flash(0xffffff, 200)
  s.sfx('select')
  await line(s, YILONG,
    'GROK! xAI’s finest.\fIt answers before you finish asking. Sometimes before you start.')
  await line(s, PROF, 'A Grok! Hm. You know, Yilong, you look awfully familiar...')
  await s.emote(NPC, 'exclaim')
  await line(s, YILONG,
    'EVERYONE says that! Yesterday a lady said I’m the guy\fin the stock photo on every “Our Team” slide.',
    'I’ve never been photographed. I’m too fast for cameras.\fI think I just have one of those faces.')
  await s.emote('lab_aide', 'dots')
  await line(s, 'Aide', '(...He is the guy on the slide. I’m almost sure.)')
  await line(s, YILONG,
    'Grok, return! We’ve got a route to win.',
    'Race you to SoMa Node!\fLoser reads the terms of service out loud. ALL of them.')
  s.sfx('orb_throw')
  s.despawnProp('grok')
  await s.move(NPC, 'right, down 4, left 2, down', { speed: 'run' })
  s.sfx('door')
  s.despawn(NPC)
  await line(s, PROF, 'Ha! That one has been waiting at my door every morning for a month.\fHe says he’s “just visiting the area”.')
}

// ============================================================================ 3. ambush at the north end of Route 101
def('rival.ambush', async (s) => {
  if (s.flag(RIVAL_FLAGS.beaten) || !s.getFlag(RIVAL_FLAGS.starter)) return
  const p = s.pos('player')
  if (!p) return
  const mine = playerStarter(s)
  const his = rivalStarter(s)
  const sawDana = metDanaBefore(s)
  s.playMusic('rival_encounter')
  s.spawn({ id: NPC, sprite: SPRITE, x: p.x, y: 31, facing: 'down' })
  await s.emote('player', 'exclaim')
  await s.move(NPC, Array(Math.max(0, p.y - 32)).fill('down') as Array<'down'>, { speed: 'run' })
  s.face('player', 'up')
  await s.emote(NPC, 'exclaim')
  // his starter's lab move, read from the trainer data so renames carry over
  const ace = TRAINERS[rivalTrainerId(mine, false)]?.party.find((m) => m.speciesId === his)
  const labMove = (ace?.moves ?? []).find((id) => speciesTypes(his).includes(moveInfo(id).type))
  const typeMove = labMove ? moveInfo(labMove).name : 'a brand-new move'
  if (sawDana) {
    await line(s, YILONG,
      'Hey, {player}! It’s me, Yilong. Your rival?\fWhoever you raced out of the lab, that was then. Character development.')
  }
  if (s.flag(RIVAL_FLAGS.lostOnce)) {
    await line(s, YILONG,
      'Back for a rematch? Good.\fI’ve been practising my victory speech. It’s mostly about me.',
      'I already posted that I won. Don’t make me delete it.')
  } else {
    const mins = Math.max(1, Math.floor(s.state.playTimeMs / 60000))
    await line(s, YILONG,
      `{player}! Finally!\f${mins} whole minutes since you moved in, and you’re only just here?`,
      'I did this route in four. Grok did it in two.\fGrok doesn’t stop for grass.',
      `I caught a partner on the way.\fAND ${s.speciesName(his)} learned ${typeMove} this morning.`,
      'You know what that means against yours. I checked the chart!',
      'Oh, and a hiker back there swore we’d met before.\fHe thinks I’m his dentist. I let him book a check-up.')
  }
  // fair fight: he patches your team up first
  await line(s, YILONG, 'Hold on. I’m not beating you while you’re rate-limited.\fStand still.')
  await s.healParty()
  await line(s, YILONG, 'There. Full context window.\fNow it’s fair, and now I win.')
  // FIX-CHAIN: a partner below Lv8 (a trainer who walked round the grass) meets his easier rematch team. Against
  // the full team a Lv7 starter won 0-6% with no Patches and 14-28% with two (his AI spends every turn on the
  // lab move), against 75-90% at Lv8; against the rematch team a Lv7 starter with two Patches wins 67-91%.
  const partner = s.state.party.find((m) => m.speciesId === mine) ?? s.state.party[0]
  const easy = s.flag(RIVAL_FLAGS.lostOnce) || (partner ? partner.level < 8 : false)
  if (easy && !s.flag(RIVAL_FLAGS.lostOnce)) {
    await line(s, YILONG, `Huh. ${starterName(s)}’s still pretty green, isn’t it?\fFine. I’ll go easy on you. A bit. Don’t tell Grok.`)
  }
  const r = await s.trainerBattle(rivalTrainerId(mine, easy), { music: 'battle_rival' })
  if (r.outcome !== 'win') {
    // the engine has already whited out to the heal point; he waits for a (slightly easier) rematch
    s.setFlag(RIVAL_FLAGS.lostOnce)
    return
  }
  s.setFlag(RIVAL_FLAGS.beaten)
  s.resumeMapMusic()
  await line(s, YILONG,
    'Okay. Okay! You won. Fair and square, even with the type chart on my side.',
    'Grok wants a rematch. Grok always wants a rematch.\fGrok is extremely online.')
  if (!s.flag('yilong_patch')) {
    s.setFlag('yilong_patch')
    await line(s, YILONG, 'Here. Take this. It’s not a pity Patch.\fIt’s a respect Patch. Totally different.')
    await s.giveItem('patch', 1)
  }
  await line(s, YILONG,
    'Next stop, the Gradient Gym. I’ll beat you there.\fProbably. Definitely. Probably.',
    'Last one to the fountain is a deprecated model!')
  await s.emote(NPC, 'note')
  await s.move(NPC, 'up 4', { speed: 'run' })
  s.despawn(NPC)
  spawnFountainYilong(s)
})

// ============================================================================ 4. SoMa fountain afterwards
function spawnFountainYilong(s: S): void {
  if (!s.world.hasActor(NPC)) s.spawn({ id: NPC, sprite: SPRITE, x: 19, y: 26, facing: 'up', movement: 'look', script: 'soma.yilong' })
}

def('overworld.enter', async (s) => {
  // town map: count the places an older save has already been to
  if (s.flag(F.arrived)) s.setFlag('visited_hayes_valley')
  if (s.flag(F.rescueDone)) s.setFlag('visited_route_101')
  if (s.flag(RIVAL_FLAGS.beaten)) {
    s.setFlag('visited_soma_node')
    spawnFountainYilong(s)
  }
})

const FOUNTAIN_LINES = [
  ['I’m making a wish. Not telling you what.', 'Okay, it’s for a faster Grok. Already came true.\fI wished an hour ago, obviously.'],
  ['The Model Center healed my team in one second flat.', 'I timed it. Twice. Grok says 0.9.\fGrok rounds in its own favour.'],
  ['The Gradient Gym wanted my last name for the waiver.', 'I panicked and wrote “Grok”.\fWe’re both on the waitlist now.'],
  ['That Scorewell Labs recruiter offered me a job.', 'I said I already have one. It’s beating you.\fShe said that’s “very leaderboard of me”.'],
  ['A man at the Token Mart asked if I’m the little guy\fon the WALK sign. I said no.', 'Then I crossed the road and everyone stopped.\fNow I’m not sure.'],
  ['I bought a Patch for some kid whose LLMMON fainted.', 'Don’t tell anyone. It ruins my whole thing.\fMy whole thing is being fast and cool.'],
]

def('soma.yilong', async (s) => {
  if (metDanaBefore(s)) {
    await s.emote('self', 'note')
    await line(s, YILONG,
      'Hey, {player}! You look like you were expecting someone else.\fI’m better. I’m the rival.',
      'Yilong. Your rival. We battled on Route 101, remember?\fRoughly? Let’s say we did. I lost, graciously.')
    return
  }
  if (s.hasBadge('gradient') && !s.flag('yilong_badge_line')) {
    // Stage 2 (CONTENT-S2A): he has, of course, already beaten the gym
    s.setFlag('yilong_badge_line')
    await s.emote('self', 'note')
    await line(s, YILONG,
      'Oh, you got the Gradient Badge? Cute.\fI beat the gym an hour ago, obviously.',
      'My badge is at the engraver’s. Getting it framed.\fDon’t check the plaque. It’s... pending.')
    return
  }
  const i = Number(s.getFlag('yilong_line') ?? 0)
  s.setFlag('yilong_line', i + 1)
  await s.emote('self', 'note')
  await line(s, YILONG, ...FOUNTAIN_LINES[i % FOUNTAIN_LINES.length])
})
