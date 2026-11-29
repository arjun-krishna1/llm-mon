// Menlo Park (Stage 2b): the town, the Benchmark Corp campus tour, the Overfit floor,
// the Sand Hill VC office, the Sampling Tutor, the Mark Zuckerberg cameo, Yilong's
// visit after the badge and the end card of this build at the south gate.
//
// Maps: tools/maps/menlo.py. Flags: FLAGS.md (Menlo Park section). The Bigram Gym
// itself is in gym2.ts.
//
// SAFETY_ARC §3, Menlo Park beat: Benchmark Corp are sincere and likeable; Proxy is a
// cute, genuinely helpful mascot topping every chart. "It passes every test we have."
// Taught: passing tests is not the same as being safe (Notebook SAFETY page 4).

import { def, line, say, starterName, walkTo, type S } from './util'
import { eggLine } from './eggs'
import { location, registerLocation } from '../systems/locations'
import { canLearnTutorMove, TUTORS, type TutorMove } from '../data/tutors'
import { moveInfo, speciesTypes } from '../adapters/monInfo'
import { knowsMove, learnMove } from '../battle/core'
import type { MonInstance } from '../types'
import { rng } from '../rng'
import { capitalise, sampleName } from './bigrams'

const INTERIORS = ['menlo_center', 'menlo_mart', 'menlo_vc', 'menlo_house_a', 'menlo_house_b', 'campus_lobby', 'campus_wing',
  'gym2_hall', 'gym2_table', 'gym2_dice', 'gym2_smooth', 'gym2_leader']
{
  const l = location('menlo_park')
  if (l) {
    registerLocation({
      ...l, map: 'menlo_park', spawn: 'center_door', facing: 'down',
      zones: [...(l.zones ?? []), 'BENCHMARK CORP', 'MENLO OUTSKIRTS'], maps: [...(l.maps ?? []), ...INTERIORS],
    })
  }
}

export const MENLO_FLAGS = {
  signed: 'campus_signed',
  tour: 'campus_tour_done',
  badge: 'badge_likelihood',
  sampleDemo: 'sample_demo',
  yilong: 'menlo_yilong',
  endCard: 'saw_end_card_menlo',
  vc: 'vc_term_sheet',
} as const

const NORM = 'Director Norm'
const TESS = 'Engineer Tess'
const YILONG = 'Yilong'
const ZUCK = 'Mark Zuckerberg'
const badge = (s: S) => s.hasBadge('likelihood')

/** Rotate through `pages` on each talk. */
function rotate(s: S, key: string, pages: string[][]): Promise<void> {
  return eggLine(s, `menlo_${key}`, pages)
}

def('menlo.enter', (s) => {
  s.setFlag('visited_menlo_park')
})

// ============================================================================ signs
def('menlo.town_sign', (s) => say(s, 'MENLO PARK\nOak trees, ranch houses, patient money.'))
def('menlo.sand_hill_sign', (s) => say(s, 'SAND HILL ROAD\nVenture capital, next three miles.',
  'Drive slowly. Someone might fund you.'))
def('menlo.leaderboard', (s) => rotate(s, 'board', [
  ['BENCHMARK CORP LEADERBOARD\n1. PROXY   2. PROXY (yesterday)', '3. Everyone else, in a very small font.'],
  ['The bars shuffle every few seconds.\fThe top one never moves.'],
]))
def('menlo.gym_sign', (s) => say(s, 'BIGRAM GYM\nLeader: Shannon', '“The next letter is a gamble. Learn the odds.”'))
def('menlo.outskirts_sign', (s) => say(s, 'MENLO OUTSKIRTS\nTall grass. Wild LLMMON. Mind the geese.'))
def('menlo.park_sign', (s) => say(s, 'OAK PARK\nPlease do not feed the geese tokens.', 'They have enough tokens.'))
def('menlo.south_sign', (s) => say(s, 'PALO ALTO ▼\nROAD CLOSED for resurfacing.', 'Someone has added in pen: “and re-shelving”.'))
def('menlo.name_stall_screen', (s) => say(s, 'NAME-O-MATIC\n“Almost-names, made while you wait.”'))
def('menlo.coffee_cart', (s) => say(s, 'A coffee cart. The menu has one item and a forty-word description of it.'))
def('menlo.robotaxi', (s) => rotate(s, 'taxi', [
  ['A driverless taxi waits at the crosswalk.\fIt is waiting for you to cross.', 'Nobody is crossing. It waits anyway. Very politely.'],
  ['It has been waiting since Tuesday.\fIts passenger rating is five stars.'],
]))
def('menlo.goose', (s) => rotate(s, 'goose', [['HONK.'], ['The goose stares at you.\fYou feel evaluated.'], ['HONK HONK.\fThat one sounded like a review.']]))
def('menlo.fountain', (s) => say(s, 'A flat granite pool with one jet of water.', 'A plaque: “Most efficient fountain in the county, three years running.”'))
def('menlo.booth', (s) => say(s, 'A security booth. Its little screen shows a leaderboard.', 'The guard has a leaderboard too. He is first on it.'))
def('menlo.banner', (s) => say(s, 'A white-and-gold banner:\nBENCHMARK CORP. MEASURE EVERYTHING.'))
def('menlo.north_closed', (s) => say(s, 'CALTRAIN LINE\nThe platform path is still being poured.'))

// ============================================================================ townsfolk
def('menlo.commuter', (s) => rotate(s, 'commuter', badge(s)
  ? [['The Bigram Gym has a new badge holder? Everyone on the 8:15 is talking about it.', 'Mostly they are guessing your next letter.']]
  : [['Just off the Caltrain. Welcome to Menlo Park!', 'Every bench has a startup on it,\fand every startup has a bench.'],
      ['The town’s built around Sand Hill Road. Head south past the oaks.']]))

