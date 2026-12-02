import { bassLine } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The debate hall at the Menlo Evaluations Institute (post-game): two researchers argue the
// open question, each steel-manned, and nobody is declared right. Two voices of exactly
// equal weight: the same instrument, the same level, panned to opposite sides, no echo on
// either, the same number of notes and the same time speaking; each answers the other's
// line turned upside down. B dorian (G# natural, E major the colour chord), 104 bpm.
// 2-bar intro (`Bm | F#m`: a gavel and the bass), then
// A (8): two-bar statements, one voice at a time (left, right, left, right); half cadence.
// B (8): the exchanges shorten to a bar each; half cadence.
// C (8): both at once in contrary motion (one rises while the other falls), never crossing,
// meeting on the half cadence in an open fourth on F#m: neither wins. F#m -> Bm at the seam.

const I = 'Bm | F#m'
const A = 'Bm | A | E | Bm | D | A | E | F#m'
const B = 'Bm | E | D | A | Bm | E | D | F#m'
const C = 'D | A | Bm | F#m | D | A | E | F#m'

/** Voice 1 (left). Rests where voice 2 speaks. */
export const DEBATE_V1 = `F#5:4 B5:4 D6:4 C#6:4 | A5:4 E5:4 C#5:2 | -:1 | -:1 |
  A5:4 D6:4 F#6:4 E6:4 | C#6:4 A5:4 E5:2 | -:1 | -:1 |
  D6:8 C#6:8 B5:4 F#5:4 B5:4 | -:1 | F#6:8 E6:8 D6:4 A5:4 D6:4 | -:1 |
  F#6:4 D6:4 B5:4 F#5:4 | -:1 | D6:4 A5:4 F#5:4 D5:4 | -:1 |
  F#5:4 A5:4 D6:4 F#6:4 | E6:4 C#6:4 A5:4 E5:4 | D5:4 F#5:4 B5:4 D6:4 | C#6:4 A5:4 F#5:4 C#5:4 |
  A5:4 F#5:4 D5:4 F#5:4 | E5:4 A5:4 C#6:4 E6:4 | B5:4 G#5:4 E5:4 G#5:4 | C#6:2 F#5:2`
/** Voice 2 (right): the same shapes, upside down. */
export const DEBATE_V2 = `-:1 | -:1 | G#5:4 E5:4 B4:4 E5:4 | D5:4 F#5:4 B5:2 |
  -:1 | -:1 | B5:4 G#5:4 E5:4 G#5:4 | F#5:4 A5:4 C#6:2 |
  -:1 | E5:8 G#5:8 B5:4 E6:4 B5:4 | -:1 | A4:8 C#5:8 E5:4 A5:4 E5:4 |
  -:1 | E5:4 G#5:4 B5:4 E6:4 | -:1 | F#5:4 A5:4 C#6:4 F#6:4 |
  D5:4 A4:4 F#4:4 D4:4 | C#4:4 E4:4 A4:4 C#5:4 | B4:4 F#4:4 D4:4 B3:4 | A3:4 C#4:4 F#4:4 A4:4 |
  F#4:4 A4:4 D5:4 A4:4 | C#5:4 A4:4 E4:4 C#4:4 | E4:4 G#4:4 B4:4 E5:4 | F#4:2 C#5:2`

const hall = 'k:4 hs:4 sl:4 hs:4'
const turn = 'k:4 hs:4 sl:4 ka:8 ka:8'
const dr8 = `(${hall} ${hall} ${hall} ${turn})x2`

export const debate_hall: SongDef = {
  id: 'debate_hall',
  title: 'The Debate Hall',
  mood: 'two voices of equal weight, alternating; neither wins',
  key: 'B dorian',
  bpm: 104,
  gain: 0.78,
  channels: {
    p1: { inst: 'harm50', pan: -0.45, echo: 0, gain: 1.5 },
    p2: { inst: 'harm50', pan: 0.45, echo: 0, gain: 1.5 },
    w: { inst: 'basssoft' },
    n: { gain: 0.6 },
  },
  chords: { intro: I, loop: `${A} | ${B} | ${C}` },
  intro: {
    p1: '-:1 | -:1',
    p2: '-:1 | -:1',
    w: bassLine(I, 'rf2', { center: 'A2' }),
    n: 'ka:4 -:4 ka:4 -:4 | ka:8 ka:8 -:4 tl:4 -:4',
  },
  loop: {
    p1: `v12 ${DEBATE_V1}`,
    p2: `v12 ${DEBATE_V2}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'rf', { center: 'A2' })} | ${bassLine(C, 'rf2', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8}`,
  },
}
