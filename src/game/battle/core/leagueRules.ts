// The League's arena rules (CONTENT-S6B): pure helpers for battle.ts, the battle UI and the balance policies.
//
//   lr_schedule (Radford, Scale)        a learning-rate schedule per LLMMON of his: warm-up, peak, decay. A move whose
//                                       power is above the step size allowed this turn overshoots (both sides).
//   fine_tune (Howard, Fine-tuning)     his team was fine-tuned on your strongest moves (an adapter per LLMMON of
//                                       yours): those land softer, the moves he never tuned on land harder.
//   temperature (Li, Evaluation)        the dial (built in Stage 1) gains: cold = greedy (her next move is shown; she
//                                       braces for a repeat of yours), hot = hallucinated moves and her hits harder.
//   injection (Russell, Alignment)      his notes slip an instruction into your LLMMON's context; unless it checks
//                                       with you (bond), it follows the note and turns its best move on itself.
//                                       Switching clears its context.
//   exam (Karpathy, the Champion)       one gym rule per LLMMON of his, in lecture order, in miniature.

import type { ArenaRule } from './arena.ts'

/**
 * Radford: the largest step each step of a run allows (index 0 = the LLMMON's first turn out; the last repeats). A move's
 * step is its full strength: its power, x1.5 when it is its user's own lab's move (the same-type bonus; Classic moves get
 * none), so every starter's signature move is a big step and every starter has smaller ones (see `stepOf`).
 */
export const LR_CAPS = [75, 85, 999, 999, 95, 85, 75]

/** How big a step a move is: power x the same-type bonus. */
export function stepOf(power: number, stab: boolean): number {
  return Math.round(power * (stab ? 1.5 : 1))
}
/** Above this a cap reads as "any step" (the peak). */
export const LR_OPEN = 500

export function lrCap(step: number, caps: number[] = LR_CAPS): number {
  if (!caps.length) return LR_OPEN
  return caps[Math.max(0, Math.min(caps.length - 1, step - 1))]
}

/** warmup while the cap is still rising, peak while any step fits, decay after. */
export function lrPhase(step: number, caps: number[] = LR_CAPS): 'warmup' | 'peak' | 'decay' {
  const peakAt = caps.findIndex((c) => c >= LR_OPEN)
  const i = Math.max(0, Math.min(caps.length - 1, step - 1))
  if (peakAt < 0) return i < caps.length / 3 ? 'warmup' : 'decay'
  if (i < peakAt) return 'warmup'
  return caps[i] >= LR_OPEN ? 'peak' : 'decay'
}

/** Does a move of this power overshoot at this step? (status moves never do) */
export function overshoots(power: number, step: number, caps: number[] = LR_CAPS): boolean {
  return power > 0 && power > lrCap(step, caps)
}

/**
 * Howard: the moves his adapters were tuned on for one LLMMON of yours: its `n` strongest damaging moves (by power, the
 * caller folds in the same-type bonus; the first listed wins a tie). "What you show everyone is what he trained on."
 */
export function tunedOn(moves: { id: string; power: number; category: string }[], n = 2): string[] {
  return moves
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => m.category !== 'status' && m.power > 0)
    .sort((a, b) => b.m.power - a.m.power || a.i - b.i)
    .slice(0, n)
    .map(({ m }) => m.id)
}

/** Li: the temperature bands. */
export type TempBand = 'cold' | 'warm' | 'hot'
export function tempBand(t: number): TempBand {
  return t < 0.5 ? 'cold' : t > 1.2 ? 'hot' : 'warm'
}

/**
 * Karpathy's exam: one question per LLMMON, in lecture order, each a gym's rule in miniature (the rule as the gym
 * taught it, for one LLMMON's stay on the field, not a whole fight). Gyms 3 and 5 (the context window and probs minus
 * one) are the "it reads your pattern" rules that questions 2 and 5 already ask, so the six questions are the six
 * different ideas: descent, counting, normalising, depth, attention, tokens.
 */
export interface ExamQuestion { lecture: number; title: string; rule: ArenaRule }
export const EXAM: ExamQuestion[] = [
  { lecture: 1, title: 'MICROGRAD', rule: { id: 'gradient_descent', params: { loss: 3, start: -2 } } },
  { lecture: 2, title: 'BIGRAMS', rule: { id: 'bigram_table' } },
  { lecture: 4, title: 'BATCHNORM', rule: { id: 'stage_reset' } },
  { lecture: 6, title: 'WAVENET', rule: { id: 'receptive_field', params: { mults: [1, 1.2, 1.35, 1.5], foeMults: [1, 1.3, 2.5, 4] } } },
  { lecture: 7, title: 'GPT', rule: { id: 'attention', params: { cap: 2 } } },
  { lecture: 8, title: 'TOKENIZER', rule: { id: 'token_budget', params: { budget: 24, reserve: true } } },
]
