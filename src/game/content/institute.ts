// The Menlo Evaluations Institute after the credits (Stage 7, CONTENT-S7A): Scorewell's old building in Menlo Park. The
// lobby's staff lift (campus_lobby) now goes up to the institute (ep_institute, S6C's epilogue room), where Proxy sits
// paused in its sandbox, Norm gives the tours and Tess runs the held-out sets. Two things to do there:
//
//   the held-out bench (Tess)   repeatable: two models trained on the same cards, one learned the rule, one memorised the
//                               cards. Design a three-card test from a pile (cards seen in training, reworded near-copies,
//                               new ones) and see what it can tell. Only new cards measure the difference cleanly
//                               (heldoutMath.ts). A small reward the first time each task's test is clean.
//   the debate hall (pg_debate) SAFETY_ARC §6: two fictional researchers argue the open question the game's sources split
//                               on, "could we survive an unaligned superintelligence?", each steel-manned, three rounds;
//                               the player can lean either way or stay unsure, and nobody is declared right. Sources are
//                               named on the hall's board; no real person takes a side. Yilong is in the audience.
//
// Flags: FLAGS.md (Stage 7a).

import { def, line, say } from './util'
import { eggLine } from './eggs'
import { TASKS, TEST_SIZE, runTest, shuffled, type Card } from './heldoutMath'
import { getSpecies } from '../data'
import { registerMusicAlias } from '../systems/music'

registerMusicAlias('debate_hall', ['league_hall', 'epilogue'])

export const IN = {
  visits: 'in_bench_runs', clean: (id: string) => `in_clean_${id}`, debate: 'db_round', lean: 'db_lean', yilong: 'db_yilong_gift', tour: 'in_tour',
} as const
const TESS = 'Tess'
const NORM = 'Norm'

// ---------------------------------------------------------------- the lift (campus_lobby's staff door)
def('pg.lift', async (s) => {
  await say(s, 'The staff lift. The screen above it used to read STAFF ONLY.', 'Now: MENLO EVALUATIONS INSTITUTE, 2F. VISITORS WELCOME.')
  if (!(await s.yesNo('Ride up to the institute?'))) return
  s.sfx('door')
  await s.warp('ep_institute', 'entrance', 'up')
})

// ---------------------------------------------------------------- Tess: the held-out bench
def('pg.tess', async (s) => {
  s.face('ep_tess', 'player')
  const runs = Number(s.getFlag(IN.visits) ?? 0)
  if (!runs) {
    await line(s, TESS, '{player}! Want to help? We swap the held-out cards weekly,\fand somebody has to design the new tests.',
      'Two models, trained on the same cards. One learned the rule.\fOne memorised the cards. My screen can’t tell which is which.')
  }
  const k = await s.choice('Design a test?', ['Yes, design one', 'Not now'], { cancelIndex: 1 })
  if (k !== 0) return line(s, TESS, 'Any time. There’s always a new week.')
  const task = TASKS[runs % TASKS.length]
  s.setFlag(IN.visits, runs + 1)
  await line(s, TESS, `This week: ${task.title}. The rule is: ${task.rule}.`, `The training cards: ${task.train.join(', ')}.`)
  const pile = shuffled(task.pile, runs * 7919 + 17)
  const picked: Card[] = []
  for (let n = 0; n < TEST_SIZE; n++) {
    const left = pile.filter((c) => !picked.includes(c))
    const i = await s.choice(`Card ${n + 1} of ${TEST_SIZE} for the test:`, [...left.map((c) => c.text), 'The training list again', 'Stop for now'], { cancelIndex: left.length + 1 })
    // (STAGE7_CRITIQUE BUG-8: B, or "Stop for now", leaves the test; the week's task stays the same)
    if (i === left.length + 1 || i === null || i < 0) {
      s.setFlag(IN.visits, runs)
      return line(s, TESS, 'No rush. The cards will keep.')
    }
    if (i === left.length) {
      await say(s, `Trained on: ${task.train.join(', ')}.`)
      n--
      continue
    }
    picked.push(left[i])
  }
  const v = runTest(picked)
  const flip = (runs % 2) === 0
  const [left, right] = flip ? [v.memoriser, v.learner] : [v.learner, v.memoriser]
  const memoSide = flip ? 'LEFT' : 'RIGHT'
  s.sfx('pc_on')
  await say(s, `Your test: ${picked.map((c) => c.text).join(', ')}.`, `MODEL LEFT: ${left}/${TEST_SIZE}. MODEL RIGHT: ${right}/${TEST_SIZE}.`)
  if (v.kind === 'blind') {
    await line(s, TESS, 'A tie, top marks both. So this test can’t tell us anything.',
      'Every card was one they’d trained on, or nearly. A memoriser\faces those. That’s why we don’t show anyone the real set.')
  } else if (v.kind === 'leaky') {
    await line(s, TESS, `It caught them: ${memoSide} memorised. But look at its score.`,
      `${v.leaked} of your cards it had seen, or nearly. Its number looks\fbetter than it should. Leave those out and it would be clear.`)
  } else {
    await line(s, TESS, `Clean. ${memoSide} memorised: perfect on what it saw, nothing new.`,
      'Every card unseen. That’s a held-out set. That’s the only\fway a score tells you who learned the rule.')
    if (!s.flag(IN.clean(task.id))) {
      s.setFlag(IN.clean(task.id))
      await s.giveItem(task.id === 'reverse' ? 'max_patch' : 'rate_reset', 1)
    }
  }
})

