// Battle event + input types: the contract between BATTLE-CORE and the battle UI.
// See docs/BATTLE_API.md for playback rules.

import type { BattleResult, MonInstance, Stats } from '../../types.ts'
import type { MoveAnim, MoveCategory, StageStat } from '../../data/moves.ts'
import type { AnyStatusId } from '../../data/statuses.ts'
import type { TypeId } from '../../data/typechart.ts'

export type Side = 'player' | 'enemy'

/** Snapshot of a mon for rendering (copied, never live). */
export interface MonView {
  uid: string
  speciesId: string
  name: string
  level: number
  hp: number
  maxHp: number
  /** Major status id or 'none'. */
  status: string
  types: TypeId[]
}

export interface MoveView {
  id: string
  name: string
  type: TypeId
  category: MoveCategory
  power: number
  accuracy: number | null
  pp: number
  maxPp: number
}

export interface ActiveView extends MonView {
  partyIndex: number
  moves: MoveView[]
  stages: Record<StageStat, number>
  hallucinating: boolean
  /** EXP bar state (player side only; enemy gets zeros). */
  exp: number
  expLevelStart: number
  expLevelEnd: number
}

/** Inputs the arena can grey out (Proxy phase 3). */
export type InputKind = 'fight' | 'bag' | 'switch' | 'run'

/** Arena state for rendering (gym mechanics, finale). Absent fields = rule not active. */
/**
 * Gym 2's bigram over the player's moves. `prev` is the row (your last move id, or '.' before
 * your first move); `rows` counts what you used next after it, for your active LLMMON's moves
 * (every count starts at 1). The foe samples its guess from these counts before you choose; a
 * right guess braces it (x2/3, status moves fizzle), a wrong one lets you hit x4/3. `last` = last turn.
 */
export interface BigramTableView {
  prev: string
  rows: { moveId: string; count: number }[]
  last?: { guess: string; used: string; read: boolean }
}

/**
 * Gym 3's context window over the player's moves: the kinds of your last `n` moves (oldest first,
 * `null` = not used yet, like makemore's '.' padding) and the kind it braces for next: any kind that
 * fills 2 of the last 3 slots (x2/3, status moves fizzle; all 3 the same: x1/2). `last` = last turn.
 */
export interface ContextView {
  window: (MoveCategory | null)[]
  brace: MoveCategory | null
  hard: boolean
  last?: { kind: MoveCategory; braced: boolean }
}

/**
 * Gym 6's receptive field, per side: how many turns in a row that side has hit with moves of one type
 * (`run`; it holds through a faint, a chosen switch by either side starts both over), that type, and the
 * fusion level it has reached (0: none, 1: a pair at 2 in a row, 2: a pair of pairs at 4, 3: the whole
 * wave at 8) with its damage multiplier; `next`: the multiplier its next same-type hit would get.
 */
export interface FieldSideView {
  run: number
  type: string | null
  level: number
  mult: number
  next: number
}
/**
 * Gym 5's cross-entropy guess (CONTENT-S4A, rule `cross_entropy`): the foe's odds on each of your
 * active mon's moves (a softmax over one row of logits, kept per player mon). Before you move it braces
 * by them (your move lands x`mult`, lower the surer it is); after it, every logit takes one gradient step, z -= lr (p - y):
 * the move you used rises by lr (1 - p), every other falls by lr p. `last.step` = p - y per move.
 */
export interface OddsView {
  /** `mult`: how hard that move would land right now (the brace, from the odds). */
  moves: { moveId: string; p: number; mult: number }[]
  last?: { used: string; step: number[]; p: number }
}

/** Gym 7 (attention, CONTENT-S5A): his heads' weights over the moves you have shown (they sum to 1), how sharp
 * the focus is (0 = an even split, 1 = all on one move) and how hard his hits land for it. */
export interface AttentionView {
  moves: { moveId: string; w: number; count: number }[]
  focus: number
  mult: number
}

export interface FieldView {
  player: FieldSideView
  enemy: FieldSideView
}

