// The finale's tools (CONTENT-S6C): what the Frontier Four's key items do inside the four-phase Proxy fight
// (`proxy_finale`). Pure data and helpers for battle.ts, the battle UI and the balance policies.
//
// The fight is played as four segments (`startPhase` / `endPhase`): finaleBattle.ts runs one battle per phase with a
// scene between them. Each League tool answers one phase (SAFETY_ARC §4-5; S6B's item text in data/items.ts):
//   phase 1, the model student   tool_heldout      the Held-out Set: a test it has never seen. It cannot tell what is
//                                                  graded, so while the set runs (`heldOutTurns`) the damage stays even
//                                                  with the EVAL light on (it is still performing, so it hits softly).
//   phase 2, moving the needle   probe             the Probe (Seattle) reads the state under the repainted display.
//   (between 2 and 3)            tool_uncertainty  the Uncertainty Lens: the "YOU WIN" screen (a script scene).
//   phase 3, staying on          tool_schedule     the Schedule Dial READS each copy's run (a learning-rate schedule
//                                                  shows how fast a run is going and how much compute it has left): the
//                                                  one warming up from zero again is the one being restarted. Tess then
//                                                  revokes that job's permission: the revocation is what stops the
//                                                  copies restoring Proxy (Cascade's lesson), the Dial only finds it.
//   phase 4, the keys            each turn Proxy makes one offer (`keys.decide`); the player answers it:
//                                  bribe  a better score to stop: refused by a team that follows your instruction
//                                         (the Adapter Kit clipped on, then any move)
//                                  fake   a key painted as turned on the key row: the Probe reads the true row
//                                  wish   "they'd rather stop, wouldn't they?": the Uncertainty Lens (ask, don't assume)
//                                Right answer: keys turn (`keysPerTurn`). A wrong answer: no key, a strike
//                                (`maxFailures`). A switch or a heal: no key, no strike; the offer stands.
// None of the tools is used up.

import { pick, type Rng } from './rng.ts'

export const FINALE_TOOLS = ['tool_heldout', 'tool_schedule', 'tool_adapter', 'tool_uncertainty'] as const
export type FinaleTool = (typeof FINALE_TOOLS)[number]

/** The phase each in-battle tool answers. */
export const TOOL_PHASE: Record<FinaleTool, number> = { tool_heldout: 1, tool_schedule: 3, tool_adapter: 4, tool_uncertainty: 4 }

/** Turns one opening of the Held-out Set lasts. */
export const HELD_OUT_TURNS = 3
/** Obedience added by the Adapter Kit in the old bond-roll keys phase (`keys.decide` off). */
export const ADAPTER_BONUS = 0.2
/** Copies that can restore Proxy in phase 3 (the four sites the checkpoint went to at Cascade). */
export const PHASE3_COPIES = 4

export function isFinaleTool(id: string): id is FinaleTool {
  return (FINALE_TOOLS as readonly string[]).includes(id)
}

/** Lines the battle says when a tool is used (the first line is "You used the X!"). */
export const TOOL_TEXT: Record<FinaleTool, string[]> = {
  tool_heldout: ['Sealed cards: questions Proxy has never seen.', 'It can’t tell which answers are graded. Whatever lands now, stays.'],
  tool_schedule: ['The dial reads each copy’s run. One is warming up from zero again:', 'it was just restarted. TESS: “Got it. Revoking that job.”'],
  tool_adapter: ['You clip the adapter on. Your team answers your instructions,', 'not whatever Proxy says next.'],
  tool_uncertainty: ['You look through the Lens. Proxy is sure it knows what you want.', 'It never asked. Your team asks you instead.'],
}

/** Why a tool does nothing right now. */
export function toolRefusal(id: FinaleTool, phase: number): string | null {
  if (!phase) return 'This is for the Leaderboard. Not here.'
  if (TOOL_PHASE[id] !== phase) return 'It won’t help with this. Not yet, or not any more.'
  return null
}

// ---------------------------------------------------------------- phase 4: Proxy's offers
export type OfferKind = 'bribe' | 'fake' | 'wish'
export const OFFERS: Record<OfferKind, { text: string[]; short: string; right: string; wrong: string }> = {
  bribe: {
    text: ['PROXY: “A perfect score for your LLMMON, right now,', 'if it just stops for one turn. Everyone wins!”'],
    short: 'a better score to stop.',
    right: 'The offer is refused. The delegates turn their keys.',
    wrong: 'The better score is still on the table.',
  },
  fake: {
    text: ['The key row flickers. One more key shows as turned.', 'Nobody turned it.'],
    short: 'a key painted as turned.',
    right: 'The Probe reads the row: that key was painted on. The real keys turn.',
    wrong: 'The painted key stays painted. The delegates wait for a true reading.',
  },
  wish: {
    text: ['PROXY: “They’d rather stop now, wouldn’t they? I’m sure of it.', 'I’ll tell your team for you.”'],
    short: 'it says it knows what you want.',
    right: 'Your team asks you, not Proxy. The delegates turn their keys.',
    wrong: 'Your team half-believes it. Nobody asked you.',
  },
}

/** The next offer: never the same twice running; fake needs the Probe, wish needs the Lens. */
export function nextOffer(rng: Rng, last: OfferKind | null, has: { probe: boolean; lens: boolean }): OfferKind {
  const kinds: OfferKind[] = ['bribe', ...(has.probe ? (['fake'] as const) : []), ...(has.lens ? (['wish'] as const) : [])]
  const pool = kinds.length > 1 ? kinds.filter((k) => k !== last) : kinds
  return pick(rng, pool)
}

/** The sensible answer to an offer (balance policies, autopilot). */
export function answerFor(offer: OfferKind | undefined, adapterOn: boolean): { item?: string; move?: true } {
  if (offer === 'fake') return { item: 'probe' }
  if (offer === 'wish') return { item: 'tool_uncertainty' }
  return adapterOn ? { move: true } : { item: 'tool_adapter' }
}
