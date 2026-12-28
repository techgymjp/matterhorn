// 季節 × 時刻 × 天候。滑るたびに違う組み合わせになる
const Scene = (() => {
  const SEASON = {   // sl: 雪線[m], tree: 木の雪, fol: [針葉樹, カラマツ], g: 草地の色, m: 暦
    winter: { sl: 0, tree: .85, fol: [0x16302a, 0x4a3d2c], g: 0x6b5a3a, roof: 1, t: -14 },
    spring: { sl: 2080, tree: .12, fol: [0x1e4030, 0x5d7a35], g: 0x7d7a44, roof: .0, t: -2 },
    summer: { sl: 2720, tree: 0, fol: [0x1d4229, 0x3d6b2c], g: 0x66793a, roof: 0, t: 6 },
    autumn: { sl: 2330, tree: .06, fol: [0x20402c, 0xc8811c], g: 0x9a7a38, roof: 0, t: 0 } };
  const TIME = {     // d: 太陽(月)の向き, s: 光の色, i: 強さ, a/b: 環境光(空/地), z/h: 空の色, e: 露出
    dawn: { d: [.90, .17, .34], s: 0xffa766, i: 3.0, a: 0x9db4e2, b: 0xa9939c, ai: 1.9, z: 0x1c3f86, h: 0xf4b896, f: 0xb9a9bb, e: 1.2, c: 0xffc3a0, n: 0, c0: '6:50' },
    morning: { d: [.70, .52, .45], s: 0xffe6c4, i: 3.3, a: 0x9fc4f2, b: 0x8fa3bd, ai: 1.7, z: 0x12408f, h: 0xc9def0, f: 0xa9c3df, e: 1.2, c: 0xffffff, n: 0, c0: '9:40' },
    noon: { d: [.12, .86, .50], s: 0xfff6e8, i: 3.4, a: 0xa9cdf6, b: 0x9fb0c2, ai: 1.8, z: 0x0d3a8c, h: 0xbfdaf0, f: 0xa9c6e4, e: 1.15, c: 0xffffff, n: 0, c0: '12:20' },
    sunset: { d: [-.86, .20, .30], s: 0xff8a48, i: 3.0, a: 0xa3b0dc, b: 0xb08f8f, ai: 2.3, z: 0x25346f, h: 0xff9e6b, f: 0xb58f9c, e: 1.25, c: 0xff9c78, n: 0, c0: '17:35' },
    night: { d: [.45, .58, .30], s: 0xa9c4ff, i: 1.05, a: 0x37548f, b: 0x2a3a58, ai: .95, z: 0x040a1c, h: 0x14264a, f: 0x101d38, e: 1.35, c: 0x2c3c60, n: 1, c0: '22:10' } };
  const WX = {       // cov: 雲量, fog: 濃さ, sun: 直射, sn: 降雪, sea: 雲海
    clear: { cov: .18, fog: 1, sun: 1, sn: 0, sea: 0 }, cloudy: { cov: .62, fog: 1.7, sun: .8, sn: 0, sea: 0 },
    sea: { cov: .08, fog: 1, sun: 1, sn: 0, sea: 1 }, snow: { cov: 1, fog: 34, sun: .13, sn: 1, sea: 0 }, fog: { cov: .9, fog: 52, sun: .22, sn: 0, sea: 0 } };
  let last = [];
  function pick() {
    const q = /[?&]scene=(\w+),(\w+),(\w+)/.exec(location.search); if (q && SEASON[q[1]] && TIME[q[2]] && WX[q[3]]) return make(q[1], q[2], q[3]);   // @web-only
    try { last = JSON.parse(localStorage.getItem('mh_scene') || '[]'); } catch (e) {}
    if (!last.length) { save('winter', 'morning', 'clear'); return make('winter', 'morning', 'clear'); }
    const r = (o, skip) => { const k = Object.keys(o).filter(k => k !== skip); return k[Math.random() * k.length | 0]; };
    const s = r(SEASON, last[0]), t = r(TIME, last[1]); let w = Math.random() < .42 ? 'clear' : r(WX, last[2]);
    if (w === 'snow' && (s === 'summer' || t === 'night')) w = 'sea'; if (w === 'fog' && t === 'night') w = 'cloudy';
    save(s, t, w); return make(s, t, w);
  }
  function save(...a) { last = a; try { localStorage.setItem('mh_scene', JSON.stringify(a)); } catch (e) {} }
  function make(s, t, w) { const T = TIME[t], S = SEASON[s], X = WX[w], temp = S.t + { dawn: -5, morning: 0, noon: 4, sunset: -2, night: -8 }[t] - (X.sn ? 3 : 0); return { s, t, w, S, T, X, label: T.c0 + '   ' + (temp < 0 ? '−' : '') + Math.abs(temp) + ' °C' }; }
  return { pick, make };
})();
