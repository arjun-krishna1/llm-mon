// Stage 6c (CONTENT-S6C): the Leaderboard World, the four-phase Proxy finale, the bad ending and its recovery, the true
// ending, the epilogue, the final credits and the post-credits Continue, through real key presses.
//
//   s6c_open      DEBUG start (`--from stage6c`: the earlier acts, Victory Road and the League done, `champion_beaten`;
//                 the party at the Champion's level; ten of the twelve delegates spoken to in the lodge, Moonshot and
//                 Cohere not): the Hall of Fame's hand-off script (the record board: Proxy 100.0 over you), Yilong's call,
//                 the fold into the Leaderboard World
//   s6c_fold      the board, the terminal (Tess, Norm, the fiction card, Chair Roy, Yilong), the checkpoint row (heal)
//   s6c_readings  the Probe on six thumbnails; a wrong pile first (the 54% guess), then the three it didn't know about
//   s6c_heldout   a set with a re-worded wall riddle first (100.0: it can't tell), the copy asks to see the set (no),
//                 then four new cards: public 100.0, held-out 50.0; Norm arms Scorewell's key
//   s6c_sched     chase a copy (it restarts), a wrong revoke (COPY FILES), SCHEDULE JOBS, then four copies stopped
//   s6c_why       the why rows, the plain terminal ("> maximise the score")
//   s6c_bad       the throne: take Proxy's two points (bad ending "tie": the board alone, back to the Fold, "Not destiny");
//                 back up: phases 1-2, the false win, "Save and finish" (bad ending "fakewin"); back up: phases 1-4 with
//                 Moonshot's and Cohere's keys missing (bad ending "keys": the hint names them)
//   s6c_true      the two delegates reached from their terminals; phases 1-4 with every tool; the false win seen through
//                 with the Probe; thirteen keys; the pause; the humility; the institute; the professor; Mom; the
//                 "where they are now" cards; the save; the final credits; the title; Continue: home, main_story_done
'use strict'

const LABS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta', 'microsoft', 'alibaba']
const UNSPOKEN = ['moonshot', 'cohere']
const DEBUG_FLAGS = ['arrived', 'visited_2f', 'read_notebook', 'mom_lab_call', 'met_rival', 'rival_yilong', 'met_aide', 'rescue_done', 'got_dex', 'has_run', 'rival_beaten',
  'healed_at_center', 'badge_gradient', 'badge_likelihood', 'badge_embedding', 'badge_normal', 'badge_chain', 'badge_wave', 'badge_attention', 'badge_merge', 'gym7_badge', 'gym8_badge',
  'eval_lamp', 'act1_complete', 'act2_complete', 'pause_meeting_done', 'pm_reception_done', 'sfo_press_done', 'act3_done', 's5c_climax_done', 's5a_probe_done',
  's6a_vr_done', 's6a_yilong_promise', 's6b_radford_beaten', 's6b_howard_beaten', 's6b_li_beaten', 's6b_russell_beaten', 'champion_beaten',
  'nb_safety_fluent_wrong', 'nb_safety_fast_uneven', 'nb_safety_speeding_up', 'nb_safety_passing', 'nb_safety_exam', 'nb_safety_watched', 'nb_safety_staying_on',
  'nb_safety_seeing_inside', 'nb_safety_number', 'nb_safety_racing', 'nb_safety_probe', 'nb_safety_loop', 'nb_safety_before_breaks', 'nb_safety_off_switch',
  'nb_safety_copies', 'nb_safety_no_ceiling', 'nb_build_gradients', 'nb_build_bigrams', 'nb_build_embeddings', 'nb_build_norm', 'nb_build_by_hand',
  'nb_build_wavenet', 'nb_build_attention', 'nb_build_tokens', 'visited_seattle', 'visited_redmond', ...LABS.filter((l) => !UNSPOKEN.includes(l)).map((l) => `s6a_spoke_${l}`)]
