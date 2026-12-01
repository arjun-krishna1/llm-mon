"""Map validator (run by build.py, or: python3 tools/maps/validate.py).

Checks
  - every warp resolves (map + spawn exist); every spawn stands on a legal tile
  - NPCs / items / trigger cells on walkable tiles, signs on solid tiles
  - every `door` tile carries a warp or a sign
  - no walkable cell on the map border
  - flood fill from the new-game spawn across warps (ledges one-way, NPCs and
    visible items block) reaches every warp and can talk to / read / pick up
    every NPC, sign and item, and steps on every trigger
  - script ids referenced by maps are registered in src/game/content/** (warning)
"""
import os
import re
import sys
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
CONTENT = os.path.join(ROOT, 'src', 'game', 'content')
START = ('overworld', 'arrival')
DIRS = {'up': (0, -1), 'down': (0, 1), 'left': (-1, 0), 'right': (1, 0)}


def registered_scripts():
    ids = set()
    # engine-provided scripts (e.g. storage.open) registered outside content/
    for dp, _, fs in os.walk(os.path.join(ROOT, 'src', 'game')):
        for f in fs:
            if f.endswith('.ts') and 'content' not in dp:
                ids |= set(re.findall(r"registerScript\(\s*['\"]([\w.]+)['\"]", open(os.path.join(dp, f)).read()))
    if not os.path.isdir(CONTENT):
        return ids
    for dp, _, fs in os.walk(CONTENT):
        for f in fs:
            if f.endswith('.ts'):
                s = open(os.path.join(dp, f)).read()
                ids |= set(re.findall(r"registerScript\(\s*['\"]([\w.]+)['\"]", s))
                ids |= set(re.findall(r"^\s*['\"]([a-z_0-9]+\.[\w.]+)['\"]\s*:", s, re.M))
                ids |= set(re.findall(r"\b(?:def|text)\(\s*['\"]([\w.]+)['\"]", s))
                ids |= {'trainer.' + t for t in re.findall(r"^trainer\(\s*['\"](\w+)['\"]", s, re.M)}
    return ids


