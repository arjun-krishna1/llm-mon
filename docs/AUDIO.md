# Audio

All music and sound effects are synthesized at runtime with WebAudio (no audio
files). Code lives in `src/game/audio/` and has no Phaser dependency.

| File | What |
| --- | --- |
| `index.ts` | Public API (`audio` singleton), music manager, scheduler, jingles, loops |
| `song.ts` | `SongDef` type, compiler, `SongPlayer` (lookahead scheduling, intro + loop) |
| `pattern.ts` | Note pattern parser (the text format below) |
| `compose.ts` | Helpers: chord charts → bass lines / accompaniment / riffs |
| `instruments.ts` | Instrument (ADSR, vibrato, arpeggio…) and drum-kit presets |
| `synth.ts` | Voices: pulse 12.5/25/50 %, triangle, 4-bit wave, LFSR noise (long + short period) |
| `sfx.ts` | Every sound effect + the jingles (merges `sfx_stage2.ts`) |
| `sfx_stage2.ts` | Stage 2: field skills, puzzle kit, battle systems, world, ambience beds, badge / notebook / evolution jingles |
| `cries.ts` | Creature cries: parametric recipes, roster presets, hash fallback |
| `tracks/*.ts` | One file per music track; `tracks/index.ts` registers them |
| `dev/` | Audition page, offline render harness, static analysis |

## API

```ts
import { audio } from './game/audio'

audio.unlock()                       // call on first user input (also auto-installed on pointerdown/keydown)
audio.playMusic('route_101')         // cross-fades (600 ms default); no-op if already playing
audio.playMusic('battle_wild', { fadeMs: 0 })        // hard cut, so the intro sting hits
audio.playMusic('title', { restart: true })          // restart even if playing
audio.stopMusic(800)
audio.sfx('select')
audio.setVolume(0.8, 0.9)            // music, sfx (0..1)
```

Additions beyond the §4.7 contract:

| Method | |
| --- | --- |
| `isUnlocked(): boolean` | AudioContext is running |
| `currentMusic(): string \| null` | Playing id (or the one queued to resume after a jingle / waiting for unlock) |
| `sfxLoop(id)` / `stopSfx(id)` | Looping sfx. Intended for `exp` (rising EXP-fill tone; stop when the bar is full) and `low_hp` (alarm beeps). Idempotent. |
| `sfxDurationMs(id): number` | Length of an sfx/jingle — e.g. wait this long before continuing after `item_get` |
| `setMasterVolume(v)` | Master gain |
| `cry(speciesId, { pitch?, faint? })` | Creature cry (0.15-0.5 s). `pitch` multiplies frequency; `faint: true` = lower, ~1.45x slower, falling. Never throws. |
| `cryDurationMs(speciesId, opts?)` | Length of that cry |
| `cryIds` | Species with hand-tuned cries |
| `musicIds`, `sfxIds` | Registered ids |

Behaviour:

- Unknown ids: no-op + one `console.warn` per id.
- No WebAudio (SSR, Vitest/node): every call is a silent no-op.
- `playMusic` before unlock is remembered and starts on unlock. SFX before unlock are dropped.
- **Jingles** (`heal`, `item_get`, `key_item_get`, `level_up`) pause the music (80 ms fade),
  play on the sfx bus, then resume the music *where it was* with a 450 ms fade-in.
  `playMusic` during a jingle changes what resumes afterwards.
- Music ids beyond §4.7: `battle_rival` (rival fight; use `{fadeMs: 0}`), `rival_encounter`
  (rival walks up), `ending` (end card; slow reprise of the title theme).
- SFX ids beyond §4.7: `buy`, `phone` (two rings, ~1 s), `truck` (~1.25 s rumble + drive-off),
  `pc_on`, `pc_off`, `dex_register`. No separate catch fanfare: use `orb_catch` then `victory`.
- `victory` is a music track: 4-bar fanfare intro, then a looping vamp.
- Stage 2 jingles (same pause/resume behaviour): `badge_get` (~4.3 s, D major, quotes the
  title motif), `notebook` (~1.8 s "new page" sparkle), `evolution_done` (~3.8 s fanfare).
  After `evolution_done`, `playMusic(previous)` during the jingle makes that resume instead
  of the `evolution` loop.
- Re-triggers of the same sfx within 25 ms are dropped (`text` 40 ms, `bump` 120 ms,
  `grass` 50 ms), so calling `sfx('text')` per character is fine.
- Scheduling: `setInterval` every 25 ms schedules notes up to 200 ms ahead on the
  AudioContext clock (1.5 s while the tab is hidden, to survive timer throttling).

## Stage 2 ids

Music (all loop; battle themes have an intro sting, use `{ fadeMs: 0 }`):

| id | use | key, tempo | intro + loop |
| --- | --- | --- | --- |
| `gym` | inside any gym (puzzle rooms) | B minor, 100 | 2 + 32 bars (77 s) |
| `battle_leader` | gym leader battle | G minor, 162 | 4 + 32 bars (47 s) |
| `leader_last` | the leader's last LLMMON (switch with `{ fadeMs: 0 }` or a short fade) | A minor, 180 | 1 + 24 bars (32 s) |
| `caltrain_line` | Caltrain Line route | E major, 120 | 2 + 32 bars (64 s) |
| `menlo_park` | Menlo Park town | Ab major, 96 | 32 bars (80 s) |
| `benchmark_corp` | Scorewell Labs campus | F major, 126 | 32 bars (61 s) |
| `overfit_encounter` | a Team Overfit agent spots you | D major, 150 | 1 + 16 bars (26 s) |
| `battle_overfit` | Team Overfit battle | C major, 158 | 2 + 32 bars (49 s) |
| `proxy_theme` | Proxy the mascot (campus tour, cutscenes) | G major 3/4, 104 | 1 + 32 bars (55 s) |
| `evolution` | evolution scene | Eb major, 108 | 2 + 24 bars (53 s) |
| `station` | ticket hall / on the train | Db major, 112 | 24 bars (51 s) |

Motifs exported for later stages: `TITLE_MOTIF` (title.ts), `PROXY_MOTIF` (proxy_theme.ts;
written to survive minor mode, slowing down and fragmenting), `LEADER_MEL_A` /
`LEADER_MEL_C` (battle_leader.ts), `STATION_CHIME` (station.ts).

SFX (one-shots unless marked loop; loops go through `sfxLoop(id)` / `stopSfx(id)`):

| group | ids |
| --- | --- |
| field skills (`skill_<id>`, played by the cut-in) | `skill_backprop` (reverse whoosh up, 0.6 s), `skill_sample` (dice rattle, 1.0 s), `skill_embed` (heavy slide + thunk, 0.7 s), `skill_normalize` (calming wash, 1.4 s), `skill_chain` (links + latch, 0.7 s), `skill_dilate` (soft bloom, 1.1 s), `skill_attend` (lock-on + whoosh, 0.8 s), `skill_merge` (two clacks fusing into one tone, 1.0 s) |
| puzzle kit | `switch_on`, `switch_off`, `gate_open` (0.7 s), `block_push`, `block_land`, `ice_slide`, `teleport`, `node_up`, `node_down` (per nudge), `graph_solved` (V7 → I resolve, 1.3 s), `counter_tick`, `timer_done`, `budget_out` |
| battle systems | `ability_pop`, `held_item`, `evolve_pulse` (one glow swell; loopable, 0.62 s period), `tamper_glitch` (quiet on purpose), `key_turn`, `refuse`, `obey`, `eval_on`, `eval_off`, `temperature_tick` |
| world | `train_arrive` (3.2 s), `train_depart` (3.2 s), `crossing_bell` (loop, 0.55 s period), `turnstile`, `elevator_ding` |
| ambience (loop, 3 s period, equal-power crossfaded beds) | `amb_rain`, `amb_snow` (near-silent wind), `amb_fog` (very soft), `amb_station` (crowd murmur suggestion) — `Atmosphere` starts `amb_<weather>` automatically |

Ticks (`counter_tick`, `temperature_tick`, `node_up/down`) have a 30-40 ms re-trigger gap,
`block_push` / `ice_slide` 80 ms, so they can be called per step.

## Stage 3 ids

Area themes for Act 1b. Each id is the one the maps and content ask for, so a
`registerMusicAlias(id, [...])` stand-in in content is simply bypassed: `musicId()` plays
the id itself whenever AUDIO has it (`systems/music.ts`), and the alias stays only as a
harmless fallback.

| id | use | key, tempo | intro + loop |
| --- | --- | --- | --- |
| `palo_alto` | Palo Alto town + its houses/shops | Bb major, 100 | 2 + 32 bars (82 s) |
| `mountain_view` | Mountain View town | D major, 132 | 2 + 32 bars (62 s) |
| `el_camino` | El Camino Real route | A major, 144 | 2 + 32 bars (57 s) |
| `route_237` | Route 237 + culvert | F major 6/8, 96 | 2 + 32 bars (64 s) |
| `bay_crossing` | Bay Crossing causeway | Eb major 3/4, 138 | 4 + 48 bars (68 s) |
| `sfo` | SFO terminal / concourse | F# minor, 108 | 2 + 32 bars (76 s) |
| `sfo_event` | the Proxy launch press event (tension cue) | F# minor, 132 | 1 + 16 bars (31 s) |
| `gym_tower` | optional: Gym 4 tower floors (or any later gym) instead of `gym` | D minor, 112 | 2 + 32 bars (73 s) |

