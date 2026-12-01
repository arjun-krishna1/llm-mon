// The lake crossing and Redmond (Stage 5b, CONTENT-S5B).
//
// The lake crossing: the ferry's east landing (the terminal's first aid is a heal point; tickets back to Seattle), the
// floating bridge across the bay in a storm (gusts: lanes of moving floor that push you back west, so you weave between
// the two lanes), the rest pontoon (one-way gangways down and up; a lifeguard), the rough south bay (NORMALIZE raft: the
// kayak pontoon, the houseboat, the sailor's cove, the slough current that carries you back east), the heron rookery
// and the reeds on the north shore, the slough trail east into Redmond.
//
// Redmond (STORY_BIBLE: Gym 8, a campus town of print shops and loading docks): Press Row (a working letterpress shop
// and a sign shop), the loading docks, the BERRY GOOD BAKERY (the baker who cannot count the r's in "strawberry": the
// word shown as the chunks a tokenizer sees, then spelled out), the LLMMON Centre and Token Mart, the campus visitor
// centre (the Phi exhibit; Satya Nadella's greeting, STORY_BIBLE §3 cameo table), the bike trail (wild BPE, WordPiece,
// Byte), Bear Creek on the east road (MERGE, once the Token Works' badge is won). The town teaches the gym: printers
// bought whole words cast in metal because setting letters one by one was slow (BPE's idea), the sign shop prices by
// the letter, the dock counts paper by the ream.
//
// SAFETY_ARC (Redmond, before the Data Centre): the world looks normal; small signs. The print shop's proofs for every
// bus shelter in town, all with one name at the top; the loading dock's trucks of cable and cooling for Cascade on a
// scheduler account's orders; the printer's worry about jobs and about who decides. SAFETY page 13 "Before anything
// breaks" (credit "Leaderboards in Redmond") unlocks at the printer.
//
// Maps: tools/maps/redmond.py. Flags: FLAGS.md (Stage 5b).

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'
import { FY } from './ferry'
import { bakeryTokens, chunksWith, countLetter } from './tokenMath'
import { gfx, group, txt } from './waveDraw'
import { onPuzzleEvent } from '../world/Puzzle'
import { state } from '../state'

registerMusicAlias('lake_crossing', ['ferry', 'seattle', 'bay_crossing'])
registerMusicAlias('redmond', ['seattle', 'waterloo', 'palo_alto'])

const INTERIORS = ['rd_center', 'rd_mart', 'rd_bakery', 'rd_press', 'rd_signs', 'rd_dock', 'rd_visitor', 'rd_house', 'rd_house2',
  'gym8_lobby', 'gym8_r1', 'gym8_r2', 'gym8_r3', 'gym8_top']
{
  const l = location('redmond')
  if (l) registerLocation({ ...l, map: 'redmond', spawn: 'center_door', facing: 'down', blurb: 'Token Works (Gym 8). Print shops and loading docks.', maps: [...(l.maps ?? []), 'redmond', ...INTERIORS] })
}

export const RD = {
  lakeArrived: 's5b_lake_arrived', bridgeHint: 's5b_bridge_hint', firstAid: 's5b_first_aid', rdArrived: 's5b_rd_arrived',
  strawberry: 's5b_strawberry', satya: 's5b_satya', page: 's5b_page13', merged: 's5b_bridge_merged', glitch: 's5b_glitch',
} as const
const rotate = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `rd_${key}`, pages)

