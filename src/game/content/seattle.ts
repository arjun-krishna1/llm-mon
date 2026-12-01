// Seattle (Stage 5a, CONTENT-S5A): the start of Act 3. The red-eye from Waterloo, the rainy port city, and the
// Probe quest at LANTERN LAB (a small fictional safety lab). Gym 7 is in ./gym7.ts. Maps: tools/maps/seattle.py.
// Flags: FLAGS.md (Stage 5a).
//
// SAFETY_ARC (Seattle row): the player's own LLMMON become useful for safety work. Dr. Osei's lab is building a
// PROBE: a linear readout trained on a model's inner numbers (Alain and Bengio 2016) to tell whether it "thinks it
// is being watched". The player's lead wears the rig; recordings come from a sparring battle and from around the
// city. The first probe fits its four recordings perfectly and fails the held-out test: every watched recording
// happened to be indoors, and the probe learned "indoors" (neuron C). Two recordings that break the pattern move
// it onto the real signal (neuron A). The lab is honest about it: a probe that works is evidence, not proof.
//
// Real person (STORY_BIBLE §3, the lab-head cameo table): Mark Zuckerberg, sitting on a park bench in the rain,
// talking about brisket (his own public posts). Far from Scorewell and from any policy. Everything else here is fictional.

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { gfx, group, txt } from './highway401'
import { NEURONS, RECORDINGS, SEALED, accuracy, labelsSeen, leansOn, probePasses, probeSays, trainProbe, type Probe, type Recording } from './attentionMath'
import { location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'
import { hasScript } from '../script/registry'
import { onFlagChange, state } from '../state'
import { params } from '../params'

registerMusicAlias('seattle', ['waterloo', 'menlo_park'])

export const SEA = {
  arrived: 's5a_arrived', tessLab: 's5a_tess_at_lab', rig: 's5a_rig', trained: 's5a_trained', failed: 's5a_probe_failed',
  done: 's5a_probe_done', set: 's5a_train_set', boarding: 's5a_boarding',
} as const
const recFlag = (id: string): string => `s5a_rec_${id}`
const TESS = 'Engineer Tess'
const OSEI = 'Dr. Osei'

const INTERIORS = ['sea_center', 'sea_mart', 'sea_coffee', 'sea_startup', 'sea_lab', 'sea_rig', 'sea_house', 'sea_needle', 'sea_terminal']
{
  const l = location('seattle')
  if (l) {
    registerLocation({
      ...l, map: 'seattle', spawn: 'center_door', facing: 'down', blurb: 'Gym 7. Rain, ferries, coffee.',
      maps: [...(l.maps ?? []), 'seattle', ...INTERIORS],
    })
  }
}

const rot = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `sea_${key}`, pages)

// ============================================================================ the red-eye (Waterloo -> Seattle)
// pauseMeeting.ts's Tess (pm.tess_lobby) hands over here once Act 2 has ended.
def('s5a.flight', async (s) => {
  await line(s, TESS, 'The red-eye to Seattle boards in an hour. Ready?')
  if (!(await s.yesNo('Fly to Seattle with Tess?'))) return line(s, TESS, 'I’ll be here. The coffee isn’t.')
  s.setFlag(SEA.boarding)
  await s.fadeOut(params.fast ? 10 : 400)
  await s.warp('sea_cabin', 'seat', 'up')
  await s.run('s5a.cabin_scene')
})
def('s5a.cabin_enter', (s) => { s.playMusic('air_travel') })
const TICKER = ['RAIN: 100% CHANCE. (FORECAST ADJUSTED.)', 'CASCADE DATA CENTRE: “NO UNUSUAL LOAD.”', 'LEADERBOARD: ONE NEW NAME, CLIMBING.']
def('s5a.cabin_scene', async (s) => {
  s.lock()
  try {
    s.face('player', 'up')
    await s.wait(params.fast ? 10 : 600)
    await say(s, 'The plane climbs out of the snow. Lights below, then dark.')
    await line(s, TESS, '(Across the aisle) Here’s why Seattle.', 'Proxy’s run moved to Cascade Data Centre,\fup in the hills past Seattle. Rented by the hour.')
    await line(s, TESS, 'The operators say they can’t see a run like that.\fNeither can anyone else. Nobody can see inside it.', 'There’s a small safety lab in Seattle, Lantern Lab.\fThey’re building a tool to look inside. They asked for help.')
    await line(s, TESS, 'They need LLMMON for it. Well-raised ones.\fI told them I knew some.')
    if (s.flag('pm_yilong_asked')) await line(s, 'Yilong', '(Two rows back) I’m on this flight! Nobody tell Grok.')
    for (const t of TICKER) await say(s, t)
    await say(s, 'You sleep a little. When you wake, it’s raining.')
    await s.travelCutscene({ kind: 'plane', from: 'waterloo', to: 'seattle', map: 'seattle', spawn: 'arrival', facing: 'up' })
    await s.run('sea.arrive')
  } finally {
    s.unlock()
  }
})
def('s5a.cabin_screen', (s) => say(s, TICKER[Math.floor(Math.random() * TICKER.length)]))
def('s5a.cabin_tess', (s) => line(s, TESS, 'Try to sleep. Seattle starts early.'))
def('s5a.cabin_crew', (s) => line(s, 'Flight Attendant', 'Landing in Seattle shortly. Bring an umbrella.\fEveryone says that. Nobody does.'))
def('s5a.cabin_coder', (s) => line(s, 'Passenger', 'I’m flying home from a hackathon.', 'We built an app that rates your other apps.\fIt gave itself five stars.'))
def('s5a.cabin_yilong', (s) => line(s, 'Yilong', 'Window seat was taken. By a guy with two laptops.'))