Plans (chord charts per section; every section is 8 bars unless noted):

- **palo_alto** (warm, bright, studious). Intro: a four-note clock-tower chime on `bell`
  (D Bb C F / F C D Bb over `Bb F | F Bb`). A `Bb Gm Eb F | Bb Dm-Gm Cm-F Bb`: the tune climbs
  the Bb triad in question/answer phrases over Alberti 8ths, root-5th bass. B `Eb F Dm Gm |
  Eb F Cm F7` (half cadence, F7 -> Bb): the brighter refrain, up8 accompaniment, dotted
  bass. A' = A on `flute` with a hand-written held counter-line. C `Gm Dm Eb Bb | Cm Gm Eb-F
  Bb`: "the library", a walking bass and a calmer line over soft 16th broken chords.
- **mountain_view** (breezy, optimistic, syncopated). Intro `G A` lift. A `D Bm G A | D
  F#m-Bm G-A D`: the hook skips up a triad and lands on the "and" of 2, tied over beat 3
  (always a chord tone); off-beat arpeggio stabs, octave bass. B `G A F#m Bm | G A Em A`:
  longer notes, half cadence. A' = A over arpeggio 8ths. C `Bm G D A | Bm G Em-A D` on
  `flute` over 16th broken chords and root-5th bass.
- **el_camino** (driving, adventurous). Intro: bass 8ths and drums roll in, a dotted pickup.
  A `A E F#m D | A E D-E A`: dotted "horse-step" pickups, straight 8th bass. B `D E C#m F#m |
  D E Bm E7` (E7 -> A): the refrain over galloping bass. A' with a held counter-line. C `F#m D
  A E | F#m D Bm-E A` on `brass`: the long open stretch, octave bass.
- **route_237** (wistful, open; 6/8). Intro: a lone flute call `F C`. A `F Am Bb F | Dm Bb
  Gm-C F`, B `Dm Am Bb F | Gm Dm Bb C` (half cadence): long-breathed phrases leaning on vi and
  IV, `roll68` accompaniment, `lilt` bass, a near-silent "tide" kit. A' = A on `flute` with a
  held counter-line; B' = B with a higher answer, still ending on C.
- **bay_crossing** (sweeping, windy; 3/4, felt one-in-a-bar). Intro `Eb Ab Eb Bb` with
  cymbal-wash gusts. A (16) `Eb Eb Cm Cm Ab Ab Bb Bb | Eb Eb Gm Gm Ab Ab Bb Eb`: long arcs
  over flowing 8th arpeggios and held bass. B (16) `Ab Ab Eb Eb Fm Fm Bb Bb | Ab Ab Gm Cm Fm
  Bb Eb Bb`: the open-water refrain, waltz chords and bass. A' (16) on `flute` with a held
  counter-line. A gust (`c`) opens each 8-bar phrase.
- **sfo** (polished, slightly tense). Intro: a two-tone PA chime on `musicbox` (`F#m C#`).
  A `F#m D Bm C# | F#m D Bm-C#7 F#m`: smooth lead over `tine` arpeggios and a bass that pulses
  in 8ths without a break. B `D E A F#m | D E Bm C#`: relative-major gloss, half cadence. A' on
  `musicbox` with a held counter-line. C `D C# Bm C# | D E Bm-C#7 F#m`: repeated-note pulses
  over bVI -> V, arpeggio 8ths, octave bass, a ticking-clock kit. C# / C#7 always carry E#
  (written F) in every voice, and always resolve to F#m.
- **sfo_event** (press-event tension). 1 bar count-in on C#, then 16 bars `F#m D Bm C# | F#m
  D Bm C# | D E F#m F#m | D E Bm-C#7 F#m` at 132: the chime figure turned into a nervous
  ostinato, arpeggio 8ths, octave bass, a busier kit.
- **gym_tower** (focused, flowing, climbing). Intro `Dm A7`. A `Dm Bb Gm A | Dm F Gm-A7 Dm`
  over 16th "stream" arpeggios; B `F C Dm Am | Bb F Gm A` (half cadence); A' on `flute` with a
  held counter-line; C `Bb C Dm Dm | Bb C A A7`: the climb, a rising sequence over driving
  8th bass, A7 -> Dm at the loop seam. A / A7 carry C# in every voice.

All eight pass `auditSong()` with 0 errors and 0 warnings and keep the bass on roots/5ths on
100 % of strong beats (`src/game/audio/__tests__/songs.test.ts` enforces this for every
Stage 2 and Stage 3 track).

Offline render check (harness `songReport` + stems at 22.05 kHz): loop RMS −21.5 to
−22.4 dBFS, peak ≤ 0.50, no clipped samples, silence (< −80 dB) 0.9 s after the last note
(no stuck notes), loop-envelope correlation ≥ 0.96. Seam jump ratios on the pitched stems
are 0.1-0.9 (a normal note attack); the 1.0-1.5 in the full mix of `mountain_view`,
`el_camino` and `bay_crossing` is the crash/gust deliberately on loop bar 1. A beat-by-beat
f0 estimate of the melody and bass stems found no semitone or tritone between them, and
inter-voice roughness (Sethares) sits in the same range as `menlo_park`, `caltrain_line`
and `gym`; the roughest 100 ms windows are all consonant 3rds/6ths in the 4th octave.