// ============================================================================ the lake crossing
def('lk.early', () => {})
def('lk.enter', () => {})
def('lk.arrive', async (s) => {
  if (s.flag(RD.lakeArrived)) return
  s.setFlag(RD.lakeArrived)
  await s.cameraPan(10, 0, 700)
  await say(s, 'The east landing. Past the terminal, the floating bridge runs\fout across the bay, low on the water, swaying in the wind.')
  await s.cameraReset(500)
})
def('lk.slip', async (s) => {
  if (!s.flag(FY.crossed)) return
  await line(s, 'Deckhand', 'Heading back to Seattle? We’re loading now.')
  if (!(await s.yesNo('Ride the ferry back to Seattle?'))) return line(s, 'Deckhand', 'We’ll be here. Storm’s not going anywhere.')
  s.setFlag(FY.to, 'seattle')
  s.setFlag(FY.aboard)
  s.setFlag(FY.arrived)
  await s.warp('ferry_car', 'ramp', 'up')
})
def('lk.ferry_sign', (s) => say(s, 'FERRY: SEATTLE (STORM SERVICE). Board at the slip.'))
def('lk.board', (s) => say(s, 'ARRIVALS: M/V LESCHI II, from Seattle. DEPARTURES: the same boat,\fgoing back. It is a very short board.'))
def('lk.ticket_clerk', async (s) => {
  await line(s, 'Clerk', 'Tickets back to Seattle are on the boat. You just walk on.', 'I’m mostly here to say that, and to sell umbrellas.')
})
def('lk.first_aid', async (s) => {
  const N = 'First Aid'
  if (!s.flag(RD.firstAid)) {
    s.setFlag(RD.firstAid)
    await line(s, N, 'Harbour first aid! We patch up rowers, cyclists, and trainers\fwho tried the bridge in a gale.')
  }
  if (!(await s.yesNo('Rest your team here?', { speaker: N }))) return line(s, N, 'Stay dry out there!')
  await s.healParty()
  s.setHealPoint('east_terminal', 'entrance')
  await line(s, N, 'All patched. The bridge sways, so keep to the sheltered lane.')
})
def('lk.commuter', (s) => rotate(s, 'commuter', [
  ['Bridge is shut to cars. Open to walkers, if you don’t mind the wind.'],
  ['I walk it every storm. Forty minutes of thinking time. I hate it.'],
]))
def('lk.coach', (s) => rotate(s, 'coach', [
  ['Rowing club! Eight seats, one stroke. Signe’s our best.', 'She’ll battle anyone who walks past the dock. It’s a whole thing.'],
  ['On the water, nobody pulls harder than the boat goes.', 'You pull together or you go in circles.'],
]))
def('lk.bridge_sign', (s) => say(s, 'FLOATING BRIDGE: FOOT TRAFFIC ONLY IN HIGH WIND.\fKEEP TO THE SHELTERED LANE. GUSTS PUSH WEST.'))
def('lk.bridge_hint', async (s) => {
  if (s.flag(RD.bridgeHint)) return
  s.setFlag(RD.bridgeHint)
  await say(s, 'The wind howls along the bridge. Where it gusts, the deck itself\fseems to shove you back toward the landing.', 'The windscreens shelter one lane at a time. Weave between them.')
})
def('lk.bridge_engineer', (s) => rotate(s, 'engineer', [
  ['A floating bridge is concrete pontoons full of air, anchored to the bottom.', 'Some of the longest floating bridges anywhere are on this lake.'],
  ['In a storm it sways a little. That’s by design. Stiff things snap.'],
  ['See the gangway to the rest pontoon? One way down, one way up.', 'Don’t climb the down one. People try. People get wet.'],
]))
def('lk.lifeguard', async (s) => {
  const L = 'Lifeguard'
  await line(s, L, 'Rest pontoon! Sit, breathe, dry off a bit.')
  if (!(await s.yesNo('Rest your team on the bench?', { speaker: L }))) return line(s, L, 'Suit yourself. Hold the rail.')
  await s.healParty()
  await line(s, L, 'There. If you’ve got a raft skill, the south bay is calm enough.\fIt’s rough water, but the current runs east. Ride it.')
})
def('lk.bench', (s) => s.run('lk.lifeguard'))
def('lk.houseboat', (s) => say(s, 'A houseboat on a float. Washing on the line, a cat in the window,\fand a little sign: “AHOY. TEA AFTER BATTLES.”'))
def('lk.heron_kid', (s) => rotate(s, 'heron', [
  ['Shh. The herons nest up there. Big grey ones.', 'They stand still forever, then strike once. Perfectly.'],
  ['I tried standing still forever. I lasted nine seconds.'],
]))
def('lk.rookery_sign', (s) => say(s, 'HERON ROOKERY. Nesting season: please keep to the shore path.'))
def('lk.ranger', (s) => rotate(s, 'ranger', [
  ['The slough trail runs into Redmond. Bikes, joggers, the odd trainer.'],
  ['Past Redmond the road climbs into the Cascades. The pass is up there.', 'The ranger station won’t let anyone up without the Token Works’ badge.'],
]))
def('lk.trail_sign', (s) => say(s, 'SLOUGH TRAIL: REDMOND, EAST. CASCADE PASS BEYOND.'))

