#!/usr/bin/env python3
"""ART-S6 finale UI and fx (the Leaderboard World, the interface tampering, the Probe, the
labs' Pause keys, the credits), plus small Summit fx (Merge boulders, the cable car).

    python3 tools/art/sprites/finale_ui.py

Writes (registered in src/game/assets.ts):
  ui/glitch_overlay.png      960x160, 4 frames of 240x160: torn bars, shifted slices, dead pixels
  ui/glitch_tiles.png        64x16, 4 frames of 16x16: corrupted blocks
  ui/hud_enemy_fake.png      124x32: the enemy HUD as Proxy repaints it (gold, a bar painted full)
  ui/hud_player_fake.png     124x44: the player's HUD, tampered (slices shifted, labels swapped)
  ui/probe_frame.png         240x160: the Probe overlay (cyan brackets, edge scanlines, centre clear)
  ui/probe_plate.png         48x12: blank cyan tag plate for "TRUE" labels
  ui/pause_key_<lab>.png     16x16 x 12: the labs' keys (type-chip colours)
  ui/pause_keyhole.png, ui/pause_keyhole_lit.png   16x16
  ui/credits_bg.png          240x160: dawn over the cloud sea, the summit
  fx/cave_boulder_{grey,ore,crystal}.png  16x18: Merge boulders (one kind each)
  fx/cablecar.png            32x32: the cable-car cabin as a moving set piece
Review: docs/art/summit_ui_3x.png. Palette colours only; no semi-transparent pixels.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image  # noqa: E402

from common import P, ROOT, SPRITES  # noqa: E402

UI = os.path.join(ROOT, 'public', 'assets', 'game', 'ui')
FX = os.path.join(SPRITES, 'fx')
O = P.OUTLINE
OS = P.OUTLINE_SOFT
WH, GL, SK, Y, RV, UF, TE, CD, M = P.WHITE, P.GLASS, P.SKY, P.CLOTH_YELLOW, P.ROOF_VIOLET, P.UI_FRAME, P.ROOF_TEAL, P.CLOTH_DARK, P.METAL
HR, HG = P.HP_RED, P.HP_GREEN
CLEAR = (0, 0, 0, 0)

LABS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai',
        'meta', 'microsoft', 'alibaba']
LAB_RAMP = {
    'anthropic': P.CLOTH_ORANGE, 'openai': P.ROOF_TEAL[:3], 'google': P.ROOF_BLUE[:3], 'zhipu': P.ROOF_VIOLET[:3],
    'deepseek': P.UI_FRAME[:3], 'mistral': P.CLOTH_YELLOW, 'moonshot': P.GRASS[:3], 'cohere': P.WOOD[:3],
    'xai': P.CLOTH_DARK, 'meta': P.GLASS[:3], 'microsoft': P.ROOF_RED[:3], 'alibaba': P.SKIN[:3],
}


def img(w, h, fill=CLEAR):
    return Image.new('RGBA', (w, h), fill)


def rect(im, x, y, w, h, c):
    px = im.load()
    for yy in range(max(0, y), min(im.height, y + h)):
        for xx in range(max(0, x), min(im.width, x + w)):
            px[xx, yy] = c


def put(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.load()[x, y] = c


def save(im, d, name):
    os.makedirs(d, exist_ok=True)
    im.save(os.path.join(d, name))


# ------------------------------------------------------------------ glitch
def glitch_frame(f):
    """A transparent 240x160 layer: a few torn horizontal bars (offset copies of colour),
    short dead-pixel runs and two corrupted blocks. Different every frame."""
    im = img(240, 160)
    rnd = [(37 * (f + 1) * k + 11 * f) % 997 for k in range(1, 60)]
    bars = [(rnd[i] % 150, 1 + rnd[i + 1] % 3, rnd[i + 2] % 200, 20 + rnd[i + 3] % 60) for i in range(0, 24, 4)]
    cols = [RV[2], HR[1], GL[3], UF[2], HG[1], WH[3]]
    for i, (y, h, x, w) in enumerate(bars):
        rect(im, x, y, w, h, cols[i % len(cols)])
        rect(im, x + w, y, 4, h, O)
    for i in range(10):
        x, y = rnd[24 + i] % 236, rnd[34 + i] % 158
        rect(im, x, y, 3 + i % 4, 1, cols[(i + f) % len(cols)])
    for i in range(2):
        x, y = rnd[44 + i * 2] % 220, rnd[45 + i * 2] % 140
        for yy in range(y, y + 8):
            for xx in range(x, x + 12):
                if (xx + yy * 3 + f) % 5 < 2:
                    put(im, xx, yy, cols[(xx // 3 + i) % len(cols)])
    return im


def glitch_overlay():
    out = img(960, 160)
    for f in range(4):
        out.alpha_composite(glitch_frame(f), (f * 240, 0))
    return out


def glitch_tiles():
    out = img(64, 16)
    for f in range(4):
        t = img(16, 16)
        for y in range(16):
            for x in range(16):
                k = (x + (y // 3) * (f + 2) + f * 5) % 9
                if (y // 3 + f) % 2 == 0 and k < 6:
                    put(t, x, y, [RV[1], HR[1], GL[3], UF[2]][(x // 4 + y // 3 + f) % 4])
                elif k == 7:
                    put(t, x, y, O)
        out.alpha_composite(t, (f * 16, 0))
    return out


# ------------------------------------------------------------------ fake HUDs
def _recolour(im, m):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y]
            if c in m:
                px[x, y] = m[c]
    return im


def hud_enemy_fake():
    """The enemy plate as Proxy repaints it: the navy frame turned gold, the HP trough painted
    solid green to the end (a bar that can never go down), two little sparkles."""
    im = Image.open(os.path.join(UI, 'hud_enemy.png')).convert('RGBA')
    m = {UF[0]: Y[0], UF[1]: Y[1], UF[2]: Y[1], UF[3]: Y[2]}
    im = _recolour(im, m)
    px = im.load()
    # the HP trough (measured on hud_enemy.png: inner x 66-117, rows 16-20) painted full and glossy
    for y in range(16, 21):
        for x in range(66, 118):
            if px[x, y][3] and sum(px[x, y][:3]) < 300:
                px[x, y] = HG[0] if y >= 19 else HG[1]
                if y == 16 and x % 3 == 0:
                    px[x, y] = WH[3]
    for x, y in ((6, 3), (114, 24)):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            put(im, x + dx, y + dy, WH[3] if (dx, dy) == (0, 0) else Y[2])
    return im


def hud_player_fake():
    """The player's plate, tampered: two slices shifted sideways, the label colours swapped to
    violet, a few dead pixels."""
    im = Image.open(os.path.join(UI, 'hud_player.png')).convert('RGBA')
    m = {P.UI_ACCENT[0]: RV[0], P.UI_ACCENT[1]: RV[2], P.UI_ACCENT[2]: RV[3]}
    im = _recolour(im, m)
    src = im.copy()
    for y0, h, dx in ((8, 3, 5), (27, 4, -4)):
        band = src.crop((0, y0, im.width, y0 + h))
        rect(im, 0, y0, im.width, h, CLEAR)
        im.alpha_composite(band, (dx, y0))
    for x, y, c in ((20, 5, HR[1]), (21, 5, HR[1]), (88, 33, GL[3]), (60, 14, HG[1]), (61, 14, HG[1])):
        put(im, x, y, c)
    return im


# ------------------------------------------------------------------ the Probe
def probe_frame():
    """240x160 overlay: cyan scanner brackets at the corners and round the enemy's side, dotted
    scanlines along the top and bottom edges, a small scan tick; the middle stays clear."""
    im = img(240, 160)
    c1, c2 = TE[2], TE[3]
    def bracket(x, y, dx, dy, n=14):
        for k in range(n):
            put(im, x + dx * k, y, c2); put(im, x + dx * k, y + dy, c1)
            put(im, x, y + dy * k, c2); put(im, x + dx, y + dy * k, c1)
        put(im, x - dx, y - dy, O)
    for (x, y, dx, dy) in ((2, 2, 1, 1), (237, 2, -1, 1), (2, 157, 1, -1), (237, 157, -1, -1)):
        bracket(x, y, dx, dy)
    # inner target brackets round the enemy creature (its sprite sits about x 140-204, y 8-72)
    for (x, y, dx, dy) in ((136, 6, 1, 1), (208, 6, -1, 1), (136, 76, 1, -1), (208, 76, -1, -1)):
        bracket(x, y, dx, dy, 8)
    for x in range(20, 220, 3):
        put(im, x, 5, c1); put(im, x, 154, c1)
    for y in range(20, 140, 3):
        put(im, 5, y, c1); put(im, 234, y, c1)
    for i in range(6):
        rect(im, 104 + i * 6, 2, 4, 2, c2 if i < 4 else UF[2])
    return im


def probe_plate():
    im = img(48, 12)
    rect(im, 1, 1, 46, 10, TE[1])
    rect(im, 1, 1, 46, 1, TE[3])
    rect(im, 1, 10, 46, 1, TE[0])
    for x in range(48):
        put(im, x, 0, O); put(im, x, 11, O)
    for y in range(12):
        put(im, 0, y, O); put(im, 47, y, O)
    put(im, 0, 0, CLEAR); put(im, 47, 0, CLEAR); put(im, 0, 11, CLEAR); put(im, 47, 11, CLEAR)
    return im


# ------------------------------------------------------------------ keys
KEY = ['....oooo........',
       '...oLLMMo.......',
       '..oLMooMMo......',
       '..oMo..oMo......',
       '..oMMooMDo......',
       '...oMMDDo.......',
       '....oMDo........',
       '....oMDo........',
       '....oMDo........',
       '....oMDoo.......',
       '....oMDDDo......',
       '....oMDooo......',
       '....oMDDo.......',
       '....oMDoo.......',
       '.....oo.........',
       '................']


def pause_key(lab):
    """The lab's key: a round bow in the lab colour (lit top-left), a gold bit and shaft."""
    d, m, l = LAB_RAMP[lab][0], LAB_RAMP[lab][1], LAB_RAMP[lab][2]
    im = img(16, 16)
    for y, row in enumerate(KEY):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            if y <= 5:
                c = {'o': O, 'L': l, 'M': m, 'D': d}[ch]
            else:
                c = {'o': O, 'L': Y[2], 'M': Y[2], 'D': Y[1]}[ch]
            put(im, x + 4, y, c)
    return im


