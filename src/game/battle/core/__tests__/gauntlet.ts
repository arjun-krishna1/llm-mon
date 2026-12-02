// Test helper for the gym / League / finale balance simulations (gyms.test.ts).
// Builds a "sensible" player team for a fight's level band and plays it with a
// player policy that reads the chart, heals when low and uses each arena's
// counter-play; the "careless" policy button-mashes with no items.

import type { MonInstance } from '../../../types.ts'
import { SPECIES, getItem, getMove, getSpecies } from '../../../data/index.ts'
import { effectiveness } from '../../../data/typechart.ts'
import { Battle, type BattleContext } from '../battle.ts'
import type { BattleInput } from '../events.ts'
import { calcStats, createMon } from '../mon.ts'
import { trainerBattleRequest } from '../requests.ts'
import { randInt, type Rng } from '../rng.ts'
import { tokenCost } from '../arena.ts'
import { overshoots, stepOf, tempBand } from '../leagueRules.ts'
import { answerFor } from '../finaleRules.ts'
import { cellOf } from '../postgameRules.ts'

/**
 * smart: the sensible player (type chart, switches, medicine, the arena's counter-play). careless: random
 * moves, no items, no voluntary switches. spam: as smart (chart, switches, medicine) but ignores the arena
 * rule and uses its best move every turn (the Act 2+ leader gate: docs/BATTLE_API.md "Leader balance").
 * mash: the careless player of the leader gate: its best move every turn, no items, no voluntary switches.
 */
export type PlayerPolicy = 'smart' | 'careless' | 'spam' | 'mash'

function getItemHeal(id: string): number {
  const e = getItem(id).effect
  return e.kind === 'heal' ? e.amount : 0
}

/** Follow level evolutions from `speciesId` up to `level`. */
export function evolvedAt(speciesId: string, level: number): string {
  let id = speciesId
  for (let guard = 0; guard < 4; guard++) {
    const next = SPECIES[id].evolvesTo.find((e) => e.level !== undefined && level >= e.level && !e.item && !e.badge)
    if (!next) break
    id = next.to
  }
  return id
}

/** A party: the starter line at `aceLevel`, then the catches (evolved as they would be) at `level`. */
export function buildTeam(starter: string, aceLevel: number, catches: string[], level: number, rng: Rng, bond?: number): MonInstance[] {
  const team = [createMon(evolvedAt(starter, aceLevel), aceLevel, rng), ...catches.map((c) => createMon(evolvedAt(c, level), level, rng))]
  if (bond !== undefined) for (const m of team) m.bond = bond
  return team
}

function moveScore(b: Battle, i: number): number {
  const v = b.getView()
  const m = v.player.moves[i]
  if (!m || m.pp <= 0) return -1
  if (m.power <= 0) return 0.5
  const stab = v.player.types.includes(m.type) && m.type !== 'classic' ? 1.5 : 1
  let s = m.power * stab * effectiveness(m.type, v.enemy.types) * ((m.accuracy ?? 100) / 100)
  const atk = m.category === 'physical' ? 'atk' : 'spa'
  s *= v.player.stages[atk] >= 0 ? 1 + v.player.stages[atk] / 2 : 2 / (2 - v.player.stages[atk])
  const def = m.category === 'physical' ? 'def' : 'spd'
  s /= v.enemy.stages[def] >= 0 ? 1 + v.enemy.stages[def] / 2 : 2 / (2 - v.enemy.stages[def])
  if (v.arena?.filter?.moveId === m.id) s *= v.arena.filter.mult // LeNet's filter (convolution): vary the stroke
  return s
}

function bestMove(b: Battle): number {
  const v = b.getView()
  let best = 0
  let score = -2
  v.player.moves.forEach((_, i) => {
    const s = moveScore(b, i)
    if (s > score) {
      score = s
      best = i
    }
  })
  return best
}

/** How well party mon `i` matches up against the current enemy (higher = better). */
function matchup(b: Battle, i: number, withHp = true): number {
  const v = b.getView()
  const mon = v.playerParty[i]
  const enemyTypes = v.enemy.types
  const offence = effectiveness(mon.types[0], enemyTypes)
  const defence = effectiveness(enemyTypes[0], mon.types)
  return (offence / defence) * (withHp ? mon.hp / mon.maxHp : 1) * mon.level
}

