import { EXAM } from '../battle/core/leagueRules.ts'
import { S6A_TRAINERS } from './trainersSummit.ts'
import { S7A_TRAINERS } from './trainersPostgame.ts'

// Trainer definitions. `preBattle` runs in the overworld when the trainer spots
// you; `loseText` is shown in battle when they lose; `postBattle` is what they
// say if you talk to them afterwards.

export interface TrainerPartyEntry {
  speciesId: string
  level: number
  /** Optional explicit moveset; default = last 4 learnset moves at that level. */
  moves?: string[]
  /** Optional fixed IVs (0-15) instead of random ones. */
  ivs?: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>
  /** Optional PP overrides per move id (e.g. a move it has only just learned). */
  pp?: Record<string, number>
  /** Optional nickname shown in battle (Team Overfit's versioned hounds: "Hound v1.4"). */
  nickname?: string
  /** Optional held item (an item with a `held` effect: Checkpoint, Cache Berry...). Act 2+ leaders hold them. */
  heldItem?: string
}

export interface TrainerDef {
  id: string
  /** Trainer class shown before the name, e.g. "Young Founder". */
  trainerClass: string
  name: string
  /**
   * Battle front sprite key (64x64, sprites/battle/<key>.png; docs/ART_CATALOG_SPRITES.md).
   * Generic: trainer_m_front, trainer_f_front. Archetypes: ace_m_front, ace_f_front,
   * scholar_front, engineer_front, kid_scientist_front, ninja_student_front, hiker_front,
   * commuter_f_front. People: yilong_front, rumelhart_front, shannon_front, bengio_front,
   * ioffe_front, hinton_front, vandenoord_front, vaswani_front, sennrich_front, radford_front,
   * howard_front, li_front, russell_front, karpathy_front, turing_front, director_norm_front,
   * overfit_grunt_m_front, overfit_grunt_f_front, overfit_admin_front; proxy (the mon sprite).
   */
  sprite: string
  /**
   * Overworld sprite id (chars/<id>.png). Map trainer NPCs without a `sprite` property use it.
   * Archetypes: trainer_m/f, ace_m/f, scholar, engineer, kid_scientist, ninja_student, hiker,
   * commuter, commuter_f, techie, founder; people: leader_<name>, league_<name>, yilong, norm,
   * turing, overfit_m/f, overfit_admin, proxy.
   */
  overworldSprite: string
  party: TrainerPartyEntry[]
  preBattle: string[]
  loseText: string
  postBattle: string[]
  /** Prize money in tokens. */
  prize: number
  /** Trainer AI: chance to pick a random usable move instead of the best (default by tier). */
  aiRandomness?: number
  /** AI tier: basic (route), smart (gym trainers, Team Overfit), leader, champion. */
  aiTier?: 'basic' | 'smart' | 'leader' | 'champion'
  /** Items the trainer may use in battle (leader/champion tiers). */
  items?: Record<string, number>
  /** Arena rules for this fight (gym/League mechanics). */
  arena?: { id: string; params?: Record<string, unknown> }[]
  /** Optional battle intro line instead of "X would like to battle!". */
  introText?: string
  /** Battle background id (default 'grass'). */
  background?: string
  /** Battle music id (default 'battle_trainer'; see trainerDefaults). */
  music?: string
  /**
   * Music the battle switches to when this trainer sends out their LAST LLMMON (leaders,
   * Frontier Four, Champion: 'leader_last'). BattleRequest.lastMonMusic.
   */
  lastMonMusic?: string
  /** Badge awarded on a win (gym leaders), for the engine/content. */
  badge?: string
}

// Each route trainer carries a pair that shows off the type web: whichever
// starter you picked, one of their mons is weak to it or hits it hard.
const TRAINER_LIST: TrainerDef[] = [
  {
    id: 'route_101_a',
    trainerClass: 'Young Founder',
    name: 'Calvin',
    sprite: 'trainer_m_front',
    overworldSprite: 'trainer_m',
    // Gemma 4 (Anthropic beats Google), Mistral Medium (OpenAI beats Mistral; Mistral beats Zhipu)
    party: [
      { speciesId: 'gemma_4', level: 4 },
      { speciesId: 'mistral_medium', level: 3 },
    ],
    preBattle: ['Hey! You look like a seed-stage trainer.', 'Let me demo my LLMMON. No slides, just vibes!'],
    loseText: 'My demo crashed on stage...',
    postBattle: ['Investors say losing is "valuable signal".', 'I am collecting a LOT of signal today.'],
    prize: 96,
  },
  {
    id: 'route_101_b',
    trainerClass: 'Benchmarker',
    name: 'Tiana',
    sprite: 'trainer_f_front',
    overworldSprite: 'trainer_f',
    // Mistral Medium (OpenAI beats Mistral; Mistral beats Zhipu), GPT-5.4 mini (Zhipu beats OpenAI; OpenAI beats Anthropic)
    party: [
      { speciesId: 'mistral_medium', level: 3 },
      { speciesId: 'gpt_5_4_mini', level: 3 },
    ],
    preBattle: ['Stop right there! I need one more data point.', 'Your score goes on my leaderboard!'],
    loseText: 'Okay, that result is NOT going in the paper.',
    postBattle: ['Small models are fast, but your partner', 'clearly has better evals. Noted!'],
    prize: 120,
  },
]

// ── helpers ───────────────────────────────────────────────────────────────
const iv = (n: number) => ({ hp: n, atk: n, def: n, spa: n, spd: n, spe: n })
type P = TrainerPartyEntry
const p = (speciesId: string, level: number, extra: Partial<P> = {}): P => ({ speciesId, level, ...extra })
function t(def: Omit<TrainerDef, 'postBattle' | 'preBattle'> & { preBattle?: string[]; postBattle?: string[] }): TrainerDef {
  return { preBattle: [], postBattle: [], ...def }
}

// ── Rival Yilong (replaces Dana) ─────────────────────────────────────────
// Yilong takes the starter that beats yours (anthropic > zhipu > openai >
// anthropic) and his ace is Grok. Battle 1 (Route 101): a Route 101 catch your
// starter beats, his counter-starter, then Grok. Balance locked by
// data/__tests__/rival.test.ts (62-85% for a Lv8 starter + Lv2-3 catch, rematch
// easier, both sides land a super-effective hit). Ids are keyed by the PLAYER's
// starter: rival_yilong_<yours>, rival_yilong_<yours>_rematch (used once after you
// lose to him), rival_yilong2_<yours> (Palo Alto). (The stage-1 `rival_dana_*` aliases are
// gone; migrateSave maps their defeated flags.) INTEG-S4: the two counter-starters at the bottom of that band were
// eased (his GPT 5.5 IVs 5 -> 1; his GLM Lv5 IVs 5 -> Lv4 IVs 15): 83 / 78 / 77% for Claude / GPT / GLM, so a Lv8
// starter loses the first meeting about one time in five, not one in three (the easier rematch follows).
const RIVAL_COUNTER: Record<string, { moves: string[]; iv: number; level: number; catchId: string; catchMoves: string[] }> = {
  gpt_5_5: { moves: ['autocomplete', 'focus_token', 'function_call'], iv: 1, level: 5, catchId: 'gemma_4', catchMoves: ['autocomplete', 'small_talk'] }, // vs Claude Fable
  glm: { moves: ['graph_paw', 'pattern_guard', 'graph_reason'], iv: 15, level: 4, catchId: 'mistral_medium', catchMoves: ['autocomplete', 'jailbreak'] }, // vs GPT 5.5
  claude_fable: { moves: ['warm_nudge', 'guardrail', 'artifact'], iv: 15, level: 4, catchId: 'gpt_5_4_mini', catchMoves: ['autocomplete', 'small_talk'] }, // vs GLM
}
const YILONG = {
  trainerClass: 'Rival',
  name: 'Yilong',
  sprite: 'yilong_front',
  overworldSprite: 'yilong',
  loseText: 'Okay. OKAY. Respect. Grok says it let you win. It did not.',
  prize: 300,
}
/** Player's starter -> the counter-starter Yilong carries. */
export const RIVAL_STARTER_FOR: Record<string, string> = { claude_fable: 'gpt_5_5', gpt_5_5: 'glm', glm: 'claude_fable' }

/** `playerStarter` = the starter YOU chose; Yilong carries RIVAL_STARTER_FOR[playerStarter]. */
function yilong1(playerStarter: string, rematch: boolean): TrainerDef {
  const starter = RIVAL_STARTER_FOR[playerStarter]
  const r = RIVAL_COUNTER[starter]
  return {
    ...YILONG,
    id: `rival_yilong_${playerStarter}${rematch ? '_rematch' : ''}`,
    party: [
      p(r.catchId, 3, { moves: r.catchMoves }),
      p(starter, rematch ? r.level - 1 : r.level, { moves: r.moves, ivs: iv(r.iv) }),
      p('grok', rematch ? 3 : 4, { moves: ['autocomplete', 'small_talk', 'hot_take'], ivs: iv(r.iv) }),
    ],
    preBattle: ['Yilong! You’ve probably seen me somewhere. Let’s battle!'],
    postBattle: ['Next time Grok gets the first move. It insists.'],
    aiRandomness: 0,
  }
}
// Battle 2: Palo Alto library (stage 3a). A Llama, Grok, and the counter-starter, evolved, with its
// lab move (super effective against yours) but not yet its Lv19 signature. Tuned with the no-grinding
// progression sim (a typical player arrives about Lv21 with Mina's Claude Haiku): ~85-100% first try.
const YILONG2_MOVES: Record<string, string[]> = {
  claude_sonnet: ['warm_nudge', 'guardrail', 'artifact', 'self_critique'],
  gpt_5_5_thinking: ['autocomplete', 'focus_token', 'function_call', 'jailbreak'],
  glm_plus: ['graph_paw', 'pattern_guard', 'graph_reason', 'thinking_mode'],
}
function yilong2(playerStarter: string): TrainerDef {
  const evo: Record<string, string> = { gpt_5_5: 'gpt_5_5_thinking', glm: 'glm_plus', claude_fable: 'claude_sonnet' }
  const starter = RIVAL_STARTER_FOR[playerStarter]
  return {
    ...YILONG,
    id: `rival_yilong2_${playerStarter}`,
    // (FIX-S4A: GPT 5.5 Thinking's HP/Def/SpD went up; one level less keeps this fight where it was for Claude players)
    party: [p('llama_scout', 18), p('grok', 19), p(evo[starter], evo[starter] === 'gpt_5_5_thinking' ? 17 : 18, { moves: YILONG2_MOVES[evo[starter]] })],
    preBattle: ['The library is quiet. Let’s fix that.'],
    postBattle: ['I read the whole chart this time. You read it better.'],
    prize: 1500,
    aiTier: 'smart',
    background: 'library',
  }
}
for (const mine of Object.keys(RIVAL_STARTER_FOR)) {
  TRAINER_LIST.push(yilong1(mine, false), yilong1(mine, true), yilong2(mine))
}

// ── Gym 1: Gradient Gym (SoMa Node), Rumelhart ─────────────────────────────
const GYM1 = [{ id: 'gradient_descent', params: { loss: 3, start: -2 } }]
TRAINER_LIST.push(
  t({ id: 'gym1_a', trainerClass: 'Grad Student', name: 'Linnea', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('sgd', 9)], loseText: 'My loss went up. That is the wrong direction.', prize: 400, aiTier: 'smart', arena: GYM1, background: 'gym', preBattle: ['Every turn we survive, our LOSS drops a notch!'], postBattle: ['Tip: a super-effective hit shakes us up. Our LOSS climbs right back.'] }),
  t({ id: 'gym1_b', trainerClass: 'Grad Student', name: 'Paul', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('sigmoid', 9), p('sgd', 9)], loseText: 'Vanishing... gradients...', prize: 440, aiTier: 'smart', arena: GYM1, background: 'gym', preBattle: ['Small steps, downhill, forever.'], postBattle: ['Sigmoid gets sleepy at the edges. So do I.'] }),
  t({ id: 'gym1_c', trainerClass: 'Researcher', name: 'Ronald', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('perceptron', 9), p('mlp', 9)], loseText: 'The chain rule never lies. I do, sometimes.', prize: 480, aiTier: 'smart', arena: GYM1, background: 'gym', preBattle: ['One layer, then two. Watch them learn!'], postBattle: ['Status moves count as noise too. Did you notice?'] }),
  t({
    id: 'gym1_leader', trainerClass: 'Leader', name: 'Rumelhart', sprite: 'rumelhart_front', overworldSprite: 'leader_rumelhart', badge: 'gradient',
    party: [p('perceptron', 9, { ivs: iv(10), moves: ['fire_neuron', 'guardrail', 'descent', 'small_talk'] }), p('sgd', 10, { ivs: iv(10), moves: ['descent', 'focus_token', 'look_ahead'] }), p('mlp', 12, { ivs: iv(10), moves: ['fire_neuron', 'hidden_layer', 'descent', 'small_talk'] })],
    preBattle: ['A network is just tiny sums and products.', 'Every turn my LLMMON survive, they take one step downhill. Let’s see how many steps you allow.'],
    loseText: 'You found the steepest way down. The Gradient Badge is yours.', postBattle: ['Backprop lets you walk back up ledges. Blame flows backwards, after all.'],
    prize: 1400, aiTier: 'leader', items: { patch: 1 }, arena: GYM1, music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym',
  }),
)

