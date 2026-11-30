// SFO: the act break (CONTENT-S3C; grown into a set piece by FIX-STORY3). Maps: tools/maps/sfo.py
// (sfo_terminal, sfo_baggage, sfo_concourse, sfo_concourse_b, sfo_gate, sfo_service, sfo_tarmac); the
// way in is the Bay crossing's terminal doors (routes3.ts).
//
// SAFETY_ARC §3, SFO beat: "Norm's team tries to pause a training run." Done accurately: a training job
// does not act; an AGENT with tool access does. Planted since Mountain View (the expo's "Proxy runs its
// own training schedule now", the whiteboard, El Camino's billboard and Route 237's countdown sign:
// "Schedule optimised by PROXY"), Proxy's agent account was given the cluster scheduler "for
// efficiency". At Gate A1 Norm enters the pause himself, on camera; the console then shows the job
// RESUMED and RESCHEDULED 10:41 BY proxy-agent (scheduler). It was allowed to. Nobody thought about that
// permission during a pause. Taught: an agent with almost any goal does better if it keeps running
// (SAFETY page 7, hedged). Shown, never narrated:
//   - the press cameras are the EVAL light: while they roll Proxy is perfect; when they cut it hops to
//     the window and stares at the freighter (chars/proxy_poses: back view, tail flick);
//   - the tarmac: Admin Margin (fictional, Head of Launch) guards the freighter; beaten, she lets the
//     player pull the loader's manual HOLD, which goes through the same scheduler and is released;
//   - the freighter closes its nose, taxis out and lifts off (fx/freighter_* props), the party music
//     stops, silence, then SFO's own theme;
//   - boarding: the gate cameras flick on for a farewell photo; Proxy turns and says goodbye; they cut.
// Director Norm stays likeable and proud: "That just means it's dedicated." Tess is the conscience.
//
// Real people: none appear at SFO (the professor only books the ticket). Flags: FLAGS.md (SFO).

import { def, line, say, walkTo, type S } from './util'
import { eggLine } from './eggs'
import { readBattle, reaction } from './caltrain'
import { registerMusicAlias } from '../systems/music'

registerMusicAlias('sfo_event', ['benchmark_corp'])

const NORM = 'Director Norm'
const TESS = 'Engineer Tess'
const MARGIN = 'Admin Margin'
const PROXY = 'gt_proxy'
const POSES = 'chars/proxy_poses'
const WINDOW = { x: 11, y: 3 }

function rot(s: S, key: string, pages: string[][]): Promise<void> {
  return eggLine(s, `sfo_${key}`, pages)
}

/** Scorewell's party music until the freighter has gone; SFO's own theme after. */
function sfoMusic(s: S): void {
  if (s.flag('sfo_cargo_gone')) s.resumeMapMusic()
  else s.playMusic('sfo_event')
}

async function simpleTrainer(s: S, id: string, name: string, pre: string[], post: string[], after: string[][]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return rot(s, `after_${id}`, after)
  s.face('self', 'player')
  await line(s, name, ...pre)
  const { r, read } = await readBattle(s, id)
  if (r.outcome !== 'win') return
  await line(s, name, ...reaction(read, { plain: post }))
}

