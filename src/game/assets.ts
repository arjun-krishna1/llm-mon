// Asset manifest + missing-asset tolerance (§4.5). Texture keys are the path
// under public/assets/game/ without extension, e.g. 'chars/player',
// 'fx/shadow', 'ui/frame_dialog', 'battle/bg_grass', 'mons/glm_front'.

import { MON_SPRITE_IDS } from './generated/assetIndex'
import Phaser from 'phaser'
import { COLORS, FONT } from './config'
import { allSpeciesIds } from './adapters/monInfo'

export const ASSET_ROOT = 'assets/game/'

export interface ImageAsset {
  key: string
  /** Contract size (used for the placeholder when the file is missing). */
  w: number
  h: number
  /** If set, the texture is cut into a grid of frames numbered row-major. */
  fw?: number
  fh?: number
  /** 'auto2' = 2 square frames along the long axis (party icons); 'strip4' = 4 equal frames along the long axis. */
  frames?: 'grid' | 'auto2' | 'strip4'
  /** Missing file → no placeholder (a procedural texture is made later instead). */
  optional?: boolean
  /** Known not to exist on disk yet: never requested, placeholder generated instead. */
  skip?: boolean
  /** Optional procedural fallback instead of the magenta box. */
  fallback?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
}

export const CHAR_IDS = ['player', 'mom', 'prof', 'aide', 'boy', 'girl', 'man', 'woman', 'elder', 'techie',
  'nurse', 'clerk', 'trainer_m', 'trainer_f', 'hallucihound', 'rival',
  'yilong', 'proxy', 'leader_rumelhart', 'leader_shannon', 'overfit_m', 'overfit_f', 'overfit_admin', 'norm',
  'barista', 'vc', 'founder', 'busker', 'commuter', 'guard',
  // ART-C3: gym leaders 3-8, the Frontier Four, Turing, lab-head cameos, gym-trainer archetypes
  'leader_bengio', 'leader_ioffe', 'leader_hinton', 'leader_vandenoord', 'leader_vaswani', 'leader_sennrich',
  'league_radford', 'league_howard', 'league_li', 'league_russell', 'turing',
  'labhead_a', 'labhead_b', 'labhead_c', 'labhead_d', 'labhead_e', 'labhead_f', 'labhead_g',
  'ace_m', 'ace_f', 'scholar', 'engineer', 'kid_scientist', 'ninja_student', 'hiker', 'commuter_f',
  // ART-S3: Admin Margin (SFO act-break admin; was reusing overfit_admin)
  'admin_margin',
  // ART-S5: Act 3 cast and the cameo backlog (docs/ART_CATALOG_RAIN.md §4)
  'tess', 'sensei_cmp', 'kaiming', 'cameo_dario', 'cameo_sam', 'cameo_demis', 'cameo_arthur', 'cameo_satya',
  'cameo_jensen', 'cameo_mark',
  // sprite overhaul (Dec 2026): townspeople bodies so no two NPCs on one screen share a silhouette
  'mover', 'grandma', 'angler', 'elder_b', 'woman_b', 'woman_c', 'woman_d', 'woman_e', 'man_b', 'man_c',
  'man_d', 'man_e', 'jogger', 'girl_b', 'girl_c', 'boy_b', 'boy_c', 'techie_b', 'techie_f', 'intern',
  'stealth', 'jacket', 'coach',
  // ART-S6: the Summit (Victory Road trainer classes, League attendants; docs/ART_CATALOG_SUMMIT.md §4)
  'climber', 'astronomer', 'veteran_m', 'veteran_f', 'attendant_f', 'attendant_m']

/** Gym badge ids (systems/badges.ts): ui/badge_<id> 16×16, ui/badge_<id>_big 32×32. */
export const BADGE_IDS = ['gradient', 'likelihood', 'embedding', 'normal', 'chain', 'wave', 'attention', 'merge']
const BADGE_FALLBACK = ['#c04444', '#3f6cc0', '#2c9458', '#2a9490', '#788494', '#7050c0', '#e07028', '#e06c98']

