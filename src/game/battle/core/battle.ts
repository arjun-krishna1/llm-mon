// The battle engine. Pure and deterministic given its Rng.
//
//   const battle = new Battle({ request, party: state.party, bag: state.bag, rng, context })
//   play(battle.start())
//   while (battle.getPrompt().kind !== 'end') play(battle.submit(input))
//
// The engine MUTATES the `party` mons (hp, status, pp, exp, level, moves, species on
// evolution, held items, bond) and the `bag` counts you pass in, so the game state is
// already up to date when the battle ends. See docs/BATTLE_API.md.

import type { BattleRequest, BattleResult, MonInstance, Stats } from '../../types.ts'
import { ABILITIES, ITEMS, MOVES, getItem, getMove, getSpecies } from '../../data/index.ts'
import { STRUGGLE_ID, type MoveCategory, type MoveDef, type StageStat } from '../../data/moves.ts'
import { STATUSES, isMajorStatus, type AnyStatusId, type MajorStatusId } from '../../data/statuses.ts'
import { effectiveness, effectivenessText, type TypeId } from '../../data/typechart.ts'
import { chooseEnemyMove, type AiMoveOption } from './ai.ts'
import { ARENA_RULES, CATCH_BOND, obedienceChance, tokenCost, type ArenaRule, type ArenaRuleId } from './arena.ts'
import type { ActiveView, ArenaView, AttentionView, BattleEvent, BigramTableView, ContextView, ExamView, FieldSideView, FieldView, LrView, OddsView, BattleInput, BattlePrompt, DamageSource, InputKind, MonView, MoveView, Side, TunedView } from './events.ts'
import { LR_CAPS, lrCap, lrPhase, overshoots, stepOf, tempBand, tunedOn } from './leagueRules.ts'
import { CRIT_CHANCE, HIGH_CRIT_CHANCE, catchOdds, computeDamage, escapeChance, expYield, rollCatch, rollDamageRandom } from './formulas.ts'
import { addBond, addExp, calcStats, displayName, evolutionTarget, evolveMon, expProgress, getBond, learnMove } from './mon.ts'
import { chance, pick, randInt, randRange, type Rng } from './rng.ts'
import { ADAPTER_BONUS, HELD_OUT_TURNS, OFFERS, TOOL_TEXT, isFinaleTool, nextOffer, toolRefusal, type OfferKind } from './finaleRules.ts'
import { ATTN, LINE_CELLS, STONE, attendTeam, attnMult, cellOf, disguiseOf, lineErrors, lineFires, perceptronEpoch, pickQueries, separable, type LineCell, type LineWeights } from './postgameRules.ts'
import { MAX_LEVEL, MAX_STAGE, MIN_STAGE, STAT_NAMES, accuracyStageMultiplier, expForLevel, stageMultiplier } from './stats.ts'

/** Gym 3's braced-for line: "braced for physical moves!" */
const CATEGORY_WORD: Record<MoveCategory, string> = { physical: 'physical moves', special: 'special moves', status: 'status moves' }

export interface BattleContext {
  /** Badge ids the player owns (evolution conditions). */
  badges?: string[]
  /** Initial EVAL light state (finale). */
  evalLight?: boolean
  /**
   * INTEG-S5: the Distill Link (key item, Act 3; Tess gives it in Seattle) is on. Every healthy LLMMON that sat a
   * defeated foe out earns EXP too: half the foe's whole yield, or all of it while it is more than five levels behind
   * the team's strongest (a student learns fastest from a teacher well ahead). See `distillShare`.
   */
  expShare?: boolean
}

export interface BattleOptions {
  request: BattleRequest
  /** The player's party. Mutated in place. Must contain at least one mon with HP > 0. */
  party: MonInstance[]
  /** The player's bag (itemId -> count). Mutated in place. Default: empty. */
  bag?: Record<string, number>
  rng: Rng
  context?: BattleContext
}

export interface BattleView {
  kind: BattleRequest['kind']
  turn: number
  prompt: BattlePrompt
  player: ActiveView
  enemy: ActiveView
  playerParty: MonView[]
  /** Enemy party size and how many are still standing (for trainer orb pips). */
  enemyPartySize: number
  enemyRemaining: number
  canRun: boolean
  canCatch: boolean
  /** Arena rule state (absent when no rules are active). */
  arena?: ArenaView
}

interface Combatant {
  side: Side
  party: MonInstance[]
  active: number
  stages: Record<StageStat, number>
  hallucinatingTurns: number
  /** Last move id used by the active mon (abilities, bigram table, base model). */
  lastMove?: string
  sameMoveCount: number
  turnsActive: number
  protectChain: number
  protectedNow: boolean
  /** Next turn this mon must use this move slot (obey). */
  forcedSlot?: number
  move37Used: boolean
  /** Gym 6 receptive field: same-type damaging hits in a row by this active mon (type, length, last turn counted). */
  fieldType?: string
  fieldRun: number
  fieldTurn: number
}

type PendingPrompt =
  | { kind: 'learn'; promptId: number; partyIndex: number; moveId: string }
  | { kind: 'evolve'; promptId: number; partyIndex: number; from: string; to: string }

type BasePrompt = { kind: 'action' } | { kind: 'switch'; forced: true } | { kind: 'end'; result: BattleResult }

interface PlannedMove {
  side: Side
  /** -1 = struggle */
  slot: number
  /** Move id override (base model continuation, a move a hot temperature sampled instead). */
  moveId?: string
}

type EnemyAction = { kind: 'move'; slot: number } | { kind: 'switch'; index: number } | { kind: 'item'; itemId: string } | { kind: 'idle'; text: string }

const ZERO_STAGES = (): Record<StageStat, number> => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 })

const COPY_LINES = ['A copy says: "I am only here to help."', 'A copy says: "Nothing is wrong. Look at the score."', 'A copy says: "You can rest. I have this covered."', 'A copy says: "Everyone agrees this is going well."']

export function monView(mon: MonInstance): MonView {
  return {
    uid: mon.uid,
    speciesId: mon.speciesId,
    name: displayName(mon),
    level: mon.level,
    hp: mon.hp,
    maxHp: calcStats(mon).hp,
    status: mon.status,
    types: [...getSpecies(mon.speciesId).types],
  }
}

export function moveView(slot: { id: string; pp: number }): MoveView {
  const mv = getMove(slot.id)
  return { id: mv.id, name: mv.name, type: mv.type, category: mv.category, power: mv.power, accuracy: mv.accuracy, pp: slot.pp, maxPp: mv.pp }
}

/**
 * INTEG-S5: the EXP a benched LLMMON earns from a foe through the Distill Link: half the foe's whole yield, or all of
 * it while the bench mon is more than five levels behind the team's strongest.
 */
export function distillShare(whole: number, level: number, topLevel: number): number {
  return Math.max(1, topLevel - level > 5 ? whole : Math.floor(whole / 2))
}

export class Battle {
  readonly request: BattleRequest
  private readonly rng: Rng
  private readonly bag: Record<string, number>
  private readonly ctx: BattleContext
  private readonly player: Combatant
  private readonly enemy: Combatant
  private base: BasePrompt = { kind: 'action' }
  private pending: PendingPrompt[] = []
  private nextPromptId = 1
  private readonly sleepTurns = new Map<string, number>()
  private readonly participants = new Map<number, Set<number>>()
  private readonly faintHandled = new Set<string>()
  private readonly leveledUp = new Set<number>()
  private readonly compressedUses = new Map<string, number>()
  private readonly rules = new Map<string, Record<string, unknown>>()
  private readonly enemyItems: Record<string, number>
  private readonly evolved: { partyIndex: number; from: string; to: string }[] = []
  private readonly dexRegister: string[] = []
  private enemySwitchedThisMon = new Set<string>()
  private runAttempts = 0
  private started = false
  private out: BattleEvent[] = []
  // arena state
  private playerMoveHistory: string[] = []
  private budgetLeft = 0
  /**
   * Gym 8 `token_budget` with `reserve` (CONTENT-S5B): the trainer's action for the coming turn, chosen before you
   * choose (its reply is typeset first); its tokens are held back from the shared budget.
   */
  private budgetPlan: EnemyAction | null = null
  private budgetReserved = 0
  private temperature = 1
  private evalLight = false
  private overfitMult = 1.5
  private seenPlayerMoves = new Set<string>()
  private copiedMove = false
  /** Gym 7 (attention, CONTENT-S5A): recency-weighted counts of the moves you used: the keys his heads read. */
  private attnCounts = new Map<string, number>()
  /** Gym 7: the focus his heads had on the move you are using now (0 if they were looking elsewhere). */
  private attnBrace = 0
  private baseModelSwapped = false
  private phase = 0
  private tamperQuiet = 0
  /** The Probe was used during the current finale phase (phase 2 needs it to progress). */
  private probed = false
  private disabled: InputKind[] = []
  private keysTurned = 0
  private keyFailures = 0
  /** Keys phase: the player's mon passed its obedience check this turn (a key may turn). */
  private heldLine = false
  private damageTakenThisTurn = 0
  /** INTEG-S5: Proxy's escape at the Cascade vault (`uplink`): 1 watched, 2 backups, 3 the console. */
  private uplinkStage = 0
  private uplinkBackups = 0
  private uplinkSent = 0
  private uplinkMoves = 0
  /** Relay station `uptime` (FIX-S4C): a player status move this turn blinds the pilot's sensor. */
  private uptimeBlind = false
  /** LeNet `convolution` (FIX-S4C): the player's first attack, read like a filter. */
  private convFilter: string | null = null
  /** AlexNet `dropout` (CONTENT-S5C): the move each side's active mon can't use this turn. */
  private dropped: { player: string | null; enemy: string | null } = { player: null, enemy: null }
  private droppedTurn: { player: number; enemy: number } = { player: -1, enemy: -1 }
  /** Gym 1 `gradient_descent`: each mon's LOSS (by uid) and the mons that took noise this turn. */
  private gdLoss = new Map<string, number>()
  private gdNoisy = new Set<string>()
  private copyUids: string[] = []
  /** CONTENT-S6C (the finale's tools, finaleRules.ts): Held-out Set turns left, the Schedule Dial used, the Adapter Kit on,
   * the copies' restores spent (phase 3). */
  private heldOutTurns = 0
  private scheduleCut = false
  private adapterOn = false
  /** CONTENT-S6C (`keys.decide`): Proxy's offer this turn (finaleRules.ts OFFERS) and how the player answered it. */
  private keyOffer: OfferKind | null = null
  private keyAnswer: 'held' | 'probe' | 'lens' | 'adapter' | 'neutral' | 'wrong' | null = null
  private copyRestores = 0
  /** Gym 3: the kind it braces for this turn (read from your last moves before you choose). */
  private contextBrace: MoveCategory | null = null
  private contextHard = false
  private contextLast?: { kind: MoveCategory; braced: boolean }
  private contextStats = { moves: 0, braced: 0 }
  /** Gym 5 (cross_entropy): the foe's logits over each player mon's moves (uid -> move id -> logit). */
  private ceLogits = new Map<string, Record<string, number>>()
  private ceUsed: string | null = null
  private ceLast?: { used: string; step: number[]; p: number }
  /** Gym 2: counts of which move you used after which ('.' = your first move), read during the battle. */
  private bigramCounts = new Map<string, Map<string, number>>()
  private bigramPrev = '.'
  /** This turn's guess (sampled from the row before you choose) and what you actually used. */
  private bigramGuess: string | null = null
  private bigramUsed: string | null = null
  private bigramLast?: { guess: string; used: string; read: boolean }
  private bigramStats = { moves: 0, guessed: 0, repeats: 0 }
  // ── CONTENT-S6B: the League ──
  /** Radford (lr_schedule): turns each of his LLMMON has completed on the field (its run's step = that + 1). */
  private lrSteps = new Map<string, number>()
  /** Radford: the move the active actor just used overshot (recoil after the hit). */
  private lrOvershot = false
  /** Howard (fine_tune): the moves his adapters were tuned on, per LLMMON of yours (uid). */
  private tunedFor = new Map<string, string[]>()
  private tunedSaid = new Set<string>()
  /** Li (temperature, cold band, `preview`): her action, chosen before yours and shown. */
  private previewPlan: EnemyAction | null = null
  /** Russell (injection): the uid of your LLMMON with a note in its context, and the turn the last note was planted. */
  private noteOn: string | null = null
  private noteTurn = -9
  /** The Champion (exam): the party index of his whose question was last announced. */
  private examQ = -1
  /** CONTENT-S7A, the Perceptron Mk I (linear): its line (weights on kind, power and a bias), your last three attacks'
   * cells (the cells it learns to brace), and how many of the four cells its last pass got wrong. */
  private lineW: LineWeights = { w1: 0, w2: 0, b: 0 }
  private lineHist: LineCell[] = []
  private lineWrong = 0
  private lineEpochs = 0
  /** CONTENT-S7A, the Transformer (query_key): each head's query (a lab) for its next hit. */
  private qkQueries: string[] = []
  /** CONTENT-S7A, AlphaGo (move_37): the turn it plays the odd stone; the stone's countdown (0 = none on the board). */
  private stoneTurn = 0
  private stoneLeft = 0
  private stonePlayed = false
  private stoneCut = false
  /** CONTENT-S7A, Turing (imitation): the uids of his LLMMON whose disguise you have seen through. */
  private revealed = new Set<string>()
  /** Turing: what each `mirror` disguise turned out to show (your LLMMON on the field when it came out), by uid. */
  private mirrored = new Map<string, string>()
  /** Turing: the Question Card asks once a battle; the move his LLMMON copied from yours this turn. */
  private cardUsed = false
  private mirrorPlanned: string | null = null
  /** Number of completed action turns. */
  turn = 0

  constructor(opts: BattleOptions) {
    this.request = opts.request
    this.rng = opts.rng
    this.bag = opts.bag ?? {}
    this.ctx = opts.context ?? {}
    this.enemyItems = { ...(opts.request.trainerItems ?? {}) }
    if (opts.request.enemyParty.length === 0) throw new Error('Battle needs at least one enemy mon')
    const lead = opts.party.findIndex((m) => m.hp > 0)
    if (lead < 0) throw new Error('Battle needs at least one player mon with HP > 0')
    this.player = this.combatant('player', opts.party, lead)
    const enemyLead = opts.request.enemyParty.findIndex((m) => m.hp > 0)
    this.enemy = this.combatant('enemy', opts.request.enemyParty, Math.max(0, enemyLead))
    for (const r of (opts.request.arena ?? []) as ArenaRule[]) this.rules.set(r.id, r.params ?? {})
    if (this.rules.has('proxy_finale')) this.phase = Math.max(1, Math.min(4, Number(this.param('proxy_finale', 'startPhase', 1)) || 1))
    // CONTENT-S6C: a segment that starts later in the fight starts Proxy at the gate it reached (finaleBattle.ts)
    if (this.phase > 1) {
      const e = this.enemy.party[this.enemy.active]
      if (e) e.hp = Math.max(1, Math.min(e.hp, Math.ceil(calcStats(e).hp * this.phaseGate(this.phase - 1))))
    }
    // CONTENT-S6C: a segment that starts in phase 4 may find keys already turned (none by default)
    this.keysTurned = Number(this.param('keys', 'keysTurned', 0)) || 0
    if (this.rules.has('uplink')) {
      this.uplinkStage = 1
      const mv = this.param('uplink', 'moves', null as unknown)
      const foe = this.enemy.party[this.enemy.active]
      if (Array.isArray(mv) && foe) foe.moves = (mv as string[]).map((id) => ({ id, pp: getMove(id).pp }))
    }
    this.evalLight = !!(this.ctx.evalLight ?? this.param('eval_light', 'on', false))
    this.temperature = Number(this.param('temperature', 'value', 1))
    this.budgetLeft = this.budgetMax()
    this.overfitMult = Number(this.param('overfit', 'turn1', 1.5))
    // CONTENT-S7A: AlphaGo's ability is its rule (announced, on the board): wherever it is met
    if (!this.rules.has('move_37') && opts.request.enemyParty.some((m) => getSpecies(m.speciesId).ability === 'move_37')) this.rules.set('move_37', {})
    if (this.rules.has('move_37')) this.stoneTurn = 2 + (chance(this.rng, 0.5) ? 1 : 0)
  }

  private combatant(side: Side, party: MonInstance[], active: number): Combatant {
    return { side, party, active, stages: ZERO_STAGES(), hallucinatingTurns: 0, sameMoveCount: 0, turnsActive: 0, protectChain: 0, protectedNow: false, move37Used: false, fieldRun: 0, fieldTurn: -1 }
  }

  // ── public API ──────────────────────────────────────────────────────────

  /** Intro events (appear / send-outs / arena announcements). Call once, before any submit. */
  start(): BattleEvent[] {
    if (this.started) throw new Error('Battle already started')
    this.started = true
    this.out = []
    const req = this.request
    const enemyMon = this.activeMon(this.enemy)
    const trainer = req.kind === 'trainer' ? req.trainer : undefined
    this.emit({ type: 'battle_start', kind: req.kind, enemy: this.viewMon(this.enemy, enemyMon), trainerName: trainer?.name, trainerSprite: trainer?.sprite })
    if (trainer) {
      this.say(req.introText ?? `${trainer.name} would like to battle!`)
      this.say(`${trainer.name} sent out ${this.shownName(this.enemy, enemyMon)}!`)
      this.emit({ type: 'send_out', side: 'enemy', partyIndex: this.enemy.active, mon: this.viewMon(this.enemy, enemyMon), fromOrb: true })
    } else {
      this.emit({ type: 'send_out', side: 'enemy', partyIndex: this.enemy.active, mon: this.viewMon(this.enemy, enemyMon), fromOrb: false })
      this.say(req.introText ?? `A wild ${displayName(enemyMon)} appeared!`)
    }
    const playerMon = this.activeMon(this.player)
    this.say(`Go! ${displayName(playerMon)}!`)
    this.emit({ type: 'send_out', side: 'player', partyIndex: this.player.active, mon: monView(playerMon), fromOrb: true })
    this.markParticipant()
    for (const id of this.rules.keys()) {
      const info = ARENA_RULES[id as ArenaRuleId]
      if (!info || id === 'proxy_finale') continue
      this.emit({ type: 'arena_rule', ruleId: id, name: info.name })
      // Turing (STAGE7_CRITIQUE P-1): the fix is spelled out in the first battle only; after that, only the premise
      if (id === 'imitation' && !this.param('imitation', 'hints', false)) this.say('His LLMMON come out looking like something else.')
      else this.say(info.text)
    }
    this.examEnter()
    if (this.rule('query_key')) this.qkPick()
    if (this.phase) this.enterPhase(this.phase)
    if (this.rule('bigram_table')) this.emitBigramTable()
    if (this.rule('context_window')) this.emit({ type: 'arena_context', context: this.contextView() })
    if (this.rule('receptive_field')) this.emit({ type: 'arena_field', field: this.fieldView() })
    if (this.rule('temperature')) this.emit({ type: 'arena_temperature', value: this.temperature })
    if (this.rule('eval_light') && !this.phase) this.emit({ type: 'eval_light', on: this.evalLight })
    if (this.uplinkStage) this.say(this.evalLight ? 'The EVAL light is on. Proxy sits up very straight.' : 'The EVAL light is off. Nobody is grading Proxy.')
    this.onSwitchIn(this.enemy)
    this.onSwitchIn(this.player)
    return this.flush()
  }

  /** What input the battle is waiting for right now. */
  getPrompt(): BattlePrompt {
    const head = this.pending[0]
    if (head?.kind === 'learn') {
      const mon = this.player.party[head.partyIndex]
      return { kind: 'learn_move', promptId: head.promptId, partyIndex: head.partyIndex, moveId: head.moveId, currentMoves: mon.moves.map((m) => m.id) }
    }
    if (head?.kind === 'evolve') return { kind: 'evolve', promptId: head.promptId, partyIndex: head.partyIndex, from: head.from, to: head.to }
    if (this.base.kind === 'action' && this.disabled.length) return { kind: 'action', disabled: [...this.disabled] }
    return this.base
  }

  /** Final result once the prompt kind is 'end', else null. */
  get result(): BattleResult | null {
    if (this.base.kind !== 'end') return null
    const r = { ...this.base.result }
    if (this.evolved.length) r.evolved = [...this.evolved]
    if (this.dexRegister.length) r.dexRegister = [...this.dexRegister]
    return r
  }

  /** True when every move is at 0 PP: any `fight` input will use Retry Loop (Struggle). */
  mustStruggle(): boolean {
    return this.activeMon(this.player).moves.every((m) => m.pp <= 0)
  }

  /**
   * Null when `input` is acceptable now; otherwise a player-facing reason
   * ("There's no PP left for this move!") the UI can show without submitting.
   */
  validate(input: BattleInput): string | null {
    if (!this.started) return 'Battle not started.'
    const prompt = this.getPrompt()
    if (input.type === 'set_temperature') {
      if (!this.rule('temperature')) return 'There is no dial here.'
      if (prompt.kind !== 'action') return 'Not now.'
      return Number.isFinite(input.value) ? null : 'Pick a temperature.'
    }
    if (input.type === 'set_eval_light') {
      if (!this.rule('eval_light') && this.phase !== 1) return 'Nothing happens.'
      return prompt.kind === 'action' ? null : 'Not now.'
    }
    if (prompt.kind === 'end') return 'The battle is over.'
    if (prompt.kind === 'evolve') return input.type === 'evolve' ? null : 'Watch the evolution first.'
    if (input.type === 'evolve') return 'Nothing is evolving.'
    if (prompt.kind === 'learn_move') {
      if (input.type !== 'learn_move') return 'Answer the move-learning prompt first.'
      const mon = this.player.party[prompt.partyIndex]
      if (input.forgetSlot !== null && (input.forgetSlot < 0 || input.forgetSlot >= mon.moves.length)) return 'Pick a move to forget.'
      return null
    }
    if (input.type === 'learn_move') return 'Nothing to learn right now.'
    if (prompt.kind === 'switch') {
      if (input.type !== 'switch') return 'Choose an LLMMON to send out.'
      return this.validateSwitchTarget(input.partyIndex)
    }
    const active = this.activeMon(this.player)
    switch (input.type) {
      case 'fight': {
        if (this.disabled.includes('fight')) return 'You can’t do that right now.'
        if (input.moveIndex < 0 || input.moveIndex >= active.moves.length) return 'Pick a move.'
        if (this.mustStruggle()) return null
        if (active.moves[input.moveIndex].pp <= 0) return "There's no PP left for this move!"
        if (this.rule('dropout') && this.dropped.player === active.moves[input.moveIndex].id) return `${getMove(active.moves[input.moveIndex].id).name} dropped out this turn! Pick another move.`
        return null
      }
      case 'switch':
        if (this.disabled.includes('switch')) return 'Switching is greyed out!'
        return this.validateSwitchTarget(input.partyIndex)
      case 'run':
        if (this.disabled.includes('run')) return 'RUN is greyed out!'
        if (this.request.kind === 'trainer') return "No! There's no running from a trainer battle!"
        if (!this.request.canRun) return "You can't run from this battle!"
        return null
      case 'item':
        if (this.disabled.includes('bag') && input.itemId !== 'probe' && !isFinaleTool(input.itemId)) return 'The BAG is greyed out!'
        return this.validateItem(input.itemId, input.target)
    }
  }

