"""선수 그림(정면, 옆면, 뒷면)을 읽어 머리카락 모양과 텍스처를 만든다. build_player.py 가 불러 쓴다.
좌표는 모두 원래 그림(1344x756)의 픽셀이고, 확대 그림은 4배다."""
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as nd
K = 4; W, H = 1344, 756
FX, BX, ZX, GY, PX = 300.2, 1043.0, 677.0, 721.0, .00272   # 정면 가운데, 뒷면 가운데, 옆면의 z=0, 바닥, 한 픽셀의 길이(m)
box = lambda m, *r: [m.__setitem__((slice(int(y0 * K), int(y1 * K)), slice(int(x0 * K), int(x1 * K))), v) for x0, y0, x1, y1, v in r]
DARK = [118, 105, 178, 105]                              # 이보다 어두우면 머리카락
BROW = [[(293, 131, 271, 122.3), (307, 131, 330, 121.5)], [(291, 125.4, 271.5, 122.6), (308.5, 125.6, 330, 122.8)], [(293, 128.6, 270, 123.6), (306.5, 128.4, 329, 122.6)], [(290, 128.6, 272, 123.8), (308, 128.6, 327.5, 123)]]
def cap(X, Y, ax, ay, bx, by, r): k = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); return np.hypot(X - ax - k * (bx - ax), Y - ay - k * (by - ay)) < r
def eyes(X, Y, w=30.2): o = lambda s: (((X - (300.2 + s * 19.2)) / 14.6) ** 2 + ((Y - 135.2) / 9.6) ** 2 < 1) & (np.abs(X - 300.2) < w); return o(1) | o(-1)
def features(X, Y, i):                                # 머리카락으로 잘못 읽히는 눈썹, 눈, 코, 입, 반창고의 자리
    k = eyes(X, Y, 30.2 if i != 3 else 27.8) | (np.abs(X - 300) < 14) & (Y > 139) & (Y < 166.5)
    for b in BROW[i]: k |= cap(X, Y, *b, 2.6) & (np.abs(X - 300.2) < (29 if i != 3 else 27))
    if i == 0: k |= cap(X, Y, 276, 154, 282, 150.2, 5) & (X > 275)
    if i == 2: k |= cap(X, Y, 288, 146, 312, 146, 5.4)
    return k
# 눈썹·귀와 겹쳐 지워진 머리카락 끝을 그림 위에서 다시 짚은 자리. 앞은 (255,100), 옆은 (655,100) 에서 잰 0.1 픽셀 단위
TIPS_F = [[[(190,150),(250,150),(238,230),(232,292),(222,240)], [(300,90),(370,150),(386,235),(378,303),(345,240),(320,190)], [(470,335),(492,300),(498,375)], [(590,100),(660,140),(652,240),(645,288),(632,220)], [(700,195),(740,195),(740,245),(770,300)], [(205,150),(155,190),(155,260),(175,225),(200,180)]],
          [[(195,100),(250,130),(228,215),(219,292),(207,210)], [(200,140),(155,190),(155,260),(185,190)], [(300,60),(365,140),(378,225),(402,304),(350,225)], [(378,190),(415,240),(440,292),(405,250)], [(465,280),(505,250),(508,308)], [(508,150),(524,200),(533,308),(520,260)], [(515,140),(583,100),(583,225),(570,288),(555,235)], [(690,190),(735,190),(735,262),(765,300)]],
          [[(140,180),(750,180),(748,230),(650,203),(560,186),(430,180),(320,192),(145,232)], [(310,150),(335,185),(328,220),(318,190)]], []]
