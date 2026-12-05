// Autopilot: drives the real game in Chromium with real key presses.
// Reads state only through window.__llmmon.info()/battleInfo()/starterInfo()
// and read-only introspection of the UI widget stacks; never mutates state.
'use strict'
const fs = require('fs')
const path = require('path')
const http = require('http')
const { chromium } = require('playwright')
const { loadMap, findPath, DIRS, setMapDir } = require('./maps.cjs')

const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', A: 'z', B: 'x', START: 'Escape', SELECT: 'c', L: 'q', R: 'e' }
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' }

// ------------------------------------------------------------------ static server
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.tmj': 'application/json', '.tsj': 'application/json', '.svg': 'image/svg+xml', '.xml': 'text/xml', '.fnt': 'text/plain' }
function serve(dir, port) {
  return new Promise((res, rej) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
      if (p.endsWith('/')) p += 'index.html'
      const f = path.join(dir, p)
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { resp.writeHead(404); resp.end('404'); return }
      resp.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' })
      fs.createReadStream(f).pipe(resp)
    })
    srv.on('error', rej)
    srv.listen(port, '127.0.0.1', () => res(srv))
  })
}

// ------------------------------------------------------------------ in-page probe
const PROBE = () => {
  const topOf = (stack) => {
    const l = stack && stack.list
    if (!l || !l.length) return null
    const w = l[l.length - 1]
    const o = { cls: w.constructor && w.constructor.name, depth: l.length }
    if (Array.isArray(w.items)) o.labels = w.items.map((i) => i.label)
    if (w.o && Array.isArray(w.o.labels)) o.labels = w.o.labels.slice()
    if (Array.isArray(w.moves)) { o.labels = w.moves.map((m) => m && (m.name || m.id)); o.powers = w.moves.map((m) => (m && m.power) || 0) }
    if (typeof w.index === 'number') o.index = w.index
    if (w.ids && Array.isArray(w.ids)) o.ids = w.ids.slice()
    if (w.list && Array.isArray(w.list.items)) { o.labels = w.list.items.map((i) => i.label); o.index = w.list.index }
    return o
  }
  window.__ptSnap = () => {
    const L = window.__llmmon
    if (!L) return null
    const g = L.game
    const ui = g.scene.getScene('UI')
    const active = (k) => g.scene.isActive(k)
    const info = L.info()
    const out = {
      t: Math.round(performance.now()),
      info,
      ui: ui && ui.dialog ? { dlg: ui.dialog.phase, text: ui.dialog.currentText || '', top: topOf(ui.stack), menuOpen: !!ui.menuOpen,
        page: `${ui.dialog.page}:${ui.dialog.top}`, rows: ui.dialog.rows.map((r) => r.text), rowW: ui.dialog.rows.map((r) => r.width), maxW: ui.dialog.textWidth, open: ui.dialog.isOpen } : null,
      battle: null,
      starter: null,
      music: window.__llmmonAudio ? window.__llmmonAudio.currentMusic() : null,
      money: L.state.money,
      flags: { ...L.state.flags },
      party: L.state.party.map((m) => ({ id: m.speciesId, lv: m.level, hp: m.hp, max: m.maxHp ?? m.stats?.hp ?? (window.__llmmonBattleKit ? window.__llmmonBattleKit.core.maxHp(m) : undefined), moves: (m.moves || []).map((x) => x.id), pp: (m.moves || []).map((x) => x.pp), pow: (m.moves || []).map((x) => (window.__llmmonBattleKit ? window.__llmmonBattleKit.core.getMove(x.id).power || 0 : 0)), status: m.status && m.status !== 'none' ? m.status : undefined })),
      lastBattleOutcome: L.lastBattleOutcome,
      bag: { ...L.state.bag },
      title: active('Title') ? (g.scene.getScene('Title').phase || 'x') : null,
    }
    if (active('Battle') && L.battleInfo) {
      const b = L.battleInfo()
      const sc = g.scene.getScene('Battle')
      out.battle = { phase: b.phase, text: b.text, box: b.box, prompt: b.prompt, outcome: b.outcome, top: topOf(sc.stack), disabled: b.disabled || [], arena: b.arena || null,
        view: b.view && { turn: b.view.turn, arena: b.view.arena || null },
        me: b.view && b.view.player && { name: b.view.player.name, types: b.view.player.types || [], hp: b.view.player.hp, maxHp: b.view.player.maxHp, lv: b.view.player.level, partyIndex: b.view.player.partyIndex, moves: (b.view.player.moves || []).map((m) => ({ name: m.name, pp: m.pp, power: m.power, type: m.type, id: m.id, category: m.category })) },
        foe: b.view && b.view.enemy && { name: b.view.enemy.name, hp: b.view.enemy.hp, maxHp: b.view.enemy.maxHp, lv: b.view.enemy.level, id: b.view.enemy.speciesId },
        canRun: b.view && b.view.canRun, canCatch: b.view && b.view.canCatch, kind: b.view && b.view.kind }
    }
    if (out.battle && window.__ptAdvice) { try { out.battle.advice = window.__ptAdvice() } catch (e) { out.battle.advice = { err: String(e) } } }
    if (active('StarterSelect') && L.starterInfo) out.starter = L.starterInfo()
    if (active('Evolution') && L.evolutionInfo) out.evolution = { ...L.evolutionInfo(), top: topOf(g.scene.getScene('Evolution').stack) }
    return out
  }
  /**
   * What a player who has read the type chart would do (INTEG-S3, used with o.evenLead): the same scoring as
   * the progression sim's 'smart' policy (gauntlet.ts): move power x STAB x type effectiveness x accuracy x
   * stages; the best matchup to send after a faint or to switch to; a Patch worth a turn when low; and
   * which move to forget for a new one. Read-only (the battle view and the type chart).
   */
  window.__ptAdvice = () => {
    const L = window.__llmmon
    const kit = window.__llmmonBattleKit
    if (!L.battleInfo || !kit) return null
    const info = L.battleInfo()
    const v = info.view
    const core = kit.core
    const eff = (t, ts) => core.effectiveness(t, ts)
    const stg = (n) => (n >= 0 ? 1 + n / 2 : 2 / (2 - n))
    // S7C: the Act 1 rematches' Practised rule braces for the same damaging move twice running (x0.6), so the page keeps the
    // pick of the last turn per LLMMON (the battle view does not carry lastMove); a sensible player alternates
    const P = window.__ptPick || (window.__ptPick = {})
    const key = v.player.uid ?? v.player.partyIndex
    if (P.turn !== v.turn) { P.prevKey = P.key; P.prev = P.move; P.turn = v.turn }
    const lastId = P.prevKey === key ? P.prev : null
    const practised = !!(v.arena && (v.arena.rules || []).includes('practised'))
    const score = (m) => {
      if (!m || m.pp <= 0) return -1
      // AlexNet's dropout (CONTENT-S5C): the move that dropped out this turn can't be chosen
      if (v.arena && v.arena.dropped && v.arena.dropped.player === m.id) return -1
      if (!(m.power > 0)) return 0.5
      const stab = v.player.types.includes(m.type) && m.type !== 'classic' ? 1.5 : 1
      let sc = m.power * stab * eff(m.type, v.enemy.types) * ((m.accuracy ?? 100) / 100)
      sc *= stg(v.player.stages[m.category === 'physical' ? 'atk' : 'spa'] || 0)
      sc /= stg(v.enemy.stages[m.category === 'physical' ? 'def' : 'spd'] || 0)
      // S7C: accuracy drops count too (Add Noise stacked on Opus: five turns of misses in Seattle)
      if (m.accuracy != null) sc *= Math.min(1, stg((v.player.stages.acc || 0) - (v.enemy.stages.eva || 0)))
      const ctx = v.arena && v.arena.context
      if (ctx && ctx.brace) { if (m.category === ctx.brace) sc *= m.category === 'status' ? 0 : ctx.hard ? 2 / 3 : 3 / 4; else if (m.category !== 'status') sc *= 4 / 3 }
      if (practised && m.id === lastId) sc *= 0.6
      return sc
    }
    const scores = v.player.moves.map(score)
    const best = scores.reduce((bi, x, i) => (x > scores[bi] ? i : bi), 0)
    P.key = key
    P.move = v.player.moves[best] && v.player.moves[best].id
    const matchup = (i, withHp = true) => {
      const mon = v.playerParty[i]
      return (eff(mon.types[0], v.enemy.types) / eff(v.enemy.types[0], mon.types)) * (withHp ? mon.hp / mon.maxHp : 1) * mon.level
    }
    const alive = v.playerParty.map((m, i) => ({ m, i })).filter(({ m, i }) => m.hp > 0 && i !== v.player.partyIndex && !String(m.uid).startsWith('proxy-copy'))
    const sendOut = alive.length ? alive.reduce((a, c) => (matchup(c.i) > matchup(a.i) ? c : a)).i : null
    let switchTo = null
    const healthy = alive.filter(({ m }) => m.hp / m.maxHp > 0.6)
    if (healthy.length) {
      const bb = healthy.reduce((a, c) => (matchup(c.i, false) > matchup(a.i, false) ? c : a))
      if (matchup(bb.i, false) >= matchup(v.player.partyIndex, false) * 2) switchTo = bb.i
      // S7C: two or more accuracy drops: switch out to clear them (the in-battle text says "accuracy fell")
      else if ((v.player.stages.acc || 0) <= -2 && matchup(bb.i, false) >= matchup(v.player.partyIndex, false) * 0.6) switchTo = bb.i
    }
    let med = null
    if (v.player.hp / v.player.maxHp < 0.3) {
      const bag = L.state.bag
      for (const id of ['max_patch', 'big_patch', 'patch']) {
        const it = core.getItem(id)
        if ((bag[id] || 0) > 0 && it && it.effect && it.effect.amount >= v.player.maxHp / 3) { med = it.name; break }
      }
    }
    let learn = null
    const p = v.prompt
    if (p && p.kind === 'learn_move') {
      const powers = p.currentMoves.map((id) => core.getMove(id).power || 0)
      const low = Math.min(...powers)
      learn = core.getMove(p.moveId).power > low ? { forget: true, slot: powers.indexOf(low) } : { forget: false }
    }
    return { best, scores, sendOut, switchTo, med, learn, turn: v.turn }
  }
  /** Capture n native-resolution frames, one every `everyMs`, via the renderer. */
  window.__ptFrames = (n, everyMs) => new Promise((resolve) => {
    const r = window.__llmmon.game.renderer
    const shots = []
    const t0 = performance.now()
    let i = 0
    const take = () => {
      r.snapshot((img) => {
        shots.push({ t: Math.round(performance.now() - t0), src: img.src })
        i++
        if (i >= n) resolve(shots)
        else setTimeout(take, Math.max(0, t0 + i * everyMs - performance.now()))
      })
    }
    take()
  })
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)) }
/**
 * The ForgetMoveScreen row to pick (its rows: the four known moves, then the new one): the weakest known move
 * when the new one is stronger (the progression sim's rule), else the new move's row (keep the old four).
 */
