#!/usr/bin/env node
// Stage-2 systems tests (SYSTEMS-3): held items (party GIVE/TAKE, bag GIVE, summary + party
// markers), berries and evolution items from the bag, a level-up evolution in a real battle
// (accept and cancel), the badge case and badge-get scene with the final art, the move tutor
// flow (free slot + forget a move), a gym trainer battle (gym background, leader music,
// leader_last on the last mon), Model Center PCs, neighbour-map stand-ins, a same-map warp
// keeping a running puzzle timer, ambience + skill sfx, the menu layout fixes. Debug hooks are
// used for setup only; every flow is played with key presses.
//
//   node tools/playtest/tests4.cjs [--no-build] [--only a,b] [--dist DIR] [--port N] [--seed N]
'use strict'
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const { Game, serve, sleep } = require('./lib/game.cjs')

const args = process.argv.slice(2)
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const ROOT = path.resolve(__dirname, '../..')
const DIST = require('./lib/snapshot.cjs').snapshot(args) // one shared snapshot (out/dist), rebuilt when stale; --dist DIR / --no-build
const PORT = Number(arg('--port', '5240'))
const OUT = path.resolve(arg('--out', path.join(__dirname, 'out/tests4')))
const SEED = Number(arg('--seed', '11'))
const ONLY = arg('--only', null)
const results = []
let browser

const BASE_FLAGS = { arrived: true, visited_2f: true, read_notebook: true, mom_lab_call: true, met_rival: true, met_aide: true, starter: 'claude_fable', rescue_done: true, got_dex: true, has_run: true, debug_no_encounters: true }

function record(name, ok, detail) {
  results.push({ name, ok, detail })
  console.log(`${ok === true ? 'PASS' : ok === false ? 'FAIL' : 'INFO'} [${name}] ${detail}`)
}
const audioLog = (g) => g.page.evaluate(() => (window.__audioLog || []).splice(0))

async function setup(name, o = {}) {
  const dir = path.join(OUT, name)
  fs.mkdirSync(dir, { recursive: true })
  const q = new URLSearchParams({ map: o.map || '_test', new: '1' })
  if (o.spawn) q.set('spawn', o.spawn)
  const g = await Game.launch({ browser, port: PORT, outDir: dir, quick: true, seed: o.seed ?? SEED, query: q.toString(), dist: DIST })
  g.errors = []
  g.page.on('pageerror', (e) => g.errors.push(String(e)))
  g.page.on('console', (m) => { if (m.type() === 'error') g.errors.push(m.text()) })
  await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s && s.info.scenes.includes('Overworld') && !s.info.busy }, null, { timeout: 20000 })
  await g.page.evaluate((o) => {
    const L = window.__llmmon
    for (const [k, v] of Object.entries(o.flags || {})) L.setFlag(k, v)
    if (o.party) {
      L.state.party.length = 0
      for (const [id, lv, mut] of o.party) { const m = L.giveMon(id, lv); if (mut) Object.assign(m, mut) }
    }
    for (const [k, v] of Object.entries(o.items || {})) L.giveItem(k, v)
    if (o.money != null) L.state.money = o.money
    for (const id of o.caught || []) { L.state.markSeen(id); L.state.markCaught(id) }
  }, { flags: { ...BASE_FLAGS, ...(o.flags || {}) }, party: o.party, items: o.items, money: o.money, caught: o.caught })
  if (o.warp) await g.page.evaluate((w) => window.__llmmon.warp(...w), o.warp)
  await sleep(500)
  await g.waitIdle()
  await audioLog(g)
  return g
}

