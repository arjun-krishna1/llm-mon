// The Embedding Gym's rooms must be solvable, the wrong moves must really be wrong, and the numbers
// the rooms show must come from the models (embeddings.ts / gym3.ts), with the floor layout
// mirrored from tools/maps/paloalto.py.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  AT_MAX, AT_MIN, BASE_CRIES, CALLS, CRIES, DEV, DEV_BAR, EMBED_MAP, HALL_FIELD, LAYER_CARDS, LAYER_START, MAP_ORIGIN, MAP_W, MAP_H, NEW_CALL, NEW_CRY,
  NEXT_IS_VOWEL, PEEKED, SETTINGS, TEST, TRAIN,
  answer, bestSingleNeuron, callsOf, checkHall, fires, inherited, layerScore, neuronLine, parseSetting, questions, quarterAt, quarterFor, score,
  settingKey, verdict, type Cell,
} from '../embeddings'

const PY = readFileSync(resolve(__dirname, '../../../../tools/maps/paloalto.py'), 'utf8')
function pyDict(name: string): Record<string, Cell> {
  const m = new RegExp(name + ' = \\{([^}]*)\\}').exec(PY)
  expect(m, name).toBeTruthy()
  const out: Record<string, Cell> = {}
  for (const e of m![1].matchAll(/'(\w+)': \((\d+), (\d+)\)/g)) out[e[1]] = { x: Number(e[2]), y: Number(e[3]) }
  return out
}

// ---- a tiny push simulator for room 1 (17x13 room: floor x 1..15, y 2..11)
const OBST = new Set<string>(['12,2', '12,3', '12,4', '12,5', '13,5', '15,5', '13,7', '15,8', '15,10'])
const floor = (x: number, y: number) => x >= 1 && x <= 15 && y >= 2 && y <= 11 && !OBST.has(`${x},${y}`)
const DIRS: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
function reach(from: Cell, to: Cell, blocks: Record<string, Cell>): boolean {
  const occ = new Set(Object.values(blocks).map((b) => `${b.x},${b.y}`))
  const seen = new Set([`${from.x},${from.y}`])
  const q = [from]
  while (q.length) {
    const c = q.shift()!
    if (c.x === to.x && c.y === to.y) return true
    for (const [dx, dy] of Object.values(DIRS)) {
      const n = { x: c.x + dx, y: c.y + dy }
      const k = `${n.x},${n.y}`
      if (!floor(n.x, n.y) || occ.has(k) || seen.has(k)) continue
      seen.add(k)
      q.push(n)
    }
  }
  return false
}
/** Play a push list from the start; returns the final positions (throws on an impossible push). */
function play(start: Record<string, Cell>, pushes: Array<[string, string, number]>): Record<string, Cell> {
  const pos: Record<string, Cell> = JSON.parse(JSON.stringify(start))
  let player: Cell = { x: 8, y: 11 }
  for (const [cry, dir, n] of pushes) {
    const [dx, dy] = DIRS[dir]
    for (let i = 0; i < n; i++) {
      const b = pos[cry]
      const stand = { x: b.x - dx, y: b.y - dy }
      const to = { x: b.x + dx, y: b.y + dy }
      if (!floor(stand.x, stand.y) || !reach(player, stand, pos)) throw new Error(`can't reach ${stand.x},${stand.y} to push ${cry} ${dir}`)
      if (!floor(to.x, to.y) || Object.values(pos).some((o) => o.x === to.x && o.y === to.y)) throw new Error(`${cry} blocked going ${dir} at ${b.x},${b.y}`)
      pos[cry] = to
      player = b
    }
  }
  return pos
}
/** The solution the autopilot plays (stage3a.cjs), parsed from paloalto.py's comment. */
const SOLUTION: Array<[string, string, number]> = [...(/HALL_SOLUTION = \[([^\]]*)\]/.exec(PY)?.[1] ?? '').matchAll(/\('(\w+)', '(\w+)', (\d+)\)/g)].map((m) => [m[1], m[2], Number(m[3])])

