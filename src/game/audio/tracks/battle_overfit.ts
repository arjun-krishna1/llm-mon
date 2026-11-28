import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Team Overfit battle. C major, 158 bpm: all white keys, rehearsed to perfection.
// A (8) and A' (8) are confident and very tight: exact 16th arpeggios, unison accents.
// Then the music goes off-script: B (8) keeps the same chords but phrases stop half way,
// a figure skips like a stuck record, entries come late and the drums lose beats; B' (8)
// is more broken still, freezes, and only snaps back into the rehearsed run at the end
// (G7 into the loop). Every note is still a chord tone or a resolving passing tone.

const I = 'C | G7'
const A = 'C | G | Am | F | C | G | F G | C'
const A2 = 'C | G | Am | F | C | Em | F | G'
const B = A
const B2 = 'Am | F | Dm | G | Am | F | G | G7'

const MEL_I = 'C5:16 E5:16 G5:16 C6:16 -:8 C6:8 -:8 C6:8 C6:4 | B5:16 G5:16 D5:16 G5:16 B5:16 D6:16 F6:16 D6:16 B5:8 -:8 G5:4'
const run = (a: string, b: string, c: string, d: string, e: string) => `${a}:16 ${b}:16 ${c}:16 ${d}:16 -:16 ${c}:16 ${d}:16 ${e}:16`
const head = `${run('C5', 'E5', 'G5', 'C6', 'E6')} -:8 C6:8 G5:8 E5:8 | ${run('B4', 'D5', 'G5', 'B5', 'D6')} -:8 B5:8 G5:8 D5:8 |
  ${run('A4', 'C5', 'E5', 'A5', 'C6')} -:8 A5:8 E5:8 C5:8 | ${run('A4', 'C5', 'F5', 'A5', 'C6')} F6:8 C6:8 A5:8 F5:8`
const melA = `${head} |
  E6:8. D6:16 C6:8 G5:8 E5:8 G5:8 C6:8 E6:8 | D6:8. C6:16 B5:8 G5:8 D5:8 G5:8 B5:8 D6:8 | C6:8 A5:8 F5:8 A5:8 B5:8 G5:8 D5:8 G5:8 | C6:8 -:8 C6:8 -:8 C6:4 -:4`
const melA2 = `${head} |
  G5:8 C6:8 E6:8 G6:8 E6:8 C6:8 G5:8 E5:8 | G5:8 B5:8 E6:8 G6:8 E6:8 B5:8 G5:8 E5:8 | F5:8 A5:8 C6:8 F6:8 C6:8 A5:8 F5:8 C5:8 | D6:8 -:8 D6:8 -:8 G5:8 B5:8 D6:8 -:8`
// off-script: the same run, cut short; a stuck record; late entries
const melB = `C5:16 E5:16 G5:16 C6:16 -:16 G5:16 C6:16 E6:16 -:2 | B4:16 D5:16 G5:16 B5:16 -:16 G5:16 B5:16 -:16 -:8 B5:8 -:4 |
  A4:16 C5:16 E5:16 A5:16 A4:16 C5:16 E5:16 A5:16 A4:16 C5:16 -:8 -:4 | -:8 F5:8. A5:16 -:8 C6:4 -:4 |
  E6:8. D6:16 C6:8 -:8 -:8 C6:8 G5:8 -:8 | D6:8. C6:16 -:4 B5:8 -:8 -:4 | C6:8 A5:8 F5:8 -:8 -:8 G5:8 -:4 | C6:16 -:16 C6:16 -:16 -:4 -:2`
const melB2 = `A5:8 -:8 -:4 E5:8 -:8 -:4 | -:4 F5:8 -:8 -:4 A5:8 -:8 |
  D5:16 F5:16 A5:16 D6:16 D5:16 F5:16 A5:16 D6:16 D5:16 F5:16 A5:16 D6:16 D5:16 F5:16 A5:16 D6:16 | G5:4 -:4 -:2 |
  C6:8 -:8 C6:8 -:8 -:2 | A5:8 -:8 -:8 A5:8 -:2 | -:2 G5:16 A5:16 B5:16 D6:16 G6:8 -:8 | F6:8 D6:8 B5:8 G5:8 F5:8 D5:8 B4:8 G4:8`

const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8 (${beat})x6 ${fill}`
// stumbling: beats dropped, a late kick, a hesitation
const drB = `kk:8 h:8 s:8 h:8 -:2 | kk:8 h:8 s:8 -:8 -:8 kk:8 -:4 | kk:8 h:8 kk:8 h:8 kk:8 -:8 -:4 | -:8 kk:8. s:16 -:8 s:4 -:4 |
  kk:8 h:8 s:8 -:8 -:8 s:8 kk:8 -:8 | kk:8 h:8 -:4 s:8 -:8 -:4 | kk:8 h:8 s:8 -:8 -:8 kk:8 -:4 | s:16 -:16 s:16 -:16 -:4 -:2`
const bassB = `C2:8 C3:8 C2:8 C3:8 -:2 | G2:8 G3:8 G2:8 -:8 -:8 G2:8 -:4 | A2:8 A3:8 A2:8 A3:8 A2:8 -:8 -:4 | -:8 F2:8. F2:16 -:8 F2:4 -:4 |
  C2:8 C3:8 C2:8 -:8 -:8 C2:8 G2:8 -:8 | G2:8 G3:8 -:4 G2:8 -:8 -:4 | F2:8 F3:8 F2:8 -:8 -:8 G2:8 -:4 | C2:16 -:16 C2:16 -:16 -:4 -:2`
const drB2 = `kk:8 -:8 -:4 s:8 -:8 -:4 | -:4 kk:8 -:8 -:4 s:8 -:8 | (m:16)x16 | kk:4 -:4 -:2 |
  kk:8 -:8 kk:8 -:8 -:2 | s:8 -:8 -:8 s:8 -:2 | -:2 s:16 s:16 s:16 s:16 c:8 -:8 | ${fill}`

export const battle_overfit: SongDef = {
  id: 'battle_overfit',
  title: 'Overfit!',
  mood: 'confident and drilled, then off-script: it only knows the rehearsed part',
  key: 'C major',
  bpm: 158,
  gain: 1.35,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.15 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'arpfast' }, w: { inst: 'bassstac' } },
  chords: { intro: I, loop: `${A} | ${A2} | ${B} | ${B2}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'stab', { center: 'E4', v: 10, mel: MEL_I }),
    w: 'C2:8 C3:8 C2:8 C3:8 C2:8 C3:8 C2:4 | G2:8 G3:8 G2:8 G3:8 G2:8 -:8 G2:4',
    n: 'c:8 kk:8 s:8 kk:8 kk:8 s:8 kk:4 | kk:8 kk:8 s:8 kk:8 s:16 s:16 s:16 s:16 c:4',
  },
  loop: {
    p1: `${melA} | @lead12 ${melA2} | @lead ${melB} | ${melB2}`,
    p2: `${comp(A, 'pulse8', { center: 'E4', v: 10, mel: melA })} | ${comp(A2, 'up16', { center: 'E4', v: 10, inst: 'broken', mel: melA2 })} | ${comp(B, 'stab', { center: 'E4', v: 9, mel: melB })} | ${comp(B2, 'chord', { center: 'E4', v: 8, inst: 'arp', mel: melB2 })}`,
    w: `${bassLine(A, 'oct8', { center: 'E2' })} | ${bassLine(A2, 'oct8', { center: 'E2' })} | ${bassB} | ${bassLine(B2, 'hold', { center: 'E2' })}`,
    n: `${dr8} | ${dr8} | ${drB} | ${drB2}`,
  },
}
