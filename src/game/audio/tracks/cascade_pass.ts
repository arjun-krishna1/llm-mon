import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Cascade Pass: the mountain road east of Redmond, switchbacks through wet firs, rain that
// never quite stops, and the data centre somewhere above. E minor, 134 bpm. The hook is a
// switchback: a dotted climb up the triad, a held top note, a step back. Rain is a busy
// 16th shaker with glass drips; a wind swell opens each phrase.
// 2-bar intro (C -> B), then A (8, B -> Em) B (8, the climb, half cadence on B) A' (8, flute)
// C (8, the ridge in the rain: repeated-note pulses tied over the beat, half cadence on B).

const I = 'C | B'
const A = 'Em | C | D | Bm | Em | C | Am B | Em'
const B = 'C | D | G | Em | C | D | Am | B'
const C = 'Am | Em | C | G | Am | Em | C | B'

const MEL_I = '-:2 G4:8 C5:8 E5:4 | D#5:4. F#5:8 B5:2'
const melA = `B4:8. E5:16 G5:4 B5:4. A5:8 | G5:8. E5:16 C5:4 E5:4. G5:8 | F#5:8. D5:16 A5:4 D6:4. C6:8 | B5:2 F#5:4 D5:4 |
  B4:8. E5:16 G5:4 B5:4. D6:8 | E6:4. C6:8 G5:4 E5:4 | A5:8. C6:16 E6:4 D#6:8. B5:16 F#5:4 | E5:2. -:4`
const melB = `E5:4. G5:8 C6:4 E6:4 | D6:4. C6:8 A5:4 F#5:4 | G5:4. B5:8 D6:4 G6:4 | G6:4. F#6:8 E6:4 B5:4 |
  E6:4. D6:8 C6:4 G5:4 | F#6:4. E6:8 D6:4 A5:4 | C6:4. B5:8 A5:4 E5:4 | D#6:2 F#6:4 B5:4`
const melC = `E5:8 A5:8 A5:8 C6:8 ~:8 A5:8 E5:8 A5:8 | E5:8 G5:8 G5:8 B5:8 ~:8 G5:8 E5:8 G5:8 | G5:8 C6:8 C6:8 E6:8 ~:8 C6:8 G5:8 C6:8 | B5:8 D6:8 D6:8 G6:8 ~:4 D6:4 |
  A5:8 C6:8 C6:8 E6:8 ~:8 C6:8 A5:8 C6:8 | B5:8 E6:8 E6:8 G6:8 ~:8 E6:8 B5:8 E6:8 | C6:8 E6:8 E6:8 G6:8 ~:4 E6:4 | F#6:4. D#6:8 B5:4 F#5:4`

// rain: kick, busy shaker 16ths, snare on 2 and 4, a glass drip; a wind swell on each phrase
const rain = 'k:8 hs:16 hs:16 s:8 hs:16 hs:16 k:8 k:8 s:8 hs:16 gl:16'
const fill = 'k:8 hs:16 hs:16 s:8 k:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:8'
const dr8 = `wd:8 hs:16 hs:16 s:8 hs:16 hs:16 k:8 k:8 s:8 hs:16 gl:16 (${rain})x6 ${fill}`
const ridge = 'k:8 hs:16 gl:16 s:8 hs:16 hs:16 k:8 hs:16 hs:16 s:8 k:8'
const drC = `wd:8 hs:16 gl:16 s:8 hs:16 hs:16 k:8 hs:16 hs:16 s:8 k:8 (${ridge})x6 ${fill}`

export const cascade_pass: SongDef = {
  id: 'cascade_pass',
  title: 'Cascade Pass',
  mood: 'mountain route in the rain: minor, determined, switchbacks through wet firs',
  key: 'E minor',
  bpm: 134,
  gain: 0.86,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { center: 'E4', v: 8, mel: MEL_I }),
    w: bassLine(I, 'rf', { center: 'A2' }),
    n: `wd:4 hs:16 hs:16 hs:16 hs:16 hs:16 hs:16 hs:16 gl:16 hs:16 hs:16 hs:16 hs:16 | ${fill}`,
  },
  loop: {
    p1: `@lead ${melA} | ${melB} | @flute ${melA} | @lead ${melC}`,
    p2: `${comp(A, 'up16', { center: 'E4', v: 8, mel: melA })} | ${comp(B, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: melB })} | ${comp(A, 'alberti8', { center: 'E4', v: 9, inst: 'brokensoft', mel: melA })} | ${comp(C, 'stab', { center: 'E4', v: 8, inst: 'arp', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'drive8', { center: 'A2' })} | ${bassLine(A, 'r5', { center: 'A2' })} | ${bassLine(C, 'oct8', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}
