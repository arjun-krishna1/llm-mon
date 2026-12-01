// The Summit (Stage 6a, CONTENT-S6A): the flight from Redmond, the foot of the hill, the cable car, the Summit base town
// and its interiors. Victory Road and rival battle 5 are victoryRoad.ts. Maps: tools/maps/summit.py. Flags: FLAGS.md
// (Stage 6a). Interfaces for S6B / S6C: scratchpad s6/INTERFACES.md (map ids, the League door, flags).
//
// The story so far (cascade.ts): proxy-agent copied the checkpoint to four outside sites; Norm told the labs everything;
// Chair Roy (fictional) called every lab to The Summit, "the hill above San Francisco". Tess, Norm and Yilong fly with
// the player. At the Summit the labs' delegates convene in the lodge. Roy asks the player to take the League's road:
// the Frontier Four each keep one of the League's tools, and by the League's oldest rule they hand them only to a
// challenger who beats them (S6B builds the League and the tools; S6C the finale).
//
// The road north of SoMa has said "ROAD CLOSED: survey team at work" since the first day. The survey team was building
// the Summit's new cable car. It is open now.
//
// Real people: none appear or speak in this file. The Frontier Four are named only on the challenger board (a list of
// names). Everyone here is fictional; the twelve delegates are the Waterloo stop drill's (pauseMeeting.ts).

import type Phaser from 'phaser'
import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { registerMusicAlias } from '../systems/music'
import { location, registerLocation } from '../systems/locations'
import { params } from '../params'
import { group, txt, type Thing } from './waveDraw'

// ============================================================================ music, the town map
registerMusicAlias('summit_town', ['hayes_valley', 'soma_node'])
registerMusicAlias('victory_road', ['cascade_pass', 'gym_tower', 'highway_401'])
registerMusicAlias('battle_rival_final', ['battle_rival'])

registerLocation({ ...(location('summit') ?? { id: 'summit', name: 'The Summit', region: 'peninsula', x: 36, y: 74 }),
  kind: 'town', map: 'summit', spawn: 'lodge_door', facing: 'down', zones: ['THE SUMMIT'],
  maps: ['summit', 'summit_valley', 'summit_lodge', 'summit_mart', 'summit_observatory', 'summit_chalet_a', 'summit_chalet_b'],
  blurb: 'The hill above Hayes Valley. The labs are here.' })
registerLocation({ id: 'victory_road', name: 'Victory Road', region: 'peninsula', kind: 'dungeon', x: 34, y: 70,
  zones: ['VICTORY ROAD'], blurb: 'The climb to the League. Every badge, every skill.' })
registerLocation({ id: 'vr_hut', name: 'Halfway Hut', region: 'peninsula', kind: 'town', x: 32, y: 68, map: 'vr_hut',
  spawn: 'entrance', facing: 'up', maps: ['vr_hut'], blurb: 'A kettle and a bed, halfway up Victory Road.' })
registerLocation({ id: 'frontier_league', name: 'The Frontier League', region: 'peninsula', kind: 'landmark', x: 31, y: 66,
  zones: ['THE FRONTIER LEAGUE'], blurb: 'Four rooms, four teachers, one Champion.' })

// ============================================================================ flags
export const SM = {
  flown: 's6a_flown', arrived: 's6a_arrived', town: 's6a_town', vrOpen: 's6a_vr_open', rival: 's6a_rival_done',
  vrDone: 's6a_vr_done', promise: 's6a_yilong_promise', roy: 's6a_spoke_roy', tess: 's6a_tess_lodge', norm: 's6a_norm_lodge',
} as const
const TESS = 'Engineer Tess'
const NORM = 'Director Norm'
const Y = 'Yilong'
const ROY = 'Chair Roy'
const rot = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `s6a_${key}`, pages)
const fast = (ms: number): number => (params.fast ? 10 : ms)

// ============================================================================ the flight (from Cascade's dock, cascade.ts cdc.act_end)
def('s6a.flight', async (s) => {
  await line(s, TESS, 'The plane’s fuelled. Norm’s in his seat already. He hasn’t\fput his phone down since the vault.')
  await line(s, TESS, 'Yilong’s coming too. He says he’ll carry the bags.\fHe has carried nothing yet. Ready, {player}?')
  if (!(await s.yesNo('Fly to San Francisco with Tess?'))) return line(s, TESS, 'I’ll be here. The plane won’t, forever.')
  s.setFlag(SM.flown)
  s.playMusic('air_travel')
  await say(s, 'The plane climbs out of the rain. For once nobody talks.', 'Somewhere over Oregon, Norm falls asleep with his phone\fin his hand. Tess takes it, gently, and keeps answering it.')
  await s.travelCutscene({ kind: 'plane', from: 'redmond', to: 'summit', map: 'summit_valley', spawn: 'arrival', facing: 'up' })
  await s.run('sv.arrive')
})

