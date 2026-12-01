"""Waterloo (Stage 4b): the town in deep winter, its interiors and Gym 6, the Wave Tower.

    waterloo        outdoor town (44x52, snow): the campus west of the creek, the town east of it
    wl_center       Model Center (heal point)         wl_mart      Token Mart (Act 2 stock)
    wl_eng          engineering building: the co-op job board, the Sequence Tutor, the Iron Ring
    wl_math         math building lobby (the giant pink tie)
    wl_quantum      quantum institute lobby (the cat)
    wl_techpark     tech-park office lobby (a museum case: the phone with the keyboard)
    wl_sugar        the sugar shack at the farmers' market (maple taffy on snow)
    wl_house        a family house by the rink
    wl_honey        HONEY RING coffee and donuts
    wl_dorm         a student rowhouse (the co-op roommates, the gift LSTM)
    wl_tunnels      the steam tunnels under campus (dark: DILATE's first use, the Iron Ring)
    gym6_lobby      Wave Tower 1F                       gym6_hard  B1 hard mode (threes)
    gym6_f1         2F ONE LAYER, OR A TREE (fuse eight tones in a tree, not all at once)
    gym6_f2         3F HOW FAR CAN YOU HEAR (dilated stairs, 16 inputs)
    gym6_f3         4F SHAPES (fusing machines: group sizes, counts on the pipes, a parts budget)
    gym6_f4         5F THE GAUNTLET (wire the tower, walk its predictions)
    gym6_top        6F Leader van den Oord

Seams (agreed for Stage 4): the road leaves the EAST edge at y = 23..24 (snowbanks on 22 and 25) ->
map `highway_401` (CONTENT-S4C), offset 0. The connection is declared only when highway_401.tmj
exists; until then the edge is ploughed shut and the town is a travel root for the validator
(`travelArrival: east_gate`). The conference centre's door (37,30) warps to `wl_conference`
(S4C); a guard stands in front of it until flag `pause_meeting_open` (FLAGS.md). The south stub
(x 35..36 at the bottom edge) is fenced: "road to the airport: closed for snow" (Act 3 leaves here).

The creek (x = 21) is thin ice: blocked everywhere except the road bridge (y 23..24, gated by
conference security until the player has crossed once) and the old covered bridge (lane y = 45),
reached through three frozen ponds (ICE below; solutions checked by ice_check()).
Gym geometry is mirrored in src/game/content/gym6.ts (G6 constants) and waveMath.ts.
"""
import collections
import json
import os

from mapdsl import MapDef, MAP_DIR, Tileset, h32
from interiors import room, rug, counter, signs

W, H = 44, 52
EAST_ROWS = (23, 24)
HWY = 'highway_401'
CONF = 'wl_conference'
CREEK_X = 21
LANE_Y = 45                 # the covered bridge's walkway
BRIDGE = (19, 43)           # covered_bridge stamp top-left (6x3)
GATE_X = 23                 # the road bridge's east end: security gates (rows 22..25)
CONF_DOOR = (37, 30)

# The three frozen ponds: '#' rock or bank, 'i' ice, '.' the way in / out. Top-left on the map.
ICE = [
    ((23, 32), ["#####.#####",
                "#iii#iiiii#",
                "#iiiiiiiii#",
                "##iiiiiii##",
                "#iiii#iiii#",
                "#iiiii#iii#",
                "##.########"], (5, 0), (2, 6)),
    ((25, 40), ["######.##",
                "#iiii#ii#",
                "#i#iiiii#",
                "#iii#ii##",
                "#iiiii#i#",
                ".iiiiiii#",
                "#ii#iiii#",
                "#########"], (6, 0), (0, 5)),
    ((8, 41), ["###.#######",
               "#iii#iiiii#",
               "#iii#iiiii#",
               "##iiiiii###",
               "#iiii#iiii.",
               "#iiiiiiiii#",
               "#iiiiii#ii#",
               "###########"], (10, 4), (3, 0)),
]


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


NB = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']


def blob(m, cells, name, ts='exterior_snow', layer='ground', variants=None):
    at = Tileset.get(ts).cat['autotiles'][name]
    first = m.ts(ts)[1]
    for (x, y) in cells:
        nb = {}
        for k, (dx, dy) in zip(KEYS, NB):
            xx, yy = x + dx, y + dy
            nb[k] = ((xx, yy) in cells) if (0 <= xx < m.w and 0 <= yy < m.h) else True
        for d, (a, b) in {'ne': ('n', 'e'), 'se': ('s', 'e'), 'sw': ('s', 'w'), 'nw': ('n', 'w')}.items():
            if not (nb[a] and nb[b]):
                nb[d] = False
        key = ''.join('1' if nb[k] else '0' for k in KEYS)
        tid = at['blob'][key]
        if key == '11111111' and variants and 'c_variants' in at:
            v = variants(x, y)
            if v is not None:
                tid = at['c_variants'][v]
        m.set(layer, x, y, first + tid)


def conn(m, cells, name, layer='detail', ts='exterior_snow'):
    at = Tileset.get(ts).cat['autotiles'][name]
    first = m.ts(ts)[1]
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in zip('nesw', ((0, -1), (1, 0), (0, 1), (-1, 0))) if (x + dx, y + dy) in cells)
        m.set(layer, x, y, first + at['byConnection'][c])


def forest_snow(m, cells):
    """The snow forest lattice (2x3 trees); leftover cells become snowy bushes."""
    F = Tileset.get('exterior_snow').cat['autotiles']['forest_snow']
    first = m.ts('exterior_snow')[1]
    cells = set(cells)

    def inside(x, y):
        return (x, y) in cells or not (0 <= x < m.w and 0 <= y < m.h)
    anchors = set()
    for ax in range(-2, m.w + 2, 2):
        for ay in range(-3, m.h + 2, 2):
            if all(inside(ax + i, ay + j) for i in (0, 1) for j in (0, 1, 2)):
                anchors.add((ax, ay))
    covered = set()
    for (ax, ay) in anchors:
        for i in (0, 1):
            for j in (0, 1, 2):
                covered.add((ax + i, ay + j))
    for (ax, ay) in sorted(anchors, key=lambda a: a[1]):
        for dy, kind in ((0, 'top'), (1, 'mid'), (2, 'bottom')):
            y = ay + dy
            if kind == 'top' and (ax, ay - 2) in anchors:
                kind = 'join'
            if kind == 'bottom' and (ax, ay + 2) in anchors:
                continue
            lk = 'l_in' if (ax - 2, ay) in anchors else 'l_out'
            rk = 'r_in' if (ax + 2, ay) in anchors else 'r_out'
            m.set('detail', ax, y, first + F[kind + '_' + lk])
            m.set('detail', ax + 1, y, first + F[kind + '_' + rk])
    for (x, y) in sorted(c for c in cells if c not in covered and 0 <= c[0] < m.w and 0 <= c[1] < m.h):
        m.tile('detail', x, y, 'bush_snow')


def snow_ground(m, cells=None):
    for y in range(m.h):
        for x in range(m.w):
            if cells is not None and (x, y) not in cells:
                continue
            hv = h32(x, y, 3) % 100
            m.tile('ground', x, y, 'snow_' + ('a' if hv < 40 else 'b' if hv < 55 else 'c' if hv < 70 else 'd'))


