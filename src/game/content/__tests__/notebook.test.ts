// Every Notebook page must fit the paper exactly as NotebookScreen lays it out:
// sentences wrapped at 172 px of the dialog font, 6 ruled lines in all; the title
// clear of the page number; credit + source on one mini-font line each, uncut.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUILD_PAGES, SAFETY_PAGES } from '../notebookPages'

interface Font { adv: Map<string, number>; kern: Map<string, number> }
function font(name: string): Font {
  const d = JSON.parse(readFileSync(resolve(__dirname, `../../../../public/assets/game/fonts/${name}.json`), 'utf8'))
  const adv = new Map<string, number>()
  for (const c of d.chars) adv.set(c.char, c.xadvance)
  const kern = new Map<string, number>()
  for (const k of d.kernings ?? []) kern.set(`${k.first},${k.second}`, k.amount)
  return { adv, kern }
}
const DIALOG = font('dialog')
const MINI = font('mini')

function measure(f: Font, s: string): number {
  let w = 0
  let prev = -1
  for (const ch of s) {
    const a = f.adv.get(ch)
    if (a === undefined) continue
    const code = ch.codePointAt(0) ?? 0
    w += a + (prev >= 0 ? (f.kern.get(`${prev},${code}`) ?? 0) : 0)
    prev = code
  }
  return s.length ? w - 1 : 0
}
function wrap(f: Font, s: string, max: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of s.split(' ')) {
    const cand = line ? `${line} ${word}` : word
    if (measure(f, cand) <= max || !line) line = cand
    else { out.push(line); line = word }
  }
  out.push(line)
  return out
}
const APOS = String.fromCharCode(39)
const mini = (t: string) => t.replace(/&/g, '+').replace(/,/g, '').replace(/[\u201c\u201d"]/g, APOS).replace(/[\u2013\u2014]/g, '-').toUpperCase()

describe('notebook pages', () => {
  const all = [...BUILD_PAGES, ...SAFETY_PAGES]
  it('has thirteen BUILD pages, SAFETY pages 1..N, unique ids', () => {
    expect(BUILD_PAGES.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) // CONTENT-S6B: the League's four and the Champion's; CONTENT-S7A: the Mark I, Turing
    expect(SAFETY_PAGES.length).toBeGreaterThanOrEqual(15)
    expect(SAFETY_PAGES.map((p) => p.order)).toEqual(SAFETY_PAGES.map((_, i) => i + 1))
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length)
  })
  for (const p of all) {
    it(`${p.id} fits`, () => {
      expect(p.lines.length).toBe(3)
      const lines = p.lines.flatMap((s) => wrap(DIALOG, s, 172))
      expect(lines.length, lines.join(' | ')).toBeLessThanOrEqual(6)
      for (const ch of p.lines.join('') + p.title) expect(DIALOG.adv.has(ch), `glyph ${ch}`).toBe(true)
      expect(measure(DIALOG, p.title), p.title).toBeLessThanOrEqual(140)
      for (const [k, v] of [['CREDIT', p.credit], ['SOURCE', p.source]] as const) {
        expect(v, k).toBeTruthy()
        const s = mini(`${k}: ${v}`)
        for (const ch of s) expect(MINI.adv.has(ch), `mini glyph ${ch} in ${s}`).toBe(true)
        expect(measure(MINI, s), s).toBeLessThanOrEqual(172)
      }
    })
  }
})
