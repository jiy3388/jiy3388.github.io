"""에이스의 큰 원본(tools/art/ace 의 front, side, back)을 작은 시트 player0.png 의 자리에 정확히 맞춰 art/up0.png 를 만든다.
쓰는 법: python3 art_ace.py   (art_up.py 다음에 돌린다. numpy opencv-python-headless pillow)"""
import os, numpy as np, cv2
D = os.path.dirname(os.path.abspath(__file__)) + '/art/'; K = 4
load = lambda p: cv2.imread(D + p).astype(np.float32)
up = load('up0.png'); H, W = up.shape[:2]; out = np.full_like(up, 255)
for name, x0, x1 in (('front', 0, 560), ('side', 560, 800), ('back', 800, 1344)):
    a = load(f'ace/{name}.webp'); t = up[:, x0 * K:x1 * K]
    def ink(q): m = q.min(2) < 215; ys = np.where(m.sum(1) > 6)[0]; xs = np.where(m.sum(0) > 6)[0]; return xs[0], xs[-1], ys[0], ys[-1]
    A, B = ink(a), ink(t); s = (B[3] - B[2]) / (A[3] - A[2]); M = np.array([[s, 0, (B[0] + B[1]) / 2 - s * (A[0] + A[1]) / 2], [0, s, B[2] - s * A[2]]], np.float32)
    g = lambda q: cv2.GaussianBlur(cv2.cvtColor(q / 255, cv2.COLOR_BGR2GRAY), (0, 0), 3)[::2, ::2]
    I = np.linalg.inv(np.vstack([M, [0, 0, 1]]))[:2]; h = np.diag([2, 2, 1.]); w = (np.diag([.5, .5, 1]) @ np.vstack([I, [0, 0, 1]]) @ h)[:2].astype(np.float32)
    cc, w = cv2.findTransformECC(g(t), g(a), w, cv2.MOTION_AFFINE, (3, 200, 1e-7), None, 5)
    w = (np.diag([2, 2, 1.]) @ np.vstack([w, [0, 0, 1]]) @ np.diag([.5, .5, 1]))[:2]
    r = cv2.warpAffine(a, w, (t.shape[1], H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255))
    out[:, x0 * K:x1 * K] = r; print(name, '맞음', round(cc, 4), '차이', round(float(np.abs(r - t).mean()), 2))
cv2.imwrite(D + 'up0.png', np.clip(out, 0, 255).astype(np.uint8))
