"""심판 모형(ref.js)을 만든다. 선수와 뼈 이름이 같아 같은 자세를 쓰고, 몸의 치수와 그림만 다르다.
쓰는 법: python3 build_ref.py ../ref.js [Real-ESRGAN 모델 폴더]   (폴더를 주면 tools/art/upref.png 부터 다시 키운다)
좌표는 tools/art/ref/sheet.png (1344x756) 의 픽셀. 자리 약속(정면 가운데, 바닥, 한 픽셀의 길이)은 선수와 같다."""
import sys, os, io, json, base64
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUTFILE, *MODEL = sys.argv[1:]
if MODEL:
    sys.argv[1:] = MODEL; import art_up as U
    a = np.asarray(Image.open(HERE + '/art/ref/sheet.png').convert('RGB')).astype(np.float32) / 255; o = U.up(U.FAST, a)
    for x0, y0, x1, y1 in ((250, 60, 350, 176), (625, 60, 735, 176), (990, 60, 1095, 176)):   # 머리는 고품질. 아래쪽은 서서히 섞는다
        k = np.clip(np.arange((y1 - y0) * 4)[::-1] / 32, 0, 1)[:, None, None]; s = (slice(y0 * 4, y1 * 4), slice(x0 * 4, x1 * 4)); o[s] = U.up(U.FINE, a[y0:y1, x0:x1]) * k + o[s] * (1 - k)
    Image.fromarray((o * 255).astype('uint8')).save(HERE + '/art/upref.png')
import build_player as B
from build_player import V, Yp, Zp, PX, FX, BX, ZX, sm, su, cone, ell, loft, mesh, calm, put, rows, one
from art_mask import CROP, CW, K, Z, spread
from pack import pack as squeeze

# ---- 치수 ---- 선수 도구의 뼈 자리를 심판 것으로 바꿔 끼운다
SHX, SHY = 60, 209; B.SH = SH = V([SHX * PX, Yp(SHY), Zp(668)]); B.UP = UP = 82 * PX; B.FO = FO = 77 * PX; ad = B.ad; B.EL = EL = SH + ad * UP; B.WR = WR = EL + ad * FO
B.HP, B.KN, B.AN = V([33 * PX, Yp(395), Zp(675)]), V([40 * PX, Yp(545), Zp(672)]), V([43 * PX, Yp(688), Zp(660)])
B.NECK, B.HEAD = V([0, Yp(188), Zp(668)]), V([0, Yp(164), Zp(671)]); G = 1.14
tip = lambda d, z, l=0.: WR + (ad * d + V([0, 0, z]) + B.hx * l) * G
B.SEG = SEG = {n: [tip(.072, z), tip(.072 + l * .5, z * 1.14, .002), tip(.072 + l, z * 1.28, .009)] for n, z, l in B.FING}; SEG['thumb'] = [tip(.014, .020, .004), tip(.046, .046, .010), tip(.076, .056, .016)]
at = {'hips': V([0, Yp(380), 0]), 'spine': V([0, Yp(340), 0]), 'chest': V([0, Yp(285), 0]), 'neck': B.NECK, 'head': B.HEAD, 'tail': V([0, Yp(90), Zp(640)]), 'tail2': V([0, Yp(125), Zp(640)])}
for k, s in (('L', 1), ('R', -1)):
    f = V([s, 1, 1])
    for n, p in (('arm', SH), ('fore', EL), ('hand', WR), ('leg', B.HP), ('shin', B.KN), ('foot', B.AN)): at[n + k] = p * f
    for n, p in SEG.items(): at[n + '1' + k] = p[0] * f; at[n + '2' + k] = p[1] * f
BONES = [(n, p, at[n]) for n, p, _ in B.BONES]

# ---- 그림 ----
A = np.asarray(Image.open(HERE + '/art/upref.png').convert('RGB')).astype(np.float32); H, W = A.shape[:2]; Y, X = np.mgrid[0:H, 0:W] / K; LUM = A @ [.3, .59, .11]
B.ink = nd.binary_fill_holes(np.asarray(Image.open(HERE + '/art/ref/sheet.png').convert('RGB')).min(2) < 215)
el = lambda q: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(q * K) | 1,) * 2)
def hairmask(x0, x1, y1, seed):                       # 어두운 덩어리 가운데 정수리와 이어진 것만. 눈썹과 외곽선은 떨어져 나간다
    m = (LUM < 108) & (X > x0) & (X < x1) & (Y < y1); m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, el(1.2)); o = cv2.morphologyEx(m, cv2.MORPH_OPEN, el(2.4)); l, _ = nd.label(o); o = l == l[int(seed[1] * K), int(seed[0] * K)]
    o = nd.binary_dilation(o, iterations=7) & (m > 0); l, c = nd.label(~o); z = nd.sum(~o, l, range(1, c + 1)); return o | np.isin(l, [q + 1 for q in range(c) if z[q] < 900])
