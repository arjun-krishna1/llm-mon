// Hayes Valley, Route 101 and SoMa Node: townsfolk, signs, trainers.

import { F, def, line, say, starterName, text, type S } from './util'
import { eggLine } from './eggs'

/** Pick a line by story progress: before the starter / after it. */
function byProgress(s: S, before: string[], after: string[]): Promise<void> {
  return say(s, ...(s.flag(F.rescueDone) ? after : before))
}

// ============================================================================ Hayes Valley
text('hayes.town_sign', 'HAYES VALLEY\nWhere small towns train big dreams.')
def('hayes.mailbox', (s) =>
  say(s, '{player}’s new house. There’s already a flyer in the mailbox.',
    '“Is your LLMMON hallucinating? Ask your professor about Grounding!”'))
text('hayes.truck', 'MYTHOS MOVERS\nWe carry the weight. All of it.')

def('hayes.boy', (s) => byProgress(s,
  ['The tall grass on Route 101 is full of wild LLMMON!',
    'Mom says I can’t go in until I’m ten.\fOr until I’m “aligned”. I don’t know what that means.'],
  ['Whoa, you got a LLMMON?! Does it have a system prompt? Can it do my homework?',
    '...Don’t tell my mom I asked that.']))

def('hayes.mover', (s) => say(s,
  'Mythos Movers, at your service!\fLast week we moved a whole data centre. This week, your couch.',
  'Careful with that box marked FRAGILE: WEIGHTS. Took four of us to lift it.'))

def('hayes.woman', async (s) => {
  if (s.flag('egg_tensor')) {
    await say(s, 'Have you met Tensor? My dog. He\u2019s out back.', 'He has more dimensions than you\u2019d think. Mostly snack-related.')
    s.clearFlag('egg_tensor')
    return
  }
  s.setFlag('egg_tensor')
  await byProgress(s,
    ['Welcome to Hayes Valley!\fIt’s a small town, but everyone here remembers everything.',
      'Huge context window, this street. Gossip travels fast!'],
    ['I heard you saved the professor from a HalluciHound! See? Gossip travels fast.'])
})

def('hayes.elder', (s) => eggLine(s, 'elder', [
  ['In my day, LLMMON had a hundred million parameters and we were GRATEFUL.',
    'Now they come out of the grass able to write sonnets. Kids these days...'],
  ['Karl\u2019s rolling in this afternoon.', 'Karl the Fog, kid. Bring a hoodie. Everyone in this town owns eleven.'],
]))

def('hayes.girl', async (s) => {
  if (!s.flag(F.rescueDone)) {
    await s.say('Professor Karpathy explains everything from scratch.\fEven “hello”. ESPECIALLY “hello”.')
  } else {
    await s.say(`Is that ${starterName(s)}? It’s so cute! Does it bite? Does it... byte?`)
  }
})

def('hayes.techie', (s) => say(s,
  'See that dish on the lab roof?\fIt streams benchmark results from all over the region.',
  'Ninety percent of what it receives is spam.\fThe other ten percent is also spam, but with charts.'))

// ============================================================================ Route 101
text('route.sign_south', 'ROUTE 101\n▲ SoMa Node     ▼ Hayes Valley')
text('route.sign_north', 'ROUTE 101\n▼ Hayes Valley')

// FIX-CHAIN: the angler by the pond is Route 101's rest stop (Calvin's sight line is just south):
// he lets a tired team sit by the water, as often as you like. The first free heal past the hiker,
// before the north grass and Tiana; the Model Center in SoMa Node is the next one.
def('route.angler', async (s) => {
  await eggLine(s, 'angler', [
    ['Shh! You’ll scare the fish.',
      '...There are no fish in this pond. I’m waiting for a LLMMON to hallucinate one.'],
    ['This morning a driverless car stopped right there to let a goose cross.',
      'It\u2019s still waiting. Very polite car. Very slow goose.'],
  ])
  if (!s.state.party.length) return
  if (!(await s.yesNo('Long day? Sit by the pond a while and rest your team?', { speaker: 'Angler' }))) return
  await s.fadeOut(300)
  await s.healParty()
  await s.fadeIn(300)
  await line(s, 'Angler', 'Nothing biting. Nothing hurting, either.\fSit with me any time. The grass up north bites back.')
})

