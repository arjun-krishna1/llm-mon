import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The Needle's stair (post-game, Seattle): a long climb in the rain towards the Transformer.
// Determined rather than grim: C dorian (the raised 6th, A natural, keeps it hopeful; F major
// is the colour chord), 136 bpm, a busy 16th shaker for the rain and glass drips (`gl`).
// 2-bar intro (`F | Gm`: two rising steps), then
// A (8): the climbing hook (up the triad, a held top note), tine 16ths, octave bass; Gm -> Cm.
// B (8): the long view up, held notes over Alberti 8ths; half cadence on Gm.
// A' (8): the hook on square lead over chip-chord pulses.
// C (8): the stair itself: one up-and-back figure a step higher every bar over a walking
// bass (F, Gm, Bb, Cm), then a landing; half cadence on Gm, Gm -> Cm at the seam.

const I = 'F | Gm'
const A = 'Cm | Bb | F | Gm | Cm | Bb | F Gm | Cm'
const B = 'Eb | F | Gm | Cm | Eb | F | Dm | Gm'
const C = 'F | Gm | Bb | Cm | Eb | F | Gm | Gm'

const MEL_I = 'F5:8 A5:8 C6:4 -:2 | G5:8 Bb5:8 D6:4 -:2'
const melA = `C5:8 Eb5:8 G5:8 C6:8 ~:4 Bb5:8 G5:8 | F5:8 Bb5:8 D6:8 F6:8 ~:4 D6:4 | C6:4. A5:8 F5:4 A5:4 | Bb5:4. G5:8 D5:2 |
  C5:8 Eb5:8 G5:8 C6:8 ~:4 Eb6:4 | D6:4. C6:8 Bb5:4 F5:4 | A5:4 C6:4 Bb5:4 D6:4 | C6:2. -:4`
const melB = `G5:2 Bb5:4 Eb6:4 | C6:2. A5:4 | Bb5:4 D6:4 G6:2 | Eb6:2. C6:4 |
  Bb5:4. G5:8 Eb5:4 G5:4 | A5:4. C6:8 F6:4 C6:4 | D6:4 A5:4 F5:4 A5:4 | Bb5:2 D6:2`
const melC = `F5:8 A5:8 C6:8 A5:8 F5:8 A5:8 C6:4 | G5:8 Bb5:8 D6:8 Bb5:8 G5:8 Bb5:8 D6:4 | Bb5:8 D6:8 F6:8 D6:8 Bb5:8 D6:8 F6:4 | C6:8 Eb6:8 G6:8 Eb6:8 C6:2 |
  Eb6:4. Bb5:8 G5:4 Bb5:4 | A5:4. C6:8 F6:4 C6:4 | D6:4. Bb5:8 G5:4 Bb5:4 | D6:2 Bb5:4 G5:4`

// rain: 16th shaker, a drip on the last 16th, kick and light snare
const rain = 'k:16 hs:16 hs:16 hs:16 sl:16 hs:16 hs:16 gl:16 k:16 hs:16 k:16 hs:16 sl:16 hs:16 hs:16 gl:16'
const fill = 'k:16 hs:16 hs:16 hs:16 sl:16 hs:16 sl:16 sl:16 t:16 t:16 tl:16 tl:16 s:16 s:16 s:16 gl:16'
const dr8 = `wd:16 hs:16 hs:16 hs:16 sl:16 hs:16 hs:16 gl:16 k:16 hs:16 k:16 hs:16 sl:16 hs:16 hs:16 gl:16 (${rain})x6 ${fill}`

export const needle_ascent: SongDef = {
  id: 'needle_ascent',
  title: 'The Needle Stair',
  mood: 'a long climb in the rain, determined and hopeful',
  key: 'C dorian',
  bpm: 136,
  gain: 0.9,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'tine' }, w: { inst: 'bass' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: `@leadsoft ${MEL_I}`,
    p2: comp(I, 'up16', { center: 'Eb4', v: 8, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'q', { center: 'Bb2' }),
    n: `wd:4 hs:16 hs:16 hs:16 gl:16 hs:16 hs:16 hs:16 gl:16 -:4 | ${fill}`,
  },
  loop: {
    p1: `@lead ${melA} | @leadsoft ${melB} | @lead50 ${melA} | @lead ${melC}`,
    p2: `${comp(A, 'up16', { center: 'Eb4', v: 9, inst: 'tine', mel: melA })} | ${comp(B, 'alberti8', { center: 'Eb4', v: 9, inst: 'brokensoft', mel: melB })} | ${comp(A, 'pulse8', { center: 'Eb4', v: 7, inst: 'arpfast', mel: melA })} | ${comp(C, 'up8', { center: 'Eb4', v: 9, inst: 'broken', mel: melC })}`,
    w: `${bassLine(A, 'oct8', { center: 'Bb2' })} | ${bassLine(B, 'rf', { center: 'Bb2' })} | ${bassLine(A, 'oct8', { center: 'Bb2' })} | ${bassLine(C, 'walk', { center: 'Bb2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${dr8}`,
  },
}
