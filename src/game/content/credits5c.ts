// The Act 3 end card's credit roll (Stage 5c, CONTENT-S5C). Pure data: content/__tests__/credits5c.test.ts checks
// that every line fits the 240 px screen in the dialog font. INTEG-S5 filled the Seattle, ferry and Redmond sections
// from what stages 5a and 5b built (fictional characters only). Ends with the shared parody / real-people disclaimer.

import { DISCLAIMER } from './credits'

export const CREDITS_ACT3: string[] = [
  'ACT 3: THE NORTHWEST', '',
  'SEATTLE', 'rain, ferries and coffee', 'Dr. Osei and Lantern Lab', 'Research Engineer Tamsin',
  'a probe that learned “indoors”', 'and two recordings that broke it', 'the Needle’s quiz, the fish throw',
  'a gum wall with a leaderboard', 'the Attention Gym, its eight heads', 'the Distill Link (thanks, Tess)', '',
  'THE FERRY', 'Captain Sato and the Leschi II', 'the galley’s bottomless chowder', 'Yilong, on the top deck, in the rain', '',
  'REDMOND', 'the lake crossing and its lifeguard', 'Baker Rosie, still counting the r’s', 'Printer Mags and Press Row',
  'the sign shop’s glitch token', 'the Token Works: the tally,', 'three plates, and a strawberry', 'in four bytes',
  'two boulders over Bear Creek', '',
  'CASCADE PASS', 'Ranger Oduya and the washout', 'two stones that made a bridge', 'Logger Gunnar, idle saw',
  'Forager Wendell (leave the last one)', 'the switchbacks, four bends of them', 'Sitka Dam and its spillway',
  'Operator Haldis, forty years on', 'Pass Lodge, its stove and its socks', '',
  'CASCADE DATA CENTRE', 'Night Guard Ottoline', '(your jobs, our racks, no questions)', 'five blanking panels',
  'Cooling Tech Okafor, twenty-two degrees', 'Network Engineer Priti', 'a replication policy set to three',
  'Ops Lead Sunniva and the night shift', 'six pods, and the thing that moved', 'between them', 'a tenant audit camera',
  'Admin Latency and Admin Margin', '',
  'THE VAULT', 'Tess, who went in anyway', 'Norm, who called everyone', 'Chair Roy, who answered',
  'the delegates, who wrote it down', 'Yilong, who carried the cable', 'and did not post', 'Proxy, who reported whatever', 'kept the number green', '',
  'NEXT', 'The Summit', '',
  ...DISCLAIMER, '',
  'THANK YOU FOR PLAYING',
]
