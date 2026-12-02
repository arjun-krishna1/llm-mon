import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Turing's study behind the "T" door (post-game): a quiet room, two teleprinters, a clock.
// Warm, gentle and humane, a little like a piano study (an étude over Alberti 8ths), never
// eerie: F major, 72 bpm, flute over soft broken chords, a tick-tock clock on every beat.
// TURING_MOTIF is a question that rises (5 1 2 3 5) and settles (4 3 1); battle_turing
// takes it up as its fugue subject, in D minor.
// 2-bar intro (`Bb | C`: the clock alone, then a soft call), then
// A (8): the motif and its answer; Gm-C -> F.
// B (8): the relative minor, thinking aloud over soft rising 8ths; half cadence on C,
// C -> F at the seam.

const I = 'Bb | C'
const A = 'F | Dm | Bb | C | F | Bb | Gm C | F'
const B = 'Dm | Am | Bb | F | Gm | Dm | Bb | C'

/** The Turing motif: a rising question, then it settles. */
export const TURING_MOTIF = 'C5:4 F5:8. G5:16 A5:4 C6:4 | Bb5:4. A5:16 G5:16 F5:2'

const MEL_I = '-:1 | E5:4. G5:8 C6:2'
export const TURING_MEL_A = `${TURING_MOTIF} | D6:4. C6:8 Bb5:4 F5:4 | G5:4 C6:4 E5:2 |
  C5:4 F5:8. G5:16 A5:4 C6:4 | D6:4 F6:4 D6:4 Bb5:4 | Bb5:4 G5:4 E5:4 G5:4 | F5:2. -:4`
const melB = `A5:4. F5:8 D5:4 F5:4 | E5:4. A5:8 C6:2 | Bb5:4 D6:4 F6:4 D6:4 | C6:2. A5:4 |
  Bb5:4. A5:8 G5:4 D5:4 | F5:4. E5:8 D5:4 A5:4 | D6:4 Bb5:4 F5:4 Bb5:4 | C6:2 E5:4 G5:4`

// the clock: tick, tock (glass tick and a soft rim), a soft kick at the top of each phrase
const clock = 'gl:4 ka:4 gl:4 ka:4'
const phrase = `k:4 ka:4 gl:4 ka:4 (${clock})x7`

export const turing_study: SongDef = {
  id: 'turing_study',
  title: "Turing's Study",
  mood: 'quiet, warm, a study with a ticking clock; gentle and humane',
  key: 'F major',
  bpm: 72,
  gain: 0.79,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.5 } },
  chords: { intro: I, loop: `${A} | ${B}` },
  intro: {
    p1: `@flute ${MEL_I}`,
    p2: `-:1 | ${comp('C', 'alberti8', { center: 'A4', v: 7, inst: 'brokensoft', mel: 'E5:4. G5:8 C6:2' })}`,
    w: bassLine(I, 'rf2', { center: 'A2' }),
    n: `${clock} | ${clock}`,
  },
  loop: {
    p1: `@flute ${TURING_MEL_A} | @leadsoft v11 ${melB}`,
    p2: `${comp(A, 'alberti8', { center: 'A4', v: 8, inst: 'brokensoft', mel: TURING_MEL_A })} | ${comp(B, 'up8', { center: 'A4', v: 7, inst: 'harm50', mel: melB })}`,
    w: `${bassLine(A, 'rf2', { center: 'A2' })} | ${bassLine(B, 'rf2', { center: 'A2' })}`,
    n: `${phrase} | ${phrase}`,
  },
}
