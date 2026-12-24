# 천장 격자와 벽 손잡이처럼 끝점이 벽에 묻힌 띠의 빛을 둘레 면의 빛으로 채운다
import numpy as np,json
from PIL import Image
from scipy.spatial import cKDTree
z=np.load('ck_flat.npz');P=z['p'].astype(float);M=json.load(open('ck_M.json'));r=np.random.default_rng(1);S=[];UV=[];GI=[]
for gi,g in enumerate(('near','far')):
    q=np.load(f'ck_{g}.npz');A=q['A'];t=q['t'].reshape(-1,3);p=A[:,:3]/2000.;p=np.stack([p[:,0],-p[:,2],p[:,1]],1);uv=A[:,3:].astype(np.int16).view(np.uint16)/65535.
    a,b,c=p[t[:,0]],p[t[:,1]],p[t[:,2]];ar=np.linalg.norm(np.cross(b-a,c-a),axis=1);k=r.choice(len(t),160000,p=ar/ar.sum());u=np.sqrt(r.random(len(k)));v=r.random(len(k));w=np.stack([1-u,u*(1-v),u*v],1)
    S.append((p[t[k]]*w[:,:,None]).sum(1));UV.append((uv[t[k]]*w[:,:,None]).sum(1));GI.append(np.full(len(k),gi))
S=np.concatenate(S);UV=np.concatenate(UV);GI=np.concatenate(GI);T=cKDTree(S)
ce=P[:,2]>3.23;ra=(np.abs(P[:,0])>1.55)&(P[:,2]>1.095)&(P[:,2]<1.15);m=ce|ra;Q=P[m].copy();Q[:,2]=np.where(Q[:,2]>3,3.25,Q[:,2]+.12);Q[:,0]=np.clip(Q[:,0],-1.45,1.45)+0*Q[:,0];Q[ra[m],0]=np.sign(P[m][ra[m],0])*1.6
_,ix=T.query(Q,48)
al=lambda h:(np.array([int(h[i:i+2],16) for i in(1,3,5)])/255)**2.2
alb=np.where(ce[m][:,None],al('#b9b8b0'),al('#6f7a3c'))
for v in range(5):
    L=np.zeros((len(S),3))
    for gi,g in enumerate(('near','far')):
        im=np.asarray(Image.open(f'ck_{g}_l{v}.png').convert('RGB'))/255.;h,w=im.shape[:2];k=GI==gi;y=UV[k][:,1];y=YF(y) if 0 else y;L[k]=im[(y*(h-1)).astype(int),(UV[k][:,0]*(w-1)).astype(int)]**2*M[f'{g}{v}']
    e=np.percentile(L[ix],60,axis=1);c=np.load(f'ck_flat{v}.npy') if not __import__('os').path.exists(f'ck_orig{v}.npy') else np.load(f'ck_orig{v}.npy');np.save(f'ck_orig{v}.npy',c);print(v,c[m].mean(0).round(3),'→',(e*alb).mean(0).round(3));c[m]=e*alb;np.save(f'ck_flat{v}.npy',c.astype(np.float32))
