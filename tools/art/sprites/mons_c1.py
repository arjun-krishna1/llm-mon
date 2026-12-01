"""Creature sprites, overhaul 2, first half of the roster (SPR-C1: roster.ts species 0-53).

Runs after mons.py / mons2.py / polish.py / icons.py in build.py and rewrites the
mons/<id>_{front,back,icon}.png of the species in ROSTER_C1:

    python3 tools/art/sprites/mons_c1.py                 # all C1 species
    python3 tools/art/sprites/mons_c1.py glm claude_fable
    python3 tools/art/sprites/mons_c1.py --gen ID [front|back] [--force]   # spends quota

Per species one of three routes (ROUTE):
  * 'redraw'  : a NEW source generated for 64px pixel sprites (PROMPTS below, raw files
                tools/art/gen/raw/c1_<id>_{front,back}.png) reduced with mons2.reduce_mode,
                then cleaned.
  * 'clean'   : the sprite built by mons.py / mons2.py is cleaned at native size
                (clean2.clean: <=15 colours, coloured outline, speckle, silhouette).
  * 'keep'    : untouched.
then hand-placed pixels (FACE / BACK_PX) and a baseline fix. Every source of the previous
pass is in tools/art/sprites/archive/<id>_<kind>.png.
"""
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import clean2 as C  # noqa: E402
import mons as M  # noqa: E402
import mons2 as M2  # noqa: E402
from common import SPRITES, ROOT, save  # noqa: E402

GEN_RAW = M.GEN_RAW
MONS = os.path.join(SPRITES, 'mons')

# prompt pieces written for 64x64 pixel sprites (not paintings)
PIX = ("A single original monster-RPG creature drawn as a 64x64-pixel GBA battle sprite, shown "
       "enlarged so every pixel is a crisp square block. It must read at 64 pixels: one big bold "
       "silhouette, chunky limbs, a big head with large two-tone eyes with a white glint and a "
       "clear small mouth, a few big flat colour areas, each material shaded with exactly three "
       "hue-shifted tones (cool shadow, base, warm highlight), at most 15 colours in total, a 1-pixel "
       "dark COLOURED outline (dark tone of each material, never pure black), light from the top-left, "
       "no fine fur strokes, no hair-thin lines, no tiny floating particles, no gradients, no dithering, "
       "no anti-aliasing. Not a copy of any existing monster-game creature. ")
FRONT = ("Full body, 3/4 front view facing LEFT, standing on the ground, centred, filling the frame. ")
BACK = ("Its BACK sprite: the SAME creature as the attached image (identical colours, markings, "
        "proportions and features), now seen from BEHIND in a 3/4 rear view, facing away from the "
        "viewer toward the upper right, as the player's own creature in a monster-RPG battle. "
        "Head, ears, back, tail and hind legs visible; no face visible (at most an ear or cheek edge). "
        "Large and close to the camera, the lower body may be cut off by the bottom edge. ")

# id -> dict(p=front prompt, ref=list of reference raw paths, back_p=optional back prompt)
PROMPTS = {
    'claude_sonnet': dict(ref=['spr_claude_fable_front'], p=(
        "The middle evolution of a small black fox-kirin starter (the attached image): the SAME "
        "species grown larger, longer-legged and graceful, like a black fox crossed with a lynx. "
        "Glossy black coat, a big cream flame-shaped mane flowing from the head down the spine, "
        "tall black lynx ears with cream tufts, a cream chest ruff, a long cream flame tail, "
        "three bold gold spiral runes on the shoulder and haunch, a small orange gem on the brow, "
        "calm large orange eyes, cream paws. Standing, one forepaw raised. Palette: black (blue-black "
        "shadows, warm grey highlight), cream (tan shadow), gold, orange.")),
    'glm_plus': dict(ref=['spr_glm_front'], p=(
        "The middle evolution of the small indigo-and-jade kirin cub in the attached image: the SAME "
        "species grown into a proud long-legged qilin. Deep indigo body, a big flowing violet mane, "
        "two short gold antler horns, a jade leafy tail like a plume, gold hooves, three or four "
        "bold gold dots on its flank joined by thick gold lines (a simple constellation graph), "
        "bright green eyes. Trotting pose, one foreleg raised. Palette: indigo, violet, jade green, "
        "gold, a touch of ice blue.")),
    'gpt_5_5_thinking': dict(ref=['spr_gpt_5_5_front'], p=(
        "The middle evolution of the teal-and-cream fox-dragon in the attached image: the SAME species, "
        "now dog-sized and sitting upright in a thinking pose, chin resting on one raised paw, big "
        "thoughtful cyan eyes. Cream face and huge cream ears with teal inner patterns, teal body with "
        "cream swirl markings, small teal wings folded on its back with gold tips, a ring of four "
        "small gold glyph circles floating around its head like a halo, its long ribbon tail curled "
        "into a question-mark shape. Palette: teal, cream, cyan, a little gold.")),
}

AI = os.path.join(ROOT, 'public', 'assets', 'llmmon', 'sprites-ai')
REDRAW = ("REDRAW the creature in the attached image as a much cleaner, simpler 64-pixel sprite: the SAME "
          "species, colours, markings and key features, but bigger shapes and fewer details. ")
