import { bassLine, comp, riff } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Gym 7, the Attention gym in Seattle: every voice listens to every other one. A minor,
// 116 bpm. Built from imitation, so the idea is audible rather than stated:
// - A is call and answer: the lead asks (a two-beat figure, then a held note) and a plucked
//   second voice answers underneath on beats 3-4, turned upside down.
// - B is a strict canon: the second voice repeats the lead one beat later, an octave down.
//   Every note in B is a tone of the bar's chord, so the two voices can only meet in
//   3rds, 4ths, 5ths, 6ths and octaves.
// - A' is A with the answer on music-box tines.
// - C hands the figure to the bass (rising root-3rd-5th-octave each bar) under long notes
//   and 16th broken chords; E7 -> Am at the seam.
// 2-bar intro: the call and its answer, once on Am and once on E7.

const I = 'Am | E7'
const A = 'Am | F | Dm | E7 | Am | F | Dm E7 | Am'
const B = 'F | G | C | Am | Dm | Am | F | E'
const C = 'Am | Dm | G | C | F | Dm | Am E | E7'

const MEL_I = 'E5:8 A5:8 C6:4 -:2 | E5:8 G#5:8 B5:8 D6:8 ~:2'
const ANS_I = '-:2 C5:8 A4:8 E4:4 | -:2 B4:8 G#4:8 E4:4'

// A: call (lead) and answer (second voice, beats 3-4, inverted)
const melA = `E5:8 A5:8 C6:8 B5:8 A5:2 | F5:8 A5:8 C6:8 D6:8 C6:2 | D5:8 F5:8 A5:8 G5:8 F5:2 | E5:8 G#5:8 B5:8 D6:8 ~:2 |
  C6:8 B5:8 A5:8 E5:8 A5:2 | A5:8 C6:8 F6:8 D6:8 C6:2 | F5:8 A5:8 D6:4 E6:8 D6:8 B5:4 | A5:2. -:4`
const ansA = `-:2 E5:8 C5:8 A4:4 | -:2 A5:8 F5:8 C5:4 | -:2 D5:8 A4:8 F4:4 | -:2 B4:8 G#4:8 E4:4 |
  -:2 C5:8 E5:8 A4:4 | -:2 F5:8 C5:8 A4:4 | -:2 G#5:4 E5:4 | -:2 E5:8 C5:8 A4:4`

// B: a canon at the octave, one beat behind (chord tones only)
const melB = `C6:4 A5:8 C6:8 F6:4 C6:4 | B5:4 G5:8 B5:8 D6:4 B5:4 | C6:4 G5:8 C6:8 E6:4 C6:4 | A5:4 E5:8 A5:8 C6:4 E6:4 |
  F6:4 D6:8 A5:8 F5:4 A5:4 | E6:4 C6:8 A5:8 E5:4 A5:4 | C6:4 A5:8 F5:8 A5:4 C6:4 | B5:4 G#5:8 E5:8 G#5:4 B5:4`
const canonB = `-:4 C5:4 A4:8 C5:8 F5:4 | -:4 B4:4 G4:8 B4:8 D5:4 | -:4 C5:4 G4:8 C5:8 E5:4 | -:4 A4:4 E4:8 A4:8 C5:4 |
  -:4 F5:4 D5:8 A4:8 F4:4 | -:4 E5:4 C5:8 A4:8 E4:4 | -:4 C5:4 A4:8 F4:8 A4:4 | -:4 B4:4 G#4:8 E4:8 G#4:4`

// C: long notes; the bass takes the rising figure
const melC = 'E6:2 C6:2 | D6:2 F6:2 | D6:2 B5:2 | C6:2 E6:2 | F6:2 C6:2 | A5:2 D6:2 | C6:2 B5:2 | G#5:2 D6:4 B5:4'

// listening: a soft kick, metal ticks between, a rim on 2 and 4
const listen = 'k:8 m:8 sl:8 m:8 k:8 m:8 sl:8 m:16 m:16'
const fill = 'k:8 m:8 sl:8 m:8 sl:16 sl:16 t:16 t:16 tl:8 m:8'
const dr8 = `(${listen})x7 ${fill}`
const drB = `(k:4 hs:8 hs:8 sl:4 hs:8 hs:8)x7 ${fill}`

export const gym_attention: SongDef = {
  id: 'gym_attention',
  title: 'Attention Gym',
  mood: 'many voices answering one another: call and answer, then a canon',
  key: 'A minor',
  bpm: 116,
  gain: 0.86,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.16 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'pluck' }, w: { inst: 'basssoft' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: `@pluck ${ANS_I}`,
    w: 'A2:1 | E2:1',
    n: `-:2 m:8 m:8 m:8 m:8 | ${fill}`,
  },
  loop: {
    p1: `@lead ${melA} | @leadsoft ${melB} | @lead50 ${melA} | @flute ${melC}`,
    p2: `@pluck v11 ${ansA} | @brokensoft v11 ${canonB} | @musicbox v9 ${ansA} | ${comp(C, 'up16', { center: 'E4', v: 8, inst: 'broken', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'rf2', { center: 'A2' })} | ${bassLine(A, 'rf', { center: 'A2' })} | ${riff(C, 'R:4 T:8 F:8 O:4 F:4', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${dr8}`,
  },
}
