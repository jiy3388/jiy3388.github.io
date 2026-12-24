# 학생 다섯 명: 특정인을 닮지 않은 단순한 만화 캐릭터. hero.py 뼈대를 그대로 쓴다
from hero import *
import pickle,sys,time
SC={'vest':'#2f4a78','shirt':'#f7f5ef','ribbon':'#c8374a','skirt':'#3d4a68','cardi':'#e6b84f','cardD':'#c99a34','hood':'#7cb8a4','hoodL':'#eef3ee','gym':'#3b6f9e','gymL':'#ffffff','sock':'#fbfaf6','slack':'#39435c','navy':'#33415f',
 'h1':'#2a2023','h2':'#4b2f25','h3':'#1f2230','h4':'#6b4430','h5':'#35262b','lash':'#231a1f','iris':'#3a2420','glow':'#ffffff','lipS':'#c4545c','mouthS':'#7a2430','tongS':'#f08a8e','cheek':'#f39a8c','band1':'#ffd0dc','band2':'#58c1d8','glass':'#33343c','sh1':'#f5f3ee','sh2':'#ef7d8e','sh3':'#6cc0b8','soleS':'#ffffff','pinkC':'#f2a6b4'}
C.update(SC);C['skinS']='#f7c8a8'
def ang(p):return np.arctan2(p[...,0],p[...,2])
def sHead(p):
    a=ell(p,(0,1.40,.0),(.232,.238,.232));j=ell(p,(0,1.315,.04),(.178,.13,.165));d=su(.12,a,j);d=su(.07,d,sph(p,(0,1.232,.12),.048))
    q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=su(.02,d,ell(q,(.230,1.365,-.01),(.026,.05,.04)))
    d=su(.03,d,sph(p,(0,1.348,.232),.013));return su(.03,d,cap(p,(0,1.05,-.01),(0,1.22,0),.066,.064))
def capS(p,o=.03):return ell(p,(0,1.42,-.012),(.232+o,.245+o,.238+o))
def scalp(p,face=(.178,.20),low=1.30):
    c=capS(p);q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
    c=sd(c,box(p,(0,1.29,.27),(face[0],face[1],.23),.1),.03);c=si(c,low-.115*sm((.02-p[...,2])/.12)-p[...,1],.03);return c
def strand(p,a,m,b,r0,r1,r2):return su(.03,cap(p,a,m,r0,r1),cap(p,m,b,r1,r2))
def bangs(p,part=0.):   # 앞머리 뭉치
    d=1e9
    for x0,x1,y1,r in((-.02,-.165,1.50,.045),(-.0,-.095,1.475,.042),(.0,-.025,1.468,.04),(.01,.05,1.470,.04),(.02,.115,1.480,.042),(.03,.175,1.505,.042)):
        z=.262-abs(x1)*abs(x1)*3.0;d=np.minimum(d,strand(p,(x0+part,1.655,.10),((x0+part+x1)/2*1.15,1.60,.212-abs(x1)*.25),(x1,y1,z),r*.8,r,r*.30))
    return d
def locks(p,x,y,z=.13,r=.03):    # 얼굴 옆 머리
    q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);return strand(q,(.205,1.52,.12),(.232,1.38,z),(x,y,z-.01),r,r,.008)
def groove(p,n,a):return a*np.sin(ang(p-V(0,0,-.02))*n)*np.clip((1.55-p[...,1])/.15,0,1)
def hair1(p):   # 긴 생머리
    d=su(.04,scalp(p),bangs(p),locks(p,.215,1.14));b=ell(p,(0,1.24,-.115),(.232,.36,.135));b=si(b,.93-p[...,1],.05);b=sd(b,box(p,(0,1.05,.16),(.4,.5,.16),.05),.05);b=sd(b,cap(p,(0,.9,.0),(0,1.2,.0),.10),.04)
    return su(.06,d,b)+groove(p,26,.0045)
def hair2(p):   # 포니테일
    d=su(.04,scalp(p,low=1.32),bangs(p,.05),locks(p,.222,1.25,.12,.022));t=su(.06,sph(p,(0,1.615,-.235),.065),strand(p,(0,1.62,-.25),(.0,1.54,-.385),(.03,1.10,-.33),.055,.088,.012));return su(.015,d,t)+groove(p,22,.003)
