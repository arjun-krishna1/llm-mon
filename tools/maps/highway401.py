"""Stage 4c (CONTENT-S4C): Highway 401, Toronto -> Waterloo, its dungeon, the pause meeting, LeNet.

    highway_401          the long snow route (150 x 50). EAST edge = toronto's west edge, WEST edge =
                         waterloo's east edge (offset 0 both: the road meets each edge at y = 23..24).
    flight_cabin         the SFO -> Toronto flight (the window seat, the seat-back news ticker)
    h401_service         KM 278 SERVICE CENTRE (HONEY RING counter, the bench, vending, truckers)
    h401_relay_lobby     relay station R1: the lobby panel (its own LINK breaker)
    h401_relay_hall      relay station R2: the data hall (the camera's LIGHTS feed, the trapped office)
    h401_relay_office    the hall's back office: Scorewell's incident team, locked in, cold
    h401_relay_cooling   relay station R3: the cooling plant (CHILLER breaker, the LOUVRE wheel)
    h401_relay_control   relay station R4: Admin Uptime at the pilot's console
    h401_tunnel          the old rail tunnel under the escarpment (dark; DILATE; a dead letter)
    h401_post            Maple Hollow post office, front counter (LeNet's quest)
    h401_sorting         the sorting room: the stamp-and-pool puzzle, LeNet
    wl_conference        Waterloo's conference centre: the lab heads' pause meeting (door from waterloo)

HIGHWAY 401, east (Toronto) to west (Waterloo), the way the player walks it:
  x 120..149  the on-ramp; a transport jack-knifed across all four lanes at x 118..122. Road Crew Dale
              watches the DETOUR gap in the north snowbank (x 128..131).
  x 114..139  the SUGAR BUSH (north): maples, the sugar shack, frost grass (h401_fields), two
              snowmobilers, a hidden Great Orb in the east drifts.
  x 101..113  the MILLPOND (P1, rocks only): the only way west; shore east + south, exit on the north
              bank (102,7).
  x  90..97   the CREDIT GORGE: an old rail trestle with its deck gone (gap x 91..96, row 5): CHAIN
              RULE from the anchor at (97,5) to (90,5). The gorge (gap floor) runs to the road.
  x  76..89   the ESCARPMENT: snow ledges down to the road (opening x 80..81); Snowshoer Ingrid.
  x  82..117  the road east of the service centre: the jam (parked transports on the eastbound
              lanes), Trucker Bev. A dead end at the jack-knife until the tow comes.
  x  60..81   KM 278 SERVICE CENTRE (south): the lot, HONEY RING, the snowplough and its depot.
  x  36..58   the RELAY STATION compound (south): the dungeon's door. The plough's salt door and the
              service centre run off its feed; Proxy's facility pilot is keeping it all for the racks.
  x  52..58   THE DRIFT across the road (rows 21..26): the plough clears it once the station is fixed
              (flag h401_ploughed; setTile). North of it: the old rail tunnel (DILATE, return trip).
  x  26..51   THE WHITEOUT: the road is gone under drifts; follow the orange-topped marker poles
              (h401.ts draws a white visibility circle and the poles' tops above it). Deep snow
              (h401_drifts) off the line; dead ends hide items. Road Crew Sal.
  x  28..50   north: the UPPER POND (P3, two ice blocks, optional): Skier Petra, the prize alcove.
  x  26..50   south: LITTLE MUD LAKE (ice fishing: two fishers, holes that bite, sliding lake ice).
  x   2..26   north: MAPLE HOLLOW (the post office, Mrs. Beaulieu, frost grass h401_hollow, the tunnel's
              west mouth).
  x   7..24   south: the GRAND RIVER: the 401 bridge is barred (ice damage); the way is over the
              river ice (P2, one block). Crossing once lifts the barrier (flag h401_river_done).
  x   0..12   the Waterloo end: the co-op carpool in the ditch (Jun, Bea).

Ice ponds: '#' bank, 'i' ice, 'o' rock on ice, 'B' ice block (a puzzle `block`), 'S' the way in, 'X' the
way out. pond_check() proves each pond solvable and that no reachable state traps the player (the way
in or the way out stays reachable; leaving the map resets the pond: puzzleReset enter). h401.ts keeps
the player off the ice on a Continue (back to the pond's way in).
"""
import collections
import json
import os

from mapdsl import MapDef, MAP_DIR, Tileset, h32
from interiors import room, rug, counter

W, H = 150, 50
ROAD = (22, 25)
SEAM = (23, 24)
TS = ['exterior', 'exterior2', 'exterior_snow']

NB = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']

# ---------------------------------------------------------------- ponds (kept in step with highway401.ts)
POND1 = ((101, 7), [
    "#X#########",
    "#iiioioii..",
    "#ooiiiiii..",
    "#iiiiiiii..",
    "#iiiiiiii..",
    "#iiiiiiii..",
    "#ioioioii..",
    "#..........",
    "#........S.",
])
POND2 = ((7, 27), [
    "##X#########",
    "#iiiiiiiii..",
    "#iiiiiiiii..",
    "#iiiiiiiio..",
    "#iiiiioiii..",
    "#ioiiiooii..",
    "#iiiiiooii..",
    "#Biiiiiiio..",
    "#...........",
    "#.........S.",
])
POND3 = ((30, 5), [
    "######X######",
    "#iiiiiiioii..",
    "#iiiBiiiioi..",
    "#iiiiiooiii..",
    "#iioiiiiiio..",
    "#iiiBiioiii..",
    "#iiiiiiiiii..",
    "#iioiioiiii..",
    "#............",
    "#..........S.",
])
PONDS = {'p1': POND1, 'p2': POND2, 'p3': POND3}

# geometry shared with highway401.ts
TRUCK = (118, 122)            # the jack-knifed transport: road columns x 118..122 blocked
DRIFT = (52, 58)              # the drift across the road at the escarpment cut
GAP = (91, 96)                # the gorge (gap floor columns); trestle row TRESTLE_Y
TRESTLE_Y = 5
ANCHORS = ((90, TRESTLE_Y), (97, TRESTLE_Y))
BARRIER_X = (20, 21)          # the barred Grand River bridge (road columns)
WHITEOUT = (26, 17, 51, 29)   # x0, y0, x1, y1
LAKE = (28, 31, 48, 44)       # Little Mud Lake ice x0, y0, x1, y1
POLES = [(50, 22), (47, 21), (47, 18), (44, 18), (41, 20), (41, 23), (41, 26), (38, 28), (35, 27),
         (35, 24), (35, 21), (32, 20), (29, 21), (29, 24)]
TUNNEL_E = (64, 17)           # the rail tunnel's east mouth (warp cell)
TUNNEL_W = (24, 6)            # its west mouth in Maple Hollow
POST_DOOR = (18, 10)          # Maple Hollow post office door


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def exists(mid):
    return os.path.exists(os.path.join(MAP_DIR, mid + '.tmj'))


# ============================================================================ pond solver
D4 = {'U': (0, -1), 'D': (0, 1), 'L': (-1, 0), 'R': (1, 0)}


def pond_parse(rows):
    blocks, start, exit_ = set(), None, None
    g = []
    for y, r in enumerate(rows):
        line = []
        for x, c in enumerate(r):
            if c == 'B':
                blocks.add((x, y))
                c = 'i'
            elif c == 'S':
                start = (x, y)
                c = '.'
            elif c == 'X':
                exit_ = (x, y)
                c = '.'
            line.append(c)
        g.append(line)
    return g, frozenset(blocks), start, exit_


def _solid(g, x, y):
    return not (0 <= y < len(g) and 0 <= x < len(g[0])) or g[y][x] in '#o'


def pond_move(g, p, bl, d):
    """One key press, engine semantics (OverworldScene.forceStep / Puzzle.slideBlock): walk or slide."""
    dx, dy = D4[d]
    x, y = p
    nx, ny = x + dx, y + dy
    if _solid(g, nx, ny):
        return None
    if (nx, ny) in bl:
        bx, by = nx + dx, ny + dy
        if _solid(g, bx, by) or (bx, by) in bl:
            return None
        while g[by][bx] == 'i':
            cx, cy = bx + dx, by + dy
            if _solid(g, cx, cy) or (cx, cy) in bl or (cx, cy) == p:
                break
            bx, by = cx, cy
        nb = set(bl)
        nb.discard((nx, ny))
        nb.add((bx, by))
        return p, frozenset(nb)
    x, y = nx, ny
    while g[y][x] == 'i':
        cx, cy = x + dx, y + dy
        if _solid(g, cx, cy) or (cx, cy) in bl:
            break
        x, y = cx, cy
    return (x, y), bl


def pond_graph(g, s, bl):
    seen = {(s, bl): None}
    edges = collections.defaultdict(list)
    q = collections.deque([(s, bl)])
    while q:
        st = q.popleft()
        for d in 'UDLR':
            n = pond_move(g, st[0], st[1], d)
            if not n:
                continue
            edges[n].append(st)
            if n not in seen:
                seen[n] = (st, d)
                q.append(n)
    return seen, edges


