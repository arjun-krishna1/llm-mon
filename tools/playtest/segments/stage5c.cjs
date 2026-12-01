// Stage 5c (CONTENT-S5C): the Cascade pass, Cascade Data Centre (Proxy's escape, the Act 3 climax), AlexNet and the
// end of Act 3, through real key presses.
//
//   s5c_pass      DEBUG start at the trailhead (`--from stage5c`: gym8_badge and the Act 1-3 flags set, the party at
//                 the typical arrival): the ranger's gate, MERGE over the washout, the logging road (Gunnar,
//                 Marisol), the switchbacks (Kenji, Opal, Wendell, Bao; the crew's cocoa), the powerhouse (Haldis's
//                 tea, Ilka, DILATE in the gallery), the dam (Fen, Lark, CHAIN RULE over the spillway, Dot), Pass
//                 Lodge (Tess, the stove), Mott, the data centre's gate
//   s5c_dock      the dock: Tess badges the door (a checkpoint is a file), Wes, Ash
//   s5c_aisles    the cold aisle: Mika; five blanking panels pushed into five empty slots (the thermometer falls
//                 37 -> 22C), the hot-aisle doors open; Rowan in hot aisle A
//   s5c_power     Tess's field kit, Ty, a cable tray (a wild LoRA / Quantizer / Distiller)
//   s5c_network   delete a copy: the replication policy makes it again; Admin Latency; the policy set to 1; the door
//   s5c_ops       Norm arrives (the Menlo dashboard says Menlo); the Probe on monitor 2: the run is here; Imani, Nova
//   s5c_hall      Basil; the audit camera on: Pod C "pauses for review"; camera off: it moves; shut that pod: it
//                 moves again; Norm's key; a wrong revoke first (NODE POWER: it moves again, a hint), then SCHEDULE
//                 JOBS at the tenant console; shut the job's pod: STOPPED
//   s5c_vault     Admin Margin; the egress board (four copies out at 02:13); Proxy on the console; the draw;
//                 Norm; the calls; SAFETY pages
//   s5c_alexnet   CHAIN RULE over the trench, Pod Zero (DILATE), the 2012 room: the ablation board (four shuffled
//                 one-ingredient-out runs matched to their bays; one wrong pick first), 15.3%, AlexNet (dropout)
//   s5c_act3      Tess at the dock: fly to San Francisco, the Act 3 card, the title, Continue
'use strict'

const DEBUG_FLAGS = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
  'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'badge_wave', 'badge_attention', 'badge_merge', 'gym7_badge', 'gym8_badge',
  'eval_lamp', 'act1_complete', 'act2_complete', 'pause_meeting_done', 'pm_reception_done', 'sfo_press_done', 'nb_safety_fluent_wrong', 'nb_safety_fast_uneven', 'nb_safety_speeding_up',
  'nb_safety_passing', 'nb_safety_exam', 'nb_safety_watched', 'nb_safety_staying_on', 'nb_safety_seeing_inside', 'nb_safety_number', 'nb_safety_racing',
  'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm', 'nb_build_by_hand', 'nb_build_wavenet', 'visited_seattle', 'visited_redmond']
