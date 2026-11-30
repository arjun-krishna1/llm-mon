import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Gym 6, Waterloo: van den Oord's Wave Tower. Each floor merges two rooms below and sees
// twice as far. Bb minor (F major only where it leads home), 118 bpm.
// The dilations are audible two ways:
// - the hook cell: notes 1, 2, 4 and 8 sixteenths long (onsets 0, 1, 3, 7), climbing
//   1, 2 and then 4 scale steps, so each gap and each leap doubles;
// - the `dilate` accompaniment: a 4-bar cycle whose step doubles every bar (16ths, 8ths,
//   quarters, halves) while its span widens by octaves.
// 2-bar intro (the dilate figure alone), then A (8, the cell, Ebm F -> Bbm) B (8, long
// notes over the dilations, half cadence on F) A' (8, flute, Alberti 8ths) C (8, the top
// floor: the cell on every chord, Gb -> F into the loop).

const I = 'Bbm | F'
const A = 'Bbm | Gb | Ebm | F | Bbm | Gb | Ebm F | Bbm'
const B = 'Gb | Db | Ebm | Bbm | Gb | Db | Ebm | F'
const C = 'Db | Ab | Gb | Db | Ebm | Bbm | Gb | F'

/** The hook: four notes 1, 2, 4, 8 sixteenths long, each leap twice the last (in scale steps). */
const cell = (a: string, b: string, c: string, d: string) => `${a}:16 ${b}:8 ${c}:4 ${d}:2 -:16`

const MEL_I = '-:1 | -:2 A4:4 C5:4'
const melA = `${cell('Bb4', 'C5', 'Eb5', 'Bb5')} | ${cell('Db5', 'Eb5', 'Gb5', 'Db6')} | ${cell('Eb5', 'F5', 'Ab5', 'Eb6')} | C6:4. A5:8 F5:4 C5:4 |
  ${cell('F5', 'Gb5', 'Bb5', 'F6')} | Gb5:4. Eb5:8 Db5:4 Bb4:4 | Bb5:4 Gb5:4 A5:4 C6:4 | Bb5:2. -:4`
const melB = `Db6:2 Bb5:4 Gb5:4 | Ab5:4. F5:8 Db6:2 | Bb5:4. Gb5:8 Eb6:2 | Db6:2. -:4 |
  Db6:4. Bb5:8 Gb5:4 Db6:4 | F6:4. Eb6:8 Db6:4 Ab5:4 | Eb6:4 Bb5:4 Gb5:4 Eb5:4 | C6:2 A5:2`
const melC = `${cell('Db5', 'Eb5', 'Gb5', 'Db6')} | ${cell('Ab4', 'Bb4', 'Db5', 'Ab5')} | Db6:16 Bb5:8 Gb5:4 Db5:2 -:16 | F5:4. Ab5:8 Db6:2 |
  ${cell('Eb5', 'F5', 'Ab5', 'Eb6')} | ${cell('Bb4', 'C5', 'Eb5', 'Bb5')} | Db6:4. Bb5:8 Gb5:4 Bb5:4 | C6:4. A5:8 F5:2`

// signal flow: a kick on every layer boundary, hats that thin out like the dilations
const flow = 'k:8 h:16 h:16 s:8 h:8 k:8 h:8 s:8 h:8'
const flowFill = 'k:8 h:16 h:16 s:8 h:8 s:16 s:16 t:16 t:16 th:16 t:16 tl:8'
const dr8 = `(${flow})x7 ${flowFill}`
const drB = `(k:8 h:16 h:16 sl:8 h:8 k:8 h:8 sl:8 h:8)x7 ${flowFill}`

export const gym_wave: SongDef = {
  id: 'gym_wave',
  title: 'Wave Tower',
  mood: "van den Oord's WaveNet tower: arpeggios whose step and span double floor by floor",
  key: 'Bb minor',
  bpm: 118,
  gain: 0.84,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'brokensoft' }, w: { inst: 'bass' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'dilate', { center: 'F4', v: 8, mel: MEL_I }),
    w: bassLine(I, 'hold', { center: 'A2' }),
    n: `k:4 -:4 k:4 -:4 | ${flowFill}`,
  },
  loop: {
    p1: `@lead12 ${melA} | @leadsoft ${melB} | @flute ${melA} | @lead12 ${melC}`,
    p2: `${comp(A, 'up16', { center: 'F4', v: 8, mel: melA })} | ${comp(B, 'dilate', { center: 'F4', v: 9, mel: melB })} | ${comp(A, 'alberti8', { center: 'F4', v: 8, mel: melA })} | ${comp(C, 'dilate', { center: 'F4', v: 9, mel: melC })}`,
    w: `${bassLine(A, 'oct8', { center: 'A2' })} | @basslong ${bassLine(B, 'rf', { center: 'A2' })} | @bass ${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(C, 'stride8', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${dr8}`,
  },
}