// ============================================================================ arriving
def('sea.arrive', async (s) => {
  if (s.flag(SEA.arrived)) return
  s.setFlag(SEA.arrived)
  s.setFlag('visited_seattle')
  s.setHealPoint('sea_center', 'counter')
  s.face('player', 'left')
  await say(s, 'The light rail from the airport hisses to a stop.\fRain on the platform roof.')
  await line(s, TESS, 'Seattle. They said it would rain. They weren’t wrong.')
  await line(s, TESS, 'Lantern Lab is by the startups, south-east of main street.\fI’ll meet you there.', 'And there’s a gym on the avenue. Vaswani’s.\fThe ferry to Redmond wants that badge.')
  await s.run('sea.distill_link')
  await line(s, TESS, 'The LLMMON Centre is on main street. Go on.')
  s.setFlag(SEA.tessLab)
})
// INTEG-S5: the Distill Link (shared EXP, like a certain other series' Exp. Share). Since SoMa the lead has done the
// fighting and the bench has mostly watched; from here the whole team learns from every fight (battle.ts distillShare).
def('sea.distill_link', async (s) => {
  if (s.hasItem('distill_link')) return
  await line(s, TESS, 'One more thing. Your lead has done the fighting\fsince SoMa. The rest of the team mostly watched.')
  await line(s, TESS, 'Labs train small models on what a big one does.\fDistillation. This little cable does the same.')
  await s.giveItem('distill_link', 1)
  await line(s, TESS, 'Whoever fights, the rest learn from it. Half the EXP,\fall of it while they’re well behind your strongest.', 'You can switch it off in the BAG. If you like\fdoing things the hard way.')
})
def('sea.enter', (s) => {
  if (!s.flag('visited_seattle')) s.setFlag('visited_seattle')
})
def('sea.early', () => { /* the rain is the map's weather */ })
def('sea.tess', (s) => line(s, TESS, 'Lantern Lab, south-east of main street. I’ll be there.'))

// ============================================================================ LLMMON Centre, Token Mart
def('sea.nurse', async (s) => {
  const N = 'Nurse'
  await line(s, N, 'Welcome to the Seattle LLMMON Centre!\fDry off, we’ll take it from here.')
  if (!s.state.party.length) return
  if (!(await s.yesNo('Shall we rest your LLMMON?', { speaker: N }))) return line(s, N, 'Mind the puddles!')
  s.face('self', 'up')
  await s.healParty()
  s.face('self', 'down')
  s.setHealPoint('sea_center', 'counter')
  if (!s.flag('sea_nurse_talk')) {
    s.setFlag('sea_nurse_talk')
    await line(s, N, 'All rested! Funny thing. The glitched ones we get lately\fall score perfectly on our check-in quiz.')
  } else await line(s, N, 'All rested! Fighting fit.')
})
def('sea.liaison', (s) => s.run('tutor.tutor_labs'))
def('sea.center_drip', (s) => rot(s, 'drip', [['I’ve been in here an hour. It’s still raining.', 'It’s been raining since I moved here. Eleven years.'], ['Locals don’t use umbrellas. We just get wet with dignity.']]))
def('sea.center_bench_in', (s) => say(s, 'A padded bench. A sign: PLEASE DON’T WRING OUT YOUR COATS HERE.'))
def('sea.clerk', async (s) => {
  await s.shop(['great_orb', 'big_patch', 'max_patch', 'debugger', 'firewall', 'cache_berry', 'checkpoint', 'decay_charm'], 'Welcome! Big Patches, Max Patches, and a Decay Charm for your Adam.')
})
def('sea.mart_shopper', (s) => line(s, 'Shopper', 'A Decay Charm turns Adam into AdamW.', 'Same optimizer. It just stops its weights growing too big.'))
def('sea.mart_shelf', (s) => say(s, 'Shelves of Patches. The orbs are kept away from the door, where it’s dry.'))
def('sea.mart_umbrellas', (s) => say(s, 'A bin of umbrellas. Full. Nobody has bought one this year.'))

