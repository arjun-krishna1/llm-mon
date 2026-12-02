// The post-game's arena rules (CONTENT-S7A): pure helpers for battle.ts, the battle UI and the balance policies.
//
//   linear (Perceptron Mk I)      one line. It sorts your attacks onto a 2x2 board (PHYSICAL / SPECIAL x STRONG / LIGHT)
//                                 and learns, by Rosenblatt's perceptron rule, one straight line around the cells you
//                                 have been using: moves on the lit side are braced. One line can fence off any one
//                                 cell, any two side by side, any three; it can never fence off two cells on a
//                                 DIAGONAL without a third (XOR: Minsky and Papert 1969). Use a diagonal pair and it
//                                 keeps flipping.
//   query_key (Transformer)       attention as a lookup: each of its heads shows a QUERY (a lab) before you choose;
//                                 your LLMMON on the field is the KEY (its own lab). Every head whose query matches
//                                 adds weight to its hit: no match x0.5, one x1, two x1.5. Switch the key.
//   move_37 (AlphaGo)             once per battle it plays a move nobody expects: it seems to waste a turn (a light
//                                 hit), and two turns later the stone connects (a heavy blow on whoever is on the
//                                 field). A quiet move of yours (any status move) while the stone stands cuts it, the
//                                 way Lee Sedol's move 78 in game 4 surprised AlphaGo.
//   imitation (Turing)            the imitation game: each LLMMON of his comes out looking like another (name, picture,
//                                 lab). Its looks are not evidence. Ask it a question (any status move of yours) and
//                                 its answer gives it away; until then the chart you read is the wrong one.

import type { ArenaRule } from './arena.ts'

// ── linear ──────────────────────────────────────────────────────────────────────────────────────────────────────────
/** The four cells, in the order the board is drawn and trained: PHYSICAL-STRONG, PHYSICAL-LIGHT, SPECIAL-STRONG, SPECIAL-LIGHT. */
export const LINE_CELLS = ['PS', 'PL', 'SS', 'SL'] as const
export type LineCell = (typeof LINE_CELLS)[number]
/** A move this strong or stronger sits in the STRONG row. */
export const STRONG_POWER = 80
/** Weights (w1 on the kind: physical +1 / special -1; w2 on the power: strong +1 / light -1) and the bias. */
export interface LineWeights { w1: number; w2: number; b: number }

export function cellOf(category: string, power: number): LineCell | null {
  if (category === 'status' || power <= 0) return null
  return `${category === 'physical' ? 'P' : 'S'}${power >= STRONG_POWER ? 'S' : 'L'}` as LineCell
}
export function cellX(c: LineCell): [number, number] {
  return [c[0] === 'P' ? 1 : -1, c[1] === 'S' ? 1 : -1]
}
/** Is this cell on the lit (braced) side of the line? */
export function lineFires(w: LineWeights, c: LineCell): boolean {
  const [x1, x2] = cellX(c)
  return w.w1 * x1 + w.w2 * x2 + w.b > 0
}
/**
 * One pass of Rosenblatt's perceptron rule over the four cells: a cell used lately is labelled +1 (brace it), the rest
 * -1. A wrong answer moves the line: w += label * x, b += label. Returns the new weights and how many of the four cells
 * it got wrong on this pass.
 */
export function perceptronEpoch(w: LineWeights, used: Set<LineCell>): { w: LineWeights; wrong: number } {
  const n = { ...w }
  let wrong = 0
  for (const c of LINE_CELLS) {
    const label = used.has(c) ? 1 : -1
    const fires = lineFires(n, c)
    if ((label > 0) === fires) continue
    wrong++
    const [x1, x2] = cellX(c)
    n.w1 += label * x1
    n.w2 += label * x2
    n.b += label
  }
  // keep the dials on the board (the Mark I's weights were motor-driven dials with stops)
  const clamp = (v: number) => Math.max(-3, Math.min(3, v))
  return { w: { w1: clamp(n.w1), w2: clamp(n.w2), b: clamp(n.b) }, wrong }
}
/** True when some line separates `used` from the other cells (everything except the two diagonals). */
export function separable(used: Set<LineCell>): boolean {
  const s = [...used].sort().join(',')
  return s !== 'PS,SL' && s !== 'PL,SS'
}
/** How many of the four cells the line gets wrong against `used`. */
export function lineErrors(w: LineWeights, used: Set<LineCell>): number {
  return LINE_CELLS.filter((c) => lineFires(w, c) !== used.has(c)).length
}

// ── query_key ───────────────────────────────────────────────────────────────────────────────────────────────────────
/** Its hit's multiplier for 0, 1 or 2 heads whose query matches the key on the field. */
/** (kept for old saves' notes) the hard lookup's multipliers; the rule is soft attention now (`attendTeam`). */
export const QK_MULTS = [0.5, 1, 1.5]
export function qkMult(queries: string[], keyTypes: string[], mults: number[] = QK_MULTS): number {
  const n = queries.filter((q) => keyTypes.includes(q)).length
  return mults[Math.min(mults.length - 1, n)]
}
/**
 * Soft attention over your team (STAGE7_CRITIQUE T-2): every standing LLMMON of yours is a key; each of its heads' queries
 * (labs) scores it 1 if the lab is one of its own, then a softmax with sharpness `sharp` turns the scores into weights that
 * sum to 1. Its hit is the value mixed by those weights: the share on your LLMMON on the field sets how hard it lands
 * (x(floor + span * w)), and every other share splashes onto the bench.
 */
export function attendTeam(queries: string[], team: string[][], sharp = 1): number[] {
  if (!team.length) return []
  const scores = team.map((types) => queries.filter((q) => types.includes(q)).length)
  const ex = scores.map((x) => Math.exp(sharp * x))
  const z = ex.reduce((a, b) => a + b, 0)
  return ex.map((e) => e / z)
}
export const ATTN = { floor: 0.25, span: 0.8, splash: 0.1, heads: 4, sharp: 1 }
export function attnMult(w: number, floor = ATTN.floor, span = ATTN.span): number {
  return Math.round((floor + span * w) * 100) / 100
}
/**
 * Each head picks its next query from the labs on your side: with chance `focus` the key on the field now (it attends to
 * what is in front of it), else any lab of your standing team. `r` draws in [0, 1).
 */
export function pickQueries(heads: number, activeTypes: string[], teamTypes: string[], focus: number, r: () => number): string[] {
  const pool = teamTypes.length ? teamTypes : activeTypes
  const out: string[] = []
  if (!pool.length) return out // (nobody left standing: no queries)
  for (let i = 0; i < heads; i++) {
    const near = activeTypes.length && r() < focus
    const from = near ? activeTypes : pool
    out.push(from[Math.floor(r() * from.length) % from.length])
  }
  return out
}

// ── move_37 ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** The odd stone lands this light (x of a normal hit), connects after this many end-of-turns, for this fraction of max HP. */
export const STONE = { light: 0.35, turns: 2, blow: 0.45 }

// ── imitation ───────────────────────────────────────────────────────────────────────────────────────────────────────
export interface ImitationParams { disguises: string[] }
/** The disguise of party slot `i` ('' = none). */
export function disguiseOf(rule: ArenaRule | undefined, i: number): string {
  const d = (rule?.params?.disguises ?? []) as string[]
  return d[i] ?? ''
}
