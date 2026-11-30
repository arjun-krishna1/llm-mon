import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Waterloo: a university / tech town in winter, mid co-op term. Bright, curious, clockwork.
// A mixolydian (the G-natural is the "curious" note: G and Em chords, never a G# anywhere),
// 136 bpm. A staccato tune that pokes at a triad and then the triad a step below,
// music-box 16ths turning like gears, a staccato stride bass, a ticking kit.
// 2-bar intro (D -> Em winding up), then A (8, ends on Em) B (8, legato questions,
// D -> A) A' (8, plucked lead + held counter-line) C (8, the lab: arpeggio climbs, ends on
// Em -> A at the loop seam).

const I = 'D | Em'
const A = 'A | G | D | A | A | G | Bm | Em'
const B = 'D | A | G | D | Bm | F#m | D | A'
const C = 'F#m | D | Bm | G | F#m | D | G | Em'

const MEL_I = '-:2 D5:8 F#5:8 A5:8 D6:8 | B5:8 G5:8 E5:8 G5:8 B5:4 -:4'
const melA = `A5:8 -:8 C#6:8 E6:8 -:8 C#6:8 A5:8 E5:8 | G5:8 -:8 B5:8 D6:8 -:8 B5:8 G5:8 D5:8 | F#5:8 A5:8 D6:8 A5:8 F#5:8 A5:8 E6:8 D6:8 | C#6:4. B5:8 A5:4 E5:4 |
  A5:8 -:8 C#6:8 E6:8 -:8 C#6:8 A5:8 E5:8 | G5:8 -:8 B5:8 D6:8 -:8 B5:8 D6:8 G6:8 | F#6:4. D6:8 B5:4 F#5:4 | G5:4. F#5:8 E5:2`
const melB = `F#5:4. A5:8 D6:4 A5:4 | E6:4. C#6:8 A5:4 E5:4 | D6:4. B5:8 G5:4 B5:4 | A5:2. -:4 |
  D6:4. F#6:8 D6:4 B5:4 | C#6:4. A5:8 F#5:4 A5:4 | F#5:4 A5:4 D6:4 E6:4 | C#6:2. -:4`
const melC = `F#5:8 A5:8 C#6:8 A5:8 F#5:8 A5:8 C#6:8 E6:8 | D6:4. A5:8 F#5:4 A5:4 | B5:8 D6:8 F#6:8 D6:8 B5:8 D6:8 F#6:8 E6:8 | D6:4. B5:8 G5:2 |
  F#5:8 A5:8 C#6:8 A5:8 F#5:8 A5:8 C#6:8 E6:8 | F#6:4. E6:8 D6:4 A5:4 | G5:8 B5:8 D6:8 G6:8 ~:4 D6:4 | E6:4 B5:4 G5:4 E5:4`

// A': held counter-line under the plucked lead (chord tones only)
const counterA = '@harm50 v8 C#5:2 A4:2 | B4:2 D5:2 | A4:2 F#4:2 | E5:2 C#5:2 | C#5:2 A4:2 | B4:2 G4:2 | D5:2 B4:2 | B4:2 G4:2'

// clockwork: kick, metal ticks, a glass tick on the off-beat quarter, rim on 3
const clock = 'k:8 m:8 gl:8 m:8 sl:8 m:8 gl:8 m:8'
const clockFill = 'k:8 m:8 gl:8 m:8 sl:16 sl:16 t:16 t:16 th:16 t:16 tl:8'
const dr8 = `(${clock})x7 ${clockFill}`
const drB = `(k:8 m:8 h:8 m:8 s:8 m:8 h:8 m:8)x7 ${clockFill}`

export const waterloo: SongDef = {
  id: 'waterloo',
  title: 'Waterloo',
  mood: 'a tech/university town in winter: bright, curious, clockwork',
  key: 'A mixolydian',
  bpm: 136,
  gain: 0.98,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.16 },
  channels: { p1: { inst: 'stac' }, p2: { inst: 'tine' }, w: { inst: 'bassstac' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: `@stac ${MEL_I}`,
    p2: comp(I, 'up16', { center: 'F#4', v: 8, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'stride8', { center: 'A2' }),
    n: `(k:8 m:8 gl:8 m:8)x2 | ${clockFill}`,
  },
  loop: {
    p1: `@stac ${melA} | @lead12 ${melB} | @pluck ${melA} | @lead12 ${melC}`,
    p2: `${comp(A, 'up16', { center: 'F#4', v: 9, inst: 'tine', mel: melA })} | ${comp(B, 'pulse8', { center: 'F#4', v: 8, inst: 'arp', mel: melB })} | ${counterA} | ${comp(C, 'alberti8', { center: 'F#4', v: 9, inst: 'brokensoft', mel: melC })}`,
    w: `${bassLine(A, 'stride8', { center: 'A2' })} | @basssoft ${bassLine(B, 'rf', { center: 'A2' })} | @bassstac ${bassLine(A, 'stride8', { center: 'A2' })} | @basssoft ${bassLine(C, 'r5', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${drB}`,
  },
}
