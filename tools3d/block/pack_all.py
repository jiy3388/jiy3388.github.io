# 학생 다섯 명을 주인공과 같은 꼴로 묶는다
import pack_hero as H,pickle,numpy as np
from stu import *
o=pickle.load(open('stu.pkl','rb'));S_={}
for k,L_ in KID.items():
    P_=[];N_=[];C_=[];BI=[];BW=[];M=[];T=[];off=0
    for q in L_:
        v,t,nn,a,c,g,b,fl=o[q[0]];W=wS(v,b);ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w/=w.sum(1,keepdims=True);w=np.round(w*255);w[:,0]+=255-w.sum(1)
        P_.append(np.round(v*16000));N_.append(np.concatenate([np.round(nn*127),np.full((len(v),1),round(g*127))],1));C_.append(np.concatenate([np.tile(np.round(srgb(C[c])*255),(len(v),1)),np.round(a[:,None]*255)],1));BI.append(ix);BW.append(w);M.append(np.concatenate([np.zeros((len(v),3)),np.full((len(v),1),fl)],1));T.append(t+off);off+=len(v)
    S_[k]=dict(p=np.concatenate(P_).astype(np.int16),n=np.concatenate(N_).astype(np.int8),c=np.concatenate(C_).astype(np.uint8),bi=np.concatenate(BI).astype(np.uint8),bw=np.concatenate(BW).astype(np.uint8),m=np.concatenate(M).astype(np.int16),i=np.concatenate(T).astype(np.uint16))
pickle.dump(S_,open('stu_pack.pkl','wb'));print({k:(len(a['p']),len(a['i'])//3,a['p'].min(),a['p'].max()) for k,a in S_.items()})
