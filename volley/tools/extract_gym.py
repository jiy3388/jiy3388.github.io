"""「영등포여고 3D」 3층 데이터(f2.js)에서 체육관만 잘라 volley/gym.js 를 만든다.
쓰는 법: python3 extract_gym.py f2.js ../gym.js
코트 기준 좌표로 돌려 담는다: 원점 = 코트 한가운데 바닥, z = 코트 긴 방향, y = 위."""
import sys, json, re, base64, gzip, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pack import pack as squeeze
SRC, OUT = sys.argv[1:3]
FLOOR = 2 * 3.41 + .25
t = open(SRC).read()
I, _ = json.JSONDecoder().raw_decode(t[t.index('I:') + 2:])
geo = gzip.decompress(base64.b64decode(re.search(r"GEO:'([^']+)", t)[1]))
lm = Image.open(io.BytesIO(base64.b64decode(re.search(r"LM:'data:image/\w+;base64,([^']+)", t)[1]))).convert('RGB')

def read(name):
    q = next(x for x in I['g'] if x['name'] == name)
    a = np.frombuffer(geo, np.int16, q['nv'] * 10, q['off']).reshape(-1, 10)
    b = np.frombuffer(geo, np.uint8, q['nv'] * 20, q['off']).reshape(-1, 20)
    ix = np.frombuffer(geo, np.uint32, q['ni'], q['off'] + q['nv'] * 20).reshape(-1, 3)
    return a[:, :3] * q['s'], a[:, 3], b[:, 8:11].view(np.int8), b[:, 12:15], a[:, 8:10].view(np.uint16), ix

P, K, N, C, UV, IX = read('near')
# 파란 농구 라인으로 코트 한가운데와 방향을 찾는다
near = np.hypot(P[:, 0] - 16.6, P[:, 2] + 15.6) < 17
blue = near & (abs(P[:, 1] - FLOOR) < .06) & (C[:, 2].astype(int) > C[:, 0].astype(int) + 60) & (C[:, 2].astype(int) > C[:, 1].astype(int) + 40)
B = P[blue][:, [0, 2]]
best = min((np.ptp(B @ [np.cos(a), np.sin(a)]) * np.ptp(B @ [-np.sin(a), np.cos(a)]), a) for a in np.radians(np.arange(0, 90, .25)))[1]
ax = [np.array([np.cos(best), np.sin(best)]), np.array([-np.sin(best), np.cos(best)])]
ax.sort(key=lambda v: np.ptp(B @ v)); short, long_ = ax
mid = lambda v: ((B @ v).max() + (B @ v).min()) / 2
cen = short * mid(short) + long_ * mid(long_)
if long_[1] < 0: long_ = -long_                      # +z 는 정문 반대쪽 끝
short = np.array([long_[1], -long_[0]])               # 오른손 좌표계
print('코트', B.shape, '중심', cen, '긴쪽', np.ptp(B @ long_), '짧은쪽', np.ptp(B @ short))
M = np.array([[short[0], 0, short[1]], [0, 1, 0], [long_[0], 0, long_[1]]])
c3 = np.array([cen[0], FLOOR, cen[1]])

def cut(name):
    P, K, N, C, UV, IX = read(name)
    p = (P - c3) @ M.T
    tri = p[IX]; m = tri.mean(1)
    r = np.hypot((m[:, 0]) / 18.5, m[:, 2] / 23)   # 체육관은 긴 타원
    keep = (r < 1) & (m[:, 1] > -.12) & (tri[:, :, 1].min(1) > -1.2) & (np.hypot(tri[:, :, 0], tri[:, :, 2]).max(1) < 27)
    f = IX[keep]; u, inv = np.unique(f, return_inverse=True)
    return p[u], K[u], (N[u] / 127.0) @ M.T, C[u], UV[u], inv.reshape(-1, 3)

groups, blob, uvs = [], b'', []
for name in ('near', 'glass'):
    p, k, n, c, uv, f = cut(name)
    v = np.zeros(len(p), dtype=[('p', '<i2', 3), ('k', '<i2'), ('n', 'i1', 3), ('_', 'i1'), ('c', 'u1', 4), ('u', '<u2', 2)])
    v['p'] = np.round(p / .001).clip(-32767, 32767); v['k'] = k % 32
    v['n'] = np.round(n * 127).clip(-127, 127); v['c'][:, :3] = c; v['u'] = uv
    groups.append({'name': name, 'nv': len(p), 'ni': f.size, 'off': len(blob)})
    blob += v.tobytes() + f.astype('<u4').tobytes()
    if name == 'near': uvs = uv[f] / 65535 * lm.width
    print(name, len(p), len(f), p.min(0).round(2), p.max(0).round(2))
# 쓰지 않는 빛 그림 자리는 지워서 용량을 줄인다
mask = Image.new('L', lm.size); d = ImageDraw.Draw(mask)
for q in uvs: d.polygon([tuple(x) for x in q], fill=255, outline=255)
mask = mask.filter(ImageFilter.MaxFilter(7))
im = Image.composite(lm, Image.new('RGB', lm.size), mask)
o = io.BytesIO(); im.save(o, 'WEBP', quality=82, method=6)
C = [2] * 4 + [1] * 8 + [2] * 2; z = squeeze(blob, groups, C, 4)
open(OUT, 'w').write('// tools/extract_gym.py 가 만든 파일. 직접 고치지 말 것\nwindow.GYM=' + json.dumps({'M': I['M'], 's': .001, 'g': groups, 'cols': C, 'iw': 4}, separators=(',', ':'))[:-1]
    + ',"geo":"' + z + '","lm":"data:image/webp;base64,' + base64.b64encode(o.getvalue()).decode() + '"};\n')
print('기하', len(z) // 1024, 'KB, 빛', len(o.getvalue()) // 1024, 'KB')
