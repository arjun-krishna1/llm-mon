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
    y = geo.T + 5
    if d == 'down':
        for x in (4, 6, 9, 11):
            gr.set(x, y, 'acc2', 1)
        gr.set(7, y, 'acc2', 2); gr.set(8, y, 'acc2', 2)
        gr.set(4, y + 1, 'acc2', 0); gr.set(6, y + 1, 'glass', 2)
        gr.set(9, y + 1, 'glass', 2); gr.set(11, y + 1, 'acc2', 0)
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
    y = geo.T + 5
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
    T = geo.T
    if d == 'down':
        gr.set(3, T + 6, 'hair', 0); gr.set(12, T + 6, 'hair', 0)        # sideburns
        gr.set(3, T + 7, 'hair', 1); gr.set(12, T + 7, 'hair', 0)
        gr.hl(4, 11, T + 8, 'hair', 1)
        gr.hl(5, 10, T + 9, 'hair', 1)
        gr.hl(9, 11, T + 8, 'hair', 0); gr.hl(9, 10, T + 9, 'hair', 0)
        gr.hl(6, 9, T + 10, 'hair', 0)
        gr.hl(6, 9, T + 7, 'hair', 0)                                     # moustache
        gr.set(7, T + 8, 'skin', -1); gr.set(8, T + 8, 'skin', -1)
    elif d == 'left':
        gr.hl(3, 8, T + 8, 'hair', 1)
        gr.hl(4, 8, T + 9, 'hair', 1)
        gr.hl(5, 7, T + 10, 'hair', 0)
        gr.set(3, T + 7, 'hair', 0); gr.set(7, T + 7, 'hair', 1)
        gr.set(3, T + 8, 'skin', -1)


@L('head')
def moustache(gr, geo, d, f, ctx):
    T = geo.T
    if d == 'down':
        gr.hl(6, 9, T + 7, 'hair', 0)
        gr.set(6, T + 7, 'hair', 1)
    elif d == 'left':
        gr.hl(2, 4, T + 7, 'hair', 0)


@L('head')
def goggles(gr, geo, d, f, ctx):
    y = geo.T + 3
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
        gr.set(4, geo.T + 7, 'blush', 1); gr.set(11, geo.T + 7, 'blush', 1)
    elif d == 'left':
        gr.set(5, geo.T + 7, 'blush', 1)


@L('head')
def earrings(gr, geo, d, f, ctx):
    if d == 'down':
        gr.set(2, geo.T + 7, 'acc2', 2); gr.set(13, geo.T + 7, 'acc2', 1)
    elif d == 'left':
        gr.set(8, geo.T + 7, 'acc2', 2)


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
        gr.set(6, S0 + 1, 'white', 1); gr.set(9, S0 + 1, 'white', 1)    # drawstrings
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
    S0, HIP = geo.S0, geo.HIP
    if d == 'down':
        # strapped across the front: body low right, neck up to the left shoulder
        for i in range(4):
            gr.set(5 + i, S0 + i, 'acc2', 0)
        for y in range(S0 + 3, HIP + 2):
            gr.hl(8, 11, y, 'acc', 1)
            gr.set(11, y, 'acc', 0)
        gr.set(8, S0 + 3, 'acc', 2); gr.set(9, S0 + 3, 'acc', 2)
        gr.set(9, HIP - 1, 'acc', -1); gr.set(10, HIP - 1, 'acc', -1)   # sound hole
        gr.set(7, S0 + 2, 'acc2', 1)
    elif d == 'up':
        for y in range(S0 + 2, HIP + 2):
            gr.hl(4, 7, y, 'acc', 1)
            gr.set(7, y, 'acc', 0)
        for i in range(4):
            gr.set(8 + i, S0 + 2 - i if S0 + 2 - i > S0 - 2 else S0, 'acc2', 0)
    else:
        for y in range(S0 + 2, HIP + 2):
            gr.hl(10, 12, y, 'acc', 1)
            gr.set(12, y, 'acc', 0)
        gr.set(11, S0, 'acc2', 0); gr.set(12, S0 - 1, 'acc2', 0); gr.set(11, S0 + 1, 'acc2', 0)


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


