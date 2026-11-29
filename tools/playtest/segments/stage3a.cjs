// Stage 3a (CONTENT-S3A): Palo Alto, rival battle 2, the overdue books, the Embedding Gym (every room
// through its real interactions, with a deliberate wrong attempt in each), the TEST-wing theft, the
// honest score, Bengio, the board reveal and the EMBED lesson on the archive crates - real key presses.
//
//   pa_arrive     from El Camino's south edge (seamless), or a DEBUG start (run.cjs --from stage3a)
//   pa_town       townsfolk, the PROXY board (82%), El Palo Alto's hidden Max Patch, Model Center, Token Mart,
//                 Mina's gift (Claude Haiku), the two town trainers
//   pa_library    Bengio returning books (the gym opens), Yilong: rival battle 2
//   pa_books      the overdue books: three found around town, one shelved wrongly first, Skip Link
//   gym3_embed    room 1: I pushed beside H first (the hall predicts HHT: nonsense), the reset pad, then the
//                 11-push solution (I among A O U: HIT, PIT); Student Kira
//   gym3_hidden   room 2: N2 fires everywhere, N1 fences x > -1.5: 7 of 8 ("one line can't fence a middle"),
//                 then N2 turned to the west: 8 of 8; TA Omar
//   gym3_wings    room 3: HUGE (TRAIN 100, DEV 53: refused), SMALL (54 / 47), MEDIUM (86 / 90: TEST unlocks);
//                 Proctor Ines, Examiner Devi
//   gym3_theft    the TEST wing empties in front of you; the stacks: Pia, Rex, Admin Quota (the copy); the
//                 honest score with Bengio
//   gym3_leader   Bengio (context window: never three of a kind), badge, BUILD p.3, the board flips to 100%
//                 with Bengio beside you (SAFETY p.5), EMBED on the archive crates, the road south
'use strict'