PROMPTS.update({
    'glm': dict(ref=['spr_glm_front'], p=REDRAW + (
        "A small, round, cheerful kirin cub, the starter of its line: deep indigo body, a big fluffy "
        "jade-green leafy mane around its head and a fluffy jade leaf-plume tail, violet inner ears, two "
        "short gold horn nubs, a few bold gold constellation dots on its flank, gold hooves, big bright "
        "green eyes, a happy open mouth. Standing, chest out. Palette: indigo, jade green, violet, gold.")),
    'glm_max': dict(ref=['c1_glm_plus_front', os.path.join(AI, 'glm-52-max.png')], p=(
        "The final evolution of the indigo qilin in the FIRST attached image, keeping the three-headed "
        "dragon idea of the second: a big powerful three-headed qilin-dragon. Three proud dragon heads "
        "on strong necks, each with a violet mane, gold horns and bright green eyes; deep indigo body "
        "armoured with ice-blue crystal scales; a thick gold graph of node-dots joined by gold lines "
        "across its flanks; a big jade leaf-plume tail; gold hooves. Planted heavy standing pose that "
        "fills the frame. Palette: indigo, ice blue, violet, jade, gold.")),
    'claude_opus': dict(ref=['c1_claude_sonnet_front', os.path.join(AI, 'claude-opus-47-max.png')], p=(
        "The final evolution of the black fox-kirin in the FIRST attached image, keeping the tortoise "
        "idea of the second: a great, slow, bulky tortoise-kirin. The fox-kirin's black head with tall "
        "lynx ears, a small orange brow gem and calm orange eyes, a cream flame mane at the neck; a heavy "
        "black body on four thick legs with cream paws; on its back a huge domed shell of bronze plates "
        "like stacked rune tablets, each plate engraved with a bold gold spiral; a cream flame smoulders "
        "along the shell rim; a short cream flame tail. Wise and calm, filling the frame. Palette: black, "
        "cream, gold, bronze, orange.")),
    'gpt_5_5_xhigh': dict(ref=['c1_gpt_5_5_thinking_front', os.path.join(AI, 'gpt-55-xhigh.png')], p=(
        "The final evolution of the teal-and-cream fox-dragon in the FIRST attached image, keeping the "
        "winged-dragon idea of the second: a large, powerful winged fox-dragon standing on four legs. "
        "Cream face and long cream ears with teal inner patterns, big fierce cyan eyes, teal body with "
        "cream swirl markings and a cream chest, two big spread teal wings with gold edges, a floating "
        "crown of three gold glyph circles above its head, a long ribbon tail ending in a curl. "
        "Wide-wing pose. Palette: teal, cream, cyan, gold.")),
    'claude_haiku': dict(ref=[os.path.join(AI, 'claude-45-haiku.png'), 'c1_claude_sonnet_front'], p=REDRAW + (
        "Redraw the lynx of the FIRST attached image so it fits the line of the SECOND (its evolution): "
        "a small, lean, swift amber lynx: warm amber-orange coat, cream muzzle, chest and paws, tall "
        "lynx ears with black tufts, a cream cheek ruff, a short cream-tipped tail, thin gold rune "
        "bands around its lower legs, a small orange brow gem, big calm orange eyes. Mid-stride, light "
        "on its feet. Palette: amber orange, cream, dark brown, gold.")),
    'mistral_medium': dict(ref=['mon_mistral_small_front', os.path.join(AI, 'mistral-medium-35.png')], p=(
        "The evolution of the orange wind-fox kit in the FIRST attached image (the colours and ears of the "
        "second): a lean orange wind-imp fox, front facing the viewer's left: orange body with cream "
        "chest and muzzle, very long pointed ears swept back, sly amber eyes, a long whipping scarf-like "
        "wind tail curling behind it, cream wind-swirl marks on its flanks. Running pose. Palette: orange, "
        "cream, rust, pale sky-blue wind accents.")),
    'command_a': dict(ref=['mon_command_r_front', os.path.join(AI, 'command-a-plus.png')], p=(
        "The evolution of the golden fawn in the FIRST attached image: a proud golden stag. Gold coat "
        "with cream belly and muzzle, tall branching antlers whose tips each carry a small glowing cream "
        "index-card rune, a satchel strap of light across its chest with a small teal book bag, big "
        "calm brown eyes, warm brown hooves. Standing tall, alert. Palette: gold, cream, warm brown, teal.")),
    'gemini_pro': dict(ref=[os.path.join(AI, 'gemini-35-flash.png')], p=(
        "The evolution of the crystal manta in the attached image: a twin-bodied sky ray, two mirrored "
        "pale-blue crystal mantas joined at their wingtips into one wide wing, each with a friendly face "
        "and big dark eyes, sharing one long whip tail that ends in a small star. Rune fins with tiny "
        "glyphs. Gliding pose, wings spread across the full width. Palette: deep blue, sky blue, pale "
        "cyan, white, a touch of pink.")),
    'grok': dict(ref=['mon_grok_front'], p=REDRAW + (
        "A sleek, cheeky midnight-blue raven creature: glossy blue-black body and wings, a pale silver "
        "chest, a swept-back crest of silver-lilac feathers, one big glinting cyan eye, a smirking open "
        "beak, a few big silver star dots on the wings, a long glowing icy-cyan comet tail streaming "
        "behind. Perched upright, one wing flared. Palette: midnight blue, silver, lilac, icy cyan.")),
    'grok_heavy': dict(ref=['c1_grok_front'], p=(
        "The evolution of the raven in the attached image: a big storm-crow, glaring head-on, wings "
        "half-raised wide. Two smaller ghostly ice-blue raven heads grow out of the edge of each wing "
        "(several minds at once); ice-blue rune feathers along the wing tips; a crest of lilac "
        "lightning; one big fierce cyan eye; silver chest. Palette: midnight blue, silver, lilac, ice.")),
    'deepseek_flash': dict(ref=[os.path.join(AI, 'deepseek-v4-flash-max.png')], p=REDRAW + (
        "A sleek dark-blue lionfish-dragon fish swimming fast: a dragon-like head with a big glowing "
        "cyan eye, a white belly, a big fan of long fin rays like a lionfish, banded deep blue and "
        "glowing cyan, swept back by its speed, a short forked tail. Floating just above the ground. "
        "Palette: navy, royal blue, cyan, white.")),
    'deepseek_pro': dict(ref=['c1_deepseek_flash_front', os.path.join(AI, 'deepseek-v4-pro-max.png')], p=(
        "The evolution of the lionfish-dragon in the FIRST attached image (the serpent of the second): a "
        "deep navy sea serpent coiled upright in a big S, a frilled dragon head with big wise cyan eyes, "
        "glowing cyan rune spines along its back, pale gold belly bands, lionfish fin rays at the neck. "
        "Palette: navy, royal blue, cyan, pale gold.")),
    'kimi': dict(ref=[os.path.join(AI, 'kimi-k26.png')], p=REDRAW + (
        "A small lilac moon-moth dragon: soft lilac furry dragon body, two huge crescent-moon-shaped "
        "wings in lilac and violet with gold rims and a few gold moon marks, feathery antennae, big "
        "violet eyes, a long tail ending in a little crescent. Hovering. Palette: lilac, violet, cream, gold.")),
    'qwen_max': dict(ref=['mon_qwen_front'], p=(
        "The evolution of the violet dragon pup in the attached image: a long lantern-dragon in a "
        "compact S-curve with a BIG head: violet body ringed with four bold amber rune bands, amber horns, "
        "two whisker-ribbons ending in glowing glyph dots, small jade fins, big amber eyes, gold trim. "
        "Flying pose. Palette: violet, amber, jade, gold.")),
    'mlp': dict(ref=['mon_perceptron_front'], p=(
        "The evolution of the firefly-beetle in the attached image: a colony creature, a lantern-shaped "
        "cluster of firefly-beetles: one big beetle in the middle with a big friendly face and big eyes, "
        "three small beetles above and three below, all joined by thick glowing gold threads into one "
        "body, their tail-lights glowing. Hovering. Palette: brass, gold, warm cream, glowing yellow.")),
    'adam': dict(ref=['mon_adam_front'], p=REDRAW + (
        "An upright armoured anteater-knight: long snout, small bright eyes, warm brown plate armour "
        "with glowing mint seams, each plate a slightly different brightness, a long armoured tail with "
        "two glowing mint rings orbiting it, balanced fighting stance with claws ready. Palette: brown, "
        "tan, mint, gold.")),
    'adamw': dict(ref=['c1_adam_front'], p=(
        "The SAME armoured anteater-knight as the attached image in lighter, trimmed armour: fewer, "
        "thinner plates with silver edges, calm upright pose holding a short staff with a mint gem, a few "
        "small mint rune leaves falling away from it. Palette: brown, tan, mint, silver.")),
    'mistral_large': dict(ref=['c1_mistral_medium_front', 'mon_mistral_large_front'], p=(
        "The final evolution of the orange wind-fox in the FIRST attached image (the idea of the "
        "second): a great orange storm-wolf, head raised in a howl, cream chest and muzzle, long swept "
        "ears, its hind body dissolving into a slate-blue cyclone swirl from the hips down, a long "
        "orange wind-banner tail, cream wind-swirl marks on the shoulders. Palette: orange, cream, rust, "
        "slate blue.")),
    'transformer_base': dict(ref=['mon_transformer_base_front'], p=REDRAW + (
        "A sleek white mustelid-dragon sitting tall: white fur with ice-blue stripes, small white "
        "wings, a long fluffy tail, big ice-blue eyes, a gold collar; four floating gold-rimmed rune "
        "orbs around it joined by thin gold beams into a ring. Palette: white, ice blue, gold, navy.")),
    'claude_fable': dict(ref=['spr_claude_fable_front', 'c1_claude_sonnet_front'], p=REDRAW + (
        "Redraw the FIRST attached creature (the starter) so it clearly is the young form of the SECOND "
        "(its evolution), in the same clean sprite style: a small, chunky black fox-kirin cub with a big "
        "head, a big cream flame-shaped mane curling up from its head and around its neck, short black "
        "ears with cream tips, a small orange diamond gem on its brow, big watchful orange eyes with a "
        "white glint, a small smile, two bold gold spiral runes on its shoulder and haunch, cream paws, "
        "a fluffy cream flame tail. Standing alert. Palette: black (blue-black shadows), cream (tan "
        "shadows), gold, orange.")),
    'gpt_5_5': dict(ref=['spr_gpt_5_5_front', 'c1_gpt_5_5_thinking_front'], p=REDRAW + (
        "Redraw the FIRST attached creature (the starter) in the same clean sprite style as the SECOND "
        "(its evolution): a slender teal-and-cream fox-dragon standing on four legs: cream face, big "
        "cyan eyes with a white glint, huge long cream ears with teal inner patterns, a teal crest, teal "
        "body with bold cream swirl markings, cream paws, a long teal ribbon tail curling into a loop "
        "at the end. Alert, friendly. Palette: teal, cream, cyan, a little gold.")),
})


# ---------------------------------------------------------------- round 2 (lead critique) ----
SIMPLE = ("Keep it SIMPLE: one clear head with a readable face (eyes in a lighter value than the "
          "surrounding fur), large flat colour areas, markings as 2-4 deliberate bold shapes (never "
          "scattered dots or flecks), manes and tails as 3-5 big locks, body / limbs / tail separated by "
          "value. ")


def _r(sid):   # the old source painting of a species (identity reference)
    if sid in M.SPECIES and 'ai' in M.SPECIES[sid]:
        return os.path.join(AI, M.SPECIES[sid]['ai'] + '.png')
    if sid in M.SPECIES and 'gen' in M.SPECIES[sid]:
        return M.SPECIES[sid]['gen'] + '_front'
    return 'mon_%s_front' % sid


