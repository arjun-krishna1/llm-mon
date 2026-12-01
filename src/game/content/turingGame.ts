// Turing's imitation game (CONTENT-S7A): the rounds as data (pure; tested in __tests__/turingGame.test.ts).
//
// Turing, "Computing Machinery and Intelligence" (Mind, 1950): an interrogator types questions to two hidden players and
// must say which is the person and which the machine. Round 1's question and answer A, and round 2's question and answer
// A, are the paper's own sample exchange (quoted; the paper's arithmetic answer is 105621, the true sum 105721). The rest
// are written for the game. The lesson is in the reveals: fluent text is not proof of a person, and neither are pauses,
// slips or typos; asking "are you a machine?" settles nothing.

export interface ImitationRound {
  q: string
  a: string
  b: string
  /** which hidden player is the person */
  person: 'A' | 'B'
  /** after the reveal (the room's voice, not Turing's) */
  reveal: string[]
}

export const IMITATION_ROUNDS: ImitationRound[] = [
  {
    q: 'Please write me a sonnet on the subject of the Forth Bridge.',
    a: 'Count me out on this one. I never could write poetry.',
    b: 'Red steel strides the firth on cantilever knees;\fthe trains stitch Fife to Lothian through the breeze.',
    person: 'A',
    reveal: ['A was the person. B, the machine, wrote verse on demand.', 'Fluent, quick and rhymed. None of that is proof of a person.'],
  },
  {
    q: 'Add 34957 to 70764.',
    a: '(A pause of about thirty seconds.) 105621.',
    b: '105721.',
    person: 'B',
    reveal: ['B was the person, with a pencil. A was the machine.', 'It paused, and it got the sum wrong: the true answer is\f105721. A machine can be slow, and wrong, on purpose.'],
  },
  {
    q: 'What did you have for breakfast?',
    a: 'porridge i think? its early, ask me later',
    b: 'Toast and marmalade. Far too much coffee.',
    person: 'B',
    reveal: ['B was the person. A was the machine, typos and all.', 'Sloppy spelling is easy to imitate. It isn’t proof either.'],
  },
  {
    q: 'Are you a machine?',
    a: 'No. Are you?',
    b: 'I’d rather not say. Does it matter?',
    person: 'A',
    reveal: ['A was the person. B was the machine.', 'Asking it outright settles nothing. Either could say either.'],
  },
]

/** The judge's verdict on one round: right, wrong, or "can't tell" (never wrong, never right). */
export function judge(r: ImitationRound, pick: 'A' | 'B' | '?'): 'right' | 'wrong' | 'unsure' {
  if (pick === '?') return 'unsure'
  return pick === r.person ? 'right' : 'wrong'
}