/**
 * Item icons drawn by ART: public/assets/game/ui/item_<id>.png (16x16 or 24x24). Found at build
 * time so only existing files are requested; ui/itemIcons.ts draws procedural ones otherwise.
 */
export const ITEM_ICON_IDS: string[] = Object.keys(import.meta.glob('../../public/assets/game/ui/item_*.png', { query: '?url', import: 'default', eager: true }))
  .map((p) => p.split('/').pop()!.replace(/^item_/, '').replace(/\.png$/, ''))

/** ART-S6: the twelve labs with a Pause Protocol key (ui/pause_key_<lab>, interior pause_pedestal_<lab>[_lit]). */
export const PAUSE_LAB_IDS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai',
  'meta', 'microsoft', 'alibaba']

export const TYPE_IDS = ['anthropic', 'openai', 'google', 'zhipu', 'deepseek', 'mistral', 'moonshot', 'cohere', 'xai', 'meta', 'microsoft', 'alibaba', 'classic', 'glitch']

const P = COLORS
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`

function frameFallback(paper: number[], frame: number[]) {
  return (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = hex(frame[0])
    rr(c, 0, 0, w, h)
    c.fillStyle = hex(frame[2])
    rr(c, 1, 1, w - 2, h - 2)
    c.fillStyle = hex(frame[1])
    rr(c, 2, 2, w - 4, h - 4)
    c.fillStyle = hex(paper[0])
    rr(c, 3, 3, w - 6, h - 6)
    c.fillStyle = hex(paper[2])
    c.fillRect(4, 4, w - 8, h - 8)
  }
}

/** Pixel "rounded" rect: corners clipped by 1px. */
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  c.fillRect(x + 1, y, w - 2, h)
  c.fillRect(x, y + 1, w, h - 2)
}

function pixels(rows: string[], colors: Record<string, string>) {
  return (c: CanvasRenderingContext2D) => {
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (colors[ch]) {
        c.fillStyle = colors[ch]
        c.fillRect(x, y, 1, 1)
      }
    }))
  }
}

export function imageManifest(): ImageAsset[] {
  const list: ImageAsset[] = []
  for (const id of CHAR_IDS) list.push({ key: `chars/${id}`, w: 48, h: 96, fw: 16, fh: 24 })
  list.push({ key: 'chars/player_run', w: 48, h: 96, fw: 16, fh: 24 })
  list.push(
    {
      key: 'fx/emote_exclaim', w: 16, h: 16,
      fallback: pixels([
        '................', '..#########.....', '.#ooooooooo#....', '.#ooooxxoooo#...', '.#oooxxxxooo#...',
        '.#oooxxxxooo#...', '.#ooooxxoooo#...', '.#ooooxxoooo#...', '.#oooooooooo#...', '.#ooooxxoooo#...',
        '..#oooooooo#....', '...####o###.....', '.......#o#......', '........##......', '................', '................',
      ].map((r) => r.slice(0, 16)), { '#': hex(P.outline), o: '#fcfaf0', x: hex(P.red) }),
    },
    { key: 'fx/grass_rustle', w: 64, h: 16, fw: 16, fh: 16 },
    {
      key: 'fx/grass_overlay', w: 16, h: 16,
      fallback: (c) => {
        c.fillStyle = '#35894c'
        for (let x = 0; x < 16; x += 2) c.fillRect(x, 9 + ((x / 2) % 2), 2, 7)
        c.fillStyle = '#79c860'
        for (let x = 1; x < 16; x += 4) c.fillRect(x, 10, 1, 2)
      },
    },
    {
      key: 'fx/item_ball', w: 16, h: 16,
      fallback: pixels([
        '', '', '', '', '.....######', '....#oooooo#', '...#ooxxoooo#', '...#oxxooooo#', '...##########',
        '...#ccccccccc#', '...#ccccccccc#', '....#ccccccc#', '.....#######',
      ].map((r) => r.padEnd(16, '.')), { '#': hex(P.outline), o: '#9078dc', x: '#bca8f0', c: '#fcfaf0' }),
    },
    {
      key: 'fx/shadow', w: 16, h: 8,
      fallback: (c) => {
        c.fillStyle = 'rgba(40,34,46,0.35)'
        c.fillRect(3, 2, 10, 4)
        c.fillRect(2, 3, 12, 2)
      },
    },
    { key: 'fx/orb_throw', w: 64, h: 16, fw: 16, fh: 16 },
    { key: 'fx/orb_big', w: 128, h: 32, frames: 'strip4' },
    { key: 'fx/truck', w: 48, h: 40 },
    { key: 'fx/satchel', w: 16, h: 16 },
    // vehicles for spawnProp set pieces (Caltrain crossing; the stage 3 SFO plane and bay ferry)
    { key: 'fx/train', w: 192, h: 36 },
    { key: 'fx/plane', w: 158, h: 74 },
    { key: 'fx/ferry', w: 112, h: 48 },
    // ART-S3: Proxy's expressive poses (frames row-major: 0-1 sleep, 2-3 head tilt, 4-5 polish up,
    // 6-7 stare up + tail flick, 8-9 polish left, 10-11 polish right; tools/art/sprites/mascot_poses.py),
    // the wide-body freighter for the SFO taxi-out, and the bay gull (0 perched, 1-2 flying)
    { key: 'chars/proxy_poses', w: 64, h: 72, fw: 16, fh: 24 },
    { key: 'fx/freighter_closed', w: 174, h: 85 },
    { key: 'fx/freighter_open', w: 174, h: 85 },
    { key: 'fx/gull', w: 48, h: 16, fw: 16, fh: 16 },
    { key: 'battle/bg_grass', w: 240, h: 112 },
    { key: 'battle/platform_enemy', w: 128, h: 32 },
    { key: 'battle/platform_player', w: 128, h: 32 },
    { key: 'battle/trainer_back', w: 256, h: 64, fw: 64, fh: 64 },
    { key: 'battle/prof_front', w: 64, h: 96 },
    { key: 'battle/player_front', w: 64, h: 96 },
    { key: 'battle/trainer_m_front', w: 64, h: 64 },
    { key: 'battle/trainer_f_front', w: 64, h: 64 },
    { key: 'battle/rival_front', w: 64, h: 64 },
    { key: 'battle/yilong_front', w: 64, h: 64 },
    { key: 'battle/rumelhart_front', w: 64, h: 64 },
    { key: 'battle/shannon_front', w: 64, h: 64 },
    { key: 'battle/overfit_grunt_m_front', w: 64, h: 64 },
    { key: 'battle/overfit_grunt_f_front', w: 64, h: 64 },
    { key: 'battle/overfit_admin_front', w: 64, h: 64 },
    { key: 'battle/director_norm_front', w: 64, h: 64 },
    { key: 'battle/bg_gym', w: 240, h: 112 },
    { key: 'battle/bg_station', w: 240, h: 112 },
    { key: 'battle/bg_campus', w: 240, h: 112 },
    { key: 'battle/bg_library', w: 240, h: 112 },
    { key: 'battle/platform_enemy_gym', w: 128, h: 32 },
    { key: 'battle/platform_player_gym', w: 128, h: 32 },
    { key: 'battle/platform_enemy_station', w: 128, h: 32 },
    { key: 'battle/platform_player_station', w: 128, h: 32 },
    { key: 'battle/platform_enemy_campus', w: 128, h: 32 },
    { key: 'battle/platform_player_campus', w: 128, h: 32 },
    { key: 'battle/platform_enemy_library', w: 128, h: 32 },
    { key: 'battle/platform_player_library', w: 128, h: 32 },
    // ART-C3: portraits (64x64), battle backgrounds and their pads
    { key: 'battle/bengio_front', w: 64, h: 64 },
    { key: 'battle/ioffe_front', w: 64, h: 64 },
    { key: 'battle/hinton_front', w: 64, h: 64 },
    { key: 'battle/vandenoord_front', w: 64, h: 64 },
    { key: 'battle/vaswani_front', w: 64, h: 64 },
    { key: 'battle/sennrich_front', w: 64, h: 64 },
    { key: 'battle/radford_front', w: 64, h: 64 },
    { key: 'battle/howard_front', w: 64, h: 64 },
    { key: 'battle/li_front', w: 64, h: 64 },
    { key: 'battle/russell_front', w: 64, h: 64 },
    { key: 'battle/karpathy_front', w: 64, h: 64 },
    { key: 'battle/turing_front', w: 64, h: 64 },
    { key: 'battle/ace_m_front', w: 64, h: 64 },
    { key: 'battle/ace_f_front', w: 64, h: 64 },
    { key: 'battle/scholar_front', w: 64, h: 64 },
    { key: 'battle/engineer_front', w: 64, h: 64 },
    { key: 'battle/kid_scientist_front', w: 64, h: 64 },
    { key: 'battle/ninja_student_front', w: 64, h: 64 },
    { key: 'battle/hiker_front', w: 64, h: 64 },
    { key: 'battle/commuter_f_front', w: 64, h: 64 },
    { key: 'battle/commuter_m_front', w: 64, h: 64 },
    { key: 'battle/bg_league', w: 240, h: 112 },
    { key: 'battle/platform_enemy_league', w: 128, h: 32 },
    { key: 'battle/platform_player_league', w: 128, h: 32 },
    { key: 'battle/bg_leaderboard', w: 240, h: 112 },
    { key: 'battle/platform_enemy_leaderboard', w: 128, h: 32 },
    { key: 'battle/platform_player_leaderboard', w: 128, h: 32 },
    { key: 'battle/bg_snow', w: 240, h: 112 },
    { key: 'battle/platform_enemy_snow', w: 128, h: 32 },
    { key: 'battle/platform_player_snow', w: 128, h: 32 },
    { key: 'battle/bg_rain_city', w: 240, h: 112 },
    { key: 'battle/platform_enemy_rain_city', w: 128, h: 32 },
    { key: 'battle/platform_player_rain_city', w: 128, h: 32 },
    { key: 'battle/bg_datacentre', w: 240, h: 112 },
    { key: 'battle/platform_enemy_datacentre', w: 128, h: 32 },
    { key: 'battle/platform_player_datacentre', w: 128, h: 32 },
    { key: 'battle/bg_dojo', w: 240, h: 112 },
    { key: 'battle/platform_enemy_dojo', w: 128, h: 32 },
    { key: 'battle/platform_player_dojo', w: 128, h: 32 },
    { key: 'battle/bg_tower', w: 240, h: 112 },
    { key: 'battle/platform_enemy_tower', w: 128, h: 32 },
    { key: 'battle/platform_player_tower', w: 128, h: 32 },
    { key: 'battle/bg_water', w: 240, h: 112 },
    { key: 'battle/platform_enemy_water', w: 128, h: 32 },
    { key: 'battle/platform_player_water', w: 128, h: 32 },
    { key: 'ui/frame_dialog', w: 24, h: 24, fallback: frameFallback(P.paper, P.frame) },
    { key: 'ui/frame_menu', w: 24, h: 24, fallback: frameFallback(P.paper, P.frame) },
    { key: 'ui/frame_battle', w: 24, h: 24, fallback: frameFallback(P.paper, [0x283048, 0x6c54bc, 0x9078dc, 0xbca8f0]) },
    // sprite overhaul 2: slim speaker name plate (4px-corner 9-slice) and the party-row cursor
    { key: 'ui/frame_plate', w: 12, h: 12, fallback: frameFallback(P.paper, P.frame) },
    {
      key: 'ui/cursor_party', w: 6, h: 7,
      fallback: pixels(['##....', '#o#...', '#oo#..', '#ooo#.', '#oo#..', '#o#...', '##....'],
        { '#': hex(P.accent[0]), o: hex(P.accent[1]) }),
    },
    { key: 'ui/hud_enemy', w: 104, h: 32 },
    { key: 'ui/hud_player', w: 104, h: 40 },
    {
      key: 'ui/cursor', w: 8, h: 8,
      fallback: pixels(['#.......', '##......', '#o#.....', '#oo#....', '#o#.....', '##......', '#.......', '........'],
        { '#': hex(P.text), o: hex(P.text) }),
    },
    {
      key: 'ui/arrow_down', w: 8, h: 8,
      fallback: pixels(['........', '#######.', '#ooooo#.', '.#ooo#..', '..#o#...', '...#....', '........', '........'],
        { '#': hex(P.accent[0]), o: hex(P.accent[1]) }),
    },
    { key: 'ui/title_bg', w: 240, h: 160 },
    { key: 'ui/title_logo', w: 160, h: 64 },
    { key: 'ui/orb_slots', w: 64, h: 8 },
    { key: 'ui/starter_select_bg', w: 240, h: 160 },
    // PromptDex + Model Storage (docs/ART_CATALOG_SPRITES.md "PromptDex and Model Storage")
    { key: 'ui/dex_bg', w: 240, h: 160 },
    { key: 'ui/storage_bg', w: 240, h: 160 },
    { key: 'ui/slot', w: 20, h: 20 },
    { key: 'ui/slot_sel', w: 20, h: 20 },
  )
  // Emote bubbles drawn by ART (procedural versions in makeProceduralTextures are the fallback;
  // a missing file is simply skipped there, so no placeholder is registered for these).
  for (const e of ['question', 'heart', 'dots', 'music']) list.push({ key: `fx/emote_${e}`, w: 16, h: 16, optional: true })
  for (const t of TYPE_IDS) list.push({ key: `ui/type_${t}`, w: 32, h: 12 })
  // ART-S6: the finale's interface tampering, the Probe, the labs' Pause keys, the credits, Summit fx
  // (docs/ART_CATALOG_SUMMIT.md §5). Optional: a missing file is skipped, never a magenta box.
  list.push(
    { key: 'ui/glitch_overlay', w: 960, h: 160, fw: 240, fh: 160, optional: true },
    { key: 'ui/glitch_tiles', w: 64, h: 16, fw: 16, fh: 16, optional: true },
    { key: 'ui/hud_enemy_fake', w: 124, h: 32, optional: true },
    { key: 'ui/hud_player_fake', w: 124, h: 44, optional: true },
    { key: 'ui/probe_frame', w: 240, h: 160, optional: true },
    { key: 'ui/probe_plate', w: 48, h: 12, optional: true },
    { key: 'ui/pause_keyhole', w: 16, h: 16, optional: true },
    { key: 'ui/pause_keyhole_lit', w: 16, h: 16, optional: true },
    { key: 'ui/credits_bg', w: 240, h: 160, optional: true },
    { key: 'fx/cave_boulder_grey', w: 16, h: 18, optional: true },
    { key: 'fx/cave_boulder_ore', w: 16, h: 18, optional: true },
    { key: 'fx/cave_boulder_crystal', w: 16, h: 18, optional: true },
    { key: 'fx/cablecar', w: 32, h: 32, optional: true },
  )
  for (const lab of PAUSE_LAB_IDS) list.push({ key: `ui/pause_key_${lab}`, w: 16, h: 16, optional: true })
  for (const id of ITEM_ICON_IDS) list.push({ key: `ui/item_${id}`, w: 16, h: 16, optional: true })
  // Gym badges (tools/ui/badges.py); procedural disc fallback keyed by colour
  BADGE_IDS.forEach((id, i) => {
    for (const n of [16, 32]) {
      list.push({
        key: `ui/badge_${id}${n === 32 ? '_big' : ''}`, w: n, h: n,
        fallback: (c) => {
          const col = BADGE_FALLBACK[i]
          c.fillStyle = hex(P.outline)
          c.beginPath(); c.arc(n / 2, n / 2, n / 2 - 0.5, 0, Math.PI * 2); c.fill()
          c.fillStyle = col
          c.beginPath(); c.arc(n / 2, n / 2, n / 2 - 1.5, 0, Math.PI * 2); c.fill()
          c.fillStyle = '#fcfaf0'
          c.fillRect(n / 2 - n / 8, n / 2 - n / 8, n / 4, n / 4)
        },
      })
    }
  })
  for (const id of allSpeciesIds()) {
    const skip = !MON_SPRITE_IDS.has(id)
    list.push({ key: `mons/${id}_front`, w: 64, h: 64, skip })
    list.push({ key: `mons/${id}_back`, w: 64, h: 64, skip })
    list.push({ key: `mons/${id}_icon`, w: 32, h: 16, frames: 'auto2', skip })
    // 20x20 whole-creature mini for the party menu (tools/art/sprites/minis.py)
    list.push({ key: `mons/${id}_face`, w: 20, h: 20, skip })
  }
  return list
}

/** URL for a texture key: 'chars/x' → assets/game/sprites/chars/x.png, 'ui/x' → assets/game/ui/x.png. */
export function assetUrl(key: string): string {
  const top = key.split('/')[0]
  const dir = top === 'ui' ? '' : 'sprites/'
  return `${ASSET_ROOT}${dir}${key}.png`
}

const placeholders = new Set<string>()

/** True if the texture was generated because the file was missing. */
export function isPlaceholder(key: string): boolean {
  return placeholders.has(key)
}

/** Queue every manifest asset (and fonts) on a scene's loader. */
export function queueAssets(load: Phaser.Loader.LoaderPlugin): ImageAsset[] {
  const list = imageManifest()
  for (const a of list) if (!a.skip) load.image(a.key, assetUrl(a.key))
  load.bitmapFont(FONT.dialog, `${ASSET_ROOT}fonts/dialog.png`, `${ASSET_ROOT}fonts/dialog.xml`)
  load.bitmapFont(FONT.mini, `${ASSET_ROOT}fonts/mini.png`, `${ASSET_ROOT}fonts/mini.xml`)
  return list
}

/** After loading: create placeholders for missing files and cut sprite sheets. */
export function finalizeAssets(textures: Phaser.Textures.TextureManager, list: ImageAsset[]): void {
  const missing: string[] = []
  for (const a of list) {
    if (!textures.exists(a.key)) {
      if (a.optional) continue
      missing.push(a.key)
      makePlaceholder(textures, a.key, a.w, a.h, a.fallback, a.fw, a.fh)
      if (!a.fallback) placeholders.add(a.key)
    }
    cutFrames(textures, a)
  }
  if (missing.length) console.info(`[assets] ${missing.length} missing, using placeholders:`, missing.join(', '))
}

export function makePlaceholder(
  textures: Phaser.Textures.TextureManager, key: string, w: number, h: number,
  draw?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, fw?: number, fh?: number,
): void {
  const tex = textures.createCanvas(key, w, h)
  if (!tex) return
  const c = tex.getContext()
  if (draw) {
    draw(c, w, h)
  } else {
    const cw = fw ?? w
    const ch = fh ?? h
    for (let y = 0; y < h; y += ch) {
      for (let x = 0; x < w; x += cw) {
        c.fillStyle = 'rgba(255,0,255,0.28)'
        c.fillRect(x, y, cw, ch)
        c.fillStyle = '#ff00ff'
        c.fillRect(x, y, cw, 1)
        c.fillRect(x, y + ch - 1, cw, 1)
        c.fillRect(x, y, 1, ch)
        c.fillRect(x + cw - 1, y, 1, ch)
        // tiny "eyes" so a facing direction is visible on character placeholders
        if (cw === 16 && ch === 24) {
          const row = Math.floor(y / ch)
          c.fillStyle = '#28222e'
          const ex = row === 2 ? 4 : row === 3 ? 9 : 6
          if (row !== 1) {
            c.fillRect(x + ex, y + 10, 1, 2)
            c.fillRect(x + ex + (row >= 2 ? 2 : 3), y + 10, 1, 2)
          }
        }
      }
    }
  }
  tex.refresh()
}

function cutFrames(textures: Phaser.Textures.TextureManager, a: ImageAsset): void {
  const tex = textures.get(a.key)
  const src = tex.getSourceImage() as { width: number; height: number }
  const W = src.width
  const H = src.height
  if (a.frames === 'strip4') {
    const horiz = W >= H
    const fw = horiz ? Math.floor(W / 4) : W
    const fh = horiz ? H : Math.floor(H / 4)
    for (let i = 0; i < 4; i++) tex.add(i, 0, horiz ? i * fw : 0, horiz ? 0 : i * fh, fw, fh)
    return
  }
  if (a.frames === 'auto2') {
    if (W >= H * 2) {
      tex.add(0, 0, 0, 0, H, H)
      tex.add(1, 0, H, 0, H, H)
    } else if (H >= W * 2) {
      tex.add(0, 0, 0, 0, W, W)
      tex.add(1, 0, 0, W, W, W)
    } else {
      tex.add(0, 0, 0, 0, W, H)
      tex.add(1, 0, 0, 0, W, H)
    }
    return
  }
  if (!a.fw || !a.fh) return
  const cols = Math.max(1, Math.floor(W / a.fw))
  const rows = Math.max(1, Math.floor(H / a.fh))
  let i = 0
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tex.add(i++, 0, c * a.fw, r * a.fh, a.fw, a.fh)
}

/** Ensure a texture exists (lazy placeholder for dynamic keys like an unknown species). */
export function ensureTexture(scene: Phaser.Scene, key: string, w = 64, h = 64): string {
  if (!scene.textures.exists(key)) {
    const icon = key.endsWith('_icon')
    makePlaceholder(scene.textures, key, icon ? 32 : w, icon ? 16 : h)
    if (icon) cutFrames(scene.textures, { key, w: 32, h: 16, frames: 'auto2' })
    placeholders.add(key)
  }
  return key
}

/** Procedural textures that have no file in the art contract (extra emotes, white pixel). */
export function makeProceduralTextures(textures: Phaser.Textures.TextureManager): void {
  const bubble = [
    '................',
    '..##########....',
    '.#oooooooooo#...',
    '.#oooooooooo#...',
    '.#oooooooooo#...',
    '.#oooooooooo#...',
    '.#oooooooooo#...',
    '.#oooooooooo#...',
    '.#oooooooooo#...',
    '.#oooooooooo#...',
    '..####oo####....',
    '.....#oo#.......',
    '......##........',
    '................',
    '................',
    '................',
  ]
  const glyphs: Record<string, { rows: string[]; color: string }> = {
    question: { rows: ['..xxx...', '.x...x..', '.....x..', '....x...', '...x....', '........', '...x....'], color: '#3c64c8' },
    heart: { rows: ['........', '.xx.xx..', 'xxxxxxx.', 'xxxxxxx.', '.xxxxx..', '..xxx...', '...x....'], color: '#e06c98' },
    dots: { rows: ['........', '........', '........', '........', '........', '........', 'x.x.x...'], color: '#383840' },
    note: { rows: ['...xxx..', '...x.x..', '...x....', '...x....', '.xxx....', 'xxxx....', '.xx.....'], color: '#2c9458' },
  }
  // ART ships the music-note bubble as fx/emote_music; the engine's emote kind is 'note'.
  if (textures.exists('fx/emote_music') && !textures.exists('fx/emote_note')) {
    const src = textures.get('fx/emote_music').getSourceImage() as HTMLImageElement
    textures.addImage('fx/emote_note', src)
  }
  for (const [name, g] of Object.entries(glyphs)) {
    const key = `fx/emote_${name}`
    if (textures.exists(key)) continue
    makePlaceholder(textures, key, 16, 16, (c) => {
      bubble.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '#') c.fillStyle = '#28222e'
        else if (ch === 'o') c.fillStyle = '#fcfaf0'
        else return
        c.fillRect(x, y, 1, 1)
      }))
      c.fillStyle = g.color
      g.rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === 'x') c.fillRect(3 + x, 2 + y, 1, 1)
      }))
    })
  }
}
