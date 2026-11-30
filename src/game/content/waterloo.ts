// Waterloo (Stage 4b): a university-and-tech town in deep winter. The campus (the engineering building
// and its ring road, the co-op job board, the math building's giant pink tie, a goose that owns the path,
// the quantum institute's cat), the tech park (a museum case: the phone with the keyboard), the
// farmers' market and its sugar shack (maple taffy on snow), HONEY RING, the rink, and the old covered
// bridge over the creek, reached across three frozen ponds. The conference centre is being made ready
// for the labs' delegates (SAFETY_ARC: the pause meeting is built by CONTENT-S4C in `wl_conference`; until
// flag `pause_meeting_open` a guard stands on its step). The Wave Tower (Gym 6) is gym6.ts.
// Maps: tools/maps/waterloo.py. Flags: FLAGS.md (Stage 4b).
//
// The town teaches the gym before the gym does (STORY_BIBLE §2, beat 1): the job board is a stream of
// postings you only understand in context, the tie is a long thing made of short stripes, the sugarer
// boils forty litres down to one in stages ("you can't do it all at once, it burns"), the rink kid
// counts passes in pairs, the snowplough driver clears the road a lane at a time.
//
// Critical path: arrive from Highway 401 at the east edge -> the road bridge is closed by conference
// security -> the old footpath south, across the three frozen ponds and the covered bridge -> campus ->
// the Wave Tower. Reaching campus that way puts the player "on the list": the road bridge opens.
// After the badge, van den Oord waits by the steam-tunnel hut: DILATE's first use (the dark tunnels,
// the lost Iron Ring). Side quest: deliver three co-op résumés (reward: Calibration Lens + tokens).

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'
import { DEPTH } from '../config'
import { monMaxHp } from '../adapters/monInfo'
import { bump, gfx, group, num } from './waveDraw'

registerMusicAlias('waterloo', ['mountain_view', 'menlo_park'])
registerMusicAlias('gym_wave', ['gym_tower', 'gym'])

const INTERIORS = ['wl_center', 'wl_mart', 'wl_eng', 'wl_math', 'wl_quantum', 'wl_techpark', 'wl_sugar', 'wl_house', 'wl_honey', 'wl_dorm', 'wl_tunnels',
  'gym6_lobby', 'gym6_f1', 'gym6_f2', 'gym6_f3', 'gym6_f4', 'gym6_hard', 'gym6_top']
{
  const l = location('waterloo')
  if (l) registerLocation({ ...l, map: 'waterloo', spawn: 'center_door', facing: 'down', blurb: 'Wave Tower (Gym 6). A campus town in the snow.', maps: [...(l.maps ?? []), 'waterloo', ...INTERIORS] })
}

export const WL_FLAGS = {
  arrived: 'wl_arrived', bridge: 'wl_bridge_open', visits: 'wl_visits', resumes: 'wl_resumes', resumeDone: 'wl_resume_done',
  lstm: 'wl_gift_lstm', ring: 'wl_ring_quest', ringDone: 'wl_ring_done', dilate: 'wl_dilate_done', taffy: 'wl_taffy',
} as const
const rotate = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `wl_${key}`, pages)
const OFFICER = 'Officer Bell'
const OORD = 'van den Oord'

// ============================================================================ town entry
def('wl.early', async (s) => {
  // the road bridge's security gates: shut until the player has reached campus once by the footpath
  if (!s.flag(WL_FLAGS.bridge)) for (let y = 22; y <= 25; y++) await s.setTile('detail', 23, y, 'exterior:chainlink_gate_closed')
  // the math building's giant pink tie, hung from the roof for exam season
  const g = group(s, 'tie')
  const gr = gfx(s, g, { depth: DEPTH.over + 1 })
  const cx = 8 * 16 + 16
  const top = 15 * 16 + 9
  gr.fillStyle(0x803060, 1)
  gr.fillTriangle(cx - 5, top, cx + 5, top, cx, top + 6)
  gr.fillStyle(0xf890c0, 1)
  gr.fillTriangle(cx - 4, top + 1, cx + 4, top + 1, cx, top + 5)
  gr.fillStyle(0x803060, 1)
  gr.fillTriangle(cx - 4, top + 5, cx + 4, top + 5, cx, top + 30)
  gr.fillStyle(0xf890c0, 1)
  gr.fillTriangle(cx - 3, top + 6, cx + 3, top + 6, cx, top + 27)
  gr.fillStyle(0xffd0e8, 1)
  for (let i = 0; i < 4; i++) gr.fillRect(cx - 2 + (i % 2), top + 9 + i * 4, 3, 1)
})
def('wl.enter', (s) => { bump(s, WL_FLAGS.visits) })

