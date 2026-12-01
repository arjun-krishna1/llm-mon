// Bag items. Prices are in tokens (the slice currency).

export type ItemPocket = 'orbs' | 'medicine' | 'held' | 'evolution' | 'field' | 'key'

export type ItemEffect =
  | { kind: 'catch'; /** Catch-rate multiplier ("ball bonus"). */ multiplier: number }
  | { kind: 'heal'; amount: number; /** Optional: heal this fraction of max HP instead (berries). */ fraction?: number }
  | { kind: 'cure' } // cures every status, including hallucinating
  | { kind: 'pp' } // INTEG-S5: restores every move's PP (outside battle)
  | { kind: 'repel'; steps: number }
  | { kind: 'key' }
  /** Held in battle (MonInstance.heldItem). Mechanic per item id in battle/core/battle.ts. */
  | { kind: 'held'; consumable: boolean }
  /** Use on a mon to trigger an item evolution (species roster `evolvesTo[].item`). */
  | { kind: 'evolution' }

export interface ItemDef {
  id: string
  name: string
  pocket: ItemPocket
  /** Buy price at the Token Mart. 0 = not sold. Sell price is half. */
  price: number
  description: string
  effect: ItemEffect
  usableInBattle: boolean
  /** Usable on a party mon from the bag menu. */
  usableOnMon: boolean
  /**
   * Out-of-battle effect when it differs from `effect` (held berries eaten from the bag:
   * heal / cure). `applyItemOutsideBattle` uses this first; needs `usableOnMon`.
   */
  fieldEffect?: ItemEffect
}

