import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The Frontier League's halls (lobby, corridors between the four rooms, the Hall of Fame):
// stately, ceremonial, a little awed. Ab major, 76 bpm, a brass processional over a soft
// held chorale, timpani rolls into each phrase. Introduces LEAGUE_MOTIF, which the Frontier
// Four's shared battle theme (battle_league) takes up at speed.
// 2-bar intro (a brass call on Eb over a timpani roll), then A (8, the motif, Eb -> Ab)
// B (8, the hall opening out, half cadence on Eb).

const I = 'Eb | Eb'
export const LEAGUE_HALL_CHART_A = 'Ab | Eb | Fm | Db Eb | Ab | Db | Bbm Eb | Ab'
const A = LEAGUE_HALL_CHART_A
const B = 'Db | Ab | Bbm | Fm | Db | Ab | Bbm | Eb'

/** The League motif: up a fifth, down to the third, up to the octave; the 7th falls home. */
export const LEAGUE_MOTIF = 'Ab4:4. Eb5:8 C5:4 Ab5:4 | G5:4. F5:8 Eb5:2'

const MEL_I = 'Eb5:4. Eb5:8 Eb5:4 Bb4:4 | Eb5:2. -:4'
export const LEAGUE_HALL_MEL_A = `${LEAGUE_MOTIF} | Ab5:4. G5:8 F5:4 C5:4 | Db5:4 F5:4 Eb5:4 G5:4 |
  Ab4:4. Eb5:8 C5:4 Ab5:4 | Ab5:4. F5:8 Db6:2 | Db6:4 Bb5:4 Bb5:4 G5:4 | Ab5:2. -:4`
const melA = LEAGUE_HALL_MEL_A
const melB = `F5:4. Ab5:8 Db6:4 C6:4 | C6:2 Eb5:2 | Db5:4 F5:4 Bb5:4 Ab5:4 | Ab5:2 C6:2 |
  Db6:4. C6:8 Bb5:4 Ab5:4 | Eb6:2 C6:2 | Db6:4 Bb5:4 F5:4 Db5:4 | Eb5:2 G5:2`

const roll = 'tl:16 tl:16 tl:16 tl:16 tl:16 tl:16 tl:16 tl:16'
const step = 'k:4 -:4 sl:4 -:4'
const phrase = `c:4 -:4 sl:4 -:4 (${step})x6 k:4 -:4 ${roll}`

export const league_hall: SongDef = {
  id: 'league_hall',
  title: 'The Frontier League',
  mood: 'stately, ceremonial, a little awed',
  key: 'Ab major',
  bpm: 76,
  gain: 0.92,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'brass' }, p2: { inst: 'harm50' }, w: { inst: 'basslong' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: `${A} | ${B}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'guide', { center: 'G4', v: 8, inst: 'harm50', mel: MEL_I }),
    w: bassLine(I, 'hold', { center: 'Bb2' }),
    n: `${roll} ${roll} | c:4 -:4 -:4 ${'tl:16 tl:16 tl:16 tl:16'}`,
  },
  loop: {
    p1: `@brass ${melA} | @flute ${melB}`,
    p2: `${comp(A, 'guide', { center: 'Eb4', v: 9, inst: 'harm50', mel: melA })} | ${comp(B, 'alberti8', { center: 'Eb4', v: 8, inst: 'brokensoft', mel: melB })}`,
    w: `${bassLine(A, 'rf2', { center: 'Ab2' })} | ${bassLine(B, 'rf', { center: 'Ab2' })}`,
    n: `${phrase} | ${phrase}`,
  },
}
