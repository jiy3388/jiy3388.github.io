# 좌표: x 오른쪽, y 위, z 앞(얼굴 방향). 단위 미터
from sdf import *
import json
S=.7071
J=dict(hips=(0,.64,0),spine=(0,.76,0),chest=(0,.93,0),head=(0,1.14,.0))
SH=.165;AY=1.055;UA=.2;FA=.2
for s,k in((-1,'R'),(1,'L')):
    a=V(s*SH,AY,0);d=V(s*S,-S,0)
    J['armU'+k]=tuple(a);J['armL'+k]=tuple(a+d*UA);J['hand'+k]=tuple(a+d*(UA+FA))
    J['legU'+k]=(s*.09,.62,0);J['legL'+k]=(s*.095,.355,.0);J['foot'+k]=(s*.1,.085,0)
B=['hips','spine','chest','head']+[n+k for k in 'RL' for n in('armU','armL','hand')]+[n+k for k in 'RL' for n in('legU','legL','foot')]
PAR=dict(hips=None,spine='hips',chest='spine',head='chest')
for k in 'RL':PAR.update({'armU'+k:'chest','armL'+k:'armU'+k,'hand'+k:'armL'+k,'legU'+k:'hips','legL'+k:'legU'+k,'foot'+k:'legL'+k})
C=dict(skin='#f0b48c',hair='#1d1a20',hood='#8f97a6',hoodD='#6d7586',pant='#2b3245',shoe='#f4f1ea',sole='#e2452f',tee='#23252e',band='#e02b2b',wrap='#ece4d2',white='#ffffff',lip='#8a3f35',mouth='#4a1418',tong='#e8656a')
def srgb(h):
    c=np.array([int(h[i:i+2],16) for i in(1,3,5)])/255;return c
HC=(0,1.415,.0)
def head(p):
    a=ell(p,HC,(.232,.25,.238));j=ell(p,(0,1.305,.045),(.168,.135,.165))
    ch=sph(p,(0,1.215,.135),.05)
    d=su(.12,a,j);d=su(.07,d,ch)
    ax=np.abs(p[...,0]);q=np.stack([ax,p[...,1],p[...,2]],-1)
    ear=sd(ell(q,(.232,1.375,-.01),(.034,.062,.048),rot('z',-10)),ell(q,(.258,1.378,.016),(.022,.038,.026)),.015)
    d=su(.02,d,ear)
    # 눈두덩 살짝 패임, 코
    d=sd(d,ell(q,(.09,1.385,.262),(.062,.04,.03)),.04)
    d=su(.045,d,cap(p,(0,1.40,.226),(0,1.338,.252),.012,.024))
    return d
def neck(p):return cap(p,(0,1.05,-.01),(0,1.22,.0),.082,.078)
def capd(p,off=.022):
    a=ell(p,(0,1.437,-.012),(.232+off,.25+off,.238+off));return a
def hair(p):
    # 두피 덮개에서 얼굴 앞쪽을 잘라낸다
    c=capd(p,.026)
    line=1.475+.0*p[...,0]
    face=box(p,(0,1.28,.27),(.186,.235,.235),.09)
    ax=np.abs(p[...,0]);q=np.stack([ax,p[...,1],p[...,2]],-1)
    low=p[...,1]-(1.30+.0*ax)          # 옆/뒤 아래선
    c=si(c,-low,.03);c=sd(c,face,.03)
    c=sd(c,ell(q,(.25,1.335,.0),(.06,.085,.075)),.03)
    side=cap(q,(.222,1.44,.1),(.226,1.345,.075),.02,.012)
    d=su(.03,c,side)
    # 가르마에서 흘러내리는 앞머리 뭉치 (가르마는 x=+.1)
    R=[((.11,1.655,.10),(-.03,1.60,.215),(-.17,1.50,.215),.055,.03),((.11,1.66,.05),(-.08,1.655,.14),(-.215,1.545,.13),.06,.034),
       ((.10,1.64,.14),(.02,1.575,.243),(-.09,1.50,.25),.045,.022),((.13,1.64,.11),(.19,1.59,.17),(.222,1.49,.15),.045,.026),((.12,1.65,.04),(.215,1.60,.07),(.243,1.50,.06),.05,.03),
       ((.08,1.67,-.03),(-.10,1.675,.02),(-.228,1.56,.02),.06,.034)]
    for a,b,e,r0,r1 in R:
        m=tuple((V(*a)+V(*b))/2);d=su(.022,d,su(.03,cap(p,a,b,r0*.75,(r0+r1)/2),cap(p,b,e,(r0+r1)/2,r1*.6)))
    top=ell(p,(-.02,1.62,-.03),(.18,.075,.17));return su(.05,d,top)