def _back(edges, goals):
    ok = set(goals)
    q = collections.deque(goals)
    while q:
        st = q.popleft()
        for p in edges.get(st, ()):
            if p not in ok:
                ok.add(p)
                q.append(p)
    return ok


def pond_check(name, rows):
    """Solvable from the way in; every reachable state can still reach the way in or the way out
    (no trap); blocks matter (as rocks, or gone, the pond is unsolvable). Returns the shortest key
    sequence."""
    g, bl, s, x = pond_parse(rows)
    seen, edges = pond_graph(g, s, bl)
    wins = [st for st in seen if st[0] == x]
    assert wins, 'pond %s: no way through' % name
    safe = _back(edges, [st for st in seen if st[0] in (s, x)])
    traps = [st for st in seen if st not in safe]
    assert not traps, 'pond %s: %d trapping states, e.g. %s' % (name, len(traps), traps[:2])
    best = min(wins, key=lambda st: _plen(seen, st))
    if bl:
        for c in ('o', 'i'):
            g2, bl2, s2, x2 = pond_parse([r.replace('B', c) for r in rows])
            seen2, _ = pond_graph(g2, s2, bl2)
            assert not any(st[0] == x2 for st in seen2), 'pond %s: solvable without moving its blocks' % name
    return _path(seen, best), len(seen)


def _plen(seen, st):
    n = 0
    while seen[st]:
        st = seen[st][0]
        n += 1
    return n


def _path(seen, st):
    out = []
    while seen[st]:
        st, d = seen[st]
        out.append(d)
    return ''.join(reversed(out))


def lake_check(grid):
    """Little Mud Lake (no blocks): from every ice cell a slide reaches the shore again."""
    g = [list(r) for r in grid]
    shore = [(x, y) for y, r in enumerate(g) for x, c in enumerate(r) if c == '.']
    starts = [(x, y) for (x, y) in shore]
    for st in starts:
        seen, edges = pond_graph(g, st, frozenset())
        safe = _back(edges, [k for k in seen if g[k[0][1]][k[0][0]] == '.'])
        bad = [k for k in seen if k not in safe]
        assert not bad, 'lake: trapped at %s' % (bad[:3],)


# ============================================================================ painting helpers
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
    cells = set(cells)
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
            hv = h32(x, y, 11) % 100
            m.tile('ground', x, y, 'snow_' + ('a' if hv < 40 else 'b' if hv < 55 else 'c' if hv < 70 else 'd'))


def patch(m, cells, interior, top):
    cells = set(cells)
    for (x, y) in cells:
        m.tile('ground', x, y, top if (x, y - 1) not in cells else interior)


def ledge_run(m, cells):
    cells = set(cells)
    for (x, y) in cells:
        w_, e_ = (x - 1, y) in cells, (x + 1, y) in cells
        m.tile('ground', x, y, 'snow_ledge_s' if (w_ and e_) else 'snow_ledge_s_end_w' if e_ else 'snow_ledge_s_end_e' if w_ else 'snow_ledge_s')


# ============================================================================ the char plan
class Plan:
    """The route as a character grid (one char per cell), painted in one pass by paint_plan()."""

    def __init__(self, w, h, ch='T'):
        self.w, self.h = w, h
        self.g = [[ch] * w for _ in range(h)]

    def fill(self, x0, y0, x1, y1, ch):
        for y in range(max(0, y0), min(self.h - 1, y1) + 1):
            for x in range(max(0, x0), min(self.w - 1, x1) + 1):
                self.g[y][x] = ch

    def cells(self, cells, ch):
        for (x, y) in cells:
            if 0 <= x < self.w and 0 <= y < self.h:
                self.g[y][x] = ch

    def put(self, x, y, ch):
        self.g[y][x] = ch

    def rows(self, ox, oy, rows, legend=None):
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c == ' ':
                    continue
                self.g[oy + j][ox + i] = (legend or {}).get(c, c)

    def at(self, x, y):
        return self.g[y][x]

    def of(self, ch):
        return {(x, y) for y in range(self.h) for x in range(self.w) if self.g[y][x] == ch}


# plan chars: T forest, . snow, , packed path, = road, i pond ice, o rock on ice, ~ lake ice,
# h ice hole (lake), r rock on snow, d drift (solid), b bush, " frost grass, * deep snow,
# v snow ledge (down), g gorge (gap floor), c chainlink fence, f wood fence
POND_LEGEND = {'#': 'r', 'i': 'i', 'o': 'o', 'B': 'i', '.': '.', 'S': '.', 'X': '.'}


def plan_401():
    P = Plan(W, H, 'T')
    # ---------------------------------------------------------------- the road and its snowbanks
    P.fill(2, ROAD[0], W - 3, ROAD[1], '=')
    P.fill(0, SEAM[0], W - 1, SEAM[1], '=')
    P.fill(2, 21, W - 3, 21, 'd')
    P.fill(2, 26, W - 3, 26, 'd')
    # ---------------------------------------------------------------- east: the on-ramp, the jack-knife
    P.fill(132, 18, 139, 20, '.')            # verge behind the guide sign
    P.fill(128, 17, 131, 21, ',')            # the DETOUR gap north
    P.fill(TRUCK[0], ROAD[0], TRUCK[1], ROAD[1], 'd')   # the spill (objects draw the truck)
    # ---------------------------------------------------------------- the sugar bush (north, east)
    P.fill(114, 3, 139, 17, '.')
    P.fill(112, 8, 113, 15, '.')             # the way down to the millpond's shore
    P.fill(116, 12, 124, 16, '"')            # frost grass A
    P.fill(125, 15, 131, 17, ',')
    P.fill(118, 7, 127, 7, ',')
    P.fill(114, 8, 118, 14, ',')
    P.cells({(x, 12) for x in range(112, 116)}, ',')
    P.cells({(136, 4), (137, 4), (138, 9), (134, 15), (122, 4), (139, 13)}, 'd')
    P.cells({(119, 10), (129, 13), (135, 11), (126, 5)}, 'r')
    # ---------------------------------------------------------------- the millpond (P1)
    (ox, oy), rows = POND1
    P.rows(ox, oy, rows, POND_LEGEND)
    # north of the pond: the bank path west to the gorge
    P.fill(97, 3, 111, 6, '.')
    P.fill(97, 4, 110, 4, ',')
    P.cells({(104, 6), (108, 3), (99, 6)}, 'b')
    # ---------------------------------------------------------------- the Credit gorge (gap floor)
    P.fill(GAP[0], 3, GAP[1], 20, 'g')
    P.fill(GAP[0], 27, GAP[1], 32, 'g')       # it carries on south of the highway bridge
    # ---------------------------------------------------------------- the escarpment (ledges down to the road)
    P.fill(76, 3, 90, 20, '.')
    P.cells({(90, y) for y in range(7, 21)}, 'r')
    P.cells({(x, 9) for x in range(76, 90)}, 'v')
    P.cells({(x, 15) for x in range(76, 90)}, 'v')
    P.cells({(76, 9), (77, 9), (89, 15), (88, 15)}, '.')   # the walk-arounds (a long way, but no hop)
    P.fill(83, 11, 88, 13, '*')
    P.fill(77, 17, 81, 19, '*')
    P.fill(80, 20, 81, 21, ',')               # down to the road
    P.cells({(79, 5), (85, 7), (86, 18), (80, 12)}, 'r')
    P.cells({(84, 4), (87, 17)}, 'd')
    # ---------------------------------------------------------------- the service centre lot (south)
    P.fill(61, 26, 80, 36, '=')
    # ---------------------------------------------------------------- the relay station (south of the lot)
    P.fill(59, 37, 83, 46, '.')
    fence = rect(60, 38, 82, 38) | rect(60, 46, 82, 46) | rect(60, 38, 60, 46) | rect(82, 38, 82, 46)
    fence -= {(70, 38), (71, 38)}              # the gate, from the lot
    P.cells(fence, 'c')
    P.fill(70, 37, 71, 38, ',')
    P.fill(66, 44, 75, 45, ',')
    # ---------------------------------------------------------------- the drift and the rail tunnel mouth
    P.fill(DRIFT[0], 21, DRIFT[1], 26, 'd')
    P.fill(63, 17, 66, 20, '.')
    P.put(64, 21, ',')
    P.put(65, 21, ',')
    # ---------------------------------------------------------------- the whiteout (west of the drift)
    x0, y0, x1, y1 = WHITEOUT
    P.fill(x0, y0, x1, y1, 'd')
    P.fill(x0, ROAD[0], x1, ROAD[1], 'd')
    route = (rect(49, 22, 51, 24) | rect(47, 18, 48, 24) | rect(41, 18, 46, 19) | rect(41, 18, 42, 28)
             | rect(35, 27, 42, 28) | rect(35, 20, 36, 28) | rect(29, 20, 36, 21) | rect(28, 20, 30, 25)
             | rect(26, 23, 30, 24))
    P.cells(route, '.')
    # off the line: deep snow and dead ends (items)
    P.cells(rect(43, 21, 46, 25) | rect(37, 22, 39, 25) | rect(31, 23, 34, 26) | rect(49, 26, 51, 28), '*')
    P.cells(rect(44, 26, 46, 28) | rect(50, 25, 51, 25), '*')
    P.cells(rect(30, 26, 31, 29) | rect(49, 19, 51, 20), '.')
    # the side ways out of the whiteout: north to the upper pond, south to the lake
    P.fill(44, 15, 45, 17, ',')
    P.fill(37, 29, 38, 30, ',')
    # ---------------------------------------------------------------- the upper pond (P3, north)
    P.fill(28, 3, 51, 16, 'T')
    (ox, oy), rows = POND3
    P.rows(ox, oy, rows, POND_LEGEND)
    P.fill(43, 6, 46, 16, '.')                # the shore side: from the whiteout
    P.fill(34, 3, 38, 4, '.')                 # the prize alcove beyond the exit
    P.cells({(46, 6), (46, 7)}, 'b')
    # ---------------------------------------------------------------- Little Mud Lake (south)
    P.fill(26, 30, 50, 46, 'T')
    lx0, ly0, lx1, ly1 = LAKE
    P.fill(lx0 - 1, ly0 - 1, lx1 + 1, ly1 + 1, '.')
    P.fill(lx0, ly0, lx1, ly1, '~')
    P.cells({(33, 35), (34, 35), (41, 39), (42, 39)}, 'h')
    P.cells(rect(36, 37, 38, 38) | rect(30, 41, 31, 42) | rect(44, 41, 46, 42), '.')  # snow islands
    # the fishers' packed trail across the ice: shore -> the huts, the holes and the islands
    P.cells(rect(37, 31, 37, 36) | rect(30, 36, 36, 36) | rect(39, 38, 46, 38) | rect(46, 35, 46, 40), ',')
    P.cells({(39, 33), (32, 38), (46, 37), (40, 43), (35, 41)}, 'r')
    P.fill(37, 29, 38, 30, ',')
    # ---------------------------------------------------------------- Maple Hollow (north-west)
    P.fill(2, 3, 26, 20, '.')
    P.fill(14, 13, 15, 21, ',')
    P.fill(4, 12, 24, 12, ',')
    P.fill(5, 15, 11, 19, '"')                # frost grass (h401_hollow)
    P.fill(18, 16, 24, 19, '"')
    P.cells({(2, 3), (3, 3), (25, 3), (26, 3), (26, 4), (2, 20), (26, 20), (25, 20)}, 'T')
    P.cells(rect(23, 3, 26, 5), 'r')          # the rock face round the tunnel's west mouth
    P.put(TUNNEL_W[0], TUNNEL_W[1] - 1, 'r')
    P.fill(23, 6, 25, 7, '.')
    P.cells({(4, 20), (5, 20), (6, 20)}, '.')
    P.cells({(4, 21), (5, 21), (6, 21)}, ',')  # the carpool's ditch
    # ---------------------------------------------------------------- the Grand River (P2, south-west)
    P.fill(2, 27, 25, 40, 'T')
    (ox, oy), rows = POND2
    P.rows(ox, oy, rows, POND_LEGEND)
    P.put(9, 26, ',')                         # up from the far bank to the road
    P.fill(19, 27, 24, 37, '.')
    P.fill(22, 26, 23, 26, ',')
    P.cells({(24, 28), (24, 29), (20, 37)}, 'b')
    # the barred bridge: the road over the river (objects draw the barrier)
    # ---------------------------------------------------------------- seams: snowbanks either side of the edges
    for x in (0, 1, W - 2, W - 1):
        for y in (22, 25):
            P.put(x, y, 'd')
    return P


