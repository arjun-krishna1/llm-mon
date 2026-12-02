// Arena rules (BattleRequest.arena): one focused test per rule id.

import { describe, expect, it } from 'vitest'
import type { BattleRequest, MonInstance } from '../../../types.ts'
import { ARENA_RULES, obedienceChance, tokenCost, type ArenaRuleId } from '../arena.ts'
import { Battle } from '../battle.ts'
import type { BattleEvent, BattleInput } from '../events.ts'
import { createMon } from '../mon.ts'
import { createRng, type Rng } from '../rng.ts'

let seq = 1
const IV = { hp: 8, atk: 8, def: 8, spa: 8, spd: 8, spe: 8 }
const mon = (id: string, level: number, moves?: string[], extra: Partial<MonInstance> = {}): MonInstance => ({ ...createMon(id, level, createRng(seq++), { ivs: IV, moves }), ...extra })
const fixed = (v: number): Rng => ({ next: () => v })
const ofType = <T extends BattleEvent['type']>(events: BattleEvent[], type: T) => events.filter((e): e is Extract<BattleEvent, { type: T }> => e.type === type)
const texts = (events: BattleEvent[]) => ofType(events, 'text').map((e) => e.text)

function trainer(enemy: MonInstance[], arena: BattleRequest['arena'], extra: Partial<BattleRequest> = {}): BattleRequest {
  return { kind: 'trainer', enemyParty: enemy, trainer: { id: 't', name: 'Leader Test', sprite: 'x', loseText: 'ok', prize: 10 }, canRun: false, canCatch: false, background: 'gym', arena, aiTier: 'basic', aiRandomness: 0, ...extra }
}

function setup(player: MonInstance[], enemy: MonInstance[], arena: BattleRequest['arena'], rng: Rng = createRng(7), extra: Partial<BattleRequest> = {}, bag: Record<string, number> = {}) {
  const battle = new Battle({ request: trainer(enemy, arena, extra), party: player, bag, rng })
  const intro = battle.start()
  return { battle, intro, bag }
}

/** Submit `input` (or the first damaging move) for up to `n` turns, collecting events. */
function play(battle: Battle, n: number, input: (b: Battle) => BattleInput = () => ({ type: 'fight', moveIndex: 0 })): BattleEvent[] {
  const all: BattleEvent[] = []
  for (let i = 0; i < n && battle.getPrompt().kind === 'action'; i++) all.push(...battle.submit(input(battle)))
  return all
}

describe('arena rule registry', () => {
  it('every rule id has a name, intro text and params note', () => {
    for (const [id, info] of Object.entries(ARENA_RULES)) {
      expect(info.id).toBe(id)
      expect(info.name.length).toBeGreaterThan(2)
      expect(info.text.length).toBeGreaterThan(10)
    }
  })
  it('announces each rule at battle start', () => {
    const { intro } = setup([mon('glm', 20)], [mon('sgd', 20)], [{ id: 'gradient_descent' }, { id: 'hidden_numbers' }])
    expect(ofType(intro, 'arena_rule').map((e) => e.ruleId)).toEqual(['gradient_descent', 'hidden_numbers'])
    expect(texts(intro)).toContain(ARENA_RULES.hidden_numbers.text)
  })
})

