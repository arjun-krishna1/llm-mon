// The League's arena rules (CONTENT-S6B): Radford's lr_schedule, Howard's fine_tune (+ base_model's tuned moves), Li's
// temperature (cold preview and brace, hot hits), Russell's injection, the Champion's exam. One focused test each.

import { describe, expect, it } from 'vitest'
import type { BattleRequest, MonInstance } from '../../../types.ts'
import { Battle } from '../battle.ts'
import type { BattleEvent } from '../events.ts'
import { createMon } from '../mon.ts'
import { createRng, type Rng } from '../rng.ts'
import { EXAM, LR_CAPS, lrCap, lrPhase, overshoots, stepOf, tempBand, tunedOn } from '../leagueRules.ts'
import { trainerBattleRequest } from '../requests.ts'
import { getTrainer } from '../../../data/index.ts'

let seq = 1
const IV = { hp: 8, atk: 8, def: 8, spa: 8, spd: 8, spe: 8 }
const mon = (id: string, level: number, moves?: string[], extra: Partial<MonInstance> = {}): MonInstance => ({ ...createMon(id, level, createRng(seq++), { ivs: IV, moves }), ...extra })
const fixed = (v: number): Rng => ({ next: () => v })
const ofType = <T extends BattleEvent['type']>(events: BattleEvent[], type: T) => events.filter((e): e is Extract<BattleEvent, { type: T }> => e.type === type)
const texts = (events: BattleEvent[]) => ofType(events, 'text').map((e) => e.text)

function setup(player: MonInstance[], enemy: MonInstance[], arena: BattleRequest['arena'], rng: Rng = createRng(7), extra: Partial<BattleRequest> = {}) {
  const request: BattleRequest = { kind: 'trainer', enemyParty: enemy, trainer: { id: 't', name: 'Leader Test', sprite: 'x', loseText: 'ok', prize: 10 }, canRun: false, canCatch: false, background: 'gym', arena, aiTier: 'basic', aiRandomness: 0, ...extra }
  const battle = new Battle({ request, party: player, bag: {}, rng })
  const intro = battle.start()
  return { battle, intro }
}
const enemyHit = (ev: BattleEvent[]) => ofType(ev, 'damage').filter((d) => d.side === 'enemy' && d.source === 'move').reduce((a, d) => a + d.amount, 0)

describe('leagueRules helpers', () => {
  it('the schedule: warm-up caps, an open peak, then decay', () => {
    expect(lrCap(1)).toBe(LR_CAPS[0])
    expect(lrPhase(1)).toBe('warmup')
    expect(lrPhase(3)).toBe('peak')
    expect(lrPhase(5)).toBe('decay')
    expect(lrCap(99)).toBe(LR_CAPS[LR_CAPS.length - 1])
    expect(overshoots(90, 1)).toBe(true)
    expect(overshoots(76, 1)).toBe(true)
    expect(overshoots(75, 1)).toBe(false)
    // a lab's own move is a bigger step: Blank Infill (70) on a Zhipu LLMMON is 105
    expect(stepOf(70, true)).toBe(105)
    expect(stepOf(70, false)).toBe(70)
    expect(overshoots(150, 3)).toBe(false)
    expect(overshoots(0, 1)).toBe(false)
  })
  it('tunedOn: the strongest damaging moves; tempBand: three bands', () => {
    expect(tunedOn([{ id: 'a', power: 60, category: 'special' }, { id: 'b', power: 90, category: 'special' }, { id: 'c', power: 0, category: 'status' }, { id: 'd', power: 75, category: 'physical' }])).toEqual(['b', 'd'])
    expect([tempBand(0.2), tempBand(1), tempBand(1.8)]).toEqual(['cold', 'warm', 'hot'])
  })
  it('the exam asks six questions in lecture order (nanochat, not a lecture, last), each on the LLMMON named for it', () => {
    const lectures = EXAM.map((q) => q.lecture).filter((n) => n > 0)
    expect(lectures).toEqual([...lectures].sort((a, b) => a - b))
    expect(EXAM).toHaveLength(6)
    expect(EXAM.at(-1)).toMatchObject({ lecture: 0, species: 'nanochat', rule: { id: 'fine_tune' } })
    expect(getTrainer('champion_karpathy').party.map((m) => m.speciesId)).toEqual(EXAM.map((q) => q.species))
  })
})