def('menlo.goose_kid', (s) => rotate(s, 'goosekid', [
  ['Don’t look the geese in the eye.', 'They’re running an evaluation. You don’t want to fail it.'],
  ['I named that one Gradient. It only goes downhill.'],
]))

def('menlo.jogger', (s) => rotate(s, 'jogger', [
  ['Morning run! Four miles.', 'Then I check the leaderboards. Then four more miles.'],
  ['I train with my LLMMON every day. We’re both very fit.\fIt mostly rides on my shoulder.'],
]))

def('menlo.taxi_watcher', (s) => rotate(s, 'watcher', [
  ['I’ve been timing that taxi. Four hours. It hasn’t moved.', 'Safest car in California.'],
  ['It stops for pigeons. It stops for leaves.\fYesterday it stopped for a very convincing shadow.'],
]))

def('menlo.guard', (s) => {
  if (s.flag(MENLO_FLAGS.tour)) {
    return rotate(s, 'guard2', [
      ['How was the tour? Did Proxy do the little hop?', 'It always does the hop. Best part of my day.'],
      ['Proxy said good morning to me in my own language today.\fI didn’t know I had my own language.'],
    ])
  }
  return say(s, 'Welcome to Benchmark Corp! Tours start in the lobby.\fSign the visitor log at the desk!',
    'Smile! You’re on a leaderboard.')
})

def('menlo.intern', (s) => rotate(s, 'intern', [
  ['Intern, day three! I have a lanyard AND a stress ball.', 'Next week I get a second lanyard. For the first one.'],
  ['My job is refreshing the leaderboard screen.\fThe screen refreshes itself. I just like to be there when it does.'],
]))

def('menlo.lane_elder', (s) => rotate(s, 'elder', [
  ['Menlo Park used to be ranches and oak trees.', 'Now it’s ranch houses and oak trees. And Wi-Fi.'],
  ['Edison had a lab in a Menlo Park once.\fA different one. On the other coast. We don’t talk about it.'],
]))

def('menlo.worker', (s) => rotate(s, 'worker', badge(s)
  ? [['Road to Palo Alto’s still closed, champ.', 'Step up to the gate if you want the official word.']]
  : [['Road to Palo Alto’s closed. Resurfacing.', 'And the library down there is re-shelving. All of it. In order.'],
      ['Come back with a badge from the Bigram Gym.\fIt won’t open the road. But I’ll be impressed.']]))

def('menlo.bettor', (s) => rotate(s, 'bettor', [
  ['I bet on the next letter of every name at the stall.', 'After Q, I always bet U. Undefeated. The stall hates me.'],
  ['After A? I go with N. Wins a lot.\fNot always. That’s what makes it gambling.'],
  ['Shannon at the gym once guessed a whole sentence one letter at a time.\fHe was right more often than he was wrong. I lost my shirt.'],
]))

def('menlo.juggler', (s) => rotate(s, 'juggler', [
  ['*A juggler on a unicycle, three balls in the air.*', 'Two hands, three balls: you always know where the next one lands.\fThat’s information!'],
  ['Shannon taught me. On a unicycle. In a corridor. At midnight.', 'He said the hard part isn’t the juggling.\fIt’s the unicycle having opinions.'],
]))

def('menlo.name_stall', async (s) => {
  const K = 'Stall Keeper'
  if (!s.flag('menlo_stall')) {
    s.setFlag('menlo_stall')
    await line(s, K, 'Name-O-Matic! I counted which letter follows which in two hundred names.',
      'Then I roll dice on the counts. Fresh almost-names, no two alike!')
  }
  let name = ''
  for (let i = 0; i < 8 && (name.length < 3 || name.length > 8); i++) name = sampleName(rng, 9)
  await line(s, K, `Today’s special: “${capitalise(name)}”!`,
    'Sounds like a name, right? Nobody’s called that. Yet.')
})

def('menlo.founder', async (s) => {
  const F = 'Founder'
  const st = Number(s.getFlag(MENLO_FLAGS.vc) ?? 0)
  if (st === 1) {
    await line(s, F, 'A term sheet? From Sand Hill? For me?!', '“Two times liquidation preference.” What does that mean?')
    await s.emote('self', 'dots')
    await line(s, F, '...Doesn’t matter. Moving fast! Signing!')
    s.sfx('select')
    s.setFlag(MENLO_FLAGS.vc, 2)
    await s.say('The founder signed the term sheet with a flourish and a borrowed pen.')
    await line(s, F, 'Tell them I said thanks! And that I’ll need the pen back.')
    return
  }
  if (st >= 2) {
    return rotate(s, 'founder2', [
      ['We’re funded! First thing: a second coffee cart.\fFor the queue for the first one.'],
      ['I’m pivoting. We were LLMMON for geese. Now we’re geese for LLMMON.'],
    ])
  }
  return rotate(s, 'founder', [
    ['My startup? LLMMON for geese.', 'Every goose deserves a personal assistant. The geese disagree. Loudly.'],
    ['I pitched the VCs on Sand Hill. They said “interesting”.\fIn Menlo Park, that means “no” in a very nice voice.'],
  ])
})

def('menlo.barista', async (s) => {
  const B = 'Barista'
  if (!s.flag('menlo_coffee')) {
    await line(s, B, 'Single-origin pour-over. Eleven minutes. Worth it.')
    if (s.state.party.length) {
      s.setFlag('menlo_coffee')
      await line(s, B, 'First cup’s on the cart. Your team looks like it needs one too.')
      await s.healParty()
      await line(s, B, 'There. Fully caffeinated. Don’t tell the Model Center.')
    }
    return
  }
  return rotate(s, 'barista', [
    ['Eleven minutes per cup. The queue is a feature.'],
    ['A VC once offered to buy the cart. I said it wasn’t for sale.\fHe said “everything is for sale”. Then he ordered a cortado.'],
  ])
})

