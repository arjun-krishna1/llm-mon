// Stage 2a (CONTENT-S2A): the Gradient Gym and the Caltrain Line, with real key presses only
// (read-only hooks, like the rest of the full run). Runs after `soma_north` and ends with the
// end card at the Caltrain Line's south gate (save offered → g.endSave), before `save_reload`.
//
//   grind_gym1     (name kept for --until) NO grinding: a short walk through the Route 101 north grass
//                  (route_101_north, Lv6-8) for a second catch - at most a few wild battles - then heal + Mart
//   gym1_lobby     guide (+ free item), plaques
//   gym1_r1..r3    each room: the trainer's sight battle, then the floor played the real way: walk back
//                  from LOSS over every plate (gradients revealed, branch shares added), read the
//                  revealed G and take ONE step against its sign, repeat (r1: one deliberate
//                  wrong step first; r3: a careless try that spends the 3-step budget, the reset
//                  pad, then the solve; the hard-mode room off the hall with the biggest-|G| rule)
//   gym1_leader    Rumelhart (battle_leader, bg_gym), badge, BUILD page 1, the garden BACKPROP hop, Checkpoint
//   soma_badge     changed SoMa lines, Yilong, the station gate guard, a Backprop pocket item
//   caltrain_*     the seam into caltrain_line, station, the six route trainers (talked to: several are
//                  avoidable by sight line), the signal pocket, the level crossing, the sidings, Bayshore
//                  Halt bench, the ledge field (shortcut hops + the BACKPROP shelf), Kai's Hound v1.1
//   caltrain_yard  the Scorewell rail yard: practice shed (answer key), test shed (Kai's Hound v1.4,
//                  SAFETY page 3, crates onto the real plates), data shed (Bree, Yilong, Admin Tally)
//   caltrain_end   the opened yard gate, the seam into Menlo Park and back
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
      if (s.info.map !== start && (await g.recoverWhiteout(start))) continue // FIX-CHAIN: a white-out on the way
      if ((r && r.mapChanged) || s.info.map !== start) return s // a warp, a white-out, a seam
      if (ok(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }
  /** Path-column goal on the Caltrain Line (the walking path is two tiles wide: x 15..16). */
  const path = (y) => (a, b) => b === y && a >= 15 && a <= 16

  // ---- the graph floor (gradMode walk), read-only: what the floor shows (values, LOSS, revealed G's)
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
    return { loss: gr.value(gr.lossNode()), G, V, steps: (pm.S.counters || {})[id + '_steps'], solved: !!(pm.S.solved || {})[id], partial: { ...(pm.S.collected || {}) } }
  }, gid)
  const graphLoss = async (gid) => (await floor(gid) || {}).loss
  /** The backward pass: walk onto each plate in order (LOSS first). */
  async function walkBack(pts, name) {
    for (const [x, y] of pts) { await go(x, y); await sleep(FAST ? 60 : 300) }
    if (name) await g.shot(name, 'Backward pass walked: gradients revealed')
  }
  /** Stand on an input, A, one step UP/DOWN (the bar closes itself). Returns the LOSS before/after. */
  async function stepLever(gid, x, y, dir, name) {
    await go(x, y)
    const before = await graphLoss(gid)
    await g.press('A')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'Object' }, null, { timeout: 5000 })
    await sleep(FAST ? 100 : 600)
    if (name) await g.shot(name, `Step bar: ${dir}`)
    await g.press(dir, 60)
    await sleep(FAST ? 150 : 600)
    await g.waitIdle()
    return { before, after: await graphLoss(gid) }
  }
  /**
   * Forward / backward / step until LOSS is 0: walk back, then step the lever whose revealed G is
   * biggest (and can move), against its sign. `levers`: { nodeId: [x, y, min, max] }.
   */
  async function descend(gid, back, levers, maxIter = 8, shotName) {
    for (let k = 0; k < maxIter; k++) {
      let f = await floor(gid)
      if (f.solved) return true
      await walkBack(back, k === 0 && shotName ? shotName + '_back' : null)
      f = await floor(gid)
      const opts = Object.entries(levers).filter(([id, [, , lo, hi]]) => f.G[id] !== undefined && f.G[id] !== 0 && (f.G[id] > 0 ? f.V[id] > lo : f.V[id] < hi))
      if (!opts.length) { check(false, `${gid}: a lever with a known gradient after the backward pass`, JSON.stringify(f)); return false }
      opts.sort((a, b) => Math.abs(f.G[b[0]]) - Math.abs(f.G[a[0]]))
      const [id, [x, y]] = opts[0]
      const r = await stepLever(gid, x, y, f.G[id] > 0 ? 'down' : 'up', k === 0 && shotName ? shotName + '_step' : null)
      if (!(r.after < r.before)) check(false, `${gid}: stepping against G lowered LOSS`, `${id} G${f.G[id]} ${r.before} -> ${r.after}`)
    }
    return (await floor(gid)).solved
  }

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
    // S7C: a player whose Route 101 throws all missed (seed 7 Claude: five orbs on one Mistral) buys Prompt Orbs at the
    // Token Mart before walking the grass for a catch (the shop says so) instead of fighting the walk out
    {
      const sb = await g.snap()
      const have = (sb.bag.prompt_orb || 0) + (sb.bag.great_orb || 0)
      if (have < 4 && sb.money >= 200) {
        await g.takeWarp('mart', { run: true })
        const n = await require('./menu.cjs').buy(g, 'clerk', 'Prompt Orb', Math.min(4 - have, Math.floor(sb.money / 200))).catch(() => 0)
        g.note('INFO', `out of Prompt Orbs before the catch walk: bought ${n} at the Token Mart`)
        await g.takeWarp('overworld')
      }
    }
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
    await g.talkTo('gym1_guide', { onText: shotOnce([[/LOSS meter/, 'gym1_guide']]) })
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
    if (s.info.map !== room || hpFrac(s) < min || lead(s).hp <= 0 || top.hp < (top.max || top.hp) * 0.6 || (g.ppLow ? g.ppLow(s) : false)) await healTrip(room)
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
    await g.readAt(3, 1, { onText: shotOnce([[/LOSS = OUT/, 'gym1_board1']]) })
    check(await graphLoss('r1') === 16, 'room 1 LOSS starts at 16')
    // the lever is locked before the backward pass
    await go(3, 6)
    await g.press('A')
    await g.waitIdle()
    check(!(await floor('r1')).G.r1x && (await graphLoss('r1')) === 16, 'room 1: x cannot be stepped before its gradient is fetched')
    const BACK1 = [[10, 6], [6, 6], [3, 6]]
    await walkBack(BACK1, 'gym1_r1_back')
    const f1 = await floor('r1')
    check(f1.G.r1L === 1 && f1.G.r1m === 8 && f1.G.r1x === 16, 'room 1 backward pass: LOSS 1, × 8, x 16 (chain rule on foot)', JSON.stringify(f1.G))
    // a deliberate wrong step (G is +, step UP): LOSS climbs, every gradient goes stale
    const w = await stepLever('r1', 3, 6, 'up', 'gym1_r1_wrong')
    const f2 = await floor('r1')
    check(w.after > w.before && !Object.keys(f2.G).length, 'room 1: stepping with the gradient raises LOSS and hides the stale gradients', `${w.before} -> ${w.after}`)
    await descend('r1', BACK1, { r1x: [3, 6, -4, 4] })
    const s = await g.snap()
    check(!!s.flags.gym1_r1_solved && !!s.flags.gym1_r1_open && await graphLoss('r1') === 0, 'room 1 solved (walk back, step against G, repeat) and the gate latched open')
    await g.takeWarp('gym1_r2')
  })

  await seg('gym1_r2', async () => {
    await g.shot('gym1_r2', 'Room 2: the chain')
    await roomTrainer('gym1_r2', 7, 8, 'gym1_b', 'gym1_paul', 'Paul (room 2)')
    await g.readAt(3, 1)
    check(await graphLoss('r2') === 25, 'room 2 LOSS starts at 25')
    const BACK2 = [[11, 6], [8, 6], [5, 6], [2, 4], [5, 6], [2, 8]]
    await walkBack(BACK2, 'gym1_r2_back')
    const f = await floor('r2')
    check(f.V.r2s > 0 && f.G.r2a < 0 && f.G.r2w > 0, 'room 2: OUT is too big, yet a\'s gradient is negative (the chain flips the sign through w)', JSON.stringify(f.G))
    await descend('r2', BACK2, { r2a: [2, 4, 0, 3], r2w: [2, 8, -3, -1] }, 8, 'gym1_r2')
    const s = await g.snap()
    check(!!s.flags.gym1_r2_open && await graphLoss('r2') === 0, 'room 2 solved (two levers, re-walked after every step) and the gate opened')
    await g.takeWarp('gym1_r3')
  })

  await seg('gym1_r3', async () => {
    await g.shot('gym1_r3', 'Room 3: the branch')
    // Ronald watches column 9 (rows 3-9): fight him first, then the floor
    await roomTrainer('gym1_r3', 9, 9, 'gym1_c', 'gym1_ronald', 'Ronald (room 3)')
    await g.readAt(3, 1)
    check(await graphLoss('r3') === 36, 'room 3 LOSS starts at 36')
    // the top road only: x shows a partial share and its lever stays locked
    await walkBack([[12, 6], [9, 6], [5, 3], [2, 6]])
    let f = await floor('r3')
    check(f.G.r3x === undefined && (f.partial.r3x || []).length === 1, 'room 3: one road walked, x holds one share and stays locked', JSON.stringify(f.partial))
    await walkBack([[5, 9], [2, 6]], 'gym1_r3_sum')
    f = await floor('r3')
    check(f.G.r3x === 24, 'room 3: both roads walked, x adds -24 + 48 = +24', JSON.stringify(f.G))
    // careless: x the way the top road said (up), then rule steps: the 3-step budget runs out
    await stepLever('r3', 2, 6, 'up', 'gym1_r3_wrong')
    const BACK3 = [[12, 6], [9, 6], [7, 6], [6, 6], [5, 3], [2, 6], [5, 9], [2, 6]]
    await descend('r3', BACK3, { r3x: [2, 6, -1, 5], r3y: [6, 6, -3, 3] }, 2)
    f = await floor('r3')
    check(f.steps === 0 && !f.solved && !!(await g.snap()).flags.gym1_fails_r3, 'room 3: one wrong step and the budget runs out (LOSS > 0)', JSON.stringify({ loss: f.loss, steps: f.steps }))
    await g.shot('gym1_r3_budget_out', 'Out of steps')
    await go(1, 10) // red reset pad: room and budget back
    await sleep(FAST ? 300 : 900)
    f = await floor('r3')
    check(f.loss === 36 && f.steps === 3, 'room 3 reset pad restored LOSS 36 and 3 steps')
    await descend('r3', BACK3, { r3x: [2, 6, -1, 5], r3y: [6, 6, -3, 3] }, 3, 'gym1_r3')
    const s = await g.snap()
    check(!!s.flags.gym1_r3_open && await graphLoss('r3') === 0, 'room 3 solved in 3 steps (summed branch gradient) and the gate opened')
    await topUp('gym1_r3', 0.9)
    await g.takeWarp('gym1_hall')
  })

  await seg('gym1_leader', async () => {
    await g.shot('gym1_hall', 'Leader hall')
    // the optional hard-mode room: three levers, two steps, biggest |G| first
    await g.takeWarp('gym1_r4')
    await g.readAt(3, 1)
    await descend('r4', [[12, 6], [9, 6], [5, 3], [2, 3], [5, 6], [2, 6], [2, 9]], { r4a: [2, 3, 0, 4], r4b: [2, 6, -3, 3], r4c: [2, 9, -3, 3] }, 2, 'gym1_r4')
    {
      const s4 = await g.snap()
      check(!!s4.flags.gym1_r4_solved && (s4.bag.calibration_lens || 0) > 0, 'hard mode solved in 2 steps (biggest |G| first): Calibration Lens')
    }
    await g.takeWarp('gym1_hall')
    let s = await g.snap()
    for (let attempt = 0; attempt < 4 && !s.flags.badge_gradient; attempt++) {
      if (s.info.map !== 'gym1_hall') {
        // white-out (already a failed check below): heal and walk back through the (open) rooms - no grinding
        if (s.info.map === 'center') await g.takeWarp('overworld')
        await healAtCenter()
        await toGymRoom('gym1_hall')
      }
      g.handlers = {
        onText: shotOnce([[/I’m Rumelhart/, 'gym1_rumelhart'], [/hardly gave me a step/, 'gym1_rum_win'], [/received the Gradient Badge/, 'gym1_badge'],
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

  // ======================================================== the Caltrain Line (re-laid: bends, pockets, ledges, the rail yard)
  /** One tile in `dir` with a real key press (turns first if needed); waits for scripts to settle. */
  async function step(dir, n = 1) {
    for (let i = 0; i < n; i++) {
      await idle()
      const b = await g.info()
      for (let k = 0; k < 3; k++) {
        await g.press(dir, 130)
        await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 4000 }).catch(() => {})
        const a = await g.info()
        if (a.x !== b.x || a.y !== b.y || a.map !== b.map || a.busy) break
      }
      await idle()
    }
  }
  const STEP = { L: 'left', R: 'right', U: 'up', D: 'down' }
  /** Push-puzzle moves, one real key press per letter (L R U D). */
  async function keys(seq) { for (const c of seq) await step(STEP[c]) }
  /** Back onto the line after a white-out (the heal point is the SoMa Model Center or the Bayshore Halt bench). */
  async function backToLine(healTrip = false) {
    let s = await g.snap()
    if (s.info.map === 'caltrain_line') return
    if (/^yard_/.test(s.info.map)) return
    if (s.info.map === 'center') await g.takeWarp('overworld')
    await go(43, 31)
    await g.press('right', 450)
    await idle()
    s = await g.snap()
    if (!healTrip) check(false, 'no white-out on the Caltrain Line', `walked back (${s.info.map} ${s.info.x},${s.info.y})`)
  }
  /** A careful player walks back to the Bayshore Halt bench (or the SoMa Model Center north of it) when the team is hurt. */
  async function restIfHurt(min = 0.5) {
    const s = await g.snap()
    if (s.info.map !== 'caltrain_line') return
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hpFrac(s) >= min && !s.party.some((m) => m.hp <= 0) && top.hp >= (top.max || top.hp) * 0.4) return
    const back = { x: s.info.x, y: s.info.y }
    g.healTrips = (g.healTrips || 0) + 1
    if (s.info.y >= 62) {
      await g.readAt(11, 68, { choice: async () => 0 }) // the Bayshore Halt bench
    } else {
      await go(0, 15)
      await g.press('left', 450)
      await g.page.waitForFunction(() => window.__llmmon.info().map === 'overworld', null, { timeout: 5000 }).catch(() => {})
      await idle()
      await healAtCenter()
      await backToLine(true)
    }
    await go(back.x, back.y)
  }
  /** Fight a route trainer by talking to it (several are avoidable by sight line; a typical player still fights them). */
  async function fight(npc, trainer, what) {
    for (let k = 0; k < 3; k++) {
      await backToLine()
      if ((await g.snap()).flags[`trainer_${trainer}_defeated`]) break
      await restIfHurt()
      await g.talkTo(npc, { choice: async () => 0 }).catch(() => {})
      await idle()
    }
    check(!!(await g.snap()).flags[`trainer_${trainer}_defeated`], `${what} beaten`)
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
    await fight('cal_priya', 'caltrain_1', 'Commuter Priya (late for an interview)')
    await go(17, 9)
    await g.shot('cal_platform', 'Platform, parked train')
    await g.readAt(15, 7)
    await g.readAt(23, 14, { onText: shotOnce([[/PROXY v3/, 'cal_poster_v3']]) })
  })

  await seg('caltrain_north', async () => {
    await go(16, 24)
    const s0 = await g.snap()
    check(s0.music === 'caltrain_line', 'music caltrain_line on the route', String(s0.music))
    await g.shot('cal_route_north', 'Caltrain Line north: the path bends')
    // S7C: the typical player's Caltrain catch (progression.test.ts STORY `catch` Lv12 on the line): without it the GPT
    // chain met the bike car with a bench of 7 and 7 (sim 12/11) and whited out to its Markov Chain
    if (g.o.evenLead || g.o.careful) {
      const r = await require('./menu.cjs').catchWalk(g, { map: 'caltrain_line', rect: [0, 19, 43, 40], want: ['n_gram', 'markov_chain', 'softmax', 'gpt_5_4_mini', 'mistral_small'], maxBattles: 4 }).catch((e) => ({ caught: false, n: 0, why: e.message.slice(0, 60) }))
      g.note('INFO', `Caltrain catch walk: ${r.n} wild battle(s), caught=${r.caught}${r.why ? ' ' + r.why : ''}; party ${JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv]))}`)
      await restIfHurt()
      await go(16, 24)
    }
    await fight('cal_dev', 'caltrain_2', 'Commuter Dev (bike car)')
    await fight('cal_jo', 'caltrain_3', 'Bike Car Rider Jo (held items)')
    // the signal pocket over the stile at (30,27)
    await go(33, 27)
    await g.shot('cal_signal_pocket', 'The signal pocket')
    await g.talkTo('cal_spotter').catch(() => {})
    await go(36, 21); await g.face('up'); await g.interact()
    check(!!(await g.snap()).flags.item_cal_prompt_orbs, 'signal pocket item ball (Prompt Orbs)')
    await restIfHurt()
  })

  await seg('caltrain_crossing', async () => {
    await go(19, 37)
    await g.walkTo((a, b) => b === 38 && a >= 19 && a <= 20, { stopOnInterrupt: true })
    await g.page.waitForFunction(() => window.__ptSnap().ui.dlg === 'waiting', null, { timeout: 8000 }).catch(() => {})
    await g.shot('cal_crossing_bells', 'Crossing: bells, booms down')
    for (let i = 0; i < 10; i++) { const s = await g.snap(); if (s.ui.dlg !== 'waiting' && s.ui.dlg !== 'typing') break; await g.press('A'); await sleep(FAST ? 120 : 600) }
    await g.frames('crossing_train', 10, 260)
    await g.waitIdle()
    const s = await g.snap()
    check(!!s.flags.cal_crossing_seen, 'level crossing: the train passed')
    await g.readAt(23, 42, { onText: shotOnce([[/PROXY v5/, 'cal_poster_v5']]) })
  })

  await seg('caltrain_underpass', async () => {
    await fight('cal_hal', 'caltrain_4', 'Conductor Hal in the sidings pocket (status)')
    await go(27, 51)
    await g.shot('cal_underpass', 'Underpass')
    await fight('cal_wen', 'caltrain_5', 'Student Wen (switching)')
  })

  await seg('caltrain_halt', async () => {
    await go(16, 66)
    await g.shot('cal_halt', 'Bayshore Halt')
    await g.readAt(11, 68, { choice: async () => 0 })
    const s = await g.snap()
    check(!!s.flags.cal_rested && hpFrac(s) > 0.99, 'Bayshore Halt bench healed the team')
    check(s.healPoint ? s.healPoint.map === 'caltrain_line' : true, 'the bench is the heal point now')
    for (const id of ['cal_elder', 'cal_vc', 'cal_barista', 'cal_kid']) await g.talkTo(id).catch(() => {})
    await g.readAt(22, 68, { onText: shotOnce([[/PROXY v8/, 'cal_poster_v8']]) })
  })

  await seg('caltrain_south', async () => {
    // the ledge field: hop down the shortcut (two ledges), then the founder on the long loop
    await go(15, 83)
    await step('down')
    let s = await g.snap()
    check(s.info.y === 85, 'hopped down ledge row 84 (shortcut)', `${s.info.x},${s.info.y}`)
    await go(15, 87)
    await step('down')
    s = await g.snap()
    check(s.info.y === 89, 'hopped down ledge row 88', `${s.info.x},${s.info.y}`)
    // the shelf: only a BACKPROP hop up from row 89 reaches it
    await go(9, 89)
    await step('up')
    s = await g.snap()
    check(s.info.x === 9 && s.info.y === 87, 'BACKPROP hop up into the shelf', `${s.info.x},${s.info.y}`)
    await g.face('up'); await g.interact()            // the hidden Great Orb at (9,86)
    await step('up'); await step('right')               // (10,86), below the item ball at (10,85)
    await g.face('up'); await g.interact()
    s = await g.snap()
    check(!!s.flags.item_cal_shelf_berry && !!s.flags.item_cal_shelf_orb, 'the shelf: a Debug Berry and a hidden Great Orb')
    await step('left'); await step('down'); await step('down')
    await g.shot('cal_south', 'The ledge field')
    await fight('cal_theo', 'caltrain_8', 'Founder Theo (pitching mid-battle)')
    await restIfHurt(0.7)
  })

  await seg('caltrain_overfit', async () => {
    let s = await g.snap()
    g.levelAt = { ...(g.levelAt || {}), overfit: s.party.map((m) => [m.id, m.lv]) }
    for (let attempt = 0; attempt < 3 && !s.flags.cal_kai_done; attempt++) {
      await backToLine(attempt > 0)
      await restIfHurt(0.7)
      g.handlers = { onText: shotOnce([[/Hound v1\.1/, 'overfit_meet'], [/after launch/, 'overfit_after_launch']]),
        battle: async (b) => { if (b.battle.phase === 'command' && !g.overfitShot) { g.overfitShot = true; await g.shot('overfit_battle', 'Kai: Hound v1.1') } } }
      await go(16, 93)
      await g.walkTo((a, b) => b === 94, { stopOnInterrupt: true })
      await idle()
      g.handlers = {}
      s = await g.snap()
    }
    check(!!s.flags.trainer_overfit_grunt_1_defeated && !!s.flags.cal_kai_done, 'Kai (Hound v1.1) beaten; the agents went into the yard')
    await g.readAt(11, 97, { onText: shotOnce([[/PROXY v11/, 'cal_poster_v11']]) })
    await go(15, 99)
    await step('down')
    s = await g.snap()
    check(s.info.y === 99, 'the yard gate blocks the line', `${s.info.x},${s.info.y}`)
    await g.talkTo('cal_yard_staff')
    await restIfHurt(0.9)
  })

  /**
   * INTEG-S4: the yard's sheds are fought back to back (Lin, Kai's retrained hound, Sol, Bree, Tally). A careful player
   * patches up first (progression.ts patchUp) and walks back to the halt bench when someone has fainted, the team is
   * below half or the strongest is below half (the white-outs here were the autopilot fighting on with a spent team).
   */
  async function yardReady(who) {
    const map = (await g.snap()).info.map
    const q = await g.snap()
    if (q.party.some((m) => m.hp > 0 && m.hp < m.max * 0.6)) await require('./menu.cjs').useMedicine(g, { sleep, FAST, min: 0.6, keep: 0 }).catch((e) => g.note('P3', `yard: useMedicine: ${e.message.slice(0, 80)}`))
    const r = await g.snap()
    const frac = r.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / r.party.reduce((a, m) => a + m.max, 0)
    const top = r.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    // (not from the data shed: its way back out is the yard's south gate, shut until Tally falls; medicine only there)
    if (map !== 'yard_office' && (r.party.some((m) => m.hp <= 0) || frac < 0.5 || top.hp < top.max * 0.5 || (g.ppLow ? g.ppLow(r) : false))) {
      // the Bayshore Halt bench (a sign, not a nurse: Game.healAtPoint only knows nurses) is the yard's rest point
      const T = require('../lib/travel.cjs')
      g.recovering = true
      try {
        await T.travel(g, 'caltrain_line', { puzzle: true })
        await g.readAt(11, 68, { choice: async () => 0 })
        await idle()
        await T.travel(g, map, { puzzle: true })
      } catch (e) {
        g.note('P3', `yard: bench trip: ${e.message.slice(0, 80)}`)
        // never leave the walk stranded in another shed: back to where this check started
        if ((await g.snap()).info.map !== map) await T.travel(g, map, { puzzle: true }).catch((e2) => g.note('P3', `yard: back to ${map}: ${e2.message.slice(0, 60)}`))
      } finally { g.recovering = false }
      const a = await g.snap()
      g.note('INFO', `yard: rested at the halt bench before ${who}: ${a.party.every((m) => m.hp >= m.max) ? 'healed' : 'not healed'} (${a.info.map})`)
    }
  }

  await seg('caltrain_yard', async () => {
    // practice shed: Lin, then the answer key works (5 pushes)
    await yardReady('the yard')
    await g.takeWarp('yard_shed')
    let s = await g.snap()
    check(s.info.map === 'yard_shed', 'into the practice shed', String(s.music))
    await g.shot('yard_practice', 'Practice shed')
    await g.readAt(6, 10).catch(() => {})
    await step('up')
    await yardReady('Lin')
    await g.talkTo('yd_lin')
    await idle()
    check(!!(await g.snap()).flags.trainer_overfit_yard_1_defeated, 'Agent Lin beaten')
    await go(7, 9)
    await keys('LLUUULUULLDLDRURRDRRRDURRRUURRDRDL')
    s = await g.snap()
    check(!!s.flags.yard_practice_open, 'practice shed: the answer key works (5 pushes)', `${s.info.x},${s.info.y}`)
    // the map pathfinder does not know where the crates are now: walk to the gate by hand
    await keys('ULLDLLUUL')
    // INTEG-S4: Kai's hound is retrained on your last battle with a move super effective on your starter, right after
    // Lin: a careful player patches the starter up first (it is the one switched in to take the first hit)
    await require('./menu.cjs').useMedicine(g, { sleep, FAST, min: 0.85, keep: 0 }).catch((e) => g.note('P3', `yard: useMedicine: ${e.message.slice(0, 80)}`))
    g.handlers = { onText: shotOnce([[/Hound v1\.4/, 'yard_kai_v14']]), battle: async (b) => { if (b.battle.phase === 'command' && !g.kaiShot) { g.kaiShot = true; await g.shot('yard_kai_battle', 'Kai: Hound v1.4, retrained on your battle') } } }
    await step('up'); await step('up')
    await idle()
    g.handlers = {}
    s = await g.snap()
    check(s.info.map === 'yard_test' && !!s.flags.yard_kai_done, 'test shed: Kai’s retrained Hound v1.4 beaten', s.info.map)
    check(!!s.flags.nb_safety_speeding_up, 'SAFETY page 3 "Speeding itself up" unlocked')
    {
      const k = g.encounters.filter((e) => e.map === 'yard_test').map((e) => e.foe && `${e.foe.name} Lv${e.foe.lv}`)
      g.note('INFO', `retrained hound: ${JSON.stringify(k)}`)
    }
    await g.shot('yard_test', 'Test shed: crates on the painted X’s, gate shut')
    // INTEG-S4: Sol waits to be talked to, right after Kai's retrained hound. A careful player patches up first
    // (progression.ts patchUp), and walks back to the halt bench when someone has fainted (the white-out here was
    // the autopilot talking to Sol with a fainted lead and a spent team, not a game bug)
    await yardReady('Sol')
    await g.talkTo('yd_sol')
    await idle()
    check(!!(await g.snap()).flags.trainer_overfit_yard_2_defeated, 'Agent Sol beaten')
    await go(7, 9)
    await keys('LLUUULULLDRRRDRUUDRRRRURRDLLLDLUU')
    s = await g.snap()
    check(!!s.flags.yard_test_open, 'test shed solved by putting crates on the real plates (10 pushes)', `${s.info.x},${s.info.y}`)
    await g.shot('yard_test_open', 'Test shed: the gate opens')
    await keys('ULU')
    await step('up'); await step('up')
    s = await g.snap()
    check(s.info.map === 'yard_office', 'into the data shed', s.info.map)
    await yardReady('Bree')
    await go(7, 4)
    await idle({ choice: async () => 0 })
    check(!!(await g.snap()).flags.trainer_overfit_grunt_2_defeated, 'Agent Bree beaten')
    await go(7, 4)
    await g.face('down')
    g.handlers = { choice: async () => 0, onText: shotOnce([[/Meet the Team/, 'yard_yilong'], [/numbers go up/, 'yard_tally']]) }
    for (let k = 0; k < 3 && !(await g.snap()).flags.trainer_overfit_admin_defeated; k++) {
      s = await g.snap()
      if (s.info.map !== 'yard_office') { check(false, 'Admin Tally beaten on the first try'); break }
      await g.interact()
      await idle()
    }
    g.handlers = {}
    s = await g.snap()
    check(!!s.flags.trainer_overfit_admin_defeated && !!s.flags.yard_cleared && (s.bag.red_team_report || 0) > 0, 'Admin Tally beaten: Red Team Report, the yard is cleared')
    check(!!s.flags.yard_yilong, 'Yilong dropped in (live-heal, Big Patch)')
    if (s.info.map === 'yard_office') {
      await g.talkTo('yd_engineer', { choice: async (p, l) => l.length - 1 }).catch(() => {})
      await g.takeWarp('caltrain_line')
    }
    s = await g.snap()
    check(s.info.map === 'caltrain_line' && s.info.y >= 111, 'out of the data shed, south of the yard gate', `${s.info.map} ${s.info.x},${s.info.y}`)
  })

  await seg('caltrain_end', async () => {
    let s = await g.snap()
    g.levelCurve = { party: s.party.map((m) => [m.id, m.lv]) }
    console.log('   leaving the line with', JSON.stringify(g.levelCurve))
    // the yard gate is open from this side now
    await go(15, 101)
    await step('up')
    s = await g.snap()
    check(s.info.y <= 100, 'yard gate open after the yard', `${s.info.x},${s.info.y}`)
    await g.readAt(13, 115)
    g.endSave = null
    g.endMusic = s.music
    const seam = async (dir, want) => {
      await g.press(dir, 450)
      await g.page.waitForFunction((m) => window.__llmmon.info().map === m, want, { timeout: 5000 }).catch(() => {})
      await idle()
      return g.snap()
    }
    await go((a, b) => b === 123 && a >= 15 && a <= 16)
    let m = await seam('down', 'menlo_park')
    check(m.info.map === 'menlo_park', 'walked south across the seam into menlo_park', `${m.info.map} ${m.info.x},${m.info.y}`)
    await g.shot('menlo_seam', 'Into Menlo Park')
    await g.face('up')
    m = await seam('up', 'caltrain_line')
    check(m.info.map === 'caltrain_line' && m.info.y >= 121, 'and back north onto the Caltrain Line', `${m.info.map} ${m.info.x},${m.info.y}`)
    await go((a, b) => b === 123 && a >= 15 && a <= 16)
    m = await seam('down', 'menlo_park')
    check(m.info.map === 'menlo_park', 'south again: stage 2b takes over in Menlo Park')
    await sleep(FAST ? 300 : 1000)
    g.endMusic = (await g.snap()).music // what save_reload expects after Continue
  })
}
