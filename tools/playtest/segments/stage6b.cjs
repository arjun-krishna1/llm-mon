// Stage 6b (CONTENT-S6B): the League, through real key presses.
//
//   s6b_lobby     DEBUG start in the League lobby (S6A's flags set, the party at the typical no-grind arrival,
//                 progression.test.ts "the League"); the attendant's shop (Max Patches), the doorkeeper, the board;
//                 the inner doors send you to Radford
//   s6b_radford   SCALE: the dial: one plan that diverges (HIGH first), one that runs out (LOW all the way), then
//                 LOW HIGH MID LOW (under the target); the battle (lr_schedule: the biggest step that fits); the
//                 Schedule Dial, BUILD page 9; the door north
//   s6b_howard    FINE-TUNING: the base model continues a question; three fruit cards (overfit), then three different
//                 answers (an assistant); the battle (fine_tune: an untuned move); the Adapter Kit, page 10
//   s6b_li        EVALUATION: the wrong plate fixed; two pictures held out; the peek refused; both models 100%; SCOUT's
//                 log; the fresh card; VIEWER certified; the battle (the dial turned cold, no repeats); the Held-out
//                 Set, page 11
//   s6b_russell   ALIGNMENT: "clear the floor" (misread), then "ask if unsure"; the lectern's injected note; "orders
//                 come from me"; the battle (injection: an LLMMON with a note switches out); the Uncertainty Lens, 12
//   s6b_leave     walks out to the lobby and back in: the doors resume at the Champion (progress kept)
//   s6b_champion  the blackboard (six questions); Prof. Karpathy's final exam (each question's rule, no answer three
//                 turns running); the thesis line; BUILD page 13
//   s6b_hall      the Hall of Fame: he walks you in and leaves; the record machine records the team; champion_beaten;
//                 the hand-off to S6C (s6c.leaderboard_open) if it is there
'use strict'

const REAL = /^(Radford|Howard|Li|Russell|Prof\. Karpathy)$/

