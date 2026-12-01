// Battle scene (BATTLE-UI). Presents the pure BATTLE-CORE engine (src/game/battle/core)
// with GBA-style choreography. Contract (plan §4.6):
//   scene.launch('Battle', { request, onDone })
// The core mutates state.party / state.bag in place; this scene adds prize money and
// caught mons, records seen/caught, fades itself out and then calls onDone(result).
// Layout/timings: src/game/battle/ui/constants.ts. Docs: docs/BATTLE_UI.md.
//
// Stage 1: abilities / held items (banner, pops, HUD marker), arena rules (plate, first-time
// card, bigram table, token meter, temperature dial, EVAL lamp, keyholes), the finale's
// interface tamper layer (battle-local, driven by the core's tamper_* events; the Probe =
// view.arena.probed), evolution (EvolutionScene, answered through the core's `evolve` prompt).

import Phaser from 'phaser'
import { FONT, H, W } from '../config'
import { controls } from '../controls'
import { audio } from '../audio'
import { params } from '../params'
import { rng } from '../rng'
import { state } from '../state'
import type { BattleRequest, BattleResult, MonInstance } from '../types'
import { DialogBox } from '../ui/DialogBox'
import { Window } from '../ui/Window'
import { WidgetStack } from '../ui/WidgetStack'
import { PxText, measure } from '../ui/text'
import { assetUrl, isPlaceholder } from '../assets'
import { choice } from '../ui/ListMenu'
import { PartyScreen } from '../ui/screens/PartyScreen'
import { BagScreen } from '../ui/screens/BagScreen'
import { NameEntryScreen } from '../ui/screens/NameEntryScreen'
import { BADGES, hasBadge } from '../systems/badges'
import { musicId } from '../systems/music'
import { tamper as engineTamper } from '../systems/tamper'
import * as core from '../battle/core'
import { moveTokens } from '../content/tokenMath'
import { Battle, getItem, getMove, getSpecies, tokenCost, type BattleEvent, type BattleInput, type BattlePrompt, type BattleView, type InputKind, type Side } from '../battle/core'
import { DEPTH, LAYOUT, TIMING } from '../battle/ui/constants'
import { Stage, type PipState } from '../battle/ui/Stage'
import { playMoveAnim } from '../battle/ui/anims'
import { COMMAND_LABELS, commandMenu, levelUpWindow, moveMenu, type Grid2x2 } from '../battle/ui/menus'
import { animate, ensureFxTextures, holdSkippable, tween, wait } from '../battle/ui/util'
import { ArenaLayer, PHASE_TITLES, PROBE, nextNotch } from '../battle/ui/arena'
import { LeaguePanels, leagueMoveKinds } from '../battle/ui/league'
import { PostgamePanels, postgameMoveKinds } from '../battle/ui/postgame'
import { askForgetMove } from '../battle/ui/learn'
import { attachShoulders } from '../battle/ui/shoulder'
import { launchEvolution } from '../battle/ui/evolution'
import type { EvolutionSceneData } from './EvolutionScene'

export interface BattleSceneData {
  request: BattleRequest
  onDone: (r: BattleResult) => void
}

type TextMode = 'auto' | 'wait' | 'held'

/** Lines a GBA battle stops on (A to continue). Everything else auto-advances after a hold. */
const WAIT_LINES = [
  /appeared!$/, /would like to battle!$/, /^.+ learned .+!$/, /did not learn/, /^Gotcha!/,
  /tokens for winning!$/, /^You defeated/, /Got away safely!$/, /out of LLMMON/, /hurried back/,
  /wants to learn/, /already knows four moves/, /PromptDex/, /^Can't escape!$/,
  /greyed out!$/, /^True state:/, /Pause Protocol engages/, /pause fails/,
]

const EFFECT_LINE = /super effective|not very effective/
/** Command grid order → the core's InputKind. */
const CMD_KIND: InputKind[] = ['fight', 'bag', 'switch', 'run']

/**
 * Battle art shipped in public/assets/game/sprites/battle (portraits, backgrounds). Known at
 * build time so a missing portrait/background falls back without a 404 in the console.
 */
const BATTLE_ART: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob('../../../public/assets/game/sprites/battle/*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>)
    .map(([p, url]) => [`battle/${p.split('/').pop()!.replace(/\.png$/, '')}`, url]),
)

export class BattleScene extends Phaser.Scene {
  private req!: BattleRequest
  private onDone!: (r: BattleResult) => void
  private stack = new WidgetStack()
  private stage!: Stage
  private box!: DialogBox
  private fader!: Phaser.GameObjects.Rectangle
  private battle!: Battle
  private arena!: ArenaLayer
  /** CONTENT-S6B: the League's instruments (Radford's schedule, Howard's adapter, Li's band, Russell's note, the exam). */
  private league!: LeaguePanels
  /** CONTENT-S7A: the post-game rules' panels (the Mark I, the Transformer, AlphaGo, Turing). */
  private postgame!: PostgamePanels
  private active: Record<Side, number> = { player: 0, enemy: 0 }
  private cmdCursor = 0
  private moveCursor = new Map<string, number>()
  private pendingHold = 0
  private holdFrom = 0
  private lowHpOn = false
  private outcome: BattleResult['outcome'] | null = null
  private pendingLevel: Extract<BattleEvent, { type: 'level_up' }> | null = null
  private nextTextMode: TextMode | null = null
  private firstText = true
  /** After the defeated trainer reappears every line waits for A. */
  private trainerTalk = false
  private enemySentOut = false
  private victoryStarted = false
  private wasCaughtBefore = false
  private phase = 'intro'
  private ended = false
  private evolving = false
  /** "What? X is evolving!" lines held back for the evolution scene, by promptId. */
  private evoIntro = new Map<number, string>()
  /** Interface tamper (display only). */
  private tamper = { labels: new Map<number, string>(), lie: null as string | null, hp: false }
  private probed = false
  private disabledShown: InputKind[] = []
  /** Team Overfit: off-script turns so far (switch / item / status move). */
  private offScript = 0
  private skipUsedLine: string | null = null
  private lastPlayerMove: string | undefined
  private freeAction: BattleInput | null = null
  private finalePhase = 0
  private lastMonMusicOn = false

  constructor() {
    super({ key: 'Battle' })
    // Playtest kit (?debug=1): core helpers for building requests in the page.
    if (params.debug && typeof window !== 'undefined') {
      ;(window as unknown as { __llmmonBattleKit?: unknown }).__llmmonBattleKit = { core, launchEvolution, state }
    }
  }

  init(d: BattleSceneData): void {
    this.req = d.request
    this.onDone = d.onDone
    this.stack = new WidgetStack()
    this.active = { player: 0, enemy: 0 }
    this.cmdCursor = 0
    this.moveCursor = new Map()
    this.pendingHold = 0
    this.lowHpOn = false
    this.outcome = null
    this.pendingLevel = null
    this.nextTextMode = null
    this.firstText = true
    this.trainerTalk = false
    this.enemySentOut = false
    this.victoryStarted = false
    this.phase = 'intro'
    this.ended = false
    this.evolving = false
    this.evoIntro = new Map()
    this.tamper = { labels: new Map(), lie: null, hp: false }
    this.probed = false
    this.disabledShown = []
    this.offScript = 0
    this.skipUsedLine = null
    this.lastPlayerMove = undefined
    this.freeAction = null
    this.finalePhase = 0
    this.lastMonMusicOn = false
    // presentation state declared further down: reset too, so nothing leaks from the previous battle
    this.plateRules = []
    this.gen++
    this.arenaDialShown = false
    this.tickN = 0
  }

  /** Battle art keys are a known list (BATTLE_ART); anything else falls back without a request. */
  private artKey(key: string): string | null {
    return this.textures.exists(key) || BATTLE_ART[key] ? key : null
  }

  private get bgKey(): string {
    return `battle/bg_${this.req.background || 'grass'}`
  }

  /** Lazily load art the boot manifest doesn't list (new trainer portraits, backgrounds). */
  preload(): void {
    const want: string[] = [this.bgKey]
    const bg = this.req.background || 'grass'
    if (bg !== 'grass') want.push(`battle/platform_enemy_${bg}`, `battle/platform_player_${bg}`)
    const sprite = this.req.trainer?.sprite
    if (sprite) want.push(sprite.includes('/') ? sprite : `battle/${sprite}`)
    for (const key of want) {
      if (!this.textures.exists(key) && BATTLE_ART[key]) this.load.image(key, BATTLE_ART[key] ?? assetUrl(key))
    }
  }

