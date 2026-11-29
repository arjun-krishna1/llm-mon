import { describe, expect, it } from 'vitest'
import { auditSong } from '../dev/analyze.ts'
import { compileSong, songLengths } from '../song.ts'
import { SONGS } from '../tracks/index.ts'

// The harmony audit (docs/AUDIO.md "Harmony rules"). Every track: 0 errors. Tracks written
// since the owner's "grinding subharmonies" note: 0 warnings as well (the strict setting).
const STRICT = [
  'gym', 'battle_leader', 'leader_last', 'caltrain_line', 'menlo_park', 'benchmark_corp',
  'overfit_encounter', 'battle_overfit', 'proxy_theme', 'evolution', 'station',
  // Stage 3
  'palo_alto', 'mountain_view', 'el_camino', 'route_237', 'bay_crossing', 'sfo', 'sfo_event', 'gym_tower',
]

describe('music harmony audit', () => {
  for (const [id, def] of Object.entries(SONGS)) {
    it(`${id}: no audit errors`, () => {
      const r = auditSong(def)
      expect(r.errors.map((e) => `${e.at} ${e.rule} ${e.msg}`)).toEqual([])
    })
  }
  for (const id of STRICT) {
    it(`${id}: no audit warnings (strict)`, () => {
      expect(SONGS[id], `missing song ${id}`).toBeDefined()
      const r = auditSong(SONGS[id])
      expect(r.warnings.map((e) => `${e.at} ${e.rule} ${e.msg}`)).toEqual([])
      expect(r.stats.bassRootFifthPct).toBeGreaterThanOrEqual(90)
    })
  }
})

describe('Stage 3 soundtrack', () => {
  // ids the Stage 3 maps and content ask for (map `music` property / registerMusicAlias)
  const IDS = ['palo_alto', 'mountain_view', 'el_camino', 'route_237', 'bay_crossing', 'sfo', 'sfo_event']
  it('registers every Stage 3 id under its own name', () => {
    for (const id of IDS) {
      expect(SONGS[id]?.id).toBe(id)
    }
  })
  it('area themes are full loops (about a minute or more), the event cue is short', () => {
    for (const id of IDS) {
      const { loop } = songLengths(compileSong(SONGS[id]))
      if (id === 'sfo_event') expect(loop).toBeLessThan(40)
      else expect(loop).toBeGreaterThan(50)
    }
  })
  it('each new theme has its own key/tempo/metre', () => {
    const sigs = IDS.map((id) => `${SONGS[id].key}|${SONGS[id].bpm}|${(SONGS[id].sig ?? [4, 4]).join('/')}`)
    expect(new Set(sigs).size).toBe(IDS.length)
  })
})
