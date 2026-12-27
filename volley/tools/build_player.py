"""선수 모형을 만든다. 부드러운 덩어리(거리 함수)를 합쳐 겉면을 뽑고, 뼈마다 따라 움직일 비율을 매긴다.
머리카락은 끝이 뾰족한 가닥을 한 올씩 심고, 옷 그늘은 블렌더로 계산한다.
쓰는 법: python3 build_player.py ../model.js   (numpy scipy scikit-image fast-simplification bpy)
앞은 +z, 위는 +y, 왼손은 +x, 단위는 미터."""
import sys, json, base64, gzip
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
V = np.array
A0 = .8                                              # 만들 때 팔을 벌린 각도
SH, UP, FO = V([.138, 1.330, -.012]), .25, .225
ad = V([np.sin(A0), -np.cos(A0), 0]); EL = SH + ad * UP; WR = EL + ad * FO
HP, KN, AN = V([.086, .895, 0]), V([.092, .485, .008]), V([.092, .085, -.018])
BONES = [('hips', -1, [0, .93, 0]), ('spine', 0, [0, 1.03, 0]), ('chest', 1, [0, 1.17, 0]), ('neck', 2, [0, 1.40, -.012]), ('head', 3, [0, 1.465, 0]),
         ('armL', 2, SH), ('foreL', 5, EL), ('handL', 6, WR), ('armR', 2, SH * [-1, 1, 1]), ('foreR', 8, EL * [-1, 1, 1]), ('handR', 9, WR * [-1, 1, 1]),
         ('legL', 0, HP), ('shinL', 11, KN), ('footL', 12, AN), ('legR', 0, HP * [-1, 1, 1]), ('shinR', 14, KN * [-1, 1, 1]), ('footR', 15, AN * [-1, 1, 1]), ('tail', 4, [0, 1.70, -.12]), ('tail2', 17, [0, 1.58, -.23])]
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
    for e in c: k = .008; h = np.clip(.5 - .5 * (e - d) / k, 0, 1); d = e + (d - e) * h + k * h * (1 - h)   # 끝단을 둥글려 매끈하게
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

OUT = {'v': [], 'n': [], 't': [], 'm': [], 'b': [], 'w': [], 'x': []}
def put(v, n, t, m, W, o=None, both=False, x=None):  # x: 머리카락은 뿌리 0 에서 끝 1, 몸은 나중에 그늘
    o = o or OUT
    X = np.ones(len(v)) if x is None else x
    def add(v, n, t, W):
        w = np.zeros((len(v), len(BONES)))
        for k, x in W.items(): w[:, ID[k]] += x
        i = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, i, 1); q /= q.sum(1, keepdims=True); base = sum(len(e) for e in o['v']); o['x'].append(X)
        o['v'].append(v); o['n'].append(n); o['t'].append(t + base); o['m'].append(np.full(len(v), m) if np.isscalar(m) else m); o['b'].append(i); o['w'].append(q)
    add(v, n, t, W(v))
    if both: f = V([-1, 1, 1]); W0 = W(v); add(v * f, n * f, t[:, ::-1], {k[:-1] + 'R' if k.endswith('L') else k: x for k, x in W0.items()})

# ---- 몸통 무게 ----
def torso(v):
    a, b = sm(.96, 1.07, v[:, 1]), sm(1.08, 1.22, v[:, 1]); return {'hips': 1 - a, 'spine': a * (1 - b), 'chest': a * b}
def shirt_w(v):
    s = np.where(v[:, 0] > 0, 1, -1); u = np.stack([np.abs(v[:, 0]), v[:, 1], v[:, 2]], 1) - SH; along = u @ ad; far = np.linalg.norm(u - np.clip(along, 0, 1)[:, None] * ad, axis=1); k = sm(-.055, .07, along) * sm(.104, .080, far) * sm(1.12, 1.2, v[:, 1]) * .28; T = torso(v)
    return {**{n: x * (1 - k) for n, x in T.items()}, 'armL': k * (s > 0), 'armR': k * (s < 0)}
def arm_w(v): a = (v - SH) @ ad; e = sm(UP - .045, UP + .045, a); h = sm(UP + FO - .02, UP + FO + .025, a); return {'armL': 1 - e, 'foreL': e * (1 - h), 'handL': h}
def leg_w(v): y = v[:, 1]; k = sm(KN[1] + .06, KN[1] - .06, y); f = sm(AN[1] + .05, AN[1] - .02, y); return {'legL': 1 - k, 'shinL': k * (1 - f), 'footL': f}
def short_w(v):
    k = sm(.95, .85, v[:, 1]) * sm(0, .04, np.abs(v[:, 0])); s = v[:, 0] > 0; return {'hips': 1 - k, 'legL': k * s, 'legR': k * ~s}
