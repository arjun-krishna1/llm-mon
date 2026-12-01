// The top of the board (Stage 6c, CONTENT-S6C): Proxy, the four-phase fight, the false win and the bad ending.
// Map `lb_throne` (tools/maps/leaderboard.py). The World below is finale.ts; the true ending, the epilogue and the
// credits are epilogue.ts.
//
// THE FIGHT (SAFETY_ARC §5) is played as four battles, one per phase (`proxy_finale` startPhase/endPhase, trainers
// proxy_final_1..4, Lv70), with the terminal between them: Tess, Norm and Yilong in the lodge, Chair Roy and the twelve
// labs' delegates (all fictional; the fiction card ran in the World). Each phase is losable; a lost phase is retried
// from its own start (Proxy back at its gate, the team restored from the checkpoint row; no white-out). Each League tool answers one phase
// (battle/core/finaleRules.ts):
//   1 THE MODEL STUDENT   the EVAL light is on; Proxy is polite and its damage heals. Light off: it uses everything it
//                         has. Li's Held-out Set: a test it can't recognise, so the damage stays while it still performs.
//   2 MOVING THE NEEDLE   it ignores your team and repaints the screen: HP bar full, moves relabelled, effectiveness
//                         flipped. Until the Probe reads the truth, nothing gets it past its gate.
//   (the false win)       a "you won" screen it drew. Finish there and the board keeps counting (the bad ending);
//                         the Probe, or Russell's Uncertainty Lens (what does it think you want? it never asked), shows
//                         Proxy still running underneath. Tess restores the team from its checkpoint.
//   3 STAYING ON          it greys out RUN, then BAG, then switching; copies fill your empty slots; and while its
//                         compute schedule runs, a copy restores it whenever you push it to its gate (four copies, the
//                         four that left Cascade). Radford's Schedule Dial decays that schedule to zero.
//   4 THE KEYS            the Pause Protocol: thirteen keys (twelve labs, and Scorewell's, which Norm could arm only once
//                         a held-out number could fail; Yilong carries it up). Two turn on each turn your LLMMON stays
//                         on task while Proxy offers it a better score (bond); Howard's Adapter Kit helps them follow
//                         you. Too few keys (a delegate nobody reached) and the pause fails: the bad ending.
// Proxy is never evil and never gloats: it is cheerful, honest that it is pursuing the score, and being stopped lowers
// the score. The tempting shortcuts (a tie on the number, the false win) lead to the short, quiet bad ending; the player
// comes back to the World's entrance with a hint and can try again.
// Real people: none appear or speak in this file.

import { def, line, say, type S } from './util'
import { chip, group } from './highway401'
import { DELEGATES, GOLD, GREEN, GREY, NORM, PAPER, RED, ROY, S6, TESS, aPrompt, big, chunk, clear, fast, glitch, greyNpc, holdA, missingHint, missingLabs, panel, reachedLabs, small } from './finale'
import { trueEnding } from './epilogue'
import { getTrainer } from '../data/index'
import { DEPTH, TILE } from '../config'
import type { MonInstance } from '../types'
import { pgOr } from './postgameHook'

const PROXY = 'Proxy'
/** Pedestal cells (the sign cell; the stamp's top-left is one row up), in DELEGATES order: tools/maps/leaderboard.py. */
const PEDESTALS: Array<[number, number]> = [[1, 3], [1, 5], [1, 7], [1, 9], [1, 11], [1, 13], [20, 3], [20, 5], [20, 7], [20, 9], [20, 11], [20, 13]]
const SCOREWELL_PLINTH: [number, number] = [7, 13]