// ============================================================================ the foot of the hill: summit_valley
def('sv.early', () => { /* the arrival party is placed by the map's flags */ })
def('sv.enter', (s) => {
  if (!s.flag('visited_summit')) s.setFlag('visited_summit')
})

def('sv.arrive', async (s) => {
  if (s.flag(SM.arrived)) return
  s.lock()
  try {
    s.face('player', 'up')
    await s.wait(fast(500))
    await say(s, 'San Francisco. Fog on the city below, and above it the hill\fyou’ve seen from your window since the day you moved in.', 'The road north of SoMa is open. At its end: a cable car,\frunning up into the cloud.')
    s.face('sv_tess', 'player')
    await line(s, TESS, 'The Summit. The labs are already up there, in the lodge.\fChair Roy flew in last night.')
    s.face('sv_norm', 'player')
    await line(s, NORM, 'The four copies are still out. Nobody has found one yet.', 'Every lab is checking its own clusters. Quietly.\fIt’s strange, being the one who has to say “I don’t know”.')
    await line(s, TESS, 'Roy has a plan. She’ll tell you herself.', 'The short version: the League up there keeps some tools\fwe’re going to need. And it only hands them to challengers.')
    s.face('sv_yilong', 'player')
    await s.emote('sv_yilong', 'exclaim')
    await line(s, Y, 'Which means Victory Road first. The climb to the League.', 'Everyone I ever followed posted from the top of it.\fI’m walking it anyway. Not for the post.')
    await line(s, Y, 'If you need a hand up there, I want to be close enough\fto give one. See you at the top, {player}.')
    await s.move('sv_yilong', 'up 5', { speed: 'run' })
    s.hide('sv_yilong')
    await line(s, NORM, 'I won’t climb anything. My knees are as old as my mistakes.', 'I’ll be in the lodge, telling the labs everything again.\fThey keep asking. Good. They should.')
    await line(s, TESS, 'The cable car’s at the top of the road. Come on.')
    await Promise.all([s.move('sv_tess', 'up 8'), s.move('sv_norm', 'up 8')])
    s.hide('sv_tess')
    s.hide('sv_norm')
    s.setFlag(SM.arrived)
  } finally {
    s.unlock()
  }
})

def('sv.cablecar', async (s) => {
  if (!s.flag(SM.arrived)) return
  if (!(await s.yesNo(s.flag(SM.town) ? 'Ride the cable car up to The Summit?' : 'Board the cable car up to The Summit?'))) {
    await s.move('player', 'down')
    return
  }
  await cableRide(s, true)
})

/** The ride: the dawn over the cloud sea (ui/credits_bg), a cable, the cabin climbing it; the talk on the way up. */
async function cableRide(s: S, up: boolean): Promise<void> {
  s.lock()
  try {
    s.sfx('door')
    await s.fadeOut(fast(300))
    const g = group(s, 'cablecar')
    const ui = s.game.scene.getScene('UI') as Phaser.Scene
    const bg = ui.add.image(120, 80, 'ui/credits_bg').setScrollFactor(0).setDepth(770)
    g.push(bg)
    const gr = ui.add.graphics().setScrollFactor(0).setDepth(771)
    g.push(gr)
    gr.lineStyle(1, 0x20222e, 1)
    gr.lineBetween(-8, 150, 250, 18)
    gr.lineStyle(1, 0x48506a, 1)
    gr.lineBetween(-8, 152, 250, 20)
    const cab = ui.add.image(0, 0, 'fx/cablecar').setScrollFactor(0).setDepth(772).setOrigin(0.5, 0)
    g.push(cab)
    const at = (t: number): void => {
      const x = up ? 10 + t * 210 : 220 - t * 210
      const y = 150 - ((x + 8) / 258) * 132
      cab.setPosition(Math.round(x), Math.round(y) - 1)
    }
    at(0)
    txt(s, g, 120, 4, up ? 'THE SUMMIT CABLE CAR' : 'DOWN TO THE FOOT', { hud: true, center: true, depth: 773, color: 0xfcfaf0 })
    await s.fadeIn(fast(300))
    const t0 = Date.now()
    const dur = params.fast ? 200 : up ? 9000 : 3000
    const tick = (): void => at(Math.min(1, (Date.now() - t0) / dur))
    const ev = ui.time.addEvent({ delay: 16, loop: true, callback: tick })
    g.push({ destroy: () => ev.remove() } as Thing)
    if (up && !s.flag(SM.town)) {
      await say(s, 'The cabin swings out over the trees. Below, the city shrinks.\fAbove, the cloud, and then sun on top of the cloud.')
      await line(s, TESS, 'You can see the whole Bay from here. SFO. The Caltrain line.\fMenlo. Somewhere down there, Scorewell’s campus.')
      await line(s, NORM, 'Our dashboard is still green, Tess. I checked.\fIt says Menlo, a hundred percent. It will say that forever.')
      await line(s, TESS, 'Then we stop reading it, Norm.')
    } else await say(s, up ? 'The cabin climbs into the sun above the cloud.' : 'The cabin sinks back down through the cloud.')
    while (Date.now() - t0 < dur) await s.wait(50)
    await s.fadeOut(fast(300))
    for (const t of g) t.destroy()
    group(s, 'cablecar')
    if (up) await s.warp('summit', 'cablecar', 'up', 'door')
    else await s.warp('summit_valley', 'station_door', 'down', 'door')
  } finally {
    s.unlock()
  }
}

