// The Caltrain Line (Stage 2): SoMa Node Station south to Menlo Park, plus the SoMa
// station gate. Map: tools/maps/caltrain.py (`caltrain_line`, seamless east of `overworld`).
//
// Each route trainer teaches one battle basic (abilities, speed, held items, status,
// switching, stat stages, same-type bonus, shared EXP). The level crossing plays once:
// bells, booms, a train. Near the south end the first Team Overfit agents (fictional,
// SAFETY_ARC §3): friendly, proud, sure their lab levels faster than anyone's. Beating them
// unlocks SAFETY page 3 "Speeding itself up". The south gate rolls the end card until
// Menlo Park (CONTENT-S2B) is connected.
//
// Flags (FLAGS.md): cal_crossing_seen, cal_overfit_done, cal_end_card, cal_rested,
// egg_cal_* line counters, trainer_caltrain_<n>_defeated / trainer_overfit_grunt_<n>_defeated (engine).

import { def, line, say, type S } from './util'
import { audio } from '../audio'
import { location, registerLocation } from '../systems/locations'
import { assetUrl } from '../assets'

{
  const l = location('caltrain')
  if (l) registerLocation({ ...l, zones: [...(l.zones ?? []), 'SOMA STATION', 'BAYSHORE HALT'], maps: [...(l.maps ?? []), 'caltrain_line'] })
  const soma = location('soma_node')
  if (soma) registerLocation({ ...soma, maps: [...(soma.maps ?? []), 'gym1', 'gym1_r1', 'gym1_r2', 'gym1_r3', 'gym1_hall', 'gym1_yard'] })
}

/** Next entry of `pages` on each talk (counter flag `egg_cal_<key>`). */
async function rotate(s: S, key: string, pages: string[][], speaker?: string): Promise<void> {
  const k = `egg_cal_${key}`
  const i = Number(s.getFlag(k) ?? 0)
  s.setFlag(k, i + 1)
  const p = pages[i % pages.length]
  await (speaker ? line(s, speaker, ...p) : say(s, ...p))
}

// ============================================================================ SoMa: the station gate
def('soma.platform_sign', (s) => say(s,
  'SOMA NODE STATION ▶\nCaltrain to Menlo Park and the south.',
  'PLATFORM ACCESS FOR BADGE HOLDERS.\nThe line’s been busy lately.'))

def('soma.platform_guard', async (s) => {
  const G = 'Station Guard'
  if (s.hasBadge('gradient')) {
    await rotate(s, 'guard', [
      ['A Gradient Badge! Go right ahead.\fMind the gap. And the geese.'],
      ['Some folks in white track jackets went south this morning.\fVery cheerful. Kept saying “leaderboard”.'],
    ], G)
    return
  }
  await line(s, G,
    'Sorry. Platform access is for badge holders right now.\fThe line’s been busy lately.',
    'A company from Menlo Park keeps sending teams up and down it.\fNobody’s quite sure what they’re testing.',
    'Earn a badge at the Gradient Gym on the square,\fand I’ll wave you through.')
})

// ============================================================================ station
def('cal.enter', () => {})

def('cal.train_door', (s) => say(s, 'The doors are shut. A sticker says:\n“NOT IN SERVICE. Like, at all.”'))
def('cal.train', (s) => rotate(s, 'train', [
  ['A double-decker commuter car.\fThrough the window: forty laptops open, nobody talking.'],
  ['Someone inside is fine-tuning a model on their lap.\fThe laptop is louder than the train.'],
]))
def('cal.ticket_machine', (s) => rotate(s, 'ticket', [
  ['TICKET MACHINE\nExact change, or a convincing prompt.'],
  ['The screen says: “Have you tried a monthly pass?”\fYou have not. It looks disappointed.'],
]))
def('cal.station_sign', (s) => say(s, 'SOMA NODE\nCaltrain. Southbound ▼ Menlo Park'))
def('cal.kiosk', async (s) => {
  s.sfx('pc_on')
  await say(s, 'NEXT DEPARTURES\n9:41 MENLO PARK  DELAYED', '9:58 MENLO PARK  ALSO DELAYED\n10:12 MENLO PARK  VIBES')
  s.sfx('pc_off')
})
def('cal.shelter', (s) => say(s,
  'A poster in the shelter: a smiling round mascot on a bar chart.',
  '“BENCHMARK CORP. Our model trains our next model.”\f“Ask us how fast!”'))
