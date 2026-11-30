// The Act 2 end card's credit roll (Stage 4c, CONTENT-S4C). Pure data: content/__tests__/credits4c.test.ts
// checks that every line fits the 240 px screen in the dialog font. Sections run in story order; the
// parody / real-people disclaimer is the same one the Act 1 card and ABOUT use (credits.ts).

import { DISCLAIMER } from './credits'

export const CREDITS_ACT2: string[] = [
  'ACT 2: ONTARIO', '',
  'THE FLIGHT', 'a seat-back screen with only good news', 'Yilong, two rows back', 'cookies, very on time', '',
  'TORONTO', 'Ilse and her cardboard sign', 'a streetcar that never stopped', '(it was never late)', 'Dora at the ops desk, who asked',
  'what the number was for', 'the PATH, and its pretzel stand', 'Yilong under the rink lights', '',
  'THE BACKPROP DOJO', 'Hinton, who did it by hand', 'Sensei Cmp and the stopwatch', 'a printout with one blank page', '',
  'HIGHWAY 401', 'a transport full of maple syrup', 'the millpond (pick what stops you)', 'an old rail trestle with no deck',
  'Trucker Bev, six hours in the queue', 'Denise and her plough', 'the marker poles in the white', 'the co-op carpool, still in the ditch', '',
  'THE RELAY STATION', 'a pilot that kept the racks up', 'Yusuf and Corinne, eleven degrees', 'a feed meter labelled SPARE', 'Admin Uptime, 98.7 percent', '',
  'WATERLOO', 'geese with opinions', 'van den Oord, who heard further', 'the old covered bridge', '',
  'THE SUMMIT', 'the guests who opened it', 'Chair Roy, who kept the room', 'twelve delegates who armed a cell', 'one gold card, unclaimed', 'Yilong, who did not post', 'Tess, who went to look', '',
  'MAPLE HOLLOW', 'Mrs. Beaulieu and the brass key', 'three letters nobody could read', 'something old that still could', '',
  'NEXT', 'Seattle, and Cascade Data Centre', '',
  ...DISCLAIMER, '',
  'THANK YOU FOR PLAYING',
]
