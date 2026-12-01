// Stage 4a (CONTENT-S4A): Toronto and the Backprop Dojo (Gym 5), played through the real interactions.
//
//   s4a_arrive     a DEBUG start (`--from stage4a`): the Act 1 flags, the party at the act-break levels,
//                  then the arrival script S4C will call from the flight (`toronto.arrive`): Ilse with
//                  the name sign, Yilong out of the same door, night
//   s4a_night      the Model Center (no overnight rest before the rink), the department store (Big
//                  Patches), Prof. Lin's gift Kimi, the transit board, the PATH under the store (two
//                  commuters, the lost tourist), Union Hall's transit desk (the side quest: TRIPS RUN is
//                  gamed too, then RIDERS HOME), the tourist led home
//   s4a_rival      the rink at night under the lights: Yilong (rival battle 3), his bag on the bench
//   s4a_morning    the overnight rest, morning, Tess with the pause-meeting invitation
//   s4a_city       the streetcar (now stopping) ridden from the College loop to Union, the dojo-path
//                  sign, the institute's 1986 plaque, the snowman, HONEY RING (a double-double)
//   s4a_rink       Coach Mel's drill (eleven glides, three pucks, Firewall Mesh) and the two skaters
//   gym5_k1        KATA 1: a wrong practice plate (the sensei's nudge says no), the rule, the exam once
//                  wrong (a fresh row), then right; Ilse
//   gym5_k2        KATA 2: the classic split (a = +1) caught by the nudge, then copy/sum; exam once
//                  wrong, then right; Ravi
//   gym5_k3        KATA 3: W x g refused (3 and 2 don't meet), x x g' (the right numbers, wrong shape)
//                  refused by the grid, g x x' onto dW, W' x g onto dx; Mei; the exam room once wrong
//   gym5_k4        THE GAUNTLET: one hall submitted with a wrong plate (a fresh network), then exact x13
//   gym5_leader    Hinton (cross_entropy), the Chain Badge, BUILD page 5, the printout (SAFETY page 8)
//   s4a_chain      CHAIN RULE across the ravine bridge with Hinton; the west road
'use strict'

// ---------------------------------------------------------------- the dojo's numbers (mirrors ninjaMath.ts)
const K1_PRACTICE_G = [0.1, 0.2, -0.4, 0.1]
const K1_EXAMS = [[[0.3, 0.1, 0.2, 0.4], 0], [[0.2, 0.5, 0.2, 0.1], 3], [[0.4, 0.3, 0.2, 0.1], 1], [[0.1, 0.1, 0.7, 0.1], 2], [[0.6, 0.1, 0.1, 0.2], 3], [[0.1, 0.3, 0.3, 0.3], 0], [[0.2, 0.2, 0.2, 0.4], 2], [[0.5, 0.2, 0.1, 0.2], 0]]
const K2_EXAMS = [[3, -2, 1], [-1, 4, 2], [2, 2, -3], [4, -1, -1], [-2, -3, 4], [1, 3, 3], [-3, 1, -2], [2, -4, 3]]
// kata 3 practice (K3_PRACTICE): the hand-filled dW grid is g x' (FIX-S4A: the exam has no arithmetic any more)
const K3_G = [3, -2]
const K3_X = [2, -1, 1]
const NETS = [
  { probs: [0.1, 0.6, 0.3], answer: 1, W2: [2, 1, -2], h: 0.5, W1: [2, -1], CA: [1, -1], CB: [-1, 0], tokens: 'ABA' },
  { probs: [0.2, 0.3, 0.5], answer: 2, W2: [-2, 2, 2], h: -0.5, W1: [1, 2], CA: [0, 1], CB: [-1, -1], tokens: 'BAA' },
  { probs: [0.5, 0.4, 0.1], answer: 0, W2: [-2, -1, -2], h: 0.5, W1: [2, 1], CA: [2, 1], CB: [1, -1], tokens: 'ABB' },
  { probs: [0.6, 0.2, 0.2], answer: 2, W2: [-1, -1, -2], h: 0.5, W1: [2, -1], CA: [-1, 0], CB: [0, 2], tokens: 'ABA' },
  { probs: [0.4, 0.4, 0.2], answer: 0, W2: [1, 1, -1], h: 0.5, W1: [-1, -2], CA: [-1, -1], CB: [1, -1], tokens: 'BBA' },
  { probs: [0.2, 0.7, 0.1], answer: 0, W2: [1, 2, 2], h: 0.5, W1: [2, -2], CA: [0, -1], CB: [-1, 2], tokens: 'BBA' },
  { probs: [0.3, 0.5, 0.2], answer: 2, W2: [1, 1, 2], h: 0.5, W1: [1, 1], CA: [1, -1], CB: [0, -1], tokens: 'BAA' },
]
const r1 = (v) => Math.round(v * 10) / 10 + 0
const PLATES = ['dz1', 'dz2', 'dz3', 'dh', 'da', 'dW1a', 'dW1b', 'de1', 'de2', 'dCA1', 'dCA2', 'dCB1', 'dCB2']
const K4_X = { dCA1: 3, dCA2: 5, dCB1: 7, dCB2: 9, dW1a: 13, dW1b: 15, de1: 17, de2: 19, da: 23, dh: 28, dz1: 33, dz2: 35, dz3: 37 }
function netAnswers(n) {
  const dz = n.probs.map((p, i) => r1(p - (i === n.answer ? 1 : 0)))
  const dh = r1(n.W2.reduce((s, w, i) => s + w * dz[i], 0))
  const da = r1((1 - n.h * n.h) * dh)
  const e = [0, 0]
  for (const t of n.tokens) { const r = t === 'A' ? n.CA : n.CB; e[0] += r[0]; e[1] += r[1] }
  const nA = [...n.tokens].filter((t) => t === 'A').length
  const de = [r1(n.W1[0] * da), r1(n.W1[1] * da)]
  return { dz1: dz[0], dz2: dz[1], dz3: dz[2], dh, da, dW1a: r1(da * e[0]), dW1b: r1(da * e[1]), de1: de[0], de2: de[1], dCA1: r1(nA * de[0]), dCA2: r1(nA * de[1]), dCB1: r1((3 - nA) * de[0]), dCB2: r1((3 - nA) * de[1]) }
}
// tools/maps/toronto.py rink_solvable(): each glide and where it stops
const RINK_GLIDES = [['down', 34, 35], ['right', 39, 35], ['right', 40, 35], ['up', 40, 28], ['left', 33, 28], ['down', 33, 35], ['left', 30, 35], ['up', 30, 34], ['up', 30, 30], ['right', 35, 30], ['up', 35, 27]]

