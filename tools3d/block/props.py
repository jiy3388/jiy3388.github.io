# 하트, 번개, 비행기, 긴 손가락, 출석부, 쪽지, 전자칠판
from sdf import *
import pickle
S=.7071
def srgb(h):return np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.
def ext(d,z,h,r):   # 2차원 거리 -> 둥근 판
    w=np.stack([d+r,np.abs(z)-h+r],-1);return np.minimum(w.max(-1),0)+L(np.maximum(w,0))-r
def heart2(x,y):    # 아래 꼭짓점 (0,0), 높이 약 1.1
    x=np.abs(x);a=np.sqrt((x-.25)**2+(y-.75)**2)-np.sqrt(2)/4;m=.5*np.maximum(x+y,0);b=np.sqrt(np.minimum(x**2+(y-1)**2,(x-m)**2+(y-m)**2))*np.sign(x-y);return np.where(y+x>1,a,b)
def heart(p):
    s=.30;d=heart2(p[...,0]/s,p[...,1]/s+.56)*s;r=np.hypot(p[...,0],p[...,1]*1.05);return su(.05,ext(d+.012,p[...,2],.062,.055),ext(d+.055,p[...,2],.092,.06))
def poly2(p,V_):
    x=p[...,:2];V_=np.array(V_,float);d=((x-V_[0])**2).sum(-1);s=np.ones(x.shape[:-1]);n=len(V_);j=n-1
    for i in range(n):
        e=V_[j]-V_[i];w=x-V_[i];b=w-e*np.clip((w@e)/(e@e),0,1)[...,None];d=np.minimum(d,(b*b).sum(-1));c1=x[...,1]>=V_[i][1];c2=x[...,1]<V_[j][1];c3=e[0]*w[...,1]>e[1]*w[...,0];f=(c1&c2&c3)|(~c1&~c2&~c3);s=np.where(f,-s,s);j=i
    return s*np.sqrt(d)
BOLT=[(.045,.215),(-.135,-.03),(-.03,-.03),(-.075,-.215),(.135,.055),(.025,.055),(.105,.215)]
def bolt(p):return ext(poly2(p,BOLT)-.018,p[...,2],.055,.03)
def finger(p):   # 응원용 큰 손가락(끝이 +z)
    q=p
    d=box(q,(0,0,-.02),(.088,.05,.085),.045);d=su(.02,d,cap(q,(-.045,.0,.03),(-.048,.0,.235),.036,.034))
    for i,x in enumerate((.005,.045,.080)):d=su(.012,d,cap(q,(x,-.012,.05-i*.01),(x,-.028,.085-i*.014),.028))
    d=su(.015,d,cap(q,(-.08,-.03,-.02),(-.03,-.055,.045),.028,.024));return su(.02,d,cap(q,(0,0,-.09),(0,0,-.13),.045,.04))
def ring(p):return tor(p,(0,0,-.128),.042,.012,2)
def book(p):return box(p,(0,0,0),(.125,.165,.016),.006)
def pages(p):return box(p,(.006,0,0),(.124,.158,.0105),.003)
def label(p):return box(p,(0,.05,.0165),(.07,.035,.0035),.002)
def spine(p):return cap(p,(-.124,-.16,0),(-.124,.16,0),.0175)
def note(p):return box(p,(0,0,0),(.085,.06,.0065),.004)+.0
def noteflap(p):return np.maximum(box(p,(0,.0,.0065),(.085,.06,.004),.002),poly2(p,[(-.085,.06),(.085,.06),(0,-.012)]))
def nheart(p):
    s=.05;return ext(heart2(p[...,0]/s,(p[...,1]+.005)/s+.56)*s,p[...,2]-.012,.006,.004)
# 전자칠판: 바퀴 달린 받침 + 화면틀 (화면 앞면이 +z)
CY_=1.42;BW,BH=1.0,.57
def bframe(p):
    d=box(p,(0,CY_,.0),(BW+.052,BH+.055,.04),.028);return sd(d,box(p,(0,CY_,.045),(BW+.006,BH+.006,.018),.008),.004)
def bback(p):
    d=box(p,(0,CY_-.02,-.045),(.72,.40,.035),.03);v=1e9
    for i in range(9):v=np.minimum(v,box(p,(-.4+i*.1,CY_+.24,-.08),(.018,.075,.02),.012))
    return sd(d,v,.004)
def bbar(p):return box(p,(0,CY_-BH-.028,.038),(BW*.86,.013,.012),.008)
def bspk(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,box(p,(s*(BW+.026),CY_-.15,.036),(.007,.30,.008),.004))
    return d
def bleg(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,su(.03,box(p,(s*.56,.76,-.055),(.036,.62,.024),.014),box(p,(s*.56,.13,.0),(.040,.036,.40),.022)))
    d=su(.02,d,box(p,(0,.30,-.055),(.56,.034,.018),.012),box(p,(0,.13,-.055),(.56,.026,.026),.014));return d
def btray(p):return su(.01,box(p,(0,.70,.06),(.30,.010,.085),.008),box(p,(0,.72,.142),(.30,.022,.007),.005))
def bwheel(p):
    d=1e9
    for s in(-1,1):
        for z in(-.36,.36):
            for q in(-.014,.014):d=np.minimum(d,np.maximum(np.hypot(p[...,1]-.045,p[...,2]-z)-.045,np.abs(p[...,0]-s*.56-q)-.010)-.002)
    return d
