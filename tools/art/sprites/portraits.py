"""Trainer portraits for stage 2+ (ART-C2): battle/<key>.png, 64x64 full body.

    python3 tools/art/sprites/portraits.py                 # rebuild (pinned files win)
    python3 tools/art/sprites/portraits.py --gen KEY [--force]   # (re)generate a source
    python3 tools/art/sprites/portraits.py --pin KEY       # freeze the current build in pinned/

Style contract: the owner-approved portraits frozen in tools/art/sprites/pinned/
(prof_front, trainer_m_front, trainer_f_front, rival_front, player_front). Every
portrait here is generated WITH two or three of them (6x nearest upscales in
tools/art/gen/raw/refs/) as references, reduced with the same battle.fit_sprite
pipeline (box downscale, <=16 colours, solid #28222e outline), reviewed, and then
pinned so later rebuilds can never alter it. Characters named after real
researchers are original designs that suggest the role, never a likeness.
"""
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import ROOT, SPRITES, save  # noqa: E402

GEN_RAW = os.path.join(ROOT, 'tools', 'art', 'gen', 'raw')
REFS = os.path.join(GEN_RAW, 'refs')
PINNED = os.path.join(HERE, 'pinned')


def ref(name):
    return os.path.join(REFS, 'pin_%s_6x.png' % name)


LEAD = ("ONE original character, full-body standing trainer sprite for a GBA-era monster-collecting "
        "RPG battle screen, whole figure from head to shoes, facing the viewer, turned slightly to the "
        "left. MATCH THE ATTACHED REFERENCE SPRITES EXACTLY IN STYLE: the same natural proportions "
        "(a fairly LARGE head, about one sixth of the full height, like the references; normal limbs, "
        "not chibi), the same chunky pixel size "
        "and bold dark outline, the same simple 2-3 tone cel shading, the same warm sunny palette, and "
        "the same bold readable face with LARGE clear expressive anime-style eyes (dark pupils with a "
        "white highlight) and clear eyebrows, friendly and charming. Simple clothes "
        "with big clear shapes and few small details. ")

INK = (40, 34, 46, 255)
SHINE = (176, 188, 214, 255)   # the pinned portraits' blue-grey lower eye pixel
HAIR_Y = (83, 45, 51, 255)

