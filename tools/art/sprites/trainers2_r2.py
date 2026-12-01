"""SPR-B round 2 (lead critique): every trainer re-posed for character (no shared lunge), bigger heads,
faces with per-character expressions (trainers2.face2), interior fold lines softened to tinted tones.
Sources: tools/art/gen/raw/spr3_<key>.png (trainers2_gen.py --r2). Registered after trainers2_edits,
so these functions replace the round-1 builds key by key."""
from trainers2 import (edit, from_gen, clean, cap, put, orb, unink, recolor, source, face2, widen,
                       bigger_feet, INK)

K = tuple(int(v) for v in INK)


def r2(key, box=(62, 60), size=(64, 64)):
    return clean(from_gen(key, box=box, size=size, ver='spr3'), soft_folds=True)


@edit('yilong_front')
def yilong():
    im = r2('yilong_front')
    face2(im, 39, 14, 12, 18, 4, eyes='round', brows='raised', mouth='smirk')
    orb(im, 20, 11)                       # flipped up off his palm
    return cap(im)


@edit('hinton_front')
def hinton():
    im = r2('hinton_front')
    face2(im, 33, 10, 8, 14, 4, eyes='narrow', brows='flat', mouth='smile', age=True, nose=False,
          shade=(236, 158, 116))
    return cap(im)


@edit('rumelhart_front', 'leader_rumelhart_front')
def rumelhart():
    im = r2('rumelhart_front')
    face2(im, 33, 11, 9, 17, 4, eyes='round', mouth='smile', shade=(236, 158, 116))
    # chalk on the slate: two nodes feeding a third (the chain rule's little graph)
    put(im, 32, 21, ['ww....ww', 'wwwwwwww', '.w....w.', '..w..w..', '...ww...', '...ww...'],
        {'w': (253, 243, 228)})
    return cap(im)


@edit('bengio_front')
def bengio():
    im = r2('bengio_front')
    face2(im, 34, 12, 10, 18, 4, eyes='round', brow=(70, 60, 66), mouth='smile', age=True, shade=(236, 158, 116))
    return cap(im)


@edit('ioffe_front')
def ioffe():
    im = r2('ioffe_front')
    face2(im, 35, 16, 15, 21, 4, eyes='focus', brows='furrow', mouth='smile')
    return cap(im)


@edit('vandenoord_front')
def vandenoord():
    im = r2('vandenoord_front')
    face2(im, 39, 12, 10, 18, 4, eyes='closed', mouth='grin')
    return cap(im)


SKIN_SH = (236, 158, 116)


@edit('shannon_front', 'leader_shannon_front')
def shannon():
    from trainers2_edits import ball
    im = r2('shannon_front')
    face2(im, 34, 17, 15, 23, 4, eyes='round', brows='arch', mouth='grin', shade=SKIN_SH)
    from trainers2_edits import wheel
    wheel(im, 32, 58, (255, 212, 14), (66, 52, 67), (179, 156, 146), r=5.5)
    for x, y, c in ((19, 9, (220, 80, 80)), (31, 1, (60, 100, 220)), (44, 8, (255, 212, 14))):
        ball(im, x, y, c)
    return cap(im, keep=[(220, 80, 80), (60, 100, 220), (255, 212, 14), (254, 248, 228)])


@edit('vaswani_front')
def vaswani():
    im = r2('vaswani_front')
    face2(im, 44, 12, 10, 18, 4, eyes='round', mouth='smile', beard=(118, 74, 54), beard_from=16,
          shade=(214, 140, 100))
    return cap(im)


