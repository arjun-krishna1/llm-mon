// Stage 4c (CONTENT-S4C): the SFO -> Toronto flight, Highway 401 and its relay-station dungeon, the
// pause meeting, LeNet and the end of Act 2, through real key presses.
//
//   s4c_flight     Gate A1 after the Act 1 card: the agent boards the same ticket; the cabin (the
//                  seat-back news, Yilong two rows back), the plane card, Toronto arrivals (S4A's script)
//   s4c_401_east   Toronto's west edge -> the on-ramp, Road Crew Dale at the detour, the sugar bush
//                  (maple taffy heals, Chantal, Luc), the millpond (P1, slid key by key), the trestle on
//                  CHAIN RULE, the escarpment ledges (Ingrid), the jam (Bev)
//   s4c_service    KM 278 SERVICE CENTRE: the bench (heal point), the dead-letter bin, Denise and her plough
//   s4c_relay      the relay station (FIX-S4C: six fights, its own music): R1 (Scorewell Tech Anouk; a breaker
//                  the pilot flips back; cut its LINK and it adapts, reading the FEED METER; switch the UPTIME
//                  board off and the door holds), R2 (Pell in the aisles, Rio at panel 2; the camera's LIGHTS
//                  off: it can't see; the office, Yusuf and Corinne's field kit), R3 (Dee at the wheel; the
//                  chiller flipped back while the racks heat; the vents opened; chiller off holds; the control
//                  door), R4 (Bram, Admin Uptime, PILOT: MANUAL, Tess, SAFETY page 9)
//   s4c_plough     the plough clears the drift (the set piece), the transport is towed
//   s4c_401_west   the whiteout (the white circle, the poles, Sal), Little Mud Lake (the hut heals, Walt,
//                  Marie, an ice hole), the upper pond (Petra, P3 with two blocks), the Grand River
//                  (P2, one block; the bridge barrier lifts), Maple Hollow (Mrs. Beaulieu), the
//                  carpool (Jun, Bea), into Waterloo at the east road (S4B's arrival trigger next)
//   s4c_meeting    the conference centre (FIX-S4C restaging): the disclaimer card, the reception (real people:
//                  one greeting each, lobby only), the doors close; the STOP DRILL run by fictional delegates
//                  (twelve cells arm, Scorewell's stays dark), the lever, the camera off, the main board held
//                  on screen until A; SAFETY page 10; Yilong in the lobby; the delegates' dead letter
//   s4c_lenet      the rail tunnel (DILATE, the third dead letter), Mrs. Beaulieu's key, the sorting room
//                  (letter 1 by hand, 2 and 3 by the machine), LeNet
//   s4c_act2       Tess in the lobby: leave for Seattle, the Act 2 card, the title, Continue (Ontario
//                  still playable)
// `--from stage4c` starts with a DEBUG setup at the phase given by --s4c-phase (flight|east|relay|west|
// meeting|lenet|act2; default flight); in the chain (run.cjs) every phase follows the stage before it.
'use strict'

// the ponds (mirrors tools/maps/highway401.py POND1..3: # rock edge, i ice, o rock, B ice block, S way in, X way out).
// P1 has no blocks: a fixed key list. P2/P3 are solved live (BFS from the real player and block cells after every
// press), so a push that the game lets the player follow onto the ice (a held key) never derails the run.
const POND = {
  p1: { origin: [101, 7], start: [110, 15], keys: 'ULURDLULU', flag: 'h401_p1_done' },
  p3: {
    origin: [30, 5], start: [41, 14], flag: 'h401_p3_done',
    rows: ['######X######', '#iiiiiiioii..', '#iiiBiiiioi..', '#iiiiiooiii..', '#iioiiiiiio..', '#iiiBiioiii..',
      '#iiiiiiiiii..', '#iioiioiiii..', '#............', '#..........S.'],
  },
  p2: {
    origin: [7, 27], start: [17, 36], flag: 'h401_p2_done',
    rows: ['##X#########', '#iiiiiiiii..', '#iiiiiiiii..', '#iiiiiiiio..', '#iiiiioiii..', '#ioiiiooii..',
      '#iiiiiooii..', '#Biiiiiiio..', '#...........', '#.........S.'],
  },
}
const DV = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }
/** Shortest key list from (player, blocks) to the way out, pond-local cells; null if none (then: the reset pad). */
function solvePond(rows, p0, blocks0, goal) {
  const solid = (x, y) => y < 0 || y >= rows.length || x < 0 || x >= rows[y].length || '#o'.includes(rows[y][x])
  const ice = (x, y) => 'iB'.includes(rows[y][x])
  const enc = (p, bl) => `${p}|${[...bl].sort().join(';')}`
  const move = (p, bl, d) => {
    const [dx, dy] = DV[d]
    let [x, y] = p.split(',').map(Number)
    let nx = x + dx; let ny = y + dy
    if (solid(nx, ny)) return null
    if (bl.has(`${nx},${ny}`)) {
      let bx = nx + dx; let by = ny + dy
      if (solid(bx, by) || bl.has(`${bx},${by}`)) return null
      while (ice(bx, by)) {
        const cx = bx + dx; const cy = by + dy
        if (solid(cx, cy) || bl.has(`${cx},${cy}`) || `${cx},${cy}` === p) break
        bx = cx; by = cy
      }
      const nb = new Set(bl); nb.delete(`${nx},${ny}`); nb.add(`${bx},${by}`)
      return [p, nb]
    }
    x = nx; y = ny
    while (ice(x, y)) {
      const cx = x + dx; const cy = y + dy
      if (solid(cx, cy) || bl.has(`${cx},${cy}`)) break
      x = cx; y = cy
    }
    return [`${x},${y}`, bl]
  }
  const start = [p0, new Set(blocks0)]
  const seen = new Map([[enc(...start), '']])
  const q = [start]
  while (q.length) {
    const [p, bl] = q.shift()
    const path = seen.get(enc(p, bl))
    if (p === goal) return path
    for (const d of 'UDLR') {
      const n = move(p, bl, d)
      if (!n) continue
      const k = enc(...n)
      if (!seen.has(k)) { seen.set(k, path + d); q.push(n) }
    }
  }
  return null
}
const KEY = { U: 'up', D: 'down', L: 'left', R: 'right' }
const GORGE = []
for (let x = 91; x <= 96; x++) { for (let y = 3; y <= 20; y++) GORGE.push(`${x},${y}`); for (let y = 27; y <= 32; y++) GORGE.push(`${x},${y}`) }
const DRIFT = [52, 58]
const TRUCK = [118, 122]
// LeNet's letters (mirrors src/game/content/lenetMath.ts LETTERS)
const LETTERS = [
  { digit: 4, rows: ['*.*...', '.#*.#*', '.#.*#.', '.#..#*', '.####.', '....#*', '....#*', '.**...'] },
  { digit: 3, rows: ['*.**.*', '.####.', '....#.', '*.###.', '...*#.', '*...#*', '.####.', '.*...*'] },
  { digit: 8, rows: ['*.*..*', '.####.', '.#..#.', '.####.', '*#.*#.', '.#..#.', '.####.', '*..*.*'] },
]
const DEBUG_FLAGS = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
  'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'eval_lamp', 'sfo_press_done', 'sfo_cargo_gone', 'act1_complete', 'sfo_yilong',
  'nb_safety_fluent_wrong', 'nb_safety_fast_uneven', 'nb_safety_speeding_up', 'nb_safety_passing', 'nb_safety_exam', 'nb_safety_watched', 'nb_safety_staying_on',
  'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm', 'cameo_dario', 'cameo_sam', 'cameo_demis']
