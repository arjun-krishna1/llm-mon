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
import './waterloo'  // Stage 4b (CONTENT-S4B): Waterloo
import './gym6'      // Stage 4b (CONTENT-S4B): the Wave Tower
import './toronto'   // Stage 4a (CONTENT-S4A): Toronto, the PATH, rival battle 3
import './gym5'      // Stage 4a (CONTENT-S4A): the Backprop Dojo
import './highway401'  // Stage 4c (CONTENT-S4C): the flight, Highway 401, the relay station
import './pauseMeeting' // Stage 4c (CONTENT-S4C): the labs' pause meeting (delegates from every lab), the end of Act 2
import './lenet'     // Stage 4c (CONTENT-S4C): Maple Hollow post office, LeNet
import './seattle'   // Stage 5a (CONTENT-S5A): the red-eye, Seattle, the Probe quest (Lantern Lab)
import './gym7'      // Stage 5a (CONTENT-S5A): the Attention Gym (Gym 7)
import './cascade'   // Stage 5c (CONTENT-S5C): the Cascade pass, Cascade Data Centre, Proxy's escape, the end of Act 3
import './alexnet'   // Stage 5c (CONTENT-S5C): Pod Zero, the 2012 room, AlexNet

import './ferry'     // Stage 5b (CONTENT-S5B): the Seattle ferry, rival battle 4
import './redmond'   // Stage 5b (CONTENT-S5B): the lake crossing, Redmond
import './gym8'      // Stage 5b (CONTENT-S5B): the Token Works (Gym 8)
import './summit'    // Stage 6a (CONTENT-S6A): the flight, the foot of the hill, the cable car, the Summit town
import './victoryRoad' // Stage 6a (CONTENT-S6A): Victory Road, rival battle 5
import './league'    // Stage 6b (CONTENT-S6B): the League: the lobby, the Frontier Four's chambers
import './champion'  // Stage 6b (CONTENT-S6B): the Champion (the final exam), the Hall of Fame
import './finale'    // Stage 6c (CONTENT-S6C): the Leaderboard World (the Hall of Fame folds; the four boards)
import './finaleBattle' // Stage 6c (CONTENT-S6C): the top of the board: the four-phase Proxy fight, the false win, the bad ending
import './epilogue'  // Stage 6c (CONTENT-S6C): the true ending, the institute, the walk home, the final credits
import './markI'     // Stage 7 (CONTENT-S7A): the Mark I behind the 1958 door
import './transformerSky' // Stage 7 (CONTENT-S7A): the Needle's roof, the Transformer
import './turing'    // Stage 7 (CONTENT-S7A): the study behind the "T" door
import './agi'       // Stage 7 (CONTENT-S7A): the room behind the round door
import './institute' // Stage 7 (CONTENT-S7A): the institute's held-out bench, the debate hall
import './postgame'  // Stage 7 (CONTENT-S7A): rematches, the League again, AlphaGo roaming, the checklist, the storyteller
import { CREDITS, DISCLAIMER } from './credits'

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
  about: DISCLAIMER,
  endCard: {
    title: 'LLMMON MYTHOS',
    subtitle: 'Act 1: The Peninsula',
    continued: 'Act 1 complete. To be continued in Toronto\u2026',
    credits: CREDITS,
  },
}