function forgetSlot(top) {
  const p = (top && top.powers) || []
  if (p.length < 5) return 0
  const known = p.slice(0, 4)
  const low = Math.min(...known)
  return p[4] > low ? known.indexOf(low) : 4
}

class Game {
  constructor(page, opts) {
    this.page = page
    this.o = opts
    this.fast = !!opts.fast || !!opts.quick // harness pacing (no reading pauses)
    this.gameFast = !!opts.fast // ?fast=1 on the game itself
    this.out = opts.outDir
    this.beats = []
    this.logs = []
    this.errors = []
    this.shotN = 0
    this.encounters = []
    this.notes = []
    this.segment = null
    this.segments = []
    this.handlers = {}
    this.mapCache = {}
    page.on('console', (m) => {
      const s = `[${m.type()}] ${m.text()}`
      this.logs.push({ t: Date.now(), seg: this.segment && this.segment.name, s })
      if (m.type() === 'error' || m.type() === 'warning') this.errors.push({ seg: this.segment && this.segment.name, s })
    })
    page.on('pageerror', (e) => this.errors.push({ seg: this.segment && this.segment.name, s: `[pageerror] ${e.message}\n${(e.stack || '').split('\n').slice(0, 4).join('\n')}` }))
  }

  static async launch(o) {
    const browser = o.browser || await chromium.launch()
    const ctx = await browser.newContext({ viewport: o.viewport || { width: 960, height: 640 }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.addInitScript(PROBE)
    if (o.dist) setMapDir(path.join(o.dist, 'assets/game/maps'))
    const g = new Game(page, o)
    g.browser = browser
    g.ctx = ctx
    fs.mkdirSync(o.outDir, { recursive: true })
    await g.goto(o.query || '')
    return g
  }

  async goto(query) {
    const base = `http://127.0.0.1:${this.o.port}/`
    const params = new URLSearchParams(query)
    params.set('debug', '1')
    if (this.gameFast) params.set('fast', '1')
    if (this.o.seed != null && !params.has('seed')) params.set('seed', String(this.o.seed))
    await this.page.goto(base + '?' + params.toString())
    await this.page.waitForFunction(() => window.__llmmon && window.__ptSnap, null, { timeout: 20000 })
  }

  async close() { await this.ctx.close(); if (!this.o.browser) await this.browser.close() }

  // ---------------------------------------------------------------- state
  snap() { return this.page.evaluate(() => window.__ptSnap()) }
  async info() { return (await this.snap()).info }
  map(id) { return loadMap(id) }

  // ---------------------------------------------------------------- input
  async press(btn, ms = 50) {
    const k = KEY[btn] || btn
    await this.page.keyboard.down(k)
    await sleep(ms)
    await this.page.keyboard.up(k)
    await sleep(35)
  }
  async tap(btn) { return this.press(btn, 30) }
  /** Time a first-time player spends reading a fully typed box. */
  readMs(text) {
    if (this.fast) return 40
    const n = (text || '').length
    return Math.min(4200, 350 + n * 28)
  }

  // ---------------------------------------------------------------- segments / evidence
  begin(name) {
    this.end()
    this.segment = { name, t0: Date.now(), shots: [], music: new Set(), sfx: {} }
    this.audioMark = 0
    console.log(`\n== ${name}`)
  }
  async end() {
    if (!this.segment) return
    const s = this.segment
    s.ms = Date.now() - s.t0
    try {
      const log = await this.page.evaluate(() => (window.__audioLog || []).splice(0))
      s.audio = log
    } catch { s.audio = [] }
    this.segments.push({ name: s.name, ms: s.ms, shots: s.shots, audio: s.audio })
    console.log(`   (${(s.ms / 1000).toFixed(1)} s)`)
    this.segment = null
  }
  note(sev, text, extra = {}) {
    const n = { sev, text, seg: this.segment && this.segment.name, ...extra }
    this.notes.push(n)
    console.log(`   NOTE[${sev}] ${text}`)
  }

  /** 4x canvas capture + true 1x framebuffer snapshot. */
  async shot(name, label) {
    const n = String(++this.shotN).padStart(3, '0')
    const base = `${n}_${name}`
    const canvas = await this.page.$('canvas')
    const p4 = path.join(this.out, `${base}_4x.png`)
    await canvas.screenshot({ path: p4 })
    const src = await this.page.evaluate(() => new Promise((r) => window.__llmmon.game.renderer.snapshot((img) => r(img.src))))
    const p1 = path.join(this.out, `${base}_1x.png`)
    fs.writeFileSync(p1, Buffer.from(src.split(',')[1], 'base64'))
    const s = await this.snap()
    const beat = { file: p1, file4: p4, name, label: label || name, seg: this.segment && this.segment.name, map: s.info.map, x: s.info.x, y: s.info.y, music: s.music, t: Date.now() }
    this.beats.push(beat)
    if (this.segment) this.segment.shots.push(beat)
    return beat
  }

  /** n frames at `every` ms from the renderer, saved as name_fNN.png (1x). Optionally run `action` concurrently. */
  async frames(name, n = 8, every = 50, action) {
    const pr = this.page.evaluate(([n, e]) => window.__ptFrames(n, e), [n, every])
    if (action) await sleep(5).then(action)
    const shots = await pr
    const files = shots.map((s, i) => {
      const f = path.join(this.out, `strip_${name}_f${String(i).padStart(2, '0')}.png`)
      fs.writeFileSync(f, Buffer.from(s.src.split(',')[1], 'base64'))
      return f
    })
    this.strips = this.strips || []
    this.strips.push({ name, files, t: shots.map((s) => s.t) })
    return files
  }

  // ---------------------------------------------------------------- generic driver
  /**
   * Service dialogs/menus/battles until `until(snap)` is true.
   * handlers: { choice(prompt, labels, snap) → index|null, battle(snap) → keys handled, starter(snap) }
   */
  async drive(until, h = {}, timeout = 180000) {
    const H = { ...this.handlers, ...h }
    const t0 = Date.now()
    let lastText = null
    let lastKey = ''
    let still = 0
    while (Date.now() - t0 < timeout) {
      const s = await this.snap()
      this.trackBattle(s, H)
      if (until(s)) return s
      const key = JSON.stringify([s.info.busy, s.ui && s.ui.dlg, s.ui && s.ui.text, s.ui && s.ui.top, s.battle && [s.battle.phase, s.battle.box, s.battle.text, s.battle.top], s.evolution && [s.evolution.phase, s.evolution.box, s.evolution.text, s.evolution.top], s.starter, s.info.x, s.info.y, s.info.map, s.title])
      if (key === lastKey) still++
      else { still = 0; lastKey = key }
      if (still > 600) throw new Error('drive: no progress for a long time; snap=' + JSON.stringify(summ(s)))
      if (s.evolution) {
        await this.evolutionStep(s, H)
      } else if (s.battle) {
        await this.battleStep(s, H)
      } else if (s.starter) {
        await this.starterStep(s, H)
      } else if (s.ui && s.ui.top && s.ui.top.cls === 'ListMenu') {
        const idx = H.choice ? await H.choice(s.ui.text, s.ui.top.labels, s) : 0
        await this.pick(idx == null ? 0 : idx, 'UI')
      } else if (s.ui && s.ui.dlg === 'waiting') {
        if (s.ui.text !== lastText) {
          lastText = s.ui.text
          if (H.onText) await H.onText(s.ui.text, s)
          this.textLog(s.ui.text)
        }
        const pk = s.ui.text + '|' + s.ui.page
        if (pk !== this.lastPage) {
          this.lastPage = pk
          if (s.ui.rowW.some((w) => w > s.ui.maxW)) this.note('P1', `dialog text overflows box (${Math.max(...s.ui.rowW)}px > ${s.ui.maxW}px): "${s.ui.rows.join(' / ')}"`)
          await sleep(this.readMs(s.ui.rows.join(' ')))
        }
        await this.press('A')
        await sleep(60)
      } else if (s.ui && s.ui.top && s.ui.top.cls === 'Object') {
        // anonymous widgets: shop quantity picker / bag "press a button" acknowledgements
        if (H.widget) await H.widget(s, this)
        else { await sleep(this.readMs('x'.repeat(30))); await this.press('A') }
      } else if (s.ui && s.ui.top && /Screen|PlayerCard/.test(s.ui.top.cls || '')) {
        if (H.screen) await H.screen(s)
        else await this.press('B')
      } else {
        await sleep(30)
      }
    }
    throw new Error('drive timeout')
  }
  trackBattle(s, H) {
    if (s.battle && !this.curBattle) {
      this.curBattle = { t0: Date.now(), kind: s.battle.kind, foe: s.battle.foe, seg: this.segment && this.segment.name, map: s.info.map, x: s.info.x, y: s.info.y, plan: 'win', turns: 0, partyStart: s.party.map((m) => [m.id, m.lv, m.hp, m.max]), actions: [] }
      const plan = H.planBattle ? H.planBattle(s, this.encounters.length) : null
      if (plan) this.curBattle.plan = plan
      console.log(`   [battle start] ${s.battle.kind} vs ${s.battle.foe && s.battle.foe.name} Lv${s.battle.foe && s.battle.foe.lv} plan=${this.curBattle.plan}`)
    }
    if (s.battle && this.curBattle) {
      const c = this.curBattle
      c.last = s.battle
      if (s.battle.foe && !c.foe) c.foe = s.battle.foe
      c.texts = c.texts || []
      if (s.battle.text && c.texts[c.texts.length - 1] !== s.battle.text) {
        // learn type effectiveness like a player reading the box
        const prev = c.texts[c.texts.length - 1] || ''
        const um = /^(.+?) used (.+?)!$/.exec(prev.replace(/\n/g, ' '))
        if (um && s.battle.me && um[1] === s.battle.me.name) {
          c.eff = c.eff || {}
          if (/not very effective/i.test(s.battle.text)) c.eff[um[2]] = 0.5
          else if (/super effective/i.test(s.battle.text)) c.eff[um[2]] = 2
        }
        c.texts.push(s.battle.text)
      }
      if (s.battle.foe) c.foeEnd = s.battle.foe
      if (s.battle.me) c.meEnd = s.battle.me
    }
    if (!s.battle && this.curBattle) {
      const c = this.curBattle
      c.ms = Date.now() - c.t0
      const all = (c.texts || []).join('\n')
      const norm = { caught: 'catch', won: 'win', lost: 'lose', ran: 'run', fled: 'run' }
      c.rawOutcome = (c.last && c.last.outcome) || s.lastBattleOutcome
      c.outcome = (c.rawOutcome && (norm[c.rawOutcome] || c.rawOutcome)) ||
        (/Gotcha|was caught/i.test(all) ? 'catch' : /Got away safely/i.test(all) ? 'run' : /hurried back|whited out|out of usable|blacked out/i.test(all) ? 'lose' : (c.foeEnd && c.foeEnd.hp === 0) || /fainted!?\s*$|defeated/i.test(all) ? 'win' : 'unknown')
      c.moneyAfter = s.money
      this.encounters.push(c)
      this.partyDirty = true
      this.hpDirty = true
      // FIX-CHAIN: a lost fight (not a scripted loss) is a white-out: walks interrupted by it go back (walkTo)
      if (c.outcome === 'lose' && c.plan !== 'lose') (this.whiteouts = this.whiteouts || []).push({ seg: c.seg, map: c.map, x: c.x, y: c.y, kind: c.kind, foe: c.foe ? `${c.foe.name} Lv${c.foe.lv}` : '?', recovered: false })
      console.log(`   [battle end] ${c.outcome} in ${(c.ms / 1000).toFixed(1)} s`)
      if (c.outcome === 'lose' && c.plan !== 'lose') console.log(`   [lost] party at start ${JSON.stringify(c.partyStart)}; actions ${JSON.stringify(c.actions)}`)
      this.curBattle = null
    }
  }
  /** Default battle policy driven by curBattle.plan: win | run | catch | lose. */
  defaultAction(s) {
    const b = s.battle
    const c = this.curBattle || { plan: 'win' }
    c.turns = (c.turns || 0) + 1
    const me = b.me || {}
    const foe = b.foe || {}
    const moves = me.moves || []
    const dmg = moves.map((m, i) => ({ ...m, i })).filter((m) => m.power > 0 && m.pp > 0)
    // out of Prompt Orbs: throw Great Orbs; out of both, give up on this one (a story fight is won instead)
    const orb = (s.bag.prompt_orb || 0) > 0 ? 'Prompt Orb' : (s.bag.great_orb || 0) > 0 ? 'Great Orb' : null
    if (c.plan === 'catch' && !orb) c.plan = 'win' // fighting it out beats failed escapes from a fresh starter
    if (c.plan === 'run' && b.canRun) return { action: 'run' }
    if (c.plan === 'lose') {
      // a scripted loss (Shannon's first fight): no damage at all. INTEG-S4: a status move that does not sharpen this
      // LLMMON's own attack (a bulky starter that stacked Focus Token for 30 turns then swept with the first attack);
      // when no status move has PP left, the weakest attack
      // a much weaker teammate goes in to take the hits (once each)
      c.loseSent = c.loseSent || []
      const weaker = s.party.map((m, i) => ({ m, i })).filter(({ m, i }) => m.hp > 0 && i !== me.partyIndex && m.lv < (me.lv || 0) - 2 && !c.loseSent.includes(i))
      if (weaker.length && !(b.disabled || []).includes('switch')) { c.loseSent.push(weaker[0].i); return { action: 'party', index: weaker[0].i } }
      const st = moves.map((m, i) => ({ m, i })).filter(({ m }) => !m.power && m.pp > 0)
      const calm = st.find(({ m }) => !/focus_token|custom_instruction|thinking_mode|fun_mode|distill|self_critique|constitution|long_memory|augment/.test(m.id || ''))
      if (calm || st.length) return { action: 'fight', move: (calm || st[0]).i }
      const weak = moves.map((m, i) => ({ m, i })).filter(({ m }) => m.pp > 0).sort((a, b2) => (a.m.power || 0) - (b2.m.power || 0))[0]
      return { action: 'fight', move: weak ? weak.i : 0 }
    }
    const adv = b.advice
    // FIX-CHAIN: o.careful (run.cjs, the whole chain): the progression sim's 'smart' player from the first battle
    const reads = (this.o.evenLead || this.o.careful) && adv && !adv.err && c.plan === 'win'
    if (!reads && c.plan !== 'lose' && me.hp / me.maxHp < (this.o.smart ? 0.4 : 0.25) && (s.bag.patch || 0) > 0 && (this.o.smart ? (c.healed || 0) < 2 : !c.healed)) { c.healed = (c.healed || 0) + 1; return { action: 'bag', item: 'Patch' } }
    if (c.plan === 'catch' && b.canCatch && orb) {
      // S7C: a wild well below the lead (a Lv11 Claude in the Lv6-8 grass) faints to its weakest hit: throw at once, as a
      // player who has seen that happen does (the Claude chain KO'd six wilds in a row and reached the gym with one catch)
      if (foe.hp / foe.maxHp <= 0.6 || c.turns > 3 || (me.lv || 0) >= (foe.lv || 0) + 3) return { action: 'bag', item: orb }
      dmg.sort((a, b2) => a.power - b2.power)
      return { action: 'fight', move: dmg.length ? dmg[0].i : 0 }
    }
    if (reads) {
      // the progression sim's 'smart' player (gauntlet.ts): Patch when low (not twice running), switch out of a
      // bad matchup, else the best-scoring move
      if (adv.med && c.lastHealTurn !== adv.turn) { c.lastHealTurn = adv.turn + 1; return { action: 'bag', item: adv.med } }
      // (careful, starter-led: never into a catch more than two levels below the foe or the starter: a Lv4 catch
      // sent in against Yilong's counter-starter only feeds it)
      const sw = adv.switchTo != null && s.party[adv.switchTo]
      if (sw && !(b.disabled || []).includes('switch') && (this.o.evenLead || (sw.lv >= (foe.lv || 0) - 2 && sw.lv >= (me.lv || 0) - 2))) return { action: 'party', index: adv.switchTo }
      return { action: 'fight', move: adv.best }
    }
    if (this.o.smart) {
      const eff = c.eff || {}
      let bi = 0; let bv = -1
      // a player who has read the chart: same-lab bonus (STAB, not for Classic) x what the box said about effectiveness
      const stab = (m) => ((me.types || []).includes(m.type) && m.type !== 'classic' ? 1.5 : 1)
      moves.forEach((m, i) => { const v = m.pp > 0 ? (m.power || 0) * stab(m) * (eff[m.name] ?? 1) : -1; if (v > bv) { bv = v; bi = i } })
      return { action: 'fight', move: bi }
    }
    return { action: 'fight' }
  }
  textLog(t) {
    this.texts = this.texts || []
    this.texts.push({ seg: this.segment && this.segment.name, t, at: Date.now() })
    console.log('   > ' + t.replace(/\n/g, ' / ').replace(/\f/g, ' // '))
  }
  waitIdle(h, timeout) { return this.drive((s) => !s.battle && !s.starter && !s.info.busy && !s.info.moving && s.info.scenes.includes('Overworld'), h, timeout) }

  /** Move a list/grid cursor in scene `where` ('UI' | 'Battle') to `idx` and press A. */
  async pick(idx, where = 'UI', grid = false) {
    for (let i = 0; i < Math.max(20, idx + 12); i++) {
      const s = await this.snap()
      const top = where === 'Battle' ? s.battle && s.battle.top : where === 'Evolution' ? s.evolution && s.evolution.top : s.ui && s.ui.top
      if (!top || typeof top.index !== 'number') { await sleep(40); continue }
      if (top.index === idx) {
        await sleep(this.fast ? 20 : 250)
        await this.press('A')
        return
      }
      if (grid) {
        const [r0, c0] = [Math.floor(top.index / 2), top.index % 2]
        const [r1, c1] = [Math.floor(idx / 2), idx % 2]
        await this.press(r1 !== r0 ? (r1 > r0 ? 'down' : 'up') : (c1 > c0 ? 'right' : 'left'))
      } else {
        await this.press(idx > top.index ? 'down' : 'up')
      }
      await sleep(this.fast ? 20 : 110)
    }
    throw new Error(`pick(${idx}) failed in ${where}`)
  }

  // ---------------------------------------------------------------- battle
  /** Default battle policy: strongest damaging move with PP. Override via handlers.battle. */
  async battleStep(s, H) {
    const b = s.battle
    if (H.battle) { const r = await H.battle(s, this); if (r === true) return }
    const top = b.top || {}
    if (b.phase === 'command' && top.cls === 'Grid2x2') {
      // 'even' lead (o.evenLead, Founder Theo's tip; progression.ts chooseLead): the weakest healthy LLMMON
      // leads; in a trainer battle a lead more than 2 levels behind the strongest swaps for it on the first
      // command, so both share the first foe's EXP without the catch taking a hit (wild battles too: a careful
      // player does not leave a fresh catch alone in the grass)
      const c0 = this.curBattle
      if (this.o.evenLead && c0 && !c0.evenChecked) {
        c0.evenChecked = true
        const me = b.me || {}
        // swap to the strongest LLMMON that can take a hit (INTEG-S4: at least 30% HP; it was half, so a strongest
        // at 40% left a fresh catch alone in front of a trainer, and the next send-outs were the other catches:
        // progression.ts swaps to the strongest whatever its HP, after healing when it is below 40%)
        const alive = s.party.map((m, i) => ({ m, i })).filter((x) => x.m.hp > 0 && (!x.m.max || x.m.hp >= x.m.max * 0.3))
        const strong = alive.reduce((a, x) => (!a || x.m.lv > a.m.lv ? x : a), null)
        if (c0.plan === 'win' && (b.kind === 'trainer' || b.kind === 'wild') && strong && strong.i !== me.partyIndex && (me.lv || 0) < strong.m.lv - 2 && !(b.disabled || []).includes('switch')) {
          c0.switchTrained = (c0.switchTrained || 0) + 1
          await this.pick(2, 'Battle', true)
          this.pendingParty = { index: strong.i }
          await sleep(80)
          return
        }
      }
      let plan = H.battleAction ? await H.battleAction(s, this) : this.defaultAction(s)
      // INTEG-S4: a compact action log per battle (result.json encounters[].actions; printed when a fight is lost)
      if (c0 && c0.actions) { const me = b.me || {}; const foe = b.foe || {}; c0.actions.push(`${me.name || me.id}:${me.lv}:${me.hp}/${me.maxHp} vs ${foe.name}:${foe.lv}:${foe.hp}/${foe.maxHp} pp${JSON.stringify((me.moves || []).map((m) => m.pp))} sc${JSON.stringify(((b.advice && b.advice.scores) || []).map((x) => Math.round(x)))} -> ${plan.action}${plan.move !== undefined ? ':' + ((me.moves || [])[plan.move] || {}).name : ''}${plan.item ? ':' + plan.item : ''}${plan.index !== undefined ? ':' + plan.index : ''}`) }
      // greyed-out commands (finale phase 3): a real player picks something else
      const CMD = { fight: 'fight', bag: 'bag', party: 'switch', run: 'run' }
      if (plan.action in CMD && (b.disabled || []).includes(CMD[plan.action]) && !(plan.action === 'bag' && /probe/i.test(plan.item || ''))) plan = { action: 'fight' }
      // free actions: SELECT (table / EVAL light) and L/R (temperature dial) on the command menu
      if (plan.action === 'select' || plan.action === 'eval' || plan.action === 'temp') {
        await this.press(plan.action === 'temp' ? (plan.dir === 'L' ? 'L' : 'R') : 'SELECT')
        // a free action closes the menu, plays its line and reopens it: wait for the fresh menu
        await sleep(this.fast ? 400 : 900)
        return
      }
      if (plan.action === 'fight') {
        await this.pick(0, 'Battle', true)
        // in ?fast=1 the A on FIGHT can land while the menu is still settling: if the move grid has not
        // opened, hand back to the drive loop (it re-reads the state and picks FIGHT again) instead of failing
        const s2 = await this.waitBattleTop('Grid2x2', 'moves', 2500).catch(() => null)
        if (!s2) { this.hiccups = (this.hiccups || 0) + 1; return }
        const mi = plan.move ?? bestMove(s2.battle)
        await this.pick(mi, 'Battle', true)
      } else if (plan.action === 'run') {
        await this.pick(3, 'Battle', true)
      } else if (plan.action === 'bag') {
        await this.pick(1, 'Battle', true)
        this.pendingBag = plan
      } else if (plan.action === 'party') {
        await this.pick(2, 'Battle', true)
        this.pendingParty = plan
      }
      await sleep(80)
      return
    }
    if (b.phase === 'moves' && top.cls === 'Grid2x2') {
      // the move grid opened after battleStep gave up waiting for it (see the FIGHT hiccup above)
      const plan = H.battleAction ? await H.battleAction(s, this) : this.defaultAction(s)
      await this.pick(plan.action === 'fight' && plan.move !== undefined ? plan.move : bestMove(b), 'Battle', true)
      await sleep(80)
      return
    }
    if ((b.phase === 'bag' || b.phase === 'bag-party') && top.cls) {
      await sleep(this.fast ? 40 : 400)
      const plan = this.pendingBag || {}
      if (b.phase === 'bag' && top.labels) {
        const want = top.labels.findIndex((l) => plan.item && l.toLowerCase().startsWith(plan.item.toLowerCase()))
        if (want >= 0) await this.pick(want, 'Battle')
        else await this.press('B')
      } else if (b.phase === 'bag-party' || top.cls === 'PartyScreen') {
        // medicine goes on the active mon unless the plan says otherwise (cursor starts on slot 0)
        const want = plan.target ?? (b.me && b.me.partyIndex) ?? 0
        if (typeof top.index === 'number' && top.index !== want) { await this.press(want > top.index ? 'down' : 'up'); await sleep(80); return }
        await this.press('A')
        await sleep(200)
        const s2 = await this.snap()
        if (s2.battle && s2.battle.top && s2.battle.top.cls === 'ListMenu') await this.press('A')
        this.pendingBag = null
      }
      return
    }
    if ((b.phase === 'party') && top.cls === 'PartyScreen') {
      const plan = this.pendingParty || {}
      // after a faint, a careful player sends the strongest one left ('even' lead), not the next in line
      const adv = b.advice
      const want = plan.index ?? (this.o.evenLead || this.o.careful ? (adv && adv.sendOut != null ? adv.sendOut : strongestAlive(s, top.index)) : firstAlive(s, top.index))
      if (top.index !== want) { await this.press(want > top.index ? 'down' : 'up'); return }
      await sleep(this.fast ? 40 : 400)
      await this.press('A')
      await sleep(200)
      const s2 = await this.snap()
      // party submenu (SWITCH / SUMMARY / CANCEL)
      if (s2.battle && s2.battle.top && s2.battle.top.cls === 'ListMenu') {
        const i = s2.battle.top.labels.findIndex((l) => /SWITCH|SHIFT|SEND/i.test(l))
        await this.pick(i >= 0 ? i : 0, 'Battle')
      }
      this.pendingParty = null
      return
    }
    const advLearn = (this.o.evenLead || this.o.careful) && b.advice && b.advice.learn
    if (top.cls === 'ListMenu' && /^learn/.test(b.phase)) {
      const ans = H.learn ? await H.learn(s) : advLearn || { forget: true }
      if (b.phase === 'learn-yesno') await this.pick(ans.forget ? 0 : 1, 'Battle')
      else if (b.phase === 'learn-stop') await this.pick(0, 'Battle')
      else await this.pick(0, 'Battle')
      return
    }
    if (top.cls === 'ForgetMoveScreen') {
      const ans = H.learn ? await H.learn(s) : advLearn || { slot: forgetSlot(top) }
      const slot = ans.slot ?? forgetSlot(top)
      if ((top.index ?? 0) !== slot) { await this.press(slot > top.index ? 'down' : 'up'); await sleep(80); return }
      await sleep(this.fast ? 40 : 600)
      await this.press('A')
      return
    }
    if (top.cls === 'ListMenu' && b.phase === 'nickname-yesno') {
      // Default: decline the nickname. H.nickname = 'NAME' (letters A-Z) types it on the NameEntryScreen.
      const nick = H.nickname ? await (typeof H.nickname === 'function' ? H.nickname(s) : H.nickname) : null
      await this.pick(nick ? 0 : 1, 'Battle')
      if (nick) {
        await this.waitBattleTop('NameEntryScreen', 'nickname')
        await sleep(this.fast ? 40 : 300)
        let cx = 0, cy = 0
        for (const ch of String(nick).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10)) {
          const i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(ch)
          const tx = i % 9, ty = Math.floor(i / 9)
          while (cy !== ty) { await this.press(ty > cy ? 'down' : 'up'); cy += ty > cy ? 1 : -1; await sleep(60) }
          while (cx !== tx) { await this.press(tx > cx ? 'right' : 'left'); cx += tx > cx ? 1 : -1; await sleep(60) }
          await this.press('A'); await sleep(80)
        }
        await this.press('START'); await sleep(120); await this.press('A')
      }
      return
    }
    if (top.cls === 'ListMenu') { // some other yes/no
      await sleep(this.fast ? 30 : 400)
      await this.press('A')
      return
    }
    if ((b.box === 'waiting' && b.phase !== 'command') || top.cls === 'WaitA' || b.phase === 'levelup') {
      if (b.text !== this.lastBattleText) {
        this.lastBattleText = b.text
        this.textLog('[battle] ' + b.text)
        if (H.onBattleText) await H.onBattleText(b.text, s)
        await sleep(this.fast ? 30 : Math.min(2200, 300 + (b.text || '').length * 22))
      } else await sleep(60)
      await this.press('A')
      return
    }
    await sleep(25)
  }
  /**
   * The evolution scene (after a battle or from an evolution item). Accepts by default;
   * handlers.evolve = 'cancel' (or a function(snap) → 'cancel'|'accept') presses B during the morph.
   */
  async evolutionStep(s, H) {
    const ev = s.evolution
    const top = ev.top || {}
    if (!this.curEvo || this.curEvo.from !== ev.from) {
      this.curEvo = { from: ev.from, to: ev.to, t0: Date.now() }
      console.log(`   [evolution] ${ev.from} -> ${ev.to}`)
    }
    if (ev.phase === 'morph') {
      const want = typeof H.evolve === 'function' ? await H.evolve(s) : H.evolve
      if (want === 'cancel' && !this.curEvo.cancelled) { this.curEvo.cancelled = true; await sleep(this.fast ? 50 : 900); await this.press('B') }
      else await sleep(40)
      return
    }
    if (top.cls === 'ListMenu' && /^learn/.test(ev.phase)) {
      const ans = H.learn ? await H.learn(s) : { forget: true }
      await this.pick(ev.phase === 'learn-yesno' ? (ans.forget ? 0 : 1) : 0, 'Evolution')
      return
    }
    if (top.cls === 'ForgetMoveScreen') {
      // INTEG-S4: forget the weakest move for a stronger one, as in battle (it used to press A on slot 0, the
      // first move, whatever it was); the last row (the new move) keeps the old four
      const ans = H.learn ? await H.learn(s) : null
      const slot = ans && ans.slot !== undefined ? ans.slot : forgetSlot(top)
      if ((top.index ?? 0) !== slot) { await this.press(slot > (top.index ?? 0) ? 'down' : 'up'); await sleep(80); return }
      await sleep(this.fast ? 40 : 500)
      await this.press('A')
      return
    }
    if (top.cls === 'ListMenu') { await sleep(this.fast ? 30 : 300); await this.press('A'); return }
    if (ev.box === 'waiting') {
      if (ev.text !== this.lastEvoText) {
        this.lastEvoText = ev.text
        this.textLog('[evolution] ' + ev.text)
        if (H.onEvolutionText) await H.onEvolutionText(ev.text, s)
        await sleep(this.fast ? 30 : Math.min(2200, 300 + (ev.text || '').length * 22))
      } else await sleep(60)
      await this.press('A')
      return
    }
    await sleep(25)
  }

  async waitBattleTop(cls, phase, timeout = 5000) {
    const t0 = Date.now()
    while (Date.now() - t0 < timeout) {
      const s = await this.snap()
      if (s.battle && s.battle.phase === phase && s.battle.top && s.battle.top.cls === cls) return s
      await sleep(30)
    }
    throw new Error('waitBattleTop ' + cls + ' ' + phase)
  }

  // ---------------------------------------------------------------- starter select
  async starterStep(s, H) {
    const st = s.starter
    const want = H.starterId || this.o.starter || 'glm'
    if (st.phase === 'browse') {
      const ids = ['claude_fable', 'gpt_5_5', 'glm']
      const wi = ids.indexOf(want)
      if (st.index !== wi) {
        if (H.onStarterBrowse) await H.onStarterBrowse(s)
        await sleep(this.fast ? 40 : 900)
        await this.press(wi > st.index ? 'right' : 'left')
        await sleep(this.fast ? 40 : 600)
        return
      }
      await sleep(this.fast ? 40 : 1200)
      await this.press('A')
      await sleep(150)
      return
    }
    if (st.phase === 'confirm') {
      const s2 = await this.snap()
      const top = s2.starter && s2.starter.phase === 'confirm'
      if (H.onStarterConfirm && !this.confirmShot) { this.confirmShot = true; await H.onStarterConfirm(s2) }
      await sleep(this.fast ? 40 : 800)
      // YES/NO menu lives on the starter scene's stack; YES is index 0 and the default
      await this.page.keyboard.press('z')
      await sleep(200)
      return top
    }
    await sleep(40)
  }

  // ---------------------------------------------------------------- walking
  blockersFn(s, map, extra = []) {
    const npcs = (s.info.npcs || []).filter((n) => !n.hidden)
    const items = map.objectsOfType('item').filter((o) => !o.props.hidden && !s.flags[o.props.flag || `item_${map.id}_${o.id}`])
    const props = map.objectsOfType('prop').filter((o) => {
      const p = o.props
      if (p.solid === false) return false
      if (p.hideIfFlag && s.flags[p.hideIfFlag]) return false
      if (p.showIfFlag && !s.flags[p.showIfFlag]) return false
      return true
    })
    return (x, y) => npcs.some((n) => n.x === x && n.y === y) || items.some((o) => o.tx === x && o.ty === y) ||
      props.some((o) => x >= o.tx && y >= o.ty && x < o.tx + o.tw && y < o.ty + o.th) || extra.some((e) => e.x === x && e.y === y)
  }

  /**
   * Walk to a tile (or to any tile satisfying goal) on the current map.
   * opts: run, grassCost (default 4: prefer paths outside grass), avoid (Set "x,y"), stopOnInterrupt
   */
  async walkTo(goal, opts = {}) {
    if (this.o.evenLead && this.partyDirty && !this.reordering) await this.leadWeakest()
    if (this.o.careful && this.hpDirty && !this.resting && !this.reordering && !this.recovering) await this.carefulTidy()
    const goalFn = typeof goal === 'function' ? goal : (x, y) => x === goal.x && y === goal.y
    const startMap = (await this.info()).map
    // back on a map where an earlier white-out happened (the segment found its own way back): it is recovered
    for (const w of this.whiteouts || []) if (w.map === startMap) w.recovered = true
    for (let attempt = 0; attempt < 60; attempt++) {
      let s = await this.snap()
      if (s.info.busy || s.battle || s.starter) {
        if (opts.stopOnInterrupt) return { interrupted: true, snap: s }
        s = await this.waitIdle()
        if (opts.onInterrupt) { const r = await opts.onInterrupt(s); if (r === 'stop') return { interrupted: true } }
        // careful: a fight on the way (a sight line) is tidied up after, not walked on from into the next one
        if (this.o.careful && this.hpDirty && !this.resting && !this.reordering && !this.recovering && (await this.info()).map === startMap) { await this.carefulTidy(); s = await this.snap() }
      }
      // a white-out on the way (wild grass, a sight line, a forced fight): walk back from the heal point and go on
      if (s.info.map !== startMap && (await this.recoverWhiteout(startMap))) continue
      if (s.info.map !== startMap) return { mapChanged: true, snap: s }
      if (goalFn(s.info.x, s.info.y)) return { ok: true, snap: s }
      const map = this.map(s.info.map)
      // opts.puzzle (FIX-CHAIN's trips back): the live puzzle solids (slid crates, closed doors) block too
      const extra = opts.puzzle ? [...(opts.extraBlock || []), ...(await this.puzzleSolids())] : opts.extraBlock
      const path = findPath(map, { x: s.info.x, y: s.info.y }, goalFn, {
        blocked: this.blockersFn(s, map, extra), grassCost: opts.grassCost ?? 4, avoid: opts.avoid, open: await this.puzzleOpen(), backprop: !!this.o.backprop,
      })
      if (!path) {
        // maybe an NPC blocks the only way: wait a bit
        if (attempt > (opts.maxAttempts ?? 8)) throw new Error(`no path on ${map.id} from ${s.info.x},${s.info.y}${process.env.PT_DEBUG || /^league_/.test(map.id) ? ` (npcs ${JSON.stringify((s.info.npcs || []).filter((n) => !n.hidden).map((n) => [n.id, n.x, n.y]))}; extra ${JSON.stringify((extra || []).slice(0, 12))})` : ''}`)
        await sleep(400)
        continue
      }
      // take the first straight run (hops alone)
      const first = path[0]
      let n = 1
      if (!first.hop) while (n < path.length && path[n].dir === first.dir && !path[n].hop && n < (opts.maxRun || 6)) n++
      const target = path[n - 1].to
      const res = await this.holdUntil(first.dir, target, opts.run && !map.props.indoor && s.flags.has_run)
      if (res !== 'ok' && process.env.PT_DEBUG) console.log('   walk', res, JSON.stringify({ at: [s.info.x, s.info.y], dir: first.dir, target, busy: s.info.busy }))
      if (res === 'stuck') this.stuck = (this.stuck || 0) + 1
      if (res === 'interrupted' && opts.stopOnInterrupt) return { interrupted: true }
    }
    throw new Error('walkTo: too many attempts')
  }

  /** Hold a direction until the player's logical tile equals target (or something interrupts). */
  async holdUntil(dir, target, run = false) {
    const k = KEY[dir]
    if (run) await this.page.keyboard.down('x')
    await this.page.keyboard.down(k)
    let result = 'ok'
    try {
      const t0 = Date.now()
      let last = null
      let lastMove = Date.now()
      for (;;) {
        const i = await this.page.evaluate(() => { const i = window.__llmmon.info(); return { x: i.x, y: i.y, map: i.map, busy: i.busy, moving: i.moving, b: window.__llmmon.game.scene.isActive('Battle') } })
        if (i.x === target.x && i.y === target.y) break
        if (i.b || i.map !== this.curMapHint) { /* fall through to checks */ }
        const pos = `${i.x},${i.y},${i.map}`
        if (pos !== last) { last = pos; lastMove = Date.now() }
        if (i.busy && !i.moving) { result = 'interrupted'; break }
        if (i.b) { result = 'interrupted'; break }
        if (Date.now() - lastMove > 900) { result = 'stuck'; break }
        if (Date.now() - t0 > 15000) { result = 'stuck'; break }
        await sleep(8)
      }
    } finally {
      await this.page.keyboard.up(k)
      if (run) await this.page.keyboard.up('x')
    }
    // let the current step finish
    await this.page.waitForFunction(() => !window.__llmmon.info().moving, null, { timeout: 5000 }).catch(() => {})
    return result
  }

  /** INTEG-S5: cells a live puzzle bridged (MERGE over water, filled gaps: Puzzle.ts S.over). Read-only. */
  puzzleOpen() {
    return this.page.evaluate(() => {
      const sc = window.__llmmon.game.scene.getScene('Overworld')
      const over = sc && sc.puzzle && sc.puzzle.S && sc.puzzle.S.over
      return over ? Object.keys(over) : []
    }).then((a) => new Set(a)).catch(() => new Set())
  }
  /** Cells held by solid puzzle objects right now (blocks where they slid to, closed doors). Read-only. */
  puzzleSolids() {
    return this.page.evaluate(() => {
      const sc = window.__llmmon.game.scene.getScene('Overworld')
      const p = sc && sc.puzzle
      if (!p || !p.ents) return []
      const out = []
      for (const e of p.ents) {
        if (e.gone) continue
        if (e.type === 'block' || e.type === 'boulder' || e.type === 'statue') out.push({ x: e.x, y: e.y })
        else if (e.type === 'door' && !e.open) for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) out.push({ x: e.x + i, y: e.y + j })
      }
      return out
    }).catch(() => [])
  }

