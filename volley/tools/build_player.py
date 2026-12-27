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
SH, UP, FO = V([.143, 1.335, -.012]), .25, .225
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
    s = np.where(v[:, 0] > 0, 1, -1); u = np.stack([np.abs(v[:, 0]), v[:, 1], v[:, 2]], 1) - SH; along = u @ ad; far = np.linalg.norm(u - np.clip(along, 0, 1)[:, None] * ad, axis=1); k = sm(-.055, .07, along) * sm(.104, .080, far) * sm(1.12, 1.2, v[:, 1]); T = torso(v)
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
    return su(.018, cone(p, SH + ad * .118, EL, .0355, .0300), cone(p, EL, EL + ad * .075, .0300, .0318), cone(p, EL + ad * .075, WR, .0318, .0180), hand)
put(*mesh(arm, (.1, .82, -.065), (.64, 1.42, .085), .0038, 1900), SKIN, arm_w, both=True)
put(*mesh(lambda p: cut(cone(p, EL + ad * .03, WR, .0385, .0255), -((p - EL) @ ad - .085), (p - EL) @ ad - .175), (.27, .9, -.06), (.52, 1.2, .05), .0042, 420), PAD, arm_w, both=True)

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
    body = su(.07, ell(p, (0, 1.255, -.004), (.144, .15, .100)), ell(p, (0, 1.09, .002), (.123, .17, .091)), cut(ell(p, (0, .95, -.007), (.170, .3, .138)), .835 - y), cone(q, (.05, 1.352, -.012), SH + [-.012, -.008, 0], .052, .052))
    sl = cut(cone(q, SH - ad * .02, SH + ad * .22, .057, .074), al - .165); d = su(.03, body, sl)
    ux, uy = x - .136, y - 1.255; rr = np.hypot(ux, uy); an = np.arctan2(uy, -ux)
    d = d - .0036 * ridge(an * 4.2 + .5) * sm(.02, .05, rr) * sm(.15, .06, rr) * (x < .145)                          # 겨드랑이에서 퍼지는 주름
    d = d - .0048 * ridge(y * 34 + p[..., 0] * 11 * np.sign(z + .001) + 1.2 * np.sin(p[..., 0] * 19)) * sm(1.16, 1.02, y) * sm(.86, .93, y) * sm(.02, .10, x)   # 허리에 접힌 주름
    d = d - .0055 * np.cos(np.arctan2(p[..., 0], z) * 7 + 1) * sm(.99, .87, y)                                         # 밑단 물결
    d = d - .0035 * ridge(al * 62) * sm(.05, .09, al) * sm(.160, .13, al) * (x > .135)                                   # 소매 주름
    return cut(d, .868 + .007 * np.cos(p[..., 0] * 19) - y, -(np.linalg.norm((p - V([0, 1.425, .008])) * [1, .9, 1], axis=-1) - .064))
def calm(v, n, t, k=7):                               # 결을 이웃과 고르게 섞어 만화 음영의 경계를 매끈하게
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    for _ in range(k): a = np.zeros_like(n); np.add.at(a, e[:, 0], n[e[:, 1]]); n = n + .6 * a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); n /= np.linalg.norm(n, axis=1, keepdims=True)
    return v, n, t
put(*calm(*mesh(shirt, (-.34, .85, -.20), (.34, 1.44, .19), .005, 4600)), SHIRT, shirt_w)
def shorts(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); y = p[..., 1]; h = HP + [.006, 0, 0]
    lg = cone(q, h + [0, .01, 0], h + [.012, -.2, .004], .080, .097) - .005 * np.cos(np.arctan2(q[..., 0] - h[0], q[..., 2]) * 6 + .6) * sm(.90, .76, y)
    return cut(su(.03, ell(p, (0, .93, -.004), (.138, .1, .102)), lg), .757 - y)
