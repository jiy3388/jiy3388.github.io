import json,numpy as np,wave
SR=44100;info=json.load(open('info.json'));S=info['s'];TT=info['total'];N=int((TT+.05)*SR);out=np.zeros(N+SR*2);rng=np.random.default_rng(3)
def add(t,x,v=1):
    i=int(t*SR);out[i:i+len(x)]+=x[:len(out)-i]*v
def tt(d):return np.arange(int(d*SR))/SR
def osc(f,d,k='sq',to=None,dec=None):
    t=tt(d);fr=f*(np.power((to or f)/f,t/d));p=np.cumsum(fr)/SR
    w={'sq':np.sign(np.sin(2*np.pi*p))*.5,'tri':2*np.abs(2*(p%1)-1)-1,'saw':2*(p%1)-1,'sin':np.sin(2*np.pi*p)}[k]
    return w*np.exp(-t*(dec or 5/d))*np.minimum(1,t/.003)
def band(lo,hi,d,dec):
    n=int(d*SR);X=np.fft.rfft(rng.normal(size=n));f=np.fft.rfftfreq(n,1/SR);X[(f<lo)|(f>hi)]=0;x=np.fft.irfft(X,n);return x/np.abs(x).max()*np.exp(-tt(d)*dec)[:n]
kick=lambda:osc(150,.22,'sin',45,14);snare=lambda:band(900,7000,.18,22)*.7+osc(200,.18,'tri',140)*.4;hat=lambda:band(7000,15000,.05,70);boom=lambda:osc(110,.9,'sin',35,4)+band(80,2500,.9,9)*.6;whoosh=lambda d=.3:band(500,5000,d,1)*np.linspace(0,1,int(d*SR))**2
clap=lambda:band(1200,4000,.12,30)
mid=lambda n:440*2**((n-69)/12)
B=.4;stop0,stop1=S[9][0],S[10][0];mys=S[25][0];end=S[26][0]
# 음악: 처음은 살금살금, 딴짓에서 달리고, 멈칫에서 뚝 끊긴다
R=[45,45,41,43];beat=0;t=0
MEL=[69,72,76,72,74,72,69,67,65,69,72,69,71,74,71,67]
while t<TT-.01:
    b=round(t/B);bar=b//4%4;root=R[bar]
    quiet=t<S[1][0]-.01;off=stop0-.01<=t<S[12][0]-.01;m=mys-.01<=t<end-.01
    if quiet:
        add(t,osc(mid(root),.16,'tri'),.5);add(t+.2,osc(mid(root+12),.08,'tri'),.25);add(t+.2,hat(),.15)
    elif not off and not m and t<end+1.55:
        add(t,kick(),.9)
        if b%2:add(t,snare(),.55)
        for q in(0,.1,.2,.3):add(t+q,hat(),.16 if q!=.2 else .28)
        for q in(0,.1,.2,.3):add(t+q,osc(mid(root+(12 if q in(.1,.3) else 0)),.1,'saw',dec=18),.26)
        for q in(0,1):
            n=MEL[(b*2+q)%16];add(t+q*.2,osc(mid(n),.17,'sq',dec=12),.22);add(t+q*.2,osc(mid(n+12),.12,'sq',dec=16),.08)
    elif m:
        add(t,osc(mid(33),.38,'saw',dec=6),.3);add(t,osc(mid(57+(b%2)),.35,'tri',dec=7),.3)
    t+=B
add(S[1][0]-.35,whoosh(.35),.4);add(S[1][0],boom(),.5)
for i in range(2,9):add(S[i][0],clap(),.5);add(S[i][0]-.08,whoosh(.08),.25)
for i,x in((1,.25),(2,.1)):
    for k,f in enumerate((660,880)):add(S[i][0]+x+k*.06,osc(f*2,.12,'tri'),.4)
for k in range(3):add(S[3][0]+.17+k*.05,band(2500,6000,.05,50),.6)
add(S[5][0],osc(500,.25,'sin',1300),.4);add(S[6][0]+.15,osc(1318,.2,'tri'),.4)
for k,f in enumerate((500,430,500,430)):add(S[7][0]+.1+k*.08,osc(f,.08,'tri'),.4)
add(S[8][0]+.3,osc(1568,.12,'sq'),.25)
# 멈칫: 음악이 끊기고 삑삑, 심장 소리. 이어서 홱!
add(stop0,osc(1250,.09,'sq'),.5);add(stop0+.12,osc(1250,.14,'sq'),.5)
for q in(.32,.45):add(stop0+q,osc(70,.12,'sin',45,14),1)
add(stop1-.18,whoosh(.18),.7);add(stop1,boom(),1.1);add(stop1,osc(110,.6,'saw',65),.4)
x=S[11][0];add(x,band(300,3000,.1,25),.6)
for k in range(4):add(x+.1+k*.1,osc(1000,.03,'sq'),.12)
for k,f in enumerate((784,988,1319)):add(x+.42+k*.07,osc(f,.16,'sq'),.3)
add(x+.9,whoosh(.3),.4)
for i in range(12,18):add(S[i][0],boom(),.38);add(S[i][0],clap(),.4)
for i,n in((18,1),(19,2),(20,3)):
    add(S[i][0],boom(),.6)
    for k in range(n):add(S[i][0]+k*.11,osc(392-60*n,.12,'saw',300-60*n),.3)
for i in(21,22,24):
    add(S[i][0],osc(300,.2,'tri',900),.45);add(S[i][0]+.22,osc(900,.18,'tri',400),.35)
for q in(0,.2,.4,.6):add(S[23][0]+q,band(2200,2600,.1,14),.5)
add(mys,boom(),.8);add(end-.4,whoosh(.4),.8);add(end,boom(),1.2)
for k,f in enumerate((659,523,587,392)):add(end+1.6+k*.22,osc(f,.9,'sin',dec=4),.4)
for f in(220,277.2,330,440):add(end+1.6,osc(f,1.4,'tri',dec=3),.16)
out=out[:N];out=np.tanh(out*.95)*.89;out[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))
w=wave.open('a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes());print(len(out)/SR,np.abs(out).max())