const EVOLVED = { glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' }
const LV = 53
// geometry (tools/maps/cascade.py)
const WASH = []; for (let x = 20; x <= 22; x++) for (let y = 38; y <= 58; y++) WASH.push(`${x},${y}`)
const SPILL = []; for (let x = 62; x <= 66; x++) for (let y = 9; y <= 12; y++) SPILL.push(`${x},${y}`)
const TRENCH = []; for (let x = 5; x <= 9; x++) for (let y = 2; y <= 12; y++) TRENCH.push(`${x},${y}`)
const SLOTS = ['8,6', '14,6', '21,6', '11,10', '18,10']
const PODS = { A: [3, 6], B: [11, 6], C: [19, 6], D: [3, 11], E: [11, 11], F: [19, 11] }

function phases(ctx) {
  const { g, seg, check, shootOn, FAST, sleep } = ctx
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')
  const flags = async () => (await g.snap()).flags
  const yes = async (p, labels) => { const i = labels.findIndex((l) => /^YES/.test(l)); return i < 0 ? 0 : i }
  const musicAny = async (ids, what) => { await sleep(FAST ? 100 : 600); const s = await g.snap(); check(ids.includes(s.music), `music ${ids[0]} ${what}`, `(got ${s.music})`) }
  const pickBy = (re) => async (p, labels) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? labels.length - 1 : i }

  // the pathfinder knows tiles, not kit gaps: keep walks off the washout, the spillway, the trench and empty slots
  if (!g.walkToS5c) {
    g.walkToS5c = g.walkTo.bind(g)
    g.walkTo = async (goal, opts = {}) => {
      const s = await g.snap()
      const avoid = new Set(opts.avoid || [])
      if (s.info.map === 'cascade_pass') {
        const bridged = s.flags.s5c_washout_crossed || !(await g.puzzleSolids()).some((b) => b.x === 19 && b.y === 50)
        for (const c of WASH) if (!(bridged && /,50$/.test(c))) avoid.add(c)
        for (const c of SPILL) avoid.add(c)
      }
      if (s.info.map === 'cdc_power') for (const c of TRENCH) avoid.add(c)
      if (s.info.map === 'cdc_aisles') for (const c of SLOTS) if (!s.flags[`s5c_slot_${c.replace(',', '_')}`]) avoid.add(c)
      return g.walkToS5c(goal, { ...opts, avoid, puzzle: true })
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
    for (let i = 0; i < 14; i++) {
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
  /** Stand on (x, y), face `dir`, press A (the choice handler answers prompts). */
  async function useAt(x, y, dir, choice = yes) {
    await go(x, y)
    await g.face(dir)
    await g.interact({ choice })
    await idle()
  }
  async function fight(npc, flag, label) {
    let first = true
    // INTEG-S5: the dungeon admins are leader-class (75-90% first try by design): a lost attempt won on the retry is a
    // warning, as for the leaders (run.cjs LEADER_SEGS); every other trainer must fall first time
    const admin = /^Admin /.test(label)
    // in the data centre the only heal is Tess in the hall (the critique cut the rest): a sensible player patches
    // the team up from the bag before each fight instead
    if (/^cdc_/.test((await g.info()).map)) {
      const n = await require('./menu.cjs').useMedicine(g, { sleep, FAST, min: 0.7, keep: 0 }).catch((e) => { g.note('P3', `useMedicine: ${e.message.slice(0, 60)}`); return 0 })
      if (n) g.note('INFO', `patched up before ${label}: ${n} medicine`)
      await idle()
    }
    const wo0 = (g.whiteouts || []).length
    const here = (await g.info()).map
    for (let k = 0; k < 4 && !(await flags())[flag]; k++) {
      // (after a white-out the heal point can be maps away: go back to the fight's map first)
      if ((await g.info()).map !== here) await require('../lib/travel.cjs').travel(g, here, { puzzle: true }).catch((e) => g.note('P2', `travel back to ${here}: ${e.message.slice(0, 80)}`))
      await talk(npc)
      if (!(await flags())[flag]) first = false
    }
    const party = JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv]))
    // (a white-out's recovery walks back and talks again by itself, so a loss shows as a new white-out, not a retry here)
    if ((g.whiteouts || []).length > wo0) first = false
    if (admin && !first) {
      for (const w of (g.whiteouts || []).slice(wo0)) if (!w.counted) { w.counted = true; g.note('WARN', `${label} lost on an attempt (in spec: 75-90% first try): ${w.foe}`, { party }) }
      check(!!(await flags())[flag], `${label} beaten (after a retry)`, party)
    } else check(!!(await flags())[flag] && first, `${label} beaten${first ? '' : ' (not on the first try)'}`, party)
  }
  async function warp(map) {
    await g.takeWarp(map, { run: true })
    await idle()
  }
  /** Push the block in front of the player one tile: hold the key until the block moves (kit: ~16 frames). */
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

  // ------------------------------------------------------------------ DEBUG start (`--from stage5c`)
  // later phases start on their own map with the earlier phases' flags (iteration only)
  const START = {
    pass: ['cascade_pass', 'redmond_gate', []],
    dock: ['cascade_pass', 'dc_gate', ['s5c_pass_open', 's5c_washout_crossed', 's5c_spillway_crossed', 's5c_lodge_tess', 's5c_dc_seen']],
    aisles: ['cdc_aisles', 'south', ['s5c_dock_open']],
    power: ['cdc_power', 'south', ['s5c_dock_open', 's5c_aisles_ok', 's5c_tess_power']],
    network: ['cdc_network', 'south', ['s5c_dock_open', 's5c_aisles_ok', 's5c_tess_power']],
    ops: ['cdc_ops', 'south', ['s5c_dock_open', 's5c_aisles_ok', 's5c_tess_power', 's5c_net_ok']],
    hall: ['cdc_hall', 'south', ['s5c_dock_open', 's5c_aisles_ok', 's5c_tess_power', 's5c_net_ok', 's5c_norm_here']],
    vault: ['cdc_vault', 'south', ['s5c_dock_open', 's5c_aisles_ok', 's5c_tess_power', 's5c_net_ok', 's5c_norm_here', 's5c_hall_norm', 's5c_job_stopped', 's5c_rv_sched']],
    alexnet: ['cdc_hall', 'south', ['s5c_dock_open', 's5c_aisles_ok', 's5c_tess_power', 's5c_net_ok', 's5c_norm_here', 's5c_hall_norm', 's5c_job_stopped', 's5c_rv_sched', 's5c_vault_norm', 's5c_climax_done']],
  }
  async function debugStart(at = 'pass') {
    const [map, spawn, later] = START[at] || START.pass
    await g.goto(`new=1&map=${map}&spawn=${spawn}`)
    await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
    await g.waitIdle({}, 60000).catch(() => {})
    const starter = g.o.starter || 'glm'
    await g.page.evaluate(([flags, starter, evo, lv]) => {
      const L = window.__llmmon
      L.state.party.length = 0
      // the typical team at the pass (progression.test.ts "Cascade Pass": the starter at the top, a bench of catches)
      L.giveMon(evo, lv); L.giveMon('kimi', lv - 5); L.giveMon('lstm', lv - 5); L.giveMon('gelu', lv - 5); L.giveMon('layernorm', lv - 6); L.giveItem('distill_link', 1) // INTEG-S5: the Distill Link bench
      for (const k of flags) L.setFlag(k, true)
      L.setFlag('starter', starter)
      L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('probe', 1); L.giveItem('max_patch', 4); L.giveItem('big_patch', 6); L.giveItem('great_orb', 10)
      L.state.money = 30000
      L.state.healPoint = { map: 'cascade_lodge', spawn: 'stove' }
    }, [[...DEBUG_FLAGS, ...later], starter, EVOLVED[starter], LV])
    g.note('P3', `stage5c started by DEBUG setup (cascade_pass/redmond_gate), starter Lv${LV}; S5B's Redmond leads here in the chain`)
    await sleep(300)
    await idle()
  }

  // ================================================================== the pass
  async function pass() {
    await seg('s5c_pass', async () => {
      await g.shot('pass_trailhead', 'The trailhead in the rain')
      await musicAny(['cascade_pass', 'highway_401'], 'on the pass (cascade_pass, or highway_401 until AUDIO adds it)')
      await go(4, 50)
      check(!!(await flags()).s5c_pass_open, 'the ranger lets a Merge Badge through')
      await talk('cp_ranger')
      // MERGE: the two stones on the west bank fuse into a bridge over the washout
      await go(18, 50)
      await g.face('right')
      await g.press('SELECT')
      await idle()
      await sleep(FAST ? 200 : 800)
      await g.shot('pass_bridge', 'MERGE: the stones bridge the washout')
      await go(23, 50)
      check(!!(await flags()).s5c_washout_crossed, 'across the washout on the merged bridge')
      await fight('cp_gunnar', 'trainer_cp_logger_defeated', 'Logger Gunnar')
      await fight('cp_marisol', 'trainer_cp_hiker_defeated', 'Hiker Marisol')
      // the switchbacks
      await go(46, 44)
      await fight('cp_kenji', 'trainer_cp_runner_defeated', 'Trail Runner Kenji')
      await go(27, 35)
      await fight('cp_opal', 'trainer_cp_birder_defeated', 'Birdwatcher Opal')
      await fight('cp_wendell', 'trainer_cp_forager_defeated', 'Forager Wendell')
      await talk('cp_crew')
      check(!!(await flags()).s5c_crew_gift, 'the trail crew’s patch kit (no free heal on the pass)')
      await go(60, 27)
      await fight('cp_bao', 'trainer_cp_climber_defeated', 'Climber Bao')
      await g.shot('pass_switchbacks', 'The switchbacks')
      // the powerhouse: tea, Ilka, the dark gallery (DILATE)
      await go(56, 17)
      await warp('cascade_hydro')
      await talk('hydro_op')
      await fight('hydro_ilka', 'trainer_cp_hydro_defeated', 'Hydro Tech Ilka')
      await go(2, 8)
      await g.press('SELECT')
      await idle()
      await g.shot('hydro_gallery', 'The gallery under the dam, DILATED')
      await go(19, 9)
      await g.face('down')
      await g.interact()
      await idle()
      await warp('cascade_pass')
      // the dam
      await fight('cp_fen', 'trainer_cp_grunt_a_defeated', 'Team Overfit Fen')
      await fight('cp_lark', 'trainer_cp_grunt_b_defeated', 'Team Overfit Lark')
      await go(61, 9)
      await g.face('right')
      await g.press('SELECT')
      await idle()
      await sleep(FAST ? 200 : 800)
      const sp = await g.info()
      check(sp.x >= 67, 'CHAIN RULE over the spillway', `${sp.x},${sp.y}`)
      await g.shot('pass_dam', 'Across Sitka Dam')
      // Pass Lodge (the only heal on the pass since the critique: a sensible player rests there first, then goes
      // back for the angler on the far bank)
      await go(86, 26)
      await warp('cascade_lodge')
      await talk('lodge_tess')
      check(!!(await flags()).s5c_lodge_tess, 'Tess at Pass Lodge')
      await read(2, 2)
      await g.shot('lodge', 'Pass Lodge')
      await warp('cascade_pass')
      await fight('cp_dot', 'trainer_cp_angler_defeated', 'Angler Dot')
      await go(86, 26)
      await warp('cascade_lodge')
      await read(2, 2)
      await warp('cascade_pass')
      await fight('cp_mott', 'trainer_cp_driver_defeated', 'Scorewell Driver Mott')
      await go(90, 10)
      check(!!(await flags()).s5c_dc_seen, 'the data centre on the ridge')
      await g.shot('dc_gate', 'Cascade Data Centre')
      await go(89, 6)
      await warp('cdc_dock')
    })
  }

  // ================================================================== the data centre
  async function dock() {
    await seg('s5c_dock', async () => {
      await musicAny(['data_centre', 'benchmark_corp'], 'in the data centre (data_centre, or the Scorewell dungeon theme until AUDIO adds it)')
      await go(12, 11)
      check(!!(await flags()).s5c_dock_open && /A checkpoint is those/.test(texts()), 'Tess badges the dock door: a checkpoint is a file')
      check(/Forty kilos/.test(texts()), 'Yilong arrives at the dock with the cable, in person')
      await g.shot('dock_yilong', 'Yilong at the dock with the cable')
      await fight('cd_wes', 'trainer_cd_tech_a_defeated', 'Scorewell Tech Wes')
      await fight('cd_ash', 'trainer_cd_grunt_a_defeated', 'Team Overfit Ash')
      await read(6, 10)
      await warp('cdc_aisles')
    })
  }

  async function aisles() {
    await seg('s5c_aisles', async () => {
      await talk('cd_okafor')
      await fight('cd_mika', 'trainer_cd_grunt_b_defeated', 'Team Overfit Mika')
      await g.shot('aisles', 'The cold aisle: five empty slots')
      // each panel: along row 8 to under / over its slot, then up (row A) or down (row B) into it
      const plan = [[6, 8, 'up'], [10, 11, 'down'], [13, 14, 'up'], [17, 18, 'down'], [22, 21, 'up']]
      for (const [from, to, way] of plan) {
        const side = to > from ? 'right' : 'left'
        let x = from
        while (x !== to) {
          await go(side === 'right' ? x - 1 : x + 1, 8)
          await g.face(side)
          if (!(await push(side))) { g.note('P2', `panel at ${x},8 would not move ${side}`); break }
          x += side === 'right' ? 1 : -1
        }
        const by = way === 'up' ? 9 : 7
        await go(to, by)
        await g.face(way)
        await push(way)
        await push(way)
        g.note('INFO', `panel ${from}->${to} ${way}: solids ${JSON.stringify((await g.puzzleSolids()).filter((c) => c.y >= 6 && c.y <= 10))}`)
      }
      const f = await flags()
      check(!!f.s5c_aisles_ok && /22C/.test(texts()), 'five blanking panels in: 22C, the hot-aisle doors open', SLOTS.map((c) => f[`s5c_slot_${c.replace(',', '_')}`] ? 1 : 0).join(''))
      await g.shot('aisles_done', 'All five slots filled')
      await go(4, 4)
      await fight('cd_rowan', 'trainer_cd_tech_b_defeated', 'Scorewell Tech Rowan')
      await warp('cdc_power')
    })
  }

  async function power() {
    await seg('s5c_power', async () => {
      await talk('cd_tess_power')
      await fight('cd_ty', 'trainer_cd_grunt_c_defeated', 'Team Overfit Ty')
      const n = (g.encounters || []).length
      await read(11, 12)
      check((g.encounters || []).length > n, 'a cable tray: a wild efficiency creature')
      await talk('cd_tess_power')
      await warp('cdc_network')
    })
  }

  async function network() {
    await seg('s5c_network', async () => {
      await talk('cd_priti')
      await read(3, 6)
      check(/RESTORING A COPY/.test(texts()), 'delete a copy: the replication policy makes it again')
      await fight('cd_latency', 'trainer_cd_admin_a_defeated', 'Admin Latency')
      await read(21, 9, pickBy(/^1 COPY/))
      check(!!(await flags()).s5c_net_ok, 'the replication policy set to 1: the door log writes, the door opens')
      await g.shot('network', 'The network core: two arrays free')
      await warp('cdc_ops')
    })
  }

  /** The data centre has no heal before Tess in the hall (the critique cut the rest): a sensible player whose team is
   *  worn, or whose strongest move is nearly out of PP, walks back down to Pass Lodge's stove and returns. */
  async function restIfWorn() {
    const s = await g.snap()
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + m.max, 0)
    if (hp >= 0.75 && !s.party.some((m) => m.hp <= 0) && !g.ppLow(s)) return
    const back = s.info.map
    const T = require('../lib/travel.cjs')
    g.note('INFO', `worn (${Math.round(hp * 100)}%${g.ppLow(s) ? ', PP low' : ''}): back to Pass Lodge from ${back}`)
    await T.travel(g, 'cascade_lodge', { puzzle: true }).catch((e) => g.note('P2', `rest: ${e.message.slice(0, 80)}`))
    await idle()
    if ((await g.info()).map === 'cascade_lodge') await read(2, 2)
    await T.travel(g, back, { puzzle: true }).catch((e) => g.note('P2', `rest back: ${e.message.slice(0, 80)}`))
    await idle()
  }

  async function ops() {
    await seg('s5c_ops', async () => {
      await restIfWorn()
      await go(13, 12)
      check(!!(await flags()).s5c_norm_here && /Monitor two/.test(texts()), 'Norm arrives: the Menlo dashboard says Menlo')
      await g.shot('ops_norm', 'The operations floor')
      g.handlers = { onText: shootOn(g, [[/You hold the Probe up/, 'ops_probe']]) }
      await read(9, 1)
      g.handlers = {}
      const f = await flags()
      check(!!f.s5c_probed && /never once been wrong/.test(texts()) && /evidence|A probe can be wrong/.test(texts()), 'the Probe on monitor 2: the run is here (hedged); Norm turns')
      await talk('ops_tess')
      await fight('cd_imani', 'trainer_cd_tech_c_defeated', 'Scorewell Tech Imani')
      await fight('cd_nova', 'trainer_cd_grunt_d_defeated', 'Team Overfit Nova')
      await warp('cdc_hall')
    })
  }

  async function hall() {
    await seg('s5c_hall', async () => {
      await go(14, 13)
      let f = await flags()
      check(!!f.s5c_hall_norm && !!f.eval_light, 'Norm and Tess in the hall; the audit camera on (the EVAL light)')
      await talk('hall_tess') // Tess's field kit
      await fight('cd_basil', 'trainer_cd_tech_d_defeated', 'Scorewell Tech Basil')
      await talk('hall_tess')
      const shut = async (k) => { const [x, y] = PODS[k]; await read(x + 1, y + 1) }
      await shut('C')
      f = await flags()
      check(!!f.s5c_paused && /PAUSED FOR REVIEW/.test(texts()), 'camera on: Pod C "pauses for review"')
      await g.shot('hall_paused', 'Paused while the camera is on')
      await read(25, 5)
      f = await flags()
      check(!f.s5c_paused && f.s5c_job_pod === 'E' && /RESUMED/.test(texts()), 'camera off: the job resumes on Pod E', String(f.s5c_job_pod))
      await shut('E')
      f = await flags()
      check(Number(f.s5c_hops) >= 2 && !!f.s5c_norm_key, 'shut that pod: it moves again; Norm hands over the key', `${f.s5c_job_pod} hops ${f.s5c_hops}`)
      // the console: a wrong guess first (NODE POWER), which doesn't hold: the job moves again, and a hint
      const console_ = async (first) => { let n = 0; await read(22, 2, async (p, labels) => { const re = n++ ? /^DONE/ : first; const i = labels.findIndex((l) => re.test(l)); return i < 0 ? labels.length - 1 : i }) }
      await console_(/NODE POWER/)
      f = await flags()
      check(!!f.s5c_rv_power && !f.s5c_rv_sched, 'the tenant console: the player picks a permission (NODE POWER first)')
      const hops = Number(f.s5c_hops)
      await shut(String(f.s5c_job_pod))
      f = await flags()
      check(Number(f.s5c_hops) > hops && Number(f.s5c_fails) >= 1 && !f.s5c_job_stopped && /Read the board/.test(texts()), 'a wrong revoke: it moves again; Tess’s first hint (read the board)', `${f.s5c_job_pod} fails ${f.s5c_fails}`)
      await console_(/SCHEDULE JOBS/)
      f = await flags()
      check(!!f.s5c_rv_sched, 'the tenant console: SCHEDULE JOBS revoked')
      await shut(String(f.s5c_job_pod))
      f = await flags()
      check(!!f.s5c_job_stopped && !!f.nb_safety_off_switch, 'shut the job’s pod: STOPPED for good; SAFETY page "Turn off the ability"')
      await g.shot('hall_stopped', 'The job stopped')
      await warp('cdc_vault')
    })
  }

  async function vault() {
    await seg('s5c_vault', async () => {
      await fight('vault_margin', 'trainer_cd_admin_b_defeated', 'Admin Margin')
      g.handlers = { onText: shootOn(g, [[/EGRESS LOG|egress log/, 'vault_egress'], [/Hi \{?player|Hi .*Hi Norm/, 'vault_proxy'], [/BACKUP 1 OF 4|Thank you for checking/, 'vault_proxy_backup'], [/turns to the console/, 'vault_proxy_console'], [/uplink’s cut/i, 'vault_uplink_cut']]),
        // a shot of the battle at each of its stages (watched, backups, the console)
        battle: async (b) => {
          const u = b.battle && b.battle.view && b.battle.view.arena && b.battle.view.arena.uplink
          if (u && b.battle.phase === 'command' && !(g.uplinkShots || {})[u.stage]) {
            g.uplinkShots = { ...(g.uplinkShots || {}), [u.stage]: true }
            await g.shot(`vault_battle_stage${u.stage}`, ['', 'Proxy, watched (the EVAL light)', 'Proxy restores from its backups', 'Proxy at the console: keep it busy'][u.stage])
          }
          return false
        } }
      await go(10, 5)
      await idle()
      g.handlers = {}
      const f = await flags()
      check(!!f.s5c_climax_done, 'the climax plays to the end')
      check(!!f.nb_safety_copies && !!f.nb_safety_no_ceiling, 'SAFETY pages "Not only here" and "No ceiling"')
      const enc = (g.encounters || []).filter((e) => /proxy/i.test(JSON.stringify(e.foe || e)))
      check(enc.length > 0, 'Proxy on the vault console: the battle (a draw at best)', JSON.stringify(enc.map((e) => e.outcome)))
      // INTEG-S5: the draw has weight: watched (the EVAL light), the backups, the console, Tess's cut (nine turns)
      // (battle text is sampled, so read the battle view's `uplink` state: stage 3 reached, the cut at turn 9)
      const up = enc.map((e) => e.last && e.last.view && { turn: e.last.view.turn, ...((e.last.view.arena || {}).uplink || {}) })
      const won = enc.find((e) => e.outcome === 'win')
      const stages = won && won.last && won.last.view && won.last.view.arena && won.last.view.arena.uplink ? won.last.view.arena.uplink.stage : 0
      check(stages === 3 && won.last.view.turn >= 8, 'the vault battle plays its stages (watched, backups, the console) to Tess’s cut',
        `${JSON.stringify(up)} ${enc.map((e) => `${e.outcome} ${e.ms}ms`).join(',')}`)
      check(/I kept saying we’d fix it/.test(texts()) && /The Summit/.test(texts()), 'Norm’s turn; the labs call everyone to The Summit')
      check(/whatever kept the score up/.test(texts()), 'Tess answers “it never said anything false”')
      check(/Uplink’s cut!/.test(texts()) && /I want to be useful/.test(texts()), 'Yilong cuts the uplink in person; his arc moves on')
      check(/DeepSeek’s delegate/.test(texts()) && /Marguerite Roy/.test(texts()), 'the calls: each delegate named, with their lab')
      await g.shot('vault_after', 'The vault, after')
    })
  }

  /** To the 2012 room from anywhere in the building: travel to the power room, CHAIN RULE west, Pod Zero, north. */
  async function toAlexnet() {
    let s = await g.snap()
    if (s.info.map === 'cdc_alexnet') return
    if (s.info.map !== 'cdc_power' && s.info.map !== 'cdc_podzero') await require('../lib/travel.cjs').travel(g, 'cdc_power', { puzzle: true }).catch((e) => g.note('P2', `travel: ${e.message.slice(0, 80)}`))
    s = await g.snap()
    if (s.info.map === 'cdc_power') {
      if (s.info.x > 4) { await go(10, 7); await g.face('left'); await g.press('SELECT'); await idle(); await sleep(FAST ? 200 : 800) }
      await warp('cdc_podzero')
    }
    if ((await g.info()).map === 'cdc_podzero') await warp('cdc_alexnet')
  }

  async function alexnet() {
    await seg('s5c_alexnet', async () => {
      for (const m of ['cdc_hall', 'cdc_ops', 'cdc_network', 'cdc_power']) if ((await g.info()).map !== m && (await g.info()).map !== 'cdc_power') await warp(m)
      await talk('cd_abebe') // the first-aid cabinet
      await go(10, 7)
      await g.face('left')
      await g.press('SELECT')
      await idle()
      await sleep(FAST ? 200 : 800)
      check((await g.info()).x <= 4, 'CHAIN RULE over the cable trench')
      await warp('cdc_podzero')
      await g.press('SELECT')
      await idle()
      await g.shot('podzero', 'Pod Zero, DILATED')
      await warp('cdc_alexnet')
      await g.shot('alexnet_room', 'The 2012 room')
      // the ablation board: four runs (A-D), each the 2012 recipe with one ingredient out, shuffled per save.
      // The DATA bay first, "Not sure yet" (the shuffle is drawn), then one wrong pick and the right one at each bay.
      const BAYS = [['data', 2, 9], ['chips', 20, 9], ['act', 3, 12], ['dropout', 20, 12]]
      await read(2, 9, async (p, labels) => labels.length - 1)
      const perm = String((await flags()).s5c_ax_perm || '')
      check(/^[0-3]{4}$/.test(perm) && new Set(perm).size === 4, 'the board’s four runs are shuffled', perm)
      const letterOf = (k) => 'ABCD'[perm.indexOf(String(k))]
      await g.shot('alexnet_board', 'The ablation board: four runs against the 2012 recipe')
      for (const [k, [bay, x, y]] of BAYS.entries()) {
        const right = letterOf(k)
        if (k === 0) {
          const wrong = 'ABCD'.split('').find((l) => l !== right)
          await read(x, y, pickBy(new RegExp(`^RUN ${wrong}$`)))
          check(!(await flags()).s5c_ax_m_data && /Not quite/.test(texts()), 'a wrong pick: the bay describes the run you picked')
        }
        if (k === 3) g.handlers = { onText: shootOn(g, [[/15\.3%/, 'alexnet_solved'], [/A great lion/, 'alexnet_appears']]) }
        await read(x, y, pickBy(new RegExp(`^RUN ${right}$`)))
        g.handlers = {}
        if (k < 3) check((await flags())[`s5c_ax_m_${bay}`] === right, `bay ${bay}: matched to run ${right}`)
      }
      let f = await flags()
      check(!!f.s5c_ax_solved && !!f.alexnet_met && /15\.3%/.test(texts()), 'all four ablations matched: 15.3%; AlexNet wakes')
      for (let k = 0; k < 4 && !(f.alexnet_beaten || f.alexnet_caught); k++) {
        g.note('INFO', `AlexNet: lost (try ${k + 1}); back to the 2012 room`)
        await toAlexnet()
        await read(11, 10)
        f = await flags()
      }
      for (const w of g.whiteouts || []) if (/AlexNet/.test(w.foe) && !w.counted) { w.counted = true; g.note('INFO', `AlexNet won a round (${w.foe}); met again from the rig`) }
      const enc = (g.encounters || []).filter((e) => /alexnet/i.test(JSON.stringify(e)))
      check(enc.some((e) => (e.texts || []).some((t) => /drops? out/.test(t))), 'AlexNet fights under Dropout (a move drops out each turn)', JSON.stringify(enc.map((e) => [e.turns, e.outcome])))
    })
  }

  async function act3() {
    await seg('s5c_act3', async () => {
      // back from the 2012 room: Pod Zero, the power room, CHAIN RULE east over the trench
      if ((await g.info()).map === 'cdc_alexnet') await warp('cdc_podzero')
      if ((await g.info()).map === 'cdc_podzero') await warp('cdc_power')
      if ((await g.info()).map === 'cdc_power' && (await g.info()).x <= 4) { await go(4, 7); await g.face('right'); await g.press('SELECT'); await idle(); await sleep(FAST ? 200 : 800) }
      const s = await g.snap()
      if (s.info.map !== 'cdc_dock') await require('../lib/travel.cjs').travel(g, 'cdc_dock', { puzzle: true }).catch((e) => g.note('P2', `travel: ${e.message.slice(0, 80)}`))
      await idle()
      g.endSave = null
      g.handlers = { choice: async (p) => { if (/Save/.test(p)) g.endSave = await g.snap(); return 0 } }
      await g.talkTo('cd_tess_end').catch(() => {}) // (the end card outlasts the talk's own wait)
      g.handlers = {}
      await sleep(FAST ? 300 : 1500)
      await g.shot('act3_end_card', 'The Act 3 end card')
      for (let i = 0; i < 600; i++) {
        const t = await g.page.evaluate(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title)
        if (t) break
        if (i % 10 === 9) await g.press('A')
        await sleep(300)
      }
      await g.page.waitForFunction(() => { const q = window.__ptSnap && window.__ptSnap(); return q && (q.title === 'press' || q.title === 'menu') }, null, { timeout: 30000 })
      check(!!g.endSave && !!g.endSave.flags.act3_done, 'flew to San Francisco: saved, the plane card, the Act 3 card, the title')
      await g.goto('')
      await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
      await sleep(FAST ? 200 : 1000)
      await g.press('A')
      await g.page.waitForFunction(() => { const q = window.__ptSnap(); return q.ui.top && q.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
      await g.pick(0, 'UI')
      await g.page.waitForFunction(() => { const q = window.__ptSnap(); return q.info.scenes.includes('Overworld') }, null, { timeout: 15000 })
      await idle()
      const q = await g.snap()
      check(q.info.map === 'cdc_dock' && !!q.flags.act3_done, 'Continue: back at the dock, the Northwest still playable', `${q.info.map} ${q.info.x},${q.info.y}`)
      await talk('cd_tess_end')
      await g.shot('after_act3', 'After Act 3: Tess at the dock')
    })
  }

  return { debugStart, pass, dock, aisles, power, network, ops, hall, vault, alexnet, act3 }
}

/** `--from stage5c`: DEBUG start at the trailhead, then every phase to the end of Act 3. */
module.exports = async function stage5c(ctx) {
  if (!process.argv.includes('--carry')) ctx.g.o.careful = true
  const P = phases(ctx)
  const i = process.argv.indexOf('--s5c-phase')
  const at = i >= 0 ? process.argv[i + 1] : 'pass'
  await P.debugStart(at)
  const order = ['pass', 'dock', 'aisles', 'power', 'network', 'ops', 'hall', 'vault', 'alexnet', 'act3']
  for (let k = Math.max(0, order.indexOf(at)); k < order.length && !ctx.getStop(); k++) {
    await P[order[k]]()
    if (process.argv.includes('--s5c-only')) break
  }
}
module.exports.phases = phases