const lastHealTurn = new WeakMap<Battle, number>()

/**
 * The Champion's exam (CONTENT-S6B): the same move a third turn running is a memorised answer (half marks). The sensible
 * player, about to give one, answers with its next best move instead: the best by power, the chart and its own attacking
 * stat (a physical attacker reaches for its next physical move), that still fits the token meter on question 6.
 */
function examAnswer(b: Battle, policy: PlayerPolicy, inp: BattleInput): BattleInput {
  const v = b.getView()
  const e = v.arena?.exam
  if (policy !== 'smart' || inp.type !== 'fight' || !e?.repeat || e.repeat.run < e.memo - 1) return inp
  const moves = v.player.moves
  if (moves[inp.moveIndex]?.id !== e.repeat.moveId) return inp
  const party = (b as unknown as { player: { party: MonInstance[]; active: number } }).player
  const st = calcStats(party.party[party.active])
  const tb = v.arena?.tokenBudget
  const left = tb ? (tb.reserved !== undefined ? tb.remaining : tb.max) : Infinity
  let pick = inp.moveIndex
  let best = moveScore(b, inp.moveIndex) * 0.5 * ((moves[inp.moveIndex].category === 'physical' ? st.atk : st.spa) / 100)
  moves.forEach((m, i) => {
    if (i === inp.moveIndex || m.category === 'status') return
    let s = moveScore(b, i) * ((m.category === 'physical' ? st.atk : st.spa) / 100)
    if (tb && tokenCost(m.name) > left) s *= tb.cut === 'fizzle' ? 0 : left / Math.max(1, tokenCost(m.name))
    if (s > best) {
      best = s
      pick = i
    }
  })
  return { type: 'fight', moveIndex: pick }
}

/**
 * AlexNet's `dropout` (CONTENT-S5C): a move that dropped out this turn can't be chosen (the menu greys it), so every
 * policy picks again among the rest: the sensible one its next best, a careless one at random.
 */
export function playerInput(b: Battle, rng: Rng, policy: PlayerPolicy, bag: Record<string, number>): BattleInput {
  const inp = examAnswer(b, policy, playerInputRaw(b, rng, policy, bag))
  const drop = b.getView().arena?.dropped?.player
  if (!drop || inp.type !== 'fight') return inp
  const moves = b.getView().player.moves
  if (moves[inp.moveIndex]?.id !== drop) return inp
  const others = moves.map((m, i) => ({ m, i })).filter(({ m }) => m.id !== drop && m.pp > 0)
  if (!others.length) return inp
  if (policy === 'careless') return { type: 'fight', moveIndex: others[randInt(rng, others.length)].i }
  return { type: 'fight', moveIndex: others.reduce((a, c) => (moveScore(b, c.i) > moveScore(b, a.i) ? c : a)).i }
}