def run(maps, strict_scripts=False):
    by = {m.id: m for m in maps}
    errs, warns = [], []

    def E(m, msg):
        errs.append('%s: %s' % (m.id, msg))

    def W(m, msg):
        warns.append('%s: %s' % (m.id, msg))

    def cells(o):
        return [(o['x'] + i, o['y'] + j) for i in range(o['w']) for j in range(o['h'])]

    blockers = {}
    for m in maps:
        spawns = {o['name']: o for o in m.objects if o['type'] == 'spawn'}
        bl = set()
        for o in m.objects:
            t, p = o['type'], o['props']
            x, y = o['x'], o['y']
            if t == 'warp':
                tm = by.get(p.get('toMap'))
                if not tm:
                    E(m, 'warp at %d,%d -> unknown map %r' % (x, y, p.get('toMap')))
                elif not any(q['type'] == 'spawn' and q['name'] == p.get('toSpawn') for q in tm.objects):
                    E(m, 'warp at %d,%d -> %s has no spawn %r' % (x, y, tm.id, p.get('toSpawn')))
                if m.solid(x, y):
                    E(m, 'warp at %d,%d on a solid tile' % (x, y))
            elif t == 'spawn':
                if m.solid(x, y):
                    E(m, 'spawn %r at %d,%d on a solid tile' % (o['name'], x, y))
            elif t == 'npc':
                if m.solid(x, y):
                    E(m, 'npc %r at %d,%d on a solid tile' % (o['name'], x, y))
                if not (p.get('showIfFlag') or p.get('hideIfFlag')):
                    bl.add((x, y))
            elif t == 'item':
                if m.solid(x, y):
                    E(m, 'item %r at %d,%d on a solid tile' % (o['name'], x, y))
                if not p.get('hidden'):
                    bl.add((x, y))
            elif t == 'prop':
                if p.get('solid', True) and not (p.get('showIfFlag') or p.get('hideIfFlag')):
                    bl |= set(cells(o))
            elif t == 'sign':
                if not m.solid(x, y):
                    W(m, 'sign at %d,%d is on a walkable tile' % (x, y))
            elif t == 'trigger':
                for (cx, cy) in cells(o):
                    if m.solid(cx, cy):
                        E(m, 'trigger %r cell %d,%d solid' % (o['name'], cx, cy))
        blockers[m.id] = bl
        # door tiles need a warp or sign
        for y in range(m.h):
            for x in range(m.w):
                if m.props_at(x, y).get('door'):
                    if not any(o['type'] in ('warp', 'sign') and (x, y) in cells(o) for o in m.objects):
                        E(m, 'door tile %d,%d has no warp/sign' % (x, y))
        del spawns

    # ---------------------------------------------------------------- flood fill
    def spawn_pos(mid, name):
        m = by[mid]
        for o in m.objects:
            if o['type'] == 'spawn' and o['name'] == name:
                return (o['x'], o['y'])
        return None

    # map connections (seamless edges, ENGINE_API §11.7): {mapId: [(dir, nbId, offset)]}
    import json as _json
    conns = {}
    for m in maps:
        c = m.props.get('connections')
        if c:
            for d, v in _json.loads(c).items():
                v = v if isinstance(v, dict) else {'map': v}
                if v.get('map') in by:
                    conns.setdefault(m.id, []).append((d, v['map'], int(v.get('offset', 0))))

    def across(mid, x, y):
        """Off-map cell (x, y) of `mid` -> (neighbour id, nx, ny) if a connection covers it."""
        for d, nid, off in conns.get(mid, []):
            nb = by[nid]
            ox = -nb.w if d == 'west' else by[mid].w if d == 'east' else off
            oy = -nb.h if d == 'north' else by[mid].h if d == 'south' else off
            if 0 <= x - ox < nb.w and 0 <= y - oy < nb.h:
                return nid, x - ox, y - oy
        return None

    seen = set()
    q = deque()
    sp = spawn_pos(*START)
    if sp is None:
        errs.append('start spawn %s missing' % (START,))
    else:
        q.append((START[0],) + sp)
        seen.add((START[0],) + sp)
    # Stage 4 (CONTENT-S4A): a map reached by a travel cutscene (plane, ferry) names its arrival spawn in
    # map prop `travelArrival`; that spawn is a root like the new-game spawn (s.travelCutscene is a warp).
    for tm in maps:
        ta = tm.props.get('travelArrival')
        tp = spawn_pos(tm.id, ta) if ta else None
        if tp and (tm.id,) + tp not in seen:
            seen.add((tm.id,) + tp)
            q.append((tm.id,) + tp)
    # CONTENT-S5B: MERGE (Merge Badge) fuses a pair of same-kind boulders into a bridge over the straight run of
    # water / gap beside them (Puzzle.findBridgeRun): those cells count as reachable, like the ledge hop and the raft
    merge_ok = {}
    for m in maps:
        bs = [o for o in m.objects if o['type'] == 'boulder']
        for b in bs:
            kind = b['props'].get('kind', 'stone')
            if not any(o is not b and o['props'].get('kind', 'stone') == kind and abs(o['x'] - b['x']) + abs(o['y'] - b['y']) == 1 for o in bs):
                continue
            for (dx, dy) in DIRS.values():
                run, x, y = [], b['x'] + dx, b['y'] + dy
                while 0 <= x < m.w and 0 <= y < m.h and m.props_at(x, y).get('water') and len(run) < 8:
                    run.append((x, y))
                    x, y = x + dx, y + dy
                if run and 0 <= x < m.w and 0 <= y < m.h and not m.solid(x, y):
                    merge_ok.setdefault(m.id, set()).update(run)
    warps_hit = set()
    while q:
        mid, x, y = q.popleft()
        m = by[mid]
        warp = next((o for o in m.objects if o['type'] == 'warp' and (x, y) in cells(o)), None)
        if warp and (mid, x, y) != (START[0],) + (sp or (-1, -1)):
            warps_hit.add((mid, x, y))
            p = warp['props']
            dst = spawn_pos(p['toMap'], p['toSpawn']) if p.get('toMap') in by else None
            if dst:
                k = (p['toMap'],) + dst
                if k not in seen:
                    seen.add(k)
                    q.append(k)
            # arriving on a warp tile does not re-trigger it: also expand neighbours
            # only when we got here by spawning (handled because spawns are queued
            # separately); a stepped-on warp ends movement.
            if not any(o['type'] == 'spawn' and (o['x'], o['y']) == (x, y) for o in m.objects):
                continue
        for d, (dx, dy) in DIRS.items():
            nx, ny = x + dx, y + dy
            if not (0 <= nx < m.w and 0 <= ny < m.h):
                a = across(mid, nx, ny)
                if a and not by[a[0]].solid(a[1], a[2]) and (a[1], a[2]) not in blockers[a[0]]:
                    k = a
                    if k not in seen:
                        seen.add(k)
                        q.append(k)
                continue
            pr = m.props_at(nx, ny)
            led = pr.get('ledge')
            if led:
                # Backprop (Gradient Badge) hops UP a ledge: counted as reachable
                up = {'down': 'up', 'up': 'down', 'left': 'right', 'right': 'left'}.get(led) == d
                if led == d or up:
                    lx, ly = nx + dx, ny + dy
                    if 0 <= lx < m.w and 0 <= ly < m.h and not m.solid(lx, ly) and (lx, ly) not in blockers[mid] \
                            and not m.props_at(lx, ly).get('ledge'):
                        k = (mid, lx, ly)
                        if k not in seen:
                            seen.add(k)
                            q.append(k)
                continue
            # Normalize (Normal Badge) rafts across rough water and water in a `raft` zone/map:
            # counted as reachable, like the Backprop ledge hop above (CONTENT-S3B)
            if m.solid(nx, ny) and pr.get('water') and (pr.get('rough_water') or m.props.get('raft') or any(
                    o['type'] == 'zone' and o['props'].get('raft') and (nx, ny) in cells(o) for o in m.objects)) \
                    and (nx, ny) not in blockers[mid]:
                k = (mid, nx, ny)
                if k not in seen:
                    seen.add(k)
                    q.append(k)
                continue
            if (nx, ny) in merge_ok.get(mid, ()) and (nx, ny) not in blockers[mid]:
                k = (mid, nx, ny)
                if k not in seen:
                    seen.add(k)
                    q.append(k)
                continue
            if m.solid(nx, ny) or (nx, ny) in blockers[mid]:
                continue
            k = (mid, nx, ny)
            if k not in seen:
                seen.add(k)
                q.append(k)

    def reach(mid, x, y):
        return (mid, x, y) in seen

    def near(m, x, y, counter_ok=False):
        for dx, dy in DIRS.values():
            if reach(m.id, x + dx, y + dy):
                return True
            if counter_ok and m.props_at(x + dx, y + dy).get('counter') and reach(m.id, x + 2 * dx, y + 2 * dy):
                return True
        return False

    for m in maps:
        # reachable cells must keep a solid border (camera never shows void, no off-map steps)
        for (mid, x, y) in seen:
            if mid == m.id and (x in (0, m.w - 1) or y in (0, m.h - 1)):
                # an edge with a map connection is meant to be walked across
                out = [(-1, y)] * (x == 0) + [(m.w, y)] * (x == m.w - 1) + [(x, -1)] * (y == 0) + [(x, m.h)] * (y == m.h - 1)
                if not any(across(m.id, ox, oy) for ox, oy in out):
                    E(m, 'reachable cell %d,%d on the map border' % (x, y))
        if not m.props.get('indoor') and m.id not in conns and any(mid == m.id for (mid, _x, _y) in seen):
            pad = min(min(x for (mid, x, y) in seen if mid == m.id), min(y for (mid, x, y) in seen if mid == m.id),
                      min(m.w - 1 - x for (mid, x, y) in seen if mid == m.id),
                      min(m.h - 1 - y for (mid, x, y) in seen if mid == m.id))
            if pad < 8:
                W(m, 'only %d tiles of padding beyond reachable space' % pad)
        for o in m.objects:
            t, x, y = o['type'], o['x'], o['y']
            if t == 'warp' and not any(reach(m.id, cx, cy) for cx, cy in cells(o)):
                E(m, 'warp at %d,%d unreachable' % (x, y))
            elif t == 'npc' and not near(m, x, y, counter_ok=True):
                if o['props'].get('showIfFlag'):
                    W(m, 'conditional npc %r not reachable (check)' % o['name'])
                else:
                    E(m, 'npc %r at %d,%d cannot be talked to' % (o['name'], x, y))
            elif t == 'sign' and not (near(m, x, y) if o['props'].get('anySide') else reach(m.id, x, y + 1)):
                E(m, 'sign at %d,%d cannot be read%s' % (x, y, '' if o['props'].get('anySide') else ' from below (set anySide)'))
            elif t == 'item' and not near(m, x, y) and not reach(m.id, x, y):
                E(m, 'item %r unreachable' % o['name'])
            elif t == 'trigger' and not any(reach(m.id, cx, cy) for cx, cy in cells(o)):
                E(m, 'trigger %r unreachable' % o['name'])
            elif t == 'spawn' and not reach(m.id, x, y):
                W(m, 'spawn %r never reached' % o['name'])

    # ---------------------------------------------------------------- scripts
    reg = registered_scripts()
    missing = set()
    for m in maps:
        if m.props.get('onEnter') and m.props['onEnter'] not in reg:
            missing.add(m.props['onEnter'])
        for o in m.objects:
            s = o['props'].get('script')
            if s and s not in reg:
                missing.add(s)
    if missing:
        (errs if strict_scripts else warns).append('scripts not registered in src/game/content: %s' % ', '.join(sorted(missing)))

    # ---------------------------------------------------------------- tilesets
    errs += check_exterior2()
    errs += check_exterior_snow()
    errs += check_exterior_rain()
    errs += check_exterior_summit()

    for w in warns:
        print('  warn ', w)
    for e in errs:
        print('  ERROR', e)
    n = sum(1 for k in seen)
    print('validate: %d maps, %d reachable cells, %d errors, %d warnings' % (len(maps), n, len(errs), len(warns)))
    return not errs