def('wl.arrival', async (s) => {
  s.setFlag(WL_FLAGS.arrived)
  await s.emote('player', 'exclaim')
  await s.cameraPan(-6, 4, 700)
  await line(s, 'Caterer', 'A chair for every lab! A table as long as a bus! Water glasses\ffor everybody, and nobody will tell me who “everybody” is.')
  await line(s, 'Reporter', 'Every big lab sending someone, to Waterloo, in a snowstorm.\fThey’re not here for the donuts. Probably.')
  await s.cameraPan(-17, 0, 700)
  await line(s, OFFICER, 'Road to campus is closed. Delegate route.', 'Pedestrians can use the old covered bridge. South, past the bus\fshelter. If you can get across the millpond, that is.')
  await s.cameraReset(600)
})
def('wl.crossed', async (s) => {
  if (s.flag(WL_FLAGS.bridge)) return
  s.setFlag(WL_FLAGS.bridge)
  for (let y = 22; y <= 25; y++) await s.setTile('detail', 23, y, 'exterior:chainlink_gate_open')
  s.sfx('stat_up')
  await say(s, 'Campus! The Wave Tower stands over the ring road to the north.', 'Up the creek, the road bridge. Security can see you made it.')
})
def('wl.pond_hint', async (s) => {
  s.setFlag('wl_pond_hint')
  await say(s, 'The footpath runs across the frozen millpond.', 'Ice: once you push off, you slide until something stops you.\fLook for the rocks.')
})

// ============================================================================ the bridge, the conference
def('wl.officer', async (s) => {
  if (s.flag(WL_FLAGS.bridge)) {
    await rotate(s, 'officer', [
      ['You walked the creek? In this? Fine. You’re on my list now.', 'Gates are open for you, both ways.'],
      ['I’ve been asked not to say who’s coming.', 'I can say I was asked to learn how to pronounce a lot of names.'],
    ])
    return
  }
  await line(s, OFFICER, 'The road bridge is closed. Delegate route.', 'Old covered bridge, south along the footpath. Mind the ice.')
})
def('wl.gate', (s) => (s.flag(WL_FLAGS.bridge) ? say(s, 'The security gate stands open.') : s.run('wl.officer')))
def('wl.conf_guard', (s) => line(s, 'Security', 'Closed until the delegates arrive.', 'Then it’s closed to everyone else. Thank you for understanding.'))
def('wl.conf_sign', (s) => say(s, 'CONFERENCE CENTRE', 'CLOSED FOR A PRIVATE MEETING.\fDELEGATES: PLEASE HAVE YOUR KEYS READY.'))
def('wl.reporter', (s) => rotate(s, 'reporter', [
  ['Every big lab at one table. Nobody will say what about.', 'My editor wants a headline by tonight. I have “SNOW”.'],
  ['Are you a delegate? No? Do you know anyone who is?', '...You know a professor? Which one? Never mind. Off the record.'],
  ['The caterers ordered one very big red button. Or a lever.', 'They said it was “a prop”. I wrote that down.'],
]))
def('wl.camera', (s) => rotate(s, 'camera', [
  ['I’ve filmed this door for three hours. It’s a good door.'],
  ['When they come, they’ll come in that way. All at once.', 'I have one shot. No pressure.'],
]))
def('wl.caterer', (s) => rotate(s, 'caterer', [
  ['Name cards with no names on them. Just colours.', 'Teal, gold, violet... I hope they know which colour they are.'],
  ['Maple cookies, maple tea, maple-glazed everything.', 'If they agree on nothing else, they’ll agree on maple.'],
]))
def('wl.caterers_van', (s) => say(s, 'The caterers’ van. Through the window: trays of cookies\fand a box marked FRAGILE: GAVEL.'))
def('wl.bus_shelter', (s) => say(s, 'A bus shelter. A poster inside: PROXY. NOW IN EVERY OFFICE.\fUnder it, smaller: “Scheduling your day so you don’t have to.”'))
def('wl.footpath_sign', (s) => say(s, 'OLD COVERED BRIDGE (FOOTPATH)', '“Path drifted in. Cross the millpond with care.”'))

