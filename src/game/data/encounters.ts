// Wild encounter tables, referenced by map `zone` objects (`encounters` property).

export interface EncounterSlot {
  speciesId: string
  /** Relative weight; a table's weights sum to 100 for readability. */
  rate: number
  minLevel: number
  maxLevel: number
}

export interface EncounterTable {
  id: string
  /** Chance (0..1) that one step on a grass tile starts a battle. */
  stepChance: number
  slots: EncounterSlot[]
  /** Arena rules for a scripted encounter that has its own (LeNet's `convolution`); the game's script and the
   * progression sim both read them from here. */
  arena?: Array<{ id: string; params?: Record<string, unknown> }>
}

const TABLE_LIST: EncounterTable[] = [
  {
    id: 'route_101',
    stepChance: 0.1,
    slots: [
      { speciesId: 'gemma_4', rate: 35, minLevel: 2, maxLevel: 4 },
      { speciesId: 'gpt_5_4_mini', rate: 35, minLevel: 2, maxLevel: 4 },
      { speciesId: 'mistral_medium', rate: 25, minLevel: 2, maxLevel: 4 },
      { speciesId: 'gemini_flash', rate: 5, minLevel: 3, maxLevel: 4 },
    ],
  },
  // SoMa Node outskirts / the north end of Route 101 (stage 2): the first components.
  // FIX-CHAIN: Lv6-8 (was 6-9: a Lv9 wild could beat a Lv5-7 starter fresh from Calvin, STAGE2_QA). The
  // floor stays at 6 so the EXP into the Gradient Gym band holds (Lv5-7 put the typical player a level
  // under it); the angler by the pond now rests your team after Calvin, before this grass.
  {
    id: 'route_101_north',
    stepChance: 0.1,
    slots: [
      { speciesId: 'perceptron', rate: 30, minLevel: 6, maxLevel: 8 },
      { speciesId: 'sgd', rate: 30, minLevel: 6, maxLevel: 8 },
      { speciesId: 'sigmoid', rate: 30, minLevel: 6, maxLevel: 8 },
      { speciesId: 'gpt_5_4_mini', rate: 10, minLevel: 7, maxLevel: 8 },
    ],
  },
  // Caltrain Line (stage 2): three dry-grass patches with their own tables. North of the crossing
  // (the patches nearest SoMa): the common components.
  {
    id: 'caltrain_line',
    stepChance: 0.1,
    slots: [
      { speciesId: 'n_gram', rate: 30, minLevel: 10, maxLevel: 12 },
      { speciesId: 'markov_chain', rate: 25, minLevel: 10, maxLevel: 12 },
      { speciesId: 'softmax', rate: 20, minLevel: 10, maxLevel: 12 },
      { speciesId: 'gpt_5_4_mini', rate: 15, minLevel: 10, maxLevel: 12 },
      { speciesId: 'mistral_small', rate: 10, minLevel: 11, maxLevel: 12 },
    ],
  },
  // trackside, between the crossing and Bayshore Halt (under the overpass, the sidings): small fast models
  {
    id: 'caltrain_trackside',
    stepChance: 0.1,
    slots: [
      { speciesId: 'mistral_small', rate: 30, minLevel: 11, maxLevel: 13 },
      { speciesId: 'phi_mini', rate: 25, minLevel: 11, maxLevel: 13 },
      { speciesId: 'markov_chain', rate: 25, minLevel: 11, maxLevel: 12 },
      { speciesId: 'llama_scout', rate: 15, minLevel: 11, maxLevel: 13 },
      { speciesId: 'entropy', rate: 5, minLevel: 12, maxLevel: 13 },
    ],
  },
  // the ledge field south of the halt: Llama Scouts and the rarer components
  {
    id: 'caltrain_ledges',
    stepChance: 0.1,
    slots: [
      { speciesId: 'llama_scout', rate: 30, minLevel: 11, maxLevel: 13 },
      { speciesId: 'softmax', rate: 25, minLevel: 11, maxLevel: 13 },
      { speciesId: 'n_gram', rate: 20, minLevel: 11, maxLevel: 13 },
      { speciesId: 'phi_mini', rate: 15, minLevel: 12, maxLevel: 13 },
      { speciesId: 'entropy', rate: 10, minLevel: 12, maxLevel: 13 },
    ],
  },
  {
    id: 'menlo_park_outskirts',
    stepChance: 0.1,
    slots: [
      { speciesId: 'markov_chain', rate: 20, minLevel: 13, maxLevel: 16 },
      { speciesId: 'softmax', rate: 20, minLevel: 13, maxLevel: 16 },
      { speciesId: 'llama_scout', rate: 15, minLevel: 14, maxLevel: 16 },
      { speciesId: 'mistral_small', rate: 15, minLevel: 14, maxLevel: 16 },
      { speciesId: 'gemma_4', rate: 12, minLevel: 14, maxLevel: 16 },
      { speciesId: 'phi_mini', rate: 10, minLevel: 14, maxLevel: 16 },
      { speciesId: 'entropy', rate: 8, minLevel: 15, maxLevel: 17 },
    ],
  },
  // Palo Alto (stage 3a): the creek banks by El Palo Alto (the embedding commons), and the quiet
  // arboretum north of the gym (more GloVes and MLPs, a little higher).
  {
    id: 'palo_alto_creek',
    stepChance: 0.1,
    slots: [
      { speciesId: 'glove', rate: 27, minLevel: 18, maxLevel: 20 },
      { speciesId: 'tanh', rate: 25, minLevel: 18, maxLevel: 20 },
      { speciesId: 'phi_mini', rate: 18, minLevel: 18, maxLevel: 20 },
      { speciesId: 'word2vec', rate: 15, minLevel: 20, maxLevel: 21 },
      { speciesId: 'mlp', rate: 15, minLevel: 18, maxLevel: 20 },
    ],
  },
  {
    id: 'palo_alto_arboretum',
    stepChance: 0.1,
    slots: [
      { speciesId: 'glove', rate: 35, minLevel: 19, maxLevel: 21 },
      { speciesId: 'mlp', rate: 30, minLevel: 19, maxLevel: 21 },
      { speciesId: 'word2vec', rate: 20, minLevel: 20, maxLevel: 21 },
      { speciesId: 'tanh', rate: 15, minLevel: 20, maxLevel: 21 },
    ],
  },
  // Stage 3 routes and Mountain View (CONTENT-S3C / CONTENT-S3B). Restored by CONTENT-S3A from the last
  // build after an accidental overwrite: the values are theirs, their comments were lost.
  {
    id: 'el_camino',
    stepChance: 0.1,
    slots: [
      { speciesId: 'n_gram', rate: 20, minLevel: 16, maxLevel: 17 },
      { speciesId: 'markov_chain', rate: 20, minLevel: 16, maxLevel: 18 },
      { speciesId: 'softmax', rate: 15, minLevel: 16, maxLevel: 18 },
      { speciesId: 'llama_scout', rate: 15, minLevel: 16, maxLevel: 18 },
      { speciesId: 'gemma_4', rate: 12, minLevel: 16, maxLevel: 18 },
      { speciesId: 'mistral_small', rate: 10, minLevel: 15, maxLevel: 15 },
      { speciesId: 'entropy', rate: 8, minLevel: 17, maxLevel: 18 },
    ],
  },
  {
    id: 'el_camino_oaks',
    stepChance: 0.1,
    slots: [
      { speciesId: 'phi_mini', rate: 30, minLevel: 17, maxLevel: 19 },
      { speciesId: 'tanh', rate: 25, minLevel: 17, maxLevel: 19 },
      { speciesId: 'glove', rate: 20, minLevel: 17, maxLevel: 19 },
      { speciesId: 'word2vec', rate: 15, minLevel: 18, maxLevel: 19 },
      { speciesId: 'mlp', rate: 10, minLevel: 17, maxLevel: 19 },
    ],
  },
  {
    id: 'el_camino_garden',
    stepChance: 0.12,
    slots: [
      { speciesId: 'glove', rate: 25, minLevel: 18, maxLevel: 20 },
      { speciesId: 'word2vec', rate: 25, minLevel: 18, maxLevel: 20 },
      { speciesId: 'tanh', rate: 20, minLevel: 18, maxLevel: 20 },
      { speciesId: 'claude_haiku', rate: 15, minLevel: 17, maxLevel: 19 },
      { speciesId: 'phi_mini', rate: 15, minLevel: 18, maxLevel: 20 },
    ],
  },
  {
    id: 'route_237',
    stepChance: 0.1,
    slots: [
      { speciesId: 'word2vec', rate: 25, minLevel: 21, maxLevel: 23 },
      { speciesId: 'glove', rate: 25, minLevel: 21, maxLevel: 23 },
      { speciesId: 'tanh', rate: 20, minLevel: 21, maxLevel: 24 },
      { speciesId: 'phi_mini', rate: 15, minLevel: 22, maxLevel: 24 },
      { speciesId: 'mlp', rate: 15, minLevel: 22, maxLevel: 24 },
    ],
  },
  {
    id: 'route_237_marsh',
    stepChance: 0.1,
    slots: [
      { speciesId: 'residual', rate: 30, minLevel: 22, maxLevel: 24 },
      { speciesId: 'dropout', rate: 25, minLevel: 22, maxLevel: 24 },
      { speciesId: 'batchnorm', rate: 25, minLevel: 22, maxLevel: 24 },
      { speciesId: 'gemini_flash', rate: 20, minLevel: 23, maxLevel: 24 },
    ],
  },
  {
    id: 'bay_shore',
    stepChance: 0.1,
    slots: [
      { speciesId: 'relu', rate: 25, minLevel: 27, maxLevel: 29 },
      { speciesId: 'batchnorm', rate: 20, minLevel: 27, maxLevel: 29 },
      { speciesId: 'residual', rate: 20, minLevel: 27, maxLevel: 29 },
      { speciesId: 'dropout', rate: 15, minLevel: 27, maxLevel: 29 },
      { speciesId: 'inception', rate: 15, minLevel: 28, maxLevel: 30 },
      { speciesId: 'gemini_flash', rate: 5, minLevel: 27, maxLevel: 27 },
    ],
  },
  {
    id: 'bay_water',
    stepChance: 0.08,
    slots: [
      { speciesId: 'residual', rate: 30, minLevel: 28, maxLevel: 30 },
      { speciesId: 'batchnorm', rate: 30, minLevel: 28, maxLevel: 30 },
      { speciesId: 'dropout', rate: 25, minLevel: 28, maxLevel: 30 },
      { speciesId: 'inception', rate: 15, minLevel: 29, maxLevel: 30 },
    ],
  },
  {
    id: 'mountain_view_creek',
    stepChance: 0.1,
    slots: [
      { speciesId: 'relu', rate: 30, minLevel: 24, maxLevel: 27 },
      { speciesId: 'batchnorm', rate: 25, minLevel: 24, maxLevel: 27 },
      { speciesId: 'dropout', rate: 20, minLevel: 24, maxLevel: 27 },
      { speciesId: 'residual', rate: 15, minLevel: 25, maxLevel: 27 },
      { speciesId: 'gemini_flash', rate: 10, minLevel: 24, maxLevel: 26 },
    ],
  },
  // Stage 4b (CONTENT-S4B): Waterloo. The frost grass on the campus lawns (sequence and vision
  // components; GRU belongs to Highway 401) and the
  // deep snow along the creek trail (rarer: PixelCNN and VQ-VAE, the leader's own kinds).
  {
    id: 'waterloo_campus',
    stepChance: 0.1,
    slots: [
      { speciesId: 'rnn', rate: 35, minLevel: 31, maxLevel: 34 },
      { speciesId: 'cnn', rate: 35, minLevel: 31, maxLevel: 34 },
      { speciesId: 'lstm', rate: 20, minLevel: 33, maxLevel: 34 },
      { speciesId: 'mistral_large', rate: 10, minLevel: 33, maxLevel: 34 },
    ],
  },
  {
    id: 'waterloo_creek',
    stepChance: 0.1,
    slots: [
      { speciesId: 'rnn', rate: 40, minLevel: 32, maxLevel: 34 },
      { speciesId: 'cnn', rate: 35, minLevel: 32, maxLevel: 34 },
      { speciesId: 'pixelcnn', rate: 15, minLevel: 33, maxLevel: 35 },
      { speciesId: 'vq_vae', rate: 10, minLevel: 33, maxLevel: 35 },
    ],
  },
  // Stage 4a (CONTENT-S4A): Toronto. The frost-grass ravine trail (optimizers, the old Toronto-school
  // generative models) and the deep snow of Trinity Park by the rink (rarer: Capsule, Kimi).
  {
    id: 'toronto_ravine',
    stepChance: 0.1,
    slots: [
      { speciesId: 'momentum', rate: 30, minLevel: 30, maxLevel: 32 },
      { speciesId: 'rmsprop', rate: 30, minLevel: 30, maxLevel: 32 },
      { speciesId: 'boltzmann_machine', rate: 25, minLevel: 30, maxLevel: 32 },
      { speciesId: 'command_r', rate: 15, minLevel: 30, maxLevel: 31 },
    ],
  },
  {
    id: 'toronto_park',
    stepChance: 0.1,
    slots: [
      { speciesId: 'boltzmann_machine', rate: 30, minLevel: 30, maxLevel: 32 },
      { speciesId: 'rmsprop', rate: 25, minLevel: 30, maxLevel: 32 },
      { speciesId: 'capsule', rate: 25, minLevel: 31, maxLevel: 32 },
      { speciesId: 'kimi', rate: 10, minLevel: 31, maxLevel: 32 },
      { speciesId: 'llama_maverick', rate: 10, minLevel: 30, maxLevel: 31 },
    ],
  },
  // Stage 4c (CONTENT-S4C): Highway 401. The frost grass in the sugar bush (east), the deep drifts on
  // the escarpment and in the whiteout (west), Maple Hollow's frost grass by Waterloo (rarer: the
  // town's own kinds), the ice-fishing hole on Little Mud Lake (a script rolls it), and LeNet's
  // sorting room (one legendary; the table names its PromptDex area).
  {
    id: 'h401_fields',
    stepChance: 0.1,
    slots: [
      { speciesId: 'rnn', rate: 35, minLevel: 30, maxLevel: 32 },
      { speciesId: 'cnn', rate: 35, minLevel: 30, maxLevel: 32 },
      { speciesId: 'gru', rate: 20, minLevel: 31, maxLevel: 33 },
      { speciesId: 'deepseek_flash', rate: 10, minLevel: 30, maxLevel: 32 },
    ],
  },
  {
    id: 'h401_drifts',
    stepChance: 0.1,
    slots: [
      { speciesId: 'gru', rate: 40, minLevel: 35, maxLevel: 37 },
      { speciesId: 'cnn', rate: 25, minLevel: 35, maxLevel: 37 },
      { speciesId: 'rnn', rate: 20, minLevel: 35, maxLevel: 36 },
      { speciesId: 'deepseek_flash', rate: 15, minLevel: 35, maxLevel: 36 },
    ],
  },
  {
    id: 'h401_hollow',
    stepChance: 0.1,
    slots: [
      { speciesId: 'lstm', rate: 25, minLevel: 32, maxLevel: 34 },
      { speciesId: 'cnn', rate: 25, minLevel: 32, maxLevel: 34 },
      { speciesId: 'pixelcnn', rate: 20, minLevel: 32, maxLevel: 34 },
      { speciesId: 'vq_vae', rate: 15, minLevel: 33, maxLevel: 34 },
      { speciesId: 'mistral_large', rate: 10, minLevel: 34, maxLevel: 34 },
      { speciesId: 'wavenet', rate: 5, minLevel: 34, maxLevel: 34 },
    ],
  },
  {
    id: 'h401_ice_hole',
    stepChance: 1,
    slots: [
      { speciesId: 'deepseek_flash', rate: 55, minLevel: 33, maxLevel: 35 },
      { speciesId: 'gru', rate: 25, minLevel: 33, maxLevel: 35 },
      { speciesId: 'rnn', rate: 20, minLevel: 33, maxLevel: 34 },
    ],
  },
  {
    id: 'ontario_snowfields',
    stepChance: 1,
    // FIX-S4C: a legendary that feels like one (STAGE4_CRITIQUE L-1: Lv34 fell in four turns). It reads your
    // first attack like a filter and resists that stroke after; tuned in progression.test.ts (a prepared
    // team at the end of Act 2 wins first time 50-80% of the time; it can always be met again).
    slots: [
      { speciesId: 'lenet', rate: 100, minLevel: 40, maxLevel: 40 },
    ],
    arena: [{ id: 'convolution', params: { mult: 0.6 } }],
  },
  // ── Stage 5b (CONTENT-S5B): the lake crossing (ferry landing -> the floating bridge -> the slough trail) and Redmond.
  // STORY_BIBLE §8: Redmond's wilds are tokenizers (BPE, WordPiece, Byte); the lake's reeds carry the town's labs
  // (Phi, Qwen, Command A), the open water the Seattle side's (Kimi, Gemini Pro, LayerNorm) while rafting.
  // Levels sit just under the typical party's bench (starter ~48, bench ~38-41 leaving Seattle).
  {
    id: 'lake_reeds',
    stepChance: 0.1,
    slots: [
      { speciesId: 'byte', rate: 30, minLevel: 44, maxLevel: 46 },
      { speciesId: 'wordpiece', rate: 25, minLevel: 44, maxLevel: 46 },
      { speciesId: 'qwen', rate: 20, minLevel: 44, maxLevel: 46 },
      { speciesId: 'phi', rate: 15, minLevel: 45, maxLevel: 46 },
      { speciesId: 'sentencepiece', rate: 10, minLevel: 45, maxLevel: 46 },
    ],
  },
  {
    id: 'lake_water',
    stepChance: 0.08,
    slots: [
      { speciesId: 'layernorm', rate: 40, minLevel: 43, maxLevel: 45 },
      { speciesId: 'kimi', rate: 10, minLevel: 43, maxLevel: 45 },
      { speciesId: 'positional_encoding', rate: 35, minLevel: 43, maxLevel: 45 },
      { speciesId: 'gemini_pro', rate: 15, minLevel: 44, maxLevel: 45 },
    ],
  },
  {
    id: 'redmond_trail',
    stepChance: 0.1,
    slots: [
      { speciesId: 'byte', rate: 35, minLevel: 46, maxLevel: 48 },
      { speciesId: 'wordpiece', rate: 30, minLevel: 46, maxLevel: 48 },
      { speciesId: 'bpe', rate: 15, minLevel: 47, maxLevel: 48 },
      { speciesId: 'phi', rate: 12, minLevel: 46, maxLevel: 48 },
      { speciesId: 'command_a', rate: 8, minLevel: 47, maxLevel: 48 },
    ],
  },
  // ── Stage 5a (CONTENT-S5A): Seattle (STORY_BIBLE §8: Attention Head, LayerNorm, Positional Encoding, GELU)
  {
    // Myrtle Shore, the tall grass by the boardwalk
    id: 'seattle_shore',
    stepChance: 0.1,
    slots: [
      { speciesId: 'positional_encoding', rate: 35, minLevel: 40, maxLevel: 42 },
      { speciesId: 'layernorm', rate: 30, minLevel: 40, maxLevel: 42 },
      { speciesId: 'attention_head', rate: 25, minLevel: 41, maxLevel: 42 },
      { speciesId: 'gelu', rate: 10, minLevel: 42, maxLevel: 42 },
    ],
  },
  {
    // Hilltop Park, round the old oak
    id: 'seattle_park',
    stepChance: 0.1,
    slots: [
      { speciesId: 'attention_head', rate: 35, minLevel: 41, maxLevel: 43 },
      { speciesId: 'gelu', rate: 25, minLevel: 42, maxLevel: 43 },
      { speciesId: 'layernorm', rate: 25, minLevel: 41, maxLevel: 43 },
      { speciesId: 'positional_encoding', rate: 10, minLevel: 41, maxLevel: 43 },
      { speciesId: 'bert', rate: 5, minLevel: 43, maxLevel: 43 },
    ],
  },
  {
    // Sound View Park, south of the startups
    id: 'seattle_sound',
    stepChance: 0.1,
    slots: [
      { speciesId: 'layernorm', rate: 35, minLevel: 41, maxLevel: 43 },
      { speciesId: 'positional_encoding', rate: 30, minLevel: 41, maxLevel: 43 },
      { speciesId: 'attention_head', rate: 25, minLevel: 42, maxLevel: 43 },
      { speciesId: 'gelu', rate: 10, minLevel: 42, maxLevel: 43 },
    ],
  },
]

