// The Embedding Gym's rooms must be solvable, the wrong moves must really be wrong, and the numbers
// the rooms show must come from the models (embeddings.ts / gym3.ts), with the floor layout
// mirrored from tools/maps/paloalto.py.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  AT_MAX, AT_MIN, CAPACITIES, DEV, DEV_BAR, EMBED_MAP, HALL_TOKENS, KIND, LAYER_CARDS, LAYER_START, NEXT_IS_VOWEL, SLOTS, TEST, TRAIN, UNSEEN,
  alike, answer, bestSingleNeuron, checkHall, fires, layerScore, predictions, questions, score, slotsOf, type Cell,
} from '../embeddings'

describe('room 1: the embedding hall', () => {
  it('the board shows I only once, and alike tokens share slots', () => {
    const seenI = SLOTS.flatMap((s) => s.words).filter((w) => w.includes('I'))
    expect(seenI).toEqual(['BIT'])
    expect(alike('A', 'O')).toBe(true)
    expect(alike('B', 'H')).toBe(true)
    expect(alike('A', 'B')).toBe(false)
    expect(alike('I', 'A')).toBe(true) // through B_T only
    expect(slotsOf('I')).toEqual(['B_T'])
  })

  it('clean clusters with I by the vowels solve it', () => {
    const pos: Record<string, Cell> = { A: { x: 2, y: 4 }, O: { x: 3, y: 4 }, U: { x: 2, y: 5 }, I: { x: 3, y: 5 }, B: { x: 7, y: 4 }, H: { x: 8, y: 4 }, P: { x: 8, y: 5 } }
    const c = checkHall(pos)
    expect(c.clean && c.grouped && c.solved).toBe(true)
    expect(c.predicted).toBe('vowel')
    const words = predictions(c.unseenNear)
    expect(words).toContain('HIT')
    expect(words).toContain('PIT')
    for (const w of words) expect(SLOTS.flatMap((s) => s.words)).not.toContain(w)
  })

  it('wrong placements are caught', () => {
    const iWrong = checkHall({ A: { x: 2, y: 4 }, O: { x: 3, y: 4 }, U: { x: 2, y: 5 }, I: { x: 9, y: 5 }, B: { x: 7, y: 4 }, H: { x: 8, y: 4 }, P: { x: 8, y: 5 } })
    expect(iWrong.solved).toBe(false)
    expect(iWrong.predicted).toBe('consonant')
    const touching = checkHall({ A: { x: 2, y: 4 }, O: { x: 3, y: 4 }, U: { x: 2, y: 5 }, I: { x: 3, y: 5 }, B: { x: 4, y: 4 }, H: { x: 5, y: 4 }, P: { x: 5, y: 5 } })
    expect(touching.clean).toBe(false)
    expect(touching.mood.O).toBe('clash')
    const split = checkHall({ A: { x: 2, y: 4 }, O: { x: 3, y: 4 }, U: { x: 2, y: 8 }, I: { x: 3, y: 8 }, B: { x: 7, y: 4 }, H: { x: 8, y: 4 }, P: { x: 8, y: 5 } })
    expect(split.clean).toBe(true)
    expect(split.grouped).toBe(false)
    expect(split.solved).toBe(false)
  })

  it('the map starts unsolved; ids match', () => {
    const src = readFileSync(resolve(__dirname, '../../../../tools/maps/paloalto.py'), 'utf8')
    const m = /HALL_START = \{([^}]*)\}/.exec(src)
    expect(m).toBeTruthy()
    const pos: Record<string, Cell> = {}
    for (const e of m![1].matchAll(/'(\w)': \((\d+), (\d+)\)/g)) pos[e[1]] = { x: Number(e[2]), y: Number(e[3]) }
    expect(Object.keys(pos).sort()).toEqual([...HALL_TOKENS].sort())
    expect(checkHall(pos).solved).toBe(false)
    expect(KIND[UNSEEN]).toBe('vowel')
  })
})

describe('room 2: the hidden layer', () => {
  it('starts lazy; one neuron tops out at 7', () => {
    expect(layerScore(LAYER_START)).toBe(5)
    expect(bestSingleNeuron()).toBeLessThan(LAYER_CARDS)
    expect(bestSingleNeuron()).toBe(7)
  })
  it('two lines fence off the middle: 8 of 8', () => {
    const sol = [{ dir: 2, at: -2 }, { dir: 6, at: -3 }]
    expect(layerScore(sol)).toBe(LAYER_CARDS)
    for (const t of Object.keys(EMBED_MAP)) expect(fires(sol[0], EMBED_MAP[t]) && fires(sol[1], EMBED_MAP[t])).toBe(NEXT_IS_VOWEL[t])
  })
  it('a full score is reachable from the start with the levers (turns and slides) alone', () => {
    let found = false
    for (let d1 = 0; d1 < 8 && !found; d1++) for (let a1 = AT_MIN; a1 <= AT_MAX && !found; a1++)
      for (let d2 = 0; d2 < 8 && !found; d2++) for (let a2 = AT_MIN; a2 <= AT_MAX; a2++) if (layerScore([{ dir: d1, at: a1 }, { dir: d2, at: a2 }]) === LAYER_CARDS) { found = true; break }
    expect(found).toBe(true)
  })
})

describe('room 3: TRAIN / DEV / TEST', () => {
  it('the three sets do not overlap', () => {
    const all = [...TRAIN, ...DEV, ...TEST]
    expect(new Set(all).size).toBe(all.length)
  })
  it('only MEDIUM clears the DEV bar', () => {
    const r = Object.fromEntries(CAPACITIES.map((c) => [c, { train: score(c, TRAIN).pct, dev: score(c, DEV).pct, test: score(c, TEST).pct }]))
    expect(r.huge.train).toBe(100)
    expect(r.huge.dev).toBeLessThan(DEV_BAR - 15)
    expect(r.small.train).toBeLessThan(65)
    expect(r.small.dev).toBeLessThan(65)
    expect(r.medium.train).toBeGreaterThanOrEqual(80)
    expect(r.medium.dev).toBeGreaterThanOrEqual(DEV_BAR)
    expect(r.medium.test).toBeGreaterThanOrEqual(DEV_BAR)
    expect(r.huge.test).toBeLessThan(r.medium.test)
    // the best TRAIN score is the worst pick
    expect(r.huge.train).toBeGreaterThan(r.medium.train)
  })
  it('HUGE is perfect on every training question because it remembers them', () => {
    for (const q of questions(TRAIN)) expect(answer('huge', q)).toBe('aeiouy'.includes(q.name[q.i]))
  })
})
