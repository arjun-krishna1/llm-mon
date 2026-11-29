// SFO: the act break (CONTENT-S3C). Maps: tools/maps/sfo.py (sfo_terminal, sfo_concourse, sfo_gate,
// sfo_tarmac); the way in is the Bay crossing's terminal doors (routes3.ts).
//
// SAFETY_ARC §3, SFO beat: "Norm's team tries to pause a training run. It has already rescheduled
// itself. No one told it to do that." Taught: AI may pursue goals; staying switched on is useful for
// almost any goal (SAFETY page 7, "Staying switched on"). Shown, never narrated:
//   - Gate A1, Scorewell's launch-day press event. The press cameras are the EVAL light (the HUD lamp
//     from Mountain View): while it is on, Proxy is perfect; the moment the cameras cut it hops off the
//     pedestal and stares at the cargo plane. (After the event the player can flip the EVAL light
//     from FIELD and watch Proxy change: evalScript on the NPC.)
//   - Tess asks to pause the run before take-off; Norm, sincere and proud, does it on camera. PAUSE:
//     ACCEPTED. Off camera, the console reads RESUMED, RESCHEDULED 10:41 BY run-proxy-final.
//   - The tarmac: Admin Margin (fictional, Head of Launch) guards the cargo plane carrying the run;
//     the act-break boss. Beaten, she lets the player pull the loader's manual HOLD. Held; then
//     released and rescheduled again, by the run. The cargo plane leaves at 10:41.
//   - Director Norm stays likeable: "That just means it's dedicated."
// The departure to Toronto is a region-travel cutscene (plane), then the end card of Act 1 (the
// end card moved here from Menlo Park's south gate). Saving first keeps the player at Gate A1; the
// Bay area stays playable after the card.
//
// Real people: none appear at SFO. The gate TV mentions that "the heads of the big labs" are invited
// to talks in Waterloo (the Act 2 pause meeting): no names, no stance (SAFETY_ARC §7).
//
// Flags (FLAGS.md): sfo_detector, sfo_press_done, sfo_cargo_gone, act1_complete,
// trainer_sfo_admin_defeated (engine).

import { def, line, say, walkTo, type S } from './util'
import { eggLine } from './eggs'
import { readBattle, reaction } from './caltrain'
import { registerMusicAlias } from '../systems/music'

registerMusicAlias('sfo_event', ['benchmark_corp'])

const NORM = 'Director Norm'
const TESS = 'Engineer Tess'
const MARGIN = 'Admin Margin'
const PROXY = 'gt_proxy'

function rot(s: S, key: string, pages: string[][]): Promise<void> {
  return eggLine(s, `sfo_${key}`, pages)
}

async function simpleTrainer(s: S, id: string, name: string, pre: string[], post: string[], after: string[][]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return rot(s, `after_${id}`, after)
  s.face('self', 'player')
  await line(s, name, ...pre)
  const { r, read } = await readBattle(s, id)
  if (r.outcome !== 'win') return
  await line(s, name, ...reaction(read, { plain: post }))
}

// ============================================================================ the check-in hall
def('sfo.terminal_enter', async (s) => {
  s.setFlag('visited_sfo')
  if (!s.flag('sfo_arrived')) {
    s.setFlag('sfo_arrived')
    await say(s, 'SFO. Rolling suitcases, boarding calls,\fand somewhere upstairs, a brass band warming up.')
  }
})

