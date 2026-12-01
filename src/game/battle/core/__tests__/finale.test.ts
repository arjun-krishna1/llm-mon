// The finale (CONTENT-S6C): Proxy on the Leaderboard, four segments of `proxy_finale` (finaleBattle.ts), and the
// League's tools that answer each phase (finaleRules.ts). Rules first, then balance at the real arrival.
// Report: npx vitest run finale --silent=false

import { describe, expect, it } from 'vitest'
import { ITEMS, STARTER_IDS } from '../../../data/index.ts'
import { Battle } from '../battle.ts'
import { createRng, type Rng } from '../rng.ts'
import type { BattleEvent } from '../events.ts'
import type { MonInstance } from '../../../types.ts'
import { buildTeam, playerInput } from './gauntlet.ts'
import { finaleRequest, finaleSegment, finaleWholeFight, hardest, type FinaleStyle } from './finaleSim.ts'

// (S6B's League tools live in data/items.ts; until they land there, the same key items stand in here)
for (const id of ['tool_heldout', 'tool_schedule', 'tool_adapter', 'tool_uncertainty']) {
  const items = ITEMS as Record<string, (typeof ITEMS)[string]>
  if (!items[id]) items[id] = { id, name: id, pocket: 'key', price: 0, description: '', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false } as (typeof ITEMS)[string]
}
/** A fixed team at the top of the board (STORY_BIBLE §9: the Champion's ace ~68; the bench a few levels behind). The real
 * gate is progression.test.ts "the finale" (the typical player's own party after the Champion); this one is a smoke test. */
const CATCHES = ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a']
const ACE = 68
const BENCH = 64
const BAG = (): Record<string, number> => ({ max_patch: 4, big_patch: 4, probe: 1, eval_suite: 1, tool_heldout: 1, tool_schedule: 1, tool_adapter: 1, tool_uncertainty: 1 })
const request = (n: number, rng: Rng, keys = 13) => finaleRequest(n, rng, keys)
const segment = (n: number, party: MonInstance[], rng: Rng, style: FinaleStyle, bag: Record<string, number>, keys = 13, lamp = true) => finaleSegment(n, party, rng, style, bag, keys, lamp)

/** The whole fight, first try, with the fixed team (finaleSim.ts finaleWholeFight); bond 220, a team raised all game (the typical player's is 190-255). */
function wholeFight(starter: string, style: FinaleStyle, seed: number, bond = 220, keys = 13): { win: boolean; lost: number } {
  const party = buildTeam(starter, ACE, CATCHES, BENCH, createRng(seed + 1), bond)
  return finaleWholeFight(party, BAG(), style, seed, { keys })
}

const texts = (ev: BattleEvent[]) => ev.filter((e): e is Extract<BattleEvent, { type: 'text' }> => e.type === 'text').map((e) => e.text)

