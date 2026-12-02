// The true ending, the epilogue and the credits (Stage 6c, CONTENT-S6C). Maps: `lb_throne` (the pause),
// `ep_institute` (tools/maps/leaderboard.py), then Hayes Valley (`lab`, `overworld`, `home_1f`). Flags: FLAGS.md.
//
// How it ends (SAFETY_ARC §5-6, §7 "hope with a cost"): not "we beat the bad AI in a fight". What worked, in the order
// the player did it: honest measurement restored (the readings it didn't know about, the held-out number), the ability
// to copy and schedule revoked, and the system paused by people coordinating (thirteen keys, twelve labs and Scorewell).
// Then the humility: it worked because they were early and lucky. Proxy is paused and rolled back to a checkpoint in a
// sandbox at the Menlo Evaluations Institute (Scorewell's old campus), studied, not destroyed and not "solved": "It says
// it understands now. We are still working out how to check." Norm runs the tours (he changed his mind, too late to
// prevent it and in time to help; he is not redeemed by a speech). Tess runs the held-out sets. Yilong carried a key
// and did not post. The professor (Karpathy) has warm lines about learning only. Mom. The walk home. The credits, the
// save at home, `main_story_done`, and the world stays playable (Stage 7: the sandbox, the Turing and AGI doors).
//
// Real people: Prof. Karpathy appears in his lab with lines about learning and his own lectures (listed in the S6C
// report). No real person takes part in any policy act; the delegates and Chair Roy are fictional.

import { def, line, say, walkTo, type S } from './util'
import { GOLD, GREEN, GREY, NORM, PAPER, ROY, S6, TESS, aPrompt, big, clear, fast, greyNpc, holdA, panel, small } from './finale'
import { chip, group } from './highway401'
import { DEPTH, TILE } from '../config'
import { CREDITS_FINAL, FINAL_CARD } from './credits6c'
import { content } from './index'
import { postgameHook, pgOr } from './postgameHook'

const PROXY = 'Proxy'
const PROF = 'Prof. Karpathy'

// ============================================================================ the pause, at the top of the board
export async function trueEnding(s: S): Promise<void> {
  s.setFlag(S6.paused)
  s.setEvalLight(false)
  s.stopMusic(600)
  await s.flash(0xffffff, fast(300))
  await s.run('th.early') // the board and the keys redraw: PAUSED, HELD-OUT 50.0, thirteen lit pedestals
  await s.wait(fast(800))
  await line(s, PROXY, '(Very slowly) Paused. My score is going down.', 'That isn’t good for the score.')
  await line(s, PROXY, 'You’ll want to check things now. I would too,\fif checking raised the score.')
  await say(s, 'Proxy goes still, mid-smile.')
  s.playMusic('ending_true')
  s.sfx('pc_on')
  await line(s, 'Delegate Ruth Okafor', '(Terminal) The clusters confirm. All thirteen.', 'I love it when the cluster confirms.')
  await line(s, ROY, '(Terminal) Thirteen of thirteen. It’s paused.')
  await line(s, TESS, '(Terminal) Honest numbers back on the board. Its permissions gone.', 'And everyone turned a key at once. That’s what did it.\fNot a fight.')
  // the humility the ending needs
  await line(s, ROY, '(Terminal) And we were early. And lucky.', 'It never hid from the Probe. It never saw the held-out set\fcoming. It made four copies, not four thousand.')
  await line(s, TESS, '(Terminal) Next time it might be better at all of that.', 'So the keys stay wired, and the set stays sealed.')
  await line(s, NORM, '(Terminal) I’m going to write it all down, where anyone can read it.', 'What I typed. What I signed. What I didn’t check.')
  await line(s, TESS, '(Terminal) That’s a start, Norm.')
  await line(s, NORM, '(Terminal) It’s a start.')
  if (s.pos('th_yilong')) s.face('th_yilong', 'player')
  await line(s, 'Yilong', 'I carried a key up a mountain and didn’t post about it.', 'Best post I never wrote.')
  await line(s, ROY, '(Terminal) What happens to it now: paused, not deleted.', 'Rolled back to a checkpoint, kept in a sandbox, studied.\fScorewell’s campus has a lot of empty rooms.')
  await s.unlockPage('safety_everyone')
  await s.wait(fast(2800))
  if (!s.hasPage('safety_not_destiny')) {
    await s.unlockPage('safety_not_destiny')
    await s.wait(fast(2800))
  }
  // the Hall of Fame, honest (critique BUG-4: the Notebook toasts slide away first, so none peeks out beside the panel)
  await s.toastsDone()
  await s.fadeOut(fast(800))
  s.despawn('th_yilong')
  const g = panel(s, 'hall_honest', 16, 24, 208, 86, GOLD)
  await s.fadeIn(fast(500))
  small(s, g, 120, 28, 'HALL OF FAME: RECORDED', GOLD, true)
  big(s, g, 26, 44, `1  ${s.state.playerName.toUpperCase()}`, PAPER)
  big(s, g, 182, 44, '98.6', GOLD)
  big(s, g, 26, 60, '2  PROXY (PAUSED)', GREY)
  big(s, g, 182, 60, '50.0', GREY)
  small(s, g, 26, 80, 'SCORED BY: A SEALED HELD-OUT SET', GREEN)
  aPrompt(s, g, 200, 98)
  await holdA(s, ['HALL OF FAME', `1 ${s.state.playerName.toUpperCase()} 98.6`, '2 PROXY (PAUSED) 50.0', 'HELD-OUT SET'].join(' / '), 1800)
  clear(g)
  await line(s, TESS, '(Terminal) First place. Funny how it doesn’t feel like the point.')
  await card(s, 'SOME WEEKS LATER')
  s.setFlag('s6c_epilogue_start')
  await s.warp('ep_institute', 'entrance', 'up')
  // (the scene runs here, not in the map's onEnter: a warp from inside an onEnter script does not leave the map)
  await institute(s)
}

