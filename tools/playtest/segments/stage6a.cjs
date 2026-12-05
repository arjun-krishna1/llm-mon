// Stage 6a (CONTENT-S6A): the road to the League, through real key presses.
//
//   s6a_flight    Tess at Cascade's dock (after the Act 3 card): fly to San Francisco; the foot of the hill (Tess,
//                 Norm, Yilong; Roy's plan in short); the barrier, the surveyor; the cable car up
//   s6a_town      the Summit: the guide, the challenger board, the scopes; the lodge (the innkeeper's rest, Roy's ask,
//                 the twelve delegates, Tess, Norm); the observatory (Polaris); the mart
//   s6a_gate      the gate cave: eight badges checked; a plaque; out into the daylight
//   s6a_trail1    the lower switchbacks: Ines, Teo (BACKPROP up ledge 1), Dax (ledge 2), the cave
//   s6a_cave1     THE GRADIENT GALLERY: Corwin; a wrong step first (a: one path's share; out of steps), the reset
//                 pad; the full backward pass, c stepped down: LOSS 0; BACKPROP up the ledge to the ladder
//   s6a_cave2     THE ECHO FORKS: SAMPLE at each fork; COOL at fork 1; a wrong dial at fork 2 (COOL: THE THE THE,
//                 back to the start); fork 1 again, 1.0 at fork 2, HOT at fork 3; Lin, Mae
//   s6a_cave3     THE SORTING HALL: Rhea, Sabine; eight EMBED slides and pushes: both plates sorted, the gate
//   s6a_river     THE UNDERGROUND RIVER: Kit, Arvid; stations 1 and 3 (a third refused: power for two); NORMALIZE;
//                 raft up the west channel, across the north-west pool, ashore at the landing
//   s6a_trail2    THE LINKS: Juno, Bram, Suki; the Halfway Hut (rest); CHAIN RULE: a wrong chain first (A alone,
//                 x2: it slips back), then A, B, C (-6): it holds
//   s6a_dark      THE BLIND GALLERY: DILATE; one fall to the lower gallery and the ladder back; Emil, Greta; a hidden
//                 thing in the light
//   s6a_clue      THE QUERY DOOR: Kai; SIRIUS's token first (the door doesn't move), swapped for POLARIS's: open
//   s6a_scree     THE BLACK LAKE: Tam, Ossian; three joins (pa, pc, pe) across to the north shore
//   s6a_summit    the League plaza: rival battle 5 (Yilong at his best), his promise, `s6a_vr_done`; the attendant
'use strict'

const DEBUG_FLAGS = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
  'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'badge_wave', 'badge_attention', 'badge_merge', 'gym7_badge', 'gym8_badge',
  'eval_lamp', 'act1_complete', 'act2_complete', 'pause_meeting_done', 'pm_reception_done', 'sfo_press_done', 'nb_safety_fluent_wrong', 'nb_safety_fast_uneven', 'nb_safety_speeding_up',
  'nb_safety_passing', 'nb_safety_exam', 'nb_safety_watched', 'nb_safety_staying_on', 'nb_safety_seeing_inside', 'nb_safety_number', 'nb_safety_racing',
  'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm', 'nb_build_by_hand', 'nb_build_wavenet', 'visited_seattle', 'visited_redmond',
  's5c_pass_open', 's5c_washout_crossed', 's5c_spillway_crossed', 's5c_lodge_tess', 's5c_dc_seen', 's5c_dock_open', 's5c_aisles_ok', 's5c_tess_power', 's5c_net_ok', 's5c_norm_here',
  's5c_hall_norm', 's5c_job_stopped', 's5c_rv_sched', 's5c_vault_norm', 's5c_climax_done', 'act3_done']
