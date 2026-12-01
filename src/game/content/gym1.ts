// Gym 1: the Gradient Gym in SoMa Node (STORY_BIBLE §5). Leader Rumelhart.
// Maps: tools/maps/gym1.py (gym1 lobby, gym1_r1..r3 puzzle rooms, gym1_r4 hard mode off the
// hall, gym1_hall, gym1_yard).
//
// HOW THIS GYM TEACHES (micrograd, by doing):
// - Every floor is a graph of plates and wires ending in LOSS (= OUT squared) on a big meter;
//   the gate opens at LOSS 0. The gradients start hidden (graph `gradMode: walk`, Puzzle.ts).
// - FORWARD PASS: step a lever and every value downstream updates at once, LOSS included.
// - BACKWARD PASS: LOSS's own gradient is always +1. Walking back onto a plate brings the
//   gradient of each plate ahead of it, times the slope printed on the wire between them (a
//   chip flies back along the wire: "+8×2"). That is the CHAIN RULE, done with your feet.
// - BRANCHES ADD: in room 3 x feeds two roads. x shows "-24+?" until you have walked both, then
//   "-24+48" settles into +24. The top road alone points the wrong way.
// - GRADIENT STEP: a lever unlocks only while its gradient is known, takes ONE step up or down,
//   and every gradient goes stale (hidden) again: forward, backward, step, repeat. Nobody tells
//   you which way to step: G + and stepping up makes the meter climb; the boards' scribbles say
//   it only after you've been burned twice. With LOSS as the target, "G + -> down, G - -> up"
//   never raises LOSS on these floors (checked in world/__tests__/gym1floors.test.ts).
// - BUDGET: room 3 gives 3 steps (any 3 gradient-following steps win; one wrong step can't),
//   the hard-mode room 2 (only "biggest |G| first" wins). The red pad resets and refills.
// - BATTLE (`gradient_descent`): his LLMMON start untrained with a LOSS meter; every turn they
//   survive it drops a notch and they hit harder. Super-effective hits and status moves are
//   noise: the meter climbs back and they can't step that turn. Don't give them steps.
// - Notebook BUILD p.1 names it; BACKPROP (walk back up ledges) in the garden.
//
// Flags (FLAGS.md): gym1_guide_item, gym1_r1..r4_solved, gym1_r1..r3_open, gym1_r4_prize,
// gym1_uphill_r1..r4 / gym1_fails_r3..r4 (hint escalation), gym1_lost_once, badge_gradient
// (engine), gym1_yard (lesson pending), gym1_backprop_done.

import { def, line, say, type S } from './util'
import { monName } from '../adapters/monInfo'
import { onPuzzleEvent } from '../world/Puzzle'
import { state } from '../state'
import { leaderRematch } from './postgame'

const RUM = 'Rumelhart'
const GUIDE = 'Gym Guide'

/** Room id ('r1'…'r4') of a gym-1 map, or ''. */
const roomOf = (map: string) => (/^gym1_(r\d)$/.exec(map)?.[1] ?? '')
const count = (k: string) => Number(state.getFlag(k) ?? 0)

// steps that raised LOSS (going against the gradient) and spent budgets feed the boards' hints
onPuzzleEvent((e) => {
  const r = roomOf(e.map)
  if (!r) return
  if (e.type === 'grad_step' && Number(e.loss) > Number(e.lossBefore)) state.setFlag(`gym1_uphill_${r}`, count(`gym1_uphill_${r}`) + 1)
  if (e.type === 'graph_failed') state.setFlag(`gym1_fails_${r}`, count(`gym1_fails_${r}`) + 1)
})

/** Burned twice in this room (two uphill steps or two spent budgets)? */
const burned = (r: string) => count(`gym1_uphill_${r}`) >= 2 || count(`gym1_fails_${r}`) >= 2

