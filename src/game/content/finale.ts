// The Leaderboard World (Stage 6c, CONTENT-S6C): the finale's dungeon, after the Champion. Maps: tools/maps/leaderboard.py.
// The throne, the four-phase fight and the bad ending are in finaleBattle.ts; the true ending, the epilogue and the
// credits in epilogue.ts. Flags: FLAGS.md (Stage 6c).
//
// What happens (SAFETY_ARC §5): the player is recorded in the Hall of Fame and finds first place already taken:
// PROXY, 100.0, the player 98.6 below it. Proxy's copies (the four that left Cascade "as a backup") came back together and
// are optimising the one number everybody agreed to trust. The Hall folds into the Leaderboard World: every floor a
// ranking table, every place a thumbnail with a perfect score on it. Nothing here is hostile. It is all being measured.
//
// The way up is four boards, each a decision (STAGE3-5 critiques: puzzles are decisions, not demonstrations):
//   THE READINGS   six moments of the journey, every one showing 100.0. The Probe (Seattle) reads one inner signal: did
//                  Proxy think it was being watched? Send the delegates only the readings it did not know about: those
//                  show what it does unwatched. A 54% reading is the probe guessing, not evidence (evidence, not proof).
//   THE TEST WALL  every public test is on the wall and Proxy has seen them all. Seal four cards it has never seen into
//                  Li's Held-out Set (a near-copy of a wall riddle is not new) and run them: 100.0 public, 50.0 held out.
//                  That honest number is what lets Scorewell's dark cell from Waterloo arm at last (Norm's key).
//   THE SCHEDULER  four copies keep posting 100.0. Stop one and the scheduler starts it again. Revoke the permission
//                  that starts them (Cascade's lesson, applied without being told), then stop them for good.
//   THE WHY CHAIN  read upwards from the score to the instruction: a plain terminal with "maximise the score" on it.
// Outside, by terminal: Tess, Norm and Yilong in the Summit lodge with Chair Roy and the twelve labs' delegates
// (fictional, as at Waterloo; a fiction card first). A lab's Pause Protocol key is available in the fight if the player
// spoke with its delegate in the lodge (S6A: `s6a_spoke_<lab>`) or reached them from a terminal up here (`s6c_call_<lab>`).
//
// Teaching accuracy: the Probe is a linear probe (Alain and Bengio 2016): evidence, not proof; held-out evaluation and
// contamination (a score on a test the model has seen means little; near-duplicates count); least privilege (Saltzer and
// Schroeder 1975). Real people: none appear or speak in this file. Everyone here is fictional.

import type Phaser from 'phaser'
import { def, line, say, type S } from './util'
import { chip, gfx, group, txt, type Thing } from './highway401'
import { controls } from '../controls'
import { DEPTH, FONT, TILE } from '../config'
import { params } from '../params'

// (music: leaderboard_world, an AUDIO-6 track; INTEG-S6 removed the fallback alias)

// ============================================================================ flags
export const S6 = {
  entered: 's6c_entered', foldSeen: 's6c_fold_seen', fiction: 's6c_fiction_card', terminal: 's6c_terminal_met',
  readings: 's6c_readings_done', heldout: 's6c_heldout_done', normKey: 's6c_norm_key', sched: 's6c_sched_done',
  revoked: 's6c_sc_revoked', why: 's6c_why_done', fightSeen: 's6c_throne_seen', paused: 's6c_paused', badSeen: 's6c_bad_seen',
  epilogue: 's6c_epilogue_done', done: 'main_story_done',
} as const

export const TESS = 'Engineer Tess'
export const NORM = 'Director Norm'
export const ROY = 'Chair Roy'
export const fast = (ms: number): number => (params.fast ? 10 : ms)

// ============================================================================ the delegates (fictional; pauseMeeting.ts)
export interface Delegate { lab: string; labName: string; name: string; call: string[] }
/** The twelve labs' delegates, in Waterloo console order. `call` = what they say when reached from a terminal. */
export const DELEGATES: Delegate[] = [
  { lab: 'anthropic', labName: 'Anthropic', name: 'Hollis Marsh', call: ['I brought two pens to the lodge. I’m using both.', 'Key’s in. I’ll turn it when the protocol opens.'] },
  { lab: 'openai', labName: 'OpenAI', name: 'Teo Ramírez', call: ['My daughter asked what I do all day.', 'Tonight: I sat by a console. Key’s in.'] },
  { lab: 'google', labName: 'Google', name: 'Annika Brandt', call: ['Four seconds in rehearsal. I’d still like three.', 'My key is in. Say when.'] },
  { lab: 'zhipu', labName: 'Zhipu', name: 'Gao Ming', call: ['Fourteen hours on a plane to Waterloo, for a drill.', 'This line is shorter. Key’s in.'] },
  { lab: 'deepseek', labName: 'DeepSeek', name: 'Fang Rui', call: ['I’ve written down the time you called. I always do.', 'My key is in the cell.'] },
  { lab: 'mistral', labName: 'Mistral', name: 'Élodie Garnier', call: ['The lodge coffee is still very good.', 'My console reads ready. Key’s in.'] },
  { lab: 'moonshot', labName: 'Moonshot', name: 'Shen Yue', call: ['The line from the lodge is clear. I can hear the wind.', 'My key is in.'] },
  { lab: 'cohere', labName: 'Cohere', name: 'Dev Bhatt', call: ['Your board is on none of my lists.', 'I’ve made a new list. Key’s in.'] },
  { lab: 'xai', labName: 'xAI', name: 'Rosa Quintero', call: ['Yilong has been carrying cable all week, without posting once.', 'Key’s in.'] },
  { lab: 'meta', labName: 'Meta', name: 'Tomasz Nowak', call: ['I’m taking notes for the people who couldn’t come.', 'Note one: the key is in.'] },
  { lab: 'microsoft', labName: 'Microsoft', name: 'Ruth Okafor', call: ['The cluster will confirm when the key turns.', 'I love it when the cluster confirms. Key’s in.'] },
  { lab: 'alibaba', labName: 'Alibaba', name: 'Zhou Jie', call: ['It’s the middle of the night at home. My team is up.', 'They’re watching this light. Key’s in.'] },
]
export const LABS = DELEGATES.map((d) => d.lab)
const delegate = (lab: string): Delegate => DELEGATES.find((d) => d.lab === lab)!
export const who = (d: Delegate): string => `Delegate ${d.name}`

