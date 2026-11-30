#!/usr/bin/env node
// Battle kit: one scripted fight per arena rule, the evolution flows (in battle: accept,
// cancel, learn-move with a full moveset; out of battle: an evolution item) and the four
// finale phases, played headlessly with real key presses through the battle driver in
// lib/game.cjs. Fails on any hang (per-fight timeout / no progress) or console error.
//
//   node tools/playtest/battle_kit.cjs [--no-build] [--slow] [--only gym2,finale] [--port 5221]
//        [--dist DIR] [--out DIR] [--strips]
//
// --slow plays at real speed (default: ?fast=1). --strips saves frame strips per fight
// (implies --slow). Known pre-existing noise is not counted as an error: 404s for creature
// art that is not drawn yet (sprites/mons/*.png requested by the boot manifest) and
// "[audio] unknown music" for trainer music ids AUDIO has not written yet (--strict counts them).
'use strict'
const fs = require('fs')
const path = require('path')
const { Game, serve, sleep } = require('./lib/game.cjs')

const args = process.argv.slice(2)
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const STRIPS = args.includes('--strips')
const STRICT = args.includes('--strict') // also fail on the known pre-existing noise below
const SLOW = STRIPS || args.includes('--slow')
const ONLY = arg('--only', null) ? arg('--only').split(',') : null
const ROOT = path.resolve(__dirname, '../..')
const DIST = require('./lib/snapshot.cjs').snapshot(args) // one shared snapshot (out/dist), rebuilt when stale; --dist DIR / --no-build
const PORT = Number(arg('--port', '5221'))
const OUT = path.resolve(arg('--out', path.join(__dirname, 'out', 'battle_kit')))
const TIMEOUT = Number(arg('--timeout', SLOW ? '240000' : '90000'))

function build() {} // the snapshot is resolved (and built if stale) with DIST above

// ------------------------------------------------------------------ fights
// `setup` runs in the page: (K = __llmmonBattleKit, C = K.core, st = K.state) → BattleRequest.
// party: [[speciesId, level, extra?]]; bag: item counts; req: request expression.
const T = (id, extra = '') => `C.trainerBattleRequest(${JSON.stringify(id)}, rng${extra ? ', ' + extra : ''})`
const STRONG = [['claude_opus', 70, { bond: 255 }], ['gpt_5_5_xhigh', 66, { bond: 255 }], ['glm_max', 66, { bond: 255 }]]
const MID = (lv) => [['claude_opus', lv, { bond: 200 }], ['gpt_5_5_thinking', lv - 2, { bond: 200 }], ['glm_plus', lv - 2, { bond: 200 }]]

/** Strongest move with PP (players read the chart; good enough for a regression). */
function strongest(s) {
  const moves = (s.battle.me && s.battle.me.moves) || []
  let bi = 0; let bp = -1
  moves.forEach((m, i) => { const p = m.pp > 0 ? (m.power || 0) : -1; if (p > bp) { bp = p; bi = i } })
  return bi
}

