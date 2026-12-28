"""심판 판정 그림(refcut.js)을 만든다. tools/art/ref/signals.png 에서 네 장면을 오려 4배로 키우고 바탕을 지운다.
쓰는 법: python3 build_refcut.py ../refcut.js <Real-ESRGAN 모델 폴더>"""
import sys, os, io, base64, json
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv.pop(1); sys.path.insert(0, HERE); import art_up as U
load = lambda n: np.asarray(Image.open(f'{HERE}/art/ref/{n}.png').convert('RGB')).astype(np.float32) / 255
A, B = load('signals'), load('sheet')
BG = np.median(A[:10].reshape(-1, 3), 0)
# 이름: 왼쪽, 위, 오른쪽, 아래, 몸 가운데 x (그림의 픽셀)
CUT = {'blow': (312, 72, 596, 416, 455), 'side': (936, 66, 1200, 284, 1086), 'inR': (0, 482, 240, 700, 148), 'out': (690, 482, 870, 700, 779), 'inL': (390, 482, 626, 700, 476)}
def clear(o):                                         # 바탕색으로 이어진 곳을 지우고 가장자리는 부드럽게
    near = np.abs(o - BG).max(2) < .035; l, c = nd.label(near); z = nd.sum(near, l, range(1, c + 1)); m = np.isin(l, [i + 1 for i in range(c) if z[i] > 260])
    a = np.clip(1 - nd.gaussian_filter(nd.binary_dilation(m, iterations=5).astype(np.float32), 1.2), 0, 1); j = nd.distance_transform_edt(m | nd.binary_dilation(m, iterations=6), return_distances=False, return_indices=True); return np.dstack([o[j[0], j[1]], a])
def arm():                                            # 옆으로 뻗은 팔의 잘린 손은 원본 그림의 손으로 잇는다
    s = .62; x1 = 138; c = B[190:240, 12:x1]; w = int(round((x1 - 12) * s)); c = cv2.resize(c, (w, int(50 * s + .5)), interpolation=cv2.INTER_AREA); return c
def edge(c, x): r = np.where(np.abs(c[:, x] - BG).max(1) > .12)[0]; return r[0], r[-1]
D = {}
for n, (x0, y0, x1, y1, cx) in CUT.items():
    c = A[y0:y1, x0:x1]
    if n == 'side':
        h = arm(); h = np.where((h.min(2) > .93)[..., None], BG, h).astype(np.float32); a, b = edge(c, 2), edge(h, h.shape[1] - 3); print('팔 굵기', a, b); g = np.full((c.shape[0], h.shape[1], 3), BG, np.float32); t = int(round((a[0] + a[1] - b[0] - b[1]) / 2)); g[t:t + h.shape[0]] = h
        k = np.median(c[(a[0] + a[1]) // 2 - 2:(a[0] + a[1]) // 2 + 3, :20].reshape(-1, 3), 0) / np.median(h[(b[0] + b[1]) // 2 - 2:(b[0] + b[1]) // 2 + 3, -20:].reshape(-1, 3), 0); skin = np.abs(g - BG).max(2) > .06; g[skin] = np.clip(g[skin] * k, 0, 1); c = np.concatenate([g[:, :-1], c[:, 1:]], 1); x0 -= h.shape[1] - 2
    c = np.ascontiguousarray(c); o = U.up(U.FINE, c)
    if n != 'blow':                                   # 작은 호루라기는 모델이 무늬를 지어내서 부드럽게만 키운다
        g = cv2.GaussianBlur((nd.zoom((np.hypot((np.mgrid[0:c.shape[0], 0:c.shape[1]][1] - cx + x0) / 9, (np.mgrid[0:c.shape[0], 0:c.shape[1]][0] - 70) / 11) < 1).astype(np.float32), 4, order=1)), (0, 0), 4)[..., None]; o = o * (1 - g) + cv2.resize(c, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC) * g
    o = clear(np.clip(o, 0, 1).astype(np.float32)); q = 3 if n != 'blow' else 2.4; im = Image.fromarray((o * 255).astype(np.uint8), 'RGBA').resize((int(o.shape[1] * q / 4), int(o.shape[0] * q / 4)), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=88, method=6)
    D[n] = {'w': c.shape[1], 'h': c.shape[0], 'x': cx - x0, 'src': base64.b64encode(b.getvalue()).decode()}; im.save(f'{os.environ["SEE"]}/{n}.png') if os.environ.get('SEE') else 0; print(n, im.size, len(b.getvalue()) // 1024, 'KB')
open(OUT, 'w').write('// tools/build_refcut.py 가 만든 파일. 직접 고치지 말 것\nwindow.REFCUT=' + json.dumps(D, separators=(',', ':')) + ';\n')
