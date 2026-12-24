# 복도 소동(낮), 복도 작전(밤), 쪽지(피아노). 120bpm 32마디 = 64초 한 판
import sys;from music import *
CH.update({'C':('C',['C','E','G']),'D7':('D',['D','F#','A','C']),'E7':('E',['E','G#','B','D']),'Am':('A',['A','C','E']),'B7':('B',['B','D#','F#','A']),'G7':('G',['G','B','D','F']),'A7':('A',['A','C#','E','G']),'Am7':('A',['A','C','E','G']),'D/C':('C',['D','F#','A']),'G/D':('D',['G','B','D']),'Cadd9':('C',['C','D','E','G']),'Em7':('E',['E','G','B','D']),'Dsus':('D',['D','G','A'])})
def mel(s):
    o=[]
    for bar in s.split('|'):o.append([(None if t.split(':')[0]=='-' else t.split(':')[0],int(t.split(':')[1])) for t in bar.split()]);assert sum(d for _,d in o[-1])==8,bar
    return o
DAY=dict(ch=[c.split() for c in 'G|G|C|D7|G|E7|Am D7|G|G|B7|Em|C|G/D E7|Am|D7|G|C|D/C|Bm|Em|C|D|G|G7|C|D|B7|Em|A7|A7|Am7|D7'.split('|')],
 A=mel('B4:1 -:1 D5:1 -:1 E5:1 D5:1 B4:2|G4:1 A4:1 B4:1 -:1 D5:4|E5:1 -:1 G5:1 -:1 E5:1 D5:1 C5:2|A4:1 B4:1 C5:1 -:1 F#4:4|B4:1 -:1 D5:1 -:1 E5:1 D5:1 B4:2|G#4:1 B4:1 D5:1 -:1 E5:4|C5:1 E5:1 A5:2 F#5:1 E5:1 D5:2|G5:2 -:1 D5:1 G5:1 -:3|B4:1 -:1 D5:1 -:1 E5:1 D5:1 B4:2|D#5:1 F#5:1 A5:1 -:1 F#5:4|G5:1 -:1 E5:1 -:1 B4:1 D5:1 E5:2|C5:1 E5:1 G5:1 -:1 E5:4|D5:1 G5:1 B5:2 G#5:1 E5:1 D5:2|C5:1 -:1 E5:1 -:1 A5:2 G5:2|F#5:1 E5:1 D5:1 C5:1 A4:2 F#4:2|G4:2 B4:1 D5:1 G5:2 -:2'),
 B=mel('E5:3 D5:1 C5:2 E5:2|F#5:3 E5:1 D5:2 A5:2|A5:3 F#5:1 D5:4|G5:3 E5:1 B4:4|E5:3 D5:1 C5:2 G5:2|F#5:2 G5:2 A5:2 C6:2|B5:6 G5:2|F5:2 D5:2 B4:2 G5:2|E5:3 D5:1 C5:2 E5:2|F#5:3 G5:1 A5:2 F#5:2|B5:3 A5:1 F#5:2 D#5:2|G5:4 E5:2 G5:2|A5:2 G5:1 E5:1 C#5:2 E5:2|G5:2 E5:2 C#5:2 A4:2|C5:2 E5:2 G5:2 E5:2|F#5:1 E5:1 D5:1 C5:1 A4:2 -:2'))
