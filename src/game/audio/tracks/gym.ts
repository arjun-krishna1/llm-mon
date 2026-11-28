import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Gym interior: focused, a little mysterious, a steady walking pulse to think to.
// B minor (harmonic F#7 only where it resolves to Bm), 100 bpm. Puzzle rooms last minutes,
// so the lead stays soft and mid-register and the texture changes every 8 bars.
// 2-bar intro, then A (8) B (8) A' (8) C (8, sparse Andalusian bridge).

const I = 'Bm | F#7'
const A = 'Bm | G | Em | F#7 | Bm | D | Em F#7 | Bm'
const B = 'G | A | F#m | Bm | Em | A | D | F#'
const C = 'Bm | A | G | F# | Bm | A | G | F#7'

const MEL_I = '-:2 F#4:4 B4:4 | A#4:2 C#5:4 -:4'
const melA = `F#4:4 B4:8 C#5:8 D5:4 F#5:4 | E5:4. D5:8 B4:4 G4:4 | G4:4 B4:8 E5:8 G5:4. F#5:8 | E5:4. C#5:8 A#4:2 |
  F#4:4 B4:8 D5:8 F#5:4. E5:8 | F#5:4 E5:8 D5:8 A4:2 | G4:4 B4:4 A#4:4 C#5:4 | B4:2. -:4`
const melB = `D5:8 B4:8 G4:8 B4:8 D5:4 G5:4 | E5:4. C#5:8 A4:4 E5:4 | F#5:8 C#5:8 A4:8 C#5:8 F#5:4 A5:4 | B5:4. A5:8 F#5:4 D5:4 |
  G5:8 E5:8 B4:8 E5:8 G5:4 B5:4 | A5:4. G5:8 E5:4 C#5:4 | D5:8 F#5:8 A5:8 F#5:8 D5:4 E5:8 F#5:8 | C#5:4 A#4:4 F#4:2`
const melC = `B4:8 -:8 F#4:8 -:8 D5:4 -:4 | C#5:8 -:8 A4:8 -:8 E5:4 -:4 | B4:8 -:8 G4:8 -:8 D5:4 -:4 | A#4:4 C#5:4 F#5:2 |
  D5:4. C#5:8 B4:4 F#4:4 | E5:4. D5:8 C#5:4 A4:4 | G5:4. A5:8 G5:4 D5:4 | C#5:4 E5:4 A#4:4 F#4:4`

// clockwork: soft kick, metallic tick, rim on 3
const tick = 'k:4 m:8 h:8 sl:4 m:8 h:8'
const tickFill = 'k:4 m:8 h:8 sl:8 m:16 m:16 t:16 t:16 tl:8'
const dr8 = `(${tick})x7 ${tickFill}`
const drC = '(k:4 -:8 m:8 -:4 m:8 m:8)x7 k:4 -:8 m:8 sl:16 sl:16 m:16 m:16 m:8 m:8'

export const gym: SongDef = {
  id: 'gym',
  title: 'Inside the Gym',
  mood: 'focused, a little mysterious, walking pulse',
  key: 'B minor',
  bpm: 100,
  gain: 0.85,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { center: 'D4', v: 8, mel: MEL_I }),
    w: bassLine(I, 'rf', { center: 'A2' }),
    n: 'k:4 m:8 h:8 sl:4 m:8 h:8 | k:4 m:8 h:8 sl:8 m:16 m:16 m:8 m:8',
  },
  loop: {
    p1: `${melA} | ${melB} | @flute ${melA} | @leadsoft ${melC}`,
    p2: `${comp(A, 'up8', { center: 'D4', v: 8, mel: melA })} | ${comp(B, 'alberti8', { center: 'E4', v: 8, mel: melB })} | ${comp(A, 'guide', { center: 'D4', v: 9, inst: 'harm50', mel: melA })} | ${comp(C, 'up16', { center: 'D4', v: 7, inst: 'broken', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'rf', { center: 'A2' })} | ${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(C, 'rf2', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}
