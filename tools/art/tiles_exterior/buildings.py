"""Building stamps from generated source art.

Each building is pixelized to an exact tile width, bottom-aligned in its
stamp, then hand-corrected (glass recolours, sign glyphs). The top rows that
are above the building's ground footprint become the `over` layer so the
player walks behind the roof.
"""
import math

import lib  # noqa: F401  (path setup)
import palette as P
import genart
from lib import Canvas, T

# name: (raw, width tiles, footprint rows, door cols, colours)
SPEC = {
    'house_orange': ('ext_house_orange', 5, 4, [2], 48),
    'house_blue':   ('ext_house_blue', 5, 4, [2], 48),
    'lab':          ('ext_lab', 7, 4, [3], 48),
    'model_center': ('ext_center', 6, 4, [2, 3], 48),
    'token_mart':   ('ext_mart', 5, 4, [2], 48),
    'gym':          ('ext_gym', 7, 5, [3], 48),
    'shed':         ('ext_shed', 3, 3, [1], 40),
}
# Round-3 additions: built after everything else so older tile ids never move.
SPEC_CITY = {
    'house_green':  ('ext_house_orange', 5, 4, [2], 48),
    'apartment':    ('ext_apartment', 6, 6, [2, 3], 48),
    'cafe':         ('ext_cafe', 5, 4, [2], 48),
}
SPEC_ALL = dict(SPEC, **SPEC_CITY)

GREYS = P.STONE + P.ROCK + P.WHITE[:2] + P.METAL + P.ROOF_SLATE + P.UI_FRAME


def _glass_fix(s, rects):
    """Greyish pixels inside the given window rects become glass."""
    for r in rects:
        x0, y0, w, h = r
        cols = set()
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                c = s.get(x, y)
                if c[3] == 255 and max(c[:3]) - min(c[:3]) < 70 and sum(c[:3]) > 300:
                    cols.add(c)
        if cols:
            genart.remap_ramp(s, r, list(cols) + [P.GLASS[0]], P.GLASS)


def _coin_t(s, cx, cy):
    """Crisp gold coin with a T, centred at (cx, cy) (9x9)."""
    Y = P.CLOTH_YELLOW
    O = P.OUTLINE
    rows = ['..ooooo..',
            '.oYYYYYo.',
            'oYyyyyyYo',
            'oYtttttyo',
            'oYyytyyyo',
            'oYyytyyyo',
            'oYyytyydo',
            '.oyyyyddo'[:9],
            '..ooooo..']
    lg = {'o': O, 'Y': Y[2], 'y': Y[1], 't': P.OUTLINE_SOFT, 'd': Y[0]}
    s.pmap(cx - 4, cy - 4, rows, lg)


def _purple(s, region=None):
    """Snap the pink/purple family (roof, awning) onto ROOF_VIOLET."""
    x0, y0, w, h = region or (0, 0, s.w, s.h)
    cols = set()
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            c = s.get(x, y)
            if c[3] == 255 and c[0] > c[1] + 30 and c[2] > c[1] + 30:
                cols.add(c)
    if cols:
        genart.remap_ramp(s, region, list(cols), P.ROOF_VIOLET)


def _coin_t11(s, cx, cy):
    O = P.OUTLINE
    Y = P.CLOTH_YELLOW
    rows = ['...ooooo...',
            '..oYYYYYo..',
            '.oYyyyyyyo.',
            'oYyTTTTTydo',
            'oYyyyTyyydo',
            'oYyyyTyyydo',
            'oyyyyTyyydo',
            'oyyyyTyyddo',
            '.oyyyyyddo.',
            '..odddddo..',
            '...ooooo...']
    lg = {'o': O, 'Y': Y[2], 'y': Y[1], 'T': P.WOOD[0], 'd': Y[0]}
    s.pmap(cx - 5, cy - 5, rows, lg)


def _fix_orange(s):
    _glass_fix(s, [(30, 57, 15, 14), (12, 84, 14, 13), (55, 84, 14, 13)])


def _fix_mart(s):
    _purple(s)
    _coin_t11(s, 42, 71)


def _fix_gym(s):
    _glass_fix(s, [(19, 89, 9, 22), (86, 89, 9, 22)])


def _remap_cols(s, region, cols, ramp):
    x0, y0, w, h = region
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            if 56 <= x <= 71 and y <= 30 and s.get(x, y) not in P.ROOF_ORANGE:
                continue    # leave the brick chimney alone
            if s.get(x, y) in cols:
                c = s.get(x, y)
                lum = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11)
                lo = min(q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11 for q in cols)
                hi = max(q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11 for q in cols)
                t = 0 if hi == lo else (lum - lo) / (hi - lo)
                s.set(x, y, ramp[min(len(ramp) - 1, int(t * len(ramp)))])


def _fix_green(s):
    _fix_orange(s)
    # roof only: orange family above the eaves -> a fresh green ramp
    cols = set()
    for y in range(0, 64):
        for x in range(s.w):
            c = s.get(x, y)
            if c[3] == 255 and (c in P.ROOF_ORANGE or (c[0] > c[2] + 90 and c[1] < c[0] * 0.75)):
                cols.add(c)
    if cols:
        _remap_cols(s, (0, 0, s.w, 64), cols,
                          [P.TREE[0], P.CLOTH_GREEN[0], P.TREE[2], P.CLOTH_GREEN[1], P.TREE[3],
                           P.CLOTH_GREEN[2], P.TREE[4]])


