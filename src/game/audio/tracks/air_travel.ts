import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Air travel: the SFO -> Toronto flight cutscene. A short cue (about 13 s for the intro plus
// one pass) that also loops cleanly if the scene runs long. E mixolydian (the D chord is the
// lift), 110 bpm. 2-bar take-off (a rising call over the engines), then a 4-bar cruise that
// ends on a three-note arrival chime (B G# E, a cousin of the SFO PA chime) and loops.

const I = 'E | D'
const L = 'A | E | D | E'

const MEL_I = 'B4:4 E5:4 G#5:4 B5:4 | A5:4. F#5:8 D6:2'
const melL = 'C#6:4. B5:8 A5:4 E5:4 | G#5:4. F#5:8 E5:4 B5:4 | F#5:4 A5:4 D6:2 | @musicbox B5:4 G#5:4 E5:2 @lead'

export const air_travel: SongDef = {
  id: 'air_travel',
  title: 'Flight',
  mood: 'take-off, a calm cruise above the clouds, an arrival chime',
  key: 'E mixolydian',
  bpm: 110,
  gain: 0.86,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.2 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: L },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'up8', { center: 'F#4', v: 8, mel: MEL_I }),
    w: 'E2:8 E2:8 E2:8 E2:8 E2:8 E2:8 E2:8 E2:8 | D2:8 D2:8 D2:8 D2:8 D3:8 D3:8 D3:8 D3:8',
    n: 'wd:2 hs:8 hs:8 hs:8 hs:8 | k:8 hs:8 hs:8 hs:8 sl:8 hs:8 t:16 t:16 tl:8',
  },
  loop: {
    p1: `@lead ${melL}`,
    p2: `${comp('A | E | D', 'up8', { center: 'F#4', v: 9, mel: melL.split('|').slice(0, 3).join('|') })} | ${comp('E', 'chord', { center: 'F#4', v: 7, inst: 'tine', mel: 'B5:4 G#5:4 E5:2' })}`,
    w: bassLine(L, 'rf2', { center: 'A2' }),
    n: '(k:8 hs:8 hs:8 hs:8 sl:8 hs:8 hs:8 hs:8)x3 wd:4 hs:8 hs:8 sl:8 hs:8 hs:8 hs:8',
  },
}
