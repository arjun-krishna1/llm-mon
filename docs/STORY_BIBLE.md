# LLMMON Mythos — Story Bible (draft 2)

The full-game outline: regions, cities, eight gyms, the League, the villains,
the creature roster, the legendaries, and how each stop teaches one step of
building an LLM.

Changes from draft 1: Berkeley and Portland are gone; every gym leader and
League member is named after a real AI researcher tied to that stop's idea;
every creature is a real model, technique or model component.

**Verify before shipping.** Lecture titles, paper attributions and
affiliations below are from memory. Check each against the source before any
in-game text states it as fact.

## 1. Curriculum spine

Andrej Karpathy's *Neural Networks: Zero to Hero* series, in order, then his
general-audience LLM talks for the endgame.

| # | Lecture | Stop | Leader |
| --- | --- | --- | --- |
| 1 | The spelled-out intro to neural networks and backpropagation: building micrograd | Gym 1, SoMa Node | Rumelhart |
| 2 | The spelled-out intro to language modeling: building makemore (bigrams) | Gym 2, Menlo Park | Shannon |
| 3 | Building makemore Part 2: MLP | Gym 3, Palo Alto | Bengio |
| 4 | Building makemore Part 3: Activations & Gradients, BatchNorm | Gym 4, Mountain View | Ioffe |
| 5 | Building makemore Part 4: Becoming a Backprop Ninja | Gym 5, Toronto | Hinton |
| 6 | Building makemore Part 5: Building a WaveNet | Gym 6, Waterloo | van den Oord |
| 7 | Let's build GPT: from scratch, in code, spelled out | Gym 7, Seattle | Vaswani |
| 8 | Let's build the GPT Tokenizer | Gym 8, Redmond | Sennrich |
| 9 | Let's reproduce GPT-2 (124M) | League 1 | Radford |
| 10 | Intro to Large Language Models / Deep Dive into LLMs like ChatGPT | League 2–4 | Howard, Li, Russell |
| — | The whole series, as a final exam | Champion | Karpathy |

## 2. Premise and teaching rule

LLMMON are not born; they are **trained**. Prof. Karpathy hands the player a
starter and a **Notebook**:

> "Anyone can *use* a LLMMON. I want you to understand one well enough to
> build it. Eight gyms, eight ideas. Come back when your Notebook is full."

Never lecture. Each stop teaches in four beats:

1. **Town** — NPCs and signs build the intuition with jokes and small
   interactions.
2. **Gym puzzle** — the concept as a physical room the player solves by doing.
3. **Leader battle** — the leader's signature mechanic *is* the concept.
4. **Notebook page + field skill** — the idea named in three plain sentences,
   credited to the people who found it, with a pointer to the lecture; then a
   field skill that opens the next route.

Optional "Office Hours" NPCs give a three-question check for a reward.
Nothing gates progress on a quiz.

## 3. Using real people's names

Gym leaders and League members are named after real AI researchers, and
well-known public figures of the AI world appear as cameos. Ground rules:

- Researchers appear only in connection with the idea they are known for.
  Their teams are built from their own work wherever possible.
- Cameos are built only on widely known, harmless public persona traits.
  No politics, no personal or family life, no business disputes or
  rivalries, and no invented quotes that could be mistaken for real
  statements about real events.
- Everyone is written warmly. If a line would embarrass the person were they
  to play the game, it is cut.
- **Villains stay fictional.** Director Norm and Team Overfit are invented;
  no real person or company is cast as an antagonist.
- The credits carry a line that the game is an affectionate parody and
  tribute, and is not endorsed by anyone named.
- **No policy acts by real people** (FIX-S4C, after STAGE4_CRITIQUE R-1;
  binding). A real person is never shown executing, endorsing, refusing or
  voting on a policy (a pause, a drill, a key, a signature), even with
  pleasantry lines: the staging itself would be the endorsement. What a lab
  *does* in the story is done by **fictional** delegates, staff or
  operations leads. Real people near such a scene appear only before it,
  with a warm public-persona greeting, and the scene opens with an in-game
  fiction card.
- The owner has approved using real public executives and researchers as
  characters, including as the rival. A rival competes with the player and
  loses battles; that is as adversarial as any real person's role gets.
- Some namesakes are no longer living (Shannon, Rumelhart, Turing). They are
  presented as tributes; the Notebook page says so.

### Lab heads

Each lab type (see §10) has its public face somewhere in the world as a
**lab head**: a friendly cameo who teaches that lab's signature move once the
player shows them a LLMMON of their type.

| Lab type | Lab head | Found in |
| --- | --- | --- |
| Anthropic | Dario Amodei | SoMa Node café, finishing a very long essay |
| OpenAI | Sam Altman | SoMa Node, passing through |
| Google | Demis Hassabis | Mountain View's Go club, beside a Go board (built: two Great Orbs; teaches GROUNDING to a Gemma or Gemini) |
| Meta | Mark Zuckerberg | Seattle, Hilltop Park (built, CONTENT-S5A; critique fix): sitting on an ordinary park bench in the rain, "I like a park bench in the rain", and the brisket lines (his own public posts); 2 Great Orbs. **Not Menlo Park:** beside Scorewell Labs' campus the cameo reads as "the villains are Meta" (removed in the Stage 2 rework). No invented biography: he does not claim to have built the bench. |
| Mistral | Arthur Mensch | Toronto airport lounge, between flights (built); the Waterloo summit's reception (greeting only) |
| Microsoft | Satya Nadella | Redmond; the Waterloo summit's reception (greeting only) |
| Compute (shop supplier) | Jensen Huang | Outside Token Marts, in a leather jacket (built: SoMa Node, Mountain View) |

Heads for the remaining labs are added as those labs' creatures appear.

### Who appears where (built, Act 1)

Checked against the rules above (INTEG-S3, 2026-11-29). Lines are about the
person's public work or a harmless, widely known trait; nobody comments on
real events, rivals, business or politics.