def check_exterior2():
    """The second exterior tileset (exterior2, ART-S3): a tiny map embeds it next to the
    first one, places one stamp from each, and the rendered pixels must equal the
    exterior2 image's own tiles at their places (so gids, firstgid offsets, the
    embedded image path and the catalog all line up). Also checks that no stamp or
    tile name is defined in both catalogs (names resolve across tilesets in order).
    Returns a list of error strings."""
    import mapdsl
    from mapdsl import MapDef, Tileset, TS_DIR, T
    errs = []
    if not os.path.exists(os.path.join(TS_DIR, 'exterior2.tsj')):
        return errs
    m = MapDef('_exterior2_check', 12, 8, tilesets=['exterior', 'exterior2'])
    e1, f1 = m.ts('exterior')
    e2, f2 = m.ts('exterior2')
    if f2 != f1 + e1.count:
        errs.append('exterior2 check: firstgid %d != %d' % (f2, f1 + e1.count))
    dup = (set(e1.cat.get('stamps', {})) & set(e2.cat.get('stamps', {}))) | \
          (set(e1.cat.get('tiles', {})) & set(e2.cat.get('tiles', {})))
    if dup:
        errs.append('exterior2 check: names in both exterior catalogs: %s' % ', '.join(sorted(dup)))
    for y in range(8):
        for x in range(12):
            m.tile('ground', x, y, 'grass_a')
    name = 'eval_lamp_lit' if 'eval_lamp_lit' in e2.cat['stamps'] else next(iter(e2.cat['stamps']))
    st = m.stamp(name, 2, 2, tileset='exterior2')
    m.stamp('bench', 6, 4)                       # one from the first sheet beside it
    img = m.render(sprites=False)
    tmj = m.to_tmj()
    images = [t['image'] for t in tmj['tilesets']]
    if '../tilesets/exterior2.png' not in images:
        errs.append('exterior2 check: tileset image not embedded (%s)' % images)
    for lname, grid in st['layers'].items():
        for j, row in enumerate(grid):
            for i, tid in enumerate(row):
                if tid is None or tid < 0:
                    continue
                g = m.L['over' if lname == 'over' else 'detail'][2 + j][2 + i]
                if g != f2 + tid:
                    errs.append('exterior2 check: %s cell %d,%d has gid %d, want %d' % (name, i, j, g, f2 + tid))
                want = e2.crop(tid)
                if lname == 'over':
                    continue     # render() draws over layers above; base cells are enough
                got = img.crop(((2 + i) * T, (2 + j) * T, (3 + i) * T, (3 + j) * T))
                # every opaque pixel of the tile must appear unchanged in the render
                wp, gp = want.load(), got.load()
                bad = sum(1 for yy in range(T) for xx in range(T)
                          if wp[xx, yy][3] == 255 and wp[xx, yy][:3] != gp[xx, yy][:3])
                if bad:
                    errs.append('exterior2 check: %s cell %d,%d renders %d wrong pixels' % (name, i, j, bad))
    return errs