  /**
   * FIX-CHAIN: after a white-out on `map` (a fight the run meant to win), walk back there from the heal point
   * (lib/travel.cjs) like a player would. True when back on `map`. A white-out counts once (run.cjs: a failed
   * "first try" check), never as a crash.
   */
  async recoverWhiteout(map) {
    if (this.recovering) return false
    const w = (this.whiteouts || []).filter((x) => !x.recovered && x.map === map).pop()
    if (!w) return false
    w.recovered = true
    const from = (await this.info()).map
    if (from === map) return true
    this.note('P2', `white-out on ${map} (${w.kind} ${w.foe}): walking back from ${from}`)
    this.recovering = true
    try { await require('./travel.cjs').travel(this, map, { puzzle: true }) } catch (e) { this.note('P2', `white-out: no way back to ${map}: ${e.message.slice(0, 80)}`) } finally { this.recovering = false }
    await this.waitIdle().catch(() => {})
    return (await this.info()).map === map
  }

  /**
   * FIX-CHAIN: a white-out that happened inside a script or a sight-line walk (holdUntil, interact) leaves the
   * caller on the heal point's map with a target on the map it lost on. When `has(map)` says the target is
   * there and not here, walk back first. False when there is nothing to recover.
   */
  async recoverIfAway(has) {
    if (this.recovering) return false
    const w = (this.whiteouts || []).filter((x) => !x.recovered).pop()
    if (!w) return false
    const cur = (await this.info()).map
    if (cur === w.map) { w.recovered = true; return false }
    let away = false
    try { away = has(this.map(w.map)) && !has(this.map(cur)) } catch { away = false }
    return away ? this.recoverWhiteout(w.map) : false
  }

