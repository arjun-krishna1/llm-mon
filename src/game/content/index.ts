// CONTENT entry point (loaded by the engine via import.meta.glob in src/game/script).
// Registers every story/NPC/sign script and exports the new-game configuration.
// Story flags are documented in FLAGS.md; map ids/spawns come from tools/maps/.

import type { ContentConfig } from '../script/registry'
import './story'
import './world'
import './interiors'
import './rival'
import './eggs'
import './notebook'
import './gym1'      // Stage 2 (CONTENT-S2A): Gradient Gym
import './caltrain'  // Stage 2 (CONTENT-S2A): Caltrain Line
import './overfitYard' // Stage 2 rework: the Scorewell rail yard (Team Overfit dungeon)
import './menlo'     // Stage 2 (CONTENT-S2B): Menlo Park, Scorewell Labs campus
import './gym2'      // Stage 2 (CONTENT-S2B): Bigram Gym

export { chooseStarter } from './story'

export const content: ContentConfig = {
  startMap: 'overworld',
  startSpawn: 'arrival',
  startFacing: 'left',
  healPoint: { map: 'home_1f', spawn: 'entrance' },
  introScript: 'intro.prof',
  newGameScript: 'story.arrival',
  namePresets: ['Arjun', 'Maya', 'Kai', 'Noor', 'Theo'],
  startMoney: 3000,
  whiteOutScript: 'story.after_whiteout',
  endCard: {
    title: 'LLMMON MYTHOS',
    subtitle: 'Chapter 1: The Peninsula',
    continued: 'To be continued\u2026',
    credits: [
      'STORY', 'Prof. Karpathy, who explained it twice', 'Mom, who packed a Patch',
      'Yilong, who has one of those faces', '(and posted about it)', 'Dana, who read the type chart twice', '',
      'GYM LEADERS', 'Rumelhart, who walked it backwards', 'Shannon, who was not surprised', '',
      'CREATURES', 'Claude Fable, GPT 5.5 and GLM', 'Gemma 4, GPT-5.4 mini, Mistral Medium', 'a very rare Gemini Flash',
      'Perceptron, SGD, Sigmoid and MLP', 'N-gram, Markov Chain, Softmax, Entropy', 'Llama Scout, Mistral Small, Phi mini',
      'every overconfident HalluciHound', 'Grok, who let you win (it did not)', '',
      'WORLD', 'Hayes Valley residents', 'the Route 101 tall grass (98% grass)', 'the SoMa Node fountain', 'Cafe Latency (closed for a fine-tune)',
      'the Gradient Gym floor', 'the 9:41 express, which did not stop', 'the Bayshore Halt bench', 'Team Overfit, top marks in practice', 'the Scorewell rail yard (answer key not included)',
      'Scorewell Labs, who are hiring', 'Director Norm, slightly late', 'Proxy, top of every chart', 'Mrs. Okafor, who rolls her own dice',
      'the Menlo Park geese (still evaluating)', 'the robotaxi, still waiting', '',
      'MUSIC', 'Battle themes: 4 square waves', 'and a dream', 'Town themes: 1 hopeful triangle', 'Sound effects: noise, with opinions', '',
      'NEXT', 'Palo Alto, Mountain View and SFO', '',
      'THANK YOU FOR PLAYING',
    ],
  },
}
