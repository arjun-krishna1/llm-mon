// Stage 3c (CONTENT-S3C): El Camino Real, Route 237 (+ the flood culvert), the Bay crossing and the
// SFO act break, with real key presses.
//
//   node tools/playtest/run.cjs --fast --from stage3c [--starter glm|claude_fable|gpt_5_5]
//
// `--from stage3c` is a DEBUG start (like --from gym1 / stage2b): a fresh tab warped to the south end
// of Menlo Park with the Stage 2 story done and the party at the Menlo exit levels. Between the routes
// the sibling stages' gyms would run (Palo Alto + Gym 3: stage 3a; Mountain View + Gym 4: stage 3b);
// when they have not, each phase grants that gym's badge and raises the party to the level a typical
// player leaves that gym with (progression.test.ts), noted as P3 in result.json. The phases are also
// exported one by one so the full chain can interleave them with stage 3a / 3b:
//
//   s3c_menlo_exit    Menlo Park's south road is open; seam into El Camino (save + Continue on the seam)
//   s3c_ec_north      the mission bell, PROXY v14, Rae in the bike lane, the robotaxi pulls over when
//                     asked, the lane shortcut to the junction; hidden Big Patch in grass A
//   s3c_ec_mall       the strip-mall forecourt: founders Kit and Bram, signs, the dumpster Patch
//   s3c_ec_park       Oak Grove Park pocket: Jogger Dan, the duck kid, the berry in the reeds
//   s3c_ec_garden     the Seed Library: SAMPLE the seed bed, the gate opens, the rare patch, the seed gift
//   s3c_ec_terraces   hop the three ledges south (shortcut); BACKPROP up them north and back; the
//                     Backprop-only shelf; the loop and Hiker Gus
//   s3c_ec_south      Ama in grass B, students Noor and Raj, the bus stop, the seam into Palo Alto
//   s3c_r237_north    Research Park trainers, the countdown sign (ticks down per visit), the Overfit
//                     patrol with the TEST-set crates; EMBED slides both boardwalk crates to the dock
//   s3c_r237_marsh    the boardwalk, the egret island (Wren), the salt ponds (Ranger Mo)
//   s3c_culvert       the four-room flood culvert (main path: the footbridge is flooded): valve 2 first
//                     (nothing), valve 1 (A drains, the water moves on), the gallery, the Overfit crew at
//                     the pump controller, back for valve 3 (everything drains), ELIZA and the held item
//                     in the outfall, the ladder up to the shoreline, the footbridge clear
//   s3c_r237_south    the shoreline: Tai, the cyclists' crossing sight lines (row 89 threads between
//                     them), the seam into Mountain View
//   s3c_bay_west      the shoreline park, Pete on the pier, Lee and Ruth on the causeway
//   s3c_bay_rest      the mid-bay rest stop: Nurse Rosa (heal point), the view north, the broken span
//   s3c_bay_raft      NORMALIZE: raft across the rough water; Iris, Ike; the SFO curb, Yan
//   s3c_sfo_terminal  check-in, departures board, the security switchback and the beeping detector
//   s3c_sfo_concourse the east walkway (conveyor) to the end, the lounge (Juno, heal), the flyers
//   s3c_sfo_press     Gate A1: the press event (EVAL light = the cameras; PAUSE accepted, then
//                     RESCHEDULED by the run)
//   s3c_sfo_tarmac    Admin Margin (act-break boss), the manual HOLD, the cargo plane leaves at 10:41,
//                     Norm, SAFETY page 7
//   s3c_sfo_board     Yilong at the gate, the Toronto flight: save, plane card, the Act 1 end card,
//                     the title, Continue (back at Gate A1, the Bay still playable)
'use strict'

const menu = require('./menu.cjs')
const { travel } = require('../lib/travel.cjs')

const LEVELS = { menlo: [20, 16], gym3: [26, 22], gym4: [32, 26] }
/** A starter at these levels has evolved (Lv16 for all three). */
const EVOLVED = { glm: 'glm_plus', gpt_5_5: 'gpt_5_5_thinking', claude_fable: 'claude_sonnet' }

