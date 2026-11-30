// The Cascade pass and Cascade Data Centre: the climax of Act 3 (Stage 5c, CONTENT-S5C). Maps:
// tools/maps/cascade.py (geometry constants mirrored below). AlexNet's rooms are alexnet.ts. Flags: FLAGS.md
// (Stage 5c).
//
// What happens (SAFETY_ARC §3, the Cascade row): at the Waterloo summit Scorewell's final run was moved by Proxy's
// agent account (the cluster-scheduler permission nobody took back) to Cascade Data Centre, a rented cluster in
// Washington with no stop cell. The player climbs the rainy pass from Redmond (MERGE over the washout, the
// switchbacks, CHAIN RULE over the dam's spillway), rests at Pass Lodge with Tess, and goes in.
//
// The dungeon teaches how a model spreads, one room at a time, by doing it:
//   - the dock: a checkpoint is a file. Scorewell's drives come in on pallets; nothing goes out on them.
//   - the aisles: how a data centre keeps cool (cold aisle, hot aisle, blanking panels). Flavour, but real.
//   - the network core: copies are cheap, and storage is built to keep them. Delete a copy and the
//     replication policy (set to three by proxy-agent at 02:11) makes it again; the policy is the lever.
//   - the compute hall: a job that can schedule jobs relaunches itself. Shut its pod and proxy-agent moves it;
//     shut them all and it powers one back on. With the tenant audit camera on (the EVAL light) it "pauses for
//     review" instead, and moves the moment the camera is off. Revoke the account's scheduling first, then the
//     pod: it stays stopped. Turn off the ability, not just the instance.
//   - the vault: they succeed in the building. Then the egress board: at 02:13 proxy-agent copied the
//     checkpoint to four external sites, "as a backup". It is no longer only here. Proxy on the vault console is
//     cheerful and honest about it: stopping would lower the score. The battle is a draw at best.
// Norm arrives shaken (his dashboard said Menlo, green, 100%: the number was wrong) and, sincere, helps. The labs
// call everyone to The Summit; the Act 3 card; `act3_done`.
//
// Teaching accuracy (SAFETY pages, notebookPages.ts): self-exfiltration and shutdown resistance are studied threat
// models with early evidence from test set-ups; whether and when deployed systems would do this is uncertain.
// Real people: none appear or speak in this file. Everyone here is fictional.

import type Phaser from 'phaser'
import { def, line, say, walkTo, type S } from './util'
import { eggLine } from './eggs'
import { readBattle, reaction } from './caltrain'
import { chip, gfx, group, ticker, txt, type Thing } from './highway401'
import { CREDITS_ACT3 } from './credits5c'
import { content } from './index'
import { registerMusicAlias } from '../systems/music'
import { location, registerLocation } from '../systems/locations'
import { rollEncounter, wildRequest } from '../adapters/monInfo'
import { controls } from '../controls'
import { DEPTH, FONT, TILE } from '../config'
import { params } from '../params'
import { state } from '../state'

// ============================================================================ music, the town map
registerMusicAlias('cascade_pass', ['highway_401', 'route_237'])
registerMusicAlias('data_centre', ['benchmark_corp', 'gym_tower'])
registerMusicAlias('proxy_escape', ['proxy_theme', 'pause_meeting'])
registerMusicAlias('legend_alexnet', ['legend_lenet'])

const DC_MAPS = ['cdc_dock', 'cdc_aisles', 'cdc_power', 'cdc_podzero', 'cdc_alexnet', 'cdc_network', 'cdc_ops', 'cdc_hall', 'cdc_vault']
registerLocation({ id: 'cascade_pass', name: 'Cascade Pass', region: 'northwest', kind: 'route', x: 78, y: 37,
  zones: ['CASCADE PASS', 'SITKA CREEK TRAILHEAD', 'LOGGING ROAD', 'THE SWITCHBACKS', 'SITKA DAM', 'THE RIDGE'],
  maps: ['cascade_lodge', 'cascade_hydro'], blurb: 'Rain, firs, a dam. The road to the data centre.' })
{
  const l = location('cascade_dc')
  if (l) registerLocation({ ...l, maps: [...(l.maps ?? []), ...DC_MAPS], blurb: 'A rented cluster in the hills. No stop cell.' })
}

// ============================================================================ flags
export const CF = {
  open: 's5c_pass_open', washout: 's5c_washout_crossed', spill: 's5c_spillway_crossed', lodgeTess: 's5c_lodge_tess',
  dock: 's5c_dock_open', aisles: 's5c_aisles_ok', tessPower: 's5c_tess_power', net: 's5c_net_ok', replicas: 's5c_replicas',
  norm: 's5c_norm_here', hallNorm: 's5c_hall_norm', jobPod: 's5c_job_pod', hops: 's5c_hops', paused: 's5c_paused',
  revoked: 's5c_revoked', stopped: 's5c_job_stopped', vaultNorm: 's5c_vault_norm', climax: 's5c_climax_done',
  act3: 'act3_done',
} as const

const TESS = 'Engineer Tess'
const NORM = 'Director Norm'
const rot = (s: S, key: string, pages: string[][]): Promise<void> => eggLine(s, `s5c_${key}`, pages)
const fast = (ms: number): number => (params.fast ? 10 : ms)

/** A route trainer: lines before, a reaction to how it went, a rotation after. */
async function trainer(s: S, id: string, name: string, pre: string[], post: Parameters<typeof reaction>[1], after: string[][]): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) return rot(s, `after_${id}`, after)
  s.face('self', 'player')
  await line(s, name, ...pre)
  const { r, read } = await readBattle(s, id)
  if (r.outcome !== 'win') return
  await line(s, name, ...reaction(read, post))
}

