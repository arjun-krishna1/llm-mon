#!/usr/bin/env python3
"""Rebuild every ART-SPR asset (plan §4.5) + preview contact sheets.

    python3 tools/art/sprites/build.py            # everything
    python3 tools/art/sprites/build.py --no-preview

Generated source images (tools/art/gen/raw/spr_*.png) are only READ here; the
build never calls the image generator, so it is fast and reproducible.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import chars  # noqa: E402
import mons  # noqa: E402
import mons2  # noqa: E402
import battle  # noqa: E402
import fx  # noqa: E402
import ui  # noqa: E402
import screens  # noqa: E402
import polish  # noqa: E402
import icons  # noqa: E402
import portraits  # noqa: E402
import battle_bgs  # noqa: E402
import badges_final  # noqa: E402
import preview  # noqa: E402
import mons_c1  # noqa: E402  (sprite overhaul 2, roster 0-53)


def main():
    t = time.time()
    built = chars.build()
    print('chars:', len(built))
    m = mons.build()
    print('mons:', len(m))
    m2 = mons2.build()
    print('mons2:', len(m2))
    print('polish: filled pinholes in', len(polish.build()), 'creature sprites')
    print('icons: head-and-shoulders icons for', len(icons.build()), 'creatures')
    print('mons_c1: overhaul-2 creatures (roster 0-53):', len(mons_c1.build()))
    import mons_c2   # SPR-C2: overhaul-2 creatures, roster 54-end
    print('mons_c2: overhaul-2 creatures (roster 54-end):', len(mons_c2.build()))
    import minis     # SPR-C2: whole-creature menu minis (16px icons + 20px party) from the final fronts (keep after every front step)
    print('minis: menu icons + party minis for', len(minis.build()), 'creatures')
    battle.build()
    print('battle: ok')
    print('portraits (pinned):', len(portraits.build()))
    import trainers2   # SPR-B: battle trainers rebuilt to one construction standard (after the pins)
    print('trainers2 (SPR-B):', len(trainers2.build()))
    print('battle backgrounds:', sorted(battle_bgs.build()))
    print('badges (final):', len(badges_final.build()))
    fx.build()
    print('fx: ok')
    ui.build()
    screens.build()
    print('ui: ok')
    if '--no-preview' not in sys.argv:
        out = preview.build(list(built), list(m))
        out.update(mons2.previews())
        import review_c2
        out.update(review_c2.build())
        import review_c3
        out.update(review_c3.build())
        for k, v in out.items():
            print('preview', k, v)
    print('done in %.1fs' % (time.time() - t))


if __name__ == '__main__':
    main()
