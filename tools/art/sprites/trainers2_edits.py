"""SPR-B per-sprite construction for the battle trainers (registered into trainers2.EDITS).

Each function builds one sprite at native size: reduce the generated source (spr2_<key>), clean it
(palette, coloured outline, speckle), then hand-placed pixels for what a reduction cannot keep:
the face (2-px-tall eyes with a highlight, a mouth), hands the reduction filled with ink, and the
game's capture orb. Coordinates were read off 8-12x grids of the cleaned reduction.
"""
from trainers2 import (edit, from_gen, clean, cap, put, orb, unink, recolor, source, face, widen, bigger_feet, INK)

K = tuple(int(v) for v in INK)


def wheel(im, cx, cy, rim, tyre, spoke, r=6.5):
    """A unicycle wheel drawn at native size: ink rim, tyre, coloured rim, three spokes, hub;
    the inside is open so the background shows through."""
    import math
    px = im.load()
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            if not (0 <= x < im.width and 0 <= y < im.height):
                continue
            d = math.hypot(x - cx, y - cy)
            if d >= r + 0.5:
                continue
            if d >= r - 0.5:
                px[x, y] = K + (255,)
            elif d >= r - 1.5:
                px[x, y] = tuple(tyre) + (255,)
            elif d >= r - 2.4:
                px[x, y] = tuple(rim) + (255,)
            else:
                px[x, y] = (0, 0, 0, 0)
    for a in (90, 30, 150):
        for t in range(1, int(r - 1)):
            for sgn in (1, -1):
                x = round(cx + sgn * t * math.cos(math.radians(a)))
                y = round(cy + sgn * t * math.sin(math.radians(a)))
                px[x, y] = tuple(spoke) + (255,)
    px[cx, cy] = K + (255,)
    for y in range(cy - 8, cy):          # the fork up to the seat
        if px[cx, y][3] == 0 or y > cy - 6:
            px[cx, y] = tuple(rim) + (255,)
    return im


def ball(im, x, y, col, hl=(254, 248, 228)):
    """A 4x4 juggling ball with an ink rim and a top-left highlight."""
    rows = ['.kk.', 'khck', 'kcck', '.kk.']
    return put(im, x, y, rows, {'k': K, 'c': col, 'h': hl})


@edit('trainer_m_front')
def trainer_m():
    im = clean(from_gen('trainer_m_front'))
    P = {'4': (110, 84, 77), 'c': (255, 197, 128), '9': (241, 151, 76)}
    # open throwing hand (the reduction made it an ink lump)
    put(im, 13, 19, ['   44   ', '  4cc44 ', ' 4ccccc4', '4cccccc9', '4ccccc99', '4c9cc99c',
                     ' 4999444', '  444   ', '        '], P)
    put(im, 2, 16, ['         '] * 9, P)      # the generator's ball -> the game's orb
    orb(im, 4, 17)
    return cap(im)


@edit('yilong_front')
def yilong():
    im = clean(from_gen('yilong_front'))
    P = {'0': K, '3': (104, 55, 59), 'e': (255, 198, 130), 'b': (234, 136, 84), 'c': (240, 99, 80),
         'd': (253, 248, 241)}
    # face: the fringe had swallowed it; smug grin, both eyes 2 px tall with a highlight
    put(im, 29, 13, ['0333333333330',
                     '03e33e3e33e30',
                     '0e00eeeee00e0',
                     '0eeeeeeeeeee0',
                     '0e0deeeee0de0',
                     '0e00eeeee00e0',
                     '0beeeeeeeeeb0',
                     '.0bee000ceb0.',
                     '..0beeeebb0..',
                     '...00bbb00...'], P)
    # jacket a step lighter so the black tee and the arms read against it
    im = recolor(im, [((104, 55, 59), (132, 78, 72)), ((75, 49, 73), (96, 60, 70))])
    orb(im, 46, 17)
    return cap(im)


@edit('trainer_f_front')
def trainer_f():
    im = clean(from_gen('trainer_f_front'))
    im = unink(im, (12, 19, 20, 28), (255, 210, 166))     # the pointing hand
    orb(im, 46, 24)
    return cap(im)


