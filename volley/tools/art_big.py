"""선수마다 따로 받은 큰 원본(tools/art/ace, setter, libero, middle 의 front, side, back)을 작은 시트 player0~3.png 의 자리에 정확히 맞춰 art/up0~3.png 를 만든다.
쓰는 법: python3 art_big.py <선수 0~3> [Real-ESRGAN 모델 폴더]   (art_up.py 다음에 돌린다. 원본이 작으면 모델로 먼저 4배 키운다)"""
import os, sys, numpy as np, cv2
MODEL = sys.argv[2] if len(sys.argv) > 2 else ''; D = os.path.dirname(os.path.abspath(__file__)) + '/art/'; K = 4; I = int(sys.argv[1]); WHO = ['ace', 'setter', 'libero', 'middle'][I]
sys.argv[1:] = [MODEL]   # art_up 이 읽는다
load = lambda p: cv2.imread(D + p).astype(np.float32)
up = load(f'up{I}.png'); H, W = up.shape[:2]; out = np.full_like(up, 255)
def ink(q): m = q.min(2) < 200; ys = np.where(m.sum(1) > 6)[0]; xs = np.where(m.sum(0) > 6)[0]; return xs[0], xs[-1], ys[0], ys[-1]
def bigger(a):                                        # 머리는 고품질, 몸은 빠른 모델
    import art_up as U
    x0, x1, y0, y1 = ink(a); x0, y0, x1, y1 = max(x0 - 12, 0), max(y0 - 12, 0), min(x1 + 12, a.shape[1]), min(y1 + 12, a.shape[0]); c = a[y0:y1, x0:x1, ::-1] / 255; o = U.up(U.FAST, c); n = int((y1 - y0) * .22); w = c[:n].min(2) < .8; h = np.where(w[:int(n * .7)].any(0))[0]; o[:n * 4, max(h[0] - 8, 0) * 4:(h[-1] + 8) * 4] = U.up(U.FINE, c[:n, max(h[0] - 8, 0):h[-1] + 8])
    return np.ascontiguousarray(o[..., ::-1] * 255)
for name, x0, x1 in (('front', 0, 560), ('side', 560, 800), ('back', 800, 1344)):
    a = load(f'{WHO}/{name}.webp'); a = bigger(a) if a.shape[0] < 1500 else a; t = up[:, x0 * K:x1 * K]; A, B = ink(a), ink(t); s = (B[3] - B[2]) / (A[3] - A[2])
    M = np.array([[s, 0, (B[0] + B[1]) / 2 - s * (A[0] + A[1]) / 2], [0, s, B[2] - s * A[2]], [0, 0, 1]])
    g = lambda q: cv2.GaussianBlur(cv2.cvtColor(q / 255, cv2.COLOR_BGR2GRAY), (0, 0), 3)[::2, ::2]
    w = (np.diag([.5, .5, 1]) @ np.linalg.inv(M) @ np.diag([2, 2, 1.]))[:2].astype(np.float32)
    cc, w = cv2.findTransformECC(g(t), g(a), w, cv2.MOTION_AFFINE, (3, 200, 1e-7), None, 5)
    w = (np.diag([2, 2, 1.]) @ np.vstack([w, [0, 0, 1]]) @ np.diag([.5, .5, 1]))[:2]
    r = cv2.warpAffine(a, w, (t.shape[1], H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255))
    r[r.min(2) > 243] = 255                           # 압축 때문에 생긴 옅은 얼룩은 흰 종이로
    out[:, x0 * K:x1 * K] = r; print(WHO, name, '맞음', round(cc, 4), '차이', round(float(np.abs(r - t).mean()), 2), flush=True)
cv2.imwrite(f'{D}up{I}.png', np.clip(out, 0, 255).astype(np.uint8))