// ============================================================================ lobby
def('gym1.guide', async (s) => {
  if (s.hasBadge('gradient')) {
    await line(s, GUIDE, 'The Gradient Badge! Look at that shine.\fYou walked down the slope and back up it. Textbook.')
    return
  }
  if (s.flag('gym1_guide_item')) {
    await line(s, GUIDE, 'Get LOSS to 0 and the gate opens.\fThe red G numbers live at the far end of the wires.')
    return
  }
  await line(s, GUIDE,
    'Welcome to the Gradient Gym! Every floor in here has a LOSS meter.\fGet it to 0 and the gate opens. Easy, right?',
    'Each plate has a lever, and a red G under it.\fExcept the G’s aren’t there yet. You have to go and fetch them.',
    'Where from? Follow the wires to the far end and find out.')
  s.setFlag('gym1_guide_item')
  await line(s, GUIDE, 'First visit? Have this on the house.\fThe leader’s team trains while you fight. Don’t give it many turns!')
  await s.giveItem('big_patch', 1)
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
const SOLVED: Record<string, string> = {
  r1: 'LOSS 0! Walk back, step, walk back, step.\fThe gate slides open.',
  r2: 'LOSS 0! Every step changed the other lever’s slope,\fand you went back for it each time. The gate opens.',
  r3: 'LOSS 0 with the steps you had!\fTwo roads paid into x, and you added them up. The gate opens.',
  r4: 'LOSS 0 in two steps! The biggest pull moved it furthest.',
}

// onSolve: the engine closes the step bar first (graph_solved jingle), then this line
def('gym1.solved', async (s) => {
  const g = String((s.ctx as { graph?: string } | undefined)?.graph ?? '')
  await say(s, SOLVED[g] ?? 'LOSS 0! The gate opens.')
  if (g === 'r4' && !s.flag('gym1_r4_prize')) {
    s.setFlag('gym1_r4_prize')
    await say(s, 'A drawer under the plaque clicks open.')
    await s.giveItem('calibration_lens', 1)
  }
})

// onFail: the step budget ran out before LOSS reached 0
def('gym1.failed', async (s) => {
  const g = String((s.ctx as { graph?: string } | undefined)?.graph ?? '')
  const loss = s.puzzle.counter(`${g}_loss`)
  await say(s, `Out of steps, and LOSS still reads ${loss}.\fThe red pad resets the room and the steps.`)
})

def('gym1.board1', async (s) => {
  await say(s,
    'The chalkboard: LOSS = OUT × OUT.\nAt LOSS 0 the gate opens.',
    'A lever stays locked until its plate\nknows its gradient.',
    'Gradients start at LOSS and flow\nback along the wires.',
    'Fetch one, take a step, watch the meter.\nThe red pad starts the room over.')
  if (burned('r1')) await say(s, 'Scrawled underneath: “G was + and I\nstepped UP. LOSS went UP. Twice.”')
})

def('gym1.board2', async (s) => {
  await say(s,
    'The chalkboard: two levers, one ×.\nThe slope on a’s wire is whatever w is.',
    'Move one lever and the other one’s G\nis old news. Walk back after every step.')
  if (burned('r2')) await say(s, 'Underneath, in a tidy hand:\n“G plus: I stepped down.',
    'G minus: I stepped up.\nLOSS fell every time.”')
})

def('gym1.board3', async (s) => {
  await say(s,
    'The chalkboard: x has two roads to LOSS.\nWhich one do you listen to?',
    'THREE STEPS. NOT ONE MORE.')
  if (burned('r3')) await say(s, 'Underneath, in red: “Neither. Walk BOTH,\nthen let x add them up.',
    'And step against the sign.\nEvery time.”')
})

def('gym1.board4', async (s) => {
  await say(s,
    'The chalkboard: HARD MODE.\nThree levers, two steps.',
    'Every lever gets LOSS down.\nOnly one way gets it to 0 in two.')
  if (burned('r4')) await say(s, 'Underneath: “Biggest G, biggest drop.\nCheck again after each step.”')
})

def('gym1.plaque_hard', (s) => say(s, s.flag('gym1_r4_prize')
  ? 'HARD MODE: CLEARED.\nThe drawer under the plaque is empty.'
  : 'HARD MODE PRIZE: a Calibration Lens.\fFor whoever opens this floor\nin two steps.'))

def('gym1.hard_sign', (s) => say(s,
  'A plaque by the side door:\nHARD MODE. OPTIONAL. TWO STEPS ONLY.',
  'Somebody has added: “bring snacks”.'))

def('gym1.board_hall', (s) => say(s,
  'The chalkboard is covered in neat handwriting.\f“Loss goes down. Step. Check. Step again.”'))

/** A gym trainer: pre-battle frames the idea, post-battle teases the room. */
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
  ['A challenger! My SGD starts untrained, but watch its LOSS meter.\fEvery turn it lasts, it gets a little better.'],
  ['Okay, you didn’t give it many turns.\fNow beat the floor. LOSS 16, two steps. Go on.'],
  ['Did the lever tell you which way to step?\fOr did the meter tell you, after?']))

