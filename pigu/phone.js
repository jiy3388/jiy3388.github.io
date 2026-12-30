// 휴대폰: 이름을 넣고 들어와 조종기가 된다
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), msg = (s) => ($('join-msg').textContent = s);
  let room = null, slot = -1, look = 0, name = '', host = null, bits = -1, phase = '', q = 0, dir = -1, wind = 0, sent = 0, again = 0, heard = 0, pad = null, tick = 0, seen = '';
  const store = (k, v) => {
    try {
      if (v === undefined) return sessionStorage[k] || '';
      sessionStorage[k] = v;
    } catch {
      return '';
    }
  };
  function enter(code) {
    Sfx.start();
    msg('방을 찾는 중…');
    $('join-form').querySelector('.go').disabled = true;
    // 새로고침해도 같은 자리로 돌아온다
    let id = store('piguCode') === code && store('piguId');
    if (!id) store('piguId', (id = Net.uid())), store('piguCode', code), store('piguQ', '0');
    q = Date.now() % 1e9;
    slot = -1;
    host = null;
    bits = -1;
    phase = seen = '';
    const start = performance.now();
    room = new Net.Room({ code, host: false, id, on: hear, up: hi, fail: () => fail('이 브라우저에서는 할 수 없어요. 크롬이나 사파리로 열어 주세요.') });
    tick = setInterval(() => {
      const now = performance.now();
      if (slot < 0) {
        if (!host && now - start > 15000) return fail(room.online ? '그 번호의 방이 없어요. 큰 화면의 번호를 다시 봐 주세요.' : '인터넷에 연결되지 않아요. 와이파이를 확인해 주세요.');
        return hi();
      }
      if (now - heard > 6000) state('다시 연결하는 중…');
      if (now - sent > 1000) push({}); // 여기 있다고 알린다
    }, 1000);
  }
  const hi = () => room && room.send({ k: 'hi', n: name });
  function fail(s) {
    leave();
    App.show('join');
    msg(s);
  }
  function leave() {
    clearInterval(tick);
    clearTimeout(again);
    again = 0;
    if (room) room.send({ k: 'bye' }).then(((r) => () => r.close())(room));
    room = null;
    App.phone = false;
    if (pad) pad.close(), (pad = null);
    $('join-form').querySelector('.go').disabled = false;
    msg('');
    App.awake(false);
  }
  function push(m) {
    if (!room || slot < 0) return;
    sent = performance.now();
    room.send({ k: 'i', d: dir, w: wind, q: ++q, ...m });
  }
  // 움직임은 1초에 열두 번까지만 보낸다
  function soon() {
    const left = 80 - (performance.now() - sent);
    if (again) return;
    if (left <= 0) return push({});
    again = setTimeout(() => ((again = 0), push({})), left);
  }
  const buzz = (p) => navigator.vibrate && navigator.vibrate(p);
  function state(s, big) {
    if ($('my-state').textContent !== s) $('my-state').textContent = s;
  }
  function hear(m) {
    if (m.k === 'in') {
      slot = m.n;
      look = m.look;
      host = m.f;
      heard = performance.now();
      name = m.name;
      $('my-name').textContent = name;
      $('join-form').querySelector('.go').disabled = false;
      msg('');
      if (!pad) {
        pad = new Pad($('phone-pad'), {
          dir: (d) => ((dir = d), soon()),
          wind: (w) => ((wind = w), push({})),
          toss: (p) => ((wind = 0), push({ k: 't', p: Math.round(p * 100) / 100 })),
          grab: () => push({ k: 'c' }),
        });
        App.phone = true;
        App.show('pad');
        App.awake(true);
      }
      state('들어왔어요! 큰 화면을 보세요');
      bits = -1;
    } else if (m.k === 'full') fail('방이 가득 찼어요.');
    else if (m.k === 'out') fail('방에서 나왔어요.');
    else if (m.k === 'end') fail('방이 닫혔어요.');
    else if (m.k === 'who') (slot = -1), hi();
    else if (m.k === 's') {
      heard = performance.now();
      if (slot < 0) return;
      const c = m.n[slot];
      if (m.h !== host || !c || c === '-') return (slot = -1), hi();
      const b = c.charCodeAt(0) - 65, was = bits, on = m.ph === 'play' || m.ph === 'gold';
      const team = b & 1, out = !!(b & 2), ball = !!(b & 4);
      if (was >= 0 && on) {
        if (out && !(was & 2)) buzz([120, 60, 120]);
        else if (!out && was & 2) buzz([40, 40, 40, 40, 160]);
        else if (ball && !(was & 4)) buzz(50);
      }
      if (m.ph !== phase && m.ph === 'play') buzz(200);
      bits = b;
      phase = m.ph;
      pad.has(ball);
      $('pad').className = 'screen t' + team;
      const key = team + ':' + (out ? 1 : 0) + phase;
      if (key !== seen) (seen = key), App.avatar($('me'), team, look, { sad: out && on, joy: phase === 'end' && m.r && m.r.w === team, t: 0.3 });
      const T = team ? '백팀' : '청팀';
      if (phase === 'lobby') state(T + '이에요. 곧 시작해요');
      else if (phase === 'count') state(T + '! 움직여서 큰 화면의 나를 찾아요');
      else if (phase === 'end') {
        const r = m.r && m.r.s && m.r.s[slot];
        state((m.r && m.r.w < 0 ? '비겼어요!' : m.r && m.r.w === team ? '우리 팀 승리!' : '아쉽게 졌어요.') + (r ? ` 맞히기 ${r[0]}, 받기 ${r[1]}` : ''));
      } else if (ball) state('공을 잡았어요! 상대 쪽으로 밀며 던져요');
      else if (out) state('외야로! 상대를 맞히면 살아나요');
      else state(T + ' 내야, 공을 줍거나 피해요');
    }
  }
  $('to-join').onclick = () => (App.show('join'), $(($('in-code').value ? 'in-name' : 'in-code')).focus());
  $('join').querySelector('.back').onclick = () => (leave(), App.show('home'));
  $('in-code').oninput = (e) => (e.target.value = e.target.value.replace(/\D/g, ''));
  $('join-form').onsubmit = (e) => {
    e.preventDefault();
    const code = $('in-code').value;
    name = $('in-name').value.trim();
    if (!/^\d{6}$/.test(code)) return msg('방 번호 여섯 자리를 넣어 주세요.');
    if (!name) return msg('이름을 넣어 주세요.');
    document.activeElement.blur();
    enter(code);
  };
  $('leave').onclick = () => (leave(), App.show('home'));
  addEventListener('pagehide', () => room && slot >= 0 && room.lines.forEach((l) => l.close()));
  addEventListener('pageshow', (e) => e.persisted && location.reload());
  const link = () => {
    const c = (location.hash.match(/^#(\d{6})$/) || [])[1];
    if (!c || room) return;
    $('in-code').value = c;
    App.show('join');
  };
  addEventListener('hashchange', link);
  link();
})();
