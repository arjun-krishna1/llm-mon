// Interior furniture, townsfolk indoors, Model Center heal, Token Mart shop.

import { F, def, line, say, text } from './util'
import { eggLine } from './eggs'
import { PAGE } from './notebookPages'
import { postgameHook, pgOr } from './postgameHook'

// ============================================================================ home
text('home.tv', 'The weather report is on.', '“Sunny all week, with a ten percent chance of hallucinations.”')
text('home.console', 'Your old game console! The save file is from three houses ago.')
def('home.fridge', (s) => eggLine(s, 'fridge', [
  ['Nearly empty. A note from Mom on the door says: GROCERIES (after unpacking).'],
  ['Inside: three cartons of oat milk. No other milk. No other anything.', 'Welcome to the neighbourhood.'],
]))
def('home.kitchen', (s) => eggLine(s, 'kitchen', [
  ['The kettle’s already on. Mom has her priorities straight.'],
  ['A jar of sourdough starter, labelled ADAM.', 'Mom feeds it every morning. Its learning rate is very slow but steady.'],
]))
text('home.boxes', 'Moving boxes, labelled MISC, MISC 2 and DEFINITELY NOT MISC.')
text('home.table', 'A bowl of shiny apples. Welcome-home snacks!')
def('home.pc', async (s) => {
  if (await postgameHook(s, 'pg.pc')) return // CONTENT-S7A: the post-game checklist
  s.sfx('pc_on')
  await say(s, 'Your trusty PC! It\u2019s restoring 47 browser tabs from the old house...', '...This could take a while. Maybe later.')
  s.sfx('pc_off')
})
text('home.bed', 'Your bed! It already feels like home.\n...Because it’s the same bed.')
text('home.bookshelf', 'Your comic collection. Issue #1:\n“The Adventures of Captain Backprop”.')
def('home.boxes_2f', async (s) => {
  if (!s.flag('found_box_patch')) {
    await s.say('Boxes full of your stuff. Wait, what\u2019s this on top?')
    s.setFlag('found_box_patch')
    await s.giveItem('patch', 1, { verb: 'found' })
    await s.say('Mom must have packed it. She packs a first-aid kit for everything.')
    return
  }
  await s.say('Boxes full of your stuff. Unpacking is a problem for future {player}.')
})
text('home.bin', 'Empty. The movers were very thorough.')

// ============================================================================ neighbour
def('neighbor.mom', async (s) => {
  const R = 'Rosa'
  if (!s.flag('met_rosa')) {
    await line(s, R,
      'Oh! You must be the new neighbours! I\u2019m Rosa, Dana\u2019s mom. I label data from home.',
      'Today it\u2019s \u201ccat or croissant\u201d. You\u2019d be amazed how hard it gets after lunch.',
      'If you ever need anything, just knock!')
    s.setFlag('met_rosa')
    return
  }
  if (s.flag('rival_beaten')) {
    await line(s, R, 'Dana says you beat that fast-talking Yilong boy on Route 101.\fShe\u2019s been re-reading the type chart all evening.')
  } else if (s.flag(F.rescueDone)) {
    await line(s, R, 'Dana wants a LLMMON of her own now.\fMilo hasn\u2019t stopped talking about yours.')
  } else {
    await line(s, R, 'Croissant. Croissant. Cat. ...No, croissant. Oh, hello again, {player}!')
  }
})

def('neighbor.milo', async (s) => {
  if (!s.flag(F.rescueDone)) {
    await line(s, 'Milo',
      'I’m gonna be the best LLMMON trainer ever!',
      'I’ve already named my whole future team. They’re all called Kevin.')
  } else {
    await line(s, 'Milo',
      'You got a LLMMON?! What’s its context window?\fDoes it know any jokes? Can it beat a Kevin?!')
  }
})
// Dana: the neighbour kid (no longer the rival). Studies; wants a LLMMON; has opinions about Yilong.
def('neighbor.dana', async (s) => {
  const D = 'Dana'
  if (!s.flag(F.rescueDone)) {
    await line(s, D,
      'Hi, I\u2019m Dana! I\u2019ve read every LLMMON paper in Hayes Valley.\fBoth of them. Twice.',
      'When I get a LLMMON, I\u2019m going to read the type chart to it.\fOut loud. With voices.')
    return
  }
  if (!s.flag('rival_beaten')) {
    await line(s, D,
      'A boy called Yilong knocked on our door asking for the lab.',
      'Mom said he was very polite. Very fast, but polite.\fThen he asked if he could post a photo with our cat.')
    return
  }
  await line(s, D,
    'You beat Yilong? With the type chart against you?\fI\u2019m putting that in my notes. In pen.')
})
text('neighbor.bookshelf', 'Rows of labelled photos. Cat. Croissant. Cat. Cat? Croissant.')
text('neighbor.fridge', 'Full of croissants. Some of them might be cats. Better not check.')
text('neighbor.bed', 'A neatly made bed with a croissant-shaped pillow.')