R2 = {   # id -> (extra refs, description); prompt = REDRAW + SIMPLE + description
    'glm_plus': (['c1_glm_front'], "The middle evolution of the small indigo kirin cub in the attached "
                 "image: a proud long-legged qilin with ONE clear head in profile facing left: deep indigo "
                 "face with a big bright green eye with a white glint, two short gold horns, a violet mane "
                 "of four big locks flowing back from the head, a jade leaf-plume tail of three big leaves, "
                 "three bold gold constellation dots on the flank joined by two thick gold lines, gold "
                 "hooves. Trotting pose, one foreleg raised. Palette: indigo, violet, jade, gold."),
    'glm_max': (['c1_glm_plus_front'], "The final evolution of the indigo qilin in the attached image: a big "
                "three-headed qilin-dragon whose three heads clearly READ as three: three separate long necks "
                "fanning out (left, up, right) with sky between them, each head a lighter ice-blue face with "
                "one big green eye with a white glint, gold horns and a violet mane of two big locks; deep "
                "indigo body with a few large ice-blue crystal plates on the shoulders, one bold gold graph "
                "of three dots joined by thick lines on the flank, a jade leaf-plume tail of three big leaves, "
                "gold hooves. Heavy standing pose filling the frame. Palette: indigo, ice blue, violet, jade, gold."),
    'grok': ([], "A sleek cheeky raven creature: a LIGHT silver-lilac head with one big glinting cyan eye and "
             "a pale silver beak in a smirk, a swept-back crest of three big lilac feathers, midnight-blue "
             "body, wings a lighter royal blue than the body with exactly four small white star sparkles, "
             "pale silver chest, a long glowing icy-cyan comet tail of three big flame locks. Perched, one "
             "wing flared. Palette: midnight blue, royal blue, silver-lilac, icy cyan."),
    'grok_heavy': (['c1_grok_front'], "The evolution of the raven in the attached image: a big storm-crow "
                   "glaring head-on, wings raised wide: a LIGHT silver-lilac head with one big fierce cyan "
                   "eye and a pale beak, a crest of lilac lightning, midnight-blue body, royal-blue wings "
                   "lighter than the body, one ghostly ice-blue raven head at the tip of each wing, exactly "
                   "six white star sparkles, ice-blue wing tips. Palette: midnight, royal blue, lilac, ice."),
    'gemini_pro': ([os.path.join(AI, 'gemini-35-flash.png')], "The evolution of the crystal manta in the "
                   "attached image: two pale-blue crystal mantas side by side joined at one wingtip, each with "
                   "a BIG friendly face (two big dark eyes with white glints, small smile) taking up most of "
                   "its body, sharing one long whip tail ending in a star. Gliding. Palette: deep blue, sky "
                   "blue, pale cyan, white, a touch of pink."),
    'qwen_max': (['c1_qwen_front'], "The evolution of the violet dragon pup in the attached image: a lantern-"
                 "dragon with a BIG head (big amber eye with glint, amber horns, two whisker ribbons ending in "
                 "a glowing dot) and a thick violet body in ONE simple S-curve, ringed by three bold amber "
                 "bands, small jade fins, a tail tip like a lantern. Palette: violet, amber, jade, gold."),
    'adam': ([], "An upright armoured anteater-knight: long snout, big bright eye with glint, a few LARGE "
             "smooth warm-brown armour plates (shoulder, chest, thigh) with thin glowing mint seams, tan "
             "underbody, a long thick armoured tail with two glowing mint rings around it, balanced "
             "fighting stance. Palette: brown, tan, mint, gold."),
    'adamw': (['c1_adam_front'], "The SAME armoured anteater-knight as the attached image in lighter, "
              "trimmed armour: only three plates with silver edges, calm upright pose holding a short staff "
              "with a mint gem, two mint leaves falling. Palette: brown, tan, mint, silver."),
    'mlp': (['mon_perceptron_front'], "The evolution of the firefly-beetle in the attached image: one big "
            "round brass firefly-beetle with a big friendly face (big eyes with glints) and a glowing tail-"
            "light, carrying on its back a ring of four smaller beetles joined by two thick glowing gold "
            "threads. Hovering. Palette: brass, gold, cream, glowing yellow."),
    'sigmoid': ([], "A soft lavender snake lying in a lazy S-step: its head end rests high on a small rock "
                "on the left, its tail end lies flat on the ground on the right, the middle bends steeply; "
                "big sleepy eyes with glints, a warm pink glow band in the middle of the body, cream belly. "
                "Palette: lavender, cream, warm pink, slate rock."),
    'gemma_4': ([], "A small mossy stone golem-sprout: a round light sandstone body and head with a big "
                "friendly face (big green eyes with glints), chunky stone arms, a two-leaf green seedling on "
                "its head, three big moss patches. Standing. Palette: sandstone, moss green, leaf green."),
    'gpt_5_4_mini': (['c1_gpt_5_5_front'], "The pre-evolution of the teal fox-dragon in the attached "
                     "image: a round teal seed-sprite with a big pale cream face (big cyan eyes with "
                     "glints, small smile), two small teal leaf-ears, little paws, two floating teal "
                     "crystal shards. Palette: teal, cream, cyan."),
    'gemini_flash': ([], "A pale blue crystal manta ray with a big friendly face (two big dark eyes with "
                     "glints), wide wings of three big crystal facets each, glowing rune fins, a long whip "
                     "tail ending in a small star. Gliding. Palette: sky blue, pale cyan, white, pink."),
    'mistral_small': (['c1_mistral_medium_front'], "The pre-evolution of the orange wind-fox in the attached "
                      "image: a tiny orange wind-kit, huge ears pinned back, big amber eyes, a scarf-like wisp "
                      "tail. Mid-leap. Palette: orange, cream, rust."),
    'command_r': (['c1_command_a_front'], "The pre-evolution of the golden stag in the attached image: a "
                  "golden fawn with short velvet antlers tipped with small cream card runes, big brown eyes, "
                  "a satchel strap of light across its chest, cream spots. Alert. Palette: gold, cream, brown, teal."),
    'llama_scout': ([], "A woolly baby llama: blue-grey fleece as three big puffy clusters, cream face with big "
                    "brown eyes, a red explorer's scarf, a gold loop pendant. Mid-step. Palette: blue-grey, "
                    "cream, red, gold."),
    'llama_maverick': (['c1_llama_scout_front'], "The evolution of the llama in the attached image: a tall "
                       "blue-grey llama with a mane of three thick braids each ending in a gold bead, cream "
                       "face, big eyes, a short red travelling cloak. Confident stance. Palette: blue-grey, "
                       "navy, cream, red, gold."),
    'llama_behemoth': (['c1_llama_maverick_front'], "The final evolution of the llama in the attached image: "
                       "a huge mountain-llama, fleece as a few big cloud-like masses, cream face with big eyes, "
                       "a red saddle cloth with one gold rune square, a gold yoke. Heavy standing pose filling "
                       "the frame. Palette: blue-grey, snow white, red, gold."),
    'qwen': ([], "A slim violet-and-amber dragon pup sitting coiled, big head with big amber eyes with "
             "glints, two whisker-ribbons ending in a glowing dot, amber horns, amber belly, small jade "
             "fins. Curious tilt. Palette: violet, amber, jade."),
    'phi_mini': ([], "A small round sky-blue owlet with big round glasses of light around big eyes with "
                 "glints, white belly, a tiny open yellow rune book under one wing, too-serious expression. "
                 "Palette: sky blue, white, warm yellow."),
    'phi': (['c1_phi_mini_front'], "The evolution of the owlet in the attached image: a tall scholar-owl "
            "with gold rings around big eyes, a sweeping white cloak of feathers with three ruled lines, "
            "two glowing rune books floating beside it, wings spread as if lecturing. Palette: sky blue, "
            "white, gold, navy."),
    'eliza': ([], "A gentle sea-green tortoise-hare: long hare ears, big kind eyes with glints, a rounded "
              "terminal-green shell with three bold quotation-mark glyphs. Listening pose. Two-tone green "
              "and cream like an old screen."),
    'gpt_1': (['c1_gpt_5_5_front'], "The distant ancestor of the teal fox-dragon in the attached image: "
              "a small sepia-and-teal fox-dragon hatchling with the same long ears and ribbon tail but "
              "plainer, one rune on the brow, big eyes, sitting in a cracked egg shell. Muted vintage palette."),
    'gpt_2': (['c1_gpt_1_front'], "The evolution of the hatchling in the attached image: a lean adolescent "
              "sepia fox-dragon, short wings with teal edges, a spiral horn of pearly light, big eyes. "
              "Prancing. Palette: sepia, teal, pearl white."),
    'bert': ([], "A plump amber bear cub with a dark mask patch over one eye, big eyes with glints, sitting "
             "and reading an open scroll held in both paws, one glowing arrow rune left and one right. "
             "Palette: amber, brown, soft yellow."),
    't5': ([], "A silver fox sitting neat and symmetrical, five big fanned tails each tipped with a mint "
           "tag, big eyes with glints, slate ears. Palette: silver, slate, mint."),
    'sgd': ([], "A small round pill-bug rolling downhill, three big brown shell bands each with one mint "
            "arrow rune, a cute face with big eyes peeking out, tilted. Palette: brown, tan, mint."),
    'momentum': (['c1_sgd_front'], "The evolution of the pill-bug in the attached image: a sleek armoured "
                 "pangolin curled into a wheel rolling forward, four big brown scale bands with mint arrows "
                 "all pointing forward, face with big eye visible. Palette: brown, tan, mint."),
    'rmsprop': ([], "A white snow hare bounding, long ears, big eyes with glints, a slate-and-mint scarf "
                "streaming behind it that is thick in one place and thin in another. Palette: white, "
                "slate, mint."),
    'tanh': (['c1_sigmoid_front'], "The evolution of the snake in the attached image: a longer snake coiled "
             "symmetrically around a small glowing ring, front half lavender and back half teal, raised head "
             "with big eyes with glints. Palette: lavender, teal, cream, gold."),
    'relu': ([], "A sharp-angled teal lizard shaped like a hockey stick: grey tail lying flat on the ground, "
             "one hard elbow, then the body rises in a straight diagonal to a head with a big eye with "
             "glint, a bright lime stripe along the rising half. Palette: teal, lime, grey."),
    'gelu': (['c1_relu_front'], "The evolution of the lizard in the attached image: a sleek rearing dragon "
             "with a smooth curve instead of the elbow, teal with lime belly and three rune bands, big "
             "magenta eyes with glints. Palette: teal, lime, magenta."),
    'perceptron': ([], "A small round brass firefly-beetle with exactly three antennae ending in gold dots, "
                   "one big glowing yellow tail-light, a big friendly face with big eyes, cream wings. "
                   "Hovering. Palette: brass, gold, cream, yellow."),
    'resnet': (['c1_perceptron_front'], "A tall brass totem-beetle: three stacked beetle segments, a big "
               "friendly face on the top segment, two thick cyan arcs of light skipping over segments. "
               "Upright. Palette: brass, gold, cyan."),
    'rnn': ([], "A small white snow ferret curled in a loop chasing its tail, big eyes with glints, an "
            "ice-blue loop rune, one glowing blue bead passed from mouth to tail. Palette: white, ice blue."),
    'lstm': (['c1_rnn_front'], "The evolution of the ferret in the attached image: a long white stoat "
             "whose body passes through three small amber gate-arches, big eyes, a bright blue line down "
             "its back. Palette: white, ice blue, amber."),
    'gru': (['c1_rnn_front'], "A stocky grey-blue marten trotting through two amber gate-arches, a blue "
            "bead on its back, big eyes with glints. Palette: grey-blue, cream, amber."),
    'wavenet': ([], "A deep-blue jellyfish: a big round bell with a friendly face (big eyes with glints), "
                "tentacles that merge in a simple binary tree (four tips, two joins, one stem), two cyan "
                "sound-wave arcs. Floating. Palette: navy, cyan, pale violet."),
    'batchnorm': ([], "A plump brown otter standing upright and proud, cream belly and face, big eyes with "
                  "glints, balancing a stack of three identical glowing aqua pebbles on its head. Palette: "
                  "brown, cream, aqua."),
}
ANIMAL = "An ANIMAL face with a muzzle or beak (never a human or doll face). "
R2.update({   # round 2b: retries for the ones whose first R2 redraw was rejected
    'llama_maverick': (['c1_llama_scout_front'], ANIMAL + "The evolution of the baby llama in the attached "
                       "image: a tall blue-grey llama with a long llama muzzle and big eyes, a mane of three "
                       "thick braids each ending in a gold bead, a short red cloak over the shoulders. "
                       "Confident stance. Palette: blue-grey, navy, cream, red, gold."),
    'llama_behemoth': (['c1_llama_scout_front'], ANIMAL + "The final evolution of the baby llama in the "
                       "attached image: a huge heavy mountain-llama with a long llama muzzle, fleece as four "
                       "big smooth cloud masses, a plain red saddle cloth with one gold square, a gold yoke. "
                       "Standing, filling the frame. Palette: blue-grey, snow white, red, gold."),
    'qwen': ([], ANIMAL + "A small violet dragon pup sitting with its tail wrapped round its paws: BIG round "
             "head with big amber eyes with glints, two amber horns, two short whisker ribbons, an amber "
             "belly, two small jade fins. Flat violet with three tones only. Palette: violet, amber, jade."),
    't5': ([], ANIMAL + "A sitting silver fox seen from the front-left, five big fanned tails behind it each "
           "with ONE mint tag at the tip, big eyes with glints, slate ears and paws, white chest. Flat colours."
           " Palette: silver, slate, white, mint."),
    'rmsprop': ([], ANIMAL + "A white snow hare mid-bound, long ears, big eyes with glints, one wide mint "
                "scarf streaming behind it in a single smooth wave. Palette: white, slate, mint."),
    'gru': (['c1_rnn_front'], ANIMAL + "A stocky grey-blue marten trotting, big cream face with big eyes "
            "with glints, one blue bead on its back, passing under ONE amber gate-arch. Palette: grey-blue, "
            "cream, amber, blue."),
    'gemini_flash': ([], "A pale blue crystal manta ray seen from the front, its BIG friendly face taking the "
                     "middle of the body (two big dark eyes with white glints, small smile), wide wings of "
                     "three big flat facets, a whip tail with a small star. Palette: sky blue, pale cyan, "
                     "white, pink."),
})
for _sid, (_refs, _desc) in R2.items():
    PROMPTS[_sid] = dict(ref=[_r(_sid)] + _refs, p=REDRAW + SIMPLE + _desc)