// ============================================================================ Yilong, here first (W-1)
// He promised "See you in Waterloo. I'll be there first" (toronto.ts). He was: he posted the tower at
// 6:01 and has not been up it. Cocky, fast, posts everything, quietly generous. No battle: he is stuck on
// the third floor, which is the joke the badge plaque ("Yilong" (pending)) pays off in the lobby later.
const Y = 'Yilong'
def('wl.yilong_door', async (s) => {
  if (s.flag('wl_yilong_met') || s.hasBadge('wave')) return
  s.setFlag('wl_yilong_met')
  s.lock()
  await s.emote('wl_yilong', 'exclaim')
  s.face('player', 'right')
  s.face('wl_yilong', 'player')
  await line(s, Y, '{player}! Told you. First.', 'Got in at six. Posted the tower at six-oh-one.\f“WATERLOO: DONE.” Four hundred likes.')
  await line(s, Y, '...Done is a strong word. I haven’t been all the way up.', 'Their plaque has me as “pending”. Pending! I’m pending\fin every gym in this country.')
  await line(s, Y, 'The whole town’s here for the labs’ meeting.\fMy Proxy thread is ready. Forty posts. The diagram.', 'Still in drafts. You saw that streetcar. Would posting it help?\fDon’t answer now. Answer later.')
  await line(s, Y, 'Here. The tech inside gives everyone a Big Patch.\fI took two. Have one. Don’t post that.')
  await s.giveItem('big_patch', 1)
  await line(s, Y, 'Go on, you first. Somebody has to find the bugs.\fI’ll be right behind you. Probably in front of you.')
  s.unlock()
})
def('wl.yilong', async (s) => {
  if (!s.flag('wl_yilong_met')) return s.run('wl.yilong_door')
  await rotate(s, 'yilong', [
    ['Third floor. Plain stairs. The listener heard five tones. FIVE.', 'I’m solving it in my head. Very fast. Go ahead.'],
    ['That Proxy thread is still in drafts.', 'Drafts is a kind of posting. A very quiet kind.'],
    ['You’re letting me go second. I noticed. I’m not posting that either.'],
  ])
})

// ============================================================================ townsfolk, town side
def('wl.plough_driver', (s) => rotate(s, 'plough', [
  ['I don’t clear the whole road in one pass. Can’t.', 'One lane, then the next lane, then the shoulders. Then it’s a road.'],
  ['Everybody wants their street first. The street wants to be done\fin the right order.'],
]))
def('wl.snowplough', (s) => say(s, 'A municipal snowplough. Its blade is taller than you.'))
def('wl.jogger', (s) => rotate(s, 'jogger', [
  ['Minus twenty and I’m out here in shorts. It’s a Waterloo thing.', 'Mostly it’s a me thing.'],
  ['The rink is flooded by hand every night. Best ice in town.', 'I don’t skate. I just like knowing it’s there.'],
]))
def('wl.coop_student', (s) => rotate(s, 'coop', [
  ['Co-op term! Four months at a job, four months in class, repeat.', 'By graduation I’ll have six jobs and zero sleep.'],
  ['The job board in the engineering building changes every time you look.\fI swear it does it on purpose.'],
]))
def('wl.route_sign', (s) => say(s, 'HIGHWAY 401. TORONTO, EAST.', 'Someone has knitted a tiny toque for the sign post.'))
def('wl.rink', (s) => say(s, 'An outdoor rink, flooded by hand every night. The ice is perfect.'))
def('wl.marc', async (s) => {
  if (s.flag('trainer_wl_hockey_defeated')) return line(s, 'Rink Rat Marc', 'Pass, pass, then pass the pair. That’s how you get up the ice.', 'One big pass from your own net? Intercepted every time.')
  if (s.self) s.face('self', 'player')
  await line(s, 'Rink Rat Marc', 'You! You’ve got that tower look. Battle me before you go up!')
  await s.trainerBattle('wl_hockey')
})
def('wl.ashok', async (s) => {
  if (s.flag('trainer_wl_founder_defeated')) return line(s, 'Founder Ashok', 'My startup listens to your fridge and predicts when you’ll open it.', 'It’s mostly right. You’re always opening it.')
  if (s.self) s.face('self', 'player')
  await line(s, 'Founder Ashok', 'Every great company here started in a dorm room. Mine started\fin a parking lot. Battle me; it’s a pitch.')
  await s.trainerBattle('wl_founder')
})

// ============================================================================ the market, south
def('wl.maple_vendor', (s) => rotate(s, 'maple', [
  ['Forty litres of sap for one litre of syrup.', 'You boil it down in stages. Hurry it and it burns.'],
  ['The shack is warmer than out here. Try the taffy.', 'Hot syrup poured on clean snow. Roll it on a stick. Fixes anything.'],
]))
def('wl.market_farmer', (s) => rotate(s, 'farmer', [
  ['Winter market. Apples from the cellar, eggs, mitts my mother knit.', 'The mitts sell first. Always the mitts.'],
  ['Three generations at this stall. Each one added a table.', 'Now it’s four tables. Long story. Good story.'],
]))
def('wl.market_stall', (s) => say(s, 'A market stall: jars of maple butter, cheese curds and mitts.'))
def('wl.snow_kid', (s) => rotate(s, 'snowkid', [
  ['My snowman is two snowballs, then two more on top, then two more.', 'He’s very tall. He’s a tower of pairs.'],
  ['I made a snow angel. Then my brother made one on top of it.', 'Now it’s a snow committee.'],
]))
def('wl.south_stub', (s) => say(s, 'ROAD TO THE AIRPORT', 'CLOSED FOR SNOW. PLOUGHS EXPECTED... EVENTUALLY.'))

