import { bassLine, comp, riff } from '../compose.ts'
import { transpose } from '../pattern.ts'
import type { SongDef } from '../song.ts'
import { augment, imitate } from './motifs.ts'
import { TURING_MOTIF } from './turing_study.ts'

// Turing's battle, the hardest optional fight in the game: dignified and intricate, a fugue
// at battle speed. D minor (A major only where it leads home; it always carries C#), 156 bpm.
// The subject is TURING_MOTIF from his study, moved to the relative minor (5 1 2 3 5 | 4 3 1:
// A D E F A | G F E D), so the study's question becomes the argument of the fight.
// 4-bar intro: the subject alone, as a fugue begins, then a timpani roll on A.
// A (8), the exposition: subject in the lead on D minor with a countersubject in 8ths below;
// the answer in the second voice on F (the study's own key), the lead taking the
// countersubject above it; a third entry on G minor; a cadential flourish on A.
// B (8), an episode: 16th arpeggio sequences down the circle (Dm Bb Gm A), then the
// subject's head on D and on Bb; A -> Dm.
// C (8), stretto: the same three entries, each now chased one beat behind by the second
// voice an octave down (the copies that land on chord tones).
// A' (8): the subject in augmentation (twice as slow) on brass over 16th broken chords,
// then a closing line; A -> Dm, and Dm at the seam.

const I = 'Dm | Gm | A | A'
const EXPO = 'Dm | Gm | F | Bb | Gm | C | A | A'
const EPI = 'Dm | Bb | Gm | A | Dm | Bb | Gm A | Dm'
const AUG = 'Dm | Dm | Gm | Gm | Bb | Gm | A | Dm'

/** The fugue subject: TURING_MOTIF moved down a diatonic third, into D minor (same rhythm). */
export const TURING_SUBJECT = 'A4:4 D5:8. E5:16 F5:4 A5:4 | G5:4. F5:16 E5:16 D5:2'
/** The answer on F is the study's motif itself. */
const ON_F = TURING_MOTIF
const ON_G = transpose(TURING_SUBJECT, 5)
const FLOURISH = 'E5:8 A5:8 C#6:8 E6:8 C#6:8 A5:8 E5:8 C#5:8 | A4:2. -:4'

/** The exposition: lead voice. */
export const TURING_EXPO_LEAD = `${TURING_SUBJECT} |
  F5:8 A5:8 C6:8 A5:8 F5:8 C6:8 A5:8 F5:8 | D5:8 F5:8 Bb5:8 F5:8 D5:8 F5:8 Bb5:8 F5:8 |
  ${ON_G} | ${FLOURISH}`
/** The exposition: second voice (countersubject, then the answer on F, then countersubject). */
export const TURING_EXPO_SECOND = `D4:8 F4:8 A4:8 F4:8 D4:8 A4:8 F4:8 A4:8 | Bb4:8 G4:8 D4:8 G4:8 Bb4:8 G4:8 D4:8 G4:8 |
  ${transpose(ON_F, -12)} |
  G4:8 Bb4:8 D5:8 Bb4:8 G4:8 D5:8 Bb4:8 D5:8 | C5:8 G4:8 E4:8 G4:8 C5:8 G4:8 C5:8 G4:8 | -:1 | -:1`
const EXPO_TAIL = 'Dm | Gm | F | Bb | Gm | C | A | A'.split('|').slice(6).join('|')

const melEpi = `D5:16 F5:16 A5:16 D6:16 A5:16 F5:16 D5:16 F5:16 A5:16 D6:16 F6:16 D6:16 A5:4 |
  D5:16 F5:16 Bb5:16 D6:16 Bb5:16 F5:16 D5:16 F5:16 Bb5:16 D6:16 F6:16 D6:16 Bb5:4 |
  D5:16 G5:16 Bb5:16 D6:16 Bb5:16 G5:16 D5:16 G5:16 Bb5:16 D6:16 G6:16 D6:16 Bb5:4 |
  C#5:16 E5:16 A5:16 C#6:16 A5:16 E5:16 C#5:16 E5:16 A5:16 C#6:16 E6:16 C#6:16 A5:4 |
  A4:4 D5:8. E5:16 F5:4 A5:4 | F5:4 Bb5:8. C6:16 D6:4 F6:4 | G5:4 Bb5:4 A5:4 C#6:4 | D6:2. -:4`