# ---------------------------------------------------------------- round 3 (critic 2) ----
EYE = ("EYES: each eye is a dark pupil block 2 pixels wide and 3 tall with ONE white glint pixel at its "
       "top-left, on a lighter eye socket / face mask when the face is dark; never slits, never dots. ")
OLD = lambda sid: os.path.join(GEN_RAW, 'old', 'c1_%s_front_r2.png' % sid)   # the round-2 drawing
R3 = {   # id -> (refs, description); prompt = SIMPLE + EYE + description (no REDRAW lead: these are new designs)
    'claude_fable': ([OLD('claude_fable'), OLD('claude_sonnet')], "The starter: a small chunky black fox-kirin "
        "cub with a BIG head (about 40% of its height) and a clear cream muzzle mask, big orange eyes, short "
        "rounded black ears, a cream flame mane of exactly three big curling locks over the neck, two bold gold "
        "spiral marks (one on the shoulder, one on the haunch; no rings, no circles on the forehead or legs), "
        "cream paws, a short fluffy cream flame tail. Standing alert, friendly. Palette: black (blue-black "
        "shadow), cream, gold, orange."),
    'claude_sonnet': (['c1_claude_fable_front', 'c1_claude_haiku_front'], "The evolution where the FIRST "
        "attached creature meets the SECOND: a graceful long-legged fox-lynx: black body and head with a cream "
        "muzzle mask and big orange eyes, tall pointed lynx ears with dark tufts, AMBER-orange legs and chest "
        "ruff like the lynx, a cream flame mane of three big locks, two bold gold spirals on the flank, a long "
        "cream flame tail. One forepaw raised. Palette: black, amber, cream, gold."),
    'claude_opus': (['c1_claude_sonnet_front'], "The final evolution of the attached creature: a great calm "
        "tortoise-kirin. Its black fox-lynx head with cream muzzle mask, big orange eyes and tufted ears is held "
        "clearly IN FRONT of the shell on a strong neck; a cream flame mane of three locks at the neck; a heavy "
        "domed shell of dark bronze plates (one value darker than the body), each with one bold gold spiral; "
        "amber legs, cream paws. Palette: black, amber, dark bronze, cream, gold."),
    'gpt_5_5': (['c1_gpt_5_4_mini_front'], "The evolution of the round teal seed-sprite in the attached image: "
        "a slender four-legged CREAM-white creature with exactly three big teal shapes (a teal saddle on the "
        "back, a teal crest, a teal tail ribbon), two swept-back teal FIN-shaped ears like a fish's fins (not "
        "leaf shapes, not fox ears), big cyan eyes, two small teal crystal shards floating beside it. Alert. "
        "Palette: cream, teal, cyan."),
    'gpt_5_5_thinking': (['c1_gpt_5_5_front'], "The evolution of the attached creature: the SAME cream creature "
        "with fin ears, now bigger and SEATED, one paw raised to its chin in a thinking pose, eyes half-closed "
        "and thoughtful, a floating halo of four small GOLD glyph circles above its head, its teal tail ribbon "
        "curled into a question-mark. Palette: cream, teal, cyan, gold."),
    'gpt_5_5_xhigh': (['c1_gpt_5_5_thinking_front'], "The final evolution of the attached creature: a large "
        "powerful cream creature with fin ears, standing on four legs, two big spread wings of a LIGHTER teal "
        "with bold gold edges, a darker teal body saddle, a big head with big fierce cyan eyes, a gold glyph-"
        "circle crown above its head. Palette: cream, light teal, dark teal, gold."),
    'gpt_1': ([], "A small vintage SEPIA-and-brass hatchling creature sitting in a cracked egg: tan-sepia body, "
        "two small brass FIN ears, a single brass horn nub, big dark eyes, a short ribbon tail, one gold glyph "
        "circle floating above its head. Muted vintage palette: sepia, brass, cream, a touch of teal."),
    'gpt_2': (['c1_gpt_1_front'], "The evolution of the hatchling in the attached image: a lean sepia "
        "creature prancing, brass fin ears, a spiral horn of pearly light, short teal-edged wings, big eyes, two "
        "gold glyph circles floating above. Palette: sepia, brass, pearl, teal."),
    'qwen': ([], "An original small serpentine LANTERN dragon in AMBER and JADE: a long amber body in one "
        "relaxed S-curve, a round head with a short snout and big eyes, two short jade ANTLERS each holding a "
        "small glowing paper lantern, a jade belly stripe (not gold plates), jade whisker fins. Floating. "
        "Palette: amber orange, jade green, warm lantern yellow."),
    'qwen_max': (['c1_qwen_front'], "The evolution of the lantern dragon in the attached image: a long, grand "
        "amber-and-jade lantern dragon in a big S-curve, a larger head with branching jade antlers carrying "
        "three glowing paper lanterns, three jade bands round the body, a lantern at the tail tip. Flying. "
        "Palette: amber, jade, lantern yellow, deep red accents."),
    't5': ([], "An original creature: a sturdy slate-blue BADGER standing on its hind legs, carrying a "
        "wooden pole on its back from which five small cloth task banners hang in five different colours "
        "(red, yellow, green, blue, violet), big eyes with a pale face stripe. No fox, no fan of tails. "
        "Palette: slate blue, pale grey, wood brown, five banner colours."),
    'mistral_small': ([], "A tiny wind-kit: a small round CORAL-orange and slate-blue creature, its ears are "
        "long swept-back WIND STREAMERS (thin, pointing straight back, like ribbons in a gale, not big cupped "
        "fox ears), a slate-blue wind scarf, big amber eyes, cream belly. Mid-leap. Palette: coral orange, "
        "slate blue, cream."),
    'mistral_medium': (['c1_mistral_small_front'], "The evolution of the wind-kit in the attached image: a lean "
        "coral-orange wind-imp running, long wind-streamer ears swept back, ONE big pale-blue wind swirl on its "
        "flank, a long slate-blue scarf tail, cream chest, big amber eyes. Palette: coral orange, slate blue, "
        "pale sky blue, cream."),
    'mistral_large': (['c1_mistral_medium_front'], "The final evolution of the wind-imp in the attached image: "
        "a great coral-orange storm-wolf howling, wind-streamer ears, a cream chest ruff of three locks, its hind "
        "body becoming a PALE SKY-BLUE cyclone of three big arcs. Palette: coral orange, cream, pale sky blue, slate."),
    'gemini_flash': ([], "An original twin-star sprite: a small creature whose body is TWO overlapping four-"
        "pointed crystal stars (one pale blue, one pale pink), with ONE friendly face on the front star (big "
        "eyes, small smile), two short ribbon tails each ending in a tiny star. Floating. Not a ray, not a manta. "
        "Palette: sky blue, pale pink, white, deep blue outline."),
    'gemini_pro': (['c1_gemini_flash_front'], "The evolution of the twin-star sprite in the attached image: "
        "TWO star-bodied twins side by side holding hands, each a big four-pointed crystal star with its own "
        "big friendly face (one blue, one pink), a ring of small stars orbiting both. Floating. Palette: deep "
        "blue, sky blue, pink, white, gold."),
    'glm_plus': (['c1_glm_front'], "The evolution of the indigo kirin cub in the attached image: a proud "
        "long-legged qilin with one clear head in profile: indigo face with a lighter lavender muzzle and big "
        "green eyes, two short gold horns, a SHORT upright mane of four stiff violet locks each tipped with a "
        "gold dot (constellation locks, not a flowing ribbon), a jade three-leaf tail, gold hooves, three gold "
        "constellation dots on the flank. Trotting. Palette: indigo, violet, lavender, jade, gold."),
    'glm_max': (['c1_glm_plus_front'], "The final evolution of the qilin in the attached image: a big three-"
        "headed qilin-dragon, three separate necks fanning out with sky between them, each head LIGHT lavender-"
        "blue (much lighter than the indigo body) with big green eyes and gold horns and a short stiff violet "
        "mane; ice-blue crystal plates on the shoulders; a gold constellation graph on the flank; jade leaf "
        "tail. Palette: indigo, lavender, ice blue, jade, gold."),
    'transformer_base': ([], "A sleek IVORY-and-GOLD mustelid-dragon sitting tall: one solid ivory body with "
        "a few big gold bands, small gold-edged wings, a long tail, a navy eye mask with big eyes, two floating "
        "gold-rimmed orbs (one each side) joined to it by one thin gold beam. Palette: ivory, gold, navy, a "
        "little sky blue."),
    'rnn': ([OLD('rnn')], REDRAW + "A small white snow ferret curled into a loop chasing its own tail, three "
        "bold ice-blue stripe shapes on its back, a big glowing blue bead held between mouth and tail. Palette: "
        "white, ice blue, navy."),
    'lstm': (['c1_rnn_front'], "The evolution of the ferret in the attached image: ONE long white stoat in an S "
        "pose passing through three SMALL amber gate-arches (each smaller than its head), a bright blue line "
        "along its back. Palette: white, ice blue, amber."),
    'gru': (['c1_rnn_front'], "A cousin of the ferret in the attached image: ONE big stocky grey-blue marten "
        "trotting, cream face, big eyes, a blue bead on its back, passing a SMALL amber gate-arch at its side "
        "(smaller than the marten). Palette: grey-blue, cream, amber, blue."),
    'momentum': (['c1_sgd_front'], "The evolution of the pill-bug in the attached image: a sleek armoured "
        "pangolin HALF UNROLLED and leaning forward into a run, head and face fully visible in front, big eyes, "
        "brown armour bands with mint arrows all pointing forward, mint speed streaks. Palette: brown, tan, mint."),
    'deepseek_pro': (['c1_deepseek_flash_front'], "The evolution of the fish-dragon in the attached image: a "
        "deep-sea serpent coiled upright in a big S, a LIGHT pale-blue head and a cream belly clearly lighter "
        "than the navy back, big cyan eyes, glowing cyan spines, each coil separated by value. Palette: navy, "
        "royal blue, pale blue, cream, cyan."),
    'mlp': (['c1_perceptron_front'], "The evolution of the firefly-beetle in the attached image: THREE big "
        "brass firefly-beetles in a row joined by thick glowing gold threads, the middle one larger with a big "
        "friendly face, all three tail-lights glowing. Hovering. Palette: brass, gold, cream, glowing yellow."),
    'command_a': ([OLD('command_a')], REDRAW + "A proud golden stag: antlers with exactly three tines each, "
        "every tine tipped with ONE cream index-card rune, sturdy legs 3 pixels thick, a teal satchel. "
        "Palette: gold, cream, warm brown, teal."),
    'command_r': ([OLD('command_r')], REDRAW + "A sturdy golden fawn, short velvet antlers with two cream card "
        "tips, big brown eyes, a teal satchel strap. Chunky, standing. Palette: gold, cream, brown, teal."),
    'phi': ([OLD('phi')], REDRAW + "A tall scholar-owl: white cloak of feathers in three tiers with ruled "
        "lines, gold rings round big eyes, exactly TWO glowing rune books floating beside it, wings spread. "
        "Palette: sky blue, white, gold, navy."),
    'adam': ([OLD('adam')], REDRAW + "An upright armoured anteater-knight with exactly four big smooth brown "
        "armour plates (helmet, chest, two thighs) edged in mint, thick limbs, a long armoured tail with two "
        "bold mint rings. Palette: brown, tan, mint, gold."),
    'adamw': (['c1_adam_front'], "The evolution of the anteater-knight in the attached image, LIGHTER and "
        "leaner but with thick limbs: three thin SILVER armour plates, a silver crest, holding a short staff "
        "with a mint gem, two falling mint leaves. Palette: tan, brown, silver, mint."),
    'rmsprop': ([OLD('rmsprop')], REDRAW + "A white snow hare bounding, fur in just two tones, long ears with "
        "slate tips, big eyes, ONE thick mint scarf streaming behind in a single wave. Palette: white, slate, mint."),
    'llama_maverick': (['c1_llama_scout_front'], ANIMAL + "The evolution of the baby llama in the attached "
        "image: a tall blue-grey llama with a long llama muzzle (split lip) and small eyes set wide, its mane "
        "as TWO thick braided ropes each with three gold beads, a short red cloak. Palette: blue-grey, navy, "
        "cream, red, gold."),
    'llama_behemoth': (['c1_llama_maverick_front'], ANIMAL + "The final evolution of the llama in the "
        "attached image: a huge mountain-llama with a long llama muzzle (split lip) and small wide-set eyes, "
        "fleece as four big smooth cloud masses, a red saddle cloth with one gold square, a gold yoke. "
        "Palette: blue-grey, snow white, red, gold."),
    'gelu': (['c1_relu_front'], "The evolution of the angular lizard in the attached image: a sleek dragon whose "
        "whole back is ONE smooth high ARCH (no elbow, no straight lines), teal with a lime belly, three rune "
        "bands, big magenta eyes. Rearing. Palette: teal, lime, magenta."),
    'resnet': (['c1_perceptron_front'], "A TALL brass totem-beetle: four stacked beetle segments forming a "
        "column almost twice as tall as wide, a big friendly face on the top segment, two thick cyan arcs "
        "skipping over segments. Upright. Palette: brass, gold, cyan."),
    'grok_heavy': (['c1_grok_front'], "The evolution of the raven in the attached image: a big storm-crow with "
        "a much TALLER crest of three lilac lightning-bolt feathers and very WIDE spread wings, a light silver "
        "head with a big cyan eye, ghost raven heads at the wing tips, six star sparkles. Palette: midnight, "
        "royal blue, lilac, ice."),
    'eliza': ([OLD('eliza')], REDRAW + "A gentle sea-green tortoise-hare: ROUNDED hare ears shaped like old "
        "radio knobs (round tips, not leaves), a rounded terminal-green shell with three bold quotation-mark "
        "glyphs, big kind eyes. Two-tone green and cream like an old screen."),
    'kimi': ([OLD('kimi')], REDRAW + "A lilac moon-moth dragon with a PALE CREAM face mask and big violet "
        "eyes, two huge crescent-moon wings in violet with gold rims and moon marks, feathery antennae, a long "
        "tail ending in a crescent. Palette: lilac, violet, cream, gold."),
    'deepseek_flash': ([OLD('deepseek_flash')], REDRAW + "A sleek navy lionfish-dragon swimming fast with a "
        "LIGHT pale-blue muzzle and big cyan eyes, white belly, a big fan of glowing cyan fin rays. "
        "Palette: navy, royal blue, cyan, pale blue, white."),
}
for _sid, (_refs, _desc) in R3.items():
    PROMPTS[_sid] = dict(ref=_refs, p=SIMPLE + EYE + _desc)