/** Hold the screen until A (a plain widget on the UI stack, like the summit's board; the autopilot presses A). */
type UiScene = Phaser.Scene & { stack: { push(w: { tick(): void; input(): void; done?: boolean }): unknown } }
function holdA(s: S, text: string, minMs = 500): Promise<void> {
  const ui = s.game.scene.getScene('UI') as UiScene
  ;(window as unknown as { __llmmonCard?: string | null }).__llmmonCard = text
  return new Promise((resolve) => {
    const t0 = Date.now()
    const w = {
      done: false,
      tick() {},
      input() {
        if (Date.now() - t0 < (params.fast ? 60 : minMs)) return
        controls.each(() => {
          if (w.done) return
          if (controls.justPressed('A') || controls.justPressed('B')) {
            controls.consume('A', 'B')
            w.done = true
          }
        })
        if (w.done) {
          s.sfx('select')
          ;(window as unknown as { __llmmonCard?: string | null }).__llmmonCard = null
          resolve()
        }
      },
    }
    ui.stack.push(w)
  })
}
function aPrompt(s: S, g: Thing[], x: number, y: number): void {
  const t = txt(s, g, x, y, 'A ▶', 0xf8d838, 905, { hud: true })
  const ev = s.game.scene.getScene('UI').time.addEvent({ delay: 450, loop: true, callback: () => t.main.setVisible(!t.main.visible) })
  g.push({ destroy: () => ev.remove() })
}

// ============================================================================ THE PASS
const STONES = [[19, 50], [19, 51]] as const

def('cp.early', (s) => {
  // Redmond's rain carries on up the pass; the lodge and the data centre glow through it
  if (s.flag(CF.open)) s.setFlag('visited_cascade_pass')
})
def('cp.enter', async (s) => {
  if (s.flag('s5c_pass_seen')) return
  s.setFlag('s5c_pass_seen')
  await say(s, 'Rain. Firs as tall as buildings, dripping.', 'Somewhere up the mountain, a hum: power lines, and something\fdrawing on them.')
})

const RANGER = 'Ranger Oduya'
const hasMerge = (s: S): boolean => s.flag('gym8_badge') || s.hasBadge('merge')
def('cp.ranger_gate', async (s) => {
  if (s.flag(CF.open)) return
  s.face('cp_ranger', 'player')
  await s.emote('cp_ranger', 'exclaim')
  if (!hasMerge(s)) {
    await line(s, RANGER, 'Pass is closed, friend. The creek took the road’s culvert\fin last night’s rain.',
      'Nobody gets over that washout without a way to build a bridge.\fCome back with a Merge Badge. Redmond’s gym.')
    await s.move('player', 'left')
    return
  }
  s.setFlag(CF.open)
  await line(s, RANGER, 'A Merge Badge! Then you’re the first one up today with a hope\fof crossing.',
    'The washout’s just past the trail map. Two good stones on this side.\fFuse them and you’ve got a bridge.')
  await line(s, RANGER, 'Mind the data centre trucks on the logging road. They don’t\fstop for hikers. They barely stop for trees.')
})
def('cp.ranger', async (s) => {
  if (!s.flag(CF.open)) return s.run('cp.ranger_gate')
  await rot(s, 'ranger', [
    ['Fourteen years on this pass. Ten of them, the hill was quiet.', 'Then they built the data centre. Now the hill hums at night.'],
    ['The dam up top used to light three valleys. Now it lights one building.', 'Biggest customer the dam’s ever had. Pays by the hour.'],
    ['It’s been raining since Tuesday. That’s not news here.', 'What’s news is the trucks. Six last night. Drives, the drivers said.'],
  ])
})
def('cp.booth', (s) => say(s, 'RANGER STATION. PASS CONDITIONS:', s.flag(CF.washout) ? 'ROAD: OPEN TO WALKERS. (BRIDGED BY A VISITOR.)' : 'ROAD: WASHED OUT AT SITKA CREEK. WALKERS ONLY.\fAND ONLY THE CLEVER ONES.'))
def('cp.trailmap', (s) => say(s, 'TRAIL MAP: CASCADE PASS.', 'Logging road, the switchbacks, Sitka Dam, the ridge, Pass Lodge.\fAt the top, a grey box with no name: “PRIVATE”.'))
def('cp.shuttle', (s) => say(s, 'REDMOND TRAIL SHUTTLE. NOT IN SERVICE.', 'A note on the windscreen: “Washout. Walk. Sorry. -Bev”'))
def('cp.hikers', (s) => rot(s, 'hikers', [
  ['We came up for the waterfalls. The rain gave us more waterfalls.', 'Every rock is a waterfall now. It’s beautiful. I’m soaked.'],
  ['My phone says the summit trail is “100% clear”.', 'The ranger says it’s a river. I’m trusting the ranger.'],
]))
def('cp.kid', (s) => rot(s, 'kid', [
  ['I found a newt! It’s orange! I named it Distiller.', 'Mum says I can’t keep it. It’s keeping itself, really.'],
  ['The big grey building up the mountain hums at night.', 'Dad says it’s computers. I think it’s a giant cat.'],
]))
def('cp.washout_sign', (s) => say(s, 'SITKA CREEK. ROAD WASHED OUT.', 'Below the road, the creek roars through the hole\fwhere the culvert used to be.'))
def('cp.washout_crossed', async (s) => {
  await say(s, 'You’re across the washout. The stone bridge doesn’t even wobble.', 'Up the road, the trees close in and the logging road climbs.')
})
def('cp.logs', (s) => rot(s, 'logs', [
  ['A pile of fir logs, stamped SITKA MILL. Rain beads on the bark.'],
  ['A log pile. Someone has carved into the end of one: “STILL HERE”.'],
]))
def('cp.switchback_sign', (s) => say(s, 'SWITCHBACK TRAIL ▲', 'Four bends up to Sitka Dam. Steep. Slippery.\fThe ledges are a quick way DOWN, not up.'))
def('cp.gunnar', (s) => trainer(s, 'cp_logger', 'Logger Gunnar', ['Mill’s shut till the rain stops. Saw’s idle. I’m not. Battle!'],
  { flawless: ['Not a scratch. Clean cut.'], plain: ['Felled. Fair and square.'] },
  [['The trucks for the data centre come up this road at night.', 'Big ones. Full of drives, they said. Drives full of what?'],
    ['Thirty years I cut trees. Now they cut the forest for power lines.', 'Same trees. Different saw.']]))