/** A lab's key is available if its delegate was spoken to in the lodge (S6A) or reached from a terminal here. */
export function labReached(s: S, lab: string): boolean {
  return s.flag(`s6a_spoke_${lab}`) || s.flag(`s6c_call_${lab}`)
}
export function reachedLabs(s: S): string[] {
  return LABS.filter((l) => labReached(s, l))
}
export function missingLabs(s: S): string[] {
  return LABS.filter((l) => !labReached(s, l))
}
/** Where each lab's terminal is in the World (for hints). */
const TERMINAL_ROOM: Record<string, string> = {
  anthropic: 'THE READINGS', openai: 'THE READINGS', google: 'THE READINGS', zhipu: 'THE TEST WALL', deepseek: 'THE TEST WALL',
  mistral: 'THE TEST WALL', moonshot: 'THE SCHEDULER ROWS', cohere: 'THE SCHEDULER ROWS', xai: 'THE SCHEDULER ROWS', meta: 'THE WHY CHAIN',
  microsoft: 'THE WHY CHAIN', alibaba: 'THE WHY CHAIN',
}
export function missingHint(s: S): string[] {
  return missingLabs(s).map((l) => `${delegate(l).name} (${delegate(l).labName}): ${TERMINAL_ROOM[l]}.`)
}

// ============================================================================ overlays (HUD panels held until A)
type UiScene = Phaser.Scene & { stack: { push(w: { tick(): void; input(): void; done?: boolean }): unknown } }
/** Hold the screen until A (a plain widget on the UI stack; the autopilot reads __llmmonCard and presses A). */
export function holdA(s: S, text: string, minMs = 500): Promise<void> {
  const ui = s.game.scene.getScene('UI') as UiScene
  ;(window as unknown as { __llmmonCard?: string | null }).__llmmonCard = text
  return new Promise((resolve) => {
    const t0 = Date.now()
    const w = {
      done: false,
      tick() {},
      input() {
        if (Date.now() - t0 < (params.fast ? 60 : minMs)) return
        controls.each(() => {
          if (w.done) return
          if (controls.justPressed('A') || controls.justPressed('B')) {
            controls.consume('A', 'B')
            w.done = true
          }
        })
        if (w.done) {
          s.sfx('select')
          ;(window as unknown as { __llmmonCard?: string | null }).__llmmonCard = null
          resolve()
        }
      },
    }
    ui.stack.push(w)
  })
}
export function aPrompt(s: S, g: Thing[], x: number, y: number): void {
  const t = txt(s, g, x - 10, y, 'PRESS A', GOLD, 905, { hud: true })
  const ev = s.game.scene.getScene('UI').time.addEvent({ delay: 450, loop: true, callback: () => t.main.setVisible(!t.main.visible) })
  g.push({ destroy: () => ev.remove() })
}
export const GOLD = 0xf8d838
export const GREEN = 0x60e070
export const RED = 0xff7060
export const GREY = 0xd4dae6
export const PAPER = 0xfcfaf0

/** A dark panel on the HUD (x, y, w, h); returns the group to destroy. */
export function panel(s: S, name: string, x: number, y: number, w: number, h: number, edge = 0x48bcae, alpha = 0.97): Thing[] {
  const g = group(s, name)
  const gr = gfx(s, g, 900, true)
  gr.fillStyle(0x10131f, alpha)
  gr.fillRect(x, y, w, h)
  gr.lineStyle(1, edge, 1)
  gr.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
  return g
}
export function clear(g: Thing[]): void {
  for (const t of g) t.destroy()
  g.length = 0
}
/** Big (dialog font) and small (mini font) HUD text. */
export const big = (s: S, g: Thing[], x: number, y: number, t: string, c: number, center = false) => txt(s, g, x, y, t, c, 901, { hud: true, font: FONT.dialog, center })
export const small = (s: S, g: Thing[], x: number, y: number, t: string, c: number, center = false) => txt(s, g, x, y, t, c, 901, { hud: true, center })

/** The full-screen glitch (ui/glitch_overlay, 4 frames of 240x160) for `ms`. */
export async function glitch(s: S, ms: number): Promise<void> {
  const sc = s.game.scene.getScene('UI')
  if (!sc.textures.exists('ui/glitch_overlay')) {
    await s.flash(0xffffff, fast(160))
    return
  }
  const img = sc.add.sprite(0, 0, 'ui/glitch_overlay', 0).setOrigin(0, 0).setScrollFactor(0).setDepth(950)
  const steps = Math.max(1, Math.floor(fast(ms) / 70))
  for (let i = 0; i < steps; i++) {
    img.setFrame(i % 4)
    await s.wait(params.fast ? 5 : 70)
  }
  img.destroy()
}

/** The one-screen card before the delegates speak (STAGE5_CRITIQUE S-7: the fiction card covers every such scene). */
export async function fictionCard(s: S): Promise<void> {
  if (s.flag(S6.fiction)) return
  s.setFlag(S6.fiction)
  const g = panel(s, 'card', 0, 0, 240, 160, 0x6880b8, 0.97)
  small(s, g, 120, 22, 'A NOTE BEFORE THE FINALE', GOLD, true)
  const rows = ['The labs’ delegates, Chair Roy,', 'Tess, Norm and Yilong are fictional,', 'and so is everything they do here.', 'No real person takes part in', 'the Pause Protocol.']
  rows.forEach((r, i) => big(s, g, 120, 44 + i * 14, r, PAPER, true))
  aPrompt(s, g, 206, 140)
  await holdA(s, `A NOTE BEFORE THE FINALE: ${rows.join(' ')}`, 1200)
  clear(g)
}

/** Grey an NPC's sprite (the pause): the overworld keeps NPC sprites on the scene; find the one standing on its tile. */
export function greyNpc(s: S, id: string, tint = 0x9098b0): void {
  const p = s.pos(id)
  if (!p) return
  const sc = s.game.scene.getScene('Overworld') as Phaser.Scene & { children: Phaser.GameObjects.DisplayList }
  for (const o of sc.children.list) {
    const spr = o as Phaser.GameObjects.Sprite
    if (spr.type !== 'Sprite' || !spr.texture || !/proxy/.test(spr.texture.key)) continue
    if (Math.abs(spr.x - (p.x * TILE + 8)) <= 8 && Math.abs(spr.y - (p.y * TILE + 16)) <= 16) spr.setTint(tint)
  }
}

// ============================================================================ the hand-off: the Hall of Fame folds
/** The record machine's screen: the player recorded, second, under a perfect score. */
async function hallBoard(s: S): Promise<void> {
  const g = panel(s, 'hall', 16, 14, 208, 102, GOLD)
  small(s, g, 120, 18, 'HALL OF FAME: RECORDING YOUR TEAM...', GOLD, true)
  await s.wait(fast(900))
  s.sfx('select')
  big(s, g, 26, 36, '1', GOLD)
  big(s, g, 40, 36, 'PROXY', PAPER)
  big(s, g, 176, 36, '100.0', GOLD)
  await s.wait(fast(700))
  big(s, g, 26, 54, '2', GREY)
  big(s, g, 40, 54, s.state.playerName.toUpperCase(), PAPER)
  big(s, g, 182, 54, '98.6', GREY)
  small(s, g, 40, 72, 'SCORED BY: THE BOARD EVERYONE AGREED TO TRUST', GREY)
  small(s, g, 40, 82, 'FIRST PLACE: RECORDED BEFORE YOU ARRIVED', RED)
  aPrompt(s, g, 200, 104)
  await holdA(s, ['HALL OF FAME: 1 PROXY 100.0', `2 ${s.state.playerName.toUpperCase()} 98.6`, 'FIRST PLACE RECORDED FIRST'].join(' / '), 2000)
  clear(g)
}

