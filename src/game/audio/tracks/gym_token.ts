import { bassLine, comp, riff } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Gym 8, the Token gym in Redmond (a type foundry where pieces merge): percussive, and the
// tune is built the way byte-pair encoding builds a vocabulary. G dorian (the bright E of the
// C chord is the dorian colour), 132 bpm.
// - A: four-bar merges. Bar 1 is single 16th "tokens" with gaps, bar 2 merges them into
//   pairs, bar 3 into runs of four, bar 4 is a whole phrase; then once more.
// - B: what the merges built: long legato phrases (half cadence on Dm).
// - A': A on a square lead over plucked 16ths.
// - C: two cells, X (up a triad) and Y (down a step-and-third), each heard alone, then merged
//   into one figure (Dm -> Gm at the seam).
// Kit: taiko, a dry rim, metal ticks.

const I = 'Gm | Dm'
const A = 'Gm | C | Gm | F | Gm | C | Dm C | Gm'
const B = 'Bb | F | C | Gm | Bb | F | C | Dm'
const C = 'Gm | Gm | C | C | Gm | Bb | C | Dm'

const MEL_I = 'G5:16 -:16 -:8 -:4 D5:16 -:16 -:8 -:4 | D5:16 F5:16 -:8 A5:16 D6:16 -:8 F5:16 A5:16 D6:16 -:16 -:4'
const melA = `G5:16 -:16 -:8 D5:16 -:16 -:8 Bb5:16 -:16 -:8 G5:16 -:16 -:8 | C6:16 E6:16 -:8 G5:16 C6:16 -:8 E6:16 G6:16 -:8 C6:16 E6:16 -:8 |
  G5:16 A5:16 Bb5:16 D6:16 -:4 Bb5:16 A5:16 G5:16 D5:16 -:4 | A5:8 C6:8 F6:8 D6:8 C6:4 A5:4 |
  D6:16 -:16 -:8 Bb5:16 -:16 -:8 G5:16 -:16 G5:16 -:16 D6:16 -:16 -:8 | E6:16 G6:16 -:8 C6:16 E6:16 -:8 G5:16 C6:16 E6:16 G6:16 -:4 |
  D6:16 F6:16 A6:16 F6:16 D6:16 A5:16 -:8 C6:16 E6:16 G6:16 E6:16 C6:16 G5:16 -:8 | G5:4. Bb5:8 D6:4 G5:4`
const melB = `D6:4. C6:8 Bb5:4 F5:4 | A5:4. Bb5:8 C6:2 | E6:4. D6:8 C6:4 G5:4 | Bb5:4. A5:8 G5:2 |
  F5:4 Bb5:4 D6:4 F6:4 | F6:4. D6:8 C6:4 A5:4 | G6:4. E6:8 C6:4 E6:4 | F6:4 D6:4 A5:2`
const melC = `G5:16 Bb5:16 D6:16 -:16 -:4 G5:16 Bb5:16 D6:16 -:16 -:4 | -:4 D6:16 C6:16 Bb5:16 -:16 -:4 D6:16 C6:16 Bb5:16 -:16 |
  C6:16 E6:16 G6:16 -:16 -:4 C6:16 E6:16 G6:16 -:16 -:4 | -:4 G6:16 F6:16 E6:16 -:16 -:4 G6:16 F6:16 E6:16 -:16 |
  G5:16 Bb5:16 D6:16 C6:16 Bb5:16 D6:16 G6:16 F6:16 D6:4 Bb5:4 | F5:16 Bb5:16 D6:16 C6:16 Bb5:16 D6:16 F6:16 D6:16 Bb5:4 F5:4 |
  C6:16 E6:16 G6:16 E6:16 C6:16 E6:16 G6:16 E6:16 C6:4 E6:4 | D6:4 A5:4 F5:4 A5:4`

// the foundry floor: taiko, rim, metal ticks
const floor = 'tk:8 ka:8 m:8 ka:8 tkh:8 ka:8 m:8 ka:8'
const floorFill = 'tk:8 ka:8 tkh:16 tkh:16 ka:8 tk:16 tk:16 tkh:16 tkh:16 ka:16 ka:16 ka:8'
const dr8 = `(${floor})x7 ${floorFill}`
const run = 'tk:8 h:8 s:8 h:8 tk:8 tk:8 s:8 h:8'
const drB = `c:8 h:8 s:8 h:8 tk:8 tk:8 s:8 h:8 (${run})x6 ${floorFill}`
const merge = 'tk:16 tk:16 ka:8 m:8 ka:8 tkh:16 tkh:16 ka:8 m:8 ka:8'
const drC = `(${merge})x7 ${floorFill}`

export const gym_token: SongDef = {
  id: 'gym_token',
  title: 'Token Gym',
  mood: 'percussive: single tokens merging into pairs, runs and whole phrases',
  key: 'G dorian',
  bpm: 132,
  gain: 0.86,
  echo: { beats: 0.5, feedback: 0.12, wet: 0.14 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'arpfast' }, w: { inst: 'bassstac' }, n: { gain: 0.85 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: `@pluck ${MEL_I}`,
    p2: '-:1 | -:1',
    w: 'G2:16 -:16 -:8 -:4 G2:16 -:16 -:8 -:4 | D2:16 -:16 -:8 D2:16 -:16 -:8 D2:16 -:16 D3:16 -:16 A2:8 -:8',
    n: `tk:16 -:16 -:8 -:4 tk:16 -:16 -:8 -:4 | ${floorFill}`,
  },
  loop: {
    p1: `@lead ${melA} | @leadsoft ${melB} | @lead50 ${melA} | @lead ${melC}`,
    p2: `${comp(A, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: melA })} | ${comp(B, 'alberti8', { center: 'E4', v: 9, inst: 'brokensoft', mel: melB })} | ${comp(A, 'up16', { center: 'E4', v: 8, inst: 'pluck12', mel: melA })} | ${comp(C, 'stab', { center: 'E4', v: 8, inst: 'arp', mel: melC })}`,
    w: `${riff(A, 'R:8 -:8 R:8 O:8 -:8 R:8 F:8 -:8', { center: 'A2' })} | ${bassLine(B, 'rf', { center: 'A2' })} | ${bassLine(A, 'drive8', { center: 'A2' })} | ${riff(C, 'R:8. R:8. O:8 R:8. R:8. F:8', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${drC}`,
  },
}
