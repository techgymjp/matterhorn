"""docs/store/listings/src/<言語>.txt(1行目=アプリ名、2行目=簡単な説明、3行目以降=詳しい説明)から listings.json を作る。
末尾に地図データの出典を付け、Google Play の文字数の上限を確かめる。"""
import json, pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent.parent / 'docs/store/listings'
CREDIT = ('Terrain: © swisstopo (swissALTI3D), Copernicus EU-DEM. Ground imagery: contains modified Copernicus Sentinel data 2020. '
          'Buildings, roads, rivers: © OpenStreetMap contributors, Overture Maps Foundation.')
out, bad = {}, 0
for f in sorted((D / 'src').glob('*.txt')):
    title, short, full = f.read_text().split('\n', 2)
    full = full.strip() + '\n\n' + CREDIT
    n = [len(title), len(short), len(full)]
    ok = n[0] <= 30 and n[1] <= 80 and 3000 <= n[2] <= 4000 and not re.search(r'\d+%|No\.1', title + short)
    bad += not ok
    print(f.stem, *n, '' if ok else '← 要確認')
    out[f.stem] = {'title': title, 'short': short, 'full': full}
(D / 'listings.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print(len(out), '言語'); sys.exit(bad > 0)
