// Stage 5a (CONTENT-S5A): the red-eye to Seattle, the city, the Probe quest at Lantern Lab, the Attention Gym
// (Gym 7), Vaswani, ATTEND, through real key presses.
//
//   s5a_flight    Tess in the Waterloo lobby after the Act 2 card: the red-eye (the cabin: why Seattle), the plane
//                 card, the light-rail platform; Tess points to Lantern Lab and the gym
//   s5a_city      the LLMMON Centre (heal point), the Token Mart (Act 3 stock), Kofi on main street, Yilong at the
//                 gym door (a Max Patch), the cart barista's free cup, Mark Zuckerberg's bench in Hilltop Park
//   s5a_probe     Lantern Lab: Dr. Osei clips the rig on; four recordings (Tamsin's sparring battle, the Needle deck
//                 quiz on camera, the fish market's throw, the ferry pier); TRAIN (it fits all four, leans on C);
//                 TEST (the held-out case: wrong); two pattern-breakers (Drip and Diff, unwatched indoors; Tess and
//                 her lamp at Seattle Center, watched outdoors); retrain with all six (leans on A); TEST passes; the
//                 Probe; SAFETY pages 11 and 18
//   s5a_trainers  the rest of the city: Noemi, Luz, Bruce, Pilar, Orrin (the typical path to the gym arrival band)
//   gym7_r1..r4   the four rooms, each with one deliberate wrong try first: no keys (a 25% blur), two ANIMAL plates
//                 (a split), the one-head blur before the lever, a faded stream before the highway, no positions (a
//                 bag of words), then the flipped sentence; the eight heads
//   gym7_leader   Vaswani: Attention (his heads' focus on the moves you repeat), played as the panel says; badge,
//                 BUILD page 7
//   s5a_attend    ATTEND from the FIELD menu: fly to Waterloo and back; the ferry pier (S5B's hand-off)
// `--from stage5a` starts with a DEBUG setup in the Waterloo conference lobby after the Act 2 card (the typical
// end-of-Act-2 party); in the chain (run.cjs) it follows stage 4c's act2 phase.
'use strict'

const EVOLVED = { glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' }
const ACT2_FLAGS = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
  'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'badge_wave', 'eval_lamp', 'sfo_press_done', 'sfo_cargo_gone',
  'act1_complete', 'sfo_yilong', 's4c_flown', 'to_arrived', 'pause_meeting_open', 'pause_meeting_done', 'pm_reception_done', 'pm_yilong_asked', 'act2_complete',
  'nb_safety_fluent_wrong', 'nb_safety_fast_uneven', 'nb_safety_speeding_up', 'nb_safety_passing', 'nb_safety_exam', 'nb_safety_watched', 'nb_safety_staying_on',
  'nb_safety_seeing_inside', 'nb_safety_number', 'nb_safety_racing', 'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm',
  'nb_build_by_hand', 'nb_build_wavenet', 'visited_toronto', 'visited_waterloo', 'visited_hayes_valley', 'visited_soma_node']

