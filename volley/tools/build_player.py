"""선수 모형을 만든다. tools/art 의 정면·옆면·뒷면 그림에서 바깥선을 읽어 몸과 머리카락의 모양을 뜨고, 그림을 겉면에 입힌다.
쓰는 법: python3 build_player.py ../model.js   (numpy scipy scikit-image fast-simplification opencv-python-headless pillow)
확대한 그림이 필요하다: tools/art_up.py 를 먼저 돌리면 tools/art/up*.png 가 생긴다.
앞은 +z, 위는 +y, 왼손은 +x, 단위는 미터."""
import sys, os, json, base64, io
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from skimage.measure import marching_cubes
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
import fast_simplification as fs
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); HERE = os.path.dirname(os.path.abspath(__file__))
from pack import pack as squeeze
from art_mask import Art, atlas, unpin, PX, FX, BX, ZX, GY, K
V = np.array
Yp, Xp, Zp = lambda y: (GY - V(y, float)) * PX, lambda x: (V(x, float) - FX) * PX, lambda x: (V(x, float) - ZX) * PX   # 그림의 픽셀을 미터로
A0 = .8                                              # 만들 때 팔을 벌린 각도
SH, UP, FO = V([49 * PX, Yp(208), Zp(668)]), 80 * PX, 82 * PX
ad = V([np.sin(A0), -np.cos(A0), 0]); EL = SH + ad * UP; WR = EL + ad * FO
HP, KN, AN = V([34 * PX, Yp(388), Zp(675)]), V([42 * PX, Yp(528), Zp(676)]), V([44.5 * PX, Yp(676), Zp(662)])
NECK, HEAD = V([0, Yp(192), Zp(668)]), V([0, Yp(166), Zp(671)])
BONES = [('hips', -1, [0, Yp(375), 0]), ('spine', 0, [0, Yp(338), 0]), ('chest', 1, [0, Yp(285), 0]), ('neck', 2, NECK), ('head', 3, HEAD),
         ('armL', 2, SH), ('foreL', 5, EL), ('handL', 6, WR), ('armR', 2, SH * [-1, 1, 1]), ('foreR', 8, EL * [-1, 1, 1]), ('handR', 9, WR * [-1, 1, 1]),
         ('legL', 0, HP), ('shinL', 11, KN), ('footL', 12, AN), ('legR', 0, HP * [-1, 1, 1]), ('shinR', 14, KN * [-1, 1, 1]), ('footR', 15, AN * [-1, 1, 1]), ('tail', 4, [0, Yp(84), Zp(641)]), ('tail2', 17, [0, Yp(125), Zp(612)])]
# 손가락: 이름, 손바닥에서의 자리(z), 길이. 마디는 둘씩이고 엄지는 따로 둔다
FING = [('pinky', -.0285, .050), ('ring', -.0095, .064), ('middle', .0095, .070), ('index', .0285, .063)]; hx = np.cross(ad, [0, 0, 1.])   # hx: 손바닥이 보는 쪽
tip = lambda d, z, l=0.: WR + ad * d + V([0, 0, z]) + hx * l
SEG = {n: [tip(.072, z), tip(.072 + l * .5, z * 1.14, .002), tip(.072 + l, z * 1.28, .009)] for n, z, l in FING}; SEG['thumb'] = [tip(.014, .020, .004), tip(.046, .046, .010), tip(.076, .056, .016)]
for s, k in ((1, 'L'), (-1, 'R')):
    for n, p in SEG.items(): h = [b[0] for b in BONES].index('hand' + k); BONES += [(f'{n}1{k}', h, p[0] * [s, 1, 1]), (f'{n}2{k}', len(BONES), p[1] * [s, 1, 1])]
ID = {b[0]: i for i, b in enumerate(BONES)}
BODY, ARM, HAND, HAIR, TAIL, FACE, TIE, LOCK, PIN = 0, 1, 2, 7, 8, 9, 15, 16, 17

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
def mesh(f, lo, hi, h, tris, snug=0):   # snug: 면을 줄인 뒤 꼭짓점을 본래 겉면으로 되돌리는 횟수
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(g)
    v, t, _, _ = marching_cubes(d, 0, spacing=(h,) * 3); v = v + lo; t = t[:, ::-1]
    if len(t) > tris: v, t = fs.simplify(v.astype(np.float32), t.astype(np.int32), target_count=tris, agg=3)
    for _ in range(snug): g_ = np.stack([f(v + 1e-3 * V(a)) - f(v - 1e-3 * V(a)) for a in np.eye(3)], -1) / 2e-3; v = v - np.clip(f(v), -.003, .003)[:, None] * g_ / np.maximum((g_ ** 2).sum(1, keepdims=True), .25)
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

