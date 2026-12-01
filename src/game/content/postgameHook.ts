// CONTENT-S7A: the one line earlier stages' scripts call to hand over to the post-game after the credits. Returns true when
// the post-game script `id` ran (the caller then stops); false before `main_story_done`, or when the post-game script
// declines (it sets no flag `pg_hook_declined`: see postgame.ts `declineHook`) so the old script runs as before.

import type { S } from './util'
import { hasScript } from '../script/registry'

let declined = false
/** A post-game script calls this when it has nothing to add, so the caller's own lines run. */
export function declineHook(): void {
  declined = true
}
export async function postgameHook(s: S, id: string): Promise<boolean> {
  if (!s.flag('main_story_done') || !hasScript(id)) return false
  declined = false
  await s.run(id)
  return !declined
}

/** `def('id', pgOr('post.id', (s) => ...))`: after the credits, the post-game script first; else the old script. */
export function pgOr(id: string, fn: (s: S) => Promise<void> | void): (s: S) => Promise<void> {
  return async (s) => {
    if (await postgameHook(s, id)) return
    await fn(s)
  }
}