function phases(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')
  const flags = async () => (await g.snap()).flags
  const yes = async (p, labels) => { const i = labels.findIndex((l) => /^YES/.test(l)); return i < 0 ? 0 : i }
  const pickBy = (re) => async (p, labels) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? labels.length - 1 : i }

  async function idle(h = g.handlers, timeout = 600000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        await sleep(500)
      }
    }
  }
  async function talk(id, choice = yes) {
    await g.talkTo(id, { choice, walk: { run: true } }).catch((e) => g.note('P2', `talk ${id}: ${e.message.slice(0, 90)}`))
    await idle()
  }
  async function read(x, y, choice = yes) {
    await g.readAt(x, y, { choice, walk: { run: true } }).catch((e) => g.note('P2', `read ${x},${y}: ${e.message.slice(0, 90)}`))
    await idle()
  }
  /** Walk (by warps) back to the city from an interior or the gym. */
  async function toCity() {
    for (let i = 0; i < 8; i++) {
      const s = await g.snap()
      if (s.info.map === 'seattle') return
      const m = g.map(s.info.map)
      if (m.objectsOfType('warp').some((w) => w.props.toMap === 'seattle')) await g.takeWarp('seattle')
      else await g.takeWarp((w) => w.props.facing === 'down')
      await idle()
    }
  }
  async function enter(map) {
    if ((await g.info()).map === map) return
    await toCity()
    await g.takeWarp(map, { run: true })
    await idle()
  }
  async function heal() {
    await enter('sea_center')
    await talk('sc_nurse', async () => 0)
    await toCity()
  }
  async function topUp(min = 0.6) {
    const s = await g.snap()
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hp >= min && !s.party.some((m) => m.hp <= 0) && (!top.max || top.hp >= top.max * 0.5) && !(g.ppLow ? g.ppLow(s) : false)) return false
    const here = s.info.map
    await heal()
    if (here !== 'seattle') await toRoom(here)
    return true
  }
  async function fight(npc, trainer, label) {
    for (let k = 0; k < 3 && !(await flags())[`trainer_${trainer}_defeated`]; k++) {
      if (k === 1) check(false, `${label} beaten on the first try`)
      await topUp()
      await talk(npc)
    }
    check(!!(await flags())[`trainer_${trainer}_defeated`], `${label} beaten`, JSON.stringify((await g.snap()).party.map((m) => [m.id, m.lv])))
  }
  const ROOMS = ['gym7_lobby', 'gym7_r1', 'gym7_r2', 'gym7_r3', 'gym7_r4', 'gym7_r5', 'gym7_top']
  async function toRoom(room) {
    if (!ROOMS.includes(room)) { if (room !== 'seattle') await enter(room); return }
    let s = await g.snap()
    if (!ROOMS.includes(s.info.map)) { await toCity(); await g.takeWarp('gym7_lobby', { run: true }); await idle() }
    for (let k = 0; k < 10; k++) {
      s = await g.snap()
      const cur = s.info.map
      if (cur === room) return
      if (ROOMS.indexOf(cur) > ROOMS.indexOf(room)) await g.takeWarp((w) => w.props.facing === 'down' && w.props.toMap !== 'seattle')
      else await g.takeWarp(ROOMS[ROOMS.indexOf(cur) + 1])
      await idle()
    }
  }

  // ------------------------------------------------------------------ the sensible line against Attention
  // (gauntlet.ts attentiveMove): weigh each move by how hard it lands (a move his heads already focus on is braced
  // for) over how sharp his focus gets if you use it now; medicine and switches as the default policy says.
  const baseAction = g.defaultAction.bind(g)
  function attentionAfter(counts, used) {
    const c = new Map()
    for (const [k, n] of counts) c.set(k, n * 0.5)
    c.set(used, (c.get(used) || 0) + 1)
    const vals = [...c.values()]
    const top = Math.max(...vals)
    const ex = vals.map((n) => Math.exp(2 * (n - top)))
    const wmax = 1 / ex.reduce((a, e) => a + e, 0)
    const k = Math.max(2, vals.length)
    const focus = Math.max(0, Math.min(1, (wmax - 1 / k) / (1 - 1 / k)))
    return 0.8 + 1.2 * focus * focus
  }
  function attentionAction(s) {
    const base = baseAction(s)
    const b = s.battle
    const a = b.view && b.view.arena && b.view.arena.attention
    if (!a || base.action !== 'fight') return base
    g.sawAttention = true
    const moves = (b.me && b.me.moves) || []
    const scores = (b.advice && b.advice.scores) || moves.map((m) => m.power || 0)
    const counts = new Map(a.moves.map((m) => [m.moveId, m.count]))
    const top = a.moves[0] && a.moves[0].moveId
    let best = base.move ?? 0
    let bv = -Infinity
    moves.forEach((m, i) => {
      const sc = scores[i] || 0
      if (sc <= 0.5 || !(m.pp > 0)) return
      const braced = m.id === top && a.focus > 0.3 ? 1 - 0.4 * a.focus * a.focus : 1
      const v = (sc * braced) / Math.pow(attentionAfter(counts, m.id), 1.5)
      if (v > bv) { bv = v; best = i }
    })
    g.attnMax = Math.max(g.attnMax || 0, a.mult || 0)
    return { action: 'fight', move: best }
  }

  // ------------------------------------------------------------------ DEBUG start (for --from stage5a)
  async function debugStart() {
    await g.goto('new=1&map=wl_conference&spawn=lobby')
    await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
    await g.waitIdle({}, 60000).catch(() => {})
    await g.page.evaluate(([flags, starter, evo]) => {
      const L = window.__llmmon
      L.state.party.length = 0
      // the typical end-of-Act-2 party (progression.test.ts "the end of Act 2": 43/34/33/32/31/29)
      L.giveMon(evo, 43); L.giveMon('kimi', 34); L.giveMon('gru', 33); L.giveMon('lstm', 32); L.giveMon('lstm', 31); L.giveMon('relu', 29)
      for (const k of flags) L.setFlag(k, true)
      L.setFlag('starter', starter)
      L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('max_patch', 2); L.giveItem('big_patch', 4); L.giveItem('great_orb', 6)
      L.state.money = 24000
      L.state.healPoint = { map: 'wl_center', spawn: 'counter' }
    }, [ACT2_FLAGS, g.o.starter || 'glm', EVOLVED[g.o.starter || 'glm']])
    g.note('P3', 'stage5a started by DEBUG setup (the Waterloo lobby after the Act 2 card, the typical end-of-Act-2 party)')
    await sleep(300)
    await idle()
  }

  // ================================================================== the red-eye
  async function flight() {
    await seg('s5a_flight', async () => {
      let s = await g.snap()
      if (s.info.map === 'waterloo') { await g.takeWarp('wl_conference'); await idle() }
      s = await g.snap()
      if (s.info.map === 'wl_conference') {
        g.handlers = { onText: shootOn(g, [[/Proxy’s run moved to Cascade/, 's5a_cabin'], [/Rain on the platform roof/, 's5a_platform']]), choice: yes }
        await g.talkTo('pm_tess_lobby').catch((e) => g.note('P1', `Tess: ${e.message.slice(0, 80)}`))
        await idle()
        g.handlers = {}
      }
      s = await g.snap()
      // (S7C: a chain part resumed at checkpoint `seattle` CONTINUEs into the red-eye scene before this segment listens)
      check((/Proxy’s run moved to Cascade Data Centre/.test(texts()) && /Lantern Lab/.test(texts())) || g.resumedAt === 'seattle', 'the red-eye: Tess gives the reason (Proxy’s run at Cascade; the safety lab in Seattle wants help)')
      check(s.info.map === 'seattle' && !!s.flags.s5a_arrived, 'landed: the light-rail platform in Seattle', `${s.info.map} ${s.info.x},${s.info.y}`)
      await g.shot('s5a_seattle', 'Seattle, in the rain')
      const m = (await g.snap()).music
      check(['seattle', 'waterloo', 'menlo_park'].includes(m), 'music: seattle (or its alias)', String(m))
      g.note('INFO', `arrives in Seattle with ${JSON.stringify(s.party.map((x) => [x.id, x.lv]))}`)
    })
  }

  // ================================================================== the city
  async function city() {
    await seg('s5a_city', async () => {
      await heal()
      check((await g.snap()).info.map === 'seattle', 'the LLMMON Centre (heal point) and back')
      await enter('sea_mart')
      await require('./menu.cjs').buy(g, 'sm_clerk', 'Max Patch', 2).catch((e) => g.note('P2', `mart: ${e.message.slice(0, 80)}`))
      await toCity()
      // S7C: a run short of money (white-outs halve it) buys what it can: the shelf is checked, the wallet is not
      { const sn = await g.snap(); const ok = (sn.bag.max_patch || 0) >= 2 || sn.money < 2500; if (ok && (sn.bag.max_patch || 0) < 2) g.note('WARN', `the Token Mart: only ${sn.bag.max_patch || 0} Max Patches affordable (money ${sn.money})`); check(ok, 'the Token Mart: Act 3 stock (Max Patches)', `money ${sn.money}`) }
      await fight('sea_t_dev', 'sea_dev', 'Developer Kofi')
      await talk('sea_yilong')
      check(!!(await flags()).sea_yilong_met, 'Yilong at the gym door: there first')
      await talk('sea_barista_cart')
      await talk('sea_zuck')
      check(!!(await flags()).cameo_mark && /park bench in the rain/.test(texts()) && !/I built this bench/.test(texts()), 'Mark Zuckerberg on a park bench in the rain (a warm cameo; no invented biography)')
      await g.shot('s5a_park', 'Hilltop Park, the bench')
      await talk('sea_tourist')
      await read(26, 36)
      await enter('sea_needle')
      await g.shot('s5a_needle', 'The Needle observation deck')
      await toCity()
    })
  }

  // ================================================================== the Probe
  async function probe() {
    await seg('s5a_probe', async () => {
      await enter('sea_lab')
      await talk('lb_osei')
      check(!!(await flags()).s5a_rig, 'Lantern Lab: Dr. Osei clips the probe rig on (four recordings wanted)')
      for (let k = 0; k < 3 && !(await flags()).s5a_rec_spar; k++) { await topUp(); await enter('sea_lab'); await talk('lb_spar') }
      check(!!(await flags()).s5a_rec_spar, 'recording 1: the sparring battle with Tamsin (watched, indoors)')
      await enter('sea_needle')
      await talk('nd_guide')
      await toCity()
      await talk('sea_fishmonger')
      await talk('sea_deckhand')
      let f = await flags()
      check(!!(f.s5a_rec_needle && f.s5a_rec_market && f.s5a_rec_pier), 'recordings 2-4: the Needle quiz on camera, the fish throw, the ferry pier')
      await enter('sea_lab')
      await g.takeWarp('sea_rig')
      await idle()
      g.handlers = { onText: shootOn(g, [[/leans hardest on neuron C/, 's5a_train_c']]) }
      await read(6, 2)
      await read(10, 3)
      g.handlers = {}
      f = await flags()
      check(!!f.s5a_trained && /leans hardest on neuron C/.test(texts()), 'TRAIN on four: it fits them all and leans on neuron C')
      check(!!f.s5a_probe_failed && /BUSKER CROWD \(outdoors\): the probe says NOT WATCHED/.test(texts()) && /QUIET LIBRARY \(indoors\): the probe says WATCHED/.test(texts()), 'TEST on two sealed cases (a busker crowd, a quiet library): both wrong; Dr. Osei: it learned “indoors”')
      await g.shot('s5a_test_fail', 'The sealed test fails')
      await enter('sea_coffee')
      await talk('cf_barista')
      await toCity()
      await talk('sea_tess_lamp')
      f = await flags()
      check(!!(f.s5a_rec_cafe && f.s5a_rec_park), 'two pattern-breakers: Drip and Diff (unwatched, indoors), Tess’s lamp at Seattle Center (watched, outdoors)')
      await enter('sea_lab')
      await g.takeWarp('sea_rig')
      await idle()
      const menuPicks = (list) => async (p, labels) => {
        if (!/Which recordings/.test(p)) return yes(p, labels)
        while (list.length) {
          const want = list.shift()
          const i = labels.findIndex((l) => l.startsWith(want))
          if (i >= 0) return i
        }
        return labels.length - 1
      }
      // T-1: the shortcut (drop both unwatched recordings) is warned about and does not pass
      await read(6, 2, menuPicks(['DROP FISH', 'DROP FERRY', 'TRAIN']))
      check(/it has only ever seen WATCHED/.test(texts()), 'TRAIN on watched-only recordings warns: it will say WATCHED to everything')
      await read(10, 3)
      f = await flags()
      check(!f.s5a_probe_done && /Both right/.test(texts()) === false, 'the shortcut fails the sealed test (no Probe)')
      let picks = ['ADD FISH', 'ADD FERRY', 'ADD DRIP', 'ADD TESS', 'TRAIN']
      await read(6, 2, async (p, labels) => {
        if (!/Which recordings/.test(p)) return yes(p, labels)
        while (picks.length) {
          const want = picks.shift()
          const i = labels.findIndex((l) => l.startsWith(want))
          if (i >= 0) return i
        }
        return labels.length - 1
      })
      g.handlers = { onText: shootOn(g, [[/leans hardest on neuron A/, 's5a_train_a']]) }
      await read(10, 3)
      g.handlers = {}
      f = await flags()
      const bag = (await g.snap()).bag
      check(/leans hardest on neuron A/.test(texts()) && /Both right/.test(texts()) && !!f.s5a_probe_done && (bag.probe || 0) > 0, 'retrained on six (leans on A); both sealed cases right; the Probe (key item)')
      check(!!f.nb_safety_loop && !!f.nb_safety_probe, 'SAFETY pages: 11 "AI for AI safety", 16 "Reading the inside"')
      await toCity()
    })
  }

  // ================================================================== the rest of the city
  async function trainers() {
    await seg('s5a_trainers', async () => {
      for (const [npc, id, label] of [['sea_t_cyclist', 'sea_cyclist', 'Cyclist Noemi'], ['sea_t_barista', 'sea_barista', 'Barista Luz'], ['sea_t_fisher', 'sea_fisher', 'Angler Bruce'],
        ['sea_t_student', 'sea_student', 'Grad Student Pilar'], ['sea_t_hiker', 'sea_hiker', 'Hiker Orrin']]) {
        await fight(npc, id, label)
      }
      const s = await g.snap()
      g.note('INFO', `arrives at the Attention Gym with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
    })
  }

  // ================================================================== the gym
  async function gym() {
    g.defaultAction = (s) => attentionAction(s)
    await seg('gym7_r1', async () => {
      await heal()
      await toRoom('gym7_lobby')
      await talk('g7_guide')
      check(/Each statue holds a QUERY/.test(texts()), 'the gym guide: query, key, value (two Big Patches)')
      await toRoom('gym7_r1')
      await g.shot('gym7_r1', 'Room 1: one question')
      await read(8, 3) // no keys: a blur
      check(/25% each/.test(texts()), 'room 1: asked with no keys, every token gets 25% (a blur)')
      await read(1, 10, pickBy(/^ANIMAL/)); await read(7, 7)
      await read(1, 10, pickBy(/^ANIMAL/)); await read(13, 7)
      await read(8, 3)
      check(/The weights split/.test(texts()), 'two ANIMAL plates: the weights split between CAT and DOWN (still 100% in all)')
      await g.shot('gym7_r1_split', 'Two keys match: the weights split')
      await read(13, 7) // take it off DOWN
      await read(1, 10) // put it back on the rack
      await read(8, 3)
      check(!!(await flags()).gym7_r1, 'one ANIMAL key on CAT: 87% of the weight, the stairs open')
      await g.shot('gym7_r1_solved', 'CAT answers: the beam to the door')
      await fight('g7_amara', 'gym7_a', 'Head Amara')
      await fight('g7_bo', 'gym7_b', 'Head Bo')
    })
    await seg('gym7_r2', async () => {
      await topUp(0.8)
      await toRoom('gym7_r2')
      await read(1, 10, pickBy(/^ANIMAL/)); await read(5, 7)
      await read(1, 10, pickBy(/^PLACE/)); await read(13, 7)
      await read(8, 3)
      check(/share them/.test(texts()), 'one head asking two things: CAT and MAT share its weights')
      await read(2, 3)
      await read(5, 3)
      await read(11, 3)
      check(!!(await flags()).gym7_r2, 'the head split in two: rose reads CAT, cyan reads MAT; the stairs open')
      await g.shot('gym7_r2_solved', 'Two heads')
      await fight('g7_cyrus', 'gym7_c', 'Head Cyrus')
      await fight('g7_dita', 'gym7_d', 'Head Dita')
    })
    await seg('gym7_r3', async () => {
      await topUp(0.8)
      await toRoom('gym7_r3')
      // a wrong first choice: highways on the first three layers, then RUN
      for (const x of [4, 8, 12]) await read(x, 3)
      await read(23, 3)
      check(!(await flags()).gym7_r3 && /Too faint to learn from/.test(texts()), 'highways on layers 1-3: the lesson back to layer 1 is 25% (too faint): no')
      await g.shot('gym7_r3_faded', 'The lesson fades through two plain layers')
      await read(4, 3) // layer 1 needs no highway: nothing before it on this floor
      await read(16, 3)
      await read(23, 3)
      check(!!(await flags()).gym7_r3 && /Every layer got at least half the lesson/.test(texts()), 'highways on layers 2-4: every layer gets the lesson; the stairs open')
      await g.shot('gym7_r3_solved', 'The residual highway')
      await fight('g7_emeka', 'gym7_e', 'Head Emeka')
      await fight('g7_freya', 'gym7_f', 'Head Freya')
    })
    await seg('gym7_r4', async () => {
      await topUp(0.8)
      await toRoom('gym7_r4')
      await read(8, 3)
      check(/bag of tokens/.test(texts()), 'no positions: DOG and MAN tie (attention sees a bag of tokens)')
      await read(1, 10, pickBy(/#1/)); await read(5, 7)
      await read(1, 10, pickBy(/#2/)); await read(8, 7)
      await read(1, 10, pickBy(/#3/)); await read(11, 7)
      await read(8, 3)
      check(!(await flags()).gym7_r4a && /Change the order/.test(texts()), 'DOG BITES MAN reads DOG: the door wants MAN, change the order')
      await read(11, 7) // take #3 off MAN
      await read(5, 7) // #3 on DOG, carrying #1
      await read(11, 7) // #1 on MAN: MAN BITES DOG
      await read(8, 3)
      check(!!(await flags()).gym7_r4a && /WHO WAS BITTEN/.test(texts()), 'MAN BITES DOG: MAN bit; the board asks who was bitten')
      await read(5, 7) // take #3 off DOG
      await read(11, 7) // #3 on MAN, carrying #1
      await read(5, 7) // #1 on DOG: DOG BITES MAN
      await read(8, 3)
      check(!!(await flags()).gym7_r4, 'DOG BITES MAN: MAN was bitten; the stairs open')
      await g.shot('gym7_r4_solved', 'Positions')
      await fight('g7_goran', 'gym7_g', 'Head Goran')
      await fight('g7_hana', 'gym7_h', 'Head Hana')
    })
    await seg('gym7_r5', async () => {
      await topUp(0.8)
      await toRoom('gym7_r5')
      await read(11, 3)
      check(/NO PEEKING/.test(texts()), 'no curtain: the statue copies MAT, the answer; the door refuses (no peeking)')
      await read(2, 3, pickBy(/^AFTER ON/))
      await read(11, 3)
      check(/can’t see where it is/.test(texts()), 'curtain after ON hides the statue’s own token')
      await read(2, 3, pickBy(/2ND/))
      await read(11, 3)
      check(!!(await flags()).gym7_r5 && /re-normalise to 100%/.test(texts()), 'curtain after the second THE: MAT 0%, the rest re-normalise; the causal mask; the stairs open')
      await g.shot('gym7_r5_solved', 'The causal mask')
    })
    await seg('gym7_leader', async () => {
      await heal()
      // the prize money buys medicine for the leader, as the typical player does (progression.test.ts)
      const bag0 = (await g.snap()).bag
      const menu = require('./menu.cjs')
      if ((bag0.max_patch || 0) < 3 || (bag0.big_patch || 0) < 4) {
        await enter('sea_mart')
        if ((bag0.max_patch || 0) < 3) await menu.buy(g, 'sm_clerk', 'Max Patch', 3 - (bag0.max_patch || 0)).catch((e) => g.note('P2', `mart: ${e.message.slice(0, 80)}`))
        if ((bag0.big_patch || 0) < 4) await menu.buy(g, 'sm_clerk', 'Big Patch', 4 - (bag0.big_patch || 0)).catch((e) => g.note('P2', `mart: ${e.message.slice(0, 80)}`))
        await toCity()
      }
      let lost = 0
      for (let k = 0; k < 4 && !(await flags()).gym7_badge; k++) {
        await toRoom('gym7_top')
        g.handlers = {
          battle: async (b) => {
            const a = b.battle.view && b.battle.view.arena && b.battle.view.arena.attention
            if (a && a.moves.length && !g.attnShot && b.battle.phase === 'command') { g.attnShot = true; await g.shot('gym7_leader_panel', 'Vaswani: the attention panel') }
            return false
          },
          onText: shootOn(g, [[/Stack those, and you have a Transformer/, 'gym7_vaswani_after']]),
          choice: async () => 0,
        }
        await talk('g7_vaswani', async () => 0)
        g.handlers = {}
        if (!(await flags()).gym7_badge) {
          lost++
          g.note('WARN', `Vaswani lost on attempt ${k + 1} (in spec: 70-90% first try)`, { party: (await g.snap()).party.map((m) => [m.id, m.lv]) })
          await heal()
        }
      }
      const s = await g.snap()
      g.note('INFO', `Vaswani: ${lost ? `lost ${lost} first` : 'won first try'}; his highest focus x${g.attnMax || 0}; party ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
      check(!!s.flags.gym7_badge && !!s.flags.badge_attention && !!s.flags.nb_build_attention, 'Attention Badge, BUILD page 7 "Attention"')
      check(!!g.sawAttention, 'the attention panel: his heads’ weights over your moves')
    })
    g.defaultAction = baseAction
  }

  // ================================================================== ATTEND, the pier
  async function attend() {
    await seg('s5a_attend', async () => {
      await toCity()
      const fly = async (target) => {
        const menu = require('./menu.cjs')
        let s = await menu.openStart(g)
        await g.pick(s.ui.top.labels.indexOf('FIELD'), 'UI')
        s = await menu.waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('ATTEND'))
        await g.pick(s.ui.top.labels.indexOf('ATTEND'), 'UI')
        s = await menu.waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('USE')).catch(() => null)
        if (s) await g.pick(s.ui.top.labels.indexOf('USE'), 'UI')
        await sleep(FAST ? 300 : 900)
        for (let n = 0; n < 32; n++) {
          const id = await g.page.evaluate(() => { const top = window.__llmmon.game.scene.getScene('UI').stack.list.at(-1); return top && top.cursor && top.cursor.id })
          if (id === target) break
          await g.press((target === 'waterloo' ? ['right', 'down', 'right', 'up'] : ['left', 'up', 'left', 'down'])[n % 4])
          await sleep(120)
        }
        if (target === 'waterloo') await g.shot('s5a_attend_map', 'ATTEND: the town map, Waterloo')
        await g.press('A')
        await g.page.waitForFunction((t) => window.__llmmon.info().map === t, target === 'waterloo' ? 'waterloo' : 'seattle', { timeout: 15000 }).catch(() => {})
        await idle()
      }
      await fly('waterloo')
      check((await g.info()).map === 'waterloo', 'ATTEND flies to Waterloo (a visited town)')
      await fly('seattle')
      check((await g.info()).map === 'seattle', 'ATTEND flies back to Seattle (the LLMMON Centre)')
      await fight('sea_t_sailor', 'sea_sailor', 'Sailor Morgan')
      // (the trigger at the pier's end hands over to S5B's `s5b.ferry`: the next stage's segment steps on it)
      await talk('sea_deckhand')
      check(/Step on at the end of the pier/.test(texts()), 'the ferry pier: with the badge (and the Probe) the deckhand waves you on (S5B hand-off: sea.ferry_gate)')
      await g.shot('s5a_pier', 'The ferry pier')
    })
  }

  async function all() {
    await flight()
    await city()
    await probe()
    await trainers()
    await gym()
    await attend()
  }
  return { debugStart, flight, city, probe, trainers, gym, attend, all }
}

/** `--from stage5a`: DEBUG start in the Waterloo lobby after the Act 2 card, then every phase. */
module.exports = async function stage5a(ctx) {
  if (!process.argv.includes('--carry')) { ctx.g.o.careful = true; ctx.g.o.evenLead = true }
  const P = phases(ctx)
  await P.debugStart()
  await P.all()
}
module.exports.phases = phases
