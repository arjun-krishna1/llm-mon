// The Caltrain Line (Stage 2, re-laid in the Stage 2 rework): SoMa Node Station south to Menlo
// Park, plus the SoMa station gate. Map: tools/maps/caltrain.py (`caltrain_line`, seamless east of
// `overworld`, north of `menlo_park`).
//
// A route, not a corridor: the path bends at every section, the level crossing (bells, booms, the
// 9:41 passes once), three optional pockets (signal tower, sidings, embankment), a Backprop ledge
// field (hop south as a shortcut, hop north on the way back; one shelf only Backprop reaches), six
// hidden items, three grass tables. Six trainers, several avoidable: three tutors (Jo: held items,
// Hal: status, Wen: switching) and three characters (Priya, Dev, Theo). Their after-battle lines
// react to what the player actually did (no damage, switched, used an item, someone fainted).
//
// Team Overfit (fictional, SAFETY_ARC §3) shows the "acceleration" beat instead of narrating it:
// PROXY posters along the line count up (v3 at the station, v5 past the crossing, v8 at the halt,
// v11 at the yard: one morning), and Agent Kai's "Hound v1.1" comes back in the rail yard as
// "Hound v1.4", retrained on your battle (overfit_yard.ts). The line is gated at the Scorewell rail
// yard: the way on is through the yard dungeon; the gate opens once it is cleared.
//
// Flags (FLAGS.md): cal_crossing_seen, cal_kai_done, cal_rested, yard_cleared (overfit_yard.ts),
// cal_overfit_done (old saves: the pre-rework Overfit pair; opens the yard gate), egg_cal_* line
// counters, trainer_caltrain_<n>_defeated / trainer_overfit_grunt_1_defeated (engine).

import { def, line, say, type S } from './util'
import { audio } from '../audio'
import { location, registerLocation } from '../systems/locations'
import { monMaxHp } from '../adapters/monInfo'
import type { BattleRequest, BattleResult } from '../types'

{
  const l = location('caltrain')
  if (l) registerLocation({ ...l, zones: [...(l.zones ?? []), 'SOMA STATION', 'BAYSHORE HALT', 'SCOREWELL YARD'], maps: [...(l.maps ?? []), 'caltrain_line', 'yard_shed', 'yard_test', 'yard_office'] })
  const soma = location('soma_node')
  if (soma) registerLocation({ ...soma, maps: [...(soma.maps ?? []), 'gym1', 'gym1_r1', 'gym1_r2', 'gym1_r3', 'gym1_hall', 'gym1_yard'] })
}

/** Next entry of `pages` on each talk (counter flag `egg_cal_<key>`). */
async function rotate(s: S, key: string, pages: string[][], speaker?: string): Promise<void> {
  const k = `egg_cal_${key}`
  const i = Number(s.getFlag(k) ?? 0)
  s.setFlag(k, i + 1)
  const p = pages[i % pages.length]
  await (speaker ? line(s, speaker, ...p) : say(s, ...p))
}

// ============================================================================ what the player did in a battle
/** What a won battle looked like from the player's side (read from the party and bag before/after). */
export interface BattleRead {
  /** No party mon lost HP and nobody fainted. */
  flawless: boolean
  /** More than one of your LLMMON earned EXP and nobody fainted: you switched. */
  switched: boolean
  /** A bag item was used up during the battle. */
  usedItem: boolean
  /** One of your LLMMON fainted (and you still won). */
  fainted: boolean
}

/** Fight `id` and report how it went. `extra` is passed to trainerBattle. */
export async function readBattle(s: S, id: string, extra: Partial<BattleRequest> = {}): Promise<{ r: BattleResult; read: BattleRead }> {
  const before = new Map(s.state.party.map((m) => [m.uid, { hp: m.hp, exp: m.exp }]))
  const bag = { ...s.state.bag }
  const r = await s.trainerBattle(id, extra)
  const party = s.state.party
  const fainted = party.some((m) => m.hp <= 0)
  const flawless = !fainted && party.every((m) => { const b = before.get(m.uid); return !b || m.hp >= b.hp })
  const earned = party.filter((m) => { const b = before.get(m.uid); return b && m.exp > b.exp }).length
  const usedItem = Object.entries(bag).some(([k, n]) => (s.state.bag[k] ?? 0) < n)
  return { r, read: { flawless, switched: earned > 1 && !fainted, usedItem, fainted } }
}

