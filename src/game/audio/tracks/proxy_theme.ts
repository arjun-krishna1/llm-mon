import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Proxy, the Benchmark Corp mascot: an irresistibly cute music-box waltz. G major, 3/4,
// 104 bpm. The hook (PROXY_MOTIF) is built to be transformed later: in G minor it becomes
// G Bb A G | D Bb | C Eb D C | A, and it survives slowing down, reharmonising and
// fragmenting (the first bar alone is recognisable).
// 1-bar wind-up, then A (8) A' (8, with a light tick) B (8) A'' (8).

const BT = 144
export const PROXY_MOTIF = 'G5:4 B5:8 A5:8 G5:4 | D6:2 B5:4 | C6:4 E6:8 D6:8 C6:4 | A5:2.'

const I = 'D7'
const A = 'G | G | C | D | G | Em | D7 | G'
const B = 'C | G | Am | D | C | G | Am:4 D7:2 | G'

const MEL_I = 'D6:8 C6:8 B5:8 A5:8 G5:8 F#5:8'
const melA = `${PROXY_MOTIF} | B5:4 D6:8 C6:8 B5:4 | G5:2 E5:4 | F#5:4 A5:8 G5:8 F#5:4 | G5:2.`
const melB = 'E6:4. D6:8 C6:4 | D6:4 B5:2 | C6:4. B5:8 A5:4 | A5:2 F#5:4 | G5:4 C6:4 E6:4 | D6:4 B5:4 G5:4 | C6:4 A5:4 F#5:4 | G5:2.'

const tick = '-:4 hs:4 hs:4'

export const proxy_theme: SongDef = {
  id: 'proxy_theme',
  title: 'Proxy',
  mood: 'irresistibly cute music box, simple and memorable',
  key: 'G major',
  bpm: 104,
  sig: [3, 4],
  gain: 1.0,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.16 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'tine' }, w: { inst: 'basssoft', gain: 0.85 }, n: { gain: 0.6 } },
  chords: { intro: I, loop: `${A} | ${A} | ${B} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: '-:2.',
    w: 'D3:2.',
    n: '-:2.',
  },
  loop: {
    p1: `${melA} | ${melA} | ${melB} | ${melA}`,
    p2: `${comp(A, 'waltz', { barTicks: BT, center: 'D5', v: 10, mel: melA })} | ${comp(A, 'up8', { barTicks: BT, center: 'D5', v: 9, mel: melA })} | ${comp(B, 'waltz', { barTicks: BT, center: 'D5', v: 10, mel: melB })} | ${comp(A, 'up8', { barTicks: BT, center: 'D5', v: 9, mel: melA })}`,
    w: bassLine(`${A} | ${A} | ${B} | ${A}`, 'waltz', { barTicks: BT, center: 'G2', v: 11 }),
    n: `-:2. | (-:2.)x7 | (${tick})x8 | (${tick})x8 | (-:2.)x8`,
  },
}