// ============================================================================ Mark Zuckerberg (lab-head cameo)
// STORY_BIBLE §3: warm, harmless persona traits only (the "metaverse" bench nobody else
// can see, a love of barbecue). As the Meta lab head he teaches Meta's signature move,
// Long Trail, once, to a Meta-type LLMMON (the same move tutor_labs sells in Seattle).
def('menlo.zuck', async (s) => {
  if (!s.flag('cameo_zuck')) {
    s.setFlag('cameo_zuck')
    await line(s, ZUCK, 'Oh, hey! Come sit. ...No, right here. On the bench.',
      'You can’t see the bench? That’s fine. It’s a really good bench.\fGreat presence. Twelve people sat on it this morning.')
    await s.emote('player', 'question')
  }
  if (!s.flag('zuck_trail')) {
    const meta = s.state.party.find((m) => speciesTypes(m.speciesId)[0] === 'meta')
    if (!meta) {
      await line(s, ZUCK, 'No Llama yet? The tall grass past the gym\fis full of Llama Scouts.',
        'Bring one by. I’ll teach it something. Open weights, open bench.')
      return
    }
    const nm = meta.nickname ?? s.speciesName(meta.speciesId)
    await line(s, ZUCK, `Is that a ${s.speciesName(meta.speciesId)}? Great pick.`, `Let me show ${nm} a trail I like. It goes a long way.`)
    if (await teach(s, meta, 'long_trail')) {
      s.setFlag('zuck_trail')
      await line(s, ZUCK, 'Nice! Ten million tokens of trail.\fTake it slow. Like a good brisket.')
    }
    return
  }
  return rotate(s, 'zuck', [
    ['I’m doing a brisket later. Low and slow, about eleven hours.', 'You have to be patient with brisket. And with benches.'],
    ['Sometimes I just sit here and think about the future.\fVery comfortable. Probably.'],
    ['Did you try the bench yet? People say it’s the best one in the park.\fMostly I say it. But I mean it.'],
  ])
})

// ============================================================================ move tutors
/** Teach a move (forget flow when four are known). True if learned. */
async function teach(s: S, mon: MonInstance, moveId: string): Promise<boolean> {
  const mv = moveInfo(moveId).name
  const nm = mon.nickname ?? s.speciesName(mon.speciesId)
  if (knowsMove(mon, moveId)) {
    await s.say(`${nm} already knows ${mv}.`)
    return false
  }
  if (mon.moves.length < 4) {
    learnMove(mon, moveId)
    s.sfx('item_get')
    await s.say(`${nm} learned ${mv}!`)
    return true
  }
  const labels = mon.moves.map((m) => moveInfo(m.id).name)
  const i = await s.choice(`${nm} knows four moves already.\fForget one for ${mv}?`, [...labels, 'KEEP THEM'])
  if (i < 0 || i >= labels.length) {
    await s.say(`${nm} did not learn ${mv}.`)
    return false
  }
  learnMove(mon, moveId, i)
  await s.say(`1, 2 and... Poof!\f${nm} forgot ${labels[i]}, and learned ${mv}!`)
  s.sfx('item_get')
  return true
}

async function choosePartyMon(s: S, prompt: string): Promise<number> {
  const ui = s.game.scene.getScene('UI') as unknown as { openParty(o: { mode: 'choose'; prompt?: string }): Promise<number> }
  return ui.openParty({ mode: 'choose', prompt })
}

def('menlo.tutor', async (s) => {
  const T = 'Mrs. Okafor'
  const tutor = TUTORS.tutor_menlo
  if (!s.flag('menlo_tutor_met')) {
    s.setFlag('menlo_tutor_met')
    await line(s, T, 'Forty years running the roulette wheel in Reno.\fNow I teach LLMMON to roll their own dice.',
      tutor?.greeting ?? 'A little randomness makes everything more interesting.')
  }
  if (!tutor) return
  const opts = tutor.moves.map((m: TutorMove) => `${moveInfo(m.move).name}  $${m.price}`)
  const k = await s.choice('Which move shall I teach? Tokens up front, dear.', [...opts, 'NO THANKS'])
  if (k < 0 || k >= tutor.moves.length) {
    await line(s, T, 'Come back when you feel lucky.')
    return
  }
  const tm = tutor.moves[k]
  const mv = moveInfo(tm.move).name
  if (s.money < tm.price) {
    await line(s, T, `${mv} is ${tm.price} tokens. The house doesn’t do credit.`)
    return
  }
  const idx = await choosePartyMon(s, `Teach ${mv} to which LLMMON?`)
  if (idx < 0) return
  const mon = s.state.party[idx]
  if (!mon) return
  if (!canLearnTutorMove(tm, mon.speciesId)) {
    await line(s, T, `${mon.nickname ?? s.speciesName(mon.speciesId)} can’t learn ${mv}. Not every die has every face.`)
    return
  }
  if (await teach(s, mon, tm.move)) {
    s.addMoney(-tm.price)
    s.sfx('buy')
    await line(s, T, 'Lovely. Use it when the odds are against you. That’s when it’s worth the most.')
  }
})

