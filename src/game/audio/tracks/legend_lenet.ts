import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// LeNet, one of the Three Ancestors, in the Ontario snowfields: the first network that read
// handwriting. Old and dignified, with the sparkle of a 1990s computer lab (a boot chime,
// fast chip-chord flicker, a tine "screen" shimmer). G# minor (D# / D#7 only where they lead
// home), 86 bpm.
// 2-bar intro (the boot chime), then A (8, a slow processional tune, D#7 -> G#m)
// B (8, the relative-major lift, half cadence on D#) A' (8, square lead over tine 16ths).
// battle_legend.ts reuses LENET_MOTIF a fifth higher.

const I = 'G#m | D#'
const A = 'G#m | E | C#m | D# | G#m | B | C#m D#7 | G#m'
const B = 'E | B | C#m | G#m | E | B | C#m | D#'

/** The LeNet motif: a rising fourth, a held fifth, a step above; then down the triad. */
export const LENET_MOTIF = 'D#5:2 G#5:4. A#5:8 | B5:2. G#5:4'

const MEL_I = '@bell G#5:8 B5:8 D#6:8 G#6:8 -:2 | @leadsoft G5:2 A#5:2'
const melA = `${LENET_MOTIF} | E5:4. F#5:8 G#5:4 C#6:4 | A#5:2. G5:4 |
  D#5:2 G#5:4. B5:8 | D#6:2. C#6:8 B5:8 | C#6:4 G#5:4 A#5:4 G5:4 | G#5:2. -:4`
const melB = `G#5:4. B5:8 E6:2 | D#6:4. C#6:8 B5:2 | C#6:4. B5:8 G#5:4 E5:4 | D#5:2 G#5:4 B5:4 |
  E6:4. C#6:8 B5:4 G#5:4 | F#6:4. D#6:8 B5:4 F#5:4 | E6:4 C#6:4 G#5:4 E5:4 | G5:2 A#5:2`

// the lab: a soft kick, glass ticks like a disk light, a rim on 3
const lab = 'k:8 gl:8 m:8 gl:8 sl:8 gl:8 m:8 gl:8'
const labFill = 'k:8 gl:8 m:8 gl:8 sl:16 sl:16 t:16 t:16 tl:8 gl:8'
const dr8 = `(${lab})x7 ${labFill}`

export const legend_lenet: SongDef = {
  id: 'legend_lenet',
  title: 'LeNet',
  mood: 'a legendary encounter: old, dignified, a 1990s-computer-lab sparkle',
  key: 'G# minor',
  bpm: 86,
  gain: 0.92,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'brass' }, p2: { inst: 'arpfast' }, w: { inst: 'basslong' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up16', { center: 'G4', v: 7, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'hold', { center: 'A2' }),
    n: `gl:16 gl:16 gl:16 gl:16 -:4 -:2 | ${labFill}`,
  },
  loop: {
    p1: `@brass ${melA} | @leadsoft ${melB} | @lead50 ${melA}`,
    p2: `${comp(A, 'pulse8', { center: 'G4', v: 7, inst: 'arpfast', mel: melA })} | ${comp(B, 'alberti8', { center: 'G4', v: 9, inst: 'brokensoft', mel: melB })} | ${comp(A, 'up16', { center: 'G4', v: 8, inst: 'tine', mel: melA })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'rf2', { center: 'A2' })} | ${bassLine(A, 'rf', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8}`,
  },
}
