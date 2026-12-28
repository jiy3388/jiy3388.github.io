// 게임 속 선수를 표준 3D 파일(GLB)로 내보낸다. 뼈대 39개와 동작이 함께 들어간다
// 쓰는 법: node export_glb.js <선수 0~3> <나올 파일.glb> <임시 폴더>   (playwright, 그리고 python3 에 xatlas numpy scipy pillow)
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  { execFileSync } = require('child_process');
const [, , who = '0', out = 'ace.glb', tmp = '.'] = process.argv,
  py = (step) => execFileSync('python3', [path.join(__dirname, 'glb.py'), step, tmp, out], { stdio: 'inherit' });
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'],
    }),
    p = await b.newPage({ viewport: { width: 300, height: 200 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600)));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => window.VG);
  // 1. 모양, 뼈대, 동작을 꺼낸다
  const data = await p.evaluate((a) => {
    const C = Player.CHAR[a],
      d = (window.D0 = Player.make({ hair: a, hc: C.hc, skin: C.skin, eye: a, num: C.num }, { own: 1, name: '' })),
      bones = [];
    d.g.traverse((o) => o.isBone && bones.push(o));
    const mesh = (window.M0 = []);
    d.g.traverse((o) => o.isSkinnedMesh && !o.material.uniforms.line.value && !o.material.uniforms.flip.value && mesh.push(o));
    const sk = mesh[0].skeleton,
      order = sk.bones,
      trs = () => order.map((q) => [q.position.toArray(), q.quaternion.toArray()].flat().map((v) => +v.toFixed(5)));
    const rest = trs(),
      inv = sk.boneInverses.map((m) => m.toArray());
    // 동작: [이름, [[시각, 자세, 뜬 높이], …]]
    const CLIPS = [
      [
        'Idle',
        [
          [0, 'ready'],
          [1.2, 'watch'],
          [2.4, 'ready'],
        ],
      ],
      [
        'Receive',
        [
          [0, 'ready'],
          [0.35, 'bump'],
          [0.6, 'bump'],
          [0.8, 'bumpUp'],
          [1.3, 'ready'],
        ],
      ],
      [
        'Set',
        [
          [0, 'ready'],
          [0.4, 'set'],
          [0.65, 'set'],
          [0.8, 'setUp'],
          [1.4, 'ready'],
        ],
      ],
      [
        'Spike',
        [
          [0, 'ready'],
          [0.3, 'crouch'],
          [0.6, 'wind', 0.55],
          [0.8, 'wind', 0.75],
          [0.9, 'smash', 0.72],
          [1.05, 'follow', 0.5],
          [1.3, 'crouch'],
          [1.7, 'ready'],
        ],
      ],
      [
        'Block',
        [
          [0, 'watch'],
          [0.3, 'crouch'],
          [0.55, 'block', 0.5],
          [0.85, 'block', 0.5],
          [1.15, 'crouch'],
          [1.5, 'watch'],
        ],
      ],
      [
        'Cheer',
        [
          [0, 'stand'],
          [0.4, 'guts'],
          [0.8, 'guts'],
          [1.1, 'cheer', 0.3],
          [1.5, 'cheer'],
          [2, 'stand'],
        ],
      ],
      [
        'Pose',
        [
          [0, 'aceA'],
          [1.5, 'aceA'],
          [1.9, 'aceB'],
          [3, 'aceB'],
          [3.4, 'aceA'],
        ],
      ],
    ];
    const at = (pose, air) => {
      for (let i = 0; i < 4; i++) d.update(9, pose, { t: 0, sp: 0, fwd: 0, side: 0, tilt: 0, air: air || 0, vy: 0 });
      const r = trs();
      r[0][1] += air || 0;
      return r;
    };
    const clips = CLIPS.map(([name, keys]) => ({ name, t: keys.map((k) => k[0]), k: keys.map((k) => at(k[1], k[2])) }));
    const arr = (g, n) => Array.from(g.getAttribute(n).array);
    return {
      bones: order.map((q) => [q.name, order.indexOf(q.parent)]),
      rest,
      inv,
      clips,
      mesh: mesh.map((o) => ({
        p: arr(o.geometry, 'position'),
        n: arr(o.geometry, 'normal'),
        m: arr(o.geometry, 'mid'),
        i: arr(o.geometry, 'skinIndex'),
        w: arr(o.geometry, 'skinWeight'),
        t: Array.from(o.geometry.index.array),
      })),
    };
  }, +who);
  fs.writeFileSync(tmp + '/glb_in.json', JSON.stringify(data));
  py('unwrap');
  // 2. 게임이 칠하는 색을 펼친 그림 위에 그대로 찍는다
  const uv = JSON.parse(fs.readFileSync(tmp + '/glb_uv.json'));
  const png = await p.evaluate((uv) => {
    const T = THREE,
      N = 2048,
      R = new T.WebGLRenderer({ preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true }),
      sc = new T.Scene(),
      cam = new T.Camera();
    R.setSize(N, N, false);
    R.setClearColor(0, 0);
    return uv.map((q, k) => {
      const src = M0[k].material,
        g = new T.BufferGeometry(),
        f = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s));
      f('position', q.p, 3);
      f('normal', q.n, 3);
      f('mid', q.m, 2);
      f('uv', q.uv, 2);
      g.setIndex(new T.BufferAttribute(new Uint32Array(q.t), 1));
      const m = new T.ShaderMaterial({
        uniforms: src.uniforms,
        extensions: src.extensions,
        side: T.DoubleSide,
        depthTest: false,
        blending: T.NoBlending,
        vertexShader:
          'attribute vec2 mid;varying vec3 vP,vN,vB,vV,vR,vE;varying float vM;void main(){vP=vB=position;vR=normal;vN=normal;vM=mid.x;vV=normal;' +
          'vE=vM>10.5&&vM<11.5||vM>13.5?vec3(1.,0.,0.):vM>9.5?vec3(0.,0.,1.):normal;gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0.,1.);}',
        fragmentShader: src.fragmentShader
          .replace('c=lin(c);vec3 n=normalize(vN)', 'gl_FragColor=vec4(c,al);return;c=lin(c);vec3 n=normalize(vN)')
          .replace('smoothstep(.2,.4,sign(x)*normalize(vE).x)', '0.') // 보는 방향에 따라 바뀌는 옆머리는 파일에 담을 수 없어 앞모습대로 둔다
          .replaceAll('!gl_FrontFacing', 'false'),
      });
      const o = new T.Mesh(g, m);
      o.frustumCulled = false;
      sc.clear();
      sc.add(o);
      R.render(sc, cam);
      return R.domElement.toDataURL('image/png').split(',')[1];
    });
  }, uv);
  png.forEach((s, i) => fs.writeFileSync(`${tmp}/glb_${i}.png`, Buffer.from(s, 'base64')));
  await b.close();
  py('join');
})();