def('route.grass_researcher', (s) => byProgress(s,
  ['I’m benchmarking this tall grass.\fSo far it scores 98% on Being Grass. State of the art!'],
  ['Wild LLMMON hide in tall grass. If your team needs a rest, walk around it!',
    'And if you hop down a ledge, it’s a one-way trip.\fGreat shortcut home, though.',
    'Field note: watch the Mistral Mediums in this grass.\fA Mistral breeze scatters GLM\u2019s careful graphs.']))

def('route.picnic_girl', (s) => eggLine(s, 'picnic', [
  ['I saw the whole thing from my picnic blanket!\fThat HalluciHound was SO sure it was a golden retriever.',
    'It also told me the sky is a software update. It was very convincing.'],
  ['Have you seen a burrito anywhere? I lost one on this route.', 'Mission style. Foil-wrapped. Still warm, probably. Burritos are resilient.'],
]))

def('route.field_notes', (s) => say(s,
  'Pages of field notes are scattered round an old stump.',
  '“Wild HalluciHound, day 3. Claims to be a golden retriever.”',
  '“Now claims to be a lawyer. Do NOT ask it for sources.”'))

def('route.hiker', async (s) => {
  const H = 'Hiker'
  if (s.flag('route_hiker_heal')) {
    if (!s.flag('route_hiker_berry')) {
      s.setFlag('route_hiker_berry')
      await line(s, H, 'Back again? You\u2019re keen. I like keen.\fHere, I picked too many of these.')
      await s.giveItem('context_berry', 1)
      await line(s, H, 'A Context Berry. Give it to a LLMMON to hold.\fWhen it\u2019s worn down to half, it has a snack and perks up.')
      return
    }
    await line(s, H, 'Cache still clear? Good.\fFor anything more, there\u2019s the Model Center in SoMa Node.')
    return
  }
  await line(s, H, 'I\u2019m touching grass. Doctor\u2019s orders. Twice a day, after meals.')
  await line(s, H, 'Long walk, huh? Your LLMMON look like they\u2019re carrying a full context window.')
  if (!s.state.party.length) return
  await line(s, H, 'Here, let me clear their cache. Old hiker\u2019s trick.')
  await s.fadeOut(300)
  await s.healParty()
  await s.fadeIn(300)
  s.setFlag('route_hiker_heal')
  await line(s, H, 'Good as new! Only works once, mind. My trick, not your LLMMON.')
})

// ---- trainers (rt_calvin / rt_tiana): the engine's default trainer flow shows
// preBattle / postBattle from src/game/data/trainers.ts; no script needed.

// ============================================================================ SoMa Node
text('soma.town_sign', 'SOMA NODE\nThe city that never stops shipping.')
// INTEG-S6: the survey was the Summit's cable car (summit.ts). Once the player has been to the foot of the hill
// (`s6a_arrived`), the signs and the guard say so, and the guard's taxi runs up there (the valley's taxi runs back down).
const SUMMIT_SEEN = 's6a_arrived'
def('soma.road_closed', (s) => (s.flag(SUMMIT_SEEN)
  ? say(s, 'ROAD NORTH: OPEN TO TAXIS\nThe Summit cable car. Survey complete!')
  : say(s, 'ROAD CLOSED\nSurvey team at work. Thanks for waiting!')))
def('soma.gym_door', (s) => say(s,
  'SOMA NODE GRADIENT GYM\nLeader: Rumelhart',
  s.hasBadge('gradient')
    ? 'A new line under the name:\n“Latest badge holder: {player}.”'
    : '“Every answer is downhill from here.”\nThe new floor is open!'))