// ── Stage 5c (CONTENT-S5C): the Cascade pass, Cascade Data Centre's cable trays, AlexNet ─────────────────────
TABLE_LIST.push(
  {
    id: 'cascade_road', // the logging road's grass (a no-grind team arrives at about Lv52-54)
    stepChance: 0.1,
    slots: [
      { speciesId: 'gelu', rate: 30, minLevel: 41, maxLevel: 43 },
      { speciesId: 'layernorm', rate: 25, minLevel: 41, maxLevel: 43 },
      { speciesId: 'llama_maverick', rate: 20, minLevel: 42, maxLevel: 43 },
      { speciesId: 'bpe', rate: 15, minLevel: 41, maxLevel: 43 },
      { speciesId: 'phi', rate: 10, minLevel: 42, maxLevel: 43 },
    ],
  },
  {
    id: 'cascade_forest', // the switchbacks' landing and pocket
    stepChance: 0.1,
    slots: [
      { speciesId: 'positional_encoding', rate: 25, minLevel: 42, maxLevel: 44 },
      { speciesId: 'layernorm', rate: 20, minLevel: 42, maxLevel: 44 },
      { speciesId: 'mistral_large', rate: 20, minLevel: 42, maxLevel: 44 },
      { speciesId: 'gemini_pro', rate: 15, minLevel: 43, maxLevel: 44 },
      { speciesId: 'byte', rate: 10, minLevel: 42, maxLevel: 44 },
      { speciesId: 'lora', rate: 10, minLevel: 43, maxLevel: 44 },
    ],
  },
  {
    id: 'cascade_ridge', // the ridge by the data centre's vents: efficiency creatures leak out
    stepChance: 0.1,
    slots: [
      { speciesId: 'lora', rate: 35, minLevel: 43, maxLevel: 45 },
      { speciesId: 'quantizer', rate: 30, minLevel: 43, maxLevel: 45 },
      { speciesId: 'distiller', rate: 25, minLevel: 43, maxLevel: 45 },
      { speciesId: 'qwen_max', rate: 10, minLevel: 44, maxLevel: 45 },
    ],
  },
  {
    id: 'cdc_cables', // scripted: the cable trays under the data centre's floor grates
    stepChance: 1,
    slots: [
      { speciesId: 'quantizer', rate: 40, minLevel: 48, maxLevel: 50 },
      { speciesId: 'lora', rate: 30, minLevel: 48, maxLevel: 50 },
      { speciesId: 'distiller', rate: 30, minLevel: 48, maxLevel: 50 },
    ],
  },
  {
    id: 'cascade_alexnet', // scripted: the 2012 room. Tuned in progression.test.ts (legendary: hard but fair)
    stepChance: 1,
    slots: [
      { speciesId: 'alexnet', rate: 100, minLevel: 56, maxLevel: 56 },
    ],
    arena: [{ id: 'dropout' }],
  },
)