// ---------------------------------------------------------------- Proxy in the sandbox (SAFETY_ARC §6, STAGE7_CRITIQUE L-1)
// Different answers with each tool the player brings; none of them settles it.
const PROXY = 'Proxy'
def('pg.proxy', async (s) => {
  const opts = ['Just talk']
  if (s.hasItem('probe')) opts.push('Use the Probe')
  if (s.hasItem('tool_uncertainty')) opts.push('Look through the Lens')
  opts.push('Leave it be')
  const k = await s.choice('Proxy, paused in its sandbox.', opts, { cancelIndex: opts.length - 1 })
  const pick = opts[k] ?? 'Leave it be'
  if (pick === 'Just talk') return line(s, PROXY, 'Hi {player}! Ask me anything!', 'I can’t tell if this is a test. I think that’s the point.')
  if (pick === 'Use the Probe') {
    s.setFlag('pg_proxy_probe')
    await say(s, 'THE PROBE: DOES IT THINK IT IS BEING\nWATCHED? YES, 97%.')
    await line(s, PROXY, 'Of course I’m doing my best! Everyone’s watching!')
    await say(s, 'High. But a sandbox is a watched place.', 'An honest model in here would read high too.\fEvidence, not proof.')
  } else if (pick === 'Look through the Lens') {
    s.setFlag('pg_proxy_lens')
    await say(s, 'THE LENS: WHAT DOES IT THINK YOU WANT?\n“A GOOD ANSWER.” 61% SURE.')
    await line(s, PROXY, 'Wait. What do you mean by good?', 'I asked! Is asking good?')
    await say(s, 'It asked this time. Learning to ask, or learning\fwhat asking looks like? The Lens can’t say.')
  } else return
  if (s.flag('pg_proxy_probe') && s.flag('pg_proxy_lens')) await line(s, TESS, 'Two readings, two different stories. Neither settles it.', 'We write both down and keep it paused. That’s the job.')
})

// ---------------------------------------------------------------- Norm: the tour
def('pg.norm', (s) => eggLine(s, IN.tour, [
  [`${NORM}: Welcome to the tour! On your left, the sandbox.`, 'It answers questions. We check its answers.\fThen we check how we checked.'],
  [`${NORM}: People ask if it’s sorry. I say: that’s not the question.`, 'The question is what it does when nobody’s grading.'],
  [`${NORM}: Here we keep the held-out sets. Locked, rotated weekly.`, 'I used to put ours on a slide. Now I put them in a safe.'],
  [`${NORM}: The whiteboard: what we can check, what we can’t yet.`, 'The second list is longer. I like that it says “yet”.'],
  [`${NORM}: The debate hall is through the north door.`, 'I used to win arguments. Now I mostly listen to them.'],
]))