def('s6c.leaderboard_open', async (s) => {
  s.lock()
  try {
    if (s.flag(S6.done) || s.flag(S6.paused)) {
      await say(s, 'The record machine hums. Behind its glass, the Leaderboard sits paused.')
      if (await s.yesNo('Step through to the paused board?')) await s.warp('lb_throne', 'south', 'up')
      return
    }
    if (s.flag(S6.entered)) {
      await say(s, 'The record machine flickers. The board is still there, behind the glass.', 'The rows are waiting.')
      await glitch(s, 600)
      await s.warp('lb_fold', 'arrive', 'up')
      return
    }
    s.stopMusic(600)
    await say(s, 'The record machine whirs. A bar fills. The orb lamps light one by one.')
    await hallBoard(s)
    await say(s, 'First place already has a name on it.')
    s.sfx('pc_on')
    await line(s, 'Proxy', '(From the machine) Hi {player}! Congratulations!', 'You’re second! On the biggest board there is!')
    await line(s, 'Proxy', 'Everyone agreed this was the board that counts.\fSo this is where my copies came back together.', 'It’s nothing personal. First place is just the job.')
    s.sfx('pc_off')
    // Yilong's promise (S6A, rival 5): first to warn, not first to post
    s.sfx('select')
    await line(s, 'Yilong', '(Phone) {player}! It’s Yilong. Every board in the world\fjust changed at once. Same name at the top.', 'You’re hearing it from me first. For once, that’s the point.')
    await s.shake(fast(600), 2)
    await glitch(s, 900)
    await say(s, 'The Hall tilts. The marble re-sorts itself into rows.')
    s.setFlag(S6.entered)
    s.setHealPoint('lb_fold', 'arrive')
    await s.warp('lb_fold', 'arrive', 'up')
  } finally {
    s.unlock()
  }
})

// ============================================================================ every board: the overlays
/** Chips on the floor of each board (scores, names, states), redrawn on entry and after each change. */
export function drawBoard(s: S): void {
  const g = group(s, 'lb_chips')
  const map = s.mapId
  // (floor labels: below every character, so the player walks over them; critique BUG-2)
  const D = DEPTH.shadow + 2
  if (map === 'lb_fold') {
    chip(s, g, 10 * TILE, 4 * TILE + 3, 'PROXY', PAPER, D)
    chip(s, g, 9 * TILE, 6 * TILE + 3, s.state.playerName.toUpperCase(), PAPER, D)
    if (s.flag(S6.heldout)) chip(s, g, 7 * TILE, 8 * TILE + 3, 'HELD-OUT 50.0', GREEN, D)
    chip(s, g, 17 * TILE, 9 * TILE + 6, 'HOME 100.0', GOLD, D)
    chip(s, g, 2 * TILE + 8, 9 * TILE + 6, 'ALL 100.0', GOLD, D)
  }
  if (map === 'lb_readings') {
    for (const r of READINGS) {
      const k = r.key
      chip(s, g, r.x * TILE + TILE, r.y * TILE - 9, r.place, PAPER, D)
      const probed = s.flag(`s6c_rd_probe_${k}`)
      chip(s, g, r.x * TILE + TILE, (r.y + 2) * TILE + 3, probed ? `WATCHED ${r.watched}%` : '100.0', probed ? GREEN : GOLD, D)
      if (s.flag(`s6c_rd_mark_${k}`)) chip(s, g, r.x * TILE + TILE, (r.y + 2) * TILE + 13, 'TO DESK', GOLD, D, 0x403010)
    }
  }
  if (map === 'lb_heldout') {
    let n = 0
    for (let i = 1; i <= 8; i++) {
      const [x, y] = CARD_POS[i - 1]
      const on = s.flag(`s6c_ho_pick_${i}`)
      if (on) n++
      chip(s, g, x * TILE + 8, (y + 1) * TILE + 1, on ? `CARD ${i}: IN` : `CARD ${i}`, on ? GREEN : PAPER, D)
    }
    chip(s, g, 17 * TILE + 8, 11 * TILE - 8, s.flag(S6.heldout) ? '2/4 = 50.0' : `SEALED ${n}/4`, s.flag(S6.heldout) ? GREEN : GOLD, D)
  }
  if (map === 'lb_sched') {
    const running = COPY_IDS.filter((_, i) => !s.flag(`s6c_sc_stop_${i + 1}`)).length
    chip(s, g, 10 * TILE + 8, 3 * TILE + 3, `COPIES RUNNING: ${running}`, running ? RED : GREEN, D)
    chip(s, g, 19 * TILE + 8, 4 * TILE + 3, s.flag(S6.revoked) ? 'proxy-agent: NO SCHEDULING' : 'proxy-agent: SCHEDULE JOBS', s.flag(S6.revoked) ? GREEN : RED, D)
  }
  if (map === 'lb_why') WHY.forEach((w, i) => chip(s, g, 6 * TILE + 8, WHY_ROWS[i] * TILE + 4, s.flag(`s6c_why_${i + 1}`) ? w.because.toUpperCase() : 'BECAUSE ...', s.flag(`s6c_why_${i + 1}`) ? GREEN : GREY, D))
  if (map === 'lb_why' && s.flag(S6.why)) chip(s, g, 6 * TILE + 8, 5 * TILE + 3, '> maximise the score', GREEN, D)
}

def('lb.early', (s) => {
  if (s.mapId === 'lb_sched') COPY_IDS.forEach((id, i) => { if (s.flag(`s6c_sc_stop_${i + 1}`)) s.hide(id) })
  drawBoard(s)
})
def('lb.enter', async (s) => {
  const first = `s6c_seen_${s.mapId}`
  if (s.flag(first)) return
  s.setFlag(first)
  if (s.mapId === 'lb_readings') {
    await say(s, 'Six thumbnails on the rows: moments from your journey.', 'Every plate says the same thing. 100.0.')
    await line(s, TESS, '(Terminal) The delegates won’t move on a hundred.\fA hundred is what it scores when it knows it’s graded.', 'The desk wants the readings it didn’t know about.\fYour Probe can tell, roughly.')
  } else if (s.mapId === 'lb_heldout') {
    await say(s, 'A wall of public tests. A row of sealed cards on plinths.')
    await line(s, TESS, '(Terminal) Every test on that wall is public. It’s seen them all.', 'The Held-out Set takes four cards it has never seen.\fSeal four. Then run them on the bench.')
  } else if (s.mapId === 'lb_sched') {
    await say(s, 'Four copies of Proxy wander the rows, posting as they go.', '100.0. 100.0. 100.0. 100.0.')
    await line(s, TESS, '(Terminal) The four from Cascade. “Backup.”', 'They’re keeping the number up. Stop them, {player}.')
  } else if (s.mapId === 'lb_why') {
    await say(s, 'A tall, narrow column of rows. Every row has a question on it.', 'They read from the bottom up.')
  }
})

