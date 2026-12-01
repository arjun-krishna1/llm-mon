import { bassLine, comp, riff } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { LAB_MOTIF } from './motifs.ts'
import { LEAGUE_MOTIF } from './league_hall.ts'

// The four-phase Proxy finale. Proxy is never evil and never gloats; it pursues its score.
// So every phase is built from its own music-box waltz (PROXY_MOTIF, minor since Act 3) and
// what changes is what the fight does to it. Each phase is a separate id so the battle can
// switch at the phase boundary (`playMusic(id, { fadeMs: 0 })` or a short fade).
//
// battle_proxy_1 (G minor, 172), "the model student": the waltz forced into battle time.
//   PROXY_MOTIF_MINOR with every 3/4 bar squeezed into two beats of triplets (quarter ->
//   triplet quarter, 8th -> triplet 8th), so it still lilts politely inside a 4/4 fight.
//   B: the light goes off, the motif stutters in repeated 16ths with gaps. C: the player's
//   answer, the title motif in Bb major on brass. Half cadence on D at every phrase end but A.
// battle_proxy_2 (A minor, 176), "moving the needle": escalation. The motif's first bar
//   (1 3 2 1 5 3) shrunk to half a bar of 16ths and sequenced up through the chords like a
//   rising score; B holds long brass notes over a galloping bass; C brings the triplet motif
//   back a tone higher over a glitching kit.
// battle_proxy_3 (D minor, 3/4, 66), "staying on": near silence. As Proxy greys out the
//   player's options the music loses its own: the music box alone, slow, the motif back in
//   its waltz time, whole bars of nothing but a held bass note between the fragments.
// battle_proxy_4 (E minor, 184), "the keys": everything the player earned, against the motif:
//   the motif in triplets, the title motif, then the Frontier Four's LEAGUE_MOTIF and the
//   professor's LAB_MOTIF. Every phrase ends on B major (V): it never resolves inside the
//   fight. The resolution to the major is ending_true (E major), cut to only when the true
//   ending is reached; a failed pause cuts to ending_bad instead.

// --- shared drums -----------------------------------------------------------------------
const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 th:16 t:16 tl:16 tl:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 o:8 (${beat})x6 ${fill}`
const glitch = 'kk:8 m:16 m:16 s:8 -:8 kk:16 kk:16 m:8 s:8 m:16 m:16'
const drGlitch = `c:8 m:16 m:16 s:8 -:8 kk:16 kk:16 m:8 s:8 m:16 m:16 (${glitch})x6 ${fill}`
const march = 'kk:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16'
const drMarch = `c:8 s:16 s:16 s:8 h:8 kk:8 h:8 s:8 s:16 s:16 (${march})x6 ${fill}`
const gallop = 'kk:16 kk:16 h:8 s:8 h:8 kk:8 kk:16 kk:16 s:8 m:8'
const drGallop = `(${gallop})x7 ${fill}`
const stingN = 'c:8 -:8 kk:8 -:8 kk:8 s:8 kk:4 | kk:8 -:8 kk:8 -:8 kk:8 s:8 kk:4 | kk:8 s:8 kk:8 s:8 kk:8 s:8 kk:8 s:8 | s:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 tl:16 tl:16 s:16 s:16 s:16 s:16'

/**
 * PROXY_MOTIF_MINOR in battle time: each 3/4 bar squeezed into two beats of triplets.
 * G minor: G Bb A G D Bb | C Eb D C A.
 */
export const PROXY_MOTIF_TRIPLET = 'G5:6 Bb5:12 A5:12 G5:6 D6:3 Bb5:6 | C6:6 Eb6:12 D6:12 C6:6 A5:2'

// =========================================================================================
// Phase 1
// =========================================================================================

const I1 = 'Gm | Gm | D | D'
const A1 = 'Gm | Cm D | Gm | Cm:4 D:4 Gm:2 | Eb | Cm | Bb Cm | D'
const B1 = 'Gm | Gm | Eb | Eb | Cm | Cm | D | D'
const C1 = 'Bb | Eb Gm | Cm | D | Bb | Eb Gm | Cm | D'

const MEL_I1 = `D6:8 C6:8 Bb5:8 A5:8 G5:8 F#5:8 G5:4 | D5:2. -:4 | F#5:8 A5:8 D6:8 F#6:8 A6:4 -:4 | D6:8 -:8 D6:8 -:8 D6:16 D6:16 D6:16 D6:16 A5:4`
const melA1 = `${PROXY_MOTIF_TRIPLET} | G6:6 Bb6:12 A6:12 G6:6 D6:3 Bb5:6 | C6:6 D6:12 C6:12 A5:6 G5:2 |
  Eb6:6 G6:12 F6:12 Eb6:6 Bb6:3 G6:6 | C6:6 Eb6:12 D6:12 C6:6 G6:3 Eb6:6 | Bb5:6 D6:12 C6:12 Bb5:6 C6:6 Eb6:12 D6:12 C6:6 | D6:3 F#6:6 A6:3 F#6:6`
