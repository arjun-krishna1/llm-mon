// Stage 7a (CONTENT-S7A): the post-game, through real key presses inside every room. A DEBUG start after the credits
// (`--from stage7a`: main_story_done, every story flag and Notebook page, the post-game party at the typical level grown
// from the story's end, Lv66 / 63); long trips between regions are DEBUG warps (noted P3: the chain reaches them by Attend
// and on foot); everything in a room is played: puzzles by their menus, battles by the sensible player.
//
//   s7a_home       the checklist on the PC at home (WHAT IS LEFT)
//   s7a_lab        the other two starters from the lab's pedestal
//   s7a_mark_i     the 1958 door; the Mark I's five rounds (one wrong "no line" claim, two lines by hand, LET IT LEARN,
//                  exclusive or: a dial turned, LET IT LEARN never settles, NO LINE CAN DO IT; the hidden layer's two
//                  panels); BUILD 14; the Mark I's battle (`linear`: moves outside its line)
//   s7a_needle     the roof door, the service stair (the washer), the glass floor; the Transformer (`query_key`, soft
//                  attention); no ambush on the way back ("Step closer?"); no rain on the stair after
//   s7a_alphago    Route 101's north grass until AlphaGo lands (`move_37`: a status move cuts the stone)
//   s7a_rematch    Rumelhart in the Gradient Gym's garden: the rematch (six LLMMON, descent)
//   s7a_institute  the campus lobby's lift; Tess's held-out bench twice (a leaky test, then a clean one); the debate hall
//                  (three rounds, a lean); Yilong's spare Grok
//   s7a_league     the record machine: the League again, five back to back
//   s7a_turing     the paused board; the "T" door; the four teleprinter rounds (BUILD 15); "Are you sure you're the human
//                  here?"; Turing's battle (`imitation`: a question before the chart)
//   s7a_agi        the round door (NOTEBOOK and LABS complete); the room; ask, sit, come along (SAFETY 25)
//   s7a_kirin      the Summit's west telescope: the storyteller
//   s7a_done       the PC again: every line done or noted
'use strict'

const fs = require('fs')
const path = require('path')

const LABS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta', 'microsoft', 'alibaba']
const EVOLVED = { glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' }
// the typical no-grind team at the end of the story (progression.test.ts's parties: the starter, GELU, GRU, two Transformer
// (base), Kimi), and in the box one LLMMON of each lab the team lacks (the two other starters and xAI come by play)
const BENCH = ['gelu', 'gru', 'transformer_base', 'transformer_base', 'kimi']
const BOX = ['gemini_pro', 'deepseek_pro', 'phi', 'mistral_large', 'command_a', 'llama_maverick', 'qwen_max']
const POSTGAME_PAGES = ['build_one_line', 'build_imitation', 'safety_agi']

function storyPages() {
  const src = fs.readFileSync(path.resolve(__dirname, '../../../src/game/content/notebookPages.ts'), 'utf8')
  return [...src.matchAll(/id: '((?:build|safety)_[a-z_]+)'/g)].map((m) => m[1]).filter((id) => !POSTGAME_PAGES.includes(id))
}
const STORY_FLAGS = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
  'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'badge_wave', 'badge_attention', 'badge_merge', 'gym7_badge', 'gym8_badge',
  'gym1_yard', 'gym1_backprop_done', 'eval_lamp', 'act1_complete', 'act2_complete', 'pause_meeting_done', 'pm_reception_done', 'sfo_press_done', 'act3_done', 's5c_climax_done', 's5a_probe_done',
  's6a_vr_done', 's6a_yilong_promise', 's6a_town', 's6a_vr_open', 's6b_entered', 's6b_rules_heard', 's6b_radford_beaten', 's6b_howard_beaten', 's6b_li_beaten', 's6b_russell_beaten',
  'campus_greeted', 'campus_signed', 'campus_tour_done', 's6b_champion_greeted', 's6b_champion_won', 's6b_hof_walked', 's6b_hof_done', 'champion_beaten', 's6c_entered', 's6c_paused', 's6c_epilogue_start', 's6c_epilogue_done', 'main_story_done',
  'lenet_met', 'alexnet_met', 'visited_summit', 'visited_seattle', 'visited_redmond', ...LABS.map((l) => `s6a_spoke_${l}`)]