function playerInputRaw(b: Battle, rng: Rng, policy: PlayerPolicy, bag: Record<string, number>): BattleInput {
  const p = b.getPrompt()
  const v = b.getView()
  if (p.kind === 'learn_move') {
    // Smart: replace the weakest move if the new one is stronger.
    if (policy === 'careless') return { type: 'learn_move', forgetSlot: null }
    const powers = p.currentMoves.map((id) => getMove(id).power)
    const low = Math.min(...powers)
    return { type: 'learn_move', forgetSlot: getMove(p.moveId).power > low ? powers.indexOf(low) : null }
  }
  if (p.kind === 'evolve') return { type: 'evolve', accept: true }
  const alive = v.playerParty.map((m, i) => ({ m, i })).filter(({ m, i }) => m.hp > 0 && i !== v.player.partyIndex && !m.uid.startsWith('proxy-copy'))
  if (p.kind === 'switch') {
    if (policy === 'careless' || policy === 'mash') return { type: 'switch', partyIndex: alive[0].i }
    alive.sort((a, c) => matchup(b, c.i) - matchup(b, a.i))
    return { type: 'switch', partyIndex: alive[0].i }
  }
  if (policy === 'careless') return { type: 'fight', moveIndex: randInt(rng, v.player.moves.length) }
  if (policy === 'mash') return { type: 'fight', moveIndex: bestMove(b) }
  const disabled = p.kind === 'action' ? p.disabled ?? [] : []
  // Arena counter-play.
  if (v.arena?.temperature !== undefined && v.arena.temperature > 0.4) return { type: 'set_temperature', value: 0.2 }
  if (v.arena?.phase === 1 && v.arena.evalLight) return { type: 'set_eval_light', on: false }
  if (v.arena?.phase === 2 && (bag.probe ?? 0) > 0 && !v.arena.probed) return { type: 'item', itemId: 'probe' }
  // CONTENT-S6C: the League's tools in the finale (finaleRules.ts): the Schedule Dial in phase 3, the Adapter Kit in
  // phase 4, once each (the battle refuses them anywhere else or twice)
  // Phase 4 with `keys.decide`: answer Proxy's offer this turn (finaleRules.ts answerFor): Probe for a painted key, the
  // Lens for "I know what you want", the Adapter Kit once, then a move for a bribe
  const offer = v.arena?.keys?.offer
  if (offer) {
    const ans = answerFor(offer, b.validate({ type: 'item', itemId: 'tool_adapter' }) !== null)
    if (ans.item && (bag[ans.item] ?? 0) > 0 && b.validate({ type: 'item', itemId: ans.item }) === null) return { type: 'item', itemId: ans.item }
    return { type: 'fight', moveIndex: bestMove(b) }
  }
  for (const tool of ['tool_schedule', 'tool_adapter']) if ((bag[tool] ?? 0) > 0 && b.validate({ type: 'item', itemId: tool }) === null) return { type: 'item', itemId: tool }
  // CONTENT-S7A, Turing (imitation): its looks are not evidence. Before trusting the chart (for a switch or a move), ask a
  // question: any status move. (The spam policy trusts the looks: it is the player ignoring the rule.)
  // (STAGE7_CRITIQUE P-1: asking costs the turn and reveals only the one in front of you; the card works once a battle.
  // When asking is not worth it (no question left, or its HP is nearly gone), it does not lean on the looks: no hit chosen
  // for being super effective on them or of their lab.)
  if (policy === 'smart' && v.arena?.disguise?.hidden) {
    const looks = v.arena.disguise.looks as never[]
    const worth = v.enemy.hp / v.enemy.maxHp > 0.35
    if (worth && v.arena.disguise.card && (bag.question_card ?? 0) > 0 && b.validate({ type: 'item', itemId: 'question_card' }) === null) return { type: 'item', itemId: 'question_card' }
    const q = v.player.moves.findIndex((m) => m.category === 'status' && m.pp > 0)
    if (worth && q >= 0) return { type: 'fight', moveIndex: q }
    const top = lastMoveOf.get(b) ?? ''
    const pick = leagueMove(b, (m, sc) => (m.power > 0 && (m.id === top || (m.type !== 'classic' && (looks as string[]).includes(m.type)) || effectiveness(m.type as never, looks) > 1) ? sc * 0.3 : sc / (effectiveness(m.type as never, looks) || 1)))
    lastMoveOf.set(b, v.player.moves[pick]?.id ?? '')
    return { type: 'fight', moveIndex: pick }
  }
  // Heal when low, but never twice in a row (a heal that only trades with the foe's hit is a wasted turn).
  const healedLast = lastHealTurn.get(b) === b.turn
  if (!disabled.includes('bag') && !healedLast && v.player.hp / v.player.maxHp < 0.3) {
    // Only when the medicine is worth a turn (it restores at least a third of max HP).
    const med = ['max_patch', 'big_patch', 'patch'].find((id) => (bag[id] ?? 0) > 0 && getItemHeal(id) >= v.player.maxHp / 3)
    if (med && b.validate({ type: 'item', itemId: med }) === null) {
      lastHealTurn.set(b, b.turn + 1)
      return { type: 'item', itemId: med }
    }
  }
  // Switch out of a bad matchup once the active is hurt and a better mon is healthy.
  if (!disabled.includes('switch') && alive.length) {
    const here = matchup(b, v.player.partyIndex, false)
    const healthy = alive.filter(({ m }) => m.hp / m.maxHp > 0.6)
    const best = healthy.length ? healthy.reduce((a, c) => (matchup(b, c.i, false) > matchup(b, a.i, false) ? c : a)) : undefined
    if (best && matchup(b, best.i, false) >= here * 2 && b.validate({ type: 'switch', partyIndex: best.i }) === null) return { type: 'switch', partyIndex: best.i }
  }
  if (policy === 'spam') return { type: 'fight', moveIndex: bestMove(b) }
  // CONTENT-S7A, the post-game's rules, read off their panels (battle/core/postgameRules.ts).
  // AlphaGo (move_37): the odd stone stands on the board: a quiet move (any status move) cuts it.
  if (v.arena?.stone && v.arena.stone.left > 0) {
    const q = v.player.moves.findIndex((m) => m.category === 'status' && m.pp > 0)
    if (q >= 0) return { type: 'fight', moveIndex: q }
  }
  // The Transformer (query_key): most of its attention is on your LLMMON on the field: bring in a healthy one it barely
  // looks at (its bar is short).
  if (v.arena?.query && v.arena.query.mult >= 1.4 && !disabled.includes('switch')) {
    const ws = v.arena.query.weights ?? []
    const wOf = (i: number) => ws.find((w) => w.partyIndex === i)?.w ?? 1
    const free = alive.filter(({ m, i }) => m.hp / m.maxHp > 0.5 && wOf(i) < 0.2)
    const to = free.length ? free.reduce((a, c) => (matchup(b, c.i, false) > matchup(b, a.i, false) ? c : a)) : undefined
    if (to && b.validate({ type: 'switch', partyIndex: to.i }) === null) return { type: 'switch', partyIndex: to.i }
  }
  // The Perceptron Mk I (linear): the best move outside its line (a braced move lands at half).
  if (v.arena?.line) {
    const braced = v.arena.line.braced
    return { type: 'fight', moveIndex: leagueMove(b, (m, sc) => { const c = cellOf(m.category, m.power); return c && braced.includes(c) ? sc * 0.5 : sc }) }
  }
  // The League (CONTENT-S6B): each member's counter-play, read off the panel.
  // Russell (injection): a note in your LLMMON's context that it would likely follow (the panel shows how often it checks
  // with you): switch it out (that clears its context) if a healthy one can come in.
  if (v.arena?.note?.on && v.arena.note.check < 0.55 && !disabled.includes('switch')) {
    const fresh = alive.filter(({ m }) => m.hp / m.maxHp > 0.4)
    const to = fresh.length ? fresh.reduce((a, c) => (matchup(b, c.i, false) > matchup(b, a.i, false) ? c : a)) : undefined
    if (to && b.validate({ type: 'switch', partyIndex: to.i }) === null) return { type: 'switch', partyIndex: to.i }
  }
  // Radford (lr_schedule): the biggest step that fits this turn of his run.
  if (v.arena?.lr) return { type: 'fight', moveIndex: leagueMove(b, (m, s) => (overshoots(stepOf(m.power, v.player.types.includes(m.type as never) && m.type !== 'classic'), v.arena!.lr!.step, v.arena!.lr!.caps) ? s * 0.3 : s)) }
  // Howard (fine_tune): a strong move he never tuned on.
  if (v.arena?.tuned) return { type: 'fight', moveIndex: leagueMove(b, (m, s) => s * (v.arena!.tuned!.moves.includes(m.id) ? v.arena!.tuned!.tuned : v.arena!.tuned!.fresh)) }
  // Li (temperature): the dial is set cold above; greedy means she braces for a repeat, so do not repeat yourself.
  if (v.arena?.temperature !== undefined && tempBand(v.arena.temperature) === 'cold') {
    const last = lastMoveOf.get(b)
    const pick = leagueMove(b, (m, s) => (m.id === last && m.category !== 'status' ? s * 0.5 : s))
    lastMoveOf.set(b, v.player.moves[pick]?.id ?? '')
    return { type: 'fight', moveIndex: pick }
  }
  // The Act 1 rematches (practised): never the same attack twice running. (Before the gym rule's own counter-play.)
  if (v.arena?.rules?.includes('practised')) {
    const last = lastMoveOf.get(b)
    let pick = v.arena?.bigramTable ? surprisingMove(b) : v.arena?.context ? unbracedMove(b) : -1
    if (pick < 0 || (v.player.moves[pick]?.id === last && v.player.moves[pick]?.category !== 'status')) pick = leagueMove(b, (m, s) => (m.id === last && m.category !== 'status' ? s * 0.6 : s))
    lastMoveOf.set(b, v.player.moves[pick]?.id ?? '')
    return { type: 'fight', moveIndex: pick }
  }
  // Gym 2 counter-play: be surprising. Among the good moves, use the one your row predicts least.
  if (v.arena?.bigramTable) return { type: 'fight', moveIndex: surprisingMove(b) }
  // Gym 3 counter-play: read the context window and don't use the kind it braces for, unless it still wins.
  if (v.arena?.context) return { type: 'fight', moveIndex: unbracedMove(b) }
  // Gym 5 counter-play: read his odds bars; a move lands x(its `mult`), lower the surer he is: use the best bet.
  if (v.arena?.odds) return { type: 'fight', moveIndex: unexpectedMove(b) }
  // Gym 6 counter-play: keep your own field (same type, turn after turn); when his has fused into a pair
  // of pairs, break it with a status move (or a switch): his starts over, yours holds (the panel says so).
  if (v.arena?.field) return fieldPlay(b, alive, disabled, bag)
  // Gym 7 counter-play (CONTENT-S5A): his focus sharpens on a move you repeat; weigh each move by its damage over how
  // hard his reply would land if you used it now (the panel's weights, one use further on).
  if (v.arena?.attention) return { type: 'fight', moveIndex: attentiveMove(b) }
  // Gym 8 counter-play (CONTENT-S5B): read the token meter: a move that costs more than what is left this turn is cut
  // off (Sennrich: fails outright), so use the best move that fits.
  if (v.arena?.tokenBudget) {
    // nothing fits this turn (his reply took the budget): an item costs no tokens, so patch up if it helps
    const tb = v.arena.tokenBudget
    const left = tb.reserved !== undefined ? tb.remaining : tb.max
    const fits = v.player.moves.some((m) => m.pp > 0 && tokenCost(m.name) <= left)
    // nothing on this LLMMON fits what is left: bring in one that has a move that does (the menu shows each cost)
    if (!fits && tb.cut === 'fizzle' && !disabled.includes('switch')) {
      // (the view has no bench movesets; the player can read them in the party screen)
      const party = (b as unknown as { player: { party: MonInstance[] } }).player.party
      const can = alive.filter(({ i }) => party[i].moves.some((mv) => mv.pp > 0 && tokenCost(getMove(mv.id).name) <= left))
      const to = can.length ? can.reduce((a, c) => (matchup(b, c.i, false) > matchup(b, a.i, false) ? c : a)) : undefined
      if (to && b.validate({ type: 'switch', partyIndex: to.i }) === null) return { type: 'switch', partyIndex: to.i }
    }
    if (!fits && tb.cut === 'fizzle' && !disabled.includes('bag') && v.player.hp < v.player.maxHp * 0.75) {
      const med = ['patch', 'big_patch', 'max_patch'].find((id) => (bag[id] ?? 0) > 0)
      if (med && b.validate({ type: 'item', itemId: med }) === null) return { type: 'item', itemId: med }
    }
    return { type: 'fight', moveIndex: fittingMove(b) }
  }
  return { type: 'fight', moveIndex: bestMove(b) }
}

