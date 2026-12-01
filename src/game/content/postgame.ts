// The post-game (Stage 7, CONTENT-S7A): what the world offers after the credits (`main_story_done`). This module holds the
// pieces that live in other stages' places; the big rooms have their own modules (markI.ts, transformerSky.ts, turing.ts,
// agi.ts, institute.ts). Earlier stages' scripts hand over with one line (postgameHook.ts). Flags: FLAGS.md (Stage 7a).
//
//   the gym leaders again   every leader, back in their gym, offers a rematch: six LLMMON at post-game levels, the gym's
//                           own arena rule (data/trainersPostgame.ts), one new line each (real people: their own public
//                           technical work only, warm).
//   the League again        the Hall of Fame's record machine calls the Frontier Four and the Champion back for a rematch
//                           round, back to back (the attendant rests the team between members), and opens the paused board.
//   Reproduce It            STORY_BIBLE §9: win that round with a team caught only on Route 101 (each catch remembers where
//                           it was caught): a trophy in your room.
//   AlphaGo, roaming        it lands in the grass of one route at a time (nine routes across the three regions), moves on
//                           after every meeting and every few minutes of play; the town map marks its last sighting. Its
//                           rule (`move_37`): once a battle, a move nobody expects.
//   the other two starters  the lab's pedestal (the aide has been raising them): for a Notebook of every lab.
//   the storyteller         the fox-kirin from the title screen, once, through the Summit's west telescope.
//   the checklist           your PC at home: what is left.

import { def, line, say, type S } from './util'
import { declineHook } from './postgameHook'
import { params } from '../params'
import { gfx, group, txt } from './highway401'
import { createMon, setRoamer } from '../adapters/monInfo'
import { ENCOUNTER_TABLES } from '../data/encounters'
import { state } from '../state'
import { MAP_HINTS } from '../ui/screens/TownMapScreen'
import { MK } from './markI'
import { ND, ancestorsMet } from './transformerSky'
import { TU } from './turing'
import { AGI, agiReady, labsHeld, notebookProgress } from './agi'
import { IN } from './institute'
import { TASKS } from './heldoutMath'

export const PG = {
  gym: (g: string) => `pg_rematch_${g}`, gymLost: (g: string) => `pg_rematch_lost_${g}`, league: 'pg_league_won', leagueRuns: 'pg_league_runs',
  reproduce: 'pg_reproduce_done', reproTry: 'pg_reproduce_tried', kirin: 'pg_kirin_seen', starters: 'pg_starters_given',
  agMet: 'alphago_met', agMeetings: 'pg_ag_meetings', agSeen: 'pg_ag_seen_at',
} as const

const done = (s: S): boolean => s.flag('main_story_done')

// ============================================================================ the gym leaders again
interface Leader { trainer: string; name: string; line: string[] }
/** One new line each (real people: their own public work, warm); the battle's loseText is in data/trainersPostgame.ts. */
const LEADERS: Record<string, Leader> = {
  gym1: { trainer: 'pg_gym1_rematch', name: 'Rumelhart', line: ['Back again? My team has had a while to learn.', 'Same rule as ever: every step you allow, they take.'] },
  gym2: { trainer: 'pg_gym2_rematch', name: 'Shannon', line: ['Information is surprise. Let’s see how much you still have.'] },
  gym3: { trainer: 'pg_gym3_rematch', name: 'Bengio', line: ['Welcome back. Six now: words as places, and attention.', 'Mix your kinds of move, as before.'] },
  gym4: { trainer: 'pg_gym4_rematch', name: 'Ioffe', line: ['Six of them, all normalised. Any boost you take,\fyou still share with mine.'] },
  gym5: { trainer: 'pg_gym5_rematch', name: 'Hinton', line: ['Six this time. They still bet on what you’ll do next.', 'Don’t let them win the bet.'] },
  gym6: { trainer: 'pg_gym6_rematch', name: 'van den Oord', line: ['A longer wave this time. Keep your field going,\fand break mine when it builds.'] },
  gym7: { trainer: 'pg_gym7_rematch', name: 'Vaswani', line: ['More heads this time, so to speak.', 'Keep their attention spread thin.'] },
  gym8: { trainer: 'pg_gym8_rematch', name: 'Sennrich', line: ['A bigger team, and a little more budget.', 'Short moves still go furthest.'] },
}

