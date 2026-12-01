import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Frontier Four, room 1: Radford, Scale. One idea: it builds like a learning-rate warm-up
// schedule. The same 8-bar progression and the same tune run four times, and each pass the
// note values halve and a layer joins, so the music speeds up without the tempo changing:
//   step 1: whole notes, a held bass and a ticking clock, nothing else;
//   step 2: quarters, a held guide-tone harmony, a half-note bass, a kick on 1;
//   step 3: eighths, Alberti harmony, a root-fifth bass, hats and a backbeat;
//   step 4: eighths on brass over 16th arpeggios, a galloping bass, 16th hats.
// Then it starts again from step 1 (the next run). B major, 120 bpm. 1-bar count-in, then
// 4 x 8 bars, every pass half cadence on F#, F# -> B at the seam.

const I = 'F#'
const S = 'B | G#m | E | F# | B | D#m | E C#m | F#'
const CH = `${S} | ${S} | ${S} | ${S}`

// the same line at four "learning rates": each step starts every bar on the previous step's
// note and fills in between with twice as many
const step1 = 'D#5:1 | D#5:2 B4:2 | G#5:1 | F#5:2 A#5:2 | B5:1 | A#5:2 F#5:2 | G#5:2 G#5:2 | F#5:1'
const step2 = `D#5:4 F#5:4 B5:4 D#5:4 | D#5:4 B4:4 D#5:4 G#5:4 | G#5:4 E5:4 B5:4 G#5:4 | F#5:4 C#5:4 A#5:4 F#5:4 |
  B5:4 F#5:4 D#5:4 F#5:4 | A#5:4 F#5:4 D#5:4 A#5:4 | G#5:4 B5:4 G#5:4 E5:4 | F#5:4 A#5:4 C#6:4 A#5:4`
const step3 = `D#5:8 C#5:8 D#5:8 F#5:8 B5:8 G#5:8 F#5:8 D#5:8 | D#5:8 F#5:8 G#5:8 B5:8 D#6:8 C#6:8 B5:8 G#5:8 |
  G#5:8 F#5:8 E5:8 G#5:8 B5:8 C#6:8 B5:8 G#5:8 | F#5:8 G#5:8 A#5:8 F#5:8 C#6:8 B5:8 A#5:8 F#5:8 |
  B5:8 C#6:8 D#6:8 B5:8 F#5:8 G#5:8 F#5:8 D#5:8 | A#5:8 G#5:8 F#5:8 A#5:8 D#5:8 F#5:8 A#5:8 C#6:8 |
  G#5:8 B5:8 E5:8 G#5:8 C#6:8 B5:8 G#5:8 E5:8 | F#5:8 A#5:8 C#6:8 F#6:8 C#6:8 A#5:8 G#5:8 F#5:8`
const step4 = step3

const tick = 'gl:4 gl:4 gl:4 gl:4'
const n1 = `(${tick})x8`
const n2 = '(k:4 hs:4 -:4 hs:4)x7 k:4 hs:4 sl:8 sl:8 hs:4'
const n3 = '(k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8)x7 k:8 h:8 s:8 k:8 s:16 s:16 t:16 t:16 tl:8 tl:8'
const n4 = 'c:16 h:16 h:16 h:16 s:16 h:16 h:16 h:16 k:16 h:16 k:16 h:16 s:16 h:16 h:16 h:16 (k:16 h:16 h:16 h:16 s:16 h:16 h:16 h:16 k:16 h:16 k:16 h:16 s:16 h:16 h:16 h:16)x6 k:16 h:16 s:16 s:16 s:16 s:16 t:16 t:16 t:16 t:16 tl:16 tl:16 tl:16 tl:16 s:16 s:16'

export const league_scale: SongDef = {
  id: 'league_scale',
  title: 'Room of Scale',
  mood: 'a warm-up schedule: the same tune, faster note values and more layers every pass',
  key: 'B major',
  bpm: 120,
  gain: 0.81,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'harm50' }, w: { inst: 'basssoft' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: CH },
  intro: {
    p1: '-:1',
    p2: '-:1',
    w: 'F#2:1',
    n: tick,
  },
  loop: {
    p1: `@flute ${step1} | @leadsoft ${step2} | @lead ${step3} | @brass ${step4}`,
    p2: [
      '-:1 | -:1 | -:1 | -:1 | -:1 | -:1 | -:1 | -:1',
      comp(S, 'guide', { center: 'D#4', v: 8, inst: 'harm50', mel: step2 }),
      comp(S, 'alberti8', { center: 'D#4', v: 8, inst: 'brokensoft', mel: step3 }),
      comp(S, 'up16', { center: 'D#4', v: 9, inst: 'broken', mel: step4 }),
    ].join(' | '),
    w: [
      bassLine(S, 'hold', { center: 'A2' }),
      bassLine(S, 'rf2', { center: 'A2' }),
      bassLine(S, 'rf', { center: 'A2' }),
      `@bass ${bassLine(S, 'drive16', { center: 'A2' })}`,
    ].join(' | '),
    n: `${n1} | ${n2} | ${n3} | ${n4}`,
  },
}