  /**
   * FIX-CHAIN, o.careful: the sensible player between fights from the first route on (progression.ts patchUp /
   * the 'near' heal point): Patch whoever is below half (keeping one for a fight), and when someone has fainted
   * or the team is below 40% with nothing left in the bag, walk back to the heal point (a Model Center, Mom,
   * Nurse Rosa) a few maps away and back, instead of walking on into the grass.
   */
  /**
   * INTEG-S4: the strongest LLMMON's strongest attack is nearly out of PP (<= 3). A careful player heals at a Model
   * Center for that too: a Claude line whose only strong move is Extended Thinking, run dry over a gym's
   * back-to-back fights, was left with Warm Nudge against a Sp. Atk-dropping ELIZA (the sim heals PP at every heal
   * point, the autopilot's medicine between fights does not).
   */
  ppLow(s) {
    if (!s || !s.party || !s.party.length) return false
    const top = s.party.reduce((a, m) => (m.lv > a.lv ? m : a))
    if (!top.pp || !top.pow) return false
    let best = -1
    top.pow.forEach((p, i) => { if (p > 0 && (best < 0 || p > top.pow[best])) best = i })
    return best >= 0 && top.pp[best] <= 3
  }

  async carefulTidy() {
    this.hpDirty = false
    let s = await this.snap()
    if (s.battle || s.info.busy || !s.info.scenes.includes('Overworld') || !s.party.length || s.party.some((m) => !m.max)) return
    // someone below half, or the strongest (the one switch-training and the sweeper) below 60%
    const low = (q) => q.party.some((m) => m.hp > 0 && m.hp < m.max * 0.5) || (() => { const t = q.party.reduce((a, m) => (m.lv > a.lv ? m : a)); return t.hp > 0 && t.hp < t.max * 0.6 })()
    // (PP: only a Model Center restores it, so it counts for the trip below, not for medicine)
    const meds = (q) => ['patch', 'big_patch', 'max_patch'].reduce((a, id) => a + (q.bag[id] || 0), 0)
    const outdoor = !this.map(s.info.map).props.indoor
    // a rest on this very map (Route 101's angler by the pond): a careful player sits down when anyone is hurt
    const here = s.info.npcs.find((q) => !q.hidden && HEALERS.test(q.id) && Math.abs(q.x - s.info.x) + Math.abs(q.y - s.info.y) <= NEAR)
    if (here && s.party.some((m) => m.hp < m.max * 0.75) && (await this.healAtPoint(0))) return
    // a Model Center (or home) a map or two away heals for free and cures a status (context rot keeps biting):
    // a careful player walks there rather than spend Patches or carry the rot into the next sight line
    if (outdoor && (low(s) || this.ppLow(s) || s.party.some((m) => m.hp <= 0 || (m.hp > 0 && m.status))) && (await this.healAtPoint(2))) return
    s = await this.snap()
    // INTEG-S5: far from a Centre (the data centre), a Rate Reset when the strongest LLMMON's best move runs dry
    if (this.ppLow(s) && (s.bag.rate_reset || 0) > 0) {
      const ti = s.party.indexOf(s.party.reduce((a, m) => (m.lv > a.lv ? m : a)))
      this.resting = true
      const ok = await require('../segments/menu.cjs').useItemOn(this, { sleep, FAST: this.fast, label: 'Rate Reset', i: ti }).catch(async (e) => {
        this.note('P3', `careful: Rate Reset: ${e.message.slice(0, 80)}`)
        for (let k = 0; k < 8 && (await this.snap()).ui.top; k++) { await this.press('B'); await sleep(200) }
        return false
      })
      this.resting = false
      if (ok) this.note('INFO', `careful: a Rate Reset on ${s.party[ti].id} on ${s.info.map}`)
      s = await this.snap()
    }
    if (low(s) && meds(s) > 1) {
      this.resting = true
      const menu = require('../segments/menu.cjs')
      const n = await menu.useMedicine(this, { sleep, FAST: this.fast, min: 0.6, keep: 1 }).catch(async (e) => {
        this.note('P3', `careful: useMedicine: ${e.message.slice(0, 80)}`)
        for (let k = 0; k < 8 && (await this.snap()).ui.top; k++) { await this.press('B'); await sleep(200) }
        return 0
      })
      this.resting = false
      s = await this.snap()
      if (n) this.note('INFO', `careful: ${n} medicine between fights on ${s.info.map}`)
    }
    const hp = s.party.reduce((a, m) => a + Math.max(0, m.hp), 0) / s.party.reduce((a, m) => a + m.max, 0)
    // outdoors only: a gym or a dungeon has its own way out and back (and its puzzles), the segments handle those
    if ((s.party.some((m) => m.hp <= 0) || hp < 0.4) && outdoor) await this.healAtPoint()
    // INTEG-S4: indoors (a gym after its leader) nothing was done: look again on the next walk, so the team is not
    // carried out of the gym and into the next grass with three LLMMON fainted
    else if ((s.party.some((m) => m.hp <= 0) || hp < 0.4 || this.ppLow(s)) && !outdoor) this.hpDirty = true
  }

