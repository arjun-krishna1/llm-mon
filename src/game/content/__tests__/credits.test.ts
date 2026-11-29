// The end-card credit roll and the parody disclaimer: every line fits the 240 px screen in the dialog
// font (EndCardScene centres each line; a wider one is clipped at both edges, STAGE3_CRITIQUE BUG-6),
// and every character exists in the font. The disclaimer must be on the end card.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CREDITS, DISCLAIMER } from '../credits'

const d = JSON.parse(readFileSync(resolve(__dirname, '../../../../public/assets/game/fonts/dialog.json'), 'utf8'))
const adv = new Map<string, number>()
for (const c of d.chars) adv.set(c.char, c.xadvance)
const kern = new Map<string, number>()
for (const k of d.kernings ?? []) kern.set(`${k.first},${k.second}`, k.amount)
function measure(s: string): number {
  let w = 0
  let prev = -1
  for (const ch of s) {
    const a = adv.get(ch)
    if (a === undefined) continue
    const code = ch.codePointAt(0) ?? 0
    w += a + (prev >= 0 ? (kern.get(`${prev},${code}`) ?? 0) : 0)
    prev = code
  }
  return s.length ? w - 1 : 0
}

describe('end-card credits', () => {
  it('every line fits the screen with a margin', () => {
    for (const l of [...CREDITS, ...DISCLAIMER]) expect(measure(l), l).toBeLessThanOrEqual(224)
  })
  it('every character is in the dialog font', () => {
    for (const l of [...CREDITS, ...DISCLAIMER]) for (const ch of l) expect(adv.has(ch), `${JSON.stringify(ch)} in "${l}"`).toBe(true)
  })
  it('carries the parody disclaimer, and credits the rival plainly', () => {
    expect(CREDITS.join(' ')).toContain(DISCLAIMER.join(' '))
    expect(DISCLAIMER.join(' ')).toMatch(/fan-made parody.*did not take part in or endorse.*Villains and their company are fictional/)
    expect(CREDITS.join(' ')).not.toMatch(/one of those faces/)
  })
})
