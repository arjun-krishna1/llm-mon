// Stage 3b (CONTENT-S3B): Mountain View, the EVAL EXPO beat, the bike-share side quest, the
// Stream Tower (Gym 4) floor by floor through the real interactions (a deliberate wrong attempt on
// every floor), Ioffe, the badge, NORMALIZE at the footbridge and the seam into the Bay crossing.
//
//   mv_arrive    from Route 237's south edge (seamless), or a DEBUG start (`--from stage3b`):
//                mountain_view/north_gate with the party at the typical arrival levels
//   mv_eval      Tess pulls you into the EVAL EXPO (Scorewell's roadshow in the rented town hall);
//                leaving mid-demo is refused; the lamp goes off (its switch for GLM, the janitor for
//                the other starters): SHOWN with Proxy's pose frames: a head tilt, the back-view wipe
//                as the score ticks 100 -> 101%, asleep; the lamp comes back and Proxy answers at
//                once; SAFETY page 6; the lamp
//   mv_town      townsfolk, the Model Center (heal point), the museum's five exhibits, Jensen, the
//                EVAL light from FIELD (the jogger sprints while it is on), the Go club (Demis)
//   mv_bikes     the bike-share side quest: three strays ridden back, the Overclock Chip
//   mv_ren       Team Overfit's eval-tuned hound, fought with the light OFF (the real fight)
//   mv_trail     the creek trail trainers
//   gym4_f1      SATURATION: LEARN at x4 (dead), x1/4 (too dim), x1 (learns); Ayo wakes and battles
//   gym4_f2      DEPTH, with a prediction before every run (stand on the lamp you think lights last):
//                x0.8 fades at 4 (guess 3: right), x1.0 lights all five (the shutter), x1.0 at
//                twelve drifts and trips at 11 (Kaiming walks in), the halfway gauge on, x1.0 lights
//                all twelve (the stairs); Bo
//   gym4_f3      BATCH: a station with one stream (erased), three streams, stations at 2+6 (trip),
//                2+4 (through, batch check lit); Cy
//   gym4_hard    hard mode: out of turns, the reset pad, then 1 / fan-in on every gate (Heat Sink)
//   gym4_leader  Ioffe: badge, BUILD page 4
//   mv_after     Kaiming's NORMALIZE lesson at the footbridge, the far-bank item, the Bay crossing seam
'use strict'

