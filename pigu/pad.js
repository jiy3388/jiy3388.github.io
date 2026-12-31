// 조종기: 왼쪽은 움직이기, 오른쪽 큰 단추 하나는 공이 있으면 던지기, 없으면 받기. 키보드도 된다.
window.Pad = class {
  // on: { dir(라디안 또는 null), wind(0|1), toss(세기 0~1), grab() }
  constructor(box, on) {
    this.on = on;
    this.ball = false;
    this.code = -1;
    const keys = document.createElement('div'), stick = document.createElement('div'), btn = document.createElement('button');
    keys.className = 'keys';
    stick.className = 'stick';
    btn.type = 'button';
    keys.append(stick, btn);
    box.replaceChildren(keys);
    this.btn = btn;
    new Image().src = 'img/throw.webp'; // 처음 공을 잡을 때 늦지 않게
    this.label();
    let id = null, ox = 0, oy = 0;
    // 화면을 눕혀 그렸으면 손가락 자리도 같이 눕힌다
    const spot = (e) => {
      const r = stick.getBoundingClientRect();
      return document.documentElement.classList.contains('turn') ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top];
    };
    const put = (k, v) => stick.style.setProperty(k, v);
    stick.onpointerdown = (e) => {
      if (id !== null) return;
      id = e.pointerId;
      stick.setPointerCapture(id);
      [ox, oy] = spot(e);
      put('--x', ox + 'px');
      put('--y', oy + 'px');
      e.preventDefault();
    };
    stick.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      let [dx, dy] = spot(e);
      dx -= ox;
      dy -= oy;
      const d = Math.hypot(dx, dy);
      if (d > 58) (dx *= 58 / d), (dy *= 58 / d);
      put('--dx', dx + 'px');
      put('--dy', dy + 'px');
      this.aim(d < 12 ? null : Math.atan2(dy, dx));
    };
    const off = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      for (const k of ['--x', '--y', '--dx', '--dy']) stick.style.removeProperty(k);
      this.aim(null);
    };
    stick.onpointerup = stick.onpointercancel = off;
    btn.onpointerdown = (e) => {
      btn.setPointerCapture(e.pointerId);
      e.preventDefault();
      this.press();
    };
    btn.onpointerup = () => this.lift(true);
    btn.onpointercancel = () => this.lift(false);
    keys.oncontextmenu = (e) => e.preventDefault();
    const held = new Set(), D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
    const walk = () => {
      let x = 0, y = 0;
      for (const k of held) (x += D[k][0]), (y += D[k][1]);
      this.aim(x || y ? Math.atan2(y, x) : null);
    };
    this.down = (e) => {
      if (e.target.tagName === 'INPUT' || this.asleep) return;
      if (D[e.code]) held.add(e.code), walk(), e.preventDefault();
      if (e.code === 'Space') e.preventDefault(), e.repeat || this.press();
    };
    this.up = (e) => {
      if (this.asleep) return;
      if (held.delete(e.code)) walk();
      if (e.code === 'Space') e.preventDefault(), this.lift(true);
    };
    this.blur = () => (held.clear(), this.aim(null), this.lift(false));
    addEventListener('keydown', this.down);
    addEventListener('keyup', this.up);
    addEventListener('blur', this.blur);
  }
  aim(a) {
    // 열여섯 방향으로 나눠 바뀔 때만 알린다
    const c = a === null ? -1 : (Math.round((a / Math.PI) * 8) + 16) % 16;
    if (c === this.code) return;
    this.code = c;
    this.on.dir(c);
  }
  press() {
    if (this.ball) {
      this.t0 = performance.now();
      this.btn.classList.add('down');
      this.on.wind(1);
    } else if (!(performance.now() - this.t1 < Pigu.REST * 1000)) {
      this.t1 = performance.now();
      this.btn.classList.add('rest');
      setTimeout(() => this.btn.classList.remove('rest'), Pigu.REST * 1000);
      this.on.grab();
    }
  }
  lift(go) {
    if (!this.t0) return;
    const p = Math.min(1, (performance.now() - this.t0) / 700);
    this.t0 = 0;
    this.btn.classList.remove('down');
    if (go && this.ball) this.on.toss(p);
    else this.on.wind(0);
  }
  has(ball) {
    if (ball === this.ball) return;
    this.ball = ball;
    if (!ball) (this.t0 = 0), this.btn.classList.remove('down');
    else this.btn.classList.remove('rest');
    this.label();
  }
  label() {
    this.btn.classList.toggle('ball', this.ball);
    this.btn.innerHTML = this.ball ? '<img src="img/throw.webp" alt=""><span>던지기<small>꾹 누르면 강슛</small></span>' : '<img src="img/catch.webp" alt=""><span>받기<small>공이 오는 순간!</small></span>';
  }
  close() {
    removeEventListener('keydown', this.down);
    removeEventListener('keyup', this.up);
    removeEventListener('blur', this.blur);
  }
};
