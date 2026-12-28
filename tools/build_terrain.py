#!/usr/bin/env python3
"""実標高データ (swissALTI3D と AWS Terrain Tiles / EU-DEM) から data/terrain.js を生成する。
使い方: pip install numpy scipy pillow pyarrow shapely rasterio
  python3 tools/fetch_overture.py            # ov_*.parquet を作る
  python3 tools/build_alti.py 保存先          # alti.npz を作る
  python3 tools/build_terrain.py [タイル保存先] [ov_*.parquet の場所] [alti.npz]
"""
import base64, heapq, io, json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.tiles')
os.makedirs(CACHE, exist_ok=True)
URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'

def tile_xy(lat, lon, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n

def tile(a):
    f = os.path.join(CACHE, '%d_%d_%d.png' % a)
    if not os.path.exists(f):
        data = urllib.request.urlopen(URL % a).read()
        open(f, 'wb').write(data)
    p = np.asarray(Image.open(f).convert('RGB')).astype(float)
    return p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768

def mosaic(z, s, w, n, e):
    x0, y1 = tile_xy(s, w, z); x1, y0 = tile_xy(n, e, z)
    x0, x1, y0, y1 = int(x0), int(x1), int(y0), int(y1)
    ids = [(z, x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with ThreadPoolExecutor(8) as ex: ts = list(ex.map(tile, ids))
    k = x1 - x0 + 1
    return np.vstack([np.hstack(ts[i:i + k]) for i in range(0, len(ts), k)]), x0, y0

M14 = 156543.034 * math.cos(math.radians(46)) / 2 ** 14      # z14 の 1px [m]
A, X0, Y0 = mosaic(14, 45.955, 7.625, 46.04, 7.785)
B, BX, BY = mosaic(11, 45.72, 7.3, 46.25, 8.1)

# swissALTI3D (2m, tools/build_alti.py の alti.npz) を z14 の画素へ写す。無い所 (イタリア側の隅) は EU-DEM をなじませる
from rasterio.warp import transform
from scipy.ndimage import distance_transform_edt
Zs = np.load(sys.argv[3]); SW = Zs['m']; bad = ~np.isfinite(SW)
def lv(rows, cols):
    px = (X0 * 256 + cols + .5) / (256 * 2 ** 14); py = (Y0 * 256 + rows + .5) / (256 * 2 ** 14)
    e, n = transform('EPSG:4326', 'EPSG:2056', (px * 360 - 180).ravel(), np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * py)))).ravel())
    return (float(Zs['n1']) - np.reshape(n, rows.shape)) / 2 - .5, (np.reshape(e, rows.shape) - float(Zs['e0'])) / 2 - .5
rr, cc = np.mgrid[0:A.shape[0], 0:A.shape[1]].astype(float)
q_ = lv(rr, cc)
S_ = map_coordinates(gaussian_filter(np.where(bad, 0, SW), 1.2), q_, order=1, mode='constant', cval=0)
ok = map_coordinates(gaussian_filter((~bad).astype(np.float32), 1.2), q_, order=1, mode='constant', cval=0) > .999
k_ = np.clip(distance_transform_edt(ok) / 40, 0, 1); k_ = k_ * k_ * (3 - 2 * k_)
A = A * (1 - k_) + S_ * k_
r0, c0 = np.unravel_index(np.argmax(A), A.shape); R = np.hypot(rr - r0, cc - c0) * M14      # 山頂 = ワールド原点
A += (4478 - A[r0, c0]) * np.exp(-R / 60)

def world(lat, lon):
    x, y = tile_xy(lat, lon, 14)
    return ((x - X0) * 256 - c0) * M14, ((y - Y0) * 256 - r0) * M14

STEP = 2 * M14
def crop(a, r, c, h, w, s):
    R_, C_ = np.mgrid[0:h, 0:w]
    return map_coordinates(a, [r + R_ * s, c + C_ * s], order=1, mode='nearest')
IR, IC, IH, IW = 60, 40, 700, 900
inner = crop(gaussian_filter(A, .8), IR, IC, IH, IW, 2)
FR, FC, FH, FW = int(r0 - 250), int(c0 - 215), 470, 590      # 山頂まわりは 6.6m 格子
fine = A[FR:FR + FH, FC:FC + FW]
ix, iz = (IC - c0) * M14, (IR - r0) * M14

