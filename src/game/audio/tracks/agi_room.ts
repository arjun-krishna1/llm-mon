import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The room behind the round door ("OPENS IN ABOUT TWO YEARS"): AGI, the mythical, a soft
// shape of light whose ring of runes never quite closes. Soft, open and unresolved in a
// peaceful way: no menace, no triumph. D mixolydian (C natural: no leading tone pulling
// anywhere), 64 bpm, flute and a music box over tine ripples and a held bass, wind and a
// little glass.
// Unresolved by design: the tonic D only ever passes through the middle of a phrase. Every
// phrase ends on Am (the dominant, a half cadence) and the loop starts again on G, so the
// music never arrives; and nothing in it is dissonant, so the waiting is calm.
// 2-bar intro (`G | Am`), then A (8, flute) and B (8, music box), each ending on Am.

const I = 'G | Am'
export const AGI_CHART_A = 'G | D | C | G | Em | C | G | Am'
export const AGI_CHART_B = 'C | G | D | Bm | C | G | Em | Am'
const A = AGI_CHART_A
const B = AGI_CHART_B

const MEL_I = 'D5:2 B4:2 | C5:2 E5:2'
const melA = `D5:2 G5:4 B5:4 | A5:2. F#5:4 | E5:2 G5:4 C6:4 | B5:1 |
  G5:2 B5:4 E6:4 | E6:2. C6:4 | D6:2 B5:4 G5:4 | A5:2 E5:2`
const melB = `G5:2. E5:4 | D5:2 G5:2 | F#5:2 A5:4 D6:4 | D6:2. B5:4 |
  C6:2 G5:4 E5:4 | D5:2 B5:4 D6:4 | E6:2 G5:4 B5:4 | A5:2. E5:4`

const air = 'gl:4 -:4 -:4 gl:8 gl:8'
const phrase = `wd:4 -:4 -:2 (${air})x3 wd:4 -:4 gl:4 -:4 (${air})x3`

export const agi_room: SongDef = {
  id: 'agi_room',
  title: 'AGI',
  mood: 'soft, open, peacefully unresolved: no menace, no triumph',
  key: 'D mixolydian',
  bpm: 64,
  gain: 0.82,
  echo: { beats: 1, feedback: 0.16, wet: 0.19 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'tine' }, w: { inst: 'basssoft' }, n: { gain: 0.55 } },
  chords: { intro: I, loop: `${A} | ${B}` },
  intro: {
    p1: `@flute v10 ${MEL_I}`,
    p2: comp(I, 'up8', { center: 'E4', v: 7, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'hold', { center: 'A2' }),
    n: 'wd:4 -:4 -:2 | -:2 gl:4 -:4',
  },
  loop: {
    p1: `@flute v11 ${melA} | @musicbox v13 ${melB}`,
    p2: `${comp(A, 'up8', { center: 'E4', v: 8, inst: 'tine', mel: melA })} | ${comp(B, 'up16', { center: 'E4', v: 7, inst: 'tine', mel: melB })}`,
    w: `${bassLine(A, 'rf2', { center: 'A2' })} | ${bassLine(B, 'hold', { center: 'A2' })}`,
    n: `${phrase} | ${phrase}`,
  },
}
