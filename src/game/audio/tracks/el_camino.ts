import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// El Camino Real: the old royal road, now a long boulevard. Driving and adventurous.
// A major, 144 bpm. Straight 8th bass that never lets up, a dotted "horse-step" pickup
// (E:8. E:16) on every A phrase, and a brass bridge in the relative minor.
// 2-bar intro (bass and drums roll in), then A (8) B (8, the refrain, E7 -> A)
// A' (8, the hook over a held counter-line) C (8, brass, F#m: the long open stretch).

const I = 'A | E'
const A = 'A | E | F#m | D | A | E | D E | A'
const B = 'D | E | C#m | F#m | D | E | Bm | E7'
const C = 'F#m | D | A | E | F#m | D | Bm E | A'

const MEL_I = '-:1 | -:2 B4:8. B4:16 E5:8 G#5:8'
const melA = `A5:8. E5:16 A5:8 B5:8 C#6:4 A5:4 | B5:4. G#5:8 E5:4 B4:4 | C#6:8. C#6:16 A5:8 F#5:8 A5:4 C#6:4 | D6:4 F#6:8 E6:8 D6:4 A5:4 |
  E5:8. E5:16 A5:8 B5:8 C#6:4 E6:4 | E6:4. B5:8 G#5:4 E5:4 | F#5:8 A5:8 D6:8 A5:8 G#5:8 B5:8 E6:8 B5:8 | A5:2. -:8 E5:8`
const melB = `F#5:4 A5:4 D6:4. E6:8 | E6:4 B5:4 G#5:4. B5:8 | C#6:4 G#5:4 E5:4. G#5:8 | A5:4. G#5:8 F#5:2 |
  F#5:4 A5:4 D6:4 F#6:4 | E6:4. B5:8 G#5:4 B5:4 | D6:4. C#6:8 B5:4 F#5:4 | G#5:4 B5:4 E6:4 D6:4`
const melC = `C#5:4 F#5:4 A5:2 | A5:4. F#5:8 D5:2 | E5:4 A5:4 C#6:2 | B5:2. G#5:4 |
  A5:4 C#6:4 F#6:2 | F#6:4. E6:8 D6:2 | D6:4 B5:4 B5:4 G#5:4 | A5:2. -:8 E5:8`

// A': held counter-line under the hook (chord tones, below the melody)
const counterA = '@harm50 v9 C#5:2 E5:2 | G#4:2 B4:2 | A4:2 F#4:2 | A4:2 F#4:2 | C#5:2 A4:2 | G#4:2 B4:2 | A4:2 B4:2 | C#5:2. -:4'

// driving: kick on 1 and 3 (+ the "and" of 3), snare 2 and 4, 8th hats
const drive = 'k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8'
const driveFill = 'k:8 h:8 s:8 h:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8 (${drive})x6 ${driveFill}`
const drC = `(k:4 h:8 h:8 s:8 h:8 k:8 o:8)x7 ${driveFill}`

export const el_camino: SongDef = {
  id: 'el_camino',
  title: 'El Camino Real',
  mood: 'driving, adventurous boulevard route',
  key: 'A major',
  bpm: 144,
  gain: 1.0,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'arp' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: '-:1 | -:1',
    w: bassLine(I, 'drive8', { center: 'A2' }),
    n: 'k:8 h:8 h:8 h:8 k:8 h:8 h:8 h:8 | k:8 h:8 s:8 h:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:16 s:16',
  },
  loop: {
    p1: `${melA} | ${melB} | ${melA} | @brass ${melC} @lead`,
    p2: `${comp(A, 'pulse8', { center: 'F#4', v: 9, mel: melA })} | ${comp(B, 'alberti8', { center: 'E4', v: 9, inst: 'broken', mel: melB })} | ${counterA} | ${comp(C, 'up8', { center: 'E4', v: 9, inst: 'broken', mel: melC })}`,
    w: `${bassLine(A, 'drive8', { center: 'A2' })} | ${bassLine(B, 'drive16', { center: 'A2' })} | ${bassLine(A, 'drive8', { center: 'A2' })} | ${bassLine(C, 'oct8', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}
