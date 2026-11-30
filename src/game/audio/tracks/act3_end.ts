import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Act 3 end card: a short cue (about 29 s for intro + one pass; it loops cleanly if the card
// stays up). Eb major, 84 bpm. Two bars of Proxy's music box alone in C minor (it got away),
// then the title theme a step higher on the flute (the journey goes on), and Proxy's motif
// once more, slowed and settled, before Bb -> Eb closes the phrase.
// 2-bar intro (Cm -> Bb), then an 8-bar loop: 4 bars of the title, 4 of the Proxy fragment.

const I = 'Cm | Bb'
const L = 'Eb | Ab Cm | Eb | Bb | Cm | Ab | Fm Bb | Eb'

const MEL_I = 'C5:4 Eb5:8 D5:8 C5:4 -:4 | F5:2 D5:2'
// TITLE_MOTIF (title.ts) up a semitone; the last 8th of bar 2 lands on G so the bar implies Cm
const melTitle = 'Eb5:8. Bb4:16 Eb5:8 F5:8 G5:4. F5:8 | Eb5:8 C5:8 Ab5:4 G5:8 F5:8 Eb5:8 G5:8 | G5:4. Bb5:8 Bb5:8 Ab5:8 G5:8 Ab5:8 | F5:2. -:8 Bb4:8'
const melProxy = 'C5:4 Eb5:8 D5:8 C5:4 G5:4 | Eb5:2 C5:4 Ab4:4 | F5:4 Ab5:4 F5:4 D5:4 | Eb5:2. -:4'
const melL = `${melTitle} | @musicbox ${melProxy}`

export const act3_end: SongDef = {
  id: 'act3_end',
  title: 'End of Act 3',
  mood: 'end card: Proxy got away; the title theme carries on, warm but unresolved in mood',
  key: 'Eb major',
  bpm: 84,
  gain: 0.88,
  echo: { beats: 0.75, feedback: 0.17, wet: 0.2 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: L },
  intro: {
    p1: `@musicbox ${MEL_I}`,
    p2: comp(I, 'chord', { center: 'G4', v: 6, inst: 'tine', mel: MEL_I }),
    w: bassLine(I, 'hold', { center: 'A2' }),
    n: '-:1 | -:2 -:4 sl:16 t:16 t:16 tl:16',
  },
  loop: {
    p1: `@flute ${melL}`,
    p2: comp(L, 'alberti8', { center: 'G4', v: 8, mel: melL }),
    w: bassLine(L, 'rf2', { center: 'Bb2' }),
    n: '(-:4 hs:4 -:4 hs:8 hs:8)x7 -:4 hs:4 sl:16 t:16 t:16 tl:16 -:4',
  },
}