// ── Stage 6a (CONTENT-S6A): the Summit and Victory Road. Strong wilds a few levels under the no-grind team (it arrives
// at about Lv56-57 and leaves at about 60); the side caves hold the rare ones (Capsule, WaveNet, Inception, a wild
// Llama Behemoth, Boltzmann Machine) ─────────────────────────────────────────────────────────────────────────────
TABLE_LIST.push(
  {
    id: 'summit_heather', // the heather by the observatory, in town
    stepChance: 0.08,
    slots: [
      { speciesId: 'gemini_pro', rate: 30, minLevel: 50, maxLevel: 52 },
      { speciesId: 'mistral_large', rate: 30, minLevel: 50, maxLevel: 52 },
      { speciesId: 'rmsprop', rate: 25, minLevel: 50, maxLevel: 52 },
      { speciesId: 'attention_head', rate: 15, minLevel: 51, maxLevel: 52 },
    ],
  },
  {
    id: 'vr_trail', // Victory Road's switchbacks: the heather above the tree line
    stepChance: 0.1,
    slots: [
      { speciesId: 'llama_maverick', rate: 25, minLevel: 52, maxLevel: 54 },
      { speciesId: 'gelu', rate: 25, minLevel: 52, maxLevel: 54 },
      { speciesId: 'mistral_large', rate: 20, minLevel: 52, maxLevel: 54 },
      { speciesId: 'rmsprop', rate: 15, minLevel: 52, maxLevel: 54 },
      { speciesId: 'gemini_pro', rate: 15, minLevel: 53, maxLevel: 54 },
    ],
  },
  {
    id: 'vr_cave', // the caves' glowing fungus
    stepChance: 0.1,
    slots: [
      { speciesId: 'gru', rate: 25, minLevel: 52, maxLevel: 54 },
      { speciesId: 'residual', rate: 20, minLevel: 52, maxLevel: 54 },
      { speciesId: 'inception', rate: 20, minLevel: 52, maxLevel: 54 },
      { speciesId: 'attention_head', rate: 15, minLevel: 52, maxLevel: 54 },
      { speciesId: 'quantizer', rate: 10, minLevel: 53, maxLevel: 54 },
      { speciesId: 'deepseek_pro', rate: 10, minLevel: 53, maxLevel: 54 },
    ],
  },
  {
    id: 'vr_water', // the underground river, while rafting
    stepChance: 0.05,
    slots: [
      { speciesId: 'sentencepiece', rate: 30, minLevel: 50, maxLevel: 52 },
      { speciesId: 'qwen_max', rate: 25, minLevel: 49, maxLevel: 51 },
      { speciesId: 'command_a', rate: 25, minLevel: 50, maxLevel: 52 },
      { speciesId: 'wavenet', rate: 20, minLevel: 51, maxLevel: 52 },
    ],
  },
  {
    id: 'vr_deep', // the lower gallery under the blind gallery
    stepChance: 0.1,
    slots: [
      { speciesId: 'boltzmann_machine', rate: 30, minLevel: 54, maxLevel: 56 },
      { speciesId: 'pixelcnn', rate: 25, minLevel: 54, maxLevel: 56 },
      { speciesId: 'gru', rate: 20, minLevel: 54, maxLevel: 56 },
      { speciesId: 'vq_vae', rate: 15, minLevel: 55, maxLevel: 56 },
      { speciesId: 'deepseek_pro', rate: 10, minLevel: 55, maxLevel: 56 },
    ],
  },
  {
    id: 'vr_side_a', // the side cave off the lower switchbacks (rare catches)
    stepChance: 0.1,
    slots: [
      { speciesId: 'capsule', rate: 40, minLevel: 54, maxLevel: 56 },
      { speciesId: 'wavenet', rate: 35, minLevel: 54, maxLevel: 56 },
      { speciesId: 'inception', rate: 25, minLevel: 55, maxLevel: 56 },
    ],
  },
  {
    id: 'vr_side_b', // the old workings (rare catches)
    stepChance: 0.1,
    slots: [
      { speciesId: 'llama_behemoth', rate: 40, minLevel: 56, maxLevel: 58 },
      { speciesId: 'boltzmann_machine', rate: 30, minLevel: 56, maxLevel: 58 },
      { speciesId: 'capsule', rate: 30, minLevel: 56, maxLevel: 58 },
    ],
  },
)