def hairUp(p):
    c=capd(p,.02);ax=np.abs(p[...,0]);q=np.stack([ax,p[...,1],p[...,2]],-1)
    c=si(c,-(p[...,1]-1.31),.03);c=sd(c,box(p,(0,1.28,.27),(.19,.27,.235),.09),.03);c=sd(c,ell(q,(.25,1.335,.0),(.06,.085,.075)),.03)
    d=su(.05,c,ell(p,(0,1.60,-.02),(.19,.085,.18)))
    K=[((-.13,1.60,.13),(-.215,1.70,.13),.06),((-.05,1.62,.155),(-.115,1.765,.165),.064),((.04,1.625,.155),(.015,1.80,.18),.066),((.125,1.60,.13),(.15,1.755,.155),.06),((.19,1.56,.08),(.262,1.665,.085),.05),
       ((-.19,1.56,.04),(-.27,1.645,.03),.05),((-.11,1.65,.03),(-.17,1.775,.03),.066),((0,1.665,.05),(-.035,1.825,.055),.07),((.11,1.65,.03),(.125,1.79,.035),.066),
       ((-.06,1.66,-.07),(-.10,1.77,-.10),.065),((.06,1.66,-.07),(.06,1.775,-.10),.065),((.17,1.60,-.05),(.235,1.69,-.07),.055),((-.17,1.60,-.06),(-.235,1.68,-.08),.055),((0,1.62,-.17),(0,1.70,-.235),.06)]
    for a,b,r in K:
        b=tuple(V(*a)+(V(*b)-V(*a))*V(1,.78,1)+V(0,0,-.022));d=su(.03,d,cap(p,a,b,r,.011))
    return d
def arm(p,s,t0,t1,r0,r1,bump=0):
    a=V(s*SH,AY,0);d=V(s*S,-S,0);return cap(p,a+d*t0,a+d*t1,r0,r1)
def hoodie(p):
    t=su(.09,ell(p,(0,.97,.0),(.185,.165,.135)),ell(p,(0,.80,.008),(.172,.16,.138)),box(p,(0,.735,.0),(.155,.085,.118),.07))
    for s in(-1,1):t=su(.05,t,sph(p,(s*.15,1.045,-.002),.075))
    t=sd(t,-(p[...,1]-.655),.02) if 0 else si(t,-(p[...,1]-.665),.02)*1
    t=si(t,(.67-p[...,1]),.02)
    return t
def hoodieT(p):
    t=su(.09,ell(p,(0,.975,.0),(.185,.16,.135)),ell(p,(0,.80,.008),(.17,.17,.136)),box(p,(0,.745,.0),(.155,.095,.118),.06))
    for s in(-1,1):t=su(.05,t,sph(p,(s*.15,1.045,-.002),.075))
    fold=.0035*np.sin(p[...,1]*70+p[...,0]*14)*np.clip((.86-p[...,1])/.12,0,1);t=t+fold
    hem=box(p,(0,.668,.0),(.16,.022,.122),.02,);t=su(.012,t,hem)
    pk=box(p,(0,.775,.125),(.105,.05,.028),.025);t=su(.012,t,pk);return t
