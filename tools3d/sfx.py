import numpy as np,json,subprocess
from music import T,SR,Pedalboard,Reverb,HighpassFilter,LowpassFilter,Compressor,Distortion,HighShelfFilter
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
rs=np.random.RandomState(5)
def tt(d):return np.arange(int(d*SR))/SR
def nz(d,lo,hi,dec):t=tt(d);return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rs.randn(len(t)))*np.exp(-t*dec)
def drop(d,f0,f1,k,dec):t=tt(d);f=f1+(f0-f1)*np.exp(-t*k);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*dec)
def mixd(L,d):
    o=np.zeros(int(d*SR))
    for at,x,g in L:i=int(at*SR);n=min(len(x),len(o)-i);o[i:i+n]+=x[:n]*g
    return o
def gm(prog,notes,d,bank=0,name='x',gain=.8):
    k=T(prog,bank)
    for t,l,p,v in notes:k.n(t*2,l*2,p,v,0)
    x=k.wav('fx_'+name,120,gain).mean(0);x=x[:int(d*SR)];x=np.pad(x,(0,max(0,int(d*SR)-len(x))));return x/max(1e-6,np.abs(x).max())
def debris(n,d,lo=1500,hi=7000):
    o=np.zeros(int(d*SR))
    for _ in range(n):
        at=rs.beta(1.2,3)*d*.8;f=rs.uniform(lo,hi);t=tt(rs.uniform(.02,.07));c=(np.sin(2*np.pi*f*t)+rs.randn(len(t))*.6)*np.exp(-t*rs.uniform(60,140))*rs.uniform(.2,1);i=int(at*SR);m=min(len(c),len(o)-i);o[i:i+m]+=c[:m]
    return o/np.abs(o).max()
taiko=gm(116,[(0,.8,48,120)],.9,name='taiko');X={}
X['smash']=mixd([(0,drop(.3,190,48,30,11),1),(0,nz(.22,900,6500,26),1.1),(0,taiko,.55),(.012,debris(26,.42),.34)],.5)
X['boom']=mixd([(0,drop(.9,120,34,9,4.2),1.1),(0,taiko,.8),(0,nz(.6,60,700,7),.9)],1.0)
X['shatter']=mixd([(0,drop(1.1,130,32,8,3.4),1),(0,nz(.9,500,7000,5),.8),(.02,debris(110,1.5,1200,8000),.75),(0,taiko,.8)],1.7)
X['thud']=mixd([(0,drop(.35,130,45,18,10),1),(0,nz(.16,120,900,22),1),(.05,nz(.2,300,1800,18),.35)],.42)
X['ding']=gm(9,[(0,.5,74,105)],.7,name='ding')          # 글로켄슈필, 배율로 음을 올린다
X['pick']=gm(12,[(0,.2,86,100)],.32,name='pick')
X['good']=gm(11,[(0,.3,74,100),(.07,.3,78,104),(.14,.6,81,112)],.9,name='good')
X['bad']=gm(58,[(0,.16,53,100),(.17,.4,50,96)],.65,name='bad')
X['fever']=mixd([(0,gm(61,[(0,.14,62,112),(0,.14,66,112),(.15,.14,66,114),(.15,.14,69,114),(.3,.7,69,122),(.3,.7,74,122),(.3,.7,78,118)],1.2,name='fever'),.8),(.3,gm(0,[(0,1,49,112)],1.2,128,'cr'),.45)],1.5)
X['grow']=mixd([(0,np.concatenate([nz(.62,300,5000,0)*np.linspace(0,1,int(.62*SR))**2]),.5),(.62,taiko,.9),(.62,gm(61,[(0,.9,62,120),(0,.9,69,120),(0,.9,74,122)],1.2,name='grow'),.7),(.62,drop(.8,110,36,8,4),.8)],1.9)
t=tt(.36);X['whoosh']=sosfilt(butter(2,[500,2600],'band',fs=SR,output='sos'),rs.randn(len(t)))*np.sin(np.pi*t/.36)**2
X['step']=mixd([(0,drop(.09,150,70,40,40),.8),(0,nz(.08,300,2400,60),.7)],.1)
t=tt(1.6);X['riser']=sosfilt(butter(2,[400,4200],'band',fs=SR,output='sos'),rs.randn(len(t)))*(t/1.6)**2.4*.8+np.sin(2*np.pi*np.cumsum(90+240*(t/1.6)**2)/SR)*(t/1.6)**2*.35
X['star']=gm(11,[(0,.3,81,112),(.05,.5,88,108)],.8,name='star')
X['lose']=gm(0,[(0,1.6,50,84),(0,1.6,57,70),(.32,1.4,53,78),(.7,1.6,49,84)],2.2,name='lose')
X['stamp']=mixd([(0,drop(.2,170,60,30,18),1),(0,nz(.07,400,3000,45),.8),(.0,taiko,.3)],.3)
X['cheer']=mixd([(0,gm(126,[(0,3.2,60,115)],3.6,name='cheer')*np.minimum(1,tt(3.6)*4)*np.clip((3.6-tt(3.6))/1.4,0,1),1)],3.6)
X['tap']=mixd([(0,drop(.06,520,380,50,50),.9),(0,nz(.03,1500,6000,120),.4)],.07)
wet={'ding':.2,'good':.2,'star':.25,'fever':.2,'grow':.25,'shatter':.2,'boom':.15,'cheer':.1,'lose':.3}
lv=dict(smash=.92,boom=.95,shatter=.95,thud=.8,ding=.5,pick=.32,good=.6,bad=.5,fever=.7,grow=.85,whoosh=.4,step=.4,riser=.5,star=.5,lose=.7,stamp=.8,cheer=.6,tap=.4)
off={};S=[];p=.05
S.append(np.zeros(int(.05*SR)))
for k,x in X.items():
    x=np.asarray(x,np.float32)
    if k in wet:x=Pedalboard([Reverb(.5,.5,wet[k],.9,1)])(np.pad(x,(0,int(.3*SR))),SR)
    x=np.tanh(x/np.abs(x).max()*1.5)/np.tanh(1.5)*lv[k];f=min(len(x)//4,400);x[-f:]*=np.linspace(1,0,f);off[k]=[round(p,4),round(len(x)/SR,4)];g=np.zeros(int(.06*SR));S+= [x,g];p+=(len(x)+len(g))/SR
wavfile.write('mu/sfx.wav',SR,(np.concatenate(S)*32767).astype(np.int16));subprocess.run('ffmpeg -y -v error -i mu/sfx.wav -b:a 96k snd/sfx.mp3',shell=True,check=True)
t=tt(6);r=sosfilt(butter(1,[900,9000],'band',fs=SR,output='sos'),rs.randn(len(t)))*.35+sosfilt(butter(1,[150,700],'band',fs=SR,output='sos'),rs.randn(len(t)))*.3
n=int(5.5*SR);f=int(.45*SR);w=np.linspace(0,1,f);y=r[:n+f].copy();y[:f]=y[:f]*w+y[n:n+f]*(1-w);y=np.concatenate([y[:n],y[:int(.4*SR)]]);wavfile.write('mu/rain.wav',SR,(y/np.abs(y).max()*.6*32767).astype(np.int16));subprocess.run('ffmpeg -y -v error -i mu/rain.wav -b:a 64k snd/rain.mp3',shell=True,check=True)
json.dump(off,open('snd/sfx.json','w'));print(off)
