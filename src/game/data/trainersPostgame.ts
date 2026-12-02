// Stage 7 (CONTENT-S7A): the post-game's trainers. Pushed into TRAINER_LIST by trainers.ts (one line, before TRAINERS is
// built), like S6A's trainersSummit.ts.
//
//   pg_gym<1-8>_rematch      the eight gym leaders again, after the credits: six LLMMON each at post-game levels, each
//                            keeping the gym's arena rule (the rule is the lesson; at Lv65 it still decides the fight).
//                            Teams from each leader's own work where an LLMMON exists for it, else that gym's idea.
//   pg_league_<member>,      the Frontier Four and the Champion again, through the Hall of Fame's record machine: the
//   pg_champion_rematch      same teams and rules, higher, plus one LLMMON each.
//   pg_turing                the secret boss behind the League's "T" door: the imitation game (`imitation`: every LLMMON
//                            of his comes out in disguise; a question, a status move, gives that one away). The peak.
//
// Real people speak only in loseText here (shown in battle); every line is in the Stage 7a report. Balance: the post-game
// section of progression.test.ts (the leader gate at the post-game party grown from the story's end).

import type { TrainerDef, TrainerPartyEntry } from './trainers.ts'
import { EXAM } from '../battle/core/leagueRules.ts'

type P = TrainerPartyEntry
const p = (speciesId: string, level: number, extra: Partial<P> = {}): P => ({ speciesId, level, ...extra })
const iv = (n: number) => ({ hp: n, atk: n, def: n, spa: n, spd: n, spe: n })
function t(def: Omit<TrainerDef, 'postBattle' | 'preBattle'> & { preBattle?: string[]; postBattle?: string[] }): TrainerDef {
  return { preBattle: [], postBattle: [], ...def }
}
/** Turing's machines: bulky and slow to hit (a long game, where the questions you ask pay off). */
const PATIENT = { hp: 15, atk: 4, def: 12, spa: 4, spd: 12, spe: 4 }
/** Gyms 1 and 3 again: sturdier against physical hits, softer against special ones (evens out the three starters). */
const STURDY = { hp: 10, atk: 10, def: 15, spa: 10, spd: 3, spe: 10 }
/** Gym 2 again: softer against physical hits, sturdier against special ones (evens out the three starters). */
const AIRY = { hp: 12, atk: 12, def: 6, spa: 12, spd: 15, spe: 12 }
/** Li again: unhurried (her team was out-speeding one starter and not the others). */
const UNHURRIED = { hp: 12, atk: 12, def: 12, spa: 12, spd: 12, spe: 6 }
/** Vaswani again: a little sturdier, no harder-hitting (random button-mashing was winning half the time). */
const STEADY = { hp: 10, atk: 0, def: 5, spa: 0, spd: 5, spe: 0 }
const LEADER = { aiTier: 'leader' as const, music: 'battle_leader', lastMonMusic: 'leader_last' }

