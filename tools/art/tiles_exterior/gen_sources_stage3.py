"""Stage 3 source-art prompts (Palo Alto, Mountain View, bay crossing, SFO).

    python3 tools/art/tiles_exterior/gen_sources_stage3.py [name ...] [--force]

Cached in tools/art/gen/raw/ext_*.png; build.py never calls the generator.
At most 3 generations run at once (shared helper in gen_sources.py).
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import gen_sources as GS
from gen_sources import VIEW, FOOT, RAW, REF_HOUSE

REF_GYM = os.path.join(RAW, 'ext_gym_gradient.png')
REF_LAB = os.path.join(RAW, 'ext_lab.png')
REF_HQ = os.path.join(RAW, 'ext_campus_hq.png')
REF_TREE = os.path.join(RAW, 'ext_tree.png')
SIDE = ("Seen exactly from the side as in a top-down 3/4 GBA-era RPG overworld (the long side "
        "face is visible and a little of the top from above), facing LEFT. ")

PROMPTS = {
    # ---------------------------------------------------------- Palo Alto
    'ext_university_gate': ("A grand old university entrance arch for a GBA-era RPG overworld, front view "
        "at a slight top-down angle, 5 tiles wide and 4 tiles tall: warm golden-beige SANDSTONE blocks, "
        "one big round-topped central archway that is open and empty (you can walk through it), two "
        "thick square sandstone piers either side with small arched niches, a low red terracotta tile "
        "roof cap along the top, carved rosettes, symmetric, no text.", [REF_GYM]),
    'ext_library_main': (VIEW + FOOT.format(w=9, h=5) +
        "A grand old university library, same pixel style and scale as the reference: warm golden "
        "beige sandstone walls, red terracotta tile roofs, a tall square CLOCK TOWER rising from the "
        "centre of the roof with a round white clock face and a small red tile pyramid cap, a row of "
        "tall round-arched windows with blue glass, a deep arcade of round arches across the "
        "ground-floor front, a big wooden double door centred on the bottom edge reached by a few wide "
        "stone steps, symmetric, no text.", [REF_GYM]),
    'ext_gym_embedding': (VIEW + FOOT.format(w=7, h=5) +
        "A small modern planetarium hall used as a town gym, same pixel style and scale as the "
        "reference: a big round dome roof of deep indigo blue panels with tiny white star dots, pale "
        "sandstone walls, across the front a wide dark navy glass facade showing three separate "
        "CLUSTERS of glowing dots (gold dots, cyan dots, pink dots), the dots in each cluster joined by "
        "faint thin white lines like a constellation map, a glass double door centred on the bottom "
        "edge, two short sandstone pillars by the door, symmetric, no text.", [REF_GYM]),
    'ext_bookshop': (VIEW + FOOT.format(w=5, h=4) +
        "A cosy independent bookshop in an old university town, same pixel style and scale as the "
        "reference: two storeys, warm cream stucco walls, a red terracotta tile roof, a deep "
        "burgundy wooden shopfront with a wide display window full of colourful books, a small "
        "burgundy awning, a hanging sign shaped like an open book (no letters), a wooden door with a "
        "glass pane centred on the bottom edge, a little cart of books outside.", [REF_HOUSE]),
    'ext_bungalow': (VIEW + FOOT.format(w=5, h=3) +
        "A small one-storey California craftsman bungalow, same pixel style and scale as the "
        "reference: a low wide gabled roof of warm brown shingles with deep eaves, pale sage-green "
        "wooden siding walls with white trim, a small covered front porch with two thick tapered "
        "white columns on stone bases, a wooden front door centred on the bottom edge, a window either "
        "side.", [REF_HOUSE]),
    'ext_dorm': (VIEW + FOOT.format(w=6, h=4) +
        "A three-storey student dormitory in a Spanish-style university, same pixel style and scale "
        "as the reference: warm cream stucco walls, red terracotta tile roof, three rows of small "
        "windows with blue glass, a few windows with tiny colourful curtains and one with a little "
        "pennant flag, a bike leaning by the entrance, a glass double door with a small arched "
        "porch centred on the bottom edge, symmetric.", [REF_HOUSE]),
    'ext_palm_tree': ("A single tall slim California Washingtonia fan palm for a GBA-era RPG overworld, front "
        "view, drawn at 64x128 pixels: a tall straight trunk about 6 pixels wide with grey-brown ring "
        "bands taking the lower two thirds, and at the top a WIDE starburst crown of long pointed green "
        "fronds radiating out in every direction (spiky, star-shaped, as wide as the whole image), lit "
        "on the top-left, a skirt of dry tan fronds hanging under the crown, dark outline.", [REF_TREE]),
    'ext_eucalyptus': ("A single tall eucalyptus tree for a GBA-era RPG overworld, front view, exactly 2 tiles "
        "wide and 4 tiles tall: a tall pale smooth trunk with peeling bark patches in cream, grey and "
        "pinkish tan, an airy tall loose canopy of dusty blue-green (sage) leaf clusters, lit on the "
        "top-left, dark outline.", [REF_TREE]),
    'ext_food_truck': ("A single small food truck parked on a street for a GBA-era RPG overworld, " + SIDE +
        "4 tiles wide and 3 tiles tall: a boxy mint-green and cream truck with a big open serving "
        "window with a striped awning, a little counter with cups, a menu board with coloured blocks "
        "(no letters), a taco-shaped roof sign, black wheels.", []),
    # ---------------------------------------------------------- Mountain View
    'ext_gym_norm': (VIEW + FOOT.format(w=7, h=4) +
        "A slim FIVE-storey modern glass tower used as a town gym, same pixel style as the reference: "
        "very tall and narrow (about twice as tall as wide), pale aqua-tinted glass floors separated "
        "by white floor bands, a white concrete frame, and a bright blue WATERFALL stream running "
        "straight down the middle of the front facade from a spout at the top floor into a round "
        "white basin just above the ground floor, with white foam where it lands, one glass double "
        "door centred on the bottom edge below the basin, flat roof seen from above with a small water tank, symmetric, no text.", [REF_HQ]),
    'ext_office_low': (VIEW + FOOT.format(w=8, h=3) +
        "A long low two-storey tech office building in a suburban office park, same pixel style as "
        "the reference: flat light grey roof seen from above with a few rooftop units, warm terracotta "
        "orange panels between long bands of dark teal glass windows, white trim, a glass entrance "
        "door with a small canopy centred on the bottom edge, small bushes along the front, no "
        "logo, no text.", [REF_LAB]),
    'ext_shuttle_bus': ("A single white company shuttle bus for a GBA-era RPG overworld, " + SIDE +
        "5 tiles wide and 3 tiles tall: long boxy white bus with a band of dark tinted windows, a thin "
        "aqua stripe along the side, a door near the front, a bike rack on the front, black wheels, no "
        "logo, no text.", []),
    'ext_sculptures': ("A sprite sheet of three different small ABSTRACT outdoor sculptures for a tech "
        "office park in a GBA-era RPG overworld, each 1 tile wide and 2 tiles tall, front view, arranged "
        "in a row with wide empty magenta gaps between them so none touch: (1) a tall twisted ribbon "
        "loop of polished orange metal on a small square stone plinth, (2) a stack of three balanced "
        "smooth pebbles in white, teal and grey on a plinth, (3) a tall thin blue metal zig-zag spike "
        "like a lightning arrow on a plinth. Original shapes, not animals, not robots.", []),
    # ---------------------------------------------------------- SFO
    'ext_terminal_facade': (VIEW + FOOT.format(w=12, h=4) +
        "A wide modern airport passenger terminal building, same pixel style as the reference: a long "
        "low building with a gently curved wave-shaped white roof seen from above, a huge front wall "
        "of light blue glass panels in a white steel grid, a wide covered entrance canopy, two pairs "
        "of glass sliding doors in the middle of the bottom edge, a few departure screens visible "
        "through the glass, no text, no logo.", [REF_HQ]),
    'ext_control_tower': ("A single slim airport air-traffic control tower for a GBA-era RPG overworld, front "
        "view, exactly 3 tiles wide and 7 tiles tall: a tall slender white concrete shaft on a small "
        "base, at the top a wider many-sided cab of dark green-blue tinted glass with a white roof, "
        "two small antennas and a little red beacon on the roof, dark outline.", []),
    'ext_airliner': ("A single big twin-engine passenger jet airliner parked on the apron for a GBA-era RPG "
        "overworld, " + SIDE + "10 tiles wide and 5 tiles tall: white fuselage with a row of small "
        "windows, a light blue belly stripe, a tall pale blue tail fin with a plain white stripe, swept "
        "wings and one engine visible under the wing, cockpit windows at the left nose, landing gear "
        "wheels touching the ground, no text, no logo.", []),
    'ext_cargo_plane': ("A single small twin-propeller cargo plane parked on the apron for a GBA-era RPG "
        "overworld, " + SIDE + "6 tiles wide and 3 tiles tall: a stubby white fuselage with gold trim "
        "lines, a gold tail fin with a simple white ring mark containing three small rising bars, "
        "high wings with two propeller engines, a big cargo door, small wheels, no text.", [REF_HQ]),
    'ext_fuel_truck': ("A single small airport fuel tanker truck for a GBA-era RPG overworld, " + SIDE +
        "3 tiles wide and 2 tiles tall: a short yellow cab and a rounded silver-white fuel tank with a "
        "red stripe, a hose reel at the back, black wheels, no text.", []),
    'ext_jet_bridge': ("A single airport jet bridge (passenger boarding walkway) for a GBA-era RPG "
        "overworld, seen from the side at a slight top-down angle, 4 tiles wide and 3 tiles tall: a "
        "long boxy grey-white corridor tube with a row of small windows, raised on a pair of wheeled "
        "metal legs, a rotunda at the left end, a flexible black bellows hood at the right end, no "
        "text.", []),
    'ext_ferry': ("A single small passenger ferry boat on calm water for a GBA-era RPG cutscene, " + SIDE +
        "6 tiles wide and 3 tiles tall: white hull with a dark green waterline stripe, two decks with "
        "rows of windows, an open upper deck with railings, a short yellow funnel, a small wheelhouse, "
        "no water drawn, no text.", []),
}

GS.PROMPTS.update(PROMPTS)

if __name__ == '__main__':
    force = '--force' in sys.argv
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PROMPTS)
    with ThreadPoolExecutor(3) as ex:
        for name, rc, out in ex.map(lambda n: GS.run(n, force), names):
            print(name, rc, out.strip(), flush=True)
