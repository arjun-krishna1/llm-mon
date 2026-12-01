// The Champion and the Hall of Fame (Stage 6b, CONTENT-S6B).
//
//   league_champion  Prof. Karpathy's lecture theatre. The blackboard holds the final exam: six questions, one per stop
//                    of the course in lecture order, each a gym's rule in miniature, carried by one LLMMON of his
//                    (battle/core/leagueRules.ts EXAM; the rule in force switches as each comes out; the same answer
//                    three turns running is a memorised one: half marks). He concedes with the game's thesis.
//                    BUILD page 13.
//   hall_of_fame     He walks you in, says a word about the course, and leaves you to the machine. It records your
//                    team (flag s6b_hof_team), sets `champion_beaten`, and hands over to S6C (`s6c.leaderboard_open`:
//                    the Hall folds into the Leaderboard World). The game does not end here.
//
// Real person (STORY_BIBLE §3): Prof. Karpathy, the owner's favourite character: a warm, encouraging teacher. His lines
// are about teaching and building things from scratch only (listed in the Stage 6b report).

import { def, line, say, walkTo, type S } from './util'
import { eggLine } from './eggs'
import { registerMusicAlias } from '../systems/music'
import { hasScript } from '../script/registry'
import { params } from '../params'
import { gfx, group, txt } from './waveDraw'
import { EXAM } from '../battle/core/leagueRules'
import { LG, MEMBERS } from './league'

registerMusicAlias('champion', ['league_hall', 'gym'])
registerMusicAlias('battle_champion', ['battle_league', 'battle_leader'])

const PROF = 'Prof. Karpathy'
const ms = (n: number): number => (params.fast ? Math.min(n, 30) : n)
const GOLD = 0xf8d838
const PAPER = 0xfcfaf0
const INK = 0x20222e

/** The exam as the blackboard writes it (one line per question). */
export const BOARD: string[] = EXAM.map((q, i) => {
  const what: Record<string, string> = {
    gradient_descent: 'it trains as you fight',
    bigram_table: 'it counts your moves',
    stage_reset: 'stats re-centre each turn',
    receptive_field: 'hits of one type fuse',
    attention: 'its heads watch your moves',
    token_budget: 'every move costs tokens',
  }
  return `Q${i + 1} LECTURE ${q.lecture}, ${q.title}: ${what[q.rule.id] ?? q.rule.id}`
})

def('lg.champion_enter', async (s) => {
  if (s.flag(LG.champWon) || s.flag('s6b_champion_greeted')) return
  if (!MEMBERS.every((m) => s.flag(m.beaten))) return
  s.setFlag('s6b_champion_greeted')
  s.banner('THE CHAMPION')
  await s.wait(ms(300))
  await line(s, PROF, '{player}! You made it. Come in, come in.')
})

def('lg.blackboard', async (s) => {
  await say(s, 'The blackboard, edge to edge in chalk: THE FINAL EXAM.')
  await say(s, `${BOARD[0]}.\f${BOARD[1]}.`, `${BOARD[2]}.\f${BOARD[3]}.`, `${BOARD[4]}.\f${BOARD[5]}.`)
  await say(s, 'At the bottom, underlined twice: THE SAME ANSWER THREE TIMES\fRUNNING IS MEMORISED. HALF MARKS.')
})
def('lg.theatre', (s) => eggLine(s, 'lg_theatre', [
  ['Tiered benches, worn smooth. Someone has carved a tiny graph\finto the wood: three nodes, two arrows.'],
  ['A notebook left on a bench: LECTURE 1. A VALUE. ITS GRADIENT.'],
]))

// ---------------------------------------------------------------- REAL-PERSON LINES (Prof. Karpathy)
def('lg.karpathy', async (s) => {
  if (s.flag(LG.champWon)) {
    return line(s, PROF, 'The Hall of Fame is through that door. Go on, your team’s waiting.')
  }
  if (!MEMBERS.every((m) => s.flag(m.beaten))) {
    // (not reachable through the doors; a save from a test run)
    return line(s, PROF, 'Not yet! The four are waiting for you first.')
  }
  if (s.flag('s6b_champion_lost')) {
    await line(s, PROF, 'Back for another go? Good. That’s how it works:\fyou try, you look at what went wrong, you try again.')
  } else {
    await line(s, PROF, 'I told you to come back when your Notebook was full.\fLook at you.',
      'Everything you did on the way, you built from scratch:\fa gradient, a bigram, an embedding, a whole GPT, its tokenizer.',
      'So today is the final exam. Six LLMMON, one per stop of the course,\fand each carries that gym’s rule. The board has the questions.',
      'And one rule of mine: don’t give me the same answer three times\frunning. That’s memorising. Show me you can build it.')
  }
  if (!(await s.yesNo('Ready for the final exam?'))) return line(s, PROF, 'Take your time. Read the board. I’ll be here.')
  const r = await s.trainerBattle('champion_karpathy', { scriptWhiteOut: true })
  if (r.outcome !== 'win') {
    s.setFlag('s6b_champion_lost')
    await line(s, PROF, 'Good attempt. Look at the board: each question is one lecture.\fCome back when you’re ready.')
    await s.whiteOut()
    return
  }
  s.setFlag(LG.champWon)
  await line(s, PROF, 'That’s it. That’s the whole course.',
    'The point was always that anyone could build one from scratch,\fone small piece at a time. You did.')
  await s.unlockPage('build_exam')
  s.sfx('door')
  await line(s, PROF, 'Come on. The Hall of Fame is through here.\fThe League records the teams that make it.')
  await walkTo(s, 'lg_karpathy', 10, 3, true)
  await s.move('lg_karpathy', 'up')
  s.hide('lg_karpathy')
})