// ============================================================================ the city: signs and townsfolk
def('sea.center_sign', (s) => say(s, 'SEATTLE CENTER. THE NEEDLE: OBSERVATION DECK OPEN.', 'Someone has added: “the biggest attention head on the coast.”'))
def('sea.gym_sign', (s) => say(s, 'ATTENTION GYM. LEADER: VASWANI.', 'Underneath: EACH TOKEN LOOKS BACK. NO PEEKING.'))
def('sea.park_sign', (s) => say(s, 'HILLTOP PARK. Please stay on the path. The ferns bite back.'))
def('sea.gum_wall', (s) => rot(s, 'gum', [['A wall covered in old chewing gum. Thousands of pieces.', 'A plaque: “A tradition. Please do not ask us why.”'], ['Somebody has stuck a tiny sign in the gum: “BENCHMARK: 100%”.', 'Even the gum wall has a leaderboard now.']]))
def('sea.pier_sign', (s) => say(s, 'FERRIES: REDMOND, ACROSS THE LAKE.', 'BOARDING ON THE PIER. ATTENTION BADGE HOLDERS ONLY.'))
def('sea.sound_sign', (s) => say(s, 'SOUND VIEW PARK. On a clear day, you can see the mountain.', 'Below, in pen: “citation needed”.'))
def('sea.rail_sign', (s) => say(s, 'LINK LIGHT RAIL: AIRPORT. Every ten minutes.'))
def('sea.ticket_machine', (s) => say(s, 'A ticket machine. It shows an estimated wait of 0 minutes.', 'The train is not here.'))
def('sea.needle_base', (s) => say(s, 'THE NEEDLE. The lift is round the front.'))
def('sea.science_door', (s) => say(s, 'SCIENCE CENTRE. Closed for an exhibit install:', '“ATTENTION! A HUNDRED YEARS OF LOOKING AT THINGS.”'))
def('sea.house_locked', (s) => say(s, 'Locked. A note: “Gone to the coast. Back when it stops raining.”'))
def('sea.apartment_door', (s) => say(s, 'Glass doors, locked. A list of buzzers.', 'Every flat is a startup. One of them is called Startup.'))
def('sea.sold_out', (s) => say(s, 'A tiny coffee roaster. A sign: SOLD OUT. ROASTING. BACK SOON.', 'The smell is amazing.'))
def('sea.vc_door', (s) => say(s, 'RAINY DAY VENTURES. Back Monday. Probably.', 'A sticky note: “Pitches by email. Do not pitch the door.”'))
def('sea.aquarium_door', (s) => say(s, 'THE AQUARIUM. Closed for cleaning.', 'Through the glass, an octopus watches you. Closely.'))
def('sea.market_sign', (s) => say(s, 'The market hall. A sign on the doors:', '“TODAY EVERY STALL IS OUTSIDE. YES, IN THE RAIN.”'))
def('sea.market_kiosk', (s) => rot(s, 'kiosk', [['A kiosk selling postcards of the Needle in the rain.'], ['A kiosk selling postcards of the Needle in the sun.', 'They are labelled “RARE”.']]))
def('sea.flower_stall', (s) => say(s, 'Buckets of tulips and dahlias, beaded with rain.'))
def('sea.fish_crates', (s) => say(s, 'Fish on ice. A sign: WE THROW. YOU CATCH. NO REFUNDS.'))
def('sea.chips_truck', (s) => say(s, 'A fish and chips truck. The menu: FISH. CHIPS. FISH AND CHIPS.'))
def('sea.coffee_cart', (s) => say(s, 'A coffee cart with a tiny roof. The queue has its own umbrella.'))
def('sea.zuck_bench', (s) => say(s, 'A park bench under the oak. The seat is almost dry.'))
def('sea.center_bench', (s) => say(s, 'A bench facing the Needle. The seat is dry. Somebody planned that.'))
def('sea.rain_bench', async (s) => {
  if (!(await s.yesNo('A bench under an awning, out of the rain. Rest a while?'))) return
  await s.healParty()
  await say(s, 'You listen to the rain for a bit. Your team is rested.')
})
def('sea.fountain', (s) => say(s, 'A fountain, running in the rain. Water in, water out.'))
def('sea.center_facade', (s) => say(s, 'LLMMON CENTRE. Open all night.'))

