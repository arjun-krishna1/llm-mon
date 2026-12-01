"""Hair and hat templates for folk.py (construction standard v2).

Rows: the first row is r=-1 (one above the head top T), then r0 .. r9; 16
absolute columns. Head skin: front r0 x5..10, r1 x3..12, r2..7 x2..13, r8 x3..12,
r9 x4..11; side (facing left) r0 x5..10, r1 x3..12, r2..7 x2..12, nose x1 r6,
eye x3 r6..7, ear x8..9 r6..7. Front eyes at x5 / x10 on r6..7: never cover them.
  h mid  H shadow  j light  o hair outline tone   s S t skin (re-expose)
  a A b  accessory-1 (hats)   x X y accessory-2    w white   - erase   . keep
Light comes from the top-left: j on the upper-left of the mass, H down the right.
Every style is its own silhouette: volume, parting and length all differ.
"""
from folk import HAIR, _tpl


def style(name, down, up, left):
    HAIR[name] = {'down': _tpl(down), 'up': _tpl(up), 'left': _tpl(left)}


# ---- short and cropped ------------------------------------------------------
style('messy',  # the player: dark, three tufts, side fringe falling over the brow
'''
|.....h...hh.....
|...hhjhhhhhhh...
|..hjjhhhhhhhhh..
|.hjjhhhhhhhhhHh.
|.hjhhhhhhhhhhHH.
|.hhhhhhhhhhhhhH.
|.hhHh.hhHhhh.hH.
|.hH..........HH.
|..H..........H..
''', '''
|.....h...hh.....
|...hhjhhhhhhh...
|..hjjhhhhhhhhh..
|.hjjhhhhhhhhhHh.
|.hjhhhhhhhhhhHH.
|.hhhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hHhhhhhhhhhHHH.
|..hHhHhhHhhHHH..
|...H.HH..HH.H...
''', '''
|.......h..hh....
|....hhjhhhhhh...
|...hjjhhhhhhhh..
|..hjjhhhhhhhhhh.
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|..h.hh.hhhhhhhH.
|.......hh.hhhhH.
|........h.hhhHH.
|..........hhhH..
|..........HHH...
''')