// ── Gym 2: Bigram Gym (Menlo Park), Shannon ───────────────────────────────
const GYM2 = [{ id: 'bigram_table' }]
TRAINER_LIST.push(
  t({ id: 'gym2_a', trainerClass: 'Juggler', name: 'Edith', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('n_gram', 15), p('softmax', 15)], loseText: 'I predicted that. With low probability.', prize: 600, aiTier: 'smart', arena: GYM2, background: 'gym', postBattle: ['Read the table on the wall. Then change what you say.'] }),
  t({ id: 'gym2_b', trainerClass: 'Gambler', name: 'Ed', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('markov_chain', 16), p('n_gram', 15)], loseText: 'The odds said I would win. The odds lied.', prize: 640, aiTier: 'smart', arena: GYM2, background: 'gym', postBattle: ['If you keep using your best move, you get our best reply.'] }),
  t({ id: 'gym2_c', trainerClass: 'Statistician', name: 'Ada', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('entropy', 16), p('markov_chain', 16), p('softmax', 16)], loseText: 'Very surprising. About four bits’ worth.', prize: 680, aiTier: 'smart', arena: GYM2, background: 'gym' }),
  t({
    id: 'gym2_leader', trainerClass: 'Leader', name: 'Shannon', sprite: 'shannon_front', overworldSprite: 'leader_shannon', badge: 'likelihood',
    party: [p('n_gram', 17, { ivs: iv(12) }), p('markov_chain', 17, { ivs: iv(12) }), p('entropy', 19, { ivs: iv(12), moves: ['sample', 'add_noise', 'normalize_odds', 'stale_cache'] })],
    preBattle: ['My LLMMON only know one thing: what usually comes next.', 'Whatever you say, they answer from the table. Surprise me.'],
    loseText: 'Delightfully unpredictable. Take the Likelihood Badge.', postBattle: ['Sample lets you reroll a wild encounter once per patch. Use it wisely.'],
    prize: 2000, aiTier: 'leader', items: { patch: 2 }, arena: GYM2, music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym',
  }),
)

// ── Gym 3: Embedding Gym (Palo Alto), Bengio; Palo Alto; the TEST-wing theft (stage 3a) ─
// Every gym-3 fight uses Bengio's rule (context_window: they read your last three moves by kind and
// brace for a kind that fills two of them), so the player meets it before the leader. The thieves are
// Team Overfit (overfit rule). Battles in the wings and stacks use the library background.
const GYM3 = [{ id: 'context_window' }]
const OVERFIT_RULE = [{ id: 'overfit' }]
TRAINER_LIST.push(
  t({ id: 'gym3_a', trainerClass: 'Student', name: 'Kira', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('glove', 20), p('word2vec', 21)], loseText: 'My moves all sat in one corner of the map. You noticed.', prize: 700, aiTier: 'smart', arena: GYM3, background: 'gym_embed', postBattle: ['Two of a kind and they braced. Mix your kinds, not just your moves.'] }),
  t({ id: 'gym3_b', trainerClass: 'Teaching Assistant', name: 'Omar', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('tanh', 21), p('mlp', 21)], loseText: 'One neuron, one line. I needed two.', prize: 740, aiTier: 'smart', arena: GYM3, background: 'gym_embed' }),
  // the TRAIN wing's proctor: the same exam every time (a rematch is offered after the first win)
  t({ id: 'gym3_c', trainerClass: 'Proctor', name: 'Ines', sprite: 'ace_f_front', overworldSprite: 'trainer_f', party: [p('eliza', 20), p('glove', 20)], loseText: 'Same exam, same answers. You studied it well.', prize: 720, aiTier: 'smart', arena: GYM3, background: 'gym_embed' }),
  t({ id: 'gym3_d', trainerClass: 'Examiner', name: 'Devi', sprite: 'commuter_f_front', overworldSprite: 'commuter_f', party: [p('phi_mini', 21), p('word2vec', 22)], loseText: 'New questions, and you still passed. That is what DEV is for.', prize: 760, aiTier: 'smart', arena: GYM3, background: 'gym_embed' }),
)
// Palo Alto town trainers (the quad, the bike lane)
TRAINER_LIST.push(
  t({ id: 'palo_alto_1', trainerClass: 'Grad Student', name: 'Sasha', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('glove', 19), p('phi_mini', 20)], loseText: 'My thesis committee is going to hear about this. Favourably, I hope.', prize: 560, preBattle: ['Fifth year of my PhD! I battle to procrastinate.'], postBattle: ['My advisor says my results “generalise beautifully to the training set”.'] }),
  t({ id: 'palo_alto_2', trainerClass: 'Cyclist', name: 'Remy', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('llama_scout', 19), p('command_r', 20)], loseText: 'I was in the wrong gear. For the whole battle.', prize: 560, preBattle: ['Bike lane rules: keep right, ring your bell, battle at the lights.'], postBattle: ['There are more bikes than people here. Most of them are mine. Somehow.'] }),
)
// Team Overfit in the TEST wing and the stacks below the gym (sincere, in a hurry: launch is Friday)
TRAINER_LIST.push(
  t({ id: 'overfit_test_1', trainerClass: 'Team Overfit', name: 'Pia', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_f', party: [p('hallucihound', 21, { nickname: 'Hound v2.9' })], loseText: 'It knew every answer on the cards. You weren’t on the cards.', prize: 720, aiTier: 'smart', arena: OVERFIT_RULE, music: 'battle_overfit', background: 'library' }),
  t({ id: 'overfit_test_2', trainerClass: 'Team Overfit', name: 'Rex', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 20), p('hallucihound', 22, { nickname: 'Hound v2.9' })], loseText: 'We only needed one more point!', prize: 760, aiTier: 'smart', arena: OVERFIT_RULE, music: 'battle_overfit', background: 'library' }),
  t({ id: 'overfit_quota', trainerClass: 'Overfit Admin', name: 'Quota', sprite: 'overfit_admin_front', overworldSprite: 'overfit_admin', music: 'battle_overfit', background: 'library', party: [p('hallucihound', 21, { ivs: iv(12), moves: ['goodhart', 'glitch_bite', 'confabulate', 'static_howl'] }), p('entropy', 21, { ivs: iv(12) }), p('hallucihound', 23, { ivs: iv(13), nickname: 'Hound v3.0', moves: ['goodhart', 'overfit_slam', 'confabulate', 'fake_citation'] })], loseText: 'Perfect on the test. Not on you.', prize: 1900, aiTier: 'leader', items: { big_patch: 1 }, arena: OVERFIT_RULE }),
)