const top = async (g, where = 'UI') => { const s = await g.snap(); return where === 'Battle' ? s.battle && s.battle.top : where === 'Evolution' ? s.evolution && s.evolution.top : s.ui && s.ui.top }
/** Wait until the top widget of the UI stack satisfies `pred`. */
async function waitTop(g, pred, timeout = 8000, where = 'UI') {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    const t = await top(g, where)
    if (t && pred(t)) return t
    await sleep(40)
  }
  throw new Error('waitTop timeout; top=' + JSON.stringify(await top(g, where)))
}
/** Pick the entry labelled `label` in the list on top of the stack. */
async function pickLabel(g, label, where = 'UI') {
  const t = await waitTop(g, (t) => t.cls !== 'BagScreen' && Array.isArray(t.labels) && t.labels.some((l) => l === label || (l && l.startsWith(label))) && typeof t.index === 'number', 8000, where)
  const i = t.labels.findIndex((l) => l === label || (l && l.startsWith(label)))
  await g.pick(i, where)
  await sleep(120)
}
/** Press A until the top widget is not a message (DialogBox / waitButton / UI dialog text). */
async function ack(g, n = 12) {
  for (let i = 0; i < n; i++) {
    const s = await g.snap()
    const t = s.ui && s.ui.top
    const msg = t && (t.cls === 'DialogBox' || t.cls === 'Object' || (s.ui.dlg && s.ui.dlg !== 'idle' && s.ui.dlg !== 'held' && !Array.isArray(t.labels)))
    if (!msg) return
    await g.press('A')
    await sleep(150)
  }
}
async function openStart(g, label) {
  await g.press('START')
  await sleep(250)
  await pickLabel(g, label)
  await sleep(350)
}
const party = (g) => g.page.evaluate(() => window.__llmmon.state.party.map((m) => ({ id: m.speciesId, lv: m.level, hp: m.hp, held: m.heldItem || null, moves: m.moves.map((x) => x.id) })))
const bag = (g) => g.page.evaluate(() => ({ ...window.__llmmon.state.bag }))

const T = {}

// ---------------------------------------------------------------- held items
T.held = async () => {
  const g = await setup('held', { party: [['claude_fable', 12], ['gpt_5_4_mini', 8, { hp: 5 }]], items: { heat_sink: 1, context_berry: 2, patch: 1 } })
  // party → mon 0 → ITEM → GIVE → Heat Sink
  await openStart(g, 'LLMMON')
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  await g.press('A'); await sleep(200)
  await pickLabel(g, 'ITEM')
  await pickLabel(g, 'GIVE')
  const bt = await waitTop(g, (t) => t.cls === 'ListMenu' && Array.isArray(t.labels) && t.labels.includes('Heat Sink'))
  const onlyHeld = !bt.labels.includes('Patch')
  await pickLabel(g, 'Heat Sink')
  await sleep(300)
  await g.shot('give_msg', 'Heat Sink given (party screen message)')
  await ack(g)
  let p = await party(g)
  let b = await bag(g)
  const gave = p[0].held === 'heat_sink' && !b.heat_sink
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  await g.shot('party_marker', 'Party list with the held-item marker')
  // SUMMARY shows it
  await g.press('A'); await sleep(200)
  await pickLabel(g, 'SUMMARY')
  await sleep(400)
  await g.shot('summary_item', 'Summary: held item')
  await g.press('B'); await sleep(300)
  // TAKE
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  await g.press('A'); await sleep(200)
  await pickLabel(g, 'ITEM')
  await pickLabel(g, 'TAKE')
  await sleep(300)
  await ack(g)
  p = await party(g)
  b = await bag(g)
  const took = !p[0].held && b.heat_sink === 1
  await g.press('B'); await sleep(300)
  await g.press('B'); await sleep(300)
  record('held_party_give_take', gave && took && onlyHeld, `give → ${gave} (bag lists only held items: ${onlyHeld}); take → ${took}; party ${JSON.stringify(p.map((m) => m.held))} bag ${JSON.stringify(b)}`)

  // bag → Context Berry → GIVE → mon 1; then a second berry: USE (eat) on the hurt mon
  await waitIdleMenu(g)
  await openStart(g, 'BAG')
  await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels && t.labels.includes('Context Berry'))
  await g.shot('bag_icons', 'Bag with the item icon slot')
  await pickLabel(g, 'Context Berry')
  await g.shot('bag_berry_menu', 'Berry: USE / GIVE / CANCEL')
  await pickLabel(g, 'GIVE')
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  await g.pick(1); await sleep(300)
  await ack(g)
  p = await party(g)
  const berryHeld = p[1].held === 'context_berry'
  await pickLabel(g, 'Context Berry')
  await pickLabel(g, 'USE')
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  const hp0 = (await party(g))[1].hp
  await g.pick(1); await sleep(300)
  await g.shot('berry_eaten', 'Berry eaten from the bag')
  await ack(g)
  p = await party(g)
  b = await bag(g)
  const ate = p[1].hp === hp0 + 10 && !b.context_berry
  record('held_bag_give_berry', berryHeld && ate, `bag GIVE → mon 1 holds ${p[1].held}; USE berry: HP ${hp0} → ${p[1].hp}; bag ${JSON.stringify(b)}`)
  const icon = await g.page.evaluate(() => { const ui = window.__llmmon.game.scene.getScene('UI'); const w = ui.stack.list.find((x) => x.constructor.name === 'BagScreen'); return w ? w.debugInfo : null })
  record('item_icons', !!icon && /^(ui|icon)\/item_/.test(icon.icon || ''), `bag icon slot: ${JSON.stringify(icon)}`)
  for (let i = 0; i < 3; i++) { await g.press('B'); await sleep(250) }
  // script API
  const api = await g.page.evaluate(async () => {
    const L = window.__llmmon
    return { ok: true, held: L.state.party.map((m) => m.heldItem || null) }
  })
  record('held_no_errors', g.errors.length === 0, `console errors: ${g.errors.slice(0, 3).join(' | ') || 'none'}; ${JSON.stringify(api)}`)
  await g.close()
}

