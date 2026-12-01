// The Seattle ferry (Stage 5b, CONTENT-S5B): M/V LESCHI II across Lake Washington to the east landing, on a day the
// floating bridge is shut for the storm. Four decks: the car deck (the ramp, trucks, bikes, a kid in a car), the
// passenger deck (the galley's chowder heals; the purser; a mother and toddler; a cable tech with an odd work order),
// three cabins (a napping trainer, a writer, the crew's stores), the top deck in the rain (rival battle 4) and the
// wheelhouse (the captain). Maps: tools/maps/redmond.py (ferry_*). Flags: FLAGS.md (Stage 5b).
//
// Seam: Seattle's pier-end trigger (S5A, `sea.ferry_gate`) calls `s5b.ferry` once the player has the Attention Badge.
// The first crossing ends when the rival battle is done (the captain calls the landing); later crossings are short
// (the boat sails as you board and the ramp opens on the far side). The ramp drops you at whichever shore the boat
// is at: `lake_crossing`/`ferry_slip` or `seattle`/`seattle_ferry_pier`.
//
// Yilong's arc: at Waterloo he asked "What do we do?". On the top deck he has decided: he is going up the pass to help
// (carry cable for Tess at the Data Centre), not to post. He battles the player once more, as a check that they are
// ready, not for a leaderboard. Nobody's relative (STORY_BIBLE §3).

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { registerMusicAlias } from '../systems/music'
import { params } from '../params'
import { gfx, group } from './waveDraw'

registerMusicAlias('ferry', ['seattle', 'bay_crossing', 'caltrain'])

export const FY = {
  aboard: 's5b_ferry_aboard', crossed: 's5b_ferry_crossed', arrived: 's5b_ferry_arrived', to: 's5b_ferry_to',
  rival: 's5b_rival_done', rivalLost: 's5b_rival_lost', chowder: 's5b_chowder', captain: 's5b_captain',
  writer: 's5b_writer_joke', toddler: 's5b_toddler',
} as const
const Y = 'Yilong'
const CAPTAIN = 'Captain Sato'
const DECKHAND = 'Deckhand'
const starterId = (s: S): string => String(s.getFlag('starter') ?? 'glm')
const rotate = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `fy_${key}`, pages)

/** Horn, then a line. */
async function horn(s: S, text: string): Promise<void> {
  s.sfx('truck')
  await s.shake(300, 1)
  await say(s, text)
}

// ============================================================================ boarding (called from Seattle's pier)
def('s5b.ferry', async (s) => {
  await line(s, DECKHAND, 'M/V Leschi II, east shore crossing! The floating bridge is shut\ffor the storm, so today it’s us or a very long walk.')
  const first = !s.flag(FY.crossed)
  if (!(await s.yesNo(first ? 'Board the ferry to the east shore?' : 'Cross to the east shore?'))) {
    await line(s, DECKHAND, 'We run till the storm blows out. Come back any time.')
    return
  }
  s.setFlag(FY.to, 'east')
  s.setFlag(FY.aboard)
  s.setFlag(FY.arrived, !first)
  await s.warp('ferry_car', 'ramp', 'up')
})