def patch(m, cells, interior='frost_grass', top='frost_grass_top'):
    for (x, y) in cells:
        m.tile('ground', x, y, top if (x, y - 1) not in cells else interior)


def ice_check():
    """Every pond: the way out is reachable from the way in by sliding, and no reachable stop is a
    trap (the way in can always be reached again). Run by build_all(); raises on a broken pond."""
    D = {'U': (0, -1), 'D': (0, 1), 'L': (-1, 0), 'R': (1, 0)}

    def slide(g, p, d):
        x, y = p
        dx, dy = D[d]
        nx, ny = x + dx, y + dy
        if not (0 <= ny < len(g) and 0 <= nx < len(g[0])) or g[ny][nx] == '#':
            return None
        x, y = nx, ny
        while g[y][x] == 'i':
            nx, ny = x + dx, y + dy
            if not (0 <= ny < len(g) and 0 <= nx < len(g[0])) or g[ny][nx] == '#':
                break
            x, y = nx, ny
        return (x, y)

    def reach(g, s):
        seen = {s: 0}
        q = collections.deque([s])
        while q:
            p = q.popleft()
            for d in 'UDLR':
                n = slide(g, p, d)
                if n and n not in seen:
                    seen[n] = seen[p] + 1
                    q.append(n)
        return seen
    out = []
    for (ox, oy), rows, a, b in ICE:
        seen = reach(rows, a)
        assert b in seen, 'pond at %d,%d: no way through' % (ox, oy)
        for p in seen:
            assert a in reach(rows, p), 'pond at %d,%d: trapped at %s' % (ox, oy, p)
        out.append(seen[b])
    return out


# ============================================================================ the town
def door_cells(m, name):
    ts = m.ts('exterior_snow')[0] if name in Tileset.get('exterior_snow').cat['stamps'] else m.ts('exterior')[0]
    st = ts.cat['stamps'][name]
    out = []
    for grid in st['layers'].values():
        for j, row in enumerate(grid):
            for i, tid in enumerate(row):
                if tid is not None and tid >= 0 and ts.props.get(tid, {}).get('door'):
                    out.append((i, j))
    return out


def town():
    props = {'name': 'WATERLOO', 'music': 'waterloo', 'weather': 'snow', 'onEnter': 'wl.enter', 'onEnterEarly': 'wl.early'}
    if exists(HWY):
        props['connections'] = json.dumps({'east': {'map': HWY, 'offset': 0}})
    else:
        # until Highway 401 lands the town is reached by a debug start: count its arrival as a root
        props['travelArrival'] = 'east_gate'
    m = MapDef('waterloo', W, H, tilesets=['exterior', 'exterior_snow'], props=props)
    snow_ground(m)
    S = m.stamp
    solid_extra = set()      # cells made solid with invisible blockers (thin ice, drifts we draw as snow)

    # ---------------------------------------------------------------- borders: snowy forest
    border = rect(0, 0, W - 1, 2) | rect(0, 0, 1, H - 1) | rect(W - 2, 0, W - 1, H - 1) | rect(0, H - 3, W - 1, H - 1)
    border -= rect(W - 2, EAST_ROWS[0], W - 1, EAST_ROWS[1])       # the road to Highway 401
    border -= rect(35, H - 3, 36, H - 1)                            # the fenced south stub
    # the west bank south of campus and around the third pond is woods
    border |= rect(2, 41, 7, 48) | rect(19, 46, 20, 48) | rect(2, 36, 2, 40)
    forest_snow(m, border)

    # ---------------------------------------------------------------- roads and paths
    road = rect(3, 23, W - 1, 24) | rect(3, 4, 18, 5) | rect(3, 4, 4, 24) | rect(17, 4, 18, 24)
    blob(m, road, 'road_snow', variants=lambda x, y: 0)
    rs = Tileset.get('exterior_snow').cat['autotiles']['road_snow']
    f_snow = m.ts('exterior_snow')[1]
    for x in range(24, W - 2, 1):
        if x % 3 != 1:
            m.set('ground', x, 24, f_snow + rs['line_h'])
    paths = set()
    paths |= rect(19, 22, W - 3, 22) | rect(19, 25, W - 3, 25)                 # sidewalks east of the creek
    paths |= rect(5, 22, 16, 22) | rect(5, 6, 16, 6) | rect(5, 13, 16, 13)    # campus walks inside the ring
    paths |= rect(8, 12, 8, 12) | rect(13, 13, 14, 13) | rect(8, 20, 9, 21)    # door aprons
    paths |= rect(25, 20, 25, 21) | rect(31, 20, 32, 21) | rect(38, 21, 38, 21) | rect(27, 9, 27, 21)
    paths |= rect(35, 9, 35, 9) | rect(28, 26, 28, 31)                         # the footpath to the old bridge
    paths |= rect(34, 31, 41, 31) | rect(36, 32, 36, 47) | rect(41, 26, 41, 30) | rect(34, 39, 40, 39) | rect(39, 48, 39, 48)
    paths |= rect(35, 48, 38, 48) | rect(35, H - 3, 36, H - 1)                 # the market lane, the south stub
    paths |= rect(25, 39, 31, 39)                                              # between the first two ponds
    paths |= rect(19, LANE_Y, 24, LANE_Y)                                      # the covered bridge's walkway
    paths |= rect(6, 32, 6, 33) | rect(3, 32, 10, 33) | rect(11, 36, 19, 36) | rect(11, 37, 12, 40)
    paths |= rect(4, 39, 4, 40) | rect(4, 40, 12, 40) | rect(12, 26, 12, 26) | rect(3, 26, 19, 26)
    blob(m, paths, 'snow_path')

    # ---------------------------------------------------------------- the creek (thin ice: keep off)
    creek = {(CREEK_X, y) for y in range(3, H - 3)} - rect(CREEK_X, 22, CREEK_X, 25)
    conn(m, creek - {(CREEK_X, LANE_Y)}, 'frozen_stream', layer='ground')
    for (x, y) in creek:
        if y != LANE_Y:
            solid_extra.add((x, y))
    # road bridge deck over the creek (rails as bollards on the snowbank cells)
    for y in (22, 25):
        m.tile('detail', 20, y, 'bollard')
        m.tile('detail', 22, y, 'bollard')

    # ---------------------------------------------------------------- the frozen ponds
    for (ox, oy), rows, a, b in ICE:
        ice = set()
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                x, y = ox + i, oy + j
                if ch == 'i':
                    ice.add((x, y))
        blob(m, ice, 'ice', variants=lambda x, y: 1 if h32(x, y, 5) % 7 == 0 else 0)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                x, y = ox + i, oy + j
                if ch == '#':
                    inner = 0 < i < len(row) - 1 and 0 < j < len(rows) - 1
                    m.tile('detail', x, y, 'rock_snow' if inner or h32(x, y, 9) % 3 == 0 else 'snowdrift')
                elif ch == '.':
                    m.tile('ground', x, y, 'snow_footprints')
    # the creek banks beside the ponds and the corridor between them: drifts (no way round)
    for (x, y) in rect(22, 26, 22, 44) | rect(22, 46, 24, 48) | rect(23, 39, 24, 39) | rect(32, 39, 33, 39) \
            | rect(23, 26, 24, 31) | rect(29, 31, 33, 31) | rect(19, 37, 20, 44) | rect(13, 40, 18, 40):
        if (x, y) not in paths and m.L['detail'][y][x] == 0:
            m.tile('detail', x, y, 'snowdrift' if h32(x, y, 4) % 3 else 'rock_snow')

    # ---------------------------------------------------------------- the covered bridge
    S('covered_bridge', *BRIDGE)
    for x in range(BRIDGE[0], BRIDGE[0] + 6):
        for y in (BRIDGE[1], BRIDGE[1] + 1):
            solid_extra.add((x, y))

    # ---------------------------------------------------------------- campus (inside the ring road)
    S('lab', 5, 7)                       # the engineering building: door (8,11)
    S('gym_wave', 12, 6, tileset='exterior_snow')   # the Wave Tower: doors (13,12),(14,12)
    S('office_low_b', 5, 15)             # the math building: doors (8,19),(9,19) (the pink tie: wl.early)
    patch(m, rect(13, 16, 16, 20))       # the quad's frost grass
    for (x, y) in ((14, 14), (16, 14)):
        m.tile('detail', x, y, 'goose')
    m.tile('detail', 10, 13, 'goose')    # the goose that owns the walk to the engineering building
    S('streetlight_modern_snow', 5, 11)
    S('streetlight_modern_snow', 16, 11)
    S('bench_snow', 13, 21)
    m.tile('detail', 15, 21, 'sign_wood_snow')     # THE QUAD
    m.tile('detail', 11, 21, 'salt_box')
    # ---------------------------------------------------------------- campus south: institute, rowhouses, the tunnel hut
    S('research_institute', 3, 27)       # the quantum institute: door (6,31)
    S('rowhouse_snow', 11, 27)           # student rowhouses: doors (12,35),(15,35),(18,35)
    S('shed', 3, 34)                     # the steam-tunnel hut: door (4,38)
    patch(m, rect(13, 37, 18, 39))           # frost grass along the creek trail
    S('snowman_b', 9, 34)
    S('maple_bare', 8, 37)
    m.tile('detail', 10, 26, 'sign_wood_snow')     # CAMPUS SOUTH sign
    m.tile('detail', 20, 26, 'sign_wood_snow')     # THIN ICE sign (west bank)
    # ---------------------------------------------------------------- town north: tech park, HONEY RING, the rink
    S('techpark_office', 23, 4)          # door (27,8)
    S('donut_shop', 33, 3)               # HONEY RING: door (35,8)
    rink = rect(33, 10, 40, 13)
    boards = {(x, y) for (x, y) in rink if x in (33, 40) or y in (10, 13)} - {(36, 13)}
    conn(m, boards, 'rink_boards')
    for (x, y) in rink - boards - {(36, 13)}:
        m.tile('ground', x, y, 'rink_red_v' if x == 36 else 'rink_dot' if (x, y) == (34, 11) else 'rink_plain')
    m.tile('ground', 36, 13, 'snow_footprints')
    S('pine_snow', 30, 9)
    S('maple_bare', 38, 7)
    # ---------------------------------------------------------------- town: the Token Mart, Model Center, a house
    S('token_mart_snow', 23, 13)         # door (25,19)
    S('model_center_snow', 29, 14)       # doors (31,19),(32,19)
    S('house_snow_red', 36, 14)          # door (38,20)
    S('lamp_snow', 28, 20)
    S('lamp_snow', 35, 20)
    m.tile('detail', 34, 21, 'hydrant')
    m.tile('detail', 40, 21, 'mailbox_snow')
    # ---------------------------------------------------------------- the road, the bridge, the conference
    S('bus_shelter', 25, 26)
    S('sign_401', 40, 20)
    for y in range(22, 26):
        m.tile('detail', GATE_X, y, 'chainlink_gate_open')       # security gates (closed by wl.early until wl_bridge_open)
    S('food_truck', 30, 27)              # the caterers' van
    S('conference_centre', 34, 26)       # door (37,30) -> wl_conference (S4C)
    m.tile('detail', 29, 26, 'sign_wood_snow')     # OLD COVERED BRIDGE: FOOTPATH
    # ---------------------------------------------------------------- the farmers' market and the sugar shack
    S('sugar_shack', 37, 40)             # door (39,47)
    for (x, y) in ((34, 41), (34, 44)):
        S('kiosk', x, y)
    for (x, y) in ((40, 33), (34, 47)):
        m.tile('detail', x, y, 'crate')
    S('maple_bare', 34, 35)
    S('snowman_a', 40, 37)
    conn(m, rect(34, 49, 37, 49), 'fence_wood_snow')                 # the south stub's fence
    m.tile('detail', 34, 48, 'sign_wood_snow')                       # ROAD TO THE AIRPORT: CLOSED
    for (x, y) in rect(35, H - 2, 36, H - 1):
        solid_extra.add((x, y))
    # the east edge until Highway 401 exists: ploughed shut
    if 'connections' not in props:
        for y in EAST_ROWS:
            m.tile('detail', W - 1, y, 'snowdrift')
    for (x, y) in ((W - 2, 22), (W - 1, 22), (W - 2, 25), (W - 1, 25)):
        m.tile('detail', x, y, 'bush_snow')
    S('snowplough', 39, 32)
    for (x, y) in sorted(solid_extra):
        m.block(x, y)
    town_objects(m)
    return m


