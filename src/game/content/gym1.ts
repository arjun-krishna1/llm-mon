// Gym 1: the Gradient Gym in SoMa Node (STORY_BIBLE §5). Leader Rumelhart.
// Maps: tools/maps/gym1.py (gym1 lobby, gym1_r1..r3 puzzle rooms, gym1_hall, gym1_yard).
//
// The lesson in four beats: the puzzle rooms (a graph floor you nudge until OUT reads 0),
// the trainers (pre-battle frames the idea, post-battle gives a hint), Rumelhart's battle
// (`gradient_descent`: his LLMMON gain a stage each turn they survive) and the Notebook page +
// BACKPROP, which he shows you on the garden ledge.
//
// Flags (FLAGS.md): gym1_guide_item, gym1_r1/r2/r3_solved + _open, gym1_lost_once,
// badge_gradient (engine), gym1_yard (lesson pending), gym1_backprop_done.

import { def, line, say, type S } from './util'
import { giveHeldItem } from '../battle/core'
import { monName } from '../adapters/monInfo'

const RUM = 'Rumelhart'
const GUIDE = 'Gym Guide'

// ============================================================================ lobby
def('gym1.guide', async (s) => {
  if (s.hasBadge('gradient')) {
    await line(s, GUIDE, 'The Gradient Badge! Look at that shine.\fYou walked down the slope and back up it. Textbook.')
    return
  }
  await line(s, GUIDE,
    'Welcome to the Gradient Gym! Every floor in here is a sum.\fNudge the glowing IN plates until OUT reads 0.',
    'Under each plate, a red G number shows which way OUT moves.\fG is plus? Nudge down. G is minus? Nudge up.')
  if (!s.flag('gym1_guide_item')) {
    s.setFlag('gym1_guide_item')
    await line(s, GUIDE, 'First visit? Have this on the house.\fThe leader’s team gets stronger every turn. Heal early!')
    await s.giveItem('big_patch', 1)
  }
})

def('gym1.plaque_left', (s) => say(s,
  'BADGE HOLDERS\nA Roomba (it only ever went downhill)',
  'A Perceptron that guessed the answer.\nBadge revoked on appeal.'))
def('gym1.plaque_right', (s) => say(s,
  'BADGE HOLDERS\n“Yilong” (pending verification)',
  'Underneath, freshly scratched:\n“an hour ago, obviously”.'))
def('gym1.statue', (s) => say(s,
  'A stone statue of a ball rolling down a hill.\fThe plinth reads: FOLLOW THE SLOPE.'))
def('gym1.statue_room', (s) => say(s, 'A statue of a tiny neuron, mid-fire.\fSomeone has given it a gym towel.'))
def('gym1.trophy', (s) => say(s,
  'A trophy: LOWEST LOSS, SOMA NODE INVITATIONAL.',
  'The engraving has been corrected three times.\fIt went down every time.'))

// ============================================================================ puzzle rooms
const ROOM_NAME: Record<string, string> = { g1: 'Room 1', g2: 'Room 2', g3: 'Room 3' }

// onSolve runs while the nudge bar is still open, so a toast (not a dialog box) announces it
def('gym1.solved', (s) => {
  const g = String((s.ctx as { graph?: string } | undefined)?.graph ?? '')
  s.toast(`OUT = 0! ${ROOM_NAME[g] ?? 'The'} gate is open.`)
})

def('gym1.board1', (s) => say(s,
  'The chalkboard: OUT = x × w.\fG under x is 2: one nudge up adds 2 to OUT.',
  'OUT is 8 and wants to be 0. So nudge x the other way.\fRed pad: start the room over.'))

def('gym1.board2', (s) => say(s,
  'The chalkboard: start at OUT and walk back.\f+ passes the slope on as it is. × multiplies it by the other side.',
  'So G of a is 1 × 1 × w, and w is -2.\fOUT has to go UP, so nudge a... down!'))

def('gym1.board3', (s) => say(s,
  'The chalkboard: x pulls on OUT down two wires.\fTop wire: 2. Bottom wire: -3.',
  'When one value feeds two paths, add their pulls:\f2 + (-3) = -1. Trust the sum, not one wire.'))

def('gym1.board_hall', (s) => say(s,
  'The chalkboard is covered in neat handwriting.\f“Loss goes down. Step. Check. Step again.”'))

/** A gym trainer: pre-battle frames the idea, post-battle gives a hint. */
async function gymTrainer(s: S, id: string, name: string, pre: string[], hint: string[], after: string[]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...after)
    return
  }
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id, { background: 'gym' })
  if (r.outcome !== 'win') return
  await line(s, name, ...hint)
}

def('gym1.linnea', (s) => gymTrainer(s, 'gym1_a', 'Linnea',
  ['Room 1 is one node. x times w, and that’s it!',
    'Every turn my LLMMON survive, they take a step downhill.\fSo don’t give them many turns!'],
  ['Hint: stand on x and press A.\fWatch the red G. It tells you which way OUT will go.'],
  ['The G under x is how hard x pulls on OUT.\fBig G, big pull. Its sign is the direction.']))

def('gym1.paul', (s) => gymTrainer(s, 'gym1_b', 'Paul',
  ['This one’s a chain: a, times w, plus b.\fYou can’t see the whole slope from where a stands.',
    'But walk back from OUT, one link at a time...\fAfter our battle. Small steps, downhill, forever!'],
  ['Hint: start ON the OUT plate. Walk the arrows back.\fMultiply the slopes as you go. That’s the chain rule.'],
  ['Each node only knows its own little slope.\fChain them together and you get the big one.']))