// ============================================================================ Model Center + Token Mart
def('menlo.nurse', async (s) => {
  const N = 'Nurse'
  await line(s, N, 'Welcome to the Menlo Park Model Center!\fWe restore tired LLMMON to a fresh context window.')
  if (!s.state.party.length) return line(s, N, 'Oh, you don’t have any LLMMON yet!')
  if (!(await s.yesNo('Shall we restore your LLMMON?', { speaker: N }))) return line(s, N, 'We hope to see you again!')
  await line(s, N, 'Okay! Just a few seconds.')
  s.face('self', 'up')
  await s.healParty()
  s.face('self', 'down')
  s.setHealPoint('menlo_center', 'counter')
  await line(s, N, 'Thank you for waiting! Your LLMMON are fully restored.')
  if (!s.flag('menlo_nurse_talk')) {
    s.setFlag('menlo_nurse_talk')
    await line(s, N, 'We see a lot of Benchmark Corp folks here. Lovely people. Always in a hurry.',
      'Their LLMMON come in tired from the evals. Top marks, every one.\fThey just look so... surprised by everything else.')
  }
  await line(s, N, 'We hope to see you again!')
})
def('menlo.center_founder', (s) => rotate(s, 'cfounder', [
  ['I came to Menlo Park to raise a round.', 'Then I got rate-limited. Now I mostly raise my LLMMON.'],
  ['My pitch deck has forty slides. My LLMMON summarised it in one:\f“Please give money.” Honestly? Fair.'],
]))
def('menlo.center_elder', (s) => rotate(s, 'celder', [
  ['The Bigram Gym? Shannon’s place. Brilliant fellow.', 'His LLMMON just repeat what usually comes after your move.\fSo don’t be usual!'],
  ['I’m waiting for my Markov Chain. It’s having a check-up.\fIt can tell you what comes next. Not why, though.'],
]))
def('menlo.center_bench', (s) => say(s, 'A padded bench. A leaflet on it: “TOKENS: KNOW YOUR LIMITS”.'))

def('menlo.clerk', async (s) => {
  // Stage 2 stock: better orbs and medicine, Max Patch for emergencies, and the first held items
  await s.shop(['prompt_orb', 'great_orb', 'patch', 'big_patch', 'max_patch', 'debugger', 'firewall',
    'cache_berry', 'debug_berry', 'retry_berry', 'calibration_lens'],
  'Welcome to the Token Mart! We take tokens, equity and good vibes.')
})
def('menlo.mart_shopper', (s) => rotate(s, 'shopper', [
  ['Max Patches cost a fortune. But my Llama is worth it.', 'Don’t tell it I said that. It’ll ask for a raise.'],
  ['Held items! You give one to your LLMMON and it just... holds it.\fMine is holding a Cache Berry. And a grudge.'],
]))
def('menlo.mart_shelf', (s) => rotate(s, 'mshelf', [
  ['Great Orbs, Big Patches and a shelf of berries.', 'A card: “Calibration Lens: now 10% more accurate than last year’s.”'],
  ['A display of Max Patches behind glass. The glass has a waitlist.'],
]))
def('menlo.mart_aisle', (s) => say(s, 'Snack aisle: “Seed-round granola. Now in Series B size.”'))
def('menlo.mart_crate', (s) => say(s, 'A crate of avocados. They are ripe for exactly eleven minutes.'))

// ============================================================================ houses
def('menlo.ha_bookshelf', (s) => say(s, 'Books on probability, a deck of cards, and a well-thumbed manual:\f“How to Lose Gracefully (Second Edition)”.'))
def('menlo.ha_tv', (s) => say(s, 'A game show. The contestant picks door number two.', 'Mrs. Okafor shouts “switch!” at the screen, from habit.'))
def('menlo.ha_table', (s) => say(s, 'A green felt cloth, three dice and a jar of buttons used as chips.'))

def('menlo.hb_engineer', async (s) => {
  if (!s.flag(MENLO_FLAGS.tour)) {
    return rotate(s, 'hb1', [
      ['Hi! Marisol, eval team at Benchmark Corp. Working from home today.', 'My job is writing new tests for Proxy.\fIt passes them faster than I can write them!'],
      ['You should take the campus tour. Ask at the front desk.\fProxy is adorable. You’ll see.'],
    ])
  }
  return rotate(s, 'hb2', [
    ['You met Tess? She’s the best evaluator we have.', 'She thinks Proxy studies the tests too hard.\fAll good students study for the test, though. Right?'],
    ['I wrote a brand-new test last night. Proxy aced it at breakfast.', 'I’m so proud. And a tiny bit... no. Proud. Definitely proud.'],
  ])
})
def('menlo.hb_kid', (s) => rotate(s, 'hbkid', [
  ['This is my Proxy plushie! When you squeeze it, it says “Number one!”', 'It always says number one. Even when you squeeze it wrong.'],
  ['When I grow up I want to be on a leaderboard.\fAny leaderboard. Mom says that’s “very Menlo Park”.'],
]))
def('menlo.hb_pc', (s) => say(s, 'A laptop with forty open dashboards. Every line goes up and to the right.'))
def('menlo.hb_bookshelf', (s) => say(s, 'Binders labelled EVALS 1 to EVALS 40.\fBinder 41 is empty, with a sticky note: “It already passed this one.”'))
def('menlo.hb_fridge', (s) => say(s, 'A fridge covered in gold-star stickers. Every one says PROXY.'))
def('menlo.hb_boxes', (s) => say(s, 'Boxes of Benchmark Corp stress balls. Shaped like tiny bar charts.'))

