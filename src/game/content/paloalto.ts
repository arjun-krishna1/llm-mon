// Palo Alto (Stage 3a, CONTENT-S3A): the university town before Gym 3.
// Maps: tools/maps/paloalto.py. Flags: FLAGS.md (Palo Alto section). The Embedding Gym is gym3.ts.
//
// The town builds the intuition for the gym with small interactions (STORY_BIBLE §2, beat 1):
//  - the university library shelves books BY MEANING, not by alphabet. The overdue-books errand
//    makes the player do it: three books found around town, each shelved in the neighbourhood whose
//    books it sits with (no labels, only neighbours). Reward: a Skip Link.
//  - a student brags about a perfect score on a test he had already seen (the gym's TEST wing).
//  - the town's PROXY board shows Proxy's score on the university's held-out test: 82% on arrival,
//    100% after Team Overfit takes the TEST set (shown in a short scene; nobody states the moral).
// Story beats here: Bengio returning books in the library (the gym opens after you meet him), rival
// battle 2 with Yilong in the library (lose and he takes the gym first: rematch at the gym door),
// the board reveal after the theft, the EMBED lesson at the archive crates on the south road.
// Real people: only Bengio (gym 3 leader; STORY_BIBLE §3). Everyone else is fictional.

import { def, line, say, starterName, walkTo, type S } from './util'
import { backfillOldSave, readBattle, reaction } from './caltrain'
import { location, registerLocation } from '../systems/locations'
import { registerMusicAlias } from '../systems/music'
import { RIVAL_STARTER_FOR } from '../data/trainers'
import type Phaser from 'phaser'
import { PxText } from '../ui/text'
import { DEPTH, FONT } from '../config'

const INTERIORS = ['pa_center', 'pa_mart', 'pa_library', 'pa_bookshop', 'pa_cafe', 'pa_garage', 'pa_dorm', 'pa_house_a', 'pa_house_b',
  'pa_house_c', 'pa_house_d', 'gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_train', 'gym3_dev', 'gym3_test', 'gym3_stacks', 'gym3_leader']
{
  const l = location('palo_alto')
  if (l) {
    registerLocation({
      ...l, map: 'palo_alto', spawn: 'center_door', facing: 'down',
      zones: [...(l.zones ?? []), 'SAN FRANCISQUITO CREEK', 'THE ARBORETUM', 'THE QUAD'], maps: [...(l.maps ?? []), ...INTERIORS],
    })
  }
}
// No Palo Alto theme yet (AUDIO): the town borrows Hayes Valley's, the library the lab's.
registerMusicAlias('palo_alto', ['hayes_valley', 'menlo_park'])

export const PA_FLAGS = {
  bengio: 'pa_bengio_met',
  rivalBeaten: 'rival2_beaten',
  rivalLost: 'rival2_lost',
  theft: 'gym3_theft_done',
  boardSeen: 'pa_board_seen',
  badge: 'badge_embedding',
  embedDone: 'pa_embed_done',
  quest: 'pa_books_quest',
} as const

const YILONG = 'Yilong'
const RIVAL_EVOLVED: Record<string, string> = { gpt_5_5: 'gpt_5_5_thinking', glm: 'glm_plus', claude_fable: 'claude_sonnet' }
const BENGIO = 'Bengio'
const TESS = 'Engineer Tess'
const theft = (s: S) => s.flag(PA_FLAGS.theft)
const badge = (s: S) => s.hasBadge('embedding')

function rotate(s: S, key: string, pages: string[][], speaker?: string): Promise<void> {
  const k = `pa_r_${key}`
  const i = Number(s.getFlag(k) ?? 0)
  s.setFlag(k, i + 1)
  const p = pages[i % pages.length]
  return speaker ? line(s, speaker, ...p) : say(s, ...p)
}

// ============================================================================ the PROXY board (exterior2 scoreboard_blank at 23,23: the score is text)
let boardObjs: Array<{ destroy(): void }> = []
let boardHooked: Phaser.Scene | null = null
function drawBoard(s: S, pct: number, flash = false): void {
  for (const o of boardObjs) o.destroy()
  boardObjs = []
  const sc = s.game.scene.getScene('Overworld')
  if (boardHooked !== sc) {
    boardHooked = sc
    sc.events.on('update', () => { if (boardObjs.length && s.state.map !== 'palo_alto') { for (const o of boardObjs) o.destroy(); boardObjs = [] } })
    sc.events.once('shutdown', () => { boardObjs = []; boardHooked = null })
  }
  // the stamp's LED panel is px 4..59 x 11..28 (docs/ART_CATALOG_EXTERIOR2.md)
  const x = 23 * 16 + 4
  const y = 23 * 16 + 11
  const g = sc.add.graphics().setDepth(DEPTH.over + 2)
  if (flash) {
    g.fillStyle(0xfff4c0, 1)
    g.fillRect(x, y, 56, 18)
  }
  const label = new PxText(sc, 0, y + 1, 'HELD-OUT TEST', { font: FONT.mini, color: flash ? 0x283048 : 0x98a8c0, shadow: 'none' }).setDepth(DEPTH.over + 3)
  label.setPosition(x + 28 - Math.ceil(label.width / 2), y + 1)
  const t = new PxText(sc, 0, y + 7, `PROXY ${pct}%`, { font: FONT.dialog, color: flash ? 0x283048 : pct >= 100 ? 0xf8d838 : 0x98e088, shadow: 'none' }).setDepth(DEPTH.over + 3)
  t.setPosition(x + 28 - Math.ceil(t.width / 2), y + 6)
  boardObjs.push(g, label, t)
}

// ============================================================================ arrival
def('pa.early', (s) => drawBoard(s, s.flag(PA_FLAGS.boardSeen) ? 100 : 82))
def('pa.enter', async (s) => {
  s.setFlag('visited_palo_alto')
  watchCrates(s)
  await backfillOldSave(s)
  // the board reveal plays the first time you come out of the gym after the theft
  const p = s.pos('player')
  if (p && theft(s) && !s.flag(PA_FLAGS.boardSeen) && p.y >= 29 && p.y <= 31 && p.x >= 29 && p.x <= 33) await boardReveal(s)
})