async function waitIdleMenu(g) {
  for (let i = 0; i < 40; i++) {
    const s = await g.snap()
    if (!s.ui.menuOpen && (!s.ui.top || s.ui.top.cls !== 'PartyScreen')) return
    await g.press('B'); await sleep(200)
  }
}

// ---------------------------------------------------------------- evolution items
T.evo_item = async () => {
  const g = await setup('evo_item', { party: [['mlp', 20], ['mlp', 20]], items: { skip_link: 2 } })
  const useOn = async (idx, cancel) => {
    await openStart(g, 'BAG')
    await pickLabel(g, 'Skip Link')
    await pickLabel(g, 'USE')
    await waitTop(g, (t) => t.cls === 'PartyScreen')
    await g.pick(idx)
    const phases = []
    const t0 = Date.now()
    let shot = false
    while (Date.now() - t0 < 30000) {
      const s = await g.snap()
      if (!s.evolution) { if (phases.length && !s.info.scenes.includes('Evolution')) break; await sleep(60); continue }
      phases.push(s.evolution.phase)
      if (s.evolution.phase === 'morph' && !shot) { shot = true; await sleep(500); await g.shot(cancel ? 'evo_cancel_morph' : 'evo_morph', 'Evolution (item)'); if (cancel) { await g.press('B'); await sleep(200); continue } }
      if (s.evolution.top && Array.isArray(s.evolution.top.labels)) { if (/Stop learning/.test(s.evolution.text || '')) await g.pick(0, 'Evolution'); else await g.press('B'); await sleep(150); continue }
      await g.press('A'); await sleep(120)
    }
    await sleep(500)
    if (process.env.DBG) console.log('after evo', JSON.stringify((await g.snap()).ui.top), JSON.stringify((await g.snap()).info.scenes))
    for (let i = 0; i < 4; i++) { const s = await g.snap(); if (!s.ui.menuOpen && !s.ui.top) break; await g.press('B'); await sleep(250); if (process.env.DBG) console.log('B', JSON.stringify((await g.snap()).ui.top)) }
    return [...new Set(phases)]
  }
  let ph1
  try { ph1 = await useOn(0, false) } catch (e) { throw new Error(e.message + ' errors: ' + g.errors.join(' | ')) }
  let p = await party(g)
  let b = await bag(g)
  const ok1 = p[0].id === 'resnet' && b.skip_link === 1
  const ph2 = await useOn(1, true)
  p = await party(g)
  b = await bag(g)
  const ok2 = p[1].id === 'mlp' && b.skip_link === 1
  const dex = await g.page.evaluate(() => window.__llmmon.state.caught.includes('resnet'))
  record('evolution_item', ok1 && ok2 && dex, `accept: ${p[0].id} (phases ${ph1.join('>')}), skip_link left ${b.skip_link}; cancel: ${p[1].id} (phases ${ph2.join('>')}); resnet in dex ${dex}; errors ${g.errors.length}`)
  await g.close()
}