def paint_plan(m, P):
    snow_ground(m)
    road = P.of('=')
    blob(m, road, 'road_snow', variants=lambda x, y: 1 if y == 23 and x % 4 < 3 and 2 < x < W - 3 else 0)
    blob(m, P.of(','), 'snow_path')
    blob(m, P.of('i') | P.of('o'), 'ice', variants=lambda x, y: 0 if h32(x, y, 5) % 6 else 1)
    lake = P.of('~') | P.of('h')
    blob(m, lake, 'frozen_lake', variants=lambda x, y: 0 if h32(x, y, 9) % 5 else 1)
    blob(m, P.of('h'), 'ice_hole')
    patch(m, P.of('"'), 'frost_grass', 'frost_grass_top')
    x0, y0, x1, y1 = WHITEOUT
    white = {(x, y) for (x, y) in P.of('*') if x0 <= x <= x1 and y0 <= y <= y1}
    # in the whiteout the drifts are solid: its encounter patches are frost grass, so the two never look alike
    patch(m, white, 'frost_grass', 'frost_grass_top')
    patch(m, P.of('*') - white, 'deep_snow', 'deep_snow_top')
    for (x, y) in P.of('*') - white:
        if h32(x, y, 21) % 7 == 0:
            m.tile('ground', x, y, 'deep_snow_tracks')
    ledge_run(m, P.of('v'))
    for (x, y) in P.of('o') | P.of('r'):
        m.tile('detail', x, y, 'rock_snow')
    for (x, y) in P.of('d'):
        m.tile('detail', x, y, 'snowdrift')
    for (x, y) in P.of('b'):
        m.tile('detail', x, y, 'bush_snow')
    m.fence('chainlink', P.of('c'))
    forest_snow(m, P.of('T'))
    # the gorge: snow under the kit's gap drawing; the floor object is added in objects
    for (x, y) in P.of('g'):
        m.tile('ground', x, y, 'snow_d')


def stamps_401(m, P):
    S = m.stamp
    # east: the guide sign over the shoulder, a route shield
    S('sign_401_guide', 137, 19)
    S('sign_401', 134, 18)
    # the sugar bush: bare maples, the shack
    for (x, y) in ((115, 3), (119, 4), (124, 9), (130, 10), (134, 13), (137, 6), (127, 12), (133, 7)):
        S('maple_bare', x, y)
    S('sugar_shack', 131, 2)
    S('snowman_b', 117, 9)
    # the escarpment: pines
    for (x, y) in ((76, 3), (86, 3), (86, 10), (76, 16)):
        S('pine_snow', x, y)
    # the service centre: HONEY RING, the plough, the depot shed, benches
    S('donut_shop', 68, 28)
    S('snowplough', 64, 31)
    S('shed', 61, 31)
    S('bench_snow', 74, 34)
    S('lamp_snow', 67, 34)
    S('lamp_snow', 74, 27)
    # the relay station: the data hall (office), poles, the mast
    S('office_low', 66, 39)
    for x in (62, 64, 78, 80):
        S('power_pole', x, 42)
    S('signal_tower', 76, 39)
    # the rail tunnel's east mouth: rocks round it
    S('rock_big_snow', 62, 15)
    S('rock_big_snow', 65, 15)
    # Maple Hollow: houses, the post office, a snowman
    S('house_snow_buff', 4, 5)
    S('house_snow_dark', 16, 4)
    S('house_snow_red', 9, 4)
    S('snowman_a', 21, 13)
    S('bench_snow', 11, 13)
    # the lake: two ice-fishing huts
    S('shed', 29, 31)
    S('shed', 45, 30)
    # the co-op carpool, nose in the ditch
    S('shuttle_bus', 2, 17)


