import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Route 237: office parks giving way to salt ponds and the bayshore marsh. Wistful and open.
// F major, 6/8 (dotted quarter = 64). Long-breathed phrases that lean on the vi and IV
// chords, a soft rolling 6/8 accompaniment and almost no drums: the tide, not a march.
// 2-bar intro (a lone call over the water), then A (8) B (8, the ache, half cadence on C)
// A' (8, flute + held counter-line) B' (8, B with a higher answer).

const BT = 144
const I = 'F | C'
const A = 'F | Am | Bb | F | Dm | Bb | Gm C | F'
const B = 'Dm | Am | Bb | F | Gm | Dm | Bb | C'

const MEL_I = 'C5:4. A5:4. | G5:2.'
const melA = `C5:4 F5:8 A5:4. | A5:4 G5:8 E5:4. | F5:4 D5:8 Bb4:4 D5:8 | C5:2. |
  D5:4 F5:8 A5:4 C6:8 | D6:4. Bb5:4 F5:8 | G5:4 Bb5:8 G5:4 E5:8 | F5:2.`
const melB = `A5:4 F5:8 D6:4. | C6:4 A5:8 E5:4. | D6:4 C6:8 Bb5:4 F5:8 | A5:2. |
  Bb5:4 G5:8 D6:4 Bb5:8 | A5:4 F5:8 D5:4 F5:8 | F5:4 G5:8 Bb5:4 D6:8 | E5:4 G5:8 C6:4.`
const melB2 = `A5:4 F5:8 D6:4. | E6:4 C6:8 A5:4. | F6:4 D6:8 Bb5:4 D6:8 | C6:2. |
  D6:4 Bb5:8 G5:4 Bb5:8 | A5:4 F5:8 D5:4 A5:8 | F5:4 G5:8 Bb5:4 D6:8 | C6:4. G5:4.`

// A': held counter-line (chord tones, under the tune)
const counterA = '@harm50 v8 A4:4. C5:4. | E4:4. C5:4. | D4:4. F4:4. | A4:2. | F4:4. A4:4. | F4:4. D5:4. | D4:4. C5:4. | A4:2.'

// the tide: a soft kick, shaker, one rim click per bar
const tide = 'k:4. hs:8 sl:8 hs:8'
const tideFill = 'k:4. sl:8 t:16 t:16 tl:8'
const dr8 = `(${tide})x7 ${tideFill}`
const drSoft = `(k:4. hs:8 hs:8 hs:8)x7 ${tideFill}`

export const route_237: SongDef = {
  id: 'route_237',
  title: 'Route 237',
  mood: 'wistful, open bayshore marsh',
  key: 'F major',
  bpm: 96,
  sig: [6, 8],
  gain: 0.9,
  echo: { beats: 0.75, feedback: 0.17, wet: 0.2 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${B}` },
  intro: {
    p1: `@flute ${MEL_I}`,
    p2: '-:2. | -:2.',
    w: 'F2:2. | C3:2.',
    n: '-:2. | -:4. sl:8 t:16 t:16 tl:8',
  },
  loop: {
    p1: `@leadsoft ${melA} | ${melB} | @flute ${melA} | @leadsoft ${melB2}`,
    p2: `${comp(A, 'roll68', { barTicks: BT, center: 'F4', v: 9, mel: melA })} | ${comp(B, 'roll68', { barTicks: BT, center: 'F4', v: 9, mel: melB })} | ${counterA} | ${comp(B, 'roll68', { barTicks: BT, center: 'F4', v: 8, mel: melB2 })}`,
    w: bassLine(`${A} | ${B} | ${A} | ${B}`, 'lilt', { barTicks: BT, center: 'Bb2' }),
    n: `${drSoft} | ${dr8} | ${dr8} | ${dr8}`,
  },
}