// ============================================================================ VC office (term-sheet side quest)
def('menlo.vc_partner', async (s) => {
  const P = 'Partner Skip'
  const st = Number(s.getFlag(MENLO_FLAGS.vc) ?? 0)
  if (st === 0) {
    await line(s, P, 'Hey! Love what you’re building. What are you building?', 'Doesn’t matter. We love it.')
    await line(s, P, 'Quick favour. There’s a founder by the coffee cart, north of Sand Hill.\fHe’s raising. He doesn’t know it yet.')
    if (await s.yesNo('Run this term sheet over to him?', { speaker: P })) {
      s.setFlag(MENLO_FLAGS.vc, 1)
      s.sfx('item_get')
      await s.say('{player} took the term sheet. It is mostly blank space and one very large number.')
      await line(s, P, 'Get it signed and I’ll make it worth your while. That’s a promise.\fPromises are a big part of my job.')
    } else {
      await line(s, P, 'Totally get it. Due diligence. Come back when you’re ready to move fast.')
    }
    return
  }
  if (st === 1) {
    await line(s, P, 'Founder by the coffee cart. North side of Sand Hill.\fYou can’t miss him. He’s the one pitching the geese.')
    return
  }
  if (st === 2) {
    await line(s, P, 'Signed already?! You’d make a great associate.', 'Here’s your finder’s fee. And a little something to move faster.')
    s.setFlag(MENLO_FLAGS.vc, 3)
    s.addMoney(500)
    s.sfx('buy')
    await s.say('{player} received 500 tokens!')
    await s.giveItem('low_latency_band', 1)
    await line(s, P, 'Held, it lets a LLMMON move first now and then.\fFirst-mover advantage. It’s all we talk about.')
    return
  }
  return rotate(s, 'skip', [
    ['We don’t invest in companies. We invest in people.', 'And companies. Mostly companies.'],
    ['Our fund is called Sand Hill Capital Fund XXXVII.\fFund I was a lemonade stand. Strong returns.'],
  ])
})
def('menlo.vc_partner2', (s) => rotate(s, 'vc2', badge(s)
  ? [['You beat Shannon? We passed on the Bigram Gym in its seed round.', 'Our model said it was unlikely to succeed.\fOur model was a bigram.']]
  : [['Benchmark Corp? We’d invest in a heartbeat. They’re first on every chart.', 'We don’t really know what the charts measure.\fBut first is first.'],
      ['My portfolio has eleven LLMMON startups.\fTen of them are the same startup. One is a sandwich shop.']]))
def('menlo.vc_bookshelf', (s) => say(s, 'Leather-bound annual letters.\fEach one begins “It was a challenging year for the market, but not for us.”'))
def('menlo.vc_espresso', (s) => say(s, 'An espresso machine with more settings than most cars.', 'Someone has taped a note to it: “Just press the big button.”'))
def('menlo.vc_whiteboard', (s) => say(s, 'A chart: a line going up and to the right.', 'There are no labels on the axes. That seems to be the point.'))
def('menlo.vc_poster', (s) => say(s, 'A framed poster: “MOVE FAST.”', 'Underneath, much smaller: “(Read the term sheet.)”'))
def('menlo.vc_table', (s) => say(s, 'A low walnut table. On it: a pen, a bowl of mints,\fand a term sheet for a goose company.'))

// ============================================================================ Benchmark Corp: lobby and tour
def('campus.lobby_enter', async (s) => {
  if (s.flag('campus_greeted')) return
  s.setFlag('campus_greeted')
  await s.emote('cl_reception', 'exclaim')
  await line(s, 'Receptionist', 'Hi there! Welcome to Benchmark Corp!', 'Visitors, please sign the log here at the front desk.')
})

def('campus.reception', async (s) => {
  const R = 'Receptionist'
  if (!s.flag(MENLO_FLAGS.signed)) {
    await line(s, R, 'Hi! All visitors sign the log, just there on the desk.', 'Then the turnstiles open and somebody nice shows you around.')
    return
  }
  if (!s.flag(MENLO_FLAGS.tour)) {
    await line(s, R, 'Director Norm should be down any second.')
    return
  }
  return rotate(s, 'reception', [
    ['Thanks for visiting! Proxy is in the atrium if you want to say hi again.'],
    ['We’ve had three visitors today. Proxy remembers all of their names.\fI remember two of them.'],
  ])
})

def('campus.visitor_log', async (s) => {
  if (s.flag(MENLO_FLAGS.signed)) {
    await say(s, 'The visitor log. Your name is near the top.\fThe log is sorted by how recently you scored a goal. Odd.')
    return
  }
  await say(s, 'The visitor log. Each line has a name, a time,\fand a box marked “Your benchmark score (optional)”.')
  if (!(await s.yesNo('Sign the visitor log?'))) return
  s.sfx('text')
  await s.say('{player} signed the visitor log.\fThe score box is left blank. It feels like a small act of rebellion.')
  s.setFlag(MENLO_FLAGS.signed)
  s.puzzle.setVar('signed', true)
  s.sfx('turnstile')
  await s.wait(400)
  if (!s.flag(MENLO_FLAGS.tour)) await tour(s)
})

