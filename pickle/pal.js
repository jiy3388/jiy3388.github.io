// 친구와 하는 단식을 두 휴대폰에서 맞춘다. 인터넷도 화면도 모르는 계산이라 따로 시험할 수 있다.
// 사건(친 공, 랠리 끝)은 상대가 받았다고 할 때까지 되풀이해 보내므로, 중간에 사라져도 빠지지 않는다
const Pal = (() => {
  'use strict';
  const { min, max, round } = Math;
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  // 이상한 값이 오면 버린다
  const good = (e) =>
    Array.isArray(e) &&
    (e[0] === 'h'
      ? e.length === 15 && /^(drive|punch|smash|dink|drop|lob|deep|serve)$/.test(e[1]) && [0, 1, 2, 3].includes(e[2]) && Math.abs(e[3]) === 1 && e.slice(6).every((v) => num(v) && Math.abs(v) < 60)
      : e[0] === 'e' && (e[1] === 0 || e[1] === 1) && /^(net|out|serveOut|serveShort|serveWrong|kitchen|two|twice)$/.test(e[2]) && [-1, 0, 1].includes(e[3]));
  return class {
    constructor(m) {
      this.m = m;
      this.box = []; // 아직 상대가 받았다고 하지 않은 사건 [번호, 사건]
      this.no = 0;
      this.got = 0;
      this.rtt = 0.12;
      this.last = null; // 상대가 보낸 가장 최근 시각과 그것이 온 때
      this.fresh = false; // 바로 보낼 것이 있다
      this.seen = 0;
    }
    pump() {
      for (const e of this.m.out.splice(0)) {
        this.box.push([++this.no, e]);
        this.fresh = true;
      }
    }
    post(now) {
      this.pump();
      this.fresh = false;
      const p = this.m.all[0],
        o = { a: this.got, e: this.box.slice(0, 10), p: [round(p.x * 100) / 100, round(p.z * 100) / 100], t: round(now) };
      if (this.last) o.r = [this.last[0], round(now - this.last[1])];
      return o;
    }
    take(q, now) {
      if (!q || !num(q.a) || !Array.isArray(q.e) || !num(q.t)) return;
      this.seen = now;
      this.box = this.box.filter((e) => e[0] > q.a);
      if (!this.last || q.t > this.last[0]) {
        this.last = [q.t, now];
        if (Array.isArray(q.p) && q.p.every(num)) this.m.far = { x: max(-5, min(5, -q.p[0])), z: max(-9.2, min(-0.4, -q.p[1])) };
        if (Array.isArray(q.r) && q.r.every(num)) {
          const r = (now - q.r[0] - q.r[1]) / 1000;
          if (r >= 0 && r < 3) this.rtt += (r - this.rtt) * (r > this.rtt ? 0.12 : 0.06);
          this.m.lag = this.rtt + 0.03;
        }
      }
      for (const [n, e] of q.e)
        if (n === this.got + 1) {
          this.got = n;
          if (good(e)) this.m.hear(e);
        }
    }
  };
})();
if (typeof module !== 'undefined') module.exports = Pal;
