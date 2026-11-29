import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Gym tower (the Norm Gym, Mountain View: a stream runs through it, floor by floor).
// Optional alternative to `gym` for puzzle floors from Gym 3 on. D minor (A / A7 only where
// they lead back to Dm), 112 bpm. 16th "stream" arpeggios run under a tune that climbs a
// triad and settles; the C section climbs in sequence (Bb -> C -> Dm) like the floors.
// 2-bar intro, then A (8) B (8, relative major, half cadence on A) A' (8, flute + held
// counter-line) C (8, the climb, ends on A7 -> Dm).

const I = 'Dm | A7'
const A = 'Dm | Bb | Gm | A | Dm | F | Gm A7 | Dm'
const B = 'F | C | Dm | Am | Bb | F | Gm | A'
const C = 'Bb | C | Dm | Dm | Bb | C | A | A7'

const MEL_I = '-:2 A4:4 D5:4 | C#5:4 E5:4 G5:4 E5:4'
const melA = `D5:8 F5:8 A5:8 D6:8 ~:4 A5:4 | Bb5:4. A5:8 F5:4 D5:4 | G4:8 Bb4:8 D5:8 G5:8 ~:4 D5:4 | E5:4. D5:8 C#5:2 |
  D5:8 F5:8 A5:8 D6:8 ~:4 C6:8 A5:8 | A5:4. G5:8 F5:4 C5:4 | Bb5:4 G5:4 A5:4 C#6:4 | D6:2. -:4`
const melB = `C6:4 A5:8 F5:8 A5:4 C6:4 | G5:4 E5:8 C5:8 G5:4 E5:4 | F5:4 D5:8 A4:8 D5:4 F5:4 | E5:2 C5:4 A4:4 |
  D5:4 F5:8 Bb5:8 D6:4 Bb5:4 | C6:4 A5:8 F5:8 C6:4 A5:4 | Bb5:4 G5:8 D5:8 G5:4 Bb5:4 | A5:2 E5:4 C#5:4`
const melC = `D5:8 F5:8 Bb5:4 F5:8 D5:8 F5:4 | E5:8 G5:8 C6:4 G5:8 E5:8 G5:4 | F5:8 A5:8 D6:4 A5:8 F5:8 A5:4 | D6:2. -:4 |
  F5:8 Bb5:8 D6:4 Bb5:8 F5:8 Bb5:4 | G5:8 C6:8 E6:4 C6:8 G5:8 C6:4 | E5:8 A5:8 C#6:4 E6:4 C#6:4 | G5:4 E5:4 C#5:4 A4:4`

// A': held counter-line (chord tones, under the tune)
const counterA = '@harm50 v9 A4:2 F5:2 | D5:2 Bb4:2 | D4:2 G4:2 | A4:2 E4:2 | A4:2 F5:2 | F4:2 A4:2 | D5:2 E5:2 | F5:2. -:4'

// water-clock: kick, metal ticks between hats, rim on 3
const clock = 'k:8 m:8 h:8 m:8 sl:8 m:8 h:8 m:8'
const clockFill = 'k:8 m:8 h:8 m:8 sl:16 sl:16 t:16 t:16 th:16 t:16 tl:8'
const dr8 = `(${clock})x7 ${clockFill}`
const drC = `(k:8 m:8 k:8 m:8 sl:8 m:8 h:8 m:8)x7 ${clockFill}`

export const gym_tower: SongDef = {
  id: 'gym_tower',
  title: 'The Tower',
  mood: 'focused, flowing, climbing floor by floor',
  key: 'D minor',
  bpm: 112,
  gain: 0.8,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up16', { center: 'F4', v: 7, mel: MEL_I }),
    w: bassLine(I, 'rf', { center: 'A2' }),
    n: `${clock} | ${clockFill}`,
  },
  loop: {
    p1: `${melA} | ${melB} | @flute ${melA} | @leadsoft ${melC}`,
    p2: `${comp(A, 'up16', { center: 'F4', v: 7, mel: melA })} | ${comp(B, 'alberti8', { center: 'F4', v: 8, mel: melB })} | ${counterA} | ${comp(C, 'pulse8', { center: 'F4', v: 7, inst: 'arp', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'r5', { center: 'A2' })} | ${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(C, 'drive8', { center: 'A2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${drC}`,
  },
}
