"""export_glb.js 가 부르는 조각. unwrap: 겉면을 평평하게 펼친다. join: 모양, 그림, 뼈대, 동작을 GLB 하나로 묶는다."""
import sys, json, struct, io, numpy as np
step, tmp, out = sys.argv[1:4]; D = json.load(open(tmp + '/glb_in.json'))
if step == 'unwrap':
    import xatlas
    R = []
    for m in D['mesh']:
        a = {k: np.array(m[k], np.float32).reshape(-1, s) for k, s in (('p', 3), ('n', 3), ('m', 2), ('w', 4))}; I = np.array(m['i'], np.uint16).reshape(-1, 4); t = np.array(m['t'], np.uint32).reshape(-1, 3)
        A = xatlas.Atlas(); A.add_mesh(a['p'], t, a['n']); po = xatlas.PackOptions(); po.resolution = 2048; po.padding = 6 if not R else 20; po.bilinear = True; A.generate(pack_options=po); vm, t2, uv = A[0]; print('조각', A.chart_count, '채움', round(float(np.ravel(A.utilization)[0]), 2), '장', A.atlas_count, '점', len(vm))
        uv = np.asarray(uv); t2 = np.asarray(t2)
        R.append({**{k: x[vm].ravel().round(5).tolist() for k, x in a.items()}, 'i': I[vm].ravel().tolist(), 'uv': uv.ravel().round(6).tolist(), 't': t2.ravel().tolist()})
    json.dump(R, open(tmp + '/glb_uv.json', 'w'))
