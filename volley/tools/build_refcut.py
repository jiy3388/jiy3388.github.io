"""심판 판정 그림(refcut.js)을 만든다. tools/art/ref/signals.png 에서 네 장면을 오려 4배로 키우고 바탕을 지운다.
쓰는 법: python3 build_refcut.py ../refcut.js <Real-ESRGAN 모델 폴더>"""
import sys, os, io, base64, json
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv.pop(1); sys.path.insert(0, HERE); import art_up as U
load = lambda n: np.asarray(Image.open(f'{HERE}/art/ref/{n}.png').convert('RGB')).astype(np.float32) / 255
A = load('signals')
BG = np.median(A[:10].reshape(-1, 3), 0)
# 이름: 왼쪽, 위, 오른쪽, 아래, 몸 가운데 x (그림의 픽셀)
CUT = {'blow': (368, 60, 622, 378, 497), 'side': (1002, 54, 1294, 300, 1215), 'inR': (2, 430, 246, 676, 166), 'out': (756, 430, 924, 676, 840), 'inL': (426, 430, 670, 676, 505)}
def clear(o, mid):                                         # 바탕색으로 이어진 곳을 지우고 가장자리는 부드럽게
    near = np.abs(o - BG).max(2) < .035; l, c = nd.label(near); z = nd.sum(near, l, range(1, c + 1)); at = nd.center_of_mass(near, l, range(1, c + 1)); rim = set(np.concatenate([l[0], l[:, 0], l[:, -1]])); m = np.isin(l, [i + 1 for i in range(c) if i + 1 in rim or z[i] > 260 and abs(at[i][1] / 4 - mid) > 40])   # 몸통 안쪽의 옅은 그늘은 바탕이 아니다
   
    a = np.clip(1 - nd.gaussian_filter(nd.binary_dilation(m, iterations=5).astype(np.float32), 1.2), 0, 1); j = nd.distance_transform_edt(m | nd.binary_dilation(m, iterations=6), return_distances=False, return_indices=True); return np.dstack([o[j[0], j[1]], a])
D = {}
for n, (x0, y0, x1, y1, cx) in CUT.items():
    c = np.ascontiguousarray(A[y0:y1, x0:x1]); o = U.up(U.FINE, c)
    o = clear(np.clip(o, 0, 1).astype(np.float32), cx - x0); q = 3 if n != 'blow' else 2.4; im = Image.fromarray((o * 255).astype(np.uint8), 'RGBA').resize((int(o.shape[1] * q / 4), int(o.shape[0] * q / 4)), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=88, method=6)
    D[n] = {'w': c.shape[1], 'h': c.shape[0], 'x': cx - x0, 'src': base64.b64encode(b.getvalue()).decode()}; im.save(f'{os.environ["SEE"]}/{n}.png') if os.environ.get('SEE') else 0; print(n, im.size, len(b.getvalue()) // 1024, 'KB')
open(OUT, 'w').write('// tools/build_refcut.py 가 만든 파일. 직접 고치지 말 것\nwindow.REFCUT=' + json.dumps(D, separators=(',', ':')) + ';\n')
