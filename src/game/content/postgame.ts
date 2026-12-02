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
import { createMon, dexOrder, setRoamer } from '../adapters/monInfo'
import { ENCOUNTER_TABLES } from '../data/encounters'
import { state } from '../state'
import { getSpecies } from '../data'
import { MAP_HINTS } from '../ui/screens/TownMapScreen'
import { MK } from './markI'
import { ND, ancestorsMet } from './transformerSky'
import { TU } from './turing'
import { AGI, PAGE_PLACE, agiReady, labsHeld, notebookProgress, pageTitle } from './agi'
import { IN } from './institute'
import { TASKS } from './heldoutMath'

export const PG = {
  gym: (g: string) => `pg_rematch_${g}`, gymLost: (g: string) => `pg_rematch_lost_${g}`, league: 'pg_league_won', leagueRuns: 'pg_league_runs',
  reproduce: 'pg_reproduce_done', reproTry: 'pg_reproduce_tried', kirin: 'pg_kirin_seen', starters: 'pg_starters_given',
  agMet: 'alphago_met', agMeetings: 'pg_ag_meetings', agSeen: 'pg_ag_seen_at',
} as const

const done = (s: S): boolean => s.flag('main_story_done')

// ============================================================================ the gym leaders again
interface Leader { trainer: string; name: string; line: string[]; world?: { flag: string; line: string[] } }
/** One new line each (real people: their own public work, warm); the battle's loseText is in data/trainersPostgame.ts. */
const LEADERS: Record<string, Leader> = {
  gym1: { trainer: 'pg_gym1_rematch', name: 'Rumelhart', line: ['Back again? My team has had a while to learn.', 'Same rule as ever: every step you allow, they take.\fAnd they remember what you did last time.'],
    world: { flag: 'mk1_met', line: ['So you met the old machine. One layer that learns,\fone line.', 'We found a way to train the rest.'] } },
  gym2: { trainer: 'pg_gym2_rematch', name: 'Shannon', line: ['Information is surprise. Let’s see how much you still have.\fThey remember your last move, too.'],
    world: { flag: 'tu_seen', line: ['A room where you judge typed answers? I like that.', 'Guessing what comes next in English was a game of mine.'] } },
  gym3: { trainer: 'pg_gym3_rematch', name: 'Bengio', line: ['Welcome back. Six now: words as places, and attention.', 'Mix your kinds of move, as before.\fThey remember your last one.'],
    world: { flag: IN.visits, line: ['You sat the held-out bench? Good.', 'Cards it never saw are the honest test of what it learned.'] } },
  gym4: { trainer: 'pg_gym4_rematch', name: 'Ioffe', line: ['Six of them, all normalised. Any boost you take,\fyou still share with mine. And they know your habits.'],
    world: { flag: 'mk1_met', line: ['You met the Mark I? One layer is easy to keep steady.', 'Stack many and each one’s inputs drift. That’s what\fnormalising is for.'] } },
  gym5: { trainer: 'pg_gym5_rematch', name: 'Hinton', line: ['Six this time. They still bet on what you’ll do next.', 'Don’t let them win the bet.'],
    world: { flag: 'mk1_met', line: ['You met the Mark I? Lovely machine. One layer of dials.', 'Boltzmann machines were one of our tries at training more.'] } },
  gym6: { trainer: 'pg_gym6_rematch', name: 'van den Oord', line: ['A longer wave this time. Keep your field going,\fand break mine when it builds.'],
    world: { flag: 'transformer_met', line: ['You saw it over Seattle? It looks at everything at once.', 'My waves had to read in order, one step at a time.'] } },
  gym7: { trainer: 'pg_gym7_rematch', name: 'Vaswani', line: ['More heads this time, so to speak.', 'Keep their attention spread thin.'],
    world: { flag: 'transformer_met', line: ['So it came down for you. Did you watch the bars?', 'However it spreads its attention, the weights add up to one.'] } },
  gym8: { trainer: 'pg_gym8_rematch', name: 'Sennrich', line: ['A bigger team, and a little more budget.', 'Short moves still go furthest.'],
    world: { flag: 'tu_seen', line: ['Typed answers on two teleprinters, every word counted?', 'Now that’s a budget I understand.'] } },
}

