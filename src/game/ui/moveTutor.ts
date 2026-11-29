// Move tutor flow, driven by BATTLE-CORE data (data/tutors.ts `TUTORS`): greeting → pick a move
// (price per move, MONEY window) → pick a party mon (rows show ABLE / NOT ABLE / LEARNED) →
// teach, with the GBA "forget a move?" flow when the moveset is full → pay. Used by
// `s.moveTutor(tutorId)`; CONTENT only places the NPC.

import { audio } from '../audio'
import { state } from '../state'
import { canLearnTutorMove, knowsMove, monName, moveInfo, teachMove, tutorIds, tutorInfo } from '../adapters/monInfo'
import { registerScript } from '../script/registry'
import { getUI } from '../scenes/UIScene'
import { askForgetMove } from '../battle/ui/learn'
import { ListMenu } from './ListMenu'
import type { UIScene } from '../scenes/UIScene'

export interface MoveTutorOptions {
  /** Speaker name plate (default: the tutor's name from data). */
  speaker?: string
  /** Replace the data greeting. */
  greeting?: string
  /** Teach for free (story reward). */
  free?: boolean
}

export interface MoveTutorResult {
  /** The move taught, or null when the player left without learning anything. */
  move: string | null
  partyIndex: number
  paid: number
}

export async function runMoveTutor(ui: UIScene, tutorId: string, o: MoveTutorOptions = {}): Promise<MoveTutorResult> {
  const none: MoveTutorResult = { move: null, partyIndex: -1, paid: 0 }
  const t = tutorInfo(tutorId)
  if (!t) {
    console.warn(`[tutor] unknown tutor "${tutorId}"`)
    return none
  }
  const speaker = o.speaker ?? t.name
  const price = (p: number) => (o.free ? 0 : p)
  await ui.say(o.greeting ?? t.greeting, { speaker })
  let idx = 0
  for (;;) {
    const money = ui.moneyWindow()
    await ui.dialog.say('Which move should I teach?', { keepOpen: true, speaker })
    const items = t.moves.map((m) => ({ label: m.name, right: price(m.price) ? `$${price(m.price)}` : 'FREE' }))
    items.push({ label: 'CANCEL', right: '' })
    const i = await new ListMenu(ui, ui.stack, items, { x: 238, y: 112, anchor: 'br', minW: 150, rows: 5, initial: idx, cancelIndex: items.length - 1 }).result()
    ui.dialog.release()
    for (const m of money) m.destroy()
    idx = Math.max(0, i)
    const tm = t.moves[i]
    if (!tm) {
      await ui.say('Come back any time you want to learn something.', { speaker })
      return none
    }
    const cost = price(tm.price)
    if (state.money < cost) {
      await ui.say(`${tm.name} costs $${cost}. You don’t have enough money.`, { speaker })
      continue
    }
    const pi = await ui.openParty({
      mode: 'choose', prompt: `Teach ${tm.name} to which LLMMON?`,
      note: (mon) => (knowsMove(mon, tm.move) ? 'LEARNED' : canLearnTutorMove(tutorId, tm.move, mon.speciesId) ? 'ABLE' : 'NOT ABLE'),
    })
    if (pi < 0) continue
    const mon = state.party[pi]
    const name = monName(mon)
    if (knowsMove(mon, tm.move)) {
      await ui.say(`${name} already knows ${tm.name}.`, { speaker })
      continue
    }
    if (!canLearnTutorMove(tutorId, tm.move, mon.speciesId)) {
      await ui.say(`${name} can’t learn ${tm.name}. It’s not compatible.`, { speaker })
      continue
    }
    if (cost && !(await ui.yesNo(`Teach ${tm.name} to ${name} for $${cost}?`))) continue
    let slot: number | undefined
    if (mon.moves.length >= 4) {
      await ui.say(`${name} wants to learn ${tm.name}. But ${name} already knows four moves.`)
      const picked = await askForgetMove({
        scene: ui, stack: ui.stack, box: ui.dialog,
        fade: (to) => ui.fade(to, 200),
        setFader: (a) => void ui.fade(a ? 1 : 0, 0),
      }, mon, tm.move)
      ui.dialog.release()
      if (picked === null) {
        await ui.say(`${name} did not learn ${tm.name}.`)
        continue
      }
      slot = picked
    }
    const r = teachMove(mon, tm.move, slot)
    if (!r.learned) {
      await ui.say(`${name} did not learn ${tm.name}.`)
      continue
    }
    if (r.forgot) await ui.say(`1, 2, and… Poof! ${name} forgot ${moveName(r.forgot)}. And…`)
    state.addMoney(-cost)
    audio.sfx('level_up')
    await ui.say(`${name} learned ${tm.name}!`)
    await ui.say('Use it well!', { speaker })
    return { move: tm.move, partyIndex: pi, paid: cost }
  }
}

function moveName(id: string): string {
  return moveInfo(id).name
}

// Ready-made scripts: point a map npc / sign `script` at `tutor.<tutorId>` (e.g. `tutor.tutor_soma`).
for (const id of tutorIds()) registerScript(`tutor.${id}`, async (s) => void (await runMoveTutor(getUI(s.game), id)))
