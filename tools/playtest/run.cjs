#!/usr/bin/env node
// Full-slice autopilot: plays LLMMON Mythos from a fresh save to the end sign,
// saves, reloads and verifies Continue — with real key presses only.
// Read-only hooks used: __llmmon.info(), battleInfo(), starterInfo(), state (read).
//
//   node tools/playtest/run.cjs [--fast] [--seed N] [--starter glm|claude_fable|gpt_5_5]
//        [--dist DIR] [--port 5191] [--out DIR] [--until SEGMENT] [--no-build]
//
// Segments: here (title → leave_home), segments/world.cjs (Hayes Valley → soma_north, save_reload),
// segments/stage2a.cjs (CONTENT-S2A: grind_gym1 → gym1_* → soma_badge → caltrain_* → caltrain_end,
// called by world.cjs between soma_north and save_reload; the end card is now at the Caltrain Line's south gate).
'use strict'
const fs = require('fs')
const path = require('path')
const { Game, serve, sleep } = require('./lib/game.cjs')

const args = process.argv.slice(2)
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const GAME_FAST = args.includes('--fast')
const FAST = GAME_FAST || args.includes('--quick') // harness: skip reading pauses
const SEED = Number(arg('--seed', '7'))
const STARTER = arg('--starter', 'glm')
const ROOT = path.resolve(__dirname, '../..')
const DIST = require('./lib/snapshot.cjs').snapshot(args) // one shared snapshot (out/dist), rebuilt when stale; --dist DIR / --no-build
const PORT = Number(arg('--port', '5191'))
const OUT = path.resolve(arg('--out', path.join(__dirname, 'out', GAME_FAST ? 'run_fast' : FAST ? 'run_quick' : 'run')))
const UNTIL = arg('--until', null)
// S7C: --save-reload [REGEX]: save, reload and CONTINUE after every segment whose name matches (default: Stage 6's)
const SAVE_RELOAD = args.includes('--save-reload') ? new RegExp(args[args.indexOf('--save-reload') + 1] && !args[args.indexOf('--save-reload') + 1].startsWith('--') ? args[args.indexOf('--save-reload') + 1] : '^s6[abc]_') : null
const FROM = arg('--from', null) // 'stage3b': Mountain View by a DEBUG start; 'stage2b': skip the slice, a fresh tab straight into Menlo Park (debug warp); 'gym1': SoMa, straight to the Gradient Gym

function build() {} // the snapshot is resolved (and built if stale) with DIST above

/** onText hook: screenshot once when a dialogue line matches. */
function shootOn(g, pairs) {
  const done = new Set()
  return async (text) => {
    for (const [re, name] of pairs) {
      if (!done.has(name) && re.test(text)) { done.add(name); await g.shot(name, text.split(/\n|\f/)[0].slice(0, 38)) }
    }
  }
}
const pickLabel = (labels, re, dflt = 0) => { const i = labels.findIndex((l) => re.test(l)); return i >= 0 ? i : dflt }

