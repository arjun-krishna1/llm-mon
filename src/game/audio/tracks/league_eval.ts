import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Frontier Four, room 3: Li, Evaluation. One idea: a theme and variations in which the
// "temperature" rises. The theme is the greedy choice, the most likely note every time.
// Each variation samples more freely from the same chords: at 0.7 a few notes trade places
// with other chord tones; at 1.2 the line leaps octaves and syncopates; at 1.6 it scatters
// across three octaves in triplets. However hot it gets, every strong beat is still a tone of
// the chord, the chords never change, and the phrase always lands on C#: still musical,
// just less predictable. Then the loop resets to the theme (temperature back to zero).
// C# minor (G# with B#, written C, as the dominant), 112 bpm.
// 1-bar intro, then the theme (8) and three variations (8 each), all G# -> C#m.

const I = 'G#'
const T = 'C#m | A | F#m | G# | C#m | E | F#m G# | C#m'

/** Temperature 0: the theme. */
export const EVAL_THEME = `C#5:4 E5:4 G#5:4. F#5:8 | E5:4 A5:4 C#6:2 | C#6:4. B5:8 A5:4 F#5:4 | G#5:4 C5:4 D#5:2 |
  E5:4 G#5:4 C#6:4. B5:8 | B5:4 G#5:4 E5:2 | A5:4 F#5:4 C5:4 D#5:4 | C#5:2. -:4`
const t07 = `C#5:4 G#5:4 E5:4. F#5:8 | E5:4 C#6:4 A5:2 | C#6:4. B5:8 F#5:4 A5:4 | G#5:4 D#5:4 C5:2 |
  E5:4 G#5:4 E6:4. B5:8 | B5:4 E6:4 G#5:2 | A5:4 C#6:4 C5:4 D#5:4 | C#5:2 G#4:4 C#5:4`
const t12 = `C#5:8 G#5:8 E6:4 C#6:8 G#5:8 E5:8 F#5:8 | A5:8 E5:8 C#6:8 A6:8 E6:4 C#6:4 | F#6:4 C#6:8 B5:8 A5:4 C#5:4 | D#6:8 C6:8 G#5:8 D#5:8 C5:4 G#5:4 |
  G#4:8 C#5:8 E5:8 G#5:8 C#6:4 E6:4 | G#6:4 E6:8 B5:8 G#5:4 B4:4 | C#6:8 A5:8 F#6:8 C#6:8 D#6:8 C6:8 G#5:8 D#5:8 | C#5:4 E5:8 G#5:8 C#6:4 -:4`
const t16 = `C#5:12 G#5:12 E6:12 C#6:8 G#4:8 E5:4 G#6:8 F#6:8 | A6:8 E5:8 -:8 C#6:8 E6:12 C#6:12 A5:12 E5:4 |
  C#6:4 F#5:8 A6:8 F#6:12 C#6:12 A5:12 B5:8 A5:8 | G#5:8 D#6:8 C5:8 G#6:8 D#6:4 C6:4 |
  E6:12 C#6:12 G#5:12 E5:12 G#5:12 C#6:12 E6:4 G#6:4 | B5:8 G#6:8 E5:8 B5:8 G#5:12 B5:12 E6:12 B5:4 |
  F#6:12 C#6:12 A5:12 F#5:4 G#5:12 C6:12 D#6:12 G#6:4 | C#6:4 G#5:4 C#5:2`

// a soft "temperature tick" on the off-beats that gets busier with the heat
const n0 = '(k:4 -:4 sl:4 -:4)x7 k:4 -:4 sl:4 m:8 m:8'
const n1 = '(k:4 m:8 -:8 sl:4 m:8 -:8)x7 k:4 m:8 m:8 sl:4 m:16 m:16 m:16 m:16'
const n2 = '(k:8 m:8 s:8 m:8 k:8 k:8 s:8 m:8)x7 k:8 m:8 s:8 k:8 s:16 s:16 t:16 t:16 tl:8 tl:8'
const n3 = '(k:8 m:16 m:16 s:8 m:16 m:16 k:8 k:8 s:8 m:16 m:16)x7 k:8 m:16 m:16 s:8 k:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:16 s:16'

export const league_eval: SongDef = {
  id: 'league_eval',
  title: 'Room of Evaluation',
  mood: 'a theme and variations, each sampled at a higher temperature; still musical',
  key: 'C# minor',
  bpm: 112,
  gain: 0.9,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'harm50' }, w: { inst: 'bass' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${T} | ${T} | ${T} | ${T}` },
  intro: {
    p1: 'G#4:4 C5:4 D#5:4 G#5:4',
    p2: '-:1',
    w: 'G#2:1',
    n: 'm:8 m:8 m:8 m:8 m:8 m:8 m:16 m:16 m:16 m:16',
  },
  loop: {
    p1: `@leadsoft ${EVAL_THEME} | @lead ${t07} | @lead12 ${t12} | @musicbox ${t16}`,
    p2: [
      comp(T, 'guide', { center: 'G#4', v: 8, inst: 'harm50', mel: EVAL_THEME }),
      comp(T, 'alberti8', { center: 'G#4', v: 8, inst: 'brokensoft', mel: t07 }),
      comp(T, 'up16', { center: 'G#4', v: 8, inst: 'broken', mel: t12 }),
      comp(T, 'pulse8', { center: 'G#4', v: 7, inst: 'arpfast', mel: t16 }),
    ].join(' | '),
    w: [
      bassLine(T, 'rf2', { center: 'A2' }),
      bassLine(T, 'rf', { center: 'A2' }),
      bassLine(T, 'oct8', { center: 'A2' }),
      bassLine(T, 'stride8', { center: 'A2' }),
    ].join(' | '),
    n: `${n0} | ${n1} | ${n2} | ${n3}`,
  },
}
