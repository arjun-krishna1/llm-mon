import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Proxy's escape (the Act 3 climax in the Cascade Data Centre). Proxy is not evil: it is
// still the cute mascot, still pursuing its score, and it has just got out. So this is
// Proxy's own music-box waltz (proxy_theme.ts, PROXY_MOTIF) turned to G minor, as its theme
// notes planned (G Bb A G | D Bb | C Eb D C | A), at a run: 3/4, 168 bpm, felt one in a bar.
// Unsettling by what happens to the tune, not by clashes: it jumps an octave, breaks into
// its first bar alone, slides down a sequence, and slows to half speed over racing 8ths.
// D (and F#) only as a dominant.
// 2-bar intro (the music box's falling run, now minor), then
// A (8, the motif in minor on the music box) B (8, fragments: bar 1 alone, sequenced; half
// cadence) C (8, the chase down i-bVII-bVI-V) D (8, the motif at half speed over racing
// 8ths) A' (8, square lead, an octave up) C' (8, the chase again, half cadence into A).

const BT = 144
const I = 'Gm:4. D:4. | D'
const A = 'Gm | Gm | Cm | D | Gm | Gm | Cm:4 D:2 | Gm'
const B = 'Eb | Cm | Eb | Cm | Bb | Gm | Cm | D'
const C = 'Gm | F | Eb | D | Gm | F | Eb | D'
const D = 'Gm | Gm | Bb | Bb | Cm | Cm | D | D'

/** PROXY_MOTIF (proxy_theme.ts) in G minor. */
export const PROXY_MOTIF_MINOR = 'G5:4 Bb5:8 A5:8 G5:4 | D6:2 Bb5:4 | C6:4 Eb6:8 D6:8 C6:4 | A5:2.'

const MEL_I = 'D6:8 C6:8 Bb5:8 A5:8 G5:8 F#5:8 | D5:2.'
const melA = `${PROXY_MOTIF_MINOR} | G6:4 Bb6:8 A6:8 G6:4 | D6:2 Bb5:4 | C6:4 D6:8 C6:8 A5:4 | G5:2.`
const melA2 = `G6:4 Bb6:8 A6:8 G6:4 | D6:2 Bb6:4 | C6:4 Eb6:8 D6:8 C6:4 | A6:2. | G6:4 Bb6:8 A6:8 G6:4 | D6:2 Bb5:4 | C6:4 D6:8 C6:8 A5:4 | G5:2.`
const melB = `Eb6:4 G6:8 F6:8 Eb6:4 | C6:4 Eb6:8 D6:8 C6:4 | G6:4 Bb6:8 G6:8 Eb6:4 | Eb6:4 G6:8 F6:8 Eb6:4 |
  D6:4 F6:8 Eb6:8 D6:4 | Bb5:4 D6:8 C6:8 Bb5:4 | C6:4 Eb6:4 G6:4 | F#6:2.`
const melC = `D6:8 Bb5:8 G5:8 Bb5:8 D6:8 G6:8 | C6:8 A5:8 F5:8 A5:8 C6:8 F6:8 | Bb5:8 G5:8 Eb5:8 G5:8 Bb5:8 Eb6:8 | A5:8 F#5:8 D5:8 F#5:8 A5:8 D6:8 |
  G6:4 Bb6:8 A6:8 G6:4 | F6:4 A6:8 G6:8 F6:4 | Eb6:4 G6:8 F6:8 Eb6:4 | D6:4 F#6:4 A6:4`
const melD = 'G5:2. | Bb5:4 A5:4 G5:4 | D6:2. | Bb5:2. | C6:2. | Eb6:4 D6:4 C6:4 | A5:2. | F#5:4 A5:4 D6:4'

const waltz = 'kk:4 h:8 h:8 s:4'
const waltzFill = 'kk:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:4'
const dr8 = `c:4 h:8 h:8 s:4 (${waltz})x6 ${waltzFill}`
const gallop = 'kk:4 s:8 s:8 s:8 h:8'
const drC = `c:4 s:8 s:8 s:8 h:8 (${gallop})x6 ${waltzFill}`
const slow = 'kk:4 m:8 m:8 sl:8 m:8'
const drD = `c:4 m:8 m:8 sl:8 m:8 (${slow})x6 ${waltzFill}`

export const proxy_escape: SongDef = {
  id: 'proxy_escape',
  title: 'Proxy Escapes',
  mood: "the climax: Proxy's music-box waltz in minor at a run, fragmenting; unsettling but musical",
  key: 'G minor',
  bpm: 168,
  sig: [3, 4],
  gain: 0.9,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.16 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'broken' }, w: { inst: 'bass' }, n: { gain: 0.75 } },
  chords: { intro: I, loop: `${A} | ${B} | ${C} | ${D} | ${A} | ${C}` },
  intro: {
    p1: `@musicbox ${MEL_I}`,
    p2: '-:2. | -:2.',
    w: 'D3:2. | D2:4 A2:4 D3:4',
    n: `-:2. | ${waltzFill}`,
  },
  loop: {
    p1: `@musicbox ${melA} | @lead12 ${melB} | @lead ${melC} | @brass ${melD} | @lead50 ${melA2} | @lead ${melC}`,
    p2: [
      comp(A, 'waltz', { barTicks: BT, center: 'D5', v: 9, inst: 'arp', mel: melA }),
      comp(B, 'up8', { barTicks: BT, center: 'D4', v: 8, mel: melB }),
      comp(C, 'up8', { barTicks: BT, center: 'D4', v: 9, mel: melC }),
      comp(D, 'up8', { barTicks: BT, center: 'D4', v: 9, inst: 'pluck12', mel: melD }),
      comp(A, 'waltz', { barTicks: BT, center: 'D5', v: 9, inst: 'arp', mel: melA2 }),
      comp(C, 'up8', { barTicks: BT, center: 'D4', v: 9, mel: melC }),
    ].join(' | '),
    w: [
      bassLine(A, 'waltz', { barTicks: BT, center: 'G2' }),
      bassLine(B, 'waltz', { barTicks: BT, center: 'G2' }),
      bassLine(C, 'q', { barTicks: BT, center: 'G2' }),
      bassLine(D, 'waltz', { barTicks: BT, center: 'G2' }),
      bassLine(A, 'waltz', { barTicks: BT, center: 'G2' }),
      bassLine(C, 'q', { barTicks: BT, center: 'G2' }),
    ].join(' | '),
    n: `${dr8} | ${dr8} | ${drC} | ${drD} | ${dr8} | ${drC}`,
  },
}