one = lambda b: lambda v: {b: np.ones(len(v))}

# ---- 팔과 손 ----
hx = np.cross(ad, [0, 0, 1.])                         # 손바닥이 보는 쪽
def arm(p):
    tip = lambda d, z, l=0.: WR + ad * d + V([0, 0, z]) + hx * l
    f = p - WR; along, side, th = f @ ad, f[..., 2], f @ hx
    palm = np.linalg.norm(np.stack([np.maximum(np.abs(along - .043) - .030, 0), np.maximum(np.abs(side - .002) - .024 - along * .05, 0), np.maximum(np.abs(th) - .003, 0)], -1), axis=-1) - .0095
    fing = [su(.004, cone(p, tip(.074, z), tip(.074 + l * .5, z * 1.12, .002), .0088, .0080), cone(p, tip(.074 + l * .5, z * 1.12, .002), tip(.074 + l, z * 1.16, .012), .0080, .0060)) for z, l in ((-.0265, .050), (-.0085, .066), (.0095, .070), (.0275, .062))]
    thumb = su(.006, cone(p, tip(.016, .020, .004), tip(.046, .044, .010), .0125, .0098), cone(p, tip(.046, .044, .010), tip(.074, .050, .016), .0098, .0066))
    hand = su(.007, palm, np.minimum.reduce(fing), thumb)
    return su(.018, cone(p, SH + V([-.012, -.004, 0]), SH + ad * .055, .0390, .0405), cone(p, SH + ad * .055, EL, .0405, .0325), cone(p, EL, EL + ad * .075, .0325, .0330), cone(p, EL + ad * .075, WR, .0330, .0230), hand)
put(*mesh(arm, (.07, .82, -.075), (.66, 1.42, .085), .0040, 2200), SKIN, arm_w, both=True)
def elbow(p):                                         # 팔꿈치 보호대: 가운데가 도톰하다
    a = (p - EL) @ ad; return cut(su(.014, cone(p, EL - ad * .07, EL + ad * .07, .0425, .0400), ell(p, EL + ad * .004 + V([0, 0, -.016]), (.034, .038, .030))) - .0010 * np.cos(a * 330), -a - .056, a - .058)
put(*mesh(elbow, (.2, .98, -.08), (.44, 1.26, .06), .0042, 620), PAD, arm_w, both=True)

# ---- 다리 ----
leg = lambda p: su(.03, cone(p, HP, KN + [0, .05, 0], .074, .048), cone(p, KN + [0, .05, 0], KN + [0, -.04, -.004], .048, .0415), cone(p, KN + [0, -.04, -.004], KN + [0, -.14, -.022], .0415, .0465), cone(p, KN + [0, -.14, -.022], AN, .0465, .0295))
put(*mesh(leg, (-.01, .24, -.11), (.2, .80, .1), .006, 850), SKIN, leg_w, both=True)
put(*mesh(lambda p: cut(su(.016, cone(p, KN + [0, .055, 0], KN, .0590, .0550), cone(p, KN, KN + [0, -.075, -.004], .0555, .0530), ell(p, KN + [0, .004, .030], [.042, .050, .036])), p[..., 1] - KN[1] - .08, KN[1] - .09 - p[..., 1]), (0, .36, -.09), (.19, .59, .11), .0045, 800), PAD, leg_w, both=True)
put(*mesh(lambda p: cut(leg(p) - .0055 - .0016 * np.cos(p[..., 1] * 420) * (p[..., 1] > .29), p[..., 1] - .335, .05 - p[..., 1]), (0, .03, -.1), (.19, .35, .07), .0045, 760), SOCK, leg_w, both=True)
def shoe(p):
    a = AN + [.002, 0, 0]; q = p - a
    up = su(.022, cone(p, a + [0, -.030, -.020], a + [.004, -.046, .118], .038, .034), cone(p, a + [0, .016, -.010], a + [0, -.010, .024], .0365, .039), cone(p, a + [0, -.005, .035], a + [.003, -.030, .085], .034, .028))
    toe = ell(p, a + [.004, -.053, .125], (.040, .031, .043)); up = su(.012, up, toe)
    sole = cut(su(.02, cone(p, a + [0, -.066, -.024], a + [.005, -.066, .122], .0425, .0425)), p[..., 1] - .030)
    return cut(np.minimum(up, sole), .001 - p[..., 1])
v, n, t = mesh(shoe, (.02, -.01, -.12), (.17, .17, .19), .0045, 950); put(v, n, t, np.where(v[:, 1] < .0305, SOLE, SHOE), one('footL'), both=True)

