// 선수를 찍어 버튼에 붙일 작은 사진을 만든다
window.Hub = (R) => {
  'use strict';
  const T = THREE;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(20, 1, 0.5, 30);
  // who: { d 인형, x, y, z, yaw, pose, mood, look }. 바탕이 투명한 사진을 canvas 에 담는다
  function photo(canvas, who, eye, at, fov) {
    const { width: w, height: h } = canvas,
      rt = new T.WebGLRenderTarget(w, h, { samples: 4 }),
      px = new Uint8Array(w * h * 4),
      cc = R.getClearColor(new T.Color()),
      ca = R.getClearAlpha(),
      home = new Map();
    const move = (o) => {
      home.set(o, o.parent);
      S.add(o);
    };
    for (const q of who) {
      const d = q.d;
      d.g.scale.setScalar(1);
      d.g.position.set(q.x, q.y || 0, q.z || 0);
      d.g.rotation.set(0, q.yaw || 0, 0);
      d.g.visible = true;
      for (let i = 0; i < 16; i++)
        d.update(1 / 15, q.pose, { sp: 0, fwd: 0, side: 0, air: q.y || 0, tilt: 0, t: 0.4, look: q.look, mood: q.mood });
      move(d.g);
    }
    cam.fov = fov;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    cam.position.set(...eye);
    cam.lookAt(...at);
    R.setClearColor('#000000', 0);
    R.setRenderTarget(rt);
    R.clear();
    R.render(S, cam);
    R.readRenderTargetPixels(rt, 0, 0, w, h, px);
    R.setRenderTarget(null);
    R.setClearColor(cc, ca);
    rt.dispose();
    home.forEach((p, o) => (p ? p.add(o) : S.remove(o)));
    const g = canvas.getContext('2d'),
      m = g.createImageData(w, h);
    for (let r = 0; r < h; r++) m.data.set(px.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4);
    g.putImageData(m, 0, 0);
  }
  return { photo };
};