// ============================================================================ the car deck
def('fy.car_early', () => {})
// the wheelhouse windows (A-7): the window stamps show a sunny sky, so the glass is painted over with the storm
// outside: low grey cloud, a dark chop on the lake, rain on the panes (tools/maps/redmond.py ferry_bridge: windows at x 2, 5, 8)
def('fy.bridge_early', (s) => {
  const g = group(s, 'storm')
  const gr = gfx(s, g)
  for (const wx of [2, 5, 8]) {
    const x = wx * 16 + 7
    const y = 8
    gr.fillStyle(0x5c6878, 1)
    gr.fillRect(x, y, 18, 8)
    gr.fillStyle(0x2c3c4c, 1)
    gr.fillRect(x, y + 8, 18, 7)
    gr.fillStyle(0x8898a8, 1)
    for (const [dx, dy] of [[2, 1], [9, 3], [14, 0], [5, 9], [12, 11], [16, 6]]) gr.fillRect(x + dx, y + dy, 1, 3)
    gr.fillStyle(0xdcd8c8, 1)
    gr.fillRect(x + 8, y, 2, 15)
    gr.fillRect(x, y + 7, 18, 2)
  }
})
def('fy.car_enter', async (s) => {
  if (!s.flag(FY.aboard)) return
  s.clearFlag(FY.aboard)
  await horn(s, 'The horn sounds. The ramp swings up and the deck shudders as the\fferry pulls away from the pier.')
  if (s.flag(FY.arrived)) {
    await s.fadeOut(300)
    await s.wait(params.fast ? 10 : 600)
    await s.fadeIn(300)
    await horn(s, s.getFlag(FY.to) === 'east' ? 'The lake slides by in the rain. Before long the ramp comes down\fat the east landing.' : 'The lake slides by in the rain. Before long the ramp comes down\fat the Seattle pier.')
    return
  }
  await line(s, DECKHAND, 'Forty minutes across. Galley’s upstairs, chowder’s hot.\fTop deck if you like getting rained on.')
})
def('fy.ramp', async (s) => {
  if (!s.flag(FY.arrived)) {
    await line(s, DECKHAND, 'Whoa! Ramp’s up till we dock. That’s the lake down there.')
    await s.move('player', 'up')
    return
  }
  const east = s.getFlag(FY.to) === 'east'
  s.setFlag(FY.crossed)
  s.sfx('door')
  if (east) await s.warp('lake_crossing', 'ferry_slip', 'right')
  else await s.warp('seattle', 'seattle_ferry_pier', 'right')
})
def('fy.deckhand', async (s) => {
  if (s.flag(FY.arrived)) return line(s, DECKHAND, s.getFlag(FY.to) === 'east' ? 'East landing! Mind the gap and the gulls.' : 'Seattle pier! Mind the gap and the gulls.')
  await rotate(s, 'deckhand', [
    ['Car deck’s my office. Floor moves, walls drip, and the parking is perfect.'],
    ['Folks ask why a ferry, with two floating bridges right there.', 'Storm days, they close the bridges. Then everyone remembers us.'],
    ['Lock your brakes, mind the chains, and don’t feed the gulls.', 'The gulls are not on the manifest.'],
  ])
})
def('fy.carkid', (s) => rotate(s, 'carkid', [
  ['Are we there yet?', '...Are we there yet?'],
  ['Mom says “are we there yet” is five words. I counted four.', 'Then she said “yet” counts double when I say it.'],
  ['I named my LLMMON “Are We There Yet”. It’s too long for the screen.', 'The screen calls it “Are We Th”.'],
]))
def('fy.driver', (s) => rotate(s, 'driver', [
  ['Delivery run to Redmond. Paper. A whole truck of paper.', 'Print shops over there go through it like nothing.'],
  ['Every box says FRAGILE. It’s paper. What’s going to happen, it’ll fold?'],
]))
def('fy.robotaxi', (s) => say(s, 'A robotaxi with no one inside. Its screen reads:\f“PARKED. PLEASE DO NOT ASK ME FOR DIRECTIONS AT SEA.”'))
def('fy.food_truck', (s) => say(s, 'A food truck: TERIYAKI ON WHEELS. Shut for the crossing.\fA sticky note: “back in 40 min (ferry time)”.'))
def('fy.fuel_truck', (s) => say(s, 'A small tanker of heating oil. Its chains are double-checked.'))
def('fy.bus', (s) => say(s, 'A shuttle bus, empty, bound for the campus in Redmond.\fA sign in the window: DRIVER ON UPPER DECK. DRINKING CHOWDER.'))
def('fy.bikes', (s) => say(s, 'Bikes, three deep, dripping. One has a sticker:\f“REDMOND: BICYCLE CAPITAL OF THE NORTHWEST.”'))