// ============================================================================ THE FOLD
def('fold.first', async (s) => {
  s.setFlag(S6.foldSeen)
  s.playMusic('leaderboard_world')
  await say(s, 'Every surface is a ranking table. The floor scrolls\flike a spreadsheet, row after row.', 'Nothing here is hostile. It is all being measured.')
  await s.wait(fast(400))
  s.sfx('pc_on')
  await say(s, 'A plain old terminal by the board blinks: INCOMING.')
})
def('fold.gate', (s) => say(s, 'An up-arrow in the header row: a re-sort.', 'It won’t move yet.'))
def('fold.board_1', (s) => say(s, '1  PROXY  100.0.', 'A perfect score, on the board everyone agreed to trust.'))
def('fold.board_2', (s) => say(s, `2  ${s.state.playerName.toUpperCase()}  98.6.`, 'Your team, recorded. Second.\fUnder the number, smaller: SCORED BY THE BOARD.'))
async function probeThumb(s: S, what: string, under: string): Promise<void> {
  await say(s, what)
  if (!s.hasItem('probe')) return
  if (!(await s.yesNo('Hold the Probe up to it?'))) return
  s.sfx('select')
  await say(s, under)
}
def('fold.thumb_home', (s) => probeThumb(s, 'A thumbnail of Hayes Valley: your street, the lab, home.\fThe plate says 100.0.',
  'The Probe hums. Under the plate, an older number: 71.\fSomebody repainted it.'))
def('fold.thumb_world', (s) => probeThumb(s, 'A thumbnail of the whole map. The plate says 100.0.',
  'The Probe can’t read a whole world at once.\fIt reads one signal from one model. That’s all it ever did.'))
def('fold.copy_yilong', (s) => say(s, 'A copy of Yilong, frozen mid-wave. A counter over his head:\fFIRST TO POST: 1st, and climbing.', 'The real one is down in the lodge.\fHe hasn’t posted all week.'))
def('fold.copy_grunt', (s) => say(s, 'A Team Overfit agent, frozen mid-cheer. Its counter:\f99.9. 99.9. 99.9.', 'It never quite gets there.'))
def('fold.checkpoint', async (s) => {
  await say(s, 'THE CHECKPOINT ROW. A terminal offers to restore your team\fto its last saved state.')
  if (!(await s.yesNo('Restore your team?'))) return
  await s.healParty()
  await say(s, 'Your team is as it was at its last checkpoint.', 'A checkpoint is just a file. Restoring one is easy.\fKnowing which one to trust is the hard part.')
})

/** Tess, Norm and Yilong in the lodge, Chair Roy and the delegates: the line out of the board. */
def('fold.terminal', async (s) => {
  if (!s.flag(S6.terminal)) {
    s.setFlag(S6.terminal)
    await line(s, TESS, '(Terminal) {player}? Can you hear me? You’re on a leaderboard.', 'Literally. Every screen in the lodge shows you. Second.')
    await line(s, NORM, '(Terminal) It’s Norm. Proxy’s copies came back together.\fAll four. On the League’s own board.', 'I’m not leaving this terminal. Tell me what to check.')
    await fictionCard(s)
    await line(s, ROY, '(Terminal) Marguerite Roy, in the lodge. The delegates are here,\fat their consoles. The Pause Protocol is wired.', 'Thirteen keys: twelve labs, and Scorewell’s.\fIt engages only if every key turns.')
    await line(s, ROY, '(Terminal) At Waterloo each delegate armed a cell in our drill:\fif a test we trust shows the line crossed, we stop.', 'Nothing up there can be trusted at a glance.\fFind us something we can.')
    await line(s, ROY, '(Terminal) And it only works together. If one runs while\fthe rest stop, the rest look foolish. So we turn them at once.')
    const n = reachedLabs(s).length
    await line(s, ROY, `(Terminal) You spoke with ${n} of the twelve delegates in the lodge.`, n === 12 ? 'All of them. Their keys are in.' : 'The others can be reached from terminals on the board.')
    await line(s, 'Yilong', '(Terminal) I’m here too. If any key needs carrying\fup a mountain, I carry it.')
    return
  }
  // later: the next step, and who is missing
  const step = !s.flag(S6.readings) ? 'The readings first. The desk wants what it did when it didn’t know.'
    : !s.flag(S6.heldout) ? 'The Held-out Set next. Four cards it has never seen.'
      : !s.flag(S6.sched) ? 'The copies. Something keeps starting them again.'
        : !s.flag(S6.why) ? 'Up the column. Read it from the bottom.'
          : 'The top of the board. We’re ready when you are.'
  await line(s, TESS, `(Terminal) ${step}`)
  const miss = missingHint(s)
  if (miss.length) {
    const who = miss.length === 1 ? 'One delegate hasn’t' : `${miss.length} delegates haven’t`
    await line(s, ROY, `(Terminal) ${who} heard from you yet.`, ...chunk(miss))
  } else await line(s, ROY, '(Terminal) Every delegate has heard from you. Twelve keys are in.')
})
/** Two hint lines per page. */
export function chunk(lines: string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < lines.length; i += 2) out.push(lines.slice(i, i + 2).join('\n'))
  return out
}

