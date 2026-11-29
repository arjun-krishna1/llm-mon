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
import './mountainview' // Stage 3 (CONTENT-S3B): Mountain View, the EVAL EXPO
import './gym4'      // Stage 3 (CONTENT-S3B): Stream Tower
import './routes3'   // Stage 3 (CONTENT-S3C): El Camino Real, Route 237, the Bay crossing
import './sfo'       // Stage 3 (CONTENT-S3C): SFO, the act break (the end card of Act 1)
import './paloalto'  // Stage 3 (CONTENT-S3A): Palo Alto, the library, rival battle 2
import './gym3'      // Stage 3 (CONTENT-S3A): Embedding Gym (the TEST-wing theft)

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
    subtitle: 'Act 1: The Peninsula',
    continued: 'Act 1 complete. To be continued in Toronto\u2026',
    credits: [
      'STORY', 'Prof. Karpathy, who explained it twice', 'Mom, who packed a Patch',
      'Yilong, who has one of those faces', '(and posted about it)', 'Dana, who read the type chart twice', '',
      'GYM LEADERS', 'Rumelhart, who walked it backwards', 'Shannon, who was not surprised',
      'Bengio, who gave every word a place', 'Ioffe, who kept the stream steady', '',
      'CREATURES', 'Claude Fable, GPT 5.5 and GLM', 'Gemma 4, GPT-5.4 mini, Mistral Medium', 'a very rare Gemini Flash',
      'Perceptron, SGD, Sigmoid and MLP', 'N-gram, Markov Chain, Softmax, Entropy', 'Llama Scout, Mistral Small, Phi mini',
      'every overconfident HalluciHound', 'Grok, who let you win (it did not)', '',
      'WORLD', 'Hayes Valley residents', 'the Route 101 tall grass (98% grass)', 'the SoMa Node fountain', 'Cafe Latency (closed for a fine-tune)',
      'the Gradient Gym floor', 'the 9:41 express, which did not stop', 'the Bayshore Halt bench', 'Team Overfit, top marks in practice', 'the Scorewell rail yard (answer key not included)',
      'Scorewell Labs, who are hiring', 'Director Norm, slightly late', 'Proxy, top of every chart', 'Mrs. Okafor, who rolls her own dice',
      'the Menlo Park geese (still evaluating)', 'the robotaxi, still waiting', '',
      'THE ROAD SOUTH', 'El Camino Real and its very polite robotaxi', 'the Seed Library (sample before you plant)', '',
      'PALO ALTO', 'El Palo Alto, a thousand years tall', 'the library, shelved by meaning',
      'Mina and her Claude Haiku', 'Admin Quota, one point short', 'the TEST set (a copy)', '',
      'Route 237 and its countdown sign', 'ELIZA, still listening in the culvert', '',
      'MOUNTAIN VIEW', 'Kaiming and his dials', 'the EVAL lamp (please leave it on)',
      'Proxy v19, flawless when graded', 'Tess, who wrote it all down', 'three bike-share bikes, home at last', '',
      'THE BAY AND SFO', 'the fog on the Bay crossing', 'Nurse Rosa and the mobile Model Center',
      'Admin Margin, on schedule', 'run-proxy-final, which rescheduled itself', '',
      'MUSIC', 'Battle themes: 4 square waves', 'and a dream', 'Town themes: 1 hopeful triangle', 'Sound effects: noise, with opinions', '',
      'NEXT', 'Toronto, Highway 401 and Waterloo', '',
      'Real people appear as an affectionate', 'parody and tribute. Nobody named', 'endorses this game.', '',
      'THANK YOU FOR PLAYING',
    ],
  },
}