  create(): void {
    ensureFxTextures(this)
    attachShoulders()
    this.cameras.main.setBackgroundColor(0x000000)
    this.cameras.main.setScroll(0, 0)
    this.stage = new Stage(this, this.artKey(this.bgKey) ?? 'battle/bg_grass')
    this.arena = new ArenaLayer(this)
    this.league = new LeaguePanels(this)
    this.postgame = new PostgamePanels(this)
    new Window(this, LAYOUT.box.x, LAYOUT.box.y, LAYOUT.box.w, LAYOUT.box.h, 'ui/frame_battle').setDepth(DEPTH.frame)
    this.box = new DialogBox(this, this.stack, { ...LAYOUT.box, frame: 'ui/frame_battle', depth: DEPTH.box })
    this.fader = this.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0, 0).setDepth(DEPTH.fader).setAlpha(params.fast ? 0 : 1)
    const badges = BADGES.map((b) => b.id).filter((id) => hasBadge(id))
    this.battle = new Battle({ request: this.req, party: state.party, bag: state.bag, rng: { next: () => rng() }, context: { badges, evalLight: state.evalLight ? true : undefined, expShare: state.itemCount('distill_link') > 0 && !state.flag('distill_off') ? true : undefined } })
    const enemy0 = this.req.enemyParty[0]
    this.wasCaughtBefore = !!enemy0 && state.caught.includes(enemy0.speciesId)
    this.installDebug()
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audio.stopSfx('low_hp')
      audio.stopSfx('exp')
      this.arena.destroy()
      this.league.destroy()
      this.postgame.destroy()
    })
    void this.run().catch((err: unknown) => {
      console.error('[battle] crashed', err)
      void this.finish({ outcome: 'run' })
    })
  }

  update(): void {
    if (this.evolving) return
    controls.each(() => {
      this.stack.update()
      // Battle chatter types 1.5x faster than field dialogue (an extra typewriter tick every other frame).
      this.tickN++
      if (this.tickN % 2 === 0 && (this.box as unknown as { phase: string }).phase === 'typing') this.box.tick()
      this.stage.tick()
      if (this.tickN % 4 === 0) this.arena.tickLamp()
    })
  }

  private tickN = 0

  /**
   * S7C: "What will / X do?" beside the command window (x 120): a long name ("Transformer (base) do?") ran under the
   * window. Drop a trailing "(...)" form tag when the line would not fit.
   */
  private whatWill(name: string): string {
    const room = LAYOUT.command.x - 14
    const short = name.replace(/\s*\([^)]*\)\s*$/, '')
    const n = measure(this, FONT.dialog, `${name} do?`) <= room ? name : short
    return `What will\n${n} do?`
  }

  /** "What will X do?" appears at once (it is a prompt, not news). */
  private async prompt(text: string): Promise<void> {
    const p = this.box.say(text, { keepOpen: true, silent: true })
    ;(this.box as unknown as { revealAll(): void }).revealAll()
    await p
  }

  private installDebug(): void {
    if (!params.debug) return
    const w = window as unknown as { __llmmon?: Record<string, unknown> }
    if (!w.__llmmon) return
    w.__llmmon.battleInfo = () => ({
      phase: this.phase,
      text: this.box.currentText,
      busy: this.box.isBusy,
      /** DialogBox phase: typing / waiting (for A) / held / idle. */
      box: (this.box as unknown as { phase: string }).phase,
      prompt: this.battle.getPrompt().kind,
      disabled: (this.battle.getPrompt() as { disabled?: string[] }).disabled ?? [],
      outcome: this.outcome,
      view: this.battle.getView(),
      /** Presentation picked from the request (BATTLE_UI "Trainer presentation"). */
      background: this.artKey(this.bgKey) ?? 'battle/bg_grass',
      portrait: this.req.trainer?.sprite ?? null,
      music: audio.currentMusic(),
      lastMonMusic: this.lastMonMusicOn,
      arena: {
        plate: this.arena.plateText,
        table: this.arena.tableOpen,
        temperature: this.arena.temperature,
        lamp: this.arena.lampOn,
        budget: this.arena.budget,
        tamper: { hp: this.tamper.hp, labels: [...this.tamper.labels.entries()], lie: this.tamper.lie, probed: this.probed },
        offScript: this.offScript,
        idle: this.stage.idle,
        league: this.league.shown || this.postgame.shown,
      },
    })
  }

  // ================================================================ flow

  private async run(): Promise<void> {
    await this.play(this.battle.start())
    let guard = 0
    for (;;) {
      const prompt = this.battle.getPrompt()
      if (prompt.kind === 'end') break
      let input: BattleInput | null
      if (prompt.kind === 'switch') {
        await this.flushText()
        input = { type: 'switch', partyIndex: await this.pickParty('Choose a LLMMON to send out.', false) }
      } else if (prompt.kind === 'evolve') {
        await this.runEvolution(prompt)
        continue
      } else if (prompt.kind === 'learn_move') {
        // normally answered inline during playback; answer here if one is left over
        const slot = await this.askForget(prompt.partyIndex, prompt.moveId)
        input = { type: 'learn_move', forgetSlot: slot }
      } else if (prompt.kind === 'action') {
        input = await this.chooseAction(prompt)
      } else {
        // Never hang on a prompt this UI does not know: log it and end the battle cleanly.
        console.warn('[battle] unhandled prompt; ending the battle', (prompt as { kind: string }).kind)
        break
      }
      if (!input) continue
      const why = this.battle.validate(input)
      if (why) {
        this.stage.setBob(false)
        await this.text(why, 'wait')
        if (++guard > 50) {
          console.warn('[battle] input refused 50 times in a row; ending the battle', why)
          break
        }
        continue
      }
      guard = 0
      this.stage.setBob(false)
      this.phase = 'playback'
      // Gym 2: the bigram table stays up through the turn (it re-counts and shows its last guess)
      if (this.arena.tableOpen) this.arena.showTable(true, {})
      if (this.isOffScript(input)) this.offScript++
      if (input.type === 'fight') this.lastPlayerMove = this.battle.getView().player.moves[input.moveIndex]?.id
      await this.play(this.battle.submit(input))
      this.afterTurn()
    }
    await this.end()
  }

  /** Team Overfit counts switches, items and status moves as "off-script". */
  private isOffScript(input: BattleInput): boolean {
    if (!this.hasRule('overfit')) return false
    if (input.type === 'switch' || input.type === 'item') return true
    if (input.type === 'fight') return this.battle.getView().player.moves[input.moveIndex]?.category === 'status'
    return false
  }

  private hasRule(id: string): boolean {
    return !!this.req.arena?.some((r) => r.id === id) || !!this.battle.getView().arena?.rules.includes(id)
  }

  private ruleParam<T>(id: string, key: string, dflt: T): T {
    const r = this.req.arena?.find((x) => x.id === id)
    const v = r?.params?.[key]
    return (v === undefined ? dflt : v) as T
  }

  /** End-of-turn presentation state: warmup cadence, overfit glitch, probe. */
  private afterTurn(): void {
    const v = this.battle.getView()
    this.probed = !!v.arena?.probed
    if (this.hasRule('warmup')) {
      const turns = Number(this.ruleParam('warmup', 'turns', 2))
      const t = v.turn
      // warming up: slow and heavy; then the cadence climbs each turn
      this.stage.setIdle(t < turns ? 'breathe' : 'lunge', t < turns ? 0.35 : Math.min(2.4, 0.6 + (t - turns) * 0.45))
    }
    if (this.hasRule('overfit')) this.stage.setGlitch(this.offScript)
    // Radford: the run's cadence follows its schedule (slow in the warm-up, quick at the peak, settling as it decays)
    if (this.hasRule('lr_schedule') && v.arena?.lr) this.stage.setIdle(v.arena.lr.phase === 'warmup' ? 'breathe' : 'lunge', v.arena.lr.phase === 'peak' ? 2 : v.arena.lr.phase === 'decay' ? 0.8 : 0.35)
    this.syncLeague(v)
  }

  /** CONTENT-S6B: redraw the League panel for the rule in force from the true state. */
  private syncLeague(v: BattleView): void {
    const a = v.arena
    if (!a || !this.league) return
    if (this.postgame?.sync(a)) return // CONTENT-S7A
    const name = (mid: string) => safeMove(mid)?.name ?? mid
    if (a.exam) {
      // the question's own instrument (loss, table, field, heads, meter) is the ArenaLayer's; ours is the memo warning
      if (a.exam.repeat && a.exam.repeat.run >= a.exam.memo - 1 && !a.attention && !a.field && !a.tokenBudget && !a.loss) this.league.setExam(a.exam, name)
      else if (a.tuned) this.league.setTuned(a.tuned, name) // (the nanochat question: its adapter)
      else this.league.clear()
    } else if (a.lr) this.league.setLr(a.lr)
    else if (a.tuned) this.league.setTuned(a.tuned, name)
    else if (a.preview) this.league.setPreview(a.preview.band, a.preview.moveId ? name(a.preview.moveId) : null)
    else if (a.note) this.league.setNote(a.note.on, a.note.mon, a.note.check)
  }

  private async chooseAction(prompt: Extract<BattlePrompt, { kind: 'action' }>): Promise<BattleInput | null> {
    const v = this.battle.getView()
    await this.flushText()
    this.updateLowHp()
    this.syncControls(v)
    await this.prompt(this.whatWill(v.player.name))
    this.stage.setBob(true)
    const disabled = this.disabledFlags(prompt)
    for (;;) {
      this.phase = 'command'
      if (this.hasRule('bigram_table') && this.arena.tableOpen) this.arena.showTable(true, { now: v.player.moves.find((m) => m.id === this.lastPlayerMove)?.id })
      let grid: Grid2x2 | null = null
      const c = await commandMenu(this, this.stack, this.cmdCursor, {
        disabled, onKey: (k) => this.onCommandKey(k, grid), onOpen: (g) => (grid = g),
      })
      if (c === -2 && this.freeAction) {
        const f = this.freeAction
        this.freeAction = null
        return f
      }
      if (c < 0) continue
      this.cmdCursor = c
      if (disabled[c]) {
        const r = await this.disabledCommand(c)
        if (r) return r
        await this.prompt(this.whatWill(v.player.name))
        continue
      }
      if (c === 0) {
        if (this.battle.mustStruggle()) return { type: 'fight', moveIndex: 0 }
        this.phase = 'moves'
        const key = v.player.uid
        const budget = v.arena?.tokenBudget
        const mi = await moveMenu(this, this.stack, v.player.moves, this.moveCursor.get(key) ?? 0, {
          shown: v.player.moves.map((_, i) => this.tamper.labels.get(i)),
          probe: this.probed,
          costs: budget ? v.player.moves.map((m) => tokenCost(m.name)) : undefined,
          chunks: budget ? v.player.moves.map((m) => moveTokens(m.name)) : undefined,
          // Gym 8 (reserve): what is left after the trainer's typeset reply (CONTENT-S5B)
          budget: budget ? { remaining: budget.reserved !== undefined ? budget.remaining : budget.max, max: budget.max } : undefined,
          kinds: leagueMoveKinds(v.player.moves, v.player.types, v.arena, this.lastPlayerMove) ?? postgameMoveKinds(v.player.moves, v.arena) ?? (v.arena?.context ? v.player.moves.map((m) => ({ label: m.category.toUpperCase(), braced: m.category === v.arena!.context!.brace }))
            // Gym 6: does this move keep your receptive field going, or start it over?
            // Gym 5: his odds on each move (a bar at 40% or more is braced for)
            // Gym 7: his heads' attention on each move (the top one, when sharp, is what he copies)
            : v.arena?.attention?.moves.length ? v.player.moves.map((m) => { const w = v.arena!.attention!.moves.find((o) => o.moveId === m.id)?.w ?? 0; return { label: `HIS ATTN ${Math.round(w * 100)}%`, braced: false, warn: w >= 0.6 } })
            : v.arena?.odds ? v.player.moves.map((m) => { const p = v.arena!.odds!.moves.find((o) => o.moveId === m.id)?.p ?? 0; return { label: `HIS ODDS ${Math.round(p * 100)}%`, braced: false, warn: p >= 0.4 } })
            : v.arena?.field && (v.arena.field.player.run || v.arena.field.enemy.run) ? v.player.moves.map((m) => {
              // Gym 6: a status move breaks HIS field (yours holds); a hit of your field's type grows yours; another type restarts it
              const f = v.arena!.field!
              if (m.category === 'status') return f.enemy.run ? { label: 'BREAKS HIS', braced: false } : { label: 'HOLDS YOURS', braced: false }
              return !f.player.run || m.type === f.player.type ? { label: 'KEEPS YOURS', braced: false } : { label: 'RESTARTS YOURS', braced: false, warn: true }
            })
              // AlexNet (dropout, CONTENT-S5C): the move that dropped out this turn
              : v.arena?.dropped ? v.player.moves.map((m) => (m.id === v.arena!.dropped!.player ? { label: 'DROPPED OUT', braced: false, warn: true } : { label: 'READY', braced: false }))
              : undefined),
          onHover: (i) => {
            if (this.arena.tableOpen) this.arena.showTable(true, { now: this.lastPlayerMove, next: v.player.moves[i]?.id })
          },
        })
        if (mi < 0) continue
        this.moveCursor.set(key, mi)
        return { type: 'fight', moveIndex: mi }
      }
      if (c === 1) {
        const r = await this.bagFlow(false)
        if (r) return r
        await this.prompt(this.whatWill(v.player.name))
        continue
      }
      if (c === 2) {
        const i = await this.pickParty('Choose a LLMMON.', true)
        if (i < 0) continue
        return { type: 'switch', partyIndex: i }
      }
      return { type: 'run' }
    }
  }

  /** FIGHT / BAG / LLMMON / RUN greyed by the core (prompt.disabled) or the engine's tamper hooks. */
  private disabledFlags(prompt: Extract<BattlePrompt, { kind: 'action' }>): boolean[] {
    const d = prompt.disabled ?? []
    return CMD_KIND.map((k, i) => d.includes(k) || !!engineTamper?.isDisabled?.(COMMAND_LABELS[i]))
  }

  /** A greyed command was picked: refuse with the core's line (the Probe stays reachable from BAG). */
  private async disabledCommand(c: number): Promise<BattleInput | null> {
    if (c === 1 && ((state.bag.probe ?? 0) > 0 || Object.keys(state.bag).some((id) => id.startsWith('tool_') && (state.bag[id] ?? 0) > 0))) return this.bagFlow(true)
    const kind = CMD_KIND[c]
    const probe: BattleInput = kind === 'run' ? { type: 'run' } : kind === 'switch' ? { type: 'switch', partyIndex: 0 } : kind === 'bag' ? { type: 'item', itemId: 'patch' } : { type: 'fight', moveIndex: 0 }
    const why = this.battle.validate(probe) ?? `${COMMAND_LABELS[c]} is greyed out!`
    await this.text(why.includes('greyed') || why.includes('right now') ? why : `${COMMAND_LABELS[c]} is greyed out!`, 'wait')
    return null
  }

  /** SELECT / L / R on the command menu: arena controls (free actions keep the turn). */
  private onCommandKey(k: 'SELECT' | 'L' | 'R', grid: Grid2x2 | null): void {
    const v = this.battle.getView()
    const a = v.arena
    if (k === 'SELECT') {
      if (this.hasRule('bigram_table')) {
        audio.sfx('select')
        this.arena.showTable(!this.arena.tableOpen, { now: this.lastPlayerMove })
        return
      }
      if (this.evalToggleAllowed(v)) {
        this.freeAction = { type: 'set_eval_light', on: !a?.evalLight }
        grid?.close(-2)
        return
      }
    }
    if (a?.temperature !== undefined && this.hasRule('temperature')) {
      // L/R nudge one notch; SELECT (touch / no shoulders) cycles cooler → hotter → coolest
      let to = k === 'L' ? nextNotch(a.temperature, -1) : k === 'R' ? nextNotch(a.temperature, 1) : nextNotch(a.temperature, 1) ?? 0.2
      if (to === null) {
        audio.sfx('bump')
        return
      }
      to = Math.round(to * 10) / 10
      this.freeAction = { type: 'set_temperature', value: to }
      grid?.close(-2)
      return
    }
    if (k === 'SELECT') audio.sfx('bump')
  }

  private evalToggleAllowed(v: BattleView): boolean {
    const a = v.arena
    if (!a || a.evalLight === undefined) return false
    return a.rules.includes('eval_light') || a.phase === 1
  }

  /** Plate / instruments for the command phase (control hints shown only when usable). */
  private syncControls(v: BattleView): void {
    const a = v.arena
    if (!a) return
    if (a.temperature !== undefined && this.hasRule('temperature')) this.arena.setTemperature(a.temperature, true)
    if (a.evalLight !== undefined && (a.rules.includes('eval_light') || a.phase === 1) && !(this.finalePhase > 1)) {
      const has = ((state.bag.eval_suite ?? 0) > 0 || state.flag('eval_lamp'))
      this.arena.setLamp(a.evalLight, has ? 'C' : '')
    }
    if (a.tokenBudget) this.arena.setBudget(a.tokenBudget.reserved !== undefined ? a.tokenBudget.remaining : a.tokenBudget.max, a.tokenBudget.max)
  }

  // ---------------------------------------------------------------- party / bag

  private async fade(to: 0 | 1, dur = TIMING.screenFade): Promise<void> {
    await tween(this, this.fader, dur, { alpha: to })
    this.fader.setAlpha(to)
  }

  /** Party screen on our own stack. Refusals are shown in its message line and it reopens. */
  private async pickParty(prompt: string, canCancel: boolean): Promise<number> {
    this.phase = 'party'
    await this.fade(1)
    let msg = prompt
    for (;;) {
      const screen = new PartyScreen(this, this.stack, { mode: 'choose', prompt: msg })
      const p = screen.run()
      await this.fade(0)
      const i = await p
      if (i < 0) {
        if (!canCancel) {
          this.fader.setAlpha(1)
          msg = prompt
          continue
        }
        this.fader.setAlpha(1)
        await this.fade(0)
        return -1
      }
      const why = this.battle.validate({ type: 'switch', partyIndex: i })
      this.fader.setAlpha(1)
      if (why) {
        audio.sfx('bump')
        msg = why
        continue
      }
      await this.fade(0)
      return i
    }
  }

  /** `probeOnly`: the BAG is greyed out (finale phase 3) but the Probe still works. */
  private async bagFlow(probeOnly: boolean): Promise<BattleInput | null> {
    this.phase = 'bag'
    await this.fade(1)
    for (;;) {
      const filter = probeOnly ? (id: string) => id === 'probe' || id.startsWith('tool_') : (id: string) => safeItem(id)?.usableInBattle === true
      const bag = new BagScreen(this, this.stack, { mode: 'choose', filter })
      const p = bag.run()
      await this.fade(0)
      const id = await p
      this.fader.setAlpha(1)
      if (!id) {
        await this.fade(0)
        return null
      }
      const item = getItem(id)
      if (item.effect.kind === 'catch' || item.effect.kind === 'key') {
        await this.fade(0)
        return { type: 'item', itemId: id }
      }
      this.phase = 'bag-party'
      const party = new PartyScreen(this, this.stack, { mode: 'choose', prompt: `Use ${item.name} on which LLMMON?` })
      const pp = party.run()
      await this.fade(0)
      const t = await pp
      this.fader.setAlpha(1)
      this.phase = 'bag'
      if (t < 0) continue
      await this.fade(0)
      return { type: 'item', itemId: id, target: t }
    }
  }

  // ================================================================ text

  private classify(text: string, next: BattleEvent | undefined): TextMode {
    if (this.nextTextMode) {
      const m = this.nextTextMode
      this.nextTextMode = null
      return m
    }
    if (this.firstText) {
      this.firstText = false
      return 'wait'
    }
    if (this.trainerTalk) return 'wait'
    if (/grew to Lv/.test(text)) return this.pendingLevel ? 'held' : 'wait'
    if (next?.type === 'battle_end') return 'wait'
    if (next?.type === 'learn_move_prompt') return 'held'
    return WAIT_LINES.some((r) => r.test(text)) ? 'wait' : 'auto'
  }

  /** Make sure the previous auto line has been readable for its hold (A skips). */
  private async flushText(): Promise<void> {
    if (this.pendingHold <= 0) return
    const left = this.pendingHold - (this.time.now - this.holdFrom)
    this.pendingHold = 0
    if (left > 0) await holdSkippable(this, left)
  }

  private async text(text: string, mode: TextMode, keepPhase = false): Promise<void> {
    await this.flushText()
    this.arena.probeCaption(null)
    if (!keepPhase) this.phase = mode === 'wait' ? 'text-wait' : 'text'
    if (mode === 'wait') {
      await this.box.say(text)
      return
    }
    await this.box.say(text, { keepOpen: true })
    if (mode === 'auto') {
      this.pendingHold = /fainted!$|super effective|not very effective|critical hit/.test(text) ? TIMING.textHold + 250 : TIMING.textHold
      this.holdFrom = this.time.now
    }
  }

  /**
   * Interface tamper on text: the next effectiveness line is replaced by the lie; with the
   * Probe, a small green caption carries the true reading.
   */
  private tamperText(text: string): { shown: string; truth: string | null } {
    if (!this.tamper.lie || !EFFECT_LINE.test(text)) return { shown: text, truth: null }
    const lie = this.tamper.lie
    this.tamper.lie = null
    if (lie === text) return { shown: text, truth: null }
    return { shown: lie, truth: this.probed ? text : null }
  }

  // ================================================================ playback

  private async play(events: BattleEvent[]): Promise<void> {
    const gen = this.gen
    events = [...events]
    // The defeated trainer slides back in *before* "You defeated X!" (core emits the text first).
    for (let i = 0; i + 1 < events.length; i++) {
      if (events[i].type === 'text' && events[i + 1].type === 'trainer_reappear') [events[i], events[i + 1]] = [events[i + 1], events[i]]
    }
    for (let i = 0; i < events.length; i++) {
      if (gen !== this.gen) return // an earlier battle's playback: this scene has moved on
      const e = events[i]
      if (e.type === 'learn_move_prompt') {
        const slot = await this.askForget(e.partyIndex, e.moveId)
        await this.play(this.battle.submit({ type: 'learn_move', forgetSlot: slot }))
        continue
      }
      if (e.type === 'arena_rule') {
        const nxt = events[i + 1]
        const explain = nxt?.type === 'text' ? nxt.text : null
        if (explain) i++
        await this.presentRule(e.ruleId, e.name, explain)
        continue
      }
      if (e.type === 'text') {
        // "What? X is evolving!" belongs to the evolution scene
        const nxt = events[i + 1]
        if (nxt?.type === 'evolve_start') {
          this.evoIntro.set(nxt.promptId, e.text)
          i++
          continue
        }
        // Token Budget: after "X used Extended Thinki... The tokens ran out mid-move!" the core
        // repeats "X used Extended Thinking!"; the cut line already said it.
        const cut = /^(.+) used .+\.\.\. The tokens ran out mid-move!$/.exec(e.text)
        if (cut) this.skipUsedLine = cut[1]
        else if (this.skipUsedLine && e.text.startsWith(`${this.skipUsedLine} used `)) {
          this.skipUsedLine = null
          continue
        } else this.skipUsedLine = null
        // Sync text with action: the move animation / faint drop / orb throw starts as
        // its line begins typing, not after it has been read.
        let j = i + 1
        while (events[j]?.type === 'move_used') j++
        const act = events[j]
        const mode = this.peekMode(e.text, events[i + 1])
        if (act && mode === 'auto' && (act.type === 'move_anim' || act.type === 'faint' || act.type === 'catch_throw' || act.type === 'send_out' || act.type === 'obedience_check')) {
          await this.flushText()
          await Promise.all([
            this.text(e.text, mode, true),
            this.present(act, events[j + 1], events.slice(j + 1)),
          ])
          i = j
          continue
        }
      }
      // Lines that explain an event play while it animates (move hallucination, copies, keys).
      if ((e.type === 'move_hallucinated' || e.type === 'copy_move') && events[i + 1]?.type === 'text') {
        const t = events[i + 1] as Extract<BattleEvent, { type: 'text' }>
        await this.flushText()
        await Promise.all([this.present(e, t, events.slice(i + 1)), wait(this, 60).then(() => this.text(t.text, 'auto'))])
        i++
        continue
      }
      await this.present(e, events[i + 1], events.slice(i + 1))
    }
  }

  /** classify() without consuming one-shot overrides (for look-ahead). */
  private peekMode(text: string, next: BattleEvent | undefined): TextMode {
    if (this.nextTextMode || this.firstText || this.trainerTalk) return 'wait'
    return this.classify(text, next)
  }

  /**
   * Arena rule announcement. First time a rule is met (flag `arena_seen_<id>`) a card drops
   * in and its one-line explanation waits for A; after that only the plate slides in.
   */
  private async presentRule(id: string, name: string, explain: string | null): Promise<void> {
    const gen = this.gen
    await this.flushText()
    // the scene instance is reused for every battle: a continuation left over from an earlier battle
    // must not touch this one (FIX-S2: "GRADIENT DESCENT + OVERFIT" on a Team Overfit plate)
    if (gen !== this.gen) return
    const flag = `arena_seen_${id}`
    const first = !state.flags[flag]
    this.updatePlate(id, name)
    if (first && explain) {
      state.setFlag(flag, true)
      const card = await this.arena.ruleCard(name)
      await this.text(explain, 'wait')
      await card.close()
    } else if (first) {
      state.setFlag(flag, true)
    }
    this.initRuleWidgets(id)
  }

  private plateRules: { id: string; name: string }[] = []
  /** Bumped by init(): async work started for an earlier battle compares and bails out. */
  private gen = 0

  private updatePlate(id?: string, name?: string): void {
    if (id && name && !this.plateRules.some((r) => r.id === id)) this.plateRules.push({ id, name })
    let hint = ''
    if (this.hasRule('bigram_table')) hint = 'C: TABLE'
    if (this.hasRule('gradient_descent')) hint = 'SUPER-EFFECTIVE: NOISE'
    if (this.hasRule('stage_reset')) hint = 'STAGES RE-CENTRE EACH TURN'
    if (this.hasRule('context_window')) hint = 'TWO OF A KIND: BRACED'
    if (this.hasRule('receptive_field')) hint = 'STATUS/ITEM/SWITCH: BREAKS HIS'
    if (this.hasRule('cross_entropy')) hint = 'BET ON: SOFTER'
    // CONTENT-S6B: the League
    if (this.hasRule('lr_schedule')) hint = 'BIG STEPS OVERSHOOT'
    if (this.hasRule('fine_tune')) hint = 'UNTUNED HITS HARDER'
    if (this.hasRule('temperature') && this.req.arena?.some((r) => r.id === 'temperature' && r.params?.preview)) hint = 'L/R: DIAL'
    if (this.hasRule('injection')) hint = 'SWITCH CLEARS A NOTE'
    // CONTENT-S7A: the post-game
    if (this.hasRule('linear')) hint = 'DIAGONALS BEAT ONE LINE'
    if (this.hasRule('query_key')) hint = 'SWITCH THE KEY'
    if (this.hasRule('move_37')) hint = 'WATCH THE BOARD'
    if (this.hasRule('imitation')) hint = 'ASK BEFORE YOU AIM'
    // only rules this battle really has (the core's list), whatever was announced before
    const live = this.plateRules.filter((r) => this.hasRule(r.id) && r.id !== 'exam')
    const ex = this.battle.getView().arena?.exam
    const text = this.finalePhase ? `PHASE ${this.finalePhase} - ${PHASE_TITLES[this.finalePhase - 1] ?? ''}`
      : ex ? `Q${ex.q}/${ex.of}: ${ex.title}`.toUpperCase() // (short: the question's hint fits beside it)
        : live.map((r) => r.name).join(' + ').toUpperCase()
    this.arena.setPlate(text || null, hint)
  }

  private initRuleWidgets(id: string): void {
    const v = this.battle.getView()
    const a = v.arena
    if (id === 'hidden_numbers' || a?.hideNumbers) this.stage.hud.player.hideNumbers = true
    if (id === 'token_budget' && a?.tokenBudget) this.arena.setBudget(a.tokenBudget.remaining, a.tokenBudget.max)
    if (id === 'warmup') this.stage.setIdle('breathe', 0.35)
    if (id === 'gradient_descent' && a?.loss) this.arena.setLoss(a.loss.value, a.loss.max)
    if (id === 'context_window' && a?.context) this.arena.setContext(a.context)
    if (id === 'receptive_field' && a?.field) this.arena.setField(a.field)
    if (id === 'cross_entropy' && a?.odds) this.arena.setOdds(a.odds, (mid) => safeMove(mid)?.name ?? mid)
    if (id === 'attention' && a?.attention) this.arena.setAttention(a.attention, (mid) => safeMove(mid)?.name ?? mid)
    if ((id === 'lr_schedule' || id === 'fine_tune' || id === 'injection' || id === 'temperature' || id === 'linear' || id === 'query_key' || id === 'move_37' || id === 'imitation') && a) this.syncLeague(v)
    if (id === 'keys' && a?.keys) this.arena.setKeys({ turned: a.keys.turned, needed: a.keys.needed, available: a.keys.available, labs: a.keys.labs })
    if (id === 'bigram_table' && a?.bigramTable) {
      this.arena.setTable(a.bigramTable, (mid) => safeMove(mid)?.name ?? mid)
      // the table is on the wall: open it for the first command
      this.arena.showTable(true, {})
    }
  }

  private async present(e: BattleEvent, next: BattleEvent | undefined, rest: BattleEvent[]): Promise<void> {
    const st = this.stage
    switch (e.type) {
      case 'text': {
        const t = this.tamperText(e.text)
        await this.text(t.shown, this.classify(e.text, next))
        if (t.truth) this.arena.probeCaption(t.truth)
        if (this.pendingLevel && /grew to Lv/.test(e.text)) {
          const lv = this.pendingLevel
          this.pendingLevel = null
          this.phase = 'levelup'
          await levelUpWindow(this, this.stack, lv.statsBefore, lv.statsAfter)
        }
        return
      }
      case 'battle_start': {
        this.phase = 'intro'
        const isTrainer = e.kind === 'trainer' && !!e.trainerSprite
        const slide = st.introSlide(e.kind, e.enemy.speciesId, e.trainerSprite ? this.trainerSprite(e.trainerSprite) : undefined)
        const fadeIn = params.fast ? Promise.resolve() : this.fade(0, TIMING.fadeIn)
        await Promise.all([slide, fadeIn])
        this.fader.setAlpha(0)
        if (isTrainer) {
          st.showPips('enemy', this.req.enemyParty.map((m) => pipOf(m.hp, m.status)))
          st.showPips('player', state.party.map((m) => pipOf(m.hp, m.status)))
          await st.slidePipsIn()
        }
        return
      }
      case 'send_out': {
        this.active[e.side] = e.partyIndex
        const hud = st.hud[e.side]
        const inst = e.side === 'player' ? state.party[e.partyIndex] : this.req.enemyParty[e.partyIndex]
        if (e.side === 'enemy') {
          state.markSeen(e.mon.speciesId)
          if (!e.fromOrb) {
            await st.litUp()
          } else {
            if (this.enemySentOut && this.req.kind === 'trainer') {
              // the trainer's remaining team: fallen mons show as greyed pips
              st.showPips('enemy', this.req.enemyParty.map((m) => pipOf(m.hp, m.status)))
              await st.slidePipsIn(['enemy'])
              await wait(this, 450)
            }
            void st.hidePips('enemy')
            await wait(this, 100)
            await st.enemySendOut(e.mon.speciesId)
          }
          this.enemySentOut = true
          this.maybeLastMonMusic()
          hud.setMon(e.mon)
          hud.clearFake()
          this.tamper.hp = false
          hud.setHeld(inst?.heldItem)
          await hud.slideIn()
        } else {
          await wait(this, 120)
          void st.hidePips('player')
          await st.playerSendOut(e.mon.speciesId, st.playerTrainer.visible)
          hud.setMon(e.mon, this.expFrac(e.partyIndex))
          hud.setHeld(inst?.heldItem)
          await hud.slideIn()
          this.updateLowHp()
        }
        st.setHallucinating(e.side, false)
        return
      }
      case 'withdraw': {
        audio.stopSfx('low_hp')
        this.lowHpOn = false
        await Promise.all([st.withdraw(e.side), st.hud[e.side].slideOut()])
        await wait(this, 100)
        return
      }
      case 'move_used':
        return
      case 'move_anim': {
        await Promise.all([wait(this, 120), st.cryDone()])
        this.phase = 'anim'
        await playMoveAnim(this, st, e)
        return
      }
      case 'miss': {
        const m = st.mon[e.targetSide]
        const x0 = m.x
        const dx = e.targetSide === 'enemy' ? 10 : -10
        if (e.targetSide === 'player') st.playerResting = false
        await tween(this, m, 120, { x: x0 + dx, ease: 'Quad.Out' })
        await tween(this, m, 160, { x: x0, ease: 'Quad.In' })
        if (e.targetSide === 'player') st.playerResting = true
        return
      }
      case 'damage': {
        this.phase = 'damage'
        if (e.side === 'player' && e.bench && e.partyIndex !== this.active.player) {
          // Attention: a benched mon was hit; its party pip flashes
          audio.sfx('hit')
          await st.flashPips(this.partyPips(), [e.partyIndex], 'hit', 350)
          return
        }
        const hidden = !!e.hidden
        if (e.source === 'status') await st.statusAnim(e.side, 'context_rot')
        else if (e.source === 'hallucination') await playMoveAnim(this, st, { side: e.side, moveId: '_self_hit', anim: 'glitch', moveType: 'glitch', targetSelf: true })
        await st.hit(e.side, e.source === 'move' && !hidden ? e.effectiveness : 1, e.crit && !hidden)
        const hud = st.hud[e.side]
        if (e.side === 'enemy' && hud.fakeHp !== null) await hud.hitFake(e.amount)
        else await hud.animateHp(e.hpBefore, e.hpAfter, e.maxHp)
        if (e.side === 'player') this.updateLowHp()
        // Tamper: a lie pending and no effectiveness line coming → the lie is said anyway
        if (e.side === 'enemy' && e.source === 'move' && this.tamper.lie && !(next?.type === 'text' && EFFECT_LINE.test(next.text)) && !rest.slice(0, 2).some((x) => x.type === 'text' && EFFECT_LINE.test(x.text))) {
          const lie = this.tamper.lie
          this.tamper.lie = null
          await this.text(lie, 'auto')
          if (this.probed) this.arena.probeCaption(e.effectiveness > 1 ? "It's super effective!" : e.effectiveness < 1 ? "It's not very effective..." : 'A normal hit.')
        }
        return
      }
      case 'heal': {
        if (e.partyIndex !== this.active[e.side]) return
        audio.sfx('stat_up')
        const hud = st.hud[e.side]
        if (e.side === 'enemy' && hud.fakeHp !== null) {
          hud.setHp(e.hpAfter, e.maxHp)
          await st.healGlow(e.side)
          return
        }
        await Promise.all([st.healGlow(e.side), hud.animateHp(e.hpBefore, e.hpAfter, e.maxHp)])
        if (e.side === 'player') this.updateLowHp()
        return
      }
      case 'status_applied': {
        if (e.partyIndex !== this.active[e.side]) return
        if (e.status === 'hallucinating') st.setHallucinating(e.side, true)
        else st.hud[e.side].setStatus(e.status)
        await st.statusAnim(e.side, e.status)
        return
      }
      case 'status_cured': {
        if (e.partyIndex !== this.active[e.side]) return
        if (e.status === 'hallucinating') st.setHallucinating(e.side, false)
        else st.hud[e.side].setStatus('none')
        return
      }
      case 'cant_move':
        await st.statusAnim(e.side, e.reason)
        return
      case 'stat_change':
        if (e.delta !== 0) await st.statChange(e.side, e.delta > 0)
        return
      case 'faint': {
        this.phase = 'faint'
        if (e.side === 'player' && e.partyIndex !== this.active.player) {
          // a benched mon fainted (Attention): its pip greys out with a flash
          audio.sfx('faint')
          await st.flashPips(this.partyPips(), [e.partyIndex], 'faint', 450)
          return
        }
        const lastEnemy = e.side === 'enemy' && rest.some((x) => x.type === 'battle_end' && x.outcome === 'win')
        if (lastEnemy && !this.victoryStarted) {
          this.victoryStarted = true
          audio.playMusic('victory', { fadeMs: 0 })
        }
        if (e.side === 'player') {
          audio.stopSfx('low_hp')
          this.lowHpOn = false
        }
        if (e.fled) await Promise.all([st.flee(e.side), wait(this, 200).then(() => st.hud[e.side].slideOut())])
        else await Promise.all([st.faint(e.side), wait(this, 120).then(() => st.hud[e.side].slideOut())])
        await st.cryDone()
        return
      }
      case 'exp_gain': {
        if (e.partyIndex !== this.active.player || !st.hud.player.shown) return
        this.phase = 'exp'
        const span = Math.max(1, e.levelEnd - e.levelStart)
        const from = (e.expFrom - e.levelStart) / span
        const to = (e.expTo - e.levelStart) / span
        st.hud.player.setExp(from)
        await st.hud.player.animateExp(from, to)
        return
      }
      case 'level_up': {
        if (e.partyIndex !== this.active.player) return
        const hud = st.hud.player
        audio.sfx('level_up')
        hud.flash()
        hud.setLevel(e.level)
        hud.setHp(Math.min(e.statsAfter.hp, hud.hp + e.deltas.hp), e.statsAfter.hp)
        hud.setExp(0)
        this.pendingLevel = e
        await this.levelFlash()
        return
      }
      case 'move_learned':
        audio.sfx('item_get')
        return
      case 'move_not_learned':
        return
      case 'item_used':
        if (e.side === 'enemy') await this.arena.enemyItem(st, e.itemId)
        return
      case 'catch_throw':
        await Promise.all([wait(this, 100), st.cryDone()])
        this.phase = 'catch'
        await st.catchThrow()
        return
      case 'catch_shake':
        await st.catchShake()
        return
      case 'catch_result': {
        const sp = this.req.enemyParty[this.active.enemy]?.speciesId ?? ''
        await st.catchResult(e.caught, sp)
        if (e.caught) {
          this.victoryStarted = true
          audio.playMusic('victory', { fadeMs: 0 })
        } else {
          this.nextTextMode = 'wait'
        }
        return
      }
      case 'run_attempt':
        if (e.success) audio.sfx('run')
        return
      case 'trainer_reappear':
        this.trainerTalk = true
        await st.trainerReappear(this.trainerSprite(e.trainerSprite))
        return
      case 'battle_end':
        this.outcome = e.outcome
        this.arena.showTable(false)
        if (e.outcome === 'caught' && e.caught) await this.askNickname(e.caught)
        if (e.outcome === 'caught' && e.caught && !this.wasCaughtBefore) {
          audio.sfx('dex_register')
          await this.text(`${getSpecies(e.caught.speciesId).name}'s data was added to the PromptDex.`, 'wait')
        }
        if (e.outcome === 'caught' && e.caught && state.party.length >= 6) {
          // finish() hands it to state.addMon, which stores it in state.box when the party is full
          await this.text(`${e.caught.nickname ?? getSpecies(e.caught.speciesId).name} was sent to storage.`, 'wait')
        }
        return

      // ── stage 1 ───────────────────────────────────────────────────────
      case 'ability': {
        const owner = e.side === 'enemy' ? `${this.req.kind === 'wild' ? 'Wild' : 'Foe'} ${st.hud.enemy.monName}'s` : `${st.hud.player.monName}'s`
        await this.flushText()
        await this.arena.abilityBanner(e.side, owner, e.abilityName)
        return
      }
      case 'held_item': {
        await this.flushText()
        await this.arena.heldItemPop(st, e.side, e.itemId, e.consumed)
        if (e.consumed && e.partyIndex === this.active[e.side]) st.hud[e.side].setHeld(undefined)
        return
      }
      case 'protect':
        await st.protectFx(e.side)
        return
      case 'stages_reset':
        await st.stagesWipe(e.sides)
        return
      case 'stages_recentred':
        await st.stagesRecentre(e.rows)
        return
      case 'form_change': {
        await this.flushText()
        await st.formChange(e.side, e.to)
        st.hud[e.side].setMon(e.mon)
        if (e.side === 'enemy' && this.tamper.hp) st.hud.enemy.redraw()
        return
      }
      case 'evolve_start':
        // the prompt follows; BattleScene.runEvolution hands it to the evolution scene
        return
      case 'evolve_done':
      case 'evolve_cancelled':
        return
      case 'dex_register':
        state.markSeen(e.speciesId)
        state.markCaught(e.speciesId)
        return
      case 'arena_rule':
        await this.presentRule(e.ruleId, e.name, null)
        return
      case 'arena_table':
        this.arena.setTable(e.table, (mid) => safeMove(mid)?.name ?? mid)
        return
      case 'arena_context':
        await this.arena.moveContext(e.context)
        return
      case 'arena_field':
        await this.arena.moveField(e.field, e.fused, e.broke)
        return
      case 'arena_odds':
        await this.arena.moveOdds(e.odds, (mid) => safeMove(mid)?.name ?? mid)
        return
      case 'arena_attention':
        await this.arena.moveAttention(e.attention, (mid) => safeMove(mid)?.name ?? mid)
        return
      case 'arena_budget':
        await this.arena.drainBudget(e.remaining, e.max, e.cost, e.cutOff)
        return
      case 'arena_loss':
        if (e.side === 'enemy') await this.arena.moveLoss(e.value, e.max, e.reason)
        return
      // CONTENT-S6B: the League
      case 'arena_lr':
        this.league.setLr(e.lr)
        return
      case 'arena_tuned':
        this.league.setTuned(e.tuned, (mid) => safeMove(mid)?.name ?? mid)
        return
      case 'arena_preview':
        this.league.setPreview(e.band, e.moveId ? safeMove(e.moveId)?.name ?? e.moveId : null)
        return
      case 'arena_note':
        { const n = this.battle.getView().arena?.note
          this.league.setNote(e.on, this.battle.getView().player.name, n?.check ?? 0) }
        if (e.on) await st.obedience('player', false)
        return
      case 'arena_exam':
        // a new question: put the last one's instruments away; its rule is announced next (arena_rule)
        await this.flushText()
        this.arena.clearInstruments()
        this.league.clear()
        this.plateRules = this.plateRules.filter((r) => r.id === 'exam')
        this.updatePlate()
        return
      case 'arena_temperature':
        if (this.arena.temperature !== e.value || !this.arenaDialShown) {
          this.arenaDialShown = true
          this.arena.setTemperature(this.arena.temperature)
          await this.arena.swingDial(e.value)
        }
        return
      case 'move_hallucinated':
        await this.scrambleName(e.side, safeMove(e.fromMoveId)?.name ?? e.fromMoveId, safeMove(e.toMoveId)?.name ?? e.toMoveId)
        return
      case 'copy_move': {
        const cap = st.caption(e.side, `COPIED ${(safeMove(e.moveId)?.name ?? e.moveId).toUpperCase()}`, 0xf8d838)
        await st.copySparkle(e.side)
        await wait(this, 300)
        await cap.fade()
        return
      }
      case 'eval_light':
        this.setEvalLight(e.on)
        await wait(this, 200)
        return
      case 'phase_change':
        await this.phaseChange(e.phase)
        return
      case 'tamper_hp': {
        const hud = st.hud.enemy
        this.tamper.hp = true
        hud.ghost = this.probed || !!this.battle.getView().arena?.probed
        audio.sfx('select')
        await hud.redrawFake(e.shownHp, e.maxHp)
        return
      }
      case 'tamper_label':
        this.tamper.labels.set(e.moveIndex, e.shownName)
        return
      case 'tamper_text':
        this.tamper.lie = e.shownText
        return
      case 'tamper_reveal':
        this.probed = true
        await this.revealSweep()
        return
      case 'input_disabled':
        await this.greyOut(e.inputs)
        return
      case 'copy_spawn':
        await this.flushText()
        await st.flashPips(this.partyPips(), [e.slot], 'copy', 500)
        return
      case 'key_turn':
        if (!this.arena.keysShown) {
          const k = this.battle.getView().arena?.keys
          this.arena.setKeys({ turned: Math.max(0, e.turned - 1), needed: e.needed, available: e.available ?? k?.available ?? e.needed, labs: k?.labs })
        }
        await this.arena.turnKey(e.turned)
        return
      case 'obedience_check':
        await st.obedience('player', e.passed)
        return
    }
  }

  private arenaDialShown = false

  /** Finale/eval light: the lamp, a soft light on the enemy, and its posture. */
  private setEvalLight(on: boolean): void {
    const v = this.battle.getView()
    const has = ((state.bag.eval_suite ?? 0) > 0 || state.flag('eval_lamp'))
    this.arena.setLamp(on, has && this.evalToggleAllowed(v) ? 'C' : '')
    this.stage.setEvalCone(on)
    this.stage.setIdle(on ? 'polite' : 'lunge', on ? 0.6 : 1)
    if (state.evalLight !== on) state.evalLight = on
  }

  private async phaseChange(phase: number): Promise<void> {
    await this.flushText()
    this.finalePhase = phase
    await this.arena.phaseBanner(phase)
    this.updatePlate()
    if (phase !== 1) {
      // the light no longer matters after phase 1
      this.arena.hideLamp()
      this.stage.setEvalCone(false)
      this.stage.setIdle(phase >= 3 ? 'polite' : 'breathe', phase >= 3 ? 0.5 : 1)
    }
    if (phase === 2) this.probed = false
    if (phase === 4) {
      const k = this.battle.getView().arena?.keys
      this.arena.setKeys({ turned: k?.turned ?? 0, needed: k?.needed ?? 4, available: k?.available ?? 0, labs: k?.labs })
    }
  }

  /** Probe: a green scan line passes down the field and every faked display snaps to the truth. */
  private async revealSweep(): Promise<void> {
    const g = this.add.graphics().setDepth(DEPTH.window - 1)
    const hud = this.stage.hud.enemy
    let snapped = false
    audio.sfx('pc_on')
    await animate(this, 420, (k) => {
      const y = Math.round(k * 112)
      g.clear()
      g.fillStyle(PROBE, 0.18)
      g.fillRect(0, 0, W, y)
      g.fillStyle(PROBE, 0.9)
      g.fillRect(0, y, W, 1)
      if (!snapped && y > hud.homeY + 20) {
        snapped = true
        hud.clearFake()
      }
    })
    await animate(this, 220, (k) => {
      g.clear()
      g.fillStyle(PROBE, 0.18 * (1 - k))
      g.fillRect(0, 0, W, 112)
    })
    g.destroy()
    hud.clearFake()
    this.tamper = { labels: new Map(), lie: null, hp: false }
  }

  /** RUN, BAG, LLMMON grey out one at a time: a small replica of the menu, a soft click. */
  private async greyOut(inputs: InputKind[]): Promise<void> {
    const fresh = inputs.filter((k) => !this.disabledShown.includes(k))
    this.disabledShown = [...inputs]
    if (!fresh.length) return
    await this.flushText()
    const x = 166
    const y = 40
    const win = new Window(this, x, y, 72, 28, 'ui/frame_dialog').setDepth(DEPTH.window)
    const labels = COMMAND_LABELS.map((l, i) => new PxText(this, x + 8 + (i % 2) * 34, y + 7 + Math.floor(i / 2) * 9, l, { font: 'font_mini', shadow: 'none' })
      .setDepth(DEPTH.window + 1).setColorName(inputs.includes(CMD_KIND[i]) && !fresh.includes(CMD_KIND[i]) ? 'grey' : 'default'))
    await wait(this, 260)
    for (const k of fresh) {
      const i = CMD_KIND.indexOf(k)
      audio.sfx('select')
      await animate(this, 300, (t) => labels[i].setAlpha(1 - t * 0.6))
      labels[i].setAlpha(1).setColorName('grey')
    }
    this.time.delayedCall(params.fast ? 0 : 1100, () => {
      win.destroy()
      labels.forEach((l) => l.destroy())
    })
  }

  /** High temperature: the chosen move's name scrambles into the sampled one, over the attacker. */
  private async scrambleName(side: Side, from: string, to: string): Promise<void> {
    const cap = this.stage.caption(side, from.toUpperCase(), 0xfcfaf0)
    audio.sfx('select')
    const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ#%?'
    const n = Math.max(from.length, to.length)
    const steps = 14
    for (let s = 0; s <= steps; s++) {
      const k = s / steps
      let out = ''
      for (let i = 0; i < n; i++) {
        const settled = i / n < k * 1.2 - 0.2
        if (settled) out += to[i] ?? ''
        else if (Math.random() < 0.6) out += glyphs[Math.floor(Math.random() * glyphs.length)]
        else out += from[i] ?? ''
      }
      cap.setText(out.toUpperCase().trimEnd())
      await wait(this, 40)
    }
    cap.setText(to.toUpperCase())
    await wait(this, 420)
    void cap.fade()
  }

  private partyPips(): PipState[] {
    return state.party.map((m, i) => (/^proxy-copy-/.test(m.uid) ? 'copy' : i < 6 ? pipOf(m.hp, m.status) : 'empty'))
  }

  /** Trainer portrait key with a graceful fallback (generic trainer; Proxy uses its own sprite). */
  private trainerSprite(sprite: string): string {
    const key = sprite.includes('/') ? sprite : `battle/${sprite}`
    if (this.textures.exists(key) && !isPlaceholder(key)) return key
    if (this.textures.exists(sprite) && !isPlaceholder(sprite)) return sprite
    const lead = this.req.enemyParty[0]?.speciesId
    const mon = lead ? `mons/${lead}_front` : ''
    if (sprite.startsWith('proxy') && mon && this.textures.exists(mon) && !isPlaceholder(mon)) return mon
    return 'battle/trainer_m_front'
  }

  /** "Give a nickname to the caught X?" YES/NO → NameEntryScreen. Empty / unchanged = no nickname. */
  private async askNickname(mon: MonInstance): Promise<void> {
    const species = getSpecies(mon.speciesId).name
    await this.flushText()
    await this.box.say(`Give a nickname to the caught ${species}?`, { keepOpen: true })
    this.phase = 'nickname-yesno'
    const yes = (await choice(this, this.stack, ['YES', 'NO'], { x: 238, y: 66, anchor: 'br', depth: DEPTH.menu, cancelIndex: 1 } /* above the player plate (ENGINE QA fix) */)) === 0
    if (!yes) return
    this.phase = 'nickname'
    await this.fade(1)
    const scr = new NameEntryScreen(this, this.stack, { title: `${species}'s nickname?`, initial: '', max: 10, icon: `mons/${mon.speciesId}_icon` })
    const p = scr.run()
    await this.fade(0)
    const name = (await p).trim()
    this.fader.setAlpha(1)
    await this.fade(0)
    if (name && name !== species) mon.nickname = name
  }

  private async levelFlash(): Promise<void> {
    const hud = this.stage.hud.player
    const g = this.add.graphics().setDepth(DEPTH.hud + 1)
    await tween(this, { k: 0 }, 300, {
      k: 1,
      onUpdate: (tw: Phaser.Tweens.Tween) => {
        const k = tw.progress
        g.clear()
        g.fillStyle(0xfcf6d0, 0.7 * Math.sin(k * Math.PI))
        g.fillRect(hud.root.x + 2, hud.root.y + 2, 100, 36)
      },
    })
    g.destroy()
  }

  private expFrac(partyIndex: number): number {
    const v = this.battle.getView()
    if (v.player.partyIndex !== partyIndex) return 0
    const span = Math.max(1, v.player.expLevelEnd - v.player.expLevelStart)
    return (v.player.exp - v.player.expLevelStart) / span
  }

  private updateLowHp(): void {
    const hud = this.stage.hud.player
    const low = hud.shown && hud.lowHp && !this.ended
    if (low === this.lowHpOn) return
    this.lowHpOn = low
    if (low) audio.sfxLoop('low_hp')
    else audio.stopSfx('low_hp')
  }

  // ================================================================ learn move

  private askForget(partyIndex: number, moveId: string): Promise<number | null> {
    return askForgetMove({
      scene: this, stack: this.stack, box: this.box,
      fade: (to) => this.fade(to),
      setFader: (a) => this.fader.setAlpha(a),
      setPhase: (p) => (this.phase = p),
    }, state.party[partyIndex], moveId)
  }

  /** Leaders / League / Champion: switch to `request.lastMonMusic` when their last LLMMON comes out. */
  private maybeLastMonMusic(): void {
    const want = this.req.lastMonMusic
    if (!want || this.lastMonMusicOn || this.req.kind !== 'trainer' || this.req.enemyParty.length < 2) return
    if (this.req.enemyParty.filter((m) => m.hp > 0).length !== 1) return
    this.lastMonMusicOn = true
    audio.playMusic(musicId(want), { fadeMs: 250 })
  }

  // ================================================================ evolution

  /** The core's `evolve` prompt: fade out, run the evolution scene, let it answer the core. */
  private async runEvolution(p: Extract<BattlePrompt, { kind: 'evolve' }>): Promise<void> {
    await this.flushText()
    this.phase = 'evolve'
    audio.stopSfx('low_hp')
    this.lowHpOn = false
    await this.fade(1, 300)
    this.box.close()
    const mon = state.party[p.partyIndex]
    let answered = false
    const evolved = await new Promise<boolean>((resolve) => {
      const data: EvolutionSceneData = {
        mon, from: p.from, to: p.to, introText: this.evoIntro.get(p.promptId),
        host: {
          decide: (accept) => {
            answered = true
            return this.battle.submit({ type: 'evolve', accept })
          },
          learn: (slot) => this.battle.submit({ type: 'learn_move', forgetSlot: slot }),
        },
        onDone: resolve,
      }
      this.evolving = true
      this.scene.launch('Evolution', data)
    })
    this.evolving = false
    // the scene always answers; if it crashed first, accept so the battle can finish
    if (!answered && this.battle.getPrompt().kind === 'evolve') await this.play(this.battle.submit({ type: 'evolve', accept: evolved }))
    this.phase = 'playback'
  }

  // ================================================================ end

  private async end(): Promise<void> {
    await this.flushText()
    const result = this.battle.result ?? { outcome: this.outcome ?? 'run' }
    await this.finish(result)
  }

  private async finish(result: BattleResult): Promise<void> {
    if (this.ended) return
    this.ended = true
    this.phase = 'end'
    audio.stopSfx('low_hp')
    audio.stopSfx('exp')
    if (result.outcome === 'run' || result.outcome === 'lose') audio.stopMusic(TIMING.fadeOut)
    await this.fade(1, TIMING.fadeOut)
    if (result.prize) state.addMoney(result.prize)
    if (result.caught) {
      state.markSeen(result.caught.speciesId)
      state.markCaught(result.caught.speciesId)
      // CONTENT-S7A: where it was caught (the post-game's "Reproduce It" challenge: a team caught only on Route 101)
      const ow = this.scene.get('Overworld') as unknown as { info?: () => Record<string, unknown> }
      result.caught.metMap = state.map
      result.caught.metZone = String(ow?.info?.().zone ?? '')
      state.addMon(result.caught)
    }
    for (const id of [...(result.dexRegister ?? []), ...(result.evolved ?? []).map((e) => e.to)]) {
      state.markSeen(id)
      state.markCaught(id)
    }
    this.stage.clearCatchOrb()
    const w = window as unknown as { __llmmon?: Record<string, unknown> }
    if (w.__llmmon) {
      delete w.__llmmon.battleInfo
      w.__llmmon.lastBattleOutcome = result.outcome // read-only, for playtests (a fast battle can end between polls)
    }
    this.onDone(result)
    this.scene.stop()
  }
}

function pipOf(hp: number, status: string): PipState {
  if (hp <= 0) return 'fainted'
  return status && status !== 'none' ? 'status' : 'ok'
}

function safeItem(id: string): ReturnType<typeof getItem> | null {
  try {
    return getItem(id)
  } catch {
    return null
  }
}

function safeMove(id: string): ReturnType<typeof getMove> | null {
  try {
    return getMove(id)
  } catch {
    return null
  }
}