/** Called first thing in each gym leader's script once you hold the badge: after the credits, a rematch. */
export async function leaderRematch(s: S, gym: string): Promise<boolean> {
  if (!done(s)) return false
  const L = LEADERS[gym]
  if (!L) return false
  s.face('self', 'player')
  await line(s, L.name, ...L.line)
  if (!(await s.yesNo(`Rematch ${L.name}?`))) {
    await say(s, s.flag(PG.gym(gym)) ? 'Another time, then.' : 'Maybe later. The gym isn’t going anywhere.')
    return true
  }
  const r = await s.trainerBattle(L.trainer, { scriptWhiteOut: true })
  if (r.outcome !== 'win') {
    s.setFlag(PG.gymLost(gym))
    await s.whiteOut()
    return true
  }
  s.resumeMapMusic()
  const first = !s.flag(PG.gym(gym))
  s.setFlag(PG.gym(gym))
  await say(s, first ? `You won the rematch with ${L.name}.` : `You won again.`, `${rematchCount(s)} of 8 leaders beaten again.`)
  return true
}
export const rematchCount = (s: S): number => Object.keys(LEADERS).filter((g) => s.flag(PG.gym(g))).length

// ============================================================================ the record machine: the League again
const ROUND: Array<{ id: string; name: string; line: string[] }> = [
  { id: 'pg_league_radford', name: 'Radford', line: ['A second run, scaled up. Mind the warm-up.'] },
  { id: 'pg_league_howard', name: 'Howard', line: ['Tuned on you again. Show it something new.'] },
  { id: 'pg_league_li', name: 'Li', line: ['New cards, same idea. Measure carefully.'] },
  { id: 'pg_league_russell', name: 'Russell', line: ['Welcome back. Watch for the notes.'] },
  { id: 'pg_champion_rematch', name: 'Karpathy', line: ['Back for the exam? Good. Same six questions, harder numbers.'] },
]
/** Reproduce It: every LLMMON in the party was caught on Route 101 (the overworld's ROUTE 101 zone). */
export function routeOneOhOneTeam(s: S): boolean {
  return s.state.party.length > 0 && s.state.party.every((m) => m.metMap === 'overworld' && String(m.metZone ?? '').toUpperCase() === 'ROUTE 101')
}

def('pg.record', async (s) => {
  const i = await s.choice('The record machine hums. What now?', ['Call the League back', 'The paused board', 'Leave'], { cancelIndex: 2 })
  if (i === 1) {
    declineHook() // the Leaderboard World's own script takes it from here (finale.ts)
    return
  }
  if (i !== 0) return
  const repro = routeOneOhOneTeam(s)
  await say(s, 'The machine prints a card: REMATCH ROUND. ALL FIVE, BACK TO BACK.', 'The attendant rests your team between members.')
  if (repro) await say(s, 'A second card slides out: REPRODUCE IT. A TEAM CAUGHT\fONLY ON ROUTE 101. THE MACHINE IS WATCHING.')
  if (!(await s.yesNo('Start the rematch round?'))) return
  if (repro) s.setFlag(PG.reproTry)
  s.setFlag(PG.leagueRuns, Number(s.getFlag(PG.leagueRuns) ?? 0) + 1)
  for (const [k, m] of ROUND.entries()) {
    // between members the Hall's attendant patches the team up (the round is gated member by member at full strength)
    if (k > 0) {
      await say(s, 'The Hall’s attendant tops your team up between members.')
      await s.healParty({ silent: true })
    }
    await say(s, `The doors open. ${m.name} walks up the hall.`)
    await line(s, m.name, ...m.line)
    const r = await s.trainerBattle(m.id, { scriptWhiteOut: true })
    if (r.outcome !== 'win') {
      await say(s, 'The round is over. The machine resets its card.')
      await s.whiteOut()
      return
    }
    s.resumeMapMusic()
  }
  s.setFlag(PG.league)
  s.sfx('badge_get')
  await say(s, 'The machine prints: REMATCH ROUND WON. RECORDED.')
  if (repro && routeOneOhOneTeam(s)) {
    s.setFlag(PG.reproduce)
    await say(s, 'And a third card, gold-edged: REPRODUCED. A TEAM FROM\fROUTE 101, ALL THE WAY TO THE TOP.', 'It says a trophy has been sent to your room.')
  }
})

// ============================================================================ the trophy (home 2F)
def('pg.home_2f_early', async (s) => {
  if (s.flag(PG.reproduce)) await s.swapStamp('trophy', 9, 7)
})
def('pg.trophy', async (s) => {
  if (!s.flag(PG.reproduce)) return
  await say(s, 'A gold trophy: REPRODUCE IT.', 'Under it: “The League, beaten by a team\ncaught only on Route 101.”', 'Nothing but the first route, and practice.')
})