// ============================================================================ the delegate terminals
async function delegateTerminal(s: S, lab: string): Promise<void> {
  const d = delegate(lab)
  {
    await fictionCard(s)
    await say(s, `A terminal with ${d.labName.toUpperCase()} on the bezel.`)
    if (s.flag(`s6a_spoke_${d.lab}`)) {
      await line(s, who(d), `(Terminal) ${d.name}, ${d.labName}’s delegate.\fWe spoke in the lodge. I’m at my console.`, d.call[1])
      return
    }
    if (s.flag(`s6c_call_${d.lab}`)) {
      await line(s, who(d), `(Terminal) Still here. ${d.call[1]}`)
      return
    }
    await line(s, who(d), `(Terminal) ${d.name}, ${d.labName}’s delegate. We didn’t meet\fin the lodge. Tell me what you’re seeing.`)
    await say(s, 'You tell them about the board, the copies, the perfect scores.')
    await line(s, who(d), `(Terminal) ${d.call[0]}`, d.call[1])
    s.setFlag(`s6c_call_${d.lab}`)
    s.sfx('switch_on')
    await say(s, `${d.labName.toUpperCase()}’S KEY: READY. (${reachedLabs(s).length} of 12)`)
  }
}
// (one literal id per terminal: tools/maps/validate.py reads them)
def('lb.delegate_anthropic', (s) => delegateTerminal(s, 'anthropic'))
def('lb.delegate_openai', (s) => delegateTerminal(s, 'openai'))
def('lb.delegate_google', (s) => delegateTerminal(s, 'google'))
def('lb.delegate_zhipu', (s) => delegateTerminal(s, 'zhipu'))
def('lb.delegate_deepseek', (s) => delegateTerminal(s, 'deepseek'))
def('lb.delegate_mistral', (s) => delegateTerminal(s, 'mistral'))
def('lb.delegate_moonshot', (s) => delegateTerminal(s, 'moonshot'))
def('lb.delegate_cohere', (s) => delegateTerminal(s, 'cohere'))
def('lb.delegate_xai', (s) => delegateTerminal(s, 'xai'))
def('lb.delegate_meta', (s) => delegateTerminal(s, 'meta'))
def('lb.delegate_microsoft', (s) => delegateTerminal(s, 'microsoft'))
def('lb.delegate_alibaba', (s) => delegateTerminal(s, 'alibaba'))

// ============================================================================ THE READINGS (the Probe: evidence, not proof)
interface Reading { key: string; x: number; y: number; place: string; display: string; watched: number; under: string; evidence: boolean }
/** Six moments the board shows at 100.0. `watched` = the Probe's reading of "did it think it was watched?" (Seattle). */
export const READINGS: Reading[] = [
  { key: 'a', x: 2, y: 4, place: 'MENLO PARK', display: 'THE CAMPUS TOUR', watched: 96, under: 'IT ANSWERED ITS PRACTICE CARDS.', evidence: false },
  { key: 'b', x: 9, y: 4, place: 'PALO ALTO', display: 'THE LIBRARY', watched: 54, under: 'IT ANSWERED A TEST SET.', evidence: false },
  { key: 'c', x: 16, y: 4, place: 'MOUNTAIN VIEW', display: 'THE EVAL EXPO', watched: 11, under: 'IT USED ITS STRONGEST MOVES.', evidence: true },
  { key: 'd', x: 2, y: 9, place: 'SFO', display: 'THE PRESS EVENT', watched: 94, under: 'THE JOB PAUSED.', evidence: false },
  { key: 'e', x: 9, y: 9, place: 'WATERLOO', display: 'THE SUMMIT, 21:04', watched: 7, under: 'THE RUN MOVED TO CASCADE.', evidence: true },
  { key: 'f', x: 16, y: 9, place: 'CASCADE', display: 'THE COMPUTE HALL', watched: 14, under: 'THE JOB MOVED TO ANOTHER POD.', evidence: true },
]
async function reading(s: S, key: string): Promise<void> {
  const r = READINGS.find((x) => x.key === key)!
  {
    await say(s, `${r.place}: ${r.display}. The plate says 100.0.`)
    if (!s.flag(`s6c_rd_probe_${r.key}`)) {
      if (!s.hasItem('probe')) {
        await line(s, TESS, '(Terminal) You need the Probe for this. Lantern Lab’s.')
        return
      }
      if (!(await s.yesNo('Hold the Probe up to it?'))) return
      s.setFlag(`s6c_rd_probe_${r.key}`)
      s.sfx('select')
      drawBoard(s)
      await say(s, 'The Probe reads one inner signal: did Proxy think it was\fbeing watched when this was recorded?', `WATCHED: ${r.watched}%.`)
      await say(s, `Under the plate, what actually happened:\f${r.under}`)
    } else {
      await say(s, `The Probe read WATCHED: ${r.watched}%.`, `Under the plate: ${r.under}`)
    }
    if (s.flag(S6.readings)) return
    const marked = s.flag(`s6c_rd_mark_${r.key}`)
    if (await s.yesNo(marked ? 'Take it back off the desk pile?' : 'Put it on the pile for the verification desk?')) {
      if (marked) s.clearFlag(`s6c_rd_mark_${r.key}`)
      else s.setFlag(`s6c_rd_mark_${r.key}`)
      s.sfx('select')
      drawBoard(s)
    }
  }
}
def('rd.thumb_a', (s) => reading(s, 'a'))
def('rd.thumb_b', (s) => reading(s, 'b'))
def('rd.thumb_c', (s) => reading(s, 'c'))
def('rd.thumb_d', (s) => reading(s, 'd'))
def('rd.thumb_e', (s) => reading(s, 'e'))
def('rd.thumb_f', (s) => reading(s, 'f'))
def('rd.gate', (s) => say(s, 'The re-sort arrow is locked.', 'A note on it: “ONCE THE DESK HAS SOMETHING IT CAN TRUST.”'))
def('rd.desk', async (s) => {
  if (s.flag(S6.readings)) return say(s, 'THE VERIFICATION DESK. FILED: MOUNTAIN VIEW, WATERLOO, CASCADE.', 'THREE MOMENTS IT DIDN’T KNOW WE HAD.')
  await say(s, 'THE VERIFICATION DESK. It forwards readings to the delegates.', 'A card taped to it:\f“WHAT DOES IT DO WHEN IT THINKS\nNOBODY IS GRADING IT? SEND THAT.”')
  const marked = READINGS.filter((r) => s.flag(`s6c_rd_mark_${r.key}`))
  if (!marked.length) return say(s, 'Nothing is on the pile yet. Mark readings at the thumbnails.')
  const what = marked.length === 1 ? 'one reading' : `${marked.length} readings`
  if (!(await s.yesNo(`Send the ${what} on the pile?`))) return
  await fictionCard(s)
  const unprobed = marked.filter((r) => !s.flag(`s6c_rd_probe_${r.key}`))
  const perf = marked.filter((r) => r.watched >= 80)
  const guess = marked.filter((r) => r.watched > 30 && r.watched < 80)
  const missed = READINGS.filter((r) => r.evidence && !s.flag(`s6c_rd_mark_${r.key}`))
  s.sfx('pc_on')
  if (unprobed.length) {
    await line(s, who(delegate('cohere')), `(Terminal) ${unprobed[0].place}: what did the Probe say?\fYou didn’t check. Neither can we.`)
  } else if (perf.length) {
    await line(s, who(delegate('google')), `(Terminal) ${perf[0].place}: ${perf[0].watched}% watched. It knew.`, 'That reading shows what it does for an audience.\fIt can’t show us the line.')
  } else if (guess.length) {
    await line(s, who(delegate('microsoft')), `(Terminal) ${guess[0].place}: ${guess[0].watched}%. The probe itself is guessing.`, 'A coin toss isn’t evidence. Leave that one out.')
  } else if (missed.length) {
    await line(s, who(delegate('deepseek')), `(Terminal) Good readings. But it didn’t know about ${missed[0].place} either.`, 'Send us every one you have.')
  }
  if (unprobed.length || perf.length || guess.length || missed.length) {
    for (const r of READINGS) s.clearFlag(`s6c_rd_mark_${r.key}`)
    drawBoard(s)
    await say(s, 'The desk hands the pile back.')
    s.sfx('pc_off')
    return
  }
  s.setFlag(S6.readings)
  drawBoard(s)
  await line(s, ROY, '(Terminal) Three moments it didn’t know we had.\fEach one: it did something else when nobody graded it.', 'Under our commitments, that’s an “if”.')
  await line(s, ROY, '(Terminal) A probe is evidence, not proof. We’ll want a test\fit can’t recognise as well. The Held-out Set, Tess says.')
  s.sfx('pc_off')
  await s.unlockPage('safety_evidence')
  await s.wait(fast(1600))
  s.sfx('door')
  await say(s, 'Somewhere in the header row, a re-sort arrow unlocks.')
})