@edit('rumelhart_front', 'leader_rumelhart_front')
def rumelhart():
    im = clean(from_gen('rumelhart_front'))
    face(im, 31, 12, 10, 17, 4, (255, 196, 127), (249, 162, 87), brow=(109, 73, 63), eye_dx=1)
    W = {'w': (253, 243, 228)}
    put(im, 39, 23, ['..w...w..', 'wwww.wwww', '..w...w..'], W)   # chained chalk arrows on the slate
    put(im, 18, 11, ['ww', 'ww'], W)                              # the chalk stick
    return cap(im)


@edit('hinton_front')
def hinton():
    im = clean(from_gen('hinton_front'))
    face(im, 36, 11, 9, 16, 5, (255, 188, 116), (232, 129, 67), brow=(206, 180, 179), eye_dx=1)
    put(im, 33, 17, ['b'], {'b': (206, 180, 179)})                # old mouth left under the chin
    return cap(im)


@edit('shannon_front', 'leader_shannon_front')
def shannon():
    im = clean(from_gen('shannon_front'))
    face(im, 32, 17, 15, 21, 4, None, None, brow='auto', eye_dx=1)
    wheel(im, 30, 57, (255, 212, 14), (66, 52, 67), (179, 156, 146))
    for x, y, c in ((15, 14, (220, 80, 80)), (28, 3, (60, 100, 220)), (42, 12, (255, 212, 14))):
        ball(im, x, y, c)
    return cap(im)


@edit('vaswani_front')
def vaswani():
    im = clean(from_gen('vaswani_front'))
    face(im, 38, 13, 11, 16, 4, None, None, brow='auto', eye_dx=1, mouth_dy=4, taper=0)
    return cap(im)


@edit('bengio_front')
def bengio():
    im = clean(from_gen('bengio_front'))
    face(im, 33, 12, 10, 18, 4, None, None, brow=(70, 60, 66), eye_dx=1)
    return cap(im)


@edit('ioffe_front')
def ioffe():
    im = clean(from_gen('ioffe_front'))
    face(im, 32, 12, 10, 17, 4, None, None, brow='auto', eye_dx=1)
    return cap(im)


@edit('sennrich_front')
def sennrich():
    im = clean(from_gen('sennrich_front'))
    face(im, 34, 12, 10, 18, 4, None, None, brow='auto', eye_dx=1)
    return cap(im)


@edit('radford_front')
def radford():
    im = clean(from_gen('radford_front'))
    face(im, 35, 13, 11, 19, 4, None, None, brow='auto', eye_dx=1)
    return cap(im)


@edit('howard_front')
def howard():
    im = clean(from_gen('howard_front'))
    face(im, 33, 11, 9, 16, 6, None, None, eye_dx=2, glasses=(120, 120, 140))
    # the blond hair merged into the skin ramp: repaint it (short, swept, lit from the left)
    H = {'h': (250, 216, 104), 's': (214, 158, 58), 'k': (169, 97, 55)}
    put(im, 29, 5, ['khhhhk...', 'hhhhhhhs.', 'hhhhhhhhs', 'hshhhsshhs'], H)
    put(im, 26, 8, ['khhhsh'], H)
    put(im, 37, 8, ['shhs', '.shh'], H)
    put(im, 27, 9, ['hs.....s.hs.s'], H)
    return cap(im)


@edit('russell_front')
def russell():
    im = clean(from_gen('russell_front'))
    face(im, 35, 13, 10, 19, 5, None, None, brow='auto', eye_dx=1)
    return cap(im)


@edit('director_norm_front')
def director_norm():
    im = clean(from_gen('director_norm_front'))
    face(im, 34, 13, 10, 18, 4, None, None, brow='auto', eye_dx=1, mouth='calm')
    return cap(im)


@edit('vandenoord_front')
def vandenoord():
    im = clean(from_gen('vandenoord_front'))
    face(im, 38, 13, 10, 18, 4, None, None, brow='auto', eye_dx=1, mouth='grin')
    return cap(im)


@edit('li_front')
def li():
    im = clean(from_gen('li_front'))
    face(im, 36, 13, 11, 19, 4, None, None, brow='auto', eye_dx=1)
    return cap(im)


@edit('admin_margin_front')
def admin_margin():
    im = clean(from_gen('admin_margin_front'))
    face(im, 35, 14, 12, 19, 4, None, None, brow='auto', eye_dx=1, mouth='calm')
    return cap(im)