// ---------------------------------------------------------------- level-up evolution in battle
async function levelEvo(cancel) {
  const g = await setup(cancel ? 'evo_battle_cancel' : 'evo_battle', { party: [['gpt_5_4_mini', 13]] })
  await g.page.evaluate(() => {
    const L = window.__llmmon
    const K = window.__llmmonBattleKit
    const m = L.state.party[0]
    const sp = K.core.getSpecies(m.speciesId)
    m.exp = K.core.expForLevel(sp.growth, 14) - 1
    const foe = K.core.createMon('gemma_4', 3, K.core.createRng(5))
    window.__res = null
    L.battle(K.core.wildBattleRequest(foe)).then((r) => { window.__res = r })
  })
  const phases = []
  let shot = false
  const t0 = Date.now()
  while (Date.now() - t0 < 60000) {
    const done = await g.page.evaluate(() => window.__res)
    if (done) break
    const s = await g.snap()
    if (s.evolution) {
      phases.push('evo:' + s.evolution.phase)
      if (s.evolution.phase === 'morph' && !shot) { shot = true; await g.shot('morph', 'Level-up evolution'); if (cancel) { await g.press('B'); await sleep(150); continue } }
      if (s.evolution.top && Array.isArray(s.evolution.top.labels)) { if (/Stop learning/.test(s.evolution.text || '')) await g.pick(0, 'Evolution'); else await g.press('B'); await sleep(150); continue }
      await g.press('A'); await sleep(100)
      continue
    }
    if (s.battle) {
      phases.push(s.battle.phase)
      if (s.battle.phase === 'command') {
        await g.pick(0, 'Battle', true); await sleep(150)
        const mv = s.battle.me.moves.reduce((a, m, i, arr) => (m.power > arr[a].power ? i : a), 0)
        await g.pick(mv, 'Battle', true); await sleep(150)
        continue
      }
      if (s.battle.top && Array.isArray(s.battle.top.labels) && s.battle.top.labels.includes('YES')) { await g.press('B'); await sleep(150); continue }
    }
    await g.press('A'); await sleep(90)
  }
  const res = await g.page.evaluate(() => window.__res)
  const p = await party(g)
  if (!res) { await g.shot('stuck', 'stuck'); console.log(JSON.stringify((await g.snap()).battle).slice(0, 600)) }
  await g.close()
  return { res, p, phases: [...new Set(phases)] }
}
T.evo_battle = async () => {
  const a = await levelEvo(false)
  record('evolution_battle_accept', a.res && a.res.outcome === 'win' && a.p[0].id === 'gpt_5_5' && (a.res.evolved || []).length === 1, `result ${JSON.stringify(a.res && { outcome: a.res.outcome, evolved: a.res.evolved, dex: a.res.dexRegister })}; party ${a.p[0].id} L${a.p[0].lv}; phases ${a.phases.join('>')}`)
  const c = await levelEvo(true)
  record('evolution_battle_cancel', c.res && c.res.outcome === 'win' && c.p[0].id === 'gpt_5_4_mini' && c.p[0].lv === 14, `result ${JSON.stringify(c.res && { outcome: c.res.outcome, evolved: c.res.evolved })}; party ${c.p[0].id} L${c.p[0].lv}; phases ${c.phases.join('>')}`)
}

// ---------------------------------------------------------------- badges
T.badges = async () => {
  const g = await setup('badges', { party: [['claude_fable', 12]], flags: { badge_gradient: true } })
  await g.press('START'); await sleep(250)
  const tt = await top(g)
  const name = await g.page.evaluate(() => window.__llmmon.state.playerName)
  await g.pick(tt.labels.findIndex((l) => l === name.toUpperCase())); await sleep(400)
  const t = await top(g)
  await g.shot('card_front', 'Trainer card with a badge')
  await g.press('A'); await sleep(300)
  await g.shot('badge_case', 'Badge case with the Gradient Badge')
  const art = await g.page.evaluate(() => {
    const tx = window.__llmmon.game.textures
    return ['ui/badge_gradient', 'ui/badge_gradient_big'].map((k) => { const src = tx.get(k).getSourceImage(); return `${k} ${src.width}x${src.height} ${src instanceof HTMLCanvasElement ? 'PROCEDURAL' : 'art'}` })
  })
  await g.press('B'); await sleep(300)
  await waitIdleMenu(g)
  // badge-get scene with the big art
  await g.page.evaluate(() => { window.__audioLog = []; window.__bg = false; window.__llmmon.game.scene.getScene('UI').badgeGet('likelihood', 'Shannon').then(() => { window.__bg = true }) })
  await sleep(1400)
  await g.shot('badge_get', 'Badge-get scene (final art)')
  for (let i = 0; i < 20 && !(await g.page.evaluate(() => window.__bg)); i++) { await g.press('A'); await sleep(250) }
  const jingle = await g.page.evaluate(() => (window.__audioLog || []).filter((a) => a.k === 'sfx').map((a) => a.id))
  record('badge_case_art', t && t.cls === 'PlayerCard' && art.every((a) => a.endsWith('art')), `card ${t && t.cls}; ${art.join(', ')}; badge-get done ${await g.page.evaluate(() => window.__bg)}`)
  record('badge_get_jingle', jingle.includes('badge_get') && !jingle.includes('key_item_get'), `sfx ${jingle.join(',')}`)
  await g.close()
}

