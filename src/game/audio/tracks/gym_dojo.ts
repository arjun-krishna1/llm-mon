import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Gym 5, Toronto: Hinton's Backprop Dojo. Disciplined, focused, by hand, one step at a time.
// F minor, 92 bpm. The tune leans on the minor pentatonic (F Ab Bb C Eb) but is harmonised
// as plain functional F minor (i, bVI, bVII, iv, V), so it reads as a dojo, not a costume.
// Taiko-like toms and a dry rim keep strict time; the C section is the kata: the same
// accented 8th + two 16ths cell on every chord of a rising sequence.
// 2-bar intro (taiko alone, then the bass), then A (8, ends C -> Fm) B (8, half cadence on C)
// A' (8, flute + held counter-line) C (8, the kata, Db -> C into the loop).

const I = 'Fm | C'
const A = 'Fm | Db | Eb | Fm | Fm | Db | Bbm C | Fm'
const B = 'Bbm | Fm | Eb | Ab | Db | Ab | Bbm | C'
const C = 'Bbm | Cm | Db | Eb | Bbm | Cm | Db | C'

const MEL_I = '-:1 | -:2 G5:4 E5:4'
const melA = `C6:4 Ab5:8 Bb5:8 C6:4 F5:4 | Ab5:4 F5:8 Eb5:8 F5:2 | Eb5:4 Bb4:8 C5:8 Eb5:4 G5:4 | F5:4. Eb5:8 C5:2 |
  C6:4 Ab5:8 Bb5:8 C6:4 Eb6:4 | F6:4. Eb6:8 Db6:4 Ab5:4 | Bb5:4 F5:4 G5:4 E5:4 | F5:2. -:4`
const melB = `F5:4. Db5:8 Bb4:4 Db5:4 | Ab5:4. F5:8 C5:4 F5:4 | G5:4. Bb5:8 Eb6:4 Bb5:4 | C6:2 Eb6:4 C6:4 |
  Db6:4. Ab5:8 F5:4 Ab5:4 | Eb6:4. C6:8 Ab5:4 Eb5:4 | F5:4 Bb5:4 Db6:4 F6:4 | E5:4 G5:4 C6:2`
const melC = `Bb5:8 Bb5:16 Bb5:16 F5:8 Db5:8 F5:4 Bb5:4 | C6:8 C6:16 C6:16 G5:8 Eb5:8 G5:4 C6:4 | Db6:8 Db6:16 Db6:16 Ab5:8 F5:8 Ab5:4 Db6:4 | Eb6:4. Bb5:8 G5:2 |
  Db6:8 Db6:16 Db6:16 Bb5:8 F5:8 Bb5:4 Db6:4 | Eb6:8 Eb6:16 Eb6:16 C6:8 G5:8 C6:4 Eb6:4 | F6:4. Eb6:8 Db6:4 Ab5:4 | E6:4. C6:8 G5:2`

// A': held counter-line under the flute (chord tones only)
const counterA = '@harm50 v8 Ab4:2 C5:2 | F4:2 Ab4:2 | G4:2 Bb4:2 | Ab4:2 F4:2 | C5:2 Ab4:2 | Db5:2 F5:2 | Db5:2 C5:2 | C5:2. -:4'

// taiko: deep drum on 1, the high drum answering, a dry rim between
const kata = 'tk:4 ka:8 tkh:8 tk:8 ka:8 tkh:8 ka:8'
const kataFill = 'tk:8 tk:8 tkh:16 tkh:16 tkh:8 tk:16 tk:16 tk:8 tkh:8 ka:8'
const dr8 = `(${kata})x7 ${kataFill}`
const drB = `(tk:4 ka:8 ka:8 tkh:4 ka:8 ka:8)x7 ${kataFill}`
const drC = `(tk:8 ka:16 ka:16 tkh:8 ka:8 tk:8 ka:16 ka:16 tkh:8 tkh:8)x7 ${kataFill}`

export const gym_dojo: SongDef = {
  id: 'gym_dojo',
  title: 'Backprop Dojo',
  mood: "Hinton's dojo: disciplined, focused, pentatonic-leaning, taiko time",
  key: 'F minor',
  bpm: 92,
  gain: 0.84,
  echo: { beats: 0.75, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${C}` },
  intro: {
    p1: MEL_I,
    p2: '-:1 | -:1',
    w: '-:1 | C3:2. -:4',
    n: `tk:4 -:4 tk:4 tkh:8 tkh:8 | ${kataFill}`,
  },
  loop: {
    p1: `@lead ${melA} | ${melB} | @flute ${melA} | @lead ${melC}`,
    p2: `${comp(A, 'alberti8', { center: 'G4', v: 8, mel: melA })} | ${comp(B, 'up8', { center: 'G4', v: 9, mel: melB })} | ${counterA} | ${comp(C, 'pulse8', { center: 'G4', v: 8, inst: 'arp', mel: melC })}`,
    w: `${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(B, 'r5', { center: 'A2' })} | ${bassLine(A, 'rf', { center: 'A2' })} | ${bassLine(C, 'drive8', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${drC}`,
  },
}