NIGHT=dict(ch=[c.split() for c in 'Em|Em|C|B7|Em|Em|Am|B7|Em|Em|C|B7|Am|Em|B7|Em|Am|D|G|C|Am|B7|Em|E7|Am|D|G|C|F#7|F#7|B7|B7'.split('|')],
 A=mel('B4:1 -:1 E5:1 -:1 F#5:1 E5:1 B4:2|G4:1 A4:1 B4:1 -:1 E5:4|C5:1 -:1 G5:1 -:1 F#5:1 E5:1 C5:2|D#5:1 F#5:1 A5:1 -:1 F#5:4|B4:1 -:1 E5:1 -:1 F#5:1 E5:1 B4:2|G5:1 F#5:1 E5:1 -:1 B5:4|A5:2 G5:1 E5:1 C5:2 E5:2|D#5:2 -:1 B4:1 D#5:1 -:3|B4:1 -:1 E5:1 -:1 F#5:1 E5:1 B4:2|G4:1 A4:1 B4:1 -:1 E5:4|C5:1 -:1 G5:1 -:1 F#5:1 E5:1 C5:2|D#5:1 F#5:1 A5:1 -:1 F#5:4|A4:1 C5:1 E5:1 -:1 A5:4|G5:1 -:1 E5:1 -:1 B4:4|F#5:1 E5:1 D#5:1 C5:1 B4:2 A4:2|G4:1 B4:1 E5:2 -:4'),
 B=mel('C6:3 B5:1 A5:2 E5:2|A5:3 G5:1 F#5:2 D5:2|B5:3 A5:1 G5:2 D5:2|G5:4 E5:2 G5:2|A5:3 G5:1 E5:2 C5:2|F#5:2 A5:2 D#5:2 F#5:2|E5:6 B4:2|G#4:2 B4:2 D5:2 E5:2|C6:3 B5:1 A5:2 E5:2|A5:3 G5:1 F#5:2 D5:2|B5:3 A5:1 G5:2 D5:2|G5:4 E5:2 G5:2|F#5:3 E5:1 C#5:2 A#4:2|C#5:2 E5:2 F#5:2 A#5:2|B5:4 A5:2 F#5:2|D#5:1 F#5:1 A5:1 F#5:1 B5:2 -:2'))
