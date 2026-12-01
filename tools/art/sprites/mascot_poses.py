"""Proxy's expressive overworld frames (ART-S3): chars/proxy_poses.png, 64x72, a 4x3 grid
of 16x24 frames numbered row-major (frame = row*4 + col), same cell size, palette, ball
and 1px warm outline as chars/proxy (mascot.py), feet / bottom outline on y=21.

    0 sleep_a     1 sleep_b      2 tilt_l      3 tilt_r
    4 polish_up_a 5 polish_up_b  6 stare_up_a  7 stare_up_b
    8 polish_l_a  9 polish_l_b  10 polish_r_a 11 polish_r_b

sleep_*: curled up, flattened ears, closed eyes, the chart-arrow tail wrapped round the
front; b is one breath in (1px taller). Alternate ~600 ms.
tilt_*: front view, head tilted to its left / right (curious beat).
polish_up_*: back view, both paws raised on a screen in front of it, wiping (alternate
~150 ms). polish_l/r_*: the same from the side, paws out to the left / right.
stare_up_*: back view, up on tiptoe, ears pricked, staring up and away; a/b is a 2-frame
tail flick (hold a, flick to b for ~200 ms, back to a).

    python3 tools/art/sprites/mascot_poses.py      # writes the sheet + a 4x/1x preview
"""
import math
import os

from PIL import Image

from common import new, outline, save, SPRITES, ROOT
from mascot import FUR, GOLD, EYE_D, EYE, SHINE, CHEEK, MOUTH, _fluff, stair

W, H = 16, 24
NAMES = ['sleep_a', 'sleep_b', 'tilt_l', 'tilt_r',
         'polish_up_a', 'polish_up_b', 'stare_up_a', 'stare_up_b',
         'polish_l_a', 'polish_l_b', 'polish_r_a', 'polish_r_b']


def ball(px, cx, cy, rx, ry, rot=0.0):
    """The mascot's lit fur ball (same shading rule as mascot.body)."""
    ca, sa = math.cos(rot), math.sin(rot)
    for y in range(H):
        for x in range(W):
            dx0, dy0 = x - cx, y - cy
            dx, dy = (ca * dx0 + sa * dy0) / rx, (-sa * dx0 + ca * dy0) / ry
            d2 = dx * dx + dy * dy
            if d2 <= 1.0 + _fluff(dx, dy):
                lit = dx0 * 0.55 + dy0 * 0.8
                c = FUR[2] if lit < 0.6 else FUR[1] if lit < 3.0 else FUR[0]
                if d2 > 0.72 and dx0 + dy0 > 2:
                    c = FUR[0]
                px[x, y] = c


def blob(px, pts, c):
    for x, y in pts:
        if 0 <= x < W and 0 <= y < H:
            px[x, y] = c


def ear(px, x0, y0):
    """Plain cream ear (round 4: no gold tips)."""
    blob(px, [(x0, y0)], FUR[2]); blob(px, [(x0 + 1, y0)], FUR[1])
    blob(px, [(x0, y0 + 1)], FUR[1]); blob(px, [(x0 + 1, y0 + 1)], FUR[0])


def tail(px, pts, head):
    """A rising step line (bar-chart trend) from the body out to the tip; the
    old arrowhead is dropped."""
    a, b = (pts[0], pts[-1]) if pts[0][1] >= pts[-1][1] else (pts[-1], pts[0])
    for i, p in enumerate(stair(a, b)):
        blob(px, [p], GOLD[1] if i % 2 == 0 else GOLD[2])


CLOTH = [(96, 168, 208, 255), (150, 214, 228, 255)]


def paw(px, x, y, cloth=False):
    """A raised paw: fur nub with a gold pad; with cloth, a 2x2 pale-blue polishing cloth."""
    blob(px, [(x, y), (x + 1, y)], FUR[2])
    blob(px, [(x, y + 1), (x + 1, y + 1)], FUR[1])
    blob(px, [(x, y)], GOLD[2]); blob(px, [(x + 1, y)], GOLD[1])
    if cloth:
        blob(px, [(x, y - 2), (x + 1, y - 2)], CLOTH[1]); blob(px, [(x, y - 1), (x + 1, y - 1)], CLOTH[0])


