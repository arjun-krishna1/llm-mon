import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Station: ticket hall / on the train. Light and rhythmic, Db major, 112 bpm. The two-note
// announcement chime (STATION_CHIME, Ab-F, a bell "ding-dong") opens each phrase as if a
// voice is about to speak; a plucked tune answers it. A (8) B (8) A' (8).

const A = 'Db | Ab | Bbm | Gb | Db | Ab | Gb Ab | Db'
const B = 'Gb | Ab | Fm | Bbm | Gb | Ab | Ebm Ab | Db'

export const STATION_CHIME = '@bell Ab5:4 F5:4'
const melA = `${STATION_CHIME} -:2 | @pluck Eb5:8 Ab5:8 C6:8 Ab5:8 Eb5:8 C5:8 Eb5:8 Ab5:8 | Db6:8 Bb5:8 F5:8 Bb5:8 Db6:4 C6:8 Bb5:8 | Bb5:4. Ab5:8 Gb5:4 Db5:4 |
  ${STATION_CHIME} -:2 | @pluck C6:8 Ab5:8 Eb5:8 Ab5:8 C6:8 Eb6:8 C6:8 Ab5:8 | Bb5:8 Gb5:8 Db6:8 Bb5:8 C6:8 Ab5:8 Eb5:8 C5:8 | Db5:4 F5:4 Ab5:4 -:4`
const melB = `@leadsoft Bb5:4 Db6:8 Bb5:8 Gb5:4 Bb5:4 | C6:4 Eb6:8 C6:8 Ab5:4 C6:4 | Ab5:4 C6:8 Ab5:8 F5:4 Ab5:4 | F5:4 Db5:4 Bb4:2 |
  Bb5:4 Db6:8 Bb5:8 Gb5:4 Db6:4 | Eb6:4 C6:8 Ab5:8 Eb5:4 C6:4 | Bb5:4 Gb5:4 Ab5:4 C6:4 | Db6:2 -:2`
// A': the chime answered by a second, lower chime
const melA2 = `${STATION_CHIME} -:2 | @pluck Eb5:8 Ab5:8 C6:8 Ab5:8 Eb5:8 C5:8 Eb5:8 Ab5:8 | Db6:8 Bb5:8 F5:8 Bb5:8 Db6:4 C6:8 Bb5:8 | Bb5:4. Ab5:8 Gb5:4 Db5:4 |
  ${STATION_CHIME} @bell F5:4 Db5:4 | @pluck C6:8 Ab5:8 Eb5:8 Ab5:8 C6:8 Eb6:8 C6:8 Ab5:8 | Bb5:8 Gb5:8 Db6:8 Bb5:8 C6:8 Ab5:8 Eb5:8 C5:8 | Db5:4 F5:4 Ab5:4 -:4`

const hall = 'k:8 hs:8 sl:8 hs:8 k:8 hs:8 sl:8 hs:16 hs:16'
const hallFill = 'k:8 hs:8 sl:8 hs:8 k:8 sl:16 sl:16 t:16 t:16 tl:8'
const dr8 = `(${hall})x7 ${hallFill}`

export const station: SongDef = {
  id: 'station',
  title: 'Station',
  mood: 'light, rhythmic, announcement chimes',
  key: 'Db major',
  bpm: 112,
  gain: 1.5,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.2 },
  channels: { p1: { inst: 'pluck' }, p2: { inst: 'brokensoft' }, w: { inst: 'bassstac' }, n: { gain: 0.85 } },
  chords: { loop: `${A} | ${B} | ${A}` },
  loop: {
    p1: `${melA} | ${melB} | ${melA2}`,
    p2: `${comp(A, 'up8', { center: 'Eb4', v: 9, mel: melA })} | ${comp(B, 'alberti8', { center: 'Eb4', v: 9, mel: melB })} | ${comp(A, 'alberti8', { center: 'F4', v: 8, inst: 'brokensoft', mel: melA2 })}`,
    w: `${bassLine(A, 'r5', { center: 'G2' })} | ${bassLine(B, 'rf', { center: 'G2' })} | ${bassLine(A, 'r5', { center: 'G2' })}`,
    n: `${dr8} | ${dr8} | ${dr8}`,
  },
}