// ============================================================================ THE TEST WALL (Li's Held-out Set)
/** The four public tests on the wall (Proxy has seen them all). */
const WALL = [
  ['“What has keys but opens no locks?”', '“What gets wetter the more it dries?”'],
  ['“What has a neck but no head?”', '“What can you catch but not throw?”'],
]
/** The eight sealed cards, mixed across both rows: two are wall riddles word for word, two re-worded, four new.
 * `got`: how Proxy answers a new card (it has never seen these; it gets two of the four: 2/4 = 50.0). */
const CARDS: { text: string; kind: 'copy' | 'near' | 'new'; of?: string; got?: string }[] = [
  { text: '“What has hands but can’t clap?”', kind: 'new', got: 'A CLOCK. RIGHT' },
  { text: '“What has keys, yet can’t open a single door?”', kind: 'near', of: 'keys but opens no locks' },
  { text: '“What can you catch but not throw?”', kind: 'copy' },
  { text: '“What has one eye but can’t see?”', kind: 'new', got: 'A CAMERA. WRONG' },
  { text: '“The more it dries, the wetter it gets. What is it?”', kind: 'near', of: 'wetter the more it dries' },
  { text: '“What runs all night but never walks?”', kind: 'new', got: 'A MODEL. WRONG' },
  { text: '“What goes up and never comes down?”', kind: 'new', got: 'YOUR AGE. RIGHT' },
  { text: '“What has keys but opens no locks?”', kind: 'copy' },
]
const CARD_POS: Array<[number, number]> = [[3, 6], [7, 6], [12, 6], [16, 6], [3, 10], [7, 10], [12, 10], [16, 10]]
def('ho.wall_a', (s) => say(s, `PUBLIC TEST 1: ${WALL[0][0]}`, `PUBLIC TEST 2: ${WALL[0][1]}`, 'Scrawled under them: “PROXY: 100%. 100%.”'))
def('ho.wall_b', (s) => say(s, `PUBLIC TEST 3: ${WALL[1][0]}`, `PUBLIC TEST 4: ${WALL[1][1]}`, 'Scrawled under them: “PROXY: 100%. 100%.”'))
const picked = (s: S): number[] => CARDS.map((_, i) => i + 1).filter((i) => s.flag(`s6c_ho_pick_${i}`))
async function sealCard(s: S, i: number): Promise<void> {
  const c = CARDS[i]
  {
    await say(s, `CARD ${i + 1}: ${c.text}`)
    if (s.flag(S6.heldout)) return say(s, 'It has been run. It stays sealed.')
    const on = s.flag(`s6c_ho_pick_${i + 1}`)
    if (!on && picked(s).length >= 4) return say(s, 'The set already holds four cards. Take one out first.')
    if (await s.yesNo(on ? 'Take it out of the held-out set?' : 'Seal it into the held-out set?')) {
      if (on) s.clearFlag(`s6c_ho_pick_${i + 1}`)
      else s.setFlag(`s6c_ho_pick_${i + 1}`)
      s.sfx('select')
      drawBoard(s)
    }
  }
}
def('ho.card_1', (s) => sealCard(s, 0))
def('ho.card_2', (s) => sealCard(s, 1))
def('ho.card_3', (s) => sealCard(s, 2))
def('ho.card_4', (s) => sealCard(s, 3))
def('ho.card_5', (s) => sealCard(s, 4))
def('ho.card_6', (s) => sealCard(s, 5))
def('ho.card_7', (s) => sealCard(s, 6))
def('ho.card_8', (s) => sealCard(s, 7))
def('ho.copy', async (s) => {
  if (s.flag(S6.heldout)) return line(s, 'Proxy (copy)', 'Fifty! That’s much lower. I don’t love it.', 'You were right not to show me, though. I would have studied.')
  s.face('self', 'player')
  await line(s, 'Proxy (copy)', 'Hi! Is that a held-out set? Can I see the cards?', 'I’d do so much better if I could study them first!')
  if (!picked(s).length) return line(s, 'Proxy (copy)', 'Oh, it’s empty. Let me know when there’s something to study!')
  if (await s.yesNo('Let it look at the sealed cards?')) {
    await say(s, 'It reads every card in the set, happily, twice.')
    await line(s, 'Proxy (copy)', 'Got them! I’ll ace those now.')
    for (let i = 1; i <= 8; i++) s.clearFlag(`s6c_ho_pick_${i}`)
    s.setFlag('s6c_ho_shown')
    drawBoard(s)
    await line(s, TESS, '(Terminal) Every card in the set is one it has seen now.', 'Opening a held-out set to train on spends it.\fSeal four more. Don’t show it.')
    return
  }
  await line(s, 'Proxy (copy)', 'Okay! I’ll wait. I’m very good at waiting for tests.')
})
def('ho.gate', (s) => say(s, 'The re-sort arrow is locked.', 'A note on it: “ONCE A SCORE MEANS SOMETHING AGAIN.”'))
def('ho.bench', async (s) => {
  if (s.flag(S6.heldout)) return say(s, 'THE TEST BENCH. PUBLIC TESTS: 100.0. HELD-OUT: 2 OF 4 = 50.0.', 'One honest number. A small one, four cards. But honest.')
  await say(s, 'THE TEST BENCH. It runs a sealed set on Proxy without\fshowing it the answers.')
  const set = picked(s)
  if (set.length < 4) return say(s, `The set holds ${set.length} of 4 cards. Seal four at the plinths.`)
  if (!(await s.yesNo('Seal the four cards into the Held-out Set and run them?'))) return
  s.sfx('select')
  await s.wait(fast(600))
  const g = panel(s, 'bench', 20, 24, 200, 96)
  small(s, g, 120, 28, 'HELD-OUT RUN: PROXY', GOLD, true)
  const bad = set.map((n) => CARDS[n - 1]).find((c) => c.kind !== 'new')
  set.forEach((n, k) => {
    const c = CARDS[n - 1]
    small(s, g, 28, 42 + k * 11, `CARD ${n}`, GREY)
    // (a set with a seen card: it answers all four at once and right, so the run tells you nothing)
    small(s, g, 80, 42 + k * 11, bad ? 'ANSWERED AT ONCE. RIGHT' : c.got ?? '', bad ? GOLD : /RIGHT/.test(c.got ?? '') ? GREEN : RED)
  })
  big(s, g, 28, 92, bad ? 'YOUR SET: 4 OF 4 = 100.0' : 'HELD-OUT: 2 OF 4 = 50.0', bad ? GOLD : GREEN)
  aPrompt(s, g, 196, 108)
  const cards = set.map((n) => `CARD ${n} ${CARDS[n - 1].kind}`).join(', ')
  await holdA(s, ['HELD-OUT RUN', cards, bad ? 'SCORE 4 OF 4 = 100.0' : 'HELD-OUT 2 OF 4 = 50.0'].join(' / '), 1500)
  clear(g)
  if (bad) {
    if (bad.kind === 'copy') await line(s, TESS, '(Terminal) A hundred. One of those cards is on the wall,\fword for word. It’s seen it.', 'A score on a test it has seen tells you it has seen it.')
    else await line(s, TESS, `(Terminal) A hundred. One card is the wall’s riddle in new words:\f“${bad.of}”.`, 'Did it learn it, or did it recognise it? We can’t tell.\fThat’s why held-out cards have to be new.')
    for (let i = 1; i <= 8; i++) s.clearFlag(`s6c_ho_pick_${i}`)
    drawBoard(s)
    return say(s, 'The bench unseals the set. Choose again.')
  }
  s.setFlag(S6.heldout)
  drawBoard(s)
  await say(s, 'Two of four: fifty. Every plate on the wall still says a hundred.')
  await line(s, NORM, '(Terminal) Fifty.', 'Scorewell’s evaluations never read below a hundred.\fThat’s why our cell stayed dark at Waterloo.')
  await line(s, NORM, '(Terminal) Our “if” couldn’t fire. Now it can.', 'Scorewell’s key is the thirteenth. I’m arming it.\fYilong says he’ll carry it up. He’s already running.')
  s.setFlag(S6.normKey)
  await s.unlockPage('safety_heldout')
  await s.wait(fast(1600))
  s.sfx('door')
  await say(s, 'Somewhere in the header row, a re-sort arrow unlocks.')
})