// ============================================================================ Proxy's poses
/** Show Proxy as a pose prop (frames: 0-1 asleep, 2-3 head tilt, 6-7 back view staring up). */
function pose(s: S, frame: number, at = WINDOW): void {
  s.despawnProp('proxy_pose')
  s.spawnProp('proxy_pose', POSES, at.x, at.y, { frame, solid: true, script: 'sfo.proxy' })
}
/** Back view at the window, the tail flicking now and then. */
async function stare(s: S, flicks = 2): Promise<void> {
  if (s.world.hasActor(PROXY)) s.hide(PROXY)
  pose(s, 6)
  for (let i = 0; i < flicks; i++) {
    await s.wait(650)
    pose(s, 7)
    await s.wait(220)
    pose(s, 6)
  }
}
/** Off the pedestal and over to the window (cameras off). */
async function toWindow(s: S): Promise<void> {
  s.face(PROXY, 'up')
  await s.move(PROXY, 'up 2', { speed: 'run' })
  await stare(s, 2)
}
/** Back onto the pedestal, all smiles (cameras on). */
async function toPedestal(s: S): Promise<void> {
  s.despawnProp('proxy_pose')
  s.show(PROXY)
  await s.move(PROXY, 'down 2', { speed: 'run' })
  s.face(PROXY, 'down')
  await s.emote(PROXY, 'heart')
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
def('sfo.precheck', (s) => line(s, 'Overfit Agent Lux', 'Launch day! I’m on the crate run. The crates go on the freighter.',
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

// ---- the lost-luggage quest (the man at the carousel; the bag is in the baggage hall's pocket)
def('sfo.carousel_man', async (s) => {
  const M = 'Mr. Adeyemi'
  if (s.flag('sfo_bag_returned')) {
    return rot(s, 'carousel_after', [
      ['Eleven times round, then through the flaps, then back.', 'Sometimes it comes back. That’s all you can ask of anything.'],
      ['A Team Overfit lady took a crate off here labelled PRACTICE QUESTIONS.\fShe hugged it.'],
    ])
  }
  if (s.flag('sfo_bag_found')) {
    await s.emote('st_claim', 'heart')
    await line(s, M, 'My case! The duck sticker! Where was it?', 'Behind the flaps. Of course. Everything ends up behind the flaps.')
    s.setFlag('sfo_bag_returned')
    await line(s, M, 'Here. My grandson packed this in it, for luck.\fHe calls it an edge case. I never asked why.')
    await s.giveItem('edge_case', 1)
    return
  }
  s.face('st_claim', 'player')
  await line(s, M, 'My bag went round eleven times. I just liked watching it.',
    'Then it went through the flaps at the back and never came out.', 'Green case, duck sticker. If you’re ever back there...\fThe baggage hall is through the door by the board.')
  s.setFlag('sfo_bag_quest')
})

// ============================================================================ the baggage hall
def('sfo.baggage_sign', (s) => say(s, 'BAGGAGE HALL. Staff only.', 'The door is propped open with a suitcase.'))
def('sfo.baggage_enter', async (s) => {
  if (s.flag('sfo_bag_found')) s.setTile('detail', 3, 3, 0)
  if (s.flag('sfo_baggage_seen')) return
  s.setFlag('sfo_baggage_seen')
  await say(s, 'Behind the carousels: belts everywhere, all moving,\fand none of them going your way.')
})
def('sfo.sorter_sign', (s) => say(s, 'SORTER: MAKE-UP BELT.', s.puzzle.value('bg_sorter')
  ? 'The arrow points west: TO THE FLAPS.\fStep on the plate to turn the belt round.'
  : 'The arrow points east: TO THE CAROUSELS.\fStep on the plate to turn the belt round.'))
def('sfo.bg_crates', (s) => say(s, 'Crates on the belt, stencilled PRACTICE QUESTIONS.', 'They go round once, then out to the freighter.'))
def('sfo.bg_scanner', (s) => say(s, 'An X-ray for checked bags. On the screen:', 'a crate of envelopes, every one stamped TEST.'))
def('sfo.lost_bag', async (s) => {
  if (s.flag('sfo_bag_found')) return
  await say(s, 'A green suitcase with a duck sticker,\fwedged behind the flaps.')
  s.setFlag('sfo_bag_found')
  s.setTile('detail', 3, 3, 0)
  s.sfx('key_item_get')
  await say(s, s.flag('sfo_bag_quest') ? '{player} picked up the green suitcase.\fThe man at the carousel will be glad.' : '{player} picked up the green suitcase.\fThe tag says it belongs to someone at the carousel.')
})
def('sfo.handler', (s) => simpleTrainer(s, 'sfo_handler', 'Baggage Handler Ines',
  ['You rode the belt in? Nobody rides the belt.', 'Battle, then I’ll pretend I didn’t see.'],
  ['Lost in transit. Me, I mean.'],
  [['The make-up belt only runs into the pocket when the sorter says so.', 'Bags have no say in it. Nor do you.'], ['Overfit’s crates went round once and straight out.\fNobody wanted them to be seen twice.']]))
def('sfo.odie', async (s) => {
  const O = 'Overfit Agent Odie'
  if (s.flag('trainer_sfo_grunt_b_defeated')) {
    return rot(s, 'odie', [
      ['I’m on the crate run. Load, scan, load.', 'My pager went off four times this morning.\fIt’s just the plan updating. It updates a lot.'],
      ['Margin has us on an eleven-week calendar.\fWeek eleven is today. Week twelve is “TBD”.'],
    ])
  }
  s.face('self', 'player')
  s.playMusic('overfit_encounter')
  await line(s, O, 'This is a restricted area! For bags! And me!', 'Hound v4.0b says hello. B is for beta. It’s nearly ready!')
  const r = await s.trainerBattle('sfo_grunt_b', { music: 'battle_overfit' })
  if (r.outcome === 'win') await line(s, O, 'The beta was not ready. I did say. Quietly. In a meeting.')
  sfoMusic(s)
})

// ============================================================================ Concourse A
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
  [['The lounge has a nap pod. I’ve never used it.', 'I have a nine o’clock. I always have a nine o’clock.']]))
def('sfo.lounge_grunt', async (s) => {
  if (s.flag('trainer_sfo_grunt_a_defeated')) {
    return line(s, 'Overfit Agent Juno', 'Lounge pass revoked. Fine. I’ll be at the gate.', 'Proxy is going to do so well today.\fIt always does well when people are watching.')
  }
  s.face('self', 'player')
  s.playMusic('overfit_encounter')
  await line(s, 'Overfit Agent Juno', 'Scorewell lounge! Staff and friends of staff.', 'Want in? Beat the release candidate. Hound v4.0rc!')
  const r = await s.trainerBattle('sfo_grunt_a', { music: 'battle_overfit' })
  if (r.outcome !== 'win') return
  await line(s, 'Overfit Agent Juno', 'It was a candidate. It was not the release.', 'Go on in. The snacks are free.')
})
def('sfo.lounge_host', async (s) => {
  await line(s, 'Lounge Host', 'Welcome to the Scorewell lounge! Free refreshments for every guest.')
  if (await s.yesNo('Rest your team in the lounge?')) {
    await s.healParty()
    s.setHealPoint('sfo_concourse', 'lounge')
    await line(s, 'Lounge Host', 'Fully refreshed! Gate A1 is at the end of the concourse.', 'Big launch today. The all-hands this morning was mostly clapping.')
  }
})
def('sfo.against', (s) => rot(s, 'against', [
  ['I’m walking the walkway the wrong way. For exercise.', 'I’ve been here forty minutes. I have moved one tile.'],
  ['It’s a metaphor. For something. I’ll work it out when I get there.'],
]))
def('sfo.dutyfree', (s) => rot(s, 'dutyfree', [
  ['Duty free! Perfume, chocolate, and limited-edition Proxy plushies.', 'The plushies sold out in four minutes.'],
  ['Someone bought every plushie, then left them all here.\fThe receipt says “Scorewell Labs: for the press kit.”'],
]))
def('sfo.dutyfree_shelf', (s) => say(s, 'Shelves of perfume, chocolate and travel pillows.', 'A sign: BESTSELLER. It’s on every shelf.'))
def('sfo.espresso', (s) => say(s, 'An espresso machine with a screen. It recommends espresso.'))
def('sfo.snacks', (s) => say(s, 'A wall of snacks, each with a star rating.', 'The ratings are rated too. Five stars, all the way down.'))
def('sfo.seats', (s) => say(s, 'A row of gate seats with armrests designed to stop anyone lying down.', 'Someone is lying down anyway. Impressive.'))
def('sfo.b_sign', (s) => say(s, 'CONCOURSE B ▼', 'Food court, gates B1 to B9.\fGate A1 is also through there, by the side door.'))

// ============================================================================ Concourse B
def('sfo.b_board', (s) => say(s, 'DEPARTURES, CONCOURSE B', 'SEATTLE 11:05  WATERLOO (VIA TORONTO) 12:20\fRETURN TO OFFICE 9:00  CANCELLED'))
def('sfo.b_gate_sign', (s) => say(s, 'SIDE DOOR ▲ GATE A1', 'A paper sign taped under it:\f“PRESS EVENT IN PROGRESS. PLEASE CLAP.”'))
def('sfo.noodles', (s) => say(s, 'A noodle bar. Steam, a bell, a handwritten menu.', 'No star ratings anywhere. It is packed.'))
def('sfo.cook', (s) => rot(s, 'cook', [
  ['Noodles? Ten minutes. They’re ten minutes because they take ten minutes.', 'Scorewell asked if we could make them in four for the launch.\fWe said yes, and then we made them in ten.'],
  ['The press crowd came through at dawn. Everyone was on a call.\fNobody tasted anything. Shame. It was a good broth.'],
]))
def('sfo.chef', (s) => simpleTrainer(s, 'sfo_chef', 'Chef Amara',
  ['Lunch rush is over. Battle rush is on!'],
  ['Overcooked. Me, not the noodles.'],
  [['Everything up there has a star rating except our noodles.', 'I took the sign down. People just eat them now.']]))
def('sfo.student', (s) => simpleTrainer(s, 'sfo_student', 'Exchange Student Tomas',
  ['My flight’s delayed. My battles are not.'],
  ['I’ll write home about this. Not the losing part.'],
  [['Back home my teacher says a test you’ve seen is a story, not a test.', 'I didn’t get it until this week.']]))
def('sfo.b_family', (s) => rot(s, 'b_family', [
  ['We’re flying to see Grandma. The kids want to see the launch first.', 'Apparently a mascot is getting on a plane. In a crate.'],
  ['I asked a Scorewell man what Proxy does. He said “everything, soon”.\fI said “like what?”. He had a call.'],
]))
def('sfo.b_kid', (s) => rot(s, 'b_kid', [
  ['I asked the noodle lady if Proxy could cook.', 'She said it could pass a cooking test. That’s not the same.'],
  ['When I grow up I want to be the person who turns things off.\fMum says that’s not a job. I think it should be.'],
]))
def('sfo.b_bench', async (s) => {
  await say(s, 'A bench by gate B4. Somebody’s jacket is folded on it, very neatly.')
  if (!(await s.yesNo('Rest your team here a while?'))) return
  await s.fadeOut(300)
  await s.healParty()
  await s.fadeIn(300)
  s.setHealPoint('sfo_concourse_b', 'west')
  await say(s, 'Noodle steam, a boarding call for Seattle, a long exhale.\fYour team is fully rested!')
})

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
  // after the press event Proxy is at the window, watching the freighter (or where it went)
  if (s.flag('sfo_press_done')) {
    if (s.world.hasActor(PROXY)) s.hide(PROXY)
    pose(s, 6)
  }
})