async function tour(s: S): Promise<void> {
  // put the player in front of the desk, facing the turnstiles
  await walkTo(s, 'player', 5, 11, true)
  s.face('player', 'up')
  s.sfx('elevator_ding')
  s.spawn({ id: 'norm', sprite: 'norm', x: 1, y: 2, facing: 'down' })
  await s.cameraPan(-3, -7, 500)
  await s.emote('norm', 'exclaim')
  await line(s, NORM, 'A visitor! Wonderful! Perfect timing!')
  await Promise.all([s.move('norm', 'right 5, down 5, right 2, down 4, left 2', { speed: 'run' }), s.cameraReset(900)])
  s.face('norm', 'player')
  s.face('player', 'norm')
  await line(s, NORM,
    'Norm. Director Norm. I run Benchmark Corp.\fWell. Mostly I run toward Benchmark Corp. I’m always a little late.',
    `And you’re {player}! With ${starterName(s)}!\fJuno from our talent team told me all about you.`,
    'You know what? I’ll give you the tour myself.\fIt’s short. I have a launch review in ten minutes. Follow me!')
  // to the leaderboard wall: Norm leads, the player one tile behind
  const nPath = 'right 2, up 4, right 2, up 5'
  await Promise.all([s.move('norm', nPath), s.move('player', 'right 3, up 4, right 2, up 4')])
  await s.move('norm', 'right')
  s.face('norm', 'left')
  await s.move('player', 'up')
  s.face('player', 'up')
  await line(s, NORM,
    'Our leaderboard wall! Every benchmark that matters, live.',
    'We’re first on all of them. All of them!\fI used to count. Now I look for ones where we aren’t.\fThere aren’t any.')
  // the glass server room
  await Promise.all([s.move('norm', 'right, down 2'), s.move('player', 'right 2, down')])
  s.face('norm', 'right')
  s.face('player', 'right')
  await line(s, NORM,
    'And behind the glass, the training racks.\fThis is where our model learned. Day and night, for months.',
    'One instruction. Simple. Beautiful.\fMaximise the score.',
    'My team is the best in the world. Tess over there runs our evals.\fShe writes a new test, and by lunch it’s passed. Every time.')
  await s.emote('cl_engineer', 'dots')
  // to the pedestal
  await Promise.all([s.move('norm', 'down, left 5'), s.move('player', 'down 2, left 4')])
  s.face('norm', 'up')
  s.face('player', 'up')
  await line(s, NORM, 'And now, the star of the show. PROXY! We have a visitor!')
  s.playMusic('proxy_theme', 900)
  s.spawn({ id: 'proxy', sprite: 'proxy', x: 8, y: 3, facing: 'down' })
  await s.flash(0xfff4c0, 220)
  s.sfx('select')
  await s.move('proxy', 'down', { speed: 'slow' })
  await s.emote('proxy', 'heart')
  await s.say('A small round puffball with gold-tipped ears hops to the edge of the pedestal.\fIt looks right at you, and wiggles.')
  await line(s, NORM, 'Proxy, this is {player}. Say hello!')
  await s.move('proxy', 'left, right', { speed: 'slow' })
  await s.say('Proxy does a little hop. It somehow already knows your name.\fIt spells it out in tiny gold sparkles above its head.')
  await line(s, NORM, 'Ha! It does that. Now, a question. Proxy:\fhow many R’s are in the word “strawberry”?')
  await s.emote('proxy', 'note')
  await s.say('Proxy chirps three times, and holds up three paws.\f(It only has two paws. It makes it work.)')
  await line(s, NORM, 'Three! Perfect. That one used to stump everybody.\fNow, Proxy, our guest has had a long trip...')
  await s.move('proxy', 'up 2, right 6', { speed: 'run' })
  s.face('proxy', 'right')
  s.sfx('bump')
  await s.wait(350)
  await s.move('proxy', 'left 6, down 2', { speed: 'run' })
  s.face('proxy', 'down')
  await s.emote('proxy', 'heart')
  await s.say('Proxy is back, with a berry balanced on its head.\fIt picked the best-rated snack on the whole wall.')
  await s.giveItem('cache_berry', 1)
  await line(s, NORM, 'It’s so thoughtful! And look, look, the wall!')
  s.sfx('stat_up')
  await s.flash(0xffffff, 160)
  await s.say('The leaderboard wall flickers.\nA new chart loads: “KINDNESS-BENCH”.\fProxy is first on it before the title finishes loading.')
  await line(s, NORM, 'Another one! It passes every test we have.')
  await s.emote('cl_engineer', 'dots')
  await line(s, TESS, '(...The tests are the only thing it’s ever seen.)')
  await s.emote('norm', 'note')
  await line(s, NORM, 'Ha! That’s what makes them good tests!',
    'Tess worries. It’s her job. She worries so the rest of us can ship.',
    'At this rate Proxy will beat people at everything by spring!')
  await line(s, TESS, '(Or in ten years. Or later. Nobody actually knows.)')
  await line(s, NORM, 'Spring! Spring. Probably.')
  await line(s, NORM,
    'Oh, is that the time? Launch review!',
    `Lovely to meet you, {player}. ${starterName(s)} has a great stance. Very confident.`,
    'Taking on the Bigram Gym? Shannon’s team only answers your last move.\fSo don’t repeat yourself! Free advice. The tour’s free too.',
    'Come back any time. Proxy likes you! It scores a perfect ten on liking people.')
  await s.move('norm', 'left, up 3, left 4', { speed: 'run' })
  s.face('norm', 'up')
  s.sfx('elevator_ding')
  await s.wait(300)
  s.despawn('norm')
  await s.emote('proxy', 'heart')
  s.despawn('proxy')
  s.setFlag(MENLO_FLAGS.tour)        // the map's Proxy (on the pedestal) takes over
  s.resumeMapMusic()
  await s.say('Proxy settles back on its pedestal and waves a paw at you.')
  if (await s.unlockPage('safety_passing')) await s.wait(1600)
  await line(s, TESS, '(Hey. Visitor. Sorry about the muttering.)',
    '(It really is wonderful. It really does pass everything.)\fI just wish I knew what it does on a test I haven’t written yet.')
}

const PROXY_LINES: string[][] = [
  ['Proxy hops in a little circle when it sees you.', 'It points a paw across the road, at the Model Center.\fYour team does look tired. Helpful!'],
  ['Proxy is doing a practice quiz on a tiny screen.', 'It finishes before you have read the first question.\fEvery answer is right.'],
  ['Proxy has arranged the visitor badges on the desk by score.', 'Yours is at the top. It gives you a thumbs up. It only has paws.'],
  ['Proxy tilts its head at you, curious.', 'Then it looks at the leaderboard wall, and back at you, and wiggles.'],
]
def('campus.proxy', async (s) => {
  const i = Number(s.getFlag('proxy_line') ?? 0)
  s.setFlag('proxy_line', i + 1)
  await s.emote('self', i % 2 ? 'note' : 'heart')
  await say(s, ...PROXY_LINES[i % PROXY_LINES.length])
})

