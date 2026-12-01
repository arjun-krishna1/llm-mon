"""SPR-B round 3 (critic 1, docs/reviews/SPRITES2_CRITIQUE_PEOPLE.md): round-2 poses kept and fixed in place,
heights varied by build (52-64 px adults, kids 44-50), more face templates, dark costumes outlined in a
darker cloth tone, map/battle colours settled (canonical list in SPRITES2_NOTES.md), misread props redrawn
at native size, derivative costumes replaced. Registered after trainers2_r2, so it overrides it per key."""
from trainers2 import (edit, from_gen, clean, cap, put, orb, unink, recolor, source, face2, widen,
                       bigger_feet, remap_ramp, is_skin, INK)

K = tuple(int(v) for v in INK)
SKIN_SH = (236, 158, 116)
# canonical skin ramps shared with the overworld sheets (dark -> light)
SKIN_MED_BROWN = [(120, 70, 46), (164, 102, 66), (198, 134, 92), (222, 164, 118)]
SKIN_DARK_BROWN = [(78, 46, 36), (112, 68, 48), (146, 94, 64), (176, 122, 86)]
BLACK_HAIR = [(58, 50, 64), (80, 72, 90), (108, 98, 118)]   # 'black' with a blue-grey sheen (above ink)


def r3(key, h, ver='spr3', w=62, dark=True, size=(64, 64), crop_top=0.0, old_h=None, old_w=None):
    """The source reduced at this character's height, plus the round-2 reduction (60 px) whose face
    geometry the round-2 file measured: geo() maps round-2 coordinates onto the new scale."""
    old = from_gen(key, box=(old_w or w, old_h or (60 if size == (64, 64) else 92)), size=size, ver=ver,
                   crop_top=crop_top)
    im = clean(from_gen(key, box=(w, h), size=size, ver=ver, crop_top=crop_top), soft_folds=True,
               dark_cloth=dark)
    ob, nb = old.getbbox(), im.getbbox()
    k = (nb[3] - nb[1]) / (ob[3] - ob[1])

    def geo(cx, ey, top, bottom, hw):
        X = lambda x: round(nb[0] + (x - ob[0]) * k)
        Y = lambda y: round(nb[3] - (ob[3] - y) * k)
        return X(cx), Y(ey), Y(top), Y(bottom), max(3, round(hw * min(1.0, k + 0.1)))
    return im, geo


def recolor_box(im, pairs, box):
    px = im.load()
    x0, y0, x1, y1 = box
    m = {tuple(f): tuple(t) for f, t in pairs}
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = px[x, y]
            if c[3] and c[:3] in m:
                px[x, y] = m[c[:3]] + (255,)
    return im


def is_skin2(r, g, b):
    """Skin, not orange cloth: green 55-90% of red, blue at least 35% of red."""
    return (r > 120) & (g > 0.55 * r) & (g < 0.9 * r) & (b > 0.35 * r) & (b < 0.8 * r)


def big_orb(im, x, y):
    """The capture orb at 8 px (gold top, grey band, teal bottom, ink rim)."""
    P = {'o': K, 'y': (232, 184, 48), 'Y': (252, 224, 112), 'g': (120, 132, 148), 'w': (220, 228, 234),
         't': (42, 148, 144), 'T': (28, 106, 108)}
    return put(im, x, y, ['.oooooo.', 'oYYyyyyo', 'oYyyyyyo', 'ogwggggo', 'otttttTo', 'otttTTTo',
                          'oTTTTTTo', '.oooooo.'], P)


@edit('yilong_front')
def yilong():
    im, g = r3('yilong_front', 60)
    im = widen(im, 37, 21, 2, 40)            # 2 px broader jacket shoulders (critic #13)
    face2(im, *g(40, 14, 12, 18, 4), eyes='round', brows='raised', mouth='smirk')
    big_orb(im, 19, 9)
    return cap(im)


@edit('bengio_front')
def bengio():
    im, g = r3('bengio_front', 57)
    face2(im, *g(34, 12, 10, 18, 5), eye_dx=2, glasses=(176, 150, 120), mouth='gentle', age=True,
          shade=SKIN_SH)
    im = cap(im)
    # the dark blob by his ear (read as a headset): grey curls instead
    recolor_box(im, [((72, 47, 58), (155, 119, 108))], (39, 13, 42, 18))
    return cap(im)