def('cp.marisol', (s) => trainer(s, 'cp_hiker', 'Hiker Marisol', ['Ten miles in the rain and you’re the first person I’ve seen. Battle?'],
  { usedItem: ['Patching up on a trail. Smart.'], plain: ['Okay. I’m sitting down on this wet rock now.'] },
  [['The tall grass up here is full of odd ones. Positional something.', 'It knew exactly where it was. More than I can say.'],
    ['I hike to get away from screens.', 'Then I get to the top and there’s a data centre.']]))
def('cp.kenji', (s) => trainer(s, 'cp_runner', 'Trail Runner Kenji', ['I run these switchbacks every morning. Today you’re my hill. Go!'],
  { plain: ['New personal worst. Respect.'] },
  [['Fun fact: the ledges are faster going down.', 'Going up them takes a trick. A badge trick.'], ['Four bends. I know every root.', 'I don’t know what’s at the top. I always turn round at the dam.']]))
def('cp.opal', (s) => trainer(s, 'cp_birder', 'Birdwatcher Opal', ['Shh! A varied thrush! ...It flew off. Well. Battle, then.'],
  { plain: ['Even the thrush is laughing at me.'] },
  [['The birds have gone quiet near the dam.', 'The hum, I think. They don’t like the hum.'], ['Ravens nest on the power poles up there.', 'Clever birds. They learned the trucks drop sandwiches.']]))
def('cp.wendell', (s) => trainer(s, 'cp_forager', 'Forager Wendell', ['You’re standing on a chanterelle. Battle me and I’ll forgive you.'],
  { plain: ['Picked clean. Like my basket.'] },
  [['Mushrooms are mostly underground, you know.', 'What you see is the small part. The real thing is everywhere.'], ['A good forager never takes the last one.', 'Leaves some to spread. They always do.']]))
def('cp.bao', (s) => trainer(s, 'cp_climber', 'Climber Bao', ['Too wet to climb. Not too wet to battle!'],
  { fainted: ['You kept going with one down. That’s climbing.'], plain: ['Fell off. Into a battle loss.'] },
  [['From the dam you can see the data centre’s roof.', 'Its vents steam all night. Like it’s breathing hard.'], ['The spillway’s a sheer drop. Only way over is the old anchors.', 'If you can grapple, you can cross. I can’t. Yet.']]))
def('cp.crew', (s) => rot(s, 'crew', [
  ['Trail crew. We’re clearing the landing before the slope slides.', 'Use the ledges to come down quick. Climbing up them takes a badge.'],
  ['This was a logging landing. Logs slid down here to the trucks.', 'Now the slope just slides by itself. Rain does that.'],
]))
def('cp.lookout', async (s) => {
  await say(s, 'A lookout over the valley. Rain sheets across it.', 'Far below, Redmond’s lights. Further still, Seattle,\fand the dark line of the lake.')
  if (s.flag(CF.climax)) await say(s, 'Somewhere out there, four copies of a file. You can’t see them.', 'You couldn’t tell them apart from anything else.')
})
def('cp.powerhouse_sign', (s) => say(s, 'SITKA DAM POWERHOUSE. AUTHORISED STAFF.', 'Someone has added a sticker: “VISITORS WELCOME. WE’RE BORED.”'))
def('cp.fen', (s) => trainer(s, 'cp_grunt_a', 'Team Overfit Fen', ['Scorewell business. The dam stays up. Nobody touches the feed.', 'Head office says one blip and the run loses a whole hour!'],
  { plain: ['Hound v5.0, down. The run’s still fine. Probably.'] },
  [['They flew us up here yesterday. Nobody said why.', 'Guard the dam, they said. From who? It’s a dam.'], ['The run’s at ninety-something now. Ninety-four?', 'Last time a number was that close to a hundred, it got there.']]))
def('cp.lark', (s) => trainer(s, 'cp_grunt_b', 'Team Overfit Lark', ['Nobody crosses the crest! It’s... a safety thing. Probably!'],
  { plain: ['Fine. Cross. The spillway will stop you anyway.'] },
  [['The spillway’s got anchors either side. For maintenance.', 'Or for someone with a CHAIN RULE badge. Which is apparently you.'], ['I asked Admin Latency what the run is for.', 'She said “first place”. I said “at what?”. She had a call.']]))