TIPS_S = [[[(485,170),(515,205),(490,235),(468,246),(482,215)], [(470,180),(400,220),(395,280),(382,320),(420,265),(455,215)], [(600,220),(690,250),(670,310),(640,378),(628,345),(607,390),(612,310)], [(715,190),(738,190),(738,225),(721,278)], [(340,735),(378,735),(388,812),(355,775)], [(245,640),(262,620),(265,697)], [(95,640),(125,640),(152,692),(110,665)]],
          [[(460,110),(500,200),(480,238),(462,250),(475,205)], [(455,205),(398,222),(395,280),(382,320),(415,275),(440,235)], [(575,170),(620,250),(690,250),(650,295),(612,322),(600,260),(590,270),(574,300),(584,235)], [(690,250),(715,250),(702,285),(684,300)], [(360,500),(385,520),(400,598),(372,560)], [(255,700),(280,690),(293,768)], [(130,700),(155,740),(182,770)], [(375,790),(392,790),(401,830)]],
          [[(45,310),(95,300),(70,350),(72,400),(130,505),(45,540)], [(140,295),(230,310),(230,445),(205,410),(190,350),(170,310)], [(65,525),(130,505),(120,590),(145,685),(105,640),(80,610),(65,700)], [(690,130),(738,170),(718,212)], [(335,410),(380,430),(392,456)], [(350,500),(368,540),(320,500)]],
          [[(320,785),(355,775),(384,862),(345,825)], [(250,700),(268,690),(276,762)], [(335,480),(362,430),(345,540)]]]
def tips(L, x0, y0):
    im = Image.new('L', (W * K, H * K)); d = ImageDraw.Draw(im)
    for p in L: d.polygon([((x0 + x / 10) * K, (y0 + y / 10) * K) for x, y in p], fill=1)
    return np.asarray(im) > 0
def unpin(img):                                       # 세터의 머리핀은 그림에서 지우고 입체로 따로 꽂는다
    a = np.asarray(img.convert('RGB')).copy()
    for x0, y0, x1, y1 in [(316, 103, 340, 125), (682, 102, 706, 125)]:
        s = (slice(y0 * K, y1 * K), slice(x0 * K, x1 * K)); q = a[s].astype(float); m = (q @ [.3, .59, .11] > 105) & (q.max(2) - q.min(2) < 26); m = nd.binary_dilation(nd.binary_opening(m, iterations=1), iterations=8); full = np.zeros(a.shape[:2], np.uint8); full[s] = m; a = cv2.inpaint(a, full, 7, cv2.INPAINT_TELEA)
    return Image.fromarray(a)