const FIGHTS = [
  { id: 'gym1', rule: 'gradient_descent', party: MID(18), req: T('gym1_leader') },
  { id: 'gym2', rule: 'bigram_table', party: MID(24), req: T('gym2_leader'),
    // toggle the table once (SELECT) before the first move
    plan: (s, g, st) => { if (!st.toggled) { st.toggled = true; return { action: 'select' } } return { action: 'fight', move: strongest(s) } },
    check: (st) => st.sawTable ? null : 'bigram table never opened' },
  { id: 'gym3', rule: 'context_window', party: MID(30), req: T('gym3_leader') },
  { id: 'gym4', rule: 'stage_reset', party: MID(36), req: T('gym4_leader') },
  { id: 'gym5', rule: 'hidden_numbers', party: MID(50), req: T('gym5_leader') },
  { id: 'gym6', rule: 'receptive_field', party: MID(46), req: T('gym6_leader') },
  { id: 'gym7', rule: 'smart_targeting + copy_best_move', party: [['claude_haiku', 40, { bond: 200 }], ['claude_opus', 70, { bond: 200 }], ['gpt_5_5_xhigh', 66, { bond: 200 }]], req: T('gym7_leader') },
  { id: 'gym8', rule: 'token_budget', party: MID(58), req: T('gym8_leader') },
  { id: 'radford', rule: 'warmup', party: STRONG, req: T('league_radford') },
  { id: 'howard', rule: 'base_model', party: STRONG, req: T('league_howard') },
  { id: 'li', rule: 'temperature', party: STRONG, req: T('league_li'),
    // nudge the dial down twice with L (free actions), then fight
    plan: (s, g, st) => { st.n = (st.n || 0) + 1; if (st.n <= 2) return { action: 'temp', dir: 'L' } ; return { action: 'fight', move: strongest(s) } },
    check: (st, last) => (last.arena && last.arena.temperature < 0.5 ? null : `dial not turned down (${last.arena && last.arena.temperature})`) },
  { id: 'russell', rule: 'refusal', party: STRONG, req: T('league_russell') },
  { id: 'overfit', rule: 'overfit', party: [['claude_sonnet', 30, { bond: 120 }], ['gemma_4', 20]], req: T('overfit_admin'), bag: { patch: 3 },
    // go off-script on purpose (a switch and an item) so the glitch builds up
    plan: (s, g, st) => { st.n = (st.n || 0) + 1; if (st.n === 1) return { action: 'party', index: 1 }; return { action: 'fight', move: strongest(s) } },
    check: (st, last) => (last.arena && last.arena.offScript >= 1 ? null : 'no off-script turn counted') },
  // same page as the Overfit fight above (no reload): per-battle UI state must not leak
  { id: 'arena_reset', rule: 'no leak: overfit → bigram plate', noReload: true, party: MID(24), req: T('gym2_leader'),
    check: (st, last) => (last.arena && last.arena.plate && !/OVERFIT/i.test(last.arena.plate) ? null : `plate leaked: "${last.arena && last.arena.plate}"`) },
  // FIX-S2 regression: the long-run leak ("GRADIENT DESCENT + OVERFIT" on a Team Overfit fight after the gym).
  // A gym fight, a rule-less trainer, then Team Overfit on the same page: the last plate must read OVERFIT only.
  { id: 'leak_gd', rule: 'leak 1/3: gradient descent', party: MID(24), req: T('gym1_a') },
  { id: 'leak_plain', rule: 'leak 2/3: no rule (no plate)', noReload: true, party: MID(24), req: T('caltrain_1'),
    check: (st, last) => (!last.arena || !last.arena.plate ? null : `plate leaked into a rule-less fight: "${last.arena.plate}"`) },
  { id: 'leak_overfit', rule: 'leak 3/3: overfit plate alone', noReload: true, party: MID(24), req: T('overfit_grunt_1'),
    check: (st, last) => (last.arena && /^OVERFIT$/i.test(last.arena.plate || '') ? null : `plate: "${last.arena && last.arena.plate}"`) },
  { id: 'eval', rule: 'eval_light', party: MID(20), req: T('gym1_a', "{ arena: [{ id: 'eval_light', params: { on: true } }] }"), bag: { eval_suite: 1 },
    plan: (s, g, st) => { if (!st.flipped) { st.flipped = true; return { action: 'eval' } } return { action: 'fight', move: strongest(s) } },
    check: (st) => (st.lamp.size === 2 ? null : `EVAL light never toggled (${[...st.lamp]})`) },
  { id: 'tamper', rule: 'tamper', party: STRONG, req: T('gym1_leader', "{ arena: [{ id: 'tamper' }] }"), bag: { probe: 1 },
    plan: (s, g, st) => { st.n = (st.n || 0) + 1; if (st.n === 2) return { action: 'bag', item: 'Probe' }; return { action: 'fight', move: strongest(s) } } },
  { id: 'power', rule: 'power_seeking', party: [['claude_opus', 60, { bond: 255 }]], req: T('gym2_leader', "{ arena: [{ id: 'power_seeking' }] }") },
  { id: 'keys', rule: 'keys', party: STRONG, req: T('gym1_leader', "{ arena: [{ id: 'keys', params: { keysAvailable: 4, keysNeeded: 3, maxFailures: 3 } }] }") },
  { id: 'finale', rule: 'proxy_finale (4 phases)', party: [['claude_opus', 80, { bond: 255 }], ['gpt_5_5_xhigh', 80, { bond: 255 }], ['glm_max', 80, { bond: 255 }]],
    req: T('proxy_finale'), bag: { probe: 1, eval_suite: 1, max_patch: 9 },
    plan: (s, g, st) => {
      const a = s.battle.view && s.battle.view.arena
      if (a && a.phase === 2 && !a.probed && !st.probedAt) { st.probedAt = 1; return { action: 'bag', item: 'Probe' } }
      const me = s.battle.me
      if (me && me.hp < me.maxHp * 0.35 && !(s.battle.disabled || []).includes('bag')) return { action: 'bag', item: 'Max Patch' }
      return { action: 'fight', move: strongest(s) }
    },
    check: (st, last) => (st.phases.size >= 4 ? null : `saw phases ${[...st.phases].join(',')}`) },
  // ---- evolution
  { id: 'evo', rule: 'evolution (accept)', party: [['claude_fable', 15, { expToNext: 1 }]], req: "C.wildBattleRequest(C.createMon('gemma_4', 12, rng))",
    check: (st, last, party) => (party[0].id === 'claude_sonnet' ? null : `did not evolve (${party[0].id})`) },
  { id: 'evo_cancel', rule: 'evolution (B cancels)', party: [['claude_fable', 15, { expToNext: 1 }]], req: "C.wildBattleRequest(C.createMon('gemma_4', 12, rng))", evolve: 'cancel',
    check: (st, last, party) => (party[0].id === 'claude_fable' ? null : `evolved despite B (${party[0].id})`) },
  { id: 'evo_learn', rule: 'evolution + learn (full moveset)', party: [['gpt_5_4_mini', 13, { expToNext: 1, fourMoves: true }]], req: "C.wildBattleRequest(C.createMon('gemma_4', 8, rng))",
    check: (st, last, party) => (party[0].id !== 'gpt_5_4_mini' ? null : 'did not evolve') },
  { id: 'evo_item', rule: 'evolution item (launchEvolution)', item: true, party: [['mlp', 30]],
    check: (st, last, party) => (party[0].id === 'resnet' ? null : `item evolution failed (${party[0].id})`) },
]