// ============================================================================ the Hall of Fame
def('lg.hall_enter', async (s) => {
  if (!s.flag(LG.champWon) || s.flag(LG.hofDone) || s.flag('s6b_hof_walked')) return
  s.setFlag('s6b_hof_walked')
  s.banner('HALL OF FAME')
  s.spawn({ id: 'hof_prof', sprite: 'prof', x: 8, y: 9, facing: 'up' })
  await s.wait(ms(300))
  await say(s, 'White marble and gold. A long board of plates on the far wall,\fand a machine humming in front of it.')
  s.face('hof_prof', 'left')
  await line(s, PROF, 'This is where the League keeps its records. Every team that made it.',
    'Step up to the machine and it’ll record yours.',
    'I’ll leave you to it. Go and see your mom when you’re done,\fand come by the lab. I want to hear how you built it all.')
  await s.move('hof_prof', 'down 2')
  s.despawn('hof_prof')
})

/** The recorded team: "speciesId:level" for every LLMMON in the party. */
function teamString(s: S): string {
  return s.state.party.map((m) => `${m.speciesId}:${m.level}`).join(',')
}
function drawRecord(s: S, rows: number): void {
  const g = group(s, 'hof')
  const gr = gfx(s, g, { hud: true })
  const party = s.state.party
  const X = 24
  const Y = 14
  const H = 22 + party.length * 10
  gr.fillStyle(GOLD, 1)
  gr.fillRect(X - 1, Y - 1, 194, H + 2)
  gr.fillStyle(INK, 1)
  gr.fillRect(X, Y, 192, H)
  txt(s, g, X + 96, Y + 4, `HALL OF FAME: ${s.state.playerName.toUpperCase()}`, { hud: true, color: GOLD, center: true })
  party.slice(0, rows).forEach((m, i) => {
    txt(s, g, X + 8, Y + 16 + i * 10, `${s.speciesName(m.speciesId).toUpperCase()}`, { hud: true, color: PAPER })
    txt(s, g, X + 150, Y + 16 + i * 10, `LV ${m.level}`, { hud: true, color: PAPER })
  })
}

def('lg.record', async (s) => {
  if (!s.flag(LG.champWon)) return
  if (s.flag(LG.hofDone)) {
    if (hasScript('s6c.leaderboard_open')) return s.run('s6c.leaderboard_open')
    return say(s, 'The record machine hums. Your team is on the board.')
  }
  s.lock()
  try {
    await say(s, 'You step up to the record machine. A light sweeps across your team.')
    for (let i = 1; i <= s.state.party.length; i++) {
      drawRecord(s, i)
      s.sfx('select')
      await s.wait(ms(260))
    }
    s.setFlag(LG.hofTeam, teamString(s))
    s.setFlag(LG.hofDone)
    s.sfx('item_get')
    await say(s, `RECORDED: ${s.state.playerName} and team,\fon the board of the League.`)
    group(s, 'hof')
    // the hand-off: the game does not end here (S6C: the Hall folds into the Leaderboard World)
    s.setFlag(LG.champion)
  } finally {
    s.unlock()
  }
  if (hasScript('s6c.leaderboard_open')) await s.run('s6c.leaderboard_open')
  else await say(s, 'The machine keeps humming. Something on the board is still changing.')
})
def('lg.record_machine', (s) => (s.flag(LG.hofDone) ? say(s, 'The record machine. Your team is on its board.') : say(s, 'The record machine. Step up in front of it to be recorded.')))
def('lg.fame_board', (s) => say(s, 'Rows of brass plates. The top row is gold.\fMost of the names are worn too smooth to read.'))