style('short',  # cropped, squared temples
'''
|................
|....hhhhhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hH........HH..
''', '''
|................
|....hhhhhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|................
|....hhhhhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|...h....hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('crew',  # very short, high hairline, shows the ears
'''
|................
|.....hhhhhh.....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..hhh.hhhh.hhH..
''', '''
|................
|.....hhhhhh.....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|...HhhhhhhhHH...
''', '''
|................
|.....hhhhhh.....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|...hhhhhhhhhhH..
|........hhhhHH..
|..........HHH...
''')

style('neat',  # side parting on the left, combed flat, tidy sideburns
'''
|................
|....hhhhhhhh....
|...hhhojjjjhh...
|..hhhojhhhhhhH..
|..hhojhhhhhhhH..
|..hhhhhhhhhhhH..
|..hh.......hHH..
|..h..........H..
''', '''
|................
|....hhhhhhhh....
|...hhhojjjhhh...
|..hhhojhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|................
|....hhhhhhhh....
|...hjjjjhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|...hh...hhhhhH..
|........hhhhHH..
|.........hhHH...
''')

style('swept',  # combed up and back off a high forehead, fuller at the crown
'''
|....h.hhh.h.....
|...hhjhhhhhhh...
|..hjjjhhhhhhhh..
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hHh......hHH..
|..h..........H..
''', '''
|....h.hhh.h.....
|...hhjhhhhhhh...
|..hjjjhhhhhhhh..
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|..hHhhhhhhhhHH..
|...HHhHHhHHHH...
''', '''
|.......hh.h.....
|....hhjhhhhhh...
|...hjjhhhhhhhhh.
|..hjjhhhhhhhhhH.
|....hhhhhhhhhhH.
|.......hhhhhhhH.
|........hhhhhHH.
|.........hhhhH..
|.........hHHH...
''')

style('quiff',  # a tall front quiff, short sides (rival-type silhouette)
'''
|...hhhjh........
|..hjjjhhhhh.....
|..hjhhhhhhhhh...
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|..hH.hh....hHH..
|..h..........H..
''', '''
|...hhhhh........
|..hjjhhhhhh.....
|..hjhhhhhhhhh...
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|.hhjjh..........
|.hjjhhhhhhh.....
|..hhhhhhhhhhh...
|..hhhhhhhhhhhH..
|...hhhhhhhhhhH..
|...hhhhhhhhhhH..
|....h...hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('curly',  # curly crop: scalloped outline, smooth clustered shading inside
'''
|....hh.hh.hh....
|...hjjhhhhhhh...
|..hjjjhhhhhhhh..
|.hhjjhhhhhhhhHh.
|.hjjhhhhhhhhHHH.
|.hhhhhhhhhhhhHH.
|.hhHhhHhhHhhHHH.
|.hh..........HH.
|..H..........H..
''', '''
|....hh.hh.hh....
|...hjjhhhhhhh...
|..hjjjhhhhhhhh..
|.hhjjhhhhhhhhHh.
|.hjjhhhhhhhhHHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhHHH.
|.hhhhhhhhhhhHHH.
|.hHhhhhhhhhHHHH.
|..HhHHhHHhHHHH..
''', '''
|.....hh.hh.hh...
|....hjjhhhhhhh..
|...hjjjhhhhhhhh.
|..hhjjhhhhhhhhH.
|.hhjhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|..hh.hHhhhhhhHH.
|.......hhhhhHHH.
|........hhhhHH..
|.........HhHH...
''')

style('afro',  # big round natural hair, a pixel past the head each side
'''
|....hhhhhhhh....
|..hhhjjhhhhhhh..
|.hhjjhhhhhhhhhH.
|.hjjhhhhhhhhhhH.
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhh........hHH.
|.hH..........HH.
|..H..........H..
''', '''
|....hhhhhhhh....
|..hhhjjhhhhhhh..
|.hhjjhhhhhhhhhH.
|.hjjhhhhhhhhhhH.
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|.....hhhhhhh....
|...hhjjhhhhhhh..
|..hjjhhhhhhhhhH.
|.hjjhhhhhhhhhhH.
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|..hh.hhhhhhhhHH.
|......hhhhhhhHH.
|.......hhhhhhH..
|........hhhhHH..
|.........HHHH...
''')

style('buzz',  # clipped close to the skull: a thin dark cap
'''
|................
|.....hhhhhh.....
|...hhjhhhhhhh...
|..hjhhhhhhhhhH..
|..H..........H..
''', '''
|................
|.....hhhhhh.....
|...hhjhhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|................
|.....hhhhhh.....
|...hhjhhhhhhh...
|..hjhhhhhhhhhH..
|...H....hhhhhH..
|.........hhhHH..
''')

style('balding',  # bare crown, hair round the sides and back
'''
|................
|.....ssssss.....
|...sttsssssS....
|..stssssssssS...
|..hHsssssssShH..
|..hhh......hhH..
|..hH........HH..
|..h..........H..
''', '''
|................
|.....ssssss.....
|...sttsssssS....
|..stsssssssSS...
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|................
|.....ssssss.....
|...sttsssssS....
|..stsssssssSS...
|..sssssshhhhhH..
|.......hhhhhhH..
|........hhhhHH..
|.........hhhHH..
|..........HHH...
''')

style('elder',  # mostly bald on top, white tufts above the ears
'''
|................
|.....ssssss.....
|...sttsssssS....
|..stssssssssS...
|..ssssssssssS...
|.hhs........Shh.
|.hHh........hHH.
|..H..........H..
''', '''
|................
|.....ssssss.....
|...sttsssssS....
|..stsssssssSS...
|..sssssssssSS...
|.hhhhhhhhhhhhhh.
|.hhhhhhhhhhhhHH.
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|................
|.....ssssss.....
|...sttsssssS....
|..stsssssssSS...
|..sssssssssSS...
|........hhhhhhh.
|........hhhhhHH.
|.........hhhHH..
|..........HHH...
''')

style('bald',  # clean shaven head with a highlight
'''
|................
|.....ssssss.....
|...sttsssssS....
|..stssssssssS...
|..ssssssssssS...
''', '''
|................
|.....ssssss.....
|...sttsssssS....
|..stsssssssSS...
|..sssssssssSS...
|..sssssssssSS...
''', '''
|................
|.....ssssss.....
|...sttsssssS....
|..stsssssssSS...
|..sssssssssSS...
''')

style('spiky',  # big anime spikes (trainers, ninja student)
'''
|..h.h..hh..h.h..
|..hhjhhhhhhhhh..
|.hjjhhhhhhhhhhh.
|.hjhhhhhhhhhhhH.
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|.hHh.hh.hh.h.HH.
|.H...........H..
''', '''
|..h.h..hh..h.h..
|..hhjhhhhhhhhh..
|.hjjhhhhhhhhhhh.
|.hjhhhhhhhhhhhH.
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hHhhhhhhhhhhHH.
|.H.hHhhHHhHHH.H.
''', '''
|....h..hh..h....
|...hhjhhhhhhhh..
|..hjjhhhhhhhhhh.
|.hhjhhhhhhhhhhHh
|.hjhhhhhhhhhhhHh
|.hhhhhhhhhhhhhH.
|..hh.h.hhhhhhHH.
|.......hhhhhhhHh
|........hhhhhH..
|..........hHH...
''')

# ---- medium and long --------------------------------------------------------
style('founder',  # floppy, longer on top, swept to one side over the brow
'''
|................
|....hhhhhhhh....
|...hjjjhhhhhh...
|..hjjhhhhhhhhH..
|.hjhhhhhhhhhhH..
|.hhhhhhhhhhhhHH.
|.hhhhhhH....hHH.
|.hH.........hH..
|..h..........H..
''', '''
|................
|....hhhhhhhh....
|...hjjjhhhhhh...
|..hjjhhhhhhhhH..
|.hjhhhhhhhhhhH..
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|..HhhhhhhhhhHH..
|...HHhHHHhHHH...
''', '''
|................
|....hhhhhhhh....
|...hjjjhhhhhh...
|..hjjhhhhhhhhH..
|.hhhhhhhhhhhhH..
|.hhhhhhhhhhhhHH.
|..hhhh..hhhhhHH.
|........hhhhhHH.
|.........hhhhH..
|..........HHH...
''')

style('wavy',  # thick wavy mane, ears covered, ends flick out at the jaw
'''
|................
|....hhhhhhhh....
|..hhjjjhhhhhhh..
|.hjjhhhhjjhhhhH.
|.hjhhhhjhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhHh......hhHH.
|.hhh........hHH.
|.hH..........HH.
|.h............H.
''', '''
|................
|....hhhhhhhh....
|..hhjjjhhhhhhh..
|.hjjhhhhjjhhhhH.
|.hjhhhhjhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhjjhhhhjjhhHH.
|.hjhhhhhjhhhhHH.
|.hhhhhhhhhhhhHH.
|.hHhhhHHhhhHhHH.
|.h.HHH..HHHH..H.
''', '''
|................
|....hhhhhhhh....
|..hhjjjhhhhhhh..
|.hjjhhhhjjhhhhH.
|.hjhhhhjhhhhhHH.
|.hhhhhhhhhhhhHH.
|..hhh..hjjhhhHH.
|.......jhhhhhHH.
|.......hhhhhhHH.
|........hhhhhH..
|.........HHhHHh.
''')

style('bob',  # chin-length bob, straight fringe
'''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|.hhh........hHH.
|.hh..........HH.
|.hh..........HH.
|.hH..........HH.
|..H..........H..
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hHhhhhhhhhhHHH.
|..HHHHHHHHHHHH..
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|..hh..hhhhhhhHH.
|......hhhhhhhHH.
|......hhhhhhhHH.
|......hhhhhhHHH.
|.......HHHHHHH..
''')

style('bob_long',  # shoulder length, soft side part, ends turn in
'''
|................
|....hhhhhhhh....
|...hhhjjjhhhh...
|..hhjjhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|.hhhhH......hHH.
|.hhh.........HH.
|.hh..........HH.
|.hh..........HH.
|.hH..........HH.
''', '''
|................
|....hhhhhhhh....
|...hhhjjjhhhh...
|..hhjjhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hHhhhhhhhhhHHH.
''', '''
|................
|....hhhhhhhh....
|...hhhjjjhhhh...
|..hhjjhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|..hhhh.hhhhhhHH.
|.......hhhhhhHH.
|.......hhhhhhHH.
|.......hhhhhhHH.
|.......hhhhhHHH.
''')

style('long',  # long and straight past the shoulders, centre parting
'''
|................
|....hhhhhhhh....
|...hhjjohhhhh...
|..hjjhhohhhhhh..
|.hjhhhh.hhhhhhH.
|.hhhhh...hhhhhH.
|.hhh........hHH.
|.hh..........HH.
|.hh..........HH.
|.hh..........HH.
|.hh..........HH.
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhh..
|.hjhhhhhhhhhhhH.
|.hhhhhhhhhhhhhH.
|..hhh..hhhhhhHH.
|.......hhhhhhHH.
|.......hhhhhhHH.
|.......hhhhhhHH.
|.......hhhhhhHH.
''')

style('ponytail',  # pulled back, tail swinging behind (visible from the side)
'''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhH..
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hh........hH..
|..h..........H..
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhH..
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhaahhhhHH..
|..hhhhhhhhhhHH..
|...HHhhhhHHHH...
|......hhH.......
|......hHH.......
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhH..
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhHH.
|...hh...hhhhaHhh
|.........hhhH.hH
|..........HH..hH
|..............hH
|...............H
''')

style('bun',  # hair up in a round bun on top
'''
|.....hjhhh......
|....hjhhhhh.....
|....hhhhhhH.....
|...hhjjhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hh........hH..
|..h..........H..
''', '''
|.....hjhhh......
|....hjhhhhh.....
|....hhhhhhH.....
|...hhjjhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|.......hjhh.....
|......hjhhhH....
|......hhhhHH....
|...hhjjhhhhhh...
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|...hh...hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('topbun',  # a big bun high at the back of the head
'''
|...........hhh..
|....hhhhhhhjhhh.
|...hhjjhhhhhhHH.
|..hjjhhhhhhhhHH.
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhh......hhH..
|..h..........H..
''', '''
|.....hhhh.......
|....hjhhhH......
|...hhjhhhhhhh...
|..hjjhhhhhhhhH..
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhhH..
|..hhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|.........hhhh...
|....hhhhhjhhhH..
|...hhjjhhhhhhH..
|..hjjhhhhhhhhH..
|..hjhhhhhhhhhH..
|..hhhhhhhhhhhH..
|...hh...hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('pigtails',  # two bunches tied with ribbons (accessory colour)
'''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhH..
|.ahjhhhhhhhhhHa.
|hhhhhhhhhhhhhHHh
|hhhh........hHHh
|hhh..........HHH
|hH............HH
|.H............H.
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhH..
|.ahjhhhohhhhhHa.
|hhhhhhhohhhhhHHh
|hhhhhhhohhhhhHHh
|hhhhhhhhhhhhhHHH
|hH.HhhhhhhhHH.HH
|.H............H.
''', '''
|................
|....hhhhhhhh....
|...hhjjhhhhhh...
|..hjjhhhhhhhhH..
|..hjhhhhhhhhhHa.
|..hhhhhhhhhhhHhh
|...hh...hhhhhHhh
|.........hhhHHhH
|..........HH.hH.
|..............H.
''')

style('sporty',  # rival: short auburn with a white sweatband
'''
|................
|....hh.hhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..aaaabbaaaaAA..
|..AAAAAAAAAAAA..
|..hh.hh...h.hH..
|..h..........H..
''', '''
|................
|....hh.hhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..aaaaaaaaaaAA..
|..AAAAAAAAAAAA..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|................
|....hh.hhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..aaabbaaaaaaA..
|..AAAAAAAAAAAAA.
|...hhh..hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('headband',  # Team Overfit grunt: spiky top, gold headband with knot
'''
|.....h.hh.h.....
|....hhhhhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..aaaabbaaaaAA..
|..AAAAAAAAAAAA..
|..hh........hH..
''', '''
|.....h.hh.h.....
|....hhhhhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..aaaaaaaaaaAA..
|..AAAAAbAAAAAA..
|..hhhhhAAhhhHH..
|...HhhAhhAhHH...
|......A..A......
''', '''
|......h.hh.h....
|....hhhhhhhh....
|...hjjhhhhhhh...
|..hjhhhhhhhhhH..
|..aaabbaaaaaaAa.
|..AAAAAAAAAAAAAA
|...hh...hhhhhHA.
|.........hhhHH..
|..........HHH...
''')

style('hood',  # hood up (accessory colour), a strip of fringe showing
'''
|....aaaaaaaa....
|...abbaaaaaaa...
|..abbaaaaaaaAA..
|.abaaaaaaaaaaAA.
|.aaaAhhhhhhAaAA.
|.aaAhhhhhhhhAAA.
|.aaA........AAA.
|.aA..........AA.
|.aA..........AA.
|..A..........A..
''', '''
|....aaaaaaaa....
|...abbaaaaaaa...
|..abbaaaaaaaAA..
|.abaaaaaaaaaaAA.
|.abaaaaaaaaaaAA.
|.aaaaaaaaaaaaAA.
|.aaaaaaaaaaaaAA.
|.aaaaaaAaaaaaAA.
|.aaaaaaAaaaaaAA.
|..aaaaaAaaaaAA..
|...AAAAAAAAAA...
''', '''
|....aaaaaaaa....
|...abbaaaaaaa...
|..abbaaaaaaaaA..
|.abaaaaaaaaaaAA.
|.aaAhhaaaaaaaAA.
|.aAhhhaaaaaaaAA.
|.aA....aaaaaaAA.
|.aA....aaaaaaAA.
|..A.....aaaaaAA.
|.........aaaaA..
|..........AAA...
''')

# ---- hats -------------------------------------------------------------------
style('cap',  # baseball cap, brim forward (accessory colour), hair under it
'''
|................
|....aaaaaaaa....
|...abbaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|.AAAAAAAAAAAAAA.
|..hh........hH..
|..h..........H..
''', '''
|................
|....aaaaaaaa....
|...abbaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|..aaaaaAAaaaaA..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|................
|....aaaaaaaa....
|...abbaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|AAAAAAaaaaaaaA..
|...hh...hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('hardhat',  # engineer's hard hat with a ridge and a wide rim
'''
|.......aa.......
|....abbaaaaa....
|...abbaaaaaaa...
|..abbaaaaaaaaA..
|..aaaaaaaaaaaA..
|.AAAAAAAAAAAAAA.
|..hH........HH..
''', '''
|.......aa.......
|....abbaaaaa....
|...abbaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|.AAAAAAAAAAAAAA.
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|.......aa.......
|....abbaaaaa....
|...abbaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|.AAAAAAAAAAAAAA.
|...hh...hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('beanie',  # knit beanie with a turned-up band, hair poking out
'''
|.......b........
|....aabaaaaa....
|...abaaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|..xxxxxxxxxxXX..
|..hh.......hhH..
|..h..........H..
''', '''
|.......b........
|....aabaaaaa....
|...abaaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|..xxxxxxxxxxXX..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHHHHHHHHH...
''', '''
|.......b........
|....aabaaaaa....
|...abaaaaaaaa...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|..xxxxxxxxxxXX..
|...hh...hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('sunhat',  # wide straw brim over shoulder-length hair
'''
|....aaaaaaa.....
|...abbaaaaaA....
|..abaaaaaaaaA...
|..xxxxxxxxxxXX..
|.bbaaaaaaaaaaaA.
|.AAAAAAAAAAAAAA.
|..hh........hHH.
|..h..........HH.
|..h..........H..
''', '''
|....aaaaaaa.....
|...abbaaaaaA....
|..abaaaaaaaaA...
|..xxxxxxxxxxXX..
|.bbaaaaaaaaaaaA.
|.AAAAAAAAAAAAAA.
|..hhhhhhhhhhhHH.
|..hhhhhhhhhhhHH.
|..HhhhhhhhhhHH..
''', '''
|.....aaaaaaa....
|....abbaaaaaA...
|...abaaaaaaaaA..
|...xxxxxxxxxxXX.
|.bbaaaaaaaaaaaA.
|.AAAAAAAAAAAAAA.
|........hhhhhHH.
|.........hhhHH..
|..........HH....
''')

style('beret',  # soft beret tilted to one side over a bob
'''
|.......aaaa.....
|....aabbaaaaA...
|..aabaaaaaaaaAA.
|.abaaaaaaaaaaAA.
|.hAAAAAAAAAAAAh.
|.hhhhhhhhhhhhhH.
|.hhh........hHH.
|.hh..........HH.
|..h..........H..
''', '''
|.......aaaa.....
|....aabbaaaaA...
|..aabaaaaaaaaAA.
|.abaaaaaaaaaaAA.
|.hAAAAAAAAAAAAh.
|.hhhhhhhhhhhhhH.
|.hhhhhhhhhhhhHH.
|.hhhhhhhhhhhhHH.
|.hHhhhhhhhhhHHH.
|..HHHHHHHHHHHH..
''', '''
|.....aaaa.......
|...aabbaaaaA....
|..abaaaaaaaaAA..
|.abaaaaaaaaaaAA.
|.hAAAAAAAAAAAAh.
|.hhhhhhhhhhhhhH.
|..hh..hhhhhhhHH.
|......hhhhhhhHH.
|......hhhhhhHHH.
|.......HHHHHH...
''')

style('visor',  # rival: sports visor (white) over a messy auburn crown
'''
|....h.hh.h......
|...hhjhhhhhhh...
|..hjjhhhhhhhhh..
|..hjhhhhhhhhhH..
|..aaaabbaaaaAA..
|.AAAAAAAAAAAAAA.
|..hh.hh...h.hH..
|..h..........H..
''', '''
|....h.hh.h......
|...hhjhhhhhhh...
|..hjjhhhhhhhhh..
|..hjhhhhhhhhhH..
|..aaaaaaaaaaAA..
|..AAAAAAAAAAAA..
|..hhhhhhhhhhHH..
|..HhhhhhhhhhHH..
|...HHhHHHhHHH...
''', '''
|.....h.hh.h.....
|...hhjhhhhhhh...
|..hjjhhhhhhhhh..
|..hjhhhhhhhhhH..
|..aaabbaaaaaaA..
|AAAAAAAAAAAAAA..
|...hhh..hhhhhH..
|.........hhhHH..
|..........HHH...
''')

style('bandana',  # a tied bandana over the crown, knot and tails at the back
'''
|................
|....aaaaaaaa....
|...abbaaaaaaA...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|..AAAAAAAAAAAA..
|..hh........hH..
|..h..........H..
''', '''
|................
|....aaaaaaaa....
|...abbaaaaaaA...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaA..
|..AAAAAbAAAAAA..
|..hhhhAAAhhhHH..
|..HhhAhhhAhhHH..
|...HHAHHHAHHH...
''', '''
|................
|....aaaaaaaa....
|...abbaaaaaaA...
|..abaaaaaaaaaA..
|..aaaaaaaaaaaAa.
|..AAAAAAAAAAAAAA
|...hh...hhhhhHA.
|.........hhhHH..
|..........HHH...
''')