class Art:
    def __init__(s, img, i):
        s.a = a = np.asarray(img.convert('RGB')).astype(np.float32); s.i = i; lum = a @ [.3, .59, .11]; s.lum = lum
        ink = a.min(2) < 222; s.sil = sil = nd.binary_fill_holes(ink); dark = lum < DARK[i]
        op = lambda m, r: nd.binary_dilation(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)) > 0, iterations=4) & m
        Y, X = np.mgrid[0:H * K, 0:W * K] / K; s.X, s.Y = X, Y
        def pick(x0, x1, y1): return dark & (X > x0) & (X < x1) & (Y < y1) & sil
        f, d, b = pick(228, 372, 186), pick(585, 745, 285), pick(970, 1116, 186)
        if i == 2: f &= (a[..., 2] / (a[..., 0] + 1) < .60) | (lum < 100); d &= (a[..., 2] / (a[..., 0] + 1) < .60) | (lum < 100)
        q = f & ~features(X, Y, i) & ~((i == 2) & (np.abs(X - 300) < 17) & (Y > 150)); up = cv2.morphologyEx(q.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((29, 3), np.uint8)) > 0; f = q | up & f & (np.abs(X - 300.2) > 21) & (Y < 130); near = (np.abs(X - 300) < 31) & (Y > 116) & (Y < 146); f &= ~near | (cv2.morphologyEx(f.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) > 0)   # 눈썹 옆에 남은 가는 조각
        grey = (a.max(2) - a.min(2) < 34) & (lum > 120) & sil
        if i == 2: f |= grey & (Y > 92) & (Y < 126) & (X > 245) & (X < 355) & ~((Y > 118.6) & (X > 266) & (X < 334)); d |= grey & (Y > 95) & (Y < 137) & (X > 600) & (X < 727); b |= grey & (Y > 108) & (Y < 140) & (X > 970) & (X < 1116)
        # 옆얼굴의 눈과 코는 머리카락이 아니다. 옷깃과 몸도 뺀다
        d &= ~((((X - 705) / 10.5) ** 2 + ((Y - 134.5) / 9) ** 2 < 1) | cap(X, Y, 698, 125.5, 714, 127.5, 2.8))
        box(d, (697, 144, 716, 172, 0), (716, 131, 745, 172, 0), (640, 183, 745, 285, 0)); d &= ~((Y > 170) & (X > 634) & (X < 690) & (lum > 60) & (i != 3))
        if i != 3: d &= Y < 186
        for m in (f, b): m &= ~((Y > 183))
        close = lambda m: nd.binary_fill_holes(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0) if False else cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)) > 0
        def big(m, n=900): l, c = nd.label(m); z = nd.sum(m, l, range(1, c + 1)); return np.isin(l, [q + 1 for q in range(c) if z[q] > n])
        def nohole(m, n=700): l, c = nd.label(~m); z = nd.sum(~m, l, range(1, c + 1)); return m | np.isin(l, [q + 1 for q in range(c) if z[q] < n])
        s.f, s.d, s.b = [nohole(big(op(close(m), 3))) for m in (f, d, b)]
        s.f |= tips(TIPS_F[i], 255, 100)
        if i == 1: s.b = nohole(cv2.morphologyEx(s.b.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))) > 0, 9000) & sil   # 가장자리의 윤기를 구멍으로 읽지 않게
        # 뒤로 묶은 부분
        t = np.zeros_like(d)
        if i in (0, 3):
            (x0, y0), (x1, y1) = ((649, 72), (631, 94)) if i == 0 else ((651, 75), (633, 96)); lim = np.interp(Y[:, 0], [y0, y1, y1 + 14], [x0, x1, x1 - 5])[:, None]; t = s.d & (X < lim)
        s.tail = t; s.d = s.d & ~t
        s.d &= Y < 184
        if i == 2: box(s.d, (660, 132, 677, 153, 0), (662, 153, 745, 184, 0))
        s.d = nohole(s.d | tips(TIPS_S[i], 655, 100) & sil, 260)
        s.f0, s.d0 = s.f.copy(), s.d.copy()           # 자르기 전 모양: 머리 덩어리의 크기와 얼굴을 닦을 자리는 이것으로 잰다
        u = np.abs(X - FX)                            # 귀 앞으로 내려온 머리는 입체 가닥이 맡는다. 덩어리는 가닥 밑에서 둥글게 끝난다
        yf, yd = (119 + (u - 24) * .4, 121 + (703 - X) * .182) if i == 2 else (117.5, 117) if i == 3 else (117 + np.abs(u - 35) * .5, 117 + np.abs(X - 690) * .35)
        s.f &= ~((Y > yf) & (u > (18 if i == 3 else 26)) & (u < 41)) & ~((Y > 144) & (u < 27)); s.d &= ~((Y > yd) & (X > (687 - np.clip(Y - 120, 0, 10) * .5 if i == 3 else (706 if i == 2 else 699) - np.maximum(Y - 118, 0) * .2)) & (X < (735 if i == 3 else 703)))
        if i == 3: s.f &= ~((Y > 150) & (np.abs(X - FX) > 24)); s.d &= ~((Y > 137) & (X > 676)); s.b &= ~((Y > 150) & (np.abs(X - BX) > 27))   # 긴 옆머리는 따로 뜬 가닥이 맡는다
    def sd(s, m, blur=2.2):                              # 그림 속 모양까지의 거리(m)
        d = nd.distance_transform_edt(~m) - nd.distance_transform_edt(m); return nd.gaussian_filter(d, blur) / K * PX

