// The finale (CONTENT-S6C): Proxy on the Leaderboard, four segments of `proxy_finale` (finaleBattle.ts), and the
// League's tools that answer each phase (finaleRules.ts). Rules first, then balance at the real arrival.
// Report: npx vitest run finale --silent=false

import { describe, expect, it } from 'vitest'
import { ITEMS, STARTER_IDS, getMove } from '../../../data/index.ts'
import { Battle } from '../battle.ts'
import { createRng, type Rng } from '../rng.ts'
import { calcStats } from '../mon.ts'
import { trainerBattleRequest } from '../requests.ts'
import type { BattleEvent, BattleInput } from '../events.ts'
import type { MonInstance } from '../../../types.ts'
import { effectiveness } from '../../../data/typechart.ts'
import { buildTeam, playerInput, type PlayerPolicy } from './gauntlet.ts'

// (S6B's League tools live in data/items.ts; until they land there, the same key items stand in here)
for (const id of ['tool_heldout', 'tool_schedule', 'tool_adapter', 'tool_uncertainty']) {
  const items = ITEMS as Record<string, (typeof ITEMS)[string]>
  if (!items[id]) items[id] = { id, name: id, pocket: 'key', price: 0, description: '', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false } as (typeof ITEMS)[string]
}
const LABS13 = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta', 'microsoft', 'alibaba', 'scorewell']
/** The team at the top of the board (STORY_BIBLE §9: the Champion's ace ~68; the bench a few levels behind). */
const CATCHES = ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a']
const ACE = 68
const BENCH = 64
const BAG = (): Record<string, number> => ({ max_patch: 4, big_patch: 4, probe: 1, eval_suite: 1, tool_heldout: 1, tool_schedule: 1, tool_adapter: 1, tool_uncertainty: 1 })

/** The script's segment set-up: Proxy starts at its gate; phase 4 gets the keys the player earned. */
function request(n: number, rng: Rng, keys = 13) {
  const req = trainerBattleRequest(`proxy_final_${n}`, rng)
  const foe = req.enemyParty[0]
  const gates = [1, 0.7, 0.4, 0.15]
  foe.hp = Math.ceil(calcStats(foe).hp * gates[n - 1])
  if (n === 4) req.arena = (req.arena ?? []).map((r) => (r.id === 'proxy_finale' ? { ...r, params: { ...r.params, keysAvailable: keys, keyLabs: LABS13 } } : r))
  return { ...req, scriptWhiteOut: true }
}

/** The damaging move with the most power x effectiveness that has PP. */
function hardest(b: Battle): number {
  const v = b.getView()
  let best = 0
  let score = -1
  v.player.moves.forEach((m, i) => {
    const sc = m.pp > 0 && m.power > 0 ? m.power * effectiveness(m.type, v.enemy.types) * (v.player.types.includes(m.type) ? 1.5 : 1) : -1
    if (sc > score) { score = sc; best = i }
  })
  return best
}

type Style = 'tools' | 'notools' | 'careless'
/** A sensible player uses the tool that answers each phase once, then fights as gauntlet.ts 'smart' does. */
function input(b: Battle, rng: Rng, style: Style, bag: Record<string, number>, used: Set<string>): BattleInput {
  const p = b.getPrompt()
  const v = b.getView()
  const phase = v.arena?.phase ?? 0
  if (p.kind === 'action' && style === 'tools') {
    const tool = phase === 1 ? 'tool_heldout' : phase === 3 ? 'tool_schedule' : phase === 4 ? 'tool_adapter' : null
    // the held-out set runs three turns: open it again when it is spent (the battle says so)
    const key = phase === 1 ? `heldout@${Math.floor(b.turn / 4)}` : String(tool)
    if (tool && !used.has(key) && b.validate({ type: 'item', itemId: tool }) === null) {
      used.add(key)
      return { type: 'item', itemId: tool }
    }
    // with the Held-out Set the light can stay on: it still performs (hits softly) and the damage stays
    if (phase === 1 && !v.arena?.evalLight) return { type: 'set_eval_light', on: true }
    if (phase === 1) {
      const fight = playerInput(b, rng, 'smart', bag)
      return fight.type === 'set_eval_light' ? { type: 'fight', moveIndex: hardest(b) } : fight
    }
  }
  return playerInput(b, rng, style === 'careless' ? 'careless' : ('smart' as PlayerPolicy), bag)
}

function segment(n: number, party: MonInstance[], rng: Rng, style: Style, bag: Record<string, number>, keys = 13, lamp = true): { win: boolean; turns: number; events: BattleEvent[] } {
  const b = new Battle({ request: request(n, rng, keys), party, bag, rng, context: { evalLight: lamp } })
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

/** The whole fight, first try: four segments in a row, the team carried over (no heal between phases). */
function wholeFight(starter: string, style: Style, seed: number, bond?: number, keys = 13): { win: boolean; lost: number } {
  const rng = createRng(seed)
  const party = buildTeam(starter, ACE, CATCHES, BENCH, rng, bond)
  const bag: Record<string, number> = style === 'careless' ? {} : BAG()
  if (style === 'notools') for (const t of ['tool_heldout', 'tool_schedule', 'tool_adapter', 'tool_uncertainty']) delete bag[t]
  for (let n = 1; n <= 4; n++) {
    if (!party.some((m) => m.hp > 0) || !segment(n, party, rng, style, bag, keys).win) return { win: false, lost: n }
    // after the false win (between phases 2 and 3) Tess restores the team from its checkpoint (finaleBattle.ts)
    if (n === 2) for (const m of party) restore(m)
  }
  return { win: true, lost: 0 }
}

function restore(m: MonInstance): void {
  m.hp = calcStats(m).hp
  m.status = 'none'
  for (const mv of m.moves) mv.pp = getMove(mv.id).pp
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
      expect.soft(tools / N).toBeGreaterThanOrEqual(0.6) // (N = 40: ±7%; the per-phase gates are in gyms.test.ts)
      expect.soft(tools / N).toBeLessThanOrEqual(0.95)
      expect.soft(careless / N).toBeLessThan(0.1)
    })
  }
})
