// ゲーム進行・物理・入力・UI
const SHARE_URL = 'https://techgymjp.github.io/matterhorn/';
const $ = id => document.getElementById(id);
const Game = (() => {
  const { clamp, lerp, ss } = W, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const input = { x: 0, y: 0, jump: false };                 // x:右+ y:上+(加速/前宙)
  let state = 'load', P, time = 0, clock = 0, best = 0, endT = 0, paused = false;
  try { best = +localStorage.getItem('mh_best') || 0; } catch (e) {}

  // アプリ (Capacitor) で動いているか
  const CAP = window.Capacitor, NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform()), plugin = n => NATIVE && CAP.Plugins ? CAP.Plugins[n] : null;

  // ---- 転ぶ前からのやり直し (アプリのみ。リワード広告を見ると 1 ゲーム 5 回まで) ----
  const REDO = 5, WAIT = 10; let redo = 0, snaps = [], snT = 0, offT = 0, watching = false, hold = 0;
  function snap(dt) {
    snT += dt; if (snT < .5 || !P.ground || P.dead || P.water || P.ramp) return; snT = 0;
    snaps.push({ t: time, v: spd(), k: { s: P.s, alt: P.alt, bonus: P.bonus, score: P.score, combo: P.combo, gate: P.gate, cp: P.cp, skims: P.skims, maxV: P.maxV, avOn: P.avOn } }); if (snaps.length > 60) snaps.shift();
  }
  // そこから滑り出しても、すぐに岩・水・ジャンプ台に当たらない場所か
  function clear(s) {
    if (W.waters.some(w => s > w.s - w.a - 45 && s < w.s + w.a + 5) || W.ramps.some(r => s > r.s - r.l - 25 && s < r.s + 6)) return false;
    for (let q = s - 2; q < s + 30; q += 2) { const p = W.pos(q, W.line(q)), a = Math.floor(p.x / W.OC), b = Math.floor(p.z / W.OC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of W.objs(a + i, b + j)) if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + 2) return false; }
    return true;
  }
  function rewind() {
    const s0 = P.s, t0 = time; let k = null; while (snaps.length && !k) { const c = snaps.pop(); if (c.t < t0 - 2.5 && c.k.s < s0 - 40 && clear(c.k.s)) k = c; }
    const av = P.avOn; reset(); snT = 0; redo++;
    if (k) {
      const s = k.k.s, off = W.line(s), p = W.pos(s, off), f = W.pos(s + 6, W.line(s + 6)), g = (W.ground(f.x, f.z) - W.ground(p.x, p.z)), dx = f.x - p.x, dz = f.z - p.z, l = Math.hypot(dx, g, dz), v = clamp(k.v, 9, 17);
      Object.assign(P, k.k); P.off = off; P.pos.set(p.x, W.ground(p.x, p.z), p.z); P.vel.set(dx / l * v, g / l * v, dz / l * v); P.yaw = Math.atan2(dx, -dz); P.face.set(dx, 0, dz).normalize(); normal(p.x, p.z, P.n); time = k.t;
      if (P.avOn) { P.av = P.s - 150; P.avS = av ? 1 : 0; }
    }
    $('combo').textContent = P.combo > 1 ? '×' + P.combo : ''; $('off').hidden = true; input.x = input.y = 0; input.jump = false; keys.clear();
    for (let n = 0; V.terrain(P.pos, 60) && n < 40; n++); V.objects(P.pos); acc = 0; hold = 2.4; state = 'play'; paused = false; $('hud').hidden = false; show(null);
  }
  const canRedo = () => NATIVE && P.dead && redo < REDO && Ads.rewardReady;
  function offer() { state = 'offer'; offT = WAIT; watching = false; $('hud').hidden = true; $('oleft').textContent = tf('left', { n: REDO - redo }); $('owatch').disabled = false; $('owatch').textContent = TX.watch; show('offer'); }
  function giveUp() { if (state === 'offer' && !watching) result(); }
  async function watchAd() {
    if (state !== 'offer' || watching) return; watching = true; $('owatch').disabled = true; $('owatch').textContent = TX.loading;
    const r = await Ads.showRewarded(); watching = false; if (state !== 'offer') return; if (r === 'rewarded') rewind(); else result();
  }
  // 全画面広告を見せてから次へ進む。Web 版と、広告が読み込めていないときはすぐ進む
  let busy = false;
  function viaAd(fn) { if (!NATIVE) return fn(); if (busy) return; busy = true; Ads.showInterstitial().catch(() => {}).then(() => { busy = false; fn(); }); }

  function reset() {
    const p = W.pos(0, 0), yaw = Math.atan2(p.tx, -p.tz);
    P = { pos: v3(p.x, W.ground(p.x, p.z), p.z), vel: v3(p.tx * 2, 0, p.tz * 2), n: v3(0, 1, 0), face: v3(p.tx, 0, p.tz), yaw, spin: 0, flip: 0, vs: 0, vf: 0, ground: true, airT: 0, charge: 0, was: false, steer: 0, lean: 0, tuck: false, brake: false, squash: 0,
      s: 0, off: 0, alt: 4478, score: 0, bonus: 0, combo: 0, gate: 0, cp: 0, dead: false, cause: '', tumble: 0, skim: 0, lostT: 0, water: null, warned: null, done: false, av: -160, avOn: false, avS: 0, maxV: 0, skims: 0 };
    time = 0; V.trackReset(); camP = null;
  }
  const spd = () => P.vel.length();
  function normal(x, z, o) { const e = .7, a = W.ground(x - e, z), b = W.ground(x + e, z), c = W.ground(x, z - e), d = W.ground(x, z + e); return o.set(a - b, 2 * e, c - d).normalize(); }
  function die(c) {
    if (P.dead || P.done) return; P.dead = true; P.cause = c; endT = 0; state = 'dead';
    Snd.play(c === 'c_water' ? 'splash' : 'crash', 1); Snd.music('off', .15); setTimeout(() => Snd.play('over', .8), 700); V.burst(P.pos, 90, 7, 7, .8, 1.2, c === 'c_water' ? V.RGB.water : V.RGB.snow, P.vel);
    if (navigator.vibrate) try { navigator.vibrate(180); } catch (e) {}
  }
  const t1 = v3(), t2 = v3(), t3 = v3(), d = v3();

  function step(dt) {
    const I = input; P.steer += (I.x - P.steer) * (1 - Math.exp(-dt * 10));
    if (P.dead) return tumble(dt);
    if (P.done) { P.steer = clamp(-(P.off) * .15 - wrapA(P.yaw - routeYaw(P.s + 8)) * 1.5, -1, 1); }
    time += P.done ? 0 : dt;
    P.squash = Math.max(0, P.squash - dt * 1.2);
    if (P.ground) {
      P.tuck = I.y > .4 && !P.done; P.brake = I.y < -.4 || P.done;
      if (I.jump) P.charge = Math.min(1, P.charge + dt * 2.2);
      const sp = spd(), n = P.n;
      P.yaw += P.steer * dt * 2.5 / (1 + sp / 27) * (P.tuck ? .72 : 1) * (P.water ? .8 : 1);
      P.face.set(Math.sin(P.yaw), 0, -Math.cos(P.yaw)); d.copy(P.face).addScaledVector(n, -P.face.dot(n)).normalize();
      const v = P.vel; v.addScaledVector(n, -v.dot(n));
      let al = v.dot(d); t1.copy(v).addScaledVector(d, -al); const la = t1.length(), nl = la * Math.exp(-dt * (P.brake ? 3.5 : 7.5)); if (la > 1e-4) t1.multiplyScalar(nl / la); al += (la - nl) * .82 * Math.sign(al || 1);
      // 重力 (緩斜面は爽快さ優先で少し強める)
      const sl = Math.sqrt(1 - n.y * n.y), g = 9.81 * (1 + .7 * (1 - ss(.08, .3, sl)));
      t2.set(0, -g, 0).addScaledVector(n, g * n.y); al += t2.dot(d) * dt; t1.addScaledVector(t2, dt * .6).addScaledVector(d, -t2.dot(d) * dt * .6);
      let dr = .15 + (P.tuck ? 8e-5 : 1.5e-4) * sp ** 3 + (P.brake ? (P.done ? 9 : 7.5) : 0) + (P.water ? 1.1 : 0); if (P.ramp) dr = 0;
      al -= Math.sign(al) * Math.min(Math.abs(al), dr * dt);
      if (sp < 6 && !P.brake && al > -1) al += (P.tuck ? 5 : 3) * dt;
      v.copy(d).multiplyScalar(al).add(t1);
      P.lean += (clamp(P.steer * (.35 + sp / 32), -1.1, 1.1) - P.lean) * (1 - Math.exp(-dt * 9));
      P.pos.addScaledVector(v, dt);
      const r0 = P.ramp ? P.rampR : null, py = P.pos.y; let y = surf(true), lh = .16;
      const fy = v.y;
      // ジャンプ台: 先端を越えた瞬間に、勢いに応じて踏み切る (しゃがみでも通常でも同じ)
      if (r0 && !P.ramp && W.aux.s > r0.s - .6) { const hs = Math.hypot(v.x, v.z); y = P.pos.y = Math.max(py, y); v.y = hs * (W.P(r0.s + 6) - W.P(r0.s - 6)) / 12 + clamp(hs * r0.h * 1.7 / r0.l, 4.5, 8.5); launch(0); Snd.play('jump', .7); V.burst(P.pos, 14, 2.5, 2, .4, .5, V.RGB.snow, v); }
      else if (!P.water && !P.ramp) { const y2 = W.ground(P.pos.x + v.x * lh, P.pos.z + v.z * lh), bal = P.pos.y + fy * lh - 4.9 * lh * lh; if (bal - y2 > .3 && P.pos.y - y > -.05) launch(0); }
      if (P.ground && P.was && !I.jump) launch(5 + P.charge * 4.2);
      if (P.ground) { P.pos.y = y; normal(P.pos.x, P.pos.z, t3); if (P.water) t3.set(0, 1, 0); P.n.lerp(t3, 1 - Math.exp(-dt * 26)).normalize(); }
      if (P.water && !P.done) { const h = Math.hypot(v.x, v.z); P.skim += h * dt; if (h < 7.5) { P.pos.y -= .8; die('c_water'); } }
      else if (P.skim > 4) { const m = Math.round(P.skim), b = m * 12; P.bonus += b; P.skims++; toast(TX.skim + ' ' + m + ' m', '+' + b); Snd.play('trick', .8); P.skim = 0; } else P.skim = 0;
    } else {
      if (I.jump) P.charge = Math.min(1, P.charge + dt * 2.2);          // 空中でもため始められる
      else { if (P.was && !P.jumped && P.airT < .35) { P.vel.y += 4.2 + P.charge * 3.6; P.jumped = true; Snd.play('jump', .8); } P.charge = 0; }
      P.airT += dt; P.vel.y -= 9.81 * dt; P.vel.multiplyScalar(1 - dt * .0042 * spd());
      if (Math.abs(P.off) < 70) {                              // 空中ではコースの向きへゆるやかに流す
        const w = W.at(P.s + 25), hv = Math.hypot(P.vel.x, P.vel.z), o = W.line(P.s) - P.off, e = clamp(wrapA(Math.atan2(w.tx, -w.tz) + clamp(o / 45, -.5, .5) - Math.atan2(P.vel.x, -P.vel.z)), -.7, .7), r = e * Math.min(1, dt * 1.5), c = Math.cos(r), z = Math.sin(r), vx = P.vel.x, vz = P.vel.z;
        if (hv > 5) { P.vel.x = vx * c - vz * z; P.vel.z = vx * z + vz * c; P.yaw += r; }
      }
      const ctl = Math.min(1, P.airT * 3);
      P.vs += ((Math.abs(P.steer) > .25 ? P.steer * 6.4 * ctl : 0) - P.vs) * (1 - Math.exp(-dt * 5));
      const fy = Math.abs(I.y) > .5 && P.airT > .12 ? Math.sign(I.y) * 6.6 : 0; P.vf += (fy - P.vf) * (1 - Math.exp(-dt * (fy ? 5 : 4)));
      if (Math.abs(P.steer) < .25) { const e = P.spin - Math.round(P.spin / PI) * PI; P.vs -= clamp(e, -.9, .9) * dt * 34; }     // 手を離すと姿勢が整う
      if (!fy) { const e = P.flip - Math.round(P.flip / (2 * PI)) * 2 * PI; P.vf -= clamp(e, -1.3, 1.3) * dt * 36; }
      P.spin += P.vs * dt; P.flip += P.vf * dt; P.lean *= 1 - dt * 3;
      const a = P.yaw + P.spin; P.face.set(Math.sin(a), 0, -Math.cos(a));
      P.pos.addScaledVector(P.vel, dt); const y = surf(false);
      t3.set(0, 1, 0); if (!P.water) normal(P.pos.x, P.pos.z, t3); P.n.lerp(t3, 1 - Math.exp(-dt * 4)).normalize();
      if (P.pos.y <= y) land(y, t3);
    }
    P.was = I.jump; if (!I.jump && P.ground) P.charge = 0;
    course(dt); collide(); if (NATIVE) snap(dt);
  }
  const routeYaw = s => { const p = W.at(s); return Math.atan2(p.tx, -p.tz); };
  function surf() { const y = W.ground(P.pos.x, P.pos.z); const w = W.aux.w; P.ramp = W.aux.ramp; if (P.ramp) P.rampR = W.aux.rampR; if (w && !P.ramp) { const L = W.level(w, W.aux.off); if (L > y) { P.water = w; return L; } } P.water = null; return y; }
  function launch(up) {
    P.ground = false; P.airT = 0; P.spin = P.flip = P.vs = P.vf = 0; P.pos.y += .02; P.jumped = up > 0;
    if (up) { P.vel.y += up * .85; P.vel.addScaledVector(P.n, up * .25); Snd.play('jump', .8); V.burst(P.pos, 16, 2.5, 2, .4, .5, P.water ? V.RGB.water : V.RGB.snow, P.vel); }
    if (up) P.charge = 0; if (P.skim > 4) { P.bonus += Math.round(P.skim) * 12; toast(TX.skim, '+' + Math.round(P.skim) * 12); } P.skim = 0;
  }
  function land(y, n) {
    const hit = -P.vel.dot(n), yv = Math.atan2(P.vel.x, -P.vel.z), a = P.yaw + P.spin; let mis = wrapA(a - yv); const sw = Math.abs(mis) > PI / 2; if (sw) mis = wrapA(mis + PI);
    const fl = wrapA(P.flip), air = P.airT; P.pos.y = y;
    if (Math.hypot(P.vel.x, P.vel.z) < 3) mis = 0;
    if (Math.abs(fl) > 1.05 || (Math.abs(mis) > 1.0 && air > .25)) return die('c_land');
    if (hit > 25) return die('c_impact');
    P.ground = true; P.vel.addScaledVector(n, hit); P.n.copy(n); P.yaw = a + (sw ? PI : 0); P.squash = clamp(hit / 26, 0, .35);
    const sp = Math.round(Math.abs(P.spin) / PI) * 180, fp = Math.round(Math.abs(P.flip) / (2 * PI)), fw = P.flip > 0; P.flip = P.spin = P.vs = P.vf = 0;
    if (air > .3) { Snd.play(P.water ? 'splash' : 'land', clamp(hit / 12, .25, 1)); V.burst(P.pos, clamp(hit * 5, 10, 70), 4, 4, .6, .8, P.water ? V.RGB.water : V.RGB.snow, P.vel); shake = Math.max(shake, hit / 40); }
    if (air > .9 || sp || fp) {
      const b = Math.round((air * 120 + sp / 180 * 200 + fp * 600) * (sp && fp ? 1.5 : 1)); P.bonus += b;
      const name = [sp ? sp + '°' : '', fp ? (fp > 1 ? fp + '× ' : '') + (fw ? TX.fflip : TX.bflip) : ''].filter(Boolean).join(' + ') || TX.air;
      toast(name + '  ' + air.toFixed(1) + ' s', '+' + b); if (sp || fp) Snd.play('trick', .9);
    }
  }
  function course(dt) {
    const q = W.track(P.pos.x, P.pos.z, P.s), s0 = P.s; P.s = q.s; P.off = q.off; const D = q.d;
    P.alt = Math.min(P.alt, P.pos.y); P.maxV = Math.max(P.maxV, spd());
    const gs = V.G.gates; while (P.gate < gs.length && P.s >= gs[P.gate].s) {
      const g = gs[P.gate++]; if (Math.abs(P.off - g.off) < g.hw + .4 && P.s - g.s < 15) { P.combo++; P.bonus += 40 + Math.min(P.combo, 15) * 10; Snd.play('gate', .8, 1 + Math.min(P.combo, 12) * .05); $('combo').textContent = P.combo > 1 ? '×' + P.combo : ''; } else { P.combo = 0; $('combo').textContent = ''; }
    }
    const cps = W.R.cps; if (P.cp < 2 && P.s > cps[P.cp].s) { const c = cps[P.cp++]; P.bonus += 500; toast(place(c, P.cp - 1), Math.round(P.pos.y).toLocaleString() + ' m  +500', 'cp'); Snd.play('trick', .8); }
    if (!P.done && P.s >= W.FIN && D < 14) { P.done = true; state = 'goal'; endT = 0; P.bonus += 3000 + Math.max(0, Math.round((420 - time) * 25)); Snd.music('off', .12); Snd.play('goal', 1); V.confetti(P.pos); }
    if (!P.done) P.score = Math.round((4478 - P.alt) + P.bonus);
    for (const w of W.waters) if (P.warned !== w && w.s - w.a - P.s > 0 && w.s - w.a - P.s < 130) { P.warned = w; toast(TX.n_water, '', 'warn'); }
    if (D > 115 && !P.done) { P.lostT += dt; $('off').hidden = false; if (D > 290 || P.lostT > 14) die('c_lost'); } else { P.lostT = 0; $('off').hidden = true; }
    // 雪崩: 山頂〜ヘルンリ稜線の区間で追ってくる
    if (!P.avOn && P.s > 170 && P.s < 400) { P.avOn = true; P.av = P.s - 150; toast(TX.n_aval, '', 'warn'); Snd.play('alarm', .8); }
    if (P.avOn) {
      const gap = P.s - P.av, end = P.av > 2150; P.avS = clamp(P.avS + (end ? -dt * .6 : dt * 1.2), 0, 1);
      P.av += (end ? 6 : 24 + clamp((gap - 70) * .11, 0, 24)) * dt; if (end && !P.avS) P.avOn = false;
      if (!end && gap < 3 && D < 40) die('c_aval');
    }
  }
  const place = (c, i) => LANG === 'ja' ? c.name : ['Hörnlihütte', 'Schwarzsee', 'Zermatt'][i];
  function collide() {
    if (P.done) return; const x = P.pos.x, z = P.pos.z, a = Math.floor(x / W.OC), b = Math.floor(z / W.OC);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of W.objs(a + i, b + j)) { const r = o.r + .28; if ((x - o.x) ** 2 + (z - o.z) ** 2 < r * r && P.pos.y < o.y + o.h) return die(o.t ? 'c_tree' : 'c_rock'); }
    const h = townHit(x, z, .3); if (h && P.pos.y < (h.top || W.h(h.x, h.z) + h.h)) die('c_building');
    { const c = W.CHAPEL, q = x - c.x, w = z - c.z, u = q * Math.cos(c.a) - w * Math.sin(c.a), v = q * Math.sin(c.a) + w * Math.cos(c.a); if (Math.abs(u) < 6.6 && Math.abs(v) < 3.5 && P.pos.y < c.y + 5) die('c_building'); }
    const [u, v] = W.hutAt(x, z), dy = P.pos.y - W.HUT.y; if (dy < .4 && Math.abs(u) < 20.8 && v > -14.9 && v < 8.8 || dy < 11 && Math.abs(u) < 19.2 && v > -7.7 && v < 7.7 || dy < -1.3 && Math.hypot(u - 29.6, v + 2) < 7.7) die('c_building');
  }
  function tumble(dt) {
    P.vel.y -= 9.81 * dt; P.pos.addScaledVector(P.vel, dt); const y = W.ground(P.pos.x, P.pos.z), w = P.cause === 'c_water';
    if (P.pos.y < y) { P.pos.y = y; normal(P.pos.x, P.pos.z, t3); const h = P.vel.dot(t3); if (h < 0) P.vel.addScaledVector(t3, -h * 1.25); P.vel.multiplyScalar(1 - dt * 2.6); if (Math.random() < .3) V.burst(P.pos, 2, 3, 3, .6, .8, w ? V.RGB.water : V.RGB.snow, P.vel); }
    if (w) P.vel.multiplyScalar(1 - dt * 5); P.tumble += dt * Math.min(9, P.vel.length() * .7); P.ground = false; P.lean = 0;
  }

  // ---- カメラ ----
  let camP, camL = null, camD = v3(0, 0, -1), look = v3(), shake = 0;
  function camera(dt) {
    const c = V.cam;
    if (state === 'title' || state === 'load') {
      const a = clock * .012, r = innerWidth < innerHeight ? 1.45 : 1; c.position.set(3150 * r + Math.sin(a) * 500, 3120, -2350 * r + Math.cos(a) * 260); c.lookAt(innerWidth < innerHeight ? 150 : -250, 3560, 0); c.fov = 44; c.updateProjectionMatrix(); return;
    }
    const sp = spd(); t1.copy(P.vel); if (sp < 2 || P.dead) t1.copy(camD); else t1.normalize(); t1.y = clamp(t1.y, -.8, .25);
    camD.lerp(t1, 1 - Math.exp(-dt * 4.5)).normalize();
    // スマホは画面が小さいので選手のすぐ後ろまで寄る。追従の遅れで離れないよう、選手の移動ぶんは先に足しておく
    const near = V.Q, tall = innerWidth < innerHeight, dist = near ? (tall ? 4 : 3.9) + sp * .012 + (P.dead ? 2.4 : 0) : 6.3 + sp * .045 + (P.dead ? 3 : 0);
    if (near && camP && camL && camL.distanceToSquared(P.pos) < 100) camP.add(P.pos).sub(camL); (camL || (camL = P.pos.clone())).copy(P.pos);
    t2.copy(P.pos).addScaledVector(camD, -dist); t2.y += (near ? 1.95 : 2.5) + (P.ground ? 0 : near ? .25 : .5);
    if (!camP) camP = t2.clone(); camP.lerp(t2, 1 - Math.exp(-dt * 14)); const g = W.ground(camP.x, camP.z) + 1; if (camP.y < g) camP.y = g;
    c.position.copy(camP); shake *= Math.exp(-dt * 6); const gap = P.avOn && !P.dead ? clamp(1 - (P.s - P.av) / 90, 0, 1) * P.avS : 0, k = shake + gap * .12; if (k > .002) { c.position.x += (Math.random() - .5) * k; c.position.y += (Math.random() - .5) * k; }
    look.copy(P.pos).addScaledVector(camD, 6); look.y += near ? (tall ? 1.35 : 1) : 1.1; c.lookAt(look); c.rotateZ(-P.lean * .06);
    const f = (tall ? 74 : 62) + clamp(sp - 12, 0, 40) * (near ? .24 : .42); c.fov += (f - c.fov) * (1 - Math.exp(-dt * 4)); c.updateProjectionMatrix();
  }

  // スタートの演出: 山全体が見える遠くから頂上のまわりを回り込み、いつものカメラの位置に収まる。タップやキーで早送り
  const INTRO = 3.6; let intro = 0, introV = 1, introF = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function introCam(dt) {
    const c = V.cam; if (introF) c.fov = introF; camera(dt); introF = c.fov; intro = Math.max(0, intro - dt * introV);
    if (!intro) { introF = 0; $('hud').hidden = false; toast(env.label); return; }
    const u = clamp((INTRO - .5 - intro) / (INTRO - .5), 0, 1), e = u * u * u * (u * (u * 6 - 15) + 10), k = 1 - e;
    t1.copy(c.position).sub(P.pos); const r = t1.length(), yaw = Math.atan2(t1.x, t1.z) + 2.35 * k, el = Math.asin(t1.y / r) * e + .02 * k, R = r * Math.pow(1500 / r, k), h = Math.cos(el) * R;
    c.position.set(P.pos.x + Math.sin(yaw) * h, P.pos.y + Math.sin(el) * R, P.pos.z + Math.cos(yaw) * h); const g = W.ground(c.position.x, c.position.z) + 1.2; if (c.position.y < g) c.position.y = g;
    t2.copy(P.pos); t2.y += 1 - R * .16 * k; t2.lerp(look, e); c.lookAt(t2); c.fov = introF * e + 46 * k; c.updateProjectionMatrix();
  }
  addEventListener('pointerdown', () => { if (intro && intro < INTRO - .2) introV = 5; }); addEventListener('keydown', () => { if (intro && intro < INTRO - .2) introV = 5; });

  // ---- 見た目・音 ----
  let trT = 0, spT = 0;
  function fx(dt) {
    const sp = spd(), on = P.ground && !P.dead; trT += dt; spT += dt * (V.Q ? .45 : 1);
    if (trT > .03 && !P.dead) { trT = 0; V.trackPush(P, on && !P.water && !P.ramp); }
    const slide = Math.abs(P.steer) * (sp / 25) + (P.brake ? sp / 14 : 0) + (P.water ? 1.4 : 0) + sp / 120;
    if (on && sp > 3) while (spT > .016) {
      spT -= .016; const n = Math.min(5, slide * 2.6 + Math.random()) | 0, f = P.face, sd = -Math.sign(P.steer || Math.random() - .5);
      for (let i = 0; i < n; i++) { const e = P.water ? Math.random() < .5 ? -1 : 1 : sd, r = (.5 + Math.random()) * (P.water ? 4.5 : 3.2); V.emit(P.pos.x - f.x * .5 - f.z * e * .2, P.pos.y + .1, P.pos.z - f.z * .5 + f.x * e * .2, P.vel.x * .55 - f.z * e * r, P.vel.y * .5 + 1 + Math.random() * (P.water ? 5 : 2.6), P.vel.z * .55 + f.x * e * r, .22 + Math.random() * .5, .35 + Math.random() * .5, P.water ? V.RGB.water : V.RGB.snow, .7); }
    } else spT = 0;
    V.G.blob.visible = !P.dead; const gy = P.water ? W.level(P.water, P.off) : W.ground(P.pos.x, P.pos.z), h = Math.max(0, P.pos.y - gy); V.G.blob.position.set(P.pos.x, gy + .07, P.pos.z); V.G.blob.scale.setScalar(.55 + h * .1); V.G.blob.material.opacity = (V.Q ? .34 : .2) / (1 + h * .12); q0.setFromUnitVectors(UP, P.n); V.G.blob.quaternion.copy(q0);
    mood(); const gap = P.avOn ? P.s - P.av : 999; V.avalStep(P.av, clock, P.avOn ? P.avS : 0);
    Snd.set('wind', clamp(sp / 45, 0, 1) * .55 + (P.ground ? 0 : .12), .7 + sp / 45); Snd.set('carve', on && !P.water ? clamp(slide * .42 + sp / 220, 0, .7) : 0, .7 + sp / 60); Snd.set('water', on && P.water ? .7 : 0); Snd.set('rumble', P.avOn ? clamp(1.1 - gap / 170, .15, 1) * P.avS : 0);
  }
  const mood = () => { if (state === 'play') Snd.music(P.s > W.TOWN + 20 ? 'town' : P.avOn && P.s - P.av < 130 ? 'aval' : spd() > 31 ? 'fast' : 'play', 1.2); };
  const q0 = new THREE.Quaternion(), UP = v3(0, 1, 0);

  // ---- HUD ----
  const fmt = t => (t / 60 | 0) + ':' + (t % 60).toFixed(1).padStart(4, '0');
  let hudT = 0, tq = [], toastT;
  function hud(dt) {
    hudT += dt; if (hudT < .07) return; hudT = 0;
    $('alt').textContent = Math.round(P.pos.y).toLocaleString('en'); $('spd').textContent = Math.round(spd() * 3.6); $('score').textContent = P.score.toLocaleString('en'); $('time').textContent = fmt(time);
    const x = P.s / W.LEN * 200, y = 4 + (4478 - W.P(P.s)) / 2860 * 40; $('dot').setAttribute('cx', x); $('dot').setAttribute('cy', y);
    const gap = P.s - P.av, a = P.avOn && P.avS > .2; $('aval').hidden = !a; if (a) { $('avm').textContent = Math.max(0, Math.round(gap)) + ' m'; $('avb').style.width = clamp(100 - gap / 1.8, 4, 100) + '%'; $('hud').classList.toggle('danger', gap < 45); } else $('hud').classList.remove('danger');
    $('charge').style.transform = `scaleX(${P.charge})`;
  }
  function toast(a, b, cls = '') { const t = $('toast'); t.className = cls; t.textContent = ''; const e = document.createElement('b'); e.textContent = a; t.append(e); if (b) { const s = document.createElement('span'); s.textContent = b; t.append(s); } void t.offsetWidth; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), cls === 'warn' ? 2400 : 1700); }

  // ---- 画面 ----
  const show = id => { for (const e of ['title', 'result', 'pause', 'howto', 'offer']) $(e).hidden = e !== id; Ads.setBanner(['title', 'result', 'pause', 'howto'].includes(id)); };
  function toTitle() { state = 'title'; intro = 0; paused = false; $('hud').hidden = true; V.G.sk.visible = V.G.blob.visible = false; V.avalStep(0, 0, 0); V.trackReset(); show('title'); if (used) dress(); Snd.music('title'); ['wind', 'carve', 'rumble', 'water'].forEach(n => Snd.set(n, 0)); }
  let env, used = false; function dress(o) { env = o || Scene.pick(); used = false; V.setScene(env); }
  function play(opening) { Snd.start(); if (used) dress(); used = true; Snd.music('play', .5); reset(); let n = 0; while (V.terrain(P.pos, 60) && n++ < 40); V.objects(P.pos); state = 'play'; paused = false; V.G.sk.visible = true; redo = 0; snaps = []; snT = 0; hold = 0; $('hud').hidden = false; $('combo').textContent = ''; $('off').hidden = true; show(null); input.x = input.y = 0; input.jump = false; keys.clear(); intro = introF = 0; introV = 1; if (opening && !still.matches) { intro = INTRO; $('hud').hidden = true; } else toast(env.label); }
  function result() {
    const win = state === 'goal'; state = 'end'; if (win) setTimeout(() => { if (state === 'end') Snd.music('town'); }, 2600); $('hud').hidden = true; const nb = P.score > best; if (nb) { best = P.score; try { localStorage.setItem('mh_best', best); } catch (e) {} }
    $('result').className = 'scr ' + (win ? 'win' : 'lose'); $('rt').textContent = win ? TX.goal : TX.over; $('rc').textContent = win ? '' : TX[P.cause];
    const alt = Math.max(1600, Math.round(P.alt)); $('ra').textContent = alt.toLocaleString('en') + ' m'; $('rm').textContent = fmt(time); $('rs').textContent = P.score.toLocaleString('en'); $('rb').textContent = best.toLocaleString('en'); $('rn').hidden = !nb;
    const text = tf(win ? 's_goal' : 's_over', { s: P.score.toLocaleString('en'), t: fmt(time), a: alt.toLocaleString('en') }) + (redo ? '\n' + tf('redo', { n: redo }) : '') + '\n#techgym'; $('rr').hidden = !redo; $('rr').textContent = tf('redo', { n: redo }); $('share').dataset.text = text;
    $('share').href = 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SHARE_URL); show('result');
  }
  function setPause(p) { if (state !== 'play' || paused === p) return; paused = p; show(p ? 'pause' : null); Snd.pause(p); }

  // ---- 入力 ----
  const keys = new Set(), KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j' };
  function readKeys() { input.x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); input.y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0); input.jump = keys.has('j'); }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT') return; const k = KM[e.code];
    if (state === 'play') { if (k) { keys.add(k); readKeys(); e.preventDefault(); } if (e.code === 'KeyP' || e.code === 'Escape') paused ? resume() : setPause(true); }
    else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { if ((state === 'title' && $('howto').hidden) || state === 'end') { e.preventDefault(); viaAd(play); } }
    if (e.code === 'KeyM' && !e.repeat && state !== 'load') sound();
    if (e.code === 'Escape' && !$('howto').hidden) toTop();
  });
  addEventListener('keyup', e => { const k = KM[e.code]; if (k) { keys.delete(k); readKeys(); } });
  addEventListener('blur', () => { keys.clear(); readKeys(); setPause(true); });
  // 裏に回ったら一時停止して音も止める
  document.addEventListener('visibilitychange', () => { if (document.hidden) { setPause(true); Snd.pause(true); } else if (!paused && !Ads.showing) Snd.pause(false); });
  // Android の戻るボタン: 滑走中はポーズ、ポーズ中は再開、遊び方はタイトルへ、タイトルと結果ではアプリを閉じる
  if (plugin('App')) plugin('App').addListener('backButton', () => {
    if (Ads.showing || busy) return;
    if (!$('howto').hidden) toTop(); else if (state === 'offer') giveUp(); else if (state === 'play') paused ? resume() : setPause(true); else if (state === 'title' || state === 'end' || state === 'load') plugin('App').exitApp();
  });
  const start = () => viaAd(() => play(true)), again = () => viaAd(() => play()), resume = () => viaAd(() => setPause(false)), toTop = () => viaAd(() => show('title')), quit = () => viaAd(() => { Snd.pause(false); toTitle(); });
  function touch() {
    const pad = $('pad'), nub = $('nub'), J = $('jump'); let id = null, ox, oy; const R = 52;
    pad.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { pad.setPointerCapture(id); } catch (x) {} ox = e.clientX; oy = e.clientY; nub.style.cssText = `left:${ox}px;top:${oy}px;opacity:1`; nub.firstElementChild.style.transform = ''; });
    pad.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const x = clamp((e.clientX - ox) / R, -1, 1), y = clamp((oy - e.clientY) / R, -1, 1); input.x = Math.abs(x) < .12 ? 0 : x; input.y = Math.abs(y) > .55 && Math.abs(y) > Math.abs(x) * .7 ? Math.sign(y) : 0; nub.firstElementChild.style.transform = `translate(${x * R}px,${-y * R}px)`; });
    const end = e => { if (e.pointerId !== id) return; id = null; input.x = input.y = 0; nub.style.opacity = 0; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    J.addEventListener('pointerdown', e => { try { J.setPointerCapture(e.pointerId); } catch (x) {} input.jump = true; J.classList.add('on'); }); const up = () => { input.jump = false; J.classList.remove('on'); }; J.addEventListener('pointerup', up); J.addEventListener('pointercancel', up);
    document.addEventListener('contextmenu', e => { if (state === 'play') e.preventDefault(); });
  }
  function sound() { const on = Snd.toggle(); document.querySelectorAll('.snd').forEach(b => { b.classList.toggle('mute', !on); b.setAttribute('aria-pressed', on); }); }

  // ---- ループ ----
  let last = 0, acc = 0, holdN = 0; const H = 1 / 120;
  function frame(now) {
    requestAnimationFrame(frame); const ms = now - last, dt = Math.min(.05, ms / 1000); last = now; if (paused || Ads.showing) return; clock += dt;
    if (state === 'offer' && !watching) { offT -= dt; $('obar').style.transform = `scaleX(${Math.max(0, offT / WAIT)})`; if (offT <= 0) giveUp(); }
    if (intro) { V.pose(P, dt); introCam(dt); V.objects(P.pos); hud(dt); V.render(clock, P.pos, ms); return; }
    if (hold > 0) { const a = Math.ceil(hold / .8); hold -= dt; if (hold <= 0) toast('GO!'); else if (a !== holdN) toast(holdN = a); if (hold <= 0) holdN = 0; V.pose(P, dt); camera(dt); V.objects(P.pos); hud(dt); V.render(clock, P.pos, ms); return; }
    if (state === 'title') { camera(dt); V.terrain(V.cam.position, 6); V.objects(V.cam.position); V.render(clock, V.cam.position, ms); return; }
    if (state !== 'end') { acc += dt; while (acc >= H) { step(H); acc -= H; } if (state === 'dead' || state === 'goal') { endT += dt; if (endT > (state === 'goal' ? 3 : canRedo() ? 2.3 : 1.9)) canRedo() ? offer() : result(); } } else if (P.dead) step(dt);
    fx(dt); V.pose(P, dt); V.stepParts(dt); camera(dt);
    t1.copy(P.pos).addScaledVector(P.vel, .6); V.terrain(t1, V.Q ? 3.5 : 6); V.objects(P.pos); hud(dt); V.render(clock, P.pos, ms);
  }
  const tick = () => new Promise(r => setTimeout(r, 0));
  async function boot() {
    setLang(detectLang()); document.body.classList.toggle('touch', V.Q || 'ontouchstart' in window);
    const sel = $('lang'); for (const l in LANGS) { const o = document.createElement('option'); o.value = l; o.textContent = LANGS[l][0]; sel.append(o); } sel.value = LANG; sel.onchange = () => setLang(sel.value);
    let n = 0; const bar = async (k = 1) => { n += k; $('bar').style.width = Math.min(100, n / 34 * 100) + '%'; await tick(); };
    try {
      await bar(); await W.load(); await bar(4); V.townData(); W.initObstacles(); await bar(); V.init($('c')); await bar(5); reset(); state = 'title'; camera(0); dress();
      for (let i = 0, l = 1; l && i < 60; i++) { l = V.terrain(V.cam.position, 60); if (i % 5 === 0) await bar(.6); }
      for (let i = 0, l = 1; l && i < 40; i++) { l = V.terrain(P.pos, 60); if (i % 5 === 0) await bar(.5); }
      V.objects(P.pos); V.G.sk.visible = true; V.compile();
      await Snd.init(() => bar(.9));
    } catch (e) { console.error(e); $('loadmsg').textContent = String(e.message || e); return; }
    $('bar').style.width = '100%'; await tick();
    let pd = 'M0 48', x; for (x = 0; x <= 200; x += 2) pd += `L${x} ${(4 + (4478 - W.P(x / 200 * W.LEN)) / 2860 * 40).toFixed(1)}`; $('prof').setAttribute('d', pd + 'L200 48Z'); $('cps').innerHTML = W.R.cps.slice(0, 2).map(c => { const X = c.s / W.LEN * 200; return `<path d="M${X} ${4 + (4478 - W.P(c.s)) / 2860 * 40}V48" />`; }).join('');
    addEventListener('pointerup', () => Snd.start(), { once: true }); addEventListener('keydown', () => Snd.start(), { once: true }); touch(); if (!Snd.on) { document.querySelectorAll('.snd').forEach(b => b.classList.add('mute')); }
    $('start').onclick = start; $('retry').onclick = again; $('menu').onclick = $('quit').onclick = quit; $('owatch').onclick = watchAd; $('ogive').onclick = giveUp; $('how').onclick = () => show('howto'); $('hclose').onclick = toTop; $('resume').onclick = resume; $('pbtn').onclick = () => setPause(true); document.querySelectorAll('.snd').forEach(b => b.onclick = sound);
    $('share').onclick = e => { if (plugin('Share')) { e.preventDefault(); plugin('Share').share({ text: $('share').dataset.text + '\n' + SHARE_URL }).catch(() => {}); return; } if (V.Q && navigator.share) { e.preventDefault(); navigator.share({ text: $('share').dataset.text, url: SHARE_URL }).catch(() => {}); } };
    if (NATIVE) { document.querySelector('.app').hidden = false; $('ver').textContent = window.APP_VERSION || ''; $('adset').onclick = () => Ads.showPrivacyOptions(); Ads.initDone.then(() => { $('adset').hidden = !Ads.privacyOptionsRequired; }); }
    $('load').hidden = true; toTitle(); last = performance.now(); requestAnimationFrame(frame); document.body.dataset.ready = 1;
  }
  const api = { boot };
  Object.defineProperties(api, Object.getOwnPropertyDescriptors({ boot, input, step, play, reset, get P() { return P; }, get state() { return state; }, get time() { return time; }, set state(s) { state = s; }, camera, setPause, dress, rewind, clear, get snaps() { return snaps; } }));   // @web-only 確認用
  return api;
})();
Game.boot();
