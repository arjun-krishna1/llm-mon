#!/usr/bin/env python3
"""Extract every player-visible-looking string in the game for a text audit.

Scans src/game/**/*.ts (not tests) and tools/maps/*.py (inline `text=` signs),
keeps string literals that look like prose (a letter and a space, or a
capitalised word of 4+ letters), and prints one row per string:

  file:line<TAB>nearest-key<TAB>text

"nearest-key" is the closest preceding `id: '...'`, `key: '...'`, object key
(`foo:` / `'foo.bar':`) or function/const name, so a row can be found again.

  python3 tools/maps/extract_text.py                  # everything
  python3 tools/maps/extract_text.py -g Karpathy      # rows matching a regex
  python3 tools/maps/extract_text.py --people         # rows naming real people/orgs

Re-runnable; read-only.
"""
import argparse
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))

LIT = re.compile(r"'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|\"((?:[^\"\\\n]|\\.)*)\"")
KEY = re.compile(r"(?:\bid:\s*'([^']+)')|(?:^\s*'?([A-Za-z_][\w.]*)'?\s*:)|(?:(?:function|const|let)\s+([A-Za-z_]\w*))")
CODEY = re.compile(r"^[\w./@:#-]*$|^\.\.?/|\.(ts|png|json|ogg|mp3)$|^[a-z_]+(\.[a-z_0-9]+)+$")

# Real people and organisations the game names (extend as needed).
PEOPLE = [
    'Karpathy', 'Andrej', 'Rumelhart', 'Hinton', 'Williams', 'Linnainmaa', 'Werbos', 'Shannon',
    'Bengio', 'Ducharme', 'Vincent', 'Jauvin', 'Ioffe', 'Szegedy', 'Kaiming', r'\bHe\b et', 'Oord', 'Aäron',
    'Vaswani', 'Shazeer', 'Parmar', 'Uszkoreit', 'Llion', 'Jones', 'Gomez', 'Kaiser', 'Polosukhin',
    'Sennrich', 'Haddow', 'Birch', 'Radford', 'Howard', 'Ruder', 'Fei-Fei', r'\bLi\b', 'Deng', 'Russell',
    'Norvig', 'Amodei', 'Dario', 'Altman', r'\bSam\b', 'Hassabis', 'Demis', 'Zuckerberg', 'Mensch',
    'Nadella', 'Satya', 'Jensen', 'Huang', 'Brockman', 'Greg', 'Zhang Peng', 'Boris', 'Cherny', 'Turing',
    'Rosenblatt', 'Weizenbaum', 'ENIAC', 'LeCun', 'Bottou', 'Haffner', 'Krizhevsky', 'Sutskever',
    'Christiano', 'Ouyang', r'\bHu\b', 'Kaplan', 'Hoffmann', 'Chinchilla', 'Krakovna', 'Carlsmith',
    'Barak', 'Shlegeris', 'Olah', 'Mikolov', 'Hochreiter', 'Schmidhuber', 'Goodhart', 'Yang',
    'Elman', 'Bahdanau', 'Musk', 'Grok', 'Anthropic', 'OpenAI', 'Google', 'DeepMind', 'Meta',
    'Microsoft', 'Mistral', 'Zhipu', 'DeepSeek', 'Moonshot', 'Cohere', 'xAI', 'Alibaba', 'Qwen',
    'NVIDIA', 'Nvidia', 'Apollo', 'METR', 'Redwood', 'Stanford', 'Toronto', 'aisafety', 'fast.ai',
    'Seoul', 'Bletchley', 'Kingma', r'\bBa\b', 'Srivastava', 'Glorot', 'Bengio', 'Hassabis',
    'Silver', 'Lighthill', 'Minsky', 'Papert', 'McCulloch', 'Pitts', 'Cherny', 'Zhang',
]
PEOPLE_RE = re.compile('|'.join(PEOPLE))
# Literal speaker names used directly in calls (cameos without a constant).
SPEAKER_NAMES = ['Dario Amodei', 'Sam Altman', 'Demis Hassabis', 'Arthur Mensch', 'Satya Nadella', 'Jensen Huang',
                 'Mark Zuckerberg', 'Geoffrey Hinton', 'Hinton', 'Prof. Karpathy', 'Kaiming', 'Radford', 'Howard',
                 'Fei-Fei Li', 'Stuart Russell', 'Alec Radford', 'Jeremy Howard']
REAL_SPEAKER = re.compile(r'Karpathy|Rumelhart|Shannon|Bengio|Ioffe|Kaiming|Hinton|Oord|Vaswani|Sennrich|Radford|'
                          r'Howard|Fei-Fei|Russell|Amodei|Altman|Hassabis|Mensch|Nadella|Jensen|Zuckerberg|Turing|\bLi\b')


def files():
    for dp, dns, fs in os.walk(os.path.join(ROOT, 'src', 'game')):
        dns[:] = [d for d in dns if d not in ('__tests__', 'generated')]
        for f in sorted(fs):
            if f.endswith('.ts'):
                yield os.path.join(dp, f)
    md = os.path.join(ROOT, 'tools', 'maps')
    for f in sorted(os.listdir(md)):
        if f.endswith('.py') and f not in ('extract_text.py', 'textlint.py', 'validate.py', 'testmap.py'):
            yield os.path.join(md, f)