PROMPTS['sigmoid']['back_p'] = ("Seen from DIRECTLY BEHIND and slightly above, like the player's creature in a "
    "battle: the snake's coiled body in front of the camera, its back and the pink glow band facing us, "
    "the head raised and turned AWAY from the viewer (only the back of the head and its frills), the rock "
    "beyond it. Not a side view. ")


# ---------------------------------------------------------------- round 4 (originality re-grade) ----
TOKEN = ("A round-headed sea-otter-like 'token diver' creature (NOT a fox, NOT a cat, NOT a dog, no pointed "
         "ears): sleek TEAL body with a CREAM belly and cream muzzle, a big round head, two SHORT ROUNDED "
         "teal fins where ears would be, short flipper-paws the SAME teal as the legs, a long looping teal "
         "ribbon tail that ends in a small GOLD glyph coin. ")
R4 = {
    'gpt_5_5': (['c1_gpt_5_4_mini_front'], "The evolution of the round teal orb creature in the attached "
        "image. " + TOKEN + "A single gold glyph coin floats just above its forehead. Standing upright on its "
        "hind flippers, friendly, big cyan eyes, small smile. Small and cute (a starter). Palette: teal, "
        "cream, cyan, gold."),
    'gpt_5_5_thinking': (['c1_gpt_5_5_front'], "The evolution of the creature in the attached image, the SAME "
        "animal grown larger: " + TOKEN + "SITTING like a thinker, one flipper raised to its chin, eyes half "
        "closed and thoughtful, a halo of four gold glyph coins floating above its round head. Palette: "
        "teal, cream, cyan, gold."),
    'gpt_5_5_xhigh': (['c1_gpt_5_5_thinking_front'], "The final evolution of the creature in the attached "
        "image, the SAME animal grown large and powerful: " + TOKEN + "its arms have become two big spread "
        "FIN-WINGS of lighter teal with gold edges, a crown of three gold glyph coins above its head, fierce "
        "big cyan eyes, standing tall. Palette: teal, light teal, cream, gold."),
    'gemini_flash': ([], "An original pair of small TWIN flying squirrels gliding side by side, one sky-blue "
        "and one rose-pink, each with a round face, big dark eyes and a small smile, their outstretched "
        "gliding membranes together forming a four-pointed star shape, white star markings on their "
        "foreheads, fluffy tails. Palette: sky blue, rose pink, white, deep blue."),
    'gemini_pro': (['c1_gemini_flash_front'], "The evolution of the twin gliders in the attached image: the "
        "two flying squirrels grown larger and more elegant, linked by one ribbon of golden light held "
        "between them, wide star-patterned gliding membranes (each wing shows a four-pointed star), big "
        "eyes, calm. Palette: sky blue, rose pink, white, gold, deep blue."),
}
for _sid, (_refs, _desc) in R4.items():
    PROMPTS[_sid] = dict(ref=_refs, p=SIMPLE + EYE + _desc)

