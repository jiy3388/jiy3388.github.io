import numpy as np,pickle,json,struct,zlib,base64,subprocess,os
from PIL import Image
from scipy.spatial import cKDTree
import fast_simplification as fs
CK=os.environ.get('CK','');NAME=os.environ.get('NAME','주인공');OUT=os.environ.get('OUT','game.html')
b64=lambda b:base64.b64encode(b).decode();rd=lambda p:open(p,'rb').read();TY={'int16':'h','uint16':'H','int8':'b','uint8':'B','uint32':'I'};A={};buf=bytearray()
def put(k,a):
    a=np.ascontiguousarray(a)
    while len(buf)%4:buf.append(0)
    A[k]=[TY[str(a.dtype)],len(buf),int(a.size)];buf.extend(a.tobytes())
def lod(s,red):   # 같은 꼭짓점을 다시 쓰는 가벼운 삼각형 목록
    p=s['p'].astype(np.float32);n=len(p);v,t=fs.simplify(p,s['i'].reshape(-1,3).astype(np.int32),target_reduction=red,agg=4);_,ix=cKDTree(p).query(v);t=ix[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])];return t.astype(np.uint16)
H=pickle.load(open('hero_pack.pkl','rb'));K=pickle.load(open('stu_pack.pkl','rb'));PR=pickle.load(open('props.pkl','rb'))
for k,s in list(H.items())+list(K.items()):
    if k in('C','ember'):continue
    for q,a in s.items():put(f'{k}.{q}',a)
    if not k.startswith('f_'):j=lod(s,.72);put(f'{k}.j',j)
for k,s in PR.items():
    for q,a in s.items():put(f'{k}.{q}',a)
IM={};M=json.load(open(CK+'ck_M.json'));
def order(U,T):
    o=np.full(len(U),-1);k=0;seq=[]
    for i in T.reshape(-1):
        if o[i]<0:o[i]=k;k+=1;seq.append(i)
    return np.array(seq),o[T]
for g in('floor','near','far'):
    z=np.load(CK+f'ck_{g}.npz');U,inv=np.unique(z['A'],axis=0,return_inverse=True);T=inv.reshape(-1)[z['t']].reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];s,T=order(U,T);U=U[s];put(g+'.p',U[:,:3]);put(g+'.u',U[:,3:].astype(np.int16).view(np.uint16).copy());put(g+'.t',T.astype(np.uint16) if len(U)<65535 else T.astype(np.uint32))
    def img(n,q):
        w=n+'.webp'
        if not os.path.exists(w) or os.path.getmtime(w)<os.path.getmtime(n+'.png'):Image.open(n+'.png').save(w,quality=q,method=5)
        return b64(rd(w))
    IM[g+'_a']=img(CK+f'ck_{g}_a',88)
    for v in range(5):
        w=v
        if f'{g}{v}' not in M or not os.path.exists(CK+f'ck_flat{v}.npy'):w=0;M[f'{g}{v}']=M[f'{g}0']
        IM[f'{g}_l{v}']=img(CK+f'ck_{g}_l{w}',86)
z=np.load(CK+'ck_flat.npz');P=np.round(np.stack([z['p'][:,0],z['p'][:,2],-z['p'][:,1]],1)*2000).astype(np.int16);C=[np.round(np.sqrt(np.clip(np.load(CK+f'ck_flat{v}.npy' if os.path.exists(CK+f'ck_flat{v}.npy') else CK+'ck_flat0.npy')/4,0,1))*255/3)*3 for v in range(5)]
a=np.concatenate([P]+[c.astype(np.int16) for c in C],1);U,inv=np.unique(a,axis=0,return_inverse=True);T=inv.reshape(-1)[z['t']].reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];s,T=order(U,T);U=U[s];put('flat.p',U[:,:3].astype(np.int16));put('flat.t',T.astype(np.uint16) if len(U)<65535 else T.astype(np.uint32))
for v in range(5):put(f'flat.c{v}',U[:,3+v*3:6+v*3].clip(0,255).astype(np.uint8))
mk=lambda B:json.dumps(dict(a={k:[t,o+B,n] for k,(t,o,n) in A.items()},rig=json.load(open('rig.json')),sky=json.load(open(CK+'ck_sky.json'))['sky'],M=M),ensure_ascii=False).encode()
B0=1<<14
while B0<len(mk(1<<22))+64:B0*=2
h2=mk(B0);blob=struct.pack('<I',len(h2))+h2;blob+=b' '*(B0-len(blob))+bytes(buf);z=zlib.compress(blob,9)
g=''.join(open(f).read() for f in('g1.js','g2.js','text.js','g3.js','g4.js')).replace('__NAME__',NAME)
# 묶는 순서 때문에 글은 앞쪽에 있어야 한다
h=open('index2.src.html').read();open('chars.txt','w').write(''.join(sorted(set(g+h)))+'0123456789')
for k,f in(('BH','bhs'),('DH','dohyeon')):subprocess.run(['../ve/bin/python','-m','fontTools.subset',f'fonts/{f}.ttf','--text-file=chars.txt','--flavor=woff2',f'--output-file={k}.woff2'],check=True);h=h.replace(f'__{k}__',b64(rd(k+'.woff2')))
S={k:b64(rd(f'snd/{k}.mp3')) for k in('da','db','dc','na','nb','nc','pno','sfx','rain')};L={k:json.load(open(f'snd/loop_{k}.json')) for k in'dnp'}
import re
open('all.js','w').write(g)
if not os.environ.get('RAW'):subprocess.run(['js/node_modules/.bin/esbuild','all.js','--minify','--charset=utf8','--outfile=all.min.js','--log-level=error'],check=True);g=open('all.min.js').read()
h=h.replace('__VENDOR__',open('vendor.min.js').read().replace('</script','<\\/script')).replace('__PACK__',b64(z)).replace('__IMG__',json.dumps(IM)).replace('__SND__',json.dumps(S)).replace('__SFX__',open('snd/sfx.json').read()).replace('__LOOPS__',json.dumps(L)).replace('__GAME__',g.replace('</script','<\\/script'))
open(OUT,'w').write(h);print('총 %.1fMB'%(len(h.encode())/1e6),'모델 %.1f'%(len(z)*1.33/1e6),'그림 %.1f'%(sum(map(len,IM.values()))/1e6),'소리 %.1f'%(sum(map(len,S.values()))/1e6))