export const S7A_TRAINERS: TrainerDef[] = [
  // ---------------------------------------------------------------- the eight gym leaders, again
  // Rumelhart (gradient_descent): the networks of his own work: the perceptron and the units backprop trained (sigmoid, tanh),
  // the multilayer net (1986), recurrent nets, and the Boltzmann machine of the PDP years. (`practised`: rematch only.)
  t({ id: 'pg_gym1_rematch', trainerClass: 'Leader', name: 'Rumelhart', sprite: 'rumelhart_front', overworldSprite: 'leader_rumelhart', background: 'gym', ...LEADER,
    party: [
      p('perceptron', 61, { ivs: STURDY, heldItem: 'cache_berry' }),
      p('sigmoid', 61, { ivs: STURDY }),
      p('tanh', 62, { ivs: STURDY, heldItem: 'cache_berry' }),
      p('rnn', 62, { ivs: STURDY }),
      p('boltzmann_machine', 63, { ivs: STURDY, heldItem: 'heat_sink' }),
      p('mlp', 65, { ivs: STURDY, heldItem: 'checkpoint' }),
    ],
    loseText: 'Downhill, every step. You never needed the whole map.', prize: 7000, items: { max_patch: 1 },
    arena: [{ id: 'gradient_descent', params: { loss: 4, start: -1 } }, { id: 'practised', params: { mult: 0.4 } }] }),
  // Shannon (bigram_table): what usually comes next.
  t({ id: 'pg_gym2_rematch', trainerClass: 'Leader', name: 'Shannon', sprite: 'shannon_front', overworldSprite: 'leader_shannon', background: 'gym', ...LEADER,
    party: [
      p('markov_chain', 59, { ivs: AIRY, heldItem: 'cache_berry' }),
      p('softmax', 59, { ivs: AIRY }),
      p('embedding', 60, { ivs: AIRY, heldItem: 'cache_berry' }),
      p('temperature', 60, { ivs: AIRY }),
      p('char_rnn', 60, { ivs: AIRY, heldItem: 'heat_sink' }),
      p('entropy', 64, { ivs: AIRY, heldItem: 'checkpoint', moves: ['sample', 'add_noise', 'normalize_odds', 'stale_cache'] }),
    ],
    loseText: 'Still surprising. Several bits’ worth.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'bigram_table' }, { id: 'practised', params: { mult: 0.45 } }] }),
  // Bengio (context_window): the neural language model (2003: an embedding, an MLP, tanh and a softmax), the GRU (Cho et
  // al. 2014) and attention (Bahdanau, Cho and Bengio, 2014). (`practised`: rematch only.)
  t({ id: 'pg_gym3_rematch', trainerClass: 'Leader', name: 'Bengio', sprite: 'bengio_front', overworldSprite: 'leader_bengio', background: 'gym_embed', ...LEADER,
    party: [
      p('tanh', 62, { ivs: STURDY, heldItem: 'cache_berry' }),
      p('mlp', 62, { ivs: STURDY }),
      p('gru', 63, { ivs: STURDY, heldItem: 'cache_berry' }),
      p('softmax', 63, { ivs: STURDY }),
      p('attention_head', 63, { ivs: STURDY, heldItem: 'heat_sink' }),
      p('embedding', 67, { ivs: STURDY, heldItem: 'checkpoint' }),
    ],
    loseText: 'All over the map again. Good.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'context_window' }, { id: 'practised' }] }),
  // Ioffe (stage_reset): normalisation, and the network it was first used in (Inception, with Szegedy).
  t({ id: 'pg_gym4_rematch', trainerClass: 'Leader', name: 'Ioffe', sprite: 'ioffe_front', overworldSprite: 'leader_ioffe', background: 'gym_tower', ...LEADER,
    party: [
      p('layernorm', 64, { ivs: iv(8), heldItem: 'cache_berry' }),
      p('dropout', 64, { ivs: iv(8) }),
      p('relu', 65, { ivs: iv(8), heldItem: 'cache_berry' }),
      p('residual', 65, { ivs: iv(8) }),
      p('inception', 66, { ivs: iv(8), heldItem: 'heat_sink' }),
      p('batchnorm', 67, { ivs: iv(8), heldItem: 'checkpoint' }),
    ],
    loseText: 'Steady statistics. Steady you.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'stage_reset' }, { id: 'practised' }] }),
  // Hinton (cross_entropy): Boltzmann machines, backprop's multilayer nets (1986), RMSProp, dropout, ReLUs, capsules.
  t({ id: 'pg_gym5_rematch', trainerClass: 'Leader', name: 'Hinton', sprite: 'hinton_front', overworldSprite: 'leader_hinton', background: 'gym_dojo', ...LEADER,
    party: [
      p('boltzmann_machine', 61, { ivs: iv(15), heldItem: 'cache_berry' }),
      p('dropout', 63, { ivs: iv(15), moves: ['drop_units', 'quick_reply', 'fire_neuron', 'backprop'] }),
      p('rmsprop', 64, { ivs: iv(15), heldItem: 'cache_berry', moves: ['look_ahead', 'adaptive_step', 'descent', 'backprop'] }),
      p('mlp', 64, { ivs: iv(15) }),
      p('relu', 65, { ivs: iv(15), heldItem: 'heat_sink', moves: ['fire_neuron', 'rectify', 'quick_reply', 'backprop'] }),
      p('capsule', 68, { ivs: iv(15), heldItem: 'checkpoint', moves: ['convolve', 'max_pool', 'hidden_layer', 'regularize'] }),
    ],
    loseText: 'By hand, still. Lovely.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'cross_entropy', params: { lr: 0.5 } }] }),
  // van den Oord (receptive_field): PixelCNN, WaveNet, VQ-VAE, and the recurrent nets they replaced.
  t({ id: 'pg_gym6_rematch', trainerClass: 'Leader', name: 'van den Oord', sprite: 'vandenoord_front', overworldSprite: 'leader_vandenoord', background: 'gym_wave', ...LEADER,
    party: [
      p('pixelcnn', 63, { ivs: iv(4), heldItem: 'cache_berry', moves: ['generate', 'convolve', 'dilate', 'sample'] }),
      p('gru', 63, { ivs: iv(4) }),
      p('lstm', 64, { ivs: iv(4), heldItem: 'cache_berry', moves: ['knowledge_transfer', 'next_token', 'recur', 'long_memory'] }),
      p('residual', 64, { ivs: iv(4) }),
      p('vq_vae', 65, { ivs: iv(4), heldItem: 'heat_sink', moves: ['merge', 'generate', 'dilate', 'hidden_layer'] }),
      p('wavenet', 66, { ivs: iv(4), heldItem: 'checkpoint', moves: ['dilate', 'max_pool', 'generate', 'long_memory'] }),
    ],
    loseText: 'Fused into one long wave. Very clean.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'receptive_field', params: { mults: [1, 1.1, 3.5, 5] } }] }),
  // Vaswani (attention + copy_best_move): the Transformer's own parts (2017), nothing built after it.
  t({ id: 'pg_gym7_rematch', trainerClass: 'Leader', name: 'Vaswani', sprite: 'vaswani_front', overworldSprite: 'leader_vaswani', background: 'gym_attention', ...LEADER,
    party: [
      p('positional_encoding', 59, { ivs: STEADY, heldItem: 'cache_berry' }),
      p('attention_head', 61, { ivs: STEADY, moves: ['multi_head', 'attend', 'next_token'] }),
      p('layernorm', 62, { ivs: STEADY, heldItem: 'cache_berry' }),
      p('softmax', 64, { ivs: STEADY, heldItem: 'heat_sink' }),
      p('residual', 65, { ivs: STEADY }),
      p('transformer_base', 69, { ivs: STEADY, moves: ['multi_head', 'attend', 'next_token', 'seq2seq'], heldItem: 'checkpoint' }),
    ],
    loseText: 'Spread thin again. Well attended.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'attention' }, { id: 'copy_best_move' }] }),
  // Sennrich (token_budget 18, his reply typeset first: a little more room than his gym's 16): subword units for translation.
  t({ id: 'pg_gym8_rematch', trainerClass: 'Leader', name: 'Sennrich', sprite: 'sennrich_front', overworldSprite: 'leader_sennrich', background: 'gym_token', ...LEADER,
    party: [
      p('byte', 58, { ivs: iv(9), heldItem: 'cache_berry', moves: ['subword_split', 'byte_bite', 'smooth_curve', 'next_token'] }),
      p('wordpiece', 58, { ivs: iv(9), heldItem: 'cache_berry', moves: ['subword_split', 'smooth_curve', 'le_chat', 'next_token'] }),
      p('lstm', 60, { ivs: iv(9), moves: ['next_token', 'recur', 'long_memory', 'knowledge_transfer'] }),
      p('t5', 60, { ivs: iv(9), moves: ['seq2seq', 'attend', 'subword_split', 'next_token'] }),
      p('sentencepiece', 61, { ivs: iv(9), heldItem: 'heat_sink', moves: ['subword_split', 'smooth_curve', 'next_token', 'le_chat'] }),
      p('bpe', 63, { ivs: iv(9), heldItem: 'checkpoint', moves: ['brute_force', 'residual_strike', 'merge', 'subword_split'] }),
    ],
    loseText: 'Short and merged, every time.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'token_budget', params: { budget: 18, reserve: true, cut: 'fizzle' } }] }),

  // ---------------------------------------------------------------- the League again (the record machine)
  t({ id: 'pg_league_radford', trainerClass: 'Frontier Four', name: 'Radford', sprite: 'radford_front', overworldSprite: 'league_radford', background: 'league_scale', aiTier: 'champion', music: 'battle_league', lastMonMusic: 'leader_last',
    party: [
      p('gpt_1', 68, { ivs: iv(8), heldItem: 'cache_berry', moves: ['autocomplete', 'next_token', 'backprop', 'big_batch'] }),
      p('dcgan', 69, { ivs: iv(8), heldItem: 'cache_berry', moves: ['convolve', 'generate', 'adversarial', 'loss_spike'] }),
      p('whisper', 69, { ivs: iv(8), heldItem: 'heat_sink', moves: ['next_token', 'subword_split', 'attend', 'seq2seq'] }),
      p('clip', 70, { ivs: iv(8), heldItem: 'cache_berry', moves: ['embed', 'knowledge_transfer', 'attend', 'analogy'] }),
      p('gpt_2', 71, { ivs: iv(8), heldItem: 'checkpoint', moves: ['next_token', 'big_batch', 'generate', 'loss_spike'] }),
    ],
    loseText: 'Same schedule, bigger run. Still yours.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'lr_schedule', params: { overshoot: 0.35, recoil: 0.17, peak: 1.3, caps: [85, 85, 999, 999, 95, 85, 75] } }] }),
  t({ id: 'pg_league_howard', trainerClass: 'Frontier Four', name: 'Howard', sprite: 'howard_front', overworldSprite: 'league_howard', background: 'league_finetune', aiTier: 'champion', music: 'battle_league', lastMonMusic: 'leader_last',
    party: [
      p('awd_lstm', 64, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'firewall_mesh', moves: ['recur', 'next_token', 'long_memory', 'drop_units'] }),
      p('bert', 61, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'cache_berry', moves: ['mask_fill', 'analogy', 'embed', 'attend'] }),
      p('t5', 63, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'cache_berry', moves: ['seq2seq', 'knowledge_transfer', 'subword_split', 'attend'] }),
      p('lora', 68, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'firewall_mesh', moves: ['low_rank', 'prune', 'knowledge_transfer', 'quantize'] }),
    ],
    loseText: 'Tuned on you, and still not enough.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'fine_tune', params: { n: 2, tuned: 0.6, fresh: 1.25 } }, { id: 'base_model', params: { to: 'ulmfit', hpFraction: 0.5, turn: 3, moves: ['seq2seq', 'knowledge_transfer', 'big_batch', 'long_memory'] } }] }),
  t({ id: 'pg_league_li', trainerClass: 'Frontier Four', name: 'Li', sprite: 'li_front', overworldSprite: 'league_li', background: 'league_eval', aiTier: 'champion', music: 'battle_league', lastMonMusic: 'leader_last',
    party: [
      p('softmax', 70, { ivs: UNHURRIED, heldItem: 'firewall_mesh', moves: ['normalize_odds', 'sample', 'small_talk', 'add_noise'] }),
      p('vgg', 71, { ivs: UNHURRIED, heldItem: 'cache_berry', moves: ['convolve', 'max_pool', 'big_batch', 'brute_force'] }),
      p('inception', 71, { ivs: UNHURRIED, heldItem: 'firewall_mesh', moves: ['convolve', 'max_pool', 'generate', 'regularize'] }),
      p('resnet', 71, { ivs: UNHURRIED, heldItem: 'cache_berry', moves: ['backprop', 'residual_strike', 'big_batch', 'brute_force'] }),
      p('temperature', 71, { ivs: UNHURRIED, heldItem: 'checkpoint', moves: ['sample', 'normalize_odds', 'loss_spike', 'regularize'] }),
    ],
    loseText: 'Measured again, on new cards.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'temperature', params: { value: 1.6, preview: true, brace: 0.5, hot: 1.25 } }] }),
  t({ id: 'pg_league_russell', trainerClass: 'Frontier Four', name: 'Russell', sprite: 'russell_front', overworldSprite: 'league_russell', background: 'league_align', aiTier: 'champion', music: 'battle_league', lastMonMusic: 'leader_last',
    party: [
      p('classifier', 66, { ivs: iv(15), heldItem: 'cache_berry', moves: ['injected_note', 'red_team', 'reward_model', 'big_batch'] }),
      p('guardrail', 68, { ivs: iv(15), heldItem: 'heat_sink', moves: ['injected_note', 'reward_model', 'red_team', 'content_filter'] }),
      p('rlhf', 68, { ivs: iv(15), heldItem: 'cache_berry', moves: ['injected_note', 'reward_model', 'red_team', 'self_critique'] }),
      p('constitution_ai', 70, { ivs: iv(15), heldItem: 'checkpoint', moves: ['injected_note', 'reward_model', 'red_team', 'big_batch'] }),
    ],
    loseText: 'It checked with you again. Thank you.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'injection', params: { self: 0.6 } }, { id: 'refusal', params: { chance: 0.25 } }] }),
  t({ id: 'pg_champion_rematch', trainerClass: 'Champion', name: 'Karpathy', sprite: 'karpathy_front', overworldSprite: 'prof', background: 'champion_hall', aiTier: 'champion', music: 'battle_champion', lastMonMusic: 'leader_last',
    party: [
      p('micrograd', 57, { ivs: iv(2), heldItem: 'cache_berry', moves: ['backprop', 'descent', 'fire_neuron', 'next_token'] }),
      p('makemore', 57, { ivs: iv(2), heldItem: 'cache_berry', moves: ['bigram_bite', 'sample', 'embed', 'next_token'] }),
      p('wavenet', 58, { ivs: iv(2), heldItem: 'heat_sink', moves: ['dilate', 'recur', 'generate', 'loss_spike'] }),
      p('nanogpt', 59, { ivs: iv(2), heldItem: 'cache_berry', moves: ['attend', 'multi_head', 'backprop', 'next_token'] }),
      p('bpe', 60, { ivs: iv(2), heldItem: 'cache_berry', moves: ['merge', 'subword_split', 'big_batch', 'brute_force'] }),
      p('nanochat', 72, { ivs: iv(2), heldItem: 'cache_berry', moves: ['attend', 'next_token', 'knowledge_transfer', 'embed'] }),
    ],
    loseText: 'Built from scratch, again.', prize: 12000, items: { max_patch: 1 },
    arena: [{ id: 'exam', params: { rules: EXAM.map((q) => q.rule), meta: EXAM.map((q) => ({ lecture: q.lecture, title: q.title })) } }] }),

  // ---------------------------------------------------------------- Turing: the imitation game
  // Machines from the history he started, none of them anybody's product (STAGE7_CRITIQUE R-2): the Perceptron (1958), a
  // Markov chain (Markov's letter counts, 1913; Shannon's guessed English, 1948), the Boltzmann machine (1985), the LSTM
  // (1997), char-rnn (2015), and the ace, ELIZA (Weizenbaum, 1966): the first program people confided in, by handing their
  // own words back. Each comes out in disguise: the first and the ace as your own LLMMON on the field (`mirror`: ELIZA hands
  // you back yourself), the rest as plain textbook parts. A hit chosen on an assumption is the one it expects (x`trap`: super
  // effective on the looks, of the looks' lab, or the same attack as your last). A question (a status move, or the Question
  // Card once a battle) gives that one away, at the cost of the turn. The panel spells out the fix only in the first battle
  // (`hints`, added by tu.turing). Five at 72 and the ace at 75, above every ace of the League round (the Champion's 72): the
  // peak of the game. Patient machines (bulky, slow to hit: `PATIENT` IVs): a long game, which rewards asking early
  // (`seen`: one seen through takes your hits x1.65) over button-mashing. (`mirror: 0`: the copied-attack variant is off;
  // it favoured whichever starter had the weakest moves.)
  t({ id: 'pg_turing', trainerClass: 'Mathematician', name: 'Turing', sprite: 'turing_front', overworldSprite: 'turing', background: 'library', aiTier: 'leader', music: 'battle_turing', lastMonMusic: 'leader_last',
    party: [
      p('perceptron', 72, { ivs: PATIENT }),
      p('markov_chain', 72, { ivs: PATIENT }),
      p('boltzmann_machine', 72, { ivs: PATIENT }),
      p('lstm', 72, { ivs: PATIENT }),
      p('char_rnn', 72, { ivs: PATIENT }),
      p('eliza', 75, { ivs: PATIENT, heldItem: 'checkpoint' }),
    ],
    loseText: 'Well played. You asked good questions.', prize: 15000, items: { max_patch: 1 },
    arena: [{ id: 'imitation', params: { disguises: ['mirror', 'transformer_base', 'attention_head', 'transformer_base', 'attention_head', 'mirror'], trap: 0.4, seen: 1.65, mirror: 0 } }] }),
]