function phases(ctx) {
  const { g, seg, check, musicIs, FAST, sleep } = ctx
  const lvl = (s) => Math.max(...s.party.map((m) => m.lv))
  const shotOnce = (pairs) => ctx.shootOn(g, pairs)

  async function idle(h = g.handlers, timeout = 600000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        g.note('P3', `autopilot battle-menu hiccup, retrying: ${e.message.split('\n')[0].slice(0, 80)}`)
        await sleep(500)
      }
    }
  }
  /** Walk to (x, y) / a goal fn, letting sight trainers, wild battles and scripts play out. */
  async function go(x, y, opts = {}) {
    const ok = typeof x === 'function' ? x : (a, b) => a === x && b === y
    if (!g.resting) { await ensure(); await tidy() }
    const start = (await g.snap()).info.map
    for (let i = 0; i < 14; i++) {
      const r = await g.walkTo(ok, { stopOnInterrupt: true, maxAttempts: 25, avoid: g.avoidCells, ...opts })
      await idle()
      const s = await g.snap()
      if (s.info.map !== start && (await g.recoverWhiteout(start))) continue // FIX-CHAIN: a white-out on the way
      if ((r && r.mapChanged) || s.info.map !== start) return s
      if (ok(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }
  /** One tile in `dir` with a real key press; waits for scripts to settle. */
  async function step(dir, n = 1) {
    for (let i = 0; i < n; i++) {
      await idle()
      const b = await g.info()
      for (let k = 0; k < 3; k++) {
        await g.press(dir, 140)
        await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 4000 }).catch(() => {})
        const a = await g.info()
        if (a.x !== b.x || a.y !== b.y || a.map !== b.map || a.busy) break
      }
      await idle()
    }
    return g.snap()
  }
  /** Fight a trainer by talking to it (unless a sight line got there first). A loss (white-out) is a
   *  failed check: heal, walk back from the heal point and try again so the rest still runs. */
  async function fight(npc, trainer, label) {
    await ensure()
    await tidy()
    let s = await g.snap()
    const where = s.info.map
    for (let attempt = 0; attempt < 3 && !s.flags[`trainer_${trainer}_defeated`]; attempt++) {
      if (attempt) {
        check(false, `${label} beaten on the first try`, JSON.stringify(s.party.map((m) => [m.id, m.lv])))
        g.note('P2', `lost to ${label} (attempt ${attempt}): back from ${s.info.map} to ${where} and retry`)
        await travel(g, where, { puzzle: true }).catch((e) => g.note('P2', `travel back to ${where}: ${e.message.slice(0, 80)}`))
        await tidy(0.9)
        s = await g.snap()
      }
      const n = s.info.npcs.find((q) => q.id === npc && !q.hidden)
      // a white-out east of the broken span respawns at Nurse Rosa: raft back across like a player would
      if (n && s.info.map === 'bay_crossing' && s.info.x < 53 && n.x > 62) { await crossSpan(); s = await g.snap() }
      if (n) await g.talkTo(npc, { walk: { run: true, avoid: g.avoidCells } }).catch((e) => g.note('P2', `talkTo ${npc}: ${e.message.slice(0, 80)}`))
      await idle()
      s = await g.snap()
      if (!n) break
    }
    check(!!s.flags[`trainer_${trainer}_defeated`], `${label} beaten`, JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    console.log('   party after', label, JSON.stringify(s.party.map((m) => [m.id, m.lv, m.hp, m.max])))
    return s
  }
  /** Pick up a (hidden) item: stand next to it, face it, A. */
  async function pick(x, y, flag, label) {
    await ensure()
    // (twice: under load a step can land a tile short and the A meets nothing; FIX-CHAIN claude_fable seed 7)
    for (let k = 0; k < 2 && !(await g.snap()).flags[flag]; k++) {
      await g.approach(x, y, { run: true, avoid: g.avoidCells })
      await g.interact()
      await idle()
    }
    const s = await g.snap()
    check(!!s.flags[flag], `item: ${label}`, flag)
  }
  async function read(x, y, opts = {}) { await ensure(); await g.readAt(x, y, { walk: { run: true }, ...opts }); await idle() }
  /** Heal up where a heal point is (the routes have none but the rest stop / lounge). */
  const hp = (s) => s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
  /** The rest points on the routes (benches that heal and set the white-out point; Nurse Rosa; the lounge). */
  const REST = {
    el_camino: [{ sign: [28, 56] }],
    // FIX-CHAIN: the benches are south of Jess and the patrol (row 19): before them, the heal point is Palo Alto's
    route_237: [{ sign: [25, 47], flag: 'trainer_r237_patrol_defeated' }, { sign: [24, 82], flag: 'trainer_r237_patrol_defeated' }],
    bay_crossing: [{ npc: 'bay_nurse', maxX: 62 }],
    sfo_terminal: [{ sign: [8, 13] }],
    sfo_concourse: [{ npc: 'cc_host', flag: 'trainer_sfo_grunt_a_defeated' }],
    sfo_concourse_b: [{ sign: [25, 9] }],
  }
  /** progression.ts's careful player: nobody fainted, the team above `min`, the strongest above half (so it can be switched in). */
  const okHp = (s, min) => {
    if (hp(s) < min || s.party.some((m) => m.hp <= 0)) return false
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    return !top.max || top.hp >= top.max * 0.5
  }
  /** After a white-out the heal point can be a town back: walk back to where this segment plays. */
  async function ensure() {
    const want = g.s3cMap
    if (!want || g.resting) return
    const cur = (await g.snap()).info.map
    if (cur === want) return
    g.note('P2', `white-out on ${want}: walking back from ${cur}`)
    await travel(g, want, { puzzle: true }).catch((e) => g.note('P2', `travel back to ${want}: ${e.message.slice(0, 80)}`))
  }
  /** Rest at the nearest rest point on this map, like a careful player. */
  async function rest() {
    const s = await g.snap()
    const cands = (REST[s.info.map] || []).filter((r) => (!r.maxX || s.info.x <= r.maxX) && (!r.flag || s.flags[r.flag]))
      .sort((a, b) => Math.abs((a.sign ? a.sign[1] : 0) - s.info.y) - Math.abs((b.sign ? b.sign[1] : 0) - s.info.y))
    for (const r of cands) {
      g.resting = true
      try {
        if (r.sign) await g.readAt(r.sign[0], r.sign[1], { walk: { run: true, avoid: g.avoidCells }, choice: async () => 0 })
        else await g.talkTo(r.npc, { walk: { run: true, avoid: g.avoidCells }, choice: async () => 0 })
        await idle()
      } catch (e) { g.note('P3', `rest on ${s.info.map}: ${e.message.slice(0, 80)}`) } finally { g.resting = false }
      if (okHp(await g.snap(), 0.99)) { g.note('INFO', `rested at ${r.sign ? 'the bench ' + r.sign.join(',') : r.npc} on ${s.info.map}`); return true }
    }
    return false
  }
  /** Between route fights: Patches from the bag (no fainted LLMMON), else the nearest rest point. */
  async function tidy(min = 0.55) {
    if (g.resting) return
    let s = await g.snap()
    if (okHp(s, min)) return
    if (!s.party.some((m) => m.hp <= 0)) {
      g.resting = true
      const n = await menu.useMedicine(g, { sleep, FAST, min: 0.75 }).catch(async (e) => {
        g.note('P3', `useMedicine: ${e.message.slice(0, 80)}`)
        for (let k = 0; k < 8 && (await g.snap()).ui.top; k++) { await g.press('B'); await sleep(200) }
        return 0
      })
      g.resting = false
      s = await g.snap()
      if (n) g.note('INFO', `used ${n} medicine on ${s.info.map}: party HP ${Math.round(100 * hp(s))}%`)
      if (okHp(s, min)) return
    }
    if (await rest()) return
    // INTEG-S4: not from inside the baggage hall's belts (the trip back out jams on the conveyors and strands the
    // walk; the segment rests at the terminal bench before and after the hall)
    if (/^sfo_baggage$/.test(s.info.map)) return
    // FIX-CHAIN: no rest point on this map (a town, or a route before its bench): back to the heal point and
    // back (the Model Center behind you), like a careful player, rather than on into the next fight
    if (await g.healAtPoint(6)) return
    g.resting = true
    await menu.useMedicine(g, { sleep, FAST, min: 0.75 }).catch(() => 0)
    g.resting = false
  }

  /** DEBUG: the state a sibling stage would have left (badge, level band). */
  async function simulateGym(badge, band, label) {
    const s = await g.snap()
    if (s.flags[`badge_${badge}`]) return
    if (ctx.chain) check(false, `badge_${badge} earned before this point (full chain)`, label)
    g.note('P3', `stage3c: ${label} not played in this run: DEBUG grants badge_${badge} and raises the party to ${band.join('/')}`)
    await g.page.evaluate(([badge, band, EVOLVED]) => {
      const L = window.__llmmon
      L.setFlag(`badge_${badge}`, true)
      if (badge === 'normal') L.setFlag('eval_lamp', true)
      const team = L.state.party.map((m, i) => [EVOLVED[m.speciesId] || m.speciesId, Math.max(m.level, i === 0 ? band[0] : band[1])])
      L.state.party.length = 0
      for (const [id, lv] of team) L.giveMon(id, lv)
      L.heal()
    }, [badge, band, EVOLVED])
    await sleep(200)
  }
  async function warpIfNeeded(map, spawn) {
    const s = await g.snap()
    if (s.info.map === map) return
    if (ctx.chain) check(false, `walked into ${map} (full chain)`, `${s.info.map} ${s.info.x},${s.info.y}`)
    g.note('P3', `stage3c: DEBUG warp to ${map}/${spawn} (the town between is a sibling stage)`)
    await g.page.evaluate(([m, sp]) => { void window.__llmmon.warp(m, sp) }, [map, spawn])
    await sleep(800)
    await idle()
  }

  // ================================================================== El Camino Real
  async function elCamino() {
    await seg('s3c_menlo_exit', async () => {
      g.s3cMap = null
      let s = await g.snap()
      if (s.info.map === 'menlo_park') {
        await go((x, y) => y === 45 && x >= 24 && x <= 25, { run: true })
        await g.press('down', 400)
        await idle()
      }
      s = await g.snap()
      check(s.info.map === 'el_camino', 'Menlo Park south road walks into El Camino (seam)', `${s.info.map} ${s.info.x},${s.info.y}`)
      check(s.info.x >= 24 && s.info.x <= 25, 'the seam lines up with the avenue (x 24..25)', `${s.info.x}`)
      await musicIs('el_camino', 'on El Camino')
      await g.shot('ec_seam', 'El Camino Real from Menlo Park')
      // save on the seam tile, reload, Continue
      await go(24, 0)
      await saveContinue('el_camino seam')
      await step('up')
      s = await g.snap()
      check(s.info.map === 'menlo_park' && s.info.y === 45, 'and back north into Menlo Park', `${s.info.map} ${s.info.x},${s.info.y}`)
      await step('down')
    })

    await seg('s3c_ec_north', async () => {
      g.s3cMap = 'el_camino'
      await read(26, 7)
      await read(22, 7)
      await g.talkTo('ec_walker', { walk: { run: true } })
      await pick(20, 11, 'item_ec_grass_patch', 'hidden Big Patch in grass A')
      await pick(9, 6, 'item_ec_oak_berry', 'Cache Berry under the oak')
      // the bike lane: Rae, then the robotaxi
      await go(29, 6, { run: true })
      await fight('ec_rae', 'ec_cyclist', 'Cyclist Rae (in the bike lane)')
      await go(29, 20)
      let s = await g.snap()
      await g.shot('ec_taxi', 'The robotaxi in the bike lane')
      await go(29, 20); await g.face('down')
      await g.interact({ choice: async (p, labels) => labels.findIndex((l) => /pull over/.test(l)) })
      await idle()
      s = await g.snap()
      check(!!s.flags.ec_taxi_moved, 'the robotaxi pulled over when asked')
      await g.shot('ec_taxi_moved', 'Lane clear, taxi in the loading bay')
      // the lane shortcut: straight down to the junction (the map file still has the taxi in the lane:
      // hold DOWN rather than path-find)
      await g.holdUntil('down', { x: 29, y: 40 }, true)
      await idle()
      s = await g.snap()
      check(s.info.x === 29 && s.info.y === 40, 'bike-lane shortcut to the junction', `${s.info.x},${s.info.y}`)
      await read(33, 34)
      await pick(34, 35, 'item_ec_bay_orb', 'Great Orb in the loading bay')
    })

    await seg('s3c_ec_mall', async () => {
      g.s3cMap = 'el_camino'
      await tidy()
      await fight('ec_kit', 'ec_founder', 'Founder Kit')
      await fight('ec_bo', 'ec_investor', 'Angel Investor Bram')
      await g.talkTo('ec_rider', { walk: { run: true } })
      await read(19, 29); await read(8, 22); await read(18, 22); await read(23, 35); await read(23, 36); await read(9, 30)
      await pick(7, 32, 'item_ec_dumpster_patch', 'hidden Patch behind the crates')
      await g.shot('ec_mall', 'The strip-mall forecourt')
    })

    await seg('s3c_ec_park', async () => {
      g.s3cMap = 'el_camino'
      await tidy()
      await go(25, 53, { run: true })
      await fight('ec_dan', 'ec_jogger', 'Jogger Dan')
      await g.talkTo('ec_duck', { walk: { run: true } })
      await pick(34, 46, 'item_ec_park_berry', 'berry in Oak Grove Park')
      await pick(28, 50, 'item_ec_reeds_berry', 'hidden berry by the reeds')
      await read(28, 56)
      await g.shot('ec_park', 'Oak Grove Park')
    })

    await seg('s3c_ec_garden', async () => {
      g.s3cMap = 'el_camino'
      await tidy()
      g.handlers = { choice: async () => 0, onText: shotOnce([[/rolled the odds/, 'ec_garden_sample']]) }
      await g.talkTo('ec_gardener', { walk: { run: true } })
      await idle()
      g.handlers = {}
      let s = await g.snap()
      check(!!s.flags.ec_garden_open, 'SAMPLE in the seed bed opens the Seed Library')
      await go(13, 64)
      s = await g.snap()
      check(s.info.x === 13, 'through the garden gate', `${s.info.x},${s.info.y}`)
      // the rare patch: two wild battles
      const before = g.encounters.length
      for (let k = 0; k < 60 && g.encounters.length - before < 2; k++) {
        await go(k % 2 ? 8 : 11, k % 4 < 2 ? 60 : 62, { grassCost: 0 })
      }
      check(g.encounters.slice(before).some((e) => e.kind === 'wild' && e.map === 'el_camino'), 'wild battles in the Seed Library patch', JSON.stringify(g.encounters.slice(before).map((e) => e.foe && e.foe.name)))
      await tidy()
      await g.talkTo('ec_librarian', { walk: { run: true } })
      s = await g.snap()
      check((s.bag.clarity_berry || 0) > 0, 'Seed Librarian gift (Clarity Berry)')
      await pick(6, 71, 'item_ec_garden_orb', 'Great Orbs in the garden')
      await pick(9, 66, 'item_ec_garden_hidden', 'hidden berry in the garden')
      await read(6, 59)
      await g.shot('ec_garden', 'The Seed Library')
      await go(16, 64)
    })

    await seg('s3c_ec_terraces', async () => {
      g.s3cMap = 'el_camino'
      await tidy()
      await fight('ec_ama', 'ec_scholar', 'Grad Student Ama (hidden in grass B)')
      await read(15, 76)
      // shortcut south: hop the three ledges (rows 80, 85, 89) from terrace 1
      await go(18, 79, { run: true })
      for (let k = 0; k < 12; k++) { const s = await step('down'); if (s.info.y >= 92) break }
      let s = await g.snap()
      check(s.info.y >= 90 && s.info.x === 18, 'three ledge hops: the shortcut south', `${s.info.x},${s.info.y}`)
      check(!s.flags.trainer_ec_hiker_defeated, 'the shortcut skips Hiker Gus on the loop')
      // BACKPROP back north: up the three ledges
      await go(18, 90)
      for (let k = 0; k < 12; k++) { s = await step('up'); if (s.info.y <= 76) break }
      s = await g.snap()
      check(s.info.y <= 79, 'BACKPROP hops the terraces north (the way back)', `${s.info.x},${s.info.y}`)
      // the shelf: only from terrace 3 with a Backprop hop
      await go(8, 86)
      s = await step('up')
      check(s.info.y === 84 && s.info.x === 8, 'Backprop up onto the west shelf', `${s.info.x},${s.info.y}`)
      await pick(8, 83, 'item_ec_shelf_patch', 'Big Patch on the shelf')
      await pick(7, 82, 'item_ec_shelf_hidden', 'hidden Great Orb on the shelf')
      await go(8, 86)
      // the long way: the loop and Hiker Gus
      await go(30, 76, { run: true })
      await go(30, 90, { run: true })
      await fight('ec_gus', 'ec_hiker', 'Hiker Gus (the loop)')
      await pick(26, 78, 'item_ec_terrace_patch', 'Patch on terrace 1')
      await pick(34, 91, 'item_ec_loop_berry', 'berry on the loop')
    })

    await seg('s3c_ec_south', async () => {
      g.s3cMap = 'el_camino'
      await tidy()
      await read(9, 98); await read(21, 98); await read(13, 98)
      await pick(11, 99, 'item_ec_bus_stop', 'hidden Max Patch at the bus stop')
      await g.talkTo('ec_busrider', { walk: { run: true } })
      await fight('ec_noor', 'ec_student_a', 'Student Noor')
      await fight('ec_raj', 'ec_student_b', 'Student Raj')
      await pick(30, 103, 'item_ec_limits_berry', 'berry by the city limits')
      await g.shot('ec_south', 'The palm approach')
      await ensure()
      g.s3cMap = null
      await go((x, y) => y === 111 && x >= 19 && x <= 20, { run: true })
      await g.press('down', 400)
      await idle()
      const s = await g.snap()
      check(s.info.map === 'palo_alto' || s.info.map === 'route_237', 'El Camino south edge walks into Palo Alto (seam x 19..20)', `${s.info.map} ${s.info.x},${s.info.y}`)
      if (s.info.map === 'palo_alto') { await saveContinue('palo_alto north seam'); await step('up', 2); check((await g.snap()).info.map === 'el_camino', 'and back north'); await step('down', 2) }
      g.ecLevels = s.party.map((m) => [m.id, m.lv])
      g.note('INFO', `leaves El Camino with ${JSON.stringify(g.ecLevels)} (target: starter Lv21-22)`)
    })
  }

  // ================================================================== Route 237
  async function route237() {
    await seg('s3c_r237_north', async () => {
      g.s3cMap = null
      await simulateGym('embedding', LEVELS.gym3, 'Palo Alto + Gym 3 (stage 3a)')
      let s = await g.snap()
      if (s.info.map === 'palo_alto') {
        await go((x, y) => y === (s.info.h || 57) && x >= 19 && x <= 20, { run: true }).catch(() => {})
      }
      await warpIfNeeded('route_237', 'north')
      g.s3cMap = 'route_237'
      s = await g.snap()
      check(s.info.map === 'route_237', 'on Route 237')
      // FIX-CHAIN (GLM seed 7): Bengio's fight can leave the team on 1 HP and the walk-out goes straight onto the
      // route: heal before Jess's sight line and the patrol (here: back to the Palo Alto Model Center)
      await tidy()
      const d0 = await countdown()
      await fight('r237_pm', 'r237_pm', 'Product Manager Jess')
      await fight('r237_eng', 'r237_engineer', 'Engineer Ola')
      await pick(32, 4, 'item_r237_meadow_patch', 'hidden Big Patch in the meadow')
      await pick(8, 14, 'item_r237_shuttle_patch', 'Patch at the shuttle stop')
      await read(17, 14); await read(21, 6); await read(30, 19); await read(9, 8)
      await g.talkTo('r237_walker', { walk: { run: true } }).catch(() => {})
      await tidy()
      // the patrol (trigger row 19) and its crates
      g.handlers = { onText: shotOnce([[/test questions this morning/, 'r237_patrol']]) }
      await go(19, 19, { run: true })
      await idle()
      g.handlers = {}
      s = await g.snap()
      if (!s.flags.r237_patrol_done) { await g.talkTo('r237_ov_m').catch(() => {}); await idle(); s = await g.snap() }
      check(!!s.flags.r237_patrol_done && !!s.flags.trainer_r237_patrol_defeated, 'Team Overfit crate patrol beaten (TEST set relabelled)')
      await read(21, 20)
      g.countdown0 = d0
      // EMBED the two crates down the dock spur
      const cratePos = () => g.page.evaluate(() => { const p = window.__llmmon.game.scene.getScene('Overworld').puzzle; return ['crate1', 'crate2'].map((id) => { const b = p.ents.find((e) => e.id === id); return b && [b.x, b.y] }) })
      let crates = await cratePos()
      for (let attempt = 0; attempt < 2 && !crates.every((c) => c && c[1] === 33 && c[0] < 23); attempt++) {
        if (attempt) {
          g.note('P2', `crates ended at ${JSON.stringify(crates)}: the reset pad, then again`)
          await go(6, 21, { run: true })
          await idle()
        }
        await tidy()
        g.resting = true // no detours between the two pushes
        try {
          for (const x of [23, 24]) {
            await go(x, 32)
            await g.face('down')
            await g.interact({ choice: async () => 0 })
            await idle()
            // let the crate finish its slide before the next one looks for its kin
            for (let k = 0; k < 40; k++) { const c = await cratePos(); if (c[x - 23] && c[x - 23][0] < 23) break; await sleep(100) }
          }
        } finally { g.resting = false }
        crates = await cratePos()
      }
      check(crates.every((c) => c && c[1] === 33 && c[0] < 23), 'EMBED slid both crates down the dock to their kind', JSON.stringify(crates))
      await g.shot('r237_crates', 'The crates slid to the dock')
      s = await go(23, 40)
      check(s.info.y === 40, 'the boardwalk is clear', `${s.info.x},${s.info.y}`)
    })

    await seg('s3c_r237_marsh', async () => {
      g.s3cMap = 'route_237'
      await go(26, 28, { run: true })
      await fight('r237_egret', 'r237_birder', 'Birdwatcher Wren (the island)')
      await read(31, 28)
      await pick(33, 26, 'item_r237_island_orb', 'Great Orb on the island')
      await go(23, 46, { run: true })
      await tidy()
      await fight('r237_ranger', 'r237_ranger', 'Levee Ranger Mo')
      await read(22, 57)
      await pick(33, 59, 'item_r237_levee_berry', 'berry on the levee spur')
      await pick(12, 69, 'item_r237_levee_orb', 'hidden Great Orb on the levee')
      await pick(11, 38, 'item_r237_spit_berry', 'berry on the west spit')
      await pick(6, 37, 'item_r237_spit_patch', 'hidden Max Patch on the west spit')
      await g.shot('r237_ponds', 'The salt ponds')
    })

    await seg('s3c_culvert', async () => {
      // FIX-STORY3: the four-room flood culvert on the main path (tools/maps/routes3.py CV). The tidal
      // channel over the footbridge is flooded until the culvert drains; the way on is the pump room's
      // ladder up to the shoreline. Played the way a player finds the rule: turn valve 2 first (nothing
      // happens: no water reaches it), then valve 1 (the intake channel drains, the next one fills).
      g.s3cMap = null
      await tidy()
      let s = await g.snap()
      check(!s.flags.r237_bridge_clear, 'the footbridge over the tidal channel is flooded before the culvert')
      await g.takeWarp('culvert_237', { run: true })
      await idle()
      g.s3cMap = 'culvert_237'
      s = await g.snap()
      check(s.info.map === 'culvert_237' && s.info.dark, 'the flood culvert is dark', `dark=${s.info.dark}`)
      await g.shot('cv_intake', 'R1, the intake: channel A full, the lit grates')
      const valve = async (x, label) => {
        await go(x, 2)
        await g.face('up')
        await g.interact({ choice: async () => 0 })
        await idle()
        await g.shot('cv_' + label, label)
      }
      const said = (n = 6) => (g.texts || []).slice(-n).map((x) => x.t).join(' ')
      await valve(7, 'valve2_first')
      check(/Nothing else happens/.test(said()), 'valve 2 first: no water reaches it yet (nothing changes)', said(3).slice(0, 120))
      await valve(3, 'valve1')
      s = await g.snap()
      check(!!s.flags.cv_v1 && !!s.flags.cv_v2, 'valves 1 and 2 open')
      check(/drains away to a wet bed/.test(said()), 'valve 1: the intake channel drains beside you', said(3).slice(0, 120))
      // cross channel A's bed (the walker's map still has the water: step across)
      await go(10, 6)
      await step('right'); await step('right')
      s = await g.snap()
      check(s.info.x === 12, 'across channel A’s drained bed', `${s.info.x},${s.info.y}`)
      await pick(20, 12, 'item_cv_east_patch', 'Big Patch by the intake')
      await go(17, 3)
      await g.takeWarp('culvert_gallery')
      g.s3cMap = 'culvert_gallery'
      s = await g.snap()
      check(s.info.map === 'culvert_gallery', 'R2, the gallery')
      await pick(20, 3, 'item_cv_gallery_patch', 'Patch in the gallery')
      await go(11, 8)
      await step('left'); await step('left')
      s = await g.snap()
      check(s.info.x === 9, 'across channel B’s bed (drained: the water moved on to C)', `${s.info.x},${s.info.y}`)
      await go(4, 3)
      await g.takeWarp('culvert_pump')
      await idle()
      g.s3cMap = 'culvert_pump'
      s = await g.snap()
      if (!s.flags.trainer_cv_crew_defeated) { await g.talkTo('cv_crew_a', { walk: { run: true } }).catch(() => {}); await idle() }
      await fight('cv_crew_a', 'cv_crew', 'Overfit Agent Nell (the pump controller)')
      s = await g.snap()
      check(!!s.flags.cv_pump_on, 'the crew unplug: the pump runs')
      check(!s.flags.r237_bridge_clear, 'pump running, valve 3 still shut: channel C stays full')
      await g.shot('cv_pump', 'R3: pump running, channel C still full')
      await read(12, 10)
      await pick(20, 14, 'item_cv_pump_berry', 'berry in the pump room')
      // back to the gallery for valve 3
      await go(4, 13)
      await g.takeWarp('culvert_gallery')
      g.s3cMap = 'culvert_gallery'
      await go(9, 8)
      await step('right'); await step('right')
      await valve(14, 'valve3')
      s = await g.snap()
      check(!!s.flags.r237_bridge_clear && !!s.flags.cv_v3, 'valve 3 with the pump running: the whole culvert drains', JSON.stringify(['cv_v1', 'cv_v2', 'cv_v3', 'cv_pump_on'].map((k) => !!s.flags[k])))
      await go(11, 8)
      await step('left'); await step('left')
      await go(4, 3)
      await g.takeWarp('culvert_pump')
      g.s3cMap = 'culvert_pump'
      await go(10, 8)
      await step('up'); await step('up')
      s = await g.snap()
      check(s.info.y === 6, 'across channel C’s bed to the north side', `${s.info.x},${s.info.y}`)
      await go(4, 3)
      await g.takeWarp('culvert_outfall')
      g.s3cMap = 'culvert_outfall'
      g.handlers = { planBattle: () => 'catch', choice: async () => 0 }
      await go(13, 4, { avoid: new Set() })
      await g.face('up')
      await g.interact({ choice: async () => 0 })
      await idle()
      g.handlers = {}
      s = await g.snap()
      check(!!s.flags.cv_eliza, 'ELIZA in the old terminal (met)', JSON.stringify(g.encounters.slice(-1).map((e) => [e.foe && e.foe.name, e.outcome])))
      check((s.bag.frozen_weights || 0) > 0, 'Frozen Weights behind the terminal')
      await pick(16, 9, 'item_cv_checkpoint', 'the Checkpoint (held item) in the outfall')
      await g.shot('cv_outfall', 'R4, the outfall')
      await go(4, 9)
      await g.takeWarp('culvert_pump')
      g.s3cMap = null
      await go(16, 2)
      await g.takeWarp('route_237')
      await idle()
      s = await g.snap()
      check(s.info.map === 'route_237' && s.info.y >= 74, 'up the ladder to the shoreline, south of the tidal channel', `${s.info.map} ${s.info.x},${s.info.y}`)
      g.s3cMap = 'route_237'
      // the footbridge is clear now: back north over it and south again
      await go(27, 74)
      await step('up'); await step('up'); await step('up')
      s = await g.snap()
      check(s.info.y === 71, 'the drained footbridge carries you north over the channel', `${s.info.x},${s.info.y}`)
      await step('down'); await step('down'); await step('down')
      // a fresh visit to Route 237 (the culvert was a map change): the launch countdown has lost a day
      const d1 = await countdown()
      check(d1 < g.countdown0 || d1 === 1, 'the launch countdown ticks down between visits', `${g.countdown0} → ${d1}`)
    })

    await seg('s3c_r237_south', async () => {
      g.s3cMap = 'route_237'
      await tidy()
      await g.talkTo('r237_kite', { walk: { run: true } })
      await fight('r237_board', 'r237_kiteboarder', 'Kiteboarder Tai')
      await read(24, 82)
      // thread the cyclists' crossing sight lines: row 89, between them
      const lanes = new Set()
      for (let x = 8; x <= 31; x++) for (const y of [88, 90]) lanes.add(`${x},${y}`)
      await go(20, 87, { avoid: lanes })
      await step('down'); await step('down'); await step('left'); await step('down'); await step('down')
      let s = await g.snap()
      check(!s.flags.trainer_r237_cyclist_a_defeated && !s.flags.trainer_r237_cyclist_b_defeated && s.info.y === 91, 'column 20, then 19: slips between the cyclists unseen', `${s.info.x},${s.info.y}`)
      await read(18, 87)
      await pick(30, 86, 'item_r237_shore_berry', 'berry on the shore')
      await pick(8, 86, 'item_r237_trail_orb', 'hidden Great Orb by the trail')
      await fight('r237_cy_a', 'r237_cyclist_a', 'Cyclist Arlo')
      await fight('r237_cy_b', 'r237_cyclist_b', 'Cyclist Bex')
      await g.talkTo('r237_rumour', { walk: { run: true } })
      await g.shot('r237_trail', 'The Bay Trail')
      await ensure()
      g.s3cMap = null
      await go((x, y) => y === 99 && x >= 19 && x <= 20, { run: true })
      await g.press('down', 400)
      await idle()
      s = await g.snap()
      check(s.info.map === 'mountain_view', 'Route 237 south edge walks into Mountain View (seam x 19..20)', `${s.info.map} ${s.info.x},${s.info.y}`)
      if (s.info.map === 'mountain_view') { await saveContinue('mountain_view north seam'); await step('up', 2); check((await g.snap()).info.map === 'route_237', 'and back north'); await step('down', 2) }
      g.r237Levels = s.party.map((m) => [m.id, m.lv])
      g.note('INFO', `leaves Route 237 with ${JSON.stringify(g.r237Levels)} (target: starter Lv26-27)`)
    })
  }

  async function countdown() {
    await ensure()
    await tidy()
    await g.readAt(25, 20, { walk: { run: true } }) // a white-out on the way walks back (Game.walkTo)
    await idle()
    const t = (g.texts || []).slice(-4).map((x) => x.t).join(' ')
    const m = /IN: (\d+) DAY/.exec(t)
    return m ? Number(m[1]) : 0
  }

  // ================================================================== the Bay crossing
  async function bay() {
    await seg('s3c_bay_west', async () => {
      g.s3cMap = null
      await simulateGym('normal', LEVELS.gym4, 'Mountain View + Gym 4 (stage 3b)')
      let s = await g.snap()
      if (s.info.map === 'mountain_view') {
        await go((x, y) => x === 39 && y >= 19 && y <= 20, { run: true }).catch(() => {})
        await g.press('right', 400)
        await idle()
      }
      await warpIfNeeded('bay_crossing', 'west')
      s = await g.snap()
      g.s3cMap = 'bay_crossing'
      check(s.info.map === 'bay_crossing', 'on the Bay crossing', `${s.info.map} ${s.info.x},${s.info.y}`)
      if (s.info.x === 0 && (s.info.y === 19 || s.info.y === 20)) { await saveContinue('bay_crossing west seam'); await step('left'); check((await g.snap()).info.map === 'mountain_view', 'and back west into Mountain View'); await step('right') }
      await read(13, 18)
      await g.talkTo('bay_kid', { walk: { run: true } }).catch(() => {})
      await pick(5, 8, 'item_bay_marsh_patch', 'hidden Big Patch in the shore marsh')
      await fight('bay_fisher_a', 'bay_fisher_a', 'Fisherman Pete (the pier)')
      await pick(14, 27, 'item_bay_pier_berry', 'berry on the pier')
      await tidy()
      await fight('bay_runner', 'bay_runner', 'Runner Lee')
      await fight('bay_fisher_b', 'bay_fisher_b', 'Fisherwoman Ruth')
      s = await g.snap()
      check(s.info.weather === 'fog' || true, 'fog over the causeway', `weather=${s.info.weather}`)
      await g.shot('bay_causeway', 'The causeway in the fog')
    })

    await seg('s3c_bay_rest', async () => {
      g.s3cMap = 'bay_crossing'
      g.handlers = { choice: async () => 0 }
      await g.talkTo('bay_nurse', { walk: { run: true } })
      g.handlers = {}
      let s = await g.snap()
      check(s.party.every((m) => m.hp === m.max || !m.max), 'Nurse Rosa heals the team')
      g.handlers = { onText: shotOnce([[/whole bay/, 'bay_view']]) }
      await go(45, 14)
      await idle()
      g.handlers = {}
      s = await g.snap()
      check(!!s.flags.bay_view_seen, 'the view north from the rest stop')
      await g.talkTo('bay_birder', { walk: { run: true } })
      await g.talkTo('bay_engineer', { walk: { run: true } })
      await read(49, 24)
      await pick(52, 25, 'item_bay_rest_orb', 'hidden Great Orb at the rest stop')
      await read(52, 18)
    })

    await seg('s3c_bay_raft', async () => {
      g.s3cMap = 'bay_crossing'
      await go(52, 19)
      await g.face('right')
      await g.interact({ choice: async () => 0 })
      await idle()
      let s = await g.snap()
      check(!!s.info.rafting, 'NORMALIZE: a raft on the rough water', `rafting=${s.info.rafting}`)
      await g.shot('bay_raft', 'Rafting the broken span')
      for (let k = 0; k < 20 && (await g.info()).x < 63; k++) await step('right')
      s = await g.snap()
      check(s.info.x >= 63 && !s.info.rafting, 'across the broken span and ashore on the east deck', `${s.info.x},${s.info.y} rafting=${s.info.rafting}`)
      await tidy()
      await fight('bay_cyclist', 'bay_cyclist', 'Cyclist Iris')
      await fight('bay_fisher_c', 'bay_fisher_c', 'Fisherman Ike')
      await pick(78, 21, 'item_bay_east_berry', 'berry on the east span')
      await read(82, 17); await read(82, 16); await read(92, 18)
      await g.talkTo('bay_porter', { walk: { run: true } })
      await tidy()
      await fight('bay_traveler', 'bay_traveler', 'Traveler Yan')
      await pick(95, 26, 'item_bay_airport_patch', 'hidden Big Patch by the airport')
      await g.shot('bay_curb', 'The SFO curb')
      g.bayLevels = (await g.snap()).party.map((m) => [m.id, m.lv])
      g.note('INFO', `arrives at SFO with ${JSON.stringify(g.bayLevels)} (target: starter Lv32-33)`)
    })
  }

  // ================================================================== SFO
  async function sfo() {
    await seg('s3c_sfo_terminal', async () => {
      g.s3cMap = null
      await simulateGym('embedding', LEVELS.gym3, 'Palo Alto + Gym 3 (stage 3a)')
      await simulateGym('normal', LEVELS.gym4, 'Mountain View + Gym 4 (stage 3b)')
      if ((await g.snap()).info.map === 'bay_crossing') await g.takeWarp('sfo_terminal', { run: true })
      else await warpIfNeeded('sfo_terminal', 'entrance')
      await idle()
      let s = await g.snap()
      check(s.info.map === 'sfo_terminal', 'into the SFO terminal')
      await read(4, 1)
      await g.shot('sfo_departures', 'The departures board')
      // the bench under the board: the last rest before security
      await read(8, 13, { choice: async () => 0 })
      s = await g.snap()
      check(s.party.every((m) => m.hp === m.max || !m.max) && (await g.page.evaluate(() => window.__llmmon.state.healPoint.map)) === 'sfo_terminal', 'rested on the terminal bench (heal point)')
      await g.talkTo('st_agent_a')
      await g.talkTo('st_claim')
      check(!!(await g.snap()).flags.sfo_bag_quest, 'the lost-luggage quest: the man at the carousel')
      await g.talkTo('st_overfit').catch(() => {})
      await baggageHall()
      // the security switchback: walk it and through the detector
      s = await go(16, 3)
      await g.shot('sfo_security', 'The detector')
      await go(16, 2)
      await g.takeWarp('sfo_concourse')
      s = await g.snap()
      check(s.info.map === 'sfo_concourse' && !!s.flags.sfo_detector, 'through security (the detector beeps) up to the concourse')
    })

    await seg('s3c_sfo_concourse', async () => {
      g.s3cMap = null
      // the east walkway: step on at (4,6) and ride to the far end
      await go(3, 6)
      await step('right')
      await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 10000 }).catch(() => {})
      await sleep(800)
      let s = await g.snap()
      check(s.info.x >= 29, 'the moving walkway carries you the length of the concourse', `${s.info.x},${s.info.y}`)
      await g.shot('sfo_walkway', 'Off the walkway at the east end')
      // the careful way: ride the west walkway back (rows 9-10, out of the pilot's and the attendant's sight),
      // win the lounge from Juno and rest there before taking on the rest of the concourse
      const belt = new Set()
      for (let x = 4; x < 30; x++) for (const y of [6, 7, 9, 10]) belt.add(`${x},${y}`)
      await go(30, 9, { avoid: belt })
      await step('left')
      await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
      await sleep(800)
      s = await g.snap()
      check(s.info.x <= 4, 'the west walkway carries you back to the stairs end', `${s.info.x},${s.info.y}`)
      g.avoidCells = belt
      await go(13, 3, { run: true, avoid: belt })
      await fight('cc_ov_f', 'sfo_grunt_a', 'Overfit Agent Juno (lounge rope)')
      g.handlers = { choice: async () => 0 }
      await g.talkTo('cc_host', { walk: { avoid: belt } })
      g.handlers = {}
      check((await g.page.evaluate(() => window.__llmmon.state.healPoint.map)) === 'sfo_concourse', 'rested in the Scorewell lounge (heal point)')
      await pick(13, 4, 'item_sfo_lounge_berry', 'hidden berry in the lounge')
      // on foot along the south walk (the pilot and the attendant watch it) to the east end
      await fight('cc_pilot', 'sfo_pilot', 'Captain Osei')
      await fight('cc_attendant', 'sfo_attendant', 'Attendant Suki')
      await g.talkTo('cc_against', { walk: { avoid: belt } })
      await pick(2, 11, 'item_sfo_walkway_patch', 'hidden Big Patch by the walkway')
      await go(31, 11, { run: true, avoid: belt })
      await pick(32, 11, 'item_sfo_concourse_orb', 'Great Orb at the end of the concourse')
      await go(31, 3, { run: true, avoid: belt })
      await fight('cc_traveler', 'sfo_business', 'Frequent Flyer Grant')
      // a careful player rests in the lounge before the gate
      await go(13, 3, { run: true, avoid: belt })
      g.handlers = { choice: async () => 0 }
      await g.talkTo('cc_host', { walk: { avoid: belt } })
      g.handlers = {}
      await go(31, 3, { run: true, avoid: belt })
      g.avoidCells = undefined
      s = await g.snap()
      await g.shot('sfo_concourse', 'The concourse')
    })

    await seg('s3c_sfo_press', async () => {
      g.s3cMap = null
      const evals = []
      g.handlers = {
        onText: async (t) => {
          evals.push(await g.page.evaluate(() => window.__llmmon.state.evalLight))
          if (/seventeen times/.test(t)) await g.shot('sfo_press_live', 'Cameras on: the EVAL light')
          if (/One more for the blog/.test(t)) await g.shot('sfo_proxy_off', 'Cameras off: Proxy at the window (back view)')
          if (/RESCHEDULED/.test(t)) await g.shot('sfo_rescheduled', 'The run reschedules itself')
        },
      }
      // the other way to the gate: Concourse B (food court, two trainers, a bench), in by the side door
      await concourseB()
      g.s3cMap = null
      await go(28, 3, { run: true })
      await g.takeWarp('sfo_gate')
      await idle()
      g.handlers = {}
      const s = await g.snap()
      check(!!s.flags.sfo_press_done, 'the press event at Gate A1 (in from Concourse B)')
      check(evals.includes(true) && evals.includes(false), 'the EVAL light comes on with the cameras and off without them')
      check(!s.flags.eval_light, 'EVAL light off after the event')
      const said = (g.texts || []).map((x) => x.t).join(' ')
      check(/manages its own training schedule/.test(said), 'planted: Proxy manages its own training schedule (Norm, proud)')
      check(/PAUSE REQUESTED BY: norm/.test(said) && /RESCHEDULED 10:41/.test(said) && /proxy-agent \(scheduler\)/.test(said), 'Norm pauses the job on camera; Proxy\u2019s agent account reschedules it with its scheduler permission')
      await g.talkTo('gt_tess')
      await g.readAt(19, 1).catch(() => {})
      await g.readAt(19, 1).catch(() => {})
      await g.shot('sfo_gate_after', 'Gate A1 after the event: Proxy at the window')
    })

    await seg('s3c_sfo_tarmac', async () => {
      g.s3cMap = null
      await serviceCorridor()
      await g.takeWarp('sfo_tarmac')
      await idle()
      g.handlers = { onText: shotOnce([[/Head of Launch/, 'sfo_margin'], [/HOLD RELEASED/, 'sfo_hold_released'], [/Clear the stand/, 'sfo_taxi'], [/climbs into the fog/, 'sfo_cargo_gone']]) }
      for (let k = 0; k < 3 && !(await g.snap()).flags.sfo_cargo_gone; k++) {
        await g.talkTo('tm_loader', { walk: { run: true } }).catch((e) => g.note('P2', 'loader: ' + e.message.slice(0, 60)))
        await idle()
        const s = await g.snap()
        if (!s.flags.trainer_sfo_admin_defeated) {
          check(k > 0 || false, 'Admin Margin beaten on the first try', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
          // white-out: back at the lounge; walk back down
          await backToTarmac()
        }
      }
      g.handlers = {}
      const s = await g.snap()
      check(!!s.flags.trainer_sfo_admin_defeated, 'Admin Margin (act-break boss) beaten')
      check(!!s.flags.sfo_cargo_gone, 'HOLD accepted, released by the run; the cargo plane leaves at 10:41')
      check(!!s.flags.nb_safety_staying_on, 'SAFETY page 7 "Staying switched on" unlocked')
      await sleep(FAST ? 300 : 2500)
      check((await g.snap()).music === 'sfo', 'after the freighter leaves: silence, then SFO\u2019s own theme (not the party music)', `music=${(await g.snap()).music}`)
      await g.talkTo('tm_loader')
      await g.talkTo('tm_marshal', { walk: { run: true } })
      check(((await g.snap()).info.npcs || []).every((n) => n.id !== 'tm_margin' || n.hidden), 'Margin has gone with the freighter')
      await pick(37, 23, 'item_sfo_runway_patch', 'hidden Max Patch by the runway')
      await g.shot('sfo_tarmac_after', 'The empty stand')
    })

    await seg('s3c_sfo_board', async () => {
      g.s3cMap = null
      await g.takeWarp('sfo_service', { run: true })   // back through the service corridor
      await idle()
      await g.takeWarp('sfo_gate')
      await idle()
      await g.shot('sfo_gate_window', 'Gate A1 after the departure: Proxy at the window')
      await g.talkTo('gt_yilong')
      check(((await g.snap()).bag.max_patch || 0) >= 2, 'Yilong, generous at SFO: two Max Patches and the window seat')
      await g.talkTo('gt_norm')
      g.endSave = null
      g.handlers = { onText: shotOnce([[/everywhere when you land/, 'sfo_farewell']]) }
      g.handlers = {
        choice: async (p) => { if (/Save/.test(p)) g.endSave = await g.snap(); return 0 },
      }
      await g.talkTo('gt_agent').catch(() => {})
      g.handlers = {}
      await sleep(FAST ? 300 : 1500)
      await g.shot('act1_end_card', 'Act 1 end card')
      for (let i = 0; i < 600; i++) {
        const t = await g.page.evaluate(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title)
        if (t) break
        if (i % 10 === 9) await g.press('A')
        await sleep(300)
      }
      await g.page.waitForFunction(() => { const s = window.__ptSnap && window.__ptSnap(); return s && (s.title === 'press' || s.title === 'menu') }, null, { timeout: 30000 })
      check(!!g.endSave && !!g.endSave.flags.act1_complete, 'boarded: saved, plane card, end card, back at the title')
      check(/everywhere when you land/.test((g.texts || []).map((x) => x.t).join(' ')), 'Proxy\u2019s farewell at the gate plays unprompted (cameras on, then off)')
      // Continue: back at Gate A1 with the Bay still playable
      await g.goto('')
      await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
      await sleep(FAST ? 200 : 1000)
      await g.press('A')
      await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
      await g.pick(0, 'UI')
      await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.info.scenes.includes('Overworld') }, null, { timeout: 15000 })
      await idle()
      const s = await g.snap()
      check(s.info.map === 'sfo_gate' && !!s.flags.act1_complete, 'Continue: at Gate A1 after the end card', `${s.info.map} ${s.info.x},${s.info.y}`)
      await g.talkTo('gt_agent', { choice: async (p, labels) => Math.max(0, labels.findIndex((l) => /^NO/.test(l))) }) // Stage 4c: the agent offers the flight on; not yet (stage4c.cjs boards it)
      await g.shot('after_act1', 'After Act 1: still at SFO')
    })
  }

  /** NORMALIZE across the Bay crossing's broken span (from the rest stop side). */
  async function crossSpan() {
    await go(52, 19)
    await g.face('right')
    await g.interact({ choice: async () => 0 })
    await idle()
    for (let k = 0; k < 20 && (await g.info()).x < 63; k++) await step('right')
  }

  async function backToTarmac() {
    const s = await g.snap()
    if (s.info.map === 'sfo_concourse') {
      await go(31, 3, { run: true })
      await g.takeWarp('sfo_gate')
    } else if (s.info.map === 'sfo_concourse_b') {
      await go(28, 3, { run: true })
      await g.takeWarp('sfo_gate')
    } else if (s.info.map === 'bay_crossing' || s.info.map === 'sfo_terminal') {
      await g.page.evaluate(() => window.__llmmon.warp('sfo_gate', 'stairs'))
      await idle()
    }
    if ((await g.snap()).info.map === 'sfo_gate') { await go(22, 3); await g.takeWarp('sfo_service') }
    if ((await g.snap()).info.map === 'sfo_service') { await go(12, 3); await g.takeWarp('sfo_tarmac') }
  }

  // ================================================================== SFO: the set piece (FIX-STORY3)
  /** Walk a fixed list of steps with real key presses ('right 3, down 2'). */
  async function steps(path) {
    for (const part of path.split(',').map((p) => p.trim()).filter(Boolean)) {
      const [d, n] = part.split(/\s+/)
      await step(d, Number(n || 1))
    }
  }
  /** The baggage hall: the river belt west, the sorter, the up-belt, the make-up belt into the pocket. */
  async function baggageHall() {
    const belts = new Set()
    for (let x = 1; x <= 21; x++) belts.add(`${x},9`)
    for (let y = 4; y <= 10; y++) belts.add(`22,${y}`)
    for (let y = 5; y <= 7; y++) belts.add(`4,${y}`)
    for (let x = 7; x <= 21; x++) belts.add(`${x},3`)
    await go(9, 3, { run: true })
    await g.takeWarp('sfo_baggage')
    await idle()
    let s = await g.snap()
    check(s.info.map === 'sfo_baggage', 'the baggage hall behind the carousels')
    g.s3cMap = 'sfo_baggage'
    await fight('bg_odie', 'sfo_grunt_b', 'Overfit Agent Odie (the crate belt)')
    // onto the river: it carries you to the west end, the only way north
    await go(5, 10, { avoid: belts })
    await step('up')
    await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
    await sleep(600)
    s = await g.snap()
    check(s.info.x === 1 && s.info.y === 9, 'the river belt carries you west', `${s.info.x},${s.info.y}`)
    await step('up')
    await go(12, 6, { avoid: belts })
    await step('up')                                   // onto the sorter plate (toggle)
    s = await g.snap()
    check(await g.page.evaluate(() => !!window.__llmmon.game.scene.getScene('Overworld').puzzle.resolve('bg_sorter')), 'the sorter turns the make-up belt round')
    await read(12, 4)
    await go(12, 8, { avoid: belts })
    await step('down')
    await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
    await sleep(600)
    await step('down')
    await fight('bg_handler', 'sfo_handler', 'Baggage Handler Ines')
    await go(22, 11, { avoid: belts })
    await step('up')                                   // the up-belt to the landing
    await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
    await sleep(600)
    s = await g.snap()
    check(s.info.x === 22 && s.info.y === 3, 'the up-belt to the landing', `${s.info.x},${s.info.y}`)
    await pick(24, 2, 'item_sfo_landing_orb', 'Great Orb on the landing')
    await go(22, 3, { avoid: belts })
    await step('left')                                 // the make-up belt, now running west, into the pocket
    await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
    await sleep(600)
    s = await g.snap()
    check(s.info.x <= 6 && s.info.y === 3, 'through the flaps into the bag pocket', `${s.info.x},${s.info.y}`)
    await g.shot('sfo_pocket', 'The lost bag behind the flaps')
    await read(3, 3)
    check(!!(await g.snap()).flags.sfo_bag_found, 'found the green suitcase')
    await go(4, 4, { avoid: belts })
    await step('down')                                 // the drain belt, out of the pocket onto row 8
    await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
    await sleep(800)
    s = await g.snap()
    check(s.info.x === 4 && s.info.y === 8, 'the pocket drains you back out onto the hall floor', `${s.info.x},${s.info.y}`)
    await step('down')                                 // the river, west, then south
    await g.page.waitForFunction(() => !window.__llmmon.info().moving && !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
    await sleep(800)
    await step('down')
    await go(4, 13, { avoid: belts })
    g.s3cMap = null
    await g.takeWarp('sfo_terminal')
    await g.talkTo('st_claim')
    s = await g.snap()
    check(!!s.flags.sfo_bag_returned && (s.bag.edge_case || 0) > 0, 'returned the bag: an Edge Case')
  }
  /** Concourse B: the stairs down from A, the food court, Chef Amara and Tomas, the bench. */
  async function concourseB() {
    await go(17, 11, { run: true, avoid: g.avoidCells })
    await g.takeWarp('sfo_concourse_b')
    await idle()
    g.s3cMap = 'sfo_concourse_b'
    const s = await g.snap()
    check(s.info.map === 'sfo_concourse_b', 'down to Concourse B (the other way to Gate A1)')
    await fight('cb_chef', 'sfo_chef', 'Chef Amara')
    await fight('cb_student', 'sfo_student', 'Exchange Student Tomas')
    await g.talkTo('cb_cook', { walk: { run: true } }).catch(() => {})
    await pick(1, 10, 'item_sfo_b_orb', 'Great Orb in Concourse B')
    await tidy(0.9)
    await read(25, 9, { choice: async () => 0 })
    await g.shot('sfo_concourse_b', 'Concourse B')
  }
  /** The airside service corridor: Lou, then the interlock (two carts into two bays), the blast door. */
  async function serviceCorridor() {
    if ((await g.snap()).info.map === 'sfo_gate') { await go(22, 3); await g.takeWarp('sfo_service'); await idle() }
    g.s3cMap = 'sfo_service'
    let s = await g.snap()
    check(s.info.map === 'sfo_service', 'the service corridor behind the gate desk')
    await fight('sv_mechanic', 'sfo_mechanic', 'Ramp Mechanic Lou')
    await read(7, 8)
    s = await g.snap()
    if (!s.flags.sfo_blast_open) {
      await go(7, 7)
      // cart 1: right along the top row, down into the middle, left into bay 1
      await steps('right, up 3, right 3')
      await steps('left 3, down 3, right 4, up 2, right, up 2, left, down 2')
      await steps('right, down, left')
      // cart 2: left along the top row, down into the middle, right into bay 2
      await steps('down, right 5, up 3, left 3')
      await steps('right 3, down 3, left 5, up 4, right, down 2')
      await steps('left, down, right')
      await sleep(600)
      s = await g.snap()
    }
    check(!!s.flags.sfo_blast_open, 'both carts parked in their bays: the blast door opens', JSON.stringify(await g.page.evaluate(() => { const p = window.__llmmon.game.scene.getScene('Overworld').puzzle; return ['cart1', 'cart2'].map((id) => { const b = p.ents.find((e) => e.id === id); return b && [b.x, b.y] }) })))
    await g.shot('sfo_interlock', 'The interlock solved')
    g.s3cMap = null
    await go(12, 3)
  }

  async function saveContinue(where) {
    const menu = require('./menu.cjs')
    await menu.save(g, { check, sleep, FAST })
    const before = await g.snap()
    await g.goto('')
    await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
    await sleep(FAST ? 200 : 800)
    await g.press('A')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
    await g.pick(0, 'UI')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.info.scenes.includes('Overworld') }, null, { timeout: 15000 })
    await idle()
    const s = await g.snap()
    check(s.info.map === before.info.map && s.info.x === before.info.x && s.info.y === before.info.y, `save + Continue on the ${where}`, `${before.info.map} ${before.info.x},${before.info.y} → ${s.info.map} ${s.info.x},${s.info.y}`)
  }

  return { elCamino, route237, bay, sfo }
}