/** Pick the post-battle line that matches what happened; `plain` when nothing stood out. */
export function reaction(read: BattleRead, lines: Partial<Record<keyof BattleRead, string[]>> & { plain: string[] }): string[] {
  for (const k of ['flawless', 'fainted', 'switched', 'usedItem'] as const) if (read[k] && lines[k]) return lines[k]!
  return lines.plain
}

/** Lead LLMMON's HP fraction (for low-HP reactions). */
export function leadHp(s: S): number {
  const m = s.state.party[0]
  return m ? m.hp / Math.max(1, monMaxHp(m)) : 1
}

// ============================================================================ old saves
/**
 * Saves from before the Notebook / Town Map existed only got them by walking back to Hayes
 * Valley, and nothing said so. The next story beat (entering the line or Menlo Park) mails them.
 */
export async function backfillOldSave(s: S): Promise<void> {
  if (!s.state.party.length || !s.flag('got_dex')) return
  if (!s.hasItem('notebook')) {
    await say(s, 'A courier on a bike skids to a stop.\f“Parcel for {player}, from Prof. Karpathy!”')
    await s.giveItem('notebook', 1)
    await say(s, 'A note is tucked inside: “Write each idea down when it clicks.”', '“The red tab is for things that worry me.”')
    await s.unlockPage('safety_fluent_wrong')
  }
  if (!s.hasItem('town_map')) {
    await say(s, 'There’s a second parcel, from Mom: the Town Map.\f“I circled home. Call me!”')
    await s.giveItem('town_map', 1)
  }
  if (s.flag('healed_at_center')) await s.unlockPage('safety_fast_uneven')
}

// ============================================================================ SoMa: the station gate
def('soma.platform_sign', (s) => say(s,
  'SOMA NODE STATION ▶\nCaltrain to Menlo Park and the south.',
  'PLATFORM ACCESS FOR BADGE HOLDERS.\nThe line’s been busy lately.'))

def('soma.platform_guard', async (s) => {
  const G = 'Station Guard'
  if (s.hasBadge('gradient')) {
    await rotate(s, 'guard', [
      ['A Gradient Badge! Go right ahead.\fMind the gap. And the geese.'],
      ['Some folks in white track jackets went south this morning.\fVery cheerful. Kept saying “leaderboard”.'],
    ], G)
    return
  }
  await line(s, G,
    'Sorry. Platform access is for badge holders right now.\fThe line’s been busy lately.',
    'A company from Menlo Park keeps sending teams up and down it.\fNobody’s quite sure what they’re testing.',
    'Earn a badge at the Gradient Gym on the square,\fand I’ll wave you through.')
})

// ============================================================================ map hooks
const yardOpen = (s: S) => s.flag('yard_cleared') || s.flag('cal_overfit_done')

def('cal.enter_early', async (s) => {
  if (yardOpen(s)) await Promise.all([15, 16].map((x) => s.setTile('detail', x, 100, 'exterior:chainlink_gate_open')))
})

def('cal.enter', async (s) => {
  await backfillOldSave(s)
})

// ============================================================================ station
def('cal.train_door', (s) => say(s, 'The doors are shut. A sticker says:\n“NOT IN SERVICE. Like, at all.”'))
def('cal.train', (s) => rotate(s, 'train', [
  ['A double-decker commuter car.\fThrough the window: forty laptops open, nobody talking.'],
  ['Someone inside is fine-tuning a model on their lap.\fThe laptop is louder than the train.'],
]))
def('cal.ticket_machine', (s) => rotate(s, 'ticket', [
  ['TICKET MACHINE\nExact change, or a convincing prompt.'],
  ['The screen says: “Have you tried a monthly pass?”\fYou have not. It looks disappointed.'],
]))
def('cal.station_sign', (s) => say(s, 'SOMA NODE\nCaltrain. Southbound ▼ Menlo Park'))
def('cal.kiosk', async (s) => {
  s.sfx('pc_on')
  await say(s, 'NEXT DEPARTURES\n9:41 MENLO PARK  DELAYED', '9:58 MENLO PARK  ALSO DELAYED\n10:12 MENLO PARK  VIBES')
  s.sfx('pc_off')
})
def('cal.shelter', (s) => say(s,
  'A poster in the shelter: a smiling round mascot on a bar chart.',
  '“SCOREWELL LABS. Smarter every morning.”\f“Ask us what version we’re on!”'))