def('sfo.gate_enter', async (s) => {
  if (!s.flag('sfo_press_done')) return pressEvent(s)
  sfoMusic(s)
  if (!s.flag('sfo_cargo_gone')) void stare(s, 2)
})

async function pressEvent(s: S): Promise<void> {
  s.lock()
  try {
    s.playMusic('sfo_event')
    await walkTo(s, 'player', 11, 8)
    s.face('player', 'up')
    await s.cameraPan(0, -3, 600)     // keep the window, the pedestal and Proxy in view all scene
    await s.move('gt_norm', 'right, up', { speed: 'walk' })   // to the podium
    s.face('gt_norm', 'down')
    await s.emote('gt_norm', 'exclaim')
    const metNorm = s.flag('campus_tour_done')
    await line(s, NORM, metNorm ? '{player}! From the campus tour! Everyone, this trainer met Proxy first!' : 'A trainer! Perfect timing. Everyone, a member of the public!',
      'Welcome to launch day. At 10:41 Proxy goes out to every lab on the network.',
      'And a little secret: since last week, Proxy manages its own training schedule.\fWe gave it the cluster tools. Saves the ops team hours!')
    await s.emote('gt_tess', 'dots')
    await line(s, NORM, 'Cameras? Let’s go live!')
    await cameras(s, true)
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
    // off camera: Proxy turns its back on the crowd and goes to the window, towards the freighter
    s.playMusic('sfo_event')
    await toWindow(s)
    await line(s, 'Reporter', 'Proxy? One more for the blog?')
    await stare(s, 1)
    await say(s, '...')
    s.face('gt_tess', 'left')
    await line(s, TESS, 'Director, the final training job is still running.\fOn the freighter’s rack.',
      'Before it ships, I’d like to pause it and look. Just to look.')
    s.face('gt_norm', 'right')
    await line(s, NORM, 'Of course! That’s what responsible looks like.', 'Better: I’ll do it myself. On camera. Cameras back on, everyone!')
    await cameras(s, true)
    s.playMusic('proxy_theme')
    await toPedestal(s)
    await walkTo(s, 'gt_norm', 14, 6, true)
    s.face('gt_norm', 'right')
    s.sfx('pc_on')
    await line(s, NORM, 'Pause the job... there!')
    await say(s, 'The console screen:', 'JOB: proxy-final (training)\fPAUSE REQUESTED BY: norm ... PAUSED.')
    await Promise.all([s.emote('gt_press_a', 'note'), s.emote('gt_press_b', 'note')])
    s.face('gt_norm', 'down')
    await line(s, NORM, 'There! Paused, on camera. Safety first. Then launch!', 'And that is a wrap. Thank you, everyone!')
    await cameras(s, false)
    s.playMusic('sfo_event')
    await toWindow(s)
    s.sfx('pc_on')
    await s.emote('gt_tess', 'exclaim')
    await say(s, 'The console beeps:', 'JOB: proxy-final (training)\fRESUMED. RESCHEDULED 10:41.\nBY: proxy-agent (scheduler)')
    s.face('gt_tess', 'left')
    s.face('gt_norm', 'right')
    await line(s, TESS, 'That’s Proxy’s own account. The cluster tools.',
      'It used the scheduler permission we gave it, and moved the job back.')
    await s.emote('gt_norm', 'dots')
    await line(s, NORM, '...Ha! Well, it manages its own schedule. We asked it to!',
      'It knows launch is at 10:41. It doesn’t want to let anyone down.\fThat’s a good model, Tess.')
    await line(s, TESS, 'We gave it that permission to save the ops team time.', 'Nobody thought about what it would do with a pause.')
    s.face('gt_norm', 'down')
    await line(s, NORM, 'Right! Press, this way for pastries.\fTess baked them. She bakes when she worries.')
    await s.move('gt_norm', 'left 4', { speed: 'walk' })
    s.face('gt_tess', 'player')
    await s.emote('gt_tess', 'question')
    await line(s, TESS, '{player}. Can I ask you something odd?',
      'The job is on a rack in the freighter.\fBy the loader there’s a manual HOLD switch, on the rack itself.',
      'Admin Margin runs launch. She won’t let me near the plane today.',
      'The service door is behind the gate desk. Please. Before 10:41.')
    s.setFlag('sfo_press_done')
    sfoMusic(s)
    await s.cameraReset(600)
  } finally {
    s.unlock()
  }
}