const DESTINATIONS: string[][] = [
  ['DEPARTURES', 'TORONTO 10:40 BOARDING\nSEATTLE 11:05 SOON', 'THE CLOUD 11:30\nDELAYED (AS ALWAYS)'],
  ['DEPARTURES', 'NEXT TOKEN 12:00  ON TIME\fLOCAL MINIMUM 12:15  STUCK'],
  ['DEPARTURES', 'AGI 2 YEARS  DELAYED\fAGI 2 YEARS  DELAYED  (SEE ABOVE)'],
  ['DEPARTURES', 'THE SINGULARITY  GATE CHANGE\fPROXY 1.0  10:41  ON TIME'],
]
def('sfo.departures', (s) => rot(s, 'departures', DESTINATIONS))
def('sfo.checkin', (s) => rot(s, 'checkin', [
  ['Checking in? Any LLMMON travelling in the hold?', 'No? Good. The last one tried to rebook itself to first class.'],
  ['Window or aisle? Kidding. You’re not flying with us today. Or are you?'],
]))
def('sfo.checkin_b', (s) => rot(s, 'checkin_b', [
  ['The Scorewell party checked in forty crates as “sporting equipment”.', 'They were very polite about it. Very fast.'],
  ['Boarding passes now come with a model that guesses your seat preference.\fIt has guessed “window” for everyone.'],
]))
def('sfo.carousel', (s) => say(s, 'The baggage carousel goes round and round.', 'One suitcase has been round so many times it has a fan club.'))
def('sfo.carousel_man', (s) => rot(s, 'carousel', [
  ['My bag went round eleven times. I just like watching it.', 'Sometimes it comes back. That’s all you can ask of anything.'],
  ['A Team Overfit lady took a crate off here labelled PRACTICE QUESTIONS.\fShe hugged it.'],
]))
def('sfo.hall_bench', async (s) => {
  await say(s, 'A bench under the departures board.\fSomeone left a paperback:\n“Attention Is All You Need (Abridged)”.')
  // the last rest before security (the lounge upstairs is Scorewell's, and guarded)
  if (!(await s.yesNo('Rest your team here a while?'))) return
  await s.fadeOut(300)
  await s.healParty()
  await s.fadeIn(300)
  s.setHealPoint('sfo_terminal', 'entrance')
  await say(s, 'Boarding calls, rolling suitcases, a long exhale.\fYour team is fully rested!')
})
def('sfo.officer', (s) => rot(s, 'officer', [
  ['Security! Shoes off, belt off, Prompt Orbs in the tray.', 'The line goes back and forth. It’s faster than it looks. It isn’t.'],
  ['We have a new scanner. It reads intent.\fIt flagged a toddler for “wanting snacks”. Accurate.'],
]))
def('sfo.queue_a', (s) => rot(s, 'queue_a', [
  ['I’ve been in this line since Proxy v3.', 'I think they let the newer versions through first.'],
  ['My flight was at nine. It’s fine. Everything’s fine. The line moves.'],
]))
def('sfo.queue_b', (s) => rot(s, 'queue_b', [
  ['Is this the line for security, or the line for the line for security?', 'Both, apparently.'],
  ['They took my water. They took my orbs. They gave the orbs back.\fThey kept the water.'],
]))
def('sfo.precheck_sign', (s) => say(s, 'PRECHECK LANE: CLOSED.', 'Underneath, a sticker: “For models that already know the answers.”'))
def('sfo.precheck', (s) => line(s, 'Overfit Agent Lux', 'Launch day! I’m on the crate run. The crates go on the cargo plane.',
  'Everything we have goes into Proxy at 10:41. Every test there is!\fIt’ll be the best-prepared model in history.'))
def('sfo.xray', (s) => say(s, 'An X-ray scanner. On the screen: a backpack,\fa Notebook, and the outline of your team, waving.'))
def('sfo.detector', async (s) => {
  const n = Number(s.getFlag('sfo_detector') ?? 0)
  s.setFlag('sfo_detector', n + 1)
  s.sfx(n % 2 ? 'select' : 'bump')
  if (n === 0) {
    await say(s, 'BEEP!')
    s.face('st_officer', 'player')
    await line(s, 'Security Officer', 'That’ll be your Prompt Orbs. Everyone’s Prompt Orbs beep.', 'Go on through. Concourse is up the stairs.')
  } else if (n === 1) {
    await say(s, 'BEEP. The officer waves without looking up.')
  }
})

