#!/usr/bin/env python3
"""ART-S6 battle portraits on the SPR-B standard (trainers2.py): the Victory Road classes.

    python3 tools/art/sprites/trainers2_s6.py --gen KEY [KEY ...] [--force]   # sources (codex)
    python3 tools/art/sprites/trainers2_s6.py [KEY ...]                        # build + pin

Sources: tools/art/gen/raw/spr6_<key>.png, generated with trainers2_gen.LEAD3 (the shared
construction prompt), the accepted trainer_m anchor for line and shading, and the matching
overworld sheet (front frame, 6x) for identity, so map and battle agree. Reduced with
trainers2.from_gen / clean / cap (<= 15 colours, coloured outline, no speckle), the face
placed by hand (face2), written to sprites/battle/<key>.png and pinned. Original designs.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image  # noqa: E402

from common import SPRITES, ROOT, save  # noqa: E402

GEN_RAW = os.path.join(ROOT, 'tools', 'art', 'gen', 'raw')
REFS2 = os.path.join(GEN_RAW, 'refs2')
PINNED = os.path.join(HERE, 'pinned')

POSE = {
    'climber_front': ('climber', "A mountain-climber trainer (an original design), a young woman: short auburn "
        "hair under a teal climbing helmet, a red zip-up shell jacket, grey climbing trousers, brown boots, a teal "
        "backpack with a coil of mustard-yellow rope over one shoulder. Pose: a confident wide stance, one hand "
        "gripping the rope coil on her shoulder, the other hand raised giving a thumbs up; a bright grin."),
    'astronomer_front': ('astronomer', "An astronomer trainer (an original design), a cheerful older man: fluffy "
        "white swept-back hair, round glasses, a long navy-blue winter coat over a cream jumper, a mustard scarf, "
        "dark trousers, brown boots. Pose: standing with feet apart, one arm stretched up pointing at the sky with "
        "a rolled star chart, the other hand holding a small brass telescope at his side; amazed, delighted face."),
    'veteran_m_front': ('veteran_m', "An Ace Veteran trainer (an original design), a strong man in his thirties: "
        "short dark-brown hair, warm dark-brown skin, a royal-blue uniform jacket with gold trim open over a white "
        "shirt, navy trousers, black shoes, a navy shoulder bag strap. Pose: a powerful lunge forward, one arm "
        "thrown out to the side, the other hand holding up a small round capture orb (golden-yellow top half, teal "
        "bottom half, a thin grey band); a determined smile."),
    'veteran_f_front': ('veteran_f', "An Ace Veteran trainer (an original design), a poised woman in her thirties: "
        "wavy auburn shoulder-length hair with a gold hairband, a royal-blue uniform jacket with gold trim over a "
        "white top, a short navy skirt, dark tights, black boots. Pose: standing side-on with one hand on her hip, "
        "the other arm extended straight at the viewer with two fingers pointing, ready to battle; a cool "
        "confident smile."),
}


def ref(key):
    return os.path.join(REFS2, key + '_6x.png')


def make_ref(key):
    """The overworld sheet's front frame at 6x on magenta (identity reference)."""
    cid = POSE[key][0]
    sh = Image.open(os.path.join(SPRITES, 'chars', cid + '.png')).convert('RGBA')
    fr = sh.crop((0, 0, 16, 24)).resize((96, 144), Image.NEAREST)
    bg = Image.new('RGBA', (120, 168), (255, 0, 255, 255))
    bg.alpha_composite(fr, (12, 12))
    os.makedirs(REFS2, exist_ok=True)
    bg.save(ref(key))


def gen(key, force=False):
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'gen'))
    import imagegen
    import trainers2_gen as TG
    if not os.path.exists(ref(key)):
        make_ref(key)
    refs = [os.path.join(REFS2, 'anchor_trainer_m.png'), ref(key)]
    return imagegen.generate('spr6_' + key, TG.LEAD3 + POSE[key][1], refs, force)


# per sprite: (height px, face geometry for face2: cx, eye_y, top, bottom, hw, kwargs)
FACE = {
    'climber_front': (58, dict(eyes='round', mouth='grin')),
    'astronomer_front': (60, dict(eyes='round', mouth='grin', age=True)),
    'veteran_m_front': (60, dict(eyes='focus', mouth='smile')),
    'veteran_f_front': (59, dict(eyes='round', mouth='smirk')),
}


def build_one(key, face=False):   # the generated faces read better at 64px than face2 here
    import trainers2 as T2
    h, kw = FACE[key]
    im = T2.from_gen(key, box=(62, h), ver='spr6')
    if im is None:
        return None
    im = T2.clean(im, soft_folds=True, dark_cloth=True)
    if face:
        x0, y0, x1, y1 = T2.find_face(im)
        cx = (x0 + x1 + 1) // 2
        hw = max(3, min(5, (x1 - x0) // 2))
        ey = y0 + max(2, round((y1 - y0) * 0.36))
        T2.face2(im, cx, ey, y0, min(y1, ey + 6), hw, **kw)
    im = T2.cap(im)
    return T2.edge_tint(im)


def build(keys=None):
    out = {}
    for k in keys or list(POSE):
        im = build_one(k)
        if im is None:
            print(k, 'no source')
            continue
        save(im, SPRITES, 'battle', k + '.png')
        im.save(os.path.join(PINNED, k + '.png'))
        out[k] = im
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    force = '--force' in a
    keys = [x for x in a if not x.startswith('--')]
    if '--gen' in a:
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(3) as ex:
            for k, r in zip(keys or list(POSE), ex.map(lambda k: gen(k, force), keys or list(POSE))):
                print(k, r, flush=True)
    else:
        for k, im in build(keys or None).items():
            import trainers2 as T2
            print(k, im.size, T2.ncolours(im), 'colours')