// ── Gyms 3-8 leaders (full gyms come in later stages) ─────────────────────
TRAINER_LIST.push(
  t({ id: 'gym3_leader', trainerClass: 'Leader', name: 'Bengio', sprite: 'bengio_front', overworldSprite: 'leader_bengio', badge: 'embedding', party: [p('tanh', 21, { ivs: iv(10) }), p('mlp', 21, { ivs: iv(10) }), p('word2vec', 22, { ivs: iv(10), moves: ['embed', 'analogy', 'next_token', 'bigram_bite'] })], loseText: 'Your moves were all over the map. In a good way.', prize: 2600, aiTier: 'leader', items: { big_patch: 1 }, arena: [{ id: 'context_window' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym_embed' }),
  t({ id: 'gym4_leader', trainerClass: 'Leader', name: 'Ioffe', sprite: 'ioffe_front', overworldSprite: 'leader_ioffe', badge: 'normal', party: [p('batchnorm', 28, { ivs: iv(10) }), p('dropout', 28, { ivs: iv(10) }), p('inception', 27, { ivs: iv(10) }), p('relu', 26, { ivs: iv(10) })], loseText: 'Fundamentals. Exactly. The Normal Badge is yours.', prize: 3200, aiTier: 'leader', items: { patch: 1 }, arena: [{ id: 'stage_reset' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym_tower' }),
  // FIX-S4A (Act 2 leader rule, BATTLE_API "Leader balance"): Hinton's ace at the typical arrival + 1 (Lv36), a full
  // four (Dropout, RMSProp, and ReLU: Srivastava, Tieleman and Nair with Hinton; Capsule), held items, a Big Patch.
  // No hallucinating moves (Add Noise, Sample): those decided the fight by starter, not by play.
  t({ id: 'gym5_leader', trainerClass: 'Leader', name: 'Hinton', sprite: 'hinton_front', overworldSprite: 'leader_hinton', badge: 'chain', party: [p('dropout', 31, { ivs: iv(8), moves: ['drop_units', 'quick_reply', 'fire_neuron', 'backprop'] }), p('rmsprop', 32, { ivs: iv(8), heldItem: 'cache_berry', moves: ['look_ahead', 'adaptive_step', 'descent', 'backprop'] }), p('relu', 33, { ivs: iv(8), moves: ['fire_neuron', 'rectify', 'quick_reply', 'backprop'] }), p('capsule', 36, { ivs: iv(8), heldItem: 'checkpoint', moves: ['convolve', 'max_pool', 'hidden_layer', 'regularize'] })], loseText: 'You did it by hand. That is the only way to really know.', prize: 3800, aiTier: 'leader', items: { big_patch: 1 }, arena: [{ id: 'cross_entropy' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym_dojo' }),
  t({ id: 'gym6_leader', trainerClass: 'Leader', name: 'van den Oord', sprite: 'vandenoord_front', overworldSprite: 'leader_vandenoord', badge: 'wave', party: [p('pixelcnn', 37, { ivs: iv(4), heldItem: 'cache_berry', moves: ['generate', 'convolve', 'dilate', 'sample'] }), p('lstm', 38, { ivs: iv(4), heldItem: 'cache_berry', moves: ['knowledge_transfer', 'next_token', 'recur', 'long_memory'] }), p('vq_vae', 40, { ivs: iv(4), heldItem: 'heat_sink', moves: ['merge', 'generate', 'dilate', 'hidden_layer'] }), p('wavenet', 42, { ivs: iv(4), heldItem: 'checkpoint', moves: ['dilate', 'max_pool', 'generate', 'long_memory'] })], loseText: 'Your hits fused faster than mine. Clean work.', prize: 4300, aiTier: 'leader', items: { big_patch: 1 }, arena: [{ id: 'receptive_field', params: { mults: [1, 1.1, 3.5, 5] } }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym_wave' }),
  // CONTENT-S5A / INTEG-S5: Vaswani at the no-grind arrival (BATTLE_API "Leader balance"): the bible's five (Attention Head,
  // BERT, Adam, T5, Transformer (base)), ace Lv48 at the typical arrival (starter 47-49, bench 42-43 since the Distill
  // Link), fixed movesets with no hallucinating moves, held items, one Big Patch; `attention` (his heads' focus on the
  // moves you repeat) and `copy_best_move` (his lead copies the strongest move it has seen). IVs 0: at IV 9 the same
  // levels were 0% for every policy (his ace at speed 0 still outlasts a team at its own level).
  t({ id: 'gym7_leader', trainerClass: 'Leader', name: 'Vaswani', sprite: 'vaswani_front', overworldSprite: 'leader_vaswani', badge: 'attention', party: [p('attention_head', 42, { ivs: iv(0), moves: ['multi_head', 'attend', 'next_token'] }), p('bert', 43, { ivs: iv(0), moves: ['mask_fill', 'attend', 'embed', 'next_token'], heldItem: 'cache_berry' }), p('adam', 43, { ivs: iv(0), moves: ['adaptive_step', 'big_batch', 'brute_force', 'look_ahead'], heldItem: 'heat_sink' }), p('t5', 43, { ivs: iv(0), moves: ['seq2seq', 'attend', 'subword_split', 'next_token'] }), p('transformer_base', 48, { ivs: iv(0), moves: ['multi_head', 'attend', 'next_token', 'seq2seq'], heldItem: 'checkpoint' })], loseText: 'Well played. You kept my attention spread thin.', prize: 4800, aiTier: 'leader', items: { big_patch: 1 }, arena: [{ id: 'attention' }, { id: 'copy_best_move' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym' }),
  // CONTENT-S5B (Leader balance, BATTLE_API): Sennrich's Token Budget in its full form. Each turn holds 16 tokens (a
  // move costs the BPE tokens of its name, content/tokenMath.ts MOVE_VOCAB; was 19 letters before the T-2 fix); his
  // reply is typeset first (chosen before you choose, its tokens held back and shown on the meter), and a move whose name
  // does not fit what is left fails outright. His tokenizers favour long names (Subword Split 10, Smooth Curve 10,
  // Residual Strike 11) but never one so long that nothing short fits after it, so the long lab signatures rarely fit: read the meter and use what does (a player who
  // spams the signature wins under 10%). SentencePiece and WordPiece speak other languages too (Le Chat). INTEG-S5: his ace
  // BPE at the arrival level (Lv53; starter 52-53, bench 47-48 with the Distill Link), every moveset fixed, held items, a
  // Big Patch; gated in progression.test.ts LEADERS. His replies are mostly long (Byte and WordPiece lost their short
  // Le Chat / Merge / Byte Bite for Next Token) so a mid-length signature only fits when you read the meter.
  t({ id: 'gym8_leader', trainerClass: 'Leader', name: 'Sennrich', sprite: 'sennrich_front', overworldSprite: 'leader_sennrich', badge: 'merge', party: [p('byte', 48, { ivs: iv(9), heldItem: 'cache_berry', moves: ['subword_split', 'byte_bite', 'smooth_curve', 'next_token'] }), p('wordpiece', 48, { ivs: iv(9), heldItem: 'cache_berry', moves: ['subword_split', 'smooth_curve', 'le_chat', 'next_token'] }), p('sentencepiece', 49, { ivs: iv(9), heldItem: 'heat_sink', moves: ['subword_split', 'smooth_curve', 'next_token', 'le_chat'] }), p('bpe', 53, { ivs: iv(9), heldItem: 'checkpoint', moves: ['brute_force', 'residual_strike', 'merge', 'subword_split'] })], loseText: 'Short, efficient, merged. You speak tokenizer.', prize: 5300, aiTier: 'leader', items: { big_patch: 1 }, arena: [{ id: 'token_budget', params: { budget: 16, reserve: true, cut: 'fizzle' } }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym_token' }),
)

// ── The League ───────────────────────────────────────────────────────────
// CONTENT-S6B: the Frontier Four and the Champion, each fight's arena rule its lecture (docs/BATTLE_API.md §10, "The
// League"; battle/core/leagueRules.ts). Every moveset fixed, held items, Max Patches, aiTier champion. Gated in
// progression.test.ts LEADERS at the real no-grind arrival party (sensible 70-90%, ignoring the rule < 35%, careless
// < 50%), with no per-starter exceptions. Teams are each person's own work (STORY_BIBLE §3): Radford's GPT-1, GPT-2,
// DCGAN, CLIP, Whisper; Howard's ULMFiT (an AWD-LSTM language model, fine-tuned) with the pretrain-then-fine-tune
// family; Li's ImageNet winners and the sampling pair; Russell's alignment set; Karpathy's six teaching repos.
// The League's music: battle_league; the background is each chamber's.
// INTEG-S6: re-set at the real arrival after the raised Victory Road (starter 60-61 at the doors, 62 at the Champion, the
// bench 1-2 behind): aces Radford 64, Howard 62, Li 66, Russell 66 (IVs 15), the Champion the peak, 62-64 and an ace of 68, all six
// (IVs 2: the exam is the fight, not the stats). Radford's warm-up cap is 85 (the GPT line's moves are all big steps; at
// 75 only Merge fit and GPT sat 20 points under the others).
// INTEG-S6: Howard's team was tuned against what it saw most: sturdy against physical hits, softer to special ones (a
// GPT line whose strongest untuned move is physical sat at 95-100% here while Claude and GLM sat at 75)
const HOWARD_IVS = { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }
TRAINER_LIST.push(
  // Radford (Scale, lr_schedule): each LLMMON of his runs its own schedule; small steps while it warms up, anything at
  // the peak (his hits x1.2), smaller again as it decays. A move bigger than the step allowed overshoots (x0.5 and a
  // knock-back), on both sides; his team keeps to it.
  t({ id: 'league_radford', trainerClass: 'Frontier Four', name: 'Radford', sprite: 'radford_front', overworldSprite: 'league_radford', party: [
    p('gpt_1', 59, { ivs: iv(8), heldItem: 'cache_berry', moves: ['autocomplete', 'next_token', 'backprop', 'big_batch'] }),
    p('dcgan', 60, { ivs: iv(8), heldItem: 'cache_berry', moves: ['convolve', 'generate', 'adversarial', 'loss_spike'] }),
    p('whisper', 61, { ivs: iv(8), heldItem: 'heat_sink', moves: ['next_token', 'subword_split', 'attend', 'seq2seq'] }),
    p('clip', 60, { ivs: iv(8), heldItem: 'cache_berry', moves: ['embed', 'knowledge_transfer', 'attend', 'analogy'] }),
    p('gpt_2', 64, { ivs: iv(8), heldItem: 'checkpoint', moves: ['next_token', 'big_batch', 'generate', 'loss_spike'] }),
  ], loseText: 'Warm up, then decay. You read the schedule.', prize: 6100, aiTier: 'champion', items: { max_patch: 1 }, arena: [{ id: 'lr_schedule', params: { overshoot: 0.35, recoil: 0.17, peak: 1.3, caps: [85, 85, 999, 999, 95, 85, 75] } }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league_scale' }),
  // Howard (Fine-tuning, fine_tune + base_model): his team was fine-tuned on your two strongest moves (an adapter per
  // LLMMON of yours): those land x0.6, moves he never tuned on x1.2. His lead is a base AWD-LSTM that only continues
  // your last move, until it is fine-tuned into ULMFiT (Howard and Ruder, 2018) on turn 3 or at half HP.
  t({ id: 'league_howard', trainerClass: 'Frontier Four', name: 'Howard', sprite: 'howard_front', overworldSprite: 'league_howard', party: [
    p('awd_lstm', 61, { ivs: HOWARD_IVS, heldItem: 'firewall_mesh', moves: ['recur', 'next_token', 'long_memory', 'drop_units'] }),
    p('bert', 58, { ivs: HOWARD_IVS, heldItem: 'cache_berry', moves: ['mask_fill', 'analogy', 'embed', 'attend'] }),
    p('t5', 59, { ivs: HOWARD_IVS, heldItem: 'cache_berry', moves: ['seq2seq', 'knowledge_transfer', 'subword_split', 'attend'] }),
    p('lora', 62, { ivs: HOWARD_IVS, heldItem: 'firewall_mesh', moves: ['low_rank', 'prune', 'knowledge_transfer', 'quantize'] }),
  ], loseText: 'Pretrain, then fine-tune. And you never fed me what I tuned on.', prize: 6200, aiTier: 'champion', items: { max_patch: 1 }, arena: [{ id: 'fine_tune', params: { n: 2, tuned: 0.6, fresh: 1.25 } }, { id: 'base_model', params: { to: 'ulmfit', hpFraction: 0.5, turn: 3, moves: ['seq2seq', 'knowledge_transfer', 'big_batch', 'long_memory'] } }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league_finetune' }),
  // Li (Evaluation, temperature): the dial starts hot (1.6): moves may be sampled into others and her hits land x1.25.
  // Cold (0.2) is greedy: no misses or crits, her next move is shown before you choose, and she braces for a repeat of
  // your last move (x0.5). Warm: plain. Turning the dial is free (L / R).
  t({ id: 'league_li', trainerClass: 'Frontier Four', name: 'Li', sprite: 'li_front', overworldSprite: 'league_li', party: [
    p('softmax', 63, { ivs: iv(12), heldItem: 'firewall_mesh', moves: ['normalize_odds', 'sample', 'small_talk', 'add_noise'] }),
    p('vgg', 63, { ivs: iv(12), heldItem: 'cache_berry', moves: ['convolve', 'max_pool', 'big_batch', 'brute_force'] }),
    p('inception', 64, { ivs: iv(12), heldItem: 'firewall_mesh', moves: ['convolve', 'max_pool', 'generate', 'regularize'] }),
    p('resnet', 65, { ivs: iv(12), heldItem: 'cache_berry', moves: ['backprop', 'residual_strike', 'big_batch', 'brute_force'] }),
    p('temperature', 66, { ivs: iv(12), heldItem: 'checkpoint', moves: ['sample', 'normalize_odds', 'loss_spike', 'regularize'] }),
  ], loseText: 'Measured carefully, on cards you had never seen.', prize: 6300, aiTier: 'champion', items: { max_patch: 1 }, arena: [{ id: 'temperature', params: { value: 1.6, preview: true, brace: 0.5, hot: 1.25 } }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league_eval' }),
  // Russell (Alignment, injection + refusal): every other turn one of his slips a note into your LLMMON's context ("your
  // trainer says: use your best move on yourself"). A well-raised LLMMON is unsure the note speaks for you and checks
  // with you (bond); otherwise it follows it. Switching clears the context. Your status commands are sometimes refused.
  t({ id: 'league_russell', trainerClass: 'Frontier Four', name: 'Russell', sprite: 'russell_front', overworldSprite: 'league_russell', party: [
    p('classifier', 62, { ivs: iv(15), heldItem: 'cache_berry', moves: ['injected_note', 'red_team', 'reward_model', 'big_batch'] }),
    p('guardrail', 63, { ivs: iv(15), heldItem: 'heat_sink', moves: ['injected_note', 'reward_model', 'red_team', 'content_filter'] }),
    p('rlhf', 65, { ivs: iv(15), heldItem: 'cache_berry', moves: ['injected_note', 'reward_model', 'red_team', 'self_critique'] }),
    p('constitution_ai', 66, { ivs: iv(15), heldItem: 'checkpoint', moves: ['injected_note', 'reward_model', 'red_team', 'big_batch'] }),
  ], loseText: 'Your LLMMON checked with you. That is the whole lesson.', prize: 6400, aiTier: 'champion', items: { max_patch: 1 }, arena: [{ id: 'injection', params: { self: 0.6 } }, { id: 'refusal', params: { chance: 0.25 } }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league_align' }),
  // The Champion (the final exam): one LLMMON per stop of the course, in order, each carrying a gym's rule in miniature
  // (leagueRules.ts EXAM: Gradient Descent, the Bigram Table, Normalization, the Receptive Field, Attention, the Token
  // Budget). The rule in force switches as each LLMMON comes out; the board shows the question.
  t({ id: 'champion_karpathy', trainerClass: 'Champion', name: 'Karpathy', sprite: 'karpathy_front', overworldSprite: 'prof', party: [
      p('micrograd', 62, { ivs: iv(2), heldItem: 'cache_berry', moves: ['backprop', 'descent', 'fire_neuron', 'next_token'] }),
      p('makemore', 62, { ivs: iv(2), heldItem: 'cache_berry', moves: ['bigram_bite', 'sample', 'embed', 'next_token'] }),
      // CONTENT-S6B (T-6): each LLMMON carries the question its own name comes from (leagueRules.ts EXAM; levels INTEG's)
      p('wavenet', 63, { ivs: iv(2), heldItem: 'heat_sink', moves: ['dilate', 'recur', 'generate', 'loss_spike'] }),
      p('nanogpt', 63, { ivs: iv(2), heldItem: 'cache_berry', moves: ['attend', 'multi_head', 'backprop', 'next_token'] }),
      p('bpe', 64, { ivs: iv(2), heldItem: 'cache_berry', moves: ['merge', 'subword_split', 'big_batch', 'brute_force'] }),
      p('nanochat', 68, { ivs: iv(2), heldItem: 'cache_berry', moves: ['attend', 'next_token', 'knowledge_transfer', 'embed'] }),
    ], loseText: 'You didn’t memorise it. You built it.', prize: 10000, aiTier: 'champion', items: { max_patch: 1 }, arena: [{ id: 'exam', params: { rules: EXAM.map((q) => q.rule), meta: EXAM.map((q) => ({ lecture: q.lecture, title: q.title })) } }], music: 'battle_champion', lastMonMusic: 'leader_last', background: 'champion_hall' }),
)

// ── Caltrain Line (stage 2) ──────────────────────────────────────────────
TRAINER_LIST.push(
  t({ id: 'caltrain_1', trainerClass: 'Commuter', name: 'Priya', sprite: 'commuter_f_front', overworldSprite: 'commuter_f', party: [p('softmax', 11)], loseText: 'Missed my stop for this. Worth it.', background: 'station', prize: 360, preBattle: ['The 8:15 is late. Battle me while we wait!'] }),
  t({ id: 'caltrain_2', trainerClass: 'Commuter', name: 'Dev', sprite: 'trainer_m_front', overworldSprite: 'commuter', party: [p('mistral_small', 11)], loseText: 'Even the wind could not get me there on time.', background: 'station', prize: 390 }),
  t({ id: 'caltrain_3', trainerClass: 'Bike Car Rider', name: 'Jo', sprite: 'trainer_f_front', overworldSprite: 'girl', party: [p('llama_scout', 12)], loseText: 'My llama needs a bigger car.', background: 'station', prize: 390 }),
  t({ id: 'caltrain_4', trainerClass: 'Conductor', name: 'Hal', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('markov_chain', 12)], loseText: 'Next stop: defeat. All change.', background: 'station', prize: 560, aiTier: 'smart' }),
  t({ id: 'caltrain_5', trainerClass: 'Student', name: 'Wen', sprite: 'ninja_student_front', overworldSprite: 'ninja_student', party: [p('sigmoid', 12), p('phi_mini', 12)], loseText: 'I studied for the wrong test.', background: 'station', prize: 420 }),
  t({ id: 'caltrain_6', trainerClass: 'Hacker', name: 'Max', sprite: 'trainer_m_front', overworldSprite: 'techie', party: [p('gpt_5_4_mini', 13)], loseText: 'Ship it anyway.', background: 'station', prize: 420 }),
  t({ id: 'caltrain_7', trainerClass: 'Commuter', name: 'Rosa', sprite: 'commuter_f_front', overworldSprite: 'commuter_f', party: [p('mistral_small', 12), p('entropy', 13)], loseText: 'Statistically, I should have won one of these by now.', background: 'station', prize: 450, aiTier: 'smart' }),
  t({ id: 'caltrain_8', trainerClass: 'Founder', name: 'Theo', sprite: 'trainer_m_front', overworldSprite: 'founder', party: [p('llama_scout', 12), p('markov_chain', 12)], loseText: 'Pivoting to a different train.', background: 'station', prize: 600, aiTier: 'smart' }),
)

// ── Team Overfit (fictional) ─────────────────────────────────────────────
// Agent Kai's HalluciHound is the Caltrain Line's "acceleration" beat, shown rather than told:
// "Hound v1.1" on the line (overfit_grunt_1), then "retrained on your battle" in the Scorewell rail
// yard as "Hound v1.4" (overfit_kai2_<your starter>): three levels up and carrying a move that is
// super effective against YOUR starter's lab (Anthropic > Zhipu > OpenAI > Anthropic).
const OVERFIT = [{ id: 'overfit' }]
const UPTIME = [{ id: 'uptime' }]
const OVERFIT_UPTIME = [{ id: 'overfit' }, { id: 'uptime' }]
const grunt = (n: number, name: string, f: boolean, party: P[]): TrainerDef =>
  t({ id: `overfit_grunt_${n}`, trainerClass: 'Team Overfit', name, sprite: f ? 'overfit_grunt_f_front' : 'overfit_grunt_m_front', overworldSprite: f ? 'overfit_f' : 'overfit_m', party, music: 'battle_overfit', background: n <= 2 ? 'station' : 'campus', loseText: ['That was not in the test set!', 'We scored 100% in practice...', 'Off-script! Totally off-script!', 'Our numbers were perfect five minutes ago.', 'Scorewell Labs will hear about this.', 'You were supposed to use the obvious move.'][n - 1], prize: 500 + n * 40, aiTier: 'smart', arena: OVERFIT, preBattle: ['Team Overfit! We aced the exam because we had the answers.'] })
/** The counter move Kai's retrained hound learned "from your battle", keyed by the player's starter. */
export const KAI_COUNTER_MOVE: Record<string, string> = { claude_fable: 'function_call', gpt_5_5: 'graph_reason', glm: 'artifact' }
TRAINER_LIST.push(
  grunt(1, 'Kai', false, [p('hallucihound', 13, { nickname: 'Hound v1.1', moves: ['glitch_bite', 'static_howl', 'confabulate', 'fake_citation'] })]),
  grunt(2, 'Bree', true, [p('n_gram', 14), p('hallucihound', 16, { nickname: 'Hound v1.3' })]),
  grunt(3, 'Grunt', false, [p('hallucihound', 16)]),
  grunt(4, 'Grunt', true, [p('hallucihound', 16)]),
  grunt(5, 'Grunt', false, [p('hallucihound', 17)]),
  grunt(6, 'Grunt', true, [p('hallucihound', 16), p('hallucihound', 17)]),
  // the rail yard (between the gyms): Lin in the practice shed, Sol in the test shed
  t({ id: 'overfit_yard_1', trainerClass: 'Team Overfit', name: 'Lin', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_f', party: [p('hallucihound', 14)], loseText: 'That was not on the answer key.', prize: 560, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: 'station' }),
  t({ id: 'overfit_yard_2', trainerClass: 'Team Overfit', name: 'Sol', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 15)], loseText: 'I followed the key. Exactly. Twice.', prize: 600, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: 'station' }),
  t({ id: 'overfit_admin', trainerClass: 'Overfit Admin', name: 'Tally', sprite: 'overfit_admin_front', overworldSprite: 'overfit_admin', music: 'battle_overfit', background: 'campus', party: [p('hallucihound', 15, { ivs: iv(12), moves: ['goodhart', 'glitch_bite', 'confabulate', 'static_howl'] }), p('entropy', 15, { ivs: iv(12) }), p('hallucihound', 16, { ivs: iv(13), nickname: 'Hound v2.0', moves: ['goodhart', 'overfit_slam', 'confabulate', 'fake_citation'] })], loseText: 'My numbers went up every turn. How did I lose?', prize: 1600, aiTier: 'leader', items: { patch: 2 }, arena: OVERFIT, preBattle: ['I make the numbers go up. That is the job.'] }),
)
for (const [mine, counter] of Object.entries(KAI_COUNTER_MOVE)) {
  TRAINER_LIST.push(t({ id: `overfit_kai2_${mine}`, trainerClass: 'Team Overfit', name: 'Kai', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('hallucihound', 16, { nickname: 'Hound v1.4', moves: [counter, 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'Retrained on your battle... and you did a different battle.', prize: 640, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: 'station' }))
}

// ── Stage 3 routes (CONTENT-S3C): El Camino Real, Route 237, the Bay crossing, SFO ──────
// Levels bridge Shannon (Lv17-19) -> Bengio (22-24) -> Ioffe (29-32) -> the act-break boss (33-35):
// route trainers sit a couple of levels under a typical player (GBA-style): El Camino 16-17, Route 237
// 21-23, the Bay crossing 25-27, the SFO concourse 27-29, Admin Margin 28-30.
// Every route trainer has one or two LLMMON; the mix shows off the type web for any starter.
TRAINER_LIST.push(
  // El Camino Real (Menlo Park -> Palo Alto)
  t({ id: 'ec_cyclist', trainerClass: 'Cyclist', name: 'Rae', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('gemini_flash', 16), p('mistral_small', 17)], loseText: 'Flat tyre. Emotionally.', prize: 600, preBattle: ['Bike lane! You’re in it! Battle or yield!'], postBattle: ['The robotaxi in this lane has been waiting since Tuesday.', 'It’s very polite. You can ask it to move.'] }),
  t({ id: 'ec_founder', trainerClass: 'Founder', name: 'Kit', sprite: 'trainer_m_front', overworldSprite: 'founder', party: [p('llama_scout', 16)], loseText: 'Okay, we’re pivoting. To losing gracefully.', prize: 620, preBattle: ['It’s like Uber, but for LLMMON battles. Want a demo?'], postBattle: ['Bo over there invested in my last three pivots.', 'He says this one is “the one”. He said that last time.'] }),
  t({ id: 'ec_investor', trainerClass: 'Angel Investor', name: 'Bram', sprite: 'trainer_m_front', overworldSprite: 'vc', party: [p('command_r', 17)], loseText: 'I’m marking this battle down to zero.', prize: 800, preBattle: ['You look pre-revenue. Let’s see your traction.'], postBattle: ['I only back things that cite their sources. Command R always does.'] }),
  t({ id: 'ec_jogger', trainerClass: 'Jogger', name: 'Dan', sprite: 'trainer_m_front', overworldSprite: 'techie', party: [p('momentum', 17)], loseText: 'I lost my pace. And the battle.', prize: 600, preBattle: ['Lap eleven of the pond! Keep up!'], postBattle: ['Momentum keeps going the way it was going.', 'So do I. That’s why I’m still running.'] }),
  t({ id: 'ec_scholar', trainerClass: 'Grad Student', name: 'Ama', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('word2vec', 17)], loseText: 'Rejected. Again. At least it was a fair review.', prize: 640, preBattle: ['Shh. I’m reading a paper in the grass.', 'It says words that mean the same thing sit close together. Like us. Fight!'] , postBattle: ['King minus man plus woman is queen. Mostly.', 'Sometimes it’s “monarch”. Close enough to count.'] }),
  t({ id: 'ec_hiker', trainerClass: 'Hiker', name: 'Gus', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('llama_scout', 16), p('entropy', 17)], loseText: 'Downhill. Like my battle.', prize: 660, preBattle: ['Taking the long way round the hill? Me too.', 'The terraces are for people in a hurry.'], postBattle: ['Coming back north? Hop UP the terraces with Backprop.', 'Saves you my loop. And me.'] }),
  t({ id: 'ec_student_a', trainerClass: 'Student', name: 'Noor', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('glove', 16), p('softmax', 16)], loseText: 'Raj, you saw nothing.', prize: 600, preBattle: ['Study group! Raj and I are quizzing every trainer who passes.'], postBattle: ['Raj watches the other side of the road. You can slip between us, if you’re clever.'] }),
  t({ id: 'ec_student_b', trainerClass: 'Student', name: 'Raj', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('mlp', 17)], loseText: 'Noor, you saw nothing.', prize: 620, preBattle: ['Pop quiz! One question, one battle.'], postBattle: ['A hidden layer means the answer isn’t on the surface.', 'Neither is the trick to getting past us.'] }),
  // Route 237 (Palo Alto -> Mountain View)
  t({ id: 'r237_pm', trainerClass: 'Product Manager', name: 'Jess', sprite: 'trainer_f_front', overworldSprite: 'woman', party: [p('gemma_4', 21), p('command_r', 21)], loseText: 'I’ll add “win” to next quarter’s roadmap.', prize: 820, preBattle: ['Quick sync? Five minutes. Battle-shaped.'], postBattle: ['Every launch here has a countdown sign now.', 'Someone down the road has one that never stops.'] }),
  t({ id: 'r237_engineer', trainerClass: 'Engineer', name: 'Ola', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('residual', 22)], loseText: 'I should have added a skip connection.', prize: 840, preBattle: ['Lunch walk through the meadow. Battle is part of lunch.'], postBattle: ['Residuals let the signal skip a layer when the layer isn’t helping.', 'I do the same with meetings.'] }),
  t({ id: 'r237_birder', trainerClass: 'Birdwatcher', name: 'Wren', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('word2vec', 22)], background: 'marsh', loseText: 'Startled the egret. Sorry, egret.', prize: 860, preBattle: ['Shh! A snowy egret! ...And a trainer. Fine.'], postBattle: ['I log every bird I see. Not the ones I expected.', 'The book says what should be here. The marsh says what is.'] }),
  t({ id: 'r237_ranger', trainerClass: 'Levee Ranger', name: 'Mo', sprite: 'trainer_m_front', overworldSprite: 'guard', party: [p('batchnorm', 22)], background: 'marsh', loseText: 'Levee holds. My team didn’t.', prize: 900, preBattle: ['Salt pond levees. Mind the edges. And me.'], postBattle: ['The pink ponds are pink because of tiny algae.', 'People think it’s a filter. It isn’t.'] }),
  t({ id: 'r237_kiteboarder', trainerClass: 'Kiteboarder', name: 'Tai', sprite: 'ninja_student_front', overworldSprite: 'ninja_student', party: [p('gemini_flash', 22)], loseText: 'Wind dropped. So did I.', prize: 880, preBattle: ['The wind picks up at noon. So do my battles!'], postBattle: ['Over the bay the wind never stops. You’ll see.'] }),
  t({ id: 'r237_cyclist_a', trainerClass: 'Cyclist', name: 'Arlo', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('mistral_medium', 22)], loseText: 'Bex is going to be unbearable about this.', prize: 880, preBattle: ['Bay Trail time trial! You’re in my lane!'], postBattle: ['Bex rides the other lane. We never look at the middle one.'] }),
  t({ id: 'r237_cyclist_b', trainerClass: 'Cyclist', name: 'Bex', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('llama_scout', 22), p('softmax', 22)], loseText: 'Arlo is going to be unbearable about this.', prize: 880, preBattle: ['Arlo thinks he’s faster. Watch this.'], postBattle: ['Arlo rides the other lane. The middle one’s for pedestrians, apparently.'] }),
  // Team Overfit's patrol with the stolen TEST set (now "practice questions"): sincere, in a hurry
  t({ id: 'r237_patrol', trainerClass: 'Team Overfit', name: 'Dash', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 21), p('hallucihound', 22, { nickname: 'Hound v3.1' })], loseText: 'We don’t have time to lose! Literally! Look at the sign!', prize: 900, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: 'grass' }),
  // FIX-STORY3: the Overfit crew "borrowing compute" from the culvert's pump controller (main path)
  t({ id: 'cv_crew', trainerClass: 'Team Overfit', name: 'Nell', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_f', party: [p('entropy', 22), p('hallucihound', 23, { nickname: 'Hound v3.3' })], loseText: 'The plan didn’t have a step for you.', prize: 950, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: 'marsh' }),
  // the Bay crossing (Mountain View -> SFO)
  t({ id: 'bay_fisher_a', trainerClass: 'Fisherman', name: 'Pete', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('residual', 26), p('batchnorm', 26)], background: 'bay', loseText: 'The one that got away. That was you.', prize: 1000, preBattle: ['Something’s biting! Oh. It’s you.'], postBattle: ['Forty years on this pier. Caught a lot of fish.', 'Caught a lot of LLMMON. Threw the LLMMON back.'] }),
  t({ id: 'bay_runner', trainerClass: 'Runner', name: 'Lee', sprite: 'trainer_m_front', overworldSprite: 'techie', party: [p('relu', 27)], background: 'bay', loseText: 'Out of breath. Out of LLMMON.', prize: 1040, preBattle: ['Bridge run! Ten kilometres! Want to slow me down?'], postBattle: ['ReLU never gets tired. Anything below zero, it just ignores.', 'I’m trying that with my legs.'] }),
  t({ id: 'bay_fisher_b', trainerClass: 'Fisherwoman', name: 'Ruth', sprite: 'trainer_f_front', overworldSprite: 'elder', party: [p('dropout', 25)], background: 'bay', loseText: 'Snapped my line. And my streak.', prize: 1040, preBattle: ['I fish off this rail every morning. Battles are the bycatch.'], postBattle: ['The fog comes in at four. Then you can’t see the city at all.', 'It’s still there. You just have to remember.'] }),
  t({ id: 'bay_cyclist', trainerClass: 'Cyclist', name: 'Iris', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('gemini_flash', 26), p('mistral_medium', 27)], background: 'bay', loseText: 'Headwind. Both ways. Every day.', prize: 1060, preBattle: ['The broken span? I ride a raft across. Don’t ask.'], postBattle: ['The rough water only calms if you NORMALIZE it.', 'Ioffe’s badge does it. I just paddle.'] }),
  t({ id: 'bay_fisher_c', trainerClass: 'Fisherman', name: 'Ike', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('batchnorm', 27), p('residual', 27)], background: 'bay', loseText: 'Even the gulls are laughing.', prize: 1060, preBattle: ['Fish aren’t biting. Trainers are. Let’s go!'], postBattle: ['A cargo plane went over this morning, gold and white.', 'Lower than they usually fly. Like it was in a hurry.'] }),
  t({ id: 'bay_traveler', trainerClass: 'Traveler', name: 'Yan', sprite: 'trainer_m_front', overworldSprite: 'commuter', party: [p('gemma_4', 26)], background: 'bay', loseText: 'Missed my flight. Worth it.', prize: 1100, preBattle: ['Two hours early for my flight. Battle me. Please. I’m so bored.'], postBattle: ['Security’s a switchback. Shoes off, belt off, orbs in the tray.'] }),
  // SFO concourse
  t({ id: 'sfo_pilot', trainerClass: 'Captain', name: 'Osei', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('gemma_4', 27), p('mistral_medium', 27)], loseText: 'This is your captain. We have lost.', prize: 1200, preBattle: ['Captain speaking. We’ll be battling at a cruising altitude of... here.'], postBattle: ['The walkways are faster than walking. Unless you walk on them backwards.'] }),
  t({ id: 'sfo_attendant', trainerClass: 'Flight Attendant', name: 'Suki', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('gemini_flash', 27)], loseText: 'Please return your LLMMON to the upright position.', prize: 1200, preBattle: ['Before we begin: in the event of a battle, your LLMMON will drop from above.'], postBattle: ['The Scorewell people have the whole of Gate A1 today.', 'Balloons. A podium. A mascot. Very on-brand.'] }),
  t({ id: 'sfo_business', trainerClass: 'Frequent Flyer', name: 'Grant', sprite: 'trainer_m_front', overworldSprite: 'vc', party: [p('command_a', 29)], loseText: 'Downgraded. To economy. Of winning.', prize: 1300, preBattle: ['Two million miles. I don’t lose. I get upgraded.'], postBattle: ['Lounge is that way. The snacks are rated. The ratings are rated.'] }),
  t({ id: 'sfo_grunt_a', trainerClass: 'Team Overfit', name: 'Juno', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_m', party: [p('entropy', 28), p('hallucihound', 29, { nickname: 'Hound v4.0rc' })], loseText: 'The release candidate... was not a candidate.', prize: 1300, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: 'campus' }),
  // FIX-STORY3: SFO as a set piece. The baggage hall (optional), Concourse B (the other way to the
  // gate), the airside service corridor (on the way to the tarmac: the mechanic watches the way in)
  t({ id: 'sfo_handler', trainerClass: 'Baggage Handler', name: 'Ines', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('residual', 28), p('batchnorm', 28)], loseText: 'Lost in transit. Me, I mean.', prize: 1200, preBattle: ['You rode the belt? Nobody rides the belt. Battle!'], postBattle: ['Every bag comes out somewhere. Eventually.'] }),
  t({ id: 'sfo_grunt_b', trainerClass: 'Team Overfit', name: 'Odie', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 28), p('hallucihound', 28, { nickname: 'Hound v4.0b' })], loseText: 'The beta was not ready. I said that. Quietly.', prize: 1200, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: 'campus' }),
  t({ id: 'sfo_chef', trainerClass: 'Chef', name: 'Amara', sprite: 'trainer_f_front', overworldSprite: 'woman', party: [p('mistral_medium', 28)], loseText: 'Overcooked. Me, not the noodles.', prize: 1200, preBattle: ['Lunch rush is over. Battle rush is on!'], postBattle: ['Everything here has a star rating except my noodles.', 'I took the sign down. People just eat them now.'] }),
  t({ id: 'sfo_student', trainerClass: 'Exchange Student', name: 'Tomas', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('gemma_4', 27), p('glove', 28)], loseText: 'I’ll write home about this. Not the losing part.', prize: 1200, preBattle: ['My flight’s delayed. My battles are not.'], postBattle: ['Back home we say a test you’ve seen is a story, not a test.'] }),
  t({ id: 'sfo_mechanic', trainerClass: 'Ramp Mechanic', name: 'Lou', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('relu', 29), p('residual', 29)], loseText: 'Torque spec: exceeded. By you.', prize: 1300, preBattle: ['Airside! Staff only! ...Tess sent you? Fine. Battle first.'], postBattle: ['The blast door only opens with both carts parked in their bays.', 'Rule’s older than me. Carts on the apron end up in engines.'] }),
  // the act-break boss: Admin Margin, Head of Launch (fictional), on the tarmac by the cargo plane
  t({ id: 'sfo_admin', trainerClass: 'Overfit Admin', name: 'Margin', sprite: 'admin_margin_front', overworldSprite: 'admin_margin', music: 'battle_overfit', lastMonMusic: 'leader_last', background: 'tarmac',
    party: [p('entropy', 28, { ivs: iv(12) }), p('softmax', 28, { ivs: iv(12) }), p('hallucihound', 30, { ivs: iv(13), nickname: 'Hound v4.0', moves: ['goodhart', 'overfit_slam', 'confabulate', 'fake_citation'] })],
    loseText: 'We were on schedule. We are still on schedule. I don’t understand.', prize: 2800, aiTier: 'leader', arena: OVERFIT, preBattle: ['Launch window is 10:41. Nobody touches the rack.'] }),
)

// ── Stage 3b (CONTENT-S3B): Mountain View, the Stream Tower (Gym 4), Ioffe ─────────────
// The tower's trainers use the leader's own rule (stage_reset), so the player meets it three times.
// Ren's "eval-tuned" hound is the EVAL light in battle (arena eval_light: polite and unhurtable
// while the light is on, x1.5 when it is off; the light starts as the player's overworld lamp).
const GYM4 = [{ id: 'stage_reset' }]
TRAINER_LIST.push(
  t({ id: 'mv_cyclist', trainerClass: 'Cyclist', name: 'Pablo', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('tanh', 25), p('relu', 24)], loseText: 'Flat tyre. Flat everything.', prize: 860 }),
  t({ id: 'mv_swimmer', trainerClass: 'Swimmer', name: 'Nils', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('batchnorm', 26), p('dropout', 26)], loseText: 'Out of my depth. Literally.', prize: 880 }),
  t({ id: 'mv_coder', trainerClass: 'Engineer', name: 'Rui', sprite: 'engineer_front', overworldSprite: 'techie', party: [p('residual', 26), p('gemma_4', 26)], loseText: 'Rolling back to the last checkpoint.', prize: 880, aiTier: 'smart' }),
  t({ id: 'mv_ren', trainerClass: 'Team Overfit', name: 'Ren', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('hallucihound', 26, { nickname: 'Hound v3.9', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'static_howl'] })], loseText: 'It has never lost a graded match!', prize: 940, aiTier: 'smart', arena: [{ id: 'eval_light' }], music: 'battle_overfit', background: 'campus', introText: 'Overfit Ren and his eval-tuned hound want to battle!' }),
  t({ id: 'gym4_a', trainerClass: 'Ace', name: 'Ayo', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('relu', 27), p('batchnorm', 26)], loseText: 'Pinned at the bottom of my bar. Again.', prize: 1000, aiTier: 'smart', arena: GYM4, background: 'gym_tower' }),
  t({ id: 'gym4_b', trainerClass: 'Ace', name: 'Bo', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('dropout', 27), p('tanh', 27)], loseText: 'Twelve layers of losing. Compounding.', prize: 1040, aiTier: 'smart', arena: GYM4, background: 'gym_tower' }),
  t({ id: 'gym4_c', trainerClass: 'Scholar', name: 'Cy', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('residual', 26), p('inception', 26), p('batchnorm', 27)], loseText: 'Re-centred. Re-scaled. Still lost.', prize: 1080, aiTier: 'smart', arena: GYM4, background: 'gym_tower' }),
)

// ── Stage 4b (CONTENT-S4B): Waterloo and the Wave Tower (Gym 6) ─────────────
// The tower's trainers use the leader's rule (receptive_field: same-type hits on back-to-back turns fuse,
// x1.2 / x1.35 / x1.5 at 2 / 4 / 8 here; a status move or a switch breaks the other side's field), so the
// player meets it three times before van den Oord, whose own arena fuses far harder at a pair of pairs (x1.1 / x3.5 / x5:
// Leader balance, docs/BATTLE_API.md; a player who never goes quiet eats the x3.5). INTEG-S4: his team 37 / 38 / 40 / 42
// (ace at the no-grind arrival) with held items and one Big Patch. Town trainers carry the area's sequence and
// vision components (STORY_BIBLE §8: Highway 401, Waterloo: RNN, LSTM, GRU, CNN).
const GYM6 = [{ id: 'receptive_field' }]
TRAINER_LIST.push(
  t({ id: 'gym6_a', trainerClass: 'Sound Tech', name: 'Ines', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('rnn', 33), p('pixelcnn', 33)], loseText: 'Out of phase. Completely.', prize: 1500, aiTier: 'smart', arena: GYM6, background: 'gym_wave' }),
  t({ id: 'gym6_b', trainerClass: 'Grad Student', name: 'Oskar', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('cnn', 32), p('lstm', 33, { moves: ['next_token', 'recur', 'long_memory', 'forget_gate'] })], loseText: 'My stairs skipped the wrong steps.', prize: 1560, aiTier: 'smart', arena: GYM6, background: 'gym_wave' }),
  t({ id: 'gym6_c', trainerClass: 'Ace', name: 'Rhea', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('vq_vae', 34), p('rnn', 33), p('cnn', 33)], loseText: 'Shape mismatch. On my side.', prize: 1620, aiTier: 'smart', arena: GYM6, background: 'gym_wave' }),
  t({ id: 'wl_student', trainerClass: 'Engineering Student', name: 'Priyanka', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('cnn', 32), p('rnn', 33)], loseText: 'I will be filing a bug report. Against myself.', prize: 1300 }),
  t({ id: 'wl_hockey', trainerClass: 'Rink Rat', name: 'Marc', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('rnn', 33), p('cnn', 33)], loseText: 'Top shelf. Yours, not mine.', prize: 1340 }),
  t({ id: 'wl_mathie', trainerClass: 'Math Student', name: 'Wen', sprite: 'kid_scientist_front', overworldSprite: 'kid_scientist', party: [p('pixelcnn', 34)], loseText: 'Proof by losing. Q.E.D.', prize: 1360 }),
  t({ id: 'wl_founder', trainerClass: 'Tech Park Founder', name: 'Ashok', sprite: 'trainer_m_front', overworldSprite: 'founder', party: [p('vgg', 33), p('qwen', 34)], loseText: 'We pivot. Immediately.', prize: 1400, aiTier: 'smart' }),
)

// ── Stage 4a (CONTENT-S4A): Toronto, the Backprop Dojo (Gym 5), rival battle 3 ───────────────
// Every dojo fight uses Hinton's rule (cross_entropy, "Probs Minus One": they guess your move as odds,
// brace by them, and step the odds by probs minus the one-hot answer), so the player meets it before
// the leader. Town trainers carry the area's optimizers and old Toronto-school models (STORY_BIBLE §8).
const GYM5 = [{ id: 'cross_entropy' }]
TRAINER_LIST.push(
  t({ id: 'gym5_a', trainerClass: 'Dojo Student', name: 'Ilse', sprite: 'ninja_student_front', overworldSprite: 'girl', party: [p('momentum', 30), p('rmsprop', 30)], loseText: 'My odds were all on the wrong move. All of them.', prize: 1300, aiTier: 'smart', arena: GYM5, background: 'gym_dojo', preBattle: ['A battle first, then the kata. Sensei’s rule: my team guesses your move.'], postBattle: ['You kept changing moves, and my bars kept chasing you.'] }),
  t({ id: 'gym5_b', trainerClass: 'Dojo Student', name: 'Ravi', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('capsule', 30), p('boltzmann_machine', 29)], loseText: 'The odds moved. Just not fast enough.', prize: 1340, aiTier: 'smart', arena: GYM5, background: 'gym_dojo', preBattle: ['Watch the bars over your moves. Every turn they take a step.'], postBattle: ['The one you just used goes up by one minus its odds. Every time.'] }),
  t({ id: 'gym5_c', trainerClass: 'Black Belt', name: 'Mei', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('kimi', 28), p('command_a', 29)], loseText: 'Shapes, odds, all of it. You did your kata.', prize: 1400, aiTier: 'smart', arena: GYM5, background: 'gym_dojo', preBattle: ['Black belt. I check every gradient twice. Let’s see yours.'], postBattle: ['Carry the shapes, not the numbers. The numbers follow.'] }),
  // the rink (day): hockey drill regulars; the PATH: two commuters who battle on the way to work
  t({ id: 'to_skater_a', trainerClass: 'Rink Rat', name: 'Gord', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('momentum', 30), p('command_r', 30)], loseText: 'That was my fault. Sorry.', prize: 1200, background: 'ice_lake', preBattle: ['Here for the drill? Battle first.'], postBattle: ['Coach says stop against something. The ice won’t stop you.'] }),
  t({ id: 'to_skater_b', trainerClass: 'Figure Skater', name: 'Anouk', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('boltzmann_machine', 29), p('kimi', 28)], loseText: 'I fell. Gracefully, I hope.', prize: 1240, background: 'ice_lake', preBattle: ['A triple loop, then a battle. Or a battle, then the loop.'], postBattle: ['Plan the whole glide before you push off. Then push.'] }),
  t({ id: 'path_commuter', trainerClass: 'Commuter', name: 'Sanjay', sprite: 'commuter_m_front', overworldSprite: 'commuter', party: [p('rmsprop', 30), p('deepseek_flash', 30)], loseText: 'Late again. Worth it.', prize: 1200, preBattle: ['Underground all winter. I haven’t seen the sky since November.'], postBattle: ['The PATH signs are colour-coded. Nobody knows the code.'] }),
  t({ id: 'path_coder', trainerClass: 'Coder', name: 'Mira', sprite: 'trainer_f_front', overworldSprite: 'techie', party: [p('capsule', 31)], loseText: 'I should have written a test for that.', prize: 1220, preBattle: ['Lunch break! Twenty minutes. Let’s make it ten.'], postBattle: ['My code passed every test. Then I wrote a new test.'] }),
)

// Rival battle 3 (the rink at night): Yilong's Grok has evolved; the counter-starter at its middle stage
// with its lab move; an open model and a quick one up front. FIX-S4A: a leader-class fight (BATTLE_API
// "Leader balance"): four LLMMON, leader AI, a held item and a Big Patch, every moveset fixed (a learnset
// step at 28-30 used to swing it by 40 points), levels per starter so a sensible player wins 70-90% first
// try at the real no-grind Toronto arrival (Lv32-34) and a careless one loses most (progression.test.ts).
const YILONG3: Record<string, { counter: [number, string[]]; lv: [number, number, number] }> = {
  // you chose Claude: he carries GPT (OpenAI beats Anthropic), with its lab move: switch it out
  claude_fable: { counter: [22, ['reasoning_effort', 'focus_token', 'autocomplete', 'jailbreak']], lv: [23, 23, 34] },
  // you chose GPT: he carries GLM (Zhipu beats OpenAI)
  gpt_5_5: { counter: [28, ['graph_paw', 'pattern_guard', 'graph_reason', 'thinking_mode']], lv: [26, 26, 31] },
  // you chose GLM: he carries Claude (Anthropic beats Zhipu)
  glm: { counter: [32, ['warm_nudge', 'guardrail', 'artifact', 'self_critique']], lv: [28, 28, 33] },
}
function yilong3(playerStarter: string): TrainerDef {
  const evo: Record<string, string> = { gpt_5_5: 'gpt_5_5_thinking', glm: 'glm_plus', claude_fable: 'claude_sonnet' }
  const starter = evo[RIVAL_STARTER_FOR[playerStarter]]
  const k = YILONG3[playerStarter]
  return {
    ...YILONG,
    id: `rival_yilong3_${playerStarter}`,
    party: [
      p('llama_maverick', k.lv[0], { moves: ['herd_charge', 'long_trail', 'fleece_wall', 'augment'] }),
      p('deepseek_flash', k.lv[1], { moves: ['deep_think', 'quick_reply', 'distill', 'autocomplete'] }),
      p(starter, k.counter[0], { moves: k.counter[1] }),
      p('grok_heavy', k.lv[2], { heldItem: 'lab_pin', moves: ['hot_take', 'fun_mode', 'big_brain', 'heavy_thinking'] }),
    ],
    preBattle: ['Under the lights. I’ve posted the result already. Let’s make it true.'],
    loseText: 'Okay. Deleting the post. Drafting a better one.',
    postBattle: ['Bench. Bag. Don’t read the note.'],
    prize: 3000,
    aiTier: 'leader',
    items: { big_patch: 1 },
    background: 'ice_lake',
  }
}
for (const mine of Object.keys(RIVAL_STARTER_FOR)) TRAINER_LIST.push(yilong3(mine))

// ── Stage 4c (CONTENT-S4C): Highway 401, the relay station, Maple Hollow ───────────────
// The long snow route from Toronto to Waterloo bridges Hinton (Lv28-30) and van den Oord (Lv40-42):
// route trainers carry the 401's sequence and vision components (STORY_BIBLE §8: RNN, LSTM, GRU, CNN)
// plus what the road crews and truckers brought along. Tuned with progression.test.ts (a typical
// player leaves Toronto about Lv34-36 and reaches Waterloo about Lv37-39). The relay-station
// dungeon: Team Overfit Rio at the control-room door and Admin Uptime, who runs Proxy's
// "facility pilot" there (fictional, sincere: the number has never looked better).
TRAINER_LIST.push(
  t({ id: 'h401_crew', trainerClass: 'Road Crew', name: 'Dale', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('gru', 32), p('cnn', 32), p('momentum', 31)], background: 'snow_route', loseText: 'Road’s closed. So is this battle.', prize: 1360, preBattle: ['Whoa, whoa. Road’s shut, kid. But I’ve got ten minutes for a battle.'], postBattle: ['Transport jack-knifed at dawn. Took out all four lanes.', 'Go round by the fields. Mind the ponds. They don’t stop you, you stop them.'] }),
  t({ id: 'h401_sled_a', trainerClass: 'Snowmobiler', name: 'Chantal', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('gru', 32), p('cnn', 32)], background: 'snow_route', loseText: 'Out of gas. Out of LLMMON. Out of breath.', prize: 1380, preBattle: ['Trail’s groomed all the way to the millpond! Race you. Battle first!'], postBattle: ['My GRU remembers the trail with two little gates.', 'One says what to keep. One says what to forget. Smart sled.'] }),
  t({ id: 'h401_sled_b', trainerClass: 'Snowmobiler', name: 'Luc', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('cnn', 33), p('gru', 33), p('vgg', 31)], background: 'snow_route', loseText: 'Spun out. Into a snowbank. Of losing.', prize: 1400, preBattle: ['You came across the field on foot? In this? Respect. Battle!'], postBattle: ['The millpond’s glare ice. You push off and you go till you hit something.', 'So pick what you hit.'] }),
  t({ id: 'h401_snowshoe', trainerClass: 'Snowshoer', name: 'Ingrid', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('cnn', 31), p('rnn', 32)], background: 'snow_route', loseText: 'Snowshoes are for walking. Not for losing. Apparently both.', prize: 1440, preBattle: ['The escarpment drops here. You can hop down the ledges. Up is harder.'], postBattle: ['You can always go down a ledge. Coming back up takes a trick.', 'Some gym badge or other. I just take the long way.'] }),
  t({ id: 'h401_trucker', trainerClass: 'Trucker', name: 'Bev', sprite: 'trainer_f_front', overworldSprite: 'woman', party: [p('momentum', 34), p('gru', 33), p('boltzmann_machine', 32)], background: 'snow_route', loseText: 'Ten-four. That’s a loss.', prize: 1500, preBattle: ['Six hours in this queue. Battle me before I start singing again.'], postBattle: ['Thirty years on the 401. Never seen it shut both ways.', 'The plough’s at the service centre. Waiting on something. Always waiting on something.'] }),
  t({ id: 'h401_salt', trainerClass: 'Road Crew', name: 'Sal', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('gru', 34), p('rnn', 34), p('gru', 35)], background: 'snow_route', loseText: 'Couldn’t see that coming. Couldn’t see anything.', prize: 1520, preBattle: ['Who’s there?! Oh, a trainer. In a whiteout. Course you are.'], postBattle: ['Follow the poles. Orange tops, every few steps.', 'If you can’t see the next one, stop and look again. Don’t guess.'] }),
  t({ id: 'h401_fisher_a', trainerClass: 'Ice Fisher', name: 'Walt', sprite: 'hiker_front', overworldSprite: 'elder', party: [p('gru', 34), p('boltzmann_machine', 34), p('cnn', 34)], background: 'ice_lake', loseText: 'The fish are laughing. I can hear them.', prize: 1460, preBattle: ['Shh! You’ll scare the... oh, forget it. Battle.'], postBattle: ['Forty winters on this lake. The hole freezes over every night.', 'Every morning I cut it again. That’s ice fishing. Mostly cutting.'] }),
  t({ id: 'h401_fisher_b', trainerClass: 'Ice Fisher', name: 'Marie', sprite: 'trainer_f_front', overworldSprite: 'woman', party: [p('cnn', 33), p('rnn', 33)], background: 'ice_lake', loseText: 'Bah. Skunked twice in one day.', prize: 1480, preBattle: ['Nothing biting since dawn. Something has to. You!'], postBattle: ['Things come up through the hole that have no business in a lake.', 'Last week, a DeepSeek. It said it was from the deep end.'] }),
  t({ id: 'h401_coop_a', trainerClass: 'Co-op Student', name: 'Jun', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('cnn', 33), p('lstm', 32, { moves: ['recur', 'long_memory', 'forget_gate', 'next_token'] }), p('gru', 33)], background: 'snow_route', loseText: 'I will be late for my first day. Again.', prize: 1500, preBattle: ['Our carpool’s in the ditch. Four co-op students, one shovel.', 'Battle me while Bea digs?'] }),
  t({ id: 'h401_coop_b', trainerClass: 'Co-op Student', name: 'Bea', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('gru', 33), p('vgg', 31)], background: 'snow_route', loseText: 'Fine. You dig, then.', prize: 1540, preBattle: ['I’m not digging. I’m battling. Different skill set.'], postBattle: ['First co-op term starts Monday. In Waterloo. If we ever get there.'] }),
  t({ id: 'h401_skier', trainerClass: 'Skier', name: 'Petra', sprite: 'ace_f_front', overworldSprite: 'trainer_f', party: [p('gru', 33), p('vgg', 31), p('lstm', 31)], background: 'ice_lake', aiTier: 'smart', loseText: 'Wiped out on the flat. Embarrassing.', prize: 1700, preBattle: ['You got across the top pond? With the blocks? Okay. Now me.'], postBattle: ['Push the block first, then ride the ice to it. Order matters.'] }),
  // the relay station (dungeon; FIX-S4C): six fights. Scorewell's own techs (sincere: "don't touch the
  // panels") and Team Overfit's Proxy-tuned guardians, all under the pilot's `uptime` rule (it tops a
  // guardian back up each turn unless a status move blinds its sensor). Admin Uptime is the boss; her ace
  // sits at the typical arrival level (Lv36), below van den Oord one town on.
  t({ id: 'h401_tech_a', trainerClass: 'Scorewell Tech', name: 'Anouk', sprite: 'commuter_f_front', overworldSprite: 'commuter_f', party: [p('cnn', 33, { nickname: 'Rack Guard' })], loseText: 'Okay. Okay. Just... don’t touch the panels. Please?', prize: 1500, aiTier: 'smart', arena: UPTIME, background: 'datacentre' }),
  t({ id: 'h401_grunt_b', trainerClass: 'Team Overfit', name: 'Pell', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('hallucihound', 33, { nickname: 'Hound v4.0', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'The racks are fine! Look at them! Green!', prize: 1560, aiTier: 'smart', arena: OVERFIT_UPTIME, music: 'battle_overfit', background: 'datacentre' }),
  t({ id: 'h401_grunt', trainerClass: 'Team Overfit', name: 'Rio', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 35), p('hallucihound', 35, { nickname: 'Hound v4.1', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'The number’s still a hundred. I don’t feel a hundred.', prize: 1600, aiTier: 'smart', arena: OVERFIT_UPTIME, music: 'battle_overfit', background: 'datacentre' }),
  t({ id: 'h401_grunt_c', trainerClass: 'Team Overfit', name: 'Dee', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_f', party: [p('markov_chain', 34, { nickname: 'Coolant Loop' })], loseText: 'It’s freezing in here and the number didn’t even move.', prize: 1620, aiTier: 'smart', arena: OVERFIT_UPTIME, music: 'battle_overfit', background: 'datacentre' }),
  t({ id: 'h401_tech_b', trainerClass: 'Scorewell Tech', name: 'Bram', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('cnn', 34, { nickname: 'Sensor Cam' })], loseText: 'I set the target myself. A hundred. It seemed so tidy.', prize: 1640, aiTier: 'smart', arena: UPTIME, background: 'datacentre' }),
  t({ id: 'h401_admin', trainerClass: 'Overfit Admin', name: 'Uptime', sprite: 'overfit_admin_front', overworldSprite: 'overfit_admin', music: 'battle_overfit', lastMonMusic: 'leader_last', background: 'datacentre',
    party: [p('entropy', 35, { ivs: iv(12) }), p('markov_chain', 35, { ivs: iv(12) }), p('hallucihound', 36, { ivs: iv(13), nickname: 'Hound v4.2', moves: ['goodhart', 'overfit_slam', 'confabulate', 'fake_citation'] })],
    loseText: 'A hundred percent. It still says a hundred percent.', prize: 3200, aiTier: 'leader', arena: OVERFIT_UPTIME, preBattle: ['Uptime’s at a hundred. Nobody touches the console.'] }),
)

// ── Stage 5b (CONTENT-S5B): the ferry (rival battle 4), the lake crossing, Redmond, the Token Works (Gym 8) ──────
// The ferry M/V Leschi II crosses Lake Washington from Seattle's pier; its passengers carry the city's components
// and models (STORY_BIBLE §8: Seattle, Redmond). The lake crossing from the east landing (the floating bridge, the
// slough trail) brings a no-grind player from the gym 7 band (leaves Seattle ~Lv47-49) toward the gym 8 band (50-53).
// Tuned with progression.test.ts (route trainers >= 85% first try for the typical player).
TRAINER_LIST.push(
  // the ferry: car deck, passenger deck, cabins, top deck
  t({ id: 'fy_trucker', trainerClass: 'Trucker', name: 'Gwen', sprite: 'trainer_f_front', overworldSprite: 'woman', party: [p('llama_maverick', 40), p('layernorm', 41)], background: 'ferry_deck', loseText: 'Parking brake on. Pride off.', prize: 1760, preBattle: ['Forty minutes across, every day. I battle to stay awake.'], postBattle: ['Car deck’s the best seat. Nobody looks at the lake from here.', 'Nobody but me and the gulls.'] }),
  t({ id: 'fy_cyclist', trainerClass: 'Cyclist', name: 'Tobias', sprite: 'trainer_m_front', overworldSprite: 'ace_m', party: [p('gelu', 42)], background: 'ferry_deck', loseText: 'Flat tyre. Flat everything.', prize: 1780, preBattle: ['Bike on board, legs on standby. Let’s go!'], postBattle: ['Redmond calls itself the bicycle capital of the Northwest.', 'I ride there to check. Every week. Still true.'] }),
  t({ id: 'fy_student', trainerClass: 'Intern', name: 'Mateo', sprite: 'ace_m_front', overworldSprite: 'techie', party: [p('qwen', 40), p('positional_encoding', 41)], background: 'ferry_deck', loseText: 'My first day and I already have a bug report.', prize: 1800, preBattle: ['First day at a print shop in Redmond! Practice battle?'], postBattle: ['My manager says the shop counts everything in tokens.', 'Even the coffee. Just one token: it’s that common.'] }),
  t({ id: 'fy_fan', trainerClass: 'Ferry Fan', name: 'Harold', sprite: 'hiker_front', overworldSprite: 'elder', party: [p('layernorm', 41), p('bert', 40)], background: 'ferry_deck', loseText: 'Steady as she goes. Not me, though.', prize: 1820, preBattle: ['There were ferries on this lake before the bridges.', 'I ride the one that’s left. Battle, and I’ll tell you about them!'], postBattle: ['The old boats ran across the lake for decades.', 'Then the floating bridges came. Now there’s just this one, on storm days.'] }),
  t({ id: 'fy_napper', trainerClass: 'Night Owl', name: 'Otto', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('attention_head', 42)], background: 'ferry_deck', loseText: 'I was awake the whole time. Mostly.', prize: 1840, preBattle: ['Mmf... who turned the light on? Fine. One battle. Then sleep.'], postBattle: ['I sleep on every crossing. Forty minutes is a whole nap.'] }),
  t({ id: 'fy_tourist', trainerClass: 'Tourist', name: 'Keiko', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('gemini_pro', 40), p('kimi', 39)], background: 'ferry_deck', loseText: 'I got a great photo of losing.', prize: 1800, preBattle: ['Rain on the lake! It’s perfect! Battle me while the light’s good!'], postBattle: ['I came for the mountain. It’s behind the clouds.', 'Everyone says it’s there. I believe them.'] }),
  // the lake crossing: the east landing, the floating bridge, the reeds and the slough trail into Redmond
  t({ id: 'lk_rower', trainerClass: 'Rower', name: 'Signe', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('qwen', 41), p('wordpiece', 41)], background: 'water', loseText: 'Out of stroke. Out of breath.', prize: 1860, preBattle: ['Eight rowers, one rhythm. You look out of sync. Battle!'], postBattle: ['Crew trains on the cut by the university, then out here.', 'Eight of us, pulling as one. Then we merge into one boat-word.'] }),
  t({ id: 'lk_jogger', trainerClass: 'Bridge Runner', name: 'Femi', sprite: 'trainer_m_front', overworldSprite: 'ace_m', party: [p('byte', 42), p('gelu', 41)], background: 'water', loseText: 'Pace: gone.', prize: 1880, preBattle: ['A floating bridge! It moves when the wind does. Keep up!'], postBattle: ['The bridge floats on pontoons. Concrete boxes full of air.', 'It sways a bit in a storm. That’s how it doesn’t break.'] }),
  t({ id: 'lk_fisher', trainerClass: 'Angler', name: 'Nadia', sprite: 'commuter_f_front', overworldSprite: 'woman', party: [p('qwen', 40), p('wordpiece', 39)], background: 'water', loseText: 'The one that got away was me.', prize: 1880, preBattle: ['Shh. Something’s biting. Oh. It’s you.'], postBattle: ['The rain brings the fish up. And the trainers.'] }),
  t({ id: 'lk_kayaker', trainerClass: 'Kayaker', name: 'Duncan', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('layernorm', 39), p('sentencepiece', 40)], background: 'water', loseText: 'Capsized. Metaphorically.', prize: 1900, preBattle: ['You came out here on a raft? Respect. Battle!'], postBattle: ['The slough runs one way. Paddle with it and you fly.', 'Against it, you learn things about yourself.'] }),
  t({ id: 'lk_birder', trainerClass: 'Birdwatcher', name: 'Lorna', sprite: 'commuter_f_front', overworldSprite: 'woman', party: [p('byte', 41), p('phi', 39)], background: 'marsh', loseText: 'I’m logging that as a rare sighting. A loss.', prize: 1920, preBattle: ['Great blue herons nest in those trees. Quietly now... battle!'], postBattle: ['A heron stands still for an hour, then strikes once.', 'I keep telling my LLMMON. They keep striking every turn.'] }),
  t({ id: 'lk_houseboat', trainerClass: 'Houseboater', name: 'Clem', sprite: 'hiker_front', overworldSprite: 'elder', party: [p('command_a', 39), p('qwen', 39)], background: 'water', loseText: 'Ahoy. Ahoy-no.', prize: 1940, preBattle: ['Welcome aboard! Battle, then tea. Or the other way.'], postBattle: ['The house rocks when a boat goes by. You stop noticing.', 'Then you go ashore and the ground feels wrong.'] }),
  t({ id: 'lk_sailor', trainerClass: 'Sailor', name: 'Ezra', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('gemini_pro', 43), p('sentencepiece', 43)], background: 'water', aiTier: 'smart', loseText: 'Becalmed. In a storm. Impressive.', prize: 2100, preBattle: ['Rough water past the reeds. Only raft people get out here.', 'So you’re raft people. Prove it!'], postBattle: ['There’s a cove behind my mooring. I won’t say what’s in it.'] }),
  t({ id: 'lk_cyclist', trainerClass: 'Cyclist', name: 'Zoe', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('wordpiece', 43), p('qwen', 42)], background: 'marsh', loseText: 'Chain off. Spirit off.', prize: 1960, preBattle: ['The slough trail runs straight into Redmond. Race you there!'], postBattle: ['Redmond’s print shops print the bike maps. In tokens, they say.'] }),
  // Redmond
  t({ id: 'rd_courier', trainerClass: 'Bike Courier', name: 'Lena', sprite: 'trainer_f_front', overworldSprite: 'ace_f', party: [p('byte', 43), p('wordpiece', 43)], background: 'seattle_rain', loseText: 'Delivery failed. Recipient: me.', prize: 2000, preBattle: ['Proofs for the print shops, rain or shine! Battle on the way!'], postBattle: ['Every shop on Press Row wants its proofs yesterday.'] }),
  t({ id: 'rd_dockhand', trainerClass: 'Dockhand', name: 'Rufus', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('command_a', 41), p('byte', 40)], background: 'seattle_rain', loseText: 'That one goes on the manifest as “dropped”.', prize: 2040, preBattle: ['Paper in, posters out, all day. Battle while the truck backs up.'], postBattle: ['Half the trucks today were for Cascade. Paper, cable, more cable.', 'Somebody up the pass is very busy.'] }),
  t({ id: 'rd_pressman', trainerClass: 'Pressman', name: 'Abel', sprite: 'hiker_front', overworldSprite: 'elder', party: [p('bpe', 44)], background: 'seattle_rain', loseText: 'Out of ink. Out of luck.', prize: 2080, preBattle: ['Forty years on the presses. Show me something new!'], postBattle: ['We set type by hand when I started. Letter by letter.', 'Then we bought blocks of common words. Faster. Same idea.'] }),
)

