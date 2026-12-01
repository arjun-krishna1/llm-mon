import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'
import { transpose } from '../pattern.ts'
import { augment, chartT, TITLE_MOTIF } from './motifs.ts'

// The Summit: the last town, high up, thin air, everything nearly done. Hopeful, spacious.
// F# major (a major third above the title's D: higher up), 92 bpm. The title motif
// broadened: TITLE_MOTIF in augmentation (every note twice as long) a third up, on a high flute, over tine arpeggios and
// a held bass, with a wind swell at every phrase and almost no drums.
// 2-bar intro (B -> C#, tines climbing), then A (8, the broadened motif, C# -> F#)
// B (8, the hopeful climb, half cadence on C#) A' (8, the motif again over held guide tones).
// (Written out in E major below and transposed up a tone: E# is spelled F.)

const UP = 2
const I = chartT('A | B', UP)
/** The A section as written (E major, before the transposition up a tone), for the credits. */
export const SUMMIT_CHART_A_E = 'E | E | A | C#m | A | B | C#m B | E'
const A = chartT(SUMMIT_CHART_A_E, UP)
const B = chartT('A | E | F#m | C#m | A | E | F#m | B', UP)

/** TITLE_MOTIF, twice as slow and a major third higher (F#5 C#5 F#5 G#5 | A#5 ... ). */
export const SUMMIT_MOTIF = augment(TITLE_MOTIF, 2, 4)

const MEL_I = transpose('-:2 C#5:4 E5:4 | F#5:2 D#5:2', UP)
// the broadened motif's second bar is rewritten for the new chords: the high G# held, the
// turn moved into bar 4 (A, then C#m)
export const SUMMIT_MEL_A_E = `E5:4. B4:8 E5:4 F#5:4 | G#5:2. F#5:4 | E5:4 C#5:4 A5:2 | G#5:4. F#5:8 E5:2 |
  A5:4. C#6:8 B5:4 A5:4 | D#5:4 F#5:4 B5:2 | G#5:4 E5:4 F#5:4 D#5:4 | E5:2. -:4`
const melA = transpose(SUMMIT_MEL_A_E, UP)
const melB = transpose(`C#6:4. B5:8 A5:4 E5:4 | B5:2 G#5:4 E5:4 | A5:4. G#5:8 F#5:4 C#6:4 | E6:2 C#6:4 G#5:4 |
  E6:4. C#6:8 A5:4 C#6:4 | B5:4. G#5:8 E5:4 G#5:4 | A5:4 F#5:4 C#6:4 A5:4 | B5:2 D#6:2`, UP)

// thin air: a soft kick on 1, a shaker on the off-beats, a wind swell opening each phrase
const air = '(k:4 -:8 hs:8 -:4 hs:4)'
const phrase = `wd:4 -:8 hs:8 -:4 hs:4 ${air}x6 k:4 -:8 hs:8 sl:16 hs:16 hs:16 hs:16 hs:4`

export const summit_town: SongDef = {
  id: 'summit_town',
  title: 'The Summit',
  mood: 'thin air, hopeful, the end of the road in sight: the title motif broadened',
  key: 'F# major',
  bpm: 92,
  gain: 0.76,
  echo: { beats: 0.75, feedback: 0.17, wet: 0.2 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'tine' }, w: { inst: 'basssoft' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up16', { center: 'F#4', v: 8, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'hold', { center: 'A2' }),
    n: 'wd:2 -:2 | -:2 -:4 hs:8 hs:8',
  },
  loop: {
    p1: `@flute ${melA} | ${melB} | @leadsoft ${melA}`,
    p2: [
      comp(A, 'up16', { center: 'F#4', v: 8, inst: 'tine', mel: melA }),
      comp(B, 'alberti8', { center: 'F#4', v: 8, inst: 'brokensoft', mel: melB }),
      comp(A, 'guide', { center: 'A#4', v: 9, inst: 'harm50', mel: melA }),
    ].join(' | '),
    w: `${bassLine(A, 'rf2', { center: 'A2' })} | ${bassLine(B, 'rf', { center: 'A2' })} | ${bassLine(A, 'hold', { center: 'A2' })}`,
    n: `${phrase} | ${phrase} | ${phrase}`,
  },
}