def bcap(p):
    d=1e9
    for s in(-1,1):
        for z in(-.36,.36):d=np.minimum(d,cap(p,(s*.56,.06,z),(s*.56,.11,z),.024))
    return d
def bbtn(p):return sph(p,(BW-.06,CY_-BH-.028,.05),.011)
def badge(p):return box(p,(0,CY_+.05,-.083),(.17,.045,.006),.004)
P=dict(heart=[(heart,(-.24,-.24,-.13),(.24,.24,.13),.0085,760,'#ff4f6d',.75)],bolt=[(bolt,(-.2,-.27,-.1),(.2,.27,.1),.0085,420,'#2f7bff',.7)],
 finger=[(finger,(-.16,-.12,-.16),(.16,.1,.30),.0075,1100,'#ff5b74',.1),(ring,(-.1,-.1,-.16),(.1,.1,-.1),.006,240,'#ffffff',.3)],
 book=[(book,(-.15,-.19,-.04),(.15,.19,.04),.0055,260,'#2f6b4a',.3),(spine,(-.16,-.19,-.04),(-.09,.19,.04),.0055,160,'#254f38',.3),(pages,(-.15,-.19,-.03),(.16,.19,.03),.0042,120,'#f7f0dc',.05),(label,(-.1,0,0),(.1,.1,.03),.003,100,'#fbf7ea',.1)],
 note=[(note,(-.1,-.08,-.02),(.1,.08,.02),.004,160,'#fff2cf',.1),(noteflap,(-.1,-.08,-.01),(.1,.08,.02),.004,140,'#ffe3a6',.1),(nheart,(-.05,-.05,0),(.05,.05,.03),.0025,220,'#ff4f6d',.6)],
 board=[(bframe,(-1.09,.75,-.08),(1.09,2.09,.08),.012,1500,'#e9ebee',.45),(bback,(-.8,.9,-.12),(.8,1.9,.0),.012,900,'#cfd4da',.3),(bbar,(-.9,.78,0),(.9,.86,.07),.007,160,'#9aa2ab',.4),(bspk,(-1.06,.9,0),(1.06,1.6,.07),.007,200,'#7f8791',.2),(bleg,(-.66,.06,-.45),(.66,1.44,.45),.011,1300,'#dfe3e7',.45),(btray,(-.34,.66,-.05),(.34,.77,.17),.007,300,'#dfe3e7',.3),(bwheel,(-.62,-.01,-.43),(.62,.11,.43),.0075,800,'#2a2d35',.25),(bcap,(-.62,.03,-.43),(.62,.14,.43),.0075,400,'#8b929b',.4),(bbtn,(.9,.8,.03),(1.,.85,.07),.004,80,'#3ddc84',.3),(badge,(-.2,1.38,-.1),(.2,1.55,-.07),.005,100,'#8a929b',.3)])
def pack(L_):
    Q=[[],[],[],[]];o=0;f0=np.minimum.reduce
    for f,lo,hi,h,t,c,g in L_:
        v,tr,n=mesh(f,lo,hi,h,t);F=lambda p:np.minimum.reduce([q[0](p) for q in L_]);a=ao(F,v,n,.12 if len(L_)<8 else .2);Q[0].append(v);Q[1].append(np.concatenate([n*127,np.full((len(v),1),g*127)],1));col=np.tile(srgb(c)*255,(len(v),1));Q[2].append(np.concatenate([col,a[:,None]*255],1));Q[3].append(tr+o);o+=len(v)
    p,n,c,i=[np.concatenate(q) for q in Q];return dict(p=np.round(p*8000).astype(np.int16),n=np.round(n).astype(np.int8),c=np.round(c).clip(0,255).astype(np.uint8),i=i.astype(np.uint16))
def plane():   # 종이비행기: 앞이 +z
    N=(0,0,.26);T=(0,-.075,.0);B_=(0,0,-.17)
    tri=[];c1,c2='#ff8ba0','#ff5470'
    for s in(-1,1):
        w=(s*.19,.03,-.20);k=(s*.022,0,-.19);kf=(s*.004,0,.25);b=(0,-.075,-.17)
        tri+=[((0,.0,.27),k,w,c1),((0,0,.27),b,k,c2),((s*.030,.004,-.186),(s*.105,.016,-.194),(s*.03,.0045,.06),'#ffffff')]
    P=[];n=[];c=[];I=[]
    for a,b,d,col in tri:
        a,b,d=map(np.array,(a,b,d));m=np.cross(b-a,d-a).astype(float);m/=np.linalg.norm(m);m=m if m[1]>0 else -m
        up=.0015 if col=='#ffffff' else 0
        for q in(a,b,d):I.append(len(P));P.append((q+m*up)*8000*1.15);n.append([*(m*127),30]);c.append([*(srgb(col)*255),255])
    return dict(p=np.round(np.array(P)).astype(np.int16),n=np.round(np.array(n)).astype(np.int8),c=np.round(np.array(c)).astype(np.uint8),i=np.array(I).astype(np.uint16))
if __name__=='__main__':
    o={k:pack(v) for k,v in P.items()};o['plane']=plane();pickle.dump(o,open('props.pkl','wb'));print({k:(len(a['p']),len(a['i'])//3) for k,a in o.items()})