def hair3(p):   # 단발
    d=su(.04,scalp(p),bangs(p,-.05));b=ell(p,(0,1.36,-.03),(.272,.215,.262));b=sd(b,box(p,(0,1.28,.27),(.176,.24,.23),.07),.02);b=si(b,1.205-p[...,1],.035);b=sd(b,cap(p,(0,1.0,-.01),(0,1.24,.0),.115),.03);return su(.05,d,b)+groove(p,24,.0042)
def hair4(p):   # 양갈래 땋기
    d=su(.04,scalp(p),bangs(p),locks(p,.225,1.27,.11,.02));q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);t=1e9
    for i in range(6):u=i/5;t=su(.02,t,ell(q,(.232+.028*np.sin(u*2.6)+.008*(-1)**i,1.27-u*.30,-.03+.095*u),(.050-.012*u,.038,.046-.010*u)))
    t=su(.02,t,cap(q,(.255,.965,.065),(.258,.915,.07),.024,.008));return su(.03,d,t)+groove(p,22,.003)
def hair5(p):   # 똥머리
    d=su(.04,scalp(p,low=1.32),bangs(p,.04),locks(p,.224,1.22,.12,.02));b=sph(p,(0,1.745,-.06),.098);a=np.arctan2(p[...,0],p[...,2]+.06);b=b+.007*np.sin(a*5+(p[...,1]-1.7)*42);return su(.018,d,b)+groove(p,22,.003)
def tie2(p):return tor(p,(0,1.612,-.268),.05,.018,2)
def tie4(p):q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);return tor(q,(.255,.972,.063),.02,.014,1)
def tie5(p):return tor(p,(0,1.672,-.058),.074,.018,1)
def pin3(p):return cap(p,(.165,1.535,.19),(.212,1.505,.135),.013)
def torsoB(p,g=0.):
    t=su(.09,ell(p,(0,.985,.0),(.158+g,.145,.115+g)),ell(p,(0,.80,.004),(.142+g,.15,.112+g)))
    for s in(-1,1):t=su(.05,t,sph(p,(s*.128,1.045,-.002),.062+g))
    return t
def hem(p,g,y,h):return np.maximum(ell(p,(0,.80,.004),(.142+g,.19,.112+g)),np.abs(p[...,1]-y)-h)-.006
def vest(p):
    t=torsoB(p,.008);t=su(.01,si(t,.68-p[...,1],.01),hem(p,.020,.69,.016));t=sd(t,cap(p,(0,1.02,.16),(0,1.20,.10),.045,.10),.012)
    for s in(-1,1):t=sd(t,cap(p,(s*.20,1.10,0),(s*.23,.98,0),.062),.012)
    return t+.0018*np.sin(p[...,1]*0+ang(p)*60)*(p[...,1]<.72)
def shirtB(p):return su(.02,torsoB(p,-.004),tor(p,(0,1.098,-.005),.074,.02,1,(1,1,1)))
def collar(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,box(p,(s*.042,1.075,.098),(.036,.026,.011),.008,rot('z',s*32)@rot('x',18)))
    return d
def ribbon(p):
    d=sph(p,(0,1.045,.128),.017)
    for s in(-1,1):d=su(.008,d,ell(p,(s*.045,1.048,.128),(.036,.024,.013),rot('z',s*12)),cap(p,(s*.008,1.03,.13),(s*.03,.972,.138),.009,.013))
    return d
def cardi(p):
    t=torsoB(p,.018);t=su(.01,si(t,.655-p[...,1],.01),hem(p,.034,.67,.02));t=sd(t,cap(p,(0,.99,.17),(0,1.20,.11),.035,.095),.012);t=sd(t,box(p,(0,.80,.17),(.0045,.25,.06),.002),.006);return t+.002*np.sin(ang(p)*56)*(p[...,1]<.70)
def cbtn(p):
    d=1e9
    for y in(.72,.80,.88,.955):
        d=np.minimum(d,sph(p,(.022,y,.128+.009*np.cos((y-.83)*9)),.0115))
    return d
def hoodz(p):
    t=torsoB(p,.026);t=su(.01,si(t,.675-p[...,1],.01),hem(p,.036,.675,.02));return t+.003*np.sin(p[...,1]*62+p[...,0]*14)*np.clip((.86-p[...,1])/.12,0,1)
def hcowl(p):h=su(.05,tor(p,(0,1.115,-.03),.108,.036,1),ell(p,(0,1.07,-.135),(.112,.105,.06)));return sd(h,cap(p,(0,1.05,-.01),(0,1.3,.02),.08),.02)
def zipp(p):return box(p,(0,.86,.147),(.007,.2,.012),.004)
def pocket(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,box(p,(s*.075,.77,.128),(.045,.045,.02),.014,rot('y',s*18)))
    return d
