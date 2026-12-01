// Shared runtime contracts. See docs/VERTICAL_SLICE_PLAN.md §4.6.
// Workstreams may ADD fields/types here; do not rename or remove existing ones.

export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'
export type Stats = Record<StatKey, number>
export type StatusId = 'none' | string

export interface MoveSlot {
  id: string
  pp: number
}

/** One owned or wild creature. Derived stats come from battle/core `calcStats`. */
export interface MonInstance {
  uid: string
  speciesId: string
  nickname?: string
  level: number
  /** Total experience points. */
  exp: number
  /** Current HP. Max HP is derived from species + level + ivs. */
  hp: number
  status: StatusId
  moves: MoveSlot[]
  /** 0-15 per stat, rolled at creation. */
  ivs: Stats
  /** (BATTLE-CORE) Held item id (data/items.ts pocket 'held'). Consumables are cleared when used. */
  heldItem?: string
  /**
   * (BATTLE-CORE) Trust between trainer and mon, 0-255. Grows with battles won, level-ups and
   * Model Center heals (see docs/BATTLE_API.md "Bond"); drives obedience checks in the finale.
   * Absent on old saves: migrateSave fills it in.
   */
  bond?: number
  /** CONTENT-S7A: where a wild catch was caught (map id and zone name); absent for gifts, starters and old saves. */
  metMap?: string
  metZone?: string
}

export interface TrainerInfo {
  id: string
  name: string
  /** Texture key of the 64x64 front sprite shown in battle. */
  sprite: string
  loseText: string
  prize: number
}

export interface BattleRequest {
  kind: 'wild' | 'trainer' | 'scripted'
  enemyParty: MonInstance[]
  trainer?: TrainerInfo
  canRun: boolean
  canCatch: boolean
  /** Battle background id, e.g. 'grass'. */
  background: string
  music?: string
  /** If true the player cannot black out: their mon survives at 1 HP. */
  safety?: boolean
  /** (ENGINE) On a loss the calling script handles the white-out itself (says its line first). The battle can be lost. */
  scriptWhiteOut?: boolean
  /** (BATTLE-CORE) Optional override for the opening line, e.g. "The wild HalluciHound is glitching out!". */
  introText?: string
  /**
   * (BATTLE-UI) The enemy runs off instead of fainting when defeated (tutorial hound).
   * The faint event carries `fled: true` and `defeatText` replaces "X fainted!".
   */
  fleeOnDefeat?: boolean
  defeatText?: string
  /** (CONTENT/BATTLE-CORE) Trainer AI: chance (0..1) to pick a random usable move instead of the best one. Default 0.1. */
  aiRandomness?: number
  /** (BATTLE-CORE) Enemy AI tier. Default: 'wild' for wild/scripted, 'basic' for trainers. */
  aiTier?: 'wild' | 'basic' | 'smart' | 'leader' | 'champion'
  /** (BATTLE-CORE) Items the enemy trainer may use (leader/champion tiers), itemId -> count. */
  trainerItems?: Record<string, number>
  /** (BATTLE-CORE) Arena rules: gym/League/finale mechanics as data. See battle/core/arena.ts. */
  arena?: { id: string; params?: Record<string, unknown> }[]
  /**
   * (BATTLE-UI) Music to switch to when the trainer sends out their last LLMMON (leaders,
   * League, Champion: 'leader_last'). From TrainerDef.lastMonMusic / trainerDefaults.
   */
  lastMonMusic?: string
}

export interface BattleResult {
  outcome: 'win' | 'lose' | 'run' | 'caught'
  caught?: MonInstance
  /** (BATTLE-CORE) Prize tokens for a trainer win. The caller adds it to state.money. */
  prize?: number
  /** (BATTLE-CORE) Evolutions accepted after the battle (party indexes, species ids). */
  evolved?: { partyIndex: number; from: string; to: string }[]
  /** (BATTLE-CORE) Species ids to mark as seen+caught in the PromptDex (new evolutions). */
  dexRegister?: string[]
  /** (BATTLE-CORE) Gym 2's bigram table: your moves, how many it guessed, how many repeated the one before. */
  bigram?: { moves: number; guessed: number; repeats: number }
  /** (BATTLE-CORE) Gym 3's context window: your moves it read, and how many it braced for. */
  context?: { moves: number; braced: number }
}

export interface SaveData {
  version: number
  playerName: string
  map: string
  x: number
  y: number
  facing: 'down' | 'up' | 'left' | 'right'
  party: MonInstance[]
  bag: Record<string, number>
  money: number
  flags: Record<string, boolean | number | string>
  seen: string[]
  caught: string[]
  healPoint: { map: string; spawn: string }
  playTimeMs: number
  /** ENGINE: overflow storage when the party is full (no PC UI in the slice). */
  box?: MonInstance[]
  /** ENGINE: per-map puzzle-kit state (block positions, switch states, graph inputs, ...). Optional; absent = fresh. */
  mapState?: Record<string, Record<string, unknown>>
}
