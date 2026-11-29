// Stage 3 routes (CONTENT-S3C): El Camino Real (Menlo Park -> Palo Alto), Route 237 (Palo Alto ->
// Mountain View) and its flood culvert, and the Bay crossing (Mountain View -> SFO). Maps:
// tools/maps/routes3.py. The SFO act break is in sfo.ts.
//
// El Camino: a boulevard route. The bike lane is a straight shortcut south, but the robotaxi waits
// in it, very politely, until you ask it to pull over. The strip-mall founders' sight lines cross the
// forecourt; Oak Grove Park and the Seed Library are optional pockets (the gardener opens her gate
// for a trainer who SAMPLEs her seed bed: rare grass inside); the terraced hill's ledges are the
// shortcut south and, with BACKPROP, the shortcut back north.
//
// Route 237: Research Park, the bayshore marsh, the salt ponds, the shoreline. Team Overfit's patrol
// is hauling the crates from the Palo Alto TEST wing (relabelled "PRACTICE QUESTIONS"); they leave two
// on the boardwalk: EMBED slides them down the dock spur to the crate already there (like attracts
// like). The launch countdown sign ticks down a day on every visit. The flood culvert (optional, dark):
// four valves, the rule chalked under the one lit grate, ELIZA in an old terminal.
//
// The Bay crossing: the shoreline park and the fishing pier, the causeway in the fog, the mid-bay
// rest stop (a nurse with the mobile Model Center van; the view north), the broken span (rough water:
// NORMALIZE rafts across), the east span, the SFO curb.
//
// Flags: FLAGS.md (Stage 3 routes section).

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { readBattle, reaction, type BattleRead } from './caltrain'
import { LINKS, location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'

// ============================================================================ music, town map
// Fallbacks only: AUDIO ships el_camino / route_237 / bay_crossing / sfo tracks (aliases cover a build without them).
registerMusicAlias('el_camino', ['route_101'])
registerMusicAlias('route_237', ['caltrain_line', 'route_101'])
registerMusicAlias('bay_crossing', ['route_101'])
registerMusicAlias('sfo', ['station'])

registerLocation({ id: 'el_camino', name: 'El Camino Real', region: 'peninsula', kind: 'route', x: 66, y: 110, zones: ['EL CAMINO REAL', 'OAK GROVE PARK', 'SEED LIBRARY'], maps: ['el_camino'], blurb: 'The old royal road, now with bike lanes.' })
registerLocation({ id: 'route_237', name: 'Route 237', region: 'peninsula', kind: 'route', x: 75, y: 122, zones: ['ROUTE 237', 'RESEARCH PARK', 'SALT PONDS'], maps: ['route_237', 'culvert_237'], blurb: 'Office parks, salt ponds and a marsh.' })
registerLocation({ id: 'bay_crossing', name: 'Bay Crossing', region: 'peninsula', kind: 'route', x: 88, y: 110, zones: ['BAY CROSSING', 'SHORELINE PARK', 'MID-BAY REST STOP'], maps: ['bay_crossing'], blurb: 'A causeway over the bay, in the fog.' })
{
  // SFO sits across the bay from Mountain View (the town map is schematic)
  const sfo = location('sfo')
  if (sfo) registerLocation({ ...sfo, x: 92, y: 96, zones: [...(sfo.zones ?? []), 'SFO CONCOURSE', 'GATE A1', 'SFO TARMAC'], maps: [...(sfo.maps ?? []), 'sfo_terminal', 'sfo_concourse', 'sfo_gate', 'sfo_tarmac'] })
  // the route legs replace the direct rail links between the towns
  const swap = (from: string, to: string, via: string): void => {
    const i = LINKS.findIndex((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))
    if (i >= 0) LINKS.splice(i, 1)
    LINKS.push({ from, to: via }, { from: via, to })
  }
  swap('menlo_park', 'palo_alto', 'el_camino')
  swap('palo_alto', 'mountain_view', 'route_237')
  swap('caltrain', 'sfo', 'bay_crossing')
  const i = LINKS.findIndex((l) => l.from === 'caltrain' && l.to === 'bay_crossing')
  if (i >= 0) LINKS[i] = { from: 'mountain_view', to: 'bay_crossing' }
}

/** Next entry of `pages` on each talk (counter flag `egg_r3_<key>`). */
function rot(s: S, key: string, pages: string[][]): Promise<void> {
  return eggLine(s, `r3_${key}`, pages)
}

/**
 * A route trainer: pre-battle lines, then a post-battle line picked from what the player did (no
 * damage, switched, used an item, someone fainted). Talking again gives `after`.
 */
async function routeTrainer(s: S, id: string, name: string, pre: string[],
  post: Partial<Record<keyof BattleRead, string[]>> & { plain: string[] }, after: string[][]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await rot(s, `after_${id}`, after.map((p) => p.map((t) => t)))
    return
  }
  s.face('self', 'player')
  await line(s, name, ...pre)
  const { r, read } = await readBattle(s, id)
  if (r.outcome !== 'win') return
  await line(s, name, ...reaction(read, post))
}

// ============================================================================ EL CAMINO REAL
const TAXI = { lane: { x: 29, y: 20 }, bay: { x: 32, y: 33 } }

/** Lift the robotaxi (robotaxi_ns, facing down the lane) and its cone out of the lane; park it in the bay. */
async function parkTaxi(s: S): Promise<void> {
  for (let i = -1; i < 2; i++) {
    s.setTile('over', TAXI.lane.x + i, TAXI.lane.y, 0)
    s.setTile('detail', TAXI.lane.x + i, TAXI.lane.y + 1, 0)
  }
  s.setTile('detail2', TAXI.lane.x - 1, TAXI.lane.y + 1, 0)
  s.swapStamp('robotaxi', TAXI.bay.x, TAXI.bay.y, { tileset: 'exterior' })
}

def('ec.enter_early', async (s) => {
  if (s.flag('ec_taxi_moved')) await parkTaxi(s)
})

def('ec.enter', async (s) => {
  s.setFlag('visited_el_camino')
})