// ============================================================================ signs and set dressing
def('pa.el_palo_alto', (s) => rotate(s, 'tree', [
  ['EL PALO ALTO\nThe tall tree the town is named after.', 'It has stood by this creek for about a thousand years.\fIt has never been on a leaderboard.'],
  ['A plaque: “Please do not hug the tree during finals week.”', 'Underneath, smaller: “It has been hugged enough.”'],
]))

const BOARD_BEFORE = ['THE UNIVERSITY’S HELD-OUT TEST\n(questions nobody has published)', 'PROXY 82%  -  STUDENT AVERAGE 74%\fA sticky note: “Proxy launches Friday!”']
const BOARD_AFTER = ['THE UNIVERSITY’S HELD-OUT TEST\n(questions nobody has published)', 'PROXY 100%\fThe number hasn’t moved since it got there.']
def('pa.leaderboard', (s) => say(s, ...(theft(s) ? BOARD_AFTER : BOARD_BEFORE)))

def('pa.bike_rack', (s) => rotate(s, 'rack', [
  ['A bike rack. Every bike on it is locked to every other bike.', 'Nobody has left since the start of term.'],
  ['A tag on the rack: BIKE CENSUS. RACK 47 OF 312.\fPopulation of Palo Alto: fewer than the bikes.'],
]))
def('pa.bike', (s) => say(s, 'A teal bicycle with a yellow basket.', 'There is a book in the basket: “Cycling for Optimisers”.\fChapter 1: “Downhill Is Free”.'))
def('pa.fountain', (s) => rotate(s, 'fountain', [
  ['Students throw tokens in the fountain for luck before finals.', 'Someone has thrown in an entire GPU.'],
  ['The bottom of the fountain is covered in tokens.', 'A sign: “Wishes are not evaluated. Please stop asking.”'],
]))
def('pa.food_truck', (s) => say(s, 'EMBEDDING TACOS\n“Every topping sits next to its friends.”', 'Cilantro is in its own cluster. Far away. By request.'))
def('pa.kiosk', (s) => rotate(s, 'kiosk', [
  ['Posters: STUDY GROUP. LOST CAT (NAME: GRADIENT). FREE PIZZA.', 'The free pizza poster has the most tear-off tabs. All gone.'],
  ['A poster: “Talk tonight: Do Words Have Neighbours?”', 'Someone has pencilled: “Mine do. They’re very loud.”'],
]))
def('pa.bench', (s) => say(s, 'A sandstone bench, warm from the sun.', 'Carved into it, very small: “I passed!! (I had seen the exam.)”'))
def('pa.gate_plaque', (s) => say(s, 'THE UNIVERSITY\nFounded on an orchard.', 'Still growing things.', 'A smaller plaque: “Please walk bikes through the arch.”\fNobody does.'))
def('pa.garage_plaque', (s) => rotate(s, 'garage', [
  ['A brass plaque on the garage:\nBIRTHPLACE OF A COMPANY.', 'Underneath, a sticky note: “and of four more this week”.'],
  ['A schedule is taped to the garage door:', 'MON-WED: FOUNDERS A.\nTHU-SAT: FOUNDERS B.', 'SUNDAY: EVERYBODY PIVOTS.'],
]))
def('pa.archive_crate', (s) => say(s, 'A crate stencilled UNIVERSITY ARCHIVE.\fIt fell off the same truck as the ones on the road.'))
def('pa.crates_hint', async (s) => {
  s.setFlag('pa_crates_seen')
  if (s.flag(PA_FLAGS.embedDone)) return
  await say(s, 'Archive crates block the road south.\fThey are far too heavy to push by hand.')
})

// ============================================================================ townsfolk
def('pa.greeter', (s) => rotate(s, 'greeter', badge(s)
  ? [['The Embedding Badge! The whole quad is talking.', 'Well. The whole quad is studying. But quietly impressed.']]
  : [['Welcome to Palo Alto! Bikes, books, and very serious squirrels.', 'The library is the clock tower. The gym is the blue dome.'],
      ['The creek is San Francisquito. Tall grass on both banks.\fGloVes nest there. They hold hands. Well. Quills.']]))

def('pa.naturalist', (s) => rotate(s, 'naturalist', [
  ['That redwood is El Palo Alto. A thousand years, one tree.', 'Explorers camped under it in 1769 and named the place after it.'],
  ['I watch the LLMMON on the creek banks.', 'Tanh and GloVe sit together in the reeds. Different species.\fSame habits. They always end up neighbours.'],
]))

def('pa.bike_kid', (s) => rotate(s, 'bikekid', [
  ['I’m counting the bikes. I’m at nine hundred.', 'Some of them I counted twice. They move when you blink.'],
  ['My big sister says a model is just numbers that were told what to do.', 'I said so is my bike. She said that’s different. Then she couldn’t say why.'],
]))

def('pa.tourist', (s) => rotate(s, 'tourist', [
  ['I came for the arches. Every one of them is an arch.', 'I have four hundred photos of the same arch. Different light.'],
  ['Is it true the gym leader here teaches that words have places?', 'I asked my phone where “Tuesday” lives. It said “next to Monday”. Correct!'],
]))

// the town's overfitting beat (STORY_BIBLE: "a student brags about a perfect score on a test he had already seen")
def('pa.bragger', (s) => rotate(s, 'bragger', [
  ['A hundred percent on my midterm. A HUNDRED.', 'Technically my roommate found last year’s paper. With the answers.\fTechnically it was the same paper.'],
  ['The final’s new questions, though. Different paper.', 'So I memorised last year’s again. Harder. With feeling.'],
  ['Got my final back. Forty-one percent.', 'The questions were about the same things!\fJust... asked differently. Rude.'],
]))

