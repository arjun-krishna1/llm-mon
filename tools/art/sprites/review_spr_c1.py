"""Before/after review sheets for the SPR-C1 creatures (roster species 0-53).

    python3 tools/art/sprites/review_spr_c1.py

Writes docs/reviews/sprites2/c1_mons_<n>.png: per species one row, 4x, labelled:
BEFORE front | AFTER front | BEFORE back | AFTER back | BEFORE icon | AFTER icon.
BEFORE = tools/art/sprites/archive/<id>_<kind>.png (the previous pass), AFTER = shipped.
Also c1_lines.png: the three starter lines + Proxy-free evolution rows, after only.
"""
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mons_c1 as MC  # noqa: E402
from common import ROOT, SPRITES  # noqa: E402

OUT = os.path.join(ROOT, 'docs', 'reviews', 'sprites2')
BG = (168, 216, 150, 255)
S = 4


def _tile(p, size=(64, 64)):
    t = Image.new('RGBA', (size[0] * S, size[1] * S), BG)
    if os.path.exists(p):
        t.alpha_composite(Image.open(p).convert('RGBA').resize((size[0] * S, size[1] * S), Image.NEAREST))
    return t


def sheet(ids, path):
    T = 64 * S
    gap = 8
    rowh = T + 16
    W = 4 * (T + gap) + 2 * (32 * S + gap)
    im = Image.new('RGBA', (W, 18 + rowh * len(ids)), (36, 36, 44, 255))
    d = ImageDraw.Draw(im)
    d.text((4, 3), 'SPR-C1 creatures, 4x.  BEFORE front | AFTER front | BEFORE back | AFTER back | BEFORE icon | AFTER icon (faces.py)',
           fill=(255, 255, 255, 255))
    for i, sid in enumerate(ids):
        y = 18 + i * rowh
        d.text((4, y), '%s  (%s)' % (sid, MC.route(sid)), fill=(255, 230, 150, 255))
        x = 0
        for kind in ('front', 'back'):
            for src in (os.path.join(MC.ARCHIVE, '%s_%s.png' % (sid, kind)),
                        os.path.join(SPRITES, 'mons', '%s_%s.png' % (sid, kind))):
                im.alpha_composite(_tile(src), (x, y + 12))
                x += T + gap
        for src in (os.path.join(MC.ARCHIVE, sid + '_icon.png'), os.path.join(SPRITES, 'mons', sid + '_icon.png')):
            im.alpha_composite(_tile(src, (32, 16)), (x, y + 12))
            x += 32 * S + gap
    im.save(path)
    return path


LINES = [['claude_fable', 'claude_haiku', 'claude_sonnet', 'claude_opus'],
         ['gpt_5_4_mini', 'gpt_5_5', 'gpt_5_5_thinking', 'gpt_5_5_xhigh'],
         ['glm', 'glm_plus', 'glm_max']]


def lines(path):
    T = 64 * S
    im = Image.new('RGBA', (4 * (T + 8), len(LINES) * 2 * (T + 8) + 16), (36, 36, 44, 255))
    d = ImageDraw.Draw(im)
    d.text((4, 3), 'Starter lines after the overhaul, 4x: fronts (row 1) and backs (row 2)', fill=(255, 255, 255, 255))
    for r, line in enumerate(LINES):
        for c, sid in enumerate(line):
            for k, kind in enumerate(('front', 'back')):
                im.alpha_composite(_tile(os.path.join(SPRITES, 'mons', '%s_%s.png' % (sid, kind))),
                                   (c * (T + 8), 16 + (2 * r + k) * (T + 8)))
    im.save(path)
    return path


def bestiary(path):
    """All 54 fronts on one sheet at 1x (top block) and 2x (bottom block), battle-green ground."""
    ids = MC.roster_c1()
    cols = 9
    rows = (len(ids) + cols - 1) // cols
    W = cols * 64 * 2 + (cols + 1) * 4
    H1 = rows * 66 + 4
    H2 = rows * (128 + 4) + 4
    im = Image.new('RGBA', (W, 14 + H1 + 14 + H2), (36, 36, 44, 255))
    d = ImageDraw.Draw(im)
    d.text((4, 2), 'SPR-C1 bestiary, fronts at 1x', fill=(255, 255, 255, 255))
    d.text((4, 14 + H1 + 2), 'the same at 2x', fill=(255, 255, 255, 255))
    for i, sid in enumerate(ids):
        f = Image.open(os.path.join(SPRITES, 'mons', sid + '_front.png')).convert('RGBA')
        t = Image.new('RGBA', (64, 64), BG)
        t.alpha_composite(f)
        r, c = divmod(i, cols)
        im.alpha_composite(t, (4 + c * 68, 14 + 2 + r * 66))
        im.alpha_composite(t.resize((128, 128), Image.NEAREST), (4 + c * 132, 14 + H1 + 14 + 4 + r * 132))
    im.save(path)
    return path


def build():
    os.makedirs(OUT, exist_ok=True)
    ids = MC.roster_c1()
    out = []
    for n, k in enumerate(range(0, len(ids), 6)):
        out.append(sheet(ids[k:k + 6], os.path.join(OUT, 'c1_mons_%02d.png' % (n + 1))))
    out.append(lines(os.path.join(OUT, 'c1_starter_lines.png')))
    out.append(bestiary(os.path.join(OUT, 'c1_bestiary.png')))
    return out


if __name__ == '__main__':
    for p in build():
        print(p)
