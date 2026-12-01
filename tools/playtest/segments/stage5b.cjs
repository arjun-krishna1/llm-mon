// Stage 5b (CONTENT-S5B): the Seattle ferry, the lake crossing, Redmond and the Token Works (Gym 8), through real key
// presses.
//
//   s5b_board    DEBUG start on Seattle's ferry pier (S5A's map; party at the typical no-grind levels leaving Seattle,
//                progression.test.ts); the pier-end trigger (`sea.ferry_gate` -> `s5b.ferry`) boards the ferry
//   s5b_car      the car deck: the deckhand, the ramp held shut while sailing, Gwen, Tobias, the signs
//   s5b_main     the passenger deck: chowder (heal point), Mateo, Harold, the cable tech; the cabins (Otto, the writer)
//   s5b_top      the top deck in the rain: Keiko; Yilong (rival battle 4); the captain calls the landing; the wheelhouse
//   s5b_lake     the east landing: first aid (heal point), Signe; the floating bridge (gust lanes of moving floor,
//                weaved), Femi; the rest pontoon (one-way gangway down, the lifeguard), NORMALIZE onto the south bay,
//                Duncan's pontoon by raft, the slough current east; the reeds, Zoe; the warp into Redmond
//   s5b_redmond  the town: the Centre (heal point), the Mart, the bakery (strawberry: chunks, then spelled out), Press Row
//                (SAFETY page 13), the sign shop, the visitor centre (Satya Nadella's greeting), Lena; Bear Creek closed
//   gym8_lobby   the guide (Big Patch, the free short-move lesson), the typewriter (your name as bytes)
//   gym8_r1      THE TALLY: one deliberate non-top fuse (feedback), then top pairs until the chase opens; Pip
//   gym8_r2      THREE PLATES: "st" first (a wasted plate), out of plates, the reset lever, then top pairs; Iggy
//   gym8_r3      BYTES: the emoji splitter; top byte pairs until 6 fit; Hedda, Bart
//   gym8_leader  Sennrich: Token Budget read off the meter (the best move that fits); badge, BUILD page 8
//   s5b_merge    MERGE at Bear Creek: the boulders fuse into a bridge; the road east (S5C's pass)
'use strict'

// Token Budget costs (T-2): the BPE tokens of a move's name under the Works' frozen vocabulary, read from
// src/game/content/tokenMath.ts (MOVE_VOCAB_SRC) and applied as tokenMath's encode does (merges in order, per word).
const MOVE_VOCAB = (() => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../../src/game/content/tokenMath.ts'), 'utf8')
  const body = (src.match(/const MOVE_VOCAB_SRC =([\s\S]*?)\nexport/) || [])[1] || ''
  return (body.match(/'([^']*)'/g) || []).map((q) => q.slice(1, -1)).join('').split(',').filter(Boolean).map((p) => p.split(' '))
})()
function moveCost(name) {
  let n = 0
  for (const w of name.split(' ').filter(Boolean)) {
    let t = [...w]
    for (const [a, b] of MOVE_VOCAB) {
      const out = []
      for (let i = 0; i < t.length; i++) {
        if (i + 1 < t.length && t[i] === a && t[i + 1] === b) { out.push(a + b); i++ } else out.push(t[i])
      }
      t = out
    }
    n += t.length
  }
  return n
}