describe('room 1: the embedding hall', () => {
  it('every cry is placed by its calls; look-alike cries live far apart', () => {
    expect(quarterFor('KO')).toBe('NW')
    expect(quarterFor('MI')).toBe('NW')
    expect(quarterFor('RA')).toBe('NE')
    expect(quarterFor('KU')).toBe('SW')
    expect(quarterFor('RI')).toBe('SE')
    expect(quarterFor(NEW_CRY)).toBe('NW')
    // no letter tells you: cries sharing a letter sit in different neighbourhoods
    for (const [a, b] of [['KO', 'KU'], ['RA', 'RI'], ['TA', 'TU'], ['MI', 'MO']]) expect(quarterFor(a)).not.toBe(quarterFor(b))
    // ZE was heard once; the boards never show it
    expect(callsOf(NEW_CRY)).toEqual([NEW_CALL])
    expect(CALLS.some((c) => c.includes(NEW_CRY))).toBe(false)
    // cries in one neighbourhood were heard in the same calls (same company, same spot)
    const ctx = (c: string) => callsOf(c).map((x) => x.replace(c, '_')).sort().join('|')
    expect(ctx('KO')).toBe(ctx('MI'))
    expect(ctx('MO')).toBe(ctx('RI'))
  })

  it('ZE inherits its neighbours’ calls: among KO and MI it fits ZE TU !, never heard', () => {
    expect(inherited(NEW_CRY, ['KO', 'MI'])).toEqual(['ZE TU !'])
    expect(inherited(NEW_CRY, ['MO', 'RI'])).toEqual(['KU ZE ?', 'TA ZE ?'])
    for (const w of inherited(NEW_CRY, ['KO', 'MI'])) expect([...CALLS, NEW_CALL]).not.toContain(w)
  })

  it('starts with every cry misplaced; field mirrors python', () => {
    const start = pyDict('HALL_START')
    expect(Object.keys(start).sort()).toEqual([...CRIES].sort())
    for (const c of CRIES) expect(quarterAt(start[c])).not.toBe(quarterFor(c))
    const f = /HALL_FIELD = \((\d+), (\d+), (\d+), (\d+), (\d+), (\d+)\)/.exec(PY)!
    expect(f.slice(1).map(Number)).toEqual([HALL_FIELD.x0, HALL_FIELD.y0, HALL_FIELD.x1, HALL_FIELD.y1, HALL_FIELD.eastFrom, HALL_FIELD.southFrom])
    expect(checkHall(start).solved).toBe(false)
  })

  it('the autopilot pushes work and solve it', () => {
    expect(SOLUTION.length).toBeGreaterThan(8)
    const start = pyDict('HALL_START')
    const zeAt = SOLUTION.findIndex(([c]) => c === NEW_CRY)
    const mid = checkHall(play(start, SOLUTION.slice(0, zeAt)))
    expect(mid.basePlaced).toBe(true)
    expect(mid.newFits).toBe(false)
    expect(mid.newGuess.length).toBeGreaterThan(0)
    const end = checkHall(play(start, SOLUTION))
    expect(end.solved).toBe(true)
    expect(end.newGuess).toEqual(['ZE TU !'])
  })

  it('random placements essentially never solve', () => {
    // every cry dropped in a random neighbourhood: 1 in 4^9 solves
    let solved = 0
    let seed = 7
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
    const cells: Record<string, Cell> = { NW: { x: 3, y: 4 }, NE: { x: 9, y: 4 }, SW: { x: 3, y: 9 }, SE: { x: 9, y: 9 } }
    for (let t = 0; t < 2000; t++) {
      const pos: Record<string, Cell> = {}
      CRIES.forEach((c, i) => { const q = Object.keys(cells)[Math.floor(rnd() * 4)]; pos[c] = { x: cells[q].x + (i % 3), y: cells[q].y + (i % 2) } })
      if (checkHall(pos).solved) solved++
    }
    expect(solved).toBeLessThan(3)
    expect(BASE_CRIES.length).toBe(8)
  })
})

