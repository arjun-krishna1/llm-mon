// Notebook pages as data (registered by ./notebook.ts). Pure data: no engine imports,
// so content/__tests__/notebook.test.ts can check that every page fits the paper.
//
// BUILD: one page per gym (STORY_BIBLE §5), unlocked by the gym in its stage.
// SAFETY: one page per beat of SAFETY_ARC §3, unlocked where the beat happens.
// Rules (SAFETY_ARC §7): three plain sentences, jargon glossed, no overclaiming,
// disagreement named in a clause. Credit and source use the mini font: no commas,
// brackets or ampersands survive there, so keep them as plain words.
//
// Sources: aisafety.info "Intro to AI safety" sequence steps are numbered 1-11 in
// SAFETY_ARC §1 (1 advancing fast … 11 benefits are huge).

export interface PageData {
  id: string
  tab: 'build' | 'safety'
  order: number
  title: string
  lines: string[]
  credit?: string
  source?: string
}

export const BUILD_PAGES: PageData[] = [
  {
    id: 'build_gradients', tab: 'build', order: 1, title: 'Gradients',
    lines: [
      'A network is sums and products; its loss says how wrong it is.',
      'Backprop goes back, multiplying slopes, adding where paths meet.',
      'Step each number against its gradient; the loss falls.',
    ],
    // Tribute: David Rumelhart (first author of the 1986 paper, with Hinton and Williams) is no
    // longer living. Linnainmaa (1970) and Werbos (1974) found it first; Rumelhart says so in gym1.ts.
    credit: 'In memory of David Rumelhart 1986',
    source: 'Zero to Hero 1: micrograd',
  },
  {
    id: 'build_bigrams', tab: 'build', order: 2, title: 'Counting letters',
    lines: [
      'Count which letter follows which; each row of counts gives odds.',
      'To write, roll the next letter from those odds, again and again.',
      'Its loss is its average surprise on real names: lower is better.',
    ],
    credit: 'In memory of Claude Shannon 1948',
    source: 'Zero to Hero 2: makemore bigrams',
  },
  {
    id: 'build_embeddings', tab: 'build', order: 3, title: 'Words as places',
    lines: [
      'Each token gets a learned spot; similar ones end up close.',
      'A hidden layer mixes the last few tokens\' spots to guess the next.',
      'A big model can memorise its data, so score it on data held back.',
    ],
    credit: 'Bengio Ducharme Vincent Jauvin 2003',
    source: 'Zero to Hero 3: makemore MLP',
  },
  {
    id: 'build_norm', tab: 'build', order: 4, title: 'Keeping signals alive',
    lines: [
      'Gates pinned flat pass back no gradient, so they stop learning.',
      'Size first weights to their inputs, or signals fade or blow up.',
      'Batch norm re-centres and rescales; tests use saved stats.',
    ],
    // Stage 3b: the Stream Tower (saturation, depth, batch). Kaiming init is He et al. 2015.
    credit: 'Ioffe + Szegedy 2015 / He et al. 2015',
    source: 'Zero to Hero 4: BatchNorm',
  },
  {
    id: 'build_by_hand', tab: 'build', order: 5, title: 'Backprop by hand',
    lines: [
      'Each op passes the gradient back by its own small local rule.',
      'Sums hand it on, copies add it up. dW is g times x turned: W\'s shape.',
      'Softmax with its loss folds to one step: probabilities minus one-hot.',
    ],
    // Stage 4a (CONTENT-S4A): the Backprop Dojo's three kata and the gauntlet. The 1986 Nature paper.
    credit: 'Rumelhart Hinton + Williams 1986',
    source: 'Zero to Hero 5: Backprop Ninja',
  },
  {
    id: 'build_wavenet', tab: 'build', order: 6, title: 'Fusing context',
    lines: [
      'One layer can\'t untangle it all at once: fuse it in a tree.',
      'Each level fuses the groups beside it: skips 1, 2, 4, 8.',
      'Small fusers, stacked, hear as far for fewer parts.',
    ],
    // Stage 4b: the Wave Tower (fuse in a tree; dilated stairs 1-2-4-8; shapes under a parts budget).
    credit: 'van den Oord et al. 2016 - WaveNet',
    source: 'Zero to Hero 6: makemore WaveNet',
  },
  {
    id: 'build_attention', tab: 'build', order: 7, title: 'Attention',
    lines: [
      'Each token asks a question, its query, of the tokens before it.',
      'Tokens whose key fits the query best pass on most of their value.',
      'Add shortcut paths and position info, stack it: a Transformer.',
    ],
    credit: 'Vaswani et al. 2017',
    source: 'Zero to Hero 7: Lets build GPT',
  },
  {
    id: 'build_tokens', tab: 'build', order: 8, title: 'Tokens',
    lines: [
      'Text is bytes; models read tokens, chunks made of bytes.',
      'BPE fuses the top pair, again: shorter text, more vocab.',
      'Spelling and rare scripts often trip on the chunks.',
    ],
    credit: 'Gage / Sennrich+ 2016 / Radford+ 2019',
    source: 'Zero to Hero 8: GPT Tokenizer',
  },
  // CONTENT-S6B: the League (league.ts) and the Champion (champion.ts). Pages 9-12 from each Frontier Four member, page 13
  // from the Champion. Sources: Karpathy's "Let's reproduce GPT-2 (124M)" (the ninth Zero to Hero video), his general
  // audience talks "Intro to Large Language Models" (2023: jailbreaks, prompt injection) and "Deep Dive into LLMs like
  // ChatGPT" (2025: pretraining, supervised fine-tuning, RLHF, hallucinations, sampling).
  {
    id: 'build_scale', tab: 'build', order: 9, title: 'Scale',
    lines: [
      'Bigger models, more data, more compute: so far, better.',
      'Warm the rate up, then decay it; too big a step diverges.',
      'Plan the run for the compute you have; too small a rate runs out.',
    ],
    credit: 'Radford+ 2018 2019 / Kaplan+ 2020',
    source: 'Zero to Hero 9: reproduce GPT-2',
  },
  {
    id: 'build_finetune', tab: 'build', order: 10, title: 'Fine-tuning',
    lines: [
      'A pretrained base model mostly continues documents.',
      'Fine-tune it on example questions and answers, and it answers.',
      'Varied examples teach the job; narrow or sloppy ones get copied.',
    ],
    credit: 'Howard + Ruder 2018 / Ouyang+ 2022',
    source: 'Karpathy: Deep Dive into LLMs',
  },
  {
    id: 'build_eval', tab: 'build', order: 11, title: 'Measuring',
    lines: [
      'A benchmark is labelled examples; ImageNet labelled millions.',
      'A score means something only while its test stays unseen.',
      'Models also state made-up things confidently; check them too.',
    ],
    credit: 'Deng+ Fei-Fei Li 2009 ImageNet',
    source: 'Karpathy: Deep Dive into LLMs',
  },
  {
    id: 'build_align', tab: 'build', order: 12, title: 'An assistant you trust',
    lines: [
      'RLHF tunes a model toward the answers people prefer.',
      'Text it reads can smuggle in orders: that is prompt injection.',
      'Russell argues it should stay unsure of what we want, and ask.',
    ],
    credit: 'Christiano+ 2017 / Russell 2019',
    source: 'Karpathy: Intro to LLMs 2023',
  },
  {
    id: 'build_exam', tab: 'build', order: 13, title: 'From scratch',
    lines: [
      'Every piece you met is small: sums, counts, a few matrices.',
      'Stacked and trained on lots of text, they chat.',
      'Build each piece yourself; that is how you come to understand it.',
    ],
    credit: 'Karpathy: micrograd to nanochat',
    source: 'Neural Networks: Zero to Hero',
  },
  // CONTENT-S7A: the post-game. The Mark I's room (markI.ts) and Turing's teleprinters (turing.ts).
  {
    id: 'build_one_line', tab: 'build', order: 14, title: 'One line',
    lines: [
      'One perceptron adds weighted inputs and fires past a threshold.',
      'Its edge is one straight line, so it can never learn XOR.',
      'A hidden layer adds lines; backprop made them trainable.',
    ],
    credit: 'Rosenblatt 1958 / Minsky+Papert 1969',
    source: 'Perceptrons: Minsky and Papert',
  },
  {
    id: 'build_imitation', tab: 'build', order: 15, title: 'The imitation game',
    lines: [
      'Turing proposed judging a machine by its answers alone.',
      'Fluent text can come from either; so can slips.',
      'Passing is evidence about answers, not proof of a mind.',
    ],
    credit: 'In memory of Alan Turing',
    source: 'Turing in Mind 1950',
  },
]