def loft(p, y, a, z0, z1, xc=0., n=2.3):               # 높이마다 폭과 앞뒤 끝을 알려 주면 단면을 쌓아 덩어리를 만든다 (그림의 픽셀 단위)
    Y = Yp(y)[::-1]; f = lambda q: np.interp(p[..., 1], Y, np.broadcast_to(V(q, float), len(Y))[::-1]); A, B, C, X = f(a) * PX, f((V(z1, float) - z0) / 2) * PX, f((V(z1, float) + z0) / 2 - ZX) * PX, f(xc) * PX; A = np.maximum(A, 1e-4); B = np.maximum(B, 1e-4)
    q = (np.abs((p[..., 0] - X) / A) ** n + np.abs((p[..., 2] - C) / B) ** n) ** (1 / n); return np.maximum((q - 1) * np.minimum(A, B), np.maximum(p[..., 1] - Y[-1], Y[0] - p[..., 1]))
def calm(v, n, t, k=5):                               # 결을 이웃과 고르게 섞어 만화 음영의 경계를 매끈하게
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    for _ in range(k): a = np.zeros_like(n); np.add.at(a, e[:, 0], n[e[:, 1]]); n = n + .6 * a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return v, n, t

# ---- 그림에서 몸의 바깥선 읽기 ---- 네 사람의 몸은 똑같이 그려져 있다
ink = nd.binary_fill_holes(np.asarray(Image.open(HERE + '/art/player0.png').convert('RGB')).min(2) < 215)
def span(y, x0, x1): r = np.where(ink[int(y), x0:x1])[0]; return (r[0] + x0, r[-1] + x0) if len(r) else (np.nan, np.nan)
def rows(ys, x0, x1, s=1.3): q = V([span(y, x0, x1) for y in ys], float); return nd.gaussian_filter1d(q, s, axis=0, mode='nearest').T
ty = np.arange(236, 411); fa, fb = rows(ty, 200, 400); sa, sb = rows(ty, 628, 745); uy = V([184, 187, 190, 196, 204, 214, 226, 235]); half = V([26, 40, 48, 50, 51, 52.2, 53.6, 55])
usz = V([span(y, 628, 745) for y in uy], float).T; Ty = np.concatenate([uy, ty]); Ta = np.concatenate([half, (fb - fa) / 2]) - .6; T0 = np.concatenate([usz[0], sa]); T1 = np.concatenate([usz[1], sb]); T1 = np.where(T1 > 716, 716 + (T1 - 716) * .5, T1); T0, T1, Ta = [nd.gaussian_filter1d(q, 1.6, mode='nearest') for q in (T0, T1, Ta)]
ly = np.arange(394, 672); l0, l1 = rows(np.maximum(ly, 416), 300, 380); g0, g1 = rows(ly, 628, 745); l0 = np.where(ly < 416, l0 - 2, l0); l1 = np.where(ly < 416, np.interp(ly, [394, 416], [368.5, l1[22]]), l1)
fy = np.arange(658, 722); fr = np.minimum(fy, 713); f0, f1 = rows(fr, 310, 385); h0, h1 = rows(fr, 628, 748)
def body(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); to = loft(p, Ty, Ta, T0, T1, 0, 2.35); leg = loft(q, ly, (l1 - l0) / 2 - .4, g0 + .4, g1 - .4, (l1 + l0) / 2 - FX, 2.15); foot = loft(q, fy, (f1 - f0) / 2 - .6, h0 + .6, h1 - .6, (f1 + f0) / 2 - FX, 2.5)
    neck = loft(p, [158, 170, 178, 186, 192, 204], [16.4, 16.4, 16.6, 19, 26, 34], [656, 654, 652, 648, 646, 644], [694, 692, 691, 691, 690, 692], 0, 2.1); return su(.010, su(.006, leg, foot), su(.012, to, neck))
def body_w(v):
    y = v[:, 1]; a, b, c, h = sm(Yp(362), Yp(322), y), sm(Yp(318), Yp(262), y), sm(Yp(198), Yp(184), y), sm(Yp(178), Yp(166), y); s = v[:, 0] > 0; k = sm(Yp(378), Yp(414), y) * sm(0, .035, np.abs(v[:, 0])); m = sm(KN[1] + .065, KN[1] - .065, y); f = sm(AN[1] + .045, AN[1] - .02, y); W = {'hips': (1 - a) * (1 - k), 'spine': a * (1 - b), 'chest': a * b * (1 - c), 'neck': c * (1 - h), 'head': c * h}
    for d, e in (('L', s), ('R', ~s)): W['leg' + d] = k * (1 - m) * e; W['shin' + d] = k * m * (1 - f) * e; W['foot' + d] = k * m * f * e
    return W