ROUTE = {}   # id -> 'redraw' | 'clean' | 'keep' (default 'clean')

# per-species clean options (clean2.clean kwargs) and tune
OPTS = {}
TUNE = {}
FACE = {}     # id -> {(x, y): rgb} hand-placed front pixels (applied last)


def eye(x, y, iris, w=2, h=3, ink=(40, 24, 34), glint=(255, 255, 255), lid=True, right_glint=False):
    """A hand-placed GBA eye with its top-left at (x, y): a dark lid row, a white glint, the
    iris (light over dark). Returns {(x, y): rgb}."""
    deep = C.shade(iris, dl=-0.16, hue=0.4)
    px = {}
    for i in range(w):
        for j in range(h):
            px[(x + i, y + j)] = ink if (lid and j == 0) else (iris if j < h - 1 else deep)
    gx = x + (w - 1 if right_glint else 0)
    px[(gx, y + (1 if lid else 0))] = glint
    return px


def pmap(x0, y0, rows, cmap):
    """Hand-drawn pixel patch: rows of characters, '.' = leave the pixel alone."""
    out = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                out[(x0 + i, y0 + j)] = cmap[ch]
    return out


def face(*parts):
    out = {}
    for p in parts:
        out.update(p if isinstance(p, dict) else {k: v for k, v in p})
    return out
BACK_PX = {}  # id -> {(x, y): rgb} hand-placed back pixels


def roster_c1():
    import re
    t = open(os.path.join(ROOT, 'src', 'game', 'data', 'roster.ts')).read()
    return re.findall(r"^\s+id: '([a-z0-9_]+)'", t, re.M)[:54]


def raw(sid, side):
    return os.path.join(GEN_RAW, 'c1_%s_%s.png' % (sid, side))


def gen(sid, side='front', force=False):
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'gen'))
    import imagegen
    spec = PROMPTS[sid]
    if side == 'front':
        refs = [os.path.join(GEN_RAW, r + '.png') if not os.path.isabs(r) else r for r in spec.get('ref', [])]
        prompt = PIX + FRONT + spec['p']
    else:
        refs = [raw(sid, 'front')]
        prompt = PIX + BACK + spec.get('back_p', '')
    return imagegen.generate('c1_%s_%s' % (sid, side), prompt, refs, force)


ARCHIVE = os.path.join(HERE, 'archive')
DEFAULT_TUNE = dict(box=(62, 60), mb=2, contrast=1.0, line_w=1.0, colors=24,
                    back_box=(64, 80), back_vis=0.86, back_dx=0, back_dy=0, drop_small=0.0)


def _stages():
    """id -> (stage, evolves) from roster.ts."""
    import re
    t = open(os.path.join(ROOT, 'src', 'game', 'data', 'roster.ts')).read()
    out = {}
    for blk in re.split(r"\n\s+\{\s*\n", t):
        m = re.search(r"id: '([a-z0-9_]+)'.*?stage: (\d)", blk, re.S)
        if m:
            out[m.group(1)] = (int(m.group(2)), 'evolvesTo' in blk)
    return out


STAGES = _stages()
# scale by stage (round 2): a first form that evolves is drawn small, single-stage creatures
# medium, middle forms larger, finals fill the frame. (front box, back box)
STAGE_BOX = {(1, True): ((52, 50), (58, 70)), (1, False): ((58, 56), (62, 76)),
             (2, True): ((60, 58), (64, 78)), (2, False): ((62, 60), (64, 80)),
             (3, False): ((62, 60), (64, 80)), (3, True): ((62, 60), (64, 80))}


def tune(sid):
    t = dict(DEFAULT_TUNE)
    if sid in STAGES and route(sid) == 'redraw' and (sid in R2 or sid in R3):
        t['box'], t['back_box'] = STAGE_BOX[STAGES[sid]]
        if STAGES[sid] == (1, True):   # small boxes: dark source outlines must not win the vote
            t['line_w'] = 0.35
    t.update(TUNE.get(sid, {}))
    return t


def route(sid):
    if sid in ROUTE:
        return ROUTE[sid]
    return 'redraw' if os.path.exists(raw(sid, 'front')) and sid in ACCEPTED else 'clean'


def _src(sid, side):
    src = C.key_pure_magenta(Image.open(raw(sid, side)))
    t = tune(sid)
    crop = t.get(side + '_crop')
    if crop:
        x0, y0, x1, y1 = crop
        src = src.crop((int(x0 * src.width), int(y0 * src.height), int(x1 * src.width), int(y1 * src.height)))
    if t.get('drop_small'):
        src = M2.drop_small(src, t['drop_small'])
    return src


def _reduce(src, box, t):
    return Image.fromarray(M2.reduce_mode(src, *box, colors=t['colors'], contrast=t['contrast'],
                                          line_w=t['line_w'], thresh=t.get('thresh', 0.5),
                                          min_island=t.get('min_island', 6)))


def redraw_front(sid):
    t = tune(sid)
    spr = _reduce(_src(sid, 'front'), t['box'], t)
    im = M.place(np.array(spr), 64, 64, margin_bottom=t['mb'], dx=t.get('dx', 0), dy=t.get('dy', 0))
    return im


def redraw_back(sid):
    t = tune(sid)
    if os.path.exists(raw(sid, 'back')):
        spr = _reduce(_src(sid, 'back'), t['back_box'], t)
    else:   # no back yet: mirrored front at the back scale
        spr = _reduce(_src(sid, 'front').transpose(Image.FLIP_LEFT_RIGHT), t['back_box'], t)
    im = Image.new('RGBA', (64, 64))
    x = (64 - spr.width) // 2 + t['back_dx']
    y = max(0, 64 - round(spr.height * t['back_vis']) + t['back_dy'])
    im.paste(spr, (x, y), spr)
    return im


def baseline(im, y=61):
    """Move the sprite vertically so its lowest opaque row is `y` (front sprites)."""
    bb = im.getchannel('A').getbbox()
    if not bb or bb[3] - 1 == y:
        return im
    out = Image.new('RGBA', im.size)
    out.paste(im, (0, y - (bb[3] - 1)), im)
    return out


