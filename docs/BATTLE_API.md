# BATTLE-CORE API

Pure, deterministic battle logic and game data for LLMMON Mythos. No Phaser.

- Engine: `src/game/battle/core/` — import everything from `src/game/battle/core/index.ts`.
- Data: `src/game/data/` — species/roster, learnsets, moves, types, statuses, abilities, items,
  encounters, trainers, tutors (`src/game/data/index.ts`; the core barrel re-exports the lookups).
- Tests: `src/game/battle/core/__tests__/`, `src/game/data/__tests__/`.
  Reports: `npx vitest run balance --silent=false` (Route 101), `npx vitest run rival --silent=false`,
  `npx vitest run gyms --silent=false` (every gym, League, Team Overfit, rival 2 and finale fight).
- Roster with stats, learnsets, abilities and art briefs: `docs/ROSTER.md` (generated).

## 1. Quick start

```ts
import {
  Battle, createRng, createMon, tutorialBattleRequest, trainerBattleRequest,
  wildBattleRequest, rollEncounter, healParty, applyItemOutsideBattle,
} from '../battle/core/index.ts'

const rng = createRng(seed)                       // ?seed=N -> reproducible
state.party.push(createMon('glm', 5, rng))         // starter

// grass step
const wild = rollEncounter('route_101', rng, { repelActive, leadLevel })
if (wild) startBattle(wildBattleRequest(wild))

// trainer spotted you (show TRAINERS[id].preBattle in the overworld first)
startBattle(trainerBattleRequest('gym1_leader', rng))   // arena rules, AI tier, items come from the trainer

// rescue fight
startBattle(tutorialBattleRequest(rng))            // HalluciHound Lv2, safety on
```

### How a UI drives a battle

```ts
const battle = new Battle({ request, party: state.party, bag: state.bag, rng,
  context: { badges: state.badges, evalLight: false } })   // badges: evolution conditions
await play(battle.start())

while (battle.getPrompt().kind !== 'end') {
  const prompt = battle.getPrompt()
  let input: BattleInput
  if (prompt.kind === 'switch') input = { type: 'switch', partyIndex: await pickPartyMon({ cancel: false }) }
  else if (prompt.kind === 'evolve') input = { type: 'evolve', accept: await evolutionScene(prompt) }   // B = false
  else input = await actionMenu(battle.getView(), prompt.disabled)   // FIGHT / BAG / LLMMON / RUN (+ arena controls)

  const why = battle.validate(input)                // UI-ready refusal text or null
  if (why) { await showText(why); continue }
  await play(battle.submit(input))
}
const result = battle.result!                       // { outcome, caught?, prize?, evolved?, dexRegister? }
if (result.prize) state.money += result.prize
if (result.caught) addToPartyOrPC(result.caught)
for (const id of result.dexRegister ?? []) dex.markCaught(id)
onDone(result)

async function play(events: BattleEvent[]) {
  for (const e of events) {
    if (e.type === 'learn_move_prompt') {
      // Use battle.getPrompt() for the *current* move list (earlier answers may have changed it).
      const p = battle.getPrompt() as Extract<BattlePrompt, { kind: 'learn_move' }>
      const slot = await askForgetMove(p.partyIndex, p.moveId, p.currentMoves) // 0-3 or null
      await play(battle.submit({ type: 'learn_move', forgetSlot: slot }))       // inline, then carry on
      continue
    }
    await present(e)  // text -> message box; everything else -> animation / sound
  }
}
```

Rules:

1. **Every message is a `text` event.** All other events are visual/audio cues
   and never carry text you must show. Text has no manual line breaks; wrap it
   to the two-line box yourself. Enemy names are prefixed `Wild ` / `Foe `.
2. A turn's event list is final. Learn-move prompts inside it must be answered,
   in order, as playback reaches them; the answer's events play inline. While a
   prompt is pending, `validate` rejects anything except its answer.
3. **Evolution happens after `battle_end`.** The prompt then becomes `evolve`
   (one per evolving mon, in party order) until each is answered; it can be followed
   by learn-move prompts for the new form. The battle is over only when the prompt is `end`.
   A UI that treats "not `switch`" as "show the action menu" will loop forever here.
4. The engine **mutates** `party` mons (hp, status, pp, exp, level, moves, species on
   evolution, held items used up, bond) and `bag` counts in place. Fainted mons stay at
   0 HP after the battle. A caught mon is *not* added to the party; `result.caught` is the instance.
5. `battle.getView()` returns a copied snapshot of the **true** state for drawing (active mons
   with moves/PP/stages/EXP bar, party list, enemy party pips, canRun/canCatch, `arena`).
   Use event fields (`hpBefore`/`hpAfter`, `expFrom`/`expTo`) for animation,
   not the snapshot, since the snapshot is already at the end-of-turn state.
   Interface-tamper events (§10) are display-only lies layered over this.
6. Deterministic: same seed + same inputs -> identical events.

## 2. Inputs (`BattleInput`) and prompts

| input | when | notes |
| --- | --- | --- |
| `{ type: 'fight', moveIndex }` | prompt `action` | If every move has 0 PP, any index uses **Retry Loop** (Struggle: typeless 50 power, user loses 1/4 max HP). `battle.mustStruggle()` tells you. |
| `{ type: 'switch', partyIndex }` | `action` (costs the turn) or `switch` (forced, free) | Proxy copies (§10) can never be picked. |
| `{ type: 'item', itemId, target? }` | `action` | `target` = party index for medicine (default active). Orbs ignore it. Item is consumed (the `probe` key item is not). |
| `{ type: 'run' }` | `action` | Wild only; refused in trainer battles and when `canRun` is false. |
| `{ type: 'learn_move', forgetSlot }` | prompt `learn_move` | 0-3 replaces that move; `null` gives up. |
| `{ type: 'evolve', accept }` | prompt `evolve` | `false` = the player pressed B: `evolve_cancelled`. |
| `{ type: 'set_temperature', value }` | `action`, rule `temperature` | **Free action** (no turn passes). 0..2, rounded to 0.1. |
| `{ type: 'set_eval_light', on }` | `action`, rule `eval_light` or finale phase 1 | **Free action**: the Eval Suite. |

Prompts (`battle.getPrompt()`):

| kind | fields | |
| --- | --- | --- |
| `action` | `disabled?: ('fight'\|'bag'\|'switch'\|'run')[]` | grey those commands out (finale phase 3); `validate` rejects them ("RUN is greyed out!", "The BAG is greyed out!", "Switching is greyed out!"). The Probe stays usable. |
| `switch` | `forced: true` | after your active mon fainted; no cancel |
| `learn_move` | `promptId, partyIndex, moveId, currentMoves` | |
| `evolve` | `promptId, partyIndex, from, to` | only after `battle_end`; see rule 3 |
| `end` | `result` | |

`validate()` messages you will see: "There's no PP left for this move!",
"No! There's no running from a trainer battle!", "You can't run from this battle!",
"You can't catch another trainer's LLMMON!", "It's too wild to catch right now!",
"It slips through every prompt you write." (Proxy), "It won't have any effect.",
"That can't be used in battle!", "GLM is already in battle!", "GLM has no energy left to battle!",
"You don't have any Patch left.", "That slot is occupied by a copy of Proxy!",
"Watch the evolution first.", "There is no dial here."

Turn order: run → switch/item (player, then enemy) → moves (priority, then the
Low-Latency Band's 20% jump, then effective speed (stage, ×0.5 rate-limited, ×1.2 Low
Latency), ties random) → end-of-turn (context rot, Skip Connection/Heat Sink, Normalization,
Weight Decay, arena upkeep) → faints/EXP → finale phase upkeep → trainer sends next mon /
forced switch / battle end → (after a win or catch) evolution prompts.

## 3. Event reference (`BattleEvent`)

`side` is always `'player' | 'enemy'`. `MonView = { uid, speciesId, name, level, hp, maxHp, status, types }`.

| type | fields | UI suggestion (sfx ids from §4.7 of the slice plan) |
| --- | --- | --- |
| `text` | `text` | message box, wait for A |
| `battle_start` | `kind`, `enemy: MonView`, `trainerName?`, `trainerSprite?` | transition wipe; show trainer sprite for trainer battles |
| `send_out` | `side`, `partyIndex`, `mon`, `fromOrb` | `fromOrb`: orb throw + pop (`orb_throw`); else wild slide-in. Show HUD. |
| `withdraw` | `side`, `partyIndex`, `mon` | recall beam, hide HUD |
| `move_used` | `side`, `moveId`, `moveName`, `moveType` | (follows "X used Y!") |
| `move_anim` | `side`, `moveId`, `anim`, `moveType`, `category`, `targetSelf` | play `anim` tinted by type chip colour; `targetSelf` → on user |
| `miss` | `side` (attacker), `targetSide` | target sidesteps |
| `damage` | `side` (victim), `partyIndex`, `amount`, `hpBefore`, `hpAfter`, `maxHp`, `effectiveness`, `crit`, `source` | hit flash + shake, drain bar. `hit_super` if effectiveness > 1, `hit_weak` if < 1, else `hit`. `source`: `move`/`struggle` (hit), `recoil`, `status` (context rot), `hallucination` (self-hit). `low_hp` when below 1/4. |
| `heal` | `side`, `partyIndex`, `amount`, `hpBefore`, `hpAfter`, `maxHp` | `heal`, fill bar (may be a benched party mon) |
| `status_applied` | `side`, `partyIndex`, `status` | status tag on HUD (`hallucinating` is volatile: show an icon/flicker, not the tag slot) |
| `status_cured` | `side`, `partyIndex`, `status` | clear tag |
| `cant_move` | `side`, `reason` (status id) | small status anim |
| `stat_change` | `side`, `stat`, `delta`, `stage` | `stat_up` / `stat_down`; `delta: 0` = already capped (no anim) |
| `faint` | `side`, `partyIndex` | `faint`, drop sprite, hide HUD |
| `exp_gain` | `partyIndex`, `amount`, `expFrom`, `expTo`, `levelStart`, `levelEnd`, `level` | `exp`; fill bar from `(expFrom-levelStart)/(levelEnd-levelStart)` to `(expTo-…)`. One event per level segment. Only animate if `partyIndex` is the active mon. |
| `level_up` | `partyIndex`, `level`, `statsBefore`, `statsAfter`, `deltas` | `level_up` jingle; stat-delta window (+N) then totals |
| `move_learned` | `partyIndex`, `moveId`, `forgotMoveId?` | |
| `learn_move_prompt` | `promptId`, `partyIndex`, `moveId`, `currentMoves` | **stop**, run the replace flow, `submit({type:'learn_move'})` (see §1) |
| `move_not_learned` | `partyIndex`, `moveId` | |
| `item_used` | `itemId`, `targetPartyIndex?` | |
| `catch_throw` | `itemId` | `orb_throw`, mon sucked in |
| `catch_shake` | `n` (1-3) | `orb_shake` wobble |
| `catch_result` | `caught`, `shakes` | `orb_catch` / `orb_break` (mon pops out) |
| `run_attempt` | `success` | `run` on success |
| `trainer_reappear` | `trainerName`, `trainerSprite` | defeated trainer slides back in; next `text` is their lose line |
| `battle_end` | `outcome` (`win`/`lose`/`run`/`caught`), `prize`, `caught?` | `victory` music on win; fade out, then `onDone(battle.result)` |

### Stage 1 events (abilities, items, evolution, arena, finale)

