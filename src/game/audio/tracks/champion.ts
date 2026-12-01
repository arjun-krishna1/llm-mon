import { bassLine, comp, riff } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { LAB_MOTIF } from './motifs.ts'

// Champion Karpathy. His theme is the professor's motif from the very first lab (lab.ts,
// LAB_MOTIF: up the Dm triad, a step back down, the B-natural turn), the first tune the
// player heard after the title.
//
// champion: his room / the approach / after the battle. D dorian, like the lab, 96 bpm. The
// 2-bar intro is LAB_MOTIF word for word on the music box, as small as it was in the lab;
// then it is grand: the same pitches broadened into a processional on brass (D F A | G F E |
// D B D | F D A), climbing to the octave. A (8, G -> Dm, the plagal close dorian allows)
// B (8, half cadence on Am) A' (8, flute, counter-line).
//
// battle_champion: the battle. E dorian, 172 bpm. LAB_MOTIF a tone up, in its original
// bouncy 8ths, which at battle speed become a sprint; then the broadened version on brass
// (C), so both of his faces are in the fight. 4-bar sting, then A (8) B (8, half cadence on
// Bm) C (8, the grand motif) A' (8).

/** The broadened ("grand") professor's motif, D dorian: LAB_MOTIF's pitches at half speed, legato. */
export const CHAMPION_MOTIF = 'D5:4. F5:8 A5:2 | G5:4. F5:8 E5:2 | D5:4. B4:8 D5:2 | F5:4 D5:4 A4:2'

const I = 'Dm | G'
const A = 'Dm | C | G | Dm | F | C | Em G | Dm'
const B = 'F | C | G | Dm | F | C | G | Am'

const melA = `${CHAMPION_MOTIF} | A5:4. C6:8 F6:2 | E6:4. D6:8 C6:2 | B5:4 G5:4 B5:4 D6:4 | D6:2. -:4`
const melB = `A5:4. C6:8 F6:4 C6:4 | E6:4. D6:8 C6:4 G5:4 | B5:4. A5:8 G5:4 D6:4 | F6:2 D6:4 A5:4 |
  C6:4. F6:8 A6:4 F6:4 | G6:4. E6:8 C6:4 E6:4 | D6:4 B5:4 G5:4 B5:4 | C6:2 E6:2`
const counter = '@harm50 v8 A4:2 F4:2 | G4:2 E4:2 | G4:2 B4:2 | A4:2 F4:2 | A4:2 C5:2 | G4:2 E4:2 | G4:2 G4:2 | F4:2. -:4'

const proc = 'k:4 -:4 sl:4 -:4'
const roll = 'tl:16 tl:16 tl:16 tl:16 t:16 t:16 t:16 t:16'
const phrase = `c:4 -:4 sl:4 -:4 (${proc})x6 k:4 -:4 ${roll}`

export const champion: SongDef = {
  id: 'champion',
  title: 'Champion Karpathy',
  mood: "the professor's motif from the first lab, now grand",
  key: 'D dorian',
  bpm: 96,
  gain: 0.86,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'brass' }, p2: { inst: 'harm50' }, w: { inst: 'basslong' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: `@musicbox ${LAB_MOTIF}`,
    p2: '-:1 | -:1',
    w: 'D3:1 | G2:1',
    n: '-:1 | -:2 tl:16 tl:16 tl:16 tl:16 t:16 t:16 t:16 t:16',
  },
  loop: {
    p1: `@brass ${melA} | ${melB} | @flute ${melA}`,
    p2: [
      comp(A, 'guide', { center: 'F4', v: 9, inst: 'harm50', mel: melA }),
      comp(B, 'alberti8', { center: 'F4', v: 8, inst: 'brokensoft', mel: melB }),
      counter,
    ].join(' | '),
    w: `${bassLine(A, 'rf2', { center: 'F2' })} | ${bassLine(B, 'rf', { center: 'F2' })} | ${bassLine(A, 'rf2', { center: 'F2' })}`,
    n: `${phrase} | ${phrase} | ${phrase}`,
  },
}

// ---------------------------------------------------------------------------

const BI = 'G | A | Bm | Bm'
const BA = 'Em | A | Em | A | G | D | A | Em'
const BB = 'G | A | Bm | Em | G | A | F#m | Bm'
const BC = 'Em | D | A | Em | G | D | F#m A | Em'