def song(D,nm,night=0):
    bpm=120;B=128;PZ=T(45);BA=T(32);TU=T(58);CL=T(71);BN_=T(70);DR=T(0,128);GT=T(27 if night else 25);XY=T(13);GL=T(9);ST=T(48);BR=T(61);TP=T(56);FL=T(73);MA=T(12)
    sw=lambda q:q+(.085 if abs(q%1-.5)<.01 else 0)
    for rep in(0,1):
        for b in range(32):
            t=rep*B+b*4;cs=D['ch'][b];C=b>=16;L=4/len(cs);l8=b%8==7
            for i,c in enumerate(cs):
                s0=t+i*L;root=N[CH[c][0]];r=root+24+(12 if root<4 else 0);tones=[N[x] for x in CH[c][1]];fif=r+((tones[2 if len(tones)<4 or c!='Cadd9' else 3]-root)%12)
                if night:   # 살금살금 걷는 저음
                    wk=[r+12,r+12,fif,r+12+((tones[1]-root)%12) if 0 else fif,r+12,r+10 if c in('Em','Am') else fif,fif,r+12]
                    for q in range(int(L*2)):BA.n(s0+sw(q*.5),.34 if q%2 else .45,wk[q%8],98 if q%2==0 else 78,.003)
                    for q in((0,2.5) if L>2 else (0,)):TU.n(s0+q,.3,r+(12 if r<30 else 0),70,.004)
                else:       # 쿵짝
                    for q in range(int(L)):
                        if q%2==0:BA.n(s0+q,.75,(r if q%4==0 else fif),104,.003);TU.n(s0+q,.35,(r if q%4==0 else fif)+(12 if r<30 else 0),66,.004)
                    if C:BA.n(s0+L-.5+.04,.3,fif,76,.003)
                v=voice(c,59,76)
                for q in range(int(L)):
                    if q%2==1 or C:
                        for p in v[:4]:PZ.n(s0+q+(0 if q%2 else .5+.04),.25,p,80 if q%2 else 58,.004)
                if night:
                    for q in range(int(L*2)):PZ.n(s0+q*.5,.2,v[(q*2)%len(v)]+12,46 if q%2 else 58,.003)
                g=voice(c,57,76)[-4:]
                for q in range(int(L*2)):
                    a=q%4 in(1,2,3) if C else q%2==1
                    if a:
                        for j,p in enumerate(g):GT.n(s0+sw(q*.5)+j*.007,.16,p,64 if q%2 else 50,.003)
                for p in voice(c,60,78)[-4:]:ST.n(s0,L*.98,p,(74 if C else 50),.01)
                if C:
                    for q in((0,.75,2.5) if L>2 else (0,)):
                        for p in voice(c,55,71)[:4]:BR.n(s0+q,.26,p,96 if q==0 else 84,.004)
                elif b%4==3:
                    for p in voice(c,58,74)[:3]:BR.n(s0+L-.5,.2,p,88,.003)
            q0=t
            for nt,d in (D['B'][b-16] if C else D['A'][b]):
                if nt:
                    p=m(nt);du=d*.5*(.9 if C else .62 if d<3 else .88)
                    lead=BN_ if (night and not C) else CL
                    lead.n(sw(q0),du,p-(12 if night and not C else 0),100,.006);(MA if not night else XY).n(sw(q0),.2,p,64,.004)
                    if C:FL.n(q0,du,p+(12 if p<84 else 0),74,.006);TP.n(q0,du*.9,p-(0 if p<80 else 12),84,.006)
                    XY.n(sw(q0),.2,p+12,74,.003)
                    if d>=2:GL.n(sw(q0),.4,p+12,60,.004)
                q0+=d*.5
            # 북
            K=[0,2] if not C else [0,1.5+.04,2,3.5+.04];SN=[1,3]
            for k in K:DR.n(t+k,.1,36,104,.002)
            for k in SN:DR.n(t+k,.1,(37 if not C else 38),92 if not C else 100,.002);DR.n(t+k,.1,39,46 if not C else 62,.004)
            for q in range(8):
                if l8 and q>5:continue
                DR.n(t+sw(q*.5),.1,42 if q%4!=3 or not C else 46,(66 if q%2==0 else 48),.002);DR.n(t+sw(q*.5),.1,70 if not night else 69,38 if q%2 else 50,.003)
            if b%2==1 and not l8:DR.n(t+2.5+.04,.1,76,56,.003);DR.n(t+3.5+.04,.1,77,60,.003)
            if l8:
                for i,(q,n) in enumerate(((2.5,38),(3,45),(3.25,47),(3.5,48),(3.75,38))):DR.n(t+q,.2,n,84+i*6,.002)
            if b%8==0:DR.n(t,2,49,96 if C or b==0 else 70,.002)
            if night and b%4==2:DR.n(t+3,.5,56,40,.002)
    from concurrent.futures import ThreadPoolExecutor
    AL=dict(PZ=PZ,BA=BA,TU=TU,CL=CL,BN=BN_,DR=DR,GT=GT,XY=XY,GL=GL,ST=ST,BR=BR,TP=TP,FL=FL,MA=MA)
    AL={k:v for k,v in AL.items() if v.e}
    with ThreadPoolExecutor(3) as ex:w=dict(ex.map(lambda q:(q[0],q[1].wav(nm+q[0],bpm)),AL.items()))
    n1=int(round(B*60/bpm*SR));nt=n1*2+SR*3;rv=lambda a,b=.5:Reverb(a,.5,b,.88,1)
    fx=dict(PZ=[HighpassFilter(150),PeakFilter(2200,3,.8),Compressor(-20,2.5,5,100),rv(.4,.2)],BA=[HighpassFilter(40),PeakFilter(900,3,.8),Compressor(-20,3,8,100),Gain(-2)],TU=[HighpassFilter(45),LowpassFilter(1800)],CL=[HighpassFilter(200),PeakFilter(1800,2,.8),Compressor(-20,2,12,120),rv(.45,.2)],BN=[HighpassFilter(110),PeakFilter(1200,3,.8),Compressor(-20,2,12,120),rv(.45,.2)],
     DR=[Compressor(-16,3,12,90),LowShelfFilter(80,1.5),HighShelfFilter(6500,4),rv(.25,.1)],GT=[HighpassFilter(260),Compressor(-22,3,4,90),HighShelfFilter(4000,3),rv(.3,.13)],XY=[HighpassFilter(400),rv(.4,.2)],GL=[rv(.6,.32)],ST=[HighpassFilter(220),HighShelfFilter(6000,2),rv(.7,.32)],BR=[HighpassFilter(180),Compressor(-18,3,6,90),rv(.45,.2)],TP=[HighpassFilter(240),Compressor(-18,3,8,90),rv(.5,.24)],FL=[HighpassFilter(300),rv(.5,.26)],MA=[HighpassFilter(200),rv(.4,.18)])
    rms=dict(PZ=-23,BA=-19.5,TU=-27,CL=-21,BN=-20,DR=-19.5,GT=-29,XY=-30,GL=-35,ST=-27.5,BR=-26.5,TP=-25,FL=-28,MA=-28);pan=dict(GT=.3,PZ=-.2,XY=.25,GL=.35,FL=-.25,BR=.12,MA=-.3);o={}
    for k,x in w.items():
        y=Pedalboard(fx[k])(fit(x,nt),SR);y=y*10**(rms[k]/20)/max(np.sqrt((y[:,:n1*2]**2).mean()),1e-6);p=pan.get(k,0);y=y*np.array([[min(1,1-p)],[min(1,1+p)]]);o[k]=y[:,n1:n1*2+int(.4*SR)]
    z=lambda ks:sum(o[k] for k in ks if k in o)
    S=dict(a=z(['PZ','BA','TU','CL','BN','MA']),b=z(['DR','GT']),c=z(['XY','GL','ST','BR','TP','FL']));al=sum(S.values());g=1.6/np.abs(al).max();lim=lambda x:np.tanh(x*g*1.05)*.86
    for k,x in S.items():write(nm+k,lim(x),n1,'104k')
    wavfile.write(f'mu/{nm}_mix.wav',SR,(np.clip(lim(al),-1,1).T*32767).astype(np.int16));return n1/SR
