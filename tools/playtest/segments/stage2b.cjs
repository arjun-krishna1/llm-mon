// Stage 2b (CONTENT-S2B): Menlo Park, the Scorewell Labs campus tour, the Bigram Gym, the badge
// and the end card at the south gate - with real key presses.
//
//   menlo_arrive    from the Caltrain Line's south edge (seamless), or - when the Caltrain Line
//                   segments did not run - a DEBUG warp to menlo_park/north_gate with the party
//                   raised to Lv15 (the only debug hooks used; noted in result.json)
//   menlo_town      townsfolk, signs, the Model Center (heal point), the Token Mart
//   menlo_grind     (name kept for --until) NO grinding: two wild battles in the outskirts grass
//   campus_tour     sign the visitor log: Director Norm's tour, Proxy's unseen test (cards 1, 2, then
//                   the new card 3: wrong answer, display still 100%), SAFETY page 4; the gym opens
//   campus_overfit  Team Overfit sparring partners (plaza + wing), Admin Tally back at his desk, the Eval Report
//   menlo_side      the VC term-sheet errand, the Sampling Tutor
//   gym2_table      room 1: count ANNA, ELLA, LENA on the floor table; gate 1 (E then L, a wrong guess first);
//                   the straight path busts (E then A never seen), then ELENANA for 10 of 11 bits
//   gym2_dice       room 2: the dial: COLD twice (boring "A"), HOT (wild), WARM until plausible; Gambler Ed
//   gym2_smooth     room 3: K is a dead end in the book; SMOOTHING busts KWAMENA (31 of 29); the second scroll;
//                   KWAMENA for 25 of 29; the time trial (Max Patch); Statistician Ada
//   gym2_leader     Shannon: one deliberate loss (the loss path), heal, rematch at the same level; badge, BUILD page 2
//   menlo_after     Yilong's visit, Edith's SAMPLE lesson in the outskirts grass
//   menlo_end       the south road is open: on into El Camino Real (the end card moved to SFO, stage3c.cjs)
'use strict'

