import { describe, expect, it } from 'vitest'
import { auditSong } from '../dev/analyze.ts'
import { compileSong, songLengths } from '../song.ts'
import { SONGS } from '../tracks/index.ts'
import { parseChannel } from '../pattern.ts'
import { LAB_MOTIF, LENET_MOTIF, PROXY_MOTIF, PROXY_MOTIF_MINOR, RIVAL_HOOK, TITLE_MOTIF } from '../tracks/motifs.ts'
import { LEAGUE_MOTIF } from '../tracks/league_hall.ts'
import { PROXY_QUANTISED } from '../tracks/leaderboard_world.ts'
import { PROXY_MOTIF_TRIPLET } from '../tracks/battle_proxy.ts'
import { PROXY_MOTIF_HEALED } from '../tracks/endings.ts'
import { FINETUNE_ORNATE, FINETUNE_THEME } from '../tracks/league_finetune.ts'
import { PALO_ALTO_MEL_A } from '../tracks/palo_alto.ts'
import { TORONTO_MEL_A } from '../tracks/toronto.ts'
import { SEATTLE_MEL_A } from '../tracks/seattle.ts'
import { MARK_I_MOTIF } from '../tracks/legend_mark_i.ts'
import { TRANSFORMER_CANON_LEAD, TRANSFORMER_LOW_LEAD } from '../tracks/legend_transformer.ts'
import { TURING_MOTIF } from '../tracks/turing_study.ts'
import { TURING_AUGMENTED, TURING_SUBJECT } from '../tracks/battle_turing.ts'
import { AGI_CHART_A, AGI_CHART_B } from '../tracks/agi_room.ts'
import { DEBATE_V1, DEBATE_V2 } from '../tracks/debate_hall.ts'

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
  // Stage 6
  'summit_town', 'victory_road', 'battle_rival_final', 'league_hall', 'league_scale', 'league_finetune',
  'league_eval', 'league_align', 'battle_league', 'champion', 'battle_champion', 'leaderboard_world',
  'battle_proxy_1', 'battle_proxy_2', 'battle_proxy_3', 'battle_proxy_4', 'ending_bad', 'ending_true',
  'credits', 'epilogue', 'battle_proxy',
  // Stage 7
  'legend_mark_i', 'needle_ascent', 'needle_top', 'legend_transformer', 'turing_study', 'battle_turing',
  'agi_room', 'debate_hall',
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