def prose(s):
    s = s.strip()
    if len(s) < 3 or CODEY.match(s):
        return False
    if not re.search(r'[A-Za-z]', s):
        return False
    if ' ' in s and re.search(r'[A-Za-z]{2,}', s):
        return True
    return bool(re.match(r'^[A-Z][a-z]{3,}', s))


def rows():
    for path in files():
        rel = os.path.relpath(path, ROOT)
        is_py = path.endswith('.py')
        key = ''
        with open(path, encoding='utf-8') as fh:
            src = fh.read()
        # Strip comments roughly (keep line numbers).
        lines = src.split('\n')
        in_block = False
        consts = {m.group(1): m.group(2) for m in re.finditer(r"const ([A-Z][A-Z_]*)\s*=\s*'([^']+)'", src)}
        speaker = ''
        for i, line in enumerate(lines, 1):
            code = line
            if is_py:
                if '"""' in code:
                    if code.count('"""') == 1:
                        in_block = not in_block
                    continue
                if in_block or code.lstrip().startswith('#'):
                    continue
                if 'text=' not in code and 'label=' not in code:
                    continue
            else:
                if in_block:
                    if '*/' in code:
                        in_block = False
                        code = code.split('*/', 1)[1]
                    else:
                        continue
                if '/*' in code and '*/' not in code:
                    in_block = True
                    code = code.split('/*', 1)[0]
                if code.lstrip().startswith('//') or code.lstrip().startswith('*'):
                    continue
                code = re.sub(r"\s//\s.*$", '', code)
                if re.match(r'\s*(import|export \* from|export \{)', code):
                    continue
            for cm in re.finditer(r"\b([A-Z][A-Z_]{1,})\b", re.sub(LIT, "''", code)):
                if cm.group(1) in consts:
                    speaker = consts[cm.group(1)]
            for nm in SPEAKER_NAMES:
                if ("'" + nm + "'") in code:
                    speaker = nm
            m = KEY.search(code)
            if m:
                key = next(g for g in m.groups() if g)
            for lm in LIT.finditer(code):
                s = next((g for g in lm.groups() if g is not None), '')
                if is_py is False and lm.group(3) is not None:
                    pass
                if prose(s):
                    yield rel, i, key, s, speaker


def speaker_calls():
    """Every `line(s, SPEAKER, ...)` call in src/game/content: (file:line, speaker, page)."""
    cdir = os.path.join(ROOT, 'src', 'game', 'content')
    for f in sorted(os.listdir(cdir)):
        if not f.endswith('.ts'):
            continue
        src = open(os.path.join(cdir, f), encoding='utf-8').read()
        consts = {m.group(1): m.group(2) for m in re.finditer(r"const ([A-Z][A-Za-z_]*)\s*=\s*'([^']+)'", src)}
        for m in re.finditer(r"\bline\(\s*s\s*,\s*([A-Za-z_]+|'[^']*')\s*,", src):
            sp = m.group(1)
            sp = sp.strip("'") if sp.startswith("'") else consts.get(sp, sp)
            # Walk to the matching close paren.
            i, depth = m.end(), 1
            j = i
            while j < len(src) and depth:
                c = src[j]
                if c in '\'`"':
                    q = c
                    j += 1
                    while j < len(src) and src[j] != q:
                        j += 2 if src[j] == '\\' else 1
                elif c == '(':
                    depth += 1
                elif c == ')':
                    depth -= 1
                j += 1
            body = src[i:j - 1]
            ln = src.count('\n', 0, m.start()) + 1
            for lm in LIT.finditer(body):
                t = next((g for g in lm.groups() if g is not None), '')
                if prose(t):
                    yield f'src/game/content/{f}:{ln}', sp, t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('-g', '--grep', help='regex filter on text')
    ap.add_argument('--calls', help='only line(s, SPEAKER, ...) calls whose speaker matches this regex')
    ap.add_argument('--speakers', action='store_true', help='add the likely speaker (last speaker constant seen)')
    ap.add_argument('--people', action='store_true', help='only rows naming real people or organisations')
    a = ap.parse_args()
    g = re.compile(a.grep) if a.grep else None
    if a.calls:
        cr = re.compile(a.calls)
        n = 0
        for loc, sp, t in speaker_calls():
            if cr.search(sp) and (not g or g.search(t)):
                n += 1
                print(f'{loc}\t[{sp}]\t{t}')
        print(f'# {n} rows', file=sys.stderr)
        return
    n = 0
    for rel, i, key, s, sp in rows():
        if g and not g.search(s):
            continue
        if a.people and not (PEOPLE_RE.search(s) or (a.speakers and REAL_SPEAKER.search(sp))):
            continue
        if a.speakers:
            print(f'{rel}:{i}\t{key}\t[{sp}]\t{s}')
            n += 1
            continue
        n += 1
        print(f'{rel}:{i}\t{key}\t{s}')
    print(f'# {n} rows', file=sys.stderr)


if __name__ == '__main__':
    main()