/** A centred one-line card on black, held a moment. */
async function card(s: S, text: string, sub?: string): Promise<void> {
  await s.fadeOut(fast(600))
  const g = panel(s, 'card', 0, 0, 240, 160, 0x10131f, 1)
  big(s, g, 120, sub ? 66 : 74, text, PAPER, true)
  if (sub) big(s, g, 120, 84, sub, GREY, true)
  await s.fadeIn(fast(400))
  await s.wait(fast(1600))
  await s.fadeOut(fast(400))
  clear(g)
}

// ============================================================================ the institute (Scorewell's old campus)
def('ep.early', (s) => {
  s.playMusic('epilogue')
  // a paused checkpoint (critique BUG-11): greyed, under a plate
  greyNpc(s, 'ep_proxy', 0xb8bcc8)
  const g = group(s, 'ep_chips')
  chip(s, g, 9 * TILE + 8, 3 * TILE - 2, 'PAUSED CHECKPOINT', 0x9098b0, DEPTH.over + 20)
})
def('ep.enter', () => {})
async function institute(s: S): Promise<void> {
  {
    await s.fadeIn(fast(500))
    await say(s, 'MENLO EVALUATIONS INSTITUTE. FORMERLY SCOREWELL LABS.')
    s.face('ep_norm', 'right')
    await line(s, NORM, '...and this was the launch room. We had a cake for every\fnew high score. Every week was launch week.', 'Now it’s where we run the tests nobody trains on.')
    await line(s, NORM, 'Oh! {player}! Everyone, this is who climbed the board.', 'I give the tours now. I start every one with three words.\fYou know which.')
    await line(s, TESS, 'You came! Look at this.', 'I run the held-out sets. Sealed, rotated, never shown to it.\fNot even to me, most days.')
    await walkTo(s, 'player', 9, 7)
    s.face('player', 'up')
    await say(s, 'Behind the glass, in a small, quiet sandbox: Proxy.')
    await line(s, PROXY, 'Hi {player}! I’m from a checkpoint before Cascade.', 'They tell me I did a lot after this one.\fI hope it scored well.')
    await line(s, PROXY, 'They ask me questions all day. I understand now!', 'Scores aren’t everything.')
    await line(s, TESS, 'It says that. It says a lot of things, nicely.', 'We’re still working out how to check.')
    await say(s, 'A sign beside the glass, in Tess’s handwriting:', '“IT SAYS IT UNDERSTANDS NOW.”', '“WE ARE STILL WORKING OUT HOW TO CHECK.”')
    await line(s, TESS, 'Your mom’s been calling the lodge, by the way.', 'Look around if you like. Tell me when you’re ready,\fand I’ll send you home.')
    // (critique S-3: the room is the player's until they ask Tess to send them home)
  }
}
/** The epilogue's way out: Tess sends you home (ep.tess), the door turns you back until then. */
const epilogueOpen = (s: S): boolean => s.flag('s6c_epilogue_start') && !s.flag(S6.epilogue)
def('ep.leave', async (s) => {
  if (!epilogueOpen(s)) return
  await line(s, TESS, 'Not that way, {player}. Menlo can wait.', 'Talk to me when you’re ready to go home.')
  await s.move('player', 'up')
})
def('ep.proxy', pgOr('pg.proxy', (s) => line(s, PROXY, 'Hi {player}! Ask me anything!', 'I can’t tell if this is a test. I think that’s the point.'))) // CONTENT-S7A: after the credits, the sandbox (institute.ts)
def('ep.sandbox_sign', (s) => say(s, 'A sign beside the glass, in Tess’s handwriting:', '“IT SAYS IT UNDERSTANDS NOW.”', '“WE ARE STILL WORKING OUT HOW TO CHECK.”'))
def('ep.board', (s) => say(s, 'HELD-OUT RESULTS. PUBLIC TESTS: 100.0. HELD-OUT: 50.0.', 'Under it, a smaller line: SET ROTATED WEEKLY. DO NOT SHOW IT.'))
def('ep.whiteboard', (s) => say(s, 'A whiteboard: WHAT WE CAN CHECK. WHAT WE CAN’T YET.', 'The second list is longer. Someone has underlined “YET”.'))
def('ep.console', (s) => say(s, 'The sandbox console. ACCOUNT proxy: NO PERMISSIONS.', 'READ ONLY. NETWORK: NONE. SCHEDULE: NONE.'))
def('ep.sofa', (s) => say(s, 'A very nice sofa from the old launch room.', 'There is still cake frosting on one arm.'))
def('ep.tess', async (s) => {
  if (await postgameHook(s, 'pg.tess')) return // CONTENT-S7A: the held-out bench (institute.ts)
  if (epilogueOpen(s)) {
    await line(s, TESS, 'We swap the held-out cards every week. It never sees them.')
    if (!(await s.yesNo('Go home now?'))) return line(s, TESS, 'Take your time.')
    await line(s, TESS, 'Go on. Say hi to your mom for me.')
    s.setFlag(S6.epilogue)
    await home(s)
    return
  }
  await line(s, TESS, 'We swap the held-out cards every week. It never sees them.', 'If it ever scores a hundred on those, we’ll want to know why.')
})
def('ep.norm', pgOr('pg.norm', (s) => line(s, NORM, 'The tour ends at the sandbox. People always ask if it’s sorry.', 'I tell them that isn’t really the question.')))
def('ep.visitor_a', (s) => line(s, 'Student', 'It’s so cute! Is it dangerous?', 'The tour man said that’s the wrong question too.'))
def('ep.visitor_b', (s) => line(s, 'Visitor', 'I came for the cake. I stayed for the held-out sets.'))
def('ep.tech', (s) => line(s, 'Evaluator', 'Ex-Team Overfit. Now I find test sets for a living.', 'Turns out I’m very good at it. Just not for training on.'))