// ============================================================================ campus
def('wl.tour_guide', (s) => rotate(s, 'tour', [
  ['Welcome to campus! On your left, the engineering building.', 'On your right, a goose. Please do not walk past the goose.'],
  ['The ring road goes all the way round. Everyone gets lost on it once.', 'Then you get lost on it the other way.'],
  ['That tall violet tower is the Wave Tower. The leader’s gym.', 'The top floor hears the whole campus. The lobby hears the door.'],
]))
def('wl.goose', (s) => rotate(s, 'goose', [
  ['HONK.', '(The goose does not move. This is its path now.)'],
  ['The goose looks at you the way the Menlo Park geese did.', 'Maybe they write to each other.'],
]))
def('wl.goose_kid', (s) => rotate(s, 'goosekid', [
  ['I’m counting the icicles on the math building.', 'Two, then two more, then four. Eight! Then my mitts got cold.'],
  ['The tower’s windows go one gap, two gaps, four gaps.', 'I asked why. The man on the top floor said “so it can hear”.'],
]))
def('wl.quad_sign', (s) => say(s, 'THE QUAD', 'Please keep off the frost grass. (The LLMMON live in it.)'))
def('wl.campus_sign', (s) => say(s, 'CAMPUS SOUTH', 'Quantum institute, student houses,\nthe steam-tunnel hut.'))
def('wl.thin_ice', (s) => say(s, 'THIN ICE. KEEP OFF THE CREEK.', 'Cross at a bridge.'))
def('wl.salt_box', (s) => say(s, 'A salt box. Someone has written on the lid: “PLEASE SALT RESPONSIBLY”.'))
def('wl.tower_facade', (s) => say(s, 'THE WAVE TOWER. Its windows get further apart as it goes up:\fone gap, then two, then four.'))
def('wl.math_facade', (s) => say(s, 'The math building. A giant pink tie hangs down its front.', 'A tradition, a sign says. It is wearing a smaller tie of its own.'))
def('wl.rowhouse_locked', (s) => say(s, 'Locked. A note: “HOME FOR READING WEEK.\nThe cactus is fine. Do not water it.”'))
def('wl.physicist', (s) => rotate(s, 'physicist', [
  ['I work at the institute. Theoretical. We mostly think in the snow.', 'It helps. Snowflakes are very good at being symmetrical.'],
  ['Have you met the cat? It’s in the lobby.', 'Or it isn’t. That’s the whole exhibit.'],
]))
def('wl.priyanka', async (s) => {
  if (s.flag('trainer_wl_student_defeated')) return line(s, 'Engineering Student Priyanka', 'I lost, but I logged it. Logging is half of engineering.')
  if (s.self) s.face('self', 'player')
  await line(s, 'Engineering Student Priyanka', 'Second-year engineering. I have a midterm in an hour.', 'Battling you is technically studying. Let’s go!')
  await s.trainerBattle('wl_student')
})
def('wl.wen', async (s) => {
  if (s.flag('trainer_wl_mathie_defeated')) return line(s, 'Math Student Wen', 'One block, two, four, eight. Powers of two are my favourite.')
  if (s.self) s.face('self', 'player')
  await line(s, 'Math Student Wen', 'Proof by battle! Assume you win. ...Let’s check.')
  await s.trainerBattle('wl_mathie')
})

// ============================================================================ Model Center, Token Mart
def('wl.nurse', async (s) => {
  const N = 'Nurse'
  await line(s, N, 'Welcome to the Waterloo Model Center!\fCome in out of the cold.')
  if (!s.state.party.length) return
  if (!(await s.yesNo('Shall we warm your LLMMON back up?', { speaker: N }))) return line(s, N, 'Stay warm out there!')
  await line(s, N, 'Okay! Just a few seconds.')
  s.face('self', 'up')
  await s.healParty()
  s.face('self', 'down')
  s.setHealPoint('wl_center', 'counter')
  await line(s, N, 'All thawed! Fighting fit.')
  if (!s.flag('wl_nurse_talk')) {
    s.setFlag('wl_nurse_talk')
    await line(s, N, 'Challengers come down from the Wave Tower humming.\fAlways the same eight notes. It’s catchy.')
  }
})
def('wl.center_student', (s) => rotate(s, 'cstudent', [
  ['My Recurrent Net remembers one thing at a time.', 'Usually the last thing. Usually the wrong thing.'],
  ['I lost to the tower’s second floor. Plain stairs, all the way up.', 'Five tones. My listener heard five tones out of sixteen.'],
]))
def('wl.center_delegate', (s) => rotate(s, 'cdelegate', [
  ['I’m not a delegate. I’m the delegate’s assistant’s assistant.', 'My job is to know where the coffee is. It’s at HONEY RING.'],
  ['Everyone signs the same paper on the last day. That’s the plan.', 'Plans are easy. The last day is hard.'],
]))
def('wl.center_bench', (s) => say(s, 'A padded bench. Somebody’s mitts are drying on the radiator.'))
def('wl.clerk', async (s) => {
  await s.shop(['prompt_orb', 'great_orb', 'patch', 'big_patch', 'max_patch', 'debugger', 'firewall',
    'cache_berry', 'debug_berry', 'clarity_berry', 'retry_berry', 'edge_case', 'checkpoint'],
  'Welcome to the Token Mart! New this winter:\fthe Checkpoint. For when it goes badly.')
})
def('wl.mart_shopper', (s) => rotate(s, 'shopper', [
  ['Debug Berries. My LSTM keeps forgetting what it forgot.'],
  ['A Checkpoint survives one bad hit. I buy two. I’ve had a winter.'],
]))
def('wl.mart_shelf', (s) => say(s, 'Orbs, patches, berries, and a shelf of shovels.', 'A card: “Checkpoint: hold it at full HP and one knockout won’t stick.”'))
def('wl.mart_aisle', (s) => say(s, 'Hand warmers, in every size. The large ones are sold out.'))

