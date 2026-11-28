// Stage 2 sound effects: field skills (`skill_<id>`), puzzle kit, battle systems, world
// (stations, trains), ambience loops (`amb_<kind>`) and the badge / notebook / evolution
// jingles. Merged into SFX by sfx.ts. See docs/AUDIO.md.

import { pitchToMidi } from './pattern.ts'
import type { SfxDef } from './sfx.ts'
import type { SongDef } from './song.ts'
import { midiToHz, noise, tone, type Tracker } from './synth.ts'

const hz = (p: string) => midiToHz(pitchToMidi(p))

type Ctx = BaseAudioContext

const jingle = (id: string, key: string, bpm: number, ch: SongDef['channels'], loop: SongDef['loop'], chords: string): SongDef => ({
  id,
  key,
  bpm,
  chords: { loop: chords },
  once: true,
  channels: ch,
  echo: { beats: 0.5, feedback: 0.16, wet: 0.18 },
  loop,
})

/** Short dry click (switches, latches, dice). */
function click(c: Ctx, d: AudioNode, t: number, gain: number, tr?: Tracker, hp = 1800, rate = 4, pan?: number): number {
  return noise(c, d, { type: 'short', rate, t, dur: 0.018, gain, hp, pan }, tr)
}

/** Low body thud. */
function thud(c: Ctx, d: AudioNode, t: number, gain: number, tr?: Tracker, from = 150, to = 45, dur = 0.18): number {
  noise(c, d, { type: 'long', rate: 0.45, t, dur: Math.min(0.09, dur), gain: gain * 0.35, lp: 800 }, tr)
  return tone(c, d, { wave: 'tri', from, to, t, dur, gain, a: 0.002 }, tr)
}

/** Deterministic pseudo-random 0..1 from an integer. */
function rnd(n: number): number {
  let x = (n * 2654435761) >>> 0
  x ^= x >>> 13
  x = Math.imul(x, 1274126177) >>> 0
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}

// ---------------------------------------------------------------------------
// Ambience beds: long noise layers with equal-power crossfades, so sfxLoop() can
// re-trigger them every `period` seconds without a seam or a level dip.
// ---------------------------------------------------------------------------

const AMB_PERIOD = 3
const AMB_XF = 0.9
const ambBuffers = new WeakMap<Ctx, AudioBuffer>()

/** 5.3 s of white noise (xorshift), so beds do not repeat audibly like the LFSR buffers. */
function ambNoise(ctx: Ctx): AudioBuffer {
  const hit = ambBuffers.get(ctx)
  if (hit) return hit
  const len = Math.floor(ctx.sampleRate * 5.3)
  const b = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = b.getChannelData(0)
  let s = 0x9e3779b9
  for (let i = 0; i < len; i++) {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    d[i] = ((s >>> 0) / 4294967296) * 2 - 1
  }
  ambBuffers.set(ctx, b)
  return b
}

interface BedSpec {
  gain: number
  rate?: number
  hp?: number
  lp?: number
  bp?: number
  q?: number
  pan?: number
  /** Slow level modulation: values (0..1.x) spread over the burst, smoothed. */
  mod?: number[]
}

const curve = (n: number, f: (x: number) => number) => Float32Array.from({ length: n }, (_, k) => f(k / (n - 1)))

/** One crossfaded burst of a bed: fades in over AMB_XF, holds, fades out after AMB_PERIOD. */
function bed(ctx: Ctx, dest: AudioNode, t: number, i: number, salt: number, s: BedSpec, tr?: Tracker): number {
  const src = ctx.createBufferSource()
  src.buffer = ambNoise(ctx)
  src.loop = true
  src.playbackRate.value = s.rate ?? 1
  let last: AudioNode = src
  const filt = (type: BiquadFilterType, f: number, q: number) => {
    const b = ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = q
    last.connect(b)
    last = b
  }
  if (s.hp) filt('highpass', s.hp, 0.7)
  if (s.lp) filt('lowpass', s.lp, 0.7)
  if (s.bp) filt('bandpass', s.bp, s.q ?? 1)
  const g = ctx.createGain()
  g.gain.value = 0
  g.gain.setValueCurveAtTime(curve(48, (x) => s.gain * Math.sin((x * Math.PI) / 2)), t, AMB_XF)
  g.gain.setValueCurveAtTime(curve(48, (x) => s.gain * Math.cos((x * Math.PI) / 2)), t + AMB_PERIOD, AMB_XF)
  last.connect(g)
  last = g
  if (s.mod) {
    const m = ctx.createGain()
    m.gain.value = s.mod[0]
    m.gain.setValueCurveAtTime(Float32Array.from(s.mod), t, AMB_PERIOD + AMB_XF)
    last.connect(m)
    last = m
  }
  if (s.pan) {
    const p = ctx.createStereoPanner()
    p.pan.value = s.pan
    last.connect(p)
    last = p
  }
  last.connect(dest)
  const end = t + AMB_PERIOD + AMB_XF
  src.start(t, rnd(i * 31 + salt) * 4)
  src.stop(end + 0.02)
  src.onended = () => g.disconnect()
  tr?.add(src)
  return end
}