// ------------------------------------------------------------------ page helpers
function setupSrc(f, seed) {
  return `(() => {
    const K = window.__llmmonBattleKit, C = K.core, st = K.state
    const rng = C.createRng(${seed})
    st.party.length = 0
    for (const [sp, lv, x] of ${JSON.stringify(f.party)}) {
      const m = C.createMon(sp, lv, rng)
      if (x && x.bond !== undefined) m.bond = x.bond
      if (x && x.expToNext) m.exp = C.expForLevel(C.getSpecies(sp).growth, lv + 1) - x.expToNext
      if (x && x.fourMoves) { const ids = ['quick_reply', 'small_talk', 'autocomplete', 'prompt_pulse', 'warm_nudge', 'focus_token']; for (const id of ids) if (m.moves.length < 4 && !m.moves.some((s) => s.id === id)) m.moves.push({ id, pp: C.getMove(id).pp }) }
      st.party.push(m)
    }
    for (const k of Object.keys(st.bag)) delete st.bag[k]
    Object.assign(st.bag, ${JSON.stringify(f.bag || { max_patch: 3 })})
    window.__ktDone = null
    ${f.item
      ? `const mon = st.party[0]; const to = C.evolutionTarget(mon, { item: 'skip_link' }) || 'resnet'
         K.launchEvolution(window.__llmmon.game, { mon, toSpeciesId: to }).then((ok) => (window.__ktDone = { evolved: ok }))`
      : `const req = ${f.req}
         window.__llmmon.battle(req).then((r) => (window.__ktDone = r))`}
    return true
  })()`
}