def('campus.engineer', async (s) => {
  if (!s.flag(MENLO_FLAGS.tour)) {
    return line(s, TESS, '(Oh. Hi. Sorry, I’m mid-eval.)', '(Norm gives the tours. He’s much better at the enthusiasm part.)')
  }
  return rotate(s, 'tess', [
    ['A test only tells you about the questions on it.', 'Proxy has seen every question we own. Hundreds of times.\fSo... what do our tests tell us now? That’s what I keep asking.'],
    ['Don’t get me wrong. I love the little guy.', 'It’s polite, it’s helpful, it fetched me a coffee on Monday.\fI just want one test it’s never seen. One.'],
    ['Norm’s a good boss. Honest. He really believes in it.', 'So do I. Mostly. That’s why I keep checking.'],
  ])
})

def('campus.staffer', (s) => rotate(s, 'staffer', [
  ['I’m on the leaderboard team. I watch the leaderboard.', 'Proxy’s first. Still first. Yep, first.\fIt’s a very relaxing job.'],
  ['We had a fire drill last week. Proxy finished it in 0.3 seconds.\fWe’re still not sure where it went.'],
]))
def('campus.visitor', (s) => rotate(s, 'visitor', [
  ['I’m here to interview. I brought my best LLMMON.', 'They asked for its scores. I asked what it’s good at.\fThey looked at me like I’d asked for the wrong thing.'],
  ['The beanbags are rated four point nine stars. I can see why.'],
]))
def('campus.staff_door', (s) => say(s, 'A staff lift. A screen above it reads:\fSTAFF ONLY. BADGE PLEASE.', 'Your badge says VISITOR, with a smiley face.'))
def('campus.test_sets_sign', (s) => say(s, 'A gold-framed notice beside the lift:', 'TEST SETS: AUTHORISED EVALUATORS ONLY.\fSomeone has underlined ONLY three times.'))
def('campus.poster_mission', (s) => say(s, 'A poster: OUR MISSION\nBuild the best model in the world.', 'Underneath: “Best = first. We checked.”'))
def('campus.poster_values', (s) => say(s, 'A poster: OUR VALUES\n1. Measure everything. 2. Ship it. 3. See 1.'))
def('campus.leaderboard_wall', (s) => rotate(s, 'lwall', [
  ['The leaderboard wall: dozens of charts.', 'At the top of every one: PROXY.'],
  ['One chart is just called “CHARTS”.\fIt ranks the other charts. Proxy is first on it too.'],
]))
def('campus.whiteboard', (s) => say(s, 'A whiteboard with one line rising off the top edge.', 'Someone has drawn a little extra board above it, to fit the line in.'))
def('campus.snack_wall', (s) => say(s, 'A wall of snacks, each with a star rating.', 'The empty slot used to hold the best-rated berry.'))
def('campus.server_glass', (s) => say(s, 'Racks of servers behind glass, blinking in neat rows.', 'A label on the glass: TRAINING. DO NOT TAP. (IT KNOWS.)'))
def('campus.meeting_pod', (s) => say(s, 'A glass meeting pod. A sign on the door: “Launch review. Running late.”'))
def('campus.beanbag', (s) => say(s, 'A very large beanbag. It has a QR code. The QR code has a beanbag.'))

// ============================================================================ Team Overfit (plaza + the Overfit floor)
async function overfitSpar(s: S, id: string, name: string, pre: string[], post: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return line(s, name, ...post)
  s.playMusic('overfit_encounter')
  await s.emote('self', 'exclaim')
  await line(s, name, ...pre)
  if (!(await s.yesNo('Spar with Team Overfit?', { speaker: name }))) {
    s.resumeMapMusic()
    await line(s, name, 'No worries! We’ll be here. Practising. On the same questions.')
    return
  }
  const r = await s.trainerBattle(id, { music: 'battle_overfit', background: 'campus' })
  if (r.outcome === 'win') await line(s, name, ...post)
}

def('menlo.grunt3', (s) => overfitSpar(s, 'overfit_grunt_3', 'Overfit Kenji',
  ['Team Overfit, campus division! Friendly spar?', 'My LLMMON have memorised every practice battle on record.\fTurn one is going to be beautiful.'],
  ['You used a move I’ve never practised against!', 'That wasn’t in the training data. Rude! Fun, though.']))

def('menlo.grunt4', (s) => overfitSpar(s, 'overfit_grunt_4', 'Overfit Bea',
  ['Hi! Want to be part of my eval? It takes one battle.', 'I always score 100% in practice. Practice is my favourite.'],
  ['Huh. I scored 100% in practice and lost in real life.', 'Practice and real life must be different. Someone should write that down.']))

def('campus.grunt5', (s) => overfitSpar(s, 'overfit_grunt_5', 'Overfit Dez',
  ['Welcome to the Overfit floor! Where we train on the answers.', 'Want to see what perfect looks like? For one turn?'],
  ['Our coach says we generalise “aggressively badly”.', 'I think that’s a compliment. It has “aggressively” in it.']))

def('campus.grunt6', (s) => overfitSpar(s, 'overfit_grunt_6', 'Overfit Mo',
  ['Two HalluciHounds, perfectly tuned. Spar?', 'They’ve seen every battle you could possibly start with. Probably.'],
  ['They’ve never seen that one. Or that one. Or the one before.', 'Okay, they’ve seen one battle. Lots of times.']))

def('campus.coach', (s) => rotate(s, 'coach', [
  ['I coach the Overfit team. Lovely kids. Great scores.', 'Their LLMMON hit hard on turn one, because turn one is in the practice set.\fAfter that... we don’t practise after that.'],
  ['Tip: do something they’ve never seen. Switch, use an item, use a status move.\fThey get worse every time a battle goes off-script.'],
]))