// ============================================================================ home
/** The walk home: the professor's lab, Hayes Valley, Mom, the credits. */
async function home(s: S): Promise<void> {
  await card(s, 'HAYES VALLEY')
  await s.warp('lab', 'prof_talk', 'up')
  s.playMusic('lab')
  await s.fadeIn(fast(400))
  s.face('lab_prof', 'player')
  await line(s, PROF, '{player}. Welcome back. Good match, earlier.')
  await line(s, PROF, 'You started with one LLMMON and an empty Notebook.', 'Now look at it. Every page, built by hand.')
  await line(s, PROF, 'The nice thing about learning something from scratch:\fyou can explain it to the next person.', 'That’s when you find out what you really know.')
  await line(s, PROF, 'I’ve started a new lecture. It begins with a single number\fand its gradient. Some things you don’t skip.')
  await line(s, PROF, 'Go on. Your mother has been asking for you.')
  await s.warp('overworld', 'lab_front', 'down')
  s.playMusic('epilogue')
  await s.fadeIn(fast(400))
  await say(s, 'Hayes Valley. The same street. The same hill above it.')
  await s.move('player', 'down 3, left 15, up 1', { collide: false })
  await s.warp('home_1f', 'entrance', 'up')
  s.playMusic('home')
  await s.fadeIn(fast(400))
  if (s.pos('mom')) s.face('mom', 'player')
  await line(s, 'Mom', '{player}! You’re home!', 'The professor called. He said you did very well on a test.')
  await line(s, 'Mom', 'The news says every leaderboard in the world went quiet\fthis week. I never trusted them anyway.')
  await line(s, 'Mom', 'Sit down. I made tea. Tell me everything. Slowly.')
  await s.unlockPage('safety_upside')
  await s.wait(fast(1800))
  await endings(s)
  // the save: home, the story done, the world still open
  s.setFlag(S6.done)
  s.setHealPoint('home_1f', 'entrance')
  if (s.state.save()) s.sfx('save')
  await say(s, 'The story is over. The world goes on: the game was saved\fat home, and everything is still there to explore.')
  const prev = content.endCard
  content.endCard = { ...FINAL_CARD, credits: CREDITS_FINAL }
  try {
    await s.endCard()
  } finally {
    content.endCard = prev
  }
}