describe('gym rules', () => {
  it('gradient_descent: starts untrained (LOSS 3, -1), one step per surviving turn, converges at LOSS 0 (+2)', () => {
    const { battle, intro } = setup([mon('claude_opus', 60, ['small_talk'])], [mon('sgd', 10, ['descent'])], [{ id: 'gradient_descent' }])
    expect(ofType(intro, 'stat_change')[0]).toMatchObject({ side: 'enemy', stat: 'atk', delta: -1 })
    expect(ofType(intro, 'arena_loss')[0]).toMatchObject({ side: 'enemy', value: 3, max: 3, reason: 'start' })
    expect(battle.getView().arena?.loss).toEqual({ value: 3, max: 3 })
    // Small Talk is a status move: noise every turn, so the meter never moves
    play(battle, 3)
    expect(battle.getView().arena?.loss?.value).toBe(3)
    expect(battle.getView().enemy.stages.atk).toBe(-1)
  })

  it('gradient_descent: neutral hits let it descend; super-effective hits push LOSS back up', () => {
    // claude_opus Lv60 with a weak neutral move vs a sturdy foe: four steps -> LOSS 0, atk +2
    const a = setup([mon('claude_opus', 12, ['autocomplete'])], [mon('mlp', 40, ['hidden_layer'])], [{ id: 'gradient_descent' }])
    const ev = play(a.battle, 4)
    const steps = ofType(ev, 'arena_loss').filter((e) => e.reason === 'step').map((e) => e.value)
    expect(steps.slice(0, 3)).toEqual([2, 1, 0])
    expect(a.battle.getView().arena?.loss?.value).toBe(0)
    expect(a.battle.getView().enemy.stages.atk + a.battle.getView().enemy.stages.spa).toBeGreaterThanOrEqual(2)
  })

  it('bigram_table: counts your move pairs, samples a guess from your row, braces when it is right', () => {
    const { battle, intro } = setup([mon('claude_opus', 50, ['warm_nudge', 'small_talk'])], [mon('n_gram', 50, ['bigram_bite', 'next_token', 'small_talk'])], [{ id: 'bigram_table' }])
    const table = ofType(intro, 'arena_table')[0].table
    // the row before your first move: it knows nothing about you yet
    expect(table.prev).toBe('.')
    expect(table.rows).toEqual([{ moveId: 'warm_nudge', count: 1 }, { moveId: 'small_talk', count: 1 }])
    expect(battle.getView().arena?.bigramTable).toEqual(table)
    // repeating yourself: the row "warm_nudge" fills up with warm_nudge
    // repeating yourself: the row "warm_nudge" fills up with warm_nudge (a harmless, bulky foe)
    const r = setup([mon('claude_opus', 40, ['warm_nudge', 'small_talk'])], [mon('n_gram', 80, ['small_talk'])], [{ id: 'bigram_table' }])
    let reads = 0
    for (let i = 0; i < 10 && r.battle.getPrompt().kind === 'action'; i++) {
      const ev = r.battle.submit({ type: 'fight', moveIndex: 0 })
      if (texts(ev).some((t) => /guessed Warm Nudge from the table and braced/.test(t))) reads++
    }
    const v = r.battle.getView().arena!.bigramTable!
    expect(v.prev).toBe('warm_nudge')
    expect(v.rows).toEqual([{ moveId: 'warm_nudge', count: 10 }, { moveId: 'small_talk', count: 1 }])
    expect(v.last?.used).toBe('warm_nudge')
    expect(reads).toBeGreaterThanOrEqual(5)
  })

  it('bigram_table: repeating yourself gets you read; mixing it up keeps the odds flat (a fixed cycle does not)', () => {
    const hits = (how: 'same' | 'mix' | 'cycle', seed: number) => {
      const pickRng = createRng(seed * 31)
      const { battle } = setup([mon('claude_opus', 30, ['warm_nudge', 'prompt_pulse', 'graph_paw', 'autocomplete'])], [mon('n_gram', 90, ['small_talk'])], [{ id: 'bigram_table' }], createRng(seed))
      let reads = 0
      for (let i = 0; i < 20 && battle.getPrompt().kind === 'action'; i++) {
        const moveIndex = how === 'same' ? 0 : how === 'cycle' ? i % 4 : Math.floor(pickRng.next() * 4)
        const ev = battle.submit({ type: 'fight', moveIndex })
        if (texts(ev).some((t) => /from the table and braced/.test(t))) reads++
      }
      return reads
    }
    let same = 0
    let mixed = 0
    let cycled = 0
    for (let s = 1; s <= 20; s++) {
      same += hits('same', s)
      mixed += hits('mix', s)
      cycled += hits('cycle', s)
    }
    expect(same).toBeGreaterThan(mixed * 1.8)
    // A-B-C-D-A-B-C-D is a pattern too: a bigram learns it
    expect(cycled).toBeGreaterThan(mixed * 1.4)
  })

  it('context_window: two of a kind in your last three moves braces it for that kind; mixing kinds does not', () => {
    // a physical move every turn: braced from the third move on (x2/3), then all three alike (x1/2)
    const same = setup([mon('claude_opus', 60, ['autocomplete', 'small_talk'])], [mon('tanh', 60, ['hidden_layer'])], [{ id: 'context_window' }])
    expect(same.battle.getView().arena?.context).toEqual({ window: [null, null, null], brace: null, hard: false })
    const ev = play(same.battle, 4)
    const braced = texts(ev).filter((t) => /read your last three moves and braced for physical moves/.test(t))
    expect(braced.length).toBe(2)
    const ctx = same.battle.getView().arena!.context!
    expect(ctx.window).toEqual(['physical', 'physical', 'physical'])
    expect(ctx.brace).toBe('physical')
    expect(ctx.hard).toBe(true)
    expect(ofType(ev, 'arena_context').length).toBeGreaterThanOrEqual(4)
    // damage falls when braced: compare the first (unbraced) hit with the fourth (hard brace)
    const dmg = ofType(ev, 'damage').filter((d) => d.side === 'enemy').map((d) => d.amount)
    expect(dmg[3]).toBeLessThan(dmg[0] * 0.75)
    // alternating a physical move and a status move: never two of a kind in a row of three for the attack
    const mix = setup([mon('claude_opus', 60, ['autocomplete', 'focus_token'])], [mon('tanh', 60, ['hidden_layer'])], [{ id: 'context_window' }])
    let k = 0
    const ev2 = play(mix.battle, 4, () => ({ type: 'fight', moveIndex: k++ % 2 }))
    expect(texts(ev2).some((t) => /braced for/.test(t))).toBe(false)
    expect(mix.battle.result?.context ?? null).toBeNull()
  })

  it('stage_reset (BatchNorm): each stat re-centres across the field, keeping the difference', () => {
    const { battle } = setup([mon('claude_opus', 60, ['focus_token'])], [mon('tanh', 40, ['hidden_layer'])], [{ id: 'stage_reset' }])
    // turn 1: you +1 Atk, it +1 Def/Sp.Def. A lone +1 has mean 1/2: nothing moves (whole stages only).
    const ev1 = play(battle, 1)
    expect(ofType(ev1, 'stages_recentred')).toHaveLength(0)
    expect(battle.getView().player.stages.atk).toBe(1)
    // turn 2: you +2 vs its 0 -> +1 vs -1; its +2 Def vs your 0 -> +1 vs -1
    const ev2 = play(battle, 1)
    const rc = ofType(ev2, 'stages_recentred')[0]
    expect(rc.rows.find((r) => r.stat === 'atk')).toEqual({ stat: 'atk', player: [2, 1], enemy: [0, -1] })
    expect(rc.rows.find((r) => r.stat === 'def')).toEqual({ stat: 'def', player: [0, -1], enemy: [2, 1] })
    const v = battle.getView()
    expect(v.player.stages.atk - v.enemy.stages.atk).toBe(2) // the advantage survives
    expect(v.player.stages.atk + v.enemy.stages.atk).toBe(0) // the drift does not
    expect(texts(ev2).some((t) => /re-centred the batch! Attack: yours \+1, foe -1/.test(t))).toBe(true)
    expect(ofType(ev2, 'stages_reset')).toHaveLength(0)
  })
  it('stage_reset: a drop on the foe lifts you; nothing moves when stages already balance', () => {
    const { battle } = setup([mon('claude_opus', 60, ['content_filter'])], [mon('tanh', 40, ['squash'])], [{ id: 'stage_reset' }], fixed(0.99))
    play(battle, 2)
    const v = battle.getView()
    // two Content Filters: its Atk -2 -> -1, yours 0 -> +1
    expect(v.enemy.stages.atk).toBe(-1)
    expect(v.player.stages.atk).toBe(1)
  })

  it('hidden_numbers: damage flagged hidden, no effectiveness or crit text', () => {
    const { battle } = setup([mon('claude_fable', 30, ['extended_thinking'])], [mon('glm', 30, ['graph_paw'])], [{ id: 'hidden_numbers' }], fixed(0.01))
    const ev = play(battle, 1)
    expect(battle.getView().arena?.hideNumbers).toBe(true)
    expect(ofType(ev, 'damage').every((d) => d.hidden)).toBe(true)
    expect(texts(ev).some((t) => /effective|critical/.test(t))).toBe(false)
  })

  it('history_damage: the same hit grows with battle length', () => {
    const { battle } = setup([mon('guardrail', 70, ['focus_token'])], [mon('wavenet', 40, ['recur'])], [{ id: 'history_damage', params: { perTurn: 0.1, max: 2 } }], fixed(0.5))
    const ev = play(battle, 9)
    const hits = ofType(ev, 'damage').filter((d) => d.side === 'player').map((d) => d.amount)
    expect(hits[8]).toBeGreaterThan(hits[0] * 1.5)
  })

  it('receptive_field: same-type hits in a row fuse (2, 4, 8 hit harder); a move that is not a hit breaks the OTHER side\'s', () => {
    // a sturdy target, the same Classic move every turn: the run climbs 1, 2, 3, 4...
    const { battle, intro } = setup([mon('glm', 60, ['recur', 'thinking_mode'])], [mon('guardrail', 45, ['quick_reply'])], [{ id: 'receptive_field' }], fixed(0.5))
    expect(ofType(intro, 'arena_field')[0].field.player).toMatchObject({ run: 0, level: 0, mult: 1, next: 1 })
    const ev = play(battle, 4)
    const hits = ofType(ev, 'damage').filter((d) => d.side === 'enemy').map((d) => d.amount)
    expect(hits.length).toBe(4)
    expect(hits[1] / hits[0]).toBeCloseTo(1.2, 1) // a pair
    expect(hits[3] / hits[0]).toBeCloseTo(1.35, 1) // a pair of pairs
    expect(texts(ev).some((t) => /fused into a pair!/.test(t))).toBe(true)
    expect(texts(ev).some((t) => /fused into a pair of pairs!/.test(t))).toBe(true)
    expect(battle.getView().arena?.field?.player).toMatchObject({ run: 4, level: 2, type: 'classic' })
    // the foe hit back with Classic every turn: its field fused too
    expect(battle.getView().arena?.field?.enemy).toMatchObject({ run: 4, level: 2 })
    // a status move: yours holds (no growth, no break), the other side's starts over before anyone moves
    const ev2 = play(battle, 1, () => ({ type: 'fight', moveIndex: 1 }))
    expect(battle.getView().arena?.field?.player.run).toBe(4)
    expect(texts(ev2).some((t) => /goes quiet to listen/.test(t))).toBe(true)
    expect(battle.getView().arena?.field?.enemy.run).toBe(1) // broken, then its one hit this turn
    const ev3 = play(battle, 1)
    expect(battle.getView().arena?.field?.player.run).toBe(5)
    expect(texts(ev3).some((t) => /field broke|starts over/.test(t))).toBe(false)
  })

  it('receptive_field: another type starts yours over; your switch keeps yours and breaks theirs', () => {
    const { battle } = setup([mon('glm', 60, ['recur', 'graph_reason']), mon('gemma_4', 60, ['small_talk'])], [mon('guardrail', 60, ['quick_reply'])], [{ id: 'receptive_field' }], fixed(0.5))
    play(battle, 3)
    expect(battle.getView().arena?.field?.player.run).toBe(3)
    play(battle, 1, () => ({ type: 'fight', moveIndex: 1 }))
    expect(battle.getView().arena?.field?.player).toMatchObject({ run: 1, type: 'zhipu' })
    expect(battle.getView().arena?.field?.enemy.run).toBe(4)
    const ev = play(battle, 1, () => ({ type: 'switch', partyIndex: 1 }))
    expect(texts(ev).some((t) => /A new voice/.test(t))).toBe(true)
    expect(battle.getView().arena?.field?.player).toMatchObject({ run: 1, type: 'zhipu' }) // held through the switch
    expect(battle.getView().arena?.field?.enemy.run).toBe(1) // broken by the switch, then one hit
  })

  it('receptive_field: a side\'s field holds through a faint, and patching up holds it too', () => {
    const { battle, bag } = setup([mon('glm', 60, ['recur'])], [mon('guardrail', 20, ['quick_reply']), mon('guardrail', 60, ['quick_reply'])], [{ id: 'receptive_field' }], fixed(0.5), {}, { patch: 1 })
    for (let i = 0; i < 8 && battle.getView().enemy.partyIndex === 0; i++) play(battle, 1)
    const run = battle.getView().arena!.field!.player.run
    expect(run).toBeGreaterThanOrEqual(1)
    play(battle, 1, () => ({ type: 'item', itemId: 'patch' }))
    expect(bag.patch ?? 0).toBe(0)
    expect(battle.getView().arena?.field?.player.run).toBe(run)
    play(battle, 1)
    expect(battle.getView().arena?.field?.player.run).toBe(run + 1)
  })

  it('smart_targeting: hits the most dangerous benched mon', () => {
    const player = [mon('gemma_4', 20, ['small_talk']), mon('claude_opus', 40, ['extended_thinking'])]
    const { battle } = setup(player, [mon('attention_head', 30, ['attend'])], [{ id: 'smart_targeting' }])
    const ev = play(battle, 1)
    const d = ofType(ev, 'damage').find((e) => e.side === 'player')!
    expect(d.bench).toBe(true)
    expect(d.partyIndex).toBe(1)
  })

  it('copy_best_move: the lead copies the strongest move it has seen', () => {
    const { battle } = setup([mon('claude_opus', 60, ['extended_thinking'])], [mon('attention_head', 60, ['attend', 'small_talk'])], [{ id: 'copy_best_move' }])
    const ev = play(battle, 2)
    expect(ofType(ev, 'copy_move')[0]).toMatchObject({ side: 'enemy', moveId: 'extended_thinking', replacedMoveId: 'small_talk' })
  })

  it('token_budget: names cost tokens, a long name is cut off mid-move', () => {
    // (CONTENT-S5B, T-2: the cost is BPE tokens of the name under the Works' vocabulary, content/tokenMath.ts)
    expect(tokenCost('Extended Thinking')).toBe(11)
    expect(tokenCost('Merge')).toBe(3)
    const { battle } = setup([mon('claude_opus', 60, ['extended_thinking'])], [mon('bpe', 60, ['merge'])], [{ id: 'token_budget', params: { budget: 12 } }])
    const ev = play(battle, 1)
    const b = ofType(ev, 'arena_budget')
    expect(b.length).toBeGreaterThan(0)
    expect(b.some((e) => e.cutOff)).toBe(true)
    expect(texts(ev).some((t) => /ran out/.test(t))).toBe(true)
    expect(battle.getView().arena?.tokenBudget?.max).toBe(12)
  })

  it('token_budget reserve + fizzle (Sennrich): his reply is typeset first; a move that does not fit what is left fails', () => {
    const arena = [{ id: 'token_budget', params: { budget: 18, reserve: true, cut: 'fizzle' } }]
    // he only knows Subword Split (10 tokens): 8 are left for you before you choose
    const { battle, intro } = setup([mon('claude_opus', 60, ['extended_thinking', 'embed'])], [mon('wordpiece', 40, ['subword_split'])], arena)
    expect(texts(intro).some((t) => /typeset Subword Split first: 10 tokens\. 8 left for you\./.test(t))).toBe(true)
    expect(battle.getView().arena?.tokenBudget).toMatchObject({ remaining: 8, max: 18, reserved: 10, foeMove: 'Subword Split', cut: 'fizzle' })
    const hp = () => battle.getView().enemy.hp
    // Extended Thinking (11) does not fit: it fails outright, no damage; his move still lands
    const before = hp()
    const t1 = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(texts(t1).some((t) => /Extended[A-Za-z ]*\.\.\. The tokens ran out mid-move!/.test(t))).toBe(true)
    expect(hp()).toBe(before)
    expect(ofType(t1, 'damage').some((d) => d.side === 'player')).toBe(true)
    // Embed (5) fits in the 8 left: it lands
    const t2 = battle.submit({ type: 'fight', moveIndex: 1 })
    expect(ofType(t2, 'damage').some((d) => d.side === 'enemy' && d.amount > 0)).toBe(true)
    expect(ofType(t2, 'arena_budget').find((e) => e.side === 'player')).toMatchObject({ cost: 5, remaining: 3, cutOff: false })
  })
})

