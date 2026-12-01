"""Source-art prompts for the summit exterior tileset, exterior_summit (ART-S6, Stage 6: the
Summit base town, Victory Road's mountain, the observatory and the League).

    python3 tools/art/tiles_exterior/gen_sources_summit.py [name ...] [--force]

Cached in tools/art/gen/raw/summit_*.png; build_summit.py never calls the generator.
At most 3 generations run at once (shared helper in gen_sources.py). Every prompt also gets
imagegen.STYLE appended (magenta background, GBA pixel style).

Everything that has to tile (rock, scree, alpine grass, snow patches, path, cliffs, ledges,
cloud sea, rope bridge, bunting) is drawn in code in summit.py; only the hero objects
(buildings, the observatory, dishes, trees) are generated.
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import gen_sources as GS
from gen_sources import VIEW, FOOT, RAW

REF_CENTER = os.path.join(RAW, 'ext_center.png')
REF_MART = os.path.join(RAW, 'ext_mart.png')
REF_RANGER = os.path.join(RAW, 'rain_ranger_station.png')
REF_GYM = os.path.join(RAW, 'ext_gym_gradient.png')
REF_LAB = os.path.join(RAW, 'ext_lab.png')
REF_PINE = os.path.join(RAW, 'ext_tree_b.png')
REF_HOUSE = os.path.join(RAW, 'ext_house_orange.png')
ALPINE = ("High in the mountains above the tree line on a clear bright day: walls of pale grey "
          "granite and timber, roofs with a thin rim of clean snow on the eaves, cheerful colours, ")

PROMPTS = {
    # ---------------------------------------------------------- base town
    'summit_lodge': (VIEW + FOOT.format(w=7, h=4) + ALPINE +
        "a big welcoming mountain LODGE / inn for climbers, same pixel style and scale as the "
        "reference: a stone ground floor of rounded grey granite blocks, a dark timber upper floor "
        "with a wooden balcony, a steep dark red metal roof with snow on the ridge and two stone "
        "chimneys with a little smoke, warm lit windows with red shutters, a wooden double door "
        "centred on the bottom edge under a small porch roof, skis and poles leaning by the door, "
        "a wooden bench, no text.", [REF_RANGER]),
    'summit_center': (VIEW + FOOT.format(w=6, h=4) + ALPINE +
        "a small mountain branch of the public healing centre where trainers rest their creatures, "
        "same pixel style and identity as the reference (keep its bright TEAL roof and the white "
        "square roof sign with the teal microchip and white plus), but built for the mountains: "
        "grey granite foundation and corner stones, snow on the roof edge, wide glass sliding "
        "double door centred on the bottom edge, a window on each side. Nothing red, no ball logo.",
        [REF_CENTER]),
    'summit_mart': (VIEW + FOOT.format(w=5, h=4) + ALPINE +
        "a small mountain branch of the corner shop, same pixel style and identity as the "
        "reference (keep its VIOLET roof and the round gold coin sign with a bold letter T over the "
        "door), but alpine: a grey granite base, dark timber walls, snow on the roof edge, a striped "
        "violet and white awning over a shop window with rope coils, lanterns and snacks, a glass "
        "shop door centred on the bottom edge.", [REF_MART]),
    'summit_chalet_a': (VIEW + FOOT.format(w=5, h=4) + ALPINE +
        "a small cosy alpine CHALET house, same pixel style and scale as the reference: a steep "
        "dark green wooden roof with snow on the ridge, cream plaster walls with dark timber "
        "beams, a carved wooden balcony with red flower boxes, a wooden door centred on the bottom "
        "edge, a stack of firewood beside it, a stone chimney.", [REF_HOUSE]),
    'summit_chalet_b': (VIEW + FOOT.format(w=5, h=4) + ALPINE +
        "a small alpine CABIN house, same pixel style and scale as the reference: a steep blue-grey "
        "slate roof with snow on it, honey-coloured log walls on a grey stone base, round-topped "
        "windows with blue shutters, a little lantern by the wooden door centred on the bottom "
        "edge, a pair of snowshoes hung on the wall.", [REF_HOUSE]),
    'summit_cablecar': (VIEW + FOOT.format(w=7, h=4) + ALPINE +
        "a CABLE-CAR STATION (the valley terminal of an aerial tramway), same pixel style and scale "
        "as the reference: a sturdy concrete and steel building with a wide open upper bay on the "
        "right where a big steel bullwheel and two thick cables come out of the roof and run up "
        "and away to the top right, a small bright red cable-car cabin with windows waiting in the "
        "bay, a ticket window, a glass door centred on the bottom edge, a blank sign board "
        "(completely plain, no letters).", [REF_LAB]),
    # ---------------------------------------------------------- the peak
    'summit_observatory': (VIEW + FOOT.format(w=6, h=5) + ALPINE +
        "a mountaintop astronomical OBSERVATORY, same pixel style and scale as the reference: a "
        "round white drum-shaped building of pale stone with a big shiny silver-white DOME on top, "
        "the dome's dark slit shutter partly open showing a telescope tube pointing at the sky, a "
        "narrow metal catwalk railing around the drum, small round porthole windows, a wooden door "
        "centred on the bottom edge, symmetric, no text.", [REF_LAB]),
    'summit_dish': ("A single big white RADIO TELESCOPE DISH on a steel mount for a GBA-era RPG "
        "overworld, seen from the front at a slight top-down angle, exactly 3 tiles wide and 3 tiles "
        "tall: a large round white parabolic dish tilted up toward the upper left sky, a small "
        "receiver held on three thin struts in front of the dish, a grey steel yoke and a short "
        "concrete pedestal at the bottom centre with a small door. No text.", []),
    'summit_league': (VIEW + FOOT.format(w=17, h=6) + ALPINE +
        "the grand FRONTIER LEAGUE hall at the top of a mountain, the most important building in "
        "the game, same pixel style as the reference but much bigger: a symmetric palace of white "
        "marble with FIVE WINGS side by side, the tall central wing with a big gold-rimmed glass "
        "dome and a tall arched entrance with wide golden doors centred on the bottom edge, and on "
        "each side two lower wings each with its own coloured roof (from left to right: orange, "
        "teal, central gold, violet, blue) and tall arched windows, white columns, royal-blue "
        "banners with a plain gold star, a wide flight of white steps up to the central door. "
        "Majestic but friendly, no text, no letters.", [REF_GYM]),
    # ---------------------------------------------------------- nature
    'summit_pine': ("A single WIND-BENT mountain PINE tree growing near the tree line for a GBA-era "
        "RPG overworld, seen from the front at a slight top-down angle, exactly 2 tiles wide and 3 "
        "tiles tall, same size and outline as the reference tree: a gnarled twisted grey-brown trunk "
        "leaning to the left, flat layered clumps of dark blue-green needles all swept to the left "
        "by the wind like a flag, a little snow on the top of the clumps, roots gripping a rock at "
        "the bottom centre. The crown is about as wide as the whole image.", [REF_PINE]),
    'summit_fir': ("A single small dense SUBALPINE FIR evergreen tree for a GBA-era RPG overworld, "
        "seen from the front at a slight top-down angle, exactly 2 tiles wide and 3 tiles tall, "
        "same size and outline as the reference tree: a narrow spire-shaped dark blue-green crown "
        "of short stiff layered branches, small caps of clean snow on each branch tier, a short "
        "dark trunk at the bottom centre. The crown is as wide as the whole image at its base.",
        [REF_PINE]),
}

GS.PROMPTS.update(PROMPTS)

if __name__ == '__main__':
    force = '--force' in sys.argv
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PROMPTS)
    with ThreadPoolExecutor(3) as ex:
        for name, rc, out in ex.map(lambda n: GS.run(n, force), names):
            print(name, rc, out.strip(), flush=True)