def hoodCowl(p):
    h=su(.05,tor(p,(0,1.125,-.03),.118,.043,1,(1.05,1,1.0)),ell(p,(0,1.075,-.145),(.125,.115,.07)));h=sd(h,ell(p,(0,1.19,-.07),(.085,.07,.075)),.03);return sd(h,cap(p,(0,1.05,-.01),(0,1.3,.02),.088),.02)
def strings(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,cap(p,(s*.045,1.085,.118),(s*.05,.955,.146),.0085));d=np.minimum(d,cap(p,(s*.05,.955,.146),(s*.05,.935,.146),.0125))
    return d
def sleeveU(p,s):return su(.03,arm(p,s,-.01,UA+.03,.076,.066),arm(p,s,UA*.9,UA*1.05,.069,.069))
def sleeveL(p,s):
    a=arm(p,s,UA-.02,UA+FA-.03,.067,.058);f=.003*np.sin(p[...,1]*85);cu=arm(p,s,UA+FA-.035,UA+FA-.01,.051,.05);return su(.012,a+f,cu)
def roll(p,s):return su(.012,arm(p,s,UA-.03,UA+.02,.074,.074),arm(p,s,UA+.035,UA+.05,.071,.07))
def bareU(p,s):return su(.05,arm(p,s,-.005,UA,.064,.046),arm(p,s,.075,.13,.058,.056))
def bareL(p,s):return su(.04,arm(p,s,UA-.01,UA+FA,.048,.036),arm(p,s,UA+.045,UA+.09,.054,.046))
def hand(p,s):
    a=V(s*SH,AY,0);d=V(s*S,-S,0);c=a+d*(UA+FA+.05);R=rot('z',s*45)
    # 주먹
    pal=box(p,c,(.044,.052,.05),.034,R)
    q=(p-c)@R;f=1e9
    for i in range(4):f=np.minimum(f,cap(q,(-s*.012,-.022-.0*i,-.036+i*.024),(-s*.044*0-s*.036,-.03,-.036+i*.024),.0165))
    kn=1e9
    for i in range(4):kn=np.minimum(kn,sph(q,(s*.016,-.045,-.037+i*.0245),.0175))
    th=cap(q,(-s*.02,.03,.045),(-s*.044,-.02,.036),.019,.017);return su(.012,pal,f,kn,th)
def wrapw(p,s):return arm(p,s,UA+FA-.055,UA+FA+.015,.046,.047)-.003*np.abs(np.sin(p[...,1]*150))
def pants(p):
    h=box(p,(0,.645,.0),(.152,.075,.115),.07);d=h
    for s in(-1,1):
        d=su(.05,d,cap(p,(s*.088,.6,0),(s*.095,.36,.004),.088,.07));d=su(.03,d,cap(p,(s*.095,.36,.004),(s*.1,.15,-.004),.069,.057));d=su(.012,d,cap(p,(s*.1,.135,-.004),(s*.1,.118,-.004),.057,.057))
    return d+.0022*np.sin(p[...,1]*48+p[...,2]*30+p[...,0]*25)*np.clip((.3-p[...,1])/.12,0,1)
def ankle(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,cap(p,(s*.1,.14,-.005),(s*.1,.06,-.005),.04))
    return d
def shoe(p):
    d=1e9
    for s in(-1,1):
        u=su(.06,ell(p,(s*.102,.075,.075),(.06,.05,.1)),ell(p,(s*.1,.095,-.02),(.055,.068,.068)));u=su(.02,u,cap(p,(s*.1,.13,-.03),(s*.1,.15,-.03),.05));u=si(u,.034-p[...,1],.008);d=np.minimum(d,u)
    return d
def sole(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,su(.05,ell(p,(s*.103,.024,.075),(.066,.06,.108)),ell(p,(s*.1,.024,-.02),(.058,.06,.074))))
    return si(si(d,p[...,1]-.044,.01),.002-p[...,1],.01)
