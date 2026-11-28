"""Stage 3 exterior block (Palo Alto, Mountain View, bay crossing, SFO).

Called at the very end of build.build(), after build_stage2, so every tile
here is appended after all older art and no existing id moves.
"""
import math
import os
import tempfile
from collections import Counter

from PIL import Image, ImageEnhance

import lib
import palette as P
import genart
import ground
import props
import gen.pixelize as PX
import stage3 as S3
from lib import Canvas, T
from build_stage2 import fit_canvas, mirror, FX

SOLID = {'solid': True}
WATER_MS = 280
WATERP = {'water': True, 'solid': True}


# ------------------------------------------------------------ dense stamps
def add_layout_stamp(sh, name, frames, layout, ms=500, note='', cell=None):
    """Same contract as build_stage2.add_layout_stamp ('O' over, 'B' solid,
    'b' walkable, 'D' door, '.' empty) but packs the non-empty cells one by
    one (no reserved empty slots) and adds only the cells that change in later
    frames. Keeps the exterior sheet under 4096 px tall."""
    if not isinstance(frames, (list, tuple)):
        frames = [frames]
    f0 = frames[0]
    w, h = f0.w // T, f0.h // T
    assert len(layout) == h and all(len(r) == w for r in layout), (name, w, h)
    base = [[-1] * w for _ in range(h)]
    over = [[-1] * w for _ in range(h)]
    for j in range(h):
        for i in range(w):
            code = layout[j][i]
            t = f0.crop(i * T, j * T, T, T)
            if code == '.':
                assert t.empty(), (name, i, j, 'not empty')
                continue
            pr = None
            if code == 'B':
                pr = dict(SOLID)
            elif code == 'D':
                pr = {'door': True}
            if cell and (i, j) in cell:
                pr = dict(pr or {}, **cell[(i, j)])
            if t.empty() and not pr and all(fr.crop(i * T, j * T, T, T).empty() for fr in frames[1:]):
                continue
            tid = sh.add(t, pr)
            if tid < 0:        # empty in frame 0 but drawn later: keep a slot
                c, r = sh.block(1, 1)
                sh.slots[sh.tid(c, r)] = t
                tid = sh.tid(c, r)
            seq = [tid]
            for fr in frames[1:]:
                ft = fr.crop(i * T, j * T, T, T)
                seq.append(tid if ft.key() == t.key() else sh.add(ft, pr) if not ft.empty() else _blank(sh, ft))
            if len(set(seq)) > 1:
                sh.animate(tid, seq, ms)
            (over if code == 'O' else base)[j][i] = tid
    st = {'w': w, 'h': h, 'layers': {'base': base}}
    if any(v >= 0 for r in over for v in r):
        st['layers']['over'] = over
    doors = [{'x': i, 'y': j} for j in range(h) for i in range(w) if layout[j][i] == 'D']
    if doors:
        st['door'] = doors
    sh.stamps[name] = st
    if note:
        sh.notes[name] = note
    return st


def _blank(sh, t):
    c, r = sh.block(1, 1)
    sh.slots[sh.tid(c, r)] = t
    return sh.tid(c, r)


# ------------------------------------------------------------ generated art
def sprite_from_image(im, width=None, height=None, colors=48, sat=1.3):
    """genart.sprite for an in-memory (pre-edited) source image."""
    im = genart._key_border(im)
    if sat != 1.0:
        a = im.getchannel('A')
        im = ImageEnhance.Color(im.convert('RGB')).enhance(sat).convert('RGBA')
        im.putalpha(a)
    fd, tmp = tempfile.mkstemp(suffix='.png')
    os.close(fd)
    im.save(tmp)
    old = PX._is_bg
    PX._is_bg = lambda r, g, b: False
    try:
        out = PX.pixelize(tmp, width=width, height=height, colors=colors)
    finally:
        PX._is_bg = old
        os.remove(tmp)
    cv = Canvas(out.width, out.height)
    data = list(out.getdata())
    for y in range(out.height):
        for x in range(out.width):
            c = data[y * out.width + x]
            cv.px[y][x] = c if c[3] else P.CLEAR
    genart._defringe(cv)
    return cv


def raw(name):
    return Image.open(os.path.join(genart.RAW, name + '.png')).convert('RGBA')


