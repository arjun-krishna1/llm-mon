import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Palo Alto: the university town. Warm, bright, a little studious. Bb major, 100 bpm.
// A 2-bar clock-tower chime (four bell quarters) opens; the tune climbs a Bb triad in
// tidy question/answer phrases over Alberti 8ths (the "practice-room" texture).
// A (8) B (8, the brighter refrain, half cadence on F7) A' (8, flute + held counter-line)
// C (8, the library: a walking bass under a calmer line, back home via F -> Bb).

const I = 'Bb:2 F:2 | F:2 Bb:2'
const A = 'Bb | Gm | Eb | F | Bb | Dm Gm | Cm F | Bb'
const B = 'Eb | F | Dm | Gm | Eb | F | Cm | F7'
const C = 'Gm | Dm | Eb | Bb | Cm | Gm | Eb F | Bb'

// the chime: D Bb C F, then F C D Bb (bell quarters)
const CHIME = '@bell v11 D5:4 Bb4:4 C5:4 F4:4 | F4:4 C5:4 D5:4 Bb4:4'

const melA = `F4:4 Bb4:8 C5:8 D5:4 F5:4 | G5:4. F5:8 D5:4 Bb4:4 | Eb5:4 G5:8 F5:8 Eb5:4 Bb4:4 | C5:4 D5:8 C5:8 A4:2 |
  F4:4 Bb4:8 C5:8 D5:4 Bb5:4 | A5:4 F5:4 G5:4 D5:4 | Eb5:4 C5:8 Eb5:8 A4:4 C5:4 | Bb4:2. -:4`
const melB = `G5:4. F5:8 Eb5:4 Bb5:4 | A5:4. G5:8 F5:4 C6:4 | F5:4 A5:8 G5:8 F5:4 D5:4 | G5:2 D5:4 Bb4:4 |
  Bb5:4. G5:8 Eb5:4 G5:4 | C6:4. A5:8 F5:4 A5:4 | G5:4 Eb5:8 F5:8 G5:4 C5:4 | A4:4 C5:4 F5:4 Eb5:4`
const melC = `D5:4 Bb4:8 C5:8 D5:4 G5:4 | F5:4 A5:8 G5:8 F5:4 D5:4 | Eb5:8 F5:8 G5:8 Bb5:8 G5:4 Eb5:4 | F5:2 D5:4 Bb4:4 |
  Eb5:4 G5:8 F5:8 Eb5:4 C5:4 | D5:4 G5:8 F5:8 D5:4 Bb4:4 | Bb4:4 Eb5:4 C5:4 F5:4 | D5:2. -:4`

// A': a held counter-line under the tune (chord tones, below the melody)
const counterA = '@harm50 v9 D4:2 F4:2 | Bb4:2 G4:2 | G4:2 Eb4:2 | A4:2 F4:2 | D4:2 F4:2 | F4:2 Bb4:2 | G4:2 F4:2 | D4:2. -:4'

// soft kick, shaker, rim on 3: a pencil tapping on a desk
const desk = 'k:4 hs:8 hs:8 sl:4 hs:8 k:8'
const deskFill = 'k:4 hs:8 hs:8 sl:8 sl:16 sl:16 t:16 t:16 tl:8'
const dr8 = `(${desk})x7 ${deskFill}`
const drC = `(k:4 hs:4 sl:4 hs:4)x7 k:4 hs:4 sl:8 sl:8 t:16 t:16 tl:8`

export const palo_alto: SongDef = {
  id: 'palo_alto',
  title: 'Palo Alto',
  mood: 'warm, bright university town, a little studious',
  key: 'Bb major',
  bpm: 100,
  gain: 0.8,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: CHIME,
    p2: '-:1 | -:1',
    w: 'Bb2:2 F2:2 | F2:2 Bb2:2',
    n: '-:1 | -:2 sl:8 sl:8 t:16 t:16 tl:8',
  },
  loop: {
    p1: `@leadsoft ${melA} | ${melB} | @flute ${melA} | @leadsoft ${melC}`,
    p2: `${comp(A, 'alberti8', { center: 'F4', v: 9, mel: melA })} | ${comp(B, 'up8', { center: 'F4', v: 9, mel: melB })} | ${counterA} | ${comp(C, 'up16', { center: 'F4', v: 7, inst: 'broken', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'Bb2' })} | ${bassLine(B, 'r5', { center: 'Bb2' })} | ${bassLine(A, 'rf', { center: 'Bb2' })} | ${bassLine(C, 'walk', { center: 'Bb2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}

/** Stage 6 (credits medley): the A section and its chart, for quotation. */
export { melA as PALO_ALTO_MEL_A, A as PALO_ALTO_CHART_A }