def objects_401(m, P):
    o = m.obj
    m.zone(0, 0, W, H, 'HIGHWAY 401', music='highway_401')
    z = m.zone(112, 3, 28, 15, 'SUGAR BUSH', music='highway_401', encounters='h401_fields')
    m.zone(100, 6, 14, 10, 'MILLPOND', music='ice_lake')
    m.zone(76, 3, 22, 18, 'CREDIT GORGE', music='highway_401', encounters='h401_drifts')
    m.zone(60, 26, 22, 11, 'KM 278 SERVICE CENTRE', music='highway_401')
    m.zone(59, 37, 25, 10, 'RELAY STATION', music='highway_401')  # the compound outside: still the road
    z = m.zone(WHITEOUT[0], WHITEOUT[1], WHITEOUT[2] - WHITEOUT[0] + 1, WHITEOUT[3] - WHITEOUT[1] + 1, 'THE WHITEOUT', music='highway_401', encounters='h401_drifts')
    z['props']['weather'] = 'snow'
    z['props']['weatherIntensity'] = 3
    m.zone(28, 3, 24, 13, 'UPPER POND', music='ice_lake')
    m.zone(26, 30, 25, 17, 'LITTLE MUD LAKE', music='ice_lake')
    m.zone(2, 3, 25, 18, 'MAPLE HOLLOW', music='highway_401', encounters='h401_hollow')
    m.zone(2, 27, 23, 14, 'GRAND RIVER', music='ice_lake')
    # ---------------------------------------------------------------- spawns at the seams and doors
    m.spawn('east_gate', W - 3, 23, facing='left')
    m.spawn('west_gate', 2, 23, facing='right')
    m.door(70, 33, 'h401_service', 'entrance', 'service_door')
    m.door(69, 43, 'h401_relay_lobby', 'entrance', 'relay_door')
    m.warp(70, 43, 'h401_relay_lobby', 'entrance', facing='up')
    m.door(POST_DOOR[0], POST_DOOR[1], 'h401_post', 'entrance', 'post_door')
    m.warp(TUNNEL_E[0], TUNNEL_E[1], 'h401_tunnel', 'east', facing='up')
    m.spawn('tunnel_e', TUNNEL_E[0], TUNNEL_E[1] + 1, facing='down')
    m.warp(TUNNEL_W[0], TUNNEL_W[1], 'h401_tunnel', 'west', facing='up')
    m.spawn('tunnel_w', TUNNEL_W[0], TUNNEL_W[1] + 1, facing='down')
    m.spawn('plough_lot', 66, 33, facing='up')
    for k, ((ox, oy), rows) in PONDS.items():
        g, bl, s, x = pond_parse(rows)
        m.spawn('%s_in' % k, ox + s[0], oy + s[1], facing='up')
        m.spawn('%s_out' % k, ox + x[0], oy + x[1] - 1, facing='up')
    # ---------------------------------------------------------------- the ponds: ice floors, blocks, reset pads
    for k, ((ox, oy), rows) in PONDS.items():
        g, bl, s, x = pond_parse(rows)
        for (bx, by) in sorted(bl):
            o('block', ox + bx, oy + by, name='%s_blk_%d_%d' % (k, bx, by), id='%s_blk_%d_%d' % (k, bx, by), kind='ice')
        o('reset', ox + s[0], oy + s[1], name='%s_reset' % k)
        o('trigger', ox + x[0], oy + x[1], 1, 1, name='%s_done' % k, script='h401.pond_done')
    # ---------------------------------------------------------------- the gorge: gap floor, the trestle anchors
    o('floor', GAP[0], 3, GAP[1] - GAP[0] + 1, 18, name='gorge_n', kind='gap', draw=False)   # highway401.ts draws the gorge
    o('floor', GAP[0], 27, GAP[1] - GAP[0] + 1, 6, name='gorge_s', kind='gap', draw=False)
    for (ax, ay) in ANCHORS:
        o('anchor', ax, ay, name='trestle_%d' % ax, id='trestle_%d' % ax)
    o('trigger', 89, TRESTLE_Y, 1, 1, name='h401.trestle_west', script='h401.trestle_west', once='h401_trestle_crossed')
    m.sign(98, 3, script='h401.trestle_sign', anySide=True)
    m.tile('detail', 98, 3, 'sign_wood_snow')
    # ---------------------------------------------------------------- east: the closure
    m.prop('h401_truck', 118, 22, 'fx/truck', 3, 2, script='h401.truck', hideIfFlag='h401_towed')
    for (x, y) in ((121, 22), (122, 23), (118, 24), (120, 25), (122, 25)):
        m.prop('h401_crate_%d_%d' % (x, y), x, y, 'fx/satchel', 1, 1, script='h401.spill', hideIfFlag='h401_towed', solid=True)
    m.npc('h401_foreman', 124, 22, 'guard', script='h401.foreman', facing='left', hideIfFlag='h401_towed')
    m.npc('h401_dale', 131, 20, 'engineer', script='h401.dale', facing='down', trainer='h401_crew', sight=4)
    m.sign(126, 21, script='h401.closed_sign', anySide=True)
    m.tile('detail', 126, 21, 'sign_wood_snow')
    m.sign(137, 20, script='h401.guide_sign', anySide=True)
    m.sign(139, 20, script='h401.guide_sign', anySide=True)
    m.sign(134, 19, script='h401.shield', anySide=True)
    m.trigger(W - 3, 22, 1, 4, 'h401.enter_east', once='h401_east_seen')
    # ---------------------------------------------------------------- the sugar bush
    m.npc('h401_chantal', 122, 8, 'trainer_f', script='h401.chantal', facing='down', trainer='h401_sled_a', sight=4)
    m.npc('h401_luc', 114, 10, 'trainer_m', script='h401.luc', facing='down', trainer='h401_sled_b', sight=3)
    m.npc('h401_sugarer', 132, 11, 'elder', script='h401.sugarer', facing='down', movement='look')
    m.sign(133, 9, script='h401.shack_door', anySide=True)
    m.sign(128, 17, script='h401.bush_sign', anySide=True)
    m.tile('detail', 128, 17, 'sign_wood_snow')
    m.item(139, 16, 'great_orb', 'item_h401_bush_orb', hidden=True)
    m.item(117, 4, 'big_patch', 'item_h401_bush_patch')
    m.item(136, 16, 'retry_berry', 'item_h401_bush_berry', hidden=True)
    m.sign(110, 16, script='h401.pond_sign', anySide=True)
    m.tile('detail', 110, 16, 'sign_wood_snow')
    # ---------------------------------------------------------------- the escarpment
    m.npc('h401_ingrid', 78, 12, 'hiker', script='h401.ingrid', facing='right', trainer='h401_snowshoe', sight=5)
    m.item(81, 4, 'max_patch', 'item_h401_scarp_patch', hidden=True)
    m.item(89, 19, 'great_orb', 'item_h401_scarp_orb')
    # ---------------------------------------------------------------- the jam on the road
    for i, x in enumerate((84, 90, 96, 102, 108, 113)):
        m.prop('h401_rig_%d' % i, x, 24, 'fx/truck', 3, 2, script='h401.rig', solid=True)
    m.npc('h401_bev', 101, 23, 'woman', script='h401.bev', facing='left', trainer='h401_trucker', sight=6)
    m.npc('h401_trucker_a', 95, 23, 'man', script='h401.trucker_a', facing='down')
    m.npc('h401_trucker_b', 112, 22, 'hiker', script='h401.trucker_b', facing='left', movement='look')
    # ---------------------------------------------------------------- the service centre lot
    m.npc('h401_plough_driver', 66, 32, 'man', script='h401.plough_driver', facing='down')
    m.prop('h401_rig_lot_a', 62, 27, 'fx/truck', 3, 2, script='h401.rig', solid=True)
    m.prop('h401_rig_lot_b', 76, 30, 'fx/truck', 3, 2, script='h401.rig', solid=True)
    m.sign(62, 35, script='h401.depot', anySide=True)
    m.sign(74, 34, script='h401.bench', anySide=True)
    m.sign(75, 34, script='h401.bench', anySide=True)
    m.npc('h401_smoker', 79, 33, 'commuter', script='h401.trucker_c', facing='left', movement='look')
    m.trigger(61, 26, 20, 1, 'h401.plough_go', ifFlag='h401_manual', unlessFlag='h401_ploughed')
    m.trigger(70, 37, 2, 1, 'h401.plough_go', ifFlag='h401_manual', unlessFlag='h401_ploughed')
    m.item(80, 36, 'big_patch', 'item_h401_lot_patch', hidden=True)
    # ---------------------------------------------------------------- the drift, the tunnel mouth
    m.sign(DRIFT[1], 23, script='h401.drift', anySide=True)
    m.sign(DRIFT[1], 24, script='h401.drift', anySide=True)
    m.sign(DRIFT[0], 23, script='h401.drift', anySide=True)
    m.sign(DRIFT[0], 24, script='h401.drift', anySide=True)
    m.trigger(TUNNEL_E[0], TUNNEL_E[1] + 1, 1, 1, 'h401.tunnel_mouth', unlessFlag='h401_tunnel_ok')
    m.trigger(TUNNEL_W[0], TUNNEL_W[1] + 1, 1, 1, 'h401.tunnel_mouth', unlessFlag='h401_tunnel_ok')
    m.sign(63, 16, script='h401.tunnel_sign', anySide=True)
    # ---------------------------------------------------------------- the relay station
    m.npc('h401_mireille', 72, 44, 'commuter_f', script='h401.mireille', facing='left', hideIfFlag='h401_manual')
    m.sign(73, 40, script='h401.station_sign', anySide=True)
    m.tile('detail', 73, 40, 'sign_wood_snow')
    m.item(61, 45, 'great_orb', 'item_h401_station_orb', hidden=True)
    # ---------------------------------------------------------------- the whiteout: poles, Sal, dead ends
    m.npc('h401_sal', 41, 27, 'engineer', script='h401.sal', facing='up', trainer='h401_salt', sight=4)
    m.item(51, 28, 'max_patch', 'item_h401_white_patch', hidden=True)
    m.item(31, 29, 'great_orb', 'item_h401_white_orb', hidden=True)
    m.item(51, 19, 'retry_berry', 'item_h401_white_berry')
    m.trigger(51, 22, 1, 3, 'h401.whiteout_in', once='h401_whiteout_seen')
    # ---------------------------------------------------------------- the upper pond (P3)
    m.npc('h401_petra', 46, 14, 'trainer_f', script='h401.petra', facing='left', trainer='h401_skier', sight=3)
    m.item(34, 3, 'checkpoint', 'item_h401_pond_checkpoint')
    m.item(38, 3, 'max_patch', 'item_h401_pond_patch')
    m.sign(43, 16, script='h401.upper_sign', anySide=True)
    m.tile('detail', 43, 16, 'sign_wood_snow')
    # ---------------------------------------------------------------- Little Mud Lake
    m.npc('h401_walt', 36, 37, 'elder', script='h401.walt', facing='right', trainer='h401_fisher_a', sight=2)  # eyes on his tip-up, not the trail: the hut first
    m.npc('h401_marie', 44, 41, 'woman', script='h401.marie', facing='up', trainer='h401_fisher_b', sight=2)
    for (x, y) in ((33, 35), (34, 35), (41, 39), (42, 39)):
        m.sign(x, y, script='h401.ice_hole', anySide=True)
    m.sign(30, 35, script='h401.hut', anySide=True)
    m.spawn('lake_rest', 27, 36, facing='right')
    m.sign(46, 34, script='h401.hut', anySide=True)
    m.item(37, 37, 'great_orb', 'item_h401_lake_orb', hidden=True)
    m.item(45, 42, 'big_patch', 'item_h401_lake_patch')
    # ---------------------------------------------------------------- Maple Hollow
    m.npc('h401_beaulieu', 13, 12, 'elder', script='h401.beaulieu', facing='down', movement='look')
    m.npc('h401_hollow_kid', 22, 14, 'boy', script='h401.hollow_kid', facing='left', movement='wander', radius=2)
    m.sign(6, 11, script='h401.house_beaulieu', anySide=True)
    m.sign(11, 10, script='h401.house_red', anySide=True)
    m.trigger(POST_DOOR[0], POST_DOOR[1] + 1, 1, 1, 'h401.post_locked', unlessFlag='h401_post_open')
    m.sign(20, 11, script='h401.post_sign', anySide=True)
    m.tile('detail', 20, 11, 'sign_wood_snow')
    m.sign(13, 20, script='h401.hollow_sign', anySide=True)
    m.tile('detail', 13, 20, 'sign_wood_snow')
    m.item(3, 4, 'great_orb', 'item_h401_hollow_orb', hidden=True)
    # ---------------------------------------------------------------- the Grand River: the barred bridge
    for x in BARRIER_X:
        for y in range(ROAD[0], ROAD[1] + 1):
            m.tile('detail', x, y, 'chainlink_gate_closed')
    m.sign(22, 21, script='h401.bridge_sign', anySide=True)
    m.sign(19, 21, script='h401.bridge_sign', anySide=True)
    m.sign(17, 37, script='h401.river_sign', anySide=True)
    # ---------------------------------------------------------------- the carpool (west end)
    # the river warden at the barred bridge: a thermos for anyone going over the ice (heals)
    m.npc('h401_warden', 21, 28, 'hiker', script='h401.warden', facing='up', movement='look')
    m.npc('h401_jun', 11, 22, 'ace_m', script='h401.jun', facing='down', trainer='h401_coop_a', sight=3)
    m.npc('h401_bea', 5, 22, 'ace_f', script='h401.bea', facing='down', trainer='h401_coop_b', sight=3)
    m.npc('h401_coop_c', 6, 20, 'kid_scientist', script='h401.coop_c', facing='up')
    m.sign(4, 19, script='h401.carpool', anySide=True)
    m.trigger(1, 23, 1, 2, 'h401.leave_west')