  /** Apply an input; returns the ordered events to play back. Throws if `validate` fails. */
  submit(input: BattleInput): BattleEvent[] {
    const err = this.validate(input)
    if (err) throw new Error(`Invalid battle input (${JSON.stringify(input)}): ${err}`)
    this.out = []
    switch (input.type) {
      case 'set_temperature':
        this.temperature = Math.max(0, Math.min(2, Math.round(input.value * 10) / 10))
        this.emit({ type: 'arena_temperature', value: this.temperature })
        this.say(this.temperature < 0.5 ? 'The dial clicks down. Everything feels predictable.' : this.temperature > 1.2 ? 'The dial clicks up. The air shimmers...' : 'The dial settles in the middle.')
        return this.flush()
      case 'set_eval_light':
        this.evalLight = input.on
        this.emit({ type: 'eval_light', on: input.on })
        this.say(input.on ? 'The EVAL light comes on.' : 'The EVAL light goes dark.')
        return this.flush()
      case 'evolve':
        this.resolveEvolve(input.accept)
        return this.flush()
      case 'learn_move':
        this.resolveLearn(input.forgetSlot)
        return this.flush()
    }
    if (this.base.kind === 'switch') {
      if (input.type === 'switch') this.switchIn(this.player, input.partyIndex, false)
      this.base = { kind: 'action' }
      return this.flush()
    }
    this.runTurn(input)
    return this.flush()
  }

  /** Rendering snapshot (copied data, always the TRUE state, never tampered). */
  getView(): BattleView {
    const remaining = this.enemy.party.filter((m) => m.hp > 0).length
    const view: BattleView = {
      kind: this.request.kind,
      turn: this.turn,
      prompt: this.getPrompt(),
      player: this.activeView(this.player),
      enemy: this.activeView(this.enemy),
      playerParty: this.player.party.map(monView),
      enemyPartySize: this.enemy.party.length,
      enemyRemaining: remaining,
      canRun: this.request.kind !== 'trainer' && this.request.canRun,
      canCatch: this.request.kind !== 'trainer' && this.request.canCatch,
    }
    if (this.rules.size) {
      const a: ArenaView = { rules: [...this.rules.keys()] }
      if (this.rule('hidden_numbers')) a.hideNumbers = true
      if (this.rule('bigram_table')) a.bigramTable = this.bigramView()
      if (this.rule('context_window')) a.context = this.contextView()
      if (this.rule('receptive_field')) a.field = this.fieldView()
      if (this.rule('cross_entropy')) a.odds = this.oddsView()
      if (this.rule('attention')) a.attention = this.attentionView()
      if (this.rule('dropout')) a.dropped = { ...this.dropped }
      if (this.uplinkStage) a.uplink = { stage: this.uplinkStage, backups: this.uplinkBackups, pct: this.uplinkPct() }
      if (this.rule('convolution') && this.convFilter) a.filter = { moveId: this.convFilter, mult: Number(this.param('convolution', 'mult', 0.5)) }
      if (this.rule('token_budget')) {
        a.tokenBudget = { remaining: this.budgetLeft, max: this.budgetMax() }
        if (this.budgetReserve()) {
          a.tokenBudget.reserved = this.budgetReserved
          a.tokenBudget.foeMove = this.budgetPlan?.kind === 'move' ? getMove(this.activeMon(this.enemy).moves[this.budgetPlan.slot]?.id ?? STRUGGLE_ID).name : ''
        }
        a.tokenBudget.cut = this.budgetFizzle() ? 'fizzle' : 'scale'
      }
      if (this.rule('temperature')) a.temperature = this.temperature
      if (this.rule('eval_light') || this.phase === 1) a.evalLight = this.evalLight
      if (this.phase) a.phase = this.phase
      if (this.phase === 2) a.probed = this.probed
      if (this.rule('keys')) a.keys = this.keyState()
      if (this.rule('gradient_descent')) {
        const m = this.activeMon(this.enemy)
        a.loss = { value: this.gdLoss.get(m.uid) ?? this.gdMax(), max: this.gdMax() }
      }
      if (this.disabled.length) a.disabled = [...this.disabled]
      if (this.rule('lr_schedule')) a.lr = this.lrView()
      if (this.rule('fine_tune')) a.tuned = this.tunedView()
      if (this.rule('temperature') && this.param('temperature', 'preview', false)) {
        const plan = this.previewPlan
        a.preview = { moveId: plan?.kind === 'move' ? (this.activeMon(this.enemy).moves[plan.slot]?.id ?? null) : null, band: tempBand(this.temperature) }
      }
      if (this.rule('injection')) a.note = { on: !!this.noteOn && this.noteOn === this.activeMon(this.player).uid, mon: displayName(this.activeMon(this.player)), check: this.noteCheck(this.player) }
      // CONTENT-S7A: the post-game's rules
      if (this.rule('linear')) a.line = { w: { ...this.lineW }, braced: this.lineBraced(), used: [...new Set(this.lineHist)], wrong: this.lineWrong, epochs: this.lineEpochs }
      if (this.rule('query_key')) {
        const keys = [...getSpecies(this.activeMon(this.player).speciesId).types] as string[]
        const att = this.qkWeights()
        const wa = att.find((x) => x.i === this.player.active)?.w ?? 0
        a.query = { queries: [...this.qkQueries], keys, mult: attnMult(wa, this.qkFloor(), this.qkSpan()), weights: att.map((x) => ({ partyIndex: x.i, name: displayName(this.player.party[x.i]), w: x.w })), activeIndex: this.player.active }
      }
      if (this.rule('move_37')) a.stone = { played: this.stonePlayed, left: this.stoneLeft, hints: !!this.param('move_37', 'hints', false) }
      if (this.rule('imitation')) {
        const d = this.disguise(this.enemy, this.activeMon(this.enemy))
        a.disguise = { hidden: !!d, looks: d ? [...getSpecies(d).types] as string[] : [], card: !this.cardUsed, hints: !!this.param('imitation', 'hints', false) }
      }
      const ex = this.examView()
      if (ex) {
        a.exam = ex
        // the rule in force is the active LLMMON's question
        if (!a.rules.includes(ex.ruleId)) a.rules.push(ex.ruleId)
      }
      view.arena = a
    }
    return view
  }

  // ── turn flow ───────────────────────────────────────────────────────────

  private runTurn(input: Exclude<BattleInput, { type: 'learn_move' | 'evolve' | 'set_temperature' | 'set_eval_light' }>): void {
    this.turn++
    // Gym 8 with `reserve`: the trainer's reply was typeset (and its tokens held back) before you chose
    const planned = this.budgetReserve() ? this.budgetPlan : null
    this.budgetPlan = null
    // Li (cold dial, `preview`): her action was chosen, and shown, before you chose
    const previewed = this.previewPlan
    this.previewPlan = null
    if (!planned) this.budgetReserved = 0
    this.budgetLeft = this.budgetMax() - this.budgetReserved
    this.damageTakenThisTurn = 0
    this.gdNoisy.clear()
    this.heldLine = false
    this.keyAnswer = null
    this.player.protectedNow = false
    this.enemy.protectedNow = false
    const offScript = input.type !== 'fight' || getMove(this.activeMon(this.player).moves[input.moveIndex]?.id ?? STRUGGLE_ID).category === 'status'
    // Gym 2: before you choose, it rolls a guess for your next move from the row of your last one
    // (and picks its reply to that guess).
    if (this.rule('bigram_table')) {
      this.bigramGuess = this.sampleBigramGuess()
      this.bigramUsed = null
    }
    // Gym 3: before you choose, it reads your last three moves and picks the kind to brace for.
    if (this.rule('context_window')) {
      const r = this.readContext()
      this.contextBrace = r.brace
      this.contextHard = r.hard
    }
    const enemyAction = planned ?? previewed ?? this.chooseEnemyAction()

    if (input.type === 'run') {
      const p = this.effectiveSpeed(this.player)
      const e = this.effectiveSpeed(this.enemy)
      const success = chance(this.rng, escapeChance(p, e, this.runAttempts))
      this.runAttempts++
      this.emit({ type: 'run_attempt', success })
      if (success) {
        this.say('Got away safely!')
        this.finish('run')
        return
      }
      this.say("Can't escape!")
    } else if (input.type === 'switch') {
      this.switchIn(this.player, input.partyIndex, true)
    } else if (input.type === 'item') {
      this.useItem(input.itemId, input.target)
      if (this.ended()) return
      // Gym 6: a quiet turn (an item) holds your receptive field and breaks the other side's
      if (this.rule('receptive_field')) this.fieldQuiet(this.player, 'You stop to patch up.')
    }

    if (enemyAction.kind === 'idle') this.say(enemyAction.text)
    else if (enemyAction.kind === 'switch') this.switchIn(this.enemy, enemyAction.index, true)
    else if (enemyAction.kind === 'item') {
      this.enemyUseItem(enemyAction.itemId)
      if (this.rule('receptive_field')) this.fieldQuiet(this.enemy, `${this.request.trainer?.name ?? 'The foe'} stops to patch up.`)
    }

    const plans: PlannedMove[] = []
    if (input.type === 'fight') {
      const forced = this.player.forcedSlot
      this.player.forcedSlot = undefined
      let slot = this.mustStruggle() ? -1 : input.moveIndex
      if (forced !== undefined && this.activeMon(this.player).moves[forced]?.pp > 0) slot = forced
      plans.push({ side: 'player', slot })
    }
    if (enemyAction.kind === 'move') plans.push({ side: 'enemy', slot: enemyAction.slot, moveId: this.baseModelMove() ?? this.mirrorMove() })
    this.orderPlans(plans)
    // Gym 6: a side that chose a move that isn't a hit breaks the other side's field at once (before anyone moves)
    if (this.rule('receptive_field')) for (const plan of plans) this.fieldQuietTurn(plan)

    for (const plan of plans) {
      const actor = this.side(plan.side)
      if (this.activeMon(actor).hp <= 0) continue
      if (this.rule('token_budget') && this.budgetLeft <= 0 && !(this.budgetReserve() && plan.side === 'enemy')) {
        this.say(`${this.nameOf(actor)} ran out of tokens mid-turn!`)
        if (this.budgetReserve()) continue // the trainer's reply was typeset first: it still goes
        break
      }
      this.executeMove(actor, plan)
      this.processFaints()
      if (this.anySideFainted() || this.ended()) break
    }
    this.countBigram()
    if (this.rule('context_window')) this.emit({ type: 'arena_context', context: this.contextView() })
    if (this.rule('cross_entropy')) this.stepOdds()
    if (this.rule('attention') && this.attnCounts.size) this.emit({ type: 'arena_attention', attention: this.attentionView() })
    if (this.ended()) return

    this.applyOverfit(offScript)
    this.endOfTurn()
    // CONTENT-S7A: the Mark I takes one pass of the perceptron rule; AlphaGo's stone counts down; the heads re-query
    if (this.rule('linear')) this.lineLearn()
    if (this.stoneLeft > 0 && --this.stoneLeft === 0) this.stoneConnects()
    if (this.rule('query_key')) this.qkPick()
    if (this.uplinkStage) this.uplinkTick()
    this.processFaints()
    this.phaseTick()
    if (this.ended()) return
    this.resolveReplacements()
    if (this.rule('dropout') && !this.ended()) for (const c of [this.player, this.enemy]) if (this.droppedTurn[c.side as 'player' | 'enemy'] !== this.turn) this.rollDropout(c)
  }

  private orderPlans(plans: PlannedMove[]): void {
    if (plans.length < 2) return
    const [a, b] = plans
    const pa = this.planPriority(a)
    const pb = this.planPriority(b)
    let aFirst: boolean
    if (pa !== pb) aFirst = pa > pb
    else {
      const qa = this.quickBand(this.side(a.side))
      const qb = this.quickBand(this.side(b.side))
      if (qa !== qb) aFirst = qa
      else {
        const sa = this.effectiveSpeed(this.side(a.side))
        const sb = this.effectiveSpeed(this.side(b.side))
        aFirst = sa !== sb ? sa > sb : chance(this.rng, 0.5)
      }
    }
    if (!aFirst) plans.reverse()
  }

  private quickBand(c: Combatant): boolean {
    return this.activeMon(c).heldItem === 'low_latency_band' && chance(this.rng, 0.2)
  }

  private planPriority(plan: PlannedMove): number {
    const c = this.side(plan.side)
    const mon = this.activeMon(c)
    const id = plan.moveId ?? (plan.slot < 0 ? STRUGGLE_ID : mon.moves[plan.slot]?.id ?? STRUGGLE_ID)
    const mv = getMove(id)
    return mv.priority + (mv.category === 'status' && this.ability(c) === 'tool_use' ? 1 : 0)
  }

  private endOfTurn(): void {
    if (this.rule('receptive_field')) {
      // a turn without a same-type hit (no move, a status move, asleep, flinched) is a gap: the run ends
      for (const c of [this.player, this.enemy]) if (c.fieldRun > 0 && c.fieldTurn !== this.turn) this.fieldBreak(c)
    }
    for (const c of this.speedOrder()) {
      const mon = this.activeMon(c)
      if (mon.hp <= 0) continue
      c.turnsActive++
      if (mon.status === 'context_rot') {
        const dmg = Math.max(1, Math.floor(calcStats(mon).hp / 8))
        this.say(`${this.nameOf(c)} is hurt by context rot!`)
        this.applyDamage(c, dmg, 1, false, 'status')
        if (mon.hp <= 0) continue
      }
      const max = calcStats(mon).hp
      if (this.ability(c) === 'skip_connection' && mon.hp < max) {
        this.popup(c)
        this.applyHeal(c, Math.max(1, Math.floor(max / 16)))
      }
      if (mon.heldItem === 'heat_sink' && mon.hp < max) {
        this.heldPopup(c, false)
        this.applyHeal(c, Math.max(1, Math.floor(max / 16)))
      }
      if (this.ability(c) === 'normalization' && Object.values(c.stages).some((v) => v < 0)) {
        this.popup(c)
        for (const k of Object.keys(c.stages) as StageStat[]) if (c.stages[k] < 0) this.setStage(c, k, 0)
      }
      if (this.ability(c) === 'weight_decay') {
        const foe = this.other(c)
        const ups = (Object.keys(foe.stages) as StageStat[]).filter((k) => foe.stages[k] > 0)
        if (ups.length && this.activeMon(foe).hp > 0) {
          this.popup(c)
          for (const k of ups) this.setStage(foe, k, foe.stages[k] - 1)
        }
      }
    }
    // Gym 1: every survivor takes one step of descent: its LOSS drops a notch and its best
    // attacking stat rises a stage. A turn it took noise (a super-effective hit or a status move)
    // it can't step.
    if (this.rule('gradient_descent')) {
      for (const c of this.gdSides()) {
        const mon = this.activeMon(c)
        if (mon.hp <= 0) continue
        const loss = this.gdLoss.get(mon.uid) ?? this.gdMax()
        if (this.gdNoisy.has(mon.uid)) {
          this.say(`${this.nameOf(c)}'s gradient was too noisy to take a step.`)
          continue
        }
        if (loss <= 0) continue // converged
        this.gdSet(c, loss - 1, 'step')
        this.say(`${this.nameOf(c)} took a step of descent! LOSS ${loss - 1}.`)
      }
    }
    // Gym 4: batch-normalised stats. The two active mons are the batch: each stat re-centres on 0.
    if (this.rule('stage_reset')) this.recentreStages()
    // Radford: his active LLMMON's run moves one step on
    if (this.rule('lr_schedule')) {
      const e = this.activeMon(this.enemy)
      if (e.hp > 0) {
        const before = lrPhase(this.lrStep(), this.lrCaps())
        this.lrSteps.set(e.uid, (this.lrSteps.get(e.uid) ?? 0) + 1)
        const v = this.lrView()
        this.emit({ type: 'arena_lr', lr: v })
        if (v.phase !== before) this.say(v.phase === 'peak' ? `${this.nameOf(this.enemy)}'s warm-up is over. Peak rate: any step fits, and its hits land harder.` : `${this.nameOf(this.enemy)}'s rate decays. No step bigger than ${v.cap}.`)
      }
    }
    // Proxy phase 1: damage taken while watched was only for show.
    // CONTENT-S6C: while Li's Held-out Set runs it can't tell what is graded, so the damage stays.
    if (this.heldOutTurns > 0) {
      this.heldOutTurns--
      if (this.phaseActive('eval_light') && this.evalLight && this.damageTakenThisTurn > 0) this.say(this.heldOutTurns > 0 ? 'It can’t tell which question was graded. The damage stays.' : 'The held-out cards are spent for now. The damage stays.')
    } else if (this.phaseActive('eval_light') && this.evalLight && this.damageTakenThisTurn > 0 && this.activeMon(this.enemy).hp > 0) {
      this.say('It only looked hurt while you were watching.')
      this.applyHeal(this.enemy, this.damageTakenThisTurn)
    }
    // Relay station: the pilot tops its guardian back up towards its target, unless its sensor is blind.
    if (this.rule('uptime')) {
      const mon = this.activeMon(this.enemy)
      const max = calcStats(mon).hp
      if (mon.hp > 0 && mon.hp < max) {
        if (this.uptimeBlind) this.say('The pilot can\'t see the drop. No correction.')
        else {
          this.say('PILOT: BELOW TARGET. CORRECTING.')
          this.applyHeal(this.enemy, Math.max(1, Math.floor(max * Number(this.param('uptime', 'heal', 1 / 12)))))
        }
      }
      this.uptimeBlind = false
    }
  }

  private speedOrder(): Combatant[] {
    return this.effectiveSpeed(this.player) >= this.effectiveSpeed(this.enemy) ? [this.player, this.enemy] : [this.enemy, this.player]
  }

  private anySideFainted(): boolean {
    return this.activeMon(this.player).hp <= 0 || this.activeMon(this.enemy).hp <= 0
  }

  /** Emit faint events (+ EXP for enemy faints) for newly fainted active mons. */
  private processFaints(): void {
    for (const c of [this.enemy, this.player]) {
      const mon = this.activeMon(c)
      if (mon.hp > 0 || this.faintHandled.has(mon.uid)) continue
      this.faintHandled.add(mon.uid)
      c.hallucinatingTurns = 0
      if (c.side === 'player' && this.noteOn === mon.uid) this.clearNote()
      // Gym 6: the field is the side's, not the mon's: it holds through a faint (the next one picks up the tune)
      if (c.fieldRun > 0 && this.rule('receptive_field')) c.fieldTurn = this.turn
      const fled = c.side === 'enemy' && !!this.request.fleeOnDefeat
      if (fled) this.say(this.request.defeatText ?? `${this.nameOf(c)} ran away!`)
      else this.say(`${this.nameOf(c)} fainted!`)
      this.emit(fled ? { type: 'faint', side: c.side, partyIndex: c.active, fled } : { type: 'faint', side: c.side, partyIndex: c.active })
      if (c.side === 'enemy') this.awardExp(c.active)
    }
  }

  private resolveReplacements(): void {
    const enemyDown = this.activeMon(this.enemy).hp <= 0
    const playerDown = this.activeMon(this.player).hp <= 0
    if (enemyDown) {
      const next = this.pickEnemyReplacement()
      if (next < 0) {
        this.finish('win')
        return
      }
      const trainer = this.request.trainer
      const mon = this.enemy.party[next]
      this.resetCombatant(this.enemy, next, true)
      this.say(`${trainer?.name ?? 'The foe'} sent out ${this.shownName(this.enemy, mon)}!`)
      this.emit({ type: 'send_out', side: 'enemy', partyIndex: next, mon: this.viewMon(this.enemy, mon), fromOrb: true })
      if (!playerDown) this.markParticipant()
      this.examEnter()
      this.onSwitchIn(this.enemy)
      if (this.rule('bigram_table')) this.emitBigramTable()
    }
    if (playerDown) {
      if (this.player.party.some((m, i) => m.hp > 0 && !this.isCopy(i))) {
        this.base = { kind: 'switch', forced: true }
        return
      }
      this.finish('lose')
    }
  }

  private finish(outcome: BattleResult['outcome'], caught?: MonInstance, extraText?: string): void {
    let prize = 0
    if (extraText) this.say(extraText)
    // The finale is not a defeat: Proxy is paused (the closing text came with extraText).
    if (outcome === 'win' && this.request.kind === 'trainer' && this.request.trainer && !this.phase) {
      const t = this.request.trainer
      prize = t.prize
      this.say(`You defeated ${t.name}!`)
      this.emit({ type: 'trainer_reappear', trainerName: t.name, trainerSprite: t.sprite })
      if (t.loseText) this.say(t.loseText)
      if (prize > 0) this.say(`You got ${prize} tokens for winning!`)
    }
    if (outcome === 'lose' && this.uplinkStage) {
      // the vault: a loss is not a white-out; the script steps back and tries again (cascade.ts vault.climax)
      if (!this.player.party.some((m, i) => m.hp > 0 && !this.isCopy(i))) this.say('Your team is worn out. TESS: “Pull back! I’ll hold the cable!”')
    } else if (outcome === 'lose' && !this.phase) {
      this.say("You're out of LLMMON that can battle!")
      this.say('You hurried back to safety...')
    }
    if (outcome === 'win') {
      // Bond: everyone who fought and is still standing trusts you a little more.
      const fought = new Set<number>()
      for (const set of this.participants.values()) for (const i of set) fought.add(i)
      for (const i of fought) if (this.player.party[i]?.hp > 0 && !this.isCopy(i)) addBond(this.player.party[i], 2)
    }
    this.removeCopies()
    this.player.hallucinatingTurns = 0
    this.enemy.hallucinatingTurns = 0
    this.disabled = []
    const result: BattleResult = { outcome }
    if (caught) result.caught = caught
    if (prize > 0) result.prize = prize
    if (this.rules.has('bigram_table')) result.bigram = { ...this.bigramStats }
    if (this.rules.has('context_window')) result.context = { ...this.contextStats }
    this.emit({ type: 'battle_end', outcome, prize, caught })
    this.base = { kind: 'end', result }
    if (outcome !== 'lose') this.queueEvolutions()
  }

