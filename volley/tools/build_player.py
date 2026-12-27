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
SH, UP, FO = V([.126, 1.325, -.012]), .25, .225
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
    return su(.018, cone(p, SH + ad * .118, EL, .0370, .0325), cone(p, EL, EL + ad * .075, .0325, .0330), cone(p, EL + ad * .075, WR, .0330, .0230), hand)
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
    body = su(.07, ell(p, (0, 1.245, -.004), (.130, .15, .100)), ell(p, (0, 1.09, .002), (.123, .17, .091)), cut(ell(p, (0, .95, -.007), (.170, .3, .138)), .835 - y), cone(q, (.05, 1.342, -.012), SH + [-.012, -.008, 0], .052, .052))
    sl = cut(cone(q, SH - ad * .02, SH + ad * .22, .057, .074), al - .165); d = su(.03, body, sl)
    ux, uy = x - .120, y - 1.245; rr = np.hypot(ux, uy); an = np.arctan2(uy, -ux)
    d = d - 0.0014 * ridge(an * 4.2 + .5) * sm(.02, .05, rr) * sm(.15, .06, rr) * (x < .128)                          # 겨드랑이에서 퍼지는 주름
    d = d - 0.0026 * ridge(y * 34 + p[..., 0] * 11 * np.sign(z + .001) + 1.2 * np.sin(p[..., 0] * 19)) * sm(1.16, 1.02, y) * sm(.86, .93, y) * sm(.02, .10, x)   # 허리에 접힌 주름
    d = d - .0035 * np.cos(np.arctan2(p[..., 0], z) * 7 + 1) * sm(.99, .87, y)                                         # 밑단 물결
    d = d - .0035 * ridge(al * 62) * sm(.05, .09, al) * sm(.160, .13, al) * (x > .118)                                   # 소매 주름
    return cut(d, .868 + .007 * np.cos(p[..., 0] * 19) - y, -(np.linalg.norm((p - V([0, 1.415, .008])) * [1, .9, 1], axis=-1) - .064))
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
put(*mesh(lambda p: su(.02, cone(p, (0, 1.36, -.018), (0, 1.50, .000), .041, .0375), cone(p, (-.04, 1.345, -.006), (.04, 1.345, -.006), .036, .036)), (-.1, 1.3, -.09), (.1, 1.56, .08), .006, 420), SKIN, lambda v: {'chest': 1 - sm(1.37, 1.43, v[:, 1]), 'neck': sm(1.37, 1.43, v[:, 1])})