// ============================================================================ the lab's pedestal: the other two starters
const STARTER_AT_30: Record<string, string> = { claude_fable: 'claude_sonnet', gpt_5_5: 'gpt_5_5_thinking', glm: 'glm_plus' }
def('pg.starters', async (s) => {
  const mine = String(s.getFlag('starter') ?? '')
  if (s.flag(PG.starters)) return say(s, 'An empty pedestal. The plaque reads:\n“FIELD KIT. PLEASE RETURN.”', 'Someone has added: “RETURNED. THANK YOU.”')
  const others = Object.keys(STARTER_AT_30).filter((k) => k !== mine)
  await line(s, 'Aide', 'Oh, {player}! Those two capsules on the pedestal are the\fother starters. We’ve been raising them in the lab.',
    'They’d learn more with a trainer. Would you take them?')
  if (!(await s.yesNo('Take the other two starters?'))) return line(s, 'Aide', 'They’ll be here.')
  s.setFlag(PG.starters)
  for (const id of others) await s.giveMon(STARTER_AT_30[id], 30)
  await line(s, 'Aide', 'Look after them. Every lab deserves a good trainer.')
})

// ============================================================================ the storyteller (the Summit's west telescope)
def('pg.kirin', async (s) => {
  if (s.flag(PG.kirin)) {
    declineHook()
    return
  }
  s.setFlag(PG.kirin)
  s.lock()
  const ui = s.game.scene.getScene('UI')
  const g = group(s, 'pg_kirin')
  try {
    s.stopMusic(800)
    await say(s, 'You put a token in the telescope. The fog thins.')
    const img = ui.add.image(0, 0, 'ui/title_bg').setOrigin(0, 0).setScrollFactor(0).setDepth(780).setAlpha(0)
    g.push(img)
    s.playMusic('title')
    for (let a = 0; a <= 10; a++) {
      img.setAlpha(a / 10)
      await s.wait(params.fast ? 0 : 120)
    }
    await s.wait(params.fast ? 10 : 1600)
    await say(s, '...')
    await s.wait(params.fast ? 10 : 1200)
    await say(s, 'On a rock at the edge of the cloud sea, a fox-kirin.\fIt has been there since the very first screen.', 'It looks back at you for a long moment.', 'Then it turns, and walks off along the ridge.')
    for (let a = 10; a >= 0; a--) {
      img.setAlpha(a / 10)
      await s.wait(params.fast ? 0 : 120)
    }
  } finally {
    group(s, 'pg_kirin')
    s.unlock()
  }
  s.resumeMapMusic()
  await say(s, 'The telescope clicks. Your token’s time is up.')
})

// ============================================================================ AlphaGo, roaming
interface Spot { table: string; location: string; name: string; short: string }
const SPOTS: Spot[] = [
  { table: 'route_101_north', location: 'route_101', name: 'Route 101', short: 'ROUTE 101' },
  { table: 'caltrain_trackside', location: 'caltrain', name: 'the Caltrain Line', short: 'THE CALTRAIN LINE' },
  { table: 'el_camino', location: 'el_camino', name: 'El Camino Real', short: 'EL CAMINO REAL' },
  { table: 'route_237', location: 'route_237', name: 'Route 237', short: 'ROUTE 237' },
  { table: 'toronto_park', location: 'toronto', name: 'Trinity Park, Toronto', short: 'TORONTO' },
  { table: 'h401_fields', location: 'highway_401', name: 'Highway 401', short: 'HIGHWAY 401' },
  { table: 'seattle_park', location: 'seattle', name: 'Hilltop Park, Seattle', short: 'SEATTLE' },
  { table: 'cascade_road', location: 'cascade_pass', name: 'the Cascade pass', short: 'THE CASCADE PASS' },
  { table: 'summit_heather', location: 'summit', name: 'the Summit’s heather', short: 'THE SUMMIT' },
]
/** Moves on every few minutes of play, and after every meeting. */
const ROAM_MS = 6 * 60 * 1000
export const alphaGoCaught = (): boolean => state.caught.includes('alphago') || [...state.party, ...state.box].some((m) => m.speciesId === 'alphago')
export function alphaGoSpot(): Spot {
  const meetings = Number(state.getFlag(PG.agMeetings) ?? 0)
  const k = Math.floor(state.playTimeMs / ROAM_MS) * 5 + meetings * 7 + 3
  return SPOTS[k % SPOTS.length]
}
const roaming = (): boolean => state.flag('main_story_done') && !alphaGoCaught()
setRoamer({
  roll(table) {
    if (!roaming()) return null
    const spot = alphaGoSpot()
    if (spot.table !== table || Math.random() >= 0.4) return null
    const lv = ENCOUNTER_TABLES.pg_alphago?.slots[0]?.maxLevel ?? 69
    state.setFlag(PG.agMet)
    state.setFlag(PG.agMeetings, Number(state.getFlag(PG.agMeetings) ?? 0) + 1)
    return createMon('alphago', lv)
  },
  extra(mon) {
    if (mon.speciesId !== 'alphago') return null
    return { music: 'battle_legend', introText: 'AlphaGo lands in the grass, one wing raised at an odd angle!', arena: ENCOUNTER_TABLES.pg_alphago?.arena }
  },
})
MAP_HINTS.push(() => {
  if (!roaming() || !state.flag(PG.agSeen)) return null
  const spot = alphaGoSpot()
  return { location: spot.location, color: 0xf8d838, text: 'ALPHAGO WAS SEEN HERE, LAST ANYONE HEARD.' }
})