# ---- 옷 ---- 주름은 겨드랑이, 허리, 밑단에 직접 새긴다
ridge = lambda a: (1 - np.abs(np.sin(a))) ** 2
def shirt(p):
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; q = np.stack([x, y, z], -1); al = (q - SH) @ ad
    body = su(.07, ell(p, (0, 1.245, -.004), (.132, .15, .099)), ell(p, (0, 1.09, .002), (.123, .17, .091)), cut(ell(p, (0, .95, -.007), (.180, .3, .141)), .835 - y), cone(q, (.05, 1.342, -.012), SH + [.004, -.004, 0], .050, .051))
    d = body
    ux, uy = x - .120, y - 1.245; rr = np.hypot(ux, uy); an = np.arctan2(uy, -ux)
    d = d - 0.0014 * ridge(an * 4.2 + .5) * sm(.02, .05, rr) * sm(.15, .06, rr) * (x < .128)                          # 겨드랑이에서 퍼지는 주름
    d = d - 0.0026 * ridge(y * 34 + p[..., 0] * 11 * np.sign(z + .001) + 1.2 * np.sin(p[..., 0] * 19)) * sm(1.16, 1.02, y) * sm(.86, .93, y) * sm(.02, .10, x)   # 허리에 접힌 주름
    d = d - .0035 * np.cos(np.arctan2(p[..., 0], z) * 7 + 1) * sm(.99, .87, y)                                         # 밑단 물결
    vee = np.maximum((1.326 + 1.02 * x - y) / 1.43, -.012 - z); hole = np.linalg.norm((p - V([0, 1.415, .000])) * [1, .9, 1], axis=-1) - .062
    return cut(d, .868 + .006 * np.cos(p[..., 0] * 19) - y, -hole, -vee, x - .124 - .13 * (1.385 - y) - 9 * np.maximum(1.215 - y, 0))
def calm(v, n, t, k=7):                               # 결을 이웃과 고르게 섞어 만화 음영의 경계를 매끈하게
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    for _ in range(k): a = np.zeros_like(n); np.add.at(a, e[:, 0], n[e[:, 1]]); n = n + .6 * a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); n /= np.linalg.norm(n, axis=1, keepdims=True)
    return v, n, t
put(*calm(*mesh(shirt, (-.24, .85, -.20), (.24, 1.44, .19), .0046, 4800)), SHIRT, shirt_w)
def shorts(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); y = p[..., 1]; h = HP + [.006, 0, 0]
    lg = cone(q, h + [0, .01, 0], h + [.010, -.2, .004], .074, .092) - .005 * np.cos(np.arctan2(q[..., 0] - h[0], q[..., 2]) * 6 + .6) * sm(.90, .76, y)
    return cut(su(.03, ell(p, (0, .93, -.004), (.138, .1, .102)), lg), .757 - y)
put(*mesh(shorts, (-.24, .74, -.15), (.24, 1.0, .15), .005, 2200), SHORT, short_w)
sleeve = lambda p: cut(cone(p, SH - ad * .02, SH + ad * .22, .056, .072) - .0030 * ridge((p - SH) @ ad * 62), (p - SH) @ ad - .150, -(p - SH) @ ad - .005)
put(*mesh(sleeve, (.07, 1.08, -.11), (.34, 1.42, .09), .006, 700), SHIRT + 16, arm_w, both=True)   # 심판만 입는 소매
put(*mesh(lambda p: su(.02, ell(p, (0, 1.250, -.006), (.112, .130, .086)), cone(p, (-.10, 1.342, -.012), (.10, 1.342, -.012), .040, .040), cone(p, (0, 1.36, -.018), (0, 1.50, .000), .041, .0375), cone(p, (-.04, 1.345, -.006), (.04, 1.345, -.006), .036, .036)), (-.16, 1.27, -.11), (.16, 1.56, .10), .006, 700), SKIN, lambda v: {'chest': 1 - sm(1.37, 1.43, v[:, 1]), 'neck': sm(1.37, 1.43, v[:, 1])})

