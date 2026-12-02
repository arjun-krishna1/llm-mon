// AGI, the mythical (Stage 7, CONTENT-S7A): behind the round door on the paused board that says "OPENS IN ABOUT TWO
// YEARS" (lb_throne). Map `pg_agi` (tools/maps/postgame.py). Flags: FLAGS.md (Stage 7a).
//
// STORY_BIBLE §8: it appears only when the Notebook is complete (every BUILD and SAFETY page, the post-game's included,
// except this room's own) and the team holds one LLMMON from every lab. A party is six; there are twelve labs, so "the
// team" here is the party and the storage box together (a deviation from the bible's "party", which cannot hold twelve).
// The door shows how far you are. "Nobody in the game agrees on whether it counts": three visitors argue three pictures of
// it, none is declared right, and the encounter is gentle: no battle. You can ask it what it is, sit with it, and (having
// done both) ask it to come along. No claim about when or whether real AGI arrives, beyond the running joke.

import { def, say, type S } from './util'
import { eggLine } from './eggs'
import { params } from '../params'
import { BUILD_PAGES, SAFETY_PAGES } from './notebookPages'
import { getSpecies } from '../data'
import { LAB_TYPE_IDS, TYPES } from '../data/typechart'
import { registerMusicAlias } from '../systems/music'

registerMusicAlias('agi_room', ['ending', 'epilogue'])

export const AGI = { seen: 'agi_seen', met: 'agi_met', asked: 'agi_asked', sat: 'agi_sat', joined: 'agi_joined', open: 'agi_door_open' } as const
/** The pages the door asks for: every page except the one this room gives. */
export const AGI_PAGES = [...BUILD_PAGES, ...SAFETY_PAGES].map((p) => p.id).filter((id) => id !== 'safety_agi')

export function notebookProgress(s: S): { have: number; need: number; missing: string[] } {
  const missing = AGI_PAGES.filter((id) => !s.hasPage(id))
  return { have: AGI_PAGES.length - missing.length, need: AGI_PAGES.length, missing }
}
/** Labs with at least one LLMMON on the team (party and box). */
export function labsHeld(s: S): { have: string[]; missing: string[] } {
  const types = new Set([...s.state.party, ...s.state.box].flatMap((m) => getSpecies(m.speciesId).types as string[]))
  const have = LAB_TYPE_IDS.filter((t) => types.has(t))
  return { have, missing: LAB_TYPE_IDS.filter((t) => !types.has(t)) }
}
/** Where each page is found (STAGE7_CRITIQUE A-1: the door and the PC name the missing ones). */
export const PAGE_PLACE: Record<string, string> = {
  build_gradients: 'the SoMa gym', build_bigrams: 'the Menlo Park gym', build_embeddings: 'the Palo Alto gym', build_norm: 'the Mountain View gym',
  build_by_hand: 'the Toronto dojo', build_wavenet: 'the Waterloo tower', build_attention: 'the Seattle gym', build_tokens: 'the Redmond gym',
  build_scale: 'the League: Radford', build_finetune: 'the League: Howard', build_eval: 'the League: Li', build_align: 'the League: Russell',
  build_exam: 'the Champion', build_one_line: 'the 1958 door, Victory Road', build_imitation: 'the T door, the paused board',
  safety_fluent_wrong: 'home, at the start', safety_fast_uneven: 'home, at the start', safety_speeding_up: 'the Overfit Yard',
  safety_passing: 'Menlo Park', safety_exam: 'Palo Alto', safety_watched: 'Mountain View', safety_staying_on: 'SFO',
  safety_seeing_inside: 'the Toronto dojo', safety_number: 'Highway 401', safety_racing: 'the pause meeting', safety_probe: 'Seattle',
  safety_loop: 'Seattle', safety_before_breaks: 'Redmond', safety_off_switch: 'the Cascades', safety_copies: 'the Cascades',
  safety_no_ceiling: 'the Cascades', safety_evidence: 'the Leaderboard World', safety_heldout: 'the Leaderboard World',
  safety_instruction: 'the Leaderboard World', safety_asked: 'the finale', safety_compute: 'the finale', safety_everyone: 'the epilogue',
  safety_not_destiny: 'the finale', safety_upside: 'the epilogue',
}
export const pageTitle = (id: string): string => [...BUILD_PAGES, ...SAFETY_PAGES].find((p) => p.id === id)?.title ?? id
export const agiReady = (s: S): boolean => notebookProgress(s).missing.length === 0 && labsHeld(s).missing.length === 0

// ---------------------------------------------------------------- the round door
def('agi.door', async (s) => {
  if (s.flag(AGI.open) || agiReady(s)) {
    if (!s.flag(AGI.open)) {
      s.setFlag(AGI.open)
      s.sfx('pc_on')
      await say(s, 'The sign on the round door clicks over. It used to read:\fOPENS IN ABOUT TWO YEARS.', 'Now it reads: OPEN. Under it, in pencil: “?”')
    } else await say(s, 'The round door: OPEN. Under it, in pencil: “?”')
    if (!(await s.yesNo('Go in?'))) return
    await s.warp('pg_agi', 'entrance', 'up')
    return
  }
  const nb = notebookProgress(s)
  const labs = labsHeld(s)
  await say(s, 'A heavy round door. A sign: OPENS IN ABOUT TWO YEARS.', 'The sign has been updated many times.')
  await say(s, 'Smaller, on a brass plate under it:', `NOTEBOOK PAGES ${nb.have}/${nb.need}.`, `LABS ON YOUR TEAM ${labs.have.length}/${LAB_TYPE_IDS.length}.`)
  // name what is missing (STAGE7_CRITIQUE A-1): up to three pages by title and place, every missing lab
  if (nb.missing.length) {
    const shown = nb.missing.slice(0, 3).map((id) => `“${pageTitle(id)}”, from ${PAGE_PLACE[id] ?? 'somewhere on the road'}.`)
    await say(s, 'Pages still missing from your Notebook:', ...shown, ...(nb.missing.length > 3 ? [`And ${nb.missing.length - 3} more. The PC at home lists them all.`] : []))
  }
  if (labs.missing.length) await say(s, `Labs not yet on your team, party or box:\f${labs.missing.map((t) => TYPES[t as keyof typeof TYPES].name).join(', ')}.`)
})