put(*mesh(shorts, (-.24, .74, -.15), (.24, 1.0, .15), .005, 2200), SHORT, short_w)
put(*mesh(lambda p: su(.02, cone(p, (0, 1.36, -.018), (0, 1.50, .000), .040, .0350), cone(p, (-.05, 1.352, -.006), (.05, 1.352, -.006), .036, .036)), (-.1, 1.3, -.09), (.1, 1.56, .08), .006, 420), SKIN, lambda v: {'chest': 1 - sm(1.37, 1.43, v[:, 1]), 'neck': sm(1.37, 1.43, v[:, 1])})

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
def lock(o, P, w, th=.42, n=11, W='head', sharp=2.4, root=.55, mat=None, mid=None):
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
    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12); nn[-2] = T[-1]; x = np.concatenate([np.repeat(s[:-1], 6), [1, 0]])
    wf = W if callable(W) else one(W); put(v, nn, t, np.full(len(v), (HAIR if mat is None else mat) + 16 * int(rng.integers(1, 127))), wf, o, x=x); return P, B, ww
SHADE = {}
zf = lambda x: .0955 - x * x * 5.4
def bangs(o, key, L):                                 # (뿌리 방향, 끝 x, 끝 y, 굵기, 휨) 앞머리와 이마 그늘
    pol = SHADE.setdefault(key, [])
    for f, x, y, w, bend in L:
        P, B, ww = lock(o, [on(f * .5, .30, .006), on(f * .85, .72, .015), on(f, 1.02, .021), (x * 1.03 + bend, (1.688 + y) / 2, zf(x) + .024), (x - bend * .6, y, zf(x) + .012)], w, .34, 16, sharp=1.9)
        a, b = P - B * ww[:, None], P + B * ww[:, None]; pol.append([[int(round(e[0] * 1000)), int(round((1.625 - e[1]) * 1000))] for e in [*a[2:], *b[2:-1][::-1]]])
def sides(o, y, w=.017, out=.0, s2=True):             # 얼굴을 감싸는 옆머리
    for s in (1, -1):
        lock(o, [on(s * .75, .45, .008), on(s * 1.12, 1.0, .015), (s * .096, 1.61, .042), (s * (.092 + out), (1.60 + y) / 2, .046), (s * (.080 + out), y, .050)], w, .4, 12)
        if s2: lock(o, [on(s * 1.0, .6, .008), on(s * 1.40, 1.1, .013), (s * .103, 1.60, .018), (s * (.101 + out), (1.60 + y) / 2 + .02, .022), (s * (.094 + out), y + .045, .026)], w * .85, .4, 10)
