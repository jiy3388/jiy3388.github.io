"""선수 모형을 만든다. 부드러운 덩어리(거리 함수)를 합쳐 겉면을 뽑고, 뼈마다 따라 움직일 비율을 매긴다.
쓰는 법: python3 build_player.py ../model.js   (numpy scipy scikit-image fast-simplification)
앞은 +z, 위는 +y, 왼손은 +x, 단위는 미터."""
import sys, json, base64, gzip
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
V = np.array
A0 = .8                                              # 만들 때 팔을 벌린 각도
SH, UP, FO = V([.158, 1.335, -.012]), .25, .225
ad = V([np.sin(A0), -np.cos(A0), 0]); EL = SH + ad * UP; WR = EL + ad * FO
HP, KN, AN = V([.086, .895, 0]), V([.092, .485, .008]), V([.092, .085, -.018])
BONES = [('hips', -1, [0, .93, 0]), ('spine', 0, [0, 1.03, 0]), ('chest', 1, [0, 1.17, 0]), ('neck', 2, [0, 1.40, -.012]), ('head', 3, [0, 1.465, 0]),
         ('armL', 2, SH), ('foreL', 5, EL), ('handL', 6, WR), ('armR', 2, SH * [-1, 1, 1]), ('foreR', 8, EL * [-1, 1, 1]), ('handR', 9, WR * [-1, 1, 1]),
         ('legL', 0, HP), ('shinL', 11, KN), ('footL', 12, AN), ('legR', 0, HP * [-1, 1, 1]), ('shinR', 14, KN * [-1, 1, 1]), ('footR', 15, AN * [-1, 1, 1]), ('tail', 4, [0, 1.685, -.10])]
ID = {b[0]: i for i, b in enumerate(BONES)}
SKIN, SHIRT, SHORT, PAD, SOCK, SHOE, SOLE, HAIR, BAND, FACE = range(10)

def cone(p, a, b, r1, r2):                            # 양 끝 굵기가 다른 둥근 막대
    a, b = V(a, float), V(b, float); ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(p - a - h[..., None] * ba, axis=-1) - (r1 + (r2 - r1) * h)
def ell(p, c, r):
    r = V(r, float); q = (p - V(c, float)); k = np.linalg.norm(q / r, axis=-1); return k * (k - 1) / np.maximum(np.linalg.norm(q / r ** 2, axis=-1), 1e-6)
def su(k, *d):                                       # 부드럽게 합치기
    o = d[0]
    for e in d[1:]: h = np.clip(.5 + .5 * (e - o) / k, 0, 1); o = e + (o - e) * h - k * h * (1 - h)
    return o
def cut(d, *c):
    for e in c: d = np.maximum(d, e)
    return d
