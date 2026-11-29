"""Overworld PEOPLE: chars/<id>.png (48x96 = 3 cols x 4 rows of 16x24) and
chars/player_run.png. Rows: down, up, left, right. Cols: stand, step-A, step-B.

Construction (GBA-era handheld RPG overworld figure, 3/4 top-down view):
  * figure ~20 (kids) / 21 (adults) px tall incl. outline, feet outline on y=21
  * head ~8-9px incl. outline: the top is a big shaded hair mass, the face is
    only the lower 3-4px strip with two 1x2 dark eyes set wide and low
  * body drawn in full: shoulders, separate 1px arms with hands, torso with
    clothing detail, two legs with a gap, shoes in their own colour
  * 3-tone shading, light from the upper left; 1px dark outline (automatic)
  * side views are profiles (one eye, nose pixel, near arm over the torso,
    scissoring legs); walk frames move legs and swing arms; 1px bob on steps.

Bodies are drawn procedurally (so every walk frame is exact); hair is a small
ASCII template per style; outfits add detail with small callbacks.
Symbols (cmap per character):
  H h j hair dark/mid/light   S s t skin shade/mid/light   e eye   n nose shade
  C c d top dark/mid/light    P p bottom dark/mid          K k shoes dark/mid
  A a b accessory-1           X x y accessory-2            o outline colour
"""
from PIL import Image

from common import P, OUT, new, outline, save, SPRITES

W, H = 16, 24
HAIRS = 'Hhj'


def blank():
    return [['.'] * W for _ in range(H)]