describe('Stage 6 soundtrack', () => {
  // ids the Stage 6 content asks for (the Summit, Victory Road, the League, the finale, the end)
  const IDS = [
    'summit_town', 'victory_road', 'battle_rival_final', 'league_hall', 'league_scale', 'league_finetune',
    'league_eval', 'league_align', 'battle_league', 'champion', 'battle_champion', 'leaderboard_world',
    'battle_proxy_1', 'battle_proxy_2', 'battle_proxy_3', 'battle_proxy_4', 'ending_bad', 'ending_true',
    'credits', 'epilogue',
  ]
  const sig = (id: string) => `${SONGS[id].key}|${SONGS[id].bpm}|${(SONGS[id].sig ?? [4, 4]).join('/')}`
  /** Pitched notes of one channel of the loop (or intro) from bar `from` (0-based) for `bars` bars, ticks relative. */
  const notes = (id: string, ch: string, from: number, bars: number, sec: 'loop' | 'intro' = 'loop') => {
    const c = compileSong(SONGS[id])
    const bt = c.barTicks
    return c[sec]
      .filter((e) => e.ch === ch && e.midi >= 0 && e.tick >= from * bt && e.tick < (from + bars) * bt)
      .map((e) => ({ t: e.tick - from * bt, m: e.midi, d: e.dur }))
  }
  /** A melody string as the same shape, transposed by `semis` with times scaled by `k`. */
  const shape = (src: string, semis = 0, k = 1, barTicks = 192) =>
    parseChannel(src, { inst: 'lead', barTicks }).events.filter((e) => e.midi >= 0).map((e) => ({ t: e.tick * k, m: e.midi + semis, d: e.dur * k }))
  const pitches = (src: string, semis = 0, barTicks = 192) => shape(src, semis, 1, barTicks).map((n) => n.m)

  it('registers every Stage 6 id under its own name, plus battle_proxy (phase 1) for trainers.ts', () => {
    for (const id of IDS) expect(SONGS[id]?.id).toBe(id)
    expect(SONGS.battle_proxy.id).toBe('battle_proxy')
    expect(SONGS.battle_proxy.loop).toBe(SONGS.battle_proxy_1.loop)
  })
  it('loops are 40-70 s; the credits medley 2-3 minutes; the bad ending a short cue', () => {
    for (const id of IDS) {
      const { intro, loop } = songLengths(compileSong(SONGS[id]))
      if (id === 'credits') {
        expect(intro + loop).toBeGreaterThanOrEqual(120)
        expect(intro + loop).toBeLessThanOrEqual(180)
      } else if (id === 'ending_bad') {
        expect(intro + loop).toBeGreaterThanOrEqual(10)
        expect(intro + loop).toBeLessThanOrEqual(25)
      } else {
        expect(loop, id).toBeGreaterThanOrEqual(40)
        expect(loop, id).toBeLessThanOrEqual(70)
      }
    }
  })
  it('each new theme has its own key, and a key/tempo/metre no other track uses', () => {
    expect(new Set(IDS.map((id) => SONGS[id].key)).size).toBe(IDS.length)
    const others = new Set(Object.keys(SONGS).filter((id) => !IDS.includes(id) && id !== 'battle_proxy').map(sig))
    for (const id of IDS) expect(others.has(sig(id)), `${id} ${sig(id)}`).toBe(false)
  })

  it('summit_town: the title motif broadened (twice as slow, a major third up) for its first three bars', () => {
    const want = shape(TITLE_MOTIF, 4, 2).filter((n) => n.t < 3 * 192)
    expect(notes('summit_town', 'p1', 0, 3)).toEqual(want)
  })
  it("victory_road quotes each region: the title motif (Act 1), Toronto's hook (Act 2), Cascade Pass's hook (Act 3)", () => {
    expect(notes('victory_road', 'p1', 8, 2).slice(0, 9).map((n) => n.m)).toEqual(pitches(TITLE_MOTIF, 7).slice(0, 9))
    expect(notes('victory_road', 'p1', 12, 2)).toEqual(shape(TORONTO_MEL_A, -2).filter((n) => n.t < 2 * 192))
    const cascade = 'B4:8. E5:16 G5:4 B5:4. A5:8 | G5:8. E5:16 C5:4 E5:4. G5:8'
    expect(notes('victory_road', 'p1', 16, 2)).toEqual(shape(cascade, 2))
  })
  it("battle_rival_final: Yilong's hook word for word, then straightened (no blue note) in A'", () => {
    expect(notes('battle_rival_final', 'p1', 0, 1)).toEqual(shape(RIVAL_HOOK))
    const late = notes('battle_rival_final', 'p1', 24, 1)
    expect(late.map((n) => n.m)).toEqual(pitches(RIVAL_HOOK).map((m) => (m === 80 ? 79 : m)))
  })
  it('battle_league states LEAGUE_MOTIF (league_hall) whole in its C section, in D', () => {
    expect(notes('league_hall', 'p1', 0, 2)).toEqual(shape(LEAGUE_MOTIF))
    expect(notes('battle_league', 'p1', 16, 2)).toEqual(shape(LEAGUE_MOTIF, 6))
  })
  it("champion is the professor's lab motif: verbatim in the intro, broadened in the loop, at a sprint in battle", () => {
    expect(notes('champion', 'p1', 0, 2, 'intro')).toEqual(shape(LAB_MOTIF))
    expect(notes('champion', 'p1', 0, 4).map((n) => n.m).slice(0, 11)).toEqual(pitches(LAB_MOTIF).slice(0, 11))
    expect(notes('battle_champion', 'p1', 0, 2)).toEqual(shape(LAB_MOTIF, 2))
  })
  it("leaderboard_world: Proxy's minor motif quantised to equal 8th steps (same pitches, same total lengths)", () => {
    const steps = shape(PROXY_QUANTISED)
    expect(steps.every((n) => n.d === 24)).toBe(true)
    const runs: { m: number; d: number }[] = []
    for (const n of steps) {
      if (runs.length && runs[runs.length - 1].m === n.m) runs[runs.length - 1].d += 24
      else runs.push({ m: n.m, d: 24 })
    }
    const waltz = shape(PROXY_MOTIF_MINOR, -7, 1, 144)
    expect(runs).toEqual(waltz.map((n) => ({ m: n.m, d: n.d })))
    expect(notes('leaderboard_world', 'p1', 0, 3)).toEqual(steps)
  })
  it('the Proxy phases transform the motif: triplets (1, 4), a 16th cell sequence (2), the waltz itself (3)', () => {
    // triplet form: each 3/4 bar of PROXY_MOTIF_MINOR squeezed into two beats
    const trip = shape(PROXY_MOTIF_TRIPLET)
    const waltz = shape(PROXY_MOTIF_MINOR, 0, 1, 144)
    expect(trip.map((n) => n.m)).toEqual(waltz.map((n) => n.m))
    expect(trip.map((n) => n.d)).toEqual(waltz.map((n) => (n.d * 2) / 3))
    expect(notes('battle_proxy_1', 'p1', 0, 2)).toEqual(trip)
    expect(notes('battle_proxy_4', 'p1', 0, 2)).toEqual(shape(PROXY_MOTIF_TRIPLET, -3))
    // phase 2: the motif's first bar (1 3 2 1 5 3) as half a bar of 16ths
    const cell = notes('battle_proxy_2', 'p1', 0, 1).slice(0, 6).map((n) => n.m - 81)
    expect(cell).toEqual([0, 3, 2, 0, 7, 3])
    // phase 3: in its own waltz time, a fourth down, with silent bars
    expect(notes('battle_proxy_3', 'p1', 0, 4)).toEqual(shape(PROXY_MOTIF_MINOR, -5, 1, 144))
    expect(notes('battle_proxy_3', 'p1', 4, 2)).toEqual([])
    // phase 4 carries the earned motifs: LEAGUE_MOTIF and the professor's LAB_MOTIF
    expect(notes('battle_proxy_4', 'p1', 16, 2)).toEqual(shape(LEAGUE_MOTIF, -1))
    expect(notes('battle_proxy_4', 'p1', 18, 2)).toEqual(shape(LAB_MOTIF, 7))
  })
  it('battle_proxy_4 never resolves inside the fight; ending_true is its resolution in the major', () => {
    const chart = SONGS.battle_proxy_4.chords!.loop!.split('|').map((b) => b.trim())
    for (let k = 7; k < chart.length; k += 8) expect(chart[k]).toBe('B')
    expect(SONGS.ending_true.key).toBe('E major')
    expect(SONGS.ending_true.chords!.intro!.startsWith('E')).toBe(true)
    // Proxy's own (major) motif, in the triplet shape of the fight
    const healed = shape(PROXY_MOTIF_HEALED)
    expect(healed.map((n) => n.m)).toEqual(pitches(PROXY_MOTIF, -3, 144))
    expect(notes('ending_true', 'p1', 0, 2)).toEqual(healed)
  })
  it('league_scale: four passes of one tune; every pass halves the note values', () => {
    const shortest = [0, 1, 2].map((k) => Math.min(...notes('league_scale', 'p1', 8 * k, 8).map((n) => n.d)))
    expect(shortest).toEqual([96, 48, 24])
    const firsts = [0, 1, 2, 3].map((k) => [0, 1, 2, 3, 4, 5, 6, 7].map((b) => notes('league_scale', 'p1', 8 * k + b, 1)[0].m))
    for (const f of firsts) expect(f).toEqual(firsts[0])
    expect(notes('league_scale', 'p2', 0, 8)).toEqual([])
    expect(Math.min(...notes('league_scale', 'p2', 24, 8).map((n) => n.d))).toBe(12)
  })
  it('league_finetune: the ornamented theme keeps every downbeat of the plain one', () => {
    const down = (src: string) => [0, 1, 2, 3, 4, 5, 6, 7].map((b) => shape(src, 0, 1, 144).find((n) => n.t === b * 144)?.m)
    expect(down(FINETUNE_ORNATE)).toEqual(down(FINETUNE_THEME))
    expect(shape(FINETUNE_ORNATE, 0, 1, 144).length).toBeGreaterThan(2 * shape(FINETUNE_THEME, 0, 1, 144).length)
  })
  it('league_eval: the line spreads wider at every rise in temperature, on the same chords', () => {
    const spread = [0, 1, 2, 3].map((k) => {
      const n = notes('league_eval', 'p1', 8 * k, 8)
      let s = 0
      for (let i = 1; i < n.length; i++) s += Math.abs(n[i].m - n[i - 1].m)
      return s / (n.length - 1)
    })
    for (let k = 1; k < 4; k++) expect(spread[k]).toBeGreaterThan(spread[k - 1])
  })
  it('league_align: the voices agree in 3rds/6ths through A and meet in an octave at its close', () => {
    const v1 = notes('league_align', 'p1', 0, 8)
    const v2 = notes('league_align', 'p2', 0, 8)
    expect(v2.map((n) => n.t)).toEqual(v1.map((n) => n.t))
    const ivs = v1.map((n, i) => (n.m - v2[i].m) % 12)
    expect(ivs.slice(0, -1).every((iv) => [3, 4, 8, 9].includes(iv))).toBe(true)
    expect(ivs[ivs.length - 1]).toBe(0)
    // B: the second voice comes in a beat late for the first five bars
    for (let b = 8; b < 13; b++) expect(notes('league_align', 'p2', b, 1)[0].t).toBe(48)
  })
  it('credits: a medley quoting the title and each region note for note, in D', () => {
    expect(notes('credits', 'p1', 0, 1).slice(0, 6).map((n) => n.m)).toEqual(pitches(TITLE_MOTIF).slice(0, 6))
    expect(notes('credits', 'p1', 8, 8)).toEqual(shape(PALO_ALTO_MEL_A, 4))
    expect(notes('credits', 'p1', 16, 8)).toEqual(shape(TORONTO_MEL_A, 3))
    expect(notes('credits', 'p1', 24, 8)).toEqual(shape(SEATTLE_MEL_A, 1))
    expect(notes('credits', 'p1', 40, 2)).toEqual(shape(LEAGUE_MOTIF, 6))
  })
  it('LENET_MOTIF and the other earlier motifs are still exported for later quotation', () => {
    expect(pitches(LENET_MOTIF).length).toBeGreaterThan(3)
  })
})

