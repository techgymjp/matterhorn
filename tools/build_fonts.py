"""画面の文字だけを抜き出した Web フォントを fonts/ に作る (文字を増やしたら実行する)。
使い方: python3 tools/build_fonts.py DelaGothicOne-Regular.ttf Archivo.ttf   (Google Fonts の配布元から取得。要 fonttools, brotli)"""
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

text = ''.join(open(f, encoding='utf-8').read() for f in ['index.html', 'js/i18n.js', 'js/game.js', 'js/scene.js']) + 'ヘルンリヒュッテシュヴァルツゼーツェルマットHörnlihütte0123456789×°−'

def cut(font, out):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']
    s = subset.Subsetter(o); s.populate(text=text); s.subset(font); font.flavor = 'woff2'; font.save(out)

cut(TTFont(sys.argv[1]), 'fonts/dela.woff2')
cut(instancer.instantiateVariableFont(TTFont(sys.argv[2]), {'wdth': 112, 'wght': (500, 800)}), 'fonts/archivo.woff2')