def define():
    C = {}

    def add(cid, *a, **k):
        C[cid] = Person(cid, *a, **k)

    # ---- the player and the rivals -------------------------------------------
    add('player', 'spiky_p', tri('#12121e', '#252536', '#45456a'), ORANGE, DENIM, skin='fair', shoes=SNEAK_R, acc2=TEAL,
        iris=_c('#4a3a30'), details=[hoodie, headphones])
    add('rival', 'rival', tri('#8c3418', '#d0602a', '#f09048'), TEAL, DARK, skin='fair', shoes=SNEAK_W, acc=WHITE,
        details=[zip_], iris=_c('#3c5a3c'))
    add('yilong', 'founder', DKBROWN, tri('#262224', '#3e3638', '#5e5456'), GREY, skin='fair', acc2=GREY, shoes=SNEAK_W,
        details=[bomber], build='slim')
    # ---- home, lab, and helpers ---------------------------------------------------
    add('mom', 'bob_long', LBROWN, GREEN, YELLOW, skin='fair', acc=WHITE,
        outfit={'legs': 'dress', 'sleeves': 3}, shoes=BOOTS, details=[apron])
    add('prof', 'swept', tri('#3c2218', '#663c28', '#946040'), GREEN, DENIM, skin='fair', coat=WHITE, acc2=GLASSES,
        outfit={'coat': 'long'}, shoes=BOOTS, details=[glasses])
    add('aide', 'neat', YELLOW, SKY, GREY, skin='fair', coat=WHITE, outfit={'coat': 'short'},
        details=[tie], acc=BLUE)
    add('nurse', 'bun', LBROWN, TEAL, TEAL, skin='fair', acc2=RED,
        outfit={'legs': 'dress', 'sleeves': 2}, shoes=SNEAK_W, details=[nurse_cap, collar])
    add('clerk', 'ponytail', BLACKH, VIOLET, DARK, skin='deep', acc=MUSTARD, outfit={'sleeves': 2},
        details=[apron, earrings], acc2=GOLD)
    add('norm', 'neat', SILVER, SKY, GREY, skin='warm', acc=NAVY, acc2=GOLD,
        outfit={'sleeves': 3}, shoes=BOOTS, details=[tie, lanyard])
    add('tess', 'bob_long', LBROWN, CREAM, DARK, skin='fair', coat=TEAL, acc=TEAL, acc2=GLASSES,
        shoes=BOOTS, details=[glasses, lanyard, tablet])
    add('sensei_cmp', 'elder', WHITEH, WHITE, NAVY, skin='warm', acc=DARK,
        outfit={'legs': 'dress'}, shoes=BOOTS, details=[beard, gi_belt, hakama], build='broad')
    add('kaiming', 'short', BLACKH, NAVY, KHAKI, skin='fair', acc2=GLASSES, shoes=SHOE_D,
        details=[glasses, collar])
    # ---- generic townspeople (v1 bodies) -----------------------------------------
    add('boy', 'cap', LBROWN, YELLOW, BLUE, skin='tan', acc=GREEN, height='kid',
        outfit={'legs': 'shorts', 'sleeves': 1}, shoes=SNEAK_W)
    add('girl', 'pigtails', YELLOW, PINK, VIOLET, skin='fair', acc=RED, height='kid',
        outfit={'legs': 'skirt', 'sleeves': 1}, shoes=SNEAK_R, details=[blush])
    add('man', 'crew', BLACKH, GREEN, GREY, skin='deep', outfit={'sleeves': 2}, shoes=SHOE_D,
        details=[collar], build='broad')
    add('woman', 'long', BLACKH, RED, RED, skin='tan', outfit={'legs': 'dress', 'sleeves': 2},
        shoes=SHOE_D, build='slim', acc2=GOLD, details=[earrings])
    add('elder', 'elder', SILVER, BROWNT, DARK, skin='warm', coat=MUSTARD, height='short',
        outfit={'coat': 'short'}, shoes=BOOTS, stoop=True, details=[moustache], build='stout')
    add('techie', 'beanie', BLACKH, CHAR, DENIM, skin='tan', acc=GREEN, acc2=SNEAK_W,
        shoes=SNEAK_W, details=[bag_strap], build='slim')
    add('trainer_m', 'bandana', YELLOW, RED, NAVY, skin='warm', acc=RED, height='kid',
        outfit={'legs': 'shorts', 'sleeves': 1}, shoes=SNEAK_R)
    add('trainer_f', 'beret', LBROWN, BLUE, WHITE, skin='fair', acc=RED, height='kid',
        outfit={'legs': 'skirt', 'sleeves': 1}, shoes=SHOE_D, details=[collar])
    add('barista', 'topbun', LBROWN, WHITE, DARK, skin='tan', acc=BROWNT,
        outfit={'sleeves': 2}, shoes=BOOTS, details=[apron])
    add('vc', 'neat', LBROWN, SKY, KHAKI, skin='fair', acc=SLATE, shoes=BOOTS,
        details=[vest, collar], build='broad')
    add('founder', 'messy', YELLOW, DARK, DENIM, skin='warm', shoes=SNEAK_W, acc2=WHITE,
        details=[hoodie], build='slim')
    add('busker', 'curly', BROWNT, RED, DENIM, skin='tan', acc=tri('#7a4a2a', '#b07040', '#d89c5c'),
        acc2=DARK, outfit={'sleeves': 3}, shoes=BOOTS, details=[guitar])
    add('commuter', 'crew', BLACKH, CREAM, DARK, skin='tan', coat=TAN, acc=BROWNT,
        outfit={'coat': 'long'}, shoes=SHOE_D, details=[bag_strap, tie])
    add('guard', 'cap', BLACKH, SLATE, DARK, skin='warm', acc=NAVY, acc2=GOLD, outfit={'sleeves': 2},
        shoes=SHOE_D, details=[badge], build='broad')
    # ---- Team Overfit ---------------------------------------------------------------
    add('overfit_m', 'headband', LBROWN, WHITE, WHITE, skin='tan', acc=GOLD, shoes=GOLD,
        details=[track], build='broad')
    add('overfit_f', 'hipony', REDH, WHITE, DARK, skin='fair', acc=GOLD, shoes=GOLD,
        outfit={'legs': 'shorts'}, details=[track], build='slim')
    add('overfit_admin', 'swept', YELLOW, DARK, DARK, skin='fair', coat=WHITE, acc2=GOLD,
        outfit={'coat': 'long'}, shoes=SHOE_D, details=[trim])
    add('admin_margin', 'bob', BROWNT, DARK, DARK, skin='fair', coat=tri('#3c1c20', '#5c2a2c', '#84403c'), acc2=GOLD,
        outfit={'coat': 'long'}, shoes=BOOTS, details=[trim, earrings])
    # ---- gym leaders -------------------------------------------------------------------
    add('leader_rumelhart', 'wavy', SANDY, WHITE, BROWNT, skin='warm', coat=MUSTARD, acc=RED,
        outfit={'coat': 'short'}, shoes=BOOTS, details=[cardigan_pin])
    add('leader_shannon', 'wavy', SILVER, WHITE, GREY, skin='fair', acc=FOREST, acc2=RED,
        outfit={'sleeves': 3}, shoes=BOOTS, details=[vest, bowtie], build='slim')
    add('leader_bengio', 'curly', SILVER, CREAM, DARK, skin='fair', coat=OLIVE, acc=BURG,
        acc2=GLASSES, outfit={'coat': 'short'}, shoes=BOOTS, details=[scarf, glasses])
    add('leader_ioffe', 'short', BLACKH, SKY, KHAKI, skin='fair', acc=GREY, outfit={'sleeves': 2},
        shoes=BOOTS, details=[vest])
    add('leader_hinton', 'swept', WHITEH, WHITE, NAVY, skin='fair', coat=NAVY, acc=GREY,
        outfit={'coat': 'long'}, shoes=BOOTS, details=[scarf], build='slim')
    add('leader_vandenoord', 'founder', YELLOW, TEAL, DENIM, skin='fair', acc2=DARK,
        shoes=tri('#a8481c', '#e47830', '#f8a858'), details=[hoodie, headphones])
    add('leader_vaswani', 'short', BLACKH, WHITE, DARK, skin='tan', coat=FOREST, acc=MUSTARD,
        outfit={'coat': 'long'}, shoes=BOOTS, details=[beard, scarf])
    add('leader_sennrich', 'short', LBROWN, RED, GREY, skin='fair', acc=BROWNT,
        outfit={'sleeves': 2}, shoes=BOOTS, details=[beard, apron], build='broad')
    # ---- the Frontier Four and Turing ----------------------------------------------------
    add('league_radford', 'spiky', LBROWN, DARK, DARK, skin='fair', coat=SLATE,
        outfit={'coat': 'long'}, shoes=SNEAK_W)
    add('league_howard', 'balding', SANDY, ORANGE, NAVY, skin='warm', acc2=GLASSES,
        shoes=SNEAK_W, details=[zip_, glasses], build='stout')
    add('league_li', 'long', BLACKH, DARK, DARK, skin='fair', coat=CRIMSON,
        outfit={'coat': 'long'}, shoes=SHOE_D, build='slim')
    add('league_russell', 'neat', WHITEH, WHITE, NAVY, skin='fair', coat=NAVY, acc=SKY,
        acc2=GOLD, outfit={'coat': 'short'}, shoes=BOOTS, details=[tie])
    add('turing', 'neat', DKBROWN, CREAM, GREY, skin='fair', coat=BROWNT, acc=tri('#5a4a30', '#8a7448', '#b09a68'),
        outfit={'coat': 'short'}, shoes=BOOTS, details=[scarf], build='slim')
    # ---- lab-head cameos (generic bodies, no likenesses) ---------------------------------
    add('labhead_a', 'neat', LBROWN, NAVY, GREY, skin='fair', shoes=BOOTS, details=[collar])
    add('labhead_b', 'crew', BLACKH, GREY, DARK, skin='warm', acc2=WHITE, shoes=SNEAK_W,
        details=[hoodie], build='broad')
    add('labhead_c', 'swept', SILVER, WHITE, DARK, skin='tan', coat=CHAR, outfit={'coat': 'long'},
        shoes=BOOTS)
    add('labhead_d', 'curly', REDH, TEAL, DENIM, skin='fair', acc2=GLASSES, outfit={'sleeves': 1},
        shoes=SNEAK_W, details=[glasses], build='slim')
    add('labhead_e', 'afro', BLACKH, CRIMSON, DARK, skin='deep', coat=WHITE, outfit={'coat': 'short'},
        shoes=SHOE_D)
    add('labhead_f', 'quiff', YELLOW, GREEN, KHAKI, skin='fair', shoes=BOOTS, details=[zip_])
    add('labhead_g', 'topbun', BLACKH, VIOLET, GREY, skin='tan', acc2=DARK, shoes=SHOE_D,
        details=[bomber], build='slim')
    # ---- gym-trainer archetypes ------------------------------------------------------------
    add('ace_m', 'quiff', TEALH, WHITE, WHITE, skin='warm', coat=NAVY, acc2=GOLD,
        outfit={'coat': 'short'}, shoes=NAVY, details=[trim])
    add('ace_f', 'long', YELLOW, WHITE, NAVY, skin='fair', acc2=GOLD, outfit={'legs': 'skirt'},
        shoes=SNEAK_W, details=[zip_], build='slim')
    add('scholar', 'neat', LBROWN, WHITE, BROWNT, skin='fair', acc=MUSTARD, acc2=GLASSES,
        shoes=BOOTS, details=[vest, glasses], build='slim')
    add('engineer', 'hardhat', BLACKH, NAVY, GREY, skin='deep', acc=tri('#a8481c', '#ec7c2c', '#f8b058'),
        shoes=BOOTS, details=[hivis], build='broad')
    add('kid_scientist', 'messy', REDH, WHITE, BLUE, skin='fair', acc2=SLATE, height='kid',
        outfit={'legs': 'shorts'}, shoes=SNEAK_R, details=[goggles])
    add('ninja_student', 'spiky', DKBROWN, NAVY, NAVY, skin='warm', acc=RED, height='kid',
        shoes=SHOE_D, details=[gi_belt])
    add('hiker', 'beanie', BROWNT, ORANGE, BROWNT, skin='warm', acc=RED, acc2=CREAM, shoes=BOOTS,
        details=[beard, backpack], build='stout')
    add('commuter_f', 'bob', BLACKH, VIOLET, DARK, skin='fair', coat=TAN, outfit={'coat': 'long'},
        acc=BROWNT, shoes=SHOE_D, details=[bag_strap], build='slim')
    # ---- cameos (by role and outfit only) -----------------------------------------------------
    add('cameo_dario', 'curly', BLACKH, SKY, DARK, skin='fair', acc2=GLASSES, shoes=SHOE_D,
        details=[collar, glasses])
    add('cameo_sam', 'short', LBROWN, GREY, DENIM, skin='fair', shoes=SNEAK_W, build='slim')
    add('cameo_demis', 'crew', BLACKH, WHITE, DARK, skin='tan', coat=NAVY, outfit={'coat': 'short'},
        shoes=SHOE_D, details=[collar])
    add('cameo_arthur', 'neat', LBROWN, DARK, DARK, skin='fair', coat=SLATE, acc2=ORANGE,
        outfit={'coat': 'short'}, shoes=BOOTS, details=[beard])
    add('cameo_satya', 'balding', CHAR, NAVY, DARK, skin='tan', acc2=GLASSES, shoes=SHOE_D,
        details=[glasses, zip_])
    add('cameo_jensen', 'swept', SILVER, DARK, DARK, skin='tan', acc2=SILVER, shoes=SHOE_D,
        details=[leather], build='broad')
    add('cameo_mark', 'crew', LBROWN, GREY, DENIM, skin='fair', outfit={'sleeves': 2}, shoes=SNEAK_W)
    # ---- townspeople (sprite pass 2026-11-29, rebuilt on v2) -----------------------------------
    add('mover', 'cap', LBROWN, WHITE, DENIM, skin='tan', acc=ORANGE, outfit={'sleeves': 1},
        shoes=BOOTS, details=[overalls], build='stout')
    add('grandma', 'bun', SILVER, VIOLET, GREY, skin='fair', height='short', stoop=True,
        outfit={'legs': 'dress'}, coat=PLUM, shoes=BOOTS, details=[collar])
    add('angler', 'sunhat', SILVER, TWEED, BROWNT, skin='warm', acc=TAN, acc2=OLIVE,
        outfit={'sleeves': 2}, shoes=BOOTS, details=[vest, beard], stoop=True)
    add('elder_b', 'cap', WHITEH, YELLOW, GREY, skin='tan', acc=BROWNT, height='short',
        shoes=BOOTS, details=[collar, moustache], build='stout')
    add('woman_b', 'bob', YELLOW, TEAL, WHITE, skin='fair', acc=TEAL, outfit={'sleeves': 2},
        shoes=tri('#1c6466', '#2a9490', '#58c0b0'), build='slim')
    add('woman_c', 'afro', BLACKH, YELLOW, YELLOW, skin='deep', outfit={'legs': 'dress', 'sleeves': 1},
        shoes=SNEAK_R, acc2=GOLD, details=[earrings])
    add('woman_d', 'wavy', AUBURN, WHITE, DARK, skin='warm', coat=VIOLET, outfit={'coat': 'short'},
        shoes=SHOE_D, build='slim')
    add('woman_e', 'sunhat', LBROWN, SKY, WHITE, skin='tan', acc=PINK, acc2=WHITE,
        outfit={'legs': 'skirt', 'sleeves': 1}, details=[bag_strap], shoes=BOOTS, build='slim')
    add('man_b', 'swept', LBROWN, NAVY, KHAKI, skin='warm', outfit={'legs': 'shorts', 'sleeves': 1},
        shoes=SNEAK_W, details=[collar], build='broad')
    add('man_c', 'swept', YELLOW, RED, BLUE, skin='fair', acc=WHITE, outfit={'sleeves': 2},
        shoes=SNEAK_W, details=[stripes], build='slim')
    add('man_d', 'buzz', BLACKH, ORANGE, DARK, skin='tan', outfit={'sleeves': 2}, shoes=BOOTS,
        details=[beard], build='stout')
    add('man_e', 'afro', BLACKH, VIOLET, GREY, skin='deep', acc=TAN, shoes=SNEAK_W,
        details=[bag_strap])
    add('jogger', 'headband', REDH, TEAL, DARK, skin='fair', acc=WHITE,
        outfit={'legs': 'shorts', 'sleeves': 0}, shoes=ORANGE, build='slim')
    add('girl_b', 'bob', BLACKH, YELLOW, YELLOW, skin='tan', acc=RED, height='kid',
        outfit={'legs': 'dress', 'sleeves': 1}, shoes=SNEAK_R)
    add('girl_c', 'ponytail', REDH, WHITE, BLUE, skin='fair', acc=GOLD, height='kid',
        outfit={'sleeves': 1}, details=[overalls], shoes=YELLOW)
    add('boy_b', 'spiky', BLACKH, GREEN, GREY, skin='deep', height='kid',
        outfit={'legs': 'shorts', 'sleeves': 1}, shoes=SNEAK_W)
    add('boy_c', 'neat', YELLOW, SKY, NAVY, skin='fair', acc=RED, height='kid',
        outfit={'legs': 'shorts', 'sleeves': 1}, details=[backpack], shoes=SNEAK_R)
    add('techie_b', 'founder', LBROWN, GREY, DARK, skin='fair', acc2=GLASSES, shoes=ORANGE,
        details=[hoodie, glasses])
    add('techie_f', 'ponytail', BLACKH, NAVY, GREY, skin='tan', acc2=GLASSES, shoes=SNEAK_W,
        details=[hoodie, glasses], build='slim')
    add('intern', 'bun', LBROWN, WHITE, NAVY, skin='fair', acc=TEAL, acc2=GOLD,
        outfit={'legs': 'skirt', 'sleeves': 2}, details=[lanyard], shoes=SHOE_D, build='slim')
    add('stealth', 'hood', BLACKH, SLATE, DARK, skin='fair', acc=SLATE, acc2=DARK,
        details=[shades], shoes=SNEAK_W)
    add('jacket', 'buzz', SILVER, CHAR, DARK, skin='warm', acc2=SILVER, shoes=SHOE_D,
        details=[leather, moustache])
    add('coach', 'cap', LBROWN, CRIMSON, GREY, skin='warm', acc=CRIMSON, shoes=SNEAK_W,
        details=[zip_])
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
        sh = folk.coloured_outline(sh)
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
