// Stage 2a (CONTENT-S2A): the Gradient Gym and the Caltrain Line, with real key presses only
// (read-only hooks, like the rest of the full run). Runs after `soma_north` and ends with the
// end card at the Caltrain Line's south gate (save offered → g.endSave), before `save_reload`.
//
//   grind_gym1     (name kept for --until) NO grinding: a short walk through the Route 101 north grass
//                  (route_101_north, Lv6-9) for a second catch - at most a few wild battles - then heal + Mart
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

  /** waitIdle that survives the battle driver's occasional menu-timing hiccup (it just retries). */
  async function idle(h = g.handlers, timeout = 600000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        g.note('P3', `autopilot battle-menu hiccup, retrying: ${e.message.split('\n')[0].slice(0, 80)}`)
        await sleep(500)
      }
    }
  }

  /** Walk to (x, y) on the current map, letting sight trainers / wild battles / scripts play out. */
  async function go(x, y, opts = {}) {
    const ok = typeof x === 'function' ? x : (a, b) => a === x && b === y
    const start = (await g.snap()).info.map
    for (let i = 0; i < 12; i++) {
      const r = await g.walkTo(ok, { stopOnInterrupt: true, maxAttempts: 25, ...opts })
      await idle()
      const s = await g.snap()
      if ((r && r.mapChanged) || s.info.map !== start) return s // a warp, a white-out, a seam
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

  /**
   * A short walk through the route_101_north patch (x 28-31, rows 42-45) like a player looking for a
   * second LLMMON: catch the first wild that appears (run from the rest), stop after `maxBattles`
   * encounters. Not level-targeted: the level curve has to work without grinding (progression.test.ts).
   */
  async function catchWalk(maxBattles) {
    const t0 = Date.now()
    const first = g.encounters.length
    const caught = () => g.encounters.slice(first).some((e) => e.kind === 'wild' && e.outcome === 'catch')
    g.handlers = { planBattle: (sn) => (sn.battle.kind !== 'wild' ? 'win' : caught() ? 'run' : 'catch') }
    for (let laps = 0; laps < 80; laps++) {
      let s = await g.snap()
      if (caught() || g.encounters.length - first >= maxBattles || Date.now() - t0 > 15 * 60000) break
      if (s.info.map === 'center') { await healAtCenter(); s = await g.snap() }
      if (s.info.map !== 'overworld') { await g.takeWarp('overworld'); continue }
      const ring = [[28, 42], [31, 42], [31, 45], [28, 45]]
      const k = ring.findIndex(([x, y]) => x === s.info.x && y === s.info.y)
      const [tx, ty] = ring[(k + 1) % ring.length]
      await g.walkTo({ x: tx, y: ty }, { run: true, grassCost: 0, stopOnInterrupt: true, maxAttempts: 25 })
      await idle()
    }
    g.handlers = {}
    const s = await g.snap()
    const n = g.encounters.length - first
    console.log(`   route_101_north: ${n} wild battle(s), caught=${caught()}, party ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
    return { s, n, caught: caught() }
  }

  // ======================================================== level up for the gym
  await seg('grind_gym1', async () => {
    g.o.smart = true // read the chart, heal twice per battle (a player who has learned the basics)
    let s = await g.snap()
    if (s.info.map !== 'overworld') await g.takeWarp('overworld')
    const before = lvl(await g.snap())
    const r = await catchWalk(6)
    s = r.s
    check(r.caught, 'caught a second LLMMON in the Route 101 north grass', `${r.n} wild battle(s)`)
    check(r.n <= 6 && lvl(s) - before <= 1, 'no grinding before the gym (at most 6 wild battles, +1 level)', `Lv${before} → Lv${lvl(s)}`)
    g.levelAt = { ...(g.levelAt || {}), gym1: s.party.map((m) => [m.id, m.lv]) }
    g.note('INFO', `arrives at the Gradient Gym with ${JSON.stringify(g.levelAt.gym1)} (target: starter Lv10-11)`)
    await healAtCenter()
    // buy a few Patches for the gym and the line
    await g.takeWarp('mart', { run: true })
    let n = 0
    await g.talkTo('clerk', {
      choice: async (p, labels) => {
        const find = (re) => { const i = labels.findIndex((l) => re.test(l)); return i >= 0 ? i : labels.length - 1 }
        if (labels.includes('BUY')) return n++ ? find(/SEE YA/) : 0
        if (labels.includes('CANCEL')) return n > 1 ? find(/CANCEL/) : find(/^Patch/)
        if (labels.includes('YES')) { n++; return 0 }
        return 0
      },
      // as many Patches as the money allows, up to 5 (after a few white-outs the wallet can be thin)
      widget: async (sn) => { const k = Math.min(5, Math.floor((sn.money || 0) / 300)); for (let i = 1; i < k; i++) { await g.press('up'); await sleep(60) } await g.press('A') },
      onText: async (t) => { if (/enough money/i.test(t)) n = 2 },
    })
    await g.takeWarp('overworld')
  })

  // ======================================================== the Gradient Gym
  await seg('gym1_lobby', async () => {
    await go(12, 18, { run: true })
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

  // ---- gym logistics: a careful player walks out to heal between rooms (and after a white-out)
  const CHAIN = ['overworld', 'gym1', 'gym1_r1', 'gym1_r2', 'gym1_r3', 'gym1_hall']
  async function toGymRoom(room) {
    let s = await g.snap()
    if (s.info.map === 'center') { await g.takeWarp('overworld'); s = await g.snap() }
    if (s.info.map === 'overworld') await go(12, 18, { run: true })
    for (let k = 0; k < 8; k++) {
      s = await g.snap()
      const i = CHAIN.indexOf(s.info.map)
      if (s.info.map === room || i < 0) break
      await g.takeWarp(CHAIN[i + 1])
    }
  }
  async function healTrip(room) {
    for (let k = 0; k < 8; k++) {
      const s = await g.snap()
      const i = CHAIN.indexOf(s.info.map)
      if (i <= 0) break
      await g.takeWarp(CHAIN[i - 1])
    }
    await healAtCenter()
    await toGymRoom(room)
  }
  async function topUp(room, min = 0.65) {
    const s = await g.snap()
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (s.info.map !== room || hpFrac(s) < min || lead(s).hp <= 0 || top.hp < (top.max || top.hp) * 0.6) await healTrip(room)
  }
  /** Step into a gym trainer's sight line (x, y). A loss is a failed check; the run then heals and tries once more (no grinding). */
  async function roomTrainer(room, x, y, trainer, npc, what) {
    let s = await g.snap()
    for (let k = 0; k < 3 && !s.flags[`trainer_${trainer}_defeated`]; k++) {
      await topUp(room)
      await go(x, y)
      s = await g.snap()
      if (!s.flags[`trainer_${trainer}_defeated`] && s.info.map === room) { await g.talkTo(npc).catch(() => {}); await idle(); s = await g.snap() }
      if (k === 0) check(!!s.flags[`trainer_${trainer}_defeated`], `${what} beaten on the first try`, JSON.stringify(s.party.map((m) => [m.id, m.lv, m.hp])))
    }
    check(!!s.flags[`trainer_${trainer}_defeated`], `${what} battled and beaten`)
    await topUp(room)
    await g.talkTo(npc).catch(() => {}) // the hint line
  }

  await seg('gym1_r1', async () => {
    await g.shot('gym1_r1', 'Room 1: one node')
    await roomTrainer('gym1_r1', 7, 9, 'gym1_a', 'gym1_linnea', 'Linnea (room 1)')
    await g.readAt(3, 1, { onText: shotOnce([[/OUT = x/, 'gym1_board1']]) })
    await go(4, 7)
    check(await graphOut('g1') === 8, 'room 1 OUT starts at 8')
    await nudge('down', 4, 'gym1_r1_nudge')
    const s = await g.snap()
    check(!!s.flags.gym1_r1_solved && !!s.flags.gym1_r1_open && await graphOut('g1') === 0, 'room 1 solved (x nudged down to 0) and the gate latched open')
    await g.takeWarp('gym1_r2')
  })

  await seg('gym1_r2', async () => {
    await g.shot('gym1_r2', 'Room 2: the chain')
    await roomTrainer('gym1_r2', 7, 8, 'gym1_b', 'gym1_paul', 'Paul (room 2)')
    // walk BACK from OUT: read each node on the way (A on a node shows its value and gradient)
    for (const [x, y] of [[11, 6], [8, 6], [5, 6]]) { await go(x, y); await g.press('A'); await sleep(FAST ? 100 : 400); await idle() }
    await go(2, 6)
    check(await graphOut('g2') === -6, 'room 2 OUT starts at -6')
    await nudge('down', 3, 'gym1_r2_nudge')
    const s = await g.snap()
    check(!!s.flags.gym1_r2_open && await graphOut('g2') === 0, 'room 2 solved (a DOWN although OUT had to go up) and the gate opened')
    await g.takeWarp('gym1_r3')
  })

  await seg('gym1_r3', async () => {
    await g.shot('gym1_r3', 'Room 3: the branch')
    // Ronald watches column 9 (rows 3-9): fight him first, then the floor
    await roomTrainer('gym1_r3', 9, 9, 'gym1_c', 'gym1_ronald', 'Ronald (room 3)')
    await g.readAt(3, 1)
    await go(2, 6)
    await nudge('down', 1, 'gym1_r3_naive') // trust the top wire only: wrong way
    check(await graphOut('g3') === 4, 'room 3: the naive nudge made OUT worse (3 -> 4)')
    await go(1, 10) // red reset pad
    await sleep(FAST ? 300 : 900)
    check(await graphOut('g3') === 3, 'room 3 reset pad restored OUT to 3')
    await go(2, 6)
    await nudge('up', 3, 'gym1_r3_nudge')
    const s = await g.snap()
    check(!!s.flags.gym1_r3_open && await graphOut('g3') === 0, 'room 3 solved (sum of both paths: nudge UP) and the gate opened')
    await topUp('gym1_r3', 0.9)
    await g.takeWarp('gym1_hall')
  })

  await seg('gym1_leader', async () => {
    await g.shot('gym1_hall', 'Leader hall')
    let s = await g.snap()
    for (let attempt = 0; attempt < 4 && !s.flags.badge_gradient; attempt++) {
      if (s.info.map !== 'gym1_hall') {
        // white-out (already a failed check below): heal and walk back through the (open) rooms - no grinding
        if (s.info.map === 'center') await g.takeWarp('overworld')
        await healAtCenter()
        await toGymRoom('gym1_hall')
      }
      g.handlers = {
        onText: shotOnce([[/I’m Rumelhart/, 'gym1_rumelhart'], [/didn’t guess the answer/, 'gym1_rum_win'], [/received the Gradient Badge/, 'gym1_badge'],
          [/BACKPROP outside/, 'gym1_badge_skill'], [/my little hill/, 'gym1_yard'], [/one step, not the last/, 'gym1_rum_loss']]),
        battle: async (b) => { if (b.battle.phase === 'command' && !g.leaderShot) { g.leaderShot = true; await g.shot('gym1_leader_battle', 'Rumelhart battle (bg_gym)') } },
      }
      await g.talkTo('rumelhart').catch((e) => g.note('P3', 'leader talk: ' + e.message.slice(0, 80)))
      await idle()
      g.handlers = {}
      s = await g.snap()
    }
    const leaderBattle = g.encounters.filter((e) => e.kind === 'trainer' && e.map === 'gym1_hall')
    check(leaderBattle.length > 0 && leaderBattle[0].outcome === 'win', 'Rumelhart beaten on the first try', JSON.stringify(g.levelAt && g.levelAt.gym1))
    check(!!s.flags.badge_gradient, 'Gradient Badge received', `${leaderBattle.length} attempt(s)`)
    {
      const played = new Set(await g.page.evaluate(() => (window.__audioLog || []).filter((a) => a.k === 'playMusic').map((a) => a.id)))
      check(played.has('battle_leader') && played.has('leader_last'), 'Rumelhart: battle_leader, then leader_last for his last LLMMON', [...played].join(','))
    }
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
    await go(34, 31, { run: true })
    await g.talkTo('sn_gate_guard2', { onText: shotOnce([[/Go right ahead/, 'station_gate']]) })
    // the Backprop pocket above the lane (ledge at 38,29)
    await go(39, 30)
    await g.face('up')
    await g.press('up', 350) // BACKPROP: hop up onto (39,28), next to the item ball
    await idle()
    s = await g.snap()
    check(s.info.y === 28, 'BACKPROP hop up the lane ledge', `${s.info.x},${s.info.y}`)
    await g.face('left')
    await g.interact()
    s = await g.snap()
    check(!!s.flags.item_soma_ledge_orb, 'BACKPROP pocket by the station lane: Great Orb')
    await g.press('down', 350) // hop back down
    await idle()
  })

  // ======================================================== the Caltrain Line
  /** Back onto the line after a white-out (the Model Center has healed the team). */
  async function backToLine(healTrip = false) {
    let s = await g.snap()
    if (s.info.map === 'caltrain_line') return
    if (s.info.map === 'center') await g.takeWarp('overworld')
    await go(43, 31)
    await g.press('right', 450)
    await idle()
    s = await g.snap()
    if (!healTrip) check(false, 'no white-out on the Caltrain Line', `walked back (${s.info.map} ${s.info.x},${s.info.y})`)
  }
  /** A careful player walks back to the Bayshore Halt bench (free, any number of times) when the team is hurt. */
  async function restIfHurt(min = 0.5) {
    const s = await g.snap()
    if (s.info.map !== 'caltrain_line') return
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hpFrac(s) >= min && !s.party.some((m) => m.hp <= 0) && top.hp >= (top.max || top.hp) * 0.4) return
    const back = { x: s.info.x, y: s.info.y }
    g.healTrips = (g.healTrips || 0) + 1
    if (s.info.y >= 66) {
      await g.readAt(11, 68, { choice: async () => 0 }) // the Bayshore Halt bench
    } else {
      // north of the halt: back up the path and across the seam to the SoMa Model Center
      await go(0, 15)
      await g.press('left', 450)
      await g.page.waitForFunction(() => window.__llmmon.info().map === 'overworld', null, { timeout: 5000 }).catch(() => {})
      await idle()
      await healAtCenter()
      await backToLine(true)
    }
    await go(back.x, back.y)
  }
  /** Walk down the path to row y; after a white-out, come back and carry on (beaten trainers stay beaten). */
  async function lineGo(y) {
    for (let k = 0; k < 5; k++) {
      await backToLine()
      const s = await go(path(y))
      if (s.info.map === 'caltrain_line' && path(y)(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }

  await seg('caltrain_station', async () => {
    g.levelAt = { ...(g.levelAt || {}), caltrain: (await g.snap()).party.map((m) => [m.id, m.lv]) }
    g.note('INFO', `starts the Caltrain Line with ${JSON.stringify(g.levelAt.caltrain)}`)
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
    await lineGo(20)
    const s0 = await g.snap()
    check(s0.music === 'caltrain_line', 'music caltrain_line on the route', String(s0.music))
    await g.shot('cal_route_north', 'Caltrain Line north')
    await lineGo(24) // Dev (row 23)
    await restIfHurt()
    await lineGo(31) // Jo (row 30)
    const s = await g.snap()
    check(!!s.flags.trainer_caltrain_2_defeated, 'Commuter Dev beaten (speed)')
    check(!!s.flags.trainer_caltrain_3_defeated, 'Bike Car Rider Jo beaten (held items)')
  })

  await seg('caltrain_crossing', async () => {
    await lineGo(36)
    await g.walkTo(path(37), { stopOnInterrupt: true })
    await g.page.waitForFunction(() => window.__ptSnap().ui.dlg === 'waiting', null, { timeout: 8000 }).catch(() => {})
    await g.shot('cal_crossing_bells', 'Crossing: bells, booms down')
    for (let i = 0; i < 10; i++) { const s = await g.snap(); if (s.ui.dlg !== 'waiting' && s.ui.dlg !== 'typing') break; await g.press('A'); await sleep(FAST ? 120 : 600) }
    await g.frames('crossing_train', 10, 260)
    await g.waitIdle()
    const s = await g.snap()
    check(!!s.flags.cal_crossing_seen, 'level crossing: the train passed')
    await restIfHurt()
    await lineGo(45) // Hal (row 44)
    check(!!(await g.snap()).flags.trainer_caltrain_4_defeated, 'Conductor Hal beaten (status)')
  })

  await seg('caltrain_underpass', async () => {
    await lineGo(51)
    await g.shot('cal_underpass', 'Underpass')
    await restIfHurt()
    await lineGo(60) // Wen (row 56)
    check(!!(await g.snap()).flags.trainer_caltrain_5_defeated, 'Student Wen beaten (switching)')
  })

  await seg('caltrain_halt', async () => {
    await lineGo(66)
    await g.shot('cal_halt', 'Bayshore Halt')
    await g.readAt(11, 68, { choice: async () => 0 })
    const s = await g.snap()
    check(!!s.flags.cal_rested && hpFrac(s) > 0.99, 'Bayshore Halt bench healed the team')
    for (const id of ['cal_elder', 'cal_vc', 'cal_barista', 'cal_kid']) await g.talkTo(id).catch(() => {})
  })

  await seg('caltrain_south', async () => {
    // Max (78), Rosa (86), Theo (93); back to the bench between them when the team is hurt
    for (const y of [80, 88, 95]) { await lineGo(y); await restIfHurt() }
    const s = await g.snap()
    for (const [n, what] of [[6, 'Hacker Max (stat stages)'], [7, 'Commuter Rosa (same-type bonus)'], [8, 'Founder Theo (shared EXP)']]) {
      if (!s.flags[`trainer_caltrain_${n}_defeated`]) await g.talkTo({ 6: 'cal_max', 7: 'cal_rosa', 8: 'cal_theo' }[n]).catch(() => {})
      check(!!(await g.snap()).flags[`trainer_caltrain_${n}_defeated`], `${what} beaten`)
    }
    await g.shot('cal_south', 'Caltrain Line south')
  })

  await seg('caltrain_overfit', async () => {
    await restIfHurt(0.6)
    let s = await g.snap()
    g.levelAt = { ...(g.levelAt || {}), overfit: s.party.map((m) => [m.id, m.lv]) }
    for (let attempt = 0; attempt < 3 && !s.flags.cal_overfit_done; attempt++) {
      if (s.info.map !== 'caltrain_line') {
        // whited out at SoMa: walk back down the line (trainers are beaten; the bench heals)
        if (s.info.map === 'center') await g.takeWarp('overworld')
        await go(43, 31); await g.press('right', 450); await g.waitIdle()
        await lineGo(95)
      }
      g.handlers = { onText: shotOnce([[/twice as fast/, 'overfit_meet'], [/It never does that in testing/, 'overfit_baffled'], [/trains itself/, 'overfit_accelerate']]),
        battle: async (b) => { if (b.battle.phase === 'command' && !g.overfitShot) { g.overfitShot = true; await g.shot('overfit_battle', 'Team Overfit battle') } } }
      await g.walkTo(path(98), { stopOnInterrupt: true })
      await idle()
      g.handlers = {}
      s = await g.snap()
    }
    check(!!s.flags.trainer_overfit_grunt_1_defeated && !!s.flags.trainer_overfit_grunt_2_defeated, 'both Team Overfit agents beaten')
    {
      const fights = g.encounters.filter((e) => e.kind === 'trainer' && e.map === 'caltrain_line' && e.y >= 97)
      check(fights.length >= 2 && fights.slice(0, 2).every((e) => e.outcome === 'win'), 'both agents beaten on the first try', JSON.stringify(fights.map((e) => [e.foe && e.foe.name, e.foe && e.foe.lv, e.outcome])))
      const mine = Math.max(...(g.levelAt && g.levelAt.overfit ? g.levelAt.overfit.map((m) => m[1]) : [0]))
      const theirs = Math.max(0, ...fights.map((e) => (e.foe && e.foe.lv) || 0))
      g.note('INFO', `Team Overfit agents: their best Lv${theirs} vs your best Lv${mine} on arrival`)
    }
    check(!!s.flags.cal_overfit_done && !!s.flags.nb_safety_speeding_up, 'SAFETY page 3 "Speeding itself up" unlocked')
    const ob = g.encounters.filter((e) => e.kind === 'trainer' && e.y >= 97 && e.map === 'caltrain_line')
    console.log('   overfit foes', JSON.stringify(ob.map((e) => e.foe && [e.foe.name, e.foe.lv])), 'party', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
  })

  await seg('caltrain_end', async () => {
    const s = await g.snap()
    g.levelCurve = { party: s.party.map((m) => [m.id, m.lv]) }
    console.log('   leaving the line with', JSON.stringify(g.levelCurve))
    await g.readAt(13, 104, { walk: { avoid: new Set(['15,105', '16,105']) } })
    g.endSave = null
    g.endMusic = s.music
    const gateCard = g.map('caltrain_line').objectsOfType('trigger').some((t) => t.props.script === 'cal.south_gate')
    if (!gateCard) {
      // Menlo Park (CONTENT-S2B) owns the end card now: stop at the open gate; save_reload saves from the menu
      await go((a, b) => b === 105 && a >= 15 && a <= 16)
      const e = await g.snap()
      check(e.info.map === 'caltrain_line' && !e.info.npcs.some((n) => /gatekeeper/.test(n.id) && !n.hidden), 'Menlo Park gate open at the south end of the line')
      await g.shot('cal_menlo_gate', 'Menlo Park gate (open)')
      // the seam into menlo_park (its north road x 15..16, offset 0), both ways
      const seam = async (dir, want) => {
        await g.press(dir, 450)
        await g.page.waitForFunction((m) => window.__llmmon.info().map === m, want, { timeout: 5000 }).catch(() => {})
        await idle()
        return g.snap()
      }
      await go((a, b) => b === 111 && a >= 15 && a <= 16)
      let m = await seam('down', 'menlo_park')
      check(m.info.map === 'menlo_park', 'walked south across the seam into menlo_park', `${m.info.map} ${m.info.x},${m.info.y}`)
      await g.shot('menlo_seam', 'Into Menlo Park')
      await g.face('up')
      m = await seam('up', 'caltrain_line')
      // the held key can carry the player one more step up the path after the seam (fast mode)
      check(m.info.map === 'caltrain_line' && m.info.y >= 109, 'and back north onto the Caltrain Line', `${m.info.map} ${m.info.x},${m.info.y}`)
      await go((a, b) => b === 111 && a >= 15 && a <= 16)
      m = await seam('down', 'menlo_park')
      check(m.info.map === 'menlo_park', 'south again: stage 2b takes over in Menlo Park')
      await sleep(FAST ? 300 : 1000)
      g.endMusic = (await g.snap()).music // what save_reload expects after Continue
      return
    }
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