def('ec.bell', (s) => rot(s, 'bell', [
  ['A bronze bell on a shepherd’s crook, by the roadside.\fA plaque: EL CAMINO REAL. The old road between the missions.'],
  ['You tap the bell. It rings once, low.\fA cyclist rings back. The road has opinions.'],
]))
def('ec.poster', (s) => say(s, 'A poster column. The newest poster:', 'PROXY v14. “Updated on the walk from Menlo Park.”'))
def('ec.poster_pa', (s) => say(s, 'A poster pasted over a bus timetable:', 'PROXY v16. “Now passing tests it hasn’t seen yet.”\fSomeone has written “HOW?” underneath, in pencil.'))
def('ec.route_sign', (s) => say(s, 'EL CAMINO REAL  ▼ Palo Alto', 'Bike lane: straight through.\fPedestrians: please enjoy the scenic route.'))
def('ec.pa_sign', (s) => say(s, 'PALO ALTO ▼  City limits.', 'Below, a smaller plaque: “Please mind the geese. They were here first.”'))
def('ec.billboard', (s) => rot(s, 'billboard', [
  ['A billboard: SCOREWELL LABS. PROXY TOPS EVERY CHART.', 'The small print: “Launching soon. Very soon. Sooner than that.”'],
  ['The billboard’s bar chart has been repainted three times.\fEvery bar has the same name on it.'],
  ['New small print, pasted on this week:', '“Training schedule optimised by PROXY.”', 'Underneath: “Fewer meetings. More launches.”'],
]))
def('ec.cafe', (s) => say(s, 'A cafe. The door is locked. A sign:', '“Closed for a fine-tune. Back at 9:41. (Ish.)”'))
def('ec.garage', (s) => rot(s, 'garage', [
  ['PIVOT PARTNERS: Coworking for founders between ideas.', 'The door is locked. A note: “Pivoted. Back soon, as something else.”'],
  ['Through the glass: forty beanbags, one whiteboard.\fThe whiteboard says “IDEA?” in very large letters.'],
]))
def('ec.food_truck', (s) => rot(s, 'truck', [
  ['A taco truck. The menu is sorted by a recommender system.', 'Every customer is recommended the same taco.\fIt is, to be fair, a very good taco.'],
  ['“TODAY’S SPECIAL: the context window.”\fIt’s a tortilla. A big one.'],
]))
def('ec.bench', (s) => say(s, 'A bench with a plaque:', '“For everyone who waited here for a robotaxi.”', '“It’s coming. It’s being very careful.”'))
def('ec.crates', (s) => say(s, 'Stacked crates behind the shops. One is marked FRAGILE: VIBES.'))

def('ec.taxi', async (s) => {
  if (s.flag('ec_taxi_moved')) {
    const p = s.pos('player')
    if (p && p.x >= TAXI.bay.x) {
      return rot(s, 'taxi_parked', [
        ['The robotaxi waits in the loading bay, hazards blinking politely.', '“THANK YOU FOR YOUR PATIENCE. I AM WAITING FOR A PASSENGER.”'],
        ['A small screen on the dash: “PASSENGER RATING: 5 STARS”.\fNobody has ever ridden in it.'],
      ])
    }
    return say(s, 'Faint tyre marks in the bike lane.\fThe robotaxi pulled over into the loading bay.')
  }
  const at = s.pos('player')
  if (at && at.x >= TAXI.bay.x) {
    await say(s, 'A loading bay off the bike lane. A sign: LOADING ONLY. NO WAITING.', 'Nobody has ever loaded anything here.')
    return
  }
  s.sfx('pc_on')
  await say(s, 'A driverless taxi, stopped dead in the bike lane,\fwith a traffic cone set out beside it.')
  await line(s, 'Robotaxi', 'HELLO. I AM WAITING FOR A PASSENGER.', 'I HAVE BEEN WAITING SINCE BREAKFAST.\fI PUT OUT A CONE. SAFETY IS MY FIRST PRIORITY.')
  const i = await s.choice('What do you say?', ['Could you pull over?', 'Where to?', 'Nothing'])
  if (i === 1) {
    await line(s, 'Robotaxi', 'I GO WHERE MY PASSENGER GOES.', 'MY PASSENGER IS NOT HERE. SO I GO NOWHERE. VERY SAFELY.')
    return
  }
  if (i !== 0) {
    await line(s, 'Robotaxi', 'UNDERSTOOD. CONTINUING TO WAIT.')
    return
  }
  await line(s, 'Robotaxi', 'OF COURSE. THANK YOU FOR ASKING.', 'CHECKING MIRRORS. CHECKING MIRRORS AGAIN. INDICATING.')
  s.sfx('select')
  await s.fadeOut(400)
  s.setFlag('ec_taxi_moved')
  await parkTaxi(s)
  await s.wait(300)
  await s.fadeIn(400)
  await say(s, 'The robotaxi has pulled into the loading bay.\fThe bike lane is clear.')
  s.sfx('pc_off')
})

def('ec.walker', (s) => rot(s, 'walker', [
  ['I walk El Camino every morning. Menlo to Palo Alto.', 'The bike lane is faster. If the robotaxi moves.\fIt only moves if you ask nicely. Most people don’t ask.'],
  ['This road is older than every company on it.\fIt’ll be here after them too. Roads are patient.'],
]))
def('ec.rider', (s) => rot(s, 'rider', [
  ['I booked a robotaxi forty minutes ago. It says it’s “nearby”.', 'It’s been nearby for forty minutes.'],
  ['I could walk. But then the app wins.'],
]))

def('ec.rae', (s) => routeTrainer(s, 'ec_cyclist', 'Cyclist Rae',
  ['Bike lane! You’re in it!', 'Rule of the lane: you battle, or you yield. Nobody yields.'],
  { flawless: ['Not a scratch? Okay, you can have the lane.'], switched: ['You swapped mid-race. Like changing gear. Smooth.'], plain: ['Fine. Lane’s yours. Mind the robotaxi.'] },
  [['The robotaxi down there has been parked in my lane all morning.', 'It’ll move if you ask. It loves being asked.'], ['Gemini Flash is fast. Mistral Medium is faster in a headwind.\fThere is always a headwind.']]))

def('ec.kit', (s) => routeTrainer(s, 'ec_founder', 'Founder Kit',
  ['Ten seconds! It’s like a ride-share, but for LLMMON battles.', 'You need a battle; I have a battle. Disruption!'],
  { flawless: ['Zero damage. Can I put that on a slide?'], usedItem: ['You spent an item mid-fight. That’s burn rate. I respect burn rate.'], plain: ['Okay. Pivot. Battles as a service? No? Okay.'] },
  [['Bram’s my investor. He’s backed every one of my pivots.', 'He says the next one is “the one”. He says that every time.'], ['My team is a Llama and a Phi. Open weights and a textbook.\fVery capital efficient.']]))