def('gym1.ronald', (s) => gymTrainer(s, 'gym1_c', 'Ronald',
  ['Last room. One value, two roads to OUT.\fPush x for one road and the other road pushes back!',
    'The leader trained all three of his with one rule.\fLet’s see if you’ve learned it.'],
  ['Hint: the top wire says nudge one way.\fThe bottom wire says the other. Add them up.'],
  ['A value that feeds two paths gets blamed by both.\fThe gradients add. That’s the whole trick.']))

// ============================================================================ the leader
def('gym1.rumelhart', async (s) => {
  if (s.hasBadge('gradient')) {
    const i = Number(s.getFlag('gym1_rum_line') ?? 0)
    s.setFlag('gym1_rum_line', i + 1)
    const lines = [
      ['Remember: you don’t need to know the answer.\fYou only need to know which way is downhill.'],
      ['The Caltrain platform is past the gate east of the square.\fThe guard will wave your badge through.'],
      ['I taught for years. The best students never memorised.\fThey checked their slope, and took one more step.'],
    ]
    await line(s, RUM, ...lines[i % lines.length])
    return
  }
  s.face('self', 'player')
  if (s.flag('gym1_lost_once')) {
    await line(s, RUM, 'Back again. Good.\fA loss is only a number telling you which way to step.')
  } else {
    await line(s, RUM,
      'Welcome, {player}. I’m Rumelhart. I used to teach,\fand I suppose I still do. You found your way back here.',
      'You solved my floor by following slopes, not by guessing.\fA network learns the very same way, one nudge at a time.',
      'My LLMMON start badly tuned. Each turn they survive,\fthey take one step of descent. Let’s see how many you allow.')
  }
  const r = await s.trainerBattle('gym1_leader', { safety: true })
  if (r.outcome !== 'win') {
    s.setFlag('gym1_lost_once')
    await line(s, RUM, 'That was one step, not the last one.\fRest, look at what went wrong, and try again.')
    await s.whiteOut()
    return
  }
  s.resumeMapMusic()
  await line(s, RUM,
    'Well done. You didn’t guess the answer.\fYou followed the slope, the way your floor taught you.',
    'Every big model you’ll meet learned like that:\fmillions of tiny nudges, blame passed backwards.',
    'People call it backpropagation. Some friends and I wrote it up\fin 1986, but many hands found it. Here, it’s yours.')
  await s.giveBadge('gradient', RUM)
  await s.unlockPage('build_gradients')
  await line(s, RUM,
    'I’ve added a page to your Notebook, too.\fThree sentences. It took us years to fit it in three.',
    'The badge lets your team use BACKPROP outside of battle.\fBlame flows backwards. So can you.',
    'Come out to the garden. Let me show you.')
  s.setFlag('gym1_yard')
  await s.warp('gym1_yard', 'lesson', 'up')
  await yardLesson(s)
})

async function yardLesson(s: S): Promise<void> {
  s.face('rumelhart_yard', 'up')
  await line(s, RUM,
    'This is my little hill. Ledges like that one only go down.\fYou hop off, and normally there’s no way back.',
    'With BACKPROP you can walk back UP them.\fGo on: walk up into the ledge.')
}

def('gym1.rumelhart_yard', async (s) => {
  if (s.flag('gym1_backprop_done')) return
  await line(s, RUM, 'Walk into the ledge from below.\fBACKPROP carries you back up the slope.')
})

def('gym1.hopped', async (s) => {
  if (s.flag('gym1_backprop_done')) return
  await s.wait(200)
  s.face('rumelhart_yard', 'up')
  await s.emote('rumelhart_yard', 'note')
  await line(s, RUM,
    'There! Down the slope to learn, back up it to fix the blame.\fYou’ll find old ledges all over that hide things now.',
    'One last thing. A Checkpoint: a LLMMON holding it\fat full health survives one knockout blow.')
  await giveCheckpoint(s)
  await line(s, RUM,
    'The Caltrain platform is through the gate east of the square.\fThe guard will let a badge holder through.',
    'And {player}: when something tops every chart,\fask which slope it was following. Goodbye for now.')
  s.setFlag('gym1_backprop_done')
  await s.move('rumelhart_yard', 'right 3, up 3')
  s.clearFlag('gym1_yard')
  s.sfx('door')
})

/** Rumelhart clips the Checkpoint onto a LLMMON you pick (there is no held-item menu yet). */
async function giveCheckpoint(s: S): Promise<void> {
  const party = s.state.party
  const names = party.map((m) => monName(m))
  const i = party.length ? await s.choice('Who should hold the Checkpoint?', [...names, 'BAG']) : names.length
  if (i < 0 || i >= party.length) {
    await s.giveItem('checkpoint', 1)
    return
  }
  const prev = giveHeldItem(party[i], 'checkpoint')
  if (prev) s.state.addItem(prev, 1)
  s.sfx('item_get')
  await s.say(`${names[i]} is now holding the Checkpoint!`)
}

def('gym1.yard_sign', (s) => say(s,
  'GRADIENT GYM GARDEN\nPlease keep off the ledge.', '(Unless you can climb back up it.)'))
def('gym1.yard_bench', (s) => say(s,
  'A little brass plate on the bench:\f“For students who needed one more step.”'))
