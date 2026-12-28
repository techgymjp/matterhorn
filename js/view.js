// 描画: 地形 LOD・空・木・街・水面・スキーヤー・粒子
const V = (() => {
  const Q = matchMedia('(pointer:coarse)').matches || /[?&]lite/.test(location.search);   // スマホは軽量設定
  const C = Q ? { pr: 1.25, lod: 1.7, tree: 190, trees: 520, parts: 170, aval: 80, far: 26000, town: 1300 } : { pr: 1.75, lod: 3.1, tree: 430, trees: 3600, parts: 700, aval: 240, far: 60000, town: 3200 };
  const { clamp, lerp, ss } = W;
  const col = c => new THREE.Color(c), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const SUN = v3(.72, .5, .42).normalize(), FOG = 0xa9c3df;
  let R, scene, cam, sun, pr = Math.min(devicePixelRatio || 1, C.pr);
  const G = {};

  function init(canvas) {
    R = new THREE.WebGLRenderer({ canvas, antialias: !Q, powerPreference: 'high-performance' });
    R.setPixelRatio(pr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.22;
    scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(FOG, Q ? 5e-5 : 3.6e-5);
    cam = new THREE.PerspectiveCamera(62, 1, .4, C.far);
    scene.add(new THREE.HemisphereLight(0x9fc4f2, 0x8fa3bd, 1.75));
    sun = new THREE.DirectionalLight(0xffe2ba, 3.3); sun.position.copy(SUN).multiplyScalar(200); scene.add(sun, sun.target);
    if (!Q) {
      R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 500 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .3;
    }
    sky(); terrainMat(); props(); water(); town(); skier(); particles(); avalanche(); resize();
    addEventListener('resize', resize);
  }
  function resize() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }

  function sky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { s: { value: SUN } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position.z=gl_Position.w*.9999; }',
      fragmentShader: `varying vec3 d; uniform vec3 s; void main(){ vec3 v=normalize(d); float h=max(v.y,0.);
        vec3 c=mix(vec3(.80,.86,.93),vec3(.36,.60,.90),smoothstep(0.,.22,h)); c=mix(c,vec3(.07,.22,.55),smoothstep(.15,.9,h));
        float a=max(dot(v,s),0.); c+=vec3(1.,.72,.42)*(pow(a,6.)*.22+pow(a,60.)*.35)+vec3(1.,.95,.85)*pow(a,1800.)*4.;
        gl_FragColor=vec4(c,1.); }` });
    G.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m); G.sky.frustumCulled = false; G.sky.renderOrder = -10; scene.add(G.sky);
  }

  // ---------------- 地形 ----------------
  const N = 32; let tmat, tidx; const tiles = new Map(); let frame = 0;
  function terrainMat() {
    const n = 256, d = new Uint8Array(n * n * 4), per = (x, y, p, k) => { const w = (a) => ((a % p) + p) % p, i = Math.floor(x), j = Math.floor(y), a = ss(0, 1, x - i), b = ss(0, 1, y - j), h = (u, v) => W.hash(w(u) + k * 97, w(v) + k * 31); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4; let a = 0, b = 0;
      for (let o = 0, p = 4, w = .5; o < 5; o++, p *= 2, w *= .5) { a += w * per(x / n * p, y / n * p, p, o); b += w * per(x / n * p, y / n * p, p, o + 9); }
      d[i] = a * 255; d[i + 1] = b * 255; d[i + 2] = W.hash(x, y) * 255; d[i + 3] = 255;
    }
    const nt = new THREE.DataTexture(d, n, n); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = Q ? 1 : 4; nt.needsUpdate = true;
    tmat = new THREE.MeshLambertMaterial();
    tmat.onBeforeCompile = s => {
      s.uniforms.nt = { value: nt };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aux; varying vec2 vA; varying vec3 vL; varying vec3 vW; varying vec2 vW0;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aux; vL=vec3(position.xz, position.y+modelMatrix[3].y); vW=normal; vW0=position.xz+modelMatrix[3].xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D nt; varying vec2 vA; varying vec3 vL; varying vec3 vW; varying vec2 vW0;')
        .replace('#include <color_fragment>', `
          vec2 uv=vL.xy/64.; vec4 n1=texture2D(nt,uv), n2=texture2D(nt,uv*.125), n3=texture2D(nt,uv*4.);
          vec3 wn=normalize(vW); float dk=smoothstep(250.,1500.,length(vViewPosition)); n1=mix(n1,texture2D(nt,(mat2(.8,.6,-.6,.8)*(vW0))/900.),dk); vec2 rp=vec2(vL.x*.8+vL.y*.6,vL.z); vec4 c2=texture2D(nt,vec2(vL.x-vL.y,vL.z*1.7)/512.); vec4 c1=mix(texture2D(nt,rp/vec2(57.,43.)),texture2D(nt,rp.yx/vec2(610.,433.)+c2.rg*.35),dk);
          float st=wn.y+(n2.r-.5)*.34+(n1.g-.5)*.26+(c1.r-.5)*.2-smoothstep(3350.,3900.,vL.z)*.09*(1.-vA.x);
          float snow=smoothstep(.60,.73,st+vA.x*.6);
          float band=.5+.5*sin(vL.z*.06+c2.r*11.);
          vec3 rock=mix(vec3(.105,.095,.095),vec3(.30,.255,.215),c1.g*.75+band*.25)*(.65+c2.r*.7);
          rock=mix(rock,vec3(.34,.25,.17),smoothstep(.55,.75,c2.g)*.5);
          vec3 sn=mix(vec3(.86,.90,.96),vec3(.97,.97,.98),n1.r)*(.94+.06*n3.r);
          float nr=1.-smoothstep(20.,140.,length(vViewPosition)); vec4 n4=texture2D(nt,uv*11.);
          sn*=1.-nr*(.17*(1.-n3.g)+.10*(1.-n4.r))+.05*nr; sn=mix(sn,sn*vec3(.90,.95,1.03),smoothstep(.42,.62,n1.b*.0+n2.r*.5+n1.r*.5)*.6);
          sn+=step(.985,texture2D(nt,uv*4.).b)*nr*.25;
          float fo=vA.y*smoothstep(.38,.60,n2.g*.6+n1.r*.4); sn=mix(sn,vec3(.045,.10,.085)*(1.+n3.r),fo*.86);
          diffuseColor.rgb=mix(rock,sn,snow);`)
        .replace('#include <normal_fragment_begin>', Q ? '#include <normal_fragment_begin>' : `#include <normal_fragment_begin>
          { vec4 n4s=texture2D(nt,uv*7.); float k=mix(.95,.42*(1.-dk),snow); vec3 b=vec3(mix(c1.r,n3.g,snow)-.5+n3.g*.3-.15,(c1.g-.5)*.8*(1.-snow),mix(n1.g,n4s.g,snow)-.5+n3.r*.3-.15)*k; normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz); }`);
    };
    const ix = [], M = N + 1, id = (i, j) => j * M + i;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = id(i, j), b = a + 1, c = a + M, e = c + 1; (i + j) & 1 ? ix.push(a, c, b, b, c, e) : ix.push(a, c, e, a, e, b); }
    const ed = [[], [], [], []]; for (let i = 0; i <= N; i++) { ed[0].push(id(i, 0)); ed[1].push(id(N - i, N)); ed[2].push(id(0, N - i)); ed[3].push(id(N, i)); }
    G.edges = ed.flat(); let sk = M * M;
    for (const e of ed) { for (let i = 0; i < N; i++) ix.push(e[i], e[i + 1], sk + i, e[i + 1], sk + i + 1, sk + i); sk += M; }
    tidx = new THREE.BufferAttribute(new Uint16Array(ix), 1);
  }
  const H = new Float32Array((N + 3) * (N + 3)), K = new Float32Array((N + 3) * (N + 3));
  function build(t) {
    const st = t.size / N, M = N + 3, y0 = W.base(t.x + t.size / 2, t.z + t.size / 2);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { H[j * M + i] = W.h(t.x + (i - 1) * st, t.z + (j - 1) * st, st) - y0; K[j * M + i] = W.aux.k; }
    const nv = (N + 1) * (N + 1), tot = nv + 4 * (N + 1), p = new Float32Array(tot * 3), n = new Float32Array(tot * 3), a = new Float32Array(tot * 2);
    let lo = 1e9, hi = -1e9;
    for (let j = 0, v = 0; j <= N; j++) for (let i = 0; i <= N; i++, v++) {
      const k = (j + 1) * M + i + 1, y = H[k]; lo = Math.min(lo, y); hi = Math.max(hi, y);
      p[v * 3] = i * st - t.size / 2; p[v * 3 + 1] = y; p[v * 3 + 2] = j * st - t.size / 2;
      const nx = (H[k - 1] - H[k + 1]) / (2 * st), nz = (H[k - M] - H[k + M]) / (2 * st), l = 1 / Math.hypot(nx, 1, nz);
      n[v * 3] = nx * l; n[v * 3 + 1] = l; n[v * 3 + 2] = nz * l; a[v * 2] = K[k];
      const wx = t.x + i * st, wz = t.z + j * st, Y = y + y0; a[v * 2 + 1] = Y < 2300 && l > .5 && K[k] < .3 ? W.forest(wx, wz, Y) * (window.townBlocked && townBlocked(wx, wz) ? 0 : 1) : 0;
    }
    const drop = st * 1.2 + 1.5;
    for (let e = 0; e < G.edges.length; e++) { const s = G.edges[e], v = nv + e; for (let c = 0; c < 3; c++) { p[v * 3 + c] = p[s * 3 + c]; n[v * 3 + c] = n[s * 3 + c]; } p[v * 3 + 1] -= drop; a[v * 2] = a[s * 2]; a[v * 2 + 1] = a[s * 2 + 1]; }
    const g = new THREE.BufferGeometry(); g.setIndex(tidx);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aux', new THREE.BufferAttribute(a, 2));
    g.boundingSphere = new THREE.Sphere(v3(0, (lo + hi) / 2, 0), Math.hypot(t.size * .71, (hi - lo) / 2 + drop));
    const m = new THREE.Mesh(g, tmat); m.position.set(t.x + t.size / 2, y0, t.z + t.size / 2); m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = !Q; m.visible = false;
    t.mesh = m; scene.add(m);
  }
  const node = (x, z, size) => { const k = size + ':' + x + ':' + z; let t = tiles.get(k); if (!t) tiles.set(k, t = { x, z, size, mesh: null, used: 0 }); t.used = frame; return t; };
  let want = [];
  function walk(t, px, py, pz) {
    const h = t.size / 2, dx = Math.max(Math.abs(px - t.x - h) - h, 0), dz = Math.max(Math.abs(pz - t.z - h) - h, 0), dy = t.mesh ? Math.max(0, Math.abs(py - t.mesh.position.y) - t.size) : 0;
    const d = Math.hypot(dx, dy, dz);
    if (t.size > 64 && d < t.size * C.lod * (t.size > 1500 ? 1.5 : 1) * .55) {
      const ch = [node(t.x, t.z, h), node(t.x + h, t.z, h), node(t.x, t.z + h, h), node(t.x + h, t.z + h, h)]; let ok = true;
      for (const c of ch) if (!c.mesh) { ok = false; want.push([d / t.size, c]); }
      if (ok) { for (const c of ch) walk(c, px, py, pz); return; }
    }
    if (t.mesh) t.mesh.visible = true; else want.push([0, t]);
  }
  function terrain(p, budget) {     // budget[ms] ぶんだけタイルを作る。未完成数を返す
    frame++; want = [];
    for (const t of tiles.values()) if (t.mesh) t.mesh.visible = false;
    walk(node(-29768, -35268, 65536), p.x, p.y, p.z);
    want.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now(); let i = 0;
    for (; i < want.length && performance.now() - t0 < budget; i++) build(want[i][1]);
    if (frame % 60 === 0) for (const [k, t] of tiles) if (frame - t.used > 240) { if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.dispose(); } tiles.delete(k); }
    return want.length - i;
  }

  // ---------------- 部品をまとめる小道具 ----------------
  function merge(list) {            // [geometry, color, matrix?] → 頂点色つき 1 ジオメトリ
    const p = [], n = [], c = [];
    for (const [g0, cl, m] of list) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); const k = col(cl); const a = g.attributes.position.array; for (let i = 0; i < a.length; i++) { p.push(a[i]); n.push(g.attributes.normal.array[i]); } for (let i = 0; i < a.length / 3; i++) c.push(k.r, k.g, k.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
  }
  const mt = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(1, 1, 1));
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
  const D = new THREE.Object3D();

  // ---------------- 木・岩・旗門・ジャンプ台・建造物 ----------------
  const lastObj = v3(1e9, 0, 0);
  function props() {
    const vc = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); G.vc = vc;
    const S = Q ? 5 : 7, green = 0x1d3f33, tr = [[cyl(.14, .2, 1.4, 5), 0x4a3526, mt(0, .7, 0)]];
    [[1.75, 2.9, 2.2], [1.35, 2.5, 3.9], [.9, 2.2, 5.5]].forEach(([r, h, y], i) => { tr.push([new THREE.ConeGeometry(r, h, S), green, mt(0, y, 0, 0, i)]); tr.push([new THREE.ConeGeometry(r * .72, h * .62, S), 0xe8f0f8, mt(0, y + h * .215, 0, 0, i + .3)]); });
    G.tree = new THREE.InstancedMesh(merge(tr), vc, C.trees); G.tree.castShadow = !Q; G.tree.frustumCulled = false;
    const rg = new THREE.IcosahedronGeometry(1, 1), a = rg.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = .72 + .5 * W.hash(Math.round(x * 9), Math.round(y * 9 + z * 40)); a.setXYZ(i, x * k, y * k * 1.15, z * k); } rg.computeVertexNormals();
    const rc = []; for (let i = 0; i < a.count; i++) { const c = col(rg.attributes.normal.getY(i) > .62 ? 0xeef3f9 : [0x4c4643, 0x5d534c, 0x3e3a3a][(i / 3 | 0) % 3]); rc.push(c.r, c.g, c.b); } rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
    G.rock = new THREE.InstancedMesh(rg, vc, 900); G.rock.castShadow = !Q; G.rock.frustumCulled = false; scene.add(G.tree, G.rock);

    // 旗門
    const gates = G.gates = []; for (let s = 90, i = 0; s < W.FIN - 60; s += 62, i++) { if (W.waters.some(w => !w.lake && Math.abs(w.s - s) < w.a + 5) || W.cliffs.some(c => s > c[0] - 6 && s < c[0] + 14)) continue; gates.push({ s, off: W.line(s), hw: s > W.TOWN ? 3.6 : 4.6, i }); }
    const fg = t => merge([[cyl(.035, .045, 2.1, 5), 0x222831, mt(0, 1.05, 0)], [box(.62, .52, .03), t, mt(.34, 1.72, 0)]]);
    [0xe11d2e, 0x1656c9].forEach((c, k) => {
      const l = gates.filter(g => g.i % 2 === k), m = new THREE.InstancedMesh(fg(c), vc, l.length * 2); m.frustumCulled = false; let n = 0;
      for (const g of l) for (const e of [-1, 1]) { const p = W.pos(g.s, g.off + e * g.hw); let y = W.ground(p.x, p.z); if (W.aux.w) y = W.level(W.aux.w, W.aux.off); D.position.set(p.x, y - .1, p.z); D.rotation.set(0, Math.atan2(-p.tx, -p.tz) + (e < 0 ? Math.PI : 0), 0); D.scale.setScalar(1.15); D.updateMatrix(); m.setMatrixAt(n++, D.matrix); }
      scene.add(m);
    });
    // ジャンプ台
    const rm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    for (const r of W.ramps) {
      const p = [], c = [], ix = [], nl = 13, nw = 4, o = W.pos(r.s, r.off), oy = W.h(o.x, o.z), blue = col(0x2f7fe0), wh = col(0xf4f8ff), red = col(0xe11d2e);
      for (let i = 0; i <= nl; i++) for (let j = 0; j <= nw; j++) {
        const s = r.s - r.l + r.l * i / nl, of = r.off + (j / nw * 2 - 1) * r.w, q = W.pos(s, of), y = W.h(q.x, q.z) + r.h * Math.pow(i / nl, 1.7);
        p.push(q.x - o.x, y - oy + .03, q.z - o.z); const k = i >= nl - 1 ? red : j === 0 || j === nw ? blue : wh; c.push(k.r, k.g, k.b);
      }
      const M = nw + 1; for (let i = 0; i < nl; i++) for (let j = 0; j < nw; j++) { const a = i * M + j; ix.push(a, a + 1, a + M, a + 1, a + M + 1, a + M); }
      const side = (l) => { for (let i = 0; i < l.length; i++) { const b = l[i] * 3; p.push(p[b], p[b + 1] - 5, p[b + 2]); c.push(.62, .74, .9); if (i) { const v = p.length / 3; ix.push(l[i - 1], l[i], v - 1, l[i - 1], v - 1, v - 2); } } };
      const rng = [...Array(nl + 1).keys()]; side(rng.map(i => i * M)); side(rng.map(i => i * M + nw)); side([0, 1, 2, 3, 4].map(j => nl * M + j));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
      const m = new THREE.Mesh(g, rm); m.position.set(o.x, oy, o.z); m.receiveShadow = m.castShadow = !Q; scene.add(m);
    }
    // 山頂の十字架 / ヘルンリヒュッテ / 湖畔の礼拝堂 / ゴール
    const place = (g, s, off, turn = 0, y = 0) => { const p = W.pos(s, off), m = new THREE.Mesh(g, vc); m.position.set(p.x, W.h(p.x, p.z) + y, p.z); m.rotation.y = Math.atan2(p.tx, p.tz) + turn; m.castShadow = !Q; scene.add(m); return m; };
    place(merge([[box(.16, 3.4, .16), 0x2b2f36, mt(0, 1.7, 0)], [box(1.5, .16, .16), 0x2b2f36, mt(0, 2.6, 0)]]), 1, 7);
    const roof = (w, h, d, c, m) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); return [new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, m]; };
    const win = []; for (let f = 0; f < 3; f++) for (let i = 0; i < 9; i++) for (const e of [-1, 1]) win.push([box(1, 1.1, .1), 0xffc66b, mt(-12 + i * 3, 2 + f * 3, e * 5.05)], [box(.5, 1.2, .14), 0xb3202c, mt(-12.8 + i * 3, 2 + f * 3, e * 5.05)]);
    place(merge([[box(28, 14, 10), 0x8b8178, mt(0, 3, 0)], roof(11.6, 3.6, 30, 0xeef3f9, mt(0, 10, 0, 0, Math.PI / 2)), ...win, [box(.12, 7, .12), 0x333, mt(17, 3.5, 0)], [box(2.4, 2.4, .06), 0xe11d2e, mt(18.3, 5.6, 0)], [box(1.4, .44, .1), 0xffffff, mt(18.3, 5.6, 0)], [box(.44, 1.4, .1), 0xffffff, mt(18.3, 5.6, 0)]]), 1650, 40, Math.PI / 2);
    place(merge([[box(6, 7, 10), 0xe9e2d3, mt(0, 1, 0)], roof(7.4, 4, 11, 0xf3f7fb, mt(0, 4.5, 0)), [box(1.8, 5, 1.8), 0xe9e2d3, mt(0, 7.5, -3.6)], [new THREE.ConeGeometry(1.7, 3.4, 4), 0x5a4a40, mt(0, 11.6, -3.6, 0, .785)], [box(1.3, 2.6, .1), 0x5b3a24, mt(0, 3.3, -5.05)]]), 4330, 50, Math.PI / 2);
    const f = W.pos(W.FIN, 0), arch = new THREE.Group(), hw = 6.4;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#d8232a'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#fff'; x.font = '900 92px Archivo, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ZERMATT', 512, 70); for (const a of [100, 924]) { x.fillRect(a - 34, 53, 68, 22); x.fillRect(a - 11, 30, 22, 68); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const ban = new THREE.Mesh(box(hw * 2, 1.7, .5), new THREE.MeshLambertMaterial({ map: tx })); ban.position.y = 6.4;
    arch.add(ban, new THREE.Mesh(merge([[box(.8, 7.2, .8), 0xd8232a, mt(-hw, 3.2, 0)], [box(.8, 7.2, .8), 0xd8232a, mt(hw, 3.2, 0)]]), vc)); arch.position.set(f.x, W.h(f.x, f.z), f.z); arch.rotation.y = Math.atan2(-f.tx, -f.tz); scene.add(arch);
    // 観客
    const cr = merge([[cyl(.2, .26, .95, 6), 0xffffff, mt(0, 1.0, 0)], [box(.32, .6, .24), 0x222a38, mt(0, .3, 0)], [new THREE.SphereGeometry(.17, 6, 5), 0xf0c8a4, mt(0, 1.62, 0)]]);
    G.crowd = new THREE.InstancedMesh(cr, new THREE.MeshLambertMaterial({ vertexColors: true }), Q ? 50 : 120); G.crowd.frustumCulled = false; G.crowdP = [];
    const cc = [0xe11d2e, 0x1656c9, 0xf6b21b, 0x26935a, 0xffffff, 0xf06a2a];
    for (let i = 0; i < G.crowd.count; i++) { const e = i % 2 ? 1 : -1, s = W.FIN - 90 + W.hash(i, 1) * 110, p = W.pos(s, e * (6.5 + W.hash(i, 2) * 1)); G.crowdP.push([p.x, W.h(p.x, p.z), p.z, Math.atan2(-p.tz * -e, p.tx * -e), W.hash(i, 4) * 6]); G.crowd.setColorAt(i, col(cc[i % 6])); }
    scene.add(G.crowd);
  }
  function objects(p) {             // 近くの木と岩だけをインスタンスに詰める
    if (Math.hypot(p.x - lastObj.x, p.z - lastObj.z) < 34) return; lastObj.set(p.x, 0, p.z);
    const c = W.OC, r = Math.ceil(C.tree / c), a = Math.floor(p.x / c), b = Math.floor(p.z / c); let t = 0, k = 0;
    for (let q = 0; q <= r; q++) for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j += Math.abs(i) === q ? 1 : 2 * q || 1) for (const o of W.objs(a + i, b + j)) {
      D.position.set(o.x, o.y - (o.t ? .3 : o.sz * .25), o.z); D.rotation.set(0, o.a, 0); D.scale.setScalar(o.sz); D.updateMatrix();
      if (o.t) { if (t < C.trees) G.tree.setMatrixAt(t++, D.matrix); } else if (k < 900) G.rock.setMatrixAt(k++, D.matrix);
    }
    G.tree.count = t; G.rock.count = k; G.tree.instanceMatrix.needsUpdate = G.rock.instanceMatrix.needsUpdate = true;
  }

  // ---------------- 水面 ----------------
  function water() {
    G.wt = { value: 0 };
    const m = G.wm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: G.wt, s: { value: SUN } },
      vertexShader: 'varying vec3 p; varying float d; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; vec4 v=viewMatrix*vec4(p,1.); d=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `precision highp float; varying vec3 p; varying float d; uniform float t; uniform vec3 s; void main(){ vec2 q=mod(p.xz,628.3185);
        float a=sin(q.x*1.3+t*1.7)+sin(q.y*1.7-t*1.3)+sin((q.x+q.y)*.8+t), b=cos(q.x*1.1-t*1.2)+cos(q.y*1.5+t*1.6);
        vec3 n=normalize(vec3(a*.05,1.,b*.06)), v=normalize(cameraPosition-p); float f=pow(1.-max(dot(n,v),0.),3.);
        vec3 c=mix(vec3(.02,.30,.38),vec3(.52,.74,.93),clamp(f+.12,0.,1.)); c+=vec3(1.,.9,.7)*pow(max(dot(reflect(-v,n),s),0.),90.)*1.4; c+=smoothstep(1.7,2.6,a+b)*.12;
        c=mix(c,vec3(.42,.56,.73),1.-exp(-d*d*1.3e-9)); gl_FragColor=vec4(pow(c,vec3(.4545)),1.); }` });
    for (const w of W.waters) {
      const o = W.pos(w.s, 0), g = new THREE.Group();
      if (w.lake) { const c = new THREE.Mesh(new THREE.CircleGeometry(1.06, 48).rotateX(-Math.PI / 2), m); c.scale.set(w.b, 1, w.a); c.rotation.y = Math.atan2(o.tx, o.tz); c.position.set(o.x, w.y, o.z); scene.add(c); continue; }
      const p = [], ix = []; let n = 0; for (let f = -66; f <= 66; f += 6, n++) for (const e of [-1, 1]) { const q = W.pos(w.s + e * w.a * 1.08, f); p.push(q.x - o.x, W.level(w, f) - w.y, q.z - o.z); }
      for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); const s = new THREE.Mesh(b, m); s.position.set(o.x, w.y, o.z); scene.add(s);
    }
  }
  function ribbon(lines, w, lift, mat, skip) {
    const p = [], ix = [], o = G.townO;
    for (const l of lines) {
      const pts = []; for (let i = 0; i < l.length - 2; i += 2) { const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]), n = Math.max(1, Math.round(L / 6)); for (let k = 0; k < n; k++) pts.push([lerp(l[i], l[i + 2], k / n), lerp(l[i + 1], l[i + 3], k / n)]); } pts.push([l[l.length - 2], l[l.length - 1]]);
      const v0 = p.length / 3;
      pts.forEach((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2;
        for (const e of [-1, 0, 1]) { const x = c[0] + nx * e, z = c[1] + nz * e; p.push(x - o.x, W.h(x, z) + lift - o.y, z - o.z); }
        if (i && !(skip && W.near(c[0], c[1]) && W.q.d < 9)) { const q = v0 + i * 3; for (const k of [0, 1]) ix.push(q - 3 + k, q - 2 + k, q + k, q - 2 + k, q + 1 + k, q + k); } });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); G.town.add(m); return m;
  }

  // ---------------- ツェルマット (実在の建物配置) ----------------
  const bg = new Map(), BC = 32;
  function townData() {             // 当たり判定用。地形より先に呼ぶ
    const b = W.T.town.b; window.TB = [];
    const add = o => { TB.push(o); const r = Math.hypot(o.w, o.d) / 2 + 8; for (let i = Math.floor((o.x - r) / BC); i <= (o.x + r) / BC; i++) for (let j = Math.floor((o.z - r) / BC); j <= (o.z + r) / BC; j++) { const k = i * 10007 + j; bg.has(k) ? bg.get(k).push(o) : bg.set(k, [o]); } };
    for (let i = 0; i < b.length; i += 7) add({ x: b[i], z: b[i + 1], w: b[i + 2], d: b[i + 3], a: b[i + 4], h: b[i + 5], t: b[i + 6], c: Math.cos(b[i + 4]), s: Math.sin(b[i + 4]) });
    const [cx, cz] = W.T.town.church; add({ x: cx, z: cz, w: 40, d: 17, a: .15, h: 14, t: 2, c: Math.cos(.15), s: Math.sin(.15) });
    window.townHit = (x, z, m) => { const l = bg.get(Math.floor(x / BC) * 10007 + Math.floor(z / BC)); if (l) for (const o of l) { const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c + dz * o.s) < o.w / 2 + m && Math.abs(-dx * o.s + dz * o.c) < o.d / 2 + m) return o; } return null; };
    window.townBlocked = (x, z) => townHit(x, z, 5);
  }
  function facade(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = Math.random;
    if (kind) { x.fillStyle = '#efe6d6'; x.fillRect(0, 0, 256, 256); } else { x.fillStyle = '#8a5a38'; x.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 11) { x.fillStyle = `rgba(${r() < .5 ? '30,14,4' : '190,130,80'},${.1 + r() * .2})`; x.fillRect(0, y, 256, 10); x.fillStyle = 'rgba(25,10,2,.55)'; x.fillRect(0, y, 256, 1.6); } }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const a = i * 128 + 36, b = j * 128 + 28, lit = (i + j) % 2; x.fillStyle = kind ? '#7b4a2b' : '#f3ead9'; x.fillRect(a - 5, b - 5, 66, 74);
      x.fillStyle = lit ? '#ffcf7d' : '#2c4358'; x.fillRect(a, b, 56, 64); x.fillStyle = kind ? '#7b4a2b' : '#f3ead9'; x.fillRect(a + 26, b, 4, 64); x.fillRect(a, b + 22, 56, 4);
      x.fillStyle = kind ? '#8d5b36' : '#a32a2a'; x.fillRect(a - 25, b - 3, 19, 70); x.fillRect(a + 62, b - 3, 19, 70);
      x.fillStyle = '#5a3a22'; x.fillRect(i * 128, j * 128 + 108, 128, 16); x.fillStyle = '#f4f8fc'; x.fillRect(i * 128, j * 128 + 104, 128, 6);
      for (let k = 0; k < 8; k++) { x.fillStyle = 'rgba(20,8,2,.5)'; x.fillRect(i * 128 + k * 16, j * 128 + 110, 3, 14); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q ? 1 : 8; return t;
  }
  function town() {
    const f = W.pos(W.FIN, 0), O = G.townO = v3(f.x, W.P(W.FIN), f.z); G.town = new THREE.Group(); G.town.position.copy(O); G.town.visible = false; scene.add(G.town);
    const w = [0, 1].map(() => ({ p: [], n: [], u: [], c: [] })), r = { p: [], n: [], c: [] };
    const quad = (o, a, b, c, d, uv, cl) => { const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), l = Math.hypot(nx, ny, nz) || 1; for (const [v, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { o.p.push(...v); o.n.push(nx / l, ny / l, nz / l); if (uv) o.u.push(...uv[i]); o.c.push(...cl); } };
    const snow = [.93, .96, 1], wood = [.13, .07, .04];
    TB.forEach((b, bi) => {
      if (b.t === 2) return;
      const loc = (u, v, y) => [b.x + u * b.c - v * b.s - O.x, y - O.y, b.z + u * b.s + v * b.c - O.z];
      let lo = 1e9, hi = -1e9; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = loc(i * b.w / 2, j * b.d / 2, 0), y = W.h(q[0] + O.x, q[2] + O.z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      b.top = hi + b.h; const y0 = lo - 1, y1 = (lo + hi) / 2 + b.h, rh = Math.min(b.d * .27, 5.5), a = b.w / 2, d = b.d / 2, o = w[b.t], k = .62 + W.hash(bi, 5) * .55, cl = b.t ? [k * .3 + .72, k * .3 + .70, k * .28 + .66] : [k, k * (.85 + W.hash(bi, 6) * .2), k * .85];
      const wall = (p, q, L) => { const n = Math.max(1, Math.round(L / 3.4)) / 2, t = (y1 - hi) / 6; quad(o, loc(...q, y0), loc(...p, y0), loc(...p, y1), loc(...q, y1), [[0, -(hi - y0) / 6], [n, -(hi - y0) / 6], [n, t], [0, t]], cl); };
      wall([-a, -d], [a, -d], b.w); wall([a, -d], [a, d], b.d); wall([a, d], [-a, d], b.w); wall([-a, d], [-a, -d], b.d);
      for (const e of [-1, 1]) { const A = loc(e * a, -e * d, y1), B = loc(e * a, e * d, y1), T = loc(e * a, 0, y1 + rh); quad(o, B, A, T, T, [[0, .02], [.3, .02], [.15, .2], [.15, .2]], cl.map(v => v * .8)); }
      const ea = a + .9, ed = d + 1.1, ey = y1 - rh * 1.1 / d, th = .55;     // 軒の出た切妻屋根 + 積雪
      for (const e of [-1, 1]) {
        const p = [loc(-ea * e, ed * e, ey), loc(ea * e, ed * e, ey), loc(ea * e, 0, y1 + rh), loc(-ea * e, 0, y1 + rh)], up = p.map(q => [q[0], q[1] + th, q[2]]);
        quad(r, up[0], up[1], up[2], up[3], 0, snow); quad(r, p[3], p[2], p[1], p[0], 0, wood); quad(r, p[0], p[1], up[1], up[0], 0, [.75, .83, .93]);
        quad(r, p[1], p[2], up[2], up[1], 0, [.8, .87, .95]); quad(r, p[3], p[0], up[0], up[3], 0, [.8, .87, .95]);
      }
      if (b.w > 9 && W.hash(bi, 8) < .7) { const u = a * .4, y = y1 + rh * .4, S = .5; for (const [p, q] of [[[-S, -S], [S, -S]], [[S, -S], [S, S]], [[S, S], [-S, S]], [[-S, S], [-S, -S]]]) quad(r, loc(u + q[0], d * .3 + q[1], y), loc(u + p[0], d * .3 + p[1], y), loc(u + p[0], d * .3 + p[1], y + 3), loc(u + q[0], d * .3 + q[1], y + 3), 0, [.35, .3, .28]); }
    });
    const mk = (o, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); if (o.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = !Q; G.town.add(e); };
    [0, 1].forEach(i => mk(w[i], new THREE.MeshLambertMaterial({ map: facade(i), vertexColors: true, side: THREE.DoubleSide }))); mk(r, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    // 聖マウリティウス教会
    const [cx, cz] = W.T.town.church, st = 0xe7dfd0, dk = 0x3c4a44, y = W.h(cx, cz), s = new THREE.Shape(); s.moveTo(-9, 0); s.lineTo(0, 8); s.lineTo(9, 0);
    const wn = []; for (let i = 0; i < 6; i++) for (const e of [-1, 1]) wn.push([box(1.5, 5, .2), 0x35506b, mt(-10 + i * 5, 6, e * 8.05)]);
    const ck = []; for (const [a, b, q] of [[0, 4.05, 0], [0, -4.05, 0], [4.05, 0, 1.571], [-4.05, 0, 1.571]]) ck.push([box(3, 3, .2), 0xf8f4e6, mt(-19 + a, 25, b, 0, q)], [box(.25, 1.4, .3), 0x111111, mt(-19 + a, 25.5, b, 0, q)], [box(1.6, 3, .25), 0x2b2b2b, mt(-19 + a, 20, b, 0, q)]);
    const ch = new THREE.Mesh(merge([[box(34, 14, 16), st, mt(2, 5, 0)], [new THREE.ExtrudeGeometry(s, { depth: 36, bevelEnabled: false }).translate(0, 0, -18), 0xeef3f9, mt(2, 12, 0, 0, Math.PI / 2)], [box(8, 32, 8), st, mt(-19, 13, 0)], [new THREE.ConeGeometry(6.4, 7, 4), dk, mt(-19, 32, 0, 0, Math.PI / 4)], [new THREE.ConeGeometry(2.6, 15, 8), dk, mt(-19, 41, 0)], [box(.2, 2.6, .2), 0xd9b64a, mt(-19, 49.5, 0)], [box(1.3, .2, .2), 0xd9b64a, mt(-19, 49.8, 0)], ...wn, ...ck]), G.vc);
    ch.position.set(cx - O.x, y - O.y, cz - O.z); ch.rotation.y = -.15; ch.castShadow = !Q; G.town.add(ch);
    ribbon(W.T.town.roads, 5, .22, new THREE.MeshLambertMaterial({ color: 0xaab4c2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }), true);
    ribbon(W.T.town.rivers, 11, .5, G.wm);
    // 街灯と旗飾り
    const lp = [[cyl(.05, .07, 4.2, 5), 0x20262e, mt(0, 2.1, 0)], [box(.42, .5, .42), 0xffd28a, mt(0, 4.3, 0)], [new THREE.ConeGeometry(.45, .35, 4), 0x20262e, mt(0, 4.75, 0, 0, .785)]], ln = [];
    for (let q = W.TOWN + 40, i = 0; q < W.LEN - 20; q += 24, i++) for (const e of [-1, 1]) { const p = W.pos(q, e * 6.3); if (!townHit(p.x, p.z, .2)) ln.push([p.x, W.h(p.x, p.z), p.z]); }
    const lm = new THREE.InstancedMesh(merge(lp), G.vc, ln.length); lm.frustumCulled = false; ln.forEach((p, i) => { D.position.set(p[0] - O.x, p[1] - O.y, p[2] - O.z); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); lm.setMatrixAt(i, D.matrix); }); G.town.add(lm);
    const bp = [], bc = [], cs = [[.85, .06, .08], [1, 1, 1], [.05, .25, .7], [.95, .65, .05]];
    for (let q = W.TOWN + 60, j = 0; q < W.FIN - 20; q += 46, j++) for (let i = 0; i < 15; i++) { const g = u => { const p = W.pos(q, -6.3 + 12.6 * u); return [p.x - O.x, W.P(q) + 5.6 - Math.sin(u * Math.PI) * 1 - O.y, p.z - O.z]; }, a = g(i / 15), b = g((i + .75) / 15), c = g((i + .37) / 15); c[1] -= .75; bp.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) bc.push(...cs[(i + j) % 4]); }
    const bgm = new THREE.BufferGeometry(); bgm.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bgm.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); G.town.add(new THREE.Mesh(bgm, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  // ---------------- スキーヤー ----------------
  function skier() {
    const S = G.sk = new THREE.Group(), L = c => new THREE.MeshLambertMaterial({ color: c }), red = L(0xe01b2c), dark = L(0x18202c), wh = L(0xf6f7f9), yel = L(0xffc21a), skin = L(0xe9b48d), gog = new THREE.MeshPhongMaterial({ color: 0xff8a1f, shininess: 120, specular: 0xffffff }), pole = L(0xc9d2dc);
    const cap = (r, l, m) => { const e = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 3, Q ? 7 : 12), m); e.castShadow = !Q; return e; }, add = (p, m, x, y, z) => { m.position.set(x, y, z); p.add(m); return m; };
    const J = G.J = {}; S.rotation.order = 'YXZ';
    J.body = new THREE.Group(); S.add(J.body); J.hip = new THREE.Group(); J.body.add(J.hip);
    J.legs = [-1, 1].map(e => {
      const g = new THREE.Group(); J.body.add(g); const sk = new THREE.Group(); g.add(sk);
      const b = new THREE.Mesh(box(.1, .035, 1.35), e < 0 ? yel : yel); b.castShadow = !Q; sk.add(b); const t = new THREE.Mesh(box(.1, .03, .36), red); t.position.set(0, .07, -.83); t.rotation.x = .42; sk.add(t); const t2 = new THREE.Mesh(box(.1, .036, .3), dark); t2.position.set(0, .002, .45); sk.add(t2);
      add(sk, new THREE.Mesh(box(.13, .24, .3), wh), 0, .15, .02); const sh = cap(.085, .3, dark), th = cap(.11, .3, dark); g.add(sh, th); return { g, sk, sh, th, e };
    });
    J.torso = new THREE.Group(); J.hip.add(J.torso); const t = add(J.torso, cap(.19, .34, red), 0, .3, 0); t.scale.set(1.15, 1, .85);
    add(J.torso, new THREE.Mesh(box(.3, .1, .02), wh), 0, .42, .165); add(J.torso, new THREE.Mesh(box(.09, .3, .021), wh), 0, .42, .166);
    J.head = new THREE.Group(); J.head.position.set(0, .72, -.02); J.torso.add(J.head); const hm = add(J.head, new THREE.Mesh(new THREE.SphereGeometry(.165, 16, 12), wh), 0, .06, 0); hm.castShadow = !Q; add(J.head, new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), skin), 0, 0, -.045); const gg = add(J.head, new THREE.Mesh(new THREE.SphereGeometry(.135, 12, 8, 0, 6.3, 1.1, .75), gog), 0, .02, -.055); gg.scale.set(1.08, 1, 1); add(J.head, new THREE.Mesh(box(.03, .05, .34), red), 0, .2, .02);
    J.arms = [-1, 1].map(e => { const g = new THREE.Group(); g.position.set(e * .25, .5, 0); J.torso.add(g); add(g, cap(.065, .22, red), 0, -.14, 0); const f = new THREE.Group(); f.position.set(0, -.3, 0); g.add(f); add(f, cap(.058, .2, red), 0, -.12, 0); add(f, new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), dark), 0, -.27, 0); const p = new THREE.Group(); p.position.set(0, -.27, 0); f.add(p); add(p, new THREE.Mesh(cyl(.011, .009, 1.05, 5), pole), 0, -.45, 0); add(p, new THREE.Mesh(cyl(.05, .05, .015, 8), dark), 0, -.88, 0); return { g, f, p, e }; });
    S.scale.setScalar(1.12); scene.add(S);
    G.blob = new THREE.Mesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x24405f, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); scene.add(G.blob);
    // シュプール
    const n = G.tn = Q ? 110 : 260; G.tp = new Float32Array(n * 12); G.ta = new Float32Array(n * 4); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(G.tp, 3)); g.setAttribute('al', new THREE.BufferAttribute(G.ta, 1));
    const ix = []; for (let i = 0; i < n - 1; i++) for (const k of [0, 2]) { const a = i * 4 + k; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } g.setIndex(ix);
    G.track = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute float al; varying float a; void main(){a=al; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a; void main(){gl_FragColor=vec4(.55,.66,.82,a*.55);}' })); G.track.frustumCulled = false; scene.add(G.track);
  }
  const up = v3(0, 1, 0), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), smooth = { c: .35, l: 0, a: 0 };
  function limb(m, a, b) { m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); }
  function pose(P, dt) {
    const S = G.sk, J = G.J, k = 1 - Math.exp(-dt * 11), air = !P.ground;
    smooth.c += ((P.tuck && !air ? .52 : P.charge > 0 ? .3 + P.charge * .3 : air && P.airT > .2 ? .34 : .17) + clamp(P.squash, 0, .3) - smooth.c) * k; smooth.l += (P.lean - smooth.l) * k; smooth.a += ((air && P.airT > .25 ? 1 : 0) - smooth.a) * k;
    const n = P.n, f = P.face; m4.lookAt(v3(0, 0, 0), f, n); q1.setFromRotationMatrix(m4); S.quaternion.slerp(q1, air ? 1 : 1 - Math.exp(-dt * 22));
    S.position.copy(P.pos); J.body.rotation.set(0, 0, 0); J.body.position.set(0, .03, 0);
    if (air || P.flip) { J.body.position.y = .75; J.body.rotation.x = -P.flip; }
    if (P.dead) { J.body.position.y = .6; J.body.rotation.set(P.tumble * 1.3, P.tumble * .4, P.tumble * .7); }
    const oy = air || P.dead || P.flip ? -.72 : 0, c = smooth.c, ln = smooth.l, hy = .92 - c * .75;
    J.hip.position.set(-ln * .34, hy + oy, .1 + c * .3); J.hip.rotation.set(0, 0, 0); J.torso.rotation.set(-.35 - c * 1.35 + smooth.a * .15, -ln * .25, ln * .22);
    J.head.rotation.x = .3 + c * 1.1;
    for (const l of J.legs) {
      const wd = P.brake && !air ? .3 : .13 + smooth.a * .05, ft = v3(l.e * wd + ln * .3, .1 + oy + (l.e * ln > 0 ? 0 : Math.abs(ln) * .1), l.e * ln * .1); l.sk.position.set(ft.x, ft.y - .08, ft.z); l.sk.rotation.set(P.dead ? l.e * .7 : 0, P.brake && !air ? l.e * .38 : P.dead ? l.e : smooth.a * l.e * -.06, ln * .62);
      const h = v3(l.e * .11 - ln * .34, hy + oy, .1 + c * .3), a = v3(ft.x, ft.y + .14, ft.z), kn = a.clone().add(h).multiplyScalar(.5); kn.z -= .1 + c * .42; kn.x += l.e * .03 - ln * .06; limb(l.sh, a, kn); limb(l.th, kn, h);
    }
    for (const a of J.arms) { const tk = P.tuck && !air; a.g.rotation.set(tk ? 1.5 : .75 - c * .3 + smooth.a * .2, 0, a.e * (tk ? .05 : .45 + smooth.a * .9 + Math.abs(ln) * .3)); a.f.rotation.set(tk ? .9 : .7, 0, 0); a.p.rotation.x = tk ? -3.6 : -2.1 + c * .4; }
    if (P.dead) for (const a of J.arms) a.g.rotation.set(Math.sin(P.tumble + a.e) * 2, 0, a.e * 1.8);
  }
  let ti = 0;
  function trackPush(P, on) {
    const n = P.n, f = P.face, r = v3().crossVectors(f, n).normalize(); ti++;
    if (ti >= G.tn) { G.tp.copyWithin(0, 12); G.ta.copyWithin(0, 4); ti = G.tn - 1; }
    for (let i = 0; i < 4; i++) { const o = [-.22, -.09, .09, .22][i], b = (ti * 4 + i) * 3; G.tp[b] = P.pos.x + r.x * o; G.tp[b + 1] = P.pos.y + r.y * o + .05; G.tp[b + 2] = P.pos.z + r.z * o; G.ta[ti * 4 + i] = on ? 1 : 0; }
    G.track.geometry.setDrawRange(0, ti * 12); G.track.geometry.attributes.position.needsUpdate = G.track.geometry.attributes.al.needsUpdate = true;
  }

  // ---------------- 粒子 ----------------
  function puff() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function cloud(n, cap) {
    const g = new THREE.BufferGeometry(), o = { n, p: new Float32Array(n * 3), v: new Float32Array(n * 3), s: new Float32Array(n), c: new Float32Array(n * 4), l: new Float32Array(n), m: new Float32Array(n), i: 0 };
    g.setAttribute('position', new THREE.BufferAttribute(o.p, 3)); g.setAttribute('sz', new THREE.BufferAttribute(o.s, 1)); g.setAttribute('cl', new THREE.BufferAttribute(o.c, 4));
    o.u = { t: { value: G.puff || (G.puff = puff()) }, k: { value: 600 } };
    o.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: o.u, vertexShader: `attribute float sz; attribute vec4 cl; varying vec4 c; uniform float k; void main(){ c=cl; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=sz<=0.?0.:min(sz*k/max(-v.z,.5),${cap}.); }`, fragmentShader: 'uniform sampler2D t; varying vec4 c; void main(){ vec4 q=texture2D(t,gl_PointCoord); gl_FragColor=vec4(c.rgb,c.a*q.a); }' }));
    o.mesh.frustumCulled = false; o.mesh.renderOrder = 5; scene.add(o.mesh); return o;
  }
  const RGB = { snow: [.95, .97, 1], water: [.72, .9, 1] };
  function particles() { G.ps = cloud(C.parts, Q ? 90 : 260); }
  function emit(x, y, z, vx, vy, vz, size, life, c = RGB.snow, a = .75) { const o = G.ps, i = o.i = (o.i + 1) % o.n, j = i * 3; o.p[j] = x; o.p[j + 1] = y; o.p[j + 2] = z; o.v[j] = vx; o.v[j + 1] = vy; o.v[j + 2] = vz; o.s[i] = size; o.l[i] = o.m[i] = life; o.c[i * 4] = c[0]; o.c[i * 4 + 1] = c[1]; o.c[i * 4 + 2] = c[2]; o.c[i * 4 + 3] = a; }
  function burst(p, n, sp, up_, size, life, c, vel) { n = Q ? Math.ceil(n * .4) : n; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * sp; emit(p.x, p.y + .15, p.z, Math.cos(a) * r + (vel ? vel.x * .4 : 0), Math.random() * up_ + (vel ? vel.y * .3 : 0), Math.sin(a) * r + (vel ? vel.z * .4 : 0), size * (.5 + Math.random()), life * (.5 + Math.random() * .7), c); } }
  function confetti(p) { const cs = [[.9, .1, .15], [1, .8, .1], [.1, .4, .9], [1, 1, 1]]; for (let i = 0; i < (Q ? 60 : 220); i++) emit(p.x + (Math.random() - .5) * 12, p.y + 2 + Math.random() * 6, p.z + (Math.random() - .5) * 12, (Math.random() - .5) * 6, 5 + Math.random() * 7, (Math.random() - .5) * 6, .32, 3.5, cs[i % 4], 1); }
  function stepParts(dt) {
    const o = G.ps; for (let i = 0; i < o.n; i++) if (o.l[i] > 0) { const j = i * 3; o.l[i] -= dt; if (o.l[i] <= 0) { o.s[i] = 0; continue; } o.v[j + 1] -= 9 * dt; const d = 1 - dt * 1.6; for (let k = 0; k < 3; k++) { o.v[j + k] *= d; o.p[j + k] += o.v[j + k] * dt; } o.s[i] *= 1 + dt * .7; if (o.l[i] < .4) o.c[i * 4 + 3] *= 1 - dt * 3; }
    const a = o.mesh.geometry.attributes; a.position.needsUpdate = a.sz.needsUpdate = a.cl.needsUpdate = true;
  }
  function avalanche() { G.av = cloud(C.aval, Q ? 200 : 420); G.av.mesh.visible = false; for (let i = 0; i < C.aval; i++) { G.av.m[i] = Math.random(); G.av.l[i] = Math.random(); const g = .86 + Math.random() * .14; G.av.c.set([g, g, 1, .8], i * 4); } }
  function avalStep(s, t, strength) {
    const o = G.av; o.mesh.visible = strength > 0; if (!strength) return;
    for (let i = 0; i < o.n; i++) { const a = i / o.n, back = a * a * 85, off = (o.m[i] * 2 - 1) * (20 + back * .15), S = Math.max(0, s - back + Math.max(0, Math.abs(off) - 7) * 2.6), p = W.pos(S, off), w = t * 3 + i, y = W.P(S) + 1 + Math.abs(Math.sin(w * .7)) * (2 + back * .13) * o.l[i] * 2; o.p[i * 3] = p.x + Math.sin(w) * 1.5; o.p[i * 3 + 1] = y; o.p[i * 3 + 2] = p.z + Math.cos(w) * 1.5; o.s[i] = (4 + back * .12) * strength * (.6 + o.l[i]); }
    o.mesh.geometry.attributes.position.needsUpdate = o.mesh.geometry.attributes.sz.needsUpdate = true;
  }

  // ---------------- 1 フレーム ----------------
  let ema = 16, slow = 0;
  function render(t, focus, dtms) {
    G.sky.position.copy(cam.position); G.wt.value = t % 628;
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(SUN, 220);
    const far = Math.hypot(focus.x - G.townO.x, focus.z - G.townO.z); G.town.visible = far < C.town;
    if (far < 400) { G.crowdP.forEach((c, i) => { D.position.set(c[0], c[1] + Math.abs(Math.sin(t * 5 + c[4])) * .28, c[2]); D.rotation.set(0, c[3], 0); D.scale.setScalar(1); D.updateMatrix(); G.crowd.setMatrixAt(i, D.matrix); }); G.crowd.instanceMatrix.needsUpdate = true; } G.crowd.visible = far < 400;
    const k = R.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); G.ps.u.k.value = k; G.av.u.k.value = k;
    R.render(scene, cam);
    if (dtms) {                     // 重い端末では解像度を自動で下げる
      ema += (Math.min(dtms, 100) - ema) * .05; slow = ema > 24 ? slow + 1 : 0;
      if (slow > 70 && pr > .7) { pr = Math.max(.7, pr * .82); R.setPixelRatio(pr); resize(); slow = 0; ema = 16; }
    }
  }
  function compile() { R.compile(scene, cam); G.town.visible = true; R.render(scene, cam); G.town.visible = false; }
  return { Q, G, init, townData, terrain, objects, pose, trackPush, trackReset() { ti = 0; G.track.geometry.setDrawRange(0, 0); G.ta.fill(0); }, emit, burst, confetti, stepParts, avalStep, render, compile, RGB, get cam() { return cam; }, get info() { return R.info.render; } };
})();