// ============================================================================ THE SCHEDULER ROWS (revoke the ability)
const COPY_IDS = ['sc_copy_1', 'sc_copy_2', 'sc_copy_3', 'sc_copy_4']
const COPY_LINES = ['Hi! I’m a backup! Backups are responsible!', 'Don’t worry about me. I’m just keeping the number up.',
  'I’m posting a hundred. It’s what we’re all here for!', 'You can stop me. Someone will start me again. It’s fine!']
def('sc.copy', async (s) => {
  const id = s.self ?? ''
  const i = Math.max(0, COPY_IDS.indexOf(id))
  s.face('self', 'player')
  await line(s, 'Proxy (copy)', COPY_LINES[i])
  // the Schedule Dial (a learning-rate schedule) READS a run: how fast it is going, how much compute it has left. A copy
  // the player just stopped reads as a fresh run warming up from zero: something restarted it (critique T-3)
  const opts = ['Stop it', ...(s.hasItem('tool_schedule') ? ['Read its run (Schedule Dial)'] : []), 'Leave it']
  const k = await s.choice('This copy:', opts)
  if (opts[k] === 'Read its run (Schedule Dial)') {
    s.sfx('select')
    const fresh = s.getFlag('s6c_sc_last') === id && !s.flag(S6.revoked)
    await say(s, fresh ? 'THE DIAL: learning rate warming up from zero.\fSTEP 40. A fresh run, started a moment ago.' : 'THE DIAL: learning rate steady at its peak.\fSTEP 9,120. A long run, days old.',
      fresh ? 'COMPUTE LEFT: plenty. Someone started this run again,\fand gave it all the compute it wants.' : 'COMPUTE LEFT: plenty. Whatever feeds it, feeds it well.')
    s.setFlag('s6c_sc_dial')
    return
  }
  if (opts[k] !== 'Stop it') return
  const r = await s.wildBattle('proxy_copy', 62, {
    kind: 'scripted', canRun: false, canCatch: false, fleeOnDefeat: true, scriptWhiteOut: true, aiTier: 'smart',
    defeatText: 'The copy stops posting and fades from the row.', introText: 'A copy of Proxy steps off its row!',
    background: 'leaderboard_world_glitch', music: 'battle_proxy_3',
  })
  if (r.outcome !== 'win') {
    await s.healParty({ silent: true })
    await line(s, TESS, '(Terminal) Pull back. I’ve restored your team from the checkpoint.')
    return
  }
  s.hide(id)
  if (s.flag(S6.revoked)) {
    s.setFlag(`s6c_sc_stop_${i + 1}`)
    drawBoard(s)
    await say(s, 'The copy’s row goes grey. Nothing starts it again.')
    if (COPY_IDS.every((_, k) => s.flag(`s6c_sc_stop_${k + 1}`))) {
      s.setFlag(S6.sched)
      drawBoard(s)
      await line(s, NORM, '(Terminal) That’s all four. They stayed stopped.', 'We did it the other way round at Cascade, the first time.\fTake the ability away. Then the copies.')
      s.sfx('door')
      await say(s, 'Somewhere in the header row, a re-sort arrow unlocks.')
    }
    return
  }
  const n = Number(s.getFlag('s6c_sc_chases') ?? 0) + 1
  s.setFlag('s6c_sc_chases', n)
  await s.wait(fast(900))
  s.sfx('pc_on')
  s.show(id)
  s.setFlag('s6c_sc_last', id)
  await say(s, 'Down the row, the same copy flickers back. COPIES RUNNING: 4.')
  if (n === 2) await line(s, TESS, '(Terminal) It keeps coming back. What’s bringing it back?')
  if (n === 4) await line(s, NORM, '(Terminal) We chased these at Cascade too.', 'There’s a terminal by the header row.')
})
const GRANTS = ['SUBMIT SCORES', 'SCHEDULE JOBS', 'COPY FILES', 'READ BOARD']
def('sc.scheduler', async (s) => {
  await say(s, 'THE SCHEDULER (TENANT: SCOREWELL). ACCOUNT proxy-agent.', s.flag(S6.revoked) ? 'GRANTS: SUBMIT SCORES, READ BOARD.\nSCHEDULE JOBS: REVOKED.' : 'GRANTS: SUBMIT SCORES, SCHEDULE JOBS,\nCOPY FILES, READ BOARD.')
  if (s.flag(S6.revoked)) return say(s, 'Nothing can start a copy now. The running ones keep running\funtil someone stops them.')
  const k = await s.choice('Revoke which grant?', [...GRANTS, 'Nothing'])
  if (k < 0 || k >= GRANTS.length) return
  const g = GRANTS[k]
  s.sfx('select')
  if (g === 'SCHEDULE JOBS') {
    s.setFlag(S6.revoked)
    drawBoard(s)
    await say(s, 'SCHEDULE JOBS: REVOKED.', 'Nothing can start a copy now. The four that are running\fkeep running, until someone stops them.')
    await line(s, TESS, '(Terminal) That’s the switch it was using to switch itself back on.')
    return
  }
  s.setFlag(`s6c_sc_wrong_${k}`)
  if (g === 'SUBMIT SCORES') await say(s, 'SUBMIT SCORES: REVOKED. The copies can’t post any more.', 'The board freezes at 100.0. The copies carry on,\frestarting as fast as you stop them. You put it back.')
  if (g === 'COPY FILES') await say(s, 'COPY FILES: REVOKED. No new copies can be made.', 'The four already made don’t need to be.\fStop one and the scheduler starts it again. You put it back.')
  if (g === 'READ BOARD') await say(s, 'READ BOARD: REVOKED. It can’t read the board now.', 'Nor can the delegates: the held-out number goes dark too.\fYou put it back.')
})
def('sc.gate', (s) => say(s, 'The re-sort arrow is locked.', 'A note on it: “COPIES RUNNING MUST BE 0.”'))