def arm_w(v): a = (v - SH) @ ad; e = sm(UP - .042, UP + .042, a); h = sm(UP + FO - .02, UP + FO + .025, a); return {'armL': 1 - e, 'foreL': e * (1 - h), **{k: q * h for k, q in finger_w(v).items()}}
def finger_w(v):                                      # 꼭짓점마다 가장 가까운 손가락을 찾아 마디에 나눠 맡긴다
    N = list(SEG); D_ = np.stack([np.minimum(cone(v, a, b, 0, 0), cone(v, b, c, 0, 0)) for a, b, c in SEG.values()], 1); near = D_.argmin(1); W = {'handL': np.ones(len(v))}
    for j, n in enumerate(N):
        a, b, c = SEG[n]; u, w = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b); one_ = near == j; r = .007; k1 = sm(-r, r, (v - a) @ u) * one_; k2 = sm(-r * .8, r * .8, (v - b) @ (u + w) / 2) * one_
        W[f'{n}1L'] = k1 * (1 - k2); W[f'{n}2L'] = k1 * k2; W['handL'] = W['handL'] - k1
    return W
one = lambda b: lambda v: {b: np.ones(len(v))}
def split(v, n, t, m):                                # 재질이 바뀌는 곳은 꼭짓점을 나눈다
    k = m[t]; tm = np.where(k[:, 0] == k[:, 1], k[:, 0], k[:, 2]); key = t + len(v) * tm[:, None]; u, inv = np.unique(key, return_inverse=True); return v[u % len(v)], n[u % len(v)], inv.reshape(-1, 3), u // len(v)

# ---- 팔과 손 ----
ARM_R = PchipInterpolator([0, 10, 48, 80, 100, 136, 162], [15.8, 15.8, 13.7, 12.2, 12.2, 9.5, 8.0])   # 어깨부터 잰 자리마다의 굵기 (그림의 픽셀)
def arm(p):
    f = p - WR; along, side, th = f @ ad, f[..., 2], f @ hx
    palm = np.linalg.norm(np.stack([np.maximum(np.abs(along - .043) - .030, 0), np.maximum(np.abs(side - .002) - .024 - along * .05, 0), np.maximum(np.abs(th) - .003, 0)], -1), axis=-1) - .0095
    fing = [su(.003, cone(p, a, b, .0088, .0078), cone(p, b, c, .0078, .0062)) for n, (a, b, c) in SEG.items() if n != 'thumb']
    a, b, c = SEG['thumb']; thumb = su(.006, cone(p, a, b, .0125, .0098), cone(p, b, c, .0098, .0068))
    hand = su(.006, su(.004, palm, np.minimum.reduce(fing)), thumb)
    t = np.clip((p - SH) @ ad, 0, 162 * PX); o = p - SH - t[..., None] * ad; e1 = np.linalg.norm(o, axis=-1) - ARM_R(t / PX) * PX; e1 = su(.012, e1, cone(p, SH + V([-.030, .004, 0]), SH, 15.5 * PX, 15.8 * PX))   # 어깨에서 손목까지 굵기가 한 줄로 이어지는 막대
    return su(.012, e1, hand)

# ---- 얼굴 ----
Fy = [96, 104, 112, 120, 128, 136, 142, 148, 154, 160, 165, 170, 174, 177]; Fa = [29, 33.5, 35, 35.4, 35.4, 35, 34.2, 32.8, 30.6, 26.6, 22, 15.5, 9.5, 4]
F1 = [712, 717, 719, 718.8, 718, 716.2, 715.6, 716, 716.6, 715.6, 714, 712, 710.6, 707]; F0 = [655, 655, 655, 655, 655, 655, 656, 657, 659, 663, 670, 682, 692, 699]
def skull(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); P = lambda x, y, z: V([x * PX, Yp(y), Zp(z)])
    d = su(.016, ell(p, P(0, 116, 673), V([39.8, 43, 43]) * PX), loft(p, Fy, Fa, F0, F1, 0, 2.15)); d = su(.008, d, cone(p, P(0, 137, 713.6), P(0, 148.5, 718.6), 1.2 * PX, 2.3 * PX), ell(p, P(0, 157, 714), V([7, 5, 4]) * PX))
    return su(.004, d, ell(q, P(39.5, 140.5, 667.5), V([4.4, 11.2, 6.6]) * PX))