# key -> dict(p=prompt, refs=[pinned names], size=(w, h), alias=[other keys])
PEOPLE = {
    'yilong_front': dict(refs=['rival_front', 'trainer_m_front', 'player_front'],
                         face=dict(skin=(31, 10, 37, 14), skin_from=(34, 13), eyes=(31, 35, 12),
                                   mouth=[(34, 14), (35, 14), (36, 14), (37, 13)],
                                   px=[(32, 10, HAIR_Y), (35, 10, HAIR_Y), (31, 11, INK), (32, 11, INK),
                                       (35, 11, INK), (36, 11, INK)]), p=(
        "Yilong, the player's smug but likeable teenage rival, a young tech-founder type (an original "
        "character, not any real person): messy spiky dark brown-black hair, confident lopsided grin, "
        "one eyebrow raised, black crew-neck T-shirt under an open dark charcoal bomber jacket with a "
        "small white star-and-comet patch on the chest, slim grey jeans, white sneakers, ONE HAND IN HIS "
        "POCKET and the other hand giving a casual two-finger wave. Cocky, cheerful, a bit too pleased "
        "with himself.")),
    'rumelhart_front': dict(alias=['leader_rumelhart_front'],
                            face=dict(skin=(31, 8, 36, 11), skin_from=(33, 11), eyes=(31, 34, 8),
                                      mouth=[(33, 11), (34, 11)]),
                            refs=['prof_front', 'trainer_m_front', 'trainer_f_front'], p=(
        "Gym Leader of the Gradient Gym, a patient, kind former schoolteacher in his fifties (an "
        "original character, not a likeness of anyone): short tidy grey-brown hair, warm gentle smile, "
        "a mustard-yellow knitted cardigan over a white collared shirt, brown slacks, brown shoes, a "
        "small red pin shaped like a downward arrow on the cardigan, his hands dusted white with "
        "chalk, holding a short stick of white chalk up in one hand as if about to explain.")),
    'shannon_front': dict(alias=['leader_shannon_front'],
                          face=dict(skin=(29, 12, 34, 15), skin_from=(31, 16), eyes=(29, 32, 13),
                                    mouth=[(30, 15), (31, 15), (32, 15)],
                                    balls=[(19, 5, (220, 60, 60, 255)), (30, 1, (60, 100, 220, 255)),
                                           (41, 6, (240, 200, 50, 255))]),
                          refs=['prof_front', 'trainer_m_front', 'trainer_f_front'], p=(
        "Gym Leader of the Likelihood Gym, a playful middle-aged tinkerer (an original character, not "
        "a likeness of anyone): wavy greying hair, cheerful grin, rolled-up white shirt sleeves under a "
        "dark green waistcoat with a small brass gear pin, a red bow tie, grey trousers, brown shoes, "
        "juggling three small coloured balls (red, blue, yellow) that float in an arc above his raised "
        "hands.")),
    'overfit_grunt_m_front': dict(refs=['trainer_m_front', 'rival_front', 'trainer_f_front'], p=(
        "A young male field agent of Scorewell Labs's Team Overfit: friendly, proud and eager, not "
        "thuggish: short neat dark hair, big confident smile, crisp white track jacket with gold "
        "stripes down the sleeves and a gold collar, a small gold bar-chart emblem (three rising bars) "
        "on the chest, white track pants with a gold stripe, white-and-gold sneakers, a gold sweatband, "
        "giving a thumbs-up.")),
    # ART-C3: the pinned build showed one eye (white specks, the left eye lost in the fringe);
    # two hand-placed 2x2 eyes on top of the pinned file
    'overfit_grunt_f_front': dict(refs=['trainer_f_front', 'rival_front', 'trainer_m_front'],
                                  pin_fix=dict(skin=(28, 13, 33, 15), skin_col=(255, 203, 147, 255),
                                               eyes=(29, 32, 13), px=[(34, 14, (255, 203, 147, 255)), (28, 12, (107, 33, 41, 255)), (29, 12, (173, 50, 55, 255)), (32, 12, (255, 203, 147, 255))]), p=(
        "A young female field agent of Scorewell Labs's Team Overfit: friendly, proud and eager, not "
        "thuggish: dark auburn hair in a high ponytail, bright smile, crisp white track jacket with gold "
        "stripes down the sleeves and a gold collar, a small gold bar-chart emblem (three rising bars) "
        "on the chest, white track shorts over dark leggings, white-and-gold sneakers, one hand on her "
        "hip, the other holding up a clipboard proudly.")),
    'overfit_admin_front': dict(face=dict(skin=(31, 6, 37, 9), skin_from=(33, 10), eyes=(32, 35, 7),
                                          mouth=[(34, 10), (35, 10), (36, 9)]),
                                refs=['trainer_m_front', 'prof_front', 'rival_front'], p=(
        "Tally, a Team Overfit Admin of Scorewell Labs (an original character): a slick, very "
        "confident man in his thirties, swept-back blond hair, a knowing smile, a long white-and-gold "
        "coat over a black turtleneck, a large gold bar-chart emblem (three rising bars) on the coat, "
        "gold epaulettes, black trousers, polished shoes, holding up a glowing tablet showing a single "
        "rising line chart. Proud and theatrical, not scary.")),
    'director_norm_front': dict(face=dict(skin=(34, 7, 39, 10), skin_from=(36, 10), eyes=(34, 37, 8),
                                          mouth=[(35, 11), (36, 11), (37, 11)]),
                                refs=['prof_front', 'trainer_m_front', 'rival_front'], p=(
        "Director Norm, the head of Scorewell Labs (an original character): a charming, sincere "
        "middle-aged executive with neat salt-and-pepper hair, a warm earnest smile, a light blue "
        "dress shirt with the sleeves rolled up, a loose navy tie, a gold company lanyard with an ID "
        "badge round his neck, grey suit trousers, brown shoes, one hand open in a welcoming "
        "gesture. Approachable and genuine, not sinister.")),

    # ---- ART-C3: gym leaders 3-8, the Frontier Four, the champion, Turing, gym archetypes.
    # Original characters that suggest the role (STORY_BIBLE §5-§6); never a likeness.
    'bengio_front': dict(face=dict(skin=(33, 8, 38, 11), skin_from=(35, 8), eyes=(33, 37, 9),
                                   mouth=[(35, 11), (36, 11)],
                                   px=[(32, 9, (214, 170, 60, 255)), (35, 9, (214, 170, 60, 255)), (36, 9, (214, 170, 60, 255)), (39, 9, (214, 170, 60, 255)),
                                       (33, 8, (150, 140, 150, 255)), (34, 8, (150, 140, 150, 255)),
                                       (37, 8, (150, 140, 150, 255)), (38, 8, (150, 140, 150, 255))]),
                         refs=['prof_front', 'trainer_m_front', 'trainer_f_front'], p=(
        "Gym Leader of the Embedding Gym in a university library town, a gentle, thoughtful scholar "
        "in his sixties (an original character, not a likeness of anyone): silver hair tied back in a "
        "short ponytail, round gold spectacles, a kind smile, a moss-green tweed jacket over a cream "
        "sweater, a long burgundy scarf, dark trousers, brown shoes, holding an open book in one hand "
        "while a small cluster of glowing star-dots floats above its pages.")),
    'ioffe_front': dict(face=dict(skin=(30, 8, 37, 11), skin_from=(33, 10), eyes=(31, 35, 9),
                                  mouth=[(33, 12), (34, 12)],
                                  px=[(31, 8, INK), (32, 8, INK), (35, 8, INK), (36, 8, INK)]),
                        refs=['trainer_m_front', 'prof_front', 'rival_front'], p=(
        "Gym Leader of the Norm Gym, a calm, precise engineer in his forties (an original character, "
        "not a likeness of anyone): short neat dark hair, a level, confident half-smile, a sky-blue "
        "polo shirt under an open grey utility vest with many pockets, a small pin shaped like a bell "
        "curve, khaki trousers, sturdy boots, holding up a big round brass dial knob in one hand, "
        "standing perfectly balanced.")),
    'hinton_front': dict(face=dict(skin=(30, 8, 35, 10), skin_from=(31, 8), eyes=(30, 34, 9),
                                   mouth=[(32, 12), (33, 12)],
                                   px=[(30, 8, (200, 196, 204, 255)), (31, 8, (200, 196, 204, 255)),
                                       (34, 8, (200, 196, 204, 255)), (35, 8, (200, 196, 204, 255))]),
                         refs=['prof_front', 'trainer_m_front', 'rival_front'], p=(
        "Gym Leader of the Backprop Dojo in a snowy city, a tall, wise and kindly dojo master in his "
        "seventies (an original character, not a likeness of anyone): white hair cut short, a neat "
        "short white beard, warm crinkled eyes, a deep navy martial-arts training robe with a red "
        "belt, a long knitted grey scarf for the snow, wooden sandals with socks, holding a rolled "
        "calligraphy scroll in one hand and raising two fingers of the other as if teaching.")),
    'vandenoord_front': dict(face=dict(skin=(32, 8, 37, 10), skin_from=(34, 11), eyes=(32, 36, 9)),
                        refs=['trainer_m_front', 'rival_front', 'player_front'], p=(
        "Gym Leader of the Wave Tower, an energetic sound-engineer type in his thirties (an original "
        "character, not a likeness of anyone): wavy shoulder-length blond hair, a big grin, large "
        "over-ear headphones round his neck, a teal hoodie with a white sound-wave stripe across the "
        "chest, dark jeans, orange high-top sneakers, holding up a silver tuning fork that gives off "
        "small ripple rings.")),
    'vaswani_front': dict(face=dict(skin=(33, 7, 37, 9), skin_from=(34, 7), eyes=(33, 36, 8)),
                        refs=['trainer_m_front', 'prof_front', 'rival_front'], p=(
        "Gym Leader of the Attention Gym in a rainy harbour city, a calm, focused man in his forties "
        "(an original character, not a likeness of anyone): short black hair, a trimmed dark beard, a "
        "thoughtful smile, a long dark green rain jacket open over a white shirt and a gold scarf, "
        "dark trousers, boots, holding up a large ornate glowing gold key in one hand.")),
    'sennrich_front': dict(face=dict(skin=(31, 9, 36, 11), skin_from=(33, 11), eyes=(31, 35, 9), px=[(31, 8, (120, 62, 34, 255)), (32, 8, (120, 62, 34, 255)), (35, 8, (120, 62, 34, 255)), (36, 8, (120, 62, 34, 255))]),
                        refs=['trainer_m_front', 'prof_front', 'rival_front'], p=(
        "Gym Leader of the Token Works, a cheerful letterpress print-shop master in his forties (an "
        "original character, not a likeness of anyone): light brown hair, a short beard, a broad "
        "smile, a red-and-white checked shirt with rolled sleeves under a brown leather work apron, "
        "ink on his fingers, grey trousers, work boots, holding up a big wooden type block.")),
    'radford_front': dict(face=dict(skin=(31, 10, 38, 13), skin_from=(34, 13), eyes=(32, 36, 11), mouth=[(34, 14), (35, 14)]),
                        refs=['rival_front', 'trainer_m_front', 'player_front'], p=(
        "A member of the Frontier Four, the master of Scale, a quiet, intensely focused young "
        "researcher (an original character, not a likeness of anyone): tousled light-brown hair, a "
        "small confident smile, a charcoal hoodie under a long open slate-blue coat with silver trim, "
        "black trousers, white sneakers, holding a silver stopwatch up in one hand, a few small "
        "glowing chevrons rising beside him.")),
    'howard_front': dict(face=dict(skin=(30, 9, 36, 11), skin_col=(255, 197, 149, 255), eyes=(30, 34, 10), px=[(29, 10, (150, 150, 166, 255)), (32, 10, (150, 150, 166, 255)), (33, 10, (150, 150, 166, 255)), (36, 10, (150, 150, 166, 255))]),
                        refs=['prof_front', 'trainer_m_front', 'rival_front'], p=(
        "A member of the Frontier Four, the master of Fine-tuning, a friendly, energetic coach in his "
        "fifties (an original character, not a likeness of anyone): short sandy-grey hair, rectangular "
        "glasses, a big welcoming grin, an orange zip-up track jacket over a white T-shirt, navy track "
        "pants, sneakers, a whistle on a cord, holding a big silver wrench resting on his shoulder.")),
    'li_front': dict(face=dict(skin=(32, 10, 37, 12), skin_from=(34, 13), eyes=(32, 35, 10), mouth=[(34, 13), (35, 13)]),
                        refs=['trainer_f_front', 'rival_front', 'prof_front'], p=(
        "A member of the Frontier Four, the master of Evaluation, a poised, warm and elegant woman in "
        "her forties (an original character, not a likeness of anyone): long black hair in a low side "
        "ponytail, a gentle confident smile, a long crimson coat over a black top, a gold ribbon "
        "rosette pinned on the coat, black trousers, low heels, holding a large brass magnifying "
        "glass up in one hand.")),
    'russell_front': dict(face=dict(skin=(30, 8, 37, 9), skin_from=(33, 7), eyes=(31, 35, 8), px=[(31, 7, (200, 196, 204, 255)), (32, 7, (200, 196, 204, 255)), (35, 7, (200, 196, 204, 255)), (36, 7, (200, 196, 204, 255))]),
                        refs=['prof_front', 'trainer_m_front', 'trainer_f_front'], p=(
        "A member of the Frontier Four, the master of Alignment, a distinguished, kindly older "
        "gentleman (an original character, not a likeness of anyone): neat silver hair, a calm "
        "patient smile, a navy three-piece suit with a light blue tie, a conference lanyard round his "
        "neck, polished brown shoes, a very thick green textbook under one arm, his other hand raised "
        "palm-out as if to say 'wait a moment'.")),
    'karpathy_front': dict(face=dict(skin=(31, 8, 37, 10), skin_from=(33, 11), eyes=(31, 35, 9), mouth=[(34, 12), (35, 12)], px=[(33, 9, (120, 104, 112, 255)), (34, 9, (120, 104, 112, 255)), (30, 9, (120, 104, 112, 255)), (37, 9, (120, 104, 112, 255))]),
                        refs=['prof_front', 'trainer_m_front', 'rival_front'], p=(
        "The Champion: EXACTLY the same man as the first attached reference (the professor): the "
        "same swept-up brown hair, the same glasses, the same white lab coat, green T-shirt, belt, "
        "dark blue jeans and brown shoes, same face and build. Now in a battle-ready champion pose: "
        "standing tall, coat flaring open behind him, one arm thrust forward pointing at the "
        "opponent, a confident determined smile. Small gold champion pin on the lab coat lapel.")),
    'turing_front': dict(face=dict(skin=(31, 8, 36, 10), skin_from=(33, 11), eyes=(31, 34, 9), mouth=[(33, 12), (34, 12)]),
                        refs=['prof_front', 'trainer_m_front', 'rival_front'], p=(
        "A mysterious, gentle secret boss with an old-fashioned 1940s look (an original character, "
        "not a likeness of anyone): neat dark hair with a side parting, a faint knowing smile, a "
        "brown tweed jacket over a cream knitted sweater vest, a white shirt and a dark knitted tie, "
        "grey flannel trousers, brown brogues, holding a single white chess knight piece in one "
        "hand, a long curl of paper tape looping round him.")),
    'ace_m_front': dict(face=dict(skin=(30, 10, 35, 12), eyes=(30, 34, 11), mouth=[(32, 13), (33, 13)]),
                        refs=['trainer_m_front', 'rival_front', 'player_front'], p=(
        "An Ace Trainer, a sharp, confident young man: swept-back dark teal hair, a determined grin, "
        "a fitted navy jacket with white and gold trim and a high collar, black fingerless gloves, "
        "white trousers, navy boots, one arm thrust forward pointing.")),
    'ace_f_front': dict(face=dict(skin=(28, 11, 35, 12), eyes=(29, 33, 11), recolor=[((16, 11, 25, 19), lambda r, g, b: r > 170 and g < 120, (140, 108, 220, 255)), ((16, 11, 25, 19), lambda r, g, b: r > 225 and g > 225 and b > 225, (226, 214, 250, 255))]),
                        refs=['trainer_f_front', 'rival_front', 'trainer_m_front'], p=(
        "An Ace Trainer, a sharp, confident young woman: long blonde hair with a navy hairband, a "
        "bright smile, a fitted white jacket with navy and gold trim, black fingerless gloves, a navy "
        "skirt over dark leggings, white boots, one hand on her hip, the other holding a capsule "
        "ball.")),
    'scholar_front': dict(face=dict(skin=(30, 9, 36, 11), eyes=(30, 34, 10), px=[(29, 10, (150, 150, 166, 255)), (32, 10, (150, 150, 166, 255)), (33, 10, (150, 150, 166, 255)), (36, 10, (150, 150, 166, 255))]),
                        refs=['trainer_m_front', 'prof_front', 'trainer_f_front'], p=(
        "A Scholar trainer, a bookish young man: neat brown hair, big round glasses, an earnest smile, "
        "a mustard sweater vest over a white shirt with a small dark bow tie, brown trousers, loafers, "
        "a tall stack of books held against his chest.")),
    'engineer_front': dict(face=dict(skin=(31, 10, 35, 12), eyes=(31, 34, 11)),
                        refs=['trainer_m_front', 'rival_front', 'prof_front'], p=(
        "An Engineer trainer, a cheerful technician woman: short dark curly hair under a yellow hard "
        "hat, a friendly grin, an orange hi-vis vest over a navy work shirt, a tool belt with a "
        "wrench, grey cargo trousers, work boots, a coil of cable over one shoulder.")),
    'kid_scientist_front': dict(face=dict(skin=(29, 24, 35, 26), eyes=(30, 34, 25), mouth=[(32, 28), (33, 28)]),
                        box=(62, 50), refs=['trainer_f_front', 'player_front', 'trainer_m_front'], p=(
        "A Kid Scientist trainer, an excited child of about ten: messy red hair, big goggles pushed up "
        "on the forehead, a huge happy grin, an oversized white lab coat with rolled sleeves over a "
        "green T-shirt, shorts, red sneakers, holding up a bubbling test tube. Shorter than the "
        "adult references.")),
    'ninja_student_front': dict(face=dict(skin=(28, 21, 34, 22), eyes=(28, 32, 21), mouth=[(30, 24), (31, 24)]),
                        box=(62, 56), refs=['trainer_m_front', 'rival_front', 'player_front'], p=(
        "A Dojo Student trainer, a playful teenage ninja trainee: spiky black hair with a long red "
        "headband whose tails flutter, a cheeky grin, a dark blue training gi with a white belt, "
        "wrapped forearms, dark trousers tucked into tabi boots, crouched in a ready stance with "
        "one hand forward.")),
    'hiker_front': dict(face=dict(skin=(28, 8, 34, 10), eyes=(29, 33, 9)),
                        refs=['trainer_m_front', 'prof_front', 'rival_front'], p=(
        "A Hiker trainer, a big, jolly, sturdy man: a bushy brown beard, a red knitted beanie, a "
        "warm laugh, a green-and-black flannel shirt under an open puffy orange vest, brown "
        "trousers, chunky hiking boots, a huge backpack with a rolled sleeping mat, one fist raised "
        "cheerfully.")),
    'commuter_f_front': dict(face=dict(skin=(30, 11, 35, 13), eyes=(30, 34, 12)),
                        refs=['trainer_f_front', 'rival_front', 'trainer_m_front'], p=(
        "A Commuter trainer, a busy but friendly office worker woman: short black bob haircut, a "
        "polite smile, a belted tan trench coat over a lilac blouse, dark trousers, flat shoes, a "
        "tote bag on one shoulder, holding a closed blue umbrella and a paper coffee cup.")),
    # ART-S3: Admin Margin, Team Overfit's act-break admin at SFO (STAGE3_CRITIQUE A-12); she had
    # been reusing Admin Tally's sprite. Original character, no likeness.
    'admin_margin_front': dict(refs=['overfit_admin_front', 'overfit_grunt_f_front', 'trainer_f_front'],
                               # FIX-STORY3: regenerated in the chunky Admin build (the first pass was a slim
                               # fashion figure); refs were 6x magenta-backed copies of the pinned files
                               face=dict(skin=(30, 10, 35, 14), skin_col=(255, 212, 155, 255),
                                         eyes=(30, 33, 11), mouth=[(32, 14), (33, 14)],
                                         px=[(30, 10, (51, 20, 21, 255)), (31, 10, (104, 50, 47, 255)),
                                             (32, 10, (104, 50, 47, 255)), (30, 11, (51, 20, 21, 255)),
                                             (35, 10, (51, 20, 21, 255)), (35, 11, (51, 20, 21, 255)),
                                             # steel headset ear cup
                                             (36, 12, (220, 228, 234, 255)), (36, 13, (120, 132, 148, 255)),
                                             (31, 15, (255, 212, 155, 255)), (34, 15, (255, 212, 155, 255))]), p=(
        "Margin, a Team Overfit Admin of Scorewell Labs (an original character, not any real person): a "
        "brisk, very capable woman in her thirties running a launch on schedule, sleek dark hair in a "
        "tight low bun with a sharp side fringe, a confident thin smile, a small black headset with a "
        "boom microphone over one ear, a fitted white-and-gold blazer with gold epaulettes and a large "
        "gold bar-chart emblem (three rising bars) on the chest over a black turtleneck, black slim "
        "trousers, polished black ankle boots, holding a gold clipboard against her hip with one hand "
        "and raising the other wrist to look at a big digital countdown watch that glows teal. "
        "Precise and theatrical, not scary.")),
    # ---- ART-S5 (Act 3) ----
    # Engineer Tess (fictional Scorewell tester; STAGE4_CRITIQUE A-4 / #10): lanyard, laptop, parka.
    'tess_front': dict(face=dict(skin=(30, 9, 35, 13), skin_from=(32, 13), eyes=(30, 33, 10),
                                 mouth=[(32, 13), (33, 13)]),
                       refs=['trainer_f_front', 'overfit_grunt_f_front', 'prof_front'], p=(
        "Tess, a friendly young test engineer at Scorewell Labs (an original character, not any real "
        "person): short dark-brown hair in a neat bob with a side fringe, thin round glasses, a calm "
        "focused half-smile, an open teal hooded winter PARKA with a grey fur-trimmed hood over a "
        "plain grey sweater, a long gold lanyard with a white ID badge on her chest, dark jeans, "
        "brown boots, holding an open silver LAPTOP in front of her on one forearm and typing with "
        "the other hand. Competent and busy, not a villain.")),
    # Sensei Cmp (fictional dojo master, Toronto Gym 5's sensei)
    'sensei_cmp_front': dict(face=dict(skin=(32, 10, 38, 11), skin_from=(34, 10), eyes=(32, 36, 10),
                                       px=[(35, 14, (244, 246, 250, 255)), (35, 15, (244, 246, 250, 255))],
                                       mouth=[(34, 14), (35, 14)]),
                             refs=['prof_front', 'trainer_m_front', 'ninja_student_front'], p=(
        "Sensei Cmp, a kind old martial-arts master who teaches maths in a dojo (an original "
        "character, not any real person): a bald head with a neat white topknot, big bushy white "
        "eyebrows, a long white moustache and a short white beard, a warm grandfatherly smile, a "
        "plain white training gi with a black belt and a dark navy hakama skirt-trousers, wooden "
        "sandals, holding a small wooden ABACUS up in one hand and stroking his beard with the "
        "other.")),
    # Kaiming (visiting researcher cameo, gym 4): a warm, respectful role figure, not a likeness.
    'kaiming_front': dict(face=dict(skin=(31, 8, 36, 12), skin_from=(33, 12), eyes=(31, 34, 9),
                                    mouth=[(33, 11), (34, 11)]),
                          refs=['trainer_m_front', 'prof_front', 'rival_front'], p=(
        "A friendly young visiting researcher (an original character): short neat black hair, "
        "thin dark rectangular glasses, a calm modest smile, a navy-blue zip-up jacket over a light "
        "blue collared shirt, khaki trousers, dark sneakers, holding a rolled-up research poster "
        "under one arm and a small round dial-shaped badge pinned to his jacket, gesturing with the "
        "other open hand as if explaining something patiently.")),
}