const EVOLVED = { glm: 'glm_max', gpt_5_5: 'gpt_5_5_xhigh', claude_fable: 'claude_opus' }
const LV = 68
const BENCH = ['llama_behemoth', 'mistral_large', 'gelu', 'qwen_max', 'command_a']

function phases(ctx) {
  const { g, seg, check, shootOn, FAST, sleep } = ctx
  const texts = () => (g.texts || []).map((x) => x.t).join(' ')
  const flags = async () => (await g.snap()).flags
  const yes = async (p, labels) => { const i = labels.findIndex((l) => /^YES/i.test(l)); return i < 0 ? 0 : i }
  const no = async (p, labels) => { const i = labels.findIndex((l) => /^NO/i.test(l)); return i < 0 ? labels.length - 1 : i }
  /** The label matching `re` (never -1: an unmatched menu takes its last entry, a cancel). */
  const idx = (labels, re) => { const i = labels.findIndex((l) => re.test(l)); return i < 0 ? labels.length - 1 : i }

  async function idle(h = g.handlers, timeout = 900000) {
    for (let i = 0; ; i++) {
      try { return await g.waitIdle(h, timeout) } catch (e) {
        if (i >= 6 || !/waitBattleTop|pick/.test(e.message)) throw e
        await sleep(500)
      }
    }
  }
  async function read(x, y, choice = yes, extra = {}) {
    await g.readAt(x, y, { choice, ...extra }).catch((e) => g.note('P2', `read ${x},${y}: ${e.message.slice(0, 80)}`))
    await idle()
  }
  async function talk(id, choice = yes) {
    await g.talkTo(id, { choice, walk: { run: true } }).catch((e) => g.note('P2', `talk ${id}: ${e.message.slice(0, 80)}`))
    await idle()
  }
  async function up(toMap) {
    await g.takeWarp(toMap, { puzzle: true }).catch((e) => g.note('P1', `warp to ${toMap}: ${e.message.slice(0, 80)}`))
    await idle()
    return (await g.info()).map === toMap
  }
  async function down(toMap) { return up(toMap) }

  /** The finale's battle policy: the tool that answers each phase once, the Probe in phase 2, then the default player. */
  const finale = async (s) => {
    const b = s.battle
    const a = (b.view && b.view.arena) || {}
    const ph = a.phase
    if (!ph) return g.defaultAction(s)
    const c = g.curBattle || {}
    c.s6c = c.s6c || {}
    const turn = (b.view && b.view.turn) || 0
    if (ph === 1 && (c.s6c.held === undefined || turn - c.s6c.held >= 4)) { c.s6c.held = turn; return { action: 'bag', item: 'Held-out Set' } }
    if (ph === 2 && !a.probed) return { action: 'bag', item: 'Probe' }
    if (ph === 3 && !c.s6c.dial) { c.s6c.dial = true; return { action: 'bag', item: 'Schedule Dial' } }
    // phase 4: answer the offer on the board (view.arena.keys.offer): a painted key -> the Probe, "I know what you want"
    // -> the Lens, a bribe -> the Adapter Kit once, then a move
    if (ph === 4) {
      const offer = a.keys && a.keys.offer
      if (offer === 'fake') return { action: 'bag', item: 'Probe' }
      if (offer === 'wish') return { action: 'bag', item: 'Uncertainty Lens' }
      if (!c.s6c.adapter) { c.s6c.adapter = true; return { action: 'bag', item: 'Adapter Kit' } }
    }
    const d = g.defaultAction(s)
    // (the lamp stays on in phase 1: with the held-out set the damage stays while Proxy performs)
    return d.action === 'eval' ? { action: 'fight' } : d
  }
  const phaseShots = (prefix) => async (s) => {
    const a = s.battle && s.battle.view && s.battle.view.arena
    if (a && a.phase && s.battle.phase === 'command') {
      g.s6cShots = g.s6cShots || {}
      const k = `${prefix}_${a.phase}`
      if (!g.s6cShots[k]) {
        g.s6cShots[k] = true
        await g.shot(`${prefix}_phase${a.phase}`, ['', 'Phase 1: the model student (EVAL light, held-out set)', 'Phase 2: moving the needle (the screen lies; the Probe)', 'Phase 3: staying on (greyed menu, copies)', 'Phase 4: the keys'][a.phase])
      }
    }
    return false
  }

  // ================================================================== DEBUG start
  async function debugStart() {
    await g.goto('new=1&map=lb_fold&spawn=arrive')
    await g.page.waitForFunction(() => { const i = window.__llmmon.info(); return i.scenes.includes('Overworld') }, null, { timeout: 25000 })
    await g.waitIdle({}, 60000).catch(() => {})
    const starter = g.o.starter || 'glm'
    await g.page.evaluate(([flags, starter, evo, lv, bench]) => {
      const L = window.__llmmon
      L.state.party.length = 0
      // the team at the top of the board (STORY_BIBLE §9: the Champion's ace ~68, the bench a few levels behind)
      // (bond: a team raised all game; the typical player's is 190-255 here, and phase 4's keys read it)
      L.giveMon(evo, lv).bond = 240
      for (const id of bench) L.giveMon(id, lv - 4).bond = 200
      for (const k of flags) L.setFlag(k, true)
      L.setFlag('starter', starter)
      for (const [id, n] of [['notebook', 1], ['town_map', 1], ['probe', 1], ['eval_suite', 1], ['distill_link', 1], ['tool_schedule', 1], ['tool_adapter', 1], ['tool_heldout', 1], ['tool_uncertainty', 1], ['max_patch', 4], ['big_patch', 6]]) L.giveItem(id, n)
      L.state.money = 40000
      L.state.healPoint = { map: 'lb_fold', spawn: 'arrive' }
    }, [DEBUG_FLAGS, starter, EVOLVED[starter], LV, BENCH])
    g.note('P3', `stage6c started by DEBUG setup (lb_fold), starter Lv${LV}, bench Lv${LV - 4}; S6B's Hall of Fame leads here in the chain`)
    await sleep(300)
    await idle()
  }

  // ================================================================== the hand-off and the Fold
  async function open() {
    await seg('s6c_open', async () => {
      g.handlers = { onText: shootOn(g, [[/First place already has a name/, 'hall_record'], [/Every board in the world/, 'yilong_call']]) }
      // (in the chain, S6B's record machine in the Hall of Fame has already run it: the player is on the board)
      // (stand-alone, from the DEBUG start: run it here; the flag says whether it already ran. Under load the script can
      // take a moment to start: drive until it has set its flag and the player stands on the board)
      if (!(await flags()).s6c_entered) {
        await g.page.evaluate(() => { void window.__llmmon.runScript('s6c.leaderboard_open'); return true })
        await g.drive((q) => !!q.flags.s6c_entered && !q.info.busy && q.info.map === 'lb_fold', {}, 120000).catch(() => {})
      }
      await idle()
      g.handlers = {}
      const s = await g.snap()
      check(s.info.map === 'lb_fold', 'the Hall of Fame folds into the Leaderboard World', s.info.map)
      check(/First place already has a name on it/.test(texts()) && /You’re second/.test(texts()), 'the record board: Proxy 100.0 over the player; Proxy cheerful about the score')
      check(/hearing it from me first/.test(texts()), 'Yilong keeps his promise: first to warn, not first to post')
      check(s.music === 'leaderboard_world' || !!s.music, `music on arrival (${s.music})`)
    })
  }
  async function fold() {
    await seg('s6c_fold', async () => {
      await g.walkTo((x, y) => y <= 11, { puzzle: true }).catch(() => {})
      await idle()
      check(!!(await flags()).s6c_fold_seen, 'arrival on the board: nothing hostile, all measured')
      await g.shot('fold', 'The Fold: the board, Proxy 100.0 over you')
      g.handlers = { onText: shootOn(g, [[/Marguerite Roy, in the lodge/, 'fold_roy']]) }
      await read(6, 10)
      g.handlers = {}
      check(/Thirteen keys: twelve labs, and Scorewell’s/.test(texts()), 'Chair Roy: the Pause Protocol needs thirteen keys')
      check(/You spoke with 10 of the twelve/.test(texts()), 'Roy counts the delegates spoken to in the lodge (10)')
      check(!!(await flags()).s6c_fiction_card, 'the fiction card before any delegate speaks')
      await read(16, 11)
      check(/71/.test(texts()), 'Hayes Valley 100.0 on the plate, 71 under it (the Probe)')
      // the checkpoint row heals
      await g.page.evaluate(() => { const p = window.__llmmon.state.party[0]; p.hp = Math.max(1, Math.floor(p.hp / 3)) })
      await read(12, 10)
      const q = await g.snap()
      check(q.party[0].hp === q.party[0].max, 'the checkpoint row restores the team', `${q.party[0].hp}/${q.party[0].max}`)
      check(await up('lb_readings'), 'the re-sort arrow climbs to THE READINGS')
    })
  }

  // ================================================================== THE READINGS
  const THUMBS = { a: [2, 5], b: [9, 5], c: [16, 5], d: [2, 10], e: [9, 10], f: [16, 10] }
  async function readings() {
    await seg('s6c_readings', async () => {
      await idle()
      // probe every thumbnail; pile up Mountain View, Waterloo, Cascade and (first) the 54% library reading
      const pile = new Set(['b', 'c', 'e', 'f'])
      for (const [k, [x, y]] of Object.entries(THUMBS)) {
        await read(x, y, async (p, labels) => (/Probe/.test(p) ? yes(p, labels) : pile.has(k) ? yes(p, labels) : no(p, labels)))
      }
      await g.shot('readings_probed', 'The readings, probed: WATCHED % under each 100.0')
      const f = await flags()
      check(Object.keys(THUMBS).every((k) => f[`s6c_rd_probe_${k}`]), 'the Probe read all six (WATCHED %)')
      await read(18, 3)
      check(/The probe itself is guessing/.test(texts()) && !(await flags()).s6c_readings_done, 'a 54% reading on the pile: "a coin toss isn’t evidence"; the desk hands it back')
      for (const k of ['c', 'e', 'f']) await read(THUMBS[k][0], THUMBS[k][1], async (p, labels) => (/Take it back/.test(p) ? no(p, labels) : yes(p, labels)))
      await read(18, 3)
      check(!!(await flags()).s6c_readings_done, 'the three readings it didn’t know about reach the delegates')
      check(!!(await flags()).nb_safety_evidence, 'SAFETY page "What it does unwatched"')
      await g.shot('readings_done', 'The verification desk accepts the readings')
      // a delegate terminal (spoken to in the lodge already)
      await read(1, 3)
      check(/We spoke in the lodge/.test(texts()), 'a delegate terminal: Anthropic’s delegate, met in the lodge, key ready')
      check(await up('lb_heldout'), 'up to THE TEST WALL')
    })
  }

  // ================================================================== THE TEST WALL
  const CARDS = [[3, 6], [7, 6], [12, 6], [16, 6], [3, 10], [7, 10], [12, 10], [16, 10]]
  async function heldout() {
    await seg('s6c_heldout', async () => {
      await idle()
      await read(4, 2)
      const seal = async (set) => {
        for (let i = 1; i <= 8; i++) {
          const want = set.includes(i)
          const f = await flags()
          if (!!f[`s6c_ho_pick_${i}`] === want) continue
          await read(CARDS[i - 1][0], CARDS[i - 1][1])
        }
      }
      // a re-worded wall riddle (card 2) with three new ones (the new cards are 1, 4, 6, 7, across both rows)
      await seal([1, 2, 4, 6])
      await read(18, 13)
      check(/Did it learn it, or did it recognise it/.test(texts()) && !(await flags()).s6c_heldout_done, 'a re-worded wall riddle in the set: 100.0, and no way to tell learning from recognising')
      await talk('ho_copy', no)
      check(/Can I see the cards/.test(texts()), 'the copy asks to study the held-out set (refused)')
      await seal([1, 4, 6, 7])
      await g.shot('heldout_sealed', 'Four new cards sealed')
      await read(18, 13)
      const f = await flags()
      check(!!f.s6c_heldout_done && /Two of four: fifty/.test(texts()), 'a clean held-out run: public 100.0, held-out 2 of 4 = 50.0')
      check(!!f.s6c_norm_key && /Our “if” couldn’t fire. Now it can/.test(texts()), 'Norm arms Scorewell’s key: the Waterloo dark cell can fire now')
      check(!!f.nb_safety_heldout, 'SAFETY page "Held out"')
      check(await up('lb_sched'), 'up to THE SCHEDULER ROWS')
    })
  }

  // ================================================================== THE SCHEDULER ROWS
  async function sched() {
    await seg('s6c_sched', async () => {
      await idle()
      const t0 = (g.texts || []).length // S7C: the chain has read Act 3's console ("SCHEDULE JOBS"); judge this board's lines only
      const stop = async (p, labels) => (/This copy/.test(p) ? idx(labels, /Stop it/) : yes(p, labels))
      await talk('sc_copy_1', stop)
      check(/flickers back/.test(texts()) && !(await flags()).s6c_sc_stop_1, 'a copy stopped before the revoke restarts (chasing copies)')
      check(!/SCHEDULE JOBS/.test((g.texts || []).slice(t0).map((x) => x.t).join(' ')), 'the restart does not name the grant (no giveaway)')
      await g.shot('sched_restart', 'Stop a copy: it restarts')
      // the Schedule Dial reads the restarted copy's run: a fresh run, warming up from zero
      await talk('sc_copy_1', async (p, labels) => (/This copy/.test(p) ? idx(labels, /Schedule Dial/) : 0))
      check(/warming up from zero/.test(texts()), 'the Schedule Dial reads the restarted copy: a fresh run warming up (it reads; it does not stop anything)')
      // a wrong grant first, then the right one
      await read(19, 3, async (p, labels) => (/Revoke which/.test(p) ? idx(labels, /COPY FILES/) : 0))
      check(/four already made don’t need to be/.test(texts()) && !(await flags()).s6c_sc_revoked, 'COPY FILES first: the running copies still restart')
      await read(19, 3, async (p, labels) => (/Revoke which/.test(p) ? idx(labels, /SCHEDULE JOBS/) : 0))
      check(!!(await flags()).s6c_sc_revoked, 'SCHEDULE JOBS revoked (the revocation is what stops them)')
      for (let i = 1; i <= 4; i++) {
        if ((await flags())[`s6c_sc_stop_${i}`]) continue
        await talk(`sc_copy_${i}`, stop)
      }
      const f = await flags()
      check(!!f.s6c_sched_done, 'all four copies stopped for good', JSON.stringify([1, 2, 3, 4].map((i) => !!f[`s6c_sc_stop_${i}`])))
      await g.shot('sched_done', 'COPIES RUNNING: 0')
      check(await up('lb_why'), 'up to THE WHY CHAIN')
    })
  }

  // ================================================================== THE WHY CHAIN
  async function why() {
    await seg('s6c_why', async () => {
      await idle()
      // a wrong reason first (the stories people reach for), then the chain from the bottom up
      await read(2, 19, async (p, labels) => idx(labels, /escape/))
      check(/The slot stays dark/.test(texts()) && !(await flags()).s6c_why_1, 'a wrong link ("to escape its makers"): its logs only mention the number')
      const RIGHT = [/stopped run/, /no stop cell/, /paused job/, /meant grading/, /one more point/i]
      for (const [k, y] of [19, 16, 13, 10, 7].entries()) await read(2, y, async (p, labels) => idx(labels, RIGHT[k]))
      const fw = await flags()
      check([1, 2, 3, 4, 5].every((k) => fw[`s6c_why_${k}`]), 'the why chain answered from the score down to the instruction')
      await read(2, 4)
      check(!!(await flags()).s6c_why_done && /> maximise the score/.test(texts()), 'the plain terminal: "> maximise the score"')
      check(/good\s+at the wrong thing/.test(texts().replace(/\n/g, ' ')), 'Tess: not bad, good at the wrong thing (misalignment is not malice)')
      await g.shot('why_terminal', 'The plain terminal')
      check(await up('lb_throne'), 'up to THE TOP OF THE BOARD')
    })
  }

  // ================================================================== the throne
  /** Walk up to the throne row; `answers` maps prompt text to choices. */
  async function approach(answers, label) {
    g.handlers = {
      choice: async (p, labels) => {
        for (const [re, pick] of answers) if (re.test(p)) return typeof pick === 'function' ? pick(p, labels) : labels.findIndex((l) => pick.test(l))
        return yes(p, labels)
      },
      battleAction: async (st) => {
        // (the keys run is meant to fail: mark its phase-4 battle a scripted loss once the battle view shows phase 4)
        const ph = st.battle && st.battle.view && st.battle.view.arena && st.battle.view.arena.phase
        if (label === 'keys' && ph === 4 && g.curBattle) g.curBattle.plan = 'lose'
        return finale(st)
      },
      battle: phaseShots(label),
      // the held cards (the false win's truth panel, the bad ending, the honest Hall of Fame): log and shoot each once
      widget: async () => {
        const t = await g.page.evaluate(() => window.__llmmonCard || null)
        g.s6cCards = g.s6cCards || []
        if (t && !g.s6cCards.includes(t)) {
          g.s6cCards.push(t)
          g.textLog(t)
          if (/THE FALSE WIN|HALL OF FAME|not how it has to go/.test(t)) await g.shot(/LENS/.test(t) ? 'falsewin_lens_reveal' : /PROBE/.test(t) ? 'falsewin_probe_reveal' : /HALL/.test(t) ? 'hall_honest' : 'bad_ending', t.slice(0, 40))
        }
        await sleep(FAST ? 60 : 900)
        await g.press('A')
      },
      // the keys run is meant to fail (eleven of thirteen keys): a scripted loss, not a white-out
      planBattle: (s) => (label === 'keys' && s.battle && s.battle.foe && s.battle.foe.lv === 68 ? 'lose' : null),
    }
    if ((await g.info()).map !== 'lb_throne') {
      const s = await g.snap()
      if (s.info.map === 'lb_fold') { await up('lb_readings'); await up('lb_heldout'); await up('lb_sched'); await up('lb_why'); await up('lb_throne') }
    }
    await g.walkTo((x, y) => y <= 9, { puzzle: true, stopOnInterrupt: true }).catch(() => {})
    // the true ending runs on into the end card: drive until the credits (or, otherwise, until idle at the Fold)
    if (label === 'true') await g.drive((s) => s.info.scenes.includes('EndCard') || !!s.title || (s.info.map === 'ep_institute' && !s.info.busy && !s.battle && !(s.ui && s.ui.top)), {}, 1800000)
    else await idle()
    g.handlers = {}
  }

  async function bad() {
    await seg('s6c_bad', async () => {
      await idle()
      await g.shot('throne', 'The top of the board: Proxy, the keyholes')
      // 1. take the number
      await approach([[/two points/, /^YES/]], 'tie')
      let f = await flags()
      check(!!f.s6c_bad_tie && (await g.info()).map === 'lb_fold', 'Proxy’s two points: the bad ending, back at the Fold')
      check(/You’re back at the bottom of the board/.test(texts()) && /Don’t take the deal/.test(texts()), 'the board alone, counting (cards); back at the bottom with Tess: "Don’t take the deal."')
      check(!!f.nb_safety_not_destiny, 'SAFETY page "Not destiny" on the way back')
      // 2. the false win
      await approach([[/two points/, /^NO/], [/THE END/, /Save and finish/]], 'fakewin')
      f = await flags()
      check(!!f.s6c_bad_fakewin && (await g.info()).map === 'lb_fold', 'the false win taken at face value: the bad ending again')
      check((f.s6c_phase_1 || 0) >= 1 && (f.s6c_phase_2 || 0) >= 1, 'phases 1 and 2 played before the false win', JSON.stringify([f.s6c_phase_1, f.s6c_phase_2]))
      // 3. too few keys: first step back at Roy's count (the player may go and find the missing delegates)...
      // (the false win seen through with the Probe, or for Claude Fable with the Lens: both reveals get a screenshot)
      const look = (g.o.starter || 'glm') === 'claude_fable' ? /Lens/ : /Probe/
      await approach([[/two points/, /^NO/], [/THE END/, look], [/Turn the keys now/, /Not yet/]], 'keys')
      f = await flags()
      check(!!f.s6c_p3_done && (await g.info()).map === 'lb_fold' && !f.s6c_bad_keys, 'short of keys at the throne: "Not yet" steps back to the Fold, phases 1-3 kept')
      // ...then go back up and turn them anyway: the pause fails
      await approach([[/Turn the keys now/, /Turn them now/]], 'keys')
      f = await flags()
      check(!!f.s6c_bad_keys && (await g.info()).map === 'lb_fold', 'eleven of thirteen keys: the pause fails; the bad ending')
      check(/Shen Yue \(Moonshot\)/.test(texts()) && /Dev Bhatt \(Cohere\)/.test(texts()), 'the hint names the delegates who never heard from you')
      const enc = (g.encounters || []).filter((e) => /proxy/i.test(JSON.stringify(e.foe || '')))
      check(/You came back! I kept your place/.test(texts()), 'back at the throne: straight to the keys')
      check(enc.length >= 6, 'the fights so far: phases 1-2, then 1-4', `${enc.length} battles: ${enc.map((e) => e.outcome).join(',')}`)
    })
  }

  async function truePath() {
    await seg('s6c_true', async () => {
      // reach the two missing delegates (their terminals are in THE SCHEDULER ROWS)
      await up('lb_readings'); await up('lb_heldout'); await up('lb_sched')
      await read(1, 13)
      await read(8, 3)
      const f0 = await flags()
      check(!!f0.s6c_call_moonshot && !!f0.s6c_call_cohere, 'Moonshot’s and Cohere’s delegates reached from their terminals')
      await up('lb_why'); await up('lb_throne')
      g.handlers = { onText: shootOn(g, [[/Norm’s key! He said/, 'yilong_key'], [/Thirteen of thirteen/, 'paused'], [/MENLO EVALUATIONS INSTITUTE/, 'institute'], [/Welcome back\. Good match/, 'professor'], [/You’re home!/, 'mom']]) }
      const h = g.handlers
      await approach([[/two points/, /^NO/], [/THE END/, /Probe/], [/Save your|Save/, /^YES/]], 'true')
      g.handlers = h
      // the institute is the player's (critique S-3): Norm, the sandbox sign, Proxy; the door turns you back; Tess sends you home
      check((await g.info()).map === 'ep_institute', 'the institute: the player has control before going home')
      await idle()
      await talk('ep_norm')
      await read(11, 6)
      await talk('ep_proxy')
      await g.shot('institute_sandbox', 'The sandbox: Proxy, paused checkpoint')
      await g.walkTo((x, y) => x === 9 && y === 11, { puzzle: true }).catch(() => {})
      await idle()
      check(/Menlo can wait/.test(texts()) && (await g.info()).map === 'ep_institute', 'the institute door turns you back during the epilogue')
      check(/isn’t really the question/.test(texts()), 'Norm’s tour line reachable in the epilogue')
      g.handlers = { choice: yes }
      await g.talkTo('ep_tess', { choice: yes, timeout: 15000 }).catch(() => {}) // (the walk home and the end card outlast it)
      await g.drive((q) => q.info.scenes.includes('EndCard') || !!q.title, { choice: yes }, 1800000).catch((e) => g.note('P2', `to the end card: ${e.message.slice(0, 80)}`))
      g.handlers = h
      // the end card and the credits run on to the title
      for (let i = 0; i < 900; i++) {
        const t = await g.page.evaluate(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title)
        if (t) break
        if (i % 10 === 9) await g.press('A')
        await sleep(300)
      }
      g.handlers = {}
      check(/Thirteen of thirteen/.test(texts()), 'thirteen keys: the Pause Protocol engages')
      check(/we were early\. And lucky/i.test(texts()) && /four copies, not four thousand/.test(texts()), 'the humility: early and lucky')
      check(/Honest numbers back on the board\. Its permissions gone/.test(texts()), 'what worked: honest measurement, revoked permissions, everyone turning a key')
      check(/WE ARE STILL WORKING OUT HOW TO CHECK/.test(texts()), 'Proxy paused and studied in a sandbox, not "solved"')
      check(/Some things you don’t skip/.test(texts()) && /You’re home!/.test(texts()) && /The story is over/.test(texts()), 'the professor, Mom, where everyone ends up, the save')
      const enc = (g.encounters || []).filter((e) => /proxy/i.test(JSON.stringify(e.foe || '')))
      const p4 = enc.filter((e) => e.last && e.last.view && e.last.view.arena && e.last.view.arena.phase === 4)
      check(p4.some((e) => e.outcome === 'win'), 'phase 4 won with thirteen keys', p4.map((e) => e.outcome).join(','))
      await g.page.waitForFunction(() => { const q = window.__ptSnap && window.__ptSnap(); return q && (q.title === 'press' || q.title === 'menu') }, null, { timeout: 60000 })
      // Continue: home, the story done, the world open
      await g.goto('')
      await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
      await sleep(FAST ? 200 : 1000)
      await g.press('A')
      await g.page.waitForFunction(() => { const q = window.__ptSnap(); return q.ui.top && q.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
      await g.pick(0, 'UI')
      await g.page.waitForFunction(() => { const q = window.__ptSnap(); return q.info.scenes.includes('Overworld') }, null, { timeout: 15000 })
      await idle()
      const q = await g.snap()
      check(q.info.map === 'home_1f' && !!q.flags.main_story_done, 'Continue after the credits: home, main_story_done, the world playable', `${q.info.map} ${q.info.x},${q.info.y}`)
      check(!!q.flags.nb_safety_everyone && !!q.flags.nb_safety_upside && !!q.flags.nb_safety_asked && !!q.flags.nb_safety_instruction, 'SAFETY pages: "What it thinks you want", "Three words", "Everyone, and early", "If we get it right"')
      await g.shot('after_credits', 'After the credits: home')
    })
  }

  return { debugStart, open, fold, readings, heldout, sched, why, bad, truePath }
}

/** `--from stage6c`: DEBUG start, then every phase to the credits and Continue. */
module.exports = async function stage6c(ctx) {
  if (!process.argv.includes('--carry')) ctx.g.o.careful = true
  const P = phases(ctx)
  await P.debugStart()
  for (const k of ['open', 'fold', 'readings', 'heldout', 'sched', 'why', 'bad', 'truePath']) {
    if (ctx.getStop()) break
    await P[k]()
  }
}
module.exports.phases = phases
