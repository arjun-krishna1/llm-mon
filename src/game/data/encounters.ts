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
  {
    id: 'route_101_north',
    stepChance: 0.1,
    slots: [
      { speciesId: 'perceptron', rate: 30, minLevel: 6, maxLevel: 9 },
      { speciesId: 'sgd', rate: 30, minLevel: 6, maxLevel: 9 },
      { speciesId: 'sigmoid', rate: 30, minLevel: 6, maxLevel: 9 },
      { speciesId: 'gpt_5_4_mini', rate: 10, minLevel: 7, maxLevel: 9 },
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
]

export const ENCOUNTER_TABLES: Record<string, EncounterTable> = Object.fromEntries(TABLE_LIST.map((t) => [t.id, t]))