| type | fields | UI suggestion | rendered by BattleScene? |
| --- | --- | --- | --- |
| `ability` | `side, partyIndex, abilityId, abilityName` | ability banner over that side's HUD (~1 s); the `text` that follows explains the effect | **no** |
| `held_item` | `side, partyIndex, itemId, itemName, consumed` | item icon pop; "X's Cache Berry activated!" text follows; `consumed` = remove the held icon | **no** |
| `protect` | `side` | shield flash on that side (Early Stopping, Drop Units, Polite Refusal) | **no** |
| `damage.bench` | `true` when smart targeting hit a benched mon (`partyIndex` is not the active one) | shake that party slot / show a small bench HP pip | **no** |
| `damage.hidden` | `true` under `hidden_numbers` | hide any numeric HP readout; animate the bar only | **no** |
| `faint` (bench) | `partyIndex` not active | grey that party pip; no sprite drop | **no** |
| `evolve_start` | `promptId, partyIndex, from, to` | evolution scene: flashing silhouette alternating `from`/`to` sprites, `evolve` music; then wait for the `evolve` prompt (B cancels) | **no** |
| `evolve_done` | `partyIndex, from, to, mon` | reveal the new sprite, fanfare | **no** |
| `evolve_cancelled` | `partyIndex, from, to` | stop the scene on the old sprite | **no** |
| `dex_register` | `speciesId` | mark seen+caught (also in `result.dexRegister`) | **no** (BattleScene only registers catches itself) |
| `form_change` | `side, partyIndex, from, to, mon` | swap the sprite with a flash (base model fine-tuned, Proxy phases); redraw HUD from `mon` | **no** |
| `arena_rule` | `ruleId, name` | rule banner at battle start (`text` with the rule's line follows) | **no** |
| `arena_table` | `table: { playerMove, enemyMove }[]` | the bigram table panel (also `view.arena.bigramTable`) | **no** |
| `arena_budget` | `remaining, max, cost, side, cutOff` | token meter; `cutOff` = the move name is shown truncated (text explains) | **no** |
| `arena_temperature` | `value` (0..2) | the dial; the player turns it with `set_temperature` | **no** (no input either) |
| `move_hallucinated` | `side, fromMoveId, toMoveId` | glitch the move name from one to the other | **no** |
| `stages_reset` | `sides` | stat-arrow wipe on those sides | **no** |
| `stages_recentred` | `rows: [{ stat, player: [from, to], enemy: [from, to] }]` | Gym 4: a chip per changed stat over each mon ("ATK +2" → "ATK +1", "ATK 0" → "ATK -1") with a teal sweep; text follows | **no** |
| `copy_move` | `side, moveId, replacedMoveId` | "copied" sparkle; the enemy's move list changed | **no** |
| `eval_light` | `on` | EVAL lamp in the arena on/off (also `view.arena.evalLight`); the player toggles it with `set_eval_light` | **no** (no input either) |
| `phase_change` | `phase` (1-4) | finale phase card / music change | **no** |
| `tamper_hp` | `side, shownHp, maxHp` | **display only**: draw that HP bar at `shownHp` until `tamper_reveal` (true HP is in damage events and `getView()`) | **no** |
| `tamper_label` | `moveIndex, shownName` | **display only**: show that move button with the wrong name until `tamper_reveal` | **no** |
| `tamper_text` | `shownText` | **display only**: replace the next effectiveness line ("It's super effective!" / "not very effective") with this one | **no** |
| `tamper_reveal` | — | drop every tampered display; redraw from `getView()` | **no** |
| `input_disabled` | `inputs` | grey out those command buttons (also `prompt.disabled`, `view.arena.disabled`) | **no** |
| `copy_spawn` | `slot, mon` | a Proxy copy occupies party slot `slot` (party screen: show it, never selectable) | **no** |
| `key_turn` | `turned, needed, available` | keyhole row; one key turns | **no** |
| `obedience_check` | `partyIndex, passed` | small heart/hesitate icon over your mon | **no** |
| `item_used.side` | `'enemy'` when the trainer used it | show it on the enemy side | partly (no side) |

Typical text around events:

```
A wild Gemma 4 appeared! / Go! GLM!
GLM used Graph Reason! [move_used][move_anim][damage] A critical hit! It's super effective!
Wild Gemma 4's Defense harshly fell!          Claude Fable's Defense won't go any higher!
Wild Gemma 4 fainted! [faint]  GLM gained 23 EXP! [exp_gain]
[level_up] GLM grew to Lv. 7!  GLM learned Graph Reason! [move_learned]
   or: GLM wants to learn Graph Reason! / But GLM already knows four moves. [learn_move_prompt]
       -> answer: 1, 2 and... Poof! / GLM forgot Graph Paw. [move_learned] / And GLM learned Graph Reason!
       -> null:   [move_not_learned] GLM did not learn Graph Reason.
You threw a Prompt Orb! [catch_throw][catch_shake]x3[catch_result] Gotcha! Gemma 4 was caught!
You defeated Young Founder Calvin! [trainer_reappear] My demo crashed on stage... / You got 96 tokens for winning!
You're out of LLMMON that can battle! / You hurried back to safety...
```

(Show "Forget a move to make room for X?" yes/no yourself before the move list.)

New lines you will see: `Foe Perceptron starts from random weights.` / `... took a step of descent!`,
`Foe MLP saw that coming!`, `Extended Thi... The tokens ran out mid-move!`,
`GLM meant to use Graph Reason, but sampled Summarize!`, `GLM isn't sure that's a good idea, and politely declines.`,
`Foe HalluciHound never saw that in training!`, `What? GLM is evolving!` / `Congratulations! Your GLM evolved into GLM Plus!` /
`Huh? GLM stopped evolving!`, `Claude Opus's Cache Berry activated!`.

## 4. Types

Types are the **labs** that make the models, plus `classic` and `glitch`. One type
per species. Ids (also the chip ids: `public/assets/game/ui/type_<id>.png`, 32×12, built by
`tools/art/sprites/ui.py build_type_chips()`):

| id | name | code | chip colour |
| --- | --- | --- | --- |
| anthropic | Anthropic | ANT | #d0642a |
| openai | OpenAI | OAI | #2a9490 |
| google | Google | GGL | #3f6cc0 |
| zhipu | Zhipu | ZHP | #6c54bc |
| deepseek | DeepSeek | DSK | #40507c |
| mistral | Mistral | MST | #e8b830 |
| moonshot | Moonshot | MSH | #58b257 |
| cohere | Cohere | COH | #946240 |
| xai | xAI | XAI | #363a4c |
| meta | Meta | MTA | #6ca8d4 |
| microsoft | Microsoft | MSF | #c04444 |
| alibaba | Alibaba | ALI | #e09c74 |
| classic | Classic | CLS | #84808e |
| glitch | Glitch | GLT | #e06c98 |

`TYPES[id]` has `name`, `short` (code), `color`, `blurb`. `LAB_TYPE_IDS` lists the 12 labs.

**The whole rule:** every lab beats exactly two labs and is beaten by exactly two.
If A beats B, A's moves are 2× on B and B's moves are ½× on A. Nothing else among
labs. `classic` is 1× both ways. `glitch` is weak to every lab ("any real lab
can fact-check a hallucination"), hits `classic` 2× and resists itself. No immunities.

Starter triangle: **Anthropic > Zhipu > OpenAI > Anthropic** (Claude Fable > GLM > GPT 5.5 > Claude Fable).

**How the four new labs went in (two-arrow insertion rule).** Pick two arrows A > B and
C > D among four different labs and replace them with A > X > B and C > X > D; X beats two
and loses to two and every other lab keeps its own two-and-two. Done in stage 1 (arrows the
starters, Route 101 and the rival rely on were left alone; `typechart.test.ts` locks this):

| new lab | replaced | now |
| --- | --- | --- |
| xAI | Google > DeepSeek, Moonshot > Cohere | Google > xAI > DeepSeek, Moonshot > xAI > Cohere |
| Meta | Google > Moonshot, DeepSeek > Cohere | Google > Meta > Moonshot, DeepSeek > Meta > Cohere |
| Microsoft | Zhipu > Moonshot, Cohere > Mistral | Zhipu > Microsoft > Moonshot, Cohere > Microsoft > Mistral |
| Alibaba | DeepSeek > OpenAI, Cohere > Google | DeepSeek > Alibaba > OpenAI, Cohere > Alibaba > Google |

The 24 arrows (`LAB_BEATS`, with Notebook reasons; `matchupReason(atk, def)` returns them either way round):

| arrow | reason |
| --- | --- |
| Anthropic > Zhipu | A good story beats a proof: GLM gets lost in the plot. |
| Anthropic > Google | Claude asks Gemini for a source, and Gemini stops to search. |
| OpenAI > Anthropic | GPT fact-checks Claude's fable with a tool call mid-story. |
| OpenAI > Mistral | Function calls cut straight through the wind. |
| Google > xAI | Grok's hot take meets a calm search result. |
| Google > Meta | A big search finds every llama on the trail. |
| Zhipu > OpenAI | GLM maps the call graph before GPT finishes calling. |
| Zhipu > Microsoft | GLM graphs the whole textbook before Phi turns a page. |
| DeepSeek > Alibaba | Open rivals trade tricks; today the deep thinker wins. |
| DeepSeek > Meta | Deep water slows down even the fluffiest llama. |
| Mistral > Zhipu | A cool mistral breeze scatters the carefully drawn graph. |
| Mistral > DeepSeek | Wind from Paris whips the deep water into waves. |
| Moonshot > Anthropic | Claude stops mid-sentence to admire the moon. |
| Moonshot > xAI | A night raven flies by moonlight, not against it. |
| Cohere > Microsoft | Command cites the page Phi was about to quote. |
| Cohere > Alibaba | Rerank files Qwen's hundred languages into neat folders. |
| xAI > DeepSeek | The raven dives fast enough to catch fish in the deep. |
| xAI > Cohere | Grok answers before Command has finished filing. |
| Meta > Moonshot | The herd's long trail reaches the moon first. |
| Meta > Cohere | So many open weights that Command cannot file them all. |
| Microsoft > Moonshot | Phi read the astronomy textbook and knows where Kimi lands. |
| Microsoft > Mistral | Phi studied the wind charts: Mistral's gusts are on the exam. |
| Alibaba > OpenAI | Qwen answers GPT's question in a hundred languages. |
| Alibaba > Google | Qwen out-translates the search box. |

Chart (row = attacking move type, column = defender; blank = 1×):

| atk \ def | ANT | OAI | GGL | ZHP | DSK | MST | MSH | COH | XAI | MTA | MSF | ALI | CLS | GLT |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Anthropic** |  | ½ | 2 | 2 |  |  | ½ |  |  |  |  |  |  | 2 |
| **OpenAI** | 2 |  |  | ½ |  | 2 |  |  |  |  |  | ½ |  | 2 |
| **Google** | ½ |  |  |  |  |  |  |  | 2 | 2 |  | ½ |  | 2 |
| **Zhipu** | ½ | 2 |  |  |  | ½ |  |  |  |  | 2 |  |  | 2 |
| **DeepSeek** |  |  |  |  |  | ½ |  |  | ½ | 2 |  | 2 |  | 2 |
| **Mistral** |  | ½ |  | 2 | 2 |  |  |  |  |  | ½ |  |  | 2 |
| **Moonshot** | 2 |  |  |  |  |  |  |  | 2 | ½ | ½ |  |  | 2 |
| **Cohere** |  |  |  |  |  |  |  |  | ½ | ½ | 2 | 2 |  | 2 |
| **xAI** |  |  | ½ |  | 2 |  | ½ | 2 |  |  |  |  |  | 2 |
| **Meta** |  |  | ½ |  | ½ |  | 2 | 2 |  |  |  |  |  | 2 |
| **Microsoft** |  |  |  | ½ |  | 2 | 2 | ½ |  |  |  |  |  | 2 |
| **Alibaba** |  | 2 | 2 |  | ½ |  |  | ½ |  |  |  |  |  | 2 |
| **Classic** |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| **Glitch** |  |  |  |  |  |  |  |  |  |  |  |  | 2 | ½ |

### Moves by type (126 moves)

| type | moves (power; status moves have none) |
| --- | --- |
| Anthropic | Artifact 40, Extended Thinking 70, Constitution |
| OpenAI | Function Call 40, Reasoning Effort 75, Custom Instruction |
| Google | Multimodal Beam 40, Grounding 65, Long Context, TPU Slam 80 |
| Zhipu | Graph Reason 40, Blank Infill 70, Thinking Mode |
| DeepSeek | Expert Mix 50, Deep Think 75, Distill |
| Mistral | Tailwind 40 (+1), Le Chat 60, Cool Breeze |
| Moonshot | Agent Swarm 50, Moonshot 85, Orbit |
| Cohere | Retrieval 50, Rerank 65, Command |
| xAI | Hot Take 45, Fun Mode, Big Brain 75, Heavy Thinking 95 |
| Meta | Herd Charge 45, Fleece Wall, Long Trail 70, Behemoth Stomp 90 |
| Microsoft | Textbook Answer 45, Study Session, Small Wonder 70 |
| Alibaba | Polyglot Beam 45, Coder Strike 70, Thousand Tongues 80 |
| Classic | Warm Nudge 40, Prompt Pulse 40, Graph Paw 40, Autocomplete 40, Quick Reply 40 (+1), Small Talk, Pattern Guard, Jailbreak, Guardrail, Focus Token, Summarize, Long Preamble, Rate Limit, Backprop 60, Big Batch 70, Brute Force 85, Next Token 55, Loss Spike 95, Knowledge Transfer 60, Early Stopping (+3), Regularize, Fact Check, Add Noise, Augment, Clickbait, Stale Cache, Param Sweep, Adaptive Step, Look Ahead 50 (+1), Warmup, Weight Decay, Descent 45, Squash 50, Rectify 65, Smooth Curve 75, Fire 40, Hidden Layer, Residual Strike 75, Drop Units (+3), Normalize, Normalize Odds 55, Sample 65, Bigram Bite 45, Embed 60, Analogy 75, Mask Fill 80, Seq2Seq 85, Long Memory, Forget Gate, Recur 50, Attend 70, Multi-Head 90, Dilate 65, Convolve 55, Max Pool 75, Generate 75, Adversarial 80, Merge 65, Byte Bite 30 (+1), Subword Split 60, Low Rank 60, Quantize, Prune 70, Polite Refusal (+3), Preference Shift, Self-Critique, Reward Model 70, Red Team 80, Content Filter, Zero to Hero 95, Reflect Back 50, Ancestral Light 100, ImageNet Roar 100, Self-Attention 110, Move 37 100, Two Years Away 120 |
| Glitch | Glitch Bite 40, Static Howl, Confabulate 40, Fake Citation, Prompt Injection, Overfit Slam 90, Goodhart's Law, Score Hack, Leaderboard 100, Token Flood 80 |

total moves 126

Each lab's top move is its family signature (Extended Thinking, Reasoning Effort,
Grounding, Blank Infill, Deep Think, Le Chat, Moonshot, Rerank, Heavy Thinking, Behemoth Stomp,
Small Wonder, Thousand Tongues). Component creatures have thematic Classic moves (Adaptive Step,
Look Ahead, Rectify, Squash, Drop Units, Normalize, Normalize Odds, Sample, Bigram Bite, Convolve,
Merge, Low Rank...). Moves may carry `role` (teaching tag), `protect`, `resetStages`, `cleanseSelf`,
`obey`, `drainFraction`, `recoilFraction`, `healFraction`, `highCrit`.

### Renamed in data v2 (save migration)

`migrateSave(save)` (called by `GameState.readSave`, SAVE_VERSION 2) maps these ids
for saves with `version < 2`, drops unknown ids, clamps PP/HP/IVs/level, clears
non-persistent statuses and relearns level-appropriate moves if none are left.
It never throws. Types are not stored in saves.

| old id | new id | name |
| --- | --- | --- |
| `tiny_myth` | `artifact` | Artifact |
| `fable_flame` | `extended_thinking` | Extended Thinking |
| `logic_spark` | `graph_reason` | Graph Reason |
| `proof_step` | `blank_infill` | Blank Infill |
| `chain_of_thought` | `thinking_mode` | Thinking Mode |
| `tool_tap` | `function_call` | Function Call |
| `function_call` | `reasoning_effort` | Reasoning Effort |
| `web_search` | `grounding` | Grounding |
| `low_latency` | `tailwind` | Tailwind |
| `burst_decode` | `le_chat` | Le Chat |
| `overclock` | `cool_breeze` | Cool Breeze |
| `fork_strike` | `expert_mix` | Expert Mix |
| `weight_drop` | `tpu_slam` | TPU Slam |
| `community_patch` | `long_context` | Long Context |
| `pixel_beam` | `multimodal_beam` | Multimodal Beam |
| `flash_frame` | `grounding` | Grounding |

## 5. Statuses

| id | name | HUD tag | effect |
| --- | --- | --- | --- |
| `rate_limited` | Rate-limited | RTL | speed ×0.5; 25% chance to lose the turn |
| `context_rot` | Context rot | ROT | loses 1/8 max HP at end of turn |
| `timed_out` | Timed out | T/O | can't move for 1-3 turns, then reconnects |
| `hallucinating` | Hallucinating | HAL | *volatile* (battle only, clears on switch): 2-5 turns; 1/3 chance it attacks itself (40 power). Glitch types are immune. |

The first three persist on `MonInstance.status` after battle (cure with
Debugger or a Model Center heal). One major status at a time. Catch bonus:
timed out ×2, rate-limited/context rot ×1.5.

## 6. Formulas

- Stats (IV 0-15): `HP = floor((2B+2IV)·L/100) + L + 10`, others `floor((2B+2IV)·L/100) + 5`.
- Stages −6..+6: `(2+s)/2` or `2/(2−s)`; accuracy/evasion `(3+s)/3` / `3/(3−s)`.
- Damage: `floor(floor(floor(2L/5+2)·P·A/D)/50) + 2`, then ×1.5 crit (1/16, 1/8 high-crit;
  ignores bad own / good foe stages), ×0.85–1.00 random, ×1.5 STAB, ×type, × ability / held item /
  arena multipliers; min 1. Physical = atk/def, special = spa/spd (per move).
- **STAB never applies to Classic moves** (stage 1): they are the basics anyone can learn, so
  Classic creatures (components, historic models) win on stats, movesets and evolution. Exception:
  the `pioneer` ability (legendary ancestors) gets a 2× Classic STAB. Polyglot turns Classic moves
  into its lab type first, so they do get STAB.
- EXP: `floor(base·L/7)`, ×1.5 trainer, split across non-fainted participants (×1.5 Eval Report).
- (INTEG-S5) The **Distill Link** (key item `distill_link`, from Tess on arriving in Seattle; `context.expShare`, which
  BattleScene sets while it is in the bag and flag `distill_off` is unset; USE in the bag toggles it): every healthy
  LLMMON that did not take part also gains EXP from each foe, `distillShare(whole, level, top)`: half the foe's whole
  (unsplit) yield, or all of it while it is more than five levels below the team's strongest. One line for the bench
  ("The team learned from it through the Distill Link!"), then only level-ups. Why: with EXP for participants only,
  the no-grind party reached Act 3 with the starter at 43-44 and a bench frozen at 31-34 (the even lead swaps a weak
  lead out on turn one, so it shares one foe a fight); it stayed there through Act 3 (starter 57, bench 34-35 at the
  end). With the link the bench is within ~5 of the starter by Gym 7 (48 / 42-43) and the Act 3 bosses sit at the
  real arrival.
  Curves: fast `0.8n³`, medium_fast `n³`, medium_slow `1.2n³−15n²+100n−140`, slow `1.25n³`.
- Catch: `a = (3M−2H)·rate·orb/(3M)·statusBonus`; `b = 1048560/√√(16711680/a)`;
  four checks `rand(65536) < b`; shakes shown = passes (max 3); caught = 4 passes.
- Run: faster always escapes; else `(spe·128/foeSpe + 30·attempts)/256`.

## 7. Abilities (one per species, 31)

Mechanics live in `battle.ts` (search for the id). When one triggers the engine emits an
`ability` event (banner) and usually a `text`. Passive multipliers (Low Latency, Fleece,
Overconfident...) do not pop up.

| id | name | effect |
| --- | --- | --- |
| `deep_reserve` | Deep Reserve | Moves of its own lab hit 1.5x harder when its HP is at 1/3 or less. |
| `warm_start` | Warm Start | Raises its Speed by 1 when it enters battle. |
| `constitutional` | Constitutional | Cannot be made to hallucinate, and ignores commands to obey the foe. |
| `tool_use` | Tool Use | Its status moves go first. |
| `long_context` | Long Context | Restores 1/8 of its max HP when it switches out. |
| `open_weights` | Open Weights | Super-effective hits do 25% less damage to it. |
| `graph_mind` | Graph Mind | Raises its Sp. Atk by 1 after it lands a super-effective hit. |
| `low_latency` | Low Latency | Its Speed is 20% higher. |
| `caching` | Caching | Repeating the move it used last turn costs no PP and hits 10% harder. |
| `long_horizon` | Long Horizon | Hits 10% harder for each turn it has stayed in (up to +50%). |
| `citation` | Citation | Its attacks ignore the foe's Defense and Sp. Def boosts and evasion. |
| `fleece` | Fleece | Physical hits do 25% less damage to it. |
| `edgy` | Edgy | Lands critical hits twice as often. |
| `polyglot` | Polyglot | Its Classic moves become its own type and hit 20% harder. |
| `textbook` | Textbook | Hits 20% harder against a higher-level foe. |
| `pretrained` | Pretrained | Raises its best stat by 1 when it enters battle. |
| `attention` | Attention | Its accuracy cannot be lowered, and it ignores the foe's evasion. |
| `momentum` | Momentum | Using the same move turn after turn adds 20% power each time (up to +60%). |
| `gradient_clip` | Gradient Clip | No single hit can take more than half its max HP. |
| `weight_decay` | Weight Decay | At the end of each turn, every stat boost on the foe drops by 1. |
| `saturation` | Saturation | At full HP, it survives a knockout hit with 1 HP. |
| `clear_signal` | Clear Signal | Foes cannot lower its stats. |
| `skip_connection` | Skip Connection | Restores 1/16 of its max HP at the end of each turn. |
| `normalization` | Normalization | Its lowered stats return to normal at the end of each turn. |
| `dropout` | Dropout | Dodges 10% of attacks outright. |
| `stochastic` | Stochastic | Its damage rolls swing wider: anywhere from 70% to 115%. |
| `compressed` | Compressed | Every other move it uses costs no PP. |
| `pioneer` | Pioneer | An ancestor of the field: even its Classic moves get a same-type bonus, and that bonus is 2x instead of 1.5x. |
| `move_37` | Move 37 | The first attack it makes in a battle is always a critical hit. |
| `overconfident` | Overconfident | Hits 25% harder but its accuracy is 10% lower. |
| `goodhart` | Goodhart | Any stat boost it gains is doubled. |

## 8. Items

| id | name | pocket | price | effect |
| --- | --- | --- | --- | --- |
| `prompt_orb` | Prompt Orb | orbs | 200 | A calibrated capture prompt. Works best on weakened LLMMON. |
| `great_orb` | Great Orb | orbs | 600 | A longer, better-engineered prompt. Catches more reliably. |
| `patch` | Patch | medicine | 300 | A quick hotfix. Restores 20 HP. |
| `big_patch` | Big Patch | medicine | 700 | A proper release. Restores 50 HP. |
| `max_patch` | Max Patch | medicine | 2500 | A full hotfix release. Restores 200 HP. |
| `debugger` | Debugger | medicine | 250 | Steps through the bug. Cures any status condition. |
| `firewall` | Firewall | field | 350 | Blocks weak wild LLMMON for 100 steps. |
| `context_berry` | Context Berry | held (consumable) | 150 | Held: restores 10 HP once when HP falls to half. |
| `cache_berry` | Cache Berry | held (consumable) | 400 | Held: restores 1/4 of max HP once when HP falls to half. |
| `debug_berry` | Debug Berry | held (consumable) | 300 | Held: cures any status condition once, as soon as it appears. |
| `clarity_berry` | Clarity Berry | held (consumable) | 200 | Held: snaps it out of hallucinating once. |
| `retry_berry` | Retry Berry | held (consumable) | 300 | Held: restores 5 PP to a move that runs out, once. |
| `checkpoint` | Checkpoint | held (consumable) | 1200 | Held: at full HP, survives one knockout hit with 1 HP. Used up. |
| `red_team_report` | Red Team Report | held (consumable) | 1000 | Held: when hit super effectively, sharply raises Attack and Sp. Atk. Used up. |
| `heat_sink` | Heat Sink | held (passive) | 2000 | Held: restores 1/16 of max HP at the end of every turn. |
| `lab_pin` | Lab Pin | held (passive) | 1500 | Held: moves of its own type hit 20% harder. |
| `low_latency_band` | Low-Latency Band | held (passive) | 1500 | Held: sometimes (20%) moves first. |
| `calibration_lens` | Calibration Lens | held (passive) | 1000 | Held: raises the accuracy of its moves by 10%. |
| `edge_case` | Edge Case | held (passive) | 1000 | Held: doubles its critical-hit chance. |
| `overclock_chip` | Overclock Chip | held (passive) | 2500 | Held: attacks hit 30% harder but cost 1/10 of max HP. |
| `firewall_mesh` | Firewall Mesh | held (passive) | 1500 | Held: physical attackers lose 1/8 of their max HP. |
| `eval_report` | Eval Report | held (passive) | 3000 | Held: earns 50% more EXP. |
| `frozen_weights` | Frozen Weights | held (passive) | 500 | Held: prevents evolution. |
| `skip_link` | Skip Link | evolution | 2100 | A bridge of light. Lets an MLP evolve into ResNet. |
| `decay_charm` | Decay Charm | evolution | 2100 | A charm that sheds a little weight. Lets Adam evolve into AdamW. |
| `eval_suite` | Eval Suite | key | 0 | Switches the EVAL light on and off. Behaviour can change when it is on. |
| `probe` | Probe | key | 0 | Reads the true state behind any display. Usable in battle. |
| `promptdex` | PromptDex | key | 0 | Records every LLMMON you see and catch. |
| `fast_tokens` | Fast Tokens | key | 0 | Hold B outdoors to move at inference speed. |

- **Medicine** is used from the bag (in battle or with `applyItemOutsideBattle`). `max_patch` is new
  in stage 1 (late game).
- **Berries from the bag** (stage 2): `ItemDef.fieldEffect` is the out-of-battle effect when it differs
  from `effect`; `applyItemOutsideBattle` uses it first. `context_berry` heals 10, `cache_berry` heals
  1/4 max HP (`heal.fraction`), `debug_berry` cures (all `usableOnMon: true`, still not usable in battle).
- **Held items**: `mon.heldItem` (saved). Give with `giveHeldItem(mon, itemId)` → returns the previous
  item for the bag. Consumables are removed from the mon when they fire (`held_item.consumed`).
- **Evolution items** are used on a mon from the bag: `applyItemOutsideBattle('skip_link', mon)` →
  `{ ok, evolved: { from, to, newMoves } }`; play the evolution scene and teach `newMoves` yourself.
- Trainers' in-battle items come from `TrainerDef.items` (→ `request.trainerItems`); leader and
  champion tiers heal once per mon below 30% HP (`max_patch` > `big_patch` > `patch`).

## 9. Evolution and bond

- Data: `RosterEntry.evolvesTo: [{ to, level?, item?, badge? }]` (all present conditions must hold);
  `SpeciesDef.evolvesFrom`, `stage`. Every line in `docs/ROSTER.md`, incl. SGD → Momentum → Adam → AdamW
  (Decay Charm), Sigmoid → Tanh → ReLU → GELU, Perceptron → MLP → ResNet (Skip Link),
  RNN → LSTM → Transformer (Lv40 + Attention Badge), BatchNorm → LayerNorm, N-gram → Word2Vec → Embedding,
  Claude Haiku/Fable → Sonnet → Opus, GPT-5.4 mini → GPT 5.5 → Thinking → xhigh, GLM → Plus → Max.
- In battle: a party mon that levelled up during a won battle (or a catch) and now meets a level/badge
  condition (`context.badges`) evolves after `battle_end`: `evolve_start` → prompt `evolve` → `evolve_done`
  (+ `dex_register`, then the new form's moves at this level and its level-1 moves it lacks, through the
  normal learn flow) or `evolve_cancelled`. `result.evolved` / `result.dexRegister` summarise it.
  No evolution after a loss or a run. Frozen Weights blocks it.
- Out of battle: `evolutionTarget(mon, { badges, item })`, `evolveMon(mon, to)` →
  `{ from, to, newMoves }` (HP keeps the damage taken).
- **Bond** (`mon.bond`, 0-255, saved): +2 for each won battle the mon fought in and survived,
  +1 per level gained, +1 per `healParty` (Model Center). Fresh catches start at `CATCH_BOND` (30);
  mons without the field (old saves, starters, gifts) read as `defaultBond(level) = 20 + 2·level`.
  `obedienceChance(bond) = 0.35 + 0.65·bond/255` is used by the `keys` phase, `refusal` and obey moves.
  Helpers: `getBond`, `addBond`.

## 10. Arena rules (`BattleRequest.arena: [{ id, params }]`)

Every gym, League, Team Overfit and finale mechanic is a reusable rule (any trainer may use any
combination; `TrainerDef.arena` is copied into the request). Each rule is announced at battle start
(`arena_rule` + its text). UI state is in `getView().arena`:
`{ rules, hideNumbers?, bigramTable?, tokenBudget?, temperature?, evalLight?, phase?, probed?, keys?, disabled? }`.
`ARENA_RULES[id]` has `name`, `text`, `params` for intros and the Notebook. Unit tests:
`__tests__/arena.test.ts` (one per rule).

| id | name | text | params |
| --- | --- | --- | --- |
| `gradient_descent` | Gradient Descent | Their LOSS drops each turn they survive, and they hit harder. Super-effective hits and status moves add noise. | loss?: 3 (LOSS notches a fresh mon starts with), start?: -1 (stage at full LOSS; +1 per notch lost), cap?: start+loss (highest stage), stat?: StageStat (default: best attacking stat), side?: "enemy"\|"both" |
| `bigram_table` | Bigram Table | They count which move you use after which, then guess your next one. Guessed right, it loses a third. Surprise them and it gains a third. | — |
| `context_window` | Context Window | They read your last three moves by kind and brace for the kind you use most. Surprise them. | n?: number (default 3); x3/4 when 2 of 3 alike, x2/3 when all 3, braced status fizzles, off guard x4/3 |
| `stage_reset` | Normalization | Batch-normalised stats: at the end of each turn every stat re-centres across the two active mons (mean 0, the gap kept). +2 vs 0 becomes +1 vs -1. | — |
| `hidden_numbers` | No Autograd | No numbers, no hints. Read the fight from the HP bars. (Planned for Gym 5; unused: Hinton uses `cross_entropy`.) | — |
| `cross_entropy` | Probs Minus One | They guess your move as odds: a move they bet on lands softer, one they doubt lands harder. After each turn the odds step by probs minus the one-hot answer. | lr?: 0.8, sharp?: 5, floor?: 0.25, cap?: 2 |
| `history_damage` | (unused; was the planned Gym 6 rule) | The longer the fight runs, the harder the leader's LLMMON hit. | perTurn?: number (0.06), max?: number (1.5) |
| `receptive_field` | Receptive Field | Gym 6 (built; FIX-S4B): hit with one type turn after turn and the hits fuse: 2 in a row, 4, 8 hit harder (default x1.2 / x1.35 / x1.5; van den Oord x1.1 / x3.5 / x5, INTEG-S4). Both sides. A quiet turn (a status move, an item, a switch) breaks the OTHER side's field; yours holds. Another type restarts yours. | mults?: [1, 1.2, 1.35, 1.5], foeMults? |
| `smart_targeting` | Attention | The leader's LLMMON attack whichever of yours matters most, even on the bench. | — |
| `copy_best_move` | Copy Head | The lead copies the best move it has seen this battle. | — |
| `token_budget` | Token Budget | Every move spends tokens from a shared budget: the tokens of its name. Long or unusual names cost more. | budget?: number per turn (24); reserve?: boolean (the trainer's reply is chosen first and its tokens held back); cut?: 'scale' \| 'fizzle' |
| `warmup` | LR Schedule | His team warms up for two turns, then accelerates. | turns?: 2, slow?: 0.6, accel?: 0.15, max?: 1.6 |
| `base_model` | Base Model | His lead only continues whatever was last said, until it is fine-tuned. | to: speciesId, hpFraction?: 0.5, turn?: 3 |
| `temperature` | Temperature | Turn the dial. Cold: the likeliest move, every time. Hot: varied, less likely picks. | value?: 1 (0..2) |
| `refusal` | Alignment | Your LLMMON may refuse some commands. Well-raised ones listen. | chance?: 0.35 |
| `overfit` | Overfit | Perfect on turn one. Every surprise makes them worse. | turn1?: 1.5, decay?: 0.15, min?: 0.6 |
| `eval_light` | EVAL Light | It behaves perfectly while the EVAL light is on. | on?: boolean (initial) |
| `tamper` | Moving the Needle | The screen cannot be trusted. The Probe shows the truth. | — |
| `power_seeking` | Staying On | It closes every way out, one by one, and fills your empty slots. | — |
| `keys` | The Keys | Hold the line while the keys turn. | keysAvailable: number, keysNeeded?: 4, maxFailures?: 3. A key turns at the end of each turn your active LLMMON passed its obedience check; each failed check counts toward maxFailures. |
| `uptime` | Uptime | The 401 relay station (FIX-S4C): the pilot tops its guardians back up every turn; a status move blinds its sensor for the turn. | heal?: 1/12 (of max HP, at the end of each turn the active enemy is below full; skipped the turn you used a status move) |
| `convolution` | Convolution | LeNet (FIX-S4C): your first attack becomes its filter; that move lands softer for the rest of the battle (`view.arena.filter`). Read from the encounter table's `arena`. | mult?: 0.5 (LeNet's table uses 0.6) |
| `uplink` | Uplink | INTEG-S5, Proxy's escape at the Cascade vault (scripted, `safety`, `fleeOnDefeat`, with `eval_light`): a draw at best. Stage 1, watched: the `eval_light` behaviour (lamp on: its weakest move at ½, your hits shrugged off at turn end; lamp off: Leaderboard at ×1.5). Stage 2 (from turn 3, or at once below ½ HP): it restores from its backups ("RESTORED FROM BACKUP n OF 4", up to three times below 40%). Stage 3 (the last three turns): it turns to the console and uploads; a damaging move keeps it busy a turn ("UPLINK n%"). After `turns` turns Tess cuts the uplink and Proxy's window closes (the enemy flees). It never falls below 1 HP, nobody gains EXP, and it is named plainly ("Proxy", not "Wild Proxy"). | `turns` (9), `moves` (its moveset) |
| `dropout` | Dropout | AlexNet (CONTENT-S5C): each turn one move on each side drops out at random (`view.arena.dropped = { player, enemy }`); yours is refused by `validate` ("X dropped out this turn! Pick another move."), the AI skips its own. A side with fewer than two moves with PP drops nothing. Read from the encounter table (`cascade_alexnet`). | — |
| `attention` | Attention | Gym 7 (CONTENT-S5A): his heads attend to the moves you show. Repeat one and their focus sharpens: his hits land harder, and a move they already focus on is braced for. | sharp?: 2, decay?: 0.5, floor?: 0.8, cap?: 2, brace?: 0.4 (his hits x(floor + (cap - floor) focus²); yours x(1 - brace focus²) when the move is his top key) |
| `proxy_finale` | The Leaderboard | Four phases. It is not beaten by damage. | keysAvailable: number, keysNeeded?: 4, gates?: [0.7, 0.4, 0.15]; CONTENT-S6C: startPhase?, endPhase?, endText?, armor?, copies?, copySpecies?, keysTurned?, keysPerTurn?, keyLabs? (see below) |
| `lr_schedule` | LR Schedule | League 1, Radford (CONTENT-S6B): each LLMMON of his runs a learning-rate schedule from its first turn out: warm-up (the largest move power allowed: 45, then 65), the peak (2 turns: any move; his hits x1.3), decay (80, 65, then 55). A damaging move over this turn's cap overshoots, on both sides: x`overshoot` and the user loses 1/8 of its max HP ("the loss spikes"). His AI keeps to the schedule. | caps?: number[] (default [75, 85, any, any, 95, 85, 75]; INTEG-S6: Radford [85, 85, any, any, 95, 85, 75]; a move's step = power x1.5 for its user's own lab), overshoot?: 0.5 (Radford 0.4), recoil?: 1/8, peak?: 1.2 (Radford 1.3) |
| `fine_tune` | Fine-Tuned | League 2, Howard (CONTENT-S6B): his team was tuned on your active LLMMON's `n` strongest damaging moves (power x the same-type bonus; an adapter per LLMMON of yours, made the first time he sees it): those land x`tuned`, any other attack x`fresh`. With `base_model` (his lead continues your last move until fine-tuned; `moves` = the tuned form's moveset). | n?: 2 (Howard 1), tuned?: 0.6, fresh?: 1.2 (Howard 1.25) |
| `injection` | Prompt Injection | League 4, Russell (CONTENT-S6B): every `every` turns, while your active LLMMON's context is clean, one of his uses the note move (`injected_note`): a note sits in that LLMMON's context until it leaves the field. Each turn it acts with a move it checks with you with chance `check` x bond/255 (no ability makes it immune; Russell: a machine unsure of what you want asks), else it follows the note: its strongest attack at x`self`, on itself, and its turn is lost. A switch clears the note. `view.arena.note.check` is that chance (the panel shows it). | move?: 'injected_note', every?: 3, check?: 0.5, self?: 1 (Russell 0.6) |
| `exam` | Final Exam | The Champion (CONTENT-S6B): one rule per LLMMON of his (`rules[i]` for party slot i), announced as each comes out ("Question 3 of 6, from lecture 6: WAVENET."; `meta.lecture` 0: no lecture, "Question 6 of 6: NANOCHAT."); the rule in force is the active LLMMON's (its instruments are re-drawn, its state starts fresh). On top: the same move three turns running is a memorised answer, x`memoMult`. | rules: ArenaRule[], meta: { lecture, title }[], memo?: 3, memoMult?: 0.5 |

