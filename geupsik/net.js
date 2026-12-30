// volley/net.js 를 베껴 온 것. 방 이름과 열쇠만 이 게임 것으로 바꿔 배구 방과 섞이지 않게 하고, 조용해진 친구의 자리를 비우는 것을 더했다. 중계 설명은 volley-relay/README.md
// 친구와 방에서 만나기. 두 휴대폰이 같은 방 번호로 전용 중계와 무료 공용 중계(MQTT)에서 만나고, 되면 서로 바로 잇는다(WebRTC).
// 학교 와이파이처럼 바로 잇지 못하는 곳에서는 중계를 거쳐 계속한다. 보내는 것은 모두 방 번호로 만든 열쇠로 잠근다.
window.Net = (() => {
  'use strict';
  const HOSTS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'],
    OWN = 'volley-relay-7f3k2-default-rtdb.asia-southeast1.firebasedatabase.app', // 전용 중계(volley-relay/README.md). 비어 있으면 공용 중계만 쓴다
    VER = 1,
    GONE = 12000, // 이만큼 소식이 없으면 나간 것으로 본다
    HOLD = 75000; // 경기 중에는 돌아올 때까지 더 기다린다
  const te = new TextEncoder(),
    td = new TextDecoder();
  const code = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)),
    uid = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');

  // ---- MQTT 3.1.1 에서 필요한 만큼만 ----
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
      const o = new Uint8Array(1 + L.length + body.length + data.length);
      o.set([head, ...L, ...body]);
      o.set(data, 1 + L.length + body.length);
      return o;
    };
  class Line {
    constructor(url, topic, on) {
      Object.assign(this, { url, topic, on, ok: false, shut: false, wait: 1500 });
      this.open();
    }
    open() {
      if (this.shut) return;
      let ws;
      try {
        ws = this.ws = new WebSocket(this.url, 'mqtt');
      } catch {
        return;
      }
      ws.binaryType = 'arraybuffer';
      let buf = new Uint8Array(),
        ended = false;
      const late = setTimeout(() => !this.ok && this.drop(), 9000);
      this.rx = performance.now();
      // 죽은 연결은 닫혔다는 소식이 늦게 오므로 기다리지 않고 새로 잇는다
      this.drop = () => {
        if (ended) return;
        ended = true;
        clearTimeout(late);
        clearInterval(this.beat);
        this.ok = false;
        ws.onmessage = null;
        ws.close();
        if (!this.shut) setTimeout(() => this.open(), (this.wait = Math.min(this.wait * 1.6, 15000)));
      };
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('v' + uid())]));
      ws.onmessage = (e) => {
        if (typeof e.data === 'string') return;
        this.rx = performance.now();
        const a = new Uint8Array(e.data),
          b = new Uint8Array(buf.length + a.length);
        b.set(buf);
        b.set(a, buf.length);
        buf = b;
        for (;;) {
          let n = 0,
            k = 1,
            i = 0;
          for (; i < 4 && 1 + i < buf.length; i++) {
            n += (buf[1 + i] & 127) * k;
            k *= 128;
            if (buf[1 + i] < 128) break;
          }
          if (i > 3) return ws.close();
          if (1 + i >= buf.length || buf.length < 2 + i + n) return;
          this.take(buf[0], buf.slice(2 + i, 2 + i + n));
          buf = buf.slice(2 + i + n);
        }
      };
      ws.onclose = this.drop;
    }
    take(h, b) {
      const t = h >> 4;
      if (t === 2) {
        if (b[1]) return this.ws.close();
        this.ws.send(packet(0x82, [0, 1, ...str(this.topic), 0]));
        this.beat = setInterval(() => this.raw(packet(0xc0, [])), 25000);
      } else if (t === 9) {
        this.ok = b[2] < 128;
        this.wait = 1500;
        if (this.ok) this.on(null, this);
      } else if (t === 3) {
        const n = (b[0] << 8) | b[1];
        this.on(b.slice(2 + n + (h & 6 ? 2 : 0)), this);
      }
    }
    raw(p) {
      if (this.ws && this.ws.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(p);
    }
    send(data) {
      if (this.ok) this.raw(packet(0x30, str(this.topic), data));
    }
    close() {
      this.shut = true;
      clearInterval(this.beat);
      if (this.ws) this.ws.close();
    }
  }

  // ---- 전용 중계 ---- 파이어베이스 실시간 데이터베이스. 내 자리 여덟 칸을 돌려 쓰면 같은 방 사람에게 바로 간다
  const SLOTS = 8,
    CUT = 16000; // 한 번에 보낼 수 있는 글자 수
  class Own extends Line {
    constructor(url, topic, on, host) {
      super(url, topic, on);
      this.host = host;
    }
    open() {
      if (this.shut) return;
      let ended = false,
        ws;
      try {
        ws = this.ws = new WebSocket(`wss://${this.to || this.url}/.ws?v=5&ns=${this.url.split('.')[0]}`);
      } catch {
        return; // 주소가 잘못되었으면 공용 중계만 쓴다
      }
      const late = setTimeout(() => !this.ok && this.drop(), 9000),
        room = '/r/' + this.topic.split('/')[1];
      this.my = '';
      this.rx = performance.now();
      this.met = -1e9; // 친구의 것이 이 길로 온 때
      this.n = this.no = 0;
      this.drop = () => {
        if (ended) return;
        ended = true;
        clearTimeout(late);
        clearInterval(this.beat);
        if (!this.ok) this.to = null; // 옮긴 곳이 안 되면 처음 주소로
        this.ok = false;
        ws.onmessage = null;
        ws.close();
        if (!this.shut) setTimeout(() => this.open(), (this.wait = Math.min(this.wait * 1.6, 15000)));
      };
      let left = 0,
        part = '';
      ws.onmessage = (e) => {
        this.rx = performance.now();
        // 긴 것은 몇 조각인지 먼저 알려 주고 나눠서 온다
        let s = e.data;
        if (left) {
          part += s;
          if (--left) return;
          s = part;
          part = '';
        } else if (/^\d+$/.test(s)) {
          left = +s;
          return;
        }
        const { t, d } = JSON.parse(s);
        if (t === 'c') {
          if (d.t === 'h') {
            // 방장 자리는 a, 손님 자리는 b 로 시작한다. 서로 상대 쪽만 들어 내려받는 양을 아낀다
            const at = this.host ? 'b' : 'a';
            this.my = room + '/' + (this.host ? 'a' : 'b') + uid().slice(1);
            this.ask('o', { p: this.my, d: null }); // 끊기면 내 자리를 지운다
            this.join = this.ask('q', { p: room, q: { sp: at, ep: at + 'z', i: '.key' }, t: 1, h: '' });
          } else if (d.t === 'r') {
            this.wait = 100;
            this.drop();
            this.to = d.d; // 다른 곳으로 옮겨 달라고 한다
          } else if (d.t === 's') this.drop();
        } else if (d.r === this.join) {
          if (d.b.s !== 'ok') return this.drop();
          this.join = null;
          this.ok = true;
          this.wait = 1500;
          this.beat = setInterval(() => this.ask('s', { c: {} }), 2000);
          this.on(null, this);
        } else if (d.a === 'd' && typeof d.b.d === 'string') {
          this.on(
            Uint8Array.from(atob(d.b.d), (c) => c.charCodeAt(0)),
            this,
          );
        }
      };
      ws.onclose = this.drop;
    }
    ask(a, b) {
      const s = JSON.stringify({ t: 'd', d: { r: ++this.n, a, b } });
      if (s.length <= CUT) this.raw(s);
      else {
        this.raw(String(Math.ceil(s.length / CUT)));
        for (let i = 0; i < s.length; i += CUT) this.raw(s.slice(i, i + CUT));
      }
      return this.n;
    }
    send(data) {
      if (!this.ok || this.ws.bufferedAmount > 60000) return;
      let s = '';
      for (const c of data) s += String.fromCharCode(c);
      this.ask('p', { p: this.my + '/' + (this.no++ % SLOTS), d: btoa(s) });
    }
    close() {
      if (this.ok) this.ask('p', { p: this.my, d: null });
      super.close();
    }
  }

  // o: { code, host, hello() 늘 알려 줄 것, on(이름, 값), 다시 들어올 때는 전에 쓰던 id 와 peer }
  class Room {
    constructor(o) {
      this.id = uid();
      this.peer = null;
      this.long = false; // 경기 중
      this.tries = 0;
      Object.assign(this, o);
      this.lines = [];
      this.heard = this.near = this.last = performance.now();
      this.start().catch(() => this.on('fail'));
    }
    async start() {
      // 방 번호 여섯 자리에서 만나는 곳 이름과 열쇠를 함께 만든다
      const raw = await crypto.subtle.importKey('raw', te.encode(this.code), 'PBKDF2', false, ['deriveBits']),
        bits = new Uint8Array(
          await crypto.subtle.deriveBits(
            { name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('geupsik1-room'), iterations: 150000 },
            raw,
            384,
          ),
        );
      this.key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
      if (this.dead) return;
      const topic = 'geupsik1/' + [...bits.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
      this.lines = HOSTS.map((u) => new Line(u, topic, (d, l) => (d ? this.read(d, l) : this.up())));
      if (OWN) this.lines.unshift((this.own = new Own(OWN, topic, (d, l) => (d ? this.read(d, l) : this.up()), this.host)));
      this.tick = setInterval(() => this.beat(), 1000);
      setTimeout(() => !this.dead && !this.was && this.on('fail'), 11000);
    }
    up() {
      if (!this.was) {
        this.was = true;
        this.on('up');
      }
      this.hey();
    }
    get direct() {
      return !!this.dc && this.dc.readyState === 'open' && performance.now() - this.near < 3000; // 열려 있어도 조용하면 끊긴 것이다
    }
    // 두 사람 모두 전용 중계에 있다
    get close2() {
      return !!this.own && this.own.ok && performance.now() - this.own.met < 3000;
    }
    hey() {
      const m = { k: 'hey', v: VER, d: this.hello(), a: document.hidden };
      if (!this.host || this.peer) this.cast(m);
      if (this.dc && this.dc.readyState === 'open') this.dc.send(JSON.stringify(m));
    }
    beat() {
      const now = performance.now();
      // 내 휴대폰이 잠들었다 깼다: 그동안 못 들은 것은 친구 탓이 아니다
      if (now - this.last > 4000) {
        this.heard = now;
        for (const l of this.lines) l.rx = now;
      }
      this.last = now;
      if (this.peer && now - this.heard > (this.long ? HOLD : GONE)) this.lost();
      // 내가 보낸 인사도 되돌아오므로, 조용하면 그 중계와는 끊긴 것이다
      if (this.peer) for (const l of this.lines) if (l.ok && now - l.rx > 6000) l.drop();
      if (this.dc && now - this.near > 8000 && this.dc.readyState === 'open') {
        this.unlink();
        this.tries = 0;
      }
      this.hey();
      if (this.host && this.peer && !this.direct && ++this.tries % 6 === 1 && this.tries < 20) this.offer().catch(() => {});
    }
    lost() {
      if (!this.peer) return;
      this.peer = null;
      this.unlink();
      this.on('gone');
    }
    unlink() {
      const p = this.pc;
      this.pc = this.dc = null;
      if (p) p.close();
    }
    async seal(m) {
      const iv = crypto.getRandomValues(new Uint8Array(12)),
        c = new Uint8Array(
          await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv },
            this.key,
            te.encode(JSON.stringify({ ...m, f: this.id, to: m.to || this.peer })),
          ),
        ),
        o = new Uint8Array(12 + c.length);
      o.set(iv);
      o.set(c, 12);
      return o;
    }
    // 드물게 보내는 것은 모든 중계로
    async cast(m) {
      if (!this.key || !this.lines.some((l) => l.ok)) return;
      const d = await this.seal(m);
      for (const l of this.lines) l.send(d);
    }
    // 경기 중에 쉬지 않고 보내는 것
    async fast(m) {
      if (this.direct) {
        if (this.dc.bufferedAmount < 40000) this.dc.send(JSON.stringify(m));
        return;
      }
      // 한 곳이 멈칫해도 끊기지 않게 모든 중계로 보내고, 먼저 온 것을 쓴다
      if (!this.peer || !this.lines.some((l) => l.ok)) return;
      const d = await this.seal(m),
        now = performance.now(),
        calm = this.close2 && now - this.own.met < 400; // 전용 중계가 잘 되면 공용은 가장 빠른 첫째만 쓴다. 전용이 잠깐 멈칫할 때를 메워 준다
      for (const l of this.lines)
        if (l.ok && (l === this.own || !(now - l.at < (calm && l !== this.lines[1] ? 500 : 105)))) {
          l.at = now; // 공용 중계는 한 사람이 1초에 열 번쯤까지만 받아 준다
          l.send(d);
        }
    }
    async read(d, l) {
      let m;
      try {
        m = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key, d.slice(12))));
      } catch {
        return; // 우리 방의 것이 아니다
      }
      if (this.dead || !m || m.f === this.id || (m.to && m.to !== this.id)) return;
      if (l === this.own && (!this.peer || m.f === this.peer)) l.met = performance.now();
      if (m.k === 'full' && !this.peer) return this.on('full');
      if (!this.peer) {
        if (m.k !== 'hey') return;
        if (!!(m.d && m.d.host) === this.host) return; // 방장끼리, 손님끼리는 만나지 않는다
        if (m.v !== VER) return this.on('old');
        this.peer = m.f;
        this.heard = performance.now();
        this.tries = 0;
        this.via = l;
        this.on('peer', m.d);
        this.hey();
      } else if (m.f !== this.peer) {
        // 있던 친구가 한동안 조용하면 새로 온 사람에게 자리를 내준다
        if (this.host && m.k === 'hey' && performance.now() - this.heard > 6000) this.lost();
        else if (this.host && m.k === 'hey' && performance.now() - this.heard < 2500) this.cast({ k: 'full', to: m.f });
        return;
      }
      if (!this.via || !this.via.ok) this.via = l;
      this.got(m);
    }
    got(m) {
      this.heard = performance.now();
      if (m.k === 'hey') this.on('hey', m.d, m.a);
      else if (m.k === 'bye') this.lost();
      else if (m.k === 'rtc') this.rtc(m.d).catch(() => {});
      else this.on(m.k, m);
    }
    // ---- 바로 잇기 ----
    link() {
      this.unlink();
      const pc = (this.pc = new RTCPeerConnection({
        iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }],
      }));
      pc.onconnectionstatechange = () => pc === this.pc && pc.connectionState === 'failed' && this.unlink();
      return pc;
    }
    wire(dc) {
      this.dc = dc;
      dc.onopen = () => (this.near = performance.now());
      dc.onmessage = (e) => {
        this.near = performance.now();
        try {
          this.got(JSON.parse(e.data));
        } catch {}
      };
    }
    async full(pc) {
      if (pc.iceGatheringState !== 'complete')
        await new Promise((r) => {
          setTimeout(r, 1500);
          pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r());
        });
      const { type, sdp } = pc.localDescription;
      return { type, sdp };
    }
    async offer() {
      if (!window.RTCPeerConnection) return;
      const pc = this.link();
      this.wire(pc.createDataChannel('v', { ordered: false, maxRetransmits: 0 }));
      await pc.setLocalDescription(await pc.createOffer());
      const d = await this.full(pc);
      if (pc === this.pc) this.cast({ k: 'rtc', d });
    }
    async rtc(d) {
      if (!window.RTCPeerConnection || !d) return;
      if (d.type === 'answer') {
        if (this.host && this.pc && this.pc.signalingState === 'have-local-offer') await this.pc.setRemoteDescription(d);
      } else if (d.type === 'offer' && !this.host && d.sdp !== this.sdp) {
        this.sdp = d.sdp;
        const pc = this.link();
        pc.ondatachannel = (e) => this.wire(e.channel);
        await pc.setRemoteDescription(d);
        await pc.setLocalDescription(await pc.createAnswer());
        const a = await this.full(pc);
        if (pc === this.pc) this.cast({ k: 'rtc', d: a });
      }
    }
    async close() {
      if (this.dead) return;
      this.dead = true;
      clearInterval(this.tick);
      if (this.peer) {
        if (this.direct) this.dc.send('{"k":"bye"}');
        await this.cast({ k: 'bye' }).catch(() => {});
      }
      setTimeout(() => {
        this.unlink();
        for (const l of this.lines) l.close();
      }, 300);
    }
  }
  return { Room, code };
})();
