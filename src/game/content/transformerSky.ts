// The Transformer, the cover legendary (Stage 7, CONTENT-S7A): above Seattle, at the top of the Needle, once all Three
// Ancestors have been met (LeNet, AlexNet and the Mark I: fought or caught). Maps `pg_needle_stair`, `pg_needle_top`
// (tools/maps/postgame.py); the roof door is on the observation deck (`sea_needle`). Flags: FLAGS.md (Stage 7a).
//
// A short climb (the service stair, a window washer, the wind), then the glass floor at the top: the sky under your feet.
// It comes down out of the rain with four heads, each looking somewhere different. Its arena rule is soft attention
// (`query_key`): each head asks for a lab; every LLMMON of yours still standing is a key, scored by how many heads ask for
// what it is; the scores become weights that sum to 100% (bars on the panel). Its hit lands on your LLMMON on the field by
// its share (x0.25 at none of it, up to x1.05 at all of it), and the rest of the mix spills onto your bench. Read the bars;
// switch to the LLMMON it barely looks at. Catchable (catch rate 8); knocked out, it climbs back into the cloud. The first
// meeting starts when you reach the middle of the glass; later ones ask first ("Step closer?").

import { def, line, say, type S } from './util'
import { eggLine } from './eggs'
import { params } from '../params'
import { rollEncounter, wildRequest } from '../adapters/monInfo'
import { ENCOUNTER_TABLES } from '../data/encounters'
import { registerMusicAlias } from '../systems/music'

registerMusicAlias('needle_ascent', ['seattle'])
registerMusicAlias('needle_top', ['legend_alexnet', 'seattle'])
registerMusicAlias('legend_transformer', ['battle_legend'])

export const ND = { met: 'transformer_met', caught: 'transformer_caught', beaten: 'transformer_beaten', climbed: 'nd_climbed', washer: 'nd_washer' } as const
const BATTLE = {
  background: 'seattle_rain', music: 'legend_transformer', introText: 'The Transformer comes down out of the cloud!',
  arena: ENCOUNTER_TABLES.pg_transformer?.arena,
}
/** The Three Ancestors have all been met (fought or caught). */
export const ancestorsMet = (s: S): boolean => s.flag('lenet_met') && s.flag('alexnet_met') && s.flag('mk1_met')

// ---------------------------------------------------------------- the observation deck's roof door
def('nd.roof_door', async (s) => {
  if (!s.flag('main_story_done')) return say(s, 'A plain door: ROOF. STAFF ONLY.', 'It is locked.')
  if (!ancestorsMet(s)) {
    const n = ['lenet_met', 'alexnet_met', 'mk1_met'].filter((f) => s.flag(f)).length
    return say(s, 'A plain door: ROOF. STAFF ONLY. A newer sign under it:', '“CLOSED IN BAD WEATHER.” Through the crack, wind and rain.',
      n ? `The deck guide’s note on the door: “The old ones first. ${n} of 3.”` : 'Someone has scratched three little marks beside the handle.\fOne for each of the old ones, maybe.')
  }
  await say(s, 'The roof door is unlocked. Cold air pours down the stairwell.', 'From very far above: something like wind, and something like voices.')
  if (!(await s.yesNo('Climb up?'))) return
  await s.warp('pg_needle_stair', 'entrance', 'up')
})

// ---------------------------------------------------------------- the service stair
def('nd.stair_enter', async (s) => {
  if (s.flag(ND.climbed)) return
  s.setFlag(ND.climbed)
  await say(s, 'A steel stair, round and round the core of the tower.', 'The wind hums in the cables. Somewhere above, it is raining hard.')
})
def('nd.stair_window', (s) => eggLine(s, 'nd_window', [
  ['Seattle, far below. The ferry is a white dot on the Sound.'],
  ['The cloud is right outside the glass, close enough to touch.', 'Something in it is lit from inside.'],
]))
def('nd.stair_sign', (s) => say(s, 'SERVICE STAIR. STEPS TO THE TOP: 832.', 'Someone has crossed it out and written: “MORE THAN YOU THINK.”'))
def('nd.stair_boxes', (s) => say(s, 'Crates of glass panels, spares for the floor at the top.', 'FRAGILE. THIS WAY UP. DO NOT LOOK DOWN.'))
def('nd.washer', async (s) => {
  if (s.flag(ND.washer)) {
    return eggLine(s, 'nd_washer_more', [
      ['Window Washer: It comes down when the rain’s heavy.', 'Watch its heads, not the whole of it. Each one wants\fsomething. Don’t give it what it’s looking for.'],
      ['Window Washer: Four heads, and every one looking\fsomewhere else. Makes my job look easy.'],
    ])
  }
  s.setFlag(ND.washer)
  await line(s, 'Window Washer', 'You’re going up? In this?', 'I do the glass at the top. Some nights there’s something up\fthere I don’t clean around. I just come back down.')
  await line(s, 'Window Washer', 'It looks at everything at once. Every head asks for\fsomething different, and finds it in whoever’s in front of it.',
    'Mostly it looks at whoever matches what it’s asking for.\fGive it someone it barely sees. That’s all I’ve got.')
  await s.healParty()
  await line(s, 'Window Washer', 'Here. Have a sit and a cup from my flask first.', 'Your team looks better for it. Go on, then.')
})