const EVOLVED = { glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' }
const LV = 56
const FORK_Y = { 1: 14, 2: 9, 3: 4 }
const TEMP = { 1: 0, 2: 1, 3: 2 } // COOL, EVEN, HOT (the right dial at each fork; victoryRoad.ts VR_FORKS)

function phases(ctx) {
  // INTEG-S6: on Victory Road the walker may hop UP ledges with BACKPROP (a white-out's walk back to a fight above them:
  // the gate plaque's lesson; without it the trip back from the lodge found no path past trail 1's first ledge)
  ctx.g.o.backprop = true
  const { g, seg, check, FAST, sleep } = ctx
  const flags = async () => (await g.snap()).flags
  const yes = async (p, labels) => { const i = labels.findIndex((l) => /^YES/.test(l)); return i < 0 ? 0 : i }
  const musicAny = async (ids, what) => { await sleep(FAST ? 100 : 600); const s = await g.snap(); check(ids.includes(s.music), `music ${ids[0]} ${what}`, `(got ${s.music})`) }
  const texts = () => (g.texts || []).map((x) => x.t).join(' | ')
  const textsSince = (n) => (g.texts || []).slice(n).map((x) => x.t).join(' | ')

  // the pathfinder knows tiles, not kit objects: keep walks off the reset pads, the fork plates and the merge boulders
  if (!g.walkToS6a) {
    g.walkToS6a = g.walkTo.bind(g)
    g.walkTo = async (goal, opts = {}) => {
      const s = await g.snap()
      const avoid = new Set(opts.avoid || [])
      const m = s.info.map
      if (m === 'vr_cave_1') avoid.add('2,17')
      if (m === 'vr_cave_3') avoid.add('20,14')
      if (m === 'vr_scree') avoid.add('20,16')
      if (m === 'vr_cave_2') for (const [k, y] of Object.entries(FORK_Y)) if (!s.flags[`s6a_vc2_fork_${k}`]) avoid.add(`11,${y}`)
      return g.walkToS6a(goal, { ...opts, avoid, puzzle: true })
    }
  }
  async function idle(h = g.handlers, timeout = 600000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        await sleep(500)
      }
    }
  }
  async function go(x, y, opts = {}) {
    const ok = typeof x === 'function' ? x : (a, b) => a === x && b === y
    const start = (await g.info()).map
    for (let i = 0; i < 14; i++) {
      if ((await g.info()).map !== start) return g.snap()
      const r = await g.walkTo(ok, { stopOnInterrupt: true, ...opts }).catch((e) => { g.note('P3', `walk: ${e.message.slice(0, 60)}`); return null })
      await idle()
      const s = await g.snap()
      if (r && r.mapChanged) return s
      if (ok(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }
  async function talk(id, h = {}) {
    await g.talkTo(id, { choice: yes, ...h, walk: { run: true } }).catch((e) => g.note('P2', `talk ${id}: ${e.message.slice(0, 80)}`))
    await idle()
  }
  async function read(x, y, choice = yes) {
    await g.readAt(x, y, { choice }).catch((e) => g.note('P2', `read ${x},${y}: ${e.message.slice(0, 80)}`))
    await idle()
  }
  /** Stand on (x, y), face `dir`, then A (choice handler answers) or SELECT (the field skill that applies). */
  async function useAt(x, y, dir, key = 'A', choice = yes) {
    await go(x, y)
    await g.face(dir)
    g.handlers = { choice }
    await g.press(key)
    await sleep(FAST ? 150 : 500)
    await idle()
    g.handlers = {}
    await sleep(FAST ? 100 : 400)
    await idle()
  }
  /** Hold a direction until the player stands on (x, y) (a ledge hop up with BACKPROP, a raft step, a push). */
  async function hold(dir, x, y) {
    const r = await g.holdUntil(dir, { x, y })
    await idle()
    return r
  }
  /** S7C: a team with someone fainted, or under half, rests at the last heal point first (fights, and the raft: the river's
   * wild water is a sight line of its own). Returns true when it made the trip. */
  async function restIfWorn(label) {
    const q = await g.snap()
    const tot = q.party.reduce((a, m) => a + m.hp, 0) / Math.max(1, q.party.reduce((a, m) => a + (m.max || 1), 0))
    if (!(q.party.some((m) => m.hp <= 0) || tot < 0.5)) return false
    const ok = await g.healAtPoint(14).catch(() => false)
    g.note('INFO', `rest trip before ${label} (fainted ${q.party.filter((m) => m.hp <= 0).length}, team ${Math.round(tot * 100)}%): ${ok ? 'healed' : 'no trip'}`)
    await idle()
    return true
  }
  async function fight(npc, trainer, label) {
    const flag = `trainer_${trainer}_defeated`
    let first = true
    // a sensible player patches up from the bag before each fight on the road (the lodge and the hut are an ATTEND away)
    if (/^vr_/.test((await g.info()).map)) {
      const n = await require('./menu.cjs').useMedicine(g, { sleep, FAST, min: 0.8, keep: 0 }).catch((e) => { g.note('P3', `useMedicine: ${e.message.slice(0, 60)}`); return 0 })
      if (n) g.note('INFO', `patched up before ${label}: ${n} medicine`)
      await idle()
      // INTEG-S6: like the progression sim's typical player (STORY healpoint near: the road expects ATTEND or the walk back),
      // a team with someone fainted, or under half, goes back to the last rest (lodge, hut, plaza) before the next fight
      await restIfWorn(label)
    }
    const wo0 = (g.whiteouts || []).length
    const here = (await g.info()).map
    for (let k = 0; k < 4 && !(await flags())[flag]; k++) {
      await backTo(here)
      await talk(npc)
      if (!(await flags())[flag]) first = false
    }
    if ((g.whiteouts || []).length > wo0) first = false
    const party = JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv]))
    // INTEG-S6: Victory Road's trainers are tuned to 85-95% first try for the typical player (progression.test.ts), so over
    // eighteen fights a run loses one now and then by design: a loss won on the retry is a WARN note; never beaten fails
    if (!first && (await flags())[flag]) g.note('WARN', `${label} lost on a first attempt, won on the retry (in spec: Victory Road 85-95% first try) ${party}`)
    check(!!(await flags())[flag], `${label} beaten${first ? '' : ' (on a retry)'}`, party)
  }
  async function warp(map) {
    await g.takeWarp(map, { run: true })
    await idle()
  }
  async function push(dir) {
    const before = JSON.stringify(await g.puzzleSolids())
    for (let k = 0; k < 10; k++) {
      await g.press(dir, FAST ? 120 + 30 * k : 250 + 30 * k)
      await sleep(FAST ? 150 : 400)
      await idle()
      if (JSON.stringify(await g.puzzleSolids()) !== before) return true
    }
    return false
  }
  /** Rest at the nearest healer of this map (the lodge's innkeeper, the hut keeper, the attendant). */
  async function rest(id) {
    await talk(id, { choice: async (p, labels) => (/shelf/.test(p) ? labels.length - 1 : 0) })
  }
  /** Put the strongest LLMMON first (a big fight is no place to switch-train: progression.test.ts replays the leader-class
   * fights starter-led). The PARTY screen's SWITCH, like lib leadWeakest. */
  async function leadStrongest() {
    let s = await g.snap()
    // INTEG-S6: the starter's line leads (the gate replays rival 5 starter-led); on a level tie the bench's GELU used to win
    const fin = EVOLVED[g.o.starter || 'glm']
    const alive = s.party.map((m, i) => ({ m, i })).filter((x) => x.m.hp > 0)
    const best = alive.find((x) => x.m.id === fin) || alive.reduce((a, x) => (x.m.lv > a.m.lv ? x : a))
    if (!best || best.i === 0) return
    const menu = require('./menu.cjs')
    try {
      s = await menu.openStart(g)
      await g.pick(s.ui.top.labels.indexOf('LLMMON'), 'UI')
      await menu.waitTop(g, (t) => t.cls === 'PartyScreen')
      await sleep(FAST ? 120 : 400)
      for (let k = 0; k < best.i; k++) { await g.press('down'); await sleep(FAST ? 60 : 120) }
      await g.press('A')
      s = await menu.waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('SWITCH'))
      await g.pick(s.ui.top.labels.indexOf('SWITCH'), 'UI')
      await sleep(FAST ? 120 : 300)
      for (let k = 0; k < best.i; k++) { await g.press('up'); await sleep(FAST ? 60 : 120) }
      await g.press('A')
      await sleep(FAST ? 200 : 500)
      for (let k = 0; k < 6 && (await g.snap()).ui.top; k++) { await g.press('B'); await sleep(FAST ? 120 : 250) }
      await idle()
    } catch (e) {
      g.note('P3', `lead the strongest: ${e.message.slice(0, 80)}`)
      for (let k = 0; k < 6 && (await g.snap()).ui.top; k++) { await g.press('B'); await sleep(200) }
    }
  }
  const vars = () => g.page.evaluate(() => { const sc = window.__llmmon.game.scene.getScene('Overworld'); return (sc && sc.puzzle && sc.puzzle.S && sc.puzzle.S.vars) || {} })

  // ------------------------------------------------------------------ DEBUG start (`--from stage6a`)
  const START = {
    flight: ['cdc_dock', 'entrance', []],
    town: ['summit', 'cablecar', ['s6a_flown', 's6a_arrived']],
    gate: ['summit', 'gate_door', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy']],
    trail1: ['vr_trail_1', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open']],
    cave1: ['vr_cave_1', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open']],
    cave2: ['vr_cave_2', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open']],
    cave3: ['vr_cave_3', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open', 's6a_vc2_done']],
    river: ['vr_river', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open', 's6a_vc2_done', 's6a_vc3_open']],
    trail2: ['vr_trail_2', 'from_river', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open', 's6a_vc2_done', 's6a_vc3_open']],
    dark: ['vr_dark', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open', 's6a_vc2_done', 's6a_vc3_open', 's6a_links_ok']],
    clue: ['vr_clue', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open', 's6a_vc2_done', 's6a_vc3_open', 's6a_links_ok']],
    scree: ['vr_scree', 'south', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open', 's6a_vc2_done', 's6a_vc3_open', 's6a_links_ok', 's6a_clue_open']],
    summit: ['vr_summit', 'from_cave', ['s6a_flown', 's6a_arrived', 's6a_town', 's6a_spoke_roy', 's6a_vr_open', 's6a_vc1_solved', 's6a_vc1_open', 's6a_vc2_done', 's6a_vc3_open', 's6a_links_ok', 's6a_clue_open']],
  }
  async function debugStart(at = 'flight') {
    const [map, spawn, later] = START[at] || START.flight
    await g.goto(`new=1&map=${map}&spawn=${spawn}`)
    await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
    await g.waitIdle({}, 60000).catch(() => {})
    const starter = g.o.starter || 'glm'
    // later phases start with the levels the road has given the typical team by then (progression.test.ts: about
    // 56 at the gate, 58 at the hut, 59-60 at the League doors)
    const lv = LV + Math.round((3 * Math.max(0, ORDER.indexOf(at))) / (ORDER.length - 1))
    await g.page.evaluate(([flags, starter, evo, lv, at]) => {
      const L = window.__llmmon
      L.state.party.length = 0
      // the typical team at the end of Act 3 (progression.test.ts "the end of Act 3": the starter ~56, a bench ~52
      // kept up by the Distill Link)
      // INTEG-S6: the sim's own team and the moves it keeps (progression.test.ts at "the end of Act 3": the starter's line
      // with the Token Works lesson, GRU, two Transformers, GELU, Kimi; S6A had a Layer Norm and a Quantizer and a GLM Max
      // with two status moves of its four, so the stand-alone run lost a third of Victory Road's fights the sim wins 90%)
      const core = window.__llmmonBattleKit && window.__llmmonBattleKit.core
      const set = (m, ids) => { if (core) m.moves = ids.map((id) => ({ id, pp: core.getMove(id).pp })); return m }
      const KEEP = { glm_max: ['analogy', 'attend', 'multi_head', 'blank_infill'], claude_opus: ['reward_model', 'embed', 'attend', 'extended_thinking'], gpt_5_5_xhigh: ['loss_spike', 'brute_force', 'merge', 'reasoning_effort'] }
      // (the bench closes on the starter along the road: 4 behind at the Summit, 2 by the hut, 1 at the doors)
      const gap = ['flight', 'town', 'gate', 'trail1', 'cave1', 'cave2'].includes(at) ? 4 : at === 'summit' ? 1 : 2
      set(L.giveMon(evo, lv), KEEP[evo] || [])
      set(L.giveMon('gru', lv - gap), ['recur', 'forget_gate', 'next_token', 'long_memory'])
      set(L.giveMon('transformer_base', lv - gap), ['attend', 'forget_gate', 'next_token', 'knowledge_transfer'])
      set(L.giveMon('transformer_base', lv - gap), ['attend', 'forget_gate', 'next_token', 'knowledge_transfer'])
      set(L.giveMon('gelu', lv - gap), ['attend', 'smooth_curve', 'rectify', 'brute_force'])
      L.giveMon('kimi', lv - gap - 1)
      for (const m of L.state.party) m.bond = 200
      L.giveItem('distill_link', 1)
      for (const k of flags) L.setFlag(k, true)
      L.setFlag('starter', starter)
      L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('probe', 1); L.giveItem('max_patch', 6); L.giveItem('big_patch', 8); L.giveItem('rate_reset', 3); L.giveItem('great_orb', 10)
      L.state.money = 60000
      // (INTEG-S6: from the upper switchbacks on, the Halfway Hut is the rest a player has used, as the sim's STORY has it)
      L.state.healPoint = flags.includes('s6a_links_ok') || at === 'trail2' ? { map: 'vr_hut', spawn: 'counter' } : flags.includes('s6a_town') ? { map: 'summit_lodge', spawn: 'counter' } : { map: 'cascade_lodge', spawn: 'stove' }
    }, [[...DEBUG_FLAGS, ...later], starter, EVOLVED[starter], lv, at])
    g.note('P3', `stage6a started by DEBUG setup (${map}/${spawn}), starter Lv${lv}; stage 5c's Act 3 card leads here in the chain`)
    await sleep(300)
    await idle()
  }

  // ================================================================== the flight, the foot of the hill
  async function flight() {
    await seg('s6a_flight', async () => {
      let s = await g.snap()
      if (s.info.map === 'cdc_dock') {
        await talk('cd_tess_end')
        s = await g.snap()
      }
      check(s.info.map === 'summit_valley' && !!s.flags.s6a_flown, 'Tess’s plane from Redmond to the foot of The Summit', `${s.info.map}`)
      check(!!s.flags.s6a_arrived && /labs are already up there/.test(texts()), 'the arrival: Tess, Norm and Yilong; the labs in the lodge')
      check(/four copies are still out/.test(texts()) && /keeps some tools/.test(texts()), 'continuity: the copies are out; the League keeps tools the labs need')
      await g.shot('s6a_valley', 'The foot of The Summit')
      await musicAny(['summit_town', 'hayes_valley'], 'at the foot of the hill (summit_town)')
      await read(15, 25)
      await talk('sv_surveyor')
      check(/two more weeks/.test(texts()), 'the survey team was building the cable car (the SoMa road sign pays off)')
      // the cable car: onto the station door
      g.handlers = { choice: yes, onText: async (t) => { if (/cabin swings out/.test(t)) await g.shot('s6a_cablecar', 'The cable car up through the cloud') } }
      await go(15, 11)
      await hold('up', 15, 10)
      await idle()
      g.handlers = {}
      s = await g.snap()
      check(s.info.map === 'summit' && !!s.flags.s6a_town, 'the cable car up to the Summit town', `${s.info.map}`)
    })
  }

  // ================================================================== the town
  async function town() {
    await seg('s6a_town', async () => {
      await idle()
      await g.shot('s6a_town', 'The Summit base town')
      await musicAny(['summit_town', 'hayes_valley'], 'in the Summit town')
      await talk('sm_guide')
      await read(11, 23)
      check(/P\. ROXY/.test(texts()), 'the challenger board: one name at the top nobody has met')
      await g.shot('s6a_board', 'The challenger board')
      await read(4, 30)
      await talk('sm_astro')
      // the lodge
      await go(7, 20)
      await warp('summit_lodge')
      await g.shot('s6a_lodge', 'The Summit Lodge: the labs at the long table')
      await talk('lg_roy')
      check(!!(await flags()).s6a_spoke_roy && /League’s road/.test(texts()), 'Chair Roy asks: take the League’s road (the Four keep the tools)')
      // INTEG-S6: like a player in a hurry, two delegates are missed (Moonshot's and Cohere's): in the continuous run S6C's
      // keys then come from the lodge (s6a_spoke_<lab>) for ten labs and from the World's terminals (s6c_call_<lab>) for two,
      // and its "too few keys" bad ending is reachable
      for (const lab of ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'xai', 'meta', 'microsoft', 'alibaba']) await talk(`lg_d_${lab}`)
      const f = await flags()
      const spoke = Object.keys(f).filter((k) => /^s6a_spoke_/.test(k) && k !== 's6a_spoke_roy')
      check(spoke.length === 10 && !f.s6a_spoke_moonshot && !f.s6a_spoke_cohere, 'ten delegates met in the lodge (S6C reads s6a_spoke_<lab>; Moonshot and Cohere left for the World)', String(spoke.length))
      await talk('lg_tess')
      await talk('lg_norm')
      await rest('lg_nurse')
      const hp = await g.page.evaluate(() => ({ ...window.__llmmon.state.healPoint }))
      check(hp.map === 'summit_lodge', 'the lodge is the heal point', JSON.stringify(hp))
      await warp('summit')
      // the observatory: the hint for the query door
      await go(36, 30)
      await warp('summit_observatory')
      await talk('obs_ada')
      await talk('obs_ada')
      check(/Polaris/.test(texts()), 'the observatory: Polaris barely moves (the query door’s clue)')
      await warp('summit')
      // the mart: two Max Patches for the road
      await go(15, 20)
      await warp('summit_mart')
      const got = await require('./menu.cjs').buy(g, 'smt_clerk', 'Max Patch', 2)
      check(got >= 1, 'the Summit mart sells end-game stock (Max Patches)', String(got))
      await warp('summit')
    })
  }

  // ================================================================== the gate cave
  async function gate() {
    await seg('s6a_gate', async () => {
      let s = await g.snap()
      if (s.info.map === 'summit') { await go(22, 6); await warp('vr_gate') }
      await musicAny(['victory_road', 'cascade_pass', 'gym_tower', 'highway_401'], 'in the gate cave (victory_road)')
      await go(9, 7)
      await idle()
      await go(9, 7)
      await read(2, 4)
      await read(15, 8)
      check(!!(await flags()).s6a_vr_open && /Eight badges catch the light/.test(texts()), 'the gate guard checks eight badges')
      check(/BACKPROP/.test(texts()) && /ATTEND/.test(texts()), 'the plaques: each field skill, and where the road needs it')
      await g.shot('s6a_gate', 'The gate cave: eight plaques')
      await go(8, 3)
      await warp('vr_trail_1')
      s = await g.snap()
      check(s.info.map === 'vr_trail_1', 'out into Victory Road', s.info.map)
    })
  }

  // ================================================================== trail 1
  async function trail1() {
    await seg('s6a_trail1', async () => {
      // on Victory Road the lib's heal-point trips cannot route through the puzzle rooms: the segment rests at the road's
      // own rests (medic, hut, spring) and patches up from the bag before each fight
      g.o.careful = false
      await g.shot('s6a_trail1', 'Victory Road: the lower switchbacks')
      await fight('vr1_ines', 'vr_climber_ines', 'Climber Ines')
      await talk('vr1_resting')
      // BACKPROP up ledge 1 (y 35) and ledge 2 (y 21)
      await go(19, 36)
      await hold('up', 19, 34)
      check((await g.info()).y === 34, 'BACKPROP: up the first rock ledge', JSON.stringify(await g.info()))
      await fight('vr1_teo', 'vr_astro_teo', 'Astronomer Teo')
      await go(29, 22)
      await hold('up', 29, 20)
      check((await g.info()).y === 20, 'BACKPROP: up the second ledge')
      await fight('vr1_dax', 'vr_hopeful_dax', 'League Hopeful Dax')
      await go(21, 7)
      await warp('vr_cave_1')
    })
  }

  // ================================================================== cave 1: the gradient gallery
  const floor = (gid) => g.page.evaluate((id) => {
    const ow = window.__llmmon.game.scene.getScene('Overworld')
    const pm = ow.puzzle
    const gr = pm && pm.graph(id)
    if (!gr) return null
    const rev = pm.S.revealed || {}
    const G = {}
    for (const k of gr.nodes.keys()) if (rev[k]) G[k] = gr.grad(k)
    const V = {}
    for (const k of gr.nodes.keys()) V[k] = gr.value(k)
    return { loss: gr.value(gr.lossNode()), G, V, steps: (pm.S.counters || {})[id + '_steps'], solved: !!(pm.S.solved || {})[id] }
  }, gid)
  async function stepLever(x, y, dir) {
    await go(x, y)
    await g.press('A')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'Object' }, null, { timeout: 5000 }).catch(() => {})
    await sleep(FAST ? 100 : 600)
    await g.press(dir, 60)
    await sleep(FAST ? 150 : 600)
    await idle()
  }
  async function cave1() {
    await seg('s6a_cave1', async () => {
      g.o.careful = false
      await fight('vc1_corwin', 'vr_vet_corwin', 'Ace Veteran Corwin')
      let f = await floor('vg')
      check(f && f.loss === 16 && f.steps === 1, 'the gallery: LOSS 16, one step', JSON.stringify(f && { loss: f.loss, steps: f.steps }))
      // the tempting wrong step first: walk back only a's paths, step a down
      for (const [x, y] of [[16, 10], [13, 10], [10, 6], [7, 5], [7, 7], [3, 6]]) { await go(x, y); await sleep(FAST ? 60 : 250) }
      f = await floor('vg')
      check(f.G.va === 16, 'a’s gradient: its two shares (x3 and neg) sum to +16', JSON.stringify(f.G))
      const n0 = (g.texts || []).length
      await stepLever(3, 6, 'down')
      f = await floor('vg')
      check(f.loss === 4 && f.steps === 0 && /Out of steps/.test(textsSince(n0)), 'a stepped down: LOSS 4, out of steps (the wrong input)', String(f.loss))
      await g.shot('s6a_cave1_fail', 'The gallery: out of steps')
      // the reset pad
      await g.walkToS6a({ x: 2, y: 17 }, { puzzle: true })
      await idle()
      f = await floor('vg')
      check(f.loss === 16 && f.steps === 1, 'the reset pad puts the floor and the step back', JSON.stringify({ loss: f.loss, steps: f.steps }))
      // the whole backward pass; c fed the sum twice (x1 and x3)
      for (const [x, y] of [[16, 10], [13, 10], [10, 6], [7, 5], [7, 7], [3, 6], [7, 10], [3, 10], [10, 14], [7, 13], [3, 14]]) { await go(x, y); await sleep(FAST ? 60 : 250) }
      f = await floor('vg')
      check(f.G.vc === 32 && f.G.va === 16 && f.G.vb === -24, 'the full backward pass: G a +16, b -24, c +32 (two paths summed)', JSON.stringify(f.G))
      await g.shot('s6a_cave1_grads', 'The gallery: every gradient walked back')
      await stepLever(3, 14, 'down')
      f = await floor('vg')
      check(f.solved && f.loss === 0 && !!(await flags()).s6a_vc1_solved, 'c stepped down: LOSS 0, the gate opens', String(f.loss))
      // BACKPROP up the ledge to the ladder
      await go(9, 5)
      await hold('up', 9, 3)
      const i3 = await g.info()
      check(i3.map !== 'vr_cave_1' || i3.y <= 3, 'BACKPROP: up the gallery’s ledge')
      if ((await g.info()).map === 'vr_cave_1') await go(9, 2)
      await idle()
      check((await g.info()).map === 'vr_cave_2', 'up the ladder to the echo forks', (await g.info()).map)
    })
  }

  // ================================================================== cave 2: the echo forks
  async function fork(k, temp) {
    const y = FORK_Y[k]
    await go(11, y + 1)
    g.handlers = {
      choice: async (p, labels) => {
        if (/SAMPLE/.test(p)) return labels.findIndex((l) => /^YES/.test(l))
        if (/temperature/.test(p)) {
          await g.shot(`s6a_fork${k}_${temp}`, `Fork ${k}: the temperature dial`)
          return temp
        }
        return 0
      },
    }
    await g.walkTo({ x: 11, y }, { stopOnInterrupt: true }).catch(() => {})
    await idle()
    g.handlers = {}
    await sleep(FAST ? 100 : 400)
    await idle()
  }
  async function cave2() {
    await seg('s6a_cave2', async () => {
      g.o.careful = false
      await talk('vc2_echo')
      await read(9, 14)
      check(/T: \|{6}/.test(texts()), 'the climbers’ tally at fork 1 (T 6, A 3, Q 1)')
      await fork(1, TEMP[1])
      let s = await g.snap()
      check(s.info.y < 13 && !!s.flags.s6a_vc2_fork_1, 'fork 1: SAMPLE shows the die, COOL takes the likeliest tunnel (T): on', `${s.info.x},${s.info.y} ${s.flags.s6a_vc2_last_1}`)
      await fight('vc2_lin', 'vr_astro_lin', 'Astronomer Lin')
      // the wrong dial at fork 2: COOL takes H, the likeliest: THE THE THE, back to the start
      await fork(2, 0)
      s = await g.snap()
      check(s.info.y >= 14 && /THE THE THE/.test(texts()), 'fork 2 at COOL: the likeliest letter loops you back (greedy repetition)', `${s.info.x},${s.info.y} ${s.flags.s6a_vc2_last_2}`)
      // the middle tunnel of fork 1 stays open once passed: walk back up through it
      await go(11, 10)
      await fork(2, TEMP[2])
      s = await g.snap()
      check(s.info.y <= 7 && !!s.flags.s6a_vc2_fork_2, 'fork 2 at 1.0: the counts as they are: O', `${s.info.x},${s.info.y}`)
      await fight('vc2_mae', 'vr_hopeful_mae', 'League Hopeful Mae')
      await fork(3, TEMP[3])
      s = await g.snap()
      check(!!s.flags.s6a_vc2_done, 'fork 3 at HOT: the rare letter gets its chance: TOP', `${s.info.x},${s.info.y} ${s.flags.s6a_vc2_last_3}`)
      await go(11, 2)
      await idle()
      check((await g.info()).map === 'vr_cave_3', 'up the ladder to the sorting hall', (await g.info()).map)
    })
  }

  // ================================================================== cave 3: the sorting hall
  async function embedAt(x, y, dir) {
    await useAt(x, y, dir, 'SELECT')
    await sleep(FAST ? 200 : 600)
    await idle()
  }
  const blocks = () => g.page.evaluate(() => {
    const sc = window.__llmmon.game.scene.getScene('Overworld')
    const out = {}
    for (const e of (sc.puzzle && sc.puzzle.ents) || []) if (e.type === 'block') out[e.id] = `${e.x},${e.y}`
    return out
  })
  async function cave3() {
    await seg('s6a_cave3', async () => {
      g.o.careful = false
      await rest('vc3_nurse')
      check((await g.page.evaluate(() => window.__llmmon.state.healPoint.map)) === 'vr_cave_3', 'the rope medic’s stove: a rest (and the heal point) at the sorting hall’s door')
      await fight('vc3_rhea', 'vr_climber_rhea', 'Climber Rhea')
      await fight('vc3_sabine', 'vr_vet_sabine', 'Ace Veteran Sabine')
      await read(20, 9)
      await g.shot('s6a_cave3', 'The sorting hall')
      await embedAt(13, 14, 'up') // YAK up to OWL (its nearest kin in line)
      let b = await blocks()
      check(b.ve_yak === '13,7', 'EMBED: YAK slides to its NEAREST kin (OWL), not the plate', JSON.stringify(b))
      await embedAt(8, 5, 'down') // MAP down to PEG
      await embedAt(13, 5, 'down') // OWL west to FOX (the way is clear now)
      await go(13, 8); await g.face('up'); await push('up') // YAK up one
      await embedAt(13, 7, 'up') // YAK west to OWL
      await embedAt(8, 11, 'up') // PEG east to AXE
      await go(8, 8); await g.face('down'); await push('down') // MAP down one
      await embedAt(8, 9, 'down') // MAP east to PEG
      b = await blocks()
      await sleep(FAST ? 300 : 1200)
      await idle()
      check(!!(await flags()).s6a_vc3_open, 'both plates sorted: like next to like; the gate opens', JSON.stringify(b))
      await g.shot('s6a_cave3_done', 'The sorting hall: sorted')
      await go(11, 2)
      await idle()
      check((await g.info()).map === 'vr_river', 'up the ladder to the river', (await g.info()).map)
    })
  }

  // ================================================================== the river
  async function station(k, x) {
    await useAt(x, 18, 'up')
  }
  async function rstep(dir, n) {
    for (let i = 0; i < n; i++) {
      const a = await g.info()
      await g.press(dir, FAST ? 140 : 260)
      await sleep(FAST ? 80 : 200)
      await idle()
      const b = await g.info()
      if (a.x === b.x && a.y === b.y) await g.press(dir, 200)
    }
  }
  async function river() {
    await seg('s6a_river', async () => {
      g.o.careful = false
      await fight('vr4_kit', 'vr_hopeful_kit', 'League Hopeful Kit')
      await fight('vr4_arvid', 'vr_astro_arvid', 'Astronomer Arvid')
      await talk('vr4_keeper')
      await read(6, 16)
      await station(1, 8)
      await station(3, 14)
      const n0 = (g.texts || []).length
      await station(2, 10)
      let v = await vars()
      check(!!v.calm1 && !!v.calm3 && !v.calm2 && /POWER 2\/2/.test(textsSince(n0)), 'stations 1 and 3 on; a third is refused (power for two)', JSON.stringify(v))
      await g.shot('s6a_river', 'The river: rapids 2 and 4 still white')
      let s
      // S7C: the raft crosses wild water; a worn team rests first (Kit and Arvid can leave three fainted), and a white-out
      // on the water (back at the stove) walks back and rafts again, as a player would
      for (let k = 0; k < 3; k++) {
        await require('./menu.cjs').useMedicine(g, { sleep, FAST, min: 0.8, keep: 0 }).catch(() => 0)
        await idle()
        if (await restIfWorn('the raft')) await backTo('vr_river')
        const wo = (g.whiteouts || []).length
        // NORMALIZE onto the rough water at (12,14)
        await useAt(12, 15, 'up')
        s = await g.snap()
        if (k === 0) check(!!s.info.rafting, 'NORMALIZE: a raft onto the river', JSON.stringify({ x: s.info.x, y: s.info.y }))
        await rstep('left', 8) // (4,14)
        await rstep('up', 10) // up the west channel past rapid 1 (calm) to (4,4)
        await rstep('right', 7) // across the north-west pool past rapid 3 (calm) to (11,4)? ashore
        s = await g.snap()
        if ((g.whiteouts || []).length > wo) {
          g.note('WARN', `white-out on the raft (try ${k + 1}): back to the river and raft again`)
          await idle()
          await backTo('vr_river')
          continue
        }
        break
      }
      check(!s.info.rafting && s.info.x >= 11 && s.info.y <= 4, 'up the west channel, across the north-west pool, ashore at the landing', `${s.info.x},${s.info.y}`)
      await go(11, 2)
      await idle()
      check((await g.info()).map === 'vr_trail_2', 'the ladder up into the wind again', (await g.info()).map)
    })
  }

  // ================================================================== trail 2: the links, the hut
  async function grapple(x, y, dir) {
    await go(x, y)
    await g.face(dir)
    await g.press('SELECT')
    await sleep(FAST ? 300 : 900)
    await idle()
    await sleep(FAST ? 150 : 500)
    await idle()
  }
  /**
   * INTEG-S6: back to `map` after a white-out or a rest trip. The lib's travel walks maps; past the chasm on the upper
   * switchbacks (vr_trail_2 -> the blind gallery and beyond) it cannot grapple, so from the hut's shelf the run crosses
   * the links again (A, B, C: the chain the far anchor holds) the way a player does, then travels on.
   */
  async function backTo(map) {
    const T = require('../lib/travel.cjs')
    for (let k = 0; k < 3 && (await g.info()).map !== map; k++) {
      try {
        await T.travel(g, map, { puzzle: true })
      } catch (e) {
        const at = await g.info()
        if (at.map === 'vr_trail_2' && at.y >= 13) {
          g.note('INFO', `back to ${map}: across the links again`)
          await grapple(8, 16, 'up'); await grapple(9, 12, 'right'); await grapple(16, 12, 'up'); await grapple(17, 9, 'up')
          await sleep(FAST ? 400 : 1200)
          await idle()
          if ((await g.info()).y <= 7 && map !== 'vr_trail_2') { await go(20, 3); await warp('vr_dark') }
        } else g.note('P2', `travel back to ${map}: ${e.message.slice(0, 80)}`)
      }
    }
  }
  // (the same crossing for the lib's own trips: a white-out on a sight line, a rest trip back from the hut)
  g.o.travelHop = async (from, to) => {
    const at = await g.info()
    if (from !== 'vr_trail_2' || at.y < 13 || to === 'vr_hut') return false
    g.note('INFO', `travel to ${to}: across the links again`)
    await grapple(8, 16, 'up'); await grapple(9, 12, 'right'); await grapple(16, 12, 'up'); await grapple(17, 9, 'up')
    await sleep(FAST ? 400 : 1200)
    await idle()
    return (await g.info()).y <= 7
  }
  async function trail2() {
    await seg('s6a_trail2', async () => {
      g.o.careful = false
      await idle()
      // the Halfway Hut first: rest (a player arriving from the river with a worn team does)
      await require('./menu.cjs').useMedicine(g, { sleep, FAST, min: 0.8, keep: 0 }).catch(() => 0)
      await idle()
      if ((await g.info()).map === 'vr_trail_2') { await go(32, 32, { grassCost: 30 }); await warp('vr_hut') }
      await g.shot('s6a_hut', 'The Halfway Hut')
      await rest('hut_nurse')
      const hp = await g.page.evaluate(() => ({ ...window.__llmmon.state.healPoint }))
      check(hp.map === 'vr_hut', 'the hut keeper rests the team; the hut is the heal point', JSON.stringify(hp))
      await talk('hut_climber')
      await warp('vr_trail_2')
      await fight('vr5_suki', 'vr_hopeful_suki', 'League Hopeful Suki')
      // the hut is a few steps away: a sensible player rests between the shelf's fights
      await go(32, 32, { grassCost: 40 })
      await warp('vr_hut')
      await rest('hut_nurse')
      await warp('vr_trail_2')
      await fight('vr5_juno', 'vr_climber_juno', 'Climber Juno')
      // the hut is on this shelf: back in for a rest before the veteran (as the sim's typical player does)
      await go(32, 32, { grassCost: 40 })
      await warp('vr_hut')
      await rest('hut_nurse')
      await warp('vr_trail_2')
      await fight('vr5_bram', 'vr_vet_bram', 'Ace Veteran Bram')
      await go(32, 32, { grassCost: 40 })
      await warp('vr_hut')
      await rest('hut_nurse')
      await warp('vr_trail_2')
      await read(11, 17)
      // a wrong chain first: A alone (x2) to the far rim slips
      await grapple(8, 16, 'up')
      let s = await g.snap()
      check(s.info.x === 8 && s.info.y === 13, 'CHAIN RULE: onto pillar A', `${s.info.x},${s.info.y}`)
      const n0 = (g.texts || []).length
      await grapple(8, 12, 'up')
      await sleep(FAST ? 400 : 1200)
      await idle()
      s = await g.snap()
      check(s.info.y >= 16 && /slips/.test(textsSince(n0)), 'a chain of x2 to the far rim slips: hauled back', `${s.info.x},${s.info.y}`)
      // A, B, C: 2 x -1 x 3 = -6
      await grapple(8, 16, 'up')
      await grapple(9, 12, 'right')
      await grapple(16, 12, 'up')
      await g.shot('s6a_links', 'THE LINKS: on pillar C')
      await grapple(17, 9, 'up')
      await sleep(FAST ? 400 : 1200)
      await idle()
      s = await g.snap()
      check(!!s.flags.s6a_links_ok && s.info.y <= 7, 'A, B, C: x2 x-1 x3 = -6: the far anchor holds', `${s.info.x},${s.info.y}`)
      await go(20, 3)
      await warp('vr_dark')
    })
  }

  // ================================================================== the blind gallery
  async function dark() {
    await seg('s6a_dark', async () => {
      g.o.careful = false
      await idle()
      await g.press('SELECT')
      await sleep(FAST ? 300 : 900)
      await idle()
      const lit = await g.page.evaluate(() => window.__llmmon.info().lightTiles)
      check(lit >= 3, 'DILATE in the blind gallery: the light grows', String(lit))
      await g.shot('s6a_dark', 'The blind gallery, DILATED')
      await fight('vd_emil', 'vr_astro_emil', 'Astronomer Emil')
      // a hidden thing glints in the light: the Max Patch at (22,10)
      const b0 = (await g.snap()).bag.max_patch || 0
      if (await g.approach(22, 10).catch(() => null)) await g.interact({ choice: yes }).catch(() => {})
      await idle()
      check(((await g.snap()).bag.max_patch || 0) > b0, 'DILATE: a hidden Max Patch, picked up at the edge of the light')
      await fight('vd_greta', 'vr_vet_greta', 'Ace Veteran Greta')
      // one fall, on purpose: the lower gallery, the ladder back
      await go(7, 16)
      await hold('right', 8, 16)
      await idle()
      let s = await g.snap()
      check(s.info.map === 'vr_under', 'a drop hole: down to the lower gallery', s.info.map)
      await talk('vu_climber')
      await go(9, 2)
      await idle()
      check((await g.info()).map === 'vr_dark', 'the ladder back up to the gallery’s start', (await g.info()).map)
      await g.press('SELECT')
      await sleep(FAST ? 300 : 900)
      await idle()
      await go(12, 3)
      await go(12, 2)
      await idle()
      check((await g.info()).map === 'vr_clue', 'the ladder out of the dark to the query door', (await g.info()).map)
    })
  }

  // ================================================================== the query door
  async function clue() {
    await seg('s6a_clue', async () => {
      g.o.careful = false
      await idle()
      await g.shot('s6a_clue', 'The query door')
      await rest('vq_nurse')
      await talk('vq_kai')
      check(!!(await flags()).trainer_vr_kai_defeated && /learning properly/.test(texts()), 'Kai (ex-Team Overfit, learning properly)')
      await read(3, 4) // SIRIUS
      await read(16, 7) // POLARIS
      // SIRIUS's token (the brightest, the most words in common) first
      await useAt(3, 6, 'up')
      let s = await g.snap()
      const carry = await g.page.evaluate(() => { const sc = window.__llmmon.game.scene.getScene('Overworld'); return sc.puzzle.S.carry || '' })
      check(carry === 'S', 'took SIRIUS’s token', carry)
      const n0 = (g.texts || []).length
      await useAt(10, 4, 'up')
      check(/Nothing moves/.test(textsSince(n0)) && !(await flags()).s6a_clue_open, 'the door reads S: nothing moves (that key doesn’t answer the query)')
      // swap it for POLARIS's
      await useAt(16, 9, 'up')
      await useAt(10, 4, 'up')
      s = await g.snap()
      check(!!s.flags.s6a_clue_open, 'POLARIS’s token: the key that answers the query; the bars rise', JSON.stringify(s.flags.s6a_clue_open))
      await go(9, 2)
      await idle()
      check((await g.info()).map === 'vr_scree', 'the ladder to the black lake', (await g.info()).map)
    })
  }

  // ================================================================== the black lake
  async function scree() {
    await seg('s6a_scree', async () => {
      g.o.careful = false
      await idle()
      await fight('vs_tam', 'vr_hopeful_tam', 'League Hopeful Tam')
      // the spring is one room back: rest before the last veteran
      await warp('vr_clue')
      await rest('vq_nurse')
      await go(9, 2)
      await idle()
      await fight('vs_ossian', 'vr_vet_ossian', 'Ace Veteran Ossian')
      await read(2, 16)
      await g.shot('s6a_scree', 'The black lake')
      await useAt(5, 16, 'up', 'SELECT') // pa: the south shore -> the west isle
      await go(5, 9)
      await useAt(6, 9, 'right', 'SELECT') // pc: -> the middle isle
      await go(11, 9)
      await useAt(12, 8, 'up', 'SELECT') // pe: -> the north shore
      const n = await g.page.evaluate(() => { const sc = window.__llmmon.game.scene.getScene('Overworld'); return (sc.puzzle.S.counters || {}).vs_merges })
      check(n === 3, 'three joins: pa, pc, pe', String(n))
      await g.shot('s6a_scree_bridges', 'The black lake: three bridges')
      await go(12, 3)
      check((await g.info()).y <= 3, 'across the lake to the north shore', JSON.stringify(await g.info()))
      await go(12, 2)
      await idle()
      check((await g.info()).map === 'vr_summit', 'out into the light: the League plaza', (await g.info()).map)
    })
  }

  // ================================================================== the League plaza
  async function summit() {
    await seg('s6a_summit', async () => {
      g.o.careful = !process.argv.includes('--carry')
      await idle()
      await g.shot('s6a_plaza', 'The Frontier League')
      await musicAny(['summit_town', 'hayes_valley'], 'on the League plaza')
      await rest('vs6_attendant_f')
      const bought = await require('./menu.cjs').buy(g, 'vs6_attendant_m', 'Max Patch', 3)
      { const sn = await g.snap(); if (!bought && sn.money < 2500) g.note('WARN', `the League shelf: no Max Patch affordable (money ${sn.money})`); check(bought >= 1 || sn.money < 2500, 'the League’s supply shelf (Max Patches before the doors)', `${bought} (money ${sn.money})`) }
      const wo0 = (g.whiteouts || []).length
      g.handlers = { choice: yes, onText: async (t) => { if (/first for a reason/i.test(t)) await g.shot('s6a_promise', 'Yilong’s promise') } }
      const even = g.o.evenLead
      g.o.evenLead = false
      for (let k = 0; k < 6 && !(await flags()).s6a_rival_done; k++) {
        await leadStrongest()
        if ((await g.info()).map !== 'vr_summit') await require('../lib/travel.cjs').travel(g, 'vr_summit', { puzzle: true }).catch((e) => g.note('P2', `travel back: ${e.message.slice(0, 60)}`))
        // S7C: after a loss the player restocks at the attendant's shelf before trying again (the first try spent the
        // Max Patches; s6sr_glm lost seven retries in a row with an empty bag, the sim's player fights each with its medicine)
        if (k > 0) {
          const sb = await g.snap()
          const want = Math.min(3 - (sb.bag.max_patch || 0), Math.floor(sb.money / 2500))
          if (want > 0) { const n = await require('./menu.cjs').buy(g, 'vs6_attendant_m', 'Max Patch', want).catch(() => 0); g.note('INFO', `rival 5 retry ${k}: restocked ${n} Max Patches`) }
        }
        await go(16, 16)
        await hold('up', 16, 15)
        await idle()
      }
      g.handlers = {}
      g.o.evenLead = even
      const f = await flags()
      const lost = (g.whiteouts || []).length > wo0
      for (const w of (g.whiteouts || []).slice(wo0)) if (!w.counted) { w.counted = true; g.note('WARN', `rival 5 lost on an attempt (leader-class: in spec 70-90% first try): ${w.foe}`) }
      check(!!f.s6a_rival_done, `rival battle 5: Yilong at his best${lost ? ' (after a retry)' : ''}`, JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv])))
      check(!!f.s6a_yilong_promise && !!f.s6a_vr_done && /hear it from me first/.test(texts()), 'Yilong’s promise (the lodge, the boards, the keys); s6a_vr_done')
      await idle()
      const s = await g.snap()
      const doors = await g.page.evaluate(() => { const sc = window.__llmmon.game.scene.getScene('Overworld'); const d = sc.puzzle && sc.puzzle.ents.find((e) => e.id === 'vs6_doors'); return d ? !!d.open : null })
      check(doors === true, 'the League doors open', String(doors))
      await g.shot('s6a_doors', 'The League doors, open')
      g.note('INFO', `stage 6a done: party ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
    })
  }

  return { debugStart, flight, town, gate, trail1, cave1, cave2, cave3, river, trail2, dark, clue, scree, summit }
}

const ORDER = ['flight', 'town', 'gate', 'trail1', 'cave1', 'cave2', 'cave3', 'river', 'trail2', 'dark', 'clue', 'scree', 'summit']
/** `--from stage6a`: DEBUG start at Cascade's dock after the Act 3 card (or `--s6a-phase X`), then every phase. */
module.exports = async function stage6a(ctx) {
  if (!process.argv.includes('--carry')) ctx.g.o.careful = true
  const P = phases(ctx)
  const i = process.argv.indexOf('--s6a-phase')
  const at = i >= 0 ? process.argv[i + 1] : 'flight'
  await P.debugStart(at)
  for (let k = Math.max(0, ORDER.indexOf(at)); k < ORDER.length && !ctx.getStop(); k++) {
    await P[ORDER[k]]()
    if (process.argv.includes('--s6a-only')) break
  }
}
module.exports.phases = phases
module.exports.ORDER = ORDER
