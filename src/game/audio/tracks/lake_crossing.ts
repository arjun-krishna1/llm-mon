import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Lake crossing: the long floating bridge and the shore path from Seattle to Redmond, wind
// off the water, always moving. Bb major, 148 bpm. The hook pushes: it lands on the "and" of
// 2 and rides over beat 3 (always a chord tone), over a running 8th bass.
// 2-bar intro (fanfare up the Eb and F triads), then A (8) B (8, the wide-open stretch, half
// cadence on F) A' (8, brass over off-beat stabs) C (8, the bridge segments: the same
// up-and-back figure climbing, F -> Bb at the seam).

const I = 'Eb | F'
const A = 'Bb | F | Gm | Eb | Bb | F | Eb F | Bb'
const B = 'Gm | Dm | Eb | Bb | Gm | Dm | Cm | F'
const C = 'Eb | F | Dm | Gm | Eb | F | Cm | F'

const MEL_I = 'G4:8 Bb4:8 Eb5:8 G5:8 Bb5:4 G5:4 | A5:4. F5:8 C6:4 A5:4'
const melA = `F5:4 Bb5:8 D6:8 ~:4 C6:8 Bb5:8 | C6:4. A5:8 F5:4 A5:8 C6:8 | D6:4 Bb5:8 G5:8 ~:4 A5:8 Bb5:8 | G5:4. Eb5:8 Bb4:4 -:8 F5:8 |
  F5:4 Bb5:8 D6:8 ~:4 F6:8 D6:8 | C6:4. A5:8 F5:8 G5:8 A5:8 C6:8 | Bb5:8 G5:8 Eb5:8 G5:8 A5:8 C6:8 F6:8 Eb6:8 | D6:4 Bb5:8 F5:8 D5:4 -:4`
const melB = `Bb5:2 G5:4 D5:4 | F5:2 A5:4 D6:4 | Eb6:4. Bb5:8 G5:4 Eb5:4 | F5:2 D5:4 F5:4 |
  G5:4. Bb5:8 D6:2 | D6:4 A5:4 F5:4 A5:4 | G5:4. C6:8 Eb6:4 D6:4 | C6:2. -:4`
const melC = `Bb4:8 Eb5:8 G5:8 Bb5:8 ~:8 G5:8 Eb5:8 G5:8 | A4:8 C5:8 F5:8 A5:8 ~:8 F5:8 C5:8 F5:8 | D5:8 F5:8 A5:8 D6:8 ~:8 A5:8 F5:8 A5:8 | G5:4 Bb5:4 D6:4 G5:4 |
  G5:8 Bb5:8 Eb6:8 G6:8 ~:8 Eb6:8 Bb5:8 G5:8 | A5:8 C6:8 F6:8 A6:8 ~:8 F6:8 C6:8 A5:8 | G5:4 C6:4 Eb6:4 G6:4 | F6:4. Eb6:8 C6:4 A5:4`

const beat = 'k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8'
const fill = 'k:8 h:8 s:8 k:8 s:16 s:16 t:16 t:16 tl:8 o:8'
const dr8 = `c:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8 (${beat})x6 ${fill}`
const gust = `wd:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8 (k:8 h:8 s:8 h:8 k:8 h:8 s:8 o:8)x6 ${fill}`

export const lake_crossing: SongDef = {
  id: 'lake_crossing',
  title: 'Lake Crossing',
  mood: 'forward motion over open water: wind, a long floating bridge, the far shore',
  key: 'Bb major',
  bpm: 148,
  gain: 0.86,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { center: 'D4', v: 8, mel: MEL_I }),
    w: bassLine(I, 'drive8', { center: 'Bb2' }),
    n: `wd:8 h:8 h:8 h:8 k:8 h:8 k:8 h:8 | ${fill}`,
  },
  loop: {
    p1: `@lead ${melA} | ${melB} | @brass ${melA} | @lead50 ${melC}`,
    p2: `${comp(A, 'alberti8', { center: 'D4', v: 9, mel: melA })} | ${comp(B, 'pulse8', { center: 'D4', v: 8, inst: 'arpfast', mel: melB })} | ${comp(A, 'stab', { center: 'D4', v: 9, inst: 'arp', mel: melA })} | ${comp(C, 'up16', { center: 'D4', v: 8, mel: melC })}`,
    w: `${bassLine(A, 'stride8', { center: 'Bb2' })} | ${bassLine(B, 'drive8', { center: 'Bb2' })} | ${bassLine(A, 'r5', { center: 'Bb2' })} | ${bassLine(C, 'drive16', { center: 'Bb2' })}`,
    n: `${dr8} | ${gust} | ${dr8} | ${gust}`,
  },
}
