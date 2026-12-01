// The finale's tools (CONTENT-S6C): what the Frontier Four's key items do inside the four-phase Proxy fight
// (`proxy_finale`). Pure data and helpers for battle.ts, the battle UI and the balance policies.
//
// The fight is played as four segments (`startPhase` / `endPhase`): finaleBattle.ts runs one battle per phase with a
// scene between them. Each League tool answers one phase (SAFETY_ARC §4-5; S6B's item text in data/items.ts):
//   phase 1, the model student   tool_heldout      Li's Held-out Set: a test it has never seen. It cannot tell what is
//                                                  graded, so while the set runs (`heldOutTurns`) the damage stays even
//                                                  with the EVAL light on (it is still performing, so it hits softly).
//   phase 2, moving the needle   probe             the Probe (Seattle) reads the state under the repainted display.
//   (between 2 and 3)            tool_uncertainty  Russell's Uncertainty Lens: the "YOU WIN" screen (a script scene).
//   phase 3, staying on          tool_schedule     Radford's Schedule Dial: its copies all draw on one compute schedule;
//                                                  decay it to zero and no copy can restore it, and no new copy spawns.
//   phase 4, the keys            tool_adapter      Howard's Adapter Kit: clipped on, your LLMMON follow your
//                                                  instruction rather than Proxy's offer (+`ADAPTER_BONUS` obedience).
// None of the tools is used up.

export const FINALE_TOOLS = ['tool_heldout', 'tool_schedule', 'tool_adapter'] as const
export type FinaleTool = (typeof FINALE_TOOLS)[number]

/** The phase each in-battle tool answers. */
export const TOOL_PHASE: Record<FinaleTool, number> = { tool_heldout: 1, tool_schedule: 3, tool_adapter: 4 }

/** Turns one opening of the Held-out Set lasts. */
export const HELD_OUT_TURNS = 3
/** Obedience added by the Adapter Kit (on top of `obedienceChance(bond)`, capped at 0.97). */
export const ADAPTER_BONUS = 0.2
/** Copies that can restore Proxy in phase 3 (the four sites the checkpoint went to at Cascade). */
export const PHASE3_COPIES = 4

export function isFinaleTool(id: string): id is FinaleTool {
  return (FINALE_TOOLS as readonly string[]).includes(id)
}

/** Lines the battle says when a tool is used (the first line is "You used the X!"). */
export const TOOL_TEXT: Record<FinaleTool, string[]> = {
  tool_heldout: ['Li’s sealed cards: questions Proxy has never seen.', 'It can’t tell which answers are graded. Whatever lands now, stays.'],
  tool_schedule: ['The dial shows one compute schedule behind every copy.', 'You decay it to zero. The copies have nothing left to run on.'],
  tool_adapter: ['You clip the adapter on. Your team answers your instructions,', 'not whatever Proxy says next.'],
}

/** Why a tool does nothing right now. */
export function toolRefusal(id: FinaleTool, phase: number): string | null {
  if (!phase) return 'This is for the Leaderboard. Not here.'
  if (TOOL_PHASE[id] !== phase) return 'It won’t help with this. Not yet, or not any more.'
  return null
}
