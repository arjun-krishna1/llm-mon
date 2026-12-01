import { bassLine, comp, riff } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { chartT } from './motifs.ts'
import { CHAMPION_GRAND_E } from './champion.ts'
import { ENDING_TRUE_CHART_A, ENDING_TRUE_MEL_A } from './endings.ts'
import { LEAGUE_HALL_CHART_A, LEAGUE_HALL_MEL_A } from './league_hall.ts'
import { PALO_ALTO_CHART_A, PALO_ALTO_MEL_A } from './palo_alto.ts'
import { SEATTLE_CHART_A, SEATTLE_MEL_A } from './seattle.ts'
import { SUMMIT_CHART_A_E, SUMMIT_MEL_A_E } from './summit_town.ts'
import { TORONTO_CHART_A, TORONTO_MEL_A } from './toronto.ts'

// The end credits: a medley of the whole journey, 2 minutes 12 seconds, played once through
// (it loops cleanly if the credits run longer). Everything is brought into the title's key,
// D major, at one walking tempo (120 bpm), so the medley flows as one piece; each quotation
// is the original tune, note for note, moved to D, over its own chords moved to D:
//   1. the title theme (TITLE_MOTIF), brass                     (D, as written)
//   2. Act 1: Palo Alto, the university town, flute            (palo_alto, Bb -> D)
//   3. Act 2: Toronto in the snow, brass with sleigh bells     (toronto, B -> D)
//   4. Act 3: Seattle in the rain, swung                       (seattle, Db -> D)
//   5. Proxy, gentle again: the true ending's A section        (ending_true, E -> D)
//   6. the Frontier League's processional (LEAGUE_MOTIF)       (league_hall, Ab -> D)
//   7. the professor: CHAMPION_MOTIF, the grand LAB_MOTIF      (battle_champion C, E dorian = D major's
//      second mode, so it needs no transposition; it closes on A instead of Em)
//   8. the Summit's broadened title motif, home on D           (summit_town, E -> D)
// 2-bar intro (G -> A), then 8 x 8 bars. Every section ends on D or on A, so each one hands
// over to the next with a cadence.

const I = 'G | A'

// the title theme's A section, as title.ts has it, with three bar-ends re-aimed at the chord
// so the strict audit holds (the 4th, 6th and 7th bars)
const TITLE_A = 'D | G Bm | D | A | D | G Em | D A | D'
const TITLE_MEL_A = `D5:8. A4:16 D5:8 E5:8 F#5:4. E5:8 | D5:8 B4:8 G5:4 F#5:8 E5:8 D5:8 F#5:8 | F#5:4. A5:8 A5:8 G5:8 F#5:8 G5:8 | E5:2. -:8 A4:8 |
  D5:8. A4:16 D5:8 E5:8 F#5:4. E5:8 | D5:8 B4:8 B5:4 B5:8 G5:8 F#5:8 G5:8 | A5:4. F#5:8 E5:8 C#5:8 E5:8 A5:8 | D5:2. -:8 A4:8`

interface Part {
  chart: string
  mel: string
  inst: string
  comp: Parameters<typeof comp>[1]
  compInst: string
  bass: 'rf' | 'oct8' | 'stride8' | 'rf2' | 'walk' | 'riff'
  drums: string
}

const beat = 'k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8'
const fill = 'k:8 h:8 s:8 k:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:16 s:16'
const drPop = `c:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8 (${beat})x6 ${fill}`
const soft = 'k:4 hs:4 sl:4 hs:4'
const drSoft = `wd:4 hs:4 sl:4 hs:4 (${soft})x6 k:4 hs:4 sl:8 sl:8 hs:4`
const sleigh = 'k:8 sb:8 sbs:8 sb:8 sl:8 sb:8 sbs:8 sb:8'
const drSleigh = `c:8 sb:8 sbs:8 sb:8 sl:8 sb:8 sbs:8 sb:8 (${sleigh})x6 ${fill}`
const swing = 'k:6 hs:12 sl:6 hs:12 k:6 hs:12 sl:6 gl:12'
const drSwing = `(${swing})x7 k:6 hs:12 sl:6 hs:12 sl:16 sl:16 t:16 t:16 tl:16 tl:16 tl:16 tl:16`
const music = '-:4 gl:4 -:4 gl:4'
const drMusic = `wd:4 gl:4 -:4 gl:4 (${music})x6 -:4 gl:4 tl:16 tl:16 tl:16 tl:16 t:16 t:16 t:16 t:16`
const proc = 'k:4 -:4 sl:4 -:4'
const drProc = `c:4 -:4 sl:4 -:4 (${proc})x6 k:4 -:4 tl:16 tl:16 tl:16 tl:16 tl:16 tl:16 tl:16 tl:16`
const march = 'k:8 s:16 s:16 s:8 h:8 k:8 h:8 s:8 s:16 s:16'
const drMarch = `c:8 s:16 s:16 s:8 h:8 k:8 h:8 s:8 s:16 s:16 (${march})x6 ${fill}`
const drFinal = `c:4 -:4 s:4 -:4 (k:4 h:4 s:4 h:4)x5 k:4 h:4 s:4 s:8 s:8 k:4 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16 c:4`