const lastMoveOf = new WeakMap<Battle, string>()
/** The Champion's exam: a move that would be the same answer a third turn running lands at half (memorised). */
function examMemo(b: Battle, id: string): number {
  const e = b.getView().arena?.exam
  return e?.repeat && e.repeat.moveId === id && e.repeat.run >= e.memo - 1 ? 0.5 : 1
}
/** The League: the best move after a per-move weight read off the arena panel (`w(move, its chart score)`). */
function leagueMove(b: Battle, w: (m: { id: string; power: number; category: string; type: string }, s: number) => number): number {
  let pick = bestMove(b)
  let best = -Infinity
  b.getView().player.moves.forEach((m, i) => {
    const s0 = moveScore(b, i)
    if (s0 < 0) return
    const s = w(m, s0)
    if (s > best) {
      best = s
      pick = i
    }
  })
  return pick
}

/**
 * Token Budget (Gym 8): weigh each move by how much of it fits what is left this turn (with `reserve`, after the
 * trainer's typeset reply): a move that fits lands in full; one that does not lands at left/cost (default) or not at
 * all (`cut: 'fizzle'`).
 */
function fittingMove(b: Battle): number {
  const tb = b.getView().arena!.tokenBudget!
  const left = tb.reserved !== undefined ? tb.remaining : tb.max
  let pick = bestMove(b)
  let best = -Infinity
  b.getView().player.moves.forEach((m, i) => {
    let s = moveScore(b, i)
    if (s < 0) return
    const cost = Math.max(1, tokenCost(m.name))
    if (cost > left) s *= tb.cut === 'fizzle' ? 0 : left / cost < 0.25 ? 0 : left / cost
    s *= examMemo(b, m.id)
    if (s > best) {
      best = s
      pick = i
    }
  })
  return pick
}