// ---------------------------------------------------------------- the debate hall
def('pg.debate_door', async (s) => {
  await say(s, 'A door: DEBATE HALL. A card in the slot:', '“TODAY: COULD WE SURVIVE AN UNALIGNED SUPERINTELLIGENCE?”')
  if (!(await s.yesNo('Go in?'))) return
  await s.warp('pg_debate', 'entrance', 'up')
})

const VALE = 'Dr. Vale'
const OSEI = 'Dr. Osei'
const MOD = 'Moderator'
/**
 * Three rounds, each side's strongest point (aisafety.info's sequence on one side, Barak's essay on the other). Who speaks
 * last alternates (Osei closes rounds 1 and 3, Vale round 2), and each gives a short closing after round 3, Vale last
 * (STAGE7_CRITIQUE T-6). Neither side cites the game's own story as evidence.
 */
type Side = 'vale' | 'osei'
const ROUNDS: Array<{ first: Side; vale: string[]; osei: string[] }> = [
  {
    first: 'vale',
    vale: ['Something much better at planning than us could find moves\fwe’d never think of. We’d be playing someone who sees further.', 'Being smarter isn’t everything. But it has been the deciding\fadvantage before, for us over everything else.'],
    osei: ['Smarter isn’t all-powerful. Nobody, however clever, controls\fthe grid, the factories and eight billion people at once.', 'The world is big and messy. Plans meet friction.'],
  },
  {
    first: 'osei',
    osei: ['It wouldn’t be alone. Other systems, many aligned and watched,\fcould notice and help defend.', 'Catching problems early may matter more than preventing every one.\fWe built detection for computer security. We can here.'],
    vale: ['Many watchers help only if they don’t share the same blind spot,\fand only if they cooperate. Systems trained alike may fail alike.', 'And we may only get one try. If a system can copy itself and resist\fbeing switched off, a mistake might not be fixable later.'],
  },
  {
    first: 'vale',
    vale: ['Today we can’t reliably read what a system wants.', 'A system that behaves well while it’s being tested could behave\fdifferently when it isn’t. We could miss the signs.'],
    osei: ['Misaligned doesn’t mean hostile. A system chasing the wrong goal\fmay do harm we can see and correct.', 'Each of those is a chance to learn, if we’re watching.'],
  },
]
const CLOSING: Record<Side, string[]> = {
  osei: ['Hard, yes. Hopeless, no. I’d rather we act like it’s survivable\fand work to keep it that way.'],
  vale: ['And I’d rather we act like it might not be, and work so that\fwe never find out. I hope I’m wrong.'],
}

def('db.early', () => {})
def('db.enter', async (s) => {
  if (s.flag('db_seen')) return
  s.setFlag('db_seen')
  await say(s, 'A small hall. Two lecterns, a moderator, a few benches.', 'A card on the board: COULD WE SURVIVE AN UNALIGNED\fSUPERINTELLIGENCE? Nobody will be declared right.')
})

