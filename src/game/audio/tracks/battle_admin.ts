import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

// Team Overfit admin battle (Act 3 on; any admin may use it). The grunts' battle_overfit is
// C major, drilled and then off-script; an admin is the drilled version that never breaks:
// C minor, 164 bpm, the same rehearsed 16th run (four up, a breath, three more) but in minor
// and heavier. B is the taunt (syncopated, tied over the beat), C the grind (long notes over
// a running bass). G always carries B natural.
// 2-bar sting (unison stabs Ab -> G), then A (8, the run, G -> Cm) B (8, half cadence on G)
// C (8, half cadence on G) A' (8, thin lead over 16ths, G -> Cm).

const I = 'Ab | G'
const A = 'Cm | Ab | Bb | G | Cm | Ab | Fm G | Cm'
const B = 'Fm | Cm | Ab | Eb | Fm | Cm | Ab | G'
const C = 'Ab | Bb | G | Cm | Ab | Bb | G | G'

const run = (a: string, b: string, c: string, d: string, e: string) => `${a}:16 ${b}:16 ${c}:16 ${d}:16 -:16 ${c}:16 ${d}:16 ${e}:16`
const MEL_I = 'Ab5:8 -:8 Ab5:8 -:8 Eb5:8 -:8 C5:4 | B4:8 -:8 D5:8 -:8 G5:4 B5:4'
const melA = `${run('C5', 'Eb5', 'G5', 'C6', 'Eb6')} -:8 C6:8 G5:8 Eb5:8 | ${run('C5', 'Eb5', 'Ab5', 'C6', 'Eb6')} -:8 C6:8 Ab5:8 Eb5:8 |
  ${run('D5', 'F5', 'Bb5', 'D6', 'F6')} -:8 D6:8 Bb5:8 F5:8 | D6:8. C6:16 B5:8 G5:8 D5:8 G5:8 B5:8 D6:8 |
  Eb6:8. D6:16 C6:8 G5:8 Eb5:8 G5:8 C6:8 Eb6:8 | C6:8. Bb5:16 Ab5:8 Eb5:8 C5:8 Eb5:8 Ab5:8 C6:8 |
  C6:8 Ab5:8 F5:8 Ab5:8 B5:8 G5:8 D5:8 G5:8 | C6:8 -:8 C6:8 -:8 C6:4 -:4`
const melB = `F5:8 Ab5:8 C6:8 F6:8 ~:4 C6:4 | Eb6:8 C6:8 G5:8 Eb5:8 ~:4 G5:4 | Ab5:8 C6:8 Eb6:8 Ab6:8 ~:4 Eb6:4 | G6:4. F6:8 Eb6:4 Bb5:4 |
  C6:4. Ab5:8 F5:4 Ab5:4 | G5:4. C6:8 Eb6:4 G6:4 | Ab6:4. Eb6:8 C6:4 Ab5:4 | B5:4 D6:4 G6:2`
const melC = `C6:2 Eb6:2 | D6:2 F6:2 | D6:4. B5:8 G5:2 | C6:2. G5:4 |
  Eb6:2 Ab6:2 | F6:2 D6:2 | B5:4 D6:4 G6:2 | D6:8 B5:8 G5:8 D5:8 G5:8 B5:8 D6:8 G6:8`

const beat = 'kk:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8'
const fill = 'kk:8 h:8 s:8 kk:8 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16'
const dr8 = `c:8 h:8 s:8 h:8 kk:8 kk:8 s:8 h:8 (${beat})x6 ${fill}`
const taunt = 'kk:16 kk:16 h:8 s:8 h:8 kk:8 kk:16 kk:16 s:8 o:8'
const drB = `c:8 kk:16 kk:16 s:8 h:8 kk:8 kk:16 kk:16 s:8 o:8 (${taunt})x6 ${fill}`

export const battle_admin: SongDef = {
  id: 'battle_admin',
  title: 'Admin Battle!',
  mood: 'a Team Overfit admin: the drilled run in minor, heavier, and it never breaks',
  key: 'C minor',
  bpm: 164,
  gain: 0.9,
  echo: { beats: 0.5, feedback: 0.15, wet: 0.15 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'arpfast' }, w: { inst: 'bass' } },
  chords: { intro: I, loop: `${A} | ${B} | ${C} | ${A}` },
  intro: {
    p1: `@brass ${MEL_I}`,
    p2: comp(I, 'stab', { center: 'E4', v: 9, inst: 'arp', mel: MEL_I }),
    w: 'Ab2:8 -:8 Ab2:8 -:8 Ab2:8 -:8 Ab2:4 | G2:8 -:8 G2:8 -:8 G2:8 G2:8 G3:8 G2:8',
    n: 'c:8 -:8 kk:8 -:8 kk:8 -:8 kk:4 | kk:8 -:8 kk:8 -:8 s:16 s:16 s:16 s:16 c:4',
  },
  loop: {
    p1: `@lead ${melA} | @brass ${melB} | ${melC} | @lead12 ${melA}`,
    p2: `${comp(A, 'pulse8', { center: 'E4', v: 9, inst: 'arpfast', mel: melA })} | ${comp(B, 'stab', { center: 'E4', v: 9, inst: 'arp', mel: melB })} | ${comp(C, 'up16', { center: 'E4', v: 9, inst: 'broken', mel: melC })} | ${comp(A, 'up16', { center: 'E4', v: 9, inst: 'broken', mel: melA })}`,
    w: `${bassLine(A, 'oct8', { center: 'A2' })} | ${bassLine(B, 'drive16', { center: 'A2' })} | ${bassLine(C, 'drive8', { center: 'A2' })} | ${bassLine(A, 'oct8', { center: 'A2' })}`,
    n: `${dr8} | ${drB} | ${dr8} | ${dr8}`,
  },
}
