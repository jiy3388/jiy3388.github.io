// 소리와 음악. 파일 없이 만들어 낸다
window.Snd = (() => {
  'use strict';
  let A, out, mus, on = true, timer = 0, next = 0, step = 0, pourN, fast = 1;
  try { on = localStorage.getItem('geupsik.mute') !== '1'; } catch {}
  function wake() {
    if (!A) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      A = new C();
      out = A.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(A.destination);
      mus = A.createGain(); mus.gain.value = 0.16; mus.connect(out);
    }
    if (A.state === 'suspended') A.resume();
  }
  function tone(f, d = 0.12, o = {}) {
    if (!A) return;
    const t = (o.at || A.currentTime) + (o.in || 0), s = A.createOscillator(), g = A.createGain();
    s.type = o.type || 'triangle'; s.frequency.setValueAtTime(f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.25, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(g); g.connect(o.bus || out); s.start(t); s.stop(t + d + 0.03);
  }
  let nb;
  function noise(d, f, v = 0.2, o = {}) {
    if (!A) return;
    if (!nb) { nb = A.createBuffer(1, A.sampleRate, A.sampleRate); const q = nb.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; }
    const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), t = o.at || A.currentTime;
    s.buffer = nb; s.loop = true; b.type = o.type || 'bandpass'; b.frequency.value = f; b.Q.value = o.q || 1;
    g.gain.setValueAtTime(v, t);
    s.connect(b); b.connect(g); g.connect(o.bus || out); s.start(t);
    if (d) { g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.stop(t + d + 0.02); }
    return { s, g, b };
  }
  const FX = {
    tap: () => tone(620, 0.07, { v: 0.14 }),
    put: (k = 0) => { tone([520, 600, 690][k] || 560, 0.1, { to: 260, v: 0.3 }); noise(0.05, 900, 0.14); },
    good: () => { tone(784, 0.1, { v: 0.2 }); tone(1175, 0.16, { in: 0.07, v: 0.2 }); },
    best: () => [784, 988, 1319].forEach((f, i) => tone(f, 0.16, { in: i * 0.06, v: 0.2 })),
    bad: () => { tone(230, 0.2, { to: 130, type: 'square', v: 0.1 }); },
    empty: () => { tone(300, 0.07, { type: 'square', v: 0.08 }); tone(300, 0.07, { in: 0.1, type: 'square', v: 0.08 }); },
    refill: () => { noise(0.25, 500, 0.3); [392, 523, 659, 784].forEach((f, i) => tone(f, 0.12, { in: i * 0.05, v: 0.18 })); },
    tell: () => { tone(980, 0.08, { v: 0.16 }); tone(1310, 0.12, { in: 0.08, v: 0.16 }); },
    leave: (v) => (v >= 0.75 ? [659, 880] : v > 0.5 ? [587] : [330, 262]).forEach((f, i) => tone(f, 0.13, { in: i * 0.09, v: 0.16, type: 'sine' })),
    whistle: () => { for (let i = 0; i < 7; i++) tone(2100 + (i % 2) * 260, 0.05, { in: i * 0.04, v: 0.12, type: 'sine' }); },
    sneak: () => [440, 415, 392].forEach((f, i) => tone(f, 0.12, { in: i * 0.12, v: 0.12, type: 'square' })),
    swap: () => [523, 784, 523, 784, 1047].forEach((f, i) => tone(f, 0.1, { in: i * 0.08, v: 0.18 })),
    lift: () => [262, 330, 392, 523].forEach((f, i) => tone(f, 0.2, { in: i * 0.08, v: 0.22 })),
    bell: () => [659, 523, 587, 392, 392, 587, 659, 523].forEach((f, i) => { tone(f, 0.55, { in: i * 0.27 + (i > 3 ? 0.2 : 0), v: 0.18, type: 'sine' }); }),
    lose: () => [440, 392, 330, 262].forEach((f, i) => tone(f, 0.3, { in: i * 0.18, v: 0.2 })),
    count: () => tone(660, 0.1, { v: 0.2 }),
  };
  // 붓는 소리는 누르는 동안 이어진다
  function pour(b, v) {
    if (b === null || !A) { if (pourN) { pourN.g.gain.setTargetAtTime(0.0001, A.currentTime, 0.03); const s = pourN.s; setTimeout(() => s.stop(), 150); pourN = null; } return; }
    if (!pourN) pourN = noise(0, 600, 0.1, { q: 2.5 });
    pourN.b.frequency.setTargetAtTime((b ? 700 : 320) + v * (b ? 1500 : 500), A.currentTime, 0.02);
  }
  // 짧은 급식 행진곡
  const MEL = [0, 4, 7, 4, 9, 7, 4, -1, 2, 5, 9, 5, 7, 5, 2, -1, 0, 4, 7, 12, 11, 7, 9, -1, 7, 5, 4, 2, 0, 4, 0, -1],
    BAS = [0, 7, 0, 7, 2, 9, 2, 9, 0, 7, -3, 4, 5, 7, 0, 7];
  const hz = (n) => 523.25 * 2 ** (n / 12);
  function loop() {
    if (!A || A.state !== 'running') return;
    if (next < A.currentTime) next = A.currentTime + 0.05;
    while (next < A.currentTime + 0.25) {
      const i = step++ % 64, m = MEL[i % 32], T = 0.19 / fast;
      if (m >= 0) tone(hz(m - (i > 31 ? 0 : 12)), 0.16, { at: next, bus: mus, v: 0.5 });
      if (i % 2 === 0) tone(hz(BAS[(i / 2) % 16] - 24), 0.17, { at: next, bus: mus, v: 0.7 });
      if (i % 4 === 2) noise(0.04, 5000, 0.25, { at: next, bus: mus, type: 'highpass' });
      next += T;
    }
  }
  return {
    wake, pour,
    play: (n, ...a) => { try { if (A && on && FX[n]) FX[n](...a); } catch {} },
    music: (go) => { clearInterval(timer); timer = 0; if (go) { step = 0; timer = setInterval(loop, 100); } },
    speed: (k) => (fast = k),
    get on() { return on; },
    toggle() { on = !on; wake(); if (out) out.gain.value = on ? 0.8 : 0; try { localStorage.setItem('geupsik.mute', on ? '0' : '1'); } catch {} return on; },
    sleep: (z) => A && (z ? A.suspend() : A.resume()),
  };
})();
