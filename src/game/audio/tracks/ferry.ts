import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The Seattle ferry: grey water, gulls, the slow roll of the deck. A major, 6/8 (dotted
// quarter = 68), a lilting quarter-eighth tune over rolling broken chords. The C section is
// the open water: long notes on music-box tines like light on the waves.
// 2-bar intro (the horn: a held bass under a rising call), then A (8) B (8, half cadence on E)
// A' (8, flute over held guide tones) C (8, open water, half cadence on E back into A).

const BT = 144
const I = 'D | E'
const A = 'A | F#m | D | E | A | C#m | D E | A'
const B = 'F#m | D | A | E | F#m | D | Bm | E'
const C = 'D | A | Bm | F#m | D | A | Bm | E'

const MEL_I = '-:4. D5:8 F#5:8 A5:8 | G#5:4. B5:4.'
const melA = `E5:4 A5:8 C#6:4 B5:8 | A5:4. F#5:4 E5:8 | F#5:4 A5:8 D6:4 C#6:8 | B5:4. G#5:4 E5:8 |
  E5:4 A5:8 C#6:4 E6:8 | E6:4. C#6:4 B5:8 | A5:4 F#5:8 G#5:4 B5:8 | A5:4. -:4 E5:8`
const melB = `C#6:4 A5:8 F#5:4 A5:8 | D6:4. A5:4 F#5:8 | E5:4 A5:8 C#6:4 E6:8 | G#5:4 B5:8 E6:4. |
  F#6:4 E6:8 C#6:4 A5:8 | A5:4 D6:8 F#6:4. | F#6:4 D6:8 B5:4 D6:8 | B5:4. G#5:4 E5:8`
const melC = `F#5:4. A5:4. | C#6:4. E6:4. | D6:4 C#6:8 B5:4. | A5:2. |
  D6:4. F#6:4. | E6:4 C#6:8 A5:4 C#6:8 | B5:4 D6:8 F#6:4 D6:8 | E6:4. B5:4 G#5:8`

// the deck: a soft kick on each dotted beat, shaker 8ths, a rim; a gust opens each phrase
const deck = 'k:4. hs:8 sl:8 hs:8'
const deckFill = 'k:4. sl:8 t:16 t:16 tl:8'
const dr8 = `wd:8 hs:8 hs:8 k:8 sl:8 hs:8 (${deck})x6 ${deckFill}`
const drSoft = `wd:8 hs:8 hs:8 k:8 hs:8 hs:8 (k:4. hs:8 hs:8 hs:8)x6 ${deckFill}`

export const ferry: SongDef = {
  id: 'ferry',
  title: 'The Ferry',
  mood: 'gentle, lilting water: grey sound, gulls, the roll of the deck',
  key: 'A major',
  bpm: 102,
  sig: [6, 8],
  gain: 0.82,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.2 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: `@flute ${MEL_I}`,
    p2: '-:2. | -:2.',
    w: 'D2:2. | E2:2.',
    n: 'wd:2. | -:4. sl:8 t:16 t:16 tl:8',
  },
  loop: {
    p1: `@leadsoft ${melA} | ${melB} | @flute ${melA} | @musicbox ${melC}`,
    p2: `${comp(A, 'roll68', { barTicks: BT, center: 'E4', v: 9, mel: melA })} | ${comp(B, 'roll68', { barTicks: BT, center: 'E4', v: 9, mel: melB })} | ${comp(A, 'guide', { barTicks: BT, center: 'A4', v: 9, inst: 'harm50', mel: melA })} | ${comp(C, 'roll68', { barTicks: BT, center: 'E4', v: 8, inst: 'tine', mel: melC })}`,
    w: `${bassLine(`${A} | ${B} | ${A}`, 'lilt', { barTicks: BT, center: 'A2' })} | ${bassLine(C, 'hold', { barTicks: BT, center: 'A2' })}`,
    n: `${drSoft} | ${dr8} | ${dr8} | ${drSoft}`,
  },
}
