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
//   gym6_f1      fuse eight tones: the mush on arrival, a wrong fuse of strangers (1 + 5: noise), split,
//                the mixer, then pairs, pairs of pairs, the whole wave; Ines
//   gym6_f2      LISTEN with plain stairs (5 of 16), then 1/2/4/8 (16 of 16); Oskar
//   gym6_f3      machine A: one giant fuse (too many parts), groups of 4 (2 out), then 2/2/2; machine B:
//                12/6/3 jams, groups of 4 jams, then 3 (cost 7); Rhea
//   gym6_f4      walk with 1/1/1 (the eighth tile gives way), rewire 1/2/4, walk all sixteen
//   gym6_hard    listen with 1/2/4 (fails), then 1/3/9 (the Checkpoint)
//   gym6_leader  van den Oord: Receptive Field; the badge and BUILD page 6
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
      const cur = (await g.snap()).info.map
      if (cur === room) break
      if (FLOORS.indexOf(cur) > FLOORS.indexOf(room)) await g.takeWarp((w) => w.props.facing === 'down' && w.props.toMap !== 'waterloo')
      else if (cur === 'gym6_f4') { await walkF4ToStairs() } else await g.takeWarp(FLOORS[FLOORS.indexOf(cur) + 1])
    }
  }
  async function topUp(min = 0.7) {
    const s = await g.snap()
    const room = s.info.map
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hp >= min && !s.party.some((m) => m.hp <= 0) && (!top.max || top.hp >= top.max * 0.5)) return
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
        L.giveMon(({ glm: 'glm_plus', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' })[starter] || starter, 38)
        L.giveMon('relu', 30); L.giveMon('claude_haiku', 28); L.giveMon('llama_scout', 26)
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
    g.handlers = { onText: shootOn(g, [[/Six chairs/, 'wl_caterer_arrival'], [/Delegate route/, 'wl_bridge_closed']]) }
    await step('left')
    await idle()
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
    await g.takeWarp('gym6_lobby', { run: true })
    await musicIs((await g.snap()).music === 'gym_wave' ? 'gym_wave' : 'gym_tower', 'in the Wave Tower (gym_wave or its alias)')
    await g.talkTo('g6_guide')
    await g.takeWarp('gym6_f1')
    await idle()
    let s = await g.snap()
    check(!!s.flags.gym6_f1_mush && /a smear/.test(texts()), '2F: the mixer runs all eight at once: a smear, the door shut')
    await g.shot('f1_mush', '2F: all at once is mush')
    // the wrong fuse: 1 and 5 stand side by side on the floor, but not in time
    await fuse1(1, 5)
    s = await g.snap()
    check(Number(s.flags.gym6_f1_noise) >= 1 && /crackles with static/.test(texts()), '2F: fusing strangers (1 + 5) makes noise')
    await g.shot('f1_noise', '2F: 1 + 5, static on the screen')
    await blockAt(1, /^SPLIT IT$/)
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
    check(!!s.flags.gym6_f1, '2F solved: pairs, pairs of pairs, one clean wave')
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
    await read(18, 8, /^SKIP 2 /)
    await read(18, 6, /^SKIP 4 /)
    await read(18, 4, /^SKIP 8 /)
    await g.shot('f2_tree', '3F: stairs 1, 2, 4, 8')
    await read(17, 4, /^YES$/)
    check(!!(await flags()).gym6_f2, '3F solved: 1, 2, 4, 8 hears all sixteen')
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
    await go(3, 13)
    await step('up')
    if (!(await at(3, 12))) return false
    const lane1 = (n) => 8 + NOTES.indexOf(n)
    const lane2 = (n) => 3 + NOTES.indexOf(n)
    await step('up') // (3,11): the first walkway lays note 0
    for (let k = 0; k < 16; k++) {
      const band = k < 8 ? 1 : 2
      const ly = band === 1 ? lane1(pred[k]) : lane2(pred[k])
      if (k === 8) {
        // band 1's last walkway (19) -> the landing (20) -> up to band 2's lanes
        await step('right')
        for (let j = 0; j < 12 && (await g.info()).y !== ly; j++) await step((await g.info()).y > ly ? 'up' : 'down')
        await step('left') // walkway 19 (band 2)
      }
      for (let j = 0; j < 6 && (await g.info()).y !== ly; j++) await step((await g.info()).y > ly ? 'up' : 'down')
      const dir = band === 1 ? 'right' : 'left'
      await step(dir) // onto the note
      const s = await g.snap()
      if (s.info.map === 'gym6_f4' && s.info.y >= 12) return false // fell
      await step(dir) // the next walkway
    }
    return !!(await flags()).gym6_f4
  }
  async function walkF4ToStairs() {
    const s = await g.snap()
    if (!s.flags.gym6_f4) return
    if (s.info.y >= 12) await walkF4([1, 2, 4])
    await go(3, 2)
    await g.takeWarp('gym6_top')
  }

  await seg('gym6_f4', async () => {
    await idle()
    if ((await g.snap()).info.map !== 'gym6_f4') await toFloor('gym6_f4')
    await g.shot('f4_start', '5F: the tape, the panel, the drop')
    const ok1 = await walkF4([1, 1, 1])
    let s = await g.snap()
    check(!ok1 && Number(s.flags.gym6_f4_fails) >= 1 && /The tile gives way/.test(texts()), '5F: a shallow tower (1, 1, 1) lays the wrong eighth tile; it gives way')
    await read(7, 14, /^PAIR 2 APART/)
    await read(9, 14, /^PAIR 4 APART/)
    await read(5, 14, /^PAIR 1 APART/)
    await g.shot('f4_wired', '5F: wired 1, 2, 4')
    const ok2 = await walkF4([1, 2, 4])
    s = await g.snap()
    check(ok2 && !!s.flags.gym6_f4, '5F solved: 1, 2, 4 hears eight back; all sixteen notes hold')
    await g.shot('f4_done', '5F: the song, walked')
    // up the stairs (the way back over the band is the walk again): the top floor's mat leads to the lobby
    await go(3, 2)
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
    await toFloor('gym6_f4')
    await walkF4ToStairs()
    for (let k = 0; k < 4 && !(await flags()).badge_wave; k++) {
      if ((await g.snap()).info.map !== 'gym6_top') { await toFloor('gym6_f4'); await walkF4ToStairs() }
      g.handlers = {
        battle: async (b) => {
          const f = b.battle.view && b.battle.view.arena && b.battle.view.arena.field
          if (f && (f.player.level >= 1 || f.enemy.level >= 1)) g.sawFuse = true
          if (b.battle.phase === 'command' && !g.oordShot && f && (f.player.run >= 2 || f.enemy.run >= 2)) { g.oordShot = true; await g.shot('oord_battle', 'van den Oord: Receptive Field') }
          return false
        },
        onText: shootOn(g, [[/fused into a pair/, 'oord_fused'], [/We called it WaveNet/, 'oord_wavenet']]),
        choice: async () => 0,
      }
      await g.talkTo('g6_oord')
      await idle()
      g.handlers = {}
      if (!(await flags()).badge_wave) {
        check(false, 'van den Oord beaten on the first real attempt', JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv])))
        await heal()
      }
    }
    const s = await g.snap()
    check(!!s.flags.badge_wave && !!s.flags.nb_build_wavenet, 'Wave Badge, BUILD page 6 "Fusing context"', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    check(!!g.sawFuse, 'the arena fused hits into a pair (Receptive Field panel: a field at level 1+)')
  })

  // ======================================================== DILATE
  await seg('wl_dilate', async () => {
    await toTown()
    await g.talkTo('wl_oord_out', { walk: { run: true } })
    await g.talkTo('wl_ringer')
    await g.takeWarp('wl_tunnels', { run: true })
    await idle()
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
}