module.exports = async function stage7a(ctx) {
  const { g, check, shootOn, sleep } = ctx
  // (iteration aid: S7A_ONLY=start,institute runs only those segments after the DEBUG start)
  const only = (process.env.S7A_ONLY || '').split(',').filter(Boolean)
  const seg = (name, fn) => (only.length && name !== 's7a_start' && !only.includes(name.replace(/^s7a_/, '')) ? Promise.resolve() : ctx.seg(name, fn))
  const flags = async () => (await g.snap()).flags
  const yes = (p, labels) => { const i = labels.findIndex((l) => /^YES/i.test(l)); return i < 0 ? 0 : i }
  const idx = (labels, re, dflt) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? (dflt ?? labels.length - 1) : i }
  async function idle(h = g.handlers, timeout = 900000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        await sleep(500)
      }
    }
  }
  async function read(x, y, choice = yes, extra = {}) {
    await g.readAt(x, y, { choice, ...extra }).catch((e) => g.note('P2', `read ${x},${y}: ${e.message.slice(0, 90)}`))
    await idle()
  }
  async function talk(id, choice = yes, extra = {}) {
    await g.talkTo(id, { choice, walk: { run: true }, ...extra }).catch((e) => g.note('P2', `talk ${id}: ${e.message.slice(0, 90)}`))
    await idle()
  }
  async function warp(map, a, b) {
    console.log(`   [warp] ${map} ${a}${b !== undefined ? ',' + b : ''}`)
    // (not awaited in the page: a map's onEnter lines run inside the warp, and the drive below answers them)
    await g.page.evaluate(([m, x, y]) => { void window.__llmmon.warp(m, x, y) }, [map, a, b])
    await g.page.waitForFunction((m) => window.__llmmon.info().map === m, map, { timeout: 15000 }).catch(() => {})
    await idle()
    g.note('P3', `DEBUG warp to ${map} ${a}${b !== undefined ? ',' + b : ''} (a trip the chain makes by Attend and on foot)`)
  }
  async function heal() { await g.page.evaluate(() => window.__llmmon.heal()) }
  async function walkToCell(x, y) { await g.walkTo((cx, cy) => cx === x && cy === y, { run: true }).catch((e) => g.note('P2', `walk ${x},${y}: ${e.message.slice(0, 80)}`)) }

  // ---------------------------------------------------------------- the post-game battle policy (gauntlet.ts's sensible player)
  const shot = {}
  const pgAction = async (s) => {
    const b = s.battle
    const a = (b.view && b.view.arena) || {}
    const me = b.me || {}
    const moves = me.moves || []
    const status = moves.findIndex((m) => m.category === 'status' && m.pp > 0)
    const once = async (k, label) => { if (!shot[k]) { shot[k] = true; await g.shot(k, label) } }
    if (a.disguise) await once('s7a_battle_turing', 'Turing: the imitation game (a disguise, the panel says ask)')
    if (a.line) await once('s7a_battle_mark_i', 'The Mark I: its one line (the braced cells)')
    if (a.query) await once('s7a_battle_transformer', 'The Transformer: its attention over your team (bars summing to 100%)')
    if (a.stone && a.stone.left > 0) await once('s7a_battle_stone', 'AlphaGo: the strange stone (a status move cuts it)')
    if (a.disguise && a.disguise.hidden) {
      if (a.disguise.card && (s.bag.question_card || 0) > 0) return { action: 'bag', item: 'Question Card' }
      if (status >= 0) return { action: 'fight', move: status }
    }
    if (a.stone && a.stone.left > 0 && status >= 0) return { action: 'fight', move: status }
    // the Transformer: most of its attention on yours: bring in a healthy one whose bar is short
    if (a.query && a.query.mult >= 1.4 && !(b.disabled || []).includes('switch')) {
      const wOf = (i) => ((a.query.weights || []).find((w) => w.partyIndex === i) || { w: 1 }).w
      const pick = s.party.map((m, i) => ({ m, i })).find(({ m, i }) => i !== me.partyIndex && m.hp > m.max * 0.5 && wOf(i) < 0.2)
      if (pick) return { action: 'party', index: pick.i }
    }
    if (a.line) {
      const cell = (m) => (m.category === 'status' || !(m.power > 0) ? null : `${m.category === 'physical' ? 'P' : 'S'}${m.power >= 80 ? 'S' : 'L'}`)
      const adv = b.advice
      const scores = (adv && adv.scores) || moves.map((m) => m.power || 0)
      let best = -1; let bi = 0
      moves.forEach((m, i) => { if (m.pp <= 0) return; const c = cell(m); const sc = (scores[i] || 0) * (c && a.line.braced.includes(c) ? 0.5 : 1); if (sc > best) { best = sc; bi = i } })
      const d = g.defaultAction(s)
      if (d.action === 'fight') return { action: 'fight', move: bi }
      return d
    }
    return g.defaultAction(s)
  }
  const H = (extra = {}) => ({ battleAction: pgAction, ...extra })

  // the League's counter-play for the rematch round (as segments/stage6b.cjs; gauntlet.ts's sensible player)
  g.o.smart = true
  g.o.careful = true
  const baseAction = g.defaultAction.bind(g)
  g.defaultAction = function (s) {
    const b = s.battle
    const base = baseAction(s)
    const a = b && b.view && b.view.arena
    if (!a || !b.advice || b.advice.err) return base
    const c = this.curBattle || {}
    if (a.temperature !== undefined && a.temperature > 0.4 && a.preview !== undefined) return { action: 'temp', dir: 'L' }
    if (base.action !== 'fight') return base
    const me = b.me || {}
    if (a.note && a.note.on && a.note.check < 0.55 && !(b.disabled || []).includes('switch')) {
      const alt = s.party.map((m, i) => ({ m, i })).filter(({ m, i }) => i !== me.partyIndex && m.hp > 0 && m.hp >= (m.max || 1) * 0.4)
      if (alt.length) return { action: 'party', index: alt.reduce((x, y) => (y.m.lv > x.m.lv ? y : x)).i }
    }
    const moves = me.moves || []
    // Radford: nothing this LLMMON has fits the step (every attack overshoots): bring in one whose moves do (once each)
    if (a.lr && a.lr.cap < 500 && !(b.disabled || []).includes('switch')) {
      const stab = (m) => ((me.types || []).includes(m.type) && m.type !== 'classic' ? 1.5 : 1)
      const fits = moves.some((m) => m.pp > 0 && m.power > 0 && m.power * stab(m) <= a.lr.cap)
      c.lrSent = c.lrSent || []
      if (!fits) {
        const alt = s.party.map((m, i) => ({ m, i })).filter(({ m, i }) => i !== me.partyIndex && m.hp > (m.max || 1) * 0.5 && !c.lrSent.includes(i) && (m.pow || []).some((p) => p > 0 && p <= a.lr.cap * 0.9))
        if (alt.length) { const pick = alt.reduce((x, y) => ((y.m.pow || []).filter((p) => p > 0 && p <= a.lr.cap).length > (x.m.pow || []).filter((p) => p > 0 && p <= a.lr.cap).length ? y : x)); c.lrSent.push(pick.i); return { action: 'party', index: pick.i } }
      }
    }
    const w = (m) => {
      let k = 1
      if (a.lr && m.power * ((me.types || []).includes(m.type) && m.type !== 'classic' ? 1.5 : 1) > a.lr.cap) k *= 0.3
      if (a.tuned && m.power > 0) k *= a.tuned.moves.includes(m.id) ? a.tuned.tuned : a.tuned.fresh
      if (a.preview && a.preview.band === 'cold' && c.lastMoveId === m.id) k *= 0.5
      if (a.exam && a.exam.repeat && a.exam.repeat.run >= a.exam.memo - 1 && a.exam.repeat.moveId === m.id) k *= 0.5
      return k
    }
    let pick = base.move ?? b.advice.best
    let bestV = -Infinity
    moves.forEach((m, i) => { const sc = b.advice.scores[i] ?? -1; if (sc < 0 || m.pp <= 0) return; const v = sc * w(m); if (v > bestV) { bestV = v; pick = i } })
    c.lastMoveId = moves[pick] && moves[pick].id
    return { action: 'fight', move: pick }
  }

  // ================================================================== DEBUG start
  await seg('s7a_start', async () => {
    await g.goto('new=1&map=home_2f&spawn=stairs')
    await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
    await g.waitIdle({}, 60000).catch(() => {})
    const starter = g.o.starter || 'glm'
    const pages = storyPages()
    await g.page.evaluate(([flags, pages, starter, evo, bench, box]) => {
      const L = window.__llmmon
      L.state.party.length = 0
      L.giveMon(evo, 67).bond = 240
      for (const id of bench) L.giveMon(id, 66).bond = 200
      for (const id of box) L.giveMon(id, 50)
      for (const k of flags) L.setFlag(k, true)
      for (const p of pages) L.setFlag(`nb_${p}`, true)
      L.setFlag('starter', starter)
      for (const [id, n] of [['notebook', 1], ['town_map', 1], ['probe', 1], ['eval_suite', 1], ['distill_link', 1], ['tool_schedule', 1], ['tool_adapter', 1], ['tool_heldout', 1], ['tool_uncertainty', 1], ['max_patch', 12], ['big_patch', 12], ['great_orb', 10], ['rate_reset', 4]]) L.giveItem(id, n)
      L.state.money = 60000
      L.state.healPoint = { map: 'home_1f', spawn: 'entrance' }
    }, [STORY_FLAGS, pages, starter, EVOLVED[starter], BENCH, BOX])
    g.note('P3', `stage7a started by DEBUG setup (home 2F after the credits), ${EVOLVED[starter]} Lv67, bench Lv66, ${BOX.length} in the box; ${pages.length} story pages`)
    await sleep(300)
    await idle()
    const f = await flags()
    check(!!f.main_story_done, 'post-game: main_story_done set')
  })

  // ================================================================== the checklist
  await seg('s7a_home', async () => {
    g.handlers = { onText: shootOn(g, [[/titled WHAT/, 's7a_pc_open'], [/cursor blinks|GO OUTSIDE/, 's7a_checklist']]) }
    await read(3, 2)
    check((g.texts || []).some((x) => /WHAT’S LEFT/.test(x.t)), 'the PC shows the checklist')
  })

  // ================================================================== the lab: the other two starters
  await seg('s7a_lab', async () => {
    await warp('lab', 'prof_talk')
    await read(10, 5)
    const f = await flags()
    check(!!f.pg_starters_given, 'the lab pedestal: the other two starters given')
  })

  // ================================================================== the Mark I
  await seg('s7a_mark_i', async () => {
    await heal()
    await warp('vr_side_b', 'mark_i_door')
    const st = { xorTurned: 0, learned4: false, panel: 'a' }
    const target = { 0: [1, 0, 0], 1: [-1, 1, 0], 4: [1, -1, -1] }
    const targetB = [-1, 1, -1]
    const dialPick = (labels, s) => {
      const f = s.flags || {}
      const r = Number(f.mk_round || 0)
      const key = st.panel === 'b' ? f.mk_unit_b : f.mk_unit_a
      const [w1, w2, b] = String(key || '0,0,0').split(',').map(Number)
      const ix = (re) => idx(labels, re)
      if (r === 0 && !f.mk_wrong_claim) return ix(/NO LINE/)
      if (r === 2) return ix(/LET IT LEARN/)
      if (r === 3) {
        if (st.xorTurned < 2) { st.xorTurned++; return ix(/^W1 \+/) }
        if (!st.learned4) { st.learned4 = true; return ix(/LET IT LEARN/) }
        return ix(/NO LINE/)
      }
      const t = r === 4 && st.panel === 'b' ? targetB : target[r]
      if (!t) return ix(/STEP AWAY/)
      if (w1 < t[0]) return ix(/^W1 \+/)
      if (w1 > t[0]) return ix(/^W1 -/)
      if (w2 < t[1]) return ix(/^W2 \+/)
      if (w2 > t[1]) return ix(/^W2 -/)
      if (b < t[2]) return ix(/^BIAS \+/)
      if (b > t[2]) return ix(/^BIAS -/)
      return ix(/STEP AWAY/)
    }
    const choice = (p, labels, s) => (/Turn a dial|Four lamps/.test(p) ? dialPick(labels, s) : yes(p, labels))
    g.handlers = { ...H(), choice, onText: shootOn(g, [[/MIDDLE LAYER, says/, 's7a_mk_hidden'], [/never settles/, 's7a_mk_xor_learn'], [/Minsky and Papert proved/, 's7a_mk_xor_claim'], [/A great brass beetle/, 's7a_mk_wake']]) }
    await read(9, 1)
    check((await g.info()).map === 'pg_mark_i', 'the 1958 door opens after the credits')
    await idle()
    await g.shot('s7a_mk_room', 'The Mark I room: the board, the dials')
    for (let k = 0; k < 6 && !(await flags()).mk_solved; k++) {
      const r = Number((await flags()).mk_round || 0)
      if (r === 4 && (await flags()).mk_unit_a === '1,-1,-1') { st.panel = 'b'; await read(16, 2, choice) } else { st.panel = 'a'; await read(13, 2, choice) }
      if (r === 1 && !shot.board) { shot.board = true; await g.shot('s7a_mk_board', 'Round 2 solved: one line') }
    }
    await idle()
    const f = await flags()
    check(!!f.mk_wrong_claim, 'Mark I: a wrong "no line" claim on round 1 is answered (a line exists)')
    check(!!f.mk_learned, 'Mark I: LET IT LEARN ran (Rosenblatt\'s rule)')
    check(!!f.mk_solved, 'Mark I: all five rounds (exclusive or needs a hidden layer)')
    check(!!f.nb_build_one_line, 'BUILD page 14 "One line"')
    check(!!f.mk1_met, 'the Mark I woke and was met')
    await g.takeWarp('vr_side_b').catch((e) => g.note('P2', `leave the Mark I: ${e.message.slice(0, 60)}`))
  })

  // ================================================================== the Needle: the Transformer
  await seg('s7a_needle', async () => {
    await heal()
    await warp('sea_needle', 'roof_door')
    g.handlers = { ...H(), choice: yes, onText: shootOn(g, [[/A white sky-dragon/, 's7a_transformer'], [/I do the glass/, 's7a_washer']]) }
    await read(7, 1)
    check((await g.info()).map === 'pg_needle_stair', 'the roof door opens once the Three Ancestors are met')
    await talk('nd_washer')
    await g.takeWarp('pg_needle_top').catch((e) => g.note('P1', `stair: ${e.message.slice(0, 60)}`))
    await g.shot('s7a_needle_top', 'The glass floor at the top of the Needle')
    // step onto the middle of the glass once (stepping back onto it later meets it again)
    await walkToCell(9, 7)
    await g.press('up', 300)
    await sleep(300)
    await idle()
    let f = await flags()
    check(!!f.transformer_met, 'the Transformer came down and was met')
    // (a lost first meeting whites out at home: a player comes back up; DEBUG warp)
    if ((await g.info()).map !== 'pg_needle_top') { await heal(); await warp('pg_needle_top', 'stairs') }
    // BUG-10: crossing the glass again does not re-ambush; the middle of the glass asks first ("Step closer?" -> no)
    const before = Number(f.transformer_beaten || 0)
    const asked = []
    // (every yes/no here is the "Step closer?" one: answer no)
    const no = (p, labels) => { asked.push(p); return idx(labels, /^NO/i, labels.length - 1) }
    g.handlers = { ...H(), choice: no }
    if (!f.transformer_caught) {
      await walkToCell(4, 6)
      await walkToCell(12, 6)
      await walkToCell(9, 5)
      await read(9, 4, no)
      f = await flags()
      check(asked.length > 0 && (g.texts || []).some((x) => /Something in it is paying attention/.test(x.t)), 'the Transformer: a later meeting asks first ("Step closer?")')
      check(Number(f.transformer_beaten || 0) === before && !(await g.info()).scenes.includes('Battle'), 'the Transformer: no ambush when crossing the glass again')
    }
    // BUG-1: the rain belongs to the top of the Needle only: down the stair, no weather
    await g.takeWarp('pg_needle_stair').catch((e) => g.note('P2', `down the stair: ${e.message.slice(0, 60)}`))
    await idle()
    const inf = await g.info()
    check(inf.map === 'pg_needle_stair' && !inf.weather, `the rain stays at the top (on the stair: weather '${inf.weather}')`)
  })

  // ================================================================== AlphaGo, roaming
  await seg('s7a_alphago', async () => {
    await heal()
    // the rumour comes from a Go club member in Mountain View; the board shows the 2016 match (move 37, move 78)
    await warp('mv_goclub', 'entrance')
    g.handlers = { choice: yes, onText: shootOn(g, [[/Lee Sedol won game 4/, 's7a_goclub']]) }
    await talk('gc_player')
    await read(4, 4)
    check((g.texts || []).some((x) => /Lee Sedol/.test(x.t)) && (g.texts || []).some((x) => /4-1/.test(x.t)), 'the Go club: Lee Sedol, game 4 and the 4-1 result where the player can see them')
    check(!!(await flags()).pg_ag_seen_at, 'the Go club: the rumour marks the town map')
    // the roaming spot is play time and meetings: put it on Route 101 for this run (meetings 6, the clock at zero)
    await g.page.evaluate(() => { const L = window.__llmmon; L.state.playTimeMs = 0; L.setFlag('pg_ag_meetings', 6) })
    await warp('overworld', 29, 43)
    g.handlers = { ...H(), choice: yes, planBattle: (s) => (s.battle.foe && s.battle.foe.id === 'alphago' ? 'win' : 'run') }
    for (let k = 0; k < 400 && !(await flags()).alphago_met; k++) {
      const i = await g.info()
      if (i.map !== 'overworld') break
      await walkToCell(i.x === 29 ? 30 : 29, 43)
    }
    await idle()
    const f = await flags()
    check(!!f.alphago_met, 'AlphaGo lands in the grass of the route it roams')
    check(Number(f.pg_ag_meetings || 0) >= 7, 'AlphaGo moves on after the meeting')
  })

  // ================================================================== a gym leader again: Rumelhart
  await seg('s7a_rematch', async () => {
    await heal()
    g.handlers = { ...H(), choice: yes }
    // leader-class: 70-90% first try by design; a lost rematch whites out at home and the player comes back
    for (let k = 0; k < 3 && !(await flags()).pg_rematch_gym1; k++) {
      await heal()
      await warp('gym1_yard', 'lesson')
      await talk('rumelhart_yard')
    }
    const f = await flags()
    check(!!f.pg_rematch_gym1, 'Rumelhart\'s rematch won (six LLMMON, descent)')
  })

  // ================================================================== the institute: the bench, the debate hall, Yilong
  await seg('s7a_institute', async () => {
    await heal()
    await warp('campus_lobby', 'lift')
    g.handlers = { choice: yes }
    await read(1, 1)
    check((await g.info()).map === 'ep_institute', 'the lobby lift goes up to the institute')
    // run 1 (PLURALS): a leaky test (one card it trained on, two new); run 2 (SUMS): a clean one
    const plan = [['BOX', 'FOX', 'WISH'], ['6+2', '7+1', '5+4']]
    let run = 0
    let pick = 0
    const bench = (p, labels) => {
      if (/Design a test/.test(p)) return idx(labels, /Yes/)
      if (/^Card \d/.test(p)) { const want = plan[run][pick]; const i = labels.findIndex((l) => l === want); pick++; return i < 0 ? 0 : i }
      return yes(p, labels)
    }
    g.handlers = { choice: bench, onText: shootOn(g, [[/It caught them/, 's7a_bench_leaky'], [/^Clean\./, 's7a_bench_clean']]) }
    await talk('ep_tess', bench)
    run = 1; pick = 0
    await talk('ep_tess', bench)
    let f = await flags()
    check(!!f.in_clean_sum, 'the held-out bench: a clean test (new cards only) separates the two models')
    check((g.texts || []).some((x) => /It caught them/.test(x.t)), 'the held-out bench: a leaky test is called out')
    await talk('ep_norm')
    // the sandbox: Proxy with the Probe, then the Lens (different answers; neither settles it)
    const tool = (want) => (p, labels) => (/Proxy, paused/.test(p) ? idx(labels, want, 0) : yes(p, labels))
    g.handlers = { choice: tool(/Probe/) }
    await talk('ep_proxy', tool(/Probe/))
    g.handlers = { choice: tool(/Lens/) }
    await talk('ep_proxy', tool(/Lens/))
    check((g.texts || []).some((x) => /Neither settles it/.test(x.t)), 'Proxy in the sandbox: the Probe and the Lens read differently; neither settles it')
    // BUG-8: the bench can be left mid-test
    const quit = (p, labels) => (/Design a test/.test(p) ? idx(labels, /Yes/) : /^Card \d/.test(p) ? idx(labels, /Stop for now/) : yes(p, labels))
    const runsBefore = Number((await flags()).in_bench_runs || 0)
    g.handlers = { choice: quit }
    await talk('ep_tess', quit)
    check(Number((await flags()).in_bench_runs || 0) === runsBefore, 'the held-out bench: "Stop for now" leaves the test (the week stays)')
    g.handlers = { choice: yes }
    await read(11, 1)
    check((await g.info()).map === 'pg_debate', 'the debate hall door')
    const lean = (p, labels) => (/Where do you lean/.test(p) ? idx(labels, /Still unsure/) : yes(p, labels))
    g.handlers = { choice: lean, onText: shootOn(g, [[/may only get one try/, 's7a_debate']]) }
    for (let k = 0; k < 4 && !(await flags()).db_lean; k++) await talk('db_moderator', lean)
    await read(9, 1)
    await talk('db_yilong')
    f = await flags()
    check(Number(f.db_round || 0) === 3 && !!f.db_lean, 'the debate: three rounds heard, a lean (unsure), nobody declared right')
    check(!!f.db_yilong_gift, 'Yilong\'s spare Grok (xAI)')
  })

  // ================================================================== the League again
  await seg('s7a_league', async () => {
    await heal()
    await warp('hall_of_fame', 'record')
    const rec = (p, labels) => (/record machine hums/.test(p) ? idx(labels, /Call the League/) : yes(p, labels))
    g.handlers = { ...H(), choice: rec }
    // a lost round whites out at home: a player rests and comes back up (DEBUG warp back; leader-class 70-90% first try)
    for (let k = 0; k < 8 && !(await flags()).pg_league_won; k++) {
      if ((await g.info()).map !== 'hall_of_fame') {
        // a player who keeps losing trains a little before trying again (DEBUG: +1 level a loss after the second; P3)
        if (k >= 2) {
          await g.page.evaluate(() => { for (const m of window.__llmmon.state.party) m.level += 1 })
          g.note('P3', `League again: lost ${k} times; DEBUG +1 level to the party (training between tries)`)
        }
        await heal()
        await warp('hall_of_fame', 'record')
      }
      // the prize money buys Max Patches at the League's shop before each try (DEBUG top-up to six; P3)
      await g.page.evaluate(() => { const L = window.__llmmon; const n = L.state.bag.max_patch || 0; if (n < 6) L.giveItem('max_patch', 6 - n) })
      if ((await g.info()).y === 7) await walkToCell(7, 6)
      await walkToCell(7, 7)
      await idle()
    }
    const f = await flags()
    check(!!f.pg_league_won, 'the League again: five through the record machine (a lost round resumes at that member)')
    check(!Number(f.pg_league_at || 0), 'the League again: the card is reset after the round is won')
  })

  // ================================================================== Turing
  await seg('s7a_turing', async () => {
    await heal()
    const board = (p, labels) => (/record machine hums/.test(p) ? idx(labels, /paused board/) : yes(p, labels))
    g.handlers = { choice: board }
    if ((await g.info()).map !== 'hall_of_fame') await warp('hall_of_fame', 'record')
    if ((await g.info()).y === 7) await walkToCell(7, 6)
    await walkToCell(7, 7)
    await idle()
    check((await g.info()).map === 'lb_throne', 'the record machine opens the paused board')
    g.handlers = { choice: yes }
    await read(2, 2)
    check((await g.info()).map === 'pg_turing', 'the "T" door')
    // the five rounds: "can't tell" where nothing settles it; the sound reason where something does; one lucky guess
    const answers = ['A is the person', 'I can’t tell', 'A is the person', 'B is the person', 'I can’t tell']
    const reasons = [null, null, /changed its answer/, /remembered the conversation/, null]
    let round = 0
    const game = (p, labels) => {
      if (/Which one is the person/.test(p)) return idx(labels, new RegExp(answers[round++ % answers.length].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 0)
      if (/^Why\?/.test(p)) return idx(labels, reasons[(round - 1) % reasons.length] || /./, 0)
      if (/Are you sure/.test(p)) return idx(labels, /I think so/)
      return yes(p, labels)
    }
    g.handlers = { ...H(), choice: game, onText: shootOn(g, [[/^A: Count me out/, 's7a_teleprinter'], [/Are you sure you’re the human here/, 's7a_turing_question']]) }
    await read(5, 5, game)
    let f = await flags()
    check(!!f.tu_game_done && !!f.nb_build_imitation, 'the imitation game: five rounds judged; BUILD page 15')
    check(Number(f.tu_game_score || 0) === 4, `the imitation game: "can't tell" honoured, reasons judged, a lucky guess not counted (score ${f.tu_game_score})`)
    check((g.texts || []).some((x) => /AFTER THE SAMPLE IN HIS 1950/.test(x.t)), 'the teleprinters credit the 1950 paper\'s sample')
    let asks = 0
    const count = (p, labels) => { if (/Are you sure\?/.test(p)) asks++; return game(p, labels) }
    for (let k = 0; k < 3 && !(await flags()).turing_beaten; k++) {
      await talk('tu_turing', count)
      if ((await g.info()).map !== 'pg_turing') { await heal(); await warp('pg_turing', 'entrance'); await walkToCell(7, 7) }
    }
    f = await flags()
    check(!!f.turing_beaten, 'Turing beaten (the hardest optional fight)')
    check(asks <= 1, `Turing asks his question once (${asks})`)
    await g.takeWarp('lb_throne').catch((e) => g.note('P2', `leave the study: ${e.message.slice(0, 60)}`))
  })

  // ================================================================== AGI
  await seg('s7a_agi', async () => {
    if ((await g.info()).map !== 'lb_throne') await warp('lb_throne', 'south')
    const f0 = await flags()
    check(!!f0.nb_build_one_line && !!f0.nb_build_imitation, 'the round door: the Notebook complete (the post-game pages included)')
    g.handlers = { choice: yes, onText: shootOn(g, [[/NOTEBOOK PAGES/, 's7a_agi_door'], [/A soft shape of light/, 's7a_agi']]) }
    await read(17, 2)
    check((await g.info()).map === 'pg_agi', 'the round door opens (every lab on the team, every page)')
    await talk('agi_scholar')
    await talk('agi_engineer')
    const steps = ['Ask what it is', 'Ask it to come along', 'Sit with it a while', 'Ask it to come along']
    let k = 0
    const it = (p, labels) => (/ring turns/.test(p) ? idx(labels, new RegExp(steps[Math.min(k++, steps.length - 1)])) : yes(p, labels))
    g.handlers = { choice: it }
    await walkToCell(8, 5)
    await idle()
    const f = await flags()
    check(!!f.agi_joined, 'AGI: asked, sat with, and asked along (no battle)')
    check(!!f.nb_safety_agi, 'SAFETY page 25 "Nobody agrees"')
  })

  // ================================================================== the storyteller
  await seg('s7a_kirin', async () => {
    await warp('summit', 4, 31)
    g.handlers = { choice: yes, onText: shootOn(g, [[/On a rock at the edge/, 's7a_kirin']]) }
    await read(4, 30)
    check(!!(await flags()).pg_kirin_seen, 'the fox-kirin, once, through the west telescope')
    await read(4, 30)
    check((g.texts || []).slice(-3).some((x) => /token|pigeon|Hayes Valley/i.test(x.t)), 'the telescope is an ordinary telescope after that')
  })

  // ================================================================== the checklist again
  await seg('s7a_done', async () => {
    await warp('home_2f', 'stairs')
    g.handlers = { onText: shootOn(g, [[/cursor blinks|GO OUTSIDE/, 's7a_checklist_after']]) }
    await read(3, 2)
    const f = await flags()
    const n = ['mk1_met', 'transformer_met', 'alphago_met', 'pg_rematch_gym1', 'pg_league_won', 'turing_beaten', 'in_clean_sum', 'db_lean', 'agi_joined', 'pg_kirin_seen'].filter((k) => f[k]).length
    check(n === 10, `the post-game: ${n} of 10 played in this run`)
  })
}