describe('lr_schedule (Radford)', () => {
  it('a step bigger than the warm-up allows overshoots: half damage and a knock-back; a small step lands', () => {
    const big = setup([mon('glm_max', 60, ['multi_head'])], [mon('guardrail', 60, ['content_filter'])], [{ id: 'lr_schedule' }], fixed(0.5))
    const ev = big.battle.submit({ type: 'fight', moveIndex: 0 })
    expect(texts(ev).some((t) => /overshoots/.test(t))).toBe(true)
    expect(ofType(ev, 'damage').some((d) => d.side === 'player' && d.source === 'recoil')).toBe(true)
    const small = setup([mon('glm_max', 60, ['graph_paw'])], [mon('guardrail', 60, ['content_filter'])], [{ id: 'lr_schedule' }], fixed(0.5))
    const ev2 = small.battle.submit({ type: 'fight', moveIndex: 0 })
    expect(texts(ev2).some((t) => /overshoots/.test(t))).toBe(false)
    expect(enemyHit(ev2)).toBeGreaterThan(0)
  })
  it('his team keeps to the schedule: small steps in the warm-up, the big move at the peak', () => {
    const { battle, intro } = setup([mon('guardrail', 70, ['content_filter'])], [mon('gpt_2', 60, ['autocomplete', 'loss_spike'])], [{ id: 'lr_schedule' }], createRng(3))
    expect(ofType(intro, 'arena_lr')[0].lr).toMatchObject({ step: 1, phase: 'warmup' })
    const used: string[] = []
    for (let i = 0; i < 4; i++) used.push(ofType(battle.submit({ type: 'fight', moveIndex: 0 }), 'move_used').find((e) => e.side === 'enemy')!.moveId)
    expect(used.slice(0, 2)).toEqual(['autocomplete', 'autocomplete'])
    expect(used[2]).toBe('loss_spike')
    expect(battle.getView().arena?.lr).toMatchObject({ step: 5, phase: 'decay' })
  })
})

