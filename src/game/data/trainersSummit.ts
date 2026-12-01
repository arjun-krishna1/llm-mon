// Stage 6a (CONTENT-S6A): Victory Road's trainers and rival battle 5. Pushed into TRAINER_LIST by trainers.ts (one line,
// before TRAINERS is built). Classes: Climber, Astronomer (ART-S6 sheets), Ace Veteran (veterans who once reached the
// League doors), League Hopeful, and Kai (Team Overfit's first agent, who quit and is learning properly).
//
// Levels rise map by map from the Summit's arrival (no-grind starter about Lv56-57, the bench a few behind with the
// Distill Link) to the League doors (about Lv60-61). Route/dungeon trainers: >= 85% first try for the typical player
// (progression.test.ts); rival 5 is leader-class (BATTLE_API "Leader balance": a sensible player 70-90% first try at the
// real arrival party, a careless one under 50%). Tuned with progression.test.ts.
// INTEG-S6: the road was too soft for the last dungeon (Lv49-54 pairs against a team arriving 56/52: 16 of 18 won
// 97-100%). Now three or four LLMMON at Lv55-63 with held items (the veterans with IVs), first try 85-100% for the typical
// player; the Llama Behemoth (Summarize + Behemoth Stomp) is kept for Odile and Yilong (it walled the even-lead team),
// and a counter-starter (GLM Max for Tam, GPT 5.5 xhigh leading for Suki) is never a lead. Odile stays the hard optional.

import type { TrainerDef, TrainerPartyEntry } from './trainers.ts'

type P = TrainerPartyEntry
const p = (speciesId: string, level: number, extra: Partial<P> = {}): P => ({ speciesId, level, ...extra })
const iv = (n: number) => ({ hp: n, atk: n, def: n, spa: n, spd: n, spe: n })
function t(def: Omit<TrainerDef, 'postBattle' | 'preBattle'> & { preBattle?: string[]; postBattle?: string[] }): TrainerDef {
  return { preBattle: [], postBattle: [], ...def }
}
const TRAIL = 'summit_trail'
const CAVE = 'victory_road'