def highway_401():
    props = {'name': 'HIGHWAY 401', 'music': 'highway_401', 'weather': 'snow', 'puzzleReset': 'enter',
             'onEnterEarly': 'h401.early', 'onEnter': 'h401.enter'}
    conns = {}
    if exists('toronto') or os.path.exists(os.path.join(os.path.dirname(__file__), 'toronto.py')):
        conns['east'] = {'map': 'toronto', 'offset': 0}
    if exists('waterloo') or os.path.exists(os.path.join(os.path.dirname(__file__), 'waterloo.py')):
        conns['west'] = {'map': 'waterloo', 'offset': 0}
    if conns:
        props['connections'] = json.dumps(conns)
    m = MapDef('highway_401', W, H, tilesets=TS, props=props)
    P = plan_401()
    paint_plan(m, P)
    stamps_401(m, P)
    objects_401(m, P)
    m.plan = P
    return m


# ============================================================================ interiors
def exit_to(m, x, to_map, to_spawn, mat='mat_exit_red', spawn='entrance'):
    ts, first = m.ts('interior')
    wl = ts.cat['walls'][m.theme]
    y = m.h - 2
    m.tile('detail', x, y, mat)
    m.set('ground', x, m.h - 1, first + wl['rim_door_gap'])
    m.warp(x, y, to_map, to_spawn, facing='down', sfx='exit')
    m.spawn(spawn, x, y, facing='up')


def north_door(m, x, to_map, to_spawn, spawn):
    m.stamp('door_inner', x, 0)
    m.warp(x, 2, to_map, to_spawn, facing='up', sfx='door')
    m.spawn(spawn, x, 3, facing='down')


def flight_cabin():
    """The SFO -> Toronto flight: three rows of seats each side of the aisle, the window seat."""
    m = room('flight_cabin', 14, 11, 'cabin', 'cabin', 'air_travel', 'FLIGHT 401')
    m.props['onEnter'] = 'flight.enter'
    m.props['onEnterEarly'] = 'flight.early'
    m.props['travelArrival'] = 'seat'
    for y in range(2, 10):
        m.tile('ground', 6, y, 'floor_cabin_aisle_v')
        m.tile('ground', 7, y, 'floor_cabin_aisle_v')
    sat = {(2, 5), (3, 5), (10, 5), (3, 9)}   # the player's window seat, the seatmate, a traveller, Yilong
    for y in (3, 5, 7, 9):
        for x in (2, 3, 4, 9, 10, 11):
            if (x, y) in sat:
                continue          # people sit here (the seat drawn under them would block the cell)
            m.tile('detail', x, y, 'cabin_seat_s')
    m.stamp('window', 2, 0)
    m.spawn('seat', 2, 5, facing='up')
    m.sign(2, 3, script='flight.screen', anySide=True)
    m.npc('fl_crew', 7, 8, 'barista', script='flight.crew', facing='up')
    m.npc('fl_yilong', 3, 9, 'yilong', script='flight.yilong', facing='up', showIfFlag='sfo_yilong')
    m.npc('fl_seatmate', 3, 5, 'woman', script='flight.seatmate', facing='up')
    m.npc('fl_traveller', 10, 5, 'man', script='flight.traveller', facing='up')
    return m


def h401_service():
    """KM 278 SERVICE CENTRE: the HONEY RING counter, a bench by the window (rest), vending, truckers."""
    m = room('h401_service', 18, 12, 'mart', 'mart', 'highway_401', 'KM 278 SERVICE CENTRE', seed=401)
    m.props['onEnter'] = 'svc.enter'
    counter(m, 'shop', 3, 7, 4, register_at=5)
    m.npc('svc_server', 5, 3, 'barista', script='svc.honey', facing='down')
    m.stamp('snack_wall', 10, 1)
    m.sign(10, 2, script='svc.vending', anySide=True)
    m.sign(11, 2, script='svc.vending', anySide=True)
    m.npc('svc_vending', 12, 3, 'clerk', script='svc.vending_npc', facing='left')
    m.stamp('bench', 13, 6)
    m.sign(13, 6, script='svc.bench', anySide=True)
    m.sign(14, 6, script='svc.bench', anySide=True)
    m.spawn('bench', 13, 7, facing='up')
    m.stamp('table', 3, 8)
    m.stamp('table', 8, 8)
    m.npc('svc_trucker_a', 2, 9, 'hiker', script='svc.trucker_a', facing='right')
    m.npc('svc_trucker_b', 10, 9, 'man', script='svc.trucker_b', facing='left')
    m.npc('svc_kid', 15, 9, 'girl', script='svc.kid', facing='left', movement='wander', radius=1)
    m.stamp('bin', 16, 2)
    m.sign(16, 2, script='svc.dead_letters', anySide=True)
    m.stamp('plant', 1, 2)
    m.stamp('window', 14, 0)
    exit_to(m, 8, 'highway_401', 'service_door')
    return m


# ---------------------------------------------------------------- the relay station (dungeon)
def relay_room(id, w, h, name, theme='culvert', floor='culvert', seed=1):
    # FIX-S4C: the station has its own music id (highway401.ts aliases `relay_station` to a dungeon track)
    m = room(id, w, h, theme, floor, 'relay_station', name, seed=seed)
    m.props['onEnterEarly'] = 'relay.early'
    m.props['onEnter'] = 'relay.enter'
    m.props['ambience'] = 'station'
    return m


def cable(m, cells):
    """A floor cable along `cells` (a path of orthogonal neighbours): the right straight / corner piece per
    cell, a plug at each end. Decoration only (walkable)."""
    pts = list(cells)
    for i, (x, y) in enumerate(pts):
        nb = set()
        for j in (i - 1, i + 1):
            if 0 <= j < len(pts):
                dx, dy = pts[j][0] - x, pts[j][1] - y
                nb.add({(0, -1): 'n', (1, 0): 'e', (0, 1): 's', (-1, 0): 'w'}[(dx, dy)])
        if len(nb) < 2:
            m.tile('detail', x, y, 'cable_plug')
            continue
        name = 'cable_' + ''.join(d for d in 'nesw' if d in nb)
        m.tile('detail', x, y, name)