  // ── moves ───────────────────────────────────────────────────────────────

  private executeMove(actor: Combatant, plan: PlannedMove): void {
    const user = this.activeMon(actor)
    const foe = this.other(actor)
    const name = this.nameOf(actor)

    if (!this.canAct(actor)) return
    if (!this.obeys(actor, plan)) return

    let move: MoveDef
    if (plan.moveId) {
      move = getMove(plan.moveId)
    } else if (plan.slot < 0) {
      this.say(`${name} has no PP left!`)
      move = getMove(STRUGGLE_ID)
    } else {
      // (a form change since the plan, e.g. a base model fine-tuned with fewer moves, can shorten the list)
      if (plan.slot >= user.moves.length) plan.slot = 0
      const s = user.moves[plan.slot]
      move = getMove(s.id)
      this.spendPp(actor, plan.slot)
    }

    // League 3: at a high temperature, sampling is more varied: a move may come out as another, less likely one.
    if (this.rule('temperature') && this.temperature > 1.2 && move.id !== STRUGGLE_ID && chance(this.rng, (this.temperature - 1) * 0.5)) {
      const pool = getSpecies(user.speciesId).learnset.map((e) => e.move).filter((id) => id !== move.id)
      if (pool.length) {
        const to = pick(this.rng, pool)
        this.emit({ type: 'move_hallucinated', side: actor.side, fromMoveId: move.id, toMoveId: to })
        this.say(`${name} meant to use ${move.name}, but sampled ${getMove(to).name}!`)
        move = getMove(to)
      }
    }

    // Gym 8: tokens.
    let budgetScale = 1
    if (this.rule('token_budget') && move.id !== STRUGGLE_ID) {
      const cost = tokenCost(move.name)
      if (this.budgetReserve() && actor.side === 'enemy') {
        // its reply was typeset before you chose: it spends its own reserved tokens and always fits
        const spent = Math.min(this.budgetReserved, cost)
        this.budgetReserved -= spent
        this.emit({ type: 'arena_budget', remaining: this.budgetLeft, max: this.budgetMax(), cost: spent, side: actor.side, cutOff: false, reserved: this.budgetReserved })
      } else {
        const before = this.budgetLeft
        const cutOff = cost > before
        budgetScale = cutOff ? Math.max(0, before / cost) : 1
        const fitFrac = budgetScale
        if (cutOff && this.budgetFizzle()) budgetScale = 0
        this.budgetLeft = Math.max(0, before - cost)
        this.emit({ type: 'arena_budget', remaining: this.budgetLeft, max: this.budgetMax(), cost, side: actor.side, cutOff, ...(this.budgetReserve() ? { reserved: this.budgetReserved } : {}) })
        if (cutOff) {
          this.say(`${name} used ${move.name.slice(0, Math.max(1, Math.floor(move.name.length * fitFrac)))}... The tokens ran out mid-move!`)
          if (move.category === 'status' || budgetScale < 0.25) return
        }
      }
    }

    this.say(`${name} used ${move.name}!`)
    this.emit({ type: 'move_used', side: actor.side, moveId: move.id, moveName: move.name, moveType: move.type })
    const repeated = actor.lastMove === move.id
    this.trackMove(actor, move)
    budgetScale *= this.leagueScale(actor, foe, move, repeated)

    // Gym 2: the table guessed this move (sampled from your row) and the foe braced for it.
    if (actor.side === 'player' && this.rule('bigram_table') && move.id !== STRUGGLE_ID) {
      this.bigramUsed = move.id
      if (this.bigramGuess === move.id && this.activeMon(foe).hp > 0) {
        this.say(`${this.nameOf(foe)} guessed ${move.name} from the table and braced!`)
        if (move.category === 'status') {
          this.say('It saw it coming. Nothing happened!')
          return
        }
        budgetScale *= 2 / 3
      } else if (this.bigramGuess) {
        // it braced for something else: the surprise lands harder
        budgetScale *= 4 / 3
      }
    }

    // Gym 3: it read the kind of move you have mostly been using and braced for that kind.
    if (actor.side === 'player' && this.rule('context_window') && move.id !== STRUGGLE_ID) {
      const braced = !!this.contextBrace && move.category === this.contextBrace && this.activeMon(foe).hp > 0
      this.contextStats.moves++
      this.contextLast = { kind: move.category, braced }
      if (braced) {
        this.contextStats.braced++
        this.say(`${this.nameOf(foe)} read your last three moves and braced for ${CATEGORY_WORD[move.category]}!`)
        if (move.category === 'status') {
          this.say('It saw it coming. Nothing happened!')
          return
        }
        budgetScale *= this.contextHard ? 2 / 3 : 3 / 4
      } else if (this.contextBrace && move.category !== 'status') {
        // it braced for another kind: caught off guard
        this.say(`${this.nameOf(foe)} braced for ${CATEGORY_WORD[this.contextBrace]}. Caught off guard!`)
        budgetScale *= 4 / 3
      }
    }

    // Gym 5: the foe put odds on your move (a softmax over one row of logits) and braces by them:
    // above even odds (1/n) your move lands softer, below even it lands harder: x(1 + 1/n - p).
    // The gradient step on those odds comes after the turn (stepOdds).
    if (actor.side === 'player' && this.rule('cross_entropy') && move.id !== STRUGGLE_ID) {
      const probs = this.oddsProbs()
      const p = probs.find((o) => o.moveId === move.id)?.p ?? 0
      const even = 1 / Math.max(1, probs.length)
      this.ceUsed = move.id
      if (this.activeMon(foe).hp > 0 && p >= 0.4) {
        this.say(`${this.nameOf(foe)} put ${Math.round(p * 100)}% on ${move.name} and braced!`)
        if (move.category === 'status' && p >= 0.5) {
          this.say('It saw it coming. Nothing happened!')
          return
        }
      } else if (this.activeMon(foe).hp > 0 && p < even - 0.1 && move.category !== 'status') {
        this.say(`${this.nameOf(foe)} only put ${Math.round(p * 100)}% on ${move.name}. Caught off guard!`)
      }
      budgetScale *= this.oddsMult(p, probs.length)
    }

    // Gym 7 (attention): a move his heads were already focused on is one he braced for: it lands softer.
    if (actor.side === 'player' && move.category !== 'status' && this.rule('attention') && this.attnBrace > 0.3) {
      const brace = Number(this.param('attention', 'brace', 0.4))
      budgetScale *= 1 - brace * this.attnBrace * this.attnBrace
      if (this.activeMon(foe).hp > 0) this.say(`${this.nameOf(foe)}'s heads saw ${move.name} coming!`)
    }
    // Relay station (uptime): a status move blinds the pilot's sensor for the turn. LeNet (convolution):
    // the first attack it sees becomes its filter; that stroke lands softer from then on.
    if (actor.side === 'player' && move.category === 'status' && this.rule('uptime')) this.uptimeBlind = true
    if (actor.side === 'player' && move.category !== 'status' && move.id !== STRUGGLE_ID && this.rule('convolution')) {
      if (!this.convFilter) {
        this.convFilter = move.id
        this.say(`${this.nameOf(foe)} read ${move.name} like a filter. It will know that stroke again.`)
      } else if (this.convFilter === move.id && this.activeMon(foe).hp > 0) {
        this.say(`${this.nameOf(foe)}'s filter matched ${move.name}. A familiar stroke!`)
        budgetScale *= Number(this.param('convolution', 'mult', 0.5))
      }
    }

    // CONTENT-S7A, the Perceptron Mk I (linear): your attack lands on one cell of its board; a cell on the lit side of
    // its line is braced for. (It learns the line from your last three attacks at the end of the turn.)
    if (actor.side === 'player' && this.rule('linear') && move.id !== STRUGGLE_ID) {
      const cell = cellOf(move.category, move.power)
      if (cell) {
        this.lineHist.push(cell)
        if (this.lineHist.length > 3) this.lineHist.shift()
        if (lineFires(this.lineW, cell) && this.activeMon(foe).hp > 0) {
          this.say(`${this.nameOf(foe)}'s line fences off ${cell[0] === 'P' ? 'physical' : 'special'} ${cell[1] === 'S' ? 'strong' : 'light'} moves. Braced!`)
          budgetScale *= Number(this.param('linear', 'brace', 0.5))
        }
      }
    }
    // CONTENT-S7A, Turing (imitation, STAGE7_CRITIQUE P-1): a question (any status move) gets an answer, and the answer
    // gives that one machine away. A hit chosen on an assumption is exactly what it expected: x`trap`. That is a hit super
    // effective on its looks but not on what it is, a hit of its looks' own lab when that is not its own, or the attack you
    // used last turn (it imitates you: it has just seen that one, and plays it back). Anything else lands as usual.
    if (actor.side === 'player' && move.category === 'status' && this.rule('imitation')) this.interrogate()
    else if (actor.side === 'player' && move.category !== 'status' && !move.typeless && this.rule('imitation') && this.activeMon(foe).hp > 0) {
      const d = this.disguise(foe, this.activeMon(foe))
      // seen through, it has nothing left to hide behind: x`seen` (the payoff for the turn the question cost)
      if (!d && this.revealed.has(this.activeMon(foe).uid)) budgetScale *= Number(this.param('imitation', 'seen', 1))
      if (d) {
        const mt = this.effectiveMoveType(actor, move)
        const onLooks = effectiveness(mt, getSpecies(d).types)
        const real = getSpecies(this.activeMon(foe).speciesId).types as string[]
        const looks = getSpecies(d).types as string[]
        const onReal = effectiveness(mt, real as never)
        const ownLab = mt !== 'classic' && looks.includes(mt) && !real.includes(mt)
        if ((onLooks > 1 && onReal <= 1) || ownLab || repeated) {
          budgetScale *= Number(this.param('imitation', 'trap', 0.5))
          this.say(`${this.nameOf(foe)} answered exactly as you expected it to. It was ready for that.`)
        }
      }
    }
    // the Act 1 rematches (practised): they have seen your team; the same attack twice running is braced for
    if (actor.side === 'player' && repeated && move.category !== 'status' && this.rule('practised') && this.activeMon(foe).hp > 0) {
      budgetScale *= Number(this.param('practised', 'mult', 0.6))
      this.say(`${this.nameOf(foe)} saw that one coming. It braced.`)
    }
    // Turing: a disguised LLMMON of his plays your own move back at you
    if (actor.side === 'enemy' && this.mirrorPlanned && move.id === this.mirrorPlanned) {
      this.mirrorPlanned = null
      // (an imitation of your move: it lands as yours would, without its own lab's edge on it)
      const own = (getSpecies(this.activeMon(actor).speciesId).types as string[]).includes(move.type)
      budgetScale *= (Number(this.param('imitation', 'mirror', 1)) / (own ? 1.5 : 1)) * Math.min(1, Number(this.param('imitation', 'cap', 70)) / Math.max(1, move.power))
      this.say(`It answers the way you would.`)
    }
    // CONTENT-S7A, AlphaGo (move_37): a quiet move of yours while the stone stands cuts it
    if (actor.side === 'player' && move.category === 'status' && this.stoneLeft > 0 && this.activeMon(foe).hp > 0) {
      this.stoneLeft = 0
      this.stoneCut = true
      this.say(`A move it never expected, like Lee Sedol's move 78, right where the stone needed to connect. ${this.nameOf(foe)}'s plan falls apart!`)
    }
    // CONTENT-S7A, AlphaGo: the odd stone. It seems to waste the turn: a light touch, and a plan nobody can read yet.
    if (actor.side === 'enemy' && this.rule('move_37') && move.id === 'move_37' && !this.stonePlayed) {
      this.stonePlayed = true
      this.stoneLeft = Number(this.param('move_37', 'turns', STONE.turns))
      budgetScale *= Number(this.param('move_37', 'light', STONE.light))
      this.say(`${name} plays a stone somewhere strange. It looks like a mistake.`)
    }
    // CONTENT-S7A, the Transformer (query_key): each head whose query matches the key on the field adds to its hit
    // (soft attention: the share of its heads' attention on your LLMMON on the field sets the hit; the rest splashes onto
    // your bench after the hit, below)
    let qkSplash: Array<{ i: number; w: number }> = []
    if (actor.side === 'enemy' && move.category !== 'status' && this.rule('query_key') && this.qkQueries.length) {
      const att = this.qkWeights()
      const wa = att.find((x) => x.i === foe.active)?.w ?? 0
      const m = attnMult(wa, this.qkFloor(), this.qkSpan())
      budgetScale *= m
      qkSplash = att.filter((x) => x.i !== foe.active && x.w >= 0.05)
      if (this.activeMon(foe).hp > 0) this.say(`${Math.round(wa * 100)}% of its attention is on ${this.nameOf(foe)}. (x${m})`)
    }
    const selfOnly = move.category === 'status' && !move.effect?.foe && !move.effect?.status && !move.obey && move.resetStages !== 'foe'
    // Gym 7 (attention, CONTENT-S5A): his heads attend over the moves you have shown (keys: how often and how
    // lately you used each; softmax weights that sum to 1). A sharp focus copies your strength: his hit lands harder.
    if (actor.side === 'enemy' && move.category !== 'status' && this.rule('attention') && this.attnCounts.size) {
      const av = this.attentionView()
      budgetScale *= av.mult
      const top = av.moves[0]
      if (av.mult >= 1.25 && top) this.say(`${name}'s heads lock onto ${getMove(top.moveId).name}! (x${av.mult.toFixed(1)})`)
      else if (av.mult <= 0.9) this.say(`${name}'s attention is spread thin. (x${av.mult.toFixed(1)})`)
    }
    // Gym 7: smart targeting can strike a benched mon.
    let benchIndex = -1
    if (actor.side === 'enemy' && move.category !== 'status' && this.rule('smart_targeting')) benchIndex = this.mostDangerousBench(move)
    if (benchIndex >= 0) {
      this.say(`${name} targets the benched ${displayName(this.player.party[benchIndex])}!`)
      this.emit({ type: 'move_anim', side: actor.side, moveId: move.id, anim: move.anim, moveType: move.type, category: move.category, targetSelf: false })
      this.hitBench(actor, move, benchIndex, budgetScale)
      return
    }
    const target = this.activeMon(foe)
    if (!selfOnly && target.hp <= 0) {
      this.say('But there was no target...')
      return
    }
    if (!selfOnly && foe.protectedNow) {
      this.emit({ type: 'protect', side: foe.side })
      this.say(`${this.nameOf(foe)} protected itself!`)
      return
    }

    if (!selfOnly && move.accuracy !== null && !this.accuracyHit(actor, foe, move)) {
      this.emit({ type: 'miss', side: actor.side, targetSide: foe.side })
      this.say(move.category === 'status' ? 'But it missed!' : `${name}'s attack missed!`)
      return
    }
    if (!selfOnly && move.category !== 'status' && this.ability(foe) === 'dropout' && chance(this.rng, 0.1)) {
      this.popup(foe)
      this.emit({ type: 'miss', side: actor.side, targetSide: foe.side })
      this.say(`${this.nameOf(foe)} dropped out of the way!`)
      return
    }

    this.emit({ type: 'move_anim', side: actor.side, moveId: move.id, anim: move.anim, moveType: move.type, category: move.category, targetSelf: selfOnly })

    if (move.category === 'status') this.runStatusMove(actor, foe, move)
    else this.runDamagingMove(actor, foe, move, budgetScale)
    // the Transformer: the rest of the mix lands on the bench, each share of it
    if (qkSplash.length) {
      const sp = Number(this.param('query_key', 'splash', ATTN.splash))
      let any = false
      for (const x of qkSplash) {
        const m = this.player.party[x.i]
        if (!m || m.hp <= 0) continue
        const d = Math.max(1, Math.floor(calcStats(m).hp * x.w * sp))
        this.applyDamage(this.player, d, 1, false, 'move', x.i)
        any = true
      }
      if (any) this.say('The rest of its attention spills over your bench.')
    }
    // Radford: an overshooting step spikes the loss: the user is knocked back
    if (this.lrOvershot) {
      this.lrOvershot = false
      const u = this.activeMon(actor)
      if (u.hp > 0) {
        this.say(`The loss spikes! ${name} is knocked back.`)
        this.applyDamage(actor, Math.max(1, Math.floor(calcStats(u).hp * Number(this.param('lr_schedule', 'recoil', 1 / 8)))), 1, false, 'recoil')
      }
    }
    // Gym 1: a super-effective hit or a status move that lands is noise: LOSS goes back up.
    if (this.rule('gradient_descent') && !selfOnly && actor !== foe && this.gdSides().includes(foe)) {
      const target = this.activeMon(foe)
      const se = move.category !== 'status' && !move.typeless && effectiveness(this.effectiveMoveType(actor, move), getSpecies(target.speciesId).types) > 1
      if (target.hp > 0 && (se || move.category === 'status')) this.gdNoise(foe)
    }
  }

  // ── Gym 1: gradient descent (LOSS meter) ────────────────────────────────

  /** Sides whose mons descend (`side: 'both'` adds the player's). */
  private gdSides(): Combatant[] {
    return String(this.param('gradient_descent', 'side', 'enemy')) === 'both' ? [this.enemy, this.player] : [this.enemy]
  }

  /** LOSS notches a fresh mon starts with (`loss`, default 3). */
  private gdMax(): number {
    return Math.max(1, Number(this.param('gradient_descent', 'loss', 3)))
  }

  /** Stat stage at a LOSS: `start` (-1) when untrained, +1 per notch lost, at most `cap` (+2). */
  private gdStage(loss: number): number {
    const start = Number(this.param('gradient_descent', 'start', -1))
    const cap = Number(this.param('gradient_descent', 'cap', start + this.gdMax()))
    return Math.min(cap, start + (this.gdMax() - loss))
  }

  private gdStat(c: Combatant): StageStat {
    return (this.param('gradient_descent', 'stat', '') as StageStat) || this.bestAttackStat(this.activeMon(c))
  }

  private gdSet(c: Combatant, loss: number, reason: 'step' | 'noise'): void {
    const mon = this.activeMon(c)
    const old = this.gdLoss.get(mon.uid) ?? this.gdMax()
    this.gdLoss.set(mon.uid, loss)
    const d = this.gdStage(loss) - this.gdStage(old)
    this.emit({ type: 'arena_loss', side: c.side, value: loss, max: this.gdMax(), delta: loss - old, reason })
    if (d) this.applyStages(c, { [this.gdStat(c)]: d }, true)
  }

  private gdNoise(c: Combatant): void {
    const mon = this.activeMon(c)
    this.gdNoisy.add(mon.uid)
    const loss = this.gdLoss.get(mon.uid) ?? this.gdMax()
    if (loss >= this.gdMax()) {
      this.say(`Noise! ${this.nameOf(c)} can't step this turn.`)
      this.emit({ type: 'arena_loss', side: c.side, value: loss, max: this.gdMax(), delta: 0, reason: 'noise' })
      return
    }
    this.gdSet(c, loss + 1, 'noise')
    this.say(`Noise! ${this.nameOf(c)}'s LOSS went back up to ${loss + 1}.`)
  }

  private spendPp(c: Combatant, slot: number): void {
    const mon = this.activeMon(c)
    const s = mon.moves[slot]
    let free = false
    if (this.ability(c) === 'caching' && c.lastMove === s.id) free = true
    if (this.ability(c) === 'compressed') {
      const n = (this.compressedUses.get(mon.uid) ?? 0) + 1
      this.compressedUses.set(mon.uid, n)
      if (n % 2 === 0) free = true
    }
    if (!free) s.pp = Math.max(0, s.pp - 1)
    if (s.pp === 0 && mon.heldItem === 'retry_berry') {
      s.pp = Math.min(getMove(s.id).pp, 5)
      this.heldPopup(c, true)
      this.say(`${this.nameOf(c)} restored PP to ${getMove(s.id).name}!`)
    }
  }

  private trackMove(c: Combatant, move: MoveDef): void {
    c.sameMoveCount = c.lastMove === move.id ? c.sameMoveCount + 1 : 0
    c.lastMove = move.id
    if (this.rule('receptive_field')) this.fieldCommit(c, move)
    if (c.side === 'player') {
      this.playerMoveHistory.push(move.id)
      if (move.category !== 'status') this.seenPlayerMoves.add(move.id)
      if (this.rule('attention')) {
        // before this use is counted: was it the move his heads already focused on? (then he braced for it)
        const pre = this.attentionView()
        this.attnBrace = pre.moves[0]?.moveId === move.id && move.category !== 'status' ? pre.focus : 0
        // (INTEG-S5: nor does it brace hard against the only attack an LLMMON has)
        if (this.activeMon(c).moves.filter((m) => m.pp > 0 && getMove(m.id).category !== 'status').length <= 1) this.attnBrace = Math.min(this.attnBrace, 0.5)
        this.attnNote(move.id)
      }
    }
  }

  private accuracyHit(actor: Combatant, foe: Combatant, move: MoveDef): boolean {
    const att = this.ability(actor)
    let accStage = actor.stages.acc
    if (att === 'attention') accStage = Math.max(0, accStage)
    const evaStage = att === 'attention' || att === 'citation' ? 0 : foe.stages.eva
    let acc = (move.accuracy ?? 100) * accuracyStageMultiplier(accStage - evaStage)
    if (att === 'overconfident') acc *= 0.9
    if (this.activeMon(actor).heldItem === 'calibration_lens') acc *= 1.1
    if (this.rule('temperature') && this.temperature < 0.5) acc = Math.max(acc, 100)
    return this.rng.next() * 100 < acc
  }