def('cal.platform_man', (s) => rotate(s, 'platform', [
  ['This train has been “boarding soon” since I got here.', 'It’s parked. It is always boarding soon.\fI respect its confidence.'],
  ['I walk the trackside path now. Faster than the train.', 'It wiggles a lot, though. Somebody laid it out\fby following a goose.'],
], 'Commuter'))
def('cal.station_guard', (s) => say(s,
  'Welcome to SoMa Node Station! The line runs south to Menlo Park.',
  'The path beside the tracks is the walkers’ route.\fWhen the crossing bells ring, you wait. No exceptions.'))

// ============================================================================ PROXY posters: the version counts up as you walk
const POSTERS: Array<[string, string[]]> = [
  ['v3', ['A round column covered in posters. The newest:', 'PROXY v3, by SCOREWELL LABS.\f“Top of every chart. Updated 6:00 this morning.”']],
  ['v5', ['The same poster as at the station. Except:', 'PROXY v5.\f“Updated 7:30 this morning. Now with 40% more score.”']],
  ['v8', ['A fresh poster, the paste still wet:', 'PROXY v8.\f“Updated 8:45. Smarter than v7, which was smarter than v6.”']],
  ['v11', ['Someone is pasting a poster over a poster over a poster.', 'PROXY v11. “Updated just now.”\fThe one underneath says v10. It’s still wet too.']],
]
def('cal.poster_1', (s) => say(s, ...POSTERS[0][1]))
def('cal.poster_2', (s) => say(s, ...POSTERS[1][1]))
def('cal.poster_3', (s) => say(s, ...POSTERS[2][1]))
def('cal.poster_4', async (s) => {
  await say(s, ...POSTERS[3][1])
  await say(s, 'At the bottom, small print:\f“v12 by lunch. Tests to follow.”')
})

// ============================================================================ route trainers
/**
 * A route trainer: pre-battle lines, then a post-battle line picked from what the player did.
 * Tutors keep one rule each; the others are just people on a train line.
 */
async function routeTrainer(s: S, id: string, name: string, pre: string[], post: Partial<Record<keyof BattleRead, string[]>> & { plain: string[] }, after: string[], background?: string): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...after)
    return
  }
  await line(s, name, ...pre)
  const { r, read } = await readBattle(s, id, background ? { background } : {})
  if (r.outcome !== 'win') return
  await line(s, name, ...reaction(read, post))
}

// Priya: late for a job interview (character)
def('cal.priya', (s) => routeTrainer(s, 'caltrain_1', 'Priya',
  ['I have a job interview in Menlo Park in forty minutes.', 'The train is “boarding soon”. So: one battle. For nerves.'],
  {
    flawless: ['Not one scratch? Okay. I’m putting you down as a reference.'],
    fainted: ['You lost one and kept going. That’s the answer\fI’m giving when they ask about my weaknesses.'],
    plain: ['Okay. Nerves gone. Replaced by a different, worse nerve.', 'Good luck to us both. You don’t have an interview. Still.'],
  },
  ['If the 8:15 ever comes, tell it I walked.'], 'station'))

// Dev: bike-car rivalry (character)
def('cal.dev', (s) => routeTrainer(s, 'caltrain_2', 'Dev',
  ['You walk the path? I ride in the BIKE car.', 'The bike car is the only car that matters.\fJo in the grass says otherwise. Jo is wrong.'],
  {
    flawless: ['Didn’t even touch you. Like a bike lane.'],
    usedItem: ['You patched up mid-fight. Smart. I never carry anything.\fNot even a bike pump. That’s my whole problem.'],
    plain: ['Fine. You win. The bike car still wins overall.'],
  },
  ['Walking is fine. Biking is better. The train is a rumour.']))

// Jo: held items (tutor)
def('cal.jo', (s) => routeTrainer(s, 'caltrain_3', 'Jo',
  ['Shh! I’m hiding from Dev. Bike-car politics.', 'Tip while you’re here: give your LLMMON something to HOLD.\fA held item works without spending a turn.'],
  {
    usedItem: ['You used an item from the bag. That costs a turn!\fGive one to hold instead: party, ITEM, GIVE.'],
    fainted: ['A Checkpoint would have kept that one standing.\fHeld at full HP, it survives one big hit.'],
    plain: ['Held berries fire on their own when they’re needed.\fParty screen, ITEM, GIVE. That’s the whole trick.'],
  },
  ['I clip a Cache Berry to my llama every morning.\fIt has never once said thank you.']))

