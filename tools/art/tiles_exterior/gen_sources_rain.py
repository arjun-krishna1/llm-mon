"""Source-art prompts for the rain exterior tileset, exterior_rain (ART-S5, Act 3: Seattle,
the ferry, Redmond, the Cascades).

    python3 tools/art/tiles_exterior/gen_sources_rain.py [name ...] [--force]

Cached in tools/art/gen/raw/rain_*.png; build_rain.py never calls the generator.
At most 3 generations run at once (shared helper in gen_sources.py). Every prompt
also gets imagegen.STYLE appended (magenta background, GBA pixel style).

Everything that has to tile (wet pavement, puddles, piers, boardwalk, water edges, moss,
mountain road, dam concrete, ferry deck) is drawn in code in rain.py; only the hero
objects (buildings, landmarks, trees, vehicles, stalls) are generated.
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import gen_sources as GS
from gen_sources import VIEW, FOOT, RAW, REF_HOUSE

REF_GYM = os.path.join(RAW, 'ext_gym_gradient.png')
REF_LAB = os.path.join(RAW, 'ext_lab.png')
REF_TREE = os.path.join(RAW, 'ext_tree.png')
REF_PINE = os.path.join(RAW, 'ext_tree_b.png')
REF_OFFICE = os.path.join(RAW, 'ext_office_low.png')
REF_APT = os.path.join(RAW, 'ext_apartment.png')
REF_CAFE = os.path.join(RAW, 'ext_cafe.png')
REF_SHED = os.path.join(RAW, 'ext_shed.png')
REF_FERRY = os.path.join(RAW, 'ext_ferry.png')
REF_SNOWTOWER = os.path.join(RAW, 'snow_needle_tower.png')
REF_TERMINAL = os.path.join(RAW, 'ext_terminal_facade.png')
SIDE = ("Seen exactly from the side as in a top-down 3/4 GBA-era RPG overworld (the long side "
        "face is visible and a little of the top from above), facing LEFT. ")
WET = ("It is a rainy Pacific Northwest city: roofs have a slight wet sheen with a few small bright "
       "highlights, a little green moss on old ledges, but the colours stay bright and cheerful, ")

PROMPTS = {
    # ---------------------------------------------------------- Seattle
    'rain_market': (VIEW + FOOT.format(w=9, h=4) + WET +
        "a big old waterfront PUBLIC MARKET hall on a city pier, same pixel style and scale as the "
        "reference: a long two-storey building of cream-painted brick with green wooden trim, a long "
        "row of green-striped canvas awnings over open market stalls full of colourful fruit, "
        "flowers and fish on ice, a big round white CLOCK on a tall post at the left front corner, "
        "a large BLANK red sign board on the roof (completely plain, no letters, no logo) held by "
        "a steel frame, wide double doors centred on the bottom edge, warm lights inside, no text.",
        [REF_GYM]),
    'rain_coffee_a': (VIEW + FOOT.format(w=5, h=3) + WET +
        "a small cosy corner COFFEE SHOP, same pixel style and scale as the reference: dark red "
        "brick walls, a deep forest-green fabric awning over a big warm-lit window showing a coffee "
        "counter and an espresso machine, a round hanging sign shaped like a coffee cup (no "
        "letters), a flat roof with a little rooftop sign frame, a glass door centred on the bottom "
        "edge, two small cafe tables with umbrellas folded beside it, steam from a roof vent, no "
        "text.", [REF_CAFE]),
    'rain_coffee_b': (VIEW + FOOT.format(w=4, h=3) + WET +
        "a tiny narrow COFFEE ROASTER shop in an old wooden building, same pixel style and scale as "
        "the reference: pale blue-grey painted clapboard walls, a steep small gable roof with a "
        "black metal roasting-chimney pipe puffing a little steam, a brown awning, a big lit window "
        "with burlap coffee sacks and jars of beans, a wooden door with a round window centred on "
        "the bottom edge, a chalkboard easel by the door (blank), no text.", [REF_CAFE]),
    'rain_needle': ("A very tall futuristic observation TOWER landmark for a GBA-era RPG city skyline, "
        "front view at a slight top-down angle, exactly 3 tiles wide and 9 tiles tall (very narrow and "
        "very tall): three slender white steel legs that pinch in at the waist and flare out again "
        "near the top like an hourglass, a wide flying-saucer-shaped halo deck at the very top with "
        "a ring of warm lit windows and a small orange accent rim, a short thin spire on top with a "
        "red light, a small round base at the bottom, symmetric. An original design inspired by "
        "1960s world's-fair towers, no text.", [REF_SNOWTOWER]),
    'rain_warehouse_a': (VIEW + FOOT.format(w=7, h=3) + WET +
        "an old red-brick waterfront WAREHOUSE, same pixel style and scale as the reference: "
        "dark red-brown brick walls with arched windows in rows of pale trim, a low pitched roof of "
        "dark grey tar paper with a small rooftop water tank on wooden legs, a big grey rolling "
        "steel cargo door on the left and a normal wooden door centred on the bottom edge, rusty "
        "iron fire escape on the right side, faded painted wall advert panel (blank, no letters).",
        [REF_OFFICE]),
    'rain_warehouse_b': (VIEW + FOOT.format(w=6, h=3) + WET +
        "a converted brick WAREHOUSE now full of start-up offices, same pixel style and scale as the "
        "reference: tan-orange brick walls, a stepped brick parapet front, tall black-framed "
        "industrial steel windows glowing warm inside, a little rooftop terrace with green plants "
        "and a string of lights, an old loading bay turned into a glass entrance with a door centred "
        "on the bottom edge, bicycles parked by the door, no text.", [REF_OFFICE]),
    'rain_glass_office': (VIEW + FOOT.format(w=6, h=3) + WET +
        "a modern GLASS OFFICE building downtown, same pixel style and scale as the reference: "
        "five storeys of blue-green glass curtain wall in a thin silver grid with a few warm lit "
        "panes, a slanted glass crown at the top, a glass double door centred on the bottom edge "
        "under a white steel canopy, a few round planters by the door, much taller than wide, no "
        "text.", [REF_APT]),
    'rain_glass_tower': (VIEW + FOOT.format(w=4, h=3) + WET +
        "a TALL slim modern glass skyscraper, same pixel style and scale as the reference, 4 tiles "
        "wide and about 9 tiles tall in total: dark teal-blue reflective glass with diagonal steel "
        "bracing in a diamond lattice pattern on the facade, a sharp angled top, a lit lobby with a "
        "glass revolving door centred on the bottom edge, no text.", [REF_APT]),
    'rain_ferry_terminal': (VIEW + FOOT.format(w=8, h=4) + WET +
        "a city FERRY TERMINAL on the waterfront, same pixel style and scale as the reference: a "
        "long two-storey building of white painted steel and big glass windows, a wide arched "
        "green metal roof, a tall white clock tower with a green cap at the right end, a covered "
        "walkway bridge leaving from the upper floor on the left side, a big glass double door "
        "centred on the bottom edge, a row of ticket windows, a plain green banner with a white "
        "ferry-boat silhouette (no letters).", [REF_TERMINAL]),
    'rain_ferry_boat': ("A big car-and-passenger FERRY boat for a GBA-era RPG overworld, " + SIDE +
        "exactly 12 tiles wide and 5 tiles tall: a long white hull with a broad dark GREEN stripe "
        "along the waterline, an open car deck at the bottom level showing a few small cars, two "
        "upper decks of white cabin with a long row of passenger windows, a pilot house on top with "
        "dark windows, one short fat green-and-white funnel, railings, orange life rings, a radar "
        "mast. An original design: no text, no logo, no flag.", [REF_FERRY]),
    'rain_house_craftsman': (VIEW + FOOT.format(w=5, h=4) + WET +
        "a cosy Pacific Northwest CRAFTSMAN BUNGALOW, same pixel style and scale as the reference "
        "house: sage-green painted wooden shingle walls, a low wide gabled roof of dark grey shingles "
        "with deep overhangs and chunky wooden brackets, a wide front porch with thick tapered "
        "stone-and-wood columns, warm lit windows with white trim, a little green moss on the roof, "
        "a red front door centred on the bottom edge, potted ferns on the porch steps.", [REF_HOUSE]),
    'rain_house_blue': (VIEW + FOOT.format(w=5, h=4) + WET +
        "a narrow two-storey FOURSQUARE house, same pixel style and scale as the reference house: "
        "slate-blue painted clapboard walls with white trim, a hipped dark roof with a small dormer "
        "window, a covered front porch with white posts, warm lit windows, a yellow front door "
        "centred on the bottom edge, a hanging flower basket, a rain barrel by the corner.",
        [REF_HOUSE]),
    'rain_market_stall_fish': ("A small open-air FISH MARKET STALL for a GBA-era RPG overworld, front "
        "view at a slight top-down angle, exactly 3 tiles wide and 2 tiles tall: a wooden counter "
        "piled with crushed ice and silver and pink fish, a few red crabs, a green-and-white striped "
        "canvas awning on poles above, a hanging brass scale, no people, no text.", []),
    'rain_market_stall_flowers': ("A small open-air FLOWER STALL for a GBA-era RPG overworld, front view "
        "at a slight top-down angle, exactly 3 tiles wide and 2 tiles tall: tiered wooden shelves "
        "of buckets full of bright tulips, dahlias and sunflower bouquets in red, yellow, pink and "
        "purple, a red-and-white striped canvas awning on poles above, no people, no text.", []),
    # ---------------------------------------------------------- Redmond
    'rain_print_shop': (VIEW + FOOT.format(w=5, h=3) + WET +
        "a small old PRINT SHOP in a suburban town, same pixel style and scale as the reference: "
        "pale yellow brick walls, a wide shop window showing a cast-iron letterpress machine and "
        "stacks of paper, a dark blue awning, a hanging sign shaped like a big ink roller (no "
        "letters), a flat roof with a small vent, a wooden door with a glass pane centred on the "
        "bottom edge, a bundle of rolled posters by the door, no text.", [REF_CAFE]),
    'rain_loading_dock': (VIEW + FOOT.format(w=6, h=3) + WET +
        "a LOADING DOCK building at the back of a printing works, same pixel style and scale as the "
        "reference: grey corrugated metal walls, a raised concrete dock platform along the front "
        "with yellow-and-black striped edge and black rubber bumpers, two big roll-up shutter doors "
        "(one half open showing stacked paper rolls on pallets inside), a normal steel side door "
        "at the right on the bottom edge, a flat roof with a vent fan, a stack of wooden pallets, no "
        "text.", [REF_OFFICE]),
    'rain_gym_token': (VIEW + FOOT.format(w=7, h=4) + WET +
        "an old brick PRINTING WORKS used as the town gym (the Token Works), same pixel style and "
        "scale as the reference: warm orange-red brick walls, a SAWTOOTH factory roof of slanted "
        "glass skylights, a tall round brick chimney at the back right, a giant wooden LETTERPRESS "
        "TYPE BLOCK sculpture on the roof edge (a chunky wooden block with a raised abstract square "
        "shape, no readable letter), big arched factory windows with warm light, a pair of heavy "
        "dark green wooden doors centred on the bottom edge under a cast-iron canopy, symmetric, no "
        "text.", [REF_GYM]),
    # ---------------------------------------------------------- Seattle Gym 7
    'rain_gym_attention': (VIEW + FOOT.format(w=7, h=4) + WET +
        "a modern GYM building of timber and glass, a hall of spotlights (the Attention Gym), same "
        "pixel style and scale as the reference: warm cedar-wood plank walls with tall glass panels, "
        "a big low DOME of glass in the middle of the roof with a gold rim, four tall slim lamp "
        "masts on the roof corners whose warm golden spotlight beams all lean inward and meet above "
        "the dome, a deep gold-and-teal entrance canopy whose only emblem is a plain gold circle with four "
        "short rays like a spotlight (absolutely no eye symbol), wide glass double doors centred on "
        "the bottom edge, symmetric, friendly, no text.", [REF_GYM]),
    # ---------------------------------------------------------- Cascades
    'rain_datacentre': (VIEW + FOOT.format(w=12, h=4) + "In misty mountains: " +
        "a huge long low DATA CENTRE hall, same pixel style and scale as the reference: a big "
        "WINDOWLESS box of pale grey and white concrete wall panels with thin vertical ribs, a "
        "flat roof covered in rows of large dark grey cooling fan units, a few thin pipes, one "
        "small entrance with a dark steel security door and a tiny canopy centred on the bottom "
        "edge, a teal stripe along the base, small green status lights, no windows, no text.",
        [REF_LAB]),
    'rain_cooling_tower': ("A pair of industrial COOLING TOWERS units for a data centre in a GBA-era "
        "RPG overworld, front view at a slight top-down angle, exactly 3 tiles wide and 3 tiles "
        "tall: a boxy grey steel cooling tower with louvred slatted sides, two big round fan "
        "shrouds on top with dark fan blades, soft white steam rising from the top, a steel "
        "ladder on one side, pipes at the base. No text.", []),
    'rain_hydro_house': (VIEW + FOOT.format(w=6, h=3) + "In misty mountains: " +
        "a 1930s HYDRO-ELECTRIC POWERHOUSE at the foot of a dam, same pixel style and scale as the "
        "reference: pale concrete walls with tall narrow vertical art-deco windows glowing warm, "
        "a flat roof with a small control cupola, big steel pipes (penstocks) entering the back, "
        "high-voltage insulators and wires on a steel frame on the roof, a steel door centred on "
        "the bottom edge, no text.", [REF_OFFICE]),
    'rain_ranger_station': (VIEW + FOOT.format(w=5, h=3) + "In misty mountains: " +
        "a rustic mountain-pass RANGER STATION and rest stop, same pixel style and scale as the "
        "reference: dark brown log walls, a steep green metal roof with a little moss, a stone "
        "chimney, a wide covered porch with a bench, warm lit windows, a wooden door centred on the "
        "bottom edge, a wooden trail-map board beside the porch (blank).", [REF_SHED]),
    # ---------------------------------------------------------- nature
    'rain_fir': ("A single tall DOUGLAS FIR evergreen tree for a GBA-era RPG overworld, seen from the "
        "front at a slight top-down angle, exactly 2 tiles wide and 3 tiles tall, same size and "
        "outline as the reference tree: a dark blue-green conical crown of layered drooping "
        "branches in four tiers, a slight wet sheen on the top edges, a short dark red-brown trunk "
        "at the bottom centre. The crown is as wide as the whole image at its base.", [REF_PINE]),
    'rain_cedar': ("A single big WESTERN RED CEDAR tree for a GBA-era RPG overworld, seen from the "
        "front at a slight top-down angle, exactly 2 tiles wide and 3 tiles tall, same size and "
        "outline as the reference tree: a broad soft rounded-cone crown of deep green feathery "
        "drooping fronds in sweeping layers, a few bright lime-green tips, a thick reddish fluted "
        "trunk flaring at the base with a little green moss. The crown is as wide as the whole "
        "image.", [REF_TREE]),
    'rain_maple_moss': ("A single BIGLEAF MAPLE tree draped in moss for a GBA-era RPG overworld, seen "
        "from the front at a slight top-down angle, exactly 2 tiles wide and 3 tiles tall, same "
        "size and outline as the reference tree: a big round crown of broad bright green leaves, "
        "thick branches and trunk covered in fuzzy lime-green moss with a few small ferns growing "
        "on the branches, roots at the bottom centre. The crown is as wide as the whole image.",
        [REF_TREE]),
}

GS.PROMPTS.update(PROMPTS)

if __name__ == '__main__':
    force = '--force' in sys.argv
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PROMPTS)
    with ThreadPoolExecutor(3) as ex:
        for name, rc, out in ex.map(lambda n: GS.run(n, force), names):
            print(name, rc, out.strip(), flush=True)