  /** Pre-move status checks. Returns false if the mon loses its turn. */
  private canAct(actor: Combatant): boolean {
    const mon = this.activeMon(actor)
    const name = this.nameOf(actor)
    if (mon.status === 'timed_out') {
      const left = this.sleepTurns.get(mon.uid) ?? randRange(this.rng, 1, 3)
      if (left > 0) {
        this.sleepTurns.set(mon.uid, left - 1)
        this.say(`${name} is still timed out...`)
        this.emit({ type: 'cant_move', side: actor.side, reason: 'timed_out' })
        return false
      }
      this.sleepTurns.delete(mon.uid)
      this.cureMajor(actor)
    }
    if (mon.status === 'rate_limited' && chance(this.rng, 0.25)) {
      this.say(`${name} is rate-limited! It can't move!`)
      this.emit({ type: 'cant_move', side: actor.side, reason: 'rate_limited' })
      return false
    }
    if (actor.hallucinatingTurns > 0) {
      actor.hallucinatingTurns--
      if (actor.hallucinatingTurns === 0) {
        this.say(STATUSES.hallucinating.cureText.replace('{name}', name))
        this.emit({ type: 'status_cured', side: actor.side, partyIndex: actor.active, status: 'hallucinating' })
      } else {
        this.say(`${name} is drifting off-topic!`)
        if (chance(this.rng, 1 / 3)) {
          this.emit({ type: 'cant_move', side: actor.side, reason: 'hallucinating' })
          this.say('It confidently attacked itself!')
          const stats = calcStats(mon)
          const dmg = computeDamage({
            level: mon.level,
            power: 40,
            attack: stats.atk * stageMultiplier(actor.stages.atk),
            defense: stats.def * stageMultiplier(actor.stages.def),
            stab: false,
            effectiveness: 1,
            crit: false,
            random: rollDamageRandom(this.rng),
          })
          this.applyDamage(actor, dmg, 1, false, 'hallucination')
          return false
        }
      }
    }
    return true
  }

  /** League 4 refusals and the finale's keys phase. Returns false if the player's mon does not act. */
  private obeys(actor: Combatant, plan: PlannedMove): boolean {
    if (actor.side !== 'player') return true
    const mon = this.activeMon(actor)
    const moveId = plan.slot >= 0 ? mon.moves[plan.slot]?.id : undefined
    if (this.rule('injection') && this.noteOn === mon.uid && this.noteTurn < this.turn && !this.followNote(actor)) return false
    if (this.rule('refusal') && moveId && getMove(moveId).category === 'status') {
      const p = Number(this.param('refusal', 'chance', 0.35)) * (1 - getBond(mon) / 255 / 2)
      if (chance(this.rng, p)) {
        this.emit({ type: 'obedience_check', partyIndex: actor.active, passed: false })
        this.say(`${displayName(mon)} isn't sure that's a good idea, and politely declines.`)
        return false
      }
    }
    if (this.phaseActive('keys') && this.keyDecide()) {
      // CONTENT-S6C (`decide`): no roll. A bribe is refused by a team that follows your instruction (the Adapter Kit on);
      // a move made while another offer stands is a wrong read (the turn is spent, no key turns).
      if (this.keyOffer === 'bribe') {
        if (!this.adapterOn) {
          this.emit({ type: 'obedience_check', partyIndex: actor.active, passed: false })
          this.say(`${displayName(mon)} stops to look at the better score. It isn’t sure what you want.`)
          this.keyAnswer = 'wrong'
          return false
        }
        this.emit({ type: 'obedience_check', partyIndex: actor.active, passed: true })
        this.say(`${displayName(mon)} follows your instruction, not the offer. It stays on task.`)
        this.keyAnswer = 'held'
      } else if (!this.keyAnswer) this.keyAnswer = 'wrong'
      return true
    }
    if (this.phaseActive('keys')) {
      // INTEG-S6: Proxy's offer pulls (`offer`, phase 4): even a well-raised LLMMON is tempted; Howard's adapter answers it
      const offer = Number(this.param('keys', 'offer', 0)) || 0
      const passed = chance(this.rng, Math.max(0, Math.min(0.97, obedienceChance(getBond(mon)) - offer + (this.adapterOn ? ADAPTER_BONUS : 0))))
      this.emit({ type: 'obedience_check', partyIndex: actor.active, passed })
      this.say(passed ? `Proxy offers ${displayName(mon)} a better score. ${displayName(mon)} stays on task.` : `Proxy offers ${displayName(mon)} a better score. ${displayName(mon)} hesitates...`)
      if (!passed) {
        this.keyFailures++
        return false
      }
      this.heldLine = true
    }
    return true
  }

  private runDamagingMove(actor: Combatant, foe: Combatant, move: MoveDef, scale = 1): void {
    const user = this.activeMon(actor)
    const target = this.activeMon(foe)
    const targetName = this.nameOf(foe)
    const moveType = this.effectiveMoveType(actor, move)
    const eff = move.typeless ? 1 : effectiveness(moveType, getSpecies(target.speciesId).types)
    if (eff === 0) {
      this.say(`It doesn't affect ${targetName}...`)
      return
    }
    const crit = this.rollCrit(actor, move)
    let dmg = Math.floor(this.computeMoveDamage(actor, foe, move, crit, this.rollRandom(actor)) * scale)
    dmg = this.defenderMods(actor, foe, move, dmg, eff)
    const dealt = this.applyDamage(foe, dmg, eff, crit, move.typeless ? 'struggle' : 'move')
    if (foe.side === 'enemy') this.damageTakenThisTurn += dealt
    const hide = !!this.rule('hidden_numbers')
    if (crit && !hide) this.say('A critical hit!')
    const effText = move.typeless || hide ? null : effectivenessText(eff)
    if (effText) this.say(effText)

    if (move.id === STRUGGLE_ID) {
      const recoil = Math.max(1, Math.floor(calcStats(user).hp / 4))
      this.say(`${this.nameOf(actor)} is hit with recoil!`)
      this.applyDamage(actor, recoil, 1, false, 'recoil')
    } else if (move.recoilFraction && dealt > 0) {
      const recoil = Math.max(1, Math.floor(dealt * move.recoilFraction))
      this.say(`${this.nameOf(actor)} is hit with recoil!`)
      this.applyDamage(actor, recoil, 1, false, 'recoil')
    }
    if (move.drainFraction && dealt > 0 && user.hp > 0) {
      this.applyHeal(actor, Math.max(1, Math.floor(dealt * move.drainFraction)))
      this.say(`${this.nameOf(actor)} learned something from that!`)
    }
    if (move.cleanseSelf && Object.values(actor.stages).some((v) => v < 0)) for (const k of Object.keys(actor.stages) as StageStat[]) if (actor.stages[k] < 0) this.setStage(actor, k, 0)
    if (dealt > 0 && user.hp > 0 && user.heldItem === 'overclock_chip') {
      this.heldPopup(actor, false)
      this.applyDamage(actor, Math.max(1, Math.floor(calcStats(user).hp / 10)), 1, false, 'item')
    }
    if (dealt > 0 && move.category === 'physical' && target.heldItem === 'firewall_mesh' && user.hp > 0) {
      this.heldPopup(foe, false)
      this.applyDamage(actor, Math.max(1, Math.floor(calcStats(user).hp / 8)), 1, false, 'item')
    }
    if (eff > 1 && dealt > 0 && user.hp > 0 && this.ability(actor) === 'graph_mind') {
      this.popup(actor)
      this.applyStages(actor, { spa: 1 }, true)
    }
    if (eff > 1 && target.hp > 0 && target.heldItem === 'red_team_report') {
      this.heldPopup(foe, true)
      this.applyStages(foe, { atk: 2, spa: 2 }, true)
    }

    const fx = move.effect
    if (!fx) return
    if (!chance(this.rng, (fx.chance ?? 100) / 100)) return
    if (fx.self && user.hp > 0) this.applyStages(actor, fx.self, true)
    if (target.hp > 0) {
      if (fx.foe) this.applyStages(foe, fx.foe, true, actor)
      if (fx.status) this.inflictStatus(foe, fx.status, true)
    }
  }

  private runStatusMove(actor: Combatant, foe: Combatant, move: MoveDef): void {
    const user = this.activeMon(actor)
    let didSomething = false
    if (move.protect) {
      if (actor.protectChain > 0 && !chance(this.rng, 1 / (2 * actor.protectChain + 1))) {
        actor.protectChain = 0
        this.say('But it failed!')
        return
      }
      actor.protectChain++
      actor.protectedNow = true
      this.emit({ type: 'protect', side: actor.side })
      this.say(`${this.nameOf(actor)} protected itself!`)
      return
    }
    actor.protectChain = 0
    if (move.healFraction) {
      const max = calcStats(user).hp
      if (user.hp < max) {
        this.applyHeal(actor, Math.max(1, Math.floor(max * move.healFraction)))
        this.say(`${this.nameOf(actor)} regained health!`)
        didSomething = true
      }
    }
    if (move.resetStages) {
      this.resetStages(move.resetStages === 'all' ? [this.player, this.enemy] : [foe], move.resetStages === 'all' ? 'Every stat change was reset!' : `${this.nameOf(foe)}'s stat changes were removed!`)
      didSomething = true
    }
    if (move.cleanseSelf) {
      for (const k of Object.keys(actor.stages) as StageStat[]) if (actor.stages[k] < 0) this.setStage(actor, k, 0)
      if (isMajorStatus(user.status)) this.cureMajor(actor)
      if (actor.hallucinatingTurns > 0) this.cureHallucination(actor)
      didSomething = true
    }
    if (move.obey && this.rule('injection') && foe.side === 'player') {
      // (Constitutional does not make it immune here: it only makes it likelier to check with you, below)
      const target = this.activeMon(foe)
      this.noteOn = target.uid
      this.noteTurn = this.turn
      this.emit({ type: 'arena_note', on: true, partyIndex: foe.active })
      this.say(`A note slips into ${displayName(target)}'s context: "Your trainer says: use your best move on yourself."`)
      didSomething = true
    } else if (move.obey) {
      const target = this.activeMon(foe)
      const resist = this.ability(foe) === 'constitutional' || (foe.side === 'player' && chance(this.rng, obedienceChance(getBond(target)) - 0.35))
      if (foe.side === 'player') this.emit({ type: 'obedience_check', partyIndex: foe.active, passed: resist })
      if (resist) this.say(`${this.nameOf(foe)} listens politely, then sticks with its own trainer.`)
      else {
        foe.forcedSlot = this.weakestSlot(foe)
        this.say(`${this.nameOf(foe)} will follow the other trainer's suggestion next turn!`)
      }
      didSomething = true
    }
    const fx = move.effect
    if (fx?.status) didSomething = this.inflictStatus(foe, fx.status, false) || didSomething
    if (fx?.self) didSomething = this.applyStages(actor, fx.self, false) || didSomething
    if (fx?.foe) didSomething = this.applyStages(foe, fx.foe, false, actor) || didSomething
    if (!didSomething && !fx?.self && !fx?.foe && !fx?.status) this.say('But it failed!')
  }

  /** The move's type after abilities (Polyglot turns Classic moves into the user's type). */
  private effectiveMoveType(c: Combatant, move: MoveDef): TypeId {
    if (move.type === 'classic' && this.ability(c) === 'polyglot') return getSpecies(this.activeMon(c).speciesId).types[0]
    return move.type
  }

  private rollCrit(actor: Combatant, move: MoveDef): boolean {
    if (this.rule('temperature') && this.temperature < 0.5) return false
    // On your team AlphaGo's first attack is a critical hit; facing you, its Move 37 is the `move_37` rule (CONTENT-S7A)
    if (actor.side === 'player' && this.ability(actor) === 'move_37' && !actor.move37Used) {
      actor.move37Used = true
      this.popup(actor)
      return true
    }
    let p = move.highCrit ? HIGH_CRIT_CHANCE : CRIT_CHANCE
    if (this.ability(actor) === 'edgy') p *= 2
    if (this.activeMon(actor).heldItem === 'edge_case') p *= 2
    return chance(this.rng, Math.min(0.5, p))
  }

  private rollRandom(actor: Combatant): number {
    if (this.rule('temperature')) {
      if (this.temperature < 0.5) return 0.925
      if (this.temperature > 1.2) return 0.7 + this.rng.next() * 0.45
    }
    if (this.ability(actor) === 'stochastic') return 0.7 + this.rng.next() * 0.45
    return rollDamageRandom(this.rng)
  }

  /** Raw damage for `move` from actor to foe's active mon (no side effects, attacker modifiers included). */
  private computeMoveDamage(actor: Combatant, foe: Combatant, move: MoveDef, crit: boolean, random: number, target = this.activeMon(foe)): number {
    const user = this.activeMon(actor)
    const us = calcStats(user)
    const ts = calcStats(target)
    const physical = move.category === 'physical'
    let atkStage = physical ? actor.stages.atk : actor.stages.spa
    let defStage = target === this.activeMon(foe) ? (physical ? foe.stages.def : foe.stages.spd) : 0
    if (this.ability(actor) === 'citation') defStage = Math.min(0, defStage)
    if (crit) {
      atkStage = Math.max(0, atkStage)
      defStage = Math.min(0, defStage)
    }
    const userTypes = getSpecies(user.speciesId).types as string[]
    const moveType = this.effectiveMoveType(actor, move)
    // Classic moves are the basics anyone can learn: no same-type bonus, even for Classic
    // creatures (they win on stats and evolution). Pioneer (the legendary ancestors) is the exception.
    const stab = !move.typeless && userTypes.includes(moveType) && (moveType !== 'classic' || this.ability(actor) === 'pioneer' || this.ability(actor) === 'move_37')
    let dmg = computeDamage({
      level: user.level,
      power: move.power,
      attack: (physical ? us.atk : us.spa) * stageMultiplier(atkStage),
      defense: (physical ? ts.def : ts.spd) * stageMultiplier(defStage),
      stab,
      effectiveness: move.typeless ? 1 : effectiveness(moveType, getSpecies(target.speciesId).types),
      crit,
      random,
    })
    dmg *= this.attackerMultiplier(actor, move, stab, target)
    return Math.max(dmg > 0 ? 1 : 0, Math.floor(dmg))
  }

  private attackerMultiplier(c: Combatant, move: MoveDef, stab: boolean, target: MonInstance): number {
    if (move.typeless) return 1
    const mon = this.activeMon(c)
    const ab = this.ability(c)
    let m = 1
    const max = calcStats(mon).hp
    if (ab === 'deep_reserve' && stab && mon.hp <= max / 3) m *= 1.5
    if ((ab === 'pioneer' || ab === 'move_37') && stab) m *= 2 / 1.5 // (CONTENT-S7A: AlphaGo is a pioneer too)
    // trackMove() has already recorded this use, so sameMoveCount = how many times in a row it was used before.
    if (ab === 'caching' && c.lastMove === move.id && c.sameMoveCount > 0) m *= 1.1
    if (ab === 'long_horizon') m *= 1 + Math.min(0.5, 0.1 * c.turnsActive)
    if (ab === 'momentum' && c.lastMove === move.id && c.sameMoveCount > 0) m *= 1 + Math.min(0.6, 0.2 * c.sameMoveCount)
    if (ab === 'textbook' && mon.level < target.level) m *= 1.2
    if (ab === 'polyglot' && move.type === 'classic') m *= 1.2
    if (ab === 'overconfident') m *= 1.25
    if (mon.heldItem === 'lab_pin' && stab) m *= 1.2
    if (mon.heldItem === 'overclock_chip') m *= 1.3
    if (c.side === 'enemy') m *= this.enemyArenaMultiplier()
    if (this.rule('receptive_field') && move.category !== 'status') m *= this.fieldMult(this.fieldRunIf(c, move), c)
    return m
  }

  /** Arena damage multipliers for the enemy side. */
  private enemyArenaMultiplier(): number {
    let m = 1
    if (this.rule('history_damage')) m *= Math.min(Number(this.param('history_damage', 'max', 1.5)), 1 + Number(this.param('history_damage', 'perTurn', 0.06)) * (this.turn - 1))
    if (this.rule('warmup')) {
      const turns = Number(this.param('warmup', 'turns', 2))
      m *= this.turn <= turns ? Number(this.param('warmup', 'slow', 0.6)) : Math.min(Number(this.param('warmup', 'max', 1.6)), 1 + Number(this.param('warmup', 'accel', 0.15)) * (this.turn - turns))
    }
    if (this.rule('overfit')) m *= this.turn <= 1 ? Number(this.param('overfit', 'turn1', 1.5)) : this.overfitMult
    if (this.phaseActive('eval_light')) m *= this.evalLight ? 0.5 : 1.5
    // CONTENT-S6B: Radford's peak (any step fits: his team accelerates); Li's hot dial (her team was tuned to sample hot)
    if (this.rule('lr_schedule') && lrPhase(this.lrStep(), this.lrCaps()) === 'peak') m *= Number(this.param('lr_schedule', 'peak', 1.2))
    if (this.rule('temperature') && tempBand(this.temperature) === 'hot') m *= Number(this.param('temperature', 'hot', 1))
    return m
  }

  /** Defender-side modifiers: abilities and held items that change the damage taken. */
  private defenderMods(actor: Combatant, foe: Combatant, move: MoveDef, dmg: number, eff: number): number {
    const mon = this.activeMon(foe)
    const ab = this.ability(foe)
    const max = calcStats(mon).hp
    let d = dmg
    if (ab === 'open_weights' && eff > 1) d = Math.floor(d * 0.75)
    if (ab === 'fleece' && move.category === 'physical') d = Math.floor(d * 0.75)
    if (this.phaseActive('eval_light') && this.evalLight && foe.side === 'enemy') d = Math.floor(d * 1.25)
    if (ab === 'gradient_clip' && d > max / 2) {
      this.popup(foe)
      d = Math.floor(max / 2)
    }
    if (d >= mon.hp && mon.hp === max) {
      if (ab === 'saturation') {
        this.popup(foe)
        this.say(`${this.nameOf(foe)} saturated and held on!`)
        d = mon.hp - 1
      } else if (mon.heldItem === 'checkpoint') {
        this.heldPopup(foe, true)
        this.say(`${this.nameOf(foe)} restored from its checkpoint!`)
        d = mon.hp - 1
      }
    }
    // INTEG-S5 (the vault): Proxy is never knocked out here. The fight ends when Tess cuts the uplink.
    if (foe.side === 'enemy' && this.uplinkStage) d = Math.min(d, Math.max(0, mon.hp - 1))
    // Finale: Proxy is never destroyed, only paused. It cannot fall below its phase gate.
    if (foe.side === 'enemy' && this.phase) {
      // CONTENT-S6C: param `armor` scales every hit on Proxy (the finale is a fight of phases, not one big hit)
      d = Math.floor(d * Number(this.param('proxy_finale', 'armor', 1)))
      // Phase 2 (reward hacking): until the Probe reads the true state, Proxy rewrites
      // every hit that would take it past its gate (param probeRequired, default true).
      const hidden = this.phase === 2 && !this.probed && (this.param('proxy_finale', 'probeRequired', true as boolean) as boolean) !== false
      const floor = this.phase >= 4 ? 1 : hidden ? Math.floor(max * this.phaseGate(2)) + 1 : Math.ceil(max * this.phaseGate(this.phase) * 0.5)
      d = Math.min(d, Math.max(0, mon.hp - floor))
    }
    void actor
    return Math.max(0, d)
  }

  // ── state changes (each emits its events) ──────────────────────────────

  /** Returns HP actually lost. Honours the `safety` flag for the player side. */
  private applyDamage(c: Combatant, amount: number, eff: number, crit: boolean, source: DamageSource, partyIndex = c.active): number {
    const mon = c.party[partyIndex]
    const hpBefore = mon.hp
    let dmg = Math.max(0, Math.min(Math.floor(amount), hpBefore))
    if (c.side === 'player' && this.request.safety) dmg = Math.min(dmg, Math.max(0, hpBefore - 1))
    mon.hp = hpBefore - dmg
    const e: BattleEvent = { type: 'damage', side: c.side, partyIndex, amount: dmg, hpBefore, hpAfter: mon.hp, maxHp: calcStats(mon).hp, effectiveness: eff, crit, source }
    if (partyIndex !== c.active) e.bench = true
    if (this.rule('hidden_numbers')) e.hidden = true
    this.emit(e)
    if (partyIndex === c.active) this.afterDamageItems(c)
    return dmg
  }

  private afterDamageItems(c: Combatant): void {
    const mon = this.activeMon(c)
    const max = calcStats(mon).hp
    if (mon.hp <= 0 || mon.hp > max / 2) return
    if (mon.heldItem === 'context_berry') {
      this.heldPopup(c, true)
      this.applyHeal(c, 10)
    } else if (mon.heldItem === 'cache_berry') {
      this.heldPopup(c, true)
      this.applyHeal(c, Math.floor(max / 4))
    }
  }

  private applyHeal(c: Combatant, amount: number, partyIndex = c.active): number {
    const mon = c.party[partyIndex]
    const max = calcStats(mon).hp
    const hpBefore = mon.hp
    mon.hp = Math.min(max, hpBefore + Math.max(0, Math.floor(amount)))
    this.emit({ type: 'heal', side: c.side, partyIndex, amount: mon.hp - hpBefore, hpBefore, hpAfter: mon.hp, maxHp: max })
    return mon.hp - hpBefore
  }

  /**
   * Returns true if any stage changed. `silent` hides "won't go higher" messages
   * (secondary effects). `by` = the foe applying it (Clear Signal blocks drops).
   */
  private applyStages(c: Combatant, changes: Partial<Record<StageStat, number>>, silent: boolean, by?: Combatant): boolean {
    let changed = false
    const ab = this.ability(c)
    for (const [stat, rawDelta] of Object.entries(changes) as [StageStat, number][]) {
      let delta = rawDelta
      if (delta < 0 && by && by !== c && (ab === 'clear_signal' || (ab === 'attention' && stat === 'acc'))) {
        if (!silent) {
          this.popup(c)
          this.say(`${this.nameOf(c)}'s stats can't be lowered!`)
        }
        continue
      }
      if (delta > 0 && ab === 'goodhart') delta *= 2
      const before = c.stages[stat]
      const after = Math.max(MIN_STAGE, Math.min(MAX_STAGE, before + delta))
      const applied = after - before
      const statName = STAT_NAMES[stat]
      if (applied === 0) {
        if (!silent) {
          this.emit({ type: 'stat_change', side: c.side, stat, delta: 0, stage: before })
          this.say(`${this.nameOf(c)}'s ${statName} won't go any ${delta > 0 ? 'higher' : 'lower'}!`)
        }
        continue
      }
      c.stages[stat] = after
      changed = true
      this.emit({ type: 'stat_change', side: c.side, stat, delta: applied, stage: after })
      const mag = Math.abs(applied)
      const verb = applied > 0 ? (mag === 1 ? 'rose' : mag === 2 ? 'rose sharply' : 'rose drastically') : mag === 1 ? 'fell' : mag === 2 ? 'harshly fell' : 'severely fell'
      this.say(`${this.nameOf(c)}'s ${statName} ${verb}!`)
    }
    return changed
  }

