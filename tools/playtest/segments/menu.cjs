// Start-menu driver: party → summary pages → bag (use a Patch) → trainer card → save.
'use strict'

async function waitTop(g, pred, timeout = 6000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    const s = await g.snap()
    const top = s.ui && s.ui.top
    if (top && pred(top, s)) return s
    await new Promise((r) => setTimeout(r, 40))
  }
  const s = await g.snap()
  throw new Error('menu waitTop timeout; top=' + JSON.stringify(s.ui && s.ui.top))
}
// start-menu labels other than the trainer card (which shows the player's name)
const KNOWN = ['LLMMON', 'PROMPTDEX', 'NOTEBOOK', 'FIELD', 'BAG', 'TOWN MAP', 'SAVE', 'OPTIONS', 'EXIT']
const isStart = (t) => t.cls === 'ListMenu' && t.labels && t.labels.includes('SAVE') && t.labels.includes('EXIT')

async function openStart(g) {
  await g.waitIdle()
  await g.press('START')
  return waitTop(g, isStart)
}

async function fullMenu(g, { check, sleep, FAST }) {
  const slow = (ms) => sleep(FAST ? 60 : ms)
  let s = await openStart(g)
  await slow(500)
  await g.shot('menu_start', 'Start menu')
  // ---- party + summary
  await g.pick(s.ui.top.labels.indexOf('LLMMON'), 'UI')
  s = await waitTop(g, (t) => t.cls === 'PartyScreen')
  await slow(700)
  await g.shot('menu_party', 'Party screen')
  // (S7C: after every Route 101 orb missed the catch comes at the Gym 1 catch walk: world.cjs notes a WARN)
  check(s.party.length >= 2 || !((s.bag || {}).prompt_orb || (s.bag || {}).great_orb), 'party has starter + catch', String(s.party.length))
  await g.press('A')
  s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('SUMMARY'))
  await slow(400)
  await g.shot('menu_party_sub', 'Party submenu')
  await g.pick(0, 'UI')
  s = await waitTop(g, (t) => t.cls === 'SummaryScreen')
  await slow(900)
  await g.shot('menu_summary_1', 'Summary page 1')
  for (let p = 2; p <= 3; p++) {
    await g.press('right')
    await slow(700)
    await g.shot(`menu_summary_${p}`, `Summary page ${p}`)
  }
  await g.press('down') // next mon
  await slow(700)
  await g.shot('menu_summary_mon2', 'Summary of 2nd mon')
  await g.press('B')
  s = await waitTop(g, (t) => t.cls === 'PartyScreen')
  await slow(300)
  await g.press('B')
  s = await waitTop(g, isStart)
  // ---- bag + Patch
  await g.pick(s.ui.top.labels.indexOf('BAG'), 'UI')
  s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG'))
  await slow(800)
  await g.shot('menu_bag', 'Bag')
  const bagLabels = s.ui.top.labels
  const pi = bagLabels.findIndex((l) => /^Patch/.test(l))
  check(pi >= 0, 'bag has a Patch', JSON.stringify(bagLabels))
  const hurt = s.party.findIndex((m) => m.hp > 0 && m.max && m.hp < m.max)
  if (pi >= 0 && hurt < 0) {
    // everyone is at full HP (a rival rematch heals you first): nothing for a Patch to do
    check(true, 'Patch restored HP', 'skipped: the whole party is at full HP')
  } else if (pi >= 0) {
    const hpBefore = s.party.map((m) => m.hp)
    await g.pick(pi, 'UI')
    s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('USE'))
    await slow(500)
    await g.shot('menu_bag_use', 'Bag: USE / CANCEL')
    await g.pick(0, 'UI')
    s = await waitTop(g, (t) => t.cls === 'PartyScreen')
    // choose the most damaged mon (unknown max HP from state: pick by lowest hp/level ratio via the screen order)
    // a Patch can't revive: target the first conscious mon (the lead may have fainted in the rival fight)
    const target = hurt >= 0 ? hurt : Math.max(0, hpBefore.findIndex((hp) => hp > 0))
    await slow(600)
    for (let i = 0; i < target; i++) { await g.press('down'); await slow(150) }
    await g.shot('menu_bag_target', 'Use Patch on which LLMMON?')
    await g.press('A')
    s = await waitTop(g, (t) => t.cls === 'Object')
    await slow(900)
    await g.shot('menu_bag_used', 'Patch used')
    const after = s.party.map((m) => m.hp)
    check(after[target] > hpBefore[target], 'Patch restored HP', `${hpBefore[target]} → ${after[target]}`)
    await g.press('A')
    s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG'))
  }
  await g.pick(s.ui.top.labels.indexOf('CLOSE BAG'), 'UI')
  s = await waitTop(g, isStart)
  // ---- trainer card
  const ci = s.ui.top.labels.findIndex((l) => !KNOWN.includes(l))
  await g.pick(ci, 'UI')
  s = await waitTop(g, (t) => t.cls === 'PlayerCard')
  await slow(900)
  await g.shot('menu_card', 'Trainer card')
  await g.press('B')
  s = await waitTop(g, isStart)
  await g.pick(s.ui.top.labels.indexOf('EXIT'), 'UI')
  await g.waitIdle()
}