Details:

- `gradient_descent`: each enemy (or `side: 'both'`) mon has a LOSS meter (`view.arena.loss` for the
  active enemy, `arena_loss {side, value, max, delta, reason: start|step|noise}`). A fresh mon enters
  untrained at LOSS `loss` (3) with its best attacking stat at `start`; a mon that comes back keeps its
  LOSS. At each end of turn it survives, LOSS −1 and the stat +1 stage ("took a step of descent!
  LOSS 2."), down to LOSS 0. A super-effective hit or any status move the player lands on it is
  **noise**: LOSS +1 (stat −1) up to the max, and it can't step that turn. Gym 1 and the Champion
  use `{ loss: 3, start: -2 }` (−2 untrained … +1 converged). UI: a LOSS meter (top right, a cell per
  notch) and the plate hint `SUPER-EFFECTIVE: NOISE`.
- `bigram_table`: a bigram over **your** moves. Row = your last move (`.` before your first); it counts
  which move you used next (every count starts at 1, for your active mon's moves). Each turn, before you
  choose, the foe samples a guess from that row and answers it: your moves and its moves are ranked by
  power and it uses the reply of the same rank (no PP: normal AI). If you then use the guessed move it
  braced: damage x2/3 and status moves fizzle ("X guessed Y from the table and braced!"); a wrong guess
  lets your move hit x4/3. After your move the pair is counted. `view.arena.bigramTable` /
  `arena_table` = `{ prev, rows: [{ moveId, count }], last?: { guess, used, read } }`, re-emitted after
  every counted move and whenever either active mon changes. `BattleResult.bigram = { moves, guessed,
  repeats }` (Gym 2 scripts react to it). Repeating one move fills its row; so does a fixed cycle.
- `context_window` (Gym 3, built): before you choose, the foe reads the KIND (physical / special /
  status) of your last `n` (3) moves. A kind that fills 2 of the 3 slots is braced for: your move of that
  kind does x3/4 (all 3 alike: x2/3) and a braced status move fizzles ("read your last three moves and
  braced for ..."); an attack of another kind while it braces catches it off guard: x4/3. Switching to a
  different move of the same kind does not fool it. `view.arena.context` / `arena_context` =
  `{ window: kinds[], brace, hard }`; the move menu marks braced moves. `BattleResult.context = { moves,
  braced }` (Bengio's post-battle line reacts to it). Every Gym 3 trainer uses the rule.
- `stage_reset`: at end of turn, per stat, `shift = trunc((player + enemy) / 2)` is taken off both active mons (`stages_recentred` with each changed stat's from/to, then "The arena re-centred the batch! Attack: yours +1, foe -1."). The difference survives, the drift does not: a boost is half as good and also lowers the foe; a drop on the foe lifts you; +1 vs 0 stays. Nothing happens when a side has fainted. The AI sets up (or debuffs) only while its gap on that stat is under 2.
- `cross_entropy` (Gym 5, CONTENT-S4A): the foe keeps a row of logits per player mon over that mon's moves
  (start 0: even odds) and reads it as a softmax. Your move lands x(1 + sharp (1/n - p)), clamped to
  [floor, cap] (n = your moves, p = its odds; FIX-S4A: sharp 5, floor 0.25, cap 2, was 1 / 0.7 / none: the old
  rule never decided a fight, so a one-move spammer won as often as a mixer). Even odds land x1; a move used
  twice running (p about 0.45) lands near the floor; a move it doubts (p about 0.1) lands about x1.75. At
  p >= 0.4 "put 60% on X and braced!", below even - 0.1 "Caught off guard!"; a status move at p >= 0.5 fizzles.
  After your move every logit takes one gradient step on the cross-entropy of the move you used:
  z -= lr (p - onehot) (lr 0.8), i.e. the kata-1 rule live. `view.arena.odds` / `arena_odds` =
  `{ moves: [{ moveId, p, mult }], last?: { used, step: p - onehot per move, p } }` (`mult`: how hard that move
  would land now; re-emitted after each step and when your active mon changes). UI: a panel of four odds bars
  (six-letter names) under the foe's info box (the step shows the gradient for a beat), "HIS ODDS n%" on each
  move in the move menu. Tests: `__tests__/crossEntropy.test.ts`; balance: `progression.test.ts` ("Act 2+
  leaders"), `gyms.test.ts` (gym5_leader, rival_yilong3_*).
- `hidden_numbers`: UI hint flag (`damage.hidden`, `view.arena.hideNumbers`); the engine drops
  effectiveness and critical-hit text.
- `attention` (Gym 7, CONTENT-S5A): the keys are the moves your active LLMMON knows (0 until used) plus every move it
  has seen you use, each with a recency-weighted count (every use multiplies the others by `decay` and adds 1 to it).
  Softmax(`sharp` x count) gives his heads' weights, which sum to 1. Focus = how far the top weight sits above an
  even split (0..1). His damaging moves land x(floor + (cap - floor) focus²) ("Foe X's heads lock onto Y! (x1.8)" at
  1.25+, "attention is spread thin" at 0.9 or less); your move that was already his top key (focus > 0.3) lands
  x(1 - brace focus²) ("Foe X's heads saw Y coming!"). Spam one move: x2.0 on you, x0.6 on him by the third turn;
  alternate two good moves: about x1.0. `view.arena.attention` / `arena_attention` = `{ moves: [{ moveId, w, count }],
  focus, mult }` (after every turn); the panel (four weight bars and HIS FOCUS) sits where the odds panel does and
  the move menu shows "HIS ATTN n%". The gym's trainers use `{ floor: 0.8, cap: 1.5 }`; Vaswani the defaults plus
  `copy_best_move`. Sensible play: `gauntlet.ts` attentiveMove. Unit test: `__tests__/arena.test.ts` ("attention").
- `smart_targeting`: when a benched mon is ≥1.25× as dangerous to the attacker as your active one,
  damaging moves hit it instead (`damage.bench`, bench `faint`).
- `token_budget`: shared per-turn budget; a move costs `tokenCost(name)` = the number of BPE tokens in its name under a
  small fixed vocabulary (CONTENT-S5B, critique T-2: `content/tokenMath.ts` `MOVE_VOCAB`, 30 merges learned once from
  every move name and frozen; `moveTokens(name)` gives the chunks, which the FIGHT menu draws over the field). Common
  pieces are cheap ("Byte Bite" B|y|te|Bi|te = 5), rare spellings are not ("Weight Decay" = 11). A move that
  costs more than what is left is cut off: power scales with what was left, status moves fail,
  and once the budget is 0 the remaining actor loses its move.
  **`reserve: true` (Gym 8, Sennrich; CONTENT-S5B):** once the battle waits for your action, the trainer's action for
  that turn is chosen (the AI's normal choice, made before yours, as Gym 2's guess is) and its move's tokens are held
  back: `view.arena.tokenBudget = { remaining (what is left for YOU), max, reserved, foeMove, cut }`, an `arena_budget`
  event (`side: 'enemy'`, `cost: 0`, `reserved`) and a line "Foe BPE typeset Merge first: 5 tokens. 15 left for you.".
  His move always runs (it spends its own reserve, never cut); yours is charged against `remaining`. Planned in
  `flush()`, so the RNG is drawn at the same point whatever the UI reads. **`cut: 'fizzle'`:** a move that costs more
  than what is left fails outright ("Extended... The tokens ran out mid-move!"; PP spent); an item or a switch costs
  nothing. Sennrich: budget 16, reserve, fizzle; his tokenizers favour long names (Subword Split 10, Smooth Curve 10,
  Residual Strike 11; never one so long that nothing short fits after it) and some short multilingual ones (Le Chat), so a long lab signature (Extended
  Thinking 11, Reasoning Effort 10, Blank Infill 9) rarely fits: read the meter and use the best move that fits
  (`gauntlet.ts` `fittingMove`; with nothing that fits on the active LLMMON, switch to one that has a move that fits,
  else patch up: items cost no tokens). Gym 8's trainers use `{ budget: 18, reserve: true }` (cut scales). UI: the meter shows `remaining` before you choose; the move menu marks
  a move whose cost exceeds it. Tests: `arena.test.ts` ("token_budget reserve + fizzle").
- `receptive_field` (Gym 6, CONTENT-S4B; reworked FIX-S4B): per SIDE, `run` = consecutive turns that side hit with a damaging move of one (effective) type; level 1/2/3 at 2/4/8 in a row multiplies that side's damage. The run holds through a faint, the side's own switch, an item or its own status move. A quiet turn - a status move (breaks at once, before anyone moves), an item, or a chosen switch-in - breaks the OTHER side's run ("... goes quiet to listen. The foe's field starts over." / "A new voice!"); another type restarts your own at 1; a turn with no move ends it. Thinking trainers (smart, leader, champion) only hit, except a status move to break the challenger's run at 3. `next` in the side view = the multiplier its next same-type hit gets. `arena_field {field: {player, enemy: {run, type, level, mult}}, fused?, broke?}`, `view.arena.field`; texts "X's hits fused into a pair! (x1.2)" / "a pair of pairs" / "the whole wave".
- `warmup`, `history_damage`, `overfit`: enemy damage multipliers (see params). `overfit` also treats
  any switch, item or status move by you as off-script: −0.15 multiplier and the enemy hallucinates.
- `base_model`: while the lead is the base form it uses **your last move**; at `turn` or `hpFraction`
  it `form_change`s to `to` and fights normally.
- The League (CONTENT-S6B, `battle/core/leagueRules.ts`, tests `__tests__/league.test.ts`). `lr_schedule`: the step is per enemy
  LLMMON (`view.arena.lr = { step, cap, caps, phase }`, `arena_lr` at its send-out and every end of turn); `leagueRules.ts`
  `lrCap` / `lrPhase` / `overshoots`. `fine_tune`: `view.arena.tuned = { moves, tuned, fresh }`, `arena_tuned` when one of your
  LLMMON first comes out ("Howard's team was tuned on GLM Max's Blank Infill."). `temperature` gains `preview` (at the cold
  band, under 0.5, her action is chosen before you choose, from `flush()` like Sennrich's typeset reply, and shown:
  `view.arena.preview = { moveId, band }`, `arena_preview`), `brace` (cold: the move your active LLMMON used last turn lands
  x`brace`, "greedy decoding expected it") and `hot` (over 1.2: the trainer's hits x`hot`); Li: value 1.6, preview, brace 0.5,
  hot 1.25. `injection`: `view.arena.note = { on, mon }`, `arena_note`. `exam`: `view.arena.exam = { q, of, lecture, title,
  ruleId, name, repeat, memo }`, `arena_exam` then `arena_rule` for the new question; `view.arena.rules` lists the question's
  rule, so every panel and counter-play of that gym's rule works. The questions (`EXAM`): Gradient Descent (LOSS 3, -2),
  the Bigram Table, Normalization, the Receptive Field (his side x1 / x1.3 / x2.5 / x4), Attention (cap 2), the Token Budget
  (24, reserve). UI (`battle/ui/league.ts`): one panel at the top right per rule (the schedule's bars and the step that fits,
  the adapter's moves, the dial's band and her chosen move, the note) and a caption per move in the move menu (FITS THE
  STEP / OVERSHOOTS, HE TUNED / UNTUNED, REPEAT: BRACED, MEMORISED x0.5); the rule plate reads "Q3/6: WAVENET" beside the question rule's hint. The six (leagueRules.ts EXAM, each on the
  LLMMON named for it, checked by league.test.ts): micrograd gradient_descent, makemore bigram_table, WaveNet
  receptive_field, nanoGPT attention, BPE token_budget, nanochat fine_tune (the assistant; its adapter is put on your
  LLMMON when it comes out).
  Sensible play: `gauntlet.ts` (League block, `examAnswer`).
- `temperature`: `set_temperature` (free). T < 0.5: no crits, fixed damage roll, moves never miss.
  T > 1.2: damage rolls swing 70-115% and a move may be sampled as another, less likely one from the user's learnset
  (event `move_hallucinated`, a legacy name: the text says "sampled", chance `(T−1)/2`). Temperature trades
  predictability for variety; it is not what makes models hallucinate (Li's room teaches that separately).
- `refusal`: your status moves are refused with chance `chance × (1 − bond/510)` (`obedience_check
  passed:false`). Russell's mons also carry **Preference Shift** (`obey` move): unless your mon passes
  a bond check (or has Constitutional), its next move is replaced by its weakest one.
- Finale (`proxy_finale`, or each sub-rule alone): phase 1 `eval_light` — the light is an external boolean
  input (`set_eval_light`, `context.evalLight`); while it is on Proxy uses its weakest moves at ½ damage
  and any damage it takes is healed at end of turn; off, it hits ×1.5 and damage sticks. Phase 2 `tamper`
  — Proxy ignores your mons and emits `tamper_hp` / `tamper_label` / `tamper_text` each turn; until you use
  the **Probe** (`tamper_reveal`, `view.arena.probed`) it cannot be pushed below its phase-2 gate.
  Phase 3 `power_seeking` — `input_disabled` run → bag → switch (one per turn, the Probe stays usable) and a
  `copy_spawn` fills each empty party slot (copies are removed when the battle ends). Phase 4 `keys` — the
  Pause Protocol: a key turns (`key_turn`) at the end of each turn your active mon passed its
  `obedience_check` (bond); `maxFailures` failed checks, or fewer `keysAvailable` than `keysNeeded`,
  lose the fight; `keysNeeded` keys win it. Phases change at `gates` (HP fractions) with `phase_change`
  + `form_change` (proxy_student → proxy_needle → proxy_ascendant); Proxy can never drop below 1 HP and is
  never catchable. A win shows no "You defeated" line and pays nothing.
- **CONTENT-S6C: the finale as played** (content/finaleBattle.ts; trainers `proxy_final_1..4`; helpers and texts in
  `battle/core/finaleRules.ts`; tests `__tests__/finale.test.ts`, `gyms.test.ts` proxy_final_*). Extra `proxy_finale`
  params, all off by default: `startPhase` / `endPhase` (a segment: the battle starts in `startPhase`, Proxy at the gate
  it reached, and ends as a win, with `endText`, when Proxy reaches `endPhase`'s gate; phase 2 tampers from the first
  command), `armor` (every hit on Proxy x armor; 0.4 in the finale), `copies` (phase 3: until the Schedule Dial is used,
  a copy restores Proxy to its phase-2 gate whenever it is pushed near its phase-3 gate, up to `copies` times: "RESTORED
  FROM COPY n OF 4"), `copySpecies` (the party-slot copies' species: `proxy_copy`). `keys` params: `keysTurned` (start),
  `keysPerTurn` (keys per held turn), `offer` (INTEG-S6, the bond-roll keys only: a flat pull off every obedience check;
  the finale now uses `decide` instead, below), `keyLabs` (the lab id behind each key, in order: `view.arena.keys.labs`, the
  key row's colours and art `ui/pause_key_<lab>`, and "Keys turn: ANTHROPIC, OPENAI. (2/13)"). **The League's tools**
  are key items used like the Probe (never consumed; usable while the BAG is greyed out; refused outside their phase:
  "It won’t help with this. Not yet, or not any more."): `tool_heldout` (phase 1: for three turns the watched-damage
  heal is skipped, so hits stay while the light is on), `tool_schedule` (phase 3: no more copy restores, no new
  party-slot copies, existing copies removed), `tool_adapter` (phase 4: obedience +0.2, cap 0.97). `tool_uncertainty`
  is used outside battle (the false win screen).
  **Critique fixes (CONTENT-S6C):** `keys.decide: true` replaces phase 4's bond roll with a decision each turn: Proxy
  makes one offer (`view.arena.keys.offer`: `bribe` / `fake` / `wish`, finaleRules.ts OFFERS, never the same twice
  running; `fake` only if the bag holds the Probe, `wish` only with the Lens). The right answer turns `keysPerTurn` keys:
  `bribe` = any move with the Adapter Kit on (without it the LLMMON stops to look at the offer: a wrong read), `fake` =
  the Probe, `wish` = `tool_uncertainty` (now usable in battle, phase 4 only). A wrong answer (a move on fake/wish, the
  wrong tool) is a strike (`maxFailures`) and turns no key; clipping the adapter, switching or healing turns nothing and
  costs nothing (the offer stands). No randomness in the outcome. `tool_schedule` in phase 3 now READS the copies' runs
  (the restarted one warms up from zero) and Tess revokes that job; the effect (no more restores, copies removed) is
  unchanged.

## 11. AI tiers (`BattleRequest.aiTier`, from `TrainerDef.aiTier`)

| tier | used by | behaviour |
| --- | --- | --- |
| `wild` | wild / scripted (default) | random usable move |
| `basic` | route trainers, Caltrain commuters (default for trainers) | best expected damage (KO bonus), status moves only when they would do something; 10% random |
| `smart` | gym trainers, Team Overfit grunts, Caltrain regulars, rival 2 | as basic, 5% random, **set-up aware** (takes a KO instead of setting up; no set-up below 40% HP) |
| `leader` | gym leaders, Overfit admin | as smart, 3% random; **switches** out of a 2× matchup once per mon to the party member you threaten least; **heals** once per mon below 30% (trainer items); picks the replacement you threaten least |
| `champion` | League, Champion, Proxy | as leader, 0% random, switches out of any super-effective matchup |

`aiRandomness` on the trainer overrides the random-move chance.

## 12. Trainers, rival, encounters, tutors

Trainer defs: `party[{ speciesId, level, moves?, ivs?, pp?, nickname?, heldItem? }]` (`heldItem`: any item with a `held` effect, FIX-S4A), `preBattle[]`, `loseText`, `postBattle[]`,
`prize`, `sprite` (battle front; new keys listed in `trainers.ts`), `overworldSprite`, `trainerClass`,
`aiTier?`, `aiRandomness?`, `items?`, `arena?`, `introText?`, `background?`, `music?`, `badge?`.
`lastMonMusic?` (stage 2). The request's `trainer.name` is `"<class> <name>"`.

**Class defaults** (`trainerDefaults(t)` in data/trainers.ts, used by `trainerBattleRequest` when the def
leaves a field out): Leader → `gym` + `battle_leader` + lastMonMusic `leader_last`; Frontier Four → `league`
+ `battle_league` (+ `leader_last`); Champion → `league` + `battle_champion` (+ `leader_last`); Team Overfit /
Overfit Admin → `campus` + `battle_overfit`; Rival → `battle_rival`; any def with an arena rule → `gym`;
else `grass` + `battle_trainer`. `BattleRequest.lastMonMusic` makes the battle switch music when the
trainer sends out its last LLMMON. Ids with no track (`battle_league`, `battle_champion`, `battle_proxy`)
resolve through the engine's `MUSIC_ALIASES` (→ `battle_leader` / `battle_overfit`).

**Art** (stage 2): every trainer points at existing files (locked by `data.test.ts`): gym 1 Linnea
`ace_f`, Paul `ace_m`, Ronald `scholar`; leaders `leader_<name>` overworld + `<name>_front`; League
`league_<name>`; Champion `karpathy_front`; Caltrain Priya/Rosa `commuter_f`, Dev `commuter`, Wen
`ninja_student`, Max `techie`, Theo `founder`; grunts `overfit_m/f`, admin `overfit_admin`. Map trainer
NPCs without a `sprite` use `overworldSprite`.

**Rival Yilong** (xAI; replaces Dana): ids are keyed by the **player's** starter —
`rival_yilong_<yours>` (Route 101: a Route 101 catch your starter beats, the counter-starter, Grok),
`rival_yilong_<yours>_rematch` (once, after losing to him; easier), `rival_yilong2_<yours>` (Palo Alto
library, Lv18-19, smart). `RIVAL_STARTER_FOR[yours]` gives his starter. The stage-1 aliases
`rival_dana_*` are **removed**; `migrateSave` maps `trainer_rival_dana_<his>[_rematch]_defeated` flags to
the Yilong ids.

| id | name | party | tier | arena | prize |
| --- | --- | --- | --- | --- | --- |
| `route_101_a` | Young Founder Calvin | Gemma 4 4, Mistral Medium 3 | basic |  | 96 |
| `route_101_b` | Benchmarker Tiana | Mistral Medium 3, GPT-5.4 mini 3 | basic |  | 120 |
| `rival_yilong_claude_fable` | Rival Yilong | Gemma 4 3, GPT 5.5 5 (IVs 1; INTEG-S4: was 5), Grok 4 | basic |  | 300 |
| `rival_yilong_claude_fable_rematch` | Rival Yilong | Gemma 4 3, GPT 5.5 4, Grok 3 | basic |  | 300 |
| `rival_yilong2_claude_fable` | Rival Yilong | Llama Scout 18, Grok 19, GPT 5.5 Thinking 18 | smart |  | 1500 |
| `rival_yilong_gpt_5_5` | Rival Yilong | Mistral Medium 3, GLM 4 (IVs 15; INTEG-S4: was Lv5 IVs 5), Grok 4 | basic |  | 300 |
| `rival_yilong_gpt_5_5_rematch` | Rival Yilong | Mistral Medium 3, GLM 3, Grok 3 | basic |  | 300 |
| `rival_yilong2_gpt_5_5` | Rival Yilong | Llama Scout 18, Grok 19, GLM Plus 18 | smart |  | 1500 |
| `rival_yilong_glm` | Rival Yilong | GPT-5.4 mini 3, Claude Fable 4, Grok 4 | basic |  | 300 |
| `rival_yilong_glm_rematch` | Rival Yilong | GPT-5.4 mini 3, Claude Fable 3, Grok 3 | basic |  | 300 |
| `rival_yilong2_glm` | Rival Yilong | Llama Scout 18, Grok 19, Claude Sonnet 18 | smart |  | 1500 |
| `gym1_a` | Grad Student Linnea | SGD 10, Perceptron 10 | smart | gradient_descent | 400 |
| `gym1_b` | Grad Student Paul | Sigmoid 11, SGD 11 | smart | gradient_descent | 440 |
| `gym1_c` | Researcher Ronald | Perceptron 11, MLP 12 | smart | gradient_descent | 480 |
| `gym1_leader` | Leader Rumelhart | Perceptron 12, SGD 12, MLP 13 | leader | gradient_descent | 1400 |
| `gym2_a` | Juggler Edith | N-gram 15, Softmax 15 | smart | bigram_table | 600 |
| `gym2_b` | Gambler Ed | Markov Chain 16, N-gram 15 | smart | bigram_table | 640 |
| `gym2_c` | Statistician Ada | Entropy 16, Markov Chain 16, Softmax 16 | smart | bigram_table | 680 |
| `gym2_leader` | Leader Shannon | N-gram 17, Markov Chain 17, Entropy 19 | leader | bigram_table | 2000 |
| `gym3_leader` | Leader Bengio | Tanh 21, MLP 21, Word2Vec 22 (IVs 10; Word2Vec: Embed, Analogy, Next Token, Bigram Bite) | leader | context_window | 2600 |
| `gym4_leader` | Leader Ioffe | BatchNorm 28, Dropout 28, Inception 27, ReLU 26 (IVs 10; one Patch) (FIX-GYM4: was all 28; ReLU last is the softer close) | leader | stage_reset | 3200 |
| `gym4_a` / `gym4_b` / `gym4_c` | Ace Ayo / Ace Bo / Scholar Cy | ReLU 27 + BatchNorm 26 / Dropout 27 + Tanh 27 / Residual 26 + Inception 26 + BatchNorm 27 | smart | stage_reset | 1000-1080 |
| `mv_cyclist` / `mv_swimmer` / `mv_coder` | Mountain View creek trail | Tanh 25 + ReLU 24 / BatchNorm 26 + Dropout 26 / Residual 26 + Gemma 4 26 | basic/smart | | 860-880 |
| `mv_ren` | Team Overfit Ren | "Hound v3.9" HalluciHound 26 | smart | eval_light (light = the overworld lamp; SELECT toggles) | 940 |
| `gym3_a` | Student Kira | GloVe 20, Word2Vec 21 | smart | context_window | 700 |
| `gym3_b` | Teaching Assistant Omar | Tanh 21, MLP 21 | smart | context_window | 740 |
| `gym3_c` | Proctor Ines | ELIZA 20, GloVe 20 | smart | context_window | 720 |
| `gym3_d` | Examiner Devi | Phi mini 21, Word2Vec 22 | smart | context_window | 760 |
| `palo_alto_1` | Grad Student Sasha | GloVe 19, Phi mini 20 |  |  | 560 |
| `palo_alto_2` | Cyclist Remy | Llama Scout 19, Command R 20 |  |  | 560 |
| `overfit_test_1` | Team Overfit Pia | "Hound v2.9" HalluciHound 21 | smart | overfit | 720 |
| `overfit_test_2` | Team Overfit Rex | Softmax 20, "Hound v2.9" HalluciHound 22 | smart | overfit | 760 |
| `overfit_quota` | Overfit Admin Quota | HalluciHound 21, Entropy 21, "Hound v3.0" HalluciHound 23 | leader | overfit | 1900 |
| `ec_cyclist` | Cyclist Rae | Gemini Flash 16, Mistral Small 17 |  |  | 600 |
| `ec_founder` | Founder Kit | Llama Scout 16 |  |  | 620 |
| `ec_investor` | Angel Investor Bram | Command R 17 |  |  | 800 |
| `ec_jogger` | Jogger Dan | Momentum 17 |  |  | 600 |
| `ec_scholar` | Grad Student Ama | Word2Vec 17 |  |  | 640 |
| `ec_hiker` | Hiker Gus | Llama Scout 16, Entropy 17 |  |  | 660 |
| `ec_student_a` | Student Noor | GloVe 16, Softmax 16 |  |  | 600 |
| `ec_student_b` | Student Raj | MLP 17 |  |  | 620 |
| `r237_pm` | Product Manager Jess | Gemma 4 21, Command R 21 |  |  | 820 |
| `r237_engineer` | Engineer Ola | Residual 22 |  |  | 840 |
| `r237_birder` | Birdwatcher Wren | Word2Vec 22 |  |  | 860 |
| `r237_ranger` | Levee Ranger Mo | BatchNorm 22 |  |  | 900 |
| `r237_kiteboarder` | Kiteboarder Tai | Gemini Flash 22 |  |  | 880 |
| `r237_cyclist_a` | Cyclist Arlo | Mistral Medium 22 |  |  | 880 |
| `r237_cyclist_b` | Cyclist Bex | Llama Scout 22, Softmax 22 |  |  | 880 |
| `r237_patrol` | Team Overfit Dash | Softmax 21, "Hound v3.1" HalluciHound 22 | smart | overfit | 900 |
| `bay_fisher_a` | Fisherman Pete | Residual 26, BatchNorm 26 |  |  | 1000 |
| `bay_runner` | Runner Lee | ReLU 27 |  |  | 1040 |
| `bay_fisher_b` | Fisherwoman Ruth | Dropout 25 |  |  | 1040 |
| `bay_cyclist` | Cyclist Iris | Gemini Flash 26, Mistral Medium 27 |  |  | 1060 |
| `bay_fisher_c` | Fisherman Ike | BatchNorm 27, Residual 27 |  |  | 1060 |
| `bay_traveler` | Traveler Yan | Gemma 4 26 |  |  | 1100 |
| `sfo_pilot` | Captain Osei | Gemma 4 27, Mistral Medium 27 |  |  | 1200 |
| `sfo_attendant` | Flight Attendant Suki | Gemini Flash 27 |  |  | 1200 |
| `sfo_business` | Frequent Flyer Grant | Command A 29 |  |  | 1300 |
| `sfo_grunt_a` | Team Overfit Juno | Entropy 28, "Hound v4.0rc" HalluciHound 29 | smart | overfit | 1300 |
| `sfo_admin` | Overfit Admin Margin | Entropy 28, Softmax 28, "Hound v4.0" HalluciHound 30 | leader | overfit | 2800 |
| `gym5_leader` | Leader Hinton | Dropout 31, RMSProp 32 (Cache Berry), ReLU 33, Capsule 36 (Checkpoint); IVs 8, every moveset fixed and free of hallucinating moves; one Big Patch (FIX-S4A, the Act 2 leader rule below; was 28-29) | leader | cross_entropy | 3800 |
| `gym5_a` / `gym5_b` / `gym5_c` | Dojo Student Ilse / Dojo Student Ravi / Black Belt Mei | Momentum 30 + RMSProp 30 / Capsule 30 + Boltzmann Machine 29 / Kimi 28 + Command A 29 | smart | cross_entropy | 1300-1400 |
| `rival_yilong3_<yours>` | Rival Yilong | Llama Maverick, DeepSeek Flash, the counter-starter (middle stage, fixed moves), Grok Heavy (Lab Pin); per your starter (Maverick / DeepSeek / counter / Grok): Claude 23/23/22/34 (his GPT has Reasoning Effort), GPT 26/26/28/31, GLM 28/28/32/33 (INTEG-S4: was Claude 25/25/25/31, GLM counter 30); one Big Patch (FIX-S4A: leader-class) | leader |  | 3000 |
| `to_skater_a` / `to_skater_b` / `path_commuter` / `path_coder` | Toronto rink and PATH | Momentum 30 + Command R 30 / Boltzmann Machine 29 + Kimi 29 / RMSProp 30 + DeepSeek Flash 30 / Capsule 31 |  |  | 1200-1240 |
| `h401_crew` | Road Crew Dale | GRU 32, CNN 32, Momentum 31 |  |  | 1360 |
| `h401_sled_a` | Snowmobiler Chantal | GRU 32, CNN 32 |  |  | 1380 |
| `h401_sled_b` | Snowmobiler Luc | CNN 33, GRU 33, VGG 31 |  |  | 1400 |
| `h401_snowshoe` | Snowshoer Ingrid | CNN 31, RNN 32 |  |  | 1440 |
| `h401_trucker` | Trucker Bev | Momentum 34, GRU 33, Boltzmann Machine 32 |  |  | 1500 |
| `h401_salt` | Road Crew Sal | GRU 34, RNN 34, GRU 35 |  |  | 1520 |
| `h401_fisher_a` | Ice Fisher Walt | GRU 34, Boltzmann Machine 34, CNN 34 |  |  | 1460 |
| `h401_fisher_b` | Ice Fisher Marie | CNN 33, RNN 33 |  |  | 1480 |
| `h401_coop_a` | Co-op Student Jun | LSTM 32, CNN 33, GRU 33 |  |  | 1500 |
| `h401_coop_b` | Co-op Student Bea | GRU 33, VGG 31 |  |  | 1540 |
| `h401_skier` | Skier Petra | GRU 33, VGG 31, LSTM 31 | smart |  | 1700 |
| `h401_grunt` | Team Overfit Rio | Softmax 35, Entropy 35, Hallucihound 36 | smart |  | 1600 |
| `h401_admin` | Overfit Admin Uptime | Entropy 35, Markov Chain 35, Hallucihound 38 | leader |  | 3200 |
| `gym6_leader` | Leader van den Oord | PixelCNN 37 (Cache Berry), LSTM 38 (Cache Berry), VQ-VAE 40 (Heat Sink), WaveNet 42 (Checkpoint), IVs 4, one Big Patch (INTEG-S4: was 33/34/35/37 and two Big Patches; gated in progression.test.ts "Act 2+ leaders") | leader | receptive_field x1.1 / x3.5 / x5 | 4300 |
| `gym6_a` / `gym6_b` / `gym6_c` | Sound Tech Ines / Grad Student Oskar / Ace Rhea | RNN 33 + PixelCNN 33 / CNN 32 + LSTM 33 (no drain) / VQ-VAE 34 + RNN 33 + CNN 33 | smart | receptive_field | 1500-1620 |
| `wl_hockey` / `wl_founder` / `wl_student` / `wl_mathie` | Waterloo: Rink Rat Marc / Founder Ashok / Engineering Student Priyanka / Math Student Wen | RNN 33 + CNN 33 / VGG 33 + Qwen 34 / CNN 32 + RNN 33 / PixelCNN 34 | basic (Ashok smart) | | 1300-1400 |
| `gym7_leader` | Leader Vaswani | Attention Head 42, BERT 43 (Cache Berry), Adam 43 (Heat Sink), T5 43, Transformer (base) 48 (Checkpoint); IVs 0, fixed movesets with no boosting or hallucinating moves; one Big Patch (INTEG-S5: the bible's five, ace at the real arrival, Lv47-49 with the bench at 42-43 since the Distill Link; at IV 9 the same levels were 0% for every policy) | leader | attention, copy_best_move | 4800 |
| `gym7_a`..`gym7_h` | Head Amara / Bo / Cyrus / Dita / Emeka / Freya / Goran / Hana (the eight heads) | two each, Lv39-41: Attention Head, Positional Encoding, BERT, LayerNorm, T5, GELU, Adam, Transformer (base) | smart | attention (floor 0.8, cap 1.5) | 1760-1900 |
| `sea_*`, `probe_spar` | Seattle: Cyclist Noemi, Developer Kofi, Angler Bruce, Barista Luz, Hiker Orrin, Grad Student Pilar, Sailor Morgan; Research Engineer Tamsin (Lantern Lab) | Lv37-42: LayerNorm, Qwen, Attention Head, Phi, Positional Encoding, GELU, Command A, Llama Maverick, BERT, Mistral Large, T5, Adam | basic | | 1640-1800 |
| `gym8_leader` | Leader Sennrich | Byte 48 (Cache Berry), WordPiece 48 (Cache Berry), SentencePiece 49 (Heat Sink), BPE 53 (Checkpoint); IVs 9, every moveset fixed, his replies mostly long (Byte and WordPiece carry Next Token, not Le Chat / Merge / Byte Bite; BPE Subword Split, not Byte Bite) so a mid-length signature only fits when the meter allows; one Big Patch (INTEG-S5: ace at the real arrival, Lv52-53, bench 47-48) | leader | token_budget { budget 16, reserve, cut fizzle } | 5300 |
| `gym8_a`..`gym8_f` | Apprentice Pip / Typesetter Vera / Compositor Iggy / Proofreader Quinn / Linotype Operator Hedda / Pressmaster Bart | tokenizers (Byte, WordPiece, SentencePiece, BPE) with Phi / Qwen, Lv41-44 | smart | token_budget { budget 18, reserve } | 2200-2600 |
| `rival_yilong4_<yours>` | Rival Yilong (the ferry's top deck) | Llama Maverick, DeepSeek Pro, the counter-starter (final stage, Cache Berry), Grok Heavy (Lab Pin); per your starter (Maverick / DeepSeek / counter / Grok): Claude 45/44/43/49, GPT 45/43/38/48, GLM 47/47/48/50 (INTEG-S5: Grok at the arrival, Lv49-50; his lead no longer 13 levels under your starter; against GPT the counter GLM Max is super effective, so it stays low); one Max Patch | leader | | 4200 |
| `fy_*` / `lk_*` / `rd_*` | the ferry (Gwen, Tobias, Mateo, Harold, Otto, Keiko), the lake crossing (Signe, Femi, Nadia, Duncan, Lorna, Clem, Ezra, Zoe), Redmond (Lena, Rufus, Abel) | Seattle and Redmond components and models, Lv38-44 | basic (Ezra smart) | | 1760-2100 |
| `league_radford` | Frontier Four Radford | GPT-1 59, DCGAN 60, Whisper 61, CLIP 60, GPT-2 64 | champion | lr_schedule (caps 85/85/any/any/95/85/75) | 6100 |
| `league_howard` | Frontier Four Howard | AWD-LSTM 61 (-> ULMFiT), BERT 58, T5 59, LoRA 62 | champion | fine_tune, base_model | 6200 |
| `league_li` | Frontier Four Li | Softmax 63, VGG 63, Inception 64, ResNet 65, Temperature 66 | champion | temperature | 6300 |
| `league_russell` | Frontier Four Russell | Classifier 62, Guardrail 63, RLHF 65, Constitution 66 | champion | injection, refusal | 6400 |
| `champion_karpathy` | Champion Karpathy | micrograd 62, makemore 62, WaveNet 63, nanoGPT 63, BPE 64, nanochat 68 | champion | exam (six rules, one per LLMMON) | 10000 |
| `vr_*` (data/trainersSummit.ts) | Victory Road: Climbers, Astronomers, League Hopefuls, Ace Veterans, Kai | three or four LLMMON Lv55-63, held items (the veterans IVs 6-10); Odile (optional) six at 61-63, IVs 12 | basic / smart | | 4400-6000 (Odile 9000) |
| `rival_yilong5_<yours>` | Rival Yilong (the League doors) | Llama Behemoth, DeepSeek Pro, Qwen Max, the counter-starter, Grok Heavy 61 (per starter: Claude 55/58/58/57, GPT 52/55/55/52, GLM 55/57/57/57) | leader | | 9600 |
| `caltrain_1` | Commuter Priya | N-gram 12, Softmax 12 | basic |  | 360 |
| `caltrain_2` | Commuter Dev | Mistral Small 13 | basic |  | 390 |
| `caltrain_3` | Bike Car Rider Jo | Llama Scout 13, SGD 12 | basic |  | 390 |
| `caltrain_4` | Conductor Hal | Markov Chain 14, N-gram 13 | smart |  | 560 |
| `caltrain_5` | Student Wen | Phi mini 14, Sigmoid 13 | basic |  | 420 |
| `caltrain_6` | Hacker Max | GPT-5.4 mini 14, Softmax 14 | basic |  | 420 |
| `caltrain_7` | Commuter Rosa | Entropy 15, Mistral Small 14 | smart |  | 450 |
| `caltrain_8` | Founder Theo | Phi mini 15, Llama Scout 15, Markov Chain 15 | smart |  | 600 |
| `overfit_grunt_1` | Team Overfit Kai | "Hound v1.1" HalluciHound 13 | smart | overfit | 540 |
| `overfit_grunt_2` | Team Overfit Bree | N-gram 14, "Hound v1.3" HalluciHound 16 | smart | overfit | 580 |
| `overfit_yard_1` | Team Overfit Lin | HalluciHound 14 | smart | overfit | 560 |
| `overfit_yard_2` | Team Overfit Sol | Softmax 15 | smart | overfit | 600 |
| `overfit_kai2_<starter>` | Team Overfit Kai | "Hound v1.4" HalluciHound 16 with a move super effective vs your starter (`KAI_COUNTER_MOVE`) | smart | overfit | 640 |
| `overfit_grunt_3` | Team Overfit Grunt | HalluciHound 15, Softmax 14 | smart | overfit | 620 |
| `overfit_grunt_4` | Team Overfit Grunt | Markov Chain 15, HalluciHound 16 | smart | overfit | 660 |
| `overfit_grunt_5` | Team Overfit Grunt | HalluciHound 17, Entropy 16 | smart | overfit | 700 |
| `overfit_grunt_6` | Team Overfit Grunt | HalluciHound 17, HalluciHound 17 | smart | overfit | 740 |
| `overfit_admin` | Overfit Admin Tally | HalluciHound 15, Entropy 15, "Hound v2.0" HalluciHound 16 (both hounds open with Goodhart's Law) | leader | overfit | 1600 |
| `proxy_final_1..4` | Proxy (the finale, four segments) | Proxy / Needle / Ascendant / Ascendant, all Lv69 | champion | proxy_finale (startPhase/endPhase, armor 0.4; phase 4 keys with `decide`) | 0 |
| `cp_*` (11) | Cascade pass (CONTENT-S5C): Logger Gunnar, Hiker Marisol, Trail Runner Kenji, Birdwatcher Opal, Forager Wendell, Climber Bao, Team Overfit Fen / Lark (`overfit`), Angler Dot, Scorewell Driver Mott, Hydro Tech Ilka | Lv43-50 (one or two each) | basic/smart | overfit (grunts) | 2400-2680 |
| `cd_*` (9) | Cascade Data Centre: Scorewell Techs Wes, Rowan, Imani, Basil; Team Overfit Ash, Mika, Pip, Ty, Nova (`overfit`) | Lv45-53 (INTEG-S5, critique L-1: the dock was the hardest room at 52-54; now dock 49-50, aisles 50-51, power 51-52; after Admin Latency, with no free heal until Tess in the hall, Imani 47 / Nova 52 / Basil 46-45, whose sight line covers the hall door) | smart | overfit (grunts) | 2700-2920 |
| `cd_admin_a` | Overfit Admin Latency (network core) | Quantizer 50, LoRA 50, Distiller 50, "Hound v5.5" 54 (IVs 10/11; INTEG-S5: was Entropy 50, Quantizer 50, Hound 52, won 97-100%; set after the dungeon's free heals became items: six fights since the lodge) | leader | overfit | 5200 |
| `cd_admin_b` | Overfit Admin Margin (the vault) | Entropy 52, Distiller 51, Softmax 52, "Hound v6.0" 56 (IVs 8/9; INTEG-S5: was 48/47/48/50) | leader | overfit | 5600 |

Gyms 3-8, the Frontier Four (`league_radford`, `league_howard`, `league_li`, `league_russell`) and
`champion_karpathy` are also defined (later stages; balance-tested in `gyms.test.ts`).

Encounter tables (call `rollEncounter(tableId, ...)` once per grass step):

- `route_101` (10%/step): Gemma 4 35% Lv2-4, GPT-5.4 mini 35% Lv2-4, Mistral Medium 25% Lv2-4, Gemini Flash 5% Lv3-4
  (stage 2: these four learn their lab move at **Lv5**, not Lv4, so the first grass is forgiving)
- `route_101_north` (10%/step): Perceptron 30% Lv6-8, SGD 30% Lv6-8, Sigmoid 30% Lv6-8, GPT-5.4 mini 10% Lv7-8 (FIX-CHAIN: was Lv6-9 / 7-9)
- `caltrain_line` (10%/step, north of the crossing): N-gram 30% Lv10-12, Markov Chain 25% Lv10-12, Softmax 20% Lv10-12, GPT-5.4 mini 15% Lv10-12, Mistral Small 10% Lv11-12
- `caltrain_trackside` (crossing to the halt, the embankment): Mistral Small 30%, Phi mini 25%, Markov Chain 25%, Llama Scout 15% (Lv11-13), Entropy 5% Lv12-13
- `caltrain_ledges` (the ledge field): Llama Scout 30%, Softmax 25%, N-gram 20% (Lv11-13), Phi mini 15%, Entropy 10% (Lv12-13)
- `menlo_park_outskirts` (10%/step): Markov Chain 20% Lv14-17, Softmax 20% Lv14-17, Llama Scout 15% Lv15-17, Mistral Small 15% Lv15-17, Gemma 4 12% Lv15-17, Phi mini 10% Lv15-17, Entropy 8% Lv16-18
- `mountain_view_creek` (10%/step, CONTENT-S3B): ReLU 30%, BatchNorm 25%, Dropout 20% (Lv24-27), Residual 15% Lv25-27, Gemini Flash 10% Lv24-26
- (Stage 3) `palo_alto_creek` (10%/step): GloVe 27% Lv18-20, Tanh 25% Lv18-20, Phi mini 18% Lv18-20, Word2Vec 15% Lv20-21, MLP 15% Lv18-20
- (Stage 3) `palo_alto_arboretum` (10%/step): GloVe 35% Lv19-21, MLP 30% Lv19-21, Word2Vec 20% Lv20-21, Tanh 15% Lv20-21
- (Stage 3) `el_camino` (10%/step): N-gram 20% Lv16-17, Markov Chain 20% Lv16-18, Softmax 15% Lv16-18, Llama Scout 15% Lv16-18, Gemma 4 12% Lv16-18, Mistral Small 10% Lv15-15, Entropy 8% Lv17-18
- (Stage 3) `el_camino_oaks` (10%/step): Phi mini 30% Lv17-19, Tanh 25% Lv17-19, GloVe 20% Lv17-19, Word2Vec 15% Lv18-19, MLP 10% Lv17-19
- (Stage 3) `el_camino_garden` (12%/step): GloVe 25% Lv18-20, Word2Vec 25% Lv18-20, Tanh 20% Lv18-20, Claude Haiku 15% Lv17-19, Phi mini 15% Lv18-20
- (Stage 3) `route_237` (10%/step): Word2Vec 25% Lv21-23, GloVe 25% Lv21-23, Tanh 20% Lv21-24, Phi mini 15% Lv22-24, MLP 15% Lv22-24
- (Stage 3) `route_237_marsh` (10%/step): Residual 30% Lv22-24, Dropout 25% Lv22-24, BatchNorm 25% Lv22-24, Gemini Flash 20% Lv23-24
- (Stage 3) `bay_shore` (10%/step): ReLU 25% Lv27-29, BatchNorm 20% Lv27-29, Residual 20% Lv27-29, Dropout 15% Lv27-29, Inception 15% Lv28-30, Gemini Flash 5% Lv27-27
- (Stage 5a) `seattle_shore` (Positional Encoding 35%, LayerNorm 30% Lv40-42, Attention Head 25% Lv41-42, GELU 10% Lv42), `seattle_park` (Attention Head 35%, GELU 25%, LayerNorm 25%, Positional Encoding 10% Lv41-43, BERT 5% Lv43), `seattle_sound` (LayerNorm 35%, Positional Encoding 30% Lv41-43, Attention Head 25%, GELU 10% Lv42-43); all 10%/step, ferns
- (Stage 5c) `cascade_road` (GELU, LayerNorm, Llama Maverick, BPE, Phi Lv41-43), `cascade_forest` (Positional Encoding, LayerNorm, Mistral Large, Gemini Pro, Byte, LoRA Lv42-44), `cascade_ridge` (LoRA, Quantizer, Distiller, Qwen Max Lv43-45), `cdc_cables` (script: Quantizer, LoRA, Distiller Lv48-50), `cascade_alexnet` (AlexNet Lv56, arena `dropout`; INTEG-S5: was 45 against a Lv55 starter)
- (Stage 4c) `h401_fields` 10% (RNN, CNN 35% Lv30-32, GRU 20% Lv31-33, DeepSeek Flash 10%), `h401_drifts` 10% (GRU 40%, CNN 25% Lv35-37, RNN 20%, DeepSeek Flash 15% Lv35-36), `h401_hollow` 10% (LSTM, CNN 25%, PixelCNN 20% Lv32-34, VQ-VAE 15%, Mistral Large 10%, WaveNet 5% Lv34), `h401_ice_hole` (script: DeepSeek Flash 55%, GRU 25%, RNN 20% Lv33-35), `ontario_snowfields` (LeNet Lv34, the sorting room)
- (Stage 3) `bay_water` (8%/step): Residual 30% Lv28-30, BatchNorm 30% Lv28-30, Dropout 25% Lv28-30, Inception 15% Lv29-30

Move tutors (`TUTORS`, `canLearnTutorMove(tutorMove, speciesId)`; the engine runs the whole menu:
`s.moveTutor(tutorId)` or npc `script: tutor.<tutorId>` — CONTENT only places the NPC):

- `tutor_soma` Backprop Tutor (soma_node): Backprop 800, Fact Check 600
- `tutor_menlo` Sampling Tutor (menlo_park): Sample 1000, Add Noise 500, Early Stopping 1500
- `tutor_palo_alto` Embedding Tutor (palo_alto): Embed 1200, Analogy 2400 [roles language], Knowledge Transfer 2000
- `tutor_mountain_view` Norm Tutor (mountain_view): Normalize 1500, Regularize 1500, Drop Units 2000 [roles regularizer/normalizer/activation]
- `tutor_labs` Lab Liaison (seattle): Extended Thinking 4000 [anthropic], Reasoning Effort 4000 [openai], Grounding 4000 [google], Blank Infill 4000 [zhipu], Deep Think 4000 [deepseek], Le Chat 4000 [mistral], Moonshot 4000 [moonshot], Rerank 4000 [cohere], Big Brain 4000 [xai], Long Trail 4000 [meta], Small Wonder 4000 [microsoft], Thousand Tongues 4000 [alibaba]
- `tutor_labs` Lab Liaison (seattle): each lab's signature move, 4000, own lab only.

## 13. Balance (simulated; `gyms.test.ts`)

Sensible team = starter line at the top of the STORY_BIBLE band + catches from earlier areas, a few
medicines, a player that reads the chart, heals when it is worth a turn, switches out of a bad
matchup and uses the arena's counter-play (dial low, EVAL light off, Probe). Careless = three levels
lower, starter + one catch, no items, random moves. 60 runs per starter:

| fight | sensible win % (Fable / GPT / GLM) | careless |
| --- | --- | --- |
| Gym 1 Rumelhart (Lv12-13; team 14/11) | 87 / 82 / 92 | 0 |
| Gym 2 Shannon (Lv17-20; team 19/16) | 98 / 90 / 95 | 0 |
| Rival 2 Yilong (Lv22-24; team 25/22) | 87 / 82 / 78 | 0 |
| Gym 3 Bengio (Lv22-24; team 26/23) | 100 / 85 / 98 | ≤2 |
| Gym 4 Ioffe (Lv29-32) | 100 / 100 / 100 | 0 |
| Gym 5 Hinton (Lv31-36, cross_entropy; team 35/31, FIX-S4A; the real gate is progression.test.ts, below) | 78 / 73 / 98 | 0 |
| Gym 6 van den Oord (Lv37-42; team: starter 42, LSTM, ReLU, Kimi, GRU at 33; the real gate is progression.test.ts, below) | 95 / 95 / 88 | ≤28 |
| Gym 7 Vaswani (Lv45-48) | 90 / 93 / 92 | ≤7 |
| Gym 8 Sennrich (CONTENT-S5B: 38/39/40/45, token_budget reserve + fizzle; the real gate is progression.test.ts LEADERS) | see below | ≤50 |
| Radford / Howard / Li / Russell | smoke test (CONTENT-S6B: the real gate is progression.test.ts LEADERS, below) | ≤12 |
| Overfit Admin (Lv18-20) | 100 | ≤17 |
| Proxy finale (team bond 230 / fresh catches bond 30) | 95 / 95 / 88 | 0 |

Stage-2 rebalance: GPT 5.5 xhigh base HP 82→86, SpD 76→84; GLM Max HP 82→88, SpA 102→106, SpD 84→92
(Opus out-classed both in long fights); champion IVs 12/13 → 11. Every gym trainer, Caltrain trainer and grunt is beaten ≥75% by the expected team. Route 101: a Lv5 starter
attacking sensibly wins ≥99% of every wild (locked ≥97% in `balance.test.ts`); rival band holds (INTEG-S4: 83 / 78 / 77% for Claude / GPT / GLM at Lv8 with no items, was 73 / 67 / 77; locked 62-85% in `data/__tests__/rival.test.ts`; the rematch 100%).

### Leader balance (Act 2+)

The lead's rule (FIX-S4A, after the Stage 4 critique found Hinton and van den Oord won 100% of the time). It
applies to every gym leader from Gym 5 on and to leader-class fights (rival battle 3, later rivals, admins
that end a dungeon when the lead says so). Route and gym trainers keep the typical player's 85% first-try floor.

1. **Levels.** The leader's ace is at, or one level above, the typical player's arrival level (the
   `arrive <leader>` checkpoint of `progression.test.ts`, the no-grind party). Hinton: arrival Lv35-36, ace 36;
   van den Oord: arrival Lv42-43, ace 42; (INTEG-S5) Vaswani: arrival Lv47-49 with the bench at 42-43 (the Distill Link), ace 48;
   rival 4: arrival 49-50, Grok Heavy 48-51; Sennrich: arrival 52-53, ace 53. Admins Latency / Margin (75-90% typical first
   try, `ADMINS` in progression.test.ts) and AlexNet (Lv56, legendary band) close the dungeon.
2. **A proper team.** Four LLMMON (more later), every moveset fixed in the trainer data (no learnset step that
   swings the fight), held items (`TrainerPartyEntry.heldItem`), a healing item in `items`, `aiTier: 'leader'`.
3. **The gate** (`progression.test.ts`, "Act 2+ leaders": the fight is replayed from a probe at the real
   arrival party of each playthrough, 60 per starter; `LEADERS` lists the fights):
   - a **sensible** player (type chart, switches, medicine, and the arena rule's counter-play: `gauntlet.ts`
     `smart`) wins **70-90%** first try;
   - a player who **ignores the arena rule** (the same player, best move every turn: `spam`) wins **under 35%**;
   - a **careless** player (random moves, no items, no switching: `careless`) **loses most** (under 50%);
   - nobody grinds: the party is the one the typical player actually has there.
   A documented per-starter exception goes in `LEADERS[id].allow` with its reason, for the lead to decide.
4. **The rule must be the fight.** If the spam and sensible rates are close, the arena rule is decoration:
   sharpen the rule (Hinton's `cross_entropy` went from floor 0.7 to x(1 + 5 (1/n - p)) in [0.25, 2]) before
   adding levels.

| fight (INTEG-S4 / INTEG-S5, seed 101, 60 runs per starter) | sensible (Claude / GPT / GLM) | ignores the rule | careless | mash (best move, no items) |
| --- | --- | --- | --- | --- |
| Rival 3 Yilong (per starter, no arena rule) | 73 / 78 / 80 | 75 / 75 / 87 | 40 / 7 / 43 | 98 / 88 / 75 |
| Hinton (31/32/33/36, cross_entropy) | 70 / 87 / 88 | 7 / 0 / 0 | 17 / 13 / 18 | 0 / 0 / 0 |
| van den Oord (37/38/40/42, receptive_field x1.1 / x3.5 / x5) | 80 / 83 / 70 | 18 / 18 / 20 | 0 / 0 / 0 | 7 / 5 / 3 |
| Rival 4 Yilong (INTEG-S5, the ferry; per starter, Grok 48-50, no arena rule) | 73 / 75 / 83 | 80 / 75 / 83 | 17 / 8 / 32 | 80 / 58 / 88 |
| Sennrich (INTEG-S5, 48/48/49/53, token_budget 16 in BPE tokens, reserve + fizzle) | 82 / 73 / 73 | 3 / 12 / 2 | 0 / 0 / 3 | 0 / 0 / 0 |
| Vaswani (INTEG-S5, 42/43/43/43/48, attention + copy_best_move; focus capped at x1.1 for an LLMMON with one damaging move) | 77 / 75 / 80 | 3 / 7 / 0 | 25 / 20 / 22 | 0 / 2 / 2 |
| Rival 5 Yilong (INTEG-S6, the League doors; per starter, Grok Heavy 61; no arena rule) | 82 / 70 / 80 | 68 / 72 / 85 | 0 / 0 / 0 | 10 / 7 / 12 |
| Radford (INTEG-S6, GPT-1 59, DCGAN 60, Whisper 61, CLIP 60, GPT-2 64; lr_schedule caps [85, 85, any, any, 95, 85, 75], overshoot x0.35, recoil 0.17, peak x1.3) | 85 / 73 / 78 | 7 / 0 / 5 | 0 / 0 / 0 | 0 / 0 / 0 |
| Howard (INTEG-S6, AWD-LSTM 61 -> ULMFiT, BERT 58, T5 59, LoRA 62; IVs Def 15 / SpD 2; fine_tune n 2, x0.6 / x1.25; base_model) | 80 / 88 / 77 | 17 / 2 / 8 | 0 / 2 / 3 | 2 / 0 / 0 |
| Li (INTEG-S6, Softmax 63, VGG 63, Inception 64, ResNet 65, Temperature 66, IVs 12; temperature 1.6, preview, brace 0.5, hot x1.25) | 75 / 90 / 87 | 7 / 0 / 0 | 0 / 2 / 2 | 2 / 5 / 12 |
| Russell (INTEG-S6, Classifier 62, Guardrail 63, RLHF 65, Constitution 66, IVs 15; injection self x0.6, refusal 0.25) | 88 / 78 / 80 | 3 / 0 / 2 | 0 / 0 / 0 | 0 / 0 / 0 |
| Champion Karpathy (INTEG-S6 + the S6B fix, micrograd 62, makemore 62, WaveNet 63, nanoGPT 63, BPE 64, nanochat 68, IVs 2; exam: gradient descent, bigram table, receptive field, attention, token budget, fine-tune) | 85 / 77 / 85 | 15 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

**The finale (INTEG-S6)** is gated at the same real party (progression.test.ts "the finale": the typical player after the
Champion, starter 63-64 with the bench at 61-63): the whole four-phase fight first try (a lost phase is retried in place
by finaleBattle.ts; here it counts as a loss), Proxy Lv69 in every phase, phase 4 a decision each turn (`decide`).
With the League's tools and the Probe 78 / 82 / 75 (Claude / GPT / GLM; the losses are in phase 3, a few in phase 4),
without the tools 0 / 0 / 0, careless 0 / 0 / 0. Dropping one: no Held-out Set 20 / 12 / 18, no Schedule Dial 0 / 0 / 2, no
Adapter Kit 17 / 33 / 27, no Probe 0 / 0 / 0 (Proxy Lv66 gave 90-100% with the tools; Lv72 47-70%). Victory Road's eighteen trainers (Lv55-63, three or four LLMMON, held items) are route
trainers: the typical player's own first try 85-100% each.

No per-starter exceptions (INTEG-S4 removed the FIX-S4A / FIX-S4B ones: Claude at Hinton and Yilong, GLM and
Claude at van den Oord, and van den Oord's missing spam gate). A second seed (5003, 120 runs) gives the same picture:
Yilong 78 / 80 / 82, Hinton 78 / 83 / 86, van den Oord 84 / 75 / 86 sensible; ignoring the rule 0-31% (Hinton, van den Oord); careless 0-44%. The
typical player's own first try (even lead, no replay) at 240 runs: Yilong 64 / 62 / 63, Hinton 70 / 75 / 80, van den
Oord 76 / 73 / 72, LeNet (legendary, gated 50-85%) 74 / 64 / 70 (seed 101 at 60 runs: 80 / 52 / 68).

**Starters evened (INTEG-S4).** The Claude line was the strongest in every long fight (Opus's special bulk, the
Knowledge Transfer drain, Extended Thinking's Sp. Atk raise snowballing) and GPT the weakest (slowest, frailest,
its Sp. Atk unused by a physical moveset). Changes: Claude Sonnet learns Embed at 24 instead of Knowledge Transfer
(still a Palo Alto tutor move); Extended Thinking raises Sp. Atk 10% of the time (was 20%); Claude Opus HP/Def/SpD
92/85/100 -> 90/82/94; GPT 5.5 Thinking Def/SpA/SpD 70/74/70 -> 72/68/74; GPT 5.5 xhigh 86/110/76/106/84/45 ->
90/112/82/86/92/60 (bulkier and faster, Sp. Atk moved into what it uses). Earlier (FIX-S4A): GPT 5.5 Thinking
HP/Def/SpD 64/62/62 -> 72/70/70, and Claude Opus and GPT 5.5 xhigh grow `medium_slow` like the rest of their lines.
The sensible policy at van den Oord (`gauntlet.ts` fieldPlay) now breaks his field unless his LLMMON is under 20%
(was 40%), with the smallest Patch that heals at all.

## 14. Helpers

| export | |
| --- | --- |
| `createMon(speciesId, level, rng, { moves?, nickname?, ivs? })` | fresh `MonInstance` at full HP, last 4 learnset moves |
| `calcStats(mon)`, `maxHp(mon)`, `displayName(mon)`, `isFainted(mon)` | |
| `expForLevel(growth, level)`, `levelForExp`, `expProgress(mon)` | `expProgress` → `{ levelStart, levelEnd, exp, fraction }` for the summary EXP bar |
| `addExp(mon, n)` → `LevelUpStep[]`, `learnMove(mon, id, slot?)`, `movesLearnedAt(speciesId, level)`, `defaultMovesAt`, `knowsMove` | for out-of-battle EXP (moves are not auto-taught) |
| `healMon(mon)`, `healParty(party)` | full HP, cure, full PP (`healParty` also +1 bond) |
| `applyItemOutsideBattle(itemId, mon)` → `{ ok, message, hpBefore?, hpAfter?, curedStatus?, evolved? }` | mutates mon; **you** decrement the bag when `ok` |
| `evolutionTarget`, `evolveMon`, `giveHeldItem`, `getBond`, `addBond`, `defaultBond`, `obedienceChance`, `CATCH_BOND`, `tokenCost` | §8-10 |
| `rollEncounter(tableId, rng, { force?, repelActive?, leadLevel? })` → `MonInstance \| null` | call once per grass step (includes the step chance) |
| `wildBattleRequest(mon, overrides?)`, `trainerBattleRequest(trainerId, rng, overrides?)`, `tutorialBattleRequest(rng, level=2)` | `BattleRequest` builders |
| `getSpecies` / `getMove` / `getItem` / `getTrainer` / `getEncounterTable` | throw on unknown ids |
| `createRng(seed)` → `SeededRng` (`next()`, `getState()`, `setState()`) | any `{ next(): number }` works as an `Rng` |
| `catchOdds`, `computeDamage`, `damageRange`, `escapeChance`, `expYield`, `chooseEnemyMove` | raw maths / AI |

Data tables: `SPECIES`, `SPECIES_IDS` (dex order), `STARTER_IDS`, `ROSTER`, `LEARNSETS`, `MOVES`,
`ITEMS`, `ABILITIES`, `TRAINERS`, `ENCOUNTER_TABLES`, `TUTORS`, `TYPES`, `TYPE_IDS`, `LAB_TYPE_IDS`,
`LAB_BEATS`, `STATUSES`, `ARENA_RULES`.

Shared type additions (`src/game/types.ts`): `BattleRequest.introText?`, `fleeOnDefeat?` / `defeatText?`
(the defeated enemy runs off: `defeatText` replaces "X fainted!" and the `faint` event has `fled: true`;
set by `tutorialBattleRequest`), `aiRandomness?`, `aiTier?`, `trainerItems?`, `arena?`;
`BattleResult.prize?`, `evolved?`, `dexRegister?`; `MonInstance.heldItem?`, `bond?`.

## 15. Saves

`migrateSave(save)` (called by `GameState.readSave`; `SAVE_VERSION` = `BATTLE_DATA_VERSION` = 3)
never throws. v1→v2: the move renames above. v2→v3: `bond` set from level when missing (clamped
0-255 otherwise), unknown or non-held `heldItem` dropped. Always: unknown moves dropped (level moves
relearned if none remain), PP/HP/IVs/level clamped, non-persistent statuses cleared. Species ids,
move ids and item ids are append-only. Proxy copies never reach a save (removed at battle end).

## 16. What BATTLE-UI and ENGINE still have to build

BATTLE-UI (`BattleScene.ts`, `battle/ui/**`) currently renders none of the stage 1 events in §3
(they are ignored safely) and offers none of the new inputs. In priority order:

1. **`evolve` prompt** (must-have before any mon can reach an evolution level, e.g. GPT-5.4 mini at
   Lv14): the run loop must answer it with `{ type: 'evolve', accept }` — today it would call the
   action menu, every input would be refused ("Watch the evolution first.") and the loop would spin.
   Plus the scene for `evolve_start` / `evolve_done` / `evolve_cancelled`, and `dex_register`.
2. `ability` banner and `held_item` popup; `protect` flash; `form_change` sprite swap; `stages_reset`.
3. Bench hits: `damage.bench` and bench `faint` (party pips); `damage.hidden` (no numbers).
4. Arena panels: `arena_rule` banner, bigram table (`arena_table` / `view.arena.bigramTable`), token meter
   (`arena_budget`, truncated move name on `cutOff`), temperature dial **with a `set_temperature` control**
   (free action, e.g. SELECT on the command menu), `move_hallucinated`, `copy_move`.
5. Finale: EVAL lamp **with a `set_eval_light` control** (Eval Suite), `phase_change`, the tamper layer
   (`tamper_hp`/`tamper_label`/`tamper_text` shown instead of the truth until `tamper_reveal`),
   greyed commands from `prompt.disabled` / `input_disabled`, `copy_spawn` slots in the party screen
   (never selectable), `key_turn` keyholes, `obedience_check` icons.
6. `item_used.side === 'enemy'`.

ENGINE (done, stage 2): `context.badges` / `context.evalLight` are passed to every `new Battle`;
`result.dexRegister` and `result.evolved[].to` are marked seen+caught; held-item GIVE/TAKE in the party and
bag menus (`setHeldItem` adapter → `giveHeldItem`); evolution items from the bag through `launchEvolution`;
berries eaten from the bag; tutors via `s.moveTutor` / `tutor.<id>`; rival ids are `rival_yilong_*` only;
trainer art/background/music from data with class defaults; `lastMonMusic`.
CONTENT: place tutors, stock `max_patch` and held items in later marts.

## 17. The post-game (CONTENT-S7A)

### Arena rules (battle/core/postgameRules.ts; panels in battle/ui/postgame.ts)

| id | name | where | text / mechanics | params |
| --- | --- | --- | --- | --- |
| `linear` | One Line | the Perceptron Mk I (`pg_mark_i` table) | Your attacks land on a 2x2 board: PHYSICAL / SPECIAL x STRONG (power 80+) / LIGHT. It keeps one line (weights on kind and power, a bias: `view.arena.line = { w, braced, used, wrong, epochs }`); a move in a cell on the lit side is braced (x`brace`). After each turn one pass of Rosenblatt's perceptron rule, each cell labelled by whether it is among your last three attacks' cells. Any one cell, two side by side or three can be fenced off; a diagonal pair (PS+SL or PL+SS: exclusive or) never alone, so the line keeps flipping. | brace?: 0.5 |
| `query_key` | Query and Key | the Transformer (`pg_transformer` table) | Soft attention over your team. Before you choose, each of its `heads` shows a query, a lab (with chance `focus` the lab of your LLMMON on the field, else any lab on your standing team). Every standing LLMMON of yours is a key, scored by how many queries are one of its labs; a softmax (sharpness `sharp`) turns the scores into weights that sum to 1 (`view.arena.query = { queries, keys, mult, weights: [{ partyIndex, name, w }], activeIndex }`; the panel draws a bar per LLMMON). Its damaging hit lands on your LLMMON on the field x(`floor` + `span` * its weight), and each benched LLMMON takes weight * `splash` of its max HP ("The rest of its attention spills over your bench."). Re-queried at every end of turn. | heads?: 4, focus?: 0.5, sharp?: 1, floor?: 0.25, span?: 0.8, splash?: 0.1 |
| `move_37` | Move 37 | AlphaGo (added by the battle whenever a foe has the ability `move_37`; `pg_alphago` table) | On turn 2 or 3 the AI plays Move 37: the hit lands x`light` and a stone is set (`view.arena.stone = { played, left }`). After `turns` end-of-turns it connects: `blow` of max HP to whoever is on your field. Any status move of yours while it stands cuts it, and AlphaGo loses its next turn ("A move it never expected, like Lee Sedol's move 78": game 4, Seoul 2016; AlphaGo won the match 4-1; the Mountain View Go club's board and a member tell it after the credits). On the player's side the ability gives its first attack a critical hit; either side, Move 37 / pioneer: Classic moves get the 2x same-type bonus. | turns?: 2, light?: 0.35, blow?: 0.45 |
| `imitation` | Imitation Game | Turing (`pg_turing`) | Each LLMMON of his in party slot i comes out as `disguises[i]` (a species, or `mirror`: your LLMMON on the field when it first comes out): its name, picture (send_out, battle_start, the view) and labs are the disguise's (`view.arena.disguise = { hidden, looks, card, hints }`). There is no blanket penalty: a hit chosen on an assumption is the one it expects, x`trap` ("answered exactly as you expected it to"): super effective on its looks but not on what it is, of its looks' lab when that is not its own, or the same attack as your last. A status move of yours, or the key item `question_card` (once a battle), asks a question at the cost of the turn: `form_change` to its real self, for that LLMMON only, and from then on your hits on it land x`seen` (nothing left to hide behind: the payoff for the turn). With `mirror` > 0, on odd turns a disguised one plays your last (else strongest) attack back, power capped at `cap`, without its own same-type bonus (off for Turing: it favoured the starter with the weakest moves). `hints` (set by the script for the first battle only) shows the fix on the panel, the move captions and the intro; a rematch says only "His LLMMON come out looking like something else." | disguises: string[], trap?: 0.5, seen?: 1, mirror?: 1, cap?: 70, hints?: false |
| `practised` | Practised | the Act 1 leaders' rematches (gyms 1-4) | They have seen your team: your damaging move, the same as your last with that LLMMON, lands x`mult` ("saw that one coming. It braced."). Added to the gym's own (mild) rule for the rematch only, so ignoring the rules costs something there too. | mult?: 0.6 |

### Trainers (data/trainersPostgame.ts), first try at the post-game party (progression.test.ts "the post-game", 60 runs)

`pg_gym1_rematch` .. `pg_gym8_rematch` (each gym's rule, plus `practised` for gyms 1-4; six LLMMON from each leader's own
work), `pg_league_radford/howard/li/russell`, `pg_champion_rematch` (the League's rules through the record machine, healed
between members in the game and in the sim alike; the Champion's ace, Lv72, is the round's peak), `pg_turing` (`imitation`,
six LLMMON from the field's history, none anybody's product: Perceptron, Markov Chain, Boltzmann Machine, LSTM, char-rnn,
and ELIZA at Lv75, above every ace of the League round; `aiTier: 'leader'`). All on the leader gate (sensible 70-90%,
Turing 70-85%; spam under 35% for every one; careless under 50%), each rate a mean over runs x `PG_REPLAYS` (3) replays
of the arrival state. The three legendaries (`pg_mark_i` Lv68, `pg_transformer` Lv68, `pg_alphago` Lv69) are won first try
50-85%. Final numbers: the Stage 7a report.

### Items, moves

`question_card` (key, usable in battle once a battle, never used up: asks the foe in front of you under `imitation`); moves `tree_search`
(special 80) and `self_play` (special 95) for AlphaGo (Silver et al. 2016: tree search, self-play).
