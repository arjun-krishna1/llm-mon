// The Scorewell rail yard (Stage 2 rework): Team Overfit's first dungeon, between the gyms.
// Maps: tools/maps/overfit_yard.py (yard_shed, yard_test, yard_office). The Caltrain Line is gated
// at the yard; the way to Menlo Park is through these three sheds.
//
// Theme: "they memorised the test". The PRACTICE SHED's answer key works there. The TEST SHED is
// the same room with the plates moved; Team Overfit has pushed the crates onto the painted X's
// where the key says the plates are, and the gate stays shut. The player solves it by looking at
// the room (crates go on plates, wherever they are). Kai's HalluciHound comes back "retrained on
// your battle" as Hound v1.4 (a move that is super effective against your starter), then SAFETY
// page 3. In the DATA SHED: Bree, Yilong drops in (live-heals your team for his followers), and
// Admin Tally, whose hounds use Goodhart's Law to make their numbers go up every turn (switching
// or a status move resets/confuses them). Reward: the Red Team Report (held) and the yard
// engineer's free lesson (Regularize, Fact Check).
//
// Flags (FLAGS.md): yard_practice_open / yard_test_open (gate latches), yard_test_seen,
// yard_kai_done, yard_yilong, yard_cleared (+ cal_overfit_done for older checks),
// trainer_overfit_yard_1/2_defeated, trainer_overfit_grunt_2_defeated,
// trainer_overfit_admin_defeated (engine).

import { def, line, say, starterName, walkTo, type S } from './util'
import { readBattle, reaction } from './caltrain'
import { KAI_COUNTER_MOVE } from '../data/trainers'
import { moveInfo } from '../adapters/monInfo'

function rotate(s: S, key: string, pages: string[][], speaker?: string): Promise<void> {
  const k = `egg_yard_${key}`
  const i = Number(s.getFlag(k) ?? 0)
  s.setFlag(k, i + 1)
  const p = pages[i % pages.length]
  return speaker ? line(s, speaker, ...p) : say(s, ...p)
}

const KEY = ['A clipboard taped to the crates:\nANSWER KEY v1.1 (PRACTICE SHED)',
  'LEFT crate: down, then right. RIGHT crate: down, then left.\fMIDDLE crate: down. “Works every time!”']

// ============================================================================ the practice shed
def('yard.shed_enter', () => {})
def('yard.answer_key', (s) => say(s, ...KEY))
def('yard.whiteboard', (s) => say(s, 'TODAY’S DRILL: practice shed, question 1.', 'Underneath: “Again.” And underneath that: “Again!!”'))
def('yard.practice_poster', (s) => say(s, 'A poster: TEAM OVERFIT. WE NEVER MISS.\f(Practice results only.)'))
def('yard.departures', (s) => say(s, 'A departure board, rewired:\nPRACTICE SHED  ON TIME', 'TEST SHED  DELAYED SINCE TUESDAY'))
def('yard.clerk', (s) => rotate(s, 'clerk', [
  ['I count how often the team solves this room.', 'Four hundred and twelve times. Flawless.\fThe other shed? We’ll get to it.'],
  ['That red pad in the corner resets the crates.\fBoth sheds have one. You can’t break anything for good.'],
], 'Yard Clerk'))

def('yard.lin', async (s) => {
  const L = 'Overfit Agent Lin'
  if (s.flag('trainer_overfit_yard_1_defeated')) return line(s, L, 'This room is easy. I have the answer memorised.\fThe next room is the same room. So: also easy. Right?')
  await line(s, L, 'Welcome to the practice shed! I know every answer in here.', 'I’ve solved this room four hundred times.\fWant to see me battle the same way four hundred times?')
  const { r, read } = await readBattle(s, 'overfit_yard_1', { music: 'battle_overfit', background: 'station' })
  if (r.outcome !== 'win') return
  await line(s, L, ...reaction(read, {
    switched: ['You switched. We never practise switching.\fNobody switches in the practice shed.'],
    flawless: ['Not a scratch? My hounds scored 100% on this battle\fthis morning. Against a different you.'],
    plain: ['Huh. That wasn’t on the answer key.', 'The key for this room is on the crates. Help yourself.\fIt works every time!'],
  }))
})

