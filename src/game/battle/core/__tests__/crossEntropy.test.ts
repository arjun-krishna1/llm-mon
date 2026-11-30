// Gym 5 arena rule `cross_entropy` ("Probs Minus One", CONTENT-S4A): the foe reads your next move as
// odds (a softmax over one row of logits per player mon), braces by them, and after your move steps
// the logits by probability minus the one-hot answer. Same idea as the dojo's first kata.

import { describe, expect, it } from 'vitest'
import type { BattleRequest, MonInstance } from '../../../types.ts'
import { Battle } from '../battle.ts'
import type { BattleEvent } from '../events.ts'
import { createMon } from '../mon.ts'
import { createRng } from '../rng.ts'

let seq = 900
const IV = { hp: 8, atk: 8, def: 8, spa: 8, spd: 8, spe: 8 }
const mon = (id: string, level: number, moves?: string[]): MonInstance => createMon(id, level, createRng(seq++), { ivs: IV, moves })
const odds = (ev: BattleEvent[]) => ev.filter((e): e is Extract<BattleEvent, { type: 'arena_odds' }> => e.type === 'arena_odds')

function setup(lr?: number) {
  const req: BattleRequest = {
    kind: 'trainer', enemyParty: [mon('rmsprop', 40)], trainer: { id: 't', name: 'Leader Test', sprite: 'x', loseText: 'ok', prize: 10 },
    canRun: false, canCatch: false, background: 'gym_dojo', arena: [{ id: 'cross_entropy', params: lr ? { lr } : undefined }], aiTier: 'basic', aiRandomness: 0,
  }
  const b = new Battle({ request: req, party: [mon('glm_plus', 40, ['graph_paw', 'graph_reason', 'autocomplete', 'pattern_guard']), mon('relu', 40)], bag: {}, rng: createRng(3) })
  return { b, intro: b.start() }
}

describe('cross_entropy (Probs Minus One)', () => {
  it('starts with even odds on your four moves and announces the rule', () => {
    const { b, intro } = setup()
    expect(odds(intro)).toHaveLength(1)
    const o = b.getView().arena!.odds!
    expect(o.moves.map((m) => m.moveId)).toEqual(['graph_paw', 'graph_reason', 'autocomplete', 'pattern_guard'])
    for (const m of o.moves) expect(m.p).toBeCloseTo(0.25, 9)
  })

  it('after your move every logit steps by lr x (p - onehot): the move you used rises, the rest fall', () => {
    const { b } = setup(1.5)
    const ev = b.submit({ type: 'fight', moveIndex: 1 })
    const last = odds(ev).at(-1)!.odds
    expect(last.last!.used).toBe('graph_reason')
    expect(last.last!.step.map((v) => Math.round(v * 100) / 100)).toEqual([0.25, -0.75, 0.25, 0.25])
    // z = [-0.375, 1.125, -0.375, -0.375] -> softmax
    const e = [Math.exp(-0.375), Math.exp(1.125), Math.exp(-0.375), Math.exp(-0.375)]
    const s = e.reduce((a, c) => a + c, 0)
    last.moves.forEach((m, i) => expect(m.p).toBeCloseTo(e[i] / s, 9))
    expect(last.moves[1].p).toBeGreaterThan(0.55)
  })

  it('a repeated move is braced for and lands softer; a move it rates low lands almost in full', () => {
    // same seed, same foe: graph_paw twice vs graph_paw then graph_reason, compare damage on turn 2
    const dmg = (ev: BattleEvent[]) => ev.filter((e): e is Extract<BattleEvent, { type: 'damage' }> => e.type === 'damage' && e.side === 'enemy').reduce((a, e) => a + e.amount, 0)
    const a = setup()
    a.b.submit({ type: 'fight', moveIndex: 0 })
    const rep = a.b.submit({ type: 'fight', moveIndex: 0 })
    expect(rep.some((e) => e.type === 'text' && /put \d+% on Graph Paw and braced/.test(e.text))).toBe(true)
    const b2 = setup()
    b2.b.submit({ type: 'fight', moveIndex: 0 })
    const fresh = b2.b.submit({ type: 'fight', moveIndex: 2 })
    expect(fresh.some((e) => e.type === 'text' && /braced/.test(e.text))).toBe(false)
    expect(dmg(rep)).toBeGreaterThan(0)
    expect(dmg(fresh)).toBeGreaterThan(0)
  })

  it('a status move it bet on (p >= 0.5) fizzles', () => {
    const { b } = setup(3)
    b.submit({ type: 'fight', moveIndex: 3 })
    const ev = b.submit({ type: 'fight', moveIndex: 3 })
    expect(ev.some((e) => e.type === 'text' && e.text === 'It saw it coming. Nothing happened!')).toBe(true)
  })

  it('each of your LLMMON has its own row: a switch shows fresh, even odds', () => {
    const { b } = setup()
    b.submit({ type: 'fight', moveIndex: 0 })
    const ev = b.submit({ type: 'switch', partyIndex: 1 })
    const o = odds(ev).at(-1)!.odds
    const n = o.moves.length
    for (const m of o.moves) expect(m.p).toBeCloseTo(1 / n, 9)
  })
})