/** LAB_MOTIF a tone up (E dorian), in the original 8ths. */
export const LAB_MOTIF_E = transpose(LAB_MOTIF, 2)

const BMEL_I = `G5:8 -:8 G5:8 -:8 B5:4 D6:4 | A5:8 -:8 A5:8 -:8 C#6:4 E6:4 | F#6:4. D6:8 B5:4 F#5:4 | B5:8 D6:8 F#6:8 B6:8 B6:2`
const bmelA = `${LAB_MOTIF_E} | E5:8 -:8 G5:8 B5:8 -:8 E6:8 D6:8 B5:8 | C#6:8 -:8 A5:8 C#6:8 -:8 E6:8 C#6:8 A5:8 |
  B5:4. G5:8 D6:4 B5:4 | A5:4. F#5:8 D6:4 A5:4 | C#6:8 E6:8 A6:8 E6:8 C#6:8 A5:8 E5:8 C#5:8 | E5:4 B4:4 E5:4 -:4`
const bmelB = `B5:4. D6:8 G6:4 D6:4 | C#6:4. E6:8 A6:4 E6:4 | D6:4. B5:8 F#5:4 B5:4 | G5:2 E5:4 B4:4 |
  D6:8 B5:8 G5:8 B5:8 D6:4 G6:4 | E6:8 C#6:8 A5:8 C#6:8 E6:4 A5:4 | A5:4 F#5:4 C#6:4 A5:4 | B5:2 F#5:2`
// CHAMPION_MOTIF a tone up, on brass, then on to the octave
export const CHAMPION_GRAND_E = `${transpose(CHAMPION_MOTIF, 2)} | B5:4. D6:8 G6:2 | F#6:4. E6:8 D6:2 | C#6:4 A5:4 C#6:4 E6:4 | E6:2. -:4`

const bmelC = CHAMPION_GRAND_E

const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8 (${beat})x6 ${fill}`
const drB = `(kk:16 kk:16 h:8 s:8 h:8 kk:8 kk:16 kk:16 s:8 m:8)x7 ${fill}`
const half = 'kk:4 h:8 h:8 s:4 h:8 h:8'
const drC = `c:4 h:8 h:8 s:4 h:8 h:8 (${half})x6 kk:8 kk:8 s:8 s:8 t:16 t:16 tl:16 tl:16 s:8 s:8`

export const battle_champion: SongDef = {
  id: 'battle_champion',
  title: 'Champion Karpathy!',
  mood: "the last League battle: the professor's motif at a sprint, then grand",
  key: 'E dorian',
  bpm: 172,
  gain: 0.78,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: BI, loop: `${BA} | ${BB} | ${BC} | ${BA}` },
  intro: {
    p1: `@brass ${BMEL_I}`,
    p2: comp(BI, 'pulse8', { center: 'E4', v: 9, inst: 'arpfast', mel: BMEL_I }),
    w: 'G2:8 -:8 G2:8 -:8 G2:8 D3:8 G3:4 | A2:8 -:8 A2:8 -:8 A2:8 E3:8 A3:4 | B2:8 B2:8 B2:8 B2:8 B2:8 B2:8 F#2:8 B2:8 | B2:8 B2:8 B2:8 B2:8 B3:4 -:4',
    n: 'c:8 -:8 kk:8 -:8 kk:8 s:8 kk:4 | kk:8 -:8 kk:8 -:8 kk:8 s:8 kk:4 | kk:8 s:8 kk:8 s:8 kk:8 s:8 kk:8 s:8 | s:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 tl:16 tl:16 s:16 s:16 s:16 s:16',
  },
  loop: {
    p1: `@lead ${bmelA} | ${bmelB} | @brass ${bmelC} | @lead50 ${bmelA}`,
    p2: [
      comp(BA, 'stab', { center: 'E4', v: 10, inst: 'arp', mel: bmelA }),
      comp(BB, 'up16', { center: 'E4', v: 9, mel: bmelB }),
      comp(BC, 'guide', { center: 'G4', v: 10, inst: 'harm50', mel: bmelC }),
      comp(BA, 'up16', { center: 'E4', v: 9, mel: bmelA }),
    ].join(' | '),
    w: [
      riff(BA, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'G2' }),
      bassLine(BB, 'drive16', { center: 'G2' }),
      bassLine(BC, 'oct8', { center: 'G2' }),
      riff(BA, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'G2' }),
    ].join(' | '),
    n: `${dr8} | ${drB} | ${drC} | ${dr8}`,
  },
}
