// Held items outside battle: GIVE from the bag / TAKE back to the bag (party screen ITEM
// submenu, bag GIVE, `s.giveHeldItem`). Only items of the `held` pocket can be held (BATTLE-CORE
// drops anything else on load). Bag counts are kept consistent: giving removes one from the bag
// and returns the item the mon held before; taking puts it back.

import { state } from '../state'
import { itemInfo, monName, setHeldItem } from '../adapters/monInfo'
import type { MonInstance } from '../types'

export function canHold(itemId: string): boolean {
  return itemInfo(itemId).isHeld
}

/** "the Heat Sink" */
export function theItem(itemId: string): string {
  return `the ${itemInfo(itemId).name}`
}

export interface GiveResult {
  ok: boolean
  /** The item the mon held before (now back in the bag). */
  prev?: string
  message: string
}

/**
 * Give one `itemId` from the bag to `mon`. With `fromBag: false` the bag is not charged (a gift
 * from a script). Any previously held item goes back to the bag.
 */
export function giveHeld(mon: MonInstance, itemId: string, fromBag = true): GiveResult {
  const name = monName(mon)
  if (!canHold(itemId)) return { ok: false, message: `${itemInfo(itemId).name} can’t be held.` }
  if (fromBag && state.itemCount(itemId) <= 0) return { ok: false, message: `There’s no ${itemInfo(itemId).name} in the bag.` }
  if (fromBag) state.removeItem(itemId, 1)
  const prev = setHeldItem(mon, itemId)
  if (prev) state.addItem(prev, 1)
  const message = prev
    ? `${capital(theItem(prev))} was taken and replaced with ${theItem(itemId)}.`
    : `${name} was given ${theItem(itemId)} to hold.`
  return { ok: true, prev, message }
}

/** Take the held item back into the bag. Returns its id, or undefined if it held nothing. */
export function takeHeld(mon: MonInstance): { item?: string; message: string } {
  const item = mon.heldItem
  if (!item) return { message: `${monName(mon)} isn’t holding anything.` }
  setHeldItem(mon, undefined)
  state.addItem(item, 1)
  return { item, message: `Received ${theItem(item)} from ${monName(mon)}.` }
}

function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
