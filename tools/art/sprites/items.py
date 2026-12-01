"""Item icons with their own shapes (sprite overhaul 2, SPR-C2 round 3).

    python3 tools/art/sprites/items.py      -> public/assets/game/ui/item_<id>.png (16x16)

src/game/ui/itemIcons.ts loads any ui/item_<id>.png it finds (ITEM_ICON_IDS) and only falls
back to its tinted category templates for items without one. Every icon here is drawn at
16x16 from simple shapes: flat 3-tone fills lit from the top-left, then a 1-px COLOURED
outline outside the shape (a dark, cooler tone of the colour it borders).

The orbs use the game's own orb: a glowing crystal sphere inside a tilted gold orbit ring
with a spark, the same design as the battle throw / ground item (fx.py orb_*). No two-colour
halves, no band, no centre button.
"""
import math
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import clean2 as C  # noqa: E402
from common import UI, save  # noqa: E402

N = 16


def blank():
    return Image.new('RGBA', (N, N), (0, 0, 0, 0))


def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((int(x), int(y)), tuple(c) + (255,) if len(c) == 3 else tuple(c))


def disc(im, cx, cy, r, ramp, light=(-0.5, -0.6)):
    """Filled disc shaded with a 3-tone ramp (shadow, base, light), lit from the top-left."""
    for y in range(im.height):
        for x in range(im.width):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if dx * dx + dy * dy <= r * r:
                t = (dx * light[0] + dy * light[1]) / r
                c = ramp[2] if t > 0.45 else (ramp[1] if t > -0.35 else ramp[0])
                px(im, x, y, c)


def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(im, x, y, c)


def rows(im, x0, y0, art, cmap):
    for j, r in enumerate(art):
        for i, ch in enumerate(r):
            if ch in cmap:
                px(im, x0 + i, y0 + j, cmap[ch])


