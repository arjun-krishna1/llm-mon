"""Admin Margin's overworld sheet (ART-S3): chars/admin_margin.png, 48x96, the standard people
layout (people.py: 3 cols x 4 rows of 16x24; rows down, up, left, right; cols stand, A, B).

Team Overfit's act-break admin at SFO (docs/reviews/STAGE3_CRITIQUE.md A-12). She had been
reusing Admin Tally's sheet (overfit_admin: blond man, white coat). Her own silhouette: a sleek
dark low bun with a side fringe, a black headset with a mic boom, the white-and-gold Scorewell
admin blazer (same gold trim and epaulettes as Tally, so the two read as the same rank), a gold
clipboard at her hip and a teal countdown watch. Built with people.py's Person so the body,
face and outline match the cast exactly; people.py itself (and every existing sheet) is
untouched: run this file to (re)build only her sheet.

    python3 tools/art/sprites/margin.py
"""
import os

from PIL import Image

import people as PE
from people import Person, P, setp, hline, _H, SKIN_FAIR
from common import save, SPRITES, ROOT

PE.HAIR['bun_side'] = {   # Margin: sleek dark hair, low bun at the back, fringe swept to her right
    'down': _H('''
|....hhhh....
|...hhhhhh...
|..hhhhhhhhh.
|..hjjhhhhhh.
|..hhhhh..hh.
|..hhh.....h.
'''),
    'up': _H('''
|............
|...hjjhhh...
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhhhhhhh.
|..hhhjjhhhh.
|...hhjjhhh..
|....hhhh....
'''),
    'left': _H('''
|............
|...hhhhhhh..
|..hhjjhhhhhh
|..hhhhhhhhhh
|..h...hhhhjh
|......hhhhhh
|........hhh.
'''),
}

BLACKH = [(30, 24, 30, 255), (52, 40, 46, 255), (86, 68, 70, 255)]
GOLD = [P.CLOTH_YELLOW[0], P.CLOTH_YELLOW[1], P.CLOTH_YELLOW[0]]
TRACK = [P.WHITE[0], P.WHITE[2], P.WHITE[3]]


def det_headset(g, geo, d, f):
    """Steel-grey headset: band over the head, ear cup, mic boom toward the mouth."""
    hy = geo.hy
    if d == 'down':
        setp(g, 3, hy + 3, 'M'); setp(g, 3, hy + 4, 'M')              # ear cup (her right)
        setp(g, 4, hy + 5, 'M'); setp(g, 5, hy + 6, 'M')              # boom
    elif d == 'up':
        setp(g, 3, hy + 3, 'M'); setp(g, 3, hy + 4, 'M')
        hline(g, 4, 11, hy + 1, 'M')
    else:   # left profile: the cup is on the far side; the boom shows in front of the cheek
        setp(g, 8, hy + 3, 'M'); setp(g, 8, hy + 4, 'M')
        setp(g, 7, hy + 5, 'M'); setp(g, 6, hy + 6, 'M'); setp(g, 5, hy + 6, 'M')


def det_clipboard_watch(g, geo, d, f):
    """Gold clipboard held at her left hip; a teal watch face on the other wrist."""
    y = geo.t1 - 1
    if d == 'down':
        for yy in range(y - 1, y + 3):
            setp(g, 12, yy, 'X'); setp(g, 13, yy, 'x')
        setp(g, 13, y, 'w'); setp(g, 13, y + 1, 'w')
        setp(g, 3, y + 1, 'T')                                        # watch
    elif d == 'left':
        for yy in range(y - 1, y + 3):
            setp(g, 9, yy, 'X')
        setp(g, 9, y - 1, 'x')


def person():
    return Person('admin_margin', 'bun_side', BLACKH, P.CLOTH_DARK, P.CLOTH_DARK,
                  skin=SKIN_FAIR, adult=True, acc=TRACK, acc2=GOLD,
                  outfit={'top': 'coat', 'legs': 'pants'},
                  details=[PE.det_coat_trim, det_headset, det_clipboard_watch],
                  shoes=[P.CLOTH_DARK[0], P.CLOTH_DARK[2]])


def build():
    p = person()
    p.cmap['T'] = P.ROOF_TEAL[2]          # the countdown watch's teal face
    p.cmap['M'] = P.METAL[2]              # headset: light steel so it reads on dark hair
    sh = p.sheet()
    save(sh, SPRITES, 'chars', 'admin_margin.png')
    return sh


if __name__ == '__main__':
    sh = build()
    tally = Image.open(os.path.join(SPRITES, 'chars', 'overfit_admin.png')).convert('RGBA')
    pv = Image.new('RGBA', (48 * 2 + 8, 96), (120, 170, 110, 255))
    pv.alpha_composite(tally, (0, 0)); pv.alpha_composite(sh, (56, 0))
    pv.resize((pv.width * 6, pv.height * 6), Image.NEAREST).save(
        os.path.join(ROOT, 'tools', 'art', 'sprites', 'preview', 's3_admin_margin_6x.png'))
    print('ok')