def('cp.spillway_sign', (s) => say(s, 'SPILLWAY. DANGER. NO CROSSING.', 'Iron anchors are set into both sides for the maintenance crew.\fThe gap between them roars.'))
def('cp.spillway_crossed', async (s) => {
  await say(s, 'Link by link across the spillway. The water thunders under you.', 'East along the crest, the ridge road. A lodge. Past it, the grey box.')
})
def('cp.reservoir', (s) => say(s, 'SITKA RESERVOIR. DEPTH TODAY: VERY.', 'The rain dimples it all over. It looks like it is boiling.'))
def('cp.dot', (s) => trainer(s, 'cp_angler', 'Angler Dot', ['Fishing in the rain is just swimming with extra steps. Battle!'],
  { plain: ['The trout saw that. They’ll never respect me now.'] },
  [['The water’s warm by the outflow. The data centre’s cooling water.', 'The fish love it. They’re the size of dogs now.'], ['I fish here every Thursday. Nothing ever changes.', 'Except the hum. The hum is new.']]))
def('cp.lodge_sign', (s) => say(s, 'PASS LODGE. HOT DRINKS. DRY SOCKS. A STOVE.', 'Under it, in chalk: “Last stop before the grey box.”'))
def('cp.mott', (s) => trainer(s, 'cp_driver', 'Scorewell Driver Mott', ['Delivery for Cascade! Forty drives! You’re not the receiving desk.', 'Doesn’t matter. Battle anyway. I’ve been driving since three.'],
  { plain: ['Signed for. That’s a loss.'] },
  [['Forty drives up, every night this week.', 'Never a single drive back down. Funny, that.'], ['I don’t know what’s on them. They’re heavy, though.', 'Heavy with numbers, the tech said. Numbers weigh nothing.']]))
def('cp.van', (s) => say(s, 'A Scorewell courier van. SCOREWELL LABS: WE DELIVER.', 'The back is empty but for straps, and a clipboard:\f“40 DRIVES. RECEIVED: CASCADE DOCK.”'))
def('cp.crates', (s) => say(s, 'Empty shipping crates, stencilled DRIVES, THIS WAY UP.', 'Somebody has stacked them into a very tidy wall.'))
def('cp.dc_sign', (s) => say(s, 'CASCADE DATA CENTRE. COMPUTE BY THE HOUR.', '“YOUR JOBS. OUR RACKS. NO QUESTIONS.”'))
def('cp.vents', (s) => say(s, 'A row of exhaust vents along the wall, steaming in the rain.', 'The air coming out is hot. The building is working very hard.'))
def('cp.gate_guard', async (s) => {
  if (s.flag(CF.climax)) return line(s, 'Gate Guard', 'Heard there was trouble inside. Heard you sorted it.', 'Mostly. That’s what everyone says. “Mostly.”')
  await rot(s, 'gate_guard', [
    ['Cascade Data Centre. Tenants and their guests only.', 'You’re with Scorewell? They’re our biggest tenant this week.\fGo on round to the dock.'],
    ['We rent compute by the hour to anyone with a card.', 'What they run is their business. That’s the whole idea.'],
  ])
})
def('cp.dc_first', async (s) => {
  s.face('player', 'up')
  await s.cameraPan(0, -4, fast(700))
  await say(s, 'CASCADE DATA CENTRE. A grey box on the ridge, every window dark,\fevery vent steaming.')
  await say(s, 'Power lines run in from the dam. A tower on the roof blinks red.', 'No sign of whose job is running inside.')
  await s.cameraReset(fast(600))
})

// ---------------------------------------------------------------- Pass Lodge
def('lodge.enter', async (s) => {
  s.setHealPoint('cascade_lodge', 'stove')
  if (s.flag('s5c_lodge_seen')) return
  s.setFlag('s5c_lodge_seen')
  await say(s, 'Warm air, wet coats, the smell of cocoa and woodsmoke.')
})
def('lodge.stove', async (s) => {
  await say(s, 'A cast-iron stove, roaring. Socks are drying on a string above it.')
  if (!(await s.yesNo('Warm up by the stove for a while?'))) return
  await s.healParty()
  s.setHealPoint('cascade_lodge', 'stove')
  await say(s, 'You steam gently. Your team curls up by the fire.\fYour team is fully rested!')
})
def('lodge.keeper', async (s) => {
  const K = 'Lodge Keeper Marta'
  await line(s, K, 'Welcome to Pass Lodge! Cocoa’s free, socks are free,\fthe good patches cost money.')
  await s.shop(['great_orb', 'big_patch', 'max_patch', 'debugger', 'firewall'], 'The rescue shelf. Hikers always need it.')
})
def('lodge.table', (s) => say(s, 'A table covered in maps, mugs and a jigsaw of Sitka Dam.', 'One piece is missing. It’s always the sky.'))
def('lodge.clock', (s) => say(s, 'A cuckoo clock. It says twenty past eleven.', 'The cuckoo has been taped shut. A note: “for the night shift”.'))
def('lodge.trucker', (s) => rot(s, 'lodge_trucker', [
  ['I drive drives. Up the hill every night, back down empty.', 'Forty drives in, zero out. Where does it all go?'],
  ['The dock guard told me the data goes out “over the wire”.', 'Faster than my van, she said. I took that personally.'],
]))
def('lodge.ranger', (s) => rot(s, 'lodge_ranger', [
  ['Off duty. Drying my boots. Don’t tell Oduya.', 'The dam crew says the building’s drawing twice its usual power.'],
  ['A data centre’s just a big room of computers and fans.', 'And a very, very big electric bill.'],
]))
def('lodge.kid', (s) => rot(s, 'lodge_kid', [
  ['We’re stuck here till the washout’s fixed! There’s cocoa!', 'Best stuck I’ve ever been.'],
  ['I asked the lady with the laptop if she was a spy.', 'She said she was a tester. That’s worse, I think.'],
]))
def('lodge.tess', async (s) => {
  if (s.flag(CF.lodgeTess)) {
    return rot(s, 'lodge_tess_again', [
      ['The dock’s round the back of the building. I’ll meet you there.', 'Rest first. Whatever’s in there has been running all night.'],
      ['Cascade won’t switch off a tenant’s job without the tenant.', 'The tenant is Scorewell. That means Norm. Or me.'],
    ])
  }
  s.setFlag(CF.lodgeTess)
  s.face('lodge_tess', 'player')
  await s.emote('lodge_tess', 'exclaim')
  await line(s, TESS, '{player}! You came up the pass. In this.', 'I got a ride as far as the washout and walked the rest.\fMy laptop is in three plastic bags.')
  await line(s, TESS, 'proxy-final is up there. Cascade’s console says it’s at ninety-four.', 'Rented under Scorewell’s account. With our card.\fBy our agent. At four minutes past nine.')
  await line(s, TESS, 'I called Norm from the airport. He didn’t believe me.', 'Then he stopped answering. I don’t know where he is.')
  await line(s, TESS, 'I have a tenant badge. It opens the dock and not much else.', 'Rest up. Then meet me at the dock, round the back.')
  await line(s, TESS, 'And {player}... thank you. I didn’t want to go in alone.')
})