// ============================================================================ Redmond: arrival, town
def('rd.early', () => {})
def('rd.enter', () => {})
def('rd.arrival', async (s) => {
  if (s.flag(RD.rdArrived)) return
  s.setFlag(RD.rdArrived)
  await s.cameraPan(12, -3, 800)
  await say(s, 'Redmond. Print shops along the main street, loading docks to the south,\fand at the far end a brick works with a giant wooden type block\fon its roof.')
  await s.cameraReset(600)
})
def('rd.town_sign', (s) => say(s, 'REDMOND. Bicycle capital of the Northwest.\fPrinters, presses, and the Token Works.'))
def('rd.gym_sign', (s) => say(s, 'REDMOND GYM: THE TOKEN WORKS. LEADER: RICO SENNRICH.\fTHE WORKS’ RULE: EVERY WORD COSTS.\fAN INDEPENDENT GYM IN THE OLD PRESS ROW PRINT HALL.\nNO SPONSOR, NO CAMPUS. OPEN TO ANY TRAINER.'))
def('rd.trail_sign', (s) => say(s, 'BIKE TRAIL. Watch for wild tokenizers in the ferns.'))
def('rd.pass_sign', (s) => say(s, 'EAST: BEAR CREEK, THEN THE CASCADE PASS.'))
def('rd.pass_closed', (s) => say(s, 'The road east is closed for the season. (The pass is not open yet.)'))
def('rd.fountain', (s) => say(s, 'A fountain shaped like a stack of type. The water spells nothing.\fIt has tried.'))
def('rd.roaster', (s) => say(s, 'A tiny coffee roaster. CLOSED: GONE TO THE MOUNTAIN.\fThe chalkboard is blank.'))
def('rd.fuel_truck', (s) => say(s, 'A tanker parked at the dock. Its paperwork says CASCADE DATA CENTRE:\fBACKUP GENERATORS. URGENT.'))
def('rd.paper_truck', (s) => say(s, 'A truck of paper reams for Press Row. Somebody has written on the dust:\f“wash me (1 token)”.'))
def('rd.bike_fan', (s) => rotate(s, 'bike', [
  ['Bicycle capital of the Northwest! It says so on the sign. And the mugs.'],
  ['Rain? You just get wetter faster on a bike. Same destination.'],
]))
def('rd.typo_kid', (s) => rotate(s, 'typo', [
  ['I asked a model to spell my name backwards. It got it wrong!', 'My name is Bartholomew. Okay, that one’s hard for anybody.'],
  ['Mum says models read words in chunks, like syllables but weirder.', 'So spelling stuff backwards is hard for them. Not for me. Wemolohtrab.'],
]))
def('rd.umbrella', (s) => rotate(s, 'umbrella', [
  ['Third umbrella this week. The wind took the other two to the lake.'],
  ['You get used to the rain. Then the sun comes out and nobody knows what to do.'],
]))
def('rd.jogger', (s) => rotate(s, 'jogger', [
  ['Laps of the park! Twelve laps is a 5K. I counted each one.', 'Well, I counted them in pairs. Six pairs. Faster.'],
]))
def('rd.artist', (s) => rotate(s, 'artist', [
  ['I’m painting the fountain. It’s a stack of letters.', 'In my painting, they’re one big block. It reads faster.'],
]))
def('rd.fountain_girl', (s) => rotate(s, 'fountain', [
  ['I threw a coin and wished for sun. Look how that worked out.'],
  ['The ducks here like bread. And phones. One took a phone once.'],
]))
def('rd.proofer', (s) => rotate(s, 'proofer', [
  ['Freelance proofreader. I read backwards, it catches more typos.', 'Your brain stops guessing the next word. Models guess it, too.'],
]))
def('rd.trucker', (s) => rotate(s, 'trucker', [
  ['Third run up the pass today. Generators, cable, cooling units.', 'Somebody up there is building something big.'],
  ['Order came from an account, not a person. Paid on the dot.', 'I’m not complaining. I’m just saying I never met them.'],
]))
def('rd.trail_hiker', (s) => rotate(s, 'hiker', [
  ['The ferns along the trail are full of little tokenizers. Bytes, mostly.', 'Leave one alone long enough and it learns to pair up.'],
]))
def('rd.grandpa', (s) => rotate(s, 'grandpa', [
  ['My granddaughter’s coming on the ferry. She asks why about everything.', 'I printed her a poster that just says “BECAUSE”.'],
]))
def('rd.intern', (s) => rotate(s, 'intern', [
  ['First week at the campus up the road. I sit near the coffee.', 'Strategic. The coffee is where everyone ends up.'],
]))
def('rd.creek_ranger', async (s) => {
  if (s.flag(RD.merged)) return line(s, 'Ranger', 'Nice bridge. The pass is up the road.')
  if (s.hasBadge('merge')) return line(s, 'Ranger', 'Merge Badge? Then fuse those boulders into a bridge.\fFace them and use MERGE.')
  await line(s, 'Ranger', 'Bear Creek’s flooded. The footbridge washed out in the storm.', 'The Token Works teaches folks to MERGE those boulders into a bridge.\fBadge first, then the pass.')
})
def('rd.yilong', async (s) => {
  await line(s, 'Yilong', 'Merge Badge! You did it. I’m waiting for Tess’s truck.', 'Fuse those boulders and go. I’ll catch up. Probably.')
})

