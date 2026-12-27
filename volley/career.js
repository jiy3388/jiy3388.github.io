// 대회와 선수 키우기. 화면을 모르는 자료와 계산이다. 기록은 이 기기에만 남는다
(function (root) {
  'use strict';
  // 네 팀이 저마다 다른 배구를 한다. style 은 engine.js 가 읽는다
  const CUP = [
    {
      round: '예선',
      name: '번개여고',
      short: '번개',
      say: '속공이 빠른 팀',
      tip: '오픈은 드물어요. 토스와 함께 네트 앞에서 막아요',
      style: { quick: 0.85, back: 0.05, skill: -0.05 },
      kit: { base: '#ffe14d', trim: '#22242c', short: '#22242c', line: '#fff6c0', num: '#22242c', pat: 1 },
      color: '#8a6a00',
    },
    {
      round: '8강',
      name: '철벽여고',
      short: '철벽',
      say: '블로킹과 수비가 단단한 팀',
      tip: '속공과 페인트를 섞어 블로커를 흔들어요',
      style: { quick: 0.1, back: 0.1, block: 1.45, dig: 0.6, skill: 0.06 },
      kit: { base: '#8b98a8', trim: '#1d2a3a', short: '#1d2a3a', line: '#dfe7ef', num: '#ffffff', pat: 2 },
      color: '#46566a',
    },
    {
      round: '4강',
      name: '돌풍여고',
      short: '돌풍',
      say: '강한 서브와 백어택이 무서운 팀',
      tip: '뒤로 물러나 서브부터 잘 받아요',
      style: { quick: 0.1, back: 0.45, serve: 0.7, power: 1.06, skill: 0.1 },
      kit: { base: '#159a9c', trim: '#ffffff', short: '#0b3f45', line: '#b8f0ee', num: '#ffffff', pat: 2 },
      color: '#0d7476',
    },
    {
      round: '결승',
      name: '황제여고',
      short: '황제',
      say: '무엇이든 잘하고 필살기도 쓰는 팀',
      tip: '주장이 필살기를 모아요. 반짝이면 뒤에서 받을 준비를 해요',
      style: { quick: 0.25, back: 0.2, serve: 0.3, block: 1.15, dig: 0.75, power: 1.08, skill: 0.17, ult: 'ace' },
      kit: { base: '#1b1b22', trim: '#e6b422', short: '#111116', line: '#e6b422', num: '#e6b422', pat: 1 },
      color: '#1b1b22',
    },
  ];
  const UP = [
      ['jump', '점프', '더 높이 떠서 블로킹에 덜 걸려요'],
      ['power', '힘', '스파이크와 서브가 빨라져요'],
      ['dig', '수비', '리시브가 쉬워지고 우리 팀 모두 빨리 움직여요'],
    ],
    MAX = 5,
    cost = (l) => 3 + l * 2;
  const BALL = [
    ['기본', 0, ['#ffcc0a', '#082b9e']],
    ['딸기', 8, ['#ffd9e6', '#e0245e']],
    ['수박', 8, ['#ff4d4d', '#0f7a3c']],
    ['황금', 15, ['#ffe27a', '#a86a00']],
  ];
  const FX = [
    ['기본', 0, null],
    ['벚꽃', 12, ['#7a1f4d', '#ff9ec7', '#fff0f6']],
    ['은하수', 12, ['#0a0833', '#8d6bff', '#a8f0ff']],
    ['황금', 20, ['#4a2500', '#ffc21f', '#fff7c2']],
  ];
  // 별로 여는 유니폼. 처음 여섯 벌은 언제나 그냥 입는다
  const KITX = [
    ['기본', 0, null],
    ['별밤', 10, { base: '#141a4a', trim: '#8fe3ff', short: '#0c1030', pat: 1 }],
    ['노을', 10, { base: '#ff7f6b', trim: '#5a1a5e', short: '#5a1a5e', pat: 2 }],
  ];
  const LIST = { ball: BALL, fx: FX, kit: KITX },
    TIER = [50, 75, 90],
    tier = (v) => TIER.filter((t) => v >= t).length;
  const EMPTY = () => ({
    star: 0,
    up: { jump: 0, power: 0, dig: 0 },
    ball: 0,
    fx: 0,
    kit: 0,
    own: { ball: [0], fx: [0], kit: [0] },
    round: 0,
    lost: 0,
    cups: 0,
  });
  const int = (v, a, b) => {
    v = Math.floor(+v);
    return v >= a && v <= b ? v : a;
  };
  // 저장된 값이 깨져 있어도 쓸 수 있는 값만 골라 되살린다
  function load(text) {
    const c = EMPTY();
    let o;
    try {
      o = JSON.parse(text);
    } catch {}
    if (!o || typeof o !== 'object') return c;
    for (const k of ['star', 'lost', 'cups']) c[k] = int(o[k], 0, 99999);
    c.round = int(o.round, 0, CUP.length - 1);
    for (const [k] of UP) c.up[k] = int(o.up && o.up[k], 0, MAX);
    for (const [k, L] of Object.entries(LIST)) {
      const w = o.own && Array.isArray(o.own[k]) ? o.own[k] : [];
      c.own[k] = L.map((_, i) => i).filter((i) => !i || w.includes(i));
      const n = int(o[k], 0, L.length - 1);
      c[k] = c.own[k].includes(n) ? n : 0;
    }
    return c;
  }
  const grow = (c, k) => {
    const l = c.up[k];
    if (l >= MAX || c.star < cost(l)) return false;
    c.star -= cost(l);
    c.up[k]++;
    return true;
  };
  const wear = (c, k, i) => {
    const L = LIST[k];
    if (!c.own[k].includes(i)) {
      if (c.star < L[i][1]) return false;
      c.star -= L[i][1];
      c.own[k].push(i);
    }
    c[k] = i;
    return true;
  };
  // 별: 이기면 쉬움 2, 보통 3, 어려움 4. 져도 1. 대회는 하나 더, 우승하면 다섯 더
  function match(c, win, level, cup) {
    const base = { easy: 2, normal: 3, hard: 4 }[level] || 2;
    let star = win ? base + (cup ? 1 : 0) : 1,
      champ = false,
      clean = false;
    if (cup) {
      if (!win) c.lost++;
      else if (c.round === CUP.length - 1) {
        champ = true;
        clean = !c.lost;
        star += clean ? 8 : 5;
        c.cups++;
        c.round = c.lost = 0;
      } else c.round++;
    }
    c.star += star;
    return { star, champ, clean };
  }
  const api = { CUP, UP, MAX, cost, BALL, FX, KITX, tier, load, grow, wear, match };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Career = api;
})(typeof self !== 'undefined' ? self : this);
