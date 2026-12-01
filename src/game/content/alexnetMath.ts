// The 2012 room's training model (Stage 5c, CONTENT-S5C), pure and tested (content/__tests__/alexnetMath.test.ts).
// Qualitative on purpose: the board draws curves, not invented numbers. The only figures shown are the real ones:
// ILSVRC-2012, the winning entry's top-5 test error 15.3% vs 26.2% for the next best (Krizhevsky, Sutskever and
// Hinton 2012). What each factor does is the paper's own account:
//   - two GTX 580 GPUs (3 GB each): the net did not fit on one, so it was split across two; training took about
//     five to six days. A CPU would have been far too slow.
//   - ReLU: a four-layer CNN reached 25% training error on CIFAR-10 about six times faster than with tanh.
//   - dropout: without it the network overfit substantially.
//   - ImageNet: 1.2 million labelled training images in 1,000 classes; 60 million parameters need that much data.

export type Data = 'small' | 'imagenet'
export type Chip = 'cpu' | 'gpu1' | 'gpu2'
export type Act = 'tanh' | 'relu'
export interface Recipe { data: Data; chip: Chip; act: Act; dropout: boolean }

export const DAYS = 7                 // the contest deadline on the board
export const START = 0.995            // top-5 error of a guess among 1,000 kinds
export type Verdict = 'oom' | 'cpu' | 'small' | 'tanh' | 'overfit' | 'win'

export function verdict(r: Recipe): Verdict {
  if (r.chip === 'gpu1') return 'oom'
  if (r.chip === 'cpu') return 'cpu'
  if (r.data === 'small') return 'small'
  if (r.act === 'tanh') return 'tanh'
  if (!r.dropout) return 'overfit'
  return 'win'
}

/** How far training has got by day t (0..1): two GPUs and ReLU reach the end by about day six. */
export function progress(r: Recipe, t: number): number {
  if (r.chip === 'gpu1') return 0
  const speed = (r.chip === 'cpu' ? 1 / 25 : 1) * (r.act === 'tanh' ? 1 / 6 : 1)
  return 1 - Math.exp(-0.6 * speed * t)
}

/** Training-set and held-out (test) top-5 error at day t. */
export function errors(r: Recipe, t: number): { train: number; test: number } {
  const p = progress(r, t)
  const small = r.data === 'small'
  const trainFloor = small ? 0.02 : 0.08
  const testFloor = small ? 0.62 : r.dropout ? 0.153 : 0.2
  const train = START - (START - trainFloor) * p
  let test = START - (START - testFloor) * Math.min(1, p / 0.85)
  // without dropout the held-out error turns back up once the net starts memorising
  if (!r.dropout) test += 0.2 * Math.max(0, p - 0.85) / 0.15
  return { train, test: Math.min(START, test) }
}

/** Points for the board: `n` + 1 samples over the deadline. */
export function curve(r: Recipe, n = 28): Array<{ t: number; train: number; test: number }> {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (DAYS * i) / n
    return { t, ...errors(r, t) }
  })
}

export const FULL: Recipe = { data: 'imagenet', chip: 'gpu2', act: 'relu', dropout: true }
export type Bay = 'data' | 'chips' | 'act' | 'dropout'
export const BAYS: Bay[] = ['data', 'chips', 'act', 'dropout']
/** The 2012 recipe with one ingredient taken out (the run the board labels with a letter). */
export const ABLATION: Record<Bay, Recipe> = {
  data: { ...FULL, data: 'small' },
  chips: { ...FULL, chip: 'cpu' },
  act: { ...FULL, act: 'tanh' },
  dropout: { ...FULL, dropout: false },
}
/** A permutation of the four bays onto the letters A-D, from a 4-digit string like "2031" (letter i = BAYS[perm[i]]). */
export function letterOf(perm: string, bay: Bay): string {
  return 'ABCD'[perm.indexOf(String(BAYS.indexOf(bay)))]
}
export function bayOf(perm: string, letter: string): Bay {
  return BAYS[Number(perm['ABCD'.indexOf(letter)])]
}
export function shuffle(rand: () => number): string {
  const a = [0, 1, 2, 3]
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.join('')
}

/** What each ingredient did (the paper's own account), and what the board shows without it. */
export const BAY_TEXT: Record<Bay, { name: string; did: string[]; shape: string }> = {
  data: {
    name: 'IMAGENET',
    did: ['ImageNet: 1.2 million labelled training photos of 1,000 kinds.\fThe net has 60 million numbers to fit.',
      'Without it, the same net gets 60,000 small pictures of 10 kinds.\fToo few: it memorises them and learns little else.'],
    shape: 'drops fast at first, then stops far above the gold line',
  },
  chips: {
    name: 'THE TWO GPUs',
    did: ['Two GTX 580 graphics cards, 3 GB each, the net split between them.\fTraining took five to six days.',
      'Without them, an ordinary processor does the same sums a few at a\ftime. The same training would take far longer than the contest.'],
    shape: 'has barely moved by the deadline',
  },
  act: {
    name: 'RELU',
    did: ['ReLU: zero below zero, a straight line above. It never flattens\fout on the high side, so the gradient doesn’t fade.',
      'Without it, tanh. In the paper a small net reached the same\ftraining error about six times faster with ReLU.'],
    shape: 'falls steadily but slowly, only about halfway at the deadline',
  },
  dropout: {
    name: 'DROPOUT',
    did: ['Dropout: each training step, half the units are switched off at\frandom, so no unit can lean on another.',
      'Without it, the paper says, the big net overfit substantially:\fit learned the training photos, not the kinds.'],
    shape: 'falls, then turns back up near the end',
  },
}

export const WIN: [string, string] = ['TOP-5 TEST ERROR: 15.3%.', 'The next best entry: 26.2%.\fThe whole field changed course.']