# ---- 텍스처 ---- 2048 한 장: 왼쪽에 정면·옆면·뒷면(3배), 오른쪽에 팔과 표정 여섯 칸
CROP = dict(f=(225, 45, 0, 0), s=(585, 45, 459, 0), b=(968, 45, 939, 0)); CW = dict(f=(150, 680), s=(160, 680), b=(150, 680)); Z = 3
FACE0, FACEW, CELL = (256.2, 96.0), 88.0, 320; ARM0 = (20, 190, 1395, 1000); INK = (52, 26, 20)
# 등번호를 떼어 둔 자리: 그림의 x, y, 폭, 높이, 텍스처의 u, v
NUMF, NUMB, NUMC, NUMS, TAILB = (278, 226, 46, 74, 1412, 1212), (1018, 220, 50, 78, 1582, 1212), (314, 212, 28, 32, 1764, 1212), (338, 389, 24, 36, 1764, 1340), (1025, 45, 36, 250, 1920, 1212)
def spread(a, ok):                                    # 빈 곳을 가장 가까운 색으로 채워 가장자리에 흰 테가 생기지 않게
    j = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); return a[j[0], j[1]]
def curve(P, n=40):
    P = np.array(P, float); t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 3 * P[0] + 3 * (1 - t) ** 2 * t * P[1] + 3 * (1 - t) * t * t * P[2] + t ** 3 * P[3]
