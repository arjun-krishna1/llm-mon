#!/usr/bin/env python3
"""Stage 3 interior source prompts (library, Embedding Hall, Stream Tower, SFO).

    python3 tools/art/tiles_interior/gen_prompts_stage3.py [name ...]

Cached in tools/art/gen/raw/int_*.png (existing files are never regenerated).
Runs at most 3 at once.
"""
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

from gen_prompts import V, SHEET, GEN

PROMPTS = {
    'int_reading_table': "A long dark-oak library reading table, " + V + " Overall proportions exactly 3 wide "
        "by 2 tall (3x2 tiles): the table top seen mostly from above, two brass banker's desk lamps with "
        "green glass shades glowing warm yellow underneath, a few open books and a closed red book on "
        "the top, sturdy turned legs.",
    'int_props_library': SHEET + "a tall dark-oak library card catalogue cabinet with a grid of many small "
        "drawers each with a tiny brass handle and label (twice as tall as wide); a world globe on a "
        "dark wooden floor stand with a brass meridian ring (twice as tall as wide); a wooden rolling "
        "library ladder leaning forward with brass rails (twice as tall as wide); a small round potted "
        "palm in a brass pot.",
    'int_statues_embedding': "A sprite sheet of SIX separate small stone statues of cute original "
        "monsters for a top-down 3/4-view Game Boy Advance RPG gym interior, each on its own small "
        "square stone plinth, each twice as tall as wide, all in the same plain light grey stone, "
        "arranged in two rows of three with wide empty magenta gaps so none touch. Six clearly "
        "DIFFERENT silhouettes: (1) a round-bodied bird with folded wings and a crest, (2) a sitting "
        "fox-like animal with big pointed ears and a bushy tail, (3) a coiled serpent with its head "
        "raised, (4) a round blob creature with a single sprout leaf on top, (5) a tall upright "
        "robot-like creature with a square head and antenna, (6) a fish leaping in an arc over the "
        "plinth. Chunky simple readable shapes.",
    'int_norm_fountain': "A small round indoor fountain for a modern glass tower gym, " + V + " Overall "
        "proportions exactly 1:1 square (2x2 tiles): a white round basin rim with an aqua-blue inner "
        "pool, a short white central column with a shallow bowl on top from which clear aqua water "
        "spills evenly down all sides, a thin chrome ring around the column.",
    'int_init_dial': "A chunky lab machine with one big round control dial for a modern gym interior, " + V +
        " Overall proportions exactly 1:1 square (2x2 tiles): a white and aqua metal cabinet, on its "
        "sloped front panel one big round dial face with three coloured zones (blue on the left, green "
        "in the middle, red on the right) and a single black pointer, a few small pipes leaving the "
        "machine at the sides, small status lamps.",
    'int_props_airport': SHEET + "a walk-through airport security metal detector arch in grey and white "
        "(twice as tall as wide); a baggage x-ray scanner machine with a black rubber belt and a "
        "rectangular tunnel (twice as wide as tall); a duty-free shop shelf unit with rows of colourful "
        "perfume bottles and gift boxes (as wide as tall); a row of three connected airport gate seats "
        "with dark blue cushions on a chrome beam seen from the front (three times as wide as tall).",
}


def run(n):
    r = subprocess.run([sys.executable, GEN, n, PROMPTS[n]], capture_output=True, text=True)
    return n, r.returncode, (r.stdout + r.stderr)[-300:]


if __name__ == '__main__':
    names = sys.argv[1:] or list(PROMPTS)
    with ThreadPoolExecutor(3) as ex:
        for n, rc, out in ex.map(run, names):
            print(n, rc, out.strip(), flush=True)
