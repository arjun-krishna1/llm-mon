// The Act 3 end card's credits fit the 240 px screen in the dialog font (like credits.test.ts for Act 1),
// and end with the same parody / real-people disclaimer.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CREDITS_ACT3 } from '../credits5c'
import { DISCLAIMER } from '../credits'

const d = JSON.parse(readFileSync(resolve(__dirname, '../../../../public/assets/game/fonts/dialog.json'), 'utf8'))
const adv = new Map<string, number>(d.chars.map((c: { char: string; xadvance: number }) => [c.char, c.xadvance]))
const width = (s: string) => [...s].reduce((a, ch) => a + (adv.get(ch) ?? 0), 0) - 1

describe('Act 3 credits', () => {
  it('every line fits and uses glyphs the font has', () => {
    for (const l of CREDITS_ACT3) {
      expect(width(l), l).toBeLessThanOrEqual(232)
      for (const ch of l) expect(adv.has(ch), `${l}: ${ch}`).toBe(true)
    }
  })
  it('carries the disclaimer', () => {
    const at = CREDITS_ACT3.indexOf(DISCLAIMER[0])
    expect(at).toBeGreaterThan(0)
    expect(CREDITS_ACT3.slice(at, at + DISCLAIMER.length)).toEqual(DISCLAIMER)
  })
})
