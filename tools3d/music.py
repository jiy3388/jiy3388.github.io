import mido,numpy as np,subprocess,random,json,sys
from pedalboard import *
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
SR=44100;SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3';R=random.Random(7)
N={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
def m(s):return N[s[:-1]]+12*(int(s[-1])+1)
CH={'G':('G',['G','B','D']),'A':('A',['A','C#','E']),'F#m':('F#',['F#','A','C#']),'Bm':('B',['B','D','F#']),'D':('D',['D','F#','A']),'Em':('E',['E','G','B']),'F#7':('F#',['F#','A#','C#','E']),'A/C#':('C#',['A','C#','E']),'D/F#':('F#',['D','F#','A']),'Bm/A':('A',['B','D','F#']),'Gadd9':('G',['G','A','B','D']),'Asus':('A',['A','D','E'])}
VA=['Gadd9','A','F#m','Bm','Gadd9','A','D','D/F#','Gadd9','A','F#m','Bm','Em','F#7','Bm','Asus A']
VB=['G','A','D A/C#','Bm','G','A','F#m','Bm','G','A','D A/C#','Bm A','Em','F#m','G','Asus A']
PROG=[c.split() for c in VA+VB]
MA=[[(0,2),('D5',1),('D5',1),('D5',2),('B4',2)],[('C#5',3),('B4',1),('A4',4)],[(0,2),('C#5',1),('C#5',1),('C#5',2),('A4',2)],[('B4',3),('A4',1),('F#4',4)],[(0,2),('B4',1),('B4',1),('D5',2),('E5',2)],[('E5',3),('D5',1),('C#5',4)],[('D5',6),('A4',2)],[('A4',4),(0,4)],
 [(0,2),('D5',1),('D5',1),('D5',2),('B4',2)],[('C#5',3),('B4',1),('A4',2),('C#5',2)],[(0,2),('C#5',1),('C#5',1),('E5',2),('C#5',2)],[('D5',3),('C#5',1),('B4',4)],[(0,2),('E5',1),('E5',1),('G5',2),('F#5',2)],[('E5',3),('C#5',1),('A#4',4)],[('B4',2),('C#5',2),('D5',2),('F#5',2)],[('E5',8)]]
MB=[[('B4',3),('A4',1),('B4',2),('D5',2)],[('C#5',3),('B4',1),('A4',2),('E5',2)],[('F#5',3),('E5',1),('E5',2),('C#5',2)],[('D5',4),('B4',2),('A4',2)],[('B4',3),('A4',1),('B4',2),('D5',2)],[('E5',3),('D5',1),('C#5',2),('E5',2)],[('F#5',4),('C#5',2),('F#5',2)],[('F#5',2),('E5',1),('D5',5)],
 [('B4',3),('A4',1),('B4',2),('D5',2)],[('C#5',3),('B4',1),('A4',2),('E5',2)],[('F#5',3),('G5',1),('A5',2),('E5',2)],[('F#5',4),('E5',2),('C#5',2)],[('G5',3),('F#5',1),('E5',2),('B4',2)],[('A5',3),('G5',1),('F#5',2),('C#5',2)],[('D5',2),('E5',2),('F#5',2),('G5',2)],[('A5',4),('E5',2),('A4',2)]]
class T:
    def __init__(s,prog,bank=0):s.e=[];s.prog=prog;s.bank=bank
    def n(s,t,d,p,v,h=.006):   # t,d 박(4분음표)
        t=max(0,t+R.gauss(0,h)*2);s.e.append((t,1,p,int(np.clip(v+R.gauss(0,3),1,127))));s.e.append((t+max(.05,d),0,p,0))
    def cc(s,t,c,v):s.e.append((t,2,c,int(v)))
    def wav(s,name,bpm,gain=.6):
        f=mido.MidiFile(ticks_per_beat=960);k=mido.MidiTrack();f.tracks.append(k);k.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
        c=9 if s.bank==128 else 0;k.append(mido.Message('program_change',channel=c,program=s.prog));last=0
        for t,ty,a,b in sorted(s.e,key=lambda x:(x[0],x[1])):
            q=int(t*960);d=q-last;last=q
            k.append(mido.Message('control_change',channel=c,control=a,value=b,time=d) if ty==2 else mido.Message('note_on' if ty else 'note_off',channel=c,note=a,velocity=b,time=d))
        f.save(f'mu/{name}.mid');subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g',str(gain),'-r',str(SR),'-F',f'mu/{name}.wav',SF,f'mu/{name}.mid'],check=True,capture_output=True)
        return wavfile.read(f'mu/{name}.wav')[1].astype(np.float32).T/32768
def voice(ch,lo,hi):
    o=[]
    for n in CH[ch][1]:
        for k in range(1,8):
            p=N[n]+12*k
            if lo<=p<=hi:o.append(p)
    return sorted(o)
def fit(x,n):
    y=np.zeros((2,n),np.float32);k=min(n,x.shape[1]);y[:,:k]=x[:,:k];return y
def run():
    bpm=134;B=32*4;tot=B*2+8;P=T(0);BS=T(33);DR=T(0,128);GT=T(27);ST=T(48);LD=T(48);BR=T(61);PL=T(0);GL=T(11)
    for rep in(0,1):
        for b in range(32):
            t=rep*B+b*4;cs=PROG[b];C=b>=16;last8=b%8==7
            seg=[(t+i*4/len(cs),4/len(cs),c) for i,c in enumerate(cs)]
            for s0,L,c in seg:
                root=N[CH[c][0]];br=root+24+(12 if root<4 else 0)
                v=voice(c,59,74)
                # 피아노: 통통 튀는 8분 당김음
                pat=[(0,.7),(.75,.5),(1.5,.45),(2.5,.5),(3.25,.45)] if not C else [(0,.45),(.5,.4),(1,.45),(1.5,.7),(2.5,.45),(3,.4),(3.5,.4)]
                for q,d in pat:
                    if q<L:
                        for p in v[:4]:P.n(s0+q,d,p,(62 if not C else 74)+(8 if q in(0,1.5) else 0),.004)
                # 베이스
                bp=[(0,.45,0),(.75,.2,0),(1.5,.45,0),(2,.3,12),(2.5,.4,0),(3.25,.2,7),(3.5,.4,0)] if not C else [(q*.5,.4,12 if q in(3,6) else 0) for q in range(8)]
                for q,d,o in bp:
                    if q<L:
                        o=o if (o!=7 or c!='F#7') else 0;BS.n(s0+q,d,br+o,96 if q in(0,2.5) else 84,.003)
                # 기타: 뮤트 커팅
                gv=voice(c,62,79)[-4:]
                for q in range(int(L*4)):
                    acc=q%8 in(2,3,6) if not C else q%4 in(2,)
                    if acc or R.random()<.35:
                        for j,p in enumerate(gv):GT.n(s0+q*.25+j*.006,.22 if acc else .07,p,(70 if acc else 38),.003)
                # 현: 지속음 + 안쪽 움직임
                sv=voice(c,62,78)
                for p in sv[-4:]:ST.n(s0,L*.99,p,58 if not C else 74,.01)
                if C:
                    for q in((0,1.5) if L>2 else(0,)):
                        for p in voice(c,57,71)[:4]:BR.n(s0+q,.32,p,92 if q==0 else 84,.004)
            q0=t
            for nt,d in (MB[b-16] if C else MA[b]):
                if nt:
                    p=m(nt)
                    if C:
                        LD.n(q0,d*.5*.97,p,96,.006);LD.n(q0,d*.5*.97,p+12,84,.006);PL.n(q0,d*.5*.95,p+12,88,.004);PL.n(q0,d*.5*.95,p,80,.004)
                    else:PL.n(q0,d*.5*.95,p,92,.006);PL.n(q0,d*.5*.95,p+12,60,.006)
                    if C and d>=2 and b%2==0:GL.n(q0,.4,p+12,46)
                q0+=d*.5
            # 드럼
            K=[0,1.75,2.5] if not C else [0,1,2,2.75,3]
            if b%4==3:K=K+[3.5]
            for k in K:DR.n(t+k,.1,36,108,.002)
            for k in(1,3):DR.n(t+k,.1,38,106,.002);DR.n(t+k,.1,40,60,.002)
            if C:
                for k in(1,3):DR.n(t+k,.1,39,58,.004)
            for q in range(16):
                if last8 and q>=10:continue
                v=(78 if q%4==0 else 58 if q%2==0 else 30);n=46 if (C and q%4==2) else 42
                if q%2==0 or not C or R.random()<.5:DR.n(t+q*.25,.1,n,v,.002)
            if not C and R.random()<.6:DR.n(t+2.25,.1,38,34)
            for q in range(8):DR.n(t+q*.5+(.02 if q%2 else 0),.1,70 if C else 82,34 if q%2 else 48)
            if last8:
                for i,(q,n) in enumerate(((2.5,38),(2.75,38),(3,48),(3.25,47),(3.5,45),(3.75,41))):DR.n(t+q,.2,n,82+i*6,.002)
            if b in(0,8,16,24):DR.n(t,2,49,104 if C or b==0 else 80,.002)
            if b==20 or b==28:DR.n(t,2,57,90,.002)
    def g(t,n):return t.wav(n,bpm)
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as ex:w=dict(ex.map(lambda q:(q[0],g(q[1],q[0])),dict(P=P,BS=BS,DR=DR,GT=GT,ST=ST,LD=LD,BR=BR,PL=PL,GL=GL).items()))
    n1=int(round(B*60/bpm*SR));nt=n1*2+SR*3
    fx=dict(P=[HighpassFilter(140),Compressor(-20,2.5,8,120),HighShelfFilter(3500,6),Reverb(.35,.6,.14,.9,1)],BS=[HighpassFilter(42),LowShelfFilter(80,-2),Compressor(-22,4,8,90),Distortion(6),LowpassFilter(3800),LowShelfFilter(90,2.5),Gain(-6)],
     DR=[Compressor(-16,3.5,14,80),LowShelfFilter(75,1),PeakFilter(400,-3,1),HighShelfFilter(6000,6),Reverb(.18,.7,.07,.95,1)],GT=[HighpassFilter(280),Compressor(-22,3,4,90),PeakFilter(2600,2.5,.9),Chorus(.7,.15,8,.0,.25),Delay(60/bpm*.75,.18,.13),Reverb(.3,.6,.12,.9,1)],
     ST=[HighpassFilter(220),HighShelfFilter(6500,2),Reverb(.7,.5,.3,.8,1)],LD=[HighpassFilter(260),PeakFilter(3000,2,.8),Compressor(-20,2,15,150),Reverb(.65,.5,.26,.85,1)],BR=[HighpassFilter(200),Compressor(-18,3,6,90),Reverb(.4,.5,.18,.85,1)],PL=[HighpassFilter(200),PeakFilter(2500,2,.8),HighShelfFilter(4500,5),Compressor(-20,2.5,6,120),Delay(60/bpm*.75,.2,.12),Reverb(.5,.5,.2,.85,1)],GL=[Reverb(.6,.4,.3,.8,1)])
    rms=dict(P=-23,BS=-19.5,DR=-17.5,GT=-27,ST=-27,LD=-22.5,BR=-26,PL=-22,GL=-34);o={}
    for k,x in w.items():
        y=Pedalboard(fx[k])(fit(x,nt),SR);r=np.sqrt((y[:,:n1*2]**2).mean());y=y*10**(rms[k]/20)/max(r,1e-6);pan=dict(GT=.28,P=-.14,GL=.3,BR=.1).get(k,0);y=y*np.array([[min(1,1-pan)],[min(1,1+pan)]]);o[k]=y[:,n1:n1*2+int(.4*SR)]   # 두 번째 바퀴만 쓴다
    # 킥에 맞춘 미세한 눌림
    tt=np.arange(o['P'].shape[1])/SR*bpm/60;duck=1-.28*np.exp(-(tt%1)*5.5)
    for k in('P','BS','ST','GT'):o[k]=o[k]*duck
    S=dict(s1=o['P']+o['BS']+o['PL']*.9,s2=o['DR']+o['GT'],s3=o['ST']+o['LD']+o['BR']+o['GL']);allm=sum(S.values());pk=np.abs(allm).max();g=1.75/pk
    lim=lambda x:np.tanh(x*g*1.05)*.86
    for k,x in S.items():write(k,lim(x),n1)
    wavfile.write('mu/mix.wav',SR,(np.clip(lim(allm),-1,1).T*32767).astype(np.int16))
    return n1/SR
def write(k,x,n1,br='112k'):
    wavfile.write(f'mu/{k}_o.wav',SR,(np.clip(x,-1,1).T*32767).astype(np.int16));subprocess.run(['ffmpeg','-y','-v','error','-i',f'mu/{k}_o.wav','-b:a',br,f'snd/{k}.mp3'],check=True)
def piano():
    bpm=76;P=T(0);S=T(48);C=T(42);t=0
    pr=['Gadd9','A','F#m','Bm','Gadd9','A','D','D/F#','Gadd9','A','F#m','Bm','Em','A','D','D']
    ml=[[('B4',3),('A4',1),('B4',2),('D5',2)],[('C#5',6),('A4',2)],[(0,2),('C#5',2),('A4',2),('F#4',2)],[('B4',8)],[('B4',3),('A4',1),('B4',2),('D5',2)],[('E5',4),('C#5',4)],[('D5',8)],[(0,4),('F#5',2),('E5',2)],
        [('D5',3),('B4',1),('D5',2),('F#5',2)],[('E5',6),('C#5',2)],[('A4',2),('C#5',2),('E5',2),('C#5',2)],[('D5',8)],[('G5',3),('F#5',1),('E5',2),('B4',2)],[('C#5',4),('E5',4)],[('D5',8)],[(0,8)]]
    for rep in(0,1):
        for b,c in enumerate(pr):
            t=(rep*16+b)*4;r=N[CH[c][0]]+36-(12 if N[CH[c][0]]>8 else 0);v=voice(c,50,66);P.cc(t-.02 if t else 0,64,0);P.cc(t+.06,64,127)
            ar=[r,r+12]+v[-3:]+[v[-1]];
            for i,p in enumerate([r,r+7 if c!='F#7' else r+12,v[0],v[1],v[2] if len(v)>2 else v[1],v[1],v[0],v[1]]):P.n(t+i*.5,.6,p,44+(10 if i==0 else 0)+R.randint(-4,4),.012)
            q=t
            for n,d in ml[b]:
                if n:P.n(q+.015,d*.5,m(n),74+R.randint(-5,6),.014)
                q+=d*.5
            if b>=4:
                for p in voice(c,55,72)[-3:]:S.n(t,4.05,p,44,.02)
                C.n(t,3.9,r+12,46,.02)
    n1=int(round(64*60/bpm*SR));nt=n1*2+SR*3
    f=dict(P=[HighShelfFilter(3500,5),HighpassFilter(45),Compressor(-24,2,12,200),Reverb(.7,.55,.27,.85,1)],S=[HighpassFilter(200),LowpassFilter(5500),Reverb(.85,.5,.42,.7,1)],C=[LowpassFilter(4000),Reverb(.8,.5,.35,.7,1)]);o=0
    for k,x,l in(('P',P,-20),('S',S,-30),('C',C,-30)):
        y=Pedalboard(f[k])(fit(x.wav('p'+k,bpm),nt),SR);o=o+y*10**(l/20)/np.sqrt((y**2).mean())
    o=o[:,n1:n1*2+int(.4*SR)];o=o/np.abs(o).max()*.8;write('piano',o,n1,'96k');return n1/SR
if __name__=='__main__':
    a,b=run(),piano();json.dump({'run':a,'piano':b},open('snd/loops.json','w'));print(a,b)