/** Called first thing in each gym leader's script once you hold the badge: after the credits, a rematch. */
export async function leaderRematch(s: S, gym: string): Promise<boolean> {
  if (!done(s)) return false
  const L = LEADERS[gym]
  if (!L) return false
  s.face('self', 'player')
  await line(s, L.name, ...L.line)
  // one line about the post-game world, once its place has been seen (their own gym's idea only)
  if (L.world && s.flag(L.world.flag)) await line(s, L.name, ...L.world.line)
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
/**
 * Reproduce It: a team of at least three, every one caught on Route 101 (the overworld's ROUTE 101 zone), and none of
 * them a legendary (AlphaGo lands in that grass too: it does not count). Only catches made after this update remember
 * where they were caught (the PC's checklist says so).
 */
export const REPRO_MIN = 3
export function routeOneOhOneTeam(s: S): boolean {
  const p = s.state.party
  return p.length >= REPRO_MIN && p.every((m) => m.metMap === 'overworld' && String(m.metZone ?? '').toUpperCase() === 'ROUTE 101' && getSpecies(m.speciesId).family !== 'legendary')
}
/** The rematch round: where a lost round picks up again (the member you lost to), and whether it is still a Reproduce It run. */
const ROUND_AT = 'pg_league_at'
const ROUND_REPRO = 'pg_league_repro_ok'

def('pg.record', async (s) => {
  const i = await s.choice('The record machine hums. What now?', ['Call the League back', 'The paused board', 'Leave'], { cancelIndex: 2 })
  if (i === 1) {
    declineHook() // the Leaderboard World's own script takes it from here (finale.ts)
    return
  }
  if (i !== 0) return
  // a lost round resumes at the member you lost to (STAGE7_CRITIQUE: no replaying the four you already beat)
  const at = Math.max(0, Math.min(ROUND.length - 1, Number(s.getFlag(ROUND_AT) ?? 0)))
  const repro = routeOneOhOneTeam(s) && (at === 0 || s.flag(ROUND_REPRO))
  if (at > 0) await say(s, `The machine still has your card: REMATCH ROUND.\fNEXT: ${ROUND[at].name.toUpperCase()}.`, 'The attendant rests your team between members.')
  else await say(s, 'The machine prints a card: REMATCH ROUND. ALL FIVE IN A ROW.', 'The attendant rests your team between members.')
  if (repro) await say(s, 'A second card slides out: REPRODUCE IT. A TEAM CAUGHT\fONLY ON ROUTE 101. THE MACHINE IS WATCHING.')
  if (!(await s.yesNo(at > 0 ? `Pick up the round at ${ROUND[at].name}?` : 'Start the rematch round?'))) return
  if (repro) s.setFlag(PG.reproTry)
  if (at === 0) {
    s.setFlag(PG.leagueRuns, Number(s.getFlag(PG.leagueRuns) ?? 0) + 1)
    s.setFlag(ROUND_REPRO, repro)
  }
  for (const [k, m] of ROUND.entries()) {
    if (k < at) continue
    if (!routeOneOhOneTeam(s)) s.setFlag(ROUND_REPRO, false)
    // between members the Hall's attendant patches the team up (the round is gated member by member at full strength)
    if (k > at) {
      await say(s, 'The Hall’s attendant tops your team up between members.')
      await s.healParty({ silent: true })
    }
    await say(s, `The doors open. ${m.name} walks up the hall.`)
    await line(s, m.name, ...m.line)
    const r = await s.trainerBattle(m.id, { scriptWhiteOut: true })
    if (r.outcome !== 'win') {
      s.setFlag(ROUND_AT, k)
      await say(s, `The round stops here. The machine keeps your card:\fnext time, it starts at ${m.name}.`)
      await s.whiteOut()
      return
    }
    s.resumeMapMusic()
  }
  s.setFlag(ROUND_AT, 0)
  s.setFlag(PG.league)
  s.sfx('badge_get')
  await say(s, 'The machine prints: REMATCH ROUND WON. RECORDED.')
  if (s.flag(ROUND_REPRO) && routeOneOhOneTeam(s)) {
    s.setFlag(ROUND_REPRO, false)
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

// ============================================================================ the Go club (Mountain View), after the credits
// STAGE7_CRITIQUE T-3/L-3: the rumour comes from a fictional member (the lab head's cameo stays as it was), and the board
// teaches the match: Seoul, March 2016, AlphaGo won 4-1; its move 37 in game 2, and Lee Sedol's move 78 that won game 4.
def('pg.go_elder', async (s) => {
  alphaGoNews(s) // (hearing it marks the town map)
  await line(s, 'Go Club Member', 'Have you heard? Something with wings keeps landing in the grass\faround here, and playing stones where nobody would.',
    alphaGoCaught() ? 'Someone caught it, they say. The room was quiet for a week.' : `Last I heard, it was near ${alphaGoSpot().name}.\fYour town map will show it.`)
  await line(s, 'Go Club Member', 'Its namesake beat Lee Sedol four games to one, in Seoul,\fin 2016. Move 37 in game 2 made the whole room gasp.',
    'But Lee Sedol won game 4 with move 78. A wedge the program\fhad all but ruled out. People still study both moves.')
})
def('pg.go_board', (s) => say(s, 'The board has been set up from a famous game: Seoul, March 2016.\fAlphaGo against Lee Sedol, game 2.', 'One black stone sits alone on the fifth line: move 37.',
  'A card beside it: “GAME 4: LEE SEDOL’S\nMOVE 78, A WEDGE. HE WON.”', '“THE MATCH ENDED 4-1.”'))

// ============================================================================ the checklist (your PC)
/** The PromptDex: every species but the antagonists (Proxy and the hound are not LLMMON you keep). */
export function dexCount(s: S): { have: number; need: number } {
  const ids = dexOrder().filter((id) => getSpecies(id).family !== 'antagonist')
  return { have: ids.filter((id) => s.state.caught.includes(id)).length, need: ids.length }
}
const DEX_DONE = 'pg_dex_diploma'

def('pg.pc', async (s) => {
  s.sfx('pc_on')
  await say(s, 'Your PC. The 47 tabs finally finished restoring.', 'One of them is a list. It’s titled WHAT’S LEFT.')
  const nb = notebookProgress(s)
  const labs = labsHeld(s)
  const anc = ['lenet_met', 'alexnet_met', MK.met].filter((f) => s.flag(f)).length
  const clean = TASKS.filter((t) => s.flag(IN.clean(t.id))).length
  const dex = dexCount(s)
  const heard = s.flag(PG.agSeen) || s.flag(PG.agMet)
  const tick = (b: boolean) => (b ? 'DONE' : '-')
  // every row says where (STAGE7_CRITIQUE C-1)
  const rows: Array<[string, string, boolean]> = [
    ['ANCESTORS: LENET, ALEXNET, MARK I', `${anc}/3`, anc === 3],
    ['  MARK I: 1958 DOOR, VICTORY ROAD', s.flag(MK.caught) ? 'CAUGHT' : tick(s.flag(MK.met)), s.flag(MK.met)],
    ['TRANSFORMER: NEEDLE ROOF, SEATTLE', s.flag(ND.caught) ? 'CAUGHT' : s.flag(ND.met) ? 'MET' : ancestorsMet(s) ? 'WAITING' : 'NEEDS ALL 3', s.flag(ND.met)],
    heard || alphaGoCaught() ? [alphaGoNews(s), '', alphaGoCaught()] : ['A RUMOUR: ASK AT THE MV GO CLUB', '-', false],
    ['GYM LEADERS AGAIN: IN EACH GYM', `${rematchCount(s)}/8`, rematchCount(s) === 8],
    ['LEAGUE AGAIN: HALL OF FAME MACHINE', tick(s.flag(PG.league)), s.flag(PG.league)],
    ['REPRODUCE IT: 3+ FROM ROUTE 101', tick(s.flag(PG.reproduce)), s.flag(PG.reproduce)],
    ['T DOOR: HALL OF FAME, PAUSED BOARD', s.flag(TU.beaten) ? 'DONE' : s.flag(TU.played) ? 'PLAYED' : '-', s.flag(TU.beaten)],
    ['HELD-OUT BENCH: MENLO INSTITUTE', `${clean}/${TASKS.length}`, clean === TASKS.length],
    ['DEBATE HALL: MENLO INSTITUTE', s.getFlag(IN.lean) ? 'HEARD' : '-', !!s.getFlag(IN.lean)],
    ['ROUND DOOR: PAUSED BOARD', s.flag(AGI.joined) ? 'DONE' : agiReady(s) ? 'OPEN' : `NB ${nb.have}/${nb.need} LABS ${labs.have.length}/12`, s.flag(AGI.joined)],
    ['A STORY: SUMMIT WEST LOOKOUT', tick(s.flag(PG.kirin)), s.flag(PG.kirin)],
    ['PROMPTDEX: CATCH THEM ALL', `${dex.have}/${dex.need}`, dex.have >= dex.need],
  ]
  const g = group(s, 'pg_list')
  const gr = gfx(s, g, 790, true)
  const H = 13 + rows.length * 7 + 2
  gr.fillStyle(0x20222e, 0.95)
  gr.fillRect(4, 2, 232, H)
  gr.fillStyle(0x6880b8, 1)
  gr.fillRect(4, 2 + H - 1, 232, 1)
  txt(s, g, 8, 4, 'WHAT IS LEFT', 0xf8d838, 791, { hud: true })
  rows.forEach(([a, b, ok], i) => {
    txt(s, g, 8, 13 + i * 7, a, ok ? 0x60e070 : 0xfcfaf0, 791, { hud: true })
    const t = txt(s, g, 0, 13 + i * 7, b, ok ? 0x60e070 : 0xd4dae6, 791, { hud: true })
    t.setPosition(202 - t.width, 13 + i * 7) // (right edge clear of the EVAL lamp, top right)
  })
  await say(s, rows.every(([, , ok]) => ok) ? 'Everything is done. The list adds a line: GO OUTSIDE.' : 'The list scrolls on. Somewhere, the cursor blinks.')
  group(s, 'pg_list')
  // the pages the round door still wants, by place (STAGE7_CRITIQUE A-1); Reproduce It's small print (BUG-5)
  if (nb.missing.length && !s.flag(AGI.joined)) {
    const ln = nb.missing.slice(0, 6).map((id) => `“${pageTitle(id)}”: ${PAGE_PLACE[id] ?? 'somewhere on the road'}.`)
    await say(s, 'A second tab: NOTEBOOK PAGES STILL MISSING.', ...ln, ...(nb.missing.length > 6 ? [`And ${nb.missing.length - 6} more.`] : []))
  }
  if (!s.flag(PG.reproduce)) await say(s, 'Small print under REPRODUCE IT: only catches made\ffrom now on remember where they were caught.', 'Legendaries don’t count, and it takes three or more.')
  // the PromptDex complete: a diploma from the professor (STAGE7_CRITIQUE L-7)
  if (dex.have >= dex.need && !s.flag(DEX_DONE)) {
    s.setFlag(DEX_DONE)
    s.sfx('badge_get')
    await say(s, 'A new message, from the professor:', '“EVERY LLMMON IN THE PROMPTDEX.\nI CHECKED TWICE.”', '“A DIPLOMA, AND SOMETHING\nFOR THE ROAD.”')
    await s.giveItem('max_patch', 5)
    await s.giveItem('rate_reset', 3)
  }
  s.sfx('pc_off')
})