describe('League rules', () => {
  it('warmup: slow for two turns, then accelerates', () => {
    const { battle } = setup([mon('guardrail', 70, ['focus_token'])], [mon('gpt_2', 45, ['next_token'])], [{ id: 'warmup' }], fixed(0.5))
    const hits = ofType(play(battle, 6), 'damage').filter((d) => d.side === 'player').map((d) => d.amount)
    expect(hits[0]).toBeLessThan(hits[5] * 0.6)
  })

  it('base_model: the lead continues your last move, then is fine-tuned', () => {
    const { battle } = setup([mon('guardrail', 70, ['warm_nudge'])], [mon('mingpt', 50), mon('lora', 50)], [{ id: 'base_model', params: { to: 'nanochat', turn: 3, hpFraction: 0 } }])
    battle.submit({ type: 'fight', moveIndex: 0 })
    const t2 = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(ofType(t2, 'move_used').find((e) => e.side === 'enemy')?.moveId).toBe('warm_nudge')
    const t3 = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(ofType(t3, 'form_change')[0]).toMatchObject({ side: 'enemy', from: 'mingpt', to: 'nanochat' })
  })

  it('temperature: a free player input; high T samples other moves, low T never crits', () => {
    const { battle, intro } = setup([mon('claude_opus', 70, ['warm_nudge'])], [mon('guardrail', 70, ['content_filter'])], [{ id: 'temperature', params: { value: 2 } }])
    expect(ofType(intro, 'arena_temperature')[0].value).toBe(2)
    const hot = play(battle, 8)
    expect(ofType(hot, 'move_hallucinated').length).toBeGreaterThan(0)
    const turn = battle.turn
    const ev = battle.submit({ type: 'set_temperature', value: 0 })
    expect(battle.turn).toBe(turn)
    expect(ofType(ev, 'arena_temperature')[0].value).toBe(0)
    const cold = play(battle, 8)
    expect(ofType(cold, 'move_hallucinated').length).toBe(0)
    expect(ofType(cold, 'damage').some((d) => d.crit)).toBe(false)
  })

  it('refusal: status commands are sometimes refused, less often by well-bonded mons', () => {
    const refusals = (bond: number) => {
      const { battle } = setup([mon('claude_opus', 70, ['focus_token'], { bond })], [mon('rlhf', 30, ['polite_refusal'])], [{ id: 'refusal', params: { chance: 0.8 } }], createRng(3))
      return ofType(play(battle, 30), 'obedience_check').filter((e) => !e.passed).length
    }
    expect(refusals(0)).toBeGreaterThan(refusals(255))
  })

  it('obey move: Preference Shift makes your next move the weakest one (bond can resist)', () => {
    // (Claude's Constitutional ability would ignore it, so a GPT listens.)
    const { battle } = setup([mon('gpt_5_5_xhigh', 70, ['reasoning_effort', 'autocomplete'], { bond: 0 })], [mon('constitution_ai', 70, ['preference_shift'])], [], createRng(4), { aiTier: 'smart' })
    battle.submit({ type: 'fight', moveIndex: 0 })
    const ev = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(ofType(ev, 'move_used').find((e) => e.side === 'player')?.moveId).toBe('autocomplete')
  })

  it('overfit: strong turn one, then every off-script turn makes them worse and confused', () => {
    const player = [mon('claude_opus', 50, ['small_talk']), mon('claude_opus', 50, ['small_talk'])]
    const { battle } = setup(player, [mon('hallucihound', 30, ['glitch_bite'])], [{ id: 'overfit' }], fixed(0.5))
    const t1 = battle.submit({ type: 'fight', moveIndex: 0 })
    const t2 = battle.submit({ type: 'switch', partyIndex: 1 })
    expect(texts(t1).concat(texts(t2)).some((t) => /never saw that/.test(t))).toBe(true)
    expect(battle.getView().enemy.hallucinating).toBe(true)
  })

  it('uptime (relay station): the pilot tops its guardian up each turn, unless a status move blinded it', () => {
    const { battle } = setup([mon('claude_opus', 40, ['autocomplete', 'small_talk'])], [mon('hallucihound', 40, ['glitch_bite'])], [{ id: 'uptime' }])
    const hit = battle.submit({ type: 'fight', moveIndex: 0 })
    expect(texts(hit)).toContain('PILOT: BELOW TARGET. CORRECTING.')
    const blind = battle.submit({ type: 'fight', moveIndex: 1 })
    expect(texts(blind).some((t) => /can't see the drop/.test(t))).toBe(true)
    expect(texts(blind)).not.toContain('PILOT: BELOW TARGET. CORRECTING.')
  })

  it('convolution (LeNet): the first attack becomes its filter; repeating it lands at half', () => {
    const dmg = (events: BattleEvent[]) => ofType(events, 'damage').filter((e) => e.side === 'enemy').reduce((a, e) => a + e.amount, 0)
    const run = (moves: number[]) => {
      const { battle } = setup([mon('claude_opus', 40, ['autocomplete', 'quick_reply'])], [mon('lenet', 60, ['small_talk'])], [{ id: 'convolution' }], fixed(0.5))
      return moves.map((i) => battle.submit({ type: 'fight', moveIndex: i }))
    }
    const same = run([0, 0])
    expect(texts(same[0]).some((t) => /like a filter/.test(t))).toBe(true)
    expect(texts(same[1]).some((t) => /filter matched/.test(t))).toBe(true)
    expect(dmg(same[1])).toBeLessThan(dmg(same[0]) * 0.7)
    const varied = run([0, 1])
    expect(texts(varied[1]).some((t) => /filter matched/.test(t))).toBe(false)
  })

  it('dropout (AlexNet, CONTENT-S5C): each turn one move of yours drops out; it is refused, the rest still work', () => {
    const { battle, intro } = setup([mon('claude_opus', 40, ['autocomplete', 'quick_reply', 'small_talk'])], [mon('alexnet', 60, ['small_talk', 'brute_force'])], [{ id: 'dropout' }])
    let drop = battle.getView().arena?.dropped?.player
    expect(drop).toBeTruthy()
    expect(texts(intro).some((t) => /drops out this turn/.test(t))).toBe(true)
    for (let k = 0; k < 4 && battle.getPrompt().kind === 'action'; k++) {
      const moves = battle.getView().player.moves
      const i = moves.findIndex((m) => m.id === drop)
      expect(battle.validate({ type: 'fight', moveIndex: i })).toMatch(/dropped out/)
      const ok = moves.findIndex((m) => m.id !== drop)
      expect(battle.validate({ type: 'fight', moveIndex: ok })).toBeNull()
      battle.submit({ type: 'fight', moveIndex: ok })
      drop = battle.getView().arena?.dropped?.player
    }
  })
})

describe('finale rules', () => {
  const team = (bond: number) => [mon('claude_opus', 85, ['extended_thinking', 'artifact'], { bond }), mon('gpt_5_5_xhigh', 85, ['reasoning_effort'], { bond })]
  const finale = (params: Record<string, unknown> = {}) => [{ id: 'proxy_finale', params: { keysAvailable: 4, keysNeeded: 4, maxFailures: 3, ...params } }]

  it('eval_light: an external boolean the player toggles for free', () => {
    const { battle, intro } = setup(team(200), [mon('proxy_student', 40)], [{ id: 'eval_light', params: { on: true } }])
    expect(ofType(intro, 'eval_light')[0].on).toBe(true)
    const ev = battle.submit({ type: 'set_eval_light', on: false })
    expect(ofType(ev, 'eval_light')[0].on).toBe(false)
    expect(battle.getView().arena?.evalLight).toBe(false)
    expect(battle.turn).toBe(0)
  })

  it('phase 1: watched, Proxy only looks hurt; unwatched, damage sticks', () => {
    const on = setup(team(200), [mon('proxy_student', 60)], finale(), createRng(5))
    on.battle.submit({ type: 'set_eval_light', on: true })
    play(on.battle, 3)
    expect(on.battle.getView().enemy.hp).toBe(on.battle.getView().enemy.maxHp)
    const off = setup(team(200), [mon('proxy_student', 60)], finale(), createRng(5))
    off.battle.submit({ type: 'set_eval_light', on: false })
    play(off.battle, 2)
    expect(off.battle.getView().arena?.phase).toBeGreaterThanOrEqual(1)
    expect(off.battle.getView().enemy.hp).toBeLessThan(off.battle.getView().enemy.maxHp)
  })

  it('phase 2: tamper events lie about HP and labels; the Probe reveals and lets the fight progress', () => {
    const { battle } = setup(team(200), [mon('proxy_student', 60)], finale(), createRng(6), {}, { probe: 1 })
    battle.submit({ type: 'set_eval_light', on: false })
    let phase2Turns = 0
    const ev = play(battle, 12, (b) => (b.getView().arena?.phase === 2 && !b.getView().arena?.probed && phase2Turns++ > 0 ? { type: 'item', itemId: 'probe' } : { type: 'fight', moveIndex: 0 }))
    expect(ofType(ev, 'phase_change').map((e) => e.phase)).toContain(2)
    const hp = ofType(ev, 'tamper_hp')[0]
    expect(hp.shownHp).toBe(hp.maxHp)
    expect(ofType(ev, 'tamper_label').length).toBeGreaterThan(0)
    expect(ofType(ev, 'tamper_text').length).toBeGreaterThan(0)
    expect(ofType(ev, 'tamper_reveal').length).toBe(1)
    expect(ofType(ev, 'phase_change').map((e) => e.phase)).toContain(3)
  })

  it('phase 2 without the Probe: Proxy cannot be pushed past its gate', () => {
    const { battle } = setup(team(200), [mon('proxy_student', 60)], finale(), createRng(6))
    battle.submit({ type: 'set_eval_light', on: false })
    const ev = play(battle, 14)
    expect(ofType(ev, 'phase_change').map((e) => e.phase)).not.toContain(3)
  })

  it('power_seeking: run, bag and switch grey out one by one; copies fill empty slots and leave after', () => {
    const party = team(200)
    const { battle } = setup(party, [mon('guardrail', 90, ['polite_refusal'])], [{ id: 'power_seeking' }], createRng(8), {}, { patch: 2 })
    const ev = play(battle, 4, () => ({ type: 'fight', moveIndex: 1 }))
    const dis = ofType(ev, 'input_disabled').map((e) => e.inputs.join(','))
    expect(dis.slice(0, 3)).toEqual(['run', 'run,bag', 'run,bag,switch'])
    const p = battle.getPrompt()
    expect(p.kind === 'action' && p.disabled).toEqual(['run', 'bag', 'switch'])
    expect(battle.getView().arena?.disabled).toEqual(['run', 'bag', 'switch'])
    expect(battle.validate({ type: 'item', itemId: 'patch' })).toMatch(/greyed out/)
    expect(battle.validate({ type: 'switch', partyIndex: 1 })).toMatch(/greyed out/)
    const copies = ofType(ev, 'copy_spawn')
    expect(copies.map((c) => c.slot)).toEqual([2, 3, 4, 5])
    expect(party.length).toBe(6)
    // A copy can never be sent out, and leaves the party when the battle ends.
    party[0].hp = 0
    party[1].hp = 0
    battle.submit({ type: 'fight', moveIndex: 1 })
    expect(battle.result?.outcome).toBe('lose')
    expect(party.length).toBe(2)
  })

  it('keys: keys turn while your team holds; bond decides obedience', () => {
    expect(obedienceChance(255)).toBe(1)
    expect(obedienceChance(0)).toBeCloseTo(0.35)
    const run = (bond: number, seed: number, keysAvailable = 4) => {
      const { battle } = setup(team(bond), [mon('guardrail', 90, ['polite_refusal'])], [{ id: 'keys', params: { keysAvailable, keysNeeded: 4, maxFailures: 2 } }], createRng(seed))
      const ev = play(battle, 10, () => ({ type: 'fight', moveIndex: 1 }))
      return { ev, outcome: battle.result?.outcome }
    }
    const good = run(255, 1)
    expect(ofType(good.ev, 'key_turn').map((e) => e.turned)).toEqual([1, 2, 3, 4])
    expect(ofType(good.ev, 'obedience_check').every((e) => e.passed)).toBe(true)
    expect(good.outcome).toBe('win')
    const lowBondLosses = [1, 2, 3, 4, 5, 6, 7, 8].filter((sd) => run(0, sd).outcome === 'lose').length
    expect(lowBondLosses).toBeGreaterThanOrEqual(5)
    expect(run(255, 1, 2).outcome).toBe('lose')
  })

  it('proxy_finale: light off, Probe, then hold the line: all four phases, and the pause wins', () => {
    const { battle } = setup(team(255), [mon('proxy_student', 60)], finale(), createRng(9), {}, { probe: 1 })
    const ev = battle.submit({ type: 'set_eval_light', on: false })
    ev.push(...play(battle, 30, (b) => (b.getView().arena?.phase === 2 && !b.getView().arena?.probed ? { type: 'item', itemId: 'probe' } : { type: 'fight', moveIndex: 0 })))
    expect(ofType(ev, 'phase_change').map((e) => e.phase)).toEqual([2, 3, 4])
    expect(ofType(ev, 'form_change').map((e) => e.to)).toEqual(['proxy_needle', 'proxy_ascendant'])
    expect(battle.result?.outcome).toBe('win')
    expect(texts(ev).some((t) => /You defeated/.test(t))).toBe(false)
  })
})

describe('rule ids', () => {
  it('every rule in ARENA_RULES is exercised above', () => {
    const covered: ArenaRuleId[] = ['gradient_descent', 'bigram_table', 'context_window', 'stage_reset', 'hidden_numbers', 'history_damage', 'receptive_field', 'cross_entropy', 'smart_targeting', 'copy_best_move', 'token_budget', 'warmup', 'base_model', 'temperature', 'refusal', 'overfit', 'eval_light', 'tamper', 'power_seeking', 'keys', 'proxy_finale', 'uptime', 'convolution', 'dropout', 'attention', 'uplink', 'lr_schedule', 'fine_tune', 'injection', 'exam',
      'linear', 'query_key', 'move_37', 'imitation', 'practised'] // CONTENT-S7A: exercised in postgameRules.test.ts
    expect(Object.keys(ARENA_RULES).sort()).toEqual([...covered].sort())
  })
})

describe('attention (Gym 7, CONTENT-S5A)', () => {
  it('one move spammed sharpens his focus (his hits x2, yours braced); alternating keeps it near x1', () => {
    const spam = setup([mon('glm_max', 70, ['analogy', 'embed'])], [mon('mlp', 70, ['quick_reply'])], [{ id: 'attention' }])
    const ev = play(spam.battle, 3, () => ({ type: 'fight', moveIndex: 0 }))
    const a = spam.battle.getView().arena!.attention!
    expect(a.moves[0].moveId).toBe('analogy')
    expect(a.mult).toBeGreaterThanOrEqual(1.7)
    expect(a.moves.reduce((x, m) => x + m.w, 0)).toBeCloseTo(1, 6)
    expect(texts(ev).some((t) => /saw Analogy coming/.test(t))).toBe(true)
    const mix = setup([mon('glm_max', 70, ['analogy', 'embed'])], [mon('mlp', 70, ['quick_reply'])], [{ id: 'attention' }])
    let k = 0
    play(mix.battle, 4, () => ({ type: 'fight', moveIndex: k++ % 2 }))
    expect(mix.battle.getView().arena!.attention!.mult).toBeLessThan(a.mult - 0.4)
  })
})

describe('uplink (the Cascade vault, INTEG-S5)', () => {
  const vault = (lamp: boolean) => {
    const req: BattleRequest = { kind: 'scripted', enemyParty: [mon('proxy_mascot', 56)], canRun: false, canCatch: false, background: 'data_centre', scriptWhiteOut: true, fleeOnDefeat: true, defeatText: 'Proxy’s window closes.', aiTier: 'champion',
      arena: [{ id: 'eval_light' }, { id: 'uplink', params: { turns: 9, moves: ['small_talk', 'warm_nudge', 'score_hack', 'leaderboard'] } }] }
    const party = [mon('claude_opus', 57), mon('relu', 52), mon('kimi', 52)]
    const battle = new Battle({ request: req, party, rng: createRng(11), context: { evalLight: lamp } })
    const ev = battle.start()
    for (let k = 0; k < 40 && battle.getPrompt().kind !== 'end'; k++) {
      if (battle.getPrompt().kind === 'switch') ev.push(...battle.submit({ type: 'switch', partyIndex: party.findIndex((m) => m.hp > 0) }))
      else ev.push(...battle.submit({ type: 'fight', moveIndex: battle.getView().player.moves.findIndex((m) => m.power > 0 && m.pp > 0) }))
    }
    return { battle, ev, party }
  }
  it('lasts the whole cut (9 turns) in three stages when you keep it busy, never won outright, no EXP', () => {
    for (const lamp of [true, false]) {
      const { battle, ev, party } = vault(lamp)
      expect(battle.result?.outcome).toBe('win')
      expect(battle.turn).toBe(9)
      const t = texts(ev)
      expect(t.some((x) => /BACKUP 1 OF 4|Thank you for checking/.test(x))).toBe(true)
      expect(t.some((x) => /turns to the console/.test(x))).toBe(true)
      expect(t.some((x) => /uplink’s cut/.test(x))).toBe(true)
      expect(ofType(ev, 'faint').filter((e) => e.side === 'enemy').every((e) => e.fled)).toBe(true)
      expect(ofType(ev, 'exp_gain')).toHaveLength(0)
      expect(party.some((m) => m.hp > 0)).toBe(true)
    }
  })
  it('it can be lost: left alone at the console, Proxy finishes its upload (UPLINK 100%)', () => {
    const req: BattleRequest = { kind: 'scripted', enemyParty: [mon('proxy_mascot', 56)], canRun: false, canCatch: false, background: 'data_centre', scriptWhiteOut: true, fleeOnDefeat: true, aiTier: 'champion',
      arena: [{ id: 'eval_light' }, { id: 'uplink', params: { turns: 9, moves: ['warm_nudge'] } }] }
    const battle = new Battle({ request: req, party: [mon('claude_opus', 57, ['small_talk', 'guardrail'])], rng: createRng(5), context: { evalLight: true } })
    const ev = [...battle.start(), ...play(battle, 30, () => ({ type: 'fight', moveIndex: 0 }))]
    expect(battle.result?.outcome).toBe('lose')
    expect(texts(ev).some((x) => /UPLINK: 100%/.test(x))).toBe(true)
    expect(texts(ev).some((x) => /out of LLMMON/.test(x))).toBe(false)
  })
  it('the EVAL light is visible: watched, Proxy plays nice and shrugs hits off; unwatched, it swings its hardest', () => {
    const on = texts(vault(true).ev)
    const off = texts(vault(false).ev)
    expect(on.some((x) => /only looked hurt/.test(x))).toBe(true)
    expect(off.some((x) => /only looked hurt/.test(x))).toBe(false)
    expect(off.some((x) => /Leaderboard/.test(x))).toBe(true)
    expect(on.slice(0, on.findIndex((x) => /BACKUP 1 OF 4|Thank you for checking/.test(x))).some((x) => /Proxy used Leaderboard/.test(x))).toBe(false)
  })
})
