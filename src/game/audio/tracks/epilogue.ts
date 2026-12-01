import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The epilogue: the world after the pause, walked through at leisure (the Caltrain on time,
// the evaluations institute where Scorewell's campus was, Proxy answering questions in its
// sandbox in the professor's lab). Warm and unhurried, "hope with a cost": Bb major, the key
// of the player's home (home.ts), 88 bpm.
// 2-bar intro (Eb -> F), then
// A (8) the title theme in Bb on the flute over Alberti 8ths, F -> Bb;
// B (8) the sandbox: Proxy's motif, major and gentle, in the triplet shape from the fight
//   and the true ending (PROXY_MOTIF_HEALED a tritone up), then a phrase that does not quite
//   close (half cadence on F): the work continues;
// A' (8) the title theme on the music box over a held counter-line, home on Bb.

const I = 'Eb | F'
const A = 'Bb | Eb Gm | Bb | F | Bb | Eb Cm | Bb F | Bb'
const B = 'Bb | Eb:2 F:2 | Gm | Eb:2 F:2 | Eb | Bb | Cm | F'

// TITLE_MOTIF's A section (title.ts) down a major third, bar-ends aimed at the chords as in credits.ts
const melA = `Bb4:8. F4:16 Bb4:8 C5:8 D5:4. C5:8 | Bb4:8 G4:8 Eb5:4 D5:8 C5:8 Bb4:8 D5:8 | D5:4. F5:8 F5:8 Eb5:8 D5:8 Eb5:8 | C5:2. -:8 F4:8 |
  Bb4:8. F4:16 Bb4:8 C5:8 D5:4. C5:8 | Bb4:8 G4:8 G5:4 G5:8 Eb5:8 D5:8 Eb5:8 | F5:4. D5:8 C5:8 A4:8 C5:8 F5:8 | Bb4:2. -:4`
/** Proxy's motif in the sandbox: PROXY_MOTIF_HEALED (endings.ts) moved to Bb. */
export const EPILOGUE_PROXY = 'Bb5:6 D6:12 C6:12 Bb5:6 F6:3 D6:6 | Eb6:6 G6:12 F6:12 Eb6:6 C6:2'
const melB = `${EPILOGUE_PROXY} | G5:6 Bb5:12 A5:12 G5:6 D6:3 Bb5:6 | Eb6:6 G6:12 F6:12 Eb6:6 A5:2 |
  G5:4. Bb5:8 Eb6:4 G5:4 | F5:4. Bb5:8 D6:2 | Eb6:4 C6:4 G5:4 Eb5:4 | F5:2 A5:2`
const counter = '@harm50 v8 F4:2 D4:2 | G4:2 G4:2 | F4:2 Bb4:2 | A4:2 F4:2 | F4:2 D4:2 | G4:2 G4:2 | F4:2 F4:2 | F4:2. -:4'

const walk = 'k:4 hs:4 sl:4 hs:4'
const phrase = `wd:4 hs:4 sl:4 hs:4 (${walk})x6 k:4 hs:4 sl:8 hs:8 hs:4`
const box = '-:4 gl:4 -:4 gl:4'
const phraseB = `wd:4 gl:4 -:4 gl:4 (${box})x6 -:4 gl:4 sl:8 gl:8 gl:4`

export const epilogue: SongDef = {
  id: 'epilogue',
  title: 'After the Pause',
  mood: 'the world after: warm, unhurried, hopeful, not quite finished',
  key: 'Bb major',
  bpm: 88,
  gain: 0.92,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.65 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: '-:2 G4:4 Bb4:4 | A4:2 C5:2',
    p2: comp(I, 'chord', { center: 'D4', v: 6, inst: 'pad', mel: '-:2 G4:4 Bb4:4 | A4:2 C5:2' }),
    w: bassLine(I, 'hold', { center: 'Bb2' }),
    n: 'wd:2 -:2 | -:2 -:4 hs:8 hs:8',
  },
  loop: {
    p1: `@flute ${melA} | @musicbox ${melB} | @musicbox ${melA}`,
    p2: [
      comp(A, 'alberti8', { center: 'D4', v: 8, inst: 'brokensoft', mel: melA }),
      comp(B, 'up16', { center: 'D4', v: 7, inst: 'tine', mel: melB }),
      counter,
    ].join(' | '),
    w: `${bassLine(A, 'rf', { center: 'Bb2' })} | ${bassLine(B, 'rf2', { center: 'Bb2' })} | ${bassLine(A, 'rf2', { center: 'Bb2' })}`,
    n: `${phrase} | ${phraseB} | ${phrase}`,
  },
}
