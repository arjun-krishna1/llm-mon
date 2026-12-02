import { bassLine } from '../compose.ts'
import type { SongDef } from '../song.ts'
import { imitate } from './motifs.ts'

// The Perceptron Mk I (1958), the first and oldest of the Three Ancestors, in its alcove
// under Victory Road. LeNet's and AlexNet's ancestor, so the same family (a slow minor-mode
// processional for a legendary), but older and plainer: one mechanical voice over relay
// clicks, which then grows a second voice. A dorian (the old modal sound; D major is the
// colour chord), 80 bpm.
// MARK_I_MOTIF is LENET_MOTIF before it learned rhythm: the same five notes (5 1 2 3 1) in
// LeNet's order, a semitone up, in plain equal quarter notes, like a machine stepping.
// 2-bar intro (the relays wake: clicks, then the on/off blink), then
// A (8): the single voice alone, a staccato square over the relays and a root/5th bass.
// A' (8): the same tune, and a second voice: the "hidden layer added later" copies it one
// beat behind, an octave down (only the copies that land on a chord tone; see imitate()).
// Em -> Am at both phrase ends; the loop seam goes back to one voice.

const I = 'Am | Am'
export const MARK_I_CHART = 'Am | Am | D | Em | Am | G | D Em | Am'
const A = MARK_I_CHART

/** The Mark I motif: LeNet's 5 1 2 3 1, in equal steps. */
export const MARK_I_MOTIF = 'E5:4 A5:4 B5:4 C6:4 | A5:2. -:4'

export const MARK_I_MEL = `${MARK_I_MOTIF} | F#5:4 A5:4 D6:4 A5:4 | G5:4 B5:4 E5:2 |
  E5:4 A5:4 B5:4 C6:4 | D6:4 B5:4 G5:2 | F#5:4 A5:4 G5:4 B5:4 | A5:2. -:4`
/** The second voice: the tune one beat later, an octave down. */
export const MARK_I_SECOND = imitate(MARK_I_MEL, A, { delay: 48, semis: -12, withinBar: true })

const MEL_I = '-:1 | E5:8 -:8 A5:8 -:8 E5:8 -:8 A5:8 -:8'

// relays: a dry rim on the beat, metal ticks between, a glass contact light
const relay = 'ka:8 m:16 m:16 gl:8 m:8 ka:8 m:16 m:16 gl:8 m:8'
const relayK = 'k:8 m:16 m:16 gl:8 m:8 ka:8 m:16 m:16 gl:8 m:8'
const fill = 'ka:8 m:16 m:16 gl:8 m:8 ka:16 ka:16 m:16 m:16 tl:8 gl:8'

export const legend_mark_i: SongDef = {
  id: 'legend_mark_i',
  title: 'The Mark I',
  mood: 'a legendary encounter: the oldest ancestor, one mechanical voice that grows a second',
  key: 'A dorian',
  bpm: 80,
  gain: 1.0,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.15 },
  channels: { p1: { inst: 'stac' }, p2: { inst: 'harm', gain: 1.3 }, w: { inst: 'basslong' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${A} | ${A}` },
  intro: {
    p1: `@stac ${MEL_I}`,
    p2: '-:1 | -:1',
    w: '-:1 | A2:1',
    n: `m:16 -:16 m:16 -:16 m:8 -:8 m:16 m:16 m:16 -:16 gl:8 -:8 | ${fill}`,
  },
  loop: {
    p1: `@stac v13 ${MARK_I_MEL} | @lead v12 ${MARK_I_MEL}`,
    p2: `-:1 | -:1 | -:1 | -:1 | -:1 | -:1 | -:1 | -:1 | v11 ${MARK_I_SECOND}`,
    w: `${bassLine(A, 'rf2', { center: 'A2' })} | ${bassLine(A, 'rf', { center: 'A2' })}`,
    n: `(${relay})x7 ${fill} | (${relayK})x7 ${fill}`,
  },
}
