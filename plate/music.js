// 배경음악. 직접 쓴 악보 세 곡을 기기에서 한 번 연주해 두고(렌더링) 이어서 되풀이한다. 음원 파일이 없다
window.Music = (() => {
  'use strict';
  const RATE = 32000,
    TAIL = 1.5,
    STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = (n) => 440 * 2 ** ((STEP[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * +n.at(-1) - 57) / 12);
  const CH = {
    C: ['C3', 'E4', 'G4', 'C5'],
    G: ['G2', 'D4', 'G4', 'B4'],
    Am: ['A2', 'E4', 'A4', 'C5'],
    F: ['F2', 'F4', 'A4', 'C5'],
    Em: ['E2', 'E4', 'G4', 'B4'],
    Dm: ['D3', 'F4', 'A4', 'D5'],
    Bb: ['Bb2', 'F4', 'Bb4', 'D5'],
    A: ['A2', 'E4', 'A4', 'C#5'],
  };
  // 한 마디는 여덟 칸. '-' 는 앞 음을 끌고 '.' 는 쉰다
  const SONG = {
    title: {
      bpm: 118,
      soft: true,
      ch: 'F G Em Am Dm G C C F G Em Am Dm G C G',
      tune: `
      A4 - C5 - F5 - E5 C5 | D5 - B4 - G4 - . . | G4 B4 E5 - D5 - B4 - | C5 - - - A4 - . . | F4 - A4 - D5 - C5 A4 | B4 - D5 - G5 - F5 - | E5 - - D5 C5 - G4 - | C5 - - - . . G4 A4 |
      C5 - F5 - A5 - G5 F5 | G5 - D5 - B4 - D5 - | E5 - G5 - B4 - E5 - | C5 - - B4 A4 - . . | D5 - F5 - E5 D5 A4 - | G5 - - F5 D5 - B4 - | C5 - E5 - G5 - - - | D5 - B4 - G4 - . .`,
    },
    match: {
      bpm: 146,
      ch: 'C G Am F C G F G Am Em F C Dm Am F G',
      tune: `
      E5 . G5 . E5 D5 C5 - | D5 . B4 . G4 - B4 D5 | C5 . E5 . A5 - G5 E5 | F5 - - E5 C5 - . . | E5 . G5 . C5 D5 E5 - | G5 - D5 - B4 - D5 - | A4 C5 F5 - E5 - C5 - | D5 - - - G4 A4 B4 - |
      C5 - A4 C5 E5 - A5 - | G5 - E5 - B4 - - - | A4 - C5 F5 A5 - G5 F5 | E5 - C5 - G4 - - - | F5 . F5 E5 D5 - A4 - | C5 . C5 B4 A4 - E5 - | F5 - A5 - G5 F5 E5 C5 | D5 - G5 - B4 C5 D5 .`,
    },
    final: {
      bpm: 160,
      hard: true,
      ch: 'Am F G Em Am F Dm A',
      tune: `
      A4 - C5 - E5 - - D5 | C5 - A4 - F5 - E5 - | D5 - B4 - G5 - - F5 | E5 - - - B4 - D5 - | A5 - - G5 E5 - C5 - | F5 - E5 - C5 - A4 - | D5 - F5 - A5 - G5 F5 | E5 - C#5 - A4 - C#5 .`,
    },
  };
  const length = (s) => (s.ch.split(' ').length * 4 * 60) / s.bpm;
  // 네 마디씩 나눠 연주해 겹친다. 한꺼번에 하면 기다리는 음표가 쌓여 몇 배 느리다
  async function render(s) {
    const n = Math.round(length(s) * RATE),
      o = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: RATE }),
      all = s.ch.split(' ').length;
    for (let k = 0; k < all; k += 4) {
      const b = await part(s, k, 4),
        at = Math.round(((k * 240) / s.bpm) * RATE);
      for (let c = 0; c < 2; c++) {
        const a = b.getChannelData(c),
          d = o.getChannelData(c);
        for (let i = 0; i < a.length; i++) d[(at + i) % n] += a[i];
      }
      await new Promise((q) => setTimeout(q, 0));
    }
    return o;
  }
  function part(s, from, count) {
    const len = (count * 240) / s.bpm,
      ac = new OfflineAudioContext(2, Math.ceil((len + TAIL) * RATE), RATE),
      e8 = 30 / s.bpm,
      bars = s.ch.split(' ').slice(from, from + count),
      mix = ac.createGain();
    mix.connect(ac.destination);
    const nz = ac.createBuffer(1, RATE, RATE),
      nd = nz.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < RATE; i++) {
      seed = (seed * 16807) % 2147483647;
      nd[i] = seed / 1073741824 - 1;
    }
    const bus = (v, pan) => {
      const g = ac.createGain();
      g.gain.value = v;
      if (pan && ac.createStereoPanner) {
        const p = ac.createStereoPanner();
        p.pan.value = pan;
        g.connect(p);
        p.connect(mix);
      } else g.connect(mix);
      return g;
    };
    const drum = bus(s.soft ? 0.42 : 0.6),
      bass = bus(s.soft ? 0.2 : 0.17),
      left = bus(0.16, -0.55),
      right = bus(0.16, 0.55),
      lead = bus(s.soft ? 0.3 : 0.34),
      bell = bus(0.15, 0.3);
    const echo = ac.createDelay(1),
      fb = ac.createGain();
    echo.delayTime.value = e8 * 3;
    fb.gain.value = 0.26;
    lead.connect(echo);
    bell.connect(echo);
    echo.connect(fb);
    fb.connect(echo);
    {
      const w = ac.createGain();
      w.gain.value = 0.28;
      echo.connect(w);
      w.connect(mix);
    }
    const env = (t, d, a, v, to, rel = 0.05) => {
      const g = ac.createGain(),
        h = Math.max(a + 0.005, d);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + a);
      g.gain.linearRampToValueAtTime(v * 0.65, t + h);
      g.gain.linearRampToValueAtTime(0, t + h + rel);
      g.connect(to);
      return g;
    };
    const osc = (type, f, t, d, to, det = 0) => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(to);
      o.start(t);
      o.stop(t + d);
      return o;
    };
    const low = (f0, f1, t, d, q, to) => {
      const b = ac.createBiquadFilter();
      b.type = 'lowpass';
      b.Q.value = q;
      b.frequency.setValueAtTime(f0, t);
      b.frequency.exponentialRampToValueAtTime(f1, t + d);
      b.connect(to);
      return b;
    };
    const hiss = (t, d, f, type, v) => {
      const n = ac.createBufferSource(),
        b = ac.createBiquadFilter(),
        g = ac.createGain();
      n.buffer = nz;
      b.type = type;
      b.frequency.value = f;
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + d);
      n.connect(b);
      b.connect(g);
      g.connect(drum);
      n.start(t, (t * 7.3) % 0.5);
      n.stop(t + d + 0.01);
    };
    const kick = (t) => {
      const g = ac.createGain(),
        o = osc('sine', 150, t, 0.26, g);
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
      g.gain.setValueAtTime(0.85, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      g.connect(drum);
    };
    const snare = (t, v = 1) => {
      hiss(t, 0.16, 1700, 'highpass', 0.34 * v);
      const g = ac.createGain(),
        o = osc('triangle', 220, t, 0.12, g);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.1);
      g.gain.setValueAtTime(0.24 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      g.connect(drum);
    };
    const clap = (t) => {
        for (const w of [0, 0.012, 0.026]) hiss(t + w, 0.09, 1500, 'bandpass', 0.3);
      },
      hat = (t, v) => hiss(t, 0.045, 7500, 'highpass', v);
    // 주선율: 살짝 어긋난 톱니파 두 줄에 떨림을 준 관악기 소리
    const sing = (n, t, d) => {
      const f = hz(n),
        g = env(t, d * 0.92, 0.018, 1, lead, 0.07),
        b = low(s.soft ? 1700 : 3600, s.soft ? 1000 : 1900, t, Math.max(0.12, d), 1, g),
        l = ac.createOscillator(),
        a = ac.createGain();
      l.frequency.value = 5.6;
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(d > 0.35 ? 9 : 0, t + 0.3);
      l.connect(a);
      l.start(t);
      l.stop(t + d + 0.1);
      for (const [w, q] of s.soft
        ? [
            ['triangle', 0],
            ['square', 4],
          ]
        : [
            ['sawtooth', -7],
            ['sawtooth', 7],
          ])
        a.connect(osc(w, f, t, d + 0.1, b, q).detune);
    };
    const tune = s.tune
      .split('|')
      .slice(from, from + count)
      .flatMap((b) => b.trim().split(/\s+/));
    for (let i = 0; i < tune.length; i++)
      if (!/^[-.]/.test(tune[i])) {
        let n = 1;
        while (tune[i + n] === '-') n++;
        sing(tune[i], i * e8, n * e8);
      }
    bars.forEach((c, k) => {
      const t0 = k * 8 * e8,
        [root, ...up] = CH[c],
        r = hz(root) / (root.at(-1) === '3' ? 2 : 1),
        last = (k + from) % 8 === 7;
      for (let i = 0; i < 8; i++) {
        const t = t0 + i * e8;
        if (s.soft ? /[036]/.test(i) : true) {
          const d = e8 * (s.soft ? 1.7 : 0.82),
            g = env(t, d, 0.006, 0.9, bass, 0.03),
            b = low(s.soft ? 700 : 1300, 260, t, d, 2, g),
            f = r * (!s.soft && i % 4 === 3 ? 2 : 1);
          osc('sawtooth', f, t, d + 0.05, b);
          osc('sine', f, t, d + 0.05, g);
        }
        {
          const g = env(t, e8 * 0.3, 0.003, s.hard ? 0.5 : 0.8, bell, 0.16),
            f = hz(up[[0, 1, 2, 1, 0, 2, 1, 2][i]]) * 2;
          osc('sine', f, t, 0.5, g);
          osc('triangle', f, t, 0.5, g);
        }
        if (s.soft ? i % 4 === 2 : /[0236]/.test(i))
          for (const [B, det] of [
            [left, -9],
            [right, 9],
          ])
            for (const n of up) {
              const d = e8 * (s.soft ? 0.7 : i === 6 ? 1.6 : 0.6);
              osc(
                s.soft ? 'triangle' : 'sawtooth',
                hz(n) / 2,
                t,
                d + 0.06,
                low(s.soft ? 2400 : 2800, 900, t, d, 0.8, env(t, d, 0.006, 0.55, B, 0.04)),
                det,
              );
            }
        if (s.soft) {
          if (i % 4 === 0) kick(t);
          if (i % 4 === 2) clap(t);
          hat(t, i % 2 ? 0.1 : 0.05);
        } else {
          if (s.hard ? i % 2 === 0 : /[0345]/.test(i) && i !== 4) kick(t);
          if (i % 4 === 2) {
            snare(t);
            clap(t);
          }
          hat(t, i % 2 ? 0.16 : 0.09);
          if (s.hard) hat(t + e8 / 2, 0.07);
        }
        if (last && i > 5) {
          snare(t, 0.6);
          snare(t + e8 / 2, 0.8);
        }
      }
      if ((k + from) % 8 === 0) hiss(t0, 1.1, 5200, 'highpass', s.soft ? 0.09 : 0.2);
    });
    return ac.startRendering(); // 끝에 남은 울림은 다음 네 마디(맨 끝은 맨 앞)에 겹쳐진다
  }

  let ac = null,
    out = null,
    want = null,
    now = null,
    busy = false,
    low1 = false,
    on = true,
    tense = 0;
  const buf = {};
  try {
    on = localStorage.getItem('pb.mus') !== '0';
  } catch {}
  const level = () => {
    if (out) out.gain.setTargetAtTime(on ? (low1 ? 0.1 : 0.42) : 0, ac.currentTime, 0.12);
  };
  function fade() {
    if (!now) return;
    const { src, g } = now,
      t = ac.currentTime;
    g.gain.setTargetAtTime(0, t, 0.14);
    src.stop(t + 1);
    now = null;
  }
  async function go() {
    if (!on || !want) return;
    if (ac && buf[want] && !(now && now.k === want)) {
      fade();
      const src = ac.createBufferSource(),
        g = ac.createGain();
      src.buffer = buf[want];
      src.loop = true;
      g.gain.setValueAtTime(0, ac.currentTime);
      g.gain.setTargetAtTime(1 + tense * 0.3, ac.currentTime, 0.06);
      src.connect(g);
      g.connect(out);
      src.start();
      now = { k: want, src, g };
    }
    if (busy) return;
    const k = buf[want] ? Object.keys(SONG).find((q) => !buf[q]) : want;
    if (!k) return;
    busy = true;
    try {
      buf[k] = await render(SONG[k]);
    } catch (e) {
      console.warn('배경음악을 만들지 못했습니다', e);
      want = null;
    }
    busy = false;
    go();
  }
  return {
    attach(ctx, dest) {
      ac = ctx;
      out = ac.createGain();
      out.gain.value = 0;
      out.connect(dest);
      level();
      go();
    },
    play(k) {
      want = k;
      go();
    },
    warm() {
      go();
    },
    duck(v) {
      low1 = v;
      level();
    },
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      try {
        localStorage.setItem('pb.mus', on ? '1' : '0');
      } catch {}
      if (!ac) return;
      level();
      if (on) go();
      else fade();
    },
    get now() {
      return now && now.k;
    },
    dip() {
      if (!ac || !on) return;
      const t = ac.currentTime;
      out.gain.setTargetAtTime(0.12, t, 0.01);
      out.gain.setTargetAtTime(low1 ? 0.1 : 0.42, t + 0.14, 0.12);
    },
    render,
    SONG,
    tension(v) {
      if (Math.abs(v - tense) < 0.02 && !(v === 0 && tense)) return;
      tense = v;
      if (now && ac) now.g.gain.setTargetAtTime(1 + v * 0.3, ac.currentTime, 0.4);
    }, // 랠리가 길어지면 조금 커진다. 빠르기는 바꾸지 않는다: 랠리가 끝날 때 느려지는 것처럼 들린다
  };
})();