HF, HS, HB = hairmask(250, 350, 134, (300, 90)), hairmask(625, 735, 166, (680, 90)), hairmask(990, 1095, 166, (1042, 100))
HS &= ~((X > 706) & (Y > 113)); SIL = nd.binary_fill_holes(A.min(2) < 222)

# ---- 몸 ----
ty = np.arange(252, 412); fa, fb = rows(ty, 200, 400); sa, sb = rows(ty, 600, 760); sb = np.where(ty < 300, 718.5, sb)
uy = V([171, 175, 180, 184, 188, 193, 199, 210, 222, 236, 246]); uh = V([20.5, 25.5, 30, 38, 54, 63, 65, 64, 62.5, 62, 62]); u0 = V([655, 647, 644, 642, 640, 638, 635, 631, 629, 628, 628.5]); u1 = V([693, 693.5, 693.5, 694, 695, 698.5, 703, 708, 712, 716, 717.5])
Ty = np.concatenate([uy, ty]); Ta = np.concatenate([uh, (fb - fa) / 2]) - .6; T0 = np.concatenate([u0, sa]) + .5; T1 = np.concatenate([u1, sb]) - .5
ly = np.arange(394, 688); l0, l1 = rows(np.maximum(ly, 432), 300, 380); lt = rows(ly, 300, 380)[1]; g0, g1 = rows(np.minimum(ly, 676), 600, 760); l0 = np.where(ly < 432, 301, l0); l1 = np.where(ly < 432, lt, l1); hem = np.minimum(ly, 676) < ly; l0, l1 = [np.where(hem, q[676 - 394], q) for q in (l0, l1)]
fy = np.arange(674, 722); fr = np.minimum(fy, 715); f0, f1 = rows(fr, 312, 385); h0, h1 = rows(fr, 628, 748)
def body(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); to = loft(p, Ty, Ta, T0, T1, 0, 2.4)
    leg = loft(q, ly, (l1 - l0) / 2 - .4, g0 + .4, g1 - .4, (l1 + l0) / 2 - FX, 2.15); foot = loft(q, fy, (f1 - f0) / 2 - .6, h0 + .6, h1 - .6, (f1 + f0) / 2 - FX, 2.3)
    neck = loft(p, [150, 160, 170, 180, 190, 200], [18, 18.6, 19, 20, 22, 26], [656, 655, 654.5, 652, 650, 650], [690, 692, 693, 693, 693, 694], 0, 2.1)
    return su(.004, su(.010, to, leg), foot, neck)
# ---- 팔 ---- 소매는 팔보다 넓고 끝에서 끊긴다
B.ARM_R = B.PchipInterpolator([0, 10, 48, 82, 104, 138, 160], [15, 15, 14.4, 12.8, 13.2, 10.6, 9])
CUFF = 45 * PX
def arm(p):
    bare = B.arm(p); a = (p - SH) @ ad; sl = cone(p, SH - ad * .004, SH + ad * CUFF * 1.4, 20.5 * PX, 23.5 * PX); sl = su(.012, sl, cone(p, SH + V([-.05, -.012, 0]), SH, 17 * PX, 20.5 * PX))
    return np.minimum(bare, np.maximum(sl, a - CUFF))
# ---- 얼굴 ----
Fy = [84, 96, 104, 112, 120, 128, 136, 142, 148, 154, 160, 165, 169, 172.5, 175.5]; Fa = [24, 30, 32, 32, 31, 29.8, 28.8, 28.2, 27, 24, 20, 15.5, 11, 7, 3]
F1 = [706, 714, 716.4, 717, 717, 715.4, 715, 716, 716.6, 716, 715.6, 713.6, 711.6, 708.6, 705]; F0 = [655, 655, 655, 655, 655, 655, 656, 657, 659, 664, 672, 681, 689, 695, 699]
def skull(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); P = lambda x, y, z: V([x * PX, Yp(y), Zp(z)])
    d = su(.014, ell(p, P(0, 114, 676), V([31.5, 38, 37]) * PX), loft(p, Fy, Fa, F0, F1, 0, 2.2)); d = su(.007, d, cone(p, P(0, 134, 713), P(0, 147, 719.6), 1.3 * PX, 2.8 * PX), ell(p, P(0, 157.5, 713), V([8, 5, 3.6]) * PX))
    return su(.004, d, ell(q, P(31.2, 138.5, 671), V([5.6, 11.5, 7]) * PX))