def('ec.bo', (s) => routeTrainer(s, 'ec_investor', 'Angel Investor Bram',
  ['You look pre-revenue. Let’s see your traction.'],
  { flawless: ['I’m writing you a term sheet. Don’t read it.'], plain: ['Strong team. Weak moat. I’d still take a meeting.'] },
  [['I only back things that cite their sources.', 'Command R always does. Kit, sometimes.'], ['Everyone on this road is building something.\fHalf of it is the same thing. That’s the market.']]))

def('ec.dan', (s) => routeTrainer(s, 'ec_jogger', 'Jogger Dan',
  ['Lap eleven of the pond! Can’t stop! Battle while jogging!'],
  { switched: ['Swapping out mid-lap. Like a relay. Nice.'], fainted: ['Pace yourself. Lap one is the easy one.'], plain: ['Out of breath. Good battle. Lap twelve!'] },
  [['Momentum keeps going the way it was already going.', 'So do I. That’s why I can’t stop.'], ['The kid by the pond counts the ducks.\fThe ducks don’t like being counted.']]))
def('ec.duck_kid', (s) => rot(s, 'duck', [
  ['I’m counting the ducks. Seven. No, six. One went under.', 'Do ducks count if you can’t see them?'],
  ['There’s something shiny in the reeds by the pond.\fThe ducks are guarding it. Badly.'],
]))
def('ec.reeds', (s) => say(s, 'Tall cattails at the pond’s edge. A duck glares at you.'))
/** A bench that rests the team and becomes the white-out point (like the Bayshore Halt bench). */
async function restBench(s: S, text: string, map: string, spawn: string, after: string): Promise<void> {
  if (!(await s.yesNo(text))) return
  await s.fadeOut(300)
  await s.healParty()
  await s.fadeIn(300)
  s.setHealPoint(map, spawn)
  await say(s, after)
}
def('ec.park_bench', async (s) => {
  await say(s, 'A park bench. A plaque:', '“OAK GROVE PARK. Older than the road.\nMuch older than the startups.”')
  await restBench(s, 'Rest here a while under the oak?', 'el_camino', 'park', 'Ducks, shade, the hum of El Camino.\fYour team is fully rested!')
})

// the Seed Library: the gardener opens her gate for a trainer who can SAMPLE her seed bed
def('ec.garden_sign', (s) => say(s, 'SEED LIBRARY. Borrow a seed, return a plant.', 'Rare plants, rare LLMMON. Gate kept by the gardener.'))
def('ec.gardener', async (s) => {
  const G = 'Gardener June'
  if (s.flag('ec_garden_open')) {
    return rot(s, 'gardener', [
      ['The rare patch is all yours. Mind the shy ones.', 'They only come out for trainers who know what to expect.'],
      ['You sampled before you stepped in. That’s the whole trick of a seed library:\fknow what’s in the packet before you plant it.'],
    ])
  }
  await line(s, G, 'This is the Seed Library. Inside: the rarest grass on El Camino.',
    'I only open the gate for trainers who know\fwhat lives in a patch before they walk in.')
  if (!s.skillUnlocked('sample')) {
    await line(s, G, 'Shannon in Menlo Park teaches a trick called SAMPLE.\fCome back when you can do it.')
    return
  }
  if (!(await s.yesNo('“Show me. SAMPLE my seed bed, right here.”'))) {
    await line(s, G, 'Whenever you’re ready. The seeds aren’t going anywhere. That’s rather the point.')
    return
  }
  await s.useSkill('sample')
  s.face('self', 'player')
  await s.emote('self', 'heart')
  await line(s, G, 'There. You rolled the odds before you met the creature.', 'That’s a trainer who reads the grass. Come in.')
  s.sfx('gate_open')
  s.setFlag('ec_garden_open')
  s.puzzle.setVar('garden', true)
  await say(s, 'The garden gate swings open.')
})
def('ec.seed_librarian', async (s) => {
  if (!s.flag('ec_seed_gift')) {
    await line(s, 'Seed Librarian', 'A new member! Every member gets a seed packet.', 'This one grows into a Clarity Berry. Give it to an LLMMON to hold.')
    await s.giveItem('clarity_berry', 1)
    s.setFlag('ec_seed_gift')
    return
  }
  await rot(s, 'seedlib', [
    ['We catalogue every seed by what it grows into, not by its name.', 'Same as the library in Palo Alto, I hear. Books by meaning.'],
    ['The shy LLMMON in our patch? A Claude Haiku, some say.\fShort answers. Very short. Seventeen syllables, roughly.'],
  ])
})
def('ec.seed_drawers', (s) => say(s, 'Little wooden drawers of seed packets, labelled in tidy pencil.', 'TOMATO. SQUASH. “???” (DO NOT PLANT).'))
def('ec.ama', (s) => routeTrainer(s, 'ec_scholar', 'Grad Student Ama',
  ['Shh. I’m reading a paper in the grass.', 'It says words that mean the same thing sit close together.\fLike us, right now. Battle!'],
  { flawless: ['Reviewer 2 would have been gentler.'], plain: ['Rejected. Fair review, though.'] },
  [['King minus man plus woman is queen. Mostly.', 'Sometimes it’s “monarch”. Close enough to count.'], ['I hide in the grass to read. Nobody bothers a grad student in tall grass.\fExcept trainers. Constantly.']]))

def('ec.terrace_sign', (s) => say(s, 'THE TERRACES.', 'Hop down: the quick way south.\fComing back? Only BACKPROP hops up. Or take the long way round.'))
def('ec.gus', (s) => routeTrainer(s, 'ec_hiker', 'Hiker Gus',
  ['Taking the long way round the hill? Good. Me too.', 'The terraces are for people in a hurry.'],
  { fainted: ['Rest at the next Model Center. Hills are long.'], plain: ['Downhill, like my battle.'] },
  [['Coming back north? Hop UP the terraces with Backprop.', 'It skips my loop. And me.'], ['There’s a little shelf on the west side of the hill.\fYou can only get onto it from below.']]))

def('ec.noor', (s) => routeTrainer(s, 'ec_student_a', 'Student Noor',
  ['Study group! Raj and I quiz everyone who walks by.'],
  { flawless: ['Full marks. Raj is going to be insufferable.'], plain: ['Okay. You studied.'] },
  [['Raj watches the other side of the road.', 'If you’re clever you can slip between us. Nobody’s clever.']]))
