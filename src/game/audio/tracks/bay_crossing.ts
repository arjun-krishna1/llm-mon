import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Bay Crossing: a causeway over the water, in the wind and the fog. Sweeping, windy.
// Eb major, 3/4 at 138 bpm, felt one-in-a-bar: long melody notes that arc over flowing
// 8th arpeggios like water under the deck, with a cymbal-wash "gust" at each phrase start.
// 4-bar intro (wind and a rising call), then A (16, two 8-bar arcs, half cadence then
// Bb -> Eb) B (16, the open-water refrain, ends on Bb) A' (16, flute + held counter-line).

const BT = 144
const I = 'Eb | Ab | Eb | Bb'
const A = 'Eb | Eb | Cm | Cm | Ab | Ab | Bb | Bb | Eb | Eb | Gm | Gm | Ab | Ab | Bb | Eb'
const B = 'Ab | Ab | Eb | Eb | Fm | Fm | Bb | Bb | Ab | Ab | Gm | Cm | Fm | Bb | Eb | Bb'

const MEL_I = '-:2. | -:2. | Bb4:4 Eb5:4 G5:4 | F5:2. '
const melA = `Bb4:4 Eb5:4 G5:4 | Bb5:2. | C6:4 Bb5:4 G5:4 | Eb5:2. | C5:4 Eb5:4 Ab5:4 | C6:2 Bb5:4 | D6:4 C6:4 Bb5:4 | F5:2. |
  Bb4:4 Eb5:4 G5:4 | Bb5:2 Eb6:4 | D6:2 Bb5:4 | G5:2. | Ab5:4 C6:4 Eb6:4 | C6:2 Ab5:4 | D6:2 F5:4 | Eb5:2.`
const melB = `Eb6:2 C6:4 | Ab5:2. | G5:4 Bb5:4 Eb6:4 | Bb5:2. | Ab5:2 C6:4 | Ab5:4 G5:4 F5:4 | D6:2 Bb5:4 | F5:2. |
  C6:2 Eb6:4 | Ab5:2. | G5:4 Bb5:4 D6:4 | Eb6:2 C6:4 | C6:2 Ab5:4 | Bb5:2 D6:4 | Eb6:2. | D6:4 Bb5:4 F5:4`

// A': held counter-line, one chord tone per bar (or two), always under the tune
const counterA = `@harm50 v8 G4:2. | Eb5:2. | Eb5:2. | G4:2. | Ab4:2. | Eb5:2. | F5:2. | D5:2. |
  G4:2. | G5:2. | G5:2. | D5:2. | Eb5:2. | Eb5:2. | D5:2. | G4:2.`

// wind: a soft wash on the phrase downbeat, then a light kick and shaker waltz
const sway = 'k:4 hs:4 hs:4'
const gust = 'c:4 hs:4 hs:4'
const dr16 = `${gust} (${sway})x7 ${gust} (${sway})x6 k:4 sl:8 sl:8 t:8 tl:8`

export const bay_crossing: SongDef = {
  id: 'bay_crossing',
  title: 'Bay Crossing',
  mood: 'sweeping, windy, a bridge over open water',
  key: 'Eb major',
  bpm: 138,
  sig: [3, 4],
  gain: 0.92,
  echo: { beats: 0.75, feedback: 0.18, wet: 0.2 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { barTicks: BT, center: 'F4', v: 8, mel: MEL_I }),
    w: bassLine(I, 'hold', { barTicks: BT, center: 'Bb2' }),
    n: 'c:2. | -:2. | c:2. | -:4 sl:8 sl:8 t:8 tl:8',
  },
  loop: {
    p1: `${melA} | ${melB} | @flute ${melA} @lead`,
    p2: `${comp(A, 'up8', { barTicks: BT, center: 'F4', v: 9, mel: melA })} | ${comp(B, 'waltz', { barTicks: BT, center: 'F4', v: 8, inst: 'arp', mel: melB })} | ${counterA}`,
    w: `${bassLine(A, 'hold', { barTicks: BT, center: 'Bb2' })} | ${bassLine(B, 'waltz', { barTicks: BT, center: 'Bb2' })} | ${bassLine(A, 'waltz', { barTicks: BT, center: 'Bb2' })}`,
    n: `${dr16} | ${dr16} | ${dr16}`,
  },
}
