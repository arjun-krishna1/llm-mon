// The Mark I's room (CONTENT-S7A): pure maths for markI.ts, tested in __tests__/markIMath.test.ts.
//
// The floor is a 5 x 5 board of lamps, x and y from -2 to 2 (y up). A unit is one perceptron: three dials, w1 (across),
// w2 (up and down) and a bias b; it lights a cell GOLD when w1 x + w2 y + b > 0, else BLUE. The boundary is one straight
// line. Rosenblatt's learning rule (1958): show it a point; if it answers wrong, add the point to the dials (for a gold
// point) or take it away (for a blue one), and move the bias the same way.
//
// Rounds: (1) bright on the right, by hand; (2) a diagonal, by hand; (3) let it learn (the rule finds a line when there is
// one); (4) XOR: two gold corners on one diagonal, two blue on the other. No line sorts all four: the most any line gets is
// three (Minsky and Papert, Perceptrons, 1969, proved limits like this for one layer). The decision is to say so. (5) One
// hidden layer: two units, each a line, and an output that lights when either does. Now XOR sorts.

export interface Pt { x: number; y: number; gold: boolean }
export interface Unit { w1: number; w2: number; b: number }
export interface Round { id: number; title: string; pts: Pt[]; /** a single line can sort it */ separable: boolean; /** two units, OR */ hidden?: boolean; /** the machine turns its own dials */ learn?: boolean }

/** Each dial has stops at -3 and +3 (the Mark I's weights were motor-driven potentiometers). */
export const DIAL_MIN = -3
export const DIAL_MAX = 3
export const ZERO: Unit = { w1: 0, w2: 0, b: 0 }

const g = (x: number, y: number): Pt => ({ x, y, gold: true })
const u = (x: number, y: number): Pt => ({ x, y, gold: false })

export const ROUNDS: Round[] = [
  { id: 1, title: 'BRIGHT ON THE RIGHT', separable: true, pts: [g(1, -1), g(2, 1), g(1, 2), g(2, -2), u(-1, 1), u(-2, -1), u(-1, -2), u(-2, 2)] },
  { id: 2, title: 'A SLANT', separable: true, pts: [g(-2, 0), g(-1, 1), g(0, 2), g(1, 2), u(0, -2), u(1, 0), u(2, 1), u(2, -1)] },
  { id: 3, title: 'LET IT LEARN', separable: true, learn: true, pts: [g(1, 1), g(2, 0), g(0, 2), g(2, 2), u(0, 0), u(-1, 1), u(1, -1), u(-2, -1)] },
  { id: 4, title: 'EXCLUSIVE OR', separable: false, pts: [g(-1, 1), g(1, -1), u(1, 1), u(-1, -1)] },
  { id: 5, title: 'ONE HIDDEN LAYER', separable: false, hidden: true, pts: [g(-1, 1), g(1, -1), u(1, 1), u(-1, -1)] },
]

export function fires(a: Unit, x: number, y: number): boolean {
  return a.w1 * x + a.w2 * y + a.b > 0
}
/** What the board says at (x, y): one unit, or (hidden layer) gold when either unit fires. */
export function output(a: Unit, x: number, y: number, b?: Unit): boolean {
  return fires(a, x, y) || (!!b && fires(b, x, y))
}
export function sortedCount(pts: Pt[], a: Unit, b?: Unit): number {
  return pts.filter((p) => output(a, p.x, p.y, b) === p.gold).length
}
export function allSorted(pts: Pt[], a: Unit, b?: Unit): boolean {
  return sortedCount(pts, a, b) === pts.length
}
export function turn(a: Unit, dial: keyof Unit, by: number): Unit {
  return { ...a, [dial]: Math.max(DIAL_MIN, Math.min(DIAL_MAX, a[dial] + by)) }
}

/** The best any single line (any dial settings) can do on these points. */
export function bestOneLine(pts: Pt[]): number {
  let best = 0
  for (let w1 = DIAL_MIN; w1 <= DIAL_MAX; w1++) {
    for (let w2 = DIAL_MIN; w2 <= DIAL_MAX; w2++) {
      for (let b = DIAL_MIN; b <= DIAL_MAX; b++) best = Math.max(best, sortedCount(pts, { w1, w2, b }))
    }
  }
  return best
}

/**
 * One step of the perceptron rule on point `p`: if the unit answers wrong, add the point (a gold point) or subtract it (a
 * blue one) from the dials, and move the bias the same way. Returns the new dials and whether they moved.
 */
export function learnStep(a: Unit, p: Pt): { unit: Unit; moved: boolean } {
  if (fires(a, p.x, p.y) === p.gold) return { unit: a, moved: false }
  const s = p.gold ? 1 : -1
  let n = turn(a, 'w1', s * p.x)
  n = turn(n, 'w2', s * p.y)
  n = turn(n, 'b', s)
  return { unit: n, moved: true }
}

/** Passes of the rule over every point, in order, until a pass changes nothing (or `max` passes). */
export function learn(a: Unit, pts: Pt[], max = 12): { unit: Unit; passes: number; settled: boolean; trace: Unit[] } {
  let cur = a
  const trace: Unit[] = [a]
  for (let pass = 1; pass <= max; pass++) {
    let moved = false
    for (const p of pts) {
      const r = learnStep(cur, p)
      if (r.moved) {
        moved = true
        cur = r.unit
        trace.push(cur)
      }
    }
    if (!moved) return { unit: cur, passes: pass, settled: true, trace }
  }
  return { unit: cur, passes: max, settled: false, trace }
}

/**
 * Where a unit's line crosses the board's frame (the square from -2.5 to 2.5): the two end points, or null when the line
 * misses the board (or the dials are all zero: no line at all).
 */
export function lineEnds(a: Unit, half = 2.5): [[number, number], [number, number]] | null {
  const pts: [number, number][] = []
  const add = (x: number, y: number) => {
    if (x < -half - 1e-9 || x > half + 1e-9 || y < -half - 1e-9 || y > half + 1e-9) return
    if (!pts.some(([px, py]) => Math.abs(px - x) < 1e-6 && Math.abs(py - y) < 1e-6)) pts.push([x, y])
  }
  if (a.w2 !== 0) for (const x of [-half, half]) add(x, -(a.w1 * x + a.b) / a.w2)
  if (a.w1 !== 0) for (const y of [-half, half]) add(-(a.w2 * y + a.b) / a.w1, y)
  return pts.length >= 2 ? [pts[0], pts[1]] : null
}