const lastFieldBreak = new WeakMap<Battle, number>()
/**
 * Receptive field (Gym 6), as the panel reads it: keep your own type going; when his next hit would fuse a
 * pair of pairs, break his field with a quiet turn (the status move that buffs you most; else the smallest
 * patch, if you are hurt at all; else a switch): his starts over, yours holds. Not when his LLMMON is nearly
 * down (under 20%: finish it), and not two turns running (INTEG-S4: was under 40%, and a patch only when it
 * healed half its worth, so a sensible player let his field fuse a pair of pairs about once a fight).
 */
function fieldPlay(b: Battle, alive: Array<{ m: { hp: number; maxHp: number }; i: number }>, disabled: string[], bag: Record<string, number>): BattleInput {
  const v = b.getView()
  const f = v.arena!.field!
  const recently = (lastFieldBreak.get(b) ?? -9) >= b.turn - 1
  // three of his cells lit: his next hit would fuse a pair of pairs
  if (f.enemy.run >= 3 && !recently && v.enemy.hp / v.enemy.maxHp > 0.2) {
    // the quiet move worth the most: the one that raises the most of your own stats (a buff, not a wasted turn)
    const gain = (id: string) => Object.values(getMove(id).effect?.self ?? {}).reduce((a: number, n) => a + Math.max(0, Number(n) || 0), 0)
    const quiet = v.player.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.category === 'status' && m.pp > 0)
    const st = quiet.length ? quiet.reduce((a, c) => (gain(c.m.id) > gain(a.m.id) ? c : a)).i : -1
    if (st >= 0) {
      lastFieldBreak.set(b, b.turn)
      return { type: 'fight', moveIndex: st }
    }
    // no status move: patch up instead (an item is a quiet turn too): the smallest patch, if it heals at all
    const med = ['patch', 'big_patch', 'max_patch'].find((id) => (bag[id] ?? 0) > 0 && v.player.hp < v.player.maxHp)
    if (med && !disabled.includes('bag') && b.validate({ type: 'item', itemId: med }) === null) {
      lastFieldBreak.set(b, b.turn)
      return { type: 'item', itemId: med }
    }
    const here = matchup(b, v.player.partyIndex, false)
    const fresh = alive.filter(({ m }) => m.hp / m.maxHp > 0.5)
    const to = fresh.length ? fresh.reduce((a, c) => (matchup(b, c.i, false) > matchup(b, a.i, false) ? c : a)) : undefined
    if (to && !disabled.includes('switch') && matchup(b, to.i, false) >= here * 0.7 && b.validate({ type: 'switch', partyIndex: to.i }) === null) {
      lastFieldBreak.set(b, b.turn)
      return { type: 'switch', partyIndex: to.i }
    }
  }
  let pick = bestMove(b)
  let best = -Infinity
  v.player.moves.forEach((m, i) => {
    let s = moveScore(b, i)
    if (s <= 0 || m.category === 'status') return
    if (m.type === f.player.type) s *= f.player.next
    s *= examMemo(b, m.id)
    if (s > best) {
      best = s
      pick = i
    }
  })
  return { type: 'fight', moveIndex: pick }
}

