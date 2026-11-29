#!/usr/bin/env node
// Stage-2 QA (QA-S2): sequence breaks, seams, softlock hunting, puzzle robustness, white-outs,
// old saves and music per area for the Gradient Gym, Caltrain Line, Menlo Park and the Bigram Gym.
// Debug hooks set up states only (flags, party, warps); every flow under test is played with key presses.
//
//   node tools/playtest/tests5.cjs [--no-build] [--dist DIR] [--port 5290] [--out DIR] [--only a,b] [--seed N]
'use strict'
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')
const { chromium } = require('playwright')
const { Game, serve, sleep } = require('./lib/game.cjs')

const args = process.argv.slice(2)
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const ROOT = path.resolve(__dirname, '../..')
const DIST = path.resolve(arg('--dist', path.join(__dirname, 'out/dist5')))
const PORT = Number(arg('--port', '5290'))
const OUT = path.resolve(arg('--out', path.join(__dirname, 'out/tests5')))
const SEED = Number(arg('--seed', '5'))
const ONLY = arg('--only', null)
const results = []
let browser

const BASE = { arrived: true, visited_2f: true, read_notebook: true, mom_lab_call: true, met_rival: true, rival_yilong: true, met_aide: true, starter: 'glm', rival_starter: 'claude_fable', rescue_done: true, got_dex: true, has_run: true, rival_beaten: true, healed_at_center: true, debug_no_encounters: true }
const S2A = { badge_gradient: true, nb_build_gradients: true, gym1_backprop_done: true, gym1_r1_solved: true, gym1_r1_open: true, gym1_r2_solved: true, gym1_r2_open: true, gym1_r3_solved: true, gym1_r3_open: true, cal_crossing_seen: true, cal_overfit_done: true }
for (let i = 1; i <= 8; i++) S2A[`trainer_caltrain_${i}_defeated`] = true
for (const t of ['gym1_a', 'gym1_b', 'gym1_c', 'overfit_grunt_1', 'overfit_grunt_2']) S2A[`trainer_${t}_defeated`] = true
const STRONG = [['glm', 45]]
const WEAK = [['gemma_4', 2]]

function rec(name, ok, detail) {
  results.push({ name, ok, detail })
  console.log(`${ok === true ? 'PASS' : ok === false ? 'FAIL' : 'INFO'} [${name}] ${detail}`)
}
const audioLog = (g) => g.page.evaluate(() => (window.__audioLog || []).splice(0))

async function setup(name, o = {}) {
  const dir = path.join(OUT, name)
  fs.mkdirSync(dir, { recursive: true })
  const q = new URLSearchParams({ map: o.map || 'overworld', new: '1' })
  if (o.spawn) q.set('spawn', o.spawn)
  if (o.x != null) { q.set('x', String(o.x)); q.set('y', String(o.y)) }
  const g = await Game.launch({ browser, port: PORT, outDir: dir, quick: true, seed: o.seed ?? SEED, query: q.toString(), dist: DIST })
  g.errs = []
  g.page.on('pageerror', (e) => g.errs.push('[pageerror] ' + String(e)))
  g.page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') g.errs.push(`[${m.type()}] ${m.text()}`) })
  await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s && s.info.scenes.includes('Overworld') && !s.info.busy }, null, { timeout: 25000 })
  await g.page.evaluate((o) => {
    const L = window.__llmmon
    for (const [k, v] of Object.entries(o.flags || {})) L.setFlag(k, v)
    if (o.party) {
      L.state.party.length = 0
      for (const [id, lv, mut] of o.party) { const m = L.giveMon(id, lv); if (mut) Object.assign(m, mut) }
    }
    for (const [k, v] of Object.entries(o.items || {})) L.giveItem(k, v)
    if (o.money != null) L.state.money = o.money
    if (o.heal) L.state.healPoint = o.heal
  }, { flags: { ...BASE, ...(o.flags || {}) }, party: o.party || STRONG, items: { patch: 3, notebook: 1, town_map: 1, ...(o.items || {}) }, money: o.money ?? 3000, heal: o.heal })
  if (o.warp) { await g.page.evaluate((w) => window.__llmmon.warp(...w), o.warp) }
  await sleep(400)
  await idle(g)
  await audioLog(g)
  return g
}

async function idle(g, h = {}, timeout = 120000) {
  for (let i = 0; ; i++) {
    try { return await g.waitIdle(h, timeout) } catch (e) {
      if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
      console.log('   (battle-menu hiccup, retrying)'); await sleep(500)
    }
  }
}
const snap = (g) => g.snap()
const ev = (g, fn, a) => g.page.evaluate(fn, a)
/** One tile per press (turn first if needed). */
async function step(g, dir, n = 1, h = {}) {
  for (let i = 0; i < n; i++) {
    await idle(g, h)
    const b = await g.info()
    for (let k = 0; k < 3; k++) {
      await g.press(dir, 130)
      await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 4000 }).catch(() => {})
      const a = await g.info()
      if (a.x !== b.x || a.y !== b.y || a.map !== b.map || a.busy) break
    }
    await idle(g, h)
  }
  return g.info()
}
/** Press random keys quickly for `ms`, then settle (A on dialogs / defaults for menus). */
async function mash(g, ms, keys = ['A', 'B', 'START', 'A', 'A', 'B', 'up', 'down', 'left', 'right']) {
  const t0 = Date.now()
  let i = 0
  while (Date.now() - t0 < ms) { await g.press(keys[(i * 7 + 3) % keys.length], 25); i++ }
  return i
}
/** After mashing / a cutscene: drive to idle; then prove control by turning/moving. */
async function settledAndFree(g, h = {}) {
  // close a start menu the mash may have opened
  for (let k = 0; k < 6; k++) {
    const s = await snap(g)
    if (s.ui && s.ui.menuOpen) { await g.press('B'); await sleep(200) } else break
  }
  await idle(g, h, 90000)
  for (let k = 0; k < 4; k++) {
    const s = await snap(g)
    if (s.ui && s.ui.menuOpen) { await g.press('B'); await sleep(200) }
  }
  const a = await g.info()
  const dir = a.facing === 'up' ? 'down' : 'up'
  await g.press(dir, 40); await sleep(250)
  const b = await g.info()
  return !b.busy && (b.facing !== a.facing || b.x !== a.x || b.y !== a.y)
}
async function openStart(g, label) {
  await g.press('START'); await sleep(300)
  const t = await waitTop(g, (t) => Array.isArray(t.labels) && t.labels.some((l) => l && l.startsWith(label)))
  await g.pick(t.labels.findIndex((l) => l && l.startsWith(label)), 'UI')
  await sleep(350)
}
async function waitTop(g, pred, timeout = 8000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    const s = await snap(g); const t = s.ui && s.ui.top
    if (t && pred(t)) return t
    await sleep(40)
  }
  throw new Error('waitTop timeout; top=' + JSON.stringify((await snap(g)).ui))
}
/** Save with the real start menu (SAVE → YES). */
async function menuSave(g) {
  await openStart(g, 'SAVE')
  await g.drive((s) => !s.info.busy && !(s.ui && s.ui.menuOpen), { choice: async () => 0 }, 30000)
  await idle(g)
  return ev(g, () => !!localStorage.getItem('llmmon_mythos_save_v1'))
}
/** Reload the page and CONTINUE from the title. */
async function continueGame(g, extra = '') {
  await g.goto(extra)
  await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s && s.title === 'press' }, null, { timeout: 25000 })
  await sleep(300)
  await g.press('A')
  const t = await waitTop(g, (t) => t.cls === 'ListMenu' && Array.isArray(t.labels))
  const i = t.labels.indexOf('CONTINUE')
  if (i < 0) throw new Error('no CONTINUE: ' + t.labels)
  await g.pick(i, 'UI')
  await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s && s.info.scenes.includes('Overworld') && s.info.map }, null, { timeout: 25000 })
  await sleep(800)
  await idle(g)
  return snap(g)
}
const mapState = (g, id) => ev(g, (id) => JSON.parse(JSON.stringify(window.__llmmon.state.mapState[id] || null)), id)
const graphOut = (g, gid) => ev(g, (id) => { const ow = window.__llmmon.game.scene.getScene('Overworld'); const gr = ow.puzzle && ow.puzzle.graph(id); return gr ? gr.value(gr.outputs()[0]) : null }, gid)
const pz = (g, name) => ev(g, (n) => { const ow = window.__llmmon.game.scene.getScene('Overworld'); return ow.puzzle ? ow.puzzle.resolve(n) : undefined }, name)
const counter = (g, id) => ev(g, (n) => { const ow = window.__llmmon.game.scene.getScene('Overworld'); return ow.puzzle ? ow.puzzle.counterGet(n) : undefined }, id)
const music = (g) => ev(g, () => window.__llmmonAudio && window.__llmmonAudio.currentMusic())
const lock = (g) => ev(g, () => { const ow = window.__llmmon.game.scene.getScene('Overworld'); return ow && ow.lockCount })
async function nudgeBar(g, dir, n) {
  await g.press('A')
  await waitTop(g, (t) => t.cls === 'Object', 5000)
  await sleep(300)
  for (let i = 0; i < n; i++) { await g.press(dir, 50); await sleep(140) }
  await g.press('A'); await sleep(400)
  await idle(g)
}
const errs = (g) => g.errs.filter((e) => !/GL Driver|GPU stall|Failed to load resource/.test(e))

const T = {}

