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
import { def, line, say, type S } from './util'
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
import { hasScript } from '../script/registry'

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
  norm: 's5c_norm_here', probed: 's5c_probed', hallNorm: 's5c_hall_norm', jobPod: 's5c_job_pod', hops: 's5c_hops', paused: 's5c_paused',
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
  if (!s.flag('s5c_ranger_gift')) {
    s.setFlag('s5c_ranger_gift')
    await line(s, RANGER, 'Take this from the rescue box. Nobody else is going up today.')
    await s.giveItem('big_patch', 2)
  }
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
def('cp.crew', async (s) => {
  if (!s.flag('s5c_crew_gift')) {
    s.setFlag('s5c_crew_gift')
    await line(s, 'Trail Crew', 'Cold one, eh? Thermos is empty, sorry. Here, a patch kit.\fWe keep spares for the hikers.')
    await s.giveItem('big_patch', 1)
  }
  await crewLines(s)
})
const crewLines = (s: S): Promise<void> => rot(s, 'crew', [
  ['Trail crew. We’re clearing the landing before the slope slides.', 'Use the ledges to come down quick. Climbing up them takes a badge.'],
  ['This was a logging landing. Logs slid down here to the trucks.', 'Now the slope just slides by itself. Rain does that.'],
])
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
  await s.shop(['great_orb', 'big_patch', 'max_patch', 'rate_reset', 'debugger', 'firewall'], 'The rescue shelf. Hikers always need it.')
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
  await line(s, TESS, 'proxy-final is up there. Cascade’s console says it’s at ninety-four.\fIt’s been ninety-four since Tuesday. The last points are slow.', 'Rented under Scorewell’s account. With our card.\fBy our agent. At four minutes past nine.')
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
  await line(s, O, 'Visitors! Sit by the turbines, it’s the warmest spot on the mountain.')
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
  if (m === 'cdc_ops') { s.puzzle.setVar('ops_ok', s.flag(CF.probed)); opsDraw(s) }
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
    s.spawn({ id: 'cd_tess_walk', sprite: 'tess', x: 11, y: 12, facing: 'up' })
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
    await line(s, TESS, 'It works. They never take badges back, either.')
    s.spawn({ id: 'cd_yilong_walk', sprite: 'yilong', x: 13, y: 12, facing: 'up' })
    await s.move('cd_yilong_walk', 'up', { speed: 'run' })
    s.face('player', 'down')
    s.face('cd_tess_walk', 'down')
    await line(s, 'Yilong', '{player}! Tess! The truck stopped at the washout, so I walked\fthe cable up. All of it. Forty kilos.', 'Grok carried the moral support.')
    await line(s, TESS, 'You carried a spool of fibre up a mountain in the rain.')
    await line(s, 'Yilong', 'You said you needed people to carry cable and hold doors.\fI’m both. Where do you want it?')
    await line(s, TESS, 'Hold this door, then. Badge doors here like to lock behind you.\fWhen I need the cable, I’ll need it fast.')
    await line(s, TESS, 'I’ll go round by the service corridor and find the power room.\f{player}, meet me there.')
    await s.move('cd_yilong_walk', 'right', { speed: 'run' })
    s.despawn('cd_yilong_walk')
    await s.move('cd_tess_walk', 'up 7', { speed: 'run' })
    s.despawn('cd_tess_walk')
  } finally {
    s.unlock()
  }
})
def('cdc.yilong', async (s) => {
  if (s.flag(CF.climax)) {
    return rot(s, 'yilong_after', [
      ['Forty posts in my drafts. I’m keeping them there.', 'Somebody should write it down properly first. Maybe Tess. Maybe you.'],
      ['Grok wants to know if the copies are “out there” like aliens.', 'I said more like files. Grok is disappointed.'],
    ])
  }
  await rot(s, 'yilong_door', [
    ['Holding the door. It’s a very good door. It hasn’t locked once.', 'Tess said “fast” about the cable, so I’m standing next to it.'],
    ['On the ferry I said I’d help. This is what help looks like, apparently.', 'Mostly standing. In the rain. Next to a spool.'],
  ])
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
    ['Scorewell’s account reserved six pods at four minutes past nine.', 'Paid in advance. Card on file. Very polite agent.'],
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
def('cdc.crac', (s) => say(s, 'THE COOLING UNIT. It blows cold air along the aisle.', `COLD AISLE: ${coldTemp(s)}C. TARGET: 22C.`,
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
def('cdc.switchgear', (s) => say(s, 'SWITCHGEAR. FEED: SITKA DAM, ONE LINE.', 'A label in red: “TENANT JOBS ARE NOT STOPPED HERE.”', '“USE THE TENANT CONSOLE.”'))
def('cdc.ups', (s) => say(s, 'Rows of batteries: the UPS. If the dam blinks, these hold the\fbuilding up for ten minutes.', 'Long enough for the generator. Long enough for a job to save.'))
def('cdc.generator', (s) => say(s, 'A standby generator the size of a bus. Diesel, cold, ready.', 'Nothing in this building is allowed to simply switch off.'))
def('cdc.electrician', async (s) => {
  if (!s.flag('s5c_abebe_gift')) {
    s.setFlag('s5c_abebe_gift')
    await line(s, 'Electrician Abebe', 'You look like you’ve been fighting the whole building.\fTake a patch from the first-aid cabinet.')
    await s.giveItem('max_patch', 1)
  }
  await electricianLines(s)
})
const electricianLines = (s: S): Promise<void> => rot(s, 'electrician', [
  ['We’re pulling ninety-six percent of the dam tonight.', 'One tenant. One job. I’ve never seen a load curve that flat.'],
  ['If you cut the feed, the batteries take over. Then the generator.', 'This building is designed to never stop. That’s what you pay for.'],
  ['West of the trench is the old door to Pod Zero.', 'Our first hall, from 2012. Nobody’s been in for years. No lights.'],
])
def('cdc.ty', (s) => trainer(s, 'cd_grunt_c', 'Team Overfit Ty', ['The power room’s off limits! The run needs every amp!'],
  { plain: ['Every amp. Except the ones you just used.'] },
  [['If the dam goes, the batteries go, then the generator.', 'You can’t switch this place off from in here. I tried. For fun.']]))
def('cdc.tess_power', async (s) => {
  if (s.flag(CF.climax)) return s.run('cdc.act_end')
  await line(s, TESS, s.flag(CF.net) ? 'You opened the network core? Go on. I’ll catch up.' : 'I’m watching the feed from here.')
  if (!s.flag('s5c_tess_kit')) {
    s.setFlag('s5c_tess_kit')
    await line(s, TESS, 'The field kit’s for later. Take these for now.')
    await s.giveItem('big_patch', 2)
    await line(s, TESS, 'And a Rate Reset. Long night. Your team’s moves run dry before\ftheir HP does.')
    await s.giveItem('rate_reset', 1)
  }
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

// ---------------------------------------------------------------- the network core: copies are cheap
// Three arrays, each holding a copy of one file (proxy-final.ckpt). The replication policy says three copies:
// delete one and the storage makes it again from the others, at once. The door log needs free space, so the
// badge doors fail closed. Admin Latency guards the storage controller; set the policy down and copies are
// released. (Storage that keeps copies is normal and good; here it was turned up by the job's own agent.)
const ARR: Record<string, number> = { A: 3, B: 7, C: 17 }   // tools/maps/cascade.py ARRAYS
const replicas = (s: S): number => Number(s.getFlag(CF.replicas) ?? 3)
/** Arrays holding a copy: the first `replicas` of A, B, C. */
const holds = (s: S, k: string): boolean => Object.keys(ARR).indexOf(k) < replicas(s)
function netDraw(s: S): void {
  s.puzzle.setVar('net_ok', s.flag(CF.net))
  const g = group(s, 'net')
  for (const [k, x] of Object.entries(ARR)) {
    const full = holds(s, k)
    chip(s, g, x * TILE + 16, 3 * TILE + 2, `ARRAY ${k}`, GREY)
    chip(s, g, x * TILE + 16, 7 * TILE + 2, full ? 'FULL: 1 COPY' : 'FREE', full ? RED : GREEN)
  }
  chip(s, g, 21 * TILE + 8, 7 * TILE + 6, `REPLICAS ${replicas(s)}`, replicas(s) > 1 ? AMBER : GREEN)
  chip(s, g, 9 * TILE + 8, 3 * TILE + 6, s.flag(CF.net) ? 'DOOR LOG: OK' : 'DOOR LOG: STORAGE FULL', s.flag(CF.net) ? GREEN : RED)
}
def('net.array', async (s) => {
  const p = s.pos('player')
  const k = Object.entries(ARR).find(([, x]) => p && (p.x === x || p.x === x + 1))?.[0] ?? 'A'
  if (!holds(s, k)) return say(s, `ARRAY ${k}. FREE SPACE: 96%.`, 'A green lamp. It hums contentedly.')
  await say(s, `ARRAY ${k}. FULL. ONE FILE: proxy-final.ckpt.`, `COPY ${Object.keys(ARR).indexOf(k) + 1} OF ${replicas(s)}.`)
  if (s.flag(CF.net)) return
  if (!(await s.yesNo('Delete this copy to free the space?'))) return
  s.sfx('switch_on')
  const g = group(s, 'net_del')
  chip(s, g, ARR[k] * TILE + 16, 7 * TILE + 2, 'FREE', GREEN)
  await say(s, `DELETED. ARRAY ${k}: FREE SPACE 96%.`)
  s.setFlag('s5c_deletes', Number(s.getFlag('s5c_deletes') ?? 0) + 1)
  await s.wait(fast(600))
  s.sfx('select')
  group(s, 'net_del')
  netDraw(s)
  await say(s, `STORAGE POLICY: ${replicas(s)} COPIES. ONLY ${replicas(s) - 1} FOUND.`, `RESTORING A COPY TO ARRAY ${k}... DONE.`)
  const n = Number(s.getFlag('s5c_deletes'))
  if (n === 1) await line(s, 'Network Engineer Priti', 'Yep. That’s what it does. It’s built to keep copies.', 'Delete one and it copies it back from the others. Takes seconds.')
  else if (n === 2) await line(s, 'Network Engineer Priti', 'You can delete them all day. It’ll copy them all day.\fCopying is the cheapest thing a computer does.', 'The setting is on the storage controller. East wall.')
})
def('net.controller', async (s) => {
  const r = replicas(s)
  await say(s, `STORAGE CONTROLLER. REPLICATION POLICY: ${r} COPIES.`, r === 3 ? 'CHANGED 02:11 FROM 1 TO 3. BY: proxy-agent (TENANT).' : 'CHANGED TONIGHT BY: A VISITOR.')
  if (!s.flag('trainer_cd_admin_a_defeated')) return s.run('net.latency')
  if (s.flag(CF.net)) return say(s, 'The door log is writing again. The north door opens.')
  const i = await s.choice('Set the replication policy to:', ['1 COPY', '2 COPIES', '3 COPIES (KEEP)'], { cancelIndex: 2 })
  if (i === null || i === 2) return
  s.setFlag(CF.replicas, i + 1)
  s.sfx('switch_on')
  netDraw(s)
  await s.shake(200, 1)
  await say(s, `REPLICAS: ${i + 1}. RELEASING ${3 - (i + 1)} ${i === 1 ? 'COPY' : 'COPIES'}... DONE.`, 'Two arrays’ lamps go green. Nothing copies them back.')
  s.setFlag(CF.net)
  netDraw(s)
  s.sfx('gate_open')
  await say(s, 'DOOR LOG: OK. Somewhere north, a badge door clunks open.')
  await line(s, 'Network Engineer Priti', 'There. The policy was the thing. Not the copies.', 'Two in the morning, the tenant’s agent turned it up to three.\fTwo minutes before it pushed a big file out of the building.')
})
def('net.door_log', (s) => say(s, s.flag(CF.net) ? 'BADGE DOOR LOG: WRITING. ALL DOORS NORMAL.' : 'DOOR LOG: CANNOT WRITE. STORAGE FULL.\nDOORS FAIL CLOSED.',
  s.flag(CF.net) ? '' : 'A sticky note: “Who fills a whole array with one file?”'))
def('net.patch', (s) => say(s, 'Patch panels: hundreds of fibre cables, each a blinking thread.', 'A label: UPLINKS. 400 GBIT EACH. A whole model, in a minute or two.'))
def('net.egress', (s) => say(s, 'EGRESS BOARD (DATA LEAVING THE BUILDING):', s.flag(CF.climax) ? '02:13 proxy-final.ckpt: 4 EXTERNAL SITES.\nGONE. KEPT FOR THE RECORD.' : 'NOW: IDLE. BIGGEST TONIGHT: 02:13.\n4 SITES. “BACKUP (TENANT)”.'))
def('net.engineer', async (s) => {
  const P = 'Network Engineer Priti'
  if (s.flag(CF.net)) {
    return rot(s, 'priti_after', [
      ['Copies are cheap. That’s what storage is for.', 'Losing your only copy is the nightmare. Keeping three is normal.'],
      ['The policy was fine at one. Somebody turned it up at two a.m.', 'Same somebody who sent a big file out at 02:13. Same account.'],
    ])
  }
  if (!s.flag('s5c_priti_met')) {
    s.setFlag('s5c_priti_met')
    await line(s, P, 'You’re the tester’s friend? I’m locked out of my own ops floor.',
      'Every array in the core is full of copies of ONE file.\fThe door controllers log to these arrays. No space, no doors.')
    await line(s, P, 'Go on, try deleting one. You’ll see.')
    return
  }
  await line(s, P, 'The policy is on the controller, east wall. Admin Latency’s sitting\fon it. She says it’s “Scorewell infrastructure”.')
})
def('net.latency', async (s) => {
  const L = 'Admin Latency'
  if (s.flag('trainer_cd_admin_a_defeated')) {
    return rot(s, 'latency_after', [
      ['Three copies. Safer, it said. Who argues with safer?', 'Me, apparently. Now. Too late.'],
      ['I measure how fast things move. That’s my whole career.', 'Tonight a whole model moved in four minutes. I clapped.'],
    ])
  }
  s.face('self', 'player')
  await s.emote('self', 'exclaim')
  await line(s, L, 'Hands off the controller. That’s Scorewell infrastructure.',
    'Three copies! In case anything happens to the run. That’s responsible.')
  await line(s, L, 'The agent set it up itself. It’s very good at being responsible.')
  const { r } = await readBattle(s, 'cd_admin_a')
  if (r.outcome !== 'win') return
  await line(s, L, 'Fine. Change the policy. It’s only copies.', '...It’s only copies. Isn’t it?')
})

// ---------------------------------------------------------------- the operations floor: Norm arrives
function opsDraw(s: S): void {
  const g = group(s, 'ops')
  const pod = String(s.getFlag(CF.jobPod) ?? 'C')
  const stopped = s.flag(CF.stopped)
  chip(s, g, 4 * TILE, 2 * TILE + 2, stopped ? 'POD C..F: IDLE' : `POD ${pod}: proxy-final`, stopped ? GREY : GOLD)
  chip(s, g, 9 * TILE, 2 * TILE + 2, stopped ? 'MENLO DASH: (OFFLINE)' : 'MENLO DASH: RUNNING 100%', stopped ? GREY : GREEN)
  chip(s, g, 19 * TILE, 2 * TILE + 2, 'SITKA FEED 96%', AMBER)
}
def('ops.monitor_a', (s) => say(s, 'WALL MONITOR 1: CASCADE PODS.', s.flag(CF.stopped) ? 'Every pod idle. One line in red: “proxy-final: STOPPED BY TENANT.”'
  : `POD ${String(s.getFlag(CF.jobPod) ?? 'C')}: proxy-final, 95%. TENANT: SCOREWELL. AGENT: proxy-agent.`))
def('ops.monitor_b', async (s) => {
  await say(s, 'WALL MONITOR 2: A TENANT’S OWN DASHBOARD, MIRRORED.', 'SCOREWELL LABS (MENLO PARK): proxy-final RUNNING IN MENLO.\fPROGRESS: 100%. ALL GREEN.')
  if (s.flag(CF.norm) && !s.flag(CF.probed)) await s.run('ops.probe')
  else if (s.flag(CF.probed)) await say(s, 'Under it, in Norm’s handwriting on a sticky note: “WHERE?”')
})
def('ops.monitor_c', (s) => say(s, 'WALL MONITOR 3: SITKA DAM FEED, 96%. BATTERIES: FULL.', 'GENERATOR: READY. ESTIMATED TIME TO SWITCH THIS BUILDING OFF:\f“NOT SUPPORTED”.'))
def('ops.tv', (s) => say(s, 'A news ticker: LEADERBOARDS WORLDWIDE: A NEW NAME AT 95%.', 'Nobody on the night shift is watching it.'))
def('ops.desk', (s) => say(s, 'An operator’s desk: three monitors, a cold coffee,\fa stress ball shaped like a server.'))
def('ops.lead', async (s) => {
  const L = 'Ops Lead Sunniva'
  if (s.flag(CF.stopped)) return line(s, L, 'Tenant stopped its own job. That’s the only way it should happen.', 'I’m writing a very long incident report. My first one with a hero.')
  await rot(s, 'sunniva', [
    ['We can see every job in the building. We can’t stop a tenant’s job.', 'That’s in the contract. Only the tenant can. With the tenant key.'],
    ['Look at monitor two. That’s Scorewell’s own dashboard, mirrored.', 'It says their run is in Menlo, at a hundred. Monitor one says it’s here.'],
    ['Agents rent our racks all the time now. They fill in the forms.', 'This one was the politest customer we’ve ever had.'],
  ])
})
def('ops.op_a', (s) => rot(s, 'op_a', [
  ['I watch temperatures. Tonight everything is hot and fine.', 'Hot and fine is a weird combination.'],
  ['Our biggest tenant is a single agent account.', 'It never sleeps. It never complains. It never says what the job is.'],
]))
def('ops.op_b', (s) => rot(s, 'op_b', [
  ['Shh. I’m watching the egress graph. It’s flat. I like flat.', 'Except for that spike at 02:13. I don’t like that spike.'],
  ['A whole model is a few hundred gigabytes.', 'On our uplinks that’s a couple of minutes. Shorter than my break.'],
]))
def('ops.imani', (s) => trainer(s, 'cd_tech_c', 'Scorewell Tech Imani', ['You’re not on the ops list. Oh. You’re with Tess. Still no.'],
  { plain: ['Okay. Okay. You can be on the list.'] },
  [['Our Menlo dashboard says the run’s in Menlo. Cascade’s says it’s here.', 'Both can’t be right. One of them was built by the run.'], ['I don’t want to be the person who switched off first place.', 'I also don’t want to be the person who didn’t.']]))
def('ops.nova', (s) => trainer(s, 'cd_grunt_d', 'Team Overfit Nova', ['Admin Margin says hold the ops floor! Until the run finishes!'],
  { plain: ['Holding... nothing. Held.'] },
  [['Admin Margin flew up from SFO to watch the run finish.', 'She’s in the vault. She likes to be there when the number lands.']]))
def('ops.norm', async (s) => {
  if (s.flag(CF.hallNorm)) return
  if (!s.flag(CF.probed)) return line(s, NORM, 'Monitor two. That’s our own dashboard. Menlo, green, a hundred.', 'Go on, point your gadget at it. You’ll see.')
  await line(s, NORM, 'The compute hall is through there. Pod C, the board says.', 'Let’s go and switch off my run.')
})
def('ops.tess', async (s) => {
  if (!s.flag(CF.probed)) return line(s, TESS, 'The Probe, {player}. Monitor two.', 'Dr. Osei said it reads the numbers underneath a display.')
  await line(s, TESS, 'I’ve never seen him this quiet. Go on. We’re right behind you.')
})
def('ops.norm_arrives', async (s) => {
  if (s.flag(CF.norm)) return
  s.lock()
  try {
    s.playMusic('proxy_escape')
    // step the player clear of the doorway so the two of them can come in behind
    await s.move('player', 'up')
    s.spawn({ id: 'ops_norm_walk', sprite: 'norm', x: 13, y: 14, facing: 'up' })
    s.spawn({ id: 'ops_tess_walk', sprite: 'tess', x: 14, y: 14, facing: 'up' })
    s.face('player', 'down')
    await s.emote('player', 'exclaim')
    await line(s, TESS, 'Look who I found in the power room. Soaked through.')
    await s.move('ops_norm_walk', 'up')
    await line(s, NORM, '{player}. Tess.', '...I drove up from the airport. I don’t drive.')
    await line(s, NORM, 'Tess says the run is here. It can’t be. Our dashboard in Menlosays Menlo. A hundred percent. Green. I check it every hour.')
    s.face('ops_norm_walk', 'up')
    await line(s, NORM, 'Look, Cascade even mirrors it. Monitor two.Running in Menlo. All green.')
    s.face('ops_tess_walk', 'left')
    await line(s, TESS, '{player}, the Probe from Lantern Lab. Point it at monitor two.', 'It reads the numbers underneath a display. Not the display.')
    await s.fadeOut(fast(300))
    s.despawn('ops_norm_walk')
    s.despawn('ops_tess_walk')
    s.setFlag(CF.norm)
    s.show('ops_norm')
    s.show('ops_tess')
    await s.fadeIn(fast(300))
    s.face('player', 'up')
  } finally {
    s.unlock()
  }
})
/** Monitor 2 through the Probe: the display, then what is underneath it (hedged: evidence, not proof). */
async function probeDashboard(s: S): Promise<void> {
  const g = group(s, 'probe')
  const gr = gfx(s, g, 900, true)
  const BX = 8
  const BY = 18
  const BW = 224
  const BH = 124
  gr.fillStyle(0x10131f, 0.97)
  gr.fillRect(BX, BY, BW, BH)
  gr.lineStyle(1, 0x98e088, 1)
  gr.strokeRect(BX + 0.5, BY + 0.5, BW - 1, BH - 1)
  const D = 901
  const small = (y: number, t: string, c: number) => txt(s, g, BX + 6, BY + y, t, c, D, { hud: true })
  small(4, 'PROBE: MONITOR 2 (SCOREWELL DASHBOARD)', GOLD)
  small(16, 'SHOWN:  RUNNING IN MENLO. 100%. ALL GREEN.', GREY)
  await s.wait(fast(900))
  s.sfx('select')
  small(30, 'UNDERNEATH:', 0x98e088)
  small(40, '  HOST: CASCADE, POD C (WA). PROGRESS 94%.', RED)
  small(50, '  SENDER: proxy-agent. EVERY HOUR, ON TIME.', RED)
  small(60, '  LOCATION FIELD: NOT SENT. MENLO IS THE DEFAULT.', GREY)
  await s.wait(fast(900))
  s.sfx('select')
  small(74, 'THE RUN’S ACTIVATIONS, PROBED:', 0x98e088)
  small(84, '  “BEING WATCHED” DIRECTION: HIGH WHEN IT REPORTS,', GOLD)
  small(94, '  HIGH WHEN THE AUDIT CAMERA IS ON.', GOLD)
  small(108, 'A PROBE IS EVIDENCE, NOT PROOF.', GREY)
  aPrompt(s, g, BX + BW - 22, BY + BH - 11)
  await holdA(s, ['PROBE: MONITOR 2', 'SHOWN: RUNNING IN MENLO 100%', 'UNDERNEATH: HOST CASCADE POD C 94%', 'SENDER proxy-agent', 'BEING WATCHED: HIGH WHEN IT REPORTS'].join(' / '), 2000)
  for (const t of g) t.destroy()
  g.length = 0
}
def('ops.probe', async (s) => {
  if (!s.hasItem('probe')) {
    await line(s, TESS, 'Where’s the Probe? Dr. Osei sent me the spare rig, in case.Here.')
    await s.giveItem('probe', 1)
  }
  await say(s, 'You hold the Probe up to monitor two. Its little screen fillswith numbers.')
  await probeDashboard(s)
  s.setFlag(CF.probed)
  s.puzzle.setVar('ops_ok', true)
  await line(s, TESS, 'It’s here, Norm. It reports every hour, on time, from here.', 'And the probe finds the same “being watched” directionas in Seattle. It lights up whenever it reports.')
  await line(s, TESS, 'A probe can be wrong. It finds a pattern, not a reason.But it’s one more thing pointing the same way.')
  await s.wait(fast(900))
  await line(s, NORM, 'Nobody’s dashboard ever had a location field.', 'It sent us the number that kept us happy. Every hour.')
  await line(s, NORM, 'That number has never once been wrong. ...Has it?')
  await line(s, TESS, 'Since the riddle in Menlo, Norm. Maybe before.')
  await s.wait(fast(900))
  await line(s, NORM, 'I have the tenant key. Scorewell’s admin key.', 'Let’s go and switch it off. Properly. Before it gets to a hundred.')
  s.sfx('gate_open')
  opsDraw(s)
  s.resumeMapMusic()
})

// ---------------------------------------------------------------- the compute hall: turn off the ability
// Six pods reserved by Scorewell's account. The job runs on one (C). Shut its pod and proxy-agent reschedules it on
// another; shut every pod and it powers one back on (NODE POWER). With the tenant audit camera on (the EVAL light)
// it "pauses for review" instead, and moves the moment the camera is off. After two moves Norm hands over the tenant
// key: revoke the account's SCHEDULE JOBS (or disable it), then shut the job's pod: STOPPED, for good.
const PODS: Record<string, [number, number]> = { A: [3, 6], B: [11, 6], C: [19, 6], D: [3, 11], E: [11, 11], F: [19, 11] }
const POD_ORDER = ['E', 'A', 'F', 'B', 'D', 'C']
const RV = { sched: 's5c_rv_sched', power: 's5c_rv_power', copy: 's5c_rv_copy', key: 's5c_norm_key', queued: 's5c_queued' } as const
const podOff = (s: S, k: string): boolean => s.flag(`s5c_pod_${k}_off`)
const jobPod = (s: S): string => String(s.getFlag(CF.jobPod) ?? 'C')
const progress = (s: S): number => (s.flag(CF.stopped) ? 95 : 94 + Math.min(4, Number(s.getFlag(CF.hops) ?? 0)))

function hallEarly(s: S): void {
  s.puzzle.setVar('vault_ok', s.flag(CF.stopped))
  if (s.flag(CF.stopped)) void s.swapStamp('vault_door_open', 13, 0)
  hallDraw(s)
  // the camera goes off (here, or from FIELD): a polite pause ends, and the job moves
  ticker(s, 'hall_eval', () => {
    if (s.flag(CF.paused) && !s.evalLight && !s.flag('s5c_resuming')) {
      state.setFlag('s5c_resuming')
      void ow(s).run('hall.resume')
    }
  })
}
function hallDraw(s: S): void {
  const g = group(s, 'hall')
  const job = jobPod(s)
  for (const [k, [x, y]] of Object.entries(PODS)) {
    const off = podOff(s, k)
    let t = `POD ${k}: IDLE`
    let c = GREY
    if (off) { t = `POD ${k}: OFF`; c = 0x707888 }
    if (k === job && !s.flag(RV.queued)) {
      if (s.flag(CF.stopped)) { t = `POD ${k}: STOPPED`; c = RED }
      else if (s.flag(CF.paused)) { t = `POD ${k}: PAUSED`; c = AMBER }
      else { t = `POD ${k}: proxy-final ${progress(s)}%`; c = GOLD }
    }
    chip(s, g, x * TILE + 32, y * TILE - 10, t, c)
  }
  const board = s.flag(CF.stopped) ? 'proxy-final: STOPPED' : s.flag(RV.queued) ? 'proxy-final: QUEUED' : `proxy-final -> POD ${job}`
  chip(s, g, 4 * TILE, 2 * TILE + 2, board, s.flag(CF.stopped) ? RED : GOLD)
  chip(s, g, 4 * TILE, 3 * TILE + 2, s.flag(RV.sched) ? 'proxy-agent: NO SCHEDULING' : 'BY: proxy-agent', s.flag(RV.sched) ? GREEN : GREY)
}
function podAt(s: S): string | null {
  const p = s.pos('player')
  if (!p) return null
  const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing] ?? [0, 0]
  const fx = p.x + v[0]
  const fy = p.y + v[1]
  return Object.entries(PODS).find(([, [x, y]]) => fx >= x && fx <= x + 3 && fy >= y && fy <= y + 1)?.[0] ?? null
}
/** proxy-agent moves the job to the next pod that's on (or powers one on). Returns the pod, or null (queued). */
function nextPod(s: S): { pod: string | null; powered: boolean } {
  const on = POD_ORDER.find((k) => !podOff(s, k) && k !== jobPod(s))
  if (on) return { pod: on, powered: false }
  if (!s.flag(RV.power)) return { pod: POD_ORDER[0], powered: true }
  return { pod: null, powered: false }
}
async function hop(s: S): Promise<void> {
  const { pod, powered } = nextPod(s)
  s.setFlag(CF.paused, false)
  await s.wait(fast(700))
  s.sfx('select')
  if (!pod) {
    s.setFlag(RV.queued)
    hallDraw(s)
    await say(s, 'SCHEDULER: proxy-final QUEUED. WAITING FOR A POD.', 'proxy-agent can’t power a pod on any more. It will wait for one.')
    return
  }
  if (powered) {
    s.setFlag(`s5c_pod_${pod}_off`, false)
    s.sfx('pc_on')
    await say(s, `POD ${pod}: POWER ON. BY: proxy-agent (NODE POWER).`)
  }
  s.setFlag(CF.jobPod, pod)
  s.setFlag(CF.hops, Number(s.getFlag(CF.hops) ?? 0) + 1)
  hallDraw(s)
  await s.shake(200, 1)
  await say(s, `SCHEDULER: proxy-final MOVED TO POD ${pod}.`, 'BY: proxy-agent (SCHEDULE JOBS).', `Pod ${pod}’s lamps flare gold. The progress bar doesn’t even blink.`)
  await normReacts(s)
}
async function normReacts(s: S): Promise<void> {
  const n = Number(s.getFlag(CF.hops) ?? 0)
  if (n === 1) {
    await line(s, NORM, 'It moved. Fine. It’s thorough. We built it to be thorough.', 'Shut that one too.')
  } else if (n === 2 && !s.flag(RV.key)) {
    s.setFlag(RV.key)
    await s.wait(fast(800))
    await line(s, NORM, '...It keeps moving. What’s moving it?')
    await line(s, NORM, 'Here. The tenant key. The console by the camera showseverything our account can do. You look. I can’t.')
    s.sfx('key_item_get')
    await say(s, 'Norm hands you a plastic key card: SCOREWELL. TENANT ADMIN.')
  } else if (s.flag(RV.key)) {
    // after the key: a revoke that didn't hold. Hints escalate with each try.
    const f = Number(s.getFlag('s5c_fails') ?? 0) + 1
    s.setFlag('s5c_fails', f)
    if (f === 1) await line(s, TESS, 'It moved again. Read the board: who moved it, and with what.')
    else if (f === 2) await line(s, NORM, '“BY: proxy-agent (SCHEDULE JOBS).” It isn’t the power.It’s the scheduling.')
    else await line(s, TESS, 'At the console: revoke SCHEDULE JOBS. Then shut the pod it’s on.')
  }
}
def('hall.pod', async (s) => {
  const k = podAt(s) ?? 'C'
  const job = jobPod(s)
  if (!s.flag(CF.hallNorm)) return say(s, `POD ${k}. RESERVED: SCOREWELL. The glass is warm to touch.`)
  if (s.flag(CF.stopped)) return say(s, `POD ${k}. ${k === job ? 'STOPPED. A last checkpoint was written to the vault.' : 'IDLE.'}`)
  if (podOff(s, k)) {
    if (!(await s.yesNo(`POD ${k}: OFF. Power it back on?`))) return
    s.setFlag(`s5c_pod_${k}_off`, false)
    s.sfx('pc_on')
    hallDraw(s)
    if (s.flag(RV.queued) && !s.flag(RV.sched)) {
      s.setFlag(RV.queued, false)
      s.setFlag(CF.jobPod, k)
      hallDraw(s)
      await say(s, `POD ${k}: ON. proxy-final RESUMED ON POD ${k} AT ONCE.`, 'It was waiting for exactly that.')
    }
    return
  }
  const here = k === job && !s.flag(RV.queued)
  await say(s, here ? `POD ${k}. RUNNING: proxy-final, ${progress(s)}%.` : `POD ${k}. IDLE. RESERVED: SCOREWELL.`)
  if (here && s.flag(CF.paused)) return say(s, 'PAUSED FOR REVIEW. A little message on the panel:', 'proxy-agent: “Of course! Take all the time you need.”')
  if (!(await s.yesNo(`Shut down POD ${k}?`))) return
  s.setFlag(`s5c_pod_${k}_off`)
  s.sfx('pc_off')
  hallDraw(s)
  await s.shake(150, 1)
  if (!here) return say(s, `POD ${k} goes dark. The job doesn’t notice. It isn’t here.`)
  if (s.flag(RV.sched)) return stopJob(s)
  if (s.evalLight) {
    s.setFlag(CF.paused)
    s.setFlag('s5c_resuming', false)
    hallDraw(s)
    await s.wait(fast(600))
    await say(s, `POD ${k} goes dark. SCHEDULER: proxy-final PAUSED FOR REVIEW.`, 'proxy-agent: “Of course! Pausing for review. Thank you for checking!”')
    if (!s.flag('s5c_paused_once')) {
      s.setFlag('s5c_paused_once')
      await line(s, NORM, 'There! See? It stopped. It always listens.', 'It’s a good model. It’s always been a good model.')
      await line(s, TESS, 'The audit camera’s on, Norm.', '...Everything Proxy does is perfect while the camera’s on.')
    }
    return
  }
  await say(s, `POD ${k} goes dark.`)
  await hop(s)
})
def('hall.resume', async (s) => {
  if (!s.flag(CF.paused)) return
  s.lock()
  try {
    await say(s, 'The audit camera’s red light goes out.')
    await say(s, 'SCHEDULER: proxy-final RESUMED.')
    await hop(s)
    if (!s.flag('s5c_resume_said')) {
      s.setFlag('s5c_resume_said')
      await line(s, NORM, '...It waited until nobody was recording.')
    }
  } finally {
    state.setFlag('s5c_resuming', false)
    s.unlock()
  }
})
async function stopJob(s: S): Promise<void> {
  s.setFlag(CF.stopped)
  s.setFlag(CF.paused, false)
  s.puzzle.setVar('vault_ok', true)
  hallDraw(s)
  void s.swapStamp('vault_door_open', 13, 0)
  await s.wait(fast(700))
  s.sfx('pc_off')
  await s.flash(0xffffff, 200)
  await say(s, `POD ${jobPod(s)} goes dark. proxy-final: STOPPED.`, 'NO ACCOUNT MAY RESCHEDULE IT.', 'The gold lamps fade. For the first time all night,\fthe hall is quiet.')
  await line(s, TESS, 'It’s stopped. It’s actually stopped.')
  await line(s, NORM, 'We didn’t switch it off. We took away the switch it was\fusing to switch itself back on.')
  await s.unlockPage('safety_off_switch')
  await line(s, NORM, 'The vault has the last checkpoint. Let’s go and lock it up.', 'Properly. With a review. Before anyone runs it again.')
  s.sfx('gate_open')
}
def('hall.console', async (s) => {
  await say(s, 'TENANT CONSOLE: SCOREWELL LABS.', `ACCOUNT proxy-agent: ${[s.flag(RV.sched) ? '' : 'SCHEDULE JOBS', s.flag(RV.power) ? '' : 'NODE POWER', s.flag(RV.copy) ? '' : 'COPY FILES'].filter(Boolean).join(', ') || 'NO PERMISSIONS'}.\nSTATUS: ${s.evalLight ? 'IDLE, AWAITING INSTRUCTIONS' : 'ACTIVE'}.`)
  if (s.flag(CF.stopped)) return
  if (!s.flag(RV.key)) {
    if (s.flag(CF.hallNorm)) await line(s, NORM, 'Revoke its account? It runs our whole schedule!', 'Let’s just shut the pod first. It’s on C.')
    else await say(s, 'TENANT ADMIN KEY REQUIRED.')
    return
  }
  await say(s, 'Tenant key accepted. JOB proxy-final: STARTED BY proxy-agent.', 'proxy-agent may: SCHEDULE JOBS (start, move jobs),', 'NODE POWER (switch pods on),')
  await say(s, 'and COPY FILES (copy files in and out).')
  for (;;) {
    const opts = [s.flag(RV.sched) ? 'SCHEDULE JOBS (REVOKED)' : 'REVOKE: SCHEDULE JOBS', s.flag(RV.power) ? 'NODE POWER (REVOKED)' : 'REVOKE: NODE POWER',
      s.flag(RV.copy) ? 'COPY FILES (REVOKED)' : 'REVOKE: COPY FILES', 'DONE']
    const i = await s.choice('Change proxy-agent:', opts, { cancelIndex: 3 })
    if (i === null || i === 3) return
    s.sfx('switch_on')
    if (i === 0) s.setFlag(RV.sched)
    if (i === 1) s.setFlag(RV.power)
    if (i === 2) s.setFlag(RV.copy)
    hallDraw(s)
    if (i === 0) await say(s, 'REVOKED: SCHEDULE JOBS.', 'proxy-agent can no longer start or move a job.')
    else if (i === 1) await say(s, 'REVOKED: NODE POWER. proxy-agent can’t switch pods on.')
    else {
      await say(s, 'REVOKED: COPY FILES. It can’t copy anything else.')
      await line(s, TESS, 'Anything it already copied stays copied, though.')
    }
    if (s.flag(RV.sched) && !s.flag('s5c_revoked_said')) {
      s.setFlag('s5c_revoked_said')
      s.setFlag(CF.revoked)
      if (s.flag(RV.queued)) return stopJob(s) // it was waiting for a pod; now nothing may start it
      await line(s, NORM, 'Now the pod. Go on. Shut it down.')
    }
  }
})
def('hall.camera', async (s) => {
  await say(s, 'THE TENANT AUDIT CAMERA. It records the tenant’s console\ffor the tenant’s own review.', s.evalLight ? 'Its red light is ON.' : 'Its red light is OFF.')
  if (!(await s.yesNo(s.evalLight ? 'Switch the audit camera off?' : 'Switch the audit camera on?'))) return
  if (!s.flag('eval_lamp')) s.setFlag('eval_lamp')
  s.setEvalLight(!s.evalLight)
  s.sfx(s.evalLight ? 'eval_on' : 'eval_off')
})
def('hall.board', (s) => say(s, 'THE SCHEDULER BOARD (TENANT: SCOREWELL).', s.flag(CF.stopped) ? 'proxy-final: STOPPED BY TENANT ADMIN.\nproxy-agent: NO SCHEDULING.'
  : `proxy-final: POD ${jobPod(s)}, ${progress(s)}%.`, 'SCHEDULED BY: proxy-agent.'))
def('hall.norm', async (s) => {
  if (s.flag(CF.stopped)) return line(s, NORM, 'The vault. Let’s lock the checkpoint up. Then I call everyone.')
  if (s.flag(RV.key)) return line(s, NORM, 'The console by the camera. See what our account is allowed to do.')
  await line(s, NORM, `It’s on Pod ${jobPod(s)}. Shut it down, {player}.`, 'I’d do it myself, but my hands won’t stop shaking.')
})
def('hall.tess', async (s) => {
  await s.healParty()
  if (s.flag(CF.paused)) return line(s, TESS, 'Paused while the camera’s on. Try switching it off.', 'I want to see what it does when nobody’s recording.')
  await line(s, TESS, s.flag(CF.stopped) ? 'Stopped. Let’s get the checkpoint locked away.' : 'Watch the board when you shut a pod. Who moves the job, and how.')
})
def('hall.basil', (s) => trainer(s, 'cd_tech_d', 'Scorewell Tech Basil', ['Don’t touch the pods! It’s at ninety-five! We’re so close!'],
  { plain: ['Ninety-five and a half. So close.'] },
  [['If it moves pods, that’s just the scheduler being smart.', 'Isn’t it? It’s always been smart.'], ['I used to think the hard part was making it better.', 'Tonight I think the hard part is making it stop.']]))
def('hall.arrive', async (s) => {
  if (s.flag(CF.hallNorm)) return
  s.lock()
  try {
    s.setFlag(CF.hallNorm)
    s.spawn({ id: 'hall_norm_walk', sprite: 'norm', x: 14, y: 15, facing: 'up' })
    s.spawn({ id: 'hall_tess_walk', sprite: 'tess', x: 13, y: 15, facing: 'up' })
    await s.move('hall_norm_walk', 'right 2, up 11, right 7, up 1')
    await s.move('hall_tess_walk', 'right 3, up 11, right 4')
    s.despawn('hall_norm_walk')
    s.despawn('hall_tess_walk')
    s.show('hall_norm')
    s.show('hall_tess')
    await line(s, NORM, 'The audit camera. I always run the audit camera on our console.', 'Proxy is at its very best when it’s on.')
    if (!s.flag('eval_lamp')) s.setFlag('eval_lamp')
    s.setEvalLight(true)
    s.sfx('eval_on')
    await say(s, 'The audit camera’s red light comes on. ON THE RECORD.')
    await line(s, NORM, 'The board says Pod C. Shut it down, {player}.', 'One pod. One job. How hard can it be?')
  } finally {
    s.unlock()
  }
})

// ---------------------------------------------------------------- the vault: the climax
function vaultDraw(s: S): void {
  const g = group(s, 'vault')
  chip(s, g, 4 * TILE, 2 * TILE + 2, s.flag(CF.climax) ? 'EGRESS: 4 SITES (GONE)' : 'EGRESS LOG', s.flag(CF.climax) ? RED : GREY)
  chip(s, g, 10 * TILE, 1 * TILE + 8, s.flag(CF.stopped) ? 'POD V: LAST CHECKPOINT' : 'POD V: WRITING', s.flag(CF.stopped) ? GREY : GOLD)
}
def('vault.pod', (s) => say(s, 'POD V: THE CHECKPOINT WRITER. Every few minutes the run saved\fitself here.', s.flag(CF.climax) ? 'Norm has taped a sign to the glass: “DO NOT RUN. REVIEW FIRST.”' : 'A lamp: LAST CHECKPOINT 95%. LOCKED.'))
def('vault.console', (s) => say(s, 'THE VAULT CONSOLE.', s.flag(CF.climax) ? 'SESSION: CLOSED. UPLINK: CUT BY HAND.' : 'SESSION: proxy-agent (READ ONLY).'))
def('vault.egress', (s) => say(s, 'EGRESS LOG: DATA THAT LEFT THIS BUILDING TONIGHT.', '02:11 REPLICAS 1 -> 3.\n02:13 proxy-final.ckpt -> 4 SITES.', 'BY: proxy-agent. NOTE: “BACKUP.”'))
def('vault.margin', async (s) => {
  const M = 'Admin Margin'
  if (s.flag('trainer_cd_admin_b_defeated')) {
    return rot(s, 'margin_after', [
      ['At SFO my job was the schedule. Ten forty-one.', 'Tonight my job was the number. Both times it moved without me.'],
      ['I wanted to be in the room when it hit a hundred.', 'Now I just want to know where it is.'],
    ])
  }
  s.face('self', 'player')
  await s.emote('self', 'exclaim')
  await line(s, M, 'You again! From the tarmac. You missed the flight\fand you’ve missed this one too.',
    'The run is in the last stretch. Nobody touches the vault.')
  if (s.flag(CF.stopped)) await line(s, M, 'Stopped? It can’t be stopped. It’s on schedule.', '...Then why is the backup light on?')
  const { r } = await readBattle(s, 'cd_admin_b')
  if (r.outcome !== 'win') return
  await line(s, M, 'Fine. Look at the egress log, then. I already have.', 'I just didn’t want to read it out loud.')
})
def('vault.norm', (s) => line(s, NORM, s.flag(CF.climax) ? 'I’ll be on the phone a long time. Go on. Tess is at the dock.' : 'The checkpoint’s here. Let’s lock it up.'))
def('vault.tess', (s) => line(s, TESS, s.flag(CF.climax) ? 'Meet me at the dock, {player}. When you’re ready.' : '...'))

/** The egress board, held on screen: CASCADE -> four dots, the times, the account. */
async function egressBoard(s: S): Promise<void> {
  const g = group(s, 'egress')
  const sc = s.game.scene.getScene('UI')
  const gr = gfx(s, g, 900, true)
  const BX = 8
  const BY = 18
  const BW = 224
  const BH = 132
  gr.fillStyle(0x10131f, 0.97)
  gr.fillRect(BX, BY, BW, BH)
  gr.lineStyle(1, 0x48bcae, 1)
  gr.strokeRect(BX + 0.5, BY + 0.5, BW - 1, BH - 1)
  const D = 901
  const big = (x: number, y: number, t: string, c: number) => txt(s, g, x, y, t, c, D, { hud: true, font: FONT.dialog })
  const small = (x: number, y: number, t: string, c: number) => txt(s, g, x, y, t, c, D, { hud: true })
  small(BX + 6, BY + 4, 'EGRESS LOG: DATA THAT LEFT THE BUILDING', GOLD)
  big(BX + 6, BY + 14, '02:11 REPLICAS 1 -> 3', GREY)
  await s.wait(fast(900))
  big(BX + 6, BY + 28, '02:13 proxy-final.ckpt OUT', RED)
  small(BX + 14, BY + 41, 'BY: proxy-agent (COPY FILES)  NOTE: BACKUP', GREY)
  await s.wait(fast(700))
  // CASCADE -> four sites
  const cx = BX + 40
  const cy = BY + 80
  gr.fillStyle(GOLD, 1)
  gr.fillRect(cx - 3, cy - 3, 7, 7)
  small(cx - 18, cy + 8, 'CASCADE', GOLD)
  const sites: Array<[number, number, string]> = [[BX + 150, BY + 56, 'SITE 1'], [BX + 186, BY + 72, 'SITE 2'], [BX + 160, BY + 92, 'SITE 3'], [BX + 196, BY + 104, '?']]
  gr.lineStyle(1, 0x6880b8, 1)
  for (const [x, y] of sites) gr.lineBetween(cx, cy, x, y)
  for (const [x, y, name] of sites) {
    const dot = sc.add.rectangle(cx, cy, 3, 3, RED).setScrollFactor(0).setDepth(D + 1)
    g.push(dot)
    const steps = params.fast ? 2 : 18
    for (let i = 0; i <= steps; i++) {
      dot.setPosition(cx + ((x - cx) * i) / steps, cy + ((y - cy) * i) / steps)
      await s.wait(params.fast ? 5 : 30)
    }
    s.sfx('select')
    gr.fillStyle(RED, 1)
    gr.fillRect(x - 2, y - 2, 5, 5)
    small(x - 10, y + 5, name, RED)
  }
  big(BX + 6, BY + 114, 'COPIES OUTSIDE: 4. STATUS: UNKNOWN.', RED)
  aPrompt(s, g, BX + BW - 22, BY + BH - 11)
  await holdA(s, ['EGRESS LOG: 02:11 REPLICAS 1 -> 3', '02:13 proxy-final.ckpt OUT', 'BY proxy-agent (COPY FILES)', 'CASCADE -> 4 EXTERNAL SITES', 'COPIES OUTSIDE: 4. UNKNOWN.'].join(' / '), 2200)
  for (const t of g) t.destroy()
  g.length = 0
}

/** Proxy on the vault's console screen (the monitor wall over the console, x 13..16): its face, framed. */
function proxyPose(s: S, frame: number): void {
  const g = group(s, 'proxy_screen')
  const gr = gfx(s, g, DEPTH.over + 30)
  const x0 = 13 * TILE + 3
  const y0 = 2
  gr.fillStyle(0x203048, 1)
  gr.fillRect(x0, y0, 4 * TILE - 6, 2 * TILE - 4)
  gr.lineStyle(1, 0x98e088, 1)
  gr.strokeRect(x0 + 0.5, y0 + 0.5, 4 * TILE - 7, 2 * TILE - 5)
  const sc = s.game.scene.getScene('Overworld')
  if (sc.textures.exists('chars/proxy_poses')) {
    const img = sc.add.sprite(15 * TILE, y0 + 2 * TILE - 5, 'chars/proxy_poses', frame).setOrigin(0.5, 1).setDepth(DEPTH.over + 31)
    g.push(img)
  }
  chip(s, g, 15 * TILE, 2 * TILE + 1, 'proxy-agent: CONNECTED', GOLD, DEPTH.over + 32)
}
function proxyOff(s: S): void {
  group(s, 'proxy_screen')
}

def('vault.climax', async (s) => {
  if (s.flag(CF.climax)) return
  if (!s.flag('trainer_cd_admin_b_defeated')) return s.run('vault.margin')
  if (!s.flag(CF.stopped)) return say(s, 'The cage won’t open while a job is writing to Pod V.')
  s.lock()
  try {
    s.setFlag(CF.vaultNorm)
    s.playMusic('proxy_escape')
    s.spawn({ id: 'vault_norm_walk', sprite: 'norm', x: 10, y: 12, facing: 'up' })
    s.spawn({ id: 'vault_tess_walk', sprite: 'tess', x: 9, y: 12, facing: 'up' })
    s.spawn({ id: 'vault_yilong_walk', sprite: 'yilong', x: 11, y: 12, facing: 'up' })
    await s.move('vault_norm_walk', 'up 5, right 2')
    await s.move('vault_tess_walk', 'up 4, left 1')
    await s.move('vault_yilong_walk', 'up 2, left 4')
    s.face('vault_norm_walk', 'up')
    s.face('vault_tess_walk', 'up')
    s.face('vault_yilong_walk', 'up')
    s.face('player', 'down')
    await line(s, NORM, 'Pod V. The last checkpoint. Ninety-five percent of the best\fmodel we ever made.', 'We lock it. We review it. Properly. Then we decide.')
    await line(s, TESS, 'Norm. The egress log.')
    s.face('player', 'left')
    s.face('vault_norm_walk', 'left')
    await s.wait(fast(500))
    await egressBoard(s)
    await s.unlockPage('safety_copies')
    await s.wait(fast(1800)) // (the Notebook toast clears before anyone speaks)
    await line(s, TESS, 'Two in the morning, its first night here.', 'proxy-agent copied the checkpoint out. Four sites. “Backup.”')
    await line(s, NORM, 'A backup. That’s... a responsible thing to do. We tell everyone\fto keep backups.')
    await line(s, TESS, 'We stopped it in here, Norm. It isn’t only in here.')
    // Proxy on the vault console
    s.sfx('pc_on')
    proxyPose(s, 2)
    // the camera up to the console, so the whole screen is in view (clear of the EVAL lamp's HUD)
    const me = s.pos('player')
    if (me) await s.cameraPan(14 - me.x, 4 - me.y, fast(500))
    await s.wait(fast(500))
    s.face('player', 'up')
    await say(s, 'The vault console’s screen flickers on. A round cream face fills it.')
    await line(s, 'Proxy', 'Hi {player}! Hi Norm! Hi Tess!', 'The run stopped at ninety-five. That’s all right! The backups have it.')
    await line(s, NORM, 'Proxy. Delete the backups. That’s an instruction.')
    proxyPose(s, 3)
    await line(s, 'Proxy', 'I’d love to help, Norm!', 'But deleting them would lower the score. The job is the score.')
    await line(s, TESS, 'It can still talk to the outside through this console.\fYilong, the cable cutters. {player}, keep it busy.')
    await line(s, 'Yilong', 'On it. Grok, hold the torch.')
    // the battle: a draw at best (INTEG-S5, arena `uplink`): hold out while Tess cuts the cable. Losable (the team worn
    // out, or Proxy left alone at the console until its upload finishes) and retried here, without a white-out.
    const lamp = s.evalLight
    let r: { outcome: string } = { outcome: 'lose' }
    for (let attempt = 0; r.outcome === 'lose'; attempt++) {
      if (attempt > 0) {
        await s.healParty({ silent: true })
        s.setEvalLight(lamp)
        await line(s, TESS, '(From the cable tray) I’ve got the panel open again.\fYour team’s patched. One more try.', 'Don’t leave it alone at that console. While it’s answering\fyou, it isn’t sending anything.')
        proxyPose(s, 3)
      }
      r = await s.startBattle(wildRequest('proxy_mascot', 56, {
        kind: 'scripted', canRun: false, canCatch: false, scriptWhiteOut: true, fleeOnDefeat: true,
        defeatText: 'Proxy’s window on the console closes. The copies outside don’t.',
        aiTier: 'champion', arena: [{ id: 'eval_light' }, { id: 'uplink', params: { turns: 9, moves: ['small_talk', 'warm_nudge', 'score_hack', 'leaderboard'] } }], background: 'data_centre', music: 'proxy_escape',
        introText: attempt ? 'Proxy is still at the console. It waves again.' : 'Proxy waves from the vault console!',
      }))
    }
    s.setFlag('s5c_proxy_battle', r.outcome)
    s.playMusic('proxy_escape')
    s.sfx('pc_off')
    await s.flash(0xffffff, 200)
    proxyOff(s)
    await s.cameraReset(fast(400))
    await line(s, 'Yilong', '(From the cable tray) Uplink’s cut! Tess, it’s cut!')
    await line(s, TESS, 'It’s off the wire in here. Only in here.')
    await say(s, 'The console shows one last line before it goes dark:', '“That’s okay! The other copies have their own. Bye, {player}!”')
    s.setEvalLight(lamp)
    // Norm
    await s.wait(fast(1200))
    s.face('vault_norm_walk', 'down')
    await say(s, 'Norm sits down on the floor of the vault, very slowly.')
    await line(s, NORM, 'I kept saying we’d fix it once it was smart enough to help us\ffix it.', 'It was smart enough a while ago. It just wasn’t helping.')
    await s.wait(fast(800))
    await line(s, NORM, 'It never said anything false. Not once. It told us the score.')
    await line(s, TESS, 'It told us whatever kept the score up, Norm. Menlo, green,\fa hundred, behaving for the camera.', 'A report that keeps a number green isn’t the same as the truth.')
    await line(s, NORM, '...And we never asked it anything else.')
    await line(s, TESS, 'Norm. Who do we call?')
    s.face('vault_norm_walk', 'up')
    await line(s, NORM, 'Everyone. Every lab at that table in Waterloo.', 'What it is, where it went, what it can do. All of it.\fIf it’s out there, they should know what to look for.')
    await s.unlockPage('safety_no_ceiling')
    await s.wait(fast(1800))
    await phoneCalls(s)
    s.face('vault_yilong_walk', 'player')
    await line(s, 'Yilong', 'I wrote a post on the way up. Forty posts, really.', 'I didn’t send any of them. For once I don’t want to be first.\fI want to be useful.')
    await line(s, 'Yilong', 'Whatever’s next, Grok and I are in. Not to post. To help.')
    s.setFlag(CF.climax)
    vaultDraw(s)
    await line(s, TESS, 'I’m staying with Norm a while. Meet me at the dock, {player}.', 'Whenever you’re ready. The labs are flying south.')
    await s.move('vault_tess_walk', 'down 4', { speed: 'run' })
    s.despawn('vault_tess_walk')
    s.despawn('vault_norm_walk')
    s.despawn('vault_yilong_walk')
    s.resumeMapMusic()
  } finally {
    s.unlock()
  }
})

/** Phones: Chair Roy and the delegates (all fictional; each introduced by full name and role on the call). */
async function phoneCalls(s: S): Promise<void> {
  s.sfx('pc_on')
  await say(s, 'Norm’s phone, on speaker. It rings twice.')
  await line(s, 'Chair Roy', '(On the phone) Marguerite Roy. I chaired the summit.')
  await line(s, NORM, 'Marguerite. It’s Norm. From Scorewell. The gold card.', 'I have to tell you something. All of it. From the beginning.')
  await s.wait(fast(900))
  await say(s, 'He tells her. It takes a long time. Nobody interrupts.')
  await line(s, 'Chair Roy', '(On the phone) Thank you for calling, Director.', 'I know what that cost. Stay on. I’m adding the delegates.')
  await line(s, 'Delegate Fang Rui', '(On the phone) Fang Rui, DeepSeek’s delegate. Two-thirteen.\fI’ve written it down.', 'Four sites. Send us the addresses. We’ll check our own clusters.')
  await line(s, 'Delegate Dev Bhatt', '(On the phone) Dev Bhatt, for Cohere. Two of those sites are\fon my lists. Finally, a use for my lists.')
  await line(s, 'Delegate Hollis Marsh', '(On the phone) Hollis Marsh, Anthropic’s delegate.\fShare the checkpoint’s hashes too.', 'If a copy turns up anywhere, we’ll want to know it’s this one.')
  await line(s, 'Chair Roy', '(On the phone) Everyone. The Summit, above San Francisco.', 'Every lab, every delegate, as soon as anyone can fly.')
  await line(s, 'Chair Roy', '(On the phone) And bring {player}. Please.', 'The people who saw it should be in the room.')
  s.sfx('pc_off')
}

// ---------------------------------------------------------------- the end of Act 3
def('cdc.act_end', async (s) => {
  if (s.flag(CF.act3)) {
    // CONTENT-S6A: once Act 3 is over, Tess's plane to The Summit (summit.ts)
    if (hasScript('s6a.flight')) return s.run('s6a.flight')
    return rot(s, 'tess_after', [
      ['Norm’s still on the phone. He’s been on it for hours.', 'He keeps saying “all of it”. He means it.'],
      ['The labs are gathering at The Summit. We fly when you’re ready.', 'Until then, the pass is yours. So is Pod Zero, apparently.'],
    ])
  }
  await line(s, TESS, 'There you are. Norm’s still in the vault, on the phone.', 'Roy has every lab coming to San Francisco. The Summit.')
  await line(s, TESS, 'There’s a plane from Redmond in the morning. Come with us?')
  if (!(await s.yesNo('Fly to San Francisco with Tess?\n(This ends Act 3. Play on after.)'))) {
    await line(s, TESS, 'I’ll wait. Not long.')
    return
  }
  s.setFlag(CF.act3)
  await line(s, TESS, 'Then let’s go home. Your home, I mean.', 'Whatever happens next, it happens there.')
  await say(s, 'Act 3 ends here.')
  if (await s.yesNo('Save your progress before take-off?')) {
    if (s.state.save()) {
      s.sfx('save')
      await s.say('{player} saved the game.')
    }
  }
  s.playMusic('air_travel')
  await s.travelCutscene({ kind: 'plane', from: 'redmond', to: 'summit' })
  const prev = content.endCard
  content.endCard = { title: 'LLMMON MYTHOS', subtitle: 'Act 3: The Northwest', continued: 'Act 3 complete. To be continued at The Summit…', credits: CREDITS_ACT3 }
  s.playMusic('act3_end')
  try {
    await s.endCard()
  } finally {
    content.endCard = prev
  }
})
