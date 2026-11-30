import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Highway 401: the long road west through the snow. Steady, wide, determined.
// C# minor (G# major only where it leads home), 124 bpm. The tune climbs in 4ths and 5ths
// and holds its long notes over driving octave 8ths and wide 16th arpeggios; the wind
// gusts at each phrase start.
// 2-bar intro (wind, the bass sets off), then A (8, ends G# -> C#m) B (8, the open
// relative-major stretch, half cadence on G#) A' (8, flute + held guide tones)
// C (8, the long climb, half cadence on G# into the loop).

const I = 'C#m | G#'
const A = 'C#m | A | E | B | C#m | A | F#m G# | C#m'
const B = 'A | B | E | C#m | A | B | F#m | G#'
const C = 'F#m | C#m | A | E | F#m | C#m | A B | G#'

const MEL_I = '-:1 | -:2 G#4:4 C5:4'
const melA = `C#5:4. G#4:8 C#5:4 E5:4 | A5:2. E5:8 C#5:8 | B5:4. G#5:8 E5:4 G#5:4 | F#5:2 D#5:4 B4:4 |
  C#5:4. G#4:8 C#5:4 E5:4 | A5:4. C#6:8 E6:4 C#6:4 | A5:4 F#5:4 G#5:4 C6:4 | C#6:2. -:4`
const melB = `E5:4 A5:4 C#6:2 | B5:4. A5:8 F#5:2 | G#5:4. B5:8 E6:2 | E6:4 C#6:4 G#5:2 |
  A5:4. B5:8 C#6:4 E6:4 | D#6:4. C#6:8 B5:4 F#5:4 | A5:4 F#5:4 C#5:4 F#5:4 | C6:2 G#5:4 D#5:4`
const melC = `A5:4. F#5:8 C#5:4 F#5:4 | G#5:4. E5:8 C#5:4 G#5:4 | A5:4. C#6:8 E6:4 C#6:4 | B5:2. G#5:4 |
  C#6:4. A5:8 F#5:4 A5:4 | E6:4. C#6:8 G#5:4 E5:4 | E5:4 A5:4 F#5:4 B5:4 | D#6:4. C6:8 G#5:2`

// A': held counter-line (chord tones, under the tune)
const counterA = '@harm50 v8 E4:2 G#4:2 | C#5:2 A4:2 | G#4:2 B4:2 | D#5:2 F#4:2 | E4:2 G#4:2 | C#5:2 E5:2 | C#5:2 D#5:2 | G#4:2. -:4'

// the road: steady kick-snare, closed hats; a wind gust replaces the kick on each phrase start
const road = 'k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8'
const roadFill = 'k:8 h:8 s:8 h:8 k:8 s:16 s:16 t:16 t:16 tl:16 tl:16'
const dr8 = `wd:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8 (${road})x6 ${roadFill}`
const drSoft = `wd:8 h:8 sl:8 h:8 k:8 h:8 sl:8 h:8 (k:8 h:8 sl:8 h:8 k:8 h:8 sl:8 h:8)x6 ${roadFill}`

export const highway_401: SongDef = {
  id: 'highway_401',
  title: 'Highway 401',
  mood: 'a long snowy road west: steady, wide, determined; wind',
  key: 'C# minor',
  bpm: 124,
  gain: 0.84,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'brokensoft' }, w: { inst: 'bass' }, n: { gain: 0.78 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: '-:1 | -:1',
    w: 'C#2:8 C#2:8 C#2:8 C#2:8 C#2:8 C#2:8 C#2:8 C#2:8 | G#2:8 G#2:8 G#2:8 G#2:8 G#2:8 G#2:8 G#2:8 G#2:8',
    n: 'wd:2 -:4 h:8 h:8 | k:8 h:8 s:8 h:8 k:8 s:16 s:16 t:16 t:16 tl:16 tl:16',
  },
  loop: {
    p1: `@lead ${melA} | ${melB} | @flute ${melA} | @lead ${melC}`,
    p2: `${comp(A, 'up16', { center: 'G#4', v: 8, mel: melA })} | ${comp(B, 'alberti8', { center: 'G#4', v: 9, mel: melB })} | ${counterA} | ${comp(C, 'up8', { center: 'G#4', v: 9, mel: melC })}`,
    w: `${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(B, 'drive8', { center: 'A2' })} | ${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(C, 'stride8', { center: 'A2' })}`,
    n: `${dr8} | ${drSoft} | ${dr8} | ${dr8}`,
  },
}
