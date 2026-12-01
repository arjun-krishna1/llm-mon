"""The overworld cast on the v2 construction standard (folk.py + folk_hair.py).

Outfit details are small draw functions: fn(gr, geo, d, f, ctx) with d in
down / up / left (right is the mirrored left). `layer` = 'head' draws on the
head before it bobs, 'body' before the head, 'top' (default) after everything.
Named characters follow their battle portraits (battle/<id>_front.png): same
hair, glasses, outfit colours. Real people are drawn by role and outfit only.
"""
from folk import Person, _c
from common import P
import folk_hair  # noqa: F401  (registers the hair styles)


def L(layer):
    def deco(fn):
        fn.layer = layer
        return fn
    return deco


def _x0(geo):
    return geo.tx0


def _x1(geo):
    return geo.tx1


# ------------------------------------------------------------------ head ----
@L('head')
def glasses(gr, geo, d, f, ctx):
    """Thin rims either side of each eye and a bridge; the pupils stay dark."""
    y = geo.F + 4
    if d == 'down':
        for x in (4, 6, 9, 11):
            gr.set(x, y, 'acc2', 2)
        gr.set(7, y, 'acc2', 1); gr.set(8, y, 'acc2', 1)
        gr.set(4, y + 1, 'acc2', 1); gr.set(11, y + 1, 'acc2', 1)
    elif d == 'up':
        gr.set(3, y, 'acc2', 0); gr.set(12, y, 'acc2', 0)
    else:
        gr.set(3, y, 'acc2', 0); gr.set(5, y, 'acc2', 0)
        gr.set(3, y + 1, 'glass', 2); gr.set(5, y + 1, 'acc2', 0)
        for x in (6, 7):
            p = gr.get(x, y)
            if p and p[0] == 'skin':
                gr.set(x, y, 'acc2', 0)


@L('head')
def shades(gr, geo, d, f, ctx):
    y = geo.F + 4
    if d == 'down':
        gr.hl(4, 11, y, 'acc2', -1)
        gr.hl(4, 6, y + 1, 'acc2', 0); gr.hl(9, 11, y + 1, 'acc2', 0)
        gr.set(4, y, 'acc2', 2); gr.set(9, y, 'acc2', 2)
    elif d == 'up':
        gr.set(3, y, 'acc2', -1); gr.set(12, y, 'acc2', -1)
    else:
        gr.hl(2, 7, y, 'acc2', -1)
        gr.hl(2, 4, y + 1, 'acc2', 0)


@L('head')
def beard(gr, geo, d, f, ctx):
    """Trimmed to the jaw: sideburns, a moustache either side of the mouth,
    the chin; the mouth stays open."""
    F = geo.F
    if d == 'down':
        gr.set(3, F + 5, 'hair', 1); gr.set(12, F + 5, 'hair', 0)
        gr.hl(4, 6, F + 6, 'hair', 1); gr.hl(9, 11, F + 6, 'hair', 0)
        gr.hl(5, 10, F + 7, 'hair', 1); gr.hl(9, 10, F + 7, 'hair', 0)
        gr.set(7, F + 6, 'skin', -1); gr.set(8, F + 6, 'skin', -1)
        gr.hl(6, 9, F + 8, 'hair', 0)
    elif d == 'left':
        gr.hl(3, 8, F + 6, 'hair', 1)
        gr.hl(4, 8, F + 7, 'hair', 1)
        gr.hl(5, 7, F + 8, 'hair', 0)
        gr.set(4, F + 6, 'skin', -1)


@L('head')
def moustache(gr, geo, d, f, ctx):
    F = geo.F
    if d == 'down':
        gr.hl(6, 9, F + 6, 'hair', 0)
        gr.set(6, F + 6, 'hair', 1)
    elif d == 'left':
        gr.hl(3, 4, F + 6, 'hair', 0)


@L('head')
def goggles(gr, geo, d, f, ctx):
    y = geo.F + 1
    if d == 'down':
        gr.hl(2, 13, y, 'acc2', 0)
        for x0 in (4, 9):
            gr.hl(x0, x0 + 2, y - 1, 'acc2', -1)
            gr.hl(x0, x0 + 2, y, 'glass', 1)
            gr.set(x0, y, 'glass', 2)
            gr.hl(x0, x0 + 2, y + 1, 'acc2', -1)
    elif d == 'up':
        gr.hl(2, 13, y, 'acc2', 0)
    else:
        gr.hl(2, 12, y, 'acc2', 0)
        gr.hl(2, 4, y - 1, 'acc2', -1); gr.hl(2, 4, y, 'glass', 1); gr.hl(2, 4, y + 1, 'acc2', -1)


@L('head')
def nurse_cap(gr, geo, d, f, ctx):
    y = geo.T
    if d in ('down', 'up'):
        gr.hl(5, 10, y, 'white', 1); gr.hl(4, 11, y + 1, 'white', 1)
        gr.set(11, y + 1, 'white', 0); gr.set(10, y, 'white', 0)
        if d == 'down':
            gr.set(7, y, 'acc2', 1); gr.set(8, y, 'acc2', 1)
    else:
        gr.hl(5, 10, y, 'white', 1); gr.hl(4, 10, y + 1, 'white', 1); gr.set(10, y + 1, 'white', 0)