# ---- 얼굴 ---- face.js 의 그림에 맞춘 턱선과 옆모습
def skull(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    d = su(.030, ell(p, (0, 1.628, -.020), (.0975, .108, .115)), ell(p, (0, 1.612, .022), (.0765, .066, .074)), ell(p, (0, 1.566, .012), (.0745, .070, .078)), cone(q, (.046, 1.540, .012), (.011, 1.502, .046), .028, .0165), ell(p, (0, 1.4965, .0565), (.0155, .0155, .0165)), ell(q, (.036, 1.546, .044), (.033, .034, .036)), ell(p, (0, 1.5235, .0670), (.017, .0125, .0215)))
    sock = ell(q, (.037, 1.576, .1215), (.030, .019, .030)); h = np.clip(.5 - .5 * (d + sock) / .016, 0, 1); d = d + (-sock - d) * h + .016 * h * (1 - h)   # 눈 자리는 살짝 들어간다
    return su(.009, d, cone(p, (0, 1.566, .0895), (0, 1.5455, .0995), .0028, .0050), ell(q, (.0965, 1.560, -.010), (.0095, .025, .0155)))
v, n, t = mesh(skull, (-.13, 1.46, -.15), (.13, 1.75, .125), .0042, 2700)
g = (v - V([0, 1.59, -.03])) / V([.085, .12, .10]) ** 2; g /= np.linalg.norm(g, axis=1, keepdims=True); k = (.90 * sm(.0, .045, v[:, 2]))[:, None]; n = n * (1 - k) + g * k; n /= np.linalg.norm(n, axis=1, keepdims=True)  # 얼굴 음영은 매끈하게
put(v, n, t, FACE, one('head'))

# ---- 머리카락 ---- 가닥: 가운데가 도톰하고 끝이 뾰족한 칼날 모양
C0, R0 = V([0, 1.628, -.020]), V([.101, .111, .119]); rng = np.random.default_rng(7)
def on(f, th, up=0.): return C0 + (R0 + up) * V([np.sin(th) * np.sin(f), np.cos(th), np.sin(th) * np.cos(f)])   # f 0 이 앞, th 0 이 정수리
def spline(P, n):
    P = V(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []; m = len(P) - 1
    for s in np.linspace(0, m, n):
        i = min(int(s), m - 1); u = s - i; a, b, c, d = Q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return V(o)
def lock(o, P, w, th=.42, n=11, W='head', sharp=2.4, root=.55, mat=None, mid=None, soft=.6):
    P = spline(P, n); s = np.linspace(0, 1, n); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    ctr = np.stack([np.zeros(n), np.minimum(P[:, 1], C0[1]), np.full(n, C0[2])], 1) if mid is None else V(mid) + 0 * P
    N = P - ctr; N -= (N * T).sum(1, keepdims=True) * T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); B = np.cross(T, N)
    ww = w * (root + (1 - root) * sm(0, .35, s)) * np.maximum(1 - s ** sharp, 0) ** .8; tt = ww * th + .0012 * (1 - s); v = []
    for a, b in ((-1, 0), (-.55, .72), (0, 1), (.55, .72), (1, 0), (0, -.45)): v.append(P + B * (ww * a)[:, None] + N * (tt * b)[:, None])
    v = np.stack(v, 1)[:-1].reshape(-1, 3); m = n - 1; v = np.vstack([v, P[-1], P[0]]); t = []
    for i in range(m - 1):
        for j in range(6): a, b = i * 6 + j, i * 6 + (j + 1) % 6; t += [[a, b, a + 6], [b, b + 6, a + 6]]
    for j in range(6): t += [[(m - 1) * 6 + j, (m - 1) * 6 + (j + 1) % 6, m * 6], [(j + 1) % 6, j, m * 6 + 1]]
    t = V(t); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); nn = np.zeros_like(v); [np.add.at(nn, t[:, k], c) for k in range(3)]; ref = np.vstack([np.repeat(P[:-1], 6, 0), P[-1:] - T[-1:], P[:1] + T[:1]])
    if ((v - ref) * nn).sum() < 0: t = t[:, ::-1]; nn = -nn
    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12); nn[-2] = T[-1]; g = (v - C0) / R0 ** 2; g /= np.linalg.norm(g, axis=1, keepdims=True); nn = nn * (1 - soft) + g * soft; nn /= np.linalg.norm(nn, axis=1, keepdims=True); x = np.concatenate([np.repeat(s[:-1], 6), [1, 0]])
    wf = W if callable(W) else one(W); put(v, nn, t, np.full(len(v), (HAIR if mat is None else mat) + 16 * int(rng.integers(1, 120))), wf, o, x=x); return P, B, ww
SHADE = {}
zf = lambda x: .0965 - x * x * 5.2
def edge(x, xp, hi, lo, wv=.0105):                              # 앞머리 끝선: 가르마 xp 에서 양옆으로 내려가고, 다발 끝이 살짝 뾰족하다
    u = np.where(x < xp, (xp - x) / (xp + .092), (x - xp) / (.092 - xp)); u = np.clip(u, 0, 1.15); k = np.where((x < xp) == (xp > 0), 2.6, 1.6) if xp else 2.4
    if wv < .005: return hi - (hi - lo) * u ** 2.2
    return hi - (hi - lo) * np.minimum(u * 6, 1) ** .7 * (.44 + .56 * u) + wv * np.abs(np.sin(np.pi * k * u)) * np.minimum(u * 5, 1)