def make(sid):
    r = route(sid)
    t = tune(sid)
    if r == 'keep':
        return None
    opts = dict(OPTS.get(sid, {}))
    keep = opts.pop('keep', ())
    if r == 'redraw':
        front, back = redraw_front(sid), redraw_back(sid)
    else:
        front = Image.open(os.path.join(ARCHIVE, sid + '_front.png')).convert('RGBA')
        back = Image.open(os.path.join(ARCHIVE, sid + '_back.png')).convert('RGBA')
    front = C.clean(front, keep=keep, **opts)
    back = C.clean(back, keep=keep, back=True, **opts)
    # round 2: merge 1-2 px flecks / scratches into their clusters (eyes and glints protected)
    if t.get('simplify', 3):
        front = C.recolor_outline(C.simplify(front, t.get('simplify', 3), keep=keep), max_new=3)
        back = C.recolor_outline(C.simplify(back, t.get('simplify', 3), keep=keep, open_bottom=True),
                                 max_new=3, open_bottom=True)
    for k_, v_ in t.get('swap', {}).items():   # palette swaps: (rgb -> rgb), both sprites
        front, back = C.swap(front, k_, v_), C.swap(back, k_, v_)
    if t.get('small_ramp'):
        n_, ramp, ol = t['small_ramp']
        front = C.recolor_small(front, n_, ramp, ol)
        back = C.recolor_small(back, n_, ramp, ol)
    if t.get('baseline', True):
        front = baseline(front, t.get('feet', 61))
    if sid in FACE:
        front = C.put(front, FACE[sid])
    if sid in BACK_PX:
        back = C.put(back, BACK_PX[sid])
    ramp = (list(t['small_ramp'][1]) + [t['small_ramp'][2]] if t.get('small_ramp') else []) + list(t.get('swap', {}).values())
    fk = list(keep) + ramp + [tuple(c[:3]) for c in FACE.get(sid, {}).values()]
    bk = list(keep) + ramp + [tuple(c[:3]) for c in BACK_PX.get(sid, {}).values()]
    if t.get('rehue'):   # round 4: a line's own second colour (e.g. beetle line brown -> plum)
        front, back = C.rehue(front, *t['rehue']), C.rehue(back, *t['rehue'])
    # round 3: set-wide line weight (near-black <= 35% of the rim) and the shared eye convention
    front = C.lift_rim(front, ground_rows=t.get('rim_ground', 1))
    back = C.lift_rim(back, open_bottom=True)
    if sid in EYES:
        front = C.eyes(front, EYES[sid])
        fk += [C.EYE_INK, C.EYE_GLINT] + [tuple(e[2][k][:3]) for e in EYES[sid] if len(e) == 3
                                            for k in ('iris', 'socket', 'pupil') if e[2].get(k)]
    front = C.merge_to(front, 15, fk)
    back = C.merge_to(back, 15, bk)
    if sid in POST:   # round 5: hand edits on the finished sprite; their new colours are kept,
        def _cols(im):  # the least-used old colours merge away to stay <= 15
            a_ = np.array(im)
            return {tuple(c) for c in a_[a_[..., 3] > 0][:, :3].tolist()}
        f0, b0 = _cols(front), _cols(back)
        front, back = POST[sid](front, back)
        fk = fk + list(_cols(front) - f0)
        bk = bk + list(_cols(back) - b0)
        front, back = C.merge_to(front, 15, fk), C.merge_to(back, 15, bk)
    # final speck guard (critic metric: interior clusters < 3 px); eyes/glints protected
    n = t.get('simplify_final', 3)
    front = C.simplify(front, n, keep=fk, passes=3)
    back = C.simplify(back, n, keep=bk, passes=3, open_bottom=True)
    return front, back


EYES = {}   # id -> [(x, y[, gba_eye kwargs])], pupil top-left in the final front (round 3)


def make_icon(sid):
    """32x16 party icon (two 16x16 frames, frame 2 = 1px higher). Redrawn species: the
    head-and-shoulders window of the new source (icons.py); others: the old icon. Then the
    same native clean (coloured outline, <=12 colours, no speckle)."""
    import icons as IC
    if route(sid) == 'redraw':
        a = IC.icon_from_source(sid, _src(sid, 'front')).crop((0, 0, 16, 16))
    else:
        a = Image.open(os.path.join(ARCHIVE, sid + '_icon.png')).convert('RGBA').crop((0, 0, 16, 16))
    a = C.clean(a, n=12, min_island=3, outline_new=2, speck=False, lift=False)
    bb = a.getchannel('A').getbbox()
    if bb and bb[3] < 16:   # feet on the bottom row
        b0 = Image.new('RGBA', (16, 16))
        b0.paste(a, (0, 16 - bb[3]), a)
        a = b0
    if sid in ICON_PX:
        a = C.put(a, ICON_PX[sid])
    b = Image.new('RGBA', (16, 16))
    b.paste(a.crop((0, 1, 16, 16)), (0, 0))
    sheet = Image.new('RGBA', (32, 16))
    sheet.paste(a, (0, 0))
    sheet.paste(b, (16, 0))
    return sheet


ICON_PX = {}
# redrawn species whose new source was judged better than the old sprite (side by side, 4x)
ACCEPTED = {'claude_haiku', 'claude_sonnet', 'claude_opus', 'gpt_5_5_thinking', 'gpt_5_5_xhigh',
            'glm', 'glm_plus', 'glm_max', 'mistral_medium', 'mistral_large', 'gemini_pro',
            'command_a', 'kimi', 'grok', 'deepseek_flash', 'mlp', 'transformer_base',
            'claude_fable', 'gpt_5_5', 'grok_heavy', 'deepseek_pro'}
# round 2 (lead critique): every R2 redraw is accepted unless listed in R2_REJECTED (the cleaned
# old sprite stayed better at 4x side by side)
R2_REJECTED = {'t5', 'llama_maverick', 'gru'}
ACCEPTED |= set(R2) - R2_REJECTED
# round 3: every R3 redesign is accepted unless listed here after the side-by-side
R3_REJECTED = {'llama_maverick'}   # third doll-faced llama: the cleaned old one stays
ACCEPTED |= set(R3) - R3_REJECTED


def build(only=None):
    res = {}
    for sid in roster_c1():
        if only and sid not in only:
            continue
        out = make(sid)
        if out is None:
            continue
        front, back = out
        save(front, SPRITES, 'mons', sid + '_front.png')
        save(back, SPRITES, 'mons', sid + '_back.png')
        # 16px icons + party faces are cut from these fronts by faces.py (SPR-C2), which
        # build.py runs after this step; make_icon() is kept only as a fallback.
        res[sid] = route(sid)
    return res


GOLD = ([(255, 236, 140), (250, 196, 60), (214, 140, 30)], (130, 70, 30))
TUNE.update({
    # the halo / crown coins reduce to brown: give them back their gold
    # (round 2 gold swaps for the halo coins of Thinking / xhigh dropped: round 3 redrew both)
})
# scale by stage: small first forms small, finals fill the frame (fronts: box; backs: back_box)
for _sid, _box, _bbox in [('claude_fable', (52, 50), (58, 70)), ('claude_haiku', (54, 52), (60, 72)),
                          ('glm', (50, 50), (56, 68)), ('gpt_5_5', (56, 54), (60, 74)),
                          ('gpt_5_5_thinking', (58, 56), (62, 76)), ('mistral_medium', (58, 56), (62, 76))]:
    TUNE.setdefault(_sid, {}).update(box=_box, back_box=_bbox)
TUNE.setdefault('qwen', {}).update(line_w=0.0, contrast=0.0)
TUNE.setdefault('batchnorm', {}).update(box=(58, 56))
TUNE.setdefault('gpt_5_5_thinking', {}).update(min_island=2)   # keep the gold glyph halo
TUNE.setdefault('gpt_5_5_xhigh', {}).update(min_island=2)
for _k in ('claude_fable', 'glm', 'gpt_5_5', 'claude_haiku', 'gpt_5_4_mini'):   # starters' backs clear the text box
    TUNE.setdefault(_k, {}).update(back_dy=-6)
for _k in ('rmsprop', 'rnn', 'lstm', 'phi', 'phi_mini', 'qwen', 'gpt_5_5_thinking'):
    TUNE.setdefault(_k, {}).update(simplify=5, simplify_final=4)
for _k in ('perceptron', 'mlp', 'resnet'):   # beetle line: plum shells, so it no longer shares the optimisers' brown
    TUNE.setdefault(_k, {}).update(rehue=(20, 75, 350, 0.55))
TUNE.setdefault('sgd', {}).update(rim_ground=0)   # a ball: its wide bottom rim is not a foot
TUNE.setdefault('mlp', {}).update(line_w=0.0, contrast=0.5)   # dark source outlines swamped the small beetles   # tall and thin: the stage-1 box left it tiny

OR = (244, 138, 36)   # Claude line eye orange
FACE.update({
    'claude_fable': face(eye(13, 35, OR), eye(20, 35, OR, w=3), {
        (17, 31): OR, (16, 32): OR, (17, 32): (255, 210, 120), (18, 32): (194, 82, 0), (17, 33): (194, 82, 0)}),
    'claude_sonnet': pmap(5, 18, [
        ".KKKKKOKKKK.",
        "KKKKKOoKKKKK",
        "KKKKKKKKKKKK",
        "CIIKKKKKIIIK",
        "CWOkKKKKWOOk",
        "COokKKKKOOok",
        "CookKKKkoook",
        "IkKKKKKKkkkC",
        "CKKIKKIKKKCC",
        "CCkKIIKKCCCC",
    ], dict(K=(68, 56, 73), k=(49, 38, 51), C=(255, 233, 186), O=OR, o=(194, 82, 0),
            W=(255, 255, 255), I=(34, 20, 25))),
    'claude_opus': pmap(5, 17, [
        ".KKKKKOKKKK.",
        "KKKKKOoKKKKK",
        "KKKKKKKKKKKK",
        "CIIKKKKKIIIK",
        "CWOkKKKKWOOk",
        "COokKKKKOOok",
        "CookKKKkoook",
        "IkKKKKKKkkkC",
        "CKKIKKIKKKCC",
        "CCkKIIKKCCCC",
    ], dict(K=(86, 64, 71), k=(62, 40, 49), C=(255, 229, 174), O=OR, o=(194, 82, 0),
            W=(255, 255, 255), I=(40, 24, 34))),
})
for _k in ('claude_fable', 'claude_sonnet', 'claude_opus'):   # round 3 redrew them: old hand faces off
    FACE.pop(_k, None)

COIN = dict(o=(176, 104, 28), G=(250, 196, 56), H=(255, 240, 160), d=(214, 140, 36))


def halo(xs, y):
    """Gold glyph coins (4x4) floating above a head (they are too small to survive the reduction)."""
    out = {}
    for x in xs:
        out.update(pmap(x, y, [".ooo.", "oHHGo", "oHGGo", "oGGdo", ".ooo."], COIN))
    return out


FACE['gpt_5_5_thinking'] = halo([6, 13, 20, 27], 3)

GR = (120, 232, 90)   # GLM line eye green
FACE.update({
})