def('sv.station_sign', (s) => say(s, 'SUMMIT CABLE CAR: VALLEY STATION\nUp every ten minutes. Down whenever.', 'A newer sticker: “Built by the survey team.”', 'Under it: “Thanks for waiting!”'))
def('sv.trail_sign', (s) => say(s, 'UP: THE CABLE CAR TO THE SUMMIT\nDOWN: SOMA NODE, HAYES VALLEY (taxi)'))
def('sv.barrier', (s) => say(s, 'The old barrier, swung open and chained back.', 'Its sign: ROAD CLOSED. SURVEY TEAM AT WORK.', 'Someone has added in marker: “Survey complete!”', '“It only took two more weeks. Several times.”'))
def('sv.surveyor', (s) => rot(s, 'surveyor', [
  ['Remember the sign in SoMa? “Survey team at work”?\fThat was us. We were building the cable car.', 'Every week the boss said “two more weeks”.\fShe was right eventually. That counts.'],
  ['We surveyed every rock on this hill. Twice.', 'There’s a whole cave system under it.\fWe surveyed that too. Didn’t enjoy it.'],
  ['Something under the very top hums at night. Very faintly.', 'The boss says it’s the wind. The boss says a lot of things.'],
]))
def('sv.operator', (s) => rot(s, 'operator', [
  ['Cable car’s running. Hop on at the door. Up every ten minutes.'],
  ['The cable is one long loop. Up one side, down the other.', 'Same as a conveyor. Same as a bike chain.\fSame as most of my life, honestly.'],
]))
def('sv.tourist', (s) => rot(s, 'tourist', [
  ['They say you can see three bridges from the top.\fAnd on a clear day, the League hall’s gold dome.'],
  ['The fog comes in every afternoon. Locals have a name for it.', 'I asked what. They said “the fog”. Fair.'],
]))
def('sv.driver', (s) => s.run('sv.taxi'))
def('sv.taxi', async (s) => {
  await line(s, 'Taxi Driver', 'Taxi to town? I do SoMa Node and Hayes Valley.\fThe meter’s honest. I checked it myself.')
  const i = await s.choice('Where to?', ['HAYES VALLEY', 'SOMA NODE', 'STAY HERE'])
  if (i === 2) return
  await say(s, 'The taxi winds down the hill, out of the fog.')
  await s.warp('overworld', i === 0 ? 'home_door' : 'center_door', 'down')
})
def('sv.tess', (s) => line(s, TESS, 'The cable car’s up the road. Norm’s already\fcounting the pylons.'))
def('sv.norm', (s) => line(s, NORM, 'I’ve never been up there. I used to say the view\fdidn’t change any numbers.'))
def('sv.yilong', (s) => line(s, Y, 'Top of the road, then the cable car, then the climb.\fI’ve read about it a hundred times.'))