# 広域 (背景の山々): z11 を 2px おき
sx = ((X0 * 256 + c0) / 8 - BX * 256); sy = ((Y0 * 256 + r0) / 8 - BY * 256)
OW, OH = B.shape[1] // 2, B.shape[0] // 2
outer = crop(gaussian_filter(B, .6), 0, 0, OH, OW, 2)
MO = M14 * 8

# ---- 街・川・道路 (Overture Maps) ----
import pyarrow.parquet as pq, shapely
OV = sys.argv[2] if len(sys.argv) > 2 else '.'
def load(ty):
    for r in pq.read_table(os.path.join(OV, 'ov_%s.parquet' % ty)).to_pylist():
        r['g'] = shapely.transform(shapely.from_wkb(r['geometry']), lambda c: np.array([world(b, a) for a, b in c]))
        r['n'] = (r.get('names') or {}).get('primary')
        yield r
blds = [r for r in load('building') if not r['is_underground']]
waters = list(load('water')); roads = [r for r in load('segment') if r['subtype'] == 'road']
lake = next(r for r in waters if r['n'] == 'Schwarzsee')['g'].centroid
church = next(r for r in blds if r['n'] == 'Kirche St. Mauritius')['g'].centroid
mask = np.zeros((IH, IW))
for r in blds:
    a = r['g'].buffer(5).bounds
    for i in range(int((a[1] - iz) / STEP), int((a[3] - iz) / STEP) + 2):
        for j in range(int((a[0] - ix) / STEP), int((a[2] - ix) / STEP) + 2):
            if 0 <= i < IH and 0 <= j < IW and r['g'].distance(shapely.Point(ix + j * STEP, iz + i * STEP)) < 6: mask[i, j] = 1

# ---- コース探索: 山頂 → ヘルンリヒュッテ → シュヴァルツゼー → ツェルマット ----
# 街の中は実在の通り (川沿いの道 → 教会前の通り) をたどる
OLD = (2186362, 1492565)      # 下の座標を書いたときの原点 [z14 px]
STREET = [(6545, -4300), (6622, -4385), (6708, -4466), (6750, -4530), (6792, -4568), (6809, -4601), (6822, -4639), (6834, -4695), (6850, -4728), (6875, -4742), (6889, -4767), (6897, -4804), (6906, -4865), (6918, -4913), (6952, -4962)]
STREET = [(x + (OLD[0] - X0 * 256 - c0) * M14, z + (OLD[1] - Y0 * 256 - r0) * M14) for x, z in STREET]
names = [('ヘルンリヒュッテ', 45.9822, 7.6764), ('シュヴァルツゼー', 45.9911, 7.7098), ('ツェルマット', 46.0165, 7.7440)]
def cell(p): return int(round((p[1] - iz) / STEP)), int(round((p[0] - ix) / STEP))
G = gaussian_filter(inner, 3); gz, gx = np.gradient(G, STEP)
NB = [(a, b) for a in range(-2, 3) for b in range(-2, 3) if math.gcd(a, b) == 1]
def path(s, t):
    D = {s: 0}; P = {}; Q = [(0, s)]; done = set()
    while Q:
        d, u = heapq.heappop(Q)
        if u in done: continue
        done.add(u)
        if u == t: break
        for a, b in NB:
            v = (u[0] + a, u[1] + b)
            if not (0 <= v[0] < IH and 0 <= v[1] < IW) or v in done: continue
            L = math.hypot(a, b); g = (G[v] - G[u]) / (L * STEP)
            cross = abs(gx[v] * a - gz[v] * b) / L
            k = 1 + 14 * mask[v] + 9 * max(0, g + .07) * 4 + 6 * max(0, -g - .85) + 2.2 * cross
            nd = d + L * k
            if nd < D.get(v, 1e18): D[v] = nd; P[v] = u; heapq.heappush(Q, (nd, v))
    o = [t]
    while o[-1] != s: o.append(P[o[-1]])
    return o[::-1]
wps = [(0., 0.), world(*names[0][1:]), (lake.x, lake.y), STREET[0]]
pts = []
for a, b in zip(wps, wps[1:]): pts += path(cell(a), cell(b))[0 if not pts else 1:]
P = np.array([(ix + c * STEP, iz + r * STEP) for r, c in pts])
P = np.r_[P, np.array(STREET[1:], float)]
def resample(P, ds):
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = np.arange(0, s[-1], ds)
    return np.c_[np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])]