def('pa.board_fan', (s) => {
  if (theft(s)) {
    return rotate(s, 'fan2', [
      ['A HUNDRED PERCENT! On questions nobody has ever published!', 'Proxy didn’t even see them! It’s just that good!'],
      ['I refresh the board every minute. Still a hundred.', 'Do you think it’ll do a hundred and one? Is that allowed?'],
    ], 'Scorewell Fan')
  }
  return rotate(s, 'fan', [
    ['Proxy is at eighty-two on the university’s test! Eighty-two!', 'Scorewell says it’ll be higher by launch. Launch is Friday!'],
    ['The university keeps that test locked in the Embedding Gym.', 'Nobody outside has ever seen the questions.\fThat’s what makes it a real test, they say.'],
  ], 'Scorewell Fan')
})

def('pa.vendor', (s) => rotate(s, 'vendor', [
  ['Embedding Tacos! Every topping sits next to its friends.', 'Avocado by lime. Salsa by chips. Nobody by the cilantro.'],
  ['The professor from the dome orders the same taco every day.', 'Then he orders the one next to it on the menu. “For the neighbourhood.”'],
]))

def('pa.elder', (s) => rotate(s, 'elder', [
  ['This was all orchards once. Prunes and apricots.', 'Now it’s bicycles and opinions. I like both.'],
  ['My grandson trains LLMMON. He says they learn where words live.', 'I told him I know where words live. In the dictionary.\fAlphabetically. He laughed for an hour.'],
]))

def('pa.worker', (s) => {
  if (s.flag(PA_FLAGS.embedDone)) return rotate(s, 'worker2', [['You slid those crates right to their friends. Never seen anything like it.', 'Road south is open. Route 237 to Mountain View.']])
  return rotate(s, 'worker', badge(s)
    ? [['The badge from the dome? Then those crates might listen to you.', 'Walk up to one and try. Like attracts like, they say.']]
    : [['The archive truck took that corner too fast.\fFour crates of old theses, right across the road.', 'Too heavy to push. Somebody with the gym’s badge might shift them.'],
        ['Crates of the same kind are meant to go together.\fThat’s how the archive shelves them. By what’s inside.']])
})

def('pa.runner', (s) => rotate(s, 'runner', [
  ['Morning run round the quad! Twelve laps.', 'Same route every day. I could do it with my eyes shut.\fI tried. I ran into an arch.'],
  ['My watch says I’m faster than 98% of people.', 'Of people who own this watch. Who run here. Before breakfast.'],
]))

// ============================================================================ town trainers
async function townTrainer(s: S, id: string, name: string, pre: string[], post: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return line(s, name, ...post)
  if (s.self) s.face('self', 'player')
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id)
  if (r.outcome === 'win') await line(s, name, ...post)
}
def('pa.sasha', (s) => townTrainer(s, 'palo_alto_1', 'Grad Student Sasha',
  ['Fifth year of my PhD! I battle to procrastinate.', 'My thesis is due at midnight. So is everybody’s. Battle!'],
  ['My advisor says my results “generalise beautifully”.', 'To the training set. He was very clear about that part.']))
def('pa.remy', (s) => townTrainer(s, 'palo_alto_2', 'Cyclist Remy',
  ['Bike lane rules: keep right, ring your bell, battle at the lights.'],
  ['There are more bikes than people here.', 'Most of them are mine. Somehow.']))

// ============================================================================ the gym door
def('pa.gym_note', (s) => line(s, 'Gym Guide',
  'The Embedding Gym is closed this morning, sorry!',
  'Professor Bengio is at the library, returning a stack of books.\fThe clock tower, across the road. He’ll open up when he’s back.'))
def('pa.gym_closed', async (s) => {
  if (s.flag(PA_FLAGS.bengio)) return
  s.face('pa_gym_note', 'player')
  await s.run('pa.gym_note')
  await s.move('player', 'down')
})

// ============================================================================ Model Center, Token Mart
def('pa.nurse', async (s) => {
  const N = 'Nurse'
  await line(s, N, 'Welcome to the Palo Alto Model Center!\fWe restore tired LLMMON before their finals.')
  if (!s.state.party.length) return line(s, N, 'Oh, you don’t have any LLMMON yet!')
  if (!(await s.yesNo('Shall we restore your LLMMON?', { speaker: N }))) return line(s, N, 'Good luck with your studies!')
  await line(s, N, 'Okay! Just a moment.')
  s.face('self', 'up')
  await s.healParty()
  s.face('self', 'down')
  s.setHealPoint('pa_center', 'counter')
  await line(s, N, 'All done! Your LLMMON are fully restored.')
  if (!s.flag('pa_nurse_talk')) {
    s.setFlag('pa_nurse_talk')
    await line(s, N, 'We get a lot of exhausted LLMMON in exam week.',
      'The ones that crammed are the worst. They know every old question,\fand they look so lost at the new ones.')
  }
})
def('pa.center_student', (s) => rotate(s, 'cstudent', [
  ['My Phi mini has been studying all night. Look at it. Wrecked.', 'It read the textbook twice. The textbook is about napping.'],
  ['Exam week. Everyone’s LLMMON are in here.', 'Mine got 100% on the practice quiz. I’m worried, actually.\fThe practice quiz is the same every year.'],
]))
def('pa.center_prof', (s) => rotate(s, 'cprof', [
  ['I taught statistics here for forty years.', 'First lesson, every year: never mark your own homework.\fSecond lesson: no, not even a little bit.'],
  ['Bengio at the dome? Lovely man. Talks about words as if they had addresses.', 'Turns out they do. Who knew? Well. He did.'],
]))
def('pa.center_bench', (s) => say(s, 'A padded bench. A leaflet: “EXAM WEEK: REST IS PART OF TRAINING.”'))