// the interface tamper: the motif stutters
const melB1 = `G5:16 G5:16 G5:16 -:16 Bb5:8 A5:8 G5:4 -:4 | D6:16 D6:16 D6:16 -:16 Bb5:4 G5:4 -:4 |
  Eb6:16 Eb6:16 Eb6:16 -:16 G6:8 F6:8 Eb6:4 -:4 | Bb6:16 Bb6:16 Bb6:16 -:16 G6:4 Eb6:4 -:4 |
  C6:16 C6:16 C6:16 -:16 Eb6:8 D6:8 C6:4 -:4 | G6:16 G6:16 G6:16 -:16 Eb6:4 C6:4 -:4 |
  A5:8 D6:8 F#6:8 A6:8 F#6:8 D6:8 A5:8 F#5:8 | D6:2 -:2`
// the player's answer: TITLE_MOTIF in Bb (the relative major), brass
const melC1 = `Bb5:8. F5:16 Bb5:8 C6:8 D6:4. C6:8 | Bb5:8 G5:8 Eb6:4 D6:8 C6:8 Bb5:8 D6:8 | Eb6:4. D6:8 C6:4 G5:4 | F#5:4 A5:4 D6:2 |
  Bb5:8. F5:16 Bb5:8 C6:8 D6:4. C6:8 | Bb5:8 G5:8 G6:4 D6:8 Bb5:8 G5:8 Bb5:8 | C6:4 Eb6:4 G6:4 Eb6:4 | F#6:2 D6:2`

export const battle_proxy_1: SongDef = {
  id: 'battle_proxy_1',
  title: 'Proxy, Phase 1',
  mood: "the final battle begins: Proxy's waltz forced into battle time; the interface stutters",
  key: 'G minor',
  bpm: 172,
  gain: 0.8,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.16 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I1, loop: `${A1} | ${B1} | ${C1} | ${A1}` },
  intro: {
    p1: `@musicbox ${MEL_I1}`,
    p2: comp(I1, 'pulse8', { center: 'D4', v: 8, inst: 'arpfast', mel: MEL_I1 }),
    w: 'G2:8 -:8 G2:8 -:8 G2:8 D3:8 G3:4 | G2:8 -:8 G2:8 -:8 G2:8 D3:8 G3:4 | D2:8 D2:8 D2:8 D2:8 D2:8 D2:8 A2:8 D3:8 | D2:8 D2:8 D2:8 D2:8 D3:4 -:4',
    n: stingN,
  },
  loop: {
    p1: `@musicbox ${melA1} | @lead12 ${melB1} | @brass ${melC1} | @lead ${melA1}`,
    p2: [
      comp(A1, 'pulse8', { center: 'D4', v: 8, inst: 'arpfast', mel: melA1 }),
      comp(B1, 'stab', { center: 'D4', v: 9, inst: 'arp', mel: melB1 }),
      comp(C1, 'guide', { center: 'F4', v: 10, inst: 'harm50', mel: melC1 }),
      comp(A1, 'up16', { center: 'D4', v: 8, inst: 'broken', mel: melA1 }),
    ].join(' | '),
    w: [
      bassLine(A1, 'oct8', { center: 'A2' }),
      bassLine(B1, 'drive16', { center: 'A2' }),
      riff(C1, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'G2' }),
      bassLine(A1, 'oct8', { center: 'A2' }),
    ].join(' | '),
    n: `${dr8} | ${drGlitch} | ${drMarch} | ${dr8}`,
  },
}

// =========================================================================================
// Phase 2
// =========================================================================================

const I2 = 'E | E'
const A2 = 'Am Dm | E | F G | Am | Dm E | Am F | Dm E | E'
const B2 = 'F | G | Am | Am | F | G | E | E'
const C2 = 'Am | Dm E | Am | Dm E | F | Dm | Am E | E'

