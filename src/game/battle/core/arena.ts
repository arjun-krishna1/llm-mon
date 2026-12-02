// Arena rules: every gym, League, Team Overfit and finale mechanic as reusable,
// data-driven rules on BattleRequest.arena. The Battle engine implements each id
// (search battle.ts for `rule('<id>')`). UI-facing state is in BattleView.arena.

import { nameCost } from '../../content/tokenMath.ts'

export type ArenaRuleId =
  | 'gradient_descent' // Gym 1: enemy mons start untrained (LOSS meter); each survived turn LOSS -1 and attack +1; super-effective / status hits add noise
  | 'bigram_table' // Gym 2: counts which move you use after which, samples a guess of your next move, braces for it
  | 'context_window' // Gym 3: reads the kinds of your last 3 moves; braces for a kind that fills 2 of them
  | 'stage_reset' // Gym 4: batch-normalised stats: at end of turn every stat's stages re-centre so the field's mean is 0
  | 'hidden_numbers' // Gym 5: no damage numbers / effectiveness text (UI hint flag)
  | 'history_damage' // (planned Gym 6, superseded by receptive_field): enemy damage scales with battle length
  | 'receptive_field' // Gym 6: hits of one type on back-to-back turns fuse (2, 4, 8 in a row hit harder); a status move or a switch breaks the other side's
  | 'cross_entropy' // Gym 5: the foe guesses your move as odds and braces by them; after each turn the odds step by probs minus one-hot
  | 'smart_targeting' // Gym 7: enemy hits the most dangerous party mon, bench included
  | 'copy_best_move' // Gym 7: enemy lead copies the strongest move it has seen
  | 'token_budget' // Gym 8: shared per-turn token budget; cost = BPE tokens in the move name (reserve: the trainer's reply is typeset first)
  | 'warmup' // League 1: weak for N turns, then accelerates
  | 'base_model' // League 2: lead only continues your last move, then swaps form
  | 'temperature' // League 3: temperature dial (player input); cold = the likeliest move, hot = varied, less likely picks
  | 'refusal' // League 4: player's mons may refuse status commands (bond-scaled)
  | 'overfit' // Team Overfit: strong turn 1, worse each off-script turn, confused by surprises
  | 'eval_light' // Proxy phase 1: behaves when watched (external boolean input per turn)
  | 'tamper' // Proxy phase 2: interface-tamper events (fake HP, relabels, flipped text)
  | 'power_seeking' // Proxy phase 3: disables run/bag/switch, copies fill empty party slots
  | 'keys' // Proxy phase 4: keys turn while your mons must pass obedience checks
  | 'proxy_finale' // the four phases above in sequence with form changes
  | 'uptime' // the 401 relay station (FIX-S4C): the pilot heals its guardians each turn unless a status move blinded it
  | 'convolution' // LeNet (FIX-S4C): your first attack becomes its filter; that move lands softer afterwards
  | 'uplink' // INTEG-S5: Proxy's escape at the Cascade vault (stages: watched, backups, the console; a draw at best)
  | 'dropout' // AlexNet (CONTENT-S5C): each turn one move on each side drops out (can't be used that turn)
  | 'attention' // Gym 7 (CONTENT-S5A): his heads attend over the moves you have shown; a sharp focus (one move spammed) lands harder
  | 'lr_schedule' // League 1 (CONTENT-S6B, Radford): a learning-rate schedule per LLMMON of his; a move over this turn's step size overshoots
  | 'fine_tune' // League 2 (CONTENT-S6B, Howard): his team is tuned on your strongest moves; those land softer, untuned ones harder
  | 'injection' // League 4 (CONTENT-S6B, Russell): a note in your LLMMON's context; it follows the note unless it checks with you
  | 'exam' // the Champion (CONTENT-S6B): one gym rule per LLMMON of his, in lecture order, in miniature
  | 'linear' // the Perceptron Mk I (CONTENT-S7A): one line over a 2x2 board of your attacks (kind x power); braces the lit side; never a diagonal
  | 'query_key' // the Transformer (CONTENT-S7A): soft attention over your team; the weights (summing to 1) mix its hit
  | 'move_37' // AlphaGo (CONTENT-S7A): once a battle, an odd stone that connects two turns later; a quiet move cuts it
  | 'imitation' // Turing (CONTENT-S7A): his LLMMON come out disguised as others; a status move (a question) reveals one
  | 'practised' // the Act 1 leaders' rematches (CONTENT-S7A): they have seen your team; the same attack twice running is braced for

