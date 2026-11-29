// Tile catalogs at runtime (for `s.setTile` / `s.swapStamp`): the same JSON the map builders
// use (public/assets/game/tilesets/<tileset>.catalog.json; maps/props.catalog.json), fetched once
// on first use. Names resolve against every tileset embedded in the current map.

import { ASSET_ROOT } from '../assets'
import type { GameMap } from './TiledMap'

interface Stamp { w: number; h: number; base_layer?: string; layers: Record<string, Array<Array<number | null>>> }
interface Catalog { tiles?: Record<string, number>; stamps?: Record<string, Stamp> }

const cache = new Map<string, Promise<Catalog | null>>()

function catalogUrl(tileset: string): string {
  return tileset === 'props' ? `${ASSET_ROOT}maps/props.catalog.json` : `${ASSET_ROOT}tilesets/${tileset}.catalog.json`
}

export function loadCatalog(tileset: string): Promise<Catalog | null> {
  let p = cache.get(tileset)
  if (!p) {
    p = fetch(catalogUrl(tileset)).then((r) => (r.ok ? (r.json() as Promise<Catalog>) : null)).catch(() => null)
    cache.set(tileset, p)
  }
  return p
}

/**
 * A tile reference → global tile id in `map`: a number is taken as a gid as stored in the map
 * (0 = clear); a string is a catalog tile name (`floor_center`) or `tileset:name` (`interior:floor_center`).
 * Returns null when the name is unknown in every tileset of the map.
 */
export async function resolveTile(map: GameMap, ref: string | number): Promise<number | null> {
  if (typeof ref === 'number') return ref
  const [want, name] = ref.includes(':') ? ref.split(':', 2) : [null, ref]
  for (const ts of map.tilesetList) {
    if (want && ts.name !== want) continue
    const cat = await loadCatalog(ts.name)
    const id = cat?.tiles?.[name]
    if (typeof id === 'number') return ts.firstgid + id
  }
  return null
}

/**
 * Stamp a catalog stamp with its top-left at (x, y), as the map builder does: the stamp's `over`
 * grid goes to layer `over`, every other grid to `base` (default: the stamp's `base_layer`, else
 * `detail`). Returns false when the stamp is unknown.
 */
export async function applyStamp(map: GameMap, name: string, x: number, y: number, o: { tileset?: string; base?: string } = {}): Promise<boolean> {
  for (const ts of map.tilesetList) {
    if (o.tileset && ts.name !== o.tileset) continue
    const st = (await loadCatalog(ts.name))?.stamps?.[name]
    if (!st) continue
    const bl = o.base ?? st.base_layer ?? 'detail'
    for (const [lname, grid] of Object.entries(st.layers)) {
      const dst = lname === 'over' ? 'over' : bl
      grid.forEach((row, j) => row.forEach((tid, i) => {
        if (tid !== null && tid >= 0) map.setTile(dst, x + i, y + j, ts.firstgid + tid)
      }))
    }
    return true
  }
  return false
}
