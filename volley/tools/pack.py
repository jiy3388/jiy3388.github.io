"""입체 자료를 손실 없이 줄인다. 푸는 쪽은 unpack.js.
꼭짓점을 열끼리 모아 바로 앞 값과의 차이만 적으면 같은 값이 많아져 gzip 이 훨씬 잘 줄인다."""
import base64, gzip
import numpy as np

def column(a, w):
    """w 바이트 정수 열 → 앞 값과의 차이(부호를 맨 아래 비트로) → 바이트 자리별로 나눔"""
    a = a.astype(np.uint64); m = (1 << (8 * w)) - 1; half = 1 << (8 * w - 1)
    d = (a - np.concatenate([np.zeros(1, np.uint64), a[:-1]])) & np.uint64(m)
    z = np.where(d >= half, (np.uint64(m + 1) - d) * np.uint64(2) - np.uint64(1), d * np.uint64(2)).astype(np.uint64)
    return b''.join(((z >> np.uint64(8 * k)) & np.uint64(255)).astype(np.uint8).tobytes() for k in range(w))

def pack(blob, groups, cols, iw):
    """groups: off, nv, ni 를 가진 묶음. cols: 꼭짓점 하나(20바이트)를 이루는 열의 바이트 수. iw: 색인의 바이트 수"""
    out = []
    for g in groups:
        v = np.frombuffer(blob, np.uint8, g['nv'] * 20, g['off']).reshape(-1, 20); at = 0
        for w in cols:
            out.append(column(np.ascontiguousarray(v[:, at:at + w]).view(f'<u{w}')[:, 0], w)); at += w
        out.append(column(np.frombuffer(blob, f'<u{iw}', g['ni'], g['off'] + g['nv'] * 20), iw))
    return base64.b64encode(gzip.compress(b''.join(out), 9, mtime=0)).decode()