# ---- 얼굴 ---- face.js 의 그림에 맞춘 턱선과 옆모습
def skull(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    d = su(.034, ell(p, (0, 1.628, -.020), (.0995, .108, .115)), ell(p, (0, 1.600, .016), (.0860, .080, .082)), ell(p, (0, 1.556, .010), (.0815, .062, .080)), ell(q, (.036, 1.541, .036), (.0415, .036, .043)), ell(p, (0, 1.511, .042), (.030, .026, .034)))
    return su(.008, d, ell(p, (0, 1.5475, .0935), (.0065, .0050, .0075)), ell(q, (.0985, 1.556, -.010), (.0110, .0235, .0165)))
v, n, t = mesh(skull, (-.13, 1.46, -.15), (.13, 1.75, .125), .0042, 2700)
g = (v - V([0, 1.58, -.03])) / V([.095, .11, .10]) ** 2; g /= np.linalg.norm(g, axis=1, keepdims=True); k = (.90 * sm(.0, .045, v[:, 2]))[:, None]; n = n * (1 - k) + g * k; n /= np.linalg.norm(n, axis=1, keepdims=True)  # 얼굴 음영은 매끈하게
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
    wf = W if callable(W) else one(W); put(v, nn, t, np.full(len(v), (HAIR if mat is None else mat) + 16 * int(rng.integers(1, 120))), wf, o, x=x); return P, B, ww
SHADE = {}
zf = lambda x: .0985 - x * x * 4.6
def edge(x, xp, hi, lo):                              # 앞머리 끝선: 가르마 xp 에서 양옆으로 내려가고, 다발 끝이 살짝 뾰족하다
    u = np.where(x < xp, (xp - x) / (xp + .092), (x - xp) / (.092 - xp)); u = np.clip(u, 0, 1.15); k = np.where((x < xp) == (xp > 0), 2.6, 1.6) if xp else 2.4
    return hi - (hi - lo) * np.minimum(u * 6, 1) ** .7 * (.44 + .56 * u) + .0105 * np.abs(np.sin(np.pi * k * u)) * np.minimum(u * 5, 1)
def hood(o, key, code, xp=.03, hi=1.672, lo=1.592, back=1.53, tail=None, g=0., tris=3400):  # 머리를 덮는 매끈한 덩어리. tail 이 있으면 (끝 높이, 끝 폭, 끝 두께, 말림)
    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); d = ell(p, C0 + [0, .003, -.001], R0 + V([.0105, .0125, .0110]) + g)
        zs = .036 + .10 * np.maximum(1.60 - y, 0) * (tail is None)
        if tail:
            hem, w, dp, curl = tail; u = np.clip((1.64 - y) / (1.64 - hem), 0, 1); k = curl * np.sin(np.clip(u * 1.3 - .3, 0, 1) * np.pi * .9); a = .1115 + g + (w - .1115) * u + k; b = .129 + g + (dp - .129) * u + k; zc = -.021 - .006 * u; an = np.arctan2(x, -(z - zc))
            q = (np.hypot(x / a, (z - zc) / b) - 1) * np.minimum(a, b) + .0016 * np.cos(an * 11) * sm(.15, .5, u); inner = (.080 - ax); q = cut(q, y - 1.645, hem + .012 * np.abs(np.sin(an * 3.5)) - .012 * np.cos(an) - y)
            q = np.maximum(q, np.minimum(inner, np.minimum(z + .060, 1.60 - y))); d = su(.014, d, q); d = cut(d, np.where(y < 1.60, z - .040 + .10 * np.maximum(1.60 - y, 0), -1.))
        else: d = cut(d, back + .030 * sm(.0, .09, ax) - y, np.minimum(1.592 - y, z + .034 - .25 * np.maximum(1.592 - y, 0)))
        return cut(d, np.minimum(edge(x, xp, hi, lo) - y, z - zs))
    lo_y = (tail[0] if tail else 1.5) - .03; v, n, t = mesh(f, (-.17, lo_y, -.19), (.17, 1.775, .15), .0046, tris)
    put(v, n, t, np.full(len(v), HAIR + 16 * code), hair_drop(tail[0]) if tail else one('head'), o, x=np.clip((1.72 - v[:, 1]) / ((1.72 - tail[0]) if tail else .3), 0, 1) * .8 + .15)
    xs = np.linspace(-.079, .079, 40); SHADE[key] = [[[int(round(a * 1000)), int(round((1.625 - b) * 1000))] for a, b in [(-.09, 1.72), *zip(xs, edge(xs, xp, hi, lo)), (.09, 1.72)]]]
def side(o, s, y, w=.013, z=.044, x=.0945):           # 귀 앞으로 내려온 잔머리
    lock(o, [(s * (x - .004), 1.655, z - .010), (s * (x + .001), 1.605, z), (s * x, (1.60 + y) / 2, z + .003), (s * (x - .009), y, z + .011)], w, .30, 16, sharp=2.4, root=.12)
def hair_drop(hem): return lambda v: (lambda k: {'head': 1 - k, 'tail2': k})(.55 * sm(1.50, 1.30, v[:, 1]) * (hem < 1.42))
def tailw(v): k = sm(1.62, 1.50, v[:, 1]); return {'tail': 1 - k, 'tail2': k}
def knot(o, c, r, W='head'): v, n, t = mesh(lambda p: ell(p, c, r), V(c) - V(r) - .008, V(c) + V(r) + .008, .0045, 260); put(v, n, t, BAND, one(W), o)
def ribbon(o, c, s, W='tail'):                        # 묶은 끈의 두 자락
    c = V(c)
    for a, b in ((.045, -.055), (-.045, -.050)): lock(o, [c, c + V([a * s, .012, -.012]), c + V([a * 1.25 * s, b, -.022])], .012 * abs(s), .25, 7, W, 5, .5, BAND, c + [0, 0, .06])