def run(x0, y0, x1, y1):
    """Cells from (x0, y0) to (x1, y1): horizontal first, then vertical."""
    out = []
    sx = 1 if x1 >= x0 else -1
    for x in range(x0, x1 + sx, sx):
        out.append((x, y0))
    sy = 1 if y1 >= y0 else -1
    for y in range(y0 + sy, y1 + sy, sy) if y1 != y0 else []:
        out.append((x1, y))
    return out


def gate(m, id, x, y, w=1, h=1, when=None):
    m.obj('door', x, y, w, h, name=id, id=id, when=when or id)


def maglock(m, id, x, to_map, to_spawn, spawn):
    """A two-wide door in the north wall held by a mag lock: the doorway (row 2) warps on, the lock (a kit
    `door`, open while var `id` is set) sits on row 3, arrivals stand below it on row 4. Coming back
    the other way is always open (the far side's exit mat: push bar, fire code)."""
    for i in (0, 1):
        m.stamp('door_inner', x + i, 0)
        m.warp(x + i, 2, to_map, to_spawn, facing='up', sfx='door')
    gate(m, id, x, 3, 2, 1)
    m.spawn(spawn, x, 4, facing='down')


def h401_relay_lobby():
    """R1, the lobby (18 x 12). Panel 1 on the west wall: DOOR (hall), LIGHTS, BOARD (the UPTIME board's
    own power), LINK (panel 1). The hall door is a mag lock in the north wall (x 12..13). The FEED METER
    (east wall) is the pilot's second sensor: once panel 1's link is cut it reads the meter instead
    (FIX-S4C: the pilot adapts once). Dark: the pilot has the lights. Scorewell Tech Anouk by the bench."""
    m = relay_room('h401_relay_lobby', 18, 12, 'RELAY STATION', seed=71)
    m.props['dark'] = True
    m.props['lightRadius'] = 2
    exit_to(m, 4, 'highway_401', 'relay_door')
    m.stamp('lab_console', 2, 1)
    for x in (2, 3):
        m.sign(x, 2, script='relay.panel1', anySide=True)
    m.stamp('leaderboard_wall', 6, 0)
    for x in range(6, 9):
        m.sign(x, 1, script='relay.board', anySide=True)
    m.stamp('poster', 10, 0)
    m.sign(10, 1, script='relay.poster', anySide=True)
    maglock(m, 'r1_door', 12, 'h401_relay_hall', 'south', 'north')
    # the feed meter: the pilot's other sensor
    m.stamp('oscilloscope', 15, 1)
    for x in (15, 16):
        m.sign(x, 1, script='relay.meter', anySide=True)
    # cables: the panel's feed to the hall door, the meter's lead down the east wall
    cable(m, run(4, 3, 11, 3))
    cable(m, run(15, 2, 15, 6))
    for (x, y) in ((1, 8), (16, 8), (14, 10)):
        m.stamp('boxes', x, y)
    m.stamp('lab_rack', 1, 4)
    m.stamp('bench', 7, 7)
    m.sign(7, 7, script='relay.lobby_bench', anySide=True)
    m.sign(8, 7, script='relay.lobby_bench', anySide=True)
    m.tile('detail', 11, 9, 'culvert_plate_2')
    m.tile('detail', 5, 9, 'culvert_plate_3')
    m.npc('rl_anouk', 10, 7, 'commuter_f', script='relay.anouk', facing='left', trainer='h401_tech_a', sight=2)
    m.item(16, 10, 'big_patch', 'item_relay_lobby_patch', hidden=True)
    return m


def h401_relay_hall():
    """R2, the data hall (24 x 16): rack rows with aisles, the camera on the north wall over the racks
    (its only eye on the rack lamps). Panel 2 (west): OFFICE DOOR, OFFICE HEAT, COOLING DOOR, HALL LIGHTS.
    The office (NE) behind a mag lock; the door to the cooling plant (north wall, x 6). Team Overfit Pell
    walks the aisles; Rio guards panel 2."""
    m = relay_room('h401_relay_hall', 24, 16, 'DATA HALL', theme='lab', floor='lab', seed=72)
    m.props['dark'] = False
    ts, first = m.ts('interior')
    wl = ts.cat['walls']['lab']
    # the way in from the lobby (south)
    m.tile('detail', 12, m.h - 2, 'mat_exit_red')
    m.set('ground', 12, m.h - 1, first + wl['rim_door_gap'])
    m.warp(12, m.h - 2, 'h401_relay_lobby', 'north', facing='down', sfx='exit')
    m.spawn('south', 12, m.h - 3, facing='up')
    # the racks: three rows of glass-fronted racks, freestanding racks closing the aisle ends
    for y in (4, 8):
        for x in (8, 10, 12, 14, 16):
            m.stamp('server_glass', x, y)
    for x in (8, 10, 12):
        m.stamp('server_glass', x, 11)
    for y in (4, 8, 11):
        for x in range(8, 18, 2):
            if (y == 11 and x > 12):
                continue
            m.sign(x, y + 1, script='relay.rack', anySide=True)
            m.sign(x + 1, y + 1, script='relay.rack', anySide=True)
    for (x, y) in ((18, 4), (7, 8), (16, 11)):
        m.stamp('lab_rack', x, y)
        m.sign(x, y + 1, script='relay.rack', anySide=True)
    # the camera that reads the rack lamps
    m.stamp('camera_tripod', 12, 1)
    m.sign(12, 2, script='relay.camera', anySide=True)
    # panel 2 (west wall)
    m.stamp('lab_console', 1, 6)
    for x in (1, 2):
        m.sign(x, 7, script='relay.panel2', anySide=True)
    m.stamp('leaderboard_wall', 2, 0)
    for x in range(2, 5):
        m.sign(x, 1, script='relay.board', anySide=True)
    # the office door (NE) and the office itself; the cooling-plant door (north wall, west)
    maglock(m, 'r2_office', 20, 'h401_relay_office', 'south', 'office')
    m.sign(22, 1, script='relay.intercom', anySide=True)
    maglock(m, 'r2_door', 6, 'h401_relay_cooling', 'south', 'north')
    # cable trays along the floor: the camera's lead, the racks' feed from panel 2
    cable(m, run(13, 3, 19, 3) + run(19, 3, 19, 13)[1:])
    cable(m, run(3, 9, 6, 9) + run(6, 9, 6, 13)[1:] + run(6, 13, 10, 13)[1:])
    for (x, y) in ((1, 12), (22, 13), (21, 7)):
        m.stamp('boxes', x, y)
    m.npc('rl_pell', 18, 7, 'overfit_m', script='relay.pell', facing='left', trainer='h401_grunt_b', sight=3)
    # Rio guards panel 2 (Corinne's field kit in the office is between him and the Admin)
    m.npc('rl_rio', 2, 9, 'overfit_m', script='relay.rio', facing='up', trainer='h401_grunt', sight=2, hideIfFlag='h401_manual')
    m.item(18, 13, 'max_patch', 'item_relay_hall_patch', hidden=True)
    m.item(22, 9, 'cache_berry', 'item_relay_hall_berry')
    return m


def h401_relay_office():
    """The hall's back office (12 x 8): Scorewell's incident team, locked in since dawn."""
    m = relay_room('h401_relay_office', 12, 8, 'BACK OFFICE', theme='lab', floor='lab', seed=73)
    exit_to(m, 2, 'h401_relay_hall', 'office', spawn='south')
    m.stamp('desk_pc', 6, 1)
    m.stamp('whiteboard', 2, 0)
    m.sign(2, 1, script='relay.office_board', anySide=True)
    m.sign(3, 1, script='relay.office_board', anySide=True)
    m.stamp('clock', 9, 0)
    m.sign(9, 1, script='relay.office_clock', anySide=True)
    m.npc('rl_yusuf', 5, 4, 'scholar', script='relay.yusuf', facing='down')
    m.npc('rl_corinne', 8, 4, 'commuter_f', script='relay.corinne', facing='down')
    m.stamp('boxes', 10, 5)
    m.tile('detail', 1, 5, 'culvert_plate_1')
    return m


