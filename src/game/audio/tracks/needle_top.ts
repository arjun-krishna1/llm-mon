import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The top of the Needle (post-game, Seattle): above the rain, glass all round, the city far
// below. Still, high and glassy: music-box tines high up, tine ripples, a held bass, glass
// ticks and a slow wind. G mixolydian (F natural; F major is the colour chord), 66 bpm, 3/4
// with one strong beat a bar, so nothing marches.
// 2-bar intro (`C | G`: a held fifth and a bell), then
// A (8): a slow high tune on the music box over tine 8ths; C -> G, a plagal close.
// B (8): flute, a little lower and warmer over soft Alberti 8ths; half cadence on Dm,
// Dm -> G at the seam.

const I = 'C | G'
const A = 'G | F | C | G | Em | F | C | G'
const B = 'Am | Em | F | C | Am | Em | F | Dm'

const MEL_I = '@bell E6:4 G6:2 | D6:2.'
const melA = `B5:4 D6:2 | C6:2. | E6:4 G6:4 E6:4 | D6:2. |
  B5:4 E6:2 | F6:4 C6:2 | E6:4. D6:8 C6:4 | B5:2.`
const melB = `C6:4 E6:2 | B5:2. | A5:4 C6:4 F6:4 | E6:2. |
  E6:4 C6:4 A5:4 | G5:4 B5:4 E6:4 | F6:2 C6:4 | D6:2.`

const still = 'gl:4 -:4 gl:8 gl:8'
const phrase = `wd:4 -:4 gl:8 gl:8 (${still})x3 gl:4 -:4 gl:16 gl:16 gl:8 (${still})x3`

export const needle_top: SongDef = {
  id: 'needle_top',
  title: 'Above the Rain',
  mood: 'still, high, glassy: the top of the Needle',
  key: 'G mixolydian',
  bpm: 66,
  sig: [3, 4],
  gain: 0.84,
  echo: { beats: 1, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'tine' }, w: { inst: 'basssoft' }, n: { gain: 0.6 } },
  chords: { intro: I, loop: `${A} | ${B}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { center: 'E4', v: 8, inst: 'tine', mel: MEL_I, barTicks: 144 }),
    w: bassLine(I, 'hold', { center: 'G2', barTicks: 144 }),
    n: 'wd:4 -:2 | gl:4 -:4 gl:4',
  },
  loop: {
    p1: `@musicbox ${melA} | @flute v10 ${melB}`,
    p2: `${comp(A, 'up8', { center: 'E4', v: 9, inst: 'tine', mel: melA, barTicks: 144 })} | ${comp(B, 'alberti8', { center: 'E4', v: 8, inst: 'brokensoft', mel: melB, barTicks: 144 })}`,
    w: `${bassLine(A, 'hold', { center: 'G2', barTicks: 144 })} | ${bassLine(B, 'hold', { center: 'G2', barTicks: 144 })}`,
    n: `${phrase} | ${phrase}`,
  },
}