def swoosh(p):
    d=1e9;ax=np.abs(p[...,0]);q=np.stack([ax-.102,p[...,1],p[...,2]],-1)
    for z in(.02,.062):d=np.minimum(d,box(q,(0,.095,z),(.068,.045,.011),.006,rot('x',-28)))
    return np.maximum(d,shoe(p)-.0045)
F0=.0
def fz(x,y):   # 얼굴 표면 z
    z=np.full(1,.3)
    for _ in range(40):z=z-head(np.array([[x,y,z[0]]]))*.8
    return z[0]
def brow(p):
    d=1e9
    for s in(-1,1):
        q=np.stack([p[...,0]*s,p[...,1],p[...,2]],-1);a=(.047,1.452,fz(.047,1.452)+.002);b=(.095,1.466,fz(.095,1.466)+.002);c=(.142,1.452,fz(.142,1.452)+.002);d=np.minimum(d,su(.01,cap(q,a,b,.0125,.012),cap(q,b,c,.012,.007)))
    return d
def curve(p,pts,r):
    d=1e9;pts=[(x,y,fz(x,y)+.001) for x,y in pts]
    for a,b in zip(pts,pts[1:]):d=np.minimum(d,cap(p,a,b,r))
    return d
def mCalm(p):return curve(p,[(x,1.272+1.6*x*x*(1 if x>0 else .3),) for x in np.linspace(-.042,.05,8)],.0062)
def mSmile(p):return curve(p,[(x,1.262+5.2*x*x+.10*x) for x in np.linspace(-.062,.07,10)],.0068)
def mOut(p,h=1.):
    z=fz(0,1.262);return ell(p,(.004,1.266,z-.012),(.068,.036*h,.028))
def mGrit(p):return si(box(p,(.004,1.266,fz(0,1.262)-.004),(.064,.026,.02),.016),-1e9*0+p[...,2]-1,.01)
def mTeeth(p):
    d=1e9;z=fz(0,1.262)
    for i in range(6):
        for j in(0,1):d=np.minimum(d,box(p,(.004+(i-2.5)*.0195,1.2775-j*.022,z+.008-.0028*abs(i-2.5)),(.0092,.0102,.011),.003))
    return d
def mShout(p):z=fz(0,1.255);return ell(p,(.004,1.258,z-.012),(.056,.052,.03))
def mTong(p):z=fz(0,1.255);return ell(p,(.004,1.236,z+.004),(.036,.024,.018))
def mTop(p):z=fz(0,1.255);return box(p,(.004,1.289,z+.004),(.036,.010,.014),.007)
def tee(p):
    t=su(.09,ell(p,(0,.985,.0),(.18,.15,.125)),ell(p,(0,.80,.006),(.15,.17,.118)),box(p,(0,.70,.0),(.148,.06,.112),.05))
    for s in(-1,1):t=su(.05,t,sph(p,(s*.135,1.055,-.002),.065));t=su(.06,t,ell(p,(s*.075,.99,.085),(.085,.062,.05)))
    t=t+.003*np.sin(p[...,1]*75)*np.clip((.80-p[...,1])/.08,0,1)
    for s in(-1,1):t=sd(t,cap(p,(s*.205,1.07,0),(s*.26,1.02,0),.05),.012)
    return t
def band(p):
    c=np.maximum(capd(p,.034),-capd(p,.0));y=p[...,1]-(1.515-.10*(p[...,2])*-.6)
    return si(c,np.abs(y)-.024,.012)
def knot(p):
    d=sph(p,(.0,1.485,-.29),.03);return su(.015,d,cap(p,(0,1.485,-.29),(-.07,1.40,-.36),.02,.026),cap(p,(0,1.485,-.29),(.045,1.375,-.345),.018,.024))