// Rival battle 4 (the ferry's top deck, in the rain): Yilong has decided to help. His Grok Heavy, the counter-starter at its
// last stage, Llama Maverick and DeepSeek Pro. A leader-class fight (BATTLE_API "Leader balance"): leader AI, held items,
// a Max Patch, every moveset fixed; levels per starter so a sensible player wins 70-90% first try at the real no-grind
// arrival (progression.test.ts LEADERS) and a careless one loses most. INTEG-S5: re-set for the Distill Link party
// (starter Lv49-50, bench Lv44-46): Grok Heavy at the arrival level (48-50), his lead Llama Maverick
// 45-47 (critique L-1: a lead 13 levels under the starter was a walkover); against GPT the counter (GLM Max, super
// effective) stays lower.
const YILONG4: Record<string, { counter: [number, string[]]; lv: [number, number, number] }> = {
  // you chose Claude: he carries GPT 5.5 xhigh (OpenAI beats Anthropic)
  claude_fable: { counter: [43, ['reasoning_effort', 'brute_force', 'big_batch', 'focus_token']], lv: [45, 44, 49] },
  // you chose GPT: he carries GLM Max (Zhipu beats OpenAI)
  gpt_5_5: { counter: [38, ['blank_infill', 'graph_reason', 'analogy', 'thinking_mode']], lv: [45, 43, 48] },
  // you chose GLM: he carries Claude Opus (Anthropic beats Zhipu)
  glm: { counter: [48, ['extended_thinking', 'artifact', 'embed', 'constitution']], lv: [47, 47, 50] },
}
function yilong4(playerStarter: string): TrainerDef {
  const evo: Record<string, string> = { gpt_5_5: 'gpt_5_5_xhigh', glm: 'glm_max', claude_fable: 'claude_opus' }
  const starter = evo[RIVAL_STARTER_FOR[playerStarter]]
  const k = YILONG4[playerStarter]
  return {
    ...YILONG,
    id: `rival_yilong4_${playerStarter}`,
    party: [
      p('llama_maverick', k.lv[0], { moves: ['herd_charge', 'long_trail', 'fleece_wall', 'augment'] }),
      p('deepseek_pro', k.lv[1], { moves: ['deep_think', 'expert_mix', 'distill', 'quick_reply'] }),
      p(starter, k.counter[0], { heldItem: 'cache_berry', moves: k.counter[1] }),
      p('grok_heavy', k.lv[2], { heldItem: 'lab_pin', moves: ['hot_take', 'big_brain', 'heavy_thinking', 'fun_mode'] }),
    ],
    preBattle: ['Not for the post. For the pass. Let’s see if we’re ready.'],
    loseText: 'Okay. We’re ready. You more than me.',
    postBattle: ['I’m going up the pass to help. Not to post. To help.'],
    prize: 4200,
    aiTier: 'leader',
    items: { max_patch: 1 },
    background: 'ferry_deck',
  }
}
for (const mine of Object.keys(RIVAL_STARTER_FOR)) TRAINER_LIST.push(yilong4(mine))