Routing (maps and content are not AUDIO's files): the town and route maps already name
`palo_alto`, `mountain_view`, `el_camino`, `route_237` and `bay_crossing`, and
`sfo_terminal`/`sfo_concourse` name `sfo` (`sfo_gate`/`sfo_tarmac` keep `benchmark_corp`,
the Scorewell launch dressing); `sfo_event` needs
a `playMusic('sfo_event')` in the press event (e.g. for the off-camera beats in
`content/sfo.ts`); `gym_tower` needs the Gym 4 maps' `music` changed from `gym`.

## Stage 4 ids

Act 2 (winter Ontario). Registered under exactly these ids; content and maps call them by
name (`playMusic(id)` or a map's `music` property).

| id | use | key, tempo | intro + loop |
| --- | --- | --- | --- |
| `toronto` | Toronto town + its houses/shops | B major, 114 | 2 + 32 bars (67 s) |
| `highway_401` | Highway 401 route | C# minor, 124 | 2 + 32 bars (62 s) |
| `waterloo` | Waterloo town / engineering campus | A mixolydian, 136 | 2 + 32 bars (56 s) |
| `gym_dojo` | Gym 5, Hinton's Backprop Dojo (puzzle floor) | F minor, 92 | 2 + 32 bars (83 s) |
| `gym_wave` | Gym 6, van den Oord's Wave Tower floors | Bb minor, 118 | 2 + 32 bars (65 s) |
| `ice_lake` | ice-puzzle areas, frozen lakes, snow caves | E dorian 3/4, 88 | 2 + 32 bars (65 s) |
| `pause_meeting` | the labs' pause meeting (cutscene) | F# major, 66 | 2 + 24 bars (87 s) |
| `legend_lenet` | LeNet appears / legendary encounter scene | G# minor, 86 | 2 + 24 bars (67 s) |
| `battle_legend` | legendary battle (LeNet; any later legendary too). Use `{ fadeMs: 0 }` | Eb minor, 168 | 4 + 32 bars (46 s) |
| `air_travel` | the SFO -> Toronto flight cutscene | E mixolydian, 110 | 2 + 4 bars (13 s; loops cleanly) |

No new trainer, leader or rival battle themes: Act 2 reuses `battle_trainer`, `battle_leader`
(+ `leader_last`), `battle_rival` (rival battle 3) and `overfit_encounter` / `battle_overfit`.
`battle_legend` is new because no legendary battle theme existed. There is no separate
`snow_cave` id: use `ice_lake` for caves too.

Plans (every section 8 bars):

- **toronto** (big northern city in snow; warm brass, a little jazz walk). Intro `E F#` with
  sleigh bells. A `B G#m E F# | B D#m-G#m C#m-F#7 B`: the brass hook leaps a sixth (F# up to
  D#) and steps home, off-beat chord stabs, root-5th bass. B `E F# D#m G#m | E F# C#m F#`
  (half cadence): the refrain over Alberti 8ths. A' on `flute` over held guide tones.
  C `G#m C#m F# B | E C#m F# F#7`: the jazz walk, a walking quarter bass under a syncopated
  tune, F#7 -> B at the seam. Kit: soft kick, sleigh-bell shakes (`sb`/`sbs`) instead of hats.
- **highway_401** (long snowy road; steady, wide, determined). Intro: the bass sets off under
  a wind gust (`wd`). A `C#m A E B | C#m A F#m-G# C#m`: the tune climbs in 4ths and 5ths and
  holds long notes over octave 8ths and wide 16th arpeggios. B `A B E C#m | A B F#m G#`:
  the relative-major stretch, driving 8th bass. A' on `flute` with a held counter-line.
  C `F#m C#m A E | F#m C#m A-B G#`: the climb, stride bass. A gust opens every phrase.
  G# always carries B# (written C); no B natural over it.
- **waterloo** (university/tech town in winter; bright, curious, clockwork). Intro `D Em`.
  A `A G D A | A G Bm Em`: a staccato tune pokes at a triad, then the triad a step below
  (the G-natural is the curious note), music-box 16ths turning like gears, a staccato
  stride bass, metal and glass ticks. B `D A G D | Bm F#m D A` (plagal): legato questions
  over chord 8ths. A' on `pluck` with a held counter-line. C `F#m D Bm G | F#m D G Em`: the
  lab, arpeggio climbs, Em -> A at the seam.
- **gym_dojo** (Hinton's dojo; disciplined). Intro: taiko alone, then `C`. A `Fm Db Eb Fm |
  Fm Db Bbm-C Fm`: the tune leans on the F minor pentatonic but is harmonised as plain
  functional F minor (i bVI bVII iv V), so it is a dojo, not a costume. B `Bbm Fm Eb Ab |
  Db Ab Bbm C` (half cadence). A' on `flute` with a held counter-line. C `Bbm Cm Db Eb | Bbm
  Cm Db C`: the kata, the same accented 8th + two 16ths cell on every chord of a rising
  sequence, driving 8th bass. Kit: taiko (`tk`), high drum (`tkh`), dry rim (`ka`). C (V)
  always carries E natural; no Eb over it.
- **gym_wave** (WaveNet tower; dilations). The hook cell is four notes 1, 2, 4 and 8
  sixteenths long (onsets 0, 1, 3, 7) climbing 1, 2 and then 4 scale steps, so each gap and
  each leap doubles. The new `dilate` accompaniment (`compose.ts`) runs a 4-bar cycle whose
  step doubles every bar (16ths, 8ths, quarters, halves) while its span widens by octaves
  (within a 5th, an octave, an octave and a 3rd, two roots an octave apart). Intro `Bbm F`
  (the dilate figure alone). A `Bbm Gb Ebm F | Bbm Gb Ebm-F Bbm`: the cell over 16th
  arpeggios, octave bass. B `Gb Db Ebm Bbm | Gb Db Ebm F`: long notes over `dilate`.
  A' on `flute` over Alberti 8ths. C `Db Ab Gb Db | Ebm Bbm Gb F`: the top floor, the cell on
  every chord over `dilate`, stride bass, F -> Bbm at the seam. F always carries A natural.
- **ice_lake** (quiet, crystalline; 3/4). Intro `Em A`, tines alone. A `Em A Em Bm | G D A
  Bm`: a music-box tune over tine 8th arpeggios, a held bass. B `G D Em A | G D A Em`: waltz
  chords. A' on `flute` over 16th shimmer. C `F#m Bm G D | F#m Bm A Bm`: deeper ice, 6/8-style
  rolls. Kit: glass ticks (`gl`) and a wind swell per phrase, nothing else.
- **pause_meeting** (sober, hopeful, restrained; a chorale). Three parts: a hymn-like
  soprano (`flute`, then `leadsoft`), a hand-written alto (`harm50`) that moves only by chord
  tones, roots in the bass, mostly a chord per half bar. Intro `B C#` (alto and bass). A `F#
  D#m B-G#m C# | F#-A#m B G#m-C#7 F#`. B `B C# D#m A#m | B F# G#m C#`: the hope, climbing to a
  half cadence. A' = A, warmer scoring. A soft drum on each phrase start, a timpani-ish roll
  into each cadence. E# is written F.
- **legend_lenet** (old, dignified, 1990s-lab sparkle). Intro: a bell "boot chime" up the
  G#m triad, `D#`. A `G#m E C#m D# | G#m B C#m-D#7 G#m`: a slow processional on `brass`
  (`LENET_MOTIF`: a rising 4th, a held 5th, a step above, down the triad) over fast chip-chord
  flicker (`arpfast`), glass-tick "disk light" kit. B `E B C#m G#m | E B C#m D#`: the
  relative-major lift over Alberti 8ths, half-note bass. A' on `lead50` (square) over tine
  16ths. D# / D#7 always carry F## (written G); no F# over them.
- **battle_legend** (legendary battle). 4-bar sting `Cb Bb Ebm Ebm` ending on `LENET_MOTIF`
  in brass a 4th lower. A `Ebm Db Cb Bb | Ebm Db Abm-Bb Ebm`: the motif at double speed as the
  hook, octave bass. B `Abm Ebm Abm Bb | Cb Db Ebm-Db Bb`: climbing, galloping 16th bass, half
  cadence. C `Gb Db Cb Gb | Gb Db Cb Bb`: the heroic relative-major tune on `brass`, riff bass.
  C' `Cb Db Ebm Ebm | Cb Db Abm Bb`: back to Bb for the loop. Bb always carries D natural; no
  Db over it. Cb is written B.
- **air_travel** (SFO -> Toronto flight). Intro `E D`: a rising call over engine wind, 8th
  bass. Loop `A E D E`: a calm cruise that ends on a three-note arrival chime (B G# E on
  `musicbox`, a cousin of the SFO PA chime) and loops. Plays 13 s for intro + one pass.

New kit tokens (`instruments.ts`): `sb` / `sbs` (sleigh-bell shake, accented / soft), `tk` /
`tkh` (taiko, deep / high), `ka` (dry rim), `wd` (wind swell, ~1.7 s, low-passed noise),
`gl` (tiny unpitched glass tick). New `comp` style: `dilate` (above).

All ten pass `auditSong()` with 0 errors and 0 warnings and keep the bass on roots/5ths on
100 % of strong beats (`songs.test.ts`: the STRICT list plus a "Stage 4 soundtrack" block
that checks the ids, loop lengths, that every key is new to Stage 4 and every
key/tempo/metre is new to the whole soundtrack, and the `dilate` step doubling).

Offline render check (harness `songReport` + 22.05 kHz stems, same method as Stage 3, with
`palo_alto` and `sfo` re-rendered as references at −21.9 / −22.4 dBFS): loop RMS −21.2 to
−22.5 dBFS (`ice_lake` the quietest on purpose), peak ≤ 0.52, no clipped samples, silence
(< −80 dB) 0.9 s after the last note in every track (the stems of `pause_meeting` and
`highway_401` show a level there only because the one-pass render also schedules the
first notes of pass 2: confirmed by pitch, A#5/F#2 = loop bar 1), loop-envelope correlation
0.93-1.0. Seam jump ratios 0.01-1.1 (the ~1.0 at `waterloo` and `battle_legend` is the
staccato attack / crash on loop bar 1). A beat-by-beat f0 estimate of the melody and bass
stems found no semitone, and one tritone in `toronto` (E over A# in the F#7 bar, the
resolving 3rd/7th of the V7 the rules allow). Inter-voice roughness (Sethares, mix minus
stems): median 1.1-4.1, p95 13-30, against `palo_alto` 5.0 / 47 and `sfo` 2.4 / 16; the
roughest 100 ms windows are all consonant 3rds/6ths/octaves.

Routing (maps and content are not AUDIO's files): the Toronto, Highway 401 and Waterloo
maps need `music: 'toronto' | 'highway_401' | 'waterloo'`; the dojo and Wave Tower floors
`gym_dojo` / `gym_wave` (the leader fights keep `battle_leader`); ice-puzzle maps or caves
`ice_lake`; the flight cutscene `playMusic('air_travel')`, then `toronto` on arrival; the
pause meeting `playMusic('pause_meeting')`; LeNet `playMusic('legend_lenet')` for the
approach, then `playMusic('battle_legend', { fadeMs: 0 })` when the battle starts (and the
usual `victory` after).

## Stage 5 ids

Act 3 (the Pacific Northwest: rain, ferries, coffee, then dread at the data centre).
Registered under exactly these ids, so a map's `music` property or `playMusic(id)` plays
them by name (any `registerMusicAlias` stand-in is bypassed automatically).

| id | use | key, tempo | intro + loop |
| --- | --- | --- | --- |
| `seattle` | Seattle city + its houses, shops, cafes | Db major, 118 (swung) | 2 + 32 bars (65 s) |
| `ferry` | the Seattle ferry (deck, cabin; rival battle 4 keeps `battle_rival`) | A major 6/8, 102 | 2 + 32 bars (57 s) |
| `lake_crossing` | the lake crossing route to Redmond | Bb major, 148 | 2 + 32 bars (52 s) |
| `redmond` | Redmond town + its houses/shops | G major, 126 | 2 + 32 bars (61 s) |
| `gym_attention` | Gym 7, Vaswani's Attention gym (puzzle floors) | A minor, 116 | 2 + 32 bars (66 s) |
| `gym_token` | Gym 8, Sennrich's Token gym / type foundry | G dorian, 132 | 2 + 32 bars (58 s) |
| `cascade_pass` | the mountain pass route (rain) | E minor, 134 | 2 + 32 bars (57 s) |
| `data_centre` | Cascade Data Centre dungeon floors | B minor, 96 | 2 + 24 bars (60 s) |
| `proxy_escape` | Proxy's escape, the Act 3 climax (event cue) | G minor 3/4, 168 | 2 + 48 bars (51 s) |
| `legend_alexnet` | AlexNet appears / legendary encounter scene | D minor, 84 | 2 + 24 bars (69 s) |
| `battle_admin` | Team Overfit admin battles (Act 3 on). Use `{ fadeMs: 0 }` | C minor, 164 | 2 + 32 bars (47 s) |
| `act3_end` | the Act 3 end card | Eb major, 84 | 2 + 8 bars (29 s for one pass; loops) |

No new leader, rival or legendary battle themes: the gym leaders keep `battle_leader`
(+ `leader_last`), rival battle 4 `battle_rival`, AlexNet `battle_legend`. `battle_admin` is
new because no admin theme existed (admins used `battle_overfit`); grunts keep
`overfit_encounter` / `battle_overfit`.

Plans (every section 8 bars):

- **seattle** (rainy, warm, jazzy). Every off-beat is swung (`:6` + `:12`, the last third of
  a triplet), with a swung shaker and glass drips (`gl`) for rain. The chart carries the
  colour (`Db6`, `Bbm7`, `Ebm7`, `Ab7`); the tune leans on the sixth and the sevenths, the
  accompaniment stays on triads and guide tones, and the melody never sits a semitone from
  the bass (so no maj7 against its root). Intro `Gb6 Ab7`. A `Db6 Bbm7 Ebm7 Ab7 | Db6 Fm7-Bbm7
  Ebm7-Ab7 Db6`: the hook climbs the Db6 chord to its sixth, off-beat stabs, root-5th bass.
  B `Gb6 Fm7 Ebm7 Db6 | Gb6 Fm7-Bbm7 Ebm7 Ab7`: the coffee-shop bridge over held guide tones,
  dotted bass, half cadence. A' on `flute`. C `Bbm7 Fm7 Gb6 Db6 | Bbm7 Fm7 Gb6 Ab7`: the rainy
  walk, a syncopated tune over a walking bass, Ab7 -> Db6 at the seam.
- **ferry** (gentle, lilting; 6/8). Intro: the horn (held bass `D E`) under a flute call.
  A `A F#m D E | A C#m D-E A`, B `F#m D A E | F#m D Bm E` (half cadence): a quarter-eighth tune
  over `roll68` broken chords and a `lilt` bass. A' on `flute` over held guide tones. C `D A Bm
  F#m | D A Bm E`: the open water, long notes on `musicbox` tines over tine rolls and a held
  bass. Kit: soft kick per dotted beat, shaker, a wind swell (`wd`) per phrase.
- **lake_crossing** (forward motion). Intro `Eb F`: a fanfare up both triads over a running
  bass. A `Bb F Gm Eb | Bb F Eb-F Bb`: the hook lands on the "and" of 2 and rides over beat 3
  (always a chord tone), stride 8th bass. B `Gm Dm Eb Bb | Gm Dm Cm F` (half cadence): the
  wide-open stretch over chip-chord 8ths and driving bass. A' on `brass` over off-beat stabs.
  C `Eb F Dm Gm | Eb F Cm F`: the bridge segments, one up-and-back figure climbing, galloping
  bass, F -> Bb at the seam. A wind swell opens B and C.
- **redmond** (tidy, mechanical, print-shop bustle). Intro `C D`: two "print head" 16th runs.
  A `G Em C D | G Bm C-D G`: a staccato tune that stamps each note twice over plucked 16ths
  and a staccato stride bass; a `bell` "carriage return" ding ends the phrase. B `C D Bm Em |
  C D Am D` (half cadence): the presses rolling, legato. A' over chip-chord pulses, octave
  bass. C `Em C G D | Em C Am D`: the sorting machine, a turning 8th figure on `pluck` over a
  walking bass, D -> G at the seam. Kit: kick, typewriter keys (`m`), dry rim (`ka`).
- **gym_attention** (many voices answering one another). Intro `Am E7`: the call and its
  answer. A `Am F Dm E7 | Am F Dm-E7 Am`: call and answer, the lead asks a two-beat figure
  and holds, a plucked second voice answers below on beats 3-4, upside down. B `F G C Am |
  Dm Am F E`: a strict canon, the second voice repeats the lead one beat later an octave
  down; every note is a tone of the bar's chord, so the voices only meet in consonances
  (`songs.test.ts` checks the canon note for note). A' with the answer on `musicbox`. C `Am
  Dm G C | F Dm Am-E E7`: the bass takes the rising figure (root, 3rd, 5th, octave) under
  long flute notes and 16th broken chords, E7 -> Am at the seam.
- **gym_token** (percussive; short motifs merging into longer phrases, the way byte-pair
  encoding builds a vocabulary). G dorian: the C major chord's E natural is the colour. Intro
  `Gm Dm`: tokens, then pairs. A `Gm C Gm F | Gm C Dm-C Gm` (C -> Gm is plagal): bar 1 is
  single 16th tokens with gaps, bar 2 merges them into pairs, bar 3 into runs of four, bar
  4 is a whole phrase, twice; chip-chord 8ths, a gapped staccato bass riff. B `Bb F C Gm | Bb
  F C Dm` (half cadence on Dm): what the merges built, long legato lines. A' on `lead50`
  over plucked 16ths. C `Gm Gm C C | Gm Bb C Dm`: cell X (up a triad) and cell Y (down a
  step and a third) each alone, then merged into one figure. Kit: taiko (`tk`/`tkh`), dry
  rim, metal ticks.
- **cascade_pass** (mountain route, minor, rain). Intro `C B`. A `Em C D Bm | Em C Am-B Em`:
  the switchback hook (a dotted climb up the triad, a held top note, a step back) over 16th
  arpeggios. B `C D G Em | C D Am B` (half cadence): the climb. A' on `flute` over Alberti
  8ths. C `Am Em C G | Am Em C B`: the ridge, repeated-note pulses tied over beat 3, octave
  bass. Kit: busy 16th shaker rain, glass drips, a wind swell per phrase. B always carries
  D#.
- **data_centre** (cold, pulsing dungeon; tension without grind). The dread comes from the
  pulse (an 8th/16th bass that never rests, a tine 16th glimmer, a slow heartbeat kick),
  two bars per chord and a thin high lead, not from clashing notes. Intro `Bm F#`: the hum
  and a two-note signal. A `Bm Bm G G | Em Em F# F#` (half cadence). B `G A Bm Bm | G A F#
  F#7`: the alarm lights, repeated-note calls over chip-chord pulses, F#7 -> Bm. A' on
  `musicbox` an octave up over plucked 16ths. F# always carries A#.
- **proxy_escape** (the climax; unsettling but musical). Proxy's own waltz (`PROXY_MOTIF`) in
  G minor as its theme planned, exported as `PROXY_MOTIF_MINOR` (G Bb A G | D Bb | C Eb D
  C | A), at a run (3/4, one in a bar). Unsettling by what happens to the tune: it jumps an
  octave, breaks into its first bar alone and sequences it, slides down i-bVII-bVI-V,
  slows to half speed over racing 8ths. Intro: the music box's falling run, now minor.
  A `Gm Gm Cm D | Gm Gm Cm-D Gm` on `musicbox` over waltz chords. B `Eb Cm Eb Cm | Bb Gm Cm D`
  (fragments, half cadence). C `Gm F Eb D | Gm F Eb D` (the chase, quarter bass). D `Gm Gm
  Bb Bb | Cm Cm D D` (half speed, `brass`). A' (square lead, an octave up), C' (into A).
- **legend_alexnet** (LeNet's sibling, bigger). Same processional brass, chip-chord flicker
  and glass-tick lights as `legend_lenet`, plus heavy kick, timpani rolls and a fan
  spin-up swell. Intro `Dm A`: the boot chime across two octaves of the Dm triad. A `Dm Bb
  Gm A | Dm Dm Bb-Gm A`: `LENET_MOTIF` quoted a tritone lower (A D E | F D), then answered by
  `ALEXNET_MOTIF` (exported): the same rising 4th and step, then on up the triad to the
  octave; half cadence. B `F C Bb F | Gm Dm Bb A`: the relative-major lift over Alberti
  8ths, octave bass. A' `Dm Bb Gm A | Dm Bb Gm-A7 Dm` on `lead50` over tine 16ths. A / A7
  always carry C#.
- **battle_admin** (Team Overfit admin). The grunts' `battle_overfit` run (four 16ths up, a
  breath, three more) in C minor and heavier, and it never goes off-script. Sting `Ab G`:
  unison stabs. A `Cm Ab Bb G | Cm Ab Fm-G Cm`, B `Fm Cm Ab Eb | Fm Cm Ab G` (the taunt, tied
  over beat 3, galloping bass), C `Ab Bb G Cm | Ab Bb G G` (the grind, long brass notes over
  driving 8ths), A' on `lead12` over 16ths. G always carries B natural.
- **act3_end** (end card). Intro `Cm Bb`: Proxy's music box alone in C minor (it got away).
  Loop `Eb Ab-Cm Eb Bb | Cm Ab Fm-Bb Eb`: the title motif a semitone up on `flute` (its last
  8th bent to G so the bar implies Cm), then Proxy's motif slowed and settled on `musicbox`,
  Bb -> Eb. Plays about 29 s for intro + one pass; loops cleanly.

All twelve pass `auditSong()` with 0 errors and 0 warnings and keep the bass on roots/5ths
on 100 % of strong beats (`songs.test.ts`: the STRICT list plus a "Stage 5 soundtrack" block
that checks the ids, loop lengths (40-70 s, the end card 15-35 s), that every key is new to
Stage 5 and every key/tempo/metre is new to the whole soundtrack, and the gym_attention
canon).

Offline render check (harness `songReport`, same method as Stages 3-4, `palo_alto` re-rendered
as the reference at −21.9 dBFS): loop RMS −21.1 to −22.8 dBFS (`data_centre` the quietest on
purpose; `redmond`, `gym_token` and `data_centre` had their `gain` raised after a first pass
at −26.0 / −24.5 / −25.3), peak ≤ 0.65, loop-envelope correlation 0.96-1.0, seam jump ratios
0.03-1.18 (the ~1.0-1.2 in `legend_alexnet` and `battle_admin` is the crash on loop bar 1).

Routing (maps and content are not AUDIO's files): Seattle maps `music: 'seattle'` (the Seattle
map already names it), Gym 7 floors `gym_attention` (already named), the ferry `ferry`, the
lake route `lake_crossing`, Redmond `redmond`, Gym 8 floors `gym_token`, the pass
`cascade_pass`, the data centre floors `data_centre`; `playMusic('proxy_escape')` for the
escape event; `playMusic('legend_alexnet')` for AlexNet's approach, then
`playMusic('battle_legend', { fadeMs: 0 })`; admin fights `trainerBattle(id, { music:
'battle_admin', lastMonMusic: 'leader_last' })`; the end card `playMusic('act3_end')`.

## Stage 6 ids

The end of the main story: the Summit, Victory Road, the Frontier League, the Leaderboard
World finale, the endings, the credits and the epilogue. Registered under exactly these ids
(`tracks/index.ts`), so a map's `music` property or `playMusic(id)` plays them by name and
any `registerMusicAlias` stand-in (`battle_league`, `battle_champion`, `battle_proxy` in
`systems/music.ts`) is bypassed automatically.

| id | use | key, tempo | intro + loop |
| --- | --- | --- | --- |
| `summit_town` | The Summit town + its houses/shops/Model Center | F# major, 92 | 2 + 24 bars (63 s) |
| `victory_road` | every Victory Road floor | A major, 138 | 2 + 32 bars (56 s) |
| `battle_rival_final` | rival battle 5 (Yilong, Victory Road exit). `{ fadeMs: 0 }` | F major, 164 | 2 + 32 bars (47 s) |
| `league_hall` | League lobby, corridors between rooms, the Hall of Fame | Ab major, 76 | 2 + 16 bars (51 s) |
| `league_scale` | Radford's room (Scale) | B major, 120 | 1 + 32 bars (64 s) |
| `league_finetune` | Howard's room (Fine-tuning) | C major 3/4, 104 | 1 + 32 bars (55 s) |
| `league_eval` | Li's room (Evaluation) | C# minor, 112 | 1 + 32 bars (69 s) |
| `league_align` | Russell's room (Alignment) | Eb major, 72 | 2 + 16 bars (53 s) |
| `battle_league` | all four Frontier Four battles (shared). `{ fadeMs: 0 }` | B minor, 170 | 4 + 32 bars (45 s) |
| `champion` | Champion Karpathy's room, the walk-up and the talk after | D dorian, 96 | 2 + 24 bars (60 s) |
| `battle_champion` | the Champion battle. `{ fadeMs: 0 }` | E dorian, 172 | 4 + 32 bars (45 s) |
| `leaderboard_world` | the Leaderboard World (the finale dungeon) | C minor, 100 | 1 + 24 bars (58 s) |
| `battle_proxy_1` | Proxy phase 1, "the model student" (also plays for `battle_proxy`). `{ fadeMs: 0 }` | G minor, 172 | 4 + 32 bars (45 s) |
| `battle_proxy_2` | Proxy phase 2, "moving the needle" | A minor, 176 | 2 + 32 bars (44 s) |
| `battle_proxy_3` | Proxy phase 3, "staying on" (near silence) | D minor 3/4, 66 | 16 bars (44 s) |
| `battle_proxy_4` | Proxy phase 4, "the keys" | E minor, 184 | 2 + 32 bars (42 s) |
| `ending_bad` | the bad ending (the pause fails) | F minor, 60 | 4 bars (16 s; loops quietly) |
| `ending_true` | the true ending (the pause holds), then Proxy in the sandbox | E major, 80 | 2 + 16 bars (54 s for intro + one pass) |
| `credits` | the end credits (medley; one pass is the whole medley) | D major, 120 | 2 + 64 bars (2:12) |
| `epilogue` | the epilogue walk-through and post-game overworld cutscenes | Bb major, 88 | 2 + 24 bars (66 s) |

`battle_proxy` is also registered (a copy of `battle_proxy_1` under that id) because
`data/trainers.ts` gives `proxy_finale` `music: 'battle_proxy'`.

### Motifs

The finale is built from motifs the player already knows. Each quotation is checked note
for note in `songs.test.ts` ("Stage 6 soundtrack"). `tracks/motifs.ts` re-exports them all
and adds `augment(src, factor, semis)` (augmentation/diminution) and `chartT(chart, semis)`
(transpose a chord chart).

| motif | from | where it returns in Stage 6 |
| --- | --- | --- |
| `TITLE_MOTIF` | title | broadened (×2) in `summit_town`; Act 1 quote in `victory_road`; the player's answer in `battle_rival_final` C, `battle_proxy_1` C and `battle_proxy_4` B; `ending_true`, `credits` (sections 1 and 8), `epilogue` |
| `LAB_MOTIF` (new export, lab.ts) | the professor's lab | `champion` intro verbatim, then broadened as `CHAMPION_MOTIF`; `battle_champion` (a tone up, at a sprint, then broadened in C); `battle_proxy_4` C; `credits` 7 |
| `RIVAL_HOOK` (new export, battle_rival.ts) | Yilong | `battle_rival_final` A verbatim, A' with the blue note straightened (`RIVAL_HOOK_MATURED`) |
| `LEAGUE_MOTIF` (new, league_hall.ts) | the League | `league_hall` A, `battle_league` C (in D), `battle_proxy_4` C, `credits` 6 |
| `PROXY_MOTIF` / `PROXY_MOTIF_MINOR` | Proxy | quantised (`PROXY_QUANTISED`) in `leaderboard_world`; in triplets (`PROXY_MOTIF_TRIPLET`) in `battle_proxy_1`/`_4`; its first bar as a 16th cell in `_2`; in its own waltz, a fourth down, in `_3`; major again (`PROXY_MOTIF_HEALED`) in `ending_true`, `credits` 5 and `epilogue`; cut off in `ending_bad` |
| region themes | palo_alto, toronto, seattle, cascade_pass | `victory_road` (title/Route 101, Toronto, Cascade Pass hooks); `credits` 2-4 (Palo Alto, Toronto, Seattle A sections, whole) |

### Plans

- **summit_town** (thin air, hopeful). `SUMMIT_MOTIF` = `TITLE_MOTIF` in augmentation, a
  major third up. A `F# | F# | B | D#m | B | C# | D#m C# | F#`: the broadened motif on a
  high flute over tine 16ths and a half-note bass. B `B | F# | G#m | D#m | B | F# | G#m | C#`
  (half cadence): the hopeful climb, Alberti 8ths. A' on `leadsoft` over held guide tones.
  Kit: a soft kick, an off-beat shaker, a wind swell per phrase. (Written in E major and
  transposed up a tone; E# is spelled F.)
- **victory_road** (a driving march). A `A | D | A | E | A | D | Bm E | A`: a dotted march
  hook. B `A | D F#m | D | E | A | F#m | D | E`: Act 1 (the title motif, as Route 101 sang
  it, up a fifth), then Act 2 (Toronto's sixth-leap hook a tone down). C `F#m | D | E | C#m
  | D | E | F#m Bm | E`: Act 3 (Cascade Pass's switchback hook in F# minor), then a climb.
  A' on brass over chip chords, riff bass. A wind swell opens C.
- **battle_rival_final** (friendly, a race between friends). Sting `F5 | C`. A `F5 | F | Bb |
  C | F5 | F | Bb C | F`: `RIVAL_HOOK` over the old power chord, answered in plain F major.
  B `Dm | Bb | F | C | Dm | Bb | Gm | C`: the broad friendship tune. C `F | Bb Dm | F | C | F
  | Bb Gm | F C | F`: the title theme in F on brass. A': the hook with the scoop
  straightened (G -> A): matured.
- **league_hall** (stately). `LEAGUE_MOTIF`: up a fifth, down to the third, up to the
  octave, the 7th falling home. A `Ab | Eb | Fm | Db Eb | Ab | Db | Bbm Eb | Ab` on brass over
  a held chorale; B `Db | Ab | Bbm | Fm | Db | Ab | Bbm | Eb` on flute, Alberti 8ths. Timpani
  rolls into every phrase.
- **league_scale** (a warm-up schedule). One progression `B | G#m | E | F# | B | D#m | E C#m
  | F#` four times. The tune keeps each bar's first note; its note values halve every pass
  (whole/half, quarters, 8ths, 8ths over 16ths) while layers join: bass and clock ticks;
  + guide tones and a kick; + Alberti, hats, backbeat; + brass, 16th arpeggios, galloping
  bass, 16th hats. Then it starts again from step 1.
- **league_finetune** (a plain theme that returns ornamented). 3/4. A `C | F | G | C | Am | F
  | G | C`: `FINETUNE_THEME` plain on flute. B `Am | Em | F | C | Dm | Am | Dm | G` (half
  cadence). A' `FINETUNE_ORNATE`: the same downbeats with turns and passing 16ths. A'' the
  same on the music box over a held counter-line.
- **league_eval** (variations at rising temperature). One chart `C#m | A | F#m | G# | C#m | E
  | F#m G# | C#m` four times: the theme (temperature 0), then 0.7 (notes trade places with
  other chord tones), 1.2 (octave leaps, syncopation), 1.6 (triplets across three octaves).
  Strong beats stay chord tones and every phrase lands on C#. The kit's "temperature ticks"
  (`m`) get busier each pass. G# always carries B# (written C).
- **league_align** (two voices). A `Eb | Bb | Cm | Ab | Eb | Fm Bb | Ab Bb | Eb`: the second
  voice (`harm50`) a 3rd or 6th under the flute note for note, closing in an octave. B `Cm |
  Gm | Ab | Eb | Fm | Cm | Ab | Bb`: it enters a beat late and moves against the flute, then
  the two converge on the half cadence. Every interval consonant throughout.
- **battle_league** (bold, fast, respectful). Sting `G | A | F# | F#`. A `Bm | G | Em | F# | Bm
  | G | Em F# | Bm`: the motif's contour as a minor hook at double speed. B `G | A | D | Bm |
  G | A | Em | F#`. C `D | A | Bm | F#m | G | D | Em | F#`: `LEAGUE_MOTIF` whole in D on brass.
  A' on `lead50`. F# always carries A#.
- **champion** (D dorian, grand). Intro `Dm | G`: `LAB_MOTIF` verbatim on the music box. A
  `Dm | C | G | Dm | F | C | Em G | Dm`: `CHAMPION_MOTIF` (LAB_MOTIF's pitches broadened)
  on brass, climbing to the octave; G -> Dm is dorian's plagal close. B `F | C | G | Dm | F |
  C | G | Am` (half cadence on Am: dorian has no major V). A' on flute over a counter-line.
- **battle_champion** (E dorian). Sting `G | A | Bm | Bm`. A `Em | A | Em | A | G | D | A |
  Em`: `LAB_MOTIF` a tone up in its own bouncy 8ths, at battle speed. B `G | A | Bm | Em | G |
  A | F#m | Bm`. C `Em | D | A | Em | G | D | F#m A | Em`: the broadened motif on brass. A'.
- **leaderboard_world** (C minor; mechanical). `PROXY_QUANTISED`: `PROXY_MOTIF_MINOR` a
  fourth down, every note cut into equal 8th steps, so the 3/4 phrase runs across three bars
  of 4/4. A `Cm | Cm Fm | G7 | Cm | Cm Fm | G7 | Ab Fm | G` (the quantised motif, then an
  octave up). B `Ab | Eb | Fm | G | Ab | Eb | Fm | G`: the motif's first two bars squeezed
  into one on each chord. A' on `lead50`. Tine 16ths, a straight 8th bass, a drum machine.
  Unsettling by regularity, never by clashes.
- **battle_proxy_1..4** (one id per phase; switch with `{ fadeMs: 0 }` or a short fade).
  1, G minor: `PROXY_MOTIF_TRIPLET` (each 3/4 bar squeezed into two beats of triplets), a
  stuttering 16th section, the title motif in Bb answering. 2, A minor: the motif's first
  bar as a 16th cell (1 3 2 1 5 3) climbing the chords; long brass notes over a gallop; the
  triplet motif a tone up. 3, D minor 3/4 at 66: near silence; the music box alone with the
  motif in its own waltz a fourth down, bars of nothing but a held bass between fragments
  (quiet on purpose). 4, E minor: the triplet motif, the title motif in G, `LEAGUE_MOTIF`
  in G and `LAB_MOTIF` in A dorian. Every phrase of phase 4 ends on B major: it never
  resolves inside the fight.
- **ending_true** (E major): the resolution phase 4 waits for (V -> I, minor -> major).
  Intro: a held E major chord, bells. A `E | A B | E C#m | B E | E | A C#m | A B | E`:
  `PROXY_MOTIF_HEALED` (the original major motif, a minor third down, in the fight's triplet
  shape) on the music box, then the title motif a tone up. B `A | E | F#m | C#m | A | E | B
  | E`: a slow hymn on flute.
- **ending_bad** (F minor, short, hollow). `F5 | Bbm C | Db5 | C5`: bare fifths, the minor
  motif in triplets cut off on G, then two bars of only fifths and a ticking counter.
- **credits** (D major medley, 2:12). Intro `G | A`, then eight 8-bar sections, each an
  original tune moved to D over its own chords: title A; Palo Alto A; Toronto A (sleigh
  bells); Seattle A (swung); the true ending's A (Proxy healed + title); League hall A;
  the Champion's broadened motif (E dorian is D major's second mode; closes on A); the
  Summit's broadened title motif, home on D. Each section ends on D or A.
- **epilogue** (Bb major, home's key). A: the title theme in Bb on flute. B: Proxy in its
  sandbox, `PROXY_MOTIF_HEALED` in Bb on the music box, then a phrase that stops on F (the
  work continues). A': the title theme on the music box over a counter-line, home on Bb.

All twenty pass `auditSong()` with 0 errors and 0 warnings and keep the bass on roots/5ths
on 100 % of strong beats (`songs.test.ts`: the STRICT list, which also covers the
`battle_proxy` copy, plus a "Stage 6 soundtrack" block: ids, lengths, every key new to Stage
6 and every key/tempo/metre new to the soundtrack, and the motif quotations, transformations
and structural claims above: the warm-up halving, the ornament downbeats, the rising
temperature spread, the agreeing 3rds/6ths, phase 4's B-major phrase ends).

Offline render check (harness `songReport`, same method as Stages 3-5; `palo_alto`, `seattle`
and `data_centre` re-rendered as references at −21.9 / −21.2 / −22.8 dBFS): a first pass
measured −19.2 to −24.0 dBFS, and each track's `gain` was then scaled by the exact dB
difference to −22 (gain is a pure multiplier, so the result is predictable; the re-render
of `summit_town`, `league_hall`, `league_finetune`, `league_align` and `champion` read
−21.9 to −22.0). Final loop RMS ≈ −21.4 to −22.1 dBFS for every track except
`battle_proxy_3`, kept about 2.5 dB lower on purpose (near silence: ≈ −24.6), and
`ending_bad` at −22.0. Peak ≤ 0.53 before trimming (no clipping), loop-envelope correlation
0.94-1.0, seam jump ratios 0.0-1.3 (≈1.0-1.3 where loop bar 1 opens on a crash or, in
`battle_proxy_3` and `ending_bad`, on the first note after silence).

Routing (maps and content are not AUDIO's files):

- S6A: Summit maps `music: 'summit_town'`; Victory Road floors `victory_road`; Yilong 5
  `trainerBattle(id, { music: 'battle_rival_final', lastMonMusic: 'leader_last' })` (or keep
  `battle_rival_final` for the last LLMMON too: it is the friendlier choice), walk-up
  `rival_encounter`.
- S6B: League lobby/corridors and the Hall of Fame `league_hall`; the four rooms
  `league_scale`, `league_finetune`, `league_eval`, `league_align`; the four battles
  already say `music: 'battle_league'` (now a real track) with `lastMonMusic: 'leader_last'`;
  Champion's room `champion`, battle `battle_champion` (already named in trainers.ts);
  after the win `victory` as usual, then `league_hall` for the Hall of Fame.
- S6C: the Leaderboard World maps `leaderboard_world`; the finale battle starts on
  `battle_proxy` (= phase 1; `trainers.ts` already names it), then at each phase change
  `playMusic('battle_proxy_2' | 'battle_proxy_3' | 'battle_proxy_4', { fadeMs: 0 })`
  (phase 3 may use a ~1 s fade: it is near silence by design). When the keys turn and the
  pause holds, cut to `ending_true` with `{ fadeMs: 0 }` (it starts on the E major chord
  phase 4 has been withholding); when the pause fails, `ending_bad`, then whatever plays
  where the player is returned. Credits `playMusic('credits')` (one pass = 2:12; if the
  roll is longer it loops cleanly); the epilogue walk-through `epilogue`; the sandbox
  visit can also use `epilogue` (or `proxy_theme`, the original cute waltz).

## Stage 7 ids

The post-game: the Perceptron Mk I, the Needle and the Transformer, Turing's study and
battle, the AGI room and the Institute's debate hall. Registered under exactly these ids
(`tracks/index.ts`), so each map's `music` property (`pg_mark_i`, `pg_needle_stair`,
`pg_needle_top`, `pg_turing`, `pg_agi`, `pg_debate`) and each content `playMusic(id)` plays
the real track; the `registerMusicAlias` stand-ins in `content/{markI,transformerSky,turing,
agi,institute}.ts` are bypassed automatically (they can stay, harmlessly).

| id | use | key, tempo | intro + loop |
| --- | --- | --- | --- |
| `legend_mark_i` | the Mark I wakes (`mk.wake`), and the `pg_mark_i` room | A dorian, 80 | 2 + 16 bars (48 s) |
| `needle_ascent` | the Needle stair (`pg_needle_stair`), in the rain | C dorian, 136 | 2 + 32 bars (56 s) |
| `needle_top` | the top of the Needle (`pg_needle_top`) | G mixolydian 3/4, 66 | 2 + 16 bars (44 s) |
| `legend_transformer` | the Transformer comes down (`nd.top_approach`) and its battle | E major, 132 | 4 + 32 bars (58 s) |
| `turing_study` | Turing's study (`pg_turing`) | F major, 72 | 2 + 16 bars (53 s) |
| `battle_turing` | Turing's battle (`pg_turing`, the hardest optional fight). `{ fadeMs: 0 }` | D minor, 156 | 4 + 32 bars (49 s) |
| `agi_room` | the AGI room (`pg_agi`; `agi.approach`) | D mixolydian, 64 | 2 + 16 bars (60 s) |
| `debate_hall` | the Institute's debate hall (`pg_debate`) | B dorian, 104 | 2 + 24 bars (55 s) |

Six of the eight keys are new to the soundtrack (A, C and B dorian; G and D mixolydian); E
major and D minor are reused at new tempos. Every key/tempo/metre is new.

No `battle_legend_ancestor`: `battle_legend` (Eb minor, built on `LENET_MOTIF`, "LeNet first;
any Ancestor or legendary after it") suits the Mark I, which is LeNet's ancestor, and
markI.ts already uses it. The Transformer's battle plays `legend_transformer` itself
(transformerSky.ts's `BATTLE.music`); that track runs at a battle pulse (132, full kit) for
that reason. `battle_legend` remains a fine alternative there.

### Motifs

| motif | from | where |
| --- | --- | --- |
| `MARK_I_MOTIF` (legend_mark_i.ts) | new | `LENET_MOTIF`'s five notes (5 1 2 3 1) a semitone up, in equal quarter notes: LeNet before it learned rhythm |
| `TITLE_MOTIF` | title | `legend_transformer` A and A', a tone up (`TRANSFORMER_TITLE`) |
| `TURING_MOTIF` (turing_study.ts) | new | `turing_study` A; `battle_turing`'s fugue subject (`TURING_SUBJECT`, the motif a diatonic third down in D minor, same rhythm), its answer on F (the motif itself), its stretto and its augmentation (`TURING_AUGMENTED`) |

`tracks/motifs.ts` adds `imitate(mel, chart, { delay, semis, withinBar })`: a melody copied
`delay` ticks later and `semis` away, keeping only the copies that land on a tone of the chord
sounding there (cut at the chord/bar end). Two voices that both play only chord tones can only
meet in consonances, so canons pass the strict audit by construction.

### Plans

- **legend_mark_i** (the oldest ancestor). Intro: relay clicks (`m`, `ka`, `gl`), then an
  on/off blink (E A E A). A `Am | Am | D | Em | Am | G | D Em | Am`: the single voice alone,
  `stac`, over relays and a half-note root/5th bass; `MARK_I_MOTIF` opens it. A' (same
  chart): the same tune on `lead`, and the second voice grows: `harm` copies it one beat
  later an octave down (`imitate`, within the bar). Em -> Am at both ends; the seam returns to
  one voice.
- **needle_ascent** (a climb in the rain). 16th shaker and glass drips, a wind swell per
  phrase. A `Cm | Bb | F | Gm | Cm | Bb | F Gm | Cm`: a hook up the triad to a held top note,
  tine 16ths, octave bass. B `Eb | F | Gm | Cm | Eb | F | Dm | Gm` (half cadence): the long
  view up, Alberti 8ths. A' on `lead50` over chip-chord pulses. C `F | Gm | Bb | Cm | Eb | F |
  Gm | Gm`: the stair, one up-and-back 8th figure a step higher each bar over a walking bass.
- **needle_top** (still, high, glassy; 3/4, one strong beat a bar). A `G | F | C | G | Em | F
  | C | G` on the music box, high, over tine 8ths and a held bass (C -> G plagal). B `Am | Em
  | F | C | Am | Em | F | Dm` on flute over soft Alberti 8ths, half cadence on Dm.
- **legend_transformer** (the grandest legendary). Intro `C#m | A | B | B`: brass up three
  triads over timpani. A `E | A:2 C#m:4. B:8 | E | B | E | A C#m | F#m B | E`: `TITLE_MOTIF`
  in E on brass (the chart is split so its second bar implies its chords), chip-chord
  pulses. B `C#m | A | E | B | C#m | A | F#m | B`: a strict canon, the second voice one beat
  behind an octave down. C `A | B | G#m | C#m | A | B | C#m B | E`: the heads turn round, the
  second voice leads from below and the lead answers it an octave up. A': the title motif
  with the second voice imitating it one beat behind.
- **turing_study** (warm, humane; a study). A clock on every beat (glass tick, soft rim), soft
  kick per phrase. A `F | Dm | Bb | C | F | Bb | Gm C | F`: `TURING_MOTIF` (a rising question
  5 1 2 3 5, settling 4 3 1) on flute over Alberti 8ths. B `Dm | Am | Bb | F | Gm | Dm | Bb |
  C` (half cadence) on `leadsoft` over soft rising 8ths.
- **battle_turing** (dignified, intricate, fugal). Intro: the subject alone, then a timpani
  roll on A. A (exposition) `Dm | Gm | F | Bb | Gm | C | A | A`: subject in the lead over an
  8th countersubject; the answer on F in the second voice under the countersubject; the
  entry on G minor; a flourish on A. B (episode) `Dm | Bb | Gm | A | Dm | Bb | Gm A | Dm`:
  16th arpeggio sequences, then the subject's head on D and Bb. C (stretto, chart as A): the
  three entries, each chased one beat behind by the second voice. A' `Dm | Dm | Gm | Gm | Bb
  | Gm | A | Dm`: the subject in augmentation on brass over 16th broken chords. A always
  carries C#. The subject's passing 16ths are never attacked together with another voice and
  the bass plays the 5th, not the root, under them (riff `R O R F`), so they pass the audit.
- **agi_room** (soft, open, peacefully unresolved). A `G | D | C | G | Em | C | G | Am`
  (flute), B `C | G | D | Bm | C | G | Em | Am` (music box), tine ripples, held bass, wind
  and glass. Every phrase ends on Am (half cadence) and the loop starts on G: the tonic is
  passed through, never arrived at. Mixolydian has no leading tone and nothing is dissonant.
- **debate_hall** (two voices of equal weight). Both voices `harm50`, the same gain, panned
  ±0.45, no echo, the same number of notes and the same time speaking; each answers the
  other's line upside down. A `Bm | A | E | Bm | D | A | E | F#m`: two-bar turns. B `Bm | E |
  D | A | Bm | E | D | F#m`: one-bar turns. C `D | A | Bm | F#m | D | A | E | F#m`: both at
  once in contrary motion, ending together on an open fourth on F#m: neither wins.

All eight pass `auditSong()` with 0 errors and 0 warnings, bass on roots/5ths on 100 % of
strong beats (`songs.test.ts`: the STRICT list plus a "Stage 7 soundtrack" block: ids,
loop lengths 40-70 s, keys and tempos distinct within Stage 7 and every key/tempo/metre new
to the soundtrack, `MARK_I_MOTIF` vs `LENET_MOTIF`, the Mark I's second voice, the title
quotes and both canons in `legend_transformer`, the fugue's subject/answer/stretto/
augmentation, the study's clock, the AGI charts' half cadences, the debate's equal weight
and strict turn-taking).

Offline render check (harness `songReport`, same method as Stages 3-6; `palo_alto`
re-rendered as the reference at −21.9 dBFS): a first pass read −18.2 to −22.1 dBFS; the
gains of `needle_top`, `turing_study`, `battle_turing`, `agi_room` and `debate_hall` were then
scaled by the exact dB difference to −22. Final loop RMS (dBFS): `legend_mark_i` −22.1,
`needle_ascent` −21.9, `needle_top` −22.0, `legend_transformer` −21.9, `turing_study` −22.0,
`battle_turing` −22.0, `agi_room` −22.0, `debate_hall` −21.9; peak ≤ 0.43, loop-envelope correlation 0.98-1.0, seam
jump ratios 0.03-1.17 (the ≈1.15 in `legend_mark_i` is the first relay click of loop bar 1).

Routing (content is not AUDIO's): the maps already name every area id. `markI.ts` plays
`legend_mark_i` on waking and `battle_legend` for the fight (keep it). `transformerSky.ts`
plays `legend_transformer` for the descent and the fight. **Turing's battle**
(`pg_turing` in `data/trainersPostgame.ts`) still says `music: 'battle_champion'`: it should
say `music: 'battle_turing'` (keep `lastMonMusic: 'leader_last'`). `agi.ts` plays `agi_room`
on the reveal; the debate hall is the `pg_debate` map's `debate_hall`.

## Pattern format

Each channel of a section is one string of whitespace-separated tokens:

| Token | Meaning |
| --- | --- |
| `C4:8` | note C4, eighth note. Duration = 1/den of a whole note: `1 2 4 8 16 32`, triplets `3 6 12 24` |
| `F#5:4.` `Bb3:2+8` | dotted; summed durations |
| `E4` | duration omitted → previous duration |
| `-:4` | rest |
| `~:8` | tie: extend previous note |
| `C4>G4:4` | pitch slide over the note |
| `C4^47:2` | arpeggio C4 +0 +4 +7 (digits 0-9, `a`=10, `b`=11, `c`=12) — chiptune "chord" |
| `C4:8!` / `C4:8?` | accent (×1.25) / ghost (×0.55) |
| `k:8` | drum hit (noise channel): `k kk s sl h hs o c t tl th m` (see `DRUMS`) |
| `@lead` | switch instrument preset (see `INSTRUMENTS`) |
| `v12` | velocity 0-15 |
| `T+5` / `T0` | transpose following notes |
| `\|` | bar line — **checked**: a misplaced bar line throws with the tick offset |
| `( … )x4` | repeat group |

Channels: `p1` (pulse lead), `p2` (pulse harmony), `w` (wave: bass), `n` (noise: drums).
Drum tokens added in stage 2: `ch` / `chs` (accented / soft train chug). Instruments added:
`musicbox` / `tine` (music-box tines, the `tine` wave: fundamental plus soft even harmonics).
`transpose(pattern, n)` shifts a melody (leader_last reuses battle_leader that way).
All channels of a section must have equal length (checked).

## Adding a track

```ts
// src/game/audio/tracks/my_town.ts
import { bassLine, comp } from '../compose.ts'
import type { SongDef } from '../song.ts'

const A = 'C | Am | F | G'            // chord chart: one bar per |, chords split the bar (or 'F:2. G:4')

export const my_town: SongDef = {
  id: 'my_town',
  key: 'C major',                     // used by the analyzer
  bpm: 120,                           // quarter notes per minute; sig: [6, 8] / [3, 4] supported
  echo: { beats: 0.75, feedback: 0.3, wet: 0.25 },
  channels: { p1: { inst: 'lead' }, p2: { inst: 'broken' }, w: { inst: 'bass' } },
  chords: { loop: A },
  intro: { /* optional; played once */ },
  loop: {
    p1: 'E5:4 G5:8 E5:8 C5:2 | A4:4 C5:4 E5:2 | F5:4. E5:8 C5:4 A4:4 | B4:2 D5:2',
    p2: comp(A, 'alberti8', { center: 'E4', v: 10 }),
    w: bassLine(A, 'rf', { center: 'C3' }),
    n: '(k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8)x4',
  },
}
```

Then add it to `tracks/index.ts`. **Always pass `mel`** (the melody text of the same bars) to
`comp()`: every accompaniment note is then checked against the sounding melody. A note that
would sit above the melody, or form a semitone, tritone or held major 2nd with it, is
re-voiced (another chord tone, an octave lower, fewer arpeggio tones) or replaced by a rest.
Accompaniment only ever uses triads, plus the minor 7th of 7th chords (`harmonyIvs`). Then
run the audit (below) and fix what it reports. Generators (`compose.ts`): `bassLine` styles
`hold q rf rf2 r5 oct8 drive8 drive16 stride8 walk waltz lilt`; `comp` styles
`alberti8 up8 up16 chord pulse8 stab guide waltz roll68 dilate`; `riff(chart, 'R:8. R:8. O:8 …')`
with `R F O T S C -` placeholders. They output plain pattern text (print them to hand-edit).

Then run the checks below. Mixing: keep `gain` such that loop RMS ≈ −22 dBFS and peak < 0.98.

## Creature cries

A cry is a `CryRecipe` (`cries.ts`): a base frequency plus a few timed parts.
- `{k:'t', w, at, dur, n, to?, g, vib?, arp?, hold?}` is a tone. `n`/`to` are semitones above the base.
- `{k:'n', type, at, dur, rate, g, hp?/lp?/bp?, sweepTo?}` is a noise burst.
- `crush` bit-crushes the whole cry. `gain` trims its level.

Presets: `claude_fable` (warm two-note chirp), `gpt_5_5` (rising arpeggio blip), `glm` (bell
triad falling), `hallucihound` (crushed growl with glitches), `gemma_4` (woody thump then a
chirp), `gpt_5_4_mini` (double beep), `mistral_medium` (whoosh then a yip), `gemini_flash`
(upward zip), `claude_haiku` (three-note figure).

Any other id gets `hashCry(id)`: an FNV hash seeds 2-3 notes with a rising, falling or arched
contour, a wave choice, optional vibrato and a noise tail. It is the same every time for the
same id. To add a preset, add an entry to `CRIES`. Then trim its `gain` until the render
peaks at about 0.25-0.4 (check with `__audioTest.cryReport(id)`).

## Auditioning

`npm run dev`, then open `/src/game/audio/dev/index.html` (all tracks, sfx, loops,
volume sliders, a typewriter stress test). To expose it from the game with
`?audiotest=1`, the entry point can do:

```ts
if (new URLSearchParams(location.search).has('audiotest')) {
  import('./game/audio/dev/audiotest').then((m) => m.mountAudioTest(document.body))
}
```

## Verification

- `dev/analyze.ts` — static checks per section: notes out of key (and whether they are
  chord tones), ranges, m2/M7 clashes between voices on strong beats (tritone vs. bass),
  bass vs. chord chart, melody non-chord tones at chord changes, repeated bars;
  `noteDump()` for piano rolls. Runs in Node: `node script.mjs` importing the `.ts` files.
- `dev/harness.html` + `dev/render.ts` — offline renders with `OfflineAudioContext` and
  reports peak, RMS, active length, loop-seam discontinuity (largest sample jump within
  ±5 ms of each seam vs. the 99.9th percentile jump of the whole render) and loop-pass
  envelope correlation. `sfxReport` also gives `durationSec` and, for loopable sfx, four
  repetitions with `levelSpreadDb` (100 ms RMS range across the overlapped repetitions:
  ~0.7 dB for rain, 2-3.5 dB where a bed has deliberate gusts) and per-seam jump ratios. Drive with Playwright: `window.__audioTest.songReport(id)`,
  `.sfxReport(id)`, `.pcm(kind, id)`.

## Harmony rules

The owner listened and found some supporting voices grinding against the melody. Every
track now follows these rules, and `auditSong()` (`dev/analyze.ts`) checks them. It runs on
the fully expanded notes of p1 (melody), p2 (harmony) and w (bass): arpeggios expanded to
all their tones, notes that sustain across beats, the whole intro and loop, and the loop
seam. It checks every segment between note, beat and chord boundaries.

1. **No vertical grind between voices.** Semitones, major 7ths and minor 9ths (any octave)
   are errors. So is a tritone, unless it is the 3rd + 7th of a dominant 7th whose next
   chord is a 4th up. A major 2nd in the same octave may not be held longer than a 16th.
   The only exception is a melody passing or neighbour tone: weak position (not on a beat),
   shorter than an 8th, approached and left by step, and not attacked together with the
   voice it rubs against.
2. **Accompaniment and bass play chord tones on every beat.** A non-chord tone of an 8th
   or longer in the harmony is an error anywhere. The bass plays roots and 5ths on strong
   beats; approach notes only on the last 8th before a chord change. The melody's
   strong-beat notes are chord tones, or appoggiaturas/suspensions that resolve by step.
3. **The chart must match the melody.** If a bar's melody is mostly non-chord tones, fix
   the chart rather than bending the melody. Borrowed chords (bII, bVI, bVII, modal
   mixture) are fine only if every voice carries the alteration: no melody A over a chord
   containing Ab, no blue 3rd against a sounding major 3rd. A dominant 7th must resolve;
   otherwise write the triad. Phrases should end on a real cadence (V-I or IV-I) or a
   half cadence on V.
4. **Low register.** No 3rds or 6ths between two voices below C3. No 2nds or 7ths between
   the two lowest voices below C4.
5. **Spacing.** The harmony never goes above the melody while the melody sounds, and never
   below the bass. The generator never moves harmony below F3; keep bass centres around G2-Bb2. No sus
   chord left unresolved. No fixed-interval "melody minus a 3rd" harmony: harmony lines
   are written or fitted from chord tones.
6. **Timbre and engine.**
   - No vibrato on accompaniment instruments (`harm`, `tri`, the bass presets). Pulse
     detune stays at 5 cents or less, and never on bass.
   - Echo is fed by the melody only, with feedback ≤ 0.18 and wet ≤ 0.2 (`ECHO_MAX_*`).
     It is muted for one delay time at every chord change, so the previous chord never
     rings into the next.
   - Arpeggio "chords" only contain chord tones.
   - The brass scoop is ≤ 0.35 semitone.

### Running the audit

```sh
# symbolic audit of every track and jingle (Node strips the TS types itself)
node --input-type=module -e "
import { SONGS } from './src/game/audio/tracks/index.ts'
import { SFX } from './src/game/audio/sfx.ts'
import { auditSong } from './src/game/audio/dev/analyze.ts'
const all = { ...SONGS }
for (const [id, d] of Object.entries(SFX)) if (d.jingle) all['j_' + id] = d.jingle
for (const [id, def] of Object.entries(all)) {
  const r = auditSong(def)
  console.log(id, r.errors.length, 'errors', r.warnings.length, 'warnings')
  for (const e of r.errors) console.log('  ', e.at, e.rule, e.msg)
}"
```

Every track must report 0 errors. Warnings are reviewed by hand: borrowed chords that all
voices agree on, phrase-end cadences, and bars where the melody is half passing tones.

Roughness check: render pitched stems with
`__audioTest.pcm('song', id, 22050, mute)` (mute `['n']` for the mix,
`['p2','w','n']` for the melody alone, and so on). Then compute inter-voice roughness
per 100 ms with a Plomp-Levelt/Sethares model on the spectral peaks: R(mix) minus the sum
of R(each stem). This leaves out each pulse wave's own harmonic roughness and lists the
roughest moments by bar:beat with the sounding notes. The analysis scripts used for the
audit live outside the repo; the harness functions above are what they call.