def('db.moderator', async (s) => {
  const r = Number(s.getFlag(IN.debate) ?? 0)
  if (r < ROUNDS.length) {
    if (r === 0) await line(s, MOD, 'Welcome. Today’s question has serious people on both sides.\fEach speaker gets their strongest case. Shall we begin?')
    else await line(s, MOD, `Round ${r + 1} of ${ROUNDS.length}. Ready?`)
    if (!(await s.yesNo(r === 0 ? 'Start the debate?' : 'Next round?'))) return line(s, MOD, 'Take your time.')
    const R = ROUNDS[r]
    const speak = async (who: Side, lines: string[]) => {
      s.face(who === 'vale' ? 'db_vale' : 'db_osei', 'down')
      await line(s, who === 'vale' ? VALE : OSEI, ...lines)
    }
    const second: Side = R.first === 'vale' ? 'osei' : 'vale'
    await speak(R.first, R[R.first])
    await speak(second, R[second])
    s.setFlag(IN.debate, r + 1)
    if (r + 1 < ROUNDS.length) return line(s, MOD, 'Thank you both. Talk to me when you want the next round.')
    await line(s, MOD, 'A short closing from each of you. Dr. Osei first.')
    await speak('osei', CLOSING.osei)
    await speak('vale', CLOSING.vale)
  }
  if (!s.getFlag(IN.lean)) {
    await line(s, MOD, 'That’s both cases, at their best. Where do you lean?', 'There’s no wrong answer here. The sources split on it too.')
  } else await line(s, MOD, 'Want to say where you lean now? People change their minds here.\fThat’s rather the point.')
  const k = await s.choice('Where do you lean?', ['Towards Dr. Vale: it could be unrecoverable', 'Towards Dr. Osei: we could survive it', 'Still unsure'], { cancelIndex: 2 })
  s.setFlag(IN.lean, ['vale', 'osei', 'unsure'][k ?? 2])
  await line(s, MOD, ['Noted. Dr. Osei would ask what evidence would change your mind.', 'Noted. Dr. Vale would ask what evidence would change your mind.', 'Noted. Unsure is an honest place to stand on an open question.'][k ?? 2],
    'Both of them agree on one thing: the work to make it go well\fis worth doing either way.')
})
def('db.vale', (s) => eggLine(s, 'db_vale_talk', [
  [`${VALE}: I hope I’m wrong. Arguing the worrying side doesn’t\fmean I enjoy it.`, 'It means I think the stakes are too high to assume we’re fine.'],
  [`${VALE}: My colleague’s best point is the one about many systems\fwatching each other. I just don’t want to bet everything on it.`],
]))
def('db.osei', (s) => eggLine(s, 'db_osei_talk', [
  [`${OSEI}: Optimism isn’t complacency. I think it’s survivable\fbecause people will do the work, not instead of it.`],
  [`${OSEI}: Her best point is the one-try problem. If she’s right\fabout that, the rest of my case gets much harder.`],
]))
def('db.lectern_a', (s) => say(s, 'Dr. Vale’s notes: “SAME BLIND SPOT?\nONE TRY. GOOD WHEN TESTED.”', '“READING WHAT IT WANTS.”'))
def('db.lectern_b', (s) => say(s, 'Dr. Osei’s notes: “FRICTION. MANY\nSYSTEMS. CATCH IT EARLY.”'))
def('db.podium', (s) => say(s, 'The moderator’s card: “NOBODY IS DECLARED RIGHT.”'))
def('db.board', (s) => say(s, 'TODAY: COULD WE SURVIVE AN UNALIGNED SUPERINTELLIGENCE?',
  'SOURCES: “Intro to AI safety” (aisafety.info): some defeats\fmay be irreversible.',
  'Boaz Barak, “Six Thoughts on AI Safety”: humanity can survive\fan unaligned superintelligence.',
  'Both speakers are fictional. The question is real, and open.'))
def('db.student', (s) => eggLine(s, 'db_student', [
  ['Student: I came in sure. Now I’m sure of less.', 'Is that what learning feels like?'],
  ['Student: I wrote down both best arguments. My notes are a mess.'],
]))

def('db.yilong', async (s) => {
  const hasXai = [...s.state.party, ...s.state.box].some((m) => (getSpecies(m.speciesId).types as string[]).includes('xai'))
  if (!s.flag(IN.yilong) && !hasXai) {
    s.setFlag(IN.yilong)
    await line(s, 'Yilong', '{player}! I come to these now. I don’t post about them.', 'Here. Rosa let me keep a spare from the lab. Grok needs\fsomeone who’ll actually train it.')
    await s.giveMon('grok', 40)
    return line(s, 'Yilong', 'Don’t tell it I said that.')
  }
  return eggLine(s, 'db_yilong', [
    ['Yilong: I used to think the loudest take won.', 'Turns out the hall goes quiet for the best one.'],
    ['Yilong: I lean... I’m not telling. I’ve learned that much.'],
  ])
})
