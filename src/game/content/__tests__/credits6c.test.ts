// The final credits fit the 240 px screen in the dialog font, carry the parody / real-people disclaimer and the note
// that the Pause Protocol's cast is fictional, and include every act's roll.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CREDITS_FINAL, FINAL_CARD } from '../credits6c'
import { DISCLAIMER } from '../credits'

const d = JSON.parse(readFileSync(resolve(__dirname, '../../../../public/assets/game/fonts/dialog.json'), 'utf8'))
const adv = new Map<string, number>(d.chars.map((c: { char: string; xadvance: number }) => [c.char, c.xadvance]))
const width = (s: string) => [...s].reduce((a, ch) => a + (adv.get(ch) ?? 0), 0) - 1

describe('final credits', () => {
  it('every line fits and uses glyphs the font has', () => {
    for (const l of [...CREDITS_FINAL, FINAL_CARD.title, FINAL_CARD.subtitle, FINAL_CARD.continued]) {
      expect(width(l), l).toBeLessThanOrEqual(232)
      for (const ch of l) expect(adv.has(ch), `${l}: ${ch}`).toBe(true)
    }
  })
  it('carries the disclaimer and the real-people note', () => {
    const at = CREDITS_FINAL.indexOf(DISCLAIMER[0])
    expect(at).toBeGreaterThan(0)
    expect(CREDITS_FINAL.slice(at, at + DISCLAIMER.length)).toEqual(DISCLAIMER)
    expect(CREDITS_FINAL).toContain('A NOTE ON REAL PEOPLE')
    expect(CREDITS_FINAL.join(' ')).toMatch(/Scorewell and Proxy are fictional/)
  })
  it('runs the whole game in story order, once each', () => {
    const acts = ['ACT 1: THE PENINSULA', 'ACT 2: ONTARIO', 'ACT 3: THE NORTHWEST', 'ACT 4: THE SUMMIT'].map((h) => CREDITS_FINAL.indexOf(h))
    expect(acts.every((i) => i >= 0)).toBe(true)
    expect([...acts].sort((a, b) => a - b)).toEqual(acts)
    expect(CREDITS_FINAL.filter((l) => l === 'NEXT')).toEqual([])
    expect(CREDITS_FINAL.filter((l) => l === 'MUSIC').length).toBe(1)
  })
})
