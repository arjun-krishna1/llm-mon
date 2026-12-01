// Stage 6 (the end-game score): helpers for working with the recurring motifs.
// The motifs themselves live with the track that introduced them and are re-exported here
// so the finale's tracks (and songs.test.ts) can quote them by name.

import { serialize } from '../compose.ts'
import { parseChannel } from '../pattern.ts'

export { TITLE_MOTIF } from './title.ts'
export { PROXY_MOTIF } from './proxy_theme.ts'
export { PROXY_MOTIF_MINOR } from './proxy_escape.ts'
export { LENET_MOTIF } from './legend_lenet.ts'
export { ALEXNET_MOTIF } from './legend_alexnet.ts'
export { LAB_MOTIF } from './lab.ts'
export { RIVAL_HOOK } from './battle_rival.ts'

/**
 * Rewrite a melody with every duration (and onset) multiplied by `factor` (2 = augmentation,
 * 0.5 = diminution) and every pitch moved by `semis`. Instrument/velocity tokens are dropped.
 */
export function augment(src: string, factor: number, semis = 0, barTicks = 192): string {
  const p = parseChannel(src, { inst: 'lead', barTicks })
  const ev = p.events.filter((e) => e.midi >= 0).map((e) => ({ ...e, tick: e.tick * factor, dur: e.dur * factor, midi: e.midi + semis }))
  return serialize(ev, p.ticks * factor, barTicks)
}

const NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Transpose a chord chart ('D | G Bm:2 A:2') by `semis`, spelling roots with sharps or flats. */
export function chartT(chart: string, semis: number, spell: 'sharp' | 'flat' = 'sharp'): string {
  const names = spell === 'sharp' ? NAMES_SHARP : NAMES_FLAT
  const tr = (r: string) => {
    const pc = (PC[r[0]] + (r[1] === '#' ? 1 : r[1] === 'b' ? -1 : 0) + semis + 24) % 12
    return names[pc]
  }
  return chart.replace(/(^|[\s|/])([A-G][#b]?)/g, (_m, pre: string, root: string) => pre + tr(root))
}