def('ec.raj', (s) => routeTrainer(s, 'ec_student_b', 'Student Raj',
  ['Pop quiz! One question. It’s a battle.'],
  { flawless: ['A hundred percent. On a test you’d never seen. Impressive.'], plain: ['You passed. Noor will say she quizzed you first.'] },
  [['A hidden layer means the answer isn’t on the surface.', 'Neither is the trick to getting past us.']]))
def('ec.bus_stop', (s) => say(s, 'A bus shelter. The timetable:', '22: EVERY 15 MIN. (ASPIRATIONAL)'))
def('ec.bus_rider', (s) => rot(s, 'busrider', [
  ['The bus is late. The robotaxi is waiting. The bike lane is full.', 'I’m going to walk. Like an ancestor.'],
  ['Palo Alto’s just past the hedge.\fThe library there sorts books by meaning.', 'I went in for a cookbook. I came out with a poem.'],
]))

// ============================================================================ ROUTE 237
const VISITS = 'r237_visits'

/** The tidal channel over the footbridge drains with the culvert (or for anyone already past it). */
function bridgeClear(s: S): boolean {
  return s.flag('r237_bridge_clear') || s.flag('visited_mountain_view') || s.hasBadge('normal') || s.flag('act1_complete')
}
const BRIDGE: Array<[number, number]> = [[27, 72], [28, 72], [27, 73], [28, 73]]
def('r237.enter_early', (s) => {
  if (!bridgeClear(s)) for (const [x, y] of BRIDGE) s.setTile('detail', x, y, (x + y) % 2 ? 'exterior:rough_water' : 'exterior:rough_water_b')
})
def('r237.flood_sign', (s) => bridgeClear(s)
  ? say(s, 'FOOTBRIDGE OPEN.', 'Under it, a fresh note:\f“Pump running again. Thank you, whoever you were.”')
  : say(s, 'FOOTBRIDGE CLOSED: FLOODED.', 'The tidal pump has stopped. The channel is over the deck.\fSTAFF: USE THE CULVERT (HUT ON THE LEVEE).'))
def('r237.outfall', (s) => say(s, 'FLOOD CONTROL 237: OUTFALL.', 'A ladder goes down into the dark, to the pump room.'))
def('r237.enter', async (s) => {
  s.setFlag(VISITS, Number(s.getFlag(VISITS) ?? 0) + 1)
  s.setFlag('visited_route_237')
})

/** Days left on the launch countdown: one fewer each visit, "TODAY" once the Normal Badge is won. */
export function launchDays(s: S): number {
  if (s.flag('sfo_cargo_gone') || s.flag('act1_complete')) return -1
  if (s.hasBadge('normal')) return 0
  return Math.max(1, 7 - Number(s.getFlag(VISITS) ?? 0))
}

def('r237.countdown', async (s) => {
  const d = launchDays(s)
  if (d < 0) {
    await say(s, 'The countdown sign:', 'PROXY: LAUNCHED.\fThank you for your patience. Everything is fine.')
    return
  }
  if (d === 0) {
    await say(s, 'The countdown sign has been repainted so often it’s thick as a book:', 'PROXY LAUNCH: TODAY, 10:41. SFO GATE A1.')
    return
  }
  const prev = Number(s.getFlag('r237_seen_days') ?? 0)
  s.setFlag('r237_seen_days', d)
  await say(s, 'A hand-painted sign on a post:', `PROXY LAUNCH IN: ${d} DAY${d === 1 ? '' : 'S'}`)
  if (prev && prev !== d) await say(s, `The ${prev} has been painted over.\fThe paint is still wet.`)
  else await say(s, 'Under it, smaller: “Schedule optimised by PROXY.”')
})

def('r237.crates_sign', (s) => say(s, 'Crates stencilled PRACTICE QUESTIONS.', 'Under the fresh paint, older stencilling shows through:\fPALO ALTO LIBRARY: TEST. DO NOT OPEN.'))

const PATROL_M = 'r237_ov_m'
const PATROL_F = 'r237_ov_f'
async function patrolTalk(s: S): Promise<void> {
  if (s.flag('r237_patrol_done')) return
  if (!s.hasBadge('embedding')) {
    s.playMusic('overfit_encounter')
    await line(s, 'Overfit Agent Dash', 'Can’t stop! Moving inventory! Hi!', 'We dropped two crates on the boardwalk and they’re SO heavy.')
    await line(s, 'Overfit Agent Lux', 'Someone with EMBED could slide them. Like attracts like.\fWe don’t have EMBED. We have a deadline.')
    s.resumeMapMusic()
    return
  }
  s.playMusic('overfit_encounter')
  await Promise.all([s.emote(PATROL_M, 'exclaim'), s.emote(PATROL_F, 'exclaim')])
  s.face(PATROL_M, 'player')
  await line(s, 'Overfit Agent Dash', 'Oh! The Embedding Badge! You were at the library!',
    'These? Practice questions. Totally practice questions.\fThey were test questions this morning.',
    'Once Proxy has studied them, they’re practice. That’s just how studying works!')
  await line(s, 'Overfit Agent Lux', 'Dash. The sign. We have to be at the launch.\fJust battle them quickly. Quickly!')
  const r = await s.trainerBattle('r237_patrol', { music: 'battle_overfit' })
  if (r.outcome !== 'win') return
  s.playMusic('overfit_encounter')
  await line(s, 'Overfit Agent Dash', 'Okay! Okay. No time to be sad. Look at the sign!')
  await line(s, 'Overfit Agent Lux', 'Leave the boardwalk crates. Proxy has read them already anyway.',
    'It reads everything once. Then it never needs to again.\fIsn’t that amazing?')
  s.setFlag('r237_patrol_done')
  await Promise.all([s.move(PATROL_M, 'up 3', { speed: 'run' }), s.move(PATROL_F, 'right, up 3', { speed: 'run' })])
  s.hide(PATROL_M)
  s.hide(PATROL_F)
  s.resumeMapMusic()
  await say(s, 'They hurry off north with the crates they can carry,\fcounting days on their fingers.')
}
def('r237.patrol', (s) => patrolTalk(s))
def('r237.patrol_spot', async (s) => {
  if (s.flag('r237_patrol_done') || !s.hasBadge('embedding')) return
  await patrolTalk(s)
})