def path(p, pts, rs, k=.012): return su(k, *[cone(p, pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)])
def mesh(f, lo, hi, h, tris, mirror=False):
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(g)
    v, t, _, _ = marching_cubes(d, 0, spacing=(h,) * 3); v = v + lo; t = t[:, ::-1]
    if len(t) > tris: v, t = fs.simplify(v.astype(np.float32), t.astype(np.int32), target_count=tris, agg=3)
    e = 1e-3; n = np.stack([f(v + e * V(a)) - f(v - e * V(a)) for a in np.eye(3)], -1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if (np.sum(c * n[t[:, 0]], 1) > 0).mean() < .5: t = t[:, ::-1]
    return v, n, t
def sm(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

OUT = {'v': [], 'n': [], 't': [], 'm': [], 'b': [], 'w': []}
def put(v, n, t, m, W, o=None, both=False):
    o = o or OUT
    def add(v, n, t, W):
        w = np.zeros((len(v), len(BONES)))
        for k, x in W.items(): w[:, ID[k]] += x
        i = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, i, 1); x /= x.sum(1, keepdims=True); base = sum(len(q) for q in o['v'])
        o['v'].append(v); o['n'].append(n); o['t'].append(t + base); o['m'].append(np.full(len(v), m) if np.isscalar(m) else m); o['b'].append(i); o['w'].append(x)
    add(v, n, t, W(v))
    if both: f = V([-1, 1, 1]); W0 = W(v); add(v * f, n * f, t[:, ::-1], {k[:-1] + 'R' if k.endswith('L') else k: x for k, x in W0.items()})

# ---- 몸통 무게 ----
def torso(v):
    a, b = sm(.96, 1.07, v[:, 1]), sm(1.08, 1.22, v[:, 1]); return {'hips': 1 - a, 'spine': a * (1 - b), 'chest': a * b}
def shirt_w(v):
    s = np.where(v[:, 0] > 0, 1, -1); u = np.stack([np.abs(v[:, 0]), v[:, 1], v[:, 2]], 1) - SH; along = u @ ad; far = np.linalg.norm(u - np.clip(along, 0, 1)[:, None] * ad, axis=1); k = sm(-.055, .07, along) * sm(.104, .080, far) * sm(1.12, 1.2, v[:, 1]); T = torso(v)
    return {**{n: x * (1 - k) for n, x in T.items()}, 'armL': k * (s > 0), 'armR': k * (s < 0)}
def arm_w(v): a = (v - SH) @ ad; e = sm(UP - .045, UP + .045, a); h = sm(UP + FO - .02, UP + FO + .025, a); return {'armL': 1 - e, 'foreL': e * (1 - h), 'handL': h}
def leg_w(v): y = v[:, 1]; k = sm(KN[1] + .06, KN[1] - .06, y); f = sm(AN[1] + .05, AN[1] - .02, y); return {'legL': 1 - k, 'shinL': k * (1 - f), 'footL': f}
def short_w(v):
    k = sm(.95, .85, v[:, 1]) * sm(0, .04, np.abs(v[:, 0])); s = v[:, 0] > 0; return {'hips': 1 - k, 'legL': k * s, 'legR': k * ~s}
one = lambda b: lambda v: {b: np.ones(len(v))}

# ---- 팔과 손 ----
def arm(p):
    hx = np.cross(ad, [0, 0, 1.]); tip = lambda d, z, l: WR + ad * d + V([0, 0, z]) + hx * l
    hand = su(.014, cone(p, WR, tip(.055, 0, 0), .021, .027), *[cone(p, tip(.075, z, 0), tip(.135 - abs(z - .006) * .7, z * 1.15, -.006), .0125, .0095) for z in (-.03, -.010, .010, .029)], cone(p, tip(.02, .022, -.004), tip(.07, .05, -.012), .013, .010))
    return su(.02, cone(p, SH + ad * .118, EL, .043, .038), cone(p, EL, EL + ad * .08, .0385, .0395), cone(p, EL + ad * .08, WR, .0395, .0245), hand)
put(*mesh(arm, (.1, .86, -.075), (.62, 1.42, .085), .0055, 1150), SKIN, arm_w, both=True)
# 팔 보호대 (한쪽 색을 다르게)
put(*mesh(lambda p: cut(cone(p, EL + ad * .03, WR, .0455, .031), -((p - EL) @ ad - .055), (p - EL) @ ad - .17), (.3, .9, -.06), (.52, 1.2, .05), .006, 260), PAD, arm_w, both=True)

# ---- 다리 ----
leg = lambda p: su(.03, cone(p, HP, KN, .084, .055), cone(p, KN, KN + [0, -.13, -.018], .052, .054), cone(p, KN + [0, -.13, -.018], AN, .054, .036))
put(*mesh(leg, (-.01, .24, -.11), (.2, .80, .1), .0065, 700), SKIN, leg_w, both=True)
put(*mesh(lambda p: cut(su(.02, cone(p, KN + [0, .055, 0], KN, .0705, .0665), cone(p, KN, KN + [0, -.075, -.004], .067, .0655), ell(p, KN + [0, -.005, .04], [.05, .062, .036])), p[..., 1] - KN[1] - .085, KN[1] - .095 - p[..., 1]), (0, .36, -.09), (.19, .59, .11), .006, 420), PAD, leg_w, both=True)
put(*mesh(lambda p: cut(leg(p) - .005, p[..., 1] - .33, .05 - p[..., 1]), (0, .03, -.1), (.19, .35, .07), .006, 380), SOCK, leg_w, both=True)
def shoe(p):
    u = su(.03, cone(p, AN + [0, -.032, -.022], AN + [.004, -.045, .125], .047, .043), cone(p, AN + [0, .012, -.006], AN + [0, -.02, .03], .043, .044)); return cut(u, .0 - p[..., 1])
v, n, t = mesh(shoe, (.02, -.01, -.11), (.17, .16, .17), .0055, 620); put(v, n, t, np.where(v[:, 1] < .026, SOLE, SHOE), one('footL'), both=True)

# ---- 옷 ----
def shirt(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); al = (q - SH) @ ad
    body = su(.07, ell(p, (0, 1.255, -.004), (.156, .15, .102)), ell(p, (0, 1.09, .002), (.129, .17, .093)), cut(ell(p, (0, .95, -.007), (.184, .3, .15)), .835 - p[..., 1]), cone(q, (.05, 1.352, -.012), SH + [-.012, -.008, 0], .056, .056))
    sl = cut(cone(q, SH - ad * .02, SH + ad * .22, .062, .074), al - .16); d = su(.03, body, sl)
    return cut(d, .868 + .006 * np.cos(p[..., 0] * 22) - p[..., 1], -(np.linalg.norm((p - V([0, 1.425, .008])) * [1, .9, 1], axis=-1) - .066))
put(*mesh(shirt, (-.33, .85, -.19), (.33, 1.44, .18), .0068, 2300), SHIRT, shirt_w)
def shorts(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); return cut(su(.035, ell(p, (0, .93, -.004), (.148, .1, .108)), cut(cone(q, HP + [0, .01, 0], HP + [.012, -.2, .004], .092, .098), .765 - p[..., 1])), .765 - p[..., 1])
put(*mesh(shorts, (-.23, .74, -.14), (.23, 1.0, .14), .0068, 1200), SHORT, short_w)
put(*mesh(lambda p: cone(p, (0, 1.36, -.016), (0, 1.50, .002), .050, .046), (-.08, 1.3, -.09), (.08, 1.56, .08), .007, 220), SKIN, lambda v: {'chest': 1 - sm(1.36, 1.42, v[:, 1]), 'neck': sm(1.36, 1.42, v[:, 1])})

# ---- 얼굴 ----
HC = V([0, 1.612, -.004])
def skull(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    d = su(.045, ell(p, HC + [0, .012, -.012], (.108, .122, .118)), ell(p, HC + [0, -.058, .026], (.079, .075, .076)), ell(p, HC + [0, -.108, .056], (.029, .026, .03)))
    return su(.012, d, cone(p, HC + [0, -.035, .108], HC + [0, -.05, .118], .003, .0065), ell(q, HC + [.107, -.022, -.012], (.014, .031, .021)))
v, n, t = mesh(skull, (-.14, 1.46, -.15), (.14, 1.76, .14), .005, 1700); put(v, n, t, FACE, one('head'))

# ---- 머리 모양 네 가지 ---- 큰 덩어리에 굵은 가닥을 겹친다
def cap(p, back=1.53, g=.0):
    face = np.maximum(p[..., 1] - 1.668 - .1 * np.abs(p[..., 0]), 0) * 0
    shell = ell(p, HC + [0, .018, -.018], (.121 + g, .132 + g, .131 + g))
    front = np.minimum(p[..., 2] - (.028 - np.abs(p[..., 0]) * .12), 1.70 - p[..., 1])   # 얼굴이 드러나는 앞쪽
    return cut(shell, np.minimum(front, 1), back - p[..., 1])
def lock(p, a, m, b, r=.026, e=.004):                 # 끝이 뾰족한 가닥
    a, m, b = V(a), V(m), V(b); P = [((1 - s) ** 2) * a + 2 * s * (1 - s) * m + s * s * b for s in np.linspace(0, 1, 6)]; R = [r * (1 - s ** 2.2) + e for s in np.linspace(0, 1, 6)]; return path(p, P, R, .006)
def bangs(p, L):                                      # L: (끝 x, 끝 y, 굵기)
    return su(.007, *[lock(p, (x * .35, 1.735, .045), (x * .95, 1.725, .125), (x, y, .117 - x * x * 4.2), r) for x, y, r in L])
def sides(p, y, r=.021): q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); return lock(q, (.072, 1.71, .055), (.118, 1.67, .07), (.108, y, .056), r)
fringe = [(-.075, 1.632, .025), (-.045, 1.622, .026), (-.012, 1.632, .025), (.026, 1.618, .027), (.062, 1.63, .026), (.088, 1.638, .02)]
part = [(-.086, 1.62, .025), (-.06, 1.645, .027), (-.03, 1.672, .024), (.03, 1.655, .028), (.062, 1.63, .028), (.09, 1.612, .022)]
B = (-.2, 1.2, -.36), (.2, 1.80, .16)
def hair_w(v): k = sm(-.105, -.135, v[:, 2]) * sm(1.70, 1.66, v[:, 1] - 0 * v[:, 0]) if 0 else 0; return {'head': np.ones(len(v))}
STY = {
  'pony': (lambda p: su(.012, cap(p, 1.55), bangs(p, fringe), sides(p, 1.53)), lambda p: su(.012, path(p, [(0, 1.70, -.115), (0, 1.715, -.175), (0, 1.66, -.225), (0, 1.56, -.235), (0, 1.45, -.215), (0, 1.37, -.18)], [.022, .043, .052, .046, .03, .006]), path(p, [(.02, 1.68, -.19), (.045, 1.58, -.22), (.04, 1.46, -.23)], [.03, .03, .005]), path(p, [(-.02, 1.68, -.19), (-.045, 1.56, -.21), (-.035, 1.44, -.2)], [.03, .028, .005])), (0, 1.703, -.125)),
  'bob': (lambda p: su(.014, cap(p, 1.50, .006), bangs(p, [(-.08, 1.642, .025), (-.05, 1.632, .027), (-.017, 1.634, .027), (.017, 1.63, .027), (.05, 1.633, .027), (.08, 1.642, .025)]), sides(p, 1.495, .027), *[lock(p, (.11 * np.sin(a), 1.68, -.02 - .11 * np.cos(a)), (.15 * np.sin(a), 1.58, -.02 - .15 * np.cos(a)), (.112 * np.sin(a), 1.475, -.015 - .112 * np.cos(a)), .036) for a in np.linspace(-1.7, 1.7, 9)]), None, None),
  'bun': (lambda p: su(.012, cap(p, 1.55), bangs(p, part), sides(p, 1.55, .016)), lambda p: su(.012, ell(p, (0, 1.775, -.10), (.062, .055, .06)), path(p, [(-.045, 1.77, -.12), (0, 1.80, -.145), (.045, 1.775, -.12)], [.018, .022, .018])), (0, 1.735, -.09)),
  'twin': (lambda p: su(.012, cap(p, 1.55), bangs(p, fringe[::-1] if 0 else [(-x, y, r) for x, y, r in fringe]), sides(p, 1.545, .018)), lambda p: su(.01, *[path(np.stack([p[..., 0] * s, p[..., 1], p[..., 2]], -1), [(.095, 1.60, -.085), (.14, 1.59, -.10), (.158, 1.53, -.10), (.15, 1.44, -.085), (.135, 1.37, -.06)], [.02, .036, .038, .028, .005]) for s in (1, -1)]), None),
}
hairs = {}
for k, (f, tail, band) in STY.items():
    o = {q: [] for q in OUT}; put(*mesh(f, (-.17, 1.44, -.2), (.17, 1.80, .17), .0055, 2100), HAIR, one('head'), o)
    if tail: put(*mesh(tail, (-.21, 1.33, -.31), (.21, 1.86, .0), .006, 900), HAIR, one('tail'), o)
    if band: put(*mesh(lambda p: ell(p, band, (.032, .03, .022) if k == 'pony' else (.05, .016, .05)), (-.07, 1.64, -.2), (.07, 1.79, .0), .006, 200), BAND, one('head'), o)
    if k == 'twin':
        for s in (1, -1): put(*mesh(lambda p: ell(p, (s * .108, 1.60, -.088), (.026, .026, .026)), (-.15, 1.55, -.13), (.15, 1.64, -.05), .006, 150), BAND, one('head'), o)
    hairs[k] = o

blob = b''
def pack(o):
    global blob; v, n, t, m, b, w = [np.concatenate(o[k]) for k in ('v', 'n', 't', 'm', 'b', 'w')]
    a = np.zeros(len(v), dtype=[('p', '<i2', 3), ('m', '<i2'), ('n', 'i1', 4), ('b', 'u1', 4), ('w', 'u1', 4)]); a['p'] = np.round(v * 1e4); a['m'] = m; a['n'][:, :3] = np.round(n * 127); a['b'] = b; a['w'] = np.round(w * 255)
    r = {'off': len(blob), 'nv': len(v), 'ni': t.size}; blob += a.tobytes() + t.astype('<u2').tobytes(); blob += b'\0' * (-len(blob) % 4); return r
D = {'bones': [[b[0], b[1], [round(float(x), 4) for x in b[2]]] for b in BONES], 'arm': A0, 'body': pack(OUT), 'hair': {k: pack(o) for k, o in hairs.items()}}
# 관중: 같은 몸을 가볍게 줄여 응원 자세로 굳힌다
open(sys.argv[1], 'w').write('// tools/build_player.py 가 만든 파일. 직접 고치지 말 것\nwindow.PMODEL=' + json.dumps(D, separators=(',', ':'))[:-1] + ',"data":"' + base64.b64encode(gzip.compress(blob, 9)).decode() + '"};\n')
print({k: (x['nv'], x['ni'] // 3) for k, x in [('body', D['body']), *D['hair'].items()]}, len(blob) // 1024, 'KB')
