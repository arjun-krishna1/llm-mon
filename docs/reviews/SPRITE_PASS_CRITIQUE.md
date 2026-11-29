# Sprite pass critique (2026-11-29)

The owner sent three screenshots of the live game (rival battle intro, party menu, SoMa
Node with the fleece-vest VC) and one reference for the quality bar: an overworld scene
from a commercial GBA RPG. The reference is a bar only (consistent pixel grid, small
palettes, clean outlines, a varied cast). Nothing in it was copied or traced.

Two critiques were written independently, then the three areas were reworked.

## Critique 1 (Claude)

**Battle trainers.** The player and the rival are not drawn by the same hand. The rival
is a slim, realistically proportioned figure about 20px wide and 50px tall, with fine
two-pixel folds. The player's back sprite is a chibi: the hair mass is half the sprite
and the clusters are twice as coarse, so the two read as different pixel densities even
though both are 64px sprites at 1:1. The hoodie has more fold lines than the whole of
the rival. The reference keeps one head-to-body ratio and one cluster size for every
person on screen.

**Party menu icons.** The weakest art in the game. Each 16px icon is a 64px painting
shrunk by four, so eyes, horns and markings average into a dark lump with stray bright
pixels. Two of the six icons in the screenshot cannot be told apart by shape. They sit
in a row that is otherwise crisp, which makes them look like a lower resolution than
the text next to them. Empty slots are plain grey slabs.

**Overworld people.** Individually the 16x24 figures are sound: readable faces, three
tones, a clean outline. The problem is the crowd. Every adult is built on one 8px torso
at one height, and the maps place `man` 17 times and `woman` 14 times, including two
identical green-shirted men either side of the player in the screenshot. Bodies made for
exactly these characters (the VC's fleece vest, the barista, the busker) existed but were
not assigned. In the reference no two people in view share a silhouette: hats, hair
volume, coat length and build all vary.

**Framing.** The dialogue frame and name plate are heavy for a 240x160 screen but
consistent with each other; they were left alone.

## Critique 2 (Codex, verbatim)

Codex was given the four images and no conclusions.

The reference has a coherent scale: people, buildings, props, and terrain share controlled detail and shading. Images 1–3 have attractive environments, but the characters feel less resolved. Their main problem is **inconsistent visual density**: elaborate hair and clothing textures sit beside blunt anatomy and muddy silhouettes. Browser enlargement exposes every weak cluster.

Pixel sizes below refer to the underlying artwork, before enlargement.

**Battle trainer sprites — highest-impact fixes**

1. **Unify the rendering style.** The player’s back sprite has numerous orange clothing folds and a heavily articulated hair contour; the rival’s torso becomes a dark, indistinct mass. Set both to roughly 12–16 colors, with three shades per major material and one consistent light direction. Remove isolated shading pixels that describe neither volume nor a fold.
2. **Rebuild the rival’s proportions.** His narrow torso, long legs, and tiny feet make the stance look spindly. On a roughly 64-pixel-high sprite, widen the shoulders and hips by 2–3 pixels and give each shoe another 1–2 pixels of width. Clarify the pelvis-to-leg connection.
3. **Simplify the player’s hair silhouette.** The large spiky mass dominates the back sprite and competes with the shoulders. Consolidate small teeth into a few deliberate locks; separate hair, scarf, and jacket with clean value changes.
4. **Normalize outlines and internal separation.** Use predominantly one-pixel contours, allowing thicker dark clusters only at overlaps. Separate the rival’s bent arm from his torso and his hand from his face. The dialogue frame also needs fewer nested borders; its thickness competes with the figures.

**Party menu creature icons — highest-impact fixes**

1. **Redraw them specifically for icon scale.** SAM reads as a teal lump with protrusions; GLM reads as a purple-black knot with bright fragments. Use a consistent 16×16 canvas and recognizable occupied height. Design each silhouette in one color before adding shading.
2. **Give each creature one unmistakable identifying feature.** Preserve a clear head/body relationship plus one distinctive horn, ear, tail, or limb arrangement. GLM’s tiny appendages currently fragment its outline. Merge or remove details that cannot survive at one pixel.
3. **Reduce and separate the palette.** Target 5–8 colors per icon. Lift GLM’s purple body away from its near-black outline; SAM needs clearer separation between face and body. Reserve the brightest pixels for one focal feature.
4. **Make the UI support the icons.** The enormous names and repeated heavy bevels overpower them. Reduce name lettering slightly, standardize icon insets, and simplify slot borders. Keep the orange selection cue, but add a small cursor so selection does not depend entirely on color.

**Overworld people — highest-impact fixes**

1. **Establish one construction standard.** Use a consistent canvas around 16×24 pixels, with shared head, shoulder, waist, and foot landmarks. The current oversized dark hair masses and narrow bodies feel crude beside the detailed architecture.
2. **Differentiate silhouettes.** The two green-shirted figures look effectively duplicated. Vary height, shoulder width, hairstyle, posture, and garment length. Characters should remain distinguishable when filled solid black.
3. **Replace dark blobs with readable clusters.** Limit hair to a base, shadow, and restrained highlight. Separate faces from collars and arms from torsos; avoid thick outlines swallowing hands and necks.
4. **Match environmental contrast and framing.** Reduce harsh internal blacks while preserving outer silhouettes. Slim the dialogue borders and speaker plaque: together they obscure too much of the town. The reference’s useful lesson is disciplined scale and clustering; develop an original character vocabulary within those constraints.

## Where the two agree, and what was done

| Point | Raised by | Done in this pass |
| --- | --- | --- |
| Party icons are illegible lumps; design them for their size | both | Replaced in the party menu by 22px head portraits cut 1:1 from the battle sprite (`tools/art/sprites/faces.py`, `mons/<id>_face.png`), on a tinted well at the left of each row. Same pixel density as the rest of the screen; 73 of 107 head positions are hand-placed |
| Two townspeople are the same sprite; vary silhouette, height, build, hair | both | 23 new bodies in `people.py` with three builds (`broad`, `stout`, `short`), four new hair or hat shapes (afro, buzz cut, hood, sun hat) and new outfit details (overalls, hooped shirt, sunglasses). 53 NPC placements across 14 maps reassigned in `tools/maps/*.py`; the VC now wears his fleece vest |
| Player back and rival front do not match in rendering | both | New `trainer_back` drawn to the opponents' proportions and cluster size (see the sprite catalog) |
| Rival's stance is spindly; widen shoulders and feet | Codex | Not done: `yilong_front` is an owner-pinned portrait. Left for a decision |
| Dialogue frame and name plate are heavy | both | Not done: outside the three areas asked for |
| Party names oversized, add a cursor | Codex | Not done: engine layout, outside this pass |

Still open: the 16px `_icon` files are unchanged and are still used by the PromptDex list
and the storage box; they have the same problem and could take the portraits too.

## Before and after, in the running game

Captured from a local build with the `?debug=1` hooks, same seed and same positions:
`sprite_pass/01_battle_before_after.png`, `02_party_before_after.png`,
`03_soma_before_after.png`, `04_hayes_before_after.png`.