@edit('turing_front')
def turing():
    im = clean(from_gen('turing_front'))
    face(im, 34, 14, 12, 19, 5, None, None, brow='auto', eye_dx=1)
    return cap(im)


@edit('overfit_admin_front')
def overfit_admin():
    im = clean(from_gen('overfit_admin_front'))
    face(im, 34, 13, 11, 18, 4, None, None, brow='auto', eye_dx=1)
    return cap(im)


@edit('overfit_grunt_m_front')
def overfit_grunt_m():
    im = clean(from_gen('overfit_grunt_m_front'))
    face(im, 34, 15, 14, 21, 4, None, None, eye_dx=1, mouth='grin')
    return cap(im)


@edit('ace_f_front')
def ace_f():
    im = clean(from_gen('ace_f_front'))
    face(im, 36, 14, 13, 19, 4, None, None, eye_dx=1)
    return cap(im)


@edit('overfit_grunt_f_front')
def overfit_grunt_f():
    im = clean(from_gen('overfit_grunt_f_front'))
    face(im, 33, 15, 14, 20, 4, None, None, eye_dx=1)
    return cap(im)


@edit('scholar_front')
def scholar():
    im = clean(from_gen('scholar_front'))
    face(im, 34, 13, 12, 19, 5, None, None, eye_dx=2, glasses=(90, 70, 60))
    return cap(im)


@edit('player_front')
def player_front():
    im = clean(from_gen('player_front', box=(62, 92), size=(64, 96)))
    face(im, 35, 15, 14, 21, 4, None, None, brow='auto', eye_dx=1, mouth='grin')
    return cap(im)


@edit('ace_m_front')
def ace_m():
    im = clean(from_gen('ace_m_front'))
    face(im, 33, 15, 14, 21, 4, None, None, eye_dx=1, mouth='grin')
    return cap(im)


@edit('kid_scientist_front')
def kid_scientist():
    im = clean(from_gen('kid_scientist_front', box=(56, 50)))     # a child: shorter than the adults
    face(im, 35, 23, 21, 28, 4, None, None, eye_dx=1, mouth='grin')
    return cap(im)


@edit('ninja_student_front')
def ninja_student():
    im = clean(from_gen('ninja_student_front', box=(60, 54)))     # a teen: a head shorter
    face(im, 36, 22, 21, 27, 4, None, None, eye_dx=1)
    return cap(im)


@edit('engineer_front')
def engineer():
    im = clean(from_gen('engineer_front'))
    face(im, 35, 13, 12, 19, 4, None, None, eye_dx=1, mouth='grin')
    return cap(im)


@edit('commuter_f_front')
def commuter_f():
    im = clean(from_gen('commuter_f_front'))
    face(im, 35, 15, 13, 20, 4, None, None, eye_dx=1)
    return cap(im)


# ---- clean-only (owner-liked portraits, and portraits no trainer uses yet): palette, coloured
# outline, de-speckle; karpathy/prof also get a wider stance and bigger shoes (no redraw).

@edit('karpathy_front')
def karpathy():
    im = source('karpathy_front')
    im = widen(im, 32, 44, 2)
    im = bigger_feet(im, rows=3, grow=1, cx=33)
    return cap(clean(im))


@edit('prof_front')
def prof():
    im = source('prof_front')
    im = bigger_feet(im, rows=3, grow=1)
    return cap(clean(im))


@edit('hiker_front')
def hiker():
    im = clean(from_gen('hiker_front'))
    face(im, 29, 13, 11, 14, 3, None, None, eye_dx=1, taper=0, mouth='grin', nose=False)
    return cap(im)


@edit('trainer_back')
def trainer_back():
    """4 frames (idle, wind-up with the orb, release, follow-through) from one generated strip."""
    from trainers2 import back_from_gen
    im = clean(back_from_gen())
    put(im, 110, 10, [' ' * 8] * 6, {})
    orb(im, 111, 11)                        # wind-up: the game's orb in hand
    put(im, 189, 2, [' ' * 11] * 10, {})    # release: Stage.ts spawns the flying orb itself
    # follow-through: an open hand with fingers instead of the reduction's ink lump (round 2)
    put(im, 247, 47, ['7eeeeeee7', '7eeeeeee7', '.7eeeeee7', '.7e7e7e7.', '..7.7.7..', '         ',
                      '         '], {'7': (107, 58, 43), 'e': (255, 195, 120)})
    return cap(im)