def check_exterior_snow():
    """The snow exterior tileset (exterior_snow, ART-S4), same idea as check_exterior2: a
    tiny map embeds exterior + exterior2 + exterior_snow, places a snow ground tile, a snow
    stamp and a first-sheet stamp, and the rendered base cells must equal the snow image's
    own tiles (gids, firstgid offsets, embedded image path, catalog). Also: no tile, stamp
    or autotile name in more than one exterior catalog, and the sheet stays <= 2048 px tall."""
    from mapdsl import MapDef, TS_DIR, T
    errs = []
    if not os.path.exists(os.path.join(TS_DIR, 'exterior_snow.tsj')):
        return errs
    names = ['exterior', 'exterior_snow']
    if os.path.exists(os.path.join(TS_DIR, 'exterior2.tsj')):
        names.insert(1, 'exterior2')
    m = MapDef('_exterior_snow_check', 12, 8, tilesets=names)
    sheets = [m.ts(n) for n in names]
    for (a, fa), (b, fb) in zip(sheets, sheets[1:]):
        if fb != fa + a.count:
            errs.append('exterior_snow check: %s firstgid %d != %d' % (b.name, fb, fa + a.count))
    for kind in ('tiles', 'stamps', 'autotiles'):
        seen = {}
        for ts, _ in sheets:
            for n in ts.cat.get(kind, {}):
                if n in seen:
                    errs.append('exterior_snow check: %s %r in both %s and %s' % (kind, n, seen[n], ts.name))
                seen[n] = ts.name
    snow, fs = m.ts('exterior_snow')
    if snow.tsj['imageheight'] > 2048:
        errs.append('exterior_snow check: image is %dpx tall (limit 2048)' % snow.tsj['imageheight'])
    for y in range(8):
        for x in range(12):
            m.tile('ground', x, y, 'snow_a', tileset='exterior_snow')
    name = 'snowman_a' if 'snowman_a' in snow.cat['stamps'] else next(iter(snow.cat['stamps']))
    st = m.stamp(name, 2, 2, tileset='exterior_snow')
    m.stamp('bench', 6, 4, tileset='exterior')
    img = m.render(sprites=False)
    tmj = m.to_tmj()
    images = [t['image'] for t in tmj['tilesets']]
    if '../tilesets/exterior_snow.png' not in images:
        errs.append('exterior_snow check: tileset image not embedded (%s)' % images)
    cells = [('ground', 0, 0, snow.cat['tiles']['snow_a'])]
    for lname, grid in st['layers'].items():
        for j, row in enumerate(grid):
            for i, tid in enumerate(row):
                if tid is not None and tid >= 0:
                    cells.append(('over' if lname == 'over' else 'detail', 2 + i, 2 + j, tid))
    for layer, x, y, tid in cells:
        g = m.L[layer][y][x]
        if g != fs + tid:
            errs.append('exterior_snow check: %s %d,%d has gid %d, want %d' % (layer, x, y, g, fs + tid))
        if layer == 'over':
            continue
        want, got = snow.crop(tid).load(), img.crop((x * T, y * T, x * T + T, y * T + T)).load()
        bad = sum(1 for yy in range(T) for xx in range(T)
                  if want[xx, yy][3] == 255 and want[xx, yy][:3] != got[xx, yy][:3])
        if bad:
            errs.append('exterior_snow check: %s %d,%d renders %d wrong pixels' % (layer, x, y, bad))
    return errs