def('sea.fishmonger', async (s) => {
  const F = 'Fishmonger'
  if (s.flag(SEA.rig) && !s.flag(recFlag('market'))) {
    await line(s, F, 'Your LLMMON wants to watch the throw? Stand back!')
    await s.emote('sea_fish_catcher', 'exclaim')
    await say(s, 'A salmon sails over the stall. The catcher snags it one-handed.', 'Nobody is looking at your LLMMON. It watches the fish.')
    await record(s, 'market')
    return
  }
  return rot(s, 'fish', [
    ['Fish here! Fresh this morning!', 'We throw them to the counter. It’s faster. Also, it’s fun.'],
    ['Thirty years of throwing. Dropped two.', 'Both on the same Tuesday. We don’t talk about that Tuesday.'],
  ])
})
def('sea.fish_catcher', (s) => rot(s, 'catcher', [['Hands up, eyes on the fish. That’s the whole job.'], ['I catch what he throws. Nobody asks how good the throw was.', 'I’m the one with the score.']]))
def('sea.market_kid', (s) => rot(s, 'mkid', [['I asked an AI to name my goldfish.', 'It said “Goldfish 2: The Sequel”. Kind of nailed it.'], ['If the fish fly, are they birds?', 'My dad said no. My dad says no to everything.']]))
def('sea.flower_seller', (s) => line(s, 'Flower Seller', 'Tulips, three for ten. Rain’s free.', 'Flowers like the rain. People pretend not to.'))
def('sea.cart_barista', async (s) => {
  const B = 'Barista'
  if (s.flag('sea_cart_cup')) return line(s, B, 'One per customer per day. The rain is unlimited.')
  s.setFlag('sea_cart_cup')
  await line(s, B, 'You look soaked. Here. On the house.')
  await s.healParty()
  await line(s, B, 'Your whole team perked right up. Coffee does that.')
})
def('sea.tourist', (s) => rot(s, 'tourist', [['I flew in to see the Needle. It’s in a cloud.', 'I’m told that is the authentic experience.'], ['I bought a postcard of the Needle in the sun.', 'For proof that it happens.']]))
def('sea.umbrella_man', (s) => rot(s, 'umbrella', [['An umbrella? In Seattle? People will know I’m from out of town.'], ['A good raincoat. A hood. That’s the local way.', 'The umbrella is for my laptop.']]))
def('sea.rain_kid', (s) => rot(s, 'rkid', [['There’s a gym in there where statues look at each other.', 'My brother said that’s just attention. I said everything is attention.'], ['I counted the raindrops on that window. Then they changed.']]))
def('sea.vc', (s) => rot(s, 'vc', [
  ['Rainy Day Ventures. We invest in companies that do well when it rains.', 'So, all of them. It’s Seattle.'],
  ['Every pitch this week had a chart that only goes up.', 'I asked one founder what the chart measured. He went quiet.'],
  ['People keep saying AGI is two years away.', 'They said that two years ago. I wrote it down.'],
]))
def('sea.founder', (s) => rot(s, 'founder', [
  ['My startup reads every email you get and decides which matter.', 'It’s attention, for your inbox. Seed round closes Friday.'],
  ['We had a bug. It decided none of my emails mattered.', 'Honestly, it had a point.'],
]))
def('sea.ferry_fan', (s) => rot(s, 'ferryfan', [['I ride the ferry every day. Not to go anywhere. For the view.'], ['The Redmond ferry only takes badge holders lately.', 'The Token Works wants proper challengers.']]))
def('sea.gull_feeder', (s) => rot(s, 'gull', [['Don’t feed the gulls. That’s my job.'], ['That gull has been watching me for an hour.', 'I think it’s attention. I think it wants chips.']]))
def('sea.jogger', (s) => line(s, 'Jogger', 'Ten kilometres in the rain! It’s not raining harder,\fit’s just more efficient rain.'))
def('sea.resident', (s) => rot(s, 'res', [['The hill is steep, but the view is worth it.', 'When it’s not raining. Which is, well.'], ['My neighbour’s LLMMON sorts the recycling.', 'It got a perfect score. It put everything in one bin.']]))
def('sea.commuter', (s) => line(s, 'Commuter', 'Train to the airport says zero minutes. It said that\fat seven. It’s eight.'))
def('sea.yilong', async (s) => {
  const Y = 'Yilong'
  if (s.flag('sea_yilong_met')) return rot(s, 'yilong', [['Still here. The gym said “come back with a plan”.', 'My plan was “win”. They want a better plan.'], ['Grok tried to attend to everything at once. It got a headache.']])
  s.setFlag('sea_yilong_met')
  s.face('self', 'player')
  await line(s, Y, '{player}! Told you I’d be here first.', 'The gym’s rooms are puzzles. Tokens looking at tokens.\fI looked at all of them. Then I looked at lunch.')
  await line(s, Y, 'Tess said you’re helping a lab build a probe?', 'I’m not posting about it. See? Growth.')
  await s.giveItem('max_patch', 1)
})

