"""Battle backgrounds for stage 2+ (ART-C2): battle/bg_<id>.png (240x112) and their
platform pads battle/platform_{enemy,player}_<id>.png (128x32).

    python3 tools/art/sprites/battle_bgs.py                  # rebuild from cached sources
    python3 tools/art/sprites/battle_bgs.py --gen gym [--force]   # (re)generate a source

Same construction as bg_grass (battle.py): one generated GBA-style scene (wide, a back
wall / far scenery in the upper part and a big empty floor below) is cropped like the
grass source, box-reduced to 240x112, mode-filtered, cut to <=16 colours and snapped
to the master palette (tools/art/palette.py) in OKLab, then de-speckled. The pads are
drawn in code with the grass pad's shape (battle.platform) in the floor's own ramp, so
creatures stand on something that belongs to the room.
Draw positions are the same as bg_grass: bg at (0,0), enemy pad at (112,50), player
pad at (-8,96).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import P, ROOT, SPRITES, save, new  # noqa: E402

GEN_RAW = os.path.join(ROOT, 'tools', 'art', 'gen', 'raw')

STYLE = (" Style: authentic 16-bit GBA-era handheld monster-RPG battle background, original "
         "design, crisp hard-edged large pixels on a consistent grid, no anti-aliasing, no "
         "gradients, limited sunny palette, light from the upper left, simple readable shapes, "
         "few small details. Wide landscape image. Composition exactly like a classic handheld "
         "RPG battle backdrop: the far wall / far scenery fills the UPPER 45% of the image and a "
         "big, plain, mostly EMPTY flat floor fills the LOWER 55%, seen from a slightly raised "
         "3/4 angle; nothing standing in the middle of the floor, no characters, no creatures, "
         "no text, no letters, no logos, no border, no UI.")

BGS = {
    'gym': dict(p=(
        "Inside the Gradient Gym, a warm indoor battle arena that used to be a lecture hall: "
        "a back wall of big green chalkboards covered with simple white chalk arrows sloping "
        "downhill and small curves (no writing), wooden wainscot, a row of tall windows with "
        "soft daylight above; a polished honey-coloured wooden floor with a large white chalk "
        "circle drawn on it in the middle."),
        floor=[(150, 100, 60), (190, 134, 84), (224, 176, 120), (242, 212, 160)], floor_y=60,
        ring=(244, 246, 250, 255)),
    'station': dict(p=(
        "A Caltrain-style commuter railway platform on a sunny morning: in the far background a "
        "silver double-decker commuter train with a red stripe waiting at the platform edge, a "
        "small platform canopy on posts, a station clock and a bench far away, blue sky above "
        "with a few clouds and distant hills; the foreground is a wide empty light-grey concrete "
        "platform with a yellow safety line near the far edge."),
        floor=[(124, 130, 150), (166, 172, 188), (206, 210, 220), (238, 240, 244)], floor_y=46,
        ring=(232, 184, 48, 255)),
    'campus': dict(p=(
        "The lobby of Scorewell Labs, a bright, friendly tech-company headquarters: a tall glass "
        "wall in the back with sunlight and green trees outside, a white reception desk at the "
        "side, potted plants, a big wall screen showing a simple rising bar chart in gold, white "
        "and gold accents everywhere; the foreground is a wide empty polished pale stone floor "
        "with soft reflections."),
        floor=[(184, 164, 130), (220, 203, 164), (242, 230, 196), (252, 246, 226)], floor_y=43, floor_flat=True,
        ring=(232, 184, 48, 255)),
    'library': dict(p=(
        "A cosy old university library reading hall: tall dark wooden bookshelves full of "
        "colourful book spines along the back wall, a rolling library ladder, warm hanging lamps, "
        "an arched window with evening light; the foreground is a wide empty dark wooden floor "
        "with a large faded red patterned rug in the middle."),
        floor=[(107, 70, 48), (148, 98, 64), (189, 134, 84), (224, 176, 120)], floor_y=56, rug=True,
        floor_flat=True),

    # ---- ART-C3 ----
    'league': dict(p=(
        "The grand hall of the Frontier League at the summit: tall white marble columns with gold "
        "capitals, deep royal-blue banners hanging between them, a high arched window of pale "
        "morning sky at the back, gold trim, a few braziers with soft flames; the foreground is a "
        "wide empty polished white-and-blue marble floor with a large gold inlaid circle."),
        floor=[(118, 128, 168), (168, 176, 208), (210, 216, 236), (240, 242, 250)], floor_y=50, floor_flat=True,
        ring=(232, 184, 48, 255)),
    'snow': dict(p=(
        "A snowy Canadian forest clearing on a bright winter day: snow-laden dark green pine trees "
        "along the back, distant white hills, a pale blue sky with soft clouds, a few snowflakes; "
        "the foreground is a wide empty field of smooth white snow with soft blue shadows."),
        floor=[(150, 172, 206), (190, 208, 232), (222, 234, 246), (246, 250, 255)], floor_y=48),
    'rain_city': dict(p=(
        "A rainy harbour city street at dusk: tall brick and glass buildings with warm lit windows, "
        "a coffee shop awning, a distant ferry and a tall needle-shaped observation tower against a "
        "grey-blue cloudy sky, diagonal rain streaks; the foreground is a wide empty wet grey "
        "cobblestone plaza with soft puddle reflections."),
        floor=[(70, 78, 100), (100, 110, 132), (136, 146, 166), (176, 186, 204)], floor_y=50, floor_flat=True),
    'datacentre': dict(p=(
        "Inside a huge cool data centre hall: long rows of tall dark server racks with many tiny "
        "blinking green and blue status lights receding into the distance, overhead cable trays, "
        "cold blue lighting; the foreground is a wide empty floor of light grey raised floor tiles "
        "in a neat grid."),
        floor=[(84, 96, 118), (120, 134, 156), (162, 174, 192), (204, 212, 224)], floor_y=50),
    'dojo': dict(p=(
        "Inside a traditional wooden martial-arts dojo in winter: paper sliding screens along the "
        "back wall with snowy pines visible through an open one, dark wooden beams, a hanging blank "
        "scroll, a small shelf with a potted bonsai; the foreground is a wide empty floor of "
        "pale-green tatami mats with dark borders."),
        floor=[(120, 130, 76), (164, 172, 104), (200, 204, 136), (226, 228, 172)], floor_y=54),
    'tower': dict(p=(
        "The top floor of a tall stone tower at night: tall arched windows showing a starry violet "
        "sky and the lights of a city far below, stone pillars, hanging lanterns giving warm light, "
        "concentric ripple patterns carved in the walls; the foreground is a wide empty floor of "
        "smooth slate-blue stone slabs."),
        floor=[(62, 64, 100), (92, 94, 136), (128, 128, 170), (170, 168, 204)], floor_y=52, floor_flat=True,
        ring=(150, 214, 228, 255)),
    'water': dict(p=(
        "A calm lake on a sunny day: distant forested shore and hills under a blue sky with white "
        "clouds; the foreground is wide open calm blue water with gentle ripples and soft light "
        "sparkles, nothing on the water."),
        floor=[(40, 104, 168), (64, 140, 200), (112, 184, 228), (176, 224, 244)], floor_y=46,
        ring=(200, 236, 250, 255)),
    # ---- ART-S3 (stage 3 gaps, docs/reviews/STAGE3_CRITIQUE.md §10) ----
    'gym_tower': dict(p=(
        "Inside Ioffe's Stream Tower gym, a bright clean hall of glossy white square wall tiles "
        "with thin pale-grey grout lines and a teal tile stripe: along the back wall runs a raised "
        "teal water channel with a low white rim, and in the centre of the back wall a wide arched "
        "fountain sends a smooth arc of clear aqua water from a spout into the channel, a few "
        "white tile pillars with teal caps, small round porthole windows of blue sky high up; the "
        "foreground is a wide empty floor of pale white-and-light-grey square tiles in a simple "
        "grid."),
        floor=[(150, 170, 182), (196, 212, 220), (226, 236, 240), (248, 250, 252)],
        wall=(0.0, 0.49), floor_kind='tiles', ring=(64, 184, 196, 255)),
    'gym_embed': dict(p=(
        "Inside Bengio's Embedding Gym, a grand domed library hall: a tall curved back wall lined "
        "with warm wooden bookshelves full of colourful book spines arranged in coloured clusters, "
        "a big round domed skylight above with a pale green-gold glass pattern like a star map of "
        "dots and lines, brass railings and green reading lamps; the foreground is a wide, mostly "
        "plain floor of cream and sage-green square stone tiles, some tiles carrying a single "
        "large simple engraved block letter like A, B, C (just a few, far apart)."),
        floor=[(122, 84, 56), (216, 192, 136), (232, 207, 151), (242, 230, 196)],
        wall=(0.12, 0.545), floor_kind='letters', ring=(232, 184, 48, 255)),
    'tarmac': dict(p=(
        "An airport apron at golden late afternoon: in the far background a huge white wide-body "
        "cargo freighter jet seen from the side with its big nose door raised open and a ramp "
        "down, a small control tower and a low terminal far away, a row of tiny blue and amber "
        "runway edge lights along the horizon, a pale orange-blue sky with a few clouds; the "
        "foreground is a wide empty grey asphalt apron with a few painted yellow guide lines and "
        "a dashed white line."),
        floor=[(78, 82, 94), (104, 108, 120), (132, 136, 146), (160, 164, 172)],
        wall=(0.0, 0.42), floor_kind='asphalt', ring=(232, 184, 48, 255)),
    'bay': dict(p=(
        "On the deck of a long bridge crossing a wide bay in the morning: tall grey-white "
        "suspension bridge towers and thick cables rising into soft fog in the background, low "
        "fog banks lying over calm blue-grey water beyond a simple metal guard railing, faint "
        "distant hills and a far city skyline half hidden in the mist, a few white gulls; the "
        "foreground is a wide empty pale grey concrete bridge deck with a single painted lane "
        "line."),
        floor=[(110, 118, 132), (146, 152, 164), (182, 188, 196), (214, 218, 224)],
        wall=(0.0, 0.53), floor_kind='deck', ring=(232, 184, 48, 255)),
    'marsh': dict(p=(
        "A bayshore salt marsh on a calm hazy day: tall golden-green reeds and cattails along the "
        "back, shallow shining tidal channels and pink-orange salt ponds behind them, power-line "
        "towers and soft blue hills far away, a pale sky; the foreground is a wide empty "
        "boardwalk of weathered light-brown wooden planks running left to right, with short reeds "
        "peeking at its far edge."),
        floor=[(120, 86, 56), (160, 120, 80), (196, 158, 108), (224, 196, 148)],
        wall=(0.0, 0.47), floor_kind='planks'),
    # ---- ART-S4 (Act 2, Ontario: composed like ART-S3; floor kinds snow/ice/tatami/carpet/boards) ----
    'snow_route': dict(p=(
        "A long snowy highway route through Ontario countryside on a bright winter afternoon: in the "
        "background a line of snow-laden dark green pine trees and bare grey maples, a low split-rail "
        "fence half buried in snow, a few snowy hills, a distant red barn with a snowy roof, a pale "
        "blue winter sky with soft white clouds; the foreground is a wide empty field of smooth white "
        "snow with soft blue shadows and a few wind ripples."),
        floor=[(160, 180, 224), (212, 218, 230), (244, 246, 250), (255, 255, 255)],
        wall=(0.0, 0.46), floor_kind='snow', ring=(160, 184, 224, 255)),
    'ice_lake': dict(p=(
        "A frozen lake in winter: on the far shore a dark band of snowy pine forest and white hills, "
        "a pale cold sky, a small wooden ice-fishing hut far away on the left, snowdrifts along the "
        "shore; the foreground is a wide empty sheet of smooth pale-blue lake ice with long white "
        "glints and a few faint cracks."),
        floor=[(60, 108, 156), (108, 168, 212), (168, 220, 240), (228, 248, 252)],
        wall=(0.0, 0.47), floor_kind='ice', ring=(228, 248, 252, 255)),
    'toronto_street': dict(p=(
        "A big-city downtown street on a snowy winter night: tall red-brick and glass buildings with "
        "warm yellow lit windows, a red-and-white streetcar passing in the distance under a web of "
        "black overhead trolley wires, snow-covered awnings, old street lamps with warm light, a very "
        "tall slender concrete observation tower with a lit pod far away against a deep navy sky, "
        "big soft snowflakes falling; the foreground is a wide empty snowy street with dark wet tyre "
        "tracks and a pair of steel streetcar rails running left to right."),
        floor=[(58, 66, 88), (86, 98, 124), (124, 130, 150), (206, 210, 220)],
        wall=(0.0, 0.53), floor_kind='street_snow', ring=(232, 184, 48, 255)),
    'gym_dojo': dict(p=(
        "Inside Hinton's Backprop Dojo, a warm traditional wooden martial-arts hall in winter: dark "
        "wooden pillars and beams, white paper sliding screens along the back wall with snowy pines "
        "showing through one open screen, long hanging scrolls covered in abstract black brush-stroke "
        "marks like handwritten equations and arrows (no readable letters), a low raised wooden dais "
        "at the back with a red cushion, round paper lanterns glowing; the foreground is a wide empty "
        "floor of pale green-gold tatami mats with dark cloth borders."),
        floor=[(98, 104, 60), (164, 172, 104), (200, 204, 136), (226, 228, 172)],
        wall=(0.0, 0.5), floor_kind='tatami', ring=(200, 60, 68, 255)),
    'gym_wave': dict(p=(
        "The top floor of van den Oord's Wave Tower at night, a dark blue-violet sound studio: walls "
        "of deep violet acoustic panels inlaid with glowing cyan sine-wave lines of different "
        "lengths, a row of big round black speaker cones, green oscilloscope screens with wave "
        "traces, cables running along the floor edge, tall windows showing a starry night and snowy "
        "campus lights far below; the foreground is a wide empty floor of dark slate-violet square "
        "tiles."),
        floor=[(40, 36, 70), (72, 64, 120), (108, 84, 188), (144, 120, 220)],
        wall=(0.0, 0.56), floor_kind='tiles', ring=(72, 188, 174, 255)),
    'conference': dict(p=(
        "Inside a calm modern conference hall where important leaders meet: a long polished wooden "
        "table with small name cards and glasses of water running across the back, a big wall "
        "console with a row of twelve small brass key slots and one large red lever in the middle, "
        "tall windows with snow falling outside, a row of plain hanging banners in solid colour "
        "bands (teal, gold, violet, red, green; no symbols, no flags of real countries); the "
        "foreground is a wide empty floor of deep blue carpet."),
        floor=[(36, 64, 140), (60, 100, 200), (108, 152, 236), (160, 188, 240)],
        wall=(0.0, 0.6), fy=56, floor_kind='carpet', ring=(232, 184, 48, 255)),
    'sorting_room': dict(p=(
        "Inside an old abandoned post-office sorting room at dusk, a quiet legendary lair: a tall "
        "back wall of wooden pigeonhole shelves full of old white and cream envelopes with faint "
        "handwritten scribbles (no readable words), a big old cast-iron stamping machine with brass "
        "dials, canvas mail sacks, a high arched window with cold blue light and snow on the sill, a "
        "single hanging lamp with warm light, a few envelopes drifting in the air; the foreground "
        "is a wide empty floor of worn honey-brown wooden boards with a few scattered envelopes "
        "near the edges."),
        floor=[(107, 70, 48), (148, 98, 64), (189, 134, 84), (224, 176, 120)],
        wall=(0.0, 0.6), fy=56, floor_kind='planks', ring=(244, 246, 250, 255)),
    # ---- ART-S5 (Act 3) ----
    'seattle_rain': dict(p=(
        "A rainy harbour city waterfront in the afternoon: a row of old red-brick and cream market "
        "buildings with green awnings and warm lit windows, a big round street clock on a post, a "
        "white car ferry on grey-green water far behind, a tall slender observation tower with a "
        "saucer top far away, dark green fir-covered hills and soft grey clouds, light diagonal rain "
        "streaks; the foreground is a wide empty plaza of wet blue-grey paving stones with soft "
        "puddle reflections."),
        floor=[(70, 78, 100), (100, 110, 132), (136, 146, 166), (176, 186, 204)],
        wall=(0.0, 0.5), floor_kind='asphalt', ring=(232, 184, 48, 255)),
    'ferry_deck': dict(p=(
        "The open upper deck of a big green-and-white car ferry crossing a wide grey-green sound on a "
        "breezy rainy day: a white railing with orange life rings along the back, a short fat "
        "green-and-white funnel and a white wheelhouse with dark windows on the right, distant "
        "dark green forested islands and snowy mountains under soft grey clouds, seagulls; the "
        "foreground is a wide empty deck of green-painted steel plates with a yellow walkway line."),
        floor=[(28, 100, 64), (44, 116, 72), (66, 149, 80), (88, 196, 120)],
        wall=(0.0, 0.5), floor_kind='deck', ring=(232, 184, 48, 255)),
    'gym_attention': dict(p=(
        "Inside Vaswani's Attention Gym, a calm hall of spotlights: deep teal walls with tall gold "
        "light strips, a row of white marble busts on stone pedestals along the back wall, several "
        "warm golden spotlight beams from ceiling lamps crossing the room and landing on different "
        "busts, a big round glass skylight with rain on it; the foreground is a wide empty floor of "
        "dark polished slate tiles with small gold inlaid dots."),
        floor=[(40, 48, 72), (58, 66, 96), (86, 98, 124), (122, 136, 160)],
        wall=(0.0, 0.55), floor_kind='tiles', ring=(232, 184, 48, 255)),
    'gym_token': dict(p=(
        "Inside Sennrich's Token Works, an old printing works used as a gym: warm red-brick walls, "
        "tall wooden type cabinets full of tiny drawers, two big black cast-iron letterpress "
        "machines with flywheels, strings of freshly printed paper sheets hanging to dry across the "
        "top, sawtooth glass skylights with grey rainy light; the foreground is a wide empty floor "
        "of worn honey-brown wooden boards with a few ink stains."),
        floor=[(107, 70, 48), (148, 98, 64), (189, 134, 84), (224, 176, 120)],
        wall=(0.0, 0.55), fy=54, floor_kind='planks', ring=(200, 60, 68, 255)),
    'data_centre': dict(p=(
        "Deep inside the Cascade Data Centre: a long cold aisle between two rows of tall black "
        "server racks covered in tiny green and blue status lights, yellow overhead cable trays, "
        "white cooling units with fans at the end of the aisle, cold blue ceiling lights, a red "
        "warning beacon on a far wall; the foreground is a wide empty floor of light grey raised "
        "floor tiles with perforated vent tiles in a neat grid."),
        floor=[(84, 96, 118), (120, 134, 156), (162, 174, 192), (204, 212, 224)],
        wall=(0.0, 0.55), floor_kind='tiles', ring=(72, 188, 174, 255)),
    'cascade_forest': dict(p=(
        "A misty Pacific Northwest mountain forest on a damp morning: very tall dark green Douglas "
        "firs and red cedars, bigleaf maples draped in bright green moss, big ferns, a mossy boulder, "
        "distant snowy mountain peaks between the trees, soft grey mist; the foreground is a wide "
        "empty clearing of soft green moss and short grass with a few small ferns at the edges."),
        floor=[(37, 107, 69), (53, 137, 76), (79, 168, 82), (121, 200, 96)], floor_y=56),
    # drawn in code (no generation): exact control of the rows, the grid and the one number
    'leaderboard': dict(proc='leaderboard',
                        floor=[(150, 162, 178), (204, 212, 222), (232, 236, 242), (250, 251, 253)],
                        ring=(214, 178, 72, 255)),
    # ---- ART-S6 (Stage 6: the Summit, Victory Road, the League, the finale) ----
    'summit_trail': dict(p=(
        "A high mountain trail above the tree line on a bright clear morning: jagged grey granite "
        "peaks with white snowfields against a deep blue sky, a sea of white clouds far below "
        "filling the valleys, a few small wind-bent pine trees and a stone cairn at the sides, a "
        "small white observatory dome on a far ridge, strings of small plain coloured pennants "
        "fluttering; the foreground is a wide empty flat ledge of pale grey rock and gravel with "
        "a few small tufts of alpine grass at the edges."),
        floor=[(92, 88, 104), (132, 128, 142), (174, 170, 180), (212, 210, 216)],
        wall=(0.0, 0.56), fy=56, floor_kind='rock'),
    'victory_road': dict(p=(
        "Deep inside Victory Road, a great mountain cave: rough dark grey-violet rock walls, "
        "clusters of glowing blue and violet crystals growing from the walls, a still underground "
        "pool reflecting their light at one side, a thin stream of daylight falling from a crack "
        "in the high ceiling, a few stalagmites; the foreground is a wide empty floor of smooth "
        "dark grey stone with a little gravel."),
        floor=[(56, 52, 72), (82, 76, 100), (110, 104, 128), (142, 136, 158)],
        wall=(0.0, 0.47), fy=50, floor_kind='rock', ring=(108, 152, 236, 255)),
    'league_scale': dict(p=(
        "Inside the League's Scale chamber, a vast dark compute hall: rows of tall black machine "
        "racks glowing with warm orange status lights along both side walls, thick cables "
        "overhead, a GIANT round dial gauge on the back wall with an orange needle swinging to "
        "the right, a wide digital countdown display above it made of plain orange bars (no "
        "digits, no text), orange warning stripes along the walls; dramatic, powerful, a bit too "
        "fast."),
        floor=[(32, 34, 46), (54, 58, 76), (68, 74, 96), (86, 94, 118)],
        wall=(0.0, 0.55), floor_kind='tiles', ring=(240, 112, 40, 255)),
    'league_finetune': dict(p=(
        "Inside the League's Fine-tuning chamber, a warm workshop that is also a classroom: "
        "honey-coloured wooden walls, a big pegboard of neatly hung tools (wrenches, screwdrivers, "
        "calipers), a long wooden workbench with a vice and small clamps, a green chalkboard "
        "showing a messy scribble on the left turning into neat tidy lines on the right with a "
        "big arrow between (no writing), rows of small school desks, warm hanging lamps."),
        floor=[(107, 70, 48), (148, 98, 64), (189, 134, 84), (224, 176, 120)],
        wall=(0.0, 0.55), fy=54, floor_kind='planks', ring=(232, 184, 48, 255)),
    'league_eval': dict(p=(
        "Inside the League's Evaluation chamber, a quiet art gallery: deep red walls with a gold "
        "picture rail, a row of gold-framed pictures of everyday things (a cat, a dog, a bird, a "
        "red car, a sailing ship, a sunflower), each with a small blank brass label plate under "
        "it, soft gallery spotlights from above, and on the right a tall brass thermometer-like "
        "dial with a red needle; calm and precise. No text."),
        floor=[(107, 70, 48), (148, 98, 64), (189, 134, 84), (224, 176, 120)],
        wall=(0.0, 0.55), fy=54, floor_kind='planks', ring=(200, 60, 68, 255)),
    'league_align': dict(p=(
        "Inside the League's Alignment chamber, a calm study that is also a small courtroom: dark "
        "green wooden panelling, tall bookcases of old leather books, a raised wooden judge's "
        "bench in the middle with a big brass balance scale standing level on it, a polished brass "
        "railing with posts running across in front (a guardrail), green-shaded reading lamps, a "
        "tall window of soft evening light; quiet and thoughtful."),
        floor=[(28, 100, 64), (44, 116, 72), (66, 149, 80), (88, 196, 120)],
        wall=(0.0, 0.55), fy=54, floor_kind='carpet', ring=(232, 184, 48, 255)),
    'champion_hall': dict(p=(
        "The Champion's room, a grand university lecture theatre at the top of the League: a "
        "VERY LONG dark green blackboard across the whole back wall covered in clean white chalk "
        "diagrams (a small network of circles and arrows, a falling curve, little boxes linked by "
        "arrows, no writing), tall wooden panelling, curved tiers of wooden benches rising at both "
        "sides, a wooden lectern, warm light from high windows; inspiring and warm."),
        floor=[(107, 70, 48), (148, 98, 64), (189, 134, 84), (224, 176, 120)],
        wall=(0.0, 0.55), fy=54, floor_kind='planks', ring=(244, 246, 250, 255)),
    # drawn in code: the finale's world, clean and tampered
    'leaderboard_world': dict(proc='leaderboard_world',
                              floor=[(150, 162, 178), (204, 212, 222), (232, 236, 242), (250, 251, 253)],
                              ring=(214, 178, 72, 255)),
    'leaderboard_world_glitch': dict(proc='leaderboard_world_glitch',
                                     floor=[(118, 104, 150), (176, 160, 206), (214, 204, 236), (244, 240, 252)],
                                     ring=(240, 88, 72, 255)),
}

# chunky 5x7 digits for the number in the Leaderboard World's sky
DIGITS = {
    '0': ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
    '1': ['..##.', '.###.', '..##.', '..##.', '..##.', '..##.', '.####'],
    '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
}


def leaderboard():
    """The Leaderboard World (SAFETY_ARC §5): a pale, silent world whose ground is a ranking
    table: rows of a spreadsheet receding to a flat horizon, columns converging on one vanishing
    point, a matching ceiling of faint rows above, and one huge number hanging in the sky.
    Calm, clean, eerie; no faces, no horror."""
    W, H, hz = 240, 112, 44
    a = np.zeros((H, W, 4), np.uint8)
    a[..., 3] = 255
    sky = [(236, 238, 244), (228, 232, 240), (220, 226, 236)]
    for y in range(hz):
        a[y, :, :3] = sky[min(2, (hz - 1 - y) // 15)]
    # faint ceiling rows: spreadsheet lines receding up towards the horizon
    yy, k = hz - 2, 2.0
    while yy > 0:
        a[int(yy), :, :3] = (210, 216, 228)
        k *= 1.35
        yy -= k
    # the number
    txt, sc = '100.0', 4
    tw = sum((6 if c != '.' else 4) * sc for c in txt)
    x = (W - tw) // 2 + 30
    y0 = 4
    for c in txt:
        g = DIGITS[c]
        for r, row in enumerate(g):
            for q, ch in enumerate(row):
                if ch == '#':
                    a[y0 + r * sc:y0 + (r + 1) * sc, x + q * sc:x + (q + 1) * sc, :3] = (244, 220, 150)
                    # 1px shadow edge lower-right for a printed, solid look
        for r, row in enumerate(g):
            for q, ch in enumerate(row):
                if ch == '#':
                    for dy, dx in ((sc, 0), (0, sc)):
                        yb, xb = y0 + r * sc + dy, x + q * sc + dx
                        rr, qq = r + dy // sc, q + dx // sc
                        inside = rr < 7 and qq < 5 and g[rr][qq] == '#'
                        if not inside:
                            if dy:
                                a[yb:yb + 1, x + q * sc:x + (q + 1) * sc, :3] = (200, 170, 98)
                            else:
                                a[y0 + r * sc:y0 + (r + 1) * sc, xb:xb + 1, :3] = (200, 170, 98)
        x += (6 if c != '.' else 4) * sc
    # horizon line
    a[hz, :, :3] = (176, 184, 200)
    # ground: table rows, alternating, growing towards the viewer
    rows, yy, h = [], hz + 1, 1.6
    while yy < H:
        rows.append((int(yy), int(yy + h)))
        yy += h
        h *= 1.18
    vx = 120
    for i, (r0, r1) in enumerate(rows):
        base = (248, 249, 252) if i % 2 == 0 else (232, 236, 242)
        if i == 2:
            base = (246, 238, 208)          # the top row of the board, faintly gold
        a[r0:min(H, r1 + 1), :, :3] = base
        a[min(H - 1, r1), :, :3] = (196, 204, 218)       # row rule
        # cells: small rank block at the left of each column, and a bar
        t = (r0 - hz) / (H - hz)
        ch_ = max(1, int((r1 - r0) * 0.45))
        cy = r0 + max(1, (r1 - r0 - ch_) // 2)
        for col in range(-6, 7):
            # column x at this depth (lines converge on vx at the horizon)
            cxl = vx + col * 40 * (0.08 + t * 1.4)
            bar_w = max(1, int(18 * (0.08 + t * 1.4) * (0.4 + 0.6 * ((i * 7 + col * 3) % 5) / 4)))
            x0 = int(cxl + 4 * (0.08 + t * 1.4))
            if r1 - r0 >= 4 and 0 <= x0 < W:
                colr = (170, 214, 206) if (col + i) % 3 else (196, 202, 216)
                a[cy:cy + ch_, max(0, x0):min(W, x0 + bar_w), :3] = colr
    # column rules converging on the vanishing point
    for col in range(-7, 8):
        for y in range(hz + 6, H):
            t = (y - hz) / (H - hz)
            xx = int(round(vx + (col * 40 - 20) * (0.08 + t * 1.4)))
            if 0 <= xx < W:
                a[y, xx, :3] = (196, 204, 218)
    return Image.fromarray(a)


def leaderboard_world():
    """ART-S6: the finale's arena. The Leaderboard World of bg_leaderboard, deeper: tall
    scoreboard towers stand on the horizon at both sides (rows, rank cells, bars), a gold
    first-place row runs across the floor, and the number hangs in the sky. Calm, measured,
    never hostile."""
    a = np.array(leaderboard())
    hz = 44
    towers = [(6, 18, 30), (30, 12, 22), (196, 14, 26), (218, 18, 34)]
    for x0, w, h in towers:
        y0 = hz - h
        a[y0:hz, x0:x0 + w, :3] = (214, 222, 234)
        a[y0:hz, x0, :3] = (150, 162, 178)
        a[y0:hz, x0 + w - 1, :3] = (150, 162, 178)
        a[y0, x0:x0 + w, :3] = (150, 162, 178)
        for k, yy in enumerate(range(y0 + 3, hz - 1, 4)):
            a[yy, x0 + 1:x0 + w - 1, :3] = (190, 200, 216)
            a[yy - 2, x0 + 2:x0 + 4, :3] = (214, 178, 72) if k == 0 else (168, 176, 192)
            bw = max(2, (w - 8) * (5 - k % 5) // 5)
            a[yy - 2, x0 + 6:x0 + 6 + bw, :3] = (124, 196, 186)
    return Image.fromarray(a)


def leaderboard_world_glitch():
    """ART-S6: the same world while Proxy tampers with the interface: a violet cast, torn
    horizontal slices shifted sideways, a few dead-pixel runs in red and green, the number
    split. Readable, not frightening."""
    a = np.array(leaderboard_world()).astype(int)
    rgb = a[..., :3]
    # violet cast: pull green down, blue up a little
    rgb[..., 1] = (rgb[..., 1] * 0.82).astype(int)
    rgb[..., 2] = np.minimum(255, rgb[..., 2] * 1.04 + 8).astype(int)
    a[..., :3] = rgb
    # torn slices
    for y0, h, dx in ((6, 5, 7), (19, 3, -9), (47, 2, 12), (63, 4, -6), (88, 3, 9)):
        a[y0:y0 + h] = np.roll(a[y0:y0 + h], dx, axis=1)
    # dead-pixel runs
    for x0, y, w, col in ((20, 30, 26, (240, 88, 72)), (150, 52, 18, (96, 224, 112)), (60, 78, 34, (240, 88, 72)),
                          (176, 96, 22, (228, 248, 252)), (102, 12, 10, (96, 224, 112))):
        a[y, x0:x0 + w, :3] = col
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# ---- ART-S3: composed backgrounds ------------------------------------------------------
# The generic path squashes the whole 3:2 source into 240x112 and lets a busy floor eat the
# palette. For the ART-S3 rooms only the far wall / far scenery is taken from the source
# (cropped at BGS[id]['wall'] = (top, bottom) as fractions of the source height, scaled to
# 240 wide without squashing, cut to 24 colours on its own and snapped to the master
# palette); the floor below it is drawn in code as a clean one-point-perspective floor
# (tiles, letter tiles, asphalt, bridge deck, boardwalk) in BGS[id]['floor'], so the pads
# and creatures sit on a calm, readable GBA floor.

LETTERS = {
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'B': ['####.', '#...#', '####.', '#...#', '#...#', '#...#', '####.'],
    'C': ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
    'K': ['#...#', '#..#.', '###..', '#..#.', '#...#', '#...#', '#...#'],
    'Q': ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
}


def _floor(kind, ramp, fy, W=240, H=112):
    """One-point perspective floor from row fy to the bottom; returns an RGB array."""
    a = np.zeros((H - fy, W, 3), np.uint8)
    yh = fy - 12.0                       # horizon a little above the wall base
    su, sv = 0.42, 0.0031                # tile size in floor units (~24px wide, ~10px deep near)
    r = [np.array(c) for c in ramp]
    def cell(x, y):
        d = (y - yh)
        return (x + 0.5 - 120) / d, 1.0 / d
    for y in range(fy, H):
        for x in range(W):
            u, v = cell(x, y)
            iu, iv = int(np.floor(u / su)), int(np.floor(v / sv))
            # tile edges: the cell index changes against the pixel to the left / above
            lu, _ = cell(x - 1, y)
            _, av = cell(x, y - 1)
            vedge = int(np.floor(lu / su)) != iu
            hedge = int(np.floor(av / sv)) != iv
            far = (y - fy) < 6
            if kind in ('tiles', 'letters'):
                c = r[3] if (iu + iv) % 2 == 0 else r[2]
                if far:
                    c = r[2] if (iu + iv) % 2 == 0 else r[1]
                if vedge or hedge:
                    c = r[1]
                    if far:
                        c = r[0]
            elif kind == 'asphalt':
                c = r[1] if not far else r[0]
                if (x * 7 + y * 13) % 29 == 0 and not far:
                    c = r[2]                                   # sparse aggregate
                if (x * 5 + y * 3) % 37 == 0 and not far:
                    c = r[0]
            elif kind == 'deck':
                c = r[2] if not far else r[1]
                ivj = int(np.floor(v / (sv * 2.2)))
                if int(np.floor(av / (sv * 2.2))) != ivj:
                    c = r[1] if not far else r[0]              # expansion joints
            elif kind == 'planks':
                pv = sv * 0.55
                ip = int(np.floor(v / pv))
                c = r[2] if ip % 2 else r[3]
                if far:
                    c = r[1] if ip % 2 else r[2]
                thin = pv * (y - yh) ** 2 < 3      # planks under 3px tall: no seams
                if int(np.floor(av / pv)) != ip and not thin:
                    c = r[0]
                # staggered butt joints, a nail pair near each
                bu = 1.3
                off = (ip % 3) * bu / 3
                if not thin and int(np.floor((lu + off) / bu)) != int(np.floor((u + off) / bu)):
                    c = r[1]
            # ---- ART-S4 floor kinds
            elif kind == 'snow':      # smooth snow field: soft wind ripples, blue lee shadows
                c = r[2] if not far else r[1]
                ripple = int(np.floor(v / (sv * 1.7) + 0.35 * np.sin(u * 1.3)))
                if int(np.floor(av / (sv * 1.7) + 0.35 * np.sin(u * 1.3))) != ripple and (x // 3 + ripple * 5) % 7 < 2:
                    c = r[1] if not far else r[0]
                elif (x * 13 + y * 7) % 53 == 0 and not far:
                    c = r[3]
            elif kind == 'ice':       # lake ice: long glints across, a couple of cracks
                c = r[2] if not far else r[1]
                # short horizontal glints and a hairline crack, sparse
                gi = int(np.floor(v / (sv * 1.4)))
                if int(np.floor(av / (sv * 1.4))) != gi and (hash((gi * 31) % 97) % 7 == 0) and \
                        (u * 3 + gi) % 4.0 < 0.7 and not far:
                    c = r[3]
                elif (x * 11 + y * 5) % 97 == 0:
                    c = r[1]
            elif kind == 'street_snow':   # snowy street at night: grey slush, dark tyre tracks
                c = r[3] if not far else r[2]
                for tu in (-1.1, -0.7, 0.6, 1.0):
                    if abs(u - tu) < 0.07:
                        c = r[1] if not far else r[1]
                if (x * 5 + y * 3) % 41 == 0 and not far:
                    c = r[2]
            elif kind == 'tatami':    # mats 2:1 with dark cloth borders, alternating direction
                mu, mv = sv * 120 * 0.42, sv * 2.0
                iu2, iv2 = int(np.floor(u / su)), int(np.floor(v / mv))
                rot = (iu2 + iv2) % 2
                c = r[2] if rot else r[3]
                if far:
                    c = r[1] if rot else r[2]
                if int(np.floor(av / mv)) != iv2 or vedge:
                    c = r[0]
                _ = mu
            elif kind == 'rock':      # ART-S6: flat granite / cave floor, a few small stones
                c = r[2] if not far else r[1]
                h = (int(u * 23) * 7 + int(v / sv * 3) * 13) % 37
                if not far and h == 0:
                    c = r[3]
                elif not far and h == 1:
                    c = r[1]
            elif kind == 'carpet':    # deep carpet: flat, a faint woven diamond
                c = r[0] if far else r[1]
                if not far and (x * 7 + y * 13) % 61 == 0:
                    c = r[0]
            a[y - fy, x] = c
    # markings
    def line_u(u0, col, dash=None, width=1.0):
        for y in range(fy + 1, H):
            d = y - yh
            x0 = 120 + u0 * d - 0.5
            w = max(1, int(round(width * d / 30)))
            if dash and int(np.floor((1.0 / d) / dash)) % 2:
                continue
            for k in range(w):
                xx = int(round(x0)) + k
                if 0 <= xx < W:
                    a[y - fy, xx] = col
    def line_v(v0, col, x0=0, x1=W, dash=None):
        y = int(round(yh + 1.0 / v0))
        if fy <= y < H:
            for x in range(x0, x1):
                if dash and (x // dash) % 2:
                    continue
                a[y - fy, x] = col
                if y + 1 < H and 1.0 / v0 > 30:
                    a[y + 1 - fy, x] = col
    if kind == 'asphalt':
        yel, whi = (232, 184, 48), (236, 236, 228)
        line_v(1 / 9.0, whi, dash=6)                         # far dashed hold line
        line_u(-2.6, yel, width=1.4)                         # taxi lead-in lines
        line_u(2.3, yel, width=1.4)
        line_v(1 / 22.0, yel, x0=0, x1=62)                   # stop bar, left
    if kind == 'street_snow':     # a pair of streetcar rails running into the distance
        for u0 in (-0.35, -0.18):
            line_u(u0, (168, 180, 192), width=0.8)
    if kind == 'deck':
        line_u(-0.95, (236, 236, 228), dash=sv * 2.0, width=1.2)
        line_u(1.9, (232, 184, 48), width=1.0)
    if kind == 'letters':      # a few engraved letters on near tiles, clear of the pads
        for ch, (cx, cy, k) in (('A', (20, 60, 1)), ('Q', (84, 56, 1)), ('B', (206, 92, 2)),
                                ('C', (140, 99, 2))):
            g = LETTERS[ch]
            for rr, row in enumerate(g):
                for q, chx in enumerate(row):
                    if chx == '#':
                        for dy in range(k):
                            for dx in range(k):
                                yy, xx = cy + rr * k + dy - fy, cx + q * k + dx
                                if 0 <= yy < H - fy and 0 <= xx < W:
                                    a[yy, xx] = r[0]
    return a


def composed(bid):
    import battle
    cfg = BGS[bid]
    p = raw(bid)
    if not os.path.exists(p):
        return None
    src = Image.open(p).convert('RGB')
    w, h = src.size
    t, b = cfg['wall']
    wall = src.crop((0, int(h * t), w, int(h * b)))
    wh = cfg.get('fy', 52)     # squashed to the floor line like the generic path (~0.8)
    wall = wall.resize((240, wh), Image.BOX).filter(ImageFilter.ModeFilter(3))
    wall = wall.quantize(24, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGBA')
    wall = battle.snap_img(wall, None, chroma_w=1.3)
    wall = battle.clean_specks(wall)
    fy = wh
    out = np.zeros((112, 240, 4), np.uint8)
    out[..., 3] = 255
    out[:fy] = np.array(wall)[wh - fy:wh] if wh >= fy else np.array(wall)
    fl = Image.fromarray(_floor(cfg['floor_kind'], cfg['floor'], fy)).convert('RGBA')
    fl = battle.snap_img(fl, None, chroma_w=1.3)
    out[fy:] = np.array(fl)
    # 1px shadow line where the wall meets the floor
    out[fy, :, :3] = (np.array(out[fy, :, :3], int) * 3 // 4).astype(np.uint8)
    return Image.fromarray(out)


def raw(bid):
    return os.path.join(GEN_RAW, 'spr_bg_%s.png' % bid)


def gen(bid, force=False):
    if BGS[bid].get('proc'):
        return None
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'gen'))
    import imagegen
    return imagegen.generate('spr_bg_%s' % bid, BGS[bid]['p'] + STYLE, [], force,
                             style=False, keep_full=True)


def _scale_display(im):
    """ART-S6 league_scale: the generator put letter-like marks on the countdown display;
    repaint it as plain orange bars (no text)."""
    px = im.load()
    for y in range(4, 11):
        for x in range(86, 155):
            px[x, y] = (32, 34, 46, 255)
    for i, x in enumerate(range(88, 152, 8)):
        for y in range(6, 9):
            for k in range(6):
                px[x + k, y] = (224, 112, 40, 255) if i < 6 else (84, 90, 112, 255)
        for k in range(6):
            px[x + k, 6] = (248, 160, 72, 255) if i < 6 else (84, 90, 112, 255)
    return im


def background(bid):
    import battle
    if BGS[bid].get('proc'):
        return globals()[BGS[bid]['proc']]()
    if BGS[bid].get('wall'):
        im = composed(bid)
        if bid == 'league_scale' and im is not None:
            im = _scale_display(im.copy())
        return im
    p = raw(bid)
    if not os.path.exists(p):
        return None
    try:
        src = Image.open(p).convert('RGB')
    except OSError:      # being written by a running generation
        return None
    w, h = src.size
    src = src.crop((0, int(h * 0.12), w, h))        # same framing as bg_grass
    g = src.resize((240, 112), Image.BOX).filter(ImageFilter.ModeFilter(3))
    fy = BGS[bid].get('floor_y')
    if fy:   # calm the floor (reflections, plank seams, the source's own chalk ring) so the
        # creatures and pads read on it, like the plain bg_grass meadow
        fl = g.crop((0, fy + 2, 240, 112)).filter(ImageFilter.ModeFilter(7)).filter(ImageFilter.ModeFilter(5))
        g.paste(fl, (0, fy + 2))
        if BGS[bid].get('floor_flat'):   # polished floor: each row its dominant colour,
            a = np.array(g)               # with a few long soft reflection streaks kept
            for y in range(fy + 2, 112):
                row = [tuple(c) for c in a[y]]
                a[y] = max(set(row), key=row.count)
            g = Image.fromarray(a)
    q = g.quantize(18, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGBA')
    q = battle.snap_img(q, None, chroma_w=1.3)
    q = battle.clean_specks(q)
    return q


def pad(bid, kind):
    """The grass pad's shape in the floor's own ramp: lighter top, rim, dark lip."""
    import battle
    ramp = [tuple(c) + (255,) for c in BGS[bid]['floor']]
    im = battle.platform(kind=kind)
    a = np.array(im)
    g = [np.array(c) for c in P.GRASS]
    tg = [np.array(c) for c in P.TALL_GRASS]
    # one step darker than the floor round it, so the pad reads as a raised mat
    m = {tuple(g[0]): ramp[1], tuple(g[1]): ramp[1], tuple(g[2]): ramp[1], tuple(g[3]): ramp[2],
         tuple(tg[0]): ramp[0], tuple(tg[1]): ramp[0]}
    out = a.copy()
    for k, v in m.items():
        sel = (a[..., :4] == np.array(k)).all(-1)
        out[sel] = v
    im = Image.fromarray(out).copy()
    if BGS[bid].get('ring'):        # chalk circle / safety line / gold inlay
        px = im.load()
        cx, cy, rx, ry = 63.5, 13.5, 52, 9.5
        for t in range(900):
            ang = t / 900 * 2 * np.pi
            x, y = int(round(cx + rx * np.cos(ang))), int(round(cy + ry * np.sin(ang)))
            if px[x, y][3]:
                px[x, y] = BGS[bid]['ring']
    if BGS[bid].get('rug'):
        px = im.load()
        for y in range(32):
            for x in range(128):
                dx, dy = (x - 63.5) / 44, (y - 13.5) / 8
                if dx * dx + dy * dy <= 1 and px[x, y][3]:
                    px[x, y] = (192, 68, 68, 255) if dx * dx + dy * dy > 0.7 else (156, 52, 56, 255)
                    if 0.55 < dx * dx + dy * dy < 0.7:
                        px[x, y] = (232, 184, 48, 255)
    return im


def build(only=None):
    out = {}
    for bid in BGS:
        if only and bid not in only:
            continue
        bg = background(bid)
        if bg is None:
            continue
        save(bg, SPRITES, 'battle', 'bg_%s.png' % bid)
        for kind in ('enemy', 'player'):
            save(pad(bid, kind), SPRITES, 'battle', 'platform_%s_%s.png' % (kind, bid))
        out[bid] = bg
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--gen':
        print(gen(a[1], '--force' in a))
    elif a and a[0] == '--only':           # rebuild just these ids: --only snow_route,ice_lake
        print(sorted(build(set(a[1].split(',')))))
    else:
        print(sorted(build()))