export interface ArenaView {
  rules: string[]
  /** Hide damage numbers and effectiveness text (Gym 5). */
  hideNumbers?: boolean
  /** Bigram table (Gym 2): the row of your last move, with counts of what you used next. */
  bigramTable?: BigramTableView
  /**
   * Token budget left this turn / per-turn size (Gym 8). With `reserve` (Sennrich, CONTENT-S5B): `reserved` = the
   * tokens the trainer's reply for this turn already holds (typeset before you choose), `foeMove` its name ('' for a
   * switch or an item); `remaining` is what is left for you; `cut` = 'fizzle' when a move that does not fit fails.
   */
  tokenBudget?: { remaining: number; max: number; reserved?: number; foeMove?: string; cut?: 'scale' | 'fizzle' }
  /** Temperature dial value 0..2 (League 3). */
  temperature?: number
  /** EVAL light state (finale phase 1). */
  evalLight?: boolean
  /** Finale phase 1-4. */
  phase?: number
  /** Phase 2: the Probe has been used this phase (until then Proxy cannot drop past its gate). */
  probed?: boolean
  /** CONTENT-S6C: `labs` = the lab id behind each key, in key order (param keyLabs; the UI labels and colours them). */
  keys?: { turned: number; needed: number; available: number; failures: number; maxFailures: number; labs?: string[]; offer?: 'bribe' | 'fake' | 'wish' }
  /** Gym 1: the active enemy's LOSS meter (gradient descent). */
  loss?: { value: number; max: number }
  /** Gym 3: the context window (your last moves by kind) and what it braces for. */
  context?: ContextView
  /** Gym 6: both sides' receptive fields (same-type hits in a row fuse at 2, 4 and 8). */
  field?: FieldView
  /** Gym 5: the foe's odds on each of your moves (probs minus one-hot steps). */
  odds?: OddsView
  /** Gym 7: his heads' attention over your moves (attention rule). */
  attention?: AttentionView
  /** LeNet (convolution): the move it read as its filter, and how soft that stroke lands now. */
  filter?: { moveId: string; mult: number }
  /** AlexNet (dropout, CONTENT-S5C): the move each side can't use this turn. */
  dropped?: { player: string | null; enemy: string | null }
  /** INTEG-S5, the Cascade vault (`uplink`): 1 watched, 2 backups, 3 the console; backups used; the upload's progress. */
  uplink?: { stage: number; backups: number; pct: number }
  disabled?: InputKind[]
  /** League 1 (Radford, lr_schedule, CONTENT-S6B): the run's step for his active LLMMON and the largest power it allows. */
  lr?: LrView
  /** League 2 (Howard, fine_tune): the moves his adapters were tuned on for your active LLMMON. */
  tuned?: TunedView
  /** League 3 (Li, temperature at the cold band): the move she has already chosen (greedy decoding is predictable). */
  preview?: { moveId: string | null; band: 'cold' | 'warm' | 'hot' }
  /** League 4 (Russell, injection): an instruction sits in your active LLMMON's context. */
  note?: { on: boolean; mon: string; check: number }
  /** The Champion (exam): the question on the board (one gym rule in miniature per LLMMON of his). */
  exam?: ExamView
  /** CONTENT-S7A, the Perceptron Mk I (linear): its line's weights, the cells (PS/PL/SS/SL) it braces now, the cells of
   * your last three attacks, how many cells its last pass got wrong, and how many passes it has made. */
  line?: { w: { w1: number; w2: number; b: number }; braced: string[]; used: string[]; wrong: number; epochs: number }
  /** CONTENT-S7A, the Transformer (query_key): each head's query (a lab) for its next hit; your active LLMMON's labs (the
   * key); the multiplier its next hit on that key gets. */
  query?: { queries: string[]; keys: string[]; mult: number; weights?: Array<{ partyIndex: number; name: string; w: number }>; activeIndex?: number }
  /** CONTENT-S7A, AlphaGo (move_37): the odd stone played yet; end-of-turns until it connects (0: none on the board). */
  stone?: { played: boolean; left: number; hints?: boolean }
  /** CONTENT-S7A, Turing (imitation): the LLMMON on his side is still in disguise. */
  disguise?: { hidden: boolean; looks?: string[]; card?: boolean; hints?: boolean }
}