def edge(m, ys):                                      # 삐친 끝을 뺀 덩어리의 양 끝
    o = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, el(15)) > 0; r = []
    for y in ys: q = np.where(o[int(y * K)])[0]; r.append((q[0] / K, q[-1] / K) if len(q) else (np.nan, np.nan))
    return V(r).T
def head(out):
    top = 74.; ys = np.arange(top, 167.); (e0, e1), (s0, s1), (b0, b1) = edge(HF, ys), edge(HS, ys), edge(HB, ys); fill = B.fillnan
    a = np.fmax((e1 - e0) / 2, (b1 - b0) / 2); a, z0, z1 = [fill(q) for q in (a, s0, s1)]
    a = np.maximum(a, np.where(ys < 135, np.interp(ys, Fy, Fa) + 3.8, 0)); a = np.where(ys < 84, 0, a) + np.where(ys < 84, 36 * np.sqrt(np.clip((ys - top + 1) / 14, .02, 1)), 0); z1 = np.where(ys < 118, np.maximum(z1, np.interp(ys, Fy, F1) + 2.6), np.interp(ys, [118, 128, 140, 166], [719, 712, 694, 676])); z0 = np.where(ys < 84, 675 - 34 * np.sqrt(np.clip((ys - top + 1) / 14, .02, 1)), z0); z1 = np.where(ys < 84, np.minimum(z1, 676 + 38 * np.sqrt(np.clip((ys - top + 1) / 14, .02, 1))), z1)
    a, z0, z1 = [nd.gaussian_filter1d(q, 2.5, mode='nearest') for q in (a, z0, z1)]
    hair = lambda p: su(.006, loft(p, ys, a, z0, z1, 0, 2.2), ell(p, V([0, Yp(112), Zp(677)]), V([37.6, 39, 41]) * PX))
    v, n, t = calm(*mesh(hair, [-.16, Yp(168), -.16], [.16, Yp(68), .16], .0038, 3600), 3); put(v, n, t, 7, one('head'), out)
    def card(code, x0, x1, y0, y1, o, m=6):           # 덩어리 밖으로 삐친 끝은 얇은 판에 그린다
        x, y = [q.ravel() for q in np.meshgrid(np.linspace(x0, x1, m), np.linspace(y0, y1, m * 2))]; c = np.full(len(x), o * 1.); v = np.stack([c, Yp(y), Zp(x)] if code == 11 else [x * PX, Yp(y), c], 1); j = np.arange(m * (m * 2 - 1)).reshape(-1, m)[:, :-1].ravel(); t = np.concatenate([np.stack([j, j + 1, j + m], 1), np.stack([j + 1, j + m + 1, j + m], 1)])
        put(v, np.tile(V([1., 0, 0] if code == 11 else [0, 0, 1.]), (len(v), 1)), t, code, one('head'), out)
    card(10, -46, 46, 64, 122, .004); card(11, 630, 730, 64, 124, 0); card(12, -46, 46, 64, 122, -.045)

# ---- 텍스처 ---- 칸 배치는 선수와 같다. 얼굴은 평소와 깜빡임 두 칸
def flat(a, m, pad=2):                                # 지울 곳을 둘레 색으로 메운다
    m = nd.binary_dilation(m, iterations=int(pad * K)); s = tuple(slice(max(q.min() - 40, 0), q.max() + 40) for q in np.where(m)); a[s] = cv2.inpaint(np.clip(a[s], 0, 255).astype(np.uint8), m[s].astype(np.uint8), 5, cv2.INPAINT_TELEA); return a
