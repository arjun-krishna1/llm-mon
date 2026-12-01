import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// The two outcomes of the Proxy finale.
//
// ending_true (E major, 80 bpm): the pause holds. battle_proxy_4 never leaves E minor and
// ends every phrase on B major, so cutting to this cue is the resolution it was waiting for:
// V -> I, minor -> major (a Picardy third over a whole scene). Proxy's own motif comes back in
// the major, gently, in the triplet shape the fight gave it (PROXY_MOTIF, the cute original,
// a minor third down): not destroyed, paused, and pleasant again. Then the title motif
// carries everyone home. 2-bar intro (a held E major chord, bells), then A (8: four bars of
// Proxy's motif in the major on the music box, four of TITLE_MOTIF a tone up, B -> E)
// B (8: a slow hymn on the flute, B -> E). 48 s a pass; loops.
//
// ending_bad (F minor, 60 bpm): short and hollow. "The leaderboard, alone, counting." Bare
// fifths (no thirds) under Proxy's motif in triplets, stopping on the second degree as if
// cut off, then two bars of nothing but the fifths and a ticking counter. 4 bars (16 s),
// loops quietly until the scene returns the player to before the Summit.

/** PROXY_MOTIF (proxy_theme.ts, G major) a minor third down, in the triplet shape of the fight. */
export const PROXY_MOTIF_HEALED = 'E5:6 G#5:12 F#5:12 E5:6 B5:3 G#5:6 | A5:6 C#6:12 B5:12 A5:6 F#5:2'

const TI = 'E | E'
export const ENDING_TRUE_CHART_A = 'E | A B | E:2 C#m:2 | B:2 E:2 | E | A C#m | A B | E'
const TA = ENDING_TRUE_CHART_A
const TB2 = 'A | E | F#m | C#m | A | E | B | E'

const TMEL_I = '@bell B4:4 E5:4 G#5:4 B5:4 | @musicbox E6:2. -:4'
export const ENDING_TRUE_MEL_A = `${PROXY_MOTIF_HEALED} | G#5:6 B5:12 A5:12 G#5:6 E5:3 C#5:6 | D#5:6 F#5:12 E5:12 D#5:6 E5:2 |
  E5:8. B4:16 E5:8 F#5:8 G#5:4. F#5:8 | E5:8 C#5:8 A5:4 G#5:8 F#5:8 E5:8 G#5:8 | A5:4 C#6:4 B5:4 D#6:4 | E6:2. -:4`
const tmelA = ENDING_TRUE_MEL_A
const tmelB2 = `C#6:2 A5:2 | B5:2 G#5:2 | A5:4 C#6:4 F#6:2 | E6:2 C#6:2 |
  C#6:4. B5:8 A5:4 E5:4 | G#5:2 B5:2 | F#5:4 A5:4 D#6:4 B5:4 | E6:2. -:4`

const soft = 'k:4 -:4 hs:4 -:4'
const phrase = `wd:4 -:4 hs:4 -:4 (${soft})x6 k:4 -:4 sl:8 hs:8 hs:4`

export const ending_true: SongDef = {
  id: 'ending_true',
  title: 'The Pause Holds',
  mood: "the true ending: the fight's minor resolves to the major; Proxy's motif made gentle again",
  key: 'E major',
  bpm: 80,
  gain: 0.92,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'brokensoft' }, w: { inst: 'basssoft' }, n: { gain: 0.65 } },
  chords: { intro: TI, loop: `${TA} | ${TB2}` },
  intro: {
    p1: TMEL_I,
    p2: comp(TI, 'chord', { center: 'G#4', v: 7, inst: 'pad', mel: TMEL_I }),
    w: bassLine(TI, 'hold', { center: 'A2' }),
    n: 'c:1 | -:2 wd:2',
  },
  loop: {
    p1: `@musicbox ${tmelA} | @flute ${tmelB2}`,
    p2: [
      comp(TA, 'up16', { center: 'E4', v: 7, inst: 'tine', mel: tmelA }),
      comp(TB2, 'guide', { center: 'G#4', v: 8, inst: 'harm50', mel: tmelB2 }),
    ].join(' | '),
    w: `${bassLine(TA, 'rf2', { center: 'A2' })} | ${bassLine(TB2, 'rf2', { center: 'A2' })}`,
    n: `${phrase} | ${phrase}`,
  },
}

// ---------------------------------------------------------------------------

const BL = 'F5 | Bbm:2 C:2 | Db5 | C5'
/** PROXY_MOTIF_MINOR a tone down (F minor) in triplets; it stops on G, unfinished. */
const bmel = 'F5:6 Ab5:12 G5:12 F5:6 C6:3 Ab5:6 | Bb5:6 Db6:12 C6:12 Bb5:6 G5:2 | -:1 | -:1'

export const ending_bad: SongDef = {
  id: 'ending_bad',
  title: 'Counting',
  mood: 'the bad ending: hollow fifths, the motif cut off, a counter ticking on its own',
  key: 'F minor',
  bpm: 60,
  gain: 0.95,
  echo: { beats: 1, feedback: 0.14, wet: 0.15 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'harm' }, w: { inst: 'basssoft' }, n: { gain: 0.6 } },
  chords: { loop: BL },
  loop: {
    p1: `v10 ${bmel}`,
    p2: 'v7 C4:1 | -:1 | Ab4:1 | G4:1',
    w: 'F2:1 | Bb2:2 C3:2 | Db3:1 | C3:1',
    n: '(m:4 m:4 m:4 m:4)x2 wd:4 m:4 m:4 m:4 | m:4 m:4 m:4 m:4',
  },
}
