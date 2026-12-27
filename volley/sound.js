// 소리는 모두 그 자리에서 만들어 낸다. 음원 파일이 없다
window.Sound = (() => {
  'use strict';
  let ac = null, out = null, nz = null, on = true; try { on = localStorage.getItem('vg.snd') !== '0'; } catch { }
  const start = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.6 : 0; out.connect(ac.destination); nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };
  const env = (v, a, d, at) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d); g.connect(out); return g; };
  const tone = (f, f2, v, d, type = 'sine', w = 0) => { const t = ac.currentTime + w, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(env(v, 0.004, d, t)); o.start(t); o.stop(t + d + 0.05); };
  const noise = (f, q, v, d, a = 0.003, w = 0) => { const t = ac.currentTime + w, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = nz; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(v, a, d, t)); s.start(t, Math.random()); s.stop(t + a + d + 0.05); };
  const S = {
    recv: () => { tone(210, 120, 0.5, 0.12); noise(900, 1, 0.25, 0.06); }, set: () => { tone(330, 240, 0.28, 0.08); noise(1600, 1.2, 0.12, 0.04); },
    spike: (q) => { tone(190, 55, 0.9, 0.2); noise(1500, 0.6, 0.6 + q * 0.4, 0.13); noise(300, 0.7, 0.5, 0.25); }, tip: () => tone(420, 300, 0.25, 0.07),
    block: () => { tone(150, 60, 0.8, 0.2); noise(700, 0.7, 0.7, 0.14); }, floor: () => { tone(130, 60, 0.7, 0.2); noise(420, 0.8, 0.4, 0.15); }, net: () => noise(2600, 0.8, 0.25, 0.22),
    whistle: (n = 1) => { for (let i = 0; i < n; i++) { const w = i * 0.24, d = i === n - 1 ? 0.38 : 0.13; tone(2350, 2300, 0.1, d, 'square', w); tone(2520, 2480, 0.08, d, 'square', w); } },
    squeak: () => tone(1500 + Math.random() * 500, 2100, 0.035, 0.07, 'triangle'),
    good: () => { tone(880, 890, 0.16, 0.12, 'triangle'); tone(1320, 1330, 0.16, 0.2, 'triangle', 0.07); },
    cheer: () => { for (let i = 0; i < 5; i++) noise(700 + i * 330, 2.2, 0.16, 1 + Math.random() * 0.6, 0.12, Math.random() * 0.15); }, aww: () => { tone(330, 210, 0.12, 0.5, 'triangle'); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 0.3, 'triangle', i * 0.13)), tap: () => tone(600, 700, 0.1, 0.05, 'triangle'),
  };
  return { start, play: (k, a) => { if (ac && on && ac.state === 'running') S[k](a); }, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? 0.6 : 0; try { localStorage.setItem('vg.snd', on ? '1' : '0'); } catch { } } };
})();
