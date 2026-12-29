"""按 theme/fonts/song-*.txt 切出标题用的思源宋体。用法见 theme/fonts/README.md。

python scripts/subset-fonts.py NotoSerifSC-VF.ttf NotoSerifTC-VF.ttf
"""
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

fonts = Path(__file__).parent.parent / '.vitepress/theme/fonts'
latin = ''.join(map(chr, range(0x20, 0x7F)))


def cut(source, text, output):
    font = TTFont(source)
    lost = sorted(set(text) - set(map(chr, font.getBestCmap())))
    if lost:
        print(f'{output}: not in the source font: {"".join(lost)}')
    options = Options()
    options.flavor = 'woff2'
    options.hinting = False
    options.layout_features = ['kern', 'liga', 'halt', 'chws']
    options.name_IDs = [0, 1, 2, 13, 14]
    subset = Subsetter(options)
    subset.populate(text=text)
    subset.subset(font)  # 先切再定字重，快得多
    instantiateVariableFont(font, {'wght': 600}, inplace=True)
    font.flavor = 'woff2'
    font.save(fonts / output)
    print(f'{output}: {len(text)} characters, {(fonts / output).stat().st_size / 1024:.1f} KB')


sc, tc = sys.argv[1:3]
cut(sc, latin, 'song-latin.woff2')
cut(sc, (fonts / 'song-sc.txt').read_text('utf-8'), 'song-sc.woff2')
cut(tc, (fonts / 'song-tc.txt').read_text('utf-8'), 'song-tc.woff2')