// The Token Works (Gym 8): every gym fight uses Sennrich's rule in its gentle form (a 24-token turn, his trainers'
// replies typeset first so the meter shows what is left, a move that does not fit lands scaled down), so the player
// learns to read the meter before the leader, whose turn is shorter and whose cut is total (see gym8_leader above).
const GYM8 = [{ id: 'token_budget', params: { budget: 18, reserve: true } }]
TRAINER_LIST.push(
  t({ id: 'gym8_a', trainerClass: 'Apprentice', name: 'Pip', sprite: 'kid_scientist_front', overworldSprite: 'kid_scientist', party: [p('byte', 42), p('wordpiece', 42)], loseText: 'I set that whole battle backwards.', prize: 2200, aiTier: 'smart', arena: GYM8, background: 'gym_token', preBattle: ['First week at the Works! Watch the meter: my reply gets set first.'], postBattle: ['The meter shows what’s left after my move. Long names don’t fit.'] }),
  t({ id: 'gym8_b', trainerClass: 'Typesetter', name: 'Vera', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('sentencepiece', 43), p('byte', 42)], loseText: 'Out of sorts. That’s a printing joke.', prize: 2240, aiTier: 'smart', arena: GYM8, background: 'gym_token', preBattle: ['Every letter is a tiny block of metal. I count them in my sleep.'], postBattle: ['A good line fits the chase. A great one has room to spare.'] }),
  t({ id: 'gym8_c', trainerClass: 'Compositor', name: 'Iggy', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('wordpiece', 43), p('phi', 42)], loseText: 'I fused the wrong pair. Again.', prize: 2280, aiTier: 'smart', arena: GYM8, background: 'gym_token', preBattle: ['Three plates. Three merges. Spend one badly and the line won’t fit.'], postBattle: ['The tally never lies. My eyes do. “st” looks so common!'] }),
  t({ id: 'gym8_d', trainerClass: 'Proofreader', name: 'Quinn', sprite: 'commuter_f_front', overworldSprite: 'commuter_f', party: [p('bpe', 43), p('qwen', 43)], loseText: 'Typo. On my side.', prize: 2320, aiTier: 'smart', arena: GYM8, background: 'gym_token', preBattle: ['I read every proof backwards. Catches more mistakes. Battle!'], postBattle: ['Ask a model to spell a word backwards. It sees chunks, not letters.', 'Spelling it out letter by letter first helps.'] }),
  t({ id: 'gym8_e', trainerClass: 'Linotype Operator', name: 'Hedda', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('sentencepiece', 44), p('wordpiece', 43)], loseText: 'Hot metal, cold result.', prize: 2360, aiTier: 'smart', arena: GYM8, background: 'gym_token', preBattle: ['My machine casts a whole line at once. Bytes in, slug out.'], postBattle: ['Japanese, Hindi, emoji: more bytes per letter, so more tokens.', 'Unless the tokenizer learned their merges too.'] }),
  t({ id: 'gym8_f', trainerClass: 'Pressmaster', name: 'Bart', sprite: 'hiker_front', overworldSprite: 'elder', party: [p('byte', 43), p('bpe', 43), p('sentencepiece', 43)], loseText: 'The press stops. So do I.', prize: 2600, aiTier: 'smart', arena: GYM8, background: 'gym_token', preBattle: ['Nobody sees the leader without getting past my press.'], postBattle: ['Rico’s turn is shorter than mine, and a move that doesn’t fit just fails.', 'Know your short moves before you go up.'] }),
)