@L('head')
def blush(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(4, geo.F + 5, 'blush', 1); gr.set(11, geo.F + 5, 'blush', 1)
    elif d == 'left':
        gr.set(5, geo.F + 5, 'blush', 1)


@L('head')
def earrings(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(3, geo.F + 5, 'acc2', 2); gr.set(12, geo.F + 5, 'acc2', 1)
    elif d == 'left':
        gr.set(8, geo.F + 6, 'acc2', 2)


# ------------------------------------------------------------------ torso ---
def collar(gr, geo, d, f, ctx):
    S0 = geo.S0
    if d == 'down':
        gr.set(6, S0, 'white', 1); gr.set(9, S0, 'white', 0)
        gr.set(7, S0, 'white', 1)
    elif d == 'left':
        gr.set(6, S0, 'white', 1); gr.set(7, S0, 'white', 1)
    else:
        gr.hl(6, 9, S0, 'white', 0)


def tie(gr, geo, d, f, ctx):
    S0 = geo.S0
    collar(gr, geo, d, f, ctx)
    if d == 'down':
        gr.set(7, S0, 'acc', 1); gr.set(8, S0, 'acc', 0)
        for y in range(S0 + 1, S0 + 4):
            gr.set(7, y, 'acc', 1); gr.set(8, y, 'acc', 0)
    elif d == 'left':
        gr.set(5, S0 + 1, 'acc', 1); gr.set(5, S0 + 2, 'acc', 0)


def lanyard(gr, geo, d, f, ctx):
    S0 = geo.S0
    if d == 'down':
        gr.set(6, S0 + 1, 'acc', 1); gr.set(9, S0 + 1, 'acc', 0)
        gr.set(7, S0 + 2, 'acc', 1)
        gr.set(7, S0 + 3, 'white', 1); gr.set(8, S0 + 3, 'white', 0)
        gr.set(7, S0 + 4, 'acc2', 1); gr.set(8, S0 + 4, 'white', 0)
    elif d == 'left':
        gr.set(5, S0 + 2, 'white', 1); gr.set(5, S0 + 3, 'acc2', 1)
    else:
        gr.hl(6, 9, S0, 'acc', 0)


def headphones(gr, geo, d, f, ctx):
    S0 = geo.S0
    if d == 'down':
        gr.hl(5, 10, S0, 'acc2', 1)
        gr.set(4, S0, 'acc2', 0); gr.set(11, S0, 'acc2', 0)
        gr.set(5, S0, 'acc2', 2)
    elif d == 'up':
        gr.hl(5, 10, S0, 'acc2', 0)
    else:
        gr.hl(5, 9, S0, 'acc2', 1)
        gr.set(7, S0 + 1, 'acc2', -1); gr.set(8, S0 + 1, 'acc2', 0)


def scarf(gr, geo, d, f, ctx):
    S0 = geo.S0
    if d == 'down':
        gr.hl(_x0(geo), _x1(geo), S0, 'acc', 1)
        gr.set(_x0(geo), S0, 'acc', 2); gr.set(_x1(geo), S0, 'acc', 0)
        gr.set(6, S0 + 1, 'acc', 1); gr.set(6, S0 + 2, 'acc', 1); gr.set(6, S0 + 3, 'acc', 0)
        gr.set(7, S0 + 1, 'acc', 0)
    elif d == 'up':
        gr.hl(_x0(geo), _x1(geo), S0, 'acc', 1)
        gr.set(_x1(geo), S0, 'acc', 0)
        gr.set(9, S0 + 1, 'acc', 1); gr.set(9, S0 + 2, 'acc', 0)
    else:
        gr.hl(5, 10, S0, 'acc', 1)
        gr.set(10, S0, 'acc', 0)
        gr.set(4, S0 + 1, 'acc', 1); gr.set(4, S0 + 2, 'acc', 0)
        gr.set(5, S0 + 1, 'acc', 0)


def zip_(gr, geo, d, f, ctx):
    if d == 'down':
        for y in range(geo.S0, geo.HIP):
            gr.set(7, y, 'top', 2 if y > geo.S0 else 1)
        gr.set(7, geo.S0, 'acc2', 2)


def hoodie(gr, geo, d, f, ctx):
    S0 = geo.S0
    if d == 'down':
        gr.set(6, S0 + 1, 'top', 2); gr.set(6, S0 + 2, 'top', 2)          # drawstring
    elif d == 'up':
        gr.hl(5, 10, S0, 'top', 0)                 # the hood lying on the back
        gr.hl(6, 9, S0 + 1, 'top', 0)
        gr.set(7, S0 + 1, 'top', 1)
    else:
        gr.set(10, S0, 'top', 0); gr.set(11, S0, 'top', 0); gr.set(11, S0 + 1, 'top', 0)


def apron(gr, geo, d, f, ctx):
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        gr.set(6, S0, 'acc', 1); gr.set(9, S0, 'acc', 0)
        for y in range(S0 + 1, HIP + 3):
            x0, x1 = (6, 9) if y < S0 + 3 else (_x0(geo), _x1(geo))
            if y >= HIP + 1:
                x0, x1 = x0 + 0, x1
            gr.hl(x0, x1, y, 'acc', 1)
            gr.set(x1, y, 'acc', 0)
        gr.set(6, S0 + 1, 'acc', 2)
        gr.hl(_x0(geo) + 1, _x1(geo) - 1, HIP, 'acc', 0)   # pocket line
    elif d == 'up':
        gr.set(7, HIP - 1, 'acc', 1); gr.set(8, HIP - 1, 'acc', 0)
        gr.set(6, S0, 'acc', 0); gr.set(9, S0, 'acc', 0)
    else:
        for y in range(S0 + 2, HIP + 3):
            gr.set(4, y, 'acc', 1); gr.set(5, y, 'acc', 1)
        gr.set(4, S0 + 2, 'acc', 2)


def vest(gr, geo, d, f, ctx):
    """Waistcoat / fleece vest in acc over the top (sides on the front)."""
    S0, HIP = geo.S0, geo.HIP
    x0, x1 = _x0(geo), _x1(geo)
    if d == 'down':
        for y in range(S0, HIP):
            gr.hl(x0, 6, y, 'acc', 1)
            gr.hl(9, x1, y, 'acc', 1)
            gr.set(x1, y, 'acc', 0)
            gr.set(9, y, 'acc', 0 if y > S0 else 1)
        gr.set(x0, S0 + 1, 'acc', 2)
        gr.set(6, S0 + 3, 'acc2', 2)
    elif d == 'up':
        for y in range(S0, HIP):
            gr.hl(x0, x1, y, 'acc', 1)
            gr.set(x1, y, 'acc', 0)
        gr.set(x0, S0, 'acc', 2)
    else:
        for y in range(S0, HIP):
            for x in range(5, 11):
                p = gr.get(x, y)
                if p and p[0] == 'top' and x not in (7, 8):
                    gr.set(x, y, 'acc', p[1])


def hivis(gr, geo, d, f, ctx):
    S0, HIP = geo.S0, geo.HIP
    x0, x1 = _x0(geo), _x1(geo)
    if d in ('down', 'up'):
        for y in range(S0, HIP):
            gr.hl(x0, x1, y, 'acc', 1)
            gr.set(x1, y, 'acc', 0)
        gr.hl(x0, x1, S0 + 2, 'white', 1); gr.set(x1, S0 + 2, 'white', 0)
        gr.hl(x0, x1, HIP - 1, 'white', 1); gr.set(x1, HIP - 1, 'white', 0)
        if d == 'down':
            gr.vl(7, S0, HIP - 1, 'top', 1)
            gr.set(8, S0, 'top', 0)
    else:
        for y in range(S0, HIP):
            for x in range(4, 12):
                p = gr.get(x, y)
                if p and p[0] == 'top':
                    gr.set(x, y, 'acc', p[1])
        for x in range(4, 12):
            for y in (S0 + 2, HIP - 1):
                p = gr.get(x, y)
                if p and p[0] == 'acc':
                    gr.set(x, y, 'white', 1)


def backpack(gr, geo, d, f, ctx):
    S0, HIP = geo.S0, geo.HIP
    if d == 'down' and geo.build == 'stout':
        # a big frame pack: its top shows above both shoulders
        for y in (S0 - 2, S0 - 1):
            gr.set(2, y, 'acc', 2 if y == S0 - 2 else 1); gr.set(3, y, 'acc', 1)
            gr.set(12, y, 'acc', 1); gr.set(13, y, 'acc', 0)
    if d == 'down':
        gr.set(5, S0, 'acc', 1); gr.set(10, S0, 'acc', 0)
        gr.set(5, S0 + 1, 'acc', 1); gr.set(10, S0 + 1, 'acc', 0)
        gr.set(5, S0 + 2, 'acc', 0); gr.set(10, S0 + 2, 'acc', -1)
    elif d == 'up':
        for y in range(S0, HIP + 1):
            gr.hl(4, 11, y, 'acc', 1)
            gr.set(11, y, 'acc', 0); gr.set(10, y, 'acc', 0 if y > S0 + 1 else 1)
        gr.hl(5, 10, S0 - 1, 'acc', 1); gr.set(10, S0 - 1, 'acc', 0)
        gr.hl(5, 6, S0, 'acc', 2)
        gr.hl(5, 10, S0 + 3, 'acc', -1)       # flap
        gr.hl(6, 9, HIP - 1, 'acc', 0)        # pocket
    else:
        for y in range(S0 - 1, HIP + 1):
            gr.hl(10, 12, y, 'acc', 1)
            gr.set(12, y, 'acc', 0)
        gr.set(10, S0 - 1, 'acc', 2); gr.set(11, S0 - 1, 'acc', 2)
        gr.set(6, S0 + 1, 'acc', 1)


def bag_strap(gr, geo, d, f, ctx):
    """A shoulder bag: one strap straight down the chest (no stair-step
    diagonal across the shirt) and the bag on the hip."""
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        gr.vl(_x0(geo) + 1, S0, HIP - 1, 'acc', 0)
        gr.hl(_x1(geo) - 1, _x1(geo) + 1, HIP, 'acc', 1)
        gr.hl(_x1(geo) - 1, _x1(geo) + 1, HIP + 1, 'acc', 0)
        gr.vl(_x1(geo) - 1, S0, S0 + 1, 'acc', 0)
    elif d == 'up':
        gr.vl(_x1(geo) - 1, S0, HIP - 1, 'acc', 0)
        gr.hl(_x0(geo) - 1, _x0(geo) + 1, HIP, 'acc', 1)
        gr.hl(_x0(geo) - 1, _x0(geo) + 1, HIP + 1, 'acc', 0)
    else:
        gr.set(7, S0, 'acc', 0)
        gr.hl(8, 10, HIP - 1, 'acc', 1); gr.hl(8, 10, HIP, 'acc', 0)


def guitar(gr, geo, d, f, ctx):
    """Busker: an acoustic guitar slung across the front, the neck rising past
    the left shoulder (so it reads on the standing frame and in solid black)."""
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        for y in range(S0 + 2, HIP + 2):
            gr.hl(8, 12, y, 'acc', 1)
            gr.set(12, y, 'acc', 0)
        gr.hl(9, 11, S0 + 1, 'acc', 1)
        gr.set(8, S0 + 2, 'acc', 2); gr.set(9, S0 + 2, 'acc', 2)
        gr.set(10, HIP - 1, 'acc', -1)                            # sound hole
        for i, y in enumerate(range(S0 + 1, S0 - 3, -1)):        # neck
            gr.set(7 - i, y, 'acc2', 0)
        gr.set(3, S0 - 3, 'acc2', 1)                              # head stock
    elif d == 'up':
        for y in range(S0 + 1, HIP + 2):
            gr.hl(4, 7, y, 'acc', 1)
            gr.set(7, y, 'acc', 0)
        for i, y in enumerate(range(S0, S0 - 4, -1)):
            gr.set(8 + i, y, 'acc2', 0)
    else:
        for y in range(S0 + 1, HIP + 2):
            gr.hl(10, 12, y, 'acc', 1)
            gr.set(12, y, 'acc', 0)
        for y in range(S0 - 3, S0 + 1):
            gr.set(11, y, 'acc2', 0)


def tablet(gr, geo, d, f, ctx):
    """Tess's tablet: a light case with a glowing screen, held in her right hand."""
    S0 = geo.S0
    y = S0 + 1
    if d == 'down':
        gr.hl(10, 13, y, 'white', 0)
        gr.hl(10, 13, y + 1, 'glass', 1); gr.set(10, y + 1, 'white', 0); gr.set(13, y + 1, 'white', 0)
        gr.set(11, y + 1, 'glass', 2)
        gr.hl(10, 13, y + 2, 'white', 0)
        gr.set(12, y + 3, 'skin', 0)
    elif d == 'left':
        gr.hl(2, 4, y + 1, 'white', 0); gr.hl(2, 4, y + 2, 'glass', 2)
        gr.set(4, y + 3, 'skin', 1)


def stripes(gr, geo, d, f, ctx):
    for y in range(geo.S0 + 1, geo.HIP - 1, 2):
        for x in range(16):
            p = gr.get(x, y)
            if p and p[0] == 'top' and p[1] >= 0:
                gr.set(x, y, 'acc', 1 if p[1] >= 1 else 0)


def overalls(gr, geo, d, f, ctx):
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        gr.set(6, S0, 'bot', 1); gr.set(9, S0, 'bot', 0)
        gr.set(6, S0 + 1, 'bot', 1); gr.set(9, S0 + 1, 'bot', 0)
        for y in range(S0 + 2, HIP):
            gr.hl(6, 9, y, 'bot', 1); gr.set(9, y, 'bot', 0)
        gr.set(7, S0 + 3, 'bot', 0); gr.set(6, S0 + 2, 'acc2', 2); gr.set(9, S0 + 2, 'acc2', 1)
    elif d == 'up':
        for i in range(3):
            gr.set(6 + i, S0 + i, 'bot', 1); gr.set(9 - i, S0 + i, 'bot', 0)
        for y in range(S0 + 3, HIP):
            gr.hl(_x0(geo), _x1(geo), y, 'bot', 1); gr.set(_x1(geo), y, 'bot', 0)
    else:
        for y in range(S0 + 2, HIP):
            gr.set(5, y, 'bot', 1); gr.set(6, y, 'bot', 1)
        gr.set(6, S0, 'bot', 1); gr.set(6, S0 + 1, 'bot', 1)


def badge(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(9, geo.S0 + 2, 'acc2', 2); gr.set(9, geo.S0 + 3, 'acc2', 0)
    elif d == 'left':
        gr.set(5, geo.S0 + 2, 'acc2', 2)


def trim(gr, geo, d, f, ctx):
    """Gold trim down the coat front edges and cuffs."""
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        for y in range(S0, HIP + 2):
            for x in (6, 9):
                p = gr.get(x, y)
                if p and p[0] == 'coat':
                    gr.set(x, y, 'acc2', 1 if x == 6 else 0)
    elif d == 'up':
        gr.hl(_x0(geo), _x1(geo), S0, 'acc2', 1)
    else:
        for y in range(S0, HIP + 2):
            p = gr.get(6, y)
            if p and p[0] == 'coat':
                gr.set(6, y, 'acc2', 1)


def track(gr, geo, d, f, ctx):
    """Team Overfit track suit: gold collar + zip, shoulder stripes, a gold
    stripe down the outer trouser legs."""
    S0, HIP, SH = geo.S0, geo.HIP, geo.SHOE
    if d == 'down':
        gr.hl(6, 9, S0, 'acc', 1); gr.set(9, S0, 'acc', 0)
        gr.vl(7, S0 + 1, HIP - 1, 'acc', 1)
        gr.set(9, S0 + 2, 'acc', 2); gr.set(9, S0 + 3, 'acc', 1)
    elif d == 'up':
        gr.hl(6, 9, S0, 'acc', 1)
    else:
        gr.hl(6, 8, S0, 'acc', 1)
    # a gold stripe down the outer sleeve and the outer trouser leg
    if d in ('down', 'up'):
        for y in range(S0 + 1, HIP):
            for x in (geo.tx0 - 2, geo.tx1 + 2):
                p = gr.get(x, y)
                if p and p[0] == 'top':
                    gr.set(x, y, 'acc', 1 if x < 8 else 0)
        for y in range(HIP + 1, SH - 1):
            for x in range(0, 8):
                p = gr.get(x, y)
                if p and p[0] == 'bot':
                    gr.set(x, y, 'acc', 1)
                    break
            for x in range(15, 7, -1):
                p = gr.get(x, y)
                if p and p[0] == 'bot':
                    gr.set(x, y, 'acc', 0)
                    break
    else:
        for y in range(HIP + 1, SH):
            p = gr.get(6, y)
            if p and p[0] == 'bot':
                gr.set(6, y, 'acc', 1)


def bomber(gr, geo, d, f, ctx):
    """Yilong: dark-red bomber open over a black tee, ribbed hem and cuffs."""
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        for y in range(S0, HIP):
            gr.set(7, y, 'acc2', 1); gr.set(8, y, 'acc2', 0)
        gr.hl(_x0(geo), 6, HIP - 1, 'top', -1)
        gr.hl(9, _x1(geo), HIP - 1, 'top', -1)
        gr.set(6, S0, 'top', 2)
        gr.set(9, S0 + 2, 'white', 1)          # small star patch
    elif d == 'up':
        gr.hl(_x0(geo), _x1(geo), HIP - 1, 'top', -1)
        gr.hl(6, 9, S0, 'top', 0)
    else:
        gr.hl(5, 10, HIP - 1, 'top', -1)
        gr.set(5, S0 + 1, 'acc2', 1)


def leather(gr, geo, d, f, ctx):
    S0 = geo.S0
    if d == 'down':
        gr.set(6, S0, 'top', 2); gr.set(9, S0, 'top', 0)
        gr.set(6, S0 + 1, 'top', 2)
        gr.vl(8, S0 + 1, geo.HIP - 1, 'acc2', 1)
        gr.set(5, S0 + 2, 'acc2', 2)


def cardigan_pin(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(10, geo.S0 + 2, 'acc', 1)
        gr.set(7, geo.S0 + 2, 'coat', 0); gr.set(7, geo.S0 + 4, 'coat', 0)


def bowtie(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(6, geo.S0, 'acc2', 1); gr.set(9, geo.S0, 'acc2', 0)
        gr.set(7, geo.S0, 'acc2', 0); gr.set(8, geo.S0, 'acc2', 0)


def black_belt(gr, geo, d, f, ctx):
    """Hinton: his long navy garment is a gi - a black belt at the waist."""
    y = geo.HIP - 1
    if d in ('down', 'up'):
        gr.hl(geo.tx0, geo.tx1, y, 'acc2', 1); gr.set(geo.tx1, y, 'acc2', 0)
        if d == 'down':
            gr.set(6, y + 1, 'acc2', 1); gr.set(8, y + 1, 'acc2', 0)
            for i in range(3):
                gr.set(6 + i, geo.S0 + i, 'coat', 0)
    else:
        gr.hl(5, 9, y, 'acc2', 1)


def gi_belt(gr, geo, d, f, ctx):
    y = geo.HIP - 1
    if d in ('down', 'up'):
        gr.hl(_x0(geo), _x1(geo), y, 'acc', 1)
        gr.set(_x1(geo), y, 'acc', 0)
        if d == 'down':
            gr.set(6, y + 1, 'acc', 1); gr.set(9, y + 1, 'acc', 0)
            # crossed gi lapels
            for i in range(3):
                gr.set(6 + i, geo.S0 + i, 'top', 0)
    else:
        gr.hl(5, 10, y, 'acc', 1)


def hakama(gr, geo, d, f, ctx):
    """Pleated hakama: the wide skirt split into two legs with pleat lines."""
    if d in ('down', 'up'):
        for y in range(geo.HIP + 1, geo.SHOE - 1):
            gr.set(7, y, 'bot', -1)
            gr.set(5, y, 'bot', 0); gr.set(10, y, 'bot', 0)
    else:
        for y in range(geo.HIP + 1, geo.SHOE - 1):
            gr.set(6, y, 'bot', 0)


def emblem(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(9, geo.S0 + 2, 'acc2', 1); gr.set(10, geo.S0 + 1, 'acc2', 2)
        gr.set(10, geo.S0 + 2, 'acc2', 1)


def coat_buttons(gr, geo, d, f, ctx):
    if d == 'down':
        for y in (geo.S0 + 2, geo.S0 + 4):
            gr.set(8, y, 'acc2', 2)


# --------------------------------------------------------------- colours ----
def tri(a, b, c):
    return [_c(a), _c(b), _c(c)]


NAVY = tri('#242c54', '#36427a', '#5464a0')
SILVER = tri('#787884', '#b0b0ba', '#e2e2e8')
WHITEH = tri('#9696a0', '#d6d6de', '#f8f8fa')
BLACKH = tri('#1e181e', '#3a2c34', '#5a444a')
DKBROWN = tri('#2c1c1c', '#4a2e28', '#6c4436')
SANDY = tri('#6c6252', '#988c78', '#c8bea8')
LBROWN = tri('#704c32', '#966a46', '#c49664')
AUBURN = tri('#5c2418', '#9c4426', '#cc7040')
REDH = tri('#8c3224', '#c4542e', '#e88048')
TEALH = tri('#205c64', '#30888c', '#60bcb4')
WHITE = tri('#b8bcc8', '#e8eaf0', '#ffffff')
CREAM = tri('#c8b88c', '#e6dabc', '#f6f0de')
TWEED = tri('#545e34', '#747f46', '#98a460')
CRIMSON = tri('#821c28', '#b02a34', '#d64a4c')
BURG = tri('#5c1a28', '#7e2a38', '#a64450')
TAN = tri('#96744a', '#be9864', '#dcbc8c')
KHAKI = tri('#8a7a50', '#b4a070', '#d6c494')
BROWNT = tri('#603e28', '#845838', '#a87850')
DENIM = tri('#24386c', '#3c5694', '#6080c0')
DARK = tri('#1e2028', '#33374a', '#525870')
CHAR = tri('#2a2a30', '#44444e', '#686874')
GREY = tri('#5c5868', '#84808e', '#aeaab4')
GOLD = tri('#9c6c14', '#dca42c', '#f8d468')
ORANGE = tri('#a8481c', '#e47830', '#f8a858')
TEAL = tri('#1c6466', '#2a9490', '#58c0b0')
GREEN = tri('#1c6440', '#2c9458', '#58c478')
FOREST = tri('#1c4630', '#2a6444', '#46885c')
OLIVE = tri('#4c5428', '#6c7638', '#929c54')
RED = tri('#8c2030', '#c83c44', '#f0706c')
PINK = tri('#a83c6c', '#e06c98', '#f8a8c4')
VIOLET = tri('#48308c', '#7050c0', '#a084e8')
PLUM = tri('#3c2050', '#5c3470', '#84548e')
YELLOW = tri('#b08018', '#e8b830', '#fce070')
MUSTARD = tri('#9a7418', '#c89a2a', '#e8c454')
SKY = tri('#4c84bc', '#78b0e0', '#b0d8f4')
BLUE = tri('#24408c', '#3c64c8', '#6c98ec')
SLATE = tri('#3a4258', '#56627c', '#7a88a0')
MAROON = tri('#4a1c22', '#6c2a30', '#904044')
BOOTS = tri('#3c2a24', '#5a3c2c', '#7a5438')
SNEAK_W = tri('#9ca4b8', '#e8ecf2', '#ffffff')
SNEAK_R = tri('#8c2030', '#d04048', '#f07068')
SHOE_D = tri('#1e1e26', '#34343e', '#50505c')
GLASSES = tri('#4a5266', '#7a8498', '#b8c2d0')


# ------------------------------------------------------------------ props ---
# Props are visible on every frame including the stand frame, and most stick
# out of the body outline so the character differs in solid black.
def _side_x(geo, side):
    """x just outside the arm on the viewer's left (0) or right (1)."""
    return geo.tx0 - geo.arm_w - 1 if side == 0 else geo.tx1 + geo.arm_w + 1


def book(gr, geo, d, f, ctx):
    """A book held flat against the side under the arm."""
    S0 = geo.S0
    if d == 'down':
        x = max(2, _side_x(geo, 0))
        for y in range(S0 + 2, S0 + 5):
            gr.set(x, y, 'acc2', 0); gr.set(x + 1, y, 'acc2', 1)
        gr.set(x + 1, S0 + 2, 'white', 1)
    elif d == 'up':
        x = min(13, _side_x(geo, 1))
        for y in range(S0 + 2, S0 + 5):
            gr.set(x, y, 'acc2', 0); gr.set(x - 1, y, 'acc2', 1)
    else:
        for y in range(S0 + 2, S0 + 5):
            gr.set(9, y, 'acc2', 1); gr.set(10, y, 'acc2', 0)


def box(gr, geo, d, f, ctx):
    """A moving box carried in front with both hands."""
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        for y in range(S0 + 2, HIP + 1):
            gr.hl(4, 11, y, 'acc2', 1); gr.set(11, y, 'acc2', 0)
        gr.hl(4, 11, S0 + 2, 'acc2', 2)
        gr.hl(6, 9, S0 + 3, 'acc2', 0)                     # tape
        gr.set(3, HIP - 1, 'skin', 1); gr.set(12, HIP - 1, 'skin', 0)
    elif d == 'left':
        for y in range(S0 + 2, HIP + 1):
            gr.hl(2, 6, y, 'acc2', 1); gr.set(6, y, 'acc2', 0)
        gr.hl(2, 6, S0 + 2, 'acc2', 2)
    else:
        gr.hl(4, 11, S0 + 1, 'acc2', 2)


def whistle(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(7, geo.S0 + 1, 'white', 1); gr.set(8, geo.S0 + 2, 'acc2', 2)
    elif d == 'left':
        gr.set(5, geo.S0 + 2, 'acc2', 2)


def cane(gr, geo, d, f, ctx):
    """A walking stick on the right (left in the side view, planted ahead)."""
    S0, SH = geo.S0, geo.SHOE
    if d == 'down':
        x = min(13, _side_x(geo, 1))
        gr.vl(x, S0 + 3, SH, 'acc2', 0)
        gr.set(x - 1, S0 + 3, 'acc2', 1); gr.set(x, S0 + 3, 'acc2', 1)
    elif d == 'up':
        x = max(2, _side_x(geo, 0))
        gr.vl(x, S0 + 3, SH, 'acc2', 0)
    else:
        gr.vl(2, S0 + 3, SH, 'acc2', 0)
        gr.set(3, S0 + 3, 'acc2', 1)


def ball(gr, geo, d, f, ctx):
    """Shannon: a juggling ball in the hand and one in the air above it."""
    HIP = geo.HIP
    if d == 'down':
        x = min(12, _side_x(geo, 1))
        gr.set(x, HIP - 1, 'acc2', 1); gr.set(x + 1, HIP - 1, 'acc2', 0)
        gr.set(x, HIP - 2, 'acc2', 2); gr.set(x + 1, HIP - 2, 'acc2', 1)
        gr.set(x + 1, geo.S0 - 1, 'acc', 1)
    elif d == 'left':
        gr.set(3, HIP - 2, 'acc2', 2); gr.set(3, HIP - 1, 'acc2', 1)


def rod(gr, geo, d, f, ctx):
    """Angler: the rod rests on the shoulder and rises above the head."""
    if d == 'down':
        x = min(13, _side_x(geo, 1))
        for y in range(geo.T + 1, geo.HIP + 1):
            gr.set(x, y, 'acc2', 0)
        gr.set(x, geo.T + 1, 'acc2', 1)
    elif d == 'up':
        x = max(2, _side_x(geo, 0))
        for y in range(geo.T + 1, geo.HIP + 1):
            gr.set(x, y, 'acc2', 0)
    else:
        for i, y in enumerate(range(geo.T + 1, geo.S0 + 3)):
            gr.set(min(13, 9 + i // 3), y, 'acc2', 0)


def clipboard(gr, geo, d, f, ctx):
    if d == 'down':
        x = min(12, _side_x(geo, 1)) - 1
        for y in range(geo.S0 + 2, geo.S0 + 5):
            gr.set(x, y, 'acc2', 0); gr.set(x + 1, y, 'white', 1)
        gr.set(x + 1, geo.S0 + 2, 'acc2', 1)
    elif d == 'left':
        for y in range(geo.S0 + 2, geo.S0 + 5):
            gr.set(3, y, 'white', 1)
        gr.set(3, geo.S0 + 2, 'acc2', 1)


def briefcase(gr, geo, d, f, ctx):
    HIP = geo.HIP
    if d in ('down', 'up'):
        x = min(12, _side_x(geo, 1 if d == 'down' else 0)) if d == 'down' else max(2, _side_x(geo, 0) - 1)
        gr.hl(x, x + 1, HIP + 1, 'acc2', 1); gr.hl(x, x + 1, HIP + 2, 'acc2', 0)
        gr.set(x, HIP, 'acc2', 0)
    else:
        gr.hl(6, 8, HIP + 1, 'acc2', 1); gr.hl(6, 8, HIP + 2, 'acc2', 0)


def cup(gr, geo, d, f, ctx):
    if d == 'down':
        x = min(13, _side_x(geo, 1))
        gr.set(x, geo.HIP - 2, 'white', 1); gr.set(x, geo.HIP - 1, 'white', 0)
    elif d == 'left':
        gr.set(3, geo.HIP - 2, 'white', 1); gr.set(3, geo.HIP - 1, 'white', 0)


def tool(gr, geo, d, f, ctx):
    """Sennrich: a composing stick / mallet in the right hand."""
    if d == 'down':
        x = min(13, _side_x(geo, 1))
        gr.vl(x, geo.HIP - 3, geo.HIP, 'acc2', 0)
        gr.set(x, geo.HIP - 3, 'acc2', 2); gr.set(x - 1, geo.HIP - 3, 'acc2', 1)
    elif d == 'left':
        gr.vl(3, geo.HIP - 3, geo.HIP, 'acc2', 0)


def tape(gr, geo, d, f, ctx):
    """Turing: a loop of paper tape hanging from the hand."""
    if d == 'down':
        x = min(12, _side_x(geo, 1))
        gr.set(x, geo.HIP, 'white', 1); gr.set(x + 1, geo.HIP + 1, 'white', 1)
        gr.set(x, geo.HIP + 2, 'white', 0); gr.set(x + 1, geo.HIP + 3, 'white', 1)
    elif d == 'left':
        gr.set(3, geo.HIP, 'white', 1); gr.set(2, geo.HIP + 1, 'white', 1); gr.set(3, geo.HIP + 2, 'white', 0)


def epaulettes(gr, geo, d, f, ctx):
    if d in ('down', 'up'):
        gr.hl(geo.tx0 - 2, geo.tx0 - 1, geo.S0, 'acc2', 2)
        gr.hl(geo.tx1 + 1, geo.tx1 + 2, geo.S0, 'acc2', 1)
    else:
        gr.hl(6, 8, geo.S0, 'acc2', 2)


@L('head')
def phones(gr, geo, d, f, ctx):
    """Van den Oord: headphones worn over the hair, cups over the ears."""
    T, F = geo.T, geo.F
    if d in ('down', 'up'):
        gr.hl(5, 10, T, 'acc2', 1); gr.set(10, T, 'acc2', 0)
        gr.set(4, T + 1, 'acc2', 1); gr.set(11, T + 1, 'acc2', 0)
        for x in (2, 13):
            for y in (F + 3, F + 4, F + 5):
                gr.set(x, y, 'acc2', 0 if x == 13 else 1)
        for y in range(T + 2, F + 3):
            gr.set(3, y, 'acc2', 1); gr.set(12, y, 'acc2', 0)
    else:
        for y in range(T, F + 3):
            gr.set(8, y, 'acc2', 1)
        for y in (F + 3, F + 4, F + 5):
            gr.set(8, y, 'acc2', 1); gr.set(9, y, 'acc2', 0)


@L('head')
def band(gr, geo, d, f, ctx):
    """A hairband across the crown."""
    T = geo.T
    if d in ('down', 'up'):
        gr.hl(5, 10, T + 1, 'acc', 1); gr.set(10, T + 1, 'acc', 0)
        gr.set(4, T + 2, 'acc', 1); gr.set(11, T + 2, 'acc', 0)
    else:
        gr.hl(5, 9, T + 1, 'acc', 1)


@L('head')
def headset(gr, geo, d, f, ctx):
    """Margin: a black headset with a mic arm."""
    T, F = geo.T, geo.F
    if d in ('down', 'up'):
        gr.hl(5, 10, T, 'acc2', 0)
        gr.set(3, F + 4, 'acc2', 0); gr.set(12, F + 4, 'acc2', 0)
        if d == 'down':
            gr.set(4, F + 5, 'acc2', 1); gr.set(5, F + 6, 'acc2', 1)
    else:
        gr.vl(8, T, F + 3, 'acc2', 0)
        gr.set(8, F + 4, 'acc2', 0); gr.hl(5, 7, F + 6, 'acc2', 1)


def sleeve_stripes(gr, geo, d, f, ctx):
    """ace_f's track jacket: a white stripe down each sleeve."""
    for y in range(geo.S0 + 1, geo.HIP):
        for x in (geo.tx0 - geo.arm_w, geo.tx1 + geo.arm_w):
            p = gr.get(x, y)
            if p and p[0] in ('top', 'coat'):
                gr.set(x, y, 'white', 1 if x < 8 else 0)


def define():
    C = {}

    def add(cid, *a, **k):
        C[cid] = Person(cid, *a, **k)

    PLAYER_H = tri('#12121e', '#252536', '#4a4a78')
    ORANGE_H = tri('#8c3418', '#d0602a', '#f09048')
    CHARC = tri('#262224', '#3e3638', '#5e5456')
    PROF_H = tri('#3c2218', '#663c28', '#946040')
    HATY = tri('#b08018', '#ecc030', '#fce478')
    GREYB = tri('#4c4c58', '#74747e', '#a4a4ae')
    MAROONC = tri('#3c1c20', '#5c2a2c', '#84403c')
    ORANGE_PATCH = tri('#a8481c', '#e47830', '#f8a858')
    WOOD = tri('#6a4024', '#a06a3c', '#cc9458')
    CARD = tri('#9a7448', '#c89c68', '#e8c890')
    BALLS = tri('#a02a2a', '#e04848', '#f88870')

    # ---- the player and the rivals -------------------------------------------------
    add('player', 'spiky_p', PLAYER_H, ORANGE, DENIM, skin='fair', shoes=SNEAK_R, acc2=TEAL,
        details=[hoodie, headphones], height='hero')
    add('rival', 'rival', ORANGE_H, TEAL, DARK, skin='fair', shoes=SNEAK_W, acc=WHITE,
        details=[zip_], build='lean', height='hero')
    add('yilong', 'mop', DKBROWN, CHARC, GREY, skin='fair', acc2=tri('#7c7c88', '#a8a8b4', '#d0d0d8'),
        shoes=SNEAK_W, details=[bomber], height='hero')
    # ---- home, lab, helpers ------------------------------------------------------------
    add('mom', 'bob_clip', LBROWN, GREEN, YELLOW, skin='fair', acc=WHITE, height='small',
        outfit={'legs': 'dress', 'sleeves': 3, 'waist': True}, shoes=BOOTS, details=[apron])
    add('prof', 'swept', PROF_H, GREEN, DENIM, skin='fair', coat=WHITE, acc2=GLASSES, height='tall',
        outfit={'coat': 'long'}, shoes=BOOTS, details=[glasses])
    add('aide', 'neat', YELLOW, SKY, GREY, skin='fair', coat=WHITE, outfit={'coat': 'long'},
        details=[tie, clipboard], acc=BLUE, acc2=SLATE, build='lean')
    add('nurse', 'bun', LBROWN, TEAL, TEAL, skin='fair', acc2=RED, height='small',
        outfit={'legs': 'dress', 'sleeves': 2, 'waist': True}, shoes=SNEAK_W, details=[nurse_cap, collar])
    add('clerk', 'ponytail', BLACKH, VIOLET, DARK, skin='deep', acc=MUSTARD, outfit={'sleeves': 2},
        details=[apron, earrings], acc2=GOLD)
    add('norm', 'neat', SILVER, SKY, GREY, skin='warm', acc=NAVY, acc2=GLASSES,
        outfit={'sleeves': 3}, shoes=BOOTS, details=[tie, lanyard, glasses], build='stout')
    add('tess', 'bob', LBROWN, CREAM, DARK, skin='fair', coat=TEAL, acc=TEAL, acc2=GLASSES,
        shoes=BOOTS, details=[glasses, lanyard, tablet], build='lean', outfit={'waist': True})
    add('sensei_cmp', 'elder', WHITEH, WHITE, NAVY, skin='warm', acc=DARK,
        outfit={'legs': 'hakama'}, shoes=BOOTS, details=[beard, gi_belt], build='broad')
    add('kaiming', 'fringe', BLACKH, SLATE, KHAKI, skin='fair', acc2=GLASSES, shoes=SHOE_D,
        details=[glasses, collar], build='lean')
    # ---- generic townspeople (v1 bodies) ---------------------------------------------
    add('boy', 'cap', LBROWN, YELLOW, BLUE, skin='tan', acc=GREEN, height='kid',
        outfit={'legs': 'shorts', 'sleeves': 1}, shoes=SNEAK_W, details=[])
    add('girl', 'pigtails', YELLOW, PINK, VIOLET, skin='fair', acc=RED, height='kid',
        outfit={'legs': 'skirt', 'sleeves': 1}, shoes=SNEAK_R, details=[blush])
    add('man', 'crew', BLACKH, GREEN, GREY, skin='deep', outfit={'sleeves': 2}, shoes=SHOE_D,
        details=[collar], build='broad')
    add('woman', 'long', BLACKH, RED, RED, skin='tan', outfit={'legs': 'longskirt', 'sleeves': 2, 'waist': True},
        shoes=SHOE_D, build='lean', acc2=GOLD, details=[earrings])
    add('elder', 'elder', SILVER, BROWNT, DARK, skin='warm', coat=MUSTARD, height='elder',
        outfit={'coat': 'short'}, shoes=BOOTS, acc2=WOOD, details=[moustache, cane], build='stout')
    add('techie', 'beanie', BLACKH, CHAR, DENIM, skin='tan', acc=GREEN, acc2=SNEAK_W,
        shoes=SNEAK_W, details=[bag_strap], build='lean')
    add('trainer_m', 'beanie', BLACKH, TEAL, DARK, skin='warm', acc=GREYB, acc2=GREYB, height='hero',
        outfit={'sleeves': 9}, shoes=SNEAK_W, details=[zip_])
    add('trainer_f', 'braids', BLACKH, MUSTARD, DENIM, skin='fair', acc=RED, height='hero',
        outfit={'coat': 'short', 'legs': 'shorts', 'sleeves': 9}, shoes=SHOE_D, details=[overalls], coat=tri('#3c9c84', '#6cd0b0', '#a8ecd0'))
    add('barista', 'topbun', LBROWN, WHITE, DARK, skin='tan', acc=BROWNT, height='small',
        outfit={'sleeves': 2, 'waist': True}, shoes=BOOTS, details=[apron, cup])
    add('vc', 'neat', LBROWN, SKY, KHAKI, skin='fair', acc=SLATE, shoes=BOOTS,
        details=[vest, collar], build='broad')
    add('founder', 'founder', YELLOW, DARK, DENIM, skin='warm', shoes=SNEAK_W, acc2=WHITE,
        details=[hoodie], build='lean', height='tall')
    add('busker', 'curly', BROWNT, RED, DENIM, skin='tan', acc=WOOD, acc2=DARK,
        outfit={'sleeves': 3}, shoes=BOOTS, details=[guitar])
    add('commuter', 'crew', BLACKH, CREAM, DARK, skin='tan', coat=TAN, acc=BROWNT, acc2=BROWNT,
        outfit={'coat': 'long'}, shoes=SHOE_D, details=[tie, briefcase], build='lean', height='tall')
    add('guard', 'cap', BLACKH, SLATE, DARK, skin='warm', acc=NAVY, acc2=GOLD, outfit={'sleeves': 2},
        shoes=SHOE_D, details=[badge, epaulettes], build='broad', height='tall')
    # ---- Team Overfit -------------------------------------------------------------------
    add('overfit_m', 'headband', LBROWN, WHITE, WHITE, skin='medium', acc=GOLD, shoes=GOLD,
        details=[track], build='broad', height='hero')
    add('overfit_f', 'hipony', REDH, WHITE, DARK, skin='fair', acc=GOLD, shoes=GOLD,
        outfit={'legs': 'shorts', 'waist': True}, details=[track], build='lean', height='hero')
    add('overfit_admin', 'slick', YELLOW, DARK, DARK, skin='fair', coat=WHITE, acc2=GOLD,
        outfit={'coat': 'long'}, shoes=SHOE_D, details=[trim, epaulettes], build='broad')
    add('admin_margin', 'lowbun', BLACKH, DARK, DARK, skin='fair', coat=MAROONC, acc2=tri('#1e1e26', '#3a3a46', '#5a5a66'), height='small',
        outfit={'coat': 'long', 'waist': True}, shoes=BOOTS, details=[trim, headset])
    # ---- gym leaders ----------------------------------------------------------------------
    add('leader_rumelhart', 'part', SANDY, WHITE, BROWNT, skin='warm', coat=MUSTARD, acc=RED,
        outfit={'coat': 'short'}, shoes=BOOTS, details=[cardigan_pin], height='tall')
    add('leader_shannon', 'wavy', SILVER, WHITE, GREY, skin='fair', acc=FOREST, acc2=BALLS,
        outfit={'sleeves': 3}, shoes=BOOTS, details=[vest, bowtie, ball], build='lean', height='small')
    add('leader_bengio', 'curly', SILVER, CREAM, DARK, skin='fair', coat=OLIVE, acc=BURG,
        acc2=GLASSES, outfit={'coat': 'short'}, shoes=BOOTS, details=[scarf, glasses])
    add('leader_ioffe', 'short', BLACKH, SKY, KHAKI, skin='fair', acc=GREY, outfit={'sleeves': 2},
        shoes=BOOTS, details=[vest])
    add('leader_hinton', 'neat', WHITEH, WHITE, NAVY, skin='fair', coat=NAVY, acc=GREY,
        outfit={'coat': 'long'}, shoes=BOOTS, details=[scarf, black_belt], build='regular', height='tall', acc2=tri('#1a1a20', '#2c2c34', '#46464e'))
    add('leader_vandenoord', 'curls_side', tri('#a85c20', '#e09038', '#f8c060'), TEAL, DENIM,
        skin='fair', acc2=tri('#a8481c', '#e47830', '#f8a858'), shoes=ORANGE_PATCH, details=[hoodie, phones, beard])
    add('leader_vaswani', 'short', BLACKH, WHITE, DARK, skin='medium', coat=FOREST, acc=MUSTARD,
        outfit={'coat': 'long'}, shoes=BOOTS, details=[beard, scarf], height='tall', build='lean')
    add('leader_sennrich', 'founder', LBROWN, RED, GREY, skin='fair', acc=BROWNT, acc2=WOOD,
        outfit={'sleeves': 2}, shoes=BOOTS, details=[beard, apron, tool], build='broad')
    # ---- the Frontier Four and Turing -----------------------------------------------------
    add('league_radford', 'spiky', LBROWN, DARK, DARK, skin='fair', coat=NAVY,
        outfit={'coat': 'long'}, shoes=SNEAK_W, build='lean')
    add('league_howard', 'balding', SANDY, ORANGE, NAVY, skin='warm', acc2=GLASSES,
        shoes=SNEAK_W, details=[zip_, glasses], build='stout')
    add('league_li', 'long', BLACKH, DARK, DARK, skin='fair', coat=CRIMSON,
        outfit={'coat': 'long', 'waist': True}, shoes=SHOE_D, build='lean')
    add('league_russell', 'neat', WHITEH, WHITE, NAVY, skin='fair', coat=NAVY, acc=SKY,
        acc2=tri('#2c3c6c', '#4060a0', '#7090c8'), outfit={'coat': 'short'}, shoes=BOOTS, details=[tie, book])
    add('turing', 'short', DKBROWN, CREAM, GREY, skin='fair', coat=BROWNT, acc=tri('#5a4a30', '#8a7448', '#b09a68'),
        outfit={'coat': 'short'}, shoes=BOOTS, details=[scarf, tape], build='lean')
    # ---- lab-head cameos (generic bodies, no likenesses) ---------------------------------
    add('labhead_a', 'neat', LBROWN, NAVY, GREY, skin='fair', shoes=BOOTS, details=[collar], height='small', build='lean')
    add('labhead_b', 'crew', BLACKH, GREY, DARK, skin='warm', acc2=WHITE, shoes=SNEAK_W,
        details=[hoodie], build='stout', height='small')
    add('labhead_c', 'slick', SILVER, WHITE, DARK, skin='tan', coat=CHAR, outfit={'coat': 'long'},
        shoes=BOOTS, height='tall', build='broad')
    add('labhead_d', 'curly', REDH, TEAL, DENIM, skin='fair', acc2=GLASSES, outfit={'sleeves': 1},
        shoes=SNEAK_W, details=[glasses], build='lean', height='small')
    add('labhead_e', 'afro', BLACKH, CRIMSON, DARK, skin='deep', coat=WHITE, outfit={'coat': 'short', 'waist': True},
        shoes=SHOE_D)
    add('labhead_f', 'quiff', YELLOW, GREEN, KHAKI, skin='fair', shoes=BOOTS, details=[zip_], build='broad')
    add('labhead_g', 'topbun', BLACKH, VIOLET, GREY, skin='tan', acc2=DARK, shoes=SHOE_D,
        details=[bomber], build='lean', outfit={'waist': True})
    # ---- gym-trainer archetypes ------------------------------------------------------------
    add('ace_m', 'spiky', TEALH, WHITE, WHITE, skin='warm', coat=NAVY, acc=BROWNT, acc2=GOLD,
        outfit={'coat': 'short'}, shoes=NAVY, details=[trim, bag_strap], height='hero')
    add('ace_f', 'long', YELLOW, NAVY, NAVY, skin='fair', acc=WHITE, acc2=GOLD,
        outfit={'legs': 'skirt', 'waist': True}, shoes=SNEAK_W, details=[zip_, band, sleeve_stripes], build='lean', height='hero')
    add('scholar', 'part', LBROWN, WHITE, BROWNT, skin='fair', acc=MUSTARD, acc2=GLASSES,
        shoes=BOOTS, details=[vest, glasses, book], height='small')
    add('engineer', 'hardhat', LBROWN, NAVY, GREY, skin='deep', acc=tri('#a8481c', '#ec7c2c', '#f8b058'),
        shoes=BOOTS, details=[hivis], build='broad')
    add('kid_scientist', 'curly', REDH, WHITE, BLUE, skin='fair', acc2=SLATE, height='kid',
        outfit={'legs': 'shorts'}, shoes=SNEAK_R, details=[goggles])
    add('ninja_student', 'topknot', DKBROWN, TEAL, tri('#4a1c22', '#6c2a30', '#904044'), skin='warm', acc=YELLOW, height='hero',
        shoes=SHOE_D, details=[gi_belt], build='lean')
    add('hiker', 'beanie', BROWNT, ORANGE, BROWNT, skin='warm', acc=RED, acc2=CREAM, shoes=BOOTS,
        details=[beard, backpack], build='stout')
    add('commuter_f', 'bob', BLACKH, VIOLET, DARK, skin='fair', coat=TAN, outfit={'coat': 'long', 'waist': True},
        acc=BROWNT, shoes=SHOE_D, details=[bag_strap], build='lean')
    # ---- cameos (by role and outfit only) ------------------------------------------------
    add('cameo_dario', 'curly', BLACKH, SKY, DARK, skin='fair', acc2=GLASSES, shoes=SHOE_D,
        details=[collar, glasses], build='broad')
    add('cameo_sam', 'founder', LBROWN, GREY, DENIM, skin='fair', shoes=SNEAK_W, build='regular', height='adult')
    add('cameo_demis', 'crew', BLACKH, WHITE, DARK, skin='tan', coat=NAVY, outfit={'coat': 'short'},
        shoes=SHOE_D, details=[collar], build='broad')
    add('cameo_arthur', 'neat', LBROWN, DARK, DARK, skin='fair', coat=SLATE, acc2=ORANGE,
        outfit={'coat': 'short'}, shoes=BOOTS, details=[beard], height='small')
    add('cameo_satya', 'balding', CHAR, NAVY, DARK, skin='tan', acc2=GLASSES, shoes=SHOE_D,
        details=[glasses, zip_], height='small')
    add('cameo_jensen', 'slick', SILVER, DARK, DARK, skin='tan', acc2=SILVER, shoes=SHOE_D,
        details=[leather], build='broad')
    add('cameo_mark', 'puff', LBROWN, GREY, DENIM, skin='fair', outfit={'sleeves': 2}, shoes=SNEAK_W,
        build='lean')
    # ---- townspeople ----------------------------------------------------------------------
    add('mover', 'cap', LBROWN, WHITE, DENIM, skin='tan', acc=ORANGE, acc2=CARD, outfit={'sleeves': 1},
        shoes=BOOTS, details=[overalls, box], build='stout')
    add('grandma', 'bun', SILVER, VIOLET, GREY, skin='fair', height='elder', acc2=WOOD,
        outfit={'legs': 'longskirt', 'waist': True}, coat=PLUM, shoes=BOOTS, details=[collar, cane])
    add('angler', 'sunhat', SILVER, TWEED, BROWNT, skin='warm', acc=TAN, acc2=WOOD, height='elder',
        outfit={'sleeves': 2}, shoes=BOOTS, details=[vest, beard, rod])
    add('elder_b', 'cap', WHITEH, YELLOW, GREY, skin='tan', acc=BROWNT, acc2=WOOD, height='small',
        shoes=BOOTS, details=[collar, moustache, cup], build='stout')
    add('woman_b', 'bob', YELLOW, TEAL, WHITE, skin='fair', acc=TEAL, outfit={'legs': 'skirt', 'sleeves': 2, 'waist': True},
        shoes=TEAL, build='lean')
    add('woman_c', 'afro', BLACKH, YELLOW, YELLOW, skin='deep', outfit={'legs': 'dress', 'sleeves': 1, 'waist': True},
        shoes=SNEAK_R, acc2=GOLD, details=[earrings])
    add('woman_d', 'wavy', AUBURN, WHITE, DARK, skin='warm', coat=VIOLET, outfit={'coat': 'long', 'waist': True},
        shoes=SHOE_D, build='lean', height='small')
    add('woman_e', 'sunhat', LBROWN, SKY, WHITE, skin='tan', acc=PINK, acc2=WHITE, height='small',
        outfit={'legs': 'skirt', 'sleeves': 1, 'waist': True}, details=[bag_strap], shoes=BOOTS, build='lean')
    add('man_b', 'swept', LBROWN, NAVY, KHAKI, skin='warm', outfit={'legs': 'shorts', 'sleeves': 1},
        shoes=SNEAK_W, details=[collar], build='broad')
    add('man_c', 'quiff', YELLOW, RED, BLUE, skin='fair', acc=WHITE, outfit={'sleeves': 2},
        shoes=SNEAK_W, details=[stripes], build='lean')
    add('man_d', 'buzz', BLACKH, ORANGE, DARK, skin='tan', outfit={'sleeves': 2}, shoes=BOOTS,
        details=[beard], build='stout', height='small')
    add('man_e', 'afro', BLACKH, VIOLET, GREY, skin='deep', acc=TAN, shoes=SNEAK_W,
        details=[bag_strap], build='lean', height='tall')
    add('jogger', 'headband', REDH, TEAL, DARK, skin='fair', acc=WHITE,
        outfit={'legs': 'shorts', 'sleeves': 0}, shoes=ORANGE, build='regular', height='hero')
    add('girl_b', 'afro', BLACKH, YELLOW, YELLOW, skin='tan', acc=RED, height='kid',
        outfit={'legs': 'dress', 'sleeves': 1}, shoes=SNEAK_R)
    add('girl_c', 'bun', REDH, WHITE, BLUE, skin='fair', acc=GOLD, height='kid',
        outfit={'sleeves': 1}, details=[overalls], shoes=YELLOW)
    add('boy_b', 'puff', BLACKH, GREEN, GREY, skin='deep', height='kid',
        outfit={'legs': 'shorts', 'sleeves': 1}, shoes=SNEAK_W)
    add('boy_c', 'neat', YELLOW, SKY, NAVY, skin='fair', acc=RED, height='kid',
        outfit={'legs': 'shorts', 'sleeves': 1}, details=[backpack], shoes=SNEAK_R)
    add('techie_b', 'founder', LBROWN, GREY, DARK, skin='fair', acc2=GLASSES, shoes=ORANGE,
        details=[hoodie, glasses])
    add('techie_f', 'ponytail', BLACKH, NAVY, GREY, skin='tan', acc2=GLASSES, shoes=SNEAK_W,
        details=[hoodie, glasses], build='lean', outfit={'waist': True}, height='small')
    add('intern', 'bun', LBROWN, WHITE, NAVY, skin='fair', acc=TEAL, acc2=GOLD, height='hero',
        outfit={'legs': 'skirt', 'sleeves': 2, 'waist': True}, details=[lanyard], shoes=SHOE_D, build='lean')
    add('stealth', 'hood', BLACKH, tri('#4a5468', '#6c7890', '#98a4bc'), DARK, skin='fair',
        acc=tri('#4a5468', '#6c7890', '#98a4bc'), acc2=DARK, details=[shades], shoes=SNEAK_W)
    add('jacket', 'buzz', SILVER, CHAR, DARK, skin='warm', acc2=SILVER, shoes=SHOE_D,
        details=[leather, moustache], build='broad', height='tall')
    add('coach', 'cap', LBROWN, CRIMSON, GREY, skin='warm', acc=CRIMSON, acc2=SILVER, shoes=SNEAK_W,
        details=[zip_, whistle], height='tall')
    # ---- ART-S6: the Summit (Victory Road trainer classes, League attendants) ------------
    add('climber', 'hardhat', AUBURN, RED, GREY, skin='tan', acc=TEAL, acc2=MUSTARD, shoes=BOOTS,
        details=[zip_, backpack], build='lean')
    add('astronomer', 'swept', WHITEH, CREAM, DARK, skin='fair', coat=NAVY, acc=MUSTARD, acc2=GLASSES,
        outfit={'coat': 'long'}, shoes=BOOTS, details=[glasses, scarf, book], height='tall')
    add('veteran_m', 'short', DKBROWN, WHITE, NAVY, skin='deep', coat=BLUE, acc=NAVY, acc2=GOLD,
        outfit={'coat': 'short'}, shoes=SHOE_D, details=[trim, bag_strap], build='broad', height='tall')
    add('veteran_f', 'wavy', AUBURN, WHITE, NAVY, skin='fair', coat=BLUE, acc=GOLD, acc2=GOLD,
        outfit={'coat': 'short', 'legs': 'skirt', 'waist': True}, shoes=SHOE_D, details=[trim, band], build='lean')
    add('attendant_f', 'bun', YELLOW, WHITE, WHITE, skin='warm', acc=GOLD, acc2=GOLD, height='small',
        outfit={'legs': 'longskirt', 'sleeves': 3, 'waist': True}, shoes=SHOE_D, details=[collar, trim])
    add('attendant_m', 'neat', DKBROWN, WHITE, NAVY, skin='tan', coat=WHITE, acc=NAVY, acc2=GOLD,
        outfit={'coat': 'long'}, shoes=SHOE_D, details=[tie, trim], build='lean', height='tall')
    return C


# ------------------------------------------------------------------- build --
TOWNSFOLK_V2 = ('mover grandma angler elder_b woman_b woman_c woman_d woman_e man_b man_c man_d man_e jogger '
                'girl_b girl_c boy_b boy_c techie_b techie_f intern stealth jacket coach').split()


def build():
    """Write every people sheet, player_run, and the cleaned Proxy sheets."""
    import os
    import shutil
    from common import SPRITES, save
    import folk
    out = {}
    chars_dir = os.path.join(SPRITES, 'chars')
    arch = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'archive', 'chars')
    os.makedirs(arch, exist_ok=True)

    def keep_old(name):
        # archive only v1 sheets (the 2026-11-29 townspeople never shipped here)
        if name in TOWNSFOLK_V2:
            return
        src = os.path.join(chars_dir, name + '.png')
        dst = os.path.join(arch, name + '.png')
        if os.path.exists(src) and not os.path.exists(dst):
            shutil.copy2(src, dst)

    cast = define()
    check_acceptance(cast)
    for cid, person in cast.items():
        keep_old(cid)
        sh = person.sheet()
        save(sh, SPRITES, 'chars', cid + '.png')
        out[cid] = sh
    keep_old('player_run')
    rs = cast['player'].sheet(run=True)
    save(rs, SPRITES, 'chars', 'player_run.png')
    out['player_run'] = rs
    import mascot
    import mascot_poses
    for name, sh in (('proxy', mascot.sheet()), ('proxy_poses', mascot_poses.sheet())):
        keep_old(name)
        sh = folk.coloured_outline(sh, warm=True)
        # clean clusters: merge lone shading pixels (eyes and bars kept)
        import mascot as _m
        keep = {_m.EYE_D, _m.EYE, _m.SHINE, _m.MOUTH} | set(_m.BAR)
        for fy_ in range(0, sh.height, 24):
            for fx_ in range(0, sh.width, 16):
                fr = folk.declutter(sh.crop((fx_, fy_, fx_ + 16, fy_ + 24)), keep)
                sh.paste(fr, (fx_, fy_))
        folk.limit_colours(sh, 15)
        save(sh, SPRITES, 'chars', name + '.png')
        out[name] = sh
    out.update({'fx/' + k: v for k, v in clean_vehicles().items()})
    return out


if __name__ == '__main__':
    print(len(build()))


# ------------------------------------------------------------- map props ----
VEHICLES = ('truck', 'train', 'plane', 'ferry', 'freighter_closed', 'freighter_open', 'gull')


def clean_vehicles():
    """Map set pieces (fx/<name>.png, drawn by fx.py and tools/art/tiles_exterior):
    the same rules as the people - at most 15 colours (CIELAB merge of near
    duplicates, the dominant body colours protected) and a coloured outline
    where a near-black one was used. Reads the archived original each time so
    the cleaning is repeatable; re-archive after a generator change."""
    import os
    import shutil
    from collections import Counter
    from PIL import Image
    from common import SPRITES, save
    import folk
    arch = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'archive', 'fx')
    os.makedirs(arch, exist_ok=True)
    out = {}
    for n in VEHICLES:
        src = os.path.join(SPRITES, 'fx', n + '.png')
        keep = os.path.join(arch, n + '.png')
        if not os.path.exists(keep):
            shutil.copy2(src, keep)
        im = Image.open(keep).convert('RGBA')
        im.putdata([(r, g, b, 255 if a >= 128 else 0) for r, g, b, a in im.get_flattened_data()])
        im = folk.coloured_outline(im, keep_ground=False)
        px = im.load()
        cnt = Counter(px[x, y] for y in range(im.height) for x in range(im.width) if px[x, y][3])
        folk.limit_colours(im, 15, protect=[c for c, _ in cnt.most_common(4)])
        save(im, SPRITES, 'fx', n + '.png')
        out[n] = im
    return out


# ------------------------------------------------------ silhouette check ----
GENERIC = set(('boy girl man woman elder techie clerk barista vc founder busker commuter guard '
               'mover grandma angler elder_b woman_b woman_c woman_d woman_e man_b man_c man_d man_e '
               'jogger girl_b girl_c boy_b boy_c techie_b techie_f intern stealth jacket coach '
               'climber astronomer veteran_m veteran_f attendant_f attendant_m').split())


def silhouette_groups(cast=None):
    """Group the cast by their solid-black front standing silhouette (the
    critic's measure). Returns (distinct count, [groups with 2+ members])."""
    cast = cast or define()
    by = {}
    for cid, p in cast.items():
        im = p.frame('down', 0)
        key = bytes(1 if a else 0 for *_, a in im.get_flattened_data())
        by.setdefault(key, []).append(cid)
    groups = [sorted(g) for g in by.values() if len(g) > 1]
    return len(by), sorted(groups, key=len, reverse=True)


def check_silhouettes(cast=None, fail=True):
    n, groups = silhouette_groups(cast)
    print('front silhouettes: %d distinct of %d' % (n, len(cast or define())))
    bad = []
    for g in groups:
        named = [c for c in g if c not in GENERIC]
        print('  same silhouette:', ', '.join(g), '(NAMED CLASH)' if len(named) > 1 else '')
        if len(named) > 1:
            bad.append(named)
    if bad and fail:
        raise SystemExit('named characters share a front silhouette: %s' % bad)
    return n, groups


def check_acceptance(cast=None, fail=True):
    """Critic round-3 acceptance: adult head:height 0.38-0.45, hero/teen
    0.52-0.60 (head rows crown..chin over figure rows crown..shoe), kids
    noted; >= 80 distinct front silhouettes; no named clash."""
    cast = cast or define()
    ranges = {'adult': (0.38, 0.45), 'hero': (0.52, 0.60), 'kid': (0.50, 0.60)}
    bad = []
    rows = {}
    for cid, p in cast.items():
        g = p.geo
        ratio = g.HR / (g.SHOE - g.T + 1)
        lo, hi = ranges[g.cls]
        rows.setdefault(g.cls, []).append((cid, ratio))
        if not lo <= ratio <= hi:
            bad.append((cid, round(ratio, 3)))
    for cls, lst in rows.items():
        rs = [r for _, r in lst]
        print('%-5s %2d sheets, head:height %.2f-%.2f' % (cls, len(lst), min(rs), max(rs)))
    n, _ = check_silhouettes(cast, fail=fail)
    if n < 80:
        bad.append(('distinct silhouettes', n))
    if bad and fail:
        raise SystemExit('acceptance failed: %s' % bad)
    return bad
