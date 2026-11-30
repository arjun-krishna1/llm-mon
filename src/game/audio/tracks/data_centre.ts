import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Cascade Data Centre: cold aisles, blinking racks, fans that never stop, and something
// in there that is optimising. B minor, 96 bpm. Tension without grind: the dread comes from
// the pulse (a bass that never rests, a 16th glimmer, a slow heartbeat kick), slow harmony
// (two bars per chord in A) and a thin, high lead, never from clashing notes. F# always
// carries A#; F#7 appears only where it resolves to Bm.
// 2-bar intro (the hum and a two-note signal), then A (8, cold corridors, half cadence on F#)
// B (8, the alarm lights: repeated-note calls, F#7 -> Bm at A') A' (8, music box above).

const I = 'Bm | F#'
const A = 'Bm | Bm | G | G | Em | Em | F# | F#'
const B = 'G | A | Bm | Bm | G | A | F# | F#7'

const MEL_I = '-:1 | C#6:2 A#5:2'
const melA = `F#5:1 | D5:4. E5:8 F#5:2 | B5:2. A5:8 G5:8 | D5:1 |
  E5:2 G5:4 B5:4 | G5:2. B5:4 | A#5:2 C#6:4 A#5:4 | F#5:1`
const melA2 = `F#6:2 D6:4 B5:4 | D6:4. E6:8 F#6:2 | B6:2. A6:8 G6:8 | D6:2 B5:4 G5:4 |
  E6:2 G6:4 B6:4 | G6:2. B6:4 | A#6:2 C#7:4 A#6:4 | F#6:1`
const melB = `B5:8 B5:8 -:8 B5:8 D6:4 B5:4 | C#6:8 C#6:8 -:8 C#6:8 E6:4 C#6:4 | D6:8 D6:8 -:8 D6:8 F#6:4 D6:4 | B5:2. -:4 |
  G5:8 B5:8 D6:8 G6:8 ~:2 | A5:8 C#6:8 E6:8 A6:8 ~:2 | A#5:4. C#6:8 F#6:2 | E6:4 C#6:4 A#5:4 F#5:4`

// the racks: a slow heartbeat kick, disk-light glass ticks, a fan-hum shaker
const racks = 'kk:8 gl:16 -:16 hs:8 kk:8 -:8 gl:8 hs:8 m:8'
const racksFill = 'kk:8 gl:16 -:16 hs:8 kk:8 sl:16 sl:16 t:16 t:16 tl:8 gl:8'
const dr8 = `(${racks})x7 ${racksFill}`
const alarm = 'kk:8 m:8 sl:8 m:8 kk:8 kk:8 sl:8 m:8'
const drB = `c:8 m:8 sl:8 m:8 kk:8 kk:8 sl:8 m:8 (${alarm})x6 ${racksFill}`

export const data_centre: SongDef = {
  id: 'data_centre',
  title: 'Cascade Data Centre',
  mood: 'cold, pulsing dungeon: humming racks, blinking lights, quiet dread',
  key: 'B minor',
  bpm: 96,
  gain: 1.2,
  echo: { beats: 0.75, feedback: 0.17, wet: 0.19 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'tine' }, w: { inst: 'bassstac' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: `@lead12 ${MEL_I}`,
    p2: comp(I, 'up16', { center: 'F#4', v: 7, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'drive8', { center: 'A2' }),
    n: `kk:8 -:8 -:8 kk:8 -:4 gl:8 -:8 | ${racksFill}`,
  },
  loop: {
    p1: `@lead12 ${melA} | @lead ${melB} | @musicbox ${melA2}`,
    p2: `${comp(A, 'up16', { center: 'F#4', v: 8, inst: 'tine', mel: melA })} | ${comp(B, 'pulse8', { center: 'F#4', v: 8, inst: 'arpfast', mel: melB })} | ${comp(A, 'up16', { center: 'F#4', v: 8, inst: 'pluck12', mel: melA2 })}`,
    w: `${bassLine(A, 'drive8', { center: 'A2' })} | ${bassLine(B, 'oct8', { center: 'A2' })} | ${bassLine(A, 'drive16', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8}`,
  },
}