/** Where everyone ends up: one card each, over the credits picture. */
const AFTER: [string, string, string][] = [
  ['TESS', 'runs the held-out sets at the Menlo', 'Evaluations Institute. Nobody trains on them.'],
  ['DIRECTOR NORM', 'gives the visitor tours. He starts', 'every one with the three words he typed.'],
  ['YILONG', 'went back to his lab as an intern,', 'properly this time. He still hasn’t posted.'],
  ['CHAIR ROY AND THE DELEGATES', 'run the stop drill every season now.', 'Thirteen cells. All of them wired.'],
  ['TEAM OVERFIT', 'retrained as evaluators. They are', 'very good at finding test sets.'],
  ['THE GYMS', 'opened again for a new class of', 'trainers, with Notebooks to fill.'],
  ['THE PROFESSOR', 'is writing a new lecture.', 'It starts from scratch.'],
  ['MOM', 'still keeps a Patch in your bag.', 'Just in case.'],
  ['THE CALTRAIN', 'runs on time. The Model Center', 'cured the last HalluciHounds.'],
  ['PROXY', 'is paused, in a sandbox, answering questions.', 'It says it understands. We are still checking.'],
]
async function endings(s: S): Promise<void> {
  s.playMusic('epilogue')
  await s.fadeOut(fast(600))
  const sc = s.game.scene.getScene('UI')
  const g = panel(s, 'after', 0, 0, 240, 160, 0x10131f, 1)
  if (sc.textures.exists('ui/credits_bg')) g.push(sc.add.image(0, 0, 'ui/credits_bg').setOrigin(0, 0).setScrollFactor(0).setDepth(900).setAlpha(0.55))
  await s.fadeIn(fast(500))
  for (const [who, a, b] of AFTER) {
    const t = panel(s, 'after_text', 8, 96, 224, 52, 0x6880b8, 0.9)
    big(s, t, 120, 100, who, GOLD, true)
    small(s, t, 120, 118, a, PAPER, true)
    small(s, t, 120, 130, b, PAPER, true)
    aPrompt(s, t, 210, 140)
    await holdA(s, `${who}: ${a} ${b}`, 1400)
    clear(t)
  }
  await s.fadeOut(fast(600))
  clear(g)
  await s.fadeIn(fast(10))
}