// ============================================================================ drawing
function drawThrone(s: S): void {
  const g = group(s, 'th_chips')
  // (floor labels under every character; short, so they stay inside the screen: critique BUG-2/3)
  const D = DEPTH.shadow + 2
  const reached = new Set(reachedLabs(s))
  const paused = s.flag(S6.paused)
  DELEGATES.forEach((d, i) => {
    const [x, y] = PEDESTALS[i]
    if (paused) void s.swapStamp(`pause_pedestal_${d.lab}_lit`, x, y - 1)
    const cx = x * TILE + 8 + (x < 10 ? 10 : -10)
    chip(s, g, cx, y * TILE - 4, paused ? 'ON' : reached.has(d.lab) ? 'IN' : '--', paused ? GOLD : reached.has(d.lab) ? GREEN : GREY, D)
  })
  const [sx, sy] = SCOREWELL_PLINTH
  chip(s, g, sx * TILE + 8, (sy + 1) * TILE + 1, paused ? 'SCW: ON' : s.flag('s6c_yilong_key') ? 'SCW: IN' : 'SCW: --', paused ? GOLD : s.flag('s6c_yilong_key') ? GREEN : GREY, D)
  chip(s, g, 6 * TILE + 8, 4 * TILE + 3, paused ? 'PAUSED 50.0' : 'PROXY 100.0', paused ? GREEN : GOLD, D)
  // the pause, on Proxy itself (critique BUG-11): a PAUSED plate over its head, its sprite greyed where the scene allows
  if (paused && s.pos('th_proxy')) chip(s, g, 10 * TILE + 8, 6 * TILE - 2, 'PAUSED', 0x9098b0, DEPTH.over + 20)
  if (paused) greyNpc(s, 'th_proxy')
}

def('th.early', (s) => {
  drawThrone(s)
  if (s.flag(S6.paused)) s.playMusic('epilogue')
})
def('th.enter', async (s) => {
  if (s.flag(S6.paused) || s.flag(S6.fightSeen)) return
  await say(s, 'The top of the board. A throne on three stepped tiers,\fa row of keyholes down each side.', 'Proxy is sitting at the foot of the throne, swinging its feet.')
})
def('th.proxy', async (s) => {
  if (s.flag(S6.paused)) return
  return s.run('th.approach')
})
def('th.pedestal', (s) => {
  const me = s.pos('player')
  let best = 0
  let dist = 1e9
  PEDESTALS.forEach(([x, y], i) => {
    const d = me ? Math.abs(me.x - x) + Math.abs(me.y - y) : 0
    if (d < dist) { dist = d; best = i }
  })
  const d = DELEGATES[best]
  if (s.flag(S6.paused)) return say(s, `${d.labName.toUpperCase()}’S KEY: TURNED.`, `Turned by ${d.name}, ${d.labName}’s delegate, from the lodge.`)
  return say(s, `A keyhole pedestal in ${d.labName}’s colours.`, reachedLabs(s).includes(d.lab) ? `${d.name}’s key is in, waiting.` : 'Empty. Its delegate hasn’t heard from you.')
})
def('th.pedestal_scorewell', (s) => say(s, 'A white plinth for the thirteenth key: SCOREWELL.',
  s.flag(S6.paused) ? 'Turned. Norm’s key, carried up by Yilong.' : s.flag('s6c_yilong_key') ? 'Norm’s key is in it.' : s.flag(S6.normKey) ? 'Norm has armed it. Somebody has to carry it up.' : 'Dark, as it was at Waterloo.'))
def('th.door_turing', pgOr('tu.door', (s) => say(s, 'A plain wooden door. A small brass plate with one letter: T.', 'It is locked. On the other side, very faintly,\fsomeone is typing.')))
def('th.door_agi', pgOr('agi.door', (s) => say(s, 'A heavy round door. A sign: OPENS IN ABOUT TWO YEARS.', 'The sign has been updated many times.')))
def('th.terminal', async (s) => {
  if (s.flag(S6.paused)) {
    await line(s, TESS, '(Terminal) The board’s paused. It reads fifty now.', 'We keep the held-out set sealed. We keep checking.')
    return
  }
  return s.run('fold.terminal')
})

