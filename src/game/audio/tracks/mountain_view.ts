import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Mountain View: the tech campus. Breezy, optimistic, syncopated. D major, 132 bpm.
// The hook skips up a D triad and lands on the "and" of 2, tied across beat 3 (a push,
// never a stumble: every tied note is a chord tone). Off-beat chord stabs keep it light.
// 2-bar intro (G -> A lift), then A (8) B (8, longer notes, half cadence on A)
// A' (8, the hook with an arpeggio pulse) C (8, flute: the breeze off the bay).

const I = 'G | A'
const A = 'D | Bm | G | A | D | F#m Bm | G A | D'
const B = 'G | A | F#m | Bm | G | A | Em | A'
const C = 'Bm | G | D | A | Bm | G | Em A | D'

const MEL_I = '-:2 D5:8 G5:8 -:8 B5:8 | A5:8 E5:8 -:8 C#6:8 ~:4 -:4'
const melA = `F#5:8 A5:8 -:8 D6:8 ~:4 A5:8 B5:8 | B5:8 F#5:8 -:8 D5:8 ~:4 F#5:8 E5:8 | D5:8 G5:8 -:8 B5:8 ~:4 A5:8 G5:8 | E5:8 A5:8 -:8 C#6:8 ~:4 B5:4 |
  F#5:8 A5:8 -:8 D6:8 ~:4 E6:8 F#6:8 | C#6:8 A5:8 -:8 F#5:8 D6:8 B5:8 -:8 F#5:8 | G5:8 B5:8 -:8 D6:8 C#6:8 E6:8 -:8 C#6:8 | D6:4. A5:8 D5:4 -:4`
const melB = `B5:4. A5:8 G5:4 D5:4 | C#6:4. B5:8 A5:4 E5:4 | A5:4. F#5:8 C#5:4 F#5:4 | D6:4. C#6:8 B5:2 |
  B5:4. A5:8 G5:4 B5:4 | E6:4. C#6:8 A5:4 C#6:4 | B5:8 G5:8 -:8 E5:8 ~:4 G5:8 A5:8 | A5:4 E5:4 C#5:4 E5:4`
const melC = `F#5:2 D5:4 B4:4 | G5:2 D5:4 B4:4 | A5:4. F#5:8 D5:4 F#5:4 | E5:2. -:4 |
  B5:2 F#5:4 D5:4 | D6:2 B5:4 G5:4 | G5:4 B5:4 A5:4 C#6:4 | D6:2. -:4`

// light and syncopated: kick on 1 and the "and" of 2, clap on 2 and 4, open hat lifts
const breeze = 'k:8 hs:8 h:8 k:8 s:8 hs:8 h:8 o:8'
const breezeFill = 'k:8 hs:8 h:8 k:8 s:16 s:16 t:16 t:16 th:16 t:16 tl:8'
const dr8 = `c:8 hs:8 h:8 k:8 s:8 hs:8 h:8 o:8 (${breeze})x6 ${breezeFill}`
const drC = `(k:8 hs:8 hs:8 hs:8 sl:8 hs:8 hs:8 hs:8)x7 ${breezeFill}`

export const mountain_view: SongDef = {
  id: 'mountain_view',
  title: 'Mountain View',
  mood: 'breezy, optimistic tech campus, syncopated',
  key: 'D major',
  bpm: 132,
  gain: 1.0,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'arp' }, w: { inst: 'bass' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'stab', { center: 'F#4', v: 9, mel: MEL_I }),
    w: bassLine(I, 'oct8', { center: 'A2' }),
    n: 'k:8 hs:8 h:8 k:8 s:8 hs:8 h:8 o:8 | k:8 hs:8 h:8 k:8 s:16 s:16 t:16 t:16 th:16 t:16 tl:8',
  },
  loop: {
    p1: `${melA} | @leadsoft ${melB} | @lead12 ${melA} | @flute ${melC}`,
    p2: `${comp(A, 'stab', { center: 'F#4', v: 10, mel: melA })} | ${comp(B, 'alberti8', { center: 'E4', v: 9, inst: 'broken', mel: melB })} | ${comp(A, 'pulse8', { center: 'F#4', v: 8, inst: 'arp', mel: melA })} | ${comp(C, 'up16', { center: 'E4', v: 7, inst: 'brokensoft', mel: melC })}`,
    w: `${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(B, 'r5', { center: 'A2' })} | ${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(C, 'rf', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}
