import { bassLine, comp, riff } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Menlo Park: leafy, affluent, laid-back, and a little too polished. Ab major, 96 bpm.
// Every phrase is exactly symmetrical and ends on a pristine bell answer; the B section
// repeats one tidy shape in sequence. A (8) A' (8, flute + bells) B (8) A'' (8, counter-line).

const A = 'Ab | Fm | Db | Eb | Ab | Fm | Bbm Eb | Ab'
const B = 'Db | Eb | Cm | Fm | Db | Eb | Fm Eb | Db Eb'

const melA = `C5:4. Eb5:8 Ab5:2 | G5:8 F5:8 C5:8 Ab4:8 C5:2 | F5:4. Ab5:8 Db6:4 Ab5:4 | G5:4 Bb5:8 G5:8 Eb5:2 |
  C5:4. Eb5:8 Ab5:4 C6:4 | Ab5:8 G5:8 F5:8 C5:8 F5:4 Ab5:4 | Db6:4 Bb5:4 G5:4 Bb5:4 | Ab5:2. -:4`
const melB = `Ab5:4. F5:8 Db5:4 F5:4 | G5:4. Eb5:8 Bb4:4 Eb5:4 | G5:4. Eb5:8 C5:4 Eb5:4 | F5:2. -:4 |
  Ab5:4. F5:8 Db5:4 Ab5:4 | Bb5:4. G5:8 Eb5:4 Bb5:4 | C6:4 Ab5:4 Bb5:4 G5:4 | F5:4 Ab5:4 G5:2`

// A'': sustained counter-line (chord tones under the tune)
const counter = '@harm50 v9 Ab4:2 C5:2 | F4:2 Ab4:2 | Ab4:2 F4:2 | Eb4:2 G4:2 | Ab4:2 Eb4:2 | F4:2 C5:2 | F4:2 Eb4:2 | Eb4:2. -:4'

// brushed: soft kick, shaker 8ths, rim on 2 and 4
const brush = 'k:8 hs:8 sl:8 hs:8 k:8 k:16 hs:16 sl:8 hs:8'
const brushFill = 'k:8 hs:8 sl:8 hs:8 k:8 sl:16 sl:16 t:16 t:16 tl:8'
const dr8 = `(${brush})x7 ${brushFill}`

export const menlo_park: SongDef = {
  id: 'menlo_park',
  title: 'Menlo Park',
  mood: 'leafy, affluent, laid-back, slightly too polished',
  key: 'Ab major',
  bpm: 96,
  gain: 0.87,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.2 },
  channels: { p1: { inst: 'leadsoft' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.85 } },
  chords: { loop: `${A} | ${A} | ${B} | ${A}` },
  loop: {
    p1: `${melA} | @flute ${melA} | @leadsoft ${melB} | ${melA}`,
    p2: `${comp(A, 'alberti8', { center: 'Eb4', v: 9, mel: melA })} | ${riff(A, '-:2 T:4 F:4', { center: 'C4', v: 8, inst: 'bell' })} | ${comp(B, 'up8', { center: 'Eb4', v: 9, mel: melB })} | ${counter}`,
    w: `${bassLine(A, 'r5', { center: 'Bb2' })} | ${bassLine(A, 'r5', { center: 'Bb2' })} | ${bassLine(B, 'rf', { center: 'Bb2' })} | ${bassLine(A, 'r5', { center: 'Bb2' })}`,
    n: `${dr8} | ${dr8} | ${dr8} | ${dr8}`,
  },
}