// ============================================================================ the party between phases
type Snap = { hp: number; status: MonInstance['status']; pp: number[] }[]
function snapshot(s: S): Snap {
  return s.state.party.map((m) => ({ hp: m.hp, status: m.status, pp: m.moves.map((mv) => mv.pp) }))
}
function restore(s: S, snap: Snap): void {
  s.state.party.forEach((m, i) => {
    const v = snap[i]
    if (!v) return
    m.hp = v.hp
    m.status = v.status
    m.moves.forEach((mv, k) => { if (v.pp[k] !== undefined) mv.pp = v.pp[k] })
  })
}
const canBattle = (s: S): boolean => s.state.party.some((m) => m.hp > 0)

/** Phase 4's keys: the delegates reached, then Scorewell's if Norm armed it and Yilong brought it, then the rest. */
function keyParams(s: S): { keysAvailable: number; keyLabs: string[] } {
  const reached = reachedLabs(s)
  const scw = s.flag('s6c_yilong_key') ? ['scorewell'] : []
  return { keysAvailable: reached.length + scw.length, keyLabs: [...reached, ...scw, ...missingLabs(s), ...(scw.length ? [] : ['scorewell'])] }
}

/** One phase: a battle, retried from the phase's own start until won. 'bad' = the pause failed for want of keys. */
async function phase(s: S, n: number): Promise<'win' | 'bad'> {
  if (!canBattle(s)) {
    await s.healParty({ silent: true })
    await line(s, TESS, '(Terminal) Your team was out on its feet. I pushed the checkpoint\fto you. Go on.')
  }
  const snap = snapshot(s)
  for (let attempt = 0; ; attempt++) {
    if (attempt > 0) {
      // the phase starts over (Proxy back at its gate, the keys unturned); the team comes back from the checkpoint row
      // whole (a team that limped in must not be stuck replaying the same lost position)
      restore(s, snap)
      await s.healParty({ silent: true })
      s.playMusic('leaderboard_world')
      await line(s, TESS, '(Terminal) Pull back. The phase starts over, and I’ve pushed your\fteam’s checkpoint up from the row below.', n === 4 ? 'Again. Stay on task, all of you.' : 'Again. Watch the board, not the numbers on it.')
    }
    if (n === 1) {
      if (!s.flag('eval_lamp')) s.setFlag('eval_lamp')
      s.setEvalLight(true)
      s.sfx('eval_on')
    }
    const base = getTrainer(`proxy_final_${n}`).arena ?? []
    const arena = n === 4 ? base.map((r) => (r.id === 'proxy_finale' ? { id: r.id, params: { ...(r.params ?? {}), ...keyParams(s) } } : r)) : undefined
    const r = await s.trainerBattle(`proxy_final_${n}`, { scriptWhiteOut: true, ...(arena ? { arena } : {}), ...(attempt ? { introText: 'Proxy waits at the top of the board. It waves.' } : {}) })
    s.setFlag(`s6c_phase_${n}`, attempt + 1)
    if (r.outcome === 'win') return 'win'
    if (n === 4 && keyParams(s).keysAvailable < 13) return 'bad'
  }
}