def town_objects(m):
    m.zone(0, 0, W, H, 'WATERLOO', music='waterloo')
    z = m.zone(13, 16, 4, 5, 'WATERLOO', music='waterloo', encounters='waterloo_campus')
    z = m.zone(13, 37, 6, 3, 'WATERLOO', music='waterloo', encounters='waterloo_creek')
    # ---------------------------------------------------------------- arrivals and doors
    m.spawn('east_gate', W - 3, 23, facing='left')
    m.door(8, 11, 'wl_eng', 'entrance', 'eng_door')
    m.door(13, 12, 'gym6_lobby', 'entrance', 'gym_door')
    m.warp(14, 12, 'gym6_lobby', 'entrance', facing='up')
    m.door(8, 19, 'wl_math', 'entrance', 'math_door')
    m.warp(9, 19, 'wl_math', 'entrance', facing='up')
    m.door(6, 31, 'wl_quantum', 'entrance', 'quantum_door')
    m.door(12, 35, 'wl_dorm', 'entrance', 'dorm_door')
    m.door(4, 38, 'wl_tunnels', 'entrance', 'tunnel_door')
    m.door(27, 8, 'wl_techpark', 'entrance', 'techpark_door')
    m.door(35, 8, 'wl_honey', 'entrance', 'honey_door')
    m.door(25, 19, 'wl_mart', 'entrance', 'mart_door')
    m.door(31, 19, 'wl_center', 'entrance', 'center_door')
    m.warp(32, 19, 'wl_center', 'entrance', facing='up')
    m.door(38, 20, 'wl_house', 'entrance', 'house_door')
    m.door(39, 47, 'wl_sugar', 'entrance', 'sugar_door')
    # the conference centre (S4C builds the hall): a guard stands on the step until the delegates arrive
    if exists(CONF):
        m.door(CONF_DOOR[0], CONF_DOOR[1], CONF, 'entrance', 'conference_door')
    else:
        # until CONTENT-S4C builds the hall the door is a sign (the guard stands in front of it anyway)
        m.sign(CONF_DOOR[0], CONF_DOOR[1], script='wl.conf_door', anySide=True)
        m.spawn('conference_door', CONF_DOOR[0], CONF_DOOR[1] + 1, facing='down')
    m.npc('wl_conf_guard', CONF_DOOR[0], CONF_DOOR[1] + 1, 'guard', script='wl.conf_guard', facing='down',
          hideIfFlag='pause_meeting_open')
    m.spawn('campus_side', 11, 40, facing='up')
    # ---------------------------------------------------------------- signs
    for (x, y) in ((15, 35), (18, 35)):
        m.block(x, y)
        m.sign(x, y, script='wl.rowhouse_locked', anySide=True)
    m.sign(15, 21, script='wl.quad_sign', anySide=True)
    m.sign(10, 26, script='wl.campus_sign', anySide=True)
    m.sign(20, 26, script='wl.thin_ice', anySide=True)
    m.sign(34, 30, script='wl.conf_sign', anySide=True)     # the notice on the building's front
    m.sign(29, 26, script='wl.footpath_sign', anySide=True)
    m.sign(34, 48, script='wl.south_stub', anySide=True)
    m.sign(40, 21, script='wl.route_sign', anySide=True)
    m.sign(11, 21, script='wl.salt_box', anySide=True)
    for x in (25, 26, 27):
        m.sign(x, 27, script='wl.bus_shelter', anySide=True)
    for x in range(30, 34):
        m.sign(x, 29, script='wl.caterers_van', anySide=True)
    for (x, y) in ((14, 14), (16, 14), (10, 13)):
        m.sign(x, y, script='wl.goose', anySide=True, name='goose%d_%d' % (x, y))
    for x in (5, 6, 7, 10, 11, 12):
        m.sign(x, 19, script='wl.math_facade', anySide=True, name='math%d' % x)
    for (x, y) in ((12, 12), (15, 12)):
        m.sign(x, y, script='wl.tower_facade', anySide=True, name='tower%d' % x)
    for y in (11, 12):
        m.sign(33, y, script='wl.rink', anySide=True, name='rink%d' % y)
    m.sign(39, 34, script='wl.snowplough', anySide=True)
    for (x, y) in ((34, 42), (34, 45)):
        m.sign(x, y, script='wl.market_stall', anySide=True, name='stall%d' % y)
    # ---------------------------------------------------------------- items
    m.item(16, 7, 'great_orb', 'item_wl_ring_orb', hidden=True)          # behind the Wave Tower
    m.item(2, 30, 'max_patch', 'item_wl_institute_patch', hidden=True)   # by the institute's west wall
    m.item(40, 35, 'big_patch', 'item_wl_market_patch')
    m.item(18, 39, 'retry_berry', 'item_wl_creek_berry')
    m.item(30, 37, 'max_patch', 'item_wl_pond_patch', hidden=True)    # out on the first pond (a rock's lee)
    m.item(41, 4, 'great_orb', 'item_wl_corner_orb', hidden=True)
    # ---------------------------------------------------------------- townsfolk (town side)
    m.npc('wl_officer', GATE_X + 1, 22, 'coach', script='wl.officer', facing='left', hideIfFlag='wl_bridge_open')
    m.npc('wl_officer_aside', GATE_X + 1, 21, 'coach', script='wl.officer', facing='down', showIfFlag='wl_bridge_open')
    m.npc('wl_reporter', 32, 25, 'woman', script='wl.reporter', facing='up', movement='look')
    m.npc('wl_camera', 33, 25, 'man', script='wl.camera', facing='up', movement='look')
    m.npc('wl_caterer', 29, 28, 'barista', script='wl.caterer', facing='up', movement='look')
    m.npc('wl_plough', 38, 34, 'hiker', script='wl.plough_driver', facing='right', movement='look')
    m.npc('wl_jogger', 29, 22, 'jogger', script='wl.jogger', facing='right', movement='wander', radius=2)
    m.npc('wl_coop', 26, 10, 'techie', script='wl.coop_student', facing='down', movement='look')
    m.npc('wl_mapleman', 35, 46, 'elder', script='wl.maple_vendor', facing='right', movement='look')
    m.npc('wl_farmer', 35, 42, 'woman_b', script='wl.market_farmer', facing='left', movement='look')
    m.npc('wl_kid', 36, 37, 'boy', script='wl.snow_kid', facing='down', movement='look')
    m.npc('wl_marc', 37, 9, 'trainer_m', script='wl.marc', facing='left', sight=3, trainer='wl_hockey', sightScript='wl.marc')
    m.npc('wl_ashok', 24, 10, 'founder', script='wl.ashok', facing='down', sight=3, trainer='wl_founder', sightScript='wl.ashok')
    # ---------------------------------------------------------------- townsfolk (campus side)
    m.npc('wl_tourguide', 10, 14, 'aide', script='wl.tour_guide', facing='down', movement='look')
    m.npc('wl_goose_kid', 12, 21, 'girl', script='wl.goose_kid', facing='up', movement='look')
    m.npc('wl_physicist', 8, 32, 'scholar', script='wl.physicist', facing='down', movement='look')
    m.npc('wl_priyanka', 7, 22, 'trainer_f', script='wl.priyanka', facing='right', sight=4, trainer='wl_student', sightScript='wl.priyanka')
    m.npc('wl_wen', 15, 15, 'kid_scientist', script='wl.wen', facing='left', sight=2, trainer='wl_mathie', sightScript='wl.wen')
    m.npc('wl_ringer', 6, 39, 'engineer', script='wl.ring_owner', facing='right', movement='look')
    # W-1: Yilong got to Waterloo first (he said he would): at the tower door, until the Wave Badge
    m.npc('wl_yilong', 16, 13, 'yilong', script='wl.yilong', facing='left', hideIfFlag='badge_wave')
    # after the badge: van den Oord waits outside the tunnel hut (DILATE lesson)
    m.npc('wl_oord_out', 5, 39, 'leader_vandenoord', script='wl.oord_out', facing='up',
          showIfFlag='badge_wave', hideIfFlag='wl_dilate_done')
    # ---------------------------------------------------------------- triggers
    m.trigger(W - 4, 23, 1, 2, 'wl.arrival', unlessFlag='wl_arrived')
    m.trigger(10, 40, 3, 1, 'wl.crossed', unlessFlag='wl_bridge_open')
    m.trigger(28, 31, 1, 1, 'wl.pond_hint', unlessFlag='wl_pond_hint')
    m.trigger(13, 13, 2, 1, 'wl.yilong_door', unlessFlag='wl_yilong_met')