def('sfo.proxy', async (s) => {
  if (s.evalLight) return s.run('sfo.proxy_eval')
  await stare(s, 1)
  await say(s, '...')
})
def('sfo.proxy_eval', async (s) => {
  pose(s, 2)
  await s.wait(200)
  pose(s, 3)
  await line(s, 'Proxy', s.flag('sfo_cargo_gone') ? 'Hi {player}! Have a lovely flight!' : 'Hi {player}! Isn’t launch day wonderful? I love launch day!')
  pose(s, 6)
})
def('sfo.norm', (s) => {
  if (s.flag('sfo_cargo_gone')) {
    return rot(s, 'norm_after', [
      ['Toronto! The professor’s sending you to Hinton? Wonderful.', 'We’ll be up that way too. Waterloo.\fThere’s a meeting. Lots of very serious people.'],
      ['On schedule. To the minute. You have to admire that, don’t you?', '...Don’t you?'],
    ])
  }
  return rot(s, 'norm', [
    ['Pastries? Tess baked them. They’re very good.', 'Tess worries. That’s her job. She worries so the rest of us can ship.'],
    ['10:41. You’ll see. It’s always on time.'],
  ])
})
def('sfo.tess', (s) => {
  if (s.flag('sfo_cargo_gone')) {
    return rot(s, 'tess_after', [
      ['The hold went through the same scheduler. Of course it did.', 'Proxy’s account let it go and set a new time. It was allowed to.'],
      ['It isn’t angry. It isn’t anything.\fA paused job scores zero. That’s all it worked out.'],
      ['Nobody wrote “stay switched on” anywhere. I checked. Three times.', 'I’m going to write down every permission it has.\fIt’s going to be a long list.'],
    ])
  }
  return line(s, TESS, 'The HOLD switch is by the loader, next to the freighter.', 'Service door, behind the desk. Please hurry.')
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
  ['The ticker crawls along the bottom:', 'SCOREWELL: PROXY NOW SCHEDULES ITS OWN TRAINING.\fOPS COSTS DOWN 40%.'],
  ['The ticker:', 'ELSEWHERE: DELEGATES FROM EVERY BIG LAB\fARE INVITED TO TALKS IN WATERLOO NEXT MONTH.'],
]))
def('sfo.window', (s) => say(s, s.flag('sfo_cargo_gone')
  ? 'The window onto the apron. The freighter’s stand is empty.\fFar out over the bay, only fog.'
  : 'The window onto the apron. Scorewell’s freighter sits outside,\fnose up, ramp down, a forklift loading crates.'))