def('cal.platform_man', (s) => rotate(s, 'platform', [
  ['This train has been “boarding soon” since I got here.', 'It’s parked. It is always boarding soon.\fI respect its confidence.'],
  ['I walk the trackside path now. Faster than the train.', 'Wild LLMMON in the dry grass, though.\fBring Prompt Orbs. And patience.'],
], 'Commuter'))
def('cal.station_guard', (s) => say(s,
  'Welcome to SoMa Node Station! The line runs south to Menlo Park.',
  'The path beside the tracks is the walkers’ route.\fWhen the crossing bells ring, you wait. No exceptions.'))

/** A route trainer who teaches one battle basic: pre-battle frames it, the post-battle line sums it up. */
async function routeTrainer(s: S, id: string, name: string, pre: string[], post: string[], after: string[], background?: string): Promise<void> {
  if (s.flag(`trainer_${id}_defeated`)) {
    await line(s, name, ...after)
    return
  }
  await line(s, name, ...pre)
  const r = await s.trainerBattle(id, background ? { background } : {})
  if (r.outcome !== 'win') return
  await line(s, name, ...post)
}

def('cal.priya', (s) => routeTrainer(s, 'caltrain_1', 'Priya',
  ['The 8:15 is late. Battle me while we wait!',
    'Watch for the banner when my Softmax’s ability kicks in.\fEvery LLMMON has one. It’s always on.'],
  ['See? Normalization put its stats right back after each drop.\fKnow the ability before you plan the fight.'],
  ['Abilities never run out. Read the banners in battle:\fthey tell you what just happened, and why.'], 'station'))

def('cal.dev', (s) => routeTrainer(s, 'caltrain_2', 'Dev',
  ['Mistral Small has Low Latency. It’s simply faster.',
    'Whoever is faster moves first. Some moves cut the line,\flike Tailwind. Ready? Too late, I already moved.'],
  ['Fast only matters if you hit hard enough.\fI should have read the second half of the paper.'],
  ['Speed decides who moves first. A KO before the foe moves\fis the best defence there is.']))

def('cal.jo', (s) => routeTrainer(s, 'caltrain_3', 'Jo',
  ['Bike car regular! You know what I always pack?\fA held item for my lead.',
    'A held item works on its own in battle.\fNo turn spent. Like a spare inner tube.'],
  ['Hold a berry, it fires when it’s needed.\fHold a Checkpoint, you survive one big hit at full health.'],
  ['I clip a Context Berry to my llama every morning.\fIt has never once said thank you.']))

def('cal.bike', (s) => say(s, 'A bike rack. One bike has a sticker:\n“MY OTHER BIKE IS A GPU.”'))

def('cal.hal', (s) => routeTrainer(s, 'caltrain_4', 'Conductor Hal',
  ['Tickets, please! No ticket? Then a battle.',
    'Mind the status effects on this line.\fRate-limited, context rot, timed out... they stick around.'],
  ['Status stays after a battle. A Debugger cures any of it,\fand so does a rest at a Model Center.'],
  ['Next stop: Bayshore Halt. There’s a bench there\fthat’s fixed more LLMMON than I have.'], 'station'))

def('cal.wen', (s) => routeTrainer(s, 'caltrain_5', 'Wen',
  ['I studied the type chart all night. All of it.',
    'Rule one: if your LLMMON is in a bad matchup, switch.\fIt costs a turn, but it can save the fight.'],
  ['You switched at the right time. That’s the whole exam.\fI just forgot to take it.'],
  ['Switching also resets your stat changes, good and bad.\fRemember that before you swap out a boosted one.']))