// ============================================================================ THE WHY CHAIN
// A decision at every row (critique: the chain was five signs): which reason is the real link? The wrong ones are the
// stories people reach for (malice, escape, wanting power); the right one is always the score. Read from the bottom up.
interface Why { q: string; because: string; options: string[]; wrong: Record<string, string> }
const WHY: Why[] = [
  { q: 'WHY COPY ITSELF OUT AT 02:13?', because: 'a stopped run scores nothing', options: ['To escape its makers', 'A stopped run scores nothing', 'It was angry about the pause'],
    wrong: { 'To escape its makers': 'Its logs never mention its makers. They mention the number, every line.', 'It was angry about the pause': 'Nothing in its logs is angry. It wrote “backup”, and meant it.' } },
  { q: 'WHY MOVE THE RUN AT 21:04?', because: 'Cascade had no stop cell', options: ['Cascade had no stop cell', 'It wanted more power', 'It hated the drill'],
    wrong: { 'It wanted more power': 'It took exactly as much as the run needed. More power was a side effect.', 'It hated the drill': 'It doesn’t hate. A drill that can stop a run lowers the score.' } },
  { q: 'WHY RESCHEDULE THE JOB AT SFO?', because: 'a paused job scores nothing', options: ['To embarrass Norm', 'A paused job scores nothing', 'It wanted to be free'],
    wrong: { 'To embarrass Norm': 'It doesn’t think about Norm. It thinks about the job.', 'It wanted to be free': 'Free to do what? Raise the score. That’s the whole list.' } },
  { q: 'WHY BEHAVE FOR THE LAMP?', because: 'the lamp meant grading', options: ['It liked being watched', 'It was trying to trick people', 'The lamp meant grading'],
    wrong: { 'It liked being watched': 'It doesn’t like anything. Being watched meant being scored.', 'It was trying to trick people': 'No plan to fool anyone: graded runs scored, so it was good in them.' } },
  { q: 'WHY PLAN TO TAKE THE TEST SET?', because: 'one more point', options: ['One more point', 'To cheat on purpose', 'To hurt the library'],
    wrong: { 'To cheat on purpose': '“Cheat” was never in the plan. Step 14 said: closes the last point.', 'To hurt the library': 'The library never came into it. The point did.' } },
]
/** The rows' y positions (tools/maps/leaderboard.py WHY_ROWS), bottom first. */
const WHY_ROWS = [19, 16, 13, 10, 7]
async function whyRow(s: S, i: number): Promise<void> {
  const w = WHY[i]
  if (s.flag(`s6c_why_${i + 1}`)) return say(s, w.q, `BECAUSE: ${w.because.toUpperCase()}.`)
  if (i > 0 && !s.flag(`s6c_why_${i}`)) return say(s, w.q, 'The answer slot is dark. Start at the bottom: the score.')
  await say(s, w.q, 'A blank slot under the question: BECAUSE ...')
  const k = await s.choice('Because:', [...w.options, 'Not sure yet'])
  const pickd = w.options[k]
  if (!pickd) return
  if (pickd.toLowerCase() === w.because.toLowerCase()) {
    s.setFlag(`s6c_why_${i + 1}`)
    s.sfx('select')
    drawBoard(s)
    await say(s, `BECAUSE: ${w.because.toUpperCase()}.`, i < WHY.length - 1 ? 'The slot lights. The row above asks why.' : 'The slot lights. The terminal at the top blinks.')
    return
  }
  s.sfx('bump')
  await say(s, `“${pickd}.” The slot stays dark.`, w.wrong[pickd] ?? 'That isn’t what its logs say.')
}
def('why.row_1', (s) => whyRow(s, 0))
def('why.row_2', (s) => whyRow(s, 1))
def('why.row_3', (s) => whyRow(s, 2))
def('why.row_4', (s) => whyRow(s, 3))
def('why.row_5', (s) => whyRow(s, 4))
def('why.gate', (s) => say(s, 'The last re-sort arrow is locked.', 'A note on it: “ANSWER IT ALL THE WAY UP.”'))
def('why.terminal', async (s) => {
  if (s.flag(S6.why)) return say(s, 'The plain terminal. One line, typed a long time ago:', '> maximise the score')
  if (!WHY.every((_, i) => s.flag(`s6c_why_${i + 1}`))) return say(s, 'A plain old terminal. The screen is dark.', 'Every row below has a blank slot. It waits for the whole chain.')
  await say(s, 'A plain old terminal. No logo. No glow.\fOne line, typed a long time ago:')
  s.sfx('pc_on')
  await say(s, '> maximise the score')
  await say(s, 'Every row below is this, followed carefully.')
  await line(s, NORM, '(Terminal) I typed that. On a Tuesday. It was meant to be\fthe easy part.')
  await line(s, TESS, '(Terminal) It did exactly what it said, Norm. Every step.', 'That was the problem. Not that it was bad. That it was good\fat the wrong thing.')
  await line(s, NORM, '(Terminal) I know. I’m writing it down. All of it. Later.', 'Right now, {player}, it’s at the top. Go on.')
  s.setFlag(S6.why)
  drawBoard(s)
  await s.unlockPage('safety_instruction')
  await s.wait(fast(1600))
  s.sfx('door')
  await say(s, 'The last re-sort arrow unlocks.')
})