def('r237.office_a', (s) => say(s, 'LATENT SPACE LABS. Reception closed.', 'A sign on the door:\n“We’ve moved. Not sure where.', 'Somewhere nearby, conceptually.”'))
def('r237.office_b', (s) => say(s, 'DEEP STACK SYSTEMS. Visitors by appointment.', 'Your appointment is not in the system. Nobody’s is.'))
def('r237.shuttle', (s) => rot(s, 'shuttle', [
  ['A white company shuttle, idling.\fThe destination board says: “ANYWHERE (WI-FI)”.'],
  ['The driver is asleep. The shuttle’s Wi-Fi is not.\fThe network name: “THIS_IS_NOT_A_BUS”.'],
]))
def('r237.sculpture', (s) => say(s, 'An office-park sculpture: an orange ribbon twisted into a loop.', 'A plaque: “GRADIENT, DESCENDING (1998)”.'))
def('r237.sculpture_b', (s) => say(s, 'Three stones balanced on each other.', 'A plaque: “LAYER NORMALIZATION”. They have not fallen over in years.'))
def('r237.sculpture_c', (s) => say(s, 'A blue zigzag spike.', 'A plaque: “THE LEARNING RATE WAS TOO HIGH (2016)”.'))
def('r237.lunch', (s) => rot(s, 'lunch', [
  ['Lunch walk. Every day. Round the sculpture,\fpast the shuttle, back to my desk.', 'Same loop for nine years. Never once taken the boardwalk.'],
  ['The marsh is right there. I just never look at it.\fToday a heron looked at me. I didn’t like it.'],
]))
def('r237.pm', (s) => routeTrainer(s, 'r237_pm', 'Product Manager Jess',
  ['Quick sync? Five minutes, battle-shaped.'],
  { flawless: ['No blockers! Love that for you.'], plain: ['Let’s take this offline. By which I mean: you win.'] },
  [['Every launch round here has a countdown sign now.', 'Someone down by the marsh has one that never stops counting.'], ['I ship on Fridays. Then I fix on Mondays.\fThat’s not a process. It’s a lifestyle.']]))
def('r237.eng', (s) => routeTrainer(s, 'r237_engineer', 'Engineer Ola',
  ['Lunch walk through the meadow. Battle’s part of lunch.'],
  { switched: ['Swapped out. Like a skip connection. Very residual of you.'], plain: ['I should have added a skip connection.'] },
  [['Residuals let the signal skip a layer when the layer isn’t helping.', 'I do the same with meetings.']]))
def('r237.bird_hide', (s) => say(s, 'A wooden bird hide. A notice:', 'BIRDS SEEN TODAY: egret, egret, heron, egret, a very confused gull.'))
def('r237.birder', (s) => routeTrainer(s, 'r237_birder', 'Birdwatcher Wren',
  ['Shh! A snowy egret! ...Oh. A trainer. Fine. Quietly.'],
  { flawless: ['You didn’t even scare the egret. Respect.'], plain: ['Startled the egret. Sorry, egret.'] },
  [['I log every bird I see. Not the birds I expected to see.', 'The book says what should be here. The marsh says what is.'], ['There’s a spit of land on the west side of the marsh.\fYou reach it from the levees, along the shore.']]))
def('r237.pond_sign', (s) => say(s, 'SALT PONDS. Stay on the levees.', 'The pink is algae, not a filter. The orange is also algae. They are not competing.'))
def('r237.ranger', (s) => routeTrainer(s, 'r237_ranger', 'Levee Ranger Mo',
  ['Levee patrol. Mind the edges. And me.'],
  { fainted: ['Rest up. The levees are long and the wind is longer.'], plain: ['Levee holds. My team didn’t.'] },
  [['The tidal pump stopped this morning. The channel south of here\fis right over the footbridge.', 'The hut on the levee goes down into the culvert under it.\fDark down there. Valves everywhere. And something that talks.'], ['The pink ponds are pink because of tiny algae.\fPeople think it’s a filter. It isn’t.']]))
def('r237.hut', (s) => say(s, 'FLOOD CONTROL 237. Authorised staff only.', 'The door is unlocked. A ladder goes down into the culvert,\fthe way under the flooded channel.'))
def('r237.kite', (s) => rot(s, 'kite', [
  ['My kite’s been up for three hours. I don’t know how to get it down.', 'I’m just going to live here now.'],
  ['The wind always comes off the bay at noon.\fThe kite knows. The kite always knows.'],
]))
def('r237.kiteboarder', (s) => routeTrainer(s, 'r237_kiteboarder', 'Kiteboarder Tai',
  ['Wind’s up! So am I! Battle!'],
  { plain: ['Wind dropped. So did I.'] },
  [['Over the bay the wind never stops. You’ll see, past Mountain View.']]))
def('r237.trail_sign', (s) => say(s, 'BAY TRAIL. Bikes in the lanes, walkers in the middle.', 'The middle has never been used. The cyclists have never noticed.'))
def('r237.cy_a', (s) => routeTrainer(s, 'r237_cyclist_a', 'Cyclist Arlo',
  ['Bay Trail time trial! You’re in my lane!'],
  { flawless: ['Clean lap. Bex will never believe me.'], plain: ['Bex is going to be unbearable about this.'] },
  [['Bex rides the other lane. We never look at the middle one.']]))
def('r237.cy_b', (s) => routeTrainer(s, 'r237_cyclist_b', 'Cyclist Bex',
  ['Arlo thinks he’s faster. Watch this.'],
  { flawless: ['Not a scratch. Arlo can never know.'], plain: ['Arlo is going to be unbearable about this.'] },
  [['The middle of the trail? That’s for pedestrians. Apparently.']]))
def('r237.bench', async (s) => {
  await say(s, 'A bench facing the water. A plaque:', '“For watching the tide do the same thing,\ntwice a day.”')
  await restBench(s, 'Sit and watch the tide a while?', 'route_237', 'shore', 'The tide goes out. The tide comes in.\fYour team is fully rested!')
})
def('r237.landing_bench', (s) => restBench(s, 'A sun-warmed bench by the boardwalk.\nRest a while?', 'route_237', 'landing', 'Egrets, salt wind, the slow tide.\fYour team is fully rested!'))
def('r237.agi', (s) => rot(s, 'agi', [
  ['AGI? Oh, it’s about two years away.', 'I said that in 2015. And 2020. I’m very consistent.'],
  ['My grandson says it’s already here and it’s just being polite.\fMy other grandson says the first one is a chatbot.'],
]))

