// Stage 4b (CONTENT-S4B): Waterloo and the Wave Tower (Gym 6), through real key presses.
//
//   wl_arrive    DEBUG start at the east road (until Highway 401 exists): party at the typical arrival
//                levels (progression.test.ts "Waterloo"); the arrival beat (the conference being made
//                ready, the closed road bridge)
//   wl_town      Model Center (heal point), Token Mart (Big Patches), the reporter, the bus shelter,
//                Marc (rink) and Ashok (tech park)
//   wl_ice       the footpath: three frozen ponds slid with the arrow keys (a deliberate wrong slide on the
//                first), the covered bridge, campus; the road bridge opens
//   wl_campus    the job board, the tie, the cat, the geese, Priyanka and Wen, Theo's LSTM (gift), the
//                résumé errand (three deliveries across town, the reward), maple taffy
//   gym6_f1      fuse eight tones: one layer, all at once on arrival (a blocky outline, the test score), a fuse
//                of tones that are not neighbours in time (1 + 5: a jam), a pair with a single (a jam), then
//                pairs, pairs of pairs, the whole wave and the tree's score; Ines
//   gym6_f2      LISTEN with plain stairs (5 of 16), then a newcomer's reversed stairs 8/4/2/1 (all 16 lit, but
//                combs: the door stays shut), then 1/2/4/8 (16 of 16, runs); Oskar
//   gym6_f3      machine A: one giant fuse (too many parts), groups of 4 (2 out), then 2/2/2; machine B:
//                12/6/3 jams, groups of 4 jams, then 3 (cost 7); Rhea
//   gym6_f4      walk with 1/1/1 (the eighth tile gives way), wire 4/2/1 (jams before the first note: a comb),
//                rewire 1/2/4, walk all sixteen; walk back over the solved floor both ways (every lane laid)
//   gym6_hard    listen with 1/2/4 (fails), then 1/3/9 (the Checkpoint)
//   gym6_leader  van den Oord: Receptive Field, played as the panel says (keep your type; when three of his
//                cells are lit, go quiet with a buffing status move); up by the lobby lift; badge, BUILD page 6
//   (Yilong at the tower door on the way in: a Big Patch; in the lobby after the badge)
//   wl_dilate    DILATE in the dark steam tunnels: the Iron Ring, returned
'use strict'

const SONG = 'CEGECGEDCEGECGEE'
const NOTES = 'CDEG'
/** The tower's predictions (mirrors waveMath.ts gauntlet()). */
function predictions(dils) {
  let set = new Set([0])
  for (const d of dils) { if (!d) continue; const n = new Set(); for (const s of set) { n.add(s); n.add(s + d) } set = n }
  const L = [...set].map((s) => s + 1)
  const at = (i) => SONG[((i % 16) + 16) % 16]
  const view = (i) => L.map((l) => at(i - l)).join('')
  const out = []
  for (let k = 0; k < 16; k++) {
    const p = 8 + k
    const v = view(p)
    const votes = {}
    for (let i = 0; i < 16; i++) if (view(i) === v) votes[at(i)] = (votes[at(i)] || 0) + 1
    let best = 'C'; let bn = -1
    for (const n of NOTES) if ((votes[n] || 0) > bn) { best = n; bn = votes[n] || 0 }
    out.push(best)
  }
  return out
}

