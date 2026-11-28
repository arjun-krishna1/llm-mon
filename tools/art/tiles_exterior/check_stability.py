#!/usr/bin/env python3
"""Append-only check for both tilesets against a git revision (default HEAD).

    python3 tools/art/tiles_exterior/check_stability.py [REV]

For exterior and interior: every catalog entry of REV must exist with an
identical value now, every old tile id must have identical pixels, and the
old tiles' tsj entries (properties, animations) must be unchanged.
"""
import io
import json
import os
import subprocess
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
TS = 'public/assets/game/tilesets/'


def git(rev, path):
    return subprocess.run(['git', 'show', f'{rev}:{path}'], cwd=ROOT, capture_output=True,
                          check=True).stdout


def cmp(old, new, path, errs):
    if isinstance(old, dict):
        if not isinstance(new, dict):
            errs.append(path)
            return
        for k, v in old.items():
            if k not in new:
                errs.append(path + '.' + k + ' missing')
            else:
                cmp(v, new[k], path + '.' + k, errs)
    elif old != new:
        errs.append(f'{path}: {old!r} -> {new!r}'[:200])


def check(name, rev):
    errs = []
    oc = json.loads(git(rev, TS + name + '.catalog.json'))
    nc = json.load(open(os.path.join(ROOT, TS, name + '.catalog.json')))
    cmp(oc, nc, name, errs)
    ot = json.loads(git(rev, TS + name + '.tsj'))
    nt = json.load(open(os.path.join(ROOT, TS, name + '.tsj')))
    nmap = {t['id']: t for t in nt['tiles']}
    for t in ot['tiles']:
        if nmap.get(t['id']) != t:
            errs.append(f'{name}.tsj tile {t["id"]} changed')
    old_ids = {t['id'] for t in ot['tiles']}
    for t in nt['tiles']:
        if t['id'] < ot['tilecount'] and t['id'] not in old_ids:
            errs.append(f'{name}.tsj: new entry on old tile {t["id"]}')
    oi = Image.open(io.BytesIO(git(rev, TS + name + '.png'))).convert('RGBA')
    ni = Image.open(os.path.join(ROOT, TS, name + '.png')).convert('RGBA')
    if ni.width != oi.width or ni.height < oi.height:
        errs.append(f'{name}.png shrank')
    elif ni.crop((0, 0, oi.width, oi.height)).tobytes() != oi.tobytes():
        errs.append(f'{name}.png: old tile pixels changed')
    print(f'{name}: old tiles {ot["tilecount"]} -> now {nt["tilecount"]}; '
          f'{"OK" if not errs else str(len(errs)) + " problems"}')
    for e in errs[:30]:
        print('  ', e)
    return not errs


if __name__ == '__main__':
    rev = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
    ok = all([check('exterior', rev), check('interior', rev)])
    sys.exit(0 if ok else 1)
