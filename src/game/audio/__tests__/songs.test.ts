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
  // Stage 4
  'toronto', 'highway_401', 'waterloo', 'gym_dojo', 'gym_wave', 'ice_lake', 'pause_meeting', 'legend_lenet',
  'battle_legend', 'air_travel',
  // Stage 5
  'seattle', 'ferry', 'lake_crossing', 'redmond', 'gym_attention', 'gym_token', 'cascade_pass', 'data_centre',
  'proxy_escape', 'legend_alexnet', 'battle_admin', 'act3_end',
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

describe('Stage 4 soundtrack', () => {
  // ids the Stage 4 (Act 2, Ontario) maps and content ask for
  const IDS = ['toronto', 'highway_401', 'waterloo', 'gym_dojo', 'gym_wave', 'ice_lake', 'pause_meeting', 'legend_lenet', 'battle_legend', 'air_travel']
  const sig = (id: string) => `${SONGS[id].key}|${SONGS[id].bpm}|${(SONGS[id].sig ?? [4, 4]).join('/')}`
  it('registers every Stage 4 id under its own name', () => {
    for (const id of IDS) expect(SONGS[id]?.id).toBe(id)
  })
  it('area themes are full loops, the battle theme GBA-length, the flight cue 10-15 s', () => {
    for (const id of IDS) {
      const { intro, loop } = songLengths(compileSong(SONGS[id]))
      if (id === 'air_travel') {
        expect(intro + loop).toBeGreaterThanOrEqual(10)
        expect(intro + loop).toBeLessThanOrEqual(15)
      } else if (id === 'battle_legend') expect(loop).toBeGreaterThan(40)
      else expect(loop).toBeGreaterThan(50)
    }
  })
  it('each new theme has its own key, and a key/tempo/metre no other track uses', () => {
    expect(new Set(IDS.map((id) => SONGS[id].key)).size).toBe(IDS.length)
    const others = new Set(Object.keys(SONGS).filter((id) => !IDS.includes(id)).map(sig))
    for (const id of IDS) expect(others.has(sig(id)), `${id} ${sig(id)}`).toBe(false)
  })
  it('the dilate accompaniment doubles its step bar by bar (gym_wave)', () => {
    const c = compileSong(SONGS.gym_wave)
    const barTicks = c.barTicks
    // B section (loop bars 9-12): note lengths 16th, 8th, quarter, half
    const lens = [8, 9, 10, 11].map((b) => {
      const ev = c.loop.filter((e) => e.ch === 'p2' && e.midi >= 0 && e.tick >= b * barTicks && e.tick < (b + 1) * barTicks)
      return Math.min(...ev.map((e) => e.dur))
    })
    expect(lens).toEqual([12, 24, 48, 96])
  })
})

describe('Stage 5 soundtrack', () => {
  // ids the Stage 5 (Act 3, Pacific Northwest) maps and content ask for, plus the admin battle and end card
  const IDS = ['seattle', 'ferry', 'lake_crossing', 'redmond', 'gym_attention', 'gym_token', 'cascade_pass', 'data_centre', 'proxy_escape', 'legend_alexnet', 'battle_admin', 'act3_end']
  const sig = (id: string) => `${SONGS[id].key}|${SONGS[id].bpm}|${(SONGS[id].sig ?? [4, 4]).join('/')}`
  it('registers every Stage 5 id under its own name', () => {
    for (const id of IDS) expect(SONGS[id]?.id).toBe(id)
  })
  it('full loops are 40-70 s; the end card is a short cue', () => {
    for (const id of IDS) {
      const { intro, loop } = songLengths(compileSong(SONGS[id]))
      if (id === 'act3_end') {
        expect(intro + loop).toBeGreaterThanOrEqual(15)
        expect(intro + loop).toBeLessThanOrEqual(35)
      } else {
        expect(loop, id).toBeGreaterThanOrEqual(40)
        expect(loop, id).toBeLessThanOrEqual(70)
      }
    }
  })
  it('each new theme has its own key, and a key/tempo/metre no other track uses', () => {
    expect(new Set(IDS.map((id) => SONGS[id].key)).size).toBe(IDS.length)
    const others = new Set(Object.keys(SONGS).filter((id) => !IDS.includes(id)).map(sig))
    for (const id of IDS) expect(others.has(sig(id)), `${id} ${sig(id)}`).toBe(false)
  })
  it('gym_attention B is a strict canon: the second voice repeats the lead one beat later, an octave down', () => {
    const c = compileSong(SONGS.gym_attention)
    const bt = c.barTicks
    const inB = (e: { tick: number }) => e.tick >= 8 * bt && e.tick < 16 * bt
    const lead = c.loop.filter((e) => e.ch === 'p1' && e.midi >= 0 && inB(e))
    const second = c.loop.filter((e) => e.ch === 'p2' && e.midi >= 0 && inB(e))
    // every lead note except each bar's last beat comes back 48 ticks later, 12 semitones lower
    const expected = lead.filter((e) => (e.tick % bt) + e.dur <= bt - 48).map((e) => `${e.tick + 48}:${e.midi - 12}:${e.dur}`)
    expect(second.map((e) => `${e.tick}:${e.midi}:${e.dur}`)).toEqual(expected)
  })
})
