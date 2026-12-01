// Gym, League, Team Overfit and finale balance. For every fight: a sensible team at
// the STORY_BIBLE §9 level band, played by a chart-reading player who heals when low
// and uses the arena's counter-play, wins most of the time; button-mashing with no
// items, three levels lower and with only two LLMMON (the "careless" player) loses
// most of the time.
// Report: npx vitest run gyms --silent=false

import { describe, expect, it } from 'vitest'
import { STARTER_IDS, getMove } from '../../../data/index.ts'
import { createRng } from '../rng.ts'
import { calcStats } from '../mon.ts'
import { buildTeam, fight, type PlayerPolicy } from './gauntlet.ts'

interface FightSpec {
  id: string
  /** Starter level, other team members' level. */
  ace: number
  level: number
  catches: string[]
  bag: Record<string, number>
  /** Careless setup: same fight, no items, button-mashing. */
  minSmart: number
  maxCareless: number
  badges?: string[]
  bond?: number
  /** INTEG-S5: a move the starter was taught on the way (the Token Works guide's free short-move lesson); it replaces the weakest. */
  teach?: string[]
}

const P = (n: number) => ({ patch: n })
const BP = (n: number, m = 0) => ({ big_patch: n, patch: m })
const MP = (n: number, m = 0) => ({ max_patch: n, big_patch: m })