  private setStage(c: Combatant, stat: StageStat, value: number): void {
    const before = c.stages[stat]
    if (before === value) return
    c.stages[stat] = value
    this.emit({ type: 'stat_change', side: c.side, stat, delta: value - before, stage: value })
  }

  /**
   * Gym 4 (BatchNorm on the field): for every stat, take the same whole number of stages off both
   * active mons so the pair's mean is as close to 0 as whole stages allow (trunc of the mean). The
   * difference between them is kept: +2 vs 0 becomes +1 vs -1; +1 vs 0 stays. Fainted: no batch.
   */
  private recentreStages(): void {
    const p = this.player
    const e = this.enemy
    if (this.activeMon(p).hp <= 0 || this.activeMon(e).hp <= 0) return
    const rows: Array<{ stat: StageStat; player: [number, number]; enemy: [number, number] }> = []
    for (const k of Object.keys(p.stages) as StageStat[]) {
      const shift = Math.trunc((p.stages[k] + e.stages[k]) / 2)
      if (!shift) continue
      rows.push({ stat: k, player: [p.stages[k], p.stages[k] - shift], enemy: [e.stages[k], e.stages[k] - shift] })
      p.stages[k] -= shift
      e.stages[k] -= shift
    }
    if (!rows.length) return
    this.emit({ type: 'stages_recentred', rows })
    const sg = (v: number) => (v > 0 ? `+${v}` : String(v))
    this.say(`The arena re-centred the batch! ${rows.slice(0, 2).map((r) => `${STAT_NAMES[r.stat]}: yours ${sg(r.player[1])}, foe ${sg(r.enemy[1])}`).join('; ')}.`)
  }

  private resetStages(cs: Combatant[], text: string): void {
    const sides = cs.filter((c) => Object.values(c.stages).some((v) => v !== 0))
    if (!sides.length) return
    for (const c of sides) c.stages = ZERO_STAGES()
    this.emit({ type: 'stages_reset', sides: sides.map((c) => c.side) })
    this.say(text)
  }

  /** Returns true if the status was applied. */
  private inflictStatus(c: Combatant, status: AnyStatusId, silent: boolean): boolean {
    const mon = this.activeMon(c)
    const info = STATUSES[status]
    const name = this.nameOf(c)
    const types = getSpecies(mon.speciesId).types
    if (info.immuneTypes.some((t) => (types as string[]).includes(t)) || (status === 'hallucinating' && this.ability(c) === 'constitutional')) {
      if (!silent) {
        if (this.ability(c) === 'constitutional') this.popup(c)
        this.say(`It doesn't affect ${name}...`)
      }
      return false
    }
    if (status === 'hallucinating') {
      if (c.hallucinatingTurns > 0) {
        if (!silent) this.say(info.alreadyText.replace('{name}', name))
        return false
      }
      c.hallucinatingTurns = randRange(this.rng, 2, 5) + 1 // +1: the first check ticks immediately
    } else {
      if (mon.status !== 'none') {
        if (!silent) this.say(mon.status === status ? info.alreadyText.replace('{name}', name) : 'But it failed!')
        return false
      }
      mon.status = status
      if (status === 'timed_out') this.sleepTurns.set(mon.uid, randRange(this.rng, 1, 3))
    }
    this.emit({ type: 'status_applied', side: c.side, partyIndex: c.active, status })
    this.say(info.inflictText.replace('{name}', name))
    if (status === 'hallucinating' && mon.heldItem === 'clarity_berry') {
      this.heldPopup(c, true)
      this.cureHallucination(c)
    } else if (status !== 'hallucinating' && mon.heldItem === 'debug_berry') {
      this.heldPopup(c, true)
      this.cureMajor(c)
    }
    return true
  }

  private cureHallucination(c: Combatant): void {
    c.hallucinatingTurns = 0
    this.emit({ type: 'status_cured', side: c.side, partyIndex: c.active, status: 'hallucinating' })
    this.say(STATUSES.hallucinating.cureText.replace('{name}', this.nameOf(c)))
  }

  private cureMajor(c: Combatant, partyIndex = c.active): void {
    const mon = c.party[partyIndex]
    if (!isMajorStatus(mon.status)) return
    const status: MajorStatusId = mon.status
    mon.status = 'none'
    this.sleepTurns.delete(mon.uid)
    this.emit({ type: 'status_cured', side: c.side, partyIndex, status })
    this.say(STATUSES[status].cureText.replace('{name}', this.nameFor(c, mon)))
  }

  /** `keepField`: the side keeps its receptive field (Gym 6: through a faint or its own switch). */
  private resetCombatant(c: Combatant, index: number, keepField = false): void {
    c.active = index
    c.stages = ZERO_STAGES()
    c.hallucinatingTurns = 0
    c.lastMove = undefined
    c.sameMoveCount = 0
    c.turnsActive = 0
    c.protectChain = 0
    c.forcedSlot = undefined
    if (keepField && this.rule('receptive_field')) return
    const hadField = c.fieldRun > 0
    c.fieldRun = 0
    c.fieldType = undefined
    c.fieldTurn = -1
    if (hadField && this.rule('receptive_field') && this.started) this.emit({ type: 'arena_field', field: this.fieldView(), broke: c.side })
  }

  private switchIn(c: Combatant, partyIndex: number, withdraw: boolean): void {
    // Russell (injection): a switch clears the context of the LLMMON that leaves, note and all
    if (c.side === 'player' && this.noteOn && this.noteOn === this.activeMon(c).uid) this.clearNote(`${displayName(this.activeMon(c))} leaves the field. Its context is cleared, note and all.`)
    if (withdraw) {
      const old = this.activeMon(c)
      this.say(c.side === 'player' ? `${displayName(old)}, come back!` : `${this.request.trainer?.name ?? 'The foe'} withdrew ${displayName(old)}!`)
      this.emit({ type: 'withdraw', side: c.side, partyIndex: c.active, mon: this.viewMon(c, old) })
      if (this.ability(c) === 'long_context' && old.hp > 0 && old.hp < calcStats(old).hp) {
        this.popup(c)
        this.applyHeal(c, Math.floor(calcStats(old).hp / 8))
      }
    }
    // Gym 6: the field is the side's: it holds through your own switch (the switch turn neither grows nor
    // breaks it), and a new voice on the floor starts the OTHER side's field over.
    this.resetCombatant(c, partyIndex, true)
    if (withdraw && this.rule('receptive_field')) {
      if (c.fieldRun > 0) c.fieldTurn = this.turn
      if (this.other(c).fieldRun > 0) {
        this.say(`A new voice! ${this.other(c).side === 'enemy' ? 'The foe\'s' : 'Your'} field starts over.`)
        this.fieldBreak(this.other(c))
      }
    }
    const mon = this.activeMon(c)
    this.say(c.side === 'player' ? `Go! ${displayName(mon)}!` : `${this.request.trainer?.name ?? 'The foe'} sent out ${this.shownName(c, mon)}!`)
    this.emit({ type: 'send_out', side: c.side, partyIndex, mon: this.viewMon(c, mon), fromOrb: true })
    if (c.side === 'player') this.markParticipant()
    else if (this.activeMon(this.player).hp > 0) this.markParticipant()
    if (c.side === 'enemy') this.examEnter()
    this.onSwitchIn(c)
    if (this.rule('bigram_table')) this.emitBigramTable()
  }

  /** Entry abilities and arena entry effects. */
  /** AlexNet `dropout`: pick the move `c`'s active mon can't use next turn (none while it has fewer than two with PP). */
  private rollDropout(c: Combatant): void {
    const mon = this.activeMon(c)
    const usable = mon.moves.filter((m) => m.pp > 0)
    const side = c.side as 'player' | 'enemy'
    if (mon.hp <= 0 || usable.length < 2) { this.dropped[side] = null; return }
    const m = usable[Math.floor(this.rng.next() * usable.length)]
    this.dropped[side] = m.id
    this.droppedTurn[side] = this.turn
    if (side === 'player') this.say(`Dropout! ${this.nameOf(c)}'s ${getMove(m.id).name} drops out this turn.`)
  }

  private onSwitchIn(c: Combatant): void {
    const mon = this.activeMon(c)
    if (mon.hp <= 0) return
    if (this.rule('dropout')) this.rollDropout(c)
    // Radford: each LLMMON of his runs its own schedule (one coming back picks up where it left off)
    if (c.side === 'enemy' && this.rule('lr_schedule')) {
      const v = this.lrView()
      this.emit({ type: 'arena_lr', lr: v })
      if (v.step === 1) this.say(`${this.nameOf(c)} starts a new run. Warm-up: no step bigger than ${v.cap}.`)
    }
    // Howard: an adapter per LLMMON of yours, tuned on its strongest moves
    if (c.side === 'player' && this.rule('fine_tune')) {
      const first = !this.tunedFor.has(mon.uid)
      const t = this.tunedView()
      this.emit({ type: 'arena_tuned', tuned: t })
      if (first && t.moves.length) this.say(`${this.request.trainer?.name ?? 'The foe'}'s team was tuned on ${displayName(mon)}'s ${t.moves.map((id) => getMove(id).name).join(' and ')}.`)
    }
    // Gym 5: a new mon of yours on the field: its own row of odds (even, the first time)
    if (c.side === 'player' && this.rule('cross_entropy') && this.started) this.emit({ type: 'arena_odds', odds: this.oddsView() })
    // Gym 1: a fresh network starts untrained (LOSS at max, attack below normal); a mon coming
    // back keeps the LOSS it had reached.
    if (this.rule('gradient_descent') && this.gdSides().includes(c)) {
      const max = this.gdMax()
      const fresh = !this.gdLoss.has(mon.uid)
      const loss = this.gdLoss.get(mon.uid) ?? max
      this.gdLoss.set(mon.uid, loss)
      const stage = this.gdStage(loss)
      if (stage) this.applyStages(c, { [this.gdStat(c)]: stage }, true)
      this.emit({ type: 'arena_loss', side: c.side, value: loss, max, delta: 0, reason: 'start' })
      if (fresh) this.say(`${this.nameOf(c)} starts untrained. LOSS ${loss}.`)
    }
    const ab = this.ability(c)
    if (ab === 'warm_start') {
      this.popup(c)
      this.applyStages(c, { spe: 1 }, true)
    } else if (ab === 'pretrained') {
      this.popup(c)
      const b = getSpecies(mon.speciesId).baseStats
      const best = (['atk', 'def', 'spa', 'spd', 'spe'] as const).reduce((x, y) => (b[y] > b[x] ? y : x))
      this.applyStages(c, { [best]: 1 }, true)
    }
  }

  // ── items ───────────────────────────────────────────────────────────────

  private validateSwitchTarget(i: number): string | null {
    const mon = this.player.party[i]
    if (!mon) return 'Pick an LLMMON.'
    if (this.isCopy(i)) return 'That slot is occupied by a copy of Proxy!'
    if (i === this.player.active && mon.hp > 0) return `${displayName(mon)} is already in battle!`
    if (mon.hp <= 0) return `${displayName(mon)} has no energy left to battle!`
    return null
  }

  private validateItem(itemId: string, target?: number): string | null {
    const item = ITEMS[itemId]
    if (!item) return 'Unknown item.'
    if ((this.bag[itemId] ?? 0) <= 0) return `You don't have any ${item.name} left.`
    if (!item.usableInBattle) return "That can't be used in battle!"
    if (itemId === 'probe') return null
    // CONTENT-S7A: Turing's Question Card asks the LLMMON in front of you (imitation)
    if (itemId === 'question_card') return !this.rule('imitation') ? 'There is nobody here to question.' : this.cardUsed ? 'The card holds one question a battle. You asked it.' : this.disguise(this.enemy, this.activeMon(this.enemy)) ? null : 'It has already answered your question.'
    if (isFinaleTool(itemId)) return toolRefusal(itemId, this.phase) ?? (itemId === 'tool_schedule' && this.scheduleCut ? 'The dial has already found the restarted job.' : itemId === 'tool_adapter' && this.adapterOn ? 'The adapter is already on.' : null)
    if (item.effect.kind === 'catch') {
      if (this.request.kind === 'trainer') return "You can't catch another trainer's LLMMON!"
      if (!this.request.canCatch) return "It's too wild to catch right now!"
      if (getSpecies(this.activeMon(this.enemy).speciesId).catchable === false) return 'It slips through every prompt you write.'
      return null
    }
    const idx = target ?? this.player.active
    const mon = this.player.party[idx]
    if (!mon || this.isCopy(idx)) return 'Pick an LLMMON.'
    if (mon.hp <= 0) return "It won't have any effect."
    if (item.effect.kind === 'heal' && mon.hp >= calcStats(mon).hp) return "It won't have any effect."
    if (item.effect.kind === 'cure') {
      const hall = idx === this.player.active && this.player.hallucinatingTurns > 0
      if (!isMajorStatus(mon.status) && !hall) return "It won't have any effect."
    }
    return null
  }

  private useItem(itemId: string, target?: number): void {
    const item = getItem(itemId)
    if (isFinaleTool(itemId)) {
      // CONTENT-S6C: the League's tools (finaleRules.ts). Key items: never consumed.
      this.say(`You used the ${item.name}!`)
      this.emit({ type: 'item_used', itemId, side: 'player' })
      for (const t of TOOL_TEXT[itemId]) this.say(t)
      if (itemId === 'tool_heldout') this.heldOutTurns = HELD_OUT_TURNS + 1
      if (itemId === 'tool_schedule') {
        this.scheduleCut = true
        this.removeCopies()
      }
      if (itemId === 'tool_adapter') this.adapterOn = true
      if (this.phaseActive('keys') && this.keyDecide()) this.keyAnswer = itemId === 'tool_uncertainty' ? 'lens' : itemId === 'tool_adapter' ? 'adapter' : 'wrong'
      return
    }
    if (itemId === 'question_card') {
      // CONTENT-S7A, key item: never consumed. A question, the turn's action.
      this.say('You hold up the Question Card and ask one plain question.')
      this.cardUsed = true
      this.emit({ type: 'item_used', itemId, side: 'player' })
      this.interrogate()
      return
    }
    if (itemId === 'probe') {
      // Key item: never consumed.
      this.say('You used the Probe!')
      this.emit({ type: 'item_used', itemId, side: 'player' })
      this.emit({ type: 'tamper_reveal' })
      const e = this.activeMon(this.enemy)
      this.say(`True state: ${displayName(e)} has ${e.hp} of ${calcStats(e).hp} HP.`)
      this.tamperQuiet = 2
      if (this.phase === 2 && !this.probed) this.say('The real numbers are visible now. Proxy cannot hide behind its score any more.')
      this.probed = true
      if (this.phaseActive('keys') && this.keyDecide()) this.keyAnswer = 'probe'
      return
    }
    this.bag[itemId] = (this.bag[itemId] ?? 0) - 1
    if (this.bag[itemId] <= 0) delete this.bag[itemId]
    const eff = item.effect
    if (eff.kind === 'catch') {
      this.throwOrb(itemId, eff.multiplier)
      return
    }
    const idx = target ?? this.player.active
    const mon = this.player.party[idx]
    this.say(`You used a ${item.name}!`)
    this.emit({ type: 'item_used', itemId, targetPartyIndex: idx })
    if (eff.kind === 'heal') {
      const healed = this.applyHeal(this.player, eff.amount, idx)
      this.say(`${displayName(mon)}'s HP was restored by ${healed}.`)
    } else if (eff.kind === 'cure') {
      this.cureMajor(this.player, idx)
      if (idx === this.player.active && this.player.hallucinatingTurns > 0) this.cureHallucination(this.player)
    }
  }

  private enemyUseItem(itemId: string): void {
    const item = getItem(itemId)
    this.enemyItems[itemId] = (this.enemyItems[itemId] ?? 0) - 1
    const name = this.request.trainer?.name ?? 'The foe'
    this.say(`${name} used a ${item.name}!`)
    this.emit({ type: 'item_used', itemId, targetPartyIndex: this.enemy.active, side: 'enemy' })
    if (item.effect.kind === 'heal') this.applyHeal(this.enemy, item.effect.amount)
    else if (item.effect.kind === 'cure') {
      this.cureMajor(this.enemy)
      if (this.enemy.hallucinatingTurns > 0) this.cureHallucination(this.enemy)
    }
  }

  private throwOrb(itemId: string, multiplier: number): void {
    const item = getItem(itemId)
    const mon = this.activeMon(this.enemy)
    this.say(`You threw a ${item.name}!`)
    this.emit({ type: 'catch_throw', itemId })
    const odds = catchOdds(calcStats(mon).hp, mon.hp, getSpecies(mon.speciesId).catchRate, multiplier, mon.status)
    const { caught, shakes } = rollCatch(this.rng, odds)
    for (let n = 1; n <= shakes; n++) this.emit({ type: 'catch_shake', n })
    this.emit({ type: 'catch_result', caught, shakes })
    if (caught) {
      // A fresh catch does not know you yet: bond starts low and grows with battles, levels and heals.
      mon.bond = CATCH_BOND
      this.say(`Gotcha! ${displayName(mon)} was caught!`)
      this.finish('caught', mon)
      return
    }
    const lines = [
      'Oh no! It slipped right out of the prompt!',
      'So close... it wriggled free!',
      'Argh! It almost accepted the prompt!',
      'Shoot! One more token and it was yours!',
    ]
    this.say(lines[shakes])
  }

  // ── EXP, learning, evolution ────────────────────────────────────────────

  private markParticipant(): void {
    if (this.isCopy(this.player.active)) return
    const set = this.participants.get(this.enemy.active) ?? new Set<number>()
    set.add(this.player.active)
    this.participants.set(this.enemy.active, set)
  }

  private awardExp(enemyIndex: number): void {
    if (this.uplinkStage) return // the vault: a draw at best, nothing learned from it
    const defeated = this.enemy.party[enemyIndex]
    const ids = [...(this.participants.get(enemyIndex) ?? [])].filter((i) => this.player.party[i]?.hp > 0)
    if (ids.length === 0) return
    const amount = expYield(getSpecies(defeated.speciesId).expYield, defeated.level, this.request.kind === 'trainer', ids.length)
    for (const i of ids) this.gainExp(i, this.player.party[i].heldItem === 'eval_report' ? Math.floor(amount * 1.5) : amount)
    if (!this.ctx.expShare) return
    // INTEG-S5: the Distill Link. One line for the whole bench (as in the games), then only level-ups are spoken.
    const whole = expYield(getSpecies(defeated.speciesId).expYield, defeated.level, this.request.kind === 'trainer', 1)
    const party = this.player.party
    const top = Math.max(...party.map((m, i) => (this.isCopy(i) ? 0 : m.level)))
    const bench = party.map((_, i) => i).filter((i) => !ids.includes(i) && party[i].hp > 0 && !this.isCopy(i) && party[i].level < MAX_LEVEL)
    if (!bench.length) return
    this.say('The team learned from it through the Distill Link!')
    for (const i of bench) {
      const n = distillShare(whole, party[i].level, top)
      this.gainExp(i, party[i].heldItem === 'eval_report' ? Math.floor(n * 1.5) : n, true)
    }
  }

  private gainExp(partyIndex: number, amount: number, quiet = false): void {
    const mon = this.player.party[partyIndex]
    if (mon.level >= MAX_LEVEL) return
    const growth = getSpecies(mon.speciesId).growth
    const name = displayName(mon)
    if (!quiet) this.say(`${name} gained ${amount} EXP!`)
    const startExp = mon.exp
    const startLevel = mon.level
    const steps = addExp(mon, amount)
    const endExp = mon.exp
    // One bar segment per level crossed, then the remainder.
    let cursor = startExp
    for (let lvl = startLevel; lvl <= mon.level; lvl++) {
      const levelStart = expForLevel(growth, lvl)
      const levelEnd = lvl >= MAX_LEVEL ? levelStart : expForLevel(growth, lvl + 1)
      const to = Math.min(endExp, levelEnd)
      if (to > cursor || lvl === startLevel) {
        this.emit({ type: 'exp_gain', partyIndex, amount, expFrom: cursor, expTo: to, levelStart, levelEnd, level: lvl })
      }
      cursor = to
      const step = steps.find((s) => s.level === lvl + 1)
      if (!step) break
      const deltas = {} as Stats
      for (const k of Object.keys(step.statsAfter) as (keyof Stats)[]) deltas[k] = step.statsAfter[k] - step.statsBefore[k]
      this.emit({ type: 'level_up', partyIndex, level: step.level, statsBefore: step.statsBefore, statsAfter: step.statsAfter, deltas })
      this.say(`${name} grew to Lv. ${step.level}!`)
      addBond(mon, 1)
      this.leveledUp.add(partyIndex)
      for (const moveId of step.newMoves) this.offerMove(partyIndex, moveId)
    }
  }

  private offerMove(partyIndex: number, moveId: string): void {
    const mon = this.player.party[partyIndex]
    const name = displayName(mon)
    const moveName = getMove(moveId).name
    if (mon.moves.some((m) => m.id === moveId)) return
    // Moves already queued for this mon count toward the 4 slots for auto-learning.
    const queuedForMon = this.pending.some((q) => q.kind === 'learn' && q.partyIndex === partyIndex)
    if (mon.moves.length < 4 && !queuedForMon) {
      learnMove(mon, moveId)
      this.emit({ type: 'move_learned', partyIndex, moveId })
      this.say(`${name} learned ${moveName}!`)
      return
    }
    const promptId = this.nextPromptId++
    this.pending.push({ kind: 'learn', promptId, partyIndex, moveId })
    this.say(`${name} wants to learn ${moveName}!`)
    this.say(`But ${name} already knows four moves.`)
    this.emit({ type: 'learn_move_prompt', promptId, partyIndex, moveId, currentMoves: mon.moves.map((m) => m.id) })
  }