# head centres (front-sprite px) of the redrawn fronts, for faces.py's 22px portraits and
# 16px icons (faces.py reads this table after its own)
HEAD_C1 = {   # every C1 species, read off the final fronts on an 8-px grid (round 2)
    'claude_fable': (14, 26), 'claude_haiku': (19, 24), 'claude_sonnet': (12, 22), 'claude_opus': (12, 20),
    'gpt_5_4_mini': (30, 38), 'gpt_5_5': (32, 22), 'gpt_5_5_thinking': (30, 24), 'gpt_5_5_xhigh': (26, 18),
    'gemini_flash': (22, 24), 'gemini_pro': (28, 22), 'gemma_4': (26, 22), 'glm': (19, 24),
    'glm_plus': (14, 18), 'glm_max': (20, 14), 'mistral_small': (14, 30), 'mistral_medium': (12, 26),
    'mistral_large': (12, 24), 'deepseek_flash': (16, 38), 'deepseek_pro': (14, 18), 'kimi': (24, 26),
    'command_r': (22, 20), 'command_a': (18, 22), 'llama_scout': (24, 22), 'llama_maverick': (16, 16),
    'llama_behemoth': (14, 20), 'grok': (30, 22), 'grok_heavy': (34, 18), 'qwen': (12, 18),
    'qwen_max': (16, 16), 'phi_mini': (26, 20), 'phi': (32, 18), 'eliza': (12, 30), 'gpt_1': (26, 26),
    'gpt_2': (18, 20), 'bert': (34, 20), 't5': (14, 16), 'sgd': (18, 42), 'momentum': (14, 38),
    'adam': (18, 20), 'adamw': (20, 18), 'rmsprop': (14, 30), 'sigmoid': (10, 26), 'tanh': (13, 16),
    'relu': (10, 22), 'gelu': (12, 14), 'perceptron': (16, 32), 'mlp': (28, 30), 'resnet': (24, 16),
    'rnn': (12, 30), 'lstm': (14, 24), 'transformer_base': (24, 16), 'gru': (12, 28), 'wavenet': (28, 24),
    'batchnorm': (28, 22),
}


CY, GN, MG = (60, 220, 230), (80, 170, 60), (220, 40, 150)
EYES.update({   # round 3: the shared eye convention (clean2.gba_eye) placed on the faces that did not read at 1x
    'claude_fable': [(20, 26, dict(iris=OR)), (10, 26, dict(iris=OR))],
    'claude_sonnet': [(17, 24, dict(iris=OR)), (7, 25, dict(iris=OR))],
    'claude_opus': [(13, 19, dict(iris=OR)), (6, 19, dict(iris=OR))],
    'gpt_5_5': [(22, 24, dict(iris=CY)), (12, 24, dict(iris=CY))],
    'gpt_5_5_thinking': [(21, 29, dict(iris=CY)), (13, 29, dict(iris=CY))],
    'gpt_5_5_xhigh': [(21, 26, dict(iris=CY)), (13, 26, dict(iris=CY))],
    'deepseek_pro': [(11, 18, dict(iris=CY)), (18, 18, dict(iris=CY))],
    'gemma_4': [(22, 23, dict(iris=GN)), (30, 23, dict(iris=GN))],
    'llama_scout': [(21, 25, dict(h=2)), (28, 25, dict(h=2))],
    'sgd': [(14, 39, dict(iris=GN))],
    'momentum': [(10, 36, dict(iris=GN))],
    'relu': [(8, 20, dict(iris=MG))],
    'mistral_small': [(14, 30, dict(iris=OR)), (8, 31, dict(iris=OR))],
    'gemini_flash': [(21, 34), (32, 34)],
})


# round 4: the GPT 5.5 line and the Gemini line were redesigned; their round-3 hand data is void
for _k in ('gpt_5_5', 'gpt_5_5_thinking', 'gpt_5_5_xhigh', 'gemini_flash', 'gemini_pro'):
    EYES.pop(_k, None)
    FACE.pop(_k, None)



def _cap(a, base, x0, x1, h, D, T, L):
    """Rounded head dome of height h sitting on row `base` from x0 to x1 (inclusive), 1-px outline D,
    body T, a light patch L at the top-left (top-left light)."""
    w = x1 - x0
    for k in range(h + 1):          # k = 0 is the row just above `base`
        y = base - 1 - k
        inset = int(round((w / 2) * (1 - (1 - (k / (h + 1)) ** 2) ** 0.5))) + (1 if k else 0)
        lo, hi = x0 + inset, x1 - inset
        if lo > hi:
            break
        for x in range(lo, hi + 1):
            top = k == h or x in (lo, hi)
            a[y, x, :3] = D if top else T
            a[y, x, 3] = 255
        if k >= h - 2 and k < h:
            for x in range(lo + 2, lo + 2 + max(2, (hi - lo) // 4)):
                a[y, x, :3] = L
    # the old dark rim along `base` is now inside the head
    row = a[base, x0 + 1:x1]
    dark = (row[:, 3] > 0) & (row[:, :3].astype(int) @ np.array([299, 587, 114]) // 1000 < 60)
    row[dark, :3] = T


def _mini_fins(front, back):
    """gpt_5_4_mini: leaf ears + tuft replaced by the line's short rounded fins and a coin (round 5),
    on the front and the back."""
    D, T, L = (6, 96, 98), (8, 142, 143), (56, 236, 228)
    cm = dict(D=D, T=T, L=L)
    fin = ["..DDDD..", ".DLLTTD.", "DLLTTTTD", "DLTTTTTD", "DTTTTTTD", ".DTTTTD.", "..DTTD..", "...DD..."]
    coin = [".ooooo.", "oHHGGGo", "oHGGGdo", "oGGdGdo", "oGGGGdo", "oGdddd o".replace(" ", ""), ".ooooo."]
    coin[5] = "oGddddo"
    out = []
    for im, base, x0, x1, h, fy, fl, fr, cx, cy in ((front, 28, 14, 48, 8, 23, 6, 51, 28, 10),
                                                   (back, 20, 9, 55, 11, 11, 1, 55, 29, 0)):
        a = np.array(im)
        a[:base, max(0, x0 - 4):min(64, x1 + 8)] = 0
        _cap(a, base, x0, x1, h, D, T, L)
        im = Image.fromarray(a)
        im = C.put(im, pmap(fl, fy, fin, cm))
        im = C.put(im, pmap(fr, fy, [r[::-1] for r in fin], cm))
        im = C.put(im, pmap(cx, cy, coin, COIN))
        out.append(im)
    return out[0], out[1]


def _xhigh_gold(front, back):
    """GPT 5.5 xhigh: the crown coins reduced to a dull bronze; give them the line's gold."""
    def fix(im):
        a = np.array(im)
        top = np.zeros(a.shape[:2], bool)
        top[:16] = True
        rgb = a[..., :3].astype(int)
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        bronze = top & (a[..., 3] > 0) & (r > g + 20) & (g > b + 10) & (r > 90)
        lum = rgb @ np.array([299, 587, 114]) // 1000
        a[bronze & (lum >= 120), :3] = COIN['G']
        a[bronze & (lum < 120), :3] = COIN['d']
        plum = top & (a[..., 3] > 0) & (r > g + 25) & (b > g)
        a[plum, :3] = COIN['d']
        return Image.fromarray(a)
    return fix(front), fix(back)


def _flash_twins(front, back):
    """Gemini Flash: a value step between the twins (rose twin one step darker, its white parts
    pink) and a readable face on the light blue twin (round 5)."""
    a = np.array(front)
    H, W = a.shape[:2]
    rgb = a[..., :3].astype(int)
    op = a[..., 3] > 0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    pink = op & (r > g + 30) & (r > 150)
    region = np.zeros((H, W), bool)
    region[31:, 25:] = True
    white = op & (rgb.min(-1) > 225) & region
    out = a.copy()
    cache = {}
    for y, x in zip(*np.nonzero(pink | white)):
        c = tuple(rgb[y, x])
        if c not in cache:
            cache[c] = (240, 150, 190) if c in [tuple(v) for v in rgb[white]] else C.shade(c, dl=-0.09, hue=0.2)
        out[y, x, :3] = cache[c]
    im = Image.fromarray(out)
    F, N, P = (250, 246, 236), (26, 40, 110), (60, 110, 200)
    face = {}
    for y in range(24, 32):
        for x in range(15, 29):
            if a[y, x, 3]:
                face[(x, y)] = F
    face.update({(15, 24): P, (16, 24): P, (27, 24): P, (28, 24): P})
    im = C.put(im, face)
    im = C.eyes(im, [(17, 25, dict(pupil=N)), (24, 25, dict(pupil=N))])
    im = C.put(im, {(20, 29): N, (21, 30): N, (22, 30): N, (23, 29): N})
    # the rose twin's face (mid pink mask, plum eyes with glints)
    Q, M = (246, 182, 206), (96, 24, 70)
    im = C.put(im, {(x, y): Q for y in range(33, 40) for x in range(31, 40) if np.array(im)[y, x, 3]})
    im = C.eyes(im, [(32, 34, dict(pupil=M)), (37, 34, dict(pupil=M))])
    im = C.put(im, {(34, 38): M, (35, 38): M})
    return im, back


POST = {'gpt_5_4_mini': _mini_fins, 'gpt_5_5_xhigh': _xhigh_gold, 'gemini_flash': _flash_twins}


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--gen' in sys.argv:
        sid = args[0]
        side = args[1] if len(args) > 1 else 'front'
        print(gen(sid, side, force='--force' in sys.argv))
    else:
        for k, v in build(args or None).items():
            print(k, v)