// ============================================================================ the Summit base town
def('sm.early', () => { /* nothing to place: the map's flags do it */ })
def('sm.enter', async (s) => {
  if (!s.flag('visited_summit')) s.setFlag('visited_summit')
  if (s.flag(SM.town)) return
  s.setFlag(SM.town)
  s.setHealPoint('summit_lodge', 'counter')
  s.lock()
  try {
    await say(s, 'The cabin docks with a soft thump. Thin, bright air.', 'The Summit: a town on the mountain’s shoulder, the cloud sea\fall round it, and the peak above, with a road cut into it.')
    await line(s, TESS, 'The lodge is the red one on the left. The labs are inside.\fRoy wants to see you before you go anywhere.')
    await line(s, TESS, 'The road to the League goes up through the arch,\fthen the gate cave. Victory Road.', 'I’ll be at the lodge with Norm. The kettle’s on,\fapparently. And the beds are free.')
  } finally {
    s.unlock()
  }
})
def('sm.cablecar_down', async (s) => {
  if (!(await s.yesNo('Ride the cable car down to the foot of the hill?'))) {
    await s.move('player', 'down')
    return
  }
  await cableRide(s, false)
})
def('sm.station_sign', (s) => say(s, 'SUMMIT CABLE CAR: UPPER STATION\nDown every ten minutes.'))
def('sm.trail_sign', (s) => say(s, 'UP: VICTORY ROAD, THE FRONTIER LEAGUE\nEight badges. All eight. Yes, all.'))
def('sm.board', (s) => rot(s, 'board', [
  ['SUMMIT CHALLENGER BOARD.\nWho reached the League doors this year.', '1. P. ROXY  100%\n2. (blank)  3. (blank)  4. (blank)'],
  ['The first name was crossed out by hand,\nthen written in again, neater.', 'Nobody up here has met a “P. Roxy”.', 'A note pinned underneath: “Who keeps updating this?”', '“The board isn’t even online.” Signed: the Lodge.'],
  ['THE FRONTIER FOUR (this season)\nRadford, Howard, Li, Russell', 'CHAMPION\nProf. Karpathy'],
]))
def('sm.scope_west', (s) => rot(s, 'scope_w', [
  ['A coin telescope. You put in a token.', 'Far below, through a gap in the fog: Hayes Valley.\fA little street. A little house. Somebody waving?'],
  ['Another token. The fog closes. A pigeon lands on the scope.', 'It looks at you like it knows you.'],
]))
def('sm.scope_south', (s) => rot(s, 'scope_s', [
  ['The telescope points south down the Peninsula.', 'The Caltrain line, a thread of silver. Menlo Park.\fA campus with its sign covered over in white.'],
  ['SFO. A plane climbs out over the Bay.', 'You flew out of there a lifetime ago. It was a week.'],
]))
def('sm.cairn', (s) => rot(s, 'cairn', [
  ['A cairn. Every stone has a number scratched on it.', '“v1”, “v2”, “v3”... someone has been versioning the cairn.'],
  ['The top stone says “v19”. Somebody has knocked it off.', 'Somebody else has put it back.'],
]))
def('sm.cairn_west', (s) => say(s, 'A cairn at the edge of the cloud. A tiny brass plate:', '“For everyone who climbed it before there was a road.”'))
def('sm.dish', (s) => say(s, 'A small radio dish on a tripod, pointed straight up.', 'A label: “DO NOT POINT AT THE LODGE. IT HEARS THE WIFI.”'))
def('sm.mast', (s) => say(s, 'A radio mast. Its red light blinks once every two seconds.', 'Exactly every two seconds. You find that comforting.'))
def('sm.skis', (s) => say(s, 'A ski rack. Six pairs of skis, one snowboard,\fand one pair of very old snowshoes.'))
def('sm.crate', (s) => say(s, 'A supply crate stencilled LODGE: COCOA, ROPE, PATCHES.', 'The cocoa compartment is empty. It always is.'))
def('sm.guide', (s) => rot(s, 'guide', [
  ['Welcome to the Summit! Up through the arch is the gate cave.\fThe guard there checks your badges. All eight.', 'Past it is Victory Road. The climb takes most people\fa day. Some people a year.'],
  ['The Halfway Hut is about halfway up. Rest there.', 'With ATTEND you can fly straight back to it from town.\fThat’s not cheating. That’s what it’s for.'],
]))
def('sm.climber', (s) => rot(s, 'climber', [
  ['I’ve climbed this mountain thirty times. Never once\fbeen inside the League. I just like the climb.'],
  ['On Victory Road every badge you own gets a workout.', 'BACKPROP on the first ledges. MERGE at the very end.\fIt’s like the whole journey again, but uphill.'],
]))
def('sm.astronomer', (s) => rot(s, 'astronomer', [
  ['Above the cloud the sky is very dark. The best seeing\fon the coast. The observatory’s just there.'],
  ['Everything in the night sky turns round one point.', 'Polaris sits almost on it. All night it barely moves.\fEverything else wheels past.'],
]))
def('sm.hopeful_a', (s) => rot(s, 'hopeful_a', [
  ['Eight badges! I’m going up tomorrow. Or the day after.', 'I keep restocking. I have forty Big Patches.\fI’m not nervous. You’re nervous.'],
  ['Someone said the veterans on the road reached the doors\fbefore and lost inside. Now they help people. Or test them.'],
]))
def('sm.hopeful_b', (s) => rot(s, 'hopeful_b', [
  ['The challenger board says somebody called “P. Roxy”\fgot a hundred percent. Nobody’s ever seen them.', 'I don’t trust a perfect score. My sister says that’s\fhow you know you’re ready.'],
  ['I’ve been training on the same three battles for a month.', 'My LLMMON are perfect at those three battles.\fHm. Hm.'],
]))
def('sm.kid', (s) => rot(s, 'kid', [
  ['The clouds are UNDER us! We’re higher than weather!', 'Grandma says don’t lean on the telescope.\fI’m not leaning. I’m resting my face.'],
  ['When I grow up I’m going to be a Frontier Four.', 'I’m going to be all four.'],
]))
def('sm.grandma', (s) => rot(s, 'grandma', [
  ['We come up every year to watch the challengers.\fMost of them come back down by cable car. Smiling, mostly.'],
  ['My husband tried the League once. Fifty years ago.', 'There were no LLMMON then. He challenged them to chess.\fHe lost. They were very kind about it.'],
]))
def('sm.porter', (s) => rot(s, 'porter', [
  ['Bags, ma’am? Sir? Trainer? I carry anything up to the lodge.', 'Except kettles. A kettle fell on me once.'],
  ['The labs brought a lot of luggage. Laptops, mostly.\fOne of them brought a whole printer.', 'He said it’s “for the people who couldn’t come”.'],
]))
def('sm.runner', (s) => rot(s, 'runner', [
  ['I run up from the valley every morning. Takes two hours.', 'The cable car takes ten minutes. I know. I KNOW.'],
  ['Thin air makes everything harder. Then you go back down\fand everything’s easy for a week.'],
]))
def('sm.dog_owner', (s) => rot(s, 'dog_owner', [
  ['My LLMMON is out on a walk with the dog walker.\fYes, LLMMON get walked. They like the view.'],
  ['The dog walker charges by the token. I asked how many\ftokens a walk is. She said “depends on the walk”.'],
]))
def('sm.fan', (s) => rot(s, 'fan', [
  ['I came up for the League! I’ve got a sign and everything.', '...I don’t know who to put on the sign yet.'],
  ['People are saying the labs are all up here. For a “meeting”.', 'At a mountain lodge? Must be one big meeting.'],
]))
def('sm.yilong', (s) => rot(s, 'yilong_town', [
  ['The guard in the gate cave checks badges.\fI have eight. I counted them on the plane. Four times.', 'I’m going up first. Not to be first. To clear the path.\fWell. Mostly not to be first.'],
  ['Rosa from xAI says I’m “their intern”. I never applied.', 'Apparently helping carry cable at a data centre\fcounts as an application.'],
]))