export const FIGHTS: FightSpec[] = [
  { id: 'gym1_leader', ace: 12, level: 9, catches: ['sigmoid', 'gemma_4'], bag: P(3), minSmart: 0.7, maxCareless: 0.5 },
  { id: 'gym2_leader', ace: 19, level: 14, catches: ['llama_scout', 'sigmoid'], bag: BP(2, 2), minSmart: 0.7, maxCareless: 0.5 },
  { id: 'gym3_leader', ace: 25, level: 20, catches: ['claude_haiku', 'glove', 'llama_scout'], bag: BP(2, 3), minSmart: 0.7, maxCareless: 0.5 },
  { id: 'gym4_leader', ace: 32, level: 29, catches: ['llama_maverick', 'mistral_medium', 'relu', 'qwen', 'command_r'], bag: BP(4), minSmart: 0.7, maxCareless: 0.5 },
  // FIX-GYM4: the party the Stage 3 critic and the autopilot actually brought (starter Lv28-29, a creek ReLU and a Gemma
  // at 25-26, the Mountain View Big Patches): re-centred stages must not make Ioffe a wall for it.
  { id: 'gym4_leader', ace: 29, level: 25, catches: ['relu', 'gemma_4'], bag: BP(3), minSmart: 0.85, maxCareless: 0.5 },
  // FIX-S4A: Hinton (Lv31-36, cross_entropy) and rival 3 are Act 2 leader-class fights: their real gate is the
  // "Act 2+ leaders" block of progression.test.ts (the actual no-grind arrival party, sensible 70-90%, a one-move
  // spammer < 35%). Here: a tidier team at the arrival level (starter 35, three catches at 31) still wins.
  { id: 'gym5_leader', ace: 35, level: 31, catches: ['kimi', 'relu', 'llama_scout'], bag: BP(3), minSmart: 0.7, maxCareless: 0.5 },
  { id: 'rival_yilong3_*', ace: 33, level: 29, catches: ['kimi', 'relu', 'llama_scout'], bag: BP(3), minSmart: 0.7, maxCareless: 0.5 },
  // INTEG-S4: van den Oord (37 / 38 / 40 / 42, held items, one Big Patch, a leader AI that reads the field), arena
  // receptive_field x1.1 / x3.5 / x5, at the arrival the no-grind curve really gives (starter Lv42; Theo's LSTM, a creek
  // ReLU, Kimi, the 401's GRU, Big Patches), played the sensible way (gauntlet.ts fieldPlay). His real gate is the
  // "Act 2+ leaders" block of progression.test.ts at the actual no-grind arrival party.
  { id: 'gym6_leader', ace: 42, level: 33, catches: ['lstm', 'relu', 'kimi', 'gru'], bag: BP(3), minSmart: 0.7, maxCareless: 0.5 },
  // INTEG-S5: Vaswani (Attention Head 42, BERT 43, Adam 43, T5 43, Transformer (base) 48; attention + copy_best_move)
  // and Sennrich (Byte 48, WordPiece 48, SentencePiece 49, BPE 53; token_budget 16 reserve + fizzle) at the Act 3
  // arrival party the no-grind curve gives with the Distill Link (Vaswani: starter 48, bench 42; Sennrich: starter 53,
  // bench 48), played the sensible way (attentiveMove / fittingMove). The real gate is progression.test.ts LEADERS.
  { id: 'gym7_leader', ace: 48, level: 42, catches: ['relu', 'kimi', 'gru', 'lstm', 'lstm'], bag: BP(4), minSmart: 0.7, maxCareless: 0.5 },
  // CONTENT-S5B (T-2 fix, Token Budget in BPE tokens, budget 16): this generic bench (no Seattle tutor moves) has few
  // short-named moves, so after his long reply it often has nothing that fits; a smoke test only (careless still
  // loses). The real gate, at the typical arrival party, is progression.test.ts LEADERS (sensible 70-78%).
  { id: 'gym8_leader', ace: 53, level: 48, catches: ['relu', 'kimi', 'gru', 'transformer_base', 'transformer_base'], bag: BP(5), teach: ['attend', 'merge'], minSmart: 0.15, maxCareless: 0.5 },
  { id: 'league_radford', ace: 61, level: 59, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: MP(4, 2), teach: ['attend', 'merge'], minSmart: 0.7, maxCareless: 0.5 },
  { id: 'league_howard', ace: 61, level: 59, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: MP(4, 2), minSmart: 0.65, maxCareless: 0.5 },
  { id: 'league_li', ace: 61, level: 59, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: MP(4, 2), minSmart: 0.65, maxCareless: 0.5 },
  { id: 'league_russell', ace: 62, level: 60, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: MP(4, 2), minSmart: 0.65, maxCareless: 0.5 },
  { id: 'champion_karpathy', ace: 62, level: 60, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: MP(4, 2), minSmart: 0.6, maxCareless: 0.4 },
  { id: 'overfit_grunt_1', ace: 15, level: 12, catches: ['sigmoid'], bag: P(1), minSmart: 0.85, maxCareless: 1 },
  { id: 'overfit_admin', ace: 18, level: 13, catches: ['llama_scout', 'sigmoid'], bag: BP(1, 2), minSmart: 0.7, maxCareless: 0.6 },
  // stage 3a: the library battle comes early in Palo Alto (typical arrival Lv21-22 with Mina's Claude Haiku)
  { id: 'rival_yilong2_*', ace: 22, level: 18, catches: ['claude_haiku', 'llama_scout', 'glove'], bag: BP(2, 2), minSmart: 0.7, maxCareless: 0.5 },
  { id: 'proxy_finale', ace: 63, level: 60, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: { ...MP(4, 2), probe: 1, eval_suite: 1 }, minSmart: 0.6, maxCareless: 0.2, bond: 230 },
  // CONTENT-S6C: the finale as played (finaleBattle.ts): four segments at the top of the board, Proxy Lv70 / 70 / 66 / 66,
  // each from its own start at full team (the real fight carries the team over: progression.test.ts "the finale" plays the
  // whole run at the typical player's own party, 70-85% first try). INTEG-S6: the team at the real arrival (starter 64,
  // the bench 61) raised all game (bond 220: phase 4's keys read it). Tools in the bag; the lamp starts off here.
  { id: 'proxy_final_1', ace: 64, level: 61, bond: 220, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: { ...MP(4, 4), probe: 1, eval_suite: 1, tool_heldout: 1, tool_schedule: 1, tool_adapter: 1 }, minSmart: 0.85, maxCareless: 1 },
  { id: 'proxy_final_2', ace: 64, level: 61, bond: 220, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: { ...MP(4, 4), probe: 1, eval_suite: 1, tool_heldout: 1, tool_schedule: 1, tool_adapter: 1 }, minSmart: 0.85, maxCareless: 0.1 },
  { id: 'proxy_final_3', ace: 64, level: 61, bond: 220, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: { ...MP(4, 4), probe: 1, eval_suite: 1, tool_heldout: 1, tool_schedule: 1, tool_adapter: 1 }, minSmart: 0.8, maxCareless: 0.5 },
  { id: 'proxy_final_4', ace: 64, level: 61, bond: 220, catches: ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], bag: { ...MP(4, 4), probe: 1, eval_suite: 1, tool_heldout: 1, tool_schedule: 1, tool_adapter: 1 }, minSmart: 0.8, maxCareless: 0.5 },
]
// INTEG-S6: Radford at a real threshold again. CONTENT-S6B had loosened it to 0.5 because this generic team gave GLM Max
// only level-up moves (Blank Infill, a same-type step of 105, and Multi-Head 90), both over the caps. Every player at the
// League has had the Token Works guide's free lesson (Attend for a special attacker, Merge for a physical one: `teach`),
// which is a step that fits; the real gate at the typical arrival party is progression.test.ts LEADERS.

const N = 60