/** NOTEBOOK (both tabs, the found SAFETY pages) and TOWN MAP from the start menu. */
async function notebookAndMap(g, { check, sleep, FAST }) {
  const slow = (ms) => sleep(FAST ? 80 : ms)
  let s = await openStart(g)
  check(s.ui.top.labels.includes('NOTEBOOK'), 'start menu has NOTEBOOK', JSON.stringify(s.ui.top.labels))
  check(s.ui.top.labels.includes('TOWN MAP'), 'start menu has TOWN MAP', JSON.stringify(s.ui.top.labels))
  await g.shot('menu_start_v2', 'Start menu with Notebook + Town Map')
  await g.pick(s.ui.top.labels.indexOf('NOTEBOOK'), 'UI')
  await waitTop(g, (t) => t.cls === 'NotebookScreen')
  await slow(900)
  await g.shot('notebook_build', 'Notebook: BUILD tab (locked)')
  await g.press('right')
  await slow(700)
  await g.shot('notebook_safety', 'Notebook: SAFETY tab')
  await g.press('A')
  await slow(800)
  await g.shot('notebook_safety_p1', 'SAFETY page 1')
  await g.press('right')
  await slow(800)
  await g.shot('notebook_safety_p2', 'SAFETY page 2')
  await g.press('B')
  await slow(400)
  await g.press('left') // back to BUILD so the next visit starts there
  await slow(300)
  await g.press('B')
  s = await waitTop(g, isStart)
  await slow(300)
  await g.pick(s.ui.top.labels.indexOf('TOWN MAP'), 'UI')
  s = await waitTop(g, (t) => t.cls === 'TownMapScreen')
  await slow(1200)
  await g.shot('town_map', 'Town map')
  check(!!(s.flags.visited_hayes_valley && s.flags.visited_route_101 && s.flags.visited_soma_node), 'town map: three places visited',
    ['hayes_valley', 'route_101', 'soma_node'].map((k) => `${k}=${!!s.flags['visited_' + k]}`).join(' '))
  await g.press('B')
  s = await waitTop(g, isStart)
  await g.pick(s.ui.top.labels.indexOf('EXIT'), 'UI')
  await g.waitIdle()
}

async function save(g, { check, sleep, FAST }) {
  const slow = (ms) => sleep(FAST ? 60 : ms)
  let s = await openStart(g)
  await g.pick(s.ui.top.labels.indexOf('SAVE'), 'UI')
  s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('YES'))
  await slow(700)
  await g.shot('menu_save', 'Save prompt')
  await g.pick(0, 'UI')
  await g.drive((x) => x.ui.dlg === 'waiting' && /saved the game/.test(x.ui.text))
  await g.shot('menu_saved', 'Saved')
  await g.waitIdle()
  const has = await g.page.evaluate(() => !!localStorage.getItem('llmmon_mythos_save_v1'))
  check(has, 'save written to localStorage')
}

/**
 * Patch up the team from the bag like a player between route fights (INTEG-S3): the most hurt
 * conscious LLMMON first, the smallest Patch that covers most of the gap. Fainted ones need a heal
 * point (there is no revive item in Act 1). Returns the number of items used.
 */
