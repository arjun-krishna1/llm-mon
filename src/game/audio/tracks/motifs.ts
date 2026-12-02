// Stage 6 (the end-game score): helpers for working with the recurring motifs.
// The motifs themselves live with the track that introduced them and are re-exported here
// so the finale's tracks (and songs.test.ts) can quote them by name.

import { harmonyIvs, parseChart, serialize } from '../compose.ts'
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

/**
 * Stage 7: imitation (canon) for the post-game score. Copy a melody `delay` ticks later and
 * `semis` semitones away, keeping only the copies that land on a tone of the chord sounding
 * at their new place (triad, plus a dominant 7th's 7th), so the voices can only meet in
 * consonances. Each copy is cut at the end of its chord; with `withinBar` a note whose copy
 * would start in the next bar is dropped (a strict canon inside each bar, as in gym_attention).
 */
export function imitate(mel: string, chart: string, opts: { delay: number; semis: number; barTicks?: number; withinBar?: boolean }): string {
  const bt = opts.barTicks ?? 192
  const p = parseChannel(mel, { inst: 'lead', barTicks: bt })
  const slots = parseChart(chart, bt)
  const out = []
  for (const e of p.events) {
    if (e.midi < 0) continue
    const t = e.tick + opts.delay
    if (t >= p.ticks) continue
    if (opts.withinBar && Math.floor(t / bt) !== Math.floor(e.tick / bt)) continue
    const s = slots.find((x) => x.tick <= t && t < x.tick + x.ticks)
    if (!s) continue
    const m = e.midi + opts.semis
    const pcs = harmonyIvs(s.chord).map((iv) => (s.chord.root + iv) % 12)
    if (!pcs.includes(((m % 12) + 12) % 12)) continue
    const end = Math.min(t + e.dur, s.tick + s.ticks, (Math.floor(t / bt) + 1) * bt)
    out.push({ ...e, tick: t, dur: end - t, midi: m, arp: undefined, to: undefined })
  }
  return serialize(out, p.ticks, bt)
}
