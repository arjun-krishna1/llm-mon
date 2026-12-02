// Turing's imitation game (CONTENT-S7A): the rounds as data (pure; tested in __tests__/postgameMath.test.ts).
//
// Turing, "Computing Machinery and Intelligence" (Mind, 1950): an interrogator types questions to two hidden players and
// must say which is the person and which the machine. The paper's sample exchange has one witness answer every question
// (a sonnet declined, a sum given after a pause and wrong by a hundred, a chess problem answered "R-R8 mate"); here those
// answers are split between the two teleprinters, and the rest is written for the game (the room's credit card says so).
//
// The lesson is in the judging (STAGE7_CRITIQUE P-2): one short answer seldom settles it. Fluent verse, a pause, a slip, a
// typo or a straight "no" can all be imitated, so on those rounds "I can't tell" is the sound verdict. Some rounds do give
// something to go on: a follow-up the machine fumbles (it forgets what it said a moment ago, or dodges a question about the
// conversation itself). There a pick is judged by its REASON: the right teleprinter for a reason that would not hold up is
// luck, not judgement.

export interface ImitationRound {
  /** what you type (a follow-up, when there is one, is typed after both answers) */
  q: string
  a: string
  b: string
  follow?: { q: string; a: string; b: string }
  /** which hidden player is the person */
  person: 'A' | 'B'
  /** whether anything in the round settles it; when not, "I can't tell" is the sound verdict */
  settles: boolean
  /** "Why?" for a pick: the reasons offered, and which one holds up (only on a round that settles) */
  why?: { options: string[]; sound: number }
  /** after the verdict (the room's voice, not Turing's) */
  reveal: string[]
}

export const IMITATION_ROUNDS: ImitationRound[] = [
  {
    q: 'Please write me a sonnet on the subject of the Forth Bridge.',
    a: 'Count me out on this one. I never could write poetry.',
    b: 'Red steel strides the firth on cantilever knees;\fthe trains stitch Fife to Lothian through the breeze.',
    person: 'A',
    settles: false,
    reveal: ['A was the person. B, the machine, wrote verse on demand.', 'But a machine can decline a sonnet too. Verse, or no\fverse: neither one settles it.'],
  },
  {
    q: 'Add 34957 to 70764.',
    a: '(A pause of about thirty seconds.) 105621.',
    b: '105721.',
    person: 'B',
    settles: false,
    reveal: ['B was the person, with a pencil. A was the machine.', 'It paused, and it got the sum wrong: the true answer is\f105721. A machine can be slow, and wrong, on purpose.'],
  },
  {
    q: 'What did you have for breakfast?',
    a: 'porridge i think? its early, ask me later',
    b: 'Toast and marmalade. Far too much coffee.',
    follow: { q: 'Sorry, what did you just say you had?', a: 'porridge. still early', b: 'Eggs, I said. Didn’t I?' },
    person: 'A',
    settles: true,
    why: { options: ['A’s typos', 'B changed its answer', 'B sounded too polished'], sound: 1 },
    reveal: ['A was the person, typos and all. B was the machine.', 'It lost track of what it had said a moment before.\fThe typos never told you anything.'],
  },
  {
    q: 'Which of my questions so far did you like best?',
    a: 'I like all questions equally! Ask me another one.',
    b: 'The sonnet one, I think. I still couldn’t write it.',
    person: 'B',
    settles: true,
    why: { options: ['A was too cheerful', 'B remembered the conversation', 'B sounded modest'], sound: 1 },
    reveal: ['B was the person. A was the machine.', 'A question about the conversation itself, and A had\fnothing to say about it. B did.'],
  },
  {
    q: 'Are you a machine?',
    a: 'No. Are you?',
    b: 'No. Are you?',
    person: 'A',
    settles: false,
    reveal: ['A was the person. B was the machine.', 'The same answer, word for word. Asking it outright settles\fnothing: either could say either.'],
  },
]

export type Verdict = 'right' | 'wrong' | 'unsure' | 'lucky'

/**
 * The judge's verdict on one round. pick: A, B or "can't tell"; reason: the index of the reason given for a pick (on a
 * round that settles). On a round that settles nothing, "can't tell" is right and a correct pick is luck; on one that
 * settles, a correct pick is right only with the reason that holds up, and "can't tell" is honest but missed something.
 */
export function judge(r: ImitationRound, pick: 'A' | 'B' | '?', reason?: number): Verdict {
  if (pick === '?') return r.settles ? 'unsure' : 'right'
  if (pick !== r.person) return 'wrong'
  if (!r.settles) return 'lucky'
  return r.why && reason === r.why.sound ? 'right' : 'lucky'
}