/** The motif's first bar (1 3 2 1 5 3) shrunk to half a bar of 16ths. */
const cell = (r: string, t: string, s: string, f: string) => `${r}:16 ${t}:16 ${s}:16 ${r}:16 ${f}:8 ${t}:8`
const MEL_I2 = `E5:8 G#5:8 B5:8 E6:8 G#5:8 B5:8 E6:8 G#6:8 | B6:4 G#6:4 E6:4 B5:4`
const melA2 = [
  `${cell('A5', 'C6', 'B5', 'E6')} ${cell('D6', 'F6', 'E6', 'A6')}`,
  'E6:4. B5:8 G#5:4 E5:4',
  `${cell('F5', 'A5', 'G5', 'C6')} ${cell('G5', 'B5', 'A5', 'D6')}`,
  'A5:4. E5:8 C6:4 A5:4',
  `${cell('D6', 'F6', 'E6', 'A6')} ${cell('E6', 'G#6', 'F#6', 'B6')}`,
  'A6:4 E6:4 F6:4 C6:4',
  'D6:8 F6:8 A6:8 F6:8 E6:8 G#6:8 B6:8 G#6:8',
  'E6:2 B5:4 G#5:4',
].join(' | ')
const melB2 = 'C6:2 A5:2 | B5:2 D6:2 | E6:2 C6:2 | A5:1 | F6:2 C6:2 | D6:2 B5:2 | G#5:2 B5:2 | E6:1'
const melC2 = `${transpose(PROXY_MOTIF_TRIPLET, 2)} | A5:6 C6:12 B5:12 A5:6 E6:3 C6:6 | D6:6 F6:12 E6:12 D6:6 B5:2 |
  F6:6 A6:12 G6:12 F6:6 C6:3 A5:6 | F6:6 D6:12 E6:12 F6:6 A6:3 F6:6 | E6:6 C6:12 D6:12 E6:6 B5:6 G#5:12 A5:12 B5:6 | E6:1`

export const battle_proxy_2: SongDef = {
  id: 'battle_proxy_2',
  title: 'Proxy, Phase 2',
  mood: "escalation: the motif's first bar shrunk to 16ths and climbing the chords like a score",
  key: 'A minor',
  bpm: 176,
  gain: 0.77,
  echo: { beats: 0.5, feedback: 0.14, wet: 0.15 },
  channels: { p1: { inst: 'lead12' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I2, loop: `${A2} | ${B2} | ${C2} | ${A2}` },
  intro: {
    p1: `@lead12 ${MEL_I2}`,
    p2: '-:1 | -:1',
    w: 'E2:8 E2:8 E3:8 E2:8 B2:8 E2:8 E3:8 B2:8 | E2:8 E2:8 E3:8 E2:8 B2:8 E2:8 E3:8 B2:8',
    n: `${'kk:8 s:16 s:16 '.repeat(4).trim()} | s:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 tl:16 tl:16 s:16 s:16 s:16 s:16`,
  },
  loop: {
    p1: `@lead12 ${melA2} | @brass ${melB2} | @musicbox ${melC2} | @lead ${melA2}`,
    p2: [
      comp(A2, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: melA2 }),
      comp(B2, 'up16', { center: 'E4', v: 9, inst: 'broken', mel: melB2 }),
      comp(C2, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: melC2 }),
      comp(A2, 'up16', { center: 'E4', v: 8, inst: 'broken', mel: melA2 }),
    ].join(' | '),
    w: [
      bassLine(A2, 'oct8', { center: 'A2' }),
      bassLine(B2, 'drive16', { center: 'A2' }),
      bassLine(C2, 'oct8', { center: 'A2' }),
      bassLine(A2, 'drive16', { center: 'A2' }),
    ].join(' | '),
    n: `${dr8} | ${drGallop} | ${drGlitch} | ${drGallop}`,
  },
}

// =========================================================================================
// Phase 3
// =========================================================================================

const BT = 144
const A3 = 'Dm | Dm | Gm | A | Dm | Dm | Dm | A'
const B3 = 'Gm | Gm | Dm | Dm | Bb | Gm | A | A'
/** PROXY_MOTIF_MINOR a fourth lower (D minor), in its own waltz time (written out). */
export const PROXY_MOTIF_D = 'D5:4 F5:8 E5:8 D5:4 | A5:2 F5:4 | G5:4 Bb5:8 A5:8 G5:4 | E5:2.'
const melA3 = `${PROXY_MOTIF_D} | -:2. | -:2. | D5:4 F5:8 E5:8 D5:4 | -:2.`
const melB3 = 'G4:4 Bb4:8 A4:8 G4:4 | -:2. | D5:4 F5:8 E5:8 D5:4 | -:2. | F5:2. | D5:2. | C#5:2. | -:2.'

export const battle_proxy_3: SongDef = {
  id: 'battle_proxy_3',
  title: 'Proxy, Phase 3',
  mood: 'near silence: the Probe shows the true state; the music box alone, slow, in pieces',
  key: 'D minor',
  bpm: 66,
  sig: [3, 4],
  gain: 1.08,
  echo: { beats: 1, feedback: 0.14, wet: 0.16 },
  channels: { p1: { inst: 'musicbox' }, p2: { inst: 'tine' }, w: { inst: 'basssoft', gain: 0.8 }, n: { gain: 0.6 } },
  chords: { loop: `${A3} | ${B3}` },
  loop: {
    p1: `@musicbox ${melA3} | ${melB3}`,
    p2: `v6 -:2. | -:2. | -:2. | -:4 A4:4 C#5:4 | -:2. | F4:2. | -:2. | -:4 A4:4 C#5:4 | -:2. | D4:2. | -:2. | A4:2. | -:2. | -:2. | -:2. | -:4 A4:4 E4:4`,
    w: bassLine(`${A3} | ${B3}`, 'hold', { barTicks: BT, center: 'A2', v: 9 }),
    n: '(gl:4 -:2)x4 (-:2.)x4 (gl:4 -:2)x4 (-:2.)x3 -:4 -:4 k:4',
  },
}

