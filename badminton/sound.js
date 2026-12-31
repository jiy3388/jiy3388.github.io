// 소리는 모두 그 자리에서 만들어 낸다. 음원 파일이 없다
window.Sound = (() => {
  'use strict';
  let ac = null,
    out = null,
    nz = null,
    on = true;
  try {
    on = localStorage.getItem('bm.snd') !== '0';
  } catch {}
  const start = () => {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    out = ac.createGain();
    out.gain.value = on ? 0.6 : 0;
    {
      const c = ac.createDynamicsCompressor();
      c.threshold.value = -12;
      c.ratio.value = 5;
      out.connect(c);
      c.connect(ac.destination);
    }
    room();
    nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nz.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    murmur();
    Music.attach(ac, out);
  };
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else ac.resume();
  });
  // 체육관 울림과 관중 웅성거림
  let wet = null,
    hum = null;
  function room() {
    const n = (ac.sampleRate * 1.3) | 0,
      ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    const v = ac.createConvolver();
    v.buffer = ir;
    wet = ac.createGain();
    wet.gain.value = 0.22;
    wet.connect(v);
    v.connect(out);
  }
  function murmur() {
    hum = ac.createGain();
    hum.gain.value = 0;
    hum.connect(out);
    for (const [f, q, v] of [
      [420, 0.8, 0.5],
      [900, 1.1, 0.35],
      [1700, 1.4, 0.14],
    ]) {
      const s = ac.createBufferSource(),
        b = ac.createBiquadFilter(),
        g = ac.createGain(),
        l = ac.createOscillator(),
        a = ac.createGain();
      s.buffer = nz;
      s.loop = true;
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.value = v;
      l.frequency.value = 0.3 + f / 2500;
      a.gain.value = v * 0.4;
      l.connect(a);
      a.connect(g.gain);
      s.connect(b);
      b.connect(g);
      g.connect(hum);
      s.start(0, Math.random());
      l.start();
    }
  }
  const env = (v, a, d, at) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(v, at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at + a + d);
    g.connect(out);
    g.connect(wet);
    return g;
  };
  const tone = (f, f2, v, d, type = 'sine', w = 0) => {
    const t = ac.currentTime + w,
      o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + d);
    o.connect(env(v, 0.004, d, t));
    o.start(t);
    o.stop(t + d + 0.05);
  };
  const noise = (f, q, v, d, a = 0.003, w = 0) => {
    const t = ac.currentTime + w,
      s = ac.createBufferSource(),
      b = ac.createBiquadFilter();
    s.buffer = nz;
    s.loop = true;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    s.connect(b);
    b.connect(env(v, a, d, t));
    s.start(t, Math.random());
    s.stop(t + a + d + 0.05);
  };
  const S = {
    // 라켓 줄에 코르크가 맞는 맑은 '통' 소리
    pock: (q = 0.5) => {
      tone(1480 + q * 340, 1180, 0.2 + q * 0.16, 0.075, 'triangle');
      tone(2900, 2200, 0.1, 0.03, 'sine');
      tone(360, 170, 0.34 + q * 0.3, 0.06);
      noise(4200, 1.1, 0.26 + q * 0.4, 0.02, 0.001);
    },
    dink: () => {
      tone(1240, 1040, 0.16, 0.06, 'triangle');
      noise(3000, 1.3, 0.12, 0.018, 0.001);
    },
    // 스매시: 바람을 가르고 '팡'
    smack: () => {
      noise(1700, 0.7, 0.3, 0.08, 0.02);
      tone(1900, 900, 0.5, 0.06, 'triangle');
      tone(300, 62, 0.9, 0.16);
      noise(4600, 0.6, 1, 0.045, 0.001);
      noise(1200, 0.6, 0.55, 0.12);
    },
    bnc: (v = 4) => {
      tone(420, 230, 0.1 + Math.min(0.16, v * 0.02), 0.05, 'triangle');
      noise(2400, 0.9, 0.16, 0.035, 0.001);
    },
    recv: () => {
      tone(210, 120, 0.5, 0.12);
      noise(900, 1, 0.25, 0.06);
    },
    set: () => {
      tone(330, 240, 0.28, 0.08);
      noise(1600, 1.2, 0.12, 0.04);
    },
    spike: (q) => {
      noise(5200, 0.4, 0.5 + q * 0.9, 0.022, 0.001); // 손바닥에 '짝' 붙는 소리
      tone(1100, 160, 0.25 + q * 0.3, 0.035, 'square');
      tone(240, 42, 1.1, 0.26 + q * 0.12);
      noise(2600, 0.5, 0.7 + q * 0.7, 0.045, 0.001);
      noise(1200, 0.6, 0.6 + q * 0.5, 0.13);
      noise(260, 0.7, 0.7, 0.3);
      if (q > 0.8) {
        tone(70, 32, 0.9, 0.45);
        noise(3800, 0.7, 0.3, 0.35, 0.05, 0.04);
      }
    },
    swing: () => noise(900, 0.9, 0.16, 0.16, 0.09),
    heavy: () => {
      tone(120, 48, 0.8, 0.22);
      noise(700, 0.8, 0.5, 0.1, 0.001);
    },
    tip: () => tone(420, 300, 0.25, 0.07),
    block: () => {
      tone(150, 60, 0.8, 0.2);
      noise(700, 0.7, 0.7, 0.14);
    },
    floor: (v = 5) => {
      const k = Math.min(1.5, 0.6 + v * 0.06);
      tone(130, 45, 0.7 * k, 0.2 * k);
      noise(420, 0.8, 0.45 * k, 0.16);
      if (v > 11) noise(1900, 0.6, 0.6, 0.07, 0.001);
    },
    // 우리 스파이크가 바닥에 꽂힌다
    slam: () => {
      noise(3000, 0.5, 0.9, 0.05, 0.001);
      tone(170, 34, 1.2, 0.42);
      noise(300, 0.6, 0.9, 0.4);
      tone(62, 30, 0.9, 0.6, 'sine', 0.03);
    },
    net: () => noise(2600, 0.8, 0.25, 0.22),
    whistle: (n = 1) => {
      for (let i = 0; i < n; i++) {
        const w = i * 0.24,
          d = i === n - 1 ? 0.38 : 0.13;
        tone(2350, 2300, 0.1, d, 'square', w);
        tone(2520, 2480, 0.08, d, 'square', w);
      }
    },
    slide: () => {
      noise(1500, 0.7, 0.34, 0.42, 0.03);
      tone(900, 420, 0.05, 0.3, 'triangle');
    },
    squeak: () => tone(1500 + Math.random() * 500, 2100, 0.035, 0.07, 'triangle'),
    ding: () => {
      tone(1568, 1572, 0.3, 0.16, 'triangle');
      tone(2349, 2354, 0.22, 0.3, 'sine', 0.03);
      noise(5200, 1, 0.12, 0.03, 0.001);
    },
    tick: () => {
      tone(988, 992, 0.24, 0.1, 'triangle');
      noise(3200, 1, 0.1, 0.03, 0.001);
    },
    dull: () => {
      tone(330, 262, 0.26, 0.13, 'triangle');
    },
    beat: (n) => {
      const f = [523, 659, 784][n];
      tone(f, f * 1.002, n === 2 ? 0.26 : 0.17, n === 2 ? 0.16 : 0.09, 'triangle');
    },
    toss: () => {
      [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.15, 0.13, 'triangle', i * 0.045));
    },
    heart: () => {
      tone(78, 46, 0.75, 0.13);
      tone(66, 40, 0.55, 0.14, 'sine', 0.17);
    },
    fire: () => {
      noise(500, 0.5, 0.8, 0.6, 0.02);
      noise(2200, 0.6, 0.4, 0.4, 0.03);
      tone(110, 38, 0.9, 0.55);
    },
    ready: () => tone(1180, 1190, 0.07, 0.04, 'sine'),
    full: () => {
      [659, 880, 1109, 1319].forEach((f, i) => tone(f, f * 1.01, 0.2, 0.2, 'triangle', i * 0.07));
    },
    ult: () => {
      tone(90, 340, 0.6, 0.5, 'sawtooth');
      noise(700, 0.6, 0.5, 0.5, 0.3);
      tone(1760, 1770, 0.25, 0.4, 'triangle', 0.4);
    },
    rise: () => {
      for (let i = 0; i < 4; i++) noise(600 + i * 400, 1.8, 0.2, 0.7, 0.35, Math.random() * 0.1);
    },
    good: () => {
      tone(880, 890, 0.16, 0.12, 'triangle');
      tone(1320, 1330, 0.16, 0.2, 'triangle', 0.07);
    },
    cheer: () => {
      for (let i = 0; i < 5; i++) noise(700 + i * 330, 2.2, 0.16, 1 + Math.random() * 0.6, 0.12, Math.random() * 0.15);
    },
    aww: () => {
      tone(330, 210, 0.12, 0.5, 'triangle');
    },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 0.3, 'triangle', i * 0.13)),
    clap: () => {
      for (const w of [0, 0.42, 0.84, 1.05, 1.26, 1.68, 1.89, 2.1, 2.31, 2.73])
        for (let i = 0; i < 4; i++) noise(1100 + Math.random() * 900, 1.3, 0.13, 0.05, 0.002, 0.3 + w + Math.random() * 0.03);
    },
    tap: () => tone(600, 700, 0.1, 0.05, 'triangle'),
  };
  return {
    start,
    crowd(v) {
      if (hum) hum.gain.setTargetAtTime(v * 0.16, ac.currentTime, 0.25);
    },
    play: (k, a) => {
      if (ac && on && ac.state === 'running') S[k](a);
    },
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      if (out) out.gain.value = on ? 0.6 : 0;
      try {
        localStorage.setItem('bm.snd', on ? '1' : '0');
      } catch {}
    },
  };
})();