module.exports = async function stage6b(ctx) {
  // INTEG-S6: Victory Road's walker options (stage6a.cjs) end at the League doors
  ctx.g.o.backprop = false
  ctx.g.o.travelHop = null
  const { g, seg, check, musicIs, FAST, sleep } = ctx
  const flags = async () => (await g.snap()).flags
  const texts = () => (g.texts || []).map((x) => x.t).join(' ‖ ')
  async function idle(h = g.handlers, timeout = 600000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        await sleep(500)
      }
    }
  }
  const STARTER = g.o.starter || 'glm'
  const FINAL = { glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' }[STARTER] || STARTER

  // ---------------------------------------------------------------- the League's counter-play (the progression sim's)
  // gauntlet.ts: Radford, the biggest step that fits this turn of his run; Howard, a strong move he never tuned on; Li,
  // the dial turned cold and no move twice running; Russell, an LLMMON with a note in its context switches out; the
  // Champion, each question's rule and never the same answer a third turn running.
  g.o.smart = true
  // the League's fights are replayed starter-led in progression.test.ts (a big fight is no place to switch-train)
  g.o.evenLead = false
  // ... but read the battle like the sim's sensible player does (gauntlet.ts: Max Patch under 30%, not twice running;
  // switch out of a bad matchup): lib/game.cjs's `careful` branch, starter-led
  g.o.careful = true
  const baseAction = g.defaultAction.bind(g)
  g.leagueReads = { lr: 0, tuned: 0, cold: 0, note: 0, memo: 0, dial: 0 }
  g.defaultAction = function (s) {
    const b = s.battle
    const base = baseAction(s)
    const a = b && b.view && b.view.arena
    if (!a || !b.advice || b.advice.err) return base
    const c = this.curBattle || {}
    if (a.temperature !== undefined && a.temperature > 0.4 && a.preview !== undefined) { g.leagueReads.dial++; return { action: 'temp', dir: 'L' } }
    if (base.action !== 'fight') return base
    const me = b.me || {}
    if (a.note && a.note.on && a.note.check < 0.55 && !(b.disabled || []).includes('switch')) {
      const alt = s.party.map((m, i) => ({ m, i })).filter(({ m, i }) => i !== me.partyIndex && m.hp > 0 && m.hp >= (m.max || 1) * 0.4)
      if (alt.length) { g.leagueReads.note++; const best = alt.reduce((x, y) => (y.m.lv > x.m.lv ? y : x)); return { action: 'party', index: best.i } }
    }
    const moves = me.moves || []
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
    moves.forEach((m, i) => {
      const sc = b.advice.scores[i] ?? -1
      if (sc < 0 || m.pp <= 0) return
      const v = sc * w(m)
      if (v > bestV) { bestV = v; pick = i }
    })
    if (pick !== base.move) {
      if (a.lr) g.leagueReads.lr++
      if (a.tuned) g.leagueReads.tuned++
      if (a.preview) g.leagueReads.cold++
      if (a.exam) g.leagueReads.memo++
    }
    c.lastMoveId = moves[pick] && moves[pick].id
    return { action: 'fight', move: pick }
  }

  // the pathfinder does not read the member's gate (a door object barred until the member is beaten, x 8-10 / 9-11 at
  // row 3): keep walks off it while it is shut, as a player walks round the bars
  const BEATEN = { league_scale: 's6b_radford_beaten', league_finetune: 's6b_howard_beaten', league_eval: 's6b_li_beaten', league_align: 's6b_russell_beaten', league_champion: 's6b_champion_won' }
  if (!g.walkToRaw6b) {
    g.walkToRaw6b = g.walkTo.bind(g)
    g.walkTo = async (goal, opts = {}) => {
      const s = await g.snap()
      const id = s.info.map
      if (!BEATEN[id] || s.flags[BEATEN[id]]) return g.walkToRaw6b(goal, opts)
      const x0 = id === 'league_champion' ? 9 : 8
      const avoid = new Set([...(opts.avoid || []), `${x0},3`, `${x0 + 1},3`, `${x0 + 2},3`])
      return g.walkToRaw6b(goal, { ...opts, avoid })
    }
  }
  /** A choice handler from a list of [prompt regex, label regex | index] rules (default: the first option). */
  const chooser = (rules) => async (prompt, labels) => {
    for (const [re, want] of rules) {
      if (!re.test(prompt || '')) continue
      if (typeof want === 'number') return want
      if (typeof want === 'function') return want(labels, prompt)
      const i = labels.findIndex((l) => want.test(l))
      if (i >= 0) return i
    }
    const y = labels.findIndex((l) => /^YES$/i.test(l))
    return y >= 0 ? y : 0
  }
  /**
   * The typical player of progression.test.ts (healpoint near inside the League): before a member's battle, unless the
   * team is fresh, walk out through the lobby to the attendant who
   * rests teams outside the doors (S6A's vr_summit), restock Max Patches at the lobby shop when under three, walk back in.
   */
  async function restIfHurt(map) {
    // INTEG-S6: starter-led, as the gate replays each fight (in the chain the party arrives in Victory Road's even-lead order)
    if (g.leadSpecies) await g.leadSpecies(FINAL).catch((e) => g.note('P3', `lead the starter: ${e.message.slice(0, 60)}`))
    let s = await g.snap()
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    // (the gate replays each member's fight at a rested team, progression.ts's probe with healpoint near: a careful player
    // walks out to rest before a member unless the team is fresh)
    const ppFrac = s.party.reduce((a, m) => a + (m.pp || []).reduce((x, y) => x + y, 0), 0) / Math.max(1, s.party.reduce((a, m) => a + (m.moves || []).length * 10, 0))
    const hurt = s.party.some((m) => m.hp <= 0) || hp < 0.9 || (top.max && top.hp < top.max * 0.9) || ppFrac < 0.6 || (g.ppLow ? g.ppLow(s) : false)
    // (the typical player spends each member's prize on Max Patches at the lobby: progression.test.ts's League block)
    const stock = map === 'league_champion' ? 8 : 5
    const low = (s.bag.max_patch || 0) < stock - 2
    if (!hurt && !low) return
    g.note('P3', `${map}: out through the lobby (${hurt ? 'to rest' : ''}${hurt && low ? ', ' : ''}${low ? 'to restock' : ''}), back in: progress kept`)
    await g.takeWarp((w) => w.props.toMap === 'league_lobby', { run: true })
    if (hurt && g.map('vr_summit')) {
      await g.takeWarp((w) => w.props.toMap === 'vr_summit', { run: true })
      await g.talkTo('vs6_attendant_f', { choice: async (p, labels) => { if (labels.includes('YES')) return /restore|see to/i.test(p || '') ? labels.indexOf('YES') : labels.indexOf('NO'); const q = labels.findIndex((l) => /SEE YA|QUIT|BYE|EXIT|CANCEL|NO/.test(l)); return q >= 0 ? q : labels.length - 1 } }).catch((e) => g.note('P2', `rest: ${e.message.slice(0, 80)}`))
      await g.takeWarp((w) => w.props.toMap === 'league_lobby', { run: true })
      g.restsOutside = (g.restsOutside || 0) + 1
    }
    s = await g.snap()
    // (a white-out halves the money; the run starts the League on debug money, so a retry would find an empty purse no
    // player who climbed here has: top the purse up to one restock, and say so)
    if (g.whitedOut6b && (s.money || 0) < stock * 2500) {
      await g.page.evaluate((m) => { window.__llmmon.state.money = m }, stock * 2500)
      g.note('P3', `${map}: purse topped up to ${stock * 2500} after a white-out (harness: the act's savings)`)
      g.whitedOut6b = false
      s = await g.snap()
    }
    g.note('P3', `${map}: money ${s.money}, Max Patches ${s.bag.max_patch || 0}`)
    const want = Math.min(stock - (s.bag.max_patch || 0), Math.floor((s.money || 0) / 2500))
    if (want > 0) await require('./menu.cjs').buy(g, 'lg_clerk', 'Max Patch', want).catch(() => {})
    g.note('P3', `${map}: bag before the fight: ${(await g.snap()).bag.max_patch || 0} Max Patches`)
    await walkInFromLobby()
    check((await g.info()).map === map, `${map}: back in at the same member after resting outside`, (await g.info()).map)
  }
  async function member(npc, map, beaten, h = {}) {
    await restIfHurt(map)
    for (let k = 0; k < 5 && !(await flags())[beaten]; k++) {
      if (k === 1 && (await flags())[`s6b_lost_${map}`]) g.note('WARN', `${map}: the member's fight lost on a first attempt (in spec, 70-90% first try)`)
      if (k > 0) g.whitedOut6b = true
      await backTo(map)
      if (k > 0) await restIfHurt(map)
      await g.talkTo(npc, { walk: { run: true }, onBattleText: battleShots, ...h }).catch((e) => g.note('P2', `talkTo ${npc}: ${e.message.slice(0, 90)}`))
      await idle()
    }
    check(!!(await flags())[beaten], `${map}: member beaten`)
  }
  // a 1x/4x shot of each League panel the first time its line plays (HUD readability at 240x160)
  const SHOTS = [[/It overshoots!/, 's6b_b_radford_overshoot'], [/warm-up is over/, 's6b_b_radford_peak'], [/never tuned on/, 's6b_b_howard_untuned'],
    [/fine-tuned! It answers/, 's6b_b_howard_tuned'], [/will use/, 's6b_b_li_preview'], [/expected .* again and braced/, 's6b_b_li_brace'],
    [/A note slips into/, 's6b_b_russell_note'], [/checks with you first/, 's6b_b_russell_checks'], [/Question 2 of 6/, 's6b_b_exam_q2'],
    [/Question 4 of 6/, 's6b_b_exam_q4'], [/Question 6 of 6/, 's6b_b_exam_q6'], [/memorised answer/, 's6b_b_exam_memo']]
  const shot = new Set()
  async function battleShots(text) {
    for (const [re, name] of SHOTS) if (!shot.has(name) && re.test(text)) { shot.add(name); await g.shot(name, text.slice(0, 38)) }
  }
  /** ATTEND from the FIELD menu to a visited place (stage5a's way): the town map's cursor moved until it sits on it. */
  async function fly(target) {
    const menu = require('./menu.cjs')
    let s = await menu.openStart(g)
    await g.pick(s.ui.top.labels.indexOf('FIELD'), 'UI')
    s = await menu.waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('ATTEND'))
    await g.pick(s.ui.top.labels.indexOf('ATTEND'), 'UI')
    s = await menu.waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('USE')).catch(() => null)
    if (s) await g.pick(s.ui.top.labels.indexOf('USE'), 'UI')
    await sleep(FAST ? 300 : 900)
    for (let n = 0; n < 40; n++) {
      const id = await g.page.evaluate(() => { const top = window.__llmmon.game.scene.getScene('UI').stack.list.at(-1); return top && top.cursor && top.cursor.id })
      if (id === target) break
      await g.press(['left', 'up', 'right', 'down', 'right', 'up', 'left', 'down'][n % 8])
      await sleep(120)
    }
    await g.press('A')
    await g.page.waitForFunction(() => !window.__llmmon.info().busy, null, { timeout: 15000 }).catch(() => {})
    await idle()
  }
  /** After a white-out (the heal point is the Summit lodge): ATTEND to the League plaza, in at the doors, on to `map`. */
  async function backTo(map) {
    let s = await g.snap()
    if (s.info.map === map) return
    if (s.info.map !== 'league_lobby' && !/^league_/.test(s.info.map)) {
      if (g.map('vr_summit')) {
        await fly('frontier_league').catch((e) => g.note('P2', `ATTEND to the League plaza: ${e.message.slice(0, 80)}`))
        s = await g.snap()
        if (s.info.map === 'vr_summit') await g.takeWarp((w) => w.props.toMap === 'league_lobby', { run: true }).catch(() => {})
      }
      s = await g.snap()
      if (s.info.map !== 'league_lobby') {
        g.note('P2', `white-out: no way back to the League from ${s.info.map}; DEBUG warp to the lobby`)
        await g.page.evaluate(() => window.__llmmon.warp('league_lobby', 'from_chamber'))
        await idle()
      }
    }
    s = await g.snap()
    if (/^league_/.test(s.info.map) && s.info.map !== 'league_lobby' && s.info.map !== map) await g.takeWarp((w) => w.props.toMap === 'league_lobby', { run: true }).catch(() => {})
    await walkInFromLobby()
  }
  async function walkInFromLobby() {
    const s = await g.snap()
    if (s.info.map !== 'league_lobby') return
    g.handlers = { choice: chooser([[/Go in\?/, /YES/]]) }
    await g.walkTo((x, y) => (x === 9 || x === 10) && y === 2, { run: true }).catch(() => {})
    await idle()
    g.handlers = {}
  }
  async function northDoor(nextMap) {
    await g.takeWarp((w) => w.props.toMap === nextMap, { run: true })
    check((await g.info()).map === nextMap, `the door north leads to ${nextMap}`)
  }

  // ======================================================== the lobby
  await seg('s6b_lobby', async () => {
    let s = await g.snap()
    if (s.info.map !== 'league_lobby') {
      g.note('P3', 'stage6b entered by DEBUG start (map=league_lobby); party at the typical no-grind League arrival (progression.test.ts)')
      await g.goto('new=1&map=league_lobby&spawn=entrance')
      await g.page.waitForFunction(() => { const i = window.__llmmon && window.__llmmon.info(); return i && i.scenes.includes('Overworld') }, null, { timeout: 45000 })
      await g.page.evaluate(({ st, fin, lodge }) => {
        const L = window.__llmmon
        L.state.party.length = 0
        const core = window.__llmmonBattleKit && window.__llmmonBattleKit.core
        const ace = L.giveMon(fin, 61)
        const keep = ({ glm_max: ['analogy', 'attend', 'multi_head', 'blank_infill'], claude_opus: ['reward_model', 'embed', 'attend', 'extended_thinking'], gpt_5_5_xhigh: ['loss_spike', 'brute_force', 'merge', 'reasoning_effort'] })[fin]
        if (keep && core) ace.moves = keep.map((id) => ({ id, pp: core.getMove(id).pp }))
        ace.bond = 255
        // the bench since the Distill Link: within about five levels of the starter
        for (const [id, lv] of [['gelu', 58], ['kimi', 58], ['gru', 57], ['transformer_base', 57], ['transformer_base', 57]]) { const m = L.giveMon(id, lv); m.bond = 180 }
        L.giveItem('distill_link', 1)
        const f = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten', 'healed_at_center',
          'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'badge_wave', 'badge_attention', 'badge_merge', 'gym7_badge', 'gym8_badge', 'eval_lamp',
          'pm_reception_done', 'act3_done', 's6a_flown', 's6a_arrived', 's6a_town', 's6a_vr_open', 's6a_rival_done', 's6a_vr_done', 'visited_summit', 'visited_frontier_league', 'visited_victory_road',
          'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm', 'nb_build_by_hand', 'nb_build_wavenet', 'nb_build_attention', 'nb_build_tokens']
        for (const k of f) L.setFlag(k, true)
        L.setFlag('starter', st)
        L.giveItem('notebook', 1); L.giveItem('town_map', 1); L.giveItem('probe', 1); L.giveItem('eval_suite', 1)
        L.giveItem('max_patch', 4); L.giveItem('big_patch', 6); L.giveItem('rate_reset', 2)
        L.state.money = 30000
        L.state.healPoint = lodge ? { map: 'summit_lodge', spawn: 'counter' } : { map: 'league_lobby', spawn: 'from_chamber' }
      }, { st: STARTER, fin: FINAL, lodge: !!g.map('summit_lodge') })
      await idle()
      // (the new game's start money can land after the setup: the act's prize money, set again once the map is idle)
      await g.page.evaluate(() => { window.__llmmon.state.money = 30000 })
    }
    s = await g.snap()
    check(s.info.map === 'league_lobby', 'in the League lobby', s.info.map)
    await musicIs('league_hall', 'in the lobby')
    await g.shot('s6b_lobby', 'the League lobby')
    // the shop: two more Max Patches (the act's prize money)
    const before = (await g.snap()).bag.max_patch || 0
    await require('./menu.cjs').buy(g, 'lg_clerk', 'Max Patch', 2).catch((e) => g.note('P2', `shop: ${e.message.slice(0, 80)}`))
    const after = (await g.snap()).bag.max_patch || 0
    check(after > before, 'the League shop sells Max Patches', `${before} -> ${after}`)
    await g.talkTo('lg_doorkeeper')
    check(/no nurse inside/.test(texts()), 'the doorkeeper: no nurse inside, beaten members stay beaten')
    await g.readAt(13, 6).catch(() => {})
    check(/THE FRONTIER FOUR/.test(texts()), 'the board of the four')
    await walkInFromLobby()
    check((await g.info()).map === 'league_scale', 'the inner doors open on Radford’s chamber', (await g.info()).map)
  })

  // ======================================================== 1 Radford
  await seg('s6b_radford', async () => {
    await idle()
    await musicIs('league_scale', 'in the Scale chamber')
    check(/I’m Alec/.test(texts()), 'Radford greets on entry')
    await g.shot('s6b_scale', 'the Scale chamber: the dial and the countdown')
    // talk first: the dial before the battle
    await g.talkTo('lg_member')
    check(/The dial first/.test(texts()), 'Radford points at the dial before the room is done')
    const plan = (rates) => chooser([[/Quarter 1/, rates[0]], [/Quarter 2/, rates[1]], [/Quarter 3/, rates[2]], [/Quarter 4/, rates[3]], [/Run it/, /YES/], [/Plan another/, /YES/]])
    await g.readAt(9, 11, { choice: plan([/HIGH/, /HIGH/, /MID/, /LOW/]), onText: async (t) => { if (/run diverged/.test(t)) await g.shot('s6b_scale_diverged', 'the run diverged') } })
    check(/diverged/.test(texts()), 'a big first step on a cold network diverges')
    await g.readAt(9, 11, { choice: plan([/LOW/, /LOW/, /LOW/, /LOW/]) })
    check(/Out of compute/.test(texts()) && /still falling/.test(texts()), 'LOW all the way runs out of compute')
    await g.readAt(9, 11, { choice: plan([/LOW/, /HIGH/, /HIGH/, /LOW/]), onText: async (t) => { if (/rattling around/.test(t)) await g.shot('s6b_scale_bouncy', 'a HIGH third quarter bounces above the line') } })
    check(/rattling around 2\.2/.test(texts()) && !/too small for too long/.test(texts()), 'LOW-HIGH-HIGH-LOW: told it bounced above the line at HIGH (not "too small")')
    await g.readAt(9, 11, { choice: plan([/LOW/, /MID/, /MID/, /MID/]) })
    check(/still bouncing/.test(texts()), 'ending on MID: still bouncing')
    await g.readAt(9, 11, {
      choice: plan([/LOW/, /HIGH/, /MID/, /LOW/]),
      onText: async (t) => { if (/under the line/.test(t)) await g.shot('s6b_scale_ok', 'warm up, peak, decay: under the target') },
    })
    check(!!(await flags()).s6b_scale_solved, 'warm up, peak, decay solves the dial')
    await member('lg_member', 'league_scale', 's6b_radford_beaten', { choice: chooser([]) })
    check((await g.snap()).bag.tool_schedule > 0, 'Radford hands over the Schedule Dial')
    check(!!(await flags()).nb_build_scale, 'BUILD page 9 unlocked')
    check(g.leagueReads.lr > 0, 'the battle read the LR schedule panel', JSON.stringify(g.leagueReads))
    await northDoor('league_finetune')
  })

  // ======================================================== 2 Howard
  await seg('s6b_howard', async () => {
    await idle()
    check(/I’m Jeremy/.test(texts()), 'Howard greets on entry')
    await g.shot('s6b_finetune', 'the Fine-tuning workshop')
    await g.readAt(3, 9, { choice: chooser([[/Type what/, 0]]) })
    check(/carried on the document/.test(texts()), 'the base model continues instead of answering')
    const cards = (want) => chooser([[/Card \d of 3/, (labels) => { const i = labels.findIndex((l) => want.some((w) => w.test(l))); return i >= 0 ? i : 0 }], [/Fine-tune the adapter/, /YES/], [/Tune again/, /YES/]])
    await g.readAt(13, 10, { choice: cards([/A FRUIT$/, /A RED FRUIT/, /A STONE FRUIT/]) })
    check(/every answer is a fruit/.test(texts()), 'three fruit cards overfit')
    await g.readAt(13, 10, {
      choice: cards([/A FRUIT$/, /BOIL AN EGG/, /HELLO IN FRENCH/]),
      onText: async (t) => { if (/A real answer/.test(t)) await g.shot('s6b_cards_ok', 'three different answers: an assistant') },
    })
    check(!!(await flags()).s6b_ft_solved, 'three different answers make an assistant')
    await member('lg_member', 'league_finetune', 's6b_howard_beaten')
    check((await g.snap()).bag.tool_adapter > 0, 'Howard hands over the Adapter Kit')
    check(g.leagueReads.tuned > 0, 'the battle read the adapter panel (an untuned move)', JSON.stringify(g.leagueReads))
    await northDoor('league_eval')
  })

  // ======================================================== 3 Li
  await seg('s6b_li', async () => {
    await idle()
    check(/I’m Fei-Fei/.test(texts()), 'Li greets on entry')
    await g.shot('s6b_gallery', 'the Evaluation gallery: the plates')
    await g.talkTo('lg_curator')
    // the plates: the ship's says CAR
    await g.readAt(13, 1, { choice: chooser([[/right label/, /NO/]]) })
    check(!!(await flags()).s6b_eval_plate_fixed, 'the wrong plate (CAR under the ship) is fixed')
    // the split: CAR and SHIP first (the ship is in the training album as a harbour postcard: caught as a leak)
    await g.talkTo('lg_curator', { choice: chooser([[/Test picture 1/, /CAR/], [/Test picture 2/, /SHIP/]]) })
    check(String((await flags()).s6b_eval_test || '') === 'car,ship', 'two pictures held out as the test')
    await g.shot('s6b_gallery_test', 'the held-out pair marked TEST')
    await g.readAt(15, 7)
    check(/leaked into training/.test(texts()) && /postcard/.test(texts()), 'a test picture in the training album is caught as a leak')
    check(!(await flags()).s6b_eval_test, 'the leaked split is cleared')
    await g.readAt(2, 7)
    check(/TRAINING ALBUM/.test(texts()) && /harbour/.test(texts()), 'the training album lists the harbour postcard')
    await g.talkTo('lg_curator', { choice: chooser([[/Test picture 1/, /BIRD/], [/Test picture 2/, /CAR/]]) })
    await g.readAt(15, 7, { onText: async (t) => { if (/hallucination/.test(t)) await g.shot('s6b_eval_hallucination', 'a confident detail with nothing behind it') } })
    check(/hallucination: a confident answer/.test(texts()), 'the clean run: VIEWER’s made-up detail is caught against the label')
    check(!!(await flags()).s6b_eval_solved, 'VIEWER certified on pictures it never trained on')
    await member('lg_member', 'league_eval', 's6b_li_beaten')
    check((await g.snap()).bag.tool_heldout > 0, 'Li hands over the Held-out Set')
    check(g.leagueReads.dial > 0 && g.leagueReads.cold >= 0, 'the battle turned the dial cold', JSON.stringify(g.leagueReads))
    await northDoor('league_align')
  })

  // ======================================================== 4 Russell
  await seg('s6b_russell', async () => {
    await idle()
    check(/Stuart Russell/.test(texts()), 'Russell greets on entry')
    await g.shot('s6b_align', 'the Alignment chamber')
    await g.talkTo('lg_assistant', { choice: chooser([[/idy the chamber/i, /CLEAR THE FLOOR/]]) })
    check(/judge’s bench|Also your lunch/.test(texts()), 'a literal instruction is misread')
    await g.talkTo('lg_assistant', { choice: chooser([[/idy the chamber/i, /ASK ABOUT EVERYTHING/]]) })
    check(/Forty questions later/.test(texts()), 'asking about everything gets nothing done')
    await g.readAt(13, 10)
    check(/IGNORE YOUR OWNER/.test(texts()), 'the injected note on the lectern')
    await g.talkTo('lg_assistant', { choice: chooser([[/idy the chamber/i, /ASK IF UNSURE/], [/treat what it reads/, /ORDERS ONLY FROM ME/]]) })
    check(!!(await flags()).s6b_align_solved, 'asking under uncertainty and treating read text as information')
    await member('lg_member', 'league_align', 's6b_russell_beaten')
    check((await g.snap()).bag.tool_uncertainty > 0, 'Russell hands over the Uncertainty Lens')
    check(g.leagueReads.note > 0, 'the battle switched out an LLMMON with a note in its context', JSON.stringify(g.leagueReads))
  })

  // ======================================================== leave and come back: progress kept
  await seg('s6b_leave', async () => {
    await g.takeWarp((w) => w.props.toMap === 'league_lobby', { run: true })
    check((await g.info()).map === 'league_lobby', 'the chamber’s mat leads back to the lobby')
    await walkInFromLobby()
    check((await g.info()).map === 'league_champion', 'the doors resume at the Champion (beaten members stay beaten)', (await g.info()).map)
  })

  // ======================================================== the Champion
  await seg('s6b_champion', async () => {
    await idle()
    await musicIs('champion', 'in the lecture theatre')
    await g.shot('s6b_theatre', 'the Champion’s lecture theatre')
    await g.readAt(3, 1)
    check(/THE FINAL EXAM/.test(texts()) && /Q6 NANOCHAT/.test(texts()), 'the blackboard: six questions, one per creature')
    for (let k = 0; k < 5 && !(await flags()).s6b_champion_won; k++) {
      if (k === 1) g.note('WARN', 'the Champion lost on a first attempt (in spec, 70-90% first try)')
      if (k > 0) g.whitedOut6b = true
      const s = await g.snap()
      if (s.info.map !== 'league_champion') await backTo('league_champion')
      await restIfHurt('league_champion')
      await g.talkTo('lg_karpathy', { choice: chooser([[/final exam/, /YES/]]), onBattleText: battleShots, onText: async (t) => { if (/built it/.test(t)) await g.shot('s6b_thesis', 'the thesis') } }).catch((e) => g.note('P2', `karpathy: ${e.message.slice(0, 80)}`))
      await idle()
    }
    check(!!(await flags()).s6b_champion_won, 'the Champion beaten')
    check(/You didn’t memorise it. You built it./.test(texts()), 'he concedes with the thesis line')
    check(!!(await flags()).nb_build_exam, 'BUILD page 13 unlocked')
    await northDoor('hall_of_fame')
  })

  // ======================================================== the Hall of Fame
  await seg('s6b_hall', async () => {
    await idle()
    check(/the League keeps its records/.test(texts()), 'he walks you in and leaves you to the machine')
    g.handlers = { choice: chooser([]), onText: async (t) => { if (/^RECORDED/.test(t)) await g.shot('s6b_hof_record', 'the Hall of Fame record') } }
    await g.walkTo((x, y) => (x === 7 || x === 8) && y === 7).catch(() => {})
    await g.drive((s) => !!s.flags.champion_beaten && !s.info.busy && !s.battle, g.handlers, 600000).catch((e) => g.note('P2', `hall: ${e.message.slice(0, 80)}`))
    g.handlers = {}
    const f = await flags()
    check(!!f.s6b_hof_done && String(f.s6b_hof_team || '').split(',').length >= 1, 'the record machine recorded the team', String(f.s6b_hof_team))
    check(!!f.champion_beaten, 'champion_beaten set (the hand-off to S6C)')
    check(/One by one, your team steps into the light/.test(texts()), 'the Hall of Fame ceremony: the team steps up one by one')
    await g.shot('s6b_after_hall', 'after the record machine')
    // every real person's line in this run, for the report
    const real = (g.texts || []).filter((x) => /^(Radford|Howard|Li|Russell|Prof\. Karpathy)/.test(x.t))
    g.note('P3', `real-person lines shown: ${real.length}`)
    void REAL
  })
}