// ---------------------------------------------------------------- move tutor
T.tutor = async () => {
  const g = await setup('tutor', { party: [['claude_fable', 9], ['glm', 15]], money: 5000 }) // Lv9: three moves (its Lv10 move fills the fourth slot)
  const before = await party(g)
  await g.page.evaluate(() => { window.__tr = null; window.__llmmon.runScript('tutor.tutor_soma').then(() => { window.__tr = true }) })
  await ack(g, 4)
  await pickLabel(g, 'Backprop')
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  await sleep(200)
  await g.shot('tutor_party', 'Tutor: ABLE / LEARNED notes')
  await g.pick(0); await sleep(250)
  await pickLabel(g, 'YES')
  for (let i = 0; i < 12 && !(await g.page.evaluate(() => window.__tr)); i++) { await g.press('A'); await sleep(200) }
  const p1 = await party(g)
  const money1 = await g.page.evaluate(() => window.__llmmon.state.money)
  const free = p1[0].moves.includes('backprop') && money1 === 4200 && before[0].moves.length < 4
  // full moveset: forget flow (replace slot 0)
  await g.page.evaluate(() => { window.__tr = null; window.__llmmon.runScript('tutor.tutor_soma').then(() => { window.__tr = true }) })
  await ack(g, 4)
  await pickLabel(g, 'Fact Check')
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  await g.pick(1); await sleep(250)
  await pickLabel(g, 'YES')
  await ack(g, 3)
  await pickLabel(g, 'YES') // forget a move? YES
  let forgot = false
  for (let i = 0; i < 30 && !(await g.page.evaluate(() => window.__tr)); i++) {
    const t = await top(g)
    if (t && t.cls === 'ForgetMoveScreen') { await sleep(300); await g.shot('tutor_forget', 'Tutor: forget a move'); await g.pick(0); forgot = true; await sleep(300); continue }
    await g.press('A'); await sleep(200)
  }
  const p2 = await party(g)
  const money2 = await g.page.evaluate(() => window.__llmmon.state.money)
  const replaced = forgot && p2[1].moves[0] === 'fact_check' && p2[1].moves.length === 4 && money2 === 3600
  record('move_tutor', free && replaced, `free slot: ${before[0].moves.join(',')} → ${p1[0].moves.join(',')} ($${money1}); full: ${before[1].moves.join(',')} → ${p2[1].moves.join(',')} ($${money2}); errors ${g.errors.length}`)
  await g.close()
}

// ---------------------------------------------------------------- gym trainer battle presentation
T.gym_battle = async () => {
  const g = await setup('gym_battle', { party: [['claude_fable', 40]] })
  await audioLog(g)
  await g.page.evaluate(() => {
    const K = window.__llmmonBattleKit
    const req = K.core.trainerBattleRequest('gym1_leader', K.core.createRng(3))
    window.__res = null
    window.__llmmon.battle(req).then((r) => { window.__res = r })
  })
  const seen = { bg: null, portrait: null, music: new Set() }
  let shot = 0
  const t0 = Date.now()
  while (Date.now() - t0 < 90000) {
    if (await g.page.evaluate(() => window.__res)) break
    const s = await g.snap()
    if (s.music) seen.music.add(s.music)
    if (s.battle) {
      const bi = await g.page.evaluate(() => { const b = window.__llmmon.battleInfo && window.__llmmon.battleInfo(); return b && { bg: b.background, portrait: b.portrait, last: b.lastMonMusic } })
      if (bi) { seen.bg = bi.bg; seen.portrait = bi.portrait }
      if (s.battle.phase === 'command') {
        if (shot === 0 || (bi && bi.last && shot === 1)) { shot++; await g.shot(shot === 1 ? 'gym_command' : 'gym_last_mon', 'Gym leader battle') }
        await g.pick(0, 'Battle', true); await sleep(150)
        const mv = s.battle.me && s.battle.me.moves.reduce((a, m, i, arr) => (m.power > arr[a].power ? i : a), 0)
        await g.pick(mv || 0, 'Battle', true); await sleep(150)
        continue
      }
      if (s.battle.top && Array.isArray(s.battle.top.labels) && s.battle.top.labels.includes('NO')) { await g.press('B'); await sleep(120); continue }
    }
    if (s.evolution) { await g.press('A'); await sleep(100); continue }
    await g.press('A'); await sleep(90)
  }
  const log = await audioLog(g)
  const music = [...new Set(log.filter((a) => a.k === 'playMusic').map((a) => a.id))]
  const res = await g.page.evaluate(() => window.__res)
  record('gym_battle_presentation', seen.bg === 'battle/bg_gym' && music.includes('battle_leader') && music.includes('leader_last') && res && res.outcome === 'win',
    `bg ${seen.bg}; portrait ${seen.portrait}; music calls ${music.join('>')}; outcome ${res && res.outcome}`)
  // a League id with no track of its own resolves through the alias map
  const alias = await g.page.evaluate(() => {
    const K = window.__llmmonBattleKit
    return ['league_radford', 'champion_karpathy', 'proxy_finale', 'overfit_grunt_3', 'caltrain_4', 'gym1_a'].map((id) => { const r = K.core.trainerBattleRequest(id, K.core.createRng(1)); return `${id}: ${r.background}/${r.music}${r.lastMonMusic ? '+' + r.lastMonMusic : ''}` })
  })
  record('trainer_defaults', alias.length === 6, alias.join(' · '))
  await g.close()
}