def hood(o, key, code, xp=.03, hi=1.672, lo=1.592, back=1.53, tail=None, g=0., tris=3400, wv=.0105):  # 머리를 덮는 매끈한 덩어리. tail 이 있으면 (끝 높이, 끝 폭, 끝 두께, 말림)
    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); d = ell(p, C0 + [0, .003, -.001], R0 + V([.0105, .0125, .0110]) + g)
        zs = .036 + .10 * np.maximum(1.60 - y, 0) * (tail is None)
        if tail:
            hem, w, dp, curl = tail; u = np.clip((1.64 - y) / (1.64 - hem), 0, 1); k = curl * np.sin(np.clip(u * 1.3 - .3, 0, 1) * np.pi * .9); a = .1115 + g + (w - .1115) * u + k; b = .129 + g + (dp - .129) * u + k; zc = -.021 - .006 * u; an = np.arctan2(x, -(z - zc))
            q = (np.hypot(x / a, (z - zc) / b) - 1) * np.minimum(a, b) + .0016 * np.cos(an * 11) * sm(.15, .5, u); inner = (.080 - ax); q = cut(q, y - 1.645, hem + .012 * np.abs(np.sin(an * 3.5)) - .012 * np.cos(an) - y)
            q = np.maximum(q, np.minimum(inner, np.minimum(z + .060, 1.60 - y))); d = su(.014, d, q); d = cut(d, np.where(y < 1.60, z - .040 + .10 * np.maximum(1.60 - y, 0), -1.))
        else: d = cut(d, back + .030 * sm(.0, .09, ax) - y, np.minimum(1.592 - y, z + .034 - .25 * np.maximum(1.592 - y, 0)))
        return cut(d, np.minimum(edge(x, xp, hi, lo, wv) - y, z - zs))
    lo_y = (tail[0] if tail else 1.5) - .03; v, n, t = mesh(f, (-.17, lo_y, -.19), (.17, 1.775, .15), .0046, tris)
    put(v, n, t, np.full(len(v), HAIR + 16 * code), hair_drop(tail[0]) if tail else one('head'), o, x=np.clip((1.72 - v[:, 1]) / ((1.72 - tail[0]) if tail else .3), 0, 1) * .8 + .15)
    xs = np.linspace(-.079, .079, 40); SHADE[key] = [[[int(round(a * 1000)), int(round((1.625 - b) * 1000))] for a, b in [(-.09, 1.74), *zip(xs, edge(xs, xp, hi, lo, wv)), (.09, 1.74)]]]
def hair_drop(hem): return lambda v: (lambda k: {'head': 1 - k, 'tail2': k})(.55 * sm(1.50, 1.30, v[:, 1]) * (hem < 1.42))
def tailw(v): k = sm(1.62, 1.50, v[:, 1]); return {'tail': 1 - k, 'tail2': k}
def knot(o, c, r, W='head'): v, n, t = mesh(lambda p: ell(p, c, r), V(c) - V(r) - .008, V(c) + V(r) + .008, .0045, 260); put(v, n, t, BAND, one(W), o)
def ribbon(o, c, s, W='tail'):                        # 묶은 끈의 두 자락
    c = V(c)
    for a, b in ((.045, -.055), (-.045, -.050)): lock(o, [c, c + V([a * s, .012, -.012]), c + V([a * 1.25 * s, b, -.022])], .012 * abs(s), .25, 7, W, 5, .5, BAND, c + [0, 0, .06])
hairs = {}; new = lambda k: hairs.setdefault(k, {q: [] for q in OUT})
def bangs(o, key, L, up=.0):                          # (뿌리 방향, 끝 x, 끝 y, 굵기, 휨) 앞머리와 이마 그늘
    for f, x, y, w, b in L:
        P, B, ww = lock(o, [on(f * .45, .34, .002), on(f * .8, .74, .010 + up), on(f, 1.02, .0165 + up), (x * 1.04 + b, (1.690 + y) / 2, zf(x) + .023 + up), (x - b * .6, y, zf(x) + .012)], w, .30, 16, sharp=2.0, root=.35)
        c, d = P - B * ww[:, None], P + B * ww[:, None]; SHADE[key].append([[int(round(e[0] * 1000)), int(round((1.625 - e[1]) * 1000))] for e in [*c[4:], *d[4:-1][::-1]]])
def fall(o, f, th, y, w, out=.0, flick=.0, z=0., n=12):  # 두피를 타고 내려와 끝이 바깥으로 뻗치는 가닥
    s, c = np.sin(f), np.cos(f); lock(o, [on(f, th, .002), on(f, (th + 1.45) / 2, .0135), (.112 * s, 1.610, -.02 + .130 * c + z), ((.108 + out) * s, (1.61 + y) / 2, -.02 + (.124 + out) * c + z), ((.100 + out + flick) * s, y, -.02 + (.108 + out + flick) * c + z)], w, .34, n, sharp=2.0, root=.4)