// ============================================================ 1. station gate before the badge
T.station_gate = async () => {
  const g = await setup('station_gate', { map: 'overworld', spawn: 'station_lane' })
  for (const y of [30, 31, 32]) {
    await g.walkTo({ x: 35, y: y === 31 ? 31 : y }, {}).catch(() => {})
    await g.press('right', 1500)
    const i = await g.info()
    rec('station_gate_row' + y, i.map === 'overworld' && i.x <= 35, `pushing east on row ${y} pre-badge: map ${i.map} (${i.x},${i.y})`)
    await idle(g)
  }
  await g.walkTo({ x: 35, y: 31 })
  await g.face('right')
  const tx = await g.interact()
  rec('station_guard_line', tx.some((t) => /badge holders/.test(t)), tx[0] ? tx[0].slice(0, 60) : 'no text')
  // badge: guard swaps, lane opens
  await ev(g, () => window.__llmmon.setFlag('badge_gradient', true))
  await sleep(300)
  await g.walkTo((x, y) => x === 43 && y === 31, { run: true })
  await g.press('right', 600)
  await idle(g)
  const i = await g.info()
  rec('station_gate_open', i.map === 'caltrain_line', `after badge: ${i.map} (${i.x},${i.y}), music ${await music(g)}`)
  rec('station_gate_errors', errs(g).length === 0, errs(g).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 2. overworld <-> caltrain seam
T.seam_ow = async () => {
  const g = await setup('seam_ow', { map: 'overworld', x: 40, y: 31, flags: S2A })
  const log = []
  for (let k = 0; k < 6; k++) {
    const run = k % 2 === 1
    const y = [30, 31, 32][k % 3]
    await g.walkTo({ x: 41, y }, {})
    await g.holdUntil('right', { x: 3, y: y - 16 }, run).catch(() => {})
    await idle(g)
    let a = await g.info()
    const m1 = await music(g)
    await g.holdUntil('left', { x: 41, y }, run).catch(() => {})
    await idle(g)
    const b = await g.info()
    const m2 = await music(g)
    log.push(`${run ? 'run' : 'walk'} row${y}: E→${a.map}(${a.x},${a.y}) ${m1}; W→${b.map}(${b.x},${b.y}) ${m2}`)
    if (a.map !== 'caltrain_line' || a.y !== y - 16 || b.map !== 'overworld' || b.y !== y) rec('seam_ow_cross_' + k, false, log[log.length - 1])
  }
  rec('seam_ow_cross', true, log.join(' ; '))
  // diagonal: hold right + up/down together across the seam
  await g.walkTo({ x: 41, y: 31 })
  await g.page.keyboard.down('ArrowRight'); await g.page.keyboard.down('ArrowUp')
  await sleep(1600)
  await g.page.keyboard.up('ArrowUp'); await g.page.keyboard.up('ArrowRight')
  await idle(g)
  let d = await g.info()
  await g.page.keyboard.down('ArrowLeft'); await g.page.keyboard.down('ArrowDown')
  await sleep(1600)
  await g.page.keyboard.up('ArrowDown'); await g.page.keyboard.up('ArrowLeft')
  await idle(g)
  const d2 = await g.info()
  rec('seam_ow_diagonal', !d.busy && !d2.busy, `right+up → ${d.map}(${d.x},${d.y}); left+down → ${d2.map}(${d2.x},${d2.y})`)
  // menu opened on the last step before the seam
  await g.walkTo({ x: 42, y: 31 })
  await g.page.keyboard.down('ArrowRight'); await sleep(90); await g.press('START'); await g.page.keyboard.up('ArrowRight')
  await sleep(600)
  let s = await snap(g)
  await g.shot('menu_at_seam', 'menu opened mid-step onto the seam')
  rec('seam_ow_menu_midstep', true, `menuOpen=${s.ui.menuOpen} at ${s.info.map}(${s.info.x},${s.info.y})`)
  await settledAndFree(g)
  // save ON the seam tiles (both sides), reload, continue, walk across
  for (const [map, x, y, dir] of [['overworld', 43, 31, 'right'], ['caltrain_line', 0, 15, 'left']]) {
    const cur = await g.info()
    if (cur.map !== map) await g.holdUntil(dir === 'right' ? 'right' : 'left', { x, y }).catch(() => {})
    await g.walkTo({ x, y }).catch(() => {})
    await idle(g)
    const at = await g.info()
    const ok = await menuSave(g)
    s = await continueGame(g)
    await g.shot('continue_seam_' + map, `continue on the seam tile ${map}`)
    const after = s.info
    await g.press(dir, 700); await idle(g)
    const moved = await g.info()
    rec('seam_ow_save_' + map, ok && after.map === at.map && after.x === at.x && after.y === at.y && moved.map !== after.map,
      `saved at ${at.map}(${at.x},${at.y}); continue → ${after.map}(${after.x},${after.y}) music ${await music(g)}; then ${dir} → ${moved.map}(${moved.x},${moved.y})`)
  }
  rec('seam_ow_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 3. caltrain <-> menlo seam
T.seam_menlo = async () => {
  const g = await setup('seam_menlo', { map: 'caltrain_line', x: 15, y: 104, flags: S2A })
  const log = []
  for (let k = 0; k < 6; k++) {
    const run = k % 2 === 1
    const x = [14, 15, 16, 17][k % 4]
    await g.walkTo({ x, y: 108 }).catch(() => {})
    await g.holdUntil('down', { x, y: 3 }, run).catch(() => {})
    await idle(g)
    const a = await g.info()
    const m1 = await music(g)
    await g.holdUntil('up', { x, y: 108 }, run).catch(() => {})
    await idle(g)
    const b = await g.info()
    log.push(`${run ? 'run' : 'walk'} x${x}: S→${a.map}(${a.x},${a.y}) ${m1}; N→${b.map}(${b.x},${b.y}) ${await music(g)}`)
  }
  rec('seam_menlo_cross', true, log.join(' ; '))
  // push along the south row of the forest gap sideways
  await g.walkTo({ x: 14, y: 111 }).catch(() => {})
  await g.press('left', 800); await idle(g)
  let i = await g.info()
  await g.shot('gap_west_edge', 'west side of the forest gap at the seam')
  rec('seam_menlo_gap_edge', i.x >= 14, `pushed west at the seam row: ${i.map}(${i.x},${i.y})`)
  for (const [map, x, y, dir] of [['caltrain_line', 15, 111, 'down'], ['menlo_park', 16, 0, 'up']]) {
    const cur = await g.info()
    if (cur.map !== map) await g.holdUntil(dir === 'down' ? 'up' : 'down', { x, y }).catch(() => {})
    await g.walkTo({ x, y }).catch(() => {})
    await idle(g)
    const at = await g.info()
    await menuSave(g)
    const s = await continueGame(g)
    await g.shot('continue_' + map, 'continue on the Menlo seam')
    await g.press(dir, 700); await idle(g)
    const moved = await g.info()
    rec('seam_menlo_save_' + map, s.info.map === at.map && s.info.x === at.x && s.info.y === at.y && moved.map !== at.map,
      `saved ${at.map}(${at.x},${at.y}) → continue ${s.info.map}(${s.info.x},${s.info.y}) → ${dir} → ${moved.map}(${moved.x},${moved.y}), music ${await music(g)}`)
  }
  rec('seam_menlo_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 4. the level crossing
T.crossing = async () => {
  const flags = { ...S2A, cal_crossing_seen: false }
  // a) mash through the cutscene
  let g = await setup('crossing_mash', { map: 'caltrain_line', x: 15, y: 34, flags })
  await g.press('down', 40); await sleep(30)
  await g.page.keyboard.down('ArrowDown'); await sleep(700); await g.page.keyboard.up('ArrowDown')
  const n = await mash(g, 9000)
  const free = await settledAndFree(g)
  const al = await audioLog(g)
  const bell = al.filter((a) => /crossing_bell/.test(a.id || ''))
  let s = await snap(g)
  rec('crossing_mash', free && !!s.flags.cal_crossing_seen, `${n} presses; free=${free}; bell calls ${bell.map((b) => b.k).join(',')}; music ${s.music}; lock ${await lock(g)}`)
  // arms gone: walk across the tracks
  await g.walkTo({ x: 15, y: 44 }).catch((e) => rec('crossing_arms_gone', false, e.message))
  s = await snap(g)
  rec('crossing_arms_gone', s.info.y === 44, `walked to (${s.info.x},${s.info.y})`)
  rec('crossing_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
  // b) START pressed on the trigger step, running
  g = await setup('crossing_menu', { map: 'caltrain_line', x: 16, y: 33, flags })
  await g.page.keyboard.down('x'); await g.page.keyboard.down('ArrowDown')
  for (let k = 0; k < 40; k++) { const i = await g.info(); if (i.y >= 36) break; await sleep(15) }
  await g.press('START', 30)
  await g.page.keyboard.up('ArrowDown'); await g.page.keyboard.up('x')
  await sleep(500)
  await g.shot('crossing_start_pressed', 'START on the trigger step')
  const free2 = await settledAndFree(g)
  s = await snap(g)
  rec('crossing_start_on_trigger', free2 && !!s.flags.cal_crossing_seen, `free=${free2} at (${s.info.x},${s.info.y}) seen=${s.flags.cal_crossing_seen}`)
  await g.close()
  // c) bypass: go round the trigger tiles (x 14 / 17 on row 37)
  g = await setup('crossing_bypass', { map: 'caltrain_line', x: 14, y: 35, flags })
  const path = [['down', 1], ['down', 1], ['down', 1], ['right', 1], ['down', 1], ['down', 1], ['down', 1]]
  for (const [d, k] of path) await step(g, d, k)
  s = await snap(g)
  await g.shot('crossing_bypass', 'crossed without the cutscene?')
  rec('crossing_bypass', !!s.flags.cal_crossing_seen || s.info.y < 41, `via x=14: at (${s.info.x},${s.info.y}), cal_crossing_seen=${!!s.flags.cal_crossing_seen}`)
  await g.close()
  // d) save on the row above the trigger, continue, trigger
  g = await setup('crossing_reload', { map: 'caltrain_line', x: 15, y: 36, flags })
  await menuSave(g)
  await continueGame(g)
  await step(g, 'down')
  const free3 = await settledAndFree(g)
  s = await snap(g)
  rec('crossing_after_continue', free3 && !!s.flags.cal_crossing_seen, `after Continue: free=${free3} seen=${s.flags.cal_crossing_seen}`)
  await g.close()
}

// ============================================================ 5. Team Overfit (Caltrain)
T.overfit = async () => {
  const flags = { ...S2A, cal_overfit_done: false, trainer_overfit_grunt_1_defeated: false, trainer_overfit_grunt_2_defeated: false }
  // a) lose the first battle
  let g = await setup('overfit_lose', { map: 'caltrain_line', x: 15, y: 95, flags, party: WEAK, heal: { map: 'center', spawn: 'counter' } })
  await step(g, 'down', 3, { planBattle: () => 'lose' })
  let s = await idle(g, { planBattle: () => 'lose' })
  await g.shot('overfit_lost', 'woke after losing to Kai')
  rec('overfit_lose_wake', s.info.map === 'center', `woke at ${s.info.map}(${s.info.x},${s.info.y}); music ${s.music}; flags done=${!!s.flags.cal_overfit_done} g1=${!!s.flags.trainer_overfit_grunt_1_defeated}`)
  await g.close()
  // b) win both, approaching from the side (row 99, talk to the agent)
  g = await setup('overfit_side', { map: 'caltrain_line', x: 13, y: 97, flags })
  await g.walkTo({ x: 14, y: 99 }); await step(g, 'right')
  s = await snap(g)
  if (!s.battle && s.info.x === 15) { await g.face('down'); await g.interact() }
  s = await idle(g)
  const npcs = s.info.npcs.filter((n) => /overfit/.test(n.id)).map((n) => `${n.id}(${n.x},${n.y}${n.hidden ? ',hidden' : ''})`)
  await g.shot('overfit_side_after', 'after both Overfit battles from the side')
  rec('overfit_side', !!s.flags.cal_overfit_done && !!s.flags.nb_safety_speeding_up, `done=${!!s.flags.cal_overfit_done} page=${!!s.flags.nb_safety_speeding_up}; npcs ${npcs.join(' ')}; music ${s.music}`)
  const free = await settledAndFree(g)
  await g.walkTo({ x: 15, y: 104 }).catch(() => {})
  s = await snap(g)
  rec('overfit_path_clear', free && s.info.y === 104, `walked through the gap to (${s.info.x},${s.info.y})`)
  await g.close()
  // c) beat Kai, lose to Bree, come back
  g = await setup('overfit_half', { map: 'caltrain_line', x: 15, y: 95, flags: { ...flags, trainer_overfit_grunt_1_defeated: true }, party: WEAK, heal: { map: 'center', spawn: 'counter' } })
  await step(g, 'down', 3, { planBattle: () => 'lose' })
  s = await idle(g, { planBattle: () => 'lose' })
  rec('overfit_half_lose', s.info.map === 'center' && !s.flags.cal_overfit_done, `lost to Bree → ${s.info.map}; music ${s.music}`)
  await g.close()
  // d) mash through the encounter text
  g = await setup('overfit_mash', { map: 'caltrain_line', x: 16, y: 95, flags })
  await g.press('down', 600)
  const t0 = Date.now()
  while (Date.now() - t0 < 120000) {
    s = await snap(g)
    if (s.flags.cal_overfit_done && !s.info.busy) break
    if (s.battle) { await g.drive((q) => !q.battle, {}, 120000); continue }
    await mash(g, 800, ['A', 'B', 'A', 'START', 'A'])
  }
  const free4 = await settledAndFree(g)
  rec('overfit_mash', free4 && !!(await snap(g)).flags.cal_overfit_done, `free=${free4}`)
  rec('overfit_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 6. Gradient Gym puzzles
T.gym1_puzzles = async () => {
  // REWORK-GYM1: walk-back floors. No mashing (a lever needs a fresh gradient, one step per pass),
  // save/continue mid-pass, leave/return, reset pad, latch, and an old (stage-2 nudge) save.
  const flags = { badge_gradient: false }
  const L = (gid) => ev(g, (id) => { const ow = window.__llmmon.game.scene.getScene('Overworld'); const gr = ow.puzzle && ow.puzzle.graph(id); return gr ? gr.value(gr.lossNode()) : null }, gid)
  const rev = (gid) => ev(g, () => { const ow = window.__llmmon.game.scene.getScene('Overworld'); const r = ow.puzzle.S.revealed || {}; return Object.keys(r).filter((k) => r[k]) })
  const back1 = async () => { for (const [x, y] of [[10, 6], [6, 6], [3, 6]]) { await g.walkTo({ x, y }); await sleep(200) } }
  const g = await setup('gym1_puzzles', { map: 'gym1_r1', spawn: 'entrance', flags: { ...flags, trainer_gym1_a_defeated: true } })
  rec('gym1_r1_start', await L('r1') === 16, `LOSS=${await L('r1')} music ${await music(g)}`)
  // mash: hold the lever with no gradient fetched
  await g.walkTo({ x: 3, y: 6 })
  for (let i = 0; i < 4; i++) { await g.press('A'); await sleep(150); await g.press('down', 400); await idle(g) }
  rec('gym1_r1_no_mash', await L('r1') === 16 && !(await snap(g)).flags.gym1_r1_solved, `after mashing A/DOWN with no gradient: LOSS ${await L('r1')}`)
  // one backward pass = one step, however long DOWN is held
  await back1()
  await g.press('A'); await waitTop(g, (t) => t.cls === 'Object', 5000); await sleep(200)
  await g.press('down', 900); await sleep(300); await idle(g)
  await g.press('A'); await sleep(150); await g.press('down', 400); await idle(g)
  rec('gym1_r1_one_step', await L('r1') === 4, `one pass, held DOWN then mashed again: LOSS ${await L('r1')} (want 4: exactly one step)`)
  // save in the middle of the next backward pass, continue
  await g.walkTo({ x: 10, y: 6 }); await sleep(200); await g.walkTo({ x: 6, y: 6 }); await sleep(200)
  const before = await rev('r1')
  await menuSave(g)
  let s = await continueGame(g)
  rec('gym1_r1_save_mid_pass', (await L('r1')) === 4 && JSON.stringify(await rev('r1')) === JSON.stringify(before), `before save revealed ${before}; after Continue LOSS ${await L('r1')} revealed ${await rev('r1')} at ${s.info.map}(${s.info.x},${s.info.y})`)
  await g.takeWarp('gym1')
  await g.takeWarp('gym1_r1')
  rec('gym1_r1_leave_return', (await L('r1')) === 4, `after leaving and returning LOSS ${await L('r1')}`)
  await g.walkTo({ x: 12, y: 9 }).catch((e) => console.log('walk reset', e.message))
  await idle(g); await sleep(800)
  rec('gym1_r1_reset_mid', (await L('r1')) === 16 && !(await rev('r1')).length, `after the reset pad LOSS ${await L('r1')}`)
  // solve (two passes), then the reset pad: the gate stays latched
  for (let k = 0; k < 2; k++) { await back1(); await nudgeOne(g, 'down') }
  s = await snap(g)
  const gateOpen = await pz(g, 'r1_gate')
  await g.walkTo({ x: 12, y: 9 }).catch(() => {}); await idle(g)
  const gateAfterReset = await pz(g, 'r1_gate')
  rec('gym1_r1_latch', !!s.flags.gym1_r1_open && !!gateOpen && !!gateAfterReset, `solved=${!!s.flags.gym1_r1_solved} open=${!!s.flags.gym1_r1_open}; gate ${gateOpen} → after reset ${gateAfterReset}`)
  // room 3: careless steps spend the budget; the pad refills it
  await ev(g, () => { window.__llmmon.setFlag('trainer_gym1_b_defeated', true); window.__llmmon.setFlag('trainer_gym1_c_defeated', true) })
  await ev(g, () => window.__llmmon.warp('gym1_r3', 'entrance'))
  await idle(g)
  const B3 = [[12, 6], [9, 6], [7, 6], [6, 6], [5, 3], [2, 6], [5, 9], [2, 6]]
  for (let k = 0; k < 3; k++) { for (const [x, y] of B3) { await g.walkTo({ x, y }); await sleep(120) } await nudgeOne(g, 'up') }
  const steps = await counter(g, 'r3_steps')
  rec('gym1_r3_budget_out', steps === 0 && (await L('r3')) > 0 && !(await snap(g)).flags.gym1_r3_solved, `x stepped UP 3 times: steps left ${steps}, LOSS ${await L('r3')}, fails ${(await snap(g)).flags.gym1_fails_r3}`)
  await g.walkTo({ x: 1, y: 10 }); await idle(g); await sleep(800)
  rec('gym1_r3_reset_refill', (await counter(g, 'r3_steps')) === 3 && (await L('r3')) === 36, `after the pad: steps ${await counter(g, 'r3_steps')}, LOSS ${await L('r3')}`)
  rec('gym1_puzzle_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
  // an old stage-2 save made inside room 1 (graph g1, node x nudged to 1, half solved) loads sanely
  const g2 = await setup('gym1_old_save', { map: 'gym1_r1', spawn: 'entrance', flags: { ...flags, trainer_gym1_a_defeated: true } })
  await ev(g2, () => { const st = window.__llmmon.state; st.mapState.gym1_r1 = { gin: { x: 1 }, solved: { g1: false } } })
  await menuSave(g2)
  const s2 = await continueGame(g2)
  const l2 = await ev(g2, () => { const gr = window.__llmmon.game.scene.getScene('Overworld').puzzle.graph('r1'); return gr.value(gr.lossNode()) })
  rec('gym1_old_save', s2.info.map === 'gym1_r1' && l2 === 16, `old mapState ignored: ${s2.info.map} LOSS ${l2}`)
  await g2.close()
}
/** One step on the lever under the player (the bar closes itself). */
async function nudgeOne(g, dir) {
  await g.press('A')
  await waitTop(g, (t) => t.cls === 'Object', 5000)
  await sleep(200)
  await g.press(dir, 60); await sleep(300)
  await idle(g)
}

// ============================================================ 7. white-out to a gym trainer
T.gym1_trainer_loss = async () => {
  const g = await setup('gym1_trainer_loss', { map: 'gym1_r1', spawn: 'entrance', party: WEAK, flags: { badge_gradient: false }, heal: { map: 'center', spawn: 'counter' } })
  await g.walkTo({ x: 9, y: 6 }, { stopOnInterrupt: true }).catch(() => {})
  let s = await idle(g, { planBattle: () => 'lose' })
  await g.shot('woke', 'woke after losing to Linnea')
  rec('gym1_trainer_loss_wake', s.info.map === 'center', `woke at ${s.info.map}(${s.info.x},${s.info.y}) music ${s.music}; Linnea beaten=${!!s.flags.trainer_gym1_a_defeated}; money ${s.money}`)
  await g.close()
}

// ============================================================ 8. Rumelhart: lose, win with an evolution on the last turn, skip the yard, Backprop early
T.gym1_leader = async () => {
  const flags = { badge_gradient: false, nb_build_gradients: false, gym1_backprop_done: false, gym1_r1_open: true, gym1_r2_open: true, gym1_r3_open: true, gym1_r1_solved: true, gym1_r2_solved: true, gym1_r3_solved: true, trainer_gym1_a_defeated: true, trainer_gym1_b_defeated: true, trainer_gym1_c_defeated: true }
  let g = await setup('gym1_leader_lose', { map: 'gym1_hall', spawn: 'entrance', party: WEAK, flags, heal: { map: 'center', spawn: 'counter' } })
  // a Lv2 lead that only uses a status move: does Rumelhart's team ever KO it? (the request carries safety: true)
  const hp = []
  let turns = 0
  const H = { battleAction: async (q) => { turns++; if (q.battle.me) hp.push(q.battle.me.hp); const mv = q.battle.me.moves; const st = mv.findIndex((m) => !m.power && m.pp > 0); return { action: 'fight', move: st >= 0 ? st : 0 } } }
  await g.approach(7, 2); await g.press('A')
  await g.drive((q) => turns >= 10 || (!q.battle && !q.info.busy && turns > 0), H, 240000).catch((e) => console.log('drive', e.message.slice(0, 80)))
  let s = await snap(g)
  await g.shot('one_hp', 'Gemma pinned at 1 HP after many hits')
  rec('gym1_leader_unlosable', !(s.battle && s.battle.me && s.battle.me.hp === 1 && turns >= 8), `after ${turns} turns of Small Talk vs Rumelhart: lead HP trace ${hp.join('→')}; still in battle=${!!s.battle}`)
  await g.close()
  // win; the lead evolves on the last KO; full party; lead already holds an item
  const party = [['glm', 15, { exp: 0 }], ['gemma_4', 12], ['llama_scout', 12], ['mistral_small', 12], ['gpt_5_4_mini', 12], ['qwen', 12]]
  g = await setup('gym1_leader_win', { map: 'gym1_hall', spawn: 'entrance', party, flags })
  await ev(g, () => {
    const L = window.__llmmon
    const tmp = L.giveMon('glm', 16) // goes to the box (party full); steal its exp total
    const need = tmp.exp
    L.state.box.pop()
    const m = L.state.party[0]
    m.exp = need - 1
    m.heldItem = 'context_berry'
    L.state.party[1].heldItem = 'lab_pin'
  })
  const evo = []
  const h = {
    planBattle: () => 'win',
    choice: async (p, labels, sn) => { evo.push(`choice "${(p || '').slice(0, 40)}" [${labels}]`); if (/hold the Checkpoint/.test(p)) return 0; return 0 },
  }
  await g.talkTo('rumelhart', h).catch((e) => rec('gym1_leader_talk', 'INFO', e.message.slice(0, 120)))
  // mash while the battle text / badge scene plays (after the battle)
  s = await snap(g)
  let mashed = 0
  for (let k = 0; k < 200; k++) {
    s = await snap(g)
    if (s.info.map === 'gym1_yard' && !s.info.busy && !s.battle) break
    if (s.battle || s.evolution) { await g.drive((q) => !q.battle && !q.evolution, h, 180000); continue }
    mashed += await mash(g, 600, ['A', 'B', 'A', 'START', 'A', 'down'])
  }
  const free = await settledAndFree(g)
  s = await snap(g)
  await g.shot('yard', 'in the yard after the badge')
  const enc = g.encounters.map((e) => e.outcome).join(',')
  rec('gym1_leader_win', !!s.flags.badge_gradient && s.info.map === 'gym1_yard' && free, `battle ${enc}; badge=${!!s.flags.badge_gradient} page=${!!s.flags.nb_build_gradients}; at ${s.info.map}(${s.info.x},${s.info.y}); lead now ${s.party[0].id} Lv${s.party[0].lv}; mashed ${mashed}; yard flag ${s.flags.gym1_yard}; music ${s.music}`)
  // skip the yard lesson: walk out of the hedge gate
  await g.walkTo((x, y) => (x === 14 || x === 15) && y === 20, { stopOnInterrupt: false }).catch((e) => rec('gym1_yard_leave', false, e.message))
  await idle(g)
  s = await snap(g)
  rec('gym1_yard_skip', s.info.map === 'overworld', `left the yard without hopping: ${s.info.map}(${s.info.x},${s.info.y}) yard flag ${s.flags.gym1_yard} backprop_done ${!!s.flags.gym1_backprop_done}`)
  // Backprop before the lesson: SoMa pocket ledge (39,29; 38,29 is hedge since the orb sits at 38,28), from the lane below
  await g.walkTo({ x: 39, y: 30 }, { run: true }).catch(() => {})
  await g.face('up')
  await g.press('up', 200)
  await sleep(300)
  s = await snap(g)
  if (s.ui && s.ui.top && s.ui.top.cls === 'ListMenu') await g.pick(0, 'UI')
  s = await idle(g)
  rec('backprop_before_lesson', s.info.y === 28, `pressed up into the SoMa pocket ledge from (39,30): now (${s.info.x},${s.info.y})`)
  // back into the gym: Rumelhart hidden in the hall?
  await g.walkTo({ x: 38, y: 30 }).catch(() => {})
  await g.walkTo({ x: 12, y: 18 }, { run: true }).catch(() => {})
  await g.takeWarp('gym1').catch(() => {})
  await g.walkTo({ x: 7, y: 3 }).catch(() => {})
  s = await snap(g)
  // the hall via rooms
  for (const r of ['gym1_r1', 'gym1_r2', 'gym1_r3', 'gym1_hall']) { await g.takeWarp(r).catch(() => {}) }
  s = await snap(g)
  const rum = s.info.npcs.find((n) => n.id === 'rumelhart')
  rec('gym1_hall_after_skip', s.info.map === 'gym1_hall', `${s.info.map}: rumelhart ${rum ? (rum.hidden ? 'hidden' : 'visible') : 'absent'}`)
  // go to the yard by the back door and hop (full party; Checkpoint to a holder)
  await g.takeWarp('gym1_yard').catch(() => {})
  await g.walkTo((x, y) => x >= 8 && x <= 12 && y === 18).catch(() => {})
  await g.face('up')
  const ch = []
  await g.press('up', 200); await sleep(300)
  s = await snap(g)
  if (s.ui && s.ui.top && s.ui.top.cls === 'ListMenu') await g.pick(0, 'UI')
  await idle(g, { choice: async (p, l) => { ch.push(`${p} [${l}]`); return 0 } })
  s = await snap(g)
  const p0 = await ev(g, () => window.__llmmon.state.party.map((m) => m.heldItem || '-'))
  rec('gym1_yard_hop_late', !!s.flags.gym1_backprop_done && !s.flags.gym1_yard, `hop later: done=${!!s.flags.gym1_backprop_done}; choices ${ch.join(' | ')}; held ${p0.join(',')}; bag berry ${s.bag.context_berry || 0} checkpoint ${s.bag.checkpoint || 0}`)
  rec('gym1_leader_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 9. Bigram room 1 (the count)
async function cost(g) { return counter(g, 'surprise') }
const CELL = (p) => ({ x: 3 + 'aeln.'.indexOf(p[1]), y: 4 + '.aeln'.indexOf(p[0]) })
T.gym2_table = async () => {
  const g = await setup('gym2_table', { map: 'gym2_hall', spawn: 'entrance', warp: ['gym2_table', 'entrance'], flags: { gym2_count_intro: true, gym2_path_intro: true, gym2_dice_intro: true, gym2_judge_intro: true, ...S2A, trainer_gym2_a_defeated: true } })
  await idle(g)
  // count ANNA, then save mid-ELLA and continue: the counts are kept
  for (const p of ['.a', 'an', 'nn', 'na', 'a.', '.e', 'el']) { await g.walkTo(CELL(p)).catch(() => {}); await idle(g) }
  let s = await snap(g)
  rec('count_progress', Number(s.flags.gym2_count_names) === 1 && Number(s.flags.gym2_count_step) === 2, `names ${s.flags.gym2_count_names} step ${s.flags.gym2_count_step}`)
  await menuSave(g)
  s = await continueGame(g)
  rec('count_after_continue', Number(s.flags.gym2_count_names) === 1 && Number(s.flags.gym2_count_step) === 2, `after Continue at (${s.info.x},${s.info.y}): names ${s.flags.gym2_count_names} step ${s.flags.gym2_count_step}`)
  for (const p of ['ll', 'la', 'a.', '.l', 'le', 'en', 'na', 'a.']) { await g.walkTo(CELL(p)).catch(() => {}); await idle(g) }
  s = await snap(g)
  rec('count_done', !!s.flags.gym2_counted, `counted ${!!s.flags.gym2_counted}`)
  // predict wrong, then right
  await g.walkTo(CELL('e.')).catch(() => {}); await idle(g)
  const wrong = !(await snap(g)).flags.gym2_predicted
  await g.walkTo(CELL('el')).catch(() => {}); await idle(g)
  s = await snap(g)
  rec('predict', wrong && !!s.flags.gym2_predicted, `E then end: no; E then L: ${!!s.flags.gym2_predicted}`)
  // path: bust on the straight line, then save mid-word and continue: put back at the start
  await g.walkTo({ x: 9, y: 7 }); await g.face('right')
  await step(g, 'right'); await step(g, 'right'); await step(g, 'right')
  let i = await g.info()
  rec('path_bust_unseen', i.x === 8 && (await cost(g)) === 0, `E then A: at (${i.x},${i.y}) surprise ${await cost(g)}`)
  await g.walkTo({ x: 9, y: 7 }); await g.face('right')
  await step(g, 'right'); await step(g, 'right'); await step(g, 'up')
  const before = { w: await pz(g, 'word'), c: await cost(g) }
  await menuSave(g)
  s = await continueGame(g)
  rec('path_save_midword', s.info.x === 8 && s.info.y === 7 && (await cost(g)) === 0 && !s.flags.gym2_table, `before ${JSON.stringify(before)}; after Continue at (${s.info.x},${s.info.y}) surprise ${await cost(g)}`)
  await g.walkTo({ x: 9, y: 7 }); await g.face('right')
  for (const d of ['right', 'right', 'up', 'right', 'right', 'right', 'right', 'down', 'right']) await step(g, d)
  s = await snap(g)
  rec('table_solve', !!s.flags.gym2_table, `ELENANA: solved=${!!s.flags.gym2_table} at (${s.info.x},${s.info.y})`)
  rec('table_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 10. Bigram room 2 (dice + temperature)
T.gym2_dice = async () => {
  const g = await setup('gym2_dice', { map: 'gym2_hall', spawn: 'entrance', warp: ['gym2_dice', 'entrance'], flags: { gym2_count_intro: true, gym2_path_intro: true, gym2_dice_intro: true, gym2_judge_intro: true, ...S2A, gym2_table: true, trainer_gym2_a_defeated: true } })
  await idle(g)
  const dial = async (label) => { await g.readAt(5, 3, { choice: async (p, l) => (l.includes(label) ? l.indexOf(label) : 0) }); await idle(g) }
  const roll = async () => { await g.walkTo({ x: 3, y: 5 }); await g.face('up'); await g.interact({ choice: async () => 0 }); return idle(g, { choice: async () => 0 }) }
  await dial('COLD')
  await roll(); let s = await roll()
  rec('dice_cold_boring', String(s.flags.gym2_orders || '').includes('boring') && s.flags.gym2_last_roll === 'a', `cold twice: last ${s.flags.gym2_last_roll}, orders ${s.flags.gym2_orders}`)
  await dial('HOT')
  for (let k = 0; k < 6 && !String((s = await snap(g)).flags.gym2_orders || '').includes('wild'); k++) await roll()
  rec('dice_hot_wild', String(s.flags.gym2_orders || '').includes('wild'), `orders ${s.flags.gym2_orders}; wall ${s.flags.gym2_names}`)
  // mash through warm rides
  await dial('WARM')
  let rides = 0
  for (; rides < 10 && !(await snap(g)).flags.gym2_dice; rides++) {
    await g.walkTo({ x: 3, y: 5 }); await g.face('up')
    await g.press('A'); await sleep(200)
    await mash(g, 1500, ['A', 'A', 'B', 'A'])
    await idle(g, { choice: async () => 0 })
  }
  s = await snap(g)
  const free = await settledAndFree(g)
  rec('dice_solved', !!s.flags.gym2_dice && free, `${rides} warm rides: orders ${s.flags.gym2_orders}; wall ${s.flags.gym2_names}`)
  await g.takeWarp('gym2_table').catch(() => {})
  await g.takeWarp('gym2_dice').catch(() => {})
  s = await snap(g)
  rec('dice_reenter', !!s.flags.gym2_dice && s.flags.gym2_temp === 'warm', `after re-entry: solved ${!!s.flags.gym2_dice}, dial ${s.flags.gym2_temp}`)
  const tx = await g.readAt(7, 1).catch((e) => [e.message])
  rec('dice_wall', tx.length > 0, tx.join(' / ').slice(0, 160))
  rec('dice_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 11. Bigram room 3 (the Judge: smoothing vs data)
const KWAMENA = ['right', 'right', 'up', 'right', 'right', 'right', 'right', 'down', 'right']
const KNAMENA = ['right', 'right', 'right', 'up', 'right', 'right', 'right', 'down', 'right']
T.gym2_smooth = async () => {
  const g = await setup('gym2_smooth', { map: 'gym2_hall', spawn: 'entrance', warp: ['gym2_smooth', 'entrance'], flags: { gym2_count_intro: true, gym2_path_intro: true, gym2_dice_intro: true, gym2_judge_intro: true, ...S2A, gym2_table: true, gym2_dice: true, trainer_gym2_a_defeated: true, trainer_gym2_b_defeated: true } })
  await idle(g)
  const lever = async () => { await g.walkTo({ x: 2, y: 5 }); await step(g, 'left'); await idle(g); await step(g, 'right') }
  const walkWord = async (dirs) => { await g.walkTo({ x: 3, y: 5 }); await g.face('right'); for (const d of dirs) { await step(g, d); const s = await snap(g); if (s.info.x === 3 || s.flags.gym2_smooth) break } return snap(g) }
  // lever on/off x4 with mashing
  const states = []
  for (let k = 0; k < 4; k++) { await lever(); await mash(g, 300, ['A', 'B']); await idle(g); states.push(await pz(g, 'smoothing')) }
  rec('smooth_lever_repeat', states.join(',') === 'true,false,true,false', `smoothing after each step: ${states.join(',')}`)
  let s = await walkWord(['right', 'right'])
  rec('judge_k_dead_end', s.info.x === 3 && !s.flags.gym2_smooth, `book only: back at (${s.info.x},${s.info.y})`)
  await lever()
  s = await walkWord(KWAMENA)
  rec('judge_smooth_kwamena_busts', s.info.x === 3 && !s.flags.gym2_smooth, `smoothing, KWAMENA: back at (${s.info.x},${s.info.y})`)
  // save mid-word with smoothing on, continue: back to the start, smoothing off again
  await g.walkTo({ x: 3, y: 5 }); await g.face('right'); await step(g, 'right'); await step(g, 'right'); await step(g, 'right')
  await menuSave(g)
  s = await continueGame(g)
  rec('judge_save_midword', s.info.x === 3 && s.info.y === 5 && !(await pz(g, 'smoothing')), `after Continue at (${s.info.x},${s.info.y}), smoothing ${await pz(g, 'smoothing')}`)
  for (let k = 0; k < 4; k++) await step(g, 'right')
  s = await snap(g)
  rec('judge_no_skip', !s.flags.gym2_smooth, `walking on after Continue: solved=${!!s.flags.gym2_smooth} at (${s.info.x},${s.info.y})`)
  await g.walkTo({ x: 2, y: 9 }); await g.face('right')
  for (let k = 0; k < 8; k++) await step(g, 'right')
  s = await snap(g)
  rec('judge_data', Number(s.flags.gym2_data) === 255, `second scroll read: ${s.flags.gym2_data}`)
  s = await walkWord(KWAMENA)
  rec('judge_solve_data', !!s.flags.gym2_smooth, `KWAMENA with data: solved=${!!s.flags.gym2_smooth}`)
  await step(g, 'right')
  s = await idle(g)
  const ada = s.info.npcs.filter((n) => /ada/.test(n.id)).map((n) => `${n.id}(${n.x},${n.y}${n.hidden ? ',h' : ''})`)
  rec('smooth_ada', !!s.flags.trainer_gym2_c_defeated, `Ada beaten=${!!s.flags.trainer_gym2_c_defeated}; npcs ${ada.join(' ')}; player (${s.info.x},${s.info.y})`)
  const free = await settledAndFree(g)
  await g.walkTo((x, y) => y === 2 && x >= 14).catch(() => {})
  s = await snap(g)
  rec('smooth_to_stairs', free && s.info.y === 2, `reached (${s.info.x},${s.info.y})`)
  rec('smooth_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 11b. room 3: smoothing alone works only on its one route
T.smooth_reload_skip = async () => {
  const g = await setup('smooth_reload_skip', { map: 'gym2_hall', spawn: 'entrance', warp: ['gym2_smooth', 'entrance'], flags: { gym2_count_intro: true, gym2_path_intro: true, gym2_dice_intro: true, gym2_judge_intro: true, ...S2A, gym2_table: true, gym2_dice: true, trainer_gym2_a_defeated: true, trainer_gym2_b_defeated: true, trainer_gym2_c_defeated: true } })
  await idle(g)
  await g.walkTo({ x: 2, y: 5 }); await step(g, 'left'); await idle(g); await step(g, 'right')
  await g.walkTo({ x: 3, y: 5 }); await g.face('right')
  for (const d of KNAMENA) { await step(g, d); if ((await snap(g)).flags.gym2_smooth) break }
  const s = await snap(g)
  rec('smooth_only_knamena', !!s.flags.gym2_smooth, `smoothing only, KNAMENA (29 of 29): solved=${!!s.flags.gym2_smooth} at (${s.info.x},${s.info.y})`)
  await g.close()
}

// ============================================================ 12b. Admin Tally's step-aside path (frames)
T.admin_walk = async () => {
  const g = await setup('admin_walk', { map: 'campus_wing', spawn: 'entrance', flags: { ...S2A, campus_tour_done: true, campus_signed: true } })
  await g.walkTo({ x: 7, y: 4 })
  await g.face('up')
  let shot = false
  await g.interact({ onText: async (t) => { if (!shot && /Eval Report is yours/.test(t)) { shot = true; setTimeout(() => g.frames('admin_step', 10, 120).catch(() => {}), 2500) } } })
  await sleep(3000)
  const s = await snap(g)
  const ad = s.info.npcs.filter((n) => /admin/.test(n.id)).map((n) => `${n.id}(${n.x},${n.y}${n.hidden ? ',h' : ''})`)
  await g.shot('admin_after', 'Tally after stepping aside')
  rec('admin_walk', !!s.flags.trainer_overfit_admin_defeated, `after 'right 2, down' from (7,3): ${ad.join(' ')} (tiles (8,3),(9,3) are wall)`)
  await g.walkTo({ x: 7, y: 3 }).catch(() => {})
  const s2 = await snap(g)
  rec('admin_report', !!s2.flags.item_campus_eval_report || (s2.bag.eval_report || 0) > 0, `report flag ${!!s2.flags.item_campus_eval_report}, bag ${JSON.stringify(s2.bag)}`)
  await g.close()
}

// ============================================================ 12. Gambler Ed talked to from below; admin from the right
T.step_aside = async () => {
  let g = await setup('ed_below', { map: 'gym2_hall', spawn: 'entrance', warp: ['gym2_dice', 'entrance'], flags: { gym2_count_intro: true, gym2_path_intro: true, gym2_dice_intro: true, gym2_judge_intro: true, ...S2A, gym2_table: true, gym2_dice: true, trainer_gym2_a_defeated: true } })
  await g.walkTo({ x: 12, y: 10 }, { stopOnInterrupt: true }).catch(() => {})
  let s = await idle(g)
  if (!s.flags.trainer_gym2_b_defeated) { await g.face('up'); await g.interact(); s = await idle(g) }
  const eds = s.info.npcs.filter((n) => /ed/.test(n.id)).map((n) => `${n.id}(${n.x},${n.y}${n.hidden ? ',h' : ''})`)
  await g.shot('ed_after', 'Ed after the battle (talked from below)')
  const free = await settledAndFree(g)
  await g.walkTo({ x: 13, y: 9 }).catch(() => {})
  s = await snap(g)
  rec('ed_from_below', !!s.flags.trainer_gym2_b_defeated && free, `player was at (12,10); npcs after: ${eds.join(' ')}; then walked to (${s.info.x},${s.info.y})`)
  await g.close()
  g = await setup('admin_right', { map: 'campus_wing', spawn: 'entrance', flags: { ...S2A, campus_tour_done: true, campus_signed: true } })
  await g.walkTo({ x: 8, y: 3 }).catch((e) => rec('admin_right_walk', false, e.message))
  await g.face('left')
  await g.interact()
  s = await idle(g)
  const ad = s.info.npcs.filter((n) => /admin/.test(n.id)).map((n) => `${n.id}(${n.x},${n.y}${n.hidden ? ',h' : ''})`)
  await g.shot('admin_after', 'admin stepped aside through the player?')
  const free2 = await settledAndFree(g)
  s = await snap(g)
  rec('admin_from_right', !!s.flags.trainer_overfit_admin_defeated && free2, `player at (8,3) during 'right 2, down'; after: player (${s.info.x},${s.info.y}) npcs ${ad.join(' ')}`)
  // pick up the Eval Report
  const it = (await g.map('campus_wing')).objectsOfType('item')
  rec('admin_items', true, it.map((o) => `${o.props.item || o.name}@${o.tx},${o.ty}`).join(' '))
  await g.close()
}

// ============================================================ 13. Shannon: decline, lose, wake
T.shannon = async () => {
  const flags = { ...S2A, gym2_table: true, gym2_dice: true, gym2_smooth: true, trainer_gym2_a_defeated: true, trainer_gym2_b_defeated: true, trainer_gym2_c_defeated: true, menlo_nurse_talk: true }
  const g = await setup('shannon', { map: 'gym2_leader', spawn: 'entrance', party: WEAK, flags, heal: { map: 'menlo_center', spawn: 'counter' } })
  // intro trigger (row 5) with mashing
  await g.press('up', 300)
  await mash(g, 3000, ['A', 'B', 'A'])
  await settledAndFree(g)
  let tx = await g.talkTo('g2_shannon', { choice: async () => 1 }).catch((e) => [e.message])
  rec('shannon_decline', tx.some((t) => /No hurry/.test(t)), tx.slice(-1)[0] || '')
  await g.talkTo('g2_shannon', { choice: async () => 0, planBattle: () => 'lose' }).catch(() => {})
  let s = await idle(g, { planBattle: () => 'lose' })
  await g.shot('woke', 'woke after losing to Shannon')
  rec('shannon_lose_wake', s.info.map === 'menlo_center' && !!s.flags.gym2_shannon_lost, `woke at ${s.info.map}(${s.info.x},${s.info.y}) lost=${!!s.flags.gym2_shannon_lost}; music ${s.music}; rooms latched ${!!s.flags.gym2_table}/${!!s.flags.gym2_dice}/${!!s.flags.gym2_smooth}`)
  rec('shannon_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 14. Yilong's Menlo visit from every trigger tile
T.yilong_tiles = async () => {
  const flags = { ...S2A, badge_likelihood: true, sample_demo: true, visited_menlo_park: true }
  const tiles = []
  for (let y = 31; y <= 32; y++) for (let x = 29; x <= 33; x++) tiles.push([x, y])
  for (const [x, y] of tiles) {
    // approach from the side that is walkable: from above (y-1) for row 31, from below for row 32
    const from = y === 31 ? [x, 30] : [x, 33]
    let g
    try {
      g = await setup('yilong_' + x + '_' + y, { map: 'menlo_park', x: from[0], y: from[1], flags })
      const t0 = Date.now()
      await step(g, y === 31 ? 'down' : 'up')
      let i = await g.info()
      if (i.x !== x || i.y !== y) { await g.walkTo({ x, y }).catch(() => {}); }
      const s = await idle(g, {}, 60000)
      const free = await settledAndFree(g)
      const yl = s.info.npcs.find((n) => n.id === 'yilong')
      rec('yilong_' + x + '_' + y, !!s.flags.menlo_yilong && free && (!yl || yl.hidden), `seen=${!!s.flags.menlo_yilong} free=${free} yilong ${yl ? `(${yl.x},${yl.y})` : 'gone'} in ${((Date.now() - t0) / 1000).toFixed(1)}s; music ${s.music}${errs(g).length ? ' ERR ' + errs(g)[0] : ''}`)
    } catch (e) { rec('yilong_' + x + '_' + y, false, e.message.split('\n')[0].slice(0, 200)); if (g) await g.shot('error', 'error') }
    if (g) await g.close()
  }
}

// ============================================================ 15. Menlo Park's south road (Stage 3 opened it; the end card moved to SFO)
// The old gate trigger is gone: walking south from the badge goes straight on into El Camino Real, with no
// end card. An end-of-Stage-2 save (saw_end_card_menlo set, standing at the old gate) still loads and walks on.
T.south_gate = async () => {
  const flags = { ...S2A, badge_likelihood: true, menlo_yilong: true, sample_demo: true }
  let g = await setup('south_gate', { map: 'menlo_park', x: 24, y: 35, flags })
  await g.walkTo((x, y) => y === 45 && x >= 24 && x <= 25, { run: true }).catch(() => {})
  await g.press('down', 400)
  let s = await idle(g)
  rec('south_road_open', s.info.map === 'el_camino' && !s.flags.saw_end_card_menlo && !s.info.scenes.includes('EndCard'), `south road → ${s.info.map}(${s.info.x},${s.info.y}); end card flag ${!!s.flags.saw_end_card_menlo}`)
  await step(g, 'up')
  s = await snap(g)
  rec('south_road_back', s.info.map === 'menlo_park' && s.info.y === 45, `and back north → ${s.info.map}(${s.info.x},${s.info.y})`)
  await g.close()
  // an end-of-Stage-2 save at the old gate
  g = await setup('south_gate_old', { map: 'overworld', spawn: 'station_lane' })
  const old = { version: 3, playerName: 'Arjun', map: 'menlo_park', x: 24, y: 36, facing: 'down', party: [mon('glm_plus', 20, ['graph_reason', 'expert_mix'], { bond: 70 })], bag: { prompt_orb: 4, patch: 2, notebook: 1, town_map: 1 }, money: 5000, flags: { ...BASE, ...flags, debug_no_encounters: false, saw_end_card_menlo: true }, seen: ['glm'], caught: ['glm'], healPoint: { map: 'menlo_center', spawn: 'counter' }, playTimeMs: 5000000, box: [] }
  await ev(g, (d) => { localStorage.setItem('llmmon_mythos_save_v1', JSON.stringify(d)) }, old)
  s = await continueGame(g)
  const free = await settledAndFree(g)
  await g.walkTo((x, y) => y === 45 && x >= 24 && x <= 25, { run: true }).catch(() => {})
  await g.press('down', 400)
  s = await idle(g)
  await g.shot('after_old_gate', 'old end-of-Stage-2 save walks south')
  rec('south_gate_old_save', free && s.info.map === 'el_camino', `end-of-Stage-2 save at the old gate: free=${free}, walked south → ${s.info.map}(${s.info.x},${s.info.y}); errors ${errs(g).length}`)
  await g.close()
}

// ============================================================ 16. VC side quest in every order
T.vc_orders = async () => {
  const g = await setup('vc_orders', { map: 'menlo_park', spawn: 'north_gate', flags: { ...S2A } })
  const log = []
  const talk = async (id, ch = 0) => { const t = await g.talkTo(id, { choice: async () => ch, walk: { run: true } }).catch((e) => [e.message]); log.push(`${id}: ${(t[0] || '').slice(0, 40)} [vc=${(await snap(g)).flags.vc_term_sheet || 0}]`) }
  await talk('ml_founder')                       // before the quest
  await g.takeWarp('menlo_vc', { run: true })
  await talk('vc_partner', 1)                      // decline
  await talk('vc_partner', 0)                      // accept
  await talk('vc_partner', 0)                      // again while carrying
  await g.takeWarp('menlo_park')
  const m0 = (await snap(g)).money
  await talk('ml_founder')                       // sign
  await talk('ml_founder')                       // again
  await g.takeWarp('menlo_vc', { run: true })
  await talk('vc_partner')                       // pay
  await talk('vc_partner')                       // after
  const s = await snap(g)
  rec('vc_orders', s.flags.vc_term_sheet === 3 && s.money === m0 + 500 && (s.bag.low_latency_band || 0) === 1, log.join(' ; ') + ` ; money +${s.money - m0} band ${s.bag.low_latency_band || 0}`)
  await g.close()
}

// ============================================================ 17. Zuck teaches Long Trail to a Meta mon with 4 moves; party of 6
T.zuck = async () => {
  const party = [['llama_scout', 20], ['glm', 30], ['gemma_4', 10], ['mistral_small', 10], ['gpt_5_4_mini', 10], ['qwen', 10]]
  const g = await setup('zuck', { map: 'menlo_park', spawn: 'north_gate', party, flags: { ...S2A } })
  const mv = await ev(g, () => window.__llmmon.state.party[0].moves.map((m) => m.id))
  const ch = []
  await g.talkTo('cameo_zuck', { choice: async (p, l) => { ch.push(`${(p || '').replace(/\n/g, ' ').slice(0, 40)} [${l}]`); return /forget|Forget|Which move/i.test(p || '') ? 0 : 0 }, walk: { run: true } }).catch((e) => ch.push('ERR ' + e.message))
  const mv2 = await ev(g, () => window.__llmmon.state.party[0].moves.map((m) => m.id))
  const s = await snap(g)
  await g.shot('zuck_after', 'after Zuck')
  rec('zuck_learn_4moves', mv2.includes('long_trail') || !!s.flags.zuck_trail, `moves ${mv.join(',')} → ${mv2.join(',')}; zuck_trail=${!!s.flags.zuck_trail}; prompts ${ch.join(' | ')}`)
  await g.close()
}

// ============================================================ 18. field skills before/after
T.skills = async () => {
  // Sample with no badge in tall grass; Backprop with no badge at a ledge
  let g = await setup('skills_nobadge', { map: 'caltrain_line', x: 10, y: 24, flags: { ...S2A, badge_gradient: false, debug_no_encounters: true } })
  await g.walkTo({ x: 10, y: 23 }); await g.face('up')
  await g.press('up', 200); await sleep(300); await idle(g)
  let i = await g.info()
  rec('backprop_no_badge', i.y === 23, `no badge, pushing up into the terrace ledge: (${i.x},${i.y})`)
  await g.press('SELECT'); await sleep(500)
  const t = await snap(g)
  const txt = t.ui && t.ui.text
  await g.shot('select_nobadge', 'SELECT without badges')
  await settledAndFree(g)
  rec('select_no_badge', true, `SELECT with no skills: "${(txt || '').slice(0, 60)}"`)
  await g.close()
  // with both badges: Backprop on the caltrain terrace, Sample in Menlo grass twice, FIELD menu
  g = await setup('skills_badges', { map: 'caltrain_line', x: 10, y: 24, flags: { ...S2A, badge_likelihood: true, debug_no_encounters: false } })
  await g.walkTo({ x: 10, y: 23 }); await g.face('up')
  await g.press('up', 200); await sleep(300)
  let s = await snap(g)
  if (s.ui && s.ui.top && s.ui.top.cls === 'ListMenu') await g.pick(0, 'UI')
  s = await idle(g)
  rec('backprop_terrace', s.info.y === 21, `hop up the Caltrain terrace: (${s.info.x},${s.info.y}) bag great_orb before ${s.bag.great_orb || 0}`)
  // FIELD menu
  await openStart(g, 'FIELD').catch((e) => rec('field_menu', false, e.message))
  s = await snap(g)
  await g.shot('field_menu', 'FIELD menu')
  rec('field_menu', true, `top ${s.ui.top && s.ui.top.cls} labels ${s.ui.top && s.ui.top.labels}`)
  await settledAndFree(g)
  await g.close()
  g = await setup('sample_grass', { map: 'menlo_park', x: 37, y: 33, flags: { ...S2A, badge_likelihood: true, sample_demo: true, menlo_yilong: true, debug_no_encounters: true } })
  await step(g, 'down')
  const out = []
  for (let k = 0; k < 3; k++) {
    await g.press('SELECT'); await sleep(400)
    const tx = []
    await idle(g, { onText: async (t) => tx.push(t.slice(0, 50)), choice: async (p, l) => { tx.push(`?${(p || '').slice(0, 40)} [${l}]`); return k === 0 ? 1 : 0 } })
    out.push(tx.join(' / '))
  }
  rec('sample_repeat', true, out.map((o, k) => `#${k + 1}: ${o}`).join(' ;; '))
  await ev(g, () => window.__llmmon.setFlag('debug_no_encounters', false))
  let battle = null
  for (let k = 0; k < 40 && !battle; k++) { await step(g, k % 2 ? 'left' : 'right'); const q = await snap(g); if (g.encounters.length) battle = g.encounters[g.encounters.length - 1] }
  rec('sample_matches', true, `next wild after sampling: ${battle ? battle.foe && battle.foe.name : 'none in 40 steps'}`)
  rec('skills_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 19. town map in the new areas
T.townmap = async () => {
  for (const [map, x, y] of [['caltrain_line', 15, 60], ['menlo_park', 15, 10], ['gym2_hall', 7, 8]]) {
    const g = await setup('townmap_' + map, { map, x, y, flags: { ...S2A, visited_menlo_park: true, visited_caltrain: true } })
    await openStart(g, 'TOWN MAP').catch((e) => rec('townmap_' + map, false, e.message))
    await sleep(700)
    const s = await snap(g)
    await g.shot('townmap', 'town map in ' + map)
    for (const k of ['right', 'down', 'A', 'left']) { await g.press(k); await sleep(150) }
    const free = await settledAndFree(g)
    rec('townmap_' + map, free, `top ${s.ui.top && s.ui.top.cls}; free after B: ${free}`)
    await g.close()
  }
}

// ============================================================ 20. music per area (warp in, read currentMusic)
T.music = async () => {
  const g = await setup('music', { map: 'overworld', spawn: 'station_lane', flags: { ...S2A, campus_tour_done: true } })
  const want = {
    gym1: 'gym', gym1_r1: 'gym', gym1_hall: 'gym', gym1_yard: 'soma_node', menlo_park: 'menlo_park', menlo_center: 'center', menlo_mart: 'center', menlo_vc: 'menlo_park',
    menlo_house_a: 'home', campus_lobby: 'benchmark_corp', campus_wing: 'benchmark_corp', gym2_hall: 'gym', gym2_table: 'gym', gym2_leader: 'gym',
  }
  const rows = []
  for (const [m, w] of Object.entries(want)) {
    const r = await Promise.race([ev(g, (m) => window.__llmmon.warp(m, 'entrance').then(() => 'ok', (e) => 'rej ' + e), m), sleep(10000).then(() => 'WARP-TIMEOUT')])
    await sleep(1200)
    const r2 = await Promise.race([idle(g, {}, 30000).then(() => 'idle', (e) => 'idle-err ' + e.message.slice(0, 60)), sleep(35000).then(() => 'IDLE-TIMEOUT')])
    const got = await music(g)
    rows.push(`${m}:${got}${got === w ? '' : ' (want ' + w + ')'}${r !== 'ok' || r2 !== 'idle' ? ' [' + r + '/' + r2 + ']' : ''}`)
    console.log('   ', rows[rows.length - 1])
  }
  for (const [x, y, w] of [[15, 10, 'station'], [15, 30, 'caltrain_line'], [15, 66, 'caltrain_line'], [15, 90, 'caltrain_line']]) {
    await ev(g, ([x, y]) => window.__llmmon.warp('caltrain_line', x, y), [x, y]); await sleep(1200); await idle(g)
    const got = await music(g); rows.push(`caltrain(${x},${y}):${got}${got === w ? '' : ' (want ' + w + ')'}`)
  }
  for (const [x, y, w] of [[15, 10, 'menlo_park'], [33, 13, 'benchmark_corp'], [40, 36, 'menlo_park']]) {
    await ev(g, ([x, y]) => window.__llmmon.warp('menlo_park', x, y), [x, y]); await sleep(1200); await idle(g)
    const got = await music(g); rows.push(`menlo(${x},${y}):${got}${got === w ? '' : ' (want ' + w + ')'}`)
  }
  rec('music_per_area', !rows.some((r) => /want/.test(r)), rows.join(' '))
  rec('music_errors', errs(g).length === 0, errs(g).slice(0, 8).join(' | ') || 'none')
  await g.close()
}

// ============================================================ 21. old saves
function mon(id, lv, moves, extra = {}) { return { uid: id + '-' + lv, speciesId: id, level: lv, exp: lv * lv * lv, hp: 20, status: 'none', ivs: { hp: 8, atk: 8, def: 8, spa: 8, spd: 8, spe: 8 }, moves: moves.map((m) => ({ id: m, pp: 20 })), ...extra } }
const OLD = {
  // round-1 live slice: version 1, legacy move ids, no box/mapState, Dana-era flags; standing in SoMa
  round1: { version: 1, playerName: 'Arjun', map: 'overworld', x: 20, y: 24, facing: 'up', party: [mon('glm', 8, ['graph_paw', 'pattern_guard', 'logic_spark']), mon('gemma_4', 4, ['autocomplete', 'fork_strike'])], bag: { prompt_orb: 3, patch: 2 }, money: 1800, flags: { arrived: true, visited_2f: true, mom_lab_call: true, met_aide: true, starter: 'glm', rescue_done: true, got_dex: true, has_run: true, healed_at_center: true, saw_end_sign: true, heard_road_closed: true, saw_end_card: true, trainer_route_101_a_defeated: true, trainer_route_101_b_defeated: true }, seen: ['glm', 'gemma_4', 'hallucihound'], caught: ['glm', 'gemma_4'], healPoint: { map: 'center', spawn: 'counter' }, playTimeMs: 1300000 },
  // round-3 build: Dana as rival (beaten), v2, no notebook / town map, at the fountain
  dana: { version: 2, playerName: 'Zoe', map: 'overworld', x: 19, y: 28, facing: 'down', party: [mon('claude_fable', 9, ['artifact', 'extended_thinking']), mon('gpt_5_4_mini', 4, ['tailwind'])], bag: { prompt_orb: 2, patch: 1 }, money: 2400, flags: { arrived: true, mom_lab_call: true, met_aide: true, starter: 'claude_fable', rescue_done: true, got_dex: true, has_run: true, met_rival: true, rival_starter: 'gpt_5_5', rival_lost_once: true, rival_beaten: true, trainer_rival_dana_gpt_5_5_rematch_defeated: true, dana_line: 2, healed_at_center: true, met_rosa: true }, seen: ['claude_fable', 'gpt_5_5', 'gpt_5_4_mini'], caught: ['claude_fable', 'gpt_5_4_mini'], healPoint: { map: 'center', spawn: 'counter' }, playTimeMs: 1700000, box: [] },
  // stage-1 live build (pre-notebook items, v3 without mapState) in the Model Center
  prenotebook: { version: 3, playerName: 'Arjun', map: 'center', x: 6, y: 5, facing: 'up', party: [mon('gpt_5_5', 10, ['function_call', 'grounding'], { bond: 40 })], bag: { prompt_orb: 4, patch: 2, promptdex: 1 }, money: 2900, flags: { arrived: true, mom_lab_call: true, met_aide: true, starter: 'gpt_5_5', rescue_done: true, got_dex: true, has_run: true, met_rival: true, rival_yilong: true, rival_starter: 'glm', rival_beaten: true, healed_at_center: true }, seen: ['gpt_5_5', 'glm'], caught: ['gpt_5_5'], healPoint: { map: 'center', spawn: 'counter' }, playTimeMs: 2000000, box: [] },
  // stage-2a live build: ended at the Caltrain south gate end card (cal_end_card), standing at the gate
  s2a_end: { version: 3, playerName: 'Arjun', map: 'caltrain_line', x: 15, y: 105, facing: 'down', party: [mon('glm_plus', 18, ['graph_reason', 'expert_mix'], { bond: 70 })], bag: { prompt_orb: 4, patch: 2, notebook: 1, town_map: 1 }, money: 5000, flags: { ...BASE, ...S2A, debug_no_encounters: false, cal_end_card: true }, seen: ['glm'], caught: ['glm'], healPoint: { map: 'center', spawn: 'counter' }, playTimeMs: 4000000, box: [], mapState: { gym1_r1: {} } },
}
T.old_saves = async () => {
  for (const [name, save] of Object.entries(OLD)) {
    let g
    try {
      g = await setup('old_' + name, { map: 'overworld', spawn: 'station_lane' })
      await ev(g, (d) => { localStorage.setItem('llmmon_mythos_save_v1', JSON.stringify(d)) }, save)
      const s = await continueGame(g)
      await g.shot('loaded', 'old save ' + name)
      const st = await ev(g, () => ({ v: window.__llmmon.state.party.map((m) => `${m.speciesId}:${m.moves.map((x) => x.id).join('/')}:bond${m.bond}`), items: Object.keys(window.__llmmon.state.bag), pages: Object.keys(window.__llmmon.state.flags).filter((k) => /^nb_|visited_|trainer_rival_yilong/.test(k)) }))
      const free = await settledAndFree(g)
      let extra = ''
      if (name === 'dana') { const tx = await g.talkTo('yilong').catch((e) => [e.message]); extra = ' yilong: ' + (tx[0] || '').slice(0, 70) }
      if (name === 'prenotebook') {
        const tx = await g.talkTo('nurse').catch(() => g.talkTo('center_nurse').catch((e) => [e.message]))
        extra = ' nurse: ' + tx.join(' / ').slice(0, 90) + ` → notebook ${(await snap(g)).bag.notebook || 0}`
      }
      if (name === 's2a_end') { await g.walkTo({ x: 15, y: 110 }).catch(() => {}); await g.press('down', 700); await idle(g); extra = ' then south → ' + (await g.info()).map }
      if (name === 'round1') { await openStart(g, 'LLMMON').catch(() => {}); await sleep(500); await g.shot('round1_party', 'party of a round-1 save'); await settledAndFree(g) }
      rec('old_save_' + name, free && s.info.map === save.map, `loaded at ${s.info.map}(${s.info.x},${s.info.y}) music ${s.music}; party ${st.v.join(' ')}; bag ${st.items.join(',')}; flags+ ${st.pages.join(',')}${extra}; errors ${errs(g).length}`)
    } catch (e) { rec('old_save_' + name, false, e.message.split('\n')[0].slice(0, 200)) }
    if (g) await g.close()
  }
}

// ============================================================ 22. tour mash; menus during NPC walks
T.tour_mash = async () => {
  const g = await setup('tour_mash', { map: 'menlo_park', x: 32, y: 13, flags: { ...S2A } })
  await g.takeWarp('campus_lobby').catch((e) => console.log('warp', e.message))
  await idle(g)
  await g.walkTo({ x: 4, y: 11 }).catch((e) => console.log('walk', e.message))
  await g.face('up')
  await g.press('A'); await sleep(500)
  for (let k = 0; k < 10; k++) { const q = await snap(g); if (q.ui && q.ui.top && q.ui.top.cls === 'ListMenu') { await g.pick(0, 'UI'); break } await g.press('A'); await sleep(400) }
  // the tour runs inside the readAt drive; if not, mash
  let s = await snap(g)
  const t0 = Date.now()
  while (!s.flags.campus_tour_done && Date.now() - t0 < 150000) { await mash(g, 800, ['A', 'B', 'START', 'A', 'left']); s = await snap(g) }
  const free = await settledAndFree(g)
  s = await snap(g)
  await g.shot('tour_after', 'after the mashed tour')
  rec('tour_mash', !!s.flags.campus_tour_done && free, `tour done ${!!s.flags.campus_tour_done}; free ${free}; player (${s.info.x},${s.info.y}); music ${s.music}; berry ${s.bag.cache_berry || 0}; page ${!!s.flags.nb_safety_passing}`)
  rec('tour_errors', errs(g).length === 0, errs(g).slice(0, 5).join(' | ') || 'none')
  await g.close()
}
T.menu_npc = async () => {
  const out = []
  for (const [map, x, y, npc] of [['menlo_park', 12, 20, 'ml_jogger'], ['menlo_park', 15, 39, 'ml_juggler'], ['caltrain_line', 12, 70, 'cal_kid']]) {
    const g = await setup('menu_npc_' + npc, { map, x, y, flags: { ...S2A } })
    let opened = 0
    for (let k = 0; k < 12; k++) {
      const s = await snap(g)
      const n = s.info.npcs.find((q) => q.id === npc)
      await g.press('START'); await sleep(250 + (k % 3) * 120); opened++
      await g.press('B'); await sleep(200)
      if (n && k === 6) await g.talkTo(npc).catch(() => {})
    }
    const free = await settledAndFree(g)
    out.push(`${npc}: ${opened} opens, free=${free}`)
    if (!free) rec('menu_npc_' + npc, false, 'stuck')
    await g.close()
  }
  rec('menu_npc', true, out.join(' ; '))
}

// ============================================================ main
async function main() {
  if (!args.includes('--no-build') || !fs.existsSync(path.join(DIST, 'index.html'))) {
    execSync(`npx vite build --config tools/playtest/vite.playtest.config.mjs --outDir ${JSON.stringify(DIST)} --logLevel warn`, { cwd: ROOT, stdio: 'inherit' })
  }
  fs.mkdirSync(OUT, { recursive: true })
  const srv = await serve(DIST, PORT)
  browser = await chromium.launch()
  const names = ONLY ? ONLY.split(',') : Object.keys(T)
  for (const n of names) {
    const t0 = Date.now()
    console.log(`\n== ${n}`)
    try { await T[n]() } catch (e) { rec(n, false, 'crashed: ' + e.message.split('\n')[0].slice(0, 300)) }
    console.log(`   (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
    fs.writeFileSync(path.join(OUT, `results${ONLY ? '_' + ONLY.replace(/,/g, '_') : ''}.json`), JSON.stringify(results, null, 1))
  }
  await browser.close()
  srv.close()
  const f = results.filter((r) => r.ok === false)
  console.log(`\n${results.length} checks, ${f.length} failed`)
}
main().catch((e) => { console.error(e); process.exit(1) })