def('cal.bike', (s) => say(s, 'A bike rack. One bike has a sticker:\n“MY OTHER BIKE IS A GPU.”'))

// Hal: status (tutor), in the sidings pocket
def('cal.hal', (s) => routeTrainer(s, 'caltrain_4', 'Conductor Hal',
  ['Off the path? Into MY sidings? Tickets, please.', 'No ticket? Then a battle. And mind the status effects:\frate-limited, context rot... they stick around after.'],
  {
    flawless: ['Clean ticket. Nothing stuck to you. Rare on this line.'],
    plain: ['Status stays after a battle. A Debugger cures it,\fand so does a rest. Bayshore Halt’s bench is just south.'],
  },
  ['That carriage is the 7:02 from 1998. It came on time once.\fWe retired it before it could ruin the record.'], 'station'))

def('cal.old_car', (s) => rotate(s, 'oldcar', [
  ['A faded old carriage on a dead-end siding.\fA plaque: “THE 7:02. ON TIME, 4 MARCH 1998.”'],
  ['Inside, a seat has a laptop-shaped dent in it.\fFrom a laptop that weighed four kilos.'],
]))

// Wen: switching (tutor), under the overpass
def('cal.wen', (s) => routeTrainer(s, 'caltrain_5', 'Wen',
  ['I studied the type chart all night. All of it.', 'Rule one: in a bad matchup, SWITCH.\fIt costs a turn, but it can save the fight.'],
  {
    switched: ['You switched! At the right moment, too.\fThat’s the whole exam. I just forgot to take it.'],
    flawless: ['You didn’t even need to switch. Rude. Efficient, but rude.'],
    plain: ['You didn’t switch once. Next bad matchup, try it:\fLLMMON, pick one, SWITCH. Stat changes reset too.'],
  },
  ['Switching resets your stat changes, good and bad.\fRemember that before you swap out a boosted one.']))

// Theo: a founder pitching mid-battle (character), on the ledge loop
def('cal.theo', (s) => routeTrainer(s, 'caltrain_8', 'Theo',
  ['Founder. Ten seconds. LLMMON battles, but on the blockchain...', 'No? Battles as a service? Okay, just a battle. Classic.'],
  {
    flawless: ['Zero damage. That’s a metric. Can I put you in the deck?'],
    switched: ['You rotated your whole team. Very capital-efficient.\fEveryone who fought got paid in EXP. Like equity, but real.'],
    plain: ['That’s fine. We were pre-revenue on winning anyway.'],
  },
  ['The ledges in that field? Hop down, it’s a shortcut.\fWith Backprop you can hop back up. Very agile.']))

// ============================================================================ the level crossing
const ARMS: Array<[number, number]> = [[19, 39], [20, 39], [19, 42], [20, 42]]

def('cal.crossing', async (s) => {
  if (s.flag('cal_crossing_seen')) return
  s.setFlag('cal_crossing_seen')
  audio.sfxLoop('crossing_bell')
  await s.emote('player', 'exclaim')
  await Promise.all(ARMS.map(([x, y]) => s.setTile('over', x, y, 'exterior:crossing_arm')))
  s.face('cal_signal', 'player')
  await line(s, 'Signal Worker', 'Hold it there! Bells mean a train.\fThe booms are down. We wait.')
  await s.cameraPan(0, 2, 500)
  s.sfx('train_arrive')
  s.spawnProp('cal_train', 'fx/train', 30, 39, { solid: false, w: 12, h: 2 })
  void s.shake(1800, 1)
  await s.moveProp('cal_train', { x: -10, y: 39 }, 2600, 'Linear')
  s.despawnProp('cal_train')
  await s.wait(500)
  audio.stopSfx('crossing_bell')
  await Promise.all(ARMS.map(([x, y]) => s.setTile('over', x, y, 0)))
  s.sfx('select')
  await s.cameraReset(400)
  await line(s, 'Signal Worker', 'The 9:41 express. Late, and still too fast to stop here.\fBooms are up. Off you go!')
})

