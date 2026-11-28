import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Caltrain Line: a relaxed travelling tune over a train rhythm. E major, 120 bpm.
// The noise channel chugs in 16ths (accent on every beat), the bass drives in 8ths and
// 16ths; the melody takes its time in long notes. 2-bar intro (the train pulling away),
// then A (8) B (8) A' (8, with a held counter-line) C (8, the view from the window).

const I = 'E | B'
const A = 'E | B | C#m | A | E | B | A B | E'
const B = 'A | E | F#m | B | A | E | F#m | B7'
const C = 'C#m | G#m | A | E | C#m | G#m | A | B'

const MEL_I = '-:1 | -:2 B4:4 D#5:4'
const melA = `G#4:4 B4:4 E5:2 | D#5:4. C#5:8 B4:2 | E5:4 G#5:4 C#5:4. B4:8 | C#5:4. B4:8 A4:2 |
  B4:4 E5:4 G#5:2 | F#5:4. E5:8 D#5:4 B4:4 | C#5:4 E5:4 D#5:4 F#5:4 | E5:2. -:4`
const melB = `C#6:4. B5:8 A5:4 E5:4 | B5:4. A5:8 G#5:4 E5:4 | A5:4 C#6:4 F#5:4 A5:4 | F#5:2 D#5:2 |
  C#6:4. B5:8 A5:4 C#6:4 | B5:4. G#5:8 E5:4 G#5:4 | A5:4 F#5:4 C#5:4 F#5:4 | D#5:4 F#5:4 A5:4 B5:4`
const melC = `E5:2 G#5:2 | D#5:2 B4:2 | C#5:4 E5:4 A5:4 C#6:4 | B5:2. -:4 |
  G#5:2 E5:2 | B5:2 G#5:2 | A5:4 C#6:4 E6:4 C#6:4 | D#6:2 B5:2`

// A': a held counter-line under the tune (chord tones, below the melody)
const counterA = '@harm50 v9 E4:2 G#4:2 | F#4:2 D#4:2 | G#4:2 E4:2 | E4:2 C#4:2 | G#4:2 B4:2 | B4:2 F#4:2 | A4:2 F#4:2 | G#4:2. -:4'

// chug: accent, then three soft puffs per beat; kick on 1 and 3, rim on 2 and 4
const chug = 'k:16 chs:16 ch:16 chs:16 sl:16 chs:16 ch:16 chs:16 k:16 chs:16 ch:16 chs:16 sl:16 chs:16 ch:16 chs:16'
const chugFill = 'k:16 chs:16 ch:16 chs:16 sl:16 chs:16 ch:16 chs:16 k:16 ch:16 ch:16 ch:16 sl:16 sl:16 t:16 tl:16'
const dr8 = `(${chug})x7 ${chugFill}`
const chugLight = 'ch:16 chs:16 chs:16 chs:16 hs:16 chs:16 ch:16 chs:16 ch:16 chs:16 chs:16 chs:16 hs:16 chs:16 ch:16 chs:16'

export const caltrain_line: SongDef = {
  id: 'caltrain_line',
  title: 'Caltrain Line',
  mood: 'relaxed travelling tune over a chugging train rhythm',
  key: 'E major',
  bpm: 120,
  gain: 0.94,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'broken' }, w: { inst: 'bass' }, n: { gain: 0.9 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: '-:1 | -:1',
    w: 'E2:4 -:4 E2:8 -:8 E2:8 E2:8 | B2:8 B2:8 B2:8 B2:8 B2:8 B2:8 B2:8 B2:8',
    n: `ch:8 -:8 chs:8 -:8 ch:8 chs:8 ch:8 chs:8 | ${chugLight}`,
  },
  loop: {
    p1: `${melA} | ${melB} | ${melA} | @flute ${melC} @leadsoft`,
    p2: `${comp(A, 'up8', { center: 'E4', v: 9, mel: melA })} | ${comp(B, 'alberti8', { center: 'E4', v: 9, mel: melB })} | ${counterA} | ${comp(C, 'up16', { center: 'E4', v: 8, mel: melC })}`,
    w: `${bassLine(A, 'drive8', { center: 'A2' })} | ${bassLine(B, 'drive16', { center: 'A2' })} | ${bassLine(A, 'drive8', { center: 'A2' })} | ${bassLine(C, 'oct8', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | (${chugLight})x7 ${chugFill}`,
  },
}
