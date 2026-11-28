"""Final gym badges (ART-C3): public/assets/game/ui/badge_<id>.png (16x16, trainer card /
badge case) and badge_<id>_big.png (32x32, badge-get scene). Replaces the placeholders
from tools/ui/badges.py (same ids, same sizes, same eight silhouettes and base colours so
the badge case and the engine's fallback colours still match).

    python3 tools/art/sprites/badges_final.py

What is new: hand-placed pixel emblems at each size (no vector lines resampled), a
four-tone enamel face with a raised metal rim (light top-left, dark bottom-right), and an
emblem for each gym's idea:
  gradient    a ball rolling down a curved slope           (gradient descent)
  likelihood  a die over three probability bars             (next-token probabilities)
  embedding   a tight cluster of points and one far point   (meaning as position)
  normal      a bell curve over a level line                (normalisation)
  chain       two links joined                              (the chain rule)
  wave        a dilated tree: 4 -> 2 -> 1                   (WaveNet's stacked dilations)
  attention   an eye with beams to the edges                (attention)
  merge       two blocks fusing into one                    (byte-pair merges)
"""
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'ui'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
import palette as P  # noqa: E402
import badges as UB  # noqa: E402  (shape masks and base ramps of the placeholders)

OUT = os.path.join(ROOT, 'public', 'assets', 'game', 'ui')
INK = P.OUTLINE

# emblems: '#' = emblem colour, '+' = emblem highlight; drawn with a 1px dark drop below/right
G16 = {
    'gradient': ['#.......',
             '#.......',
             '##......',
             '.##.....',
             '..###...',
             '....##oo',
             '.....#oo',
             '........'],
    'likelihood': ['.####...',
                   '.#+.#...',
                   '.####...',
                   '........',
                   '.....#..',
                   '..#..#..',
                   '..#.##..',
                   '####.##.'],
    'embedding': ['##.##...',
                  '##.##...',
                  '..#.....',
                  '.###....',
                  '..#.....',
                  '........',
                  '.....##.',
                  '.....##.'],
    'normal': ['...##...',
               '..#..#..',
               '..#..#..',
               '.#....#.',
               '.#....#.',
               '#......#',
               '........',
               '########'],
    'chain': ['.###....',
              '#...#...',
              '#..###..',
              '#..#.##.',
              '.##+..#.',
              '...#..#.',
              '....###.',
              '........'],
    'wave': ['...##...',
             '...#....',
             '.##.##..',
             '.#...#..',
             '#.#.#.#.',
             '#.#.#.#.',
             '........',
             '........'],
    'attention': ['........',
              '..####..',
              '.#.##.#.',
              '#.#+##.#',
              '.#.##.#.',
              '..####..',
              '........',
              '........'],
    'merge': ['##......',
              '##..###.',
              '...#####',
              '##.#####',
              '##..###.',
              '........',
              '........',
              '........'],
}

G32 = {
    'gradient': ['##..............',
             '##..............',
             '###.............',
             '.###............',
             '..###...........',
             '...####.........',
             '....#####.......',
             '......#####.....',
             '........#####...',
             '..........###...',
             '.............oo.',
             '............oooo',
             '............oooo',
             '.............oo.',
             '................',
             '................'],
    'likelihood': ['..######........',
                   '..#++###........',
                   '..#+####........',
                   '..####.#........',
                   '..######........',
                   '................',
                   '..........##....',
                   '..........##....',
                   '....##....##....',
                   '....##....##....',
                   '....##....##....',
                   '....##..####....',
                   '....##..####.##.',
                   '.####...####.##.',
                   '.####...####.##.',
                   '################'],
    'embedding': ['.###..###.......',
                  '#+###.#+##......',
                  '#####.####......',
                  '.###...##.......',
                  '....###.........',
                  '...#+###........',
                  '...#####........',
                  '....###.........',
                  '................',
                  '................',
                  '................',
                  '...........###..',
                  '..........#+###.',
                  '..........#####.',
                  '...........###..',
                  '................'],
    'normal': ['......####......',
               '.....##..##.....',
               '....##....##....',
               '....#......#....',
               '...##......##...',
               '...#........#...',
               '..##........##..',
               '..#..........#..',
               '.##..........##.',
               '##............##',
               '#..............#',
               '................',
               '################',
               '################',
               '................',
               '................'],
    'chain': ['..######........',
              '.##....##.......',
              '##......##......',
              '#........#......',
              '#.....######....',
              '#....##.#..##...',
              '##..##..#...##..',
              '.##.#..##....#..',
              '..###.##.....#..',
              '....#+#......#..',
              '....##.......#..',
              '.....##.....##..',
              '......##...##...',
              '.......#####....',
              '................',
              '................'],
    'wave': ['.......##.......',
             '.......##.......',
             '.......#........',
             '....#######.....',
             '....#.....#.....',
             '...###...###....',
             '...###...###....',
             '..#..#..#..#....',
             '.##...#.#...##..',
             '.#....#.#....#..',
             '###..###..###..#',
             '###..###..###.##',
             '................',
             '................',
             '................',
             '................'],
    'attention': ['................',
              '......####......',
              '....##....##....',
              '..##..####..##..',
              '.#...##+###...#.',
              '#....#++####...#',
              '#....######....#',
              '.#...######...#.',
              '..##..####..##..',
              '....##....##....',
              '......####......',
              '................',
              '................',
              '................',
              '................',
              '................'],
    'merge': ['###.............',
              '#+#.............',
              '###......######.',
              '........#++#####',
              '###....#+#######',
              '#+#....#########',
              '###....#########',
              '........#######.',
              '.........######.',
              '................',
              '................',
              '................',
              '................',
              '................',
              '................',
              '................'],
}


