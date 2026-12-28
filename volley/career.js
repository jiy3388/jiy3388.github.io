// 대회와 꾸미기. 화면을 모르는 자료와 계산이다. 기록은 이 기기에만 남는다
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
  const BALL = [
    ['기본', ['#ffcc0a', '#082b9e']],
    ['딸기', ['#ffd9e6', '#e0245e']],
    ['수박', ['#ff4d4d', '#0f7a3c']],
    ['황금', ['#ffe27a', '#a86a00']],
  ];
  const FX = [
    ['기본', null],
    ['벚꽃', ['#7a1f4d', '#ff9ec7', '#fff0f6']],
    ['은하수', ['#0a0833', '#8d6bff', '#a8f0ff']],
    ['황금', ['#4a2500', '#ffc21f', '#fff7c2']],
  ];
  // 처음 여섯 벌 뒤에 붙는 유니폼
  const KITX = [
    ['기본', null],
    ['별밤', { base: '#141a4a', trim: '#8fe3ff', short: '#0c1030', pat: 1 }],
    ['노을', { base: '#ff7f6b', trim: '#5a1a5e', short: '#5a1a5e', pat: 2 }],
  ];
  const EMPTY = () => ({ ball: 0, fx: 0, round: 0, lost: 0, cups: 0 });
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
    for (const k of ['lost', 'cups']) c[k] = int(o[k], 0, 99999);
    c.round = int(o.round, 0, CUP.length - 1);
    c.ball = int(o.ball, 0, BALL.length - 1);
    c.fx = int(o.fx, 0, FX.length - 1);
    return c;
  }
  // 대회 한 경기가 끝났다. champ: 우승, clean: 한 번도 안 지고 우승
  function match(c, win) {
    let champ = false,
      clean = false;
    if (!win) c.lost++;
    else if (c.round === CUP.length - 1) {
      champ = true;
      clean = !c.lost;
      c.cups++;
      c.round = c.lost = 0;
    } else c.round++;
    return { champ, clean };
  }
  const api = { CUP, BALL, FX, KITX, load, match };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Career = api;
})(typeof self !== 'undefined' ? self : this);
