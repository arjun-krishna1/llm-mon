// Cross-map travel for the autopilot (INTEG-S3): breadth-first over door warps and seamless edge
// connections, then walked with real key presses. Used to get back to where a fight was lost after a
// white-out (the heal point can be a town or two back) and to reach a rest point.
'use strict'
const { findPath } = require('./maps.cjs')

const OPP = { north: 'south', south: 'north', east: 'west', west: 'east' }
const KEYDIR = { north: 'up', south: 'down', east: 'right', west: 'left' }

function connections(map) {
  const c = map.props && map.props.connections
  if (!c) return {}
  try { return typeof c === 'string' ? JSON.parse(c) : c } catch { return {} }
}
/** Map-level graph edges out of `id`: [{ to, kind: 'warp'|'edge', dir? }]. */
function edgesOf(g, id) {
  let map
  try { map = g.map(id) } catch { return [] }
  const out = []
  for (const w of map.objectsOfType('warp')) if (w.props.toMap && !out.some((e) => e.kind === 'warp' && e.to === w.props.toMap)) out.push({ to: w.props.toMap, kind: 'warp' })
  for (const [dir, c] of Object.entries(connections(map))) out.push({ to: c.map, kind: 'edge', dir })
  return out
}
function route(g, from, to, banned = new Set()) {
  const prev = new Map([[from, null]])
  const q = [from]
  while (q.length) {
    const id = q.shift()
    if (id === to) break
    for (const e of edgesOf(g, id)) if (!prev.has(e.to) && !banned.has(`${id}>${e.to}`)) { prev.set(e.to, { id, e }); q.push(e.to) }
  }
  if (!prev.has(to)) return null
  const steps = []
  for (let cur = to; prev.get(cur); cur = prev.get(cur).id) steps.unshift(prev.get(cur).e)
  return steps
}
/** Walk off the `dir` edge of the current map with real presses. */
async function crossEdge(g, dir, opts = {}) {
  const s = await g.snap()
  const map = g.map(s.info.map)
  const onEdge = (x, y) => (dir === 'north' ? y === 0 : dir === 'south' ? y === map.height - 1 : dir === 'west' ? x === 0 : x === map.width - 1)
  const start = s.info.map
  for (let k = 0; k < 6; k++) {
    const r = await g.walkTo(onEdge, { run: true, stopOnInterrupt: true, maxAttempts: 20, ...opts })
    await g.waitIdle()
    if ((await g.info()).map !== start || (r && r.mapChanged)) return true
    const i = await g.info()
    if (onEdge(i.x, i.y)) {
      await g.face(KEYDIR[dir])
      await g.press(KEYDIR[dir], 400)
      await g.waitIdle()
      if ((await g.info()).map !== start) return true
    }
  }
  return (await g.info()).map !== start
}
/** Travel to map `to` (throws when there is no known way). */
async function travel(g, to, opts = {}) {
  // INTEG-S4: a door that is on the map but shut for now (the rail yard's south exit before the yard is cleared)
  // is banned and the trip re-routed (through the sheds) instead of throwing "no path"
  const banned = new Set()
  for (let hop = 0; hop < 16; hop++) {
    const s = await g.snap()
    if (s.info.map === to) return true
    const steps = route(g, s.info.map, to, banned)
    if (!steps || !steps.length) {
      // INTEG-S6: a segment can teach the walker a crossing the map graph does not know (Victory Road's chasm: CHAIN RULE
      // pillar to pillar), g.o.travelHop(from, to) -> true when it moved the player on
      if (g.o.travelHop && hop < 15 && (await g.o.travelHop(s.info.map, to))) { banned.clear(); continue } // (a door it banned as unreachable may be reachable now)
      throw new Error(`travel: no route ${s.info.map} -> ${to}`)
    }
    const e = steps[0]
    if (e.kind === 'warp') {
      try { await g.takeWarp(e.to, { run: true, ...opts }) } catch (err) {
        if (!/no path|too many attempts/.test(err.message)) throw err
        banned.add(`${s.info.map}>${e.to}`)
        continue
      }
      await g.waitIdle()
      continue
    }
    // INTEG-S4: Toronto's west road is past the closed ravine bridge: back over it the way a player does, with
    // CHAIN RULE from the east anchor (8,23 facing left), e.g. after a white-out on Highway 401 heals in Toronto
    if (e.kind === 'edge' && e.dir === 'west' && s.info.map === 'toronto' && s.info.x > 3 && s.flags.badge_chain) {
      await g.walkTo({ x: 8, y: 23 }, { run: true, ...opts })
      await g.face('left')
      await g.press('A')
      await g.waitIdle({ choice: async (p, labels) => Math.max(0, labels.findIndex((l) => /^YES$/.test(l))) })
    }
    if (e.kind === 'warp') await g.takeWarp(e.to, { run: true, ...opts })
    else await crossEdge(g, e.dir, opts)
    await g.waitIdle()
  }
  return (await g.info()).map === to
}

module.exports = { travel, route, crossEdge, findPath, OPP }