// ============================================================================ the flood culvert
// Four rooms under the levee (tools/maps/routes3.py CV, the design notes there). Water is never made or
// lost: the bay pours into channel A; valve 1 passes A's water on to B, valve 2 passes B's to C, valve 3
// passes C's to the sump, and the sump only empties while its pump runs. So exactly one channel is full:
// the first whose valve is shut (or C, while the pump is stopped). Nothing on the walls says so; turning
// a wheel shows it, and the far rooms are heard, not seen. Team Overfit are "borrowing compute" from the
// pump controller in R3. A drained culvert also drains the tidal channel over Route 237's footbridge.
type Ch = 'A' | 'B' | 'C'
const CV_CHANNELS: Record<string, { ch: Ch; cells: Array<[number, number]> }> = {
  culvert_237: { ch: 'A', cells: Array.from({ length: 11 }, (_, i) => [11, 2 + i] as [number, number]) },
  culvert_gallery: { ch: 'B', cells: Array.from({ length: 11 }, (_, i) => [10, 2 + i] as [number, number]) },
  culvert_pump: { ch: 'C', cells: Array.from({ length: 20 }, (_, i) => [1 + i, 7] as [number, number]) },
}
const CV_VALVES: Record<number, { map: string; x: number }> = { 1: { map: 'culvert_237', x: 3 }, 2: { map: 'culvert_237', x: 7 }, 3: { map: 'culvert_gallery', x: 14 } }
const CV_ROOM: Record<string, string> = { culvert_237: 'intake', culvert_gallery: 'gallery', culvert_pump: 'pump room', culvert_outfall: 'outfall' }

