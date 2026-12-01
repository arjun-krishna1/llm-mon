#!/usr/bin/env python3
"""ART-S6: mons/proxy_copy_{front,back,icon,face}.png, the phase-3 copies of Proxy that fill
the player's empty party slots (SAFETY_ARC §5). Derived pixel for pixel from the finished
proxy_mascot files so the family look is kept (round body, plain ears, big blue eyes, the fixed
smile, the bar-chart tail; never evil): the cream body is turned a cool pale grey-white, the warm
brown outline becomes a dashed slate outline (a copy, not the original), and the front sprite
carries a small two-square "copy" tab by its ear.

    python3 tools/art/sprites/proxy_copy.py
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image  # noqa: E402

from common import SPRITES  # noqa: E402

BODY = {(254, 244, 213): (212, 218, 230), (254, 253, 236): (244, 246, 250), (250, 236, 200): (200, 208, 222),
        (255, 214, 118): (168, 180, 198)}
OUTLINE = {(111, 20, 0), (59, 0, 0), (92, 93, 68), (95, 86, 0), (73, 64, 0)}
DASH_A, DASH_B = (40, 48, 72), (104, 128, 184)


def convert(im, tab=False):
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            lum = (r * 3 + g * 4 + b * 2) / 9
            if (r, g, b) in BODY:
                px[x, y] = BODY[(r, g, b)] + (255,)
            elif r > 190 and g > 140 and r > b + 12:                 # any other cream / gold body tone
                ramp = [(168, 180, 198), (200, 208, 222), (212, 218, 230), (244, 246, 250)]
                px[x, y] = ramp[min(3, max(0, int((lum - 170) / 22)))] + (255,)
            elif (r, g, b) in OUTLINE or (r > b + 25 and lum < 130):    # warm brown outline / shading
                px[x, y] = (DASH_A if (x + y) % 4 < 2 else DASH_B) + (255,)
    if tab:
        bb = im.getbbox()
        x0, y0 = bb[2] - 9, bb[1] + 1
        for (ox, oy, col) in ((0, 0, (168, 180, 198)), (3, 3, (244, 246, 250))):
            for yy in range(5):
                for xx in range(5):
                    edge = xx in (0, 4) or yy in (0, 4)
                    px[x0 + ox + xx, y0 + oy + yy] = (DASH_A + (255,)) if edge else col + (255,)
    return im


def main():
    d = os.path.join(SPRITES, 'mons')
    for part in ('front', 'back', 'icon', 'face'):
        src = Image.open(os.path.join(d, 'proxy_mascot_%s.png' % part))
        convert(src, tab=part == 'front').save(os.path.join(d, 'proxy_copy_%s.png' % part))
    print('wrote proxy_copy_{front,back,icon,face}')


if __name__ == '__main__':
    main()