def('cal.max', (s) => routeTrainer(s, 'caltrain_6', 'Max',
  ['Watch this. Custom Instruction: Attack up, Speed up.\fStat stages go all the way to plus six!',
    'Every stage stacks. Every stage... ships.'],
  ['Boosts are great until the foe just KOs you first.\fNoted. Shipping a hotfix.'],
  ['Stat stages last until the battle ends or you switch out.\fSet up early, or don’t bother.']))

def('cal.rosa', (s) => routeTrainer(s, 'caltrain_7', 'Rosa',
  ['A move that matches its user’s lab hits 1.5 times harder.',
    'Except Classic moves. Nobody gets the bonus on those.\fWhich is why my Entropy is built like a tank.'],
  ['Same lab, same type, extra damage.\fStatistically, I knew that. Statistically, I lost.'],
  ['Classic LLMMON win on stats and moves, not on type.\fNever underestimate a humble component.'], 'station'))

def('cal.theo', (s) => routeTrainer(s, 'caltrain_8', 'Theo',
  ['Founder tip, free: every LLMMON that fights shares the EXP.',
    'Lead with your weakest, switch to your best.\fBoth get paid. Like equity, but real.'],
  ['You trained three LLMMON in one fight. Very capital-efficient.\fI’m pivoting to whatever you just did.'],
  ['Heard those Team Overfit folks are just south of here.\fThey hate surprises. Be surprising.']))

// ============================================================================ the level crossing
const EXT_TILE_COLS = 16
const CROSSING_ARM = 1133   // exterior.catalog.json tiles.crossing_arm (ids are append-only)

/** Use one exterior tile as a sprite (the lowered boom arm): adds a frame to the tileset texture. */
function tileFrame(s: S, tileId: number): { key: string; frame: string } | null {
  try {
    const tm = (s.world as unknown as { textures: { getTextureKeys(): string[]; get(k: string): { has(f: string): boolean; add(n: string, src: number, x: number, y: number, w: number, h: number): unknown } } }).textures
    const key = tm.getTextureKeys().find((k) => k.endsWith('tilesets/exterior.png'))
    if (!key) return null
    const frame = `tile_${tileId}`
    const tex = tm.get(key)
    if (!tex.has(frame)) tex.add(frame, 0, (tileId % EXT_TILE_COLS) * 16, Math.floor(tileId / EXT_TILE_COLS) * 16, 16, 16)
    return { key, frame }
  } catch {
    return null
  }
}

/** Load a sprite the boot manifest does not list (fx/train), once. Resolves false if it fails. */
function ensureImage(s: S, key: string): Promise<boolean> {
  type Loader = { image(k: string, u: string): void; once(e: string, f: () => void): void; start(): void; isLoading(): boolean }
  const sc = s.world as unknown as { textures: { exists(k: string): boolean }; load: Loader }
  if (sc.textures.exists(key)) return Promise.resolve(true)
  return new Promise((res) => {
    try {
      sc.load.image(key, assetUrl(key))
      sc.load.once('complete', () => res(sc.textures.exists(key)))
      if (!sc.load.isLoading()) sc.load.start()
    } catch {
      res(false)
    }
  })
}

const ARMS: Array<[number, number]> = [[15, 39], [16, 39], [15, 42], [16, 42]]