@edit('ioffe_front')
def ioffe():
    im, g = r3('ioffe_front', 60)
    im = remap_ramp(im, lambda r, gg, b: (r >= gg) & (r < 190) & ~is_skin2(r, gg, b),
                    [(58, 50, 64), (66, 58, 74), (84, 76, 96)], box=(24, 8, 44, 15))      # black hair, as on the map
    face2(im, *g(35, 16, 15, 21, 4), eyes='focus', brows='furrow', mouth='smirk', shade=SKIN_SH)
    # three separate stacked blocks (two tones each, gaps between) instead of one blue bar
    put(im, 12, 0, [' ' * 15] * 15, {})
    B = {'k': K, 'L': (122, 187, 248), 'M': (65, 145, 255), 'D': (28, 90, 189)}
    for y in (2, 7, 12):
        put(im, 17, y, ['kkkkkk', 'kLLLMk', 'kMMDDk', 'kkkkkk'], B)
    return cap(im)


@edit('vandenoord_front')
def vandenoord():
    im, g = r3('vandenoord_front', 59)
    cx, ey, top, bottom, hw = g(39, 12, 10, 18, 4)
    face2(im, cx, ey, top, bottom, hw, eyes='closed', mouth='grin', shade=SKIN_SH,
          beard=(226, 170, 56), beard_from=ey + 4)          # canon: a short blond beard
    # the tuning fork: a U with two parallel tines and a stem (it read as scissors)
    put(im, 8, 3, [' ' * 17] * 15, {})
    put(im, 8, 18, [' ' * 8], {})
    F = {'k': K, 'w': (226, 232, 240), 'g': (150, 158, 176), 'a': (120, 200, 210)}
    put(im, 17, 5, ['kw..wk', 'kw..wk', 'kw..wk', 'kw..wk', 'kw..wk', 'kw..wk', 'kw..wk', 'kw..wk',
                    'kwwwwk', '.kggk.', '.kggk.', '.kggk.', '.kggk.'], F)
    put(im, 12, 4, ['.a', 'a.', 'a.', '.a'], F)       # a little sound arc
    return cap(im)


@edit('vaswani_front')
def vaswani():
    im, g = r3('vaswani_front', 63)
    im = remap_ramp(im, is_skin2, SKIN_MED_BROWN, box=(34, 4, 56, 40))
    recolor_box(im, [((109, 69, 67), BLACK_HAIR[1]), ((64, 43, 57), BLACK_HAIR[0])], (30, 0, 60, 24))
    face2(im, *g(44, 12, 10, 18, 4), eyes='round', mouth='smile', beard=BLACK_HAIR[0], beard_from=g(0, 16, 0, 0, 0)[1],
          skin=SKIN_MED_BROWN[2], shade=SKIN_MED_BROWN[1], hl=(250, 246, 240))
    return cap(im)


@edit('howard_front')
def howard():
    im, g = r3('howard_front', 58)
    face2(im, *g(34, 13, 11, 19, 5), eye_dx=2, glasses=(170, 150, 130), mouth='smile', shade=SKIN_SH)
    im = cap(im)
    # round 4: short sandy hair with a receding line (hair band on top, 2 rows of forehead, 2-3 px at
    # the sides), not the near-bald dome of round 3
    Hh = {'4': (110, 81, 78), 'H': (178, 134, 78), 'h': (128, 92, 54), 'e': (255, 190, 132), ' ': None}
    put(im, 22, 5, [' ' * 20], {})
    put(im, 29, 6, ['444444'], Hh)
    put(im, 27, 7, ['4hHHHHHHh4'], Hh)
    put(im, 25, 8, ['4hHHHHHHHHHHh4'], Hh)
    put(im, 24, 9, ['4HHHeeeeeeeeHHH4'], Hh)
    put(im, 23, 10, ['4HHheeeeeeeeehHH4'], Hh)
    put(im, 23, 11, ['4HHheeeeeeeeeehH4'], Hh)
    put(im, 24, 12, ['4Hheeeeeeeeeeeh4'], Hh)
    put(im, 24, 13, ['4Hh'], Hh)
    put(im, 24, 14, ['4h'], Hh)
    return cap(im, keep=[Hh['H'], Hh['h']])