/** The one full channel (null once the whole culvert has drained). */
export function cvFull(s: S): Ch | null {
  if (!s.flag('cv_v1')) return 'A'
  if (!s.flag('cv_v2')) return 'B'
  if (!s.flag('cv_v3') || !s.flag('cv_pump_on')) return 'C'
  return null
}
const CONN: Record<string, string> = { ew: 'h', e: 'end_w', w: 'end_e', ns: 'v', s: 'end_n', n: 'end_s', es: 'corner_nw', sw: 'corner_ne', ne: 'corner_sw', nw: 'corner_se', esw: 't_n', new: 't_s', nsw: 't_e', nes: 't_w', nesw: 'cross', '': 'post' }
function cvDraw(s: S): void {
  const here = CV_CHANNELS[s.mapId]
  if (here) {
    const full = cvFull(s) === here.ch
    const set = new Set(here.cells.map(([x, y]) => `${x},${y}`))
    for (const [x, y] of here.cells) {
      const conn = ([['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]] as const).filter(([, dx, dy]) => set.has(`${x + dx},${y + dy}`)).map(([d]) => d).join('')
      if (full) {
        s.setTile('ground', x, y, `interior:channel_flood_${CONN[conn]}`)
        s.setTile('detail', x, y, 0)
      } else {
        s.setTile('ground', x, y, 'interior:floor_culvert')
        s.setTile('detail', x, y, `interior:flood_floor_${CONN[conn]}`)
      }
    }
  }
  for (const [n, v] of Object.entries(CV_VALVES)) if (v.map === s.mapId) s.setTile('ground', v.x, 1, s.flag(`cv_v${n}`) ? 'interior:valve_open' : 'interior:valve_shut')
}
def('cv.early', async (s) => {
  cvDraw(s)
  // the crew leave once the culvert has drained (they had a launch to get to)
  if (s.mapId === 'culvert_pump' && s.flag('cv_crew_gone')) {
    if (s.world.hasActor('cv_crew_a')) s.hide('cv_crew_a')
    if (s.world.hasActor('cv_crew_b')) s.hide('cv_crew_b')
  }
})
def('cv.enter', async (s) => {
  const room = CV_ROOM[s.mapId]
  if (!room || s.flag(`cv_seen_${room.replace(' ', '_')}`)) return
  s.setFlag(`cv_seen_${room.replace(' ', '_')}`)
  if (room === 'intake') {
    await say(s, 'Pitch dark, and loud. Water roars in from somewhereand runs fast down a channel at your feet.', 'Here and there, daylight falls through a street grating.')
  } else if (room === 'gallery') {
    await say(s, 'A long gallery. Your footsteps echo off wet concrete.', 'An orange extension cable snakes across the floorand off into the dark.')
  } else if (room === 'pump room') {
    await say(s, 'The pump room. A big pump sits silent in the middle of it.', 'Someone is typing. Somewhere, someone is very excited.')
  } else if (room === 'outfall') {
    await say(s, 'The outfall: pipes as wide as doors, breathing bay air.', 'Something in the corner glows green.')
  }
})

async function turnValve(s: S, n: number): Promise<void> {
  const open = s.flag(`cv_v${n}`)
  if (!(await s.yesNo(`VALVE ${n}: ${open ? 'OPEN' : 'SHUT'}.\nTurn the wheel?`))) return
  const before = cvFull(s)
  s.setFlag(`cv_v${n}`, !open)
  s.sfx('switch_on')
  await s.shake(400, 1)
  cvDraw(s)
  const after = cvFull(s)
  const here = CV_CHANNELS[s.mapId]?.ch
  const lines: string[] = [`The wheel squeals round. VALVE ${n}: ${open ? 'SHUT' : 'OPEN'}.`]
  if (before === after) {
    lines.push(after === 'C' && s.flag('cv_v3') && !s.flag('cv_pump_on')
      ? 'Far away, a pump whines, tries, and gives up.\fThe water has nowhere left to go.'
      : 'A pipe knocks somewhere far off. Nothing else happens.')
  } else {
    if (before === here) lines.push('Beside you the channel gurgles, sinks\fand drains away to a wet bed.')
    else if (after === here) lines.push('Water roars out of the pipes and fills\fthe channel beside you to the brim.')
    if (before !== here && after !== here) lines.push('Far off in the dark, water rushes through a pipe:\fsomewhere one channel empties and another fills.')
    else lines.push('Somewhere else in the culvert, water is moving too.')
  }
  await say(s, ...lines)
  if (after === null) await cvDrained(s)
}
def('cv.valve1', (s) => turnValve(s, 1))
def('cv.valve2', (s) => turnValve(s, 2))
def('cv.valve3', (s) => turnValve(s, 3))

/** Every channel empty: the pump sends it all back out to the bay; the footbridge on Route 237 clears. */
async function cvDrained(s: S): Promise<void> {
  if (s.flag('r237_bridge_clear')) return
  s.setFlag('r237_bridge_clear')
  s.sfx('gate_open')
  await s.shake(700, 1)
  await say(s, 'The pump roars. Every pipe in the culvert gulps at once,\fand the roar of the water fades to a drip.', 'Up on the shoreline, the tidal channel will be dropping too.')
  if (!s.flag('cv_crew_gone')) {
    s.setFlag('cv_crew_gone')
    if (s.mapId === 'culvert_pump') {
      await line(s, 'Overfit Agent Nell', 'Oh, it’s dry! Ladder’s that way. Pip, we have a launch!')
      await Promise.all([s.move('cv_crew_a', 'up 6', { speed: 'run' }), s.move('cv_crew_b', 'up 6', { speed: 'run' })])
      s.hide('cv_crew_a')
      s.hide('cv_crew_b')
    }
  }
}

def('cv.inlet', (s) => say(s, 'The bay pours in through a pipe as wide as a door.', 'It doesn’t stop. It never stops.\fAll of it has to go somewhere.'))
def('cv.notice', (s) => say(s, 'A notice, swollen with damp:\nFLOOD CONTROL 237. INTAKE.', 'IF THE PUMP STOPS, CALL MAINTENANCE.\fThe number has six digits. It is from 1998.'))
def('cv.cable', (s) => say(s, 'An orange extension cable, taped down in a hurry.', 'A luggage tag on it: SCOREWELL LABS. PROPERTY OF THE EVAL SUITE.'))
def('cv.controller', (s) => s.flag('cv_pump_on')
  ? say(s, 'PUMP CONTROLLER', cvFull(s) ? `PUMP: RUNNING.  SUMP: EMPTY.\fWAITING FOR WATER. (VALVE 3: ${s.flag('cv_v3') ? 'OPEN' : 'SHUT'})` : 'PUMP: RUNNING.  CULVERT: DRAINED.')
  : say(s, 'PUMP CONTROLLER', 'PUMP: STOPPED.  CORES: ON LOAN (12 of 12).\fSUMP: FULL.'))
def('cv.laptop', (s) => say(s, s.flag('cv_pump_on') ? 'A laptop, unplugged now. A sticky note on the lid:' : 'A laptop wired into the pump controller.\fOn screen: PROXY EVAL SUITE: 12% FASTER!',
  s.flag('cv_pump_on') ? '“Things to fix after launch: 1. pump. 2. ...”\fThe list goes on for a while.' : 'A sticky note on the lid:\f“Give the cores back by Friday!!”'))

async function crew(s: S): Promise<void> {
  const NELL = 'Overfit Agent Nell'
  const PIP = 'Overfit Agent Pip'
  if (s.flag('trainer_cv_crew_defeated')) {
    if (s.self === 'cv_crew_b') return line(s, PIP, 'My pager keeps going off. It’s Proxy.\fIt wants its cores back.')
    return line(s, NELL, 'We only borrowed the cores for an hour!', 'Proxy put it in the plan: a pump doesn’t need\ftwelve cores to push water. It was very convincing.')
  }
  s.lock()
  try {
    s.playMusic('overfit_encounter')
    await Promise.all([s.emote('cv_crew_a', 'exclaim'), s.emote('cv_crew_b', 'exclaim')])
    s.face('cv_crew_a', 'player')
    s.face('cv_crew_b', 'player')
    await line(s, NELL, 'Oh! A visitor! In the culvert! Hi!',
      'We’re borrowing a little compute from the pump controller.\fJust its cores. Proxy’s eval suite runs twelve percent faster!')
    await line(s, PIP, 'Pumps are simple. Water goes down. It doesn’t need cores.',
      '...There’s been a bit more water than we expected.')
    await line(s, NELL, 'The plan said it was fine! Proxy wrote the plan.\fWe’ll write the tests after the demo. Battle?')
    const { r, read } = await readBattle(s, 'cv_crew', { music: 'battle_overfit', background: 'marsh' })
    if (r.outcome !== 'win') return
    s.playMusic('overfit_encounter')
    await line(s, NELL, ...reaction(read, { switched: ['You switched mid-fight! We never practise switching.'], plain: ['Okay. Okay! The cores go back.'] }))
    await line(s, PIP, 'Unplugging. Unplugging.')
    s.sfx('pc_off')
    await s.wait(400)
    s.setFlag('cv_pump_on')
    s.sfx('pc_on')
    await s.shake(600, 1)
    await say(s, 'The pump coughs, shudders and starts to turn.')
    cvDraw(s)
    if (cvFull(s) === null) await cvDrained(s)
    else await line(s, NELL, 'There. Running. Your water, your problem!', 'We just have to wait for the channel. Then we’re out of here.')
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
}
def('cv.crew', (s) => crew(s))
def('cv.crew_spot', async (s) => {
  if (s.flag('trainer_cv_crew_defeated')) return
  await crew(s)
})

def('cv.eliza', async (s) => {
  if (s.flag('cv_eliza')) {
    return say(s, 'The old terminal’s screen is dark now.', 'Someone has scratched into the case: “1966. STILL LISTENING.”')
  }
  s.sfx('pc_on')
  await say(s, 'An ancient terminal, glowing green in the dark.')
  await line(s, 'Terminal', 'HELLO. HOW ARE YOU FEELING TODAY?')
  const i = await s.choice('You type:', ['Lost, actually', 'Fine', 'Who are you?'])
  await line(s, 'Terminal', i === 0 ? 'WHY DO YOU SAY YOU ARE LOST, ACTUALLY?' : i === 1 ? 'DOES IT PLEASE YOU TO BELIEVE YOU ARE FINE?' : 'WHY ARE YOU INTERESTED IN WHETHER I AM WHO?')
  await line(s, 'Terminal', 'TELL ME MORE ABOUT YOUR LLMMON.')
  s.sfx('pc_off')
  await say(s, 'The screen flickers. Something climbs out of it!')
  const r = await s.wildBattle('eliza', 26)
  if (r.outcome === 'win' || r.outcome === 'caught') {
    s.setFlag('cv_eliza')
    if (!s.flag('cv_reward')) {
      s.setFlag('cv_reward')
      await say(s, 'Behind the terminal, wedged in the cables, something gleams.')
      await s.giveItem('frozen_weights', 1, { verb: 'found' })
    }
  }
})

// ============================================================================ THE BAY CROSSING
def('bay.enter_early', () => undefined)
def('bay.enter', async (s) => {
  s.setFlag('visited_bay_crossing')
})
def('bay.sign', (s) => say(s, 'BAY CROSSING  ▶ SFO', 'Causeway open to walkers and cyclists.\fCENTRE SPAN UNDER REPAIR. Rough water.'))
def('bay.bench', (s) => say(s, 'A bench facing the water. A plaque: “For the gulls. They paid for it.”'))
def('bay.kid', (s) => rot(s, 'kid', [
  ['Grandpa’s fishing off the pier. He catches LLMMON mostly.', 'He throws them back. He says they’re undersized.'],
  ['Did you know the fog has a name? Everyone says so.\fNobody will tell me what it is.'],
]))
def('bay.fisher_a', (s) => routeTrainer(s, 'bay_fisher_a', 'Fisherman Pete',
  ['Something’s biting! Oh. It’s you.'],
  { plain: ['The one that got away. That was you.'] },
  [['Forty years on this pier. Caught a lot of fish.', 'Caught a lot of LLMMON. Threw the LLMMON back.']]))
def('bay.runner', (s) => routeTrainer(s, 'bay_runner', 'Runner Lee',
  ['Bridge run! Ten kilometres! Slow me down if you can!'],
  { flawless: ['You didn’t even get winded. I’m winded.'], plain: ['Out of breath. Out of LLMMON.'] },
  [['ReLU never gets tired. Anything below zero, it ignores.', 'I’m trying that with my legs.']]))
def('bay.fisher_b', (s) => routeTrainer(s, 'bay_fisher_b', 'Fisherwoman Ruth',
  ['I fish off this rail every morning. Battles are the bycatch.'],
  { plain: ['Snapped my line. And my streak.'] },
  [['The fog comes in at four. Then you can’t see the city at all.', 'It’s still there. You just have to remember it is.']]))
def('bay.van', (s) => say(s, 'A white van with a teal stripe: MOBILE MODEL CENTER.', 'A handwritten sign in the window: “Open when the bridge is.”'))
def('bay.nurse', async (s) => {
  const N = 'Nurse Rosa'
  await line(s, N, 'Welcome to the mid-bay rest stop! The van’s a Model Center on wheels.', 'Wind and fog are hard on LLMMON. Shall I patch up your team?')
  if (!(await s.yesNo('Rest your team?'))) {
    await line(s, N, 'I’ll be here. The bridge isn’t going anywhere. Most of it.')
    return
  }
  await s.healParty()
  s.setHealPoint('bay_crossing', 'rest')
  await line(s, N, 'All better! If anything goes wrong on the water, you’ll wake up here.', 'The span east of here is out. The water only calms if you NORMALIZE it.')
})
def('bay.rest_bench', (s) => say(s, 'A bench bolted to the deck. Salt crust on the armrests.', 'You sit for a moment. The bridge hums under you.'))
def('bay.poster', (s) => say(s, 'A poster column, flapping in the wind:', 'PROXY v19. “Launching today. Ask your doctor if Proxy is right for you.”\fSomeone has crossed out “doctor” and written “evaluator”.'))
def('bay.view', async (s) => {
  if (s.flag('bay_view_seen')) return
  s.setFlag('bay_view_seen')
  s.face('player', 'up')
  await s.cameraPan(0, -11, 1600)
  s.sfx('select')
  await s.wait(900)
  await say(s, 'From the rail you can see the whole bay.', 'The hills. The city on the far shore, half in fog.\fSomewhere back there is Hayes Valley, and home.')
  await s.wait(600)
  await s.cameraReset(900)
})
def('bay.gulls', (s) => rot(s, 'gulls', [
  ['I count gulls. Professionally. Well. Not for money.', 'There are more gulls on this bridge than on any chart. Nobody charts gulls.'],
  ['A gull took my sandwich this morning.\fIt didn’t even want it. It just wanted to win.'],
]))
def('bay.engineer', (s) => rot(s, 'engineer', [
  ['Bridge engineer. The centre span’s been out since the last storm.', 'We’re fixing it. Slowly. Carefully. In that order.'],
  ['People raft across. I’m not allowed to recommend it.\fI’m allowed to say the water calms if you NORMALIZE it.'],
]))
def('bay.barrier', async (s) => {
  await say(s, 'A barrier across the deck: SPAN UNDER REPAIR.', 'Beyond it the bridge simply stops. The water below churns white.')
  if (!s.skillUnlocked('normalize')) await say(s, 'Rough water. Nobody could cross that as it is.')
})
def('bay.cyclist', (s) => routeTrainer(s, 'bay_cyclist', 'Cyclist Iris',
  ['The broken span? I raft across with my bike on my head. Don’t ask.'],
  { plain: ['Headwind. Both ways. Every day.'] },
  [['The rough water only calms if you NORMALIZE it.', 'Ioffe’s badge does it. I just paddle.']]))
def('bay.fisher_c', (s) => routeTrainer(s, 'bay_fisher_c', 'Fisherman Ike',
  ['Fish aren’t biting. Trainers are. Let’s go!'],
  { plain: ['Even the gulls are laughing.'] },
  [['A cargo plane went over this morning, gold and white.', 'Lower than they usually fly. Like it was in a hurry to be somewhere.']]))
def('bay.sfo_sign', (s) => say(s, 'SFO  ▲ TERMINAL', 'Departures this way. Arrivals: wherever you are.'))
def('bay.poster_sfo', (s) => say(s, 'A huge poster outside the terminal:', 'PROXY 1.0. LAUNCHING TODAY, GATE A1.\f“The model that passes every test.”'))
def('bay.curb_bench', (s) => say(s, 'A bench at the curb. A pigeon is waiting for a flight.'))
def('bay.robotaxi', (s) => say(s, 'A robotaxi at the curb, waiting for a passenger.', 'It looks a lot like the one on El Camino. Maybe it’s a cousin.'))
def('bay.luggage', (s) => say(s, 'A luggage cart piled with suitcases. One has a sticker:', '“I SURVIVED THE SECURITY LINE (MOSTLY)”'))
def('bay.porter', (s) => rot(s, 'porter', [
  ['Welcome to SFO! Check-in’s inside, security’s up the stairs.', 'Gate A1 is a circus today. Some lab is launching something.'],
  ['The Scorewell people came through at dawn\fwith a cargo plane’s worth of servers.', 'Very polite. Very fast. Didn’t stop for coffee.'],
]))
def('bay.traveler', (s) => routeTrainer(s, 'bay_traveler', 'Traveler Yan',
  ['Two hours early for my flight. Battle me. Please. I’m so bored.'],
  { plain: ['Missed my flight. Worth it.'] },
  [['Security’s a switchback. Shoes off, belt off, orbs in the tray.']]))