def skirt(p):   # 무릎을 덮는 주름치마
    y=p[...,1];u=np.clip((.72-y)/.34,0,1);r=np.hypot(p[...,0]/1.12,p[...,2]);R=.118+.098*u**.85;pl=.0085*u*np.abs(np.sin(ang(p)*11))*2;o=r-R-pl;d=si(si(o*.82,y-.695,.01),.375-y,.008);inn=(r-R+.022)*.82;return sd(d,np.maximum(inn,y-.62),.006)
def legsk(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,su(.03,cap(p,(s*.08,.60,0),(s*.09,.36,.004),.07,.05),cap(p,(s*.09,.36,.004),(s*.1,.13,-.004),.05,.04)))
    return d
def sock(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,su(.008,cap(p,(s*.0945,.265,.0),(s*.1,.10,-.004),.05,.045),cap(p,(s*.0945,.262,.0),(s*.0948,.25,.0),.0535,.0535)))
    return d
def slackB(p):
    d=box(p,(0,.645,.0),(.14,.075,.108),.07)
    for s in(-1,1):d=su(.05,d,cap(p,(s*.082,.6,0),(s*.095,.13,-.002),.082,.062))
    return si(d,.085-p[...,1],.01)+.002*np.sin(p[...,1]*44+p[...,0]*22)*np.clip((.3-p[...,1])/.12,0,1)
def gymst(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,box(p,(s*.150,.36,.0),(.03,.27,.012),.004,rot('z',-s*1.5)))
    return np.maximum(d,slackB(p)-.0035)
def shoeS(p):return shoe(p)
def slU(p,s):return su(.03,arm(p,s,-.01,UA+.03,.066,.052),arm(p,s,UA*.9,UA*1.05,.054,.053))
def slL(p,s):return su(.01,arm(p,s,UA-.02,UA+FA-.03,.052,.044)+.0025*np.sin(p[...,1]*85),arm(p,s,UA+FA-.035,UA+FA-.012,.042,.041))
def shU(p,s):return arm(p,s,-.01,UA*.72,.063,.062)          # 반팔
def aU(p,s):return arm(p,s,.02,UA,.047,.04)
def aL(p,s):return arm(p,s,UA-.01,UA+FA,.040,.031)
def handS(p,s):
    a=V(s*SH,AY,0);d=V(s*S,-S,0);c=a+d*(UA+FA+.036);R=rot('z',s*45);q=(p-c)@R
    m=ell(q,(0,0,0),(.026,.046,.040));f=1e9
    for i in range(4):f=np.minimum(f,cap(q,(0,-.022,-.027+i*.018),(-s*.012,-.058+.004*abs(i-1.5),-.030+i*.02),.0125,.0105))
    return su(.012,m,f,cap(q,(-s*.004,.012,.034),(-s*.02,-.022,.052),.0135,.011))
def fzS(x,y):
    z=np.full(1,.3)
    for _ in range(40):z=z-sHead(np.array([[x,y,z[0]]]))*.8
    return z[0]
def crv(p,pts,r):
    d=1e9;P_=[(x,y,fzS(x,y)+.001) for x,y in pts]
    for i,(a,b) in enumerate(zip(P_,P_[1:])):
        r0=r(i/len(P_)) if callable(r) else r;d=np.minimum(d,cap(p,a,b,r0))
    return d
EX,EY=.088,1.372
def eyeW(p):q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);return ell(q,(EX,EY,fzS(EX,EY)-.004),(.033,.044,.013))
def irisHi(p):
    d=1e9
    for s in(-1,1):d=np.minimum(d,np.minimum(sph(p,(s*EX+.010,EY+.017,fzS(EX,EY)+.0075),.0105),sph(p,(s*EX-.011,EY-.018,fzS(EX,EY)+.0055),.0058)))
    return d
