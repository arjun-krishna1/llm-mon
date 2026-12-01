#!/usr/bin/env python3
"""Rebuild every map: python3 tools/maps/build.py

  1. props tileset   -> public/assets/game/maps/props.{png,tsj,catalog.json}
  2. maps            -> public/assets/game/maps/<id>.tmj  (embedded tilesets)
  3. previews        -> tools/maps/preview/<id>.png (clean, 1x)
                        tools/maps/preview/<id>_annotated.png (2x, object overlays)
  4. validator       (tools/maps/validate.py) - exits non-zero on errors

Options: --no-preview, --only <id>[,<id>...]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import props  # noqa: E402
from mapdsl import HERE, Image  # noqa: E402

PREVIEW = os.path.join(HERE, 'preview')


def all_maps():
    import overworld
    import interiors
    out = [overworld.build()]
    out += interiors.build_all()
    import gym1      # Stage 2 (CONTENT-S2A): Gradient Gym
    import caltrain  # Stage 2 (CONTENT-S2A): Caltrain Line
    out += gym1.build_all()
    out += caltrain.build_all()
    import overfit_yard  # Stage 2 rework: the Scorewell rail yard (Team Overfit dungeon)
    out += overfit_yard.build_all()
    import menlo     # Stage 2 (CONTENT-S2B): Menlo Park, Scorewell Labs campus, Bigram Gym
    out += menlo.build_all()
    import routes3   # Stage 3 (CONTENT-S3C): El Camino, Route 237 + culvert, the Bay crossing
    out += routes3.build_all()
    import sfo       # Stage 3 (CONTENT-S3C): SFO terminal, concourse, Gate A1, the tarmac (act break)
    out += sfo.build_all()
    import mountainview  # Stage 3 (CONTENT-S3B): Mountain View, Stream Tower (Gym 4)
    out += mountainview.build_all()
    import paloalto  # Stage 3 (CONTENT-S3A): Palo Alto, the Embedding Gym (Gym 3)
    out += paloalto.build_all()
    import waterloo  # Stage 4b (CONTENT-S4B): Waterloo, the Wave Tower (Gym 6)
    out += waterloo.build_all()
    import toronto   # Stage 4 (CONTENT-S4A): Toronto, the PATH, the Backprop Dojo (Gym 5)
    out += toronto.build_all()
    import highway401  # Stage 4c (CONTENT-S4C): Highway 401, the relay station, the pause meeting, LeNet
    out += highway401.build_all()
    import seattle   # Stage 5a (CONTENT-S5A): Seattle, the Attention Gym (Gym 7), the Probe quest
    out += seattle.build_all()
    import cascade     # Stage 5c (CONTENT-S5C): the Cascade pass, Cascade Data Centre, AlexNet
    out += cascade.build_all()
    import redmond     # Stage 5b (CONTENT-S5B): the ferry, the lake crossing, Redmond, the Token Works (Gym 8)
    out += redmond.build_all()
    import league      # Stage 6b (CONTENT-S6B): the League (the Frontier Four, the Champion, the Hall of Fame)
    out += league.build_all()
    import summit      # Stage 6a (CONTENT-S6A): the Summit's foot, the Summit town, Victory Road, rival battle 5
    out += summit.build_all()
    import leaderboard  # Stage 6c (CONTENT-S6C): the Leaderboard World, the throne, the epilogue institute
    out += leaderboard.build_all()
    import postgame    # Stage 7 (CONTENT-S7A): the Mark I, the Needle's roof, Turing's study, the AGI room, the debate hall
    out += postgame.build_all()
    return out


def main(argv):
    only = None
    if '--only' in argv:
        only = set(argv[argv.index('--only') + 1].split(','))
    props.build()
    maps = all_maps()
    os.makedirs(PREVIEW, exist_ok=True)
    for m in maps:
        if only and m.id not in only:
            continue
        p = m.write()
        print('wrote', os.path.relpath(p), '%dx%d' % (m.w, m.h), '%d objects' % len(m.objects))
        for w in m.warnings:
            print('  WARN', m.id, w)
        if '--no-preview' not in argv:
            img = m.render()
            img.save(os.path.join(PREVIEW, m.id + '.png'))
            ann = m.render(annotate=True)
            ann.resize((ann.width * 2, ann.height * 2), Image.NEAREST).save(os.path.join(PREVIEW, m.id + '_annotated.png'))
    import validate
    ok = validate.run(maps, strict_scripts=True)
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