def('pa.clerk', async (s) => {
  // Stage 3 stock: the Menlo range plus Lab Pins, Firewall Meshes and a Heat Sink for the long fights ahead
  await s.shop(['prompt_orb', 'great_orb', 'patch', 'big_patch', 'max_patch', 'debugger', 'firewall',
    'cache_berry', 'debug_berry', 'clarity_berry', 'lab_pin', 'firewall_mesh', 'heat_sink'],
  'Welcome to the Token Mart!\nStudent discount if you’re studying.')
})
def('pa.mart_shopper', (s) => rotate(s, 'mshopper', [
  ['A Heat Sink! Restores a little HP every single turn.', 'My Tanh needs it. It gets very heated near the edges.'],
  ['Lab Pins make moves of a LLMMON’s own lab hit harder.', 'Classic-type moves don’t count. I learned that the expensive way.'],
]))
def('pa.mart_shelf', (s) => say(s, 'Great Orbs, Max Patches, berries and held items.', 'A card: “Heat Sink: keeps cool under pressure. Unlike us.”'))
def('pa.mart_aisle', (s) => say(s, 'Snack aisle: “Study Fuel”, “Study Fuel Extra”, “Study Fuel: The Final”.'))

// ============================================================================ the library
def('pa.library_enter', async (s) => {
  if (!s.flag(PA_FLAGS.bengio)) await libraryScene(s)
})

async function libraryScene(s: S): Promise<void> {
  await s.move('player', 'up 3')
  s.face('player', 'up')
  await s.emote('pl_bengio', 'note')
  s.face('pl_bengio', 'player')
  await line(s, BENGIO,
    'Oh, hello! A visitor. You must be {player}.\fAndrej wrote to say you might come through.',
    'Forgive the mess. I borrowed far too many books.\fI’m Bengio. I look after the Embedding Gym, the blue dome.')
  await s.move('pl_bengio', 'down 5')
  s.face('pl_bengio', 'left')
  s.face('player', 'right')
  await line(s, BENGIO,
    'Have you noticed how this library is shelved?\fNot A to Z. By meaning.',
    'Rain sits by rivers. Soup sits by jam.\fFind one book you like, and its neighbours are probably good too.',
    'Hold that thought. Over in my gym, every word gets a place like that.')
  await line(s, BENGIO, 'I should go and open up. Come and see me when you’re ready.')
  // Yilong, of course
  s.sfx('door')
  s.spawn({ id: 'yl_lib', sprite: 'yilong', x: 9, y: 12, facing: 'up' })
  await s.emote('yl_lib', 'exclaim')
  await s.move('yl_lib', 'right, up 3', { speed: 'run' })
  s.face('yl_lib', 'left')
  s.face('player', 'right')
  await line(s, YILONG, '{player}! And PROFESSOR BENGIO! In the same library!',
    'I’ve read every book in here. Well. Their back covers.')
  await line(s, BENGIO, 'Two challengers. Then the gym will have a queue.', 'Whoever wins between you can go first. I’ll wait upstairs.')
  await s.emote('yl_lib', 'note')
  await s.move('pl_bengio', 'down 4, left 2')
  s.sfx('door')
  s.despawn('pl_bengio')
  s.setFlag(PA_FLAGS.bengio)
  s.face('yl_lib', 'player')
  await rivalBattle(s, 'yl_lib', false)
}

/** Rival battle 2. `rematch`: at the gym door after losing in the library. */
async function rivalBattle(s: S, npc: string, rematch: boolean): Promise<void> {
  const mine = String(s.getFlag('starter') ?? 'glm')
  const id = `rival_yilong2_${RIVAL_STARTER_FOR[mine] ? mine : 'glm'}`
  s.playMusic('rival_encounter')
  if (!rematch) {
    await line(s, YILONG,
      'Library rules: no shouting, no running, no battles.\fI checked. There’s nothing about battles. Let’s go.',
      `Grok read your whole battle history last night.\fAnd my ${s.speciesName(RIVAL_STARTER_FOR[mine] ?? 'claude_fable')} evolved. Into ${s.speciesName(RIVAL_EVOLVED[RIVAL_STARTER_FOR[mine] ?? 'claude_fable'])}.`,
      'The posts are already written. “Rival 2: Yilong wins in four turns.”\fI just have to press send.')
  } else {
    await line(s, YILONG,
      'Bengio beat me in four turns. FOUR. And then he gave me a reading list.',
      'So: rematch. Winner goes in first. Same stakes. Bigger stakes. Same stakes.')
  }
  const { r, read } = await readBattle(s, id, { music: 'battle_rival', background: 'library' })
  if (r.outcome !== 'win') {
    // the engine has already whited out; he goes to the gym first and waits at its door
    s.setFlag(PA_FLAGS.rivalLost)
    s.despawn(npc)
    return
  }
  s.setFlag(PA_FLAGS.rivalBeaten)
  s.resumeMapMusic()
  await line(s, YILONG, ...reaction(read, {
    flawless: ['Not ONE scratch? I need to delete four posts.', 'And the draft of a fifth. It was about your hair.'],
    fainted: ['I knocked one of yours out! I’m counting that as a partial win.', 'Partial wins are wins. I read that in a book. Here. Today.'],
    switched: ['You switched right when Grok wound up. Rude. Smart. Rude.', 'Grok says it saw that coming. Grok sees everything coming. Afterwards.'],
    usedItem: ['You patched up mid-fight! I’m adding that to my strategy doc.', 'My strategy doc is one line long. It says “be faster”.'],
    plain: ['Okay. Okay! You won. In a library. Quietly. Respect.', 'Grok says it was holding back. It was not holding back.'],
  }))
  if (!s.flag('yilong2_gift')) {
    s.setFlag('yilong2_gift')
    await line(s, YILONG, 'Here. Three Great Orbs. I bought them for me.\fI don’t need them. I’m too fast to miss.')
    await s.giveItem('great_orb', 3)
  }
  await line(s, YILONG, 'Go on, you’re first in the queue.\fI’ll be on the quad, posting about how close it was.')
  s.playMusic('palo_alto')
  if (s.world.hasActor(npc)) {
    await s.move(npc, s.mapId === 'pa_library' ? 'down 3, left' : 'right, down 2', { speed: 'run' })
    if (s.mapId === 'pa_library') s.sfx('door')
    s.despawn(npc)
  }
  s.resumeMapMusic()
}

