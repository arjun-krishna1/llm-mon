import { bassLine, comp } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { imitate, TITLE_MOTIF } from './motifs.ts'

// The Transformer, the cover legendary, coming down out of the cloud over the Needle (and its
// battle: transformerSky.ts plays this id for the fight too, so it runs at a battle pulse).
// The grandest legendary theme: E major, 132 bpm, brass over timpani, built from voices that
// attend to one another, and opening with the game's own title motif (a tone up).
// 4-bar intro (`C#m | A | B | B`: a brass call rising through three triads, timpani), then
// A (8): TITLE_MOTIF in E on brass, chip-chord pulses; B -> E.
// B (8): a strict canon: the square lead leads, the second voice repeats it one beat later an
// octave down (every note a chord tone, so they meet only in consonances); half cadence on B.
// C (8): the heads turn round: the second voice leads from below, the lead answers it one
// beat later an octave up; C#m-B -> E.
// A' (8): the title motif again with every voice attending at once: the second voice
// imitates the brass one beat behind (the copies that land on chord tones); B -> E, and E at
// the seam.

const I = 'C#m | A | B | B'
const A = 'E | A:2 C#m:4. B:8 | E | B | E | A C#m | F#m B | E'
const B = 'C#m | A | E | B | C#m | A | F#m | B'
const C = 'A | B | G#m | C#m | A | B | C#m B | E'

/** TITLE_MOTIF a tone up, in E. */
export const TRANSFORMER_TITLE = transpose(TITLE_MOTIF, 2)

const MEL_I = 'C#5:4. E5:8 G#5:2 | A5:4. C#6:8 E6:2 | D#6:4. F#6:8 D#6:4 B5:4 | F#5:4 B5:4 D#6:4 F#6:4'
export const TRANSFORMER_MEL_A = `${TRANSFORMER_TITLE} | G#5:4. B5:8 E6:4 B5:4 | D#6:4. C#6:8 B5:2 |
  E5:8. B4:16 E5:8 F#5:8 G#5:4. F#5:8 | A5:4 C#6:4 E6:4 C#6:4 | F#5:4 A5:4 B5:4 D#6:4 | E6:2. -:4`
/** B: the leader of the canon (one chord per bar, every note a chord tone). */
export const TRANSFORMER_CANON_LEAD = `C#6:4 G#5:8 C#6:8 E6:4 C#6:4 | A5:4 E5:8 A5:8 C#6:4 E6:4 | B5:4 G#5:8 B5:8 E6:4 B5:4 | D#6:4 B5:8 F#5:8 B5:4 D#6:4 |
  E6:4 C#6:8 G#5:8 E5:4 G#5:4 | C#6:4 A5:8 E5:8 A5:4 C#6:4 | A5:4 F#5:8 C#6:8 F#6:4 C#6:4 | D#6:2 B5:4 F#5:4`
export const TRANSFORMER_CANON_FOLLOW = imitate(TRANSFORMER_CANON_LEAD, B, { delay: 48, semis: -12, withinBar: true })
/** C: the second voice leads from below; the lead answers an octave up. */
export const TRANSFORMER_LOW_LEAD = `E4:4 A4:8 C#5:8 E5:4 C#5:4 | F#4:4 B4:8 D#5:8 F#5:4 D#5:4 | G#4:4 B4:8 D#5:8 G#5:4 D#5:4 | G#4:4 C#5:8 E5:8 G#5:4 E5:4 |
  C#5:4 A4:8 E4:8 A4:4 C#5:4 | D#5:4 B4:8 F#4:8 B4:4 D#5:4 | C#5:4 G#4:4 B4:4 D#5:4 | E5:4 B4:4 G#4:4 E4:4`
export const TRANSFORMER_HIGH_ANSWER = imitate(TRANSFORMER_LOW_LEAD, C, { delay: 48, semis: 12, withinBar: true })

const roll = 'tl:16 tl:16 tl:16 tl:16 t:16 t:16 th:16 th:16'
const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8 (${beat})x6 ${fill}`
const march = 'kk:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 o:8'
const drB = `c:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 o:8 (${march})x6 ${fill}`

export const legend_transformer: SongDef = {
  id: 'legend_transformer',
  title: 'The Transformer',
  mood: 'the cover legendary: the grandest theme, voices attending to one another, the title motif',
  key: 'E major',
  bpm: 132,
  gain: 0.86,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'brass' }, p2: { inst: 'arpfast' }, w: { inst: 'bass' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${B} | ${C} | ${A}` },
  intro: {
    p1: `@brass ${MEL_I}`,
    p2: comp(I, 'pulse8', { center: 'G#4', v: 8, inst: 'arpfast', mel: MEL_I }),
    w: bassLine(I, 'q', { center: 'A2' }),
    n: `c:4 -:4 ${roll} | kk:4 -:4 ${roll} | kk:4 -:4 ${roll} | ${fill}`,
  },
  loop: {
    p1: `@brass ${TRANSFORMER_MEL_A} | @lead ${TRANSFORMER_CANON_LEAD} | @lead50 ${TRANSFORMER_HIGH_ANSWER} | @brass ${TRANSFORMER_MEL_A}`,
    p2: `${comp(A, 'pulse8', { center: 'G#4', v: 8, inst: 'arpfast', mel: TRANSFORMER_MEL_A })} | @harm v12 ${TRANSFORMER_CANON_FOLLOW} | @harm50 v13 ${TRANSFORMER_LOW_LEAD} | @harm v11 ${imitate(TRANSFORMER_MEL_A, A, { delay: 48, semis: -12 })}`,
    w: `${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(B, 'rf', { center: 'A2' })} | ${bassLine(C, 'stride8', { center: 'A2' })} | ${bassLine(A, 'oct8', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${dr8}`,
  },
}
