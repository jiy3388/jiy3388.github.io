// 큰 화면 한 대와 휴대폰 여러 대를 잇는다. 배구 한판의 전용 중계(volley-relay/README.md)를 같은 규칙으로 쓰고,
// 막힌 곳에서는 무료 공용 중계(MQTT)로 만난다. 이름을 포함해 보내는 것은 모두 방 번호로 만든 열쇠로 잠그고, 어디에도 저장하지 않는다.
window.Net = (() => {
  'use strict';
  const HOSTS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'],
    OWN = 'volley-relay-7f3k2-default-rtdb.asia-southeast1.firebasedatabase.app';
  const te = new TextEncoder(), td = new TextDecoder(), now = () => performance.now();
  const uid = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join(''),
    code = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  const str = (s) => {
      const b = te.encode(s);
      return [b.length >> 8, b.length & 255, ...b];
    },
    packet = (head, body, data = new Uint8Array()) => {
      let n = body.length + data.length;
      const L = [];
      do {
        const d = n % 128;
        n = (n - d) / 128;
        L.push(n ? d | 128 : d);
      } while (n);
      return new Uint8Array([head, ...L, ...body, ...data]);
    };

  // 끊기면 다시 잇는 연결 하나. quiet 동안 조용하면 죽은 것으로 본다
  class Line {
    constructor(on, quiet) {
      Object.assign(this, { on, quiet, ok: false, shut: false, wait: 1200, met: -1e9 });
    }
    begin(url, proto) {
      if (this.shut) return null;
      let ws, ended = false;
      try {
        ws = this.ws = proto ? new WebSocket(url, proto) : new WebSocket(url);
      } catch {
        return null;
      }
      this.rx = now();
      const late = setTimeout(() => !this.ok && this.drop(), 9000);
      this.drop = () => {
        if (ended) return;
        ended = true;
        clearTimeout(late);
        clearInterval(this.beat);
        if (!this.ok) this.to = null;
        this.ok = false;
        ws.onmessage = null;
        ws.close();
        if (!this.shut) setTimeout(() => this.open(), (this.wait = Math.min(this.wait * 1.6, 12000)));
      };
      ws.onclose = () => this.drop();
      return ws;
    }
    ready(ping) {
      this.ok = true;
      this.wait = 1200;
      this.beat = setInterval(() => (now() - this.rx > this.quiet ? this.drop() : ping()), this.quiet / 4);
      this.on(null, this);
    }
    raw(p) {
      if (this.ws && this.ws.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(p);
    }
    close() {
      this.shut = true;
      clearInterval(this.beat);
      if (this.ws) this.ws.close();
    }
  }
  class Mqtt extends Line {
    constructor(url, topic, host, on) {
      super(on, 20000);
      Object.assign(this, { url, sub: topic + (host ? '/b' : '/a'), pub: topic + (host ? '/a' : '/b') });
      this.open();
    }
    open() {
      const ws = this.begin(this.url, 'mqtt');
      if (!ws) return;
      ws.binaryType = 'arraybuffer';
      let buf = new Uint8Array();
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('p' + uid())]));
      ws.onmessage = (e) => {
        if (typeof e.data === 'string') return;
        this.rx = now();
        const a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length);
        b.set(buf);
        b.set(a, buf.length);
        buf = b;
        for (;;) {
          let n = 0, k = 1, i = 0;
          for (; i < 4 && 1 + i < buf.length; i++) {
            n += (buf[1 + i] & 127) * k;
            k *= 128;
            if (buf[1 + i] < 128) break;
          }
          if (i > 3) return this.drop();
          if (1 + i >= buf.length || buf.length < 2 + i + n) return;
          this.take(buf[0], buf.slice(2 + i, 2 + i + n));
          buf = buf.slice(2 + i + n);
        }
      };
    }
    take(h, b) {
      const t = h >> 4;
      if (t === 2) {
        if (b[1]) return this.drop();
        this.raw(packet(0x82, [0, 1, ...str(this.sub), 0]));
      } else if (t === 9) {
        if (b[2] < 128) this.ready(() => this.raw(packet(0xc0, [])));
      } else if (t === 3) this.on(b.slice(2 + ((b[0] << 8) | b[1]) + (h & 6 ? 2 : 0)), this);
    }
    send(d) {
      if (this.ok) this.raw(packet(0x30, str(this.pub), d));
    }
  }
  // 전용 중계. 큰 화면 자리는 a, 휴대폰 자리는 b 로 시작하고 서로 상대 쪽만 듣는다
  class Own extends Line {
    constructor(topic, host, on) {
      super(on, 8000);
      Object.assign(this, { room: '/r/' + topic.split('/')[1], host, own: true });
      this.open();
    }
    open() {
      const ws = this.begin(`wss://${this.to || OWN}/.ws?v=5&ns=${OWN.split('.')[0]}`);
      if (!ws) return;
      this.n = this.no = 0;
      let left = 0, part = '';
      ws.onmessage = (e) => {
        this.rx = now();
        let s = e.data;
        if (left) {
          part += s;
          if (--left) return;
          s = part;
          part = '';
        } else if (/^\d+$/.test(s)) return void (left = +s);
        const { t, d } = JSON.parse(s);
        if (t === 'c') {
          if (d.t === 'h') {
            const at = this.host ? 'b' : 'a';
            this.my = this.room + '/' + (this.host ? 'a' : 'b') + uid().slice(1);
            this.ask('o', { p: this.my, d: null }); // 끊기면 내 자리를 지운다
            this.join = this.ask('q', { p: this.room, q: { sp: at, ep: at + 'z', i: '.key' }, t: 1, h: '' });
          } else if (d.t === 'r') {
            const to = d.d;
            this.wait = 100;
            this.drop();
            this.to = to;
          } else if (d.t === 's') this.drop();
        } else if (d.r && d.r === this.join) {
          if (d.b.s !== 'ok') return this.drop();
          this.join = null;
          this.ready(() => this.ask('s', { c: {} }));
        } else if (d.a === 'd' && d.b.d) {
          // 새로 온 사람의 첫 소식은 자리째 묶여서 온다
          const v = d.b.d, all = typeof v === 'string' ? [v] : d.b.p.split('/').length === 3 ? Object.values(v) : [];
          for (const x of all) if (typeof x === 'string') this.on(Uint8Array.from(atob(x), (c) => c.charCodeAt(0)), this);
        }
      };
    }
    ask(a, b) {
      this.raw(JSON.stringify({ t: 'd', d: { r: ++this.n, a, b } }));
      return this.n;
    }
    send(d) {
      if (this.ok) this.ask('p', { p: this.my + '/' + (this.no++ % 8), d: btoa(String.fromCharCode(...d)) });
    }
    close() {
      if (this.ok) this.ask('p', { p: this.my, d: null });
      super.close();
    }
  }

  // o: { code, host, id, on(메시지), up() 처음 이어졌을 때 }
  class Room {
    constructor(o) {
      Object.assign(this, { id: uid(), lines: [], queue: Promise.resolve() }, o);
      this.born = now();
      this.start().catch(() => this.fail && this.fail());
    }
    async start() {
      const raw = await crypto.subtle.importKey('raw', te.encode(this.code), 'PBKDF2', false, ['deriveBits']),
        bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('pigu1-room'), iterations: 150000 }, raw, 384));
      this.key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
      if (this.dead) return;
      const topic = 'pigu1/' + [...bits.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join(''),
        on = (d, l) => (d ? this.read(d, l) : this.meet());
      const more = () => {
        if (!this.dead && this.lines.length < 2) this.lines.push(...HOSTS.map((u) => new Mqtt(u, topic, this.host, on)));
      };
      this.lines.push(new Own(topic, this.host, on));
      if (this.host) more();
      else // 휴대폰은 전용 중계로 큰 화면을 못 만날 때만 공용 중계를 연다
        this.tick = setInterval(() => now() - this.born > 3500 && now() - this.lines[0].met > 4500 && more(), 500);
    }
    meet() {
      if (!this.met) (this.met = true), this.up && this.up();
    }
    get online() {
      return this.lines.some((l) => l.ok);
    }
    // 차례가 바뀌지 않게 하나씩 잠가 보낸다
    send(m) {
      this.queue = this.queue.then(() => this.push(m)).catch(() => {});
      return this.queue;
    }
    async push(m) {
      if (!this.key || !this.online) return;
      const iv = crypto.getRandomValues(new Uint8Array(12)),
        c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, te.encode(JSON.stringify({ ...m, f: this.id })))),
        o = new Uint8Array(12 + c.length),
        t = now();
      o.set(iv);
      o.set(c, 12);
      if (this.host) {
        // 공용 중계로는 그쪽으로 들어온 사람이 있을 때만 보낸다
        for (const l of this.lines) if (l.own || t - l.met < 10000) l.send(o);
      } else {
        const good = this.lines.find((l) => l.ok && t - l.met < 3500);
        for (const l of good ? [good] : this.lines) l.send(o);
      }
    }
    async read(d, l) {
      let m;
      try {
        m = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key, d.slice(12))));
      } catch {
        return;
      }
      if (this.dead || !m || typeof m.f !== 'string' || m.f === this.id) return;
      l.met = now();
      if (!m.to || m.to === this.id) this.on(m);
    }
    close() {
      this.dead = true;
      clearInterval(this.tick);
      setTimeout(() => this.lines.forEach((l) => l.close()), 200);
    }
  }
  return { Room, code, uid };
})();
