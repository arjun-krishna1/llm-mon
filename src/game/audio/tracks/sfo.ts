import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// SFO Terminal: polished on top, slightly tense underneath. F# minor (C#7 only where it
// resolves to F#m), 108 bpm. Opens with a two-tone PA chime; tine "departure board"
// arpeggios and a smooth lead sit over a bass that never stops pulsing in 8ths.
// 2-bar intro (chime), then A (8) B (8, relative-major gloss: D E A, half cadence on C#)
// A' (8, music-box lead + held counter-line) C (8, the undercurrent: repeated-note
// pulses over D -> C#, arpeggio 8ths, octave bass, back to F#m via C#7).

const I = 'F#m | C#'
const A = 'F#m | D | Bm | C# | F#m | D | Bm C#7 | F#m'
const B = 'D | E | A | F#m | D | E | Bm | C#'
const C = 'D | C# | Bm | C# | D | E | Bm C#7 | F#m'

// the PA chime (C# A, then A F#), then the board settling on G#
const MEL_I = '@musicbox v11 C#6:4 A5:4 -:4 A5:4 | F#5:4 @leadsoft v12 G#5:2 -:4'
const melA = `C#5:4 F#5:8 G#5:8 A5:4 C#6:4 | B5:4 A5:4 F#5:4 D5:4 | D5:4. E5:8 F#5:4 B5:4 | G#5:2 F5:4 C#5:4 |
  C#5:4 F#5:8 G#5:8 A5:4 C#6:4 | D6:4. E6:8 A5:4 F#5:4 | B5:4 F#5:4 G#5:4 B5:4 | A5:2. -:4`
const melB = `F#5:4. A5:8 D6:2 | E6:4. D6:8 B5:2 | C#6:4. B5:8 A5:4 E5:4 | F#5:2. -:4 |
  F#5:4. A5:8 D6:4 E6:4 | E6:4. B5:8 G#5:4 B5:4 | D6:4 C#6:4 B5:4 F#5:4 | G#5:2 F5:4 G#5:4`
const melC = `A5:8 A5:8 -:8 A5:8 F#5:4 D5:4 | G#5:8 G#5:8 -:8 G#5:8 F5:4 C#5:4 | F#5:8 F#5:8 -:8 F#5:8 D5:4 B4:4 | G#5:2. -:4 |
  A5:4. B5:8 D6:4 A5:4 | B5:4. C#6:8 E6:4 B5:4 | D6:4 F#5:4 F5:4 G#5:4 | F#5:2. -:4`

// A': held counter-line under the music-box lead
const counterA = '@harm50 v8 F#4:2 C#5:2 | F#4:2 A4:2 | F#4:2 D5:2 | F4:2 G#4:2 | F#4:2 C#5:2 | F#4:2 D5:2 | D5:2 F5:2 | C#5:2. -:4'

// polished: soft kick, shaker 8ths, a rim tick on 4; the C section adds a ticking clock
const glide = 'k:8 hs:8 hs:8 hs:8 sl:8 hs:8 hs:8 m:8'
const glideFill = 'k:8 hs:8 hs:8 hs:8 sl:8 sl:16 sl:16 t:16 t:16 tl:8'
const dr8 = `(${glide})x7 ${glideFill}`
const drC = `(k:8 m:8 h:8 m:8 s:8 m:8 h:8 m:8)x7 ${glideFill}`

export const sfo: SongDef = {
  id: 'sfo',
  title: 'SFO Terminal',
  mood: 'polished airport terminal, slightly tense under the surface',
  key: 'F# minor',
  bpm: 108,
  gain: 0.86,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'tine' }, w: { inst: 'basslong' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: '-:1 | -:1',
    w: 'F#2:1 | C#3:2. -:4',
    n: '-:1 | -:2. sl:8 sl:8',
  },
  loop: {
    p1: `@leadsoft ${melA} | ${melB} | @musicbox ${melA} | @leadsoft ${melC}`,
    p2: `${comp(A, 'up8', { center: 'F#4', v: 10, mel: melA })} | ${comp(B, 'alberti8', { center: 'F#4', v: 9, inst: 'brokensoft', mel: melB })} | ${counterA} | ${comp(C, 'pulse8', { center: 'F#4', v: 8, inst: 'arp', mel: melC })}`,
    w: `${bassLine(A, 'drive8', { center: 'A2' })} | ${bassLine(B, 'rf', { center: 'A2' })} | ${bassLine(A, 'drive8', { center: 'A2' })} | ${bassLine(C, 'oct8', { center: 'G2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}

// The Proxy launch press event: the same key, faster, the terminal's chime line turned
// into a nervous ostinato. 1-bar count-in + 16 bars (about 30 s), half cadence at 8.
const EI = 'C#'
const E = 'F#m | D | Bm | C# | F#m | D | Bm | C# | D | E | F#m | F#m | D | E | Bm C#7 | F#m'
const MEL_EI = 'G#5:8 G#5:8 -:8 G#5:8 F5:4 C#5:4'
const melE = `F#5:8 A5:8 C#6:4 A5:8 F#5:8 C#5:4 | D5:8 F#5:8 A5:4 F#5:8 D5:8 A4:4 | B4:8 D5:8 F#5:4 D5:8 B4:8 F#5:4 | G#5:4 F5:4 C#5:4 G#4:4 |
  C#6:4. B5:8 A5:4 F#5:4 | A5:4. F#5:8 D5:4 F#5:4 | B5:4. A5:8 F#5:4 D5:4 | G#5:2 C#6:2 |
  D6:4 A5:8 F#5:8 D6:4 F#6:4 | E6:4 B5:8 G#5:8 B5:4 E6:4 | C#6:2 A5:4 F#5:4 | C#6:8 C#6:8 -:8 C#6:8 A5:4 C#6:4 |
  D6:4. E6:8 D6:4 A5:4 | E6:4. D6:8 B5:4 G#5:4 | F#5:4 B5:4 B5:4 G#5:4 | A5:2. -:4`
const press = 'k:8 h:8 s:8 h:8 k:8 h:8 s:8 h:16 h:16'
const pressFill = 'k:8 h:8 s:8 h:8 s:16 s:16 t:16 t:16 th:16 t:16 tl:8'

export const sfo_event: SongDef = {
  id: 'sfo_event',
  title: 'Launch Event',
  mood: 'press-event tension: flashbulbs, a countdown, something not quite right',
  key: 'F# minor',
  bpm: 132,
  gain: 0.9,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.15 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'arp' }, w: { inst: 'bass' } },
  chords: { intro: EI, loop: E },
  intro: {
    p1: MEL_EI,
    p2: '-:1',
    w: 'C#3:8 C#3:8 C#3:8 C#3:8 C#3:8 C#3:8 C#3:8 C#3:8',
    n: 'k:8 -:8 k:8 -:8 s:16 s:16 t:16 t:16 tl:8 tl:8',
  },
  loop: {
    p1: melE,
    p2: comp(E, 'pulse8', { center: 'F#4', v: 8, mel: melE }),
    w: bassLine(E, 'oct8', { center: 'G2' }),
    n: `(${press})x7 ${pressFill} (${press})x7 ${pressFill}`,
  },
}