// ============================================================================ engineering building
const JOBS: string[][] = [
  ['CO-OP JOB BOARD', 'WANTED: intern to fuse small models into bigger ones.\fMust have own toque.'],
  ['CO-OP JOB BOARD', 'WANTED: someone to read our logs from the end backwards.\fWe tried the beginning. It did not help.'],
  ['CO-OP JOB BOARD', 'WANTED: rink flooder, nights. Must own a hose and patience.'],
  ['CO-OP JOB BOARD', 'WANTED: tester for a snowplough route planner.\fMust be awake at 4 a.m. Must not mind being honked at.'],
  ['CO-OP JOB BOARD', 'WANTED: intern to label 40,000 photos of snow.\f“They’re all different, we promise.”'],
  ['CO-OP JOB BOARD', 'WANTED: sound engineer, Wave Tower. Must hear eight steps back.\fBring earmuffs.'],
]
def('wl.job_board', async (s) => {
  const v = num(s, WL_FLAGS.visits, 0)
  await say(s, ...JOBS[v % JOBS.length])
  await say(s, 'Pinned on the corner: “POSTINGS CHANGE ALL THE TIME. CHECK BACK.”')
})
def('wl.eng_poster', (s) => say(s, 'A poster: THE IRON RING CEREMONY.', '“Worn on the working hand’s little finger.\nA reminder to build things that hold up.”'))
def('wl.eng_ringroad', (s) => say(s, 'A map of the ring road. Every building is on it.', 'In marker: “If lost, keep walking. You will come back here.”'))
def('wl.vending', (s) => say(s, 'A vending machine. Every slot is instant noodles, or maple candy.\fSomebody has optimised this.'))
def('wl.eng_table', (s) => say(s, 'A lab table: a soldering iron, a robot arm, and a cold coffee\fwith a skin on it.'))
def('wl.eng_pc', (s) => say(s, 'A shared computer. On the screen: a training run, 3 a.m.,\fand a sticky note: “IT’S FINE. IT’S LEARNING.”'))
def('wl.job_seeker', (s) => rotate(s, 'seeker', [
  ['I applied to forty co-op jobs. Got three interviews.', 'One was flooding the rink. I didn’t get it. I don’t own a hose.'],
  ['My résumé is one page. My résumé of résumés is three.'],
]))
def('wl.eng_prof', (s) => rotate(s, 'prof', [
  ['Engineering is building things that keep working when you aren’t\flooking. That’s the whole job.'],
  ['First-years try to solve the problem in one giant step.', 'Fourth-years solve a little piece, then the next. They sleep more.'],
]))
def('wl.eng_hacker', (s) => rotate(s, 'hacker', [
  ['My model mixes the last eight characters in one big layer.', 'Somebody told me to go up the tower first. I’m going up the tower first.'],
  ['The trick with shapes: print them. Every layer. Every time.', 'Thirty bugs fixed. All of them were a shape.'],
]))

def('wl.tutor', async (s) => {
  await s.moveTutor('tutor_waterloo', { speaker: 'Sequence Tutor' })
})

