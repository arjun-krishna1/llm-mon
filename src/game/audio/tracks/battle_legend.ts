import { bassLine, comp, riff } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { LENET_MOTIF } from './legend_lenet.ts'

// Legendary battle (LeNet first; any Ancestor or legendary after it). Eb minor (Bb major
// only where it leads home; Cb is written B), 168 bpm. Weightier than battle_leader: the
// LeNet motif in brass in the sting, then at double speed as the A-section hook.
// 4-bar sting, then A (8, the motif driving) B (8, climbing, half cadence on Bb)
// C (8, the heroic relative-major tune, Gb Db Cb) C' (8, turns back to Bb for the loop).

const I = 'Cb | Bb | Ebm | Ebm'
const A = 'Ebm | Db | Cb | Bb | Ebm | Db | Abm Bb | Ebm'
const B = 'Abm | Ebm | Abm | Bb | Cb | Db | Ebm Db | Bb'
const C = 'Gb | Db | Cb | Gb | Gb | Db | Cb | Bb'
const C2 = 'Cb | Db | Ebm | Ebm | Cb | Db | Abm | Bb'

const MEL_I = `B5:8 -:8 B5:8 -:8 Gb5:8 -:8 Eb5:4 | D5:8 -:8 F5:8 -:8 Bb5:4 D6:4 | ${transpose(LENET_MOTIF, -5)}`
const melA = `Bb4:8 Eb5:8 F5:8 Gb5:8 ~:4 Eb5:4 | F5:8 Ab5:8 Db6:8 Ab5:8 F5:8 Ab5:8 Db6:4 | Gb5:8 Eb5:8 B4:8 Eb5:8 Gb5:8 B5:8 Eb6:4 | F5:4. D5:8 Bb4:4 D5:4 |
  Bb4:8 Eb5:8 F5:8 Gb5:8 ~:4 Bb5:4 | Ab5:4. F5:8 Db5:4 F5:4 | B5:4 Ab5:4 Bb5:4 D6:4 | Eb6:4 Bb5:8 Gb5:8 Eb5:4 -:4`
const melB = `Eb5:8 Ab5:8 B5:8 Eb6:8 ~:4 B5:4 | Eb5:8 Gb5:8 Bb5:8 Eb6:8 ~:4 Bb5:4 | Ab5:8 B5:8 Eb6:4 B5:4 Ab5:4 | F5:8 Bb5:8 D6:8 F6:8 ~:4 D6:4 |
  Gb5:4. Eb5:8 B4:4 Eb5:4 | F5:4. Ab5:8 Db6:4 F6:4 | Gb6:4 Eb6:4 F6:4 Db6:4 | D6:2 Bb5:4 F5:4`
const melC = `Db5:4. Gb5:8 Bb5:2 | Ab5:4. F5:8 Db6:2 | Eb6:4. Db6:8 B5:4 Gb5:4 | Bb5:2 Gb5:4 Db5:4 |
  Db5:4. Gb5:8 Bb5:4 Db6:4 | F6:4. Eb6:8 Db6:4 Ab5:4 | Eb6:4 B5:4 Gb5:4 Eb5:4 | F5:4 Bb5:4 D6:2`
const melC2 = `Gb5:4. B5:8 Eb6:2 | F6:4. Db6:8 Ab5:4 Db6:4 | Eb6:4 Bb5:8 Gb5:8 Eb5:4 Gb5:4 | Bb5:2. -:4 |
  Gb5:4. B5:8 Eb6:4 B5:4 | Ab5:4. Db6:8 F6:4 Db6:4 | Eb6:8 B5:8 Ab5:8 Eb5:8 Ab5:8 B5:8 Eb6:4 | D6:8 Bb5:8 F5:8 D5:8 F5:8 Bb5:8 D6:4`

const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8 (${beat})x6 ${fill}`
const drB = `(kk:16 kk:16 h:8 s:8 h:8 kk:8 kk:16 kk:16 s:8 m:8)x7 ${fill}`
const march = 'kk:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16'
const drC = `c:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16 (${march})x6 ${fill}`

export const battle_legend: SongDef = {
  id: 'battle_legend',
  title: 'Legendary Battle!',
  mood: 'a legendary fight: weighty, driving, an old motif made urgent',
  key: 'Eb minor',
  bpm: 168,
  gain: 0.88,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${C} | ${C2}` },
  intro: {
    p1: `@brass ${MEL_I}`,
    p2: comp(I, 'pulse8', { center: 'G4', v: 9, inst: 'arpfast', mel: MEL_I }),
    w: 'B2:8 -:8 B2:8 -:8 B2:8 -:8 B2:4 | Bb2:8 -:8 Bb2:8 -:8 Bb2:8 -:8 Bb2:4 | Eb2:8 Eb2:8 Eb3:8 Eb2:8 Eb2:8 Eb2:8 Eb3:8 Eb2:8 | Eb2:8 Eb2:8 Eb3:8 Eb2:8 Bb2:8 Bb2:8 Bb2:8 Bb2:8',
    n: `c:8 -:8 kk:8 -:8 kk:8 -:8 kk:4 | c:8 -:8 kk:8 -:8 kk:4 kk:4 | ${beat} | ${fill}`,
  },
  loop: {
    p1: `@lead ${melA} | ${melB} | @brass ${melC} | ${melC2}`,
    p2: `${comp(A, 'up16', { center: 'G4', v: 9, mel: melA })} | ${comp(B, 'pulse8', { center: 'G4', v: 9, inst: 'arpfast', mel: melB })} | ${comp(C, 'alberti8', { center: 'G4', v: 10, inst: 'harm', mel: melC })} | ${comp(C2, 'up16', { center: 'G4', v: 9, inst: 'broken', mel: melC2 })}`,
    w: `${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(B, 'drive16', { center: 'A2' })} | ${riff(C, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'A2' })} | ${bassLine(C2, 'oct8', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${drC} | ${dr8}`,
  },
}