def sleep(breath):
    im = new(W, H); px = im.load()
    rx, ry = 6.2, 3.9 + 0.5 * breath
    cx, cy = 7.5, 20 - ry - 0.4
    ball(px, cx, cy, rx, ry)
    top = int(round(cy - ry))
    # ears laid flat, swept back to the sides
    blob(px, [(2, top + 1), (3, top)], GOLD[1]); blob(px, [(4, top)], GOLD[2])
    blob(px, [(12, top), (13, top + 1)], GOLD[1]); blob(px, [(11, top)], GOLD[2])
    blob(px, [(7, top), (8, top)], GOLD[1]); blob(px, [(7, top + 1)], GOLD[2])   # star
    fy = int(round(cy)) - 1 + (1 if breath == 0 else 0)
    # closed eyes: little downward arcs
    for ex in (4, 10):
        blob(px, [(ex, fy), (ex + 1, fy)], EYE_D)
    blob(px, [(3, fy + 1), (12, fy + 1)], CHEEK)
    blob(px, [(7, fy + 1)], MOUTH)
    # tail wrapped round the right side and along the front, arrow pointing left
    by = int(round(cy + ry)) - 1
    tail(px, [(14, by - 3), (14, by - 2), (13, by - 1), (12, by), (11, by), (10, by), (9, by)],
         [(8, by), (8, by - 1), (8, by + 1) if by + 1 < 21 else (7, by)])
    return outline(im)


def front(s):
    """Front view, head tilted (s=-1 toward its right = our left, s=+1 toward our right):
    the ball stays put; the ear on the low side drops 1px and leans out, the high ear
    rises 1px, the eye on the low side sits 1px lower, the star slides to the high side."""
    im = new(W, H); px = im.load()
    rx, ry = 5.6, 5.2
    cx, cy = 7.5, 20 - ry - 0.6
    ball(px, cx, cy, rx, ry)
    top, fy = int(round(cy - ry)), int(round(cy))
    lo_x, hi_x = (10, 4) if s > 0 else (4, 10)
    ear(px, lo_x - (1 if lo_x > 8 else 0) + (1 if s > 0 else -1), top)          # low ear
    ear(px, hi_x - (1 if hi_x > 8 else 0), top - 1)                               # high ear
    sx = 7 - s
    blob(px, [(sx, top + 2), (sx + 1, top + 2)], GOLD[1]); blob(px, [(sx, top + 1)], GOLD[2])
    blob(px, [(sx - 1, top + 2), (sx + 2, top + 2)], GOLD[2])
    for ex in (4, 10):
        dy = 1 if ex == lo_x else 0
        blob(px, [(ex, fy - 1 + dy)], EYE_D); blob(px, [(ex + 1, fy - 1 + dy)], SHINE)
        blob(px, [(ex, fy + dy)], EYE); blob(px, [(ex + 1, fy + dy)], EYE_D)
    blob(px, [(3, fy + 1 + (1 if lo_x == 4 else 0)), (12, fy + 1 + (1 if lo_x == 10 else 0))], CHEEK)
    blob(px, [(7 + (1 if s > 0 else 0), fy + 2)], MOUTH)     # a small 'o' of a question
    blob(px, [(5, 20), (10, 20)], GOLD[1])
    tail(px, [(13, fy), (14, fy - 1), (13, fy - 2), (14, fy - 3), (14, fy - 4)],
         [(14, fy - 5), (13, fy - 5), (15, fy - 5)])
    return outline(im)


def back(stretch, lift, paws=None, tail_side=1):
    """Back view (facing up): plain fur back, the chart-arrow tail drawn on it."""
    im = new(W, H); px = im.load()
    rx, ry = 5.6 - 0.3 * stretch, 5.2 + 0.6 * stretch
    cx, cy = 7.5, 20 - ry - 0.6 - lift
    ball(px, cx, cy, rx, ry)
    top = int(round(cy - ry))
    fy = int(round(cy))
    eh = 1 if stretch else 0           # pricked ears: 1px taller
    for ex in (4, 10):
        x0 = ex - (1 if ex > 8 else 0)
        ear(px, x0, top - 1 - eh)
        if eh:
            blob(px, [(x0, top), (x0 + 1, top)], GOLD[0])
    if paws:
        for p in paws:
            if p:
                paw(px, *p)
    t = tail_side
    pts = [(8, fy + 3), (8 + t, fy + 2), (8, fy + 1), (8 + t, fy), (8 + 2 * t, fy - 1), (8 + 2 * t, fy - 2)]
    hx, hy = pts[-1]
    tail(px, pts, [(hx, hy - 1), (hx - 1, hy - 1), (hx + 1, hy - 1)])
    if lift:   # tiptoe: two gold toes under the lifted ball
        by = int(round(cy + ry))
        for x in (5, 10):
            for y in range(by + 1, 21):
                blob(px, [(x, y)], FUR[0])
            blob(px, [(x, 20)], GOLD[1])
    return outline(im)