// ---------------------------------------------------------------- the top
def('nd.top_early', (s) => {
  // the map rains (its own `weather`); once the Transformer is caught the sky over Seattle stays clear
  if (s.flag(ND.caught)) s.setWeather('')
})
def('nd.top_enter', async (s) => {
  if (s.flag(ND.caught)) return say(s, 'The glass floor. The sky is clear now, all the way down.')
  if (s.flag('nd_top_seen')) return
  s.setFlag('nd_top_seen')
  await say(s, 'The top of the Needle: a ring of glass, and a glass floor.', 'Under your feet, through the rain: the whole city,\fa long way down.')
})
def('nd.top_bench', (s) => say(s, 'A bench for the view. It’s wet.'))
def('nd.top_scope', (s) => eggLine(s, 'nd_scope', [
  ['A coin telescope. Through it: the Attention Gym’s glass roof,\fwhere you won your seventh badge.'],
  ['Through the telescope: the ferry, the lake, Redmond.', 'Every place you’ve been, all at once. Very attentive.'],
]))

// the middle of the glass, once it has been met: ask first
def('nd.top_glass', async (s) => {
  if (s.flag(ND.caught)) return say(s, 'The glass floor. Clear sky all the way down.')
  if (!s.flag(ND.met)) return say(s, 'The middle of the glass floor. The cloud hangs very low here.')
  await say(s, 'The cloud hangs low over the middle of the glass.', 'Something in it is paying attention.')
  if (!(await s.yesNo('Step closer?'))) return
  await meet(s)
})

def('nd.top_approach', (s) => meet(s))
async function meet(s: S): Promise<void> {
  if (s.flag(ND.caught)) return
  if (!s.state.party.some((m) => m.hp > 0)) return say(s, 'Your team is too worn out to face anything up here.')
  s.lock()
  try {
    s.stopMusic(600)
    const again = s.flag(ND.met)
    if (!again) {
      await say(s, 'The rain stops. Not slowly: all at once,\fas if every drop was told to look somewhere else.')
      await s.shake(500, 1)
      await say(s, 'The cloud above the glass opens like an eye.')
    } else await say(s, 'The cloud over the glass parts again.')
    s.playMusic('legend_transformer')
    s.spawnProp('nd_transformer', 'mons/transformer_front', 7, -2, { w: 4, h: 4, solid: false, depth: 'over' })
    const me = s.pos('player')
    if (me) await s.cameraPan(9 - me.x, 3 - me.y, params.fast ? 10 : 600)
    await s.moveProp('nd_transformer', { x: 7, y: 1 }, params.fast ? 10 : 1800)
    s.setWeather('')
    if (!again) {
      s.setFlag(ND.met)
      await say(s, 'A white sky-dragon with four long necks, every head turned\fa different way. Between its wings runs a road of light.',
        'One head looks at you. Another at your LLMMON. Another\fat the city. It is paying attention to all of it at once.')
      await say(s, 'Each head carries a little rune, like a question.', 'It weighs every one of your team against them, and\fspends most of its attention where they match.')
    }
    await s.wait(params.fast ? 10 : 400)
    await s.cameraReset(params.fast ? 10 : 400)
    const mon = rollEncounter('pg_transformer')
    const req = mon ? wildRequest(mon, mon.level, BATTLE) : wildRequest('transformer', 68, BATTLE)
    const res = await s.startBattle(req)
    s.despawnProp('nd_transformer')
    if (res.outcome === 'lose') return
    if (res.outcome === 'caught') {
      s.setFlag(ND.caught)
      await say(s, 'The road of light between its wings folds into the orb.', 'The sky over Seattle is clear for the first time all year.')
    } else if (res.outcome === 'win') {
      s.setFlag(ND.beaten, Number(s.getFlag(ND.beaten) ?? 0) + 1)
      await say(s, 'The Transformer climbs back into the cloud, every head\fstill looking somewhere else.', 'The rain starts again. It will be back.')
      s.setWeather(null)
    } else {
      await say(s, 'The Transformer rises back into the cloud.')
      s.setWeather(null)
    }
    if (!s.flag(ND.caught) && !again) await s.move('player', 'down')
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
}
