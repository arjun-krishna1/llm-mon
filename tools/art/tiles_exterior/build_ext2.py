#!/usr/bin/env python3
"""Build the SECOND exterior tileset, exterior2 (ART-S3).

    python3 tools/art/tiles_exterior/build_ext2.py [--no-preview]

The first exterior tileset image (exterior.png) is 3696px tall, near the 4096px
texture limit on some GPUs, and must not grow (docs/BUILD_PLAN.md). New outdoor
stamps from stage 3 on go here, in their own image, Tiled tileset and catalog:

    public/assets/game/tilesets/exterior2.{png,tsj,catalog.json}
    docs/ART_CATALOG_EXTERIOR2.md
    tools/art/tiles_exterior/preview/exterior2_*.png

Maps embed it next to the first one: MapDef(..., tilesets=['exterior', 'exterior2'])
then m.stamp('freighter_open', x, y, tileset='exterior2') (names are unique across
both catalogs, so tileset= is optional). Ids and names here are APPEND-ONLY, like
the first sheet: add new art at the end of build().

Generated sources: tools/art/gen/raw/ext2_*.png (prompts in gen_sources_ext2.py;
this script never calls the generator). Everything else is drawn in code.
Also writes the cutscene sprites fx/freighter_closed.png, fx/freighter_open.png and
fx/gull.png (perched, fly A, fly B; 16x16 frames) for spawnProp / moveProp.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import lib  # noqa: E402
import palette as P  # noqa: E402
import genart  # noqa: E402
from lib import Canvas, T  # noqa: E402
from sheet import Sheet, write_json, COLS  # noqa: E402
from build_stage3 import add_layout_stamp, place, gen_building, building_layout, native  # noqa: E402,F401

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
FX = os.path.join(ROOT, 'public', 'assets', 'game', 'sprites', 'fx')
DOC = os.path.join(ROOT, 'docs', 'ART_CATALOG_EXTERIOR2.md')
PREV = os.path.join(HERE, 'preview')

SOLID = {'solid': True}
O = P.OUTLINE
W = P.WATER
S = P.SKY
SL = P.ROOF_SLATE


def raw_exists(name):
    return os.path.exists(os.path.join(genart.RAW, name + '.png'))


# ------------------------------------------------------------------ gull
GULL_L = {'o': O, 'w': P.WHITE[3], 'g': P.WHITE[1], 'm': P.METAL[2], 'd': P.METAL[1],
          'k': P.CLOTH_DARK[1], 'y': P.CLOTH_YELLOW[2], 'b': P.CLOTH_YELLOW[1], 'e': O,
          'f': P.CLOTH_ORANGE[1]}

GULL_PERCH = [          # facing left, standing; feet on row 15
    '................',
    '................',
    '................',
    '................',
    '................',
    '.....ooo........',
    '....owwwo.......',
    '...ybwewo.......',
    '....owwwwoooo...',
    '.....owwmmmmdo..',
    '.....owwwmmmdko.',
    '......owwwgmkko.',
    '.......ooooooo..',
    '.........f.f....',
    '.........f.f....',
    '........ff.ff...',
]
GULL_FLY = [
    [   # wings up
        '................',
        '................',
        '................',
        '..ok.......ko...',
        '..omo.....omo...',
        '...omo...omo....',
        '....omoooomo....',
        '...ybwwwwwwwoo..',
        '....owwewwwgo...',
        '.....oooooooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
    ],
    [   # wings down
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '.......ooo......',
        '...ybwwwwwwoo...',
        '....owwewwwgo...',
        '....ommoooommo..',
        '...omo.....omo..',
        '..ok........ko..',
        '................',
        '................',
        '................',
        '................',
    ],
]


def gull(rows):
    c = Canvas(T, T)
    c.pmap(0, 0, rows, GULL_L)
    return c


# ------------------------------------------------------------------ skyline
def skyline(width_tiles=4):
    """Distant city across the bay in morning haze: 2 tiles tall, tiles seamlessly with
    itself and with horizon_hills_* / horizon_flat (rows 9..15 of the lower tile follow
    the hills tile: building base on row 10, shore row 11, water rows 12-15; profile at
    x=0 and the right edge is the hills' join height, row 9)."""
    w, h = width_tiles * T, 2 * T
    c = Canvas(w, h)
    # sky: upper tile exactly like horizon_sky (S1 above row 8, S2 below); lower tile S2
    for y in range(h):
        for x in range(w):
            c.px[y][x] = S[1] if y < 8 else S[2]
    # buildings: (x0, width, top_y, kind) in strip coordinates, back row first
    far = [(3, 5, 22, 'flat'), (9, 4, 19, 'flat'), (15, 6, 21, 'flat'), (24, 5, 17, 'flat'),
           (33, 4, 20, 'flat'), (40, 7, 18, 'flat'), (50, 5, 21, 'flat'), (57, 4, 23, 'flat')]
    near = [(6, 4, 14, 'step'), (12, 3, 9, 'spire'), (19, 5, 12, 'flat'), (27, 4, 6, 'pyramid'),
            (35, 6, 11, 'step'), (44, 3, 13, 'flat'), (48, 4, 8, 'step'), (55, 3, 16, 'flat')]
    base = 26        # last building row (row 10 of the lower tile)

    def tower(x0, bw, top, kind, body, lit, edge):
        for x in range(x0, x0 + bw):
            for y in range(top, base + 1):
                if 0 <= x < w:
                    c.px[y][x] = body
        if kind == 'step':                       # setback crown
            for y in range(top - 3, top):
                for x in range(x0 + 1, x0 + bw - 1):
                    c.px[y][x] = body
        if kind == 'spire':
            for y in range(top - 6, top):
                c.px[y][x0 + bw // 2] = body
            c.px[top - 7][x0 + bw // 2] = P.HP_RED[1]       # aircraft warning light
        if kind == 'pyramid':
            for k in range(1, 10):
                xa, xb = x0 + k // 3, x0 + bw - 1 - k // 3
                if xa > xb:
                    c.px[top - k][xa] = body
                    break
                for x in range(xa, xb + 1):
                    c.px[top - k][x] = body
        # lit side: 1px edge on the left, a column of window dots
        for y in range(top, base + 1):
            if 0 <= x0 < w:
                c.px[y][x0] = edge
        for y in range(top + 2, base - 1, 2):
            for x in range(x0 + 1, x0 + bw - 1, 2):
                if (x * 7 + y * 3) % 5 and 0 <= x < w:
                    c.px[y][x] = lit

    for x0, bw, top, kind in far:
        tower(x0, bw, top, kind, SL[3], P.WHITE[2], P.WHITE[1])
    for x0, bw, top, kind in near:
        tower(x0, bw, top, kind, SL[2], SL[3], SL[3])
    # low waterfront roofs along the base so the strip reads as a city shore
    for x in range(w):
        y0 = base - (1 if (x // 3) % 2 else 2)
        if x < 2 or x > w - 3:
            y0 = 25      # join height for the hills / flat tiles (row 9 of the lower tile)
        for y in range(y0, base + 1):
            if c.px[y][x] in (S[1], S[2]):
                c.px[y][x] = SL[2]
    # shore + water rows: exactly the hills tile's rows 11..15
    for x in range(w):
        c.px[27][x] = SL[1]
        c.px[28][x] = W[2] if x % 5 else W[3]
        for y in range(29, 32):
            c.px[y][x] = W[1] if (x + y) % 7 else W[2]
    # fog bank drifting across the lower towers (dithered band) - the bay's morning fog
    for x in range(w):
        for y in (23, 24):
            if (x + y) % 2 == 0 and c.px[y][x] not in (S[1], S[2]):
                c.px[y][x] = S[2]
    return c


# ------------------------------------------------------------------ scoreboard
def scoreboard_blank(frame):
    """Outdoor score board on two steel legs, 4x3 tiles, panel left BLANK (a dark LED
    matrix) so scripts draw any number on it; the two marker lamps blink (frame 1)."""
    c = Canvas(4 * T, 3 * T)
    M, D, G = P.METAL, P.CLOTH_DARK, P.CLOTH_YELLOW
    # legs
    for x in (12, 13, 50, 51):
        for y in (30, 47):
            pass
    for lx in (11, 49):
        c.rect(lx, 30, 4, 17, M[1])
        c.vline(lx, 30, 46, M[2])
        c.vline(lx + 3, 30, 46, M[0])
        c.rect(lx - 1, 45, 6, 2, M[0])
    # frame + header
    c.rect(1, 2, 62, 30, O)
    c.rect(2, 3, 60, 28, M[2])
    c.hline(2, 61, 3, M[3])
    c.vline(2, 3, 30, M[3])
    c.rect(4, 5, 56, 5, G[1])                       # gold header strip (Scorewell)
    c.hline(4, 59, 5, G[2])
    c.hline(4, 59, 9, G[0])
    for x in range(8, 56, 8):                        # rivets on the header
        c.set(x, 7, G[0])
    # the blank panel: dark LED matrix
    c.rect(4, 11, 56, 18, D[0])
    for y in range(12, 28, 2):
        for x in range(5, 59, 2):
            c.set(x, y, D[1])
    c.hline(4, 59, 29, M[1])
    # marker lamps on the top corners
    on = P.HP_RED[1] if frame == 0 else P.CLOTH_RED[0]
    for lx in (6, 55):
        c.rect(lx, 0, 3, 2, on)
        c.set(lx, 0, P.CLOTH_RED[2] if frame == 0 else P.CLOTH_RED[1])
    # ground shadow
    for x in range(10, 56):
        c.put(x, 47, P.SHADOW)
    return c


# ------------------------------------------------------------------ EVAL lamp
TINY = {'E': ['###', '#..', '##.', '#..', '###'], 'V': ['#.#', '#.#', '#.#', '#.#', '.#.'],
        'A': ['.#.', '#.#', '###', '#.#', '#.#'], 'L': ['#.', '#.', '#.', '#.', '##']}


def eval_lamp(lit, glow=0):
    """1x2: a small red lamp dome on a grey stand with an EVAL plate; lit = red with a
    halo (glow 0/1 pulses the halo), unlit = dark maroon glass."""
    c = Canvas(T, 2 * T)
    M = P.METAL
    # stand: base plate, pole
    c.rect(4, 29, 8, 2, M[0]); c.hline(5, 10, 29, M[1])
    c.rect(7, 12, 2, 17, M[1]); c.vline(7, 12, 28, M[2])
    # plate with EVAL (tiny 3x5 caps, 1px apart: 14px across)
    c.rect(0, 18, 16, 9, O)
    c.rect(1, 19, 14, 7, P.UI_PAPER[2] if lit else P.UI_PAPER[0])
    x = 1
    for ch in 'EVAL':
        g = TINY[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == '#':
                    c.set(x + i, 20 + j, P.CLOTH_RED[0] if lit else P.CLOTH_DARK[2])
        x += len(g[0]) + 1
    # dome lamp
    red = [P.CLOTH_RED[0], P.HP_RED[1], P.CLOTH_RED[2], P.WHITE[3]] if lit else \
          [P.CLOTH_DARK[0], P.CLOTH_RED[0], P.CLOTH_DARK[2], P.CLOTH_DARK[2]]
    c.rect(4, 11, 8, 2, M[0]); c.hline(4, 11, 11, M[1])            # cap ring
    c.pmap(4, 4, ['..oooo..',
                  '.o3221o.',
                  'o322211o',
                  'o222111o',
                  'o221110o',
                  'o211100o',
                  '.oooooo.'], {'o': O, '0': red[0], '1': red[1], '2': red[2], '3': red[3]})
    if lit:      # halo: a ring of light pixels, wider on the glow frame
        halo = P.CLOTH_RED[2]
        pts = [(2, 7), (13, 7), (7, 2), (8, 2)]
        if glow:
            pts += [(1, 7), (14, 7), (3, 4), (12, 4), (2, 9), (13, 9), (7, 1), (8, 1)]
        for x, y in pts:
            c.set(x, y, halo)
    for x in range(4, 13):
        c.put(x, 31, P.SHADOW)
    return c


# ------------------------------------------------------------------ robotaxi
def robotaxi_ns():
    """Front-facing (north-south) robotaxi, 2x2, 2 frames (sensor dome turns)."""
    s = genart.sprite('ext2_robotaxi_front', width=2 * T - 4, colors=32, sat=1.2)
    f0 = place(s, 2, 2)
    f1 = f0.copy()
    # the dome's camera pixels: swap the darkest teal/dark pixels in the top rows with
    # their lighter neighbours so the lidar reads as spinning
    top = min(y for y in range(f0.h) for x in range(f0.w) if f0.px[y][x][3])
    for y in range(top, top + 6):
        row = f0.px[y]
        for x in range(1, f0.w - 1):
            a, b = row[x], row[x + 1]
            if a[3] and b[3] and a != b and a != O and b != O and (x + y) % 2 == 0:
                f1.px[y][x], f1.px[y][x + 1] = b, a
    return [f0, f1]


def build():
    sh = Sheet()
    # ---- small code-drawn pieces
    sh.add(gull(GULL_PERCH), name='gull_perched')
    a = sh.add(gull(GULL_FLY[0]), name='gull_fly')
    b = sh.add(gull(GULL_FLY[1]))
    sh.animate(a, [a, b], [220, 220])
    add_layout_stamp(sh, 'eval_lamp_lit', [eval_lamp(True, 0), eval_lamp(True, 1)], ['O', 'B'],
                     ms=[600, 600], note='Exterior EVAL lamp on its stand, lit (halo pulses).')
    add_layout_stamp(sh, 'eval_lamp_off', eval_lamp(False), ['O', 'B'],
                     note='The same lamp, switched off.')
    sh.newline()
    sl = skyline(4)
    add_layout_stamp(sh, 'skyline', sl, ['OOOO'.replace('O', 'b')] * 2,
                     note='Distant city across the bay, 4x2, tiles with itself and the horizon_* tiles '
                          '(rows 9-15 of the lower tile match horizon_hills_*). Ground layer, not solid by '
                          'itself: put it behind water or a solid edge.')
    sh.stamps['skyline']['base_layer'] = 'ground'
    add_layout_stamp(sh, 'scoreboard_blank', [scoreboard_blank(0), scoreboard_blank(1)],
                     ['OOOO', 'OOOO', 'bBBb'], ms=[700, 500],
                     note='Outdoor score board, blank LED panel (no digits baked in): draw the score '
                          'with PxText over the panel (panel = px 4..59 x 11..28 of the stamp). Marker '
                          'lamps blink.')
    sh.newline()
    if raw_exists('ext2_robotaxi_front'):
        add_layout_stamp(sh, 'robotaxi_ns', robotaxi_ns(), ['OO', 'BB'], ms=[300, 300],
                         note='Robotaxi facing down the screen (north-south road), sensor dome spins.')
    if raw_exists('ext2_museum'):
        mu = gen_building('ext2_museum', 6)
        th = mu.h // T
        add_layout_stamp(sh, 'museum', mu, building_layout(6, th, 3, doors=(2, 3)),
                         note='City history museum facade, double door at the bottom centre.')
    sh.newline()
    for nm in ('freighter_closed', 'freighter_open'):
        if raw_exists('ext2_' + nm):
            fr = freighter(nm)
            th = fr.h // T
            add_layout_stamp(sh, nm, fr, ['O' * FREIGHTER_FT] * (th - 2) + ['B' * FREIGHTER_FT] * 2,
                             note='Wide-body cargo freighter (Scorewell gold tail), facing left; '
                                  + ('nose visor closed.' if nm.endswith('closed') else
                                     'nose visor raised, ramp down at the front left.'))
            sh.newline()
    return sh


FREIGHTER_FT = 11            # wider than the 10-tile airliner stamp (critique A-6)
FREIGHTER_W = FREIGHTER_FT * T - 2


def freighter(nm):
    s = genart.sprite('ext2_' + nm, width=FREIGHTER_W, colors=48)
    return place(s, FREIGHTER_FT, (s.h + 1 + T - 1) // T)


def write_doc(sh):
    lines = ['# Exterior 2 tile catalog (generated by tools/art/tiles_exterior/build_ext2.py)', '',
             'The second exterior tileset (`exterior2`), for stage 3 on; the first sheet must not grow '
             '(BUILD_PLAN). Image `public/assets/game/tilesets/exterior2.png` (16 columns), Tiled tileset '
             '`exterior2.tsj`, catalog `exterior2.catalog.json`. Ids and names are append-only.', '',
             '**Use in a map** (tools/maps): `MapDef(id, w, h, tilesets=[\'exterior\', \'exterior2\'])`, then '
             '`m.stamp(\'freighter_open\', x, y)` / `m.tile(\'detail\', x, y, \'gull_perched\')` (add '
             '`tileset=\'exterior2\'` to be explicit). At runtime: `s.swapStamp(\'freighter_closed\', x, y, '
             '{ tileset: \'exterior2\' })`, `s.setTile(\'detail\', x, y, \'exterior2:gull_perched\')`. The map must '
             'embed exterior2 for either to resolve.', '',
             'Stamp layouts: `O` = over layer (walk behind), `B` = solid base, `b` = walkable base.', '',
             '| name | kind | size (tiles) | notes |', '| --- | --- | --- | --- |']
    for n, i in sh.tiles.items():
        an = ' (animated)' if i in sh.anims else ''
        lines.append('| `%s` | tile %d%s | 1x1 | %s |' % (n, i, an, sh.notes.get(n, '')))
    for n, st in sh.stamps.items():
        lines.append('| `%s` | stamp | %dx%d | %s |' % (n, st['w'], st['h'], sh.notes.get(n, '')))
    lines += ['', 'Cutscene sprites (texture keys, registered in src/game/assets.ts): `fx/freighter_closed`, '
              '`fx/freighter_open` (the stamps\' art as one image, for `spawnProp` + `moveProp` taxi-out), '
              '`fx/gull` (48x16: frame 0 perched, 1-2 flying).', '',
              'Generation prompts: `tools/art/tiles_exterior/gen_sources_ext2.py` (recorded in full in '
              '`docs/ART_CATALOG_SPRITES.md`, "ART-S3").', '']
    with open(DOC, 'w') as f:
        f.write('\n'.join(lines))


def preview(sh, img):
    os.makedirs(PREV, exist_ok=True)
    im = img.to_image()
    bg = lib.Canvas(im.width, im.height, (120, 170, 110, 255)).to_image()
    bg.alpha_composite(im)
    bg.resize((im.width * 3, im.height * 3), 0).save(os.path.join(PREV, 'exterior2_sheet_3x.png'))


def main():
    sh = build()
    img = sh.image()
    bad = set(c for r in img.px for c in r) - lib.palette_set()
    if bad:
        print('WARNING: %d off-palette colours, e.g. %s' % (len(bad), sorted(bad)[:5]))
    os.makedirs(OUT, exist_ok=True)
    img.to_image().save(os.path.join(OUT, 'exterior2.png'))
    write_json(os.path.join(OUT, 'exterior2.tsj'), sh.tsj('exterior2', 'exterior2.png'))
    write_json(os.path.join(OUT, 'exterior2.catalog.json'), sh.catalog())
    write_doc(sh)
    os.makedirs(FX, exist_ok=True)
    for nm in ('freighter_closed', 'freighter_open'):
        if raw_exists('ext2_' + nm):
            s = genart.sprite('ext2_' + nm, width=FREIGHTER_W, colors=48).to_image()
            s.crop(s.getbbox()).save(os.path.join(FX, nm + '.png'))
    g = Canvas(3 * T, T)
    for i, rows in enumerate([GULL_PERCH] + GULL_FLY):
        g.blit(gull(rows), i * T, 0)
    g.to_image().save(os.path.join(FX, 'gull.png'))
    print('exterior2: %d tiles used, %d rows (%dpx tall)' % (len(sh.slots), sh.rows, sh.rows * T))
    if '--no-preview' not in sys.argv:
        preview(sh, img)


if __name__ == '__main__':
    main()
