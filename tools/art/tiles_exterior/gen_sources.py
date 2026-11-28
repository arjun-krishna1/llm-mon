"""Source-art prompts for the generated (hero) exterior objects.

    python3 tools/art/tiles_exterior/gen_sources.py [name ...] [--force]

Results are cached in tools/art/gen/raw/ext_*.png; build.py only reads the
cache and never calls the generator. Runs at most 3 generations at once.
"""
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.dirname(HERE)
RAW = os.path.join(ART, 'gen', 'raw')
REF_HOUSE = os.path.join(RAW, 'ext_house_orange.png')

VIEW = ("Top-down 3/4 view exactly as in a GBA-era RPG overworld: the front wall faces the viewer "
        "and the roof is seen from above at an angle; symmetrical, centred, whole building visible. ")
FOOT = "Footprint {w} tiles wide by {h} tiles tall, where one tile is exactly one door-width. "

PROMPTS = {
    # ext_house_orange: lead's accepted test house (player house), copied in.
    'ext_house_blue': (VIEW + FOOT.format(w=5, h=5) +
        "A cosy two-storey family house in exactly the same style, scale and construction as the "
        "reference house, but with a BLUE tiled roof (no chimney on the right; a small round attic "
        "window instead), cream walls with white timber trim, flower boxes with red flowers under "
        "the two ground-floor windows, a single wooden door centred on the bottom edge.", [REF_HOUSE]),
    'ext_lab': (VIEW + FOOT.format(w=7, h=5) +
        "A wide, low, modern research laboratory, same pixel style as the reference: a flat-ish "
        "slate-grey roof seen from above with a row of three glass skylight panels and a small white "
        "satellite dish on the right of the roof, clean white walls with a teal stripe, a long band "
        "of large blue glass windows, a glass double sliding door centred on the bottom edge with a "
        "small teal panel above it, light grey stone foundation.", [REF_HOUSE]),
    'ext_center': (VIEW + FOOT.format(w=6, h=5) +
        "A public healing centre where trainers rest their creatures, same pixel style as the "
        "reference: bright TEAL tiled roof; centred on the front of the roof a large white square "
        "sign plate showing a teal microchip icon (square chip with little pins) with a white plus "
        "sign in its middle; white walls with teal trim; a wide glass automatic sliding double door "
        "centred on the bottom edge; a window on each side. Nothing red, no ball logo.", [REF_HOUSE]),
    'ext_mart': (VIEW + FOOT.format(w=5, h=5) +
        "A small corner shop, same pixel style as the reference: VIOLET tiled roof; above the door a "
        "round gold coin sign with a bold letter T embossed on it; cream walls; a striped violet and "
        "white awning over a big shop window full of goods on the left; a glass shop door centred on "
        "the bottom edge.", [REF_HOUSE]),
    'ext_gym': (VIEW + FOOT.format(w=7, h=6) +
        "A sturdy town arena building, same pixel style as the reference: deep red-brown tiled "
        "roof with a triangular stone pediment carrying a round gold emblem of a stylised brain "
        "circuit; light grey stone block walls with two white columns either side of the entrance; "
        "a big wooden double door centred on the bottom edge that is boarded shut with two wooden "
        "planks nailed across in an X; tall narrow windows.", [REF_HOUSE]),
    'ext_shed': (VIEW + FOOT.format(w=3, h=3) +
        "A small wooden garden tool shed, same pixel style as the reference: corrugated slate-grey "
        "metal roof, warm brown vertical plank walls, one small wooden door centred on the bottom "
        "edge, a tiny window.", [REF_HOUSE]),
    'ext_tree': ("A single round leafy deciduous tree for a GBA-era RPG overworld, seen from the front "
        "at a slight top-down angle, exactly 2 tiles wide and 3 tiles tall: a big round lumpy canopy "
        "made of several rounded leaf clusters, each cluster lit on its top-left with lighter green "
        "highlights and darker green underneath, dark green outline; a short brown trunk with two "
        "small roots at the bottom centre. Canopy as wide as the whole image.", []),
    'ext_bush': ("A single small round leafy shrub for a GBA-era RPG overworld, 1 tile wide and 1 tile "
        "tall, seen from the front at a slight top-down angle: a dome of rounded leaf clumps, bright "
        "green lit on the top-left, darker green underneath, dark green outline, flat bottom.", []),
    'ext_rock': ("A single grey boulder for a GBA-era RPG overworld, 1 tile wide and 1 tile tall, seen "
        "from the front at a slight top-down angle: rounded chunky rock with two facets, light grey "
        "top-left, darker grey lower right, a small crack, dark outline, flat bottom.", []),
    'ext_signpost': ("A single small wooden signpost for a GBA-era RPG overworld, 1 tile wide and 1 tile "
        "tall, seen from the front: one wide rectangular light-wood plank board with a darker wood "
        "frame on one thick short post, the board face blank with a few faint wood-grain lines, no "
        "text.", []),
    'ext_townsign': ("A single wide town welcome sign for a GBA-era RPG overworld, 2 tiles wide and 1.5 "
        "tiles tall, seen from the front: a wide cream-painted board with a green wooden frame and a "
        "small green roof cap, standing on two short wooden posts, blank face, no text.", []),
    'ext_mailbox': ("A single small mailbox on a short wooden post for a GBA-era RPG overworld, 1 tile "
        "wide and 1 tile tall, seen from the front at a slight angle: rounded-top metal box painted "
        "warm red with a little yellow flag raised on its side.", []),
    'ext_lamp': ("A single street lamp for a GBA-era RPG overworld, 1 tile wide and 2 tiles tall, seen "
        "from the front: slim dark green iron post with a small decorative base, topped by a square "
        "lantern with warm yellow glowing glass panes and a little pointed cap.", []),
    'ext_bench': ("A single park bench for a GBA-era RPG overworld, 2 tiles wide and 1 tile tall, seen "
        "from the front at a slight top-down angle: three warm wooden slats for the seat and a "
        "backrest, dark iron legs and armrests.", []),
    'ext_fountain': ("A round town-plaza stone fountain for a GBA-era RPG overworld, seen from the front at a "
        "top-down 3/4 angle, 3 tiles wide and 3 tiles tall: a low circular light-grey stone basin rim "
        "with a visible inner pool of bright blue water, a short central stone pillar with a small "
        "upper bowl and a little spout of white-blue water, symmetric, dark warm outline.", []),
    'ext_tree_b': ("A single conifer pine tree for a GBA-era RPG overworld, seen from the front, exactly 2 "
        "tiles wide and 3 tiles tall: layered triangular tiers of deep blue-green needles, each tier lit "
        "on its top-left edge with lighter green, darker underneath, dark outline, a short brown trunk "
        "at the bottom centre.", []),
    'ext_bush_flower': ("A single small round flowering shrub for a GBA-era RPG overworld, 1 tile wide and 1 "
        "tile tall, front view at a slight top-down angle: a dome of green leaf clumps dotted with "
        "small pink-and-white blossoms, lit top-left, dark outline, flat bottom.", []),
    'ext_stump': ("A single cut tree stump for a GBA-era RPG overworld, 1 tile wide, front view at a slight "
        "top-down angle: short wide brown bark stump with a pale tan top showing growth rings and two "
        "small roots, dark outline.", []),
    'ext_planter': ("A single square stone flower planter box for a GBA-era RPG town, 1 tile wide, front view "
        "at a slight top-down angle: light grey stone box filled with green leaves and red and yellow "
        "flowers, dark outline.", []),
    'ext_crate': ("A single wooden shipping crate for a GBA-era RPG town, 1 tile wide, front view at a slight "
        "top-down angle: light wood planks with darker cross braces, top face visible, dark outline.", []),
    'ext_signal_tower': ("A small friendly signal relay mast for a GBA-era RPG town, 2 tiles wide and 3 tiles "
        "tall, front view: a slim white-and-teal lattice antenna tower on a small square concrete base "
        "with a tiny equipment box, two small dish antennas on the sides, a round red beacon light at "
        "the very top, dark outline.", []),
    'ext_apartment': (VIEW + FOOT.format(w=6, h=8) +
        "A neat three-storey city apartment block, same pixel style as the reference: flat roof seen "
        "from above with a grey rooftop AC unit and a small antenna, warm sand-coloured brick walls "
        "with white trim, three rows of identical windows with blue glass and small balconies on the "
        "upper floors, a glass entrance door with a small canopy centred on the bottom edge, grey "
        "stone base.", [REF_HOUSE]),
    'ext_cafe': (VIEW + FOOT.format(w=5, h=6) +
        "A small cosy city cafe, same pixel style as the reference: low terracotta-and-cream building "
        "with a flat parapet roof, a green and white striped awning over a big front window showing "
        "cups and cakes, a small round hanging sign with a white coffee cup icon, a glass door "
        "centred on the bottom edge, two potted plants either side of the door.", [REF_HOUSE]),
    'ext_kiosk': ("A single slim futuristic info terminal kiosk for a GBA-era RPG city street, 1 tile wide "
        "and 2 tiles tall, front view: white and teal rounded casing on a small base, a glowing "
        "light-cyan screen in the upper half, a small keypad below it, dark outline.", []),
    'ext_billboard': ("A single wide billboard for a GBA-era RPG city, 3 tiles wide and 2 tiles tall, front "
        "view: a wide rectangular sign panel with a dark metal frame standing on two metal posts, the "
        "panel is a bright sky-blue gradient poster with a simple cute round creature silhouette in "
        "white, small lamps on top of the frame, no text.", []),
    'ext_streetlight': ("A single modern city street light for a GBA-era RPG, 1 tile wide and 2 tiles tall, "
        "front view: slim dark grey metal pole on a small round base, a curved arm at the top holding a "
        "flat white LED lamp head that glows soft yellow underneath, dark outline.", []),
    'ext_bikerack': ("A single city bike rack with one parked bicycle for a GBA-era RPG, 2 tiles wide and 1 "
        "tile tall, front view at a slight top-down angle: three silver hoop stands on the ground, a "
        "small teal bicycle leaning in one of them, dark outline.", []),
}