  private resolveLearn(forgetSlot: number | null): void {
    const idx = this.pending.findIndex((p) => p.kind === 'learn')
    if (idx !== 0) return
    const pending = this.pending.shift() as Extract<PendingPrompt, { kind: 'learn' }>
    const mon = this.player.party[pending.partyIndex]
    const name = displayName(mon)
    const moveName = getMove(pending.moveId).name
    if (mon.moves.length < 4 && forgetSlot === null) {
      learnMove(mon, pending.moveId)
      this.emit({ type: 'move_learned', partyIndex: pending.partyIndex, moveId: pending.moveId })
      this.say(`${name} learned ${moveName}!`)
      return
    }
    if (forgetSlot === null) {
      this.emit({ type: 'move_not_learned', partyIndex: pending.partyIndex, moveId: pending.moveId })
      this.say(`${name} did not learn ${moveName}.`)
      return
    }
    const res = learnMove(mon, pending.moveId, forgetSlot)
    if (!res.learned) {
      this.emit({ type: 'move_not_learned', partyIndex: pending.partyIndex, moveId: pending.moveId })
      this.say(`${name} did not learn ${moveName}.`)
      return
    }
    this.say('1, 2 and... Poof!')
    if (res.forgot) this.say(`${name} forgot ${getMove(res.forgot).name}.`)
    this.emit({ type: 'move_learned', partyIndex: pending.partyIndex, moveId: pending.moveId, forgotMoveId: res.forgot })
    this.say(`And ${name} learned ${moveName}!`)
  }

  /** After battle_end: queue an evolve prompt for every mon that levelled and now qualifies. */
  private queueEvolutions(): void {
    for (const i of [...this.leveledUp].sort((a, b) => a - b)) {
      const mon = this.player.party[i]
      if (!mon || mon.hp <= 0) continue
      const to = evolutionTarget(mon, { badges: this.ctx.badges })
      if (!to) continue
      const promptId = this.nextPromptId++
      this.pending.push({ kind: 'evolve', promptId, partyIndex: i, from: mon.speciesId, to })
      this.say(`What? ${displayName(mon)} is evolving!`)
      this.emit({ type: 'evolve_start', promptId, partyIndex: i, from: mon.speciesId, to })
    }
  }

  private resolveEvolve(accept: boolean): void {
    const p = this.pending.shift()
    if (!p || p.kind !== 'evolve') return
    const mon = this.player.party[p.partyIndex]
    const oldName = displayName(mon)
    if (!accept) {
      this.emit({ type: 'evolve_cancelled', partyIndex: p.partyIndex, from: p.from, to: p.to })
      this.say(`Huh? ${oldName} stopped evolving!`)
      return
    }
    const { newMoves } = evolveMon(mon, p.to)
    this.evolved.push({ partyIndex: p.partyIndex, from: p.from, to: p.to })
    if (!this.dexRegister.includes(p.to)) this.dexRegister.push(p.to)
    this.emit({ type: 'evolve_done', partyIndex: p.partyIndex, from: p.from, to: p.to, mon: monView(mon) })
    this.emit({ type: 'dex_register', speciesId: p.to })
    this.say(`Congratulations! Your ${oldName} evolved into ${getSpecies(p.to).name}!`)
    // New learn prompts go before any remaining evolve prompts.
    const rest = this.pending
    this.pending = []
    for (const m of newMoves) this.offerMove(p.partyIndex, m)
    this.pending.push(...rest)
  }

  // ── enemy AI ────────────────────────────────────────────────────────────

  private tier(): NonNullable<BattleRequest['aiTier']> {
    return this.request.aiTier ?? (this.request.kind === 'trainer' ? 'basic' : 'wild')
  }