  /** Walk to the heal point (state.healPoint: a Model Center, home, Nurse Rosa), heal, and walk back. */
  async healAtPoint(maxHops = 4) {
    if (this.recovering || this.resting) return false
    const hp = await this.page.evaluate(() => ({ ...window.__llmmon.state.healPoint }))
    const at = await this.info()
    const from = at.map
    if (!hp.map) return false
    const T = require('./travel.cjs')
    // the nearest place that heals: the heal point, or a Model Center / home closer by (SoMa's, right past the
    // rival, rather than Mom's at the far end of Route 101): fewest maps, then the shortest walk to the first door
    let best = null
    // (a healer on this map only when it is a few steps away: past a one-way ledge it is not "here")
    const here = at.npcs.some((q) => !q.hidden && HEALERS.test(q.id) && Math.abs(q.x - at.x) + Math.abs(q.y - at.y) <= NEAR)
    for (const id of new Set([...(here ? [from] : []), hp.map, 'home_1f', 'center', 'menlo_center', 'pa_center', 'mv_center'])) {
      const r = id === from ? [] : T.route(this, from, id)
      if (!r || r.length > maxHops) continue
      let d = 0
      if (r.length && r[0].kind === 'warp') {
        const ws = this.map(from).objectsOfType('warp').filter((w) => w.props.toMap === r[0].to)
        d = Math.min(...ws.map((w) => Math.abs(w.tx - at.x) + Math.abs(w.ty - at.y)))
      }
      const score = r.length * 1000 + d
      if (!best || score < best.score) best = { id, score }
    }
    if (!best) return false
    hp.map = best.id
    this.recovering = true
    let healed = false
    try {
      await T.travel(this, hp.map, { puzzle: true })
      const s = await this.snap()
      const n = s.info.npcs.find((q) => !q.hidden && HEALERS.test(q.id))
      if (n) {
        await this.talkTo(n.id, { choice: async () => 0 })
        const a = await this.snap()
        healed = a.party.every((m) => m.hp >= m.max)
        this.note('INFO', `careful: back to the heal point (${hp.map}, ${n.id}) from ${from}: ${healed ? 'healed' : 'not healed'}`)
      }
      await T.travel(this, from, { puzzle: true })
    } catch (e) {
      this.note('P3', `careful: heal point trip ${from} -> ${hp.map}: ${e.message.slice(0, 80)}`)
      // INTEG-S6: a trip that broke off half way (a one-way room on the road) goes back to where it started
      if ((await this.info()).map !== from) await T.travel(this, from, { puzzle: true }).catch((e2) => this.note('P3', `careful: and back to ${from}: ${e2.message.slice(0, 60)}`))
    } finally { this.recovering = false }
    return healed
  }