// ── Stage 7 (CONTENT-S7A): the post-game legendaries. Scripted (stepChance 1): the Mark I behind the 1958 door (`linear`),
// the Transformer above Seattle (`query_key`), roaming AlphaGo (`move_37`, met in the grass of whichever route it is on:
// content/postgame.ts). Tuned in progression.test.ts's post-game section: a prepared post-game party wins first try 50-85%
// (a knock-out is not a loss: each can be met again). ─────────────────────────────────────────────────────────────────
TABLE_LIST.push(
  { id: 'pg_mark_i', stepChance: 1, slots: [{ speciesId: 'perceptron_mk1', rate: 100, minLevel: 67, maxLevel: 67 }], arena: [{ id: 'linear', params: { brace: 0.5 } }] },
  { id: 'pg_transformer', stepChance: 1, slots: [{ speciesId: 'transformer', rate: 100, minLevel: 62, maxLevel: 62 }], arena: [{ id: 'query_key' }] },
  { id: 'pg_alphago', stepChance: 1, slots: [{ speciesId: 'alphago', rate: 100, minLevel: 71, maxLevel: 71 }], arena: [{ id: 'move_37' }] },
)

export const ENCOUNTER_TABLES: Record<string, EncounterTable> = Object.fromEntries(TABLE_LIST.map((t) => [t.id, t]))