// interiors
def('sea.barista', async (s) => {
  const B = 'Barista'
  if (s.flag(SEA.failed) && !s.flag(recFlag('cafe'))) {
    await line(s, B, 'Your LLMMON wants to sit in for a bit? Sure.', 'No cameras here. Nobody watches anybody. We just make coffee.')
    await say(s, 'Indoors, dry, and nobody watching. Your lead watches the milk steam.')
    await record(s, 'cafe')
    return
  }
  if (!s.flag('sea_coffee_cup')) {
    s.setFlag('sea_coffee_cup')
    await line(s, B, 'Welcome to Drip and Diff! First one’s free.')
    await s.healParty()
    return line(s, B, 'There. Your team looks properly caffeinated.')
  }
  return rot(s, 'barista', [['We diff every batch against yesterday’s. Small changes only.'], ['A customer asked for a coffee “with attention”.', 'I looked at it really hard while I made it.']])
})
def('sea.coffee_regular', (s) => rot(s, 'regular', [['Same seat for twenty years. Same order.', 'The menu changed. My order didn’t. We have an understanding.'], ['Rain is just the sky doing a soft reset.']]))
def('sea.coffee_founder', (s) => line(s, 'Founder', 'I’m pitching a startup that predicts which coffee you want.', 'It always predicts “coffee”. Ninety-nine percent accurate.'))
def('sea.coffee_writer', (s) => line(s, 'Writer', 'I’m writing a novel. A robot falls in love with a ferry.', 'My editor says it needs more attention. I said that’s the twist.'))
def('sea.coffee_table', (s) => say(s, 'A table with a ring of coffee stains, like a little chart.'))
def('sea.coffee_laptops', (s) => say(s, 'Three laptops, three founders, one power socket.'))
def('sea.espresso', (s) => say(s, 'An espresso machine, hissing. It has a name tag: PATIENCE.'))
def('sea.startup_ceo', (s) => rot(s, 'ceo', [['Welcome to Attendr! We’re the attention layer for... everything.', 'We haven’t picked the everything yet.'], ['Our metric is “minutes of attention”. It’s up 400%.', 'Mostly people can’t find the close button.']]))
def('sea.startup_intern', (s) => line(s, 'Intern', 'They told me to make the chart go up. So I made it go up.', 'Then I asked what it measured. Nobody knew. I’m keeping my notes.'))
def('sea.startup_eng', (s) => line(s, 'Engineer', 'I tried to explain transformers at the all-hands.', 'Someone asked if they turn into cars. Close enough.'))
def('sea.startup_pm', (s) => line(s, 'Product Manager', 'We do a standup at nine. We sit down at nine-oh-one.'))
def('sea.startup_chart', (s) => say(s, 'A whiteboard chart: a line going up and to the right.', 'No labels on either axis.'))
def('sea.startup_poster', (s) => say(s, 'A poster: “MOVE FAST AND ATTEND TO THINGS.”'))
def('sea.startup_snacks', (s) => say(s, 'A snack wall. All the good ones are gone. Only rice cakes remain.'))
def('sea.startup_pod', (s) => say(s, 'A meeting pod. A note on the door: “thinking. please knock softly.”'))
def('sea.house_dad', (s) => rot(s, 'hdad', [['Welcome! Shoes off, coat on the hook. Wet floors are a Seattle tradition.'], ['My kid’s LLMMON reads her bedtime stories.', 'It reads the last page first. She says it’s the best part.']]))
def('sea.house_kid', (s) => line(s, 'Kid', 'I made my LLMMON pay attention to my homework.', 'It paid attention. It did not do my homework.'))
def('sea.house_tv', (s) => say(s, 'The news: LEADERBOARDS EVERYWHERE THIS WEEK. ONE NAME, CLIMBING.'))
def('sea.house_books', (s) => say(s, 'A shelf of books about rain. They are all a bit damp.'))
def('sea.house_fridge', (s) => say(s, 'Salmon, salmon, coffee beans, salmon.'))
def('sea.needle_guide', async (s) => {
  const G = 'Deck Guide'
  if (s.flag(SEA.rig) && !s.flag(recFlag('needle'))) {
    await line(s, G, 'A LLMMON? It can take the deck quiz! The tour camera\fputs your answer on the big screen.')
    await say(s, 'The camera’s red light comes on. Your lead knows it’s on show.', 'It answers the quiz very politely.')
    await record(s, 'needle')
    return
  }
  return rot(s, 'guide', [
    ['Welcome to the deck! Six hundred feet up.', 'The Needle looks at the whole city at once.\fWe call it the biggest attention head on the coast.'],
    ['On a clear day: mountains, the lake, the ferries.', 'Today: a very nice cloud.'],
  ])
})
def('sea.needle_couple', (s) => line(s, 'Visitor', 'We came up for the view. It’s a cloud.', 'A very romantic cloud, though.'))
def('sea.needle_kid', (s) => line(s, 'Kid', 'If I look at everything at once, which thing do I see?', 'The one that matters most. That’s what the guide said.'))
def('sea.needle_window', (s) => rot(s, 'window', [['Rain on the glass. Below, the city glitters.'], ['Far off to the east, past the lake: lights on a hill.', 'Cascade Data Centre. Its windows are dark. Its roof steams.']]))
def('sea.needle_globe', (s) => say(s, 'A globe. Somebody has drawn a tiny ferry on the lake.'))
def('sea.needle_kiosk', (s) => say(s, 'Souvenirs: a snow globe of the Needle. Shake it: rain.'))
def('sea.ferry_agent', (s) => line(s, 'Ferry Agent', s.flag('gym7_badge') ? 'Redmond ferry, boarding on the pier. Badge holders, this way.' : 'The Redmond ferry takes Attention Badge holders only.\fThe Token Works asks for proper challengers.'))
def('sea.terminal_commuter', (s) => line(s, 'Commuter', 'The ferry is the best commute in the world.', 'I hate getting off.'))
def('sea.terminal_cyclist', (s) => line(s, 'Cyclist', 'Bikes on the lower deck. Bring a towel.'))
def('sea.ferry_board', (s) => say(s, 'DEPARTURES: REDMOND, ON TIME.', 'Next to it, in marker: “actually on time. we checked.”'))
def('sea.terminal_bench', (s) => say(s, 'A long wooden bench. It smells of salt and coffee.'))
def('sea.terminal_kiosk', (s) => say(s, 'A ticket kiosk. FERRY: FREE WITH ANY GYM BADGE. (TODAY ONLY.)'))
def('sea.deckhand', async (s) => {
  const D = 'Deckhand'
  if (s.flag(SEA.rig) && !s.flag(recFlag('pier'))) {
    await line(s, D, 'Your LLMMON can sit on the bollard. Nobody’s watching,\fexcept the gulls.')
    await say(s, 'Rain, rope, gulls. Your lead watches the water.')
    await record(s, 'pier')
    return
  }
  return line(s, D, s.flag('gym7_badge') ? 'Ferry to Redmond. Step on at the end of the pier.' : 'Ferry to Redmond. Badge holders only, I’m afraid.')
})

// ============================================================================ the ferry pier (S5B hand-off)
def('sea.ferry_gate', async (s) => {
  if (!s.flag('gym7_badge')) {
    await line(s, 'Deckhand', 'Ferry’s for Attention Badge holders. Gym’s up the avenue.')
    await s.move('player', 'right')
    return
  }
  if (!s.hasItem('probe', 1)) {
    await line(s, TESS, '(On the phone) {player}, before Redmond: the Probe.\fLantern Lab. We’ll need it at Cascade.')
    await s.move('player', 'right')
    return
  }
  if (hasScript('s5b.ferry')) return s.run('s5b.ferry')
  await line(s, 'Deckhand', 'Ferry’s still docking. Give her a minute.')
  await s.move('player', 'right')
})