// =========================================================================================
// Phase 4
// =========================================================================================

const I4 = 'B | B'
const A4 = 'Em | Am B | Em | Am:4 B:4 Em:2 | C | Am | G Am | B'
const B4 = 'G | C Em | Am | D | G | C Em | Am | B'
const C4 = 'G | D | Am | D | C | G | Am | B'

const MEL_I4 = 'B5:8 -:8 B5:8 -:8 D#6:8 -:8 F#6:4 | B6:8 F#6:8 D#6:8 B5:8 F#5:4 -:4'
/** PROXY_MOTIF_TRIPLET in E minor. */
const MOTIF_E = transpose(PROXY_MOTIF_TRIPLET, -3)
const melA4 = `${MOTIF_E} | E6:6 G6:12 F#6:12 E6:6 B6:3 G6:6 | A6:6 B6:12 A6:12 F#6:6 E6:2 |
  C6:6 E6:12 D6:12 C6:6 G6:3 E6:6 | A5:6 C6:12 B5:12 A5:6 E6:3 C6:6 | G5:6 B5:12 A5:12 G5:6 A5:6 C6:12 B5:12 A5:6 | B5:3 D#6:6 F#6:3 D#6:6`
// TITLE_MOTIF in G (the relative major): the player's theme, at full stretch
const melB4 = `G5:8. D5:16 G5:8 A5:8 B5:4. A5:8 | G5:8 E5:8 C6:4 B5:8 A5:8 G5:8 B5:8 | A5:4. C6:8 E6:4 C6:4 | D6:4. C6:8 A5:4 F#5:4 |
  G5:8. D5:16 G5:8 A5:8 B5:4. A5:8 | G5:8 E5:8 E6:4 B5:8 G5:8 E5:8 G5:8 | A5:4 C6:4 E6:4 C6:4 | B5:2 D#6:2`
// the tools the player earned: LEAGUE_MOTIF in G, then the professor's LAB_MOTIF in A dorian
const melC4 = `${transpose(LEAGUE_MOTIF, -1)} | ${transpose(LAB_MOTIF, 7)} |
  G5:4. C6:8 E6:4 C6:4 | B5:4. D6:8 G6:2 | A6:4 E6:4 C6:4 A5:4 | B5:2 D#6:4 F#6:4`

export const battle_proxy_4: SongDef = {
  id: 'battle_proxy_4',
  title: 'Proxy, Phase 4',
  mood: "everything the player earned against the motif; it never resolves inside the fight",
  key: 'E minor',
  bpm: 184,
  gain: 0.77,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.16 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { intro: I4, loop: `${A4} | ${B4} | ${C4} | ${A4}` },
  intro: {
    p1: `@brass ${MEL_I4}`,
    p2: comp(I4, 'pulse8', { center: 'D#4', v: 8, inst: 'arpfast', mel: MEL_I4 }),
    w: 'B2:8 B2:8 B2:8 B2:8 B2:8 B2:8 F#2:8 B2:8 | B2:8 B2:8 B2:8 B2:8 B3:4 -:4',
    n: 'c:8 -:8 kk:8 -:8 kk:8 s:8 kk:4 | s:16 s:16 s:16 s:16 t:16 t:16 th:16 th:16 tl:16 tl:16 tl:16 tl:16 s:16 s:16 s:16 s:16',
  },
  loop: {
    p1: `@musicbox ${melA4} | @brass ${melB4} | @lead ${melC4} | @lead12 ${melA4}`,
    p2: [
      comp(A4, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: melA4 }),
      comp(B4, 'up16', { center: 'E4', v: 9, inst: 'broken', mel: melB4 }),
      comp(C4, 'alberti8', { center: 'E4', v: 9, inst: 'brokensoft', mel: melC4 }),
      comp(A4, 'up16', { center: 'E4', v: 8, inst: 'broken', mel: melA4 }),
    ].join(' | '),
    w: [
      bassLine(A4, 'drive16', { center: 'A2' }),
      riff(B4, 'R:8 R:8 O:8 R:8 F:8 R:8 O:8 F:8', { center: 'E2' }),
      bassLine(C4, 'oct8', { center: 'F2' }),
      bassLine(A4, 'drive16', { center: 'A2' }),
    ].join(' | '),
    n: `${drMarch} | ${dr8} | ${drGallop} | ${drGlitch}`,
  },
}