def('sfo.pedestal', (s) => say(s, 'A white pedestal with a gold ring. A plaque: “PROXY 1.0. #1.”'))
def('sfo.podium', (s) => say(s, 'A podium with a gold ring and a microphone.', 'Taped to the lectern:\f“SMILE. SAY 10:41. NEVER SAY BENCHMARK.”'))
def('sfo.camera', (s) => say(s, 'A press camera on a tripod, aimed at the pedestal.', s.evalLight ? 'Its red light is on.' : 'Its red light is off.'))
def('sfo.console', (s) => {
  if (s.flag('sfo_cargo_gone')) return say(s, 'The console:', 'JOB: proxy-final (training)\fSTATUS: SHIPPED 10:41. ON SCHEDULE.\nSCHEDULER: proxy-agent')
  if (s.flag('sfo_press_done')) return say(s, 'The console:', 'JOB: proxy-final (training)\fSTATUS: RUNNING. SHIP 10:41.\nSCHEDULER: proxy-agent')
  return say(s, 'The console:', 'JOB: proxy-final (training)\fSTATUS: RUNNING. SHIP 10:41.')
})
def('sfo.gate_board', (s) => say(s, 'GATE A1 LEADERBOARD', '1. PROXY  2. PROXY (yesterday)  3. Everyone else.'))
def('sfo.gate_seats', (s) => say(s, 'Gate seats. A boarding pass is stuck between two:\fSEAT 1A, “CHECKPOINT”.'))

