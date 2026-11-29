"""Source-art prompts for the second exterior tileset, exterior2 (ART-S3).

    python3 tools/art/tiles_exterior/gen_sources_ext2.py [name ...] [--force]

Cached in tools/art/gen/raw/ext2_*.png; build_ext2.py never calls the generator.
At most 3 generations run at once (shared helper in gen_sources.py). Every prompt
also gets imagegen.STYLE appended (magenta background, GBA pixel style).
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import gen_sources as GS
from gen_sources import VIEW, FOOT, RAW

REF_GYM = os.path.join(RAW, 'ext_gym_gradient.png')
REF_AIRLINER = os.path.join(RAW, 'ext_airliner.png')
REF_TAXI = os.path.join(RAW, 'ext_robotaxi.png')
REF_FREIGHTER = os.path.join(RAW, 'ext2_freighter_closed.png')
SIDE = ("Seen exactly from the side as in a top-down 3/4 GBA-era RPG overworld (the long side "
        "face is visible and a little of the top from above), facing LEFT. ")

PROMPTS = {
    'ext2_freighter_closed': ("A single huge wide-body four-engine CARGO FREIGHTER jet parked on an airport "
        "apron for a GBA-era RPG overworld, same pixel style as the reference airliner but much bigger and "
        "heavier, " + SIDE + "8 tiles wide and 4 tiles tall: a fat white fuselage with NO passenger "
        "windows (only a tiny cockpit window row at the nose and one small door), a gold cheat line along "
        "the side, a tall gold tail fin with a plain white ring mark containing three small rising bars, "
        "swept wings with four big engines hanging under them, a raised hump behind the cockpit, sturdy "
        "landing gear with many small black wheels, the rounded nose closed, no text, no letters.",
        [REF_AIRLINER]),
    'ext2_freighter_open': ("Exactly the same cargo freighter jet as the reference image, same size, same "
        "colours, same pixel style, same angle facing LEFT, but with its whole NOSE section swung UP "
        "and open like a visor (the nose cone lifted above the cockpit line), showing the dark lit cargo "
        "hold inside the front of the fuselage with a couple of cargo crates, and a grey loading ramp "
        "sloping down from the open nose to the ground at the front-left. No text, no letters.",
        [REF_FREIGHTER]),
    'ext2_museum': (VIEW + FOOT.format(w=6, h=4) +
        "A small classical city history museum, same pixel style and scale as the reference: pale "
        "cream stone walls, a wide flight of stone steps up to the entrance, four tall white columns "
        "holding up a triangular pediment with a plain round medallion in it (no letters), a low green "
        "copper dome behind the pediment, two tall banners hanging between the outer columns (one teal, "
        "one gold, plain, no text), a big bronze double door centred on the bottom edge, symmetric.",
        [REF_GYM]),
    'ext2_robotaxi_front': ("Exactly the same small white driverless robot taxi as the reference, same "
        "colours and pixel style, but now seen from the FRONT (driving straight towards the viewer, "
        "nose pointing down the screen) at a slight top-down angle so the roof is visible, 2 tiles wide "
        "and 2 tiles tall: rounded white body, wide dark tinted windscreen, the spinning sensor dome on "
        "the roof with little cameras, two small headlights, a teal accent stripe across the front, "
        "black tyres just visible at the sides. Symmetric. No text.", [REF_TAXI]),
}

GS.PROMPTS.update(PROMPTS)

if __name__ == '__main__':
    force = '--force' in sys.argv
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PROMPTS)
    with ThreadPoolExecutor(3) as ex:
        for name, rc, out in ex.map(lambda n: GS.run(n, force), names):
            print(name, rc, out.strip(), flush=True)