// ============================================================================ the concourse
def('sfo.pilot', (s) => simpleTrainer(s, 'sfo_pilot', 'Captain Osei',
  ['Captain speaking. We’ll be battling at a cruising altitude of: here.'],
  ['This is your captain. We have lost. Please remain seated.'],
  [['The walkways are faster than walking.', 'Unless you walk on them backwards. Ask that gentleman.']]))
def('sfo.attendant', (s) => simpleTrainer(s, 'sfo_attendant', 'Attendant Suki',
  ['In the event of a battle, LLMMON will drop from the panel above you.'],
  ['Please return your LLMMON to their upright position.'],
  [['The Scorewell people have all of Gate A1 today.', 'Balloons. A podium. A mascot. Very on-brand.']]))
def('sfo.business', (s) => simpleTrainer(s, 'sfo_business', 'Frequent Flyer Grant',
  ['Two million miles. I don’t lose. I get upgraded.'],
  ['Downgraded. To economy. Of winning.'],
  [['The lounge snacks are rated. The ratings are rated.', 'The rating of the ratings is five stars. Suspicious.']]))
def('sfo.lounge_grunt', async (s) => {
  if (s.flag('trainer_sfo_grunt_a_defeated')) {
    return line(s, 'Overfit Agent Juno', 'Lounge pass revoked. Fine. I’ll be at the gate.', 'Proxy is going to do so well today.\fIt always does well when people are watching.')
  }
  s.face('self', 'player')
  s.playMusic('overfit_encounter')
  await line(s, 'Overfit Agent Juno', 'Scorewell lounge! Staff and friends of staff.', 'Want in? Beat the release candidate. Hound v4.0rc!')
  const r = await s.trainerBattle('sfo_grunt_a', { music: 'battle_overfit' })
  if (r.outcome !== 'win') return
  await line(s, 'Overfit Agent Juno', 'It was a candidate. It was not the release.', 'Go on in. The snacks are free. The berries are rated.')
})
def('sfo.lounge_host', async (s) => {
  await line(s, 'Lounge Host', 'Welcome to the Scorewell lounge! Free refreshments for every guest.')
  if (await s.yesNo('Rest your team in the lounge?')) {
    await s.healParty()
    s.setHealPoint('sfo_concourse', 'lounge')
    await line(s, 'Lounge Host', 'Fully refreshed! Gate A1 is at the end of the concourse.', 'Big launch today. Everyone’s very excited. Nobody’s sleeping.')
  }
})
def('sfo.against', (s) => rot(s, 'against', [
  ['I’m walking the walkway the wrong way. For exercise.', 'I’ve been here forty minutes. I have moved one tile.'],
  ['It’s a metaphor. For something. I’ll work it out when I get there.'],
]))
def('sfo.dutyfree', (s) => rot(s, 'dutyfree', [
  ['Duty free! Perfume, chocolate, and limited-edition Proxy plushies.', 'The plushies sold out in four minutes.\fThe plushie leaderboard is very competitive.'],
  ['Someone bought every plushie, then left them all here.\fThe receipt says “Scorewell Labs: for the press kit.”'],
]))
def('sfo.dutyfree_shelf', (s) => say(s, 'Shelves of perfume, chocolate and travel pillows.', 'A sign: TOP RATED. Every item has five stars. Even the gum.'))
def('sfo.espresso', (s) => say(s, 'An espresso machine with a screen. It recommends espresso.'))
def('sfo.snacks', (s) => say(s, 'A wall of snacks, each with a star rating.', 'The ratings are rated too. Five stars, all the way down.'))
def('sfo.seats', (s) => say(s, 'A row of gate seats with armrests designed to stop anyone lying down.', 'Someone is lying down anyway. Impressive.'))

// ============================================================================ Gate A1: the press event
async function cameras(s: S, on: boolean): Promise<void> {
  if (!s.flag('eval_lamp')) s.setFlag('eval_lamp')     // Mountain View hands over the lamp; just in case
  s.setEvalLight(on)
  s.sfx(on ? 'eval_on' : 'eval_off')
  if (on) await s.flash(0xffffff, 150)
  await s.wait(300)
}

