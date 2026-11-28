import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Evolution scene: rising, shimmering, expectant. Eb major, 108 bpm. The chords climb a
// step every bar and never settle on the tonic for long; 16th arpeggios shimmer under a
// melody that keeps reaching up. 2-bar heartbeat intro, then S1 (8, half notes) S2 (8,
// rising arpeggio figures) S3 (8, held climax) ending on Bb7, which resolves into the loop.
// Pair with the `evolution_done` jingle.

const I = 'Bb | Bb'
const S1 = 'Eb | Fm | Gm | Ab | Bb | Cm | Ab | Bb'
const S3 = 'Cm | Ab | Bb | Eb | Ab | Bb | Cm Ab | Bb7'

const MEL_I = '-:1 | -:2 F5:2'
const mel1 = 'Eb5:2 G5:2 | F5:2 Ab5:2 | G5:2 Bb5:2 | Ab5:2 C6:2 | Bb5:2 D6:2 | C6:2 Eb6:2 | C6:2 Ab5:2 | Bb5:1'
const mel2 = `Bb4:4 Eb5:4 G5:4 Bb5:4 | C5:4 F5:4 Ab5:4 C6:4 | D5:4 G5:4 Bb5:4 D6:4 | Eb5:4 Ab5:4 C6:4 Eb6:4 |
  D5:4 F5:4 Bb5:4 D6:4 | Eb5:4 G5:4 C6:4 Eb6:4 | C6:2 Ab5:2 | Bb5:2 F5:2`
const mel3 = 'Eb6:1 | C6:1 | D6:1 | Bb5:1 | C6:2 Eb6:2 | D6:2 F6:2 | Eb6:2 C6:2 | D6:2 Ab5:2'

const beat = 'k:4 hs:8 hs:8 k:8 k:8 hs:8 hs:8'
const dr8 = `(${beat})x7 k:4 hs:8 hs:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:16 s:16`
const drRise = `(k:4 hs:8 o:8 k:8 k:8 hs:8 o:8)x7 s:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 s:16 s:16 c:4`

export const evolution: SongDef = {
  id: 'evolution',
  title: 'Something Is Happening!',
  mood: 'rising, shimmering, expectant',
  key: 'Eb major',
  bpm: 108,
  gain: 0.86,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.2 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'arpfast' }, w: { inst: 'basssoft' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${S1} | ${S1} | ${S3}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up16', { center: 'D4', v: 7, inst: 'broken', mel: MEL_I }),
    w: 'Bb2:4 -:4 Bb2:4 -:4 | Bb2:4 -:4 Bb2:8 Bb2:8 Bb2:8 Bb2:8',
    n: 'k:4 -:4 k:4 -:4 | k:4 -:4 k:8 k:8 k:8 k:8',
  },
  loop: {
    p1: `${mel1} | @lead ${mel2} | ${mel3} @flute`,
    p2: `${comp(S1, 'up16', { center: 'D4', v: 8, inst: 'broken', mel: mel1 })} | ${comp(S1, 'up16', { center: 'Eb4', v: 8, inst: 'broken', mel: mel2 })} | ${comp(S3, 'chord', { center: 'G4', v: 9, mel: mel3 })}`,
    w: `${bassLine(S1, 'drive8', { center: 'Bb2' })} | ${bassLine(S1, 'drive8', { center: 'Bb2' })} | ${bassLine(S3, 'oct8', { center: 'Bb2' })}`,
    n: `${dr8} | ${dr8} | ${drRise}`,
  },
}
