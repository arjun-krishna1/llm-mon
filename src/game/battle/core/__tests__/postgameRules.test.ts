// CONTENT-S7A: the post-game's arena rules (postgameRules.ts): one focused test per rule, plus the pure helpers.

import { describe, expect, it } from 'vitest'
import type { BattleRequest, MonInstance } from '../../../types.ts'
import { Battle } from '../battle.ts'
import type { BattleEvent } from '../events.ts'
import { createMon } from '../mon.ts'
import { createRng } from '../rng.ts'
import { LINE_CELLS, cellOf, lineErrors, lineFires, perceptronEpoch, qkMult, separable, type LineCell, type LineWeights } from '../postgameRules.ts'

let seq = 1
const IV = { hp: 8, atk: 8, def: 8, spa: 8, spd: 8, spe: 8 }
const mon = (id: string, level: number, moves?: string[]): MonInstance => createMon(id, level, createRng(seq++), { ivs: IV, moves })
const texts = (ev: BattleEvent[]) => ev.filter((e) => e.type === 'text').map((e) => (e as { text: string }).text)
function battle(player: MonInstance[], enemy: MonInstance[], arena: BattleRequest['arena'], kind: 'wild' | 'trainer' = 'wild', bag: Record<string, number> = {}) {
  const req: BattleRequest = kind === 'wild'
    ? { kind: 'wild', enemyParty: enemy, canRun: true, canCatch: true, background: 'grass', arena }
    : { kind: 'trainer', enemyParty: enemy, trainer: { id: 't', name: 'Turing', sprite: 'x', loseText: 'ok', prize: 1 }, canRun: false, canCatch: false, background: 'gym', arena, aiTier: 'basic', aiRandomness: 0 }
  const b = new Battle({ request: req, party: player, bag, rng: createRng(11) })
  return { b, intro: b.start() }
}

describe('linear (the Perceptron Mk I)', () => {
  const all = (w: LineWeights) => LINE_CELLS.filter((c) => lineFires(w, c))
  it('learns any side of the board, never a diagonal pair alone', () => {
    const subsets: LineCell[][] = [['PS'], ['PS', 'PL'], ['PS', 'SS'], ['PS', 'PL', 'SS'], ['PS', 'SL'], ['PL', 'SS']]
    for (const used of subsets) {
      let w: LineWeights = { w1: 0, w2: 0, b: 0 }
      for (let k = 0; k < 20; k++) w = perceptronEpoch(w, new Set(used)).w
      if (separable(new Set(used))) expect(all(w).sort(), used.join()).toEqual([...used].sort())
      else expect(lineErrors(w, new Set(used)), used.join()).toBeGreaterThan(0)
    }
  })
  it('sorts moves into cells by kind and power', () => {
    expect(cellOf('physical', 90)).toBe('PS')
    expect(cellOf('special', 40)).toBe('SL')
    expect(cellOf('status', 0)).toBeNull()
  })
  it('braces a move it has learned, and says so', () => {
    const { b } = battle([mon('gpt_5_5_xhigh', 60, ['brute_force'])], [mon('perceptron_mk1', 60)], [{ id: 'linear' }])
    b.submit({ type: 'fight', moveIndex: 0 })
    expect(b.getView().arena?.line?.braced).toContain(cellOf('physical', 120) ?? 'PS')
    const ev = b.submit({ type: 'fight', moveIndex: 0 })
    expect(texts(ev).some((t) => /fences off/.test(t))).toBe(true)
  })
})

describe('query_key (the Transformer)', () => {
  it('multiplies by how many heads match the key', () => {
    expect(qkMult([], ['openai'])).toBe(0.5)
    expect(qkMult(['openai', 'google'], ['openai'])).toBe(1)
    expect(qkMult(['openai', 'openai'], ['openai'])).toBe(1.5)
  })
  it('shows its queries before you choose', () => {
    const { b } = battle([mon('glm_max', 60), mon('claude_opus', 60)], [mon('transformer', 60)], [{ id: 'query_key' }])
    const q = b.getView().arena?.query
    expect(q?.queries.length).toBe(2)
    for (const t of q!.queries) expect(['zhipu', 'anthropic']).toContain(t)
  })
})

describe('move_37 (AlphaGo)', () => {
  it('comes with AlphaGo, plays the odd stone once, and the stone connects unless cut', () => {
    const { b, intro } = battle([mon('llama_behemoth', 78, ['quick_reply'])], [mon('alphago', 66)], undefined)
    expect(texts(intro).some((t) => /Once a battle/.test(t))).toBe(true)
    const all: string[] = []
    for (let i = 0; i < 6 && b.getPrompt().kind === 'action'; i++) all.push(...texts(b.submit({ type: 'fight', moveIndex: 0 })))
    expect(all.filter((t) => /stone somewhere strange/.test(t)).length).toBe(1)
    expect(all.some((t) => /connects/.test(t))).toBe(true)
  })
  it('a quiet move while the stone stands cuts it', () => {
    const { b } = battle([mon('llama_behemoth', 78, ['quick_reply', 'fleece_wall'])], [mon('alphago', 66)], undefined)
    const all: string[] = []
    for (let i = 0; i < 6 && b.getPrompt().kind === 'action'; i++) {
      const st = b.getView().arena?.stone
      all.push(...texts(b.submit({ type: 'fight', moveIndex: st && st.left > 0 ? 1 : 0 })))
    }
    expect(all.some((t) => /plan falls apart/.test(t))).toBe(true)
    expect(all.some((t) => /connects/.test(t))).toBe(false)
  })
})

describe('imitation (Turing)', () => {
  it('shows the disguise until a question; your hits land soft until then', () => {
    const { b, intro } = battle([mon('glm_max', 70, ['blank_infill', 'thinking_mode'])], [mon('eliza', 60)], [{ id: 'imitation', params: { disguises: ['claude_sonnet'] } }], 'trainer')
    expect(texts(intro).some((t) => /sent out Claude Sonnet/.test(t))).toBe(true)
    expect(b.getView().enemy.speciesId).toBe('claude_sonnet')
    expect(b.getView().arena?.disguise?.hidden).toBe(true)
    const ev = b.submit({ type: 'fight', moveIndex: 1 })
    expect(texts(ev).some((t) => /ELIZA all along/.test(t))).toBe(true)
    expect(b.getView().enemy.speciesId).toBe('eliza')
  })
  it('the Question Card asks too', () => {
    const { b } = battle([mon('glm_max', 70, ['blank_infill'])], [mon('eliza', 60)], [{ id: 'imitation', params: { disguises: ['claude_sonnet'] } }], 'trainer', { question_card: 1 })
    expect(b.validate({ type: 'item', itemId: 'question_card' })).toBeNull()
    b.submit({ type: 'item', itemId: 'question_card' })
    expect(b.getView().enemy.speciesId).toBe('eliza')
    expect(b.validate({ type: 'item', itemId: 'question_card' })).not.toBeNull()
  })
})