FIXES = {'house_green': _fix_green, 'house_orange': _fix_orange, 'token_mart': _fix_mart, 'gym': _fix_gym}


def building(name):
    raw, wt, foot, doors, cols = SPEC_ALL[name]
    s = genart.sprite(raw, width=wt * T, colors=cols, sat=1.3)
    fx = FIXES.get(name)
    if fx:
        fx(s)
    ht = math.ceil((s.h + 1) / T)
    c = Canvas(wt * T, ht * T)
    c.blit(s, 0, ht * T - s.h)
    over_rows = ht - foot
    return c, over_rows, doors


def cell_props(name, ht, over_rows, doors):
    wt = SPEC_ALL[name][1]

    def fn(i, j):
        if j < over_rows:
            return None
        if j == ht - 1 and i in doors:
            return {'door': True}
        return {'solid': True}
    return fn


# ===== Stage 2 additions (built by build_stage2.py, appended after all older art)
# name: (raw, width tiles, footprint rows, door cols, colours)
SPEC_S2 = {
    'gym_gradient': ('ext_gym_gradient', 7, 4, [3], 48),
    'gym_bigram':   ('ext_gym_bigram', 7, 5, [3], 48),
    'campus_hq':    ('ext_campus_hq', 10, 4, [4, 5], 48),
    'campus_wing':  ('ext_campus_wing', 6, 3, [2], 48),
    'house_ranch':  ('ext_house_ranch', 8, 3, [2], 48),
    'vc_office':    ('ext_vc_office', 6, 3, [2, 3], 48),
}
SPEC_ALL.update(SPEC_S2)


def _hue_to_ramp(s, test, ramp, region=None):
    x0, y0, w, h = region or (0, 0, s.w, s.h)
    cols = set()
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            c = s.get(x, y)
            if c[3] == 255 and test(c):
                cols.add(c)
    if cols:
        genart.remap_ramp(s, (x0, y0, w, h), list(cols), ramp)


def _is_orange(c):
    return c[0] > 180 and c[0] > c[1] + 40 and c[1] > c[2] + 20


def _is_pink(c):
    return c[0] > 150 and c[2] > c[1] + 15 and c[0] > c[1] + 30


def _fix_hq(s):
    # trim + emblem came out orange: they are meant to be gold
    _hue_to_ramp(s, _is_orange, [P.CLOTH_YELLOW[0], P.CLOTH_YELLOW[1], P.CLOTH_YELLOW[2]])


def _fix_ranch(s):
    _hue_to_ramp(s, _is_pink, [P.STONE[1], P.STONE[2], P.STONE[3]])


def _fix_bigram(s):
    """Print-shop type blocks on the fascia spell BIGRAMS."""
    import stage2
    row = 67
    cream = [x for x in range(s.w) if s.get(x, row)[3] == 255 and sum(s.get(x, row)[:3]) > 600]
    runs = []
    for x in cream:
        if runs and x == runs[-1][1] + 1:
            runs[-1][1] = x
        else:
            runs.append([x, x])
    runs = [r for r in runs if r[1] - r[0] >= 7]
    for ch, (a, b) in zip('BIGRAMS', runs):
        g = stage2.FONT.F5[ch]
        gw = len(g[0])
        x0 = (a + b + 1 - gw) // 2
        stage2.text5(s, x0, 63, ch, P.CLOTH_GREEN[0], P.CLOTH_YELLOW[0])


FIXES.update({'campus_hq': _fix_hq, 'house_ranch': _fix_ranch, 'gym_bigram': _fix_bigram})


def _fix_gradient(s):
    """Re-carve the pediment relief crisply: a loss curve sliding downhill to
    a flat minimum, with an arrowhead and a ball (gradient descent)."""
    from collections import Counter
    box = [(x, y) for y in range(30, 45) for x in range(40, 73)]
    cnt = Counter(s.get(x, y) for x, y in box if s.get(x, y)[3] == 255)
    light = [c for c, _ in cnt.most_common(6) if sum(c[:3]) > 520]
    base = light[0]
    shade = light[1] if len(light) > 1 else base
    # inner triangle (apex ~ (56,27), base y=44, half-width grows 1.2 px/row)
    for y in range(31, 45):
        hw = int((y - 27) * 1.25) - 2
        for x in range(56 - hw, 57 + hw):
            if s.get(x, y)[3] == 255 and sum(s.get(x, y)[:3]) > 420:
                s.set(x, y, base)
    B = P.ROOF_BLUE
    pts = []
    for i in range(0, 25):
        t = i / 24
        x = 44 + i
        y = 33 + round(10 * (1 - (1 - t) ** 2.2))
        pts.append((x, y))
    for x, y in pts:
        s.set(x, y + 1, shade)
        s.set(x, y, B[1])
        s.set(x, y - 1, B[2])
    ex, ey = pts[-1]
    for k in range(1, 4):
        s.set(ex - k + 1, ey - k, B[1]); s.set(ex - k + 1, ey + k, B[1])
    s.set(ex + 1, ey, B[0])
    # the ball rolling down the slope
    bx, by = pts[7]
    s.pmap(bx - 1, by - 4, ['.oo.', 'oYyo', 'oyyo', '.oo.'],
           {'o': P.OUTLINE, 'Y': P.CLOTH_YELLOW[2], 'y': P.CLOTH_YELLOW[1]})


FIXES['gym_gradient'] = _fix_gradient
