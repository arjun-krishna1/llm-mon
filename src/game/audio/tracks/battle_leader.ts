import { bassLine, comp, riff } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Gym leader battle: the biggest battle theme yet. G minor (harmonic D / D7 resolving to Gm),
// 162 bpm. 4-bar sting, then A (8, driving minor) B (8, climbing) C (8, heroic Eb-F-Bb in
// brass) C' (8, heroic answer that turns back to D for the loop).
// leader_last.ts reuses the A and C motifs a tone higher and faster.

const I = 'Gm | Eb F | Gm | D'
export const LEADER_A = 'Gm | F | Eb | D | Gm | F | Eb | D'
const B = 'Cm | Gm | Cm | D | Eb | F | Gm F | D'
export const LEADER_C = 'Eb | F | Bb | Gm | Eb | F | Bb | D'
const C2 = 'Eb | F | D | Gm | Eb | F | Cm | D'

const MEL_I = `G5:8 -:8 G5:8 -:8 Bb5:8 -:8 D6:4 | Eb6:4 C6:8 Eb6:8 F6:4 D6:8 F6:8 |
  G6:8 -:8 D6:8 -:8 Bb5:8 -:8 G5:4 | F#5:8 A5:8 D6:8 F#6:8 A6:4 -:4`

/** The leader motif: up the minor triad, a held 3rd, a step back. */
export const LEADER_MEL_A = `G5:8 D5:8 G5:8 A5:8 Bb5:4. A5:8 | A5:8 F5:8 C5:8 F5:8 A5:4 G5:8 F5:8 | G5:4. Eb5:8 Bb4:8 Eb5:8 G5:8 Bb5:8 | A5:4. F#5:8 D5:4 A4:4 |
  G5:8 D5:8 G5:8 A5:8 Bb5:8 C6:8 D6:8 Bb5:8 | C6:4. A5:8 F5:8 A5:8 C6:8 F6:8 | Eb6:8 Bb5:8 G5:8 Bb5:8 Eb6:8 F6:8 G6:8 Eb6:8 | D6:4. A5:8 F#5:4 D5:4`
const melB = `Eb6:4. D6:8 C6:4 G5:4 | D6:4. C6:8 Bb5:4 G5:4 | C6:8 Eb6:8 G6:8 Eb6:8 C6:8 G5:8 Eb5:8 G5:8 | F#5:4 A5:4 D6:4 F#6:4 |
  G6:4. F6:8 Eb6:4 Bb5:4 | F6:4. C6:8 A5:4 F5:4 | G5:8 Bb5:8 D6:8 G6:8 F6:8 C6:8 A5:8 F5:8 | D6:2 A5:4 F#5:4`
/** The heroic tune (brass). */
export const LEADER_MEL_C = `G5:4. Bb5:8 Eb6:2 | F6:4. C6:8 A5:4 C6:4 | D6:2. Bb5:8 C6:8 | D6:4 Bb5:4 G5:2 |
  G5:4. Bb5:8 Eb6:4 G6:4 | F6:4. Eb6:8 C6:4 A5:4 | Bb5:4 D6:4 F6:4 D6:4 | A5:2 F#5:2`
const melC2 = `G5:4. Bb5:8 Eb6:2 | F6:4. C6:8 A5:4 C6:4 | F#6:4. D6:8 A5:2 | G6:2. D6:4 |
  Eb6:4 G6:4 Bb5:4 Eb6:4 | C6:4 F6:4 A5:4 C6:4 | C6:8 Eb6:8 G6:8 Eb6:8 C6:8 G5:8 Eb5:8 C5:8 | D5:8 F#5:8 A5:8 D6:8 F#6:4 -:4`

const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8 (${beat})x6 ${fill}`
const drB = `(kk:16 kk:16 h:8 s:8 h:8 kk:8 kk:16 kk:16 s:8 m:8)x7 ${fill}`
const march = 'kk:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16'
const drC = `c:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16 (${march})x6 kk:8 s:16 s:16 s:8 kk:8 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16`

export const battle_leader: SongDef = {
  id: 'battle_leader',
  title: 'Gym Leader!',
  mood: 'bold, driving, heroic second half',
  key: 'G minor',
  bpm: 162,
  gain: 0.95,
  echo: { beats: 0.5, feedback: 0.18, wet: 0.18 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${LEADER_A} | ${B} | ${LEADER_C} | ${C2}` },
  intro: {
    p1: `@brass ${MEL_I}`,
    p2: comp(I, 'pulse8', { center: 'G4', v: 10, inst: 'arpfast', mel: MEL_I }),
    w: 'G2:8 -:8 G2:8 -:8 G2:8 -:8 G2:4 | Eb2:4 Eb2:8 Eb2:8 F2:4 F2:8 F2:8 | G2:8 -:8 G2:8 -:8 G2:8 -:8 G2:4 | D2:8 D2:8 D2:8 D2:8 D3:4 -:4',
    n: 'c:8 -:8 kk:8 -:8 kk:8 -:8 kk:4 | kk:4 s:8 s:8 kk:4 s:8 s:8 | c:8 -:8 kk:8 -:8 kk:8 -:8 kk:4 | s:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 tl:16 tl:16 s:16 s:16 s:16 s:16',
  },
  loop: {
    p1: `@lead ${LEADER_MEL_A} | ${melB} | @brass ${LEADER_MEL_C} | ${melC2}`,
    p2: `${comp(LEADER_A, 'up16', { center: 'E4', v: 10, mel: LEADER_MEL_A })} | ${comp(B, 'pulse8', { center: 'E4', v: 10, inst: 'arpfast', mel: melB })} | ${comp(LEADER_C, 'guide', { center: 'D5', v: 11, inst: 'harm50', mel: LEADER_MEL_C })} | ${comp(C2, 'up16', { center: 'E4', v: 10, inst: 'broken', mel: melC2 })}`,
    w: `${bassLine(LEADER_A, 'oct8', { center: 'G2' })} | ${bassLine(B, 'drive16', { center: 'G2' })} | ${riff(LEADER_C, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'G2' })} | ${bassLine(C2, 'oct8', { center: 'G2' })}`,
    n: `${dr8} | ${drB} | ${drC} | ${dr8}`,
  },
}