def outline(im, dl=-0.36):
    a = im.load()
    out = im.copy()
    o = out.load()
    for y in range(N):
        for x in range(N):
            if a[x, y][3]:
                continue
            nb = [a[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                  if 0 <= x + dx < N and 0 <= y + dy < N and a[x + dx, y + dy][3]]
            if nb:
                mat = max(nb, key=lambda c: C.lum(c[:3]))[:3]
                below = y > 0 and a[x, y - 1][3]
                o[x, y] = tuple(C.shade(mat, dl=dl - (0.08 if below else 0), hue=0.5, chroma=0.9)) + (255,)
    return out


# ------------------------------------------------------------------ orbs ----
TEAL = [(28, 120, 128), (52, 182, 176), (156, 236, 220)]
ROYAL = [(46, 66, 150), (84, 116, 214), (170, 196, 250)]
GOLD = [(176, 112, 24), (236, 180, 48), (255, 236, 140)]


def orb(sphere, ring=GOLD, star=True, size=N, r=None, tilt=-0.5, ring_open=0.0):
    """The game's orb: crystal sphere + tilted gold orbit ring + glint (+ spark)."""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c = size / 2
    r = r or size * 0.36
    disc(im, c, c, r, sphere)
    # inner glow core
    disc(im, c + r * 0.12, c + r * 0.1, r * 0.34, [sphere[1], sphere[2], (250, 255, 250)])
    # orbit ring: an ellipse, tilted, drawn over the sphere on the front half only
    a, b = r * 1.28, r * 0.42
    ca, sa = math.cos(tilt), math.sin(tilt)
    pts = []
    for k in range(720):
        t = 2 * math.pi * k / 720
        x, y = a * math.cos(t), b * math.sin(t)
        X, Y = c + x * ca - y * sa, c + x * sa + y * ca
        front = math.sin(t) > -0.15
        if ring_open and abs(math.cos(t)) < ring_open:
            continue
        pts.append((X, Y, front, math.cos(t)))
    for X, Y, front, cs in pts:
        xi, yi = int(X), int(Y)
        inside = (xi + 0.5 - c) ** 2 + (yi + 0.5 - c) ** 2 <= r * r
        if inside and not front:
            continue
        col = ring[2] if cs < -0.4 else (ring[1] if cs < 0.5 else ring[0])
        px(im, xi, yi, col)
        if size > 16:   # thicker ring on the big catch orb
            px(im, xi, yi + 1, ring[1] if col == ring[2] else ring[0])
    # glint
    gx, gy = int(c - r * 0.45), int(c - r * 0.5)
    px(im, gx, gy, (255, 255, 255))
    px(im, gx + 1, gy, (255, 255, 255))
    px(im, gx, gy + 1, (255, 255, 255))
    if star:
        sx, sy = int(c + r * 0.95), int(c - r * 1.0)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            px(im, sx + dx, sy + dy, ring[2] if (dx or dy) else (255, 255, 255))
    return im


# ------------------------------------------------------------- the icons ----
def patch():           # a square plaster with a stitched heart (no cross emblem)
    im = blank()
    rows(im, 2, 3, [
        "..mmmmmmmm..",
        ".mlllllllllm",
        "mllllllllllm",
        "mllhhllhhllm",
        "mlhhhhhhhhlm",
        "mlhhhhhhhhlm",
        "mllhhhhhhllm",
        "mlllhhhhlllm",
        "mllllhhllllm",
        "mllllllllldm",
        ".mdddddddddm",
        "..mmmmmmmm..",
    ], {'m': (232, 170, 110), 'l': (250, 214, 160), 'd': (206, 140, 86), 'h': (236, 112, 120)})
    for x, y in ((6, 7), (8, 7), (7, 9)):   # stitch marks
        px(im, x, y, (255, 236, 236))
    return outline(im)


def big_patch():       # a bandage roll
    im = blank()
    disc(im, 6.5, 8, 5.2, [(206, 140, 86), (244, 190, 120), (255, 232, 190)])
    disc(im, 6.5, 8, 2.0, [(170, 104, 60), (190, 120, 70), (210, 140, 90)])
    rect(im, 8, 9, 14, 12, (244, 190, 120))
    rect(im, 8, 9, 14, 9, (255, 232, 190))
    rect(im, 8, 12, 14, 12, (206, 140, 86))
    for x in (9, 11, 13):   # teal stitch dashes along the unrolled strip
        px(im, x, 10, (52, 170, 160))
    return outline(im)


def max_patch():       # a gold first-aid case
    im = blank()
    rect(im, 5, 2, 10, 3, (176, 112, 24))
    rect(im, 6, 3, 9, 3, (0, 0, 0, 0))
    rect(im, 2, 4, 13, 13, GOLD[1])
    rect(im, 2, 4, 13, 5, GOLD[2])
    rect(im, 2, 12, 13, 13, GOLD[0])
    # a green leaf sprout on the lid (no cross emblem)
    rows(im, 4, 6, [
        "....gg..",
        "...gGg..",
        ".gg.Gg..",
        "gGGgG...",
        ".ggGG...",
        "...s....",
    ], {'g': (120, 200, 90), 'G': (60, 140, 60), 's': (120, 80, 40)})
    return outline(im)


def rate_reset():      # an hourglass
    im = blank()
    rect(im, 3, 1, 12, 2, (150, 96, 56)); rect(im, 3, 13, 12, 14, (150, 96, 56))
    rows(im, 4, 3, [
        "gggggggg",
        ".gsssssg",
        "..gsssg.",
        "...gsg..",
        "...gsg..",
        "..g.s.g.",
        ".g..s..g",
        "gssssssg",
        "gssssssg",
        "gggggggg",
    ], {'g': (176, 220, 240), 's': (240, 200, 90)})
    return outline(im)


def debugger():        # a magnifying glass over a tiny bug
    im = blank()
    disc(im, 6.5, 6.5, 4.6, [(120, 190, 220), (170, 220, 240), (230, 248, 255)])
    rows(im, 4, 5, [".bb.", "bbbb", ".bb."], {'b': (60, 150, 70)})
    px(im, 3, 4, (60, 150, 70)); px(im, 8, 4, (60, 150, 70))
    for k in range(4):
        px(im, 10 + k, 10 + k, (120, 80, 40)); px(im, 11 + k, 10 + k, (160, 110, 60))
    ring = []
    for t in range(360):
        x, y = 6.5 + 5.2 * math.cos(math.radians(t)), 6.5 + 5.2 * math.sin(math.radians(t))
        ring.append((int(x), int(y)))
    for x, y in ring:
        px(im, x, y, (150, 156, 170))
    return outline(im)


def firewall():        # a brick wall with a flame on top
    im = blank()
    rows(im, 1, 8, [
        "bbbbbbbbbbbbbb",
        "bmmmlmmmmlmmmb",
        "bbbbbbbbbbbbbb",
        "bmlmmmmlmmmmlb",
        "bbbbbbbbbbbbbb",
        "bmmmlmmmmlmmmb",
        "bbbbbbbbbbbbbb",
    ], {'b': (150, 60, 44), 'm': (214, 96, 64), 'l': (240, 150, 110)})
    rows(im, 4, 1, [
        "...y....",
        "..yy..y.",
        ".yoyy.yy",
        ".yooyyoy",
        "yoorroyy",
        "yorrrroy",
        ".yrrrry.",
    ], {'y': (255, 214, 80), 'o': (250, 150, 40), 'r': (230, 70, 40)})
    return outline(im)


def berry(body, leaf=((60, 150, 70), (100, 190, 90)), shape='round'):
    im = blank()
    if shape == 'round':
        disc(im, 8, 9.5, 5.2, body)
    elif shape == 'cluster':     # three small berries
        disc(im, 5.5, 10.5, 3.2, body)
        disc(im, 10.5, 10.5, 3.2, body)
        disc(im, 8, 6.8, 3.2, body)
    elif shape == 'drop':        # a clear droplet berry
        disc(im, 8, 10.5, 4.6, body)
        for y in range(3, 8):
            w = (y - 2) * 0.8
            for x in range(int(8 - w), int(8 + w) + 1):
                px(im, x, y, body[1] if x > 7 else body[2])
    elif shape == 'square':      # a blocky berry (debug)
        rect(im, 3, 5, 12, 14, body[1]); rect(im, 3, 5, 12, 6, body[2]); rect(im, 3, 13, 12, 14, body[0])
        rect(im, 6, 8, 9, 11, body[0]); rect(im, 7, 9, 8, 10, (255, 255, 255))
    elif shape == 'swirl':       # retry: a berry with a curled arrow
        disc(im, 8, 9.5, 5.2, body)
        for t in range(40, 330, 8):
            x, y = 8 + 2.6 * math.cos(math.radians(t)), 9.5 + 2.6 * math.sin(math.radians(t))
            px(im, int(x), int(y), (255, 250, 230))
        px(im, 10, 6, (255, 250, 230)); px(im, 11, 7, (255, 250, 230))
    if shape not in ('drop',):
        rows(im, 7, 1, ["..l", ".ll", "ss."], {'l': leaf[1], 's': (120, 80, 40)})
        px(im, 8, 4, (120, 80, 40))
    gx, gy = (5, 7) if shape != 'cluster' else (4, 9)
    px(im, gx, gy, (255, 255, 255))
    return outline(im)


def checkpoint():      # a flag on a pole
    im = blank()
    rect(im, 3, 1, 4, 14, (150, 156, 170)); rect(im, 3, 1, 3, 14, (200, 206, 220))
    rows(im, 5, 2, [
        "mmmmmmmm",
        "mlwmmmmm",
        "mwlmmmmd",
        "mmmmmmdd",
        "mmmmmddd",
        "dddddd..",
    ], {'m': (90, 140, 230), 'l': (150, 190, 250), 'w': (255, 255, 255), 'd': (60, 100, 190)})
    rect(im, 2, 14, 6, 14, (110, 116, 130))
    return outline(im)


ICONS = {
    'prompt_orb': lambda: outline(orb(TEAL)),
    'great_orb': lambda: outline(orb(ROYAL, star=True, tilt=0.45)),
    'patch': patch,
    'big_patch': big_patch,
    'max_patch': max_patch,
    'rate_reset': rate_reset,
    'debugger': debugger,
    'firewall': firewall,
    'context_berry': lambda: berry([(196, 96, 30), (246, 150, 60), (255, 206, 130)]),
    'cache_berry': lambda: berry([(60, 120, 196), (110, 180, 240), (190, 226, 255)], shape='cluster'),
    'debug_berry': lambda: berry([(70, 150, 60), (130, 210, 90), (200, 240, 160)], shape='square'),
    'clarity_berry': lambda: berry([(150, 120, 210), (200, 176, 248), (240, 230, 255)], shape='drop'),
    'retry_berry': lambda: berry([(200, 150, 30), (246, 206, 70), (255, 240, 160)], shape='swirl'),
    'checkpoint': checkpoint,
}


def build():
    out = {}
    for k, fn in ICONS.items():
        im = fn()
        save(im, UI, 'item_%s.png' % k)
        out[k] = im
    return out


if __name__ == '__main__':
    print(len(build()), 'item icons')