const PARTS: Part[] = [
  { chart: TITLE_A, mel: TITLE_MEL_A, inst: 'brass', comp: 'alberti8', compInst: 'broken', bass: 'rf', drums: drPop },
  { chart: chartT(PALO_ALTO_CHART_A, 4), mel: transpose(PALO_ALTO_MEL_A, 4), inst: 'flute', comp: 'alberti8', compInst: 'brokensoft', bass: 'rf', drums: drSoft },
  { chart: chartT(TORONTO_CHART_A, 3), mel: transpose(TORONTO_MEL_A, 3), inst: 'brass', comp: 'stab', compInst: 'arp', bass: 'rf', drums: drSleigh },
  { chart: chartT(SEATTLE_CHART_A, 1), mel: transpose(SEATTLE_MEL_A, 1), inst: 'lead', comp: 'stab', compInst: 'arp', bass: 'rf', drums: drSwing },
  { chart: chartT(ENDING_TRUE_CHART_A, -2), mel: transpose(ENDING_TRUE_MEL_A, -2), inst: 'musicbox', comp: 'up16', compInst: 'tine', bass: 'rf2', drums: drMusic },
  { chart: chartT(LEAGUE_HALL_CHART_A, 6), mel: transpose(LEAGUE_HALL_MEL_A, 6), inst: 'brass', comp: 'guide', compInst: 'harm50', bass: 'rf2', drums: drProc },
  { chart: 'Em | D | A | Em | G | D | F#m A | A', mel: CHAMPION_GRAND_E, inst: 'lead', comp: 'up16', compInst: 'broken', bass: 'riff', drums: drMarch },
  { chart: chartT(SUMMIT_CHART_A_E, -2), mel: transpose(SUMMIT_MEL_A_E, -2), inst: 'flute', comp: 'up16', compInst: 'tine', bass: 'rf2', drums: drFinal },
]

const bassOf = (p: Part) =>
  p.bass === 'riff' ? riff(p.chart, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'G2' }) : bassLine(p.chart, p.bass, { center: 'A2' })

/** Chord chart of the whole medley loop (for the audit and the echo). */
export const CREDITS_CHART = PARTS.map((p) => p.chart).join(' | ')

export const credits: SongDef = {
  id: 'credits',
  title: 'Credits',
  mood: 'the whole journey as a medley, in the title key',
  key: 'D major',
  bpm: 120,
  gain: 0.86,
  echo: { beats: 0.75, feedback: 0.16, wet: 0.18 },
  channels: { p1: { inst: 'brass' }, p2: { inst: 'broken' }, w: { inst: 'bass' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: CREDITS_CHART },
  intro: {
    p1: '@brass B4:4 D5:4 G5:4 B5:4 | A5:4. E5:8 C#5:4 A4:4',
    p2: comp(I, 'chord', { center: 'D4', v: 8, inst: 'arp', mel: 'B4:4 D5:4 G5:4 B5:4 | A5:4. E5:8 C#5:4 A4:4' }),
    w: bassLine(I, 'rf', { center: 'A2' }),
    n: 'c:4 -:4 tl:4 -:4 | k:4 -:4 s:16 s:16 t:16 t:16 tl:16 tl:16 tl:16 tl:16',
  },
  loop: {
    p1: PARTS.map((p) => `@${p.inst} ${p.mel}`).join(' | '),
    p2: PARTS.map((p) => comp(p.chart, p.comp, { center: 'E4', v: 8, inst: p.compInst, mel: p.mel })).join(' | '),
    w: PARTS.map(bassOf).join(' | '),
    n: PARTS.map((p) => p.drums).join(' | '),
  },
}