  /**
   * 'even' lead: put the lowest-level healthy LLMMON first (START > LLMMON > SWITCH), like a player keeping
   * the team level. Only opens the menu when the order is wrong. Safe to call from any idle overworld state.
   */
  /** INTEG-S6: put the LLMMON of species `id` first (the League and the finale are fought starter-led, as the gates replay them). */
  async leadSpecies(id) {
    const s = await this.snap()
    const i = s.party.findIndex((m) => m.id === id && m.hp > 0)
    if (i > 0) await this.leadWeakest(i)
  }

  async leadWeakest(force = -1) {
    this.partyDirty = false
    let s = await this.snap()
    if (s.battle || s.info.busy || !s.info.scenes.includes('Overworld') || s.party.length < 2) return
    const alive = s.party.map((m, i) => ({ m, i })).filter((x) => x.m.hp > 0)
    if (!alive.length) return
    const weak = force > 0 ? { m: s.party[force], i: force } : alive.reduce((a, x) => (x.m.lv < a.m.lv ? x : a))
    if (force <= 0 && (weak.i === 0 || (s.party[0].hp > 0 && s.party[0].lv <= weak.m.lv))) return
    this.reordering = true
    try {
      const menu = require('../segments/menu.cjs')
      s = await menu.openStart(this)
      await this.pick(s.ui.top.labels.indexOf('LLMMON'), 'UI')
      await menu.waitTop(this, (t) => t.cls === 'PartyScreen')
      await sleep(this.fast ? 120 : 400)
      for (let k = 0; k < weak.i; k++) { await this.press('down'); await sleep(this.fast ? 60 : 120) }
      await this.press('A')
      s = await menu.waitTop(this, (t) => t.cls === 'ListMenu' && t.labels.includes('SWITCH'))
      await this.pick(s.ui.top.labels.indexOf('SWITCH'), 'UI')
      await sleep(this.fast ? 120 : 300)
      for (let k = 0; k < weak.i; k++) { await this.press('up'); await sleep(this.fast ? 60 : 120) }
      await this.press('A')
      await sleep(this.fast ? 200 : 500)
      for (let k = 0; k < 6; k++) {
        const t = (await this.snap()).ui.top
        if (!t) break
        await this.press('B')
        await sleep(this.fast ? 120 : 250)
      }
      await this.waitIdle()
      const after = (await this.snap()).party
      this.reorders = (this.reorders || 0) + 1
      if (after[0].lv !== weak.m.lv) this.note('P3', `even lead: reorder did not take (${after.map((m) => m.id + ':' + m.lv).join(' ')})`)
    } catch (e) {
      this.note('P3', `even lead: reorder failed: ${e.message.split('\n')[0].slice(0, 80)}`)
      for (let k = 0; k < 6 && (await this.snap()).ui.top; k++) { await this.press('B'); await sleep(200) }
    } finally { this.reordering = false }
  }