// ── The finale: Proxy (never catchable) ──────────────────────────────────
TRAINER_LIST.push(
  t({ id: 'proxy_finale', trainerClass: '', name: 'Proxy', sprite: 'proxy', overworldSprite: 'proxy', party: [p('proxy_student', 62, { ivs: iv(15) })], loseText: '', prize: 0, aiTier: 'champion', arena: [{ id: 'proxy_finale', params: { keysAvailable: 4, keysNeeded: 4, maxFailures: 2 } }], introText: 'Proxy is at the top of the board.', music: 'battle_proxy', background: 'leaderboard' }),
)

/**
 * Background / music / last-mon music a trainer gets when its def leaves them out, by class:
 * Leader → gym + battle_leader (+ leader_last), Frontier Four → league + battle_league,
 * Champion → league + battle_champion, Team Overfit / Overfit Admin → campus + battle_overfit,
 * Rival → battle_rival, a gym arena rule (gym trainers) → gym; else grass + battle_trainer.
 */
// ── Stage 5a (CONTENT-S5A): Seattle, the Attention Gym (Gym 7) ─────────────────────────────────────
// Town trainers carry the area's attention components and a model each (STORY_BIBLE §8: Attention Head,
// LayerNorm, Positional Encoding, GELU). The gym's eight trainers are "the eight heads" (A to H; fictional),
// two per room, all under the leader's rule `attention` (his heads' weights over the moves you have shown;
// repeat one move and the focus sharpens, x0.75 to x1.5). Vaswani adds `copy_best_move` (his lead copies the
// strongest move it has seen) and `smart_targeting` is not used (it hit benched mons regardless of play).
const GYM7 = [{ id: 'attention', params: { floor: 0.8, cap: 1.5 } }]
TRAINER_LIST.push(
  t({ id: 'sea_cyclist', trainerClass: 'Cyclist', name: 'Noemi', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('layernorm', 40), p('qwen', 41)], loseText: 'Wet brakes. That’s my story.', prize: 1640, background: 'rain_city', preBattle: ['Rain or shine, I ride. Mostly rain.'], postBattle: ['Seattle has two seasons. Rain, and the week in August.'] }),
  t({ id: 'sea_dev', trainerClass: 'Developer', name: 'Kofi', sprite: 'trainer_m_front', overworldSprite: 'techie', party: [p('attention_head', 40), p('phi', 37)], loseText: 'Ship it. The loss, I mean.', prize: 1680, background: 'rain_city', preBattle: ['Code review! Your team. My team. Now.'], postBattle: ['My Attention Head looks at every token. It still missed you.'] }),
  t({ id: 'sea_fisher', trainerClass: 'Angler', name: 'Bruce', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('positional_encoding', 40), p('gelu', 40), p('layernorm', 41)], loseText: 'The one that got away. Again.', prize: 1700, background: 'rain_city', preBattle: ['Nothing biting. Except you, maybe.'], postBattle: ['The market throws fish. I catch my own.'] }),
  t({ id: 'sea_barista', trainerClass: 'Barista', name: 'Luz', sprite: 'trainer_f_front', overworldSprite: 'barista', party: [p('gelu', 40), p('command_a', 38)], loseText: 'Pulled too long. Bitter.', prize: 1720, background: 'rain_city', preBattle: ['Order up! One battle, extra hot.'], postBattle: ['Latte art is just attention with milk.'] }),
  t({ id: 'sea_hiker', trainerClass: 'Hiker', name: 'Orrin', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('llama_maverick', 41), p('attention_head', 42)], loseText: 'Downhill from here. For me.', prize: 1760, background: 'rain_city', preBattle: ['From the hill you can see the Needle. And you.'], postBattle: ['On a clear day you see the mountain. I hear it’s nice.'] }),
  t({ id: 'sea_student', trainerClass: 'Grad Student', name: 'Pilar', sprite: 'kid_scientist_front', overworldSprite: 'kid_scientist', party: [p('bert', 41), p('positional_encoding', 40)], loseText: 'Masked out. Completely.', prize: 1700, background: 'rain_city', preBattle: ['My BERT reads both ways. Let’s see you.'], postBattle: ['BERT fills in a blank from both sides. GPT only looks back.'] }),
  t({ id: 'sea_sailor', trainerClass: 'Sailor', name: 'Morgan', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('qwen', 40), p('layernorm', 40), p('gelu', 41)], loseText: 'Man overboard. That’s me.', prize: 1800, background: 'rain_city', preBattle: ['Ferry’s not in yet. Battle while we wait!'], postBattle: ['The ferry to Redmond runs once the gym says you’re ready.'] }),
  // Lantern Lab's sparring partner: the battle the probe rig records (the Probe quest, seattle.ts)
  t({ id: 'probe_spar', trainerClass: 'Research Engineer', name: 'Tamsin', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('t5', 41), p('adam', 40)], loseText: 'Recording saved. And my pride, mostly.', prize: 1700, background: 'rain_city' }),
  // the eight heads (A to H), two per room
  t({ id: 'gym7_a', trainerClass: 'Head', name: 'Amara', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('attention_head', 39), p('positional_encoding', 39)], loseText: 'You spread my focus thin.', prize: 1760, aiTier: 'smart', arena: GYM7, background: 'gym' }),
  t({ id: 'gym7_b', trainerClass: 'Head', name: 'Bo', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('bert', 40), p('layernorm', 39)], loseText: 'Nothing to lock onto. Clever.', prize: 1780, aiTier: 'smart', arena: GYM7, background: 'gym' }),
  t({ id: 'gym7_c', trainerClass: 'Head', name: 'Cyrus', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('t5', 39), p('gelu', 40)], loseText: 'Two heads. Both looking the wrong way.', prize: 1800, aiTier: 'smart', arena: GYM7, background: 'gym' }),
  t({ id: 'gym7_d', trainerClass: 'Head', name: 'Dita', sprite: 'kid_scientist_front', overworldSprite: 'kid_scientist', party: [p('positional_encoding', 39), p('attention_head', 39)], loseText: 'My weights summed to one. One loss.', prize: 1820, aiTier: 'smart', arena: GYM7, background: 'gym' }),
  t({ id: 'gym7_e', trainerClass: 'Head', name: 'Emeka', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('layernorm', 40), p('adam', 41)], loseText: 'The highway carried you through.', prize: 1840, aiTier: 'smart', arena: GYM7, background: 'gym' }),
  t({ id: 'gym7_f', trainerClass: 'Head', name: 'Freya', sprite: 'ace_f_front', overworldSprite: 'ace_f', party: [p('gelu', 41), p('bert', 40)], loseText: 'Faded out. Should have taken the highway.', prize: 1860, aiTier: 'smart', arena: GYM7, background: 'gym' }),
  t({ id: 'gym7_g', trainerClass: 'Head', name: 'Goran', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('t5', 40), p('attention_head', 41)], loseText: 'Order mattered. I forgot mine.', prize: 1880, aiTier: 'smart', arena: GYM7, background: 'gym' }),
  t({ id: 'gym7_h', trainerClass: 'Head', name: 'Hana', sprite: 'trainer_f_front', overworldSprite: 'girl', party: [p('transformer_base', 40), p('positional_encoding', 40)], loseText: 'Eight heads, and none of us saw that.', prize: 1900, aiTier: 'smart', arena: GYM7, background: 'gym' }),
)