def('soma.apartment', (s) => eggLine(s, 'apt', [
  ['NODE HEIGHTS APARTMENTS\nResidents only. Badge in, please.',
    'A sticky note under the buzzer:\n\u201cAt a hackathon. Back in 48 hours. Or 72.\u201d'],
  ['A flyer on the door:\n\u201cROOFTOP COLD PLUNGE NOW OPEN\u201d', '\u201cResidents only. Screaming permitted 7-9 AM.\u201d'],
]))
def('soma.cafe', (s) => eggLine(s, 'cafe', [
  ['CAFE LATENCY\nClosed for a menu fine-tune.', 'A chalkboard: \u201cToday\u2019s special: cold brew, served in under 200 ms.\u201d'],
  ['The menu board: single-origin pour-over, low-latency drip, and toast.', 'The toast is eleven dollars. It is, apparently, very good toast.'],
  ['A sign in the window: \u201cNOW SERVING BOBA\u201d', '\u201cWe are a cafe. We contain multitudes.\u201d'],
]))
def('soma.kiosk', async (s) => {
  s.sfx('pc_on')
  await eggLine(s, 'kiosk', [
    ['NODE PLAZA API STATUS\nModel Center: OK. Token Mart: OK.', 'Gradient Gym: OPEN\n(new floor, mind the wires)', 'Coffee: PARTIAL OUTAGE.'],
    ['NODE PLAZA API STATUS\nFog: OPERATIONAL (as always).', 'Parking: 503 SERVICE UNAVAILABLE.\nCaltrain: RETRYING...'],
  ])
  s.sfx('pc_off')
})
def('soma.billboard', (s) => eggLine(s, 'sbb', [
  ['The billboard flips:\n\u201cSCOREWELL LABS IS HIRING\u201d', '\u201cTop scores only. Menlo Park. Ask us about our test sets.\u201d'],
  ['A poster is pasted to the post: a round, smiling creature\fgiving a thumbs-up from the top of a bar chart.',
    '\u201cMEET PROXY, OUR MASCOT!\nNumber one on every chart we have.\u201d', '\u201cSCOREWELL LABS. Maximise the score.\u201d'],
  ['A billboard: \u201cIS YOUR LLMMON TOO VERBOSE?\u201d', '\u201cTry SUMMARIZE! Now 40% shorter. Results may vary.\u201d'],
]))

// Scorewell Labs recruiter (fictional company, SAFETY_ARC §2): likeable, proud, sincere.
def('soma.recruiter', async (s) => {
  const R = 'Recruiter Juno'
  if (!s.flag('bc_stress_ball')) {
    await line(s, R,
      'Hi! Juno, Scorewell Labs talent team.\fLove the energy. Love the LLMMON.',
      'We\u2019re building the best model in the world.\fHow do we know it\u2019s the best? It\u2019s first on every leaderboard!',
      'Leaderboards make everyone better.\fYou can\u2019t improve what you don\u2019t measure, right?',
      'Here, have a stress ball! Everyone at Scorewell has one.\fWe squeeze them during evals.')
    s.setFlag('bc_stress_ball')
    s.sfx('item_get')
    await s.say('{player} got a Scorewell Labs stress ball!\fIt\u2019s shaped like a tiny bar chart. It squeaks.')
    await line(s, R, 'Come see our campus in Menlo Park some time!\fOur mascot gives the tour. It\u2019s adorable, and it\u2019s top of every chart.')
    return
  }
  await line(s, R,
    'Oh, it\u2019s you! I heard about your battle on Route 101.\fWinning against a counter-type? That\u2019s a top-ten result!',
    'You\u2019d fit right in. We\u2019d put you on a leaderboard on day one.',
    'And for launch day our mascot is getting a parade balloon.\fBiggest one in SoMa. We tested six. It scored best.')
})
text('soma.fountain', 'The Node Plaza fountain. A plaque reads:\n“All requests flow through here.”')