# ===== Stage 2 (Gradient Gym, Caltrain Line, Menlo Park). Appended only.
REF_GYM = os.path.join(RAW, 'ext_gym.png')
REF_LAB = os.path.join(RAW, 'ext_lab.png')
PROMPTS.update({
    'ext_gym_gradient': (VIEW + FOOT.format(w=7, h=5) +
        "A proud red-brick town gym hall, same pixel style and scale as the reference: warm red brick "
        "walls with cream stone corners, a slate-blue tiled roof, a big triangular cream stone "
        "pediment over the entrance carrying a carved relief of a smooth downhill curve with a bold "
        "downward arrow sliding along it (a slope with an arrow), two chalk-white columns either side "
        "of a big open blue double door centred on the bottom edge, tall arched windows with blue "
        "glass, slate-blue banners hanging between the windows.", [REF_GYM]),
    'ext_gym_bigram': (VIEW + FOOT.format(w=7, h=5) +
        "A quirky old town gym that is half vintage print shop, half little casino, same pixel style "
        "and scale as the reference: deep green walls with brass trim, a dark green tiled roof, a row "
        "of big cream square letter blocks across the front fascia like printer's type (just the "
        "blocks, plain), a large white dice with black pips mounted above the entrance, a green and "
        "cream striped awning, gold-framed shop windows, a wooden double door with brass handles "
        "centred on the bottom edge.", [REF_GYM]),
    'ext_campus_hq': (VIEW + FOOT.format(w=9, h=5) +
        "The landmark headquarters of a big tech company campus, same pixel style as the reference: "
        "a sleek wide modern white building with gold trim lines, a flat white roof seen from above "
        "with a rooftop garden strip and solar panels, a tall central atrium of blue glass, on the "
        "white front above the atrium a large gold emblem of three rising vertical bars like a bar "
        "chart inside a gold ring, long horizontal bands of blue glass windows, glass atrium double "
        "doors centred on the bottom edge, small potted trees by the entrance.", [REF_LAB]),
    'ext_campus_wing': (VIEW + FOOT.format(w=6, h=4) +
        "A side wing building of a modern tech campus, same pixel style as the reference: white "
        "walls with a thin gold stripe, a flat light grey roof seen from above with skylights, two "
        "long bands of blue glass windows, a single glass door centred on the bottom edge.", [REF_LAB]),
    'ext_campus_gate': ("A modern campus entrance arch gate for a GBA-era RPG overworld, front view at a "
        "slight top-down angle, 3 tiles wide and 2 tiles tall: two white square pillars with gold caps "
        "joined at the top by a white beam with a thin gold stripe, the opening between the pillars "
        "is empty (walk-through), plain beam with no text.", []),
    'ext_security_booth': ("A small security guard booth for a modern tech campus gate, GBA-era RPG overworld, "
        "front view at a slight top-down angle, 2 tiles wide and 2 tiles tall: white box with a flat "
        "roof with gold trim, a big blue glass window on the front, a little door on the side, a "
        "small lamp on the roof.", []),
    'ext_house_ranch': (VIEW + FOOT.format(w=6, h=3) +
        "A wide single-storey suburban ranch house, same pixel style and scale as the reference: a "
        "low wide hipped roof of warm brown shingles, pale sage-green wooden siding walls with white "
        "trim, a big front window with white shutters, a wooden front door centred on the bottom "
        "edge, and on the right side a carport with a flat roof on two slim white posts sheltering an "
        "empty concrete pad.", [REF_HOUSE]),
    'ext_vc_office': (VIEW + FOOT.format(w=5, h=4) +
        "A low upmarket investment office in a leafy suburb, same pixel style as the reference: a "
        "flat roof with wide wooden eaves seen from above, walls of warm cedar wood slats and tall "
        "floor-to-ceiling blue glass panels, a dark stone base, a glass door with a wooden frame "
        "centred on the bottom edge, two small round clipped bushes in square planters by the door.",
        [REF_LAB]),
    'ext_oak_tree': ("A single huge broad old oak tree for a GBA-era RPG overworld avenue, seen from the "
        "front at a slight top-down angle, 3 tiles wide and 4 tiles tall: a very wide spreading "
        "flattened canopy made of many rounded leaf clusters in warm olive and deep greens, lit on the "
        "top-left with yellow-green highlights, darker underneath; a thick gnarled brown trunk "
        "splitting into two limbs, roots at the bottom centre. Canopy as wide as the whole image.", []),
    'ext_station_shelter': ("A small commuter train platform shelter for a GBA-era RPG overworld, front view "
        "at a slight top-down angle, 4 tiles wide and 3 tiles tall: a long flat curved canopy roof of "
        "red-brown metal with a white fascia on four slim dark grey posts, a glass back wall panel, a "
        "wooden bench underneath, a small route map panel on the side.", []),
    'ext_train_cab': ("A single double-deck commuter passenger train car seen exactly from the side, as in a "
        "top-down 3/4 GBA-era RPG overworld (we see the long side face and a little of the roof from "
        "above), 6 tiles wide and 3 tiles tall: silver stainless-steel body with a red stripe along the "
        "bottom, two rows of dark blue windows (upper and lower deck), two pairs of sliding doors with "
        "small windows, grey roof with vents, the LEFT end is a sloped driver's cab with a windscreen "
        "and a headlight, the right end is flat with a gangway; dark bogies and wheels at the bottom.",
        []),
    'ext_ticket_machine': ("A single train station ticket vending machine for a GBA-era RPG overworld, 1 tile "
        "wide and 2 tiles tall, front view: tall red and white metal cabinet with a small sloped hood, "
        "a glowing light-cyan touch screen in the upper half, a card slot and a ticket tray below.", []),
    'ext_robotaxi': ("A single small white driverless robot taxi car for a GBA-era RPG overworld, parked, "
        "seen from the side at a slight top-down angle (roof visible), 3 tiles wide and 2 tiles tall: "
        "rounded white body, dark tinted windows, a spinning sensor dome on the roof with little "
        "cameras, a teal accent stripe, black wheels.", []),
    'ext_coffee_cart': ("A single little street coffee cart kiosk for a GBA-era RPG overworld, 2 tiles wide and "
        "2 tiles tall, front view at a slight top-down angle: a cream wooden cart with a brown and cream "
        "striped awning on two poles, a small espresso machine and cups on the counter, two spoked "
        "wheels, a tiny chalkboard leaning on the front.", []),
    'ext_power_pole': ("A single wooden utility power pole for a GBA-era RPG overworld, 1 tile wide and 3 tiles "
        "tall, front view: a tall brown wooden pole with a crossarm near the top holding three white "
        "insulators and a small grey transformer can, short wire stubs.", []),
})


def run(name, force):
    prompt, refs = PROMPTS[name]
    cmd = [sys.executable, os.path.join(ART, 'gen', 'imagegen.py'), name, prompt]
    for r in refs:
        cmd += ['--ref', r]
    if force:
        cmd.append('--force')
    r = subprocess.run(cmd, capture_output=True, text=True)
    return name, r.returncode, (r.stdout + r.stderr)[-400:]


if __name__ == '__main__':
    force = '--force' in sys.argv
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PROMPTS)
    with ThreadPoolExecutor(3) as ex:
        for name, rc, out in ex.map(lambda n: run(n, force), names):
            print(name, rc, out.strip())