module.exports = async function stage3a(ctx) {
  const { g, seg, check, musicIs, shootOn, FAST, sleep } = ctx
  const shotOnce = (pairs) => shootOn(g, pairs)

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
      const r = await g.walkTo(ok, { stopOnInterrupt: true, ...opts })
      await idle()
      const s = await g.snap()
      if (r && r.mapChanged) return s
      if (ok(s.info.x, s.info.y)) return s
    }
    return g.snap()
  }
  const flags = async () => (await g.snap()).flags
  /** Back to palo_alto from any Palo Alto interior / gym room. */
  async function toTown() {
    for (let i = 0; i < 12; i++) {
      const s = await g.snap()
      if (s.info.map === 'palo_alto') return
      const m = g.map(s.info.map)
      const ws = m.objectsOfType('warp')
      const out = ws.find((w) => w.props.toMap === 'palo_alto') || ws.find((w) => /gym3_(hall|embed|hidden|wings)/.test(w.props.toMap) && w.props.toSpawn !== 'entrance') || ws.find((w) => w.props.toSpawn === 'stairs' || w.props.toSpawn === 'from_stacks' || w.props.toSpawn === 'leader_return' || /_door$/.test(w.props.toSpawn))
      if (!out) throw new Error('no way back to palo_alto from ' + s.info.map)
      await g.takeWarp((w) => w === out, { extraBlock: await roomBlocks() })
    }
  }
  const heal = async () => {
    await toTown()
    await g.takeWarp('pa_center', { run: true })
    await g.talkTo('pc_nurse', { choice: async () => 0 })
    await g.takeWarp('palo_alto')
  }
  async function topUp(min = 0.6) {
    const s = await g.snap()
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + (m.max || 1), 0)
    if (hp >= min && !s.party.some((m) => m.hp <= 0)) return false
    const room = s.info.map
    await heal()
    return room
  }
  /** The way from town to each gym room (warps taken in order). */
  const ROUTE = { gym3_hall: ['gym3_hall'], gym3_embed: ['gym3_hall', 'gym3_embed'], gym3_hidden: ['gym3_hall', 'gym3_embed', 'gym3_hidden'],
    gym3_wings: ['gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings'], gym3_train: ['gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_train'],
    gym3_dev: ['gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_dev'], gym3_test: ['gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_test'],
    gym3_stacks: ['gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_test', 'gym3_stacks'],
    gym3_leader: ['gym3_hall', 'gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_test', 'gym3_leader'] }
  async function toRoom(room) {
    if ((await g.info()).map === room) return
    await toTown()
    for (const m of ROUTE[room]) await g.takeWarp(m, { run: true, extraBlock: await roomBlocks() })
  }
  /** A careful player heals before a gym trainer; a loss (white-out) is noted, healed and retried. */
  async function trainer(room, npc, flag, min = 0.7) {
    for (let attempt = 0; attempt < 3; attempt++) {
      if ((await flags())[flag]) return
      if (await topUp(min)) await toRoom(room)
      await toRoom(room)
      await g.talkTo(npc).catch(() => {})
      await idle()
      if (!(await flags())[flag]) g.note('P2', `lost to ${npc} (attempt ${attempt + 1}): heal and retry`)
    }
  }
  /** Gym 3's context window: never feed it a third move of one kind; prefer catching it off guard. */
  const ctxBattle = (s, gg) => {
    if (gg.curBattle && gg.curBattle.plan !== 'win') return gg.defaultAction(s)
    const me = (s.battle && s.battle.me) || {}
    const ctxv = s.battle && s.battle.view && s.battle.view.arena && s.battle.view.arena.context
    if (!ctxv || me.hp / (me.maxHp || 1) < 0.4) return gg.defaultAction(s)
    const w = ctxv.window
    const stab = (m) => ((me.types || []).includes(m.type) && m.type !== 'classic' ? 1.5 : 1)
    let bi = -1; let bv = -1
    ;(me.moves || []).forEach((m, i) => {
      if (m.pp <= 0) return
      let v = m.power > 0 ? m.power * stab(m) : 1
      const fills = w.length >= 2 && w[w.length - 1] === m.category && w[w.length - 2] === m.category
      if (ctxv.brace === m.category || fills) v = 0.1
      else if (ctxv.brace && m.category !== 'status') v *= 4 / 3
      if (v > bv) { bv = v; bi = i }
    })
    return bi >= 0 ? { action: 'fight', move: bi } : gg.defaultAction(s)
  }
  /** One tile in `dir`, with a real key press. */
  async function step(dir) {
    await idle()
    await g.face(dir)
    await g.press(dir, 150)
    await g.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 4000 }).catch(() => {})
    await idle()
  }
  /** Room 1 block positions (a read-only peek at the puzzle kit). */
  const blocks = () => g.page.evaluate(() => {
    const pz = window.__llmmon.game.scene.getScene('Overworld').puzzle
    const out = {}
    for (const t of ['A', 'O', 'U', 'I', 'B', 'H', 'P']) { const e = pz && pz.ent('tok_' + t); if (e) out[t] = { x: e.x, y: e.y } }
    return out
  })
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  /** Room 1's blocks as walking obstacles (the map file does not know where they were pushed). */
  const roomBlocks = async () => ((await g.info()).map === 'gym3_embed' ? Object.values(await blocks()) : [])
  /** Push block `t` `n` times towards `dir`, walking round the other blocks. */
  async function push(t, dir, n = 1) {
    for (let k = 0; k < n; k++) {
      const bs = await blocks()
      const b = bs[t]
      const [dx, dy] = D[dir]
      const extra = Object.values(bs)
      await go(b.x - dx, b.y - dy, { extraBlock: extra })
      await g.face(dir)
      await g.press(dir, 180)
      await sleep(FAST ? 120 : 400)
      await idle()
      const nb = (await blocks())[t]
      if (nb.x !== b.x + dx || nb.y !== b.y + dy) g.note('P2', `block ${t} did not move ${dir} from ${b.x},${b.y}`)
    }
  }

  // ======================================================== arrival
  await seg('pa_arrive', async () => {
    let s = await g.snap()
    if (s.info.map === 'el_camino') {
      await go((a, b) => b === g.map('el_camino').height - 1 && a >= 19 && a <= 20, { run: true })
      await g.press('down', 400)
      await idle()
      s = await g.snap()
    }
    check(s.info.map === 'palo_alto', 'arrived in Palo Alto', `${s.info.map} ${s.info.x},${s.info.y}`)
    await g.shot('pa_arrive', 'Palo Alto, the creek bridge')
    await sleep(FAST ? 100 : 600)
    const m = (await g.snap()).music
    check(['palo_alto', 'hayes_valley', 'menlo_park'].includes(m), 'town music (palo_alto, aliased until AUDIO writes it)', `(got ${m})`)
    g.note('INFO', `arrives in Palo Alto with ${JSON.stringify(s.party.map((m) => [m.id, m.lv]))}`)
  })

  // ======================================================== the town
  await seg('pa_town', async () => {
    for (const id of ['pa_greeter', 'pa_naturalist']) await g.talkTo(id, { walk: { run: true } })
    await g.readAt(17, 10, { walk: { run: true }, onText: shotOnce([[/EL PALO ALTO/, 'el_palo_alto']]) })
    // the hidden Max Patch under El Palo Alto (14,10): face it and press A
    await go(14, 11, { run: true }); await g.face('up'); await g.interact()
    check(((await g.snap()).bag.max_patch || 0) > 0, 'hidden Max Patch under El Palo Alto')
    await g.readAt(24, 24, { walk: { run: true }, onText: shotOnce([[/PROXY 82%/, 'board_82']]) })
    check((g.texts || []).some((x) => /PROXY 82%/.test(x.t)), 'the PROXY board reads 82% before the theft')
    for (const id of ['pa_board_fan', 'pa_tourist', 'pa_vendor']) await g.talkTo(id, { walk: { run: true } })
    for (let i = 0; i < 3; i++) await g.talkTo('pa_bragger', { walk: { run: true } })
    check((g.texts || []).some((x) => /Forty-one percent/.test(x.t)), 'the bragger: 100% on a seen test, 41% on the new one')
    await g.readAt(10, 31, { walk: { run: true } })
    await g.shot('pa_quad', 'The quad, the fountain, the arcade')
    // the gym is closed until Bengio is back from the library
    await go(31, 31, { run: true })
    await go(31, 30)
    await idle()
    let s = await g.snap()
    check(s.info.y >= 31 && !s.flags.pa_bengio_met, 'the gym door is closed until you meet Bengio', `${s.info.x},${s.info.y}`)
    await heal()
    const hp = await g.page.evaluate(() => window.__llmmon.state.healPoint)
    check(hp && hp.map === 'pa_center', 'heal point set to the Palo Alto Model Center', JSON.stringify(hp))
    // Token Mart: a Big Patch
    await g.takeWarp('pa_mart', { run: true })
    const before = await g.snap()
    let bought = false
    await g.talkTo('pm_clerk', {
      choice: async (prompt, labels) => {
        if (labels.includes('BUY')) return bought ? labels.findIndex((l) => /SEE YA/.test(l)) : 0
        if (labels.includes('CANCEL')) { if (!bought) await g.shot('pa_mart', 'Palo Alto Token Mart stock'); return bought ? labels.indexOf('CANCEL') : Math.max(0, labels.findIndex((l) => /^Big Patch/.test(l))) }
        if (labels.includes('YES')) { bought = true; return 0 }
        return 0
      },
      widget: async () => { await g.press('A') },
    })
    check(((await g.snap()).bag.big_patch || 0) > (before.bag.big_patch || 0), 'bought a Big Patch')
    // and a few more for the gym and the routes ahead (progression.test.ts: big_patch 2, patch 2)
    await require('./menu.cjs').buy(g, 'pm_clerk', 'Big Patch', 3)
    await require('./menu.cjs').buy(g, 'pm_clerk', 'Patch', 2)
    await g.takeWarp('palo_alto')
    // Mina's gift
    await g.takeWarp('pa_dorm', { run: true })
    const nParty = (await g.snap()).party.length
    await g.talkTo('dm_mina', { choice: async () => 0 })
    s = await g.snap()
    check(!!s.flags.pa_haiku_given && (s.party.length > nParty || s.party.length === 6), 'Mina gave Claude Haiku')
    await g.talkTo('dm_roommate')
    await g.takeWarp('palo_alto')
    // the two town trainers
    await g.talkTo('pa_sasha', { walk: { run: true } })
    await idle()
    await g.talkTo('pa_remy', { walk: { run: true } })
    await idle()
    s = await g.snap()
    check(!!s.flags.trainer_palo_alto_1_defeated && !!s.flags.trainer_palo_alto_2_defeated, 'beat Grad Student Sasha and Cyclist Remy')
  })

  // ======================================================== the library: Bengio, Yilong
  await seg('pa_library', async () => {
    await heal()
    g.handlers = { onText: shotOnce([[/shelved\?/, 'lib_bengio'], [/PROFESSOR BENGIO/, 'lib_yilong'], [/Okay\. Okay!|delete four posts|partial win|strategy doc|Rude\. Smart/, 'lib_rival_after']]) }
    await g.takeWarp('pa_library', { run: true })
    await idle()
    g.handlers = {}
    let s = await g.snap()
    check(!!s.flags.pa_bengio_met, 'met Bengio in the library')
    if (!s.flags.rival2_beaten) {
      g.note('P2', 'lost rival battle 2 in the library: rematch at the gym door')
      await heal()
      await go(31, 31, { run: true })
      await go(31, 30)
      await idle()
      s = await g.snap()
    }
    check(!!s.flags.rival2_beaten, 'rival battle 2: beat Yilong')
    check((s.bag.great_orb || 0) >= 3, 'Yilong’s three Great Orbs')
    const rival = g.encounters.filter((e) => e.kind === 'trainer' && /Yilong/.test((e.foe && e.foe.name) || '') || /Yilong/.test(JSON.stringify(e.texts || []).slice(0, 400)))
    g.note('INFO', `rival 2: ${JSON.stringify(rival.map((e) => e.outcome))}`)
  })

  // ======================================================== the overdue books
  await seg('pa_books', async () => {
    if ((await g.snap()).info.map !== 'pa_library') { await toTown(); await g.takeWarp('pa_library', { run: true }) }
    await g.talkTo('pl_librarian')
    check(!!(await flags()).pa_books_quest, 'the librarian’s errand: three overdue books')
    await g.readAt(8, 5) // the middle shelves, no book yet
    await g.takeWarp('palo_alto')
    await g.takeWarp('pa_cafe', { run: true })
    await g.talkTo('cf_barista')
    await g.readAt(2, 5)
    await g.talkTo('cf_vc')
    await g.takeWarp('palo_alto')
    await g.takeWarp('pa_garage', { run: true })
    await g.readAt(3, 4)
    await g.talkTo('gg_founder_a')
    await g.readAt(36, 16).catch(() => {})
    await g.takeWarp('palo_alto')
    await g.takeWarp('pa_dorm', { run: true })
    await g.readAt(1, 6)
    await g.takeWarp('palo_alto')
    let f = await flags()
    check(['river', 'bread', 'geese'].every((b) => Number(f[`pa_book_${b}`]) === 1), 'found all three overdue books')
    await g.takeWarp('pa_library', { run: true })
    // a deliberate mistake: the river book on the food shelves
    const shelve = (title) => async (prompt, labels) => (/Shelve/.test(prompt) ? Math.max(0, labels.findIndex((l) => l.startsWith(title))) : 0)
    await g.readAt(8, 5, { choice: shelve('RIVERS') })
    f = await flags()
    check(Number(f.pa_book_river) === 1 && Number(f.pa_books_wrong) >= 1, 'a book on the wrong shelf sticks out (wrong attempt)')
    await g.shot('pa_books_wrong', 'Shelving by meaning: wrong neighbourhood')
    await g.readAt(2, 5, { choice: shelve('RIVERS') })
    await g.readAt(8, 5, { choice: shelve('SOURDOUGH') })
    await g.readAt(14, 5, { choice: shelve('A FIELD') })
    await g.talkTo('pl_librarian')
    const s = await g.snap()
    check(!!s.flags.pa_books_done && (s.bag.skip_link || 0) > 0, 'all three shelved by meaning: Skip Link')
    await g.takeWarp('palo_alto')
  })

  // ======================================================== the gym: room 1
  await seg('gym3_embed', async () => {
    await heal()
    await g.takeWarp('gym3_hall', { run: true })
    await musicIs('gym', 'in the Embedding Gym')
    await g.talkTo('g3_guide')
    g.handlers = { battleAction: ctxBattle }
    await g.takeWarp('gym3_embed')
    await idle()
    await g.shot('embed_start', 'Room 1: seven letters, each alone')
    await g.readAt(3, 1)
    // the wrong attempt: I next to the consonants (beside H): the hall predicts nonsense
    await push('I', 'right', 2)
    let f = await flags()
    check(!!f.gym3_r1_nonsense && !f.gym3_r1, 'I beside H: the hall predicts IAT, IOT (wrong attempt)')
    await g.shot('embed_wrong', 'Room 1: I among the consonants')
    // the red pad puts every block back
    await go(15, 10, { extraBlock: Object.values(await blocks()) })
    await idle()
    const back = await blocks()
    check(back.I.x === 7 && back.I.y === 8, 'the reset pad puts the blocks back', JSON.stringify(back.I))
    // the solution (11 pushes)
    await push('O', 'left', 1)
    await push('U', 'up', 2)
    await push('I', 'up', 3)
    await push('I', 'left', 2)
    await push('H', 'up', 1)
    await push('P', 'left', 1)
    await push('B', 'down', 1)
    await idle()
    f = await flags()
    check(!!f.gym3_r1, 'room 1: clean clusters, I among A O U (predicts HIT, PIT): gate open')
    check((g.texts || []).some((x) => /HIT/.test(x.t)), 'the hall names HIT, a word it never showed')
    await g.shot('embed_solved', 'Room 1 solved')
    await trainer('gym3_embed', 'g3_kira', 'trainer_gym3_a_defeated')
    check(!!(await flags()).trainer_gym3_a_defeated, 'beat Student Kira')
    const r = await topUp()
    if (r) { await g.takeWarp('gym3_hall', { run: true }); await g.takeWarp('gym3_embed') }
    await g.takeWarp('gym3_hidden', { extraBlock: await roomBlocks() })
  })

  // ======================================================== room 2
  await seg('gym3_hidden', async () => {
    await idle()
    await g.shot('hidden_start', 'Room 2: the token map, two neurons')
    const tune = async (x, labels) => {
      const q = [...labels, 'DONE']
      await g.readAt(x, 9, { choice: async (prompt, ls) => { const want = q.shift() || 'DONE'; return Math.max(0, ls.indexOf(want)) } })
    }
    // N2 fires everywhere; N1 fences x > -1.5: B, H, P and the dot - 7 of 8
    await tune(14, Array(8).fill('SLIDE BACK'))
    await tune(2, ['TURN RIGHT', 'TURN RIGHT', 'SLIDE BACK', 'SLIDE BACK', 'SLIDE BACK', 'SLIDE BACK'])
    let f = await flags()
    check(!!f.gym3_r2_seven && !f.gym3_r2, 'one neuron alone: 7 of 8 (wrong attempt: one line cannot fence a middle)')
    await g.shot('hidden_seven', 'Room 2: 7 of 8 with one line')
    // N2 turned to face west and slid: the dot falls outside
    await tune(14, ['TURN RIGHT', 'TURN RIGHT', 'SLIDE AHEAD', 'SLIDE AHEAD'])
    f = await flags()
    check(!!f.gym3_r2, 'room 2: two neurons, 8 of 8: gate open')
    await g.shot('hidden_solved', 'Room 2: 8 of 8')
    await trainer('gym3_hidden', 'g3_omar', 'trainer_gym3_b_defeated')
    check(!!(await flags()).trainer_gym3_b_defeated, 'beat TA Omar')
    const r = await topUp()
    if (r) { await g.takeWarp('gym3_hall', { run: true }); await g.takeWarp('gym3_embed'); await g.takeWarp('gym3_hidden', { extraBlock: await roomBlocks() }) }
    await g.takeWarp('gym3_wings')
  })

  // ======================================================== room 3: TRAIN / DEV / TEST
  await seg('gym3_wings', async () => {
    await idle()
    await g.shot('wings', 'Room 3: TRAIN, DEV, TEST and the capacity dial')
    const dial = (to) => g.readAt(9, 6, { choice: async (p, ls) => Math.max(0, ls.indexOf(to)) })
    const yes = { choice: async () => 0 }
    const run = async (cap) => {
      await dial(cap)
      await g.takeWarp('gym3_train')
      await g.readAt(6, 4, yes)
      if (cap === 'HUGE') await g.shot('train_huge', 'TRAIN wing: HUGE scores 100')
      await g.takeWarp('gym3_wings')
      await g.takeWarp('gym3_dev')
      await g.readAt(6, 4, yes)
      if (cap === 'HUGE') await g.shot('dev_huge', 'DEV wing: HUGE falls apart')
      await g.takeWarp('gym3_wings')
    }
    await run('HUGE')
    let f = await flags()
    check(Number(f.gym3_train_huge) === 100 && Number(f.gym3_dev_huge) < 75 && !f.gym3_r3, 'HUGE: TRAIN 100, DEV fails, TEST stays shut (wrong attempt)', `${f.gym3_train_huge}/${f.gym3_dev_huge}`)
    await run('SMALL')
    f = await flags()
    check(Number(f.gym3_dev_small) < 75 && !f.gym3_r3, 'SMALL underfits both', `${f.gym3_train_small}/${f.gym3_dev_small}`)
    await run('MEDIUM')
    f = await flags()
    check(!!f.gym3_r3 && f.gym3_chosen === 'medium', 'MEDIUM passes DEV: the TEST doors unlock', `${f.gym3_train_medium}/${f.gym3_dev_medium}`)
    await g.readAt(6, 1)
    await g.shot('wings_results', 'The results board')
    // the wing trainers
    await trainer('gym3_train', 'g3_ines', 'trainer_gym3_c_defeated')
    await trainer('gym3_dev', 'g3_devi', 'trainer_gym3_d_defeated')
    await toRoom('gym3_wings')
    f = await flags()
    check(!!f.trainer_gym3_c_defeated && !!f.trainer_gym3_d_defeated, 'beat Proctor Ines and Examiner Devi')
  })

  // ======================================================== the theft
  await seg('gym3_theft', async () => {
    const r = await topUp(0.7)
    if (r) { await g.takeWarp('gym3_hall', { run: true }); for (const m of ['gym3_embed', 'gym3_hidden', 'gym3_wings']) await g.takeWarp(m, { extraBlock: await roomBlocks() }) }
    g.handlers = { battleAction: ctxBattle, onText: shotOnce([[/borrowing the test set/, 'theft_quota'], [/shelves are bare/, 'theft_empty'], [/WHOOSH/, 'stacks_tube'], [/honest number/, 'honest_score'], [/memorised, not what it learned/, 'bengio_worried']]) }
    await g.takeWarp('gym3_test')
    await idle()
    let f = await flags()
    check(!!f.gym3_theft_seen, 'the TEST wing was emptied in front of you')
    // the grand stair is shut until the set comes back
    await go(7, 3); await step('up'); await idle()
    check((await g.snap()).info.map === 'gym3_test', 'the leader’s stair stays shut while the TEST set is gone')
    await g.takeWarp('gym3_stacks')
    await idle()
    await g.shot('stacks', 'The closed stacks')
    await trainer('gym3_stacks', 'st_pia', 'trainer_overfit_test_1_defeated')
    await trainer('gym3_stacks', 'st_rex', 'trainer_overfit_test_2_defeated')
    await trainer('gym3_stacks', 'st_quota', 'gym3_theft_done', 0.9)
    await toRoom('gym3_stacks')
    f = await flags()
    check(!!f.gym3_theft_done && !!f.gym3_copy, 'beat Admin Quota: the original went up the tube, you won the copy')
    check(!!f.trainer_overfit_test_1_defeated && !!f.trainer_overfit_test_2_defeated, 'beat Pia and Rex in the stacks')
    await g.takeWarp('gym3_test')
    await idle()
    f = await flags()
    check(!!f.gym3_honest && Number(f.gym3_test_score) >= 75, 'the honest TEST score with the copy', String(f.gym3_test_score))
    g.handlers = { battleAction: ctxBattle }
  })

  // ======================================================== Bengio, the badge, the board, EMBED
  await seg('gym3_leader', async () => {
    const hp = await topUp(0.95)
    if (hp) { await g.takeWarp('gym3_hall', { run: true }); for (const m of ['gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_test']) await g.takeWarp(m, { extraBlock: await roomBlocks() }) }
    await g.takeWarp('gym3_leader')
    await idle()
    await g.shot('leader_room', 'Bengio’s dais')
    g.handlers = { battleAction: ctxBattle, onText: shotOnce([[/read your last three moves/, 'bengio_rule'], [/Embedding Badge is yours/, 'badge'], [/LOOK AT THE BOARD/, 'board_flip'], [/Face the crate/, 'embed_lesson']]) }
    for (let attempt = 0; attempt < 3 && !(await flags()).badge_embedding; attempt++) {
      if (attempt) { g.note('P2', 'lost to Bengio: heal and retry'); await heal(); await g.takeWarp('gym3_hall', { run: true }); for (const m of ['gym3_embed', 'gym3_hidden', 'gym3_wings', 'gym3_test', 'gym3_leader']) await g.takeWarp(m, { extraBlock: await roomBlocks() }) }
      await g.talkTo('g3_bengio')
      await idle()
    }
    g.handlers = {}
    const s = await g.snap()
    check(!!s.flags.badge_embedding && !!s.flags.nb_build_embeddings, 'Embedding Badge and BUILD page 3')
    check(!!s.flags.pa_board_seen && !!s.flags.nb_safety_exam, 'the board flips to 100%; SAFETY page 5')
    check(s.info.map === 'palo_alto' && s.info.y >= 52, 'Bengio walked you to the archive crates', `${s.info.x},${s.info.y}`)
    await g.readAt(24, 24, { walk: { run: true } }).catch(() => {})
    check((g.texts || []).some((x) => /PROXY 100%/.test(x.t)), 'the town board now reads 100%')
    // EMBED: each crate slides to its kin
    for (const x of [19, 20]) {
      await go(x, 53, { run: true })
      await g.face('down')
      await g.interact({ choice: async () => 0 })
      await sleep(400)
      await idle()
    }
    const f = await flags()
    check(!!f.pa_embed_done, 'EMBED: both archive crates slid to their kin; the road south is open')
    await g.shot('embed_done', 'The road south, cleared by EMBED')
    const south = g.map('palo_alto').height - 1
    await go((a, b) => b === south && a >= 19 && a <= 20, { run: true }).catch(() => {})
    await g.press('down', 500)
    await idle()
    const after = await g.snap()
    check(after.info.map === 'route_237' || after.info.y === south, 'walked off the south edge (route_237)', after.info.map)
    g.note('INFO', `leaves Palo Alto with ${JSON.stringify(after.party.map((m) => [m.id, m.lv]))}`)
  })
}
