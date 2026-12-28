// 배구 한판 전용 중계. 같은 방에 들어온 사람끼리 온 것을 그대로 전해 준다.
// 내용은 게임이 잠가서 보내므로 여기서는 읽을 수 없고, 아무것도 저장하지 않는다.
import { DurableObject } from 'cloudflare:workers';

const MOST = 8, // 한 방의 연결 수. 끊긴 줄 모르는 옛 연결까지 넉넉히
  BIG = 40000, // 한 번에 보낼 수 있는 크기
  FAST = 80; // 한 사람이 1초에 보낼 수 있는 횟수

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // 살아 있는지 묻는 말에는 방을 깨우지 않고 답한다
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'q'));
    this.count = new Map();
  }
  async fetch() {
    const all = this.ctx.getWebSockets();
    if (all.length >= MOST) all[0].close(1008, 'old');
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, m) {
    if (typeof m === 'string' || m.byteLength > BIG) return ws.close(1009, 'size');
    const now = Date.now();
    let c = this.count.get(ws);
    if (!c || now - c.at > 1000) this.count.set(ws, (c = { at: now, n: 0 }));
    if (++c.n > FAST) return;
    for (const o of this.ctx.getWebSockets())
      if (o !== ws)
        try {
          o.send(m);
        } catch {}
  }
  webSocketClose(ws) {
    this.count.delete(ws);
    try {
      ws.close();
    } catch {}
  }
  webSocketError(ws) {
    this.count.delete(ws);
  }
}

export default {
  async fetch(req, env) {
    const room = /^\/r\/([0-9a-f]{32})$/.exec(new URL(req.url).pathname);
    if (!room) return new Response('배구 한판 중계가 켜져 있어요.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket', { status: 426 });
    // 우리 게임에서 온 것만 받는다
    if (!env.ORIGIN.split(' ').includes(req.headers.get('Origin'))) return new Response('no', { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(room[1]), { locationHint: 'apac-ne' }).fetch(req);
  },
};
