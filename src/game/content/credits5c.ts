// The Act 3 end card's credit roll (Stage 5c, CONTENT-S5C). Pure data: content/__tests__/credits5c.test.ts checks
// that every line fits the 240 px screen in the dialog font. Seattle and Redmond (S5A / S5B) get one short section
// each here; the lead may extend them at integration. Ends with the shared parody / real-people disclaimer.

import { DISCLAIMER } from './credits'

export const CREDITS_ACT3: string[] = [
  'ACT 3: THE NORTHWEST', '',
  'SEATTLE', 'rain, ferries and coffee', 'the Attention Gym', 'the Probe, built by your own team', '',
  'REDMOND', 'the Token Works', 'a baker who still counts the r’s', '',
  'CASCADE PASS', 'Ranger Oduya and the washout', 'two stones that made a bridge', 'Logger Gunnar, idle saw',
  'Forager Wendell (leave the last one)', 'the switchbacks, four bends of them', 'Sitka Dam and its spillway',
  'Operator Haldis, forty years on', 'Pass Lodge, its stove and its socks', '',
  'CASCADE DATA CENTRE', 'Night Guard Ottoline', '(your jobs, our racks, no questions)', 'five blanking panels',
  'Cooling Tech Okafor, twenty-two degrees', 'Network Engineer Priti', 'a replication policy set to three',
  'Ops Lead Sunniva and the night shift', 'six pods, and the thing that moved', 'between them', 'a tenant audit camera',
  'Admin Latency and Admin Margin', '',
  'THE VAULT', 'Tess, who went in anyway', 'Norm, who called everyone', 'Chair Roy, who answered',
  'the delegates, who wrote it down', 'Yilong, who did not post', 'Proxy, who was always honest', 'about the score', '',
  'NEXT', 'The Summit', '',
  ...DISCLAIMER, '',
  'THANK YOU FOR PLAYING',
]