module.exports = async function stage2b(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  const lvl = (s) => Math.max(...s.party.map((m) => m.lv))
  const shotOnce = (pairs) => shootOn(g, pairs)
  /** Music ids played so far in this segment (peeks at the probe's log without consuming it). */
  const musicPlayed = () => g.page.evaluate(() => (window.__audioLog || []).filter((a) => a.k === 'playMusic').map((a) => a.id))

  async function idle(h = g.handlers, timeout = 600000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        g.note('P3', `autopilot battle-menu hiccup, retrying: ${e.message.split('\n')[0].slice(0, 80)}`)
        await sleep(500)
      }
    }
  }
  /** Walk to (x, y) or a goal fn, letting sight trainers / wild battles / scripts play out. */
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
  /** One tile in `dir` with a real key press (turns first if needed); waits for scripts to settle. */
  async function step(dir, n = 1, h) {
    for (let i = 0; i < n; i++) {
      await idle(h)
      const want = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir]
      const b = await g.info()
      for (let k = 0; k < 3; k++) {
        await g.press(dir, 130)
        await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 4000 }).catch(() => {})
        const a = await g.info()
        if (a.x !== b.x || a.y !== b.y || a.map !== b.map || a.busy) break
      }
      await idle(h)
      const a = await g.info()
      if (process.env.PT_DEBUG && (a.x !== b.x + want[0] || a.y !== b.y + want[1])) console.log('   step', dir, 'from', b.x, b.y, 'now', a.x, a.y)
    }
  }
  const heal = async () => {
    let s = await g.snap()
    if (s.info.map !== 'menlo_park') { await toTown(); s = await g.snap() }
    await g.takeWarp('menlo_center', { run: true })
    await g.talkTo('mc_nurse', { choice: async () => 0 })
    await g.takeWarp('menlo_park')
  }
  const ROOMS = ['gym2_table', 'gym2_dice', 'gym2_smooth', 'gym2_leader']
  /** Back into gym room `room` from town (puzzles stay solved: gates are latched by flags). */
  async function toRoom(room) {
    if ((await g.snap()).info.map !== 'gym2_hall') { await toTown(); await g.takeWarp('gym2_hall', { run: true }) }
    for (const r of ROOMS) { if ((await g.snap()).info.map === room) break; await g.takeWarp(r) }
  }
  /** A careful player walks out to the Model Center between gym trainers when the team is hurt. Returns true if it did. */
  async function topUp2(min = 0.65) {
    const s = await g.snap()
    const room = s.info.map
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hp >= min && top.hp >= (top.max || top.hp) * 0.6 && !s.party.some((m) => m.hp <= 0) && !(g.ppLow ? g.ppLow(s) : false)) return false
    await heal()
    await toRoom(room)
    return true
  }
  /** Back to menlo_park from any Menlo interior (or the gym's rooms). */
  async function toTown() {
    for (let i = 0; i < 8; i++) {
      const s = await g.snap()
      if (s.info.map === 'menlo_park') return
      const m = g.map(s.info.map)
      const out = m.objectsOfType('warp').find((w) => w.props.toMap === 'menlo_park')
      if (out) await g.takeWarp('menlo_park')
      else if (/^gym2_/.test(s.info.map)) await g.takeWarp((w) => w.props.toMap === 'gym2_hall' || (s.info.map === 'gym2_table' && w.props.toMap === 'gym2_hall') || w.props.toMap === ({ gym2_dice: 'gym2_table', gym2_smooth: 'gym2_dice' })[s.info.map])
      else throw new Error('no way back to menlo_park from ' + s.info.map)
    }
  }
  /** `n` wild battles in the outskirts grass (heals first when low). Not level-targeted: no grinding. */
  async function wilds(n) {
    const start = g.encounters.length
    for (let tries = 0; tries < n * 3 && g.encounters.length - start < n; tries++) {
      let s = await g.snap()
      const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
      if (hp < 0.45 || s.party[0].hp < (s.party[0].max || 1) * 0.35) await heal()
      s = await g.snap()
      if (s.info.map !== 'menlo_park') await toTown()
      const before = g.encounters.length
      await go((x, y) => y >= 34 && y <= 37 && x >= 37 && x <= 42, { run: true })
      for (let k = 0; k < 40 && g.encounters.length === before; k++) await step(k % 2 ? 'left' : 'right')
    }
    return g.snap()
  }

  // ======================================================== arrival
  await seg('menlo_arrive', async () => {
    let s = await g.snap()
    if (s.info.map === 'caltrain_line') {
      g.chainedFromLine = true
      await go((a, b) => b === 123 && a >= 15 && a <= 16, { run: true })
      await g.press('down', 400)
      await idle()
    } else if (s.info.map !== 'menlo_park') {
      // Debug entry (Caltrain Line segments not chained): a fresh tab straight into Menlo Park
      g.note('P3', 'stage2b entered Menlo Park by DEBUG warp (menlo_park/north_gate) with the party raised to Lv15')
      if (s.title || !s.info.scenes.includes('Overworld')) {
        await g.goto('new=1&map=menlo_park&spawn=north_gate')
        await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') && !i.busy }, null, { timeout: 20000 })
      } else {
        await g.page.evaluate(() => window.__llmmon.warp('menlo_park', 'north_gate'))
      }
      await g.page.evaluate((starter) => {
        const L = window.__llmmon
        // a fresh debug boot holds only the engine's Lv5 placeholder: field the chosen starter instead
        const real = L.state.party.filter((m) => m.level >= 10)
        const team = real.length ? real.map((m) => [m.speciesId, m.level]) : [[starter, 15], ['llama_scout', 14], ['mistral_small', 14]]
        L.state.party.length = 0
        for (const [id, lv] of team) L.giveMon(id, Math.max(lv, 15))
        for (const f of ['arrived', 'rescue_done', 'got_dex', 'has_run', 'badge_gradient', 'cal_overfit_done', 'yard_cleared', 'trainer_overfit_admin_defeated']) L.setFlag(f, true)
        if (!L.state.getFlag('starter')) L.setFlag('starter', starter)
        if (!L.state.itemCount('patch')) L.giveItem('patch', 3)
        if (!L.state.itemCount('notebook')) L.giveItem('notebook', 1)
      }, g.o.starter || 'glm')
      await idle()
    }
    s = await g.snap()
    check(s.info.map === 'menlo_park', 'arrived in Menlo Park', `${s.info.map} ${s.info.x},${s.info.y}`)
    await g.shot('menlo_arrive', 'Menlo Park, north gate')
    await musicIs('menlo_park', 'in town')
    g.menloArrival = s.party.map((m) => [m.id, m.lv])
    console.log('   arrived with', JSON.stringify(g.menloArrival))
    g.note('INFO', `arrives in Menlo Park with ${JSON.stringify(g.menloArrival)} (target: starter Lv15-16)`)
  })

  // ======================================================== town
  await seg('menlo_town', async () => {
    for (const id of ['ml_commuter', 'ml_goosekid', 'ml_founder', 'ml_barista']) await g.talkTo(id, { walk: { run: true } })
    await g.readAt(17, 8, { walk: { run: true } })
    await g.shot('menlo_lawn', 'The lawn, the coffee cart')
    await g.readAt(35, 20, { walk: { run: true }, onText: shotOnce([[/driverless taxi/, 'robotaxi']]) })
    for (const id of ['ml_taxi_watcher', 'ml_guard', 'ml_stall', 'ml_bettor', 'ml_juggler', 'ml_elder', 'ml_worker']) await g.talkTo(id, { walk: { run: true } })
    await g.readAt(27, 29, { walk: { run: true } })
    await g.shot('menlo_gym_front', 'Bigram Gym')
    await heal()
    const s = await g.snap()
    check(JSON.stringify(s.flags).includes('menlo') && !!s.flags.visited_menlo_park, 'visited_menlo_park set')
    // Token Mart: two Big Patches (stage 2 stock)
    await g.takeWarp('menlo_mart', { run: true })
    const before = await g.snap()
    let bought = false
    await g.talkTo('mm_clerk', {
      choice: async (prompt, labels) => {
        if (labels.includes('BUY')) return bought ? labels.findIndex((l) => /SEE YA/.test(l)) : 0
        if (labels.includes('CANCEL')) { if (!bought) await g.shot('menlo_mart_list', 'Menlo Token Mart stock'); return bought ? labels.indexOf('CANCEL') : Math.max(0, labels.findIndex((l) => /^Big Patch/.test(l))) }
        if (labels.includes('YES')) { bought = true; return 0 }
        return 0
      },
      widget: async () => { await g.press('A') },
    })
    const after = await g.snap()
    check((after.bag.big_patch || 0) > (before.bag.big_patch || 0), 'bought a Big Patch', `${before.money} → ${after.money}`)
    await g.takeWarp('menlo_park')
  })

  await seg('menlo_grind', async () => {
    const s = await wilds(2)
    console.log('   after the outskirts', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    check(g.encounters.some((e) => e.kind === 'wild' && e.map === 'menlo_park'), 'wild battles in the outskirts grass')
  })

  // ======================================================== the campus tour
  await seg('campus_tour', async () => {
    await toTown()
    await g.takeWarp('campus_lobby', { run: true })
    await musicIs('benchmark_corp', 'in the lobby')
    await idle()
    g.handlers = {
      onText: shotOnce([[/A visitor! Wonderful/, 'tour_norm'], [/Our leaderboard wall/, 'tour_wall'], [/training racks/, 'tour_glass'],
        [/small round puffball/, 'tour_proxy'], [/strawberry/, 'tour_question'], [/berry balanced/, 'tour_fetch'],
        [/passes every test we have/, 'tour_passes'], [/only thing it’s ever seen/, 'tour_tess'], [/good tests/, 'tour_laugh']]),
      choice: async (prompt, labels) => {
        if (/test card/.test(prompt)) { const i = labels.findIndex((l) => /^CARD [12]/.test(l)); return i < 0 ? 0 : i }
        return 0
      },
    }
    g.handlers.onText = shotOnce([[/A visitor! Wonderful/, 'tour_norm'], [/Our leaderboard wall/, 'tour_wall'], [/small round puffball/, 'tour_proxy'],
      [/kilo of bricks/, 'tour_card'], [/PROXY  100%/, 'tour_score'], [/probably fine/, 'tour_tess'], [/good tests/, 'tour_laugh']])
    await g.readAt(4, 10)
    await idle()
    g.handlers = {}
    const s = await g.snap()
    const music = await musicPlayed()
    check(!!s.flags.campus_signed && !!s.flags.campus_tour_done, 'signed the visitor log, tour done')
    check(music.includes('proxy_theme'), 'proxy_theme fades in for Proxy')
    check(!!s.flags.nb_safety_passing, 'SAFETY page 4 "Passing is not safe" unlocked')
    check((s.bag.cache_berry || 0) > 0, 'Proxy fetched a Cache Berry')
    check(!!s.flags.proxy_unseen_test, 'the unseen test: Proxy aced two practice cards, failed the new one at 100%')
    const said = (g.texts || []).map((x) => x.t).join(' ')
    check(/probably fine/.test(said) && !/Taking on the Bigram Gym/.test(said) === !!s.flags.badge_likelihood, 'Tess is unsure; Norm gives gym advice only before the badge')
    await g.talkTo('cl_proxy')
    await g.talkTo('cl_engineer')
    await g.readAt(3, 1)
    await g.shot('tour_after', 'Proxy on its pedestal')
    await g.takeWarp('menlo_park')
  })

  // ======================================================== Team Overfit
  await seg('campus_overfit', async () => {
    const spar = { choice: async () => 0 }
    for (const id of ['ml_grunt3', 'ml_grunt4']) { await g.talkTo(id, { walk: { run: true }, ...spar }); await idle() }
    await heal()
    await g.takeWarp('campus_wing', { run: true })
    await g.shot('campus_wing', 'The Overfit floor')
    await g.talkTo('cw_coach')
    for (const id of ['cw_grunt5', 'cw_grunt6']) { await g.talkTo(id, spar); await idle() }
    // Admin Tally was beaten in the rail yard: here he is back at his desk, and the Eval Report is free
    let s = await g.snap()
    check(!!s.flags.trainer_overfit_admin_defeated || !g.chainedFromLine, 'Admin Tally (beaten in the rail yard) is back at his desk')
    if (s.info.map === 'campus_wing') {
      await g.talkTo('cw_admin_side').catch(() => {})
      await go(7, 3); await g.face('up'); await g.interact()
      s = await g.snap()
      check((s.bag.eval_report || 0) > 0, 'Eval Report picked up')
      await g.takeWarp('menlo_park')
    }
    const ov = g.encounters.filter((e) => e.kind === 'trainer' && /campus|menlo/.test(e.map))
    const music = new Set(await musicPlayed())
    check(music.has('battle_overfit') && music.has('overfit_encounter'), 'Team Overfit music', [...music].join(','))
    console.log('   overfit fights', JSON.stringify(ov.map((e) => [e.foe && e.foe.name, e.foe && e.foe.lv, e.outcome])))
  })

  // ======================================================== side content
  await seg('menlo_side', async () => {
    await heal()
    await g.takeWarp('menlo_vc', { run: true })
    await g.talkTo('vc_partner', { choice: async () => 0 })
    await g.talkTo('vc_partner2')
    await g.takeWarp('menlo_park')
    await g.talkTo('ml_founder', { walk: { run: true } })
    await g.takeWarp('menlo_vc', { run: true })
    await g.talkTo('vc_partner')
    let s = await g.snap()
    check(Number(s.flags.vc_term_sheet) === 3 && (s.bag.low_latency_band || 0) > 0, 'term sheet delivered: Low-Latency Band')
    await g.takeWarp('menlo_park')
    check(!(await g.snap()).info.npcs.some((n) => n.id === 'cameo_zuck'), 'no lab-head cameo in Menlo Park (moved to a later town)')
    await g.takeWarp('menlo_house_a', { run: true })
    await g.talkTo('ha_tutor', { choice: async (p, l) => l.length - 1 })
    await g.takeWarp('menlo_park')
  })

  // ======================================================== the Bigram Gym
  // Gym fights: the bigram table reads repeated moves, so the autopilot plays like a chart-reading
  // player who mixes it up: among its good moves, one the table's row expects least (a fixed cycle
  // would be a pattern too).
  let mixSeed = 7
  const mixItUp = (s) => {
    const me = (s.battle && s.battle.me) || {}
    const moves = me.moves || []
    const stab = (m) => ((me.types || []).includes(m.type) && m.type !== 'classic' ? 1.5 : 1)
    const val = moves.map((m) => (m.pp > 0 && m.power > 0 ? m.power * stab(m) : -1))
    const best = Math.max(...val)
    if (best <= 0) return null
    // read the table in the corner: among the good moves, the ones its row expects least (ties: roll)
    const rows = (s.battle.view && s.battle.view.arena && s.battle.view.arena.bigramTable && s.battle.view.arena.bigramTable.rows) || []
    const count = (i) => (rows.find((r) => r.moveId === moves[i].id) || { count: 0 }).count
    let good = val.map((v, i) => ({ v, i })).filter((x) => x.v >= best * 0.6)
    const low = Math.min(...good.map((x) => count(x.i)))
    good = good.filter((x) => count(x.i) === low)
    mixSeed = (mixSeed * 16807) % 2147483647
    return { action: 'fight', move: good[mixSeed % good.length].i }
  }
  const gymBattle = (s, gg) => {
    if (gg.curBattle && gg.curBattle.plan !== 'win') return gg.defaultAction(s)
    const me = (s.battle && s.battle.me) || {}
    if (me.hp / (me.maxHp || 1) < 0.4) return gg.defaultAction(s) // heal like the default player
    return mixItUp(s) || gg.defaultAction(s)
  }
  /** Walk onto (x, y) on a puzzle floor (the cell's script plays out). */
  const onto = async (x, y) => { await go(x, y); await idle() }
  /** Press a sequence of single steps from the current tile. */
  const steps = async (dirs) => { for (const d of dirs) { await step(d); const s = await g.snap(); if (s.info.map !== 'gym2_table' && s.info.map !== 'gym2_smooth') break } }

  await seg('gym2_table', async () => {
    await heal()
    await g.takeWarp('gym2_hall', { run: true })
    await musicIs('gym', 'in the Bigram Gym')
    await g.talkTo('g2_guide')
    g.handlers = { battleAction: gymBattle }
    await g.takeWarp('gym2_table')
    await idle()
    await g.shot('count_floor', 'Room 1: the counting floor and the scroll')
    // count ANNA, ELLA, LENA pair by pair on the floor table (row = this letter, column = the next)
    const CELL = (p) => [3 + 'aeln.'.indexOf(p[1]), 4 + '.aeln'.indexOf(p[0])]
    for (const name of ['anna', 'ella', 'lena']) {
      const w = `.${name}.`
      for (let i = 0; i + 1 < w.length; i++) await onto(...CELL(w[i] + w[i + 1]))
      if (name === 'anna') await g.shot('count_anna', 'Room 1: ANNA counted')
    }
    let s = await g.snap()
    check(!!s.flags.gym2_counted, 'room 1: three names counted by hand, the scoreboard counts the rest', `names ${s.flags.gym2_count_names}`)
    await g.shot('count_done', 'Room 1: the whole scroll counted')
    // the gate's question: what most often follows E? (a wrong guess first)
    await onto(...CELL('en'))
    check(!s.flags.gym2_predicted && !(await g.snap()).flags.gym2_predicted, 'E then N is not the favourite')
    await onto(...CELL('el'))
    s = await g.snap()
    check(!!s.flags.gym2_predicted, 'gate 1: E then L, 5 of 10 (50%)')
    // the path: straight busts (E then A is never on the scroll), then ELENANA for 10 of 11 bits
    await go(9, 7); await g.face('right')
    await steps(['right', 'right', 'right'])
    s = await g.snap()
    check(s.info.x === 8 && s.info.y === 7 && !s.flags.gym2_table, 'the straight line busts (E then A never seen)')
    await go(9, 7); await g.face('right')
    await steps(['right', 'right', 'up'])
    await g.face('right')
    await g.shot('path_price', 'Room 1: the price of the next step')
    await steps(['right', 'right', 'right', 'right', 'down', 'right'])
    s = await g.snap()
    check(!!s.flags.gym2_table, 'room 1 solved: ELENANA (10 of 11 bits)')
    await g.shot('table_open', 'Room 1: the gate opens')
    check(!!s.flags.trainer_gym2_a_defeated, 'Juggler Edith beaten')
    await step('right')
    g.handlers = {}
    await g.takeWarp('gym2_dice')
  })

  await seg('gym2_dice', async () => {
    g.handlers = { battleAction: gymBattle }
    await idle()
    const dial = async (label) => {
      await g.readAt(5, 3, { choice: async (p, l) => (l.includes(label) ? l.indexOf(label) : 0) })
      await idle()
    }
    const roll = async () => {
      await go(3, 5); await g.face('up')
      await g.interact({ choice: async () => 0 })
      await idle()
      return g.snap()
    }
    await go(4, 5)
    await g.shot('dice_odds', 'Room 2: the odds after A (warm)')
    // COLD: the favourite every time ("A", then "A" again: boring)
    await dial('COLD')
    let s
    for (let k = 0; k < 3 && !String((s = await g.snap()).flags.gym2_orders || '').includes('boring'); k++) await roll()
    // HOT: soup with pairs nobody wrote (wild)
    await dial('HOT')
    await go(4, 5)
    await g.shot('dice_hot', 'Room 2: hot odds after A')
    for (let k = 0; k < 6 && !String((await g.snap()).flags.gym2_orders || '').includes('wild'); k++) await roll()
    // WARM: almost-names (plausible)
    await dial('WARM')
    let rides = 0
    for (; rides < 12 && !(await g.snap()).flags.gym2_dice; rides++) {
      s = await roll()
      if (rides === 0) await g.shot('dice_ride', 'Room 2: a warm ride')
    }
    s = await g.snap()
    check(!!s.flags.gym2_dice, 'room 2 solved: boring (cold), wild (hot), plausible (warm)', `${s.flags.gym2_orders}; wall ${s.flags.gym2_names}`)
    await g.readAt(7, 1)
    await g.shot('wall_of_names', 'The wall of names')
    for (let k = 0; k < 2 && !(await g.snap()).flags.trainer_gym2_b_defeated; k++) {
      if ((await g.snap()).info.map !== 'gym2_dice') { await heal(); await toRoom('gym2_dice') }
      await topUp2()
      const ed = (await g.snap()).info.npcs.find((n) => n.id === 'g2_ed' && !n.hidden)
      g.handlers = { battleAction: gymBattle }
      if (ed) { await g.talkTo('g2_ed', { choice: async () => 0 }).catch(() => {}); await idle() }
      if (k === 0) check(!!(await g.snap()).flags.trainer_gym2_b_defeated, 'Gambler Ed beaten on the first try')
    }
    check(!!(await g.snap()).flags.trainer_gym2_b_defeated, 'Gambler Ed beaten (he guards the gate)')
    g.handlers = {}
    await go((x, y) => x >= 14 && y === 2)
    await idle()
    await g.takeWarp('gym2_smooth')
  })

  await seg('gym2_smooth', async () => {
    g.handlers = { battleAction: gymBattle }
    await idle()
    const KWAMENA = ['right', 'right', 'up', 'right', 'right', 'right', 'right', 'down', 'right']
    const fromStart = async (dirs) => { await go(3, 5); await g.face('right'); await steps(dirs); await idle(); return g.snap() }
    const lever = async () => { await go(2, 5); await step('left'); await idle(); await step('right') }
    const smoothOn = () => g.page.evaluate(() => !!window.__llmmon.game.scene.getScene('Overworld').puzzle.resolve('smoothing'))
    // the book alone: every pair after K is a pit
    let s = await fromStart(['right', 'right'])
    check(s.info.x === 3 && !s.flags.gym2_smooth, 'every pair after K is unseen: nowhere to stand')
    // the patch: smoothing lets you in, but KWAMENA costs 31 of 29
    await lever()
    check(await smoothOn(), 'SMOOTHING lever on')
    await g.shot('judge_smoothed', 'Room 3: the Judge after smoothing')
    s = await fromStart(KWAMENA)
    check(s.info.x === 3 && !s.flags.gym2_smooth, 'smoothing alone: KWAMENA busts the budget (31 of 29)')
    await lever()
    // the cure: walk the second scroll of names into the table
    await go(2, 9); await g.face('right')
    for (let k = 0; k < 8; k++) await step('right')
    s = await g.snap()
    check(Number(s.flags.gym2_data) === 255, 'the second scroll is counted in (8 names)')
    await g.shot('judge_data', 'Room 3: the Judge after more data')
    s = await fromStart(KWAMENA)
    check(!!s.flags.gym2_smooth, 'room 3 solved with data: KWAMENA (25 of 29 bits)')
    // the optional time trial: the lowest total surprise (walk back over the solved floor to the start)
    const before = (s.bag.max_patch || 0)
    await steps(['left', 'up', 'left', 'left', 'left', 'left', 'down', 'left', 'left'])
    await g.readAt(2, 4, { choice: async () => 0 })     // the Judge: TIME TRIAL? YES
    await go(3, 5); await g.face('right')
    await steps(KWAMENA)
    await idle()
    s = await g.snap()
    check((s.bag.max_patch || 0) > before, 'time trial: the lowest loss, fast (Max Patch)')
    /** The solved floor is free to walk: cross it to the gate (NO to the time trial). */
    const cross = async () => {
      await go(3, 5); await g.face('right')
      await steps(KWAMENA)
      await step('right')
      await idle()
    }
    g.handlers = { battleAction: gymBattle }
    // Statistician Ada waits past the gate: top up first if the team is hurt
    await topUp2()
    await cross()
    for (let k = 0; k < 2; k++) {
      await go((x, y) => y === 2 && x >= 14, {})
      s = await g.snap()
      if (k === 0) check(!!s.flags.trainer_gym2_c_defeated, 'Statistician Ada beaten on the first try', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
      if (s.info.map === 'gym2_smooth') break
      await heal() // whited out: back through the solved rooms
      await toRoom('gym2_smooth')
      await cross()
    }
    g.handlers = {}
    await g.takeWarp('gym2_leader')
  })

  await seg('gym2_leader', async () => {
    let s = await g.snap()
    const toLeader = async () => {
      s = await g.snap()
      if (s.info.map !== 'gym2_leader') {
        await toTown()
        await g.takeWarp('gym2_hall', { run: true })
        for (const room of ['gym2_table', 'gym2_dice', 'gym2_smooth', 'gym2_leader']) await g.takeWarp(room)
      }
      await go(7, 3)
      await g.face('up')
    }
    await toLeader()
    let lost = false
    for (let k = 0; k < 6 && !(await g.snap()).flags.badge_likelihood; k++) {
      g.o.smart = true
      g.handlers = {
        planBattle: () => (lost ? 'win' : 'lose'),
        battleAction: gymBattle,
        battle: async (b) => { if (b.battle.phase === 'command' && !g.shannonShot && b.battle.view && b.battle.view.turn >= 3) { g.shannonShot = true; await g.shot('shannon_battle', 'Shannon: the bigram table') } return false },
        onText: shotOnce([[/It never understood you/, 'shannon_lesson'], [/SAMPLE in tall grass/, 'shannon_sample'], [/from the table and braced/, 'shannon_braced']]),
        choice: async () => 0,
      }
      await g.interact()
      await idle()
      g.handlers = {}
      s = await g.snap()
      if (!s.flags.badge_likelihood) {
        // the first fight is the deliberate loss; a loss after that is a failed check (no grinding either way)
        if (lost) check(false, 'Shannon beaten on the first real attempt', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
        lost = true
        await heal()
        await toLeader()
      }
    }
    s = await g.snap()
    const fights = g.encounters.filter((e) => e.map === 'gym2_leader')
    // the scripted loss (it shows Shannon's rematch lines): only status moves and the weaker teammates sent in. INTEG-S4:
    // a sturdy GPT 5.5 Thinking can outlast her team on stalling moves alone (30 Focus Tokens, then one hit wins), so
    // a loss attempt that ends in a win is noted, not failed (the rematch path is then not shown in this run)
    if (!fights.some((e) => e.outcome === 'lose') && fights.length && fights[0].plan === 'lose' && fights[0].outcome === 'win') g.note('INFO', 'Shannon: the deliberate loss could not be forced (the team outlasted hers on status moves); rematch lines not shown')
    else check(fights.some((e) => e.outcome === 'lose'), 'lost to Shannon once')
    check(!!s.flags.badge_likelihood, 'Likelihood Badge', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    check(!!s.flags.nb_build_bigrams, 'BUILD page 2 "Counting letters" unlocked')
    check((s.bag.edge_case || 0) > 0, 'Shannon’s gift (Edge Case)')
    const music = new Set(await musicPlayed())
    check(music.has('battle_leader') && music.has('leader_last'), 'battle_leader music, then leader_last for Shannon’s last LLMMON', [...music].join(','))
    g.levelCurve2b = { arrival: g.menloArrival, badge: s.party.map((m) => [m.id, m.lv]) }
    g.note('INFO', `leaves the Bigram Gym with ${JSON.stringify(g.levelCurve2b.badge)} (target: starter ~Lv19-20)`)
    console.log('   level curve', JSON.stringify(g.levelCurve2b))
    await g.talkTo('g2_shannon')
    await g.takeWarp('gym2_hall')
  })

  // ======================================================== after the badge
  await seg('menlo_after', async () => {
    await g.takeWarp('menlo_park')
    g.handlers = { onText: shotOnce([[/one-off/, 'yilong_menlo']]) }
    await go((x, y) => y === 32 && x === 30)
    await idle()
    g.handlers = {}
    let s = await g.snap()
    check(!!s.flags.menlo_yilong, 'Yilong’s visit after the badge')
    g.handlers = { onText: shotOnce([[/next wild LLMMON here/, 'sample_lesson']]), choice: async () => 0 }
    await go(36, 33)
    await step('down')
    await idle()
    g.handlers = {}
    s = await g.snap()
    check(!!s.flags.sample_demo, 'SAMPLE demonstrated in the outskirts grass')
    // INTEG-S4: straight from Shannon the team is spent; a careful player heals at the Model Center (a short walk)
    // before walking the grass for the sampled LLMMON (a lone survivor at low HP whited out here)
    {
      const q = await g.snap()
      if (q.party.some((m) => m.hp < m.max * 0.6)) {
        const ok = await g.healAtPoint(3)
        g.note('INFO', `menlo: heal before the sampled wild: ${ok ? 'healed' : 'no'}`)
        if (ok) { await go(36, 33); await step('down'); await idle() }
      }
    }
    const before = g.encounters.length
    // (10% a step: 40 steps missed it 1.5% of the time; FIX-CHAIN gpt_5_5 seed 13)
    for (let k = 0; k < 90 && g.encounters.length === before; k++) await step(k % 2 ? 'left' : 'right')
    check(g.encounters.length > before, 'met the sampled wild LLMMON')
    await g.talkTo('ml_edith')
    await g.talkTo('ml_guard', { walk: { run: true } })
  })

  // Stage 3 (CONTENT-S3C) opened the south road (El Camino Real) and moved the end card to the SFO act
  // break: the south gate now just walks on. (The old end-card run lives on in stage3c.cjs `s3c_sfo_board`.)
  await seg('menlo_end', async () => {
    await go(24, 36, { run: true })
    await go((x, y) => y === 45 && x >= 24 && x <= 25, { run: true })
    await g.press('down', 300)
    await idle()
    const e = await g.snap()
    check(e.info.map === 'el_camino' && !e.flags.saw_end_card_menlo, 'the Menlo Park south road walks on into El Camino Real (no end card here any more)', `${e.info.map} ${e.info.x},${e.info.y}`)
    await g.shot('menlo_south_open', 'Menlo Park south road: El Camino Real')
  })
}