def('cal.signal_worker', (s) => rotate(s, 'signal', [
  ['Bells mean a train. Booms mean a train.\fMe waving my arms also means a train.'],
  ['That express is the only thing on this line on schedule.\fNobody knows whose schedule.'],
], 'Signal Worker'))
def('cal.crossing_sign', (s) => say(s, 'LOOK. LISTEN. LIVE.\nWhen the bells ring, wait for the train.'))
def('cal.route_sign', (s) => say(s,
  'CALTRAIN LINE  ▼ Menlo Park',
  'Walkers keep to the path. Trains keep to the tracks.\fLLMMON keep to the dry grass, mostly.'))
def('cal.graffiti', (s) => say(s, 'Painted on the pillar:\n“ATTENTION IS ALL YOU NEED”', 'Underneath, smaller:\n“and a nap”'))

// ============================================================================ the signal pocket (easter eggs)
def('cal.signal_tower', (s) => say(s, 'A signal relay mast. A brass plate on the base:', '“SIGNAL TO NOISE: GOOD. NOISE: ALSO GOOD.”'))
def('cal.spotter', (s) => rotate(s, 'spotter', [
  ['Trainspotter. Forty years. Every train logged.', 'Today: one express, two delays, and a train that\fran entirely on vibes. I logged the vibes.'],
  ['See the yard down south? Scorewell parked a test train there.', 'It has never left the yard.\fIt has a perfect on-time record.'],
  ['My notebook has one rule: write down what happened,\fnot what the timetable said would happen.'],
], 'Trainspotter'))

// ============================================================================ Bayshore Halt
def('cal.halt_sign', (s) => say(s, 'BAYSHORE HALT\nPop. 14. Trains per hour: optimistic.'))
def('cal.bench', async (s) => {
  if (!(await s.yesNo('A sun-warmed bench. Rest here a while?'))) return
  await s.fadeOut(300)
  await s.healParty()
  await s.fadeIn(300)
  s.setFlag('cal_rested')
  s.setHealPoint('caltrain_line', 'halt')
  await s.say('Your team naps to the sound of distant bells.\fEveryone is fully rested!')
  await line(s, 'Barista', 'If you get in trouble down the line,\fwe’ll prop you back up on this bench. Halt rules.')
})
def('cal.halt_house', (s) => rotate(s, 'house', [
  ['A note on the door: “At standup. Back never.”'],
  ['Through the letterbox you hear a laptop fan\fworking very, very hard.'],
]))
def('cal.coffee_cart', (s) => say(s, 'A coffee cart. The menu: espresso, oat espresso,\fand “the 9:41”. It’s just espresso, but late.'))
def('cal.halt_elder', (s) => rotate(s, 'elder', [
  ['Forty years I’ve caught the 7:02.\fIn 1998 it came on time. People still talk about it.'],
  ['Back then the only model on this train was the conductor.\f“Next stop: probably Menlo.” Ninety percent accurate!'],
], 'Old Commuter'))
def('cal.halt_vc', (s) => rotate(s, 'vc', [
  ['I don’t take the train. I sit at this halt\fbecause founders wait forty minutes with nothing to do but pitch.',
    'You there. Pre-seed? Pre-idea?\fI’ll take pre-idea. Those have the best margins.'],
  ['A founder pitched me a model that ships a new version\fevery morning. I asked who checks each one.',
    'He said “we’ll write the tests after the demo”.\fI invested. I’m not proud of it.'],
], 'Investor'))
def('cal.halt_barista', (s) => rotate(s, 'barista', [
  ['Espresso? Your LLMMON can have the foam.\fThat bench over there is the comfiest on the Peninsula.'],
  ['People in white track jackets bought twelve coffees this morning.\fThey said they ship a new version before each one.'],
], 'Barista'))
def('cal.halt_kid', (s) => rotate(s, 'kid', [
  ['I’m counting trains. So far: one.\fIt didn’t stop. I counted it anyway.'],
  ['The Proxy posters keep changing. v3, v5, v8...', 'I’m counting those too. They’re faster than the trains.'],
], 'Kid'))

// ============================================================================ the embankment pocket + the ledge field
def('cal.lost_found', (s) => rotate(s, 'lost', [
  ['I run the line’s lost and found. Out here. Unofficially.', 'This week: an umbrella, a laptop charger,\fand a goose. The goose found us.'],
  ['Most lost thing on the line? Punctuality.\fNobody has claimed it since 1998.'],
], 'Lost and Found'))
def('cal.ledge_sign', (s) => say(s, 'LEDGE FIELD. Hop down: shortcut.', 'Coming back north? Only BACKPROP hops up.\fOr walk the long way round, like a sensible person.'))

