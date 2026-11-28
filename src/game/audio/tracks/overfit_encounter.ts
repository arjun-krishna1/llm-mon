import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Team Overfit spots you: peppy and self-assured, not menacing. D major, 150 bpm.
// Bouncy staccato arpeggios with a smug little rest before each top note, claps on 2 and 4.
// 1-bar "ta-da" sting, then a 16-bar loop (A 8, A' 8).

const I = 'A7:2 D:2'
const A = 'D | D | G | A | D | Bm | G A | D'
const A2 = 'G | A | F#m | Bm | G | A | Em A7 | D'

const MEL_I = 'A5:16 C#6:16 E6:16 G6:16 -:8 E6:8 F#6:4 -:4'
const melA = `D5:8 F#5:8 A5:8 D6:8 -:8 A5:8 D6:4 | F#5:8 A5:8 -:8 F#5:8 E5:8 F#5:8 A5:4 | B5:8 D6:8 -:8 B5:8 G5:8 B5:8 D6:4 | C#6:8 E6:8 -:8 C#6:8 A5:8 C#6:8 E6:4 |
  F#6:8 E6:8 D6:8 A5:8 F#5:8 A5:8 D6:4 | D6:8 C#6:8 B5:8 F#5:8 D5:8 F#5:8 B5:4 | B5:8 G5:8 D5:8 G5:8 C#6:8 A5:8 E5:8 A5:8 | D6:8 -:8 A5:8 F#5:8 D5:4 -:4`
const melA2 = `D6:4. B5:8 G5:4 D6:4 | E6:4. C#6:8 A5:4 E6:4 | F#6:8 E6:8 C#6:8 A5:8 F#5:8 A5:8 C#6:4 | D6:8 C#6:8 B5:8 F#5:8 B5:4 -:4 |
  G5:8 B5:8 D6:8 G6:8 -:8 D6:8 B5:4 | A5:8 C#6:8 E6:8 C#6:8 -:8 A5:8 E5:4 | G5:8 B5:8 E6:8 B5:8 G5:8 A5:8 C#6:8 E6:8 | D6:4 A5:4 D5:4 -:4`

const pep = 'k:8 h:8 s:8 h:16 h:16 k:8 k:8 s:8 h:8'
const pepFill = 'k:8 h:8 s:8 h:16 h:16 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16'

export const overfit_encounter: SongDef = {
  id: 'overfit_encounter',
  title: 'Team Overfit!',
  mood: 'peppy, self-assured, a smug strut',
  key: 'D major',
  bpm: 150,
  gain: 1.35,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.16 },
  channels: { p1: { inst: 'stac' }, p2: { inst: 'broken' }, w: { inst: 'bassstac' } },
  chords: { intro: I, loop: `${A} | ${A2}` },
  intro: {
    p1: `@brass ${MEL_I}`,
    p2: comp(I, 'pulse8', { center: 'E4', v: 9, inst: 'arp', mel: MEL_I }),
    w: 'A2:8 A2:8 A2:8 A2:8 D3:8 -:8 D2:4',
    n: 's:16 s:16 s:16 s:16 s:8 -:8 c:4 -:4',
  },
  loop: {
    p1: `@stac ${melA} | @lead ${melA2}`,
    p2: `${comp(A, 'stab', { center: 'F#4', v: 10, inst: 'arp', mel: melA })} | ${comp(A2, 'up8', { center: 'F#4', v: 9, mel: melA2 })}`,
    w: `${bassLine(A, 'oct8', { center: 'F#2' })} | ${bassLine(A2, 'r5', { center: 'F#2' })}`,
    n: `(${pep})x7 ${pepFill} | (${pep})x7 ${pepFill}`,
  },
}