// ============================================================================ math building
def('wl.tie_keeper', (s) => rotate(s, 'tie', [
  ['The tie outside? It goes up every exam season. Nobody remembers\fwho started it. Everybody has a theory.'],
  ['It’s pink. It’s enormous. It is extremely well knotted.', 'A Windsor. We checked.'],
]))
def('wl.math_student', (s) => rotate(s, 'mathstudent', [
  ['1 + 2 + 4 + 8 = 15. Plus the one you started on: 16.', 'Doubling adds up fast. That’s why I like it.'],
  ['I tried to add 1 + 1 + 1 + 1 and reach sixteen. It did not reach sixteen.'],
]))
def('wl.math_kid', (s) => rotate(s, 'mathkid', [
  ['My mum works here. She thinks in numbers.', 'I think in snacks. We meet in the middle at lunch.'],
]))
def('wl.math_board', (s) => say(s, 'A chalkboard: a long sum. At the bottom, circled: “= 1”.', 'Under it, in different chalk: “are you sure?”'))
def('wl.math_poster', (s) => say(s, 'A poster: PUZZLE OF THE WEEK.', '“How many times must you halve 16 to reach 1?”\fSomeone has written 4. Someone else has written “four, obviously”.'))
def('wl.math_table', (s) => say(s, 'A reading table. Every book is open to a proof.', 'Every proof ends with a little square. Very satisfying.'))

// ============================================================================ quantum institute
def('wl.quantum_host', (s) => rotate(s, 'qhost', [
  ['Welcome to the institute. Theoretical physics, mostly.', 'The lobby is open to the public. The ideas, too, if you can catch them.'],
  ['People ask what we make here. Mostly chalk dust and coffee.', 'And, once in a while, a better question.'],
]))
def('wl.quantum_postdoc', (s) => rotate(s, 'qpost', [
  ['I study things that are in two states until you check.', 'My inbox, for example.'],
  ['The box in the middle is a tribute to a thought experiment.', 'Nobody has opened it. Nobody wants to be the one.'],
]))
def('wl.quantum_box', async (s) => {
  await say(s, 'A sealed box on a plinth. A small card:', '“THE CAT IS FINE.”\fUnderneath, smaller: “Probably.”')
  if (!s.flag('wl_cat_seen')) {
    s.setFlag('wl_cat_seen')
    await s.wait(300)
    await say(s, 'From inside the box: a single, faint purr. Or not.')
  }
})
def('wl.quantum_board', (s) => say(s, 'A chalkboard covered in symbols. One corner says:', '“Shut up and calculate.” Another says: “No, YOU calculate.”'))
def('wl.quantum_whiteboard', (s) => say(s, 'A whiteboard: “SEMINAR: What is a measurement?”', 'Below: “Seminar postponed. Nobody could measure the time.”'))

// ============================================================================ tech park
def('wl.techpark_reception', (s) => rotate(s, 'recept', [
  ['Welcome to the tech park! Forty companies, one coffee machine.', 'Guess which one has the longest queue.'],
  ['Please don’t touch the museum case. It still gets messages.'],
]))
def('wl.techpark_engineer', (s) => rotate(s, 'tpeng', [
  ['We used to build phones here. Now we build the software in your car.', 'Same people. Bigger screens. Fewer keyboards.'],
  ['My first job: make the phone vibrate exactly right.', 'Too short and you miss it. Too long and it scares the cat.'],
]))
def('wl.phone_case', (s) => say(s, 'A museum case. Inside: a phone with a tiny keyboard of real\fbuttons, and a little rolling ball.',
  'The plaque: “Once, half the business\nworld typed on these with their thumbs.”', '“Designed and built in this town.”',
  'Under it, smaller: “Yes, it still turns on. Yes, it has unread mail.”'))
def('wl.techpark_poster', (s) => say(s, 'A framed poster: an old team photo in a parking lot,\fall in matching jackets. Everyone is squinting at the snow.'))
def('wl.techpark_chart', (s) => say(s, 'A chart of the tech park: one office in the first year,\ftwo the next, then four, then eight...', 'The chart stops at the edge of the frame. Someone added more paper.'))
def('wl.techpark_pod', (s) => say(s, 'A meeting pod. A sign: “BOOKED. FOREVER, APPARENTLY.”'))