def ring(o, nrm, off, w, up, lim, tris=900):            # 머리띠: 머리 둘레를 비스듬히 자른 띠
    nrm = V(nrm, float); nrm /= np.linalg.norm(nrm)
    v, n, t = mesh(lambda p: cut(np.abs(ell(p, C0, R0 + up)) - .0032, np.abs((p - C0) @ nrm - off) - w, lim(p)), (-.15, 1.48, -.19), (.15, 1.79, .14), .0030, tris); put(v, n, t, BAND, one('head'), o)

# 1 에이스: 삐죽삐죽한 앞머리, 높이 묶은 짧은 꽁지, 목덜미로 뻗친 잔머리
o = new('ace'); hood(o, 'ace', 127, .012, 1.655, 1.622, 1.53, tris=2600)
bangs(o, 'ace', [(-.80, -.066, 1.588, .0288, -.010), (-.50, -.044, 1.578, .0288, -.012), (-.20, -.018, 1.594, .0262, -.010), (.06, .006, 1.566, .0275, -.008), (.32, .032, 1.590, .0262, .012), (.60, .052, 1.580, .0282, .012), (.86, .073, 1.592, .0256, .008), (-.34, -.030, 1.602, .0126, .008), (.20, .020, 1.604, .0115, .008)])
for s in (1, -1):
    for f, th, y, w, a, b, z in ((1.02, .7, 1.532, .0190, .004, .010, .010), (1.26, .8, 1.512, .0185, .004, .016, .010), (1.10, .8, 1.560, .0150, .010, .020, .004)): fall(o, s * f, th, y, w, a, b, z)
    for x, y, q in ((.018, 1.470, .004), (.044, 1.474, .012), (.068, 1.482, .020), (.088, 1.500, .026)): lock(o, [(s * x * .9, 1.62, -.128 + x * .55), (s * x, 1.565, -.128 + x * .55), (s * x * 1.1, 1.52, -.120 + x * .6), (s * (x * 1.15 + q), y, -.108 + x * .55 - q * .5)], .0190, .36, 11, sharp=1.9, root=.35)
TIE = V([0, 1.728, -.122])
for a, e, L, w in ((0, .95, .125, .024), (.45, .70, .135, .024), (-.45, .72, .135, .024), (.2, .30, .150, .027), (-.25, .28, .150, .027), (.7, .15, .135, .024), (-.7, .12, .135, .024), (0, -.10, .160, .028), (.4, -.30, .150, .024), (-.4, -.32, .145, .024), (0, -.62, .135, .024), (.55, 1.05, .085, .017), (-.6, 1.05, .080, .017)):
    d = V([np.sin(a) * .75, np.sin(e), -np.cos(e) * np.cos(a)]); lock(o, [TIE, TIE + d * L * .3 + [0, .010, 0], TIE + d * L * .68 + [0, .008, 0], TIE + d * L + [0, -.022 + .012 * np.sin(a * 9), 0]], w, .46, 11, 'tail', 1.8, .45, mid=TIE + V([0, 0, -.06]), soft=.15)
knot(o, TIE + [0, -.001, .002], (.027, .024, .013), 'tail')
for f, a, b, w in ((.10, .026, .034, .0085), (-.20, -.030, .026, .0075)): q = on(f, .30, .004); lock(o, [q, q + [a * .5, .018, .006], q + [a, b * .8, .016], q + [a * 1.7, b * .6, .034]], w, .5, 8, mid=q + V([0, .02, -.05]), soft=.2)

# 2 세터: 곧은 단발, 가지런한 앞머리, 머리핀 두 개
o = new('bob'); hood(o, 'bob', 125, .006, 1.655, 1.622, tail=(1.494, .110, .116, .012), tris=3800)
bangs(o, 'bob', [(-.86, -.072, 1.584, .0262, -.004), (-.58, -.050, 1.590, .0275, -.006), (-.30, -.027, 1.594, .0275, -.007), (-.04, -.005, 1.586, .0275, -.005), (.24, .020, 1.592, .0275, .007), (.52, .044, 1.594, .0275, .009), (.80, .068, 1.588, .0275, .008), (-.44, -.038, 1.584, .0109, -.004), (.12, .010, 1.582, .0103, .005)])
for s in (1, -1):
    for f, y, w, z in ((1.05, 1.488, .0200, .006), (1.30, 1.474, .0220, .004), (1.62, 1.468, .0230, 0)): fall(o, s * f, .7, y, w, .010, -.004, z, 13)
