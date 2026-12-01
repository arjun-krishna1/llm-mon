// Main-run segments after leaving home: Hayes Valley → rescue → lab → Route 101 →
// SoMa Node → start menu → save → reload → Continue.
'use strict'

module.exports = async function world(ctx) {
  const { g, seg, check, musicIs, shootOn, pickLabel, FAST, sleep } = ctx
  const SHOT_PHASES = ['command', 'moves', 'anim', 'damage', 'faint', 'exp', 'levelup', 'catch', 'learn-yesno', 'learn-pick']

  /** Battle handler that screenshots the first occurrence of each phase per battle. */
  function battleShooter(prefix) {
    let id = null
    let taken = new Set()
    return {
      battle: async (s) => {
        const b = s.battle
        const cur = g.curBattle && g.curBattle.t0
        if (cur !== id) { id = cur; taken = new Set() }
        const n = g.encounters.length
        if (!taken.has('intro') && b.phase === 'intro') {
          taken.add('intro')
          await sleep(FAST ? 0 : 900)
          await g.shot(`${prefix}${n}_intro`, `Battle ${n} intro`)
        }
        if (SHOT_PHASES.includes(b.phase) && !taken.has(b.phase)) {
          taken.add(b.phase)
          if (b.phase === 'damage' || b.phase === 'exp') await sleep(FAST ? 0 : 250)
          await g.shot(`${prefix}${n}_${b.phase}`, `Battle ${n} ${b.phase}${b.text ? ': ' + b.text.split('\n')[0].slice(0, 26) : ''}`)
        }
        if (/Gotcha|was caught/i.test(b.text || '') && !taken.has('gotcha')) { taken.add('gotcha'); await g.shot(`${prefix}${n}_gotcha`, 'Caught!') }
        if (/fled|got away/i.test(b.text || '') && !taken.has('run')) { taken.add('run'); await g.shot(`${prefix}${n}_run`, 'Got away') }
        return false
      },
    }
  }
  const wilds = () => g.encounters.filter((e) => e.kind === 'wild')

  // ======================================================== Hayes Valley
  await seg('hayes_valley', async () => {
    await musicIs('hayes_valley')
    g.handlers = {}
    await g.readAt(14, 98) // mailbox
    await g.shot('hayes_mailbox_read', 'Read the mailbox')
    // the truck and hv_mover leave during the arrival (hidden by flag 'arrived'), so neither is visited here
    await g.readAt(18, 91) // town sign
    await g.shot('hayes_sign', 'Hayes Valley sign')
    await g.talkTo('hv_boy')
    await g.talkTo('hv_techie')
    await g.talkTo('hv_girl')
    await g.talkTo('hv_elder')
    await g.shot('hayes_park', 'The park')
    await g.talkTo('hv_woman')
    const s = await g.snap()
    check(s.info.zone === 'HAYES VALLEY', 'zone name in town', s.info.zone)
  })

  await seg('neighbor', async () => {
    await g.takeWarp('neighbor')
    await g.shot('neighbor', 'Neighbour house')
    await g.talkTo('nb_mom', { onText: shootOn(g, [[/I’m Rosa/, 'neighbor_mom']]) })
    await g.talkTo('nb_milo')
    await g.talkTo('nb_dana', { onText: shootOn(g, [[/Both of them\. Twice/, 'neighbor_dana']]) })
    await g.readAllSigns()
    await g.takeWarp('overworld')
  })

  await seg('lab_aide', async () => {
    await g.takeWarp('lab')
    await g.shot('lab', 'Lab (professor away)')
    await musicIs('lab')
    await g.talkTo('lab_aide', { onText: shootOn(g, [[/forgot his satchel/, 'lab_aide']]), choice: async (p, labels) => { await g.shot('lab_aide_yesno', 'Aide asks: take the satchel?'); return 0 } })
    const s = await g.snap()
    check(!!s.flags.met_aide && !!s.flags.has_satchel, 'met aide + has satchel')
    await g.readAllSigns()
    await g.takeWarp('overworld')
  })

  // ======================================================== rescue + starter + tutorial battle + lab
  await seg('rescue', async () => {
    const sh = battleShooter('tut')
    let starterShots = new Set()
    g.handlers = {
      ...sh,
      onText: shootOn(g, [[/H-help/, 'rescue_help'], [/NOT a chew toy/, 'rescue_hound'], [/Is that my satchel|grab a LLMMON/, 'rescue_satchel'], [/Look at it run/, 'rescue_after'], [/new kid from the moving truck/, 'rescue_prof'], [/Welcome to my lab/, 'lab_thanks'], [/PromptDex! It records/, 'lab_dex'], [/received 5 Prompt Orbs|5 Prompt Orbs/, 'lab_orbs'],
        [/fought a HalluciHound with a satchel/, 'lab_yilong_enters'], [/Yilong received/, 'lab_yilong_starter'], [/GROK! xAI/, 'lab_yilong_grok'], [/awfully familiar/, 'lab_familiar'],
        [/definitely not related/, 'lab_not_related'], [/take this Notebook/, 'lab_notebook'], [/Write that down/, 'lab_notebook_line'], [/Weaken a wild LLMMON/, 'lab_notebook_toast']]),
      onStarterBrowse: async (s) => { const k = 'ss_' + s.starter.index; if (!starterShots.has(k)) { starterShots.add(k); await sleep(FAST ? 0 : 500); await g.shot(`starter_${s.starter.id}`, `Starter select: ${s.starter.id}`) } },
      onStarterConfirm: async () => { await g.shot('starter_confirm', 'Starter confirm') },
    }
    // walk north toward Route 101 (the trigger spans the road)
    // the rescue + lab scene (Yilong, Grok, Notebook) runs well over 3 minutes at reading speed
    await g.walkTo({ x: 21, y: 84 }, { stopOnInterrupt: true })
    const s = await g.waitIdle(undefined, 600000)
    g.handlers = {}
    check(s.info.map === 'lab', 'rescue ends in the lab', s.info.map)
    check(!!s.flags.rescue_done && !!s.flags.got_dex, 'rescue_done + got_dex')
    check(s.flags.starter === ctx.g.o.starter, 'starter chosen', String(s.flags.starter))
    check((s.bag.prompt_orb || 0) >= 5, 'got 5 Prompt Orbs', String(s.bag.prompt_orb))
    check(s.party.length === 1 && s.party[0].lv >= 5, 'party has starter', JSON.stringify(s.party))
    const counter = { claude_fable: 'gpt_5_5', gpt_5_5: 'glm', glm: 'claude_fable' }[ctx.g.o.starter]
    check(s.flags.rival_starter === counter && !!s.flags.rival_yilong, 'Yilong took the counter-starter in the lab', String(s.flags.rival_starter))
    check((s.bag.notebook || 0) === 1, 'got the Notebook from the professor', JSON.stringify(s.bag))
    check(!!s.flags.nb_safety_fluent_wrong, 'SAFETY page 1 (Fluent and wrong) unlocked after the rescue')
    const tut = g.encounters[g.encounters.length - 1]
    check(tut && tut.outcome !== 'lose', 'tutorial battle finished', tut && tut.outcome)
    await g.shot('lab_after', 'Lab after the rescue')
  })

  await seg('lab_after', async () => {
    await g.talkTo('lab_prof')
    await g.talkTo('lab_aide')
    await g.takeWarp('overworld')
    // Mom's Fast Tokens scene triggers outside the lab door
    await g.waitIdle({ onText: shootOn(g, [[/packed these/, 'mom_tokens'], [/got the Fast Tokens/, 'fast_tokens']]) })
    let s = await g.snap()
    if (!s.flags.has_run) {
      await g.walkTo({ x: 27, y: 97 })
      await g.waitIdle({ onText: shootOn(g, [[/packed these/, 'mom_tokens'], [/got the Fast Tokens/, 'fast_tokens']]) })
      s = await g.snap()
    }
    check(!!s.flags.has_run, 'Fast Tokens received')
    check((s.bag.town_map || 0) === 1, 'Town Map received from Mom', JSON.stringify(s.bag))
    // held-item reward hidden between the garden pond and the fence
    await g.readAt(30, 104, { walk: { run: true } })
    s = await g.snap()
    check(!!s.flags.item_hayes_lab_pin && (s.bag.lab_pin || 0) === 1, 'found the hidden Lab Pin behind the pond')
    await g.shot('hayes_lab_pin', 'Lab Pin behind the pond')
    // post-rescue lines
    await g.talkTo('hv_boy')
    await g.talkTo('hv_girl')
  })

  // ======================================================== Route 101
  await seg('route_101_south', async () => {
    await g.readAt(19, 84, { walk: { run: true } })
    await g.shot('route_sign', 'Route 101 sign')
    await musicIs('route_101')
    await g.talkTo('rt_girl', { walk: { run: true } })
    await g.readAt(18, 82, { onText: shootOn(g, [[/./, 'route_field_notes']]) }) // field notes sign in the clearing
    await g.shot('rescue_clearing', 'Rescue clearing after the rescue')
    await g.readAt(29, 79, { walk: { grassCost: 0 } }) // Debugger behind tall grass
    const s0 = await g.snap()
    check(!!s0.flags.item_route_debugger, 'picked up the Debugger behind the grass')
    const s = await g.snap()
    check(s.info.zone === 'ROUTE 101', 'zone route', s.info.zone)
  })

  await seg('route_101_grass', async () => {
    const sh = battleShooter('wild')
    const plans = ['win', 'run', 'catch']
    g.handlers = {
      ...sh,
      planBattle: (s) => {
        if (s.battle.kind !== 'wild') return 'win'
        const w = wilds().length
        const caught = g.encounters.some((e) => e.kind === 'wild' && e.outcome === 'catch')
        if (w < 3) return plans[w]
        // FIX-CHAIN: then fight (not flee) until two wins, like progression.test's typical player (two Route 101
        // wild battles): the starter reaches Yilong at Lv8, not Lv7
        return caught ? 'win' : 'catch'
      },
    }
    // grass tiles in the band south of the route (rows 69-74)
    const m = g.map('overworld')
    const grass = []
    for (let y = 69; y <= 73; y++) for (let x = 15; x <= 28; x++) if (m.tileAt(x, y).grass && !m.isSolid(x, y)) grass.push({ x, y })
    let i = 0
    const t0 = Date.now()
    let steps = 0
    while ((wilds().length < 3 || !g.encounters.some((e) => e.kind === 'wild' && e.outcome === 'catch') || wilds().filter((e) => e.outcome === 'win').length < 2) && wilds().length < 10) {
      const a = grass[(i * 7) % grass.length]
      i++
      const r = await g.walkTo(a, { grassCost: 0, run: false })
      steps++
      if (i === 2) await g.frames('grass_walk', 10, 50, async () => { await g.walkTo(grass[(i * 7 + 3) % grass.length], { grassCost: 0 }) })
      if (Date.now() - t0 > 20 * 60 * 1000) throw new Error('grass grind timeout')
    }
    g.handlers = {}
    const ws = wilds()
    check(ws.length >= 3, '>=3 wild battles', String(ws.length))
    check(ws.some((e) => e.outcome === 'win'), 'won a wild battle')
    check(ws.some((e) => e.outcome === 'run'), 'ran from a wild battle')
    const s = await g.snap()
    // S7C: every orb can miss (seed 7 Claude: five throws at one Lv4 Mistral); the player then has no orb until SoMa's
    // Token Mart, and the Gym 1 catch walk (stage2a.cjs) buys some first. A WARN, not a failed check, when the bag is empty
    const outOfOrbs = !ws.some((e) => e.outcome === 'catch') && !(s.bag.prompt_orb || 0) && !(s.bag.great_orb || 0)
    if (outOfOrbs) g.note('WARN', 'every Prompt Orb missed on Route 101: no catch until SoMa (the Gym 1 catch walk buys orbs)')
    else check(ws.some((e) => e.outcome === 'catch'), 'caught a wild LLMMON')
    console.log('   party now', JSON.stringify(s.party), 'bag', JSON.stringify(s.bag))
  })

  await seg('route_101_mid', async () => {
    g.handlers = { ...battleShooter('tr') }
    await g.talkTo('rt_techie', { walk: { run: true } })
    await g.readAt(10, 65, { walk: { run: true } }) // ground Patch
    let s = await g.snap()
    check(!!s.flags.item_route_patch, 'picked up ground Patch at 10,65')
    await g.shot('route_mid', 'Route 101 west meadow')
    // north along the east path: Calvin's sight line (row 54) crosses it. KNOWN P0: a sight trainer who has
    // to walk >= 1 tile toward the player soft-locks the game (REPORT.md); the only safe crossing is the
    // tile right next to him, so step into his line there (a first-time player would not know this).
    // hiker heals once (stands south of Calvin's line)
    await g.talkTo('rt_hiker', { walk: { run: true }, onText: shootOn(g, [[/cache/, 'route_hiker']]) })
    let sh = await g.snap()
    check(!!sh.flags.route_hiker_heal, 'hiker healed the team once')
    await g.talkTo('rt_hiker', { onText: shootOn(g, [[/Context Berry/, 'route_hiker_berry']]) })
    sh = await g.snap()
    check(!!sh.flags.route_hiker_berry && (sh.bag.context_berry || 0) === 1, 'hiker gave a Context Berry on the second visit', JSON.stringify(sh.bag))
    // Round 2: enter Calvin's line at its FAR end (24,54): he must walk 8 tiles
    await g.walkTo({ x: 24, y: 56 }, { run: true })
    await g.holdUntil('up', { x: 24, y: 54 })
    await g.waitIdle()
    await g.shot('calvin_after', 'After Calvin (entered at far end)')
    await g.talkTo('rt_elder', { walk: { run: true } })
    s = await g.snap()
    check(!!s.flags.trainer_route_101_a_defeated, 'Calvin (sight-line trainer) battled + beaten')
    if (!s.flags.trainer_route_101_a_defeated) await g.talkTo('rt_calvin')
    await g.talkTo('rt_calvin') // post-battle line
    await g.readAt(33, 43, { walk: { run: true } }) // Prompt Orb ball
    s = await g.snap()
    check(!!s.flags.item_route_prompt_orb, 'picked up Prompt Orb ball')
  })

  await seg('route_101_ledge', async () => {
    g.handlers = { ...battleShooter('tr') }
    // hop down the row-48 ledge into the walled-off meadow with the hidden Patch
    await g.walkTo({ x: 20, y: 47 }, { run: true })
    await g.face('down')
    await g.shot('ledge_before', 'Before the ledge hop')
    await g.frames('ledge_hop', 12, 50, () => g.holdUntil('down', { x: 20, y: 49 }))
    let s = await g.snap()
    check(s.info.y === 49, 'ledge hop landed 2 tiles down', `${s.info.x},${s.info.y}`)
    await g.readAt(21, 49) // hidden Patch: face the tile and press A
    s = await g.snap()
    check(!!s.flags.item_route_hidden_patch, 'found hidden Patch')
    // try to climb back up the ledge (must bump)
    await g.walkTo({ x: 15, y: 49 })
    await g.press('up', 400)
    s = await g.snap()
    check(s.info.y === 49, 'cannot climb a ledge from below', `${s.info.x},${s.info.y}`)
  })

  await seg('route_101_north', async () => {
    g.handlers = { ...battleShooter('tr') }
    // Tiana's sight line is row 39, x 20-23 (unavoidable). Same P0 as Calvin: cross at x=23 (adjacent).
    // Round 2: enter Tiana's line at its FAR end (20,39): she must walk 3 tiles
    await g.walkTo({ x: 20, y: 41 }, { run: true })
    await g.holdUntil('up', { x: 20, y: 39 })
    await g.waitIdle()
    let s = await g.snap()
    check(!!s.flags.trainer_route_101_b_defeated, 'Tiana (sight-line trainer) battled + beaten')
    if (!s.flags.trainer_route_101_b_defeated) await g.talkTo('rt_tiana')
    await g.talkTo('rt_tiana')
    await g.readAt(23, 38)
    await g.shot('route_north_sign', 'Route 101 north sign')
    // rival Yilong ambushes you at the north end of the route (trigger row 36). Round 3 QA: NO heal crutch —
    // the party arrives exactly as the route left it (a real player may or may not have gone back to heal).
    {
      const pre = await g.snap()
      g.rivalPre = { party: pre.party, bag: pre.bag }
      console.log('   before rival: party', JSON.stringify(pre.party), 'bag', JSON.stringify(pre.bag))
    }
    g.handlers = { ...battleShooter('rival'), onText: shootOn(g, [[/Finally!/, 'rival_ambush'], [/Grok doesn\u2019t stop/, 'rival_grok_line'], [/asked if we\u2019d met/, 'rival_not_related'], [/Stand still/, 'rival_heal'], [/You won\. Fair and square/, 'rival_after'], [/respect Patch/, 'rival_patch']]) }
    // the ambush (lines, heal, three-mon battle, Patch) can run past the default 3-minute drive at reading speed
    await g.walkTo({ x: 21, y: 33 }, { run: true, stopOnInterrupt: true })
    await g.waitIdle(undefined, 600000)
    s = await g.snap()
    if (s.flags.rival_beaten && s.info.map === 'overworld') { await g.walkTo({ x: 21, y: 33 }, { run: true }); s = await g.snap() }
    g.rivalFirst = { beaten: !!s.flags.rival_beaten, map: s.info.map }
    if (!s.flags.rival_beaten) {
      // lost (white-out): the game sends you home (or to the Model Center) and the rematch waits at the
      // same spot. Walk back like a player would - through any wild battles on the way - and try again.
      // S7C: rival 1 is tuned to be lost about one time in five (data/trainers.ts RIVAL_COUNTER: 77-83% for a Lv8 starter,
      // rival.test.ts gate 62-85%) with an easier rematch: a leader-class first-try loss, a WARN like the Act 2+ leaders
      const wo = (g.whiteouts || []).filter((w) => !w.counted).pop()
      if (wo) wo.counted = true
      g.note('WARN', `rival battle 1 lost on the first attempt (in spec: 62-85% first try, easier rematch) with the natural party (${JSON.stringify(g.rivalPre.party)})`)
      await g.waitIdle({}, 60000).catch(() => {})
      await sleep(1500)
      s = await g.snap()
      g.rivalFirst.respawn = `${s.info.map} ${s.info.x},${s.info.y}`
      await g.shot('rival_whiteout', 'After losing to Yilong')
      const tBack = Date.now()
      for (let k = 0; k < 4 && !s.flags.rival_beaten; k++) {
        // indoors after the white-out (home / Model Center): out to the overworld first
        for (let w = 0; w < 3 && s.info.map !== 'overworld'; w++) { await g.takeWarp('overworld'); s = await g.snap() }
        for (let i = 0; i < 20 && !s.flags.rival_beaten && s.info.map === 'overworld' && !(s.info.x === 21 && s.info.y === 33); i++) {
          await g.walkTo({ x: 21, y: 33 }, { run: true, stopOnInterrupt: true, maxAttempts: 25 })
          await g.waitIdle(undefined, 600000)
          s = await g.snap()
        }
        if (!s.flags.rival_beaten) g.note('P1', `rival rematch ${k + 1} lost too (${s.info.map} ${s.info.x},${s.info.y})`)
      }
      g.rivalFirst.walkBackMs = Date.now() - tBack
      // a win leaves you on the route's north end: carry on into SoMa Node
      if (s.flags.rival_beaten && s.info.map === 'overworld' && s.info.y > 33) { await g.walkTo({ x: 21, y: 33 }, { run: true }); s = await g.snap() }
    }
    check(!!s.flags.rival_beaten, 'rival Yilong battled + beaten at the north end of Route 101')
    {
      const rb = g.encounters.filter((e) => e.kind !== 'wild' && /Yilong/.test((e.texts || []).join('\n')))
      const txt = rb.map((e) => (e.texts || []).join(' / ')).join(' || ')
      check(rb.length > 0 && /Grok/.test(txt), 'rival battle was against Rival Yilong, with Grok', txt.slice(0, 160))
    }
    g.handlers = { ...battleShooter('tr') }
    await sleep(FAST ? 100 : 1200)
    await g.shot('soma_arrival', 'Arriving in SoMa Node')
    s = await g.snap()
    check(s.info.zone === 'SOMA NODE', 'zone SoMa', s.info.zone)
    await musicIs('soma_node')
    g.handlers = {}
    g.arrival = { party: s.party, money: s.money, bag: s.bag }
    console.log('   at SoMa: party', JSON.stringify(s.party), 'money', s.money, 'bag', JSON.stringify(s.bag))
  })

  // ======================================================== start menu (before healing, so a Patch has an effect)
  await seg('start_menu', async () => {
    await require('./menu.cjs').fullMenu(g, { check, sleep, FAST })
  })

  // ======================================================== SoMa Node
  await seg('soma_node', async () => {
    g.handlers = {}
    // after a white-out on the route (rival loss and rematch) the party may be indoors: start from the street
    for (let w = 0; w < 3 && (await g.snap()).info.map !== 'overworld'; w++) await g.takeWarp('overworld')
    await g.readAt(18, 34) // town sign by the south gate
    for (const id of ['sn_boy', 'sn_man', 'sn_elder', 'sn_woman']) await g.talkTo(id, { walk: { run: true } })
    await g.readAt(21, 25, { onText: shootOn(g, [[/fountain|plaque/i, 'soma_fountain']]) })
    // Scorewell Labs: recruiter (twice) and the billboard rotation with the Proxy poster
    await g.talkTo('sn_recruiter', { walk: { run: true }, onText: shootOn(g, [[/Leaderboards make everyone better/, 'recruiter'], [/stress ball!/, 'recruiter_ball']]) })
    await g.talkTo('sn_recruiter', { onText: shootOn(g, [[/parade balloon/, 'recruiter_after']]) })
    let sb = await g.snap()
    check(!!sb.flags.bc_stress_ball, 'met the Scorewell Labs recruiter (stress ball)')
    for (let i = 0; i < 2; i++) await g.readAt(16, 31, { onText: shootOn(g, [[/HIRING/, 'billboard_hiring'], [/MEET PROXY/, 'billboard_proxy']]) })
    await g.shot('soma_plaza', 'SoMa plaza')
  })

  await seg('model_center', async () => {
    await g.takeWarp('center', { run: true })
    await g.shot('center', 'Model Center')
    await musicIs('center')
    await g.talkTo('nurse', { onText: shootOn(g, [[/Thank you for waiting/, 'center_healed'], [/More glitched LLMMON/, 'center_glitched'], [/We hope to see you again/, 'center_page_toast']]) })
    const s = await g.snap()
    check(!!s.flags.healed_at_center, 'healed at Model Center')
    check(!!s.flags.nb_safety_fast_uneven, 'SAFETY page 2 (Fast, and uneven) unlocked by the nurse')
    await g.talkTo('ct_techie')
    await g.talkTo('ct_woman')
    // Model Storage System terminal (pc_storage): open it, look, back out with B
    await g.readAt(11, 7, { onOpen: async () => { await sleep(FAST ? 300 : 1200); await g.shot('storage', 'Model Storage System'); for (let i = 0; i < 4; i++) { await g.press('B'); await sleep(350) } } })
    await g.takeWarp('overworld')
  })

  await seg('notebook_map', async () => {
    await require('./menu.cjs').notebookAndMap(g, { check, sleep, FAST })
  })

  await seg('token_mart', async () => {
    await g.takeWarp('mart', { run: true })
    await g.shot('mart', 'Token Mart')
    const before = await g.snap()
    let bought = false
    let qtyDone = false
    await g.talkTo('clerk', {
      choice: async (prompt, labels) => {
        if (labels.includes('BUY')) { if (!bought) await g.shot('mart_menu', 'Mart menu'); return bought ? pickLabel(labels, /SEE YA/) : 0 }
        if (labels.includes('CANCEL')) { if (!bought) await g.shot('mart_buylist', 'Buy list'); return bought ? labels.indexOf('CANCEL') : pickLabel(labels, /^Patch/) }
        if (labels.includes('YES')) { await g.shot('mart_confirm', 'Buy confirm'); bought = true; return 0 }
        return 0
      },
      widget: async () => {
        if (!qtyDone) { qtyDone = true; await sleep(FAST ? 50 : 500); await g.press('up'); await sleep(FAST ? 50 : 400); await g.shot('mart_qty', 'Quantity x2') }
        await g.press('A')
      },
    })
    const s = await g.snap()
    const cost = before.money - s.money
    check((s.bag.patch || 0) === (before.bag.patch || 0) + 2, 'bought 2 Patches', `${before.bag.patch || 0} → ${s.bag.patch}; paid $${cost}`)
    g.mart = { before: before.money, after: s.money, cost }
    await g.talkTo('mt_man')
    await g.readAllSigns()
    await g.takeWarp('overworld')
  })

  await seg('soma_house', async () => {
    await g.takeWarp('soma_house', { run: true })
    await g.shot('soma_house', 'SoMa house')
    await g.talkTo('sh_grandpa')
    await g.talkTo('sh_kid')
    await g.readAllSigns()
    await g.takeWarp('overworld')
  })

  await seg('soma_north', async () => {
    await g.readAt(13, 17, { walk: { run: true }, onText: shootOn(g, [[/GRADIENT GYM/, 'gym_door_sign']]) }) // gym sign (Stage 2: the door is open)
    await g.shot('gym', 'Gradient Gym (open)')
    await g.readAt(32, 18, { walk: { run: true } }) // apartment door (locked)
    await g.talkTo('sn_techie', { walk: { run: true } })
    await g.talkTo('sn_girl', { walk: { run: true } })
    await g.talkTo('yilong', { walk: { run: true }, onText: shootOn(g, [[/./, 'fountain_yilong']]) }) // rival at the fountain (after the Route 101 battle)
    await g.talkTo('yilong')
    await g.talkTo('sn_guard', { walk: { run: true } })
    await g.readAt(21, 9)
    await g.readAt(23, 10, { onText: shootOn(g, [[/ROAD NORTH/, 'end_sign']]) })
    const s = await g.snap()
    check(!!s.flags.saw_end_sign, 'read the north road sign')
    // Stage 2: the end card moved south (Caltrain Line gate / Menlo Park); stage2a.cjs plays the gym and the line
  })

  // ======================================================== Stage 2a: Gradient Gym, Caltrain Line (ends with the end card)
  await require('./stage2a.cjs')(ctx)

  // ======================================================== save → reload → continue
  await seg('save_reload', async () => {
    // the end card already offered a save; otherwise save from the start menu
    const before = g.endSave || (await require('./menu.cjs').save(g, { check, sleep, FAST }), await g.snap())
    await g.goto('') // same URL minus ?new=1 (a real reload of a fresh tab)
    await g.page.waitForFunction(() => window.__ptSnap && window.__ptSnap() && window.__ptSnap().title === 'press', null, { timeout: 20000 })
    await sleep(FAST ? 200 : 1500)
    await g.press('A')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.ui.top && s.ui.top.cls === 'ListMenu' }, null, { timeout: 5000 })
    let s = await g.snap()
    await g.shot('title_continue', 'Title with CONTINUE')
    check(s.ui.top.labels[0] === 'CONTINUE', 'CONTINUE offered first', JSON.stringify(s.ui.top.labels))
    await g.pick(0, 'UI')
    await g.page.waitForFunction(() => { const s = window.__ptSnap(); return s.info.scenes.includes('Overworld') && !s.info.busy }, null, { timeout: 15000 })
    await sleep(FAST ? 200 : 1200)
    s = await g.snap()
    await g.shot('continued', 'After Continue')
    check(s.info.map === before.info.map && s.info.x === before.info.x && s.info.y === before.info.y, 'position persisted', `${before.info.map} ${before.info.x},${before.info.y} → ${s.info.map} ${s.info.x},${s.info.y}`)
    check(s.info.facing === before.info.facing, 'facing persisted', `${before.info.facing} → ${s.info.facing}`)
    check(JSON.stringify(s.party) === JSON.stringify(before.party), 'party persisted')
    check(JSON.stringify(s.bag) === JSON.stringify(before.bag), 'bag persisted', JSON.stringify(s.bag))
    check(s.money === before.money, 'money persisted', `${before.money} → ${s.money}`)
    const fb = JSON.stringify(Object.keys(before.flags).sort().map((k) => [k, before.flags[k]]))
    const fa = JSON.stringify(Object.keys(s.flags).sort().map((k) => [k, s.flags[k]]))
    check(fa === fb, 'flags persisted')
    await musicIs(g.endMusic || 'soma_node', 'after continue')
  })
}
