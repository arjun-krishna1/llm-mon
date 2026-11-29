"""Source-art prompts for the snow exterior tileset, exterior_snow (ART-S4, Act 2 Ontario).

    python3 tools/art/tiles_exterior/gen_sources_snow.py [name ...] [--force]

Cached in tools/art/gen/raw/snow_*.png; build_snow.py never calls the generator.
At most 3 generations run at once (shared helper in gen_sources.py). Every prompt
also gets imagegen.STYLE appended (magenta background, GBA pixel style). All prompts
are recorded in docs/ART_CATALOG_SNOW.md ("Generation prompts").

Everything that has to tile (ground, paths, ice, ledges, snow caps on the existing
trees, bushes, rocks and street furniture) is drawn in code in snow.py; only the
hero objects (buildings, landmarks, vehicles, the bare maple) are generated.
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import gen_sources as GS
from gen_sources import VIEW, FOOT, RAW, REF_HOUSE

REF_GYM = os.path.join(RAW, 'ext_gym_gradient.png')
REF_LAB = os.path.join(RAW, 'ext_lab.png')
REF_TREE = os.path.join(RAW, 'ext_tree.png')
REF_TRAIN = os.path.join(RAW, 'ext_train_cab.png')
REF_SHELTER = os.path.join(RAW, 'ext_station_shelter.png')
REF_OFFICE = os.path.join(RAW, 'ext_office_low.png')
REF_SHED = os.path.join(RAW, 'ext_shed.png')
REF_TRUCK = os.path.join(RAW, 'ext_food_truck.png')
SIDE = ("Seen exactly from the side as in a top-down 3/4 GBA-era RPG overworld (the long side "
        "face is visible and a little of the top from above), facing LEFT. ")
WINTER = ("It is deep winter: a thick, soft, rounded layer of clean white snow with pale blue "
          "shading lies on every roof and ledge, a few short icicles hang from the eaves, ")

PROMPTS = {
    # ---------------------------------------------------------- houses
    'snow_house_red': (VIEW + FOOT.format(w=5, h=4) + WINTER +
        "a cosy two-storey Victorian house in a Toronto neighbourhood, same pixel style and scale as "
        "the reference house: RED BRICK walls with white window trim, a steep gabled roof completely "
        "covered in snow (only the dark grey roof edge shows), a red-brick chimney with a snow cap, "
        "warm glowing YELLOW lit windows, a small covered wooden front porch with two white posts and "
        "a dark green wooden door centred on the bottom edge, snow on the window sills.", [REF_HOUSE]),
    'snow_house_buff': (VIEW + FOOT.format(w=5, h=4) + WINTER +
        "a two-storey Ontario house, same pixel style and scale as the reference house: pale "
        "YELLOW-BUFF BRICK walls, a wide bay window on the left with warm glowing yellow lit panes, "
        "a hipped roof completely covered in snow with a small dormer window, white trim, a navy "
        "blue front door centred on the bottom edge with a little lamp beside it, a wreath of green "
        "pine on the door.", [REF_HOUSE]),
    'snow_house_dark': (VIEW + FOOT.format(w=5, h=4) + WINTER +
        "a narrow tall old brick house, same pixel style and scale as the reference house: dark "
        "BROWN-RED BRICK walls, a steep pointed front gable with decorative white wooden trim "
        "(gingerbread bargeboard) under a snow-covered roof, a round attic window, two tall windows "
        "with warm glowing yellow light, a red front door centred on the bottom edge reached by two "
        "stone steps.", [REF_HOUSE]),
    'snow_rowhouse': (VIEW + FOOT.format(w=9, h=4) + WINTER +
        "a terrace of THREE narrow attached two-storey Victorian brick row houses side by side "
        "sharing one long roof, same pixel style and scale as the reference house: red-brown brick "
        "walls, each house has its own small pointed gable with white trim, its own tall window with "
        "warm glowing yellow light and its own front door on the bottom edge (three doors evenly "
        "spaced: dark green, navy blue, maroon), one long snow-covered roof with three small brick "
        "chimneys with snow caps.", [REF_HOUSE]),
    'snow_donut_shop': (VIEW + FOOT.format(w=5, h=4) + WINTER +
        "a small friendly coffee-and-donut shop on a snowy street corner, same pixel style and scale "
        "as the reference house: one storey, cream walls with a deep red band, a flat roof with "
        "snow, a big long BLANK red sign board above the windows (completely plain, no letters, no "
        "logo), a round sign of a ring donut with pink icing on the right of the roof, a wide warm "
        "lit shop window showing shelves of donuts and a coffee machine, a glass door centred on the "
        "bottom edge, a little steam rising from a roof vent.", [REF_HOUSE]),
    # ---------------------------------------------------------- Toronto landmarks
    'snow_needle_tower': ("A very tall slender concrete observation tower for a GBA-era RPG town "
        "skyline, front view at a slight top-down angle, exactly 3 tiles wide and 8 tiles tall "
        "(very narrow and very tall): pale grey concrete with soft blue shading, a wide three-legged "
        "base at the bottom, a long tapering shaft, a round doughnut-shaped observation pod two "
        "thirds of the way up with a ring of dark windows and a small snow cap on top, a smaller "
        "second pod above it, and a thin red-and-white antenna spire at the very top with a red "
        "light, symmetric. An original design, not any real tower.", []),
    'snow_gym_dojo': (VIEW + FOOT.format(w=7, h=4) + WINTER +
        "an old red-brick university hall converted into a martial-arts DOJO used as the town gym, "
        "same pixel style and scale as the reference: red brick walls with pale stone corners, a big "
        "sweeping CURVED roof in Japanese style (eaves turned up at the ends) of dark slate tiles "
        "under a thick blanket of snow, a dark wooden entrance porch with a small curved roof, wide "
        "wooden sliding doors with paper panels centred on the bottom edge, two red paper lanterns "
        "hanging either side of the porch, a white cloth banner with a single bold black brush "
        "stroke curve (not a letter), tall arched windows with warm light, symmetric, no text.",
        [REF_GYM]),
    'snow_institute': (VIEW + FOOT.format(w=7, h=4) + WINTER +
        "a modern glass research institute building in a big city, same pixel style and scale as "
        "the reference lab: a flat roof with snow and a small rooftop garden of snowy shrubs, a "
        "front of tall blue-green GLASS curtain-wall panels in a white aluminium grid, one big "
        "slanted glass atrium box at the left, warm lights glowing inside on every floor, a glass "
        "double door centred on the bottom edge under a thin white canopy, symmetric-ish, no text.",
        [REF_LAB]),
    # ---------------------------------------------------------- Waterloo
    'snow_gym_wave': (VIEW + FOOT.format(w=4, h=3) + WINTER +
        "a TALL NARROW campus tower used as the town gym, same pixel style and scale as the "
        "reference, much taller than wide (4 tiles wide, about 7 tiles tall in total): deep "
        "blue-violet panelled walls, four storeys where the windows get further apart going up "
        "(one window gap, then two, then four), a large bright CYAN sound-WAVEFORM sculpture (a "
        "smooth sine wave ribbon) curving up the front of the tower, a tall radio ANTENNA mast with "
        "a blinking light and two small dish antennas on the snowy roof, a glass double door centred "
        "on the bottom edge, symmetric, no text.", [REF_GYM]),
    'snow_techpark': (VIEW + FOOT.format(w=8, h=3) + WINTER +
        "a long low two-storey tech-park office building on an engineering campus, same pixel style "
        "and scale as the reference: a flat roof with snow and rooftop air units, pale concrete and "
        "warm orange-brown brick panels, long ribbon windows of teal glass, a small glass entrance "
        "pavilion with a double glass door centred on the bottom edge, a bike rack with snow, no "
        "text.", [REF_OFFICE]),
    'snow_conference': (VIEW + FOOT.format(w=7, h=4) + WINTER +
        "a small modern conference centre pavilion where important leaders meet, same pixel style "
        "and scale as the reference: a wide gently curved roof with snow and a deep overhang, a "
        "tall glass front showing a warm lit hall with a long table inside, light stone walls at "
        "both ends, a row of five slim flagpoles in front carrying plain flags in simple solid "
        "colour bands (teal, gold, violet, red, green; no symbols, no real flags), a glass double "
        "door centred on the bottom edge, symmetric, no text.", [REF_LAB]),
    'snow_covered_bridge': ("An old RED wooden COVERED BRIDGE over a frozen stream for a GBA-era "
        "RPG overworld, " + SIDE.replace('facing LEFT. ', '') + "6 tiles wide and 3 tiles tall: a "
        "long barn-red plank side wall with a row of small square windows, a pitched shingle roof "
        "completely covered in thick snow, open dark square portal entrances at both the left and "
        "right ends showing the plank deck inside, grey stone abutments under each end, icicles on "
        "the eaves. Symmetric. No text.", []),
    'snow_sugar_shack': (VIEW + FOOT.format(w=5, h=3) + WINTER +
        "a small rustic maple SUGAR SHACK in the woods, same pixel style and scale as the reference "
        "shed: weathered grey-brown vertical plank walls, a steep snow-covered roof with a raised "
        "slatted steam vent cupola along the ridge puffing white steam, a stone chimney, a neat "
        "stack of split firewood against the left wall, two small metal sap buckets hanging on a "
        "post, a plank door centred on the bottom edge with a warm lit window beside it.", [REF_SHED]),
    # ---------------------------------------------------------- nature + vehicles
    'snow_maple_bare': ("A single bare leafless winter MAPLE tree for a GBA-era RPG overworld, seen "
        "from the front at a slight top-down angle, exactly 2 tiles wide and 3 tiles tall, same "
        "size and outline as the reference tree: a dark grey-brown trunk splitting into a wide "
        "rounded crown of many branching bare twigs and branches, thick white snow lying along the "
        "tops of the bigger branches, a couple of dry orange leaves still hanging, two small roots "
        "at the bottom centre. The crown is as wide as the whole image.", [REF_TREE]),
    'snow_plough': ("A municipal SNOWPLOUGH truck for a GBA-era RPG overworld, seen from the FRONT "
        "driving straight towards the viewer (nose pointing down the screen) at a top-down angle so "
        "the long roof and cargo bed are visible going up the image, exactly 2 tiles wide and 3 "
        "tiles tall: bright ORANGE cab and body, a wide angled steel plough blade across the front "
        "bottom, a hopper of grey salt in the back, amber flashing beacons on the cab roof, black "
        "tyres, headlights on. Symmetric. No text.", [REF_TRUCK]),
    'snow_streetcar': ("A city STREETCAR (tram) for a GBA-era RPG overworld, same pixel style as the "
        "reference train, " + SIDE + "exactly 6 tiles wide and 2 tiles tall: a long rounded body "
        "painted bright RED on the lower half and WHITE on the upper half with a thin black stripe "
        "between, a row of square passenger windows with warm light inside, a folding door near the "
        "front and one near the back, a single trolley pole on the roof reaching up to the right, "
        "a headlight at the front, small black wheels. An original livery: no logo, no text, no "
        "numbers.", [REF_TRAIN]),
    'snow_bus_shelter': ("A city BUS SHELTER on a snowy pavement for a GBA-era RPG overworld, front "
        "view at a slight top-down angle, exactly 3 tiles wide and 2 tiles tall: a thin dark metal "
        "frame, clear pale-blue glass back and side panels, a flat roof with a thick layer of snow, "
        "a simple bench inside, one side panel carrying a blank lit poster (plain light blue, no "
        "text), a little snow piled along the bottom. No text.", [REF_SHELTER]),
}

GS.PROMPTS.update(PROMPTS)

if __name__ == '__main__':
    force = '--force' in sys.argv
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PROMPTS)
    with ThreadPoolExecutor(3) as ex:
        for name, rc, out in ex.map(lambda n: GS.run(n, force), names):
            print(name, rc, out.strip(), flush=True)