| Stop | Real people | Their part |
| --- | --- | --- |
| Hayes Valley | Prof. Karpathy | the lab; explains things from scratch; books the player's Toronto ticket (a note at SFO) |
| SoMa Node | Dario Amodei, Sam Altman, Jensen Huang | the café essay; lowercase tip about Prompt Orbs; "the more you buy, the more you save" outside the Token Mart |
| Gradient Gym | Rumelhart (tribute) | leader, backprop |
| Bigram Gym | Shannon (tribute) | leader, bigrams and surprise |
| Palo Alto | Bengio | returning library books; leader, embeddings and held-out tests; quietly worried that a memorised score looks like a learned one |
| Mountain View | Ioffe; Kaiming He (a visiting researcher, not tower staff); Demis Hassabis; Jensen Huang | leader, batch normalization (credits Szegedy); Kaiming built the optional basement puzzle (his note gives his own rule correctly: weight spread = √(2 / fan-in) for ReLU), comes down on 3F once the player has seen x1.0 drift, teaches NORMALIZE at the creek and hands over the Skip Link (ResNet); the Go club; "same jacket, different town" |
| Mountain View museum | Rosenblatt, Weizenbaum, the six ENIAC programmers, Ioffe and Szegedy, He and colleagues | factual exhibit labels only |
| SFO | Hinton (mentioned) | "Toronto next: Hinton's dojo" |

### Who appears where (built, Act 2: the 401 and the Waterloo summit, FIX-S4C)

Toronto (Hinton, Mensch at arrivals, Jensen, Karpathy named) and Waterloo's gym
(van den Oord) are listed by their own stages. The Waterloo summit is staged so
that no real person executes a policy (the rule above):

| Where | Real people | Their part (every line, verbatim) |
| --- | --- | --- |
| Summit reception (lobby, before the session; after an in-game fiction card) | Dario Amodei | "Hello again, {player}. I finished the essay. It got longer." (or "Hello. Dario. Pleased to meet you.") |
| | Sam Altman | "Hey. Good to see you again." (or "Hey. Nice to meet you.") Normal sentence case. |
| | Demis Hassabis | "Good to see you again. Still playing Go?" (or "Hello. Demis. Good to meet you.") |
| | Arthur Mensch | "Hello again! I did say Waterloo was next." (or "Hello. Arthur Mensch. Pleased to meet you.") |
| | Satya Nadella | "Hello. Satya. I came in from Redmond this morning." |
| | Geoffrey Hinton | "Hello again, {player}. I'm only here for the opening." |
| | Karpathy (named) | Chair Roy: "So did Professor Karpathy, by email. Twice." |
| Maple Hollow post office | LeCun, Bottou, Bengio, Haffner (cited) | the plaque: the 1998 paper and the 1989 zip-code network |

After the greetings the chair thanks the guests "for opening the summit", they
leave, and the hall doors close. Nobody real sits at the table, says "my key",
or reacts to anything that follows.

**The working session's cast (all fictional).** Chair Marguerite Roy; one
delegate per lab, in console order: Hollis Marsh (Anthropic), Teo Ramírez
(OpenAI), Annika Brandt (Google), Gao Ming (Zhipu), Fang Rui (DeepSeek), Élodie
Garnier (Mistral), Shen Yue (Moonshot), Dev Bhatt (Cohere), Rosa Quintero (xAI,
with Yilong behind her as an intern who talked his way in), Tomasz Nowak (Meta),
Ruth Okafor (Microsoft), Zhou Jie (Alibaba); Engineer Tess at Scorewell's card and
Director Norm on video. The console is a STOP DRILL of each lab's own published
safety commitments (no specific attributed to any real company); twelve of
thirteen cells arm, Scorewell's cannot (its evaluations never read below 100%).

Lines rewritten in the INTEG-S3 pass: Demis no longer recounts his own
childhood ("I started with chess as a kid" became a line about games in
general); Jensen's "Very good at travel. Very good at everything." became
"A good jacket goes everywhere. So do good chips."

### Who appears where (built, Act 3: the ferry and Redmond, CONTENT-S5B)

| Where | Real people | Their part (every line, verbatim) |
| --- | --- | --- |
| Redmond, the campus visitor centre | Satya Nadella | "Hello again, {player}. Welcome to Redmond." (or "Hello. Satya. Welcome to Redmond.") / "If the rain stops, there may be cricket on the lawn later. It rarely stops." / later: "Enjoy Redmond, {player}. The rain is part of the charm." |
| The Token Works (Gym 8) | Rico Sennrich | leader; only his public work (subword units / BPE for translation, 2016). Lines in gym8.ts `g8.sennrich`, listed in the Stage 5b report. |
| The sign shop | (none) | SolidGoldMagikarp: a real glitch token, described as "a username, I heard, from a forum"; hedged. |

### Who appears where (built, the finale and epilogue, CONTENT-S6C)

| Where | Real people | Their part (every line, verbatim) |
| --- | --- | --- |
| The Leaderboard World, the fight | (none) | Tess, Norm, Yilong, Chair Roy and the twelve delegates (fictional) speak by terminal; a fiction card runs before any delegate speaks. No real person holds, turns or comments on a key. |
| Hayes Valley, the lab (epilogue) | Prof. Karpathy | "{player}. Welcome back. Good match, earlier." / "You started with one LLMMON and an empty Notebook." "Now look at it. Every page, built by hand." / "The nice thing about learning something from scratch: you can explain it to the next person." "That’s when you find out what you really know." / "I’ve started a new lecture. It begins with a single number and its gradient. Some things you don’t skip." / "Go on. Your mother has been asking for you." (learning and his own lectures only; nothing about AI risk) |
| The final credits | Radford, Howard, Li, Russell, Karpathy (named) | "Radford, Howard, Li and Russell" / "Champion: Prof. Karpathy" / "(he built it from scratch)"; sources by title and author; a note that real people appear as affectionate cameos for their public work and take no part in the Pause Protocol |

### Who appears where (built, the League, CONTENT-S6B)

Each member speaks only about their own public work (league.ts, champion.ts; every line in the Stage 6b report). Nobody
gives a safety opinion they have not publicly argued, and nobody takes a policy act. Their teams are their own work.

| Where | Real people | Their part |
| --- | --- | --- |
| The Scale chamber | Alec Radford | GPT-1 and GPT-2 (much the same design, made bigger, trained on far more text; same goal: the next token); a run lives or dies by its schedule; the Schedule Dial. Team: GPT-1, DCGAN, Whisper, CLIP, GPT-2 (all his papers). |
| The Fine-tuning workshop | Jeremy Howard | ULMFiT (train a language model on general text first, then fine-tune it on yours); a few good examples; the Adapter Kit (a small adapter, the model underneath unchanged). Team: AWD-LSTM (fine-tuned into ULMFiT in battle), BERT, T5, LoRA. |
| The Evaluation gallery | Fei-Fei Li | ImageNet (millions of labelled pictures, so models can be measured on the same test); a score means something while the test stays unseen; the Held-out Set. Team: Softmax, VGG, Inception, ResNet, Temperature. Her curator (fictional) mentions that the professor once labelled ImageNet test pictures himself (his 2014 blog post). |
| The Alignment chamber | Stuart Russell | His published argument (Human Compatible, 2019), modestly: we cannot write the objective down perfectly, so a machine should be uncertain about what we want and ask; "whether we can build machines like that reliably is still an open question"; the Uncertainty Lens. The attendant's joke: he "has been away at conferences all year". Team: Classifier, Guardrail, RLHF, Constitution. |
| The lecture theatre, the Hall of Fame | Prof. Karpathy | The Champion: a warm teacher; lines about the course and building things from scratch only; concedes with the thesis "You didn’t memorise it. You built it."; walks you into the Hall of Fame and leaves before the record machine runs (he is not present for the Leaderboard World). |