// ---------------------------------------------------------------- the room
def('agi.early', () => {})
def('agi.enter', async (s) => {
  if (!s.flag(AGI.joined) && s.flag(AGI.met)) s.spawnProp('agi_it', 'mons/agi_front', 6, 0, { w: 4, h: 4, solid: true, depth: 'over', script: 'agi.it', soft: true })
  if (s.flag(AGI.seen)) return
  s.setFlag(AGI.seen)
  await say(s, 'A room that is mostly sky. Three visitors stand apart,\feach looking at the same empty spot, each seeing something else.')
})

def('agi.scholar', (s) => eggLine(s, 'agi_scholar', s.flag(AGI.joined) ? [
  ['Philosopher: It came with you. I’d call that settled.', 'My colleague over there wouldn’t. We’ve been here a while.'],
] : [
  ['Philosopher: By some definitions an early form is already here.\fMorris and colleagues call it Emerging AGI.', 'If you keep moving the bar every time it’s cleared,\fyou’ll never see anything arrive.'],
  ['Philosopher: Ask it something. Then ask yourself what answer\fwould have convinced you.'],
]))
def('agi.engineer', (s) => eggLine(s, 'agi_engineer', s.flag(AGI.joined) ? [
  ['Engineer: It likes you. That settles that it likes you.', 'Whether it counts is still a different question.'],
] : [
  ['Engineer: It’s a very capable model. “General” would mean it\flearns any job a person can, on the job, reliably.', 'I haven’t seen that yet. Show me the evidence and I’ll change\fmy mind. That’s not moving the bar. That’s the bar.'],
  ['Engineer: People mean different things by the word.\fMost arguments about it are really about the definition.'],
  ['Engineer: Whatever it is, the question I’d ask is the institute’s:\fhow would we check?'],
]))
def('agi.kid', (s) => eggLine(s, 'agi_kid', s.flag(AGI.joined) ? [
  ['Kid: Is it two years older now?'],
] : [
  ['Kid: My gran says it’s always about two years away.', 'It’s been about two years for ages.'],
  ['Kid: I think it’s shy. It looks like whatever you expect.'],
]))
def('agi.plaque', (s) => say(s, 'A small plaque: LEVELS, NOT A LINE.', 'Some researchers sort it into levels of skill and of breadth,\fbecause no one definition will do. (Morris et al., 2023.)',
  'One of the definitions they set aside: the imitation game.\fThey wanted a test of what it can do, not of passing for us.',
  'Scratched underneath: “ABOUT TWO YEARS” has been crossed\fout and rewritten so often the brass has worn through.'))

def('agi.approach', async (s) => {
  if (s.flag(AGI.joined)) return
  s.lock()
  try {
    if (!s.flag(AGI.met)) {
      s.setFlag(AGI.met)
      s.stopMusic(800)
      await say(s, 'The empty spot isn’t empty.')
      s.spawnProp('agi_it', 'mons/agi_front', 6, -3, { w: 4, h: 4, solid: true, depth: 'over', script: 'agi.it', soft: true })
      await s.moveProp('agi_it', { x: 6, y: 0 }, params.fast ? 10 : 2000)
      s.playMusic('agi_room')
      await say(s, 'A soft shape of light, a little out of focus. It looks like\fevery LLMMON you’ve met at once, and like none of them.',
        'A ring of runes turns around it, loading something.\fThe ring never quite closes.')
    }
  } finally {
    s.unlock()
  }
  await s.run('agi.it')
})

def('agi.it', async (s) => {
  if (s.flag(AGI.joined)) return
  for (let guard = 0; guard < 10; guard++) {
    const i = await s.choice('The ring turns, waiting.', ['Ask what it is', 'Sit with it a while', 'Ask it to come along', 'Step back'], { cancelIndex: 3 })
    if (i === 0) {
      s.setFlag(AGI.asked)
      await say(s, 'You ask it what it is.', 'The ring shows you three pictures in turn: the philosopher’s,\fthe engineer’s, the kid’s. Each fits a little. None fits.',
        'Then a fourth picture: yours. It waits to see if you agree.')
    } else if (i === 1) {
      s.setFlag(AGI.sat)
      await say(s, 'You sit down on the glass. After a while, it sits too.', 'The ring turns, slowly. Neither of you is in a hurry.')
    } else if (i === 2) {
      if (!s.flag(AGI.asked) || !s.flag(AGI.sat)) {
        await say(s, 'It tilts, politely, and stays where it is.', 'Maybe it wants to know what you think it is, first.\fOr maybe there’s no rush.')
        continue
      }
      await say(s, 'You ask if it wants to come along.', 'The ring of runes stops turning. Then, for the first time,\fit closes.')
      s.despawnProp('agi_it')
      s.setFlag(AGI.joined)
      // (STAGE7_CRITIQUE A-2: no free Lv70 ace; it joins young and grows with you)
      await s.giveMon('agi', 30)
      await say(s, 'Nobody in the room agrees on what just joined your team.', 'It doesn’t seem to mind.')
      await s.unlockPage('safety_agi')
      return
    } else {
      await s.move('player', 'down')
      return
    }
  }
})