module.exports = async function stage4a(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  // FIX-S4A: on King St a walk the streetcar cuts short can end in the wrong door (the department store's is
  // two tiles from the College loop): when a named door leads somewhere else, step back out and try again.
  const rawTakeWarp = g.takeWarp.bind(g)
  g.takeWarp = async (match, opts = {}) => {
    const from = (await g.info()).map
    let r = await rawTakeWarp(match, opts)
    for (let k = 0; k < 3 && typeof match === 'string' && from === 'toronto'; k++) {
      const now = (await g.info()).map
      if (now === match || now === from) break
      g.note('INFO', `walked into ${now} on the way to ${match}: back out`)
      await rawTakeWarp('toronto').catch(() => {})
      r = await rawTakeWarp(match, opts)
    }
    return r
  }
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')
  const flags = async () => (await g.snap()).flags
  const pickBy = (re) => async (prompt, labels) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? 0 : i }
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
    for (let i = 0; i < 12; i++) {
      // the streetcar moves while you walk: a path it cuts is simply tried again
      let r = null
      try { r = await g.walkTo(ok, { stopOnInterrupt: true, ...opts }) } catch (e) { if (i >= 10) throw e; await sleep(400) }
      await idle()
      const s = await g.snap()
      if (r && r.mapChanged) return s
      if (ok(s.info.x, s.info.y)) return s
      // FIX-S4A: stuck on the rails (King St rows 23..24) with the streetcar waiting for you: step off first,
      // the way a person would, and let it pass
      if (s.info.map === 'toronto' && (s.info.y === 23 || s.info.y === 24)) { await step('up'); await sleep(FAST ? 300 : 900) }
    }
    return g.snap()
  }
  async function step(dir, n = 1) {
    for (let i = 0; i < n; i++) {
      await idle()
      const b = await g.info()
      for (let k = 0; k < 3; k++) {
        await g.press(dir, 130)
        await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 6000 }).catch(() => {})
        const a = await g.info()
        if (a.x !== b.x || a.y !== b.y || a.map !== b.map || a.busy) break
      }
      await idle()
    }
  }
  const dialOpen = () => g.page.evaluate(() => window.__llmmonDial || null)
  /** Stand by plate (x, y), open its dial with A, turn it to `value`, set it with A. */
  async function setPlate(x, y, value, faces) {
    for (let tries = 0; tries < 4; tries++) {
      const f = await g.approach(x, y, faces ? { faces } : {})
      if (!f) throw new Error(`cannot reach plate ${x},${y}`)
      await idle()
      await g.press('A')
      let d = null
      for (let i = 0; i < 40 && !d; i++) { await sleep(40); d = await dialOpen() }
      if (!d) { // a dialogue instead (e.g. "practise first"): read it out
        await idle()
        continue
      }
      for (let guard = 0; guard < 80; guard++) {
        d = await dialOpen()
        if (!d || Math.abs(d.value - value) < 1e-6) break
        await g.press(d.value < value ? 'up' : 'down', 40)
        await sleep(FAST ? 40 : 70)
      }
      await g.press('A')
      for (let i = 0; i < 30 && (await dialOpen()); i++) await sleep(40)
      await idle()
      return true
    }
    return false
  }
  const read = (x, y, re = /^YES$/) => g.readAt(x, y, { choice: pickBy(re) })
  const center = async () => {
    const s = await g.snap()
    if (s.info.map !== 'toronto' && s.info.map !== 'to_center') {
      for (let k = 0; k < 6 && (await g.info()).map !== 'toronto'; k++) {
        const m = g.map((await g.info()).map)
        const out = m.objectsOfType('warp').find((w) => w.props.toMap === 'toronto')
        if (out) await g.takeWarp('toronto')
        else await g.takeWarp((w) => w.props.facing === 'down')
      }
    }
    // (FIX-S4A: robust: a walk the streetcar cut short can end in the wrong door on King St; come out and retry)
    for (let k = 0; k < 4 && (await g.info()).map !== 'to_center'; k++) {
      if ((await g.info()).map !== 'toronto') await toTown()
      await g.takeWarp('to_center', { run: true }).catch(() => {})
    }
    await g.talkTo('toc_nurse', { choice: pickBy(/^NO$/) })
  }
  async function toTown() {
    for (let k = 0; k < 8 && (await g.info()).map !== 'toronto'; k++) {
      const m = g.map((await g.info()).map)
      const out = m.objectsOfType('warp').find((w) => w.props.toMap === 'toronto')
      if (out) await g.takeWarp('toronto')
      else await g.takeWarp((w) => w.props.facing === 'down' || /^to_|gym5_lobby/.test(w.props.toMap))
    }
  }
  const ROOMS = ['gym5_lobby', 'gym5_k1', 'gym5_k2', 'gym5_k3', 'gym5_k3x', 'gym5_k4', 'gym5_top']
  async function toRoom(room) {
    if (!ROOMS.includes((await g.info()).map)) { await toTown(); await g.takeWarp('gym5_lobby', { run: true }) }
    for (let k = 0; k < 10; k++) {
      const cur = (await g.info()).map
      if (cur === room) return
      const i = ROOMS.indexOf(cur)
      const j = ROOMS.indexOf(room)
      if (j > i) await g.takeWarp(ROOMS[i + 1])
      else await g.takeWarp(ROOMS[i - 1] === 'gym5_lobby' && cur === 'gym5_k1' ? 'gym5_lobby' : ROOMS[i - 1])
    }
  }
  async function heal() {
    const room = (await g.info()).map
    await toTown()
    await center()
    await g.takeWarp('toronto')
    if (ROOMS.includes(room)) await toRoom(room)
  }
  async function topUp(min = 0.6) {
    const s = await g.snap()
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (hp >= min && !s.party.some((m) => m.hp <= 0) && (!top.max || top.hp >= top.max * 0.5) && !(g.ppLow ? g.ppLow(s) : false)) return
    await heal()
  }
  async function backTo(room) {
    await idle()
    if ((await g.info()).map === room) return
    if (room === 'to_path') { await toTown(); await g.takeWarp('to_mart_1f', { run: true }); await g.takeWarp('to_path'); return }
    if (ROOMS.includes(room)) return toRoom(room)
    await toTown()
  }
  async function trainer(npcId, flag, label) {
    const room = (await g.info()).map
    for (let k = 0; k < 3 && !(await flags())[flag]; k++) {
      if (k === 1) check(false, `${label} beaten on the first try`)
      await topUp(0.7)
      await backTo(room) // a heal or a white-out leaves you at the Model Center
      g.handlers = Object.assign({}, g.handlers, { battleAction: oddsPlay })
      await g.talkTo(npcId, { walk: { run: true } }).catch(async (e) => {
        await sleep(500)
        await idle()
        await backTo(room)
        await g.talkTo(npcId, { walk: { run: true } }).catch(() => g.note('P2', `talkTo ${npcId}: ${e.message.slice(0, 80)}`))
      })
      await idle()
      delete g.handlers.battleAction
    }
    check(!!(await flags())[flag], `${label} beaten`)
  }

  /**
   * FIX-S4A: the dojo's battles (cross_entropy) played the sensible way: the chart-reading choice (gauntlet.ts
   * 'smart', via __ptAdvice) weighted by how hard each move would land right now according to his odds panel
   * (`mult`: the moves he bets on land softer). Like a person, it also uses its quiet moves when every attack is
   * braced for: a heal (Summarize) when low, a boost (Thinking Mode...) while the bars cool down. Heals from the
   * bag and switches as the default careful player.
   */
  async function oddsPlay(s, gg) {
    const plan = gg.defaultAction(s)
    if (plan.action !== 'fight') return plan
    const adv = s.battle.advice
    const o = await gg.page.evaluate(() => {
      const L = window.__llmmon
      const kit = window.__llmmonBattleKit
      const i = L.battleInfo && L.battleInfo()
      const v = i && i.view
      const odds = v && v.arena && v.arena.odds
      if (!odds || !kit) return null
      const quiet = v.player.moves.map((m) => {
        const d = m.id ? kit.core.getMove(m.id) : null
        const self = d && d.effect && d.effect.self ? Object.values(d.effect.self).reduce((a, n) => a + Math.max(0, Number(n) || 0), 0) : 0
        return { heal: !!(d && d.healFraction), boost: self, pp: m.pp, status: !d || d.category === 'status' }
      })
      return { mults: odds.moves.map((m) => m.mult), hp: v.player.hp / v.player.maxHp, quiet }
    })
    if (!adv || adv.err || !adv.scores || !o) return plan
    const c = gg.curBattle || {}
    let bi = plan.move ?? adv.best
    let bv = -1
    adv.scores.forEach((sc, i) => { const v = sc > 1 ? sc * (o.mults[i] ?? 1) : -1; if (v > bv) { bv = v; bi = i } })
    const raw = Math.max(...adv.scores)
    const ok = (i) => o.quiet[i] && o.quiet[i].pp > 0 && (o.mults[i] ?? 1) >= 0.6
    const heal = o.quiet.findIndex((q, i) => q.heal && ok(i))
    if (heal >= 0 && o.hp < 0.45 && (c.quietHeals || 0) < 2) { c.quietHeals = (c.quietHeals || 0) + 1; return { action: 'fight', move: heal } }
    const boost = o.quiet.reduce((b, q, i) => (q.status && q.boost > 0 && ok(i) && (b < 0 || q.boost > o.quiet[b].boost) ? i : b), -1)
    if (boost >= 0 && bv < 0.45 * raw && o.hp > 0.5 && (c.quietBoosts || 0) < 2) { c.quietBoosts = (c.quietBoosts || 0) + 1; return { action: 'fight', move: boost } }
    return { action: 'fight', move: bi }
  }

  // ======================================================== arrival
  await seg('s4a_arrive', async () => {
    let s = await g.snap()
    if (s.info.map !== 'toronto') {
      g.note('P3', 'stage4a entered Toronto by DEBUG start (toronto/arrivals + toronto.arrive), party at the act-break levels')
      // the map's onEnter plays the arrival for a player standing at the arrivals spawn (as after the flight)
      g.handlers = { onText: shootOn(g, [[/The sign says/, 'arrive_sign'], [/Landed first/, 'arrive_yilong']]) }
      await g.goto('new=1&map=toronto&spawn=arrivals')
      await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
      await sleep(300)
      await idle()
      await g.page.evaluate((starter) => {
        const L = window.__llmmon
        L.state.party.length = 0
        L.giveMon(({ glm: 'glm_plus', gpt_5_5: 'gpt_5_5_thinking', claude_fable: 'claude_sonnet' })[starter] || starter, 33)
        L.giveMon('relu', 25) // the typical player's creek-trail catch (progression.test.ts)
        L.giveMon('claude_haiku', 21)
        L.giveMon('llama_scout', 21) // the Caltrain catch the typical player still carries
        // FIX-S4A: the movesets the typical player has by now (progression.ts: a new move replaces the weakest when
        // it hits harder), not the four most recent learnset entries; the weakest first, as an evolution's new move
        // replaces the first slot
        const MOVES = {
          glm_plus: ['graph_reason', 'embed', 'analogy', 'blank_infill'],
          gpt_5_5_thinking: ['backprop', 'next_token', 'big_batch', 'reasoning_effort'],
          claude_sonnet: ['warm_nudge', 'artifact', 'knowledge_transfer', 'extended_thinking'],
        }
        const lead = L.state.party[0]
        const ms = MOVES[lead.speciesId]
        if (ms) lead.moves = ms.map((id) => ({ id, pp: 15 }))
        const f = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
          'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'cal_overfit_done', 'yard_cleared', 'campus_signed', 'campus_tour_done',
          'proxy_unseen_test', 'mv_eval_done', 'eval_lamp', 'sfo_cargo_gone', 'act1_complete', 'nb_safety_fluent_wrong', 'nb_safety_fast_uneven', 'nb_safety_speeding_up',
          'nb_safety_passing', 'nb_safety_exam', 'nb_safety_watched', 'nb_safety_staying_on', 'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm']
        for (const k of f) L.setFlag(k, true)
        L.setFlag('starter', starter)
        L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('patch', 3); L.giveItem('big_patch', 3); L.giveItem('great_orb', 2)
        L.state.money = 14000
      }, g.o.starter || 'glm')
    }
    g.handlers = { onText: shootOn(g, [[/The sign says/, 'arrive_sign'], [/Landed first/, 'arrive_yilong']]) }
    await g.page.evaluate(() => { window.__s4aArrive = window.__llmmon.runScript('toronto.arrive') })
    await sleep(400)
    await idle()
    g.handlers = {}
    s = await g.snap()
    check(s.info.map === 'toronto' && s.info.x === 37 && s.info.y === 11, 'arrival: outside Pearson Arrivals (spawn arrivals 37,11)', `${s.info.map} ${s.info.x},${s.info.y}`)
    // (S7C: a chain part resumed at checkpoint `to` CONTINUEs straight into the arrival scene before this segment listens)
    check(!!s.flags.to_arrived && !!s.flags.to_night && ((/Karpathy wrote/.test(texts()) && /Rink\. Tonight/.test(texts())) || g.resumedAt === 'to'), 'Ilse met you with the sign; Yilong named the rink; night')
    await musicIs('toronto', 'in Toronto')
    await g.shot('arrive_night', 'Toronto at night, King Street')
    g.note('INFO', `arrives in Toronto with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  })

  // ======================================================== the first evening
  await seg('s4a_night', async () => {
    await g.readAt(38, 19)
    check(/ON TIME TODAY: 100%/.test(texts()) && /OPTIMISED OVERNIGHT BY PROXY/.test(texts()), 'the transit board: ON TIME 100%, 4 OF 9 routes, Proxy pilot (shown, not narrated)')
    await g.shot('transit_board', 'The transit board')
    await g.takeWarp('to_center', { run: true })
    await g.talkTo('toc_nurse', { choice: pickBy(/^NO$/) })
    check(/battle at the rink tonight/.test(texts()) && (await flags()).to_night, 'no overnight rest before the rink (the nurse points to Yilong)')
    await g.takeWarp('toronto')
    // Prof. Lin's gift
    await g.takeWarp('to_house_buff', { run: true })
    await g.talkTo('hb_lin', { choice: pickBy(/^YES$/) })
    let s = await g.snap()
    // S7C: with the creek ReLU (stage3b) the party can be full: Kimi goes to storage, and the player swaps her in at the
    // Model Center's PC for the weakest (the sim's typical player keeps five, boxing old catches as new ones come)
    const kimiBoxed = !s.party.some((m) => m.id === 'kimi')
    check(!!s.flags.to_kimi_gift && (!kimiBoxed || /sent to storage/.test(texts())), 'Prof. Emerita Lin: gift Kimi')
    await g.takeWarp('toronto')
    if (kimiBoxed && (g.o.evenLead || g.o.careful)) {
      await g.takeWarp('to_center', { run: true })
      await g.walkTo({ x: 11, y: 8 }, { run: true }).catch(() => {})
      await g.face('up')
      const swaps = await require('./menu.cjs').rebalanceAtPC(g, { sleep, FAST, max: 1 }).catch((e) => { g.note('P2', `PC rebalance: ${e.message.slice(0, 80)}`); return [] })
      s = await g.snap()
      g.note('INFO', `Toronto PC: ${swaps.length ? swaps.join(', ') : 'no swap'}; party ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
      check(s.party.some((m) => m.id === 'kimi'), 'Kimi swapped into the party at the Model Center PC', JSON.stringify(swaps))
      await g.takeWarp('toronto')
    }
    // the College loop stop, by the crosswalk (FIX-S4A: the west layover sits beside it, clear of the Model Center)
    await toTown()
    await go(18, 25, { run: true })
    await g.readAt(20, 26, { choice: pickBy(/^NO$/) })
    check(/not served/.test(texts()), 'the streetcar stop is skipped "to keep Line 5 on time"')
    // the department store: Big Patches; then down to the PATH
    await g.takeWarp('to_mart_1f', { run: true })
    const bought = await require('./menu.cjs').buy(g, 'tm_clerk', 'Big Patch', 3)
    g.note('INFO', `bought ${bought} Big Patches in the Toronto department store`)
    await g.takeWarp('to_mart_2f')
    await g.shot('mart_2f', 'Token Mart 2F: held items and evolution items')
    await g.takeWarp('to_mart_1f')
    await g.takeWarp('to_path')
    await g.shot('path', 'The PATH under downtown')
    check((await g.info()).map === 'to_path', 'the PATH: down the department store stairs')
    await g.talkTo('ph_tourist')
    await trainer('ph_commuter_a', 'trainer_path_commuter_defeated', 'PATH commuter Sanjay')
    await backTo('to_path')
    await trainer('ph_commuter_b', 'trainer_path_coder_defeated', 'PATH coder Mira')
    await backTo('to_path')
    await g.readAt(12, 8)
    await g.takeWarp('to_union')
    check((await g.info()).map === 'to_union', 'the PATH comes up in Union Hall')
    // the transit desk: TRIPS RUN first (gamed too), then RIDERS HOME
    let pick = /^TRIPS RUN$/
    await g.talkTo('un_dora', { choice: async (p, labels) => labels.findIndex((l) => pick.test(l)) })
    check(/loops the block with its doors shut/.test(texts()) && !(await flags()).to_transit_fixed, 'transit desk: TRIPS RUN is gamed too (empty cars loop the block)')
    pick = /^RIDERS HOME$/
    await g.talkTo('un_dora', { choice: async (p, labels) => labels.findIndex((l) => pick.test(l)) })
    s = await g.snap()
    check(!!s.flags.to_transit_fixed && /stops, and opens its doors/.test(texts()), 'transit desk: RIDERS HOME, the streetcar stops again')
    await g.talkTo('un_dora')
    check((s = await g.snap()).bag.eval_report > 0, 'Dora’s reward: the Eval Report')
    // the tourist: back down and lead them up
    await g.takeWarp('to_path')
    await g.talkTo('ph_tourist', { choice: pickBy(/^YES$/) })
    await idle()
    if ((await g.info()).map === 'to_union') await g.talkTo('un_tourist_found')
    check(!!(await flags()).path_tourist_paid, 'the lost tourist led to Union Hall (Great Orbs, Clarity Berries)')
    await toTown()
  })

  // ======================================================== the rink at night: rival battle 3
  await seg('s4a_rival', async () => {
    await topUp(0.95)
    for (let k = 0; k < 3 && !(await flags()).to_rival_done; k++) {
      // FIX-S4A: a leader-class fight; a sensible player loses it 10-30% of the time by design (BATTLE_API "Leader balance")
      if (k === 1) g.note('INFO', 'lost to Yilong (rival 3) on the first try: a rematch after healing (leader-class, by design sometimes)')
      await topUp(0.95)
      if ((await g.info()).map !== 'toronto') await toTown()
      g.handlers = {
        onText: shootOn(g, [[/never stops is never late/, 'rival_stakes'], [/deleting the thread|Deleting the post|Thread: deleted/, 'rival_after']]),
        battle: async (b) => { if (b.battle.phase === 'command' && !g.rivalShot && b.battle.view && b.battle.view.turn >= 2) { g.rivalShot = true; await g.shot('rival_battle', 'Yilong under the lights') } return false },
      }
      await go((x, y) => y === 25 && (x === 34 || x === 35), { run: true })
      await step('down')
      await idle()
      g.handlers = {}
    }
    const s = await g.snap()
    check(!!s.flags.to_rival_done && /never stops is never late/.test(texts()), 'Yilong (rival 3) on the rink at night, the stakes: his thread about the transit board')
    check((/Union Hall/.test(texts()) || /ruins my diagram/.test(texts())) && /Capsule Inn/.test(texts()), 'Yilong reacts to the transit desk and points to Scorewell at the Capsule Inn')
    // INTEG-S4: Yilong's bag is on the rink bench (four bench tiles, any side). After a rematch the careful player
    // may already have rested at the Model Center (morning: the drill skaters stand on the ice), so read the
    // bench from whichever side is free instead of walking to one fixed tile
    g.resting = true
    try { await g.readAt(31, 38).catch(() => g.readAt(36, 38)) } finally { g.resting = false }
    check(((await g.snap()).bag.max_patch || 0) >= 2, 'Yilong’s bag on the rink bench: two Max Patches ("NOT FOR YOU")')
  })

  // ======================================================== morning
  await seg('s4a_morning', async () => {
    await toTown()
    await g.takeWarp('to_center', { run: true })
    g.handlers = { onText: shootOn(g, [[/TO EVERY LAB/, 'tess_invitation']]) }
    await g.talkTo('toc_nurse', { choice: pickBy(/^YES$/) })
    await idle()
    g.handlers = {}
    const s = await g.snap()
    check(!s.flags.to_night && !!s.flags.to_rested && !!s.flags.to_tess_inn, 'overnight rest: morning; Tess arrived with the invitation')
    check(/A MEETING IN WATERLOO, THIS WEEK\. ON A PAUSE/.test(texts()), 'the pause-meeting invitation (to every lab: send a delegate)')
    await g.shot('morning', 'Toronto in the morning')
  })

  // ======================================================== the city
  await seg('s4a_city', async () => {
    // ride the streetcar: College loop -> Union loop
    await toTown()
    await go(18, 25, { run: true })
    await g.readAt(20, 26, { choice: pickBy(/^YES$/) })
    await idle()
    let s = await g.snap()
    check(!!s.flags.to_rode_streetcar && s.info.x >= 38, 'rode Line 5 from the College loop to the Union loop', `${s.info.x},${s.info.y}`)
    await g.shot('streetcar', 'Off the streetcar at the Union loop')
    await g.readAt(15, 33)
    check(/NO AUTOGRAD BEYOND THIS POINT/.test(texts()), 'the dojo path sign: NO AUTOGRAD BEYOND THIS POINT')
    await g.readAt(12, 39)
    check(/DEEP LEARNING WINTER IS OVER/.test(texts()), 'the snowman')
    await g.takeWarp('to_institute', { run: true })
    await g.readAt(7, 3)
    check(/Rumelhart, Hinton and Williams/.test(texts()) && /323/.test(texts()), 'the institute: the 1986 paper plaque')
    await g.takeWarp('toronto')
    await g.takeWarp('to_donut', { run: true })
    await g.talkTo('dn_barista', { choice: pickBy(/^YES$/) })
    check(/double-double/.test(texts()), 'HONEY RING: a double-double')
    await g.talkTo('dn_grad_c')
    await g.takeWarp('toronto')
    await g.takeWarp('to_inn', { run: true })
    await g.talkTo('inn_tess')
    await g.readAt(6, 5)
    check(/STATUS: MONITORING/.test(texts()), 'the Capsule Inn: Scorewell’s incident whiteboard')
    await g.takeWarp('toronto')
  })

  // ======================================================== the rink drill
  await seg('s4a_rink', async () => {
    await topUp(0.7)
    await g.talkTo('to_coach', { walk: { run: true } })
    check(!!(await flags()).to_drill, 'Coach Mel’s drill started')
    await go(34, 27)
    for (const [d, ex, ey] of RINK_GLIDES) {
      for (let k = 0; k < 4; k++) {
        await idle()
        await g.face(d)
        await g.press(d, 120)
        await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 8000 }).catch(() => {})
        await sleep(FAST ? 80 : 200)
        await idle()
        const i = await g.info()
        if (i.x === ex && i.y === ey) break
        if (k === 3) g.note('P2', `rink glide ${d} ended at ${i.x},${i.y}, expected ${ex},${ey}`)
      }
    }
    let s = await g.snap()
    check(Number(s.flags.to_pucks) === 7, 'eleven glides: all three pucks', `pucks ${s.flags.to_pucks} at ${s.info.x},${s.info.y}`)
    await g.shot('rink', 'The rink drill')
    await g.talkTo('to_coach', { walk: { run: true } })
    s = await g.snap()
    check(!!s.flags.to_drill_done && (s.bag.firewall_mesh || 0) > 0, 'drill prize: Firewall Mesh')
    await trainer('to_skater_a', 'trainer_to_skater_a_defeated', 'Rink Rat Gord')
    await trainer('to_skater_b', 'trainer_to_skater_b_defeated', 'Figure Skater Anouk')
  })

  // ======================================================== the Backprop Dojo
  await seg('gym5_k1', async () => {
    await heal()
    await toTown()
    await g.takeWarp('gym5_lobby', { run: true })
    await musicIs('gym_dojo', 'in the dojo')
    await g.talkTo('g5_cmp')
    await g.takeWarp('gym5_k1')
    await idle()
    await g.shot('k1_cold', 'KATA 1 cold: four plates, G ?')
    // a wrong practice row first: everyone's first guess (the bars themselves, the star too)
    await setPlate(2, 4, 0.1, ['up'])
    await setPlate(6, 4, 0.6, ['up'])
    await g.talkTo('g5_cmp1')
    let s = await g.snap()
    check(!s.flags.gym5_k1_pdone && /No match/.test(texts()) && /Match!/.test(texts()), 'practice: Z1 matched, the starred Z3 set to its bar did not (the nudge says -0.40)')
    await g.shot('k1_nudge', 'KATA 1: the sensei’s nudge')
    for (const [i, v] of K1_PRACTICE_G.entries()) await setPlate([2, 4, 6, 8][i], 4, v, ['up'])
    await g.talkTo('g5_cmp1')
    s = await g.snap()
    check(!!s.flags.gym5_k1_pdone, 'practice row: all four match (+0.1 +0.2 -0.4 +0.1)')
    // the exam: once deliberately wrong (the bars, no "minus one"), then right on the fresh row
    let row = K1_EXAMS[Number(s.flags.gym5_k1_row || 0) % K1_EXAMS.length]
    for (let i = 0; i < 4; i++) await setPlate([11, 13, 15, 17][i], 4, row[0][i], ['up'])
    await read(19, 6)
    s = await g.snap()
    check(!s.flags.gym5_k1 && Number(s.flags.gym5_k1_fails) === 1 && Number(s.flags.gym5_k1_row) === 1, 'exam: a wrong row (star not minus one) is refused and a fresh row dealt')
    row = K1_EXAMS[Number(s.flags.gym5_k1_row) % K1_EXAMS.length]
    for (let i = 0; i < 4; i++) await setPlate([11, 13, 15, 17][i], 4, r1(row[0][i] - (i === row[1] ? 1 : 0)), ['up'])
    await read(19, 6)
    s = await g.snap()
    check(!!s.flags.gym5_k1, 'KATA 1 exam passed: probs minus one-hot on a fresh row')
    await g.shot('k1_done', 'KATA 1 solved')
    await trainer('g5_ilse', 'trainer_gym5_a_defeated', 'Dojo Student Ilse')
    await topUp()
    await toRoom('gym5_k1')
    await g.takeWarp('gym5_k2')
  })

  await seg('gym5_k2', async () => {
    await idle()
    if ((await g.info()).map !== 'gym5_k2') await toRoom('gym5_k2')
    await g.shot('k2_cold', 'KATA 2 cold')
    // the classic mistake: split s's +3 three ways
    await setPlate(3, 5, 5, ['up'])
    for (const x of [2, 4, 6]) await setPlate(x, 9, 1, ['up'])
    await g.talkTo('g5_cmp2')
    let s = await g.snap()
    check(!s.flags.gym5_k2_pdone && /LOSS rises 3\. No match/.test(texts()), 'practice: splitting s’s gradient (+1 each) caught by the nudge (LOSS rises 3)')
    for (const x of [2, 4, 6]) await setPlate(x, 9, 3, ['up'])
    await g.talkTo('g5_cmp2')
    s = await g.snap()
    check(!!s.flags.gym5_k2_pdone, 'practice: w +5 (the copies add), a b c +3 (the sum hands out)')
    let ex = K2_EXAMS[Number(s.flags.gym5_k2_row || 0) % K2_EXAMS.length]
    await setPlate(15, 9, ex[0], ['up'])  // wrong: x listens to one wire only
    await setPlate(13, 9, ex[0], ['up'])
    await setPlate(17, 9, ex[1], ['up'])
    await read(19, 8)
    s = await g.snap()
    check(!s.flags.gym5_k2 && Number(s.flags.gym5_k2_fails) === 1, 'exam: x taking one wire only is refused (a fresh set of gradients)')
    ex = K2_EXAMS[Number(s.flags.gym5_k2_row) % K2_EXAMS.length]
    await setPlate(15, 9, ex[0] + ex[1] + ex[2], ['up'])
    await setPlate(13, 9, ex[0], ['up'])
    await setPlate(17, 9, ex[1], ['up'])
    await read(19, 8)
    check(!!(await flags()).gym5_k2, 'KATA 2 exam passed')
    await g.shot('k2_done', 'KATA 2 solved')
    await trainer('g5_ravi', 'trainer_gym5_b_defeated', 'Dojo Student Ravi')
    await topUp()
    await toRoom('gym5_k2')
    await g.takeWarp('gym5_k3')
  })

  await seg('gym5_k3', async () => {
    await idle()
    if ((await g.info()).map !== 'gym5_k3') await toRoom('gym5_k3')
    await trainer('g5_mei', 'trainer_gym5_c_defeated', 'Black Belt Mei')
    await topUp()
    await toRoom('gym5_k3')
    // FIX-S4A: dW by hand first, as a times table (one wrong cell on purpose), then the table
    await g.shot('k3_cold', 'KATA 3 cold: the dW times table, the scrolls, the table')
    const cell = (i, j, v) => setPlate(14 + j, 5 + i, v, [i === 0 ? 'down' : 'up'])
    await cell(0, 1, K3_G[0] * K3_X[1] + 1) // a slip: 3 × -1 is not -2
    check(/Row 1’s g is 3\. Column 2’s x is -1/.test(texts()) && !(await flags()).gym5_k3_hand, 'the grid catches a wrong cell and names its row’s g and column’s x')
    await g.shot('k3_cell_wrong', 'KATA 3: a wrong cell, its g and x lit')
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) await cell(i, j, K3_G[i] * K3_X[j])
    check(!!(await flags()).gym5_k3_hand && /Six for six/.test(texts()), 'dW filled by hand: each cell its row’s g times its column’s x')
    await g.shot('k3_hand', 'KATA 3: dW by hand')
    const RACK = { g: 2, gT: 3, x: 4, xT: 5, W: 6, WT: 7 }
    const take = (id) => read(RACK[id], 6)
    const place = (k) => read(k === 'L' ? 10 : 12, 6)
    const lift = (k) => read(k === 'L' ? 10 : 12, 6)
    // W x g: 3 and 2 don't meet
    await take('W'); await place('L'); await take('g'); await place('R')
    check(/They don’t meet/.test(texts()), 'the table refuses W × g (inner sizes 3 and 2)')
    await g.shot('k3_refused', 'KATA 3: the table refuses a pair')
    await lift('L'); await take('W'); await lift('R'); await take('g')
    // x × g': the right numbers, the wrong shape: the dW grid turns it away
    await take('x'); await place('L'); await take('gT'); await place('R')
    await read(11, 6) // pick up the 3x2 product
    await read(15, 6)
    check(/on their side/.test(texts()) && !(await flags()).gym5_k3_W, 'the dW grid refuses a 3×2 (the right numbers, on their side)')
    await read(11, 6) // put it back
    await lift('L'); await take('x'); await lift('R'); await take('gT')
    // g × x' -> dW (the table agrees with the hand) ; W' × g -> dx
    await take('g'); await place('L'); await take('xT'); await place('R')
    await read(11, 6)
    await read(15, 6)
    check(!!(await flags()).gym5_k3_W && /lie exactly on yours/.test(texts()), 'g × x’ (a 2×3) lies exactly on the hand-filled dW grid')
    await take('WT'); await place('L'); await take('g'); await place('R')
    await read(11, 6)
    await read(18, 6)
    const s = await g.snap()
    check(!!s.flags.gym5_k3_X && !!s.flags.gym5_k3a && /1 × 3 \+ -1 × \(-2\) = 5/.test(texts()), 'W’ × g (a 3×1) fills the dx column, with one entry’s working: kata 3 part 1')
    await g.shot('k3_done', 'KATA 3: dW and dx filled')
    await g.takeWarp('gym5_k3x')
    await idle()
    await g.shot('k3x_cold', 'KATA 3 exam cold: a fresh layer, scrolls, a table, two frames')
    // the exam: choose the pairs; once wrong (both turned on their side), then right
    const RX = { g: 1, gT: 2, x: 3, xT: 4, W: 5, WT: 6 }
    const takeX = (id) => read(RX[id], 6)
    const make = async (l, r, frame) => {
      await takeX(l); await read(8, 6); await takeX(r); await read(10, 6)
      await read(9, 6) // pick up the product
      await read(frame === 'dW' ? 12 : 14, 6)
    }
    await make('x', 'gT', 'dW')
    await make('gT', 'W', 'dx')
    await g.shot('k3x_lures', 'KATA 3 exam: two products laid on their side')
    await read(15, 8)
    let f = await flags()
    check(!f.gym5_k3 && Number(f.gym5_k3x_fails) === 1 && /on their side/.test(texts()), 'kata 3 exam: the turned products are explained (on their side) and a fresh layer dealt')
    await make('g', 'xT', 'dW')
    await make('WT', 'g', 'dx')
    await read(15, 8)
    check(!!(await flags()).gym5_k3 && /Every move matches its dW cell/.test(texts()), 'KATA 3 exam passed: the pairs g x’ and W’ g chosen by shape, checked by nudging')
    await g.takeWarp('gym5_k4')
  })

  await seg('gym5_k4', async () => {
    await idle()
    if ((await g.info()).map !== 'gym5_k4') await toRoom('gym5_k4')
    await g.shot('k4_hall', 'THE GAUNTLET: the loss end')
    const hall = async (wrong) => {
      const f = await flags()
      const n = NETS[Number(f.gym5_k4_net || 0) % NETS.length]
      const a = netAnswers(n)
      for (const k of [...PLATES].reverse()) {
        let v = a[k]
        if (wrong && k === 'dh') v = r1(v + 0.4) // forgot one of h's three wires
        await setPlate(K4_X[k], 4, v, ['up'])
      }
      await read(1, 6)
    }
    await hall(true)
    let f = await flags()
    check(!f.gym5_k4 && Number(f.gym5_k4_fails) === 1 && /the first one off is h/.test(texts()), 'the gauntlet, submitted with dh wrong: the sensei names the first plate off (h), a fresh network')
    await g.shot('k4_fail', 'THE GAUNTLET: the first plate off')
    await hall(false)
    f = await flags()
    check(!!f.gym5_k4 && /EXACT MATCH, thirteen times/.test(texts()), 'THE GAUNTLET: exact match ×13', `rank ${f.gym5_k4_rank}`)
    await g.shot('k4_exact', 'THE GAUNTLET: exact match')
    await g.takeWarp('gym5_top')
  })

  await seg('gym5_leader', async () => {
    await heal()
    const have = (await g.snap()).bag.big_patch || 0
    if (have < 4) { await toTown(); await g.takeWarp('to_mart_1f', { run: true }); await require('./menu.cjs').buy(g, 'tm_clerk', 'Big Patch', 4 - have); await g.takeWarp('toronto') }
    await toRoom('gym5_top')
    for (let k = 0; k < 4 && !(await flags()).badge_chain; k++) {
      await go(7, 4)
      await g.face('up')
      g.handlers = {
        battle: async (b) => { if (b.battle.phase === 'command' && !g.hintonShot && b.battle.view && b.battle.view.turn >= 2) { g.hintonShot = true; await g.shot('hinton_battle', 'Hinton: Probs Minus One') } return false },
        battleAction: oddsPlay, // mix moves the way his odds panel says (FIX-S4A: a one-move spammer loses)
        onText: shootOn(g, [[/put \d+% on/, 'hinton_braced'], [/1986/, 'hinton_1986']]),
        choice: async () => 0,
      }
      await g.interact()
      await idle()
      g.handlers = {}
      if (!(await flags()).badge_chain) {
        // FIX-S4A: Act 2 leaders are meant to beat a sensible player 10-30% of the time (BATTLE_API "Leader balance")
        g.note(k >= 1 ? 'P2' : 'INFO', `lost to Hinton on attempt ${k + 1}: heal and rematch`, { party: (await g.snap()).party.map((m) => [m.id, m.lv]) })
        await heal()
        await toRoom('gym5_top')
      }
    }
    let s = await g.snap()
    check(!!s.flags.badge_chain && !!s.flags.nb_build_by_hand, 'Chain Badge, BUILD page 5 "Backprop by hand"', JSON.stringify(s.party.map((m) => [m.id, m.lv])))
    check(/Rumelhart, Ronald Williams and I wrote that up in 1986/.test(texts()) && /meeting in Waterloo/.test(texts()), 'Hinton credits the 1986 paper and sends you to the Waterloo meeting')
    await g.readAt(10, 6)
    s = await g.snap()
    check(!!s.flags.nb_safety_seeing_inside && /WHAT THIS NEURON IS FOR/.test(texts()), 'the Proxy printout: every gradient right, its purpose blank; SAFETY page 8 "Seeing inside"')
    g.note('INFO', `leaves the dojo with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  })

  await seg('s4a_chain', async () => {
    await toTown()
    await g.talkTo('to_hinton_out', { walk: { run: true } })
    await go(8, 23, { run: true })
    await g.face('left')
    await g.press('A')
    await idle(Object.assign({}, g.handlers, { choice: pickBy(/^YES$/) }))
    await sleep(400)
    await idle()
    let s = await g.snap()
    check(s.info.x === 3 && s.info.y === 23, 'CHAIN RULE: zipped across the closed ravine bridge', `${s.info.x},${s.info.y}`)
    await g.shot('chain_rule', 'Across the ravine on CHAIN RULE')
    await step('left')
    await idle()
    s = await g.snap()
    check(!!s.flags.to_chain_done, 'the lesson ends on the far side (the west road, Highway 401)')
    // the seam (S4C): the road leaves the west edge at y 23..24 into highway_401
    if (require('fs').existsSync(require('path').join(__dirname, '../../../public/assets/game/maps/highway_401.tmj'))) {
      for (let k = 0; k < 4 && (await g.info()).map === 'toronto'; k++) await step('left')
      s = await g.snap()
      check(s.info.map === 'highway_401' && s.info.y === 23, 'seam: King St (y 23..24) into Highway 401 west', `${s.info.map} ${s.info.x},${s.info.y}`)
      await g.shot('seam_401', 'Onto Highway 401')
    } else g.note('INFO', 'highway_401 not built yet: the west edge is closed by a snowbank')
  })
  g.takeWarp = rawTakeWarp
}