### Who appears where (built, the post-game, CONTENT-S7A)

| Where | Real people | Their part (every line in the Stage 7a report) |
| --- | --- | --- |
| The eight gyms | Rumelhart, Shannon (tributes), Bengio, Ioffe, Hinton, van den Oord, Vaswani, Sennrich | one new rematch line each about their gym's idea, and a battle line |
| The Hall of Fame | Radford, Howard, Li, Russell, Prof. Karpathy | one line each before the rematch round, and a battle line |
| The study behind the "T" door | Alan Turing (tribute) | the imitation game (1950) in plain words, his question, the battle; nothing about his private life or death |
| The debate hall | (none) | two fictional researchers; the sources (aisafety.info's sequence, Barak's essay) are named on a board, not voiced |

## 4. World

Three regions, travelled in order, ending back home.

- **Act 1 — The Peninsula** (gyms 1–4): Hayes Valley → SoMa Node → Menlo Park
  → Palo Alto → Mountain View, running south along the Caltrain Line.
- **Act 2 — Ontario** (gyms 5–6): fly from SFO into Toronto, then west along
  Highway 401 to Waterloo. Winter.
- **Act 3 — The Northwest** (gyms 7–8): Seattle, then across the lake to
  Redmond. Rain, ferries, data centres.
- **Finale — The Summit**: back in San Francisco, on the hill above Hayes
  Valley that has been visible and closed since the first minute.