@edit('howard_front')
def howard():
    im = r2('howard_front')
    face2(im, 34, 13, 11, 19, 5, eye_dx=2, glasses=(110, 110, 130), mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('russell_front')
def russell():
    im = r2('russell_front')
    face2(im, 34, 12, 10, 18, 4, eyes='round', brows='arch', mouth='smile', age=True, shade=SKIN_SH)
    return cap(im)


@edit('li_front')
def li():
    im = r2('li_front')
    face2(im, 33, 13, 11, 19, 4, eyes='round', lashes=True, mouth='smile', shade=SKIN_SH)
    return cap(im)


@edit('admin_margin_front')
def admin_margin():
    im = r2('admin_margin_front')
    face2(im, 33, 15, 13, 20, 4, eyes='focus', lashes=True, brows='furrow', mouth='calm', shade=SKIN_SH)
    return cap(im)


@edit('sennrich_front')
def sennrich():
    im = r2('sennrich_front')
    face2(im, 33, 14, 12, 20, 4, eyes='round', mouth='grin', shade=SKIN_SH)
    # the type tray: six light-wood sorts with dark letters (the reduction made it a brown slab)
    T = {'k': K, 'w': (139, 58, 32), 'l': (254, 225, 188), 'd': (93, 52, 50)}
    rows = ['kkkkkkkkkkkkkkkkkkkk',
            'kwwwwwwwwwwwwwwwwwwk',
            'kwllllwwllllwwllllwk',
            'kwldlwwlddlwwlddlwwk',
            'kwdddlwwldlwwwldllwk',
            'kwdldlwwlddlwwlddlwk',
            'kwwwwwwwwwwwwwwwwwwk',
            'kwllllwwllllwwllllwk',
            'kwlddlwwldlwwwlldlwk',
            'kwllllwwldlwwwllllwk',
            'kwlddlwwlllwwwlldlwk',
            'kkkkkkkkkkkkkkkkkkkk']
    put(im, 17, 25, rows, T)
    return cap(im)


@edit('director_norm_front')
def director_norm():
    im = r2('director_norm_front')
    face2(im, 31, 15, 13, 19, 4, eyes='round', brows='raised', mouth='smirk', shade=SKIN_SH)
    return cap(im)


@edit('overfit_grunt_f_front')
def overfit_grunt_f():
    im = r2('overfit_grunt_f_front')
    face2(im, 32, 16, 14, 21, 4, eyes='wink', lashes=True, mouth='pout', shade=SKIN_SH)
    return cap(im)


@edit('radford_front')
def radford():
    im = r2('radford_front')
    face2(im, 38, 13, 11, 19, 4, eyes='round', mouth='smile', shade=SKIN_SH)
    return cap(im)


@edit('overfit_grunt_m_front')
def overfit_grunt_m():
    im = r2('overfit_grunt_m_front')
    face2(im, 35, 19, 18, 25, 4, eyes='focus', brows='none', mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('scholar_front')
def scholar():
    im = r2('scholar_front')
    face2(im, 34, 15, 13, 21, 5, eye_dx=2, glasses=(90, 70, 60), eyes='focus', mouth='calm', shade=SKIN_SH)
    return cap(im)


# Karpathy / the professor stay clean-only (owner-liked portraits): round 2 only softens their fold
# lines to tinted tones like the redrawn set; no redraw, same face and design.
@edit('karpathy_front')
def karpathy():
    im = source('karpathy_front')
    im = widen(im, 32, 44, 2)
    im = bigger_feet(im, rows=3, grow=1, cx=33)
    return cap(clean(im, soft_folds=True))


@edit('prof_front')
def prof():
    im = bigger_feet(source('prof_front'), rows=3, grow=1)
    return cap(clean(im, soft_folds=True))


@edit('turing_front')
def turing():
    im = r2('turing_front')
    face2(im, 34, 12, 10, 19, 4, eyes='focus', brows='arch', mouth='open', shade=SKIN_SH)
    return cap(im)


@edit('overfit_admin_front')
def overfit_admin():
    im = r2('overfit_admin_front')
    face2(im, 30, 10, 8, 15, 4, eyes='narrow', brows='raised', mouth='smirk', shade=SKIN_SH)
    return cap(im)


@edit('ace_m_front')
def ace_m():
    im = r2('ace_m_front')
    face2(im, 36, 16, 14, 21, 4, eyes='round', brows='arch', mouth='open', shade=SKIN_SH)
    return cap(im)


@edit('ace_f_front')
def ace_f():
    im = r2('ace_f_front')
    face2(im, 25, 11, 9, 17, 4, eyes='round', lashes=True, mouth='smile', shade=SKIN_SH)
    return cap(im)


@edit('kid_scientist_front')
def kid_scientist():
    im = r2('kid_scientist_front', box=(56, 50))       # a child: shorter than the adults
    face2(im, 32, 26, 24, 32, 4, eyes='closed', mouth='open', shade=SKIN_SH)
    return cap(im)


@edit('ninja_student_front')
def ninja_student():
    im = r2('ninja_student_front', box=(62, 54))       # a teen: a head shorter
    face2(im, 38, 21, 20, 27, 4, eyes='focus', brows='furrow', mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('commuter_f_front')
def commuter_f():
    im = r2('commuter_f_front')
    face2(im, 33, 15, 13, 20, 4, eyes='round', lashes=True, brows='arch', mouth='open', shade=SKIN_SH)
    return cap(im)


@edit('engineer_front')
def engineer():
    im = r2('engineer_front')
    face2(im, 35, 18, 16, 24, 4, eyes='round', mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('hiker_front')
def hiker():
    im = r2('hiker_front')
    face2(im, 31, 11, 10, 18, 4, eyes='round', brows='none', mouth='grin', beard=(128, 72, 44),
          beard_from=15, shade=SKIN_SH, taper=1)
    return cap(im)


@edit('player_front')
def player_front():
    im = r2('player_front', box=(62, 92), size=(64, 96))
    face2(im, 35, 19, 17, 25, 4, eyes='round', mouth='grin', shade=SKIN_SH)
    return cap(im)


@edit('trainer_f_front')
def trainer_f():
    im = r2('trainer_f_front')
    face2(im, 33, 16, 14, 21, 4, eyes='wink', lashes=True, mouth='grin', shade=SKIN_SH)
    orb(im, 17, 15)                         # held out toward the viewer
    return cap(im)
