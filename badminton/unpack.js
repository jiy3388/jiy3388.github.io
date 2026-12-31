// 입체 자료 풀기: tools/pack.py 가 손실 없이 줄인 것을 원래 바이트 그대로 되돌린다
async function unpack(text, groups, cols, iw) {
  'use strict';
  const gz = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const src = new Uint8Array(
    await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  );
  const out = new Uint8Array(Math.max(...groups.map((g) => g.off + g.nv * 20 + g.ni * iw)));
  let p = 0;
  // 바이트 자리별로 흩어진 차이를 모아 앞 값에 더한다
  const column = (at, n, step, w) => {
    let v = 0;
    for (let i = 0; i < n; i++, at += step) {
      let z = 0;
      for (let k = 0; k < w; k++) z |= src[p + i + n * k] << (8 * k);
      v = (v + (z & 1 ? ~(z >>> 1) : z >>> 1)) | 0;
      for (let k = 0; k < w; k++) out[at + k] = v >>> (8 * k);
    }
    p += n * w;
  };
  for (const g of groups) {
    let at = g.off;
    for (const w of cols) {
      column(at, g.nv, 20, w);
      at += w;
    }
    column(g.off + g.nv * 20, g.ni, iw, iw);
  }
  return out.buffer;
}