// ============================================================================ the test shed
def('yard.lin_spot', async (s) => {
  if (s.flag('trainer_overfit_yard_1_defeated')) return
  await s.emote('yd_lin', 'exclaim')
  s.face('player', 'left')
  await s.run('yard.lin')
})
def('yard.sol_spot', async (s) => {
  if (s.flag('trainer_overfit_yard_2_defeated')) return
  await s.emote('yd_sol', 'exclaim')
  s.face('player', 'right')
  await s.run('yard.sol')
})

def('yard.test_enter', async (s) => {
  // Kai calls you out the moment you walk in: the retrained hound is the point of this room
  if (!s.flag('yard_kai_done')) {
    await s.emote('yd_kai', 'exclaim')
    await s.run('yard.kai')
    if (!s.flag('yard_kai_done')) return
  }
  if (s.flag('yard_test_seen') || s.flag('yard_test_open')) return
  s.setFlag('yard_test_seen')
  await s.emote('yd_sol', 'exclaim')
  await line(s, 'Overfit Agent Sol',
    'Oh! A visitor. Look: the TEST shed. Same room as practice.',
    'I followed the answer key exactly. Every crate is on its X.\fThe gate should be open.')
  await s.emote('yd_sol', 'dots')
  await line(s, 'Overfit Agent Sol', 'It is not open. I did it again. Twice.\fMaybe the gate is broken?')
})
def('yard.answer_key_test', async (s) => {
  await say(s, ...KEY)
  await say(s, 'Someone has added in pen: “THE X’s ARE WHERE THE PLATES ARE.”', 'Someone else has added: “...in the practice shed.”')
})
def('yard.whiteboard_test', (s) => say(s, 'A whiteboard: TEST SHED. QUESTION 1.', 'It looks a lot like the practice question.\fLook again.'))
def('yard.test_poster', (s) => say(s, 'A poster: SCORE FIRST. UNDERSTAND LATER.\fSomeone has crossed out “LATER” and written “NEVER?”'))

def('yard.test_open', async (s) => {
  if (s.flag('yard_test_reacted')) return
  s.setFlag('yard_test_reacted')
  await s.wait(300)
  await s.emote('yd_sol', 'exclaim')
  await line(s, 'Overfit Agent Sol', 'It opened?! But the crates aren’t on the X’s!',
    'You put them on the... plates. Where the plates actually are.\fThat’s not in the key. Can you DO that?')
})

def('yard.sol', async (s) => {
  const N = 'Overfit Agent Sol'
  if (s.flag('trainer_overfit_yard_2_defeated')) {
    return rotate(s, 'sol', [
      ['The red pad by the door resets the crates.\fI’ve stepped on it nine hundred times. Same result.'],
      ['Maybe the trick is the plates, not the X’s?\fNo. That can’t be it. The key says X.'],
    ], N)
  }
  await line(s, N, 'You want the gate? You’ll have to beat my team first.', 'We’re trained on the practice battles.\fEvery single one.')
  const { r, read } = await readBattle(s, 'overfit_yard_2', { music: 'battle_overfit', background: 'station' })
  if (r.outcome !== 'win') return
  await line(s, N, ...reaction(read, {
    usedItem: ['You used an item! Items aren’t in the practice set.\fThat’s cheating. Is it cheating? It’s not cheating.'],
    plain: ['I followed the key. Exactly. Twice.', 'The crates are on the X’s. Why won’t it open?'],
  }))
})

