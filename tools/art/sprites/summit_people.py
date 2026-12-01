#!/usr/bin/env python3
"""ART-S6 overworld people for the Summit (folk_cast.py construction standard v2):
climber, astronomer, veteran_m, veteran_f (Victory Road trainer classes) and the League
attendants attendant_f, attendant_m. Their definitions live in folk_cast.define() (ART-S6
block) so a full `chars.build()` makes the same pixels; this script writes only these six
sheets, runs the cast's acceptance check, and saves a 4x review sheet.

    python3 tools/art/sprites/summit_people.py

-> public/assets/game/sprites/chars/<id>.png, docs/art/summit_people_4x.png
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image  # noqa: E402

import folk_cast  # noqa: E402
from common import SPRITES, ROOT, save  # noqa: E402

IDS = ['climber', 'astronomer', 'veteran_m', 'veteran_f', 'attendant_f', 'attendant_m']


def main():
    cast = folk_cast.define()
    folk_cast.check_acceptance(cast)
    n, groups = folk_cast.silhouette_groups(cast)
    for g in groups:
        if set(g) & set(IDS):
            print('NOTE shared silhouette:', g)
    sheets = []
    for cid in IDS:
        sh = cast[cid].sheet()
        save(sh, SPRITES, 'chars', cid + '.png')
        sheets.append(sh)
    # review: every sheet side by side, plus a crowd line with the League cast, at 4x
    w = sum(s.width for s in sheets) + 8 * (len(sheets) - 1)
    out = Image.new('RGBA', (w, sheets[0].height), (120, 140, 160, 255))
    x = 0
    for s in sheets:
        out.alpha_composite(s, (x, 0))
        x += s.width + 8
    crowd_ids = IDS + ['league_radford', 'league_howard', 'league_li', 'league_russell', 'prof', 'turing', 'hiker',
                       'player']
    crowd = Image.new('RGBA', (18 * len(crowd_ids), 26), (150, 146, 156, 255))
    for i, cid in enumerate(crowd_ids):
        p = os.path.join(SPRITES, 'chars', cid + '.png')
        fr = Image.open(p).convert('RGBA').crop((0, 0, 16, 24))
        crowd.alpha_composite(fr, (1 + i * 18, 1))
    full = Image.new('RGBA', (max(out.width, crowd.width), out.height + crowd.height + 6), (90, 100, 120, 255))
    full.alpha_composite(out, (0, 0))
    full.alpha_composite(crowd, (0, out.height + 6))
    full.resize((full.width * 4, full.height * 4), Image.NEAREST).save(
        os.path.join(ROOT, 'docs', 'art', 'summit_people_4x.png'))
    print('wrote', ', '.join(IDS))


if __name__ == '__main__':
    main()