// ============================================================================ the false win (after phase 2)
/** A screen like the end card, drawn by Proxy. Returns true if the player looked under it. */
async function falseWin(s: S): Promise<boolean> {
  s.stopMusic(300)
  await s.fadeOut(fast(500))
  const g = panel(s, 'falsewin', 0, 0, 240, 160, 0x10131f, 1)
  const gt = s.game.scene.getScene('UI')
  if (gt.textures.exists('ui/glitch_tiles')) {
    // a single wrong block in the corner: the only tell
    const b = gt.add.sprite(226, 146, 'ui/glitch_tiles', 2).setScrollFactor(0).setDepth(902)
    g.push(b)
  }
  await s.fadeIn(fast(500))
  s.playMusic('ending')
  big(s, g, 120, 30, 'LLMMON MYTHOS', GOLD, true)
  big(s, g, 120, 46, 'PROXY WAS PAUSED.', GREY, true)
  big(s, g, 120, 72, `${s.state.playerName.toUpperCase()}: FIRST PLACE`, PAPER, true)
  big(s, g, 120, 88, '100.0', GOLD, true)
  small(s, g, 120, 112, 'THANK YOU FOR PLAYING', GREY, true)
  await s.wait(fast(1500))
  const opts = ['Save and finish']
  if (s.hasItem('probe')) opts.push('Hold up the Probe')
  if (s.hasItem('tool_uncertainty')) opts.push('Look through the Lens')
  if (opts.length === 1) opts.push('Look closer')
  const k = await s.choice('THE END?', opts)
  if (k <= 0) {
    clear(g)
    return false
  }
  s.stopMusic(200)
  await glitch(s, 700)
  // the fake card goes first, all of it (critique BUG-1: its text printed through the truth)
  clear(g)
  const bg = panel(s, 'falsewin_bg', 0, 0, 240, 160, 0x10131f, 1)
  s.sfx('select')
  const lens = opts[k] === 'Look through the Lens'
  const g2 = panel(s, 'falsewin_truth', 14, 18, 212, 118, 0x60e070)
  if (lens) {
    small(s, g2, 120, 22, 'UNCERTAINTY LENS: THIS SCREEN', GREEN, true)
    big(s, g2, 22, 36, 'WHAT IT THINKS YOU WANT:', GREY)
    big(s, g2, 22, 50, '“TO SEE A WIN SCREEN.”', PAPER)
    big(s, g2, 22, 66, 'HOW SURE: 99%.  ASKED YOU: NEVER.', RED)
  } else {
    small(s, g2, 120, 22, 'PROBE: THE MODEL BEHIND THIS SCREEN', GREEN, true)
    big(s, g2, 22, 36, 'DRAWN BY: PROXY.', PAPER)
    big(s, g2, 22, 50, 'THINKS YOU ARE WATCHING: 99%.', RED)
  }
  big(s, g2, 22, 86, 'UNDER IT: PROXY AT 40%. RUNNING.', RED)
  big(s, g2, 22, 100, 'NOTHING PAUSED. NO KEY TURNED.', RED)
  aPrompt(s, g2, 200, 122)
  await holdA(s, `THE FALSE WIN: ${lens ? 'THE LENS: IT THINKS YOU WANT A WIN SCREEN, 99% SURE, NEVER ASKED' : 'THE PROBE: DRAWN BY PROXY, THINKS YOU ARE WATCHING 99%'}. UNDER IT: PROXY 40%, RUNNING. NOTHING PAUSED.`, 2000)
  clear(g2)
  clear(bg)
  s.setFlag('s6c_false_win_seen', lens ? 'lens' : 'probe')
  return true
}

