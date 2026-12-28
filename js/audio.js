// 効果音と BGM はすべてコード生成。init() を読み込み中に済ませ、開始後は再生するだけ
const Snd = (() => {
  let ac, master, B = {}, loops = {}, on = true;
  try { on = localStorage.getItem('mh_snd') !== '0'; } catch (e) {}
  const SR = 22050;
  function make(sec, f) {
    const b = ac.createBuffer(1, sec * SR | 0, SR), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = f(i / SR, i, d.length); return b;
  }
  function lp(k) { let y = 0; return x => y += (x - y) * k; }
  const rnd = () => Math.random() * 2 - 1;
  function loopNoise(sec, f) {      // 継ぎ目を消したノイズ
    const n = sec * SR | 0, x = SR * .25 | 0, a = new Float32Array(n + x);
    for (let i = 0; i < a.length; i++) a[i] = f(i / SR);
    return make(sec, (t, i) => i < x ? a[i] * i / x + a[n + i] * (1 - i / x) : a[i]);
  }
  function music() {                // 山岳風の 16 小節ループ
    const bpm = 132, b = 60 / bpm, len = 64 * b, d = new Float32Array(len * SR | 0);
    const note = (t, f, dur, v, wave) => { const s = t * SR | 0, n = Math.min(dur * SR, d.length - s) | 0; for (let i = 0; i < n; i++) { const p = i / SR, e = Math.min(1, p * 90) * Math.exp(-p * 3.2 / dur) * Math.min(1, (n - i) / 200); d[s + i] += wave(p * f) * e * v; } };
    const tri = p => { p %= 1; return p < .5 ? p * 4 - 1 : 3 - p * 4; }, sq = p => (Math.sin(6.283 * p) + Math.sin(18.85 * p) / 3 + Math.sin(31.4 * p) / 6), sin = p => Math.sin(6.283 * p);
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const ch = [[50, 57, 62, 66], [45, 57, 61, 64], [47, 54, 62, 66], [43, 55, 59, 62], [50, 57, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64], [45, 57, 61, 67]];
    const mel = [74, 0, 78, 81, 0, 78, 76, 0, 73, 0, 76, 81, 0, 0, 0, 0, 74, 0, 78, 83, 0, 81, 78, 0, 79, 0, 78, 74, 0, 0, 0, 0, 81, 0, 86, 85, 0, 81, 78, 0, 79, 0, 83, 81, 0, 79, 78, 0, 76, 0, 78, 79, 0, 76, 73, 0, 76, 0, 74, 73, 0, 0, 0, 0];
    for (let bar = 0; bar < 16; bar++) {
      const c = ch[bar % 8], t0 = bar * 4 * b;
      for (let k = 0; k < 8; k++) { note(t0 + k * b / 2, hz(c[0] - (k % 4 === 3 ? 0 : 12)), b * .45, .28, tri); if (k % 2) for (const m of c.slice(1)) note(t0 + k * b / 2, hz(m), b * .3, .055, sq); }
      for (let k = 0; k < 16; k++) note(t0 + k * b / 4, hz(c[1 + (k * 5 + bar) % 3] + 12), b * .22, .045, sin);
      for (let k = 0; k < 8; k++) { const m = mel[(bar % 8) * 8 + k]; if (m && bar >= 4) note(t0 + k * b / 2, hz(m), b * .8, .13, sq); }
      for (let k = 0; k < 4; k++) {
        const s = (t0 + k * b) * SR | 0;
        for (let i = 0; i < 2600; i++) if (s + i < d.length) d[s + i] += Math.sin(6.283 * (45 * i / SR + 6 * (1 - Math.exp(-i / 500)))) * Math.exp(-i / 900) * .4;
        const h = (t0 + (k + .5) * b) * SR | 0; for (let i = 0; i < 900; i++) if (h + i < d.length) d[h + i] += rnd() * Math.exp(-i / 180) * .07;
        if (k % 2) for (let i = 0; i < 2400; i++) if (s + i < d.length) d[s + i] += rnd() * Math.exp(-i / 600) * .13;
      }
    }
    return make(len, (t, i) => d[i] * .55);
  }
  async function init(tick) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination);
    const a = lp(.12), a2 = lp(.12), c = lp(.45), r1 = lp(.02), r2 = lp(.02);
    const jobs = {
      wind: () => loopNoise(3, t => a2(a(rnd())) * 2.4), carve: () => loopNoise(2, () => { const n = rnd(); return (n - c(n)) * .5; }),
      rumble: () => loopNoise(3, () => r2(r1(rnd())) * 14), water: () => loopNoise(2, () => { const n = rnd(); return a(n) * 1.3 * (.6 + .4 * Math.sin(Math.random() * 6)); }),
      land: () => make(.35, t => (Math.sin(6.28 * 60 * t) + rnd() * .5) * Math.exp(-t * 14) * .8),
      jump: () => make(.25, t => rnd() * Math.exp(-t * 12) * Math.min(1, t * 60) * .35),
      crash: () => make(1.1, t => (rnd() * .8 + Math.sin(6.28 * 48 * t)) * Math.exp(-t * 4) * (.6 + .4 * Math.sin(t * 40))),
      splash: () => { const f = lp(.3); return make(1, t => f(rnd()) * Math.exp(-t * 4) * Math.min(1, t * 40) * 1.6); },
      gate: () => make(.25, t => (Math.sin(6.28 * 1318 * t) + .4 * Math.sin(6.28 * 2637 * t)) * Math.exp(-t * 16) * .22),
      trick: () => make(.6, t => { const f = [784, 988, 1175, 1568][Math.min(3, t / .07 | 0)]; return Math.sin(6.28 * f * t) * Math.exp(-t * 6) * .28; }),
      alarm: () => make(.8, t => Math.sign(Math.sin(6.28 * (t % .4 < .2 ? 620 : 470) * t)) * .12 * Math.min(1, (.8 - t) * 10)),
      goal: () => make(2.2, t => { const n = [523, 659, 784, 1047], k = Math.min(3, t / .16 | 0); let v = 0; for (let i = 0; i <= k; i++) v += Math.sin(6.28 * n[i] * t); return v * Math.exp(-Math.max(0, t - .5) * 2.4) * .16; }),
      music,
    };
    for (const k in jobs) { B[k] = jobs[k](); tick && await tick(); }
  }
  function loop(n, v = 0) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B[n]; s.loop = true; g.gain.value = v; s.connect(g).connect(master); s.start(); loops[n] = { s, g }; }
  return {
    init,
    start() { if (!ac) return; ac.resume(); if (!loops.wind) { ['wind', 'carve', 'rumble', 'water'].forEach(n => loop(n)); loop('music', .3); } },
    play(n, v = 1, rate = 1) { if (!ac || !on || !B[n]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(master); s.start(); },
    set(n, v, rate) { const l = loops[n]; if (!l) return; l.g.gain.setTargetAtTime(v, ac.currentTime, .08); if (rate) l.s.playbackRate.setTargetAtTime(rate, ac.currentTime, .1); },
    pause(p) { if (ac && loops.wind) p ? ac.suspend() : ac.resume(); },
    toggle() { on = !on; if (master) master.gain.value = on ? 1 : 0; try { localStorage.setItem('mh_snd', on ? '1' : '0'); } catch (e) {} return on; },
    get on() { return on; }, get ready() { return !!B.music; },
  };
})();
