// LeNet's sorting-room puzzle, as pure data and maths (lenet.ts draws and drives it; tested in
// content/__tests__/lenetMath.test.ts). An envelope is 6 x 8 cells ('#' stroke ink, '*' a smudge,
// '.' paper). A stamp (filter) is three cells in a line; it "fires" at a centre cell when all three
// of its cells are on ink (any ink: smudges count, they just never line up in threes). Centres run
// over the interior (x 1..4, y 1..6), so the feature map is 4 x 6; pooling takes each 2 x 2 block's
// max, giving 2 x 3. Each digit's three pooled maps are its card over the pigeonholes.

export type FilterId = 'V' | 'H' | 'D'
export const FILTERS: FilterId[] = ['V', 'H', 'D']
/** Cell offsets from the centre: UPRIGHT (down), FLAT (across), SLANT (up-right). */
export const FILTER_CELLS: Record<FilterId, Array<[number, number]>> = {
  V: [[0, -1], [0, 0], [0, 1]],
  H: [[-1, 0], [0, 0], [1, 0]],
  D: [[1, -1], [0, 0], [-1, 1]],
}

/** Clean digits 0..9, the "training letters" the chart was learned from. */
export const DIGITS: string[][] = [
  ['......', '.####.', '.#..#.', '.#..#.', '.#..#.', '.#..#.', '.####.', '......'],
  ['......', '...#..', '..##..', '...#..', '...#..', '...#..', '...#..', '......'],
  ['......', '.####.', '....#.', '...#..', '..#...', '.#....', '.####.', '......'],
  ['......', '.####.', '....#.', '..###.', '....#.', '....#.', '.####.', '......'],
  ['......', '.#..#.', '.#..#.', '.#..#.', '.####.', '....#.', '....#.', '......'],
  ['......', '.####.', '.#....', '.###..', '....#.', '....#.', '.###..', '......'],
  ['......', '..##..', '.#....', '.###..', '.#..#.', '.#..#.', '..##..', '......'],
  ['......', '.####.', '....#.', '...#..', '..#...', '..#...', '..#...', '......'],
  ['......', '.####.', '.#..#.', '.####.', '.#..#.', '.#..#.', '.####.', '......'],
  ['......', '.####.', '.#..#.', '.####.', '....#.', '...#..', '..#...', '......'],
]

/**
 * The three dead letters, in the order they are read: the digit and its smudged envelope. Smudges were
 * placed so that no three ink cells line up anywhere that the clean digit does not (checked by test).
 * Letter 1 (read by hand) is a 4: UPRIGHT alone already tells it apart. Letter 2 is a 3 and letter 3
 * an 8: UPRIGHT matches two cards each (1 and 3; 0 and 8), and a second stamp settles it.
 */
export const LETTERS: Array<{ digit: number; rows: string[] }> = [
  { digit: 4, rows: ['*.*...', '.#*.#*', '.#.*#.', '.#..#*', '.####.', '....#*', '....#*', '.**...'] },
  { digit: 3, rows: ['*.**.*', '.####.', '....#.', '*.###.', '...*#.', '*...#*', '.####.', '.*...*'] },
  { digit: 8, rows: ['*.*..*', '.####.', '.#..#.', '.####.', '*#.*#.', '.#..#.', '.####.', '*..*.*'] },
]

const ink = (rows: string[], x: number, y: number): boolean => y >= 0 && y < rows.length && x >= 0 && x < rows[0].length && rows[y][x] !== '.'

/** Does stamp `f` fire with its centre on (cx, cy)? */
export function matchAt(rows: string[], f: FilterId, cx: number, cy: number): boolean {
  return FILTER_CELLS[f].every(([dx, dy]) => ink(rows, cx + dx, cy + dy))
}

/**
 * The 4 x 6 feature map (row-major [y][x], centres x 1..4, y 1..6). With `mask` (bit (y-1)*4+(x-1)),
 * only the centres the player actually lit count (a map walked by hand may be incomplete).
 */
export function featureMap(rows: string[], f: FilterId, mask?: number): boolean[][] {
  const out: boolean[][] = []
  for (let cy = 1; cy <= 6; cy++) {
    const r: boolean[] = []
    for (let cx = 1; cx <= 4; cx++) {
      const on = matchAt(rows, f, cx, cy)
      r.push(mask === undefined ? on : on && !!(mask & (1 << ((cy - 1) * 4 + (cx - 1)))))
    }
    out.push(r)
  }
  return out
}

/** Max-pool 2 x 2: the 4 x 6 map becomes 2 x 3 ([y][x]). */
export function pool(fm: boolean[][]): boolean[][] {
  const out: boolean[][] = []
  for (let py = 0; py < 3; py++) {
    const r: boolean[] = []
    for (let px = 0; px < 2; px++) r.push(fm[py * 2][px * 2] || fm[py * 2][px * 2 + 1] || fm[py * 2 + 1][px * 2] || fm[py * 2 + 1][px * 2 + 1])
    out.push(r)
  }
  return out
}

/** A digit's (or letter's) card: its three pooled maps, as a string key. */
export function card(rows: string[], mask?: Partial<Record<FilterId, number>>): string {
  return FILTERS.map((f) => pool(featureMap(rows, f, mask?.[f])).map((r) => r.map((b) => (b ? '1' : '0')).join('')).join('/')).join(' ')
}