async function useMedicine(g, { sleep, FAST, min = 0.7, max = 8, keep = 0 }) {
  const slow = (ms) => sleep(FAST ? 60 : ms)
  const MEDS = [['patch', 'Patch', 20], ['big_patch', 'Big Patch', 50], ['max_patch', 'Max Patch', 200]]
  let used = 0
  for (let n = 0; n < max; n++) {
    const s0 = await g.snap()
    const hurt = s0.party.map((m, i) => ({ i, m, r: m.hp / (m.max || 1) })).filter((x) => x.m.hp > 0 && x.m.max && x.r < min).sort((a, b) => a.r - b.r)[0]
    if (!hurt) break
    const gap = hurt.m.max - hurt.m.hp
    // keep: how many medicines to leave in the bag for the next fight (FIX-CHAIN's careful walker keeps one)
    const total = MEDS.reduce((a, [id]) => a + (s0.bag[id] || 0), 0)
    if (total <= keep) break
    const have = MEDS.filter(([id]) => (s0.bag[id] || 0) > 0)
    if (!have.length) break
    const pick = have.find(([, , amt]) => amt >= gap * 0.8) || have[have.length - 1]
    let s = await openStart(g)
    await g.pick(s.ui.top.labels.indexOf('BAG'), 'UI')
    s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG'))
    const li = s.ui.top.labels.indexOf(pick[1])
    if (li < 0) { await g.pick(s.ui.top.labels.indexOf('CLOSE BAG'), 'UI'); s = await waitTop(g, isStart); await g.pick(s.ui.top.labels.indexOf('EXIT'), 'UI'); await g.waitIdle(); break }
    await g.pick(li, 'UI')
    s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('USE'))
    await g.pick(s.ui.top.labels.indexOf('USE'), 'UI')
    s = await waitTop(g, (t) => t.cls === 'PartyScreen')
    await slow(300)
    for (let k = 0; k < 12; k++) {
      const t = (await g.snap()).ui.top
      if (!t || typeof t.index !== 'number' || t.index === hurt.i) break
      await g.press(hurt.i > t.index ? 'down' : 'up')
      await slow(120)
    }
    await g.press('A')
    s = await waitTop(g, (t) => t.cls !== 'PartyScreen')
    for (let k = 0; k < 40; k++) {
      await slow(200)
      s = await g.snap()
      const t = s.ui.top
      if (t && t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG')) break
      await g.press(t && t.cls === 'ListMenu' && t.labels.includes('USE') ? 'B' : 'A')
    }
    used++
    s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG'))
    await g.pick(s.ui.top.labels.indexOf('CLOSE BAG'), 'UI')
    s = await waitTop(g, isStart)
    await g.pick(s.ui.top.labels.indexOf('EXIT'), 'UI')
    await g.waitIdle()
  }
  return used
}

/** INTEG-S5: use the bag item labelled `label` on party slot `i` (e.g. a Rate Reset on the LLMMON out of PP). */
async function useItemOn(g, { sleep, FAST, label, i }) {
  const slow = (ms) => sleep(FAST ? 60 : ms)
  let s = await openStart(g)
  await g.pick(s.ui.top.labels.indexOf('BAG'), 'UI')
  s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG'))
  const li = s.ui.top.labels.indexOf(label)
  if (li < 0) { await g.pick(s.ui.top.labels.indexOf('CLOSE BAG'), 'UI'); s = await waitTop(g, isStart); await g.pick(s.ui.top.labels.indexOf('EXIT'), 'UI'); await g.waitIdle(); return false }
  await g.pick(li, 'UI')
  s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('USE'))
  await g.pick(s.ui.top.labels.indexOf('USE'), 'UI')
  s = await waitTop(g, (t) => t.cls === 'PartyScreen')
  await slow(300)
  for (let k = 0; k < 12; k++) {
    const t = (await g.snap()).ui.top
    if (!t || typeof t.index !== 'number' || t.index === i) break
    await g.press(i > t.index ? 'down' : 'up')
    await slow(120)
  }
  await g.press('A')
  s = await waitTop(g, (t) => t.cls !== 'PartyScreen')
  for (let k = 0; k < 40; k++) {
    await slow(200)
    s = await g.snap()
    const t = s.ui.top
    if (t && t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG')) break
    await g.press(t && t.cls === 'ListMenu' && t.labels.includes('USE') ? 'B' : 'A')
  }
  s = await waitTop(g, (t) => t.cls === 'ListMenu' && t.labels.includes('CLOSE BAG'))
  await g.pick(s.ui.top.labels.indexOf('CLOSE BAG'), 'UI')
  s = await waitTop(g, isStart)
  await g.pick(s.ui.top.labels.indexOf('EXIT'), 'UI')
  await g.waitIdle()
  return true
}