def('pa.library_bengio', (s) => line(s, BENGIO, 'Hello again! Have you looked at how the shelves are arranged?'))
def('pa.library_yilong', async (s) => {
  if (s.flag(PA_FLAGS.rivalBeaten)) return
  s.face('self', 'player')
  await rivalBattle(s, 'pl_yilong', false)
})
// after a loss, Yilong waits at the gym door: the rematch decides who goes in first
def('pa.yilong_rematch', async (s) => {
  if (s.flag(PA_FLAGS.rivalBeaten)) return
  s.face('self', 'player')
  await rivalBattle(s, 'pa_yilong_door', true)
})
def('pa.yilong_block', async (s) => {
  if (s.flag(PA_FLAGS.rivalBeaten) || !s.flag(PA_FLAGS.rivalLost)) return
  s.face('pa_yilong_door', 'player')
  await s.emote('pa_yilong_door', 'exclaim')
  await s.run('pa.yilong_rematch')
  if (!s.flag(PA_FLAGS.rivalBeaten)) return
  // the door is the player's again
})

// ---- the overdue books (side quest): shelve each one where its neighbours are
interface Book { id: string; title: string; shelf: 'west' | 'middle' | 'east'; where: string }
const BOOKS: Book[] = [
  { id: 'river', title: 'Rivers of the Peninsula', shelf: 'west', where: 'Blue Bit Coffee' },
  { id: 'bread', title: 'Sourdough for Founders', shelf: 'middle', where: 'the garage' },
  { id: 'geese', title: 'A Field Guide to Gulls', shelf: 'east', where: 'the dorm' },
]
// The shelves have no labels: the spines are in their neighbourhood's colours (shelf_water/food/birds stamps, A-7).
const SHELF: Record<Book['shelf'], { name: string; look: string; books: string }> = {
  west: { name: 'the west shelves', look: 'Blue spines, and a little drop painted on the end plate.', books: 'TIDES. RAIN. PUDDLES.\nUNDER THE BRIDGE. FLOOD STORIES.' },
  middle: { name: 'the middle shelves', look: 'Red, orange and yellow spines. An apple on the end plate.', books: 'SOUP. JAM. CHEESE.\nTHE JOY OF TOAST. NOODLES AT NIGHT.' },
  east: { name: 'the east shelves', look: 'Green spines, and a bird on the end plate.', books: 'OWLS. HERONS.\nPIGEONS OF THE WORLD. NESTS.' },
}
const bookState = (s: S, b: Book) => Number(s.getFlag(`pa_book_${b.id}`) ?? 0) // 0 out there, 1 carried, 2 shelved
const carried = (s: S) => BOOKS.filter((b) => bookState(s, b) === 1)
const shelved = (s: S) => BOOKS.filter((b) => bookState(s, b) === 2).length

def('pa.librarian', async (s) => {
  const L = 'Librarian'
  if (s.flag('pa_books_done')) {
    return rotate(s, 'librarian', [
      ['Every book back where its neighbours are. Bliss.'],
      ['People ask why we don’t use the alphabet.', 'The alphabet puts “Bread” next to “Bridges”.\fWho wants that? Nobody wants that.'],
    ], L)
  }
  if (!s.flag(PA_FLAGS.quest)) {
    s.setFlag(PA_FLAGS.quest)
    await line(s, L, 'Shh. Welcome. We shelve by meaning here, not by letter.',
      'Three books are overdue, and I can’t leave the desk.\fOne’s at Blue Bit Coffee, one’s in the garage, one’s at the dorm.',
      'Bring them back and put each one where it belongs.\fThe shelves have no labels. Look at the neighbours.')
    return
  }
  const left = BOOKS.filter((b) => bookState(s, b) < 2)
  if (left.length === 0) {
    s.setFlag('pa_books_done')
    await line(s, L, 'All three, shelved, and every one in the right neighbourhood.',
      'You read the shelves the way the books want to be read. Thank you.',
      'A graduate left this in the returns box years ago: her thesis report.\fShe said: give it to someone who finds things by their neighbours.')
    await s.giveItem('eval_report', 1)
    await line(s, L, 'Let an LLMMON hold it. It learns more from every battle.\fShe always said the report was where she learned the most.')
    return
  }
  await line(s, L, 'Still out: ' + left.map((b) => b.title).join(', ') + '.',
    'Remember: no labels. A book belongs with the books it’s like.')
})

async function shelf(s: S, where: Book['shelf']): Promise<void> {
  const sh = SHELF[where]
  await say(s, sh.look, sh.books)
  const c = carried(s)
  if (!c.length) {
    if (!s.flag(PA_FLAGS.quest)) await say(s, 'No labels anywhere. Just books, sitting with their friends.')
    return
  }
  const i = await s.choice('Shelve a book here?', [...c.map((b) => b.title.toUpperCase().slice(0, 22)), 'NOT HERE'], { cancelIndex: c.length })
  if (i < 0 || i >= c.length) return
  const b = c[i]
  if (b.shelf !== where) {
    s.sfx('bump')
    await say(s, `You slide “${b.title}” in between them.`, 'It sticks out like a cookbook in a toolbox.\fYou take it back out. Its neighbours are somewhere else.')
    s.setFlag('pa_books_wrong', Number(s.getFlag('pa_books_wrong') ?? 0) + 1)
    return
  }
  s.setFlag(`pa_book_${b.id}`, 2)
  s.sfx('stat_up')
  await say(s, `“${b.title}” slides in as if it had always been there.`, `${shelved(s)} of ${BOOKS.length} overdue books shelved.`)
}
def('pa.shelf_west', (s) => shelf(s, 'west'))
def('pa.shelf_middle', (s) => shelf(s, 'middle'))
def('pa.shelf_east', (s) => shelf(s, 'east'))

async function findBook(s: S, id: string, found: string[], plain: string[]): Promise<void> {
  const b = BOOKS.find((x) => x.id === id)!
  if (bookState(s, b) === 0 && s.flag(PA_FLAGS.quest)) {
    await say(s, ...found)
    s.setFlag(`pa_book_${b.id}`, 1)
    s.sfx('item_get')
    await s.say(`{player} took “${b.title}”.\fIt’s overdue. Very overdue.`)
    return
  }
  await say(s, ...plain)
}