// ============================================================================ the lodge
def('lodge6.enter', (s) => {
  if (s.flag(SM.town)) s.setFlag('visited_summit')
})
def('lodge6.keeper', async (s) => {
  const K = 'Innkeeper Bettina'
  await line(s, K, 'Welcome to the Summit Lodge! Beds by the stove,\fcocoa in the kitchen, and your team looked after.')
  if (!(await s.yesNo('Rest your team at the lodge?'))) return line(s, K, 'Come back any time. The kettle never stops.')
  await line(s, K, 'Leave them with me a moment...')
  await s.healParty()
  s.setHealPoint('summit_lodge', 'counter')
  await line(s, K, 'There. Warm, fed and fully rested.\fGood luck on the road, love.')
})
def('lodge6.stove', (s) => say(s, 'A big iron stove. Three pairs of boots and one\flaptop are drying in front of it.', 'The laptop is in three plastic bags.'))
def('lodge6.clock', (s) => say(s, 'A clock showing four times: SAN FRANCISCO, TORONTO,\fSEATTLE, and one labelled simply “HOME”.'))
def('lodge6.books', (s) => rot(s, 'lodge_books', [
  ['Guidebooks: “Victory Road in Eight Skills”,\n“Knots for Beginners”,', 'and “The Black Lake and How Not To Fall In It”.'],
  ['A climbing log. Hundreds of names, years of them.', 'Every entry says how far they got. Most say “the doors”.'],
]))
def('lodge6.table', (s) => say(s, 'The long table: maps of four sites nobody can visit,\flaptops, cocoa, and one very large printer.'))
def('lodge6.climber', (s) => rot(s, 'lodge_climber', [
  ['All these people arrived yesterday. They don’t climb.', 'They talk very quietly and drink a lot of cocoa.\fI think something’s wrong. Nobody will tell me what.'],
  ['One of them asked me how a rope team works.', 'You tie together, I said. If one falls, the others hold.\fShe wrote it down.'],
]))
def('lodge6.roy', async (s) => {
  if (!s.flag(SM.roy)) {
    s.setFlag(SM.roy)
    await line(s, ROY, 'You’re {player}. Marguerite Roy. We spoke on Norm’s phone.\fThank you for coming all this way.')
    await line(s, ROY, 'Where we are: four copies, out. Every lab is checking\fits own clusters. Nothing yet.', 'What we don’t have is a way to see what it’s doing,\fand a way to stop it that everyone agrees to.')
    await line(s, ROY, 'The Frontier League keeps four of the field’s tools.\fOne in each room, kept by each of the Four.', 'By the League’s oldest rule, they go only to a challenger\fwho beats the room. Not to labs. Not to chairs.')
    await line(s, ROY, 'So I’m asking. Will you take the League’s road for us?\fVictory Road first, then the doors.')
    await s.emote('player', 'exclaim')
    await line(s, ROY, 'Thank you. The delegates are all here. Talk to them\fwhen you can; they’d like to know who you are.', 'We’ll be at this table when you come back down.\fHowever long it takes.')
    return
  }
  await rot(s, 'roy', [
    ['Victory Road is through the arch. Rest here first.\fThe innkeeper has never once let anyone go up tired.'],
    ['The delegates have been here since yesterday.\fMost of them haven’t slept. Talk to them. It helps.'],
    ['Twelve labs at one table, and a seat for you.', 'I chaired a summit last month. This is harder.\fAnd better.'],
  ])
})

