import { it } from 'vitest'
import { ITEMS } from '../../../data/index.ts'
import { Battle } from '../battle.ts'
import { createRng } from '../rng.ts'
import { calcStats } from '../mon.ts'
import { trainerBattleRequest } from '../requests.ts'
import { buildTeam, playerInput } from './gauntlet.ts'
for (const id of ['tool_heldout', 'tool_schedule', 'tool_adapter']) (ITEMS as any)[id] ??= { id, name: id, pocket: 'key', price: 0, description: '', effect: { kind: 'key' }, usableInBattle: true, usableOnMon: false }
const LABS13 = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta', 'microsoft', 'alibaba', 'scorewell']
for (const n of [2, 4]) it('dbg' + n, () => {
  const rng = createRng(5)
  const party = buildTeam('claude_fable', 68, ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a'], 64, rng, 200)
  const req: any = trainerBattleRequest('proxy_final_' + n, rng)
  req.enemyParty[0].hp = Math.ceil(calcStats(req.enemyParty[0]).hp * [1, 0.7, 0.4, 0.15][n - 1])
  if (n === 4) req.arena = req.arena.map((r: any) => ({ ...r, params: { ...r.params, keyLabs: LABS13 } }))
  const bag: any = { probe: 1, tool_adapter: 1, max_patch: 4 }
  const b = new Battle({ request: { ...req, scriptWhiteOut: true }, party, bag, rng, context: { evalLight: true } })
  const show = (ev: any[]) => console.log(ev.filter((e) => e.type === 'text').map((e) => e.text).join(' | '))
  show(b.start())
  for (let k = 0; k < 40 && b.getPrompt().kind !== 'end'; k++) {
    let i: any = playerInput(b, rng, 'smart', bag)
    if (n === 4 && k === 0) i = { type: 'item', itemId: 'tool_adapter' }
    if (b.validate(i)) { console.log('invalid', JSON.stringify(i), b.validate(i)); i = { type: 'fight', moveIndex: 0 } }
    show(b.submit(i))
  }
  console.log(b.result)
})