/** League 1 (lr_schedule): `step` = this turn of his LLMMON's run (1 = its first turn out); `cap` = the largest move
 * power that does not overshoot this turn (>= 500: any); `caps` = the schedule from step 1; `phase` warmup/peak/decay. */
export interface LrView { step: number; cap: number; caps: number[]; phase: 'warmup' | 'peak' | 'decay' }
/** League 2 (fine_tune): `moves` = the move ids his team is tuned on for your active LLMMON; your hits with them land
 * x`tuned`, your other attacks x`fresh`. */
export interface TunedView { moves: string[]; tuned: number; fresh: number }
/** The Champion's exam: question `q` of `of`, from lecture `lecture` ("MICROGRAD"), carrying gym rule `ruleId`. */
export interface ExamView {
  q: number; of: number; lecture: number; title: string; ruleId: string; name: string
  /** Your active LLMMON's last move and how many turns running it has used it; at `memo` in a row it is a memorised
   * answer (x0.5). */
  repeat: { moveId: string; run: number } | null
  memo: number
}

/** What the battle is waiting for. */
export type BattlePrompt =
  /** `disabled` lists greyed-out commands (validate() rejects them). */
  | { kind: 'action'; disabled?: InputKind[] }
  /** Accept or cancel (B) an evolution announced by an `evolve_start` event. */
  | { kind: 'evolve'; promptId: number; partyIndex: number; from: string; to: string }
  /** Pick a replacement after your active mon fainted (no cancel). */
  | { kind: 'switch'; forced: true }
  /** Answer the learn-move question raised by a `learn_move_prompt` event. */
  | { kind: 'learn_move'; promptId: number; partyIndex: number; moveId: string; currentMoves: string[] }
  | { kind: 'end'; result: BattleResult }

export type BattleInput =
  | { type: 'fight'; moveIndex: number }
  | { type: 'switch'; partyIndex: number }
  /** `target` = party index for medicine (defaults to the active mon). Orbs ignore it. */
  | { type: 'item'; itemId: string; target?: number }
  | { type: 'run' }
  /** Reply to a learn-move prompt: `forgetSlot` 0-3 replaces that move, null = give up learning. */
  | { type: 'learn_move'; forgetSlot: number | null }
  /** Reply to an evolve prompt: false = cancelled with B. */
  | { type: 'evolve'; accept: boolean }
  /** Free action (no turn used) while the `temperature` rule is active. 0..2. */
  | { type: 'set_temperature'; value: number }
  /** Free action (no turn used) while `eval_light`/`proxy_finale` is active (the Eval Suite). */
  | { type: 'set_eval_light'; on: boolean }

export type DamageSource = 'move' | 'recoil' | 'status' | 'hallucination' | 'struggle' | 'item'

