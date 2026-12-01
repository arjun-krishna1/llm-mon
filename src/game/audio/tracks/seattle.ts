import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Seattle: rain on the windows, warm cafes, the market and the ferry horns. Db major,
// 118 bpm, swung (every off-beat is the last third of a triplet: `:6` + `:12`). Colour comes
// from sixths and sevenths in the chart that the melody leans on; the accompaniment stays on
// triads and guide tones, and the tune never sits a semitone from the bass.
// 2-bar intro (drips on glass), then A (8, the hook climbs the Db6 chord to its sixth)
// B (8, the coffee-shop bridge on Gb, half cadence on Ab7) A' (8, flute over held guide
// tones) C (8, the rainy walk: syncopated tune, walking bass, Ab7 -> Db6 at the seam).

const I = 'Gb6 | Ab7'
const A = 'Db6 | Bbm7 | Ebm7 | Ab7 | Db6 | Fm7 Bbm7 | Ebm7 Ab7 | Db6'
const B = 'Gb6 | Fm7 | Ebm7 | Db6 | Gb6 | Fm7 Bbm7 | Ebm7 | Ab7'
const C = 'Bbm7 | Fm7 | Gb6 | Db6 | Bbm7 | Fm7 | Gb6 | Ab7'

const MEL_I = '-:2 Bb4:6 Db5:12 Eb5:4 | C5:4 Eb5:4 Gb5:4 Ab5:4'
const melA = `Ab4:6 Db5:12 F5:6 Ab5:12 Bb5:2 | Ab5:4 F5:6 Db5:12 F5:2 | Gb5:6 Bb5:12 Db6:6 Bb5:12 Gb5:4 Eb5:4 | C6:6 Bb5:12 Ab5:6 Gb5:12 Eb5:2 |
  F5:6 Ab5:12 Db6:6 Eb6:12 F6:2 | Eb6:6 Db6:12 C6:4 Db6:6 C6:12 Bb5:4 | Bb5:6 Gb5:12 Eb5:4 C6:6 Bb5:12 Ab5:4 | Db6:2. -:4`
const melB = `Db6:2 Bb5:6 Gb5:12 Eb5:4 | F5:6 Ab5:12 C6:6 Eb6:12 C6:2 | Db6:6 Bb5:12 Gb5:6 Bb5:12 Eb5:2 | F5:6 Ab5:12 Bb5:4 Ab5:2 |
  Eb6:4. Db6:8 Bb5:4 Gb5:4 | Ab5:6 C6:12 Eb6:4 Db6:4 F6:4 | Eb6:6 Db6:12 Bb5:6 Gb5:12 Eb5:4 Gb5:4 | Ab5:2 C6:4 Eb6:4`
const melC = `-:8 F5:8 Ab5:8 Db6:8 ~:4 Ab5:8 F5:8 | -:8 Eb5:8 Ab5:8 C6:8 ~:4 Ab5:8 Eb5:8 | Db6:4. Bb5:8 Gb5:4 Eb5:4 | F5:2 -:8 Ab4:8 Db5:8 F5:8 |
  -:8 Db6:8 F6:8 Db6:8 ~:4 Bb5:8 Ab5:8 | -:8 C6:8 Eb6:8 C6:8 ~:4 Ab5:8 F5:8 | Gb5:4 Bb5:4 Db6:4 Eb6:4 | C6:4. Bb5:8 Ab5:4 Gb5:4`

// rain: a soft kick, a swung shaker, drips of glass, a rim on 2 and 4
const swing = 'k:4 hs:6 gl:12 sl:4 hs:6 hs:12 k:6 gl:12 hs:6 hs:12 sl:4 hs:6 gl:12'
const swingFill = 'k:4 hs:6 gl:12 sl:6 sl:12 t:6 tl:12'
const dr8 = `(${swing})x3 k:4 hs:6 gl:12 sl:4 hs:6 hs:12 ${swingFill}`
// the walk: a little busier, brushes on every beat
const walk = 'k:6 hs:12 sl:6 hs:12 k:6 gl:12 sl:6 hs:12'
const drC = `(${walk})x7 ${swingFill}`

export const seattle: SongDef = {
  id: 'seattle',
  title: 'Seattle',
  mood: 'rainy, warm and jazzy: wet streets, coffee, ferry horns',
  key: 'Db major',
  bpm: 118,
  gain: 0.86,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.18 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'arp' }, w: { inst: 'basssoft' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'chord', { center: 'F4', v: 7, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'rf', { center: 'Bb2' }),
    n: `gl:8 -:8 gl:16 -:16 -:8 -:8 gl:8 -:4 | ${swingFill}`,
  },
  loop: {
    p1: `@leadsoft ${melA} | ${melB} | @flute ${melA} | @leadsoft ${melC}`,
    p2: `${comp(A, 'stab', { center: 'F4', v: 8, inst: 'arp', mel: melA })} | ${comp(B, 'guide', { center: 'F4', v: 9, inst: 'harm50', mel: melB })} | ${comp(A, 'guide', { center: 'Ab4', v: 9, inst: 'harm50', mel: melA })} | ${comp(C, 'stab', { center: 'F4', v: 8, inst: 'arp', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'Bb2' })} | ${bassLine(B, 'r5', { center: 'Bb2' })} | ${bassLine(A, 'rf', { center: 'Bb2' })} | ${bassLine(C, 'walk', { center: 'Bb2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}

/** Stage 6 (credits medley): the A section and its chart, for quotation. */
export { melA as SEATTLE_MEL_A, A as SEATTLE_CHART_A }