/** Kai, back with "Hound v1.4": retrained overnight on the player's battle (a counter to their starter). */
def('yard.kai', async (s) => {
  const K = 'Overfit Agent Kai'
  if (s.flag('yard_kai_done')) {
    return rotate(s, 'kai', [
      ['v1.5 is training right now. On THAT battle.', 'Next time it’ll be perfect. Against that exact battle.'],
      ['We ship a new version every morning.\fMy pager goes off at three a.m. That means it’s working.'],
    ], K)
  }
  const starter = String(s.getFlag('starter') ?? 'glm')
  const id = KAI_COUNTER_MOVE[starter] ? `overfit_kai2_${starter}` : 'overfit_kai2_glm'
  const move = moveInfo(KAI_COUNTER_MOVE[starter] ?? 'artifact').name
  s.playMusic('overfit_encounter')
  await line(s, K,
    'There you are! Remember Hound v1.1?',
    'Bree logged our battle on the line. We retrained on it.\fOne coffee later: Hound v1.4!',
    `It learned ${move}. Just for ${starterName(s)}.\fIt’s seen exactly how you fight. Perfect score, guaranteed.`)
  const { r, read } = await readBattle(s, id, { music: 'battle_overfit', background: 'station' })
  if (r.outcome !== 'win') return
  s.setFlag('yard_kai_done')
  await line(s, K, ...reaction(read, {
    switched: ['You switched. You didn’t switch last time!\fv1.4 was perfect against the battle you did on the line.'],
    flawless: ['Not a scratch?! v1.4 aced the replay of your last battle.\fYou just... didn’t do your last battle again.'],
    plain: ['It was perfect at the battle we trained on.', 'This was a different battle. That’s not fair.\fOkay, it’s a little bit fair.'],
  }))
  s.resumeMapMusic()
  await s.unlockPage('safety_speeding_up')
})

// ============================================================================ the data shed
def('yard.office_enter', () => {})
def('yard.office_board', (s) => say(s, 'A leaderboard screen: HOUND VERSIONS.\nv1.0 v1.1 v1.2 v1.3 v1.4', 'Each one is first. The column for “tested on something new” is empty.'))
// FIX-STORY3 plant: Scorewell's launch plans are drafted by Proxy (v7 here, v12 on the campus tour, v15 in
// the Palo Alto stacks, where step 14 is "obtain held-out TEST set"); the staff follow them without reading closely
def('yard.launch_board', (s) => say(s, 'A clipboard on a nail:\nLAUNCH-READINESS PLAN v7.', 'DRAFTED BY: PROXY.\nAPPROVED: N.O.R.M.', '1. More practice data. 2. Retrain nightly.\n3. Ship.', 'Pages 2 to 9 are still stapled together.\fNobody has turned them.'))
def('yard.office_poster', (s) => say(s, 'A framed poster: “WHEN A MEASURE BECOMES A TARGET...”', 'The rest has been torn off. Someone has pinned a sticky note:\f“Goodhart’s law. Look it up.”'))
def('yard.desks', (s) => say(s, 'Desks of monitors, every chart going up and to the right.', 'A mug: WORLD’S BEST SCORE.'))
def('yard.pod', (s) => say(s, 'A glass meeting pod. A sign: “Launch review. Moved up. Again.”'))
def('yard.servers', (s) => say(s, 'Server racks behind glass, humming.', 'A label: RETRAINING. ETA: BEFORE YOU FINISH READING THIS.'))

def('yard.bree', async (s) => {
  const B = 'Overfit Agent Bree'
  if (s.flag('trainer_overfit_grunt_2_defeated')) {
    return rotate(s, 'bree', [
      ['I logged that battle too. It’ll be in v1.5.', 'Everything is in v1.5. That’s the plan.'],
      ['Honestly? I like Scorewell. Everyone’s brilliant. Nobody sleeps.\fWe’re going to make the world so much better. Soon.'],
    ], B)
  }
  await line(s, B, 'You got through the test shed?! Nobody gets through the test shed.', 'My Hound is v1.3. One version older than Kai’s.\fBut I trained it on twice as many practice battles!')
  const { r, read } = await readBattle(s, 'overfit_grunt_2', { music: 'battle_overfit', background: 'campus' })
  if (r.outcome !== 'win') return
  await line(s, B, ...reaction(read, {
    switched: ['You switched, and it just... got confused?\fNobody switches in the benchmark.'],
    plain: ['It never does that in testing.', 'Admin Tally is right there. He makes the numbers go up.\fGood luck. You’ll need a lot of it, statistically.'],
  }))
})

