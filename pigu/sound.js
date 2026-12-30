// 소리는 모두 그 자리에서 만든다
window.Sfx = (() => {
  'use strict';
  let ac, out, noise, muted = false, drum = null;
  const start = () => {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ac = new A();
      out = ac.createDynamicsCompressor();
      const g = (start.gain = ac.createGain());
      g.gain.value = muted ? 0 : 0.8;
      out.connect(g).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  };
  const env = (v, a, d, at) => {
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(v, at + a);
      g.gain.exponentialRampToValueAtTime(0.0001, at + a + d);
      g.connect(out);
      return g;
    },
    tone = (f, to, v, d, type = 'sine', wait = 0) => {
      const at = ac.currentTime + wait, o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, at);
      o.frequency.exponentialRampToValueAtTime(to, at + d);
      o.connect(env(v, 0.006, d, at));
      o.start(at);
      o.stop(at + d + 0.1);
    },
    hiss = (f, to, v, a, d, q = 1, wait = 0) => {
      const at = ac.currentTime + wait, s = ac.createBufferSource(), b = ac.createBiquadFilter();
      s.buffer = noise;
      s.loop = true;
      b.type = 'bandpass';
      b.Q.value = q;
      b.frequency.setValueAtTime(f, at);
      b.frequency.exponentialRampToValueAtTime(to, at + a + d);
      s.connect(b).connect(env(v, a, d, at));
      s.start(at, Math.random());
      s.stop(at + a + d + 0.1);
    },
    whistle = (d, wait = 0) => {
      for (const f of [2350, 2480]) tone(f, f * 1.01, 0.09, d, 'square', wait);
      hiss(2400, 2500, 0.12, 0.02, d, 6, wait);
    };
  const S = {
    throw: (e) => hiss(e.strong ? 500 : 700, e.strong ? 2600 : 1700, e.strong ? 0.5 : 0.28, 0.03, 0.16, 1.4),
    out: () => (tone(210, 60, 0.9, 0.2, 'triangle'), hiss(1500, 300, 0.7, 0.004, 0.12), hiss(700, 900, 0.16, 0.12, 0.7, 0.6)),
    catch: () => (hiss(2200, 900, 0.5, 0.003, 0.06), [523, 659, 784].forEach((f, i) => tone(f, f, 0.2, 0.16, 'triangle', 0.05 + i * 0.07)), hiss(900, 1200, 0.25, 0.15, 0.9, 0.6)),
    back: () => [587, 880].forEach((f, i) => tone(f, f, 0.14, 0.14, 'triangle', 0.15 + i * 0.08)),
    pass: () => hiss(1800, 900, 0.3, 0.003, 0.06),
    pick: () => tone(330, 440, 0.07, 0.06, 'triangle'),
    bounce: (e) => tone(150, 85, Math.min(0.35, e.v / 900), 0.1, 'triangle'),
    tick: () => tone(880, 880, 0.18, 0.09, 'square'),
    go: () => (whistle(0.55), hiss(800, 1100, 0.25, 0.3, 1.2, 0.5)),
    more: () => (whistle(0.15), whistle(0.35, 0.2)),
    gold: () => (whistle(0.15), whistle(0.15, 0.2), whistle(0.5, 0.4)),
    last: () => [440, 440, 587].forEach((f, i) => tone(f, f, 0.2, 0.14, 'sawtooth', i * 0.14)),
    end: () => {
      whistle(0.25);
      whistle(0.8, 0.32);
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.25, 0.26, 'triangle', 1.1 + i * 0.14));
      hiss(800, 1300, 0.5, 0.5, 2.6, 0.4, 0.5);
    },
    join: () => (tone(520, 780, 0.16, 0.1, 'triangle')),
  };
  return {
    start,
    play(k, e = {}) {
      if (ac && ac.state === 'running' && S[k]) S[k](e);
    },
    // 마지막 1분에 북을 친다
    drums(on) {
      if (!!drum === !!on) return;
      clearInterval(drum);
      drum = null;
      if (!on) return;
      let n = 0;
      drum = setInterval(() => {
        if (!ac || ac.state !== 'running') return;
        const hit = [1, 0, 0.5, 0.5, 1, 0, 0.6, 0][n++ % 8];
        if (hit) tone(120, 48, 0.5 * hit, 0.16), hiss(300, 160, 0.16 * hit, 0.003, 0.08);
      }, 215);
    },
    mute(v) {
      muted = v;
      if (ac) start.gain.gain.value = v ? 0 : 0.8;
    },
  };
})();