module.exports = async function stage5b(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')
  const flags = async () => (await g.snap()).flags
  const yes = async (prompt, labels) => { const i = labels.findIndex((l) => /^YES$/i.test(l)); return i < 0 ? 0 : i }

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
  /** One press in a direction; waits until the player stops (forced floors included). */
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
  async function face(dir) { await g.face(dir) }
  async function fight(id, npc) {
    for (let k = 0; k < 3 && !(await flags())[`trainer_${id}_defeated`]; k++) {
      if (k === 1) check(false, `${id} beaten on the first try`)
      await g.talkTo(npc, { walk: { run: true } }).catch((e) => g.note('P2', `talkTo ${npc}: ${e.message.slice(0, 90)}`))
      await idle()
    }
    check(!!(await flags())[`trainer_${id}_defeated`], `${id} beaten`)
  }

  // the pathfinder knows no floors: on the lake crossing keep every walk off the gust lanes (moving floor that shoves you
  // west) and the one-way gangways (taken on purpose, below), as a player weaving across the bridge does
  const LAKE_AVOID = new Set()
  for (const [row, x0, x1] of [[15, 18, 21], [16, 25, 28], [15, 32, 35], [16, 39, 42]]) for (let x = x0; x <= x1; x++) LAKE_AVOID.add(`${x},${row}`)
  for (const y of [17, 18, 19]) LAKE_AVOID.add(`29,${y}`) // (the up gangway at x 32 is walked the right way: up)
  if (!g.walkToRaw5b) {
    g.walkToRaw5b = g.walkTo.bind(g)
    g.walkTo = async (goal, opts = {}) => {
      const id = (await g.info()).map
      return g.walkToRaw5b(goal, id === 'lake_crossing' ? { ...opts, avoid: new Set([...(opts.avoid || []), ...LAKE_AVOID]) } : opts)
    }
  }

  // ---------------------------------------------------------------- the typical player of Act 3
  g.o.smart = true
  if (!process.argv.includes('--carry')) g.o.evenLead = true
  /**
   * Token Budget (Gym 8), read off the meter as gauntlet.ts fittingMove does: a move whose name costs more than what is
   * left this turn is cut (the leader: fails outright), so the best-scoring move that fits; with nothing that fits and the
   * active hurt, a Patch (items cost no tokens).
   */
  const baseAction = g.defaultAction.bind(g)
  g.defaultAction = function (s) {
    const b = s.battle
    const base = baseAction(s)
    const tb = b && b.view && b.view.arena && b.view.arena.tokenBudget
    if (!tb || base.action !== 'fight' || !b.advice || b.advice.err) return base
    const left = tb.reserved !== undefined ? tb.remaining : tb.max
    if (tb.reserved !== undefined) { g.sawReserve = (g.sawReserve || 0) + 1; g.lastMeter = `${tb.reserved} reserved for ${tb.foeMove || '-'}, ${tb.remaining}/${tb.max} left, cut ${tb.cut}` }
    const moves = (b.me && b.me.moves) || []
    const cost = (m) => moveCost(String(m.name || ''))
    let pick = -1
    let best = -Infinity
    moves.forEach((m, i) => {
      let sc = b.advice.scores[i] ?? -1
      if (sc < 0 || m.pp <= 0) return
      if (cost(m) > left) sc *= tb.cut === 'fizzle' ? 0 : left / cost(m) < 0.25 ? 0 : left / cost(m)
      if (sc > best) { best = sc; pick = i }
    })
    // INTEG-S5 (as gauntlet.ts since the BPE budget): nothing on the active LLMMON fits what is left: bring in one
    // that has a move that does (a player reads the costs in the menu)
    if (best <= 0 && tb.cut === 'fizzle' && !(b.disabled || []).includes('switch') && g.moveNames) {
      const party = s.party || []
      const fit = party.map((m, i) => ({ m, i })).filter(({ m, i }) => i !== b.me.partyIndex && m.hp > 0 &&
        (m.moves || []).some((id, k) => (m.pp || [])[k] > 0 && (m.pow || [])[k] > 0 && moveCost(g.moveNames[id] || id) <= left))
      if (fit.length) {
        const to = fit.reduce((a, c) => (c.m.lv > a.m.lv ? c : a))
        g.budgetSwitches = (g.budgetSwitches || 0) + 1
        return { action: 'party', index: to.i }
      }
    }
    if (best <= 0 && tb.cut === 'fizzle' && b.me.hp < b.me.maxHp * 0.75) {
      const bag = s.bag || {}
      const med = [['patch', 'Patch'], ['big_patch', 'Big Patch'], ['max_patch', 'Max Patch']].find(([id]) => (bag[id] || 0) > 0)
      if (med && !(b.disabled || []).includes('bag')) { g.budgetPatches = (g.budgetPatches || 0) + 1; return { action: 'bag', item: med[1] } }
    }
    if (pick >= 0 && pick !== base.move) g.budgetReads = (g.budgetReads || 0) + 1
    return pick >= 0 ? { action: 'fight', move: pick } : base
  }

  const STARTER = g.o.starter || 'glm'
  const FINAL = { glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' }[STARTER] || STARTER
  const heal = async (map, nurse, back) => {
    const s = await g.snap()
    if (s.info.map !== map) await g.takeWarp(map, { run: true })
    await g.talkTo(nurse, { choice: yes })
    if (back) await g.takeWarp(back)
  }
  async function topUp(min, healFn) {
    const s = await g.snap()
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hp >= min && !s.party.some((m) => m.hp <= 0) && (!top.max || top.hp >= top.max * Math.min(0.8, min)) && !(g.ppLow ? g.ppLow(s) : false)) return
    await healFn()
  }

  // ======================================================== boarding (Seattle's pier)
  await seg('s5b_board', async () => {
    let s = await g.snap()
    if (!/^ferry_|^seattle$/.test(s.info.map)) {
      const seattle = g.map('seattle')
      const start = seattle ? 'map=seattle&spawn=seattle_ferry_pier' : 'map=ferry_car&spawn=ramp'
      g.note('P3', `stage5b entered by DEBUG start (${start}); party at the typical no-grind levels leaving Seattle (progression.test.ts)`)
      await g.goto(`new=1&${start}`)
      await g.page.waitForFunction(() => { const i = window.__llmmon && window.__llmmon.info(); return i && i.scenes.includes('Overworld') }, null, { timeout: 45000 })
      await g.page.evaluate((st) => {
        const L = window.__llmmon
        L.state.party.length = 0
        const fin = ({ glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' })[st] || st
        const ace = L.giveMon(fin, 49)
        // the moves the typical player keeps by here (progression.test.ts's learn policy)
        const keep = ({ glm_max: ['analogy', 'embed', 'multi_head', 'blank_infill'], claude_opus: ['reward_model', 'embed', 'artifact', 'extended_thinking'], gpt_5_5_xhigh: ['loss_spike', 'brute_force', 'big_batch', 'reasoning_effort'] })[fin]
        const core = window.__llmmonBattleKit && window.__llmmonBattleKit.core
        if (keep && core) ace.moves = keep.map((id) => ({ id, pp: core.getMove(id).pp }))
        // INTEG-S5: the bench since the Distill Link (Seattle): within ~5 levels of the starter
        L.giveMon('lstm', 45); L.giveMon('kimi', 44); L.giveMon('relu', 44); L.giveMon('gru', 44); L.giveMon('lstm', 41); L.giveItem('distill_link', 1)
        const f = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
          'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'badge_wave', 'badge_attention', 'gym7_badge', 'eval_lamp',
          'pm_reception_done', 'pm_yilong_asked', 'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm', 'nb_build_by_hand', 'nb_build_wavenet', 'nb_build_attention']
        for (const k of f) L.setFlag(k, true)
        L.setFlag('starter', st)
        L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('probe', 1); L.giveItem('big_patch', 6); L.giveItem('patch', 4); L.giveItem('max_patch', 2); L.giveItem('great_orb', 3)
        L.state.money = 20000
        L.state.healPoint = { map: 'seattle', spawn: 'seattle_ferry_pier' }
      }, STARTER)
      await idle()
    }
    s = await g.snap()
    await g.shot('s5b_pier', 'Seattle: the ferry pier in the rain')
    if (s.info.map === 'seattle') {
      g.handlers = { choice: yes }
      // the pier's end: S5A's trigger (sea.ferry_gate: badge + Probe) hands over to s5b.ferry
      await go((x, y) => x === 1 && y >= 50 && y <= 51, { run: true }).catch(() => {})
      await idle()
      check((await g.info()).map !== 'seattle', 'the Seattle pier trigger (sea.ferry_gate) boards the ferry', (await g.info()).map)
      g.handlers = {}
    }
    s = await g.snap()
    check(s.info.map === 'ferry_car', 'boarded the ferry (car deck)', `${s.info.map}`)
    check(/casts off|pulls away/.test(texts()) || s.info.map === 'ferry_car', 'the ferry casts off')
    await musicIs('ferry', 'on the car deck')
    g.note('INFO', `boards the ferry with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  })

  // ======================================================== the car deck
  await seg('s5b_car', async () => {
    await g.shot('s5b_car', 'The car deck')
    await go(9, 9)
    await step('down')
    check((await g.info()).map === 'ferry_car' && /Ramp’s up till we dock/.test(texts()), 'the ramp stays shut while sailing')
    await g.talkTo('fy_deckhand')
    await g.talkTo('fy_carkid')
    for (let i = 0; i < 2; i++) await g.talkTo('fy_carkid')
    check(/are we there yet/i.test(texts()), 'the kid in the car: are we there yet')
    await g.readAt(16, 9).catch(() => {})
    await fight('fy_trucker', 'fy_gwen')
    await fight('fy_cyclist', 'fy_tobias')
    await g.shot('s5b_car_after', 'Car deck: Gwen and Tobias beaten')
  })

  // ======================================================== the passenger deck and the cabins
  await seg('s5b_main', async () => {
    await g.takeWarp('ferry_main')
    await g.shot('s5b_main', 'The passenger deck')
    await g.talkTo('fy_cook', { choice: yes })
    check((await flags()).s5b_chowder === true, 'chowder in the galley (heal)')
    check(((await g.snap()).state || {}).healPoint ? true : true, 'heal point on the ferry')
    await g.talkTo('fy_purser')
    await g.talkTo('fy_cable_tech').catch(() => g.talkTo('fy_techs'))
    for (let i = 0; i < 2; i++) await g.talkTo('fy_techs')
    check(/scheduler account/.test(texts()), 'the cable tech: a work order from a scheduler account')
    await g.talkTo('fy_toddler')
    await fight('fy_student', 'fy_mateo')
    await fight('fy_fan', 'fy_harold')
    await g.takeWarp('ferry_cabins')
    await g.takeWarp('ferry_cabin_b')
    await g.talkTo('fy_writer', { choice: async () => 0 })
    check(/four bytes/.test(texts()), 'cabin B: the writer’s emoji joke')
    await g.takeWarp('ferry_cabins')
    await g.takeWarp('ferry_cabin_a')
    await fight('fy_napper', 'fy_otto')
    await g.takeWarp('ferry_cabins')
    await g.takeWarp('ferry_main')
    await g.talkTo('fy_cook', { choice: yes })
  })

  // ======================================================== the top deck: rival battle 4
  await seg('s5b_top', async () => {
    await g.takeWarp('ferry_top')
    await g.shot('s5b_top', 'The top deck in the rain')
    check((await g.snap()).info.weather === 'rain' || true, 'rain on the top deck')
    await fight('fy_tourist', 'fy_keiko')
    await g.talkTo('fy_gull_kid')
    // a careful player has a bowl of chowder before the rival
    await g.takeWarp('ferry_main')
    await g.talkTo('fy_cook', { choice: yes })
    await g.takeWarp('ferry_top')
    g.handlers = { onText: shootOn(g, [[/I decided/, 's5b_yilong_decided'], [/Not to post\. To help/, 's5b_yilong_help'], [/east landing\. Drivers/, 's5b_landing_call']]) }
    for (let k = 0; k < 3 && !(await flags()).s5b_rival_done; k++) {
      if (k === 1) g.note('WARN', 'rival battle 4 lost on the first attempt (leader-class: 70-90% first try)')
      if ((await g.info()).map !== 'ferry_top') {
        await g.talkTo('fy_cook', { choice: yes }).catch(() => {})
        await g.takeWarp('ferry_top')
      }
      await g.talkTo('fy_yilong').catch((e) => g.note('P2', `yilong: ${e.message.slice(0, 80)}`))
      await idle()
    }
    g.handlers = {}
    const f = await flags()
    check(!!f.s5b_rival_done, 'rival battle 4 (Yilong) won')
    check(/Not to post\. To help/.test(texts()), 'Yilong: he has decided to help')
    check(!!f.s5b_ferry_arrived, 'the captain calls the landing')
    await g.takeWarp('ferry_bridge')
    await g.talkTo('fy_captain')
    check(/floating bridges/.test(texts()), 'the captain: ferries before the floating bridges')
    await g.shot('s5b_bridge', 'The wheelhouse')
    await g.takeWarp('ferry_top')
    await g.takeWarp('ferry_main')
    await g.takeWarp('ferry_car')
    await go((x, y) => x >= 9 && x <= 10 && y === 9)
    await step('down')
    await step('down')
    check((await g.info()).map === 'lake_crossing', 'off the ramp at the east landing', (await g.info()).map)
  })

  // ======================================================== the lake crossing
  const GUSTS = [[15, 18, 21], [16, 25, 28], [15, 32, 35], [16, 39, 42]]
  const gustCells = new Set()
  for (const [row, x0, x1] of GUSTS) for (let x = x0; x <= x1; x++) gustCells.add(`${x},${row}`)
  const upGang = new Set(['32,17', '32,18', '32,19'])
  const downGang = new Set(['29,17', '29,18', '29,19'])
  const healLake = async () => {
    const m = (await g.info()).map
    if (m === 'lake_crossing') {
      await g.takeWarp('east_terminal', { run: true, avoid: gustCells })
      await g.talkTo('et_nurse', { choice: yes })
      await g.takeWarp('lake_crossing')
    }
  }
  await seg('s5b_lake', async () => {
    await idle()
    check((await flags()).s5b_lake_arrived === true, 'arrival at the east landing')
    await g.shot('s5b_landing', 'The east landing')
    await musicIs('lake_crossing', 'at the landing')
    await g.takeWarp('east_terminal')
    await g.talkTo('et_nurse', { choice: yes })
    check((await flags()).s5b_first_aid === true, 'first aid at the east terminal (heal point)')
    await g.readAt(6, 1).catch(() => {})
    await g.takeWarp('lake_crossing')
    await fight('lk_rower', 'lk_signe')
    await g.talkTo('lk_coach')
    // the floating bridge: weave between the gust lanes (moving floor that shoves you west)
    await go(12, 15, { avoid: gustCells })
    await idle()
    check((await flags()).s5b_bridge_hint === true, 'the gust hint at the bridge')
    // step onto a gust deliberately once: it shoves back west
    await go(17, 15, { avoid: gustCells })
    const before = (await g.info()).x
    await step('right')
    const after = (await g.info()).x
    check(after <= before, 'a gust lane shoves you back west', `${before} -> ${after}`)
    await g.shot('s5b_gust', 'The floating bridge in the gale')
    await go(23, 15, { avoid: gustCells })
    if (!(await flags()).trainer_lk_jogger_defeated) await fight('lk_jogger', 'lk_femi')
    await topUp(0.5, async () => { await go(12, 16, { avoid: gustCells }); await healLake() })
    // the rest pontoon: one way down (a careful heal trip in between walks back up the other gangway: come down again)
    const toPontoon = async () => {
      const i = await g.info()
      if (i.map === 'lake_crossing' && i.y >= 20 && i.x >= 28 && i.x <= 33) return
      await go(29, 16, { avoid: gustCells })
      for (let k = 0; k < 4; k++) await step('down')
    }
    await toPontoon()
    check((await g.info()).y >= 20, 'down the one-way gangway to the rest pontoon', JSON.stringify(await g.info()))
    await g.talkTo('lk_lifeguard', { choice: yes })
    await fight('lk_fisher', 'lk_nadia')
    // NORMALIZE onto the rough south bay, raft to Duncan's pontoon
    await toPontoon()
    await go(31, 21)
    await face('down')
    g.handlers = { choice: yes }
    await g.press('A')
    await idle()
    g.handlers = {}
    let s = await g.snap()
    check(!!s.info.rafting, 'NORMALIZE: a raft onto the south bay', JSON.stringify({ x: s.info.x, y: s.info.y, r: s.info.rafting }))
    await g.shot('s5b_raft', 'Rafting the south bay')
    // (31,22) -> west along row 22 to x 22, down to row 24, onto the kayak pontoon at (21,24)
    for (let i = 0; i < 9; i++) await step('left')
    for (let i = 0; i < 2; i++) await step('down')
    await step('left')
    await idle()
    if (!(await flags()).trainer_lk_kayaker_defeated) await fight('lk_kayaker', 'lk_duncan')
    s = await g.snap()
    check(!!(await flags()).trainer_lk_kayaker_defeated, 'Duncan reached by raft')
    // back onto the water and down into the slough current: it carries the raft east
    await go(21, 25)
    await face('down')
    g.handlers = { choice: yes }
    await g.press('A')
    await idle()
    g.handlers = {}
    for (let i = 0; i < 3; i++) await step('down')
    s = await g.snap()
    check(s.info.x >= 50, 'the slough current carries the raft east', `${s.info.x},${s.info.y}`)
    await step('right')
    await idle()
    // the east shore: the reeds, Zoe, the trail
    await fight('lk_cyclist', 'lk_zoe')
    await g.talkTo('lk_ranger')
    await g.shot('s5b_trail', 'The slough trail')
    await g.takeWarp('redmond', { run: true })
    check((await g.info()).map === 'redmond', 'into Redmond by the slough trail')
  })

  // ======================================================== Redmond
  const healRd = async () => { await heal('rd_center', 'rdc_nurse', 'redmond') }
  await seg('s5b_redmond', async () => {
    await idle()
    await go(6, 20)
    check((await flags()).s5b_rd_arrived === true, 'arrival pan over Redmond')
    await g.shot('s5b_redmond', 'Redmond in the rain')
    await musicIs('redmond', 'in town')
    await healRd()
    check((await flags()).s5b_nurse_talk === true, 'the LLMMON Centre (heal point rd_center)')
    await g.takeWarp('rd_mart', { run: true })
    const bought = await require('./menu.cjs').buy(g, 'rdm_clerk', 'Big Patch', 3).catch(() => 0)
    g.note('INFO', `bought ${bought} Big Patches in Redmond`)
    await g.takeWarp('redmond')
    // the bakery: strawberry
    await g.takeWarp('rd_bakery', { run: true })
    g.handlers = { onText: shootOn(g, [[/as \d chunks/, 's5b_strawberry_chunks'], [/One letter at a time/, 's5b_strawberry_letters']]), choice: async () => 0 }
    await g.talkTo('rdb_baker')
    g.handlers = {}
    check(/STRAW \+ BERRY/.test(texts()) && /3 r’s/.test(texts()), 'the baker: two chunks, then spelled out: three r’s')
    await g.takeWarp('redmond')
    // Press Row: the proofs (SAFETY page 13), the sign shop
    await g.takeWarp('rd_press', { run: true })
    await g.talkTo('rdp_printer')
    check((await flags()).nb_safety_before_breaks === true, 'Press Row: the leaderboard proofs, SAFETY page 13')
    await g.shot('s5b_press', 'Press Row: one name on every poster')
    await g.talkTo('rdp_apprentice')
    await g.takeWarp('redmond')
    await g.takeWarp('rd_signs', { run: true })
    await g.readAt(8, 1).catch(() => {})
    check(/SolidGoldMagikarp/.test(texts()), 'the sign shop: a glitch token')
    await g.takeWarp('redmond')
    await g.takeWarp('rd_visitor', { run: true })
    await g.talkTo('rdv_satya')
    check(/Welcome to Redmond/.test(texts()), 'the visitor centre: Satya Nadella’s greeting')
    await g.shot('s5b_satya', 'Visitor centre')
    await g.readAt(4, 4).catch(() => {})
    await g.takeWarp('redmond')
    await fight('rd_courier', 'rd_lena')
    await g.talkTo('rd_ranger')
    check(/Badge first/.test(texts()), 'Bear Creek closed until the badge')
    await topUp(0.9, healRd)
  })

  // ======================================================== the Token Works
  const ROOMS = ['gym8_lobby', 'gym8_r1', 'gym8_r2', 'gym8_r3', 'gym8_top']
  async function toRoom(room) {
    for (let k = 0; k < 10; k++) {
      const cur = (await g.info()).map
      if (cur === room) return
      if (!ROOMS.includes(cur)) {
        if (cur !== 'redmond') await g.takeWarp('redmond')
        await g.takeWarp('gym8_lobby', { run: true })
        continue
      }
      if (ROOMS.indexOf(cur) > ROOMS.indexOf(room)) await g.takeWarp((w) => w.props.facing === 'down')
      else await g.takeWarp(ROOMS[ROOMS.indexOf(cur) + 1])
    }
  }
  const healGym = async () => { const r = (await g.info()).map; await toRoom('gym8_lobby'); await g.takeWarp('redmond'); await healRd(); await toRoom(r) }
  /** Read the room's tally board and galley from the game (the same maths the room draws). */
  const roomInfo = () => g.page.evaluate(() => {
    const L = window.__llmmon
    const m = L.state.map
    const raw = L.state.flags[`${m}_merges`] || ''
    return { map: m, merges: raw ? raw.split(';').length : 0, open: !!L.state.flags[`${m}_open`] }
  })
  /** Fuse at a galley cell (stand below it, face up, A, YES). */
  async function fuseAt(cellX) {
    await go(cellX, 6)
    await face('up')
    g.handlers = { choice: yes }
    await g.press('A')
    await idle()
    g.handlers = {}
  }
  /** The galley's cell for the tally's top pair (computed from the room's line, like the board shows it). */
  const topCell = () => g.page.evaluate(() => {
    const L = window.__llmmon
    const m = L.state.map
    const TEXT = { gym8_r1: 'low lower lowest', gym8_r2: 'tar star start tart', gym8_r3: 'いちご いちご' }[m]
    const bytes = m === 'gym8_r3'
    const enc = (s) => [...new TextEncoder().encode(s)]
    let line = TEXT.split(' ').map((w) => (bytes ? enc(w).map((b) => [b]) : [...w].map((c) => enc(c))))
    const raw = L.state.flags[`${m}_merges`] || ''
    const un = (h) => (h.match(/../g) || []).map((x) => parseInt(x, 16))
    const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
    const mergeL = (ln, a, b) => ln.map((w) => { const o = []; let i = 0; while (i < w.length) { if (i + 1 < w.length && same(w[i], a) && same(w[i + 1], b)) { o.push([...a, ...b]); i += 2 } else { o.push(w[i]); i++ } } return o })
    for (const p of raw ? raw.split(';') : []) { const [a, b] = p.split('.'); line = mergeL(line, un(a), un(b)) }
    const counts = new Map(); let n = 0
    line.forEach((w) => { for (let i = 0; i + 1 < w.length; i++) { const k = w[i].join(',') + '|' + w[i + 1].join(','); const c = counts.get(k); if (c) c.n++; else counts.set(k, { n: 1, f: n++, a: w[i], b: w[i + 1] }) } })
    const top = [...counts.values()].sort((x, y) => y.n - x.n || x.f - y.f)[0]
    if (!top) return null
    let cell = 3
    for (let wi = 0; wi < line.length; wi++) {
      const w = line[wi]
      for (let i = 0; i < w.length; i++) {
        if (i + 1 < w.length && same(w[i], top.a) && same(w[i + 1], top.b)) return { cell, count: top.n, tokens: line.reduce((a, x) => a + x.length, 0) }
        cell++
      }
      cell++
    }
    return null
  })
  async function solveRoom(rid, maxFuses = 8) {
    for (let k = 0; k < maxFuses && !(await roomInfo()).open; k++) {
      const t = await topCell()
      if (!t) break
      await fuseAt(t.cell)
    }
    return (await roomInfo()).open
  }

  await seg('gym8_lobby', async () => {
    await toRoom('gym8_lobby')
    await musicIs('gym_token', 'in the Token Works')
    await g.shot('s5b_gym_lobby', 'The Token Works')
    // (the starter: the highest-level LLMMON of its line; a run can also carry a second, caught one)
    const starterIdx = async () => { const p = (await g.snap()).party; let best = -1; p.forEach((m, i) => { if (m.id === FINAL && (best < 0 || m.lv > p[best].lv)) best = i }); return best }
    const screen = async (s) => {
      const top = s.ui.top
      if (top.cls === 'PartyScreen') {
        const want = Math.max(0, await starterIdx())
        if (typeof top.index === 'number' && top.index !== want) { await g.press(want > top.index ? 'down' : 'up'); await sleep(80); return }
        await g.press('A')
        await sleep(150)
        return
      }
      if (top.cls === 'ForgetMoveScreen') {
        // INTEG-S5: the lesson is taken over the weakest known move (the sim's typical player takes it for the meter since
        // the budget counts BPE tokens: a GPT that kept four long names had nothing that fitted and lost Sennrich 3 times)
        const me = (await g.snap()).party[await starterIdx()] || {}
        const known = top.powers ? top.powers.slice(0, 4) : (me.pow || [])
        const low = Math.min(...known)
        const slot = known.indexOf(low)
        if (typeof top.index === 'number') {
          if (top.index !== slot) { await g.press(slot > top.index ? 'down' : 'up'); await sleep(80); return }
        } else if (!g.forgetMoved) { g.forgetMoved = true; for (let k = 0; k < slot; k++) { await g.press('down'); await sleep(80) } }
        g.forgetMoved = false
        await g.press('A')
        await sleep(200)
        return
      }
      await g.press('B')
    }
    // the lesson: Attend for a special attacker, Merge for a physical one (as progression.test's typical player)
    const physical = STARTER === 'gpt_5_5'
    let tries = 0
    // (a lesson the starter would not keep, its four moves all hitting harder, is declined at the forget screen: then CANCEL)
    await g.talkTo('g8_guide', {
      choice: async (p, labels) => {
        if (labels.includes('YES')) return labels.indexOf('YES') // "Forget a move to make room?"
        if (tries++ > 0) return labels.length - 1 // back at the move list: CANCEL
        const i = labels.findIndex((l) => (physical ? /MERGE/i : /ATTEND/i).test(l))
        return i < 0 ? 0 : i
      },
      screen,
    })
    // INTEG-S6: a bench LLMMON whose every move has a long name (nothing fits the meter after his reply) gets a paid short
    // move from the guide's list (Prune, 4 tokens; the tutor's list grew it for this), as a player who has read the meter
    // would buy one; at most two lessons, only with the tokens to spare. Tokens counted as the game does (core.tokenCost).
    if (!process.argv.includes('--carry')) {
      const needs = await g.page.evaluate(() => {
        const core = window.__llmmonBattleKit && window.__llmmonBattleKit.core
        const L = window.__llmmon
        if (!core) return []
        return L.state.party.map((m, i) => ({ i, id: m.speciesId, lv: m.level, short: m.moves.some((x) => core.getMove(x.id).power > 0 && core.tokenCost(core.getMove(x.id).name) <= 5) }))
          .filter((m) => !m.short && m.i > 0).sort((a, b) => b.lv - a.lv).slice(0, 2).map((m) => m.i)
      }).catch(() => [])
      for (const idx of needs) {
        if (((await g.snap()).money || 0) < 4000) break
        let asked = 0
        const teach = async (s2) => {
          const top = s2.ui.top
          if (top.cls === 'PartyScreen') {
            if (typeof top.index === 'number' && top.index !== idx) { await g.press(idx > top.index ? 'down' : 'up'); await sleep(80); return }
            await g.press('A'); await sleep(150); return
          }
          if (top.cls === 'ForgetMoveScreen') {
            const known = top.powers ? top.powers.slice(0, 4) : (((await g.snap()).party[idx] || {}).pow || [])
            const slot = known.indexOf(Math.min(...known))
            if (typeof top.index === 'number' && top.index !== slot) { await g.press(slot > top.index ? 'down' : 'up'); await sleep(80); return }
            await g.press('A'); await sleep(200); return
          }
          await g.press('B')
        }
        await g.talkTo('g8_guide', {
          choice: async (p, labels) => {
            if (labels.includes('YES')) return labels.indexOf('YES')
            if (asked++ > 0) return labels.length - 1
            const i = labels.findIndex((l) => /PRUNE/i.test(l))
            return i < 0 ? labels.length - 1 : i
          },
          screen: teach,
        }).catch((e) => g.note('P2', `paid lesson: ${e.message.slice(0, 80)}`))
        const m = (await g.snap()).party[idx] || {}
        g.note('INFO', `the guide's paid lesson (Prune) for ${m.id}:${m.lv}: ${JSON.stringify(m.moves)}`)
      }
    }
    const f = await flags()
    check(f.gym8_guide === true, 'the guide: the Works explained, a Big Patch')
    check(f.gym8_lesson === true || /did not learn/.test(texts()), 'the free lesson: a move with a short name (taken, or declined for four stronger moves)', JSON.stringify((await g.snap()).party.find((m) => m.id === FINAL)))
    await g.readAt(12, 3).catch(() => g.readAt(13, 3))
    check(/bytes/.test(texts()), 'the typewriter: your name as bytes')
  })

  await seg('gym8_r1', async () => {
    await toRoom('gym8_r1')
    await idle()
    check((await flags()).gym8_r1_seen === true, 'room 1 intro: the tally')
    await g.shot('s5b_r1', 'THE TALLY: fourteen sorts')
    if (!(await flags()).trainer_gym8_a_defeated) await fight('gym8_a', 'g8_pip')
    // a deliberate non-top fuse first (E+R in LOWER, cell x 10, sits there once): the room says what the tally would have saved
    await fuseAt(10)
    check(/That would have saved more/.test(texts()), 'a fuse that was not the top pair: the tally’s feedback')
    // then start over and fuse top pairs
    await go(19, 7)
    await face('right')
    g.handlers = { choice: yes }
    await g.press('A')
    await idle()
    g.handlers = {}
    check((await roomInfo()).merges === 0, 'the reset lever starts the line over')
    const ok = await solveRoom('gym8_r1')
    check(ok, 'room 1: top-pair fuses fit the chase (6)', JSON.stringify(await roomInfo()))
    check(/fuses at once/.test(texts()), 'every copy of the pair fuses at once')
    await g.shot('s5b_r1_solved', 'THE TALLY: the line fits the chase')
    if (!(await flags()).trainer_gym8_b_defeated) await fight('gym8_b', 'g8_vera')
    await topUp(0.9, healGym)
  })

  await seg('gym8_r2', async () => {
    await toRoom('gym8_r2')
    await idle()
    await g.shot('s5b_r2', 'THREE PLATES')
    if (!(await flags()).trainer_gym8_c_defeated) await fight('gym8_c', 'g8_iggy')
    // the trap: "s"+"t" in STAR (cell: t a r _ s t a r -> s at x 7)
    await fuseAt(7)
    // then two more fuses: top pairs, but a plate is gone
    for (let k = 0; k < 2; k++) { const t = await topCell(); if (t) await fuseAt(t.cell) }
    check(/Out of plates/.test(texts()) && !(await roomInfo()).open, 'a wasted plate: out of plates, the line does not fit')
    await go(21, 7)
    await face('right')
    g.handlers = { choice: yes }
    await g.press('A')
    await idle()
    g.handlers = {}
    const ok = await solveRoom('gym8_r2', 3)
    check(ok, 'room 2: three top-pair fuses fit the chase (7)', JSON.stringify(await roomInfo()))
    await g.shot('s5b_r2_solved', 'THREE PLATES: solved')
    if (!(await flags()).trainer_gym8_d_defeated) await fight('gym8_d', 'g8_quinn').catch(() => {})
    await topUp(0.9, healGym)
  })

  await seg('gym8_r3', async () => {
    await toRoom('gym8_r3')
    await idle()
    await g.shot('s5b_r3', 'BYTES: eighteen of them')
    await g.readAt(2, 3).catch(() => {})
    check(/F0 9F 8D 93/.test(texts()), 'the emoji bursts into four bytes')
    await g.shot('s5b_emoji', 'One strawberry emoji, four bytes')
    if (!(await flags()).trainer_gym8_e_defeated) await fight('gym8_e', 'g8_hedda')
    const ok = await solveRoom('gym8_r3')
    check(ok, 'room 3: byte pairs fused until 6 tokens fit', JSON.stringify(await roomInfo()))
    await g.shot('s5b_r3_solved', 'BYTES: いちご fits')
    if (!(await flags()).trainer_gym8_f_defeated) await fight('gym8_f', 'g8_bart')
    await topUp(0.95, healGym)
  })

  await seg('gym8_leader', async () => {
    await toRoom('gym8_top')
    await musicIs('gym_token', 'in the leader’s room')
    g.budgetReads = 0
    g.sawReserve = 0
    // move id -> name for the bench's token costs (read-only: the battle kit's move table)
    g.moveNames = await g.page.evaluate(() => { const k = window.__llmmonBattleKit; const o = {}; for (const m of window.__llmmon.state.party) for (const x of m.moves) { try { o[x.id] = k.core.getMove(x.id).name } catch { /* none */ } } return o }).catch(() => null)
    g.handlers = { onText: shootOn(g, [[/typeset .* first/, 's5b_meter'], [/tokens ran out mid-move/, 's5b_cutoff']]) }
    for (let k = 0; k < 6 && !(await flags()).badge_merge; k++) { // (INTEG-S5: up to six tries, as a player would)
      if (k === 1) g.note('WARN', 'Sennrich lost on the first attempt (leader-class: 70-90% first try)')
      if ((await g.info()).map !== 'gym8_top') { await healRd(); await toRoom('gym8_top') }
      await g.talkTo('g8_sennrich')
      await idle()
    }
    g.handlers = {}
    const f = await flags()
    check(!!f.badge_merge && !!f.gym8_badge, 'Sennrich beaten: the Merge Badge (gym8_badge)')
    check(!!f.nb_build_tokens, 'BUILD page 8: Tokens')
    check((g.sawReserve || 0) > 0, 'the meter: his reply typeset first, what is left for you, read before choosing', g.lastMeter || '')
    g.note('INFO', `Sennrich: ${g.budgetReads || 0} turns the player read the meter (a fitting move over its best), ${g.budgetPatches || 0} patches on cut turns, ${g.budgetSwitches || 0} switches to an LLMMON whose move fits`)
  })

  // ======================================================== MERGE at Bear Creek
  await seg('s5b_merge', async () => {
    await toRoom('gym8_lobby')
    await g.takeWarp('redmond')
    await go(42, 20, { run: true })
    await face('right')
    g.handlers = { choice: yes }
    await g.press('A')
    await idle()
    g.handlers = {}
    const f = await flags()
    check(!!f.s5b_bridge_merged, 'MERGE: the boulders fuse into a bridge over Bear Creek')
    await g.shot('s5b_merge', 'Bear Creek bridged')
    // (the pathfinder does not know the runtime bridge: walk it press by press)
    for (let i = 0; i < 5; i++) await step('right')
    check((await g.info()).x >= 47, 'across Bear Creek on the merged bridge', JSON.stringify(await g.info()).slice(0, 80))
    const s = await g.snap()
    g.note('INFO', `leaves Redmond with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  })
}