module.exports = { fullMenu, notebookAndMap, save, openStart, waitTop, isStart, useMedicine, useItemOn }

/** Buy `n` of `item` (its shop label, e.g. 'Big Patch') from the clerk `clerkId`, one at a time (INTEG-S3). */
async function buy(g, clerkId, item, n = 1) {
  let got = 0
  for (let k = 0; k < n; k++) {
    let bought = false
    const before = (await g.snap()).money
    await g.talkTo(clerkId, {
      choice: async (prompt, labels) => {
        if (labels.includes('BUY')) return bought ? Math.max(0, labels.findIndex((l) => /SEE YA|QUIT|BYE|EXIT/.test(l))) : 0
        if (labels.includes('CANCEL')) { const i = labels.findIndex((l) => l.startsWith(item)); return bought || i < 0 ? labels.indexOf('CANCEL') : i }
        if (labels.includes('YES')) { bought = true; return 0 }
        return 0
      },
      widget: async () => { await g.press('A') },
      // INTEG-S5: "You don't have enough money." means no YES prompt follows: leave the shop instead of re-picking
      onText: (t) => { if (/enough money/i.test(t)) bought = true },
    }).catch(() => {})
    if ((await g.snap()).money < before) got++
    else break
  }
  return got
}

module.exports.buy = buy

/**
 * INTEG-S5: a player at a Model Center PC (standing below it, facing up) swaps a boxed LLMMON that out-levels the
 * weakest party member (Theo's gift LSTM goes to the box when the party is full) into the party, as the progression
 * sim's typical player does when a new catch boxes an old one. Up to `max` swaps; the starter is never deposited.
 * Returns the swaps made, e.g. ["gemma_4:21 -> lstm:33"].
 */
async function rebalanceAtPC(g, { sleep, FAST, max = 2, margin = 3 }) {
  const slow = (ms) => sleep(FAST ? 60 : ms)
  const st = () => g.page.evaluate(() => {
    const ui = window.__llmmon.game.scene.getScene('UI')
    const w = ui.stack.list.find((x) => x.constructor.name === 'StorageScreen')
    const top = ui.stack.list[ui.stack.list.length - 1]
    return w ? { area: w.area, col: w.col, row: w.row, pidx: w.pidx, box: w.box, top: top.constructor.name, labels: top.items && top.items.map((i) => i.label) } : null
  })
  const data = () => g.page.evaluate(() => ({
    party: window.__llmmon.state.party.map((m) => ({ id: m.speciesId, lv: m.level, uid: m.uid })),
    box: (window.__llmmon.state.box || []).map((m) => (m ? { id: m.speciesId, lv: m.level } : null)),
    starter: window.__llmmon.state.flag('starter'),
  }))
  const pickMenu = async (label) => {
    const s = await st()
    const i = (s.labels || []).indexOf(label)
    if (i < 0) return false
    for (let k = 0; k < i; k++) { await g.press('down'); await slow(80) }
    await g.press('A'); await slow(1000)
    for (let k = 0; k < 6; k++) { const x = await g.snap(); if (x.ui.top && x.ui.top.cls === 'DialogBox') { await g.press('A'); await slow(300) } }
    return true
  }
  const done = []
  await g.press('A'); await slow(1200)
  await g.drive((s) => s.ui.top && s.ui.top.cls === 'StorageScreen', {}, 15000).catch(() => {})
  if (!(await st())) return done
  for (let n = 0; n < max; n++) {
    const d = await data()
    const boxed = d.box.map((m, i) => (m ? { ...m, i } : null)).filter(Boolean).sort((a, b) => b.lv - a.lv)[0]
    const cand = d.party.map((m, i) => ({ ...m, i })).filter((m) => !m.uid.startsWith(`${d.starter}-`))
    const weak = cand.sort((a, b) => a.lv - b.lv)[0]
    if (!boxed || !weak || boxed.lv < weak.lv + margin || boxed.i >= 30) break
    // deposit the weakest party member
    for (let k = 0; k < 8 && (await st()).area !== 'party'; k++) { await g.press('right'); await slow(80) }
    for (let k = 0; k < 8 && (await st()).pidx !== weak.i; k++) { await g.press((await st()).pidx > weak.i ? 'up' : 'down'); await slow(80) }
    await g.press('A'); await slow(400)
    if (!(await pickMenu('DEPOSIT'))) break
    // withdraw the boxed one (page 1 only: index < 30)
    const d2 = await data()
    const bi = d2.box.findIndex((m) => m && m.id === boxed.id && m.lv === boxed.lv)
    if (bi < 0 || bi >= 30) break
    const row = Math.floor(bi / 6), col = bi % 6
    for (let k = 0; k < 8 && (await st()).area !== 'box'; k++) { await g.press('left'); await slow(70) }
    for (let k = 0; k < 8 && ((await st()).area !== 'box' || (await st()).row !== row); k++) { const s = await st(); await g.press(s.area === 'header' || s.row < row ? 'down' : 'up'); await slow(70) }
    for (let k = 0; k < 8 && (await st()).col !== col; k++) { await g.press((await st()).col < col ? 'right' : 'left'); await slow(70) }
    await g.press('A'); await slow(400)
    if (!(await pickMenu('WITHDRAW'))) break
    done.push(`${weak.id}:${weak.lv} -> ${boxed.id}:${boxed.lv}`)
  }
  for (let k = 0; k < 6 && (await g.snap()).ui.top; k++) { await g.press('B'); await slow(400) }
  await g.waitIdle().catch(() => {})
  return done
}
module.exports.rebalanceAtPC = rebalanceAtPC

