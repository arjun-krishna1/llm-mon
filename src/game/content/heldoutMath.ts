// The institute's held-out bench (CONTENT-S7A): pure data and scoring for institute.ts, tested in
// __tests__/heldoutMath.test.ts.
//
// Two models were trained on the same cards. One learned the rule; one memorised the cards. You pick three cards from a
// pile to test them on. A card is SEEN (it was a training card), NEAR (a training card reworded: a memoriser still knows
// it, the way near-copies inflate benchmark scores) or NEW (never seen). The memoriser gets SEEN and NEAR right and NEW
// wrong; the learner gets everything right. Only a test of NEW cards measures the difference cleanly.

export type CardKind = 'seen' | 'near' | 'new'
export interface Card { text: string; kind: CardKind }
export interface Task { id: string; title: string; rule: string; train: string[]; pile: Card[] }

export const TASKS: Task[] = [
  {
    id: 'plural', title: 'PLURALS', rule: 'add S, or ES after S, X or SH',
    train: ['CAT: CATS', 'BOX: BOXES', 'DOG: DOGS', 'BUS: BUSES'],
    pile: [{ text: 'CAT', kind: 'seen' }, { text: 'BOX', kind: 'seen' }, { text: 'A DOG', kind: 'near' }, { text: 'THE BUS', kind: 'near' }, { text: 'FOX', kind: 'new' }, { text: 'WISH', kind: 'new' }, { text: 'HAT', kind: 'new' }],
  },
  {
    id: 'sum', title: 'SUMS', rule: 'add the two numbers',
    train: ['2+3: 5', '4+1: 5', '5+2: 7', '3+3: 6'],
    pile: [{ text: '2+3', kind: 'seen' }, { text: '4+1', kind: 'seen' }, { text: '2 + 3', kind: 'near' }, { text: 'two plus three', kind: 'near' }, { text: '6+2', kind: 'new' }, { text: '7+1', kind: 'new' }, { text: '5+4', kind: 'new' }],
  },
  {
    id: 'reverse', title: 'BACKWARDS', rule: 'spell the word backwards',
    train: ['CAT: TAC', 'DOG: GOD', 'SUN: NUS', 'MAP: PAM'],
    pile: [{ text: 'DOG', kind: 'seen' }, { text: 'SUN', kind: 'seen' }, { text: 'dog', kind: 'near' }, { text: 'MAP!', kind: 'near' }, { text: 'FISH', kind: 'new' }, { text: 'BIRD', kind: 'new' }, { text: 'STAR', kind: 'new' }],
  },
]

export const TEST_SIZE = 3

export interface Verdict { memoriser: number; learner: number; leaked: number; kind: 'blind' | 'leaky' | 'clean' }
/** Score both models on the chosen cards and say what the test can show. */
export function runTest(cards: Card[]): Verdict {
  const memoriser = cards.filter((c) => c.kind !== 'new').length
  const learner = cards.length
  const leaked = cards.filter((c) => c.kind !== 'new').length
  const kind = leaked === cards.length ? 'blind' : leaked > 0 ? 'leaky' : 'clean'
  return { memoriser, learner, leaked, kind }
}

/** A stable shuffle of a pile by a seed (a different order each visit). */
export function shuffled<T>(xs: T[], seed: number): T[] {
  const out = [...xs]
  let h = seed >>> 0 || 1
  for (let i = out.length - 1; i > 0; i--) {
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0
    const j = h % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