module.exports = async function stage3b(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  const shotOnce = (pairs) => shootOn(g, pairs)
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')

  async function idle(h = g.handlers, timeout = 600000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        g.note('P3', `autopilot battle-menu hiccup, retrying: ${e.message.split('\n')[0].slice(0, 80)}`)
        await sleep(500)
      }
    }
  }
  async function go(x, y, opts = {}) {
    const ok = typeof x === 'function' ? x : (a, b) => a === x && b === y
    const start = (await g.snap()).info.map
    for (let i = 0; i < 12; i++) {
      const r = await g.walkTo(ok, { stopOnInterrupt: true, ...opts })
      await idle()
      const s = await g.snap()
      if (s.info.map !== start && (await g.recoverWhiteout(start))) continue // FIX-CHAIN: a white-out on the way
      if (r && r.mapChanged) return s
      if (ok(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }
  async function step(dir, n = 1, h) {
    for (let i = 0; i < n; i++) {
      await idle(h)
      const b = await g.info()
      for (let k = 0; k < 3; k++) {
        await g.press(dir, 130)
        await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 4000 }).catch(() => {})
        const a = await g.info()
        if (a.x !== b.x || a.y !== b.y || a.map !== b.map || a.busy) break
      }
      await idle(h)
    }
  }
  /** Answer a menu by label (regex); YES by default. */
  const pickBy = (re) => async (prompt, labels) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? 0 : i }
  const read = (x, y, re = /^YES$/) => g.readAt(x, y, { choice: pickBy(re) })
  const toTown = async () => {
    for (let i = 0; i < 8; i++) {
      const s = await g.snap()
      if (s.info.map === 'mountain_view') return
      const m = g.map(s.info.map)
      const out = m.objectsOfType('warp').find((w) => w.props.toMap === 'mountain_view')
      if (out) await g.takeWarp('mountain_view')
      else await g.takeWarp((w) => /gym4_lobby|gym4_f1|gym4_f2|gym4_f3/.test(w.props.toMap) && w.props.facing === 'down')
    }
  }
  const heal = async () => {
    await toTown()
    await g.takeWarp('mv_center', { run: true })
    await g.talkTo('mvc_nurse', { choice: async () => 0 })
    await g.takeWarp('mountain_view')
  }
  const FLOORS = ['gym4_lobby', 'gym4_f1', 'gym4_f2', 'gym4_f3', 'gym4_top']
  async function toFloor(room) {
    const s = await g.snap()
    if (!FLOORS.includes(s.info.map) && s.info.map !== 'gym4_hard') { await toTown(); await g.takeWarp('gym4_lobby', { run: true }) }
    if ((await g.snap()).info.map === 'gym4_hard') await g.takeWarp('gym4_lobby')
    for (let k = 0; k < 8; k++) {
      const cur = (await g.snap()).info.map
      if (cur === room) break
      if (cur === 'gym4_top' || FLOORS.indexOf(cur) > FLOORS.indexOf(room)) await g.takeWarp((w) => w.props.facing === 'down' && w.props.toMap !== 'mountain_view')
      else await g.takeWarp(FLOORS[FLOORS.indexOf(cur) + 1])
    }
  }
  async function topUp(min = 0.6) {
    const s = await g.snap()
    const room = s.info.map
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    // a careful player also heals when the strongest LLMMON is low (progression.ts: below 40-50%)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hp >= min && !s.party.some((m) => m.hp <= 0) && (!top.max || top.hp >= top.max * 0.5) && !(g.ppLow ? g.ppLow(s) : false)) return
    await heal()
    if (FLOORS.includes(room)) await toFloor(room)
  }
  const flags = async () => (await g.snap()).flags

  // ======================================================== arrival
  await seg('mv_arrive', async () => {
    let s = await g.snap()
    if (s.info.map === 'route_237') {
      g.chainedFromRoute = true
      await go((a, b) => b === 99 && (a === 19 || a === 20), { run: true })
      await g.press('down', 400)
      await idle()
    } else if (s.info.map !== 'mountain_view') {
      g.note('P3', 'stage3b entered Mountain View by DEBUG start (mountain_view/north_gate), party at the typical arrival levels')
      await g.goto('new=1&map=mountain_view&spawn=north_gate')
      await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') && !i.busy }, null, { timeout: 25000 })
      await g.page.evaluate((starter) => {
        const L = window.__llmmon
        L.state.party.length = 0
        L.giveMon(({ glm: 'glm_plus', gpt_5_5: 'gpt_5_5_thinking', claude_fable: 'claude_sonnet' })[starter] || starter, 27)
        L.giveMon('relu', 25) // the typical player's creek-trail catch (progression.test.ts)
        L.giveMon('gemma_4', 25)
        const f = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
          'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'cal_overfit_done', 'yard_cleared', 'campus_signed', 'campus_tour_done', 'proxy_unseen_test',
          'nb_safety_fluent_wrong', 'nb_safety_fast_uneven', 'nb_safety_speeding_up', 'nb_safety_passing', 'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings']
        for (const k of f) L.setFlag(k, true)
        L.setFlag('starter', starter)
        L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('patch', 4); L.giveItem('big_patch', 3); L.giveItem('great_orb', 3)
        L.state.money = 9000
        L.state.healPoint = { map: 'mountain_view', spawn: 'center_door' }
      }, g.o.starter || 'glm')
      await idle()
    }
    s = await g.snap()
    check(s.info.map === 'mountain_view', 'arrived in Mountain View', `${s.info.map} ${s.info.x},${s.info.y}`)
    await g.shot('mv_arrive', 'Mountain View, the north road')
    g.mvArrival = s.party.map((m) => [m.id, m.lv])
    g.note('INFO', `arrives in Mountain View with ${JSON.stringify(g.mvArrival)} (target: starter ~Lv26-28)`)
  })

  // ======================================================== the EVAL EXPO
  await seg('mv_eval', async () => {
    g.handlers = { onText: shotOnce([[/I need someone who isn’t on the payroll/, 'tess_arrival'], [/Fifty-one/, 'expo_lamp_on'], [/janitor has been eyeing/, 'expo_tess_hint']]) }
    // the arrival trigger is the road at row 4: from the Route 237 seam (row 0) that is a few steps in
    for (let k = 0; k < 6 && (await g.info()).map === 'mountain_view'; k++) await step('down')
    await idle()
    g.handlers = {}
    let s = await g.snap()
    check(s.info.map === 'mv_expo' && !!s.flags.mv_expo_started && !!s.flags.mv_expo_intro, 'Tess pulled the player into the EVAL EXPO on arrival; the demo opened')
    await g.shot('expo_hall', 'The EVAL EXPO: Proxy v19, the red lamp lit')
    // try to leave mid-demo: Tess asks you to stay
    await go(8, 8)
    await g.face('down')
    await step('down')
    s = await g.snap()
    check(s.info.map === 'mv_expo' && !s.flags.mv_eval_done, 'leaving mid-demo is refused (the beat cannot be skipped)', `${s.info.x},${s.info.y}`)
    const viaSwitch = (g.o.starter || 'glm') === 'glm'
    g.handlers = {
      onText: shotOnce([[/which is bigger: 0\.9/, 'expo_lamp_off'], [/a hundred and one/, 'expo_polish_101'], [/^\.\.\.$/, 'expo_nap'], [/Zero point nine is bigger/, 'expo_snap_back'], [/Tell me you saw that/, 'expo_tess_worried']]),
      choice: pickBy(/^YES$/),
    }
    if (viaSwitch) await read(11, 3)
    else await g.talkTo('ex_janitor', { choice: pickBy(/^YES$/) })
    await idle()
    g.handlers = {}
    s = await g.snap()
    const said = texts()
    check(!!s.flags.mv_eval_done, `the EVAL beat played (${viaSwitch ? 'the lamp switch' : 'the janitor'})`)
    check(/hundred and one/.test(said) && /Zero point nine is bigger/.test(said) && !/curls up|rubs the score screen|snaps upright/.test(said), 'lamp off: Proxy chased the score (101%) and ignored the question, shown not narrated; lamp on: answered at once')
    check(!(await g.page.evaluate(() => window.__llmmon.game.scene.getScene('Overworld').props.has('proxy_pose'))), 'Proxy pose prop cleared after the beat (the NPC is back)')
    check(!!s.flags.eval_lamp && !!s.flags.nb_safety_watched, 'Tess gave the spare EVAL lamp; SAFETY page 6 "Good when watched"')
    await g.shot('expo_after', 'After the beat: the lamp is back on')
    await g.takeWarp('mountain_view')
    check(!!(await g.snap()).info.npcs.find((n) => n.id === 'mv_ren' && !n.hidden), 'Overfit Ren is now on the plaza')
  })

  // ======================================================== town
  await seg('mv_town', async () => {
    await musicIs((await g.snap()).music === 'mountain_view' ? 'mountain_view' : 'menlo_park', 'in town (mountain_view or its alias)')
    for (const id of ['mv_elder', 'mv_commuter', 'mv_keeper', 'mv_truck']) await g.talkTo(id, { walk: { run: true }, choice: pickBy(/^DOUBLE$/) })
    await g.readAt(24, 24, { walk: { run: true } })
    await g.shot('mv_plaza', 'The tower plaza: the flooding fountain, the dry ones')
    await heal()
    check((await g.snap()).flags.mv_nurse_talk === true, 'Model Center: healed (heal point mv_center)')
    // a careful player stocks up for the tower (progression.test.ts: Big Patches from the Token Mart)
    await g.takeWarp('mv_mart', { run: true })
    const bought = await require('./menu.cjs').buy(g, 'mvm_clerk', 'Big Patch', 5)
    g.note('INFO', `bought ${bought} Big Patches in Mountain View (bag ${JSON.stringify((await g.snap()).bag.big_patch || 0)})`)
    await g.takeWarp('mountain_view')
    await g.talkTo('mv_jensen', { walk: { run: true } })
    // the museum
    await g.takeWarp('mv_museum', { run: true })
    await g.shot('museum', 'Museum of Computing')
    for (const [x, y] of [[2, 4], [6, 5], [10, 4], [12, 7], [15, 4]]) await read(x, y, /^NO$/)
    check(/Rosenblatt/.test(texts()) && /First actual case of bug/.test(texts()) && /Weizenbaum/.test(texts()), 'museum: the five exhibits read')
    await g.talkTo('mu_docent')
    await g.takeWarp('mountain_view')
    // the EVAL light from FIELD: the jogger only sprints while it is on
    const menu = require('./menu.cjs')
    const toggle = async () => {
      const s = await menu.openStart(g)
      await g.pick(s.ui.top.labels.indexOf('FIELD'), 'UI')
      const t = await menu.waitTop(g, (top) => top.cls === 'ListMenu' && top.labels.includes('EVAL LIGHT'))
      await g.pick(t.ui.top.labels.indexOf('EVAL LIGHT'), 'UI')
      await sleep(300)
      for (let i = 0; i < 4 && (await g.snap()).ui.top; i++) { await g.press('B'); await sleep(200) }
      await idle()
    }
    await toggle()
    check(await g.page.evaluate(() => !!window.__llmmon.state.evalLight), 'FIELD: EVAL LIGHT switched on')
    await g.shot('eval_hud', 'The EVAL lamp on the HUD')
    const said = await g.talkTo('mv_jogger', { walk: { run: true } })
    check(said.join(' ').includes('Forty laps'), 'the jogger sprints while the EVAL light is on', said.join(' | ').slice(0, 60))
    await toggle()
    const said2 = await g.talkTo('mv_jogger', { walk: { run: true } })
    check(!said2.join(' ').includes('Forty laps') && !(await g.page.evaluate(() => window.__llmmon.state.evalLight)), 'light off: back to "stretching"')
    // the Go club: Demis (gift; teaches Grounding to the Gemma)
    await g.takeWarp('mv_goclub', { run: true })
    await g.talkTo('gc_demis', { choice: pickBy(/^YES$|^CANCEL$/) })
    const s = await g.snap()
    check(!!s.flags.cameo_demis && (s.bag.great_orb || 0) >= 2, 'Demis Hassabis (Go club): Great Orbs')
    check(await g.page.evaluate(() => window.__llmmon.state.party.some((m) => m.moves.some((v) => v.id === 'grounding'))) || !s.party.some((m) => /gemma|gemini/.test(m.id)), 'Demis taught GROUNDING to the Google LLMMON')
    await g.takeWarp('mountain_view')
  })

  // ======================================================== the bike share
  await seg('mv_bikes', async () => {
    await g.talkTo('mv_bikeshare', { walk: { run: true } })
    for (const [x, y] of [[5, 15], [31, 17], [9, 41]]) {
      await read(x, y)
      await idle()
    }
    await g.shot('bike_dock', 'The bike dock, refilled')
    await g.talkTo('mv_bikeshare', { walk: { run: true } })
    const s = await g.snap()
    check(Number(s.flags.mv_bikes) === 7 && !!s.flags.mv_bike_reward && (s.bag.overclock_chip || 0) > 0, 'bike share: three bikes ridden back, Overclock Chip')
  })

  // ======================================================== Team Overfit: the eval-tuned hound
  await seg('mv_ren', async () => {
    await topUp(0.8)
    g.handlers = { choice: pickBy(/^YES$/) }
    await g.talkTo('mv_ren', { walk: { run: true }, choice: pickBy(/^YES$/) })
    await idle()
    g.handlers = {}
    const s = await g.snap()
    check(!!s.flags.trainer_mv_ren_defeated, 'Overfit Ren beaten with the EVAL light off (the real fight)')
    check(/That one wasn’t graded/.test(texts()), 'Ren: "it has never lost a graded match. That one wasn’t graded."')
  })

  // ======================================================== the creek trail
  await seg('mv_trail', async () => {
    await topUp(0.7)
    for (const id of ['mv_coder', 'mv_cyclist', 'mv_swimmer']) {
      for (let k = 0; k < 3 && !(await g.snap()).flags[`trainer_${id}_defeated`]; k++) {
        if (k === 1) check(false, `${id} beaten on the first try`)
        await topUp(0.8)
        await toTown() // a white-out leaves you in the Model Center
        await g.talkTo(id, { walk: { run: true } }).catch((e) => g.note('P2', `talkTo ${id}: ${e.message.slice(0, 80)}`))
        await idle()
      }
    }
    // S7C: the typical player's creek-trail ReLU (progression.test.ts STORY `catch` relu 25, 30% of the creek grass): without
    // it the autopilot met Ioffe with a bench of 17-18 (sim 25/19/19) and the GLM chain lost him first try
    if (g.o.evenLead || g.o.careful) {
      const r = await require('./menu.cjs').catchWalk(g, { map: 'mountain_view', rect: [4, 36, 35, 43], want: ['relu'], maxBattles: 8 }).catch((e) => ({ caught: false, n: 0, why: e.message.slice(0, 60) }))
      g.note('INFO', `creek catch walk: ${r.n} wild battle(s), ReLU caught=${r.caught}${r.why ? ' ' + r.why : ''}`)
      await toTown()
      await topUp(0.8)
    }
    const s = await g.snap()
    check(['mv_coder', 'mv_cyclist', 'mv_swimmer'].every((id) => s.flags[`trainer_${id}_defeated`]), 'creek trail trainers beaten')
    g.note('INFO', `before the Stream Tower: ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  })

  // ======================================================== the Stream Tower
  await seg('gym4_f1', async () => {
    await heal()
    await g.takeWarp('gym4_lobby', { run: true })
    await musicIs('gym_tower', 'in the Stream Tower (its own theme)')
    await g.talkTo('g4_kaiming')
    await g.takeWarp('gym4_f1')
    await idle()
    await g.shot('f1_saturated', '2F: x4, every gate pinned, G 0.0')
    await read(9, 3)
    let s = await g.snap()
    check(!s.flags.gym4_f1 && Number(s.flags.gym4_f1_dead) >= 1, 'LEARN at x4: nothing moves (every G is 0.0)')
    await read(2, 10, /^x1\/2$/)
    await g.shot('f1_trickle', '2F: x1/2, a thin stream')
    await read(9, 3)
    s = await g.snap()
    check(!s.flags.gym4_f1 && Number(s.flags.gym4_f1_dim) >= 1, 'LEARN at x1/2: every gate learns, but TOP is too dim')
    await read(2, 10, /^x1$/)
    await g.shot('f1_healthy', '2F: x1, gates mid-bar, G alive')
    await read(9, 3)
    s = await g.snap()
    check(!!s.flags.gym4_f1, '2F solved: LEARN at x1 (every gate learns, TOP 0.5)')
    await g.talkTo('g4_ada')
    await idle()
    check(!!(await flags()).trainer_gym4_a_defeated, 'Ace Ayo (woke up when the floor learned) beaten')
    await topUp()
    await g.takeWarp('gym4_f2')
  })

  await seg('gym4_f2', async () => {
    await idle()
    // a run: set the dial, then walk onto the lamp pad (row 8) you predict lights last and say YES
    // there (every other pad crossed on the way is answered NO)
    const LX = [4, 6, 8, 10, 12, 16, 18, 20, 22, 24, 26, 28]
    let padX = -1
    let dialWant = null
    // one chooser for the whole floor: a pad's "last lamp?" is YES only on the pad we mean (walking
    // across others on the way says NO); the dial picks dialWant; the gauge says YES
    const choose = async (prompt, labels) => {
      if (/last lamp/i.test(prompt)) {
        const i = await g.info()
        const yes = i.x === padX && i.y === 8
        return labels.findIndex((l) => (yes ? /^YES$/ : /^NO$/).test(l))
      }
      if (/GAIN DIAL/.test(prompt) && dialWant) { const k = labels.indexOf(dialWant); return k < 0 ? labels.length - 1 : k }
      const k = labels.findIndex((l) => /^YES$/.test(l))
      return k < 0 ? 0 : k
    }
    g.handlers = { choice: choose }
    async function runAt(dial, lamp) {
      if (dial) { dialWant = dial; await g.readAt(1, 9, { choice: choose }); await idle() }
      padX = LX[lamp - 1]
      await go(padX, 7)
      await step('down')
      await idle()
      padX = -1
    }
    await runAt('x0.8', 3)
    let s = await g.snap()
    check(Number(s.flags.gym4_f2_runs) >= 1 && Number(s.flags.gym4_f2_right) >= 1 && /trickle/.test(texts()), 'x0.8 at five layers: fades at layer 4 (predicted lamp 3: right)')
    await g.shot('f2_fade5', '3F: x0.8 fades by layer 4')
    await runAt('x1.0', 5)
    s = await g.snap()
    check(!!s.flags.gym4_f2a, 'x1.0 lights all five lamps: the shutter rolls up')
    await runAt(null, 12)
    s = await g.snap()
    check(!!s.flags.gym4_f2_drift12 && !!s.flags.gym4_f2_kaiming && !s.flags.gym4_f2 && /trips its breaker/.test(texts()), 'x1.0 at twelve layers drifts and trips; Kaiming walks in')
    await g.shot('f2_drift12', '3F: twelve layers at x1.0, tripped at 11')
    await g.readAt(17, 6, { choice: choose }) // the halfway gauge on the channel, from below
    await idle()
    s = await g.snap()
    check(!!s.flags.gym4_f2_gauge, 'the halfway gauge switched on')
    await runAt(null, 12)
    s = await g.snap()
    check(!!s.flags.gym4_f2, 'x1.0 + the halfway gauge: all twelve lamps lit, the stairs open')
    await g.shot('f2_all12', '3F: re-normalised halfway, all twelve lit')
    g.handlers = {}
    for (let k = 0; k < 3 && !(await flags()).trainer_gym4_b_defeated; k++) {
      await topUp()
      if ((await g.snap()).info.map !== 'gym4_f2') await toFloor('gym4_f2')
      await g.talkTo('g4_bo').catch(() => {})
      await idle()
    }
    for (let k = 0; k < 3 && (await g.snap()).info.map === 'gym4_f2'; k++) {
      await go((x, y) => y === 2 && (x === 29 || x === 30))
      await topUp()
      if ((await g.snap()).info.map === 'gym4_f2') await g.takeWarp('gym4_f3')
    }
    check(!!(await flags()).trainer_gym4_b_defeated, 'Ace Bo beaten')
  })

  await seg('gym4_f3', async () => {
    await idle()
    if ((await g.snap()).info.map !== 'gym4_f3') await toFloor('gym4_f3')
    await g.shot('f3_start', '4F: one stream trips the breaker by layer 4')
    await read(10, 7) // a station after layer 2, with one stream
    let s = await g.snap()
    check(!!s.flags.gym4_f3_erased, 'a station on a lone stream erases it (its average is itself)')
    await read(3, 10) // valve B
    await read(4, 10) // valve C
    await read(18, 7) // a station after layer 6: layers 3-6 trip
    s = await g.snap()
    check(!s.flags.gym4_f3, 'stations after 2 and 6: the batch still trips (too far apart)')
    await g.shot('f3_skewed', '4F: three streams, a station too far up')
    await read(18, 7) // take it out
    await read(14, 7) // after layer 4
    s = await g.snap()
    check(!!s.flags.gym4_f3, '4F solved: three streams, stations after layers 2 and 4, batch check lit')
    await g.shot('f3_tidy', '4F: tidy histograms, the batch through')
    for (let k = 0; k < 3 && !(await flags()).trainer_gym4_c_defeated; k++) {
      await topUp()
      if ((await g.snap()).info.map !== 'gym4_f3') await toFloor('gym4_f3')
      await g.talkTo('g4_cy').catch(() => {})
      await idle()
    }
    for (let k = 0; k < 3 && (await g.snap()).info.map === 'gym4_f3'; k++) {
      await topUp()
      await go((x, y) => y === 2 && (x === 23 || x === 24))
      if ((await g.snap()).info.map === 'gym4_f3') await g.takeWarp('gym4_top')
    }
    check(!!(await flags()).trainer_gym4_c_defeated, 'Scholar Cy beaten')
  })

  await seg('gym4_hard', async () => {
    await toFloor('gym4_lobby')
    await g.takeWarp('gym4_hard')
    await idle()
    await read(11, 6, /^x1\/2$/)
    await read(3, 6, /^x1$/)
    await read(11, 6, /^x1\/4$/)
    let s = await g.snap()
    check(!s.flags.gym4_hard && Number(s.flags.gym4_hard_turns) === 0, 'hard mode: three turns spent, gate B (one capped pipe) still wrong')
    await go(13, 8)
    await idle()
    await read(3, 6, /^x1$/)
    await read(7, 6, /^x1$/)
    await read(11, 6, /^x1\/4$/)
    s = await g.snap()
    check(!!s.flags.gym4_hard && (s.bag.heat_sink || 0) > 0, 'hard mode: 1 / flowing inlets on every gate (Heat Sink)')
    await g.shot('hard_done', 'B1 hard mode solved')
    await g.takeWarp('gym4_lobby')
  })

  await seg('gym4_leader', async () => {
    await heal()
    // top the Big Patches back up for the leader (the Token Mart is beside the tower)
    const have = (await g.snap()).bag.big_patch || 0
    if (have < 4) { await g.takeWarp('mv_mart', { run: true }); await require('./menu.cjs').buy(g, 'mvm_clerk', 'Big Patch', 4 - have); await g.takeWarp('mountain_view') }
    await toFloor('gym4_top')
    for (let k = 0; k < 4 && !(await flags()).badge_normal; k++) {
      await go(7, 3)
      await g.face('up')
      g.handlers = {
        battle: async (b) => { if (b.battle.phase === 'command' && !g.ioffeShot && b.battle.view && b.battle.view.turn >= 2) { g.ioffeShot = true; await g.shot('ioffe_battle', 'Ioffe: Normalization') } return false },
        onText: shotOnce([[/re-centred the batch/, 'ioffe_recentre'], [/batch normalization/, 'ioffe_lesson']]),
        choice: async () => 0,
      }
      await g.interact()
      await idle()
      g.handlers = {}
      const s = await g.snap()
      if (!s.flags.badge_normal) {
        check(false, 'Ioffe beaten on the first real attempt', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
        await heal()
        await toFloor('gym4_top')
      }
    }
    const s = await g.snap()
    check(!!s.flags.badge_normal && !!s.flags.nb_build_norm, 'Normal Badge, BUILD page 4 "Keeping signals alive"', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    g.note('INFO', `leaves the Stream Tower with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))} (target: starter ~Lv30-31)`)
  })

  // ======================================================== NORMALIZE and the way east
  await seg('mv_after', async () => {
    await toTown()
    // the last Token Mart before the Bay and SFO (no shop until Toronto): restock Big Patches
    const have = (await g.snap()).bag.big_patch || 0
    if (have < 6) {
      await g.takeWarp('mv_mart', { run: true })
      const n = await require('./menu.cjs').buy(g, 'mvm_clerk', 'Big Patch', 6 - have)
      g.note('INFO', `restocked ${n} Big Patches before the Bay crossing`)
      await g.takeWarp('mountain_view')
    }
    g.handlers = { onText: shotOnce([[/Face the water/, 'normalize_lesson']]) }
    // one walk (not go(): its retry loop would walk the player back off the raft)
    await g.walkTo((x, y) => x === 31 && (y === 19 || y === 20), { stopOnInterrupt: true, run: true })
    await idle()
    g.handlers = {}
    let s = await g.snap()
    check(!!s.flags.mv_normalize_done && s.info.x === 32 && (await g.page.evaluate(() => window.__llmmon.game.scene.getScene('Overworld').skills.rafting)), 'Kaiming’s NORMALIZE lesson: on the raft', `${s.info.x},${s.info.y}`)
    check((s.bag.skip_link || 0) > 0, 'Kaiming’s Skip Link')
    await g.shot('raft', 'On the raft across the creek')
    await step('right', 3)
    for (let k = 0; k < 4 && (await g.info()).y > 17; k++) await step('up')
    await g.face('up')
    await g.interact()
    s = await g.snap()
    check(!!s.flags.item_mv_far_bank, 'far-bank hidden item (only reachable with NORMALIZE)')
    await go(39, 19)
    await step('right')
    s = await g.snap()
    check(s.info.map === 'bay_crossing', 'seam: Mountain View east edge (y 19..20) into the Bay crossing', `${s.info.map} ${s.info.x},${s.info.y}`)
    await g.shot('bay_seam', 'Into the Bay crossing')
  })
}
