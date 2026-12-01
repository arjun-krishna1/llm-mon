"""Overworld / battle effect sprites -> sprites/fx/*.png

emote_exclaim 16x16, grass_rustle 64x16 (4 frames), grass_overlay 16x16,
item_ball 16x16, shadow 16x8, orb_throw 64x16 (Prompt Orb: closed, tilt-left,
tilt-right, open), truck ~48x40, satchel 16x16.
"""
import json
import math
import os

from PIL import Image
import numpy as np

from common import P, OUT, ROOT, SPRITES, new, save, put, rect, hline, vline, outline, grid_to_image
import battle as B

TG = P.TALL_GRASS


def emote_exclaim():
    rows = [
        '................',
        '...oooooooooo...',
        '..owwwwwwwwwwo..',
        '.owwwwwrrwwwwwo.',
        '.owwwwrRRrwwwwo.',
        '.owwwwrRRrwwwwo.',
        '.owwwwwrRrwwwwo.',
        '.owwwwwrRwwwwwo.',
        '.owwwwwwwwwwwso.',
        '.owwwwwrRwwwwso.',
        '.owwwwwrrwwwsso.',
        '..ossssssssssO..',
        '...ooooo.sooo...',
        '........oso.....',
        '.........oo.....',
        '................',
    ]
    cm = {'o': OUT, 'O': OUT, 'w': P.WHITE[3], 's': P.WHITE[1], 'r': P.CLOTH_RED[1], 'R': P.CLOTH_RED[0]}
    return grid_to_image(rows, cm)


BUBBLE = [
    '................',
    '...oooooooooo...',
    '..owwwwwwwwwwo..',
    '.owwwwwwwwwwwwo.',
    '.owwwwwwwwwwwwo.',
    '.owwwwwwwwwwwwo.',
    '.owwwwwwwwwwwwo.',
    '.owwwwwwwwwwwwo.',
    '.owwwwwwwwwwwso.',
    '.owwwwwwwwwwwso.',
    '.owwwwwwwwwwsso.',
    '..ossssssssssO..',
    '...ooooo.sooo...',
    '........oso.....',
    '.........oo.....',
    '................',
]


def emote(glyph, ox, oy, cols):
    """Speech bubble (same as emote_exclaim) with a glyph inside."""
    cm = {'o': OUT, 'O': OUT, 'w': P.WHITE[3], 's': P.WHITE[1]}
    im = grid_to_image(BUBBLE, cm)
    for y, row in enumerate(glyph):
        for x, ch in enumerate(row):
            if ch in cols:
                put(im, ox + x, oy + y, cols[ch])
    return im


def emote_question():
    g = ['.rrrr.',
         'rRrrRr',
         '....Rr',
         '...rR.',
         '..rR..',
         '......',
         '..rR..']
    return emote(g, 5, 3, {'r': P.ROOF_BLUE[2], 'R': P.ROOF_BLUE[0]})


def emote_heart():
    g = ['.rr.rr.',
         'rwrrrrR',
         'rrrrrrR',
         '.rrrrR.',
         '..rrR..',
         '...R...']
    return emote(g, 4, 3, {'r': P.CLOTH_PINK[1], 'R': P.CLOTH_PINK[0], 'w': P.WHITE[3]})


def emote_dots():
    g = ['..........',
         '..........',
         'rR..rR..rR',
         'RR..RR..RR']
    return emote(g, 3, 4, {'r': P.UI_FRAME[1], 'R': P.UI_FRAME[0]})


def emote_music():
    g = ['...RRRR',
         '...RrrR',
         '...R..R',
         '...R..R',
         '.rRR.rR',
         'rRRRrRR',
         '.RR..R.']
    return emote(g, 4, 3, {'r': P.ROOF_VIOLET[2], 'R': P.ROOF_VIOLET[0]})


def _blade(im, x, y0, h, lean, cols):
    """One grass blade from (x, y0) upwards h px, leaning by `lean` px at the tip."""
    for i in range(h):
        t = i / max(1, h - 1)
        xx = x + round(lean * t * t)
        put(im, xx, y0 - i, cols[0] if i == 0 else cols[1] if t < 0.6 else cols[2])