def setp(g, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        g[y][x] = c


def hline(g, x0, x1, y, c):
    for x in range(x0, x1 + 1):
        setp(g, x, y, c)


# --------------------------------------------------------------- geometry --
class Geo:
    """Vertical layout for a body type."""

    def __init__(self, adult, stoop=False):
        self.adult = adult
        self.stoop = stoop
        if adult:
            self.hy, self.hrows = 2, 7          # head interior rows y2..y8
            self.t0, self.t1 = 9, 15            # torso rows
        else:
            self.hy, self.hrows = 3, 8          # y3..y10
            self.t0, self.t1 = 11, 15
        self.hip = 16
        self.feet = 20
        if stoop:
            self.hy += 1


# ------------------------------------------------------------------- head --
def draw_head(g, geo, d, skin_only=False):
    hy, n = geo.hy, geo.hrows
    dx = -1 if (geo.stoop and d == 'left') else 0
    for r in range(n):
        y = hy + r
        if d == 'left':
            x0, x1 = (5, 10) if r in (0, n - 1) else (4, 11)
        else:
            x0, x1 = (5, 10) if r in (0, n - 1) else (4, 11)
        hline(g, x0 + dx, x1 + dx, y, 's')
    # shading: right edge and chin
    for r in range(1, n):
        setp(g, (10 if r == n - 1 else 11) + dx, hy + r, 'S')
    if d == 'down':
        draw_eyes(g, geo)
    elif d == 'left':
        ey = hy + n - 3
        setp(g, 5 + dx, ey, 'e'); setp(g, 5 + dx, ey + 1, 'e')
        setp(g, 3 + dx, ey + 1, 's')        # nose
        setp(g, 9 + dx, ey, 'S'); setp(g, 9 + dx, ey + 1, 'S')   # ear
    return dx


# Front-view eyes (audit pass): 1x2 dark eyes at x6 and x9, a 2px gap. They
# used to sit at the very edge of the 8px face (x5/x10), where dark hair
# swallowed them and the face read as a blank strip.
EYE_X = (6, 9)


def eye_y(geo):
    return geo.hy + geo.hrows - 3


def draw_eyes(g, geo):
    ey = eye_y(geo)
    for x in EYE_X:
        setp(g, x, ey, 'e'); setp(g, x, ey + 1, 'e')
        # keep a skin pixel between each eye and the hair framing the face
        for sx in (x - 1, x + 1):
            if g[ey][sx] in HAIRS and sx in (5, 10):
                setp(g, sx, ey, 's')
            if g[ey + 1][sx] in HAIRS and sx in (5, 10):
                setp(g, sx, ey + 1, 's')


def stamp_hair(g, rows, geo, dx=0):
    """rows: 12-char strings covering x2..x13; row 0 = head row -1."""
    for i, row in enumerate(rows):
        y = geo.hy - 1 + i
        for j, ch in enumerate(row):
            if ch == '.':
                continue
            x = j + 2 + dx
            if ch == '_':
                setp(g, x, y, '.')
            else:
                setp(g, x, y, ch)


def shade_hair(g):
    """3-tone hair: light rim top-left, dark on right/bottom edges."""
    src = [r[:] for r in g]
    pts = [(x, y) for y in range(H) for x in range(W) if src[y][x] in HAIRS]
    if not pts:
        return
    xs = [p[0] for p in pts]
    cx = (min(xs) + max(xs)) / 2
    for x, y in pts:
        if src[y][x] != 'h':
            continue
        up = src[y - 1][x] if y else '.'
        left = src[y][x - 1] if x else '.'
        right = src[y][x + 1] if x < W - 1 else '.'
        down = src[y + 1][x] if y < H - 1 else '.'
        if (up not in HAIRS or left not in HAIRS) and x <= cx and up not in 's':
            g[y][x] = 'j'
        elif right not in HAIRS and x > cx:
            g[y][x] = 'H'
        elif down not in HAIRS and down != '.':
            g[y][x] = 'H'


# ------------------------------------------------------------------- hair --
# 12-char rows over x2..x13, first row = one above the head's top row.
# Kid heads have 8 rows, adult 7; templates are written for 8 and the extra
# rows simply fall onto the face/shoulders for long styles.
HAIR = {}


def _H(block):
    rows = [r.split('|')[1] if '|' in r else r for r in block.strip('\n').split('\n')]
    return [r.ljust(12, '.')[:12] for r in rows]


HAIR['messy'] = {  # player: dark, tousled, parting on his right, tufts
    'down': _H('''
|...h.hh..h..
|..hhhhhhhh..
|..hhhjjhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hh.hh.hhh.
|..h......h..
'''),
    'up': _H('''
|...h.hh..h..
|..hhhhhhhh..
|..hhhjjhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hh.hhh...
'''),
    'left': _H('''
|....h.hh.h..
|...hhhhhhhh.
|..hhjjhhhhhh
|..hhhhhhhhhh
|..hhhhhhhhhh
|..h.hhhhhhhh
|.......hhhh.
|........hh..
'''),
}
HAIR['bob_long'] = {  # mom: warm brown, shoulder length, side part
    'down': _H('''
|............
|...hhhhhh...
|..hhjjhhhh..
|..hhhhhhhhh.
|..hh.hhhhhh.
|..h......hh.
|..h......hh.
|..hh....hhh.
|..hh....hh..
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhjjhhhh..
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhh..
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhjjhhhhh.
|..hhhhhhhhhh
|..hh.hhhhhhh
|......hhhhhh
|.......hhhhh
|.......hhhhh
|........hhh.
'''),
}
HAIR['swept'] = {  # prof: brown, swept up and back, high forehead
    'down': _H('''
|..h..hh.h...
|..hhhhhhhhh.
|..hhjjjhhhh.
|..hhhhhhhhh.
|..hh....hhh.
|..h......h..
'''),
    'up': _H('''
|..h..hh.h...
|..hhhhhhhhh.
|..hhjjjhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|.....h.hh.h.
|...hhhhhhhhh
|..hhjjjhhhhh
|..hhhhhhhhhh
|....hhhhhhhh
|........hhh.
|........hh..
'''),
}
HAIR['neat'] = {  # aide: blond, short, side part
    'down': _H('''
|............
|...hhhhhh...
|..hhhhjjhh..
|..hhhhhhhhh.
|..hhh...hhh.
|..h......h..
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhhhjjhh..
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhhhjjhhh.
|..hhhhhhhhhh
|..hhh.hhhhhh
|........hhh.
|........hh..
'''),
}
HAIR['short'] = {  # man: cropped
    'down': _H('''
|............
|...hhhhhh...
|..hhjhhhhh..
|..hhhhhhhhh.
|..h.......h.
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhjhhhhh..
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhjhhhhhh.
|..hhhhhhhhhh
|...h...hhhhh
|........hhh.
'''),
}
HAIR['long'] = {  # woman: long, straight, centre part
    'down': _H('''
|............
|...hhhhhh...
|..hhhjjhhh..
|..hhhhhhhhh.
|..hhh..hhhh.
|..h......hh.
|..h......hh.
|..hh....hhh.
|..hh....hhh.
|..hh....hh..
|..hh....hh..
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhhjjhhh..
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhhjjhhhh.
|..hhhhhhhhhh
|..hh..hhhhhh
|.......hhhhh
|.......hhhhh
|.......hhhhh
|.......hhhhh
|........hhhh
|........hhh.
'''),
}
HAIR['elder'] = {  # bald crown, grey fringe at the back/sides, moustache
    'down': _H('''
|............
|............
|............
|............
|..h.......h.
|..h.......h.
|..h.......h.
|....jjjj....
'''),
    'up': _H('''
|............
|............
|............
|............
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|............
|............
|............
|.......hhhh.
|.......hhhhh
|........hhhh
|..jj....hh..
'''),
}
HAIR['beanie'] = {  # techie: knit beanie (accessory colour) + hair at the sides
    'down': _H('''
|....aaaa....
|..aaaaaaaa..
|..abbaaaaaa.
|..aaaaaaaaa.
|..AAAAAAAAA.
|..h......h..
'''),
    'up': _H('''
|....aaaa....
|..aaaaaaaa..
|..abbaaaaaa.
|..aaaaaaaaa.
|..AAAAAAAAA.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|.....aaaa...
|...aaaaaaaa.
|..abbaaaaaaa
|..aaaaaaaaaa
|..AAAAAAAAAA
|.......hhhhh
|........hhh.
'''),
}
HAIR['bun'] = {  # nurse: hair in a bun, white cap (accessory)
    'down': _H('''
|....hhhh....
|...hhhhhh...
|..haaaaaaah.
|..hhhhhhhhh.
|..hhh..hhhh.
|..h......h..
'''),
    'up': _H('''
|....hhhh....
|...hjjhhh...
|..haaaaaaah.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|.........hh.
|...hhhhhhhhh
|..aaaaaaahhh
|..hhhhhhhhhh
|..hh..hhhhhh
|........hhh.
'''),
}
HAIR['ponytail'] = {  # clerk: dark, pulled back, ponytail
    'down': _H('''
|............
|...hhhhhh...
|..hhjjhhhh..
|..hhhhhhhhh.
|..hhh..hhhh.
|..h......h..
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhjjhhhh..
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhAAhhhh.
|..hhhhhhhhh.
|....hhhh....
|.....hh.....
|.....hh.....
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhjjhhhhh.
|..hhhhhhhhhh
|..hhh..hhhAh
|........hh.h
|...........h
|...........h
'''),
}
HAIR['cap'] = {  # boy: baseball cap (accessory) with a brim
    'down': _H('''
|............
|...aaaaaa...
|..abbaaaaa..
|..aaaaaaaaa.
|.AAAAAAAAAAA
|..h......h..
'''),
    'up': _H('''
|............
|...aaaaaa...
|..aaaaaaaa..
|..aaaaaaaaa.
|..aaaaAaaaa.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|............
|...aaaaaaa..
|..abbaaaaaa.
|..aaaaaaaaaa
AAAAAAaaaaa.
|........hhhh
|........hhh.
'''),
}
HAIR['pigtails'] = {  # girl: blond, two short pigtails
    'down': _H('''
|............
|...hhhhhh...
|..hhjjhhhh..
|..hhhhhhhhh.
|.hhhh..hhhhh
|hhh......hhh
|hh........hh
|.h........h.
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhjjhhhh..
|..hhhhhhhhh.
|.hhhhhhhhhhh
|hhhhhhhhhhhh
|hh.hhhhhhh.h
|.h........h.
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhjjhhhhh.
|..hhhhhhhhhh
|..hh..hhhhhh
|.........hhh
|..........hh
|...........h
'''),
}
HAIR['spiky'] = {  # trainer_m: blond spikes + red headband (accessory)
    # audit: the spike row used to be a regular comb of teeth over the red
    # band and read as a gold crown; now uneven tufts swept to one side
    'down': _H('''
|...hh..hh.h.
|..hhhhhhhhhh
|..hhjjhhhhh.
|..aaaaaaaaa.
|..hh.hh.hhh.
|..h......h..
'''),
    'up': _H('''
|.h..hh..hh..
|hhhhhhhhhh..
|..hhjjhhhhh.
|..aaaaaaaaa.
|..hhhhhhhhh.
|..hhhhhAAhh.
|..hhhhhhhhh.
|...h.hh.h...
'''),
    'left': _H('''
|.....hh..hh.
|...hhhhhhhhh
|..hhjjhhhhhh
|..aaaaaaaaaa
|..h.hhhhhhAA
|........hhA.
|........hh..
'''),
}
HAIR['bob'] = {  # trainer_f: brown bob + red beret (accessory)
    'down': _H('''
|...aaaaaa...
|..abbaaaaaa.
|..AAAAAAAAA.
|..hhhhhhhhh.
|..hhh..hhhh.
|..h......hh.
|..hh....hhh.
|..hh....hh..
'''),
    'up': _H('''
|...aaaaaa...
|..aaaaaaaaa.
|..AAAAAAAAA.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhh..
'''),
    'left': _H('''
|....aaaaaa..
|...abbaaaaaa
|..AAAAAAAAAA
|..hhhhhhhhhh
|..hh..hhhhhh
|.......hhhhh
|.......hhhhh
|........hhh.
'''),
}
HAIR['sporty'] = {  # rival Dana: auburn, choppy, white visor with a teal brim
    'down': _H('''
|...h.hh.h...
|..hhhhhhhhh.
|..hhjjhhhhh.
|..aaaaaaaaa.
|.AAAAAAAAAAA
|..hh....hhh.
|..h......h..
'''),
    'up': _H('''
|...h.hh.h...
|..hhhhhhhhh.
|..hhjjhhhhh.
|..aaaaAAaaa.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hh.hhh...
'''),
    'left': _H('''
|....h.hh.h..
|...hhhhhhhhh
|..hhjjhhhhhh
|..aaaaaaaaaa
AAAAAAhhhhhh
|........hhhh
|........hhh.
|.........h..
'''),
}


# ---- ART-C2 additions (stage 2 cast + NPC variety; the audited cast above is unchanged) ----
HAIR['founder'] = {  # Yilong: dark, messy, swept up to one side
    'down': _H('''
|..h.hhh.h...
|.hhhhhhhhhh.
|..hhjjhhhhhh
|..hhhhhhhhh.
|..hhh.hh.hh.
|..h......h..
'''),
    'up': _H('''
|..h.hhh.h...
|.hhhhhhhhhh.
|..hhjjhhhhhh
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hh.hhh...
'''),
    'left': _H('''
|....h.hhh.h.
|...hhhhhhhhh
|..hhjjhhhhhh
|.hhhhhhhhhhh
|..h.hhhhhhhh
|.......hhhh.
|........hh..
'''),
}
HAIR['wavy'] = {  # Shannon: voluminous greying waves, puffs at the temples
    'down': _H('''
|...h.hh.h...
|..hhhhhhhhh.
|.hhhjjhhhhhh
|.hhhhhhhhhhh
|.hh.......hh
|.h........h.
'''),
    'up': _H('''
|...h.hh.h...
|..hhhhhhhhh.
|.hhhjjhhhhhh
|.hhhhhhhhhhh
|.hhhhhhhhhhh
|.hhhhhhhhhhh
|..hhhhhhhhh.
'''),
    'left': _H('''
|....h.hh.h..
|...hhhhhhhhh
|..hhjjhhhhhh
|..hhhhhhhhhh
|....hhhhhhhh
|.......hhhhh
|........hhh.
'''),
}
HAIR['headband'] = {  # Team Overfit agent: short hair, gold sweatband (accessory)
    'down': _H('''
|............
|...hhhhhh...
|..hhjhhhhh..
|..aaaaaaaaa.
|..h.......h.
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhjhhhhh..
|..aaaaaaaaa.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhjhhhhhh.
|..aaaaaaaaaa
|...h...hhhhh
|........hhh.
'''),
}


# ---- sprite pass (2026-11-29): more silhouettes for the generic townspeople ----
HAIR['afro'] = {  # big round natural hair, 1px wider than the head on each side
    'down': _H('''
|...hhhhhh...
|..hhhhhhhh..
|.hhhjjhhhhh.
|.hhhhhhhhhh.
|.hhh....hhh.
|.hh......hh.
|..h......h..
'''),
    'up': _H('''
|...hhhhhh...
|..hhhhhhhh..
|.hhhjjhhhhh.
|.hhhhhhhhhh.
|.hhhhhhhhhh.
|.hhhhhhhhhh.
|..hhhhhhhh..
|...hhhhhh...
'''),
    'left': _H('''
|...hhhhhhh..
|..hhhhhhhhh.
|.hhhjjhhhhhh
|.hhhhhhhhhhh
|..hh..hhhhhh
|.......hhhhh
|........hhh.
'''),
}
HAIR['buzz'] = {  # cropped close: a thin cap of hair, high forehead
    'down': _H('''
|............
|...hhhhhh...
|..hhhhhhhh..
|..h......h..
'''),
    'up': _H('''
|............
|...hhhhhh...
|..hhhhhhhh..
|..hhhhhhhh..
|..hhhhhhhh..
|...hhhhhh...
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhhhhhhhh.
|..h...hhhhh.
|.......hhh..
'''),
}
HAIR['hood'] = {  # hood up (accessory colour), a strip of fringe showing
    'down': _H('''
|...aaaaaa...
|..aaaaaaaa..
|.aaAhhhhAaa.
|.aaA....Aaa.
|.aa......aa.
|.aa......aa.
|.aA......Aa.
|..aa....aa..
'''),
    'up': _H('''
|...aaaaaa...
|..aaaaaaaa..
|.aaaaaaaaaa.
|.aaaaaaaaaa.
|.aaaaaAaaaa.
|.aaaaaAaaaa.
|.aaaaaaaaaa.
|..aaaaaaaa..
'''),
    'left': _H('''
|...aaaaaaa..
|..aaaaaaaaa.
|.aAhhaaaaaaa
|.aA...aaaaaa
|..a...aaaaaa
|......Aaaaaa
|......aaaaa.
|.......aaa..
'''),
}
HAIR['sunhat'] = {  # wide-brimmed hat (accessory) over shoulder-length hair
    'down': _H('''
|....aaaa....
|...abbaaa...
|.aaaaaaaaaa.
AAAAAAAAAAAA
|..hh....hhh.
|..h......hh.
|..h......hh.
|..hh....hh..
'''),
    'up': _H('''
|....aaaa....
|...aaaaaa...
|.aaaaaaaaaa.
AAAAAAAAAAAA
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|...hhhhhhh..
'''),
    'left': _H('''
|....aaaaa...
|...abbaaaa..
|.aaaaaaaaaa.
AAAAAAAAAAAA
|.......hhhhh
|.......hhhhh
|........hhh.
'''),
}


def det_bomber(g, geo, d, f):
    """Yilong: open dark bomber over a black tee, small white star patch."""
    if d == 'down':
        for y in range(geo.t0, geo.t1):
            setp(g, 7, y, 'X'); setp(g, 8, y, 'X')
        setp(g, 5, geo.t0 + 2, 'w')
        hline(g, 5, 10, geo.t1, 'C')               # ribbed waistband
    elif d == 'up':
        hline(g, 5, 10, geo.t1, 'C')
    else:
        for y in range(geo.t0 + 1, geo.t1):
            setp(g, 5, y, 'X')


def det_cardigan_open(g, geo, d, f):
    """Rumelhart: open cardigan over a white shirt, small red arrow pin."""
    if d == 'down':
        for y in range(geo.t0, geo.t1 + 1):
            setp(g, 7, y, 'x'); setp(g, 8, y, 'y')
        setp(g, 9, geo.t0 + 2, 'A')
        setp(g, 6, geo.t0 + 3, 'C'); setp(g, 6, geo.t0 + 5, 'C')   # buttons
    elif d == 'left':
        setp(g, 5, geo.t0 + 1, 'x'); setp(g, 5, geo.t0 + 2, 'x')


def det_waistcoat(g, geo, d, f):
    """Shannon: dark green waistcoat over a white shirt, red bow tie."""
    if d == 'down':
        for y in range(geo.t0 + 1, geo.t1 + 1):
            hline(g, 5, 10, y, 'a')
            setp(g, 10, y, 'A')
        setp(g, 7, geo.t0 + 1, 'd'); setp(g, 8, geo.t0 + 1, 'c')
        setp(g, 7, geo.t0 + 3, 'b'); setp(g, 7, geo.t0 + 5, 'b')    # brass buttons
        setp(g, 7, geo.t0, 'X'); setp(g, 8, geo.t0, 'X')
    elif d == 'up':
        for y in range(geo.t0 + 1, geo.t1 + 1):
            hline(g, 5, 10, y, 'a')
    else:
        for y in range(geo.t0 + 1, geo.t1 + 1):
            for x in (5, 6, 7, 10):
                setp(g, x, y, 'a')


def det_track(g, geo, d, f):
    """Team Overfit: white track jacket, gold collar, zip and shoulder stripes,
    a small gold bar-chart emblem; gold stripe down the outer trouser legs."""
    if d == 'down':
        hline(g, 6, 9, geo.t0, 'X')
        for y in range(geo.t0 + 1, geo.t1):
            setp(g, 7, y, 'X')
        setp(g, 4, geo.t0 + 1, 'X'); setp(g, 11, geo.t0 + 1, 'X')
        setp(g, 9, geo.t0 + 3, 'y'); setp(g, 10, geo.t0 + 2, 'y')    # emblem bars
        if g[geo.hip + 2][5] == 'p':
            for y in range(geo.hip + 1, geo.feet - 1):
                if g[y][5] in 'pP':
                    setp(g, 5, y, 'X')
                if g[y][10] in 'pP':
                    setp(g, 10, y, 'X')
    elif d == 'up':
        hline(g, 5, 10, geo.t0, 'X')
        hline(g, 5, 10, geo.t0 + 2, 'X')
    else:
        hline(g, 6, 9, geo.t0, 'X')
        setp(g, 8, geo.t0 + 1, 'X')


def det_shorts(g, geo, d, f):
    """White track shorts over dark leggings."""
    rows = (geo.hip, geo.hip + 1)
    for y in rows:
        if d in ('down', 'up'):
            hline(g, 4, 11, y, 'x'); setp(g, 11, y, 'X' if False else 'y')
        else:
            hline(g, 5, 10, y, 'x'); setp(g, 10, y, 'y')


def det_coat_trim(g, geo, d, f):
    """Overfit Admin: gold trim and emblem on the long white coat."""
    if d == 'down':
        setp(g, 4, geo.t0 + 1, 'X'); setp(g, 11, geo.t0 + 1, 'X')    # epaulettes
        setp(g, 9, geo.t0 + 3, 'X'); setp(g, 10, geo.t0 + 2, 'X')
    elif d == 'up':
        setp(g, 4, geo.t0 + 1, 'X'); setp(g, 11, geo.t0 + 1, 'X')


def det_tie_lanyard(g, geo, d, f):
    """Director Norm: navy tie, gold lanyard with a white ID badge."""
    if d == 'down':
        for y in range(geo.t0, geo.t0 + 4):
            setp(g, 7, y, 'A')
        setp(g, 8, geo.t0 + 1, 'A'); setp(g, 8, geo.t0 + 2, 'A')
        setp(g, 6, geo.t0, 'X'); setp(g, 9, geo.t0, 'X')
        setp(g, 6, geo.t0 + 1, 'X'); setp(g, 6, geo.t0 + 2, 'X')
        setp(g, 5, geo.t0 + 3, 'w'); setp(g, 6, geo.t0 + 3, 'w'); setp(g, 6, geo.t0 + 4, 'w')
    elif d == 'up':
        setp(g, 6, geo.t0, 'X'); setp(g, 9, geo.t0, 'X')
    else:
        setp(g, 5, geo.t0, 'A'); setp(g, 5, geo.t0 + 1, 'A'); setp(g, 6, geo.t0, 'X')


def det_vest(g, geo, d, f):
    """VC: quilted fleece vest over a shirt."""
    if d == 'down':
        for y in range(geo.t0 + 1, geo.t1 + 1):
            for x in (4, 5, 6, 9, 10, 11):
                setp(g, x, y, 'a' if x not in (6, 11) else 'A')
    elif d == 'up':
        for y in range(geo.t0 + 1, geo.t1 + 1):
            hline(g, 4, 11, y, 'a')
            setp(g, 11, y, 'A')
    else:
        for y in range(geo.t0 + 1, geo.t1 + 1):
            for x in (5, 6, 7, 10):
                setp(g, x, y, 'a')


def det_guitar(g, geo, d, f):
    """Busker: an acoustic guitar held across the body (body low left, neck up right)."""
    if d == 'down':
        y0 = geo.t1 - 1
        for y in range(y0, geo.hip + 2):          # round body, sticks out past the hip
            hline(g, 3, 7, y, 'b' if y == y0 else 'a')
            setp(g, 7, y, 'A')
        setp(g, 3, y0, '.'); setp(g, 3, geo.hip + 1, '.')
        setp(g, 5, y0 + 1, 'A')                     # sound hole
        for k in range(4):                          # neck to the right shoulder
            setp(g, 8 + k, y0 - 1 - k, 'A')
        setp(g, 12, y0 - 5, 'A')
    elif d == 'up':
        for k in range(6):
            setp(g, 5 + k, geo.t0 + k, 'A')        # strap
        hline(g, 9, 11, geo.t1, 'a')                # body peeking out at the hip
    else:
        for y in range(geo.t1 - 1, geo.hip + 2):
            hline(g, 3, 6, y, 'a')
        setp(g, 4, geo.t1, 'A')
        for k in range(1, 4):
            setp(g, 6 + k, geo.t1 - 1 - k, 'A')


def det_badge(g, geo, d, f):
    """Guard: gold badge, dark belt."""
    if d == 'down':
        setp(g, 5, geo.t0 + 2, 'X')
        hline(g, 5, 10, geo.t1, 'A')
        setp(g, 8, geo.t1, 'X')
    elif d == 'up':
        hline(g, 5, 10, geo.t1, 'A')
    else:
        hline(g, 6, 9, geo.t1, 'A')


# ------------------------------------------------------------------- body --
def draw_body(g, geo, d, f, outfit, run=False):
    """Torso + arms + legs, procedurally. outfit: dict with keys
    top ('shirt'|'coat'|'hoodie'), sleeves (rows of sleeve), legs
    ('pants'|'shorts'|'skirt'|'dress')."""
    t0, t1, hip, feet = geo.t0, geo.t1, geo.hip, geo.feet
    top = outfit.get('top', 'shirt')
    sleeves = outfit.get('sleeves', 99)
    legs = outfit.get('legs', 'pants')
    body_c = 'a' if top == 'coat' else 'c'
    body_l = 'b' if top == 'coat' else 'd'
    body_d = 'A' if top == 'coat' else 'C'
    if d in ('down', 'up'):
        # torso
        for y in range(t0, t1 + 1):
            x0, x1 = (5, 10) if y == t0 else (4, 11)
            hline(g, x0, x1, y, body_c)
            if y == t0 + 1:
                hline(g, 5, 7, y, body_l)          # lit shoulder
            setp(g, x0, y, body_d if y > t0 + 1 else body_c)   # arm shadow
            setp(g, x1, y, body_d)
        hline(g, 5, 10, t1, body_d)                # waist fold / hem
        if top == 'coat' and d == 'down':
            for y in range(t0, t1 + 1):
                setp(g, 7, y, 'c'); setp(g, 8, y, 'C' if y > t0 else 'c')
            setp(g, 6, t0 + 1, 'A'); setp(g, 9, t0 + 1, 'A')   # lapels
        # arms (1px, separated from the torso by its shaded edge)
        lift = {0: (0, 0), 1: (1, 0), 2: (0, 1)}[f]
        if run and f:
            lift = (2, 0) if f == 1 else (0, 2)
        if d == 'up':
            lift = (lift[1], lift[0])
        for side, x in ((0, 3), (1, 12)):
            up = lift[side]
            y0, y1 = t0 + 1, t1 - up
            for y in range(y0, y1 + 1):
                k = y - y0
                ch = (body_c if side == 0 else body_d) if k < sleeves else ('s' if side == 0 else 'S')
                setp(g, x, y, ch)
            setp(g, x, y1 + 1, 's' if side == 0 else 'S')   # hand
        # hips / legs
        lift_leg = {0: (0, 0), 1: (0, 1), 2: (1, 0)}[f]
        if run and f:
            lift_leg = (0, 2) if f == 1 else (2, 0)
        if legs in ('pants', 'shorts'):
            hline(g, 5, 10, hip, 'p')
            setp(g, 10, hip, 'P')
            for side, (xa, xb) in enumerate(((5, 6), (9, 10))):
                up = lift_leg[side]
                for y in range(hip + 1, feet - up):
                    skin = legs == 'shorts' and y > hip + 1
                    setp(g, xa, y, ('s' if skin else 'p') if side == 0 else ('S' if skin else 'P'))
                    setp(g, xb, y, ('S' if skin else 'P') if side == 0 else ('S' if skin else 'P'))
                    if not skin and side == 0:
                        setp(g, xa, y, 'p')
                        setp(g, xb, y, 'p')
                # shoes
                sx = (4, 6) if side == 0 else (9, 11)
                hline(g, sx[0], sx[1], feet - up, 'k')
                setp(g, sx[1] if side == 0 else sx[1], feet - up, 'K')
            # crotch line
            setp(g, 7, hip + 1, 'P'); setp(g, 8, hip + 1, 'P')
        else:
            long_ = legs == 'dress'
            hem = feet - 1 if long_ else hip + 1
            for y in range(hip, hem + 1):
                x0, x1 = (4, 11) if y > hip else (5, 10)
                if long_ and y >= hem - 1:
                    x0, x1 = 3, 12
                hline(g, x0, x1, y, 'p')
                setp(g, x1, y, 'P')
                if (y - hip) % 2 == 1:
                    setp(g, 7, y, 'P')      # pleat / fold
            for side, (xa, xb) in enumerate(((5, 6), (9, 10))):
                up = lift_leg[side]
                for y in range(hem + 1, feet - up):
                    setp(g, xa, y, 's'); setp(g, xb, y, 'S')
                sx = (4, 6) if side == 0 else (9, 11)
                hline(g, sx[0], sx[1], feet - up, 'k')
                setp(g, sx[1], feet - up, 'K')
        if top == 'coat':
            # coat skirt over the thighs
            for y in (hip, hip + 1):
                hline(g, 4, 11, y, 'a')
                setp(g, 11, y, 'A')
                if d == 'down':
                    setp(g, 7, y, 'p'); setp(g, 8, y, 'P')
    else:  # left profile (right is mirrored)
        lean = 1 if (run) else 0
        # torso
        for y in range(t0, t1 + 1):
            x0, x1 = (6, 9) if y == t0 else (5, 10)
            if lean and y < t0 + 3:
                x0, x1 = x0 - 1, x1 - 1
            hline(g, x0, x1, y, body_c)
            setp(g, x0, y, body_l)
            setp(g, x1, y, body_d)
        # legs
        # run = 1.5x the walk stride (the doc's contract); it used to double
        # the stride as well (3x), a full split that reached the frame edges
        stride = {0: 0, 1: 1, 2: -1}[f]
        if legs in ('pants', 'shorts', 'skirt'):
            hline(g, 6, 9, hip, 'p')
            setp(g, 9, hip, 'P')
            n = feet - hip - 1
            for k in range(1, n + 1):
                y = hip + k
                t = k / n
                skin = (legs == 'shorts' and k > 1) or (legs == 'skirt' and k > 1)
                if stride == 0:
                    near, far = 7, 8
                    setp(g, 8, y, 'S' if skin else 'P')
                    setp(g, 7, y, 's' if skin else 'p')
                    setp(g, 6, y, 's' if skin else 'p')
                else:
                    fwd = round(-2 * stride * t * (1.5 if run else 1))
                    back = round(2 * stride * t * (1.5 if run else 1))
                    # far leg first (darker), then near leg
                    xf = 8 + back
                    setp(g, xf, y, 'S' if skin else 'P')
                    setp(g, xf + 1, y, 'S' if skin else 'P')
                    xn = 6 + fwd
                    setp(g, xn, y, 's' if skin else 'p')
                    setp(g, xn + 1, y, 'S' if skin else 'p')
            # shoes
            if stride == 0:
                hline(g, 5, 8, feet, 'k'); setp(g, 8, feet, 'K')
            else:
                ext = (1.5 if run else 1)
                xn = 6 + round(-2 * stride * ext)
                xf = 8 + round(2 * stride * ext)
                hline(g, xf, xf + 2, feet, 'K')
                hline(g, xn - 1, xn + 1, feet, 'k')
            if legs == 'skirt':
                hline(g, 5, 10, hip, 'p'); hline(g, 4, 10, hip + 1, 'p')
                setp(g, 10, hip + 1, 'P')
        else:  # dress
            for y in range(hip, feet):
                x0, x1 = (5, 10) if y < feet - 2 else (4, 11)
                hline(g, x0, x1, y, 'p'); setp(g, x1, y, 'P')
            if stride == 0:
                hline(g, 5, 8, feet, 'k')
            else:
                hline(g, 4 - stride, 6 - stride, feet, 'k')
                hline(g, 8 + stride, 10 + stride, feet, 'K')
        if top == 'coat':
            for y in (hip, hip + 1):
                hline(g, 5, 10, y, 'a'); setp(g, 10, y, 'A')
        # near arm over the torso, swinging opposite the near leg
        swing = {0: 0, 1: -1, 2: 1}[f] * (2 if run else 1)
        n = t1 - t0
        for k in range(n):
            y = t0 + 1 + k
            t = k / max(1, n - 1)
            x = 8 + round(swing * t * 2) - (lean if y < t0 + 3 else 0)
            ch = body_c if k < sleeves else 's'
            setp(g, x, y, ch)
            setp(g, x + 1, y, body_d if k < sleeves else 'S')
        hx = 8 + round(swing * 2)
        setp(g, hx, t1 + 1 if swing == 0 else t1, 's')
        if run and f:
            # bent pumping arm: hand higher
            setp(g, hx, t1, 's')


# ----------------------------------------------------------------- builds --
# Every body used to share one 8px torso, so a crowd read as one person in
# different shirts. A build reshapes the finished grid (after hair and outfit
# details, so they move with it):
#   'broad'  shoulders, arms and hips 2px wider (front/back), 1px deeper (side)
#   'stout'  the same all the way down: wider legs and shoes too
#   'short'  one torso row removed: an adult a pixel shorter than the rest
def _widen_row(row, side):
    if side:
        return row[:8] + [row[7]] + row[8:-1]
    return row[1:6] + [row[5]] + row[6:10] + [row[10]] + row[10:-1]


def apply_build(g, geo, d, build):
    if not build:
        return g
    if 'broad' in build or 'stout' in build:
        y1 = geo.feet if 'stout' in build else geo.hip
        for y in range(geo.t0, y1 + 1):
            g[y] = _widen_row(g[y], d == 'left')
    if 'short' in build:
        cut = geo.t0 + 3
        for y in range(cut, 0, -1):
            g[y] = g[y - 1]
        g[0] = ['.'] * W
    return g


# -------------------------------------------------------------- character --
class Person:
    def __init__(self, cid, hair, hairc, top, bottom, skin=None, shoes=None,
                 adult=False, outfit=None, acc=None, acc2=None, details=None,
                 stoop=False, eye=None, build=None):
        self.cid = cid
        self.build = build
        self.hair = hair
        self.geo = Geo(adult, stoop)
        self.outfit = outfit or {}
        self.details = details or []
        skin = skin or SKIN_FAIR
        shoes = shoes or [P.CLOTH_DARK[0], P.CLOTH_DARK[1]]
        acc = acc or P.CLOTH_DARK
        acc2 = acc2 or P.METAL
        self.cmap = {
            'o': OUT,
            'H': hairc[0], 'h': hairc[1], 'j': hairc[2],
            'S': skin[0], 's': skin[1], 't': skin[2], 'n': skin[0],
            'e': eye or P.HAIR_DARK[0],
            'C': top[0], 'c': top[1], 'd': top[2],
            'P': bottom[0], 'p': bottom[1],
            'K': shoes[0], 'k': shoes[1],
            'A': acc[0], 'a': acc[1], 'b': acc[2] if len(acc) > 2 else acc[1],
            'X': acc2[0], 'x': acc2[1], 'y': acc2[2] if len(acc2) > 2 else acc2[1],
            'w': P.WHITE[3],
        }

    def grid(self, d, f, run=False):
        src = 'left' if d == 'right' else d
        g = blank()
        draw_body(g, self.geo, src, f, self.outfit, run=run)
        dx = draw_head(g, self.geo, src)
        stamp_hair(g, HAIR[self.hair][src], self.geo, dx if self.geo.stoop and src == 'left' else 0)
        shade_hair(g)
        if src == 'down':
            draw_eyes(g, self.geo)          # hair must never cover the eyes
        for fn in self.details:
            fn(g, self.geo, src, f)
        g = apply_build(g, self.geo, src, self.build)
        if run and src == 'left':
            # lean: shift everything above the hips 1px forward
            for y in range(0, self.geo.t0 + 3):
                g[y] = g[y][1:] + ['.']
        return g

    def frame(self, d, f, run=False):
        g = self.grid(d, f, run)
        im = new(W, H)
        px = im.load()
        for y in range(H):
            for x in range(W):
                ch = g[y][x]
                if ch != '.':
                    px[x, y] = self.cmap[ch]
        im = outline(im)
        if f in (1, 2):
            b = new(W, H)
            b.paste(im.crop((0, 1, W, H)), (0, 0))
            im = b
        if d == 'right':
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        return im

    def sheet(self, run=False):
        sh = new(W * 3, H * 4)
        for r, d in enumerate(('down', 'up', 'left', 'right')):
            for c in range(3):
                sh.paste(self.frame(d, c, run), (c * W, r * H))
        return sh


# ---------------------------------------------------------------- details --
def det_headphones(g, geo, d, f):
    """Player: teal headphones resting round the neck (on the collar)."""
    y = geo.t0
    if d == 'down':
        setp(g, 5, y, 'X'); setp(g, 10, y, 'X')
        hline(g, 6, 9, y, 'x')
        setp(g, 5, y + 1, 'X'); setp(g, 10, y + 1, 'X')
    elif d == 'up':
        hline(g, 5, 10, y, 'x')
    else:
        setp(g, 6, y, 'X'); setp(g, 6, y + 1, 'X'); hline(g, 7, 9, y, 'x')


def det_hoodie(g, geo, d, f):
    y = geo.t0
    if d == 'down':
        setp(g, 7, y + 2, 'w'); setp(g, 8, y + 2, 'w')     # drawstrings
        setp(g, 7, y + 3, 'w')
        hline(g, 6, 9, geo.t1 - 1, 'C')                   # pocket
    elif d == 'up':
        hline(g, 5, 10, y + 1, 'C')                       # hood
        hline(g, 6, 9, y + 2, 'C')
        hline(g, 6, 9, y + 1, 'c')
    else:
        setp(g, 9, y + 1, 'C'); setp(g, 10, y + 1, 'C'); setp(g, 10, y + 2, 'C')


def det_glasses(g, geo, d, f):
    ey = geo.hy + geo.hrows - 3
    if d == 'down':
        # frames round the eyes; the eyes stay dark inside the lenses
        for x in (4, 5, 7, 8, 10, 11):
            setp(g, x, ey, 'x')
        setp(g, 5, ey, 'y'); setp(g, 10, ey, 'y')
    elif d == 'left':
        setp(g, 4, ey, 'x'); setp(g, 6, ey, 'x'); setp(g, 5, ey, 'e')
        hline(g, 7, 8, ey, 'x')


def det_apron(colour_rows=True):
    def fn(g, geo, d, f):
        if d == 'down':
            for y in range(geo.t0 + 2, geo.hip + 2):
                hline(g, 6, 9, y, 'a')
                setp(g, 9, y, 'A')
            setp(g, 5, geo.t0 + 1, 'a'); setp(g, 10, geo.t0 + 1, 'a')   # straps
            hline(g, 6, 9, geo.t0 + 2, 'b')
        elif d == 'up':
            hline(g, 5, 10, geo.t0 + 4, 'A')                              # tie
            setp(g, 7, geo.t0 + 5, 'A'); setp(g, 8, geo.t0 + 5, 'A')
        else:
            for y in range(geo.t0 + 2, geo.hip + 2):
                setp(g, 5, y, 'a')
            setp(g, 4, geo.hip + 1, 'a')
    return fn


def det_collar(g, geo, d, f):
    if d == 'down':
        setp(g, 6, geo.t0, 'd'); setp(g, 9, geo.t0, 'd')
        setp(g, 7, geo.t0, 's'); setp(g, 8, geo.t0, 'S')


def det_zip(g, geo, d, f):
    if d == 'down':
        for y in range(geo.t0 + 1, geo.t1 + 1):
            setp(g, 7, y, 'w')
        setp(g, 6, geo.t0, 'd'); setp(g, 9, geo.t0, 'd')
    elif d == 'up':
        hline(g, 6, 9, geo.t0, 'd')


def det_bag_strap(g, geo, d, f):
    if d == 'down':
        for k in range(5):
            setp(g, 5 + k, geo.t0 + k, 'A')


def det_nurse(g, geo, d, f):
    if d == 'down':
        hline(g, 6, 9, geo.t0, 'w')
        setp(g, 7, geo.t0 + 2, 'w'); setp(g, 8, geo.t0 + 2, 'w')


def det_cardigan(g, geo, d, f):
    if d == 'down':
        for y in range(geo.t0 + 1, geo.t1 + 1):
            setp(g, 7, y, 'C')
        setp(g, 6, geo.t0 + 2, 'k'); setp(g, 6, geo.t0 + 4, 'k')


# ---- ART-C3 details ----
def det_scarf(g, geo, d, f):
    """A knitted scarf (acc2 colours) round the neck, one end hanging down the chest."""
    y = geo.t0
    if d == 'down':
        hline(g, 5, 10, y, 'x')
        setp(g, 10, y, 'X')
        for k in range(1, 4):
            setp(g, 9, y + k, 'x' if k < 3 else 'X')
    elif d == 'up':
        hline(g, 5, 10, y, 'x')
        setp(g, 6, y + 1, 'X'); setp(g, 6, y + 2, 'X')
    else:
        hline(g, 6, 9, y, 'x'); setp(g, 5, y + 1, 'X'); setp(g, 5, y + 2, 'X')


def det_beard(g, geo, d, f):
    """Short beard in the hair colour: jaw and chin, mouth left clear."""
    ey = eye_y(geo)
    last = geo.hy + geo.hrows - 1
    if d == 'down':
        for y in range(ey + 2, last + 1):
            for x in (5, 10) if y < last else range(5, 11):
                setp(g, x, y, 'h')
        setp(g, 4, ey + 2, 'H'); setp(g, 11, ey + 2, 'H')
        hline(g, 6, 9, last, 'h')
        setp(g, 7, last - 1, 'H'); setp(g, 8, last - 1, 'H')
    elif d == 'left':
        for y in range(ey + 2, last + 1):
            hline(g, 4, 8, y, 'h')
        setp(g, 3, ey + 2, 'h')


def det_goggles(g, geo, d, f):
    """Kid scientist: goggles pushed up on the forehead."""
    y = geo.hy + 1
    if d == 'down':
        hline(g, 4, 11, y, 'X')
        for x in (5, 6, 9, 10):
            setp(g, x, y, 'y')
    elif d == 'left':
        hline(g, 3, 9, y, 'X'); setp(g, 4, y, 'y')
    else:
        hline(g, 4, 11, y + 1, 'X')


def det_hivis(g, geo, d, f):
    """Engineer: hi-vis vest (acc colours) with a pale reflective band."""
    if d in ('down', 'up'):
        for y in range(geo.t0 + 1, geo.t1 + 1):
            for x in ((4, 5, 6, 9, 10, 11) if d == 'down' else range(4, 12)):
                setp(g, x, y, 'a' if x != 11 else 'A')
        hline(g, 4, 11, geo.t0 + 3, 'w')
        if d == 'down':
            hline(g, 7, 8, geo.t0 + 3, 'c')
    else:
        for y in range(geo.t0 + 1, geo.t1 + 1):
            for x in (5, 6, 7, 10):
                setp(g, x, y, 'a')
        hline(g, 5, 10, geo.t0 + 3, 'w')


def det_backpack(g, geo, d, f):
    """Hiker: a big pack, straps from the front, the bag itself from behind/side."""
    if d == 'down':
        for y in range(geo.t0, geo.t1):
            setp(g, 5, y, 'A'); setp(g, 10, y, 'A')
        hline(g, 3, 12, geo.t0 - 1, 'a')            # rolled mat over the shoulders
        setp(g, 3, geo.t0 - 1, 'A'); setp(g, 12, geo.t0 - 1, 'A')
    elif d == 'up':
        for y in range(geo.t0 - 1, geo.hip + 1):
            hline(g, 4, 11, y, 'a')
            setp(g, 11, y, 'A')
        hline(g, 3, 12, geo.t0 - 2, 'X')
        hline(g, 5, 10, geo.t0 + 3, 'A')
    else:
        for y in range(geo.t0 - 1, geo.hip + 1):
            hline(g, 10, 13, y, 'a')
            setp(g, 13, y, 'A')


# --------------------------------------------------------------- the cast --
def det_overalls(g, geo, d, f):
    """Bib overalls in the trouser colour: two straps and a bib over the shirt."""
    t0, t1 = geo.t0, geo.t1
    if d == 'down':
        for x in (5, 10):
            setp(g, x, t0, 'p'); setp(g, x, t0 + 1, 'p')
        for y in range(t0 + 2, t1 + 1):
            hline(g, 5, 10, y, 'p')
            setp(g, 10, y, 'P')
        setp(g, 7, t0 + 3, 'P'); setp(g, 8, t0 + 3, 'P')      # bib pocket
    elif d == 'up':
        for y in range(t0, t0 + 3):
            setp(g, 5 + (y - t0), y, 'p'); setp(g, 10 - (y - t0), y, 'p')   # crossed straps
        for y in range(t0 + 3, t1 + 1):
            hline(g, 5, 10, y, 'p')
            setp(g, 10, y, 'P')
    else:
        for y in range(t0 + 2, t1 + 1):
            setp(g, 5, y, 'p'); setp(g, 6, y, 'p')


def det_stripes(g, geo, d, f):
    """Hooped shirt: every other torso row in the light tone."""
    x0, x1 = (5, 10) if d != 'left' else (6, 9)
    for y in range(geo.t0 + 1, geo.t1, 2):
        for x in range(x0, x1 + 1):
            if g[y][x] in 'cC':
                g[y][x] = 'd'


def det_shades(g, geo, d, f):
    """Dark sunglasses (accessory-2) across both eyes."""
    ey = geo.hy + geo.hrows - 3
    if d == 'down':
        for x in (5, 6, 9, 10):
            setp(g, x, ey, 'X')
        setp(g, 7, ey, 'x'); setp(g, 8, ey, 'x')
        for x in EYE_X:
            setp(g, x, ey + 1, 's')
    elif d == 'left':
        hline(g, 4, 6, ey, 'X'); hline(g, 7, 8, ey, 'x')
        setp(g, 5, ey + 1, 's')


SKIN_FAIR = [P.SKIN[1], P.SKIN[2], P.SKIN[3]]
SKIN_WARM = [P.SKIN[0], P.SKIN[1], P.SKIN[2]]
SKIN_TAN = [P.SKIN_DEEP[2], P.SKIN_DEEP[3], P.SKIN[1]]
SKIN_DEEP = [P.SKIN_DEEP[0], P.SKIN_DEEP[1], P.SKIN_DEEP[2]]
GLASSES = [P.METAL[0], P.METAL[1], P.GLASS[3]]


def define():
    C = {}
    C['player'] = Person('player', 'messy', P.HAIR_DARK, P.CLOTH_ORANGE, P.CLOTH_BLUE,
                         skin=SKIN_FAIR, shoes=[P.CLOTH_RED[0], P.CLOTH_RED[1]],
                         acc2=[P.ROOF_TEAL[0], P.ROOF_TEAL[1], P.ROOF_TEAL[3]],
                         outfit={'top': 'shirt', 'legs': 'pants'},
                         details=[det_hoodie, det_headphones])
    C['mom'] = Person('mom', 'bob_long', P.HAIR_BROWN, P.CLOTH_GREEN, P.CLOTH_YELLOW,
                      skin=SKIN_FAIR, adult=True, acc=[P.WHITE[1], P.WHITE[3], P.WHITE[3]],
                      shoes=[P.TRUNK[0], P.TRUNK[1]],
                      outfit={'top': 'shirt', 'legs': 'dress', 'sleeves': 3},
                      details=[det_apron()])
    C['prof'] = Person('prof', 'swept', P.HAIR_BROWN, P.CLOTH_GREEN, P.CLOTH_DARK,
                       skin=SKIN_FAIR, adult=True, acc=[P.WHITE[1], P.WHITE[3], P.WHITE[3]],
                       acc2=GLASSES, shoes=[P.TRUNK[0], P.TRUNK[1]],
                       outfit={'top': 'coat', 'legs': 'pants'}, details=[det_glasses])
    C['aide'] = Person('aide', 'neat', P.HAIR_BLOND, P.CLOTH_BLUE, P.ROCK,
                       skin=SKIN_FAIR, adult=True, acc=[P.WHITE[1], P.WHITE[3], P.WHITE[3]],
                       outfit={'top': 'coat', 'legs': 'pants'})
    C['boy'] = Person('boy', 'cap', P.HAIR_BROWN, P.CLOTH_YELLOW, P.CLOTH_BLUE,
                      skin=SKIN_TAN, acc=P.CLOTH_GREEN,
                      outfit={'top': 'shirt', 'legs': 'shorts', 'sleeves': 1},
                      shoes=[P.CLOTH_BLUE[0], P.WHITE[2]])
    C['girl'] = Person('girl', 'pigtails', P.HAIR_BLOND, P.CLOTH_PINK, P.CLOTH_VIOLET,
                       skin=SKIN_FAIR, outfit={'top': 'shirt', 'legs': 'skirt', 'sleeves': 1},
                       shoes=[P.CLOTH_RED[0], P.CLOTH_RED[1]])
    C['man'] = Person('man', 'short', P.HAIR_DARK, P.CLOTH_GREEN, P.TRUNK,
                      skin=SKIN_DEEP, adult=True, outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2},
                      details=[det_collar])
    C['woman'] = Person('woman', 'long', P.HAIR_DARK, P.CLOTH_RED, P.CLOTH_RED,
                        skin=SKIN_TAN, adult=True, outfit={'top': 'shirt', 'legs': 'dress', 'sleeves': 2},
                        shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['elder'] = Person('elder', 'elder', P.HAIR_GREY, P.WOOD[:3], P.CLOTH_DARK,
                        skin=SKIN_WARM, adult=True, stoop=True,
                        outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_cardigan],
                        shoes=[P.TRUNK[0], P.TRUNK[1]])
    C['techie'] = Person('techie', 'beanie', P.HAIR_DARK, P.CLOTH_DARK, P.CLOTH_BLUE,
                         skin=SKIN_TAN, adult=True, acc=P.CLOTH_GREEN, acc2=GLASSES,
                         outfit={'top': 'shirt', 'legs': 'pants'},
                         details=[det_glasses, det_bag_strap],
                         shoes=[P.WHITE[0], P.WHITE[2]])
    C['nurse'] = Person('nurse', 'bun', P.HAIR_BROWN, P.ROOF_TEAL, P.ROOF_TEAL,
                        skin=SKIN_FAIR, adult=True, acc=[P.WHITE[1], P.WHITE[3], P.WHITE[3]],
                        outfit={'top': 'shirt', 'legs': 'dress', 'sleeves': 2},
                        details=[det_nurse], shoes=[P.WHITE[0], P.WHITE[2]])
    C['clerk'] = Person('clerk', 'ponytail', P.HAIR_DARK, P.CLOTH_YELLOW, P.CLOTH_DARK,
                        skin=SKIN_DEEP, adult=True, acc=P.CLOTH_VIOLET,
                        outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2},
                        details=[det_apron()])
    C['trainer_m'] = Person('trainer_m', 'spiky', P.HAIR_BLOND, P.CLOTH_RED, P.CLOTH_DARK,
                            skin=SKIN_WARM, acc=P.CLOTH_RED,
                            outfit={'top': 'shirt', 'legs': 'shorts', 'sleeves': 1},
                            shoes=[P.CLOTH_RED[0], P.CLOTH_RED[1]])
    C['trainer_f'] = Person('trainer_f', 'bob', P.HAIR_BROWN, P.CLOTH_BLUE, P.WHITE[1:],
                            skin=SKIN_FAIR, acc=P.CLOTH_RED,
                            outfit={'top': 'shirt', 'legs': 'skirt', 'sleeves': 1},
                            details=[det_collar])
    auburn = [P.HAIR_BROWN[0], P.ROOF_ORANGE[0], P.ROOF_ORANGE[1]]
    C['rival'] = Person('rival', 'sporty', auburn, P.ROOF_TEAL[:3], P.CLOTH_DARK,
                        skin=SKIN_FAIR, acc=[P.ROOF_TEAL[1], P.WHITE[2], P.WHITE[3]],
                        outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_zip],
                        shoes=[P.WHITE[0], P.WHITE[2]])
    # ---- ART-C2 additions ----
    GOLD = [P.CLOTH_YELLOW[0], P.CLOTH_YELLOW[1], P.CLOTH_YELLOW[0]]
    TRACK = [P.WHITE[0], P.WHITE[2], P.WHITE[3]]
    C['yilong'] = Person('yilong', 'founder', [(40, 28, 32, 255), (68, 44, 44, 255), (104, 68, 58, 255)],
                         [P.CLOTH_DARK[1], P.CLOTH_DARK[2], P.ROOF_SLATE[2]], P.ROCK,
                         skin=SKIN_FAIR, acc2=[P.CLOTH_DARK[0], P.CLOTH_DARK[0]],
                         outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_bomber],
                         shoes=[P.WHITE[0], P.WHITE[2]])
    C['leader_rumelhart'] = Person('leader_rumelhart', 'short', [(104, 92, 88, 255), (146, 132, 122, 255), (192, 182, 170, 255)],
                                   P.CLOTH_YELLOW, P.TRUNK, skin=SKIN_WARM, adult=True,
                                   acc=P.CLOTH_RED, acc2=[P.WHITE[3], P.WHITE[3], P.WHITE[1]],
                                   outfit={'top': 'shirt', 'legs': 'pants'},
                                   details=[det_cardigan_open], shoes=[P.TRUNK[0], P.TRUNK[1]])
    C['leader_shannon'] = Person('leader_shannon', 'wavy', P.HAIR_GREY, [P.WHITE[0], P.WHITE[2], P.WHITE[3]], P.ROCK,
                                 skin=SKIN_FAIR, adult=True,
                                 acc=[P.CLOTH_GREEN[0], P.TREE[0], P.CLOTH_YELLOW[2]],
                                 acc2=[P.CLOTH_RED[1], P.CLOTH_RED[1]],
                                 outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 3},
                                 details=[det_waistcoat], shoes=[P.TRUNK[0], P.TRUNK[1]])
    C['overfit_m'] = Person('overfit_m', 'headband', P.HAIR_BROWN, TRACK, TRACK[1:],
                            skin=SKIN_TAN, adult=True, acc=GOLD, acc2=GOLD,
                            outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_track],
                            shoes=[P.CLOTH_YELLOW[0], P.WHITE[2]])
    C['overfit_f'] = Person('overfit_f', 'ponytail', auburn, TRACK, P.CLOTH_DARK,
                            skin=SKIN_FAIR, adult=True, acc=GOLD,
                            acc2=[P.CLOTH_YELLOW[1], P.WHITE[3], P.WHITE[1]],
                            outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_shorts, det_track],
                            shoes=[P.CLOTH_YELLOW[0], P.WHITE[2]])
    C['overfit_admin'] = Person('overfit_admin', 'swept', P.HAIR_BLOND, P.CLOTH_DARK, P.CLOTH_DARK,
                                skin=SKIN_FAIR, adult=True, acc=TRACK, acc2=GOLD,
                                outfit={'top': 'coat', 'legs': 'pants'}, details=[det_coat_trim],
                                shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[2]])
    C['norm'] = Person('norm', 'neat', [(84, 84, 96, 255), (140, 140, 152, 255), (204, 204, 212, 255)],
                       [P.ROOF_BLUE[2], P.ROOF_BLUE[3], P.SKY[2]], P.ROCK,
                       skin=SKIN_WARM, adult=True, acc=[P.CLOTH_BLUE[0], P.CLOTH_BLUE[0]], acc2=GOLD,
                       outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 3},
                       details=[det_tie_lanyard], shoes=[P.TRUNK[0], P.TRUNK[1]])
    # generic NPC variety (cameo / easter-egg NPCs used to share ten bodies)
    C['barista'] = Person('barista', 'ponytail', P.HAIR_BROWN, [P.WHITE[1], P.WHITE[2], P.WHITE[3]], P.CLOTH_DARK,
                          skin=SKIN_TAN, adult=True, acc=[P.WOOD[0], P.WOOD[1], P.WOOD[2]],
                          outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2},
                          details=[det_apron()], shoes=[P.TRUNK[0], P.TRUNK[1]])
    C['vc'] = Person('vc', 'neat', P.HAIR_BROWN, P.CLOTH_BLUE, [P.SAND[0], P.SAND[1]],
                     skin=SKIN_FAIR, adult=True, acc=[P.ROCK[0], P.ROCK[1], P.ROCK[2]],
                     outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_vest, det_collar],
                     shoes=[P.TRUNK[0], P.TRUNK[1]])
    C['founder'] = Person('founder', 'messy', P.HAIR_BLOND, P.CLOTH_DARK, P.CLOTH_BLUE,
                          skin=SKIN_WARM, adult=True, acc2=[P.WHITE[3], P.WHITE[3]],
                          outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_hoodie],
                          shoes=[P.WHITE[0], P.WHITE[2]])
    C['busker'] = Person('busker', 'founder', P.HAIR_BROWN, P.CLOTH_RED, P.CLOTH_BLUE,
                         skin=SKIN_TAN, adult=True, acc=[P.WOOD[0], P.WOOD[3], P.WOOD[4]],
                         outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 3},
                         details=[det_guitar], shoes=[P.TRUNK[0], P.TRUNK[1]])
    C['commuter'] = Person('commuter', 'short', P.HAIR_DARK, P.CLOTH_GREEN, P.CLOTH_DARK,
                           skin=SKIN_TAN, adult=True, acc=[P.SAND[0], P.SAND[1], P.SAND[2]],
                           outfit={'top': 'coat', 'legs': 'pants'}, details=[det_bag_strap],
                           shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['guard'] = Person('guard', 'cap', P.HAIR_DARK, [P.UI_FRAME[0], P.UI_FRAME[1], P.UI_FRAME[2]], P.CLOTH_DARK,
                        skin=SKIN_WARM, adult=True, acc=[P.UI_FRAME[0], P.UI_FRAME[1], P.UI_FRAME[2]],
                        acc2=GOLD, outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2},
                        details=[det_badge], shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    # ---- ART-C3: gym leaders 3-8, the Frontier Four, Turing, lab heads, gym archetypes ----
    SILVER = [(120, 120, 132, 255), (176, 176, 186, 255), (226, 226, 232, 255)]
    WHITEH = [(150, 150, 160, 255), (214, 214, 222, 255), (248, 248, 250, 255)]
    BLACKH = [(30, 24, 30, 255), (52, 40, 46, 255), (86, 68, 70, 255)]
    SANDY = [(140, 112, 80, 255), (184, 156, 112, 255), (220, 196, 150, 255)]
    LBROWN = [(112, 76, 50, 255), (150, 106, 70, 255), (196, 150, 100, 255)]
    TEALH = [(32, 92, 100, 255), (48, 136, 140, 255), (96, 188, 180, 255)]
    REDH = [(140, 50, 36, 255), (196, 84, 48, 255), (232, 128, 72, 255)]
    BURG = [(110, 34, 48, 255), (150, 48, 60, 255)]
    TWEED = [(84, 98, 52, 255), (116, 132, 70, 255), (150, 164, 96, 255)]
    NAVY = [(36, 44, 84, 255), (54, 66, 120, 255), (84, 100, 160, 255)]
    CRIMSON = [(130, 28, 40, 255), (176, 42, 52, 255), (214, 74, 76, 255)]
    TAN = [(150, 116, 72, 255), (190, 152, 100, 255), (220, 190, 140, 255)]
    BROWNT = [(96, 62, 40, 255), (132, 88, 56, 255), (168, 120, 80, 255)]
    ORANGE = [P.ROOF_ORANGE[0], P.ROOF_ORANGE[1], P.ROOF_ORANGE[2]]
    TEALC = [P.ROOF_TEAL[0], P.ROOF_TEAL[1], P.ROOF_TEAL[2]]
    GOLDS = [P.CLOTH_YELLOW[0], P.CLOTH_YELLOW[1]]
    BOOTS = [P.TRUNK[0], P.TRUNK[1]]
    C['leader_bengio'] = Person('leader_bengio', 'ponytail', SILVER, [(232, 222, 196, 255), (214, 202, 172, 255), (246, 240, 222, 255)],
                                P.CLOTH_DARK, skin=SKIN_FAIR, adult=True, acc=TWEED, acc2=BURG + [BURG[1]],
                                outfit={'top': 'coat', 'legs': 'pants'}, details=[det_scarf, det_glasses],
                                shoes=BOOTS)
    C['leader_ioffe'] = Person('leader_ioffe', 'short', BLACKH, [P.SKY[0], P.SKY[1], P.SKY[2]], [P.SAND[0], P.SAND[1]],
                               skin=SKIN_FAIR, adult=True, acc=[P.ROCK[0], P.ROCK[1], P.ROCK[2]],
                               outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2}, details=[det_vest],
                               shoes=BOOTS)
    C['leader_hinton'] = Person('leader_hinton', 'short', WHITEH, [P.CLOTH_RED[0], P.CLOTH_RED[1], P.CLOTH_RED[2]], NAVY,
                                skin=SKIN_FAIR, adult=True, acc=NAVY, acc2=[P.ROCK[1], P.ROCK[2], P.ROCK[2]],
                                outfit={'top': 'coat', 'legs': 'pants'}, details=[det_beard, det_scarf],
                                shoes=BOOTS)
    C['leader_vandenoord'] = Person('leader_vandenoord', 'founder', P.HAIR_BLOND, TEALC, P.CLOTH_BLUE,
                                    skin=SKIN_FAIR, adult=True, acc2=[P.CLOTH_DARK[0], P.METAL[1], P.METAL[2]],
                                    outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_hoodie, det_headphones],
                                    shoes=[ORANGE[0], ORANGE[1]])
    C['leader_vaswani'] = Person('leader_vaswani', 'short', BLACKH, [P.WHITE[1], P.WHITE[2], P.WHITE[3]], P.CLOTH_DARK,
                                 skin=SKIN_TAN, adult=True, acc=[P.CLOTH_GREEN[0], P.TREE[0], P.CLOTH_GREEN[1]],
                                 acc2=GOLDS + [GOLDS[1]], outfit={'top': 'coat', 'legs': 'pants'},
                                 details=[det_beard, det_scarf], shoes=BOOTS)
    C['leader_sennrich'] = Person('leader_sennrich', 'short', LBROWN, P.CLOTH_RED, P.ROCK,
                                  skin=SKIN_FAIR, adult=True, acc=BROWNT,
                                  outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2},
                                  details=[det_beard, det_apron()], shoes=BOOTS)
    C['league_radford'] = Person('league_radford', 'messy', LBROWN, [P.CLOTH_DARK[1], P.CLOTH_DARK[2], P.ROOF_SLATE[2]],
                                 P.CLOTH_DARK, skin=SKIN_FAIR, adult=True,
                                 acc=[P.ROOF_SLATE[0], P.ROOF_SLATE[1], P.ROOF_SLATE[2]],
                                 outfit={'top': 'coat', 'legs': 'pants'}, shoes=[P.WHITE[0], P.WHITE[2]])
    C['league_howard'] = Person('league_howard', 'short', SANDY, ORANGE, NAVY[:2],
                                skin=SKIN_WARM, adult=True, acc2=GLASSES,
                                outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_zip, det_glasses],
                                shoes=[P.WHITE[0], P.WHITE[2]])
    C['league_li'] = Person('league_li', 'long', BLACKH, [P.CLOTH_DARK[1], P.CLOTH_DARK[2], P.CLOTH_DARK[2]], P.CLOTH_DARK,
                            skin=SKIN_FAIR, adult=True, acc=CRIMSON,
                            outfit={'top': 'coat', 'legs': 'pants'}, shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['league_russell'] = Person('league_russell', 'neat', SILVER, NAVY, NAVY[:2],
                                 skin=SKIN_FAIR, adult=True, acc=[P.SKY[1], P.SKY[1]], acc2=GOLDS + [GOLDS[1]],
                                 outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_tie_lanyard],
                                 shoes=BOOTS)
    C['turing'] = Person('turing', 'neat', BLACKH, [(222, 210, 180, 255), (200, 186, 152, 255), (240, 232, 210, 255)],
                         [P.ROCK[0], P.ROCK[1]], skin=SKIN_FAIR, adult=True, acc=BROWNT,
                         outfit={'top': 'coat', 'legs': 'pants'}, shoes=BOOTS)
    # lab-head cameos: generic, distinct overworld bodies only (no portraits, no likenesses)
    C['labhead_a'] = Person('labhead_a', 'neat', P.HAIR_BROWN, NAVY, P.ROCK, skin=SKIN_FAIR, adult=True,
                            outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_collar], shoes=BOOTS)
    C['labhead_b'] = Person('labhead_b', 'short', BLACKH, [P.ROCK[0], P.ROCK[1], P.ROCK[2]], P.CLOTH_DARK,
                            skin=SKIN_WARM, adult=True, acc2=[P.WHITE[3], P.WHITE[3]],
                            outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_hoodie],
                            shoes=[P.WHITE[0], P.WHITE[2]])
    C['labhead_c'] = Person('labhead_c', 'swept', P.HAIR_GREY, [P.WHITE[1], P.WHITE[2], P.WHITE[3]], P.CLOTH_DARK,
                            skin=SKIN_TAN, adult=True, acc=[P.CLOTH_DARK[1], P.CLOTH_DARK[2], P.ROOF_SLATE[2]],
                            outfit={'top': 'coat', 'legs': 'pants'}, shoes=BOOTS)
    C['labhead_d'] = Person('labhead_d', 'messy', REDH, TEALC, P.CLOTH_BLUE, skin=SKIN_FAIR, adult=True,
                            acc2=GLASSES, outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 1},
                            details=[det_glasses], shoes=[P.WHITE[0], P.WHITE[2]])
    C['labhead_e'] = Person('labhead_e', 'ponytail', BLACKH, CRIMSON, P.CLOTH_DARK, skin=SKIN_DEEP, adult=True,
                            acc=[P.WHITE[1], P.WHITE[2], P.WHITE[3]], outfit={'top': 'coat', 'legs': 'pants'},
                            shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['labhead_f'] = Person('labhead_f', 'neat', P.HAIR_BLOND, [P.CLOTH_GREEN[0], P.CLOTH_GREEN[1], P.CLOTH_GREEN[2]],
                            [P.SAND[0], P.SAND[1]], skin=SKIN_FAIR, adult=True,
                            outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_zip], shoes=BOOTS)
    C['labhead_g'] = Person('labhead_g', 'founder', P.HAIR_DARK, [P.CLOTH_VIOLET[0], P.CLOTH_VIOLET[1], P.CLOTH_VIOLET[2]],
                            P.ROCK, skin=SKIN_TAN, adult=True, acc2=[P.CLOTH_DARK[0], P.CLOTH_DARK[0]],
                            outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_bomber],
                            shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    # gym-trainer archetypes (portraits: battle/<id>_front)
    C['ace_m'] = Person('ace_m', 'swept', TEALH, [P.WHITE[1], P.WHITE[2], P.WHITE[3]], [P.WHITE[1], P.WHITE[2]],
                        skin=SKIN_WARM, adult=True, acc=NAVY, acc2=GOLDS + [GOLDS[1]],
                        outfit={'top': 'coat', 'legs': 'pants'}, details=[det_coat_trim], shoes=NAVY[:2])
    C['ace_f'] = Person('ace_f', 'long', P.HAIR_BLOND, [P.WHITE[1], P.WHITE[2], P.WHITE[3]], NAVY[:2],
                        skin=SKIN_FAIR, adult=True, acc2=GOLDS + [GOLDS[1]],
                        outfit={'top': 'shirt', 'legs': 'skirt'}, details=[det_zip],
                        shoes=[P.WHITE[0], P.WHITE[2]])
    C['scholar'] = Person('scholar', 'neat', P.HAIR_BROWN, [P.WHITE[1], P.WHITE[2], P.WHITE[3]], P.TRUNK,
                          skin=SKIN_FAIR, adult=True, acc=[P.CLOTH_YELLOW[0], P.CLOTH_YELLOW[1], P.CLOTH_YELLOW[2]],
                          acc2=GLASSES, outfit={'top': 'shirt', 'legs': 'pants'},
                          details=[det_vest, det_glasses], shoes=BOOTS)
    C['engineer'] = Person('engineer', 'cap', P.HAIR_DARK, NAVY, [P.ROCK[0], P.ROCK[1]], skin=SKIN_DEEP, adult=True,
                           acc=[P.CLOTH_YELLOW[0], P.CLOTH_YELLOW[1], P.CLOTH_YELLOW[2]],
                           outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_hivis], shoes=BOOTS)
    C['kid_scientist'] = Person('kid_scientist', 'messy', REDH, [P.WHITE[1], P.WHITE[2], P.WHITE[3]], P.CLOTH_BLUE,
                                skin=SKIN_FAIR, acc2=[P.ROOF_SLATE[0], P.SKY[1], P.SKY[2]],
                                outfit={'top': 'shirt', 'legs': 'shorts'}, details=[det_goggles],
                                shoes=[P.CLOTH_RED[0], P.CLOTH_RED[1]])
    C['ninja_student'] = Person('ninja_student', 'spiky', BLACKH, NAVY, NAVY[:2], skin=SKIN_WARM,
                                acc=P.CLOTH_RED, outfit={'top': 'shirt', 'legs': 'pants'},
                                shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['hiker'] = Person('hiker', 'beanie', P.HAIR_BROWN, [P.CLOTH_GREEN[0], P.CLOTH_GREEN[1], P.CLOTH_GREEN[2]], BROWNT[:2],
                        skin=SKIN_WARM, adult=True, acc=P.CLOTH_RED,
                        outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_beard, det_backpack],
                        shoes=BOOTS)
    C['commuter_f'] = Person('commuter_f', 'bob_long', BLACKH, [P.CLOTH_VIOLET[1], P.CLOTH_VIOLET[2], P.CLOTH_VIOLET[2]],
                             P.CLOTH_DARK, skin=SKIN_FAIR, adult=True, acc=TAN,
                             outfit={'top': 'coat', 'legs': 'pants'}, details=[det_bag_strap],
                             shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    # ---- sprite pass (2026-11-29): townspeople. The maps used `man` 17 times and
    # `woman` 14 times; these give every generic NPC slot its own body, build,
    # hair and palette (tools/maps/*.py assign them).
    WH = [P.WHITE[1], P.WHITE[2], P.WHITE[3]]
    SLATE = [P.ROOF_SLATE[0], P.ROOF_SLATE[1], P.ROOF_SLATE[2]]
    LEATHER = [(30, 26, 34, 255), (54, 48, 60, 255), (88, 82, 98, 255)]
    SHADES = [(24, 22, 30, 255), (60, 58, 72, 255), (60, 58, 72, 255)]
    C['mover'] = Person('mover', 'cap', P.HAIR_BROWN, WH, NAVY[:2], skin=SKIN_TAN, adult=True, acc=ORANGE,
                        outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 1}, details=[det_overalls],
                        shoes=BOOTS, build='broad')
    C['grandma'] = Person('grandma', 'bun', SILVER, P.CLOTH_VIOLET, [P.ROCK[0], P.ROCK[1]], skin=SKIN_FAIR,
                          adult=True, stoop=True, outfit={'top': 'shirt', 'legs': 'dress'},
                          details=[det_collar], shoes=BOOTS, build='short')
    C['angler'] = Person('angler', 'sunhat', P.HAIR_GREY, TWEED, BROWNT[:2], skin=SKIN_WARM, adult=True,
                         acc=TAN, outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2},
                         details=[det_vest, det_beard], shoes=BOOTS, stoop=True)
    C['elder_b'] = Person('elder_b', 'cap', WHITEH, P.CLOTH_YELLOW, [P.ROCK[0], P.ROCK[1]], skin=SKIN_TAN,
                          adult=True, acc=BROWNT, outfit={'top': 'shirt', 'legs': 'pants'},
                          details=[det_collar], shoes=BOOTS, build='stout short')
    C['woman_b'] = Person('woman_b', 'bob', P.HAIR_BLOND, TEALC, [P.WHITE[1], P.WHITE[2]], skin=SKIN_FAIR,
                          adult=True, acc=TEALC, outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2},
                          shoes=[TEALC[0], TEALC[1]])
    C['woman_c'] = Person('woman_c', 'afro', BLACKH, P.CLOTH_YELLOW, P.CLOTH_YELLOW, skin=SKIN_DEEP,
                          adult=True, outfit={'top': 'shirt', 'legs': 'dress', 'sleeves': 1},
                          shoes=[P.CLOTH_RED[0], P.CLOTH_RED[1]])
    C['woman_d'] = Person('woman_d', 'wavy', auburn, WH, P.CLOTH_DARK, skin=SKIN_WARM, adult=True,
                          acc=[P.CLOTH_VIOLET[0], P.CLOTH_VIOLET[1], P.CLOTH_VIOLET[2]],
                          outfit={'top': 'coat', 'legs': 'pants'},
                          shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['woman_e'] = Person('woman_e', 'sunhat', P.HAIR_BROWN, [P.SKY[0], P.SKY[1], P.SKY[2]],
                          [P.WHITE[1], P.WHITE[2]], skin=SKIN_TAN, adult=True,
                          acc=[P.CLOTH_PINK[0], P.CLOTH_PINK[1], P.CLOTH_PINK[2]],
                          outfit={'top': 'shirt', 'legs': 'skirt', 'sleeves': 1}, details=[det_bag_strap],
                          shoes=[P.TRUNK[0], P.TRUNK[1]])
    C['man_b'] = Person('man_b', 'swept', LBROWN, NAVY, [P.SAND[0], P.SAND[1]], skin=SKIN_WARM, adult=True,
                        outfit={'top': 'shirt', 'legs': 'shorts', 'sleeves': 1}, details=[det_collar],
                        shoes=[P.WHITE[0], P.WHITE[2]], build='broad')
    C['man_c'] = Person('man_c', 'neat', P.HAIR_BLOND, P.CLOTH_RED, P.CLOTH_BLUE, skin=SKIN_FAIR, adult=True,
                        outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2}, details=[det_stripes],
                        shoes=[P.WHITE[0], P.WHITE[2]])
    C['man_d'] = Person('man_d', 'buzz', BLACKH, ORANGE, P.CLOTH_DARK, skin=SKIN_TAN, adult=True,
                        outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 2}, details=[det_beard],
                        shoes=BOOTS, build='stout')
    C['man_e'] = Person('man_e', 'afro', BLACKH, P.CLOTH_VIOLET, [P.ROCK[0], P.ROCK[1]], skin=SKIN_DEEP,
                        adult=True, acc=TAN, outfit={'top': 'shirt', 'legs': 'pants'},
                        details=[det_bag_strap], shoes=[P.WHITE[0], P.WHITE[2]])
    C['jogger'] = Person('jogger', 'headband', REDH, TEALC, P.CLOTH_DARK, skin=SKIN_FAIR, adult=True,
                         acc=WH, outfit={'top': 'shirt', 'legs': 'shorts', 'sleeves': 0},
                         shoes=[ORANGE[0], ORANGE[1]])
    C['girl_b'] = Person('girl_b', 'bob', BLACKH, P.CLOTH_YELLOW, P.CLOTH_YELLOW, skin=SKIN_TAN,
                         acc=P.CLOTH_RED, outfit={'top': 'shirt', 'legs': 'dress', 'sleeves': 1},
                         shoes=[P.CLOTH_RED[0], P.CLOTH_RED[1]])
    C['girl_c'] = Person('girl_c', 'ponytail', REDH, WH, P.CLOTH_BLUE, skin=SKIN_FAIR,
                         outfit={'top': 'shirt', 'legs': 'pants', 'sleeves': 1}, details=[det_overalls],
                         shoes=[P.CLOTH_YELLOW[0], P.CLOTH_YELLOW[1]])
    C['boy_b'] = Person('boy_b', 'spiky', BLACKH, P.CLOTH_GREEN, [P.ROCK[0], P.ROCK[1]], skin=SKIN_DEEP,
                        acc=P.CLOTH_GREEN, outfit={'top': 'shirt', 'legs': 'shorts', 'sleeves': 1},
                        shoes=[P.WHITE[0], P.WHITE[2]])
    C['boy_c'] = Person('boy_c', 'neat', P.HAIR_BLOND, [P.SKY[0], P.SKY[1], P.SKY[2]], NAVY[:2], skin=SKIN_FAIR,
                        acc=P.CLOTH_RED, outfit={'top': 'shirt', 'legs': 'shorts', 'sleeves': 1},
                        details=[det_stripes, det_backpack], shoes=[P.CLOTH_RED[0], P.CLOTH_RED[1]])
    C['techie_b'] = Person('techie_b', 'founder', LBROWN, [P.ROCK[0], P.ROCK[1], P.ROCK[2]], P.CLOTH_DARK,
                           skin=SKIN_FAIR, adult=True, acc2=GLASSES,
                           outfit={'top': 'shirt', 'legs': 'pants'}, details=[det_hoodie, det_glasses],
                           shoes=[ORANGE[0], ORANGE[1]])
    C['techie_f'] = Person('techie_f', 'ponytail', BLACKH, NAVY, [P.ROCK[0], P.ROCK[1]], skin=SKIN_TAN,
                           adult=True, acc2=GLASSES, outfit={'top': 'shirt', 'legs': 'pants'},
                           details=[det_hoodie, det_glasses], shoes=[P.WHITE[0], P.WHITE[2]])
    C['intern'] = Person('intern', 'bun', LBROWN, WH, NAVY[:2], skin=SKIN_FAIR, adult=True,
                         acc=[TEALC[0], TEALC[1]], acc2=GOLD,
                         outfit={'top': 'shirt', 'legs': 'skirt', 'sleeves': 2}, details=[det_tie_lanyard],
                         shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['stealth'] = Person('stealth', 'hood', BLACKH, SLATE, P.CLOTH_DARK, skin=SKIN_FAIR, adult=True,
                          acc=SLATE, acc2=SHADES, outfit={'top': 'shirt', 'legs': 'pants'},
                          details=[det_shades], shoes=[P.WHITE[0], P.WHITE[2]])
    C['jacket'] = Person('jacket', 'short', SILVER, LEATHER, P.CLOTH_DARK, skin=SKIN_WARM, adult=True,
                         acc=[P.WHITE[2], P.WHITE[3], P.WHITE[3]], outfit={'top': 'shirt', 'legs': 'pants'},
                         details=[det_zip], shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[1]])
    C['coach'] = Person('coach', 'cap', P.HAIR_BROWN, CRIMSON, [P.ROCK[0], P.ROCK[1]], skin=SKIN_WARM,
                        adult=True, acc=CRIMSON, outfit={'top': 'shirt', 'legs': 'pants'},
                        details=[det_zip], shoes=[P.WHITE[0], P.WHITE[2]], build='broad')
    return C


def build():
    out = {}
    cast = define()
    for cid, ch in cast.items():
        sh = ch.sheet()
        save(sh, SPRITES, 'chars', cid + '.png')
        out[cid] = sh
    import mascot
    ms = mascot.sheet()
    save(ms, SPRITES, 'chars', 'proxy.png')
    out['proxy'] = ms
    rs = cast['player'].sheet(run=True)
    save(rs, SPRITES, 'chars', 'player_run.png')
    out['player_run'] = rs
    return out


if __name__ == '__main__':
    build()