W=(-.7,0,-.45),(.7,1.95,.42)
def bb(kind,s=0):
    return {'head':((-.32,1.1,-.32),(.32,1.75,.34)),'hair':((-.36,1.2,-.36),(.36,1.92,.36)),'face':((-.17,1.18,.1),(.17,1.5,.3)),'tor':((-.32,.55,-.3),(.32,1.32,.25)),'arm':((min(0,s*.62)-.02*(s>0),.62,-.13),(max(0,s*.62)+.02*(s<0),1.2,.13)),'leg':((-.26,0,-.2),(.26,.78,.24))}[kind]
# (이름, 함수, 범위, 해상도, 삼각형, 색, 광택, 뼈)
P=[('head',lambda p:su(.03,head(p),neck(p)),'head',.009,5200,'skin',.35,'head'),
 ('hair0',hair,'hair',.008,5200,'hair',.55,'head'),('hair1',hairUp,'hair',.008,5600,'hair',.55,'head'),
 ('hoodie',hoodieT,'tor',.009,4200,'hood',.05,'torso'),('cowl',hoodCowl,'tor',.009,2400,'hoodD',.05,'chest'),('string',strings,'tor',.005,500,'white',.1,'torso'),
 ('tee',tee,'tor',.009,4000,'tee',.12,'torso'),('pants',pants,'leg',.009,4600,'pant',.06,'legs'),('ankle',ankle,'leg',.01,400,'skin',.2,'legs'),
 ('shoe',shoe,'leg',.007,2600,'shoe',.35,'legs'),('sole',sole,'leg',.007,1400,'sole',.2,'legs'),('swoosh',swoosh,'leg',.006,500,'sole',.2,'legs'),
 ('band',band,'hair',.0065,2400,'band',.2,'head'),('knot',knot,'hair',.008,900,'band',.2,'head')]
for n,f,t,c,g in(('brow',brow,700,'hair',.3),('mCalm',mCalm,260,'lip',.1),('mSmile',mSmile,320,'lip',.1),('mGrit',mGrit,420,'mouth',.1),('mTeeth',mTeeth,700,'white',.5),('mShout',mShout,460,'mouth',.1),('mTong',mTong,260,'tong',.4),('mTop',mTop,260,'white',.5)):P.append((n,f,'face',.0035,t,c,g,'head'))
FACE=['brow','mCalm','mSmile','mGrit','mTeeth','mShout','mTong','mTop']
for s,k in((-1,'R'),(1,'L')):
    for n,f,t,c,g in(('sleeveU',sleeveU,1300,'hood',.05),('sleeveL',sleeveL,1500,'hood',.05),('roll',roll,1100,'hoodD',.05),('bareU',bareU,1300,'skin',.35),('bareL',bareL,1300,'skin',.35),('hand',hand,1800,'skin',.35),('wrap',wrapw,1000,'wrap',.05)):
        P.append((n+k,(lambda p,f=f,s=s:f(p,s)),('arm',s),.007,t,c,g,'arm'+k))
SETS=dict(A=['head','hair0','hoodie','cowl','string','pants','ankle','shoe','sole','swoosh']+[n+k for k in'RL' for n in('sleeveU','sleeveL','hand')],
 B=['head','hair0','band','knot','hoodie','cowl','string','pants','ankle','shoe','sole','swoosh']+[n+k for k in'RL' for n in('sleeveU','roll','bareL','hand')],
 C=['head','hair1','band','knot','tee','pants','ankle','shoe','sole','swoosh']+[n+k for k in'RL' for n in('bareU','bareL','hand','wrap')])