// ============================================================================ lab props
def('lab.shelf', (s) => eggLine(s, 'lshelf', [
  ['Rows of research papers. One is titled\n“LLMMON Are Few-Shot Learners”.'],
  ['\u201cAttention Is All You Need\u201d. Annotated, dog-eared and very coffee-stained.'],
]))
def('lab.whiteboard', (s) => eggLine(s, 'wb', [
  ['A diagram of a LLMMON’s brain.\fIt’s mostly arrows pointing at other arrows.'],
  ['In the corner, in faded marker:\n\u201cDO NOT ERASE (since 2019)\u201d'],
]))
text('lab.console', 'Graphs of LLMMON sightings on Route 101.\fMost of the dots are labelled “probably real”.')
text('lab.terminal', 'The professor’s terminal.\fA sticky note on the screen says:\n“Password: not my birthday”.')
text('lab.core', 'A glass tank humming with soft blue light.\fA label reads:\nTRAINING IN PROGRESS. DO NOT TAP.')
text('lab.table', 'Beakers, a soldering iron, three coffee cups and half a sandwich.')
def('lab.pedestal', pgOr('pg.starters', (s) => s.say('An empty pedestal. The plaque reads:\n“FIELD KIT. PLEASE RETURN.”')))
text('lab.rack', 'The server racks blink politely at you.')

// ============================================================================ Model Center
def('center.nurse', async (s) => {
  const N = 'Nurse'
  await line(s, N, 'Welcome to the Model Center! We restore tired LLMMON to a fresh context window.')
  if (!s.state.party.length) {
    await line(s, N, 'Oh, you don’t have any LLMMON yet! Come back when you do.')
    return
  }
  if (!(await s.yesNo('Shall we restore your LLMMON?', { speaker: N }))) {
    await line(s, N, 'We hope to see you again!')
    return
  }
  await line(s, N, 'Okay! I’ll take your LLMMON for a few seconds.')
  s.face('self', 'up')
  await s.healParty()
  s.face('self', 'down')
  s.setHealPoint('center', 'counter')
  const first = !s.flag(F.healedAtCenter)
  s.setFlag(F.healedAtCenter)
  await line(s, N, 'Thank you for waiting! Your LLMMON are fully restored.')
  if (first) await line(s, N, 'If your team ever faints, you’ll hurry back here to recover.')
  if (!s.flag('nurse_glitch_talk')) {
    s.setFlag('nurse_glitch_talk')
    await line(s, N,
      'Between you and me, we\u2019ve been busy.\fMore glitched LLMMON come in every week. HalluciHounds, mostly.',
      'Each batch is cleverer than the last, and somehow wronger too.\fBrilliant at some things, hopeless at others.',
      'Nobody knows where they\u2019re coming from.\fSomewhere south, the techs think.')
    // an older save that skipped the lab's Notebook still gets the rescue page first
    if (s.flag(F.rescueDone) && (await s.unlockPage(PAGE.fluentWrong))) await s.wait(1800)
    if (await s.unlockPage(PAGE.fastUneven)) await s.wait(900)
  }
  await line(s, N, 'We hope to see you again!')
})

def('center.techie', (s) => say(s,
  'The heal machine reboots your LLMMON with a fresh context.',
  'They forget the battle, but they never forget you.\fWeird, right? I asked them. They said “it’s in the weights”.'))
def('center.woman', (s) => say(s,
  'My LLMMON caught context rot on the route. It smelled like old log files!',
  'All better now. The nurse here is a miracle worker.'))

// ============================================================================ Token Mart
def('mart.clerk', async (s) => {
  // slice stock: basics + the two cheapest held berries (BATTLE_API §8 prices)
  await s.shop(['prompt_orb', 'patch', 'debugger', 'firewall', 'context_berry', 'clarity_berry'], 'Welcome to the Token Mart! How may I help you?')
})
def('mart.customer', (s) => eggLine(s, 'mcust', [
  ['Prompt Orbs work best when a wild LLMMON is already weak.',
    'Kind of like asking someone for a favour after a long day.'],
  ['I\u2019m in line for the GPU restock. The restock is a rumour.', 'The line is real, though. I\u2019ve made friends.'],
]))
def('mart.shelf', (s) => eggLine(s, 'mshelf', [
  ['Prompt Orbs, Patches and Debuggers.\fOne box says\n“Artisanal Hand-Typed Prompts”.'],
  ['A hand-written card: \u201cArtisanal context windows. Locally sourced.\u201d'],
  ['An empty shelf with a sign:\n\u201cLIMIT 2 GPUs PER CUSTOMER. WE HAVE 0.\u201d'],
]))
text('mart.aisle', 'LLMMON snacks: bite-sized, byte-sized, and family size.')
text('mart.apples', 'A crate of apples. Not that kind of Apple.')

// ============================================================================ SoMa house
def('soma_house.grandpa', (s) => say(s,
  'My granddaughter says I talk to my LLMMON like it’s a person.',
  'Well, it talks back like one! Better manners than my brother, too.'))
def('soma_house.kid', (s) => say(s,
  'Shh! I’m watching a speedrun.',
  'A GPT-5.4 mini just cleared all of Route 101 in 0.3 seconds.\fThe commentators are crying.'))
text('soma_house.bookshelf', '“Attention Is All You Need”. Someone has written “and snacks” in the margin.')
text('soma_house.tv', 'A cooking show. The chef keeps telling the audience to “think step by step”.')
text('soma_house.table', 'A half-finished jigsaw puzzle of a GPU.\fIt’s very hard. All the pieces look the same.')
