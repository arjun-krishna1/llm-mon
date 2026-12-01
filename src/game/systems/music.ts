// Music id aliases. Data and content may name tracks AUDIO has not written yet (e.g.
// `battle_league`, `battle_champion`, `battle_proxy`); every engine/battle playMusic call goes
// through `musicId()` so those resolve to an existing track instead of warning and playing
// nothing. Once AUDIO adds a real track with that id it wins automatically.

import { audio } from '../audio'

/** Wanted id → fallbacks tried in order (the first one AUDIO has is played). */
export const MUSIC_ALIASES: Record<string, string[]> = {
  battle_league: ['battle_leader', 'battle_trainer'],
  battle_champion: ['battle_leader', 'battle_rival', 'battle_trainer'],
  battle_proxy: ['proxy_escape', 'proxy_theme', 'battle_leader'], // INTEG-S5 (critique AU-1): not the grunt theme
  battle_gym: ['battle_leader', 'battle_trainer'],
  battle_leader: ['battle_trainer'],
  leader_last: ['battle_leader'],
  battle_overfit: ['battle_trainer'],
  battle_rival: ['battle_trainer'],
  overfit_encounter: ['encounter_trainer'],
  rival_encounter: ['encounter_trainer'],
}

/** Register or replace an alias (CONTENT: e.g. a town that reuses another town's theme). */
export function registerMusicAlias(id: string, fallbacks: string[]): void {
  MUSIC_ALIASES[id] = fallbacks
}

/** The track to actually play for `id`: itself if AUDIO has it, else the first known alias, else `id`. */
export function musicId(id: string): string {
  const have = audio.musicIds
  if (!id || have.includes(id)) return id
  for (const alt of MUSIC_ALIASES[id] ?? []) if (have.includes(alt)) return alt
  return id
}
