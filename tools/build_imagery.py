#!/usr/bin/env python3
"""Sentinel-2 衛星画像 (Copernicus) から地表テクスチャ data/ground.jpg, data/ground_far.jpg を作る。
data/terrain.js を先に生成しておくこと。 pip install numpy scipy pillow rasterio"""
import json, math, os, re, sys, urllib.request
os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'
import numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from rasterio.warp import transform
from rasterio.windows import from_bounds
from scipy.ndimage import map_coordinates
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
DATE = os.environ.get('DATE', '2020-3-17')
y, m, d = map(int, DATE.split('-'))
t = open(ROOT + '/data/terrain.js').read(); T = json.loads(t[t.index('{'):t.rindex('}') + 1])
M = T['inner']['step'] / 2; N14 = 2 ** 14 * 256
# 原点 (山頂) の z14 ピクセル: build_terrain.py の world() と同じ
ORG = [float(v) for v in T['origin']]
def lonlat(x, z):
    px, py = ORG[0] + x / M, ORG[1] + z / M
    return px / N14 * 360 - 180, np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * py / N14))))
def scenes(tile, y, m, d):
    r = urllib.request.urlopen(f'{B}?list-type=2&prefix=sentinel-s2-l2a-cogs/32/T/{tile}/{y}/{m}/&delimiter=/').read().decode()
    return [p for p in re.findall(r'<Prefix>(sentinel-s2-l2a-cogs/[^<]+/)</Prefix>', r) if f'_{y}{m:02d}{d:02d}_' in p]
def build(g, w, tiles, name, res):
    h = round(w * g['h'] / g['w']); X, Z = np.meshgrid(g['x'] + (np.arange(w) + .5) / w * (g['w'] - 1) * g['step'], g['z'] + (np.arange(h) + .5) / h * (g['h'] - 1) * g['step'])
    lon, lat = lonlat(X, Z); e, n = transform('EPSG:4326', 'EPSG:32632', lon.ravel().tolist(), lat.ravel().tolist())
    e, n = np.array(e).reshape(h, w), np.array(n).reshape(h, w); out = np.zeros((h, w, 3)); wt = np.zeros((h, w))
    for t, (yy, mm, dd) in [(t, (y, m, d)) for t in tiles] + [(t, (2020, 3, 15)) for t in tiles if t[0] == 'L' and len(tiles) > 1]:
        ps = scenes(t, yy, mm, dd); print(t, ps)
        if not ps: continue
        def band(b):
            with rasterio.open(B + ps[0] + b + '.tif') as ds:
                q = ds.bounds; l, bt, r, tp = max(e.min() - 50, q.left), max(n.min() - 50, q.bottom), min(e.max() + 50, q.right), min(n.max() + 50, q.top)
                W, H = int((r - l) / res), int((tp - bt) / res); a = ds.read(1, window=from_bounds(l, bt, r, tp, ds.transform), out_shape=(H, W), resampling=rasterio.enums.Resampling.average).astype(float)
                return map_coordinates(a, [(tp - n) / res - .5, (e - l) / res - .5], order=1, mode='constant', cval=0)
        with ThreadPoolExecutor(3) as ex: a = np.stack(list(ex.map(band, ['B04', 'B03', 'B02'])), -1)
        ok = (a.min(-1) > 1) & (wt == 0); out[ok] = a[ok]; wt[ok] = 1
    print(name, 'cover', wt.mean(), 'pct', np.percentile(out[wt > 0], [1, 10, 50, 90, 99], axis=0).round())
    if (wt == 0).any(): out[wt == 0] = np.median(out[wt > 0], 0)
    v = np.clip(out / 11500, 0, 1); v = np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)
    Image.fromarray((v * 255).round().astype(np.uint8)).save(f'{ROOT}/data/{name}', quality=84, optimize=True); print(os.path.getsize(f'{ROOT}/data/{name}'))
build(T['inner'], 1200, ['LR'], 'ground.jpg', 10)
build(T['outer'], 768, ['LR', 'MR', 'LS', 'MS'], 'ground_far.jpg', 50)
