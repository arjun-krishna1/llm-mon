"""Whole-creature menu minis (sprite overhaul 2, SPR-C2 round 2).

    python3 tools/art/sprites/minis.py            # all creatures -> mons/<id>_icon.png + _face.png
    python3 tools/art/sprites/minis.py glm grok

The menus need a purpose-drawn mini sprite of the WHOLE creature, not a crop of the
64px head (a crop is a mosaic of body fragments). Each mini is made from the final
front sprite:

  1. segment the body into its K dominant colour regions (OKLab k-means; the sprite's
     own outline ring is ignored),
  2. reduce the whole body into the box with a REGION-MAJORITY downscale: every mini
     pixel takes the region that covers most of its source block, so shapes stay
     solid instead of averaging into mud; the darkest region (eyes, pupils) wins a
     block it covers by a quarter, so faces survive,
  3. drop single-pixel specks, add a 1-px COLOURED outline outside the body (a dark,
     cooler tone of the region it borders; darker along the bottom),
  4. cap at MAX_COLORS colours, then apply hand-placed pixels from FIX.

mons/<id>_icon.png  32x16: two 16x16 frames (frame 1 = 1px higher), body box 14x14,
                    used by the PromptDex list, the storage box, the nickname prompt.
mons/<id>_face.png  20x20 party-menu mini (body box 18x18), transparent background.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import clean2 as C  # noqa: E402
from common import SPRITES, save  # noqa: E402

MONS = os.path.join(SPRITES, 'mons')
MAX_COLORS = 8
K = 5
PARTY = 20

# per-species options: k (regions), crop (x0, y0, x1, y1) in front px to drop far
# appendages (long tails / floating motifs) before the reduction, eye weight
OPTS = {}
# hand-placed pixels per species and size: {(sid, size): {(x, y): rgb}}
FIX = {}


def ids():
    return sorted(os.path.basename(f)[:-len('_front.png')] for f in glob.glob(os.path.join(MONS, '*_front.png')))


def regions(a, m, k):
    """Label opaque pixels into k colour regions (OKLab k-means, sprite edge ignored)."""
    e = C.edge_mask(a)
    inner = m & ~e
    src = inner if inner.sum() > 20 else m
    cols, inv, cnt = np.unique(a[src][:, :3], axis=0, return_inverse=True, return_counts=True)
    P = C.to_oklab(cols.astype(float))
    Cc, lab = C._kmeans_lab(P, cnt.astype(float), min(k, len(cols)))
    allP = C.to_oklab(a[m][:, :3].astype(float))
    L = np.full(m.shape, -1)
    L[m] = ((allP[:, None, :] - Cc[None]) ** 2).sum(-1).argmin(1)
    # palette = the commonest real colour of each region (no averaged mud)
    pal = []
    for j in range(len(Cc)):
        sel = (L == j) & src
        if not sel.any():
            sel = L == j
        if not sel.any():
            pal.append((0, 0, 0))
            continue
        c, n = np.unique(a[sel][:, :3], axis=0, return_counts=True)
        pal.append(tuple(int(v) for v in c[int(np.argmax(n))]))
    return L, pal, e


def mini(sid, size, box=None):
    if sid in HAND:
        return HAND[sid](size)
    o = OPTS.get(sid, {})
    im = Image.open(os.path.join(MONS, sid + '_front.png')).convert('RGBA')
    a = np.array(im)
    a[..., 3] = np.where(a[..., 3] > 127, 255, 0)
    if o.get('crop'):
        x0, y0, x1, y1 = o['crop']
        keep = np.zeros(a.shape[:2], bool)
        keep[y0:y1, x0:x1] = True
        a[~keep] = 0
    m = a[..., 3] > 0
    ys, xs = np.nonzero(m)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    m = a[..., 3] > 0
    H, W = m.shape
    L, pal, e = regions(a, m, o.get('k', K))
    lum = [C.lum(c) for c in pal]
    dark = int(np.argmin(lum))
    darkr = np.array([l_ < 42 for l_ in lum])
    if darkr.all():
        darkr[:] = False
    bw = box or size - 2
    s = min(bw / W, bw / H)
    tw, th = max(1, round(W * s)), max(1, round(H * s))
    xs_ = np.linspace(0, W, tw + 1)
    ys_ = np.linspace(0, H, th + 1)
    out = np.full((th, tw), -1)
    for y in range(th):
        y0, y1 = int(ys_[y]), max(int(ys_[y]) + 1, int(round(ys_[y + 1])))
        for x in range(tw):
            x0, x1 = int(xs_[x]), max(int(xs_[x]) + 1, int(round(xs_[x + 1])))
            blk = m[y0:y1, x0:x1]
            if blk.mean() < o.get('cov', 0.4):
                continue
            lab = L[y0:y1, x0:x1][blk]
            # line-art (dark regions) and the sprite's own outline barely vote: the mini is
            # built from the body colours, its outline and eyes are redrawn afterwards
            w = np.where(e[y0:y1, x0:x1][blk], 0.1, 1.0) * np.where(darkr[lab], o.get('darkw', 0.15), 1.0)
            votes = np.bincount(lab, weights=w, minlength=len(pal))
            out[y, x] = int(np.argmax(votes))
    # specks: clusters of <= 2 px of a region (any region but the eye ink) take the
    # region that surrounds them; eyes are re-placed below from the front's own eyes
    for _ in range(3):
        nxt = out.copy()
        seen = np.zeros_like(out, bool)
        for y in range(th):
            for x in range(tw):
                c = out[y, x]
                if c < 0 or seen[y, x]:
                    continue
                comp, st = [], [(y, x)]
                seen[y, x] = True
                while st:
                    yy, xx = st.pop()
                    comp.append((yy, xx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        Y, X = yy + dy, xx + dx
                        if 0 <= Y < th and 0 <= X < tw and not seen[Y, X] and out[Y, X] == c:
                            seen[Y, X] = True
                            st.append((Y, X))
                if len(comp) > o.get('cluster', 3):
                    continue
                nb = [out[yy + dy, xx + dx] for yy, xx in comp for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                      if 0 <= yy + dy < th and 0 <= xx + dx < tw and out[yy + dy, xx + dx] >= 0 and out[yy + dy, xx + dx] != c]
                if len(nb) >= 3:
                    v = max(set(nb), key=nb.count)
                    for yy, xx in comp:
                        nxt[yy, xx] = v
        out = nxt
    # lone dark pixels on the silhouette edge are outline debris, not eyes
    body = out >= 0
    pad = np.pad(body, 1)
    edge = body & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    res = np.zeros((size, size, 4), np.uint8)
    eyecols = []
    ox = (size - tw) // 2
    oy = size - 1 - th if o.get('bottom', True) else (size - th) // 2
    for y in range(th):
        for x in range(tw):
            c = out[y, x]
            if c < 0:
                continue
            if c == dark and edge[y, x]:
                nb = [out[y + dy, x + dx] for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                      if 0 <= y + dy < th and 0 <= x + dx < tw and out[y + dy, x + dx] >= 0 and out[y + dy, x + dx] != dark]
                if nb:
                    c = max(set(nb), key=nb.count)
            res[oy + y, ox + x, :3] = pal[c]
            res[oy + y, ox + x, 3] = 255
    # eyes: the front's own eyes (dark enclosed clusters near the head centre), mapped
    # into the mini and redrawn as solid dark blocks with a glint
    for (ey, ex, eh, ew), col in eyes_of(sid, a, xs.min(), ys.min()):
        my, mx = oy + int((ey + eh / 2) * s), ox + int((ex + ew / 2) * s)
        if not (0 <= my < size and 0 <= mx < size and res[my, mx, 3]):
            continue
        y0_, y1_ = max(0, my - 2), min(size, my + 3)
        x0_, x1_ = max(0, mx - 2), min(size, mx + 3)
        body = res[y0_:y1_, x0_:x1_]
        bl = body[body[..., 3] > 0][:, :3].astype(float) @ np.array([0.3, 0.55, 0.15])
        on_dark = bl.size and np.median(bl) < 95
        light = col if C.lum(col) > 150 else (246, 246, 240)
        ink = col if C.lum(col) <= 150 else (40, 24, 40)
        if size >= 20:
            pts = {(mx, my - 1): light if on_dark else ink, (mx, my): ink if not on_dark else light,
                   (mx + 1, my - 1): ink if not on_dark else light, (mx + 1, my): ink if not on_dark else light}
            if not on_dark:
                pts[(mx, my - 1)] = (255, 255, 255)
        else:
            pts = {(mx, my): light if on_dark else ink}
        eyecols.append(pts)
    img = outline(Image.fromarray(res))
    # colour cap BEFORE the eyes go in, so the outline keeps its own coloured tones
    img = C.merge_to(img, n=MAX_COLORS - 2, keep=[pal[dark]]).copy()
    px = img.load()
    for pts in eyecols:
        for (xx, yy), c in pts.items():
            if 0 <= yy < size and 0 <= xx < size and px[xx, yy][3]:
                px[xx, yy] = tuple(c[:3]) + (255,)
    if (sid, size) in FIX:
        img = C.put(img, FIX[(sid, size)])
    for fn in POST.get(sid, ()):
        img = fn(img, size)
    return img


def _recolor_mini(pred, col):
    def f(img, size):
        a = np.array(img)
        for y, x in zip(*np.nonzero(a[..., 3])):
            if pred(tuple(int(v) for v in a[y, x, :3])):
                a[y, x, :3] = col
        return Image.fromarray(a)
    return f


def _streaks(col=(250, 222, 150)):
    """Speed streaks on the left of the body (momentum): three short horizontal lines."""
    def f(img, size):
        a = np.array(img)
        m = a[..., 3] > 0
        for k, yy in enumerate((size // 2 - 2, size // 2 + 1, size // 2 + 4)):
            xs = np.nonzero(m[yy])[0]
            if len(xs):
                x0 = xs.min()
                for x in range(max(0, x0 - 3 - (k % 2)), x0):
                    a[yy, x] = list(col) + [255]
        return Image.fromarray(a)
    return f


def _cool(c):
    r, g, b = c
    return b > r + 15 and b > 150 and r > 120   # pale lavender / ice-blue markings


def _feat(*spots):
    """Hand-placed identifying features, given relative to the mini's body box so the same
    spec serves the 16 px icon and the 20 px party mini: (fx, fy, w, h, rgb[, over]) puts a
    w x h block (scaled x1.25 on the 20 px mini) at fx/fy of the body's width/height; `over`
    lets it stand outside the silhouette (antenna beads, halos, crests)."""
    def f(img, size):
        a = np.array(img)
        m = a[..., 3] > 0
        ys, xs = np.nonzero(m)
        if not len(xs):
            return img
        x0, x1, y0, y1 = xs.min() + 1, xs.max() - 1, ys.min() + 1, ys.max() - 1
        k = 1.25 if size >= 20 else 1.0
        for sp in spots:
            fx, fy, w, h, col = sp[:5]
            over = len(sp) > 5 and sp[5]
            X = int(round(x0 + fx * (x1 - x0)))
            Y = int(round(y0 + fy * (y1 - y0)))
            new = []
            for yy in range(Y, Y + max(1, int(round(h * k)))):
                for xx in range(X, X + max(1, int(round(w * k)))):
                    if 0 <= xx < size and 0 <= yy < size and (over or m[yy, xx]):
                        a[yy, xx] = list(col) + [255]
                        new.append((yy, xx))
            if over:   # outline the part that stands outside the body
                oc = list(C.shade(col, dl=-0.35, hue=0.5, chroma=0.9)) + [255]
                taken = set(new)
                for yy, xx in new:
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        Y2, X2 = yy + dy, xx + dx
                        if 0 <= Y2 < size and 0 <= X2 < size and not a[Y2, X2, 3] and (Y2, X2) not in taken:
                            a[Y2, X2] = oc
                m = a[..., 3] > 0
        return Image.fromarray(a)
    return f


def outline_fill(img):
    """Re-outline after spots were placed outside the silhouette (outline only where missing)."""
    a = np.array(img)
    m = a[..., 3] > 0
    o = np.array(outline(Image.fromarray(a)))
    return Image.fromarray(np.where(m[..., None], a, o))


GOLD, ORG, CYAN, VIO, BLUE, RED = (244, 186, 44), (240, 138, 36), (90, 228, 228), (170, 96, 222), (64, 132, 232), (220, 60, 60)
INK = (44, 26, 44)

# sibling separation (critique: RNN / LSTM / Transformer(base), SGD / Momentum read alike)
POST = {
    'transformer_base': [_recolor_mini(_cool, (120, 150, 236))],  # deeper blue orbs
    'momentum': [_streaks(), _feat((0.1, 0.0, 2, 1, (250, 222, 150), True))],
    # hand-placed identifying features (critique round 3: lines that read alike at 1x)
    'claude_haiku': [_feat((0.22, -0.08, 1, 2, INK, True), (0.48, -0.08, 1, 2, INK, True), (0.3, 0.3, 1, 1, ORG))],
    'claude_fable': [_feat((0.6, 0.62, 2, 2, GOLD), (0.22, 0.3, 1, 1, ORG))],
    'claude_sonnet': [_feat((0.18, -0.06, 1, 2, INK, True), (0.55, 0.55, 2, 2, GOLD), (0.3, 0.92, 4, 1, ORG))],
    'claude_opus': [_feat((0.45, 0.45, 1, 1, GOLD), (0.66, 0.42, 1, 1, GOLD), (0.2, 0.3, 1, 1, ORG))],
    'gpt_5_4_mini': [_feat((0.33, 0.55, 1, 2, CYAN), (0.62, 0.55, 1, 2, CYAN), (0.95, 0.1, 1, 1, CYAN, True))],
    'gpt_5_5': [_feat((0.42, -0.1, 2, 1, GOLD, True), (0.35, 0.3, 1, 1, CYAN))],
    'gpt_5_5_thinking': [_feat((0.05, -0.12, 1, 2, GOLD, True), (0.3, -0.18, 1, 2, GOLD, True), (0.55, -0.18, 1, 2, GOLD, True),
                                 (0.8, -0.12, 1, 2, GOLD, True))],   # four-coin arc
    'gpt_5_5_xhigh': [_feat((0.32, -0.08, 4, 1, GOLD, True), (0.05, 0.45, 2, 2, (110, 220, 210)))],
    'gpt_1': [_feat((0.45, -0.08, 2, 1, GOLD, True), (0.4, 0.45, 1, 1, INK))],
    'gpt_2': [_feat((0.25, -0.08, 1, 1, GOLD, True), (0.6, -0.08, 1, 1, GOLD, True), (0.85, 0.45, 1, 2, (60, 160, 150)))],
    'gemini_flash': [_feat((0.1, 0.25, 3, 3, (110, 170, 240)), (0.6, 0.6, 3, 3, (240, 140, 190)))],
    'gemini_pro': [_feat((0.05, 0.3, 3, 4, (110, 170, 240)), (0.65, 0.45, 3, 4, (240, 140, 190)), (0.2, 0.55, 8, 1, GOLD))],
    'glm': [_feat((0.28, 0.38, 1, 1, (190, 236, 80)), (0.48, 0.38, 1, 1, (190, 236, 80)))],
    'glm_plus': [_feat((0.12, 0.05, 3, 2, VIO)), _feat((0.2, 0.25, 1, 1, (190, 236, 80)))],
    'glm_max': [_feat((0.08, -0.06, 2, 1, VIO, True), (0.36, -0.1, 2, 1, VIO, True), (0.62, -0.06, 2, 1, VIO, True))],
    'llama_scout': [_feat((0.3, 0.25, 1, 1, INK))],
    'llama_maverick': [_feat((0.3, 0.35, 1, 1, GOLD), (0.34, 0.5, 1, 1, GOLD), (0.3, 0.2, 1, 1, INK))],
    'llama_behemoth': [_feat((0.45, 0.32, 3, 1, GOLD), (0.25, 0.25, 1, 1, INK))],
    'mistral_small': [_feat((0.15, 0.3, 1, 1, INK))],
    'mistral_medium': [_feat((0.6, 0.6, 2, 2, (120, 170, 230)), (0.15, 0.3, 1, 1, INK))],
    'mistral_large': [_feat((0.2, 0.3, 1, 1, INK), (0.1, -0.08, 3, 1, (250, 150, 90), True))],
    'rnn': [_feat((0.85, 0.15, 2, 2, BLUE), (0.25, 0.3, 1, 1, INK))],
    'gru': [_feat((0.55, 0.3, 2, 1, BLUE), (0.2, 0.3, 1, 1, INK), (0.05, 0.6, 1, 3, (236, 168, 48)))],
    'sgd': [_feat((0.4, 0.35, 1, 1, (110, 200, 90)), (0.65, 0.6, 1, 1, (110, 200, 90)))],
    'adam': [_feat((0.85, 0.55, 2, 2, (110, 220, 150)), (0.25, 0.2, 1, 1, INK))],
    'adamw': [_feat((0.85, 0.55, 2, 2, (110, 220, 150)), (0.3, 0.05, 2, 1, (210, 220, 230), True), (0.25, 0.2, 1, 1, INK))],
    'byte': [_feat((0.3, 0.35, 1, 1, (120, 240, 180)), (0.5, 0.35, 1, 1, (120, 240, 180)), (0.7, 0.35, 1, 1, (120, 240, 180)))],
    'bpe': [_feat((0.5, 0.0, 1, 10, (244, 186, 44)), (0.15, 0.5, 8, 1, (244, 186, 44)))],
    'lstm': [_recolor_mini(_cool, (236, 168, 48)), _feat((0.3, -0.08, 4, 1, (236, 168, 48), True))],
    'mingpt': [_feat((0.3, 0.3, 1, 1, (40, 190, 140)), (0.6, 0.55, 2, 1, (60, 64, 90)))],
    'nanogpt': [_streaks((130, 236, 180)), _feat((0.2, 0.3, 1, 1, (40, 190, 140)), (0.45, 0.25, 4, 1, (60, 64, 90)))],
    'nanochat': [_feat((0.3, 0.3, 1, 1, (40, 190, 140)), (0.9, -0.05, 2, 2, (130, 236, 180), True))],
    'perceptron_mk1': [_feat((0.75, 0.55, 3, 3, (255, 220, 70)), (0.15, -0.06, 1, 1, GOLD, True), (0.3, -0.1, 1, 1, GOLD, True),
                             (0.1, 0.5, 1, 1, ORG))],
    'lenet': [_feat((0.45, -0.08, 1, 2, CYAN, True), (0.6, -0.1, 1, 2, CYAN, True), (0.7, 0.5, 1, 2, (40, 60, 140)),
                    (0.82, 0.5, 1, 2, (40, 60, 140)), (0.15, 0.35, 1, 1, (60, 170, 240)))],
    'alexnet': [_feat((0.3, 0.1, 4, 2, (70, 110, 190)), (0.4, 0.3, 1, 1, GOLD), (0.55, 0.3, 1, 1, GOLD))],
    'transformer': [_feat((0.47, 0.2, 1, 6, GOLD), (0.45, 0.15, 1, 1, GOLD), (0.2, -0.04, 1, 1, CYAN, True),
                          (0.75, -0.04, 1, 1, CYAN, True))],
    'alphago': [_feat((0.1, 0.05, 2, 1, RED), (0.0, 0.2, 1, 1, GOLD, True))],
    'agi': [_feat((0.38, 0.38, 1, 2, (150, 84, 20)), (0.56, 0.38, 1, 2, (150, 84, 20)))],
}


# sid -> eyes as (x, y[, rgb]) in FRONT pixels, read off each final front by hand
# (an empty list = no visible eye at icon size; species not listed use the detection)
EYES_FORCE = set()   # species whose EYES entry wins over the detection
EYES = {'proxy_mascot': [(10, 30, (52, 150, 230)), (24, 30, (52, 150, 230))], 'proxy_student': [(15, 15, (52, 150, 230)), (24, 15, (52, 150, 230))], 'proxy_needle': [(17, 18, (52, 150, 230)), (26, 18, (60, 200, 150))], 'proxy_ascendant': [(22, 19), (31, 19)], 'perceptron_mk1': [(6, 32), (13, 32)], 'adam': [(13, 10)], 'adamw': [(16, 12)], 'agi': [(19, 30), (30, 30)], 'alexnet': [(28, 18), (34, 18)], 'alphago': [(15, 13)], 'attention_head': [(20, 19), (27, 18)], 'awd_lstm': [(11, 23), (21, 22)], 'batchnorm': [(25, 25), (33, 25)], 'bert': [(24, 17)], 'boltzmann_machine': [(13, 21), (22, 21)], 'bpe': [(11, 39, (250, 250, 250)), (20, 40, (250, 250, 250))], 'byte': [(10, 38, (250, 250, 250)), (20, 40, (250, 250, 250))], 'capsule': [(11, 47), (18, 47)], 'char_rnn': [(13, 24), (18, 26)], 'classifier': [(21, 17), (30, 16)], 'claude_fable': [(13, 35, (244, 150, 40)), (19, 35, (244, 150, 40))], 'claude_haiku': [(19, 28), (27, 28)], 'claude_opus': [(8, 21, (244, 150, 40)), (15, 21, (244, 150, 40))], 'claude_sonnet': [(7, 21, (244, 150, 40)), (14, 21, (244, 150, 40))], 'clip': [(24, 10)], 'cnn': [(24, 27), (35, 28)], 'command_a': [(17, 13)], 'command_r': [(19, 8)], 'constitution_ai': [(29, 9)], 'dcgan': [(19, 21), (31, 20)], 'deepseek_flash': [], 'deepseek_pro': [], 'distiller': [(22, 32), (30, 32)], 'dropout': [(9, 32), (16, 35)], 'eliza': [(12, 25)], 'embedding': [(20, 34), (26, 34)], 'entropy': [(8, 30, (60, 220, 240)), (15, 29, (60, 220, 240))], 'gelu': [(11, 11), (17, 11)], 'gemini_flash': [], 'gemini_pro': [], 'gemma_4': [(25, 17), (33, 17)], 'glm': [(12, 29, (196, 236, 80)), (20, 29, (196, 236, 80))], 'glm_max': [(6, 16, (196, 236, 80)), (13, 14, (196, 236, 80))], 'glm_plus': [(8, 17, (196, 236, 80)), (15, 17, (196, 236, 80))], 'glove': [(13, 27), (21, 27)], 'gpt_1': [(16, 24), (23, 24)], 'gpt_2': [(16, 22), (21, 22)], 'gpt_5_4_mini': [(21, 31, (120, 240, 200)), (30, 31, (120, 240, 200))], 'gpt_5_5': [(16, 33, (60, 220, 240)), (22, 33, (60, 220, 240))], 'gpt_5_5_thinking': [(19, 31), (24, 31)], 'gpt_5_5_xhigh': [], 'grok': [(25, 17, (250, 250, 250))], 'grok_heavy': [(30, 16, (60, 220, 240))], 'gru': [(10, 33), (16, 34)], 'guardrail': [(5, 36, (196, 236, 80))], 'hallucihound': [(9, 32, (255, 64, 112))], 'inception': [(9, 35)], 'kimi': [], 'layernorm': [(10, 22), (16, 22)], 'lenet': [(10, 31), (18, 31)], 'llama_behemoth': [(13, 10), (18, 10)], 'llama_maverick': [(15, 13), (21, 13)], 'llama_scout': [(12, 14), (18, 14)], 'lora': [(8, 46)], 'lstm': [(11, 24), (17, 24)], 'makemore': [(20, 22), (28, 21)], 'markov_chain': [(8, 30), (14, 30)], 'micrograd': [(18, 22)], 'mingpt': [(17, 15), (22, 15)], 'mistral_large': [(12, 14)], 'mistral_medium': [], 'mistral_small': [(8, 36), (14, 36)], 'mlp': [], 'momentum': [(12, 50)], 'n_gram': [(10, 41), (15, 41)], 'nanochat': [(17, 26), (22, 26)], 'nanogpt': [(8, 31)], 'perceptron': [(9, 33), (15, 33)], 'phi': [(22, 18), (27, 18)], 'phi_mini': [(20, 19)], 'pixelcnn': [(13, 13, (250, 250, 250)), (19, 13, (250, 250, 250))], 'positional_encoding': [(6, 31)], 'quantizer': [(13, 23), (22, 23)], 'qwen': [(24, 18), (30, 18)], 'qwen_max': [], 'relu': [(14, 29)], 'residual': [(13, 39)], 'resnet': [], 'rlhf': [(21, 13)], 'rmsprop': [(10, 33)], 'rnn': [(9, 27), (15, 27)], 'sentencepiece': [(20, 21), (27, 21)], 'sgd': [(6, 43)], 'sigmoid': [(9, 39)], 'softmax': [(13, 26), (21, 26)], 't5': [(20, 30), (26, 30)], 'tanh': [(8, 25), (13, 25)], 'temperature': [(16, 12), (21, 13)], 'transformer': [(25, 15)], 'transformer_base': [], 'ulmfit': [(10, 12), (15, 12)], 'vgg': [(35, 45)], 'vq_vae': [(7, 31), (19, 31)], 'wavenet': [(13, 14)], 'whisper': [(22, 27), (26, 27)], 'word2vec': [(20, 38), (25, 38)], 'wordpiece': [(11, 30)]}


def eyes_auto(full):
    """Eyes in a 64px front, as the critic's metric finds them: dark clusters (2-20 px,
    at least 2x2) in the upper three quarters of the body, not on the silhouette edge, with
    a light pixel next to them. Returns [(y, x, h, w, rgb)] in front pixels, best pair first."""
    import itertools
    a = full.astype(int)
    op = a[..., 3] > 0
    L = a[..., :3] @ np.array([0.299, 0.587, 0.114])
    pad = np.pad(~op, 1, constant_values=True)
    edge = op & (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:])
    ys, xs = np.nonzero(op)
    y0, y1 = ys.min(), ys.max()
    lab, sizes = C.components(op & (L < 75) & ~edge, 4)
    cand = []
    for i, n in enumerate(sizes):
        if not i or not (2 <= n <= 20):
            continue
        py, px_ = np.nonzero(lab == i)
        if py.max() - py.min() < 1 or px_.max() - px_.min() < 1 or py.min() > y0 + 0.75 * (y1 - y0):
            continue
        light = any(0 <= qy + dy < 64 and 0 <= qx + dx < 64 and op[qy + dy, qx + dx] and L[qy + dy, qx + dx] > 160
                    for qy, qx in zip(py, px_) for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        if light:
            cand.append((py.mean(), px_.mean(), py.min(), px_.min(), py.max() - py.min() + 1, px_.max() - px_.min() + 1))
    pairs = [(e, f) for e, f in itertools.combinations(cand, 2) if abs(e[0] - f[0]) <= 2.5 and 3 <= abs(e[1] - f[1]) <= 16]
    if pairs:
        e, f = min(pairs, key=lambda p: p[0][0] + p[1][0])
        sel = [e, f]
    else:
        sel = sorted(cand, key=lambda c: c[0])[:1]
    return [((c[2], c[3], c[4], c[5]), (44, 26, 44)) for c in sel]


def eyes_of(sid, a, x0, y0):
    """Eyes in the cropped front `a` (offset x0, y0 from the 64px front): returns
    [((y, x, h, w), rgb)] in cropped-front pixels."""
    import faces
    m = a[..., 3] > 0
    H, W = m.shape
    full0 = np.zeros((64, 64, 4), np.uint8)
    full0[y0:y0 + H, x0:x0 + W] = a
    auto = eyes_auto(full0) if sid not in EYES_FORCE else []
    if auto:
        return [((yy - y0, xx - x0, h, w), c) for (yy, xx, h, w), c in auto]
    if sid in EYES:
        res = []
        for e in EYES[sid]:
            ex, ey = e[0], e[1]
            yy, xx = ey - y0, ex - x0
            if 0 <= yy < H and 0 <= xx < W:
                c = tuple(e[2]) if len(e) > 2 else (44, 26, 44)
                res.append(((yy, xx, 2, 2), c))
        return res
    full = np.zeros((64, 64, 4), np.uint8)
    full[y0:y0 + H, x0:x0 + W] = a
    if sid in faces.HEAD:
        cx, cy = faces.HEAD[sid]
    else:
        wx, wy = faces.auto_window(Image.fromarray(full))
        cx, cy = wx + 11, wy + 11
    L = full[..., :3].astype(float) @ np.array([0.3, 0.55, 0.15])
    op = full[..., 3] > 0
    win = np.zeros_like(op)
    win[max(0, cy - 9):cy + 9, max(0, cx - 10):cx + 10] = True
    if not (op & win).any():
        return []
    med = np.median(L[op & win])
    pad = np.pad(op, 1)
    enclosed = op & pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
    darkm = enclosed & win & (L < min(med - 55, 120))
    lab, sizes = C.components(darkm, 4)
    cand = []
    for i, n in enumerate(sizes):
        if not i or n < 2 or n > 14:
            continue
        yy, xx = np.nonzero(lab == i)
        h, w = yy.max() - yy.min() + 1, xx.max() - xx.min() + 1
        if w > 4 or h > 5:
            continue
        d = (yy.mean() - cy) ** 2 + (xx.mean() - cx) ** 2
        col = tuple(int(v) for v in full[yy[0], xx[0], :3])
        cand.append((d, (yy.min() - y0, xx.min() - x0, h, w), col))
    cand.sort()
    return [(b, c) for _, b, c in cand[:2]]


def outline(im):
    """1-px coloured outline OUTSIDE the body: dark cooler tone of the bordering colour,
    a step darker where the outline is below the body (ground side)."""
    a = np.array(im)
    m = a[..., 3] > 0
    H, W = m.shape
    out = a.copy()
    for y in range(H):
        for x in range(W):
            if m[y, x]:
                continue
            nb = [(y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                  if 0 <= y + dy < H and 0 <= x + dx < W and m[y + dy, x + dx]]
            if not nb:
                continue
            cols = [tuple(int(v) for v in a[p][:3]) for p in nb]
            mat = max(cols, key=lambda c: C.lum(c))   # the lighter neighbour = the material
            below = y > 0 and m[y - 1, x]
            t = C.shade(mat, dl=-0.42 if below else -0.32, hue=0.5, chroma=0.9)
            if C.lum(t) > 95:
                t = C.shade(mat, dl=-0.5, hue=0.5, chroma=0.9)
            out[y, x, :3] = t
            out[y, x, 3] = 255
    return Image.fromarray(out)


# ------------------------------------------------ hand-drawn minis ----
# Species whose mini is drawn by hand (not reduced): the Proxy line, so its four forms read
# apart at 1x (round cream body, big blue eyes, bar-chart tail; student +medal, needle +3
# medals and gauge dials, ascendant wider with a crown of tier bars and a medal column).
PC = dict(c=(254, 244, 213), s=(236, 206, 150), w=(255, 255, 255), b=(52, 150, 230), B=(28, 74, 160),
          p=(246, 150, 170), m=(150, 60, 70), g=(244, 186, 44), G=(184, 120, 24), t=(40, 170, 160), k=(120, 200, 245))


def _proxy(stage, size):
    import items as IT
    k = size / 16.0
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    wide = 1.0 if stage < 3 else 1.15
    cx, cy, r = 7.2 * k, (9.6 if stage == 0 else 9.0) * k, (5.4 if stage < 3 else 6.0) * k
    for ex in (-3.6, 3.6):   # plain round ears (no coloured tips)
        IT.disc(im, cx + ex * k * wide, cy - r + 0.9 * k, 1.9 * k, [PC['s'], PC['c'], PC['w']])
    IT.disc(im, cx, cy, r, [PC['s'], PC['c'], PC['w']])
    if stage >= 1:   # standing: two feet
        for fx in (-2.2, 1.6):
            IT.rect(im, int(cx + fx * k), int(cy + r - 0.5), int(cx + fx * k + k), int(cy + r + 0.6), PC['s'])
    # bar-chart tail at the right: (stage + 3) rising square bars
    n = 3 + stage
    x0 = int(cx + r + 0.5)
    for i in range(min(n, 3)):
        hgt = int((2 + i * (1.4 if stage < 3 else 1.8)) * k)
        IT.rect(im, x0 + i, int(cy + 2 * k) - hgt, x0 + i, int(cy + 2 * k), PC['b'] if i % 2 else PC['k'])
    IT.px(im, x0 + 2, int(cy + 2 * k) - int((2 + 2 * (1.4 if stage < 3 else 1.8)) * k) - 1, PC['B'])
    # eyes: identical, glossy, a little too big
    ey = int(cy - 1.2 * k)
    for ex in (-2.6, 1.4):
        x = int(cx + ex * k)
        if size >= 20:
            for dx in range(2):
                for dy in range(3):
                    IT.px(im, x + dx, ey + dy, PC['B'] if dy < 2 else PC['b'])
            IT.px(im, x, ey, PC['w'])
        else:
            IT.px(im, x, ey, PC['w']); IT.px(im, x + 1, ey, PC['B']); IT.px(im, x, ey + 1, PC['B']); IT.px(im, x + 1, ey + 1, PC['b'])
    IT.px(im, int(cx - 0.4 * k), int(cy + 1.4 * k), PC['m'])            # the fixed small smile
    my = int(cy + 2.8 * k)
    if stage == 1:   # one big medal + a navy graduation cap with a gold tassel (reads at 16 px)
        mx = int(cx - 0.9 * k)
        IT.rect(im, mx, my, mx + 1, my + 1, PC['g']); IT.px(im, mx + 1, my + 1, PC['G'])
        top = int(cy - r - 0.6 * k)
        IT.rect(im, int(cx - 3.4 * k), top, int(cx + 3.0 * k), top, (40, 48, 92))
        IT.rect(im, int(cx - 1.8 * k), top + 1, int(cx + 1.4 * k), top + 1 + int(k), (60, 70, 130))
        IT.px(im, int(cx + 3.0 * k), top + 1, PC['g']); IT.px(im, int(cx + 3.0 * k), top + 2, PC['g'])
    if stage == 2:   # three medals + gauge dials
        for mx in (-2.4, -0.4, 1.6):
            IT.px(im, int(cx + mx * k), my, PC['g'])
        for gx in (-0.6,):
            IT.disc(im, cx + gx * k, cy - r - 0.2 * k, 1.5 * k, [PC['t'], PC['t'], PC['k']])
            IT.px(im, int(cx + gx * k), int(cy - r - 0.6 * k), PC['w'])
    if stage == 3:   # crown of tier bars + medal column
        top = int(cy - r - 1.2 * k)
        for i, (w_, c_) in enumerate(((5, 'g'), (3, 't'), (1, 'g'))):
            IT.rect(im, int(cx - w_ * k / 2), top - i * int(max(1, k)), int(cx + w_ * k / 2), top - i * int(max(1, k)), PC[c_])
        for j in range(3):
            IT.px(im, int(cx - 0.4 * k), my + j - 1, PC['g'] if j % 2 == 0 else PC['G'])
    return outline(im)


HAND = {'proxy_mascot': lambda size: _proxy(0, size), 'proxy_student': lambda size: _proxy(1, size),
        'proxy_needle': lambda size: _proxy(2, size), 'proxy_ascendant': lambda size: _proxy(3, size)}


def icon_sheet(sid):
    a = mini(sid, 16)
    b = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    b.paste(a.crop((0, 1, 16, 16)), (0, 0))
    sheet = Image.new('RGBA', (32, 16), (0, 0, 0, 0))
    sheet.paste(a, (0, 0))
    sheet.paste(b, (16, 0))
    return sheet


def build(only=None):
    res = {}
    for sid in ids():
        if only and sid not in only:
            continue
        save(icon_sheet(sid), SPRITES, 'mons', sid + '_icon.png')
        save(mini(sid, PARTY, box=PARTY - 3), SPRITES, 'mons', sid + '_face.png')   # 1 px clear of the row top
        res[sid] = True
    return res


if __name__ == '__main__':
    print(len(build(sys.argv[1:] or None)), 'minis')