// ---------------------------------------------------------------- MERGE at Bear Creek (the field skill's first use)
// The engine fuses the boulders and lays the bridge (saved in the map's puzzle state); the flag moves the ranger aside.
onPuzzleEvent((e) => {
  if (e.type === 'merge' && String(e.id ?? '').startsWith('bear_boulder')) state.setFlag(RD.merged)
})

// ============================================================================ LLMMON Centre, Mart
def('rd.nurse', async (s) => {
  const N = 'Nurse'
  await line(s, N, 'Welcome to the Redmond LLMMON Centre! Come in out of the rain.')
  if (!s.state.party.length) return
  if (!(await s.yesNo('Shall we rest your LLMMON?', { speaker: N }))) return line(s, N, 'Stay dry!')
  await line(s, N, 'Okay! Just a few seconds.')
  s.face('self', 'up')
  await s.healParty()
  s.face('self', 'down')
  s.setHealPoint('rd_center', 'counter')
  await line(s, N, 'All rested! Fighting fit.')
  if (!s.flag('s5b_nurse_talk')) {
    s.setFlag('s5b_nurse_talk')
    await line(s, N, 'Trainers come back from the Token Works muttering about budgets.\fShort words, short words, they say.')
  }
})
def('rd.center_bench', (s) => say(s, 'A bench with a phone charger built in. Every socket is taken.'))
def('rd.center_cyclist', (s) => rotate(s, 'ccyclist', [
  ['I lost to Rico. My Opus kept saying “Extended Thi...” and stopping.', 'Long name, short turn. Read the meter, he says.'],
  ['Tip: in the Token Works, your strongest move isn’t the one with the\fbiggest number. It’s the strongest one that fits.'],
]))
def('rd.center_tess', (s) => rotate(s, 'tess', [
  ['{player}. Tess. Waiting for a truck up the pass.', 'Cascade’s operators finally answered. They can see power. Not what it’s for.'],
  ['Win your badge first. The ranger won’t let anyone up without one.', 'And Yilong is carrying cable for me, apparently. He volunteered. Loudly.'],
]))
def('rd.clerk', async (s) => {
  await s.shop(['prompt_orb', 'great_orb', 'patch', 'big_patch', 'max_patch', 'debugger', 'firewall', 'cache_berry', 'debug_berry',
    'retry_berry', 'checkpoint', 'calibration_lens', 'low_latency_band'],
  'Welcome to the Token Mart! Prices are per item.\fNot per letter. We checked with legal.')
})
def('rd.mart_shopper', (s) => rotate(s, 'shopper', [
  ['A Low-Latency Band. Sometimes you just need to go first.'],
  ['Max Patches for the pass. Everyone says the pass. Nobody says why.'],
]))
def('rd.mart_shelf', (s) => say(s, 'Orbs, patches, berries, and a shelf of umbrellas.\fThe umbrellas are the best-sellers.'))