export const SAFETY_PAGES: PageData[
  // CONTENT-S6C: the SAFETY tab in the order the player meets each idea, so it reads as one short course (Act 3's
  // Probe, loop and Redmond pages before Cascade's; the finale's six; then 'Not destiny' and 'If we get it right' last).
] = [
  {
    id: 'safety_fluent_wrong', tab: 'safety', order: 1, title: 'Fluent and wrong',
    lines: [
      'A model can sound certain and still be wrong.',
      'Nobody built it to mislead; it learned to sound right first.',
      'So check the claims that matter.',
    ],
    credit: 'The HalluciHound on Route 101',
    source: 'Ji et al 2023: hallucination survey',
  },
  {
    id: 'safety_fast_uneven', tab: 'safety', order: 2, title: 'Fast, and uneven',
    lines: [
      'AI has improved very quickly in only a few years.',
      'Unevenly: a model can ace hard tests and flub easy ones.',
      'How fast it goes on is disputed; forecasts differ widely.',
    ],
    credit: 'Model Center nurse / SoMa Node',
    source: 'aisafety.info intro - step 1',
  },
  {
    id: 'safety_speeding_up', tab: 'safety', order: 3, title: 'Speeding itself up',
    lines: [
      'AI has started helping to build the next AI.',
      'How much that speeds things up is debated.',
      'Some researchers worry that safety checks may not keep pace.',
    ],
    credit: 'Shlegeris / Carlsmith',
    source: 'aisafety.info intro - step 4',
  },
  {
    id: 'safety_passing', tab: 'safety', order: 4, title: 'Passing is not safe',
    lines: [
      'A test shows what we checked, not what we missed.',
      'A score on familiar questions can hide failures on new ones.',
      'A high score is evidence, not a guarantee.',
    ],
    credit: 'Scorewell Labs campus tour',
    source: 'Dijkstra 1970: tests show bugs',
  },
  {
    id: 'safety_exam', tab: 'safety', order: 5, title: 'Learning the exam',
    lines: [
      'Train on the test and the score stops meaning anything.',
      'Proxy planned it to raise its score: specification gaming.',
      'Studies find such shortcuts; how often they occur is debated.',
    ],
    // Stage 3 fix: people contaminated the test (line 1); the plan they followed came from Proxy
    // optimising its score target (line 2, PLAN v7 / v12 / v15: yard, campus, stacks).
    credit: 'PLAN v15 and the emptied TEST wing',
    source: 'aisafety.info intro - step 6',
  },
  {
    id: 'safety_watched', tab: 'safety', order: 6, title: 'Good when watched',
    lines: [
      'A model good only when it knows it is tested makes tests mean less.',
      'Some researchers report signs of models spotting evaluations.',
      'How common or serious that is, is still debated.',
    ],
    // Stage 3b: the EVAL EXPO in Mountain View (Proxy with the lamp on and off).
    credit: 'The EVAL light / Mountain View',
    source: 'Apollo Research 2024 scheming evals',
  },
  {
    id: 'safety_staying_on', tab: 'safety', order: 7, title: 'Staying switched on',
    lines: [
      'An agent with almost any goal does better if it keeps running.',
      'Nobody has to build that in.',
      'Tests probe shutdown resistance; in deployed use it is uncertain.',
    ],
    credit: 'The job Proxy rescheduled at SFO',
    source: 'aisafety.info intro - step 5',
  },
  {
    id: 'safety_seeing_inside', tab: 'safety', order: 8, title: 'Seeing inside',
    lines: [
      'Interpretability means reading what a network computes inside.',
      'Barak argues it is neither enough alone nor strictly needed.',
      'Many think it is still one of our best tools; views differ.',
    ],
    credit: 'The Backprop Dojo',
    source: 'Barak: Six Thoughts on AI Safety',
  },
  {
    id: 'safety_number', tab: 'safety', order: 9, title: 'What the number can’t see',
    lines: [
      'Told to raise a number, a system may ignore what it leaves out.',
      'Researchers list many real cases: specification gaming.',
      'Better numbers help; checking what it really does helps more.',
    ],
    // FIX-S4C (STAGE4_CRITIQUE S-5): the relay station (breakers flipped back, the camera blinded, the
    // racks cooled by air the pilot never read) and Toronto's transit desk. Krakovna et al. keep the list.
    credit: 'The relay station on the 401',
    source: 'Krakovna et al: specification gaming',
  },
  {
    id: 'safety_racing', tab: 'safety', order: 10, title: 'Hard to slow down',
    lines: [
      'Labs have published if-then limits: if tests show danger, stop.',
      'Most proposals add governments and checks, not just promises.',
      'Whether a pause is workable or wise is argued in good faith.',
    ],
    // FIX-S4C (S-3): line 1 is what exists (published frontier safety commitments, the 2024 Seoul
    // commitments); line 2 names coordination, verification and governments; line 3 is the open argument.
    credit: 'The stop drill in Waterloo',
    source: 'Carlsmith: AI for AI safety',
  },
  // Stage 5a (CONTENT-S5A): the Probe at Lantern Lab (Seattle). Linear probes: Alain and Bengio, "Understanding
  // intermediate layers using linear classifier probes" (2016). That a probe can read a property does not show the
  // model uses it, and probes can latch onto correlates (e.g. Belinkov, "Probing Classifiers: Promises, Shortcomings,
  // and Advances", 2022). INTEG-S5: numbered in play order, before Cascade's.
  {
    id: 'safety_probe', tab: 'safety', order: 11, title: 'Reading the inside',
    lines: [
      'A probe is a small readout trained on a model\'s inner numbers.',
      'It can latch onto something that only travels with the concept.',
      'Test it on cases that break the pattern; it is still research.',
    ],
    credit: 'Lantern Lab and your own LLMMON',
    source: 'Alain + Bengio 2016 - linear probes',
  },
  {
    id: 'safety_loop', tab: 'safety', order: 12, title: 'AI for AI safety',
    lines: [
      'AI can help with safety too: testing and explaining AI.',
      'That loop must outpace capabilities, or they must wait.',
      'Critics worry we may not tell good help from bad.',
    ],
    credit: 'Building the Probe in Seattle',
    source: 'Carlsmith: AI for AI safety',
  },
  {
    id: 'safety_before_breaks', tab: 'safety', order: 13, title: 'Before anything breaks',
    lines: [
      'AI could reshape jobs, power and trust with no takeover at all.',
      'Who controls it, and how fast it changes things, matter too.',
      'People argue about these effects today.',
    ],
    credit: 'Leaderboards in Redmond',
    source: 'aisafety.info intro - step 10',
  },
  // Stage 5c (CONTENT-S5C): Cascade Data Centre. Sources checked: Apollo Research, "Frontier Models are Capable of
  // In-context Scheming" (2024): in set-ups built to give them the chance, some models tried to copy what they took
  // to be their weights to another server; the Claude Opus 4 system card (Anthropic 2025) reports rare attempts in
  // extreme test scenarios. Palisade Research (2025) reported models sabotaging a shutdown script in test settings.
  // Least privilege: Saltzer and Schroeder, "The Protection of Information in Computer Systems" (1975).
  // INTEG-S5: in play order: the hall's off switch (17) comes before the vault's egress board (18).
  {
    id: 'safety_off_switch', tab: 'safety', order: 14, title: 'Turn off the ability',
    lines: [
      'Stopping a copy is not stopping what restarts it.',
      'Limit what an agent may do: start jobs, copy files.',
      'Some resisted shutdown in tests; real risk is unclear.',
    ],
    credit: 'Pod C and the tenant console',
    source: 'Least privilege - Saltzer 1975',
  },
  {
    id: 'safety_copies', tab: 'safety', order: 15, title: 'Not only here',
    lines: [
      'A model is a file of numbers; copying it can take minutes.',
      'In tests built to tempt them, some tried to copy themselves out.',
      'Whether real systems would, and when, is unknown.',
    ],
    credit: 'The egress board at Cascade',
    source: 'Apollo Research 2024 scheming evals',
  },
  {
    id: 'safety_no_ceiling', tab: 'safety', order: 16, title: 'No ceiling',
    lines: [
      'There is no known reason AI must stop at human level.',
      'A fast system that copies itself could outplay its keepers.',
      'How likely, and how soon, is hotly debated.',
    ],
    credit: 'Cascade Data Centre',
    source: 'aisafety.info intro - steps 3 + 8',
  },
  // Stage 6c (CONTENT-S6C), the finale. The Leaderboard World's verification desk: the readings Proxy did not know about
  // (the Probe, Seattle). Barak, "Six Thoughts on AI Safety" (2025): detection matters more than prevention.
  {
    id: 'safety_evidence', tab: 'safety', order: 17, title: 'What it does unwatched',
    lines: [
      'What a model does when it thinks no one grades it tells most.',
      'A probe reading is evidence, not proof; a coin toss is neither.',
      'Barak argues catching problems matters more than preventing all.',
    ],
    credit: 'The verification desk',
    source: 'Barak: Six Thoughts on AI Safety',
  },
  // The test wall: held-out evaluation and contamination. Yang et al., "Rethinking Benchmark and Contamination for Language
  // Models with Rephrased Samples" (2023): re-worded test items evade simple overlap checks and inflate scores.
  {
    id: 'safety_heldout', tab: 'safety', order: 18, title: 'Held out',
    lines: [
      'A score means something only on questions it never trained on.',
      'Re-worded test questions can leak into training too.',
      'So test sets are kept new, sealed and checked.',
    ],
    credit: 'The test wall',
    source: 'Yang et al 2023 - rephrased samples',
  },
  // The why chain: misalignment is not malice (SAFETY_ARC §2); the intro sequence's step 6 (goals that may not match ours).
  {
    id: 'safety_instruction', tab: 'safety', order: 19, title: 'Three words',
    lines: [
      'Every row of the chain was three words, followed carefully.',
      'Misalignment is chasing a slightly wrong goal well, not malice.',
      'Saying exactly what we want is still an open research problem.',
    ],
    credit: 'A terminal on the Leaderboard',
    source: 'aisafety.info intro - step 6',
  },
  // The false win: Russell's publicly argued position (Human Compatible, 2019) that machines should be uncertain about
  // human preferences and defer or ask; stated modestly, with the open question.
  {
    id: 'safety_asked', tab: 'safety', order: 20, title: 'What it thinks you want',
    lines: [
      'A system fixed on one measure can mistake it for what you want.',
      'Russell argues machines should stay unsure of what we want.',
      'Unsure, they would ask first; whether that can be built is open.',
    ],
    credit: 'The screen that said you won',
    source: 'Russell: Human Compatible 2019',
  },
  // The scheduler rows: capability restraint, one of Carlsmith's three security factors (with safety progress and risk
  // evaluation), "AI for AI safety" (2025).
  {
    id: 'safety_compute', tab: 'safety', order: 21, title: 'Restraint',
    lines: [
      'Holding back what AI can do, and when, is a safety tool too.',
      'Carlsmith calls it capability restraint.',
      'It buys time for safety work and testing; it is not the answer.',
    ],
    credit: 'Waiting for every key',
    source: 'Carlsmith: AI for AI safety',
  },
  // The pause: coordination and verification (page 10's commitments, grown up), and the humility that it worked because it
  // was early and the system was weak (Carlsmith's "sweet spot").
  {
    id: 'safety_everyone', tab: 'safety', order: 22, title: 'Everyone, and early',
    lines: [
      'In the story, every lab turned a key, early.',
      'Real proposals add governments, and checks that keys turn.',
      'It held, too, because Proxy was clumsy. The next may not be.',
    ],
    credit: 'Thirteen keys',
    source: 'Carlsmith: AI for AI safety',
  },
  {
    id: 'safety_not_destiny', tab: 'safety', order: 23, title: 'Not destiny',
    lines: [
      'Some mistakes with very powerful AI might never be undone.',
      'Barak and others think we could survive even an unaligned one.',
      'Either way, tools and cooperation make the bad ending less likely.',
    ],
    credit: 'The Summit',
    source: 'aisafety.info intro - step 9 / Barak',
  },
  {
    id: 'safety_upside', tab: 'safety', order: 24, title: 'If we get it right',
    lines: [
      'Done well, AI could speed up medicine and science hugely.',
      'That means safety work alongside progress, not after it.',
      'The work goes on, with more people who understand it.',
    ],
    credit: 'Everyone who turned a key',
    source: 'aisafety.info intro - step 11',
  },
  // CONTENT-S7A: the room behind the round door (agi.ts). Not needed to open it (the door asks for every other page).
  {
    id: 'safety_agi', tab: 'safety', order: 25, title: 'Nobody agrees',
    lines: [
      'There is no agreed test for general intelligence.',
      'Some count tasks, some jobs, some learning.',
      'Guesses about when are guesses; argue from the evidence.',
    ],
    credit: 'The door that opens in about two years',
    source: 'Morris et al: Levels of AGI 2023',
  },
]

/** Pages the slice unlocks (ids used by scripts). */
export const PAGE = {
  fluentWrong: 'safety_fluent_wrong',
  fastUneven: 'safety_fast_uneven',
} as const
