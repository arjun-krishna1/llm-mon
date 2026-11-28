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
        "The lobby of Benchmark Corp, a bright, friendly tech-company headquarters: a tall glass "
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
    # drawn in code (no generation): exact control of the rows, the grid and the one number
    'leaderboard': dict(proc='leaderboard',
                        floor=[(150, 162, 178), (204, 212, 222), (232, 236, 242), (250, 251, 253)],
                        ring=(214, 178, 72, 255)),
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
                    a[y0 + r * sc:y0 + (r + 1) * sc, x + q * sc:x + (q + 1) * sc, :3] = (246, 232, 186)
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
                                a[yb:yb + 1, x + q * sc:x + (q + 1) * sc, :3] = (204, 184, 122)
                            else:
                                a[y0 + r * sc:y0 + (r + 1) * sc, xb:xb + 1, :3] = (204, 184, 122)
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


def raw(bid):
    return os.path.join(GEN_RAW, 'spr_bg_%s.png' % bid)


def gen(bid, force=False):
    if BGS[bid].get('proc'):
        return None
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'gen'))
    import imagegen
    return imagegen.generate('spr_bg_%s' % bid, BGS[bid]['p'] + STYLE, [], force,
                             style=False, keep_full=True)


def background(bid):
    import battle
    if BGS[bid].get('proc'):
        return globals()[BGS[bid]['proc']]()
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


def build():
    out = {}
    for bid in BGS:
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
    else:
        print(sorted(build()))