def cap(o, back, g=0.):                               # 가닥 밑에 깔리는 바탕
    def f(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; sh = ell(p, C0, R0 + .001 + g); line = 1.690 - .9 * np.maximum(x - .055, 0) - 1.5 * np.maximum(.030 - z, 0)
        ear = np.where(z > -.03, 1.575 - y, -1.); return cut(sh, np.where(z > -.02, line - y, -1.), ear * .7, back + .055 * sm(.0, .09, x) - y)
    v, n, t = mesh(f, (-.13, 1.46, -.17), (.13, 1.77, .13), .0055, 1100); put(v, n, t, np.full(len(v), HAIR + 16 * 60), one('head'), o, x=np.full(len(v), .12))
def pull(o, tie, F, w=.026, up=.010, lo=1.75):        # 묶은 자리로 빗어 넘긴 결
    tie = V(tie); u1 = (tie - C0) / R0; u1 /= np.linalg.norm(u1)
    for f, th in F:
        u0 = (on(f, th) - C0) / R0; om = np.arccos(np.clip(u0 @ u1, -1, 1)); P = [C0 + (R0 + up * (.55 + .45 * np.sin(np.pi * s))) * (np.sin((1 - s) * om) * u0 + np.sin(s * om) * u1) / np.sin(om) for s in (0, .25, .5, .75, .97)]
        lock(o, P, w, .30, 9, sharp=7, root=.5)
def tailw(v): k = sm(1.62, 1.50, v[:, 1]); return {'tail': 1 - k, 'tail2': k}
def knot(o, c, r, W='head'): v, n, t = mesh(lambda p: ell(p, c, r), V(c) - V(r) - .008, V(c) + V(r) + .008, .0045, 260); put(v, n, t, BAND, one(W), o)
def ribbon(o, c, s, W='tail'):                        # 묶은 끈의 두 자락
    c = V(c)
    for a, b in ((.045, -.055), (-.045, -.050)): lock(o, [c, c + V([a * s, .012, -.012]), c + V([a * 1.25 * s, b, -.022])], .012 * abs(s), .25, 7, W, 5, .5, BAND, c + [0, 0, .06])
hairs = {}; new = lambda k: hairs.setdefault(k, {q: [] for q in OUT})

# 1 주인공: 높이 묶은 머리, 뾰족한 앞머리, 정수리 새싹
o = new('pony'); cap(o, 1.54); TIE = (0, 1.716, -.118)
pull(o, TIE, [(s * f, th) for s in (1, -1) for f, th in ((.30, .62), (.78, .80), (1.15, 1.02), (1.50, 1.30), (1.90, 1.62), (2.35, 1.90), (2.80, 2.02))])
bangs(o, 'pony', [(-.70, -.060, 1.600, .0235, -.012), (.72, .064, 1.603, .0230, .012), (-.34, -.034, 1.612, .0225, -.014), (.36, .038, 1.617, .0215, .013), (.03, .004, 1.578, .0225, -.012), (-.95, -.079, 1.560, .0165, -.004), (.95, .080, 1.566, .0160, .004), (.17, .022, 1.600, .0120, .010), (-.52, -.044, 1.592, .0105, -.010), (.55, .054, 1.594, .0100, .010)])
sides(o, 1.478, .0155)
for f, a, b, w in ((.15, .020, .052, .0085), (-.25, -.034, .040, .0075)): r = on(f, .22, .004); lock(o, [r, r + [a * .5, .022, .004], r + [a, b * .8, .016], r + [a * 1.6, b * .72, .036]], w, .5, 8, mid=r + V([0, .02, -.05]))
T0 = V(TIE)
for a, L, w, d in ((0, .40, .034, 0), (.55, .37, .030, .010), (-.55, .38, .030, .010), (1.1, .31, .026, .004), (-1.1, .32, .026, .004), (.28, .345, .026, .026), (-.28, .355, .026, .026), (1.7, .26, .022, -.012), (-1.7, .25, .022, -.012), (.9, .22, .018, .032), (-.8, .20, .018, .034)):
    q = np.sin(a) * .030; lock(o, [T0 + [q * .2, 0, 0], T0 + [q * .9, .030, -.052 - d * .6], T0 + [q * 1.6, .000, -.100 - d], T0 + [q * 1.9, -L * .45, -.112 - d * .8], T0 + [q * 1.5, -L * .8, -.090 - d * .5], T0 + [q * 2.0 + .008 * np.sign(a), -L, -.055 - d]], w, .42, 13, tailw, 2.0, .45, mid=T0 + V([0, -.14, -.075]))
knot(o, TIE, (.026, .026, .017), 'tail'); ribbon(o, V(TIE) + [0, .012, -.014], 1.1)
for s in (1, -1): lock(o, [(s * .030, 1.600, -.126), (s * .036, 1.560, -.124), (s * .040, 1.520, -.112), (s * .046, 1.482, -.090)], .010, .4, 7)

# 2 단발: 두 겹으로 층을 내고 끝이 살짝 말린다
o = new('bob'); cap(o, 1.52, .004)
for f in np.linspace(-1.25, 1.25, 9) + np.pi: 
    s = np.sin(f); c = np.cos(f); lock(o, [on(f, .55, .008), on(f, 1.15, .020), (.117 * s, 1.60, -.02 + .134 * c), (.120 * s, 1.535, -.018 + .134 * c), (.094 * s, 1.478 + .008 * np.cos(f * 5), -.016 + .106 * c)], .029, .40, 12)
for f in np.linspace(-1.5, 1.5, 10) + np.pi:
    s = np.sin(f); c = np.cos(f); lock(o, [on(f, .06, .010), on(f, .62, .021), on(f, 1.12, .027), (.128 * s, 1.61, -.02 + .146 * c), (.127 * s + .006, 1.525 + .012 * np.cos(f * 7), -.018 + .143 * c)], .027, .38, 12)
for s in (1, -1):
    for f, z, y, w in ((1.45, .012, 1.470, .024), (1.12, .040, 1.482, .021), (.86, .060, 1.505, .016)): lock(o, [on(s * f * .8, .30, .010), on(s * f, .95, .022), (s * (.116 - z * .28), 1.60, z), (s * (.115 - z * .30), 1.53, z + .004), (s * (.088 - z * .2), y, z + .018)], w, .42, 12)
bangs(o, 'bob', [(-.78, -.066, 1.594, .0230, -.006), (.80, .070, 1.592, .0230, .008), (-.46, -.040, 1.606, .0225, -.007), (.50, .046, 1.603, .0230, .009), (-.14, -.010, 1.602, .0225, -.008), (.20, .020, 1.608, .0205, .008), (.36, .034, 1.590, .0100, .006), (-.62, -.053, 1.588, .0100, -.006)])
for a in (-.012, .012): lock(o, [(.086, 1.652 + a, .050), (.096, 1.645 + a, .034), (.104, 1.640 + a, .016)], .0055, .5, 6, sharp=8, root=.8, mat=BAND)   # 머리핀 두 개

# 3 똥머리: 옆으로 길게 넘긴 앞머리, 느슨하게 감은 머리
o = new('bun'); cap(o, 1.54); TIE = (0, 1.745, -.085)
pull(o, TIE, [(s * f, th) for s in (1, -1) for f, th in ((.35, .62), (.80, .82), (1.15, 1.05), (1.50, 1.32), (1.90, 1.65), (2.35, 1.92), (2.85, 2.05))])
bangs(o, 'bun', [(-.62, -.074, 1.586, .0235, -.016), (-.30, -.052, 1.612, .0230, -.022), (-.90, -.082, 1.545, .0170, -.004), (.60, .070, 1.578, .0245, .018), (.30, .046, 1.594, .0250, .026), (.02, .014, 1.606, .0220, .018), (.88, .083, 1.538, .0170, .004), (-.10, -.026, 1.632, .0140, -.016), (.44, .058, 1.566, .0100, .012)])
sides(o, 1.500, .0115, 0, False); Q = V([0, 1.778, -.112])
v, n, t = mesh(lambda p: ell(p, Q, (.047, .042, .045)), Q - .06, Q + .06, .006, 260); put(v, n, t, np.full(len(v), HAIR + 16 * 40), one('tail'), o, x=np.full(len(v), .3))
for i in range(9):
    a = i / 9 * 2 * np.pi; tl = .5 * np.sin(i * 2.4); P = [Q + V([.052 * np.cos(a + u), .046 * np.sin(a + u) * np.cos(tl) + .008 * np.sin(u * 2), .050 * (np.sin(tl) * np.cos(u) + .55 * np.sin(u * .8 + i))]) for u in np.linspace(0, 2.3, 6)]; lock(o, P, .019, .5, 10, 'tail', 4, .5, mid=Q)
for f, a, b in ((.9, .05, .03), (2.4, -.045, .035), (-1.9, -.03, -.045)): r = Q + V([.04 * np.cos(f), .03 * np.sin(f), -.02]); lock(o, [r, r + [a * .6, b * .6, -.014], r + [a, b, -.030]], .008, .4, 6, 'tail', mid=Q)
knot(o, (0, 1.748, -.088), (.040, .013, .037))

# 4 양 갈래: 높이 묶은 두 갈래와 리본
o = new('twin'); cap(o, 1.54)
for s in (1, -1):
    tie = V([s * .098, 1.668, -.058]); pull(o, tie, [(s * f, th) for f, th in ((.10, .55), (.55, .66), (.95, .90), (1.95, 1.95), (2.45, 2.05), (2.95, 2.0), (2.75, 1.45), (3.05, .85), (-3.05, .25))], .025)
    for a, L, w, d in ((0, .34, .031, 0), (1.2, .31, .027, .004), (-1.2, .32, .027, .004), (2.3, .27, .024, 0), (-2.3, .25, .024, 0), (.6, .22, .018, .016), (-.7, .20, .018, .016)):
        q = V([s * (np.cos(a) * .018 + d), 0, np.sin(a) * .024]); lock(o, [tie, tie + q * .8 + [s * .040, .022, -.012], tie + q * 1.4 + [s * .072, -.020, -.022], tie + q * 1.7 + [s * .078, -L * .5, -.020], tie + q * 1.3 + [s * .062, -L * .82, -.006], tie + q * 1.7 + [s * .078, -L, .012]], w, .42, 12, tailw, 2.1, .45, mid=tie + V([s * .05, -.12, -.012]))
    knot(o, tie + [s * .006, 0, 0], (.015, .022, .022)); 
    for b in (1, -1): lock(o, [tie + [s * .012, .012, 0], tie + [s * .022, .040, b * .024], tie + [s * .026, .034, b * .050]], .014, .3, 7, 'head', 5, .4, BAND, tie)
bangs(o, 'twin', [(.74, .066, 1.598, .0230, .008), (-.74, -.064, 1.600, .0230, -.010), (.40, .038, 1.610, .0225, .012), (-.42, -.038, 1.608, .0225, -.011), (-.02, -.006, 1.584, .0215, .012), (.20, .020, 1.604, .0140, .012), (.96, .080, 1.562, .0155, .003), (-.96, -.080, 1.558, .0160, -.003), (-.22, -.020, 1.594, .0100, -.010)])
sides(o, 1.488, .0145)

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
    out = np.where((np.abs(v[:, 0]) > .15) & (v[:, 1] < 1.2) & (v[:, 1] > .8), np.maximum(out, .8), out); i = 0
    for k, q in enumerate(OUT['v']): OUT['x'][k] = out[i:i + len(q)]; i += len(q)
shade_body()

# 만화 비율: 머리를 몸보다 조금 크게
HS, HP0 = 1.13, V([0, 1.465, -.010]); big = lambda v: HP0 + (v - HP0) * HS + [0, -.034, 0]
for k, m in enumerate(OUT['m']):
    if (m == FACE).all(): OUT['v'][k] = big(OUT['v'][k])
for o in hairs.values(): o['v'] = [big(v) for v in o['v']]
LEG = 1.075; tall = lambda v: np.stack([v[..., 0], np.where(v[..., 1] < .93, v[..., 1] * LEG, v[..., 1] + .93 * (LEG - 1)), v[..., 2]], -1)   # 다리를 길게
BONES = [(a, b, tall(big(V(c, float)) if a.startswith('tail') else V(c, float))) for a, b, c in BONES]
for o in [OUT, *hairs.values()]: o['v'] = [tall(v) for v in o['v']]

blob = b''
def pack(o):
    global blob; v, n, t, m, b, w, x = [np.concatenate(o[k]) for k in ('v', 'n', 't', 'm', 'b', 'w', 'x')]
    a = np.zeros(len(v), dtype=[('p', '<i2', 3), ('m', '<i2'), ('n', 'i1', 4), ('b', 'u1', 4), ('w', 'u1', 4)]); a['p'] = np.round(v * 1e4); a['m'] = m; a['n'][:, :3] = np.round(n * 127); a['n'][:, 3] = np.round(np.clip(x, 0, 1) * 127); a['b'] = b; a['w'] = np.round(w * 255)
    r = {'off': len(blob), 'nv': len(v), 'ni': t.size}; blob += a.tobytes() + t.astype('<u2').tobytes(); blob += b'\0' * (-len(blob) % 4); return r
D = {'bones': [[b[0], b[1], [round(float(x), 4) for x in b[2]]] for b in BONES], 'arm': A0, 'body': pack(OUT), 'hair': {k: pack(o) for k, o in hairs.items()}, 'shade': SHADE}
open(sys.argv[1], 'w').write('// tools/build_player.py 가 만든 파일. 직접 고치지 말 것\nwindow.PMODEL=' + json.dumps(D, separators=(',', ':'))[:-1] + ',"data":"' + base64.b64encode(gzip.compress(blob, 9)).decode() + '"};\n')
print({k: (x['nv'], x['ni'] // 3) for k, x in [('body', D['body']), *D['hair'].items()]}, len(blob) // 1024, 'KB')
