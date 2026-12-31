// 큰 화면: 대기실, 경기, 결과. 혼자 연습도 여기서 한다.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), { Match, W, H, MID } = Pigu,
    MAX = 40, NAMES = ['콩이', '두부', '라떼', '모찌', '보리', '단추', '호두', '감자', '별이', '구름', '초코', '만두', '토리', '설탕', '참깨', '우유', '자두', '하루', '달래', '나무'];
  const S = (window.App = { show, awake });
  function show(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  }
  // 손에 든 기기를 세워 두면 경기와 조종 화면을 옆으로 눕힌다. 화면 회전이 잠겨 있어도 가로로 잡고 할 수 있다.
  const upright = matchMedia('(pointer: coarse) and (orientation: portrait)'), small = matchMedia('(max-height: 480px), (max-width: 480px)'), turn = () => (document.documentElement.classList.toggle('turn', upright.matches), document.documentElement.classList.toggle('low', small.matches));
  upright.addEventListener('change', turn);
  small.addEventListener('change', turn);
  turn();
  let lock;
  async function awake(on) {
    try {
      if (on && !lock) lock = await navigator.wakeLock.request('screen'), lock.addEventListener('release', () => (lock = null));
      if (!on && lock) lock.release();
    } catch {}
  }
  const make = (tag, o, ...kids) => {
    const e = Object.assign(document.createElement(tag), o);
    e.append(...kids);
    return e;
  };

  // ---- 방 ----
  let room = null, seats = [], bots = 0, level = 1, wins = [0, 0], solo = false, local = false, match = null, stage = null, pad = null, me = null, last = '', result = null, muted = false, loop = 0;
  const people = () => seats.filter(Boolean),
    count = (t) => people().filter((s) => s.team === t).length;

  function open() {
    Sfx.start();
    Draw.load(); // 친구들이 들어오는 동안 받아 둔다
    solo = false;
    let code;
    try {
      code = sessionStorage.piguRoom;
      code = sessionStorage.piguRoom = code || Net.code();
    } catch {
      code = Net.code();
    }
    seats = [];
    wins = [0, 0];
    local = false;
    room = new Net.Room({ code, host: true, on: hear, up: tell, fail: () => ($('net').textContent = '이 브라우저에서는 방을 열 수 없어요. 크롬으로 열어 주세요.') });
    room.pulse = setInterval(pulse, 100);
    $('code').textContent = code.slice(0, 3) + ' ' + code.slice(3);
    $('room').textContent = '방 번호 ' + code.slice(0, 3) + ' ' + code.slice(3);
    QR.draw($('qr'), 'https://jiy3388.github.io/pigu/#' + code);
    show('lobby');
    awake(true);
    lobby();
  }
  function tell() {
    $('net').textContent = room && !room.online ? '연결하는 중…' : '';
  }
  function close() {
    if (room) clearInterval(room.pulse), room.send({ k: 'end' }), room.close();
    room = null;
    try {
      delete sessionStorage.piguRoom;
    } catch {}
    quit();
    awake(false);
    show('home');
  }
  const clean = (s) => String(s || '').replace(/[\u0000-\u001f<>\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 5) || '친구';
  function seat(o) {
    let n = seats.indexOf(undefined);
    n = seats.findIndex((s) => !s);
    if (n < 0) n = seats.length;
    if (n >= MAX) return null;
    const a = count(0), b = count(1), team = a === b ? Math.round(Math.random()) : a < b ? 0 : 1;
    // 네 캐릭터가 팀마다 고르게 나오도록 적게 쓰인 것을 고른다
    const used = [0, 1, 2, 3].map((k) => people().filter((s) => s.team === team && s.look === k).length + Math.random() / 2);
    return (seats[n] = { n, team, look: used.indexOf(Math.min(...used)), heard: performance.now(), q: 0, ...o });
  }
  function hear(m) {
    const now = performance.now();
    let s = seats.find((x) => x && x.id === m.f);
    if (m.k === 'hi') {
      if (!s) {
        s = seat({ id: m.f, name: clean(m.n) });
        if (!s) return room.send({ k: 'full', to: m.f });
        Sfx.play('join');
        if (match && match.phase !== 'end') s.p = match.add({ n: s.n, name: s.name, team: s.team, look: s.look }, match.phase !== 'count');
        if (s.p && match.phase === 'count') s.p.x = s.team ? W - 300 : 300, s.p.y = H / 2;
        lobby();
      }
      s.heard = now;
      return room.send({ k: 'in', to: m.f, n: s.n, look: s.look, name: s.name });
    }
    if (!s) return m.k !== 'bye' && room.send({ k: 'who', to: m.f });
    s.heard = now;
    if (s.away) (s.away = false), wake(s), lobby();
    if (m.k === 'bye') return drop(s);
    // 늦게 온 옛 소식은 버리고, 던지기와 받기는 한 번씩만 듣는다
    if (!(m.q > s.q)) return;
    s.q = m.q;
    if (s.p) steer(s.p, m);
  }
  function steer(p, m) {
    if (m.d !== undefined) p.dir = Number.isInteger(m.d) && m.d >= 0 && m.d < 16 ? (m.d * Math.PI) / 8 : null;
    if (m.w !== undefined) p.wind = m.w && p.ball ? 1 : 0;
    if (m.k === 't' && p.ball) match.throwBall(p, Math.max(0, Math.min(1, +m.p || 0)));
    if (m.k === 'c') match.grab(p);
  }
  function wake(s) {
    if (s.p) (s.p.bot = false), (s.p.away = false), (s.p.dir = null);
  }
  function drop(s) {
    if (s.p && match) match.phase === 'end' ? 0 : (s.p.bot = s.p.away = true);
    seats[s.n] = undefined;
    if (s.local) local = false;
    lobby();
  }
  function pulse() {
    if (!room) return;
    tell();
    const now = performance.now();
    if (room.saw && now - room.saw > 2500) for (const s of people()) s.heard = now; // 이 화면이 잠들었다 깨면 친구 탓이 아니다
    room.saw = now;
    for (const s of people()) {
      if (s.local) continue;
      const quiet = now - s.heard;
      if (quiet > 5000 && !s.away) {
        s.away = true;
        if (s.p) s.p.bot = s.p.away = true, (s.p.wind = 0);
        lobby();
      }
      if (quiet > (match ? 90000 : 20000)) drop(s);
    }
    // 모두에게 같은 짧은 소식 하나. 자리마다 한 글자: 1 백팀, 2 외야, 4 공, 8 날아가는 중
    const m = match, st = seats.map((s) => (s ? String.fromCharCode(65 + (s.p ? s.p.team | (s.p.zone === 'out' ? 2 : 0) | (s.p.ball ? 4 : 0) | (s.p.fly ? 8 : 0) : s.team)) : '-')).join('').replace(/ /g, '-');
    const o = { k: 's', h: room.id, ph: m ? m.phase : 'lobby', n: st, r: result || undefined }, key = JSON.stringify(o);
    if (key === last && now - (room.sent || 0) < 1500) return;
    last = key;
    room.sent = now;
    room.send(o);
  }

  function lobby() {
    for (const t of [0, 1]) {
      $('n' + t).textContent = count(t);
      $('list' + t).replaceChildren(
        ...people().filter((s) => s.team === t).map((s) => {
          const c = make('canvas', { width: 112, height: 112 });
          Draw.avatar(c, t, s.look, 0, true);
          return make('li', { className: s.away ? 'away' : '' },
            make('button', { className: 'who', title: '누르면 팀을 바꿔요', onclick: () => ((s.team = 1 - t), lobby()) }, c, s.name),
            make('button', { className: 'x', textContent: '✕', ariaLabel: s.name + ' 내보내기', onclick: () => (s.id && room.send({ k: 'out', to: s.id }), drop(s)) }));
        }),
      );
    }
    $('bots').textContent = bots;
    $('local').setAttribute('aria-pressed', local);
    for (const b of $('level').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.l === level);
    const n = people().length + bots;
    $('start').disabled = n < 1;
    $('start').textContent = n < 1 ? '친구를 기다려요' : '경기 시작';
  }

  // ---- 경기 ----
  let opening = false;
  async function begin() {
    if (opening) return;
    opening = true;
    $('start').disabled = true;
    await Promise.race([Draw.load(), new Promise((r) => setTimeout(r, 8000))]);
    opening = false;
    if (solo || room) play();
  }
  function play() {
    const list = people().map((s) => ({ s, n: s.n, name: s.name, team: s.team, look: s.look, bot: !!s.away, away: !!s.away })), num = [count(0), count(1)];
    // 컴퓨터 친구는 적은 팀부터 채우고, 그래도 다르면 짝을 맞춘다
    for (let i = 0; i < bots || num[0] !== num[1]; i++) {
      const team = num[0] <= num[1] ? 0 : 1;
      num[team]++; // 혼자 연습할 때 난이도는 상대 팀에만 걸리고, 내 편은 늘 보통
      list.push({ n: -1, name: NAMES[i % NAMES.length], team, look: (i >> 1) + 1, bot: true, comp: true, lv: solo && team === 0 ? 1 : level });
    }
    match = new Match({ players: list, level });
    window.__match = match;
    for (const p of match.players) if (p.s) (p.s.p = p), (p.s.q = p.s.q || 0), delete p.s;
    me = (seats.find((s) => s && s.local) || {}).p || null;
    result = null;
    stage = stage || new Draw.Stage($('court'));
    stage.fx = [];
    stage.px = undefined;
    $('result').hidden = true;
    $('corner').hidden = false;
    show('game');
    for (const t of [0, 1]) $('w' + t).dataset.w = wins[t] ? wins[t] + '승' : '';
    if (me) {
      if (!pad) pad = new Pad($('solo-pad'), { dir: (d) => mine({ d }), wind: (w) => mine({ w }), toss: (p) => mine({ k: 't', p }), grab: () => mine({ k: 'c' }) });
      pad.asleep = false;
      $('solo-pad').hidden = !matchMedia('(pointer: coarse)').matches;
    } else $('solo-pad').hidden = true;
    shout('준비!');
    let before = performance.now();
    const run = ++loop;
    const frame = (t) => {
      if (run !== loop || !match) return;
      requestAnimationFrame(frame);
      const dt = Math.min(0.1, Math.max(0, (t - before) / 1000));
      before = t;
      for (let left = dt; left > 0; left -= 1 / 60) match.step(Math.min(left, 1 / 60));
      news();
      if (!match) return;
      hud();
      const bar = $('game').querySelector('header'), box = $('field'), foot = $('corner');
      stage.top = bar.offsetTop + bar.offsetHeight - box.offsetTop + 6;
      stage.foot = foot.offsetTop < box.offsetHeight / 2 ? 4 : Math.max(0, box.offsetTop + box.offsetHeight - foot.offsetTop) + 4; // 폰에서는 단추 줄이 위에 있다
      stage.draw(match, dt, solo ? me : null);
      if (pad && me) pad.has(!!me.ball);
    };
    requestAnimationFrame(frame);
  }
  function mine(m) {
    if (me && match) steer(me, m);
  }
  function shout(s) {
    const e = $('shout');
    e.textContent = s;
    e.classList.remove('on');
    void e.offsetWidth;
    e.classList.add('on');
  }
  function news() {
    for (const e of match.events.splice(0)) {
      Sfx.play(e.k, e);
      const { p } = e;
      if (e.k === 'out') stage.text('아웃!', p.x, p.y - 95, '#ff6a3d', e.strong), stage.flash(2, p.x, p.y - 45, e.strong ? 230 : 170), stage.burst(p.x, p.y - 35, '#ffcb2e', 10), (stage.shake = e.strong ? 1 : 0.5);
      if (e.k === 'catch') stage.text('잡았다!', p.x, p.y - 95, '#ffcb2e', true), stage.flash(3, p.x, p.y - 45, 210, 0.7), (stage.shake = 0.6);
      if (e.k === 'back') stage.text('부활!', p.x, p.y - 110, '#8fe9ff', false, 1.4), stage.flash(4, p.x, p.y - 30, 170, 0.9);
      if (e.k === 'throw' && e.strong) stage.flash(5, p.x - Math.cos(p.face) * 30, p.y - 14, 80);
      if (e.k === 'tick') shout(e.n);
      if (e.k === 'go') shout('시작!');
      if (e.k === 'more') shout('공 추가!');
      if (e.k === 'last') shout('마지막 한 명, ' + p.name + '!');
      if (e.k === 'end') finish(e.win);
    }
  }
  function hud() {
    const m = match, hot = m.phase === 'play' && Math.min(m.alive(0), m.alive(1)) === 1;
    const put = (id, v) => $(id).textContent !== v && ($(id).textContent = v);
    put('a0', String(m.alive(0)));
    put('a1', String(m.alive(1)));
    $('vs').classList.toggle('hot', hot);
    Sfx.drums(hot);
  }
  function finish(win) {
    const m = match, run = loop;
    if (win >= 0) wins[win]++;
    result = { w: win, s: seats.map((s) => (s && s.p ? [s.p.hits, s.p.catches] : 0)) };
    stage.shake = 1.5;
    shout('경기 끝!');
    if (win >= 0) stage.paper();
    if (pad) pad.asleep = true;
    setTimeout(() => {
      if (run !== loop || match !== m) return;
      const best = (k) => m.players.filter((p) => p[k] > 0).sort((a, b) => b[k] - a[k] || (a.comp ? 1 : 0) - (b.comp ? 1 : 0))[0];
      $('result').className = win === 0 ? 't0' : 't1';
      $('r-cup').hidden = win < 0;
      $('r-title').textContent = win < 0 ? '비겼어요!' : win ? '백팀 승리!' : '청팀 승리!';
      $('r-sub').textContent = `지금까지 청팀 ${wins[0]}승, 백팀 ${wins[1]}승`;
      $('awards').replaceChildren(
        ...[['명사수', 'hits', (n) => `${n}명 맞힘`], ['철벽 손', 'catches', (n) => `${n}번 받음`], ['불사조', 'backs', (n) => `${n}번 부활`]].map(([title, k, say]) => {
          const p = best(k), c = make('canvas', { width: 220, height: 220 });
          if (p) Draw.avatar(c, p.team, p.look, 2);
          return p ? make('li', {}, make('small', { textContent: title }), c, make('i', {}), make('b', { textContent: p.name }), make('small', { textContent: say(p[k]) })) : '';
        }).filter(Boolean));
      $('to-lobby').textContent = solo ? '처음으로' : '대기실로';
      $('result').hidden = false;
      $('solo-pad').hidden = true;
      $('again').focus({ preventScroll: true });
    }, 2600);
  }
  function quit() {
    loop++;
    match = null;
    me = null;
    result = null;
    Sfx.drums(false);
    if (pad) pad.close(), (pad = null);
    for (const s of people()) s.p = null;
  }
  function alone(l) {
    Sfx.start();
    solo = true;
    seats = [];
    wins = [0, 0];
    seat({ name: '나', local: true, team: 0 });
    bots = 9;
    level = l;
    $('room').textContent = matchMedia('(pointer: coarse)').matches ? '' : '방향키로 움직이고, 스페이스로 던지고 받아요';
    begin();
  }
  function leave() {
    const was = solo;
    quit();
    if (was) (solo = false), (bots = 0), (level = 1), (seats = []), show('home');
    else show('lobby'), lobby();
  }

  $('to-host').onclick = open;
  // 혼자 연습은 난이도를 고르면 바로 시작한다
  const pick = (on) => (($('doors').hidden = on), ($('levels').hidden = !on));
  $('to-solo').onclick = () => pick(true);
  $('levels').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pick(false);
    if (b.dataset.l) alone(+b.dataset.l);
  };
  $('start').onclick = begin;
  $('again').onclick = begin;
  $('to-lobby').onclick = leave;
  $('stop').onclick = leave;
  $('bot-minus').onclick = () => ((bots = Math.max(0, bots - 1)), lobby());
  $('bot-plus').onclick = () => ((bots = Math.min(20, bots + 1)), lobby());
  $('level').onclick = (e) => e.target.dataset.l && ((level = +e.target.dataset.l), lobby());
  $('mix').onclick = () => {
    const l = people().map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]), k = Math.round(Math.random());
    l.forEach(([, s], i) => (s.team = (i + k) % 2));
    lobby();
  };
  $('local').onclick = () => {
    const s = seats.find((x) => x && x.local);
    if (s) drop(s);
    else local = !!seat({ name: '선생님', local: true });
    lobby();
  };
  $('lobby').querySelector('.back').onclick = close;
  $('mute').onclick = () => ((muted = !muted), Sfx.mute(muted), ($('mute').textContent = muted ? '소리 켜기' : '소리 끄기'));
  for (const b of document.querySelectorAll('.full')) {
    b.hidden = !document.documentElement.requestFullscreen;
    b.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));
  }
  document.addEventListener('visibilitychange', () => !document.hidden && (room || S.phone) && awake(true));
  addEventListener('beforeunload', (e) => room && people().length > 1 && e.preventDefault());
})();