/** Stretto: the three entries again, the second voice one beat behind. */
export const TURING_STRETTO_LEAD = `${TURING_SUBJECT} | ${ON_F} | ${ON_G} | ${FLOURISH}`
export const TURING_STRETTO_SECOND = imitate(TURING_STRETTO_LEAD.split('|').slice(0, 6).join('|'), EXPO.split('|').slice(0, 6).join('|'), { delay: 48, semis: -12 })

/** The subject in augmentation, then the closing line. */
export const TURING_AUGMENTED = augment(TURING_SUBJECT, 2)
const melAug = `${TURING_AUGMENTED} | F5:4 Bb5:4 D6:4 F6:4 | G6:4. F6:8 D6:4 Bb5:4 | A5:4 C#6:4 E6:4 C#6:4 | D6:2. -:4`

const MEL_I = `${TURING_SUBJECT} | C#5:4 E5:4 A5:4 C#6:4 | E6:2. -:4`

// battle kit: kick, snare on 2 and 4, 8th hats; timpani (toms) at phrase ends
const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8'
const fill = 'kk:8 h:8 s:8 kk:8 tl:16 tl:16 t:16 t:16 th:16 th:16 s:16 s:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8 (${beat})x6 ${fill}`
const run = 'kk:8 h:16 h:16 s:8 h:8 kk:8 h:16 h:16 s:8 o:8'
const drEpi = `c:8 h:16 h:16 s:8 h:8 kk:8 h:16 h:16 s:8 o:8 (${run})x6 ${fill}`
const roll = 'tl:16 tl:16 tl:16 tl:16 tl:16 tl:16 tl:16 tl:16'

const subjBass = (chart: string) => riff(chart, 'R:8 O:8 R:8 F:8', { center: 'A2' })

export const battle_turing: SongDef = {
  id: 'battle_turing',
  title: 'The Imitation Game',
  mood: 'the hardest optional fight: dignified, intricate, a fugue at battle speed',
  key: 'D minor',
  bpm: 156,
  gain: 0.87,
  echo: { beats: 0.5, feedback: 0.12, wet: 0.14 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'harm' }, w: { inst: 'bass' }, n: { gain: 0.8 } },
  chords: { intro: I, loop: `${EXPO} | ${EPI} | ${EXPO} | ${AUG}` },
  intro: {
    p1: `@lead ${MEL_I}`,
    p2: `-:1 | -:1 | ${comp('A | A', 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: 'C#5:4 E5:4 A5:4 C#6:4 | E6:2. -:4' })}`,
    w: `D2:1 | G2:1 | ${bassLine('A | A', 'oct8', { center: 'A2' })}`,
    n: `-:1 | -:1 | ${roll} ${roll} | ${fill}`,
  },
  loop: {
    p1: `@lead ${TURING_EXPO_LEAD} | @lead12 ${melEpi} | @lead ${TURING_STRETTO_LEAD} | @brass ${melAug}`,
    p2: `@harm v12 ${TURING_EXPO_SECOND.split('|').slice(0, 6).join('|')} | ${comp(EXPO_TAIL, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: FLOURISH })} |
      ${comp(EPI, 'up8', { center: 'E4', v: 9, inst: 'harm', mel: melEpi })} |
      @harm v12 ${TURING_STRETTO_SECOND} | ${comp(EXPO_TAIL, 'pulse8', { center: 'E4', v: 8, inst: 'arpfast', mel: FLOURISH })} |
      ${comp(AUG, 'up16', { center: 'D4', v: 9, inst: 'broken', mel: melAug })}`,
    w: `${subjBass(EXPO)} | ${bassLine(EPI, 'oct8', { center: 'A2' })} | ${subjBass(EXPO)} | ${bassLine(AUG, 'rf', { center: 'A2' })}`,
    n: `${dr8} | ${drEpi} | ${dr8} | ${dr8}`,
  },
}
