import numpy as np,pickle,json,struct,zlib,base64,subprocess,os,io,sys
from PIL import Image
b64=lambda b:base64.b64encode(b).decode();rd=lambda p:open(p,'rb').read()
TY={'int16':'h','uint16':'H','int8':'b','uint8':'B','uint32':'I'};A={};buf=bytearray()
def put(k,a):
    a=np.ascontiguousarray(a)
    while len(buf)%4:buf.append(0)
    A[k]=[TY[str(a.dtype)],len(buf),int(a.size)];buf.extend(a.tobytes())
for k,s in pickle.load(open('hero_pack.pkl','rb')).items():
    n=('ember' if k=='ember' else k)
    for q,a in s.items():
        if a.dtype==np.int16 and q in('p','m') and a.shape[1]==3:pass
        put(f'{n}.{q}',a)
W,L=pickle.load(open('letters.pkl','rb'));LT={}
for c,d in L.items():
    LT[c]=dict(w=round(d['w'],3),n=len(d['pcs']),c=[[round(x,3) for x in p['cen'][:2]] for p in d['pcs']])
    for i,p in enumerate(d['pcs']):
        for q in'pnci':put(f'L{c}{i}.{q}',p[q])
IM={};fb=os.environ.get('FB')
for c in('alley','market','bridge','mount','school'):
    for v in'01':
        s=c+v
        if not os.path.exists(f'bk_{s}.npz'):
            s=c+'0' if os.path.exists(f'bk_{c}0.npz') else fb or sys.exit('없음 '+c+v)
        z=np.load(f'bk_{s}.npz')
        for g in('road','rest','flat'):
            put(f'{c}{v}{g}.p',z[g+'_p'].astype(np.int16));a=z[g+'_a'];put(f'{c}{v}{g}.a',a.astype(np.int16).view(np.uint8).copy() if g=='flat' else a.astype(np.int16).view(np.uint16).copy());t=z[g+'_t'].reshape(-1);put(f'{c}{v}{g}.t',t.astype(np.uint16) if t.max()<65535 else t.astype(np.uint32))
        for g,q in(('road',84),('rest',84)):
            p=f'bk_{s}_{g}'
            if not os.path.exists(p+'.webp') or os.path.getmtime(p+'.webp')<os.path.getmtime(p+'.png'):Image.open(p+'.png').save(p+'.webp',quality=q,method=4)
            IM[f'{c}{v}{g}']=b64(rd(p+'.webp'))
hd=json.dumps(dict(a={k:v for k,v in A.items()},rig=json.load(open('rig.json')),letters=LT,words=W),ensure_ascii=False).encode()
pad=(-(4+len(hd)))%4;hd+=b' '*pad;base=4+len(hd)
for k in A:A[k][1]+=0
# 머리말 길이만큼 오프셋 이동
h2=json.dumps(dict(a={k:[t,o+0,n] for k,(t,o,n) in A.items()},rig=json.load(open('rig.json')),letters=LT,words=W),ensure_ascii=False).encode()
B0=1<<17
while B0<len(h2)+4096:B0*=2
h2=json.dumps(dict(a={k:[t,o+B0,n] for k,(t,o,n) in A.items()},rig=json.load(open('rig.json')),letters=LT,words=W),ensure_ascii=False).encode()
blob=struct.pack('<I',len(h2))+h2;blob+=b' '*(B0-len(blob))+bytes(buf);z=zlib.compress(blob,9)
g=open('game.js').read();h=open('index.src.html').read();open('chars.txt','w').write(''.join(sorted(set(g+h)))+'0123456789')
for k,f in(('BH','bhs'),('DH','dohyeon')):subprocess.run(['python3','-m','fontTools.subset',f'fonts/{f}.ttf','--text-file=chars.txt','--flavor=woff2',f'--output-file={k}.woff2'],check=True);h=h.replace(f'__{k}__',b64(rd(k+'.woff2')))
S={k:b64(rd(f'snd/{k}.mp3')) for k in('s1','s2','s3','piano','sfx','rain')}
h=h.replace('__VENDOR__',open('vendor.min.js').read().replace('</script','<\\/script')).replace('__PACK__',b64(z)).replace('__IMG__',json.dumps(IM)).replace('__SND__',json.dumps(S)).replace('__SFX__',open('snd/sfx.json').read()).replace('__LOOPS__',open('snd/loops.json').read()).replace('__GAME__',g)
open('테토남_되기.html','w').write(h);print('총 %.1fMB'%(len(h.encode())/1e6),'모델 %.1f'%(len(z)*1.33/1e6),'그림 %.1f'%(sum(map(len,IM.values()))/1e6),'소리 %.1f'%(sum(map(len,S.values()))/1e6))