BLADES = [(0, 7, 0), (1, 9, 1), (3, 8, -1), (4, 10, 0), (6, 8, 1), (7, 10, -1), (9, 9, 0),
          (10, 10, 1), (12, 8, -1), (13, 9, 0), (15, 7, -1), (2, 6, 0), (5, 6, 0), (8, 6, 0),
          (11, 6, 0), (14, 6, 0)]


def _clump(im, spread=0, squash=0, base_y=15):
    """Tall-grass clump: back blades dark, front blades light, dark base."""
    for i, (x, h, lean) in enumerate(BLADES):
        side = -1 if x < 7 else 1 if x > 8 else 0
        front = i >= 11
        cols = (TG[0], TG[1], TG[2]) if not front else (TG[1], TG[2], TG[3])
        _blade(im, x, base_y, h - squash, lean + side * spread, cols)
    hline(im, 0, 15, base_y, TG[0])


def grass_overlay():
    """Front blades of tall grass that cover a standing character's feet."""
    ext = os.path.join(ROOT, 'public', 'assets', 'game', 'tilesets')
    cat = os.path.join(ext, 'exterior.catalog.json')
    if os.path.exists(cat):
        try:
            c = json.load(open(cat))
            tid = next((v for k, v in c['tiles'].items() if k.startswith('tall_grass')), None)
            if tid is not None:
                ts = Image.open(os.path.join(ext, 'exterior.png')).convert('RGBA')
                cols = ts.width // 16
                tile = ts.crop(((tid % cols) * 16, (tid // cols) * 16, (tid % cols) * 16 + 16, (tid // cols) * 16 + 16))
                im = new(16, 16)
                im.paste(tile.crop((0, 9, 16, 16)), (0, 9))
                return im
        except Exception:
            pass
    im = new(16, 16)
    for i, (x, h, lean) in enumerate(BLADES[11:] + BLADES[:11]):
        hh = min(h, 6)
        cols = (TG[1], TG[2], TG[3]) if i % 2 else (TG[0], TG[1], TG[2])
        _blade(im, x, 15, hh, lean, cols)
    hline(im, 0, 15, 15, TG[0])
    return im


def grass_rustle():
    """4 frames: blades part outward and two leaf bits flick up then fall."""
    sheet = new(64, 16)
    for f in range(4):
        im = new(16, 16)
        _clump(im, spread=[0, 2, 3, 1][f], squash=[0, 2, 1, 0][f])
        if f:
            dy = [0, 4, 7, 5][f]
            for lx, ly, c in ((4 - f, 9 - dy, TG[3]), (11 + f, 8 - dy, TG[2])):
                put(im, lx, ly, OUT)
                put(im, lx + 1, ly, c)
                put(im, lx, ly + 1, c) if f == 2 else None
        sheet.paste(im, (f * 16, 0))
    return sheet


def shadow():
    im = new(16, 8)
    c = P.SHADOW
    for y in range(8):
        for x in range(16):
            dx, dy = (x - 7.5) / 6.5, (y - 3.5) / 2.6
            if dx * dx + dy * dy <= 1:
                put(im, x, y, c)
    return im


# ------------------------------------------------------------- Prompt Orb --
# An original capture device: a faceted crystal orb, amber upper dome, teal
# lower dome, a steel equator ring with a small teal "prompt" gem.
ORB = [
    '................',
    '.....oooooo.....',
    '...ooWyyyaAoo...',
    '..oWyyyyyaaaAo..',
    '..oyyyyyaaaaAo..',
    '.oyyyyyaaaaaAAo.',
    '.oaaaaaaaaAAAAo.',
    '.oRRRRRRRRRRRRo.',
    '.orrrrrgGrrrrRo.',
    '.oRRRRRRRRRRRRo.',
    '.ottttttTTTTTDo.',
    '..otttttTTTTDo..',
    '..oTttttTTTDDo..',
    '...ooTTTTTDoo...',
    '.....oooooo.....',
    '................',
]
ORB_CM = {
    'o': OUT, 'W': P.WHITE[3], 'y': P.CLOTH_YELLOW[2], 'a': P.CLOTH_YELLOW[1], 'A': P.ROOF_ORANGE[1],
    'R': P.METAL[1], 'r': P.METAL[3], 'g': P.ROOF_TEAL[3], 'G': P.ROOF_TEAL[1],
    't': P.ROOF_TEAL[2], 'T': P.ROOF_TEAL[1], 'D': P.ROOF_TEAL[0],
}


def orb_closed():
    return grid_to_image(ORB, ORB_CM)


def orb_tilt(deg):
    big = orb_closed().resize((64, 64), Image.NEAREST).rotate(deg, resample=Image.NEAREST, center=(31.5, 33))
    sm = big.resize((16, 16), Image.NEAREST)
    return sm


def orb_open():
    im = new(16, 16)
    base = orb_closed()
    # lower half + ring stays
    im.alpha_composite(base.crop((0, 7, 16, 16)), (0, 7))
    # glowing mouth
    glow = ['..oWWWWWWWWo....', '.oWWyyyyyyWWo...']
    for i, row in enumerate(['..ycWWWWWWcy....'[:16], '.yWWWWWWWWWWy...'[:16]]):
        pass
    for x in range(2, 14):
        put(im, x, 6, P.CLOTH_YELLOW[2] if x in (2, 13) else P.WHITE[3])
    for x in range(4, 12):
        put(im, x, 5, P.CLOTH_YELLOW[2])
    # lid lifted 4px and tipped back
    lid = base.crop((0, 0, 16, 7))
    im.alpha_composite(lid.crop((0, 1, 16, 7)), (0, -2))
    # light rays
    for x, y in ((1, 3), (14, 3), (7, 0), (8, 0)):
        put(im, x, y, P.CLOTH_YELLOW[2])
    return im


def orb_throw():
    sheet = new(64, 16)
    for i, f in enumerate((orb_closed(), orb_tilt(24), orb_tilt(-24), orb_open())):
        sheet.paste(f, (i * 16, 0))
    return sheet


ORB_SMALL = [
    '...oooooo...',
    '..oWyyyaAo..',
    '.oyyyyaaaAo.',
    '.oaaaaaaAAo.',
    '.oRRRRRRRRo.',
    '.orrrgGrrRo.',
    '.ottttTTTDo.',
    '..otttTTDo..',
    '...oooooo...',
]


def item_ball():
    """Ground item: a small Prompt Orb resting on the ground with a shadow."""
    im = new(16, 16)
    sh = shadow().resize((12, 6), Image.NEAREST)
    im.alpha_composite(sh, (2, 10))
    o = orb_closed().resize((12, 12), Image.NEAREST)
    o = grid_to_image(ORB_SMALL, ORB_CM)
    im.alpha_composite(o, (2, 3))
    return im


# ---------------------------------------------------- generated props -----

def truck():
    p = B.raw('spr_truck')
    if not p:
        return new(48, 40)
    from gen.pixelize import pixelize
    spr = pixelize(p, width=48, height=40, colors=20, snap=True)
    im = new(48, 40)
    im.alpha_composite(spr, ((48 - spr.width) // 2, 40 - spr.height))
    _truck_livery(im)
    return im


def _truck_livery(im):
    """The generated lettering is illegible at 48px: repaint the cargo side
    panel plain cream and add a sheared 'MM' (Mythos Movers) mark + diamond."""
    px = im.load()
    top = lambda x: 17 - (x - 24) / 3.0
    bot = lambda x: 28.7 - (x - 24) / 3.0
    cream = P.WALL_CREAM[2]
    for x in range(25, 44):
        for y in range(int(top(x)) + 2, int(bot(x)) - 1):
            r, g, b, a = px[x, y]
            if a and (r + g + b) < 560:
                px[x, y] = cream
    from font import text3
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if abs(dx) + abs(dy) <= 2:
                px[29 + dx, 21 + dy] = P.ROOF_ORANGE[0] if abs(dx) + abs(dy) == 2 else P.CLOTH_YELLOW[1]
    text3(im, 33, 16, 'MM', P.ROOF_ORANGE[0], shadow=P.WALL_CREAM[0])


SATCHEL = [
    '................',
    '................',
    '......oooo......',
    '.....o....o.....',
    '..oooooooooooo..',
    '.oLLLLLLLLLLLLo.',
    '.oLMMMMMMMMMMMo.',
    '.oMMMMMMMMMMMDo.',
    '.oMMMMMyyMMMMDo.',
    '.oDDDDDyYDDDDDo.',
    '.oMMMMMMMMMMMMo.',
    '.oLMMMMMMMMMMDo.',
    '.oMMMMMMMMMMDDo.',
    '..oDDDDDDDDDDo..',
    '...oooooooooo...',
    '................',
]


def satchel():
    """The professor's leather satchel lying on the ground (hand-drawn)."""
    cm = {'o': OUT, 'L': P.WOOD[3], 'M': P.WOOD[2], 'D': P.WOOD[1],
          'y': P.CLOTH_YELLOW[2], 'Y': P.CLOTH_YELLOW[0]}
    im = grid_to_image(SATCHEL, cm)
    # strap loop in a darker leather
    for x, y in ((6, 2), (7, 2), (8, 2), (9, 2), (5, 3), (10, 3)):
        put(im, x, y, P.WOOD[0])
    # amber orb glints peeking from under the flap
    put(im, 4, 4, P.CLOTH_YELLOW[1])
    put(im, 11, 4, P.ROOF_TEAL[2])
    # soft ground shadow
    for x in range(3, 13):
        if im.getpixel((x, 15))[3] == 0:
            put(im, x, 15, P.SHADOW)
    return im


def overhaul2(im, shadow_ok=False):
    """Sprite overhaul 2 (SPR-C2): coloured 1px outline (a dark, cooler tone of the
    material it borders, clean2.recolor_outline) instead of the one near-black OUT, and
    hard alpha (the soft ground shadow under small props is dropped: GBA field items sit
    on the tile without one). `shadow_ok` keeps the semi-transparent pixels (fx/shadow)."""
    import clean2
    if not shadow_ok:
        im = clean2.hard_alpha(im, thresh=200)
    return clean2.recolor_outline(im)


def build():
    _build()
    import os
    from PIL import Image as _I
    for f in ('emote_exclaim', 'emote_question', 'emote_heart', 'emote_dots', 'emote_music',
              'item_ball', 'satchel', 'orb_throw', 'orb_big'):
        p = os.path.join(SPRITES, 'fx', f + '.png')
        if os.path.exists(p):
            overhaul2(_I.open(p).convert('RGBA')).save(p)


def _build():
    save(emote_exclaim(), SPRITES, 'fx', 'emote_exclaim.png')
    save(emote_question(), SPRITES, 'fx', 'emote_question.png')
    save(emote_heart(), SPRITES, 'fx', 'emote_heart.png')
    save(emote_dots(), SPRITES, 'fx', 'emote_dots.png')
    save(emote_music(), SPRITES, 'fx', 'emote_music.png')
    save(grass_rustle(), SPRITES, 'fx', 'grass_rustle.png')
    save(grass_overlay(), SPRITES, 'fx', 'grass_overlay.png')
    save(item_ball2(), SPRITES, 'fx', 'item_ball.png')
    save(shadow(), SPRITES, 'fx', 'shadow.png')
    save(orb_throw2(), SPRITES, 'fx', 'orb_throw.png')
    save(orb_big2(32), SPRITES, 'fx', 'orb_big.png')
    save(truck(), SPRITES, 'fx', 'truck.png')
    save(satchel(), SPRITES, 'fx', 'satchel.png')



# ------------------------------------------------------------- big orb ----
def orb_big_closed(size=24):
    """24px Prompt Orb, pixel-designed with explicit facet regions so it
    matches the 16px orb: amber cut-crystal dome, steel ring + teal gem,
    teal cut-crystal lower dome. Light from the top-left."""
    S = size
    c = (S - 1) / 2
    R = S / 2 - 1.6
    k = S / 24.0
    im = new(S, S)
    ring0, ring1 = round(c - 1.5 * k), round(c + 1.5 * k)   # ring rows
    Y = {'W': P.WHITE[3], 'y': P.CLOTH_YELLOW[2], 'a': P.CLOTH_YELLOW[1],
         'Y': P.CLOTH_YELLOW[0], 'A': P.ROOF_ORANGE[1], 'Z': P.ROOF_ORANGE[0],
         'S': P.ROOF_TEAL[3], 't': P.ROOF_TEAL[2], 'T': P.ROOF_TEAL[1], 'D': P.ROOF_TEAL[0],
         'r': P.METAL[3], 'R': P.METAL[2], 'k': P.METAL[1], 'K': P.METAL[0],
         'g': P.ROOF_TEAL[3], 'G': P.ROOF_TEAL[1]}
    for y in range(S):
        for x in range(S):
            dx, dy = x - c, y - c
            if dx * dx + dy * dy > R * R:
                continue
            X, Yy = dx / k, dy / k   # normalised to the 24px design
            if ring0 <= y <= ring1:
                row = y - ring0
                ch = 'r' if row == 0 else 'R' if row == 1 else 'k' if row == 2 else 'K'
                if X > 6:
                    ch = {'r': 'R', 'R': 'k', 'k': 'K', 'K': 'K'}[ch]
                # gem: small diamond centred on the ring
                if abs(X + 0.5) + abs(y - (ring0 + ring1) / 2) / k * 1.4 <= 2.2:
                    ch = 'g' if (X < 0 and y <= (ring0 + ring1) / 2) else 'G'
            elif y < ring0:
                # amber dome facets
                if X + 0.9 * Yy < -6:
                    ch = 'y'
                elif X < -0.5 + Yy * 0.25 and Yy < -4:
                    ch = 'y'
                elif X < 5.5 + Yy * 0.15:
                    ch = 'a'
                else:
                    ch = 'A'
                if y == ring0 - 1:
                    ch = 'Y' if X < 5 else 'Z'
                # facet seams
                if abs((X + 0.9 * Yy) + 6) < 0.6 and Yy < -1:
                    ch = 'Y'
                if abs(X - (5.5 + Yy * 0.15)) < 0.5:
                    ch = 'Y'
            else:
                # teal dome facets
                if X + 0.6 * (Yy - 2) < -4:
                    ch = 't'
                elif X < 4.5 - (Yy - 2) * 0.3:
                    ch = 'T'
                else:
                    ch = 'D'
                if Yy > R / k - 2.5:
                    ch = 'D' if X > -5 else 'T'
                if abs(X - (4.5 - (Yy - 2) * 0.3)) < 0.5:
                    ch = 'D'
                if y == ring1 + 1 and X < -2:
                    ch = 'S'
            put(im, x, y, Y[ch])
    im = outline(im)
    # prompt gem: bold diamond on the ring with its own outline
    gy = (ring0 + ring1) / 2
    gr = 2 if S < 30 else 3
    gx = c - 0.5
    for y in range(S):
        for x in range(S):
            d = abs(x - gx) + abs(y - gy)
            if d <= gr + 1.0 and d > gr:
                put(im, x, y, OUT)
            elif d <= gr:
                put(im, x, y, Y['g'] if (x < gx and y < gy) else Y['S'] if d < 1 else Y['G'])
    # sparkles on the upper-left facet
    for px_, py_ in ((round(c - 5 * k), round(c - 6 * k)), (round(c - 4 * k), round(c - 6 * k)),
                     (round(c - 5 * k), round(c - 5 * k)), (round(c - 2 * k), round(c - 8 * k))):
        put(im, px_, py_, Y['W'])
    return im


def orb_big_tilt(deg, size=24):
    big = orb_big_closed(size).resize((size * 4, size * 4), Image.NEAREST)
    big = big.rotate(deg, resample=Image.NEAREST, center=(size * 2 - 0.5, size * 2 + 2))
    return big.resize((size, size), Image.NEAREST)


def orb_big_open(size=24):
    base = orb_big_closed(size)
    c = (size - 1) / 2
    k = size / 24.0
    ring0 = round(c - 1.5 * k)
    im = new(size, size)
    im.alpha_composite(base.crop((0, ring0, size, size)), (0, ring0))
    # glowing mouth just above the ring
    for x in range(size):
        if base.getpixel((x, ring0))[3]:
            put(im, x, ring0 - 1, P.CLOTH_YELLOW[2])
    for x in range(round(c - 6 * k), round(c + 7 * k)):
        put(im, x, ring0 - 2, P.WHITE[3] if abs(x - c) < 4 * k else P.CLOTH_YELLOW[2])
        put(im, x, ring0 - 1, P.WHITE[3] if abs(x - c) < 5 * k else P.CLOTH_YELLOW[2])
    # lid: upper dome lifted and tipped back
    lift = round(4 * k)
    lid = new(size, size)
    lid.paste(base.crop((0, 0, size, ring0 - 1)), (0, lift))   # drop original seam row
    lid = outline(Image.fromarray(np.array(lid)))
    lid = lid.rotate(-10, resample=Image.NEAREST, center=(2, ring0))  # hinged at the back
    im.alpha_composite(lid, (0, -2 * lift))
    # light rays
    for i in range(3):
        put(im, round(c - 8 * k) - i, ring0 - 3 - i, P.CLOTH_YELLOW[2])
        put(im, round(c + 8 * k) + i, ring0 - 3 - i, P.CLOTH_YELLOW[2])
    return im


def orb_big(size=24):
    sheet = new(size * 4, size)
    for i, f in enumerate((orb_big_closed(size), orb_big_tilt(22, size), orb_big_tilt(-22, size),
                           orb_big_open(size))):
        sheet.paste(f, (i * size, 0))
    return sheet


if __name__ == '__main__':
    build()


# ------------------------------------------------ sprite overhaul 2, round 3 ----
# The Prompt Orb is the game's own design everywhere (bag icon, ground item, throw, catch):
# a glowing teal crystal sphere inside a tilted gold orbit ring with a spark (items.orb).
# The old two-halves + band + centre gem ball read as the classic capture-ball pattern.

def _orb_frames(size):
    import items
    from PIL import Image as _I
    k = size / 16.0
    closed = items.orb(items.TEAL, size=size, r=size * 0.34)
    tilt_a = items.orb(items.TEAL, size=size, r=size * 0.34, tilt=-0.15)
    tilt_b = items.orb(items.TEAL, size=size, r=size * 0.34, tilt=-0.85)
    opened = items.orb(items.TEAL, size=size, r=size * 0.34, ring_open=0.55, star=False)
    # open: the core flares (a bright burst over the sphere)
    px = opened.load()
    c = size / 2
    for y in range(size):
        for x in range(size):
            d = ((x + 0.5 - c) ** 2 + (y + 0.5 - c) ** 2) ** 0.5
            if d < size * 0.2:
                px[x, y] = (255, 255, 236, 255) if d < size * 0.11 else (200, 250, 236, 255)
    for i in range(4):   # four light rays
        for t in range(int(3 * k), int(6 * k)):
            for dx, dy in ((t, 0), (-t, 0), (0, t), (0, -t)):
                xx, yy = int(c + dx), int(c + dy)
                if 0 <= xx < size and 0 <= yy < size and not px[xx, yy][3]:
                    px[xx, yy] = (255, 236, 140, 255)
    return [items.outline(f) if size == 16 else f for f in (closed, tilt_a, tilt_b, opened)]


def orb_throw2():
    sheet = new(64, 16)
    for i, f in enumerate(_orb_frames(16)):
        sheet.paste(f, (i * 16, 0))
    return sheet


def orb_big2(size=32):
    sheet = new(size * 4, size)
    for i, f in enumerate(_orb_frames(size)):
        sheet.paste(f, (i * size, 0))
    return sheet


def item_ball2():
    """Ground item: the orb lying on the tile (no shadow)."""
    import items
    im = new(16, 16)
    o = items.outline(items.orb(items.TEAL, size=16, r=4.6, star=False))
    im.alpha_composite(o, (0, 2))
    return im