def h401_relay_cooling():
    """R3, the cooling plant (22 x 14): the chiller (centre), the LOUVRES wheel on the north wall (manual,
    nothing the pilot can reach), the outside thermometer. Panel 3 (east): CHILLER, CONTROL DOOR, DEPOT.
    The control-room door (north wall, x 17). Team Overfit Dee keeps people off the wheel."""
    m = relay_room('h401_relay_cooling', 22, 14, 'COOLING PLANT', seed=74)
    exit_to(m, 6, 'h401_relay_hall', 'north', spawn='south')
    m.stamp('lab_core', 9, 5)
    for x in (9, 10):
        m.sign(x, 7, script='relay.chiller', anySide=True)
    # the louvres: a row of vents in the north wall, worked by a wheel
    m.tile('ground', 3, 1, 'valve_shut')
    m.sign(3, 1, script='relay.louvres', anySide=True)
    m.stamp('window_blue', 4, 0)
    m.stamp('window_blue', 6, 0)
    for x in range(4, 8):
        m.sign(x, 1, script='relay.vents', anySide=True)
    m.stamp('pipe_mouth', 11, 0)
    m.stamp('lab_console', 19, 6)
    for x in (19, 20):
        m.sign(x, 7, script='relay.panel3', anySide=True)
    m.stamp('clock', 14, 0)
    m.sign(14, 1, script='relay.thermometer', anySide=True)
    maglock(m, 'r3_door', 17, 'h401_relay_control', 'south', 'north')
    # the chiller's pipes along the floor (plates over the trench), a drain grate
    for x in range(11, 18):
        m.tile('detail', x, 9, 'culvert_plate_%d' % (1 + x % 4))
    for y in range(3, 9):
        m.tile('detail', 12, y, 'culvert_plate_%d' % (1 + y % 4))
    m.tile('detail', 4, 9, 'grate_dark')
    cable(m, run(18, 8, 18, 11) + run(17, 11, 13, 11))
    for (x, y) in ((1, 10), (20, 11), (15, 6)):
        m.stamp('boxes', x, y)
    m.npc('rl_dee', 4, 4, 'overfit_f', script='relay.dee', facing='down', trainer='h401_grunt_c', sight=2)
    m.item(2, 4, 'heat_sink', 'item_relay_heat_sink')
    m.item(15, 12, 'great_orb', 'item_relay_cool_orb', hidden=True)
    return m


def h401_relay_control():
    """R4, the control room (18 x 12): the pilot's console (north), Admin Uptime; Scorewell Tech Bram,
    who set the target, by the door."""
    m = relay_room('h401_relay_control', 18, 12, 'CONTROL ROOM', theme='lab', floor='lab', seed=75)
    exit_to(m, 9, 'h401_relay_cooling', 'north', spawn='south')
    m.stamp('lab_console', 7, 1)
    m.stamp('lab_console', 9, 1)
    for x in (7, 8, 9, 10):
        m.sign(x, 2, script='relay.console', anySide=True)
    m.stamp('leaderboard_wall', 12, 0)
    for x in range(12, 15):
        m.sign(x, 1, script='relay.board', anySide=True)
    m.stamp('lab_rack', 2, 1)
    m.stamp('lab_rack', 3, 1)
    m.stamp('lab_rack', 15, 1)
    m.stamp('oscilloscope', 4, 1)
    m.sign(4, 1, script='relay.meter', anySide=True)
    m.sign(5, 1, script='relay.meter', anySide=True)
    cable(m, run(6, 3, 3, 3) + run(3, 3, 3, 5)[1:])
    cable(m, run(11, 3, 15, 3) + run(15, 3, 15, 5)[1:])
    m.npc('rl_uptime', 8, 4, 'overfit_admin', script='relay.uptime', facing='down')
    m.npc('rl_bram', 12, 8, 'scholar', script='relay.bram', facing='left', trainer='h401_tech_b', sight=2)
    m.npc('rl_tess', 4, 6, 'engineer', script='relay.tess', facing='right', showIfFlag='h401_tess_here')
    m.item(16, 10, 'max_patch', 'item_relay_control_patch', hidden=True)
    return m


def h401_tunnel():
    """The old rail tunnel under the escarpment (dark: DILATE). East mouth by the drift, west mouth in
    Maple Hollow. A mail sack from a train that never came: one of LeNet's dead letters."""
    m = relay_room('h401_tunnel', 30, 10, 'OLD RAIL TUNNEL', seed=76)
    m.props['music'] = 'rail_tunnel'   # FIX-S4C: highway401.ts aliases it to the post office's theme
    m.props['onEnterEarly'] = 'tunnel.early'
    m.props['onEnter'] = 'tunnel.enter'
    m.props['dark'] = True
    m.props['lightRadius'] = 1
    m.props.pop('ambience', None)
    ts, first = m.ts('interior')
    wl = ts.cat['walls']['culvert']
    # the rails along the floor (row 5..6), rubble, the two mouths
    for (x, y) in ((5, 3), (9, 7), (13, 3), (16, 7), (21, 2), (22, 5), (25, 7), (11, 5)):
        m.stamp('boxes', x, y)
    m.tile('detail', 2, m.h - 2, 'mat_exit_red')
    m.set('ground', 2, m.h - 1, first + wl['rim_door_gap'])
    m.warp(2, m.h - 2, 'highway_401', 'tunnel_w', facing='down', sfx='exit')
    m.spawn('west', 2, m.h - 3, facing='up')
    m.tile('detail', 27, m.h - 2, 'mat_exit_red')
    m.set('ground', 27, m.h - 1, first + wl['rim_door_gap'])
    m.warp(27, m.h - 2, 'highway_401', 'tunnel_e', facing='down', sfx='exit')
    m.spawn('east', 27, m.h - 3, facing='up')
    m.item(14, 2, 'dead_letter', 'item_tunnel_letter', hidden=True)
    m.item(6, 7, 'max_patch', 'item_tunnel_patch', hidden=True)
    m.item(24, 3, 'great_orb', 'item_tunnel_orb', hidden=True)
    m.stamp('pipe_mouth', 18, 0)
    m.sign(18, 1, script='tunnel.plaque', anySide=True)
    m.sign(19, 1, script='tunnel.plaque', anySide=True)
    return m


# ---------------------------------------------------------------- LeNet's lair (lenet.ts mirrors ENVELOPE/PIGEON)
ENVELOPE = (5, 4)        # the envelope grid on the sorting-room floor: top-left, 6 wide x 8 tall
PIGEON_X = 14            # the pigeonholes' read cells (row 2), digits 0..9 at x 14.. (two to a unit)


def h401_post():
    """Maple Hollow P.O., the front counter (14 x 9). The sorting room is through the back door."""
    m = room('h401_post', 14, 9, 'post', 'post_boards', 'legend_lenet', 'MAPLE HOLLOW P.O.', seed=88)
    m.props['onEnter'] = 'post.enter'
    counter(m, 'library', 2, 8, 4)
    m.stamp('pigeonholes_3x2', 2, 1)
    m.stamp('pigeonholes_2x2', 6, 1)
    m.stamp('letter_chute', 9, 0)
    m.sign(9, 1, script='post.chute', anySide=True)
    m.sign(3, 4, script='post.counter', anySide=True)
    m.sign(5, 4, script='post.counter', anySide=True)
    m.stamp('door_inner', 11, 0)
    m.warp(11, 2, 'h401_sorting', 'south', facing='up', sfx='door')
    m.spawn('back', 11, 3, facing='down')
    m.tile('detail', 4, 6, 'mail_sack')
    m.tile('detail', 10, 6, 'envelopes_floor_1')
    m.sign(4, 6, script='post.sack', anySide=True)
    exit_to(m, 6, 'highway_401', 'post_door')
    return m


def h401_sorting():
    """The sorting room (24 x 15): the envelope grid on the floor (ENVELOPE, 6 x 8), the STAMP RACK (three
    filter plates), the stamp machine (POOL), the pigeonholes 0..9 on the north wall, the letter chute."""
    m = room('h401_sorting', 24, 15, 'post', 'post_boards', 'legend_lenet', 'SORTING ROOM', seed=89)
    m.props['onEnterEarly'] = 'sort.early'
    m.props['onEnter'] = 'sort.enter'
    ts, first = m.ts('interior')
    wl = ts.cat['walls']['post']
    m.tile('detail', 4, m.h - 2, 'mat_exit_red')
    m.set('ground', 4, m.h - 1, first + wl['rim_door_gap'])
    m.warp(4, m.h - 2, 'h401_post', 'back', facing='down', sfx='exit')
    m.spawn('south', 4, m.h - 3, facing='up')
    # the envelope grid: a big pale sheet on the floor (the script draws the ink and the lit cells)
    ex, ey = ENVELOPE
    rug(m, 'rug_blue', ex - 1, ey - 1, 8, 10)
    # the pigeonholes: ten slots, 0..9, on the north wall (x 14..23, two units of 3 and two of 2)
    m.stamp('pigeonholes_3x2', 13, 1)
    m.stamp('pigeonholes_2x2', 16, 1)
    m.stamp('pigeonholes_3x2', 18, 1)
    m.stamp('pigeonholes_2x2', 21, 1)
    for i in range(10):
        m.sign(PIGEON_X - 1 + i, 2, script='sort.pigeon', anySide=True, name='pigeon_%d' % i)
    # the stamp rack (three plates) and the stamp machine (pool), the chute
    m.stamp('sorting_table', 1, 4)
    for x in (1, 2):
        m.sign(x, 5, script='sort.rack', anySide=True)
    m.stamp('stamp_machine', 14, 6)
    for x in (14, 15):
        m.sign(x, 7, script='sort.machine', anySide=True)
    m.stamp('letter_chute', 11, 0)
    m.sign(11, 1, script='sort.chute', anySide=True)
    m.stamp('sorting_table', 19, 8)
    for x in (19, 20):
        m.sign(x, 9, script='sort.inbox', anySide=True)
    m.tile('detail', 21, 12, 'mail_sack')
    m.tile('detail', 22, 12, 'mail_sack')
    m.tile('detail', 12, 12, 'envelopes_floor_2')
    m.tile('detail', 17, 4, 'envelopes_floor_1')
    m.sign(1, 1, script='sort.plaque', anySide=True)
    m.stamp('poster_frame', 1, 0)
    return m