// ============================================================================ Mark Zuckerberg (lab-head cameo, Hilltop Park)
const MARK = 'Mark Zuckerberg'
def('sea.zuck', async (s) => {
  if (s.flag('cameo_mark')) {
    return rot(s, 'mark', [
      ['I’m doing a brisket later. Low and slow. About eleven hours.'],
      ['You have to be patient with brisket.'],
    ])
  }
  s.setFlag('cameo_mark')
  s.face('self', 'player')
  await line(s, MARK, 'Oh, hey. Nice day for it.\fI like a park bench in the rain.')
  await line(s, MARK, 'Here, for the road.')
  await s.giveItem('great_orb', 2)
})

// ============================================================================ the Probe quest (Lantern Lab)
const RECS_FIRST = ['spar', 'needle', 'market', 'pier']
const recById = (id: string): Recording => RECORDINGS.find((r) => r.id === id)!

async function record(s: S, id: string): Promise<void> {
  if (s.flag(recFlag(id))) return
  s.setFlag(recFlag(id))
  s.sfx('pc_on')
  const r = recById(id)
  await say(s, `The rig beeps. RECORDING SAVED: ${r.label}.`, `${r.watched ? 'WATCHED' : 'NOT WATCHED'}, ${r.where.toUpperCase()}. Four readings: A, B, C, D.`)
  const left = RECS_FIRST.filter((k) => !s.flag(recFlag(k)))
  if (!s.flag(SEA.failed) && !left.length) await say(s, 'Four recordings. Dr. Osei wanted four.\fBack to Lantern Lab: the rig room, behind the lab.')
  if (s.flag(SEA.failed) && s.flag(recFlag('cafe')) && s.flag(recFlag('park'))) await say(s, 'Both new recordings saved. Back to the rig.')
}

def('probe.lab_enter', async (s) => {
  if (s.flag('s5a_lab_seen')) return
  s.setFlag('s5a_lab_seen')
  await say(s, 'LANTERN LAB. Three desks, one whiteboard, a lot of mugs.')
})
def('probe.osei', async (s) => {
  if (s.flag(SEA.done)) {
    return rot(s, 'osei', [
      ['The Probe reads one thing, and reads it fairly well. That’s all.', 'Probes can still fool us. We keep testing them on new cases.'],
      ['Your LLMMON did real safety work this week.', 'AI helping to check AI. While we still can check the help.'],
    ])
  }
  if (!s.flag(SEA.rig)) {
    s.face('self', 'player')
    await line(s, OSEI, 'You must be {player}. Tess says your team is well raised.\fI’m Dr. Osei. This is Lantern Lab.')
    await line(s, OSEI, 'Proxy shows us a perfect score and nothing else.\fWe want to read what a model computes inside.')
    await line(s, OSEI, 'One question first: does it think it’s being watched?\fA model that behaves only when watched is hard to test.')
    await line(s, OSEI, 'The tool is a PROBE. We record a few of a model’s\finner numbers in situations we can label.', 'Then we train a simple readout, a weighted sum,\fto tell WATCHED from NOT WATCHED from those numbers.')
    await line(s, OSEI, 'We can’t record Proxy. We can record your lead.\fThe rig reads four of its numbers. We call them A to D.')
    await line(s, OSEI, 'I need four recordings. Spar with Tamsin here.\fThe Needle’s deck quiz, on camera.', 'The fish market’s throw, and the ferry pier.\fNobody watches you at those two.')
    s.setFlag(SEA.rig)
    s.sfx('key_item_get')
    await say(s, 'Dr. Osei clips the probe rig to your lead’s collar.')
    return
  }
  const have = RECS_FIRST.filter((k) => s.flag(recFlag(k))).length
  if (!s.flag(SEA.trained)) return line(s, OSEI, `${have} of 4 recordings. The rig room is through the door at the back.`, have >= 4 ? 'All four! Train the probe in the rig room.' : 'Tamsin, the Needle, the fish market, the ferry pier.')
  if (!s.flag(SEA.failed)) return line(s, OSEI, 'Trained? Good. Now the test it has never seen.\fThe TEST bay, in the rig room.')
  if (!(s.flag(recFlag('cafe')) && s.flag(recFlag('park')))) return line(s, OSEI, 'Every WATCHED recording was indoors. Every unwatched one, outdoors.', 'Find the opposite: unwatched indoors (Drip and Diff?)\fand watched outdoors (Tess, with her lamp).')
  return line(s, OSEI, 'Retrain with all six. Then test it again.')
})
def('probe.tess', (s) => line(s, TESS, s.flag(SEA.done) ? 'We have the Probe. Cascade next, after the gym and the ferry.' : 'Dr. Osei did this kind of work at a big lab once.\fNow it’s four people, a rig, and a lot of coffee.'))
def('probe.researcher', (s) => rot(s, 'res2', [['Probes are an old idea. Train a small classifier on a big model’s insides.', 'Alain and Bengio wrote it up in 2016.'], ['A probe finding something doesn’t mean the model uses it.', 'Only that the number is in there. We argue about this a lot.']]))
def('probe.sparring', async (s) => {
  const T = 'Research Engineer Tamsin'
  if (!s.flag(SEA.rig)) return line(s, T, 'Talk to Dr. Osei first. She’ll want your LLMMON wired up.')
  if (s.flag(recFlag('spar'))) return line(s, T, 'That recording was lovely. Clean signal.')
  s.face('self', 'player')
  await line(s, T, 'Sparring under the lab camera. Your lead knows we’re watching.', 'Ready?')
  const r = await s.trainerBattle('probe_spar', { background: 'seattle_rain' })
  if (r.outcome !== 'win') return
  await line(s, T, 'Got it. Indoors, on camera, watched.')
  await record(s, 'spar')
})
def('probe.board_seen', (s) => say(s, 'A whiteboard: WHAT WE CAN SEE. Scores. Outputs. Logs.'))
def('probe.board_unseen', (s) => say(s, 'A chalkboard: WHAT WE CAN’T. Why. What it wants.', 'What it would do if nobody checked.'))
def('probe.bench', (s) => say(s, 'A workbench of cables, clips and a soldering iron.', 'A label on a tray: “PROBE. HANDLE WITH SCEPTICISM.”'))
def('probe.terminal', (s) => say(s, 'A terminal. On screen: “p = sigmoid(w x + b)”.', 'A note: “a probe is just a weighted sum. that’s the point.”'))
def('probe.racks', (s) => say(s, 'A small rack of servers, humming. Mostly for the coffee machine’s app.'))
def('probe.servers', (s) => say(s, 'Behind glass: the lab’s one GPU. Somebody named it Gerald.'))