# ============================================================================ interiors
def mat(m, x, toMap, toSpawn, color='teal', width=1, spawn='entrance'):
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    y = m.h - 2
    names = ['mat_exit_' + color] if width == 1 else ['mat_exit_%s_l' % color, 'mat_exit_%s_r' % color]
    for i, nm in enumerate(names):
        m.tile('detail', x + i, y, nm)
        m.set('ground', x + i, m.h - 1, first + wl['rim_door_gap'])
        m.warp(x + i, y, toMap, toSpawn, facing='down', sfx='exit')
    if spawn:
        m.spawn(spawn, x, y, facing='up')


def wl_center():
    m = room('wl_center', 13, 10, 'center', 'center', 'center', 'MODEL CENTER', seed=161)
    S = m.stamp
    for y in range(5, 9):
        m.tile('ground', 6, y, 'floor_center_inlay')
    S('window_teal', 1, 0)
    S('wall_emblem_center', 5, 0)
    S('heal_machine', 5, 1)
    S('clock', 8, 0)
    S('window_teal', 9, 0)
    counter(m, 'heal', 2, 10, 4)
    S('plant', 1, 3)
    S('plant', 11, 3)
    S('bench', 1, 6)
    S('pc_storage', 11, 6)
    m.tile('detail', 9, 8, 'boots_mat')
    mat(m, 6, 'waterloo', 'center_door', 'teal')
    m.spawn('counter', 6, 5, facing='up')
    m.npc('wlc_nurse', 6, 3, 'nurse', script='wl.nurse', facing='down')
    m.npc('wlc_student', 3, 7, 'girl', script='wl.center_student', facing='right')
    m.npc('wlc_delegate', 10, 6, 'commuter', script='wl.center_delegate', facing='left', movement='look')
    signs(m, [(11, 7)], 'storage.open')
    signs(m, [(1, 6), (2, 6)], 'wl.center_bench')
    return m