def faces(A):                                         # 원래 얼굴에서 눈과 입만 바꿔 표정을 만든다
    i, a = A.i, A.a; q = 4; x0, y0 = int(FACE0[0] * K), int(FACE0[1] * K); n = int(FACEW * K); c = a[y0:y0 + n, x0:x0 + n].copy(); X, Y = np.mgrid[0:n, 0:n][::-1] / K; X = X + FACE0[0]; Y = Y + FACE0[1]
    hair = nd.binary_dilation(A.f0[y0:y0 + n, x0:x0 + n], iterations=3); out = ~A.sil[y0:y0 + n, x0:x0 + n]; ref = np.median(c[(np.abs(X - 300) < 9) & (Y > 148) & (Y < 156)], 0); lum = c @ [.3, .59, .11]
    jaw = np.interp(Y, [96, 140, 150, 158, 166, 172, 177], [33, 32.5, 31, 27.5, 20.5, 12, 3]); bad = hair | out | (np.abs(X - 300.2) > jaw - 1.8 - 2.2 * (Y > 160)) | (Y > 174.5)
    keep = features(X, Y, i)
    odd = nd.binary_dilation((np.abs(c - ref).max(2) > 40) & ~keep, iterations=3) & ~keep; bad = hair | (out | (np.abs(X - 300.2) > jaw - 1.8 - 2.2 * (Y > 160)) | (Y > 171.5) | odd) & ~keep
    def smooth(c, bad, s=14):                         # 머리카락에 가린 이마와 볼은 둘레 살색으로 메운다
        skin = ~bad & (np.abs(c - ref).max(2) < 34); w = nd.gaussian_filter(skin.astype(float), s) + 1e-3; g = np.stack([(nd.gaussian_filter(c[..., k] * skin, s) + ref[k] * 1e-3) / w for k in range(3)], 2); m = np.clip(nd.gaussian_filter(bad.astype(float), 1.2) * 1.0, 0, 1)[..., None]; m = np.where(bad[..., None], 1, m); return c * (1 - m) + g * m
    c = smooth(c, bad); shade = nd.gaussian_filter((A.f0[y0:y0 + n, x0:x0 + n]).astype(float), 3); shade = np.clip(np.roll(shade, 11, 0) * 1.3, 0, 1) * np.clip((130 - Y) / 6, 0, 1); c = c * (1 - shade[..., None] * np.array([.05, .13, .16]))
    eye = lambda s: (((X - (300.2 + s * 19.4)) / 13.6) ** 2 + ((Y - 135.4) / 10.6) ** 2 < 1) & (Y > (127.3 if i != 3 else 127.8)); lips = ((X - 300.2) / 13) ** 2 + ((Y - 162.5) / 6) ** 2 < 1
    noeye, nolip = smooth(c, eye(1) | eye(-1), 9), smooth(c, lips, 9); both = smooth(noeye, lips, 9); cells = []
    for k in range(6):                                # 평소, 깜빡, 이 악묾, 기쁨, 슬픔, 웃음
        b = [c, noeye, nolip, both, nolip, nolip][k]; im = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).resize((n * q, n * q), Image.LANCZOS); d = ImageDraw.Draw(im); P = lambda L: [((x - FACE0[0]) * K * q, (y - FACE0[1]) * K * q) for x, y in L]
        def stroke(pts, w, col=INK):
            m = len(pts)
            for j, (x, y) in enumerate(P(pts)): r = w * K * q / 2 * (.35 + .65 * np.sin(np.pi * min(1, (j + .5) / m)) ** .6); d.ellipse([x - r, y - r, x + r, y + r], fill=col)
        for s in (-1, 1):
            if i == 0:                                # 머리카락에 가려 끊긴 눈썹을 한 줄로 잇는다
                p = curve([(300.2 + s * 9, 129.4), (300.2 + s * 14, 126), (300.2 + s * 20, 123.6), (300.2 + s * 27, 122.2)], 120)
                for j, (x, y) in enumerate(P(p)): r = K * q * (1.35 - .95 * j / 119); d.ellipse([x - r, y - r, x + r, y + r], fill=(58, 34, 26))
            if k == 1: stroke(curve([(300.2 + s * 9, 137), (300.2 + s * 14, 141.5), (300.2 + s * 25, 141.5), (300.2 + s * 31, 134.5)], 160), 1.7)
            if k == 3: stroke(curve([(300.2 + s * 9, 139), (300.2 + s * 14, 127.5), (300.2 + s * 26, 127.5), (300.2 + s * 31, 138)], 160), 1.9)
        def mouth(top, bot, tongue=0, teeth=1.6):
            L = [*curve(top), *curve(bot)[::-1]]; d.polygon(P(L), fill=(128, 40, 44))
            if tongue: x, y, rx, ry = tongue; e = Image.new('L', im.size); ImageDraw.Draw(e).polygon(P(L), fill=255); t = Image.new('L', im.size); (u, v), (w, z) = P([(x - rx, y - ry), (x + rx, y + ry)]); ImageDraw.Draw(t).ellipse([u, v, w, z], fill=255); im.paste((232, 122, 116), mask=Image.fromarray(np.minimum(np.asarray(e), np.asarray(t))))
            if teeth: T = curve(top); d.polygon(P([*T, *[(x, y + teeth * np.sin(np.pi * np.clip(j / 39, .08, .92))) for j, (x, y) in enumerate(T)][::-1]]), fill=(255, 250, 246))
            stroke(curve(top, 120), 1.0); stroke(curve(bot, 120), 1.0)
        X0 = 300.2
        if k == 2: mouth([(X0 - 6, 161), (X0 - 3, 158.6), (X0 + 3, 158.6), (X0 + 6, 161)], [(X0 - 6, 161), (X0 - 4.6, 167.6), (X0 + 4.6, 167.6), (X0 + 6, 161)], (X0, 167.4, 3.4, 2.4))
        if k == 3: mouth([(X0 - 9.5, 157.4), (X0 - 4, 159.8), (X0 + 4, 159.8), (X0 + 9.5, 157.4)], [(X0 - 9.5, 157.4), (X0 - 6.5, 170.4), (X0 + 6.5, 170.4), (X0 + 9.5, 157.4)], (X0, 169, 5, 3.6))
        if k == 4: stroke(curve([(X0 - 5.5, 163.6), (X0 - 2, 160.4), (X0 + 2, 160.4), (X0 + 5.5, 163.6)], 120), 1.1, (112, 52, 42))
        if k == 5: mouth([(X0 - 7.6, 158.8), (X0 - 3, 160.8), (X0 + 3, 160.8), (X0 + 7.6, 158.8)], [(X0 - 7.6, 158.8), (X0 - 4.6, 166), (X0 + 4.6, 166), (X0 + 7.6, 158.8)], (X0, 166, 3.6, 2.2), 1.3)
        cells.append(im.resize((CELL, CELL), Image.LANCZOS))
    return cells, ref