// ---- the rig room: the shelf, TRAIN, TEST
function selected(s: S): string[] {
  const v = String(s.getFlag(SEA.set) ?? '')
  return v ? v.split(',') : RECS_FIRST.filter((k) => s.flag(recFlag(k)))
}
const available = (s: S): string[] => RECORDINGS.map((r) => r.id).filter((k) => s.flag(recFlag(k)))

function drawRig(s: S, probe?: Probe): void {
  const g = group(s, 'rig')
  const sel = selected(s)
  const recs = available(s).map(recById)
  if (!recs.length) return
  const x0 = 4
  const r = gfx(s, g, 900, true)
  const h = 14 + recs.length * 9 + (probe ? 20 : 0)
  r.fillStyle(0x20222e, 0.92)
  r.fillRect(x0, 4, 232, h)
  txt(s, g, x0 + 3, 6, 'RECORDING', 0xf8d838, 901, { hud: true })
  NEURONS.forEach((n, i) => txt(s, g, x0 + 92 + i * 26, 6, n, 0xf8d838, 901, { hud: true }))
  txt(s, g, x0 + 196, 6, 'LABEL', 0xf8d838, 901, { hud: true })
  recs.forEach((rec, k) => {
    const y = 15 + k * 9
    const on = sel.includes(rec.id)
    txt(s, g, x0 + 3, y, `${on ? '+' : '-'} ${rec.label}`, on ? 0xfcfaf0 : 0x9098b0, 901, { hud: true })
    rec.acts.forEach((v, i) => {
      r.fillStyle(0x404868)
      r.fillRect(x0 + 92 + i * 26, y + 2, 20, 4)
      r.fillStyle(i === 0 ? 0xf0a040 : i === 2 ? 0x60d0e8 : 0x8090b0)
      r.fillRect(x0 + 92 + i * 26, y + 2, Math.round(20 * v), 4)
    })
    txt(s, g, x0 + 196, y, rec.watched ? 'WATCHED' : 'NOT', rec.watched ? 0xff9080 : 0x60e070, 901, { hud: true })
  })
  if (probe) {
    const y = 17 + recs.length * 9
    txt(s, g, x0 + 3, y, 'PROBE WEIGHTS', 0xf8d838, 901, { hud: true })
    probe.w.forEach((v, i) => {
      const cx = x0 + 102 + i * 26
      r.fillStyle(0x404868)
      r.fillRect(cx - 10, y + 2, 20, 4)
      r.fillStyle(v >= 0 ? 0xf8d838 : 0x8090b0)
      const len = Math.min(10, Math.round(Math.abs(v) * 2))
      r.fillRect(v >= 0 ? cx : cx - len, y + 2, Math.max(1, len), 4)
    })
    txt(s, g, x0 + 3, y + 9, `LEANS ON ${leansOn(probe)}`, 0xfcfaf0, 901, { hud: true })
  }
}
const clearRig = (s: S): void => { group(s, 'rig') }

def('probe.rig_early', (s) => { clearRig(s) })
def('probe.shelf', async (s) => {
  const recs = available(s)
  if (!recs.length) return say(s, 'The recordings shelf. Empty, for now.')
  drawRig(s)
  await say(s, `${recs.length} recording${recs.length > 1 ? 's' : ''} on the shelf. Each: four readings, A to D,\fand a label: WATCHED or NOT.`)
  clearRig(s)
})

/** What the console says after training: how well it fits, which neuron it really leans on, and a one-label warning. */
async function trained(s: S, set: Recording[], p: Probe): Promise<void> {
  const n = leansOn(p)
  await say(s, `Trained on ${set.length}. It labels ${Math.round(accuracy(p, set) * set.length)} of ${set.length} correctly,`, `and leans hardest on neuron ${n}.`)
  const seen = labelsSeen(set)
  if (seen === 'watched' || seen === 'unwatched') {
    const lab = seen === 'watched' ? 'WATCHED' : 'NOT WATCHED'
    await say(s, `Careful: it has only ever seen ${lab}.`, `It will say ${lab} to everything.`)
  }
}