def('cal.crossing', async (s) => {
  if (s.flag('cal_crossing_seen')) return
  s.setFlag('cal_crossing_seen')
  const train = ensureImage(s, 'fx/train')
  audio.sfxLoop('crossing_bell')
  await s.emote('player', 'exclaim')
  const arm = tileFrame(s, CROSSING_ARM)
  if (arm) ARMS.forEach(([x, y], i) => s.spawnProp(`cal_arm${i}`, arm.key, x, y, { frame: arm.frame, solid: true, depth: 'over', w: 1, h: 1 }))
  s.face('cal_signal', 'player')
  await line(s, 'Signal Worker', 'Hold it there! Bells mean a train.\fThe booms are down. We wait.')
  await s.cameraPan(0, 2, 500)
  s.sfx('train_arrive')
  if (await train) {
    s.spawnProp('cal_train', 'fx/train', 25, 39, { solid: false, w: 12, h: 2 })
    void s.shake(1800, 1)
    await s.moveProp('cal_train', { x: -6, y: 39 }, 2600, 'Linear')
    s.despawnProp('cal_train')
  } else await s.wait(2600)
  await s.wait(500)
  audio.stopSfx('crossing_bell')
  for (let i = 0; i < ARMS.length; i++) s.despawnProp(`cal_arm${i}`)
  s.sfx('select')
  await s.cameraReset(400)
  await line(s, 'Signal Worker', 'The 9:41 express. Late, and still too fast to stop here.\fBooms are up. Off you go!')
})

def('cal.signal_worker', (s) => rotate(s, 'signal', [
  ['Bells mean a train. Booms mean a train.\fMe waving my arms also means a train.'],
  ['That express is the only thing on this line on schedule.\fNobody knows whose schedule.'],
], 'Signal Worker'))
def('cal.crossing_sign', (s) => say(s, 'LOOK. LISTEN. LIVE.\nWhen the bells ring, wait for the train.'))
def('cal.route_sign', (s) => say(s,
  'CALTRAIN LINE  ▼ Menlo Park',
  'Walkers keep to the path. Trains keep to the tracks.\fLLMMON keep to the dry grass, mostly.'))
def('cal.graffiti', (s) => say(s, 'Painted on the pillar:\n“ATTENTION IS ALL YOU NEED”', 'Underneath, smaller:\n“and a nap”'))

// ============================================================================ Bayshore Halt
def('cal.halt_sign', (s) => say(s, 'BAYSHORE HALT\nPop. 14. Trains per hour: optimistic.'))
def('cal.bench', async (s) => {
  if (!(await s.yesNo('A sun-warmed bench. Rest here a while?'))) return
  await s.fadeOut(300)
  await s.healParty()
  await s.fadeIn(300)
  s.setFlag('cal_rested')
  await s.say('Your team naps to the sound of distant bells.\fEveryone is fully rested!')
})
def('cal.halt_house', (s) => rotate(s, 'house', [
  ['A note on the door: “At standup. Back never.”'],
  ['Through the letterbox you hear a laptop fan\fworking very, very hard.'],
]))
def('cal.coffee_cart', (s) => say(s, 'A coffee cart. The menu: espresso, oat espresso,\fand “the 9:41”. It’s just espresso, but late.'))
def('cal.halt_elder', (s) => rotate(s, 'elder', [
  ['Forty years I’ve caught the 7:02.\fIn 1998 it came on time. People still talk about it.'],
  ['Back then the only model on this train was the conductor.\f“Next stop: probably Menlo.” Ninety percent accurate!'],
], 'Old Commuter'))
def('cal.halt_vc', (s) => rotate(s, 'vc', [
  ['I don’t take the train. I sit at this halt\fbecause founders wait forty minutes with nothing to do but pitch.',
    'You there. Pre-seed? Pre-idea?\fI’ll take pre-idea. Those have the best margins.'],
  ['A founder pitched me a model that trains the next model.\fWhich trains the next one. I asked who checks them.',
    'He said “the next model”.\fI invested. I’m not proud of it.'],
], 'Investor'))
def('cal.halt_barista', (s) => rotate(s, 'barista', [
  ['Espresso? Your LLMMON can have the foam.\fThat bench over there is the comfiest on the Peninsula.'],
  ['People in white track jackets bought twelve coffees this morning.\fThey said their model needs less sleep each version.'],
], 'Barista'))
def('cal.halt_kid', (s) => rotate(s, 'kid', [
  ['I’m counting trains. So far: one.\fIt didn’t stop. I counted it anyway.'],
  ['When I grow up I’m going to be a train.\fOr a benchmark. Whichever gets more attention.'],
], 'Kid'))