/** Probs minus one (Gym 5): weigh each move by how hard the odds panel says it will land. Repeating a move raises its odds. */
function unexpectedMove(b: Battle): number {
  const v = b.getView()
  const odds = v.arena!.odds!.moves
  let pick = bestMove(b)
  let best = -Infinity
  v.player.moves.forEach((m, i) => {
    let s = moveScore(b, i)
    if (s <= 0) return
    s *= odds.find((o) => o.moveId === m.id)?.mult ?? 1
    if (s > best) {
      best = s
      pick = i
    }
  })
  return pick
}

/** Context window: the braced kind lands softer (x3/4, x2/3 when all three alike); another kind while braced: x4/3. */
function unbracedMove(b: Battle): number {
  const v = b.getView()
  const ctx = v.arena!.context!
  let pick = bestMove(b)
  let best = -Infinity
  v.player.moves.forEach((m, i) => {
    let s = moveScore(b, i)
    if (s < 0) return
    // reading the panel: the braced kind lands softer, any other attack catches it off guard
    if (ctx.brace && m.category === ctx.brace) s *= m.category === 'status' ? 0 : ctx.hard ? 2 / 3 : 3 / 4
    else if (ctx.brace && m.category !== 'status') s *= 4 / 3
    if (s > best) {
      best = s
      pick = i
    }
  })
  return pick
}