def keyhole(lit):
    im = img(16, 16)
    for y in range(16):
        for x in range(16):
            dx, dy = x - 7.5, y - 7.5
            d = math.hypot(dx, dy)
            if d <= 7.5:
                put(im, x, y, O if d > 6.6 else (Y[1] if lit else M[1]) if d > 5.2 else (Y[2] if lit else M[2]))
    for y in range(4, 12):
        for x in range(6, 10):
            inside = (y <= 7 and math.hypot(x - 7.5, y - 6) <= 2.2) or (y > 7 and 7 <= x <= 8)
            if inside:
                put(im, x, y, WH[3] if lit else CD[0])
    if lit:
        for x, y in ((2, 2), (13, 2), (2, 13), (13, 13)):
            put(im, x, y, WH[3])
    return im


# ------------------------------------------------------------------ credits
def credits_bg():
    """The summit above the cloud sea (the summit_trail source's far scenery: snowy peaks, the
    observatory, pennants, the clouds), snapped to the palette, over a calm cloud sea that
    fills the lower half (room for the scrolling credits)."""
    import numpy as np
    import battle
    from PIL import ImageFilter
    src = Image.open(os.path.join(ROOT, 'tools', 'art', 'gen', 'raw', 'spr_bg_summit_trail.png')).convert('RGB')
    w, h = src.size
    top = src.crop((0, 0, w, int(h * 0.5)))
    th = round(240 * top.height / top.width)
    top = top.resize((240, th), Image.BOX).filter(ImageFilter.ModeFilter(3))
    top = top.quantize(24, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGBA')
    top = battle.snap_img(top, None, chroma_w=1.3)
    top = battle.clean_specks(top)
    im = img(240, 160, SK[1])
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'tiles_exterior'))
    import summit
    px = im.load()
    for y in range(160):
        for x in range(240):
            q = (x // 16) % 2 + 2 * ((y // 16) % 2)
            c = summit._cloud_px(x, y, 0, q)
            if y >= 104 or (y >= 98 and (x + y) % 2 == 0):
                c = SK[2] if y < 132 or (y < 136 and (x + y) % 2) else UF[3]   # calm band for the text
            px[x, y] = c
    im.alpha_composite(top, (0, 0))
    # soften the seam: one row of cloud highlight under the scenery
    for x in range(240):
        px[x, th] = WH[2]
    _ = np
    return im


# ------------------------------------------------------------------ fx
def boulder(kind):
    im = img(16, 18)
    ramp = {'grey': (P.ROCK[0], P.ROCK[1], P.ROCK[2], P.ROCK[3]),
            'ore': (P.ROCK[0], P.ROCK[1], P.ROCK[2], P.ROCK[3]),
            'crystal': (UF[0], UF[1], UF[2], UF[3])}[kind]
    for y in range(18):
        for x in range(16):
            d = math.hypot((x - 7.5) / 7.2, (y - 10.5) / 7.0)
            if d <= 1.0:
                c = ramp[1]
                if (x - 7.5) + (y - 10.5) < -4:
                    c = ramp[2]
                if (x - 7.5) + (y - 10.5) < -8:
                    c = ramp[3]
                if (x - 7.5) + (y - 10.5) > 5:
                    c = ramp[0]
                put(im, x, y, c)
    px = im.load()
    for y in range(18):
        for x in range(16):
            if px[x, y][3] and any(not (0 <= x + dx < 16 and 0 <= y + dy < 18) or not px[x + dx, y + dy][3]
                                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = OS
    if kind == 'ore':
        for x, y in ((5, 9), (6, 9), (9, 12), (10, 12), (10, 13), (7, 15)):
            put(im, x, y, Y[1])
        put(im, 5, 8, Y[2]); put(im, 9, 11, Y[2])
    if kind == 'crystal':
        for x, y, c in ((6, 7, GL[2]), (6, 8, GL[1]), (7, 6, GL[3]), (10, 10, GL[2]), (10, 11, GL[1]),
                        (11, 9, GL[3]), (4, 12, RV[2]), (4, 13, RV[1])):
            put(im, x, y, c)
    return im


def cablecar():
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'tiles_exterior'))
    import summit
    return summit.cablecar_cabin().to_image()