/** Go club talk (the PC's news, the checklist): where it was seen. Hearing it marks the town map. */
function alphaGoNews(s: S): string {
  if (alphaGoCaught()) return 'ALPHAGO: CAUGHT'
  s.setFlag(PG.agSeen)
  return `ALPHAGO: SEEN NEAR ${alphaGoSpot().short}`
}

// ============================================================================ the checklist (your PC)
def('pg.pc', async (s) => {
  s.sfx('pc_on')
  await say(s, 'Your PC. The 47 tabs finally finished restoring.', 'One of them is a list. It’s titled WHAT’S LEFT.')
  const nb = notebookProgress(s)
  const labs = labsHeld(s)
  const anc = ['lenet_met', 'alexnet_met', MK.met].filter((f) => s.flag(f)).length
  const clean = TASKS.filter((t) => s.flag(IN.clean(t.id))).length
  const tick = (b: boolean) => (b ? 'DONE' : '-')
  const rows: Array<[string, string, boolean]> = [
    ['THE THREE ANCESTORS MET', `${anc}/3`, anc === 3],
    ['  THE MARK I: THE 1958 DOOR', s.flag(MK.caught) ? 'CAUGHT' : tick(s.flag(MK.met)), s.flag(MK.met)],
    ['THE TRANSFORMER: ABOVE SEATTLE', s.flag(ND.caught) ? 'CAUGHT' : s.flag(ND.met) ? 'MET' : ancestorsMet(s) ? 'WAITING' : '-', s.flag(ND.met)],
    [alphaGoNews(s), '', alphaGoCaught()],
    ['GYM LEADERS AGAIN', `${rematchCount(s)}/8`, rematchCount(s) === 8],
    ['THE LEAGUE AGAIN: RECORD MACHINE', tick(s.flag(PG.league)), s.flag(PG.league)],
    ['REPRODUCE IT: ROUTE 101 TEAM', tick(s.flag(PG.reproduce)), s.flag(PG.reproduce)],
    ['THE DOOR MARKED T', s.flag(TU.beaten) ? 'DONE' : s.flag(TU.played) ? 'PLAYED' : '-', s.flag(TU.beaten)],
    ['HELD-OUT BENCH: INSTITUTE', `${clean}/${TASKS.length}`, clean === TASKS.length],
    ['DEBATE HALL: INSTITUTE', s.getFlag(IN.lean) ? 'HEARD' : '-', !!s.getFlag(IN.lean)],
    ['THE ROUND DOOR', s.flag(AGI.joined) ? 'DONE' : agiReady(s) ? 'OPEN' : `NB ${nb.have}/${nb.need} LABS ${labs.have.length}/12`, s.flag(AGI.joined)],
    ['A STORY, FROM THE LOOKOUT', tick(s.flag(PG.kirin)), s.flag(PG.kirin)],
  ]
  const g = group(s, 'pg_list')
  const gr = gfx(s, g, 790, true)
  const H = 13 + rows.length * 8 + 2
  gr.fillStyle(0x20222e, 0.95)
  gr.fillRect(4, 2, 232, H)
  gr.fillStyle(0x6880b8, 1)
  gr.fillRect(4, 2 + H - 1, 232, 1)
  txt(s, g, 8, 4, 'WHAT IS LEFT', 0xf8d838, 791, { hud: true })
  rows.forEach(([a, b, ok], i) => {
    txt(s, g, 8, 13 + i * 8, a, ok ? 0x60e070 : 0xfcfaf0, 791, { hud: true })
    const t = txt(s, g, 0, 13 + i * 8, b, ok ? 0x60e070 : 0xd4dae6, 791, { hud: true })
    t.setPosition(202 - t.width, 13 + i * 8) // (right edge clear of the EVAL lamp, top right)
  })
  await say(s, rows.every(([, , ok]) => ok) ? 'Everything is done. The list adds a line: GO OUTSIDE.' : 'The list scrolls on. Somewhere, the cursor blinks.')
  group(s, 'pg_list')
  s.sfx('pc_off')
})