def check_exterior_rain():
    """The rain exterior tileset (exterior_rain, ART-S5), same idea as check_exterior_snow: a
    tiny map embeds every exterior sheet, places a rain ground tile and a rain stamp, and the
    rendered base cells must equal the rain image's own tiles. No name may be in two exterior
    catalogs, and the sheet stays <= 2048 px tall."""
    from mapdsl import MapDef, TS_DIR, T
    errs = []
    if not os.path.exists(os.path.join(TS_DIR, 'exterior_rain.tsj')):
        return errs
    names = [n for n in ('exterior', 'exterior2', 'exterior_snow', 'exterior_rain')
             if os.path.exists(os.path.join(TS_DIR, n + '.tsj'))]
    m = MapDef('_exterior_rain_check', 12, 8, tilesets=names)
    sheets = [m.ts(n) for n in names]
    for (a, fa), (b, fb) in zip(sheets, sheets[1:]):
        if fb != fa + a.count:
            errs.append('exterior_rain check: %s firstgid %d != %d' % (b.name, fb, fa + a.count))
    for kind in ('tiles', 'stamps', 'autotiles'):
        seen = {}
        for ts, _ in sheets:
            for n in ts.cat.get(kind, {}):
                if n in seen:
                    errs.append('exterior_rain check: %s %r in both %s and %s' % (kind, n, seen[n], ts.name))
                seen[n] = ts.name
    rain, fr = m.ts('exterior_rain')
    if rain.tsj['imageheight'] > 2048:
        errs.append('exterior_rain check: image is %dpx tall (limit 2048)' % rain.tsj['imageheight'])
    for y in range(8):
        for x in range(12):
            m.tile('ground', x, y, 'wet_pave_a', tileset='exterior_rain')
    name = 'streetlamp_rain' if 'streetlamp_rain' in rain.cat['stamps'] else next(iter(rain.cat['stamps']))
    st = m.stamp(name, 2, 2, tileset='exterior_rain')
    m.stamp('bench', 6, 4, tileset='exterior')
    img = m.render(sprites=False)
    images = [t['image'] for t in m.to_tmj()['tilesets']]
    if '../tilesets/exterior_rain.png' not in images:
        errs.append('exterior_rain check: tileset image not embedded (%s)' % images)
    cells = [('ground', 0, 0, rain.cat['tiles']['wet_pave_a'])]
    for lname, grid in st['layers'].items():
        for j, row in enumerate(grid):
            for i, tid in enumerate(row):
                if tid is not None and tid >= 0:
                    cells.append(('over' if lname == 'over' else 'detail', 2 + i, 2 + j, tid))
    for layer, x, y, tid in cells:
        g = m.L[layer][y][x]
        if g != fr + tid:
            errs.append('exterior_rain check: %s %d,%d has gid %d, want %d' % (layer, x, y, g, fr + tid))
        if layer == 'over':
            continue
        want, got = rain.crop(tid).load(), img.crop((x * T, y * T, x * T + T, y * T + T)).load()
        bad = sum(1 for yy in range(T) for xx in range(T)
                  if want[xx, yy][3] == 255 and want[xx, yy][:3] != got[xx, yy][:3])
        if bad:
            errs.append('exterior_rain check: %s %d,%d renders %d wrong pixels' % (layer, x, y, bad))
    return errs