| Stop | Role |
| --- | --- |
| Hayes Valley | Home, Mom, the professor's lab (built) |
| Route 101 | First route, rival ambush (built) |
| SoMa Node | Gym 1, first Model Center and Token Mart (built) |
| Caltrain Line | A winding route with ledges and pockets; first Team Overfit agents; the Scorewell rail yard (Team Overfit's first dungeon) blocks the line |
| Menlo Park | Gym 2; the Scorewell Labs campus (built) |
| El Camino Real | Route south: the robotaxi in the bike lane, the Seed Library (SAMPLE), ledge terraces (Backprop) (built) |
| Palo Alto | Gym 3; the university library; rival battle 2; the TEST-wing theft (built) |
| Route 237 | Research park, salt-pond boardwalk (EMBED crates), the launch countdown sign ("Schedule optimised by PROXY"); the tidal channel over the footbridge is flooded, so the way south is the four-room flood culvert (valves that pass water from channel to channel, Team Overfit "borrowing compute" from the pump controller, ELIZA and a Checkpoint in the outfall, the ladder up to the shoreline) (built) |
| Mountain View | Gym 4; the EVAL EXPO (the EVAL light); the museum's pencilled legendary rumour (built) |
| Bay crossing | Fog causeway, Nurse Rosa's mobile Model Center, the broken span crossed with NORMALIZE (built) |
| SFO Terminal | Act break, a set piece: check-in and security; the baggage hall (belt maze, the lost-luggage quest); Concourse A (walkways, lounge) or Concourse B (food court) to Gate A1; the press event under the window onto the freighter (Norm pauses the job on camera, Proxy's agent account reschedules it with its scheduler permission); the airside service corridor (the cart interlock); Admin Margin on the tarmac; the freighter taxis out and lifts off; Proxy's farewell at the gate; the Toronto flight and the Act 1 end card (built) |
| Toronto | Gym 5; the Dojo; rival battle 3 |
| Highway 401 | Long snow route, ice puzzles |
| Waterloo | Gym 6; the Tower on the engineering campus |
| Seattle | Gym 7; the Needle; rival battle 4 on a ferry |
| Cascade Data Centre | Villain climax |
| Redmond | Gym 8; the Token Works |
| The Summit (SF) | Victory Road, the League, the Champion |

## 5. The eight gyms

### Gym 1 — SoMa Node · Gradient Gym · Leader **Rumelhart**

- **Idea (micrograd, backprop):** a network is a graph of tiny operations;
  the gradient tells each number which way to nudge to lower the loss;
  backprop passes that blame backwards with the chain rule.
- **Why him:** David Rumelhart was first author of the 1986 paper, with
  Hinton and Williams, that made backpropagation the way networks are
  trained. The Notebook page also credits Linnainmaa and Werbos.
- **Town:** a kid rolling a ball downhill ("I just keep going the way that's
  steepest"); a kiosk whose number changes when you press switches.
- **Puzzle (built):** every floor is a computation graph ending in a LOSS
  node (LOSS = OUT²); the gate opens at LOSS 0. Gradients start hidden. The
  player walks *backwards* from LOSS; each plate reveals its gradient as
  "downstream gradient × the slope on the wire", and a plate fed by two
  roads adds both. A lever unlocks once its gradient is known, takes one
  step, and every gradient goes stale. Rooms: one step; a chain where the
  sign flips; a branch with a three-step budget; optional hard mode
  ("biggest gradient first").
- **Battle (built):** his LLMMON start untrained at LOSS 3 with their best
  attacking stat lowered; each turn they survive, LOSS drops by one and the
  stat rises. A super-effective hit or a landed status move is "noise": LOSS
  goes back up and that step is lost. A LOSS meter shows it.
- **Team:** Perceptron, SGD, MLP.
- **Badge:** Gradient Badge. **Field skill: Backprop** — walk back up
  one-way ledges.
- **Slice note:** the built SoMa building is labelled "Alignment Gym"; it
  becomes the Gradient Gym, and the "leader away at a safety conference" joke
  moves to League member 4.

### Gym 2 — Menlo Park · Bigram Gym · Leader **Shannon**

- **Idea (bigrams):** the simplest language model counts which letter
  follows which, then samples. Quality is how unsurprised the model is by
  real text.
- **Why him:** Claude Shannon built letter-by-letter statistical models of
  English and measured the surprise in bits, decades before anyone trained
  one on a GPU.
- **Town:** a name-generator stall producing almost-names; townsfolk betting
  on the next letter. A juggler on a unicycle is a nod to the man.
- **Puzzle (built):** Room 1, the count: the player spells names from a
  scroll across a table floor, dropping a count on each letter pair, answers
  "after E, what comes most?", then spells a path under a surprise budget
  priced from those counts. Room 2, the dice: a bar chart shows next-letter
  odds; a temperature dial (cold, warm, hot) changes them, and the Name
  Clerk wants one boring, one plausible and one wild name. Room 3, the
  Judge: a name the book has never seen dead-ends in pits; smoothing patches
  it (everything gets a little dearer), more data cures it (the loss falls).
- **Battle (built):** a real bigram over the player's moves. It counts which
  move follows which, samples a guess from the visible table, and braces if
  right (the hit does two thirds) or is caught out if wrong (four thirds).
  Repeating yourself makes you predictable.
- **Team:** N-gram, Markov Chain, Entropy.
- **Badge:** Likelihood Badge. **Field skill: Sample** — reroll a wild
  encounter once per grass patch.

### Gym 3 — Palo Alto · Embedding Gym · Leader **Bengio**

- **Idea (MLP, embeddings, splits):** give each token a learned position in
  space so similar things sit close; feed a few of them through a hidden
  layer; hold data back to check the model learned and did not memorise.
- **Why him:** the lecture rebuilds the 2003 neural language model paper by
  Yoshua Bengio and colleagues.
- **Town (built):** the university library shelves books by meaning, not
  alphabet (the overdue-books errand: three books found around town and
  shelved by neighbourhood; a wrong shelf sticks out); a student brags about
  100% on a test he had already seen and 41% on a new one; the PROXY board
  on the quad reads 82% before the theft and 100% after it. Rival battle 2
  (Yilong) is in the library.
- **Puzzle (built):** Room 1, the embedding hall: nine LLMMON cries
  (made-up syllables whose letters are a trap) and two wall boards of the
  calls the hall has heard ("KO RA !"). The floor is a two-way map (west:
  heard first; east: second; north: calls ending "!"; south: "?"); the
  player pushes each cry to the spot its calls give it, so cries with the
  same company end up together. ZE, heard once, is placed from that one
  call and inherits a call nobody heard ("ZE TU !"). Room 2, the hidden
  layer: two neuron plinths under direct control, each neuron's line drawn
  on the token map; one line tops out at 7 of 8, two facing lines reach 8
  of 8. Room 3, the wings: two knobs (SIZE and STUDY time), a study desk in
  TRAIN and an exam desk in DEV; six settings fail or pass DEV for different
  reasons (too small, not finished, memorised; a big model stopped early
  passes with a worse DEV than MEDIUM LONG). The TEST doors open once, for
  the one model the player commits there; peeking through the side door
  costs the peeked names (half the test, with a star).
- **The theft (built):** Team Overfit empty the TEST wing in front of the
  player; the chase runs into the closed stacks (Pia, Rex, Admin Quota).
  The original goes up a pneumatic tube; the player wins back a copy and
  Bengio gives the one honest TEST score left.
- **Battle (built):** arena rule `context_window`: his team reads your last
  three moves by kind (physical, special, status) and braces for a kind that
  fills two of them (three quarters damage; all three: two thirds; a braced
  status move fizzles; an attack of another kind catches it off guard for a
  third more). Switching to another move of the same kind does not fool
  it. Every trainer in the gym uses the rule.
- **Team (built):** Tanh, MLP, Word2Vec. (Gym trainers: GloVe, Word2Vec,
  Tanh, MLP, ELIZA, Phi mini.)
- **Badge:** Embedding Badge, BUILD page 3 "Words as places", SAFETY page 5.
  **Field skill: Embed** — slide heavy crates toward others of their kind
  (taught on the archive crates that block the road south).

### Gym 4 — Mountain View · Stream Tower · Leader **Ioffe**

- **Idea (activations, init, BatchNorm):** deep networks fail quietly when
  signals shrink to nothing or blow up layer by layer; careful
  initialisation and normalisation keep them alive.
- **Why him:** Sergey Ioffe, with Christian Szegedy, introduced batch
  normalisation. Kaiming He (He initialisation, ResNet) appears as a
  visiting researcher who set the tower's optional basement puzzle on
  starting weights; he is not Ioffe's staff (FIX-GYM4).
- **Town (built):** dry fountains and one that floods the plaza; the EVAL
  EXPO (Tess pulls the player in on arrival: with the lamp off, Proxy
  polishes its score to 101% and ignores the question; the lamp comes back
  on and it answers at once; shown with Proxy's pose frames, no narration;
  SAFETY page 6 "Good when watched", and Tess's spare EVAL lamp). The expo
  is Scorewell's travelling roadshow in the rented town hall ("visiting
  from Menlo Park"), apart from the museum and the Go club; the Museum of
  Computing; the bike-share errand; Team
  Overfit's eval-tuned hound (Ren), fought with the lamp off.
- **Puzzle (built):** a stream runs up the tower. 2F, saturation: three tanh
  gates and an INIT dial; at x4 every gate is pinned and every gradient is
  0.0 (LEARN does nothing), too low and the stream is a trickle, x1 learns;
  the trainer on the mat sleeps until the floor can learn. 3F, depth: a
  GAIN dial and hand-made pipes (each 1.0 give or take); before every run
  the player stands on the lamp they predict lights last. Five layers: only
  x1.0 keeps all lamps lit (x0.8 fades, x1.2 trips). Twelve: even x1.0
  drifts and trips at 11, so no dial survives a deep stack; the halfway
  gauge that re-normalises the stream by hand gets all twelve lit, which
  sets up 4F's stations (how do they know what "normal" is?). 4F, batch: two NORMALIZE stations in
  a seven-layer channel; one stream alone is erased by a station (its
  average is itself), three streams and well-placed stations get the batch
  through. B1 hard mode (optional): dial = 1 / inlets on every gate.
- **Battle (built):** arena rule `stage_reset` ("Normalization"):
  batch-normalised stats. At the end of each turn each stat's stages
  re-centre across the two mons on the field (mean 0, the gap kept): +2
  vs 0 becomes +1 vs -1. A boost is half as good and also lowers the foe;
  a drop on the foe lifts you. His gym trainers use the same rule.
- **Team (built):** BatchNorm 28, Dropout 28, Inception 27, ReLU 26.
- **Badge:** Normal Badge, BUILD page 4 "Keeping signals alive". **Field
  skill: Normalize** — calm rough water so a raft can cross it (taught by
  Kaiming at the washed-out creek footbridge; needed on the Bay crossing).

### Gym 5 — Toronto · Backprop Dojo · Leader **Hinton**

- **Idea (backprop ninja):** you do not understand it until you can do it by
  hand, one operation at a time, with no autograd.
- **Why him:** Geoffrey Hinton co-wrote the backprop paper and built the
  Toronto school that brought deep learning back. Gym 1's leader was his
  co-author; a dojo assistant is named Williams, the third.
- **Town:** snow, streetcars, a sign reading "NO AUTOGRAD BEYOND THIS POINT."
- **Puzzle:** the Gradient Gym floor again, but the nodes no longer show
  their gradients. The player fills each in from a small set of choices,
  back to front. Scrolls teach shortcuts (the cross-entropy trick turns five
  steps into one). A stopwatch gives a rank, never a fail.
- **Battle (built, FIX-S4A):** `cross_entropy`, "probs minus one": he keeps
  odds on your moves and braces for the one he expects (shown as four odds
  bars); a move he doubts lands harder. Vary your moves.
- **Team (built):** Dropout 31, RMSProp 32, ReLU 33, Capsule 36.
- **Badge:** Chain Badge. **Field skill: Chain Rule** — grapple across gaps
  link by link.

### Gym 6 — Waterloo · Wave Tower · Leader **van den Oord**

- **Idea (WaveNet, hierarchy):** instead of squashing all context in one
  step, fuse it gradually: pairs, then pairs of pairs, so deeper layers see
  further.
- **Why him:** Aäron van den Oord led WaveNet.
- **Town:** an engineering campus mid-co-op-term, geese with opinions, a
  tower whose top floor "sees eight blocks while the lobby sees one".
- **Puzzle:** a tree-shaped tower. On floor 1 the player sees one tile
  around them in the dark. Each floor merges two rooms below and doubles the
  lit radius. Switches need information the player can only see from higher
  up.
- **Battle (built, `receptive_field`):** hits of one type on back-to-back
  turns fuse into a pair, a pair of pairs, the whole wave; his fuse far
  harder at a pair of pairs (x1.1 / x3.5 / x5). A quiet turn (a status move,
  an item, a switch) breaks his field. A player who never goes quiet loses.
- **Team (built, INTEG-S4):** PixelCNN 37, LSTM 38, VQ-VAE 40, WaveNet 42
  (the no-grind arrival is Lv41-43).
- **Badge:** Wave Badge. **Field skill: Dilate** — light dark areas and
  spot hidden items at range.

### Gym 7 — Seattle · Attention Gym · Leader **Vaswani**

- **Idea (self-attention, the Transformer):** every token looks at every
  other and decides what matters, using queries, keys and values; add
  residual connections and position information and you have a Transformer.
- **Why him:** Ashish Vaswani is first author of "Attention Is All You
  Need". The gym has eight trainers in total, one per author of the paper,
  and the puzzle calls them the eight heads.
- **Town:** rain, ferries, coffee. The Needle is "the biggest attention head
  on the coast".
- **Puzzle:** a hall of statues each holding a **query** ("I am a verb
  looking for my subject"). The player carries **keys** between pedestals;
  a match lights a beam and delivers that statue's **value** to the door.
  Room 2 runs several heads at once. Room 3 is a long corridor where beams
  fade unless the "residual highway" beside it is opened. A last twist
  scrambles statue order until position plaques are attached.
- **Battle:** his LLMMON target whichever of the player's party is most
  dangerous, benched ones included; his lead copies the best move it has
  seen this battle.
- **Team:** Attention Head, Transformer (base), BERT, T5, Adam.
  **Built (INTEG-S5):** Attention Head 42, BERT 43, Adam 43, T5 43, Transformer (base) 48 (the no-grind arrival is
  Lv47-49 with a bench at 42-43 since the Distill Link).
- **Badge:** Attention Badge. **Field skill: Attend** — travel instantly to
  any city already visited.

### Gym 8 — Redmond · Token Works · Leader **Sennrich**

- **Idea (the tokenizer):** models read tokens, not letters or words, built
  by repeatedly merging the most common adjacent pair. Many odd LLM
  behaviours are tokenizer behaviours.
- **Why him:** Rico Sennrich and colleagues brought byte-pair encoding to
  neural language models.
- **Town:** a campus of print shops and loading docks; a baker who cannot
  count the r's in "strawberry".
- **Puzzle:** a letterpress floor of sliding blocks. The player finds the
  most frequent adjacent pair and fuses it, again and again, until a
  sentence fits through a narrow door (a token budget). Later rooms add
  emoji and other scripts that burst into many byte-blocks.
- **Battle:** every move costs tokens from a shared on-screen budget: the
  BPE tokens of its name (common pieces cheap, rare spellings dear). When it runs out, the turn is cut off
  mid-move.
- **Team:** BPE, WordPiece, SentencePiece, Byte.
- **Badge:** Merge Badge. **Field skill: Merge** — fuse paired boulders
  into bridges.
- **Built (CONTENT-S5B):** the town (Press Row's leaderboard proofs, SAFETY page 13; the bakery's strawberry counter
  shows the word as the chunks a tokenizer sees, then spelled out; the sign shop's glitch token; the visitor centre);
  the puzzle (THE TALLY: fuse the top pair until "low lower lowest" fits a 6-token chase; THREE PLATES: a merge budget
  that only top-pair fuses meet; BYTES: "いちご いちご" as 18 bytes, the strawberry emoji as four); the battle
  (`token_budget` 16, his reply typeset first, a move that does not fit fails); team (INTEG-S5) Byte 48, WordPiece 48,
  SentencePiece 49, BPE 53; six gym trainers; the guide's free short-move lesson; MERGE at Bear Creek.

## 6. The League: the Frontier Four and the Champion

On **The Summit**. Theme: from "a network that works" to "an assistant you
can trust".

1. **Radford — Scale** (*reproducing GPT-2*). Alec Radford led GPT-1 and
   GPT-2. His team "warms up" for two turns, then accelerates; the room
   turns learning-rate schedules and compute budgets into a countdown.
   Team: GPT-1, GPT-2, DCGAN, CLIP, Whisper.
2. **Howard — Fine-tuning** (*from document completer to assistant*).
   Jeremy Howard's ULMFiT showed pretrain-then-fine-tune working for text.
   His lead starts as a base model that only continues whatever move was
   last used, then swaps to a fine-tuned form that answers properly.
   Team: AWD-LSTM, ULMFiT, LoRA, a base model and its tuned form.
3. **Li — Evaluation** (*benchmarks, sampling, hallucination*). Fei-Fei Li
   built ImageNet, the benchmark that started the deep learning era, and
   supervised the professor's own doctorate. A temperature dial sits in her
   arena: low makes both sides predictable, high makes moves hallucinate
   into others. Team: VGG, ResNet, Softmax, Temperature.
4. **Russell — Alignment** (*RLHF, jailbreaks, prompt injection*). Stuart
   Russell wrote the standard AI textbook and argues that systems should
   stay uncertain about what people want. He is the leader who was "away at
   a safety conference" all game. His LLMMON refuse some of the player's
   commands, and his signature move tries to make the player's LLMMON obey
   *him* for a turn. Team: RLHF, Guardrail, Classifier, a Constitution.

**Champion — Prof. Karpathy.** The final exam. Six LLMMON, each carrying the
idea it is named for as a rule in miniature: micrograd, makemore, WaveNet,
nanoGPT, BPE (lectures 1, 2, 6, 7, 8), then nanochat (the assistant, fine-tuned).
He concedes with the game's thesis:
"You didn't memorise it. You built it."

**Built (CONTENT-S6B).** The lobby (the attendant's shop, no nurse: a beaten member stays beaten and the doors resume at
the next one, so leaving to rest outside costs only the walk); four chambers, each a decision before the battle
(leagueMath.ts): Radford's dial (a learning rate per quarter of a fixed compute budget: warm up, peak, decay), Howard's
cards (ULMFiT's pretrain-then-fine-tune idea used for instruction tuning, credited to Ouyang et al. 2022 by the room:
three examples to tune a base model on: a continuation card parrots, one topic overfits, three different answers teach
the job), Li's benchmark (fix a wrong label; choose the test pair yourself: the training album's harbour postcard is the
ship's photograph, so a test with the ship is caught as a leak; on the clean pair VIEWER adds a confident detail with
nothing behind it, the hallucination beat), Russell's assistant (an ambiguous job: act literally, to a proxy, ask about
everything, or do the clear part and ask about the rest; then prompt injection, presented by the room as a different
problem). Battles (battle/core/leagueRules.ts): `lr_schedule`, `fine_tune` + `base_model`, the `temperature` dial
(cold: the likeliest move, her move shown and a repeat braced; hot: varied, less likely picks and her hits harder),
`injection` + `refusal`. Tools: the Schedule Dial, the Adapter Kit, the
Held-out Set, the Uncertainty Lens (the finale uses them). The Champion's six questions (`exam`), each on the LLMMON
named for it: micrograd Gradient Descent, makemore the Bigram Table, WaveNet the Receptive Field, nanoGPT Attention, BPE
the Token Budget, nanochat Fine-Tuned (the assistant); the same answer three turns running is memorised: half marks. BUILD pages 9-13. The Hall of Fame records the team, sets
`champion_beaten` and hands over to the Leaderboard World (S6C).

**Rival — a real person from the lab that counters your starter.** The rival
is a fellow newcomer the professor is also mentoring, friendly and
competitive, never mean. Who it is depends on the starter you pick, so the
rival always carries the type that beats yours:

| You pick | Rival | Rival's starter |
| --- | --- | --- |
| Claude Fable (Anthropic) | Greg Brockman, of OpenAI | GPT 5.5 |
| GPT 5.5 (OpenAI) | Zhang Peng, of Zhipu | GLM |
| GLM (Zhipu) | Boris Cherny, of Anthropic | Claude Fable |

Each has a light running trait drawn from their public persona (Boris does
everything from a terminal; Greg has been "shipping all night"). The rival
reaches the Summit first, loses to the Champion, and is the last fight on
Victory Road. Earlier battles: Route 101 (built, currently the fictional
Dana), Palo Alto library, Toronto, Seattle ferry. The two rivals you did not
get appear as friendly trainers in their labs' home cities.

**Fictional by design:** Mom, townsfolk, route trainers, Team Overfit and
Director Norm. Roles and affiliations of everyone named must be re-checked
before release, since people change jobs.

**Secret post-game boss — Turing.** In a quiet room behind the League. He
asks one question before the fight: "Are you sure you're the human here?"

## 7. Antagonists: Scorewell Labs and Team Overfit (all fictional)

> **Superseded in part.** The villain arc, the climax and the final
> legendary fight are now planned in `docs/SAFETY_ARC.md`: Scorewell Labs
> misaligns a model by accident, and the finale is against that model. Read
> that document first; what follows is the earlier outline.

**Director Norm** runs Scorewell Labs from Menlo Park. Team Overfit believes
the leaderboard is the only truth. They steal held-out test sets and train on
them: creatures with perfect scores that fall apart when anything is
unfamiliar. Those are the HalluciHounds; the one that cornered the professor
on Route 101 was the first leak.

- **Their LLMMON** hit very hard on turn one and get worse every turn the
  fight goes off-script. A switch, an item or a status move confuses them.
- **Beats:** Caltrain Line agents and the Scorewell rail yard (the first dungeon: answer-key
  sheds, Kai's retrained "Hound v1.4", Admin Tally) → Menlo Park campus tour (Norm is charming) →
  theft of the Palo Alto TEST wing (Admin Quota, "one more point") → the Route 237 crate
  patrol → the eval-tuned hound in Mountain View → SFO tarmac (Admin Margin, Head of
  Launch) → sabotaged Wave Tower → Cascade Data Centre.
- **Version numbers count up along the journey (built, Act 1).** Proxy's posters:
  v3, v5, v8, v11 on the Caltrain Line, v11/v12 in Menlo Park, v14 and v16 on El
  Camino, v17 pasted over with v19 in Mountain View, v19 on the Bay crossing and
  at SFO (the end card's "Proxy v19"). The HalluciHounds: Kai's v1.1 and v1.4,
  Bree's v1.3 (on purpose: "one version older than Kai's"), Tally's v2.0; Pia and Rex's v2.9, Quota's v3.0; Dash's v3.1 on
  Route 237; Ren's eval-tuned v3.9 in Mountain View; Juno's v4.0rc and Margin's
  v4.0 at SFO.
- **Who knows what (Act 1).** The agents and admins are sincere: they think a
  higher score is a better model and the safety review really is "after
  launch". Quota knows only that the test set gets Proxy "one more point" by
  Friday; Margin knows only the schedule (10:41). Neither knows that the run
  reschedules itself; Tess (Scorewell's own tester) suspects, and Norm
  believes in it. (Built, FIX-STORY3: nobody reads Proxy's launch plans closely;
  step 14 of v15 is "obtain held-out TEST set", and Quota follows it. At SFO the
  rescheduling is Proxy's agent account using the scheduler permission Norm
  proudly gave it; Margin, Lux, Odie and Nell are all on deadline pressure, not
  malice.)
- **The plan:** train one model on every test set in the world. It tops
  every benchmark and understands nothing. What wakes is **Mode Collapse**.
- **What it teaches:** memorising is not learning; a held-out set only means
  something while it stays held out.

## 8. Creatures

Every LLMMON is a real model, technique or component. Three families:

**Models** (the current roster, plus more). Lines evolve along real size
tiers where a family has them:

- Claude Haiku → Claude Sonnet → Claude Opus
- GPT mini → GPT → GPT (high reasoning)
- Gemini Flash → Gemini Pro
- Gemma, Llama, Mistral, GLM, DeepSeek, Qwen, Kimi, Phi, Command as
  single or two-stage lines
- Historic: ELIZA, GPT-1, GPT-2, BERT, T5

**Components and techniques** (common wild encounters, themed by area):

| Area | Wild LLMMON |
| --- | --- |
| Route 101, SoMa Node | Perceptron, SGD, Sigmoid |
| Caltrain Line, Menlo Park | N-gram, Markov Chain, Softmax |
| Palo Alto | Embedding, Word2Vec, GloVe, Tanh |
| Mountain View | ReLU, BatchNorm, Dropout, Residual |
| Toronto | Momentum, RMSProp, Boltzmann Machine |
| Highway 401, Waterloo | RNN, LSTM, GRU, CNN |
| Seattle | Attention Head, LayerNorm, Positional Encoding, GELU |
| Redmond | BPE, WordPiece, Byte |
| Cascade Data Centre | LoRA, Quantizer, Distiller |

Evolution lines that teach on their own:

- SGD → Momentum → Adam → AdamW
- Sigmoid → Tanh → ReLU → GELU
- Perceptron → MLP → ResNet
- RNN → LSTM → Transformer (needs the Attention Badge)
- BatchNorm → LayerNorm
- N-gram → Word2Vec → Embedding

**Legendaries** (real landmarks of the field):

- **The Three Ancestors:** **Perceptron Mk I** (1958, sleeping under the
  Summit), **LeNet** (the first network that read handwriting; in the
  Ontario snowfields), **AlexNet** (2012, the one that started the boom;
  deep in the Cascade Data Centre).
- **The cover legendary — Transformer.** Appears above Seattle once all
  three Ancestors have been met.
- **Roaming — AlphaGo.** Wanders the map and makes exactly one move nobody
  expects per battle.
- **The corrupted boss — Mode Collapse.** Fought, not caught.
- **The mythical — AGI.** Rumoured in every town, always "about two years
  away". Appears only when the Notebook is complete and the party holds one
  LLMMON from every lab. Nobody in the game agrees on whether it counts.

The fox-kirin on the title screen stays as the game's storyteller figure,
glimpsed on the Summit skyline and met only after the Champion.

## 9. Progression at a glance

| Badge | City | Leader | Level band | Field skill |
| --- | --- | --- | --- | --- |
| 1 Gradient | SoMa Node | Rumelhart | 8–12 | Backprop |
| 2 Likelihood | Menlo Park | Shannon | 15–19 | Sample |
| 3 Embedding | Palo Alto | Bengio | 22–26 | Embed |
| 4 Normal | Mountain View | Ioffe | 28–32 | Normalize |
| 5 Chain | Toronto | Hinton | 34–38 | Chain Rule |
| 6 Wave | Waterloo | van den Oord | 40–44 | Dilate |
| 7 Attention | Seattle | Vaswani | 46–49 | Attend |
| 8 Merge | Redmond | Sennrich | 51–54 | Merge |
| League | The Summit | Radford, Howard, Li, Russell, Karpathy | 60–64 (aces 64, 62, 66, 66; Champion 62–64 and 68, six LLMMON) | — |
| Finale | The Leaderboard | Proxy (four phases) | 63–64 (Proxy 69) | — |

Arrivals (INTEG-S5, the no-grind curve in `progression.test.ts`, one set of bands): Seattle 42–45, the Attention Gym
45–48, Vaswani 46–49, the ferry 47–51, rival 4 48–51, Redmond 50–53, Sennrich 51–54, the Cascade pass 51–54, the data
centre 53–56, Admin Latency 53–57, Admin Margin 54–58, the end of Act 3 55–58. From Seattle on the bench keeps up: Tess
hands over the **Distill Link** (shared EXP: every LLMMON that sat a fight out earns half, all of it while more than
five levels behind the strongest), so the typical team at Vaswani is starter 48 with the bench at 42-43.

Stage 6 (INTEG-S6, the same no-grind curve and one set of bands): the Summit 55–58 (bench ~52), Victory Road's trainers
Lv55–63 in three or four LLMMON with held items (the typical player's first try 85–100%, Odile optional and harder),
the Halfway Hut 57–60, rival 5 59–62 (Grok Heavy 61), the League doors 59–62 (the typical player 60–61, bench 58–59),
the League 59–63, the Champion 61–64 (the typical player 62, bench 60–61), the Leaderboard 62–65 (63–64). The bench
keeps up through the Distill Link, so EXP is spread over six: the curve climbs about five levels from the Summit to the
board, a level or two under the plan's 61–62 at the doors and 63–64 at the Champion. Leader-class fights are gated at
that real party (sensible 70–90% first try): rival 5, the Frontier Four, the Champion; the finale whole-fight first try
with the League's tools and the Probe is 70–85% (without them, near zero).

**Post-game:** leader rematches with full teams, the legendary hunts, AGI,
Turing, and a "Reproduce It" challenge: beat the League with a team caught
only on Route 101.

**Built (CONTENT-S7A).** After the credits (`main_story_done`) the world stays open; your PC at home keeps a checklist
(WHAT IS LEFT). Levels: the typical player starts the post-game at 63-64 (bench 60-61) and grows only from its own fights
to about 67 by the League again and 70 at Turing (progression.test.ts, "the post-game").

- **The Mark I** (behind the 1958 door in Victory Road's old workings): a room about what one perceptron can learn. The
  floor is a 5x5 board of lamps; the machine's dials (W1, W2, BIAS) draw one line between gold and blue. Two rounds by hand,
  one by Rosenblatt's rule (LET IT LEARN), then exclusive or: the decision is to say "no line can do it" (Minsky and
  Papert, 1969); then a trainable middle layer's panel: two lines sort it. (The real Mark I, built 1958-1960, had a middle
  layer too: 400 photocells wired at random to 512 association units, then 8 response units; only the last layer learned.
  The first demonstration, in 1958, ran as a program on an IBM 704.) BUILD 14 "One line" (credit Rosenblatt 1958 /
  Rumelhart+ 1986). Battle: `linear` (it braces the moves inside its one line; a diagonal pair it never can). Lv68,
  catchable. A fictional townswoman, Edda, hints. Rumelhart, Ioffe and Hinton mention it in their rematch lines once met.
- **The Transformer** (the cover legendary): once LeNet, AlexNet and the Mark I are met, the Needle's roof door opens: a
  service stair (a window washer who heals), then the glass floor at the top, where it comes down out of the rain (the
  rain is that room's own; it stops once it is caught). Four heads, in text, battle and sprite. `query_key` is soft
  attention: the heads' queries score every LLMMON of yours, the scores become weights that sum to 100% (bars on the
  panel), its hit lands by the share on yours on the field and the rest spills onto the bench. The first meeting is on
  the glass; later ones ask first ("Step closer?"). Lv68 (the Mark I's level), catchable.
- **AlphaGo** roams nine routes in all three regions, moving after every meeting and every few minutes of play; the PC's
  checklist names its last sighting and the town map marks it. `move_37`: once a battle it plays a stone that looks like a
  mistake and connects two turns later, unless a status move cuts it ("a move it never expected, like Lee Sedol's move
  78"). The Mountain View Go club's board (game 2, move 37; the card: game 4, move 78, the match 4-1) and a fictional
  club member carry the rumour; the lab head's cameo is unchanged. Lv69, catchable.
- **The gym leaders again**, in their gyms (Rumelhart in his garden): six LLMMON each, the gym's own rule, one new line
  each, plus one about the post-game once its place is seen (their own gym's idea only); the Act 1 teams come from each
  leader's own work and add `practised` (no repeating the same attack). **The League again** through the Hall of Fame's
  record machine: the Four and the Champion, rested between members; a lost round resumes at the member you lost to; the
  Champion's ace is the round's peak.
- **Reproduce It**: win that round with a party of three or more caught only on Route 101, no legendaries (catches from
  this build on remember where; the PC says so); a trophy in your room. The PromptDex complete: the professor's diploma.
- **Turing** (the "T" door on the paused board): a quiet study and the imitation game at two teleprinters (five rounds,
  after the sample in the 1950 paper, credited on a card; the paper has one witness, the game splits the answers between
  two). Verse, a slow wrong sum, typos and a straight "no" settle nothing, and "I can't tell" is the sound verdict there;
  two follow-ups do give something to go on, and a pick is judged by its reason (a right guess for a weak reason is luck).
  His lines keep to the paper: the question "too meaningless" to discuss as it stood, the game instead, the 70 per cent
  guess, and "the polite convention that everyone thinks" (else solipsism). His question, asked once, then the peak of
  the game: `imitation`. His team is the field's history, none of it anybody's product (Perceptron, Markov Chain,
  Boltzmann Machine, LSTM, char-rnn; ELIZA the ace, Lv75, above every League ace); disguised as your own LLMMON or as
  textbook parts. A hit chosen on an assumption is the one it expects; a question (a status move, or his Question Card
  once a battle) costs the turn and gives that one away; the first battle spells this out, a rematch does not. "Well
  played. You asked good questions." BUILD 15 "The imitation game". A tribute: only his public work, nothing of his
  private life or death; the study was there before the board was built around it.
- **AGI** (the round door, OPENS IN ABOUT TWO YEARS): it opens when every other Notebook page is found and the team (party
  and box: six slots cannot hold twelve labs) has one LLMMON of every lab (the lab's pedestal gives the other two starters;
  Yilong, in the debate hall, a spare Grok). Three visitors disagree about what it is; you can ask it, sit with it, and
  ask it along (it joins at Lv30, soft and a little out of focus on screen). The door and the PC name the missing pages
  and labs. The philosopher cites Morris et al. ("Emerging AGI"); the plaque notes they set the imitation game aside. No
  battle, no verdict. SAFETY 25 "Nobody agrees".
- **The institute** (the campus lobby's lift): Proxy paused in its sandbox (it answers differently with the Probe and with
  the Lens; neither settles it), Norm's tours, Tess's held-out bench (design a
  three-card test from seen, reworded and new cards; only new ones measure who learned the rule), and the **debate hall**
  (two fictional researchers argue whether we could survive an unaligned superintelligence; three rounds, each side's best
  case, who speaks last alternating, a closing each with Dr. Vale last, no in-game events as evidence, sources on the
  board; you may lean either way or stay unsure; nobody is declared right).
- **The storyteller**: the fox-kirin from the title screen, once, through the Summit's west telescope. Wordless.

## 10. Open decisions

1. **Gym 8's city.** Redmond is a short hop from Seattle. Vancouver or a
   return to San Francisco are the alternatives.
2. **Researcher choices.** Several stops have more than one fair namesake:
   gym 1 (Rumelhart, Werbos or Linnainmaa), gym 4 (Ioffe or Kaiming He),
   League 2 (Howard or Devlin), League 4 (Russell, or an interpretability
   room led by Olah). Swap freely.
3. **Types (decided).** Types are the labs that make the models:
   Anthropic, OpenAI, Google, Zhipu, DeepSeek, Mistral, Moonshot, Cohere,
   one type per model. The chart is a perfectly even web: every lab is
   super effective against exactly two labs and weak to exactly two, with
   a playful in-world reason for each arrow (Notebook text), and the
   starter triangle Anthropic > Zhipu > OpenAI > Anthropic. New labs (Meta,
   xAI, Alibaba, Microsoft) slot in by splitting two existing arrows, so
   nobody else changes. **Classic** is neutral both ways: it is the type of
   basic moves and of the component and historic creatures (Perceptron,
   SGD, Sigmoid, ELIZA...), which therefore win on stats, moves and
   evolution rather than matchups. **Glitch** (HalluciHound, Team Overfit)
   is weak to every lab ("any real lab can fact-check a hallucination") and
   hits Classic hard. Reference: `docs/BATTLE_API.md` §4.
4. **Scope.** A sensible next milestone is gym 1 complete (puzzle, leader,
   badge, Backprop skill), the Caltrain Line, and the first Team Overfit
   encounter.