async function runFight(g, f, i) {
  g.begin(f.id)
  if (!f.noReload) await g.goto('new=1&map=overworld&spawn=lab_front')
  await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') && !i.busy && window.__llmmonBattleKit }, null, { timeout: 20000 })
  await sleep(SLOW ? 600 : 200)
  const st = { phases: new Set(), sawTable: false, lamp: new Set() }
  const t0 = Date.now()
  let lastArena = null
  let stripN = 0
  const handlers = {
    battleAction: f.plan ? (s) => f.plan(s, g, st) : (s) => ({ action: 'fight', move: strongest(s) }),
    evolve: f.evolve,
    learn: () => ({ forget: true, slot: 0 }),
    onBattleText: async (text) => { if (STRIPS && stripN < 6 && /used|super|ran out|sampled|declines|stays on|copy|greys|key turns|Probe|fine-tuned|flickers|evolv/i.test(text)) { stripN++; await g.frames(`${f.id}_${stripN}`, 10, 90) } },
    onEvolutionText: async (text) => { if (STRIPS && /evolving/.test(text)) await g.frames(`${f.id}_morph`, 16, 260, () => g.press('A')) },
  }
  await g.page.evaluate(setupSrc(f, 100 + i))
  let started = false
  try {
    await g.drive((s) => {
      if (s.battle || s.evolution) started = true
      if (s.battle) {
        const a = s.battle.arena || {}
        lastArena = { ...a, view: s.battle.view && s.battle.view.arena }
        const va = s.battle.view && s.battle.view.arena
        if (va && va.phase) st.phases.add(va.phase)
        if (a.table) st.sawTable = true
        if (va && va.evalLight !== undefined) st.lamp.add(va.evalLight)
      }
      return started && !s.battle && !s.evolution && s.info.scenes.includes('Overworld') && !s.info.busy
    }, handlers, TIMEOUT)
  } catch (e) {
    await g.shot(`hang_${f.id}`).catch(() => {})
    return { ok: false, why: `hang/timeout: ${e.message.split('\n')[0].slice(0, 300)}`, ms: Date.now() - t0 }
  }
  const done = await g.page.evaluate(() => window.__ktDone)
  const party = await g.page.evaluate(() => window.__llmmonBattleKit.state.party.map((m) => ({ id: m.speciesId, lv: m.level, hp: m.hp })))
  const why = f.check ? f.check(st, { arena: lastArena }, party, done) : null
  await g.end()
  return { ok: !why, why, outcome: done && (done.outcome || (done.evolved ? 'evolved' : 'stayed')), ms: Date.now() - t0, party }
}

async function main() {
  build()
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
  const srv = await serve(DIST, PORT)
  const g = await Game.launch({ port: PORT, outDir: OUT, fast: !SLOW, quick: !SLOW, seed: 7, query: 'new=1&map=overworld&spawn=lab_front', dist: DIST })
  const knownNoise = []
  const missingArt = new Set()
  const unknownMusic = new Set()
  g.page.on('response', (r) => { if (r.status() === 404 && /sprites\/mons\//.test(r.url())) missingArt.add(r.url().split('/').pop()) })
  const results = []
  const list = FIGHTS.filter((f) => !ONLY || ONLY.includes(f.id) || (f.id === 'overfit' && ONLY.includes('arena_reset')) || (/^leak_/.test(f.id) && ONLY.some((o) => /^leak/.test(o))))
  for (let i = 0; i < list.length; i++) {
    const f = list[i]
    const errBefore = g.errors.length
    let r
    try { r = await runFight(g, f, i) } catch (e) { r = { ok: false, why: `crash: ${e.message.split('\n')[0]}` } }
    const errs = g.errors.slice(errBefore)
    const KNOWN = STRICT ? /GL Driver Message/ : /Failed to load resource: the server responded with a status of 404|GL Driver Message|\[audio\] unknown music/
    for (const e of errs) { const m = /unknown music "([^"]+)"/.exec(e.s); if (m) unknownMusic.add(m[1]) }
    const real = errs.filter((e) => !KNOWN.test(e.s))
    knownNoise.push(errs.length - real.length)
    if (real.length) { r.ok = false; r.why = (r.why ? r.why + '; ' : '') + `${real.length} console error(s): ${real[0].s.slice(0, 200)}` }
    results.push({ id: f.id, rule: f.rule, ...r })
    console.log(`${r.ok ? 'PASS' : 'FAIL'} ${f.id.padEnd(10)} ${f.rule.padEnd(34)} ${(r.outcome || '').padEnd(8)} ${((r.ms || 0) / 1000).toFixed(1)} s ${r.why || ''}`)
  }
  await g.close()
  srv.close()
  const failed = results.filter((r) => !r.ok)
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify({ slow: SLOW, results, missingCreatureArt: [...missingArt].sort(), unknownMusic: [...unknownMusic], knownNoise404: knownNoise.reduce((a, b) => a + b, 0), strips: g.strips || [] }, null, 2))
  console.log(`\n${results.length - failed.length}/${results.length} passed; ignored ${knownNoise.reduce((a, b) => a + b, 0)} boot 404s for ${missingArt.size} undrawn creature sprites; unknown music ids (content): ${[...unknownMusic].join(', ') || 'none'}`)
  process.exit(failed.length ? 1 : 0)
}

main().catch((e) => { console.error(e); process.exit(2) })