/**
 * INTEG-S6: a short catch walk like the progression sim's typical player (STORY `catch` steps): pace between grass cells of
 * `map` inside `rect` [x0, y0, x1, y1] and catch the first wild whose species is in `want` (run from the rest), stop after
 * `maxBattles` encounters or a catch. A full party sends the catch to the box (rebalanceAtPC swaps it in at the next PC).
 * Returns { caught, n }. Needs a Prompt Orb or a Great Orb (else the battle is fought out: not a catch).
 */
async function catchWalk(g, { map, rect, want, maxBattles = 8, minutes = 8 }) {
  const t0 = Date.now()
  const first = g.encounters.length
  const caught = () => g.encounters.slice(first).some((e) => e.kind === 'wild' && e.outcome === 'catch')
  const M = g.map(map)
  const cells = []
  for (let y = rect[1]; y <= rect[3]; y++) for (let x = rect[0]; x <= rect[2]; x++) if (M.tileAt(x, y).grass && !M.isSolid(x, y)) cells.push([x, y])
  if (cells.length < 2) return { caught: false, n: 0, why: 'no grass in the rect' }
  const prev = g.handlers
  g.handlers = { ...prev, planBattle: (sn) => (sn.battle.kind !== 'wild' ? 'win' : caught() ? 'run' : want.includes(sn.battle.foe && sn.battle.foe.id) ? 'catch' : 'run') }
  // the grass cell nearest the player and the farthest one a few steps from it: walk back and forth through the grass
  const me = await g.info()
  const d = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])
  const a = cells.reduce((p, c) => (d(c, [me.x, me.y]) < d(p, [me.x, me.y]) ? c : p))
  const b = cells.filter((c) => d(c, a) <= 6).reduce((p, c) => (d(c, a) > d(p, a) ? c : p), a)
  for (let laps = 0; laps < 60; laps++) {
    if (caught() || g.encounters.length - first >= maxBattles || Date.now() - t0 > minutes * 60000) break
    const s = await g.snap()
    if (s.info.map !== map) break // a white-out or a warp: give up (the caller travels on)
    const [tx, ty] = laps % 2 ? a : b
    await g.walkTo({ x: tx, y: ty }, { run: true, grassCost: 0, stopOnInterrupt: true, maxAttempts: 25 }).catch(() => {})
    await g.waitIdle(g.handlers, 120000).catch(() => {})
  }
  g.handlers = prev
  return { caught: caught(), n: g.encounters.length - first }
}
module.exports.catchWalk = catchWalk