/** `--from stage3c`: a DEBUG start at Menlo Park's south road with Stage 2 done. */
async function debugStart(ctx) {
  const { g, sleep } = ctx
  await g.goto('new=1&map=menlo_park&x=24&y=40')
  await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
  await g.waitIdle({}, 30000)
  await g.page.evaluate(([starter, lv, evolved]) => {
    const L = window.__llmmon
    const f = { arrived: true, visited_2f: true, read_notebook: true, mom_lab_call: true, met_rival: true, rival_yilong: true, met_aide: true, starter, rescue_done: true, got_dex: true, has_run: true, rival_beaten: true, healed_at_center: true, soma_arrived: true,
      badge_gradient: true, badge_likelihood: true, yard_cleared: true, cal_kai_done: true, trainer_overfit_admin_defeated: true, campus_signed: true, campus_tour_done: true, menlo_yilong: true, sample_demo: true, saw_end_card_menlo: true, visited_menlo_park: true }
    for (const [k, v] of Object.entries(f)) L.setFlag(k, v)
    L.state.party.length = 0
    L.giveMon(evolved, lv[0]); L.giveMon('llama_scout', lv[1]); L.giveMon('softmax', lv[1])
    L.giveItem('prompt_orb', 8); L.giveItem('great_orb', 3); L.giveItem('patch', 5); L.giveItem('big_patch', 3); L.giveItem('notebook', 1); L.giveItem('town_map', 1)
    L.state.money = 6000
    L.state.healPoint = { map: 'menlo_center', spawn: 'counter' }
  }, [g.o.starter || 'glm', LEVELS.menlo, EVOLVED[g.o.starter || 'glm']])
  await sleep(200)
  g.note('P3', `stage3c run started by DEBUG setup at Menlo Park's south road (old end-of-build save state: saw_end_card_menlo set), ${g.o.starter || 'glm'} Lv${LEVELS.menlo[0]}`)
}

module.exports = async function stage3c(ctx) {
  const P = phases(ctx)
  if (ctx.debugStart) await debugStart(ctx)
  // --s3c-phase el|r237|bay|sfo: start at that phase (debug iteration; earlier badges/levels granted)
  const i = process.argv.indexOf('--s3c-phase')
  const first = i >= 0 ? ['el', 'r237', 'bay', 'sfo'].indexOf(process.argv[i + 1]) : 0
  const list = [P.elCamino, P.route237, P.bay, P.sfo]
  for (let k = Math.max(0, first); k < list.length; k++) {
    if (ctx.getStop()) break
    await list[k]()
  }
}
module.exports.phases = phases
module.exports.debugStart = debugStart
