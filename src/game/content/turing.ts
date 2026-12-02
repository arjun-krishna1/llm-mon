// Turing, the secret post-game boss (Stage 7, CONTENT-S7A): a quiet study behind the "T" door on the paused board
// (lb_throne, reached through the Hall of Fame's record machine after the credits). Map `pg_turing` (tools/maps/postgame.py).
// Flags: FLAGS.md (Stage 7a).
//
// Alan Turing appears as a tribute (STORY_BIBLE §3: no longer living, revered): dignified, gentle, curious. He speaks only
// about his own public work, in plain words: the imitation game of "Computing Machinery and Intelligence" (1950). Nothing
// about his private life or his death. Every line he says is in the Stage 7a report.
//
// The room IS the imitation game: the two teleprinters on the table. Five short typed exchanges (after the sample in his
// 1950 paper, split between two teleprinters; a card by them says so); the player judges which hidden player is the
// person, or says they can't tell, and why (turingGame.ts: "can't tell" is the sound verdict when nothing settles it, and a
// right pick for a reason that would not hold up is luck). Then his question, the bible's, asked once: "Are you sure
// you're the human here?", and the hardest optional battle in the game (`imitation`: his LLMMON come out disguised; ask a
// question, a status move or the Question Card he hands over, to see what each really is; the panel spells that out in the
// first battle only). BUILD page 15 ("The imitation game") after the teleprinters.

import { def, line, say } from './util'
import { eggLine } from './eggs'
import { IMITATION_ROUNDS, judge } from './turingGame'
import { registerMusicAlias } from '../systems/music'
import { TRAINERS } from '../data/trainers'

/** Turing's arena with the first battle's `hints` on (the panel and the move captions spell out the fix). */
function imitationArena(hints: boolean) {
  return (TRAINERS.pg_turing?.arena ?? []).map((r) => (r.id === 'imitation' ? { ...r, params: { ...r.params, hints } } : r))
}

registerMusicAlias('turing_study', ['lab', 'epilogue'])

export const TU = { seen: 'tu_seen', played: 'tu_game_done', score: 'tu_game_score', asked: 'tu_asked', lost: 'tu_lost', beaten: 'turing_beaten' } as const
const TURING = 'Turing'

// ---------------------------------------------------------------- the "T" door on the paused board
def('tu.door', async (s) => {
  await say(s, 'A plain wooden door. A small brass plate: T.', s.flag(TU.seen) ? 'It is unlocked. Someone inside is typing.' : 'It is unlocked now. On the other side, someone is typing,\fstops, and types again.')
  if (!(await s.yesNo('Knock and go in?'))) return
  s.sfx('door')
  await s.warp('pg_turing', 'entrance', 'up')
})

// ---------------------------------------------------------------- the study
def('tu.early', () => {})
def('tu.enter', async (s) => {
  if (s.flag(TU.seen)) return
  s.setFlag(TU.seen)
  s.lock()
  try {
    await say(s, 'A quiet study. Books on every wall, a chalkboard of sums,\fa clock that ticks a little loudly.', 'On the table, two old teleprinters, side by side: A and B.')
    s.face('tu_turing', 'player')
    await line(s, TURING, 'Good afternoon. Do come in. Mind the books.', 'I’m Turing. I hear you’ve been teaching machines.')
    await line(s, TURING, 'People used to ask me whether machines can think.\fAs it stood, I thought it too meaningless to discuss.',
      'So I proposed a game instead. Someone types questions to\ftwo hidden players, a person and a machine.',
      'From the answers alone, they must say which is which.\fThe teleprinters are set up. Would you like to judge?')
  } finally {
    s.unlock()
  }
})

