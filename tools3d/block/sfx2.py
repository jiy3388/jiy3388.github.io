import os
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
def slide(d,f0,f1,dec,h=(1,.3,.12)):
    t=tt(d);f=f0+(f1-f0)*(t/d);ph=2*np.pi*np.cumsum(f)/SR;return sum(g*np.sin(ph*(i+1)) for i,g in enumerate(h))*np.exp(-t*dec)*np.minimum(1,t*300)
X['bap']=mixd([(0,drop(.16,260,80,40,22),1),(0,nz(.07,700,5200,55),.9),(0,taiko[:int(.25*SR)]*np.exp(-tt(.25)*14),.4)],.3)      # 막기
X['mar']=gm(12,[(0,.4,67,112)],.6,name='mar')      # 막을 때마다 음이 올라간다(기준 G4)
X['toss']=sosfilt(butter(2,[700,3200],'band',fs=SR,output='sos'),rs.randn(int(.26*SR)))*np.sin(np.pi*tt(.26)/.26)**2
X['plane']=sosfilt(butter(2,[1400,6000],'band',fs=SR,output='sos'),rs.randn(int(.6*SR)))*np.sin(np.pi*tt(.6)/.6)**1.5*(.65+.35*np.sin(2*np.pi*17*tt(.6)))
X['good']=gm(9,[(0,.2,79,104),(.07,.5,86,112)],.7,name='good')
X['bad']=mixd([(0,slide(.34,520,210,5,(1,.6,.4,.25)),.8),(0,gm(56,[(0,.12,55,100),(.13,.4,51,100)],.6,name='bad'),.6)],.6)
X['spin']=mixd([(0,sosfilt(butter(2,[250,1900],'band',fs=SR,output='sos'),rs.randn(int(.5*SR)))*np.sin(np.pi*tt(.5)/.5)**1.4,1),(.40,drop(.25,300,90,30,20),.9),(.40,nz(.1,1500,6000,40),.6)],.75)
X['ready']=gm(11,[(0,.15,79,104),(.08,.15,83,108),(.16,.6,86,116)],.9,name='ready')
bn=[(0,.75,76),(.62,.75,72),(1.24,.75,74),(1.86,1.6,67)]
X['bell']=gm(14,[(t,d+.6,p-12,108) for t,d,p in bn],4.2,name='bell')
X['stamp']=mixd([(0,drop(.2,170,60,30,18),1),(0,nz(.07,400,3000,45),.8),(0,taiko,.3)],.3)
X['paper']=mixd([(at,nz(.09,2200,9000,35)*g,1) for at,g in((0,.6),(.05,.9),(.11,.5),(.2,1.),(.27,.45))],.45)
X['boing']=mixd([(0,slide(.4,180,420,7,(1,.5,.35,.2,.15))*(1+.5*np.sin(2*np.pi*26*tt(.4))),1)],.42)
X['step']=mixd([(0,drop(.08,170,80,40,42),.7),(0,nz(.05,500,3200,70),.6)],.1)
X['tap']=mixd([(0,drop(.06,520,380,50,50),.9),(0,nz(.03,1500,6000,120),.4)],.07)
X['tick']=gm(115,[(0,.1,76,100)],.16,name='tick')
X['star']=gm(11,[(0,.3,81,112),(.05,.5,88,108)],.8,name='star')
X['soft']=gm(10,[(0,.9,79,96)],1.4,name='soft')      # 받아들일 때: 오르골(기준 G5)
X['win']=mixd([(0,gm(61,[(0,.14,67,112),(.15,.14,71,112),(.3,.14,74,114),(.45,.9,79,122),(.45,.9,74,116),(.45,.9,71,112)],1.5,name='win'),.8),(.45,gm(0,[(0,1,49,112)],1.2,128,'cr'),.4)],1.7)
X['lose']=gm(57,[(0,.32,62,100),(.34,.32,61,98),(.68,.32,60,98),(1.02,1.0,59,104)],2.1,name='lose')
X['cheer']=mixd([(0,gm(126,[(0,3.0,60,115)],3.4,name='cheer')*np.minimum(1,tt(3.4)*4)*np.clip((3.4-tt(3.4))/1.4,0,1),1)],3.4)
X['light']=mixd([(0,nz(.03,1500,6000,90),1),(0,drop(.12,240,120,30,30),.6),(.02,slide(.5,120,60,6,(1,.7,.5,.3)),.25)],.5)
wet=dict(mar=.16,good=.2,ready=.2,bell=.25,star=.25,soft=.35,win=.22,lose=.2,cheer=.1,spin=.08)
lv=dict(bap=.85,mar=.55,toss=.34,plane=.3,good=.48,bad=.5,spin=.7,ready=.5,bell=.62,stamp=.8,paper=.45,boing=.4,step=.3,tap=.4,tick=.4,star=.5,soft=.6,win=.75,lose=.6,cheer=.6,light=.5)
off={};S=[];p=.05
S.append(np.zeros(int(.05*SR)))
for k,x in X.items():
    x=np.asarray(x,np.float32)
    if k in wet:x=Pedalboard([Reverb(.5,.5,wet[k],.9,1)])(np.pad(x,(0,int(.3*SR))),SR)
    x=np.tanh(x/np.abs(x).max()*1.5)/np.tanh(1.5)*lv[k];f=min(len(x)//4,400);x[-f:]*=np.linspace(1,0,f);off[k]=[round(p,4),round(len(x)/SR,4)];g=np.zeros(int(.06*SR));S+= [x,g];p+=(len(x)+len(g))/SR
wavfile.write('mu/sfx.wav',SR,(np.concatenate(S)*32767).astype(np.int16));subprocess.run('ffmpeg -y -v error -i mu/sfx.wav -b:a 96k snd/sfx.mp3',shell=True,check=True)
json.dump(off,open('snd/sfx.json','w'));print(off)