# ---------------------------------------------------------------- the pause meeting (Waterloo)
PM_CELLS = 6             # the STOP DRILL console: 13 cells (x 6..18), one per lab, the lever at x 19
PM_LABS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta',
           'microsoft', 'alibaba', 'scorewell']
# the working session's delegates (FICTIONAL people, pauseMeeting.ts DELEGATES): id, lab, seat, sprite.
# North side (row 5) faces down at the table, south side (row 8) faces up; the player's seat is (12, 8).
PM_SEATS = [
    ('pm_d_anthropic', 6, 5, 'labhead_a'), ('pm_d_openai', 6, 8, 'ace_m'), ('pm_d_google', 8, 5, 'woman'),
    ('pm_d_zhipu', 8, 8, 'scholar'), ('pm_d_deepseek', 10, 5, 'commuter'), ('pm_d_mistral', 10, 8, 'ace_f'),
    ('pm_d_moonshot', 12, 5, 'trainer_f'), ('pm_d_cohere', 14, 8, 'labhead_d'), ('pm_d_xai', 14, 5, 'labhead_g'),
    ('pm_d_meta', 16, 8, 'trainer_m'), ('pm_d_microsoft', 16, 5, 'commuter_f'), ('pm_d_alibaba', 18, 5, 'vc'),
]
# the reception (REAL people, lobby only, before the session; pauseMeeting.ts GUESTS)
PM_GUESTS = [
    ('pm_dario', 10, 14, 'man', 'right'), ('pm_sam', 14, 14, 'techie', 'left'), ('pm_demis', 9, 12, 'labhead_c', 'right'),
    ('pm_arthur', 15, 12, 'labhead_e', 'left'), ('pm_satya', 17, 14, 'labhead_f', 'left'), ('pm_hinton', 18, 12, 'leader_hinton', 'left'),
]


def wl_conference():
    """The conference centre (26 x 18). North: the STOP DRILL console (x 6..18, rows 1..2: thirteen cells,
    one per lab, each with a key slot and a cluster lamp) with the lever (x 19) and the status board
    (x 1..4); the long table (x 5..20, rows 6..7), the delegates' seats (rows 5 and 8), the press corner
    (east). South: the lobby (the reception, the desk, the mail tray), the door. Real people appear only
    in the lobby, before the session (STORY_BIBLE §3); everyone at the table is fictional."""
    m = room('wl_conference', 26, 18, 'conference', 'conference', 'waterloo', 'CONFERENCE CENTRE', seed=126)
    m.props['onEnterEarly'] = 'pm.early'
    m.props['onEnter'] = 'pm.enter'
    ts, first = m.ts('interior')
    # the console: pause_top over pause_slots_0, thirteen cells (x 6..18), the lever beside it
    for i in range(len(PM_LABS)):
        x = PM_CELLS + i
        m.tile('ground', x, 1, 'pause_top')
        m.tile('ground', x, 2, 'pause_slots_0')
        m.sign(x, 2, script='pm.console', anySide=True)
    m.stamp('pause_lever_up', 19, 1)
    m.sign(19, 2, script='pm.lever', anySide=True)
    # the status board (the conference's own feed of each lab's scheduler), banners, the press corner
    m.stamp('leaderboard_wall', 1, 0)
    for x in range(1, 5):
        m.sign(x, 1, script='pm.board', anySide=True)
    m.stamp('banner_band_1', 5, 0)
    for i, x in enumerate((20, 21, 23, 24)):
        m.stamp('banner_band_%d' % (i + 2), x, 0)
    m.stamp('camera_tripod', 22, 3)
    m.sign(22, 4, script='pm.camera', anySide=True)
    m.stamp('camera_tripod', 24, 5)
    m.sign(24, 6, script='pm.camera', anySide=True)
    for x in (22, 23, 24):
        m.stamp('chair_n', x, 9)
        m.sign(x, 9, script='pm.press', anySide=True)
    # Norm's screen (west wall)
    m.stamp('tv', 1, 3)
    m.sign(1, 4, script='pm.screen', anySide=True)
    m.sign(2, 4, script='pm.screen', anySide=True)
    # the long table (the name cards in each lab's colour band are drawn by pm.early)
    tops = ['ctable_l_top'] + ['ctable_m_top'] * 14 + ['ctable_r_top']
    for i, nm in enumerate(tops):
        m.tile('detail', 5 + i, 6, nm)
    for i in range(16):
        m.tile('detail', 5 + i, 7, 'ctable_l' if i == 0 else 'ctable_r' if i == 15 else 'ctable_m')
        m.sign(5 + i, 7, script='pm.table', anySide=True)
    m.stamp('espresso_machine', 2, 7)
    m.sign(2, 8, script='pm.coffee', anySide=True)
    m.stamp('plant_fig', 24, 1)
    # the lobby: a rope line (the hall doors, held by staff), the badge desk, the mail tray, plants
    for x in list(range(1, 9)) + list(range(17, 25)):
        m.tile('detail', x, 11, 'rope_velvet_m' if 1 < x < 24 else 'rope_velvet_post')
    m.tile('detail', 8, 11, 'rope_velvet_post')
    m.tile('detail', 17, 11, 'rope_velvet_post')
    counter(m, 'campus', 3, 6, 14)
    m.sign(4, 14, script='pm.desk', anySide=True)
    m.sign(5, 14, script='pm.mail', anySide=True)
    m.npc('pm_clerk', 4, 13, 'clerk', script='pm.clerk', facing='down')
    m.stamp('plant', 21, 12)
    m.stamp('plant', 1, 12)
    m.stamp('bench', 19, 15)
    m.sign(19, 15, script='pm.bench', anySide=True)
    m.sign(20, 15, script='pm.bench', anySide=True)
    exit_to(m, 12, 'waterloo', 'conference_door')
    m.spawn('lobby', 12, 13, facing='up')
    m.spawn('seat', 12, 8, facing='up')
    # the cast (pauseMeeting.ts moves them; flags decide who is here). The working session: the chair, the
    # delegates, Tess at Scorewell's card (Norm joins by video), Yilong behind xAI's delegate.
    m.npc('pm_roy', 21, 5, 'elder', script='pm.talk', facing='left', showIfFlag='pause_meeting_open')
    for (id, x, y, sp) in PM_SEATS:
        m.npc(id, x, y, sp, script='pm.talk', facing='down' if y == 5 else 'up', showIfFlag='pause_meeting_open')
    m.npc('pm_tess', 18, 8, 'engineer', script='pm.talk', facing='up', showIfFlag='pause_meeting_open', hideIfFlag='pause_meeting_done')
    m.npc('pm_yilong', 15, 4, 'yilong', script='pm.talk', facing='down', showIfFlag='pause_meeting_open', hideIfFlag='pause_meeting_done')
    # the reception: the guests who open the summit (lobby only; gone once the doors close)
    for (id, x, y, sp, f) in PM_GUESTS:
        m.npc(id, x, y, sp, script='pm.talk', facing=f, showIfFlag='pause_meeting_open', hideIfFlag='pm_reception_done')
    m.npc('pm_tess_lobby', 13, 13, 'engineer', script='pm.tess_lobby', facing='down', showIfFlag='pause_meeting_done')
    m.npc('pm_yilong_lobby', 16, 15, 'yilong', script='pm.yilong_lobby', facing='left', showIfFlag='pause_meeting_done', hideIfFlag='act2_complete')
    # the meeting starts a step into the lobby (the disclaimer card, the reception, then the session);
    # the hall's doorway runs it too (a save made in the old hall between the two)
    m.trigger(7, 15, 11, 1, 'pm.start', unlessFlag='pause_meeting_done')
    m.trigger(9, 10, 8, 1, 'pm.start', unlessFlag='pause_meeting_done')
    return m


def build_all():
    for k, (_, rows) in PONDS.items():
        pond_check(k, rows)
    m = highway_401()
    lx0, ly0, lx1, ly1 = LAKE
    lake = [[m.plan.at(x, y) for x in range(lx0 - 1, lx1 + 2)] for y in range(ly0 - 1, ly1 + 2)]
    lake_check([''.join({'~': 'i', '.': '.', 'r': '#', 'h': '#', 'T': '#', ',': '.'}.get(c, '#') for c in r) for r in lake])
    return [m, flight_cabin(), h401_service(), h401_relay_lobby(), h401_relay_hall(), h401_relay_office(),
            h401_relay_cooling(), h401_relay_control(), h401_tunnel(), h401_post(), h401_sorting(), wl_conference()]


if __name__ == '__main__':
    for k, (_, rows) in PONDS.items():
        print(k, pond_check(k, rows))