async function main() {
  build()
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
  const srv = await serve(DIST, PORT)
  const g = await Game.launch({ port: PORT, outDir: OUT, fast: GAME_FAST, quick: FAST, seed: SEED, starter: STARTER, query: 'new=1', dist: DIST })
  // FIX-CHAIN: the sensible player from the first battle (Game.o.careful): the chart-reading battle policy,
  // Patches between fights, back to the heal point when the team is spent, a white-out walks back. --careless: off
  g.o.careful = !args.includes('--careless')
  const tStart = Date.now()
  // which files 404 (console errors only say "Failed to load resource")
  const notFound = new Set()
  g.page.on('response', (r) => { if (r.status() === 404) notFound.add(r.url().replace(/^https?:\/\/[^/]+\//, '')) })
  const checks = []
  const check = (ok, what, detail = '') => { checks.push({ ok, what, detail, seg: g.segment && g.segment.name }); console.log(`   ${ok ? 'PASS' : 'FAIL'} ${what} ${detail}`) }
  const musicIs = async (id, what) => { await sleep(FAST ? 100 : 600); const s = await g.snap(); check(s.music === id, `music ${id} ${what || ''}`, `(got ${s.music})`) }
  let stop = false
  const seg = async (name, fn) => {
    if (stop) return
    // From SoMa Node on (INTEG-S4; it was El Camino Real), the autopilot keeps the team level like the typical player
    // in progression.test.ts, whose STORY switches to the 'even' lead at SoMa: the weakest healthy LLMMON leads and
    // is switch-trained, so the party is a typical team and its levels can be held to the bands. It starts at the
    // Gradient Gym's door, just after SoMa's catch walk (the starter leads that walk, to weaken what it catches).
    // --carry: never
    if (name === 'gym1_lobby' && !args.includes('--carry')) g.o.evenLead = true
    g.begin(name)
    try { await fn() } catch (e) {
      g.note('P0', `segment ${name} crashed the autopilot: ${e.message.split('\n')[0]}`)
      await g.shot('error_' + name).catch(() => {})
      console.error(e)
      stop = true
    }
    // FIX-CHAIN: every white-out (a fight meant to be won, lost) is a failed "first try" check, once: the
    // segment's own retry logic may already have recorded it
    const wos = (g.whiteouts || []).filter((w) => w.seg === name && !w.counted)
    const noted = checks.filter((c) => c.seg === name && !c.ok && /first try|no white-out/.test(c.what)).length
    // INTEG-S4 (lead's rule): an Act 2+ leader-class fight is won 70-90% first try by design (BATTLE_API "Leader
    // balance"); a first-attempt loss there that the run then wins is a warning, not a failed check
    const LEADER_SEGS = ['s4a_rival', 'gym5_leader', 'gym6_leader', 'gym7_leader', 's5b_top', 'gym8_leader', 's6b_radford', 's6b_howard', 's6b_li', 's6b_russell', 's6b_champion', 's6c_bad', 's6c_true'] // CONTENT-S6C: the Proxy finale's phases (65-80% whole-fight first try; each lost phase is retried by finaleBattle.ts, no white-out)
    // (INTEG-S5: Admins Latency and Margin, 75-90% by design, are handled in segments/stage5c.cjs fight())
    wos.forEach((w, i) => {
      w.counted = true
      // INTEG-S5: the vault fight (Proxy, arena `uplink`) is losable by design and retried in place by its script
      if (/Proxy/.test(w.foe) && w.kind === 'scripted') g.note('WARN', `the vault fight lost on an attempt (retried by the script): ${w.foe}`)
      else if (LEADER_SEGS.includes(name)) g.note('WARN', `leader-class fight lost on an attempt (in spec, 70-90% first try): ${w.kind} ${w.foe} at ${w.map} ${w.x},${w.y}`)
      // INTEG-S6: Victory Road (the last dungeon) is tuned to 85-95% first try per fight and rival 5 is leader-class: over a
      // road of eighteen trainers a run loses one now and then by design (stage6a.cjs fight() notes which one)
      else if (/^s6a_/.test(name)) g.note('WARN', `Victory Road fight lost on an attempt (in spec, 85-95% first try): ${w.kind} ${w.foe} at ${w.map} ${w.x},${w.y}`)
      // CONTENT-S7A: the post-game's leader-class fights (70-90% first try) and legendaries (50-85%) are retried by stage7a.cjs
      else if (/^s7a_/.test(name)) g.note('WARN', `post-game fight lost on an attempt (leader-class 70-90% / legendary 50-85% first try by design): ${w.kind} ${w.foe} at ${w.map} ${w.x},${w.y}`)
      else if (i >= noted) check(false, `no white-out: ${w.kind} ${w.foe} beaten on the first try`, `${w.map} ${w.x},${w.y}`)
    })
    await g.end()
    if (UNTIL && name === UNTIL) stop = true
    // S7C: --save-reload [REGEX] (default: every Stage 6 segment): after the segment, save from the start menu, reload the
    // page, CONTINUE from the title like a player and check the game resumes in the same place with flags, party and bag
    // intact; the run then plays on from the reloaded save (so the next segment proves the place is a valid one)
    if (SAVE_RELOAD && !stop && SAVE_RELOAD.test(name)) await saveReload(name)
  }
  async function saveReload(tag) {
    g.begin(`savereload_${tag}`)
    try {
      await g.waitIdle({}, 30000).catch(() => {})
      const sv = await g.snap()
      if (sv.battle || !sv.info.scenes.includes('Overworld')) { g.note('INFO', `save/reload after ${tag}: skipped (not in the overworld)`); return }
      await require('./segments/menu.cjs').save(g, { check: () => {}, sleep, FAST })
      const before = await g.snap()
      const raw = await g.page.evaluate(() => localStorage.getItem('llmmon_mythos_save_v1'))
      await g.goto('')
      await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
      await sleep(300)
      await g.press('A')
      await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
      const t = await g.snap()
      check(t.ui.top.labels[0] === 'CONTINUE', `save/reload after ${tag}: the title offers CONTINUE`, JSON.stringify(t.ui.top.labels))
      await g.pick(0, 'UI')
      await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.info.scenes.includes('Overworld') }, null, { timeout: 30000 })
      // a map whose onEnter plays a scene (the throne's approach) is busy at once: that scene is the next segment's
      const scene = await g.page.waitForFunction(() => !window.__ptSnap().info.busy, null, { timeout: 8000 }).then(() => false, () => true)
      if (!scene) await g.waitIdle({}, 30000).catch(() => {})
      const after = await g.snap()
      if (scene) g.note('INFO', `save/reload after ${tag}: CONTINUE resumes into ${after.info.map}'s arrival scene`)
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
      const fl = Object.keys({ ...before.flags, ...after.flags }).filter((k) => k !== 'eval_light' && JSON.stringify(before.flags[k]) !== JSON.stringify(after.flags[k]))
      check(after.info.map === before.info.map && after.info.x === before.info.x && after.info.y === before.info.y, `save/reload after ${tag}: CONTINUE lands where the save was made`, `${before.info.map} ${before.info.x},${before.info.y} -> ${after.info.map} ${after.info.x},${after.info.y}`)
      check(!fl.length, `save/reload after ${tag}: flags intact`, fl.slice(0, 8).join(' '))
      check(same(before.party.map((m) => [m.id, m.lv, m.hp]), after.party.map((m) => [m.id, m.lv, m.hp])) && same(before.bag, after.bag) && before.money === after.money, `save/reload after ${tag}: party, bag and money intact`)
      const walk = g.map(after.info.map)
      check(!!walk && !walk.tileAt(after.info.x, after.info.y).solid, `save/reload after ${tag}: standing on a walkable cell`, `${after.info.map} ${after.info.x},${after.info.y}`)
      g.saveReloads = (g.saveReloads || 0) + 1
      g.note('INFO', `save/reload after ${tag}: ${after.info.map} ${after.info.x},${after.info.y} (${raw ? raw.length : 0} bytes)`)
    } catch (e) {
      check(false, `save/reload after ${tag}: no error`, e.message.split('\n')[0].slice(0, 120))
    } finally { await g.end() }
  }

  const ctx = { g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop, chain: true }

  // Resume the full chain from a checkpoint written by an earlier full run (iteration only: the
  // save is the real one from that run, loaded and CONTINUEd like a player would).
  if (arg('--resume', null)) {
    const cp = JSON.parse(fs.readFileSync(arg('--resume'), 'utf8'))
    const at = arg('--at', cp.at)
    await g.page.evaluate((sv) => localStorage.setItem('llmmon_mythos_save_v1', sv), cp.save)
    await g.goto('')
    await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
    await sleep(300)
    await g.press('A')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
    await g.pick(0, 'UI')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.info.scenes.includes('Overworld') && !s.info.busy }, null, { timeout: 15000 })
    g.note('P3', `resumed from ${arg('--resume')} at ${at} (a save from a real full run)`)
    if (!args.includes('--carry')) g.o.evenLead = true
    g.resumedAt = at
    await stage3(ctx, at)
    return finish()
  }

  // Stage 3b on its own (CONTENT-S3B): a DEBUG start in Mountain View (party at the typical arrival
  // levels) -> the EVAL EXPO -> town -> the Stream Tower -> Ioffe -> NORMALIZE -> the Bay crossing seam
  if (FROM === 'stage3b') {
    await require('./segments/stage3b.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 4b on its own (CONTENT-S4B): a DEBUG start at Waterloo's east road (Highway 401 is CONTENT-S4C) ->
  // the arrival, the town, the three frozen ponds, campus errands, the Wave Tower floor by floor, van den
  // Oord, DILATE in the steam tunnels.
  if (FROM === 'stage4b') {
    await require('./segments/stage4b.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 3c on its own (CONTENT-S3C): a DEBUG start at Menlo Park's south road -> El Camino Real ->
  // Route 237 + the culvert -> the Bay crossing -> SFO, the act-break boss, the Act 1 end card, Continue.
  // Gym 3 / Gym 4 badges and levels are granted by DEBUG where stages 3a / 3b did not run (noted P3).
  if (FROM === 'stage3c') {
    await require('./segments/stage3c.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop, debugStart: true })
    return finish()
  }

  // Stage 4a on its own (CONTENT-S4A): a DEBUG start at Pearson Arrivals (the Act 1 flags, the party at the
  // act-break levels, then `toronto.arrive`, the script S4C calls from the flight) -> the first evening ->
  // Yilong at the rink -> morning -> the city -> the rink drill -> the Backprop Dojo -> Hinton -> CHAIN RULE.
  if (FROM === 'stage4a') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage4a.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 4c on its own (CONTENT-S4C): a DEBUG start at --s4c-phase (flight|east|relay|west|meeting|lenet|act2;
  // default flight) -> the SFO -> Toronto flight, Highway 401 and the relay station, the pause meeting, LeNet,
  // the Act 2 end card and Continue (DEBUG hops over Toronto and Waterloo, which are stages 4a and 4b).
  if (FROM === 'stage4c') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage4c.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 5c on its own (CONTENT-S5C): a DEBUG start at the Cascade pass trailhead (gym8_badge and the earlier acts'
  // flags set; the party at the typical arrival) -> the pass -> Cascade Data Centre room by room -> the climax ->
  // AlexNet -> the Act 3 card and Continue. --s5c-phase pass|dock|aisles|power|network|ops|hall|vault|alexnet|act3
  if (FROM === 'stage5c') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage5c.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 6a on its own (CONTENT-S6A): a DEBUG start at Cascade's dock after the Act 3 card (act3_done; the party at the
  // typical end of Act 3) -> Tess's plane to the foot of The Summit -> the cable car, the town, the lodge -> Victory Road
  // room by room (all eight field skills) -> rival battle 5 at the League doors (s6a_vr_done).
  // --s6a-phase flight|town|gate|trail1|cave1|cave2|cave3|river|trail2|dark|clue|scree|summit, --s6a-only
  // INTEG-S6: and then on through the League (6b) and the finale (6c) to the credits and Continue, with nothing granted
  // after the DEBUG start: a continuous Stage 6 run. --s6a-only stops after Victory Road.
  if (FROM === 'stage6a') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage6a.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    if (!args.includes('--s6a-only') && !stop) await stage3(ctx, 'league')
    return finish()
  }

  // Stage 6b on its own (CONTENT-S6B): a DEBUG start in the League lobby (S6A's flags set, s6a_vr_done; the party at the
  // typical no-grind League arrival) -> the shop -> Radford (the dial) -> Howard (the cards) -> Li (the benchmark) ->
  // Russell (the assistant) -> out and back in (progress kept) -> Prof. Karpathy's final exam -> the Hall of Fame
  // (champion_beaten; the hand-off to S6C).
  if (FROM === 'stage6b') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage6b.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 6c on its own (CONTENT-S6C): a DEBUG start in the Leaderboard World (the League done, `champion_beaten`; ten of
  // twelve delegates spoken to) -> the Hall's hand-off -> the four boards -> the three bad endings and their recovery ->
  // the true ending, the epilogue, the credits, Continue (main_story_done).
  if (FROM === 'stage6c') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage6c.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 7a on its own (CONTENT-S7A): a DEBUG start after the credits (main_story_done; the post-game party) -> the PC's
  // checklist, the lab's starters, the Mark I, the Transformer, AlphaGo, a gym leader again, the institute (bench, debate
  // hall), the League again, Turing, AGI, the storyteller, the checklist again (segments/stage7a.cjs).
  if (FROM === 'stage7a') {
    if (!args.includes('--carry')) g.o.evenLead = false
    await require('./segments/stage7a.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 5b on its own (CONTENT-S5B): a DEBUG start on Seattle's ferry pier (the earlier acts' flags and the Attention
  // Badge set; the party at the typical no-grind levels leaving Seattle) -> the ferry deck by deck, rival battle 4 ->
  // the lake crossing (gust lanes, the one-way gangway, NORMALIZE, the slough current) -> Redmond -> the Token Works,
  // Sennrich -> MERGE at Bear Creek.
  if (FROM === 'stage5b') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage5b.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Stage 5a on its own (CONTENT-S5A): a DEBUG start in the Waterloo lobby after the Act 2 card -> the red-eye ->
  // Seattle, the Probe quest, the Attention Gym, Vaswani, ATTEND, the ferry pier
  // INTEG-S5: and then on through Act 3 in story order (the ferry and Redmond, 5b; the pass, the data centre and the Act 3
  // card, 5c) with nothing granted after the DEBUG start: a continuous Act 3 run. --s5a-only stops after Seattle.
  if (FROM === 'stage5a') {
    if (!args.includes('--carry')) g.o.evenLead = true
    await require('./segments/stage5a.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    if (!args.includes('--s5a-only') && !stop) await stage3(ctx, 'redmond')
    return finish()
  }

  // Stage 2b on its own (CONTENT-S2B): Menlo Park → tour → Bigram Gym → badge → end card
  if (FROM === 'stage2b') {
    await require('./segments/stage2b.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // Palo Alto + the Embedding Gym on their own (CONTENT-S3A): a DEBUG start at Palo Alto's north gate with
  // stages 1-2 done and the party at the typical arrival levels (progression.test.ts), then segments/stage3a.cjs.
  if (FROM === 'stage3a') {
    await g.goto('new=1&map=palo_alto&spawn=north_gate')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s && s.info.scenes.includes('Overworld') && !s.info.busy }, null, { timeout: 25000 })
    await g.page.evaluate((starter) => {
      const L = window.__llmmon
      const f = { arrived: true, visited_2f: true, read_notebook: true, mom_lab_call: true, met_rival: true, rival_yilong: true, met_aide: true, starter, rescue_done: true, got_dex: true, has_run: true,
        rival_beaten: true, healed_at_center: true, badge_gradient: true, gym1_backprop_done: true, cal_overfit_done: true, yard_cleared: true, trainer_overfit_admin_defeated: true,
        campus_signed: true, campus_tour_done: true, badge_likelihood: true, sample_demo: true, menlo_yilong: true, saw_end_card_menlo: true,
        visited_hayes_valley: true, visited_route_101: true, visited_soma_node: true, visited_menlo_park: true, nb_safety_fluent_wrong: true, nb_build_gradients: true, nb_build_bigrams: true }
      for (const [k, v] of Object.entries(f)) L.setFlag(k, v)
      L.state.party.length = 0
      L.giveMon(starter, 21); L.giveMon('llama_scout', 15); L.giveMon('markov_chain', 14)
      L.giveItem('prompt_orb', 5); L.giveItem('patch', 4); L.giveItem('big_patch', 2); L.giveItem('notebook', 1); L.giveItem('town_map', 1)
      L.state.money = 6000
      L.state.healPoint = { map: 'pa_center', spawn: 'counter' }
    }, STARTER || 'glm')
    g.note('P3', `stage3a run started by DEBUG setup at Palo Alto's north gate (${STARTER || 'glm'} Lv21)`)
    await require('./segments/stage3a.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // The Gradient Gym on its own (REWORK-GYM1): a DEBUG start in SoMa Node with the slice done and the
  // party at the typical arrival levels (progression.test.ts), then segments/stage2a.cjs as usual.
  if (FROM === 'gym1') {
    await g.goto('new=1&map=overworld&spawn=gym_door')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s && s.info.scenes.includes('Overworld') && !s.info.busy }, null, { timeout: 25000 })
    await g.page.evaluate((starter) => {
      const L = window.__llmmon
      const f = { arrived: true, visited_2f: true, read_notebook: true, mom_lab_call: true, met_rival: true, rival_yilong: true, met_aide: true, starter, rescue_done: true, got_dex: true, has_run: true, rival_beaten: true, healed_at_center: true, soma_arrived: true }
      for (const [k, v] of Object.entries(f)) L.setFlag(k, v)
      L.state.party.length = 0
      L.giveMon(starter, 10)
      L.giveItem('prompt_orb', 5); L.giveItem('patch', 3); L.giveItem('notebook', 1); L.giveItem('town_map', 1)
      L.state.money = 3000
      L.state.healPoint = { map: 'center', spawn: 'counter' }
    }, STARTER || 'glm')
    g.note('P3', `gym1 run started by DEBUG setup in SoMa (${STARTER || 'glm'} Lv10)`)
    await require('./segments/stage2a.cjs')({ g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep, getStop: () => stop })
    return finish()
  }

  // ======================================================== title
  await seg('title', async () => {
    await g.page.waitForFunction(() => window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
    await sleep(FAST ? 200 : 2500)
    await g.shot('title', 'Title: PRESS START')
    await musicIs('title')
    await g.press('A')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
    await sleep(300)
    await g.shot('title_menu', 'Title menu')
    const s = await g.snap()
    check(!s.ui.top.labels.includes('CONTINUE'), 'fresh save: no CONTINUE')
    await g.pick(pickLabel(s.ui.top.labels, /NEW GAME/), 'UI')
  })

  // ======================================================== intro
  await seg('intro', async () => {
    await g.page.waitForFunction(() => window.__ptSnap().info.scenes.includes('Intro'), null, { timeout: 10000 })
    await musicIs('intro')
    const onText = shootOn(g, [
      [/^Hello there/, 'intro_prof'], [/creatures called LLMMON/, 'intro_mon'], [/Very low perplexity/, 'intro_named'], [/about to begin/, 'intro_player'],
    ])
    // letter-grid name entry: START jumps to OK, A confirms the default name
    await g.drive((s) => !!(s.ui.top && s.ui.top.cls === 'NameEntryScreen'), { onText })
    await sleep(FAST ? 100 : 600)
    await g.shot('intro_name', 'Name entry')
    await g.press('START')
    await sleep(FAST ? 100 : 300)
    await g.press('A')
    await g.drive((s) => s.info.scenes.includes('Overworld') && s.ui.dlg === 'waiting', {
      onText,
      choice: async (prompt, labels) => pickLabel(labels, /^Maya$/),
    })
  })

  // ======================================================== arrival cutscene
  await seg('arrival', async () => {
    await g.shot('arrival', 'Arrival: Mom by the truck')
    await musicIs('hayes_valley', 'on arrival')
    await g.drive((s) => s.info.map === 'home_1f' && !s.info.busy && !s.info.moving, {
      onText: shootOn(g, [[/This is Hayes Valley/, 'arrival_mom'], [/Ta-da! Home/, 'home_1f_mom']]),
    })
    const s = await g.snap()
    check(!!s.flags.arrived, 'flag arrived')
    await g.shot('home_1f', 'Home 1F after arrival')
    await musicIs('home', 'in house')
  })

  // ======================================================== home
  await seg('home_1f', async () => {
    // the phone rings as you head into the house (trigger band on row 4)
    g.handlers = { onText: shootOn(g, [[/Brrring|lab on the phone/, 'mom_lab_call']]) }
    await g.walkTo({ x: 6, y: 4 }, { onInterrupt: async () => 'stop' })
    await g.waitIdle()
    g.handlers = {}
    {
      const s = await g.snap()
      check(!!s.flags.mom_lab_call, 'Mom lab call fired on the first steps')
    }
    await g.talkTo('mom')
    await g.shot('home_1f_room_hint', 'after talking to Mom')
    const m = g.map('home_1f')
    const seen = new Set()
    for (const o of m.objectsOfType('sign')) {
      if (seen.has(o.props.script)) continue
      seen.add(o.props.script)
      await g.readAt(o.tx, o.ty, { onText: o.props.script === 'home.tv' ? shootOn(g, [[/weather/, 'home_tv']]) : undefined })
    }
    await g.takeWarp('home_2f')
    await g.shot('home_2f', 'Home 2F')
  })
  await seg('home_2f', async () => {
    const pages = ['MOVING', 'TALKING', 'MENU', 'BATTLES', 'CLOSE']
    for (const p of pages) {
      await g.readAt(4, 2, {
        choice: async (prompt, labels) => { if (p === 'MOVING') await g.shot('notebook', 'Notebook pages'); return pickLabel(labels, new RegExp('^' + p)) },
        onText: shootOn(g, [[/HOW TO BE A TRAINER/, 'notebook_cover'], [/BATTLES: Wild/, 'notebook_battles']]),
      })
    }
    for (const [x, y] of [[3, 2], [1, 3], [5, 2], [1, 7], [7, 2]]) await g.readAt(x, y, { onText: shootOn(g, [[/47 browser tabs/, 'home_pc']]) })
    const s = await g.snap()
    check(!!s.flags.visited_2f, 'flag visited_2f')
    check(!!s.flags.found_box_patch && (s.bag?.patch ?? 1) > 0, 'found the Patch in the moving box')
    check(!!s.flags.read_notebook, 'flag read_notebook')
    await g.takeWarp('home_1f')
  })
  await seg('leave_home', async () => {
    // the 2F room is optional now; the lab call already happened in home_1f
    const s = await g.snap()
    if (!s.flags.mom_lab_call) { await g.talkTo('mom') }
    await g.takeWarp('overworld')
    await g.shot('hayes_outside', 'Hayes Valley, leaving home')
  })

  if (stop) return finish()
  await require('./segments/world.cjs')(ctx)
  if (!stop) await require('./segments/stage2b.cjs')(ctx)
  if (!stop) await stage3(ctx)
  return finish()

  /**
   * Stage 3 in story order (INTEG-S3): El Camino Real (3c) -> Palo Alto + Gym 3 (3a) -> Route 237 (3c) ->
   * Mountain View + Gym 4 (3b) -> the Bay crossing and SFO (3c). Nothing is granted: every badge, skill,
   * level and flag comes from the segments before. At each town seam the real save is written to
   * OUT/checkpoint_<at>.json so `--resume FILE --at <at>` can re-run the rest (iteration only).
   */
  async function stage3(c, at = 'el') {
    const P = require('./segments/stage3c.cjs').phases(c)
    const Q = require('./segments/stage4c.cjs').phases(c)
    const order = [
      ['el', () => P.elCamino()],
      ['pa', () => require('./segments/stage3a.cjs')(c)],
      ['r237', () => P.route237()],
      ['mv', () => require('./segments/stage3b.cjs')(c)],
      ['bay', () => P.bay()],
      ['sfo', () => P.sfo()],
      // Stage 4 (CONTENT-S4C wiring): the flight -> Toronto + Gym 5 (4a) -> Highway 401 and the relay station
      // (4c) -> Waterloo + Gym 6 (4b) -> the pause meeting, LeNet and the Act 2 card (4c)
      ['flight', () => Q.flight()],
      ['to', () => require('./segments/stage4a.cjs')(c)],
      ['h401', async () => { await Q.east(); await Q.service(); await Q.relay(); await Q.plough(); await Q.west() }],
      ['wl', () => require('./segments/stage4b.cjs')(c)],
      ['meeting', () => Q.meeting()],
      ['lenet', () => Q.lenet()],
      ['act2', () => Q.act2()],
      // Stage 5a (CONTENT-S5A): the red-eye, Seattle, the Probe, Gym 7
      ['seattle', () => require('./segments/stage5a.cjs').phases(c).all()],
      // Stage 5b (CONTENT-S5B): the ferry, the lake crossing, Redmond, Gym 8
      ['redmond', () => require('./segments/stage5b.cjs')(c)],
      // Stage 5c (CONTENT-S5C; INTEG-S5 wiring): Redmond's east road -> the Cascade pass -> Cascade Data Centre room by room
      // -> the vault (Proxy's escape) -> AlexNet -> the Act 3 card and Continue
      ['pass', async () => {
        const P5 = require('./segments/stage5c.cjs').phases(c)
        if ((await g.info()).map === 'redmond') await g.takeWarp('cascade_pass', { run: true })
        await g.waitIdle({}, 60000).catch(() => {})
        await P5.pass()
      }],
      ['cdc', async () => {
        const P5 = require('./segments/stage5c.cjs').phases(c)
        for (const k of ['dock', 'aisles', 'power', 'network', 'ops', 'hall', 'vault', 'alexnet']) if (!stop) await P5[k]()
      }],
      ['act3', () => require('./segments/stage5c.cjs').phases(c).act3()],
      // Stage 6a (CONTENT-S6A): the plane from Cascade's dock, the Summit, Victory Road, rival battle 5
      ['summit', async () => {
        const P6 = require('./segments/stage6a.cjs').phases(c)
        for (const k of require('./segments/stage6a.cjs').ORDER) if (!stop) await P6[k]()
      }],
      // Stage 6b (CONTENT-S6B; INTEG-S6 wiring): through the League doors on the plaza -> the four chambers -> the Champion ->
      // the Hall of Fame (champion_beaten), whose record machine runs S6C's s6c.leaderboard_open
      ['league', async () => {
        const s = await g.snap()
        if (s.info.map === 'vr_summit') await g.takeWarp((w) => w.props.toMap === 'league_lobby', { run: true }).catch((e) => g.note('P2', `the League door: ${e.message.slice(0, 80)}`))
        await g.waitIdle({}, 60000).catch(() => {})
        await require('./segments/stage6b.cjs')(c)
      }],
      // Stage 6c (CONTENT-S6C; INTEG-S6 wiring): the Leaderboard World, the bad endings and their recovery, the true ending,
      // the epilogue, the credits and Continue at home (main_story_done)
      ['finale', async () => {
        if (!args.includes('--carry')) g.o.careful = true
        const P6 = require('./segments/stage6c.cjs').phases(c)
        for (const k of ['open', 'fold', 'readings', 'heldout', 'sched', 'why', 'bad', 'truePath']) if (!stop) await P6[k]()
      }],
    ]
    for (let k = order.findIndex(([n]) => n === at); k < order.length && !stop; k++) {
      await checkpoint(order[k][0])
      await order[k][1]()
    }
  }
  async function checkpoint(at) {
    await require('./segments/menu.cjs').save(g, { check: () => {}, sleep, FAST }).catch((e) => g.note('P2', `checkpoint ${at}: save failed: ${e.message.slice(0, 80)}`))
    const save = await g.page.evaluate(() => localStorage.getItem('llmmon_mythos_save_v1')).catch(() => null)
    const s = await g.snap()
    fs.writeFileSync(path.join(OUT, `checkpoint_${at}.json`), JSON.stringify({ at, save, live: { map: s.info.map, x: s.info.x, y: s.info.y, party: s.party, flags: s.flags, bag: s.bag, money: s.money } }))
    g.note('INFO', `checkpoint ${at}: ${s.info.map} ${s.info.x},${s.info.y} party ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  }

  async function finish() {
    await g.end()
    const total = Date.now() - tStart
    const res = {
      fast: GAME_FAST, quick: FAST, seed: SEED, starter: STARTER, totalMs: total, completed: !stop,
      segments: g.segments.map((s) => ({ name: s.name, ms: s.ms, music: [...new Set(s.audio.filter((a) => a.k === 'playMusic').map((a) => a.id))], sfx: countBy(s.audio.filter((a) => a.k === 'sfx').map((a) => a.id)) })),
      checks, notes: g.notes, encounters: g.encounters.map((e) => ({ ...e, last: undefined })), errors: g.errors.filter((e) => !/GL Driver Message|GPU stall/.test(e.s)),
      notFound: [...notFound].sort(),
      beats: g.beats.map((b) => ({ ...b, file: path.relative(OUT, b.file), file4: path.relative(OUT, b.file4) })), strips: g.strips || [], texts: g.texts || [],
    }
    fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(res, null, 1))
    const other404 = res.notFound.filter((u) => !/sprites\/mons\//.test(u))
    console.log(`\nTOTAL ${(total / 60000).toFixed(1)} min, completed=${!stop}, checks failed=${checks.filter((c) => !c.ok).length}, errors=${res.errors.length} (404s: ${res.notFound.length} files, ${other404.length} not creature sprites${other404.length ? ': ' + other404.join(' ') : ''})`)
    await g.close()
    srv.close()
  }
}
function countBy(a) { const o = {}; for (const x of a) o[x] = (o[x] || 0) + 1; return o }

main().catch((e) => { console.error(e); process.exit(1) })
