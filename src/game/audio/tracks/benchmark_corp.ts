import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Scorewell Labs campus: bright corporate optimism. F major, 126 bpm. Tidy syncopation
// (pushes onto the "and" of 2, tied over), chord 8ths and octave bass that never let up:
// pleasant, and relentless. A (8) B (8, the up-and-to-the-right refrain) A (8)
// C (8, staccato "metrics" break, C back to F).

const A = 'F | C | Dm | Bb | F | C | Bb C | F'
const B = 'Bb | C | Am | Dm | Gm | C | Bb | C'
const C = 'Dm | Bb | F | C | Dm | Bb | Gm | C'

const melA = `A5:8 C6:8 -:8 A5:8 ~:8 F5:8 G5:8 A5:8 | G5:8 E5:8 -:8 G5:8 ~:4 C6:8 D6:8 | F6:8 D6:8 -:8 A5:8 ~:8 D6:8 C6:8 A5:8 | D6:4. C6:8 Bb5:4 F5:4 |
  A5:8 C6:8 -:8 A5:8 ~:8 F5:8 G5:8 A5:8 | G5:8 C6:8 -:8 E6:8 ~:8 D6:8 C6:8 G5:8 | F6:8 D6:8 Bb5:8 D6:8 E6:8 C6:8 G5:8 C6:8 | F6:4 C6:8 A5:8 F5:4 -:4`
const melB = `D6:4 F6:4 D6:8 C6:8 Bb5:4 | C6:4 E6:4 C6:8 D6:8 E6:4 | A5:4 C6:4 E6:4 C6:4 | D6:4. C6:8 A5:2 |
  Bb5:4 D6:4 G6:4 D6:4 | C6:4 E6:4 G6:4 E6:4 | F6:4. D6:8 Bb5:4 D6:4 | E6:4 C6:4 G5:2`
const melC = `D6:16 -:16 D6:16 -:16 A5:8 D6:8 -:8 F6:8 D6:4 | D6:16 -:16 D6:16 -:16 Bb5:8 D6:8 -:8 F6:8 D6:4 |
  C6:16 -:16 C6:16 -:16 A5:8 C6:8 -:8 F6:8 C6:4 | C6:16 -:16 C6:16 -:16 G5:8 C6:8 -:8 E6:8 G6:4 |
  D6:16 -:16 D6:16 -:16 A5:8 D6:8 -:8 F6:8 D6:4 | D6:16 -:16 D6:16 -:16 Bb5:8 D6:8 -:8 F6:8 D6:4 |
  Bb5:16 -:16 Bb5:16 -:16 G5:8 Bb5:8 -:8 D6:8 G6:4 | E6:8 C6:8 G5:8 C6:8 E6:8 G6:8 E6:8 C6:8`

// four on the floor, 16th hats, clap on 2 and 4
const groove = 'k:16 h:16 h:16 h:16 s:16 h:16 k:16 h:16 k:16 h:16 h:16 h:16 s:16 h:16 h:16 o:16'
const grooveFill = 'k:16 h:16 h:16 h:16 s:16 h:16 k:16 h:16 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16'
const dr8 = `c:16 h:16 h:16 h:16 s:16 h:16 k:16 h:16 k:16 h:16 h:16 h:16 s:16 h:16 h:16 o:16 (${groove})x6 ${grooveFill}`
const drC = `(k:8 m:8 s:8 m:8 k:8 k:8 s:8 m:8)x7 ${grooveFill}`

export const benchmark_corp: SongDef = {
  id: 'benchmark_corp',
  title: 'Scorewell Labs',
  mood: 'bright corporate optimism, tidy syncopation, relentless',
  key: 'F major',
  bpm: 126,
  gain: 1.33,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.16 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'arp' }, w: { inst: 'bassstac' } },
  chords: { loop: `${A} | ${B} | ${A} | ${C}` },
  loop: {
    p1: `${melA} | ${melB} | ${melA} | @stac ${melC} @lead`,
    p2: `${comp(A, 'pulse8', { center: 'A4', v: 9, mel: melA })} | ${comp(B, 'alberti8', { center: 'F4', v: 9, inst: 'broken', mel: melB })} | ${comp(A, 'pulse8', { center: 'A4', v: 9, mel: melA })} | ${comp(C, 'up16', { center: 'F4', v: 9, inst: 'broken', mel: melC })}`,
    w: `${bassLine(A, 'oct8', { center: 'G2' })} | ${bassLine(B, 'oct8', { center: 'G2' })} | ${bassLine(A, 'oct8', { center: 'G2' })} | ${bassLine(C, 'stride8', { center: 'G2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}