describe('Stage 7 soundtrack', () => {
  // ids the post-game content asks for (maps' `music` and content playMusic calls), plus Turing's battle
  const IDS = ['legend_mark_i', 'needle_ascent', 'needle_top', 'legend_transformer', 'turing_study', 'battle_turing', 'agi_room', 'debate_hall']
  const sig = (id: string) => `${SONGS[id].key}|${SONGS[id].bpm}|${(SONGS[id].sig ?? [4, 4]).join('/')}`
  const notes = (id: string, ch: string, from: number, bars: number, sec: 'loop' | 'intro' = 'loop') => {
    const c = compileSong(SONGS[id])
    const bt = c.barTicks
    return c[sec]
      .filter((e) => e.ch === ch && e.midi >= 0 && e.tick >= from * bt && e.tick < (from + bars) * bt)
      .map((e) => ({ t: e.tick - from * bt, m: e.midi, d: e.dur }))
  }
  const shape = (src: string, semis = 0, k = 1, barTicks = 192) =>
    parseChannel(src, { inst: 'lead', barTicks }).events.filter((e) => e.midi >= 0).map((e) => ({ t: e.tick * k, m: e.midi + semis, d: e.dur * k }))
  const pitches = (src: string, semis = 0) => shape(src, semis).map((n) => n.m)
  /** Every note of `follow` is a note of `lead` moved `delay` ticks later and `semis` away (same length or cut shorter). */
  const imitates = (follow: { t: number; m: number; d: number }[], lead: { t: number; m: number; d: number }[], delay: number, semis: number) =>
    follow.every((f) => lead.some((l) => l.t + delay === f.t && l.m + semis === f.m && f.d <= l.d))

  it('registers every Stage 7 id under its own name', () => {
    for (const id of IDS) expect(SONGS[id]?.id).toBe(id)
  })
  it('loops are 40-70 s', () => {
    for (const id of IDS) {
      const { loop } = songLengths(compileSong(SONGS[id]))
      expect(loop, id).toBeGreaterThanOrEqual(40)
      expect(loop, id).toBeLessThanOrEqual(70)
    }
  })
  it('each new theme has its own key, and a key/tempo/metre no other track uses', () => {
    expect(new Set(IDS.map((id) => SONGS[id].key)).size).toBe(IDS.length)
    expect(new Set(IDS.map((id) => SONGS[id].bpm)).size).toBe(IDS.length)
    const others = new Set(Object.keys(SONGS).filter((id) => !IDS.includes(id)).map(sig))
    for (const id of IDS) expect(others.has(sig(id)), `${id} ${sig(id)}`).toBe(false)
  })

  it("legend_mark_i: LeNet's motif before it learned rhythm (same five notes, equal steps), alone, then with a second voice", () => {
    expect(pitches(MARK_I_MOTIF)).toEqual(pitches(LENET_MOTIF, 1))
    const steps = shape(MARK_I_MOTIF)
    expect(steps.slice(0, -1).every((n) => n.d === 48)).toBe(true)
    expect(notes('legend_mark_i', 'p1', 0, 2)).toEqual(steps)
    expect(notes('legend_mark_i', 'p2', 0, 8)).toEqual([])
    const second = notes('legend_mark_i', 'p2', 8, 8)
    expect(second.length).toBeGreaterThan(16)
    expect(imitates(second, notes('legend_mark_i', 'p1', 8, 8), 48, -12)).toBe(true)
  })
  it('legend_transformer quotes the title motif (a tone up) and is built on canons in both directions', () => {
    expect(notes('legend_transformer', 'p1', 0, 2)).toEqual(shape(TITLE_MOTIF, 2))
    expect(notes('legend_transformer', 'p1', 24, 2)).toEqual(shape(TITLE_MOTIF, 2))
    // B: the second voice follows the lead one beat later, an octave down
    expect(notes('legend_transformer', 'p1', 8, 8)).toEqual(shape(TRANSFORMER_CANON_LEAD))
    const follow = notes('legend_transformer', 'p2', 8, 8)
    expect(follow.length).toBeGreaterThanOrEqual(30)
    expect(imitates(follow, shape(TRANSFORMER_CANON_LEAD), 48, -12)).toBe(true)
    // C: the second voice leads from below and the lead follows, an octave up
    expect(notes('legend_transformer', 'p2', 16, 8)).toEqual(shape(TRANSFORMER_LOW_LEAD))
    const answer = notes('legend_transformer', 'p1', 16, 8)
    expect(answer.length).toBeGreaterThanOrEqual(20)
    expect(imitates(answer, shape(TRANSFORMER_LOW_LEAD), 48, 12)).toBe(true)
    // A': the second voice imitates the title motif itself
    expect(imitates(notes('legend_transformer', 'p2', 24, 8), notes('legend_transformer', 'p1', 24, 8), 48, -12)).toBe(true)
  })
  it("battle_turing is a fugue on the study's motif: subject in D minor, answer on F (the motif itself), stretto, augmentation", () => {
    expect(notes('turing_study', 'p1', 0, 2)).toEqual(shape(TURING_MOTIF))
    // the subject: the motif a diatonic third lower (F major degrees -> D minor), same rhythm
    const down3: Record<number, number> = { 0: -3, 5: -3, 7: -3, 9: -4, 10: -3 }
    const subj = shape(TURING_SUBJECT)
    expect(subj.map((n) => ({ t: n.t, d: n.d }))).toEqual(shape(TURING_MOTIF).map((n) => ({ t: n.t, d: n.d })))
    expect(subj.map((n) => n.m)).toEqual(pitches(TURING_MOTIF).map((m) => m + down3[m % 12]))
    expect(notes('battle_turing', 'p1', 0, 2, 'intro')).toEqual(subj) // the subject alone opens the fight
    expect(notes('battle_turing', 'p1', 0, 2)).toEqual(subj)
    expect(notes('battle_turing', 'p2', 2, 2)).toEqual(shape(TURING_MOTIF, -12))
    expect(notes('battle_turing', 'p1', 4, 2)).toEqual(shape(TURING_SUBJECT, 5))
    // stretto: the entries again with the second voice one beat behind, an octave down
    expect(notes('battle_turing', 'p1', 16, 2)).toEqual(subj)
    const chase = notes('battle_turing', 'p2', 16, 6)
    expect(chase.length).toBeGreaterThanOrEqual(12)
    expect(imitates(chase, notes('battle_turing', 'p1', 16, 6), 48, -12)).toBe(true)
    // augmentation: twice as slow
    expect(shape(TURING_AUGMENTED)).toEqual(shape(TURING_SUBJECT, 0, 2))
    expect(notes('battle_turing', 'p1', 24, 4)).toEqual(shape(TURING_AUGMENTED))
  })
  it('turing_study keeps a clock: a tick on every beat of the loop', () => {
    const c = compileSong(SONGS.turing_study)
    const beats = new Set(c.loop.filter((e) => e.ch === 'n').map((e) => e.tick))
    for (let t = 0; t < c.loopTicks; t += 48) expect(beats.has(t), `beat at ${t}`).toBe(true)
  })
  it('agi_room never arrives: every phrase ends on the dominant (Am), the loop starts on G, no V7', () => {
    for (const chart of [AGI_CHART_A, AGI_CHART_B]) {
      const bars = chart.split('|').map((b) => b.trim())
      expect(bars[bars.length - 1]).toBe('Am')
      expect(bars.some((b) => b.includes('7'))).toBe(false)
    }
    expect(AGI_CHART_A.startsWith('G')).toBe(true)
  })
  it('debate_hall: two voices of equal weight that take turns, and neither has the last word', () => {
    const ch = SONGS.debate_hall.channels!
    expect(ch.p1!.inst).toBe(ch.p2!.inst)
    expect(ch.p1!.gain).toBe(ch.p2!.gain)
    expect(ch.p1!.pan).toBe(-ch.p2!.pan!)
    expect(ch.p1!.echo).toBe(0)
    const v1 = shape(DEBATE_V1)
    const v2 = shape(DEBATE_V2)
    expect(v1.length).toBe(v2.length)
    expect(v1.reduce((a, n) => a + n.d, 0)).toBe(v2.reduce((a, n) => a + n.d, 0))
    // A and B: strictly one voice at a time, alternating
    for (let b = 0; b < 16; b++) {
      const a = notes('debate_hall', 'p1', b, 1).length > 0
      const z = notes('debate_hall', 'p2', b, 1).length > 0
      expect(a !== z, `bar ${b + 1}`).toBe(true)
    }
    // the last bar: both end together on a held note
    const end1 = notes('debate_hall', 'p1', 23, 1).at(-1)!
    const end2 = notes('debate_hall', 'p2', 23, 1).at(-1)!
    expect(end1.t).toBe(end2.t)
    expect(end1.d).toBe(end2.d)
  })
})