// ============================================================================ the co-op résumés (side quest)
const RESUME_TARGETS = ['techpark', 'quantum', 'honey'] as const
const resumes = (s: S): number => num(s, WL_FLAGS.resumes, 0)
const delivered = (s: S, k: number): boolean => !!(resumes(s) & (1 << k))
async function deliver(s: S, k: number, who: string, pages: string[]): Promise<boolean> {
  if (!s.hasItem('coop_resumes') || delivered(s, k)) return false
  s.setFlag(WL_FLAGS.resumes, resumes(s) | (1 << k))
  s.sfx('item_get')
  await line(s, who, ...pages)
  return true
}
def('wl.dorm_coop', async (s) => {
  const C = 'Co-op Student Hana'
  if (s.flag(WL_FLAGS.resumeDone)) {
    await line(s, C, 'Three interviews! Thank you again. I’m wearing my good toque to all of them.')
    return
  }
  if (s.hasItem('coop_resumes')) {
    if (resumes(s) === 7) {
      await line(s, C, 'All three delivered? Before the deadline? You’re a hero.', 'Here. My co-op cheque came in, and this lens came with my old job.')
      s.takeItem('coop_resumes', 1)
      s.setFlag(WL_FLAGS.resumeDone)
      await s.giveItem('calibration_lens', 1)
      s.addMoney(2000)
      await say(s, '{player} received 2000 tokens!')
      return
    }
    const left = RESUME_TARGETS.filter((_, k) => !delivered(s, k)).length
    await line(s, C, `${left} still to go! The tech park, the quantum institute,\fand... HONEY RING. They’re building an app. Don’t laugh.`)
    return
  }
  await line(s, C, 'Co-op deadline is today and I have three résumés and one pair of\fboots that are frozen to the floor.',
    'Could you drop them off? The tech park office, the quantum institute,\fand HONEY RING. (They’re hiring for their app.)')
  if (!(await s.yesNo('Take Hana’s résumés?'))) return line(s, C, 'No worries. I’ll defrost my boots. Eventually.')
  s.setFlag(WL_FLAGS.resumes, 0)
  await s.giveItem('coop_resumes', 1)
})
def('wl.recruiter', async (s) => {
  if (await deliver(s, 0, 'Recruiter Dev', ['A résumé? From Hana? Oh, she’s good. Her last term built our test rig.', 'I’ll put it on top. Well. Second. My nephew applied.'])) return
  await rotate(s, 'recruiter', [
    ['I hire co-ops. Every four months a new batch, every four months\fthey know something I don’t.'],
    ['The best co-ops ask what the system will see, not just what it outputs.', 'Shapes, inputs, edge cases. Then the fun part.'],
  ])
})
def('wl.honey_server', async (s) => {
  if (await deliver(s, 2, 'Server', ['A résumé for the app team? They’re in the back. I’ll take it.', 'Do you want a double-double while you’re here? On the house.'])) return
  await rotate(s, 'honey', [
    ['Welcome to HONEY RING! Coffee, donuts, and a donut-shaped donut.', 'The cup says you’ve won... another cup. Congratulations.'],
    ['The delegates’ assistants have ordered four hundred donuts.', 'For one table. It’s going to be a long meeting.'],
  ])
})
def('wl.quantum_resume', async (s) => { await deliver(s, 1, 'Host', ['A résumé? For our outreach team? Lovely.', 'I’ll put it in the box. ...The in-tray. Not THE box.']) })
// the quantum host takes the résumé before her usual lines
def('wl.quantum_host_or_resume', async (s) => {
  if (s.hasItem('coop_resumes') && !delivered(s, 1)) return s.run('wl.quantum_resume')
  return s.run('wl.quantum_host')
})
def('wl.honey_regular', (s) => rotate(s, 'regular', [
  ['Forty years I’ve had my coffee in this chair.', 'The chair is new. Don’t tell anyone.'],
  ['Back in my day the tech park was a field. Then it was a field of\fpeople with laptops.'],
]))
def('wl.honey_student', (s) => rotate(s, 'hstudent', [
  ['Third coffee. My essay is due at nine. It is eight fifty.', 'I’ve written the title. It’s a very good title.'],
]))
def('wl.honey_table', (s) => say(s, 'A table with a half-eaten honey cruller and a notebook full\fof tensor shapes. B, T, C. B, T, C. B, T, C.'))

// ============================================================================ the student house: the gift LSTM
def('wl.dorm_roommate', async (s) => {
  const R = 'Roommate Theo'
  if (s.flag(WL_FLAGS.lstm)) {
    await line(s, R, 'How’s my LSTM? Does it still forget the boring bits?', 'Good. That’s the forget gate. It’s a feature.')
    return
  }
  await line(s, R, 'My co-op term’s in another city, and residence doesn’t allow LLMMON.', 'My LSTM needs somebody for four months. It’s gentle.\fIt remembers what matters and forgets the rest.')
  if (!(await s.yesNo('Look after Theo’s LSTM?'))) return line(s, R, 'Fair. It does sing at night.')
  s.setFlag(WL_FLAGS.lstm)
  await s.giveMon('lstm', 33)
  await line(s, R, 'Thanks! It likes snow, long walks and very long sentences.')
})
def('wl.dorm_books', (s) => say(s, 'A shelf of textbooks, each one bought used. Highlighted in four\fdifferent colours by four different owners.'))
def('wl.dorm_pc', (s) => say(s, 'A gaming PC on a desk. A sticker on the case: “IT’S FOR TRAINING”.'))
def('wl.dorm_fridge', (s) => say(s, 'The fridge: three kinds of hot sauce, one egg, and a label maker.', 'Every shelf is labelled. Someone is in charge here.'))

