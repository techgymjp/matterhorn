// 効果音はコード生成、BGM は audio/*.mp3。init() を読み込み中に済ませ、開始後は再生するだけ
const Snd = (() => {
  let ac, master, B = {}, loops = {}, on = true, mix = null;
  try { on = localStorage.getItem('mh_snd') !== '0'; } catch (e) {}
  const SR = 22050;
  function make(sec, f) { const b = ac.createBuffer(1, sec * SR | 0, SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / SR, i, d.length); return b; }
  function lp(k) { let y = 0; return x => y += (x - y) * k; }
  const LITE = matchMedia('(pointer:coarse)').matches || /[?&]lite/.test(location.search);
  function half(b) {               // スマホ: モノラル・半分のレートにしてメモリを 1/4 に
    const n = b.length >> 1, o = ac.createBuffer(1, n, b.sampleRate / 2), d = o.getChannelData(0), c = b.numberOfChannels; for (let q = 0; q < c; q++) { const s = b.getChannelData(q); for (let i = 0; i < n; i++) d[i] += (s[i * 2] + s[i * 2 + 1]) / (2 * c); } return o;
  }
  const rnd = () => Math.random() * 2 - 1;
  function loopNoise(sec, f) { const n = sec * SR | 0, x = SR * .25 | 0, a = new Float32Array(n + x); for (let i = 0; i < a.length; i++) a[i] = f(i / SR); return make(sec, (t, i) => i < x ? a[i] * i / x + a[n + i] * (1 - i / x) : a[i]); }

  // BGM は tools/bgm.html で合成して mp3 化したもの。前後を継ぎ足してあるので PAD から LEN 秒ぶんを繰り返す
  const PAD = .2, LEN = { str: 24 * 4 * 60 / 104, mel: 24 * 4 * 60 / 104, drm: 24 * 4 * 60 / 104, org: 24 * 3 * 60 / 184 };
  async function init(tick) {
    const AC_ = window.AudioContext || window.webkitAudioContext; if (!AC_) return;
    ac = new AC_(); master = ac.createDynamicsCompressor(); const mg = ac.createGain(); master.connect(mg).connect(ac.destination); master.out = mg.gain; mg.gain.value = on ? 1 : 0;
    const a = lp(.12), a2 = lp(.12), c = lp(.45), r1 = lp(.02), r2 = lp(.02);
    const jobs = {
      wind: () => loopNoise(3, () => a2(a(rnd())) * 2.4), carve: () => loopNoise(2, () => { const n = rnd(); return (n - c(n)) * .5; }),
      rumble: () => loopNoise(3, () => r2(r1(rnd())) * 14), water: () => loopNoise(2, () => a(rnd()) * 1.3 * (.6 + .4 * Math.sin(Math.random() * 6))),
      land: () => make(.35, t => (Math.sin(6.28 * 60 * t) + rnd() * .5) * Math.exp(-t * 14) * .8), jump: () => make(.25, t => rnd() * Math.exp(-t * 12) * Math.min(1, t * 60) * .35),
      crash: () => make(1.1, t => (rnd() * .8 + Math.sin(6.28 * 48 * t)) * Math.exp(-t * 4) * (.6 + .4 * Math.sin(t * 40))), splash: () => { const f = lp(.3); return make(1, t => f(rnd()) * Math.exp(-t * 4) * Math.min(1, t * 40) * 1.6); },
      gate: () => make(.25, t => (Math.sin(6.28 * 1175 * t) + .4 * Math.sin(6.28 * 2349 * t)) * Math.exp(-t * 16) * .2), trick: () => make(.6, t => { const f = [587, 740, 880, 1175][Math.min(3, t / .07 | 0)]; return Math.sin(6.28 * f * t) * Math.exp(-t * 6) * .28; }),
      alarm: () => make(.8, t => Math.sign(Math.sin(6.28 * (t % .4 < .2 ? 620 : 470) * t)) * .1 * Math.min(1, (.8 - t) * 10)),
    };
    const files = ['str', 'mel', 'drm', 'org', 'goal', 'over'].map(async k => { try { const d = await (await fetch('audio/' + k + '.mp3')).arrayBuffer(); B[k] = await new Promise((r, x) => ac.decodeAudioData(d, r, x)); if (LITE) B[k] = half(B[k]); } catch (e) { console.warn(k, e); B[k] = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); } tick && await tick(); });
    for (const k in jobs) { B[k] = jobs[k](); tick && await tick(); }
    await Promise.all(files);
  }
  function loop(n, v, at) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B[n]; s.loop = true; if (LEN[n] && B[n].duration > LEN[n]) { s.loopStart = PAD; s.loopEnd = PAD + LEN[n]; } g.gain.value = v; s.connect(g).connect(master); s.start(at || 0, B[n].duration > PAD * 2 && LEN[n] ? PAD : 0); loops[n] = { s, g }; }
  const MIX = { title: [.5, 1.05, 0], play: [.5, .95, .42], fast: [.58, 1, .8], town: [0, 0, 0], aval: [.7, .6, 1.25], off: [0, 0, 0] };
  return {
    init,
    start() { if (!ac || !B.over) return; ac.resume(); if (!loops.wind) { ['wind', 'carve', 'rumble', 'water'].forEach(n => loop(n, 0)); const t = ac.currentTime + .05; ['str', 'mel', 'drm'].forEach(n => loop(n, 0, t)); mix = null; this.music('title'); } },
    music(m, tc = .8) { if (m === mix || !loops.str) return; const was = mix; mix = m; if (m === 'town') { loop('org', 0); loops.org.g.gain.setTargetAtTime(.95, ac.currentTime, .25); tc = .35; } else if (was === 'town' && loops.org) { const l = loops.org; l.g.gain.setTargetAtTime(0, ac.currentTime, .12); l.s.stop(ac.currentTime + 1.2); delete loops.org; } MIX[m].forEach((v, i) => loops[['str', 'mel', 'drm'][i]].g.gain.setTargetAtTime(v, ac.currentTime, tc)); },
    play(n, v = 1, rate = 1) { if (!ac || !on || !B[n]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(master); s.start(); },
    set(n, v, rate) { const l = loops[n]; if (!l) return; l.g.gain.setTargetAtTime(v, ac.currentTime, .08); if (rate) l.s.playbackRate.setTargetAtTime(rate, ac.currentTime, .1); },
    pause(p) { if (ac && loops.wind) p ? ac.suspend() : ac.resume(); },
    toggle() { on = !on; if (master) master.out.value = on ? 1 : 0; try { localStorage.setItem('mh_snd', on ? '1' : '0'); } catch (e) {} return on; },
    get on() { return on; }, get ready() { return !!B.over; }, buffers: B,
  };
})();