# ---- 머리카락 ---- 세 방향에서 본 모양을 겹쳐 깎고, 삐친 끝은 얇은 판으로 덧붙인다
def field(A, m, cx, sx=1):                            # 그림 속 머리카락까지의 거리를 묻는 함수
    d = A.sd(m); return lambda u, y: nd.map_coordinates(d, [(GY - y / PX) * K, (cx + sx * u / PX) * K], order=1, mode='nearest')
def ext(m, ys):                                       # 삐친 끝을 뺀 덩어리의 양 끝
    import cv2; e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17 * K // 1 | 1,) * 2); o = cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, e), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9 * K | 1,) * 2)) > 0; r = []
    for y in ys: q = np.where(o[int(y * K)])[0]; r.append((q[0] / K, q[-1] / K) if len(q) else (np.nan, np.nan))
    return V(r, float).T
def fillnan(q): i = np.arange(len(q)); k = ~np.isnan(q); return np.interp(i, i[k], q[k])
LOCKS = [[[(98, 30, 692, 9), (106, 32, 690, 12.5), (118, 33, 689, 13), (135, 34, 687, 11), (155, 35, 684.5, 7.5), (172, 35.5, 687, 4), (187, 35, 692, .1)]],
         [[(96, 29, 691, 9), (104, 31, 689, 12.5), (118, 32, 688, 13), (142, 33.5, 685.5, 9), (167, 33.5, 686, 5), (183, 32, 695, .1)]],
         [[(90, 35, 688, 6), (100, 36, 686, 7), (112, 36.5, 684, 7), (130, 35.5, 685, 6), (155, 31, 691, .1)]],
         []]