  /** Face a direction (tap = turn only). */
  async face(dir) {
    for (let i = 0; i < 4; i++) {
      const inf = await this.info()
      if (inf.facing === dir) return true
      await this.tap(dir)
      await sleep(60)
    }
    return (await this.info()).facing === dir
  }

  /** Stand next to tile (tx,ty) (or across a counter) and face it. Returns the facing dir. */
  async approach(tx, ty, opts = {}) {
    for (let tries = 0; tries < 8; tries++) {
      const s = await this.snap()
      const map = this.map(s.info.map)
      const stands = []
      for (const [d, [dx, dy]] of Object.entries(DIRS)) {
        // stand at (tx-dx, ty-dy) facing d
        const sx = tx - dx
        const sy = ty - dy
        stands.push({ x: sx, y: sy, face: d })
        if (map.tileAt(sx, sy).counter) stands.push({ x: sx - dx, y: sy - dy, face: d })
      }
      const ok = stands.filter((p) => map.inBounds(p.x, p.y) && (!map.isSolid(p.x, p.y)) && !map.objectAt('warp', p.x, p.y) && !(map.tileAt(p.x, p.y).ledge) && (!opts.faces || opts.faces.includes(p.face)))
      if (!ok.length) return null
      const goal = (x, y) => ok.some((p) => p.x === x && p.y === y)
      const r = await this.walkTo(goal, opts)
      if (r.interrupted || r.mapChanged) return null
      const inf = await this.info()
      const st = ok.find((p) => p.x === inf.x && p.y === inf.y)
      if (!st) continue
      if (opts.recheck) { const t = await opts.recheck(); if (t && (t.x !== tx || t.y !== ty)) { tx = t.x; ty = t.y; continue } }
      await this.face(st.face)
      return st.face
    }
    return null
  }