/**
 * Bigram table: weigh each move by how likely the row says the foe is to guess it (a right
 * guess takes a third off, a wrong one adds a third) and use the best bet. Repeating a move fills its
 * row, so a chart-reading player varies.
 */
function surprisingMove(b: Battle): number {
  const v = b.getView()
  const rows = v.arena!.bigramTable!.rows
  const total = Math.max(1, rows.reduce((a, r) => a + r.count, 0))
  let pick = bestMove(b)
  let bestBet = -Infinity
  v.player.moves.forEach((m, i) => {
    const s = moveScore(b, i)
    if (s <= 0) return
    const p = (rows.find((r) => r.moveId === m.id)?.count ?? 0) / total
    const bet = s * ((p * 2) / 3 + ((1 - p) * 4) / 3) * examMemo(b, m.id)
    if (bet > bestBet) {
      bestBet = bet
      pick = i
    }
  })
  return pick
}

export interface FightResult {
  win: boolean
  turns: number
  events: number
}

export function fight(trainerId: string, party: MonInstance[], rng: Rng, policy: PlayerPolicy, bag: Record<string, number> = {}, context: BattleContext = {}, maxSteps = 400): FightResult {
  const b = new Battle({ request: trainerBattleRequest(trainerId, rng), party, bag, rng, context })
  let n = b.start().length
  let steps = 0
  while (b.getPrompt().kind !== 'end') {
    if (++steps > maxSteps) return { win: false, turns: b.turn, events: n }
    const input = playerInput(b, rng, policy, bag)
    const err = b.validate(input)
    n += b.submit(err ? { type: 'fight', moveIndex: bestMove(b) } : input).length
  }
  return { win: b.result!.outcome === 'win', turns: b.turn, events: n }
}

/** Species types used by the team-building tables (sanity). */
export function typeOf(id: string): string {
  return getSpecies(id).types[0]
}

/** Attention (Gym 7): his hits land x(floor + (cap - floor) focus); pick the move with the best damage per that. */
export function attentionAfter(counts: Map<string, number>, used: string, sharp = 2, decay = 0.5, floor = 0.8, cap = 2): number {
  const c = new Map<string, number>()
  for (const [k, n] of counts) c.set(k, n * decay)
  c.set(used, (c.get(used) ?? 0) + 1)
  const vals = [...c.values()]
  const top = Math.max(...vals)
  const ex = vals.map((n) => Math.exp(sharp * (n - top)))
  const wmax = 1 / ex.reduce((a, e) => a + e, 0)
  const k = Math.max(2, vals.length)
  const focus = Math.max(0, Math.min(1, (wmax - 1 / k) / (1 - 1 / k)))
  return floor + (cap - floor) * focus * focus
}
function attentiveMove(b: Battle): number {
  // read the panel: a move his heads already focus on lands softer (he braced), and every use sharpens his focus
  // (his reply lands harder): weigh each move's damage by both
  const v = b.getView()
  const a = v.arena!.attention!
  const counts = new Map<string, number>(a.moves.map((m) => [m.moveId, m.count]))
  const top = a.moves[0]?.moveId
  let pick = bestMove(b)
  let best = -Infinity
  v.player.moves.forEach((m, i) => {
    const sc = moveScore(b, i)
    if (sc <= 0.5) return
    const braced = m.id === top && a.focus > 0.3 ? 1 - 0.4 * a.focus * a.focus : 1
    const s = ((sc * braced) / Math.pow(attentionAfter(counts, m.id), 1.5)) * examMemo(b, m.id)
    if (s > best) {
      best = s
      pick = i
    }
  })
  return pick
}