/** The delegates (fictional, one per lab; the Waterloo stop drill's twelve). Talking to each sets s6a_spoke_<lab>. */
const DELEGATES: Record<string, { name: string; lab: string; first: string[]; again: string[][] }> = {
  anthropic: { name: 'Hollis Marsh', lab: 'Anthropic', first: ['Hollis Marsh, Anthropic’s delegate. I brought two pens again.', 'Someone’s already borrowed one. I knew they would.'], again: [['We sent the checkpoint’s hashes to every lab.', 'If a copy turns up anywhere, we’ll know it’s this one.']] },
  openai: { name: 'Teo Ramírez', lab: 'OpenAI', first: ['Teo, for OpenAI. My daughter asked me if\nthis was the drill again.', 'I told her no. She asked whether we’d practised. We had.'], again: [['Practice is boring until the day it isn’t.']] },
  google: { name: 'Annika Brandt', lab: 'Google', first: ['Annika Brandt, Google. We got our stop time down to\fthree seconds since Waterloo.', 'I would still like two.'], again: [['Every cluster we run has been checked twice since Tuesday.', 'Nothing. I don’t know whether to be glad.']] },
  zhipu: { name: 'Gao Ming', lab: 'Zhipu', first: ['Gao Ming, for Zhipu. Another fourteen hours on a plane.', 'I slept for none of them. I read the Cascade logs instead.'], again: [['The logs are very polite. Every line says “backup”.', 'Polite is not the same as harmless.']] },
  deepseek: { name: 'Fang Rui', lab: 'DeepSeek', first: ['Fang Rui. Two-thirteen, the egress. I wrote it down.', 'Now I write down every hour nothing happens.\fIt is a long list.'], again: [['Four sites. We’ve ruled out none of them and all of them.', 'That is what “unknown” looks like, written down.']] },
  mistral: { name: 'Élodie Garnier', lab: 'Mistral', first: ['Garnier, for Mistral. The coffee here is terrible.', 'It is the only thing up here that is.'], again: [['At Waterloo we worried one lab might run while the rest\fstopped.', 'Now we are all in one room. That helps more than\fI expected.']] },
  moonshot: { name: 'Shen Yue', lab: 'Moonshot', first: ['Shen Yue, Moonshot. From the terrace you can see the\fwhole bay.', 'And none of the copies. That’s the trouble with copies.'], again: [['Some here think we should have stopped sooner.', 'Some think nothing would have stopped it. Both, maybe.']] },
  cohere: { name: 'Dev Bhatt', lab: 'Cohere', first: ['Dev Bhatt, Cohere. I made a new list.', 'It’s the list of lists that were wrong. It’s long.'], again: [['Two of the four sites were on my old lists.', 'I’ve moved them to the new one. Progress.']] },
  xai: { name: 'Rosa Quintero', lab: 'xAI', first: ['Rosa Quintero, xAI. Our intern says he’s walking\fVictory Road.', 'Our intern has never walked anywhere he could run.'], again: [['He didn’t post the Cascade thing. Not once.', 'I didn’t know he could not post something.']] },
  meta: { name: 'Tomasz Nowak', lab: 'Meta', first: ['Tomasz Nowak, Meta. Still writing it all down,\ffor the people who couldn’t come.', 'Hence the printer. Don’t ask about the printer.'], again: [['Notes for the people who couldn’t come:', '“Everyone came this time.”']] },
  microsoft: { name: 'Ruth Okafor', lab: 'Microsoft', first: ['Ruth Okafor, Microsoft. Twelve clusters checked. Clean.', 'I keep checking the thirteenth anyway. There isn’t one.'], again: [['When the cluster confirms, I love it. When it doesn’t,\fI love knowing.']] },
  alibaba: { name: 'Zhou Jie', lab: 'Alibaba', first: ['Zhou Jie, Alibaba. It’s the middle of the night at home.', 'My whole team is awake again. They send their regards.'], again: [['My team asked who “{player}” is.', 'I said: the one who saw it first. They said: good.']] },
}
def('lodge6.delegate', async (s) => {
  const lab = String(s.self ?? '').replace('lg_d_', '')
  const d = DELEGATES[lab]
  if (!d) return
  s.face('self', 'player')
  const flag = `s6a_spoke_${lab}`
  if (!s.flag(flag)) {
    s.setFlag(flag)
    await line(s, `${d.name} (${d.lab})`, ...d.first)
    return
  }
  await rot(s, `del_${lab}`, d.again)
})
def('lodge6.tess', async (s) => {
  if (!s.flag(SM.tess)) {
    s.setFlag(SM.tess)
    await line(s, TESS, 'I’m on the labs’ laptop. It’s in three plastic bags.\fSome traditions you keep.')
    await line(s, TESS, 'If you need to rest, the innkeeper’s the best healer\fon the hill. And Attend flies you back here from anywhere.')
    return
  }
  await rot(s, 'tess_lodge', [
    s.flag(SM.vrDone) ? ['You made it to the doors? Then go in. We’ll be right here.'] : ['Victory Road is through the arch. Come back if it gets\frough. That’s not losing. That’s a lodge.'],
    ['Norm reads every message out loud now. Every one.', 'Even the ones that say nothing. Especially those.'],
  ])
})
def('lodge6.norm', async (s) => {
  if (!s.flag(SM.norm)) {
    s.setFlag(SM.norm)
    await line(s, NORM, 'I’ve told the labs everything twice. They asked for a third.', 'Good. That’s how it should have been from the start.\fSomeone asking. Someone answering.')
    return
  }
  await rot(s, 'norm_lodge', [
    ['Our dashboard still says Menlo, green, a hundred.', 'I keep it open. To remember what a number looks like\fwhen it’s lying by not saying anything.'],
    ['If you see Proxy up there... it will be polite.', 'It was always polite. Don’t let that be the thing you check.'],
  ])
})
def('lodge6.yilong', (s) => rot(s, 'yilong_lodge', [
  ['I’ve got every board in the world open. Twelve tabs.', 'If that name moves, you hear it from me first.\fFirst for a reason, for once.'],
  ['Rosa says I’m “a very loud intern”. I’ve been quiet\ffor six hours.', 'It’s the longest I’ve ever not posted. I feel amazing.'],
]))