describe('room 2: the hidden layer', () => {
  it('starts lazy; one neuron tops out at 7', () => {
    expect(layerScore(LAYER_START)).toBe(5)
    expect(bestSingleNeuron()).toBeLessThan(LAYER_CARDS)
    expect(bestSingleNeuron()).toBe(7)
  })
  it('two lines fence off the middle: 8 of 8', () => {
    const sol = [{ dir: 2, at: -2 }, { dir: 6, at: -3 }]
    expect(layerScore(sol)).toBe(LAYER_CARDS)
    for (const t of Object.keys(EMBED_MAP)) expect(fires(sol[0], EMBED_MAP[t]) && fires(sol[1], EMBED_MAP[t])).toBe(NEXT_IS_VOWEL[t])
  })
  it('a full score is reachable from the start with the levers (turns and slides) alone', () => {
    let found = false
    for (let d1 = 0; d1 < 8 && !found; d1++) for (let a1 = AT_MIN; a1 <= AT_MAX && !found; a1++)
      for (let d2 = 0; d2 < 8 && !found; d2++) for (let a2 = AT_MIN; a2 <= AT_MAX; a2++) if (layerScore([{ dir: d1, at: a1 }, { dir: d2, at: a2 }]) === LAYER_CARDS) { found = true; break }
    expect(found).toBe(true)
  })
  it('the drawn line is the neuron', () => {
    for (let dir = 0; dir < 8; dir++) for (let at = AT_MIN; at <= AT_MAX; at++) {
      const n = { dir, at }
      const L = neuronLine(n)
      const all = Object.values(EMBED_MAP)
      if (!L) {
        // the line misses the map: all fire or none do
        const f = all.map((c) => fires(n, c))
        expect(f.every(Boolean) || f.every((v) => !v)).toBe(true)
        continue
      }
      for (const c of all) {
        const side = (c.x - L.a.x) * L.nx + (c.y - L.a.y) * L.ny
        expect(side > 0).toBe(fires(n, c))
      }
      for (const p of [L.a, L.b]) {
        expect(p.x).toBeGreaterThanOrEqual(MAP_ORIGIN.x - 0.5 - 1e-9)
        expect(p.x).toBeLessThanOrEqual(MAP_ORIGIN.x + MAP_W - 0.5 + 1e-9)
        expect(p.y).toBeGreaterThanOrEqual(MAP_ORIGIN.y - 0.5 - 1e-9)
        expect(p.y).toBeLessThanOrEqual(MAP_ORIGIN.y + MAP_H - 0.5 + 1e-9)
      }
    }
  })
})

describe('room 3: TRAIN / DEV / TEST', () => {
  const R = Object.fromEntries(SETTINGS.map((m) => [settingKey(m), { train: score(m, TRAIN).pct, dev: score(m, DEV).pct, test: score(m, TEST).pct }]))
  it('the three sets do not overlap; the peek shows TEST names', () => {
    const all = [...TRAIN, ...DEV, ...TEST]
    expect(new Set(all).size).toBe(all.length)
    for (const n of PEEKED) expect(TEST).toContain(n)
  })
  it('six settings, different reasons', () => {
    // too small: both low, and studying longer changes nothing
    expect(R['small:short']).toEqual(R['small:long'])
    expect(verdict(R['small:long'].train, R['small:long'].dev)).toBe('underfit')
    // not finished learning: both low, study longer
    expect(verdict(R['medium:short'].train, R['medium:short'].dev)).toBe('underfit')
    expect(R['medium:short'].train).toBeLessThan(R['medium:long'].train)
    // memorised: TRAIN 100, DEV far below
    expect(R['huge:long'].train).toBe(100)
    expect(verdict(R['huge:long'].train, R['huge:long'].dev)).toBe('overfit')
    // two pass; the better TRAIN score is the worse DEV score
    expect(R['medium:long'].dev).toBeGreaterThanOrEqual(DEV_BAR)
    expect(R['huge:short'].dev).toBeGreaterThanOrEqual(DEV_BAR)
    expect(R['huge:short'].train).toBeGreaterThan(R['medium:long'].train)
    expect(R['medium:long'].dev).toBeGreaterThan(R['huge:short'].dev)
    // and DEV chose well: the best DEV model is also the best on TEST
    const best = SETTINGS.map(settingKey).sort((a, b) => R[b].dev - R[a].dev)[0]
    expect(best).toBe('medium:long')
    for (const k of Object.keys(R)) expect(R[best].test).toBeGreaterThanOrEqual(R[k].test)
    expect(SETTINGS.filter((m) => R[settingKey(m)].dev >= DEV_BAR).length).toBe(2)
  })
  it('HUGE LONG recites every training name', () => {
    for (const q of questions(TRAIN)) expect(answer({ cap: 'huge', study: 'long' }, q)).toBe('aeiouy'.includes(q.name[q.i]))
  })
  it('older one-knob saves read as a LONG study', () => {
    expect(parseSetting('medium')).toEqual({ cap: 'medium', study: 'long' })
    expect(parseSetting('huge:short')).toEqual({ cap: 'huge', study: 'short' })
    expect(parseSetting('nonsense')).toBeNull()
  })
  it('the honest score without the peeked names is on the other four', () => {
    const rest = TEST.filter((n) => !PEEKED.includes(n))
    expect(rest.length).toBe(4)
    expect(score({ cap: 'medium', study: 'long' }, rest).pct).toBeGreaterThanOrEqual(DEV_BAR)
    // the peek never helps: half a test, and no better a number
    expect(score({ cap: 'medium', study: 'long' }, rest).pct).toBeLessThan(score({ cap: 'medium', study: 'long' }, TEST).pct)
  })
})
