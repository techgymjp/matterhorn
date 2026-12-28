// シュヴァルツゼーの礼拝堂「雪の聖母」、山頂の鉄の十字架、ゴールの観客
const Landmarks = Q => {
  const C = h => new THREE.Color(h), PX = Q ? 40 : 90; let sd = 11; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const mt = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q ? 2 : 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // 部品を集めて 1 メッシュにする。x: 追加の頂点属性
  const bag = () => { const o = { p: [], n: [], c: [], x: [] }; o.add = (g0, c, m, ...x) => { const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); const k = C(c), a = g.attributes; for (const v of a.position.array) o.p.push(v); for (const v of a.normal.array) o.n.push(v); for (let i = 0; i < a.position.count; i++) { o.c.push(k.r, k.g, k.b); o.x.push(...x); } }; o.box = (w, h, d, c, m) => o.add(new THREE.BoxGeometry(w, h, d), c, m); o.rod = (R, h, c, m, b = R, s = 7) => o.add(new THREE.CylinderGeometry(R, b, h, s), c, m);
    o.geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); return g; }; return o; };
  const vm = new THREE.MeshLambertMaterial({ vertexColors: true }), put = (G, g, m) => { const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = !Q; G.add(e); return e; };
  // 不ぞろいな石の並び (石垣・石板屋根)
  function stones(x, w, h, k, rh0, rh1, w0, w1, v0, v1, over) { x.fillStyle = over ? '#33343a' : '#6d6860'; x.fillRect(0, 0, w, h); for (let y = 0; y < h;) { const rh = k * (rh0 + r() * (rh1 - rh0)); for (let a = -r() * k * .4; a < w;) { const rw = k * (w0 + r() * (w1 - w0)), v = v0 + r() * (v1 - v0), t = r(), dy = over ? r() * k * .05 : 0; x.fillStyle = `rgb(${v + t * 12 | 0},${v + t * 5 | 0},${v - t * 6 | 0})`; x.fillRect(a + 1.5, y + 1.5 + dy, rw - 2.5, rh - 2.5); x.fillStyle = 'rgba(255,255,255,.13)'; x.fillRect(a + 1.5, y + 1.5 + dy, rw - 2.5, 2); x.fillStyle = 'rgba(10,10,14,.32)'; x.fillRect(a + 1.5, y + rh - k * .045 + dy, rw - 2.5, k * .045); if (over && r() < .25) { x.fillStyle = r() < .5 ? 'rgba(170,140,60,.3)' : 'rgba(120,130,110,.3)'; x.beginPath(); x.arc(a + rw * r(), y + rh * r(), k * .06 * (1 + r()), 0, 7); x.fill(); } a += rw; } y += rh; } }

  function chapel() {
    const G = new THREE.Group(), out = { group: G, lit: [], snow: [], lamps: [[-3.9, 2.3, 0]] }, s = bag(), sn = bag();
    // 漆喰の壁。wins = [中心, 下端, 幅, 高さ, 種類(0 窓, 1 扉, 2 丸窓)]
    const wall = (w, h, gable, wins, m) => {
      const H = h + gable, c = cv(w * PX, H * PX), e = cv(c.width / 2, c.height / 2), x = c.getContext('2d'), l = e.getContext('2d'); l.fillStyle = '#000'; l.fillRect(0, 0, e.width, e.height); x.fillStyle = '#ece7dc'; x.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < w * H * (Q ? 40 : 130); i++) { x.fillStyle = r() < .5 ? `rgba(120,108,92,${r() * .10})` : `rgba(255,255,255,${r() * .22})`; x.beginPath(); x.ellipse(r() * c.width, r() * c.height, PX * (.02 + r() * .12), PX * (.01 + r() * .05), r() * 3, 0, 7); x.fill(); }
      for (let i = 0; i < w * 3; i++) { const a = r() * c.width, g = x.createLinearGradient(0, 0, 0, PX * 1.4); g.addColorStop(0, 'rgba(110,100,86,.16)'); g.addColorStop(1, 'rgba(110,100,86,0)'); x.fillStyle = g; x.fillRect(a, c.height - h * PX, PX * (.03 + r() * .1), PX * 1.4); }
      const b = cv(c.width, PX * .55); stones(b.getContext('2d'), b.width, b.height, PX, .16, .28, .25, .6, 110, 165); x.drawImage(b, 0, c.height - b.height); x.fillStyle = 'rgba(60,54,46,.35)'; x.fillRect(0, c.height - b.height, c.width, 2);
      for (const [cx, y0, ww, wh, t] of wins) {
        const a = (cx + w / 2) * PX, B = (H - y0) * PX, W = ww * PX / 2, K = wh * PX, arch = (q, d) => { q.beginPath(); if (t === 2) q.arc(a, B - K / 2, W + d, 0, 7); else { q.moveTo(a - W - d, B + (t ? 0 : d)); q.lineTo(a - W - d, B - K + W); q.arc(a, B - K + W, W + d, Math.PI, 0); q.lineTo(a + W + d, B + (t ? 0 : d)); } q.closePath(); };
        x.fillStyle = '#a49b8c'; arch(x, PX * .14); x.fill(); x.fillStyle = '#5c544a'; arch(x, PX * .03); x.fill();
        if (t === 1) { x.save(); arch(x, 0); x.clip(); for (let i = 0; i < 7; i++) { x.fillStyle = i & 1 ? '#6b4326' : '#7a4e2d'; x.fillRect(a - W + i * W * 2 / 7, B - K, W * 2 / 7 - 1.5, K); } x.fillStyle = '#26211e'; for (const q of [.22, .72]) x.fillRect(a - W, B - K * q, W * 1.5, PX * .05); x.beginPath(); x.arc(a + W * .65, B - K * .45, PX * .05, 0, 7); x.fill(); x.restore(); continue; }
        const glass = (q, f) => { q.save(); arch(q, 0); q.clip(); const n = t === 2 ? 5 : 4, z = W * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j * z < K + z; j++) { q.fillStyle = f(i, j); q.fillRect(a - W + i * z, B - K + j * z, z + 1, z + 1); } q.strokeStyle = f(-1); q.lineWidth = PX * .022; for (let i = 0; i <= n; i++) { q.beginPath(); q.moveTo(a - W + i * z, B - K); q.lineTo(a - W + i * z, B); q.stroke(); } for (let j = 0; j * z < K; j++) { q.beginPath(); q.moveTo(a - W, B - K + j * z); q.lineTo(a + W, B - K + j * z); q.stroke(); } q.restore(); };
        const pal = ['#31527c', '#7c2a34', '#8a6a24', '#2d6448', '#41618c', '#54407a'], pl = ['#7fb0ff', '#ff6a70', '#ffd060', '#7fe0a0', '#ffe9b8', '#c79bff'], hh = (i, j) => (i * 7 + j * 5 + (i ^ j)) % 6;
        glass(x, (i, j) => i < 0 ? '#1b1a1c' : pal[hh(i, j)]); l.save(); l.scale(.5, .5); glass(l, (i, j) => i < 0 ? '#000' : pl[hh(i, j)]); l.restore();
      }
      const p = [-w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0, -w / 2, h, 0], uv = [0, 0, 1, 0, 1, h / H, 0, h / H], ix = [0, 1, 2, 0, 2, 3]; if (gable) { p.push(0, H, 0); uv.push(.5, 1); ix.push(3, 2, 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const M = new THREE.MeshLambertMaterial({ map: tex(c), emissiveMap: tex(e), emissive: 0xffd9a0, emissiveIntensity: 0 }); out.lit.push(M); put(G, g.applyMatrix4(m), M);
      for (const [cx, y0, ww, , t] of wins) if (t === 0) { s.box(ww + .4, .1, .26, 0x9b9284, m.clone().multiply(mt(cx, y0 - .12, .1))); sn.box(ww + .3, .08, .2, 0xf3f7fc, m.clone().multiply(mt(cx, y0 - .03, .12))); }
    };
    const P = Math.PI;
    wall(5.1, 3, 2.7, [[0, .1, 1.25, 2.3, 1], [0, 3.35, .85, .85, 2]], mt(-3.25, 0, 0, 0, -P / 2, 0)); wall(5.1, 3, 2.7, [], mt(3.25, 0, 0, 0, P / 2, 0));
    for (const e of [-1, 1]) { wall(6.5, 3, 0, [[-1.5, 1.15, .72, 1.45, 0], [1.5, 1.15, .72, 1.45, 0]], mt(0, 0, e * 2.55, 0, e < 0 ? P : 0, 0)); wall(2.4, 2.5, 0, [[.1, 1.1, .5, 1.1, 0]], mt(4.45, 0, e * 1.75, 0, e < 0 ? P : 0, 0)); }
    wall(3.5, 2.5, 1.9, [[0, 1.3, .55, 1.2, 0]], mt(5.65, 0, 0, 0, P / 2, 0));
    // 石板葺きの屋根と雪
    const sc = cv(512, 512); stones(sc.getContext('2d'), 512, 512, 128, .28, .42, .3, .8, 92, 150, 1); const slab = new THREE.MeshLambertMaterial({ map: tex(sc, 1) }), snow = new THREE.MeshLambertMaterial({ color: 0xf1f6fc });
    const roof = (x0, x1, span, y, rise, ov = .42, th = .3) => { const a = Math.atan2(rise, span / 2), L = Math.hypot(rise, span / 2) + ov, W = x1 - x0; for (const e of [-1, 1]) { const M = mt((x0 + x1) / 2, y + rise, 0).multiply(mt(0, 0, 0, e * a)), g = new THREE.BoxGeometry(W, .13, L).translate(0, .06, e * L / 2), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * W / 4, u.getY(i) * (Math.abs(n.getY(i)) > .5 ? L : .13) / 4); put(G, g.applyMatrix4(M), slab); out.snow.push(put(G, new THREE.BoxGeometry(W - .1, th, L - .06).translate(0, .13 + th / 2, e * L / 2).applyMatrix4(M), snow));
        for (let i = 0; i < W / .55; i++) s.add(new THREE.BoxGeometry(.09, .11, ov + .12).translate(-W / 2 + .2 + i * .55, -.06, e * (L - ov / 2)), 0x4d3827, M.clone()); if (!Q) for (let i = 0; i < W / .4; i++) { const h = .12 + r() * .42; sn.add(new THREE.ConeGeometry(.028, h, 5).rotateX(P), 0xcfe4f6, M.clone().multiply(mt(-W / 2 + .1 + i * .4 + r() * .2, 0, e * L)).multiply(mt(0, 0, 0, -e * a)).multiply(mt(0, -h / 2, 0))); } }
      s.box(W, .12, .3, 0x5c5a58, mt((x0 + x1) / 2, y + rise + .1, 0)); };
    roof(-3.65, 3.4, 5.1, 3, 2.7); roof(3.3, 6, 3.5, 2.5, 1.9, .35, .24); roof(-5.9, -3.3, 3.6, 2.45, 1.25, .3, .24);
    for (const e of [-1, 1]) { s.box(.2, 2.6, .2, 0x5f4530, mt(-5.6, 1.2, e * 1.6)); s.box(2.4, .18, .18, 0x5f4530, mt(-4.5, 2.4, e * 1.6)); s.box(.14, .9, .14, 0x5f4530, mt(-5.3, 2.05, e * 1.6, 0, 0, .8)); s.box(1.9, .09, .42, 0x7d5a3a, mt(-4.45, .5, e * 1.3)); for (const q of [-.7, .7]) s.box(.1, .5, .36, 0x5f4530, mt(-4.45 + q, .24, e * 1.3)); } s.box(.18, .2, 3.4, 0x5f4530, mt(-5.6, 2.45, 0));
    // 鐘楼 (小尖塔): 開いた木組みに青銅の鐘
    const tx = -2.35, ty = 5.35; s.box(1.15, .8, 1.15, 0x6a5038, mt(tx, ty + .1, 0)); for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(.13, 1.25, .13, 0x5f4530, mt(tx + a * .46, ty + 1.1, b * .46)); for (const y of [.62, 1.72]) for (const e of [-1, 1]) { s.box(1.1, .1, .1, 0x5f4530, mt(tx, ty + y, e * .46)); s.box(.1, .1, 1.1, 0x5f4530, mt(tx + e * .46, ty + y, 0)); }
    s.add(new THREE.LatheGeometry([[.02, .52], [.12, .5], [.17, .38], [.2, .16], [.3, 0]].map(a => new THREE.Vector2(a[0], a[1])), 14).toNonIndexed(), 0xa9803a, mt(tx, ty + .95, 0)); s.box(.05, .3, .05, 0x2a2624, mt(tx, ty + 1.55, 0)); s.add(new THREE.SphereGeometry(.06, 6, 5), 0x3a3029, mt(tx, ty + .93, 0));
    s.add(new THREE.ConeGeometry(1, 1.7, 4), 0x55575c, mt(tx, ty + 2.6, 0, 0, P / 4)); sn.add(new THREE.ConeGeometry(.9, 1.5, 4), 0xf3f7fc, mt(tx, ty + 2.77, 0, 0, P / 4)); s.box(.05, .85, .05, 0xc9a13c, mt(tx, ty + 3.8, 0)); s.box(.05, .05, .42, 0xc9a13c, mt(tx, ty + 3.95, 0));
    // 石の基壇、石段、石垣、祈りのろうそく立て
    const fc = cv(512, 512); stones(fc.getContext('2d'), 512, 512, 128, .2, .42, .3, .85, 110, 170); const fm = new THREE.MeshLambertMaterial({ map: tex(fc, 1) }), block = (w, h, d, m) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (Math.abs(n.getX(i)) > .5 ? d : w) / 4, u.getY(i) * (Math.abs(n.getY(i)) > .5 ? d : h) / 4); put(G, g.applyMatrix4(m), fm); };
    block(13.2, 7, 6.6, mt(-.2, -3.5, 0)); for (let i = 0; i < 6; i++) block(.5, .9, 2.2, mt(-7 - i * .42, -.62 - i * .2, 0)); block(.5, 5, 6.2, mt(7.9, -1.7, 0)); for (const e of [-1, 1]) { block(9, 5, .5, mt(3.6, -1.75, e * 4.6)); sn.box(9, .13, .55, 0xf3f7fc, mt(3.6, .8, e * 4.6)); }
    s.rod(.03, 1.1, 0x2b2b2e, mt(-3.75, .55, 1.05)); s.box(.4, .04, .4, 0x2b2b2e, mt(-3.75, 1.1, 1.05)); for (let i = 0; i < 5; i++) s.rod(.025, .14, i & 1 ? 0xc02a2a : 0xf4ecd8, mt(-3.9 + i % 3 * .14, 1.19, .95 + (i / 3 | 0) * .16)); s.box(.16, .3, .16, 0x26282c, mt(-3.6, 2.35, 0));
    put(G, s.geo(), vm); out.snow.push(put(G, sn.geo(), vm)); return out;
  }

  function cross() {                          // 山頂: 鉄を組んだ十字架、控え綱、積み石、風上に付いた霧氷
    const G = new THREE.Group(), s = bag(), ic = bag(), I = 0x3b3835, R = 0x5e3d2b;
    const truss = (x0, y0, x1, y1, w) => { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), M = mt((x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, a), n = Math.round(L / (w * 1.15)); for (const e of [-1, 1]) for (const z of [-1, 1]) s.box(L, .035, .035, I, M.clone().multiply(mt(0, e * w / 2, z * .05))); for (let i = 0; i < n; i++) { const q = -L / 2 + (i + .5) * L / n, d = Math.hypot(L / n, w), b = Math.atan2(w, L / n); for (const e of [-1, 1]) s.box(d, .022, .012, i % 3 ? I : R, M.clone().multiply(mt(q, 0, e * .055, 0, 0, e * b))); } for (const e of [-1, 1]) s.box(.04, w + .04, .14, I, M.clone().multiply(mt(e * L / 2, 0, 0))); };
    truss(0, -.6, 0, 3.15, .26); truss(-.95, 2.2, -.15, 2.2, .22); truss(.15, 2.2, .95, 2.2, .22);
    s.add(new THREE.TorusGeometry(.42, .025, 6, Q ? 14 : 28), I, mt(0, 2.2, 0)); s.add(new THREE.TorusGeometry(.13, .02, 6, 14), 0x8b7443, mt(0, 2.2, .08));
    for (const [x, y] of [[-1.08, 2.2], [1.08, 2.2], [0, 3.28]]) { s.add(new THREE.TorusGeometry(.1, .022, 6, 12), I, mt(x, y, 0)); s.add(new THREE.SphereGeometry(.04, 8, 6), 0x8b7443, mt(x, y, 0)); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .7, x = Math.cos(a) * 1.9, z = Math.sin(a) * 1.9, A = new THREE.Vector3(0, 1.75, 0), B = new THREE.Vector3(x, -.35, z), g = new THREE.CylinderGeometry(.012, .012, A.distanceTo(B), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().sub(B).normalize())); const m = A.add(B).multiplyScalar(.5); s.add(g.translate(m.x, m.y, m.z), 0x8d9299); s.rod(.03, .5, 0x55585d, mt(x, -.25, z)); }
    s.box(.5, .3, .03, 0x7a6236, mt(0, .95, .09)); for (let i = 0; i < 3; i++) s.box(.36 - i * .06, .025, .01, 0x2e2618, mt(0, 1.03 - i * .075, .11));
    for (let i = 0; i < (Q ? 22 : 44); i++) { const a = r() * 6.3, y = r() * .55, d = (.62 - y * .7) * (.5 + r() * .6), g = new THREE.IcosahedronGeometry(.13 + r() * .13, 1), p = g.attributes.position, sx = .8 + r() * .7, sy = .45 + r() * .4; for (let k = 0; k < p.count; k++) p.setXYZ(k, Math.round(p.getX(k) * 9) / 9 * sx, p.getY(k) * sy, Math.round(p.getZ(k) * 11) / 11); g.computeVertexNormals(); s.add(g, [0x6d6862, 0x5b554f, 0x7d6a58, 0x827d76][r() * 4 | 0], mt(Math.cos(a) * d, y - .1, Math.sin(a) * d, r(), r() * 6, r() * .5)); }
    const rime = (x, y, w) => { const h = .05 + r() * .13; ic.add(new THREE.ConeGeometry(.018 + r() * .022, h * 1.6, 4).rotateX(-Math.PI / 2), 0xeaf3fc, mt(x + (r() - .5) * w, y, -.06 - h * .7, (r() - .5) * .7, (r() - .5) * .7)); };
    for (let i = 0; i < (Q ? 70 : 260); i++) { if (i % 5 < 3) rime(r() < .5 ? -.13 : .13, .3 + r() * 2.85, .05); else rime((r() < .5 ? -1 : 1) * (.15 + r() * .8), 2.2 + (r() < .5 ? -.11 : .11), .03); }
    ic.add(new THREE.SphereGeometry(.75, 12, 6, 0, 7, 0, 1.5), 0xf3f7fc, new THREE.Matrix4().makeScale(1.5, .28, 1.1).setPosition(-.2, -.12, -.35)); put(G, s.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })); put(G, ic.geo(), vm); return G;
  }

  // 観客 1 人。x 属性 = (部位, 腕)。部位: 0 そのまま 1 上着 2 帽子 3 ズボン 4 肌 5 髪 6 マフラー 7 旗
  function crowd(n, time) {
    const o = bag(), cap = (R, l, c, m, a, b = 0) => o.add(new THREE.CapsuleGeometry(R, l, Q ? 2 : 4, Q ? 6 : 10), c, m, a, b), ball = (R, c, m, a, b = 0, ...q) => o.add(new THREE.SphereGeometry(R, Q ? 8 : 14, Q ? 6 : 10, ...q), c, m, a, b), bx = (w, h, d, c, m, a, b = 0) => o.add(new THREE.BoxGeometry(w, h, d), c, m, a, b);
    for (const e of [-1, 1]) { cap(.083, .62, 0xffffff, mt(e * .1, .47, 0, 0, 0, e * .03), 3); bx(.12, .12, .3, 0x2a2522, mt(e * .115, .06, .05), 0); bx(.13, .035, .32, 0xd9d2c4, mt(e * .115, .015, .05), 0); }
    o.add(new THREE.LatheGeometry([[0, .84], [.19, .85], [.205, .95], [.19, 1.12], [.215, 1.3], [.19, 1.43], [.09, 1.5], [0, 1.5]].map(a => new THREE.Vector2(a[0], a[1])), Q ? 9 : 16).scale(1.08, 1, .78), 0xffffff, null, 1, 0); bx(.012, .6, .02, 0xdddddd, mt(0, 1.16, .165), 0); for (const y of [1.02, 1.2, 1.36]) o.add(new THREE.TorusGeometry(.185, .006, 3, 14).rotateX(Math.PI / 2).scale(1.13, 1, .82), 0x9a9a9a, mt(0, y, 0), 1, 0);
    o.add(new THREE.TorusGeometry(.095, .042, 6, 12).rotateX(Math.PI / 2), 0xffffff, mt(0, 1.5, .005), 6, 0); bx(.075, .26, .03, 0xffffff, mt(.05, 1.36, .175, -.08), 6);
    ball(.112, 0xffffff, mt(0, 1.655, .005), 4); ball(.02, 0xffffff, mt(0, 1.64, .118), 4); for (const e of [-1, 1]) { ball(.013, 0x1d1a1a, mt(e * .04, 1.67, .105), 0); bx(.036, .007, .01, 0x3a2a20, mt(e * .04, 1.694, .108), 0); ball(.022, 0xffffff, mt(e * .112, 1.65, 0), 4); } o.add(new THREE.TorusGeometry(.036, .009, 4, 9, Math.PI).rotateZ(Math.PI), 0x8e2b2a, mt(0, 1.612, .104), 0, 0);
    ball(.12, 0xffffff, mt(0, 1.665, -.012, .35), 5, 0, 0, 7, 0, 1.75); ball(.128, 0xffffff, mt(0, 1.685, -.006, -.12), 2, 0, 0, 7, 0, 1.45); o.add(new THREE.TorusGeometry(.122, .02, 5, 14).rotateX(Math.PI / 2), 0xf2f2f2, mt(0, 1.7, -.004, -.12), 2, 0); ball(.036, 0xffffff, mt(0, 1.83, -.02), 6);
    for (const e of [-1, 1]) { cap(.062, .24, 0xffffff, mt(e * .235, 1.25, 0, 0, 0, e * .1), 1, e); cap(.052, .22, 0xffffff, mt(e * .275, .99, .03, -.18, 0, e * .05), 1, e); ball(.058, 0x2b2f38, mt(e * .285, .82, .055), 0, e); }
    o.add(new THREE.CylinderGeometry(.008, .008, .62, 5).rotateX(Math.PI / 2), 0xe4dccb, mt(.285, .8, .3), 7, 1); bx(.012, .3, .3, 0xd8232a, mt(.285, .65, .46), 7, 1); for (const z of [-1, 1]) { bx(.004, .06, .19, 0xffffff, mt(.285 + z * .008, .65, .46), 7, 1); bx(.004, .19, .06, 0xffffff, mt(.285 + z * .008, .65, .46), 7, 1); }
    const g = o.geo(); g.setAttribute('ap', new THREE.Float32BufferAttribute(o.x, 2)); const id = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) id[i] = r(); g.setAttribute('rid', new THREE.InstancedBufferAttribute(id, 4));
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = q => { q.uniforms.tm = time;
      q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 ap; attribute vec4 rid; uniform float tm; mat2 ro(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
        vec3 pick(float h){ h*=8.; return h<1.?vec3(.68,.02,.03):h<2.?vec3(.02,.13,.42):h<3.?vec3(.90,.45,.02):h<4.?vec3(.03,.26,.13):h<5.?vec3(.80,.80,.78):h<6.?vec3(.05,.05,.07):h<7.?vec3(.55,.07,.25):vec3(.03,.36,.45); }
        // 腕: 手を振る / 両手を上げる / 拍手
        void arm(inout vec3 v,bool dir){ float e=ap.y, w=sin(tm*(7.+rid.z*5.)+rid.w*6.3); vec3 c=dir?vec3(0.):vec3(e*.225,1.40,0.); vec3 p=v-c; float md=rid.x;
          if(md<.42&&e>0.||md<.18){ p.xy=ro(e*(2.55+w*.32))*p.xy; }                  // 上げて振る
          else if(md>.70){ p.yz=ro(-1.25)*p.yz; p.xz=ro(e*(.50+.16*w))*p.xz; }       // 拍手
          else { p.yz=ro(-.25-.1*w)*p.yz; } v=p+c; }`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n if(ap.y!=0.) arm(objectNormal,true);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n if(ap.x>6.5&&!(rid.x<.42)) transformed=vec3(0.,1.,0.); else if(ap.y!=0.) arm(transformed,false);')
        .replace('#include <color_vertex>', `{ float k=ap.x; vec3 c=vec3(1.); if(k>.5&&k<1.5) c=pick(rid.y); else if(k<2.5&&k>1.5) c=pick(fract(rid.y*3.7+rid.z)); else if(k>2.5&&k<3.5) c=mix(vec3(.02,.025,.04),pick(rid.w)*.35,.5); else if(k>3.5&&k<4.5) c=mix(vec3(.80,.50,.36),vec3(.25,.12,.07),rid.z*rid.z); else if(k>4.5&&k<5.5) c=mix(vec3(.05,.03,.02),vec3(.45,.27,.10),rid.w*rid.w); else if(k>5.5&&k<6.5) c=pick(fract(rid.w*5.1)); vColor=color*c; }`); };
    const M = new THREE.InstancedMesh(g, m, n); M.frustumCulled = false; M.castShadow = M.receiveShadow = !Q; return M;
  }
  return { chapel, cross, crowd };
};