def raw(key):
    return os.path.join(GEN_RAW, 'spr_%s.png' % key)


def gen(key, force=False):
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'gen'))
    import imagegen
    s = PEOPLE[key]
    return imagegen.generate('spr_%s' % key, LEAD + s['p'], [ref(r) for r in s['refs']], force)


def paint_face(im, face):
    """Hand-placed face (the generator's small eyes do not survive 64px).
    face: dict(eyes=(lx, rx, y) top-left pixel of each 2x2 eye, skin=(x0, y0, x1, y1)
    region repainted with the face's skin colour first, mouth=[(x, y), ...] ink,
    px=[(x, y, rgba), ...] free pixels)."""
    px = im.load()
    if 'skin' in face:
        x0, y0, x1, y1 = face['skin']
        if face.get('skin_col'):
            sk = face['skin_col']
        elif face.get('skin_from'):
            sk = px[face['skin_from']]
        else:   # ART-C3: the commonest skin-like colour in the box
            from collections import Counter
            cand = Counter(px[x, y] for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)
                           if px[x, y][3] and px[x, y][0] > 200 and 130 < px[x, y][1] < 225 and px[x, y][2] < 200)
            sk = cand.most_common(1)[0][0] if cand else (255, 197, 149, 255)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if px[x, y][3]:
                    px[x, y] = sk
    if 'eyes' in face:
        lx, rx, y = face['eyes']
        for x in (lx, rx):
            px[x, y] = INK
            px[x + 1, y] = INK
            px[x, y + 1] = INK if x == rx else SHINE
            px[x + 1, y + 1] = SHINE if x == rx else INK
    for x, y in face.get('mouth', []):
        px[x, y] = INK
    for x, y, c in face.get('px', []):
        px[x, y] = c
    for (x0, y0, x1, y1), pred, col in face.get('recolor', []):   # e.g. a held orb in game colours
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if px[x, y][3] and pred(*px[x, y][:3]):
                    px[x, y] = col
    for cx, cy, col in face.get('balls', []):      # small juggling balls (islands the reducer drops)
        hi = tuple(min(255, v + 80) for v in col[:3]) + (255,)
        lo = tuple(int(v * 0.65) for v in col[:3]) + (255,)
        ball = ['.oo.', 'oooo', 'oooo', '.oo.']
        cells = [(x, y) for y in range(4) for x in range(4) if ball[y][x] == 'o']
        for x, y in cells:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                X, Y = cx + x + dx, cy + y + dy
                if 0 <= X < im.width and 0 <= Y < im.height and not px[X, Y][3]:
                    px[X, Y] = INK
        for x, y in cells:
            px[cx + x, cy + y] = hi if (x, y) == (1, 1) else lo if x + y >= 4 else col
    return im


