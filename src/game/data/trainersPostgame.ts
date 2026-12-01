// Stage 7 (CONTENT-S7A): the post-game's trainers. Pushed into TRAINER_LIST by trainers.ts (one line, before TRAINERS is
// built), like S6A's trainersSummit.ts.
//
//   pg_gym<1-8>_rematch      the eight gym leaders again, after the credits: six LLMMON each at post-game levels, each
//                            keeping the gym's arena rule (the rule is the lesson; at Lv65 it still decides the fight).
//                            Teams from each leader's own work where an LLMMON exists for it, else that gym's idea.
//   pg_league_<member>,      the Frontier Four and the Champion again, through the Hall of Fame's record machine: the
//   pg_champion_rematch      same teams and rules, higher, plus one LLMMON each.
//   pg_turing                the secret boss behind the League's "T" door: the imitation game (`imitation`: every LLMMON
//                            of his comes out in disguise; a question, any status move, gives one away). Above the Champion.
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
const LEADER = { aiTier: 'leader' as const, music: 'battle_leader', lastMonMusic: 'leader_last' }

export const S7A_TRAINERS: TrainerDef[] = [
  // ---------------------------------------------------------------- the eight gym leaders, again
  // Rumelhart (gradient_descent): the network family he helped train with backprop, and the optimisers that came after.
  t({ id: 'pg_gym1_rematch', trainerClass: 'Leader', name: 'Rumelhart', sprite: 'rumelhart_front', overworldSprite: 'leader_rumelhart', background: 'gym', ...LEADER,
    party: [
      p('boltzmann_machine', 56, { ivs: iv(10), heldItem: 'cache_berry' }),
      p('adamw', 56, { ivs: iv(10) }),
      p('gelu', 57, { ivs: iv(10), heldItem: 'cache_berry' }),
      p('lstm', 57, { ivs: iv(10) }),
      p('mlp', 57, { ivs: iv(10), heldItem: 'heat_sink' }),
      p('resnet', 59, { ivs: iv(10), heldItem: 'checkpoint' }),
    ],
    loseText: 'Downhill, every step. You never needed the whole map.', prize: 7000, items: { max_patch: 1 },
    arena: [{ id: 'gradient_descent', params: { loss: 3, start: -2 } }] }),
  // Shannon (bigram_table): what usually comes next.
  t({ id: 'pg_gym2_rematch', trainerClass: 'Leader', name: 'Shannon', sprite: 'shannon_front', overworldSprite: 'leader_shannon', background: 'gym', ...LEADER,
    party: [
      p('markov_chain', 60, { ivs: iv(12), heldItem: 'cache_berry' }),
      p('softmax', 60, { ivs: iv(12) }),
      p('embedding', 61, { ivs: iv(12), heldItem: 'cache_berry' }),
      p('temperature', 61, { ivs: iv(12) }),
      p('char_rnn', 61, { ivs: iv(12), heldItem: 'heat_sink' }),
      p('entropy', 64, { ivs: iv(12), heldItem: 'checkpoint', moves: ['sample', 'add_noise', 'normalize_odds', 'stale_cache'] }),
    ],
    loseText: 'Still surprising. Several bits’ worth.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'bigram_table' }] }),
  // Bengio (context_window): words as places (2003), and attention (Bahdanau, Cho and Bengio, 2014).
  t({ id: 'pg_gym3_rematch', trainerClass: 'Leader', name: 'Bengio', sprite: 'bengio_front', overworldSprite: 'leader_bengio', background: 'gym_embed', ...LEADER,
    party: [
      p('glove', 54, { ivs: iv(10), heldItem: 'cache_berry' }),
      p('gelu', 54, { ivs: iv(10) }),
      p('mlp', 55, { ivs: iv(10), heldItem: 'cache_berry' }),
      p('attention_head', 55, { ivs: iv(10) }),
      p('lstm', 55, { ivs: iv(10), heldItem: 'heat_sink' }),
      p('embedding', 57, { ivs: iv(10), heldItem: 'checkpoint' }),
    ],
    loseText: 'All over the map again. Good.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'context_window' }] }),
  // Ioffe (stage_reset): normalisation, and the network it was first used in (Inception, with Szegedy).
  t({ id: 'pg_gym4_rematch', trainerClass: 'Leader', name: 'Ioffe', sprite: 'ioffe_front', overworldSprite: 'leader_ioffe', background: 'gym_tower', ...LEADER,
    party: [
      p('layernorm', 64, { ivs: iv(10), heldItem: 'cache_berry' }),
      p('dropout', 64, { ivs: iv(10) }),
      p('relu', 65, { ivs: iv(10), heldItem: 'cache_berry' }),
      p('residual', 65, { ivs: iv(10) }),
      p('inception', 66, { ivs: iv(10), heldItem: 'heat_sink' }),
      p('batchnorm', 67, { ivs: iv(10), heldItem: 'checkpoint' }),
    ],
    loseText: 'Steady statistics. Steady you.', prize: 7000, items: { max_patch: 1 }, arena: [{ id: 'stage_reset' }] }),
  // Hinton (cross_entropy): Boltzmann machines, backprop's multilayer nets (1986), RMSProp, dropout, ReLUs, capsules.
  t({ id: 'pg_gym5_rematch', trainerClass: 'Leader', name: 'Hinton', sprite: 'hinton_front', overworldSprite: 'leader_hinton', background: 'gym_dojo', ...LEADER,
    party: [
      p('boltzmann_machine', 62, { ivs: iv(15), heldItem: 'cache_berry' }),
      p('dropout', 64, { ivs: iv(15), moves: ['drop_units', 'quick_reply', 'fire_neuron', 'backprop'] }),
      p('rmsprop', 65, { ivs: iv(15), heldItem: 'cache_berry', moves: ['look_ahead', 'adaptive_step', 'descent', 'backprop'] }),
      p('mlp', 65, { ivs: iv(15) }),
      p('relu', 65, { ivs: iv(15), heldItem: 'heat_sink', moves: ['fire_neuron', 'rectify', 'quick_reply', 'backprop'] }),
      p('capsule', 67, { ivs: iv(15), heldItem: 'checkpoint', moves: ['convolve', 'max_pool', 'hidden_layer', 'regularize'] }),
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
  // Vaswani (attention + copy_best_move): the Transformer's parts.
  t({ id: 'pg_gym7_rematch', trainerClass: 'Leader', name: 'Vaswani', sprite: 'vaswani_front', overworldSprite: 'leader_vaswani', background: 'gym_attention', ...LEADER,
    party: [
      p('positional_encoding', 67, { ivs: iv(0), heldItem: 'cache_berry' }),
      p('attention_head', 67, { ivs: iv(0), moves: ['multi_head', 'attend', 'next_token'] }),
      p('layernorm', 67, { ivs: iv(0), heldItem: 'cache_berry' }),
      p('bert', 68, { ivs: iv(0), moves: ['mask_fill', 'attend', 'embed', 'next_token'], heldItem: 'heat_sink' }),
      p('t5', 68, { ivs: iv(0), moves: ['seq2seq', 'attend', 'subword_split', 'next_token'] }),
      p('transformer_base', 70, { ivs: iv(0), moves: ['multi_head', 'attend', 'next_token', 'seq2seq'], heldItem: 'checkpoint' }),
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
      p('dcgan', 68, { ivs: iv(8), heldItem: 'cache_berry', moves: ['convolve', 'generate', 'adversarial', 'loss_spike'] }),
      p('whisper', 69, { ivs: iv(8), heldItem: 'heat_sink', moves: ['next_token', 'subword_split', 'attend', 'seq2seq'] }),
      p('clip', 69, { ivs: iv(8), heldItem: 'cache_berry', moves: ['embed', 'knowledge_transfer', 'attend', 'analogy'] }),
      p('gpt_2', 72, { ivs: iv(8), heldItem: 'checkpoint', moves: ['next_token', 'big_batch', 'generate', 'loss_spike'] }),
    ],
    loseText: 'Same schedule, bigger run. Still yours.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'lr_schedule', params: { overshoot: 0.35, recoil: 0.17, peak: 1.3, caps: [85, 85, 999, 999, 95, 85, 75] } }] }),
  t({ id: 'pg_league_howard', trainerClass: 'Frontier Four', name: 'Howard', sprite: 'howard_front', overworldSprite: 'league_howard', background: 'league_finetune', aiTier: 'champion', music: 'battle_league', lastMonMusic: 'leader_last',
    party: [
      p('awd_lstm', 65, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'firewall_mesh', moves: ['recur', 'next_token', 'long_memory', 'drop_units'] }),
      p('bert', 62, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'cache_berry', moves: ['mask_fill', 'analogy', 'embed', 'attend'] }),
      p('t5', 63, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'cache_berry', moves: ['seq2seq', 'knowledge_transfer', 'subword_split', 'attend'] }),
      p('lora', 66, { ivs: { hp: 10, atk: 10, def: 15, spa: 10, spd: 2, spe: 10 }, heldItem: 'firewall_mesh', moves: ['low_rank', 'prune', 'knowledge_transfer', 'quantize'] }),
    ],
    loseText: 'Tuned on you, and still not enough.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'fine_tune', params: { n: 2, tuned: 0.6, fresh: 1.25 } }, { id: 'base_model', params: { to: 'ulmfit', hpFraction: 0.5, turn: 3, moves: ['seq2seq', 'knowledge_transfer', 'big_batch', 'long_memory'] } }] }),
  t({ id: 'pg_league_li', trainerClass: 'Frontier Four', name: 'Li', sprite: 'li_front', overworldSprite: 'league_li', background: 'league_eval', aiTier: 'champion', music: 'battle_league', lastMonMusic: 'leader_last',
    party: [
      p('softmax', 69, { ivs: iv(12), heldItem: 'firewall_mesh', moves: ['normalize_odds', 'sample', 'small_talk', 'add_noise'] }),
      p('vgg', 69, { ivs: iv(12), heldItem: 'cache_berry', moves: ['convolve', 'max_pool', 'big_batch', 'brute_force'] }),
      p('inception', 70, { ivs: iv(12), heldItem: 'firewall_mesh', moves: ['convolve', 'max_pool', 'generate', 'regularize'] }),
      p('resnet', 71, { ivs: iv(12), heldItem: 'cache_berry', moves: ['backprop', 'residual_strike', 'big_batch', 'brute_force'] }),
      p('temperature', 72, { ivs: iv(12), heldItem: 'checkpoint', moves: ['sample', 'normalize_odds', 'loss_spike', 'regularize'] }),
    ],
    loseText: 'Measured again, on new cards.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'temperature', params: { value: 1.6, preview: true, brace: 0.5, hot: 1.25 } }] }),
  t({ id: 'pg_league_russell', trainerClass: 'Frontier Four', name: 'Russell', sprite: 'russell_front', overworldSprite: 'league_russell', background: 'league_align', aiTier: 'champion', music: 'battle_league', lastMonMusic: 'leader_last',
    party: [
      p('classifier', 67, { ivs: iv(15), heldItem: 'cache_berry', moves: ['injected_note', 'red_team', 'reward_model', 'big_batch'] }),
      p('guardrail', 69, { ivs: iv(15), heldItem: 'heat_sink', moves: ['injected_note', 'reward_model', 'red_team', 'content_filter'] }),
      p('rlhf', 69, { ivs: iv(15), heldItem: 'cache_berry', moves: ['injected_note', 'reward_model', 'red_team', 'self_critique'] }),
      p('constitution_ai', 71, { ivs: iv(15), heldItem: 'checkpoint', moves: ['injected_note', 'reward_model', 'red_team', 'big_batch'] }),
    ],
    loseText: 'It checked with you again. Thank you.', prize: 9000, items: { max_patch: 1 },
    arena: [{ id: 'injection', params: { self: 0.6 } }, { id: 'refusal', params: { chance: 0.25 } }] }),
  t({ id: 'pg_champion_rematch', trainerClass: 'Champion', name: 'Karpathy', sprite: 'karpathy_front', overworldSprite: 'prof', background: 'champion_hall', aiTier: 'champion', music: 'battle_champion', lastMonMusic: 'leader_last',
    party: [
      p('micrograd', 62, { ivs: iv(2), heldItem: 'cache_berry', moves: ['backprop', 'descent', 'fire_neuron', 'next_token'] }),
      p('makemore', 62, { ivs: iv(2), heldItem: 'cache_berry', moves: ['bigram_bite', 'sample', 'embed', 'next_token'] }),
      p('wavenet', 64, { ivs: iv(2), heldItem: 'heat_sink', moves: ['dilate', 'recur', 'generate', 'loss_spike'] }),
      p('nanogpt', 64, { ivs: iv(2), heldItem: 'cache_berry', moves: ['attend', 'multi_head', 'backprop', 'next_token'] }),
      p('bpe', 65, { ivs: iv(2), heldItem: 'cache_berry', moves: ['merge', 'subword_split', 'big_batch', 'brute_force'] }),
      p('nanochat', 68, { ivs: iv(2), heldItem: 'cache_berry', moves: ['attend', 'next_token', 'knowledge_transfer', 'embed'] }),
    ],
    loseText: 'Built from scratch, again.', prize: 12000, items: { max_patch: 1 },
    arena: [{ id: 'exam', params: { rules: EXAM.map((q) => q.rule), meta: EXAM.map((q) => ({ lecture: q.lecture, title: q.title })) } }] }),

  // ---------------------------------------------------------------- Turing: the imitation game
  // Machines that read like people, each passing itself off as another whose counters its own lab shrugs off: ELIZA
  // (Weizenbaum's 1966 program, the first chatbot people confided in) as Claude Sonnet; GPT-2 (2019: text that read as
  // human) as GLM Max; Llama Behemoth as Claude Opus (you reach for Moonshot: Meta beats it); Grok Heavy as Qwen Max
  // (DeepSeek or Cohere: xAI beats both). None of his labs beats or is beaten by any starter's: the game is the disguise,
  // not the matchup. Until you ask (any status move, or the Question Card he hands you), your hits miss what they really
  // are (x0.5); after, the chart reads true. Four LLMMON, his ace above the Champion's (Lv69).
  t({ id: 'pg_turing', trainerClass: 'Mathematician', name: 'Turing', sprite: 'turing_front', overworldSprite: 'turing', background: 'library', aiTier: 'leader', music: 'battle_champion', lastMonMusic: 'leader_last',
    party: [
      p('eliza', 65, { ivs: iv(6), heldItem: 'cache_berry' }),
      p('gpt_2', 64, { ivs: iv(6), heldItem: 'cache_berry' }),
      p('llama_behemoth', 65, { ivs: iv(6), heldItem: 'cache_berry' }),
      p('grok_heavy', 69, { ivs: iv(6), heldItem: 'checkpoint' }),
    ],
    loseText: 'Well played. And I still can’t say what you are.', prize: 15000, items: { max_patch: 1 },
    arena: [{ id: 'imitation', params: { disguises: ['claude_sonnet', 'glm_max', 'claude_opus', 'qwen_max'], veil: 0.5 } }] }),
]
