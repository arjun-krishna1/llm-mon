// Test helper: a deterministic "typical player" playing the story's fights IN ORDER, with the
// party growing by EXP from those fights only (no grinding). Used by progression.test.ts to lock
// the level curve: every fight is won on the first try most of the time, and the starter
// arrives in each town inside the intended level band.
//
// The typical player: the starter leads, two catches on the bench (caught at the level the grass
// offers), every trainer fought once, a few wild battles where the path crosses grass, chart-reading
// move choice (gauntlet.ts `smart`), Patches in battle when low and between fights, a full heal at
// every heal point the map offers. A lost fight is a white-out: heal and fight it again (counted).

import type { MonInstance } from '../../../types.ts'
import { getEncounterTable, getMove, getSpecies, getTrainer } from '../../../data/index.ts'
import { Battle } from '../battle.ts'
import { addExp, applyItemOutsideBattle, calcStats, createMon, healParty, maxHp } from '../mon.ts'
import { expForLevel } from '../stats.ts'
import { trainerBattleRequest, tutorialBattleRequest, wildBattleRequest } from '../requests.ts'
import { createRng, pickWeighted, randRange, type Rng } from '../rng.ts'
import { playerInput, type PlayerPolicy } from './gauntlet.ts'

export type Step =
  /** The rescue fight (Lv2 HalluciHound, cannot be lost). */
  | { kind: 'tutorial' }
  /** `n` wild battles from an encounter table (fought, not fled). */
  | { kind: 'wild'; table: string; n: number }
  /** Catch one wild LLMMON (it joins the party at that level; `box` sends that species to storage). */
  | { kind: 'catch'; species: string; level: number; box?: string }
  /** A trainer; `*` in the id is replaced by the player's starter. */
  | { kind: 'trainer'; id: string; heal?: boolean }
  /** A heal point (Model Center, bench, Mom). */
  | { kind: 'heal' }
  /**
   * Whether a heal point is a short walk away from here on (a Model Center in town, the gym's
   * entrance, the Bayshore Halt bench). While it is, the player walks back to heal before a trainer
   * when someone has fainted, the team is below half HP or the strongest mon is below 40%.
   */
  | { kind: 'healpoint'; near: boolean }
  /** Items picked up or bought. */
  | { kind: 'items'; bag: Record<string, number> }
  /**
   * How the player picks a lead from here on. 'starter': the starter always leads (the slice,
   * where the bench is a fresh catch). 'even': the player keeps the team level, as Founder Theo
   * teaches on the Caltrain Line - the lowest-level healthy mon leads; in a trainer battle a catch
   * more than 2 levels behind is swapped for the strongest on the first turn (both share the
   * first foe's EXP). EXP goes to every mon that took part.
   */
  | { kind: 'lead'; policy: 'starter' | 'even' }
  /** A checkpoint: the starter's level here must fall inside `band`. */
  | { kind: 'arrive'; at: string; band: [number, number] }
  /**
   * PLACEHOLDER for a stretch whose fights are not built yet: every party mon gains `n` levels
   * (Stage 4b uses it for Highway 401 until CONTENT-S4C writes the route's real steps).
   */
  | { kind: 'levels'; n: number }
  /**
   * A move tutor or a gift lesson (CONTENT-S5B: the Token Works' guide teaches one LLMMON a short move for free). The
   * typical player teaches the starter, forgetting its weakest move if the new one hits harder.
   */
  | { kind: 'teach'; move: string | string[] }
  /**
   * INTEG-S6: a probe point with no fight (the finale's gate replays Proxy's four phases at the party as it walks in):
   * the probe is called with `id` and copies of the party (restored at the World's checkpoint row) and the bag.
   */
  | { kind: 'probe'; id: string }

export interface FightStat {
  id: string
  firstTry: number
  attempts: number
  runs: number
}

export interface ProgressionReport {
  starter: string
  fights: Map<string, FightStat>
  /** checkpoint -> starter levels seen (one per run). */
  arrivals: Map<string, number[]>
  /** checkpoint -> the whole party's levels, per run ("16/14/13"). */
  parties: Map<string, string[]>
  /** checkpoint -> the band it should fall in. */
  bands: Map<string, [number, number]>
}