def seg(v,a,b):
    a,b=V(*a),V(*b);d=b-a;return ((v-a)@d)/(d@d)
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def weights(v,bone):
    W=np.zeros((len(v),len(B)));I=B.index
    if bone in B:W[:,I(bone)]=1;
    elif bone=='torso':
        y=v[:,1];a=sm((y-.70)/.12);b=sm((y-.86)/.12);W[:,I('hips')]=1-a;W[:,I('spine')]=a*(1-b);W[:,I('chest')]=a*b
        for k,s in(('R',-1),('L',1)):
            w=sm((v[:,0]*s-.13)/.1)*sm((y-.93)/.08)*.6
            W*=(1-w)[:,None];W[:,I('armU'+k)]+=w
    elif bone.startswith('arm'):
        k=bone[-1];t=seg(v,J['armU'+k],J['hand'+k])*(UA+FA);a=sm((t-UA+.045)/.09);b=sm((t-UA-FA+.03)/.05);c=1-sm((t+.05)/.08)
        W[:,I('armU'+k)]=(1-a)*(1-c*.5);W[:,I('chest')]=c*.5*(1-a);W[:,I('armL'+k)]=a*(1-b);W[:,I('hand'+k)]=a*b
    elif bone=='legs':
        y=v[:,1]
        for k,s in(('R',-1),('L',1)):
            m=(v[:,0]*s>=0).astype(float);up=1-sm((y-.56)/.12);kn=1-sm((y-.30)/.11);ft=1-sm((y-.075)/.06)
            side=sm(.5+v[:,0]*s/.07);m=np.where(y>.45,side,m)
            W[:,I('legU'+k)]=m*up*(1-kn);W[:,I('legL'+k)]=m*kn*(1-ft);W[:,I('foot'+k)]=m*kn*ft
        W[:,0]=np.maximum(0,1-W.sum(1))
    return W/W.sum(1,keepdims=True)
def buff(v,name):
    # 근육질 변형: 뼈 축 기준으로 부풀린다
    o=v.copy();g=lambda x,c,w:np.exp(-((x-c)/w)**2);b=name.rstrip('RL')
    if name in('hoodie','tee','cowl','string'):
        y=v[:,1];wx=1+.42*g(y,1.03,.13)+.10*g(y,.80,.1);wz=1+.34*g(y,.99,.1)+.05*g(y,.8,.1);o[:,0]*=wx;o[:,2]*=wz;o[:,1]+=.03*g(y,1.08,.08)
    if b in('sleeveU','sleeveL','roll','bareU','bareL','hand','wrap') and name[-1] in'RL':
        s=1 if name[-1]=='L' else -1;a=V(*J['armU'+name[-1]]);d=V(s*S,-S,0);t=(v-a)@d;ax=a+t[:,None]*d
        r=1+.5*g(t,.035,.1)+.5*g(t,.125,.075)+.5*g(t,.265,.06)+.18*g(t,.36,.06)+.2*(b=='hand');o=ax+(v-ax)*r[:,None]+V(s*.062,.022,0)
    if name in('pants',):
        for s in(-1,1):
            m=v[:,0]*s>=0;y=v[:,1];r=1+.2*g(y,.5,.12)+.16*g(y,.27,.08);c=s*.092;o[m,0]=(c+(v[m,0]-c)*r[m]);o[:,2]=np.where(m,v[:,2]*r,o[:,2])
        h=g(v[:,1],.6,.08);o[:,0]=o[:,0]*(1-h)+v[:,0]*1.06*h
    if name in FACE:o[:,1]+=.03
    if name in('head','hair0','hair1','band','knot'):
        y=v[:,1];n=1-sm((y-1.12)/.12);o[:,0]*=1+.22*n;o[:,2]*=1+.14*n;j=g(y,1.27,.07)*(name=='head');o[:,0]*=1+.10*j;o[:,1]+=.03
    return o-v
def make():
    from concurrent.futures import ThreadPoolExecutor
    out={}
    def one(q):
        n,f,b,h,t,c,g,bn=q;t=int(t*(.55 if t>900 else .7));lo,hi=bb(*b) if isinstance(b,tuple) else bb(b);v,t,nn=mesh(f,lo,hi,h,t);return n,(v,t,nn,ao(f,v,nn),c,g,bn)
    with ThreadPoolExecutor(4) as ex:
        for n,r in ex.map(one,P):out[n]=r
    return out
if __name__=='__main__':
    import pickle,time;t=time.time();o=make();pickle.dump(o,open('hero.pkl','wb'));print({k:(len(a[0]),len(a[1])) for k,a in o.items()},time.time()-t)
