// Registers the Notebook pages (data in ./notebookPages.ts) and the town-map
// locations of the built slice (interiors count as their town).

import { registerNotebookPage } from '../systems/notebook'
import { location, registerLocation } from '../systems/locations'
import { BUILD_PAGES, SAFETY_PAGES } from './notebookPages'

for (const p of [...BUILD_PAGES, ...SAFETY_PAGES]) registerNotebookPage(p)

const INTERIORS: Record<string, string[]> = {
  hayes_valley: ['home_1f', 'home_2f', 'neighbor', 'lab'],
  soma_node: ['center', 'mart', 'soma_house'],
}
for (const [id, maps] of Object.entries(INTERIORS)) {
  const l = location(id)
  if (l) registerLocation({ ...l, maps: [...(l.maps ?? []), ...maps] })
}
