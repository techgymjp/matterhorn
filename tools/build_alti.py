#!/usr/bin/env python3
"""swissALTI3D (© swisstopo) の 2m 標高を取得し、terrain.js と同じ座標系の格子に並べ替えて alti.npz に保存する。
使い方: pip install numpy rasterio scipy ; python3 tools/build_alti.py 保存先"""
import json, math, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from rasterio.warp import transform
from scipy.ndimage import map_coordinates, gaussian_filter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
T = open(ROOT + '/data/terrain.js').read(); T = json.loads(T[T.index('{'):T.rindex('}') + 1]); g = T['inner']; OX, OY = T['origin']
M14 = 156543.034 * math.cos(math.radians(46)) / 2 ** 14
def lonlat(x, z):
    px = (OX + np.asarray(x) / M14) / (256 * 2 ** 14); py = (OY + np.asarray(z) / M14) / (256 * 2 ** 14)
    return px * 360 - 180, np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * py))))
def lv95(x, z):
    lo, la = lonlat(np.ravel(x), np.ravel(z)); e, n = transform('EPSG:4326', 'EPSG:2056', lo, la); return np.reshape(e, np.shape(x)), np.reshape(n, np.shape(x))
x1, z1 = g['x'] + g['w'] * g['step'], g['z'] + g['h'] * g['step']
lo, la = lonlat([g['x'], x1], [g['z'], z1])
u = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items?limit=100&bbox=%.4f,%.4f,%.4f,%.4f' % (lo[0], la[1], lo[1], la[0]); best = {}
while u:
    r = json.load(urllib.request.urlopen(u))
    for f in r['features']:
        y, k = re.match(r'swissalti3d_(\d+)_(\d+-\d+)', f['id']).groups(); a = [v['href'] for n, v in f['assets'].items() if n.endswith('.tif') and '_2_2056' in n]
        if a and y > best.get(k, ('',))[0]: best[k] = (y, a[0])
    u = next((l['href'] for l in r.get('links', []) if l['rel'] == 'next'), None)
print('tiles', len(best), sorted({v[0] for v in best.values()}))
def get(kv):
    f = '%s/%s.tif' % (OUT, kv[0])
    if not os.path.exists(f): d = urllib.request.urlopen(kv[1][1], timeout=60).read(); open(f, 'wb').write(d)
    return kv[0], f
with ThreadPoolExecutor(12) as ex: files = list(ex.map(get, best.items()))
E0 = min(int(k[:4]) for k, _ in files); N1 = max(int(k[5:]) for k, _ in files) + 1; E1 = max(int(k[:4]) for k, _ in files) + 1; N0 = min(int(k[5:]) for k, _ in files)
M = np.full(((N1 - N0) * 500, (E1 - E0) * 500), np.nan, np.float32)
for k, f in files:
    a = rasterio.open(f).read(1); a = np.where(a < -100, np.nan, a); r, c = (N1 - 1 - int(k[5:])) * 500, (int(k[:4]) - E0) * 500; M[r:r + 500, c:c + 500] = a
np.savez(OUT + '/alti.npz', m=M, e0=E0 * 1000, n1=N1 * 1000)
print(M.shape, 'valid %.3f' % np.isfinite(M).mean(), 'max', np.nanmax(M))