def wl_mart():
    m = room('wl_mart', 12, 9, 'mart', 'mart', 'center', 'TOKEN MART', seed=163)
    S = m.stamp
    counter(m, 'shop', 1, 3, 4, register_at=2)
    S('window_violet', 1, 0)
    S('wall_emblem_mart', 6, 0)
    S('mart_shelf', 4, 1)
    S('mart_shelf', 6, 1)
    S('mart_shelf', 8, 1)
    S('mart_shelf_free', 6, 4)
    S('mart_shelf_free', 8, 4)
    S('boxes', 10, 6)
    S('snow_shovel', 10, 2)
    mat(m, 5, 'waterloo', 'mart_door', 'violet')
    m.npc('wlm_clerk', 2, 3, 'clerk', script='wl.clerk', facing='down')
    m.npc('wlm_shopper', 7, 6, 'man', script='wl.mart_shopper', facing='up', movement='look')
    signs(m, [(5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], 'wl.mart_shelf')
    signs(m, [(6, 5), (7, 5), (8, 5), (9, 5)], 'wl.mart_aisle')
    return m


def wl_eng():
    """The engineering building: the co-op job board (changes on every visit), the Sequence Tutor, the
    Iron Ring owner's friend, a whiteboard of the ring road and a vending machine."""
    m = room('wl_eng', 16, 11, 'lab', 'lab', 'waterloo', 'ENGINEERING', seed=165)
    S = m.stamp
    S('window_blue', 1, 0)
    S('whiteboard', 4, 0)          # the job board (2 wide) at (4..5,1)
    S('poster', 7, 0)
    S('whiteboard_chart', 9, 0)
    S('window_blue', 13, 0)
    S('desk_pc', 2, 1)
    S('lab_table', 6, 5)
    S('snack_wall', 13, 1)
    S('plant', 1, 8)
    S('bench', 10, 8)
    rug(m, 'rug_violet', 5, 7, 4, 2)
    mat(m, 7, 'waterloo', 'eng_door', 'teal')
    m.npc('we_tutor', 12, 6, 'techie', script='wl.tutor', facing='left')
    m.npc('we_coop', 5, 3, 'commuter_f', script='wl.job_seeker', facing='up', movement='look')
    m.npc('we_prof', 8, 4, 'scholar', script='wl.eng_prof', facing='down', movement='look')
    m.npc('we_hacker', 3, 6, 'ninja_student', script='wl.eng_hacker', facing='up', movement='look')
    signs(m, [(4, 1), (5, 1)], 'wl.job_board')
    signs(m, [(7, 1)], 'wl.eng_poster')
    signs(m, [(9, 1), (10, 1)], 'wl.eng_ringroad')
    signs(m, [(13, 2), (14, 2)], 'wl.vending')
    signs(m, [(2, 2), (3, 2)], 'wl.eng_pc')
    signs(m, [(6, 6), (7, 6)], 'wl.eng_table')
    return m


def wl_math():
    m = room('wl_math', 14, 10, 'lab', 'lab', 'waterloo', 'MATH BUILDING', seed=167)
    S = m.stamp
    S('window_blue', 1, 0)
    S('chalkboard', 4, 0)
    S('poster', 9, 0)
    S('window_blue', 11, 0)
    S('reading_table', 5, 5)
    S('plant', 1, 3)
    S('plant', 12, 3)
    S('bench', 9, 7)
    mat(m, 6, 'waterloo', 'math_door', 'teal', width=2)
    m.npc('wmt_tie', 3, 4, 'woman', script='wl.tie_keeper', facing='right', movement='look')
    m.npc('wmt_student', 10, 4, 'kid_scientist', script='wl.math_student', facing='left', movement='look')
    m.npc('wmt_kid', 8, 7, 'boy', script='wl.math_kid', facing='up', movement='look')
    signs(m, [(4, 1), (5, 1)], 'wl.math_board')
    signs(m, [(9, 1)], 'wl.math_poster')
    signs(m, [(5, 5), (6, 5), (5, 6), (6, 6)], 'wl.math_table')
    return m


def wl_quantum():
    m = room('wl_quantum', 14, 10, 'campus', 'campus', 'waterloo', 'QUANTUM INSTITUTE', seed=169)
    S = m.stamp
    S('window_blue', 1, 0)
    S('chalkboard', 3, 0)
    S('whiteboard', 8, 0)
    S('window_blue', 11, 0)
    S('pedestal', 6, 4)            # the box (the cat)
    S('plant_fig', 1, 3)
    S('plant_fig', 12, 3)
    S('beanbag_blue', 10, 6)
    rug(m, 'rug_blue', 4, 6, 5, 2)
    mat(m, 6, 'waterloo', 'quantum_door', 'teal')
    m.npc('wq_host', 3, 5, 'woman', script='wl.quantum_host_or_resume', facing='right', movement='look')
    m.npc('wq_post', 9, 4, 'scholar', script='wl.quantum_postdoc', facing='left', movement='look')
    signs(m, [(6, 4)], 'wl.quantum_box')
    signs(m, [(3, 1), (4, 1)], 'wl.quantum_board')
    signs(m, [(8, 1), (9, 1)], 'wl.quantum_whiteboard')
    return m


def wl_techpark():
    m = room('wl_techpark', 15, 10, 'campus', 'campus', 'waterloo', 'TECH PARK', seed=171)
    S = m.stamp
    S('window_teal', 1, 0)
    S('poster_frame', 10, 0)
    S('whiteboard_chart', 6, 0)
    S('window_teal', 12, 0)
    S('pedestal', 9, 4)            # the museum case: the phone with the keyboard
    S('meeting_pod', 1, 5)
    S('beanbag_gold', 11, 7)
    S('plant_fig', 13, 3)
    counter(m, 'campus', 3, 5, 3)
    mat(m, 7, 'waterloo', 'techpark_door', 'teal')
    m.npc('wt_recept', 4, 2, 'woman', script='wl.techpark_reception', facing='down')
    m.npc('wt_recruiter', 7, 5, 'founder', script='wl.recruiter', facing='down', movement='look')
    m.npc('wt_engineer', 12, 5, 'engineer', script='wl.techpark_engineer', facing='left', movement='look')
    signs(m, [(9, 4)], 'wl.phone_case')
    signs(m, [(10, 1)], 'wl.techpark_poster')
    signs(m, [(6, 1), (7, 1)], 'wl.techpark_chart')
    signs(m, [(1, 6), (2, 6), (3, 6)], 'wl.techpark_pod')
    return m


def wl_sugar():
    m = room('wl_sugar', 12, 9, 'cabin', 'cabin', 'waterloo', 'SUGAR SHACK', seed=173)
    S = m.stamp
    S('window', 1, 0)
    S('wood_stove', 4, 1)
    S('window', 9, 0)
    S('table', 6, 4)
    S('crate_apples', 9, 2)
    S('boxes', 1, 5)
    m.tile('detail', 10, 6, 'boots_mat')
    mat(m, 5, 'waterloo', 'sugar_door', 'red')
    m.npc('ws_sugarer', 3, 4, 'elder', script='wl.sugarer', facing='right')
    m.npc('ws_kid', 8, 5, 'girl', script='wl.sugar_kid', facing='left', movement='look')
    signs(m, [(6, 4), (7, 4)], 'wl.taffy_table')
    signs(m, [(4, 2)], 'wl.stove')
    signs(m, [(9, 2)], 'wl.sap_buckets')
    return m


def wl_house():
    m = room('wl_house', 12, 9, 'home', 'wood_b', 'waterloo', 'HOUSE', seed=175)
    S = m.stamp
    S('window', 1, 0)
    S('toque_hooks', 3, 0)
    S('tv', 5, 1)
    S('wood_stove', 8, 1)
    S('hockey_sticks', 10, 1)
    rug(m, 'rug_red', 4, 4, 4, 3)
    S('sofa', 5, 6)
    S('plant', 1, 5)
    mat(m, 6, 'waterloo', 'house_door', 'green')
    m.npc('wh_mom', 2, 4, 'woman_e', script='wl.house_parent', facing='right')
    m.npc('wh_kid', 9, 5, 'boy', script='wl.house_kid', facing='left', movement='look')
    signs(m, [(5, 2), (6, 2)], 'wl.house_tv')
    signs(m, [(8, 2)], 'wl.stove')
    signs(m, [(10, 2)], 'wl.house_sticks')
    return m


def wl_honey():
    m = room('wl_honey', 12, 9, 'neighbor', 'wood_a', 'waterloo', 'HONEY RING', seed=177)
    S = m.stamp
    counter(m, 'shop', 2, 6, 3, register_at=3)
    S('window', 8, 0)
    S('espresso_machine', 2, 1)
    S('table', 8, 5)
    S('plant', 10, 2)
    mat(m, 5, 'waterloo', 'honey_door', 'red')
    m.npc('wd_server', 4, 2, 'barista', script='wl.honey_server', facing='down')
    m.npc('wd_regular', 9, 4, 'elder', script='wl.honey_regular', facing='down', movement='look')
    m.npc('wd_student', 7, 6, 'commuter_f', script='wl.honey_student', facing='right', movement='look')
    signs(m, [(8, 5), (9, 5)], 'wl.honey_table')
    return m


def wl_dorm():
    m = room('wl_dorm', 12, 9, 'neighbor', 'wood_b', 'waterloo', 'STUDENT HOUSE', seed=179)
    S = m.stamp
    S('window', 1, 0)
    S('bookshelf', 4, 1)
    S('desk_pc', 7, 1)
    S('fridge', 10, 1)
    S('sofa', 3, 5)
    S('boxes', 9, 5)
    m.tile('detail', 1, 7, 'boots_mat')
    mat(m, 5, 'waterloo', 'dorm_door', 'green')
    m.npc('wdm_coop', 3, 4, 'commuter_f', script='wl.dorm_coop', facing='down')
    m.npc('wdm_roommate', 8, 4, 'techie', script='wl.dorm_roommate', facing='left', movement='look')
    signs(m, [(4, 2), (5, 2)], 'wl.dorm_books')
    signs(m, [(7, 2), (8, 2)], 'wl.dorm_pc')
    signs(m, [(10, 2)], 'wl.dorm_fridge')
    return m


def wl_tunnels():
    """The steam tunnels under campus: dark (light radius 1; DILATE: 4). A loop of pipes with two
    dead ends; the Iron Ring (hidden) glints at the far end, a hidden Max Patch on the way."""
    m = room('wl_tunnels', 18, 12, 'culvert', 'culvert', 'ice_lake', 'STEAM TUNNELS', seed=181)  # a dungeon theme, not the town's
    m.props['dark'] = True
    m.props['lightRadius'] = 1
    m.props['onEnter'] = 'wl.tunnels_enter'
    S = m.stamp
    ts, first = m.ts('interior')
    void = first + ts.cat['tiles']['void']
    # rock between the tunnels (void): a loop round the middle block, two dead ends
    walls = rect(3, 4, 14, 4) | rect(3, 4, 3, 7) | rect(6, 6, 16, 6) | rect(6, 6, 6, 8) | rect(9, 8, 13, 9) | rect(15, 2, 15, 4)
    for (x, y) in walls:
        m.set('ground', x, y, void)
    for (x, y) in ((1, 3), (8, 2), (12, 7), (16, 9), (4, 8)):
        m.tile('detail', x, y, 'grate_dark')
    S('pipe_mouth', 6, 0)
    S('pipe_mouth', 12, 0)
    mat(m, 1, 'waterloo', 'tunnel_door', 'teal')
    m.item(16, 2, 'iron_ring', 'item_wl_iron_ring', hidden=True)
    m.item(4, 9, 'max_patch', 'item_wl_tunnel_patch', hidden=True)
    m.item(14, 9, 'great_orb', 'item_wl_tunnel_orb', hidden=True)
    m.sign(9, 1, script='wl.tunnel_plaque')
    return m


# ============================================================================ the Wave Tower
def tower(id, w, h, name, seed, floor_no):
    m = room(id, w, h, 'wave', 'wave', 'gym_wave', name, seed=seed)
    m.props['hideEval'] = True   # A-1: the EVAL badge steps aside; the floors' boards and chips sit at the top
    if floor_no and floor_no <= 5:
        m.tile('detail', w // 2, 0, 'floor_plaque_%d' % floor_no)
    return m


def stairs_up(m, x, to_map, gate=None, latch=None):
    m.stamp('wave_stairs_up', x, 0)
    for i in (0, 1):
        m.warp(x + i, 1, to_map, 'entrance', facing='up', sfx='stairs')
    if gate:
        m.obj('door', x, 1, 2, 1, name=gate, id=gate, when='flag:' + latch, latch=latch)
    m.spawn('stairs', x, 2, facing='down')


def gym6_lobby():
    m = tower('gym6_lobby', 15, 12, 'WAVE TOWER', 191, 1)
    m.props['onEnterEarly'] = 'gym6.early_lobby'
    S = m.stamp
    S('oscilloscope', 2, 0)
    S('oscilloscope', 11, 0)
    stairs_up(m, 6, 'gym6_f1')
    # L-5: "the lift is for the speakers" - until 5F is solved; then it runs to 6F (gym6.ts swaps the doors open)
    S('elevator_closed', 9, 0)
    for x in (9, 10):
        m.sign(x, 1, script='gym6.lift_sign', name='lift_sign%d' % x)
    m.obj('door', 9, 2, 2, 1, name='lift', id='lift', when='flag:gym6_f4', latch='gym6_f4')
    for x in (9, 10):
        m.warp(x, 2, 'gym6_top', 'challenger', facing='up', sfx='door', name='lift%d' % x)
    conn_cable(m, {(8, y) for y in range(3, 10)} | {(x, 9) for x in range(8, 12)})
    S('speaker', 2, 3)
    S('speaker', 12, 3)
    S('gym_statue', 3, 7)
    S('statue_plaque', 4, 8)
    S('gym_statue', 11, 7)
    S('statue_plaque', 10, 8)
    S('wave_stairs_down', 1, 8)       # B1: hard mode
    m.warp(1, 9, 'gym6_hard', 'entrance', facing='down', sfx='stairs')
    m.warp(2, 9, 'gym6_hard', 'entrance', facing='down', sfx='stairs')
    m.spawn('from_hard', 3, 9, facing='right')
    mat(m, 6, 'waterloo', 'gym_door', 'violet')
    m.spawn('leader_return', 6, 4, facing='down')
    m.npc('g6_guide', 5, 6, 'engineer', script='gym6.guide', facing='right')
    # after the badge Yilong is in the lobby, on his way up (the plaque gag pays off)
    m.npc('g6_yilong', 12, 6, 'yilong', script='gym6.yilong', facing='left', showIfFlag='badge_wave')
    m.sign(4, 8, script='gym6.plaque_leader', anySide=True)
    m.sign(10, 8, script='gym6.plaque_badges', anySide=True)
    m.sign(3, 8, script='gym6.statue', anySide=True)
    m.sign(11, 8, script='gym6.statue', anySide=True)
    for x in (2, 3, 11, 12):
        m.sign(x, 1, script='gym6.scope')
    for (x, y) in ((2, 4), (12, 4)):
        m.sign(x, y, script='gym6.speaker', anySide=True)
    return m


def conn_cable(m, cells):
    ts, first = m.ts('interior')
    by = ts.cat['autotiles']['cable']['byConnection']
    cells = set(cells)
    for (x, y) in cells:
        c = ''.join(d for d, (dx, dy) in (('n', (0, -1)), ('e', (1, 0)), ('s', (0, 1)), ('w', (-1, 0))) if (x + dx, y + dy) in cells)
        m.set('detail', x, y, first + by[c])


# 2F: eight tone pedestals (homes) - mirrored in gym6.ts F1HOME. Time order is NOT space order.
F1HOME = {5: (4, 5), 2: (6, 5), 7: (8, 5), 4: (10, 5), 1: (4, 8), 6: (6, 8), 3: (8, 8), 8: (10, 8)}


def gym6_f1():
    """2F ONE LAYER, OR A TREE (17x13). The screen is drawn by gym6.ts over the wall (x 3..12, rows
    0..1). Tone blocks (props) sit on the pedestals F1HOME. The mixer ring at (13..15, 5..7), its
    lever at (14,9). Reset pad (2,10). Stairs gated by gym6_f1."""
    m = tower('gym6_f1', 17, 13, 'WAVE TOWER 2F', 193, 2)
    m.props['onEnterEarly'] = 'gym6.early_f1'
    m.props['onEnter'] = 'gym6.enter_f1'
    S = m.stamp
    stairs_up(m, 14, 'gym6_f2', gate='f1_gate', latch='gym6_f1')
    rug(m, 'rug_violet', 13, 5, 3, 3)
    S('statue_plaque', 14, 9)
    conn_cable(m, {(x, 10) for x in range(3, 13)} | {(12, y) for y in range(7, 10)} | {(12, 6)})
    S('speaker', 1, 3)
    m.sign(14, 9, script='gym6.mixer', anySide=True)
    for x in range(3, 13):
        m.sign(x, 1, script='gym6.screen_f1', name='scr%d' % x)
    m.sign(1, 4, script='gym6.speaker', anySide=True)
    m.obj('trigger', 2, 10, name='f1_reset', script='gym6.reset_f1')
    m.sign(2, 1, script='gym6.board_f1')
    mat(m, 8, 'gym6_lobby', 'stairs', 'violet')
    m.npc('g6_ines', 15, 3, 'engineer', script='gym6.ines', facing='left', sight=3, trainer='gym6_a', sightScript='gym6.ines')
    return m


def gym6_f2():
    """3F HOW FAR CAN YOU HEAR (28x15). Inputs on row 12 (x 2..17, t = 1..16); layers on rows 10, 8,
    6 and the listener's row 4 (the listener statue at (17,4)). Each level's stair socket is the
    plaque at (18, row); its stairs are drawn at x 19..26 on that row. The rack at (22..24, 12)."""
    m = tower('gym6_f2', 28, 15, 'WAVE TOWER 3F', 195, 3)
    m.props['onEnterEarly'] = 'gym6.early_f2'
    m.props['onEnter'] = 'gym6.enter_f2'
    S = m.stamp
    stairs_up(m, 24, 'gym6_f3', gate='f2_gate', latch='gym6_f2')
    S('oscilloscope', 3, 0)
    S('oscilloscope', 13, 0)
    S('gym_statue', 17, 3)           # the listener
    for k, row in enumerate((10, 8, 6, 4)):
        S('statue_plaque', 18, row)
        m.obj('sign', 18, row, name='socket%d' % k, script='gym6.socket_f2', anySide=True, level=k)
        S('wave_stair_d1', 19, row)
    S('shelf_3x2', 22, 11)
    for x in (22, 23, 24):
        m.obj('sign', x, 12, name='rack%d' % x, script='gym6.rack_f2', anySide=True)
    m.sign(17, 4, script='gym6.listen', anySide=True)
    m.sign(5, 1, script='gym6.board_f2')
    m.sign(6, 1, script='gym6.board_f2')
    mat(m, 4, 'gym6_f1', 'stairs', 'violet')
    m.npc('g6_oskar', 25, 8, 'scholar', script='gym6.oskar', facing='left', sight=3, trainer='gym6_b', sightScript='gym6.oskar')
    return m


def gym6_f3():
    """4F SHAPES (22x14). Machine A: pipe x = 5 (hopper 11, levels 9/7/5, out 3), dials (3, row).
    Machine B: pipe x = 15, dials (17, row), behind the shutter x = 10 (rows 2..12, latched by
    gym6_f3a). Stairs gated by gym6_f3."""
    m = tower('gym6_f3', 22, 14, 'WAVE TOWER 4F', 197, 4)
    m.props['onEnterEarly'] = 'gym6.early_f3'
    m.props['onEnter'] = 'gym6.enter_f3'
    S = m.stamp
    stairs_up(m, 18, 'gym6_f4', gate='f3_gate', latch='gym6_f3')
    for cx, dx, mid in ((5, 3, 'a'), (15, 17, 'b')):
        for row in (9, 7, 5):
            S('statue_plaque', dx, row)
            m.obj('sign', dx, row, name='dial_%s%d' % (mid, row), script='gym6.dial_f3', anySide=True, machine=mid, row=row)
        S('statue_plaque', cx, 11)
        m.obj('sign', cx, 11, name='hopper_%s' % mid, script='gym6.hopper_f3', anySide=True, machine=mid)
        S('statue_plaque', cx, 3)
        m.obj('sign', cx, 3, name='out_%s' % mid, script='gym6.out_f3', anySide=True, machine=mid)
        for y in range(4, 11):
            m.obj('sign', cx, y, name='pipe_%s%d' % (mid, y), script='gym6.pipe_f3', anySide=True, machine=mid, row=y)
    # the pipes are machines: solid columns (blocks the player walking through them)
    for cx in (5, 15):
        for y in range(4, 11):
            m.block(cx, y)
    m.obj('door', 10, 2, 1, 11, name='shutter', id='shutter', when='flag:gym6_f3a', latch='gym6_f3a')
    m.sign(2, 1, script='gym6.board_f3')
    m.sign(3, 1, script='gym6.board_f3')
    mat(m, 7, 'gym6_f2', 'stairs', 'violet')
    m.npc('g6_rhea', 13, 11, 'ace_f', script='gym6.rhea', facing='up', sight=3, trainer='gym6_c', sightScript='gym6.rhea')
    return m


# 5F: lanes (top to bottom) C, D, E, G. Band 1 (eastbound) on rows 8..11, band 2 (westbound) on
# rows 3..6. Note columns: band 1 x = 4, 6, ..., 18; band 2 x = 18, 16, ..., 4. Walkways between.
F4LANES1 = (8, 9, 10, 11)
F4LANES2 = (3, 4, 5, 6)
F4NOTES1 = tuple(range(4, 19, 2))
F4NOTES2 = tuple(range(18, 3, -2))


def gym6_f4():
    """5F THE GAUNTLET (22x16). Wiring panel: sockets (3,13), (5,13), (7,13) (plaques), the tape on
    the north wall (drawn). Note cells start as void (solid) and are laid one column at a time by
    gym6.ts as the player walks the walkways. Stairs at (2,0) gated by gym6_f4."""
    m = tower('gym6_f4', 22, 16, 'WAVE TOWER 5F', 199, 5)
    m.props['onEnterEarly'] = 'gym6.early_f4'
    m.props['onEnter'] = 'gym6.enter_f4'
    S = m.stamp
    ts, first = m.ts('interior')
    void = first + ts.cat['tiles']['void']
    stairs_up(m, 2, 'gym6_top', gate='f4_gate', latch='gym6_f4')
    # everything between the bands is a drop: void except the walkways, the east landing and the start
    floor = set()
    floor |= {(x, y) for x in range(3, 20) for y in F4LANES1}               # band 1 (note cells: voided by gym6.ts)
    floor |= {(x, y) for x in range(3, 20) for y in F4LANES2}               # band 2
    floor |= {(20, y) for y in range(3, 12)}                               # the east landing
    floor |= {(x, 2) for x in range(1, 4)} | {(3, y) for y in range(2, 7)}  # band 2's end, up to the stairs
    floor |= {(x, y) for x in range(1, 21) for y in (13, 14)} | {(3, 12)}   # the panel floor + the way onto band 1
    for y in range(2, 15):
        for x in range(1, 21):
            if (x, y) not in floor:
                m.set('ground', x, y, void)
    for k, x in enumerate((5, 7, 9)):
        S('statue_plaque', x, 14)
        m.obj('sign', x, 14, name='sock%d' % k, script='gym6.socket_f4', anySide=True, idx=k)
    S('statue_plaque', 11, 14)
    m.sign(11, 14, script='gym6.rack_f4', anySide=True)
    S('statue_plaque', 13, 14)
    m.sign(13, 14, script='gym6.tape_f4', anySide=True)
    # a trigger on every note cell (the step) and every walkway cell (lay the next note)
    for x in F4NOTES1:
        for y in F4LANES1:
            m.obj('trigger', x, y, name='n1_%d_%d' % (x, y), script='gym6.note_f4', band=1, col=x, lane=y)
    for x in F4NOTES2:
        for y in F4LANES2:
            m.obj('trigger', x, y, name='n2_%d_%d' % (x, y), script='gym6.note_f4', band=2, col=x, lane=y)
    m.obj('trigger', 3, 8, 1, 4, name='w_start', script='gym6.walk_f4', band=1, col=3)
    for x in range(5, 20, 2):
        m.obj('trigger', x, 8, 1, 4, name='w1_%d' % x, script='gym6.walk_f4', band=1, col=x)
    m.obj('trigger', 20, 3, 1, 4, name='w_land', script='gym6.walk_f4', band=2, col=19 + 1)
    for x in range(19, 4, -2):
        m.obj('trigger', x, 3, 1, 4, name='w2_%d' % x, script='gym6.walk_f4', band=2, col=x)
    m.spawn('start', 3, 13, facing='up')
    mat(m, 15, 'gym6_f3', 'stairs', 'violet')
    return m


def gym6_hard():
    """B1 HARD MODE (31x14): 27 inputs on row 11 (x 2..28), layers on rows 9 and 7, the listener's
    row 5 (statue at (28,5)); three dials at (2,13)... no: dials on the plaques (24..26, 12)."""
    m = tower('gym6_hard', 31, 14, 'WAVE TOWER B1', 201, 0)
    m.props['onEnterEarly'] = 'gym6.early_hard'
    m.props['onEnter'] = 'gym6.enter_hard'
    S = m.stamp
    S('gym_statue', 28, 4)
    m.sign(28, 5, script='gym6.hard_listen', anySide=True)
    for k, row in enumerate((9, 7, 5)):
        S('statue_plaque', 29, row)
        m.obj('sign', 29, row, name='hdial%d' % k, script='gym6.hard_dial', anySide=True, level=k)
    S('trophy', 26, 2)
    m.sign(26, 2, script='gym6.hard_prize', anySide=True)
    m.sign(5, 1, script='gym6.board_hard')
    m.sign(6, 1, script='gym6.board_hard')
    S('wave_stairs_up', 1, 0)
    m.warp(1, 1, 'gym6_lobby', 'from_hard', facing='up', sfx='stairs')
    m.warp(2, 1, 'gym6_lobby', 'from_hard', facing='up', sfx='stairs')
    m.spawn('entrance', 1, 2, facing='down')
    return m


def gym6_top():
    m = tower('gym6_top', 15, 12, 'WAVE TOWER 6F', 203, 0)
    m.props['onEnterEarly'] = 'gym6.early_top'
    S = m.stamp
    S('oscilloscope', 1, 0)
    S('oscilloscope', 12, 0)
    S('wave_dais', 5, 2)
    S('speaker', 2, 3)
    S('speaker', 12, 3)
    S('speaker', 2, 7)
    S('speaker', 12, 7)
    conn_cable(m, {(x, 4) for x in range(4, 11)} | {(4, y) for y in range(4, 9)} | {(10, y) for y in range(4, 9)})
    mat(m, 7, 'gym6_lobby', 'leader_return', 'violet')
    m.spawn('challenger', 7, 7, facing='up')
    m.npc('g6_oord', 7, 4, 'leader_vandenoord', script='gym6.oord', facing='down')
    m.trigger(6, 8, 3, 1, 'gym6.leader_intro', unlessFlag='gym6_leader_intro')
    signs(m, [(5, 3), (6, 3), (8, 3)], 'gym6.dais')
    for (x, y) in ((2, 4), (12, 4), (2, 8), (12, 8)):
        m.sign(x, y, script='gym6.speaker', anySide=True)
    for x in (1, 2, 12, 13):
        m.sign(x, 1, script='gym6.scope')
    return m


def build_all():
    ice_check()
    return [town(), wl_center(), wl_mart(), wl_eng(), wl_math(), wl_quantum(), wl_techpark(), wl_sugar(), wl_house(),
            wl_honey(), wl_dorm(), wl_tunnels(),
            gym6_lobby(), gym6_f1(), gym6_f2(), gym6_f3(), gym6_f4(), gym6_hard(), gym6_top()]