  /** Talk to an NPC by id (follows wanderers). Returns the texts shown. */
  async talkTo(id, h = {}) {
    for (let tries = 0; tries < 6; tries++) {
      const s = await this.snap()
      const n = s.info.npcs.find((q) => q.id === id)
      if ((!n || n.hidden) && (await this.recoverIfAway((m) => m.objectsOfType('npc').some((o) => o.props.id === id)))) continue
      if (!n || n.hidden) throw new Error(`npc ${id} not present on ${s.info.map}`)
      const f = await this.approach(n.x, n.y, { ...h.walk })
      if (!f) continue
      // still there?
      const s2 = await this.snap()
      const n2 = s2.info.npcs.find((q) => q.id === id)
      const [dx, dy] = DIRS[f]
      const map = this.map(s2.info.map)
      let fx = s2.info.x + dx
      let fy = s2.info.y + dy
      if (map.tileAt(fx, fy).counter) { fx += dx; fy += dy }
      if (!n2 || n2.x !== fx || n2.y !== fy) continue
      return this.interact(h)
    }
    throw new Error('talkTo failed: ' + id)
  }
  async readAt(x, y, h = {}) {
    await this.recoverIfAway((m) => ['sign', 'item', 'npc'].some((t) => m.objectAt(t, x, y)))
    // signs: stand below and face up when possible (genre rule; some signs only read from below)
    let f = null
    try { f = await this.approach(x, y, { ...(h.walk || {}), faces: ['up'], maxAttempts: 3 }) } catch { f = null }
    if (!f) f = await this.approach(x, y, h.walk || {})
    if (!f) throw new Error(`cannot approach ${x},${y}`)
    return this.interact(h)
  }
  async interact(h = {}) {
    const before = (this.texts || []).length
    await sleep(this.fast ? 20 : 200)
    await this.press('A')
    // wait for something to happen
    const t0 = Date.now()
    while (Date.now() - t0 < 1500) {
      const s = await this.snap()
      if (s.info.busy || s.battle) break
      await sleep(30)
    }
    if (h.onOpen) await h.onOpen()
    // a conversation can hold a whole leader fight (well over 3 minutes at reading speed): the drive's
    // no-progress guard catches real hangs, so the wall-clock limit here is generous
    await this.waitIdle(h, h.timeout ?? 20 * 60 * 1000)
    return (this.texts || []).slice(before).map((x) => x.t)
  }

  /** Read every distinct sign script on the current map once (first tile that reads). */
  async readAllSigns(h = {}, skip = []) {
    const map = this.map((await this.info()).map)
    const done = new Set(skip)
    for (const o of map.objectsOfType('sign')) {
      const key = o.props.script || o.props.text
      if (done.has(key)) continue
      const before = (this.texts || []).length
      try { await this.readAt(o.tx, o.ty, h) } catch (e) { continue }
      if ((this.texts || []).length > before) done.add(key)
    }
    return [...done]
  }

  /** Walk onto a warp tile (door / stairs / exit mat) and wait for the new map. */
  async takeWarp(match, opts = {}) {
    const s = await this.snap()
    const map = this.map(s.info.map)
    const warps = map.objectsOfType('warp').filter((w) => (typeof match === 'function' ? match(w) : w.props.toMap === match))
    if (!warps.length) throw new Error('no warp ' + match + ' on ' + map.id)
    const goal = (x, y) => warps.some((w) => x >= w.tx && y >= w.ty && x < w.tx + w.tw && y < w.ty + w.th)
    if (goal(s.info.x, s.info.y)) {
      // already standing on the warp (e.g. respawned on the exit mat): warps fire on stepping ONTO them,
      // so walk into it (exit mats: press down) or step off and back on
      await this.press('down', 400)
      await this.page.waitForFunction((m) => window.__llmmon.info().map !== m, map.id, { timeout: 2500 }).catch(() => {})
      if ((await this.info()).map === map.id) {
        await this.walkTo((x, y) => !goal(x, y), { ...opts })
      }
    }
    if ((await this.info()).map !== map.id) return this.waitIdle(opts)
    const r = await this.walkTo(goal, { ...opts, stopOnInterrupt: false })
    if (!r.mapChanged) {
      // standing on the arrival tile of a warp — step off and back
      await this.page.waitForFunction((m) => window.__llmmon.info().map !== m, map.id, { timeout: 5000 }).catch(() => {})
    }
    const s2 = await this.waitIdle(opts)
    return s2
  }
}

/** NPCs who heal the team when talked to (YES): the Model Center nurses, Mom, Nurse Rosa, Route 101's angler. */
const HEALERS = /(^|_)nurse$|^mom$|^rt_elder$|^vs6_attendant_f$/ // (INTEG-S6: the League attendant on the plaza rests teams)
/** How far (tiles) a healer on the same map may be for a careful player to walk over. */
const NEAR = 12

function bestMove(b) {
  const moves = (b.me && b.me.moves) || []
  let bi = 0
  let bp = -1
  moves.forEach((m, i) => { const p = (m.pp > 0 ? (m.power || 0) : -1); if (p > bp) { bp = p; bi = i } })
  return bi
}
function strongestAlive(s, cur) {
  const act = s.battle && s.battle.me && s.battle.me.partyIndex
  let bi = -1
  s.party.forEach((m, i) => { if (m.hp > 0 && i !== act && (bi < 0 || m.lv > s.party[bi].lv)) bi = i })
  return bi < 0 ? cur : bi
}
function firstAlive(s, cur) { const i = s.party.findIndex((m, k) => k !== 0 && m.hp > 0); return i < 0 ? cur : i }
function summ(s) { return { info: { ...s.info, npcs: undefined }, ui: s.ui, battle: s.battle && { ...s.battle, me: undefined, foe: undefined }, starter: s.starter, title: s.title } }

module.exports = { Game, serve, sleep, KEY, OPP, bestMove, summ, PROBE }
