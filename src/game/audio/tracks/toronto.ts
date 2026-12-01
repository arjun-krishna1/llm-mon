import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Toronto: a big northern city in the snow. Streetcars, warm lit windows, breath in the air.
// B major, 114 bpm. A warm brass lead whose hook leaps a sixth (F# up to D#) and steps
// home; sleigh-bell shakes on the off-beats instead of hats. The C section is the little
// jazz walk: a walking quarter-note bass and held guide tones under a syncopated tune.
// 2-bar intro (E -> F# with bells), then A (8) B (8, the refrain, half cadence on F#)
// A' (8, flute + held guide tones) C (8, the walk, F#7 -> B at the loop seam).

const I = 'E | F#'
const A = 'B | G#m | E | F# | B | D#m G#m | C#m F#7 | B'
const B = 'E | F# | D#m | G#m | E | F# | C#m | F#'
const C = 'G#m | C#m | F# | B | E | C#m | F# | F#7'

const MEL_I = '-:2 G#4:8 B4:8 E5:8 G#5:8 | F#5:4 C#5:4 A#4:4 C#5:4'
const melA = `F#5:4 D#6:4. C#6:8 B5:4 | D#6:4. B5:8 G#5:4 B5:4 | G#5:4 B5:8 C#6:8 E6:2 | D#6:4. C#6:8 A#5:2 |
  F#5:4 D#6:4. C#6:8 B5:4 | D#6:8 A#5:8 F#5:4 B5:4. A#5:8 | E6:4 G#5:4 A#5:4 C#6:4 | B5:2. -:4`
const melB = `G#5:4. B5:8 E6:2 | C#6:4. A#5:8 F#5:2 | F#5:4. A#5:8 D#6:4 C#6:8 A#5:8 | B5:2 G#5:4 D#5:4 |
  E5:4. G#5:8 B5:4 E6:4 | D#6:4. C#6:8 A#5:4 F#5:4 | G#5:4 E5:4 C#5:4 E5:4 | F#5:2. -:4`
const melC = `-:8 D#5:8 G#5:8 B5:8 ~:4 G#5:8 D#5:8 | -:8 E5:8 G#5:8 C#6:8 ~:4 G#5:8 E5:8 | A#5:4. G#5:8 F#5:4 C#5:4 | D#5:2 -:8 F#5:8 D#5:8 B4:8 |
  -:8 B4:8 E5:8 G#5:8 ~:4 E5:8 B4:8 | -:8 C#5:8 E5:8 G#5:8 ~:4 E5:8 C#5:8 | A#4:4 C#5:4 F#5:4 A#5:4 | G#5:8 F#5:8 E5:8 C#5:8 A#4:4 F#4:4`

// snow on the street: soft kick, sleigh-bell shakes, a rim on 4
const bells = 'k:8 sbs:8 sb:8 sbs:8 sl:8 sbs:8 sb:8 sbs:8'
const bellsFill = 'k:8 sbs:8 sb:8 sbs:8 sl:16 sl:16 t:16 t:16 tl:8 sb:8'
const dr8 = `(${bells})x7 ${bellsFill}`
// the walk: brushes-ish (light rim on 2 and 4), bells on the off-beats
const walk = 'k:8 sbs:8 sl:8 sb:8 k:8 sbs:8 sl:8 sb:8'
const drC = `(${walk})x7 ${bellsFill}`

export const toronto: SongDef = {
  id: 'toronto',
  title: 'Toronto',
  mood: 'big northern city in the snow: warm brass, streetcars, a little jazz walk',
  key: 'B major',
  bpm: 114,
  gain: 0.84,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'brass' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { center: 'G#4', v: 8, mel: MEL_I }),
    w: bassLine(I, 'rf', { center: 'A2' }),
    n: `sb:8 sbs:8 sb:8 sbs:8 sb:8 sbs:8 sb:8 sbs:8 | ${bellsFill}`,
  },
  loop: {
    p1: `@brass ${melA} | ${melB} | @flute ${melA} | @brass ${melC}`,
    p2: `${comp(A, 'stab', { center: 'G#4', v: 9, inst: 'arp', mel: melA })} | ${comp(B, 'alberti8', { center: 'G#4', v: 9, mel: melB })} | ${comp(A, 'guide', { center: 'G#4', v: 9, inst: 'harm50', mel: melA })} | ${comp(C, 'guide', { center: 'F#4', v: 9, inst: 'harm50', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'r5', { center: 'A2' })} | ${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(C, 'walk', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}

/** Stage 6 (credits medley): the A section and its chart, for quotation. */
export { melA as TORONTO_MEL_A, A as TORONTO_CHART_A }
