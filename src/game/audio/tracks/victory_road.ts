import { bassLine, comp, riff } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { TITLE_MOTIF } from './motifs.ts'

// Victory Road: the last dungeon, a long climb through everything the player has learned.
// A driving march, A major, 138 bpm. Its own dotted march hook frames a run through the
// three regions, each quoted for a couple of bars and then carried on by the march:
//   Act 1 (the Bay Area): the title motif as Route 101 sang it, here up a fifth (A major);
//   Act 2 (Ontario): Toronto's brass hook, its leap of a sixth, a tone down;
//   Act 3 (the Pacific Northwest): Cascade Pass's switchback hook, in F# minor.
// 2-bar intro (snare roll and a running bass on E), then A (8, the march, E -> A)
// B (8, Act 1 then Act 2, half cadence on E) C (8, Act 3 in the relative minor, climbing,
// half cadence on E) A' (8, the march on brass, E -> A at the seam).

const I = 'E | E'
const A = 'A | D | A | E | A | D | Bm E | A'
const B = 'A | D F#m | D | E | A | F#m | D | E'
const C = 'F#m | D | E | C#m | D | E | F#m Bm | E'

/** Act 1: TITLE_MOTIF up a fifth (Route 101 sang it in G). */
export const VR_QUOTE_ACT1 = transpose(`${TITLE_MOTIF.split('|')[0].trim()} | D5:8 B4:8 G5:4`, 7)
/** Act 2: Toronto's hook (toronto.ts, B major) a tone down. */
export const VR_QUOTE_ACT2 = transpose('F#5:4 D#6:4. C#6:8 B5:4 | D#6:4. B5:8 G#5:4 B5:4', -2)
/** Act 3: Cascade Pass's switchback hook (cascade_pass.ts, E minor) a tone up. */
export const VR_QUOTE_ACT3 = transpose('B4:8. E5:16 G5:4 B5:4. A5:8 | G5:8. E5:16 C5:4 E5:4. G5:8', 2)

const MEL_I = '-:1 | -:2 E5:8. E5:16 E5:8. E5:16'
const melA = `A4:8. C#5:16 E5:8. A5:16 C#6:4 A5:4 | F#5:8. A5:16 D6:8. A5:16 F#5:4 D5:4 | E5:8. A5:16 C#6:8. E6:16 E6:4 C#6:4 | B5:4. A5:8 G#5:4 E5:4 |
  A4:8. C#5:16 E5:8. A5:16 C#6:4 E6:4 | D6:8. C#6:16 B5:8. A5:16 F#5:4 A5:4 | D6:4 B5:4 E6:4 D6:8 B5:8 | A5:2 E5:8 E5:8 A5:4`
// TITLE_MOTIF's first bar and a half, word for word (up a fifth), then the march carries on
const melB = `${VR_QUOTE_ACT1} C#6:8 B5:8 A5:8 C#6:8 | D6:4. C#6:8 B5:4 A5:4 | G#5:4 B5:4 E6:4 -:4 |
  ${VR_QUOTE_ACT2} | F#5:4 A5:8 B5:8 D6:2 | C#6:4. B5:8 G#5:2`
const melC = `${VR_QUOTE_ACT3} | G#5:8. E5:16 B5:4 E6:4. D6:8 | C#6:2 G#5:4 E5:4 |
  A5:8 D6:8 F#6:4 D6:4 A5:4 | B5:8 E6:8 G#6:4 E6:4 B5:4 | C#6:4 A5:4 D6:4 B5:4 | B5:2 G#5:4 E5:4`

const step = 'k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8'
const fill = 'k:8 h:8 s:8 k:8 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16'
const dr8 = `c:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8 (${step})x6 ${fill}`
const march = 'k:8 s:16 s:16 s:8 h:8 k:8 h:8 s:8 s:16 s:16'
const drM = `c:8 s:16 s:16 s:8 h:8 k:8 h:8 s:8 s:16 s:16 (${march})x6 ${fill}`
const gust = `wd:8 c:8 s:8 h:8 k:8 k:8 s:8 h:8 (${step})x6 ${fill}`

export const victory_road: SongDef = {
  id: 'victory_road',
  title: 'Victory Road',
  mood: 'a driving march through everything learned: each region quoted on the way up',
  key: 'A major',
  bpm: 138,
  gain: 0.88,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.17 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${C} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: '-:1 | -:1',
    w: 'E2:8 E2:8 E2:8 E2:8 E2:8 E2:8 E2:8 E2:8 | E2:8 E2:8 E3:8 E2:8 B2:8 E2:8 E3:8 B2:8',
    n: 's:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 | k:8 s:16 s:16 k:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:16 s:16 s:16 s:16',
  },
  loop: {
    p1: `@lead ${melA} | @lead12 ${melB} | @leadsoft ${melC} | @brass ${melA}`,
    p2: [
      comp(A, 'up16', { center: 'E4', v: 9, mel: melA }),
      comp(B, 'stab', { center: 'E4', v: 10, inst: 'arp', mel: melB }),
      comp(C, 'alberti8', { center: 'E4', v: 9, inst: 'broken', mel: melC }),
      comp(A, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: melA }),
    ].join(' | '),
    w: [
      bassLine(A, 'oct8', { center: 'A2' }),
      bassLine(B, 'stride8', { center: 'A2' }),
      bassLine(C, 'drive16', { center: 'A2' }),
      riff(A, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'A2' }),
    ].join(' | '),
    n: `${dr8} | ${drM} | ${gust} | ${drM}`,
  },
}