/**
 * Plays one battle with the `smart` policy. `swapTo` >= 0: the lead is a catch being switch-trained
 * (Theo's tip on the Caltrain Line): on the first command it swaps for party[swapTo], so both share
 * the first foe's EXP without the catch taking a hit.
 */
function battle(b: Battle, rng: Rng, bag: Record<string, number>, party: MonInstance[], swapTo = -1, policy: PlayerPolicy = 'smart'): boolean {
  b.start()
  for (let steps = 0; b.getPrompt().kind !== 'end'; steps++) {
    if (steps > 600) return false
    let input = playerInput(b, rng, policy, bag)
    if (swapTo >= 0 && b.getPrompt().kind === 'action') {
      const sw = { type: 'switch' as const, partyIndex: swapTo }
      if (b.validate(sw) === null && party[swapTo].hp > 0) input = sw
      swapTo = -1
    }
    const err = b.validate(input)
    // (an input the battle refuses: use a move that still has PP, CONTENT-S5B; long Token Budget fights run moves dry)
    const safe = Math.max(0, b.getView().player.moves.findIndex((m) => m.pp > 0))
    b.submit(err ? { type: 'fight', moveIndex: safe } : input)
  }
  return b.result!.outcome === 'win'
}

/** A move the typical player is offered: kept in a free slot, or over the weakest move if it hits harder (gauntlet.ts's learn policy). */
function learnTypical(m: MonInstance, moveId: string, always = false): void {
  if (m.moves.some((x) => x.id === moveId)) return
  const mv = getMove(moveId)
  if (m.moves.length < 4) {
    m.moves.push({ id: moveId, pp: mv.pp })
    return
  }
  const powers = m.moves.map((x) => getMove(x.id).power)
  const low = Math.min(...powers)
  if (mv.power > low || always) m.moves[powers.indexOf(low)] = { id: moveId, pp: mv.pp }
}

/**
 * Patch whoever is below half HP (a player tidying up between fights), keeping one Patch per fight. INTEG-S5: far from
 * a heal point (`healpoint near: false`: a route or a dungeon) the player also spends Max Patches.
 */
function patchUp(party: MonInstance[], bag: Record<string, number>, far = false): void {
  for (const m of party) {
    for (const id of far ? ['patch', 'big_patch', 'max_patch'] : ['patch', 'big_patch']) {
      while ((bag[id] ?? 0) > 1 && m.hp > 0 && m.hp < maxHp(m) * 0.5 && applyItemOutsideBattle(id, m).ok) bag[id]--
    }
    // a Rate Reset (Act 3) when its moves are nearly out of PP
    const pp = m.moves.reduce((a, x) => a + x.pp, 0) / Math.max(1, m.moves.reduce((a, x) => a + getMove(x.id).pp, 0))
    if (far && (bag.rate_reset ?? 0) > 0 && m.hp > 0 && pp < 0.3 && applyItemOutsideBattle('rate_reset', m).ok) bag.rate_reset--
  }
}

/**
 * Puts the chosen lead in slot 0 (a fainted mon never leads). Returns the party index to swap to on
 * the first turn (switch-training), or -1.
 */
function chooseLead(party: MonInstance[], policy: 'starter' | 'even', wild: boolean, starterUid: string): number {
  const alive = party.filter((m) => m.hp > 0)
  if (!alive.length) return -1
  let lead = alive.find((m) => m.uid === starterUid) ?? alive[0]
  let swap: MonInstance | undefined
  if (policy === 'even') {
    const weakest = alive.reduce((a, m) => (m.level < a.level ? m : a))
    const strongest = alive.reduce((a, m) => (m.level > a.level ? m : a))
    lead = weakest
    // a catch well behind the strongest is switch-trained in trainer battles, not thrown in
    if (!wild && weakest.level < strongest.level - 2) swap = strongest
  }
  const i = party.indexOf(lead)
  if (i > 0) [party[0], party[i]] = [party[i], party[0]]
  return swap ? party.indexOf(swap) : -1
}

function rollWild(table: string, rng: Rng): MonInstance {
  const t = getEncounterTable(table)
  const slot = pickWeighted(rng, t.slots, (s) => s.rate)
  return createMon(slot.speciesId, randRange(rng, slot.minLevel, slot.maxLevel), rng)
}