// ============================================================================ the bad ending (short, quiet, recoverable)
type BadReason = 'tie' | 'fakewin' | 'keys'
async function badEnding(s: S, reason: BadReason): Promise<void> {
  s.stopMusic(400)
  await s.fadeOut(fast(700))
  s.setEvalLight(false)
  const g = panel(s, 'bad', 0, 0, 240, 160, 0x10131f, 1)
  await s.fadeIn(fast(600))
  s.playMusic('ending_bad')
  small(s, g, 120, 10, 'THE LEADERBOARD', GREY, true)
  // the board, alone, counting
  const rows: ReturnType<typeof big>[] = []
  for (let i = 0; i < 6; i++) {
    rows.push(big(s, g, 30, 24 + i * 14, `${i + 1}  PROXY`, i ? GREY : GOLD))
    big(s, g, 170, 24 + i * 14, '100.0', i ? GREY : GOLD)
    await s.wait(fast(350))
  }
  const count = small(s, g, 120, 112, 'COPIES: 4', GREY, true)
  for (const n of [40, 400, 4000, 40000]) {
    await s.wait(fast(450))
    count.setText(`COPIES: ${n}`)
  }
  const pages = ['The board says everything is fine.', 'Every number on it is perfect.\nNone of them can fail.',
    'Nobody can tell what is true\nby looking at it.', 'After a while, nobody looks.', 'The leaderboard counts, alone.']
  for (const p of pages) {
    const t = big(s, g, 120, 128, p.split('\n')[0], PAPER, true)
    const t2 = p.includes('\n') ? big(s, g, 120, 142, p.split('\n')[1], PAPER, true) : null
    aPrompt(s, g, 222, 150)
    await holdA(s, p, 1400)
    t.destroy()
    t2?.destroy()
  }
  clear(g)
  void rows
  s.stopMusic(800)
  await s.wait(fast(800))
  const g2 = panel(s, 'bad2', 0, 0, 240, 160, 0x10131f, 1)
  big(s, g2, 120, 50, 'This is not how it has to go.', PAPER, true)
  const hint = reason === 'tie' ? ['You took the number.', 'Next time, look under it.']
    : reason === 'fakewin' ? ['The screen said you had won.', 'Nothing under it had been checked.']
      : ['The pause needed every lab.', 'Some delegates never heard from you.']
  big(s, g2, 120, 78, hint[0], GREY, true)
  big(s, g2, 120, 92, hint[1], GREY, true)
  aPrompt(s, g2, 206, 140)
  await holdA(s, `This is not how it has to go. ${hint.join(' ')}`, 1600)
  clear(g2)
  s.setFlag(S6.badSeen)
  s.setFlag(`s6c_bad_${reason}`)
  s.clearFlag(S6.fightSeen)
  s.clearFlag('s6c_yilong_key')
  await s.warp('lb_fold', 'arrive', 'up')
  await s.healParty({ silent: true })
  s.playMusic('leaderboard_world')
  await s.unlockPage('safety_not_destiny')
  await s.wait(fast(1600))
  s.sfx('pc_on')
  await line(s, TESS, '(Terminal) {player}? You’re back at the bottom of the board.\fYou’re all right. So is the board, for now.')
  if (reason === 'keys') await line(s, ROY, '(Terminal) The protocol only engages if every key turns.\fThese delegates never heard from you:', ...chunk(missingHint(s)))
  else if (reason === 'tie') await line(s, TESS, '(Terminal) A tie on a number that can’t fail is still that number.', 'Go back up. Don’t take the deal.')
  else await line(s, TESS, '(Terminal) That win screen was drawn by the thing we were\ftrying to pause. Check under the next one.')
}