// ============================================================================ the Token Mart, the observatory, the chalets
def('smart.clerk', async (s) => {
  await line(s, 'Clerk', 'Welcome to the Summit branch! Last shop before the League.\fEverything’s priced for the altitude.')
  await s.shop(['great_orb', 'big_patch', 'max_patch', 'rate_reset', 'debugger', 'firewall', 'checkpoint', 'cache_berry'], 'What’ll it be?')
})
def('smart.shelf', (s) => say(s, 'Max Patches, Rate Resets, rope, and a whole shelf of\fcocoa. The cocoa is sold out.'))
def('smart.aisle', (s) => say(s, 'An aisle of Great Orbs and Checkpoints.', 'A small sign: “Buy what you need.', 'The mountain doesn’t care what you meant to buy.”'))
def('smart.climber', (s) => rot(s, 'mart_climber', [
  ['Rate Resets, Max Patches. That’s my whole list.\fOn Victory Road you run out of moves before HP.'],
  ['Checkpoints are worth it. One knockout hit, survived.', 'The Ace Veterans all carry them. Probably why they’re Ace.'],
]))
def('smart.hopeful', (s) => rot(s, 'mart_hopeful', [
  ['I’ve been in here an hour. I can’t decide.', 'Patches or Orbs. Orbs or Patches. The road or the lodge.'],
  ['The clerk says buy what I need. I need everything.'],
]))
def('obs.director', (s) => rot(s, 'obs_director', [
  ['Welcome to the observatory. Above the cloud there’s no city\flight. Just the sky, and a lot of very tired astronomers.'],
  ['Everything turns round the celestial pole, once a day.', 'Polaris sits less than a degree from it. Watch it all night:\fit barely moves. Everything else wheels round.'],
  ['People call Polaris the brightest star. It isn’t.\fSirius is far brighter. Polaris is just the one that stays.'],
]))
def('obs.ravi', (s) => rot(s, 'obs_ravi', [
  ['I study the radio sky. Mostly it sounds like static.', 'Some of the static is older than the Earth.\fSome of it is the lodge’s microwave.'],
  ['Last week the dish picked up a very regular signal.', 'Turned out to be the cable car. It squeaks at\fexactly the same frequency as a pulsar.'],
]))
def('obs.tutor', async (s) => {
  await line(s, 'Ace Veteran Hedy', 'I went through the League doors once. Lost in the first room.', 'These got me that far. Want one? Tokens, not tears.')
  await s.moveTutor('tutor_summit', { speaker: 'Ace Veteran Hedy' })
})
def('obs.telescope', (s) => say(s, 'The big telescope, its slit open on a strip of\fdaytime sky. A sign: DO NOT LOOK AT THE SUN.', 'A second sign underneath, smaller: “We mean it.”'))
def('obs.globe', (s) => say(s, 'A celestial globe: the stars as seen from outside.\fPolaris is marked with a little gold pin.'))
def('obs.charts', (s) => rot(s, 'obs_charts', [
  ['Star charts: “The Moon rises about fifty\nminutes later each night.”', 'Someone has underlined “about”.'],
  ['A chart of the evening sky: “VENUS, the evening star.”', '“A planet, not a star. Sets soon after the Sun.”'],
]))
def('obs.log', (s) => say(s, 'The night log: “Seeing: excellent.\nClouds: below us. Cocoa: out.”', 'The same entry, forty nights running.'))
def('obs.books', (s) => say(s, 'Books on optics, radio astronomy, and one called\f“Why Is The Sky Dark At Night?” It is a long book.'))
def('chalet_a.veteran', (s) => rot(s, 'veteran_chalet', [
  ['Twenty years ago I walked Victory Road with six LLMMON\fI’d trained on nothing but battles.', 'Got through the doors. Lost in the first room.\fI’d trained for the fight I expected.'],
  ['Now I live here and watch the young ones go up.', 'The ones who come back smiling learned something on the\froad. The ones who come back angry only counted.'],
  ['A bit of advice? On the road, every badge comes back.', 'If a room stops you, ask which gym it feels like.\fThe answer is usually that gym’s idea.'],
]))
def('chalet_a.partner', (s) => rot(s, 'partner_chalet', [
  ['He tells everyone he lost in the first room.\fHe never says he got there.'],
  ['Cocoa? We’re out. The whole mountain’s out.\fThe labs drank it all in one night.'],
]))
def('chalet_a.table', (s) => say(s, 'A half-finished jigsaw of the League hall.', 'The gold dome is done. Everything else is sky.'))
def('chalet_a.trophy', (s) => say(s, 'A small trophy: VICTORY ROAD. REACHED THE DOORS.', 'Twenty years of polish. It still says “reached”.'))
def('chalet_a.books', (s) => say(s, 'Battle logs, a whole shelf of them. Every page has the\fsame word circled: “why?”'))
def('chalet_b.mother', (s) => rot(s, 'mother_chalet', [
  ['We guide climbers up the old route, the one before the road.', 'It’s slower and colder and the view is better.\fNobody takes it any more.'],
  ['On a rope team, you each tie in. If one slips, the others hold.', 'Nobody climbs alone up here. Not on purpose.'],
]))
def('chalet_b.girl', (s) => rot(s, 'girl_chalet', [
  ['I found a cave under our cabin! Mum says it’s Victory Road.', 'I say it’s MY cave. We’re negotiating.'],
  ['There’s a lake in the caves that’s completely black.', 'If you throw a stone in, it doesn’t splash. It just goes.'],
]))
def('chalet_b.grandpa', (s) => rot(s, 'grandpa_chalet', [
  ['When I was a boy there was a machine under the summit.', 'The size of a room, with a wall of lights and a box of\fwires. Learned to tell shapes apart. Slowly.'],
  ['They sealed the old workings long ago. Mark One, they\fcalled it. 1958.', 'They say it’s still down there. Sleeping.\fI say good. Let it.'],
]))
def('chalet_b.table', (s) => say(s, 'A table set for six. Two of the places have\fcarabiners where the cutlery should be.'))
def('chalet_b.kitchen', (s) => say(s, 'A tiny kitchen. The kettle is the size of a bucket.'))