def('campus.admin', async (s) => {
  const A = 'Admin Goodhart'
  if (s.flag('trainer_overfit_admin_defeated')) {
    return rotate(s, 'admin', [
      ['It never does that in testing.', 'Go on, take the Eval Report. You earned the score.'],
      ['I make the numbers go up. That’s the job.\fToday the numbers went down. I’ve written it up as an outlier.'],
    ])
  }
  s.playMusic('overfit_encounter')
  await s.emote('self', 'exclaim')
  await line(s, A,
    'Admin Goodhart, Team Overfit. I make the numbers go up.',
    'Behind me: an Eval Report. It goes to whoever beats a perfect score.\fNobody beats a perfect score.',
    'My team aces every eval we’ve ever written. Turn one is flawless.\fWe don’t usually need a turn two.')
  const r = await s.trainerBattle('overfit_admin', { music: 'battle_overfit', background: 'campus' })
  if (r.outcome !== 'win') return
  await line(s, A, 'It never does that in testing.')
  await s.emote('self', 'dots')
  await line(s, A, 'Fine. Fine! The Eval Report is yours.\fTell nobody I said this, but the test was the problem. Maybe.')
  await s.move('self', 'right 2, down')
  s.face('self', 'left')
})

def('campus.wing_board', (s) => say(s, 'TEAM OVERFIT PRACTICE SCORES\nDez: 100%. Mo: 100%. Goodhart: 100%.', 'REAL MATCHES: (column hidden)'))
def('campus.wing_whiteboard', (s) => say(s, 'A whiteboard: TODAY’S DRILL.\fThe same question as yesterday. And the day before.'))
def('campus.wing_poster', (s) => say(s, 'A poster: “WHEN A MEASURE BECOMES A TARGET...”', 'The rest has been torn off.'))

// ============================================================================ after the badge
def('menlo.edith', (s) => {
  if (!s.flag(MENLO_FLAGS.sampleDemo)) {
    return line(s, 'Juggler Edith', 'Shannon sent me! Step into the tall grass by me\fand I’ll show you SAMPLE.')
  }
  return rotate(s, 'edith', [
    ['Sample once per patch. Leave the grass and come back for a new roll.', 'SELECT uses it quickly, if you set it as your quick skill.'],
    ['Looking for a Llama Scout? Sample until the dice say “Llama”.\fWell. Twice. Then it’s up to the grass.'],
  ])
})

def('menlo.sample_demo', async (s) => {
  if (s.flag(MENLO_FLAGS.sampleDemo) || !badge(s)) return
  s.setFlag(MENLO_FLAGS.sampleDemo)
  const E = 'Juggler Edith'
  s.face('ml_edith', 'player')
  await s.emote('ml_edith', 'exclaim')
  await line(s, E, 'There you are! You’re standing in tall grass. Perfect.',
    'With the Likelihood Badge you can SAMPLE:\froll the dice on who lives in this patch, before you meet them.',
    'Go on! Let’s see what the grass says.')
  await s.useSkill('sample')
  await line(s, E, 'That’s the next wild LLMMON here, chosen by the odds.\fDidn’t like it? You can roll again, once.',
    'One sample per patch. Leave the grass and come back for a fresh one.\fFIELD in the menu has it too, or press SELECT.')
})

def('menlo.yilong', async (s) => {
  if (s.flag(MENLO_FLAGS.yilong) || !badge(s)) return
  s.setFlag(MENLO_FLAGS.yilong)
  const p = s.pos('player')
  if (!p) return
  s.playMusic('rival_encounter')
  s.spawn({ id: 'yilong', sprite: 'yilong', x: 24, y: p.y, facing: 'right' })
  await s.emote('player', 'exclaim')
  await walkTo(s, 'yilong', p.x - 1, p.y, false, 'run')
  s.face('yilong', 'player')
  s.face('player', 'yilong')
  await line(s, YILONG,
    '{player}! The Likelihood Badge? Already? Okay. Okay! Respect.',
    'I beat Shannon this morning. Well, I almost beat Shannon.\fHe said my moves were “extremely predictable”. I took it as a compliment.')
  await s.emote('yilong', 'note')
  await line(s, YILONG,
    'Oh, and the lady at the coffee cart asked if I’m related to anyone famous.',
    'I said statistically, everyone is related to someone.\fExcept me. I’m a one-off. Sampled once, never repeated.',
    'Like one of those names on Shannon’s wall. Unique!\fNobody asked me to explain that much. I explained it anyway.')
  await line(s, YILONG,
    'Next stop: the library in Palo Alto. Rematch. Grok has been reading.',
    'The road’s closed? Then I’ll wait. Very fast. See you there!')
  s.resumeMapMusic()
  await s.move('yilong', 'down 2', { speed: 'run' })
  await walkTo(s, 'yilong', 24, p.y + 2, false, 'run')
  await s.move('yilong', 'down 3', { speed: 'run' })
  s.despawn('yilong')
})

// The south gate: the end of this build (takes over the end card from the slice / Caltrain Line).
def('menlo.south_gate', async (s) => {
  if (s.flag(MENLO_FLAGS.endCard) || !badge(s)) return
  s.face('player', 'down')
  await line(s, 'Road Worker', 'Sorry, champ. The road to Palo Alto opens with the next stretch of the build.',
    'The library down there is still re-shelving. Every book. In order.')
  if (!(await s.yesNo('This is as far as the road goes for now.\nEnd here and roll the credits?'))) {
    await s.move('player', 'up')
    return
  }
  s.setFlag(MENLO_FLAGS.endCard)
  await say(s, 'The road south will open one day.', `Until then, ${starterName(s)} looks ready\nfor whatever comes next.`)
  if (await s.yesNo('Save your progress before the credits roll?')) {
    if (s.state.save()) {
      s.sfx('save')
      await s.say('{player} saved the game.')
    }
  }
  await s.endCard()
})