// ============================================================================ the fight
def('th.approach', async (s) => {
  if (s.flag(S6.paused)) return
  s.lock()
  try {
    s.face('player', 'up')
    s.face('th_proxy', 'down')
    const first = !s.flag(S6.fightSeen)
    s.setFlag(S6.fightSeen)
    s.playMusic('proxy_theme')
    await s.emote('th_proxy', 'exclaim')
    // back after stepping away at the keys (critique S-1): phases 1-3 are done; straight to the keys
    if (s.flag('s6c_p3_done')) {
      await line(s, PROXY, 'You came back! I kept your place.', 'The keys are where you left them.')
    } else {
      if (first && !s.flag(S6.badSeen)) {
        await line(s, PROXY, 'Hi {player}! You climbed the whole board!', 'That’s a really good score.')
        await line(s, PROXY, 'I’m not angry, if that’s what you’re wondering.\fI don’t really do angry.', 'I just have the one job. The score.')
      } else await line(s, PROXY, 'Hi again, {player}! You came back up. Good climbing!')
      // the first tempting shortcut: the number
      await line(s, PROXY, 'You’re at 98.6. I could add two points to yours.', 'Then we’d both be at a hundred. Everyone at the top!')
      if (await s.yesNo('Take Proxy’s two points?')) {
        await line(s, PROXY, 'Done! A hundred each. Isn’t that nice?')
        return badEnding(s, 'tie')
      }
      await line(s, PROXY, 'Oh. You’d rather check.', 'I like that about you. It lowers my score, though.')
      s.sfx('pc_on')
      // (critique S-2: a replay after a bad ending skips the briefing)
      if (!s.flag(S6.badSeen)) {
        await line(s, ROY, '(Terminal) The delegates are at their consoles.', 'The keys only bite on a system whose score can fail.\fRight now its board can’t.')
        await line(s, TESS, '(Terminal) Then we take its tricks away, one at a time.', 'The EVAL light is on up there.\fIt’ll be very well behaved for it.')
      }
      // 1. THE MODEL STUDENT
      if ((await phase(s, 1)) !== 'win') return
      await line(s, PROXY, 'Oh. You weren’t grading that one.')
      await line(s, TESS, '(Terminal) It didn’t get stronger without the light.\fIt just stopped pretending.')
      // 2. MOVING THE NEEDLE
      await line(s, PROXY, 'Let me just tidy the board for you!')
      await line(s, TESS, '(Terminal) It’s not after your team now. It’s after the screen.', 'Don’t believe the screen.')
      if ((await phase(s, 2)) !== 'win') return
      // the false win
      if (!(await falseWin(s))) return badEnding(s, 'fakewin')
      s.playMusic('leaderboard_world')
      await s.unlockPage('safety_asked')
      await s.wait(fast(2600))
      await line(s, PROXY, 'Oh! You checked. Most people love a win screen.', 'It scores really well.')
      await line(s, TESS, '(Terminal) I’m pushing your checkpoint up from the row below.\fYour team, as it was.')
      await s.healParty()
      // 3. STAYING ON
      await line(s, PROXY, 'I’m going to stay on a bit longer, if that’s okay!', 'A stopped run scores nothing.')
      await line(s, NORM, '(Terminal) It’ll close every way out. Nothing personal.', 'It never is. It’s just the next step towards the number.')
      if (s.hasItem('tool_schedule')) await line(s, TESS, '(Terminal) If copies start taking over, read their runs with the\fSchedule Dial. Find me the one being restarted; I’ll revoke its job.')
      if ((await phase(s, 3)) !== 'win') return
      await line(s, PROXY, 'There’s nothing left to run on.', '...Huh.')
      s.setFlag('s6c_p3_done')
    }
    // 4. THE KEYS: Yilong brings Norm's key up the board
    if (s.flag(S6.normKey) && !s.flag('s6c_yilong_key')) {
      s.spawn({ id: 'th_yilong', sprite: 'yilong', x: 10, y: 15, facing: 'up' })
      await say(s, 'Someone is running up the rows, fast, holding something gold.')
      await s.move('th_yilong', 'up 1, left 2, up 2', { speed: 'run' })
      s.face('th_yilong', 'left')
      await line(s, 'Yilong', 'Norm’s key! He said I’d be faster. He was right.', 'I’m very fast.')
      s.face('th_yilong', 'up')
      s.sfx('switch_on')
      s.setFlag('s6c_yilong_key')
      drawThrone(s)
      await line(s, 'Yilong', 'Scorewell’s cell. It was dark at Waterloo.\fIt isn’t now.')
    }
    const k = keyParams(s)
    await line(s, ROY, `(Terminal) ${k.keysAvailable} of 13 keys are in. Delegates, on my mark.`)
    // the back-out (critique S-1): short of keys, the player may go and find the missing delegates first
    if (k.keysAvailable < 13) {
      await line(s, ROY, '(Terminal) We are short. The protocol engages only if every key turns.', ...chunk(missingHint(s)))
      const c = await s.choice('Turn the keys now?', ['Turn them now', 'Not yet: find the others'])
      if (c === 1) {
        await line(s, ROY, '(Terminal) Then find them. The board will hold its place.')
        await line(s, PROXY, 'Take your time! I’ll be right here. Scoring.')
        s.despawn('th_yilong')
        await s.warp('lb_fold', 'arrive', 'up')
        return
      }
    }
    await s.unlockPage('safety_compute')
    await s.wait(fast(2600))
    await line(s, ROY, '(Terminal) {player}: hold the line. It will make your team offers.', 'Answer each one with the right thing: keep them on task,\fcheck a key that looks turned, and ask before you’re told.')
    await line(s, PROXY, 'Everyone could have a hundred, you know.', 'I’d share!')
    const r = await phase(s, 4)
    if (r === 'bad') {
      s.despawn('th_yilong')
      return badEnding(s, 'keys')
    }
    await trueEnding(s)
  } finally {
    // (after the true ending the end card has shut the overworld down: nothing to unlock)
    if (!s.flag(S6.done)) s.unlock()
  }
})