// ============================================================================ the passenger deck
def('fy.main_enter', () => {})
def('fy.cook', async (s) => {
  const C = 'Cook'
  if (!s.flag(FY.chowder)) {
    s.setFlag(FY.chowder)
    await line(s, C, 'Clam chowder! House rule: anybody who battles on my boat\feats free. Battling’s cold work in the rain.')
  } else await line(s, C, 'Another bowl? It’s the same pot. It’s always the same pot.')
  if (!s.state.party.length) return
  if (!(await s.yesNo('Have a bowl of chowder?', { speaker: C }))) return line(s, C, 'Suit yourself. More for the deckhand.')
  await s.healParty()
  s.setHealPoint('ferry_main', 'stairs')
  await line(s, C, 'There. Warm all the way through. Your team too.')
})
def('fy.espresso', (s) => say(s, 'An espresso machine bolted to the counter, for when the lake\fgets choppy. It has a little seatbelt.'))
def('fy.purser', (s) => rotate(s, 'purser', [
  ['Fares are by vehicle and by passenger. Not by the length of your name.', 'I hear they do it that way in Redmond. In the print shops.'],
  ['Lost and found is mostly umbrellas. One sock. A whole sourdough loaf.'],
  ['The top deck’s open, but hold the rail. The lake doesn’t care who you are.'],
]))
def('fy.board', (s) => say(s, 'SAILINGS: SEATTLE - EAST LANDING. STORM SERVICE.\fNext: when we get there.'))
def('fy.poster', (s) => say(s, 'An old photo: a side-wheel ferry crossing this same lake,\flong before the floating bridges. The caption is too faded to read.'))
def('fy.mom', (s) => rotate(s, 'mom', [
  ['She’s asked “why” fourteen times since Seattle.', 'Why is the lake wet. Why is a ferry. Why is fourteen.'],
  ['We’re going to see her grandad in Redmond. He prints posters.', 'Lately all the posters say the same thing, he says.'],
]))
def('fy.toddler', async (s) => {
  if (!s.flag(FY.toddler)) {
    s.setFlag(FY.toddler)
    await say(s, 'The toddler points at your LLMMON.', 'Toddler: Big... big cat!')
    await say(s, 'It is not a cat. You decide not to explain.')
    return
  }
  await say(s, 'Toddler: Why?')
})
def('fy.cable_tech', (s) => rotate(s, 'cable', [
  ['Twelve spools of fibre, to a data centre up the Cascades.', 'Rush job. Came in at four this morning.'],
  ['Funny thing. The work order came from a scheduler account.', 'Nobody I’ve spoken to placed it. They all say it looks right, though.'],
  ['Cascade’s been ordering cable all week. Cable, power, cooling.', 'Somebody up there is getting very big, very fast.'],
]))
def('fy.reader', (s) => rotate(s, 'reader', [
  ['I’m reading lecture notes. “Let’s build the GPT tokenizer.”', 'Turns out models don’t read letters. They read chunks.'],
  ['The chunks come from counting pairs and gluing the common ones.', 'Over and over. Like a printer buying whole words in metal.'],
  ['Did you know “ chowder” with a space in front is a different chunk', 'from “chowder” without one? In some tokenizers. Weird, right?'],
]))

// ============================================================================ the cabins
def('fy.cabin_sign', (s) => say(s, 'CABINS A-C. QUIET PLEASE. Someone has added in pen:\f“especially A”.'))
def('fy.steward', (s) => rotate(s, 'steward', [
  ['Cabin A’s passenger sleeps the whole way. Every trip. Battles if you wake him.'],
  ['Cabin C is crew. You can look, just don’t take the good towels.'],
]))
def('fy.writer', async (s) => {
  const W = 'Writer'
  if (s.flag(FY.writer)) {
    return rotate(s, 'writer', [
      ['Draft two: “I asked the model to count the r’s in strawberry.', 'It counted the chunks instead.” Better? Worse? Don’t answer.'],
      ['Nobody laughs at tokenizer jokes. They don’t get the... pieces.'],
    ])
  }
  s.setFlag(FY.writer)
  await line(s, W, 'Oh! Hello. I’m writing a comedy set for a club in Redmond.\fEvery joke is about tokens. It’s a niche crowd.')
  const i = await s.choice('Want to hear one?', ['Sure', 'No thanks'])
  if (i === 1) return line(s, W, 'Fair. Neither did the last ferry.')
  await line(s, W, 'Why did the emoji miss the bus?', 'It took four bytes to say goodbye.')
  await say(s, '...')
  await line(s, W, 'A strawberry emoji really is four bytes. I checked!\fThe jokes are true. That’s the problem with them.')
})
def('fy.writer_desk', (s) => say(s, 'Pages of crossed-out jokes. One survives, circled:\f“A tokenizer walks into a bar. Then a ba. Then a b.”'))
def('fy.crew', (s) => rotate(s, 'crew', [
  ['Crew cabin. You’re not crew. But you look like you’d help in a storm.', 'Take what’s on the bunk. Company stock, we’ve got plenty.'],
  ['When the bridge closes, we run double shifts. Nobody complains.', 'Well. Everybody complains. Nobody stops.'],
]))
def('fy.crew_boxes', (s) => say(s, 'Boxes of life jackets, flares, and one box labelled “SPARE CHOWDER”.'))

// ============================================================================ the top deck
def('fy.top_early', () => {})
def('fy.top_enter', async (s) => {
  if (!s.flag('s5b_top_seen')) {
    s.setFlag('s5b_top_seen')
    await say(s, 'Wind and rain across the top deck. Grey water to every side,\fthe city behind you, the east shore a dark line ahead.')
  }
})
def('fy.bench', (s) => say(s, 'A wet bench. A plaque: “DONATED BY THE FRIENDS OF THE OLD LAKE FERRIES.”'))
def('fy.funnel', (s) => say(s, 'The funnel hums. Warm air drifts out of it, and so does a gull,\fwhich seems to live there.'))
def('fy.life_ring', (s) => say(s, 'A life ring stencilled M/V LESCHI II.'))
def('fy.gull_kid', (s) => rotate(s, 'gull', [
  ['That gull has followed us since Seattle. I named it Context.', 'Because it doesn’t go away.'],
  ['If I throw a chip it’ll come. If I throw two chips, three gulls come.', 'Scaling laws.'],
]))
def('fy.couple', (s) => rotate(s, 'couple', [
  ['We got engaged on this ferry. Ten years ago, in a storm just like this.', 'We ride it every anniversary. She says the rain is part of it.'],
  ['She’s inside with the chowder. I’m out here getting rained on.', 'That’s been the marriage, honestly. It works.'],
]))