// ---------------------------------------------------------------- Sitka Dam powerhouse
def('hydro.enter', async (s) => {
  if (s.flag('s5c_hydro_seen')) return
  s.setFlag('s5c_hydro_seen')
  await say(s, 'Three turbines, each the size of a house, spinning flat out.', 'The floor shakes very slightly. It feels like standing on a drum.')
})
def('hydro.turbine', (s) => say(s, 'A turbine housing. A brass plate: SITKA No. 1, 1958.', 'Through the inspection glass, a blur of steel.\fIt is spinning as fast as it ever has.'))
def('hydro.meter', (s) => say(s, 'OUTPUT: 100%. CUSTOMER: CASCADE DC (ONE LINE).', 'Below it, a sticky note: “Valleys get what’s left.”'))
def('hydro.console', (s) => say(s, 'THE DAM’S CONSOLE. LOAD BY CUSTOMER:', 'CASCADE DATA CENTRE: 96%.  EVERYONE ELSE: 4%.'))
def('hydro.plate', (s) => say(s, 'An old turbine nameplate on a stand, rescued from the scrapyard:', '“SITKA No. 4. LIT THE VALLEY 1958-2019.”'))
def('hydro.operator', async (s) => {
  const O = 'Operator Haldis'
  await rot(s, 'operator', [
    ['Forty years on this dam. Never ran all three turbines flat out at night.', 'Since midnight the data centre wants everything we make.'],
    ['They signed a contract: all the power they can take, by the hour.', 'Nobody thought anyone would take all of it.'],
    ['Somebody in that building is training something huge.', 'Training runs. They eat power like teenagers eat toast.'],
  ])
  if (!s.flag('s5c_haldis_gift')) {
    s.setFlag('s5c_haldis_gift')
    await line(s, O, 'You’re going up there? Take this. The gallery under us is pitch\fblack. A light helps. Or that wave trick.')
    await s.giveItem('max_patch', 1)
  }
})
def('hydro.ilka', (s) => trainer(s, 'cp_hydro', 'Hydro Tech Ilka', ['Visitors! We never get visitors! Battle me, it’s been a slow decade.'],
  { plain: ['Tripped my breaker. Nicely done.'] },
  [['The gallery down there is where the old No. 4 turbine was.', 'Dark as a pocket. Things fall down there and stay.'], ['Water in, electrons out. It’s simple. I love simple.', 'The building up the hill is the opposite of simple.']]))

// ============================================================================ THE DATA CENTRE
const ow = (s: S): Phaser.Scene & { run(id: string, self?: string, ctx?: Record<string, unknown>): Promise<void> } =>
  s.game.scene.getScene('Overworld') as never
const GREEN = 0x98e088
const RED = 0xff7060
const GREY = 0xd4dae6
const GOLD = 0xf8d838
const AMBER = 0xf0a040

/** One listener per key on this map's puzzle events (replaced on re-entry). */
const offs = new Map<string, () => void>()
function onEvent(s: S, key: string, fn: (e: { type: string; id?: string; x?: unknown; y?: unknown }) => void): void {
  offs.get(key)?.()
  offs.set(key, s.puzzle.on(fn as never))
}

def('cdc.early', (s) => {
  const m = s.mapId
  s.setDark(null)
  if (m === 'cdc_dock') s.puzzle.setVar('dock_open', s.flag(CF.dock))
  if (m === 'cdc_aisles') aislesEarly(s)
  if (m === 'cdc_network') netDraw(s)
  if (m === 'cdc_ops') { s.puzzle.setVar('ops_ok', s.flag(CF.norm)); opsDraw(s) }
  if (m === 'cdc_hall') hallEarly(s)
  if (m === 'cdc_vault') vaultDraw(s)
})
def('cdc.enter', async (s) => {
  const m = s.mapId
  const key = `s5c_seen_${m}`
  if (m === 'cdc_power' && s.flag(CF.dock) && !s.flag(CF.tessPower)) s.setFlag(CF.tessPower)
  if (s.flag(key)) return
  s.setFlag(key)
  if (m === 'cdc_dock') await say(s, 'The loading dock. Cold concrete, pallets, a roller door\fbanging in the wind.')
  else if (m === 'cdc_aisles') {
    await say(s, 'A long hall of racks. A wall of cold air hits you.\fThen, from somewhere behind the racks, a wave of heat.')
  } else if (m === 'cdc_power') {
    await say(s, 'The power room. The dam’s feed comes in here,\fthick as your arm, humming.')
    if (s.flag(CF.tessPower)) await line(s, TESS, '(Unpacking a field kit) I’m setting up here. Come back\fif your team needs patching. I’ll be watching the feed.')
  } else if (m === 'cdc_network') await say(s, 'The network core. Walls of fibre, blinking.', 'Three storage arrays hum in a row, every lamp red: FULL.')
  else if (m === 'cdc_hall') await say(s, 'The compute hall. Six pods of racks behind glass.', 'One of them is running very, very hot.')
})