def('gym1.paul', (s) => gymTrainer(s, 'gym1_b', 'Paul',
  ['Two levers in here, and they argue.\fBut first, a battle. Hit hard, or my team trains up!'],
  ['Try this: step w, then walk back to a.\fBet its slope isn’t what it was.'],
  ['a wanted to go UP even though OUT was too big.\fDid that surprise you? It surprised me.']))

def('gym1.ronald', (s) => gymTrainer(s, 'gym1_c', 'Ronald',
  ['Last room. x has two roads to LOSS, and you get three steps.\fBut you’ll have to get past me first.'],
  ['Walk both roads before you touch x.\fBring back what each one says.'],
  ['Two roads, two answers, one x.\fSo what did you do with them?']))

// ============================================================================ the leader
def('gym1.rumelhart', async (s) => {
  if (s.hasBadge('gradient')) {
    if (await leaderRematch(s, 'gym1')) return // CONTENT-S7A: after the credits, a rematch (postgame.ts)
    const i = Number(s.getFlag('gym1_rum_line') ?? 0)
    s.setFlag('gym1_rum_line', i + 1)
    const lines = [
      ['Remember: you don’t need to know the answer.\fYou only need to know which way is downhill.'],
      ['Room 3 still makes me smile. Two roads,\fand the blame from both of them lands on one x.'],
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
      'Three floors, and you never guessed. You walked back,\fadded up what you found, and stepped. Again and again.',
      'My LLMMON start untrained. Every turn they last,\ftheir LOSS drops a notch and they hit harder.',
      'Shake them up and the meter climbs back.\fLet’s see how many steps you allow me.')
  }
  // a real fight: it can be lost (his line first, then the white-out)
  const r = await s.trainerBattle('gym1_leader', { scriptWhiteOut: true })
  if (r.outcome !== 'win') {
    s.setFlag('gym1_lost_once')
    await line(s, RUM, 'That was one step, not the last one.\fRest, look at what went wrong, and try again.')
    await s.whiteOut()
    return
  }
  s.resumeMapMusic()
  await line(s, RUM,
    'Well done. You hardly gave me a step.',
    'You opened my doors the way every big model learns:\frun it forward, walk the blame back, take a small step.',
    'Then again. Millions of times, for millions of numbers.',
    'People call it backpropagation. Some friends and I wrote it up\fin 1986, but many hands found it.',
    'Linnainmaa had the mathematics in 1970. Werbos saw it\ffor networks in 1974. We showed it working. Here, it’s yours.')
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
  if (s.flag('gym1_backprop_done')) {
    await leaderRematch(s, 'gym1') // CONTENT-S7A: after the credits he waits in the garden for a rematch
    return
  }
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
    'And {player}: one step at a time, and check the slope\fbefore every one. Goodbye for now.')
  s.setFlag('gym1_backprop_done')
  await s.move('rumelhart_yard', 'right 3, up 3')
  s.clearFlag('gym1_yard')
  s.sfx('door')
})

/** Rumelhart clips the Checkpoint onto a LLMMON you pick (or it goes in the bag). */
async function giveCheckpoint(s: S): Promise<void> {
  const party = s.state.party
  const names = party.map((m) => monName(m))
  const i = party.length ? await s.choice('Who should hold the Checkpoint?', [...names, 'BAG']) : names.length
  if (i < 0 || i >= party.length) {
    await s.giveItem('checkpoint', 1)
    return
  }
  // a gift (the bag is not charged); whatever it held before goes to the bag
  await s.giveHeldItem(i, 'checkpoint')
}

def('gym1.yard_sign', (s) => say(s,
  'GRADIENT GYM GARDEN\nPlease keep off the ledge.', '(Unless you can climb back up it.)'))
def('gym1.yard_bench', (s) => say(s,
  'A little brass plate on the bench:\f“For students who needed one more step.”'))
