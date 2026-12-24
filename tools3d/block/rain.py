import numpy as np,json,subprocess
from music import T,SR,Pedalboard,Reverb,HighpassFilter,LowpassFilter,Compressor,Distortion,HighShelfFilter
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
rs=np.random.RandomState(5)
def tt(d):return np.arange(int(d*SR))/SR
def nz(d,lo,hi,dec):t=tt(d);return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rs.randn(len(t)))*np.exp(-t*dec)
t=tt(6);r=sosfilt(butter(1,[900,9000],'band',fs=SR,output='sos'),rs.randn(len(t)))*.35+sosfilt(butter(1,[150,700],'band',fs=SR,output='sos'),rs.randn(len(t)))*.3
n=int(5.5*SR);f=int(.45*SR);w=np.linspace(0,1,f);y=r[:n+f].copy();y[:f]=y[:f]*w+y[n:n+f]*(1-w);y=np.concatenate([y[:n],y[:int(.4*SR)]]);wavfile.write('mu/rain.wav',SR,(y/np.abs(y).max()*.6*32767).astype(np.int16));subprocess.run('ffmpeg -y -v error -i mu/rain.wav -b:a 64k snd/rain.mp3',shell=True,check=True)