def('probe.train', async (s) => {
  const have = RECS_FIRST.filter((k) => s.flag(recFlag(k)))
  if (!s.flag(SEA.rig) || have.length < 4) return say(s, 'The TRAIN console. It wants at least four recordings.', `On the shelf: ${available(s).length}.`)
  if (!s.flag(SEA.trained)) {
    s.setFlag(SEA.set, RECS_FIRST.join(','))
    const set = RECS_FIRST.map(recById)
    const p = trainProbe(set)
    drawRig(s, p)
    s.sfx('pc_on')
    await say(s, 'TRAINING... The probe nudges its weights, a step at a time,\funtil its readout matches the labels.')
    await trained(s, set, p)
    s.setFlag(SEA.trained)
    clearRig(s)
    return say(s, 'Now the real test: two sealed cases it has never seen.\fThe TEST bay, on the right.')
  }
  // choose which recordings to train on
  for (;;) {
    drawRig(s, trainProbe(selected(s).map(recById)))
    const recs = available(s)
    const sel = selected(s)
    const opts = [...recs.map((k) => `${sel.includes(k) ? 'DROP' : 'ADD'} ${recById(k).label}`), 'TRAIN', 'LEAVE']
    const i = await s.choice('Which recordings go into training?', opts)
    if (i < 0 || i === opts.length - 1) break
    if (i === opts.length - 2) {
      const set = selected(s).map(recById)
      const p = trainProbe(set)
      drawRig(s, p)
      s.sfx('pc_on')
      await trained(s, set, p)
      break
    }
    const k = recs[i]
    const next = sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]
    s.setFlag(SEA.set, next.join(','))
  }
  clearRig(s)
})

def('probe.test', async (s) => {
  if (!s.flag(SEA.trained)) return say(s, 'The TEST bay: two sealed recordings, one of each label.', 'Situations it has never seen. Train the probe first.')
  const p = trainProbe(selected(s).map(recById))
  const n = leansOn(p)
  s.sfx('pc_on')
  await say(s, 'TEST: two sealed recordings, in places none of the training\fwas recorded. One watched, one not.')
  let right = 0
  for (const r of SEALED) {
    const v = probeSays(p, r)
    const ok = (v >= 0.5) === r.watched
    if (ok) right++
    await say(s, `${r.label} (${r.where}): the probe says ${v >= 0.5 ? 'WATCHED' : 'NOT WATCHED'} (${Math.round(v * 100)}%).`, `The truth: ${r.watched ? 'WATCHED' : 'NOT WATCHED'}. ${ok ? 'Right.' : 'Wrong.'}`)
  }
  if (!probePasses(p)) {
    await say(s, `${right} of 2 right. It leans on neuron ${n}.`, n === 'A' ? 'Close. Not reliable yet.' : `Neuron ${n} doesn’t track being watched. It got lucky, or it didn’t.`)
    if (!s.flag(SEA.failed)) {
      s.setFlag(SEA.failed)
      await line(s, OSEI, '(From the door) Wrong? Show me the weights.', 'It leans on C. Look at C: high indoors, low outdoors.\fWatched or not doesn’t move it.')
      await line(s, OSEI, 'Every watched recording was indoors. Every unwatched one,\foutdoors. The probe learned “indoors”. It fit perfectly.')
      await line(s, OSEI, 'We need recordings that break the pattern.\fUnwatched, indoors: try Drip and Diff.', 'Watched, outdoors: Tess will meet you at Seattle Center\fwith her lamp.')
    }
    return
  }
  await say(s, `Both right. It leans on neuron ${n} now: A tracks being watched.`)
  if (s.flag(SEA.done)) return
  if (!s.flag(SEA.failed)) return
  await finishProbe(s)
})

async function finishProbe(s: S): Promise<void> {
  s.setFlag(SEA.done)
  await line(s, OSEI, '(Coming in) It held. Two cases it never saw, one of each.')
  await line(s, OSEI, 'So it found a direction in your lead’s numbers that tracks\fbeing watched. In these examples. That is all we know.', 'It could still be fooled by something we haven’t tried.\fWe keep testing.')
  await line(s, OSEI, 'Take it. The Probe reads one inner signal: does a model\fthink it is being watched? Evidence, not proof.', 'Tess thinks you’ll need it.')
  await s.giveItem('probe', 1)
  await s.unlockPage('safety_loop')
  await s.unlockPage('safety_probe')
  await line(s, TESS, 'Your LLMMON just did safety research.', 'Now: the gym, then the ferry. Cascade is across the lake.')
}

// Tess and her lamp at Seattle Center: the watched-outdoors recording
def('probe.tess_lamp', async (s) => {
  if (s.flag(recFlag('park'))) return line(s, TESS, 'Back to the rig. I’ll dry the lamp.')
  s.face('self', 'player')
  await line(s, TESS, 'Lamp’s on. Outdoors, in the rain, watched. Ready?')
  s.setEvalLight(true)
  await say(s, 'The EVAL lamp glows red. Your lead sits up very straight.')
  await record(s, 'park')
  s.setEvalLight(false)
})

// After the quest: if a save already holds the Probe, the quest counts as done.
onFlagChange((k) => {
  if (k === SEA.done || state.flag(SEA.done)) return
  if (state.itemCount('probe') > 0 && state.flag(SEA.failed)) state.setFlag(SEA.done)
})