// ---------------------------------------------------------------- Model Center PCs
T.pc = async () => {
  const out = []
  for (const map of ['center', 'menlo_center']) {
    const g = await setup('pc_' + map, { party: [['claude_fable', 12], ['gpt_5_4_mini', 8]], warp: [map, 11, 8] })
    await g.press('up'); await sleep(200)
    await g.press('A'); await sleep(900)
    const t = await top(g)
    if (t && t.cls === 'StorageScreen') await g.shot('storage', 'Model Storage from the Center PC')
    out.push(`${map}: ${t ? t.cls : 'nothing'}`)
    for (let i = 0; i < 3; i++) { await g.press('B'); await sleep(300) }
    await g.close()
  }
  record('center_pc', out.every((o) => o.endsWith('StorageScreen')), out.join('; '))
}

// ---------------------------------------------------------------- world: neighbours, timers, ambience, skills
T.world = async () => {
  const g = await setup('world', { map: 'overworld', party: [['claude_fable', 12]] })
  const ovr = await g.page.evaluate(() => window.__llmmon.info())
  // INTEG-S4: not awaited inside the page: the line's onEnter can open a dialogue that only key presses close (the
  // evaluate then never returned and the browser was torn down by the timeout); waitIdle drives it
  await g.page.evaluate(() => { void window.__llmmon.warp('caltrain_line', 15, 5) }); await sleep(800); await g.waitIdle()
  const cal = await g.page.evaluate(() => window.__llmmon.info())
  await g.shot('neighbour_seam', 'Caltrain north edge: neighbour stand-ins')
  // FIX-S2: vehicle sprites for spawnProp set pieces are in the boot manifest (real art, not placeholders)
  const veh = await g.page.evaluate(() => ['fx/train', 'fx/plane', 'fx/ferry'].map((k) => { const tx = window.__llmmon.game.textures; if (!tx.exists(k)) return `${k} missing`; const src = tx.get(k).getSourceImage(); return `${k} ${src.width}x${src.height}${src instanceof HTMLCanvasElement ? ' PLACEHOLDER' : ''}` }))
  record('vehicle_sprites', veh.every((v) => !/missing|PLACEHOLDER/.test(v)), veh.join(', '))
  record('neighbour_objects', (ovr.neighbourObjects || 0) + (cal.neighbourObjects || 0) > 0, `overworld neighbours ${JSON.stringify(ovr.neighbours)} objects ${ovr.neighbourObjects}; caltrain_line neighbours ${JSON.stringify(cal.neighbours)} objects ${cal.neighbourObjects}`)
  // a running puzzle timer survives a same-map warp
  await g.page.evaluate(() => { void window.__llmmon.warp('_kit', 'start') }); await sleep(800); await g.waitIdle()
  const tm = await g.page.evaluate(async () => {
    const ow = window.__llmmon.game.scene.getScene('Overworld')
    ow.puzzle.startTimer('t_test', { label: 'TIME', ranks: [5, 10] })
    await new Promise((r) => setTimeout(r, 600))
    const before = ow.puzzle.exportTimers().find((t) => t.id === 't_test')
    const p = window.__llmmon.info()
    await window.__llmmon.warp('_kit', p.x, p.y + 1)
    await new Promise((r) => setTimeout(r, 300))
    const after = ow.puzzle.exportTimers().find((t) => t.id === 't_test')
    return { before: before && Math.round(before.ms), after: after && Math.round(after.ms) }
  })
  record('timer_same_map_warp', tm.before > 0 && tm.after >= tm.before, JSON.stringify(tm))
  // ambience (weather loops + map/zone `ambience`) and skill sfx
  await audioLog(g)
  await g.page.evaluate(async () => {
    const ow = window.__llmmon.game.scene.getScene('Overworld')
    ow.weather.set('rain', 1)
    await new Promise((r) => setTimeout(r, 200))
    ow.weather.set('snow', 1)
    await new Promise((r) => setTimeout(r, 200))
    ow.weather.set('', 1)
    ow.map.props.ambience = 'station'
    ow.updateAtmosphere()
    window.__llmmon.setFlag('skill_backprop', true)
    window.__llmmon.setFlag('skill_dilate', true)
  })
  await g.page.evaluate(() => { const ow = window.__llmmon.game.scene.getScene('Overworld'); void ow.skills.cutIn('dilate'); void ow.skills.cutIn('backprop') })
  for (let i = 0; i < 6; i++) { await g.press('A'); await sleep(200) }
  const amb = await g.page.evaluate(() => window.__llmmon.info().ambience)
  const sfxIds = await g.page.evaluate(() => window.__llmmonAudio.sfxIds.filter((id) => /^(amb_|skill_)/.test(id)))
  const log = await audioLog(g)
  const loops = [...new Set(log.filter((a) => a.k === 'sfxLoop').map((a) => a.id))]
  const skills = [...new Set(log.filter((a) => a.k === 'sfx' && /^skill_/.test(a.id)).map((a) => a.id))]
  record('ambience_sfx', loops.includes('amb_rain') && loops.includes('amb_snow') && loops.includes('amb_station') && amb === 'amb_station' && skills.length >= 1, `loops ${loops.join(',')}; info.ambience ${amb}; skill sfx played ${skills.join(',')}; audio has ${sfxIds.join(',')}`)
  await g.close()
}

