// Gradient Gym floors (tools/maps/gym1.py, gradMode: walk). Reads the built maps and checks the
// promises the rooms make to the player, by brute force over every lever setting:
// - the lobby's rule ("G + -> step down, G - -> step up") never raises LOSS anywhere in range;
// - room 3: any 3 gradient-following steps reach LOSS 0, and no plan with a wrong step does;
// - hard mode: only "biggest |G| first" reaches 0 inside its budget of 2;
// - room 3's x really is a branch whose two shares point opposite ways.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CompGraph, type GNodeDef, type GOp } from '../graph'

interface Room { g: CompGraph; inputs: { id: string; min: number; max: number }[]; budget?: number; loss: string; s0: number[] }

function load(mapId: string): Room {
  const d = JSON.parse(readFileSync(resolve(__dirname, `../../../../public/assets/game/maps/${mapId}.tmj`), 'utf8'))
  const objs: { type: string; properties?: { name: string; value: unknown }[] }[] = d.layers.flatMap((l: { objects?: unknown[] }) => l.objects ?? [])
  const P = (o: (typeof objs)[number]) => Object.fromEntries((o.properties ?? []).map((p) => [p.name, p.value])) as Record<string, unknown>
  const nodes: GNodeDef[] = []
  const inputs: Room['inputs'] = []
  const wires: { from: string; to: string }[] = []
  let budget: number | undefined
  for (const o of objs) {
    const p = P(o)
    if (o.type === 'gnode') {
      nodes.push({ id: String(p.id), op: String(p.op) as GOp, value: p.value === undefined ? undefined : Number(p.value) })
      if (p.op === 'mul' && p.k !== undefined) {
        nodes.push({ id: `${p.id}.k`, op: 'const', value: Number(p.k) })
        wires.push({ from: `${p.id}.k`, to: String(p.id) })
      }
      if (p.op === 'input') inputs.push({ id: String(p.id), min: Number(p.min), max: Number(p.max) })
    } else if (o.type === 'wire') wires.push({ from: String(p.from), to: String(p.to) })
    else if (o.type === 'graph') {
      expect(p.gradMode).toBe('walk')
      if (p.budget !== undefined) budget = Number(p.budget)
    }
  }
  const g = new CompGraph(nodes, wires)
  return { g, inputs, budget, loss: g.lossNode()!, s0: inputs.map((inp) => Number(g.nodes.get(inp.id)!.value)) }
}

type St = number[]
const set = (r: Room, s: St) => r.inputs.forEach((inp, i) => r.g.setValue(inp.id, s[i]))
const lossAt = (r: Room, s: St) => {
  set(r, s)
  return r.g.value(r.loss)
}
/** Rule steps from s: [input index, new state] for each input with G != 0 that can move against its sign. */
function ruleSteps(r: Room, s: St): [number, St][] {
  set(r, s)
  const out: [number, St][] = []
  r.inputs.forEach((inp, i) => {
    const g = r.g.grad(inp.id)
    if (!g) return
    const v = s[i] + (g > 0 ? -1 : 1)
    if (v < inp.min || v > inp.max) return
    const n = [...s]
    n[i] = v
    out.push([i, n])
  })
  return out
}
function* box(r: Room, i = 0, acc: St = []): Generator<St> {
  if (i === r.inputs.length) {
    yield acc
    return
  }
  for (let v = r.inputs[i].min; v <= r.inputs[i].max; v++) yield* box(r, i + 1, [...acc, v])
}
const start = (r: Room): St => [...r.s0]

/** Every sequence of gradient-following steps from s, up to `left` steps: lengths that reach 0 (Infinity = fails). */
function ruleOutcomes(r: Room, s: St, left: number, path: number[] = [], out: { path: number[]; ok: boolean }[] = []) {
  if (lossAt(r, s) === 0) out.push({ path, ok: true })
  else if (left === 0) out.push({ path, ok: false })
  else for (const [i, n] of ruleSteps(r, s)) ruleOutcomes(r, n, left - 1, [...path, i], out)
  return out
}
/** Can LOSS 0 be reached within `left` steps of any kind, using at least one step against the rule? */
function wrongWins(r: Room, s: St, left: number, wrong = false): boolean {
  if (lossAt(r, s) === 0) return wrong
  if (left === 0) return false
  set(r, s)
  const gs = r.inputs.map((inp) => r.g.grad(inp.id))
  for (let i = 0; i < r.inputs.length; i++) {
    for (const dv of [-1, 1]) {
      const v = s[i] + dv
      if (v < r.inputs[i].min || v > r.inputs[i].max) continue
      const n = [...s]
      n[i] = v
      const w = wrong || gs[i] === 0 || Math.sign(dv) === Math.sign(gs[i])
      if (wrongWins(r, n, left - 1, w)) return true
    }
  }
  return false
}

