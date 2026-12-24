import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a:np.array(a,float)
L=lambda v:np.sqrt((v*v).sum(-1))
def sph(p,c,r):return L(p-V(*c))-r
def ell(p,c,r,R=None):
    q=p-V(*c)
    if R is not None:q=q@R
    r=V(*r);k0=L(q/r);k1=L(q/(r*r));return k0*(k0-1)/np.maximum(k1,1e-9)
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb;a,b=V(*a),V(*b);ba=b-a;h=np.clip(((p-a)@ba)/(ba@ba),0,1);return L(p-a-h[...,None]*ba)-(ra+(rb-ra)*h)
def box(p,c,b,r,R=None):
    q=p-V(*c)
    if R is not None:q=q@R
    q=np.abs(q)-V(*b)+r;return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def tor(p,c,R,r,ax=2,s=(1,1,1)):
    q=(p-V(*c))/V(*s);o=[i for i in range(3) if i!=ax];d=np.hypot(q[...,o[0]],q[...,o[1]])-R;return np.hypot(d,q[...,ax])-r
def su(k,*d):
    r=d[0]
    for e in d[1:]:
        h=np.maximum(k-np.abs(r-e),0)/k;r=np.minimum(r,e)-h*h*k*.25
    return r
def sd(a,b,k=.02):return -su(k,-a,b)          # a - b
def si(a,b,k=.02):return -su(k,-a,-b)
def rot(ax,d):
    c,s=np.cos(np.radians(d)),np.sin(np.radians(d));return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def mesh(f,lo,hi,h=.01,tri=3000):
    lo,hi=V(*lo),V(*hi);n=np.ceil((hi-lo)/h).astype(int)+1
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1)
    d=f(g);v,t,_,_=marching_cubes(d,0,spacing=(h,)*3);v=v+lo;t=t[:,::-1]
    # 표면으로 되밀기
    for _ in range(3):
        G=grad(f,v);v=v-G*f(v)[:,None]*.9
    if tri and len(t)>tri:v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=tri,agg=3);v=v.astype(float)
    n=grad(f,v)
    a=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (a*n[t[:,0]]).sum()<0:t=t[:,::-1]
    return v,t,n
def grad(f,v,e=2e-3):
    g=np.stack([f(v+V(*[e*(i==j) for j in range(3)]))-f(v-V(*[e*(i==j) for j in range(3)])) for i in range(3)],-1);return g/np.maximum(L(g),1e-9)[:,None]
def ao(f,v,n,r=.16,k=5):
    o=0;w=0
    for i in range(1,k+1):
        d=r*i/k;ww=.75**i;o=o+ww*np.clip((d-f(v+n*d))/d,0,1);w+=ww
    return np.clip(1-o/w*.95,0,1)