def native(name):
    """Generated art that already came out at tile scale: snap only."""
    im = raw(name)
    cv = Canvas(im.width, im.height)
    pal = [c for c in lib.palette_set() if c[3] == 255]
    cache = {}
    for y in range(im.height):
        for x in range(im.width):
            c = im.getpixel((x, y))
            if genart._bgish(c) or c[3] < 128:
                continue
            k = c[:3]
            if k not in cache:
                cache[k] = min(pal, key=lambda m: (m[0] - k[0]) ** 2 * 3 + (m[1] - k[1]) ** 2 * 4
                               + (m[2] - k[2]) ** 2 * 2)
            cv.px[y][x] = cache[k]
    bb = cv.to_image().getbbox()
    cv = cv.crop(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1])
    genart._defringe(cv)
    return cv


def place(spr, tw, th, shadow=True, align='bottom'):
    c = Canvas(tw * T, th * T)
    x = (c.w - spr.w) // 2
    y = c.h - spr.h - (1 if shadow else 0)
    if shadow:
        for xx in range(x + 2, x + spr.w + 1):
            c.put(xx, c.h - 1, P.SHADOW)
    c.blit(spr, x, max(0, y))
    return c


def building_layout(tw, th, foot, doors=(), open_cells=(), over_rows=None):
    """'O' above the footprint, 'B' in it, 'D' doors on the bottom row,
    'b' for open (walk-through) cells given as (x, y)."""
    over_rows = th - foot if over_rows is None else over_rows
    lay = []
    for j in range(th):
        row = ''
        for i in range(tw):
            if (i, j) in open_cells:
                row += 'b'
            elif j < over_rows:
                row += 'O'
            elif j == th - 1 and i in doors:
                row += 'D'
            else:
                row += 'B'
        lay.append(row)
    return lay