for f in np.linspace(-1.15, 1.15, 8) + np.pi: fall(o, f, .9, 1.470 + .006 * np.cos(f * 5), .0240, .008, -.010)
for a, b in ((-.009, .004), (.009, -.004)): lock(o, [(.066 + b, 1.640 + a, .0835), (.078 + b, 1.647 + a, .0690), (.089 + b, 1.654 + a, .0520)], .0036, .6, 6, sharp=9, root=.9, mat=BAND)

# 3 리베로: 폭신하게 뻗친 짧은 머리, 새싹 한 올, 뒤로 두른 흰 띠
o = new('fluff'); hood(o, 'fluff', 126, -.010, 1.655, 1.622, 1.52, g=.004, tris=2600)
bangs(o, 'fluff', [(-.84, -.070, 1.584, .0275, -.010), (-.54, -.047, 1.592, .0288, -.012), (-.24, -.022, 1.584, .0282, -.010), (.05, .004, 1.592, .0262, .008), (.30, .028, 1.580, .0282, .010), (.58, .050, 1.592, .0282, .012), (.86, .073, 1.582, .0262, .010), (-.38, -.035, 1.604, .0126, .010), (.44, .040, 1.604, .0121, -.010)], .004)
for s in (1, -1):
    for f, th, y, w, a, b, z in ((1.04, .7, 1.520, .0205, .008, .006, .010), (1.24, .7, 1.500, .0215, .010, .014, .008), (1.45, .6, 1.545, .0190, .016, .026, .0), (1.60, .8, 1.492, .0215, .012, .016, 0), (1.95, .7, 1.528, .0200, .018, .028, 0)): fall(o, s * f, th, y, w, a, b, z)
for f in np.linspace(-1.05, 1.05, 7) + np.pi: fall(o, f, .8, 1.486 + .008 * np.cos(f * 7), .0235, .010, .010)
for f in np.linspace(-1.2, 1.2, 6) + np.pi: fall(o, f, .3, 1.545 + .010 * np.cos(f * 6), .0225, .018, .026)
ring(o, (0, 1, .16), -.012, .0125, .0250, lambda p: p[..., 2] + .030)
q = on(0, .16, .004); lock(o, [q, q + [.004, .024, .002], q + [.018, .044, .006], q + [.040, .046, .012], q + [.054, .030, .016]], .0100, .5, 11, mid=q + V([0, .02, -.06]), soft=.2)
q = on(-.5, .20, .004); lock(o, [q, q + [-.012, .016, .004], q + [-.030, .016, .012]], .0070, .5, 7, mid=q + V([0, .02, -.05]), soft=.2)

# 4 미들 블로커: 이마를 드러내 넘긴 머리, 머리띠, 높이 묶어 땋은 머리
o = new('braid'); hood(o, 'braid', 124, 0., 1.662, 1.612, 1.53, tris=2800, wv=.002); TIE = V([0, 1.742, -.108])
ring(o, (0, -.62, .785), -.012, .0062, .0140, lambda p: 1.565 - p[..., 1])
for s in (1, -1):
    lock(o, [(s * .078, 1.660, .052), (s * .092, 1.625, .047), (s * .0955, 1.570, .044), (s * .088, 1.505, .050)], .0085, .4, 13, sharp=2.0, root=.3)
G = [TIE + V(q) for q in ((0, -.004, .006), (0, .022, -.040), (0, .000, -.078), (0, -.070, -.090), (0, -.150, -.090), (0, -.230, -.082), (0, -.285, -.070))]; C = spline(G, 60); s = np.linspace(0, 1, 60); wd = .0215 * sm(-.05, .22, s) * (1 - .35 * s); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.cross(T, [1., 0, 0])
def braid(p):
    d = []
    for k in range(3):
        a = s * 2 * np.pi * 3.1 + k * 2 * np.pi / 3; Q = C + np.stack([np.sin(a) * wd, 0 * a, 0 * a], 1) + N * (np.sin(2 * a) * wd * .55)[:, None]; e = np.full(p.shape[:-1], 9.)
        for i in range(0, 59, 1): e = np.minimum(e, cone(p, Q[i], Q[i + 1], .0165 - .004 * s[i], .0165 - .004 * s[i + 1]))
        d.append(e)
    return su(.003, *d)
lo, hi = C.min(0) - .045, C.max(0) + .045; v, n, t = mesh(braid, lo, hi, .0042, 3000); near = np.argmin(np.linalg.norm(v[:, None] - C[None], axis=2), 1); put(v, n, t, np.full(len(v), HAIR + 16 * 122), tailw, o, x=.25 + .45 * s[near])
E = C[-1]; knot(o, E + [0, -.004, .002], (.0165, .0125, .0165), 'tail2'); knot(o, TIE + [0, .004, -.006], (.0290, .0270, .0135), 'tail')
for a, L in ((-.5, .070), (0, .088), (.5, .074), (.2, .080), (-.25, .078)): lock(o, [E, E + [a * .030, -.024, .000], E + [a * .052, -L * .7, .008 + a * .01], E + [a * .030, -L, .022]], .0150, .5, 9, 'tail2', 1.9, .5, mid=E + V([0, -.04, .02]), soft=.1)