def make(key):
    """Mode reduction (mons2.reduce_mode: dominant colour per block, so cloth reads as
    flat chunky shapes like the pinned set), solid outline, then the face."""
    import numpy as np
    import battle
    import mons as M
    import mons2 as M2
    p = raw(key)
    if not os.path.exists(p):
        return None
    s = PEOPLE[key]
    w, h = s.get('size', (64, 64))
    src = M2.load(p)
    bw, bh = s.get('box', (w - 2, h - 2))   # ART-C3: kids/teens are drawn shorter
    arr = M2.reduce_mode(src, bw, bh, colors=16, line_w=1.0, contrast=2.5, min_island=3)
    spr = battle.solid_outline(Image.fromarray(arr))
    im = M.place(np.array(spr), w, h, margin_bottom=s.get('mb', 0))
    if s.get('face'):
        paint_face(im, s['face'])
    return im


def portrait(key):
    pin = os.path.join(PINNED, key + '.png')
    if os.path.exists(pin):
        im = Image.open(pin).convert('RGBA')
        if PEOPLE[key].get('pin_fix') and not os.path.exists(os.path.join(HERE, 'archive', key + '.png')):
            # listed fix applied on top; the pinned file is untouched. SPR-B: once a sprite has
            # been archived and rebuilt by trainers2.py its pin already holds the final pixels.
            paint_face(im, PEOPLE[key]['pin_fix'])
        return im
    return make(key)


def build():
    out = {}
    for key, s in PEOPLE.items():
        im = portrait(key)
        if im is None:
            continue
        for k in [key] + s.get('alias', []):
            save(im, SPRITES, 'battle', k + '.png')
        out[key] = im
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--gen':
        print(gen(a[1], '--force' in a))
    elif a and a[0] == '--pin':
        im = make(a[1])
        im.save(os.path.join(PINNED, a[1] + '.png'))
        print('pinned', a[1])
    else:
        print(sorted(build()))
