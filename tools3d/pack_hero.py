# 주인공, 글자 조각, 불씨를 게임용 이진 파일로
import pickle,numpy as np,struct,json,sys
from hero import *
o=pickle.load(open('hero.pkl','rb'))
def enc(names,flag={}):
    P=[];N_=[];Cc=[];BI=[];BW=[];M=[];T=[];off=0
    for n in names:
        v,t,nn,a,c,g,b=o[n];W=weights(v,b);ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w/=w.sum(1,keepdims=True);w=np.round(w*255);w[:,0]+=255-w.sum(1)
        P.append(np.round(v*16000));N_.append(np.concatenate([np.round(nn*127),np.full((len(v),1),round(g*127))],1));Cc.append(np.concatenate([np.tile(np.round(srgb(C[c])*255),(len(v),1)),np.round(a[:,None]*255)],1));BI.append(ix);BW.append(w);d=np.round(buff(v,n)*16000);M.append(np.concatenate([d,np.full((len(v),1),flag.get(n,0))],1));T.append(t+off);off+=len(v)
    # 뼈대 좌표까지 근육 변형에 맞춰야 하므로 관절 이동도 함께 저장
    return dict(p=np.concatenate(P).astype(np.int16),n=np.concatenate(N_).astype(np.int8),c=np.concatenate(Cc).astype(np.uint8),bi=np.concatenate(BI).astype(np.uint8),bw=np.concatenate(BW).astype(np.uint8),m=np.concatenate(M).astype(np.int16),i=np.concatenate(T).astype(np.uint16))
def eyes():
    from skimage.measure import marching_cubes
    v,t,n=mesh(lambda p:np.minimum(ell(p,(-.09,1.39,.222),(.029,.041,.016)),ell(p,(.09,1.39,.222),(.029,.041,.016))),(-.14,1.33,.19),(.14,1.45,.25),.004,900);o['eye']=(v,t,n,np.ones(len(v)),'eye',1.,'head')
    v,t,n=mesh(lambda p:np.minimum(sph(p,(-.080,1.406,.236),.0098),sph(p,(.100,1.406,.236),.0098)),(-.14,1.33,.21),(.14,1.45,.26),.0024,300);o['hi']=(v,t,n,np.ones(len(v)),'glow',0,'head')
C['eye']='#17131a';C['glow']='#ffffff';FACE+=['eye','hi'];eyes()
S_={k:enc(v) for k,v in SETS.items()}
fl={'eye':1,'hi':1,'brow':2}
for k,v in dict(eyes=['eye','hi'],brow=['brow'],calm=['mCalm'],smile=['mSmile'],grit=['mGrit','mTeeth'],shout=['mShout','mTong','mTop']).items():S_['f_'+k]=enc(v,fl)
# 불씨 (물방울 모양 불꽃)
v,t,n=mesh(lambda p:su(.12,sph(p,(0,0,0),.17),cap(p,(0,.08,0),(.03,.30,0),.10,.012)),(-.22,-.22,-.22),(.22,.36,.22),.014,420)
S_['ember']=dict(p=np.round(v*16000).astype(np.int16),n=np.concatenate([np.round(n*127),np.full((len(v),1),90)],1).astype(np.int8),c=np.concatenate([np.round(np.array([[255,190,60]])*(1-np.clip((v[:,1:2]+.1)/.4,0,1))+np.array([[255,96,30]])*np.clip((v[:,1:2]+.1)/.4,0,1)),np.full((len(v),1),255)],1).astype(np.uint8),i=t.astype(np.uint16))
json.dump(dict(J={k:list(map(float,v)) for k,v in J.items()},PAR=PAR,B=B),open('rig.json','w'))
pickle.dump(S_,open('hero_pack.pkl','wb'));print({k:(len(a['p']),len(a['i'])) for k,a in S_.items()})