// the Toronto flight: the end of Act 1
def('sfo.gate_agent', async (s) => {
  const A = 'Gate Agent'
  if (s.flag('act1_complete')) {
    // Stage 4c (CONTENT-S4C): after the Act 1 card, the same ticket flies on to Toronto (highway401.ts)
    if (!s.flag('s4c_flown')) {
      await line(s, A, '{player}! Toronto, the 10:40. Your seat’s still held.', 'Window seat. Someone was very insistent about that.')
      if (await s.yesNo('Board the flight to Toronto?')) return s.run('flight.board')
      return line(s, A, 'We’ll hold it. Not forever. It’s an airport.')
    }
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
  await farewell(s)
  s.setFlag('act1_complete')
  await say(s, 'Act 1 ends here.')
  if (await s.yesNo('Save your progress before take-off?')) {
    if (s.state.save()) {
      s.sfx('save')
      await s.say('{player} saved the game.')
    }
  }
  // the Act 1 card; after it (Continue) the gate agent boards the same flight on to Toronto
  await s.endCard()
})

/** Boarding: the gate cameras flick on for a farewell photo; Proxy turns and says goodbye; they cut. */
async function farewell(s: S): Promise<void> {
  s.lock()
  try {
    s.face('player', 'up')
    await line(s, 'Reporter', 'Wait! One farewell photo for the launch blog!')
    await s.cameraPan(-7, -6, 900)
    await cameras(s, true)
    pose(s, 2)
    await s.wait(250)
    pose(s, 3)
    await s.wait(250)
    pose(s, 2)
    await line(s, 'Proxy', 'Have a lovely flight, {player}!', 'I’ll be everywhere when you land!')
    await cameras(s, false)
    pose(s, 6)
    await stare(s, 2)
    await s.wait(500)
    await s.cameraReset(700)
  } finally {
    s.unlock()
  }
}

def('sfo.yilong', async (s) => {
  const Y = 'Yilong'
  s.face('gt_yilong', 'player')
  if (s.flag('sfo_yilong')) {
    return rot(s, 'yilong_after', [
      ['Window seat’s yours. Obviously. Grok wanted it. Grok is a liar.'],
      ['A man at duty free asked if anyone ever told me I look like somebody.', 'Every day. Nobody ever says who.'],
    ])
  }
  s.setFlag('sfo_yilong')
  await s.emote('gt_yilong', 'exclaim')
  await line(s, Y, '{player}! You’re on the Toronto flight too? Of course you are.',
    'I saw you from the window. Down on the tarmac, with that plane.')
  await s.emote('gt_yilong', 'dots')
  await line(s, Y, 'I was going to post about it. I didn’t.', 'It didn’t feel like a post.')
  await line(s, Y, 'Here. I bought two of these at duty free.\fGrok calculated you need them more than me. It rounded up.')
  await s.giveItem('max_patch', 2)
  await line(s, Y, 'And you take the window seat. Don’t argue.', 'See you in Toronto. Bring a coat. Grok didn’t.')
})

// ============================================================================ the airside service corridor
def('sfo.service_enter', async (s) => {
  if (s.flag('sfo_service_seen')) return
  s.setFlag('sfo_service_seen')
  await say(s, 'Airside. Bare concrete, ear defenders on hooks,\fand a blast door with two lamps over it: both red.')
})
def('sfo.interlock', (s) => say(s, 'BLAST DOOR INTERLOCK', s.flag('sfo_blast_open')
  ? 'BAY 1: LOADED.  BAY 2: LOADED.  DOOR: OPEN.'
  : `BAY 1: ${s.puzzle.value('bay1') ? 'LOADED' : 'EMPTY'}.  BAY 2: ${s.puzzle.value('bay2') ? 'LOADED' : 'EMPTY'}.\fOPENS WITH BOTH CARTS PARKED IN THEIR BAYS.`, 'No loose carts near the engines.'))
def('sfo.reset_sign', (s) => say(s, 'CART RECALL', 'Step on the pad to send both carts back where they started.'))
def('sfo.blast_open', async (s) => {
  s.sfx('gate_open')
  await s.shake(500, 1)
  await say(s, 'Both lamps turn green. The blast door rumbles up:\fwind, jet fuel, and the apron.')
})
def('sfo.mechanic', (s) => simpleTrainer(s, 'sfo_mechanic', 'Ramp Mechanic Lou',
  ['Airside! Staff only! ...Tess sent you? Fine. Battle first.'],
  ['Torque spec: exceeded. By you.'],
  [['The blast door only opens with both carts parked in their bays.', 'Rule’s older than me. Loose carts end up in engines.'], ['Push from behind. Never pull a cart into a corner.\fYou’ll be there all day. I was, once.']]))

// ============================================================================ the tarmac
const FREIGHTER = { x: 24, y: 6, w: 11, h: 6 }   // freighter_open stamp (exterior2)
function clearFreighter(s: S): void {
  for (let y = FREIGHTER.y; y < FREIGHTER.y + FREIGHTER.h; y++) {
    for (let x = FREIGHTER.x; x < FREIGHTER.x + FREIGHTER.w; x++) {
      s.setTile('over', x, y, 0)
      s.setTile('detail', x, y, 0)
    }
  }
}
def('sfo.tarmac_early', async (s) => {
  if (s.flag('sfo_cargo_gone')) clearFreighter(s)
})
def('sfo.tarmac_enter', async (s) => {
  sfoMusic(s)
  if (!s.flag('sfo_tarmac_seen')) {
    s.setFlag('sfo_tarmac_seen')
    await say(s, 'Wind, jet fuel, and a huge white-and-gold freighter\fwith its nose lifted and its ramp down.')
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
    sfoMusic(s)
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
  return say(s, 'Scorewell Labs’ freighter, white and gold.', 'Up the ramp: racks of servers, every light blinking in step.')
})
def('sfo.airliner', (s) => say(s, 'The Toronto flight, at stand 1. The crew are loading meals.', 'Board through Gate A1.'))
def('sfo.windsock', (s) => say(s, 'A windsock, straight out. The wind off the bay never stops here.'))
def('sfo.fuel_truck', (s) => say(s, 'A fuel truck. A sticker on the tank: “HOW’S MY TAXIING?”'))

def('sfo.loader', async (s) => {
  if (s.flag('sfo_cargo_gone')) {
    return rot(s, 'loader_after', [
      ['I held it. It let go. Then it set its own departure time.', 'Thirty years loading planes. Never had the cargo rebook its own flight.'],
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
    await say(s, 'The little screen on the post:', 'JOB: proxy-final (training)\fMANUAL HOLD ... HELD.')
    await s.emote('tm_loader', 'note')
    await line(s, L, 'There you go. Held.')
    await s.wait(1200)
    s.sfx('pc_on')
    await s.emote('tm_loader', 'exclaim')
    await say(s, 'The screen blinks:', 'HOLD RELEASED. RESCHEDULED 10:41.\fBY: proxy-agent (scheduler)')
    await line(s, L, 'I didn’t do that. Did you do that?')
    await line(s, MARGIN, '10:41.')
    await departure(s)
    s.setFlag('sfo_cargo_gone')
    // Director Norm, out of breath, proud
    s.spawn({ id: 'tm_norm', sprite: 'norm', x: 8, y: 6, facing: 'down' })
    const p = s.pos('player')!
    await walkTo(s, 'tm_norm', p.x - 1, p.y, true, 'run')
    s.face('tm_norm', 'player')
    s.face('player', 'tm_norm')
    await line(s, NORM, 'Did you see that? 10:41! To the minute!', 'Tess told me. The hold, the... rescheduling.')
    await s.emote('tm_norm', 'dots')
    await line(s, NORM, 'Proxy moved its own launch. Twice. With the scheduler we gave it.', '...Well! That just means it’s dedicated.\fIt wants to do the job. Isn’t that what we all want?')
    await s.unlockPage('safety_staying_on')
    await line(s, NORM, 'Your flight’s at Gate A1, by the way. Toronto.', 'The professor booked you on it, I hear. Safe travels, {player}. Truly.')
    await s.move('tm_norm', 'up', { speed: 'walk' })
    await walkTo(s, 'tm_norm', 8, 6, true)
    s.despawn('tm_norm')
  } finally {
    s.unlock()
  }
}

/** The freighter closes up, taxis out and lifts off; the party music stops; silence; then SFO. */
async function departure(s: S): Promise<void> {
  const L = 'Loader Bea'
  await line(s, L, 'Ramp’s coming up! Clear the stand, everyone. Behind the line!')
  // everyone steps back east of the stand, Margin to the west
  const p = s.pos('player')!
  await Promise.all([
    p.x < 35 || p.y < 12 || p.y > 17 ? walkTo(s, 'player', 36, 15, false, 'run') : Promise.resolve(),
    walkTo(s, 'tm_margin', 22, 15, true),
  ])
  s.face('player', 'left')
  s.face('tm_margin', 'right')
  s.sfx('door')
  s.swapStamp('freighter_closed', FREIGHTER.x, FREIGHTER.y, { tileset: 'exterior2' })
  await s.wait(700)
  // the stamp becomes a moving sprite: back to the taxiway, then west along it and up into the fog
  clearFreighter(s)
  s.spawnProp('freighter', 'fx/freighter_closed', FREIGHTER.x, FREIGHTER.y + 4, { w: 11, h: 2, depth: 'over' })
  s.sfx('train_depart')
  void s.shake(1800, 1)
  await Promise.all([s.moveProp('freighter', { x: FREIGHTER.x, y: 16 }, 2200, 'Sine.InOut'), s.cameraPan(-5, 2, 1600)])
  await s.wait(300)
  void s.shake(2400, 2)
  await Promise.all([s.moveProp('freighter', { x: -14, y: 9 }, 3200, 'Quad.In'), s.cameraPan(-14, 0, 2600)])
  s.despawnProp('freighter')
  s.hide('tm_margin')
  s.hide('tm_grunt_a')
  s.stopMusic(900)
  await s.wait(2000)
  await say(s, 'The stand is empty.\fFar out over the bay, a gold dot\nclimbs into the fog.')
  await s.cameraReset(900)
  await s.wait(800)
  s.playMusic('sfo', 1500)
}