@edit('russell_front')
def russell():
    im, g = r3('russell_front', 62)
    face2(im, *g(34, 12, 10, 18, 4), eyes='round', brows='arch', mouth='gentle', age=True, shade=SKIN_SH)
    return cap(im)


@edit('li_front')
def li():
    im, g = r3('li_front', 58)
    recolor_box(im, [((117, 61, 77), BLACK_HAIR[1]), ((100, 58, 70), BLACK_HAIR[1]),
                     ((192, 116, 105), BLACK_HAIR[2]), ((74, 42, 57), BLACK_HAIR[0])], (18, 4, 44, 24))
    face2(im, *g(33, 13, 11, 19, 4), eyes='round', lashes=True, mouth='smile', shade=SKIN_SH)
    return cap(im)


@edit('admin_margin_front')
def admin_margin():
    im, g = r3('admin_margin_front', 59)
    # the maroon admin coat of her map sprite (gold trim kept)
    im = remap_ramp(im, lambda r, gg, b: (r > 170) & (gg > 150) & (b > 140) & (abs(r - b) < 60),
                    [(102, 30, 46), (132, 42, 58), (164, 62, 76)], box=(0, 21, 63, 63))
    face2(im, *g(33, 15, 13, 20, 4), eyes='bored', lashes=True, mouth='calm', shade=SKIN_SH)
    return cap(im)


@edit('overfit_grunt_m_front')
def overfit_grunt_m():
    im, g = r3('overfit_grunt_m_front', 57)
    im = remap_ramp(im, is_skin2, SKIN_MED_BROWN)
    im = remap_ramp(im, lambda r, gg, b: (r > 190) & (gg > 180) & (b > 170),       # gold headband (map)
                    [(196, 128, 0), (232, 172, 20), (255, 210, 70)], box=(22, 9, 48, 19))
    face2(im, *g(35, 19, 18, 25, 4), eyes='focus', brows='none', mouth='shout', skin=SKIN_MED_BROWN[2],
          shade=SKIN_MED_BROWN[1])
    return cap(im)


@edit('overfit_grunt_f_front')
def overfit_grunt_f():
    im, g = r3('overfit_grunt_f_front', 56)
    face2(im, *g(32, 16, 14, 21, 4), eyes='wink', lashes=True, mouth='pout', shade=SKIN_SH)
    return cap(im)


@edit('ace_m_front')
def ace_m():
    im, g = r3('ace_m_front', 59)
    face2(im, *g(36, 16, 14, 21, 4), eyes='wide', brows='arch', mouth='open', shade=SKIN_SH)
    return cap(im)


@edit('scholar_front')
def scholar():
    im, g = r3('scholar_front', 56)
    face2(im, *g(34, 15, 13, 21, 5), eye_dx=2, glasses=(176, 150, 120), eyes='focus', mouth='calm',
          shade=SKIN_SH)
    return cap(im)


@edit('turing_front')
def turing():
    im, g = r3('turing_front', 60)
    face2(im, *g(34, 12, 10, 19, 4), eyes='focus', brows='arch', mouth='open', shade=SKIN_SH)
    return cap(im)


@edit('commuter_f_front')
def commuter_f():
    im, g = r3('commuter_f_front', 57)
    face2(im, *g(33, 15, 13, 20, 4), eyes='wide', lashes=True, brows='arch', mouth='open', shade=SKIN_SH)
    return cap(im)


@edit('radford_front')
def radford():
    im, g = r3('radford_front', 61)
    face2(im, *g(38, 13, 11, 19, 4), eyes='round', mouth='gentle', shade=SKIN_SH)
    # the scroll: rolled ends top and bottom and lines of 'text' (it read as a plank)
    S = {'5': (110, 91, 89), 'd': (253, 220, 166), 'b': (249, 189, 122), '9': (220, 184, 146),
         '7': (147, 132, 139)}
    for i, y in enumerate(range(25, 54, 3)):
        put(im, 20, y, ['7.77.' if i % 2 else '77.7.'], S)
    put(im, 18, 17, ['.555555.', '5dddddb5', '5bd99db5', '.555555.'], S)
    put(im, 17, 55, ['.5555555.', '5ddddddb5', '5bb999bb5', '.5555555.'], S)
    return cap(im)