function rate(spec: FightSpec, starter: string, policy: PlayerPolicy, seed: number, bond = spec.bond) {
  let wins = 0
  let turns = 0
  for (let i = 0; i < N; i++) {
    const rng = createRng(seed + i * 101)
    // Careless = under-prepared button-masher: 3 levels lower, only the starter and one catch, no items.
    const party = policy === 'smart' ? buildTeam(starter, spec.ace, spec.catches, spec.level, rng, bond) : buildTeam(starter, spec.ace - 3, spec.catches.slice(0, 1), spec.level - 3, rng, bond)
    const bag = policy === 'smart' ? { ...spec.bag } : { eval_suite: 1 }
    if (spec.teach) {
      // offered a choice (progression.ts 'teach'): the move that suits the starter's stronger attacking stat
      const st = calcStats(party[0])
      const id = spec.teach.find((m) => getMove(m).category === (st.atk >= st.spa ? 'physical' : 'special')) ?? spec.teach[0]
      const powers = party[0].moves.map((m) => getMove(m.id).power)
      const slot = party[0].moves.length < 4 ? party[0].moves.length : powers.indexOf(Math.min(...powers))
      // (the guide offers it for the meter: taken over the weakest move, as progression.ts 'teach' does)
      if (!party[0].moves.some((m) => m.id === id)) party[0].moves[slot] = { id, pp: getMove(id).pp }
    }
    const r = fight(spec.id.replace('*', starter), party, rng, policy, bag, { badges: spec.badges })
    if (r.win) wins++
    turns += r.turns
  }
  return { win: wins / N, turns: turns / N }
}

describe('gym / League / finale balance', () => {
  for (const spec of FIGHTS) {
    it(`${spec.id}: sensible team wins, careless play loses`, () => {
      const lines: string[] = []
      for (const starter of STARTER_IDS) {
        const smart = rate(spec, starter, 'smart', 11)
        const careless = rate(spec, starter, 'careless', 17)
        lines.push(`${starter} smart ${(smart.win * 100).toFixed(0)}% (${smart.turns.toFixed(0)}t) careless ${(careless.win * 100).toFixed(0)}%`)
        expect.soft(smart.win, `${spec.id} ${starter} smart`).toBeGreaterThanOrEqual(spec.minSmart)
        expect.soft(careless.win, `${spec.id} ${starter} careless`).toBeLessThanOrEqual(spec.maxCareless)
      }
      console.log(`${spec.id}: ${lines.join(' | ')}`)
    })
  }
})

// Every other stage 2-3 trainer: a player at the expected level, reading the chart, wins.
const CALTRAIN = ['llama_scout', 'gpt_5_4_mini', 'sigmoid']
// (FIX-S2 level curve: the levels a typical player has on arrival; progression.test.ts plays them in order.)
const STAGE2: [string, number, number, string[]][] = [
  ['gym1_a', 10, 8, ['sigmoid']], ['gym1_b', 11, 8, ['sigmoid']], ['gym1_c', 11, 8, ['sigmoid']],
  ['caltrain_1', 13, 10, CALTRAIN], ['caltrain_2', 13, 10, CALTRAIN], ['caltrain_3', 13, 10, CALTRAIN], ['caltrain_4', 14, 11, CALTRAIN],
  ['caltrain_5', 14, 11, CALTRAIN], ['caltrain_6', 14, 11, CALTRAIN], ['caltrain_7', 15, 12, CALTRAIN], ['caltrain_8', 15, 12, CALTRAIN],
  ['overfit_grunt_2', 15, 12, ['sigmoid']], ['overfit_grunt_3', 16, 12, ['sigmoid']], ['overfit_grunt_4', 16, 12, ['llama_scout']], ['overfit_grunt_5', 17, 13, ['llama_scout']], ['overfit_grunt_6', 17, 13, ['llama_scout']],
  ['gym2_a', 17, 13, ['llama_scout', 'sigmoid']], ['gym2_b', 18, 13, ['llama_scout', 'sigmoid']], ['gym2_c', 18, 13, ['llama_scout', 'sigmoid']],
]

describe('stage 2-3 trainers', () => {
  it('a sensible team at the expected level beats every gym trainer, Caltrain rider and grunt', () => {
    const lines: string[] = []
    for (const [id, ace, level, catches] of STAGE2) {
      for (const starter of STARTER_IDS) {
        let wins = 0
        for (let i = 0; i < 20; i++) {
          const rng = createRng(500 + i * 13)
          if (fight(id, buildTeam(starter, ace, catches, level, rng), rng, 'smart', { patch: 2 }).win) wins++
        }
        lines.push(`${id}/${starter} ${wins * 5}%`)
        expect.soft(wins, `${id} ${starter}`).toBeGreaterThanOrEqual(15)
      }
    }
    console.log(lines.join(' · '))
  })

  it('the finale needs a well-raised team: fresh catches (low bond) take Proxy\'s offer', () => {
    const spec = FIGHTS.find((f) => f.id === 'proxy_finale')!
    const raised = rate(spec, 'glm', 'smart', 31, 230).win
    const fresh = rate(spec, 'glm', 'smart', 31, 30).win
    console.log(`proxy_finale glm: bond 230 ${(raised * 100).toFixed(0)}%, bond 30 ${(fresh * 100).toFixed(0)}%`)
    expect(fresh).toBeLessThan(raised - 0.3)
  })
})