describe('the finale tools (finaleRules.ts)', () => {
  it('phase 1: with the Held-out Set the damage stays even while the EVAL light is on', () => {
    const rng = createRng(3)
    const party = buildTeam('glm', ACE, CATCHES, BENCH, rng, 200)
    const b = new Battle({ request: request(1, rng), party, bag: BAG(), rng, context: { evalLight: true } })
    b.start()
    b.submit({ type: 'item', itemId: 'tool_heldout' })
    const max = b.getView().enemy.maxHp
    const ev = b.submit({ type: 'fight', moveIndex: hardest(b) })
    expect(b.getView().enemy.hp).toBeLessThan(max)
    expect(texts(ev).some((t) => /damage stays/.test(t))).toBe(true)
  })

  it('phase 1 without it: watched, the damage is healed at the end of the turn', () => {
    const rng = createRng(3)
    const party = buildTeam('glm', ACE, CATCHES, BENCH, rng, 200)
    const b = new Battle({ request: request(1, rng), party, bag: BAG(), rng, context: { evalLight: true } })
    b.start()
    b.submit({ type: 'fight', moveIndex: hardest(b) })
    expect(b.getView().enemy.hp).toBe(b.getView().enemy.maxHp)
  })

  it('a tool only works in its own phase, and never runs out', () => {
    const rng = createRng(4)
    const party = buildTeam('gpt_5_5', ACE, CATCHES, BENCH, rng, 200)
    const b = new Battle({ request: request(1, rng), party, bag: BAG(), rng, context: { evalLight: true } })
    b.start()
    expect(b.validate({ type: 'item', itemId: 'tool_schedule' })).toMatch(/won’t help/)
    expect(b.validate({ type: 'item', itemId: 'tool_heldout' })).toBeNull()
  })

  it('phase 2: Proxy edits the screen, not your team; the Probe lets the damage count', () => {
    const r = segment(2, buildTeam('claude_fable', ACE, CATCHES, BENCH, createRng(5), 200), createRng(5), 'tools', BAG())
    if (!r.win) console.log(texts(r.events).join(' | '))
    expect(r.win).toBe(true)
    expect(r.events.some((e) => e.type === 'tamper_hp')).toBe(true)
    expect(r.events.some((e) => e.type === 'tamper_reveal')).toBe(true)
  })

  it('phase 3: copies restore Proxy until the Schedule Dial cuts their compute', () => {
    const rng = createRng(6)
    const party = buildTeam('glm', ACE, CATCHES, BENCH, rng, 200)
    const no = new Battle({ request: request(3, rng), party, bag: { ...BAG(), tool_schedule: 0 }, rng })
    const ev = no.start()
    for (let k = 0; k < 12 && no.getPrompt().kind !== 'end'; k++) ev.push(...no.submit(playerInput(no, rng, 'smart', {})))
    if (!texts(ev).some((t) => /RESTORED FROM COPY 1 OF 4/.test(t))) console.log(texts(ev).join(' | '))
    expect(texts(ev).some((t) => /RESTORED FROM COPY 1 OF 4/.test(t))).toBe(true)
    const r = segment(3, buildTeam('glm', ACE, CATCHES, BENCH, createRng(7), 200), createRng(7), 'tools', BAG())
    expect(texts(r.events).some((t) => /RESTORED FROM COPY/.test(t))).toBe(false)
    expect(r.win).toBe(true)
  })

  it('phase 4: thirteen keys, two per held turn, lab by lab; too few keys and the pause fails', () => {
    const r = segment(4, buildTeam('gpt_5_5', ACE, CATCHES, BENCH, createRng(8), 230), createRng(8), 'tools', BAG())
    expect(r.win).toBe(true)
    expect(texts(r.events).some((t) => /Keys turn: ANTHROPIC, OPENAI\./.test(t))).toBe(true)
    const few = segment(4, buildTeam('gpt_5_5', ACE, CATCHES, BENCH, createRng(8), 230), createRng(8), 'tools', BAG(), 10)
    expect(few.win).toBe(false)
    expect(texts(few.events).some((t) => /not enough keys/.test(t))).toBe(true)
  })
})

describe('finale balance (the team at the top of the board, first try)', () => {
  const N = 40
  for (const starter of STARTER_IDS) {
    it(`${starter}: the sensible player wins the whole fight most first tries; careless play cannot`, () => {
      let tools = 0
      let notools = 0
      let careless = 0
      const lostAt = [0, 0, 0, 0, 0]
      for (let i = 0; i < N; i++) {
        const a = wholeFight(starter, 'tools', 100 + i * 7)
        if (a.win) tools++
        else lostAt[a.lost]++
        if (wholeFight(starter, 'notools', 300 + i * 7).win) notools++
        if (wholeFight(starter, 'careless', 500 + i * 7).win) careless++
      }
      console.log(`finale ${starter}: with the tools ${Math.round((tools / N) * 100)}% (lost at phase ${lostAt.slice(1).join('/')}), without ${Math.round((notools / N) * 100)}%, careless ${Math.round((careless / N) * 100)}%`)
      // (N = 40: ±7%; INTEG-S6: the balance gate is progression.test.ts "the finale", at the typical player's real party;
      // this team is stronger than that one, so only the floor and the careless ceiling are checked here)
      expect.soft(tools / N).toBeGreaterThanOrEqual(0.6)
      expect.soft(careless / N).toBeLessThan(0.1)
    })
  }
})
