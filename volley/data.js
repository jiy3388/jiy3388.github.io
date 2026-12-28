// 게임에 나오는 글, 색, 자세 이름. 계산이나 화면 코드는 없다
const GameData = (() => {
  'use strict';

  // 우리 유니폼. 첫 벌은 선수마다 다른 원래 옷이고, 뒤의 두 벌은 별로 연다
  const KIT = [
    { own: 1, base: '#2c3860', trim: '#c22f3e', short: '#2c3860', pat: 0 },
    { base: '#00915f', trim: '#ffd21f', short: '#12352a', pat: 0 },
    { base: '#e2482f', trim: '#ffffff', short: '#2a1614', pat: 1 },
    { base: '#5b3aa8', trim: '#ffb03a', short: '#1e1530', pat: 2 },
    { base: '#ffffff', trim: '#00915f', short: '#12352a', pat: 1 },
    { base: '#23262e', trim: '#ff9d2e', short: '#15171c', pat: 2 },
  ].concat(Career.KITX.slice(1).map((k) => k[1]));

  // 보통 경기의 상대 유니폼
  const FOE = { base: '#f4f3f6', trim: '#6a3fa6', short: '#4a2c78', line: '#c9b4e6', num: '#5a3494', pat: 0 };

  // 서브 기술: 값, 이름, 설명
  const SERVES = [
    ['under', '언더핸드', '실수가 적어요'],
    ['float', '플로터', '옆으로 흔들려요'],
    ['drive', '드라이브', '빠르게 뚝 떨어져요'],
    ['jump', '스카이', '달려와 뛰어 쳐요'],
  ];

  // 공격 고르기: 값, 이름, 고른 뒤에 보여 주는 말
  const CALLS = [
    ['quick', '속공', '세터보다 먼저 뛰어 짧은 토스를 바로 때려요'],
    ['open', '오픈', '높은 토스! 보고 때려요'],
    ['back', '백어택', '뒤에서 뛰어 세게 때려요'],
  ];

  // 필살기: 선수 차례대로 이름과 설명
  const SKILL = [
    ['천둥 스파이크', '블로킹을 뚫는 가장 빠른 스파이크'],
    ['유성 스파이크', '네트를 넘자마자 뚝 떨어져요'],
    ['회오리 스파이크', '네트를 넘으며 옆으로 크게 휘어요'],
    ['대포 스파이크', '받아도 튕겨 나가는 묵직한 스파이크'],
  ];

  // 필살기 장면의 색 셋과 배경 무늬
  const AURA = {
    ace: ['#2a0a5e', '#ffd21f', '#ffffff', 0],
    setter: ['#061a55', '#59c8ff', '#ffffff', 1],
    libero: ['#00463a', '#4dffa6', '#fff27a', 2],
    middle: ['#5a0a08', '#ff7a1a', '#ffe08a', 3],
  };

  // 연습 이름
  const NAME = {
    recv: '리시브',
    set: '토스',
    spike: '스파이크',
    serve: '서브',
    block: '블로킹',
    dump: '2단 공격',
    direct: '다이렉트',
  };

  // 상대 실력
  const LEVEL_NAME = { easy: '쉬움', normal: '보통', hard: '어려움' };

  // 선수마다 다른 소개 자세(players.js). 뒤에 A 는 평소, B 는 고른 순간
  const STANCE = ['ace', 'set', 'lib', 'mid'];

  return { STANCE, KIT, FOE, SERVES, CALLS, SKILL, AURA, NAME, LEVEL_NAME };
})();