def('pa.library_student', (s) => rotate(s, 'lstudent', [
  ['I looked for a cookbook under C. Found it next to the chemistry.', 'Then I realised: same thing, really. Heat, stirring, mistakes.'],
  ['This library has a book about where words live.', 'It’s shelved next to an atlas. Of course it is.'],
]))
def('pa.card_catalogue', (s) => say(s, 'The card catalogue. Each card has no number, just a list:', '“Near: rain, rivers, puddles.” “Near: owls, nests.”\fThe whole library is described by its neighbours.'))
def('pa.globe', (s) => say(s, 'A globe. Someone has stuck tiny paper labels on it:', '“cat” next to “kitten”. “king” next to “queen”.\f“rain” right next to “umbrella”, of course.'))
def('pa.reading_table', (s) => say(s, 'A reading table with green lamps.', 'Carved in the wood: “You shall know a word by the company it keeps.”\f(Firth, 1957.)'))

// ============================================================================ the bookshop (move tutor)
def('pa.tutor', async (s) => {
  const T = 'Prof. Lin (retired)'
  if (!s.flag('pa_tutor_met')) {
    s.setFlag('pa_tutor_met')
    await line(s, T, 'I used to teach linguistics. Now I sell the books I assigned.', 'And I teach LLMMON where words live. For a fee. The rent is high.')
  }
  const r = await s.moveTutor('tutor_palo_alto', { speaker: T })
  if (r.move) await line(s, T, 'There. Use it on things that sit near your own kind.')
})
def('pa.bookshop_owner', (s) => rotate(s, 'owner', [
  ['Best-seller this week: “Attention Is All You Need”.', 'People buy it for the title. Nobody reads past page three.\fPage three is where it gets good.'],
  ['We arrange the shop by mood. Sad books by the window.', 'Happy books by the till. People buy more when they’re happy.\fThat part is not science. That part is retail.'],
]))
def('pa.bookshop_shelf', (s) => say(s, 'Second-hand textbooks. Every margin is full of someone else’s notes.', 'One note just says: “WILL THIS BE ON THE TEST?”\fAnother, in red: “Everything is on the test.”'))
def('pa.bookshop_bestsellers', (s) => say(s, 'STAFF PICKS:\n“The Hidden Layer” (a thriller).', '“Train, Dev, Test” (a romance in three parts).\f“Overfit” (a cautionary tale).'))
def('pa.bookshop_table', (s) => say(s, 'A table of postcards: the clock tower, the arches, the redwood.', 'And one of a leaderboard. It’s been marked down twice.'))

// ============================================================================ Blue Bit Coffee
def('pa.barista', async (s) => {
  const B = 'Barista'
  if (!s.flag('pa_coffee')) {
    await line(s, B, 'Welcome to Blue Bit! One pour-over takes exactly one epoch.', 'Nobody knows how long an epoch is. It’s worth it.')
    if (s.state.party.length) {
      s.setFlag('pa_coffee')
      await line(s, B, 'First cup’s on us. Your team too.')
      await s.healParty()
      await line(s, B, 'There. Fully caffeinated. Sustainably sourced. Gently judged.')
    }
    return
  }
  return rotate(s, 'barista', [
    ['Single origin. Single estate. Single bean, actually. We’re very selective.'],
    ['A VC tried to buy the shop. I said no.', 'He said, “Everything has a price.” Then he paid for a cortado.\fFull price. No discount. Character building.'],
  ], B)
})
def('pa.cafe_vc', (s) => rotate(s, 'cvc', [
  ['I’m pre-seed. Pre-idea. Pre-founder, really.', 'I fund the coffee and wait for a company to form around it.'],
  ['Scorewell Labs? I’d invest in a heartbeat. First on every chart.', 'Do I know what the charts measure? Do YOU know what the charts measure?\fExactly. Nobody does. Very bullish.'],
]))
def('pa.cafe_founder', (s) => rotate(s, 'cfounder', [
  ['My startup does embeddings for socks.', 'Every sock gets a place in space. Pairs end up next to each other.\fWe solved laundry. Investors are “circling”.'],
  ['We pivoted. Embeddings for gloves now.', 'Turns out left and right gloves are NOT neighbours.\fThe whole field is in shock.'],
]))
def('pa.cafe_machine', (s) => say(s, 'An espresso machine with a display: “EPOCH 3 OF 1”.', 'Nobody asks.'))
def('pa.cafe_menu', (s) => say(s, 'MENU: Pour-over (1 epoch). Cold brew (several epochs).', 'Decaf (we will not be taking questions).'))
def('pa.cafe_table_a', (s) => findBook(s, 'river',
  ['A cup ring on the table. Under the saucer: a library book.', '“Rivers of the Peninsula”. Due back three weeks ago.'],
  ['A table by the window. Someone has left a thank-you note to the barista.', 'It is longer than most theses.']))
def('pa.cafe_table_b', (s) => say(s, 'A laptop, open, unattended. A pitch deck on slide 41 of 40.'))

// ============================================================================ the garage
def('pa.garage_a', (s) => rotate(s, 'garage_a', [
  ['This is THE garage. A company started here once. A big one.', 'We rent it by the week now. For luck. And because we live here.'],
  ['We’re building an AI that writes pitch decks for AIs.', 'It pitched itself to us. We invested. Our own money.\fNow it won’t return our calls.'],
], 'Founder Ana'))
def('pa.garage_b', (s) => rotate(s, 'garage_b', [
  ['We disagree about everything. That’s how you know it’s a real startup.', 'Ana wants to scale. I want to sleep.'],
  ['The landlord says the last people in here invented an oscillator.', 'We invented a group chat. Eleven people. Nine are bots.'],
], 'Founder Kofi'))
def('pa.garage_shelf', (s) => say(s, 'Old electronics, dusty and labelled with care.', 'A tag: “Audio oscillator, 1939? Do NOT sell on the internet.”'))
def('pa.garage_whiteboard', (s) => say(s, 'A whiteboard. STEP 1: garage.\nSTEP 2: ???. STEP 3: billions.', 'Under step 2, very small: “sourdough?”'))
def('pa.garage_rack', (s) => say(s, 'Two servers, a fan, and a lot of hope.\fThe fan is doing most of the work.'))
def('pa.garage_table', (s) => findBook(s, 'bread',
  ['A workbench. Propping up one wobbly leg: a library book.', '“Sourdough for Founders”. Due back last month.'],
  ['A workbench covered in sticky notes. Every note says “ship it”.', 'One says “ship it (sourdough)”.']))

