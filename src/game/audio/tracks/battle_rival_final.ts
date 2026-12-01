import { bassLine, comp, riff } from '../compose.ts'
import type { SongDef } from '../song.ts'
import { RIVAL_HOOK } from './motifs.ts'

// The last rival battle, Yilong 5 at the top of Victory Road. Yilong's theme grown up:
// friendly, not hostile, two people who pushed each other all the way here. F major (the
// rival's F, with the swagger kept only where it belongs), 164 bpm.
// A: RIVAL_HOOK word for word, blue-note scoop and all, over the old power chord, but every
// answer is in plain, warm F major. B: the broad friendship tune, half cadence. C: the title
// theme in F on brass, the player's theme played on Yilong's turf. A': the hook once more
// with the scoop straightened (G -> A, no blue note): the same idea, matured.
// 2-bar sting, then A (8) B (8) C (8) A' (8); C -> F at the seam.

const I = 'F5 | C'
const A = 'F5 | F | Bb | C | F5 | F | Bb C | F'
const B = 'Dm | Bb | F | C | Dm | Bb | Gm | C'
const C = 'F | Bb Dm | F | C | F | Bb Gm | F C | F'

/** RIVAL_HOOK with the blue-note scoop straightened: G -> A instead of Ab -> A. */
export const RIVAL_HOOK_MATURED = RIVAL_HOOK.replace('Ab5:16', 'G5:16')

const MEL_I = `${RIVAL_HOOK} | G5:8 C6:8 E6:8 G6:8 E6:4 C6:4`
const answers = (hook: string) => `${hook} | F5:4 A5:8 C6:8 F6:4. C6:8 | D6:4. C6:8 Bb5:4 F5:4 | G5:4 C6:4 E6:2 |
  ${hook} | A5:4 C6:8 F6:8 A6:4 G6:8 F6:8 | F6:4 D6:4 E6:4 C6:4 | F6:2 C6:4 A5:4`
const melA = answers(RIVAL_HOOK)
const melA2 = answers(RIVAL_HOOK_MATURED)
const melB = `A5:4. D6:8 F6:4 D6:4 | F6:4. D6:8 Bb5:2 | C6:4. A5:8 F5:4 A5:4 | G5:2 C6:2 |
  D6:4. F6:8 A6:4 F6:4 | F6:4 D6:8 C6:8 Bb5:4 D6:4 | D6:4 Bb5:4 G5:4 Bb5:4 | C6:2 E6:4 G6:4`
// TITLE_MOTIF (title.ts) up a minor third; its answers rewritten to fit the new chords
const melC = `F5:8. C5:16 F5:8 G5:8 A5:4. G5:8 | F5:8 D5:8 Bb5:4 A5:8 G5:8 F5:8 A5:8 | A5:4. C6:8 C6:8 Bb5:8 A5:8 Bb5:8 | G5:2. -:8 C5:8 |
  F5:8. C5:16 F5:8 G5:8 A5:4. G5:8 | F5:8 D5:8 D6:4 D6:8 Bb5:8 A5:8 Bb5:8 | C6:4. A5:8 G5:8 E5:8 G5:8 C6:8 | F5:2. -:8 C5:8`

const beat = 'k:8 o:8 s:8 h:8 k:16 k:16 h:8 s:8 o:8'
const fill = 'k:8 o:8 s:8 k:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 o:8 s:8 h:8 k:16 k:16 h:8 s:8 o:8 (${beat})x6 ${fill}`
const half = 'k:4 h:8 h:8 s:4 h:8 h:8'
const drB = `c:4 h:8 h:8 s:4 h:8 h:8 (${half})x6 k:8 k:8 s:8 s:8 t:16 t:16 tl:16 tl:16 s:8 s:8`
const march = 'k:8 s:16 s:16 s:8 h:8 k:8 h:8 s:8 s:16 s:16'
const drC = `c:8 s:16 s:16 s:8 h:8 k:8 h:8 s:8 s:16 s:16 (${march})x6 ${fill}`

export const battle_rival_final: SongDef = {
  id: 'battle_rival_final',
  title: 'Yilong, One Last Time',
  mood: "the rival's theme grown up: friendly, bright, a race between friends",
  key: 'F major',
  bpm: 164,
  gain: 0.9,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.17 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'arpfast' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${C} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: comp(I, 'pulse8', { center: 'F4', v: 9, mel: MEL_I }),
    w: 'F2:8 F2:8 -:8 F2:8 F3:4 -:4 | C3:8 C3:8 C3:8 C3:8 G2:8 G2:8 C3:8 C3:8',
    n: 'c:8 -:8 s:8 -:8 k:4 -:4 | k:8 k:8 s:8 k:8 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16',
  },
  loop: {
    p1: `@lead12 ${melA} | @lead ${melB} | @brass ${melC} | @lead ${melA2}`,
    p2: [
      comp(A, 'pulse8', { center: 'F4', v: 9, mel: melA }),
      comp(B, 'up16', { center: 'F4', v: 9, inst: 'broken', mel: melB }),
      comp(C, 'guide', { center: 'A4', v: 10, inst: 'harm50', mel: melC }),
      comp(A, 'up16', { center: 'F4', v: 9, inst: 'broken', mel: melA2 }),
    ].join(' | '),
    w: [
      riff(A, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'F2' }),
      bassLine(B, 'oct8', { center: 'F2' }),
      bassLine(C, 'stride8', { center: 'F2' }),
      riff(A, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'F2' }),
    ].join(' | '),
    n: `${dr8} | ${drB} | ${drC} | ${dr8}`,
  },
}