module.exports = async function stage4b(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')
  // the pathfinder does not slide: keep every walk off the ice (the ponds are driven press by press)
  const iceOf = new Map()
  const iceCells = (id) => {
    if (!iceOf.has(id)) {
      const m = g.map(id)
      const set = new Set()
      for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (m.tileAt(x, y).ice) set.add(`${x},${y}`)
      iceOf.set(id, set)
    }
    return iceOf.get(id)
  }
  if (!g.walkToRaw) {
    g.walkToRaw = g.walkTo.bind(g)
    g.walkTo = async (goal, opts = {}) => {
      const id = (await g.info()).map
      const ice = iceCells(id)
      return g.walkToRaw(goal, ice.size ? { ...opts, avoid: new Set([...(opts.avoid || []), ...ice]) } : opts)
    }
  }
  const flags = async () => (await g.snap()).flags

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
    for (let i = 0; i < 12; i++) {
      const r = await g.walkTo(ok, { stopOnInterrupt: true, ...opts })
      await idle()
      const s = await g.snap()
      if (r && r.mapChanged) return s
      if (ok(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }
  /** One press in a direction; waits until the player stops (ice slides included). */
  async function step(dir, h) {
    await idle(h)
    const b = await g.info()
    await g.press(dir, 130)
    let last = ''
    for (let k = 0; k < 80; k++) {
      await sleep(FAST ? 40 : 90)
      const i = await g.info()
      const pos = `${i.map},${i.x},${i.y},${i.moving}`
      if (!i.moving && pos === last) break
      last = pos
    }
    await idle(h)
    const a = await g.info()
    return a.x !== b.x || a.y !== b.y || a.map !== b.map
  }
  const pickBy = (re) => async (prompt, labels) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? labels.length - 1 : i }
  const read = (x, y, re = /^YES$/, walk) => g.readAt(x, y, { choice: pickBy(re), walk })
  const at = async (x, y) => { const i = await g.info(); return i.x === x && i.y === y }
  const toTown = async () => {
    for (let i = 0; i < 8; i++) {
      const s = await g.snap()
      if (s.info.map === 'waterloo') return
      const m = g.map(s.info.map)
      if (m.objectsOfType('warp').some((w) => w.props.toMap === 'waterloo')) await g.takeWarp('waterloo')
      else await g.takeWarp((w) => w.props.facing === 'down' || w.props.toMap === 'gym6_lobby')
    }
  }
  const heal = async () => {
    await toTown()
    await g.takeWarp('wl_center', { run: true })
    await g.talkTo('wlc_nurse', { choice: async () => 0 })
    await g.takeWarp('waterloo')
  }
  const FLOORS = ['gym6_lobby', 'gym6_f1', 'gym6_f2', 'gym6_f3', 'gym6_f4', 'gym6_top']
  async function toFloor(room) {
    const s = await g.snap()
    if (!FLOORS.includes(s.info.map) && s.info.map !== 'gym6_hard') { await toTown(); await g.takeWarp('gym6_lobby', { run: true }) }
    if ((await g.snap()).info.map === 'gym6_hard') await g.takeWarp('gym6_lobby')
    for (let k = 0; k < 10; k++) {
      const snap = await g.snap()
      const cur = snap.info.map
      if (cur === room) break
      // L-5: once 5F is solved the lobby lift runs straight to the top
      if (room === 'gym6_top' && cur === 'gym6_lobby' && snap.flags.gym6_f4) { await go(9, 2); continue }
      if (FLOORS.indexOf(cur) > FLOORS.indexOf(room)) await g.takeWarp((w) => w.props.facing === 'down' && w.props.toMap !== 'waterloo')
      else if (cur === 'gym6_f4') { await walkF4ToStairs() } else await g.takeWarp(FLOORS[FLOORS.indexOf(cur) + 1])
    }
  }
  async function topUp(min = 0.7) {
    const s = await g.snap()
    const room = s.info.map
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hp >= min && !s.party.some((m) => m.hp <= 0) && (!top.max || top.hp >= top.max * 0.5) && !(g.ppLow ? g.ppLow(s) : false)) return
    await heal()
    if (FLOORS.includes(room)) await toFloor(room)
  }
  async function fight(id, npc) {
    const room = (await g.info()).map
    for (let k = 0; k < 3 && !(await flags())[`trainer_${id}_defeated`]; k++) {
      if (k === 1) check(false, `${id} beaten on the first try`)
      // a lost fight (sight trainers start their own) leaves you at the Model Center: walk back
      if ((await g.info()).map !== room) { if (FLOORS.includes(room)) await toFloor(room); else await toTown() }
      await topUp(0.6)
      await g.talkTo(npc, { walk: { run: true } }).catch((e) => g.note('P2', `talkTo ${npc}: ${e.message.slice(0, 80)}`))
      await idle()
    }
    check(!!(await flags())[`trainer_${id}_defeated`], `${id} beaten`)
  }

  // the typical player of Act 2 (as in Stage 3 from El Camino on): reads the chart, heals in battle, keeps the
  // team level (the weakest healthy LLMMON leads and is switch-trained)
  g.o.smart = true
  if (!process.argv.includes('--carry')) g.o.evenLead = true

  /**
   * The sensible line against Receptive Field, read off the panel (gauntlet.ts fieldPlay): medicine when low
   * (the default policy's advice); when three of his cells are lit and his LLMMON is still healthy, go quiet
   * with the status move that buffs you most (it breaks his field before anyone moves; yours holds), never two
   * turns running; otherwise the best hit, weighted by your own field's next multiplier.
   */
  const QUIET_GAIN = { custom_instruction: 2, thinking_mode: 2, constitution: 2, self_critique: 2, long_memory: 2, hidden_layer: 2, augment: 2, focus_token: 1 }
  const baseAction = g.defaultAction.bind(g)
  function fieldAction(s) {
    const b = s.battle
    const base = baseAction(s)
    const f = b.view && b.view.arena && b.view.arena.field
    if (!f || base.action !== 'fight') return base
    const moves = (b.me && b.me.moves) || []
    const c = g.curBattle || {}
    const turn = b.view.turn
    // INTEG-S4 (as gauntlet.ts fieldPlay now): break unless his LLMMON is nearly down (under 20%, was 40%)
    if (f.enemy.run >= 3 && c.lastQuiet !== turn - 1 && b.foe && b.foe.hp / b.foe.maxHp > 0.2) {
      const quiet = moves.map((m, i) => ({ m, i })).filter(({ m }) => m.category === 'status' && m.pp > 0)
      if (quiet.length) {
        const q = quiet.reduce((a, x) => ((QUIET_GAIN[x.m.id] || 0) > (QUIET_GAIN[a.m.id] || 0) ? x : a))
        c.lastQuiet = turn
        g.quiets = (g.quiets || 0) + 1
        return { action: 'fight', move: q.i }
      }
      // no status move: a patch is a quiet turn too: the smallest one, if this LLMMON is hurt at all (INTEG-S4: it was
      // a Big Patch below 60% only, so a Claude Opus with four attacks let his field fuse a pair of pairs, x3.5, and
      // the bench fell one hit each with WaveNet nearly down)
      const bag = s.bag || {}
      const med = [['patch', 'Patch'], ['big_patch', 'Big Patch'], ['max_patch', 'Max Patch']].find(([id]) => (bag[id] || 0) > 0)
      if (b.me && b.me.hp < b.me.maxHp && med && !(b.disabled || []).includes('bag')) {
        c.lastQuiet = turn
        g.quiets = (g.quiets || 0) + 1
        return { action: 'bag', item: med[1] }
      }
    }
    const scores = (b.advice && b.advice.scores) || moves.map((m) => m.power || 0)
    let best = base.move ?? 0
    let bv = -Infinity
    moves.forEach((m, i) => {
      if (m.category === 'status' || !(m.pp > 0)) return
      const v = (scores[i] || 0) * (m.type === f.player.type ? f.player.next : 1)
      if (v > bv) { bv = v; best = i }
    })
    return { action: 'fight', move: best }
  }

  // every Receptive Field fight in Waterloo (the tower's trainers and the leader) is played this way; restored at the end
  g.defaultAction = (s) => fieldAction(s)


  // ======================================================== arrival
  await seg('wl_arrive', async () => {
    let s = await g.snap()
    if (s.info.map !== 'waterloo') {
      g.note('P3', 'stage4b entered Waterloo by DEBUG start (waterloo/east_gate; Highway 401 is CONTENT-S4C), party at the typical arrival levels')
      await g.goto('new=1&map=waterloo&spawn=east_gate')
      await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') && !i.busy }, null, { timeout: 25000 })
      await g.page.evaluate((starter) => {
        const L = window.__llmmon
        L.state.party.length = 0
        // FIX-S4B: the typical no-grind arrival party (progression.test.ts at Waterloo; the critique's 38/34/33/33/32)
        L.giveMon(({ glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' })[starter] || starter, 38)
        L.giveMon('relu', 34); L.giveMon('claude_sonnet', 33); L.giveMon('gru', 33); L.giveMon('llama_scout', 32)
        const f = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
          'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'eval_lamp',
          'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm', 'nb_build_by_hand']
        for (const k of f) L.setFlag(k, true)
        L.setFlag('starter', starter)
        L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('big_patch', 4); L.giveItem('patch', 4); L.giveItem('great_orb', 3)
        L.state.money = 12000
        L.state.healPoint = { map: 'waterloo', spawn: 'center_door' }
      }, g.o.starter || 'glm')
      await idle()
    }
    s = await g.snap()
    check(s.info.map === 'waterloo', 'arrived in Waterloo', `${s.info.map} ${s.info.x},${s.info.y}`)
    await g.shot('wl_arrive', 'Waterloo, the east road in the snow')
    await musicIs((await g.snap()).music === 'waterloo' ? 'waterloo' : 'mountain_view', 'in town (waterloo or its alias)')
    g.handlers = { onText: shootOn(g, [[/A chair for every lab/, 'wl_caterer_arrival'], [/Delegate route/, 'wl_bridge_closed']]) }
    // (a press eaten while the debug start settles is pressed again)
    for (let k = 0; k < 3 && !(await flags()).wl_arrived; k++) { await step('left'); await idle() }
    g.handlers = {}
    s = await g.snap()
    check(!!s.flags.wl_arrived && /Delegate route/.test(texts()), 'arrival: the conference being made ready; the road bridge closed')
    g.note('INFO', `arrives in Waterloo with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  })

  // ======================================================== town side
  await seg('wl_town', async () => {
    await heal()
    check((await flags()).wl_nurse_talk === true, 'Model Center: healed (heal point wl_center)')
    await g.takeWarp('wl_mart', { run: true })
    const bought = await require('./menu.cjs').buy(g, 'wlm_clerk', 'Big Patch', 4)
    g.note('INFO', `bought ${bought} Big Patches in Waterloo`)
    await g.takeWarp('waterloo')
    await g.talkTo('wl_reporter', { walk: { run: true } })
    await read(25, 27)
    await g.talkTo('wl_officer', { walk: { run: true } })
    check(/Delegate route/.test(texts()), 'the officer: road bridge closed')
    await g.shot('wl_gates', 'Security at the road bridge')
    await g.talkTo('wl_conf_guard', { walk: { run: true } })
    check(/Closed until the delegates arrive/.test(texts()), 'conference centre: closed until the delegates arrive (flag pause_meeting_open, CONTENT-S4C)')
    await fight('wl_hockey', 'wl_marc')
    await fight('wl_founder', 'wl_ashok')
    await g.takeWarp('wl_techpark', { run: true })
    await read(9, 4)
    check(/phone with a tiny keyboard/.test(texts()), 'tech park: the phone with the keyboard')
    await g.takeWarp('waterloo')
  })

  // ======================================================== the ponds
  await seg('wl_ice', async () => {
    await topUp(0.8)
    await go(28, 31, { run: true })
    await idle()
    check(!!(await flags()).wl_pond_hint, 'the ice hint at the footpath')
    // each press must land where the solver says (a press eaten by a closing menu is pressed again)
    const slide = async (dir, x, y) => { for (let k = 0; k < 3 && !(await at(x, y)); k++) await step(dir) }
    // pond 1 (top-left 23,32; in at 28,32): D to (28,35); a wrong slide R to (31,35); L to (25,35); D off at (25,38)
    await slide('down', 28, 32)
    await slide('down', 28, 35)
    check(await at(28, 35), 'pond 1: slid down onto the rock', JSON.stringify(await g.info().then((i) => [i.x, i.y])))
    await slide('right', 31, 35)
    check(await at(31, 35), 'pond 1: a wrong slide east (no way out there)')
    await g.shot('wl_pond1', 'Pond 1: a wrong slide')
    await slide('left', 25, 35)
    await slide('down', 25, 38)
    check(await at(25, 38), 'pond 1 crossed', JSON.stringify(await g.info().then((i) => [i.x, i.y])))
    await go(31, 39)
    // pond 2 (top-left 25,40; in at 31,40): D L U L D L
    for (const [d, x, y] of [['down', 31, 40], ['down', 31, 43], ['left', 30, 43], ['up', 30, 42], ['left', 28, 42], ['down', 28, 45], ['left', 25, 45]]) await slide(d, x, y)
    check(await at(25, 45), 'pond 2 crossed: at the covered bridge', JSON.stringify(await g.info().then((i) => [i.x, i.y])))
    for (let x = 24; x >= 18; x--) await slide('left', x, 45)
    await g.shot('wl_bridge', 'Through the covered bridge')
    // pond 3 (top-left 8,41; in at 18,45): L U L D L U R U
    for (const [d, x, y] of [['left', 14, 45], ['up', 14, 42], ['left', 13, 42], ['down', 13, 44], ['left', 10, 44], ['up', 10, 42], ['right', 11, 42], ['up', 11, 41]]) await slide(d, x, y)
    check(await at(11, 41), 'pond 3 crossed', JSON.stringify(await g.info().then((i) => [i.x, i.y])))
    await step('up')
    await idle()
    const s = await g.snap()
    check(!!s.flags.wl_bridge_open, 'campus reached by the footpath: the road bridge opens')
    await g.shot('wl_campus', 'Campus: the Wave Tower over the ring road')
  })

  // ======================================================== campus and town errands
  await seg('wl_campus', async () => {
    await g.takeWarp('wl_eng', { run: true })
    await read(4, 1)
    check(/CO-OP JOB BOARD/.test(texts()), 'the co-op job board')
    await g.talkTo('we_prof')
    await g.takeWarp('waterloo')
    await read(6, 19)
    check(/pink tie/.test(texts()), 'the math building\'s pink tie')
    await read(14, 14)
    check(/HONK/.test(texts()), 'a goose owns the path')
    await fight('wl_student', 'wl_priyanka')
    await fight('wl_mathie', 'wl_wen')
    await g.takeWarp('wl_quantum', { run: true })
    await read(6, 4)
    check(/THE CAT IS FINE/.test(texts()), 'the quantum institute\'s cat')
    await g.takeWarp('waterloo')
    // the student house: the gift LSTM and the résumés
    await g.takeWarp('wl_dorm', { run: true })
    await g.talkTo('wdm_roommate', { choice: pickBy(/^YES$/) })
    check(!!(await flags()).wl_gift_lstm, 'Theo\'s LSTM (gift)')
    await g.talkTo('wdm_coop', { choice: pickBy(/^YES$/) })
    check(((await g.snap()).bag.coop_resumes || 0) > 0, 'the résumé errand: three résumés')
    await g.takeWarp('waterloo')
    // INTEG-S5: with a full party Theo's LSTM went to the box; like the sim's typical player (progression.test.ts: the
    // gift joins the team), swap it in at the Model Center's PC for the weakest LLMMON
    if (!process.argv.includes('--carry')) {
      await g.takeWarp('wl_center', { run: true })
      await g.walkTo({ x: 11, y: 8 }, { run: true }).catch(() => {})
      await g.face('up')
      const swaps = await require('./menu.cjs').rebalanceAtPC(g, { sleep, FAST, max: 3 }).catch((e) => { g.note('P2', `PC rebalance: ${e.message.slice(0, 80)}`); return [] })
      g.note('INFO', `PC: ${swaps.length ? swaps.join(', ') : 'no swap'}; party ${JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv]))}`)
      await g.takeWarp('waterloo')
    }
    await g.takeWarp('wl_quantum', { run: true })
    await g.talkTo('wq_host')
    await g.takeWarp('waterloo')
    await g.takeWarp('wl_techpark', { run: true })
    await g.talkTo('wt_recruiter')
    await g.takeWarp('waterloo')
    await g.takeWarp('wl_honey', { run: true })
    await g.talkTo('wd_server')
    await g.takeWarp('waterloo')
    check(Number((await flags()).wl_resumes) === 7, 'résumés: all three delivered')
    await g.takeWarp('wl_dorm', { run: true })
    await g.talkTo('wdm_coop')
    const s = await g.snap()
    check(!!s.flags.wl_resume_done && (s.bag.calibration_lens || 0) > 0, 'résumé errand reward: Calibration Lens and tokens')
    await g.takeWarp('waterloo')
    await g.takeWarp('wl_sugar', { run: true })
    await g.talkTo('ws_sugarer', { choice: pickBy(/^YES$/) })
    check(/forty litres|Forty litres|Sticky|Nothing like it/.test(texts()), 'the sugar shack: maple taffy on snow')
    await g.takeWarp('waterloo')
  })

  // ======================================================== the Wave Tower
  const blocksOf = (s) => { try { return JSON.parse(s.flags.gym6_f1_blocks || '[1,2,3,4,5,6,7,8]') } catch { return [1, 2, 3, 4, 5, 6, 7, 8] } }
  const first = (b) => (typeof b === 'number' ? b : Math.min(first(b[0]), first(b[1])))
  const HOME = { 5: [4, 5], 2: [6, 5], 7: [8, 5], 4: [10, 5], 1: [4, 8], 6: [6, 8], 3: [8, 8], 8: [10, 8] }
  async function blockAt(t, re) {
    const s = await g.snap()
    const extra = blocksOf(s).map((b) => ({ x: HOME[first(b)][0], y: HOME[first(b)][1] }))
    const [x, y] = HOME[t]
    const f = await g.approach(x, y, { extraBlock: extra })
    if (!f) throw new Error(`cannot reach block ${t}`)
    return g.interact({ choice: pickBy(re) })
  }
  async function fuse1(a, b) { await blockAt(a, /^PICK IT$/); await blockAt(b, /^PICK IT$/) }

  await seg('gym6_f1', async () => {
    await heal()
    g.handlers = { onText: shootOn(g, [[/Told you\. First\./, 'wl_yilong_door']]) }
    await g.takeWarp('gym6_lobby', { run: true })
    await idle()
    g.handlers = {}
    if ((await g.info()).map !== 'gym6_lobby') await g.takeWarp('gym6_lobby', { run: true })
    check(!!(await flags()).wl_yilong_met && /pending/.test(texts()), 'W-1: Yilong at the tower door, here first (posted it at 6:01), pending; a Big Patch')
    await musicIs((await g.snap()).music === 'gym_wave' ? 'gym_wave' : 'gym_tower', 'in the Wave Tower (gym_wave or its alias)')
    await g.talkTo('g6_guide')
    await g.takeWarp('gym6_f1')
    await idle()
    let s = await g.snap()
    check(!!s.flags.gym6_f1_mush && /blocky outline/.test(texts()), '2F: one layer takes all eight at once: a blocky outline, the door shut')
    await g.shot('f1_onelayer', '2F: one layer, all eight at once')
    // the wrong fuse: 1 and 5 stand side by side on the floor, but not in time: the fuser refuses (a jam)
    await fuse1(1, 5)
    s = await g.snap()
    check(Number(s.flags.gym6_f1_noise) >= 1 && /not in time/.test(texts()), '2F: 1 + 5 (not neighbours in time) jams the fuser')
    await g.shot('f1_apart', '2F: 1 + 5 jams')
    // a jam: a pair with a single
    await fuse1(1, 2)
    await fuse1(1, 3)
    check(Number((await flags()).gym6_f1_jam) >= 1, '2F: a pair and a single jam the fuser')
    await blockAt(1, /^SPLIT IT$/)
    // the tree
    for (const [a, b] of [[1, 2], [3, 4], [5, 6], [7, 8]]) await fuse1(a, b)
    await g.shot('f1_pairs', '2F: four clean pairs')
    await fuse1(1, 3)
    await fuse1(5, 7)
    await fuse1(1, 5)
    s = await g.snap()
    check(!!s.flags.gym6_f1 && /Three layers, two at a time: 100% right/.test(texts()), '2F solved: pairs, pairs of pairs, one clean wave (the tower\'s test: one layer 73%, the tree 100%)')
    await g.shot('f1_clean', '2F: the whole wave, clean')
    await fight('gym6_a', 'g6_ines')
    await toFloor('gym6_f2')
  })

  await seg('gym6_f2', async () => {
    await idle()
    if ((await g.snap()).info.map !== 'gym6_f2') await toFloor('gym6_f2')
    await g.shot('f2_start', '3F: plain stairs, 5 of 16 heard')
    await read(17, 4, /^YES$/)
    check(Number((await flags()).gym6_f2_fails) >= 1 && /hears 5 of 16/.test(texts()), '3F: LISTEN with plain stairs: 5 of 16')
    // a newcomer's first idea: the big skip at the bottom (8, 4, 2, 1). Every tile lights; the tree is combs
    await read(18, 10, /^SKIP 8 /)
    await read(18, 8, /^SKIP 4 /)
    await read(18, 6, /^SKIP 2 /)
    await read(17, 4, /^YES$/)
    check(!(await flags()).gym6_f2 && /In any order, 1 \+ 8 \+ 4 \+ 2 \+ 1 = 16/.test(texts()) && /a comb, not a run/.test(texts()), '3F: 8, 4, 2, 1 hears all 16 (any order does) but builds combs: the stairs stay shut')
    await g.shot('f2_reversed', '3F: stairs 8, 4, 2, 1: every tile lit, combs in red')
    await read(18, 10, /^SKIP 1 /)
    await read(18, 8, /^SKIP 2 /)
    await read(18, 6, /^SKIP 4 /)
    await read(18, 4, /^SKIP 8 /)
    await g.shot('f2_tree', '3F: stairs 1, 2, 4, 8')
    await read(17, 4, /^YES$/)
    check(!!(await flags()).gym6_f2 && /runs grow 2, 4, 8, 16/.test(texts()), '3F solved: 1, 2, 4, 8 hears all sixteen, in runs')
    await g.shot('f2_all', '3F: every tile lit')
    await fight('gym6_b', 'g6_oskar')
    await toFloor('gym6_f3')
  })

  await seg('gym6_f3', async () => {
    await idle()
    if ((await g.snap()).info.map !== 'gym6_f3') await toFloor('gym6_f3')
    await read(3, 9, /^GROUPS OF 4$/)
    check(/come out of the top|won’t start/.test(texts()), '3F machine A: a wrong setting does not run')
    await g.shot('f3_wrong', '4F: machine A, wrong groups')
    await read(3, 9, /^GROUPS OF 2$/)
    await read(3, 7, /^GROUPS OF 2$/)
    await read(3, 5, /^GROUPS OF 2$/)
    check(!!(await flags()).gym6_f3a, '4F machine A: pairs, pairs, pairs (8, 4, 2, 1)')
    await read(17, 5, /^GROUPS OF 4$/)
    check(/jams/.test(texts()), '4F machine B: 12, 6, 3 in groups of 4: a jam')
    await g.shot('f3_jam', '4F: machine B jams')
    await read(17, 5, /^GROUPS OF 3$/)
    check(!!(await flags()).gym6_f3, '4F machine B: 12, 6, 3, 1 (groups 2, 2, 3; 7 parts)')
    await g.shot('f3_done', '4F: both machines run')
    await fight('gym6_c', 'g6_rhea')
    await toFloor('gym6_f4')
  })

  /** Walk the gauntlet from the panel with the current wiring; returns true if it reached the end. */
  async function walkF4(dils) {
    const pred = predictions(dils)
    // onto the walkway (a press eaten by a closing text box is pressed again)
    // (the careful player may have walked out to heal on the way: come back to the floor first)
    for (let k = 0; k < 3 && !(await at(3, 12)); k++) {
      if ((await g.info()).map !== 'gym6_f4') await toFloor('gym6_f4')
      await go(3, 13)
      await step('up')
    }
    if (!(await at(3, 12))) return false
    const lane1 = (n) => 8 + NOTES.indexOf(n)
    const lane2 = (n) => 3 + NOTES.indexOf(n)
    await step('up') // (3,11): the first walkway lays note 0 (or the tower jams: back to the panel)
    if ((await g.info()).y >= 12) return false
    // each press must land where the floor says (in ?fast=1 a press can be eaten): pressed again until it does
    const fell = async () => { const s = await g.snap(); return s.info.map !== 'gym6_f4' || s.info.y >= 12 }
    const stepX = async (dir, x) => { for (let j = 0; j < 3 && (await g.info()).x !== x && !(await fell()); j++) await step(dir) }
    for (let k = 0; k < 16; k++) {
      const band = k < 8 ? 1 : 2
      const ly = band === 1 ? lane1(pred[k]) : lane2(pred[k])
      const noteX = band === 1 ? 4 + 2 * k : 18 - 2 * (k - 8)
      if (k === 8) {
        // band 1's last walkway (19) -> the landing (20) -> up to band 2's lanes
        await stepX('right', 20)
        for (let j = 0; j < 12 && (await g.info()).y !== ly; j++) await step((await g.info()).y > ly ? 'up' : 'down')
        await stepX('left', 19) // walkway 19 (band 2)
      }
      for (let j = 0; j < 8 && (await g.info()).y !== ly; j++) await step((await g.info()).y > ly ? 'up' : 'down')
      const dir = band === 1 ? 'right' : 'left'
      await stepX(dir, noteX) // onto the note
      if (await fell()) return false
      await stepX(dir, band === 1 ? noteX + 1 : noteX - 1) // the next walkway
    }
    return !!(await flags()).gym6_f4
  }
  /** A solved 5F has every lane laid (both ways): the pathfinder walks straight across to the stairs. */
  async function walkF4ToStairs() {
    const s = await g.snap()
    if (!s.flags.gym6_f4) return
    await go(3, 2)
    await g.takeWarp('gym6_top')
  }

  await seg('gym6_f4', async () => {
    await idle()
    await topUp(0.6)
    if ((await g.snap()).info.map !== 'gym6_f4') await toFloor('gym6_f4')
    // the panel's plaques, from the floor (a heal trip in between brings the player back first)
    const read = async (x, y, re) => { if ((await g.info()).map !== 'gym6_f4') await toFloor('gym6_f4'); return g.readAt(x, y, { choice: pickBy(re) }) }
    await g.shot('f4_start', '5F: the tape, the panel, the drop')
    const ok1 = await walkF4([1, 1, 1])
    let s = await g.snap()
    check(!ok1 && Number(s.flags.gym6_f4_fails) >= 1 && /The tile gives way/.test(texts()), '5F: a shallow tower (1, 1, 1) lays the wrong eighth tile; it gives way')
    // the big skip at the bottom: 4, 2, 1 jams before the first note (3F's rule: a comb)
    await read(5, 14, /^PAIR 4 APART/)
    await read(7, 14, /^PAIR 2 APART/)
    const okJam = await walkF4([4, 2, 1])
    check(!okJam && /jams before the first note/.test(texts()), '5F: 4, 2, 1 (big skip at the bottom) jams before the first note')
    await read(5, 14, /^PAIR 1 APART/)
    await read(9, 14, /^PAIR 4 APART/)
    await g.shot('f4_wired', '5F: wired 1, 2, 4')
    const ok2 = await walkF4([1, 2, 4])
    s = await g.snap()
    check(ok2 && !!s.flags.gym6_f4, '5F solved: 1, 2, 4 hears eight back; all sixteen notes hold')
    await g.shot('f4_done', '5F: the song, walked')
    // BUG-5: a solved floor is crossable both ways (every lane is laid): back to the panel, then up again
    await go(12, 13)
    check((await g.info()).map === 'gym6_f4' && await at(12, 13), '5F solved: walked back across to the panel')
    await go(3, 2)
    check(await at(3, 2), '5F solved: and across again to the stairs')
    await g.takeWarp('gym6_top')
  })

  await seg('gym6_hard', async () => {
    await toFloor('gym6_lobby')
    await g.takeWarp('gym6_hard')
    await idle()
    await read(28, 5, /^YES$/)
    check(Number((await flags()).gym6_hard_fails) >= 1, 'B1: 1, 2, 4 with fusers of three misses tones')
    await read(29, 7, /^SKIP 3$/)
    await read(29, 5, /^SKIP 9$/)
    await read(28, 5, /^YES$/)
    const s = await g.snap()
    check(!!s.flags.gym6_hard && (s.bag.checkpoint || 0) > 0, 'B1 hard mode: 1, 3, 9 hears all 27 (Checkpoint)')
    await g.shot('hard_done', 'B1: fusers of three, 1-3-9')
    await g.takeWarp('gym6_lobby')
  })

  await seg('gym6_leader', async () => {
    await heal()
    const have = (await g.snap()).bag.big_patch || 0
    if (have < 4) { await g.takeWarp('wl_mart', { run: true }); await require('./menu.cjs').buy(g, 'wlm_clerk', 'Big Patch', 4 - have); await g.takeWarp('waterloo') }
    await toFloor('gym6_lobby')
    await g.shot('lobby_lift', 'The lobby lift, open after 5F')
    await toFloor('gym6_top')
    check((await g.info()).map === 'gym6_top', 'L-5: the lobby lift runs to the top floor once 5F is solved')
    let lost = 0
    for (let k = 0; k < 4 && !(await flags()).badge_wave; k++) {
      if ((await g.snap()).info.map !== 'gym6_top') { await heal(); await toFloor('gym6_top') }
      g.handlers = {
        battle: async (b) => {
          const f = b.battle.view && b.battle.view.arena && b.battle.view.arena.field
          if (f && (f.player.level >= 1 || f.enemy.level >= 1)) g.sawFuse = true
          if (b.battle.phase === 'command' && !g.oordShot && f && (f.player.run >= 2 || f.enemy.run >= 2)) { g.oordShot = true; await g.shot('oord_battle', 'van den Oord: Receptive Field') }
          if (b.battle.phase === 'moves' && !g.oordMenuShot && f && f.enemy.run >= 1) { g.oordMenuShot = true; await g.shot('oord_moves', 'The move menu: KEEPS YOURS / BREAKS HIS') }
          return false
        },
        onText: shootOn(g, [[/fused into a pair/, 'oord_fused'], [/goes quiet to listen/, 'oord_quiet'], [/We called it WaveNet/, 'oord_wavenet']]),
        choice: async () => 0,
      }
      try {
        await g.talkTo('g6_oord')
        await idle()
      } catch (e) {
        // a menu hiccup in the battle UI (fast mode): note it, let the battle finish under the default policy
        g.note('P2', `van den Oord attempt ${k + 1}: ${e.message.split('\n')[0].slice(0, 80)}`)
        g.handlers = {}
        await idle().catch(() => {})
      }
      g.handlers = {}
      if (!(await flags()).badge_wave) {
        lost++
        // a leader-class fight (70-90% first try by design): a lost attempt is a warning; the badge check below still fails the run if he is never beaten
        g.note('WARN', `van den Oord lost on attempt ${k + 1} (in spec: 70-90% first try)`, { party: (await g.snap()).party.map((m) => [m.id, m.lv]) })
      }
    }
    const s = await g.snap()
    g.note('INFO', `van den Oord: ${lost ? `lost ${lost} first` : 'won first try'}; quiet turns used ${g.quiets || 0}; party ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
    check(!!s.flags.badge_wave && !!s.flags.nb_build_wavenet, 'Wave Badge, BUILD page 6 "Fusing context"', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    check(!!g.sawFuse, 'the arena fused hits into a pair (Receptive Field panel: a field at level 1+)')
    check((g.quiets || 0) >= 1, 'the sensible line: quiet turns (a status move or a patch) when three of his cells were lit', String(g.quiets || 0))
    // the plaque gag pays off: Yilong (pending) is in the lobby on his way up
    await toFloor('gym6_lobby')
    await g.talkTo('g6_yilong')
    await read(10, 8)
    check(/Freshly engraved/.test(texts()) && /3F: 1, 2, 4, 8/.test(texts()), 'the badge plaque: {player}, and Yilong (pending) on his way up')
  })

  // ======================================================== DILATE
  await seg('wl_dilate', async () => {
    await toTown()
    await g.talkTo('wl_oord_out', { walk: { run: true } })
    await g.talkTo('wl_ringer')
    await g.takeWarp('wl_tunnels', { run: true })
    await idle()
    await musicIs('ice_lake', 'AU-1: the steam tunnels play a dungeon theme (ice_lake), not the town theme')
    await g.press('SELECT')
    await idle()
    const lit = await g.page.evaluate(() => window.__llmmon.info().lightTiles)
    check(lit >= 3, 'DILATE in the dark tunnels: the light grows', String(lit))
    await g.shot('tunnels_dilate', 'The steam tunnels, DILATED')
    await g.approach(16, 2)
    await g.interact()
    const s = await g.snap()
    check((s.bag.iron_ring || 0) > 0, 'the Iron Ring, found in the light')
    await g.takeWarp('waterloo')
    await g.talkTo('wl_ringer')
    check(!!(await flags()).wl_ring_done, 'the Iron Ring returned (reward)')
  })
  g.defaultAction = baseAction
}