// Rival battle 4: the trigger across the deck (and talking to him) starts it.
def('fy.yilong_see', (s) => s.run('fy.yilong'))
def('fy.yilong', async (s) => {
  if (s.flag(FY.rival)) return
  s.lock()
  await s.emote('fy_yilong', 'exclaim')
  s.face('fy_yilong', 'player')
  s.face('player', 'fy_yilong')
  const id = `rival_yilong4_${starterId(s)}`
  if (s.flag(FY.rivalLost)) {
    await line(s, Y, 'Healed? Good. Again. Same deal: not for the post.')
  } else {
    await line(s, Y, '{player}! Top deck. I’ve been up here since Seattle.\fThere’s rain in my phone.')
    await line(s, Y, 'Remember Waterloo? I asked you what we do.\fI kept asking it the whole flight. So I decided.')
    await line(s, Y, 'Tess needs people up at Cascade. To carry cable, read logs, hold doors.\fI said yes. Not to post. To help.')
    await line(s, Y, 'Up there, nobody gets a rematch. So: one battle, first.\fNot for a leaderboard. To see if we’re ready.')
  }
  const r = await s.trainerBattle(id, { scriptWhiteOut: true, background: 'ferry_deck' })
  s.unlock()
  if (r.outcome !== 'win') {
    s.setFlag(FY.rivalLost)
    await line(s, Y, 'Not ready. Okay. That’s what this was for.\fGo and have some chowder. I’ll wait right here.')
    await s.whiteOut()
    return
  }
  s.setFlag(FY.rival)
  await line(s, Y, 'Okay. We’re ready. You more than me.', 'You know what I noticed? I didn’t think about the post once.\fNot once. That’s new.')
  await line(s, Y, 'Tess gave me two Max Patches “for the mountain”.\fOne of them is yours.')
  await s.giveItem('max_patch', 1)
  await line(s, Y, 'Get your badge in Redmond first. The ranger at the pass\fwon’t let anyone up without one. I checked. Twice.')
  await line(s, Y, 'See you up the pass. I’ll be the one carrying the most cable.\fProbably.')
  await s.move('fy_yilong', 'left 4, down')
  s.hide('fy_yilong')
  await s.wait(params.fast ? 10 : 300)
  s.setFlag(FY.arrived)
  await horn(s, '(Over the speaker) This is your captain. We are making our approach\fto the east landing. Drivers, please return to your vehicles.')
  await say(s, 'The east shore comes out of the rain: a landing, a long floating\fbridge, and beyond it the lights of Redmond.')
})

// ============================================================================ the wheelhouse
def('fy.captain', async (s) => {
  if (!s.flag(FY.captain)) {
    s.setFlag(FY.captain)
    await line(s, CAPTAIN, 'Visitors on my bridge? Fine, fine. Keep your hands off the helm.')
    await line(s, CAPTAIN, 'Before the floating bridges, ferries crossed this lake every day.\fNow it’s just us, and only when the storm shuts the bridges.')
    await line(s, CAPTAIN, 'Floating bridges are a strange thing. Concrete pontoons full of air,\fchained to the lake bed. Some of the longest anywhere are here.')
    return
  }
  if (!s.flag(FY.arrived)) return line(s, CAPTAIN, 'We dock when we dock. The lake sets the schedule, not me.')
  await rotate(s, 'captain', [
    ['Ramp’s down. Off you go. Mind the floating bridge, it sways.'],
    ['Thirty years on this lake. It has never once been on time.', 'Neither have I. We get on.'],
  ])
})
def('fy.mate', (s) => rotate(s, 'mate', [
  ['Radar’s full of rain. Ahead’s the east landing. Behind’s the city.'],
  ['The captain talks to the boat. The boat doesn’t answer. Mostly.'],
]))
def('fy.helm', (s) => say(s, 'The wheel, polished by thirty years of hands.\fYou decide not to touch it.'))
def('fy.radar', (s) => say(s, 'The radar sweeps round and round. Green blobs of rain,\fa long thin line across the lake: the floating bridge.'))
