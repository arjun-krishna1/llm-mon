// Stage 2b (CONTENT-S2B): Menlo Park, the Benchmark Corp campus tour, the Bigram Gym, the badge
// and the end card at the south gate - with real key presses.
//
//   menlo_arrive    from the Caltrain Line's south edge (seamless), or - when the Caltrain Line
//                   segments did not run - a DEBUG warp to menlo_park/north_gate with the party
//                   raised to Lv15 (the only debug hooks used; noted in result.json)
//   menlo_town      townsfolk, signs, the Model Center (heal point), the Token Mart
//   menlo_grind     (name kept for --until) NO grinding: two wild battles in the outskirts grass
//   campus_tour     sign the visitor log: Director Norm's tour, Proxy, SAFETY page 4
//   campus_overfit  Team Overfit sparring partners (plaza + wing) and Admin Goodhart's Eval Report
//   menlo_side      the VC term-sheet errand, Mark Zuckerberg, the Sampling Tutor
//   gym2_table      room 1: a wrong try (L→Z busts), then ELLIANA for 20 of 22 bits
//   gym2_dice       room 2: ride the dice until the gate accepts a 3-8 letter name
//   gym2_smooth     room 3: pits block E-L-Q; the SMOOTHING lever; ELQUA for 23 of 26 bits
//   gym2_leader     Shannon: one deliberate loss (the loss path), heal, rematch at the same level; badge, BUILD page 2
//   menlo_after     Yilong's visit, Edith's SAMPLE lesson in the outskirts grass
//   menlo_end       the south gate: credits for this build, back at the title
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
    for (let i = 0; i < 12; i++) {
      const r = await g.walkTo(ok, { stopOnInterrupt: true, ...opts })
      await idle()
      const s = await g.snap()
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
    if (hp >= min && top.hp >= (top.max || top.hp) * 0.6 && !s.party.some((m) => m.hp <= 0)) return false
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
      await go((a, b) => b === 111 && a >= 15 && a <= 16, { run: true })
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
        for (const f of ['arrived', 'rescue_done', 'got_dex', 'has_run', 'badge_gradient']) L.setFlag(f, true)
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
      choice: async () => 0,
    }
    await g.readAt(4, 10)
    await idle()
    g.handlers = {}
    const s = await g.snap()
    const music = await musicPlayed()
    check(!!s.flags.campus_signed && !!s.flags.campus_tour_done, 'signed the visitor log, tour done')
    check(music.includes('proxy_theme'), 'proxy_theme fades in for Proxy')
    check(!!s.flags.nb_safety_passing, 'SAFETY page 4 "Passing is not safe" unlocked')
    check((s.bag.cache_berry || 0) > 0, 'Proxy fetched a Cache Berry')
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
    for (let k = 0; k < 4; k++) {
      let s = await g.snap()
      if (s.flags.trainer_overfit_admin_defeated) break
      if (s.info.map === 'campus_wing') await g.takeWarp('menlo_park')
      await heal()
      if (k > 0) check(false, 'Admin Goodhart beaten on the first try', JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv])))
      await toTown()
      await g.takeWarp('campus_wing', { run: true })
      g.handlers = { battle: async (b) => { if (b.battle.phase === 'command' && !g.adminShot) { g.adminShot = true; await g.shot('admin_battle', 'Admin Goodhart (overfit)') } return false },
        onText: shotOnce([[/never does that in testing/, 'admin_after']]) }
      await g.talkTo('cw_admin')
      await idle()
      g.handlers = {}
    }
    let s = await g.snap()
    check(!!s.flags.trainer_overfit_admin_defeated, 'beat Admin Goodhart')
    if (s.info.map === 'campus_wing') {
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
    await g.talkTo('cameo_zuck', { walk: { run: true }, choice: async (p, l) => l.length - 1, onText: shotOnce([[/bench/, 'zuck']]) })
    s = await g.snap()
    check(!!s.flags.cameo_zuck, 'met the Mark Zuckerberg cameo')
    await g.takeWarp('menlo_house_a', { run: true })
    await g.talkTo('ha_tutor', { choice: async (p, l) => l.length - 1 })
    await g.takeWarp('menlo_park')
  })

  // ======================================================== the Bigram Gym
  await seg('gym2_table', async () => {
    await heal()
    await g.takeWarp('gym2_hall', { run: true })
    await musicIs('gym', 'in the Bigram Gym')
    await g.talkTo('g2_guide')
    await g.takeWarp('gym2_table')
    await go(3, 6)
    await g.face('right')
    await step('right')
    await g.shot('table_chips', 'Room 1: costs of the next steps')
    await step('right', 3)       // E L then Z: never seen after L → bust, back to the start
    let s = await g.snap()
    check(s.info.x === 3 && s.info.y === 6 && !s.flags.gym2_table, 'the straight line busts (L→Z never seen)')
    await step('right'); await step('right', 2); await step('down'); await step('right', 2)
    await g.shot('table_word', 'Room 1: “ELLIA”')
    await step('up'); await step('right', 2)
    s = await g.snap()
    check(!!s.flags.gym2_table, 'room 1 solved: ELLIANA (20 of 22 bits)')
    await g.shot('table_open', 'Room 1: the gate opens')
    await step('right')
    await g.takeWarp('gym2_dice')
  })

  await seg('gym2_dice', async () => {
    await go(3, 5)
    await g.face('up')
    let rides = 0
    for (; rides < 14 && !(await g.snap()).flags.gym2_dice; rides++) {
      await g.interact({ choice: async () => 0 })
      if (rides === 0) await g.shot('dice_ride', 'Room 2: riding the samples')
      await g.face('up')
    }
    const s = await g.snap()
    check(!!s.flags.gym2_dice, 'room 2 solved by sampling', `${rides} ride(s): ${s.flags.gym2_names}`)
    await g.readAt(7, 1)
    await g.shot('wall_of_names', 'The wall of names')
    for (let k = 0; k < 2 && !(await g.snap()).flags.trainer_gym2_b_defeated; k++) {
      if ((await g.snap()).info.map !== 'gym2_dice') { await heal(); await toRoom('gym2_dice') }
      await topUp2()
      const ed = (await g.snap()).info.npcs.find((n) => n.id === 'g2_ed' && !n.hidden)
      if (ed) { await g.talkTo('g2_ed', { choice: async () => 0 }).catch(() => {}); await idle() }
      if (k === 0) check(!!(await g.snap()).flags.trainer_gym2_b_defeated, 'Gambler Ed beaten on the first try')
    }
    check(!!(await g.snap()).flags.trainer_gym2_b_defeated, 'Gambler Ed beaten (he guards the gate)')
    await go((x, y) => x >= 14 && y === 2)
    await idle()
    await g.takeWarp('gym2_smooth')
  })

  await seg('gym2_smooth', async () => {
    await go(3, 6)
    await g.face('right')
    await step('right'); await step('right', 2)
    await g.shot('smooth_pit', 'Room 3: a pit where “LQ” was never seen')
    await step('right')                       // into the pit: blocked
    let s = await g.snap()
    check(s.info.x === 6 && s.info.y === 6, 'the unseen pair is a pit (blocked)')
    await step('left', 2); await step('left')
    await go(2, 7, { avoid: new Set(['2,8']) }); await step('down')        // the SMOOTHING lever
    const smoothOn = () => g.page.evaluate(() => !!window.__llmmon.game.scene.getScene('Overworld').puzzle.resolve('smoothing'))
    check(await smoothOn(), 'SMOOTHING lever on')
    await g.shot('smooth_lever', 'SMOOTHING on')
    await go(3, 6, { avoid: new Set(['2,8']) }); await g.face('right')
    await step('right'); await step('right', 5)
    for (let k = 0; k < 8; k++) {
      await sleep(300); await idle()
      s = await g.snap()
      if (s.flags.gym2_smooth) break
      if (s.info.y === 6 && s.info.x >= 4 && s.info.x < 10) await step('right')
    }
    s = await g.snap()
    check(!!s.flags.gym2_smooth, 'room 3 solved with smoothing: ELQUA (23 of 26 bits)')
    // Statistician Ada waits past the gate: top up first if the team is hurt
    if (!(await topUp2())) { await step('right'); await idle() }
    for (let k = 0; k < 2; k++) {
      await go((x, y) => y === 2 && x >= 12, {})
      s = await g.snap()
      if (k === 0) check(!!s.flags.trainer_gym2_c_defeated, 'Statistician Ada beaten on the first try', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
      if (s.info.map === 'gym2_smooth') break
      await heal() // whited out: back through the solved rooms
      await toRoom('gym2_smooth')
    }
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
        battle: async (b) => { if (b.battle.phase === 'command' && !g.shannonShot) { g.shannonShot = true; await g.shot('shannon_battle', 'Shannon: the bigram table') } return false },
        onText: shotOnce([[/It never understood you/, 'shannon_lesson'], [/SAMPLE in tall grass/, 'shannon_sample']]),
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
    check(fights.some((e) => e.outcome === 'lose'), 'lost to Shannon once')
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
    const before = g.encounters.length
    for (let k = 0; k < 40 && g.encounters.length === before; k++) await step(k % 2 ? 'left' : 'right')
    check(g.encounters.length > before, 'met the sampled wild LLMMON')
    await g.talkTo('ml_edith')
    await g.talkTo('ml_guard', { walk: { run: true } })
  })

  await seg('menlo_end', async () => {
    g.endSave = null
    await go(24, 36, { run: true })
    await g.face('down')
    await g.press('down', 200)
    await g.waitIdle({ choice: async (p) => { if (/credits/.test(p)) return 0; g.endSave = await g.snap(); return 0 } }, 30000).catch(() => {})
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
    await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 30000 })
    const e = await g.snap()
    check(!!e.flags.saw_end_card_menlo, 'end card at the Menlo Park south gate, back at the title')
  })
}
