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
    face2(im, 33, 11, 9, 17, 4, eyes='round', mouth='smile', age=True, shade=(236, 158, 116))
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