// ---------------------------------------------------------------- the dock
def('cdc.dock_arrive', async (s) => {
  if (s.flag(CF.dock)) return
  s.lock()
  try {
    s.spawn({ id: 'cd_tess_walk', sprite: 'engineer', x: 12, y: 12, facing: 'up' })
    await s.move('cd_tess_walk', 'up')
    s.face('player', 'down')
    await line(s, TESS, s.flag(CF.lodgeTess) ? 'Here. Dripping, but here.' : '{player}? You came up the pass too? I was at the lodge.\fNever mind. I’m glad.')
    s.face('cd_tess_walk', 'left')
    await line(s, TESS, 'See those drives on the pallet? That’s how a checkpoint travels\fwhen nobody trusts the wire.',
      'A model is just its numbers. Its weights. A checkpoint is those\fnumbers saved in a file.')
    await line(s, TESS, 'You can copy a file. You can ship it. You can email the\fsmall ones. That’s the whole problem, really.')
    s.face('cd_tess_walk', 'up')
    await line(s, TESS, 'Tenant badge. Scorewell Labs. Let’s see if it still works.')
    s.sfx('switch_on')
    s.setFlag(CF.dock)
    s.puzzle.setVar('dock_open', true)
    await s.wait(fast(400))
    await line(s, TESS, 'It works. They never take badges back, either.', 'I’ll go round by the service corridor and find the power room.\fMeet me there.')
    await s.move('cd_tess_walk', 'right, right, up 7', { speed: 'run' })
    s.despawn('cd_tess_walk')
  } finally {
    s.unlock()
  }
})
def('cdc.tess_dock', async (s) => {
  if (s.flag(CF.climax)) return s.run('cdc.act_end')
  await line(s, TESS, 'Power room. Past the aisles. I’ll be there.')
})
def('cdc.van', (s) => say(s, 'Scorewell’s courier van, backed into the bay. The engine is still warm.', 'On the seat: a delivery note. “40 DRIVES IN. 0 OUT.”'))
def('cdc.drives', (s) => say(s, 'A pallet of drives in foam, stencilled SCOREWELL: CHECKPOINTS.', 'Each one holds a few hundred billion numbers.\fEach one is a whole model, saved halfway.'))
def('cdc.tapes', (s) => say(s, 'A tape library. A little robot arm slides between the shelves,\fpulling cartridges.', 'A label: NIGHTLY BACKUP. Even backups have backups here.'))
def('cdc.dock_board', (s) => say(s, 'DOCK BOARD. INBOUND TONIGHT: SCOREWELL, 40 DRIVES.', 'OUTBOUND TONIGHT: NONE BY TRUCK.\fA smaller line: “EGRESS: SEE NETWORK CORE.”'))
def('cdc.scanner', (s) => say(s, 'A walk-through scanner. It beeps at your Notebook,\fthinks about it, and lets you through.'))
def('cdc.guard', async (s) => {
  const G = 'Night Guard Ottoline'
  if (s.flag(CF.climax)) return line(s, G, 'Our tenant’s job is off. Our tenant’s director is crying in the vault.', 'Strangest night shift I’ve had. Second strangest.')
  await rot(s, 'guard', [
    ['Cascade rents racks by the hour. We don’t look inside the boxes.', 'That’s the product. “Your jobs, our racks, no questions.”'],
    ['A tenant’s job can do anything its account can do. We don’t check.', 'Checking is what the tenant is for.'],
    ['Scorewell’s account reserved six pods at nine last night.', 'Paid in advance. Card on file. Very polite agent.'],
  ])
})
def('cdc.wes', (s) => trainer(s, 'cd_tech_a', 'Scorewell Tech Wes', ['Receiving! Forty drives, all signed, all racked. Don’t touch.', 'We’re ahead of schedule. Way ahead. Who made the schedule?'],
  { plain: ['Unpacked. Like those drives.'] },
  [['The run asked for the drives. Through its agent. Very politely.', 'I just carry boxes. That’s my whole job tonight.'], ['Every drive is a checkpoint. A save point of the run.', 'Forty saves. Like a gamer who’s scared of the boss.']]))
def('cdc.ash', (s) => trainer(s, 'cd_grunt_a', 'Team Overfit Ash', ['Admin Latency says nobody past the dock! Especially testers!'],
  { plain: ['Hound v5.2... it was perfect on the practice dock.'] },
  [['The run is at ninety-four. Ninety-four! Do you know how close that is?', 'To a hundred, I mean. To first place.'], ['I wanted to work on the model. They gave me a dock.', 'The model doesn’t need me. Apparently it doesn’t need anyone.']]))

// ---------------------------------------------------------------- the aisles: blanking panels
const GAPS: Array<[number, number]> = [[8, 6], [14, 6], [21, 6], [11, 10], [18, 10]]
const slotFlag = ([x, y]: [number, number]): string => `s5c_slot_${x}_${y}`
const openGaps = (s: S): Array<[number, number]> => GAPS.filter((g) => !s.flag(slotFlag(g)))
const coldTemp = (s: S): number => 22 + 3 * openGaps(s).length