// ============================================================================ the bakery: strawberry
function drawChunks(s: S, chunks: string[], hi?: string): void {
  const g = group(s, 'bakery')
  const gr = gfx(s, g, { hud: true })
  const cw = chunks.length > 4 ? 18 : 44
  const total = chunks.length * cw + (chunks.length - 1) * 2
  let x = Math.round(120 - total / 2)
  const y = 30
  const title = chunks.length > 4 ? 'SPELLED OUT: ONE LETTER EACH' : 'WHAT THE COUNTER SEES: CHUNKS'
  // A-1: the box is as wide as its title too (mini font: 4 px a letter), inside the 228 px puzzle-HUD width
  const bw = Math.min(228, Math.max(total + 12, title.length * 4 + 10))
  gr.fillStyle(0x20222e, 0.95)
  gr.fillRect(Math.round(120 - bw / 2), y - 14, bw, 40)
  txt(s, g, 120, y - 10, title, { hud: true, center: true })
  for (const c of chunks) {
    const lit = hi && c.includes(hi)
    gr.fillStyle(lit ? 0xf85848 : 0xf0e0b8, 1)
    gr.fillRect(x, y, cw, 16)
    gr.fillStyle(0x6c3018, 1)
    gr.fillRect(x, y + 15, cw, 1)
    txt(s, g, x + cw / 2, y + 5, c.toUpperCase(), { hud: true, center: true, color: 0x302018, shadow: false })
    x += cw + 2
  }
}
const clearChunks = (s: S): void => { group(s, 'bakery') }
def('rd.baker', async (s) => {
  const B = 'Baker Rosie'
  const word = 'strawberry'
  if (s.flag(RD.strawberry)) {
    return rotate(s, 'baker', [
      ['Three r’s! Iced right on top. Customers love it.', 'One fellow asked how many b’s in blueberry. I spelled it out first.'],
      ['Spelling it out, letter by letter. It’s slower. It’s right.'],
    ])
  }
  await line(s, B, 'Oh, a customer! One second, I’m icing an order.', 'The order card says: strawberry tart, and ice on top\fhow many r’s are in STRAWBERRY.', 'Easy. I iced a 2.')
  await line(s, B, 'My order book does words in chunks, see? Saves ink.')
  const chunks = bakeryTokens(word)
  drawChunks(s, chunks)
  await say(s, `The order book shows the word as ${chunks.length} chunks: ${chunks.map((c) => c.toUpperCase()).join(' + ')}.`)
  const wrong = chunksWith(chunks, 'r')
  drawChunks(s, chunks, 'r')
  await line(s, B, `There’s an r in this chunk, and an r in that chunk. ${wrong === 2 ? 'Two' : String(wrong)}!`)
  const i = await s.choice('How many r’s really?', ['Spell it out', 'Two looks right'])
  if (i === 1) {
    await line(s, B, 'See? Two. You and me both.', '...The customer said three, though. Let’s spell it out, just to be sure.')
  }
  const letters = [...word]
  drawChunks(s, letters, 'r')
  s.sfx('stat_up')
  const n = countLetter(word, 'r')
  await say(s, `S-T-R-A-W-B-E-R-R-Y. One letter at a time: ${n} r’s.`)
  clearChunks(s)
  s.setFlag(RD.strawberry)
  await line(s, B, 'Three! Berry has two of them, stuck together. I only counted the chunk.')
  await line(s, B, 'Funny. Older language models made the same slip. They read chunks,\fnot letters, so a spelling question is harder than it looks.', 'Newer ones often get it right. Spelling it out first still helps.')
  await line(s, B, 'Here. A tart for your trouble. Three r’s, iced properly.')
  await s.giveItem('cache_berry', 2)
})
def('rd.bakery_case', (s) => say(s, 'Strawberry tarts, blueberry muffins, raspberry buns.\fEvery label is spelled out in full. Someone has learned a lesson.'))
def('rd.oven', (s) => say(s, 'The oven is warm. A sign: BAKE TIME: 40 MIN. NOT TOKENS. MINUTES.'))
def('rd.bakery_regular', (s) => rotate(s, 'regular', [
  ['I come for the tarts and stay for the arguments.', 'Last week: is a hot dog a sandwich. This week: is “strawberry” one token.'],
  ['The answer is: it depends on the tokenizer. Rosie hates that answer.'],
]))
def('rd.bakery_kid', (s) => rotate(s, 'bkid', [
  ['How many e’s in “cheesecake”? Spell it! C-H-E-E-S-E-C-A-K-E. Four!'],
]))

