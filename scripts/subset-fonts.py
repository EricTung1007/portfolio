#!/usr/bin/env python3
"""Split each pinned Geist variable font into a small core file and a rest file.

Core holds what every page paints: Basic Latin, Latin-1, general punctuation, arrows,
math signs and box drawing. Rest holds every other glyph of the font. The CSS gives the
rest file a unicode-range, so a browser downloads it only when text needs it.
Nothing is redrawn: glyphs, kerning and the weight axis stay as published.

Usage: pip install fonttools brotli
       node scripts/sync-fonts.mjs        # downloads the pinned originals to scripts/.font-source/
       python3 scripts/subset-fonts.py    # writes public/fonts/*-core.woff2 and *-rest.woff2
Prints the @font-face unicode-range lines to paste into src/terminal-portfolio.css.
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset

root = Path(__file__).resolve().parent
src, out = root / '.font-source', root.parent / 'public' / 'fonts'
CORE = '0020-007E,00A0-00FF,2000-206F,2080-209F,20AC,2122,2190-21FF,2200-22FF,2500-25FF,03C9'

def parse(spec):
    cps = set()
    for part in spec.split(','):
        a, _, b = part.partition('-')
        cps.update(range(int(a, 16), int(b or a, 16) + 1))
    return cps

def ranges(cps):
    cps, spans = sorted(cps), []
    for c in cps:
        if spans and c == spans[-1][1] + 1: spans[-1][1] = c
        else: spans.append([c, c])
    return ','.join('U+%04X' % a if a == b else 'U+%04X-%04X' % (a, b) for a, b in spans)

def write(font_path, cps, dest):
    opts = subset.Options()
    opts.layout_features = ['*']
    opts.flavor = 'woff2'
    opts.hinting = True
    opts.notdef_outline = True
    opts.name_IDs = ['*']
    opts.drop_tables = [t for t in opts.drop_tables if t != 'meta']
    font = subset.load_font(str(font_path), opts)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=cps)
    sub.subset(font)
    subset.save_font(font, str(dest), opts)

out.mkdir(parents=True, exist_ok=True)
core = parse(CORE)
for name in ('Geist', 'GeistMono'):
    original = src / (name + '.woff2')
    have = set(TTFont(str(original)).getBestCmap())
    rest = have - core
    write(original, have & core, out / (name + '-core.woff2'))
    write(original, rest, out / (name + '-rest.woff2'))
    print(name, 'core', ranges(have & core))
    print(name, 'rest', ranges(rest))
