// 地形・コース・水面の計算 (描画なし)。座標: x=東, y=標高[m], z=南。原点=山頂
const W = (() => {
  const T = window.TERRAIN, R = T.route, DS = R.ds, NR = R.x.length, LEN = (NR - 1) * DS;
  const FIN = R.cps[2].s, TOWN = FIN - 660;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  // ---- 標高グリッド (16bit 差分 PNG) ----
  async function decode(g) {
    const im = new Image(); im.src = g.png; await im.decode();
    const c = document.createElement('canvas'); c.width = g.w; c.height = g.h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const p = x.getImageData(0, 0, g.w, g.h).data, a = new Float32Array(g.w * g.h);
    let first = 0; const u = g.u || 8;
    for (let r = 0, i = 0; r < g.h; r++) {
      let v = 0;
      for (let q = 0; q < g.w; q++, i++) {
        const d = p[i * 4] * 256 + p[i * 4 + 1] - 32768;
        if (q === 0) { first += r === 0 ? wrap(d) : d; v = first; } else v += d;
        a[i] = v / u;
      }
    }
    if (g.u) {                     // 1/u m 刻みの段差をならす (元の値から半目盛り以上は動かさない)
      const q = .5 / u, o = a.slice(), w = g.w; for (let n = 0; n < 8; n++) for (let r = 1; r < g.h - 1; r++) for (let i = r * w + 1, e = r * w + w - 1; i < e; i++) { const m = (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) * .25; a[i] = m < o[i] - q ? o[i] - q : m > o[i] + q ? o[i] + q : m; }
    }
    g.a = a; delete g.png;
    const s = g.s = new Float32Array(a.length);          // 傾斜 (岩の荒れ具合に使う)
    for (let r = 1; r < g.h - 1; r++) for (let q = 1; q < g.w - 1; q++) {
      const i = r * g.w + q; s[i] = Math.hypot(a[i + 1] - a[i - 1], a[i + g.w] - a[i - g.w]) / (2 * g.step);
    }
  }
  const wrap = d => d < 0 ? d + 65536 : d;
  function bil(g, arr, x, z) {
    const u = clamp((x - g.x) / g.step, 0, g.w - 1.001), v = clamp((z - g.z) / g.step, 0, g.h - 1.001);
    const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.w + i;
    return (arr[k] * (1 - a) + arr[k + 1] * a) * (1 - b) + (arr[k + g.w] * (1 - a) + arr[k + g.w + 1] * a) * b;
  }
  function bsp(g, x, z) {
    const u = (x - g.x) / g.step, v = (z - g.z) / g.step, i = u | 0, j = v | 0, a = u - i, b = v - j;
    const a2 = a * a, a3 = a2 * a, b2 = b * b, b3 = b2 * b;
    const w0 = (1 - a) ** 3 / 6, w1 = (3 * a3 - 6 * a2 + 4) / 6, w2 = (-3 * a3 + 3 * a2 + 3 * a + 1) / 6, w3 = a3 / 6;
    const q = [(1 - b) ** 3 / 6, (3 * b3 - 6 * b2 + 4) / 6, (-3 * b3 + 3 * b2 + 3 * b + 1) / 6, b3 / 6];
    let s = 0;
    for (let r = 0; r < 4; r++) { const k = (j + r - 1) * g.w + i - 1; s += q[r] * (g.a[k] * w0 + g.a[k + 1] * w1 + g.a[k + 2] * w2 + g.a[k + 3] * w3); }
    return s;
  }
  const F = T.fine, edge = (g, x, z) => Math.min(x - g.x, z - g.z, g.x + g.w * g.step - x, g.z + g.h * g.step - z);
  function base(x, z) {            // 山頂まわりは細かい格子、その外は 13m 格子、さらに外は広域
    const m = edge(F, x, z); if (m < 20) return wide(x, z);
    const h = bsp(F, x, z); return m > 160 ? h : lerp(wide(x, z), h, ss(20, 160, m));
  }
  function wide(x, z) {
    const g = T.inner, m = Math.min(x - g.x, z - g.z, g.x + g.w * g.step - x, g.z + g.h * g.step - z);
    if (m < 40) return bil(T.outer, T.outer.a, x, z);
    const h = bsp(g, x, z);
    return m > 500 ? h : lerp(bil(T.outer, T.outer.a, x, z), h, (m - 40) / 460);
  }
  function steep(x, z) {
    const g = T.inner, m = Math.min(x - g.x, z - g.z, g.x + g.w * g.step - x, g.z + g.h * g.step - z);
    return m < 40 ? bil(T.outer, T.outer.s, x, z) : bil(g, g.s, x, z);
  }

  // ---- ノイズ ----
  const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  function noise(x, z) {
    const i = Math.floor(x), j = Math.floor(z); let a = x - i, b = z - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
  }
  const ridge = (x, z) => 1 - 2 * Math.abs(noise(x, z));

  // ---- コース ----
  const CELL = 48, REACH = 78, grid = new Map();
  for (let i = 0; i < NR - 1; i++) {
    const x0 = Math.min(R.x[i], R.x[i + 1]) - REACH, x1 = Math.max(R.x[i], R.x[i + 1]) + REACH;
    const z0 = Math.min(R.z[i], R.z[i + 1]) - REACH, z1 = Math.max(R.z[i], R.z[i + 1]) + REACH;
    for (let a = Math.floor(x0 / CELL); a <= x1 / CELL; a++) for (let b = Math.floor(z0 / CELL); b <= z1 / CELL; b++) {
      const k = a * 10007 + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
    }
  }
  const q = { s: 0, off: 0, d: 1e9 };
  function seg(i, x, z) {
    const ax = R.x[i], az = R.z[i], bx = R.x[i + 1] - ax, bz = R.z[i + 1] - az, L2 = bx * bx + bz * bz;
    let t = ((x - ax) * bx + (z - az) * bz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = x - ax - bx * t, dz = z - az - bz * t, d = Math.hypot(dx, dz);
    if (d < q.d) { q.d = d; q.s = (i + t) * DS; q.off = dx * -bz + dz * bx > 0 ? d : -d; }
  }
  function near(x, z) {            // コース近傍だけの高速検索
    q.d = 1e9; const l = grid.get(Math.floor(x / CELL) * 10007 + Math.floor(z / CELL));
    if (!l) return false;
    for (let n = 0; n < l.length; n++) seg(l[n], x, z);
    return q.d < REACH;
  }
  function track(x, z, s) {        // 直前の s の周りを探す
    q.d = 1e9; const c = s / DS | 0;
    for (let i = Math.max(0, c - 30); i < Math.min(NR - 1, c + 45); i++) seg(i, x, z);
    return q;
  }
  function at(s) {                 // s → 位置と接線
    const f = clamp(s / DS, 0, NR - 1.001), i = f | 0, t = f - i;
    const k = Math.max(0, i - 1), m = Math.min(NR - 1, i + 2);
    let tx = R.x[m] - R.x[k], tz = R.z[m] - R.z[k]; const L = Math.hypot(tx, tz);
    return { x: lerp(R.x[i], R.x[i + 1], t), z: lerp(R.z[i], R.z[i + 1], t), tx: tx / L, tz: tz / L };
  }
  const pos = (s, off) => { const p = at(s); return { x: p.x - p.tz * off, z: p.z + p.tx * off, tx: p.tx, tz: p.tz }; };

  // 縦断形。2m 刻みに崖と水面の平場を加える
  const PN = LEN / 2 | 0, prof = new Float32Array(PN + 1);
  const rawY = s => { const f = clamp(s / DS, 0, NR - 1.001), i = f | 0; return lerp(R.y[i], R.y[i + 1], f - i); };
  for (let i = 0; i <= PN; i++) prof[i] = rawY(i * 2);
  const P = s => { const f = clamp(s / 2, 0, PN - .001), i = f | 0; return lerp(prof[i], prof[i + 1], f - i); };
  // 水面: s=中心, a=流れ方向の半幅, b=横の半幅。schwarz/zmutt などは実在の位置
  const waters = [
    { s: 2570, a: 42, b: 27, lake: 1 }, { s: 3130, a: 5 }, { s: 4265, a: 50, b: 36, lake: 1 }, { s: 5220, a: 4.5 },
    { s: 5554, a: 5 }, { s: 7130, a: 9 }, { s: 7325, a: 5.5 }, { s: 7660, a: 36, b: 24, lake: 1 }, { s: 7885, a: 4 }, { s: 8180, a: 5 }];
  for (const w of waters) {
    const e = w.a + 3, m = w.lake ? 50 : 16; w.y = P(w.s) - .1;
    const y0 = P(w.s - e - m), y1 = P(w.s + e + m);
    for (let i = Math.ceil((w.s - e - m) / 2); i <= (w.s + e + m) / 2; i++) {
      const d = i * 2 - w.s, L = w.y + .3;
      prof[i] = Math.abs(d) <= e ? L : d < 0 ? lerp(y0, L, (d + e + m) / m) : lerp(L, y1, (d - e) / m);
    }
  }
  const cliffs = [[560, 60, 8], [1010, 60, 10], [1430, 50, 9], [2080, 60, 7], [3490, 80, 7], [3930, 70, 6], [4820, 70, 6], [5960, 60, 9], [6250, 60, 11], [6620, 60, 9], [6920, 60, 6]];
  for (const [s, l, d] of cliffs) for (let i = Math.ceil((s - l) / 2); i * 2 <= s + 6; i++) {
    const u = i * 2 - (s - l); prof[i] += u <= l ? d * u / l : d * (1 - (u - l) / 6);
  }
  const width = s => lerp(18, 6.6, ss(TOWN - 60, TOWN + 60, s)) * lerp(.45, 1, ss(0, 90, s));      // 頂上は細い稜線
  const blend = s => lerp(46, 9, ss(TOWN - 60, TOWN + 60, s)) * lerp(.4, 1, ss(0, 90, s));
  const line = s => (8 * Math.sin(s / 72) + 2 * Math.sin(s / 31)) * (1 - ss(TOWN - 200, TOWN, s)) * ss(420, 620, s);      // 出だしは直滑降

  const T0 = (() => { const a = R.x[1] - R.x[0], b = R.z[1] - R.z[0], l = Math.hypot(a, b); return [a / l, b / l]; })();
  function core(x, z, step) {      // 水面を掘る前の地面。aux.k = コース度
    let y = base(x, z), k = 0; const on = near(x, z);
    if (on) k = 1 - ss(width(q.s), width(q.s) + blend(q.s), q.d);
    if (k < 1) {
      const st = ss(.5, 1.1, steep(x, z)) * (1 - k), sm = 1 - k; let n = step < 17 ? noise(x / 45, z / 45) * 1.4 * sm : 0;
      if (st > .01) {
        if (step < 60) n += st * ridge(x / 78, z / 78) * 2.5;
        if (step < 25) n += st * ridge(x / 31 + 7, z / 31) * 2.8;
        if (step < 9) n += st * ridge(x / 13, z / 13 + 5) * 2.2;
      }
      y += n;
    }
    if (k > 0) {
      const w = width(q.s), c = q.d / w;
      y = lerp(y, P(q.s) + Math.min(c * c, 4) * lerp(-2.6, 1.5, ss(0, 25, q.s)) - (q.s < .01 ? Math.min(60, Math.max(0, -((x - R.x[0]) * T0[0] + (z - R.z[0]) * T0[1]))) * .8 : 0) + noise(x / 17, z / 17) * .16 * ss(360, 460, q.s) + noise(x / 47, z / 47) * .5 * ss(360, 460, q.s), k);
    }
    aux.k = k; aux.on = on; aux.s = q.s; aux.off = q.off;
    return y;
  }
  const aux = { k: 0, on: false, s: 0, off: 0, w: null };
  function level(w, off) {         // 水面の高さ (川は両岸の地形に沿わせる)
    if (w.lake) return w.y;
    if (!w.tab) { w.tab = []; for (let o = -72; o <= 72; o += 6) { const p = pos(w.s, o); w.tab.push(core(p.x, p.z, 0) - .4); } const t = w.tab.slice(); for (let i = 1; i < t.length - 1; i++) w.tab[i] = Math.abs(i * 6 - 72) <= 18 ? w.y : (t[i - 1] + t[i] + t[i + 1]) / 3; }
    const f = clamp((off + 72) / 6, 0, w.tab.length - 1.001), i = f | 0; return lerp(w.tab[i], w.tab[i + 1], f - i);
  }
  // ヘルンリヒュッテ: 実在の位置 (s≈1583) はコースの真上なので、脇へ寄せて平らな敷地を造る
  const HUT = (() => { const s = 1590, off = 35, p = pos(s, off); return { s, off, x: p.x, z: p.z, tx: p.tx, tz: p.tz, y: P(s) + 1.2 }; })();
  const CHAPEL = (() => { const p = pos(4325, 50); return { x: p.x, z: p.z, y: 0, a: Math.atan2(-p.tx, -p.tz) - .55 }; })();      // 入口が湖とコースを向く
  const hutAt = (x, z) => { const dx = x - HUT.x, dz = z - HUT.z; return [dx * HUT.tx + dz * HUT.tz, -dx * HUT.tz + dz * HUT.tx]; };
  function h(x, z, step = 0) {
    let y = core(x, z, step); aux.w = null;
    if (Math.abs(x - HUT.x) < 60 && Math.abs(z - HUT.z) < 60) { const [a, b] = hutAt(x, z), f = 1 - ss(0, 16, Math.hypot(Math.max(0, Math.abs(a - 7) - 27), Math.max(0, -13 - b, b - 9) * 1.3)); y = lerp(y, HUT.y - 1.6 - ss(8, 30, a) * 1.2, f * ss(15, 21, aux.on ? aux.off : 99)); }
    if (!aux.on || step > 16) return y;
    const s = aux.s, off = aux.off, k = aux.k;
    for (const w of waters) {
      const ds = s - w.s; if (ds < -90 || ds > 90) continue;
      if (w.lake) {
        const r = Math.hypot(ds / w.a, off / w.b);
        if (r < 1.7) { y = lerp(y, w.y + .3, 1 - ss(1.12, 1.7, r)); if (r < 1.03) { y -= 2.6 * Math.sqrt(1.03 - r) ; if (r < 1) aux.w = w; } }
      } else if (Math.abs(off) < 72) {
        const r = Math.abs(ds) / w.a, f = 1 - ss(1.4, 3.2, r); if (f <= 0) continue;
        const e = 1 - ss(56, 72, Math.abs(off)), L = level(w, off);
        y = lerp(y, L + .3, f * e); if (r < 1.1 && e > .05) { y -= 1.7 * (1.1 - r) * e; if (r < 1 && e > .5) aux.w = w; }
      }
    }
    aux.on = true; aux.s = s; aux.off = off; aux.k = k;
    return y;
  }

  // ---- ジャンプ台 ----
  const ramps = [];
  [820, 1240, 1860, 2240, 2517, 2880, 3110, 3330, 3720, 4075, 4560, 5030, 5205, 5400, 5740, 6440, 6800, 7111, 7480, 7872, 8040].forEach((s, i) => {
    const o = clamp(line(s) + (i % 2 ? 6 : -6), -11, 11); ramps.push({ s, off: o, l: 13, w: 3.6, h: i % 3 === 2 ? 2.9 : 2.1 });
  });
  const rampY = (r, s, off) => { const u = (s - r.s + r.l) / r.l; return u < 0 || u > 1 || Math.abs(off - r.off) > r.w ? 0 : r.h * Math.pow(u, 1.7); };
  function ground(x, z) {
    let y = h(x, z, 0); aux.ramp = 0;
    if (aux.on && Math.abs(aux.off) < 20) for (const r of ramps) if (Math.abs(aux.s - r.s) < 20) { const e = rampY(r, aux.s, aux.off); if (e) { y += e; aux.ramp = 1; aux.rampR = r; } }
    return y;
  }

  // ---- 障害物 (木・岩) はセル単位に決定的に生成 ----
  const OC = 24, cells = new Map(), special = new Map(), key = (a, b) => a * 10007 + b;
  function put(o) { const k = key(Math.floor(o.x / OC), Math.floor(o.z / OC)); if (!special.has(k)) special.set(k, []); special.get(k).push(o); }
  function initObstacles() {
  { const c = CHAPEL; let m = -1e9; for (const [u, v] of [[-6, 0], [0, 0], [5, 0], [0, 3], [0, -3]]) m = Math.max(m, h(c.x + u * Math.cos(c.a) + v * Math.sin(c.a), c.z - u * Math.sin(c.a) + v * Math.cos(c.a))); c.y = m + .15; }
    for (let s = 470, i = 0; s < TOWN - 80; s += 46 + hash(i, 3) * 34, i++) {
      if (ramps.some(r => s > r.s - 40 && s < r.s + 50) || waters.some(w => Math.abs(s - w.s) < w.a + 12) || cliffs.some(c => Math.abs(s - c[0]) < 30)) continue;
      const side = hash(i, 9) < .5 ? -1 : 1, off = line(s) + side * (7 + hash(i, 5) * 8), p = pos(s, off);
      const y = h(p.x, p.z), tree = y < 2230 && hash(i, 7) < .65, sz = tree ? .7 + hash(i, 8) * .5 : 1 + hash(i, 8) * 1.3;
      put({ x: p.x, z: p.z, y, t: tree ? 1 : 0, sz, r: tree ? .55 : sz * .8, h: tree ? 7 * sz : sz * 1.1, a: hash(i, 2) * 6.3 });
    }
  }
  // 森: 衛星写真で暗い所に木を生やす (ゲレンデの切り開きも写真どおりに残る)
  const photo = {}; const lum = (x, z) => { const g = T.inner, i = (x - g.x) / ((g.w - 1) * g.step) * photo.w | 0, j = (z - g.z) / ((g.h - 1) * g.step) * photo.h | 0; return i < 0 || j < 0 || i >= photo.w || j >= photo.h ? .5 : photo.l[j * photo.w + i] / 255; };
  const forest = (x, z, y) => y > 2300 ? 0 : (1 - ss(.50, .74, lum(x, z))) * (1 - ss(2160, 2300, y)) * (.55 + .45 * ss(-.4, .2, noise(x / 60, z / 60)));
  function objs(a, b) {
    const k = key(a, b); let l = cells.get(k); if (l) return l;
    l = (special.get(k) || []).slice();
    const n = 5;
    for (let i = 0; i < n; i++) {
      const r1 = hash(a * 7 + i, b * 13), r2 = hash(a * 11, b * 5 + i), x = (a + r1) * OC, z = (b + r2) * OC;
      const g = base(x, z); if (g > 4300) continue;
      { const [a, b] = hutAt(x, z); if (Math.abs(a - 6) < 38 && Math.abs(b) < 24) continue; } const on = near(x, z); if (on && q.d < width(q.s) + (q.s > TOWN - 100 ? 4 : 5)) continue;
      const r3 = hash(a + i * 31, b + 17), sl = steep(x, z);
      if (g < 2290 && r3 < forest(x, z, g) * .95 && sl < 1.3) {
        if (window.townBlocked && townBlocked(x, z)) continue;
        const y = h(x, z); if (aux.w) continue; const sz = .75 + r3 * .9;
        l.push({ x, z, y, t: 1, sz, r: .5, h: 7 * sz, a: r1 * 6 });
      } else if (g > 2250 && r3 < .1 + sl * .12) {
        const y = h(x, z); if (aux.w) continue; const sz = .8 + hash(a, b + i * 3) * 2.6;
        l.push({ x, z, y, t: 0, sz, r: sz * .8, h: sz * 1.1, a: r1 * 6 });
      }
    }
    if (cells.size > 9000) cells.clear();
    cells.set(k, l); return l;
  }
  return { T, R, LEN, FIN, TOWN, OC, clamp, lerp, ss, hash, noise, base, steep, h, ground, near, track, at, pos, P, q, aux, waters, level, cliffs, CHAPEL, HUT, hutAt, ramps, rampY, width, line, forest, objs, initObstacles,
    photo, load: async () => { await decode(T.inner); await decode(T.fine); await decode(T.outer);
      for (const [k, f] of [['near', 'data/ground.jpg'], ['far', 'data/ground_far.jpg']]) { const im = new Image(); im.src = f; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); photo[k] = c; if (k === 'near') { const d = x.getImageData(0, 0, c.width, c.height).data; photo.w = c.width; photo.h = c.height; photo.l = new Uint8Array(c.width * c.height); for (let i = 0; i < photo.l.length; i++) photo.l[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; } } } };
})();
