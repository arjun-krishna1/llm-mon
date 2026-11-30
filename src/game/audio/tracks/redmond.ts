import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Redmond: a tidy town across the lake, office parks and a print-shop bustle (the Merge gym
// is a type foundry). G major, 126 bpm. Everything is neat and mechanical: a staccato tune
// that stamps each note twice, a 16th "print head" accompaniment, metal-tick typewriter keys,
// and a bell "carriage return" ding at the end of each A phrase.
// 2-bar intro (two print-head runs), then A (8) B (8, the presses rolling, legato, half
// cadence on D) A' (8, pluck over pulse chords) C (8, the sorting machine: a turning 8th
// figure over a walking quarter bass, D -> G at the seam).

const I = 'C | D'
const A = 'G | Em | C | D | G | Bm | C D | G'
const B = 'C | D | Bm | Em | C | D | Am | D'
const C = 'Em | C | G | D | Em | C | Am | D'

const MEL_I = 'C5:16 E5:16 G5:16 C6:16 -:8 G5:8 E5:8 G5:8 C6:4 | D5:16 F#5:16 A5:16 D6:16 -:8 A5:8 F#5:8 A5:8 D6:4'
const melA = `G5:8 G5:8 B5:8 D6:8 -:8 D6:8 B5:8 G5:8 | E5:8 E5:8 G5:8 B5:8 -:8 B5:8 G5:8 E5:8 | C6:8 C6:8 E6:8 C6:8 G5:8 A5:8 G5:8 E5:8 | D6:8 A5:8 F#5:8 A5:8 D6:4 -:4 |
  G5:8 G5:8 B5:8 D6:8 -:8 G6:8 D6:8 B5:8 | B5:8 B5:8 D6:8 F#6:8 -:8 D6:8 B5:8 F#5:8 | E6:8 C6:8 G5:8 E5:8 F#5:8 A5:8 D6:8 C6:8 | B5:4 G5:8 D5:8 @bell G6:4 -:4`
const melB = `E5:4. G5:8 C6:4 E6:4 | D6:4. C6:8 A5:4 F#5:4 | F#5:4. B5:8 D6:4 F#6:4 | E6:4. D6:8 B5:4 G5:4 |
  G5:4. C6:8 E6:4 G6:4 | F#6:4. E6:8 D6:4 A5:4 | C6:4. B5:8 A5:4 E5:4 | F#5:2 A5:4 D6:4`
const melC = `B5:8 E6:8 G6:8 E6:8 B5:8 G5:8 E5:8 G5:8 | C6:8 E6:8 G6:8 E6:8 C6:8 G5:8 E5:8 G5:8 | D6:8 G6:8 B6:8 G6:8 D6:8 B5:8 G5:8 B5:8 | A5:4 D6:4 F#6:4 A6:4 |
  G6:8 E6:8 B5:8 E6:8 G6:8 B6:8 G6:8 E6:8 | E6:8 C6:8 G5:8 C6:8 E6:8 G6:8 E6:8 C6:8 | C6:8 A5:8 E5:8 A5:8 C6:8 E6:8 C6:8 A5:8 | D6:8 -:8 D6:8 -:8 A5:4 @bell D6:4`

// the shop floor: kick, typewriter keys (metal ticks), a dry rim on 2 and 4
const keys = 'k:8 m:8 ka:8 m:8 k:8 m:16 m:16 ka:8 m:8'
const keysFill = 'k:8 m:8 ka:8 m:8 ka:16 ka:16 t:16 t:16 tl:8 m:8'
const dr8 = `(${keys})x7 ${keysFill}`
const press = 'k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8'
const drB = `c:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8 (${press})x6 ${keysFill}`

export const redmond: SongDef = {
  id: 'redmond',
  title: 'Redmond',
  mood: 'tidy, mechanical, busy: office parks and a print shop at full tilt',
  key: 'G major',
  bpm: 126,
  gain: 0.86,
  echo: { beats: 0.5, feedback: 0.12, wet: 0.14 },
  channels: { p1: { inst: 'stac' }, p2: { inst: 'pluck12' }, w: { inst: 'bassstac' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: `@stac ${MEL_I}`,
    p2: comp(I, 'stab', { center: 'E4', v: 8, inst: 'arp', mel: MEL_I }),
    w: bassLine(I, 'stride8', { center: 'A2' }),
    n: `m:16 m:16 m:16 m:16 ka:8 m:8 k:8 m:8 ka:8 m:8 | ${keysFill}`,
  },
  loop: {
    p1: `@stac ${melA} | @lead ${melB} | @stac ${melA} | @pluck ${melC}`,
    p2: `${comp(A, 'up16', { center: 'E4', v: 8, inst: 'pluck12', mel: melA })} | ${comp(B, 'alberti8', { center: 'E4', v: 9, inst: 'brokensoft', mel: melB })} | ${comp(A, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: melA })} | ${comp(C, 'stab', { center: 'E4', v: 8, inst: 'arp', mel: melC })}`,
    w: `${bassLine(A, 'stride8', { center: 'A2' })} | ${bassLine(B, 'rf', { center: 'A2' })} | ${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(C, 'walk', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${drB}`,
  },
}