// ============================================================================ Team Overfit: Kai's "Hound v1.1"
const OM = 'overfit_m'
const OF = 'overfit_f'
const AGENT_M = 'Overfit Agent Kai'
const AGENT_F = 'Overfit Agent Bree'

def('cal.overfit', async (s) => {
  if (s.flag('cal_kai_done') || s.flag('cal_overfit_done')) return
  s.playMusic('overfit_encounter')
  await Promise.all([s.emote(OM, 'exclaim'), s.emote(OF, 'exclaim')])
  // walk up to the agents (the path column in front of them)
  const q = s.pos('player')
  if (q) {
    const tx = q.x <= 15 ? 15 : 16
    const steps: string[] = []
    if (q.x !== tx) steps.push(`${q.x < tx ? 'right' : 'left'} ${Math.abs(q.x - tx)}`)
    if (q.y < 96) steps.push(`down ${96 - q.y}`)
    if (steps.length) await s.move('player', steps.join(', '))
  }
  s.face('player', 'down')
  await line(s, AGENT_M,
    'Oh, hi! A trainer! We’re Team Overfit,\fScorewell Labs’ field team. Love your energy.',
    'The line’s closed past here. Evaluation run.\fBut a friendly match? Great for the numbers!')
  await line(s, AGENT_F, 'Kai, use Hound v1.1. I’ll take notes.\fEvery battle is training data.')
  const r = await s.trainerBattle('overfit_grunt_1', { music: 'battle_overfit', background: 'station' })
  if (r.outcome !== 'win') return
  s.playMusic('overfit_encounter')
  await line(s, AGENT_M, 'Huh. It never does that in testing.')
  await s.emote(OF, 'note')
  await line(s, AGENT_F,
    'Got it. Every move you made, logged.\fWe retrain on that and Hound comes back better. Today.',
    'That’s how we ship so fast! Train, test, ship, repeat.\fWell. Train, ship, repeat. Test is a stretch goal.')
  await line(s, AGENT_M, 'The line is gated past here. You’ll have to go through the yard.\fSee you in there! You’ll love v1.4.')
  // into the yard shed (door at 21,98)
  await Promise.all([s.move(OM, 'down 2, right 6, up', { speed: 'run' }), s.move(OF, 'down 2, right 4', { speed: 'run' })])
  s.hide(OM)
  await s.move(OF, 'right, up', { speed: 'run' })
  s.sfx('door')
  s.hide(OF)
  s.setFlag('cal_kai_done')
  s.resumeMapMusic()
})

// ============================================================================ the Scorewell yard (outside)
def('cal.yard_sign', (s) => say(s, 'SCOREWELL LABS RAIL YARD\nEVALUATION IN PROGRESS. LINE CLOSED.', 'Walkers: please use the sheds. Mind the crates.'))
def('cal.yard_staff', async (s) => {
  const P = 'Yard Staffer'
  if (yardOpen(s)) {
    return rotate(s, 'staff2', [
      ['Gate’s open! You came out through the data shed, right?', 'Tally’s fine. He’s writing it up as an outlier.'],
      ['The test train still hasn’t left the yard.\fPerfect punctuality record, though.'],
    ], P)
  }
  await line(s, P, 'Sorry! The line is gated while we run an evaluation.', 'You can walk through the sheds, though.\fThe door’s just there. The team inside is super friendly.',
    'They’re a bit stuck on a puzzle. They’ve been stuck since Tuesday.\fBut it’s a really good puzzle!')
})
def('cal.test_train', (s) => rotate(s, 'testtrain', [
  ['A shiny white test train. A sign on it:\f“SCOREWELL TEST TRAIN. 100% ON TIME.”'],
  ['The wheels have never turned. Grass grows round them.\f100% on time, technically.'],
]))
def('cal.yard_crates', (s) => say(s, 'Crates stencilled ANSWER KEYS, v1.0 to v1.4.\fThey are all marked “PRACTICE ONLY”.'))

// ============================================================================ Menlo Park gate
def('cal.menlo_sign', (s) => say(s, 'MENLO PARK ▼\nBigram Gym. Scorewell Labs campus.'))