DS = 10
P = resample(P, DS)
def sm(k): return np.c_[gaussian_filter1d(P[:, 0], k, mode='nearest'), gaussian_filter1d(P[:, 1], k, mode='nearest')]
near = np.clip((np.arange(len(P)) - (len(P) - 82)) / 14, 0, 1)[:, None]   # 街の中は通りに沿わせる
P = sm(9) * (1 - near) + sm(1.6) * near
P[0] = 0
P = resample(P, DS)
# 頂上直下 400m は直滑降できるよう一直線にする
n_ = 400 // DS; t_ = np.arange(n_ + 1)[:, None] / n_; P[:n_ + 1] = P[0] * (1 - t_) + P[n_] * t_
q_ = np.c_[gaussian_filter1d(P[:, 0], 5, mode='nearest'), gaussian_filter1d(P[:, 1], 5, mode='nearest')]; k_ = np.exp(-((np.arange(len(P)) - n_) / 9.) ** 2)[:, None]; P = resample(P * (1 - k_) + q_ * k_, DS)
y = map_coordinates(inner, [(P[:, 1] - iz) / STEP, (P[:, 0] - ix) / STEP], order=1)
raw = y.copy()
y = gaussian_filter1d(y, 6, mode='nearest')
# 必ず下り続けるように均す (上下からの単調包絡の平均)、最低勾配 6%、最大 45度
lo = np.minimum.accumulate(y); hi = np.maximum.accumulate(y[::-1])[::-1]
y = gaussian_filter1d((lo + hi) / 2, 10, mode='nearest'); y[0] = 4478
for _ in range(3):
    for i in range(len(y) - 1, 1, -1): y[i - 1] = max(y[i - 1], y[i] + (.075 if i < len(y) - 200 else .034) * DS)
    y = gaussian_filter1d(y, 4, mode='nearest')
y += (4478 - y[0]) * np.exp(-np.arange(len(y)) / 6.)
cps = []
for (n, *_), wp in zip(names, wps[1:]):
    i = int(np.argmin(np.hypot(P[:, 0] - wp[0], P[:, 1] - wp[1]))); cps.append({'name': n, 's': i * DS})
cps[-1]['s'] = (len(P) - 8) * DS      # ゴールは教会を過ぎたあたり
from shapely.geometry import LineString
RL = LineString(P); TOWN = LineString(P[-95:])
B_ = []
for r in blds:
    g = r['g']; c = g.centroid
    s_ = RL.project(c); lim = 7.5 if s_ > len(P) * DS - 900 else 20
    if g.area < 12 or c.distance(RL) > 1300 or r['n'] == 'Kirche St. Mauritius': continue
    if g.distance(RL) < lim:
        if lim > 10: continue
        # 通り沿いの建物は、滑走幅を空けるため外側へ平行移動して街並みを残す
        near_ = RL.interpolate(s_); v = np.array([c.x - near_.x, c.y - near_.y]); L_ = np.hypot(*v)
        if L_ < 1: continue
        for _ in range(12):
            if g.distance(RL) >= lim: break
            g = shapely.transform(g, lambda q: q + v / L_ * 1.5)
        else: continue
    q = np.array(g.minimum_rotated_rectangle.exterior.coords)[:4]
    e0, e1 = q[1] - q[0], q[2] - q[1]; a, b = np.hypot(*e0), np.hypot(*e1)
    if a < b: a, b, e0 = b, a, e1                       # a = 長辺 (棟の方向)
    k = math.sqrt(max(.5, g.area / (a * b))); m = q.mean(0)
    h = r['height'] or ((r['num_floors'] or 0) * 2.9 or min(15, 4 + math.sqrt(g.area) * .42))
    t = 1 if r['class'] in ('hotel', 'apartments') or r['subtype'] == 'commercial' or g.area > 450 else 0
    B_ += [round(m[0], 1), round(m[1], 1), round(a * k, 1), round(b * k, 1), round(math.atan2(e0[1], e0[0]), 2), round(h, 1), t]
def lines(rs, near, tol):
    o = []
    for r in rs:
        g = r['g'].intersection(near)
        for l in getattr(g, 'geoms', [g]):
            if l.geom_type == 'LineString' and l.length > 15: o.append(np.array(l.simplify(tol).coords).round(1).ravel().tolist())
    return o