def gen_building(name, wt, colors=48, sat=1.3, height=None):
    s = genart.sprite(name, width=None if height else wt * T, height=height, colors=colors, sat=sat)
    th = math.ceil((s.h + 1) / T)
    c = Canvas(wt * T, th * T)
    c.blit(s, (c.w - s.w) // 2, th * T - s.h)
    return c


def hue_ramp(cv, test, ramp, region=None):
    x0, y0, w, h = region or (0, 0, cv.w, cv.h)
    cols = set()
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            c = cv.get(x, y)
            if c[3] == 255 and test(c):
                cols.add(c)
    if cols:
        genart.remap_ramp(cv, (x0, y0, w, h), list(cols), ramp)


def _orange(c):
    return c[0] > 160 and c[0] > c[1] + 35 and c[1] > c[2] + 10


def _sage(c):
    return c[1] >= c[0] and c[1] > c[2] + 8 and 90 < c[1] < 230 and c[0] > 80


# ------------------------------------------------------------ fixes
def fix_gym_norm():
    """Cut one storey from the source so the tower reads as FIVE floors,
    pixelize to 9 rows tall, repaint the spout medallion as a plain spout and
    return 3 frames with the waterfall streaks running down."""
    im = raw('ext_gym_norm')
    w, h = im.size
    # find the white floor bands in the glass (rows where the facade is mostly white)
    px = im.load()
    xs = range(int(w * 0.08), int(w * 0.25))
    white = []
    for y in range(h):
        n = sum(1 for x in xs if sum(px[x, y][:3]) > 660)
        white.append(n > len(xs) * 0.6)
    bands = []
    y = 0
    while y < h:
        if white[y]:
            y0 = y
            while y < h and white[y]:
                y += 1
            bands.append((y0, y))
        y += 1
    # glass storeys are the gaps between consecutive white bands below the roof
    storeys = [(a[1], b[0]) for a, b in zip(bands, bands[1:]) if b[0] - a[1] > 12]
    if len(storeys) >= 6:
        a, b = storeys[2][0], storeys[3][0]          # remove one middle storey
        top = im.crop((0, 0, w, a))
        bot = im.crop((0, b, w, h))
        im2 = Image.new('RGBA', (w, h - (b - a)), (255, 0, 255, 255))
        im2.paste(top, (0, 0))
        im2.paste(bot, (0, a))
        im = im2
    s = sprite_from_image(im, height=9 * T - 1, colors=48, sat=1.25)
    c = Canvas(6 * T, 9 * T)
    ox = (c.w - s.w) // 2
    for xx in range(ox + 2, ox + s.w + 1):
        c.put(xx, c.h - 1, P.SHADOW)
    c.blit(s, ox, c.h - 1 - s.h)
    # medallion: gold pixels in the top quarter, centre band -> aqua spout box
    cx = c.w // 2
    gold = [(x, y) for y in range(0, c.h // 4) for x in range(cx - 10, cx + 10)
            if c.get(x, y) in P.CLOTH_YELLOW or c.get(x, y) in P.HAIR_BLOND or c.get(x, y) in (P.DIRT[0], P.DIRT[1])]
    if gold:
        gx0 = min(x for x, _ in gold); gx1 = max(x for x, _ in gold)
        gy0 = min(y for _, y in gold); gy1 = max(y for _, y in gold)
        for y in range(gy0, gy1 + 1):
            for x in range(gx0, gx1 + 1):
                if c.get(x, y)[3]:
                    c.set(x, y, P.WHITE[2] if y > gy0 else P.WHITE[3])
        c.hline(gx0, gx1, gy1, P.WHITE[0])
        # spout mouth: dark slot + water pouring out
        mx = (gx0 + gx1) // 2
        c.hline(mx - 3, mx + 3, gy1 - 1, P.OUTLINE)
        for x in range(mx - 2, mx + 3):
            c.set(x, gy1, P.WATER[2])
        c.hline(gx0 - 1, gx1 + 1, gy0 - 1, P.OUTLINE)
        c.vline(gx0 - 1, gy0, gy1, P.OUTLINE); c.vline(gx1 + 1, gy0, gy1, P.OUTLINE)
        # aqua wave mark on the spout box (two wavy lines)
        wy = (gy0 + gy1) // 2 - 2
        for k, xx in enumerate(range(gx0 + 2, gx1 - 1)):
            off = [0, -1, 0, 1][k % 4]
            c.set(xx, wy + off, P.ROOF_TEAL[1])
            c.set(xx, wy + 3 + off, P.ROOF_TEAL[2])
    # waterfall: the dense column of WATER/GLASS/SKY blues around the centre
    blues = set(P.WATER) | set(P.SKY) | set(P.GLASS) | set(P.ROOF_BLUE) | set(P.EXP_BLUE)
    col_n = Counter()
    for y in range(c.h // 5, c.h * 3 // 4):
        for x in range(cx - 12, cx + 12):
            if c.get(x, y) in blues:
                col_n[x] += 1
    stream_x = [x for x in range(cx - 12, cx + 12) if col_n[x] > (c.h // 2) * 0.7]
    pts = []
    if stream_x:
        x0, x1 = min(stream_x), max(stream_x)
        for y in range(0, c.h - 8):
            for x in range(x0, x1 + 1):
                col = c.get(x, y)
                if col in blues or col in P.ROOF_TEAL:
                    r = sum(col[:3])
                    k = 0 if r < 330 else 1 if r < 480 else 2 if r < 600 else 3
                    c.set(x, y, P.WATER[k])
                    pts.append((x, y, k))
    frames = []
    for f in range(3):
        fr = c.copy()
        for x, y, k in pts:
            ph = (y + 4 * (3 - f) + (x % 2) * 2) % 6
            if ph == 0:
                fr.px[y][x] = P.WATER[3]
            elif ph == 1 and k >= 1:
                fr.px[y][x] = P.WATER[2]
            elif ph == 3 and k >= 2:
                fr.px[y][x] = P.WATER[1]
        frames.append(fr)
    return frames


def palm_tree():
    """Generated trunk + a code-drawn starburst crown of fan fronds (the
    generated crown read as a round lollipop)."""
    src = native('ext_palm_tree')
    c = Canvas(32, 64)
    c.blit(src, (32 - src.w) // 2, 64 - src.h)
    top = 17
    for y in range(0, top):
        for x in range(32):
            c.px[y][x] = P.CLEAR
    cx, cy = 16, 13
    TR = P.TREE
    # dry skirt
    for k, dx in enumerate(range(-5, 6)):
        for y in range(cy + 1, cy + 6 - abs(dx) // 2):
            c.set(cx + dx, y, P.DIRT[0] if (dx + y) % 2 else P.TRUNK[1])
    fronds = [(-15, -2), (-13, -7), (-9, -11), (-4, -13), (2, -13), (7, -12), (12, -8),
              (15, -3), (14, 3), (-14, 3), (-10, 6), (10, 6)]
    for (fx, fy) in fronds:
        n = max(abs(fx), abs(fy))
        for i in range(1, n + 1):
            x = cx + round(fx * i / n)
            y = cy + round(fy * i / n + (i / n) ** 2 * 2.5)       # fronds droop at the tips
            light = fy < 0 and fx < 4
            c.set(x, y, TR[3] if light else TR[2])
            c.set(x, y + 1, TR[1])
            if i % 2 == 0 and i < n:
                c.set(x + (1 if fx > 0 else -1), y + 2, TR[1] if not light else TR[2])
    for (x, y) in ((cx - 1, cy - 1), (cx, cy - 2), (cx + 1, cy - 1), (cx, cy)):
        c.set(x, y, TR[4])
    out = c.copy()
    out.outline(P.OUTLINE)
    return out


def fix_ferry(s):
    """The generated radar mast read as a cross at sprite size: drop the
    crossbar, keep a short mast."""
    top = None
    for y in range(s.h):
        if any(s.px[y][x][3] for x in range(s.w)):
            top = y
            break
    # remove everything in the top 18% that is narrower than 6 px per row
    lim = int(s.h * 0.18)
    for y in range(top, top + lim):
        xs = [x for x in range(s.w) if s.px[y][x][3]]
        if xs and max(xs) - min(xs) < 9:
            for x in xs:
                s.px[y][x] = P.CLEAR
    return s


def fountain_quad_frames():
    """The plaza fountain recut in sandstone with a terracotta rim band:
    every neutral grey/brown pixel is re-ramped by luminance."""
    ramp = [P.DIRT[0], P.WALL_CREAM[0], P.WALL_CREAM[1], P.WALL_CREAM[2], P.WALL_CREAM[3]]
    keep = {P.OUTLINE, P.OUTLINE_SOFT}

    def lum(c):
        return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11
    out = []
    for fr in props.fountain_frames(3):
        f = fr.copy()
        for y in range(f.h):
            for x in range(f.w):
                c = f.px[y][x]
                if c[3] != 255 or c in keep or c in P.WATER:
                    continue
                if max(c[:3]) - min(c[:3]) < 48 or c in P.WOOD or c in P.HAIR_BROWN:
                    L = lum(c)
                    k = 0 if L < 95 else 1 if L < 140 else 2 if L < 175 else 3 if L < 210 else 4
                    f.px[y][x] = ramp[k]
        for y in range(1, f.h):
            for x in range(f.w):
                if f.px[y][x] in (ramp[1], ramp[2]) and f.px[y - 1][x] in P.WATER and y > f.h // 2:
                    f.px[y][x] = P.ROOF_RED[1]
        out.append(f)
    return out


def sheet_sprites(name, n, min_px=150):
    """Split a generated sheet into its n largest subjects (reading order)."""
    im = raw(name)
    w, h = im.size
    pxl = im.load()
    bg = [[genart._bgish(pxl[x, y]) for x in range(w)] for y in range(h)]
    seen = [[False] * w for _ in range(h)]
    boxes = []
    for y in range(h):
        for x in range(w):
            if seen[y][x] or bg[y][x]:
                continue
            st = [(x, y)]
            seen[y][x] = True
            x0 = x1 = x
            y0 = y1 = y
            cnt = 0
            while st:
                a, b = st.pop()
                cnt += 1
                x0, x1, y0, y1 = min(x0, a), max(x1, a), min(y0, b), max(y1, b)
                for da, db in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q, r = a + da, b + db
                    if 0 <= q < w and 0 <= r < h and not seen[r][q] and not bg[r][q]:
                        seen[r][q] = True
                        st.append((q, r))
            if cnt >= min_px:
                boxes.append((cnt, (x0, y0, x1 + 1, y1 + 1)))
    boxes = [b for _, b in sorted(boxes, reverse=True)[:n]]
    boxes.sort(key=lambda b: (b[1] // 60, b[0]))
    return [im.crop((b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2)) for b in boxes]


# ------------------------------------------------------------ registration
def conn_names():
    return props.FENCE_NAMES


def autotile_conn(sh, name, fn, props_=None, frames=1, ms=None):
    at, bykey = {}, {}
    for nm, conn in conn_names().items():
        if frames == 1:
            i = sh.add(fn(conn), props_)
        else:
            ids = [sh.add(fn(conn, f), props_) for f in range(frames)]
            sh.animate(ids[0], ids, ms)
            i = ids[0]
        at[nm] = i
        bykey[conn] = i
    at['byConnection'] = bykey
    sh.autotiles[name] = at
    sh.newline()
    return at


def build(sh):
    import build as B
    sh.newline()
    named = ground.named_pieces()

    # ===================================================== PALO ALTO
    B.build_area(sh, 'plaza', render=lambda k, nb, f, var=0: S3.area_tile('plaza', nb, var))
    pz = sh.autotiles['plaza']
    pz['c_variants'] = [pz['c'], sh.add(S3.area_tile('plaza', named['c'], 1))]
    sh.notes['plaza'] = 'sandstone'
    B.build_area(sh, 'bike_lane', render=lambda k, nb, f, var=0: S3.area_tile('bike_lane', nb, var))
    bl = sh.autotiles['bike_lane']
    bl['glyph_h'] = sh.add(S3.bike_glyph('h'))
    bl['glyph_v'] = sh.add(S3.bike_glyph('v'))
    for d in 'nesw':
        bl['arrow_' + d] = sh.add(S3.bike_arrow(d))
    sh.newline()

    # arcade columns (1x3 stamps) + north-south wing pieces
    for kind in ('l', 'm', 'open', 'r', 'corner_l', 'corner_r'):
        lay = ['O', 'O', 'b' if kind == 'open' else 'B']
        add_layout_stamp(sh, 'arcade_' + kind, S3.arcade_column(kind), lay)
    sh.add(S3.arcade_v(), SOLID, name='arcade_v')
    sh.add(S3.arcade_v(True), SOLID, name='arcade_v_end')
    add_layout_stamp(sh, 'kiosk_poster', S3.kiosk_poster(), ['O', 'B'])
    sh.newline()

    gate = gen_building('ext_university_gate', 5)
    th = gate.h // T
    add_layout_stamp(sh, 'university_gate', gate,
                     building_layout(5, th, 1, open_cells={(2, th - 1)}))
    lib_ = gen_building('ext_library_main', 9)
    th = lib_.h // T
    add_layout_stamp(sh, 'library_main', lib_, building_layout(9, th, 4, doors=(4,)))
    sh.newline()
    ge = gen_building('ext_gym_embedding', 7)
    th = ge.h // T
    add_layout_stamp(sh, 'gym_embedding', ge, building_layout(7, th, 4, doors=(3,)))
    bs = gen_building('ext_bookshop', 5)
    th = bs.h // T
    add_layout_stamp(sh, 'bookshop', bs, building_layout(5, th, 3, doors=(2,)))
    sh.newline()
    bg = gen_building('ext_bungalow', 5)
    th = bg.h // T
    add_layout_stamp(sh, 'bungalow', bg, building_layout(5, th, 3, doors=(2,)))
    bb = bg.copy()
    hue_ramp(bb, _sage, [P.ROOF_BLUE[1], P.ROOF_BLUE[2], P.ROOF_BLUE[3], P.WHITE[2]],
             (0, bb.h // 3, bb.w, bb.h * 2 // 3))
    hue_ramp(bb, _orange, [P.ROOF_SLATE[0], P.ROOF_SLATE[1], P.ROOF_SLATE[2], P.ROOF_SLATE[3]],
             (0, 0, bb.w, bb.h // 2))
    add_layout_stamp(sh, 'bungalow_blue', bb, building_layout(5, th, 3, doors=(2,)))
    dm = gen_building('ext_dorm', 6)
    th = dm.h // T
    add_layout_stamp(sh, 'dorm', dm, building_layout(6, th, 4, doors=(2, 3)))
    sh.newline()
    for nm, rawn in (('palm_tree', 'ext_palm_tree'), ('eucalyptus', 'ext_eucalyptus')):
        tr = place(palm_tree() if nm == 'palm_tree' else native(rawn), 2, 4)
        add_layout_stamp(sh, nm, tr, ['OO', 'OO', 'OO', 'BB'])
    ft = place(genart.sprite('ext_food_truck', width=4 * T - 2, colors=40), 4, 3)
    add_layout_stamp(sh, 'food_truck', ft, ['OOOO', 'BBBB', 'BBBB'])
    fq = fountain_quad_frames()
    add_layout_stamp(sh, 'fountain_quad', fq, ['OOO', 'BBB', 'BBB'], ms=220)
    sh.newline()

    # ===================================================== MOUNTAIN VIEW
    gn = fix_gym_norm()
    add_layout_stamp(sh, 'gym_norm', gn, building_layout(6, 9, 4, doors=(2, 3)), ms=[160, 160, 160])
    of = gen_building('ext_office_low', 8)
    th = of.h // T
    add_layout_stamp(sh, 'office_low', of, building_layout(8, th, 3, doors=(3, 4)))
    sh.newline()
    ob = of.copy()
    hue_ramp(ob, _orange, [P.ROOF_SLATE[1], P.ROOF_SLATE[2], P.ROOF_SLATE[3]])
    add_layout_stamp(sh, 'office_low_b', ob, building_layout(8, th, 3, doors=(3, 4)))
    sb = place(genart.sprite('ext_shuttle_bus', width=5 * T - 2, colors=40), 5, 3)
    add_layout_stamp(sh, 'shuttle_bus', sb, ['OOOOO', 'BBBBB', 'BBBBB'])
    for i, part in enumerate(sheet_sprites('ext_sculptures', 3)):
        spr = sprite_from_image(part, height=29, colors=32, sat=1.2)
        add_layout_stamp(sh, 'sculpture_' + 'abc'[i], place(spr, 1, 2), ['O', 'B'])
    add_layout_stamp(sh, 'dry_fountain', S3.dry_fountain(), ['BB', 'BB'])
    sh.add(S3.bike_colourful(), SOLID, name='bike_colourful')
    sh.newline()
    B.build_area(sh, 'marsh', frames=2, props=WATERP,
                 render=lambda k, nb, f, var=0: S3.marsh_tile(nb, f))
    for top in (False, True):
        a = sh.add(S3.marsh_grass(0, top), {'grass': True},
                   name='marsh_grass_top' if top else 'marsh_grass')
        b = sh.add(S3.marsh_grass(1, top), {'grass': True})
        sh.animate(a, [a, b], B.GRASS_MS)
    sh.add(S3.reed_clump(0), SOLID, name='shoreline_reeds')
    sh.add(S3.reed_clump(1), SOLID, name='shoreline_reeds_b')
    sh.newline()
    autotile_conn(sh, 'boardwalk', lambda conn: S3.boardwalk(conn))
    # flooded street overlay (by connection, 3 frames)
    at, bykey = {}, {}
    for nm, conn in conn_names().items():
        nb4 = tuple(d in conn for d in 'nesw')
        ids = [sh.add(S3.flooded(nb4, f), {'puddle': True}) for f in range(3)]
        sh.animate(ids[0], ids, [300, 300, 300])
        at[nm] = ids[0]
        bykey[conn] = ids[0]
    at['byConnection'] = bykey
    sh.autotiles['flooded_street'] = at
    sh.newline()

    # ===================================================== BAY CROSSING
    B.build_area(sh, 'bay', frames=4, props=WATERP,
                 render=lambda k, nb, f, var=0: S3.bay_tile(nb, f, var))
    bay = sh.autotiles['bay']
    cv = [bay['c']]
    for var in (1, 2):
        fr = [sh.add(S3.bay_tile(named['c'], f, var), WATERP) for f in range(4)]
        sh.animate(fr[0], fr, WATER_MS)
        cv.append(fr[0])
    bay['c_variants'] = cv
    sh.newline()
    rw = []
    for var in (0, 1):
        fr = [sh.add(S3.rough_water(f, var), dict(WATERP, rough_water=True)) for f in range(3)]
        sh.animate(fr[0], fr, [200, 200, 200])
        rw.append(fr[0])
    sh.tiles['rough_water'] = rw[0]
    sh.tiles['rough_water_b'] = rw[1]
    for k in ('sky', 'hills_a', 'hills_b', 'flat', 'haze'):
        sh.add(S3.horizon(k), SOLID, name='horizon_' + k)
    bf = S3.buoy_frames()
    a = sh.add(bf[0], SOLID, name='buoy'); b = sh.add(bf[1], SOLID)
    sh.animate(a, [a, b], [600, 600])
    sh.add(S3.pylon(), SOLID, name='bridge_pylon')
    sh.add(S3.pier_post(), SOLID, name='pier_post')
    sh.newline()
    for colour in ('pink', 'orange'):
        B.build_area(sh, 'salt_pond_' + colour, props=WATERP,
                     render=lambda k, nb, f, var=0, col=colour: S3.salt_pond_tile(col, nb))
    autotile_conn(sh, 'pier', lambda conn: S3.boardwalk(conn, pier=True))
    dk = {}
    spec = {'nw': (1, 0, 1, 0), 'n': (1, 0, 0, 0), 'ne': (1, 0, 0, 1),
            'w': (0, 0, 1, 0), 'c': (0, 0, 0, 0), 'e': (0, 0, 0, 1),
            'sw': (0, 1, 1, 0), 's': (0, 1, 0, 0), 'se': (0, 1, 0, 1),
            'row_w': (1, 1, 1, 0), 'row': (1, 1, 0, 0), 'row_e': (1, 1, 0, 1),
            'col_n': (1, 0, 1, 1), 'col': (0, 0, 1, 1), 'col_s': (0, 1, 1, 1)}
    for nm, (n, s, w, e) in spec.items():
        dk[nm] = sh.add(S3.deck_piece(n, s, w, e))
    for side in 'nswe':
        dk['rail_' + side] = sh.add(S3.deck_rail(side))
    dk['abut_w'] = sh.add(S3.abutment('w'))
    dk['abut_e'] = sh.add(S3.abutment('e'))
    sh.autotiles['bridge_deck'] = dk
    sh.newline()

    # ===================================================== SFO
    B.build_area(sh, 'tarmac', render=lambda k, nb, f, var=0: S3.area_tile('tarmac', nb, var))
    tm = sh.autotiles['tarmac']
    for k in ('line_h', 'line_v', 'line_x', 'taxi_h', 'taxi_v', 'taxi_es', 'taxi_sw', 'taxi_ne',
              'taxi_nw', 'stop_bar', 'hatch'):
        tm[k] = sh.add(S3.tarmac_paint(k))
    for n in range(1, 10):
        tm['num_%d' % n] = sh.add(S3.tarmac_number(n))
    sh.newline()
    for ph in range(3):
        fr = S3.runway_light(ph)
        ids = [sh.add(f) for f in fr]
        sh.animate(ids[0], ids, [350, 350, 350])
        sh.tiles['runway_light_%s' % 'abc'[ph]] = ids[0]
    sh.add(S3.chainlink_gate(False), SOLID, name='chainlink_gate_closed')
    sh.add(S3.chainlink_gate(True), name='chainlink_gate_open')
    add_layout_stamp(sh, 'windsock', S3.windsock_frames(), ['O', 'B'], ms=[500, 400, 500])
    add_layout_stamp(sh, 'luggage_cart', S3.luggage_cart(), ['BB'])
    sh.newline()
    tf = gen_building('ext_terminal_facade', 14)
    th = tf.h // T
    add_layout_stamp(sh, 'terminal_facade', tf, building_layout(14, th, 3, doors=(6, 7)))
    sh.newline()
    ct = place(genart.sprite('ext_control_tower', height=7 * T - 2, colors=40), 3, 7)
    add_layout_stamp(sh, 'control_tower', ct, ['OOO'] * 5 + ['BBB'] * 2)
    jb = place(genart.sprite('ext_jet_bridge', width=4 * T - 1, colors=40), 4, 3)
    th = jb.h // T
    add_layout_stamp(sh, 'jet_bridge', jb, ['OOOO'] * (th - 1) + ['BBBB'])
    fu = place(genart.sprite('ext_fuel_truck', width=3 * T - 2, colors=40), 3, 2)
    add_layout_stamp(sh, 'fuel_truck', fu, ['OOO', 'BBB'])
    sh.newline()
    al = genart.sprite('ext_airliner', width=10 * T - 2, colors=48)
    ac = place(al, 10, math.ceil((al.h + 1) / T))
    th = ac.h // T
    add_layout_stamp(sh, 'airliner', ac, ['O' * 10] * (th - 2) + ['B' * 10] * 2)
    sh.newline()
    cp = place(native('ext_cargo_plane'), 6, 3)
    add_layout_stamp(sh, 'cargo_plane', cp, ['OOOOOO', 'BBBBBB', 'BBBBBB'])
    sh.newline()

    # cutscene sprites
    os.makedirs(FX, exist_ok=True)
    im = al.to_image()
    im.crop(im.getbbox()).save(os.path.join(FX, 'plane.png'))
    fe = fix_ferry(genart.sprite('ext_ferry', width=112, colors=40))
    im = fe.to_image()
    im.crop(im.getbbox()).save(os.path.join(FX, 'ferry.png'))