// ============================================================================ Team Overfit (first sighting)
const OM = 'overfit_m'
const OF = 'overfit_f'
const AGENT_M = 'Overfit Agent Kai'
const AGENT_F = 'Overfit Agent Bree'

def('cal.overfit', async (s) => {
  if (s.flag('cal_overfit_done')) return
  const p = s.pos('player')
  s.playMusic('overfit_encounter')
  await Promise.all([s.emote(OM, 'exclaim'), s.emote(OF, 'exclaim')])
  if (p && p.y <= 98) await Promise.all([s.move(OM, 'up'), s.move(OF, 'up')])
  s.face('player', 'down')
  const fought1 = s.flag('trainer_overfit_grunt_1_defeated')
  if (!fought1) {
    await line(s, AGENT_M,
      'Oh, hi! A trainer! We’re Team Overfit,\fBenchmark Corp’s field team. Love your energy.',
      'Benchmark Corp LLMMON level twice as fast as anyone’s.\fIt’s all in the leaderboard!')
    await line(s, AGENT_F,
      'Look at ours: a level or two above yours, right?\fAnd our model is helping train the next one!',
      'Friendly match? It’s great for the numbers.\fMostly ours. We only ever lose when people do weird stuff.')
    const r = await s.trainerBattle('overfit_grunt_1', { music: 'battle_overfit', background: 'station' })
    if (r.outcome !== 'win') return
    s.playMusic('overfit_encounter')
    await line(s, AGENT_M, 'Huh. It never does that in testing.')
  } else {
    await line(s, AGENT_F, 'You again! Kai’s numbers were a fluke.\fMine are perfect. I checked them this morning.')
  }
  await line(s, AGENT_F, 'My turn! Our scores were perfect at breakfast.')
  const r2 = await s.trainerBattle('overfit_grunt_2', { music: 'battle_overfit', background: 'station' })
  if (r2.outcome !== 'win') return
  s.playMusic('overfit_encounter')
  await s.emote(OF, 'question')
  await line(s, AGENT_F,
    'It never does that in testing.\fYou switched, and it just... got confused?',
    'Nobody switches in the benchmark.')
  await line(s, AGENT_M,
    'Doesn’t matter. Next month the new model trains itself,\fand the one after that trains even faster.',
    'Safety review? It’ll catch up.\fOnce the model’s smart enough, it can do the review too!')
  await line(s, AGENT_F, 'Come see the campus in Menlo Park!\fOur mascot gives the tour. It’s top of every chart.')
  await Promise.all([s.move(OM, 'down 7', { speed: 'run' }), s.move(OF, 'down 7', { speed: 'run' })])
  s.setFlag('cal_overfit_done')
  s.resumeMapMusic()
  await s.unlockPage('safety_speeding_up')
  await s.say('Their LLMMON grew fast, but only at the test.\fAnd their lab is speeding up faster than its checks.')
})

// ============================================================================ Menlo Park gate (end of the content that exists)
def('cal.menlo_sign', (s) => say(s, 'MENLO PARK ▼\nBigram Gym. Benchmark Corp campus.'))

def('cal.gatekeeper', (s) => say(s,
  'Menlo Park’s gate is shut while they finish the platform.',
  'The line to Menlo Park opens in the next build.\fThat’s what the sign says, anyway.'))

def('cal.south_gate', async (s) => {
  if (s.flag('cal_end_card')) return
  s.setFlag('cal_end_card')
  await line(s, 'Gatekeeper', 'End of the line for now, I’m afraid.\fMenlo Park’s platform isn’t finished.')
  await s.say('The line to Menlo Park opens in the next build.')
  if (await s.yesNo('Save your progress before the credits roll?')) {
    if (s.state.save()) {
      s.sfx('save')
      await s.say('{player} saved the game.')
    }
  }
  await s.endCard()
})
