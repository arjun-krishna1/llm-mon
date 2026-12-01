import { bassLine, comp, riff } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { LEAGUE_MOTIF } from './league_hall.ts'

// The Frontier Four's shared battle theme (Radford, Howard, Li, Russell). B minor, 170 bpm:
// bigger and faster than the gym leaders' theme, but it is a contest between people who
// respect each other, so it is bold rather than menacing. It runs on LEAGUE_MOTIF
// (league_hall.ts): in the A section its contour (up a fifth, down to the third, up to the
// octave) drives the minor hook at double speed; in C it is heard whole, word for word, on
// brass in the relative major, as it sounds in the League's halls.
// 4-bar sting, then A (8, the hook, F# -> Bm) B (8, climbing, half cadence on F#)
// C (8, LEAGUE_MOTIF in D major, half cadence on F#) A' (8, the hook on a square lead).

const I = 'G | A | F# | F#'
const A = 'Bm | G | Em | F# | Bm | G | Em F# | Bm'
const B = 'G | A | D | Bm | G | A | Em | F#'
const C = 'D | A | Bm | F#m | G | D | Em | F#'

/** LEAGUE_MOTIF in D major (the relative major of B minor). */
export const LEAGUE_MOTIF_D = transpose(LEAGUE_MOTIF, 6)

const MEL_I = `G5:8 -:8 G5:8 -:8 B5:4 D6:4 | A5:8 -:8 A5:8 -:8 C#6:4 E6:4 | F#6:4. C#6:8 A#5:4 F#5:4 | F#5:8 A#5:8 C#6:8 F#6:8 F#6:2`
const melA = `B4:8. F#5:16 D5:8 B5:8 F#5:4 D5:4 | G5:8. D5:16 B4:8 G5:8 D6:4 B5:4 | E5:8. B5:16 G5:8 E6:8 B5:4 G5:4 | A#5:4. F#5:8 C#6:4 A#5:4 |
  B4:8. F#5:16 D5:8 B5:8 D6:4 F#6:4 | G6:4. D6:8 B5:8 D6:8 B5:8 G5:8 | E6:8 B5:8 G5:8 B5:8 A#5:8 C#6:8 F#6:8 C#6:8 | B5:4 F#5:4 D5:4 B4:4`
const melB = `B5:4. D6:8 G6:4 D6:4 | C#6:4. E6:8 A6:4 E6:4 | F#6:4. E6:8 D6:4 A5:4 | B5:2 F#5:4 D5:4 |
  D6:8 B5:8 G5:8 B5:8 D6:4 G6:4 | E6:8 C#6:8 A5:8 C#6:8 E6:4 A5:4 | G6:4 E6:4 B5:4 G5:4 | F#5:4 A#5:4 C#6:4 F#6:4`
const melC = `${LEAGUE_MOTIF_D} | B5:4. F#5:8 D5:4 B5:4 | A5:4. C#6:8 F#6:2 |
  G6:4. D6:8 B5:4 D6:4 | F#6:4. E6:8 D6:4 A5:4 | B5:4 G5:4 E6:4 B5:4 | A#5:2 C#6:2`

const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8 (${beat})x6 ${fill}`
const drB = `(kk:16 kk:16 h:8 s:8 h:8 kk:8 kk:16 kk:16 s:8 m:8)x7 ${fill}`
const march = 'kk:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16'
const drC = `c:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16 (${march})x6 ${fill}`

export const battle_league: SongDef = {
  id: 'battle_league',
  title: 'The Frontier Four',
  mood: 'bold and fast, a contest between people who respect each other',
  key: 'B minor',
  bpm: 170,
  gain: 0.79,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${C} | ${A}` },
  intro: {
    p1: `@brass ${MEL_I}`,
    p2: comp(I, 'pulse8', { center: 'E4', v: 9, inst: 'arpfast', mel: MEL_I }),
    w: 'G2:8 -:8 G2:8 -:8 G2:8 D3:8 G3:4 | A2:8 -:8 A2:8 -:8 A2:8 E3:8 A3:4 | F#2:8 F#2:8 F#2:8 F#2:8 F#2:8 F#2:8 C#3:8 F#3:8 | F#2:8 F#2:8 F#2:8 F#2:8 F#3:4 -:4',
    n: 'c:8 -:8 kk:8 -:8 kk:8 s:8 kk:4 | kk:8 -:8 kk:8 -:8 kk:8 s:8 kk:4 | kk:8 s:8 kk:8 s:8 kk:8 s:8 kk:8 s:8 | s:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 tl:16 tl:16 s:16 s:16 s:16 s:16',
  },
  loop: {
    p1: `@lead ${melA} | ${melB} | @brass ${melC} | @lead50 ${melA}`,
    p2: [
      comp(A, 'up16', { center: 'E4', v: 9, mel: melA }),
      comp(B, 'pulse8', { center: 'E4', v: 9, inst: 'arpfast', mel: melB }),
      comp(C, 'guide', { center: 'A4', v: 10, inst: 'harm50', mel: melC }),
      comp(A, 'up16', { center: 'E4', v: 9, inst: 'broken', mel: melA }),
    ].join(' | '),
    w: [
      bassLine(A, 'oct8', { center: 'A2' }),
      bassLine(B, 'drive16', { center: 'A2' }),
      riff(C, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'F#2' }),
      bassLine(A, 'oct8', { center: 'A2' }),
    ].join(' | '),
    n: `${dr8} | ${drB} | ${drC} | ${dr8}`,
  },
}