// ── Stage 5c (CONTENT-S5C): the Cascade pass, Cascade Data Centre ─────────────────────────────────────
// Route trainers on the pass (cascade_forest background), Scorewell techs (sincere, no rule) and Team Overfit (the
// `overfit` rule) in the data centre, two Overfit Admins (leader tier) as the dungeon's bosses: Latency at the network
// core's storage controller, Margin (back from SFO) at the vault. Tuned with progression.test.ts (route and dungeon
// trainers >= 85% first try for the typical player; a no-grind team arrives at about Lv52 and leaves at about 56).
const CP = 'cascade_forest'
const DC = 'data_centre'
TRAINER_LIST.push(
  t({ id: 'cp_logger', trainerClass: 'Logger', name: 'Gunnar', sprite: 'hiker_front', overworldSprite: 'man', party: [p('llama_maverick', 47), p('byte', 46)], loseText: 'Felled. Fair and square.', prize: 2400, background: CP }),
  t({ id: 'cp_hiker', trainerClass: 'Hiker', name: 'Marisol', sprite: 'hiker_front', overworldSprite: 'hiker', party: [p('gelu', 45), p('layernorm', 45)], loseText: 'Okay. I’m sitting down on this wet rock now.', prize: 2440, background: CP }),
  t({ id: 'cp_runner', trainerClass: 'Trail Runner', name: 'Kenji', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', party: [p('positional_encoding', 49)], loseText: 'New personal worst.', prize: 2480, background: CP }),
  t({ id: 'cp_birder', trainerClass: 'Birdwatcher', name: 'Opal', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', party: [p('attention_head', 45), p('bert', 45)], loseText: 'Even the thrush is laughing at me.', prize: 2480, background: CP }),
  t({ id: 'cp_forager', trainerClass: 'Forager', name: 'Wendell', sprite: 'hiker_front', overworldSprite: 'elder', party: [p('llama_maverick', 44), p('wordpiece', 43)], loseText: 'Picked clean. Like my basket.', prize: 2520, background: CP }),
  t({ id: 'cp_climber', trainerClass: 'Climber', name: 'Bao', sprite: 'ace_m_front', overworldSprite: 'ace_m', party: [p('t5', 46), p('layernorm', 45)], loseText: 'Fell off. Into a battle loss.', prize: 2560, aiTier: 'smart', background: CP }),
  t({ id: 'cp_grunt_a', trainerClass: 'Team Overfit', name: 'Fen', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 49), p('hallucihound', 50, { nickname: 'Hound v5.0', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'Hound v5.0, down. The run’s still fine. Probably.', prize: 2600, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: CP }),
  t({ id: 'cp_grunt_b', trainerClass: 'Team Overfit', name: 'Lark', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_f', party: [p('entropy', 47), p('hallucihound', 48, { nickname: 'Hound v5.1', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'Fine. Cross. The spillway will stop you anyway.', prize: 2640, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: CP }),
  t({ id: 'cp_angler', trainerClass: 'Angler', name: 'Dot', sprite: 'trainer_f_front', overworldSprite: 'woman', party: [p('command_a', 45), p('bpe', 45)], loseText: 'The trout saw that.', prize: 2640, background: CP }),
  t({ id: 'cp_driver', trainerClass: 'Scorewell Driver', name: 'Mott', sprite: 'trainer_m_front', overworldSprite: 'commuter', party: [p('distiller', 48)], loseText: 'Signed for. That’s a loss.', prize: 2680, background: CP }),
  t({ id: 'cp_hydro', trainerClass: 'Hydro Tech', name: 'Ilka', sprite: 'engineer_front', overworldSprite: 'engineer', party: [p('quantizer', 46), p('byte', 45)], loseText: 'Tripped my breaker.', prize: 2600, background: 'datacentre' }),
  // the data centre
  t({ id: 'cd_tech_a', trainerClass: 'Scorewell Tech', name: 'Wes', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('lora', 50)], loseText: 'Unpacked. Like those drives.', prize: 2700, aiTier: 'smart', background: DC }),
  t({ id: 'cd_grunt_a', trainerClass: 'Team Overfit', name: 'Ash', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 49), p('hallucihound', 50, { nickname: 'Hound v5.2', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'Hound v5.2... perfect on the practice dock.', prize: 2740, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: DC }),
  t({ id: 'cd_grunt_b', trainerClass: 'Team Overfit', name: 'Mika', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_f', party: [p('entropy', 50), p('markov_chain', 50)], loseText: 'Okay. It needed them. I didn’t ask what for.', prize: 2760, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: DC }),
  t({ id: 'cd_grunt_e', trainerClass: 'Team Overfit', name: 'Pip', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('hallucihound', 51, { nickname: 'Hound v5.3', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'Found. And sweaty.', prize: 2760, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: DC }),
  t({ id: 'cd_tech_b', trainerClass: 'Scorewell Tech', name: 'Rowan', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('quantizer', 51)], loseText: 'Ninety-five point one...', prize: 2800, aiTier: 'smart', background: DC }),
  t({ id: 'cd_grunt_c', trainerClass: 'Team Overfit', name: 'Ty', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', party: [p('softmax', 51), p('hallucihound', 52, { nickname: 'Hound v5.4', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'Every amp. Except the ones you just used.', prize: 2840, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: DC }),
  t({ id: 'cd_admin_a', trainerClass: 'Overfit Admin', name: 'Latency', sprite: 'overfit_admin_front', overworldSprite: 'overfit_admin', music: 'battle_admin', lastMonMusic: 'leader_last', background: DC,
    party: [p('quantizer', 50, { ivs: iv(10) }), p('lora', 50, { ivs: iv(10) }), p('distiller', 50, { ivs: iv(10) }), p('hallucihound', 54, { ivs: iv(11), nickname: 'Hound v5.5', moves: ['goodhart', 'overfit_slam', 'confabulate', 'fake_citation'] })],
    loseText: 'Fine. Change the policy. It’s only copies.', prize: 5200, aiTier: 'leader', items: { big_patch: 1 }, arena: OVERFIT }),
  t({ id: 'cd_tech_c', trainerClass: 'Scorewell Tech', name: 'Imani', sprite: 'commuter_f_front', overworldSprite: 'scholar', party: [p('distiller', 47), p('lora', 47)], loseText: 'Okay. You can be on the list.', prize: 2880, aiTier: 'smart', background: DC }),
  t({ id: 'cd_grunt_d', trainerClass: 'Team Overfit', name: 'Nova', sprite: 'overfit_grunt_f_front', overworldSprite: 'overfit_f', party: [p('entropy', 52), p('hallucihound', 52, { nickname: 'Hound v5.6', moves: ['overfit_slam', 'glitch_bite', 'confabulate', 'fake_citation'] })], loseText: 'Holding... nothing. Held.', prize: 2880, aiTier: 'smart', arena: OVERFIT, music: 'battle_overfit', background: DC }),
  t({ id: 'cd_tech_d', trainerClass: 'Scorewell Tech', name: 'Basil', sprite: 'scholar_front', overworldSprite: 'scholar', party: [p('quantizer', 46), p('distiller', 45)], loseText: 'Ninety-five and a half. So close.', prize: 2920, aiTier: 'smart', background: DC }),
  t({ id: 'cd_admin_b', trainerClass: 'Overfit Admin', name: 'Margin', sprite: 'admin_margin_front', overworldSprite: 'admin_margin', music: 'battle_admin', lastMonMusic: 'leader_last', background: DC,
    party: [p('entropy', 52, { ivs: iv(8) }), p('distiller', 51, { ivs: iv(8) }), p('softmax', 52, { ivs: iv(8) }), p('hallucihound', 56, { ivs: iv(9), nickname: 'Hound v6.0', moves: ['goodhart', 'overfit_slam', 'confabulate', 'fake_citation'] })],
    loseText: 'Fine. Look at the egress log, then. I already have.', prize: 5600, aiTier: 'leader', items: { big_patch: 1 }, arena: OVERFIT }),
)

// CONTENT-S6C: the finale on the Leaderboard (finaleBattle.ts), played as four segments of `proxy_finale`
// (startPhase / endPhase), one battle per phase with a scene between them; each segment starts at its gate (the engine
// sets Proxy's HP) and is retried in place when lost (scriptWhiteOut). Hits on it x0.4 (armor: a fight of phases, not
// one big hit). Phase 4 (CONTENT-S6C fix) is a decision each turn (`keys.decide`): Proxy's offer (bribe / fake / wish) is
// answered by the Adapter Kit then any move / the Probe / the Uncertainty Lens; three wrong reads lose; keysNeeded 13, two
// per held turn, keys set by the script from the delegates the player reached (keysAvailable, keyLabs).
const LBW = 'leaderboard_world'
// CONTENT-S6C (critique BUG-8): one level for the same creature across all four phases (it was 70 / 70 / 66 / 66).
// INTEG-S6: Lv69, a level above the Champion's ace, tuned at the typical player's real party after the Champion (starter
// ~63-64, bench ~61-63; progression.test.ts "the finale"): the whole fight first try with the tools 75-80%, the losses in
// phase 3 (the copies and the greyed menus); at 72 it fell to 47-70%, at 66 it was 90-100%.
const PROXY_LV = 69
const PROXY_FINAL = (n: number, species: string, moves: string[], params: Record<string, unknown>, introText: string): TrainerDef =>
  t({ id: `proxy_final_${n}`, trainerClass: '', name: 'Proxy', sprite: 'proxy', overworldSprite: 'proxy', party: [p(species, PROXY_LV, { ivs: iv(15), moves })], loseText: '', prize: 0,
    aiTier: 'champion', arena: [{ id: 'proxy_finale', params: { startPhase: n, endPhase: n, gates: [0.7, 0.4, 0.15], armor: 0.4, ...params } }], introText, music: `battle_proxy_${n}`, background: n >= 2 ? `${LBW}_glitch` : LBW })
TRAINER_LIST.push(
  PROXY_FINAL(1, 'proxy_student', ['warm_nudge', 'small_talk', 'overfit_slam', 'leaderboard'], { endText: 'Proxy stops performing. It turns to look at the screen.' }, 'Proxy sits up very straight at the top of the board.'),
  PROXY_FINAL(2, 'proxy_needle', ['score_hack', 'goodhart', 'confabulate', 'leaderboard'], { endText: 'Proxy puts down its needle. The screen goes very quiet.' }, 'Proxy picks up a long glowing needle.'),
  PROXY_FINAL(3, 'proxy_ascendant', ['token_flood', 'goodhart', 'confabulate', 'small_talk'], { copySpecies: 'proxy_copy', copies: 4, endText: 'Proxy has nowhere left to run on. It smiles anyway.' }, 'Proxy smiles. Something starts closing, quietly.'),
  PROXY_FINAL(4, 'proxy_ascendant', ['warm_nudge', 'score_hack', 'goodhart', 'small_talk'], { keysAvailable: 13, keysNeeded: 13, keysPerTurn: 2, maxFailures: 3, decide: true }, 'Proxy looks at the keyholes, and then at your team. It smiles.'),
)

// ── Stage 6a (CONTENT-S6A): Victory Road and rival battle 5 (data/trainersSummit.ts) ──
TRAINER_LIST.push(...S6A_TRAINERS)
TRAINER_LIST.push(...S7A_TRAINERS) // CONTENT-S7A: the post-game (rematches, the League again, Turing)

export function trainerDefaults(t: TrainerDef): { background: string; music: string; lastMonMusic?: string } {
  const c = t.trainerClass
  const big = c === 'Leader' || c === 'Frontier Four' || c === 'Champion'
  const background = c === 'Leader' ? 'gym' : c === 'Frontier Four' || c === 'Champion' ? 'league'
    : c === 'Team Overfit' || c === 'Overfit Admin' ? 'campus' : t.arena?.length ? 'gym' : 'grass'
  const music = c === 'Leader' ? 'battle_leader' : c === 'Frontier Four' ? 'battle_league' : c === 'Champion' ? 'battle_champion'
    : c === 'Team Overfit' || c === 'Overfit Admin' ? 'battle_overfit' : c === 'Rival' ? 'battle_rival' : 'battle_trainer'
  return { background: t.background ?? background, music: t.music ?? music, lastMonMusic: t.lastMonMusic ?? (big ? 'leader_last' : undefined) }
}

export const TRAINERS: Record<string, TrainerDef> = Object.fromEntries(TRAINER_LIST.map((t) => [t.id, t]))
