import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Ice lake / snow cave: the frozen-over stretches of Highway 401 where the ice puzzles are.
// Quiet and crystalline. E dorian (the bright C# of the A chord is the frost), 3/4 at 88.
// A music-box tune over tine arpeggios, a soft held bass, only glass ticks and the wind.
// 2-bar intro (tines alone), then A (8, half cadence on Bm) B (8, A -> Em) A' (8, flute
// over 16th shimmer) C (8, deeper ice: F#m Bm, half cadence on Bm into the loop).

const BT = 144
const I = 'Em | A'
const A = 'Em | A | Em | Bm | G | D | A | Bm'
const B = 'G | D | Em | A | G | D | A | Em'
const C = 'F#m | Bm | G | D | F#m | Bm | A | Bm'

const MEL_I = '-:2. | -:4 C#6:4 E6:4'
const melA = `E5:8 B5:8 E6:4 D6:8 B5:8 | C#6:4. B5:8 A5:4 | G5:8 B5:8 E6:4 F#6:8 E6:8 | D6:4. C#6:8 B5:4 |
  D6:4 B5:8 A5:8 G5:4 | F#5:4 A5:4 D6:4 | E6:4. C#6:8 A5:4 | F#5:2.`
const melB = `D6:2 B5:4 | A5:2 F#5:4 | G5:4 B5:4 E6:4 | C#6:2. |
  B5:4. A5:8 G5:4 | F#5:4. E5:8 D5:4 | E5:4 A5:4 C#6:4 | B5:2.`
const melC = `A5:4 C#6:4 F#6:4 | F#6:4. D6:8 B5:4 | D6:4 B5:4 G5:4 | A5:2. |
  C#6:4. A5:8 F#5:4 | B5:4 D6:4 F#6:4 | E6:4. C#6:8 A5:4 | B5:2.`

// almost nothing: a glass tick on 1, two on 3, the wind at each phrase
const ice = 'gl:4 -:4 gl:8 gl:8'
const dr8 = `wd:4 -:4 gl:8 gl:8 (${ice})x7`

export const ice_lake: SongDef = {
  id: 'ice_lake',
  title: 'Ice Lake',
  mood: 'quiet, crystalline: frozen water, snow caves, ice puzzles',
  key: 'E dorian',
  bpm: 88,
  sig: [3, 4],
  gain: 0.9,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.2 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'tine' }, w: { inst: 'basssoft' }, n: { gain: 0.6 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { barTicks: BT, center: 'G4', v: 8, mel: MEL_I }),
    w: bassLine(I, 'hold', { barTicks: BT, center: 'A2', v: 9 }),
    n: `wd:2. | ${ice}`,
  },
  loop: {
    p1: `@musicbox ${melA} | ${melB} | @flute ${melA} | @musicbox ${melC}`,
    p2: `${comp(A, 'up8', { barTicks: BT, center: 'G4', v: 9, mel: melA })} | ${comp(B, 'waltz', { barTicks: BT, center: 'G4', v: 8, mel: melB })} | ${comp(A, 'up16', { barTicks: BT, center: 'G4', v: 7, mel: melA })} | ${comp(C, 'roll68', { barTicks: BT, center: 'F#4', v: 8, mel: melC })}`,
    w: `${bassLine(A, 'hold', { barTicks: BT, center: 'A2', v: 10 })} | ${bassLine(B, 'waltz', { barTicks: BT, center: 'A2', v: 9 })} | ${bassLine(A, 'hold', { barTicks: BT, center: 'A2', v: 10 })} | ${bassLine(C, 'hold', { barTicks: BT, center: 'A2', v: 10 })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${dr8}`,
  },
}
