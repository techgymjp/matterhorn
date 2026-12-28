// ヘルンリヒュッテ (3260m)。左 = 石造りの旧館ベルヴェデーレ、右 = 暗いアルミ外壁の新館 (2015)
// 局所座標: x = コースの下り方向, y = 上, z = コースから離れる向き。y=0 がテラスの高さ
function HutModel(Q) {
  const G = new THREE.Group(), C = h => new THREE.Color(h), PX = Q ? 22 : 44, out = { group: G, lit: [], snow: [], bare: [], lamps: [] };
  let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const mtx = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q ? 2 : 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const add = (g, m, sh = true) => { const e = new THREE.Mesh(g, m); e.castShadow = sh && !Q; e.receiveShadow = !Q; G.add(e); return e; };

  // ---- 壁の絵 ----
  function stone(x, w, h, k = PX) {          // 大きさの不ぞろいな割り石を目地で積む
    x.fillStyle = '#77726a'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h;) {
      const rh = k * (.20 + r() * .24); for (let a = -r() * k * .5; a < w;) {
        const rw = k * (.28 + r() * .75), v = 122 + r() * 80, t = r(), g = k * .028; x.fillStyle = `rgb(${v + t * 16 | 0},${v + t * 5 | 0},${v - 6 - t * 10 | 0})`;
        const j = () => (r() - .5) * k * .06; x.beginPath(); x.moveTo(a + g + j(), y + g + j()); x.lineTo(a + rw - g + j(), y + g + j()); x.lineTo(a + rw - g + j(), y + rh - g + j()); x.lineTo(a + g + j(), y + rh - g + j()); x.fill();
        x.fillStyle = 'rgba(255,250,240,.16)'; x.fillRect(a + g, y + g, rw - 2 * g, k * .03); x.fillStyle = 'rgba(20,18,20,.24)'; x.fillRect(a + g, y + rh - g - k * .035, rw - 2 * g, k * .035);
        if (r() < .25) { x.fillStyle = r() < .5 ? 'rgba(150,120,70,.22)' : 'rgba(60,64,70,.25)'; x.fillRect(a + g, y + g, rw * r(), rh * .8); }
        a += rw;
      } y += rh;
    }
  }
  function alu(x, w, h) {                    // 縦張りの暗いアルミ板
    for (let a = 0; a < w;) { const s = PX * (.32 + .18 * (r() * 3 | 0)), v = 92 + r() * 26; x.fillStyle = `rgb(${v + 5 | 0},${v + 1 | 0},${v - 3 | 0})`; x.fillRect(a, 0, s, h); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(a, 0, PX * .035, h); x.fillStyle = 'rgba(255,255,255,.13)'; x.fillRect(a + PX * .035, 0, PX * .03, h); a += s; }
    for (let y = h; y > 0; y -= PX * 2.85) { x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, y - PX * .04, w, PX * .04); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(180,200,225,.14)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  // 壁 1 面: wins = [中心x, 下端y, 幅, 高さ, 種類(0 木枠, 1 アルミ枠, 2 扉), 灯り]
  function wall(w, h, kind, wins, m, gable = 0) {
    const H = h + gable, c = cv(Math.ceil(w * PX), Math.ceil(H * PX)), e = cv(c.width >> 1, c.height >> 1), x = c.getContext('2d'), l = e.getContext('2d'); l.fillStyle = '#000'; l.fillRect(0, 0, e.width, e.height);
    (kind ? alu : stone)(x, c.width, c.height);
    if (!kind) { for (const s of [0, 1]) for (let y = 0, i = 0; y < c.height; y += PX * .42, i++) { const L = PX * (i & 1 ? .75 : .45), v = 158 + r() * 24; x.fillStyle = `rgb(${v | 0},${v - 5 | 0},${v - 14 | 0})`; x.fillRect(s ? c.width - L : 0, y + 1, L, PX * .39); } const g = x.createLinearGradient(0, c.height - PX * 1.6, 0, c.height); g.addColorStop(0, 'rgba(25,24,28,0)'); g.addColorStop(1, 'rgba(25,24,28,.38)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
    for (const [cx, by, ww, wh, t, on] of wins) {
      const a = (cx + w / 2 - ww / 2) * PX, b = (H - by - wh) * PX, W = ww * PX, K = wh * PX, u = PX * .07;
      if (t === 0) { x.fillStyle = '#c9c2b4'; x.fillRect(a - u * 2.4, b - u * 3.4, W + u * 4.8, K + u * 6); }
      x.fillStyle = t === 1 ? '#14171b' : t === 2 ? '#4a2d1a' : '#efe9dc'; x.fillRect(a - u, b - u, W + 2 * u, K + 2 * u);
      if (t === 2) { x.fillStyle = '#7a4c2a'; for (let i = 0; i < 5; i++) x.fillRect(a + i * W / 5 + 1, b, W / 5 - 2, K); x.fillStyle = '#e2b46c'; x.fillRect(a + W * .28, b + K * .12, W * .44, K * .26); l.fillStyle = '#fff'; l.fillRect((a + W * .28) / 2, (b + K * .12) / 2, W * .22, K * .13); continue; }
      const g = x.createLinearGradient(a, b, a + W * .5, b + K); g.addColorStop(0, '#8fb0cc'); g.addColorStop(.45, '#3d566c'); g.addColorStop(1, '#1b2834'); x.fillStyle = g; x.fillRect(a, b, W, K);
      x.fillStyle = 'rgba(235,245,255,.20)'; x.beginPath(); x.moveTo(a + W * .15, b + K); x.lineTo(a + W * .55, b); x.lineTo(a + W * .75, b); x.lineTo(a + W * .35, b + K); x.fill();
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(a, b, W, u * 1.4); if (t === 0) { x.fillStyle = 'rgba(245,238,225,.75)'; x.fillRect(a, b, W * .2, K); x.fillRect(a + W * .8, b, W * .2, K); }
      if (on) { const q = l.createLinearGradient(0, b / 2, 0, (b + K) / 2); q.addColorStop(0, '#ffe6b0'); q.addColorStop(1, '#b8803a'); l.fillStyle = q; l.fillRect(a / 2, b / 2, W / 2, K / 2); l.fillStyle = '#000'; }
      x.fillStyle = t ? '#14171b' : '#efe9dc'; const n = Math.max(1, Math.round(ww / (t ? 1.3 : .6))); for (let i = 1; i < n; i++) { x.fillRect(a + i * W / n - u * .45, b, u * .9, K); if (on) l.fillRect((a + i * W / n - u * .45) / 2, b / 2, u * .45, K / 2); } if (!t) { x.fillRect(a, b + K * .36, W, u * .7); if (on) l.fillRect(a / 2, (b + K * .36) / 2, W / 2, u * .35); }
    }
    const p = [-w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0, -w / 2, h, 0], uv = [0, 0, 1, 0, 1, h / H, 0, h / H], ix = [0, 1, 2, 0, 2, 3]; if (gable) { p.push(0, H, 0); uv.push(.5, 1); ix.push(3, 2, 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); g.applyMatrix4(m);
    const mat = new THREE.MeshLambertMaterial({ map: tex(c), emissiveMap: tex(e), emissive: 0xffc070, emissiveIntensity: 0 }); out.lit.push(mat); add(g, mat);
    for (const [cx, by, ww, wh, t] of wins) {   // 奥行きのある部品: 窓台・まぐさ・よろい戸・アルミの縁
      const M = (a, b, z) => m.clone().multiply(mtx(a, b, z));
      if (t === 0) { part(ww + .34, .11, .26, 0xbdb6a8, M(cx, by - .1, .1)); part(ww + .3, .16, .12, 0xaaa395, M(cx, by + wh + .12, .04)); snowBox(ww + .3, .08, .22, M(cx, by, .12)); for (const s of [-1, 1]) { part(ww * .5, wh + .06, .07, 0xa3232b, M(cx + s * (ww * .77 + .08), by + wh / 2, .07)); for (let i = 0; i < (Q ? 2 : 5); i++) part(ww * .4, .05, .03, 0x7d1a21, M(cx + s * (ww * .77 + .08), by + wh * (Q ? .3 + i * .4 : .14 + i * .18), .115)); } }
      if (t === 1) for (const [a, b, c1, d] of [[0, wh / 2 + .06, ww + .24, .1], [0, -wh / 2 - .06, ww + .24, .1], [ww / 2 + .07, 0, .1, wh], [-ww / 2 - .07, 0, .1, wh]]) part(c1, d, .3, 0x25282c, M(cx + a, by + wh / 2 + b, .13));
      if (t === 2) part(ww + .9, .12, 1.1, 0x4b3020, M(cx, by + wh + .3, .5));
    }
  }
  // ---- 色だけの部品は 1 メッシュにまとめる ----
  const sol = { p: [], n: [], c: [] }, sno = { p: [], n: [], c: [] };
  function push(o, g0, c, m) { const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); const k = C(c), a = g.attributes; for (let i = 0; i < a.position.array.length; i++) { o.p.push(a.position.array[i]); o.n.push(a.normal.array[i]); } for (let i = 0; i < a.position.count; i++) o.c.push(k.r, k.g, k.b); }
  const part = (w, h, d, c, m) => push(sol, new THREE.BoxGeometry(w, h, d), c, m), rod = (a, h, c, m, b = a, s = 8) => push(sol, new THREE.CylinderGeometry(a, b, h, s), c, m);
  const snowBox = (w, h, d, m) => push(sno, new THREE.BoxGeometry(w, h, d), 0xf3f7fc, m);
  // 切妻屋根。ax: 棟の向き('x'|'z')。金属の瓦棒葺き + 雪の層
  const rib = cv(64, 64), rx = rib.getContext('2d'); rx.fillStyle = '#5d6066'; rx.fillRect(0, 0, 64, 64); rx.fillStyle = '#777b82'; rx.fillRect(0, 0, 8, 64); rx.fillStyle = '#3c3f44'; rx.fillRect(8, 0, 5, 64);
  const roofM = new THREE.MeshLambertMaterial({ map: tex(rib, 1) }), snowM = new THREE.MeshLambertMaterial({ color: 0xf1f6fc });
  function roof(cx, cz, len, span, y, rise, ax, th = .5) {
    const a = Math.atan2(rise, span / 2), ov = .95, L = Math.hypot(rise, span / 2) + ov, base = mtx(cx, y, cz, 0, ax === 'x' ? 0 : Math.PI / 2, 0);
    for (const s of [-1, 1]) {
      const M = base.clone().multiply(mtx(0, rise, 0, s * a, 0, 0)), B = (t, up, l, d, o = 0) => new THREE.BoxGeometry(l, t, d).translate(o, up, s * d / 2).applyMatrix4(M);
      const g = B(.2, .1, len + 1.7, L); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (len + 1.7) / .6, u.getY(i)); add(g, roofM);
      push(sol, B(.26, .02, len + 1.76, .16).translate(0, 0, 0), 0x4b3626); const e = add(B(th, .2 + th / 2, len + 1.5, L - .12), snowM); out.snow.push(e);
      push(sol, new THREE.CylinderGeometry(.07, .07, len + 1.7, 6).rotateZ(Math.PI / 2).translate(0, -.02, s * (L + .05)).applyMatrix4(M), 0x3d4046);
      for (let i = 0; i < len / 1.1; i++) push(sol, new THREE.BoxGeometry(.13, .16, ov).translate(-len / 2 + .3 + i * 1.1, -.08, s * (L - ov / 2 - .05)).applyMatrix4(M), 0x4b3626);
      if (!Q) for (let i = 0; i < len / .55; i++) { const h = .25 + r() * .75; push(sno, new THREE.ConeGeometry(.045, h, 5).rotateX(Math.PI), 0xcfe4f6, M.clone().multiply(mtx(-len / 2 + i * .55 + r() * .3, 0, s * L)).multiply(mtx(0, 0, 0, -s * a, 0, 0)).multiply(mtx(0, -h / 2, 0))); }
    }
  }
  const F = 2.75;
  // ---- 旧館 14.6 × 15 m、3 階 + 屋根裏 ----
  { const X = -11.7, w = 14.6, d = 15, h = F * 3 + .3, gb = 4.4, on = () => r() < .6, row = (n, sp, y0, f) => { const o = []; for (let j = f; j < 3; j++) for (let i = 0; i < n; i++) o.push([(i - (n - 1) / 2) * sp, y0 + j * F, 1, 1.45, 0, on()]); return o; };
    const fr = row(5, 2.75, .95, 1).concat([[-5.5, .95, 1, 1.45, 0, 1], [-2.75, .95, 1, 1.45, 0, 1], [0, .06, 1.5, 2.25, 2, 1], [2.75, .95, 1, 1.45, 0, 1], [5.5, .95, 1, 1.45, 0, 1], [-1.5, h + .75, .95, 1.3, 0, 1], [1.5, h + .75, .95, 1.3, 0, 0]]);
    wall(w, h, 0, fr, mtx(X, 0, -d / 2, 0, Math.PI, 0), gb); wall(w, h, 0, row(5, 2.75, .95, 0).concat([[0, h + .8, .95, 1.3, 0, 1]]), mtx(X, 0, d / 2), gb);
    wall(d, h, 0, row(5, 2.8, .95, 0), mtx(X - w / 2, 0, 0, 0, -Math.PI / 2, 0)); wall(d, h, 0, [], mtx(X + w / 2, 0, 0, 0, Math.PI / 2, 0));
    roof(X, 0, d, w, h, gb, 'z');
    for (const [a, z] of [[-2.6, 3.4], [2.4, -1.5]]) { part(1, 3, 1.3, 0x837d74, mtx(X + a, h + gb - .2, z)); part(1.25, .16, 1.55, 0x5c574f, mtx(X + a, h + gb + 1.35, z)); for (const e of [-.3, .3]) rod(.16, .5, 0x8c4a34, mtx(X + a, h + gb + 1.6, z + e)); snowBox(1.2, .14, .5, mtx(X + a, h + gb + 1.5, z)); }
    for (let i = -2; i <= 2; i++) part(.12, .7, .12, 0x5b3a24, mtx(X + i * 1.5, h - .15, -d / 2 - .5)); part(7, .14, 1.2, 0x5b3a24, mtx(X, h - .5, -d / 2 - .6)); part(7, .1, .08, 0x5b3a24, mtx(X, h + .5, -d / 2 - 1.15)); for (let i = 0; i < 24; i++) part(.1, .85, .05, 0x7a4f30, mtx(X - 3.4 + i * .296, h + .02, -d / 2 - 1.15));
    snowBox(7, .1, .3, mtx(X, h - .38, -d / 2 - .95)); }
  // ---- 新館 23.4 × 11.5 m、4 階 ----
  { const X = 7.3, w = 23.4, d = 11.5, z = .25, h = F * 4 + .4, gb = 2.3, W = (n, sp, f0) => { const o = []; for (let j = f0; j < 4; j++) for (let i = 0; i < n; i++) o.push([(i - (n - 1) / 2) * sp + (j % 2 ? .45 : -.45), .75 + j * F, 1.25, 1.5, 1, r() < .6]); return o; };
    wall(w, h, 1, W(8, 2.75, 1).concat([[-7.7, .35, 5.4, 2.1, 1, 1], [-1.2, .35, 5.4, 2.1, 1, 1], [4, .06, 1.7, 2.35, 2, 1], [8.3, .35, 4.2, 2.1, 1, 1]]), mtx(X, 0, z - d / 2, 0, Math.PI, 0)); wall(w, h, 1, W(8, 2.75, 0), mtx(X, 0, z + d / 2));
    wall(d, h, 1, W(3, 3.1, 0).concat([[0, h + .35, 2.4, 1.1, 1, 1]]), mtx(X + w / 2, 0, z, 0, Math.PI / 2, 0), gb); wall(d, h, 1, [], mtx(X - w / 2, 0, z, 0, -Math.PI / 2, 0), gb);
    roof(X, z, w, d, h, gb, 'x', .4);
    // 太陽光パネル (南東の屋根面)
    const c = cv(256, 128), x = c.getContext('2d'); x.fillStyle = '#c4ccd4'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const g = x.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64); g.addColorStop(0, '#1d3a66'); g.addColorStop(1, '#0c1830'); x.fillStyle = g; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); x.fillStyle = 'rgba(190,210,235,.28)'; for (let k = 1; k < 6; k++) { x.fillRect(i * 64 + k * 10, j * 64 + 2, 1, 60); x.fillRect(i * 64 + 2, j * 64 + k * 10, 60, 1); } }
    const a = Math.atan2(gb, d / 2); add(new THREE.BoxGeometry(18, .1, 4).applyMatrix4(mtx(X, h + gb, z, a, 0, 0).multiply(mtx(0, .78, 3.1))), new THREE.MeshLambertMaterial({ map: tex(c), emissive: 0x0a1424 })); }
  // 看板
  { const c = cv(1024, 128), x = c.getContext('2d'); x.fillStyle = '#efeae0'; x.font = '700 84px "Archivo", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HÖRNLIHÜTTE  3260 m', 512, 68); const m = add(new THREE.PlaneGeometry(9, 1.12), new THREE.MeshLambertMaterial({ map: tex(c), transparent: true, emissive: 0xffffff, emissiveMap: tex(c), emissiveIntensity: .25 }), false); m.applyMatrix4(mtx(12.6, 3.02, -5.56, 0, Math.PI, 0)); }

  // ---- 石積みの土台・テラス ----
  { const c = cv(512, 512); stone(c.getContext('2d'), 512, 512, 48); const t = tex(c, 1), M = new THREE.MeshLambertMaterial({ map: t }), block = (w, h, d, m) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const X = Math.abs(n.getX(i)) > .5, Y = Math.abs(n.getY(i)) > .5; u.setXY(i, u.getX(i) * (X ? d : w) / 7, u.getY(i) * (Y ? d : h) / 7); } add(g.applyMatrix4(m), M); };
    block(41, 14, 23.4, mtx(0, -7.05, -3)); for (const [w, d, x, z] of [[41.4, .5, 0, -14.6], [.5, 23.4, -20.6, -3], [.5, 23.4, 20.6, -3]]) { block(w, .5, d, mtx(x, .12, z)); snowBox(w, .12, d + .1, mtx(x, .43, z)); }
    for (let i = 0; i < 9; i++) block(3.2, 1.2, .5, mtx(-15.5, -.55 - i * .28, -14.9 - i * .42));
    const g = new THREE.CylinderGeometry(7.4, 7.8, 13, 28), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 7, u.getY(i) * 2); add(g.applyMatrix4(mtx(29.6, -7.7, -2)), M);      // 旧小屋の跡 = ヘリポート
    const k = cv(256, 256), x = k.getContext('2d'); x.fillStyle = '#8d9196'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '30,30,34'},.10)`; x.fillRect(r() * 256, r() * 256, 5, 5); } x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.fillRect(88, 76, 17, 104); x.fillRect(151, 76, 17, 104); x.fillRect(88, 120, 80, 17);
    add(new THREE.CircleGeometry(7.3, 32).rotateX(-Math.PI / 2).translate(29.6, -1.17, -2), new THREE.MeshLambertMaterial({ map: tex(k) }), false); }
  for (let i = 0; i < 40; i++) part(.96, .1, 7.2, [0x8a6a4a, 0x7d5f42, 0x94724f][i % 3], mtx(-19.6 + i * 1.005, .02, -10.9));
  for (let i = 0; i <= 20; i++) { const X = -20 + i * 2; if (X > -17.5 && X < -13.5) continue; part(.09, 1.05, .09, 0x4a4d52, mtx(X, .8, -14.5)); if (i < 20 && !(X + 2 > -17.5 && X < -13.5)) { part(2, .08, .12, 0x80603f, mtx(X + 1, 1.35, -14.5)); for (const y of [.6, .85, 1.1]) part(2, .025, .025, 0x9aa0a8, mtx(X + 1, y, -14.5)); snowBox(1.95, .06, .12, mtx(X + 1, 1.42, -14.5)); } }
  // 卓・長椅子・パラソル・客
  const body = [0xd8232a, 0x1c5fb0, 0xf0a51e, 0x2d8a5c, 0x33383f, 0xe5673a, 0x7b4fa0];
  const person = (x, z, a, sit, i) => { const M = (px, py, pz, rx = 0, rz = 0) => mtx(x, 0, z, 0, a, 0).multiply(mtx(px, py, pz, rx, 0, rz)), y = sit ? -.36 : 0, c = body[(i + 7) % 7], cap = (R, l, k, m) => push(sol, new THREE.CapsuleGeometry(R, l, 3, 7), k, m);
    cap(.19, .34, c, M(0, 1.16 + y, 0, sit ? -.12 : 0)); push(sol, new THREE.SphereGeometry(.125, 8, 7), 0xe3b08c, M(0, 1.62 + y, -.03)); push(sol, new THREE.SphereGeometry(.137, 8, 5, 0, 7, 0, 1.7), body[(i * 3 + 9) % 7], M(0, 1.65 + y, .01));
    for (const s of [-1, 1]) { cap(.062, .42, c, M(s * .24, 1.12 + y, -.12, .75, s * .12)); if (sit) { cap(.085, .32, 0x23272f, M(s * .1, .52, -.22, Math.PI / 2)); cap(.07, .3, 0x23272f, M(s * .1, .27, -.45)); } else cap(.085, .62, 0x23272f, M(s * .1, .44, 0)); } };
  for (let i = 0; i < 6; i++) { const X = -9.4 + i * 5.3, Z = -11.1; part(2.6, .08, .85, 0xa67c50, mtx(X, .82, Z)); for (const s of [-1, 1]) { part(2.6, .07, .32, 0x9a7148, mtx(X, .5, Z + s * .85)); for (const e of [-1, 1]) { part(.08, .74, .6, 0x5b4630, mtx(X + e, .44, Z)); part(.07, .42, .28, 0x5b4630, mtx(X + e, .28, Z + s * .85)); } }
    if (i % 2 === 0) { rod(.035, 2.9, 0xd8d8d8, mtx(X, 1.5, Z)); for (let k = 0; k < 8; k++) push(sol, new THREE.ConeGeometry(1.75, .6, 1, 1, true, k * Math.PI / 4, Math.PI / 4), k % 2 ? 0xf4f1ea : 0xc9252c, mtx(X, 2.8, Z)); push(sol, new THREE.ConeGeometry(1.74, .59, 8, 1, false).rotateX(0), 0x8f1d22, mtx(X, 2.76, Z)); }
    if (i !== 3) for (const s of [-1, 1]) if (r() < .8) person(X + (r() - .5) * 1.4, Z + s * .85, s > 0 ? 0 : Math.PI, 1, i * 2 + s); for (let k = 0; k < 3; k++) rod(.045, .13, k ? 0xf2f2ee : 0xd89a2e, mtx(X - .8 + k * .7, .93, Z + (r() - .5) * .4)); }
  person(-14, -13.6, .3, 0, 3); person(-13.1, -13.7, -.5, 0, 0); person(18.6, -12.6, .8, 0, 5); person(4.2, -7, 2.6, 0, 1);
  // 立てかけたスキー、道標、ケルン、灯り
  for (let i = 0; i < 7; i++) for (const s of [0, .13]) part(.09, 1.75, .025, body[(i * 2 + 1) % 7], mtx(-7.2 + i * .42 + s, .95, -7.72, .13, 0, 0)); part(3.4, .08, .1, 0x5b4630, mtx(-5.9, 1.35, -7.62));
  rod(.05, 3, 0x9aa0a8, mtx(-18.6, 1.4, -14.2)); { const c = cv(512, 192), x = c.getContext('2d'); [['Matterhorn', '4478 m'], ['Zermatt', '4 h 20'], ['Schwarzsee', '1 h 45']].forEach(([a, b], i) => { x.fillStyle = '#f5c518'; x.fillRect(0, i * 64 + 3, 512, 58); x.fillStyle = '#151515'; x.font = '700 38px Arial'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(a, 22, i * 64 + 33); x.textAlign = 'right'; x.fillText(b, 490, i * 64 + 33); }); const m = add(new THREE.PlaneGeometry(1.7, .64), new THREE.MeshLambertMaterial({ map: tex(c), side: THREE.DoubleSide })); m.applyMatrix4(mtx(-18.6, 2.45, -14.3, 0, Math.PI, 0)); }
  for (const [x, y, z] of [[-11.7, 2.75, -7.75], [3.3, 2.75, -5.75], [-8.2, 2.75, -7.75], [18.8, 2.6, -5.75]]) { part(.18, .3, .18, 0x26282c, mtx(x, y, z)); out.lamps.push([x, y, z - .15]); }

  const mk = (o, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); return add(g, m); };
  const vm = new THREE.MeshLambertMaterial({ vertexColors: true }); mk(sol, vm); out.snow.push(mk(sno, vm));
  // 旗: スイスとヴァリス州 (13 の星)
  const flag = (x, z, w, h, draw) => { const c = cv(256, Math.round(256 * h / w)); draw(c.getContext('2d'), c.width, c.height); rod(.055, 8.6, 0xe6e8ea, mtx(x, 4.2, z), .075); const g = new THREE.PlaneGeometry(w, h, 12, 4).translate(w / 2 + .06, 0, 0), m = new THREE.MeshLambertMaterial({ map: tex(c), side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.ft = out.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float ft;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float a=position.x; transformed.z+=sin(a*2.6-ft*7.)*.17*a; transformed.y-=a*a*.035; }'); }; const e = add(g, m); e.position.set(x, 7.3, z); e.rotation.y = -.35; e.frustumCulled = false; };
  out.time = { value: 0 };
  function star(x, a, b, s) { x.beginPath(); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, R = i & 1 ? s * .4 : s; x.lineTo(a + Math.cos(q) * R, b + Math.sin(q) * R); } x.fill(); }
  flag(-20, -14.2, 2.3, 2.3, (x, w) => { x.fillStyle = '#d8232a'; x.fillRect(0, 0, w, w); x.fillStyle = '#fff'; x.fillRect(w * .19, w * .405, w * .62, w * .19); x.fillRect(w * .405, w * .19, w * .19, w * .62); });
  flag(20, -14.2, 2.3, 2.3, (x, w) => { for (const s of [0, 1]) { x.save(); x.beginPath(); x.rect(s * w / 2, 0, w / 2, w); x.clip(); x.fillStyle = s ? '#d8232a' : '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = s ? '#fff' : '#d8232a'; for (let i = 0; i < 4; i++) { star(x, w * .22, w * (.2 + i * .2), w * .075); star(x, w * .78, w * (.2 + i * .2), w * .075); } for (let i = 0; i < 5; i++) star(x, w * .5, w * (.12 + i * .19), w * .075); x.restore(); } });
  return out;
}