describe('fine_tune (Howard)', () => {
  it('his adapters were tuned on your two strongest moves: those land softer, the rest harder', () => {
    const party = () => [mon('glm_max', 60, ['multi_head', 'blank_infill', 'embed'])]
    const a = setup(party(), [mon('guardrail', 70, ['content_filter'])], [{ id: 'fine_tune' }], fixed(0.5))
    // (Blank Infill is Zhipu's own: with the same-type bonus it is GLM Max's strongest)
    expect(a.battle.getView().arena?.tuned?.moves).toEqual(['blank_infill', 'multi_head'])
    expect(texts(a.intro).some((t) => /tuned on GLM Max's Blank Infill and Multi-Head/.test(t))).toBe(true)
    const tuned = enemyHit(a.battle.submit({ type: 'fight', moveIndex: 1 })) // Blank Infill (70), tuned
    const b = setup(party(), [mon('guardrail', 70, ['content_filter'])], [], fixed(0.5))
    const plain = enemyHit(b.battle.submit({ type: 'fight', moveIndex: 1 }))
    expect(tuned).toBeLessThan(plain * 0.7)
    const c = setup(party(), [mon('guardrail', 70, ['content_filter'])], [{ id: 'fine_tune' }], fixed(0.5))
    const fresh = enemyHit(c.battle.submit({ type: 'fight', moveIndex: 2 })) // Embed, never tuned on
    const d = setup(party(), [mon('guardrail', 70, ['content_filter'])], [], fixed(0.5))
    expect(fresh).toBeGreaterThan(enemyHit(d.battle.submit({ type: 'fight', moveIndex: 2 })))
  })
  it('base_model with `moves`: the tuned form gets the moves given', () => {
    const { battle } = setup([mon('guardrail', 70, ['content_filter'])], [mon('awd_lstm', 50), mon('lora', 50)], [{ id: 'base_model', params: { to: 'ulmfit', turn: 2, hpFraction: 0, moves: ['seq2seq', 'next_token'] } }])
    battle.submit({ type: 'fight', moveIndex: 0 })
    const ev = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(ofType(ev, 'form_change')[0]).toMatchObject({ to: 'ulmfit' })
    expect(battle.getView().enemy.moves.map((m) => m.id)).toEqual(['seq2seq', 'next_token'])
  })
})

describe('temperature, Li (preview, brace, hot)', () => {
  const arena = [{ id: 'temperature', params: { value: 1.6, preview: true, brace: 0.5, hot: 1.25 } }]
  it('cold: her reply is chosen first and shown, and it is the one she uses', () => {
    const { battle } = setup([mon('glm_max', 60, ['embed', 'analogy'])], [mon('vgg', 60, ['convolve', 'max_pool'])], arena)
    const ev = battle.submit({ type: 'set_temperature', value: 0.2 })
    const pv = ofType(ev, 'arena_preview')[0]
    expect(pv.band).toBe('cold')
    expect(battle.getView().arena?.preview?.moveId).toBe(pv.moveId)
    const t = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(ofType(t, 'move_used').find((e) => e.side === 'enemy')?.moveId).toBe(pv.moveId)
    // warm again: nothing planned
    const w = battle.submit({ type: 'set_temperature', value: 1 })
    expect(ofType(w, 'arena_preview').at(-1)?.moveId ?? null).toBe(null)
    expect(battle.getView().arena?.preview?.moveId).toBe(null)
  })
  it('cold: a repeat of your last move is braced for; hot: her hits land harder', () => {
    const { battle } = setup([mon('glm_max', 60, ['embed', 'analogy'])], [mon('guardrail', 80, ['content_filter'])], arena, fixed(0.5))
    battle.submit({ type: 'set_temperature', value: 0.2 })
    const first = enemyHit(battle.submit({ type: 'fight', moveIndex: 0 }))
    const again = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(texts(again).some((t) => /expected Embed again and braced/.test(t))).toBe(true)
    expect(enemyHit(again)).toBeLessThan(first * 0.7)
    const hot = setup([mon('guardrail', 80, ['content_filter'])], [mon('vgg', 60, ['convolve'])], [{ id: 'temperature', params: { value: 1.3, hot: 1.5 } }], fixed(0.1))
    const warm = setup([mon('guardrail', 80, ['content_filter'])], [mon('vgg', 60, ['convolve'])], [{ id: 'temperature', params: { value: 1, hot: 1.5 } }], fixed(0.1))
    const dmg = (b: Battle) => ofType(b.submit({ type: 'fight', moveIndex: 0 }), 'damage').filter((d) => d.side === 'player').reduce((a, d) => a + d.amount, 0)
    expect(dmg(hot.battle)).toBeGreaterThan(dmg(warm.battle))
  })
})

describe('injection (Russell)', () => {
  it('a note in your LLMMON\'s context: without the bond to check with you, it turns its best move on itself', () => {
    const { battle } = setup([mon('glm_max', 60, ['embed', 'multi_head'], { bond: 0 }), mon('kimi', 60)], [mon('classifier', 60, ['injected_note', 'reward_model'])], [{ id: 'injection' }], createRng(5))
    const t1 = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(ofType(t1, 'arena_note')[0]).toMatchObject({ on: true })
    expect(battle.getView().arena?.note?.on).toBe(true)
    const t2 = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(ofType(t2, 'obedience_check')[0].passed).toBe(false)
    expect(ofType(t2, 'damage').some((d) => d.side === 'player' && d.source === 'hallucination')).toBe(true)
    expect(texts(t2).some((t) => /turns Multi-Head on itself/.test(t))).toBe(true)
    // the note stays in its context until it leaves the field
    expect(battle.getView().arena?.note?.on).toBe(true)
  })
  it('switching clears the context; a fully bonded LLMMON checks with you first more often', () => {
    const s = setup([mon('glm_max', 60, ['embed'], { bond: 0 }), mon('kimi', 60)], [mon('classifier', 60, ['injected_note', 'reward_model'])], [{ id: 'injection' }], createRng(5))
    s.battle.submit({ type: 'fight', moveIndex: 0 })
    const sw = s.battle.submit({ type: 'switch', partyIndex: 1 })
    expect(texts(sw).some((t) => /context is cleared/.test(t))).toBe(true)
    expect(s.battle.getView().arena?.note?.on).toBe(false)
    const passes = (bond: number) => {
      let n = 0
      for (let k = 0; k < 40; k++) {
        const b = setup([mon('glm_max', 60, ['embed'], { bond })], [mon('classifier', 60, ['injected_note', 'reward_model'])], [{ id: 'injection' }], createRng(100 + k))
        b.battle.submit({ type: 'fight', moveIndex: 0 })
        const ev = b.battle.submit({ type: 'fight', moveIndex: 0 })
        if (ofType(ev, 'obedience_check')[0]?.passed) n++
      }
      return n
    }
    expect(passes(255)).toBeGreaterThan(passes(0) + 10)
  })
})

describe('exam (the Champion)', () => {
  it('each LLMMON of his carries its own question: the rule in force changes as they come out', () => {
    const rules = EXAM.map((q) => q.rule)
    const meta = EXAM.map((q) => ({ lecture: q.lecture, title: q.title }))
    const enemy = EXAM.map(() => mon('perceptron', 5, ['fire_neuron']))
    const { battle, intro } = setup([mon('glm_max', 80, ['multi_head'])], enemy, [{ id: 'exam', params: { rules, meta } }], createRng(2))
    expect(ofType(intro, 'arena_exam')[0].exam).toMatchObject({ q: 1, of: 6, lecture: 1, ruleId: 'gradient_descent' })
    expect(ofType(intro, 'arena_loss')[0]).toMatchObject({ side: 'enemy', value: 3, max: 3 })
    expect(battle.getView().arena?.rules).toContain('gradient_descent')
    const seen: string[] = ['gradient_descent']
    const log: BattleEvent[] = []
    for (let i = 0; i < 40 && battle.getPrompt().kind !== 'end'; i++) {
      const p = battle.getPrompt()
      const ev = battle.submit(p.kind === 'learn_move' ? { type: 'learn_move', forgetSlot: null } : p.kind === 'evolve' ? { type: 'evolve', accept: false } : { type: 'fight', moveIndex: 0 })
      log.push(...ev)
      for (const e of ofType(ev, 'arena_exam')) seen.push(e.exam.ruleId)
    }
    expect(seen).toEqual(EXAM.map((q) => q.rule.id))
    expect(battle.result?.outcome).toBe('win')
    // the last question (no lecture): announced without one, and its adapter is put on your LLMMON
    const all = texts(log)
    expect(all.some((t) => /^Question 6 of 6: NANOCHAT\./.test(t))).toBe(true)
    expect(all.some((t) => /was tuned on GLM Max's Multi-Head/.test(t))).toBe(true)
  })
  it('the Champion and the Frontier Four are on the League rules in the trainer data', () => {
    expect(getTrainer('champion_karpathy').arena?.[0].id).toBe('exam')
    expect(trainerBattleRequest('league_radford', createRng(1)).arena?.some((r) => r.id === 'lr_schedule')).toBe(true)
    expect(trainerBattleRequest('league_howard', createRng(1)).arena?.some((r) => r.id === 'fine_tune')).toBe(true)
    expect(trainerBattleRequest('league_li', createRng(1)).arena?.some((r) => r.id === 'temperature')).toBe(true)
    expect(trainerBattleRequest('league_russell', createRng(1)).arena?.some((r) => r.id === 'injection')).toBe(true)
  })
})