// ---------------------------------------------------------------- content API additions
T.api = async () => {
  const g = await setup('api', { party: [['claude_fable', 12], ['gpt_5_4_mini', 8]] })
  // chooseMon with a filter: mon 0 can't be picked (bump), mon 1 can
  await g.page.evaluate(() => { window.__cm = undefined; window.__llmmon.runScript(async (s) => { window.__cm = await s.chooseMon({ prompt: 'Pick the OpenAI one.', filter: (m) => m.speciesId === 'gpt_5_4_mini' }) }) })
  await waitTop(g, (t) => t.cls === 'PartyScreen')
  await sleep(200)
  await g.shot('choose_mon', 'chooseMon with a filter')
  await g.press('A'); await sleep(250)
  const still = (await top(g)).cls === 'PartyScreen'
  await g.press('down'); await sleep(150); await g.press('A'); await sleep(400)
  const cm = await g.page.evaluate(() => window.__cm)
  record('choose_mon', still && cm === 1, `filtered mon refused: ${still}; chose ${cm}`)
  // setTile / swapStamp: put a counter (solid) on a walkable cell, then clear it
  const tile = await g.page.evaluate(async () => {
    const ow = window.__llmmon.game.scene.getScene('Overworld')
    const p = window.__llmmon.info()
    const x = p.x + 1, y = p.y
    const before = ow.map.isSolid(x, y)
    let ok1 = false, ok2 = false, ok3 = false, mid = false, after = true
    await window.__llmmon.runScript(async (s) => {
      ok1 = await s.setTile('detail', x, y, 'interior:counter_heal_m')
      mid = ow.map.isSolid(x, y)
      ok2 = await s.setTile('detail', x, y, 0)
      after = ow.map.isSolid(x, y)
      ok3 = await s.swapStamp('plant', x, y + 2, { tileset: 'interior' })
    })
    return { before, ok1, mid, ok2, after, ok3, gid: ow.map.gidAt('detail', x, y + 3), over: ow.map.gidAt('over', x, y + 2) }
  })
  record('set_tile', tile.ok1 && tile.mid && tile.ok2 && !tile.after && tile.ok3 && tile.gid > 0 && tile.over > 0, JSON.stringify(tile))
  // letters with a pair-cost table + a trigger on the same cell: both fire
  // kit Letter Hall (C A T S / B O G A / D C A T at 22,18): pair-cost table, then a registered function
  await g.page.evaluate(() => { void window.__llmmon.warp('_kit', 'start') }); await sleep(800); await g.waitIdle()
  const lt = await g.page.evaluate(async () => {
    const ow = window.__llmmon.game.scene.getScene('Overworld')
    const P = ow.puzzle
    const e = P.ent('letters')
    e.p.pairCost = '{"CA":1,"^C":0,"*":5}'
    P.counterSet('surprise', 0)
    delete (P.S.words || {}).w
    P.onLand(22, 18, 'right') // C (first: ^C = 0)
    P.onLand(23, 18, 'right') // A after C: CA = 1
    P.onLand(24, 18, 'right') // T after A: * = 5
    const table = P.counterGet('surprise')
    await window.__llmmon.runScript(async (s) => s.setLetterCost('w', (prev, ch) => (ch === 'S' ? 10 : 0)))
    P.onLand(25, 18, 'right') // S: 10
    return { word: (P.S.words || {}).w, table, fn: P.counterGet('surprise') - table }
  })
  await sleep(600)
  for (let i = 0; i < 6; i++) { await g.press('A'); await sleep(150) }
  record('letter_pair_cost', lt.table === 6 && lt.fn === 10, JSON.stringify(lt))
  record('api_misc', g.errors.length === 0, `errors ${g.errors.slice(0, 2).join(' | ') || 'none'}`)
  await g.close()
}

