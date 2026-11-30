import { bassLine } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The labs' pause meeting (Waterloo): delegates from every lab at one table, running a stop drill.
// Sober, hopeful, restrained. F# major (E# is written F), 66 bpm. A three-part chorale:
// a hymn-like soprano, a hand-written alto that moves only by chord tones, roots in the
// bass; a soft drum only at the cadences.
// 2-bar intro (B -> C#, alto and bass alone), then A (8, the question, ends C#7 -> F#)
// B (8, the hope: it climbs and stops on a half cadence) A' (8, A again, warmer scoring).

const I = 'B | C#'
const A = 'F# | D#m | B G#m | C# | F# A#m | B | G#m C#7 | F#'
const B = 'B | C# | D#m | A#m | B | F# | G#m | C#'

const MEL_I = '-:1 | -:1'
const melA = `A#5:2 C#6:2 | A#5:2 F#5:2 | D#6:2 B5:2 | C#6:1 |
  A#5:2 C#6:2 | D#6:2. C#6:4 | B5:2 G#5:2 | F#5:1`
const melB = `B5:2 D#6:2 | C#6:2. G#5:4 | A#5:2 D#6:2 | C#6:1 |
  D#6:2 B5:2 | A#5:2 C#6:2 | B5:2. A#5:4 | G#5:1`

// alto: chord tones only, always under the soprano and an octave or more above the bass
const altoI = '@harm50 v8 D#5:2 F#5:2 | F5:2 G#5:2'
const altoA = `@harm50 v8 F#5:2 F#5:2 | F#5:2 D#5:2 | F#5:2 D#5:2 | F5:2 G#5:2 |
  F#5:2 F5:2 | F#5:2 D#5:2 | D#5:2 F5:2 | C#5:2 A#4:2`
const altoB = `@harm50 v8 D#5:2 F#5:2 | F5:2 F5:2 | F#5:2 A#5:2 | F5:2 C#5:2 |
  F#5:2 D#5:2 | F#5:2 F#5:2 | D#5:2 D#5:2 | F5:1`

// a soft drum on each phrase's first bar, a timpani-ish roll into the cadence
const dr8 = 'k:1 | -:1 | -:1 | -:2 tl:4 -:4 | k:1 | -:1 | -:1 | -:2 tl:8 tl:8 tl:4'

export const pause_meeting: SongDef = {
  id: 'pause_meeting',
  title: 'The Pause Meeting',
  mood: "the labs' meeting: sober, hopeful, restrained; a chorale",
  key: 'F# major',
  bpm: 66,
  gain: 0.82,
  echo: { beats: 1, feedback: 0.12, wet: 0.14 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'harm50' }, w: { inst: 'basssoft' }, n: { gain: 0.55 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: altoI,
    w: bassLine(I, 'hold', { center: 'A2', v: 10 }),
    n: '-:1 | -:2 tl:8 tl:8 tl:4',
  },
  loop: {
    p1: `@flute ${melA} | ${melB} | @leadsoft ${melA}`,
    p2: `${altoA} | ${altoB} | ${altoA}`,
    w: `${bassLine(A, 'hold', { center: 'A2', v: 11 })} | ${bassLine(B, 'rf2', { center: 'A2', v: 11 })} | ${bassLine(A, 'hold', { center: 'A2', v: 11 })}`,
    n: `${dr8} | ${dr8} | ${dr8}`,
  },
}
