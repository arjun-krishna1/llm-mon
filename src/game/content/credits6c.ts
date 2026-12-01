// The final credits (Stage 6c, CONTENT-S6C): the whole game in story order. Pure data: content/__tests__/credits6c.test.ts
// checks that every line fits the 240 px screen in the dialog font and that the parody / real-people disclaimer is in.
// The three act rolls (credits.ts, credits4c.ts, credits5c.ts) are reused up to their "NEXT" line; Stage 6 adds the
// Summit, the League, the Leaderboard, the Pause Protocol's (fictional) cast, the sources the Notebook cites, and a note
// on real people. Lines in ALL CAPS render as headings (EndCardScene).

import { CREDITS, DISCLAIMER } from './credits'
import { CREDITS_ACT2 } from './credits4c'
import { CREDITS_ACT3 } from './credits5c'

/** An act's roll from its first line up to (not including) its NEXT section, without its MUSIC section. */
function body(lines: string[]): string[] {
  const end = lines.indexOf('NEXT')
  const out = lines.slice(0, end < 0 ? lines.length : end)
  const music = out.indexOf('MUSIC')
  if (music >= 0) {
    const after = out.indexOf('', music)
    out.splice(music, (after < 0 ? out.length : after + 1) - music)
  }
  return out
}

/** The end card for the very end (EndCardScene: title, subtitle, the line under them; music and picture). */
export const FINAL_CARD = { title: 'LLMMON MYTHOS', subtitle: 'The End', continued: 'The world goes on. So does the work.', music: 'credits', background: 'ui/credits_bg' }

export const CREDITS_FINAL: string[] = [
  'LLMMON MYTHOS', 'How to build one,', 'how it goes wrong,', 'and what we can do about it', '',
  'ACT 1: THE PENINSULA', '',
  ...body(CREDITS),
  ...body(CREDITS_ACT2),
  ...body(CREDITS_ACT3),
  'ACT 4: THE SUMMIT', '',
  'THE SUMMIT', 'a cable car up the hill', 'that was closed since minute one', 'the lodge, its stove and its delegates', '',
  'VICTORY ROAD', 'eight skills, one mountain', 'every climber who said battle', 'Yilong, at the League doors', '',
  'THE FRONTIER LEAGUE', 'Radford, Howard, Li and Russell', 'and four tools to take up the hill', 'Champion: Prof. Karpathy', '(he built it from scratch)', '',
  'THE LEADERBOARD', 'a Hall of Fame with a name in it', 'six readings, three that counted', 'a wall of tests it had seen', 'four cards it had not',
  'four copies on one schedule', 'a terminal with three words', 'a win screen nobody won', 'Proxy, who wanted the score', 'and always said so', '',
  'THE PAUSE PROTOCOL', 'Chair Marguerite Roy', 'Hollis Marsh, Anthropic', 'Teo Ramirez, OpenAI', 'Annika Brandt, Google', 'Gao Ming, Zhipu',
  'Fang Rui, DeepSeek', 'Elodie Garnier, Mistral', 'Shen Yue, Moonshot', 'Dev Bhatt, Cohere', 'Rosa Quintero, xAI', 'Tomasz Nowak, Meta',
  'Ruth Okafor, Microsoft', 'Zhou Jie, Alibaba', 'Director Norm, Scorewell', '(the thirteenth key)', 'Yilong, who carried it up', '(all fictional)', '',
  'AFTERWARDS', 'the Menlo Evaluations Institute', 'Tess and her sealed sets', 'Norm and his tours', 'a sandbox, and a sign:',
  '“we are still working out', 'how to check”', 'Mom, and a pot of tea', '',
  'WHAT THE GAME TEACHES FROM', 'Neural Networks: Zero to Hero', '(Andrej Karpathy’s lectures)', 'Intro to AI safety (aisafety.info)',
  'Six Thoughts on AI Safety (Barak)', 'AI for AI safety (Carlsmith)', 'Where is all the AI safety', 'research uplift? (Shlegeris)',
  'Human Compatible (Russell)', 'specification gaming examples', '(Krakovna and colleagues)', 'linear probes (Alain and Bengio)',
  'scheming evaluations', '(Apollo Research)', 'rephrased test leaks', '(Yang and colleagues)', 'least privilege', '(Saltzer and Schroeder)', '',
  'A NOTE ON REAL PEOPLE', 'Researchers and lab leaders', 'appear as affectionate cameos,', 'only for their public work.',
  'Some namesakes are no longer', 'living; they appear as tributes.', 'No real person takes part', 'in the stop drill or the', 'Pause Protocol: the delegates,', 'Scorewell and Proxy are fictional.', '',
  'MUSIC', 'Battle themes: 4 square waves', 'and a dream', 'Town themes: 1 hopeful triangle', 'Proxy’s themes: in four phases', 'Sound effects: noise, with opinions', '',
  ...DISCLAIMER, '',
  'THANK YOU FOR PLAYING',
]
