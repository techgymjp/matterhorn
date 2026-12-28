// スキーヤー。体・ブーツ・手袋・ヘルメットを距離場から一体の滑らかなメッシュとして生成し、骨と IK で動かす
const SkierModel = (() => {
  const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, lerp } = W;
  // ---- 距離場 → メッシュ (surface nets) ----
  function cone(ax, ay, az, bx, by, bz, ra, rb, sx = 1, sz = 1) {   // 太さの変わるカプセル。sx,sz で断面をつぶす
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1e-9;
    return (x, y, z) => { const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L, 0, 1), qx = (x - ax - dx * t) / sx, qy = y - ay - dy * t, qz = (z - az - dz * t) / sz; return Math.sqrt(qx * qx + qy * qy + qz * qz) - ra - (rb - ra) * t; };
  }
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  function mesh(f, lo, hi, h) {
    const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), id = (i, j, k) => i + X * (j + Y * k);
    for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) F[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
    const V = new Int32Array(X * Y * Z).fill(-1), P = [], I = [], c = []; for (let q = 0; q < 8; q++) c.push([q & 1, q >> 1 & 1, q >> 2 & 1]);
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      let m = 0, sx = 0, sy = 0, sz = 0, e = 0; for (let q = 0; q < 8; q++) if (F[id(i + c[q][0], j + c[q][1], k + c[q][2])] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
      for (let a = 0; a < 8; a++) for (const b of [a | 1, a | 2, a | 4]) if (b !== a && (m >> a & 1) !== (m >> b & 1)) { const fa = F[id(i + c[a][0], j + c[a][1], k + c[a][2])], fb = F[id(i + c[b][0], j + c[b][1], k + c[b][2])], t = fa / (fa - fb); sx += lerp(c[a][0], c[b][0], t); sy += lerp(c[a][1], c[b][1], t); sz += lerp(c[a][2], c[b][2], t); e++; }
      V[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / e) * h, lo[1] + (j + sy / e) * h, lo[2] + (k + sz / e) * h);
    }
    const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
      const s = F[id(i, j, k)] < 0;
      if (s !== F[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], s);
      if (s !== F[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], s);
      if (s !== F[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], s);
    }
    const N = new Float32Array(P.length), e = h * .5; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, d) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = d / l; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  // 静止姿勢の位置で布地を塗り分ける材質
  function paint(code, rough = .8, extra = {}) {
    const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0, ...extra });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; float ln(float a,float w){return 1.-smoothstep(w,w+.0025,abs(a));}').replace('#include <color_fragment>', `vec3 b=vB; vec3 c; { ${code} } diffuseColor.rgb=c;`);
    };
    m.customProgramCacheKey = () => code; return m;
  }

  // 静止姿勢の関節 (足裏 y=0, 前方 -z)
  const HIP = .93, KN = .51, AN = .12, CH = 1.1, NK = 1.5, SH = [.185, 1.42, .01], EL = [.40, 1.235, .01], WR = [.60, 1.065, .01];
  return function (Q) {
    const h = Q ? .026 : .0165, prim = [], add = (bone, f, k = .05) => prim.push({ bone, f, k });
    add(0, cone(-.06, .95, .015, .06, .95, .015, .135, .135, 1, .95)); add(0, cone(-.055, .88, .025, .055, .88, .025, .14, .14, 1.02, .95));
    add(1, cone(0, 1.03, .005, 0, 1.22, 0, .148, .158, 1.1, .86)); add(1, cone(-.085, 1.33, .005, .085, 1.33, .005, .148, .148, 1, .92)); add(1, cone(-.13, 1.42, .015, .13, 1.42, .015, .085, .085)); add(1, cone(0, 1.42, .01, 0, 1.545, -.005, .098, .088));
    [-1, 1].forEach((e, i) => {
      add(2 + i * 2, cone(e * SH[0], SH[1], SH[2], e * EL[0], EL[1], EL[2], .083, .066)); add(3 + i * 2, cone(e * EL[0], EL[1], EL[2], e * WR[0], WR[1], WR[2], .066, .05));
      add(6 + i * 2, cone(e * .085, HIP - .02, .015, e * .1, KN, 0, .118, .083)); add(6 + i * 2, cone(e * .09, .8, .03, e * .1, .66, .015, .108, .09)); add(7 + i * 2, cone(e * .1, KN, 0, e * .1, .2, .015, .082, .088)); add(7 + i * 2, cone(e * .1, .24, .012, e * .1, .165, .012, .094, .1), .02);
    });
    const wr = (x, y, z) => { const a = Math.abs(x), kn = Math.exp(-Math.pow((y - KN) / .1, 2)), el = Math.exp(-(Math.pow(a - EL[0], 2) + Math.pow(y - EL[1], 2)) / .01), wa = Math.exp(-Math.pow((y - 1.02) / .07, 2)); return .0045 * (kn * Math.sin(y * 95 + z * 30 + x * 20) + el * Math.sin((a - y) * 80 + z * 25) + wa * Math.sin(y * 100 + x * 22 + Math.sin(z * 30))) + .0022 * Math.sin(x * 41 + y * 23) * Math.sin(z * 37 + y * 31); };
    const field = (x, y, z) => { let d = 9; for (const p of prim) { const q = p.f(x, y, z); d = d > 8 ? q : smin(d, q, p.k); } return d + wr(x, y, z); };
    const g = mesh(field, [-.72, .02, -.26], [.72, 1.68, .28], h), P = g.attributes.position, si = [], sw = [];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = new Float32Array(10); for (const p of prim) w[p.bone] = Math.max(w[p.bone], Math.exp(-Math.max(-.02, p.f(x, y, z)) / .018));
      const t = clamp((y - .98) / .2, 0, 1); if (Math.abs(x) < .2) { const s = w[0] + w[1]; w[0] = s * (1 - t); w[1] = s * t; } if (x < 0) w[8] = w[9] = w[4] = w[5] = 0; else w[6] = w[7] = w[2] = w[3] = 0;
      const o = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), s = o.reduce((a, k) => a + w[k], 0) || 1; for (const k of o) { si.push(k); sw.push(w[k] / s); }
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    const suit = paint(`
      float ax=abs(b.x); vec3 red=vec3(.62,.012,.022), navy=vec3(.012,.022,.05), wh=vec3(.86,.88,.9);
      if(b.y>.905+.02*sin(b.x*9.) || ax>.3){ c=red;
        float yoke=smoothstep(1.375,1.38,b.y-ax*.22+.06*step(b.z,0.)); c=mix(c,navy,yoke);
        c=mix(c,wh,ln(b.y-ax*.22+.06*step(b.z,0.)-1.37,.005));
        if(b.z>0.&&ax<.2){ float cr=max(step(ax,.028)*step(abs(b.y-1.22),.088),step(ax,.088)*step(abs(b.y-1.22),.028)); c=mix(c,wh,cr); }
        if(b.z<0.) { c=mix(c,vec3(.03),ln(b.x,.006)); c=mix(c,navy,ln(ax-.09-(1.12-b.y)*.35,.004)*step(1.04,b.y)*step(b.y,1.16)); }
        c=mix(c,navy,smoothstep(.555,.56,ax)); c*=1.-.35*ln(b.y-.93,.004)-.25*ln(fract((b.y+ax*.75)*13.)-.5,.03)*step(.24,ax);
        c=mix(c,navy,step(1.485,b.y)*step(ax,.14));
      } else { c=vec3(.018,.022,.032); c=mix(c,vec3(.5,.012,.02),ln(b.z-.01,.011)*step(.1,ax)); c*=1.-.4*ln(b.y-.58,.003); c=mix(c,vec3(.05,.055,.065),step(abs(b.y-.5),.065)*step(b.z,-.02)); c=mix(c,vec3(.006),step(b.y,.15)); }
      c*=.93+.1*sin(b.y*900.)*sin(b.x*900.);`, .74, {});
    const bones = [], inv = [], J0 = [[0, HIP, 0], [0, CH, 0]]; for (const e of [-1, 1]) J0.push([e * SH[0], SH[1], SH[2]], [e * EL[0], EL[1], EL[2]]); for (const e of [-1, 1]) J0.push([e * .1, HIP, 0], [e * .1, KN, 0]);
    const S = new THREE.Group(), body = new THREE.Group(), inn = new THREE.Group(); S.add(body); body.add(inn); const sk = new THREE.SkinnedMesh(g, suit); sk.frustumCulled = false; inn.add(sk);
    for (const j of J0) { const b = new THREE.Bone(); b.position.set(...j); sk.add(b); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-j[0], -j[1], -j[2])); }
    sk.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    const put = (p, ge, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); p.add(o); return o; };
    const std = (c, r = .5, me = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me });

    // 頭: ヘルメット・ゴーグル・ネックゲイター
    const head = new THREE.Group(); inn.add(head); const hh = Q ? .02 : .011;
    const shell = (x, y, z) => { const a = Math.sqrt((x / .122) ** 2 + ((y - .115) / .13) ** 2 + ((z - .008) / .15) ** 2), o = (a - 1) * .125; return Math.max(o + .004 * Math.cos(x * 95) * clamp((y - .16) * 12, 0, 1), Math.min(-(z + .04) , .142 - y), .012 - y - Math.max(0, z) * .2); };
    put(head, mesh(shell, [-.16, -.03, -.18], [.16, .27, .19], hh), paint('c=vec3(.88,.89,.9); float s=ln(b.x,.016); c=mix(c,vec3(.62,.012,.022),s); c=mix(c,vec3(.01),step(b.y,.045)*.9); for(int i=0;i<3;i++){ float z=.0+float(i)*.045; c=mix(c,vec3(.01),step(abs(abs(b.x)-.052),.007)*step(abs(b.z-z),.015)*step(.17,b.y)); }', .28));
    put(head, mesh((x, y, z) => smin(Math.sqrt((x / .088) ** 2 + ((y - .085) / .115) ** 2 + ((z + .03) / .1) ** 2) * .095 - .095, cone(0, -.06, .0, 0, .03, -.02, .078, .082)(x, y, z), .04), [-.13, -.17, -.17], [.13, .22, .12], hh * 1.2), paint('c=b.y<.062?vec3(.014,.02,.036):vec3(.55,.33,.22); c*=1.-.25*ln(fract(b.y*42.)-.5,.12)*step(b.y,.06);', .9));
    const gl = new THREE.Group(); head.add(gl); const lens = (r, ty, p) => { const q = new THREE.SphereGeometry(r, 28, 12, Math.PI * 1.5 - 1.12, 2.24, Math.PI / 2 - ty, ty * 2); return put(gl, q, p, 0, .098, -.022); };
    const fr = lens(.121, .36, std(0x0b0e14, .5)); fr.scale.set(.96, 1, 1); const le = lens(.1235, .27, new THREE.MeshPhongMaterial({ color: 0x3a1404, emissive: 0x4a1c06, specular: 0xffc890, shininess: 60 })); le.scale.set(.93, 1, 1.0);
    const st = put(head, new THREE.TorusGeometry(.129, .013, 5, 32), std(0x0b0e14, .8), 0, .103, .008); st.rotation.x = Math.PI / 2; st.scale.set(.93, 1.13, 1.1);

    // ブーツ・板
    const skiTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#10151f'; x.fillRect(0, 0, 64, 1024); x.fillStyle = '#d8232a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 0); x.lineTo(64, 250); x.lineTo(0, 360); x.fill(); x.fillStyle = '#f4f6f8'; x.beginPath(); x.moveTo(0, 360); x.lineTo(64, 250); x.lineTo(64, 275); x.lineTo(0, 385); x.fill(); x.fillRect(0, 800, 64, 14); x.fillStyle = '#d8232a'; x.fillRect(0, 830, 64, 194); x.save(); x.translate(32, 210); x.rotate(-Math.PI / 2); x.fillStyle = '#fff'; x.font = '900 40px Arial Black,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('4478', 0, 0); x.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
    const skiG = (() => { const n = 30, p = [], u = [], ix = [], L = 1.74; for (let i = 0; i <= n; i++) { const t = i / n, z = -L * .55 + t * L, tip = clamp((.13 - t) / .13, 0, 1), tail = clamp((t - .96) / .04, 0, 1), wd = lerp(.061, .045, Math.sin(clamp((t - .1) / .85, 0, 1) * Math.PI)) * Math.sqrt(1 - tip * tip * .93) * (1 - tail * .25), y = .1 * tip * tip + .012 * tail, th = .009 + .012 * Math.sin(Math.PI * t); for (const [sx, sy] of [[-1, th], [1, th], [1, 0], [-1, 0]]) { p.push(sx * wd, y + sy, z); u.push(sx * .5 + .5, 1 - t); } if (i) for (let k = 0; k < 4; k++) { const a = (i - 1) * 4 + k, b = (i - 1) * 4 + (k + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(ix); const r = q.toNonIndexed(); r.computeVertexNormals(); return r; })();
    const skiM = new THREE.MeshStandardMaterial({ map: skiTex, roughness: .3, side: THREE.DoubleSide }), bind = std(0x14171d, .5), metal = std(0xb9c2cc, .35, .6);
    const bootG = mesh((x, y, z) => { let d = smin(cone(0, .062, -.1, 0, .06, .1, .052, .056)(x, y, z), cone(0, .09, .055, 0, .29, .035, .064, .076)(x, y, z), .07); d = smin(d, cone(0, .11, -.01, 0, .13, .03, .06, .06)(x, y, z), .05); return Math.max(d, .012 - y, y - .3 - z * .25); }, [-.12, -.01, -.2], [.12, .36, .2], Q ? .02 : .0115);
    const bootM = paint('c=vec3(.80,.82,.84); c=mix(c,vec3(.02,.025,.035),smoothstep(.0,.006,.03-b.y)+step(.262,b.y)); for(int i=0;i<4;i++){ float y=.085+float(i)*.052; c=mix(c,vec3(.55,.02,.03),step(abs(b.y-y-b.z*.25),.008)*step(b.z,.03)); c=mix(c,vec3(.25),step(abs(b.y-y-b.z*.25),.011)*step(.045,abs(b.x))*step(abs(b.z+.01),.02)); }', .3);
    const feet = [-1, 1].map(e => { const f = new THREE.Group(); inn.add(f); put(f, skiG, skiM); put(f, bootG, bootM, 0, .038, 0); put(f, new THREE.BoxGeometry(.075, .035, .1), bind, 0, .035, -.17); put(f, new THREE.BoxGeometry(.075, .05, .11), bind, 0, .043, .175); put(f, new THREE.BoxGeometry(.05, .03, .05), metal, 0, .062, -.19); return f; });
    // 手袋・ストック
    const gloveG = mesh((x, y, z) => { let d = smin(cone(0, .0, 0, 0, -.075, 0, .046, .05, .8, 1)(x, y, z), cone(0, .05, 0, 0, .0, 0, .056, .045)(x, y, z), .02); d = smin(d, cone(0, -.08, -.02, 0, -.095, .03, .04, .036)(x, y, z), .03); return smin(d, cone(0, -.03, -.045, 0, -.075, -.06, .02, .019)(x, y, z), .015); }, [-.1, -.17, -.12], [.1, .13, .11], Q ? .02 : .012), gloveM = paint('c=vec3(.014,.017,.024); c=mix(c,vec3(.6,.012,.022),step(abs(b.y-.035),.01)); c=mix(c,vec3(.6),step(abs(b.y+.03),.012)*step(abs(b.z),.012)*step(.02,abs(b.x)));', .75);
    const poleM = std(0xc3ccd6, .25, .7), grip = std(0x111419, .8), hands = [-1, 1].map(() => { const f = new THREE.Group(), p = new THREE.Group(); inn.add(f, p); put(f, gloveG, gloveM); put(p, new THREE.CylinderGeometry(.0085, .006, 1.02, 7), poleM, 0, -.46, 0); put(p, new THREE.CylinderGeometry(.017, .015, .15, 8), grip, 0, .01, 0); put(p, new THREE.CylinderGeometry(.009, .009, .16, 7), std(0xd8232a, .4), 0, -.62, 0); put(p, new THREE.CylinderGeometry(.045, .035, .012, 12), grip, 0, -.9, 0); return { f, p }; });
    S.traverse(o => { if (o.isMesh) { o.castShadow = !Q; } });

    // ---- 姿勢 ----
    const s = { c: .3, l: 0, a: 0, t: 0, br: 0, g: 0, d: 0 }, DN = v3(0, -1, 0), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), H = [v3(), v3()], PD = [v3(0, -1, .6), v3(0, -1, .6)]; let time = 0;
    function ik(a, b, l1, l2, pole, out) { const d = b.clone().sub(a); let L = d.length(); const mx = (l1 + l2) * .998; if (L > mx) { d.multiplyScalar(mx / L); b.copy(a).add(d); L = mx; } d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return out.copy(a).addScaledVector(d, x).addScaledVector(p, hh); }
    const aim = (bone, from, to, rest) => { bone.position.copy(from); bone.quaternion.setFromUnitVectors(rest, to.clone().sub(from).normalize()); };
    const restUA = [-1, 1].map(e => v3(e * (EL[0] - SH[0]), EL[1] - SH[1], 0).normalize()), restFA = [-1, 1].map(e => v3(e * (WR[0] - EL[0]), WR[1] - EL[1], 0).normalize()), LU = Math.hypot(EL[0] - SH[0], EL[1] - SH[1]), LF = Math.hypot(WR[0] - EL[0], WR[1] - EL[1]);
    function pose(P, dt) {
      time += dt; const k = 1 - Math.exp(-dt * 9), air = !P.ground && P.airT > .18, sp = P.vel.length(), go = (n, v, f = k) => s[n] += (v - s[n]) * f;
      go('t', P.tuck && !air ? 1 : 0); go('a', air ? 1 : 0); go('br', P.brake && !air ? 1 : 0); go('l', P.lean); go('d', P.dead ? 1 : 0, 1 - Math.exp(-dt * 5)); go('g', air && (Math.abs(P.vs) > 3 || Math.abs(P.vf) > 3) ? 1 : 0);
      go('c', (P.tuck && !air ? .92 : air ? .42 + s.g * .45 : .34 + Math.abs(P.lean) * .22) + P.charge * .4 + clamp(P.squash, 0, .35) * 1.6);
      const n = P.n, f = P.face; m4.lookAt(v3(), f, n); q.setFromRotationMatrix(m4); S.quaternion.slerp(q, P.ground ? 1 - Math.exp(-dt * 22) : 1); S.position.copy(P.pos);
      const pv = P.ground && !P.dead && !P.flip ? 0 : .85, ln = s.l, D = s.d; body.position.set(0, pv, 0); inn.position.set(0, -pv, 0); body.rotation.set(-P.flip, 0, -ln * .52);
      if (P.dead) body.rotation.set(P.tumble * 1.3, P.tumble * .4, P.tumble * .7);
      const c = clamp(s.c, 0, 1.15), jit = P.ground && !P.dead ? sp * .00022 : 0, j1 = Math.sin(time * 37) * jit, j2 = Math.sin(time * 29 + 2) * jit;
      const hip = v3(-ln * .05, .985 - c * .47 + j1, .03 + c * .30 + s.br * .06), lean = .30 + c * .92 + s.br * -.08 - s.a * .1 * (1 - s.g);
      const qp = new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean * .55, 0, ln * .1)), qc = new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean - .1, -ln * .28, ln * .3, 'YXZ'));
      bones[0].position.copy(hip); bones[0].quaternion.copy(qp); const chest = hip.clone().add(v3(0, CH - HIP, 0).applyQuaternion(qp)); bones[1].position.copy(chest); bones[1].quaternion.copy(qc);
      const hd = chest.clone().add(v3(0, NK - CH + .025, -.012).applyQuaternion(qc)); head.position.copy(hd); head.quaternion.setFromEuler(new THREE.Euler(-lean * .22 + .02, -ln * -.1, ln * .32));
      [-1, 1].forEach((e, i) => {
        const ins = e * ln > 0 ? Math.abs(ln) : 0, w = .125 + s.br * .13 + s.a * .03, ft = feet[i]; ft.position.set(e * w, ins * .09 + (i ? j2 : j1) + D * .1 * (1 + Math.sin(time * 9 + e)), -ins * .16 + s.a * e * .05);
        ft.rotation.set(s.a * (.12 - s.g * .25) + D * Math.sin(time * 8 + e * 2) * .8, s.br * e * .42 + D * e * .7, D * e * .5);
        const an = v3(0, .155, .03).applyEuler(ft.rotation).add(ft.position), hj = v3(e * .1, 0, 0).applyQuaternion(qp).add(hip), kn = v3(); ik(hj, an, HIP - KN, KN - AN, v3(e * (.12 - s.br * .3) + ln * .3, .1, -1), kn);
        aim(bones[6 + i * 2], hj, kn, DN); aim(bones[7 + i * 2], kn, an, DN);
        const sh = v3(e * SH[0], SH[1] - CH, SH[2]).applyQuaternion(qc).add(chest);
        const T = v3(e * (.42 + Math.abs(ln) * .08 + s.br * .1), sh.y - .30 + c * .05 + (e * ln > 0 ? -.05 : .06) * Math.abs(ln), sh.z - .36 + Math.sin(time * 2.1 + e) * .012);   // 通常: 両手を前に
        T.lerp(v3(e * .1, sh.y - .1, sh.z - .47), s.t); T.lerp(v3(e * .62, sh.y + .02 + Math.sin(time * 5 + e) * .04, sh.z - .16), s.a * (1 - s.g)); if (s.g > .01) T.lerp(i ? v3(.2, ft.position.y + .3, .22) : v3(-.55, sh.y + .22, sh.z), s.g);
        if (D > .01) T.lerp(v3(e * .5 + Math.sin(time * 9 + e) * .2, sh.y + Math.sin(time * 11 + e * 2) * .4, sh.z + Math.cos(time * 7 + e) * .3), D);
        H[i].lerp(T, dt > .09 ? 1 : 1 - Math.exp(-dt * 13)); const wr = H[i].clone(), el = v3(); ik(sh, wr, LU, LF, v3(e * lerp(.9, .35, s.t), -.75, .45), el); aim(bones[2 + i * 2], sh, el, restUA[i]); aim(bones[3 + i * 2], el, wr, restFA[i]);
        const fd = wr.clone().sub(el).normalize(), hn = hands[i]; hn.f.position.copy(wr).addScaledVector(fd, .035); hn.f.quaternion.setFromUnitVectors(DN, fd);
        const pd = v3(e * .16, -.86, .62).lerp(v3(e * .1, -.02, 1), s.t).lerp(v3(e * .35, -.7, .75), s.a).normalize(); PD[i].lerp(pd, dt > .09 ? 1 : 1 - Math.exp(-dt * 10)); hn.p.position.copy(wr).addScaledVector(fd, .1); hn.p.quaternion.setFromUnitVectors(DN, PD[i].clone().normalize());
      });
    }
    return { group: S, pose };
  };
})();