def('tu.teleprinters', async (s) => {
  if (s.flag(TU.played)) {
    return eggLine(s, 'tu_printers', [
      ['The teleprinters are quiet. A strip of paper hangs from each.', 'A reads: “Thank you.” B reads: “Thank you.”'],
      ['A strip of paper in Teleprinter A, from some older game:', '“I have K at my K1, and no other pieces...”\fUnder it, typed: “R-R8 MATE.”'],
    ])
  }
  await say(s, 'Two teleprinters. You type a question; both players answer.', 'One is a person in the next room. One is a machine.')
  await say(s, 'A card by the teleprinters:', '“AFTER THE SAMPLE IN HIS 1950 PAPER.\nTHERE, ONE WITNESS ANSWERED IT ALL.”', '“HERE THE ANSWERS ARE SPLIT\nBETWEEN TWO.”')
  let right = 0
  let unsure = 0
  let lucky = 0
  for (const [i, r] of IMITATION_ROUNDS.entries()) {
    s.sfx('select')
    await say(s, `ROUND ${i + 1} OF ${IMITATION_ROUNDS.length}. You type:`, `“${r.q}”`)
    s.sfx('pc_on')
    await say(s, `A: ${r.a}`)
    await say(s, `B: ${r.b}`)
    if (r.follow) {
      await say(s, 'You type a follow-up:', `“${r.follow.q}”`)
      await say(s, `A: ${r.follow.a}`)
      await say(s, `B: ${r.follow.b}`)
    }
    const k = await s.choice('Which one is the person?', ['A is the person', 'B is the person', 'I can’t tell'], { cancelIndex: 2 })
    const pick = k === 0 ? 'A' : k === 1 ? 'B' : '?'
    // a pick on a round that gives something to go on: why?
    let reason: number | undefined
    if (pick !== '?' && r.why) reason = await s.choice('Why?', r.why.options, { cancelIndex: r.why.options.length - 1 })
    const v = judge(r, pick, reason)
    if (v === 'right') right++
    if (v === 'unsure') unsure++
    if (v === 'lucky') lucky++
    s.sfx(v === 'wrong' ? 'bump' : 'select')
    const head = v === 'wrong' ? 'A light comes on over the other teleprinter.'
      : pick === '?' ? (r.settles ? 'Fair. Though there was something to go on.' : 'Fair. Nothing there settled it.')
        : v === 'right' ? 'A light comes on over the right teleprinter.' : 'A light comes on over the right teleprinter. Luckily.'
    await say(s, head, ...r.reveal)
  }
  s.setFlag(TU.played)
  s.setFlag(TU.score, right)
  const tail = (lucky ? `, ${lucky} lucky` : '') + (unsure ? `, ${unsure} left open` : '')
  await say(s, `You judged ${right} of ${IMITATION_ROUNDS.length} soundly${tail}.`)
  s.face('tu_turing', 'player')
  await line(s, TURING, right >= 4 ? 'Well judged. Though notice what you had to go on.' : 'Not easy, is it? Notice what you had to go on.',
    'Fluent answers aren’t proof of a person. Neither are pauses,\for slips, or a straight “no”. Each can be imitated.',
    'In my paper I guessed that by about the year 2000, an average\finterrogator would do no better than 70 per cent in five minutes.',
    'You can’t be inside another’s head. That way lies solipsism.\fSo we keep the polite convention that everyone thinks.',
    'The game asks only whether a machine’s answers would earn\fit the same courtesy.')
  await s.unlockPage('build_imitation')
})

def('tu.turing', async (s) => {
  s.face('self', 'player')
  if (s.flag(TU.beaten)) {
    return eggLine(s, 'tu_after', [
      [`${TURING}: Thank you for the game. Come back whenever you like.`, 'There are always more questions.'],
      [`${TURING}: I still haven’t decided what you are.`, 'I find I don’t mind.'],
    ])
  }
  if (!s.flag(TU.played)) return line(s, TURING, 'The teleprinters first, I think. Judge a few rounds.', 'Then, if you like, a game of a different sort.')
  if (s.flag(TU.lost)) await line(s, TURING, 'Back for another round? Good. Ask more questions this time.')
  else if (s.flag(TU.asked)) await line(s, TURING, 'Ready for a game of a different sort?')
  else {
    await line(s, TURING, 'Now. One question of my own, before we play.')
    await line(s, TURING, 'Are you sure you’re the human here?')
    const k = await s.choice('Are you sure?', ['Yes', 'I think so', '...'], { cancelIndex: 2 })
    s.setFlag(TU.asked, k + 1)
    await line(s, TURING, k === 0 ? 'Then you’ll know how hard it is to show me.' : k === 1 ? 'An honest answer. Most people only think so.' : 'Hm. A fair reply, too.',
      'My team plays the same game. Each comes out looking\flike something it isn’t. Its looks are not evidence.')
    if (!s.hasItem('question_card')) {
      await line(s, TURING, 'Take this. A card of plain questions.', 'Ask one of them, in battle, and see what answers.')
      await s.giveItem('question_card', 1)
    }
  }
  if (!(await s.yesNo('Play Turing’s game?'))) return line(s, TURING, 'Whenever you’re ready. I’ll be here.')
  // the first battle spells the rule's fix out (panel and captions); a rematch does not (STAGE7_CRITIQUE P-1)
  const first = !s.flag(TU.lost)
  const r = await s.trainerBattle('pg_turing', { scriptWhiteOut: true, ...(first ? { arena: imitationArena(true) } : {}) })
  if (r.outcome !== 'win') {
    s.setFlag(TU.lost)
    await line(s, TURING, 'A good game. You were nearly there.', 'Ask before you trust what you see.')
    await s.whiteOut()
    return
  }
  s.setFlag(TU.beaten)
  s.resumeMapMusic()
  await line(s, TURING, 'Thank you for the game. You asked before you believed.', 'That is the whole of it, really.')
})

def('tu.books', (s) => eggLine(s, 'tu_books', [
  ['Mathematics, mostly. A thick folder of papers on computable\fnumbers, worn soft at the corners.'],
  ['A shelf of notebooks on how leopards might get their spots.', 'Patterns from simple rules, the label says.'],
  ['A paper titled “Intelligent Machinery”. A pencilled note:\f“Machines that learn, as children do.”'],
]))
def('tu.window', (s) => say(s, 'Outside the window, the paused board, silver and still.', 'The study was here first. The board was built around it.'))
def('tu.chalkboard', (s) => say(s, 'A chalkboard: a long sum, a short machine table of states,\fand in the corner, a little drawing of two teleprinters.'))
def('tu.clock', (s) => say(s, 'The clock ticks a little loudly. It runs a little fast.', 'He seems to like that.'))
def('tu.desk', (s) => say(s, 'A desk: a chessboard drawn on paper, and rules for a\fchess program written out by hand, to be worked with a pencil.'))
def('tu.globe', (s) => say(s, 'A globe, spun so many times the oceans have worn pale.'))
