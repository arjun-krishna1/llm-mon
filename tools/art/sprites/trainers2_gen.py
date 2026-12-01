"""SPR-B source generation for the battle trainers (see trainers2.py for the build).

    python3 tools/art/sprites/trainers2_gen.py KEY [KEY ...] [--force]

Writes tools/art/gen/raw/spr2_<key>.png through tools/art/gen/imagegen.py (codex CLI, the
owner's ChatGPT login; ~4 min per image, run at most 3 at once). References: the sprite as it
shipped before this pass (6x, magenta; keeps hair, outfit colours and age) plus one style anchor
(the accepted spr2 trainer_m_front, its orb masked out) so every trainer comes from one hand.
Real people: friendly, flattering-neutral, recognisable only by hair / glasses / outfit.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
REFS2 = os.path.join(ROOT, 'tools', 'art', 'gen', 'raw', 'refs2')
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'gen'))

LEAD = ("ONE original character, a full-body battle trainer sprite for a GBA-era monster-collecting RPG, "
        "whole figure from hair to shoes, facing the viewer, turned slightly to the left. CONSTRUCTION "
        "(follow exactly, it must match the attached style-anchor sprite of the boy in the red bandana): "
        "about 4 heads tall (the head is a quarter of the full height, big and readable, not chibi), "
        "sturdy build with clear shoulders, a WIDE planted stance with the feet well apart and clearly "
        "visible shoes, arms held away from the body so each arm and hand reads separately against the "
        "background, an ACTIVE pose with a prop that tells you who the person is. Bold readable face: "
        "large dark eyes with a white highlight, clear eyebrows, a friendly expression. Simple clothes "
        "in big flat shapes with 3-tone cel shading and only a few fold lines, coloured dark outlines. "
        "Use the other attached sprite only for the character's identity (hair, outfit and colours, age), "
        "NOT for its proportions or pose. ")
ORB = "a small round capture orb (golden-yellow top half, teal bottom half, a thin grey band)"
FRIENDLY = (" A respectful, friendly, flattering portrait of a kind person, an original game character "
            "that only suggests the role; nothing caricatured, no exaggerated features.")

GEN = {
    'trainer_m_front': "An energetic young boy trainer: a red bandana over blond spiky hair, a red T-shirt, "
        "navy shorts, red sneakers, lunging forward and throwing " + ORB + " with one hand, the other fist pumped.",
    'trainer_f_front': "A cheerful young girl trainer: shoulder-length brown hair under a red beret, a blue "
        "sailor-collar top with a red neckerchief, a pleated white skirt, dark shoes; striding forward, one "
        "arm stretched out pointing ahead, the other hand holding up " + ORB + ".",
    'yilong_front': "Yilong, the player's cocky but likeable teenage rival, a young tech-founder type: messy "
        "spiky dark brown-black hair, a confident lopsided grin, an open dark charcoal bomber jacket with a "
        "small white star-and-comet patch over a black T-shirt, grey jeans, chunky white sneakers. Broad "
        "shoulders and a strong wide stance; casually tossing " + ORB + " up with one hand while the other "
        "hand points straight at the viewer, challenging.",
    'player_front': "The hero, a friendly teenage boy: dark navy-blue tousled hair, an orange hoodie, teal "
        "headphones resting round his neck, blue jeans, red-and-white sneakers; an eager wave hello with one "
        "hand raised high and the other hand holding the hoodie strap, feet apart. Tall frame: draw the whole "
        "figure, it will be shown 64 by 96 pixels.",
    'rumelhart_front': "Gym Leader of the Gradient Gym, a patient kind schoolteacher in his fifties: short "
        "tidy grey-brown hair, warm smile, a mustard-yellow knitted cardigan over a white collared shirt, "
        "brown slacks, brown shoes. He holds a small dark green chalk slate in one arm showing white chalk "
        "arrows chained left to right, and raises a stick of white chalk in the other hand as if about to "
        "explain; one foot forward." + FRIENDLY,
    'shannon_front': "Gym Leader of the Likelihood Gym, a playful middle-aged tinkerer: wavy greying hair, "
        "cheerful grin, rolled-up white shirt sleeves under a dark green waistcoat, a red bow tie, grey "
        "trousers; riding a unicycle (a single wheel, small and simple, under him) while juggling three small "
        "balls (red, blue, yellow) in an arc above his hands." + FRIENDLY,
    'bengio_front': "Gym Leader, a gentle thoughtful professor in his sixties: short curly grey hair, "
        "thick dark eyebrows, an olive-green field jacket over a white shirt, a red scarf, brown trousers; "
        "holding an open red book in one hand and raising the other hand palm up, as if offering an idea; "
        "feet apart." + FRIENDLY,
    'ioffe_front': "Gym Leader of the Normalisation Gym, a friendly engineer in his thirties: short brown "
        "hair, a light blue shirt with rolled sleeves under a grey utility vest, khaki trousers, brown shoes; "
        "balancing a stack of three equal blue blocks on one flat palm, the other arm out for balance, "
        "feet apart." + FRIENDLY,
    'hinton_front': "Gym Leader of the Toronto dojo gym, a tall kind grandfatherly scholar in his seventies: "
        "short neat white hair, a gentle smile, wearing a navy-blue martial-arts gi with a black belt and a "
        "long grey scarf; standing in a calm, balanced martial-arts stance, one open palm held forward, "
        "the other hand at his belt." + FRIENDLY,
    'vandenoord_front': "Gym Leader of the Wave Gym, an upbeat young researcher: curly blond hair, short "
        "blond beard, a teal sweater with a white sound-wave stripe across the chest, dark jeans, orange "
        "sneakers; holding up a silver tuning fork in one hand with little sound-wave arcs, the other hand "
        "cupped to his ear, feet apart." + FRIENDLY,
    'vaswani_front': "Gym Leader of the Attention Gym, a calm confident researcher: short dark curly hair, "
        "a neat short dark beard, a long olive-green coat over a white shirt, a mustard-yellow scarf, dark "
        "trousers; holding up a small brass stage spotlight in one hand that throws a pale yellow beam of "
        "light diagonally upward, the other hand gesturing open toward it." + FRIENDLY,
    'sennrich_front': "Gym Leader of the Token Works gym, a cheerful letterpress printer: short brown hair, "
        "a white shirt with rolled sleeves under a brown leather printer's apron with ink smudges, grey "
        "trousers, brown boots; holding up a big wooden block of metal letterpress type in one hand and a "
        "composing stick in the other, feet apart." + FRIENDLY,
    'radford_front': "Frontier Four member, a laid-back young researcher: messy light brown hair, a long "
        "steel-blue coat over a black T-shirt, dark jeans, white sneakers; unrolling a long paper scroll "
        "covered in lines of text that spills down to the ground, feet apart." + FRIENDLY,
    'howard_front': "Frontier Four member, a practical, upbeat teacher-hacker: short blond hair, round "
        "glasses, an orange zip jacket over a white T-shirt, blue jeans, white sneakers; a big wrench resting "
        "on one shoulder, the other hand giving a thumbs up, feet apart." + FRIENDLY,
    'li_front': "Frontier Four member, a warm, poised woman researcher: long dark hair in a low ponytail, "
        "a long red coat, black trousers, dark shoes; holding up a small instant camera in one hand, the "
        "other hand fanning a few small photos, a confident stride." + FRIENDLY,
    'russell_front': "Frontier Four member, a distinguished, friendly professor in his sixties: neat white "
        "hair, a navy-blue suit with a white shirt and blue tie, brown shoes; holding a thick green textbook "
        "open in one hand and raising one finger of the other hand as he makes a point, feet apart." + FRIENDLY,
    'turing_front': "A legendary friendly mathematician from the 1940s: neat dark brown hair, a brown "
        "leather jacket over a cream shirt and tie, grey trousers, brown shoes; jogging forward in a light "
        "runner's stride while a long cream paper tape with little square cells streams from his hands." + FRIENDLY,
    'director_norm_front': "Director Norm, the polished corporate villain of Team Overfit (fictional): "
        "slicked grey hair, a confident smirk, a light-blue shirt with a dark tie and grey trousers, black "
        "shoes; holding up a glowing tablet showing a rising bar chart, the other hand on his hip, feet apart.",
    'overfit_admin_front': "Admin Tally of Team Overfit (fictional villain): slicked blond hair, a sharp "
        "smile, a long white coat with gold trim and gold epaulettes, dark trousers, black boots; snapping "
        "open a gold paper fan with one hand, the other hand on his hip, feet apart.",
    'admin_margin_front': "Admin Margin of Team Overfit (fictional villain): a sleek dark low bun with a "
        "side fringe, a black headset with a mic boom, a white-and-gold admin blazer with gold epaulettes, "
        "dark trousers, black boots, a teal wristwatch; holding a gold clipboard out in one hand and checking "
        "her watch with the other raised arm, feet apart.",
    'overfit_grunt_m_front': "A Team Overfit grunt (fictional villain henchman): brown hair under a white "
        "headband, a white tracksuit with gold stripes down the arms and legs, white sneakers; a cocky "
        "fighting pose, one fist forward, the other hand holding " + ORB + ", feet wide apart.",
    'overfit_grunt_f_front': "A Team Overfit grunt (fictional villain henchwoman): a high red ponytail, a "
        "white jacket with gold stripes, black leggings, white sneakers; striding forward holding up a "
        "smartphone with a gold screen as if live-streaming, the other hand on her hip, feet apart.",
    'ace_m_front': "A grad-student trainer: neat teal hair, a navy blazer with a white stripe, cream "
        "trousers, navy shoes, a laptop bag strap; pointing forward decisively with one arm and holding a "
        "stack of papers in the other, feet wide apart.",
    'ace_f_front': "A grad-student trainer: long blonde hair with a navy hairband, a navy-and-white "
        "academic uniform jacket, a navy pleated skirt, dark tights, white boots; holding " + ORB + " high "
        "in one hand, the other hand on her hip, feet apart.",
    'scholar_front': "A researcher trainer: short brown hair, round glasses, a mustard sweater vest over a "
        "white shirt, brown trousers, brown shoes; hurrying forward hugging a tall stack of books under one "
        "arm, the other hand pushing up his glasses, feet apart.",
    'engineer_front': "A data-centre engineer trainer: curly dark hair under a yellow hard hat, an orange "
        "hi-vis vest over a blue shirt, grey cargo trousers with a tool belt, brown work boots; hauling a big "
        "coil of blue network cable over one shoulder, the other fist raised, feet wide apart.",
    'kid_scientist_front': "A small kid-scientist trainer (a child, shorter than the others): messy red "
        "hair with goggles pushed up on the forehead, an oversized white lab coat with rolled sleeves, a "
        "green T-shirt, brown shorts, red sneakers; holding up a bubbling green test tube triumphantly, the "
        "other fist pumped.",
    'ninja_student_front': "A young dojo-student trainer: spiky brown hair with a long red headband, a navy "
        "martial-arts gi with a brown belt, bare feet in sandals; a low dynamic fighting stance, one palm "
        "thrust forward, the other fist drawn back.",
    'hiker_front': "A big burly hiker trainer: a bushy brown beard, a red cap, a green-and-orange plaid "
        "shirt, brown trousers, heavy boots, a huge khaki backpack with a rolled sleeping mat; one fist "
        "raised in a cheerful flex, the other hand on a wooden walking stick, feet wide apart.",
    'commuter_f_front': "A busy commuter trainer: a short black bob, a beige trench coat, a cream tote "
        "bag, dark trousers, dark shoes; striding forward with a takeaway coffee cup held up in one hand and "
        "a closed blue umbrella swinging in the other.",
}


BACK = ("A horizontal strip of FOUR separate frames of the same original character, evenly spaced side by "
        "side with clear magenta gaps between them, for a GBA-era monster-collecting RPG battle screen: the "
        "player seen FROM BEHIND (back view, we see the back of his head, never his face), cropped at the "
        "upper thighs, as large as the frame, the same scale and position in every frame. He is a teenage "
        "boy: dark navy-blue tousled hair in a few big clean locks (not spiky noise), teal headphones round "
        "the neck, an orange hoodie with the hood down, blue jeans. Frame 1: standing ready, arms relaxed. "
        "Frame 2: winding up, his right arm bent back beside his head holding " + ORB + ". Frame 3: the "
        "throw, right arm stretched up and forward, hand open, the orb just leaving it. Frame 4: follow-"
        "through, right arm swung down across his body, leaning forward. Same construction as the attached "
        "style anchor: big readable shapes, 3-tone cel shading, few fold lines, coloured dark outlines; the "
        "head is about a third of the visible figure height.")


# ---- round 2: pose VARIETY (critique: everyone stood in the same lunge) and bigger heads.
LEAD3 = ("ONE original character, a full-body battle trainer sprite for a GBA-era monster-collecting RPG, "
         "whole figure from hair to shoes, facing the viewer, turned slightly to the left. CONSTRUCTION: "
         "a big readable head (a quarter of the full height or a little more, about 4 heads tall in total), "
         "a solid torso, legs no longer than half the height, normal-sized shoes clearly visible, hands "
         "readable and held clear of the face. Draw it in the line and shading style of the attached boy in "
         "the red bandana (coloured dark outlines, big flat shapes, 3-tone cel shading, few fold lines) but "
         "NOT his pose: use exactly the pose described below. The other attached sprite gives only the "
         "character's identity (hair, outfit, colours, age). Bold expressive face: large dark eyes with a "
         "white highlight, clear eyebrows, the expression described. ")
POSE3 = {
    'trainer_f_front': "A cheerful young girl trainer: shoulder-length brown hair under a red beret, a blue "
        "sailor-collar top with a red neckerchief, a pleated white skirt, dark shoes. Pose: a playful skip, one "
        "knee lifted, winking, holding " + ORB + " out toward the viewer at arm's length.",
    'yilong_front': "Yilong, the player's cocky teenage rival: messy spiky dark brown hair, an open dark "
        "charcoal bomber jacket with a small white star-and-comet patch over a black T-shirt, grey jeans, "
        "chunky white sneakers. Pose: leaning back with swagger, weight on one leg, one hand deep in his "
        "jacket pocket, the other hand flipping " + ORB + " up beside his shoulder; a smug lopsided smirk, "
        "one eyebrow raised.",
    'player_front': "The hero, a friendly teenage boy: dark navy-blue spiky tousled hair, an orange hoodie, "
        "teal headphones round his neck, blue jeans, red-and-white sneakers. Pose: standing relaxed and upright, "
        "feet a little apart, one hand raised high in an eager wave, the other thumb hooked in his hoodie "
        "pocket; a big open smile. Tall frame: the whole figure will be shown 64 by 96 pixels.",
    'rumelhart_front': "Gym Leader Rumelhart, a patient kind schoolteacher in his fifties: short tidy "
        "grey-brown hair, a mustard-yellow cardigan over a white shirt, brown slacks, brown shoes. Pose: standing "
        "upright and calm, holding a dark green chalk slate against his chest with one arm, the slate showing "
        "three white chalk circles linked by arrows; writing on it with a stick of white chalk in the other "
        "hand; a warm teacher's smile.",
    'shannon_front': "Gym Leader Shannon, a playful middle-aged tinkerer: wavy greying hair, a dark green "
        "waistcoat over a white shirt with rolled sleeves, a red bow tie, grey trousers. Pose: balanced upright "
        "on a small unicycle (the wheel small, his body large and close to the viewer), juggling three balls "
        "(red, blue, yellow) just above his hands; a delighted grin.",
    'bengio_front': "Gym Leader Bengio, a gentle thoughtful professor in his sixties: short curly grey hair, "
        "thick dark eyebrows, an olive-green field jacket over a white shirt, a red scarf, brown trousers. Pose: "
        "standing upright, reading an open red book held in both hands at chest height, glancing up at the "
        "viewer over it with a gentle closed-mouth smile.",
    'ioffe_front': "Gym Leader Ioffe, a friendly engineer in his thirties: short brown hair, a light blue "
        "shirt with rolled sleeves under a grey utility vest, khaki trousers. Pose: standing straight, one hand "
        "on his hip, the other hand raised overhead balancing a neat tower of four equal blue blocks on his "
        "palm; a focused confident look.",
    'hinton_front': "Gym Leader Hinton, a tall kind grandfatherly scholar in his seventies, master of the "
        "dojo: short neat white hair, a navy-blue martial-arts gi with a black belt, a long grey scarf. Pose: "
        "standing tall and dignified, feet together, arms calmly folded across his chest; a serene, knowing "
        "half-smile, eyes slightly narrowed.",
    'vandenoord_front': "Gym Leader van den Oord, an upbeat young researcher: curly blond hair, short blond "
        "beard, big orange headphones round his neck, a teal sweater with a white sound-wave stripe, dark "
        "jeans, orange sneakers. Pose: a relaxed step to the side, holding a silver tuning fork out at arm's "
        "length with little sound arcs, the other hand in his pocket; eyes closed, enjoying the sound.",
    'vaswani_front': "Gym Leader Vaswani, a calm confident researcher: short dark curly hair, a neat short "
        "dark beard (well-groomed, warm brown, not black), a long olive-green coat over a white shirt, a mustard "
        "scarf. Pose: standing upright, holding a small brass stage spotlight high above his head with one hand, "
        "its pale yellow beam slanting down beside him; the other hand in his coat pocket; a calm smile.",
    'sennrich_front': "Gym Leader Sennrich, a cheerful letterpress printer: short brown hair, a white shirt "
        "with rolled sleeves under a brown leather apron, grey trousers, brown boots. Pose: standing upright "
        "holding a big shallow wooden type tray in both hands at chest height, tilted toward the viewer so we "
        "see LARGE light-wood letter blocks in it with dark letters; a proud grin.",
    'radford_front': "Frontier Four member Radford, a laid-back young researcher: messy light brown hair, a "
        "long steel-blue coat over a black T-shirt, dark jeans, white sneakers. Pose: half-turned away, looking "
        "back over his shoulder at the viewer, one hand in his coat pocket, the other holding a long paper "
        "scroll of text that unrolls down to the floor; an easy smile.",
    'howard_front': "Frontier Four member Howard, a practical upbeat teacher-hacker: short spiky LIGHT BLOND "
        "hair (clearly hair, pale yellow, not skin coloured), round glasses, an orange zip jacket over a white "
        "T-shirt, blue jeans, white sneakers. Pose: leaning on a big wrench planted on the ground like a cane, "
        "the other hand giving a thumbs up; a friendly grin.",
    'li_front': "Frontier Four member Li, a warm, poised woman researcher: long dark hair in a low ponytail, "
        "a long red coat, black trousers, dark shoes. Pose: mid-step toward the viewer, raising a small instant "
        "camera to frame a shot, a printed photo held between two fingers of the other hand; a bright smile.",
    'russell_front': "Frontier Four member Russell, a distinguished friendly professor in his sixties: neat "
        "white hair, a navy-blue suit, white shirt, blue tie, brown shoes. Pose: standing upright, a thick green "
        "textbook tucked under one arm, the other hand raised with the index finger up as he makes a point; "
        "eyebrows raised, a patient smile.",
    'turing_front': "Turing, a legendary friendly mathematician from the 1940s: neat dark brown hair, a brown "
        "leather jacket over a cream shirt and tie, grey trousers, brown shoes. Pose: an easy upright jogging "
        "step, a long cream paper tape with small square cells draped round his neck like a scarf, one hand "
        "holding its end up to read it; a curious, focused look.",
    'director_norm_front': "Director Norm, the polished corporate villain of Team Overfit: slicked grey hair, "
        "a light-blue shirt, dark tie, grey trousers, black shoes. Pose: standing composed and officious, feet "
        "together, one hand behind his back, a tablet with a rising chart tucked under the other arm; chin "
        "raised, a thin superior smirk.",
    'overfit_admin_front': "Admin Tally of Team Overfit: slicked blond hair, a long white coat with gold trim "
        "and gold epaulettes, dark trousers, black boots. Pose: standing tall, arms crossed, a closed gold fan "
        "in one hand resting on his arm; looking down his nose with a cold smile.",
    'admin_margin_front': "Admin Margin of Team Overfit: a sleek dark low bun with a side fringe, a black "
        "headset with a mic boom, a white-and-gold admin blazer, dark trousers, black boots, a teal wristwatch. "
        "Pose: standing straight, studying a gold clipboard held in front of her, one finger pressed to her "
        "headset; a cool, focused expression.",
    'overfit_grunt_m_front': "A Team Overfit grunt: brown hair under a white headband, a white tracksuit with "
        "gold stripes, white sneakers. Pose: a cocky crouch, one knee bent low, pointing straight at the viewer, "
        "the other hand holding " + ORB + "; a toothy sneer.",
    'overfit_grunt_f_front': "A Team Overfit grunt: a high red ponytail, a white jacket with gold stripes, "
        "black leggings, white sneakers. Pose: weight on one hip, one hand on her hip, holding a gold smartphone "
        "up to take a selfie, making a peace sign; a smug pout.",
    'ace_m_front': "A grad-student trainer: neat teal hair, a navy blazer with a white stripe, cream trousers, "
        "navy shoes, a messenger bag. Pose: hurrying forward mid-stride holding an open laptop on one forearm "
        "and pointing at its screen; an excited, surprised open mouth.",
    'ace_f_front': "A grad-student trainer: long blonde hair with a navy hairband, a navy-and-white academic "
        "jacket, a navy pleated skirt, dark tights, white boots. Pose: standing with one hand on her hip, the "
        "other hand flicking her long hair back, " + ORB + " clipped at her belt; a confident smile.",
    'scholar_front': "A researcher trainer: short brown hair, round glasses, a mustard sweater vest over a "
        "white shirt, brown trousers. Pose: walking while reading, nose in an open book held up in both hands, "
        "two more books tucked under one arm; absorbed and serious.",
    'engineer_front': "A data-centre engineer trainer: curly dark hair under a yellow hard hat, an orange "
        "hi-vis vest over a blue shirt, grey cargo trousers with a tool belt, brown work boots. Pose: kneeling on "
        "one knee, plugging a blue network cable into a small grey server box on the ground, looking up at the "
        "viewer with a grin.",
    'kid_scientist_front': "A small kid-scientist trainer (a child, shorter than adults): messy red hair, "
        "goggles pushed up on the forehead, an oversized white lab coat, a green T-shirt, brown shorts, red "
        "sneakers. Pose: jumping in the air with joy, both feet off the ground, holding a bubbling green test "
        "tube up high; mouth wide open in delight.",
    'ninja_student_front': "A young dojo-student trainer: spiky brown hair with a long red headband, a navy "
        "martial-arts gi with a brown belt, sandals. Pose: a high side kick, one leg raised high, arms guarding; "
        "fierce focus.",
    'hiker_front': "A big burly hiker trainer: a short trimmed brown beard, a red cap, a green-and-orange "
        "plaid shirt, brown trousers, heavy boots, a huge khaki backpack. Pose: standing tall, one hand shading "
        "his eyes as he looks into the distance, the other hand on a wooden walking stick; a big friendly open "
        "smile with clearly visible eyes.",
    'commuter_f_front': "A busy commuter trainer: a short black bob, a beige trench coat, a cream tote bag, "
        "dark trousers, dark shoes. Pose: walking briskly mid-step, reading her phone, a takeaway coffee in the "
        "other hand; a slightly surprised look up at the viewer.",
}


# ---- round 3 (critic): original costumes for the generic trainers, wider/open poses for the
# narrow leaders and villains, and the four unused old-style portraits brought to the standard.
POSE4 = {
    'trainer_m_front': "A youngster trainer (an original design): short dark-brown hair under a grey knitted "
        "beanie, a teal windbreaker with a white zip over a grey T-shirt, dark grey cargo shorts, chunky "
        "yellow sneakers. Pose: an energetic forward lunge throwing " + ORB + " with one hand, the other fist "
        "pumped; an eager open-mouthed shout.",
    'trainer_f_front': "A lass trainer (an original design, no cap, no bandana): long dark hair in two low "
        "loose braids tied with yellow ties, a mint-green hooded rain jacket open over a mustard striped top, "
        "denim overall shorts, white socks and teal sneakers. Pose: a playful skip, one knee lifted, holding "
        + ORB + " out toward the viewer; a wide happy smile.",
    'ace_f_front': "A grad-student trainer: long blonde hair with a navy hairband, a modern navy track jacket "
        "with two white stripes on the sleeves (zipped, no collar flaps), a short navy pleated skirt, dark "
        "tights, white trainers. Pose: standing with one hand on her hip, the other hand flicking her long hair "
        "back, " + ORB + " clipped at her belt; a confident smile.",
    'hinton_front': "Gym Leader Hinton, a tall kind grandfatherly scholar in his seventies, master of the "
        "dojo: short neat white hair, a navy-blue martial-arts gi with wide sleeves and a black belt, a long "
        "grey scarf. Pose: standing tall and dignified, feet apart, one arm raised to the side with the open "
        "palm toward the viewer in a calm teacher's gesture, the other hand at his belt; a gentle smile. A "
        "broad silhouette: the raised arm and wide sleeves spread out from the body.",
    'director_norm_front': "Director Norm, the polished corporate villain of Team Overfit: a short, round, "
        "well-fed man, slicked grey hair, rectangular glasses, a light-blue shirt stretched over his belly, a dark "
        "tie, grey trousers, black shoes. Pose: one hand on his hip, the other arm held straight out to the side "
        "showing a tablet with a rising bar chart; a smug superior smile.",
    'overfit_admin_front': "Admin Tally of Team Overfit: slicked-back blond hair with volume, a long white "
        "coat with gold trim and gold epaulettes that flares wide at the hem like a cape, dark trousers, black "
        "boots. Pose: one hand on his hip pushing the coat back, the other hand snapping a gold paper fan open "
        "beside his face; a cold confident smile. Head large and the face clearly visible.",
    'sennrich_front': "Gym Leader Sennrich, a cheerful letterpress printer: short brown hair, a white shirt "
        "with rolled sleeves under a brown leather apron, grey trousers, brown boots. Pose: standing with one "
        "hand on his hip, the other hand holding up beside his head ONE large wooden letterpress type block "
        "(a light-wood cube with a big dark letter A on its face); a proud grin. Both hands visible.",
    'rumelhart_front': "Gym Leader Rumelhart, a patient kind schoolteacher in his fifties: short tidy "
        "grey-brown hair, a mustard-yellow cardigan over a white shirt, brown slacks, brown shoes. Pose: "
        "standing upright, holding a dark green chalk slate OUT to the side at arm's length (arm at 45 degrees "
        "away from the body) to show it, the slate showing three thick white chalk circles linked by arrows; "
        "the other hand raised holding a stick of chalk; a warm teacher's smile.",
    'rival_front': "Dana, a sporty teenage girl trainer (an original design): short orange hair, a white "
        "sports visor, a teal zip track top, black leggings, white-and-teal running shoes. Pose: arms crossed, "
        "weight on one leg, a confident grin.",
    'kaiming_front': "A visiting researcher, a kind young man in his thirties: short neat black hair, thin "
        "rectangular glasses, a navy shirt with rolled sleeves, khaki trousers, dark shoes. Pose: standing "
        "relaxed, holding a rolled poster under one arm, the other hand raised in a small friendly wave; a "
        "warm smile.",
    'sensei_cmp_front': "Sensei, an old dojo master (an original design): bald head, a long white beard, a "
        "white martial-arts top, wide dark-navy hakama trousers, sandals. Pose: standing calmly, holding a "
        "wooden practice sword upright in front of him with both hands; serene closed eyes and a small smile.",
    'commuter_m_front': "Sanjay, a busy commuter (an original design): short neat black hair, warm "
        "medium-brown skin, a tan trench coat open over a dark charcoal shirt, dark navy trousers, brown "
        "shoes, a slim brown messenger bag. Pose: mid-step, raising his left wrist to check his wristwatch, "
        "a steel travel mug in the other hand; a slightly harried frown.",
    'tess_front': "Tess, a young test engineer (an original design): shoulder-length brown hair, round "
        "glasses, a teal parka open over a dark T-shirt, a lanyard with a badge, dark jeans, brown boots. Pose: "
        "holding a light-grey tablet out to the side and tapping it with a finger; a focused little smile.",
}


def gen4(key, force=False):
    import imagegen
    refs = [os.path.join(REFS2, 'anchor_trainer_m.png')] + ([ref(key)] if os.path.exists(ref(key)) else [])
    friendly = FRIENDLY if key in ('hinton_front', 'sennrich_front', 'rumelhart_front', 'kaiming_front') else ''
    return imagegen.generate('spr4_' + key, LEAD3 + POSE4[key] + friendly, refs, force)


def gen3(key, force=False):
    import imagegen
    refs = [os.path.join(REFS2, 'anchor_trainer_m.png'), ref(key)]
    return imagegen.generate('spr3_' + key, LEAD3 + POSE3[key] + FRIENDLY_IF.get(key, ''), refs, force)


FRIENDLY_IF = {k: FRIENDLY for k in ('rumelhart_front', 'shannon_front', 'bengio_front', 'ioffe_front',
                                     'hinton_front', 'vandenoord_front', 'vaswani_front', 'sennrich_front',
                                     'radford_front', 'howard_front', 'li_front', 'russell_front', 'turing_front')}


def ref(key):
    return os.path.join(REFS2, key + '_6x.png')


def gen(key, force=False):
    import imagegen
    if key == 'trainer_back':
        return imagegen.generate('spr2_trainer_back', BACK, [os.path.join(REFS2, 'anchor_trainer_m.png'),
                                                         ref('trainer_back')], force)
    refs = [os.path.join(REFS2, 'anchor_trainer_m.png')]
    if key != 'trainer_m_front':
        refs.append(ref(key))
    return imagegen.generate('spr2_' + key, LEAD + GEN[key], refs, force)


if __name__ == '__main__':
    force = '--force' in sys.argv
    fn = gen4 if '--r3' in sys.argv else gen3 if '--r2' in sys.argv else gen
    for k in [a for a in sys.argv[1:] if not a.startswith('--')]:
        try:
            print(k, fn(k, force), flush=True)
        except Exception as e:  # keep the lane going
            print(k, 'FAILED', e, flush=True)