def side_polish(up):
    """Left profile on its hind paws, both front paws out on a screen to the left."""
    im = new(W, H); px = im.load()
    rx, ry = 5.0, 5.6
    cx, cy = 9.0, 20 - ry - 0.6
    ball(px, cx, cy, rx, ry)
    top = int(round(cy - ry))
    fy = int(round(cy))
    ear(px, 7, top - 1); ear(px, 10, top - 1)
    blob(px, [(7, top + 2)], GOLD[1]); blob(px, [(6, top + 3)], GOLD[2])
    blob(px, [(5, fy - 2)], EYE_D); blob(px, [(6, fy - 2)], SHINE)
    blob(px, [(5, fy - 1)], EYE); blob(px, [(6, fy - 1)], EYE_D)
    blob(px, [(5, fy)], CHEEK)
    # one paw reaching left with the cloth; it wipes up and down
    y = fy - 3 if up else fy
    blob(px, [(3, y), (4, y)], FUR[2]); blob(px, [(3, y + 1), (4, y + 1)], FUR[1])
    blob(px, [(2, y), (2, y + 1)], GOLD[1])
    blob(px, [(1, y - 1), (1, y), (1, y + 1)], CLOTH[1]); blob(px, [(1, y + 2)], CLOTH[0])
    blob(px, [(7, 20), (11, 20)], GOLD[1])
    tail(px, [(13, fy + 1), (14, fy), (13, fy - 1), (14, fy - 2), (14, fy - 3)],
         [(14, fy - 4), (13, fy - 4), (15, fy - 4)])
    return outline(im)


def frames():
    f = {}
    f['sleep_a'], f['sleep_b'] = sleep(0), sleep(1)
    f['tilt_l'] = front(-1)
    f['tilt_r'] = front(1)
    f['polish_up_a'] = back(1, 0, paws=((1, 8, True), None))
    f['polish_up_b'] = back(1, 0, paws=(None, (13, 8, True)))
    f['stare_up_a'] = back(1, 1, tail_side=1)
    f['stare_up_b'] = back(1, 1, tail_side=-1)
    f['polish_l_a'], f['polish_l_b'] = side_polish(True), side_polish(False)
    f['polish_r_a'] = f['polish_l_a'].transpose(Image.FLIP_LEFT_RIGHT)
    f['polish_r_b'] = f['polish_l_b'].transpose(Image.FLIP_LEFT_RIGHT)
    return f


def sheet():
    fr = frames()
    sh = new(W * 4, H * 3)
    for i, n in enumerate(NAMES):
        sh.alpha_composite(fr[n], ((i % 4) * W, (i // 4) * H))
    return sh


def build():
    sh = sheet()
    save(sh, SPRITES, 'chars', 'proxy_poses.png')
    return sh


if __name__ == '__main__':
    sh = build()
    base = Image.open(os.path.join(SPRITES, 'chars', 'proxy.png')).convert('RGBA')
    pv = Image.new('RGBA', (W * 7 + 8, H * 3), (120, 170, 110, 255))
    pv.alpha_composite(base.crop((0, 0, 48, 72)), (0, 0))
    pv.alpha_composite(sh, (56, 0))
    d = os.path.join(ROOT, 'tools', 'art', 'sprites', 'preview')
    pv.resize((pv.width * 6, pv.height * 6), Image.NEAREST).save(os.path.join(d, 's3_proxy_poses_6x.png'))
    pv.save(os.path.join(d, 's3_proxy_poses_1x.png'))
    print('ok')