def lash(p):q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);return crv(q,[(EX-.036,EY+.026),(EX-.022,EY+.041),(EX,EY+.048),(EX+.022,EY+.043),(EX+.038,EY+.028),(EX+.047,EY+.031)],.0062)
def browS(p):q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);return crv(q,[(.054,1.462),(.088,1.470),(.122,1.455)],.006)
def cheek(p):q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);return np.maximum(ell(q,(.135,1.302,fzS(.135,1.302)-.004),(.030,.018,.012)),sHead(p)-.0018)
def m0(p):return crv(p,[(x,1.283+4*x*x) for x in np.linspace(-.024,.024,7)],.0050)
def m1(p):return crv(p,[(x,1.268+8*x*x) for x in np.linspace(-.05,.05,11)],.0056)
def m2(p):z=fzS(0,1.265);d=ell(p,(0,1.283,z-.008),(.046,.046,.018));return si(d,p[...,1]-1.284,.004)
def m2t(p):z=fzS(0,1.265);return np.maximum(ell(p,(0,1.248,z+.003),(.028,.018,.012)),m2(p)-.0035)
def m3(p):z=fzS(0,1.268);return ell(p,(0,1.268,z-.004),(.019,.024,.012))
def glasses(p):
    q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);z=fzS(EX,EY)+.016;d=tor(q,(EX,EY-.002,z),.056,.0062,2,(1,.94,1));return np.minimum(np.minimum(d,cap(q,(0,EY+.006,z+.006),(.034,EY+.006,z+.003),.0055)),cap(q,(.142,EY+.006,z-.01),(.236,EY+.0,.02),.005))
def bbS(k):return {'hd':((-.33,.88,-.54),(.33,1.88,.34)),'face':((-.19,1.2,.05),(.19,1.5,.32)),'glass':((-.26,1.28,.0),(.26,1.46,.32)),'tor':((-.32,.55,-.28),(.32,1.25,.24)),'leg':((-.29,0,-.27),(.29,.78,.27))}[k]
def sk(n,f,b,h,t,c,g,bone,fl=0):return (n+'|'+c,f,b,h,int(t*(.72 if t>600 else .85)),c,g,bone,fl)
FACES=[sk('eyeW',eyeW,'face',.004,420,'iris',1.,'head',1),sk('hiS',irisHi,'face',.0024,220,'glow',0,'head',1),sk('lash',lash,'face',.004,520,'lash',.2,'head',1),sk('browS',browS,'face',.004,260,'lash',.1,'head',2),sk('cheek',cheek,'face',.0035,220,'cheek',.05,'head'),
 sk('m0',m0,'face',.0035,160,'lipS',.1,'head',3),sk('m1',m1,'face',.0035,240,'lipS',.1,'head',4),sk('m2',m2,'face',.0035,260,'mouthS',.1,'head',5),sk('m2t',m2t,'face',.0035,130,'tongS',.3,'head',5),sk('m3',m3,'face',.0035,160,'mouthS',.1,'head',6)]
HEADP=[sk('sHead',sHead,'hd',.009,2300,'skinS',.3,'head')]
def arms(up,lo,cu,cl_,g=.05):
    o=[]
    for s,k in((-1,'R'),(1,'L')):
        for n,f,t,c in(('u',up,520,cu),('l',lo,560,cl_),('h',handS,760,'skinS')):o.append(sk(n+k+f.__name__,(lambda p,f=f,s=s:f(p,s)),('arm',s),.0075,t,c,.3 if c=='skinS' else g,'arm'+k))
    return o
def armS(cu):   # 반팔 셔츠 + 맨팔
    o=arms(aU,aL,'skinS','skinS')
    for s,k in((-1,'R'),(1,'L')):o.append(sk('sh'+k,(lambda p,s=s:shU(p,s)),('arm',s),.0075,480,cu,.05,'arm'+k))
    return o