def letter():
    bpm=72;P=T(0);S=T(48);C=T(42);pr='Cadd9|D/C|Bm|Em7|Cadd9|D|G|G7|Cadd9|D|B7|Em7|Am7|D7|G|Dsus D'.split('|')
    ml=mel('E5:3 D5:1 C5:2 E5:2|F#5:3 E5:1 D5:2 A5:2|A5:3 F#5:1 D5:4|G5:3 E5:1 B4:4|E5:3 D5:1 C5:2 G5:2|F#5:2 G5:2 A5:2 C6:2|B5:6 G5:2|-:2 D5:2 B4:2 G5:2|E5:3 D5:1 C5:2 E5:2|F#5:3 G5:1 A5:2 F#5:2|B5:3 A5:1 F#5:2 D#5:2|G5:4 E5:2 D5:2|C5:3 B4:1 A4:2 E5:2|D5:3 C5:1 B4:2 A4:2|G4:8|-:4 B4:2 D5:2')
    for rep in(0,1):
        for b,cc in enumerate(pr):
            t=(rep*16+b)*4;cs=cc.split();P.cc(t-.02 if t else 0,64,0);P.cc(t+.06,64,127);c=cs[0];r=N[CH[c][0]]+36-(12 if N[CH[c][0]]>7 else 0);v=voice(c,52,67);f=[r,r+7,v[0],v[1],v[2],v[1],v[0],v[1]]
            for i,p in enumerate(f):P.n(t+i*.5,.6,p,43+(10 if i==0 else 0)+R.randint(-4,4),.012)
            q=t
            for n,d in ml[b]:
                if n:P.n(q+.015,d*.5,m(n),73+R.randint(-5,6),.014)
                q+=d*.5
            if b>=4:
                for p in voice(c,55,72)[-3:]:S.n(t,4.05,p,44,.02)
                C.n(t,3.9,r+12,46,.02)
    n1=int(round(64*60/bpm*SR));nt=n1*2+SR*3;f=dict(P=[HighShelfFilter(3500,5),HighpassFilter(45),Compressor(-24,2,12,200),Reverb(.7,.55,.27,.85,1)],S=[HighpassFilter(200),LowpassFilter(5500),Reverb(.85,.5,.42,.7,1)],C=[LowpassFilter(4000),Reverb(.8,.5,.35,.7,1)]);o=0
    for k,x,l in(('P',P,-20),('S',S,-30),('C',C,-30)):
        y=Pedalboard(f[k])(fit(x.wav('pp'+k,bpm),nt),SR);o=o+y*10**(l/20)/np.sqrt((y**2).mean())
    o=o[:,n1:n1*2+int(.4*SR)];o=o/np.abs(o).max()*.8;write('pno',o,n1,'96k');return n1/SR
if __name__=='__main__':
    k=sys.argv[1];x=dict(d=lambda:song(DAY,'d'),n=lambda:song(NIGHT,'n',1),p=letter)[k]();json.dump(x,open(f'snd/loop_{k}.json','w'));print(k,x)
