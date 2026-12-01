import { bassLine } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Frontier Four, room 4: Russell, Alignment. One idea: two voices that agree and disagree,
// and resolve. Calm, unhurried, a duet for flute and a soft square. Eb major, 72 bpm.
// A (8) they agree: the second voice moves with the first in parallel 3rds and 6ths, note for
// note, and the phrase closes in a bare octave on Eb. B (8) they disagree: the second voice
// comes in a beat late and goes the other way (the first climbs, the second falls), then
// the two drift back together and meet on the half cadence. Every vertical interval stays
// consonant (3rds, 6ths, 5ths, octaves) even when the lines pull apart: disagreement, not
// conflict. Bb -> Eb at the seam: back to agreement.
// 2-bar intro (the second voice alone on F, then Bb), then A (8) B (8).

const I = 'Bb | Bb'
const A = 'Eb | Bb | Cm | Ab | Eb | Fm Bb | Ab Bb | Eb'
const B = 'Cm | Gm | Ab | Eb | Fm | Cm | Ab | Bb'

/** Voice 1 (the flute). */
export const ALIGN_V1_A = `G5:4 Bb5:4 Eb6:4 D6:4 | D6:2 F5:2 | G5:4 Eb5:4 C6:4 Bb5:4 | C6:2 Ab5:2 |
  Bb5:4 G5:4 Eb5:4 G5:4 | Ab5:4 F5:4 F5:4 D5:4 | C5:4 Eb5:4 D5:4 F5:4 | Eb5:2. -:4`
/** Voice 2 agreeing: a 3rd or 6th under voice 1, note for note; an octave at the cadence. */
export const ALIGN_V2_A = `Eb5:4 G5:4 G5:4 Bb5:4 | Bb5:2 D5:2 | Eb5:4 C5:4 Eb5:4 G5:4 | Ab5:2 C5:2 |
  G5:4 Eb5:4 G4:4 Eb5:4 | F5:4 Ab4:4 D5:4 Bb4:4 | Ab4:4 C5:4 Bb4:4 D5:4 | Eb4:2. -:4`
export const ALIGN_V1_B = `C5:4 Eb5:4 G5:4 C6:4 | Bb5:2 D6:2 | C6:4 Eb6:4 Ab5:4 C6:4 | Bb5:2. G5:4 |
  Ab5:4 C6:4 F6:4 C6:4 | Eb6:2 C6:2 | C6:4 Ab5:4 Eb5:4 C6:4 | Bb5:2 D6:2`
/** Voice 2 disagreeing: a beat late and in contrary motion, then converging. */
export const ALIGN_V2_B = `-:4 G4:4 Eb4:4 C4:4 | -:4 D5:4 Bb4:4 G4:4 | -:4 Ab4:4 C5:4 Eb5:4 | -:4 G5:4 Eb5:4 Bb4:4 |
  -:4 F5:4 C5:4 Ab4:4 | G4:4 C5:4 Eb5:4 G5:4 | Ab5:4 Eb5:4 C5:4 Ab4:4 | F5:2 Bb5:2`

const calm = 'k:4 -:4 hs:4 -:4'
const phrase = `wd:4 -:4 hs:4 -:4 (${calm})x6 k:4 -:4 sl:8 hs:8 hs:4`

export const league_align: SongDef = {
  id: 'league_align',
  title: 'Room of Alignment',
  mood: 'calm: two voices agree, disagree, and come back together',
  key: 'Eb major',
  bpm: 72,
  gain: 0.95,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'harm50', gain: 1.35, pan: 0.3 }, w: { inst: 'basssoft' }, n: { gain: 0.6 } },
  chords: { intro: I, loop: `${A} | ${B}` },
  intro: {
    p1: '-:1 | -:2 D5:2',
    p2: 'F4:1 | F4:2 Bb4:2',
    w: bassLine(I, 'hold', { center: 'Bb2' }),
    n: 'wd:2 -:2 | -:1',
  },
  loop: {
    p1: `${ALIGN_V1_A} | ${ALIGN_V1_B}`,
    p2: `${ALIGN_V2_A} | ${ALIGN_V2_B}`,
    w: `${bassLine(A, 'rf2', { center: 'Bb2' })} | ${bassLine(B, 'rf2', { center: 'Bb2' })}`,
    n: `${phrase} | ${phrase}`,
  },
}