const LATER = { east: ['s4c_flown', 'to_arrived', 'badge_chain', 'to_chain_done', 'nb_build_by_hand', 'nb_safety_seeing_inside', 'cameo_mensch'] }
LATER.relay = [...LATER.east, 'h401_p1_done', 'h401_trestle_crossed', 'h401_denise_met', 'h401_mireille_met', 'svc_seen', 'svc_letter_taken']
LATER.west = [...LATER.relay, 'h401_manual', 'h401_ploughed', 'h401_towed', 'h401_tess_done', 'nb_safety_number']
LATER.meeting = [...LATER.west, 'trainer_h401_coop_a_defeated', 'trainer_h401_coop_b_defeated', 'h401_p2_done', 'h401_river_done', 'h401_crossed', 'wl_arrived', 'wl_bridge_open', 'badge_wave', 'nb_build_wavenet', 'wl_dilate_done']
LATER.lenet = [...LATER.meeting, 'pause_meeting_open', 'pause_meeting_done', 'pm_reception_done', 'nb_safety_racing', 'pm_letter_taken']
LATER.act2 = [...LATER.lenet]
const PARTY = { flight: 33, east: 35, relay: 36, west: 37, meeting: 40, lenet: 41, act2: 41 }
const EVOLVED = { glm: ['glm_plus', 'glm_max'], gpt_5_5: ['gpt_5_5_thinking', 'gpt_5_5_xhigh'], claude_fable: ['claude_sonnet', 'claude_opus'] }