const ITEM_LIST: ItemDef[] = [
  { id: 'prompt_orb', name: 'Prompt Orb', pocket: 'orbs', price: 200, description: 'A calibrated capture prompt. Works best on weakened LLMMON.', effect: { kind: 'catch', multiplier: 1 }, usableInBattle: true, usableOnMon: false },
  { id: 'great_orb', name: 'Great Orb', pocket: 'orbs', price: 600, description: 'A longer, better-engineered prompt. Catches more reliably.', effect: { kind: 'catch', multiplier: 1.5 }, usableInBattle: true, usableOnMon: false },
  { id: 'patch', name: 'Patch', pocket: 'medicine', price: 300, description: 'A quick hotfix. Restores 20 HP.', effect: { kind: 'heal', amount: 20 }, usableInBattle: true, usableOnMon: true },
  { id: 'big_patch', name: 'Big Patch', pocket: 'medicine', price: 700, description: 'A proper release. Restores 50 HP.', effect: { kind: 'heal', amount: 50 }, usableInBattle: true, usableOnMon: true },
  { id: 'max_patch', name: 'Max Patch', pocket: 'medicine', price: 2500, description: 'A full hotfix release. Restores 200 HP.', effect: { kind: 'heal', amount: 200 }, usableInBattle: true, usableOnMon: true },
  { id: 'rate_reset', name: 'Rate Reset', pocket: 'medicine', price: 1200, description: 'Your rate limit resets. Restores the PP of every move of one LLMMON.', effect: { kind: 'pp' }, usableInBattle: false, usableOnMon: true },
  { id: 'debugger', name: 'Debugger', pocket: 'medicine', price: 250, description: 'Steps through the bug. Cures any status condition.', effect: { kind: 'cure' }, usableInBattle: true, usableOnMon: true },
  { id: 'firewall', name: 'Firewall', pocket: 'field', price: 350, description: 'Blocks weak wild LLMMON for 100 steps.', effect: { kind: 'repel', steps: 100 }, usableInBattle: false, usableOnMon: false },
  // ── held items (give from the bag; consumables are used up in battle) ─
  { id: 'context_berry', name: 'Context Berry', pocket: 'held', price: 150, description: 'Held: restores 10 HP once when HP falls to half. Can also be eaten from the bag.', effect: { kind: 'held', consumable: true }, usableInBattle: false, usableOnMon: true, fieldEffect: { kind: 'heal', amount: 10 } },
  { id: 'cache_berry', name: 'Cache Berry', pocket: 'held', price: 400, description: 'Held: restores 1/4 of max HP once when HP falls to half. Can also be eaten from the bag.', effect: { kind: 'held', consumable: true }, usableInBattle: false, usableOnMon: true, fieldEffect: { kind: 'heal', amount: 0, fraction: 0.25 } },
  { id: 'debug_berry', name: 'Debug Berry', pocket: 'held', price: 300, description: 'Held: cures any status condition once, as soon as it appears. Can also be eaten from the bag.', effect: { kind: 'held', consumable: true }, usableInBattle: false, usableOnMon: true, fieldEffect: { kind: 'cure' } },
  { id: 'clarity_berry', name: 'Clarity Berry', pocket: 'held', price: 200, description: 'Held: snaps it out of drifting once.', effect: { kind: 'held', consumable: true }, usableInBattle: false, usableOnMon: false },
  { id: 'retry_berry', name: 'Retry Berry', pocket: 'held', price: 300, description: 'Held: restores 5 PP to a move that runs out, once.', effect: { kind: 'held', consumable: true }, usableInBattle: false, usableOnMon: false },
  { id: 'checkpoint', name: 'Checkpoint', pocket: 'held', price: 1200, description: 'Held: at full HP, survives one knockout hit with 1 HP. Used up.', effect: { kind: 'held', consumable: true }, usableInBattle: false, usableOnMon: false },
  { id: 'red_team_report', name: 'Red Team Report', pocket: 'held', price: 1000, description: 'Held: when hit super effectively, sharply raises Attack and Sp. Atk. Used up.', effect: { kind: 'held', consumable: true }, usableInBattle: false, usableOnMon: false },
  { id: 'heat_sink', name: 'Heat Sink', pocket: 'held', price: 2000, description: 'Held: restores 1/16 of max HP at the end of every turn.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'lab_pin', name: 'Lab Pin', pocket: 'held', price: 1500, description: 'Held: moves of its own type hit 20% harder.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'low_latency_band', name: 'Low-Latency Band', pocket: 'held', price: 1500, description: 'Held: sometimes (20%) moves first.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'calibration_lens', name: 'Calibration Lens', pocket: 'held', price: 1000, description: 'Held: raises the accuracy of its moves by 10%.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'edge_case', name: 'Edge Case', pocket: 'held', price: 1000, description: 'Held: doubles its critical-hit chance.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'overclock_chip', name: 'Overclock Chip', pocket: 'held', price: 2500, description: 'Held: attacks hit 30% harder but cost 1/10 of max HP.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'firewall_mesh', name: 'Firewall Mesh', pocket: 'held', price: 1500, description: 'Held: physical attackers lose 1/8 of their max HP.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'eval_report', name: 'Eval Report', pocket: 'held', price: 3000, description: 'Held: earns 50% more EXP.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  { id: 'frozen_weights', name: 'Frozen Weights', pocket: 'held', price: 500, description: 'Held: prevents evolution.', effect: { kind: 'held', consumable: false }, usableInBattle: false, usableOnMon: false },
  // ── evolution items ───────────────────────────────────────────────────
  { id: 'skip_link', name: 'Skip Link', pocket: 'evolution', price: 2100, description: 'A bridge of light. Lets an MLP evolve into ResNet.', effect: { kind: 'evolution' }, usableInBattle: false, usableOnMon: true },
  { id: 'decay_charm', name: 'Decay Charm', pocket: 'evolution', price: 2100, description: 'A charm that sheds a little weight. Lets Adam evolve into AdamW.', effect: { kind: 'evolution' }, usableInBattle: false, usableOnMon: true },
  // ── story tools (finale) ─────────────────────────────────────────────
  { id: 'eval_suite', name: 'Eval Suite', pocket: 'key', price: 0, description: 'Switches the EVAL light on and off. Behaviour can change when it is on.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  { id: 'probe', name: 'Probe', pocket: 'key', price: 0, description: 'Reads one inner signal: does it think it is being watched? Evidence, not proof. Usable in battle.', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false },
  { id: 'promptdex', name: 'PromptDex', pocket: 'key', price: 0, description: 'Records every LLMMON you see and catch.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  { id: 'fast_tokens', name: 'Fast Tokens', pocket: 'key', price: 0, description: 'Hold B outdoors to move at inference speed.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  // ── Stage 4b (CONTENT-S4B): Waterloo errands ─────────────────────────
  { id: 'coop_resumes', name: 'Co-op Résumés', pocket: 'key', price: 0, description: 'Three co-op applications in a folder, still warm from the printer. Deliver them before the deadline.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  { id: 'iron_ring', name: 'Iron Ring', pocket: 'key', price: 0, description: 'A plain iron ring, worn on the little finger of a working hand. Somebody is missing it.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  // ── Stage 4c (CONTENT-S4C): Highway 401, LeNet's quest ───────────────
  { id: 'dead_letter', name: 'Dead Letter', pocket: 'key', price: 0, description: 'An old envelope. The postal code is written by hand and smudged past reading. Nobody could deliver it.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  { id: 'post_key', name: 'Post Office Key', pocket: 'key', price: 0, description: 'A heavy brass key on a tag: MAPLE HOLLOW P.O. SORTING ROOM.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  { id: 'distill_link', name: 'Distill Link', pocket: 'key', price: 0, description: 'The LLMMON that sat a fight out learn from it too: half the EXP, all of it while far behind. USE to switch it on or off.', effect: { kind: 'key' }, usableInBattle: false, usableOnMon: false },
  // ── Stage 6 (S6B hands them over in the League; CONTENT-S6C added the entries with S6B's names and lines from
  //    INTERFACES.md so the finale could be built and tested; S6B owns the text). Used in the finale's battle like the
  //    Probe (battle/core/finaleRules.ts): never used up.
  { id: 'tool_schedule', name: 'Schedule Dial', pocket: 'key', price: 0, description: 'A learning-rate schedule with a compute counter: how fast a run is going and how much compute is left.', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false },
  { id: 'tool_adapter', name: 'Adapter Kit', pocket: 'key', price: 0, description: 'A small fine-tuned adapter: clipped on, a model answers instructions instead of only continuing text. It comes off.', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false },
  { id: 'tool_heldout', name: 'Held-out Set', pocket: 'key', price: 0, description: 'Sealed test cards nobody trained on: a score on them still means something. Opening it to train on spends it.', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false },
  // ── Stage 7 (CONTENT-S7A): the post-game ─────────────────────────────
  { id: 'question_card', name: 'Question Card', pocket: 'key', price: 0, description: 'A card of plain questions from a quiet study. In the imitation game, ask the LLMMON in front of you one. Usable in battle.', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false },
  { id: 'tool_uncertainty', name: 'Uncertainty Lens', pocket: 'key', price: 0, description: 'Shows how sure a system is about what you want. A system that is unsure should ask or defer rather than act.', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false },
]

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(ITEM_LIST.map((i) => [i.id, i]))
