// 엔진 점검: node tools/simtest.js  사람 대신 여러 솜씨의 '가짜 손'이 눌러 승률과 랠리 길이를 잰다
const { Match } = require('../engine.js');
function play(level, hand, target = 11) {
  const m = new Match({ level, target });
  if (hand) m.setHuman(0, true);
  const how = {},
    my = [0, 0, 0, 0];
  const calls = {};
  let ults = 0,
    last = '',
    t = 0,
    err = 0,
    key = null,
    down = 0;
  while (m.phase !== 'over' && t < 3000) {
    t += 1 / 60;
    if (hand) {
      const p = m.players[0],
        i = { x: 0, z: 0 },
        c = m.cue(0);
      if (m.phase === 'serve' && m.serveTeam === 0 && m.phaseT > 1) {
        if (m.gauge < 0 && m.phaseT > 1.3) {
          down = 0.77 + (Math.random() - 0.5) * hand.err;
          m.server.serveType = p.serveType = hand.type || 'float';
          i.hit = true;
        } else i.hit = !p.held.hit && !m.go && !m.back && Math.abs(m.gauge - down) < 0.02;
      } else if (m.phase === 'rally') {
        const s = m.spot(p),
          dx = s[0] - p.x,
          dz = s[1] - p.z,
          d = Math.hypot(dx, dz);
        if (hand.run && d > 0.2) {
          i.x = (dx / d) * hand.run;
          i.z = (dz / d) * hand.run;
        }
        if (c) {
          if (key !== m.plan) {
            key = m.plan;
            err = (Math.random() * 2 - 1) * hand.err;
          }
          if (
            !c.out &&
            (c.type === 'attack' && p.y > 0 ? !hand.once && c.lead - 0.08 + err <= 0 : c.in + err <= 0) &&
            Math.random() > hand.skip
          )
            i.hit = !p.held.hit;
          if (c.type === 'attack' && c.in < 0) {
            i.x = Math.random() * 2 - 1;
          }
        }
      }
      if (hand.role) {
        p.role = hand.role;
      }
      if (hand.call && m.calling(p))
        m.setCall(
          p,
          hand.call === 'mix' ? (m.plan.mix = m.plan.mix || ['quick', 'open', 'back'][(Math.random() * 3) | 0]) : hand.call,
        );
      p.idle = 0;
      m.input(0, i);
    }
    m.step(1 / 60);
    for (const e of m.events.splice(0))
      if (e.k === 'full') ults++;
      else if (e.k === 'hit' && e.p < 1 && e.call && /spike|tip/.test(e.type)) {
        calls[e.call] = calls[e.call] || [0, 0];
        calls[e.call][0]++;
        last = e.call;
        my[0]++;
        my[2]++;
      } else if (e.k === 'hit' && e.p < 3) {
        my[e.p ? 1 : 0]++;
        if (/spike|tip/.test(e.type)) my[e.p ? 3 : 2]++;
      } else if (e.k === 'point') {
        if (e.p === 0 && /spike|tip/.test(e.how) && last) calls[last][1]++;
        how[e.how] = (how[e.how] || 0) + 1;
      }
    for (const p of m.players) if (![p.x, p.y, p.z].every(Number.isFinite)) throw Error('NaN');
    const b = m.ball;
    if (![b.x, b.y, b.z].every(Number.isFinite)) throw Error('ball NaN');
  }
  if (m.phase !== 'over') throw Error('끝나지 않는 경기 ' + level);
  return {
    win: m.winner === 0,
    r: m.stats.touches / m.stats.rallies,
    long: m.stats.longest,
    t,
    how,
    my,
    calls,
    ults,
    pts: m.stats.rallies,
  };
}
const hands = {
  컴퓨터끼리: null,
  초보: { err: 0.3, run: 0, skip: 0.1 },
  '보통 손': { err: 0.16, run: 0.85, skip: 0 },
  고수: { err: 0.05, run: 1, skip: 0 },
  '점프 서브': { err: 0.05, run: 1, skip: 0, type: 'jump' },
  드라이브: { err: 0.05, run: 1, skip: 0, type: 'drive' },
  '안전 서브': { err: 0.05, run: 1, skip: 0, type: 'under' },
  '한 번만 누름': { err: 0.1, run: 1, skip: 0, once: 1 },
  '섞어 공격': { err: 0.1, run: 1, skip: 0, call: 'mix' },
  속공만: { err: 0.1, run: 1, skip: 0, call: 'quick' },
  백어택만: { err: 0.1, run: 1, skip: 0, call: 'back' },
  '필살 에이스': { err: 0.1, run: 1, skip: 0, role: 'ace' },
  '필살 세터': { err: 0.1, run: 1, skip: 0, role: 'setter' },
  '필살 리베로': { err: 0.1, run: 1, skip: 0, role: 'libero' },
  '필살 미들': { err: 0.1, run: 1, skip: 0, role: 'middle' },
};
for (const level of process.argv[3] ? [process.argv[3]] : ['easy', 'normal', 'hard'])
  for (const [n, h] of Object.entries(hands)) {
    const N = +process.argv[2] || 40,
      a = Array.from({ length: N }, () => play(level, h)),
      avg = (f) => a.reduce((s, x) => s + f(x), 0) / N,
      how = {};
    let pts = 0;
    a.forEach((x) => {
      pts += x.pts;
      for (const k in x.how) how[k] = (how[k] || 0) + x.how[k];
    });
    console.log(
      level.padEnd(7),
      n.padEnd(6),
      '승률',
      (avg((x) => x.win) * 100).toFixed(0) + '%',
      '랠리',
      avg((x) => x.r).toFixed(1),
      '최장',
      Math.max(...a.map((x) => x.long)),
      '분',
      (avg((x) => x.t) / 60).toFixed(1),
      '내 몫',
      ((a.reduce((s, x) => s + x.my[0], 0) / a.reduce((s, x) => s + x.my[0] + x.my[1], 0)) * 100).toFixed(0) + '%',
      '내 강타',
      ((a.reduce((s, x) => s + x.my[2], 0) / a.reduce((s, x) => s + x.my[2] + x.my[3], 0)) * 100).toFixed(0) + '%',
      Object.entries(how)
        .map(([k, v]) => k + ((v / pts) * 100).toFixed(0))
        .join(' '),
      '필살기',
      avg((x) => x.ults).toFixed(1),
      ['quick', 'open', 'back']
        .map((k) => {
          const z = a.reduce((s, x) => [s[0] + (x.calls[k] || [0, 0])[0], s[1] + (x.calls[k] || [0, 0])[1]], [0, 0]);
          return z[0] ? k + ' ' + z[0] + '번 ' + ((z[1] / z[0]) * 100).toFixed(0) + '%' : '';
        })
        .join(' '),
    );
  }