// ============================================================================ the dorm (the gift LLMMON)
def('pa.mina', async (s) => {
  const M = 'Mina'
  if (s.flag('pa_haiku_given')) {
    return rotate(s, 'mina', [
      ['How’s Claude Haiku? It writes little poems when it’s happy.', 'Five, seven, five. It never miscounts. It checks.'],
      ['I graduate on Saturday! Then I start a job measuring things.', 'Honestly. Carefully. I’m going to check my test set is locked.'],
    ], M)
  }
  await line(s, M, 'Hi! Sorry about the boxes. I graduate this week.',
    'My Claude Haiku can’t come to my new job. No pets in the lab.\fIt’s been reading poetry all year. It wants to see the world.')
  if (!(await s.yesNo('Would you take Claude Haiku with you?', { speaker: M }))) {
    await line(s, M, 'That’s fair. Think about it. It’ll be here, counting syllables.')
    return
  }
  const full = s.state.party.length >= 6
  s.setFlag('pa_haiku_given')
  await s.giveMon('claude_haiku', 18)
  if (full) await say(s, 'Your party is full: Claude Haiku went to your Model Storage box.')
  await line(s, M, 'Thank you. It likes short sentences and long walks.',
    'It will evolve when it’s ready. Haikus grow into sonnets, you know.')
})
def('pa.roommate', (s) => rotate(s, 'roommate', [
  ['I keep my laundry in the hidden layer.', 'It’s the chair. The chair is the hidden layer.\fNobody sees what goes on in there.'],
  ['My study plan: memorise last year’s exam.', 'Mina says that’s overfitting. I say it’s efficient.\fWe’ll find out at the final.'],
]))
def('pa.dorm_pc', (s) => say(s, 'A laptop. Forty-seven tabs, all titled “final_FINAL_v3”.'))
def('pa.dorm_shelf', (s) => say(s, 'Textbooks, a rice cooker, and a framed photo of a heron.', 'The heron looks proud of itself.'))
def('pa.dorm_boxes', (s) => findBook(s, 'geese',
  ['Packing boxes. In the top one, under a scarf: a library book.', '“A Field Guide to Gulls”. Overdue since spring.'],
  ['Packing boxes, labelled MINA: BOOKS, MINA: MORE BOOKS, MINA: SORRY.']))

// ============================================================================ houses
def('pa.retired_prof', (s) => rotate(s, 'rprof', [
  ['I marked exams for thirty years. Do you know the saddest answer?', 'A perfect copy of the textbook, to a question\fthe textbook never asked.'],
  ['Every year I wrote a brand-new final, locked in a drawer.', 'If a student saw it early, it stopped being a test.\fIt became a memory test. Different thing entirely.'],
]))
def('pa.house_a_kid', (s) => rotate(s, 'hakid', [
  ['Grandpa says a test you’ve seen is just a list of answers.', 'I asked to see my spelling test. He said that’s exactly what he means.'],
  ['I put my toys in groups. All the round ones go together.', 'The ball, the orange, and the cat. The cat disagrees.'],
]))
def('pa.house_b_dad', (s) => rotate(s, 'hbdad', [
  ['We moved here for the schools. Now my son is in a study group.', 'He’s seven. The group is about naptime.'],
  ['Our neighbour works at Scorewell Labs. Very nice. Always running.', 'He says Proxy launches soon. He’s been saying that since March.'],
]))
def('pa.house_b_kid', (s) => rotate(s, 'hbkid', [
  ['I can say the alphabet backwards. Z, Y, X... wait.', 'I can say it backwards if you give me the forwards one first.'],
  ['My teacher says similar words are neighbours.', 'So “homework” lives next to “nap”. Right? RIGHT?'],
]))
def('pa.house_c_vc', (s) => rotate(s, 'hcvc', [
  ['Venture capital. I find companies before they find themselves.', 'This week I funded a dog. Very coachable.'],
  ['Everybody asks for my best investment.', 'It’s this house. I bought it in 1998.\fEverything since has been for fun.'],
]))
def('pa.house_c_teen', (s) => rotate(s, 'hcteen', [
  ['Dad wants me to start a company. I’m fifteen.', 'He says that’s late.'],
  ['I trained a model to finish my homework.', 'It got everything right on the examples I gave it.\fThen it got everything wrong on the homework. Classic.'],
]))
def('pa.house_d_gran', (s) => rotate(s, 'hdgran', [
  ['I’ve lived on this street sixty years. I know every neighbour.', 'Tell me who lives next to someone, and I’ll tell you who they are.\fWorks for words too, my grandson says.'],
  ['The archive crates on the road? Heavy as sin.', 'The professor from the dome could shift them. He has a knack.\fSays things just want to be with their own kind.'],
]))
for (const k of ['ha', 'hb', 'hc', 'hd']) houseDressing(k)
function houseDressing(k: string): void {
  def(`pa.${k}_shelf`, (s) => say(s, k === 'hc' ? 'Bookshelf: annual letters, each one titled “A Challenging Year (For Others)”.' : 'A bookshelf, sorted by meaning:\ncookbooks next to gardening books.', 'Of course they are.'))
  def(`pa.${k}_tv`, (s) => say(s, k === 'hb' ? 'Cartoons. A dog is teaching a cat the alphabet. By meaning.' : 'The news: “PROXY TOPS ANOTHER CHART.”', 'The anchor looks tired.'))
  def(`pa.${k}_table`, (s) => say(s, 'A kitchen table. Somebody’s flashcards: one side “king”, the other side “queen”.'))
}