describe('Gradient Gym floors', () => {
  for (const id of ['gym1_r1', 'gym1_r2', 'gym1_r3', 'gym1_r4']) {
    it(`${id}: stepping against the gradient's sign never raises LOSS (whole lever range)`, () => {
      const r = load(id)
      expect(lossAt(r, start(r))).toBeGreaterThan(0)
      for (const s of box(r)) {
        const L = lossAt(r, s)
        if (L === 0) continue
        for (const [, n] of ruleSteps(r, s)) {
          // in hard mode the promise only has to hold inside the 2-step budget (checked below)
          if (id === 'gym1_r4') continue
          expect(lossAt(r, n), `${id} ${s} -> ${n}`).toBeLessThan(L)
        }
      }
    })
  }

  it('room 1: two steps down, and stepping up shows LOSS climbing', () => {
    const r = load('gym1_r1')
    expect(ruleOutcomes(r, start(r), 6).every((o) => o.ok && o.path.length === 2)).toBe(true)
    expect(lossAt(r, [3])).toBeGreaterThan(lossAt(r, [2]))
  })

  it('room 2: a steps UP while OUT is too big (the chain flips the sign); every rule path wins in 3', () => {
    const r = load('gym1_r2')
    set(r, start(r))
    expect(r.g.grad('r2a')).toBeLessThan(0)
    expect(r.g.grad('r2w')).toBeGreaterThan(0)
    const outs = ruleOutcomes(r, start(r), 6)
    expect(outs.every((o) => o.ok && o.path.length === 3)).toBe(true)
  })

  it('room 3: the branch shares point opposite ways; budget 3 fits every rule path and no wrong one', () => {
    const r = load('gym1_r3')
    set(r, start(r))
    const shares = r.g.consumers('r3x').map((c) => r.g.grad(c) * r.g.slope('r3x', c))
    expect(shares.length).toBe(2)
    expect(Math.sign(shares[0])).toBe(-Math.sign(shares[1]))
    expect(shares[0] + shares[1]).toBe(r.g.grad('r3x'))
    expect(r.budget).toBe(3)
    const outs = ruleOutcomes(r, start(r), r.budget!)
    expect(outs.length).toBeGreaterThan(1)
    expect(outs.every((o) => o.ok)).toBe(true)
    expect(wrongWins(r, start(r), r.budget!)).toBe(false)
  })

  it('hard mode: only the biggest |G| each time reaches LOSS 0 in 2 steps, and LOSS falls on every rule step', () => {
    const r = load('gym1_r4')
    expect(r.inputs.length).toBe(3)
    const outs = ruleOutcomes(r, start(r), r.budget!)
    const wins = outs.filter((o) => o.ok)
    expect(wins.length).toBe(1)
    // the winner took the biggest |G| both times
    let s = start(r)
    for (const i of wins[0].path) {
      set(r, s)
      const gs = r.inputs.map((inp) => Math.abs(r.g.grad(inp.id)))
      expect(gs[i]).toBe(Math.max(...gs))
      s = ruleSteps(r, s).find(([k]) => k === i)![1]
    }
    // inside the budget, following the rule never raises LOSS
    const walk = (st: St, left: number) => {
      if (!left || lossAt(r, st) === 0) return
      const L = lossAt(r, st)
      for (const [, n] of ruleSteps(r, st)) {
        expect(lossAt(r, n)).toBeLessThan(L)
        walk(n, left - 1)
      }
    }
    walk(start(r), r.budget!)
    expect(wrongWins(r, start(r), r.budget!)).toBe(false)
  })

  it('values stay small enough to read at 1x (|value|, |G| <= 99)', () => {
    for (const id of ['gym1_r1', 'gym1_r2', 'gym1_r3', 'gym1_r4']) {
      const r = load(id)
      for (const s of box(r)) {
        set(r, s)
        if (r.g.value(r.loss) > 99) continue // far corners a player never reaches by following G
        for (const n of r.g.nodes.keys()) {
          expect(Math.abs(r.g.value(n))).toBeLessThanOrEqual(99)
          expect(Math.abs(r.g.grad(n))).toBeLessThanOrEqual(99)
        }
      }
    }
  })
})