SHOE=lambda c:[sk('shoe'+c,shoe,'leg',.008,1100,c,.35,'legs'),sk('soleS',sole,'leg',.008,620,'soleS',.2,'legs')]
SKT=lambda c:[sk('skirt'+c,skirt,'leg',.008,2600,c,.06,'skirt'),sk('legsk',legsk,'leg',.009,620,'skinS',.3,'legs'),sk('sock',sock,'leg',.008,620,'sock',.05,'legs')]
KID=dict(
 K1=HEADP+[sk('hair1',hair1,'hd',.009,3200,'h1',.6,'headhair')]+[sk('vest',vest,'tor',.008,1700,'vest',.05,'torso'),sk('shirtB',shirtB,'tor',.009,1200,'shirt',.05,'torso'),sk('collar',collar,'tor',.006,260,'shirt',.05,'chest'),sk('ribbon',ribbon,'tor',.005,420,'ribbon',.2,'chest')]+arms(slU,slL,'shirt','shirt')+SKT('skirt')+SHOE('sh1'),
 K2=HEADP+[sk('hair2',hair2,'hd',.009,3000,'h2',.6,'head'),sk('tie2',tie2,'hd',.008,260,'band2',.3,'head')]+[sk('cardi',cardi,'tor',.008,1800,'cardi',.04,'torso'),sk('cbtn',cbtn,'tor',.005,200,'shirt',.3,'torso'),sk('shirtB',shirtB,'tor',.009,1200,'shirt',.05,'torso'),sk('collar',collar,'tor',.006,260,'shirt',.05,'chest'),sk('ribbon',ribbon,'tor',.005,420,'ribbon',.2,'chest')]+arms(slU,slL,'cardi','cardi')+SKT('skirt')+SHOE('sh2'),
 K3=HEADP+[sk('hair3',hair3,'hd',.009,2800,'h3',.65,'head'),sk('pin3',pin3,'hd',.005,120,'band1',.4,'head')]+[sk('hoodz',hoodz,'tor',.008,1700,'hood',.05,'torso'),sk('hcowl',hcowl,'tor',.009,1100,'hood',.05,'chest'),sk('zipp',zipp,'tor',.005,140,'hoodL',.4,'torso'),sk('pocket',pocket,'tor',.007,300,'hood',.05,'torso')]+arms(slU,slL,'hood','hood')+[sk('slackB',slackB,'leg',.009,1700,'gym',.12,'legs'),sk('gymst',gymst,'leg',.006,420,'gymL',.12,'legs')]+SHOE('sh1'),
 K4=HEADP+[sk('hair4',hair4,'hd',.009,3200,'h4',.55,'head'),sk('tie4',tie4,'hd',.007,240,'band1',.3,'head')]+[sk('vest',vest,'tor',.008,1700,'pinkC',.05,'torso'),sk('shirtB',shirtB,'tor',.009,1200,'shirt',.05,'torso'),sk('collar',collar,'tor',.006,260,'shirt',.05,'chest'),sk('ribbon',ribbon,'tor',.005,420,'navy',.2,'chest')]+armS('shirt')+[sk('slackB2',slackB,'leg',.009,1700,'slack',.06,'legs')]+SHOE('sh3'),
 K5=HEADP+[sk('hair5',hair5,'hd',.009,2900,'h5',.6,'head'),sk('tie5',tie5,'hd',.008,260,'band1',.3,'head'),sk('glasses',glasses,'glass',.0045,900,'glass',.7,'head')]+[sk('hoodz2',hoodz,'tor',.008,1700,'gym',.12,'torso'),sk('hcol',lambda p:tor(p,(0,1.105,-.008),.078,.026,1),'tor',.008,360,'gymL',.12,'chest'),sk('zipp',zipp,'tor',.005,140,'gymL',.4,'torso')]+arms(slU,slL,'gym','gym')+[sk('slackB',slackB,'leg',.009,1700,'gym',.12,'legs'),sk('gymst',gymst,'leg',.006,420,'gymL',.12,'legs')]+SHOE('sh2'))
for k in KID:KID[k]=KID[k]+FACES
def wS(v,b):
    if b=='skirt':
        W=np.zeros((len(v),len(B)));I=B.index;u=sm((.66-v[:,1])/.3)*.62;s=sm(.5+v[:,0]/.16);W[:,I('legUL')]=u*s;W[:,I('legUR')]=u*(1-s);W[:,I('hips')]=1-u;return W
    if b=='headhair':
        W=np.zeros((len(v),len(B)));I=B.index;u=sm((1.20-v[:,1])/.24)*.75;W[:,I('chest')]=u;W[:,I('head')]=1-u;return W
    return weights(v,b)
def make():
    from concurrent.futures import ThreadPoolExecutor
    U={}
    for L in KID.values():
        for q in L:U[q[0]]=q
    def one(q):
        n,f,b,h,t,c,g,bn,fl=q;lo,hi=bb(*b) if isinstance(b,tuple) else bbS(b);v,t,nn=mesh(f,lo,hi,h,t);return n,(v,t,nn,ao(f,v,nn),c,g,bn,fl)
    with ThreadPoolExecutor(4) as ex:return dict(ex.map(one,U.values()))
if __name__=='__main__':
    t=time.time();o=make();pickle.dump(o,open('stu.pkl','wb'));print({k:sum(len(o[q[0]][1]) for q in L) for k,L in KID.items()},round(time.time()-t))