area = TOWN.buffer(700)
rv = lines([r for r in waters if r['subtype'] == 'river' and r['g'].geom_type == 'LineString'], area, 1.5)
rd = lines([r for r in roads if r['class'] in ('pedestrian', 'residential', 'service', 'unclassified')], area, 1.5)
xs = sorted({round(RL.project(shapely.Point(p))) for r in waters if r['subtype'] == 'stream' for p in shapely.get_coordinates(r['g'].intersection(RL))})
print('buildings', len(B_) // 7, 'roads', len(rd), 'rivers', len(rv), 'stream crossings', xs, 'church', church, 's', RL.project(church), RL.distance(church))
sl = np.degrees(np.arctan(-np.diff(y) / DS))
print('length', len(P) * DS, 'finish', y[-1], 'cp', cps, [round(y[c['s'] // DS]) for c in cps])
print('slope each 300m', sl[::30].round(1), 'max', sl.max(), 'cut', (y - raw).min().round(), (y - raw).max().round())

def png16(a, u=8):
    """1/u m 刻みの 16bit を横方向差分にして R/G に格納した PNG"""
    q = np.round(a * u).astype(np.int64)
    d = q.copy(); d[:, 1:] -= q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]
    d = (d % 65536)
    m = ((d + 32768) % 65536)
    im = np.stack([m >> 8, m & 255, 0 * m], -1).astype(np.uint8)
    b = io.BytesIO(); Image.fromarray(im).save(b, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
out = {
    'origin': [X0 * 256 + int(c0), Y0 * 256 + int(r0)],
    'inner': {'x': round(ix, 2), 'z': round(iz, 2), 'step': round(STEP, 5), 'w': IW, 'h': IH, 'u': 4, 'png': png16(inner, 4)},
    'fine': {'x': round((FC - c0) * M14, 2), 'z': round((FR - r0) * M14, 2), 'step': round(M14, 5), 'w': FW, 'h': FH, 'u': 4, 'png': png16(fine, 4)},
    'outer': {'x': round(-sx * MO, 2), 'z': round(-sy * MO, 2), 'step': round(MO * 2, 5), 'w': OW, 'h': OH, 'u': 4, 'png': png16(outer, 4)},
    'route': {'ds': DS, 'x': P[:, 0].round(1).tolist(), 'z': P[:, 1].round(1).tolist(), 'y': y.round(2).tolist(), 'cps': cps},
    'town': {'b': B_, 'roads': rd, 'rivers': rv, 'church': [round(church.x, 1), round(church.y, 1)], 'streams': xs},
}
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
with open(os.path.join(ROOT, 'data', 'terrain.js'), 'w') as f:
    f.write('// tools/build_terrain.py が生成。標高: © swisstopo (swissALTI3D)、周辺は AWS Terrain Tiles (EU-DEM, Copernicus)\nwindow.TERRAIN = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('bytes', os.path.getsize(os.path.join(ROOT, 'data', 'terrain.js')))
if os.environ.get('PREVIEW'):
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
    from matplotlib.colors import LightSource
    f, a = p.subplots(1, 3, figsize=(30, 10))
    for r in blds: a[2].fill(*r['g'].exterior.xy if r['g'].geom_type == 'Polygon' else ([], []), color='brown' if r['g'].distance(RL) > 7.5 else 'orange')
    for l in rd: a[2].plot(l[::2], l[1::2], 'gray')
    for l in rv: a[2].plot(l[::2], l[1::2], 'b')
    a[2].plot(P[:, 0], P[:, 1], 'r'); a[2].set_xlim(P[-1, 0] - 500, P[-1, 0] + 250); a[2].set_ylim(P[-1, 1] + 600, P[-1, 1] - 150); a[2].plot(church.x, church.y, 'k*'); e = [ix, ix + IW * STEP, iz + IH * STEP, iz]
    a[0].imshow(LightSource(315, 45).hillshade(inner, dx=STEP, dy=STEP), cmap='gray', extent=e); a[0].plot(P[:, 0], P[:, 1], 'r')
    a[1].plot(np.arange(len(y)) * DS, raw); a[1].plot(np.arange(len(y)) * DS, y); p.savefig(os.environ['PREVIEW'], dpi=60)