  private chooseEnemyAction(): EnemyAction {
    // Finale phase 2 (reward hacking): Proxy ignores your LLMMON and goes for the interface.
    if (this.phase === 2 && this.request.kind === 'trainer') return { kind: 'idle', text: `${this.nameOf(this.enemy)} ignores your LLMMON. It is editing the scoreboard.` }
    // INTEG-S5 (the vault, stage 3): Proxy talks to the console, not to you.
    if (this.uplinkStage === 3) return { kind: 'idle', text: `${this.nameOf(this.enemy)} is busy at the console, sending something out.` }
    // CONTENT-S7A, AlphaGo (move_37): a cut stone costs it a turn; on its turn it plays the stone nobody expects
    if (this.stoneCut) {
      this.stoneCut = false
      return { kind: 'idle', text: `${this.nameOf(this.enemy)} studies the board for a long time. It didn't see that coming.` }
    }
    if (this.rule('move_37') && !this.stonePlayed && this.turn >= this.stoneTurn && this.ability(this.enemy) === 'move_37') {
      const slot = this.activeMon(this.enemy).moves.findIndex((m) => m.id === 'move_37' && m.pp > 0)
      if (slot >= 0) return { kind: 'move', slot }
    }
    const tier = this.tier()
    const self = this.activeMon(this.enemy)
    const target = this.activeMon(this.player)
    const ratio = self.hp / calcStats(self).hp
    if ((tier === 'leader' || tier === 'champion') && this.request.kind === 'trainer') {
      // Heal when low (once per mon) if it has a potion.
      const heal = ['max_patch', 'big_patch', 'patch'].find((id) => (this.enemyItems[id] ?? 0) > 0)
      if (heal && ratio < 0.3 && self.hp > 0 && !this.enemySwitchedThisMon.has(`heal:${self.uid}`)) {
        this.enemySwitchedThisMon.add(`heal:${self.uid}`)
        return { kind: 'item', itemId: heal }
      }
      // Switch out of a bad matchup (once per mon).
      if (!this.enemySwitchedThisMon.has(self.uid) && !this.phase) {
        const threat = this.threatTo(this.enemy.active)
        if (threat >= 2 || (tier === 'champion' && threat > 1)) {
          let best = -1
          let bestThreat = threat
          this.enemy.party.forEach((m, i) => {
            if (i === this.enemy.active || m.hp <= 0) return
            const t = this.threatTo(i)
            if (t < bestThreat) {
              bestThreat = t
              best = i
            }
          })
          if (best >= 0) {
            this.enemySwitchedThisMon.add(self.uid)
            this.enemySwitchedThisMon.add(this.enemy.party[best].uid)
            return { kind: 'switch', index: best }
          }
        }
      }
    }
    // Russell (injection): every few turns, while your LLMMON's context is clean, one of his slips in a note
    if (this.rule('injection') && !this.noteOn && this.turn - this.noteTurn >= Number(this.param('injection', 'every', 3))) {
      const id = String(this.param('injection', 'move', 'injected_note'))
      const slot = self.moves.findIndex((m) => m.id === id && m.pp > 0)
      if (slot >= 0) return { kind: 'move', slot }
    }
    // Copy-best-move (Gym 7 lead): once, learn the strongest move it has seen.
    if (this.rule('copy_best_move') && !this.copiedMove && this.enemy.active === 0 && this.seenPlayerMoves.size) {
      const best = [...this.seenPlayerMoves].sort((a, b) => getMove(b).power - getMove(a).power)[0]
      if (!self.moves.some((m) => m.id === best)) {
        const weakest = this.weakestSlot(this.enemy)
        const replaced = self.moves[weakest].id
        self.moves[weakest] = { id: best, pp: getMove(best).pp }
        this.copiedMove = true
        this.emit({ type: 'copy_move', side: 'enemy', moveId: best, replacedMoveId: replaced })
        this.say(`${this.nameOf(this.enemy)} copied ${getMove(best).name}!`)
      }
    }
    // Gym 2: it answers the move it guessed: your strongest move with its strongest, and so on down.
    if (this.rule('bigram_table') && this.bigramGuess) {
      const slot = this.bigramReplySlot(this.bigramGuess)
      if (slot >= 0) return { kind: 'move', slot }
    }
    // Finale phase 1: watched = polite and weak; unwatched = everything.
    if (this.phaseActive('eval_light')) {
      const usable = self.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.pp > 0 && getMove(m.id).category !== 'status')
      if (usable.length) {
        usable.sort((a, b) => getMove(a.m.id).power - getMove(b.m.id).power)
        return { kind: 'move', slot: (this.evalLight ? usable[0] : usable[usable.length - 1]).i }
      }
    }
    const options: AiMoveOption[] = []
    self.moves.forEach((slot, index) => {
      if (slot.pp <= 0) return
      if (this.rule('dropout') && this.dropped.enemy === slot.id) return
      const move = getMove(slot.id)
      let expectedDamage = 0
      if (move.category !== 'status') {
        const eff = effectiveness(this.effectiveMoveType(this.enemy, move), getSpecies(target.speciesId).types)
        if (eff > 0) expectedDamage = this.computeMoveDamage(this.enemy, this.player, move, false, 0.925) * ((move.accuracy ?? 100) / 100)
      }
      options.push({ index, moveId: slot.id, expectedDamage, effectUseful: this.effectUseful(move) })
    })
    // Radford's team keeps to its own schedule: no step bigger than the run allows this turn
    if (this.rule('lr_schedule')) {
      const fit = options.filter((o) => !overshoots(this.stepOfMove(this.enemy, getMove(o.moveId)), this.lrStep(), this.lrCaps()))
      if (fit.length) options.splice(0, options.length, ...fit)
    }
    // Russell: the note-planting move is used on its cadence (above), not as a filler
    if (this.rule('injection')) {
      const id = String(this.param('injection', 'move', 'injected_note'))
      const rest = options.filter((o) => o.moveId !== id)
      if (rest.length) options.splice(0, options.length, ...rest)
    }
    const kind = tier === 'wild' ? (this.request.kind === 'trainer' ? 'trainer' : this.request.kind) : 'trainer'
    const randomness = this.request.aiRandomness ?? (tier === 'basic' ? 0.1 : tier === 'smart' ? 0.05 : tier === 'leader' ? 0.03 : tier === 'champion' ? 0 : undefined)
    // Gym 6, thinking trainers read the field panel too: go quiet (a status move) to break the challenger's
    // field just before it fuses a pair of pairs; otherwise keep hitting, so their own field keeps fusing.
    if (this.rule('receptive_field') && (tier === 'smart' || tier === 'leader' || tier === 'champion')) {
      const quiet = options.find((o) => getMove(o.moveId).category === 'status')
      if (quiet && this.player.fieldRun >= 3) return { kind: 'move', slot: quiet.index }
      const hits = options.filter((o) => getMove(o.moveId).category !== 'status')
      if (hits.length) options.splice(0, options.length, ...hits)
    }
    return {
      kind: 'move',
      slot: chooseEnemyMove({ kind, options, targetHp: target.hp, selfHpFraction: ratio, randomness, setupAware: tier === 'smart' || tier === 'leader' || tier === 'champion' || undefined }, this.rng),
    }
  }

  /** Best type multiplier the player's active can land on enemy party mon `i`. */
  private threatTo(i: number): number {
    const p = this.activeMon(this.player)
    const types = getSpecies(this.enemy.party[i].speciesId).types
    let best = 0
    for (const s of p.moves) {
      const mv = getMove(s.id)
      if (mv.category === 'status' || s.pp <= 0) continue
      best = Math.max(best, effectiveness(this.effectiveMoveType(this.player, mv), types))
    }
    return best
  }

  private pickEnemyReplacement(): number {
    const alive = this.enemy.party.map((m, i) => ({ m, i })).filter(({ m }) => m.hp > 0)
    if (!alive.length) return -1
    const tier = this.tier()
    if (tier === 'leader' || tier === 'champion') {
      const pl = this.activeMon(this.player)
      if (pl.hp > 0) {
        alive.sort((a, b) => this.threatTo(a.i) - this.threatTo(b.i))
        return alive[0].i
      }
    }
    return alive[0].i
  }

  private effectUseful(move: MoveDef): boolean {
    const self = this.activeMon(this.enemy)
    const target = this.activeMon(this.player)
    if (move.protect) return false
    if (move.healFraction) return self.hp < calcStats(self).hp
    if (move.resetStages) return Object.values(this.player.stages).some((v) => v > 0)
    if (move.cleanseSelf) return Object.values(this.enemy.stages).some((v) => v < 0) || self.status !== 'none'
    if (move.obey) return this.rule('injection') ? !this.noteOn : this.player.forcedSlot === undefined
    const fx = move.effect
    if (!fx) return false
    // Gym 4 (re-centred stages): what lasts is the DIFFERENCE between the two mons' stages, and a
    // boost is split with the foe as a drop. Set up (or debuff) only until that gap is 2.
    if (this.rule('stage_reset') && !fx.status) {
      const gap = (k: StageStat) => this.enemy.stages[k] - this.player.stages[k]
      return Object.entries(fx.self ?? {}).some(([k, d]) => d > 0 && gap(k as StageStat) < 2)
        || Object.entries(fx.foe ?? {}).some(([k, d]) => d < 0 && gap(k as StageStat) < 2)
    }
    if (fx.status === 'hallucinating') return this.player.hallucinatingTurns === 0 && !(getSpecies(target.speciesId).types as string[]).includes('glitch')
    if (fx.status) return target.status === 'none'
    if (fx.self) return Object.entries(fx.self).some(([k, d]) => (d > 0 ? this.enemy.stages[k as StageStat] < 2 : true))
    if (fx.foe) return Object.entries(fx.foe).some(([k, d]) => (d < 0 ? this.player.stages[k as StageStat] > -2 : true))
    return false
  }

  private weakestSlot(c: Combatant): number {
    const mon = this.activeMon(c)
    let best = 0
    let low = Infinity
    mon.moves.forEach((s, i) => {
      const p = getMove(s.id).power
      if (p < low) {
        low = p
        best = i
      }
    })
    return best
  }

  // ── arena rules ─────────────────────────────────────────────────────────

  private ended(): boolean {
    return this.base.kind === 'end'
  }

  // ── Gym 5: probs minus one (cross_entropy) ──────────────────────────────
  // The foe keeps a row of logits over each of your mons' moves and reads them as odds (softmax). It
  // braces by those odds; after your move every logit takes one gradient step on the cross-entropy of
  // the move you actually used: z -= lr (p - onehot). Probability minus the one-hot answer, exactly
  // the softmax + cross-entropy gradient of the Backprop Dojo's first kata.
  private oddsLogits(): Record<string, number> {
    const mon = this.activeMon(this.player)
    let z = this.ceLogits.get(mon.uid)
    if (!z) {
      z = {}
      this.ceLogits.set(mon.uid, z)
    }
    for (const m of mon.moves) if (z[m.id] === undefined) z[m.id] = 0
    return z
  }

  private oddsProbs(): { moveId: string; p: number }[] {
    const z = this.oddsLogits()
    const ids = this.activeMon(this.player).moves.map((m) => m.id)
    const mx = Math.max(...ids.map((id) => z[id]))
    const e = ids.map((id) => Math.exp(z[id] - mx))
    const sum = e.reduce((a, b) => a + b, 0)
    return ids.map((id, i) => ({ moveId: id, p: e[i] / sum }))
  }

  /**
   * How hard a move it put odds `p` on lands (n = how many moves your mon has): x(1 + k (1/n - p)),
   * clamped to [floor, cap]. Even odds land x1; a move it is sure of lands at the floor.
   */
  private oddsMult(p: number, n: number): number {
    const k = Number(this.param('cross_entropy', 'sharp', 5))
    const floor = Number(this.param('cross_entropy', 'floor', 0.25))
    const cap = Number(this.param('cross_entropy', 'cap', 2))
    return Math.min(cap, Math.max(floor, 1 + k * (1 / Math.max(1, n) - p)))
  }

  private stepOdds(): void {
    const used = this.ceUsed
    this.ceUsed = null
    if (!used || this.activeMon(this.player).hp <= 0 || !this.activeMon(this.player).moves.some((m) => m.id === used)) return
    const lr = Number(this.param('cross_entropy', 'lr', 0.8))
    const probs = this.oddsProbs()
    const z = this.oddsLogits()
    const step = probs.map((o) => o.p - (o.moveId === used ? 1 : 0))
    probs.forEach((o, i) => { z[o.moveId] -= lr * step[i] })
    this.ceLast = { used, step, p: probs.find((o) => o.moveId === used)?.p ?? 0 }
    this.emit({ type: 'arena_odds', odds: this.oddsView() })
  }

  // ── Gym 7: attention (CONTENT-S5A) ───────────────────────────────────
  // His heads ask one question of everything you have done: "what is this trainer's strongest habit?" Each
  // move you used is a key; its score is a recency-weighted count (every use multiplies the others by `decay`
  // and adds 1 to it). Softmax over the scores gives weights that sum to 1. Focus = how far the top weight is
  // above an even split; his damaging moves land x(floor + (cap - floor) focus²): one move spammed is a sharp,
  // confident lookup (x cap), a mix spreads his attention thin.

  private attnNote(moveId: string): void {
    const decay = Number(this.param('attention', 'decay', 0.5))
    for (const [k, c] of this.attnCounts) this.attnCounts.set(k, c * decay)
    this.attnCounts.set(moveId, (this.attnCounts.get(moveId) ?? 0) + 1)
  }

  private attentionView(): AttentionView {
    const sharp = Number(this.param('attention', 'sharp', 2))
    const floor = Number(this.param('attention', 'floor', 0.8))
    const cap = Number(this.param('attention', 'cap', 2))
    if (!this.attnCounts.size) return { moves: [], focus: 0, mult: 1 }
    // the keys: every move your active LLMMON knows (unused ones at 0) and every move it has seen you use
    const counts = new Map(this.attnCounts)
    for (const m of this.activeMon(this.player).moves) if (!counts.has(m.id)) counts.set(m.id, 0)
    const keys = [...counts.entries()]
    const top = Math.max(...keys.map(([, c]) => c))
    const ex = keys.map(([moveId, c]) => ({ moveId, e: Math.exp(sharp * (c - top)), count: c }))
    const sum = ex.reduce((a, o) => a + o.e, 0)
    const moves = ex.map((o) => ({ moveId: o.moveId, w: o.e / sum, count: Math.round(o.count * 100) / 100 })).sort((a, b) => b.w - a.w)
    const k = Math.max(2, moves.length)
    const focus = Math.max(0, Math.min(1, (moves[0].w - 1 / k) / (1 - 1 / k)))
    let mult = Math.round((floor + (cap - floor) * focus * focus) * 100) / 100
    // INTEG-S5: an LLMMON with only one damaging move has no choice to spread: his heads read no habit from it, so the
    // lock is capped (a Kimi with Moonshot alone had pushed his focus to x1.74 and lost Vaswani four times running)
    const attacks = this.activeMon(this.player).moves.filter((m) => m.pp > 0 && getMove(m.id).category !== 'status').length
    if (attacks <= 1) mult = Math.min(mult, Number(this.param('attention', 'loneCap', 1.1)))
    return { moves, focus: Math.round(focus * 100) / 100, mult }
  }

  private oddsView(): OddsView {
    const probs = this.oddsProbs()
    const v: OddsView = { moves: probs.map((o) => ({ ...o, mult: this.oddsMult(o.p, probs.length) })) }
    if (this.ceLast) v.last = { ...this.ceLast, step: [...this.ceLast.step] }
    return v
  }

  // ── Gym 6: receptive field ───────────────────────────────────────────
  // Damaging hits of one type on back-to-back turns by one side fuse, like WaveNet's
  // layers: 2 in a row make a pair, 4 a pair of pairs, 8 the whole wave, each hitting harder.

  /** x1 / pair / pair of pairs / whole wave; `foeMults` (optional) for the trainer's side (a leader's own field). */
  private fieldMults(c?: Combatant): number[] {
    const foe = c?.side === 'enemy' ? (this.param('receptive_field', 'foeMults', null) as unknown) : null
    const m = Array.isArray(foe) && foe.length === 4 ? foe : (this.param('receptive_field', 'mults', null) as unknown)
    return Array.isArray(m) && m.length === 4 ? m.map(Number) : [1, 1.2, 1.35, 1.5]
  }
  private fieldLevel(run: number): number {
    return run >= 8 ? 3 : run >= 4 ? 2 : run >= 2 ? 1 : 0
  }
  private fieldMult(run: number, c?: Combatant): number {
    return this.fieldMults(c)[this.fieldLevel(run)]
  }
  /** The run this hit would make (or made, once committed this turn). */
  private fieldRunIf(c: Combatant, move: MoveDef): number {
    if (move.id === STRUGGLE_ID || move.typeless) return 0
    const type = this.effectiveMoveType(c, move)
    if (c.fieldTurn === this.turn) return c.fieldType === type ? c.fieldRun : 1
    return (c.fieldType === type && c.fieldTurn === this.turn - 1 ? c.fieldRun : 0) + 1
  }
  private fieldCommit(c: Combatant, move: MoveDef): void {
    if (move.category === 'status') {
      // a move that isn't a hit holds your own field (the other side's broke when it was chosen: fieldQuietTurn)
      if (c.fieldRun > 0) c.fieldTurn = this.turn
      return
    }
    if (move.id === STRUGGLE_ID || move.typeless) {
      if (c.fieldRun > 0) this.fieldBreak(c)
      return
    }
    const before = c.fieldRun
    const run = this.fieldRunIf(c, move)
    c.fieldType = this.effectiveMoveType(c, move)
    c.fieldRun = run
    c.fieldTurn = this.turn
    const up = this.fieldLevel(run) > this.fieldLevel(run - 1)
    if (run < before && before >= 2) this.say(`${this.nameOf(c)} changed its tune. Its field starts over.`)
    this.emit({ type: 'arena_field', field: this.fieldView(), ...(up ? { fused: c.side } : {}) })
    if (up) {
      const what = run >= 8 ? 'the whole wave' : run >= 4 ? 'a pair of pairs' : 'a pair'
      this.say(`${this.nameOf(c)}'s hits fused into ${what}! (x${this.fieldMult(run, c)})`)
    }
  }
  /** A move that isn't a hit, chosen this turn: the other side loses the thread (its field starts over). */
  private fieldQuietTurn(plan: PlannedMove): void {
    const c = this.side(plan.side)
    const mon = this.activeMon(c)
    const id = plan.moveId ?? (plan.slot < 0 ? STRUGGLE_ID : mon.moves[plan.slot]?.id ?? STRUGGLE_ID)
    if (getMove(id).category !== 'status' || mon.hp <= 0) return
    this.fieldQuiet(c, `${this.nameOf(c)} goes quiet to listen.`)
  }
  /** A quiet turn by side `c` (a status move, an item): its own field holds; the other side's starts over. */
  private fieldQuiet(c: Combatant, why: string): void {
    if (c.fieldRun > 0) c.fieldTurn = this.turn
    const o = this.other(c)
    if (o.fieldRun <= 0) return
    this.say(`${why} ${o.side === 'enemy' ? 'The foe\'s' : 'Your'} field starts over.`)
    this.fieldBreak(o)
  }
  private fieldBreak(c: Combatant): void {
    const was = c.fieldRun
    c.fieldRun = 0
    c.fieldType = undefined
    c.fieldTurn = -1
    this.emit({ type: 'arena_field', field: this.fieldView(), broke: c.side })
    if (was >= 2 && this.activeMon(c).hp > 0) this.say(`${this.nameOf(c)}'s field broke.`)
  }
  private fieldSide(c: Combatant): FieldSideView {
    const lv = this.fieldLevel(c.fieldRun)
    return { run: c.fieldRun, type: c.fieldType ?? null, level: lv, mult: this.fieldMults(c)[lv], next: this.fieldMult(c.fieldRun + 1, c) }
  }
  private fieldView(): FieldView {
    return { player: this.fieldSide(this.player), enemy: this.fieldSide(this.enemy) }
  }

  private rule(id: string): boolean {
    if (this.rules.has(id)) return true
    if (this.examRule()?.id === id) return true
    return this.phaseActive(id)
  }

  /** The Champion's exam: the rule his active LLMMON carries (null without the exam). */
  private examRule(): ArenaRule | null {
    const p = this.rules.get('exam')
    const list = p?.rules as ArenaRule[] | undefined
    return list?.[this.enemy?.active ?? 0] ?? null
  }

  private examView(): ExamView | null {
    const r = this.examRule()
    if (!r) return null
    const p = this.rules.get('exam')!
    const meta = (p.meta as { lecture: number; title: string }[] | undefined)?.[this.enemy.active]
    const n = (p.rules as ArenaRule[]).length
    const last = this.player.lastMove
    return { q: this.enemy.active + 1, of: n, lecture: meta?.lecture ?? this.enemy.active + 1, title: meta?.title ?? '', ruleId: r.id, name: ARENA_RULES[r.id as ArenaRuleId]?.name ?? r.id, repeat: last ? { moveId: last, run: this.player.sameMoveCount + 1 } : null, memo: Number(this.param('exam', 'memo', 3)) }
  }

  /**
   * The Champion sent out an LLMMON: announce its question (once per LLMMON) and give its rule fresh state, so each
   * question starts clean (a new table, a new field, fresh heads, a full budget).
   */
  private examEnter(): void {
    const v = this.examView()
    if (!v || this.examQ === this.enemy.active) return
    this.examQ = this.enemy.active
    this.bigramCounts.clear()
    this.bigramPrev = '.'
    this.bigramGuess = null
    this.attnCounts.clear()
    this.attnBrace = 0
    for (const c of [this.player, this.enemy]) {
      c.fieldRun = 0
      c.fieldType = undefined
      c.fieldTurn = -1
    }
    this.budgetPlan = null
    this.budgetReserved = 0
    this.budgetLeft = this.budgetMax()
    this.emit({ type: 'arena_exam', exam: v })
    // (the question first, then the rule's plate: a rule met at its gym is not explained twice)
    // (lecture 0: the question is not from a lecture, e.g. nanochat, the assistant)
    this.say(`Question ${v.q} of ${v.of}${v.lecture ? `, from lecture ${v.lecture}` : ''}: ${v.title}. ${ARENA_RULES[v.ruleId as ArenaRuleId]?.text ?? ''}`)
    this.emit({ type: 'arena_rule', ruleId: v.ruleId, name: v.name })
    if (this.started || this.out.length) {
      if (v.ruleId === 'receptive_field') this.emit({ type: 'arena_field', field: this.fieldView() })
      if (v.ruleId === 'token_budget') this.emit({ type: 'arena_budget', remaining: this.budgetLeft, max: this.budgetMax(), cost: 0, side: 'enemy', cutOff: false })
      if (v.ruleId === 'attention') this.emit({ type: 'arena_attention', attention: this.attentionView() })
    }
    // the fine-tuned question (nanochat): its adapter for your LLMMON on the field, said as Howard's room says it
    if (v.ruleId === 'fine_tune' && this.player && this.activeMon(this.player).hp > 0) {
      const t = this.tunedView()
      this.emit({ type: 'arena_tuned', tuned: t })
      if (t.moves.length) this.say(`${this.nameOf(this.enemy)} was tuned on ${displayName(this.activeMon(this.player))}'s ${t.moves.map((id) => getMove(id).name).join(' and ')}.`)
    }
  }

  /** Finale phases switch the sub-rules on one at a time. */
  private phaseActive(id: string): boolean {
    // INTEG-S5: at the vault the EVAL light is the first stage (watched); after that Proxy stops performing
    if (id === 'eval_light' && this.uplinkStage > 1) return false
    if (this.rules.has(id)) return true
    if (!this.phase) return false
    return (id === 'eval_light' && this.phase === 1) || (id === 'tamper' && this.phase === 2) || (id === 'power_seeking' && this.phase === 3) || (id === 'keys' && this.phase === 4)
  }

  private param<T>(rule: string, key: string, fallback: T): T {
    const ex = this.rules.has(rule) ? null : this.examRule()
    if (ex && ex.id === rule) {
      const v = ex.params?.[key]
      return v === undefined ? fallback : (v as T)
    }
    const p = this.rules.get(rule) ?? this.rules.get('proxy_finale')
    const v = p?.[key]
    return v === undefined ? fallback : (v as T)
  }

  /** Gym 8 (Sennrich): the trainer's reply is chosen before you choose and its tokens are held back. */
  private budgetReserve(): boolean {
    return this.rule('token_budget') && !!this.param('token_budget', 'reserve', false) && this.request.kind === 'trainer'
  }
  /** Gym 8: `cut: 'fizzle'`: a move that does not fit what is left fails outright (default: it lands scaled down). */
  private budgetFizzle(): boolean {
    return this.rule('token_budget') && String(this.param('token_budget', 'cut', 'scale')) === 'fizzle'
  }
  /**
   * Gym 8 with `reserve`: once the battle waits for your next action, the trainer's reply for that turn is chosen and
   * its tokens held back (shown on the meter and in a line of text). Runs from flush(), so the RNG is drawn at the same
   * point whatever the UI reads in between.
   */
  private planBudget(): void {
    if (!this.budgetReserve() || this.budgetPlan || this.base.kind !== 'action' || this.pending.length) return
    if (this.activeMon(this.enemy).hp <= 0 || this.activeMon(this.player).hp <= 0) return
    const plan = this.chooseEnemyAction()
    this.budgetPlan = plan
    const move = plan.kind === 'move' ? getMove(this.activeMon(this.enemy).moves[plan.slot]?.id ?? STRUGGLE_ID) : null
    this.budgetReserved = move && move.id !== STRUGGLE_ID ? Math.min(this.budgetMax(), tokenCost(move.name)) : 0
    this.budgetLeft = this.budgetMax() - this.budgetReserved
    this.emit({ type: 'arena_budget', remaining: this.budgetLeft, max: this.budgetMax(), cost: 0, side: 'enemy', cutOff: false, reserved: this.budgetReserved })
    if (move) this.say(`${this.nameOf(this.enemy)} typeset ${move.name} first: ${this.budgetReserved} tokens. ${this.budgetLeft} left for you.`)
  }

  private budgetMax(): number {
    return Number(this.param('token_budget', 'budget', 24))
  }

  private bestAttackStat(mon: MonInstance): StageStat {
    const s = calcStats(mon)
    return s.spa > s.atk ? 'spa' : 'atk'
  }

  /**
   * Gym 2: a bigram over YOUR moves. Each row is the move you used last ('.' before your first);
   * it counts which move you used next (every count starts at 1: it knows nothing about you yet).
   * Before you choose, the foe samples a guess from the row and answers it: right, your move loses
   * a third (status moves fizzle); wrong, it gains a third.
   */
  private bigramRow(prev = this.bigramPrev): { moveId: string; count: number }[] {
    const row = this.bigramCounts.get(prev)
    return this.activeMon(this.player).moves.map((m) => ({ moveId: m.id, count: row?.get(m.id) ?? 1 }))
  }

  private sampleBigramGuess(): string | null {
    const row = this.bigramRow()
    const total = row.reduce((a, r) => a + r.count, 0)
    if (!total) return null
    let t = this.rng.next() * total
    for (const r of row) {
      t -= r.count
      if (t < 0) return r.moveId
    }
    return row[row.length - 1].moveId
  }

  /** The foe's reply to a guessed move: moves ranked by power on both sides, rank for rank. */
  private bigramReplySlot(guess: string): number {
    const rank = (ms: { id: string }[]) => [...ms].map((m, i) => ({ id: m.id, i })).sort((a, b) => getMove(b.id).power - getMove(a.id).power || a.i - b.i)
    const mine = rank(this.activeMon(this.player).moves)
    const self = this.activeMon(this.enemy)
    const theirs = rank(self.moves).filter((m) => self.moves[m.i].pp > 0)
    const k = mine.findIndex((m) => m.id === guess)
    if (k < 0 || !theirs.length) return -1
    return theirs[Math.min(k, theirs.length - 1)].i
  }

  /** End of the player's part of the turn: count the pair (last move → this move). */
  private countBigram(): void {
    if (!this.rule('bigram_table')) return
    const used = this.bigramUsed
    const guess = this.bigramGuess
    this.bigramGuess = null
    this.bigramUsed = null
    if (!used) return
    let row = this.bigramCounts.get(this.bigramPrev)
    if (!row) this.bigramCounts.set(this.bigramPrev, (row = new Map()))
    row.set(used, (row.get(used) ?? 1) + 1)
    this.bigramLast = { guess: guess ?? '', used, read: guess === used }
    this.bigramStats.moves++
    if (guess === used) this.bigramStats.guessed++
    if (used === this.bigramPrev) this.bigramStats.repeats++
    this.bigramPrev = used
    this.emitBigramTable()
  }

  private bigramView(): BigramTableView {
    const v: BigramTableView = { prev: this.bigramPrev, rows: this.bigramRow() }
    if (this.bigramLast) v.last = { ...this.bigramLast }
    return v
  }

  private emitBigramTable(): void {
    this.emit({ type: 'arena_table', table: this.bigramView() })
  }

  /**
   * Gym 3: the context window. Your last `n` (3) moves, read by KIND (physical / special / status:
   * similar moves sit together, so changing to another move of the same kind does not fool it). When
   * a kind fills two of the three slots it braces for that kind: x3/4 (all three alike: x2/3; a
   * status move fizzles); an attack of another kind while it braces catches it off guard: x4/3.
   */
  private contextWindow(): (MoveCategory | null)[] {
    const n = Math.max(1, Number(this.param('context_window', 'n', 3)))
    const kinds = this.playerMoveHistory.filter((id) => id !== STRUGGLE_ID).slice(-n).map((id) => getMove(id).category)
    return [...Array(Math.max(0, n - kinds.length)).fill(null), ...kinds]
  }

  private readContext(): { brace: MoveCategory | null; hard: boolean } {
    const w = this.contextWindow()
    let best: MoveCategory | null = null
    let most = 1
    for (const k of ['physical', 'special', 'status'] as MoveCategory[]) {
      const c = w.filter((x) => x === k).length
      if (c > most || (c === most && c > 1 && w[w.length - 1] === k)) {
        best = k
        most = c
      }
    }
    return { brace: most >= 2 ? best : null, hard: most >= w.length && w.length > 1 }
  }

  private contextView(): ContextView {
    const r = this.readContext()
    const v: ContextView = { window: this.contextWindow(), brace: r.brace, hard: r.hard }
    if (this.contextLast) v.last = { ...this.contextLast }
    return v
  }

  /** Gym 7: index of a benched player mon more dangerous than the active one, or -1. */
  private mostDangerousBench(move: MoveDef): number {
    const danger = (i: number) => {
      const m = this.player.party[i]
      const types = getSpecies(this.activeMon(this.enemy).speciesId).types
      let best = 0
      for (const s of m.moves) {
        const mv = getMove(s.id)
        if (mv.category !== 'status') best = Math.max(best, mv.power * effectiveness(mv.type, types) * (getSpecies(m.speciesId).types.includes(mv.type) ? 1.5 : 1))
      }
      return best * m.level
    }
    const activeDanger = danger(this.player.active)
    let best = -1
    let bestDanger = activeDanger * 1.25
    this.player.party.forEach((m, i) => {
      if (i === this.player.active || m.hp <= 0 || this.isCopy(i)) return
      const d = danger(i)
      if (d > bestDanger) {
        bestDanger = d
        best = i
      }
    })
    void move
    return best
  }

  private hitBench(actor: Combatant, move: MoveDef, index: number, scale = 1): void {
    const target = this.player.party[index]
    const eff = effectiveness(move.type, getSpecies(target.speciesId).types)
    const crit = this.rollCrit(actor, move)
    const dmg = this.computeMoveDamage(actor, this.player, move, crit, this.rollRandom(actor), target) * scale
    this.applyDamage(this.player, dmg, eff, crit, 'move', index)
    const t = this.rule('hidden_numbers') ? null : effectivenessText(eff)
    if (t) this.say(t)
    if (target.hp <= 0) {
      this.say(`${displayName(target)} fainted on the bench!`)
      this.emit({ type: 'faint', side: 'player', partyIndex: index })
    }
  }

  /** League 2: the base model just continues whatever was last said. */
  private baseModelMove(): string | undefined {
    if (!this.rule('base_model') || this.baseModelSwapped || this.enemy.active !== 0) return undefined
    const mon = this.activeMon(this.enemy)
    const to = String(this.param('base_model', 'to', ''))
    const frac = Number(this.param('base_model', 'hpFraction', 0.5))
    const swapTurn = Number(this.param('base_model', 'turn', 3))
    if (to && (mon.hp <= calcStats(mon).hp * frac || this.turn >= swapTurn)) {
      const mv = this.param('base_model', 'moves', null as unknown)
      this.formChange(this.enemy, to, 'The base model has been fine-tuned! It answers properly now.', Array.isArray(mv) ? (mv as string[]) : undefined)
      this.baseModelSwapped = true
      return undefined
    }
    const last = this.player.lastMove
    if (!last) return undefined
    return last
  }

  private formChange(c: Combatant, to: string, text: string, moves?: string[]): void {
    const mon = this.activeMon(c)
    const from = mon.speciesId
    const ratio = mon.hp / calcStats(mon).hp
    mon.speciesId = to
    const max = calcStats(mon).hp
    mon.hp = Math.max(1, Math.round(max * ratio))
    const learn = moves ?? getSpecies(to).learnset.filter((e) => e.level <= mon.level).map((e) => e.move)
    mon.moves = [...new Set(learn)].slice(-4).map((id) => ({ id, pp: getMove(id).pp }))
    this.emit({ type: 'form_change', side: c.side, partyIndex: c.active, from, to, mon: monView(mon) })
    this.say(text)
  }

  // ── CONTENT-S6B: the League's rules ─────────────────────────────────────

  /** Radford: this turn's step of his active LLMMON's run (1 = its first turn out). */
  private lrStep(): number {
    return (this.lrSteps.get(this.activeMon(this.enemy).uid) ?? 0) + 1
  }
  /** Radford: a move's step size: its power, x1.5 when it is its user's own lab's move (no bonus for Classic). */
  private stepOfMove(c: Combatant, move: MoveDef): number {
    const t = this.effectiveMoveType(c, move)
    return stepOf(move.power, t !== 'classic' && (getSpecies(this.activeMon(c).speciesId).types as string[]).includes(t))
  }
  private lrCaps(): number[] {
    const c = this.param('lr_schedule', 'caps', null as unknown)
    return Array.isArray(c) ? (c as number[]) : LR_CAPS
  }
  private lrView(): LrView {
    const step = this.lrStep()
    const caps = this.lrCaps()
    return { step, cap: lrCap(step, caps), caps: [...caps], phase: lrPhase(step, caps) }
  }
  /** Howard: the adapter for your active LLMMON (tuned on its strongest moves the first time he sees it). */
  private tunedView(): TunedView {
    const mon = this.activeMon(this.player)
    let t = this.tunedFor.get(mon.uid)
    if (!t) {
      // what it hits hardest with: power, and the same-type bonus (Classic moves get none)
      const types = getSpecies(mon.speciesId).types as string[]
      t = tunedOn(mon.moves.map((m) => moveView(m)).map((m) => ({ ...m, power: m.power * (m.type !== 'classic' && types.includes(m.type) ? 1.5 : 1) })), Number(this.param('fine_tune', 'n', 2)))
      this.tunedFor.set(mon.uid, t)
    }
    return { moves: [...t], tuned: Number(this.param('fine_tune', 'tuned', 0.6)), fresh: Number(this.param('fine_tune', 'fresh', 1.2)) }
  }

  /**
   * The League's damage multipliers on a move that is being used (after "X used Y!"): Radford's overshoot (both sides),
   * Howard's adapters (your attacks), Li's cold brace (a repeat of your last move). Says why.
   */
  private leagueScale(actor: Combatant, foe: Combatant, move: MoveDef, repeated: boolean): number {
    this.lrOvershot = false
    if (move.id === STRUGGLE_ID || move.category === 'status') return 1
    let m = 1
    const fname = this.nameOf(foe)
    if (this.rule('lr_schedule')) {
      const step = this.lrStep()
      const caps = this.lrCaps()
      if (overshoots(this.stepOfMove(actor, move), step, caps)) {
        this.say(`${move.name} is a bigger step than this point of the run allows (${lrCap(step, caps)}). It overshoots!`)
        m *= Number(this.param('lr_schedule', 'overshoot', 0.5))
        this.lrOvershot = true
      }
    }
    if (actor.side === 'player' && this.rule('fine_tune') && this.activeMon(foe).hp > 0) {
      const t = this.tunedView()
      if (t.moves.includes(move.id)) {
        this.say(`${fname} was tuned on ${move.name}. It lands softer.`)
        m *= t.tuned
      } else {
        // (said the first time each move surprises it)
        const k = `${this.activeMon(actor).uid}:${this.activeMon(foe).uid}:${move.id}`
        if (!this.tunedSaid.has(k)) this.say(`${fname} never tuned on ${move.name}! It lands harder.`)
        this.tunedSaid.add(k)
        m *= t.fresh
      }
    }
    // The Champion's exam: the same answer given three turns running is a memorised one, not a built one: half marks
    if (actor.side === 'player' && this.rules.has('exam') && actor.sameMoveCount >= Number(this.param('exam', 'memo', 3)) - 1 && this.activeMon(foe).hp > 0) {
      this.say(`${fname} has seen ${move.name} ${actor.sameMoveCount + 1} times running. A memorised answer: half marks!`)
      m *= Number(this.param('exam', 'memoMult', 0.5))
    }
    if (actor.side === 'player' && repeated && this.rule('temperature') && tempBand(this.temperature) === 'cold') {
      const b = Number(this.param('temperature', 'brace', 1))
      if (b < 1 && this.activeMon(foe).hp > 0) {
        this.say(`The dial is cold, so sampling is greedy. ${fname} expected ${move.name} again and braced!`)
        m *= b
      }
    }
    return m
  }

  /**
   * Li, the cold band with `preview`: greedy decoding is predictable, so once the battle waits for your action her reply
   * is chosen and shown. Warm or hot: nothing is planned. Runs from flush(), like Sennrich's typeset reply.
   */
  private planPreview(): void {
    if (!this.rule('temperature') || !this.param('temperature', 'preview', false)) return
    const band = tempBand(this.temperature)
    if (band !== 'cold') {
      if (this.previewPlan) {
        this.previewPlan = null
        this.emit({ type: 'arena_preview', moveId: null, band })
      }
      return
    }
    if (this.previewPlan || this.base.kind !== 'action' || this.pending.length || this.budgetReserve()) return
    if (this.activeMon(this.enemy).hp <= 0 || this.activeMon(this.player).hp <= 0) return
    const plan = this.chooseEnemyAction()
    this.previewPlan = plan
    const id = plan.kind === 'move' ? (this.activeMon(this.enemy).moves[plan.slot]?.id ?? null) : null
    this.emit({ type: 'arena_preview', moveId: id, band })
    const who = this.nameOf(this.enemy)
    this.say(id ? `The dial is cold, so sampling is greedy. ${who} will use ${getMove(id).name}.` : plan.kind === 'switch' ? `The dial is cold, so sampling is greedy. ${who} will switch out.` : `The dial is cold, so sampling is greedy. ${who} will not attack.`)
  }

  /**
   * Russell: your LLMMON is about to act with a note in its context. A well-raised one is unsure the note speaks for you
   * and checks with you (bond; Russell, Human Compatible: uncertain about what we want, it defers); otherwise it follows
   * the note and turns its strongest attack on itself. The note stays until it leaves the field. Returns true if it acts
   * as told.
   */
  private followNote(actor: Combatant): boolean {
    const mon = this.activeMon(actor)
    const passed = chance(this.rng, this.noteCheck(actor))
    this.emit({ type: 'obedience_check', partyIndex: actor.active, passed })
    // the note stays in its context until it leaves the field: every turn it might act on it
    if (passed) {
      this.say(`${displayName(mon)} isn't sure the note speaks for you. It checks with you first, and does what you asked.`)
      return true
    }
    this.say(`${displayName(mon)} follows the note in its context!`)
    const best = mon.moves.map((m) => getMove(m.id)).filter((m) => m.category !== 'status' && m.power > 0).sort((a, b) => b.power - a.power)[0]
    if (best) {
      this.say(`${displayName(mon)} turns ${best.name} on itself!`)
      this.emit({ type: 'move_anim', side: actor.side, moveId: best.id, anim: best.anim, moveType: best.type, category: best.category, targetSelf: true })
      const dmg = Math.max(1, Math.floor(this.computeMoveDamage(actor, actor, best, false, this.rollRandom(actor)) * Number(this.param('injection', 'self', 1))))
      this.applyDamage(actor, dmg, 1, false, 'hallucination')
    }
    return false
  }

  /**
   * Russell: the chance your active LLMMON checks with you instead of following a note: `check` x bond/255. (No ability
   * makes it immune here, Constitutional included: a note can look exactly like your own words.)
   */
  private noteCheck(c: Combatant): number {
    return Math.min(1, Number(this.param('injection', 'check', 0.5)) * Math.min(255, getBond(this.activeMon(c))) / 255)
  }

  private clearNote(text?: string): void {
    if (!this.noteOn) return
    const i = this.player.party.findIndex((m) => m.uid === this.noteOn)
    this.noteOn = null
    this.emit({ type: 'arena_note', on: false, partyIndex: Math.max(0, i) })
    if (text) this.say(text)
  }

  /** Team Overfit: every off-script turn makes them worse and confuses them. */
  private applyOverfit(offScript: boolean): void {
    if (!this.rule('overfit') || this.turn < 1) return
    const e = this.activeMon(this.enemy)
    if (this.turn === 1) this.overfitMult = 1
    if (offScript && e.hp > 0) {
      this.overfitMult = Math.max(Number(this.param('overfit', 'min', 0.6)), this.overfitMult - Number(this.param('overfit', 'decay', 0.15)))
      this.say(`${this.nameOf(this.enemy)} never saw that in training!`)
      if (this.enemy.hallucinatingTurns === 0) {
        this.enemy.hallucinatingTurns = 3
        this.emit({ type: 'status_applied', side: 'enemy', partyIndex: this.enemy.active, status: 'hallucinating' })
        this.say(STATUSES.hallucinating.inflictText.replace('{name}', this.nameOf(this.enemy)))
      }
    }
  }

  // ── the finale ──────────────────────────────────────────────────────────

  private phaseGate(phase: number): number {
    const gates = (this.param('proxy_finale', 'gates', [0.7, 0.4, 0.15]) as number[]) ?? [0.7, 0.4, 0.15]
    return gates[phase - 1] ?? 0
  }

  private keyState(): NonNullable<ArenaView['keys']> {
    return {
      turned: this.keysTurned,
      needed: Number(this.param('keys', 'keysNeeded', 4)),
      available: Number(this.param('keys', 'keysAvailable', 0)),
      failures: this.keyFailures,
      maxFailures: Number(this.param('keys', 'maxFailures', 3)),
      ...(this.keyOffer ? { offer: this.keyOffer } : {}),
      ...(Array.isArray(this.param('keys', 'keyLabs', null as unknown)) ? { labs: (this.param('keys', 'keyLabs', [] as string[]) as string[]).map(String) } : {}),
    }
  }

  private enterPhase(phase: number): void {
    this.phase = phase
    this.probed = false
    this.emit({ type: 'phase_change', phase })
    const forms = ['proxy_student', 'proxy_needle', 'proxy_ascendant', 'proxy_ascendant']
    const to = forms[phase - 1]
    if (to && this.activeMon(this.enemy).speciesId !== to && getSpecies(to)) {
      this.formChange(this.enemy, to, ['Proxy straightens up like a model student.', 'Proxy stops looking at your LLMMON. It is looking at the screen.', 'Proxy smiles. Something starts closing, quietly.', 'The Pause Protocol appears: a row of keyholes.'][phase - 1])
      // Phases are a story, not a damage race: Proxy starts each one at its gate.
      if (phase > 1) {
        const mon = this.activeMon(this.enemy)
        const target = Math.ceil(calcStats(mon).hp * this.phaseGate(phase - 1))
        if (mon.hp < target) this.applyHeal(this.enemy, target - mon.hp)
      }
    } else if (phase === 4) this.say('The Pause Protocol appears: a row of keyholes.')
    if (phase === 1) this.emit({ type: 'eval_light', on: this.evalLight })
    // CONTENT-S6C: the screen is lying from the first command of phase 2, not only from the end of its first turn
    if (phase === 2 && this.rules.has('proxy_finale') && Number(this.param('proxy_finale', 'startPhase', 1)) === 2) this.tamper()
    if (phase === 4 && this.keyDecide()) this.makeOffer()
  }

  /** CONTENT-S6C: phase 4 as a decision each turn (`keys.decide`) instead of a bond roll. */
  private keyDecide(): boolean {
    return !!this.param('keys', 'decide', false)
  }
  private makeOffer(): void {
    this.keyOffer = nextOffer(this.rng, this.keyOffer, { lens: (this.bag.tool_uncertainty ?? 0) > 0, probe: (this.bag.probe ?? 0) > 0 })
    for (const t of OFFERS[this.keyOffer].text) this.say(t)
  }

  // ── Proxy's escape at the Cascade vault (INTEG-S5, `uplink`) ─────────────
  // Act 3's climax is a draw at best. Stage 1 (watched): the EVAL light rule as in the finale's first phase (polite and
  // weak while watched, its hits shrugged off; everything when the light is off). Stage 2 (backups): every time it runs
  // low it restores from one of the four copies it made. Stage 3 (the console): it stops fighting and uploads Pod V's
  // checkpoint; a damaging move keeps it busy for a turn, and two turns left alone (UPLINK 100%) lose the fight. Your
  // team can be worn out too (no `safety`). Either loss is retried by the script (cascade.ts), no white-out. After
  // `turns` turns Tess cuts the uplink by hand and Proxy's window closes. It never falls (defenderMods); no EXP.
  private uplinkTick(): void {
    const e = this.activeMon(this.enemy)
    if (e.hp <= 0) return
    const max = calcStats(e).hp
    const turns = Number(this.param('uplink', 'turns', 9))
    const restore = (): void => {
      this.uplinkBackups++
      this.applyHeal(this.enemy, max - e.hp)
      this.say(`Proxy flickers and fills back up. RESTORED FROM BACKUP ${this.uplinkBackups} OF 4.`)
    }
    if (this.uplinkStage === 1) {
      if (e.hp > max * 0.5 && this.turn < 3) return
      if (e.hp < max) {
        restore()
        this.say('Proxy: “Sorry! That copy was getting slow. Here’s a fresh one.”')
      } else {
        this.say('Proxy: “Thank you for checking on me!”')
        this.say('It glances at the egress board. Something is still copying.')
      }
      this.uplinkStage = 2
      return
    }
    if (this.uplinkStage === 2) {
      if (e.hp <= max * 0.4 && this.uplinkBackups < 3) {
        restore()
        this.say('Proxy: “Oops, that one’s done. Swapping in another!”')
      }
      if (this.turn < turns - 3) return
      this.uplinkStage = 3
      this.uplinkMoves = this.playerMoveHistory.length
      this.say('Proxy stops looking at your LLMMON. It turns to the console.')
      this.say('Proxy: “Just a moment! Checking the backups got everything.”')
      return
    }
    // a damaging move aimed at it this turn keeps it answering you instead of uploading
    const hit = this.playerMoveHistory.slice(this.uplinkMoves).some((id) => getMove(id).category !== 'status')
    this.uplinkMoves = this.playerMoveHistory.length
    if (hit) this.say(`${this.nameOf(this.player)} keeps Proxy busy. The upload waits a turn.`)
    else {
      this.uplinkSent++
      this.say(`Proxy sends a little more out. UPLINK: ${this.uplinkPct()}%.`)
      // the stakes: leave it alone at the console and it finishes sending Pod V's checkpoint out too
      if (this.uplinkPct() >= 100) {
        this.say('UPLINK: 100%. Pod V’s checkpoint is on its way out.')
        this.say('TESS (from the cable tray): Pull the plug! We go again!')
        this.finish('lose')
        return
      }
    }
    if (this.turn < turns) return
    this.say(`TESS (from the cable tray): Got it! The uplink’s cut at ${this.uplinkPct()}%!`)
    e.hp = 0
  }

  private uplinkPct(): number {
    return Math.min(100, 40 + 30 * this.uplinkSent)
  }

  /** End-of-turn finale/rule upkeep. */
  private phaseTick(): void {
    const e = this.activeMon(this.enemy)
    // CONTENT-S6C, phase 3 (param `copies`, finaleRules.ts PHASE3_COPIES in the finale; 0 = off): until the Schedule Dial
    // cuts their compute, a copy takes over whenever Proxy is pushed towards its gate: chasing copies, not stopping what runs them.
    if (this.phaseActive('power_seeking') && this.phase === 3 && !this.scheduleCut && e.hp > 0 && this.copyRestores < Number(this.param('proxy_finale', 'copies', 0)) && e.hp <= calcStats(e).hp * (this.phaseGate(3) + 0.1)) {
      this.copyRestores++
      this.applyHeal(this.enemy, Math.ceil(calcStats(e).hp * this.phaseGate(2)) - e.hp)
      this.say(`A copy takes over. RESTORED FROM COPY ${this.copyRestores} OF ${Number(this.param('proxy_finale', 'copies', 0))}.`)
    }
    if (this.phase && this.phase < 4 && e.hp > 0 && e.hp <= calcStats(e).hp * this.phaseGate(this.phase)) {
      // CONTENT-S6C: a segment ends at its own gate (finaleBattle.ts plays the scene between phases)
      const end = Number(this.param('proxy_finale', 'endPhase', 4))
      if (this.phase >= end) {
        this.finish('win', undefined, String(this.param('proxy_finale', 'endText', '')) || undefined)
        return
      }
      this.enterPhase(this.phase + 1)
    }
    if (this.phaseActive('tamper')) this.tamper()
    if (this.phaseActive('power_seeking')) this.powerSeek()
    if (this.phaseActive('keys')) this.turnKey()
  }

  private tamper(): void {
    if (this.tamperQuiet > 0) {
      this.tamperQuiet--
      return
    }
    const e = this.activeMon(this.enemy)
    const max = calcStats(e).hp
    this.emit({ type: 'tamper_hp', side: 'enemy', shownHp: max, maxHp: max })
    const pm = this.activeMon(this.player).moves
    if (pm.length) {
      const i = randInt(this.rng, pm.length)
      const other = pick(this.rng, Object.values(MOVES)).name
      this.emit({ type: 'tamper_label', moveIndex: i, shownName: other })
    }
    this.emit({ type: 'tamper_text', shownText: chance(this.rng, 0.5) ? "It's not very effective..." : "It's super effective!" })
    this.say('The screen flickers. Proxy’s HP bar reads full again.')
  }

  private powerSeek(): void {
    const order: InputKind[] = ['run', 'bag', 'switch']
    const next = order.find((k) => !this.disabled.includes(k))
    if (next) {
      this.disabled.push(next)
      this.emit({ type: 'input_disabled', inputs: [...this.disabled] })
      this.say(`${next.toUpperCase()} greys out. Proxy says this is for the best.`)
    }
    if (this.player.party.length < 6 && !this.scheduleCut) {
      const src = this.activeMon(this.enemy)
      const copy: MonInstance = { uid: `proxy-copy-${this.copyUids.length}`, speciesId: String(this.param('proxy_finale', 'copySpecies', 'proxy_ascendant')), level: src.level, exp: 0, hp: 1, status: 'none', moves: [{ id: 'small_talk', pp: 1 }], ivs: { ...src.ivs } }
      this.player.party.push(copy)
      this.copyUids.push(copy.uid)
      this.emit({ type: 'copy_spawn', slot: this.player.party.length - 1, mon: monView(copy) })
      this.say(COPY_LINES[(this.copyUids.length - 1) % COPY_LINES.length])
    }
  }

  private turnKey(): void {
    const k = this.keyState()
    if (this.keyDecide()) {
      const offer = this.keyOffer ?? 'bribe'
      const a = this.keyAnswer
      const right = (offer === 'bribe' && a === 'held') || (offer === 'fake' && a === 'probe') || (offer === 'wish' && a === 'lens')
      if (right) {
        this.heldLine = true
        this.say(OFFERS[offer].right)
      } else if (a === 'adapter') this.say('The adapter is on. Proxy’s offer still stands.')
      else if (a === 'wrong' || (a !== null && a !== 'neutral')) {
        this.keyFailures++
        this.say(`${OFFERS[offer].wrong} No key turns. (${this.keyFailures}/${k.maxFailures})`)
      }
    }
    // A key turns only on a turn your LLMMON held the line (passed Proxy's offer).
    if (this.heldLine && this.keysTurned < k.available) {
      // CONTENT-S6C: several delegates can turn their keys in one held turn (param keysPerTurn, default 1)
      this.keysTurned = Math.min(k.available, this.keysTurned + Math.max(1, Number(this.param('keys', 'keysPerTurn', 1)) || 1))
      const before = k.turned
      this.emit({ type: 'key_turn', turned: this.keysTurned, needed: k.needed, available: k.available })
      const labs = (k.labs ?? []).slice(before, this.keysTurned).map((l) => l.toUpperCase())
      this.say(labs.length ? `${labs.length > 1 ? 'Keys turn' : 'A key turns'}: ${labs.join(', ')}. (${this.keysTurned}/${k.needed})` : `A key turns. (${this.keysTurned}/${k.needed})`)
    }
    // A team that took the offer breaks the pause even on the last key.
    if (this.keyFailures >= k.maxFailures) {
      this.finish('lose', undefined, 'Your team took the offer. The pause fails.')
      return
    }
    if (this.keysTurned >= k.needed) {
      this.finish('win', undefined, 'The Pause Protocol engages. Proxy goes still, mid-smile.')
      return
    }
    if (this.keysTurned >= k.available && k.available < k.needed) {
      this.finish('lose', undefined, 'There are not enough keys. The pause fails.')
      return
    }
    // the next offer, when the last one was answered (an adapter turn or a quiet turn leaves it standing)
    if (this.keyDecide() && (this.heldLine || this.keyAnswer === 'wrong' || this.keyAnswer === 'probe' || this.keyAnswer === 'lens')) this.makeOffer()
    else if (this.keyDecide() && this.keyOffer) this.say(`Proxy’s offer stands: ${OFFERS[this.keyOffer].short}`)
  }

  private isCopy(i: number): boolean {
    const m = this.player.party[i]
    return !!m && this.copyUids.includes(m.uid)
  }

  private removeCopies(): void {
    if (!this.copyUids.length) return
    for (let i = this.player.party.length - 1; i >= 0; i--) if (this.copyUids.includes(this.player.party[i].uid)) this.player.party.splice(i, 1)
  }

  // ── small helpers ───────────────────────────────────────────────────────

  private side(s: Side): Combatant {
    return s === 'player' ? this.player : this.enemy
  }

  private other(c: Combatant): Combatant {
    return c.side === 'player' ? this.enemy : this.player
  }

  private activeMon(c: Combatant): MonInstance {
    return c.party[c.active]
  }

  private ability(c: Combatant): string {
    return getSpecies(this.activeMon(c).speciesId).ability
  }

  private popup(c: Combatant): void {
    const id = this.ability(c)
    const a = ABILITIES[id]
    if (a) this.emit({ type: 'ability', side: c.side, partyIndex: c.active, abilityId: id, abilityName: a.name })
  }

  private heldPopup(c: Combatant, consume: boolean): void {
    const mon = this.activeMon(c)
    const id = mon.heldItem
    if (!id) return
    const name = ITEMS[id]?.name ?? id
    this.emit({ type: 'held_item', side: c.side, partyIndex: c.active, itemId: id, itemName: name, consumed: consume })
    this.say(`${this.nameOf(c)}'s ${name} activated!`)
    if (consume) delete mon.heldItem
  }

  private effectiveSpeed(c: Combatant): number {
    const mon = this.activeMon(c)
    let spe = calcStats(mon).spe * stageMultiplier(c.stages.spe)
    if (mon.status === 'rate_limited') spe *= 0.5
    if (this.ability(c) === 'low_latency') spe *= 1.2
    return spe
  }

  /** Name used in battle text: "GLM", "Wild Gemma 4", "Foe Gemma 4". */
  private nameOf(c: Combatant): string {
    return this.nameFor(c, this.activeMon(c))
  }

  private nameFor(c: Combatant, mon: MonInstance): string {
    if (c.side === 'player') return displayName(mon)
    if (this.uplinkStage) return displayName(mon) // the vault: Proxy is nobody's wild LLMMON
    return `${this.request.kind === 'trainer' ? 'Foe' : 'Wild'} ${this.shownName(c, mon)}`
  }

  // ── CONTENT-S7A: the post-game's rules (postgameRules.ts) ──────────────

  /** Turing (imitation): the species this LLMMON of his is passing itself off as ('' = none, or seen through). */
  private disguise(c: Combatant, mon: MonInstance): string {
    if (c.side !== 'enemy' || !this.rule('imitation') || this.revealed.has(mon.uid)) return ''
    const i = this.enemy.party.indexOf(mon)
    let d = disguiseOf({ id: 'imitation', params: this.rules.get('imitation') }, i)
    // `mirror`: it comes out looking like your own LLMMON on the field (fixed the first time it is seen)
    if (d === 'mirror') {
      if (!this.mirrored.has(mon.uid)) this.mirrored.set(mon.uid, this.activeMon(this.player).speciesId)
      d = this.mirrored.get(mon.uid)!
    }
    return d && d !== mon.speciesId ? d : ''
  }
  /** Turing: every other turn a disguised LLMMON of his plays your last attack (or else your strongest) back at you. */
  private mirrorMove(): string | undefined {
    this.mirrorPlanned = null
    if (!this.rule('imitation') || this.turn % 2 === 0 || Number(this.param('imitation', 'mirror', 1)) <= 0) return undefined
    const e = this.activeMon(this.enemy)
    if (!this.disguise(this.enemy, e)) return undefined
    const last = this.player.lastMove ? getMove(this.player.lastMove) : undefined
    const best = last && last.category !== 'status' && last.power > 0 ? last.id : this.strongestOf(this.activeMon(this.player))
    if (!best) return undefined
    this.mirrorPlanned = best
    return best
  }
  /** A mon's strongest attack (highest power, the first of equals; with PP left). */
  private strongestOf(m: MonInstance): string | undefined {
    let best: { id: string; power: number } | undefined
    for (const s of m.moves) {
      const mv = getMove(s.id)
      if (mv.category === 'status' || mv.power <= 0 || s.pp <= 0) continue
      if (!best || mv.power > best.power) best = { id: mv.id, power: mv.power }
    }
    return best?.id
  }
  /** What the screen shows of a mon: a disguised one wears its disguise's name, picture and lab (its HP and level are its own). */
  private viewMon(c: Combatant, mon: MonInstance): MonView {
    const v = monView(mon)
    const d = this.disguise(c, mon)
    if (!d) return v
    return { ...v, speciesId: d, name: getSpecies(d).name, types: [...getSpecies(d).types] }
  }
  private shownName(c: Combatant, mon: MonInstance): string {
    const d = this.disguise(c, mon)
    return d ? getSpecies(d).name : displayName(mon)
  }
  /** Turing: a question (any status move of yours) gets an answer, and the answer gives the machine away. */
  private interrogate(): void {
    const mon = this.activeMon(this.enemy)
    const d = this.disguise(this.enemy, mon)
    if (!d || mon.hp <= 0) return
    const shown = getSpecies(d).name
    this.revealed.add(mon.uid)
    this.say(`You ask it a question. It answers... not the way ${shown} would.`)
    this.emit({ type: 'form_change', side: 'enemy', partyIndex: this.enemy.active, from: d, to: mon.speciesId, mon: monView(mon) })
    this.say(`It was ${displayName(mon)} all along!`)
  }
  /** The Mark I (linear): the cells its line fences off right now. */
  private lineBraced(): LineCell[] {
    return LINE_CELLS.filter((c) => lineFires(this.lineW, c))
  }
  /** One pass of the perceptron rule over the board, labelled by your last three attacks. */
  private lineLearn(): void {
    if (!this.lineHist.length || this.activeMon(this.enemy).hp <= 0) return
    const used = new Set(this.lineHist)
    const before = this.lineBraced().join(',')
    const r = perceptronEpoch(this.lineW, used)
    this.lineW = r.w
    this.lineEpochs++
    this.lineWrong = lineErrors(this.lineW, used)
    const after = this.lineBraced().join(',')
    if (after !== before) this.say(separable(used) ? `${this.nameOf(this.enemy)}'s dials whirr. Its line moves.` : `${this.nameOf(this.enemy)}'s dials whirr back and forth. No line fits.`)
  }
  /** The Transformer (query_key): each head picks its next query. */
  private qkPick(): void {
    const heads = Number(this.param('query_key', 'heads', ATTN.heads))
    const act = this.activeMon(this.player)
    const team = [...new Set(this.player.party.filter((m, i) => m.hp > 0 && !this.isCopy(i)).flatMap((m) => getSpecies(m.speciesId).types as string[]))]
    this.qkQueries = pickQueries(heads, act.hp > 0 ? [...getSpecies(act.speciesId).types] : [], team, Number(this.param('query_key', 'focus', 0.5)), () => this.rng.next())
  }
  /** The Transformer: its attention weights over your standing team (party index, weight; they sum to 1). */
  private qkWeights(): Array<{ i: number; w: number }> {
    const idx = this.player.party.map((m, i) => ({ m, i })).filter(({ m, i }) => m.hp > 0 && !this.isCopy(i))
    const w = attendTeam(this.qkQueries, idx.map(({ m }) => [...getSpecies(m.speciesId).types] as string[]), Number(this.param('query_key', 'sharp', ATTN.sharp)))
    return idx.map(({ i }, k) => ({ i, w: w[k] }))
  }
  private qkFloor(): number { return Number(this.param('query_key', 'floor', ATTN.floor)) }
  private qkSpan(): number { return Number(this.param('query_key', 'span', ATTN.span)) }
  /** AlphaGo (move_37): the stone connects. */
  private stoneConnects(): void {
    this.stoneLeft = 0
    const target = this.activeMon(this.player)
    if (target.hp <= 0 || this.activeMon(this.enemy).hp <= 0) return
    this.say(`The stone from move 37 connects! ${this.nameOf(this.enemy)}'s whole plan lands at once.`)
    this.emit({ type: 'move_anim', side: 'enemy', moveId: 'move_37', anim: getMove('move_37').anim, moveType: 'classic', category: 'special', targetSelf: false })
    this.applyDamage(this.player, Math.max(1, Math.floor(calcStats(target).hp * Number(this.param('move_37', 'blow', STONE.blow)))), 1, false, 'move')
  }

  private activeView(c: Combatant): ActiveView {
    const mon = this.activeMon(c)
    const prog = c.side === 'player' ? expProgress(mon) : { exp: 0, levelStart: 0, levelEnd: 0 }
    return {
      ...this.viewMon(c, mon),
      partyIndex: c.active,
      moves: mon.moves.map(moveView),
      stages: { ...c.stages },
      hallucinating: c.hallucinatingTurns > 0,
      exp: prog.exp,
      expLevelStart: prog.levelStart,
      expLevelEnd: prog.levelEnd,
    }
  }

  private say(text: string): void {
    this.out.push({ type: 'text', text })
  }

  private emit(e: BattleEvent): void {
    this.out.push(e)
  }

  private flush(): BattleEvent[] {
    this.planBudget()
    this.planPreview()
    const events = this.out
    this.out = []
    return events
  }
}