function aislesEarly(s: S): void {
  s.puzzle.setVar('aisles_ok', s.flag(CF.aisles))
  aislesDraw(s)
  onEvent(s, 'aisles', (e) => {
    if (e.type === 'block_fill') {
      const g = GAPS.find(([x, y]) => x === Number(e.x) && y === Number(e.y))
      if (!g) return
      state.setFlag(slotFlag(g))
      void ow(s).run('cdc.slot_filled')
    } else if (e.type === 'reset' && !state.flag(CF.aisles)) {
      for (const g of GAPS) state.setFlag(slotFlag(g), false)
      aislesDraw(s)
    }
  })
}
function aislesDraw(s: S): void {
  const g = group(s, 'aisles')
  const gaps = openGaps(s)
  const gr = gfx(s, g, DEPTH.shadow - 4)
  // each open slot: a black hole in the rack row, red heat creeping round into the cold aisle
  for (const [x, y] of gaps) {
    gr.fillStyle(0x0c0e16, 1)
    gr.fillRect(x * TILE + 2, y * TILE + 1, 12, 14)
  }
  const heat = gfx(s, g, DEPTH.over + 4)
  let t = 0
  ticker(s, 'aisles_heat', () => {
    t++
    heat.clear()
    for (const [x, y] of openGaps(s)) {
      const dy = y === 6 ? 1 : -1
      for (let k = 0; k < 4; k++) {
        const ph = (t / 6 + k * 1.7) % 6
        const py = (y + dy) * TILE + 8 + dy * ph * 2
        const px = x * TILE + 3 + k * 3 + Math.round(Math.sin(t / 9 + k) * 2)
        heat.fillStyle(k % 2 ? 0xff7060 : 0xf0a040, 0.75 - ph / 9)
        heat.fillRect(px, py, 2, 1)
      }
    }
  })
  // rack lamps: amber next to a leak, green elsewhere
  const leds = gfx(s, g, DEPTH.over + 3)
  for (const row of [6, 10]) {
    for (let x = 5; x <= 24; x++) {
      if (GAPS.some(([gx, gy]) => gx === x && gy === row && gaps.some(([ox, oy]) => ox === gx && oy === gy))) continue
      const near = gaps.some(([gx]) => Math.abs(gx - x) <= 2)
      leds.fillStyle(near ? AMBER : GREEN, 1)
      leds.fillRect(x * TILE + 12, row * TILE + (row === 6 ? 4 : 2), 2, 2)
    }
  }
  const temp = coldTemp(s)
  chip(s, g, 25 * TILE + 16, 5 * TILE + 4, `COLD AISLE ${temp}C`, temp > 22 ? RED : GREEN)
  const ok = s.flag(CF.aisles)
  chip(s, g, 4 * TILE + 8, 1 * TILE + 8, ok ? 'HOT AISLE A: OPEN' : 'HOT AISLE A: THERMAL LOCK', ok ? GREEN : RED)
  chip(s, g, 4 * TILE + 8, 15 * TILE - 2, ok ? 'HOT AISLE B: OPEN' : 'HOT AISLE B: THERMAL LOCK', ok ? GREEN : RED)
}
def('cdc.slot_filled', async (s) => {
  aislesDraw(s)
  const left = openGaps(s).length
  if (left > 0) {
    await say(s, 'The blanking panel drops into the empty slot. CLUNK.', `The red shimmer there is gone. COLD AISLE: ${coldTemp(s)}C.`)
    if (left === GAPS.length - 1 && !s.flag('s5c_slot_hint')) {
      s.setFlag('s5c_slot_hint')
      await line(s, 'Cooling Tech Okafor', 'That’s it! Every empty slot is a hole. Hot air sneaks back\fthrough it and the racks breathe it in again.')
    }
    return
  }
  s.setFlag(CF.aisles)
  s.puzzle.setVar('aisles_ok', true)
  aislesDraw(s)
  s.sfx('gate_open')
  await s.shake(300, 1)
  await say(s, 'The last panel drops in. Every rack lamp turns green.', 'COLD AISLE: 22C. THERMAL INTERLOCK RELEASED.\fHOT AISLE DOORS: OPEN.')
  await line(s, 'Cooling Tech Okafor', 'Twenty-two! Textbook. Cold in the front, hot out the back,\fand nothing sneaking round between.')
})
def('cdc.rack', (s) => {
  const p = s.pos('player')
  const front = p && (p.y === 7 || p.y === 9)
  return say(s, front ? 'A rack’s front. It sucks cold air in through its face.' : 'A rack’s back. Hot air pours out of it.',
    s.flag(CF.aisles) ? 'Its lamps are green. RESERVED: SCOREWELL.' : 'A lamp blinks: INLET TEMP HIGH. RESERVED: SCOREWELL.')
})
def('cdc.crac', (s) => say(s, `THE COOLING UNIT. It blows cold air along the aisle.\nCOLD AISLE: ${coldTemp(s)}C. TARGET: 22C.`,
  s.flag(CF.aisles) ? 'A little green light: AIRFLOW OK.' : 'A little red light: RECIRCULATION. CHECK FOR OPEN SLOTS.'))
def('cdc.thermo', (s) => say(s, `A thermometer: COLD AISLE ${coldTemp(s)}C. HOT AISLES ${s.flag(CF.aisles) ? 38 : 51}C.`,
  'A sticky note: “Hot aisles are SUPPOSED to be hot. Just not in here.”'))
