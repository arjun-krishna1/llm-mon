"""Menu portraits for every creature (sprite pass 2026-11-29; sprite overhaul 2, SPR-C2).

    python3 tools/art/sprites/faces.py            # all creatures
    python3 tools/art/sprites/faces.py glm grok

mons/<id>_face.png = 22x22, transparent. It is a 1:1 window cut from the built
64px front sprite and centred on the head, so the party menu shows the same
crisp pixels as the battle (eyes, horns, markings) instead of a whole body
shrunk to 16px, which turned most creatures into dark lumps. Nothing is scaled
or re-quantised: the portrait has exactly the front sprite's pixel density.

The engine (PartyScreen) draws it on a tinted tab at the left end of the row
and shows a 21x19 crop, sliding the crop by 1px for the selected row's bob.

HEAD holds the hand-placed head centre (x, y) in front-sprite pixels. Species
not listed use `auto_window` (left-most upper mass: creatures face left); add
an entry here when a new creature's portrait misses its face. Review sheet:
preview/faces_4x.png.

Sprite overhaul 2 (SPR-C2): the portraits are re-quantised to <= FACE_COLORS colours
(the front's own darkest/lightest tones kept, so eyes and glints survive) and the same
head centre also cuts the 16px menu icon, mons/<id>_icon.png (32x16: two 16x16 frames,
frame 1 one pixel higher), used by the PromptDex list, the storage box, the nickname
prompt and the overworld. The old icons shrank the whole body to 16px and were
illegible; these are 1:1 crops of the head at the battle sprite's pixel density.
ICON_SHIFT nudges a species' icon window (dx, dy) from the face centre.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import SPRITES, PREVIEW, save, new  # noqa: E402
import clean2 as C  # noqa: E402

N = 22
MONS = os.path.join(SPRITES, 'mons')

HEAD = {
    'gemma_4': (30, 15),
    'adam': (17, 16), 'adamw': (27, 11), 'agi': (17, 22), 'alexnet': (14, 32), 'alphago': (17, 12),
    'attention_head': (25, 19), 'bert': (30, 17), 'bpe': (19, 40), 'byte': (17, 40), 'capsule': (15, 48),
    'classifier': (29, 20), 'claude_fable': (19, 29), 'claude_haiku': (29, 18), 'claude_opus': (17, 16),
    'clip': (30, 13), 'cnn': (33, 29), 'command_a': (19, 20), 'constitution_ai': (24, 15),
    'dcgan': (27, 17), 'deepseek_flash': (16, 31), 'deepseek_pro': (25, 22), 'distiller': (27, 31),
    'eliza': (12, 24), 'embedding': (24, 34), 'gemini_flash': (26, 44), 'gemini_pro': (12, 40),
    'glm': (14, 25), 'glm_max': (17, 17), 'glm_plus': (18, 16), 'glove': (17, 30), 'gpt_1': (24, 20),
    'gpt_2': (14, 18), 'gpt_5_4_mini': (25, 33), 'gpt_5_5': (19, 23), 'gpt_5_5_thinking': (25, 19),
    'gpt_5_5_xhigh': (20, 20), 'grok': (32, 18), 'grok_heavy': (32, 16), 'guardrail': (11, 37),
    'hallucihound': (11, 30), 'inception': (12, 36), 'kimi': (30, 13), 'layernorm': (14, 22),
    'lora': (12, 45), 'makemore': (27, 26), 'micrograd': (27, 22), 'mistral_large': (15, 17),
    'mistral_medium': (30, 24), 'mistral_small': (13, 33), 'mlp': (25, 31), 'momentum': (11, 46),
    'n_gram': (14, 40), 'nanogpt': (13, 29), 'perceptron': (15, 31), 'perceptron_mk1': (15, 29),
    'phi': (25, 19), 'proxy_ascendant': (24, 39), 'quantizer': (19, 27), 'qwen': (29, 19),
    'qwen_max': (20, 13), 'relu': (15, 26), 'residual': (13, 40), 'sentencepiece': (25, 21),
    'sgd': (14, 39), 'sigmoid': (11, 38), 't5': (25, 33), 'transformer': (27, 44),
    'transformer_base': (22, 19), 'vgg': (34, 44), 'vq_vae': (15, 36), 'whisper': (25, 29),
    'word2vec': (24, 39),
}


# sprite overhaul 2: head centres of redesigned / rebuilt fronts (override the table above)
HEAD.update({
    'agi': (26, 32), 'alexnet': (31, 21), 'alphago': (14, 13), 'boltzmann_machine': (19, 24),
    'lenet': (16, 33), 'softmax': (19, 29), 'transformer': (27, 14), 'nanochat': (24, 26),
    'rlhf': (27, 12), 'constitution_ai': (29, 13), 'command_a': (20, 18), 'lora': (16, 46), 'proxy_mascot': (22, 30),
    'gru': (13, 33), 'kimi': (27, 22),
})

try:   # SPR-C1: head centres of the first-half creatures redrawn in sprite overhaul 2
    from mons_c1 import HEAD_C1
    HEAD.update(HEAD_C1)
except ImportError:
    pass


def auto_window(im):
    a = np.array(im)[..., 3] > 40
    ys, xs = np.nonzero(a)
    x0, y0, y1 = xs.min(), ys.min(), ys.max() + 1
    up = a[y0:y0 + max(10, int((y1 - y0) * 0.5))]
    cols = np.nonzero(up.sum(0) >= 3)[0]
    lx = cols.min() if len(cols) else x0
    rows = np.nonzero(a[:, lx:lx + N].sum(1) >= 6)[0]
    top = rows.min() if len(rows) else y0
    return lx - 1, top - 2


def window(sid, im):
    if sid in HEAD:
        cx, cy = HEAD[sid]
        wx, wy = cx - N // 2, cy - N // 2
    else:
        wx, wy = auto_window(im)
    return max(0, min(im.width - N, wx)), max(0, min(im.height - N, wy))


def face(sid):
    im = Image.open(os.path.join(MONS, sid + '_front.png')).convert('RGBA')
    wx, wy = window(sid, im)
    out = new(N, N)
    out.alpha_composite(im.crop((wx, wy, wx + N, wy + N)))
    return reduce_colors(out)


FACE_COLORS = 8
ICON = 16
ICON_SHIFT = {}


def reduce_colors(im, n=FACE_COLORS):
    """<= n colours, keeping the darkest (eye ink) and the lightest (glint) tones."""
    a = np.array(im.convert('RGBA'))
    m = a[..., 3] > 0
    if not m.any():
        return im
    cols, cnt = np.unique(a[m][:, :3], axis=0, return_counts=True)
    if len(cols) <= n:
        return im
    L = cols.astype(float) @ np.array([0.3, 0.55, 0.15])
    keep = [tuple(int(v) for v in cols[int(np.argmin(L))]), tuple(int(v) for v in cols[int(np.argmax(L))])]
    out = C.quantize(im, n=n, keep=keep)
    return C.merge_to(out, n=n, keep=keep)


def window_at(sid, im, size):
    if sid in HEAD:
        cx, cy = HEAD[sid]
    else:
        wx, wy = auto_window(im)
        cx, cy = wx + N // 2, wy + N // 2
    dx, dy = ICON_SHIFT.get(sid, (0, 0)) if size == ICON else (0, 0)
    wx, wy = cx - size // 2 + dx, cy - size // 2 + dy
    return max(0, min(im.width - size, wx)), max(0, min(im.height - size, wy))


def icon(sid):
    im = Image.open(os.path.join(MONS, sid + '_front.png')).convert('RGBA')
    wx, wy = window_at(sid, im, ICON)
    a = new(ICON, ICON)
    a.alpha_composite(im.crop((wx, wy, wx + ICON, wy + ICON)))
    a = reduce_colors(a)
    b = new(ICON, ICON)
    b.paste(a.crop((0, 1, ICON, ICON)), (0, 0))
    sheet = new(ICON * 2, ICON)
    sheet.paste(a, (0, 0))
    sheet.paste(b, (ICON, 0))
    return sheet


def ids():
    return sorted(os.path.basename(f)[:-len('_front.png')] for f in glob.glob(os.path.join(MONS, '*_front.png')))


def build(only=None):
    res = {}
    for sid in ids():
        if only and sid not in only:
            continue
        res[sid] = face(sid)
        save(res[sid], SPRITES, 'mons', sid + '_face.png')
        save(icon(sid), SPRITES, 'mons', sid + '_icon.png')
    return res


def preview(res, cols=12, sc=4):
    cw, ch = (N + 4) * sc, (N + 6) * sc
    sheet = Image.new('RGB', (cols * cw, ((len(res) + cols - 1) // cols) * ch), (250, 248, 236))
    d = ImageDraw.Draw(sheet)
    for i, (sid, im) in enumerate(sorted(res.items())):
        chip = Image.new('RGBA', (N, N), (198, 214, 232, 255))
        chip.alpha_composite(im)
        x, y = (i % cols) * cw + 2 * sc, (i // cols) * ch + 2 * sc
        sheet.paste(chip.resize((N * sc, N * sc), Image.NEAREST), (x, y))
        d.text((x, y + N * sc), sid[:14], fill=(0, 0, 0))
    os.makedirs(PREVIEW, exist_ok=True)
    path = os.path.join(PREVIEW, 'faces_4x.png')
    sheet.save(path)
    return path


if __name__ == '__main__':
    r = build(sys.argv[1:] or None)
    print(len(r), 'faces')
    if not sys.argv[1:]:
        print(preview(r))