export const S6A_TRAINERS: TrainerDef[] = [
  // ---------------------------------------------------------------- vr_trail_1: the lower switchbacks
  t({ id: 'vr_climber_ines', trainerClass: 'Climber', name: 'Ines', sprite: 'climber_front', overworldSprite: 'climber', background: TRAIL,
    party: [p('mistral_large', 59), p('gelu', 58, { heldItem: 'cache_berry' }), p('adamw', 58), p('rmsprop', 58)], prize: 4400, loseText: 'Belay off. Pride off.',
    preBattle: ['Three points of contact on the rock. One on you. Battle!'], postBattle: ['The ledges only go down. Unless you know BACKPROP.', 'Then they go wherever you came from.'] }),
  t({ id: 'vr_astro_teo', trainerClass: 'Astronomer', name: 'Teo', sprite: 'astronomer_front', overworldSprite: 'astronomer', background: TRAIL,
    party: [p('wavenet', 58, { heldItem: 'heat_sink' }), p('attention_head', 57), p('vq_vae', 57), p('pixelcnn', 57)], prize: 4400, loseText: 'Clouded over. Completely.',
    preBattle: ['Thin air, dark skies. The best seeing on the coast.', 'Also the best battling. Probably.'], postBattle: ['Starlight is old light. Some of it left before the first LLMMON.', 'Before the first computer, even.'] }),
  t({ id: 'vr_hopeful_dax', trainerClass: 'League Hopeful', name: 'Dax', sprite: 'ace_m_front', overworldSprite: 'ace_m', background: TRAIL,
    party: [p('gemini_pro', 55), p('kimi', 55), p('mistral_large', 56, { heldItem: 'cache_berry' })], prize: 4600, loseText: 'Eight badges. Zero chill.',
    preBattle: ['Eight badges, same as you. Only one of us gets to the doors first.'], postBattle: ['I trained for a year for this road.', 'I think I trained for the wrong road.'] }),
  // ---------------------------------------------------------------- vr_cave_1: the gradient gallery
  t({ id: 'vr_vet_corwin', trainerClass: 'Ace Veteran', name: 'Corwin', sprite: 'veteran_m_front', overworldSprite: 'veteran_m', background: CAVE,
    party: [p('command_a', 56), p('deepseek_pro', 54, { heldItem: 'cache_berry' })], aiTier: 'smart', prize: 5000, loseText: 'The floor was right. I was wrong.',
    preBattle: ['I reached the League doors twice. This floor sent me back down once.', 'Let’s see what it does to you.'], postBattle: ['Walk the loss back to every input. All of the paths.', 'The one that looks biggest isn’t always the one that counts.'] }),
  // ---------------------------------------------------------------- vr_cave_2: the echo forks
  t({ id: 'vr_astro_lin', trainerClass: 'Astronomer', name: 'Lin', sprite: 'astronomer_front', overworldSprite: 'astronomer', background: CAVE,
    party: [p('pixelcnn', 60), p('entropy', 59, { heldItem: 'cache_berry' }), p('boltzmann_machine', 59), p('wavenet', 59)], prize: 4600, loseText: 'Lost in the noise.',
    preBattle: ['The wind down here picks a tunnel at random. Mostly.', 'You picked a fight. On purpose.'], postBattle: ['The cave’s dice are seeded. Same seed, same roll.', 'Turn the dial and the same roll lands somewhere else.'] }),
  t({ id: 'vr_hopeful_mae', trainerClass: 'League Hopeful', name: 'Mae', sprite: 'ace_f_front', overworldSprite: 'ace_f', background: CAVE,
    party: [p('gemini_pro', 57), p('mistral_large', 57, { heldItem: 'cache_berry' }), p('kimi', 56)], prize: 4800, loseText: 'Sampled the wrong ending.',
    preBattle: ['I got blown back to the start four times. I’m in a mood. Battle!'], postBattle: ['Cold dial: always the likeliest tunnel. Hot dial: anything goes.', 'Neither is right everywhere. That’s the annoying part.'] }),
  // ---------------------------------------------------------------- vr_cave_3: the sorting hall
  t({ id: 'vr_climber_rhea', trainerClass: 'Climber', name: 'Rhea', sprite: 'climber_front', overworldSprite: 'climber', background: CAVE,
    party: [p('rmsprop', 58), p('adamw', 59, { heldItem: 'heat_sink' }), p('gelu', 58), p('gru', 58)], prize: 4800, loseText: 'Fell off the route. Into a loss.',
    preBattle: ['You look like you’re about to push a lot of blocks. Warm up with me.'], postBattle: ['A block goes to the nearest of its kind. Not the one you meant.'] }),
  t({ id: 'vr_vet_sabine', trainerClass: 'Ace Veteran', name: 'Sabine', sprite: 'veteran_f_front', overworldSprite: 'veteran_f', background: CAVE,
    party: [p('embedding', 57, { ivs: iv(8) }), p('transformer_base', 58, { ivs: iv(8), heldItem: 'checkpoint' }), p('sentencepiece', 57, { ivs: iv(8) })], aiTier: 'smart', prize: 5200, loseText: 'Like goes with like. You go on.',
    preBattle: ['Fourteen years ago I sorted this hall in three moves.', 'It took me nine today. Let’s see you.'], postBattle: ['Things that mean the same end up near each other.', 'That’s all an embedding is. A good map.'] }),
  // ---------------------------------------------------------------- vr_river
  t({ id: 'vr_hopeful_kit', trainerClass: 'League Hopeful', name: 'Kit', sprite: 'trainer_f_front', overworldSprite: 'trainer_f', background: CAVE,
    party: [p('sentencepiece', 56), p('gru', 56, { heldItem: 'cache_berry' }), p('lstm', 56)], prize: 4800, loseText: 'Swept downstream.',
    preBattle: ['I powered all four stations once. The river laughed at me.'], postBattle: ['Two stations. Put them where the water decides things.'] }),
  t({ id: 'vr_astro_arvid', trainerClass: 'Astronomer', name: 'Arvid', sprite: 'astronomer_front', overworldSprite: 'astronomer', background: CAVE,
    party: [p('vq_vae', 59), p('wavenet', 59, { heldItem: 'heat_sink' }), p('pixelcnn', 59), p('boltzmann_machine', 58)], prize: 5000, loseText: 'Out of focus.',
    preBattle: ['Underground rivers sound like radio static. I like it. Battle!'], postBattle: ['The river under the mountain has never seen a star.', 'I tell it about them anyway.'] }),
  // ---------------------------------------------------------------- vr_trail_2: the upper switchbacks
  t({ id: 'vr_climber_juno', trainerClass: 'Climber', name: 'Juno', sprite: 'climber_front', overworldSprite: 'climber', background: TRAIL,
    party: [p('gelu', 61), p('adamw', 60), p('rmsprop', 61, { heldItem: 'cache_berry' }), p('mistral_large', 60)], prize: 5000, loseText: 'Rope’s fine. I’m not.',
    preBattle: ['Halfway up! The air’s thin. Let’s make it thinner.'], postBattle: ['The links across the chasm each pull a little different.', 'Multiply them. That’s what the far rim feels.'] }),
  t({ id: 'vr_vet_bram', trainerClass: 'Ace Veteran', name: 'Bram', sprite: 'veteran_m_front', overworldSprite: 'veteran_m', background: TRAIL,
    party: [p('command_a', 59, { heldItem: 'checkpoint' }), p('mistral_large', 59), p('gemini_pro', 58)], prize: 5400, aiTier: 'smart', loseText: 'Steady hands. Yours, not mine.',
    preBattle: ['The Halfway Hut has a kettle and a bed. I’ve earned neither yet.'], postBattle: ['Rest at the hut. Fly back down if you must. Nobody here is keeping score.', 'Well. Not on this side of the doors.'] }),
  t({ id: 'vr_hopeful_suki', trainerClass: 'League Hopeful', name: 'Suki', sprite: 'ace_f_front', overworldSprite: 'ace_f', background: TRAIL,
    party: [p('phi', 57), p('mistral_large', 57), p('gpt_5_5_xhigh', 57, { heldItem: 'cache_berry' })], prize: 5000, loseText: 'Okay. Okay okay okay.',
    preBattle: ['Started with a GPT 5.5 the same week as you, I bet.', 'Let’s find out who raised theirs better.'], postBattle: ['Same starter. Different trainer. That’s the whole difference.'] }),
  // ---------------------------------------------------------------- vr_dark: the blind gallery
  t({ id: 'vr_astro_emil', trainerClass: 'Astronomer', name: 'Emil', sprite: 'astronomer_front', overworldSprite: 'astronomer', background: CAVE,
    party: [p('boltzmann_machine', 63), p('pixelcnn', 63, { heldItem: 'cache_berry' }), p('entropy', 62), p('vq_vae', 62)], prize: 5200, loseText: 'My eyes were adjusted. My team wasn’t.',
    preBattle: ['Shh. I’m dark-adapting. It takes twenty minutes. You’ve undone it.'], postBattle: ['Your eyes need a long while to adjust to the dark.', 'DILATE is faster. Rude, but faster.'] }),
  t({ id: 'vr_vet_greta', trainerClass: 'Ace Veteran', name: 'Greta', sprite: 'veteran_f_front', overworldSprite: 'veteran_f', background: CAVE,
    party: [p('transformer_base', 58, { ivs: iv(6), heldItem: 'heat_sink' }), p('embedding', 57, { ivs: iv(6) }), p('gelu', 57, { ivs: iv(6) })], aiTier: 'smart', prize: 5600, loseText: 'I fell through a hole here once. Today, a battle.',
    preBattle: ['I know every hole in this gallery. I found most of them by falling.'], postBattle: ['Widen your light before you walk. It sees further than your feet.'] }),
  // ---------------------------------------------------------------- vr_clue: Kai
  t({ id: 'vr_kai', trainerClass: 'Student', name: 'Kai', sprite: 'overfit_grunt_m_front', overworldSprite: 'overfit_m', background: CAVE,
    party: [p('phi', 62), p('gelu', 61), p('hallucihound', 63, { nickname: 'Hound', ivs: iv(8), heldItem: 'cache_berry', moves: ['fact_check', 'glitch_bite', 'confabulate', 'static_howl'] })],
    prize: 5200, loseText: 'You didn’t memorise that battle. You read it.',
    preBattle: ['Remember me? Caltrain? Hound v1.1? I quit. I’m learning properly now.', 'Battle me. Not for a score. To check.'], postBattle: ['I memorised which key opened this door last week.', 'They change the query. The memorised key just sits there.'] }),
  // ---------------------------------------------------------------- vr_scree: the black lake
  t({ id: 'vr_hopeful_tam', trainerClass: 'League Hopeful', name: 'Tam', sprite: 'trainer_m_front', overworldSprite: 'trainer_m', background: CAVE,
    party: [p('mistral_large', 59), p('gemini_pro', 60, { heldItem: 'cache_berry' }), p('kimi', 59)], prize: 5400, loseText: 'Joined the wrong rocks.',
    preBattle: ['I used my three joins on the pretty island. Now I’m stuck on the shore.', 'Battle me while I think.'], postBattle: ['Plan the whole crossing before the first join.', 'The lake only forgives you three times.'] }),
  t({ id: 'vr_vet_ossian', trainerClass: 'Ace Veteran', name: 'Ossian', sprite: 'veteran_m_front', overworldSprite: 'veteran_m', background: CAVE,
    party: [p('claude_opus', 59, { ivs: iv(8), heldItem: 'checkpoint' }), p('gemini_pro', 58, { ivs: iv(8) }), p('mistral_large', 57, { ivs: iv(8), heldItem: 'cache_berry' })], aiTier: 'smart', prize: 6000, loseText: 'The doors are close. Go on.',
    preBattle: ['The last test before the doors is me. It always has been.'], postBattle: ['Beyond the lake, the doors. Beyond the doors, the Four.', 'I never met the Four. Tell me about them some time.'] }),
  // ---------------------------------------------------------------- the old workings (optional, hard)
  t({ id: 'vr_vet_odile', trainerClass: 'Ace Veteran', name: 'Odile', sprite: 'veteran_f_front', overworldSprite: 'veteran_f', background: CAVE,
    party: [p('wavenet', 61, { ivs: iv(12) }), p('llama_behemoth', 61, { ivs: iv(12) }), p('qwen_max', 61, { ivs: iv(12) }),
      p('transformer_base', 62, { ivs: iv(12), heldItem: 'heat_sink' }), p('deepseek_pro', 61, { ivs: iv(12) }), p('gelu', 63, { ivs: iv(14), heldItem: 'checkpoint' })],
    prize: 9000, aiTier: 'leader', items: { max_patch: 2 }, loseText: 'Forty years down here. That one I’ll remember.',
    preBattle: ['Nobody comes to the old workings by accident.', 'Six LLMMON. No rule. No mercy. Ready?'], postBattle: ['The door behind me? Sealed before I was born.', 'They say something very old sleeps behind it. 1958, the plate says.'] }),
]

