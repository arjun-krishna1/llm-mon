import { bassLine, comp } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { LEADER_A, LEADER_C, LEADER_MEL_A, LEADER_MEL_C } from './battle_leader.ts'

// The leader is down to their last LLMMON: battle_leader's motifs a tone higher (A minor),
// 180 bpm, with a new 16th-note C section. 1-bar sting, then A (8) B (8, the heroic tune
// in C major) C (8, frantic, E7 back to Am).

const up = (chart: string) =>
  chart.replace(/\b([A-G][#b]?)/g, (r) => ({ G: 'A', F: 'G', Eb: 'F', D: 'E', C: 'D', Bb: 'C' } as Record<string, string>)[r] ?? r)

const I = 'E'
const A = up(LEADER_A) // Am | G | F | E ...
const B = up(LEADER_C) // F | G | C | Am ... | E
const C = 'Am | F | Dm | E | Am | F | Dm E | E7'

const MEL_I = 'E5:16 G#5:16 B5:16 E6:16 -:8 B5:8 E6:16 -:16 E6:16 -:16 G#6:4'
const melA = transpose(LEADER_MEL_A, 2)
const melB = transpose(LEADER_MEL_C, 2)
const melC = `A5:16 E5:16 A5:16 C6:16 E6:8 C6:8 A5:16 C6:16 E6:16 C6:16 A5:8 E5:8 | A5:16 F5:16 A5:16 C6:16 F6:8 C6:8 A5:16 C6:16 F6:16 C6:16 A5:8 F5:8 |
  A5:16 F5:16 A5:16 D6:16 F6:8 D6:8 A5:16 D6:16 F6:16 D6:16 A5:8 F5:8 | G#5:16 E5:16 G#5:16 B5:16 E6:8 B5:8 G#5:8 B5:8 E6:4 |
  E6:4. D6:8 C6:4 A5:4 | C6:4. A5:8 F5:4 A5:4 | D5:8 F5:8 A5:8 D6:8 E6:8 B5:8 G#5:8 E5:8 | D6:4 B5:4 G#5:4 E5:4`

const beat = 'kk:8 h:16 h:16 s:8 h:8 kk:8 kk:8 s:8 h:16 h:16'
const fill = 'kk:8 s:16 s:16 s:8 kk:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:16 h:16 s:8 h:8 kk:8 kk:8 s:8 h:16 h:16 (${beat})x6 ${fill}`
const drC = `(kk:16 kk:16 s:16 kk:16 kk:16 kk:16 s:16 m:16 kk:16 kk:16 s:16 kk:16 kk:16 m:16 s:16 m:16)x7 ${fill}`

export const leader_last: SongDef = {
  id: 'leader_last',
  title: 'Last One Standing',
  mood: 'short, intense: the leader theme pushed higher and faster',
  key: 'A minor',
  bpm: 180,
  gain: 0.93,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.16 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'arpfast' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'pulse8', { center: 'E4', v: 10, mel: MEL_I }),
    w: 'E2:8 E2:8 E3:8 E2:8 E2:8 E3:8 E2:8 E3:8',
    n: 's:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 s:16 s:16 c:4',
  },
  loop: {
    p1: `${melA} | @brass ${melB} | @lead12 ${melC}`,
    p2: `${comp(A, 'pulse8', { center: 'E4', v: 10, mel: melA })} | ${comp(B, 'up16', { center: 'F4', v: 10, inst: 'broken', mel: melB })} | ${comp(C, 'pulse8', { center: 'E4', v: 10, mel: melC })}`,
    w: `${bassLine(A, 'drive16', { center: 'A2' })} | ${bassLine(B, 'oct8', { center: 'A2' })} | ${bassLine(C, 'drive16', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${drC}`,
  },
}
