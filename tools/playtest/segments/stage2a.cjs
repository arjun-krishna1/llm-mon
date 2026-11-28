// Stage 2a (CONTENT-S2A): the Gradient Gym and the Caltrain Line, with real key presses only
// (read-only hooks, like the rest of the full run). Runs after `soma_north` and ends with the
// end card at the Caltrain Line's south gate (save offered → g.endSave), before `save_reload`.
//
//   grind_gym1     Route 101 north grass (route_101_north, Lv6-9) until the lead is ready, Model Center heals
//   gym1_lobby     guide (+ free item), plaques
//   gym1_r1..r3    each room: the trainer's sight battle, then the graph solved by nudging inputs
//                  (r3: the naive direction first, the reset pad, then the right direction)
//   gym1_leader    Rumelhart (battle_leader, bg_gym), badge, BUILD page 1, the garden BACKPROP hop, Checkpoint
//   soma_badge     changed SoMa lines, Yilong, the station gate guard, a Backprop pocket item
//   caltrain_*     the seam into caltrain_line, station, trainers 1-8, the level crossing, Bayshore Halt
//                  bench, Team Overfit (SAFETY page 3), the end card
'use strict'

module.exports = async function stage2a(ctx) {
  const { g, seg, check, shootOn, FAST, sleep } = ctx
  const lead = (s) => s.party[0] || { lv: 0 }
  const lvl = (s) => Math.max(...s.party.map((m) => m.lv))
  const hpFrac = (s) => s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / Math.max(1, s.party.reduce((a, m) => a + (m.max || m.hp || 1), 0))
  const shotOnce = (pairs) => shootOn(g, pairs)

  /** Walk to (x, y) on the current map, letting sight trainers / wild battles / scripts play out. */
  async function go(x, y, opts = {}) {
    const ok = typeof x === 'function' ? x : (a, b) => a === x && b === y
    for (let i = 0; i < 12; i++) {
      const r = await g.walkTo(ok, { stopOnInterrupt: true, ...opts })
      await g.waitIdle(g.handlers, 600000)
      const s = await g.snap()
      if (r && r.mapChanged) return s
      if (ok(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }
  /** Path-column goal on the Caltrain Line (the walking path is two tiles wide: x 15..16). */
  const path = (y) => (a, b) => b === y && a >= 15 && a <= 16

  async function nudge(dir, n, name) {
    await g.press('A')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'Object' }, null, { timeout: 5000 })
    await sleep(FAST ? 100 : 700)
    if (name) await g.shot(name + '_open', 'Nudge bar open')
    for (let i = 0; i < n; i++) { await g.press(dir, 60); await sleep(FAST ? 80 : 450) }
    if (name) await g.shot(name, `Nudged ${dir} x${n}`)
    await g.press('A')
    await sleep(FAST ? 150 : 600)
    await g.waitIdle()
  }
  const graphOut = (gid) => g.page.evaluate((id) => {
    const ow = window.__llmmon.game.scene.getScene('Overworld')
    const gr = ow.puzzle && ow.puzzle.graph(id)
    return gr ? gr.value(gr.outputs()[0]) : null
  }, gid)

  async function healAtCenter() {
    let s = await g.snap()
    if (s.info.map !== 'overworld' && s.info.map !== 'center') return
    if (s.info.map === 'overworld') await g.takeWarp('center', { run: true })
    await g.talkTo('nurse', { choice: async () => 0 })
    await g.takeWarp('overworld')
    s = await g.snap()
    return s
  }

  /** Grind in the route_101_north patch (x 28-31, rows 42-45) until the strongest LLMMON reaches `target`. */
  async function grind(target, maxMin) {
    const t0 = Date.now()
    let battles = 0
    for (;;) {
      let s = await g.snap()
      if (lvl(s) >= target || Date.now() - t0 > maxMin * 60000) break
      if (s.info.map === 'center') { await healAtCenter(); s = await g.snap() }
      if (hpFrac(s) < 0.45 || lead(s).hp <= 0) { await healAtCenter(); s = await g.snap() }
      if (s.info.map !== 'overworld') { await g.takeWarp('overworld'); continue }
      const tx = (s.info.x === 28 && s.info.y === 43) ? 31 : 28
      const before = g.encounters.length
      await g.walkTo({ x: tx, y: 43 }, { run: true, grassCost: 0, stopOnInterrupt: true })
      await g.waitIdle(g.handlers, 300000)
      battles += g.encounters.length - before
    }
    const s = await g.snap()
    console.log(`   grind: ${battles} battles, party ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
    return s
  }

  // ======================================================== level up for the gym
  await seg('grind_gym1', async () => {
    g.o.smart = true // read the chart, heal twice per battle (a player who has learned the basics)
    let s = await g.snap()
    if (s.info.map !== 'overworld') await g.takeWarp('overworld')
    s = await grind(FAST ? 15 : 14, FAST ? 25 : 40)
    check(lvl(s) >= 13, 'grinding on Route 101 north reached Lv13+', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    await healAtCenter()
    // buy a few Patches for the gym and the line
    await g.takeWarp('mart', { run: true })
    let n = 0
    await g.talkTo('clerk', {
      choice: async (p, labels) => {
        if (labels.includes('BUY')) return n++ ? labels.indexOf('SEE YA') : 0
        if (labels.includes('CANCEL')) return n > 1 ? labels.indexOf('CANCEL') : labels.findIndex((l) => /^Patch/.test(l))
        if (labels.includes('YES')) { n++; return 0 }
        return 0
      },
      widget: async () => { for (let i = 0; i < 4; i++) { await g.press('up'); await sleep(60) } await g.press('A') },
    })
    await g.takeWarp('overworld')
  })

  // ======================================================== the Gradient Gym
  await seg('gym1_lobby', async () => {
    await g.walkTo({ x: 12, y: 18 }, { run: true })
    await g.shot('gym1_facade', 'Gradient Gym facade (open)')
    await g.takeWarp('gym1')
    await g.shot('gym1_lobby', 'Gym lobby')
    const before = await g.snap()
    await g.talkTo('gym1_guide', { onText: shotOnce([[/IN plates/, 'gym1_guide']]) })
    const s = await g.snap()
    check(!!s.flags.gym1_guide_item && (s.bag.big_patch || 0) > (before.bag.big_patch || 0), 'gym guide gave a Big Patch')
    await g.readAt(4, 8)
    await g.readAt(10, 8)
    check((await g.snap()).music === 'gym', 'music gym in the lobby')
    await g.takeWarp('gym1_r1')
  })

  await seg('gym1_r1', async () => {
    await g.shot('gym1_r1', 'Room 1: one node')
    await go(7, 9) // Linnea's sight line
    let s = await g.snap()
    check(!!s.flags.trainer_gym1_a_defeated, 'Linnea (room 1) battled and beaten')
    if (!s.flags.trainer_gym1_a_defeated) await g.talkTo('gym1_linnea')
    await g.readAt(3, 1, { onText: shotOnce([[/OUT = x/, 'gym1_board1']]) })
    await go(4, 7)
    check(await graphOut('g1') === 8, 'room 1 OUT starts at 8')
    await nudge('down', 4, 'gym1_r1_nudge')
    s = await g.snap()
    check(!!s.flags.gym1_r1_solved && !!s.flags.gym1_r1_open && await graphOut('g1') === 0, 'room 1 solved (x nudged down to 0) and the gate latched open')
    await g.takeWarp('gym1_r2')
  })

  await seg('gym1_r2', async () => {
    await g.shot('gym1_r2', 'Room 2: the chain')
    await go(7, 8) // Paul's sight line
    let s = await g.snap()
    check(!!s.flags.trainer_gym1_b_defeated, 'Paul (room 2) battled and beaten')
    if (!s.flags.trainer_gym1_b_defeated) await g.talkTo('gym1_paul')
    // walk BACK from OUT: read each node on the way (A on a node shows its value and gradient)
    for (const [x, y] of [[11, 6], [8, 6], [5, 6]]) { await go(x, y); await g.press('A'); await sleep(FAST ? 100 : 400); await g.waitIdle() }
    await go(2, 6)
    check(await graphOut('g2') === -6, 'room 2 OUT starts at -6')
    await nudge('down', 3, 'gym1_r2_nudge')
    s = await g.snap()
    check(!!s.flags.gym1_r2_open && await graphOut('g2') === 0, 'room 2 solved (a DOWN although OUT had to go up) and the gate opened')
    await g.takeWarp('gym1_r3')
  })

  await seg('gym1_r3', async () => {
    await g.shot('gym1_r3', 'Room 3: the branch')
    await g.readAt(3, 1)
    await go(2, 6)
    await nudge('down', 1, 'gym1_r3_naive') // trust the top wire only: wrong way
    check(await graphOut('g3') === 4, 'room 3: the naive nudge made OUT worse (3 -> 4)')
    await go(1, 10) // red reset pad
    await sleep(FAST ? 300 : 900)
    check(await graphOut('g3') === 3, 'room 3 reset pad restored OUT to 3')
    await go(2, 6)
    await nudge('up', 3, 'gym1_r3_nudge')
    let s = await g.snap()
    check(!!s.flags.gym1_r3_open && await graphOut('g3') === 0, 'room 3 solved (sum of both paths: nudge UP) and the gate opened')
    await go(12, 3) // crosses Ronald's line (column 9) on the way to the gate
    s = await g.snap()
    if (!s.flags.trainer_gym1_c_defeated) { await g.talkTo('gym1_ronald'); s = await g.snap() }
    check(!!s.flags.trainer_gym1_c_defeated, 'Ronald (room 3) battled and beaten')
    await g.talkTo('gym1_ronald')
    await g.takeWarp('gym1_hall')
  })

  await seg('gym1_leader', async () => {
    await g.shot('gym1_hall', 'Leader hall')
    let s = await g.snap()
    for (let attempt = 0; attempt < 4 && !s.flags.badge_gradient; attempt++) {
      if (s.info.map !== 'gym1_hall') {
        // white-out: heal, grind a little more, walk back through the (open) rooms
        if (s.info.map !== 'overworld' && s.info.map !== 'center') await g.takeWarp('overworld')
        await healAtCenter()
        await grind(lvl(await g.snap()) + 1, 6)
        await healAtCenter()
        await g.walkTo({ x: 12, y: 18 }, { run: true })
        for (const m of ['gym1', 'gym1_r1', 'gym1_r2', 'gym1_r3', 'gym1_hall']) await g.takeWarp(m)
      }
      g.handlers = {
        onText: shotOnce([[/I’m Rumelhart/, 'gym1_rumelhart'], [/didn’t guess the answer/, 'gym1_rum_win'], [/received the Gradient Badge/, 'gym1_badge'],
          [/BACKPROP outside/, 'gym1_badge_skill'], [/my little hill/, 'gym1_yard'], [/one step, not the last/, 'gym1_rum_loss']]),
        battle: async (b) => { if (b.battle.phase === 'command' && !g.leaderShot) { g.leaderShot = true; await g.shot('gym1_leader_battle', 'Rumelhart battle (bg_gym)') } },
      }
      await g.talkTo('rumelhart')
      await g.waitIdle(g.handlers, 600000)
      g.handlers = {}
      s = await g.snap()
    }
    const leaderBattle = g.encounters.filter((e) => e.kind === 'trainer' && e.map === 'gym1_hall')
    check(!!s.flags.badge_gradient, 'Gradient Badge received', `${leaderBattle.length} attempt(s)`)
    check(!!s.flags.nb_build_gradients, 'BUILD Notebook page 1 (Gradients) unlocked')
    check(s.info.map === 'gym1_yard', 'Rumelhart walked you out to the garden', s.info.map)
    // BACKPROP: hop UP the ledge (real key press)
    await g.frames('backprop_hop', 12, 60, () => g.press('up', 350))
    await g.waitIdle({ choice: async (p, labels) => { await g.shot('gym1_checkpoint_choice', 'Who holds the Checkpoint?'); return 0 } }, 120000)
    s = await g.snap()
    const held = await g.page.evaluate(() => window.__llmmon.state.party[0].heldItem || null)
    check(!!s.flags.gym1_backprop_done && s.info.y < 17, 'BACKPROP hop up the garden ledge', `${s.info.x},${s.info.y}`)
    check(held === 'checkpoint', 'the lead LLMMON holds the Checkpoint', String(held))
    await g.shot('gym1_after_hop', 'After the BACKPROP hop')
    // and back down (one-way down hop still works)
    await go(10, 18)
    await g.takeWarp('overworld')
  })

  await seg('soma_badge', async () => {
    await g.shot('soma_badge', 'SoMa after the badge')
    await g.readAt(13, 17)
    await g.talkTo('sn_girl', { walk: { run: true } })
    await g.talkTo('yilong', { walk: { run: true }, onText: shotOnce([[/an hour ago/, 'yilong_badge']]) })
    let s = await g.snap()
    check(!!s.flags.yilong_badge_line, 'Yilong claims he beat the gym an hour ago')
    await healAtCenter()
    await g.walkTo({ x: 34, y: 31 }, { run: true })
    await g.talkTo('sn_gate_guard2', { onText: shotOnce([[/Go right ahead/, 'station_gate']]) })
    // the Backprop pocket above the lane (ledge at 38,29)
    await go(38, 30)
    await g.press('up', 350)
    await g.waitIdle()
    await g.readAt(38, 28).catch(() => {})
    s = await g.snap()
    if (!s.flags.item_soma_ledge_orb) { await go(38, 28).catch(() => {}); s = await g.snap() }
    check(!!s.flags.item_soma_ledge_orb, 'BACKPROP pocket by the station lane: Great Orb')
    await go(38, 30)
  })

  // ======================================================== the Caltrain Line
  await seg('caltrain_station', async () => {
    await go(43, 31)
    await g.press('right', 450)
    await g.page.waitForFunction(() => window.__llmmon.info().map === 'caltrain_line', null, { timeout: 5000 }).catch(() => {})
    await g.waitIdle()
    let s = await g.snap()
    check(s.info.map === 'caltrain_line', 'walked across the seam into caltrain_line', `${s.info.map} ${s.info.x},${s.info.y}`)
    await sleep(FAST ? 200 : 900)
    s = await g.snap()
    check(s.music === 'station', 'music station at SoMa Station', String(s.music))
    await g.shot('cal_station', 'SoMa Station forecourt')
    await go(14, 15) // Priya's line (13, 14..16)
    s = await g.snap()
    if (!s.flags.trainer_caltrain_1_defeated) { await g.talkTo('cal_priya'); s = await g.snap() }
    check(!!s.flags.trainer_caltrain_1_defeated, 'Commuter Priya beaten (abilities)')
    await go(17, 9)
    await g.shot('cal_platform', 'Platform, parked train')
    await g.readAt(15, 7)
    await g.readAt(23, 9)
  })

  await seg('caltrain_north', async () => {
    await go(path(20))
    const s0 = await g.snap()
    check(s0.music === 'caltrain_line', 'music caltrain_line on the route', String(s0.music))
    await g.shot('cal_route_north', 'Caltrain Line north')
    await go(path(31)) // Dev (row 23), Jo (row 30)
    const s = await g.snap()
    check(!!s.flags.trainer_caltrain_2_defeated, 'Commuter Dev beaten (speed)')
    check(!!s.flags.trainer_caltrain_3_defeated, 'Bike Car Rider Jo beaten (held items)')
  })

  await seg('caltrain_crossing', async () => {
    await go(path(36))
    await g.walkTo(path(37), { stopOnInterrupt: true })
    await g.page.waitForFunction(() => window.__ptSnap().ui.dlg === 'waiting', null, { timeout: 8000 }).catch(() => {})
    await g.shot('cal_crossing_bells', 'Crossing: bells, booms down')
    for (let i = 0; i < 10; i++) { const s = await g.snap(); if (s.ui.dlg !== 'waiting' && s.ui.dlg !== 'typing') break; await g.press('A'); await sleep(FAST ? 120 : 600) }
    await g.frames('crossing_train', 10, 260)
    await g.waitIdle()
    const s = await g.snap()
    check(!!s.flags.cal_crossing_seen, 'level crossing: the train passed')
    await go(path(45)) // Hal (row 44)
    check(!!(await g.snap()).flags.trainer_caltrain_4_defeated, 'Conductor Hal beaten (status)')
  })

  await seg('caltrain_underpass', async () => {
    await go(path(51))
    await g.shot('cal_underpass', 'Underpass')
    await go(path(60)) // Wen (row 56)
    check(!!(await g.snap()).flags.trainer_caltrain_5_defeated, 'Student Wen beaten (switching)')
  })

  await seg('caltrain_halt', async () => {
    await go(path(66))
    await g.shot('cal_halt', 'Bayshore Halt')
    await g.readAt(11, 68, { choice: async () => 0 })
    const s = await g.snap()
    check(!!s.flags.cal_rested && hpFrac(s) > 0.99, 'Bayshore Halt bench healed the team')
    for (const id of ['cal_elder', 'cal_vc', 'cal_barista', 'cal_kid']) await g.talkTo(id).catch(() => {})
  })

  await seg('caltrain_south', async () => {
    await go(path(95)) // Max (78), Rosa (86), Theo (93)
    const s = await g.snap()
    for (const [n, what] of [[6, 'Hacker Max (stat stages)'], [7, 'Commuter Rosa (same-type bonus)'], [8, 'Founder Theo (shared EXP)']]) {
      if (!s.flags[`trainer_caltrain_${n}_defeated`]) await g.talkTo({ 6: 'cal_max', 7: 'cal_rosa', 8: 'cal_theo' }[n]).catch(() => {})
      check(!!(await g.snap()).flags[`trainer_caltrain_${n}_defeated`], `${what} beaten`)
    }
    await g.shot('cal_south', 'Caltrain Line south')
  })

  await seg('caltrain_overfit', async () => {
    let s = await g.snap()
    for (let attempt = 0; attempt < 3 && !s.flags.cal_overfit_done; attempt++) {
      if (s.info.map !== 'caltrain_line') {
        // whited out at SoMa: walk back down the line (trainers are beaten; the bench heals)
        if (s.info.map === 'center') await g.takeWarp('overworld')
        await go(43, 31); await g.press('right', 450); await g.waitIdle()
        await go(path(95))
      }
      g.handlers = { onText: shotOnce([[/twice as fast/, 'overfit_meet'], [/It never does that in testing/, 'overfit_baffled'], [/trains itself/, 'overfit_accelerate']]),
        battle: async (b) => { if (b.battle.phase === 'command' && !g.overfitShot) { g.overfitShot = true; await g.shot('overfit_battle', 'Team Overfit battle') } } }
      await g.walkTo(path(98), { stopOnInterrupt: true })
      await g.waitIdle(g.handlers, 600000)
      g.handlers = {}
      s = await g.snap()
    }
    check(!!s.flags.trainer_overfit_grunt_1_defeated && !!s.flags.trainer_overfit_grunt_2_defeated, 'both Team Overfit agents beaten')
    check(!!s.flags.cal_overfit_done && !!s.flags.nb_safety_speeding_up, 'SAFETY page 3 "Speeding itself up" unlocked')
    const ob = g.encounters.filter((e) => e.kind === 'trainer' && e.y >= 97 && e.map === 'caltrain_line')
    console.log('   overfit foes', JSON.stringify(ob.map((e) => e.foe && [e.foe.name, e.foe.lv])), 'party', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
  })

  await seg('caltrain_end', async () => {
    const s = await g.snap()
    g.levelCurve = { party: s.party.map((m) => [m.id, m.lv]) }
    console.log('   leaving the line with', JSON.stringify(g.levelCurve))
    await g.readAt(13, 104)
    g.endSave = null
    g.endMusic = s.music
    await g.walkTo((a, b) => b === 105 && a >= 15 && a <= 16, { stopOnInterrupt: true })
    await g.waitIdle({ choice: async () => { g.endSave = await g.snap(); return 0 }, onText: shotOnce([[/opens in the next build/, 'cal_end_line']]) }, 30000).catch(() => {})
    await sleep(FAST ? 300 : 1500)
    await g.shot('end_card', 'End card')
    await sleep(FAST ? 500 : 9000)
    await g.shot('end_credits', 'End credits roll')
    for (let i = 0; i < 60; i++) {
      const t = await g.page.evaluate(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title)
      if (t === 'press') break
      await g.press('A')
      await sleep(3000)
    }
    await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
    const e = await g.snap()
    check(!!e.flags.cal_end_card, 'end card at the Caltrain Line south gate, back at the title')
  })
}