// ============================================================================ Press Row
def('rd.printer', async (s) => {
  const P = 'Printer Mags'
  if (s.flag(RD.page)) {
    return rotate(s, 'printer', [
      ['I’ll keep printing. It’s honest work. I’ll just read what I print.'],
      ['Ask who decides. That’s all. Somebody ought to.'],
    ])
  }
  await line(s, P, 'Mind the wet ink. Big order: a poster for every bus shelter in town.')
  await say(s, 'Proofs hang on a line to dry. A leaderboard, the same on every sheet.\fAt the top, one name, climbing week on week: PROXY.')
  await line(s, P, 'Paid upfront, by an account. Then a reprint order:\fsame poster, bigger number. Twice this week.')
  await line(s, P, 'Forty years, I’ve set type for whoever pays.\fI don’t mind machines. I bought my first one in ’89.')
  await line(s, P, 'What gets me is how fast. Scorewell’s leaderboard run,\fProxy’s numbers on every wall, deciding what we trust.\fNobody asked the town.')
  await line(s, P, 'Nothing’s broken. That’s what bothers me.\fIt all works. The walls just aren’t ours anymore.')
  s.setFlag(RD.page)
  await s.unlockPage('safety_before_breaks')
})
def('rd.press_apprentice', (s) => rotate(s, 'apprentice', [
  ['We used to set every letter by hand. T, H, E. Three sorts.', 'Then they cast common words as one block. THE: one sort. Faster.'],
  ['Merge the pairs you use most, and the line sets itself quicker.', 'That’s the whole trick of the Token Works, Mags says.'],
]))
def('rd.press_a', (s) => say(s, 'A platen press, mid-job. In the bed: a line set from big blocks:\f“THE” “ING” “AND” cast whole, the rest letter by letter.'))
def('rd.press_b', (s) => say(s, 'A cylinder press, cooling. A stack of leaderboard posters beside it.\fYou recognise the name at the top.'))
def('rd.type_case', (s) => say(s, 'A type case: a drawer for every letter, bigger drawers for E, T, A.\fA small drawer of whole words: THE, AND, ING.'))
def('rd.print_line', (s) => say(s, 'Proofs drying on a line, PROXY at the top of every one.'))
def('rd.paper', (s) => say(s, 'Reams of paper, stacked to the ceiling. The labels say “for Cascade”.\fEven the paper is going up the pass.'))

def('rd.signmaker', (s) => rotate(s, 'signmaker', [
  ['Signs priced by the letter. Short names, cheap signs.', 'The bakery wanted BERRY GOOD BAKERY. I talked them out of the second Y.'],
  ['A fellow wanted a sign in Japanese. Three letters, nine bytes on my machine.', 'Same meaning. Three times the price. I gave him a discount.'],
]))
def('rd.sign_customer', (s) => rotate(s, 'scustomer', [
  ['I’m getting a sign for my food truck. “TERIYAKI ON WHEELS”.', 'She says “TERIYAKI” costs more than “TACOS”. Rigged.'],
]))
def('rd.sign_board', (s) => say(s, 'PRICE LIST: 1 TOKEN PER LETTER. SPACES FREE.\fEMOJI: ASK. (IT’S MORE.)'))
def('rd.sign_poster', (s) => say(s, 'A poster: LET’S BUILD THE GPT TOKENIZER.\fUnderneath, in pen: “start from bytes”.'))
def('rd.glitch_sign', async (s) => {
  if (!s.flag(RD.glitch)) {
    s.setFlag(RD.glitch)
    await say(s, 'A framed sign nobody collected. It reads: SolidGoldMagikarp.')
    await line(s, 'Sign maker', 'That one? A real string that ended up as one token in an old\ftokenizer. A username, I heard, from a forum.', 'The model almost never saw it in training, so asking about it\fmade some models act very strangely.')
    await line(s, 'Sign maker', 'Lesson: what’s in the vocabulary and what the model learned\fdon’t always match. Anyway. It’s yours if you want it framed.')
    return
  }
  await say(s, 'SolidGoldMagikarp. One token, almost never seen. Odd things happen there.')
})
def('rd.banner_table', (s) => say(s, 'A wedding banner half-cut: CONGRATULATIONS ANA + JO.\fThe + was cheaper than AND.'))