const TALLY = 'Admin Tally'
async function yilongDropsIn(s: S): Promise<void> {
  if (s.flag('yard_yilong')) return
  s.setFlag('yard_yilong')
  const Y = 'Yilong'
  s.playMusic('rival_encounter')
  s.sfx('door')
  s.spawn({ id: 'yilong', sprite: 'yilong', x: 3, y: 2, facing: 'down' })
  await s.emote('yilong', 'exclaim')
  await walkTo(s, 'yilong', 6, 4, true, 'run')
  s.face('yilong', 'player')
  s.face('player', 'yilong')
  await line(s, Y, '{player}! Took you long enough.\fI did both sheds an hour ago. Obviously.',
    'Hold still. I’m going live.\f“Rival heals rival. Very sportsmanlike.” Smile!')
  await s.healParty()
  await s.giveItem('big_patch', 1)
  await line(s, Y, 'That Big Patch isn’t a gift. It’s a sponsorship.\fSay “thanks, Yilong” to the camera.')
  s.face('player', 'down')
  await line(s, TALLY, '...Wait. Do I know you? You look so familiar.')
  await s.emote('yilong', 'exclaim')
  await line(s, TALLY, 'Are you the face on our “Meet the Team” slide?')
  await line(s, Y, 'EVERY TIME. I have never been on a slide.\fI just have one of those faces.',
    'Grok’s asleep, or I’d take him myself. Go on, {player}.\fI’ll guard the door. And post the highlights.')
  await s.move('yilong', 'left 2, up 2', { speed: 'run' })
  s.face('yilong', 'down')
}

def('yard.tally', async (s) => {
  if (s.flag('trainer_overfit_admin_defeated')) {
    return rotate(s, 'tally', [
      ['My numbers went up every turn. Every single turn.', 'And I lost. I’ve written it up as an outlier.'],
      ['We are good people, you know. We want the best model in the world.\fWe’ll make it safe once it’s the best. That’s the order.'],
    ], TALLY)
  }
  s.playMusic('overfit_encounter')
  await s.emote('self', 'exclaim')
  await line(s, TALLY,
    'Admin Tally, Team Overfit. I make the numbers go up.',
    'Every turn, my hounds use Goodhart’s Law on themselves.\fAttack up! Sp. Atk up! The number on the screen only rises.')
  await yilongDropsIn(s)
  s.playMusic('overfit_encounter')
  await line(s, TALLY, 'Now. Shall we see my numbers go up?')
  const { r, read } = await readBattle(s, 'overfit_admin', { music: 'battle_overfit', background: 'campus' })
  if (r.outcome !== 'win') return
  await line(s, TALLY, ...reaction(read, {
    switched: ['You switched, and all my boosts... reset? That’s allowed?'],
    plain: ['My numbers went up every turn. How did I lose?'],
  }))
  await s.emote('self', 'dots')
  await line(s, TALLY, 'Fine. Fine! Take this. A Red Team Report.\fHeld, it powers up when someone finds its weak spot.',
    'We never use it. Our models don’t have weak spots.\fWe checked. On the practice set.')
  await s.giveItem('red_team_report', 1)
  s.setFlag('yard_cleared')
  s.setFlag('cal_overfit_done')
  await line(s, TALLY, 'The line’s open. Go on through. Menlo Park is just south.',
    'Visit the campus! Director Norm loves visitors.\fAnd Proxy, our mascot, is top of every chart.')
  if (s.world.hasActor('yilong')) {
    await line(s, 'Yilong', 'Posted: “Rival wins. Thanks to my healing.” Accurate.\fSee you in Menlo. I’ll be there first, obviously.')
    await s.move('yilong', 'up', { speed: 'run' })
    s.sfx('door')
    s.despawn('yilong')
  }
  s.resumeMapMusic()
})

def('yard.engineer', async (s) => {
  const E = 'Engineer Ola'
  if (!s.flag('yard_ola_met')) {
    s.setFlag('yard_ola_met')
    await line(s, E, 'Hi. Ola. I write the evaluations here.', 'By the time I finish one, they’ve shipped two versions.\fI’m not upset. I’m just very, very fast at typing now.')
  }
  const r = await s.moveTutor('tutor_yard', { speaker: E, free: true, greeting: 'Want a lesson that works on Tally’s team? Free. Off the record.' })
  if (r.move) await line(s, E, 'Their numbers only ever go up. That brings them back down.\fDon’t tell Tally I said so. He’d want to measure it.')
})