// ============================================================================ after the theft
def('pa.tess', (s) => rotate(s, 'tess', [
  ['(Oh. {player}. Hi. Norm sent me down for the launch photos.)', '(A hundred percent. On a test it’s never seen.)\fI wish I knew which part of that sentence to believe.'],
  ['I wrote tests at Scorewell for two years.', 'A test only tells you something while it’s still a secret.\f(I didn’t write that one. It’s just true.)'],
  ['Don’t tell Norm I said this. He believes in it. So do I. Mostly.', 'I just can’t check it any more. Nobody can.'],
], TESS))

/** The board flips to 100% in front of a crowd (once). With Bengio beside you after the badge. */
async function boardReveal(s: S): Promise<void> {
  s.setFlag(PA_FLAGS.boardSeen)
  const withBengio = s.world.hasActor('pa_bengio_out')
  s.playMusic('proxy_theme', 600)
  await s.cameraPan(-6, -4, 700)
  await s.emote('pa_board_fan', 'exclaim')
  await line(s, 'Scorewell Fan', 'LOOK! LOOK AT THE BOARD!')
  s.sfx('stat_up')
  await s.flash(0xfff4c0, 200)
  for (const pct of [82, 91, 100]) {
    drawBoard(s, pct, true)
    s.sfx('counter_tick')
    await s.wait(180)
    drawBoard(s, pct)
    await s.wait(220)
  }
  await say(s, 'THE UNIVERSITY’S HELD-OUT TEST\nPROXY  82% ▶ 91% ▶ 100%')
  await line(s, 'Scorewell Fan', 'A HUNDRED! On questions nobody has ever seen!', 'It didn’t even study! It’s just THAT good!')
  await s.emote('pa_tess', 'dots')
  await line(s, TESS, '(...)')
  if (withBengio) {
    s.face('pa_bengio_out', 'up')
    await line(s, BENGIO, '...', 'A score only means something about questions it hasn’t seen.\fWe don’t have any of those left, for this one.')
  }
  await s.cameraReset(600)
  s.resumeMapMusic()
  if (await s.unlockPage('safety_exam')) await s.wait(1200)
}
def('pa.board_reveal', async (s) => {
  if (s.flag(PA_FLAGS.boardSeen) || !theft(s)) return
  await boardReveal(s)
})

// ============================================================================ EMBED, at the archive crates
// The badge scene (gym3.ts) brings Bengio out of the gym; he walks you to the crates on the south road.
export async function embedLesson(s: S): Promise<void> {
  s.spawn({ id: 'pa_bengio_out', sprite: 'leader_bengio', x: 30, y: 31, facing: 'up', script: 'pa.bengio_out' })
  s.face('player', 'down')
  if (!s.flag(PA_FLAGS.boardSeen)) await boardReveal(s)
  await line(s, BENGIO, 'Now, something cheerful. The road south is blocked,\fand I believe your new badge can help.', 'Come with me.')
  await Promise.all([s.move('pa_bengio_out', 'left 9, down 21'), s.move('player', 'left 12, down 23')])
  s.face('pa_bengio_out', 'left')
  s.face('player', 'down')
  await line(s, BENGIO, 'Archive crates. Too heavy to push.',
    'But a crate knows its own kind. With EMBED, it slides along\funtil it sits beside the nearest one like it.',
    'Face the crate and press A. Watch where it wants to go.')
  s.setFlag('pa_embed_lesson')
}

def('pa.bengio_out', async (s) => {
  if (s.flag(PA_FLAGS.embedDone)) {
    return rotate(s, 'bengio_out', [
      ['Everything finds its neighbours, if you let it.', 'Mountain View is south. Ioffe will keep you on your toes.'],
      ['Write down what you saw today, {player}. The board, the empty shelves.', 'Some things are easier to remember than to explain.'],
    ], BENGIO)
  }
  await line(s, BENGIO, 'Face a crate and press A. EMBED will do the rest.')
})

// a crate reaches its kin: the lesson's follow-up (subscribed on every entry to the town)
let crateOff: (() => void) | null = null
function watchCrates(s: S): void {
  crateOff?.()
  const scene = s.game.scene.getScene('Overworld') as unknown as { run(id: string): Promise<void> }
  crateOff = s.puzzle.on((e) => {
    if (e.type === 'block' && /^crate_/.test(String(e.id))) void scene.run('pa.crate_moved')
  })
}
def('pa.crate_moved', async (s) => {
  const both = (['crate_w', 'crate_e'] as const).every((id) => {
    const st = (s.state.mapState?.palo_alto as { blocks?: Record<string, { x: number }> } | undefined)?.blocks?.[id]
    return st && st.x !== (id === 'crate_w' ? 19 : 20)
  })
  if (!both || s.flag(PA_FLAGS.embedDone)) return
  s.setFlag(PA_FLAGS.embedDone)
  if (s.world.hasActor('pa_bengio_out')) {
    await s.emote('pa_bengio_out', 'note')
    await line(s, BENGIO, 'There. Like went to like, and the road is clear.',
      'That’s all an embedding is, really. Everything given a place,\fso that similar things end up side by side.',
      `Mountain View is down Route 237. Ioffe keeps a tower there.\fGood luck, {player}. And ${starterName(s)}.`)
    await walkTo(s, 'pa_bengio_out', 21, 47, true)
    s.despawn('pa_bengio_out')
  }
})

export { boardReveal }

// map script ids of the houses' dressing (registered by houseDressing above; listed here for the validator):
// def('pa.ha_shelf') def('pa.ha_tv') def('pa.ha_table') def('pa.hb_shelf') def('pa.hb_tv') def('pa.hb_table')
// def('pa.hc_shelf') def('pa.hc_tv') def('pa.hc_table') def('pa.hd_shelf') def('pa.hd_tv') def('pa.hd_table')