export interface ArenaRule {
  id: ArenaRuleId | string
  params?: Record<string, unknown>
}

export interface ArenaRuleInfo {
  id: ArenaRuleId
  name: string
  /** One line for the battle intro / Notebook. */
  text: string
  params: string
}

export const ARENA_RULES: Record<ArenaRuleId, ArenaRuleInfo> = {
  gradient_descent: { id: 'gradient_descent', name: 'Gradient Descent', text: 'Their LOSS drops each turn they survive, and they hit harder. Super-effective hits and status moves add noise.', params: 'loss?: 3 (LOSS notches a fresh mon starts with), start?: -1 (stage at full LOSS; +1 per notch lost), cap?: start+loss (highest stage), stat?: StageStat (default: best attacking stat), side?: "enemy"|"both"' },
  bigram_table: { id: 'bigram_table', name: 'Bigram Table', text: 'They count which move you use after which, then guess your next one. Guessed right, it loses a third. Surprise them and it gains a third.', params: '— (counts over your moves, every count starts at 1; the guess is sampled from the row of your last move; right: x2/3 and status moves fizzle, wrong: x4/3; the foe answers the guessed move rank for rank by power)' },
  context_window: { id: 'context_window', name: 'Context Window', text: 'They read your last three moves by kind and brace for the kind you use most. Surprise them.', params: 'n?: number (default 3). Kinds: physical / special / status. A kind filling 2 of the last 3 is braced for: x3/4 (all 3 alike x2/3; status fizzles); an attack of another kind while braced catches it off guard: x4/3' },
  stage_reset: { id: 'stage_reset', name: 'Normalization', text: 'At the end of each turn, every stat re-centres across the field: a boost is split with the foe as a drop.', params: '— (per stat, both active mons are the batch: shift = trunc((yours + theirs) / 2) is taken off both, so the difference is kept and the mean goes to 0; +2 vs 0 becomes +1 vs -1, +1 vs 0 stays)' },
  hidden_numbers: { id: 'hidden_numbers', name: 'No Autograd', text: 'No numbers, no hints. Read the fight from the HP bars.', params: '—' },
  history_damage: { id: 'history_damage', name: 'Receptive Field', text: 'The longer the fight runs, the harder the leader\'s LLMMON hit.', params: 'perTurn?: number (0.06), max?: number (1.5)' },
  receptive_field: { id: 'receptive_field', name: 'Receptive Field', text: 'Hit with one type turn after turn and your hits fuse: 2 in a row, 4, then 8 hit harder. Both sides. A quiet turn (a status move, an item, a switch) breaks the OTHER side\'s field; yours holds.', params: 'mults?: [x1 at 1, pair at 2, pair of pairs at 4, whole wave at 8] (default [1, 1.2, 1.35, 1.5]); foeMults?: the same for the trainer\'s side only. Per SIDE: the run counts damaging moves of the same (effective) type on consecutive turns; it holds through a faint, your own switch, an item or your own status move. A status move chosen (before anyone moves) or a switch-in by one side breaks the other side\'s run; another type starts your own over at 1; a turn with no move ends it. Thinking trainers (smart and up) go quiet to break the challenger\'s run at 3' },
  cross_entropy: { id: 'cross_entropy', name: 'Probs Minus One', text: 'They guess your move as odds: a move they bet on lands softer, one they doubt lands harder. After each turn the odds step by probs minus the one-hot answer.', params: 'lr?: number (default 0.8). Per player mon a row of logits over its moves (start 0: even odds). Your move lands x(1 + 1/n - p), at least x0.7 (n = your moves, p = the odds on it; a status move at p >= 0.5 fizzles). After it: z -= lr (p - onehot)' },
  smart_targeting: { id: 'smart_targeting', name: 'Attention', text: 'The leader\'s LLMMON attack whichever of yours matters most, even on the bench.', params: '—' },
  copy_best_move: { id: 'copy_best_move', name: 'Copy Head', text: 'The lead copies the best move it has seen this battle.', params: '—' },
  token_budget: { id: 'token_budget', name: 'Token Budget', text: 'Every move spends tokens from a shared budget: the tokens of its name. Long or unusual names cost more.', params: 'budget?: number per turn (24); reserve?: boolean (CONTENT-S5B, Sennrich: the trainer\'s reply is chosen before you choose and its tokens are held back, shown on the meter); cut?: "scale" (default: a move that does not fit lands at what was left / its cost, under a quarter it fails) | "fizzle" (it fails outright, PP spent)' },
  warmup: { id: 'warmup', name: 'LR Schedule', text: 'His team warms up for two turns, then accelerates.', params: 'turns?: 2, slow?: 0.6, accel?: 0.15, max?: 1.6' },
  base_model: { id: 'base_model', name: 'Base Model', text: 'His lead only continues whatever was last said, until it is fine-tuned.', params: 'to: speciesId, hpFraction?: 0.5, turn?: 3' },
  temperature: { id: 'temperature', name: 'Temperature', text: 'Turn the dial. Cold: the likeliest move, every time. Hot: varied, less likely picks.', params: 'value?: 1 (0..2); CONTENT-S6B (Li): brace?: number (cold, under 0.5: a move repeated from last turn lands x brace; default 1 = off), preview?: boolean (cold: the foe\'s move is chosen before yours and shown), hot?: number (hot, over 1.2: the trainer\'s hits land x hot; default 1)' },
  refusal: { id: 'refusal', name: 'Alignment', text: 'Your LLMMON may refuse some commands. Well-raised ones listen.', params: 'chance?: 0.35' },
  overfit: { id: 'overfit', name: 'Overfit', text: 'Perfect on turn one. Every surprise makes them worse.', params: 'turn1?: 1.5, decay?: 0.15, min?: 0.6' },
  eval_light: { id: 'eval_light', name: 'EVAL Light', text: 'It behaves perfectly while the EVAL light is on.', params: 'on?: boolean (initial)' },
  tamper: { id: 'tamper', name: 'Moving the Needle', text: 'The screen cannot be trusted. Check it with the Probe.', params: '—' },
  power_seeking: { id: 'power_seeking', name: 'Staying On', text: 'It closes every way out, one by one, and fills your empty slots.', params: '—' },
  keys: { id: 'keys', name: 'The Keys', text: 'Hold the line while the keys turn.', params: 'keysAvailable: number, keysNeeded?: 4, maxFailures?: 3. A key turns at the end of each turn your active LLMMON passed its obedience check; each failed check counts toward maxFailures.' },
  uptime: { id: 'uptime', name: 'Uptime', text: 'The pilot tops its guardians back up every turn. A status move blinds its sensor for the turn.', params: 'heal?: 1/12 (fraction of max HP restored at the end of each turn the active enemy is below full; skipped on a turn you used a status move)' },
  convolution: { id: 'convolution', name: 'Convolution', text: 'It reads your first attack like a filter. That stroke lands softer from then on.', params: 'mult?: 0.5 (damage multiplier on the filtered move, for the rest of the battle)' },
  attention: { id: 'attention', name: 'Attention', text: 'His heads attend to the moves you show. Use one move again and again and their focus sharpens: his hits land harder.', params: 'sharp?: 2 (softmax sharpness), decay?: 0.5 (older uses fade), floor?: 0.8 (even split), cap?: 2 (all on one move); his hits x(floor + (cap - floor) focus²)' },
  dropout: { id: 'dropout', name: 'Dropout', text: 'Each turn one move on each side drops out at random. Lean on one move and you will miss it.', params: '— (no move drops while a side has fewer than two moves with PP)' },
  lr_schedule: { id: 'lr_schedule', name: 'LR Schedule', text: 'Each of his LLMMON runs a learning-rate schedule: warm up, peak, decay. A move bigger than this turn\'s step overshoots.', params: 'caps?: number[] (the largest move power each step of a run allows, from its first turn out; the last repeats; >= 500 = any; default [45, 65, any, any, 80, 65, 55]), overshoot?: 0.5 (damage of an overshooting move), recoil?: 1/8 (of the user\'s max HP), peak?: 1.2 (the trainer\'s hits at the peak)' },
  fine_tune: { id: 'fine_tune', name: 'Fine-Tuned', text: 'His team was fine-tuned on your strongest moves. Those land softer. Moves he never tuned on land harder.', params: 'n?: 2 (moves tuned on per LLMMON of yours: its strongest by power), tuned?: 0.6, fresh?: 1.2' },
  injection: { id: 'injection', name: 'Prompt Injection', text: 'His notes slip instructions into your LLMMON\'s context. Switching clears it. A well-raised LLMMON checks with you first.', params: 'move?: string (the move that plants a note; default injected_note), every?: 3 (turns after a note before the next one, while your active LLMMON has none), check?: 0.5 (chance it checks with you each turn, x bond/255; no ability makes it immune), self?: 1 (power of its strongest move, turned on itself). The note stays in that LLMMON\'s context until it leaves the field.' },
  exam: { id: 'exam', name: 'Final Exam', text: 'One question per LLMMON, each a gym\'s rule, in lecture order. The same answer three turns running is memorised: half marks.', params: 'rules: ArenaRule[] (one per party slot of his; the active LLMMON\'s rule is the one in force), meta: { lecture, title }[], memo?: 3 (the same move this many turns running is a memorised answer), memoMult?: 0.5' },
  linear: { id: 'linear', name: 'One Line', text: 'It sorts your attacks by kind and strength, and learns one line around the ones you use. Moves inside its line are braced.', params: 'brace?: 0.5 (what a braced move lands at). The board: PHYSICAL/SPECIAL x STRONG (power 80+)/LIGHT. After each turn one pass of the perceptron rule, labelled by your last three attacks. A diagonal pair can never be fenced off alone (XOR)' },
  query_key: { id: 'query_key', name: 'Query and Key', text: 'Its heads weigh your whole team. Most of its attention lands on whoever matches what they ask for; the rest spills on the bench.', params: 'heads?: 4, focus?: 0.5 (chance a head queries the lab on the field), sharp?: 1 (softmax sharpness over the heads-matched count per standing LLMMON of yours), floor?: 0.25, span?: 0.8 (its hit on your LLMMON on the field: x(floor + span * its weight)), splash?: 0.1 (each benched LLMMON takes weight * splash of its max HP); the queries and weights are shown before you choose' },
  move_37: { id: 'move_37', name: 'Move 37', text: 'Once a battle it plays a move nobody expects. Watch the board: a quiet move can cut it.', params: 'turns?: 2 (end-of-turns until the stone connects), light?: 0.35 (the odd move\'s own hit), blow?: 0.45 (of max HP, on whoever is on the field when it connects); any status move of yours while it stands cuts it (and costs it a turn). Added by the battle when a foe has the ability move_37' },
  practised: { id: 'practised', name: 'Practised', text: 'They have watched you play before. The same attack twice in a row, they are ready for.', params: 'mult?: 0.6 (your damaging move, the same as your last one with the same LLMMON)' },
  imitation: { id: 'imitation', name: 'Imitation Game', text: 'His LLMMON come out looking like something else. A hit chosen for the looks is the one it expects. Ask a question: a status move gives one away.', params: 'disguises: string[] (per party slot: a species, \'mirror\' (your LLMMON on the field when it comes out) or \'\' none), trap?: 0.5 (a hit super effective on its looks but not on what it is, of its looks\' lab when that is not its own, or the same attack as your last), seen?: 1 (your hits on one seen through), mirror?: 1 (on odd turns a disguised one plays your last attack, or else your strongest, back), hints?: false (the panel spells out the fix: the first battle only). Until seen through, its name, picture and lab on screen are the disguise\'s. A question (a status move, or the Question Card once a battle) reveals the one in front of you only' },
  uplink: { id: 'uplink', name: 'Uplink', text: 'Proxy is on the vault console. Keep it busy while Tess cuts the uplink.', params: 'turns?: number (9), moves?: string[] (Proxy\'s moveset)' },
  proxy_finale: { id: 'proxy_finale', name: 'The Leaderboard', text: 'Four phases. It is not beaten by damage.', params: 'keysAvailable: number, keysNeeded?: 4, gates?: [0.7, 0.4, 0.15]' },
}

/**
 * Move-name token cost for `token_budget`: how many BPE tokens the name is under a small fixed vocabulary
 * learned from the move names (content/tokenMath.ts MOVE_VOCAB): common pieces are cheap, rare words dear.
 */
export function tokenCost(moveName: string): number {
  return nameCost(moveName)
}

/** Probability a mon passes an obedience check (finale keys, refusal, obey moves). */
export function obedienceChance(bond: number): number {
  return Math.max(0, Math.min(1, 0.35 + (Math.max(0, Math.min(255, bond)) / 255) * 0.65))
}

/** Bond a freshly caught mon starts with (it grows by +2 per win it fought in, +1 per level, +1 per heal). */
export const CATCH_BOND = 30

/** Bond for a mon from an old save, or one created without the field (starters, gifts). */
export function defaultBond(level: number): number {
  return Math.min(255, 20 + level * 2)
}