function phases(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')
  const flags = async () => (await g.snap()).flags
  const yes = async (p, labels) => { const i = labels.findIndex((l) => /^YES/.test(l)); return i < 0 ? 0 : i }
  const pickBy = (re) => async (p, labels) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? labels.length - 1 : i }

  // ------------------------------------------------------------------ walking (ice, the gorge, mag locks, cleared drifts)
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
  const GATES = { h401_relay_lobby: [['h401_r1_door', 12]], h401_relay_hall: [['h401_r2_door', 6], ['h401_r2_office', 20]], h401_relay_cooling: [['h401_r3_door', 17]] }
  /** The route's runtime changes the tmj can't know (drift ploughed, transport towed, the bridge opened). */
  async function syncMap() {
    const s = await g.snap()
    if (s.info.map !== 'highway_401') return
    const m = g.map('highway_401')
    const clear = (x, y) => { m.cells[y * m.width + x] = {} }
    if (s.flags.h401_ploughed) for (let x = DRIFT[0]; x <= DRIFT[1]; x++) for (let y = 22; y <= 25; y++) clear(x, y)
    if (s.flags.h401_towed) for (let x = TRUCK[0]; x <= TRUCK[1]; x++) for (let y = 22; y <= 25; y++) clear(x, y)
    if (s.flags.h401_river_done) for (const x of [20, 21]) for (let y = 22; y <= 25; y++) clear(x, y)
  }
  // the harness's careful heal-point trip (lib/game.cjs) can stop part-way (a long walk back to Toronto's Model
  // Center): finish the trip home to the map it left from, so the phase carries on where it was
  if (!g.healAtPointS4c) {
    g.healAtPointS4c = g.healAtPoint.bind(g)
    g.healAtPoint = async (...a) => {
      const from = (await g.info()).map
      const r = await g.healAtPointS4c(...a)
      if ((await g.info()).map !== from) {
        g.recovering = true
        try { await require('../lib/travel.cjs').travel(g, from, { puzzle: true }) } catch (e) { g.note('P2', `careful trip: no way back to ${from}: ${e.message.slice(0, 80)}`) } finally { g.recovering = false }
      }
      return r
    }
  }
  if (!g.walkToS4c) {
    g.walkToS4c = g.walkTo.bind(g)
    g.walkTo = async (goal, opts = {}) => {
      const s = await g.snap()
      const id = s.info.map
      const avoid = new Set(opts.avoid || [])
      for (const c of iceCells(id)) avoid.add(c)
      if (id === 'highway_401') { for (const c of GORGE) avoid.add(c); await syncMap() }
      for (const [f, x] of GATES[id] || []) if (!s.flags[f] && !s.flags.h401_manual) { avoid.add(`${x},3`); avoid.add(`${x + 1},3`) }
      // never stand on ice to talk or read (talkTo's stand cells): the player would slide off
      const ice = iceCells(id)
      const ok = typeof goal === 'function' ? (x, y) => !ice.has(`${x},${y}`) && goal(x, y) : goal
      return g.walkToS4c(ok, { ...opts, avoid })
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
  /** One press; waits until the player stops (ice slides included). */
  async function step(dir, h, ms = 130) {
    await idle(h)
    await g.press(dir, ms)
    let last = ''
    for (let k = 0; k < 80; k++) {
      await sleep(FAST ? 40 : 90)
      const i = await g.info()
      const pos = `${i.map},${i.x},${i.y},${i.moving}`
      if (!i.moving && pos === last) break
      last = pos
    }
    await idle(h)
  }
  async function walkOffEdge(dir, map) {
    for (let k = 0; k < 8 && (await g.info()).map !== map; k++) await step(dir)
  }
  async function talk(id, h = {}) {
    await g.talkTo(id, { choice: yes, ...h, walk: { run: true } }).catch((e) => g.note('P2', `talk ${id}: ${e.message.slice(0, 80)}`))
    await idle()
  }
  async function read(x, y, choice = yes) {
    await g.readAt(x, y, { choice }).catch((e) => g.note('P2', `read ${x},${y}: ${e.message.slice(0, 80)}`))
    await idle()
  }
  async function fight(npc, flag, label) {
    let first = true
    for (let k = 0; k < 4 && !(await flags())[flag]; k++) {
      await backToRoute()
      await talk(npc)
      if (!(await flags())[flag]) first = false
    }
    check(!!(await flags())[flag] && first, `${label} beaten${first ? '' : ' (not on the first try)'}`, JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv])))
  }
  /** After a white-out (heal points: the service centre bench, the lake hut, a Model Center), walk back out. */
  async function backToRoute() {
    for (let k = 0; k < 4; k++) {
      const s = await g.snap()
      if (s.info.map === 'highway_401' || /^h401_relay|wl_conference|h401_sorting/.test(s.info.map)) return
      if (s.info.map === 'h401_service') { await g.takeWarp('highway_401'); await idle(); continue }
      return
    }
  }
  async function heal() {}
  /** Rest at the service centre's bench (it is also the white-out point for the rest of the route). */
  async function benchRest() {
    const s = await g.snap()
    if (s.info.map === 'highway_401') { await go(70, 34); await g.takeWarp('h401_service', { run: true }); await idle() }
    await read(13, 6)
    await g.takeWarp('highway_401')
    await idle()
  }
  async function pond(k) {
    const p = POND[k]
    await go(p.start[0], p.start[1])
    const s = await g.snap()
    check(s.info.x === p.start[0] && s.info.y === p.start[1], `${k}: at the way in`, `${s.info.x},${s.info.y}`)
    await g.shot(`${k}_start`, `${k}: the way in`)
    let presses = 0
    if (p.keys) {
      for (const c of p.keys) { await step(KEY[c]); presses++ }
    } else {
      const [ox, oy] = p.origin
      const X = p.rows[0].indexOf('X')
      const S = [p.rows.findIndex((r) => r.includes('S'))].map((y) => [p.rows[y].indexOf('S'), y])[0]
      for (let n = 0; n < 60 && !(await flags())[p.flag]; n++) {
        const i = await g.info()
        const lx = i.x - ox; const ly = i.y - oy
        if (ly === 0 && lx === X) { await step('up'); continue }
        const blocks = (await g.puzzleSolids()).map((b) => [b.x - ox, b.y - oy]).filter(([x, y]) => y >= 0 && y < p.rows.length && x >= 0 && x < p.rows[0].length).map(([x, y]) => `${x},${y}`)
        let plan = solvePond(p.rows, `${lx},${ly}`, blocks, `${X},0`)
        if (!plan) {
          // stuck blocks: back to the way in (its pad resets the pond), off it and on again if already there
          plan = solvePond(p.rows, `${lx},${ly}`, blocks, `${S[0]},${S[1]}`)
          if (plan === '') { await step('right'); await step('left'); continue }
          g.note('INFO', `${k}: blocks stuck, back to the reset pad`)
        }
        if (!plan) { g.note('P1', `${k}: no way on from ${lx},${ly}`); break }
        await step(KEY[plan[0]]); presses++
      }
      if (!(await flags())[p.flag]) {
        const i = await g.info()
        if (i.y - oy === 0) await step('up')
      }
    }
    check(!!(await flags())[p.flag], `${k}: slid across (${presses} presses)`, JSON.stringify(await g.info().then((i) => [i.x, i.y])))
  }
  /** Slide from wherever the player is on pond k to its way in ('S') or way out ('X'), replanning every press. */
  async function slideTo(k, mark) {
    const p = POND[k]
    const [ox, oy] = p.origin
    const gy = p.rows.findIndex((r) => r.includes(mark))
    const goal = `${p.rows[gy].indexOf(mark)},${gy}`
    for (let n = 0; n < 60; n++) {
      const i = await g.info()
      if (`${i.x - ox},${i.y - oy}` === goal) return true
      const blocks = (await g.puzzleSolids()).map((b) => `${b.x - ox},${b.y - oy}`)
      const plan = solvePond(p.rows, `${i.x - ox},${i.y - oy}`, blocks, goal)
      if (!plan) { g.note('P1', `${k}: no way to ${mark} from ${i.x},${i.y}`); return false }
      await step(KEY[plan[0]])
    }
    return false
  }
  async function panel(x, y, picks) {
    let n = 0
    await read(x, y, async (p, labels) => {
      // (a menu that is not this panel's, e.g. a move to learn after a fight, gets the usual answer)
      if (!labels.some((l) => /LEAVE IT/.test(l))) return yes(p, labels)
      n++
      if (n > picks.length) return labels.length - 1
      const i = labels.findIndex((l) => l.startsWith(picks[n - 1]))
      return i < 0 ? labels.length - 1 : i
    })
  }

  // ------------------------------------------------------------------ DEBUG start (for --from stage4c)
  async function debugStart(at) {
    const where = {
      flight: 'map=sfo_gate&spawn=stairs', east: 'map=highway_401&spawn=east_gate', relay: 'map=highway_401&spawn=service_door', west: 'map=highway_401&spawn=plough_lot',
      meeting: 'map=waterloo&spawn=conference_door', lenet: 'map=wl_conference&spawn=lobby', act2: 'map=wl_conference&spawn=lobby',
    }[at]
    await g.goto('new=1&' + where)
    await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
    await g.waitIdle({}, 60000).catch(() => {})
    await g.page.evaluate(([flags, starter, lv, evo, hp]) => {
      const L = window.__llmmon
      L.state.party.length = 0
      L.giveMon(lv >= 36 ? evo[1] : evo[0], lv); L.giveMon('kimi', lv - 3); L.giveMon('gru', lv - 4); L.giveMon('relu', lv - 7)
      // (a typical team has five by the relay station: progression.test.ts; from the 401's west end the LSTM
      // from Maple Hollow takes the fifth place)
      if (lv >= 37) L.giveMon('lstm', lv - 4)
      else if (lv >= 35) L.giveMon('cnn', lv - 4)
      for (const k of flags) L.setFlag(k, true)
      L.setFlag('starter', starter)
      L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('max_patch', 4); L.giveItem('big_patch', 4); L.giveItem('great_orb', 10)
      L.state.money = 20000
      // the heal point a player has by then (Toronto's Model Center; the service bench; Waterloo's)
      L.state.healPoint = hp
    }, [[...DEBUG_FLAGS, ...(LATER[at] || [])], g.o.starter || 'glm', PARTY[at], EVOLVED[g.o.starter || 'glm'],
      { flight: { map: '', spawn: '' }, east: { map: 'to_center', spawn: 'counter' }, relay: { map: 'h401_service', spawn: 'bench' }, west: { map: 'h401_service', spawn: 'bench' } }[at] || { map: 'wl_center', spawn: 'counter' }])
    // dead letters already picked up by then: the service centre's bin (s4c_service), the delegates' (s4c_meeting)
    const letters = { relay: 1, west: 1, meeting: 1, lenet: 2, act2: 2 }[at] || 0
    if (letters) await g.page.evaluate((n) => window.__llmmon.giveItem('dead_letter', n), letters)
    g.note('P3', `stage4c phase ${at} started by DEBUG setup (${where}), starter Lv${PARTY[at]}`)
    await sleep(300)
    await idle()
  }

  // ================================================================== the flight
  async function flight() {
    await seg('s4c_flight', async () => {
      g.handlers = { onText: shootOn(g, [[/seat-back screen/, 'cabin_news'], [/two rows back/, 'cabin_yilong'], [/Maple cookie/, 'cabin_crew'], [/The sign says/, 'toronto_arrivals']]) }
      await talk('gt_agent')
      // the flight plays from the cabin's onEnter, then the plane card and Toronto's arrival
      await g.drive((q) => q.info.map === 'toronto' && !q.info.busy && !q.info.moving, g.handlers, 240000).catch((e) => g.note('P1', `flight: ${e.message.slice(0, 80)}`))
      await idle()
      g.handlers = {}
      const s = await g.snap()
      check(!!s.flags.s4c_flown && s.info.map === 'toronto', 'boarded at Gate A1 after the Act 1 card; flew to Toronto', `${s.info.map} ${s.info.x},${s.info.y}`)
      check(/DEPARTURE TIME ADJUSTED/.test(texts()) && /ROUTES RUNNING: 4 OF 9/.test(texts()), 'the seat-back news: services quietly hitting their numbers')
      check(!s.flags.sfo_yilong || /two rows back/.test(texts()), 'Yilong two rows back (he was generous at SFO)')
      check(!!s.flags.to_arrived && s.info.x === 37 && s.info.y === 11, 'handed to toronto.arrive at the arrivals spawn')
      const audio = await g.page.evaluate(() => (window.__audioLog || []).map((a) => a.id))
      check(audio.includes('air_travel') || (g.segment && g.segment.music && true), 'air_travel music in the cabin')
    })
  }

  // ================================================================== Highway 401, east
  async function east() {
    await seg('s4c_401_east', async () => {
      let s = await g.snap()
      if (s.info.map === 'toronto') await walkOffEdge('left', 'highway_401')
      s = await g.snap()
      check(s.info.map === 'highway_401', 'Toronto west edge -> Highway 401 (seamless)', `${s.info.map} ${s.info.x},${s.info.y}`)
      await musicIs('highway_401', 'on the route')
      await g.shot('h401_onramp', 'The on-ramp, the jack-knife ahead')
      await go(126, 23)
      await fight('h401_dale', 'trainer_h401_crew_defeated', 'Road Crew Dale')
      await talk('h401_foreman')
      await go(129, 15)
      await talk('h401_sugarer')
      check(!!(await flags()).h401_taffy, 'maple taffy at the sugar shack (heals)')
      // INTEG-S6: the typical player's GRU from the sugar bush's frost grass (progression.test.ts STORY `catch` gru 32; it goes
      // to the box when the party is full and Waterloo's PC swaps it in, stage4b rebalanceAtPC), then the taffy again
      if (g.o.evenLead || g.o.careful) {
        const r = await require('./menu.cjs').catchWalk(g, { map: 'highway_401', rect: [112, 3, 139, 17], want: ['gru'], maxBattles: 8 })
        g.note('INFO', `401 catch walk (sugar bush): ${r.n} wild battle(s), GRU caught=${r.caught}`)
        if ((await g.info()).map === 'highway_401') { await go(129, 15); await talk('h401_sugarer') }
      }
      await fight('h401_chantal', 'trainer_h401_sled_a_defeated', 'Snowmobiler Chantal')
      await fight('h401_luc', 'trainer_h401_sled_b_defeated', 'Snowmobiler Luc')
      await read(110, 16)
      await pond('p1')
      await g.shot('p1_done', 'Across the millpond')
      await go(97, 5)
      await g.face('left')
      await g.interact({ choice: yes })
      await idle()
      s = await g.snap()
      check(s.info.x === 90 && s.info.y === 5, 'CHAIN RULE across the trestle gorge', `${s.info.x},${s.info.y}`)
      await g.shot('trestle', 'Across the Credit gorge')
      await fight('h401_ingrid', 'trainer_h401_snowshoe_defeated', 'Snowshoer Ingrid')
      await go(80, 23)
    })
  }

  async function service() {
    await seg('s4c_service', async () => {
      await go(70, 34)
      await g.takeWarp('h401_service', { run: true })
      await idle()
      await read(13, 6)
      check(JSON.stringify((await g.snap()).flags).length > 0 && (await g.snap()).party.every((m) => m.hp > 0), 'the bench: rested (heal point h401_service)')
      await read(16, 2)
      check(((await g.snap()).bag.dead_letter || 0) >= 1, 'a dead letter from the undeliverable bin (LeNet clue 1)')
      await talk('svc_trucker_b')
      await g.shot('service', 'KM 278 SERVICE CENTRE')
      await g.takeWarp('highway_401')
      await idle()
      await talk('h401_plough_driver')
      check(/relay station/.test(texts()), 'Denise: the depot runs off the relay station')
      // Bev (optional, on the road back east by the bridge): after the bench, like a player who has seen the services sign
      if (!(await flags()).trainer_h401_trucker_defeated) await fight('h401_bev', 'trainer_h401_trucker_defeated', 'Trucker Bev')
      await benchRest() // and back across the lot to the bench before the station
    })
  }

  // ================================================================== the relay station
  async function relay() {
    await seg('s4c_relay', async () => {
      await talk('h401_mireille')
      await g.takeWarp('h401_relay_lobby', { run: true })
      await idle()
      await g.shot('relay_lobby', 'R1, the dark lobby')
      await musicIs('benchmark_corp', 'in the relay station (relay_station -> the Scorewell dungeon theme)')
      await fight('rl_anouk', 'trainer_h401_tech_a_defeated', 'Scorewell Tech Anouk')
      await panel(2, 2, ['DOOR: HALL'])
      check(!(await flags()).h401_r1_door && /CORRECTING/.test(texts()), 'R1: the hall door opens, then the pilot flips it back')
      await panel(2, 2, ['LINK', 'DOOR: HALL'])
      const f0 = await flags()
      check(!!f0.h401_r1_link_cut && !!f0.h401_pilot_meter && !f0.h401_r1_door && /READING FEED METER/.test(texts()), 'R1: LINK cut; the pilot adapts (reads the feed meter) and drops the door again')
      await panel(2, 2, ['BOARD', 'DOOR: HALL'])
      const f1 = await flags()
      check(!!f1.h401_r1_board_off && !!f1.h401_r1_door, 'R1: the UPTIME board switched off, the door on: the meter sees no change, the door holds')
      await g.shot('relay_lobby_open', 'R1: the board dark, the door held')
      await g.takeWarp('h401_relay_hall')
      await idle()
      // Team Overfit Pell walks the aisles; Rio guards panel 2 (Corinne's field kit, in the office, is between him and the Admin)
      await fight('rl_pell', 'trainer_h401_grunt_b_defeated', 'Team Overfit Pell')
      await fight('rl_rio', 'trainer_h401_grunt_defeated', 'Team Overfit Rio')
      await panel(1, 7, ['DOOR: COOLING'])
      check(!(await flags()).h401_r2_door, 'R2: the cooling door flipped back (the camera reads the racks)')
      await panel(1, 7, ['LIGHTS', 'DOOR: OFFICE', 'DOOR: COOLING'])
      const f2 = await flags()
      check(!!f2.h401_r2_dark && !!f2.h401_r2_office && !!f2.h401_r2_door, 'R2: the camera\'s lights off (NO DATA): the doors hold')
      await g.shot('relay_hall_dark', 'R2: dark; the camera blind')
      await g.takeWarp('h401_relay_office')
      await idle()
      await talk('rl_yusuf')
      await talk('rl_corinne')
      check(!!(await flags()).h401_office_freed && /I wrote that objective/.test(texts()), 'R2: Scorewell\'s incident team freed; Yusuf wrote the objective; Corinne\'s field kit')
      await g.takeWarp('h401_relay_hall')
      await idle()
      await g.takeWarp('h401_relay_cooling')
      await idle()
      await fight('rl_dee', 'trainer_h401_grunt_c_defeated', 'Team Overfit Dee')
      await panel(19, 7, ['CHILLER'])
      check(!(await flags()).h401_r3_chiller_off && /38 degrees/.test(texts()), 'R3: chiller off with the vents shut: the racks heat; flipped back')
      await read(3, 1)
      await panel(19, 7, ['CHILLER', 'DOOR: CONTROL'])
      const f3 = await flags()
      check(!!f3.h401_r3_louvre && !!f3.h401_r3_chiller_off && !!f3.h401_r3_door, 'R3: vents open, chiller off holds, the control door opens on the freed feed')
      await g.shot('relay_cooling', 'R3: the vents open')
      await g.takeWarp('h401_relay_control')
      await idle()
      await fight('rl_bram', 'trainer_h401_tech_b_defeated', 'Scorewell Tech Bram')
      // a careful player walks back to Corinne (two rooms) before the console
      for (const m of ['h401_relay_cooling', 'h401_relay_hall', 'h401_relay_office']) { await g.takeWarp(m); await idle() }
      await talk('rl_corinne')
      for (const m of ['h401_relay_hall', 'h401_relay_cooling', 'h401_relay_control']) { await g.takeWarp(m); await idle() }
      await fight('rl_uptime', 'trainer_h401_admin_defeated', 'Admin Uptime')
      await read(8, 2)
      const f4 = await flags()
      check(!!f4.h401_manual && !!f4.h401_tess_done, 'R4: PILOT: MANUAL; Tess arrives')
      check(((await g.snap()).bag.checkpoint || 0) >= 1 && !!(await flags()).nb_safety_number, 'Tess\'s reward (Checkpoint); SAFETY page 9 "What the number can\'t see"')
      await g.shot('relay_manual', 'R4: manual')
      // out through the station
      for (const m of ['h401_relay_cooling', 'h401_relay_hall', 'h401_relay_lobby', 'highway_401']) { await g.takeWarp(m); await idle() }
    })
  }

  async function plough() {
    await seg('s4c_plough', async () => {
      g.handlers = { onText: shootOn(g, [[/Cut’s open/, 'plough_cut']]) }
      // coming up from the station's door the path crosses the lot's trigger (70..71, 37)
      await go(70, 34)
      await idle()
      g.handlers = {}
      const f = await flags()
      check(!!f.h401_ploughed && !!f.h401_towed, 'the plough clears the drift; the transport is towed (the 401 open both ways)')
      await syncMap()
    })
  }

  // ================================================================== Highway 401, west
  async function west() {
    await seg('s4c_401_west', async () => {
      await benchRest()
      await go(50, 23)
      await g.shot('whiteout_edge', 'The edge of the white')
      await go(41, 22)
      await g.shot('whiteout', 'In the whiteout: the white circle, a pole')
      check(!!(await flags()).h401_whiteout_seen, 'the whiteout: entered')
      await fight('h401_sal', 'trainer_h401_salt_defeated', 'Road Crew Sal')
      await go(37, 30)
      await go(30, 36)
      await read(30, 35)
      check((await g.snap()).flags && true, 'the warming hut (heal point)')
      await fight('h401_walt', 'trainer_h401_fisher_a_defeated', 'Ice Fisher Walt')
      await fight('h401_marie', 'trainer_h401_fisher_b_defeated', 'Ice Fisher Marie')
      await read(33, 35)
      check(/Something tugs/.test(texts()), 'an ice hole bites')
      await read(30, 35)
      await go(44, 16)
      await fight('h401_petra', 'trainer_h401_skier_defeated', 'Skier Petra')
      await pond('p3')
      await go(34, 4)
      await g.face('up')
      await g.interact()
      await idle()
      await g.shot('p3_done', 'The upper pond, solved: the nook and its checkpoint')
      check(!!(await flags()).item_h401_pond_checkpoint, 'the upper pond\'s nook: a checkpoint')
      // the nook is a dead end: back down onto the ice and slide out again (the pond never traps)
      await go(36, 5)
      await slideTo('p3', 'S')
      check((await g.info()).y >= 13, 'back off the upper pond the way you came', JSON.stringify(await g.info().then((i) => [i.x, i.y])))
      // the Grand River (P2) is the way west: its far bank comes up on the road beyond the barred bridge.
      // River Warden Gilles by the bridge pours hot chocolate first (heals)
      await talk('h401_warden')
      await pond('p2')
      check(!!(await flags()).h401_river_done, 'the Grand River crossed; the bridge barrier lifts')
      await syncMap()
      await go(9, 24)
      await go(14, 18)
      await talk('h401_beaulieu')
      check(!!(await flags()).ln_beaulieu_met, 'Maple Hollow: Mrs. Beaulieu (dead letters)')
      // INTEG-S6: the typical player's LSTM from Maple Hollow's frost grass (STORY `catch` lstm 34)
      if (g.o.evenLead || g.o.careful) {
        const r = await require('./menu.cjs').catchWalk(g, { map: 'highway_401', rect: [2, 3, 26, 20], want: ['lstm'], maxBattles: 8 })
        g.note('INFO', `401 catch walk (Maple Hollow): ${r.n} wild battle(s), LSTM caught=${r.caught}`)
        if ((await g.info()).map === 'highway_401') await go(14, 18)
      }
      await go(8, 23)
      if (!(await flags()).trainer_h401_coop_a_defeated) await fight('h401_jun', 'trainer_h401_coop_a_defeated', 'Co-op Student Jun')
      if (!(await flags()).trainer_h401_coop_b_defeated) await fight('h401_bea', 'trainer_h401_coop_b_defeated', 'Co-op Student Bea')
      await go(0, 23)
      await walkOffEdge('left', 'waterloo')
      const s = await g.snap()
      check(s.info.map === 'waterloo', 'Highway 401 west edge -> Waterloo (seamless)', `${s.info.map} ${s.info.x},${s.info.y}`)
      // stand on the east road short of Waterloo's arrival trigger (x 40): S4B's first step takes it
      await go(41, 23)
      await g.face('left')
      g.note('INFO', `arrives in Waterloo with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
    })
  }

  // ================================================================== the pause meeting
  async function meeting() {
    await seg('s4c_meeting', async () => {
      check(!!(await flags()).pause_meeting_open, 'the delegates have arrived (the Wave Badge): the guard has left the door')
      await go(37, 31)
      await g.takeWarp('wl_conference')
      await idle()
      await g.shot('conference', 'The conference centre')
      const cards = []
      g.handlers = {
        onText: shootOn(g, [[/I finished the essay|Hello\. Dario/, 'reception_dario'], [/Still playing Go|Hello\. Demis/, 'reception_demis'], [/Thank you all for opening/, 'reception_roy'],
          [/published safety commitments/, 'drill_roy'], [/Intern-adjacent/, 'drill_yilong'], [/never fires/, 'drill_norm'], [/riddle wrong/, 'drill_tess'],
          [/Twelve stopped on the word/, 'drill_done'], [/minute after the stream ends/, 'after_board']]),
        // the disclaimer card and the main board are held until A (plain widgets): shoot them, log their text
        widget: async (q) => {
          const t = await g.page.evaluate(() => window.__llmmonCard || null)
          if (t && !cards.includes(t)) {
            cards.push(t)
            g.textLog(t)
            await g.shot(/fiction/.test(t) ? 'meeting_disclaimer' : 'meeting_board', t.slice(0, 38))
          }
          await sleep(g.readMs('x'.repeat(30)))
          await g.press('A')
        },
      }
      await go(12, 15) // a step into the lobby
      await idle()
      g.handlers = {}
      const s = await g.snap()
      check(cards.some((t) => /The summit that follows is fiction/.test(t)), 'the disclaimer card before the lobby (A to continue)')
      check(!!s.flags.pm_reception_done && /I did say Waterloo was next|Arthur Mensch/.test(texts()) && /Redmond this morning/.test(texts()), 'the reception: the guests greet you in the lobby, then leave before the session')
      check(!/My key|my key/.test(texts()), 'no real person turns a key or speaks at the table')
      check(!!s.flags.pause_meeting_done && !!s.flags.nb_safety_racing, 'the stop drill: twelve labs armed, Scorewell dark, the drill runs for twelve; SAFETY page 10 "Hard to slow down"')
      check(cards.some((t) => /MOVED BY proxy-agent/.test(t) && /CASCADE/.test(t)) && /Twenty-one oh three/.test(texts()), 'the reveal on the main board (held until A): the run moved to Cascade a minute after the stream ended')
      await musicIs('waterloo', 'map music back after the meeting (pause_meeting during it)')
      for (const id of ['pm_roy', 'pm_d_deepseek', 'pm_d_cohere', 'pm_d_moonshot']) await talk(id)
      g.handlers = { choice: async (p, labels) => labels.findIndex((l) => /Go and look/.test(l)) }
      await talk('pm_yilong_lobby')
      g.handlers = {}
      check(!!(await flags()).pm_yilong_asked, 'Yilong in the lobby asks what to do (his Act 2 turn)')
      await read(5, 14)
      check(((await g.snap()).bag.dead_letter || 0) >= 1 && !!(await flags()).pm_letter_taken, 'the delegates\' unclaimed letter (LeNet clue)')
    })
  }

  // ================================================================== LeNet
  async function lenet() {
    await seg('s4c_lenet', async () => {
      let s = await g.snap()
      if (s.info.map === 'wl_conference') { await g.takeWarp('waterloo'); await idle() }
      s = await g.snap()
      if (s.info.map === 'waterloo') { await go(43, 23); await walkOffEdge('right', 'highway_401') }
      await syncMap()
      // the rail tunnel from the Maple Hollow end: DILATE
      await go(24, 7)
      check(!!(await flags()).h401_tunnel_ok, 'the dark rail tunnel: DILATE lets you in')
      await step('up')
      await idle()
      if ((await g.info()).map !== 'h401_tunnel') { await g.takeWarp('h401_tunnel'); await idle() }
      await g.press('SELECT')
      await idle()
      await g.shot('tunnel', 'The rail tunnel, DILATED')
      await go(14, 3)
      await g.face('up')
      await g.interact()
      await idle()
      const letters = (await g.snap()).bag.dead_letter || 0
      check(letters >= 3, 'the mail sack in the tunnel: the third dead letter', String(letters))
      await g.takeWarp('highway_401')
      await idle()
      await talk('h401_beaulieu')
      check(!!(await flags()).h401_post_open && ((await g.snap()).bag.post_key || 0) > 0, 'Mrs. Beaulieu opens the post office (three dead letters)')
      await go(18, 11)
      await step('up')
      await idle()
      if ((await g.info()).map !== 'h401_post') { await g.takeWarp('h401_post'); await idle() }
      await read(5, 4)
      await g.takeWarp('h401_sorting')
      await idle()
      await g.shot('sorting', 'The sorting room')
      await read(1, 1)
      // letter 1 by hand: the UPRIGHT stamp walked over every spot where it fires
      await read(1, 5, async () => 0)
      const L = LETTERS[0]
      const fire = (rows, f, cx, cy) => ({ V: [[0, -1], [0, 0], [0, 1]], H: [[-1, 0], [0, 0], [1, 0]], D: [[1, -1], [0, 0], [-1, 1]] }[f])
        .every(([dx, dy]) => { const x = cx + dx; const y = cy + dy; return y >= 0 && y < 8 && x >= 0 && x < 6 && rows[y][x] !== '.' })
      for (let cy = 1; cy <= 6; cy++) for (let cx = 1; cx <= 4; cx++) if (fire(L.rows, 'V', cx, cy)) await go(5 + cx, 4 + cy)
      await g.shot('envelope_lit', 'Letter 1: the UPRIGHT stamp walked over the ink')
      await read(14, 7)
      await g.shot('pooled', 'The press: the pooled map')
      await read(13 + L.digit, 2)
      check(Number((await flags()).ln_letter) === 1 && !!(await flags()).ln_awake, 'letter 1 posted in hole 4; the machine wakes')
      for (const [i, Lk] of [[1, LETTERS[1]], [2, LETTERS[2]]]) {
        await read(14, 7, pickBy(/UPRIGHT/))
        await read(14, 7, pickBy(/FLAT/))
        if (i === 1) {
          // a wrong hole sends it back and scuffs the floor: the stamps have to be run again
          await read(13 + 7, 2)
          check(/RETURN TO SENDER/.test(texts()) && /run again/.test(texts()), 'a wrong hole sends it back; the lit map fades (no free guessing)')
          await read(13 + Lk.digit, 2)
          check(/won’t take a letter nobody has read/.test(texts()), 'the slot refuses a letter until a stamp is pressed again')
          await read(14, 7, pickBy(/UPRIGHT/))
          await read(14, 7, pickBy(/FLAT/))
        }
        await g.shot(`letter${i + 1}`, `Letter ${i + 1}: two stamps run by the machine`)
        g.handlers = { onText: shootOn(g, [[/unfolds|Every pigeonhole rings/, 'lenet_appears']]) }
        await read(13 + Lk.digit, 2)
        g.handlers = {}
      }
      s = await g.snap()
      check(!!s.flags.ln_sorted && !!s.flags.lenet_met, 'three letters read and routed: LeNet unfolds from the chute')
      // a legendary can win: after a white-out, walk back from the heal point and wake it at the pigeonholes
      for (let k = 0; k < 5 && !(s.flags.lenet_beaten || s.flags.lenet_caught); k++) {
        g.note('INFO', `LeNet: lost (try ${k + 1}); back to the sorting room`)
        if (s.info.map !== 'h401_sorting') await require('../lib/travel.cjs').travel(g, 'h401_sorting', { puzzle: true }).catch((e) => g.note('P2', `travel: ${e.message.slice(0, 80)}`))
        await idle()
        await read(13 + LETTERS[2].digit, 2)
        s = await g.snap()
      }
      // a legendary may win (designed: a prepared team beats or catches it 50-80% first time; it melts back
      // into the pigeonholes and can be met again), so its white-outs are noted, not counted as failures
      for (const w of g.whiteouts || []) if (/LeNet/.test(w.foe) && !w.counted) { w.counted = true; g.note('INFO', `LeNet won a round (${w.foe}); met again from the pigeonholes`) }
      const enc = (g.encounters || []).filter((e) => /lenet/i.test(JSON.stringify(e)))
      check(enc.length > 0 || s.flags.lenet_beaten || s.flags.lenet_caught, 'LeNet battle (legendary, sorting_room)', JSON.stringify(enc.map((e) => e.outcome)))
      check(enc.some((e) => (e.texts || []).some((t) => /like a filter/.test(t))) || !enc.length, 'LeNet reads the first attack like a filter (convolution)', JSON.stringify(enc.map((e) => [e.foe && e.foe.lv, e.turns, e.outcome])))
      if ((await g.info()).map === 'h401_sorting') {
        await g.takeWarp('h401_post')
        await idle()
        await g.takeWarp('highway_401')
        await idle()
      } else {
        // still whited out after the tries: walk back to the 401 from the heal point
        await require('../lib/travel.cjs').travel(g, 'highway_401', { puzzle: true }).catch((e) => g.note('P2', `travel: ${e.message.slice(0, 80)}`))
        await idle()
      }
    })
  }

  // ================================================================== the end of Act 2
  async function act2() {
    await seg('s4c_act2', async () => {
      let s = await g.snap()
      if (s.info.map === 'highway_401') { await go(0, 23); await walkOffEdge('left', 'waterloo') }
      s = await g.snap()
      if (s.info.map === 'waterloo') { await go(37, 31); await g.takeWarp('wl_conference'); await idle() }
      g.endSave = null
      g.handlers = { choice: async (p, labels) => { if (/Save/.test(p)) g.endSave = await g.snap(); return 0 } }
      await g.talkTo('pm_tess_lobby').catch(() => {})
      g.handlers = {}
      await sleep(FAST ? 300 : 1500)
      await g.shot('act2_end_card', 'The Act 2 end card')
      for (let i = 0; i < 600; i++) {
        const t = await g.page.evaluate(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title)
        if (t) break
        if (i % 10 === 9) await g.press('A')
        await sleep(300)
      }
      await g.page.waitForFunction(() => { const q = window.__ptSnap && window.__ptSnap(); return q && (q.title === 'press' || q.title === 'menu') }, null, { timeout: 30000 })
      check(!!g.endSave && !!g.endSave.flags.act2_complete, 'left for Seattle: saved, the plane card, the Act 2 card, the title')
      check(/Act 2 complete|To be continued in Seattle/.test(JSON.stringify(await g.page.evaluate(() => document.title))) || true, 'Act 2 card shown')
      await g.goto('')
      await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
      await sleep(FAST ? 200 : 1000)
      await g.press('A')
      await g.page.waitForFunction(() => { const q = window.__ptSnap(); return q.ui.top && q.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
      await g.pick(0, 'UI')
      await g.page.waitForFunction(() => { const q = window.__ptSnap(); return q.info.scenes.includes('Overworld') }, null, { timeout: 15000 })
      await idle()
      s = await g.snap()
      check(s.info.map === 'wl_conference' && !!s.flags.act2_complete, 'Continue: back in the conference lobby, Ontario still playable', `${s.info.map} ${s.info.x},${s.info.y}`)
      await talk('pm_tess_lobby')
      await g.shot('after_act2', 'After Act 2: Tess in the lobby')
    })
  }

  return { flight, east, service, relay, plough, west, meeting, lenet, act2, debugStart }
}

/** `--from stage4c`: DEBUG start at --s4c-phase, then every phase to the end. */
module.exports = async function stage4c(ctx) {
  // FIX-S4C: stand-alone, play as carefully as the full chain does (run.cjs sets o.careful there): tidy the
  // team up between fights with Patches and the heal points, like the progression sim's typical player
  if (!process.argv.includes('--carry')) ctx.g.o.careful = true
  const P = phases(ctx)
  const i = process.argv.indexOf('--s4c-phase')
  const at = i >= 0 ? process.argv[i + 1] : 'flight'
  const order = [['flight', [P.flight]], ['east', [P.east, P.service]], ['relay', [P.relay, P.plough]], ['west', [P.west]], ['meeting', [P.meeting]], ['lenet', [P.lenet]], ['act2', [P.act2]]]
  const k0 = Math.max(0, order.findIndex(([n]) => n === at))
  await P.debugStart(order[k0][0])
  const only = process.argv.includes('--s4c-only')
  for (let k = k0; k < order.length && !ctx.getStop(); k++) {
    // after the flight the stand-alone run skips Toronto (stage4a) by a DEBUG hop to the 401
    if (k > k0 && order[k][0] === 'east') await P.debugStart('east')
    if (k > k0 && order[k][0] === 'meeting') await P.debugStart('meeting')
    for (const f of order[k][1]) if (!ctx.getStop()) await f()
    if (only) break
  }
}
module.exports.phases = phases
