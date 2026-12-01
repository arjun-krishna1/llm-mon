// Test helper (INTEG-S6): the four-phase Proxy finale (finaleBattle.ts) played as the script plays it, for finale.test.ts
// (a fixed team at the top of the board) and progression.test.ts (the typical player's real party after the Champion).
// The script: four battles `proxy_final_1..4`, each starting at its gate; phases 1-2 back to back, Tess restores the team
// after the false win, phases 3-4 back to back; phase 4 gets the keys the player earned. A lost phase is retried in place.

import type { MonInstance } from '../../../types.ts'
import { getMove } from '../../../data/index.ts'
import { Battle } from '../battle.ts'
import { calcStats } from '../mon.ts'
import { createRng, type Rng } from '../rng.ts'
import { trainerBattleRequest } from '../requests.ts'
import type { BattleEvent, BattleInput } from '../events.ts'
import { effectiveness } from '../../../data/typechart.ts'
import { playerInput, type PlayerPolicy } from './gauntlet.ts'

export const FINALE_TOOL_IDS = ['tool_heldout', 'tool_schedule', 'tool_adapter', 'tool_uncertainty']
export const LABS13 = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta', 'microsoft', 'alibaba', 'scorewell']

/** The script's segment set-up: Proxy starts at its gate; phase 4 gets the keys the player earned. */
export function finaleRequest(n: number, rng: Rng, keys = 13) {
  const req = trainerBattleRequest(`proxy_final_${n}`, rng)
  const foe = req.enemyParty[0]
  const gates = [1, 0.7, 0.4, 0.15]
  foe.hp = Math.ceil(calcStats(foe).hp * gates[n - 1])
  if (n === 4) req.arena = (req.arena ?? []).map((r) => (r.id === 'proxy_finale' ? { ...r, params: { ...r.params, keysAvailable: keys, keyLabs: LABS13 } } : r))
  return { ...req, scriptWhiteOut: true }
}

/** The damaging move with the most power x effectiveness that has PP. */
export function hardest(b: Battle): number {
  const v = b.getView()
  let best = 0
  let score = -1
  v.player.moves.forEach((m, i) => {
    const sc = m.pp > 0 && m.power > 0 ? m.power * effectiveness(m.type, v.enemy.types) * (v.player.types.includes(m.type) ? 1.5 : 1) : -1
    if (sc > score) { score = sc; best = i }
  })
  return best
}

export type FinaleStyle = 'tools' | 'notools' | 'careless'
/** A sensible player uses the tool that answers each phase once, then fights as gauntlet.ts 'smart' does. */
function input(b: Battle, rng: Rng, style: FinaleStyle, bag: Record<string, number>, used: Set<string>): BattleInput {
  const p = b.getPrompt()
  const v = b.getView()
  const phase = v.arena?.phase ?? 0
  if (p.kind === 'action' && style === 'tools') {
    const tool = phase === 1 ? 'tool_heldout' : phase === 3 ? 'tool_schedule' : phase === 4 ? 'tool_adapter' : null
    // the held-out set runs three turns: open it again when it is spent (the battle says so)
    const key = phase === 1 ? `heldout@${Math.floor(b.turn / 4)}` : String(tool)
    if (tool && (bag[tool] ?? 0) > 0 && !used.has(key) && b.validate({ type: 'item', itemId: tool }) === null) {
      used.add(key)
      return { type: 'item', itemId: tool }
    }
    // with the Held-out Set the light can stay on: it still performs (hits softly) and the damage stays
    if (phase === 1 && (bag.tool_heldout ?? 0) > 0) {
      if (!v.arena?.evalLight) return { type: 'set_eval_light', on: true }
      const fight = playerInput(b, rng, 'smart', bag)
      return fight.type === 'set_eval_light' ? { type: 'fight', moveIndex: hardest(b) } : fight
    }
  }
  return playerInput(b, rng, style === 'careless' ? 'careless' : ('smart' as PlayerPolicy), bag)
}

export function finaleSegment(n: number, party: MonInstance[], rng: Rng, style: FinaleStyle, bag: Record<string, number>, keys = 13, lamp = true): { win: boolean; turns: number; events: BattleEvent[] } {
  const b = new Battle({ request: finaleRequest(n, rng, keys), party, bag, rng, context: { evalLight: lamp } })
  const events = b.start()
  const used = new Set<string>()
  for (let steps = 0; b.getPrompt().kind !== 'end' && steps < 300; steps++) {
    let i = input(b, rng, style, bag, used)
    if (b.validate(i)) i = { type: 'fight', moveIndex: Math.max(0, b.getView().player.moves.findIndex((m) => m.pp > 0)) }
    events.push(...b.submit(i))
    // the scene keeps the bag in step (the engine edits its own copy)
    if (i.type === 'item' && !i.itemId.startsWith('tool_') && i.itemId !== 'probe') bag[i.itemId] = Math.max(0, (bag[i.itemId] ?? 0) - 1)
  }
  return { win: b.result?.outcome === 'win', turns: b.turn, events }
}

export function restoreMon(m: MonInstance): void {
  m.hp = calcStats(m).hp
  m.status = 'none'
  for (const mv of m.moves) mv.pp = getMove(mv.id).pp
}

/**
 * The whole fight, first try: four segments in a row, the team carried over (Tess restores it after the false win, between
 * phases 2 and 3). `omit` drops tools (or the Probe) from the bag. The party is copied.
 */
export function finaleWholeFight(party0: MonInstance[], bag0: Record<string, number>, style: FinaleStyle, seed: number, opts: { keys?: number; omit?: string[] } = {}): { win: boolean; lost: number } {
  const rng = createRng(seed)
  const party = party0.map((m) => structuredClone(m))
  for (const m of party) restoreMon(m) // the checkpoint row at the World's entrance
  const bag: Record<string, number> = style === 'careless' ? {} : { ...bag0 }
  if (style === 'notools') for (const t of FINALE_TOOL_IDS) delete bag[t]
  for (const t of opts.omit ?? []) delete bag[t]
  for (let n = 1; n <= 4; n++) {
    // (finaleBattle.ts phase(): a team out on its feet before a phase gets Tess's checkpoint)
    if (!party.some((m) => m.hp > 0)) for (const m of party) restoreMon(m)
    if (!finaleSegment(n, party, rng, style, bag, opts.keys ?? 13).win) return { win: false, lost: n }
    if (n === 2) for (const m of party) restoreMon(m)
  }
  return { win: true, lost: 0 }
}