// ---------------------------------------------------------------- menu layout screenshots
T.menus = async () => {
  const g = await setup('menus', { party: [['claude_fable', 12], ['gpt_5_4_mini', 8], ['mistral_medium', 6]], caught: ['claude_fable', 'gpt_5_4_mini', 'gemma_4'], flags: { badge_gradient: true, badge_likelihood: true } })
  await g.press('START'); await sleep(250)
  const tt = await top(g)
  const name = await g.page.evaluate(() => window.__llmmon.state.playerName)
  await g.pick(tt.labels.findIndex((l) => l === name.toUpperCase())); await sleep(500)
  await g.shot('trainer_card', 'Trainer card footer')
  await g.press('B'); await sleep(400)
  await waitIdleMenu(g)
  await openStart(g, 'PROMPTDEX')
  await sleep(400)
  await g.shot('dex', 'PromptDex info panel')
  await g.press('B'); await sleep(400)
  await waitIdleMenu(g)
  await g.page.evaluate(() => { void window.__llmmon.runScript('storage.open') })
  await sleep(900)
  for (let i = 0; i < 6; i++) { await g.press('right'); await sleep(120) }
  await sleep(200)
  await g.shot('storage_party', 'Storage: party column, hand on the first slot')
  const st = await g.page.evaluate(() => { const ui = window.__llmmon.game.scene.getScene('UI'); const w = ui.stack.list.find((x) => x.constructor.name === 'StorageScreen'); return w && { area: w.area, hand: { x: w.hand.x, y: w.hand.y, h: w.hand.height }, names: w.partyNames.map((n) => ({ t: n.text, f: n.font, w: n.width })) } })
  record('storage_layout', !!st && st.area === 'party' && st.hand.y >= 28 && st.names.slice(0, 3).every((n) => n.t && n.w > 0 && n.w <= 56), JSON.stringify(st)) // INTEG-S5: names fit their column (ui/text.ts fitName drops long ones to the small font on two lines)
  record('menus', true, 'screenshots: trainer_card, dex, storage_party')
  await g.close()
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const srv = await serve(DIST, PORT)
  browser = await chromium.launch()
  const names = ONLY ? ONLY.split(',') : Object.keys(T)
  for (const n of names) {
    const t0 = Date.now()
    console.log(`\n### ${n}`)
    try { await T[n]() } catch (e) { record(n, false, 'test crashed: ' + e.message.split('\n')[0]); console.error(e) }
    console.log(`   (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
  }
  fs.writeFileSync(path.join(OUT, `results${ONLY ? '_' + ONLY.replace(/,/g, '_') : ''}.json`), JSON.stringify(results, null, 1))
  await browser.close()
  srv.close()
  const failed = results.filter((r) => r.ok === false)
  console.log(`\n${results.length - failed.length}/${results.length} passed`)
  process.exit(failed.length ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