# ---- 옷과 몸의 그늘 ---- 가려진 곳일수록 어둡다. 블렌더의 광선 계산을 쓴다
def shade_body():
    import bpy  # mathutils 는 bpy 안에 들어 있다
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    v, n, t = np.concatenate(OUT['v']), np.concatenate(OUT['n']), np.concatenate(OUT['t']); tree = BVHTree.FromPolygons(v.tolist(), t.tolist()); K = 56; i = np.arange(K) + .5; ph = np.pi * (1 + 5 ** .5) * i; cz = np.sqrt(1 - i / K); sr = np.sqrt(1 - cz ** 2); D = np.stack([np.cos(ph) * sr, np.sin(ph) * sr, cz], 1); out = np.ones(len(v))
    for j in range(len(v)):
        N = n[j]; a = np.cross(N, [0, 1, 0] if abs(N[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); d = D[:, :1] * a + D[:, 1:2] * np.cross(N, a) + D[:, 2:] * N; o = Vector(v[j] + N * .003); hit = 0
        for e in d: r = tree.ray_cast(o, Vector(e), .14)[3]; hit += 0 if r is None else 1 - r / .14
        out[j] = 1 - hit / K
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    for _ in range(9): a = np.zeros(len(v)); c = np.zeros(len(v)); np.add.at(a, e[:, 0], out[e[:, 1]]); np.add.at(c, e[:, 0], 1); out = .4 * out + .6 * a / np.maximum(c, 1)   # 얼룩지지 않게 고른다
    out = np.where((np.abs(v[:, 0]) > .17) & (v[:, 1] < 1.2) & (v[:, 1] > .8), np.maximum(out, .8), out); i = 0
    for k, q in enumerate(OUT['v']): OUT['x'][k] = out[i:i + len(q)]; i += len(q)
shade_body()

# 만화 비율: 머리를 몸보다 조금 크게
HS, HP0, HD = 1.15, V([0, 1.478, -.010]), -.030; big = lambda v: HP0 + (v - HP0) * HS + [0, HD, 0]
for k, m in enumerate(OUT['m']):
    if (m == FACE).all(): OUT['v'][k] = big(OUT['v'][k])
for o in hairs.values(): o['v'] = [big(v) for v in o['v']]
LEG = 1.0; tall = lambda v: np.stack([v[..., 0], np.where(v[..., 1] < .93, v[..., 1] * LEG, v[..., 1] + .93 * (LEG - 1)), v[..., 2]], -1)   # 다리를 길게
BONES = [(a, b, tall(big(V(c, float)) if a.startswith('tail') else V(c, float))) for a, b, c in BONES]
for o in [OUT, *hairs.values()]: o['v'] = [tall(v) for v in o['v']]

blob = b''
def pack(o):
    global blob; v, n, t, m, b, w, x = [np.concatenate(o[k]) for k in ('v', 'n', 't', 'm', 'b', 'w', 'x')]
    a = np.zeros(len(v), dtype=[('p', '<i2', 3), ('m', '<i2'), ('n', 'i1', 4), ('b', 'u1', 4), ('w', 'u1', 4)]); a['p'] = np.round(v * 1e4); a['m'] = m; a['n'][:, :3] = np.round(n * 127); a['n'][:, 3] = np.round(np.clip(x, 0, 1) * 127); a['b'] = b; a['w'] = np.round(w * 255)
    r = {'off': len(blob), 'nv': len(v), 'ni': t.size}; blob += a.tobytes() + t.astype('<u2').tobytes(); blob += b'\0' * (-len(blob) % 4); return r
D = {'bones': [[b[0], b[1], [round(float(x), 4) for x in b[2]]] for b in BONES], 'arm': A0, 'head': [HS, float(HP0[1]), float(HP0[2]), HD], 'body': pack(OUT), 'hair': {k: pack(o) for k, o in hairs.items()}, 'shade': SHADE}
open(sys.argv[1], 'w').write('// tools/build_player.py 가 만든 파일. 직접 고치지 말 것\nwindow.PMODEL=' + json.dumps(D, separators=(',', ':'))[:-1] + ',"data":"' + base64.b64encode(gzip.compress(blob, 9)).decode() + '"};\n')
print({k: (x['nv'], x['ni'] // 3) for k, x in [('body', D['body']), *D['hair'].items()]}, len(blob) // 1024, 'KB')