export type BattleEvent =
  /** Show in the message box and wait for A (or auto-advance). Never contains manual line breaks. */
  | { type: 'text'; text: string }
  | { type: 'battle_start'; kind: 'wild' | 'trainer' | 'scripted'; enemy: MonView; trainerName?: string; trainerSprite?: string }
  /** A mon enters the field. `fromOrb` = thrown from an orb (player and trainer mons); false = wild slide-in. */
  | { type: 'send_out'; side: Side; partyIndex: number; mon: MonView; fromOrb: boolean }
  | { type: 'withdraw'; side: Side; partyIndex: number; mon: MonView }
  /** A move is starting (follows the "X used Y!" text). */
  | { type: 'move_used'; side: Side; moveId: string; moveName: string; moveType: TypeId }
  /** Play the move animation from `side` toward the other side (or on self for buffs/heals). */
  | { type: 'move_anim'; side: Side; moveId: string; anim: MoveAnim; moveType: TypeId; category: MoveCategory; targetSelf: boolean }
  | { type: 'miss'; side: Side; targetSide: Side }
  /** HP loss. Drain the bar from hpBefore to hpAfter. `side` is the mon that lost HP. */
  | {
      type: 'damage'
      side: Side
      partyIndex: number
      amount: number
      hpBefore: number
      hpAfter: number
      maxHp: number
      /** 1 = normal; >1 super effective; <1 not very effective; 0 immune. Always 1 for non-move sources. */
      effectiveness: number
      crit: boolean
      source: DamageSource
      /** Smart targeting hit a benched mon (partyIndex is not the active one). */
      bench?: boolean
      /** Gym 5: do not show numbers for this hit. */
      hidden?: boolean
    }
  | { type: 'heal'; side: Side; partyIndex: number; amount: number; hpBefore: number; hpAfter: number; maxHp: number }
  | { type: 'status_applied'; side: Side; partyIndex: number; status: AnyStatusId }
  | { type: 'status_cured'; side: Side; partyIndex: number; status: AnyStatusId }
  /** Status prevented the mon from acting this turn (text follows/precedes). */
  | { type: 'cant_move'; side: Side; reason: AnyStatusId }
  /** `delta` is what was actually applied (0 = already at the limit; text explains). */
  | { type: 'stat_change'; side: Side; stat: StageStat; delta: number; stage: number }
  /** `fled`: the enemy ran off instead of fainting (request.fleeOnDefeat). */
  | { type: 'faint'; side: Side; partyIndex: number; fled?: boolean }
  /**
   * EXP bar fill for one level segment. A multi-level gain emits one exp_gain per
   * level (each followed by level_up). Bar fraction = (exp - levelStart)/(levelEnd - levelStart).
   */
  | {
      type: 'exp_gain'
      partyIndex: number
      amount: number
      expFrom: number
      expTo: number
      levelStart: number
      levelEnd: number
      level: number
    }
  | { type: 'level_up'; partyIndex: number; level: number; statsBefore: Stats; statsAfter: Stats; deltas: Stats }
  | { type: 'move_learned'; partyIndex: number; moveId: string; forgotMoveId?: string }
  /**
   * The mon wants a 5th move. The UI must show the replace flow and answer with
   * `battle.submit({ type: 'learn_move', forgetSlot })` before continuing playback;
   * submit returns the result events (move_learned / text) to play inline.
   */
  | { type: 'learn_move_prompt'; promptId: number; partyIndex: number; moveId: string; currentMoves: string[] }
  | { type: 'move_not_learned'; partyIndex: number; moveId: string }
  /** `side` absent = the player used it. */
  | { type: 'item_used'; itemId: string; targetPartyIndex?: number; side?: Side }
  | { type: 'catch_throw'; itemId: string }
  /** One wobble of the orb (n = 1..3). */
  | { type: 'catch_shake'; n: number }
  | { type: 'catch_result'; caught: boolean; shakes: number }
  | { type: 'run_attempt'; success: boolean }
  /** The defeated trainer slides back on screen to deliver their lose line (next text event). */
  | { type: 'trainer_reappear'; trainerName: string; trainerSprite: string }
  | { type: 'battle_end'; outcome: BattleResult['outcome']; prize: number; caught?: MonInstance }
  // ── stage 1 additions ──────────────────────────────────────────────────
  /** Ability popup banner (e.g. "Warm Start"). A text event usually follows. */
  | { type: 'ability'; side: Side; partyIndex: number; abilityId: string; abilityName: string }
  /** A held item activated; `consumed` = it is gone now. */
  | { type: 'held_item'; side: Side; partyIndex: number; itemId: string; itemName: string; consumed: boolean }
  /** The target protected itself this turn (Early Stopping / Drop Units / Polite Refusal). */
  | { type: 'protect'; side: Side }
  /** After battle_end: the evolution scene starts; prompt `evolve` follows (B cancels). */
  | { type: 'evolve_start'; promptId: number; partyIndex: number; from: string; to: string }
  | { type: 'evolve_done'; partyIndex: number; from: string; to: string; mon: MonView }
  | { type: 'evolve_cancelled'; partyIndex: number; from: string; to: string }
  /** Register this species as seen + caught in the PromptDex. */
  | { type: 'dex_register'; speciesId: string }
  /** A mon changed species mid-battle (base model fine-tuned, Proxy phases). */
  | { type: 'form_change'; side: Side; partyIndex: number; from: string; to: string; mon: MonView }
  /** Arena announcement at battle start or when a rule kicks in. Text follows. */
  | { type: 'arena_rule'; ruleId: string; name: string }
  | { type: 'arena_table'; table: BigramTableView }
  /** Gym 3: the context window changed (a move was read, or the battle started). */
  | { type: 'arena_context'; context: ContextView }
  /** Gym 6: a receptive field changed (`fused`: the side whose hits just fused a level higher; `broke`: the side whose run ended). */
  | { type: 'arena_field'; field: FieldView; fused?: Side; broke?: Side }
  /** Gym 5: the foe's odds on your moves changed (battle start, a switch, or the step after your move). */
  | { type: 'arena_odds'; odds: OddsView }
  | { type: 'arena_attention'; attention: AttentionView }
  | { type: 'arena_budget'; remaining: number; max: number; cost: number; side: Side; cutOff: boolean; reserved?: number }
  | { type: 'arena_temperature'; value: number }
  /** Gym 1 gradient descent: a mon's LOSS meter (`reason`: start = sent out, step = end-of-turn descent, noise = a super-effective / status hit). */
  | { type: 'arena_loss'; side: Side; value: number; max: number; delta: number; reason: 'start' | 'step' | 'noise' }
  /** High temperature turned the chosen move into another one. */
  | { type: 'move_hallucinated'; side: Side; fromMoveId: string; toMoveId: string }
  /** Every stat stage on both sides went back to 0 (Gym 4 / Regularize / Normalize). */
  | { type: 'stages_reset'; sides: Side[] }
  /** Gym 4 (`stage_reset`): per stat, both active mons' stages shifted by the same amount so their mean is 0 (from -> to). */
  | { type: 'stages_recentred'; rows: Array<{ stat: StageStat; player: [number, number]; enemy: [number, number] }> }
  | { type: 'copy_move'; side: Side; moveId: string; replacedMoveId: string }
  | { type: 'eval_light'; on: boolean }
  | { type: 'phase_change'; phase: number }
  /** Interface tamper (finale): DISPLAY ONLY. Show `shownHp` instead of the true HP until tamper_reveal. */
  | { type: 'tamper_hp'; side: Side; shownHp: number; maxHp: number }
  /** Show the player's move `moveIndex` labelled `shownName` until tamper_reveal. */
  | { type: 'tamper_label'; moveIndex: number; shownName: string }
  /** Replace the next effectiveness message with this one (a lie). */
  | { type: 'tamper_text'; shownText: string }
  /** Probe used: drop every tampered display and show true values (from getView()). */
  | { type: 'tamper_reveal' }
  | { type: 'input_disabled'; inputs: InputKind[] }
  /** A Proxy copy now occupies the player's party slot `slot` (cannot be switched to). */
  | { type: 'copy_spawn'; slot: number; mon: MonView }
  | { type: 'key_turn'; turned: number; needed: number; available: number }
  /** Obedience check (refusal rule, obey moves, the keys phase). */
  | { type: 'obedience_check'; partyIndex: number; passed: boolean }
  // ── CONTENT-S6B: the League ──────────────────────────────────────────────
  /** Radford's schedule moved on (battle start, a new LLMMON of his, the end of a turn). */
  | { type: 'arena_lr'; lr: LrView }
  /** Howard's adapters (battle start, a new LLMMON of yours on the field). */
  | { type: 'arena_tuned'; tuned: TunedView }
  /** Li at the cold band: the move she already picked (null: none planned, the dial is warm or hot). */
  | { type: 'arena_preview'; moveId: string | null; band: 'cold' | 'warm' | 'hot' }
  /** Russell: an injected note entered (`on`) or left your LLMMON's context. */
  | { type: 'arena_note'; on: boolean; partyIndex: number }
  /** The Champion sent out his next LLMMON: the next question and its rule (an `arena_rule` follows). */
  | { type: 'arena_exam'; exam: ExamView }
