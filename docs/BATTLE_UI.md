# BATTLE-UI

The battle presentation on top of BATTLE-CORE (`docs/BATTLE_API.md`), plus the
starter-select screen.

```
src/game/scenes/BattleScene.ts        the scene: flow, event playback, menus, state hand-off
src/game/scenes/StarterSelectScene.ts satchel + three Prompt Orbs
src/game/battle/ui/constants.ts       layout (px) + timings (ms) + type colours: the tuning knobs
src/game/battle/ui/Stage.ts           field, sprites, HUDs, pips; intro/throw/pop/hit/faint/catch anims
src/game/battle/ui/Hud.ts             HP/EXP plates (drain, countdown, status tag, level flash, bob)
src/game/battle/ui/anims.ts           move animations (one per `anim` key, tinted by type)
src/game/battle/ui/menus.ts           command 2x2, move menu, level-up window, forget-move screen
src/game/battle/ui/util.ts            promise tweens/waits, generated FX textures, text fitting
src/game/battle/ui/starterSelect.ts   launchStarterSelect() for scripts
src/game/battle/ui/arena.ts           rule plate + first-time card, phase banner, ability banner, held-item pops,
                                      bigram table, token meter, temperature dial, EVAL lamp, keyholes, Probe caption
src/game/battle/ui/learn.ts           the "forget a move?" flow (battle + evolution scene)
src/game/battle/ui/shoulder.ts        L / R for the dial (Q/E or PageUp/PageDown, gamepad LB/RB)
src/game/battle/ui/evolution.ts       launchEvolution() for evolution items / scripts
src/game/scenes/EvolutionScene.ts     the evolution sequence (battle- or item-driven)
tools/playtest/battle_kit.cjs         one scripted fight per arena rule + evolutions + finale, headless
```

## Launching a battle

Use the engine, which runs the transition and the white-out:

```ts
await s.startBattle(request)          // ScriptApi (or s.wildBattle / s.trainerBattle / s.tutorialBattle)
await __llmmon.battle(request)        // debug hook (?debug=1)
```

Directly (plan §4.6): `scene.scene.launch('Battle', { request, onDone })`. The engine
leaves its UI fader black underneath; the battle fades itself in, and after its own
fade-out it calls `onDone(result)` and stops itself.

What the battle scene does with state (do not repeat it in scripts):

- the core mutates `state.party` (HP, PP, status, EXP, level, moves) and `state.bag`;
- `result.prize` is added with `state.addMoney`;
- a caught mon goes to `state.addMon` (party, or box when full) + `markSeen` / `markCaught`;
- every enemy sent out is `markSeen`;
- after a catch: "Give a nickname to the caught X?" YES/NO (phase `nickname-yesno`) →
  ENGINE `NameEntryScreen` (phase `nickname`, max 10; empty or the species name = no nickname)
  → `mon.nickname`; then the PromptDex line (first catch, `dex_register` sfx);
- with a full party the catch adds "X was sent to storage." (`addMon` puts it in `state.box`);
- `lose` is just reported: the engine white-outs unless `request.safety`.

Kinds: `wild` (darkened slide-in, lights up, can run/catch), `trainer` (trainer slides
in with party pips, throws; reappears with the lose line + prize), `scripted`
(wild-style intro, `introText`, no run/catch, `safety` = can't lose; with
`fleeOnDefeat` the defeated enemy staggers and dashes off right, and `defeatText` replaces "X fainted!").

Playtest hook: with `?debug=1`, `__llmmon.battleInfo()` returns `{ phase, text, box,
prompt, outcome, view }` while a battle runs. `phase` is one of `intro`, `text`,
`text-wait` (waiting for A), `command`, `nickname-yesno`, `nickname`, `moves`, `party`, `bag`, `bag-party`, `anim`,
`damage`, `faint`, `exp`, `levelup`, `learn-yesno`, `learn-pick`, `learn-stop`,
`catch`, `playback`, `evolve`, `end`. `battleInfo().arena` adds the presentation state (plate, table open,
dial, lamp, budget, tamper `{ hp, labels, lie, probed }`, `offScript`, enemy `idle`) and `disabled` (greyed commands).
While the evolution scene runs, `__llmmon.evolutionInfo()` → `{ phase: 'intro'|'text'|'morph'|'done'|'cancelled'|'learn*'|'end', text, box, from, to, evolved }`. `?fast=1` zeroes every animation/hold (A is still needed on
`text-wait` lines; a whole battle takes ~2 s of mashing A).

## Starter select

```ts
import { launchStarterSelect } from '../battle/ui/starterSelect'
const id = await launchStarterSelect(s.game)   // 'claude_fable' | 'gpt_5_5' | 'glm'
```