/**
 * Called just before the typical player fights trainer step `id` (as written in the STORY, `*` kept),
 * with COPIES of the party (healed the way the player would heal for it) and the bag: the leader gates
 * (Act 2+, docs/BATTLE_API.md "Leader balance") replay that fight with other player policies at the
 * real no-grind arrival party. `run` is the playthrough's index.
 */
export type Probe = (id: string, at: { party: MonInstance[]; bag: Record<string, number>; badges: string[]; run: number }) => void

/** One playthrough of `steps` with `starter`. Mutates the report. */
function playOnce(starter: string, steps: Step[], seed: number, report: ProgressionReport, probe?: Probe, run = 0): void {
  const rng = createRng(seed)
  const party: MonInstance[] = [createMon(starter, 5, rng)]
  const bag: Record<string, number> = {}
  const badges: string[] = []
  const starterUid = party[0].uid
  let policy: 'starter' | 'even' = 'starter'
  let near = false
  const fightOnce = (label: string, make: () => Battle, wild = false): void => {
    const st = report.fights.get(label) ?? { id: label, firstTry: 0, attempts: 0, runs: 0 }
    report.fights.set(label, st)
    st.runs++
    for (let attempt = 0; attempt < 6; attempt++) {
      patchUp(party, bag, !near)
      if (!party.some((m) => m.hp > 0)) healParty(party)
      const hp = party.reduce((a, m) => a + m.hp, 0) / party.reduce((a, m) => a + maxHp(m), 0)
      const strongest = party.reduce((a, m) => (m.level > a.level ? m : a))
      if (near && !wild && (party.some((m) => m.hp <= 0) || hp < 0.5 || strongest.hp < maxHp(strongest) * 0.4)) healParty(party)
      const swap = chooseLead(party, policy, wild, starterUid)
      st.attempts++
      const won = battle(make(), rng, bag, party, swap)
      if (won) { if (attempt === 0) st.firstTry++; return }
      healParty(party) // white-out: back at the last heal point
    }
  }
  for (const s of steps) {
    if (s.kind === 'tutorial') {
      const b = new Battle({ request: tutorialBattleRequest(rng, 2), party, bag, rng })
      battle(b, rng, bag, party)
      healParty(party)
    } else if (s.kind === 'wild') {
      for (let i = 0; i < s.n; i++) {
        fightOnce(`wild ${s.table}`, () => new Battle({ request: wildBattleRequest(rollWild(s.table, rng), { arena: getEncounterTable(s.table).arena }), party, bag, rng, context: { badges, expShare: (bag.distill_link ?? 0) > 0 } }), true)
      }
    } else if (s.kind === 'catch') {
      if (s.box) {
        const i = party.findIndex((m) => m.uid.startsWith(`${s.box}-`))
        if (i >= 0) party.splice(i, 1)
      }
      party.push(createMon(s.species, s.level, rng))
    } else if (s.kind === 'trainer') {
      const id = s.id.replace('*', starter)
      if (s.heal) healParty(party)
      if (probe) {
        const copy = party.map((m) => structuredClone(m))
        const bagCopy = { ...bag }
        if (near) healParty(copy)
        else patchUp(copy, bagCopy, true)
        probe(s.id, { party: copy, bag: bagCopy, badges: [...badges], run })
      }
      fightOnce(s.id, () => new Battle({ request: trainerBattleRequest(id, rng), party, bag, rng, context: { badges, expShare: (bag.distill_link ?? 0) > 0 } }))
      const badge = getTrainer(id).badge
      if (badge) badges.push(badge)
    } else if (s.kind === 'probe') {
      if (probe) {
        const copy = party.map((m) => structuredClone(m))
        healParty(copy)
        probe(s.id, { party: copy, bag: { ...bag }, badges: [...badges], run })
      }
    } else if (s.kind === 'lead') {
      policy = s.policy
    } else if (s.kind === 'healpoint') {
      near = s.near
    } else if (s.kind === 'heal') {
      healParty(party)
    } else if (s.kind === 'items') {
      for (const [k, v] of Object.entries(s.bag)) bag[k] = (bag[k] ?? 0) + v
    } else if (s.kind === 'levels') {
      for (const m of party) {
        const from = m.level
        const target = Math.min(100, m.level + s.n)
        for (let k = 0; k < 200 && m.level < target; k++) addExp(m, Math.max(1, expForLevel(getSpecies(m.speciesId).growth, m.level + 1) - m.exp))
        // CONTENT-S5B: the moves those levels teach, kept the way the typical player keeps them (in battle they would
        // have come through the learn prompt; addExp alone skips them)
        for (const e of getSpecies(m.speciesId).learnset) if (e.level > from && e.level <= m.level) learnTypical(m, e.move)
      }
    } else if (s.kind === 'teach') {
      const m = party.find((x) => x.uid === starterUid)
      // offered a choice: the move that suits the starter's stronger attacking stat
      if (m) {
        const st = calcStats(m)
        const pick = typeof s.move === 'string' ? s.move : (s.move.find((id) => getMove(id).category === (st.atk >= st.spa ? 'physical' : 'special')) ?? s.move[0])
        // the guide offers it for Gym 8's meter: the typical player takes it, over the weakest move if it has four
        learnTypical(m, pick, true)
      }
    } else if (s.kind === 'arrive') {
      const lv = report.arrivals.get(s.at) ?? []
      lv.push(party.find((m) => m.uid === starterUid)!.level)
      report.arrivals.set(s.at, lv)
      report.parties.set(s.at, [...(report.parties.get(s.at) ?? []), party.map((m) => m.level).sort((a, b) => b - a).join('/')])
      report.bands.set(s.at, s.band)
    }
  }
}

