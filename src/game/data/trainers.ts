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
// gone; migrateSave maps their defeated flags.)
const RIVAL_COUNTER: Record<string, { moves: string[]; iv: number; level: number; catchId: string; catchMoves: string[] }> = {
  gpt_5_5: { moves: ['autocomplete', 'focus_token', 'function_call'], iv: 5, level: 5, catchId: 'gemma_4', catchMoves: ['autocomplete', 'small_talk'] }, // vs Claude Fable
  glm: { moves: ['graph_paw', 'pattern_guard', 'graph_reason'], iv: 5, level: 5, catchId: 'mistral_medium', catchMoves: ['autocomplete', 'jailbreak'] }, // vs GPT 5.5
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
// Battle 2: Palo Alto library, ~Lv 22-25. Counter-starter evolved, Grok, a Llama.
function yilong2(playerStarter: string): TrainerDef {
  const evo: Record<string, string> = { gpt_5_5: 'gpt_5_5_thinking', glm: 'glm_plus', claude_fable: 'claude_sonnet' }
  const starter = RIVAL_STARTER_FOR[playerStarter]
  return {
    ...YILONG,
    id: `rival_yilong2_${playerStarter}`,
    party: [p('llama_scout', 22), p('mistral_small', 22), p('grok', 24), p(evo[starter], 24)],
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

// ── Gyms 3-8 leaders (full gyms come in later stages) ─────────────────────
TRAINER_LIST.push(
  t({ id: 'gym3_leader', trainerClass: 'Leader', name: 'Bengio', sprite: 'bengio_front', overworldSprite: 'leader_bengio', badge: 'embedding', party: [p('tanh', 22, { ivs: iv(12) }), p('mlp', 23, { ivs: iv(12) }), p('word2vec', 24, { ivs: iv(12) }), p('embedding', 24, { ivs: iv(11), moves: ['embed', 'next_token', 'long_memory', 'bigram_bite'] })], loseText: 'Your moves were all over the map. In a good way.', prize: 2600, aiTier: 'leader', items: { big_patch: 1 }, arena: [{ id: 'context_window' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym' }),
  t({ id: 'gym4_leader', trainerClass: 'Leader', name: 'Ioffe', sprite: 'ioffe_front', overworldSprite: 'leader_ioffe', badge: 'normal', party: [p('batchnorm', 29, { ivs: iv(13) }), p('dropout', 29, { ivs: iv(13) }), p('inception', 30, { ivs: iv(13) }), p('relu', 32, { ivs: iv(14) })], loseText: 'Fundamentals. Exactly. The Normal Badge is yours.', prize: 3200, aiTier: 'leader', items: { big_patch: 1 }, arena: [{ id: 'stage_reset' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym' }),
  t({ id: 'gym5_leader', trainerClass: 'Leader', name: 'Hinton', sprite: 'hinton_front', overworldSprite: 'leader_hinton', badge: 'chain', party: [p('rmsprop', 35, { ivs: iv(13) }), p('boltzmann_machine', 35, { ivs: iv(13) }), p('capsule', 36, { ivs: iv(14) }), p('alexnet', 37, { ivs: iv(12), moves: ['convolve', 'hidden_layer', 'drop_units', 'fire_neuron'] })], loseText: 'You did it by hand. That is the only way to really know.', prize: 3800, aiTier: 'leader', items: { big_patch: 2 }, arena: [{ id: 'hidden_numbers' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym' }),
  t({ id: 'gym6_leader', trainerClass: 'Leader', name: 'van den Oord', sprite: 'vandenoord_front', overworldSprite: 'leader_vandenoord', badge: 'wave', party: [p('pixelcnn', 40, { ivs: iv(12) }), p('vq_vae', 41, { ivs: iv(12) }), p('lstm', 41, { ivs: iv(12), moves: ['long_memory', 'forget_gate', 'next_token', 'recur'] }), p('wavenet', 42, { ivs: iv(12) })], loseText: 'Quick and decisive. My receptive field never got wide enough.', prize: 4300, aiTier: 'leader', items: { big_patch: 2 }, arena: [{ id: 'history_damage' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym' }),
  t({ id: 'gym7_leader', trainerClass: 'Leader', name: 'Vaswani', sprite: 'vaswani_front', overworldSprite: 'leader_vaswani', badge: 'attention', party: [p('attention_head', 45, { ivs: iv(12) }), p('bert', 46, { ivs: iv(12) }), p('t5', 46, { ivs: iv(12) }), p('adam', 47, { ivs: iv(13) }), p('transformer_base', 48, { ivs: iv(13) })], loseText: 'Attention was not all I needed, it seems.', prize: 4800, aiTier: 'leader', items: { big_patch: 2 }, arena: [{ id: 'smart_targeting' }, { id: 'copy_best_move' }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym' }),
  t({ id: 'gym8_leader', trainerClass: 'Leader', name: 'Sennrich', sprite: 'sennrich_front', overworldSprite: 'leader_sennrich', badge: 'merge', party: [p('byte', 50, { ivs: iv(14) }), p('wordpiece', 51, { ivs: iv(14) }), p('sentencepiece', 51, { ivs: iv(14) }), p('bpe', 53, { ivs: iv(15) })], loseText: 'Short, efficient, merged. You speak tokenizer.', prize: 5300, aiTier: 'leader', items: { big_patch: 2 }, arena: [{ id: 'token_budget', params: { budget: 24 } }], music: 'battle_leader', lastMonMusic: 'leader_last', background: 'gym' }),
)

// ── The League ───────────────────────────────────────────────────────────
TRAINER_LIST.push(
  t({ id: 'league_radford', trainerClass: 'Frontier Four', name: 'Radford', sprite: 'radford_front', overworldSprite: 'league_radford', party: [p('dcgan', 55, { ivs: iv(15) }), p('gpt_1', 55, { ivs: iv(15) }), p('whisper', 56, { ivs: iv(15) }), p('clip', 56, { ivs: iv(15) }), p('gpt_2', 57, { ivs: iv(15) })], loseText: 'Scale was never the whole story.', prize: 6000, aiTier: 'champion', items: { big_patch: 2 }, arena: [{ id: 'warmup' }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league' }),
  t({ id: 'league_howard', trainerClass: 'Frontier Four', name: 'Howard', sprite: 'howard_front', overworldSprite: 'league_howard', party: [p('mingpt', 56, { ivs: iv(15) }), p('awd_lstm', 56, { ivs: iv(15) }), p('lora', 56, { ivs: iv(15) }), p('ulmfit', 58, { ivs: iv(15) })], loseText: 'Pretrain, then fine-tune. You did both.', prize: 6000, aiTier: 'champion', items: { big_patch: 2 }, arena: [{ id: 'base_model', params: { to: 'nanochat', hpFraction: 0.5, turn: 3 } }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league' }),
  t({ id: 'league_li', trainerClass: 'Frontier Four', name: 'Li', sprite: 'li_front', overworldSprite: 'league_li', party: [p('softmax', 57, { ivs: iv(15) }), p('vgg', 58, { ivs: iv(15) }), p('resnet', 58, { ivs: iv(15) }), p('temperature', 59, { ivs: iv(15) })], loseText: 'Measured carefully. You were never just guessing.', prize: 6000, aiTier: 'champion', items: { big_patch: 2 }, arena: [{ id: 'temperature', params: { value: 1.6 } }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league' }),
  t({ id: 'league_russell', trainerClass: 'Frontier Four', name: 'Russell', sprite: 'russell_front', overworldSprite: 'league_russell', party: [p('classifier', 59, { ivs: iv(15) }), p('guardrail', 59, { ivs: iv(15) }), p('rlhf', 59, { ivs: iv(15) }), p('constitution_ai', 61, { ivs: iv(15) })], loseText: 'Your LLMMON trust you. That is the whole lesson.', prize: 6200, aiTier: 'champion', items: { big_patch: 2 }, arena: [{ id: 'refusal' }], music: 'battle_league', lastMonMusic: 'leader_last', background: 'league' }),
  t({ id: 'champion_karpathy', trainerClass: 'Champion', name: 'Karpathy', sprite: 'karpathy_front', overworldSprite: 'prof', party: [
      // One per lecture, in order; only the last one has learned Zero to Hero.
      p('micrograd', 59, { ivs: iv(11), moves: ['backprop', 'descent', 'fire_neuron', 'hidden_layer'] }),
      p('makemore', 59, { ivs: iv(11), moves: ['bigram_bite', 'sample', 'embed', 'next_token'] }),
      p('char_rnn', 60, { ivs: iv(11), moves: ['recur', 'next_token', 'long_memory', 'sample'] }),
      p('mingpt', 60, { ivs: iv(11), moves: ['attend', 'next_token', 'backprop', 'multi_head'] }),
      p('nanogpt', 61, { ivs: iv(11), moves: ['attend', 'multi_head', 'backprop', 'next_token'] }),
      p('nanochat', 62, { ivs: iv(11), moves: ['multi_head', 'self_critique', 'knowledge_transfer', 'zero_to_hero'] }),
    ], loseText: 'You didn’t memorise it. You built it.', prize: 10000, aiTier: 'champion', items: { big_patch: 3 }, arena: [{ id: 'gradient_descent', params: { loss: 3, start: -2 } }], music: 'battle_champion', lastMonMusic: 'leader_last', background: 'league' }),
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