hairs = {}; new = lambda k: hairs.setdefault(k, {q: [] for q in OUT})

# 1 묶은 머리: 뒤에서 하나로 묶어 둥글게 떨어진다
o = new('pony'); hood(o, 'pony', 127, .034); [side(o, s, 1.515) for s in (1, -1)]; TIE = (0, 1.676, -.150); T0 = V(TIE)
v, n, t = mesh(lambda p: su(.03, *[path(p, [T0 + q for q in L], R, .03) for L, R in (([(0, -.002, .010), (0, .010, -.040), (0, -.045, -.078), (0, -.145, -.088), (0, -.235, -.072), (0, -.300, -.046)], [.018, .036, .049, .050, .037, .006]), ([(.012, 0, -.02), (.026, -.060, -.066), (.030, -.155, -.072), (.018, -.262, -.056)], [.022, .034, .034, .006]), ([(-.012, 0, -.02), (-.026, -.060, -.066), (-.030, -.150, -.072), (-.018, -.245, -.056)], [.022, .034, .034, .006]))]) + .0022 * np.cos(np.arctan2(p[..., 0], p[..., 2] - T0[2] + .07) * 8), T0 + V([-.10, -.33, -.16]), T0 + V([.10, .06, .04]), .0046, 1800); put(v, n, t, np.full(len(v), HAIR + 16 * 123), tailw, o, x=np.clip((T0[1] - v[:, 1]) / .3, 0, 1) * .85 + .1)
knot(o, V(TIE) + [0, .004, -.008], (.031, .031, .014), 'tail')

# 2 단발: 턱 아래에서 동그랗게 말린다
o = new('bob'); hood(o, 'bob', 125, .012, 1.650, 1.594, tail=(1.462, .108, .118, .020), tris=4200)
for s in (1, -1): side(o, s, 1.500, .015, .044, .098)

# 3 똥머리: 뒤로 동그랗게 말아 올린다
o = new('bun'); hood(o, 'bun', 126, -.034); [side(o, s, 1.522, .0115) for s in (1, -1)]; Q = V([0, 1.722, -.172])
v, n, t = mesh(lambda p: ell(p, Q, (.053, .051, .046)) + .0030 * np.cos(np.arctan2(p[..., 1] - Q[1], p[..., 0]) * 2 + np.linalg.norm(p - Q - V([0, 0, -.046]), axis=-1) * 190), Q - .065, Q + .065, .0044, 900); put(v, n, t, np.full(len(v), HAIR + 16 * 40), one('head'), o, x=np.full(len(v), .5)); knot(o, (0, 1.705, -.140), (.040, .038, .012))

# 4 긴 머리: 등까지 곧게 내려온다
o = new('long'); hood(o, 'long', 124, -.030, 1.668, 1.590, tail=(1.335, .104, .106, .010), tris=4600)
for s in (1, -1): side(o, s, 1.470, .015, .042, .098)
lock(o, [(.066, 1.688, .082), (.083, 1.681, .060), (.096, 1.674, .036)], .0070, .5, 7, sharp=8, root=.8, mat=BAND)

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
HS, HP0 = 1.36, V([0, 1.478, -.010]); big = lambda v: HP0 + (v - HP0) * HS + [0, -.058, 0]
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
D = {'bones': [[b[0], b[1], [round(float(x), 4) for x in b[2]]] for b in BONES], 'arm': A0, 'body': pack(OUT), 'hair': {k: pack(o) for k, o in hairs.items()}, 'shade': SHADE}
open(sys.argv[1], 'w').write('// tools/build_player.py 가 만든 파일. 직접 고치지 말 것\nwindow.PMODEL=' + json.dumps(D, separators=(',', ':'))[:-1] + ',"data":"' + base64.b64encode(gzip.compress(blob, 9)).decode() + '"};\n')
print({k: (x['nv'], x['ni'] // 3) for k, x in [('body', D['body']), *D['hair'].items()]}, len(blob) // 1024, 'KB')