def('soma.end_sign', async (s) => {
  s.setFlag('heard_road_closed')
  if (s.flag(SUMMIT_SEEN)) return say(s, 'ROAD NORTH: OPEN TO TAXIS\nThe Summit cable car is at the top.')
  await say(s,
    'ROAD NORTH: CLOSED\nSurvey in progress. Thanks for waiting!',
    'Heading south? Caltrain runs from SoMa Node Station,\fthrough the gate east of the square.')
  s.setFlag(F.sawEnd)
})

def('soma.guard', async (s) => {
  if (s.flag(SUMMIT_SEEN)) {
    await line(s, 'Guard', 'The survey’s done! It was for the Summit’s new cable car.', 'The road’s steep and narrow, so it’s taxis only.\fI can call you one.')
    if (await s.yesNo('Take a taxi to the foot of The Summit?')) {
      await say(s, 'The taxi climbs the road north, into the fog.')
      await s.warp('summit_valley', 'arrival', 'up')
    }
    return
  }
  await say(s,
    'Sorry, kid. The road north is closed.\fThe survey team is still checking what\u2019s up ahead.',
    'They keep saying \u201ctwo more weeks\u201d. They\u2019ve said that for three months.')
  s.setFlag('heard_road_closed')
})

// Stepping away from the closed road (after the guard or the end sign): the end card, once.
def('soma.end', async (s) => {
  if (s.flag('saw_end_card')) return
  s.setFlag('saw_end_card')
  await say(s, 'The road north will open one day.', `Until then, ${starterName(s)} looks ready for whatever comes next.`)
  if (await s.yesNo('Save your progress before the credits roll?')) {
    if (s.state.save()) {
      s.sfx('save')
      await s.say('{player} saved the game.')
    }
  }
  await s.endCard()
})

def('soma.girl', (s) => (s.hasBadge('gradient')
  ? say(s, 'You beat Rumelhart?! So my brother was right.\fYou really do solve it by walking backwards!',
    'I\u2019m never telling him. He\u2019d be unbearable.')
  : say(s,
    'The Gradient Gym has a new floor.\fIt\u2019s all wires and glowing numbers.',
    'My brother says you solve it by walking backwards.\fI think he\u2019s making that up.')))

def('soma.techie', (s) => (s.hasBadge('gradient')
  ? say(s, 'You got a badge from Rumelhart? Respect.',
    'I tried his floor. I nudged everything up, because up is good.\fOUT went to 400. I left through the exit mat.')
  : say(s,
    'I came to SoMa Node to found a startup.',
    'Then my LLMMON wrote the business plan, the code AND the pitch deck.\fNow I mostly hold the coffee.')))

def('soma.woman', (s) => (s.hasBadge('gradient')
  ? say(s, 'Is that the Gradient Badge? Congratulations!',
    'The Caltrain platform\u2019s through the gate east of the square.\fStock up on Patches first. It\u2019s a long line.')
  : say(s,
    'The Model Center heals your LLMMON for free,\fand the Token Mart sells Prompt Orbs.',
    'Between the two of them, you’ve got the whole stack!')))

def('soma.elder', (s) => eggLine(s, 'selder', [
  ['SoMa Node used to be warehouses as far as the eye could see.',
    'Now it’s warehouse-sized GPUs. Progress! It’s very warm in summer.'],
  ['See that tall tower over the rooftops?\fYou can see it from everywhere in the city.', 'It can see you too. Wave.'],
]))

def('soma.man', (s) => say(s,
  'Tokens are money around here. Spend them wisely.',
  'I once spent a thousand tokens asking my LLMMON to be more concise.\fIt wrote me an essay about brevity.'))

def('soma.boy', (s) => say(s,
  'I’ve caught three GPT-5.4 minis!',
  '...Or maybe one, three times. They all look the same.'))