or (what `content/story.ts` `chooseStarter` already does):
`game.scene.run('StarterSelect', { starters?, onDone: (id) => … })`.
The scene fades in over whatever is on screen, ←/→ picks an orb (it hops; the creature
fades in above it with name plate, type chip and its PromptDex line), A asks
"So, you want X, the T-type LLMMON?" YES/NO; YES fades out, reveals the field again and
resolves. B does nothing (the choice can't be skipped). It does not give the mon —
the script does. `__llmmon.starterInfo()` → `{ phase: 'browse'|'confirm'|…, index, id }`.

## Text pacing

Every core `text` event goes through `BattleScene.classify`:

- **wait** (▼, A to continue): the opening line, `appeared!` / `would like to battle!`,
  learned / did not learn, `Gotcha!`, PromptDex line, prize, trainer lose lines,
  "Got away safely!", "Can't escape!", white-out lines, catch-failure lines, the last
  line before `battle_end`.
- **auto**: everything else types out and stays for `TIMING.textHold` (fainted: +300 ms);
  the next animation starts right away while the line stays visible, and the hold is
  only paid before the *next* line or menu. Holding A/B skips holds and speeds typing.
- **held**: lines followed by an interactive step (level-up window, learn-move prompt).

Add a regex to `WAIT_LINES` in `BattleScene.ts` to make a new core line wait for A.

## Tuning constants (`constants.ts` → `TIMING`)

| knob | default | effect |
| --- | --- | --- |
| `slideIn` | 720 | platforms + sprites slide in (enemy side from the right edge, player side from the left, staggered: they never cross) |
| `litUp` | 220 | wild mon brightens from its dark intro tint |
| `hudSlide` | 220 | HUD plates / pips slide |
| `textHold` | 390 | auto line hold after it finishes typing |
| `hpMsPerPx`, `hpMinMs` | 15, 200 | HP drain speed (48 px bar) |
| `expFullMs`, `expMinMs` | 900, 300 | EXP fill for a full bar |
| `hitBlinks`, `faintMs` | 3, 320 | hit blink count; faint slide |
| `throwMs`, `popMs` | 460, 220 | orb arc; mon pop-out |
| `shakeGapMs`, `shakeMs` | 430, 360 | catch wobble rhythm |
| `trainerSlide`, `fadeOut`, `screenFade` | 300, 320, 140 | trainer slides, end fade, bag/party fades |

Battle text types 1.5x faster than field dialogue (an extra typewriter tick every other
frame) and "What will X do?" appears instantly. A move animation, faint drop or orb throw
starts as its line ("X used Y!", "X fainted!", "You threw…") begins typing.

Measured (seed 7, 350 ms input cadence): 3-turn wild ≈ 20 s; two-mon trainer (7 turns)
≈ 49 s; catch sequence ≈ 5 s. With `?fast=1`: 1.5–4.5 s.

`LAYOUT` holds every screen position (sprites, platforms, plates, menus) and matches
`tools/art/sprites/preview/battle_0_*_4x.png`. HUD text anchors are in `Hud.ts` (`SPEC`).

## Move animations

`anims.ts`: `MOVE_ANIMS[anim]` is an async function receiving an `AnimCtx`
(`scene, stage, side, target, color, particle, moveId`). The `anim` key comes from the
move data (`strike quick heavy beam burst wave glitch buff debuff status heal`), the
colour from `TYPE_COLOR[moveType]`, the particle texture from `TYPE_PARTICLE[moveType]`
(`bfx/*`, generated in `util.ts`, white with a dark rim so the tint shows).

- One move looking different: add `MOVE_OVERRIDES.my_move = { anim?, color?, particle? }`.
- A brand-new effect: write `const zap: AnimFn = async (c) => { … }` with the helpers
  (`lunge`, `impact`, `particles`, `overlay`, `animate`, `tween`, `wait`), add it to
  `MOVE_ANIMS` under a new key and point the move (or an override) at it.
- New particle: add a pixel map to `ensureFxTextures` (`makeTex(scene, 'bfx/x', rows, palette)`).

Hits (blink + shake, `hit`/`hit_super`/`hit_weak`), stat arrows, status swirls,
faint, throws and catches live in `Stage.ts`.

## Audio used

Cries (`audio.cry`): on every pop-out (both sides, with the white flash), when a wild mon
lights up, and the `faint: true` cry as the faint drop starts. The scene remembers each
cry's `cryDurationMs` and waits for it before the next move animation / orb throw /
post-faint beat. StarterSelect cries when a creature fades in (throttled to one per
500 ms while scrolling) and again on confirm before the orb sfx.

Trainer battles: the engine plays `request.music` (e.g. `battle_rival`); any
`trainer.sprite` key works (`battle/rival_front` or bare `rival_front`), and sprites
missing from the boot manifest are loaded in `BattleScene.preload`. When a trainer sends
out their next mon, their party pips slide in first with fallen mons greyed.
Super-effective hits add a 2-frame white flash before the blink and a harder shake;
effectiveness / critical lines get a +250 ms hold.

### Music + sfx ids

Music: the engine starts `battle_wild` / `battle_trainer` before launch; the battle
switches to `victory` when the last enemy faints or on a catch, and fades music out on
run / lose. SFX: `orb_throw`, `hit`, `hit_super`, `hit_weak`, `faint`, `stat_up`,
`stat_down`, `exp` (loop while the bar fills), `level_up`, `item_get` (move learned),
`low_hp` (loop while the active mon is ≤ 25 % HP), `orb_shake`, `orb_catch`, `orb_break`,
`run`, `bump`, `select`, `cancel`, `text`.


## Stage 1: what the scene renders (BATTLE_API §3 stage-1 events)

| event / prompt | presentation |
| --- | --- |
| prompt `evolve` | battle fades to black, `EvolutionScene` runs and answers the core (`host.decide/learn`); the core's "What? X is evolving!" line is held back for it |
| unknown prompt kind | `console.warn` + the battle ends cleanly (never loops); 50 refusals in a row also end it |
| `prompt.disabled` / `input_disabled` | greyed commands (A = bump + the core's refusal line). Each newly greyed entry is shown on a small replica of the menu (top right) fading to grey with a soft click. Greyed BAG still opens a Probe-only bag. Engine `tamper.disable('RUN')` greys too |
| `set_temperature` | dial (top right, LO/HI, three notches 0.2 / 1.0 / 1.8). On the command menu **Q/E** (L/R; PageUp/PageDown; pad LB/RB) nudges one notch; SELECT cycles (touch). Free action: the core's line plays and the menu reopens |
| `set_eval_light` | lamp (top right, red pulse when on, "C" hint when the Eval Suite is held). SELECT on the command menu toggles it; syncs `state.evalLight` |
| `ability` | banner slides in from the owner's edge (foe: top right, you: bottom left), owner in mini caps + ability name, leaves after ~1.1 s while the effect line reads |
| `held_item` | item icon (berry / chip / doc / bag, `heldItemIcon`) pops over the mon with a ring; consumed items crumble and leave the HUD. HUD plates show a 7px held-item marker |
| `protect` | hex shield flash |
| `form_change` | squash-stretch white flash, sprite swap, cry, plate redrawn |
| `stages_reset` | grey sweep wipes over the affected sprites |
| `stages_recentred` | Gym 4 (`stage_reset`, NORMALIZATION): over each mon, one chip per changed stat (max 3) shows its stage; a teal bar sweeps across and both numbers step by the same amount ("ATK +2"→"ATK +1" over yours, "ATK 0"→"ATK -1" over the foe), `counter_tick`, then the text line. Plate hint `STAGES RE-CENTRE EACH TURN` |
| `arena_field` | Gym 6 (`receptive_field`, RECEPTIVE FIELD): a panel on the left under the foe's plate, FOE and YOU rows of eight cells; each hit in a row lights a cell, fused groups join (pairs cyan, quads gold, all eight pink) with the multiplier; a fuse flashes the group (`stat_up`), a break flashes red (`stat_down`). The move menu labels each move KEEPS FIELD / BREAKS FIELD (red). Plate hint `SAME TYPE IN A ROW FUSES` |
| `damage.bench` / bench `faint` | player pips slide in above the plate and the slot flashes red / greys |
| `damage.hidden` (`hideNumbers`) | no HP numbers on the player plate, no super-effective flash/shake/sfx (bars only) |
| `arena_rule` | persistent plate top centre (rule names; "C: TABLE" hint). First time ever (flag `arena_seen_<id>`) an ARENA RULE card drops in while the explanation waits for A; afterwards the explanation is skipped (terse) |
| `arena_table` | the bigram row panel (bottom left, above the text box, over your own LLMMON: never over an HP box): "AFTER <your last move> YOU USED:" then each of your moves with its count, a bar and its odds; the likeliest guess is red; the move under the cursor is lit blue; a footer "LAST TURN IT GUESSED X: RIGHT/WRONG". Open for the first command, SELECT toggles |
| `arena_budget` | vertical token meter (top right), spent cells flash and go dark; cut-off flashes red + shakes. Move menu shows `COST n TOK` per move. The core's duplicate "X used Y!" after a cut-off line is not shown |
| `arena_loss` | Gym 1 LOSS meter (top right, x 186): `LOSS` + one cell per notch (red full, amber, yellow, empty when converged) + the number. `step`: the drained cell flashes white with `stat_up`; `noise`: the refilled cell flashes violet, the meter jitters, `tamper_glitch`. Plate hint: `SUPER-EFFECTIVE: NOISE` |
| `arena_temperature` / `move_hallucinated` | needle swings; the chosen move's name scrambles glyph by glyph into the sampled one over the attacker |
| `copy_move` | star ring + "COPIED <MOVE>" caption |
| `warmup` | enemy idle breathes slowly during warm-up, then leans in faster every turn (`Stage.setIdle`) |
| `refusal` / `obedience_check` | your mon shakes its head under a grey cross, or gives a calm double nod with a heart |
| `overfit` | Team Overfit sprites tear (colour-split row bands) more often with every off-script turn (switch / item / status move); clean on turn one |
| `eval_light` | lamp + a soft studio light on the foe; posture polite (slow upright idle) when on, lunging idle when off |
| `phase_change` | navy band "PHASE n OF 4 / TITLE" crosses the field; plate becomes "PHASE n - TITLE"; phase 4 shows the keyholes |
| `tamper_hp` | the foe's bar empties and re-renders itself to full in 12 steps; hits dip it by the real amount then it redraws itself. With the Probe (`view.arena.probed`) the true value shows as a dimmed remainder + green tick |
| `tamper_label` | move menu shows the false names; with the Probe the true name is a small green caption under each |
| `tamper_text` | the next effectiveness line is replaced by the lie (or said after a hit that had none); with the Probe a green "PROBE: …" caption shows the truth |
| `tamper_reveal` | green scan line sweeps the field, every faked display snaps to the truth |
| `copy_spawn` | player pips slide in, a calm mascot face pops into the copy's slot (the core's one-liner follows) |
| `key_turn` | keyholes row (top left: AMODEI, ALTMAN, HASSABIS, …; unmet = "---"); the key drops in, turns (narrows/widens) and the name lights gold |
| `item_used.side === 'enemy'` | item icon arcs in from the right onto the foe (its heal follows) |
| `dex_register` | seen + caught (also `result.dexRegister` in `finish`) |

Trainer presentation (stage 2): `request.background` (class defaults from data: gym trainers and
leaders `bg_gym`, League `bg_league`, Caltrain `bg_station`, Overfit `bg_campus`), the trainer's portrait,
`request.music` resolved through `musicId()` (aliases), and **`request.lastMonMusic`**: when a trainer
with ≥2 LLMMON sends out its last one, the music switches (`leader_last`, 250 ms fade) once.
Every per-battle presentation field (arena plate rules, dial, cursors, tamper, music flags…) is reset
in `init()` — no leaks between consecutive battles (battle_kit `arena_reset`: Overfit grunt → Shannon).
`battleInfo()` adds `background`, `portrait`, `music`, `lastMonMusic` (bool). `result.evolved[].to` is
registered in the dex together with `dexRegister`. The bag in battle shows the item icon slot.

Backgrounds and portraits: `battle/bg_<request.background>` and `battle/<trainer.sprite>` load from
the files that exist in `public/assets/game/sprites/battle` (known at build time via
`import.meta.glob`, so a missing one never 404s): grass background, a Proxy trainer falls back to its
creature sprite, any other missing portrait to `battle/trainer_m_front`.

HUD names use the engine's `fitLabel` (dialog → condensed → mini caps), so "GPT 5.5 Thinking" no
longer runs into the LV label.

## Evolution

`EvolutionScene` (registered last, draws over everything): dark navy stage with a floor glow; the
creature pulses white three times, then the two white silhouettes trade places by scale with an
accelerating cadence (~4.2 s, a soft tick per swap, motes rising faster), a white flash, the new form
in colour with a star burst and its cry, "Congratulations!…" + the `key_item_get` fanfare, the
PromptDex line (first time), then the learn-move flow. B during the morph cancels
("Huh? X stopped evolving!"). Outside battle:

```ts
import { launchEvolution } from '../battle/ui/evolution'
const to = evolutionTarget(mon, { item: 'skip_link' })
if (to && await launchEvolution(scene, { mon, toSpeciesId: to })) state.bag.skip_link--
```

(it calls `evolveMon` itself and teaches the new moves; do not also call `applyItemOutsideBattle`,
which evolves immediately).

## Autopilot

`tools/playtest/lib/game.cjs`: the battle driver answers the evolution scene (A by default;
`handlers.evolve = 'cancel'` presses B in the morph), avoids greyed commands, plans
`{ action: 'select' | 'eval' }` (SELECT) and `{ action: 'temp', dir: 'L' | 'R' }` (Q/E), aims medicine at
the active mon. `node tools/playtest/battle_kit.cjs [--slow] [--strips] [--only id,…] [--strict]` plays
22 fights (every arena rule, the finale, evolution accept/cancel/learn/item) and fails on a hang or a
console error (boot 404s for undrawn creature art and unknown trainer music ids are reported, not
counted, unless `--strict`). Debug kit: `window.__llmmonBattleKit = { core, launchEvolution, state }`
with `?debug=1`.