def main():
    out = {}
    out['ui/glitch_overlay'] = glitch_overlay()
    out['ui/glitch_tiles'] = glitch_tiles()
    out['ui/hud_enemy_fake'] = hud_enemy_fake()
    out['ui/hud_player_fake'] = hud_player_fake()
    out['ui/probe_frame'] = probe_frame()
    out['ui/probe_plate'] = probe_plate()
    for lab in LABS:
        out['ui/pause_key_' + lab] = pause_key(lab)
    out['ui/pause_keyhole'] = keyhole(False)
    out['ui/pause_keyhole_lit'] = keyhole(True)
    out['ui/credits_bg'] = credits_bg()
    for k in ('grey', 'ore', 'crystal'):
        out['fx/cave_boulder_' + k] = boulder(k)
    out['fx/cablecar'] = cablecar()
    for key, im in out.items():
        d, n = key.split('/')
        save(im, UI if d == 'ui' else FX, n + '.png')
    review(out)
    print('wrote', len(out), 'files')


def review(out):
    """docs/art/summit_ui_3x.png: every piece over a mid background, plus the fake HUDs and the
    Probe frame laid over a battle background at 1x scale (then 3x)."""
    bgp = os.path.join(SPRITES, 'battle', 'bg_leaderboard_world_glitch.png')
    scene = img(240, 160, (24, 24, 32, 255))
    if os.path.exists(bgp):
        scene.alpha_composite(Image.open(bgp).convert('RGBA'), (0, 0))
    scene.alpha_composite(out['ui/hud_enemy_fake'], (4, 4))
    scene.alpha_composite(out['ui/hud_player_fake'], (114, 72))
    scene.alpha_composite(out['ui/probe_frame'], (0, 0))
    scene.alpha_composite(out['ui/probe_plate'], (150, 80))
    g = out['ui/glitch_overlay'].crop((240, 0, 480, 160))
    scene2 = img(240, 160, (24, 24, 32, 255))
    if os.path.exists(bgp):
        scene2.alpha_composite(Image.open(bgp.replace('_glitch', '')).convert('RGBA'), (0, 0))
    scene2.alpha_composite(g, (0, 0))
    small = img(240, 60, (110, 120, 140, 255))
    x = 2
    for lab in LABS:
        small.alpha_composite(out['ui/pause_key_' + lab], (x, 2))
        x += 18
    small.alpha_composite(out['ui/pause_keyhole'], (2, 22))
    small.alpha_composite(out['ui/pause_keyhole_lit'], (20, 22))
    for i in range(4):
        small.alpha_composite(out['ui/glitch_tiles'].crop((i * 16, 0, i * 16 + 16, 16)), (40 + i * 18, 22))
    for i, k in enumerate(('grey', 'ore', 'crystal')):
        small.alpha_composite(out['fx/cave_boulder_' + k], (120 + i * 18, 20))
    small.alpha_composite(out['fx/cablecar'], (180, 20))
    sheet = img(480 + 8, 160 * 2 + 68, (40, 40, 52, 255))
    sheet.alpha_composite(scene, (0, 0))
    sheet.alpha_composite(scene2, (248, 0))
    sheet.alpha_composite(out['ui/credits_bg'], (0, 164))
    sheet.alpha_composite(small, (248, 164))
    sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(
        os.path.join(ROOT, 'docs', 'art', 'summit_ui_3x.png'))


if __name__ == '__main__':
    main()
