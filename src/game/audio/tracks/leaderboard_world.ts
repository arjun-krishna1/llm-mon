import { bassLine, comp } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'

// The Leaderboard World (the finale's dungeon, inside the score). Unsettling but musical:
// Proxy's music box in a mechanical, quantised setting. C minor, 100 bpm, 4/4.
// The waltz has been forced onto a grid: PROXY_MOTIF_MINOR (proxy_escape.ts) a fourth lower,
// every note cut into equal 8th steps (long notes become repeated ticks, sample-and-hold),
// so its 12 beats of 3/4 now run over three bars of 4/4 and the phrase lands across the
// bar lines. Nothing clashes; it is the regularity that is wrong. Under it, tine 16ths tick
// like a counter, a bass in straight 8ths, a drum machine that never varies.
// 1-bar intro (the counter alone), then A (8: the quantised motif, then again an octave up,
// half cadence on G) B (8: the motif's first two bars squeezed into one, on every chord,
// half cadence on G) A' (8: the quantised motif on the square lead).

const I = 'G'
const A = 'Cm | Cm Fm | G7 | Cm | Cm Fm | G7 | Ab Fm | G'
const B = 'Ab | Eb | Fm | G | Ab | Eb | Fm | G'

/**
 * PROXY_MOTIF_MINOR in C minor, quantised: each note held for its length in 8th steps
 * (C C | Eb | D | C C | G G G G | Eb Eb | F F | Ab | G | F F | D D D D D D).
 */
export const PROXY_QUANTISED = 'C5:8 C5:8 Eb5:8 D5:8 C5:8 C5:8 G5:8 G5:8 | G5:8 G5:8 Eb5:8 Eb5:8 F5:8 F5:8 Ab5:8 G5:8 | F5:8 F5:8 D5:8 D5:8 D5:8 D5:8 D5:8 D5:8'

const cad = 'C6:8 C6:8 Ab5:8 Ab5:8 F5:8 F5:8 Ab5:8 Ab5:8 | G5:8 G5:8 G5:8 G5:8 B5:8 B5:8 D6:8 D6:8'
const melA = `${PROXY_QUANTISED} | ${transpose(PROXY_QUANTISED, 12)} | ${cad}`
// the motif's first two bars (1 3 2 1 | 5 3) compressed into one bar on each chord
const melB = `Ab5:8 C6:8 Bb5:8 Ab5:8 Eb6:4 C6:4 | G5:8 Bb5:8 Ab5:8 G5:8 Eb6:4 Bb5:4 | F5:8 Ab5:8 G5:8 F5:8 C6:4 Ab5:4 | D6:2 B5:2 |
  Ab5:8 C6:8 Bb5:8 Ab5:8 Eb6:4 Ab6:4 | Eb6:8 G6:8 F6:8 Eb6:8 Bb5:4 G5:4 | Ab5:8 C6:8 Bb5:8 Ab5:8 F5:4 C5:4 | B4:8 D5:8 G5:8 B5:8 D6:4 -:4`

const grid = 'k:16 h:16 h:16 h:16 m:16 h:16 h:16 h:16 k:16 h:16 h:16 h:16 m:16 h:16 h:16 h:16'
const gridEnd = 'k:16 h:16 h:16 h:16 m:16 h:16 h:16 h:16 k:16 m:16 m:16 m:16 m:16 m:16 m:16 m:16'
const dr8 = `(${grid})x7 ${gridEnd}`

export const leaderboard_world: SongDef = {
  id: 'leaderboard_world',
  title: 'The Leaderboard',
  mood: "Proxy's music box quantised onto a grid: unsettling by its regularity, never by clashes",
  key: 'C minor',
  bpm: 100,
  gain: 0.95,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.15 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'tine' }, w: { inst: 'bassstac' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A}` },
  intro: {
    p1: '-:1',
    p2: comp(I, 'up16', { center: 'D4', v: 7, inst: 'tine' }),
    w: 'G2:8 G2:8 G2:8 G2:8 G2:8 G2:8 G2:8 G2:8',
    n: gridEnd,
  },
  loop: {
    p1: `@musicbox ${melA} | @pluck ${melB} | @lead50 ${melA}`,
    p2: [
      comp(A, 'up16', { center: 'D4', v: 7, inst: 'tine', mel: melA }),
      comp(B, 'up16', { center: 'D4', v: 7, inst: 'tine', mel: melB }),
      comp(A, 'pulse8', { center: 'D4', v: 7, inst: 'arpfast', mel: melA }),
    ].join(' | '),
    w: bassLine(`${A} | ${B} | ${A}`, 'drive8', { center: 'A2' }),
    n: `${dr8} | ${dr8} | ${dr8}`,
  },
}