else:
    from PIL import Image, ImageDraw
    from scipy import ndimage as nd
    U = json.load(open(tmp + '/glb_uv.json')); B = bytearray(); views, acc = [], []
    def view(b, target=None): B.extend(b'\0' * (-len(B) % 4)); views.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), **({'target': target} if target else {})}); B.extend(b); return len(views) - 1
    CT = {'f4': 5126, 'u2': 5123, 'u4': 5125}; TY = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}
    def put(a, ty, n, target=None, mm=False): a = np.asarray(a, '<' + ty).reshape(-1, n); acc.append({'bufferView': view(a.tobytes(), target), 'componentType': CT[ty], 'count': len(a), 'type': TY[n], **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}); return len(acc) - 1
    G = {'asset': {'version': '2.0', 'generator': 'volley/tools/export_glb.js'}, 'extensionsUsed': ['KHR_materials_unlit'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'images': [], 'textures': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'materials': [], 'meshes': []}
    nb = len(D['bones']); nodes = [{'name': 'Player', 'children': [1]}] + [{'name': n, 'translation': D['rest'][i][:3], 'rotation': D['rest'][i][3:]} for i, (n, p) in enumerate(D['bones'])]
    for i, (n, p) in enumerate(D['bones']):
        if p >= 0: nodes[p + 1].setdefault('children', []).append(i + 1)
    G['skins'] = [{'inverseBindMatrices': put(D['inv'], 'f4', 16), 'joints': list(range(1, nb + 1)), 'skeleton': 1}]
    for k, q in enumerate(U):
        a = np.asarray(Image.open(f'{tmp}/glb_{k}.png').convert('RGBA')).copy(); cov = Image.new('L', (2048, 2048)); dr = ImageDraw.Draw(cov); C2 = np.array(q['uv']).reshape(-1, 2)[np.array(q['t']).reshape(-1, 3)] * 2048 - .5
        card = (abs(np.array(q["m"]).reshape(-1, 2)[:, 0] - 12) < 2.5)[np.array(q['t']).reshape(-1, 3)[:, 0]]
        for tri, c in zip(C2, card): dr.polygon([tuple(x) for x in tri], fill=2 if c else 1)
        kind = np.asarray(cov); cov = nd.binary_erosion(np.asarray(cov) > 0, iterations=1); far, g = nd.distance_transform_edt(~cov, return_indices=True); a[..., 3] = np.where(~cov & (kind[g[0], g[1]] == 2) | (far > 7), 0, a[..., 3][g[0], g[1]])   # 조각의 가장자리를 바깥으로 넓혀 이음매가 비치지 않게
        ok = cov & (a[..., 3] > (250 if k == 0 else 120)); j = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); rgb = a[..., :3][j[0], j[1]]; im = Image.fromarray(np.dstack([rgb, a[..., 3]]) if k else rgb); b = io.BytesIO(); im.save(b, 'PNG', optimize=True) if k else im.save(b, 'JPEG', quality=93, subsampling=0)
        G['images'].append({'bufferView': view(b.getvalue()), 'mimeType': ['image/jpeg', 'image/png'][k], 'name': ['Body', 'Hair'][k]}); G['textures'].append({'source': k, 'sampler': 0})
        G['materials'].append({'name': ['Body', 'Hair'][k], 'pbrMetallicRoughness': {'baseColorTexture': {'index': k}, 'metallicFactor': 0, 'roughnessFactor': 1}, 'extensions': {'KHR_materials_unlit': {}}, **({'alphaMode': 'MASK', 'alphaCutoff': .5, 'doubleSided': True} if k else {})}); G['materials'].append({**G['materials'][-1], 'name': ['BodyLine', 'HairLine'][k], 'doubleSided': False, 'pbrMetallicRoughness': {**G['materials'][-1]['pbrMetallicRoughness'], 'baseColorFactor': [.13, .06, .05, 1]}})
        w = np.array(q['w'], np.float32).reshape(-1, 4); w /= w.sum(1, keepdims=True); n = np.array(q['n'], np.float32).reshape(-1, 3); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        J = np.array(q['i']).reshape(-1, 4) * (w > 0); uv = np.array(q['uv']).reshape(-1, 2); p = np.array(q['p']).reshape(-1, 3); t = np.array(q['t']).reshape(-1, 3); mid = np.array(q['m']).reshape(-1, 2)[:, 0]; rest = {'TEXCOORD_0': put(uv, 'f4', 2, 34962), 'JOINTS_0': put(J, 'u2', 4, 34962), 'WEIGHTS_0': put(w, 'f4', 4, 34962)}
        # 외곽선: 겉면을 조금 부풀리고 안팎을 뒤집은 어두운 껍질. 필요 없으면 ~Line 을 지우면 된다
        key = np.unique(p.round(4), axis=0, return_inverse=True)[1].ravel(); s = np.zeros((key.max() + 1, 3)); np.add.at(s, key, n); s = s[key]; s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); fold = (np.abs(p[:, 0]) < .1) & (p[:, 1] > .76) & (p[:, 1] < .95) & (k == 0); shell = t[(mid[t] < 9.5).all(1) & ~fold[t].any(1)][:, ::-1]   # 앉으면 접히는 반바지 가운데는 뺀다
        for name, pos, tri, mat in ((['Body', 'Hair'][k], p, t, k * 2), (['BodyLine', 'HairLine'][k], p + s * .0028, shell, k * 2 + 1)):
            G['meshes'].append({'name': name, 'primitives': [{'attributes': {'POSITION': put(pos, 'f4', 3, 34962, True), 'NORMAL': put(n, 'f4', 3, 34962), **rest}, 'indices': put(tri, 'u4', 1, 34963), 'material': mat}]}); nodes.append({'name': name, 'mesh': len(G['meshes']) - 1, 'skin': 0}); G['scenes'][0]['nodes'].append(len(nodes) - 1)
    G['animations'] = []
    for c in D['clips']:                              # 자세 사이를 부드럽게 잇는다: 초당 30장
        T = np.array(c['t'], np.float32); K = np.array(c['k'], np.float64); t = np.arange(0, T[-1] + 1e-6, 1 / 30); j = np.clip(np.searchsorted(T, t, 'right') - 1, 0, len(T) - 2); u = np.clip((t - T[j]) / (T[j + 1] - T[j]), 0, 1); u = (u * u * (3 - 2 * u))[:, None, None]
        a, b = K[j], K[j + 1].copy(); s = np.sign((a[..., 3:] * b[..., 3:]).sum(-1, keepdims=True)); s[s == 0] = 1; b[..., 3:] *= s; v = a + (b - a) * u; v[..., 3:] /= np.linalg.norm(v[..., 3:], axis=-1, keepdims=True); ti = put(t, 'f4', 1, None, True); S, C = [], []
        for i in range(nb):
            for path, x, n in (('rotation', v[:, i, 3:], 4), *([('translation', v[:, i, :3], 3)] if i == 0 else [])):
                C.append({'sampler': len(S), 'target': {'node': i + 1, 'path': path}}); S.append({'input': ti, 'output': put(x, 'f4', n), 'interpolation': 'LINEAR'})
        G['animations'].append({'name': c['name'], 'samplers': S, 'channels': C})
    G['nodes'] = nodes; B.extend(b'\0' * (-len(B) % 4)); G.update(accessors=acc, bufferViews=views, buffers=[{'byteLength': len(B)}]); js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + B)
    print(out, (28 + len(js) + len(B)) // 1024, 'KB, 뼈', nb, '동작', len(D['clips']), '면', sum(len(q['t']) for q in U) // 3)
