// 배구 교실: 기술마다 보기, 해 보기, 퀴즈, 체육 시간 순서로 배운다. 여기에는 글과 '코치'만 있고 화면은 game.js 가 그린다
const School = (() => {
  'use strict';

  // see: [자세, 한 문장, 짚어 줄 곳, 공이 있는 곳, 몸을 돌린 정도, 앞 자세, 뜬 높이]
  // cue: 해 보기에서 기다릴 때와 잘했을 때 보여 주는 말. quiz: [물음, 고를 것(첫째가 답), 까닭]. pic 은 두 선수의 자세를 보고 고른다(첫째가 답)
  const CH = {
    recv: {
      name: '리시브',
      key: '팔은 곧게, 무릎은 낮게',
      what: '넘어온 공을 받아 세터에게 보내요',
      see: [
        ['bump', '무릎을 굽혀 낮게 서요', 'knee', '', 0.75, 'stand'],
        ['bump', '두 팔을 곧게 모아 손목 위 팔 안쪽으로 받아요', 'arm', 'arm', 0.75, 'ready'],
        ['bumpUp', '팔은 휘두르지 말고 다리를 펴며 보내요', 'knee', 'up', 0.75, 'bump'],
      ],
      wait: '무릎을 낮추고 공을 봐요',
      good: ['팔 안쪽에 맞았어요!', '팔이 곧아요!', '세터에게 갔어요!', '완벽한 리시브!'],
      pic: ['리시브 자세는 누구일까요?', 'bump', 'set'],
      quiz: ['공을 어디로 받을까요?', ['손목 위 팔 안쪽', '손바닥', '주먹'], '팔 안쪽은 넓고 평평해서 공이 똑바로 가요'],
      real: ['내 공이면 "마이!" 하고 크게 외쳐요', '공이 오기 전에 발이 먼저 움직여요', '시계와 반지는 빼고 해요'],
    },
    set: {
      name: '토스',
      key: '이마 위에서 손가락으로',
      what: '때리기 좋게 공을 높이 띄워 줘요',
      see: [
        ['ready', '공이 떨어질 자리로 먼저 가요', 'feet', 'high', 0.6, 'stand'],
        ['set', '이마 위에서 두 손으로 공 모양을 만들어요', 'hands', 'over', 0.6, 'ready'],
        ['setUp', '손가락으로 받아 온몸을 펴며 밀어요', 'hands', 'over2', 0.6, 'set'],
      ],
      wait: '공 밑으로 가서 이마 위를 봐요',
      good: ['손가락으로 톡!', '높이 떴어요!', '때리기 좋아요!', '멋진 세터!'],
      pic: ['토스 자세는 누구일까요?', 'set', 'bump'],
      quiz: ['공을 손으로 잡았다가 던지면?', ['반칙이에요', '괜찮아요'], '배구공은 잡지 않고 바로 튕겨 보내요'],
      real: ['엄지와 검지로 세모를 만들고 그 사이로 공을 봐요', '손바닥이 아니라 손가락에 닿아요', '손톱은 짧게 깎고 와요'],
    },
    serve: {
      name: '서브',
      key: '끝줄 뒤에서, 팔은 아래에서 위로',
      what: '끝줄 뒤에서 공을 쳐서 경기를 시작해요',
      see: [
        ['hold', '공을 허리 앞에 들고 한 발을 앞에 놓아요', 'ball', 'held', -0.7, 'stand'],
        ['underWind', '치는 팔을 뒤로 곧게 빼요', 'handR', 'held', -0.7, 'hold'],
        ['underHit', '공을 살짝 놓으며 아래에서 위로 쳐요', 'handR', 'hit', -0.7, 'underWind'],
      ],
      wait: '바늘이 빨간 칸에 올 때까지 기다려요',
      good: ['네트를 넘었어요!', '아래에서 위로!', '멋진 서브!', '완벽한 서브!'],
      pic: ['언더핸드 서브는 누구일까요?', 'underWind', 'wind'],
      quiz: ['서브할 때 끝줄을 밟으면?', ['반칙이에요', '괜찮아요'], '공을 치기 전에는 끝줄 뒤에 있어야 해요'],
      real: ['처음에는 언더핸드로 넘기는 연습부터 해요', '세게보다 정확하게 쳐요', '앞에 사람이 없는지 보고 쳐요'],
    },
    spike: {
      name: '스파이크',
      key: '가장 높은 곳에서 손바닥으로',
      what: '뛰어올라 상대 코트로 세게 때려요',
      see: [
        ['crouch', '달려와서 두 팔을 뒤로 빼요', 'hands', '', 0.9, 'stand'],
        ['wind', '뛰어올라 팔꿈치를 높이 들어요', 'elbow', 'top', 0.6, 'crouch', 0.3],
        ['smash', '가장 높은 곳에서 손바닥으로 때려요', 'handR', 'palm', 0.6, 'wind', 0.38],
        ['crouch', '두 발로, 무릎을 굽혀 내려와요', 'knee', '', 0.75, 'follow'],
      ],
      wait: '토스를 끝까지 봐요',
      good: ['높은 곳에서 팡!', '팔꿈치가 높아요!', '시원해요!', '멋진 공격수!'],
      pic: ['때리기 바로 전 자세는 누구일까요?', 'wind', 'block'],
      quiz: ['공을 언제 때릴까요?', ['가장 높이 떴을 때', '내려온 다음', '뛰기 전'], '높은 데서 때려야 네트를 넘기기 쉬워요'],
      real: ['공 없이 달리고 뛰는 것부터 연습해요', '두 발로 내려와야 무릎을 다치지 않아요', '네트를 건드리면 반칙이에요'],
    },
    block: {
      name: '블로킹',
      key: '공보다 때리는 사람을 보기',
      what: '네트 앞에서 뛰어 상대 공격을 막아요',
      see: [
        ['ready', '네트 앞에서 무릎을 굽히고 기다려요', 'knee', '', 0.6, 'stand'],
        ['crouch', '때리는 사람의 몸과 팔을 보고 뛸 준비를 해요', 'eye', '', 0.6, 'ready'],
        ['block', '상대보다 조금 늦게 뛰어 두 팔을 쭉 뻗어요', 'hands', 'wall', 0.6, 'crouch', 0.36],
      ],
      wait: '때리는 사람을 봐요',
      good: ['벽이 됐어요!', '잘 읽었어요!', '두 팔이 쭉!', '철벽 블로킹!'],
      pic: ['블로킹은 누구일까요?', 'block', 'wind'],
      quiz: ['블로킹 다음에 우리 팀은 몇 번 더 칠 수 있을까요?', ['세 번', '두 번', '한 번'], '블로킹은 횟수에 넣지 않아요'],
      real: ['두 손을 어깨 위로 들고 기다려요', '손가락을 쫙 펴고 힘을 줘요', '상대 서브는 블로킹할 수 없어요'],
    },
    flow: {
      name: '세 번 안에',
      key: '리시브, 토스, 스파이크',
      what: '배운 기술을 이어서 세 번 안에 넘겨요',
      see: [
        ['bump', '하나! 리시브로 세터에게', 'arm', 'arm', 0.5, 'ready'],
        ['set', '둘! 토스로 높이', 'hands', 'over', 0.5, 'ready'],
        ['smash', '셋! 스파이크로 상대 코트에', 'handR', 'palm', 0.5, 'wind'],
      ],
      wait: '하나! 받아서 세터에게',
      good: ['하나, 둘, 셋!', '척척 이어졌어요!', '한 팀이에요!'],
      quiz: [
        '우리 팀은 공을 몇 번 안에 넘겨야 할까요?',
        ['세 번', '두 번', '다섯 번'],
        '세 번 안에 넘겨요. 블로킹은 세지 않아요',
      ],
      quiz2: ['공이 선에 닿으면?', ['인이에요', '아웃이에요'], '선도 코트예요. 조금만 닿아도 인이에요'],
      quiz3: [
        '한 사람이 이어서 두 번 치면?',
        ['반칙이에요', '괜찮아요'],
        '다음에는 다른 친구가 쳐야 해요. 블로킹한 사람만 바로 또 칠 수 있어요',
      ],
      real: [
        '누가 받을지 서로 이름을 불러요',
        '실수한 친구에게 "괜찮아!" 해 줘요',
        '상대가 서브한 공에서 점수를 따면 시계 방향으로 한 자리씩 돌아요',
      ],
    },
    dump: {
      name: '2단 공격',
      more: 1,
      key: '토스하는 척, 톡!',
      what: '토스하는 척하다 두 번째에 바로 넘겨요',
      see: [
        ['set', '토스와 똑같은 자세로 공 밑에 가요', 'hands', 'over', 0.6, 'ready'],
        ['tip', '마지막에 빈 곳으로 톡 밀어 넣어요', 'handR', 'palm', 0.6, 'set'],
      ],
      wait: '토스하는 척 기다려요',
      good: ['감쪽같아요!', '빈 곳에 톡!', '속았어요!', '똑똑한 세터!'],
      quiz: [
        '2단 공격은 언제 잘 통할까요?',
        ['상대가 스파이크를 기다릴 때', '상대가 네트 앞에 모였을 때'],
        '예상하지 못한 공은 받기 어려워요',
      ],
      real: ['토스를 잘하게 된 다음에 해 봐요', '너무 자주 쓰면 상대가 알아채요'],
    },
    direct: {
      name: '다이렉트',
      more: 1,
      key: '넘어온 공을 바로 팡!',
      what: '상대가 잘못 받아 넘어온 공을 바로 때려요',
      see: [
        ['ready', '넘어올 것 같으면 네트 앞으로 가요', 'feet', 'high', 0.6, 'stand'],
        ['smash', '공이 높이 있을 때 뛰어 바로 때려요', 'handR', 'palm', 0.6, 'wind', 0.38],
      ],
      wait: '넘어오는 공을 봐요',
      good: ['바로 팡!', '빨랐어요!', '기회를 잡았어요!', '번개 같아요!'],
      quiz: [
        '넘어온 공을 바로 때려도 될까요?',
        ['네, 괜찮아요', '아니요, 세 번 쳐야 해요'],
        '세 번은 가장 많이 칠 수 있는 수예요. 한 번에 넘겨도 돼요',
      ],
      real: ['네트를 건드리지 않게 짧게 때려요', '자신이 없으면 받아서 이어 가요'],
    },
  };
  const ORDER = ['recv', 'set', 'serve', 'spike', 'block', 'flow'],
    MORE = ['dump', 'direct'];

  // 해 보기의 코치. 처음에는 누를 때가 되면 시간을 멈추고 기다려 준다. 그다음은 느리게, 마지막은 진짜 빠르기
  const STEP = (k) => (k === 'flow' ? [0, 1, 2] : [0, 1, 2, 2]);
  class Coach {
    constructor(k) {
      this.k = k;
      this.plan = STEP(k);
      this.at = 0; // 지금까지 된 횟수
      this.lv = 0;
      this.miss = 0; // 이어서 안 된 횟수
      this.tries = 0;
      this.w = 0; // 마지막으로 누른 것이 일렀나(1) 늦었나(-1)
      this.wait = '';
      this.dir = 0;
      this.down = { hit: false, tip: false };
    }
    get done() {
      return this.at >= this.plan.length;
    }
    // 지금 해야 할 것: hit, tip, stick, 또는 없음
    due(m, x) {
      const me = m.players[0],
        pl = m.plan;
      if (m.phase === 'serve') return m.gauge >= 0.75 && m.gauge <= 0.8 && !m.go ? 'hit' : '';
      if (m.phase !== 'rally' || !pl) return '';
      if (this.k === 'block') {
        if (me.guard) {
          const c = pl.course;
          this.dir = c ? c.tell : 0;
          return c && pl.tc - m.time < 0.25 && (Math.abs(x) < 0.35 || Math.sign(x) !== c.tell) ? 'stick' : '';
        }
        return m.canBlock(me) && pl.tc - m.time < 1.1 ? 'hit' : '';
      }
      const c = m.cue(0);
      if (!c || c.armed || c.out) return '';
      if (c.type === 'attack' && me.y > 0 ? c.lead > 0.1 : c.in > 0.03) return '';
      return this.k === 'dump' && c.type === 'set' ? 'tip' : 'hit';
    }
    // 첫 공에서는 때가 되기 전에 눌러도 못 들은 척한다. 다른 단추도 막는다
    input(i, m) {
      const o = { ...i, jump: false };
      for (const k of ['hit', 'tip']) {
        const fresh = i[k] && !this.down[k];
        this.down[k] = !!i[k];
        o[k] =
          fresh &&
          k === (this.k === 'dump' ? 'tip' : 'hit') &&
          (this.lv > 0 || (m.phase === 'serve' && m.gauge < 0) || this.due(m, i.x) === k);
      }
      return o;
    }
    // 시간이 흐르는 빠르기를 고쳐 준다. dt 화면의 시간, sim 게임이 정한 빠르기
    pace(sim, dt, m, x) {
      const d = this.due(m, x);
      this.wait = this.lv && d !== 'stick' ? '' : d;
      if (this.lv === 0 && d) return 0;
      return this.lv === 0 ? sim * 0.8 : this.lv === 1 ? Math.min(sim, dt * 0.55) : sim;
    }
    // 공 하나가 끝났다. 두 번 이어서 안 되면 한 단계 쉽게 해 준다
    result(ok) {
      this.tries++;
      if (ok) {
        this.at++;
        this.miss = 0;
      } else this.miss++;
      const to = this.plan[Math.min(this.at, this.plan.length - 1)];
      this.lv = this.miss ? Math.max(0, to - Math.floor(this.miss / 2)) : to;
    }
  }
  return { CH, ORDER, MORE, Coach };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = School;