/** A smoothed random level curve (gusts, murmur) for one burst. */
function wobble(i: number, salt: number, points: number, depth: number, base = 1): number[] {
  const raw = Array.from({ length: points }, (_, k) => base - depth / 2 + depth * rnd(i * 977 + salt * 131 + k))
  // the first and last points are the same for every burst, so overlapping bursts agree at the seams
  raw[0] = base
  raw[points - 1] = base
  return raw.map((v, k) => (k === 0 || k === points - 1 ? v : (raw[k - 1] + 2 * v + raw[k + 1]) / 4))
}

const amb = (play: (c: Ctx, d: AudioNode, t: number, i: number, tr?: Tracker) => number): SfxDef => ({ loopPeriod: AMB_PERIOD, play })

// ---------------------------------------------------------------------------

export const STAGE2_SFX: Record<string, SfxDef> = {
  // --- jingles -------------------------------------------------------------
  badge_get: {
    jingle: jingle(
      'badge_get',
      'D major',
      150,
      { p1: { inst: 'brass' }, p2: { inst: 'harm' }, w: { inst: 'bass' } },
      {
        p1: 'D5:8. A4:16 D5:8 E5:8 F#5:4 A5:4 | B5:8 A5:8 G5:8 B5:8 A5:4 C#6:4 | D6:2 -:2',
        p2: 'F#4:4 F#4:4 A4:4 D5:4 | D5:2 C#5:4 E5:4 | @arp A4^059:2 -:2',
        w: 'D3:4 A2:4 D3:4 A2:4 | G2:4 D3:4 A2:4 E3:4 | D2:2 -:2',
        n: 'k:8 s:16 s:16 k:8 s:16 s:16 k:4 s:4 | k:8 h:8 s:8 h:8 s:16 s:16 s:16 s:16 t:16 t:16 tl:16 tl:16 | c:2 -:2',
      },
      'D | G A | D',
    ),
  },
  notebook: {
    jingle: jingle(
      'notebook',
      'G major',
      120,
      { p1: { inst: 'bell', echo: 0.3 }, p2: { inst: 'harm50' }, w: { inst: 'basssoft' } },
      {
        p1: 'G5:16 B5:16 D6:16 G6:16 B6:16 G6:16 D7:8 -:2',
        p2: 'v9 B4:2. -:4',
        w: 'v9 G2:2. -:4',
      },
      'G',
    ),
  },
  evolution_done: {
    jingle: jingle(
      'evolution_done',
      'Eb major',
      168,
      { p1: { inst: 'brass' }, p2: { inst: 'harm' }, w: { inst: 'bass' } },
      {
        p1: 'Eb5:16 G5:16 Bb5:16 Eb6:16 -:8 Bb5:8 Eb6:4 G6:4 | F6:8 Eb6:8 C6:8 Eb6:8 D6:8 Bb5:8 F5:8 D6:8 | Eb6:4 -:2.',
        p2: 'Bb4:2 Eb5:2 | C5:2 D5:2 | @arp G4^038:2 -:2',
        w: 'Eb3:4 Bb2:4 Eb3:4 Bb2:4 | Ab2:4 Eb3:4 Bb2:4 F3:4 | Eb2:2 -:2',
        n: 'k:8 s:16 s:16 k:8 s:8 k:4 s:4 | k:8 h:8 s:8 h:8 s:16 s:16 t:16 t:16 tl:16 tl:16 s:16 s:16 | c:2 -:2',
      },
      'Eb | Ab Bb | Eb',
    ),
  },

  // --- field skills (engine: FieldSkills plays skill_<id> on the cut-in) ---------
  skill_backprop: {
    // reverse whoosh up: swells, then stops dead on a tick
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'long', rate: 1, t, dur: 0.5, gain: 0.22, a: 0.42, bp: 500, sweepTo: 5000 }, tr)
      tone(c, d, { wave: 'pulse12', from: 220, to: 1760, slide: 0.44, t, dur: 0.5, gain: 0.05, a: 0.4 }, tr)
      return tone(c, d, { wave: 'pulse25s', from: hz('E6'), t: t + 0.46, dur: 0.12, gain: 0.08, a: 0.002 }, tr)
    },
  },
  skill_sample: {
    // dice rattle in a cup, two settling clacks, a small ding for the result
    play: (c, d, t, _i, tr) => {
      const hits = [0, 0.05, 0.085, 0.13, 0.16, 0.21, 0.26, 0.33, 0.42]
      hits.forEach((o, k) => {
        const g = 0.13 * (1 - k * 0.05)
        click(c, d, t + o, g, tr, 1500, 3 + (k % 3), (k % 2 ? 0.25 : -0.25))
        tone(c, d, { wave: 'tri', from: 820 + ((k * 137) % 360), to: 640, t: t + o, dur: 0.03, gain: g, a: 0.001 }, tr)
      })
      thud(c, d, t + 0.55, 0.14, tr, 520, 300, 0.05)
      thud(c, d, t + 0.6, 0.1, tr, 480, 280, 0.04)
      return tone(c, d, { wave: 'bell', from: hz('A6'), t: t + 0.66, dur: 0.3, gain: 0.07 }, tr)
    },
  },
  skill_embed: {
    // a heavy block scrapes along, then lands with a thunk
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'long', rate: 0.22, t, dur: 0.5, gain: 0.2, a: 0.04, hold: 0.35, lp: 700 }, tr)
      tone(c, d, { wave: 'tri', from: 66, to: 55, t, dur: 0.5, gain: 0.18, a: 0.04, hold: 0.35, vib: [40, 13] }, tr)
      return thud(c, d, t + 0.5, 0.55, tr, 160, 42, 0.24)
    },
  },
  skill_normalize: {
    // calming wash: filtered surf falling away under a soft major chord
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'long', rate: 0.7, t, dur: 1.3, gain: 0.12, a: 0.35, hold: 0.2, lp: 3500, sweepTo: 400 }, tr)
      ;['C5', 'E5', 'G5'].forEach((p, k) => {
        tone(c, d, { wave: 'pulse50s', from: hz(p), t: t + k * 0.06, dur: 1.25, gain: 0.035, a: 0.3, hold: 0.3, pan: (k - 1) * 0.3 }, tr)
      })
      return tone(c, d, { wave: 'bell', from: hz('E6'), t: t + 0.5, dur: 0.9, gain: 0.06 }, tr)
    },
  },
  skill_chain: {
    // links rattle out one by one, then the hook latches
    play: (c, d, t, _i, tr) => {
      for (let k = 0; k < 7; k++) {
        const o = t + k * 0.055
        tone(c, d, { wave: 'bell', from: hz('E7') * (1 + 0.03 * (k % 3)), t: o, dur: 0.07, gain: 0.05, pan: -0.3 + k * 0.1 }, tr)
        noise(c, d, { type: 'short', rate: 6, t: o, dur: 0.02, gain: 0.06, hp: 4000 }, tr)
      }
      click(c, d, t + 0.45, 0.15, tr, 1200, 3)
      thud(c, d, t + 0.45, 0.3, tr, 260, 120, 0.08)
      tone(c, d, { wave: 'pulse25', from: hz('A5'), t: t + 0.5, dur: 0.05, gain: 0.08 }, tr)
      return tone(c, d, { wave: 'pulse25', from: hz('E6'), t: t + 0.55, dur: 0.12, gain: 0.08, hold: 0.04 }, tr)
    },
  },
  skill_dilate: {
    // soft bloom: a G major chord opens up note by note, with a little air
    play: (c, d, t, _i, tr) => {
      let end = t
      ;['G4', 'D5', 'G5', 'B5'].forEach((p, k) => {
        end = tone(c, d, { wave: 'pulse50s', from: hz(p), t: t + k * 0.05, dur: 1.0, gain: 0.042, a: 0.25 + k * 0.05, hold: 0.2, pan: (k - 1.5) * 0.2 }, tr)
      })
      noise(c, d, { type: 'long', rate: 0.8, t, dur: 0.9, gain: 0.085, a: 0.4, bp: 300, sweepTo: 2500 }, tr)
      tone(c, d, { wave: 'pulse12', from: hz('G5'), arp: [0, 7, 12, 16], arpStep: 0.06, t: t + 0.25, dur: 0.7, gain: 0.035, a: 0.2 }, tr)
      return end
    },
  },
  skill_attend: {
    // bright lock-on beeps, then a whoosh away
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse25', from: hz('B6'), t, dur: 0.05, gain: 0.1, a: 0.001 }, tr)
      tone(c, d, { wave: 'pulse25', from: hz('E7'), t: t + 0.06, dur: 0.05, gain: 0.1, a: 0.001 }, tr)
      tone(c, d, { wave: 'pulse25', from: hz('E7'), t: t + 0.12, dur: 0.18, gain: 0.1, hold: 0.08, a: 0.001 }, tr)
      tone(c, d, { wave: 'bell', from: hz('E6'), t: t + 0.12, dur: 0.4, gain: 0.08 }, tr)
      tone(c, d, { wave: 'pulse12', from: 400, to: 2400, t: t + 0.3, dur: 0.45, gain: 0.04, a: 0.15 }, tr)
      return noise(c, d, { type: 'long', rate: 1.2, t: t + 0.3, dur: 0.5, gain: 0.2, a: 0.2, bp: 700, sweepTo: 6000 }, tr)
    },
  },
  skill_merge: {
    // two clacks, two tones sliding together, one fused tone
    play: (c, d, t, _i, tr) => {
      click(c, d, t, 0.16, tr, 1000, 4, -0.4)
      tone(c, d, { wave: 'tri', from: 600, to: 300, t, dur: 0.04, gain: 0.25, pan: -0.4 }, tr)
      click(c, d, t + 0.13, 0.16, tr, 1000, 4.5, 0.4)
      tone(c, d, { wave: 'tri', from: 680, to: 340, t: t + 0.13, dur: 0.04, gain: 0.25, pan: 0.4 }, tr)
      tone(c, d, { wave: 'pulse25s', from: hz('E5'), to: hz('A5'), slide: 0.22, t: t + 0.24, dur: 0.26, gain: 0.06, hold: 0.2, pan: -0.3 }, tr)
      tone(c, d, { wave: 'pulse25s', from: hz('D6'), to: hz('A5'), slide: 0.22, t: t + 0.24, dur: 0.26, gain: 0.06, hold: 0.2, pan: 0.3 }, tr)
      tone(c, d, { wave: 'pulse50s', from: hz('A5'), t: t + 0.46, dur: 0.45, gain: 0.05, hold: 0.1 }, tr)
      tone(c, d, { wave: 'bell', from: hz('A6'), t: t + 0.46, dur: 0.35, gain: 0.05 }, tr)
      return tone(c, d, { wave: 'bell', from: hz('A5'), t: t + 0.46, dur: 0.55, gain: 0.12 }, tr)
    },
  },

  // --- puzzle kit -------------------------------------------------------------
  switch_on: {
    play: (c, d, t, _i, tr) => {
      click(c, d, t, 0.12, tr, 2000)
      tone(c, d, { wave: 'pulse12', from: hz('C6'), t: t + 0.01, dur: 0.04, gain: 0.09, a: 0.001 }, tr)
      return tone(c, d, { wave: 'pulse12', from: hz('G6'), t: t + 0.05, dur: 0.07, gain: 0.09, a: 0.001 }, tr)
    },
  },
  switch_off: {
    play: (c, d, t, _i, tr) => {
      click(c, d, t, 0.1, tr, 2000)
      tone(c, d, { wave: 'pulse12', from: hz('G5'), t: t + 0.01, dur: 0.04, gain: 0.08, a: 0.001 }, tr)
      return tone(c, d, { wave: 'pulse12', from: hz('C5'), t: t + 0.05, dur: 0.07, gain: 0.08, a: 0.001 }, tr)
    },
  },
  gate_open: {
    // motor rumble, bars sliding, a clunk at the end
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'tri', from: 70, t, dur: 0.6, gain: 0.16, a: 0.03, hold: 0.4, vib: [30, 12] }, tr)
      noise(c, d, { type: 'long', rate: 0.35, t, dur: 0.6, gain: 0.12, a: 0.05, hold: 0.4, lp: 1200 }, tr)
      click(c, d, t + 0.6, 0.1, tr, 1500, 3)
      return thud(c, d, t + 0.6, 0.35, tr, 180, 60, 0.14)
    },
  },
  block_push: {
    minGap: 0.08,
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'tri', from: 85, to: 70, t, dur: 0.2, gain: 0.12, a: 0.01 }, tr)
      return noise(c, d, { type: 'long', rate: 0.3, t, dur: 0.2, gain: 0.16, a: 0.02, hold: 0.1, lp: 900 }, tr)
    },
  },
  block_land: {
    play: (c, d, t, _i, tr) => thud(c, d, t, 0.5, tr, 140, 45, 0.18),
  },
  ice_slide: {
    minGap: 0.08,
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'long', rate: 0.9, t, dur: 0.35, gain: 0.05, a: 0.03, bp: 6000, sweepTo: 3000 }, tr)
      return noise(c, d, { type: 'long', rate: 1.4, t, dur: 0.38, gain: 0.07, a: 0.03, hold: 0.15, hp: 3500 }, tr)
    },
  },
  teleport: {
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse12', from: hz('C5'), arp: [0, 4, 7, 12, 16, 19, 24], arpStep: 0.035, t, dur: 0.5, gain: 0.08, hold: 0.2 }, tr)
      noise(c, d, { type: 'long', rate: 1, t, dur: 0.5, gain: 0.1, a: 0.2, bp: 1000, sweepTo: 7000 }, tr)
      return tone(c, d, { wave: 'bell', from: hz('C7'), t: t + 0.4, dur: 0.3, gain: 0.05 }, tr)
    },
  },
  node_up: {
    minGap: 0.04,
    play: (c, d, t, _i, tr) => tone(c, d, { wave: 'pulse12', from: hz('E6'), to: hz('A6'), slide: 0.05, t, dur: 0.1, gain: 0.09, hold: 0.03, a: 0.001 }, tr),
  },
  node_down: {
    minGap: 0.04,
    play: (c, d, t, _i, tr) => tone(c, d, { wave: 'pulse12', from: hz('C6'), to: hz('G5'), slide: 0.05, t, dur: 0.1, gain: 0.09, hold: 0.03, a: 0.001 }, tr),
  },
  graph_solved: {
    // a dominant 7th climbs and resolves into a ringing C major chord
    play: (c, d, t, _i, tr) => {
      ;['G5', 'B5', 'D6', 'F6'].forEach((p, k) => {
        tone(c, d, { wave: 'pulse12', from: hz(p), t: t + k * 0.07, dur: 0.08, gain: 0.08, a: 0.001, hold: 0.03 }, tr)
      })
      let end = t
      ;['C6', 'E6', 'G6', 'C7'].forEach((p, k) => {
        end = tone(c, d, { wave: 'bell', from: hz(p), t: t + 0.3 + k * 0.04, dur: 0.85, gain: 0.1, pan: (k - 1.5) * 0.15 }, tr)
      })
      tone(c, d, { wave: 'pulse25s', from: hz('E5'), t: t + 0.3, dur: 0.6, gain: 0.05, hold: 0.15 }, tr)
      tone(c, d, { wave: 'tri', from: hz('C3'), t: t + 0.3, dur: 0.55, gain: 0.25, hold: 0.1 }, tr)
      return end
    },
  },
  counter_tick: {
    minGap: 0.03,
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'short', rate: 6, t, dur: 0.01, gain: 0.03, hp: 5000 }, tr)
      return tone(c, d, { wave: 'pulse12', from: hz('E7'), t, dur: 0.025, gain: 0.06, a: 0.001 }, tr)
    },
  },
  timer_done: {
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse25s', from: hz('E6'), t, dur: 0.2, gain: 0.05, hold: 0.06 }, tr)
      tone(c, d, { wave: 'bell', from: hz('E6'), t, dur: 0.45, gain: 0.12 }, tr)
      tone(c, d, { wave: 'pulse25s', from: hz('C6'), t: t + 0.18, dur: 0.3, gain: 0.05, hold: 0.1 }, tr)
      return tone(c, d, { wave: 'bell', from: hz('C6'), t: t + 0.18, dur: 0.65, gain: 0.12 }, tr)
    },
  },
  budget_out: {
    // over budget: a soft falling two-note "uh-oh", not a harsh buzzer
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse25', from: hz('D4'), t, dur: 0.18, gain: 0.09, hold: 0.1 }, tr)
      tone(c, d, { wave: 'tri', from: hz('D3'), t, dur: 0.18, gain: 0.12, hold: 0.1 }, tr)
      tone(c, d, { wave: 'pulse25', from: hz('A3'), to: hz('G#3'), slide: 0.3, t: t + 0.2, dur: 0.34, gain: 0.09, hold: 0.15 }, tr)
      return tone(c, d, { wave: 'tri', from: hz('A2'), t: t + 0.2, dur: 0.34, gain: 0.12, hold: 0.15 }, tr)
    },
  },

  // --- battle systems -----------------------------------------------------------
  ability_pop: {
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'short', rate: 5, t, dur: 0.03, gain: 0.06, hp: 3000 }, tr)
      tone(c, d, { wave: 'pulse12', from: hz('E5'), arp: [0, 7, 12, 19], arpStep: 0.03, t, dur: 0.2, gain: 0.08, hold: 0.08 }, tr)
      return tone(c, d, { wave: 'bell', from: hz('B6'), t: t + 0.12, dur: 0.3, gain: 0.08 }, tr)
    },
  },
  held_item: {
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'long', rate: 0.9, t, dur: 0.06, gain: 0.08, hp: 1500 }, tr)
      noise(c, d, { type: 'long', rate: 0.8, t: t + 0.06, dur: 0.06, gain: 0.06, hp: 1500 }, tr)
      tone(c, d, { wave: 'pulse25s', from: hz('D6'), t: t + 0.12, dur: 0.2, gain: 0.05, hold: 0.04 }, tr)
      return tone(c, d, { wave: 'bell', from: hz('G6'), t: t + 0.12, dur: 0.35, gain: 0.1 }, tr)
    },
  },
  evolve_pulse: {
    // one swell of the evolution glow; call repeatedly (or sfxLoop) during the scene
    loopPeriod: 0.62,
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse50s', from: hz('C5'), t, dur: 0.45, gain: 0.04, a: 0.15 }, tr)
      noise(c, d, { type: 'long', rate: 0.8, t, dur: 0.45, gain: 0.05, a: 0.2, bp: 600, sweepTo: 2000 }, tr)
      return tone(c, d, { wave: 'tri', from: hz('C3'), t, dur: 0.5, gain: 0.28, a: 0.12 }, tr)
    },
  },
  tamper_glitch: {
    // subtle UI glitch: a few wrong pitches and a dropout, deliberately quiet
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse12', from: 900, arp: [0, 13, 6, 18, 1, 11, -5, 7], arpStep: 0.022, t, dur: 0.2, gain: 0.035, hold: 0.12, a: 0.001 }, tr)
      noise(c, d, { type: 'short', rate: 7, t: t + 0.05, dur: 0.03, gain: 0.04, hp: 3000 }, tr)
      tone(c, d, { wave: 'pulse50', from: 120, t: t + 0.1, dur: 0.06, gain: 0.03, a: 0.001 }, tr)
      return noise(c, d, { type: 'short', rate: 5, t: t + 0.19, dur: 0.02, gain: 0.03, hp: 2500 }, tr)
    },
  },
  key_turn: {
    play: (c, d, t, _i, tr) => {
      click(c, d, t, 0.1, tr, 2500, 5)
      click(c, d, t + 0.09, 0.1, tr, 2500, 4.5)
      click(c, d, t + 0.14, 0.07, tr, 2500, 5)
      return thud(c, d, t + 0.18, 0.3, tr, 220, 110, 0.1)
    },
  },
  refuse: {
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse25s', from: hz('E4'), t, dur: 0.14, gain: 0.1, hold: 0.08 }, tr)
      tone(c, d, { wave: 'tri', from: hz('E3'), t, dur: 0.14, gain: 0.12, hold: 0.08 }, tr)
      tone(c, d, { wave: 'pulse25s', from: hz('C4'), t: t + 0.16, dur: 0.22, gain: 0.1, hold: 0.12 }, tr)
      return tone(c, d, { wave: 'tri', from: hz('C3'), t: t + 0.16, dur: 0.22, gain: 0.12, hold: 0.12 }, tr)
    },
  },
  obey: {
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse25s', from: hz('C5'), t, dur: 0.08, gain: 0.09, hold: 0.03 }, tr)
      return tone(c, d, { wave: 'pulse25s', from: hz('G5'), t: t + 0.09, dur: 0.15, gain: 0.09, hold: 0.05 }, tr)
    },
  },
  eval_on: {
    // the EVAL lamp powers up: hum rising, then two bright pips
    play: (c, d, t, _i, tr) => {
      click(c, d, t, 0.08, tr, 2000)
      tone(c, d, { wave: 'pulse50s', from: 90, to: 180, slide: 0.2, t, dur: 0.4, gain: 0.08, a: 0.02, hold: 0.15 }, tr)
      tone(c, d, { wave: 'pulse25', from: hz('A6'), t: t + 0.18, dur: 0.08, gain: 0.07, a: 0.001 }, tr)
      return tone(c, d, { wave: 'pulse25', from: hz('E7'), t: t + 0.26, dur: 0.12, gain: 0.06, a: 0.001, hold: 0.03 }, tr)
    },
  },
  eval_off: {
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse25', from: hz('E7'), t, dur: 0.06, gain: 0.06, a: 0.001 }, tr)
      tone(c, d, { wave: 'pulse25', from: hz('A6'), t: t + 0.07, dur: 0.06, gain: 0.06, a: 0.001 }, tr)
      tone(c, d, { wave: 'pulse50s', from: 180, to: 70, slide: 0.25, t: t + 0.1, dur: 0.3, gain: 0.07, a: 0.01 }, tr)
      return click(c, d, t + 0.38, 0.07, tr, 2000)
    },
  },
  temperature_tick: {
    minGap: 0.03,
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'short', rate: 6, t, dur: 0.01, gain: 0.03, hp: 4000 }, tr)
      return tone(c, d, { wave: 'tri', from: hz('A6'), t, dur: 0.035, gain: 0.1, a: 0.001 }, tr)
    },
  },

  // --- world ----------------------------------------------------------------
  train_arrive: {
    // ~3.2 s: rumble, wheel clacks slowing down, brake squeal, air-brake hiss
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'long', rate: 0.18, t, dur: 2.8, gain: 0.16, a: 0.3, hold: 1.8, lp: 400 }, tr)
      tone(c, d, { wave: 'tri', from: 48, to: 40, t, dur: 2.6, gain: 0.12, a: 0.3, hold: 1.6, vib: [30, 9] }, tr)
      let o = 0
      for (let k = 0; o < 2.3; k++) {
        noise(c, d, { type: 'long', rate: 0.5, t: t + o, dur: 0.05, gain: 0.09, bp: 1200 }, tr)
        o += 0.12 + k * 0.022
      }
      tone(c, d, { wave: 'pulse50s', from: 2600, to: 2450, t: t + 1.2, dur: 1.2, gain: 0.025, a: 0.2, hold: 0.6, vib: [25, 7] }, tr)
      thud(c, d, t + 2.45, 0.2, tr, 120, 50, 0.15)
      return noise(c, d, { type: 'long', rate: 1.5, t: t + 2.5, dur: 0.65, gain: 0.12, a: 0.01, hold: 0.25, hp: 3000 }, tr)
    },
  },
  train_depart: {
    // ~3.2 s: hiss, a two-note horn, clacks speeding up, rumble fading away
    play: (c, d, t, _i, tr) => {
      noise(c, d, { type: 'long', rate: 1.5, t, dur: 0.45, gain: 0.1, a: 0.01, hold: 0.2, hp: 3000 }, tr)
      for (const p of ['A4', 'C#5', 'E5']) tone(c, d, { wave: 'pulse50s', from: hz(p), t: t + 0.4, dur: 0.7, gain: 0.05, a: 0.04, hold: 0.45 }, tr)
      let o = 0.9
      for (let k = 0; o < 3.0; k++) {
        noise(c, d, { type: 'long', rate: 0.5, t: t + o, dur: 0.05, gain: 0.09 * Math.max(0.3, 1 - (o - 0.9) / 2.6), bp: 1200 }, tr)
        o += Math.max(0.1, 0.38 - k * 0.03)
      }
      tone(c, d, { wave: 'tri', from: 40, to: 52, t: t + 0.7, dur: 2.5, gain: 0.12, a: 0.6, hold: 0.8, vib: [30, 9] }, tr)
      return noise(c, d, { type: 'long', rate: 0.18, t: t + 0.6, dur: 2.6, gain: 0.15, a: 0.6, hold: 1.0, lp: 400 }, tr)
    },
  },
  crossing_bell: {
    // loopable: sfxLoop('crossing_bell'); each ding has fully decayed before the next
    loopPeriod: 0.55,
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'pulse12', from: hz('G6'), t, dur: 0.05, gain: 0.03, a: 0.001 }, tr)
      return tone(c, d, { wave: 'bell', from: hz('G5'), t, dur: 0.5, gain: 0.12, a: 0.001 }, tr)
    },
  },
  turnstile: {
    play: (c, d, t, _i, tr) => {
      click(c, d, t, 0.12, tr, 1800, 3)
      for (const o of [0.05, 0.09, 0.13]) click(c, d, t + o, 0.07, tr, 2500, 5)
      return thud(c, d, t + 0.2, 0.3, tr, 120, 60, 0.12)
    },
  },
  elevator_ding: {
    play: (c, d, t, _i, tr) => {
      tone(c, d, { wave: 'tine', from: hz('E6'), t, dur: 1.2, gain: 0.06, a: 0.001 }, tr)
      return tone(c, d, { wave: 'bell', from: hz('E6'), t, dur: 1.2, gain: 0.14, a: 0.001 }, tr)
    },
  },

  // --- ambience (sfxLoop; Atmosphere plays amb_<weather>) ------------------------
  amb_rain: amb((c, d, t, i, tr) => {
    bed(c, d, t, i, 1, { gain: 0.05, hp: 900, lp: 6500 }, tr)
    bed(c, d, t, i, 2, { gain: 0.035, lp: 900, rate: 0.5 }, tr)
    // a few droplets inside this burst's own window
    for (let k = 0; k < 7; k++) {
      const o = rnd(i * 53 + k) * AMB_PERIOD
      noise(c, d, { type: 'short', rate: 4 + rnd(i * 7 + k) * 3, t: t + AMB_XF * 0.5 + o * 0.8, dur: 0.012, gain: 0.018, bp: 3000 + rnd(k + i) * 3000, pan: rnd(i + k * 3) - 0.5 }, tr)
    }
    return t + AMB_PERIOD + AMB_XF
  }),
  amb_snow: amb((c, d, t, i, tr) =>
    // near-silent wind: a low band of air with slow gusts
    bed(c, d, t, i, 3, { gain: 0.026, bp: 420, q: 0.8, rate: 0.6, mod: wobble(i, 3, 6, 0.7) }, tr),
  ),
  amb_fog: amb((c, d, t, i, tr) => {
    bed(c, d, t, i, 4, { gain: 0.04, lp: 320, rate: 0.5, mod: wobble(i, 4, 5, 0.4) }, tr)
    return bed(c, d, t, i, 5, { gain: 0.011, bp: 2600, q: 0.7, mod: wobble(i, 5, 5, 0.5) }, tr)
  }),
  amb_station: amb((c, d, t, i, tr) => {
    // crowd murmur suggested by band-limited noise with a syllable-rate wobble, plus hall rumble
    bed(c, d, t, i, 6, { gain: 0.06, bp: 380, q: 1.6, pan: -0.3, mod: wobble(i, 6, 22, 0.9) }, tr)
    bed(c, d, t, i, 7, { gain: 0.05, bp: 720, q: 1.6, pan: 0.25, mod: wobble(i, 7, 25, 0.9) }, tr)
    bed(c, d, t, i, 8, { gain: 0.033, bp: 1250, q: 1.8, mod: wobble(i, 8, 19, 0.9) }, tr)
    return bed(c, d, t, i, 9, { gain: 0.05, lp: 160, rate: 0.4 }, tr)
  }),
}