def check_exterior_summit():
    """The summit exterior tileset (exterior_summit, ART-S6), same idea as check_exterior_rain: a
    tiny map embeds every exterior sheet, places a summit ground tile and stamp, and the
    rendered base cells must equal the summit image's own tiles. No name may be in two exterior
    catalogs, and the sheet stays <= 2048 px tall."""
    from mapdsl import MapDef, TS_DIR, T
    errs = []
    if not os.path.exists(os.path.join(TS_DIR, 'exterior_summit.tsj')):
        return errs
    names = [n for n in ('exterior', 'exterior2', 'exterior_snow', 'exterior_rain', 'exterior_summit')
             if os.path.exists(os.path.join(TS_DIR, n + '.tsj'))]
    m = MapDef('_exterior_summit_check', 12, 8, tilesets=names)
    sheets = [m.ts(n) for n in names]
    for (a, fa), (b, fb) in zip(sheets, sheets[1:]):
        if fb != fa + a.count:
            errs.append('exterior_summit check: %s firstgid %d != %d' % (b.name, fb, fa + a.count))
    for kind in ('tiles', 'stamps', 'autotiles'):
        seen = {}
        for ts, _ in sheets:
            for n in ts.cat.get(kind, {}):
                if n in seen:
                    errs.append('exterior_summit check: %s %r in both %s and %s' % (kind, n, seen[n], ts.name))
                seen[n] = ts.name
    summ, fr = m.ts('exterior_summit')
    if summ.tsj['imageheight'] > 2048:
        errs.append('exterior_summit check: image is %dpx tall (limit 2048)' % summ.tsj['imageheight'])
    for y in range(8):
        for x in range(12):
            m.tile('ground', x, y, 'alpine_rock_a', tileset='exterior_summit')
    name = 'lamp_summit' if 'lamp_summit' in summ.cat['stamps'] else next(iter(summ.cat['stamps']))
    st = m.stamp(name, 2, 2, tileset='exterior_summit')
    m.stamp('bench', 6, 4, tileset='exterior')
    img = m.render(sprites=False)
    images = [t['image'] for t in m.to_tmj()['tilesets']]
    if '../tilesets/exterior_summit.png' not in images:
        errs.append('exterior_summit check: tileset image not embedded (%s)' % images)
    cells = [('ground', 0, 0, summ.cat['tiles']['alpine_rock_a'])]
    for lname, grid in st['layers'].items():
        for j, row in enumerate(grid):
            for i, tid in enumerate(row):
                if tid is not None and tid >= 0:
                    cells.append(('over' if lname == 'over' else 'detail', 2 + i, 2 + j, tid))
    for layer, x, y, tid in cells:
        g = m.L[layer][y][x]
        if g != fr + tid:
            errs.append('exterior_summit check: %s %d,%d has gid %d, want %d' % (layer, x, y, g, fr + tid))
        if layer == 'over':
            continue
        want, got = summ.crop(tid).load(), img.crop((x * T, y * T, x * T + T, y * T + T)).load()
        bad = sum(1 for yy in range(T) for xx in range(T)
                  if want[xx, yy][3] == 255 and want[xx, yy][:3] != got[xx, yy][:3])
        if bad:
            errs.append('exterior_summit check: %s %d,%d renders %d wrong pixels' % (layer, x, y, bad))
    return errs

if __name__ == '__main__':
    sys.path.insert(0, HERE)
    import build
    sys.exit(0 if run(build.all_maps(), strict_scripts='--strict' in sys.argv) else 1)
