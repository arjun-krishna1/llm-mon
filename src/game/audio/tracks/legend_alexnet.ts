import { bassLine, comp } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { LENET_MOTIF } from './legend_lenet.ts'

// AlexNet, the second of the Three Ancestors, deep in the Cascade Data Centre: the network
// that started the boom in 2012, on two graphics cards. A sibling of legend_lenet (same
// processional brass, chip-chord flicker and glass-tick lights) but bigger: D minor, 84 bpm,
// a heavier kit with timpani rolls and a wind swell like fans spinning up.
// It quotes LENET_MOTIF a tritone lower (A D E | F D), then answers it with the bigger
// version: the same rising 4th and step, but climbing on through the triad to the octave.
// 2-bar intro (the boot chime, now two octaves of the Dm triad), then A (8, the quote and the
// bigger answer, half cadence on A) B (8, the relative-major lift, brass, half cadence on A)
// A' (8, square lead, resolving A7 -> Dm at the seam).

const I = 'Dm | A'
const A = 'Dm | Bb | Gm | A | Dm | Dm | Bb Gm | A'
const B = 'F | C | Bb | F | Gm | Dm | Bb | A'
const A2 = 'Dm | Bb | Gm | A | Dm | Bb | Gm A7 | Dm'

const LENET_IN_D = transpose(LENET_MOTIF, -6) // A4:2 D5:4. E5:8 | F5:2. D5:4
/** The AlexNet motif: LeNet's opening, then on up the triad to the octave. */
export const ALEXNET_MOTIF = 'A4:2 D5:4. E5:8 | F5:4. A5:8 D6:2'

const MEL_I = '@bell D5:16 F5:16 A5:16 D6:16 F6:16 A6:16 D7:8 -:2 | @leadsoft C#5:2 E5:2'
const head = `${LENET_IN_D} | G5:4. A5:8 Bb5:4 D6:4 | C#6:2. A5:4`
const melA = `${head} | ${ALEXNET_MOTIF} | F6:4 D6:4 Bb5:4 D6:4 | C#6:4. D6:8 E6:2`
const melB = `C6:4. A5:8 F5:4 A5:4 | G5:4. C6:8 E6:2 | F6:2 D6:4 Bb5:4 | C6:2. A5:4 |
  Bb5:4. D6:8 G6:2 | F6:4. E6:8 D6:4 A5:4 | D6:4 F6:4 D6:4 Bb5:4 | C#6:2 E6:2`
const melA2 = `${head} | D5:4 F5:4 A5:4 D6:4 | F6:2 D6:2 | Bb5:4 D6:4 C#6:4 E6:4 | D6:2. -:4`

// the machine room: a heavy kick, glass-tick lights, a rim on 3; timpani rolls into phrases
const lab = 'kk:8 gl:8 m:8 gl:8 sl:8 gl:8 m:8 gl:8'
const roll = 'kk:8 gl:8 m:8 gl:8 tl:16 tl:16 tl:16 tl:16 t:16 t:16 tl:16 tl:16'
const dr8 = `c:8 gl:8 m:8 gl:8 sl:8 gl:8 m:8 gl:8 (${lab})x6 ${roll}`
const march = 'kk:8 gl:8 s:8 gl:8 kk:8 kk:8 s:8 gl:8'
const drB = `c:8 gl:8 s:8 gl:8 kk:8 kk:8 s:8 gl:8 (${march})x6 ${roll}`

export const legend_alexnet: SongDef = {
  id: 'legend_alexnet',
  title: 'AlexNet',
  mood: 'a legendary encounter: LeNet\'s sibling, bigger, louder, deeper in the machine',
  key: 'D minor',
  bpm: 84,
  gain: 0.9,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'brass' }, p2: { inst: 'arpfast' }, w: { inst: 'basslong' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A2}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up16', { center: 'F4', v: 7, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'hold', { center: 'A2' }),
    n: `wd:4 gl:16 gl:16 gl:16 gl:16 -:2 | ${roll}`,
  },
  loop: {
    p1: `@brass ${melA} | ${melB} | @lead50 ${melA2}`,
    p2: `${comp(A, 'pulse8', { center: 'F4', v: 7, inst: 'arpfast', mel: melA })} | ${comp(B, 'alberti8', { center: 'F4', v: 9, inst: 'brokensoft', mel: melB })} | ${comp(A2, 'up16', { center: 'F4', v: 8, inst: 'tine', mel: melA2 })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'oct8', { center: 'A2' })} | ${bassLine(A2, 'rf', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8}`,
  },
}