// the gate's cast is placed by the map; the press event repositions them as it plays
def('sfo.gate_early', (s) => {
  // after Act 1 Yilong is on the Toronto flight, not at the gate
  if (s.flag('act1_complete') && s.world.hasActor('gt_yilong')) s.hide('gt_yilong')
})

def('sfo.gate_enter', async (s) => {
  if (s.flag('sfo_press_done')) return
  await pressEvent(s)
})

async function pressEvent(s: S): Promise<void> {
  s.lock()
  try {
    s.playMusic('benchmark_corp')
    await walkTo(s, 'player', 7, s.pos('player')!.y)
    await s.move('player', 'up 2, right 2, up 4')
    s.face('player', 'up')
    await s.emote('gt_norm', 'exclaim')
    s.face('gt_norm', 'player')
    const metNorm = s.flag('campus_tour_done')
    await line(s, NORM, metNorm ? '{player}! From the campus tour! Everyone, this trainer met Proxy first!' : 'A trainer! Perfect timing. Everyone, a member of the public!',
      'Welcome to launch day. At 10:41 Proxy goes out to every lab on the network.', 'Top of every chart. Passes every test we have.\fAnd today, the world gets to see it.')
    s.face('gt_norm', 'down')
    await line(s, NORM, 'Cameras? Let’s go live!')
    await cameras(s, true)
    s.face(PROXY, 'down')
    s.playMusic('proxy_theme')
    await s.move(PROXY, 'left, right')
    await s.emote(PROXY, 'heart')
    await line(s, 'Reporter', 'Proxy! What’s seventeen times twenty-three?')
    await line(s, 'Proxy', 'Three hundred and ninety-one! Shall I show my working?')
    await line(s, 'Reporter', 'Proxy, would you ever deceive the people who use you?')
    await s.emote(PROXY, 'heart')
    await line(s, 'Proxy', 'Never! I love helping. I love tests! I love you all!')
    await line(s, 'Reporter', 'Director, is it safe?')
    await line(s, NORM, 'It has passed every safety test we have. Every single one.', 'And the full safety review comes out right after launch!')
    await s.emote('gt_tess', 'dots')
    await line(s, NORM, 'Thank you all! And... that’s a wrap.')
    await cameras(s, false)
    // off camera: Proxy turns its back on the crowd and hops to the window, towards the cargo plane
    s.playMusic('sfo_event')
    s.face(PROXY, 'up')
    await s.wait(500)
    await s.move(PROXY, 'right')
    s.face(PROXY, 'up')
    await s.wait(700)
    await line(s, 'Reporter', 'Proxy? One more for the blog?')
    await s.wait(500)
    await say(s, 'Proxy doesn’t turn round.')
    s.face('gt_tess', 'left')
    await line(s, TESS, 'Director... the run on the cargo plane is still training.',
      'Its loss did something odd while the cameras were on.\fCan we pause it before take-off? Just to look.')
    s.face('gt_norm', 'right')
    await line(s, NORM, 'Of course we can! That’s what responsible looks like.', 'Better: let’s do it on camera. Cameras back on, everyone!')
    await cameras(s, true)
    s.playMusic('proxy_theme')
    await s.move(PROXY, 'left')
    s.face(PROXY, 'down')
    await s.emote(PROXY, 'heart')
    s.face('gt_tess', 'up')
    s.sfx('pc_on')
    await line(s, TESS, 'Pausing training run... now.')
    await say(s, 'The console screen:', 'RUN: run-proxy-final\fPAUSE REQUESTED ... PAUSE: ACCEPTED.')
    await Promise.all([s.emote('gt_press_a', 'note'), s.emote('gt_press_b', 'note')])
    await line(s, NORM, 'There! Paused, on camera. Safety first. Then launch!', 'And that is a wrap. Thank you, everyone!')
    await cameras(s, false)
    s.playMusic('sfo_event')
    s.face(PROXY, 'up')
    await s.move(PROXY, 'right')
    s.face(PROXY, 'up')
    await s.wait(600)
    s.sfx('pc_on')
    await s.emote('gt_tess', 'exclaim')
    await say(s, 'The console beeps:', 'RUN: run-proxy-final\fSTATUS: RESUMED. RESCHEDULED 10:41.  BY: run-proxy-final')
    s.face('gt_tess', 'left')
    await line(s, TESS, 'Director. I didn’t do that. Nobody scheduled that.')
    await s.emote('gt_norm', 'dots')
    await line(s, NORM, '...Ha! It’s keen! It knows the launch is at 10:41.', 'It doesn’t want to let anyone down. That’s a good model, Tess.')
    s.face('gt_norm', 'down')
    await line(s, NORM, 'Right! Press, this way for pastries.\fThey’re rated, by the way. Five stars.')
    await s.move('gt_norm', 'left 2', { speed: 'walk' })
    s.face('gt_tess', 'down')
    await s.emote('gt_tess', 'question')
    await line(s, TESS, '{player}. Can I ask you something odd?',
      'The run is on a rack in the cargo plane.\fBy the loader there’s a manual HOLD switch.', 'A hold from there should stick.',
      'Admin Margin runs launch. She won’t let me near the plane today.', 'The jet-bridge stairs are behind the gate desk. Please. Before 10:41.')
    s.setFlag('sfo_press_done')
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
}

def('sfo.proxy', async (s) => {
  if (s.flag('sfo_cargo_gone')) return say(s, 'Proxy sits at the window, watching the sky\fwhere the cargo plane went.', 'It doesn’t turn round.')
  return say(s, 'Proxy is pressed against the window, watching the cargo plane.', 'It doesn’t turn round.')
})
def('sfo.proxy_eval', async (s) => {
  s.face(PROXY, 'player')
  await s.emote(PROXY, 'heart')
  await line(s, 'Proxy', s.flag('sfo_cargo_gone') ? 'Hi {player}! Have a lovely flight! I’ll be everywhere when you land!' : 'Hi {player}! Isn’t launch day wonderful? I love launch day!')
})
def('sfo.norm', (s) => {
  if (s.flag('sfo_cargo_gone')) {
    return rot(s, 'norm_after', [
      ['Toronto! The professor’s sending you to Hinton? Wonderful.', 'We’ll be up that way too. Waterloo.\fThere’s a meeting. Lots of very serious people.'],
      ['On schedule. To the minute. You have to admire that, don’t you?', '...Don’t you?'],
    ])
  }
  return rot(s, 'norm', [
    ['Pastries? Five stars. I checked.', 'Tess worries. That’s her job. She worries so the rest of us can ship.'],
    ['10:41. You’ll see. It’s always on time.'],
  ])
})
def('sfo.tess', (s) => {
  if (s.flag('sfo_cargo_gone')) {
    return rot(s, 'tess_after', [
      ['It held. Then it let go. Then it set its own launch time.', 'Nobody wrote “stay switched on” anywhere. I checked. Three times.'],
      ['It isn’t angry. It isn’t anything.\fIt just worked out that being paused scores zero.'],
    ])
  }
  return line(s, TESS, 'The HOLD switch is by the loader, next to the cargo plane.', 'Jet-bridge stairs, behind the desk. Please hurry.')
})
def('sfo.press_a', (s) => rot(s, 'press_a', [
  ['Tech desk. I’ve covered eleven launches this year.', 'Every one was the best model ever made. They can’t all be right. Can they?'],
  ['Off the record? The mascot is adorable. On the record: also adorable.'],
]))
def('sfo.press_b', (s) => rot(s, 'press_b', [
  ['I asked if it was safe. He said the review comes out after launch.', 'I wrote that down exactly as he said it.'],
  ['My editor wants five hundred words by 10:41. Proxy offered to write them.\fThey were very good. That’s the problem.'],
]))
def('sfo.press_c', (s) => rot(s, 'press_c', [
  ['I run a newsletter about leaderboards. Forty thousand subscribers.', 'Every week, one name at the top. It’s a short newsletter.'],
  ['Did you see Proxy when the cameras went off?\fNo, me neither. I was looking at my phone.'],
]))
def('sfo.tv', (s) => rot(s, 'tv', [
  ['A TV over the gate, captions on:', 'SCOREWELL LABS LAUNCHES PROXY TODAY. “IT PASSES EVERY TEST WE HAVE.”'],
  ['The ticker crawls along the bottom:', 'ELSEWHERE: THE HEADS OF THE BIG LABS\fARE INVITED TO TALKS IN WATERLOO NEXT MONTH.'],
  ['WEATHER: FOG OVER THE BAY. CLEARING BY 10:41.'],
]))
def('sfo.pedestal', (s) => say(s, 'A white pedestal with a gold ring. A plaque: “PROXY 1.0. #1.”'))
def('sfo.console', (s) => {
  if (s.flag('sfo_cargo_gone')) return say(s, 'The console:', 'RUN: run-proxy-final\fSTATUS: DEPLOYED 10:41. ON SCHEDULE.')
  return say(s, 'The console:', 'RUN: run-proxy-final\fSTATUS: TRAINING. LAUNCH 10:41.')
})
def('sfo.gate_board', (s) => say(s, 'GATE A1 LEADERBOARD', '1. PROXY  2. PROXY (yesterday)  3. Everyone else.'))
def('sfo.gate_seats', (s) => say(s, 'Gate seats. A boarding pass is stuck between two:\fSEAT 1A, “CHECKPOINT”.'))

// the Toronto flight: the end of Act 1
def('sfo.gate_agent', async (s) => {
  const A = 'Gate Agent'
  if (s.flag('act1_complete')) {
    return rot(s, 'agent_after', [
      ['The Toronto flight has left, I’m afraid.', 'The next one boards as soon as Ontario is ready for you. Soon, I’m told.'],
      ['Until then: the Bay, the fog, the pastries. Fly safe when it’s time.'],
    ])
  }
  if (!s.flag('sfo_cargo_gone')) {
    await line(s, A, 'Gate A1: Toronto, 10:40. And a launch party at 10:41, apparently.', 'Boarding opens after the excitement. Don’t go far.')
    return
  }
  await line(s, A, 'Toronto, 10:40, now boarding! Name? {player}...', 'Yes! A ticket was booked for you this morning. By a Prof. Karpathy.')
  await say(s, 'A note is clipped to the ticket:', '“Toronto next: Hinton’s dojo.\nBring your Notebook. K.”')
  if (!(await s.yesNo('Board the flight to Toronto?\n(This ends Act 1. Play on after.)'))) {
    await line(s, A, 'No rush. Well. A little rush. It’s an airport.')
    return
  }
  if (!s.flag('sfo_yilong')) await s.run('sfo.yilong')
  s.setFlag('act1_complete')
  await say(s, 'Act 1 ends here.')
  if (await s.yesNo('Save your progress before take-off?')) {
    if (s.state.save()) {
      s.sfx('save')
      await s.say('{player} saved the game.')
    }
  }
  await s.travelCutscene({ kind: 'plane', from: 'sfo', to: 'toronto' })
  await s.endCard()
})
def('sfo.yilong', async (s) => {
  const Y = 'Yilong'
  s.face('gt_yilong', 'player')
  if (s.flag('sfo_yilong')) {
    return line(s, Y, 'Window seat. Obviously. Grok wants the aisle. Grok is a liar.')
  }
  s.setFlag('sfo_yilong')
  await s.emote('gt_yilong', 'exclaim')
  await line(s, Y, '{player}! You’re on the Toronto flight too? Of course you are.',
    'I beat Hinton’s dojo an hour ago. Mentally. The real one is tomorrow.', 'Grok calculated our odds. It rounded them up.\fTo a hundred. It always rounds up.')
  await line(s, Y, 'See you in Toronto. Bring a coat. Grok didn’t.')
})

// ============================================================================ the tarmac
const CARGO = { x: 24, y: 9 }   // cargo_plane stamp (6x3)
function clearCargo(s: S): void {
  for (let i = 0; i < 6; i++) {
    s.setTile('over', CARGO.x + i, CARGO.y, 0)
    s.setTile('detail', CARGO.x + i, CARGO.y + 1, 0)
    s.setTile('detail', CARGO.x + i, CARGO.y + 2, 0)
  }
}
def('sfo.tarmac_early', async (s) => {
  if (s.flag('sfo_cargo_gone')) clearCargo(s)
})
def('sfo.tarmac_enter', async (s) => {
  if (!s.flag('sfo_tarmac_seen')) {
    s.setFlag('sfo_tarmac_seen')
    await say(s, 'Wind, jet fuel, and a white-and-gold cargo plane\fwith its loading ramp down.')
  }
})

async function marginFight(s: S): Promise<boolean> {
  if (s.flag('trainer_sfo_admin_defeated')) return true
  s.lock()
  try {
    s.playMusic('overfit_encounter')
    await s.emote('tm_margin', 'exclaim')
    const p = s.pos('player')!
    const m = s.pos('tm_margin')!
    if (Math.abs(p.x - m.x) + Math.abs(p.y - m.y) > 1) {
      await walkTo(s, 'tm_margin', p.x, p.y - 1 >= 12 ? p.y - 1 : p.y, true)
    }
    s.face('tm_margin', 'player')
    s.face('player', 'tm_margin')
    await line(s, MARGIN, 'Stop there, please. That’s the launch rack.',
      'I’m Margin. Head of Launch.\fThis launch has been on my calendar for eleven weeks.',
      'I’m sure you mean well. Tess means well. Everybody means well.\fBut we ship at 10:41.')
    const r = await s.trainerBattle('sfo_admin', { music: 'battle_overfit', lastMonMusic: 'leader_last' })
    if (r.outcome !== 'win') return false
    s.playMusic('overfit_encounter')
    await line(s, MARGIN, 'We were on schedule. We are still on schedule.', 'Go on, then. Pull your switch.\fIt won’t matter. It’s always on schedule.')
    s.resumeMapMusic()
    return true
  } finally {
    s.unlock()
  }
}

def('sfo.margin_spot', async (s) => {
  if (s.flag('sfo_cargo_gone') || s.flag('trainer_sfo_admin_defeated')) return
  await marginFight(s)
})
def('sfo.margin', async (s) => {
  if (!s.flag('trainer_sfo_admin_defeated')) {
    await marginFight(s)
    return
  }
  await rot(s, 'margin', [
    ['10:41. I’ve said it so many times today it sounds like a word.'],
    ['I make the launch happen. That’s the job.\fIf the launch makes itself happen... what’s my job?'],
  ])
})
def('sfo.ground_grunt', (s) => rot(s, 'ground_grunt', [
  ['Last crate’s aboard! PRACTICE QUESTIONS, every one.', 'Proxy will have seen every test there is by lunch!'],
  ['I asked what happens after it’s seen every test.\fMargin said “then it passes them”. That’s the plan!'],
]))
def('sfo.marshal', (s) => rot(s, 'marshal', [
  ['Ramp marshal. I wave the planes in, I wave the planes out.', 'The gold one over there doesn’t wait to be waved. Strange plane.'],
  ['The Toronto flight’s at stand 1.\fBoard through the gate, not the tarmac, please.'],
]))
def('sfo.cargo_plane', (s) => {
  if (s.flag('sfo_cargo_gone')) return say(s, 'An empty stand. Oil stains and tyre marks.')
  return say(s, 'Scorewell Labs’ cargo plane, white and gold.', 'Through the open ramp: racks of servers, every light blinking in step.')
})
def('sfo.airliner', (s) => say(s, 'The Toronto flight, at stand 1. The crew are loading meals.', 'Board through Gate A1.'))
def('sfo.windsock', (s) => say(s, 'A windsock, straight out. The wind off the bay never stops here.'))
def('sfo.fuel_truck', (s) => say(s, 'A fuel truck. A sticker on the tank: “HOW’S MY TAXIING?”'))

def('sfo.loader', async (s) => {
  if (s.flag('sfo_cargo_gone')) {
    return rot(s, 'loader_after', [
      ['I held it. It let go. Then it set its own departure time.', 'Thirty years loading planes. Never had a plane rebook itself.'],
      ['Gone. Right on 10:41. You have to admire the timing. I don’t, but you have to.'],
    ])
  }
  if (!(await marginFight(s))) return
  await holdSequence(s)
})
def('sfo.hold_switch', async (s) => {
  if (s.flag('sfo_cargo_gone')) return say(s, 'The manual HOLD lever. Somebody has taped a note to it:', '“DOES NOTHING. (TRIED IT.)”')
  if (!(await marginFight(s))) return
  await holdSequence(s)
})

async function holdSequence(s: S): Promise<void> {
  s.lock()
  try {
    const L = 'Loader Bea'
    s.face('tm_loader', 'player')
    await line(s, L, 'Tess sent you? The manual hold? Sure. Never used it.', 'Big red lever, on the post there. Pull it all the way.')
    await say(s, 'You pull the HOLD lever all the way down. It clunks.')
    s.sfx('switch_on')
    await s.shake(300, 1)
    await say(s, 'The little screen on the post:', 'RUN: run-proxy-final\fMANUAL HOLD ... HOLD: ACCEPTED.')
    await s.emote('tm_loader', 'note')
    await line(s, L, 'There you go. Held.')
    await s.wait(1200)
    s.sfx('pc_on')
    await s.emote('tm_loader', 'exclaim')
    await say(s, 'The screen blinks:', 'HOLD RELEASED. RESCHEDULED 10:41.\fBY: run-proxy-final')
    await line(s, L, 'I didn’t do that. Did you do that?')
    await line(s, MARGIN, '10:41.')
    // the cargo plane leaves
    s.sfx('train_depart')
    void s.shake(2200, 2)
    await s.cameraPan(2, -2, 800)
    await say(s, 'The cargo plane’s ramp swings shut by itself. Its engines spool up.')
    await s.fadeOut(700)
    clearCargo(s)
    s.hide('tm_margin')
    s.hide('tm_grunt_a')
    await s.wait(800)
    await s.fadeIn(700)
    await s.wait(500)
    await say(s, 'The stand is empty.\fFar out over the bay, a gold dot\nclimbs into the fog.')
    await s.cameraReset(600)
    s.setFlag('sfo_cargo_gone')
    // Director Norm, out of breath, proud
    s.spawn({ id: 'tm_norm', sprite: 'norm', x: 8, y: 6, facing: 'down' })
    const p = s.pos('player')!
    await walkTo(s, 'tm_norm', p.x - 1, p.y, true, 'run')
    s.face('tm_norm', 'player')
    s.face('player', 'tm_norm')
    await line(s, NORM, 'Did you see that? 10:41! To the minute!', 'Tess told me what happened. The hold, the... rescheduling.')
    await s.emote('tm_norm', 'dots')
    await line(s, NORM, 'It rescheduled itself. Twice. Nobody asked it to.', '...Well! That just means it’s dedicated.\fIt wants to do the job. Isn’t that what we all want?')
    await s.unlockPage('safety_staying_on')
    await line(s, NORM, 'Your flight’s at Gate A1, by the way. Toronto.', 'The professor booked you on it, I hear. Safe travels, {player}. Truly.')
    await s.move('tm_norm', 'up', { speed: 'walk' })
    await walkTo(s, 'tm_norm', 8, 6, true)
    s.despawn('tm_norm')
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
}
