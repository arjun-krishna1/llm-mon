import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Frontier Four, room 2: Howard, Fine-tuning. One idea: a plain theme that comes back
// ornamented. The theme is "pretrained" first (A: plain halves and quarters), a contrasting
// phrase is the new task (B), and then the theme returns fine-tuned (A'): every bar keeps the
// plain theme's downbeat note, and small adjustments (turns, passing 16ths, a neighbour note)
// fill the space around it. The second A' moves the same line onto the music box: same
// weights, a new head. C major, 3/4, 104 bpm, a light chamber waltz.
// 1-bar intro, then A (8, plain) B (8, half cadence on G) A' (8, ornamented) A'' (8,
// ornamented on the music box over a held counter-line), G -> C at every phrase end but B.

const BT = 144
const I = 'G'
const A = 'C | F | G | C | Am | F | G | C'
const B = 'Am | Em | F | C | Dm | Am | Dm | G'

/** The plain ("pretrained") theme. */
export const FINETUNE_THEME = 'E5:2 G5:4 | A5:2 F5:4 | D5:2 G5:4 | E5:2. | C6:2 A5:4 | A5:4 F5:4 C5:4 | D5:2 B4:4 | C5:2.'
/** The same theme fine-tuned: identical downbeats, ornaments between them. */
export const FINETUNE_ORNATE = `E5:8. F5:16 E5:8 D5:8 E5:8 G5:8 | A5:8. G5:16 A5:8 C6:8 F5:8 E5:16 F5:16 | D5:8. E5:16 D5:8 C5:16 B4:16 A4:8 B4:8 | E5:4 G5:8 F5:16 E5:16 D5:8 E5:8 |
  C6:8. D6:16 C6:8 B5:8 A5:8 C6:8 | A5:8 G5:16 A5:16 F5:8 G5:16 F5:16 C5:4 | D5:8. E5:16 D5:8 C5:16 B4:16 B4:8 D5:8 | C5:8 E5:8 G5:8 E5:8 C5:4`

const MEL_I = 'D5:4 B4:4 G4:4'
const melB = 'C6:2 B5:4 | B5:2 G5:4 | A5:2 C6:4 | G5:2. | F5:2 A5:4 | E5:2 C5:4 | D5:4 F5:4 A5:4 | B5:2.'
// a held counter-line under the music-box A'': chord tones only, moving by step where it can
const counter = '@harm50 v8 G4:2. | A4:2. | D4:2. | G4:2. | E4:2. | F4:2. | G4:2. | G4:2.'

const tick = '-:4 hs:4 hs:4'
const waltz = 'k:4 hs:4 sl:4'

export const league_finetune: SongDef = {
  id: 'league_finetune',
  title: 'Room of Fine-tuning',
  mood: 'a plain theme, then the same theme with small careful adjustments',
  key: 'C major',
  bpm: 104,
  sig: [3, 4],
  gain: 0.84,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.17 },
  channels: { p1: { inst: 'flute' }, p2: { inst: 'arp' }, w: { inst: 'basssoft' }, n: { gain: 0.7 } },
  chords: { intro: I, loop: `${A} | ${B} | ${A} | ${A}` },
  intro: {
    p1: MEL_I,
    p2: '-:2.',
    w: 'G2:2.',
    n: tick,
  },
  loop: {
    p1: `@flute ${FINETUNE_THEME} | @leadsoft ${melB} | @lead ${FINETUNE_ORNATE} | @musicbox ${FINETUNE_ORNATE}`,
    p2: [
      comp(A, 'waltz', { barTicks: BT, center: 'E4', v: 8, inst: 'arp', mel: FINETUNE_THEME }),
      comp(B, 'waltz', { barTicks: BT, center: 'E4', v: 8, inst: 'arp', mel: melB }),
      comp(A, 'waltz', { barTicks: BT, center: 'E4', v: 8, inst: 'arp', mel: FINETUNE_ORNATE }),
      counter,
    ].join(' | '),
    w: bassLine(`${A} | ${B} | ${A} | ${A}`, 'waltz', { barTicks: BT, center: 'G2', v: 11 }),
    n: `(${tick})x8 | (${waltz})x8 | (${waltz})x8 | (${tick})x8`,
  },
}