def poly(P): im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in P], fill=1); return np.asarray(im) > 0
def seg(x0, y0, x1, y1, r): k = np.clip(((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); return np.hypot(X - x0 - k * (x1 - x0), Y - y0 - k * (y1 - y0)) < r
def atlas():
    a = A.copy(); collar = nd.binary_dilation((a[..., 2] > a[..., 0] + 25) & (Y < 206) & ((X < 600) | (X > 760) | (X > 678) | (Y < 199)), iterations=5)
    cord = (seg(279, 203, 284, 224, 2.6) | seg(284, 224, 300, 261, 2.8) | seg(322.5, 203, 317, 224, 2.6) | seg(317, 224, 301, 261, 2.8) | poly([(292, 258), (309, 258), (309, 294), (292, 294)])) & ~collar & ~((X > 295.5) & (X < 306.5) & (Y < 238)); a = flat(a, cord, 1)   # 목줄과 호루라기는 입체로 따로 단다
    shirt = np.median(a[(X > 660) & (X < 700) & (Y > 290) & (Y < 300)], 0); k = np.clip(np.minimum((Y - 193) / 4, (262 - Y) / 14), 0, 1) * (~collar & (X > 600) & (X < 760)); a = a * (1 - k[..., None]) + V([240, 241, 244.]) * k[..., None]; a = np.where(((X > 712) & (X < 760) & (Y > 240) & (Y < 300))[..., None], a[:, int(706 * K)][:, None], a)
    # 신발은 상표 없는 빗금 두 줄로
    s = poly([(657, 684), (682, 680), (703, 688), (718, 699), (718, 708), (655, 706)]); a[s] = V([243, 244, 247.]) * (1 - .08 * np.clip((Y[s] - 696) / 12, 0, 1))[:, None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for x in (674, 686): d.polygon([(q * K, r * K) for q, r in [(x, 688), (x + 5, 689), (x + 13, 706), (x + 8, 706)]], fill=(52, 66, 108))
    a = np.asarray(im).astype(np.float32); low = (Y > 684) & (Y < 712) & ((X < 420) | (X > 930)); blue = low & (a[..., 2] > a[..., 0] + 14) & (LUM < 190) & nd.binary_erosion(SIL, iterations=8); a = flat(a, blue & (Y > 688), .6) if blue.any() else a
    core = (nd.distance_transform_edt(SIL) > 1.9 * K) & (Y < 719.5); body = spread(a, core); T = np.full((2048, 2048, 3), 255, np.float32); M = np.zeros((2048, 2048), np.float32)
    skin = np.median(A[(Y > 146) & (Y < 156) & (np.abs(X - 300) < 6)], 0); neck = np.median(A[(Y > 186) & (Y < 194) & (np.abs(X - 300) < 6)], 0)
    for k, m in (('f', HF), ('s', HS), ('b', HB)):
        x, y, u, v = CROP[k]; w, h = CW[k]; c = (slice(y * K, (y + h) * K), slice(x * K, (x + w) * K)); inner = nd.binary_erosion(m, iterations=3) & (LUM < 120); hc = spread(a, inner)[c]; up = Y[c] < (134 if k == 'f' else 167); b = body[c].copy()
        ear = ((X[c] - 670) / 7.6) ** 2 + ((Y[c] - 138) / 12.6) ** 2 < 1 if k == 's' else np.zeros_like(up); own = nd.binary_dilation(m, iterations=2)[c]; b[up & (~ear | own)] = hc[up & (~ear | own)]   # 머리카락 바깥은 가장 가까운 머리색
        if k == 's': b[ear] = body[c][ear]
        T[v:v + h * Z, u:u + w * Z] = cv2.resize(b, (w * Z, h * Z), interpolation=cv2.INTER_AREA); q = nd.gaussian_filter(nd.distance_transform_edt(m) - nd.distance_transform_edt(~m), 1.6)[y * K:(y + 140) * K, x * K:(x + w) * K] / K; M[v:v + 140 * Z, u:u + w * Z] = cv2.resize(q.astype(np.float32), (w * Z, 140 * Z), interpolation=cv2.INTER_AREA) / 16 + .5
    x, y, u, v = 20, 190, 1395, 1000; T[v:v + 180, u:u + 651] = cv2.resize(body[y * K:(y + 60) * K, x * K:(x + 217) * K], (651, 180), interpolation=cv2.INTER_AREA)
    # 얼굴: 머리카락에 가린 이마와 볼을 살색으로 메운다
    x0, y0, n = int(256.2 * K), 96 * K, 88 * K; c = (slice(y0, y0 + n), slice(x0, x0 + n)); f, x, y = A[c].copy(), X[c], Y[c]; jaw = np.interp(y, Fy, Fa); bad = nd.binary_dilation(HF[c], iterations=8) | (LUM[c] < 120) & (y < 118) | (np.abs(x - 300.2) > jaw - 3) | (y > 172)
    keep = seg(310, 122.6, 337, 121, 3.2)[c] | seg(290, 124.6, 274, 121.6, 3.2)[c] | ((np.abs(np.abs(x - 300) - 15.4) < 11) & (y > 125.6) & (y < 136)); keep &= np.abs(x - 300.2) < jaw - 1.5; bad &= ~(keep & ~HF[c])
    def smooth(f, bad, s=12): ok = (~bad & (np.abs(f - skin).max(2) < 40)).astype(float); w = nd.gaussian_filter(ok, s) + 1e-3; g = np.stack([(nd.gaussian_filter(f[..., k] * ok, s) + skin[k] * 1e-3) / w for k in range(3)], 2); m = np.maximum(nd.gaussian_filter(bad.astype(float), 1.2), bad)[..., None]; return f * (1 - m) + g * m
    f = smooth(f, bad); shade = np.clip(np.roll(nd.gaussian_filter(HF[c].astype(float), 3), 9, 0) * 1.2, 0, 1) * np.clip((122 - y) / 6, 0, 1); f *= 1 - shade[..., None] * V([.06, .14, .17])
    lid = smooth(f, ((np.abs(x - 300) - 15.4) / 11.4) ** 2 + ((y - 131) / 6) ** 2 < 1, 8); im = Image.fromarray(np.clip(lid, 0, 255).astype(np.uint8)).resize((n * 4, n * 4), Image.LANCZOS); d = ImageDraw.Draw(im)
    for s in (-1, 1):
        for q in np.linspace(0, 1, 200): px, py, r = 300.2 + s * (6.5 + 18 * q), 131.4 + 3.2 * np.sin(np.pi * q) - 1.2 * q, 3.2 + 7 * np.sin(np.pi * q) ** .6; px, py = (px - 256.2) * K * 4, (py - 96) * K * 4; d.ellipse([px - r, py - r, px + r, py + r], fill=(46, 28, 24))
    for j, q in enumerate((Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)), im)): T[:320, 1395 + j * 326:1715 + j * 326] = np.asarray(q.resize((320, 320), Image.LANCZOS))
    m = Image.fromarray((np.clip(M, 0, 1) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS); return Image.fromarray(np.clip(T, 0, 255).astype(np.uint8)), Image.merge('RGB', (m, m, m)), [int(round(q)) for q in skin]

if __name__ == '__main__':
    out = {q: [] for q in B.OUT}
    put(*calm(*mesh(body, (-.24, -.006, -.16), (.24, Yp(152), .19), .0048, 10000, 2), 3), 0, B.body_w, out)
    v, n, t = mesh(arm, (SH[0] - .1, WR[1] - .22, -.10), (WR[0] + .20, SH[1] + .09, .10), .0024, 7600, 3); v, n, t = calm(v, n, t, 2); m = np.where((v - WR) @ ad > -.004, 2, 1); v, n, t, m = B.split(v, n, t, m); put(v, n, t, m, B.arm_w, out, both=True)
    v, n, t = mesh(skull, (-.13, Yp(177), -.12), (.13, Yp(72), .15), .0036, 3200); g = (v - V([0, Yp(130), -.03])) / V([.088, .135, .125]) ** 2; g /= np.linalg.norm(g, axis=1, keepdims=True); k = (.85 * sm(.0, .045, v[:, 2]))[:, None]; n = n * (1 - k) + g * k; put(v, n / np.linalg.norm(n, axis=1, keepdims=True), t, 9, one('head'), out)
    head(out); r = B.pack(out); T, M, skin = atlas(); w = lambda im, q: (lambda b: (im.save(b, 'WEBP', quality=q, method=6), base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
    if os.environ.get('SEE'): T.save(os.environ['SEE'])
    D = {'px': PX, 'bones': [[n, p, [round(float(x), 4) for x in q]] for n, p, q in BONES], 'arm': B.A0, 'body': r, 'skin': skin, 'art': w(T, 86), 'mask': w(M, 80), 'cols': [2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 'iw': 2}
    s = '// tools/build_ref.py 가 만든 파일. 직접 고치지 말 것\nwindow.RMODEL=' + json.dumps(D, separators=(',', ':'))[:-1] + ',"data":"' + squeeze(B.blob, [r], D['cols'], 2) + '"};\n'; open(OUTFILE, 'w').write(s); print(r, len(s) // 1024, 'KB', skin)