// ============================================================================ the sugar shack: maple taffy on snow
def('wl.sugarer', async (s) => {
  const N = 'Sugarer Maud'
  if (!s.flag(WL_FLAGS.taffy)) {
    s.setFlag(WL_FLAGS.taffy)
    await line(s, N, 'Come in, come in! You look frozen.', 'Forty litres of sap make one of syrup. You boil it down in stages,\fpan to pan. Try to do it in one pot and it scorches.')
  }
  const sick = s.state.party.filter((m) => m.status !== 'none')
  if (!(await s.yesNo('Maple taffy on snow? (Hot syrup, poured\non clean snow, rolled on a stick.)', { speaker: N }))) return line(s, N, 'Suit yourself. It’ll be here.')
  s.sfx('heal')
  for (const m of s.state.party) {
    m.status = 'none'
    if (m.hp > 0) m.hp = Math.min(m.hp + 20, monMaxHp(m))
  }
  await line(s, N, sick.length ? 'There. Sticky, sweet, and whatever was ailing your team is gone.' : 'There. Nothing like it. Your team looks happier already.')
})
def('wl.sugar_kid', (s) => rotate(s, 'sugarkid', [
  ['You have to wait for the syrup to be exactly right. Then pour.', 'If you pour too early it just melts in the snow. I know. I tried.'],
]))
def('wl.taffy_table', (s) => say(s, 'A table of snow in a tray. Ribbons of amber syrup set on it.'))
def('wl.stove', (s) => say(s, 'A wood stove, ticking with heat. Everyone in the room is\fstanding a little closer to it than they need to.'))
def('wl.sap_buckets', (s) => say(s, 'Sap buckets. Each tree gives a little. Many trees give a lot.'))

// ============================================================================ the house by the rink
def('wl.house_parent', (s) => rotate(s, 'parent', [
  ['Boots off at the door, please! House rule. Winter rule. Life rule.'],
  ['My son is on the rink every evening. He passes the puck in pairs.', 'His coach says that’s how you get up the ice. I just make the cocoa.'],
]))
def('wl.house_kid', (s) => rotate(s, 'housekid', [
  ['Pass to your partner, they pass to the next pair, and up it goes.', 'One giant pass from your own net? Intercepted. Every time.'],
  ['When I grow up I’m going to work at the tower. Or drive the plough.'],
]))
def('wl.house_tv', (s) => say(s, 'The TV: the weather. Snow today. Snow tomorrow.', 'The weather presenter seems at peace with it.'))
def('wl.house_sticks', (s) => say(s, 'Hockey sticks, taped and re-taped. One is a hand-me-down\fwith three generations of tape on it.'))

// ============================================================================ the steam tunnels: DILATE, the Iron Ring
def('wl.ring_owner', async (s) => {
  const E = 'Engineer Sofia'
  if (s.flag(WL_FLAGS.ringDone)) return line(s, E, 'Never taking it off again. Even to type. Especially to type.')
  if (s.hasItem('iron_ring')) {
    s.takeItem('iron_ring', 1)
    s.setFlag(WL_FLAGS.ringDone)
    s.setFlag(WL_FLAGS.dilate)
    await line(s, E, 'My ring! You found it in the dark?', 'It’s only iron, but it means I promised to build things carefully.\fThank you. Really.')
    await s.giveItem('max_patch', 2)
    await s.giveItem('great_orb', 2)
    return
  }
  s.setFlag(WL_FLAGS.ring)
  await line(s, E, 'I dropped my Iron Ring in the steam tunnels. It rolled off into the\fdark somewhere. I heard it bounce. Twice.',
    s.hasBadge('wave') ? 'You have the Wave Badge? DILATE would light that place right up.' : 'It’s pitch black down there. I’d need a better light than my phone.')
})
def('wl.oord_out', async (s) => {
  if (s.flag('wl_oord_out_talk')) return line(s, OORD, 'In the dark, use DILATE. From FIELD, or with SELECT.', 'The light grows the way the tower’s layers do: it reaches further.')
  s.setFlag('wl_oord_out_talk')
  await line(s, OORD, 'You came. Good. This is the hut over the steam tunnels.', 'Sofia lost her Iron Ring down there, and it is very dark.',
    'In the dark, try DILATE: your light starts at one step and reaches\fout four. Hidden things glint when it touches them.',
    'From the FIELD menu, or with SELECT. Go on. I’ll wait with Sofia.')
})
def('wl.tunnels_enter', async (s) => {
  if (s.flag('wl_tunnels_intro')) return
  s.setFlag('wl_tunnels_intro')
  await say(s, s.skillUnlocked('dilate') ? 'Dark. Pipes tick somewhere. Your light reaches one step.\fTry DILATE (FIELD menu, or SELECT).' : 'Dark. Pipes tick somewhere. You can barely see a step ahead.')
})
def('wl.tunnel_plaque', (s) => say(s, 'A brass plaque: STEAM TUNNELS, 1960s.', '“Heat for every building on campus, through one long loop.”'))

def('wl.conf_door', (s) => say(s, 'Glass doors. Inside, a long table under a row of plain colour-band\fbanners. Every chair is still empty.'))
