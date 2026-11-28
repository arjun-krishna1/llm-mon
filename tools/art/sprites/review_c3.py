"""Review sheets for the ART-C3 work (written to tools/art/sprites/preview/).

    python3 tools/art/sprites/review_c3.py

  * c3_portraits_battle_4x.png  every new trainer portrait on a mocked trainer-battle screen
                                (on its own background), with pinned rival/prof screens
  * c3_portraits_lineup_4x.png  new portraits side by side with the pinned set
  * c3_chars_4x.png             the new overworld sheets (all four facings)
  * c3_backgrounds_4x.png       each new battle background with pads, two creatures and HUDs
  * creatures_c3_gallery_3x.png (mons2.previews) the creatures drawn by ART-C3
  * c3_badges_4x.png            (badges_final.py) the final badges at 32 and 16
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import SPRITES, PREVIEW, new, save, scale  # noqa: E402
import preview as PV  # noqa: E402
from review_c2 import L, B, trainer_screen, grid  # noqa: E402

NEW = [
    ('bengio_front', 'Leader Bengio', 'bg_library'), ('ioffe_front', 'Leader Ioffe', 'bg_gym'),
    ('hinton_front', 'Leader Hinton', 'bg_dojo'), ('vandenoord_front', 'Leader van den Oord', 'bg_tower'),
    ('vaswani_front', 'Leader Vaswani', 'bg_rain_city'), ('sennrich_front', 'Leader Sennrich', 'bg_gym'),
    ('radford_front', 'Frontier Radford', 'bg_league'), ('howard_front', 'Frontier Howard', 'bg_league'),
    ('li_front', 'Frontier Li', 'bg_league'), ('russell_front', 'Frontier Russell', 'bg_league'),
    ('karpathy_front', 'Champion Karpathy', 'bg_league'), ('turing_front', '???', 'bg_leaderboard'),
    ('ace_m_front', 'Ace Trainer', 'bg_grass'), ('ace_f_front', 'Ace Trainer', 'bg_grass'),
    ('scholar_front', 'Scholar', 'bg_library'), ('engineer_front', 'Engineer', 'bg_datacentre'),
    ('kid_scientist_front', 'Kid Scientist', 'bg_gym'), ('ninja_student_front', 'Dojo Student', 'bg_dojo'),
    ('hiker_front', 'Hiker', 'bg_snow'), ('commuter_f_front', 'Commuter', 'bg_rain_city'),
]
PIN = [('rival_front', 'Rival Dana - pinned', 'bg_grass'), ('trainer_m_front', 'Youngster - pinned', 'bg_grass')]


def portraits_battle():
    tiles = []
    for k, name, bg in NEW + PIN:
        if not os.path.exists(os.path.join(B, k + '.png')):
            continue
        if not os.path.exists(os.path.join(B, bg + '.png')):
            bg = 'bg_grass'
        tiles.append(trainer_screen(k, bg, (name, 'would like to battle!')))
    return scale(grid(tiles, 4), 2) if tiles else None


def lineup():
    ks = [k for k, _, _ in NEW] + ['rumelhart_front', 'shannon_front', 'trainer_m_front', 'trainer_f_front',
                                   'rival_front', 'prof_front']
    ims = [L(B, k + '.png') for k in ks]
    ims = [i for i in ims if i]
    im = new(sum(i.width + 4 for i in ims) + 4, 100, (150, 200, 140, 255))
    x = 4
    for i in ims:
        im.alpha_composite(i, (x, 98 - i.height))
        x += i.width + 4
    return scale(im, 4)


CHARS = ['leader_bengio', 'leader_ioffe', 'leader_hinton', 'leader_vandenoord', 'leader_vaswani',
         'leader_sennrich', 'league_radford', 'league_howard', 'league_li', 'league_russell', 'turing',
         'labhead_a', 'labhead_b', 'labhead_c', 'labhead_d', 'labhead_e', 'labhead_f', 'labhead_g',
         'ace_m', 'ace_f', 'scholar', 'engineer', 'kid_scientist', 'ninja_student', 'hiker', 'commuter_f',
         'prof', 'player']


def chars():
    ims = [(i, L(SPRITES, 'chars', i + '.png')) for i in CHARS]
    ims = [(i, s) for i, s in ims if s]
    cols = 14
    rows = (len(ims) + cols - 1) // cols
    im = new(cols * 52 + 4, rows * 100 + 4, (150, 200, 140, 255))
    for j, (i, s) in enumerate(ims):
        im.alpha_composite(s, (4 + (j % cols) * 52, 2 + (j // cols) * 100))
    return scale(im, 4)


BGS = [('bg_league', 'transformer', 'claude_opus'), ('bg_leaderboard', 'proxy_ascendant', 'claude_sonnet'),
       ('bg_snow', 'lenet', 'rmsprop'), ('bg_rain_city', 'attention_head', 'gemini_pro'),
       ('bg_datacentre', 'alexnet', 'gpt_5_5_thinking'), ('bg_dojo', 'boltzmann_machine', 'capsule'),
       ('bg_tower', 'wavenet', 'lstm'), ('bg_water', 'positional_encoding', 'layernorm')]


def backgrounds():
    tiles = []
    for bg, e, p in BGS:
        if os.path.exists(os.path.join(B, bg + '.png')):
            tiles.append(PV.battle_screen(e, p, e.upper().replace('_', ' ')[:12], p.upper().replace('_', ' ')[:12], bg=bg))
    return scale(grid(tiles, 2), 2) if tiles else None


def build():
    out = {}
    for name, fn in (('c3_portraits_battle_4x.png', portraits_battle), ('c3_portraits_lineup_4x.png', lineup),
                     ('c3_chars_4x.png', chars), ('c3_backgrounds_4x.png', backgrounds)):
        im = fn()
        if im is not None:
            out[name] = save(im, PREVIEW, name)
    import badges_final
    out['c3_badges_4x.png'] = badges_final.preview(os.path.join(PREVIEW, 'c3_badges_4x.png'))
    return out


if __name__ == '__main__':
    for k, v in build().items():
        print(k, v)