// ---------------------------------------------------------------- rival battle 5 (the League doors)
// Yilong at his best: the ace Grok Heavy, his Llama grown into a Behemoth, DeepSeek Pro, a new member (Qwen Max, caught in
// Seattle) and the counter-starter at its last stage. Leader-class: leader AI, held items,
// two Max Patches, fixed movesets. Levels per starter (progression.test.ts LEADERS, `rival_yilong5_*`).
const RIVAL_FOR: Record<string, string> = { claude_fable: 'gpt_5_5', gpt_5_5: 'glm', glm: 'claude_fable' }
const EVO: Record<string, string> = { gpt_5_5: 'gpt_5_5_xhigh', glm: 'glm_max', claude_fable: 'claude_opus' }
const COUNTER_MOVES: Record<string, string[]> = {
  gpt_5_5_xhigh: ['reasoning_effort', 'brute_force', 'loss_spike', 'focus_token'],
  glm_max: ['blank_infill', 'multi_head', 'graph_reason', 'thinking_mode'],
  claude_opus: ['extended_thinking', 'reward_model', 'artifact', 'constitution'],
}
/** Per the player's starter: [behemoth, deepseek, qwen, counter, grok] levels. */
export const YILONG5: Record<string, number[]> = {
  claude_fable: [55, 58, 58, 57, 61],
  gpt_5_5: [52, 55, 55, 52, 61],
  glm: [55, 57, 57, 57, 61],
}
for (const mine of Object.keys(RIVAL_FOR)) {
  const lv = YILONG5[mine]
  const counter = EVO[RIVAL_FOR[mine]]
  S6A_TRAINERS.push({
    id: `rival_yilong5_${mine}`,
    trainerClass: 'Rival', name: 'Yilong', sprite: 'yilong_front', overworldSprite: 'yilong',
    party: [
      p('llama_behemoth', lv[0], { moves: ['behemoth_stomp', 'long_trail', 'fleece_wall', 'herd_charge'] }),
      p('deepseek_pro', lv[1], { moves: ['deep_think', 'knowledge_transfer', 'expert_mix', 'distill'] }),
      p('qwen_max', lv[2], { moves: ['thousand_tongues', 'analogy', 'coder_strike', 'param_sweep'] }),
      p(counter, lv[3], { heldItem: 'checkpoint', moves: COUNTER_MOVES[counter] }),
      p('grok_heavy', lv[4], { heldItem: 'cache_berry', moves: ['heavy_thinking', 'big_brain', 'hot_take', 'fun_mode'] }),
    ],
    preBattle: ['One more. The last one. Not for a post. For the doors.'],
    loseText: 'That’s it. That’s the one I’ll remember.',
    postBattle: ['I’ll be at the lodge. Watching the boards.'],
    prize: 9600,
    aiTier: 'leader',
    items: { max_patch: 1 },
    background: TRAIL,
    music: 'battle_rival_final',
    lastMonMusic: 'leader_last',
  })
}