@edit('hiker_front')
def hiker():
    im, g = r3('hiker_front', 62)
    cx, ey, top, bottom, hw = g(31, 11, 10, 18, 4)
    face2(im, cx, ey, top, bottom, hw, eyes='squint', brows='none', mouth='grin', beard=(128, 72, 44),
          beard_from=ey + 5, shade=SKIN_SH, taper=1)
    return cap(im)


@edit('engineer_front')
def engineer():
    im, g = r3('engineer_front', 60)
    im = remap_ramp(im, is_skin2, SKIN_DARK_BROWN)
    recolor_box(im, [((255, 200, 8), (250, 128, 26))], (0, 0, 63, 20))      # orange hard hat, as on the map
    face2(im, *g(35, 18, 16, 24, 4), eyes='round', mouth='grin', skin=SKIN_DARK_BROWN[3],
          shade=SKIN_DARK_BROWN[1])
    return cap(im)


@edit('player_front')
def player_front():
    im, g = r3('player_front', 92, size=(64, 96), dark=False)
    face2(im, *g(35, 19, 17, 25, 4), eyes='round', mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('kid_scientist_front')
def kid_scientist():
    im, g = r3('kid_scientist_front', 46, w=56, old_h=50)        # a child: 46 px
    face2(im, *g(35, 23, 21, 28, 4), eyes='closed', mouth='grin', shade=SKIN_SH)
    im = cap(im)
    cx, ey = g(35, 23, 0, 0, 0)[:2]
    # goggles pushed up: light lenses in a dark frame, two rows clear above the eyes
    G = {'k': K, 'L': (176, 216, 236), 'w': (246, 250, 252)}
    put(im, cx - 7, ey - 6, ['..kkkk.kkkk...', 'kkkLLwkkLLwkkk', '..kLLLk.kLLLk.', '..kkkk.kkkk...'], G)
    return cap(im)


@edit('ninja_student_front')
def ninja_student():
    """Keep the kick; an original kit: a short teal dojo jacket, yellow belt, dark trousers and a
    topknot (no trailing red headband)."""
    im, g = r3('ninja_student_front', 52, old_h=54)
    im = remap_ramp(im, lambda r, gg, b: (b > r + 10) & (b > 60) & (r < 120),       # navy gi -> teal
                    [(18, 84, 92), (28, 120, 124), (60, 164, 160)], box=(0, 20, 63, 44))
    im = remap_ramp(im, lambda r, gg, b: (r > gg + 20) & (r > 100) & (b < 90) & ~is_skin2(r, gg, b),
                    [(170, 120, 10), (230, 180, 30), (255, 222, 90)], box=(20, 30, 50, 44))   # belt
    face2(im, *g(38, 21, 20, 27, 4), eyes='focus', brows='furrow', mouth='shout', shade=SKIN_SH)
    im = cap(im)
    from collections import Counter
    px = im.load()
    hair = Counter(px[x, y] for y in range(11, 17) for x in range(31, 43) if px[x, y][3] and
                   40 < sum(px[x, y][:3]) / 3 < 150 and px[x, y][0] > px[x, y][2]).most_common(2)
    h1, h2 = hair[0][0], (hair[1][0] if len(hair) > 1 else hair[0][0])
    red = lambda c: c[3] and c[0] > 150 and c[1] < 90 and c[2] < 90
    for y in range(16, 32):           # headband tails gone, the band itself becomes hair
        for x in range(20, 64):
            if red(px[x, y]):
                px[x, y] = (0, 0, 0, 0) if x > 42 else h1
    for y in range(14, 30):
        for x in range(44 if y < 25 else 47, 64):
            px[x, y] = (0, 0, 0, 0)
    put(im, 48, 27, [' ' * 8] * 7, {})
    put(im, 35, 9, ['.kkk.', 'khhHk', 'khhhk', '.khk.'], {'k': K, 'h': h1[:3], 'H': h2[:3]})   # topknot
    return cap(im)


@edit('shannon_front', 'leader_shannon_front')
def shannon():
    """Larger: the juggling balls are cropped off the source before reduction and redrawn lower."""
    from trainers2_edits import ball, wheel
    im = clean(from_gen('shannon_front', box=(62, 61), ver='spr3', crop_top=0.12), soft_folds=True,
               dark_cloth=True)
    face2(im, 33, 10, 8, 15, 4, eyes='round', brows='arch', mouth='smile', shade=SKIN_SH)   # round 4: no caricature
    # a clean 14-px wheel with four spokes; the red shoes on the pedals are put back on top
    px = im.load()
    shoes = {(x, y): px[x, y] for y in range(46, 58) for x in range(18, 46)
             if px[x, y][3] and px[x, y][0] > 140 and px[x, y][1] < 100}
    for y in range(49, 64):
        for x in range(23, 43):
            px[x, y] = (0, 0, 0, 0)
    wheel_clean(im, 32, 58, 5.5)                 # round 4: smaller, below the pedalling feet
    for (x, y), c in shoes.items():
        px[x, y] = c
    for x, y, c in ((14, 10, (220, 80, 80)), (46, 9, (60, 100, 220)), (19, 2, (255, 212, 14))):
        ball(im, x, y, c)
    return cap(im, keep=[(220, 80, 80), (60, 100, 220), (255, 212, 14), (254, 248, 228)])


def wheel_clean(im, cx, cy, r):
    """Ink rim, dark tyre, yellow rim, four straight spokes (+), hub, fork up to the seat."""
    import math
    px = im.load()
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            if not (0 <= x < im.width and 0 <= y < im.height):
                continue
            d = math.hypot(x - cx, y - cy)
            if d < r + 0.5:
                px[x, y] = K + (255,) if d >= r - 0.5 else (66, 52, 67, 255) if d >= r - 1.5 else \
                    (255, 212, 14, 255) if d >= r - 2.5 else (0, 0, 0, 0)
    for t in range(1, int(r - 2)):
        for dx, dy in ((t, 0), (-t, 0), (0, t), (0, -t)):
            px[cx + dx, cy + dy] = (179, 156, 146, 255)
    px[cx, cy] = K + (255,)
    for y in range(cy - int(r) - 6, cy - int(r) + 1):
        px[cx, y] = (255, 212, 14, 255)
        px[cx - 1, y] = K + (255,)
        px[cx + 1, y] = K + (255,)


# ---- round 3 regenerations (spr4_*): new costumes / wider poses / the unused portraits redrawn
def r4(key, h, dark=True, w=62):
    return clean(from_gen(key, box=(w, h), ver='spr4'), soft_folds=True, dark_cloth=dark)


@edit('hinton_front')
def hinton():
    im = r4('hinton_front', 64)                    # tall
    face2(im, 38, 8, 5, 14, 5, eyes='squint', mouth='gentle', age=True, shade=SKIN_SH)
    return cap(im)


@edit('trainer_f_front')
def trainer_f():
    im = r4('trainer_f_front', 54)
    face2(im, 32, 20, 17, 25, 4, eyes='round', lashes=True, mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('sennrich_front')
def sennrich():
    im = r4('sennrich_front', 58)
    face2(im, 37, 14, 12, 21, 4, eyes='squint', mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('rival_front')
def rival_front():
    im = r4('rival_front', 54)
    face2(im, 26, 15, 12, 21, 4, eyes='round', lashes=True, mouth='smirk', shade=SKIN_SH)
    return cap(im)


@edit('director_norm_front')
def director_norm():
    im = r4('director_norm_front', 53)             # short and round
    face2(im, 35, 18, 16, 25, 5, eye_dx=2, glasses=(150, 140, 150), eyes='bored', mouth='smirk',
          shade=SKIN_SH)
    return cap(im)


@edit('trainer_m_front')
def trainer_m():
    im = r4('trainer_m_front', 52)                 # a youngster
    face2(im, 37, 23, 21, 28, 4, eyes='focus', mouth='shout', shade=SKIN_SH)
    big_orb(im, 7, 18)                              # just leaving his hand
    return cap(im)


@edit('rumelhart_front', 'leader_rumelhart_front')
def rumelhart():
    im = r4('rumelhart_front', 59)
    face2(im, 39, 11, 9, 17, 4, eyes='round', mouth='gentle', shade=SKIN_SH)
    # thick chalk: three nodes linked by arrows (the chain rule), legible at 1x
    put(im, 11, 18, ['.w.....w.....w.', 'w.wwwww.wwwww.w', '.w.....w.....w.'], {'w': (250, 246, 236)})
    return cap(im)


@edit('kaiming_front')
def kaiming():
    im = r4('kaiming_front', 60)
    face2(im, 33, 11, 9, 17, 5, eye_dx=2, glasses=(176, 150, 120), mouth='smile', shade=SKIN_SH)
    return cap(im)


@edit('overfit_admin_front')
def overfit_admin():
    im = r4('overfit_admin_front', 62)
    face2(im, 32, 14, 11, 20, 4, eyes='narrow', brows='raised', mouth='smirk', shade=SKIN_SH)
    return cap(im)


@edit('ace_f_front')
def ace_f():
    im = r4('ace_f_front', 58)
    face2(im, 29, 12, 10, 18, 4, eyes='round', lashes=True, mouth='smile', shade=SKIN_SH)
    return cap(im)


@edit('sensei_cmp_front')
def sensei_cmp():
    im = r4('sensei_cmp_front', 56)
    face2(im, 37, 12, 10, 16, 4, eyes='closed', brows='flat', brow=(244, 244, 240), mouth='none',
          beard=(236, 236, 232), beard_from=15, shade=SKIN_SH, taper=0)
    return cap(im)


@edit('tess_front')
def tess():
    im = r4('tess_front', 57)
    face2(im, 33, 17, 15, 23, 5, eye_dx=2, glasses=(150, 110, 90), mouth='smile', shade=SKIN_SH)
    return cap(im)


@edit('trainer_back')
def trainer_back():
    """Kept (critic: good, matches the map player); round 3: the hoodie is outlined in a dark orange
    instead of ink, and the wind-up orb is 8 px."""
    import numpy as np
    from trainers2 import back_from_gen, outline_mask, is_ink
    from PIL import Image
    im = clean(back_from_gen())
    put(im, 110, 10, [' ' * 8] * 6, {})
    put(im, 189, 2, [' ' * 11] * 10, {})
    put(im, 247, 47, ['7eeeeeee7', '7eeeeeee7', '.7eeeeee7', '.7e7e7e7.', '..7.7.7..', '         ',
                      '         '], {'7': (107, 58, 43), 'e': (255, 195, 120)})
    a = np.array(im)
    edge = outline_mask(a)
    H, W = a.shape[:2]
    orange = lambda c: c[0] > 150 and 40 < c[1] < 150 and c[2] < 60
    for y, x in zip(*np.nonzero(edge)):
        if not is_ink(a[y, x, :3]) or y >= H - 1:
            continue
        nb = [a[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1))
              if 0 <= y + dy < H and 0 <= x + dx < W and a[y + dy, x + dx, 3]]
        if sum(orange(c) for c in nb) >= 2:
            a[y, x, :3] = (132, 46, 20)
    im = Image.fromarray(a).copy()
    big_orb(im, 109, 8)
    return cap(im)


@edit('karpathy_front')
def karpathy():
    """Clean-only portrait (owner-liked): the critic's MINIMAL fix by hand at native size, no redraw.
    Glasses become a thin light-brown frame with the eyes visible behind them; the smeared mouth a
    small closed smile; coat speckle merged into three tones with the cast's blue-grey outline.
    The head is NOT enlarged (that waits for the owner)."""
    im = source('karpathy_front')
    im = widen(im, 32, 44, 2)
    im = bigger_feet(im, rows=3, grow=1, cx=33)
    im = cap(clean(im, soft_folds=True))
    im = coat3(im, (16, 15, 64, 64))
    im = coat3_peach(im, (14, 26, 56, 50))
    F = {'f': (160, 110, 76), '0': K, '8': (240, 244, 250), 'e': (255, 215, 173), '9': (196, 112, 84)}
    put(im, 30, 9, ['f08ff08f', 'f00fe00f', '.ffeeff.'], F)
    put(im, 33, 12, ['999'], F)
    return cap(im)


def coat3(im, box=(0, 0, 64, 96)):
    """Lab coat speckle (peach/brown/grey bits inside the white) -> three tones: white, pale cool grey,
    blue-grey shadow; its outline -> the cast's blue-grey outline tone."""
    import numpy as np
    from PIL import Image
    a = np.array(im).astype(int)
    x0, y0, x1, y1 = box
    sub = a[y0:y1, x0:x1]
    r, g, b, al = (sub[..., i] for i in range(4))
    lum = (r * 3 + g * 4 + b * 2) / 9
    lightish = (al > 0) & (lum > 150) & (abs(r - b) < 70) & ~((r > 200) & (g > 150) & (b < 160) & (r - b > 60))
    out = sub.copy()
    out[lightish & (lum >= 225), :3] = (250, 250, 248)
    out[lightish & (lum >= 190) & (lum < 225), :3] = (214, 220, 230)
    out[lightish & (lum < 190), :3] = (164, 172, 196)
    a[y0:y1, x0:x1] = out
    return Image.fromarray(a.astype(np.uint8)).copy()


def coat3_peach(im, box):
    """Peach shading bits inside the coat (not hands: box excludes them) -> the coat's pale grey."""
    px = im.load()
    x0, y0, x1, y1 = box
    for y in range(y0, y1):
        for x in range(x0, x1):
            c = px[x, y]
            if c[3] and c[0] > 200 and c[1] > 150 and c[0] - c[2] > 50:
                px[x, y] = (214, 220, 230, 255)
    return im


@edit('prof_front')
def prof():
    """Clean-only portrait: the critic's minimal fix by hand. A 1-px outline round the figure (it had
    almost none), hair re-snapped to three browns, glasses as a light frame with the eyes visible,
    a small closed smile instead of the grin behind dark lenses, coat in three tones, no strays."""
    import battle
    im = bigger_feet(source('prof_front'), rows=3, grow=1)
    im = battle.solid_outline(im)
    im = clean(im, soft_folds=True)
    im = recolor_box(im, [((148, 98, 64), (120, 72, 48)), ((224, 156, 116), (176, 108, 76))], (20, 0, 46, 9))
    im = coat3(im, (22, 24, 64, 96))
    im = coat3_peach(im, (23, 25, 60, 76))
    F = {'f': (150, 100, 70), '0': K, '8': (240, 244, 250), 'b': (248, 200, 160), '5': (120, 72, 48),
         '9': (224, 156, 116), 'r': (196, 112, 84)}
    put(im, 29, 10, ['5ffffbbffff5', '5f08fbbf08f5', '5f00fbbf00f5', '5bffbb9bffb5', '.5bbbbbbbb5.',
                     '.5bbrrrbbb5.', '..5bbbbbb5..'], F)
    return cap(im)


# ================= round 4 (critic re-grade): small, precise ======================================
def revert_box(im, key, box):
    """Copy the archived (pre-pass) pixels back inside box: used to restore the owner-liked faces."""
    src = source(key).load()
    px = im.load()
    x0, y0, x1, y1 = box
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px[x, y] = src[x, y]
    return im


@edit('prof_front')
def prof():
    """Clean-only portrait. Round 4: the head from the brow line to the collar is the ARCHIVED face again
    (glasses, eyes and expression untouched); kept from round 3: coat in three tones, hair re-snapped
    to three browns, the outline. Exactly two pixels changed: the outer ends of the old grin's dark
    mouth line become warm skin shade, so the grin reads as a closed smile."""
    import battle
    im = bigger_feet(source('prof_front'), rows=3, grow=1)
    im = battle.solid_outline(im)
    im = clean(im, soft_folds=True, materials=9)
    im = recolor_box(im, [((148, 98, 64), (120, 72, 48)), ((224, 156, 116), (176, 108, 76))], (20, 0, 46, 9))
    im = coat3(im, (22, 24, 64, 96))
    im = coat3_peach(im, (23, 25, 60, 76))
    revert_box(im, 'prof_front', (24, 9, 44, 19))
    put(im, 34, 16, ['r..r'], {'r': (224, 156, 116)})
    return fit_around_face(im, (24, 9, 44, 19), thr=0.012)


@edit('karpathy_front')
def karpathy():
    """Clean-only portrait. Round 4: the archived face again (light grey-blue lens band, archived eyes);
    the only face edit is the dark mouth smear -> a 2-px warm line. Coat clean-up kept; head not enlarged."""
    im = source('karpathy_front')
    im = widen(im, 32, 44, 2)
    im = bigger_feet(im, rows=3, grow=1, cx=33)
    im = clean(im, soft_folds=True, materials=9)
    im = coat3(im, (16, 15, 64, 64))
    im = coat3_peach(im, (14, 26, 56, 50))
    revert_box(im, 'karpathy_front', (27, 4, 40, 14))
    put(im, 34, 12, ['rr'], {'r': (190, 115, 72)})       # an archived warm tone, so no new colour
    return fit_around_face(im, (27, 4, 40, 14))


def fit_around_face(im, box, n=15, thr=0.035):
    """<= n colours without touching the archived face in box: body colours close to a face colour
    snap to it; the rest merge closest-first into the colours left over."""
    import numpy as np
    from PIL import Image
    from trainers2 import oklab, merge_palette
    a = np.array(im)
    x0, y0, x1, y1 = box
    inface = np.zeros(a.shape[:2], bool)
    inface[y0:y1 + 1, x0:x1 + 1] = True
    op = a[..., 3] > 0
    F = sorted({tuple(int(v) for v in c) for c in a[inface & op][:, :3]})
    LF = oklab(np.array(F, float))
    body = op & ~inface
    for c in {tuple(int(v) for v in c) for c in a[body][:, :3]}:
        d = np.sqrt(((LF - oklab(np.array(c, float)[None])[0]) ** 2).sum(-1))
        if d.min() < thr:
            m = body & (a[..., :3] == c).all(-1)
            a[m, :3] = F[int(d.argmin())]
    rest = body & ~np.isin(a[..., :3].reshape(-1, 3).view([('', a.dtype)] * 3).ravel(),
                           np.array(F, a.dtype).view([('', a.dtype)] * 3).ravel()).reshape(a.shape[:2])
    left = n - len(F)
    a = merge_palette(a, rest, max(1, left))
    return Image.fromarray(a).copy()



def _post(key, extra):
    """Round 4: wrap a registered build with a post-pass (after its cap), then re-cap."""
    import trainers2
    base = trainers2.EDITS[key]

    def fn():
        im = base()
        im = extra(im)
        return cap(im)
    trainers2.EDITS[key] = fn


def _hiker_hat(im):
    # an olive bucket hat instead of the red cap (the red cap + beard + pack read as the stock hiker)
    recolor_box(im, [((229, 62, 50), (140, 150, 70)), ((140, 44, 30), (96, 104, 46)), ((84, 46, 53), (62, 66, 34))],
                (24, 2, 40, 9))
    put(im, 37, 8, ['kOOk'], {'k': (62, 66, 34), 'O': (96, 104, 46)})      # brim on the far side
    return im


def _margin_low_bun(im):
    # canon: a dark LOW bun (the generated one sat on top), side fringe, black headset
    put(im, 33, 5, [' ' * 9, ' ' * 9], {})
    put(im, 21, 15, ['.22.', '2772', '2777', '2772', '.22.'], {'2': (83, 37, 42), '7': (113, 50, 49)})
    return im


_post('hiker_front', _hiker_hat)
_post('admin_margin_front', _margin_low_bun)


@edit('commuter_m_front')
def commuter_m():
    """Commuter Sanjay (map body `commuter`): black hair, medium-brown skin, tan trench coat; checking his
    watch with a travel mug (a different pose from commuter_f's phone-and-coffee walk)."""
    im = r4('commuter_m_front', 60)
    for box in ((26, 6, 42, 22), (14, 22, 26, 36), (38, 22, 50, 32)):      # face, mug hand, watch hand
        im = remap_ramp(im, lambda r, g, b: is_skin2(r, g, b) & (r > 150), SKIN_MED_BROWN, box=box)
    im = remap_ramp(im, lambda r, g, b: (r * 3 + g * 4 + b * 2) / 9 < 120, BLACK_HAIR, box=(20, 2, 46, 12))
    face2(im, 33, 14, 12, 20, 4, eyes='focus', brows='furrow', mouth='calm', skin=SKIN_MED_BROWN[2],
          shade=SKIN_MED_BROWN[1])
    return cap(im)