def atlas(A):
    i, a = A.i, A.a.copy(); X, Y = A.X, A.Y
    # 등번호는 지우고 게임이 다시 쓴다 (번호를 바꿀 수 있게)
    small = cv2.resize(a, (W * 2, H * 2), interpolation=cv2.INTER_AREA).astype(np.uint8)
    for x0, y0, x1, y1 in [(282, 230, 320, 296), (318, 216, 338, 240), (340, 393, 360.5, 421), (1022, 224, 1064, 294)]:
        s = (slice(int(y0 * 2), int(y1 * 2)), slice(int(x0 * 2), int(x1 * 2))); q = small[s].astype(float); m = np.ones(q.shape[:2], bool)
        base = np.array([238, 104, 40.]) if i == 2 else np.array([40, 54, 98.]); u = q / (q.sum(2, keepdims=True) + 1); m = (np.abs(u - base / base.sum()).sum(2) > (.16 if i == 2 else .13)) | (q.sum(2) > (420 if i != 2 else 520)) | (q.sum(2) < 60)
        m = nd.binary_dilation(m, iterations=4); full = np.zeros(small.shape[:2], np.uint8); full[s] = m; small = cv2.inpaint(small, full, 5, cv2.INPAINT_TELEA)
    whole = a.copy()
    if i == 3: g = np.linspace(0, 1, 50 * K)[None, :, None]; s = slice(170 * K, 300 * K); q = nd.gaussian_filter1d(small.astype(np.float32), 2, axis=0); at = lambda x: cv2.resize(q[340:600, int(x * 2):int(x * 2) + 1], (1, 130 * K)).reshape(-1, 1, 3); band = at(1017) * (1 - g) + at(1068) * g; yy = np.arange(170 * K, 300 * K)[:, None] / K; hx = np.abs(np.linspace(-25, 25, 50 * K))[None]; cy = 183.6 + (hx / 25) ** 2 * 1.0; m1 = (yy < cy)[..., None]; m2 = ((yy >= cy) & (yy < cy + 5.4))[..., None]; band = np.where(m1, np.array([236, 190, 160.]), np.where(m2, np.array([46, 140, 148.]), band)); band = np.where((np.abs(yy - cy - 5.6) < .45)[..., None], np.array([24, 30, 52.]), band); a[s, 1018 * K:1068 * K] = band; small[340:600, 2036:2136] = cv2.resize(band, (100, 260))   # 땋은 머리에 가린 등판은 양옆 색으로 잇는다
    fixed = cv2.resize(small, (W * K, H * K), interpolation=cv2.INTER_CUBIC).astype(np.float32); near = np.zeros(a.shape[:2], bool)
    for x0, y0, x1, y1 in [(280, 228, 322, 298), (316, 214, 340, 242), (338, 391, 361, 423), (1020, 222, 1066, 296)]: near[int(y0 * K):int(y1 * K), int(x0 * K):int(x1 * K)] = 1
    w = nd.gaussian_filter(near.astype(np.float32), 5)[..., None]; a = a * (1 - w) + fixed * w
    e0, e1 = 156 * K, 188 * K; g = np.linspace(0, 1, e1 - e0)[None, :, None]; s = slice(198 * K, 228 * K); a[s, e0:e1] = a[s, e0 - 6:e0].mean(1, keepdims=True) * (1 - g) + a[s, e1:e1 + 6].mean(1, keepdims=True) * g   # 팔꿈치 접힌 표시는 지운다
    # 신발은 상표 없는 빗금 두 줄로
    shoe = (Y > 676) & (Y < 712) & (X > 655) & (X < 722); d = np.asarray(Image.fromarray(a[2700:2860, 2600:2900].astype(np.uint8))); m = np.zeros(a.shape[:2], np.uint8); lum = a @ [.3, .59, .11]; sat = a.max(2) - a.min(2)
    poly = Image.new('L', (W * K, H * K)); ImageDraw.Draw(poly).polygon([(x * K, y * K) for x, y in [(658, 686), (680, 680), (700, 690), (716, 699), (716, 708), (660, 708)]], fill=1); shoe = np.asarray(poly) > 0; ys, xs = slice(670 * K, 716 * K), slice(645 * K, 730 * K)
    pale = shoe & (lum > 205); white = np.median(a[pale], 0); a[shoe] = white * (1 - .10 * np.clip((Y[shoe] - 696) / 12, 0, 1))[:, None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im); col = [(176, 42, 56), (46, 84, 150), (222, 104, 34), (36, 142, 140)][i]
    for x in (672, 684): dr.polygon([(q * K, r * K) for q, r in [(x, 688), (x + 5, 689), (x + 13, 706), (x + 8, 706)]], fill=col)
    a = np.asarray(im).astype(np.float32); fb = (Y > 687) & (Y < 710) & ((X < 420) | (X > 930)); tan = (a[..., 0] > a[..., 2] + 45) & (a[..., 1] > a[..., 2] + 25); mark = fb & A.sil & ~tan & (a.max(2) - a.min(2) > 26); mark = nd.binary_dilation(nd.binary_opening(mark, iterations=2), iterations=5) & fb & ~tan; soft = nd.gaussian_filter(mark.astype(np.float32), 1.5)[..., None]; a = a * (1 - soft) + np.array([226, 228, 234], np.float32) * soft   # 앞뒤에 남은 신발 무늬도 지운다
    core = nd.distance_transform_edt(A.sil) > 1.9 * K; core &= Y < 719.5; body = spread(a, core)
    def coat(m):                                      # 머리카락 바깥은 가장 가까운 색으로, 멀면 고른 머리색으로
        a, lum0, m = A_[:300 * K], L_[:300 * K], m[:300 * K]; paper = nd.binary_dilation((a.min(2) > 150) & (a.max(2) - a.min(2) < 26) & ((Y[:300 * K] > 139) | (Y[:300 * K] < 82) & (i == 0)) | (lum0 > 165) & (i != 2) | (a[..., 0] - a[..., 2] > (95, 35, 40, 35)[i]) & (lum0 > (100, 110, 195, 110)[i]), iterations=5); e = nd.binary_erosion(m, iterations=3) & ~paper;   # 가닥 사이로 비친 흰 종이는 빼고
        far = np.clip((nd.distance_transform_edt(~e) / K - 1.5) / 2, 0, 1)[..., None]; h = np.median(a[e & (lum0 > 25)], 0) * .92; return np.vstack([(spread(a, e) * (1 - far) + h * far).astype(np.float32), body[300 * K:]])
    A_, L_ = a, a @ np.array([.3, .59, .11], np.float32); hair = {k: coat(m) for k, m in (('f', A.f), ('s', A.d0 | A.tail), ('b', A.b))}; T = np.full((2048, 2048, 3), 255, np.float32); cells, skin = faces(A)
    for k, (x, y, u, v) in CROP.items():
        w, h = CW[k]; s = (slice(y * K, (y + h) * K), slice(x * K, (x + w) * K)); b = body[s].copy(); e = hair[k][s]; yy, xx = Y[s], X[s]
        neck = {'f': (np.abs(xx - 300.2) < 16.5) & (yy > 172), 's': ((xx - 669) / 8) ** 2 + ((yy - 141) / 13.5) ** 2 < 1, 'b': (np.abs(xx - 1043) < 17) & (yy > 176)}[k]; own = nd.binary_dilation({'f': A.f, 's': A.d0, 'b': A.b}[k], iterations=2)[s]; use = ((yy < 185) & (~neck | own & (k != 's'))) | (A.tail[s] if k == 's' else False) | ((k == 's') & (xx < 634) & (yy < 292)); b = np.where(use[..., None], e, b)
        T[v:v + h * Z, u:u + w * Z] = np.asarray(Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).resize((w * Z, h * Z), Image.LANCZOS))
    x, y, u, v = ARM0; b = body[y * K:(y + 60) * K, x * K:(x + 217) * K]; T[v:v + 180, u:u + 651] = np.asarray(Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).resize((651, 180), Image.LANCZOS))
    for k, c in enumerate(cells): T[k // 2 * 330:k // 2 * 330 + CELL, 1395 + k % 2 * 326:1395 + k % 2 * 326 + CELL] = np.asarray(c)
    def put(k, x, y, w, h, u, v): x, y, w, h, u, v = x - 4, y - (4 if k != 't' else 0), w + 8, h + 8, u - 12, v - (12 if k != 't' else 0); b = whole[y * K:(y + h) * K, x * K:(x + w) * K]; T[v:v + h * Z, u:u + w * Z] = np.asarray(Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).resize((w * Z, h * Z), Image.LANCZOS))
    put('f', *NUMF); put('b', *NUMB); put('c', *NUMC); put('s', *NUMS); put('t', *TAILB)
    if i == 3:                                        # 땋은 머리에 가린 등번호는 앞 번호를 옮겨 쓴다
        n = T[NUMF[5]:NUMF[5] + NUMF[3] * Z, NUMF[4]:NUMF[4] + NUMF[2] * Z].copy(); m = np.clip((n @ [.3, .59, .11] - 78) / 50, 0, 1)[..., None]; h, w = n.shape[:2]; u0 = 939 + int((1043 - 968) * Z - w / 2); v0 = (226 - 45) * Z
        bg = T[v0:v0 + h, u0:u0 + w]; bg = bg * (1 - m) + n * m; o = NUMB; T[o[5]:o[5] + o[3] * Z, o[4]:o[4] + o[2] * Z] = T[(o[1] - 45) * Z:(o[1] - 45 + o[3]) * Z, 939 + (o[0] - 968) * Z:939 + (o[0] - 968 + o[2]) * Z]; y1 = o[5] + (226 - o[1]) * Z; h2 = min(h, o[5] + o[3] * Z - y1); x1 = o[4] + int((1043 - o[0]) * Z - w / 2); T[y1:y1 + h2, x1:x1 + w] = bg[:h2]
    lum = T @ [.3, .59, .11]; r_, g_, b_ = [T[..., k] for k in range(3)]; sat = T.max(2) - T.min(2); yy = np.mgrid[0:2048, 0:2048][0] / Z + 45; area = (np.mgrid[0:2048, 0:2048][1] < 1389) & (yy > 185.5) & (yy < 425)
    skin = (r_ > b_ + 25) & ((r_ - g_) / (r_ + 1) < .5) & ((r_ - b_) / (r_ + 1) < .62) & (lum > 84); cloth = area & ~skin; white = np.clip((lum - 120) / 60, 0, 1) * np.clip((70 - sat) / 30, 0, 1)
    if i == 2: trim = np.clip((b_ - r_ + 25) / 30, 0, 1) * (1 - white)
    else: trim = [np.clip((r_ - b_ - 5) / 30, 0, 1) * (1 - white), white, None, np.clip((g_ - .62 * b_ - 12) / 22, 0, 1) * (g_ > r_ * 1.6) * (1 - white)][i]
    if i == 1: white = white * 0
    cloth = nd.binary_opening(cloth, iterations=2); M = np.stack([trim * 255, white * 255, cloth * 255.], 2); M[~area] = 0
    for k, m in (('f', A.f), ('s', A.d | A.tail), ('b', A.b)):   # 빨강·초록·파랑 모두에 머리카락 외곽선까지의 거리: 0.5 가 가장자리, 밖은 0, 안은 1
        x, y, u, v = CROP[k]; w, h = CW[k][0], 140; q = nd.gaussian_filter(nd.distance_transform_edt(m) - nd.distance_transform_edt(~m), 1.6)[y * K:(y + h) * K, x * K:(x + w) * K] / K; q = q - 7 * np.clip((np.arange(y, y + h, 1 / K) - 179) / 6, 0, 1)[:, None] ** 2; q = cv2.resize(q.astype(np.float32), (w * Z, h * Z), interpolation=cv2.INTER_AREA); M[v:v + h * Z, u:u + w * Z] = (np.clip(.5 + q / 16, 0, 1) * 255)[..., None]
    T[:] = np.clip(T, 0, 255); MASK = Image.fromarray(M.astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)
    sk = [int(round(q)) for q in np.median(a[(Y > 440) & (Y < 480) & (X > 250) & (X < 280)], 0)]; return Image.fromarray(np.clip(T, 0, 255).astype(np.uint8)), MASK, sk