// ============================================================================ the loading dock
def('rd.foreman', (s) => rotate(s, 'foreman', [
  ['Paper in from the ferry, posters out to the buses. That’s the dock.', 'Lately half our trucks go up the pass instead.'],
  ['Cable. Cooling. Generators. Signed for by a scheduler account.', 'The money clears. The work’s real. I just like to know who’s asking.'],
]))
def('rd.loader', (s) => rotate(s, 'loader', [
  ['A ream is five hundred sheets. I count them in reams, not sheets.', 'Bigger chunks, fewer numbers. Same paper.'],
]))
def('rd.manifest', (s) => say(s, 'MANIFEST: 40 reams to Press Row. 12 spools fibre, 6 cooling units,\f2 generators to CASCADE DATA CENTRE. Ordered by: PROXY-SCHED.'))
def('rd.cascade_crates', (s) => say(s, 'Crates stencilled CASCADE DC: RACK 41-60. Somebody is adding racks.'))

// ============================================================================ the campus visitor centre
def('rd.visitor_guide', (s) => rotate(s, 'vguide', [
  ['Welcome! The campus is up the road. This is the friendly part.', 'Exhibits on the left, cameras on the right, snacks not allowed.'],
  ['That exhibit is Phi: small models trained on very carefully chosen,\ftextbook-like data. Small can go a long way.'],
]))
def('rd.exhibit_phi', (s) => say(s, 'PHI: A SMALL LANGUAGE MODEL. Trained heavily on textbook-quality\fdata. (Gunasekar et al., 2023: “Textbooks Are All You Need”.)'))
def('rd.exhibit_tokens', (s) => say(s, 'HOW A MODEL READS: text, then bytes, then tokens, then numbers.\fA button lights up “strawberry” as two chunks. You press it twice.'))
def('rd.visitor_poster', (s) => say(s, 'A poster of the campus in the sun. Everyone agrees it is a historical\fdocument.'))
def('rd.visitor_student', (s) => rotate(s, 'vstudent', [
  ['School trip! We learned models see “ing” as one chunk, sometimes.', 'And “ ing” with a space as another chunk. My teacher was very excited.'],
]))
// Satya Nadella (STORY_BIBLE §3 cameo table: Microsoft, Redmond): a warm greeting, harmless public-persona trait (a
// well-known cricket fan). No stance, no company talk, no policy. Every line he speaks is listed in the Stage 5b report.
def('rd.satya', async (s) => {
  const SN = 'Satya Nadella'
  if (s.flag(RD.satya)) {
    await line(s, SN, 'Enjoy Redmond, {player}. The rain is part of the charm.')
    return
  }
  s.setFlag(RD.satya)
  if (s.flag('pm_reception_done')) await line(s, SN, 'Hello again, {player}. Welcome to Redmond.')
  else await line(s, SN, 'Hello. Satya. Welcome to Redmond.')
  await line(s, SN, 'If the rain stops, there may be cricket on the lawn later.\fIt rarely stops.')
})

// ============================================================================ houses
def('rd.house_mom', (s) => rotate(s, 'hmom', [
  ['My son’s practising for the Token Works. He talks in short words now.', 'Breakfast? “Eat.” School? “Go.” I miss full sentences.'],
]))
def('rd.house_teen', (s) => rotate(s, 'hteen', [
  ['Short. Moves. Win.', '...Okay, fine. The leader’s turn only holds so many letters.\fLong move names get cut off. I’ve been practising.'],
]))
def('rd.house_tv', (s) => say(s, 'A cooking show. The chef is spelling “bouillabaisse” very slowly.'))
def('rd.house_books', (s) => say(s, 'A shelf of printing history. One spine reads:\f“Cast Whole: Logotypes and Ligatures”.'))
def('rd.house2_coder', (s) => rotate(s, 'coder', [
  ['I’m counting how many tokens my favourite poem takes.', 'English: forty. The same poem in Hindi, in this tokenizer: way more.'],
  ['The tokenizer learned its merges mostly from English text.', 'So other scripts get split smaller. Same meaning, more tokens.'],
]))
def('rd.house2_gran', (s) => rotate(s, 'gran', [
  ['He says my birthday message cost more tokens because I used emoji.', 'I told him love is worth the bytes.'],
]))
def('rd.house2_pc', (s) => say(s, 'A screen of text, coloured in chunks: “un/believ/able”.\fEach colour is one token.'))