def ramp4(r3):
    """Enamel ramp: darkest, dark, mid, light (from the placeholder's 3 tones)."""
    d, m, l = r3[0], r3[1], r3[2]
    dd = tuple(int(v * 0.72) for v in d[:3]) + (255,)
    return [dd, d, m, l]


def make(gid, n):
    shape, ramp, col = UB.BADGES[gid]
    r = ramp4(ramp)
    img = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    px = img.load()
    mask = [[UB.inside(shape, x, y, n) for x in range(n)] for y in range(n)]
    def m(x, y):
        return 0 <= x < n and 0 <= y < n and mask[y][x]
    rim = 1 if n == 16 else 2
    for y in range(n):
        for x in range(n):
            if not m(x, y):
                continue
            if any(not m(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = INK
                continue
            # depth inside the outline
            depth = min(k for k in range(1, rim + 2)
                        if any(not m(x + dx * k, y + dy * k) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                        or k == rim + 1)
            if depth <= rim:     # raised metal rim: lit top-left, shaded bottom-right
                lit = any(not m(x - k, y) or not m(x, y - k) for k in range(1, rim + 1))
                px[x, y] = P.WHITE[3] if lit and depth == 1 else r[3] if lit else r[0]
            else:                # enamel face, soft diagonal 3-tone
                t = (x + y) / (2 * n)
                px[x, y] = r[2] if t < 0.42 else r[1] if t < 0.66 else r[1]
    # emblem
    g = (G16 if n == 16 else G32)[gid]
    gh, gw = len(g), len(g[0])
    ox = (n - gw) // 2 + (0 if n == 16 else 0)
    oy = (n - gh) // 2 + (0 if gid != 'normal' or n == 32 else 0)
    if shape == 'shield':
        oy -= 1
    hi = tuple(min(255, v + 40) for v in col[:3]) + (255,)
    shadow = r[0]
    for j in range(gh):
        for i in range(gw):
            if g[j][i] in '#+o':
                for dx, dy in ((1, 1), (0, 1)):
                    X, Y = ox + i + dx, oy + j + dy
                    if m(X, Y) and px[X, Y] not in (INK,) and not (0 <= j + dy < gh and 0 <= i + dx < gw and g[j + dy][i + dx] in '#+o'):
                        px[X, Y] = shadow
    for j in range(gh):
        for i in range(gw):
            c = g[j][i]
            if c in '#+o' and m(ox + i, oy + j):
                px[ox + i, oy + j] = col if c == '#' else (255, 255, 255, 255) if c == '+' else P.WHITE[2]
    # a sparkle on the rim, top-left
    for y in range(n):
        for x in range(n):
            if m(x, y) and px[x, y] == P.WHITE[3] and (x + y) % 5 == 0:
                pass
    return img


def build():
    out = {}
    for gid in UB.BADGES:
        for n in (16, 32):
            im = make(gid, n)
            name = 'badge_%s%s.png' % (gid, '_big' if n == 32 else '')
            im.save(os.path.join(OUT, name))
            out[name] = im
    return out


def preview(path):
    sheet = Image.new('RGBA', (8 * 40 + 8, 60), (40, 40, 52, 255))
    for i, gid in enumerate(UB.BADGES):
        sheet.alpha_composite(make(gid, 32), (8 + i * 40, 4))
        sheet.alpha_composite(make(gid, 16), (16 + i * 40, 40))
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(path)
    return path


if __name__ == '__main__':
    build()
    os.makedirs(os.path.join(HERE, 'preview'), exist_ok=True)
    print(preview(os.path.join(HERE, 'preview', 'c3_badges_4x.png')))