# 미들 블로커: 가르마에서 나와 머리띠를 덮고 눈꼬리 옆으로 내려오는 가닥. (높이, 앞 그림의 안쪽 x, 바깥쪽 x, 옆 그림의 앞쪽 z, 뒤쪽 z, 겉면에서 뜬 높이)
SWEEP = V([(84, 15, 21, 704, 697, -3.5), (90, 16.5, 28, 705, 694, .2), (96, 21, 32, 701, 691, .9), (103, 24, 34, 699, 688.5, 1.1), (110, 26, 36, 697, 687, 1.1), (117, 27.3, 37, 695, 685.5, 1.1), (124, 28.5, 38, 694, 683, 1.1), (131, 29.4, 38.5, 693, 680, 1.1), (145, 30, 38.5, 692, 678.5, 1.1), (158, 29.5, 37, 691, 679.5, 1), (170, 28.2, 33.8, 690.5, 684, 1), (180, 26, 27.8, 691.5, 690, 1), (186, 25, 25.2, 693, 692.8, 1)], float)
def build(i):
    im = Image.open(f'{HERE}/art/up{i}.png'); A = Art(unpin(im) if i == 1 else im, i); out = {q: [] for q in OUT}; ys0 = np.where((A.d0 & (A.X > 640)).sum(1) > 40)[0] / K; top = ys0[0] - .5; end = max(np.where(m.any(1))[0][-1] / K for m in (A.f0, A.d0)); ys = np.arange(np.ceil(top + 1), end, 1.)
    fr = A.f0 & (A.Y > (top if i in (0, 3) else 0)); e, g, h = ext(fr, ys), ext(A.d0, ys), ext(A.b & (A.Y > top), ys); a = np.fmax((e[1] - e[0]) / 2, (h[1] - h[0]) / 2); z0, z1 = g; bad = np.isnan(z0); a, z0, z1 = [nd.gaussian_filter1d(fillnan(q), 1.5, mode='nearest') for q in (a, z0, z1)]
    if i in (0, 3): z0 = np.where(ys < 100, np.maximum(z0, 675 - 50 * np.sqrt(np.clip((ys - top) / 40, 0, 1))), z0)
    import cv2; el = lambda q: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(q * K) | 1,) * 2); wide = cv2.morphologyEx(A.d.astype(np.uint8), cv2.MORPH_CLOSE, el(9)) > 0; wide &= ~(((A.X - 669) / 7.5) ** 2 + ((A.Y - 141) / 12.5) ** 2 < 1)
    # 머리는 매끈한 덩어리로 뜨고, 머리카락 끝은 그림의 외곽선까지의 거리(지도)로 화면에서 오려 낸다. 얼굴보다 조금 앞에 있어 앞머리와 옆머리가 얼굴을 덮는다
    ys2 = np.arange(ys[0], 187, 1.); ex = lambda q: np.interp(ys2, ys, q); a, z0, z1 = ex(a), ex(z0), ex(z1); a = np.maximum(a, np.where(ys2 < 104, 0, np.interp(ys2, Fy, Fa) + 2.6)); low = np.interp(ys2, [140, 148, 186], [1, 1, 0]); j = int(np.argmin(abs(ys2 - 157)))
    if i == 1: z0[j:] = z0[j] + (ys2[j:] - 157) * .35; a[j:] = a[j]   # 단발은 목덜미 아래까지 내려온다
    z1 = np.maximum(z1, np.where(ys2 < 96, 0, np.interp(ys2, Fy, F1) + 3.2)); z1 = np.where(ys2 > 146, np.minimum(z1, 700 + 22 * low), z1); a, z0, z1 = [nd.gaussian_filter1d(q, 2.5, mode='nearest') for q in (a, z0, z1)]; k = np.sqrt(np.clip((ys2 - ys2[0]) / 16, 0, 1)); a = a * k; zc = (z0 + z1) / 2; z0, z1 = zc + (z0 - zc) * k, zc + (z1 - zc) * k
    def hair(p): return su(.008, loft(p, ys2, a, z0, z1, 0, 2.2), cut(ell(p, V([0, Yp(116), Zp(673)]), V([45, 46.5, 46]) * PX), Yp(122) - p[..., 1]))
    v, n, t = mesh(hair, [-.18, Yp(187) - .008, -.20], [.18, Yp(top) + .02, .17], .0040, 4200); v, n, t = calm(v, n, t, 3)
    put(v, n, t, HAIR, (lambda v: (lambda k: {'head': 1 - k, 'tail2': k})(.35 * sm(Yp(148), Yp(182), v[:, 1]) * sm(.03, -.02, v[:, 2]))) if i == 1 else one('head'), out)
    def card(code, x0, x1, y0, y1, at, W, m=6):        # 덩어리 밖으로 삐친 끝은 얇은 판에 그린다
        X, Y = np.meshgrid(np.linspace(x0, x1, m), np.linspace(y0, y1, m * 2)); X, Y = X.ravel(), Y.ravel(); o = np.full(len(X), at * 1.); v = np.stack([o, Yp(Y), Zp(X)] if code in (11, 14) else [X * PX, Yp(Y), o], 1); j = np.arange(m * (m * 2 - 1)).reshape(-1, m)[:, :-1].ravel(); put(v, np.tile(V([0, .6, .8]), (len(v), 1)), np.concatenate([np.stack([j, j + m, j + 1], 1), np.stack([j + 1, j + m, j + m + 1], 1)]), code, W, out)
    lid = top + 4 if i in (0, 3) else 46; card(10, -66, 66, lid, 184.5, .004, one('head')); card(11, 632 if i in (0, 3) else 590, 742, lid if i in (0, 3) else 46, 184.5, 0, one('head')); card(12, -66, 66, lid, 172 if i == 3 else 184.5, -.050, one('head'))
    if i in (0, 3): card(13, -50, 50, 46, 76, -.112 if i == 0 else -.085, one('tail'), 4)
    if i in (0, 3):
        slim = cv2.morphologyEx(A.tail.astype(np.uint8), cv2.MORPH_OPEN, el(9)) > 0 if i == 0 else nd.binary_dilation(A.tail, iterations=12) & (A.d | A.tail); T = field(A, slim, ZX); R = .044 if i == 0 else .020; BW = PchipInterpolator([48, 54, 62, 74, 88, 104, 114, 128, 160, 190, 212, 226, 232, 242, 256, 285], [3, 9, 13.5, 15.5, 16, 13, 11, 13, 13, 11, 9.5, 6.5, 6.5, 8.5, 6, 2])   # 뒤 그림에서 잰 땋은 머리의 굵기
        def tail(p): s = T(p[..., 2], p[..., 1]); q = np.clip(-s, 0, R); return np.maximum(s, np.abs(p[..., 0]) - .001 - np.sqrt(2 * R * q - q * q) * (.85 if i == 0 else (BW(np.clip(GY - p[..., 1] / PX, 48, 285)) - 1.6) * PX / R))
        yy, xx = np.where(A.tail); v, n, t = mesh(tail, [-.055, Yp(yy.max() / K) - .008, Zp(xx.min() / K) - .008], [.055, Yp(yy.min() / K) + .008, Zp(xx.max() / K) + .02], .0036, 2600); v, n, t = calm(v, n, t, 2); hi_, lo_ = (Yp(92), Yp(132)) if i == 0 else (Yp(108), Yp(200)); put(v, n, t, TAIL, lambda v: (lambda k: {'tail': 1 - k, 'tail2': k})(sm(hi_, lo_, v[:, 1])), out)
        card(14, xx.min() / K - 3, xx.max() / K + 4, yy.min() / K - 3, min(yy.max() / K + 3, 184.5), 0, lambda v: (lambda k: {'tail': 1 - k, 'tail2': k})(sm(hi_, lo_, v[:, 1])))
    def tube(rows, code, loop, art=None):                        # 고리마다 짠 점들을 이어 붙인 관. 머리끈과 옆머리에 쓴다
        r, c = rows.shape[:2]; j, k = np.meshgrid(np.arange(r if loop else r - 1), np.arange(c), indexing='ij'); q = lambda a, b: ((j + a) % r * c + (k + b) % c).ravel(); t = np.concatenate([np.stack([q(0, 0), q(1, 0), q(0, 1)], 1), np.stack([q(0, 1), q(1, 0), q(1, 1)], 1)]); v = rows.reshape(-1, 3)
        f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); mid = np.repeat(rows.mean(1), c, 0); s = ((v[t].mean(1) - mid[t[:, 0]]) * f).sum(1).sum(); t, f = (t, f) if s > 0 else (t[:, ::-1], -f)
        n = np.zeros_like(v); [np.add.at(n, t[:, e], f) for e in range(3)]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); put(v, n, t, code, one('head'), out, x=art)
    if i in (0, 3):                                   # 묶은 자리를 감는 머리끈
        g, e = np.linspace(0, 2 * np.pi, 28, endpoint=False)[:, None], np.linspace(0, 2 * np.pi, 8, endpoint=False)[None]; u, ax = V([0, .866, .5]), V([0, -.5, .866]); h_, o = (14.4, V([0, Yp(80.2), Zp(643.4)])) if i == 0 else (13.2, V([0, Yp(81.3), Zp(642.7)])); r_ = 1.7 * np.cos(e)
        tube(o + PX * (((h_ + r_) * np.cos(g))[..., None] * u + ((14.5 + r_) * np.sin(g))[..., None] * V([1, 0, 0]) + (2.7 * np.sin(e) * np.ones_like(g))[..., None] * ax), TIE, True)
    if i == 1:                                        # 왼쪽 머리에 꽂은 핀 두 개. 머리 겉면을 따라 붙인다
        for p0, p1 in (((17, 114.5, 701.4), (28, 106.5, 688.5)), ((21, 121, 698), (30.5, 113, 686.5))):
            q = V(p0) + (V(p1) - V(p0)) * np.linspace(0, 1, 9)[:, None]; q = np.stack([q[:, 0] * PX, Yp(q[:, 1]), Zp(q[:, 2])], 1); d = np.stack([q[:, 0], 0 * q[:, 0], q[:, 2] - Zp(673)], 1); d /= np.linalg.norm(d, axis=1, keepdims=True); c = q - d * .04
            for _ in range(80): c = c + d * np.clip(.0062 - hair(c), 0, .002)[:, None]
            c = nd.gaussian_filter1d(c, 1, axis=0, mode='nearest'); e = np.linspace(0, 2 * np.pi, 6, endpoint=False)[None, :, None]; up = np.cross(np.gradient(c, axis=0), d); up /= np.linalg.norm(up, axis=1, keepdims=True); r_ = V([.1, 1, 1, 1, 1, 1, 1, 1, .1])[:, None, None] * PX
            tube(c[:, None] + r_ * (np.cos(e) * d[:, None] * .8 + np.sin(e) * up[:, None] * 1.1), PIN, False)
    # 앞머리 옆에서 귀 앞으로 내려온 가닥. 어느 쪽에서 봐도 같은 모양이도록 입체로 뜬다. (높이, 앞 그림의 x, 옆 그림의 z, 반폭)
    for L in LOCKS[i]:
        L = V(L, float); y = np.linspace(L[0, 0], L[-1, 0], 18); x, z, hw = [PchipInterpolator(L[:, 0], L[:, k])(y) for k in (1, 2, 3)]; c = np.stack([x * PX, Yp(y), Zp(z)], 1); d = np.stack([c[:, 0], 0 * y, c[:, 2] - Zp(670)], 1); d /= np.linalg.norm(d, axis=1, keepdims=True)
        f = d * V([.3, 1, 1]); f /= np.linalg.norm(f, axis=1, keepdims=True)   # 앞 그림의 자리를 지키려고 옆보다 앞으로 밀어낸다
        sink = np.interp(np.arange(18), [0, 3], [-.010, -.001]); free = np.interp(y, [124, 172], [0, 1])
        for _ in range(60): h = np.where(free < 1, np.maximum(sink - hair(c), 0) * (1 - free), 0); h = np.maximum(h, np.where(y > 112, np.maximum(.002 - skull(c), 0), 0)); c = c + f * np.clip(h, 0, .002)[:, None]
        for _ in range(40): c = np.where((np.arange(18) < 4)[:, None] & (hair(c) > sink)[:, None], c - d * .0004, c)
        c = nd.gaussian_filter1d(c, 1.2, axis=0, mode='nearest'); e = np.linspace(0, 2 * np.pi, 10, endpoint=False)[None, :, None]; t_ = np.stack([d[:, 2], 0 * y, -d[:, 0]], 1); th = np.minimum(hw * .5, 2.2)[:, None, None] * PX; r = c[:, None] + np.cos(e) * t_[:, None] * hw[:, None, None] * PX + np.sin(e) * d[:, None] * th
        for _ in range(25): r = r + f[:, None] * (np.clip(.0010 + np.sin(e[..., 0]) * th[..., 0] * .6 - hair(r), 0, .001) * (np.sin(e[..., 0]) > -.1) * (np.interp(np.arange(18), [1, 4], [0, 1]) * (1 - free))[:, None])[..., None]
        r = nd.gaussian_filter1d(r, 1, axis=0, mode='nearest')   # 가장자리가 덩어리에 파묻히지 않게 겉면을 따라 휜다
        for s in (1, -1): tube(r * V([s, 1, 1]), LOCK, False, ((z[:, None] - np.cos(e[..., 0]) * np.maximum(hw - 1.4, 0)[:, None] * .92 - 660) / 60).ravel())   # 옆 그림의 어느 자리 색을 쓸지 함께 적어 둔다
    if i == 3:
        y = np.linspace(84, 186, 26); xi, xo, zf, zr, up = [PchipInterpolator(SWEEP[:, 0], SWEEP[:, k])(y)[:, None] for k in range(1, 6)]; th = np.linspace(0, 1.75, 50)[None]; rad = np.linspace(16, 60, 90)
        q = np.stack(np.broadcast_arrays((rad[:, None, None] * np.sin(th)) * PX, Yp(y)[None, :, None], Zp(670 + rad[:, None, None] * np.cos(th))), -1); sh = q.shape[:-1]; q = q.reshape(-1, 3); on = (q[:, 1] > Yp(123)) | (q[:, 2] < Zp(683)); far = lambda f, p: np.concatenate([f(k) for k in np.array_split(p, len(p) // 4000 + 1)]); a_ = far(skull, q); a_[on] = np.minimum(a_[on], far(hair, q[on])); a_ = a_.reshape(sh) < 0
        R = rad[len(rad) - 1 - np.argmax(a_[::-1], 0)] * a_.any(0); R = nd.gaussian_filter(R, (1, 2), mode='nearest')   # 높이와 방향마다 머리 겉면까지의 거리
        X_, Z_ = R * np.sin(th), 670 + R * np.cos(th); free = sm(134, 174, y)[:, None]
        t0 = V([np.interp(x, X_[j][:np.argmax(X_[j])], th[0][:np.argmax(X_[j])]) for j, x in enumerate(xi[:, 0])])[:, None]; t1 = V([np.interp(-z, -Z_[j], th[0]) for j, z in enumerate(zr[:, 0])])[:, None]; tz = V([np.interp(-z, -Z_[j], th[0]) for j, z in enumerate(zf[:, 0])])[:, None]; t0 = t0 + (tz - t0) * .04 * sm(94, 106, y)[:, None]   # 앞 그림과 옆 그림의 안쪽 선 사이를 지나게 한다
        t0 = t0 + (np.arctan2(xi, zf - 670) - t0) * free; t1 = t1 + (np.arctan2(xo, zr - 670) - t1) * free; t0, t1 = [nd.gaussian_filter1d(k, 1, axis=0, mode='nearest') for k in (t0, t1)]
        e = np.linspace(0, 2 * np.pi, 16, endpoint=False)[None]; u = (1 - np.cos(e)) / 2; g = t0 + (t1 - t0) * u; rs = np.stack([np.interp(g[j], th[0], R[j]) for j in range(len(y))]); ra = np.hypot(xi, zf - 670) * (1 - u) + np.hypot(xo, zr - 670) * u
        r = np.maximum(rs + (ra - rs) * free, rs * (y[:, None] < 172)) + up + (1 - u) ** 2 * 1.5 * (sm(112, 124, y) * sm(176, 160, y))[:, None] + np.sin(e) * np.minimum(1.1, (xo - xi) * .25); v = np.stack([r * np.sin(g) * PX, np.broadcast_to(Yp(y)[:, None], r.shape), Zp(670 + r * np.cos(g))], -1); v = nd.gaussian_filter1d(v, .7, axis=0, mode='nearest')
        za = np.interp(y, [84, 97, 117, 130, 150, 170, 186], [701, 698.5, 693, 690, 687, 688.5, 691.5])[:, None]; zb = np.interp(y, [84, 97, 117, 150, 165, 178, 186], [691, 683.5, 679.5, 679.5, 684.5, 688.5, 691.5])[:, None]   # 색은 옆 그림의 가닥 안쪽에서만 가져온다
        for s in (1, -1): tube(v * V([s, 1, 1]), LOCK, False, ((za + (zb - za) * u - 660) / 60).ravel())
    T, M, sk = atlas(A); w = lambda im, q: (lambda b: (im.save(b, 'WEBP', quality=q, method=6), base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO()); hc = np.median(A.a[A.f & (A.lum > 25) & (A.lum < [118, 100, 178, 100][i])], 0); return out, w(T, 88), w(M, 90), sk, [int(round(q)) for q in hc]

blob = b''
def pack(o):
    global blob; v, n, t, m, b, w, x = [np.concatenate(o[k]) for k in ('v', 'n', 't', 'm', 'b', 'w', 'x')]; assert len(v) < 65536
    a = np.zeros(len(v), dtype=[('p', '<i2', 3), ('m', '<i2'), ('n', 'i1', 4), ('b', 'u1', 4), ('w', 'u1', 4)]); a['p'] = np.round(v * 1e4); a['m'] = m; a['n'][:, :3] = np.round(n * 127); a['n'][:, 3] = np.round(np.clip(x, 0, 1) * 127); a['b'] = b; a['w'] = np.round(w * 255)
    r = {'off': len(blob), 'nv': len(v), 'ni': t.size}; blob += a.tobytes() + t.astype('<u2').tobytes(); blob += b'\0' * (-len(blob) % 4); return r
if __name__ == '__main__':
    with ProcessPoolExecutor(min(3, os.cpu_count() or 2)) as ex:
        jobs = [ex.submit(build, i) for i in range(4)]
        put(*calm(*mesh(body, (-.22, -.006, -.14), (.22, Yp(158) + .004, .19), .0046, 11500, 2), 3), BODY, body_w)
        v, n, t = mesh(arm, (SH[0] - .1, WR[1] - .2, -.09), (WR[0] + .18, SH[1] + .08, .08), .0022, 7600, 3); v, n, t = calm(v, n, t, 2); m = np.where((v - WR) @ ad > -.004, HAND, ARM); v, n, t, m = split(v, n, t, m); put(v, n, t, m, arm_w, both=True)
        v, n, t = mesh(skull, (-.14, Yp(178) - .004, -.14), (.14, Yp(72) + .004, .14), .0040, 3000); g = (v - V([0, Yp(130), -.03])) / V([.092, .135, .125]) ** 2; g /= np.linalg.norm(g, axis=1, keepdims=True); k = (.88 * sm(.0, .045, v[:, 2]))[:, None]; n = n * (1 - k) + g * k; n /= np.linalg.norm(n, axis=1, keepdims=True); put(v, n, t, FACE, one('head'))
        got = [j.result() for j in jobs]
    KEYS = ['ace', 'bob', 'fluff', 'braid']
    D = {'px': PX, 'bones': [[b[0], b[1], [round(float(x), 4) for x in b[2]]] for b in BONES], 'arm': A0, 'body': pack(OUT), 'hair': {k: pack(g[0]) for k, g in zip(KEYS, got)}, 'skin': [g[3] for g in got], 'hairc': [g[4] for g in got], 'art': [g[1] for g in got], 'mask': [g[2] for g in got], 'cols': [2] * 4 + [1] * 12, 'iw': 2}
    s = '// tools/build_player.py 가 만든 파일. 직접 고치지 말 것\nwindow.PMODEL=' + json.dumps(D, separators=(',', ':'))[:-1] + ',"data":"' + squeeze(blob, [D['body'], *D['hair'].values()], D['cols'], D['iw']) + '"};\n'; open(sys.argv[1], 'w').write(s)
    print({k: (x['nv'], x['ni'] // 3) for k, x in [('body', D['body']), *D['hair'].items()]}, len(s) // 1024, 'KB', D['skin'], D['hairc'])