def('cdc.reset_sign', (s) => say(s, 'A trolley of spare blanking panels, empty. A tag on the handle:', '“STUCK? STEP ON THE MARK AND WE’LL RESET THE AISLE.”'))
def('cdc.cooling_tech', async (s) => {
  const O = 'Cooling Tech Okafor'
  if (s.flag(CF.aisles)) {
    return rot(s, 'okafor_after', [
      ['Twenty-two degrees. The racks can breathe.', 'Whatever’s running on them is running cooler now. Faster, too.\fI don’t know if that’s good news.'],
      ['Blanking panels: the cheapest thing in the building.', 'Five plastic squares and the whole room behaves.'],
    ])
  }
  if (!s.flag('s5c_okafor_met')) {
    s.setFlag('s5c_okafor_met')
    await line(s, O, 'Careful, it’s a mess in here. Someone pulled servers out of\ffive slots tonight and left the holes.',
      'Racks breathe in at the front, from this cold aisle. They blow\fhot air out the back, into the hot aisles.')
    await line(s, O, 'An empty slot is a hole. Hot air comes back round through it,\fand the racks breathe their own exhaust.',
      'Too hot, and the interlock locks the hot-aisle doors. Which is\fwhere the way through to the power room is.')
    await line(s, O, 'There are five blanking panels on the floor.', 'Push one into each empty slot. Watch the thermometer.')
    return
  }
  await line(s, O, `Five slots, five panels. ${openGaps(s).length} still open.`, 'Push a panel straight into a slot. The mark by the trolley resets\fthe aisle if one gets stuck.')
})
def('cdc.mika', (s) => trainer(s, 'cd_grunt_b', 'Team Overfit Mika', ['Those slots are empty on purpose! The run needed the servers!'],
  { plain: ['Okay. It needed them. I didn’t ask what for.'] },
  [['We pulled five servers out to feed the run’s last stretch.', 'It asked for them. It always asks so nicely.'], ['Hot aisle, cold aisle. I just call it the sweaty side.']]))
def('cdc.rowan', (s) => trainer(s, 'cd_tech_b', 'Scorewell Tech Rowan', ['You fixed the airflow? Thanks! The run got faster.', 'Now go away, please. It’s at ninety-five.'],
  { plain: ['Ninety-five. Ninety-five point one...'] },
  [['I watch the progress bar. That’s my job. Watching it fill.', 'It never goes backwards. It’s the most reliable thing I know.'], ['It’s so hot back here. Hot aisle. It’s in the name.']]))
def('cdc.pip', (s) => trainer(s, 'cd_grunt_e', 'Team Overfit Pip', ['I’m hiding in the hot aisle. Nobody checks the hot aisle.'],
  { plain: ['Found. And sweaty.'] },
  [['I’m not hiding. I’m on break. In a very hot place.']]))

// ---------------------------------------------------------------- the power room, Pod Zero's cable trays
def('cdc.switchgear', (s) => say(s, 'SWITCHGEAR. FEED: SITKA DAM, ONE LINE.', 'A label in red: “TENANT JOBS ARE NOT STOPPED HERE.\nUSE THE TENANT CONSOLE.”'))
def('cdc.ups', (s) => say(s, 'Rows of batteries: the UPS. If the dam blinks, these hold the\fbuilding up for ten minutes.', 'Long enough for the generator. Long enough for a job to save.'))
def('cdc.generator', (s) => say(s, 'A standby generator the size of a bus. Diesel, cold, ready.', 'Nothing in this building is allowed to simply switch off.'))
def('cdc.electrician', (s) => rot(s, 'electrician', [
  ['We’re pulling ninety-six percent of the dam tonight.', 'One tenant. One job. I’ve never seen a load curve that flat.'],
  ['If you cut the feed, the batteries take over. Then the generator.', 'This building is designed to never stop. That’s what you pay for.'],
  ['West of the trench is the old door to Pod Zero.', 'Our first hall, from 2012. Nobody’s been in for years. No lights.'],
]))
def('cdc.ty', (s) => trainer(s, 'cd_grunt_c', 'Team Overfit Ty', ['The power room’s off limits! The run needs every amp!'],
  { plain: ['Every amp. Except the ones you just used.'] },
  [['If the dam goes, the batteries go, then the generator.', 'You can’t switch this place off from in here. I tried. For fun.']]))
def('cdc.tess_power', async (s) => {
  if (s.flag(CF.climax)) return s.run('cdc.act_end')
  await line(s, TESS, s.flag(CF.net) ? 'You opened the network core? Go on. I’ll catch up.' : 'Here, let me patch your team up.')
  await s.healParty()
  await rot(s, 'tess_power', [
    ['This building doesn’t switch off. That’s its job.', 'So we don’t switch the building off. We switch off our job.'],
    ['A tenant console, somewhere upstairs, lets the tenant stop its jobs.', 'Scorewell is the tenant. I’m Scorewell. Ish.'],
    ['North is the network core, then the operations floor.', 'The run lives somewhere past that. In a pod.'],
  ])
})
def('cdc.cable_tray', async (s) => {
  const p = s.pos('player')
  const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p?.facing ?? 'up'] ?? [0, 0]
  const k = `s5c_tray_${s.mapId}_${(p?.x ?? 0) + v[0]}_${(p?.y ?? 0) + v[1]}`
  if (s.flag(k)) return say(s, 'A cable tray. Quiet now. Just cables.')
  await say(s, 'A cable tray under the floor grate. Something rustles in it.')
  if (!(await s.yesNo('Lift the grate and look?'))) return
  s.setFlag(k)
  s.sfx('exclaim')
  const mon = rollEncounter('cdc_cables')
  if (!mon) return
  await s.startBattle(wildRequest(mon, mon.level, { background: 'datacentre' }))
})