/**
 * Replays trainer `trainerId` from a probe's copies with another player policy. The starter leads (a big
 * fight is no place to switch-train). smart = the sensible player (type chart, switches, medicine, the
 * arena's counter-play); spam = the same player ignoring the arena rule (its best move every turn);
 * careless = random moves, no items, no voluntary switches; mash = its best move every turn, no items, no
 * voluntary switches.
 */
export function replayFight(trainerId: string, starter: string, at: { party: MonInstance[]; bag: Record<string, number>; badges: string[] }, policy: PlayerPolicy, seed: number): boolean {
  const rng = createRng(seed)
  const party = at.party.map((m) => structuredClone(m))
  const bag = policy === 'careless' || policy === 'mash' ? {} : { ...at.bag }
  const starterUid = party.find((m) => m.uid.startsWith(`${starter}-`))?.uid ?? party[0].uid
  chooseLead(party, 'starter', false, starterUid)
  const b = new Battle({ request: trainerBattleRequest(trainerId.replace('*', starter), rng), party, bag, rng, context: { badges: at.badges, expShare: (at.bag.distill_link ?? 0) > 0 } })
  return battle(b, rng, bag, party, -1, policy)
}

/** INTEG-S6: the typical player's own first try at trainer `trainerId` from a probe's copies (even lead, switch-training). */
export function replayTypical(trainerId: string, starter: string, at: { party: MonInstance[]; bag: Record<string, number>; badges: string[] }, seed: number): boolean {
  const rng = createRng(seed)
  const party = at.party.map((m) => structuredClone(m))
  const bag = { ...at.bag }
  const starterUid = party.find((m) => m.uid.startsWith(`${starter}-`))?.uid ?? party[0].uid
  const swap = chooseLead(party, 'even', false, starterUid)
  const b = new Battle({ request: trainerBattleRequest(trainerId.replace('*', starter), rng), party, bag, rng, context: { badges: at.badges, expShare: (at.bag.distill_link ?? 0) > 0 } })
  return battle(b, rng, bag, party, swap)
}

export function playProgression(starter: string, steps: Step[], runs: number, seed = 1, probe?: Probe): ProgressionReport {
  const report: ProgressionReport = { starter, fights: new Map(), arrivals: new Map(), parties: new Map(), bands: new Map() }
  for (let i = 0; i < runs; i++) playOnce(starter, steps, seed + i * 7919, report, probe, i)
  return report
}

export const median = (a: number[]): number => {
  const s = [...a].sort((x, y) => x - y)
  return s[Math.floor(s.length / 2)]
}
