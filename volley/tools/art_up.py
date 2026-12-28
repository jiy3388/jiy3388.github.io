"""선수 그림(tools/art/player0~3.png)을 4배로 또렷하게 키워 tools/art/up0~3.png 로 둔다. 머리는 고품질, 몸은 빠른 모델.
쓰는 법: python3 art_up.py <Real-ESRGAN ncnn 모델 폴더>   (pip install ncnn pillow numpy)
모델: github.com/xinntao/Real-ESRGAN 의 realesrgan-ncnn-vulkan 묶음 안 models"""
import ncnn, numpy as np, sys, os
from PIL import Image
def load(n): net=ncnn.Net(); net.opt.use_vulkan_compute=False; net.opt.num_threads=int(os.environ.get('NT', 4)); net.load_param(f'{sys.argv[1]}/{n}.param'); net.load_model(f'{sys.argv[1]}/{n}.bin'); return net
FAST, FINE = load('realesr-animevideov3-x4'), load('realesrgan-x4plus-anime')
def up(net,a,T=160,P=12):
    H,W=a.shape[:2]; o=np.zeros((H*4,W*4,3),np.float32); q=np.pad(a,((P,P),(P,P),(0,0)),'edge')
    for y in range(0,H,T):
        for x in range(0,W,T):
            h,w=min(T,H-y),min(T,W-x); t=q[y:y+h+2*P,x:x+w+2*P]
            if t.min()>.97: o[y*4:(y+h)*4,x*4:(x+w)*4]=1; continue
            ex=net.create_extractor(); buf=np.ascontiguousarray(t.transpose(2,0,1)); mi=ncnn.Mat(t.shape[1],t.shape[0],3); [np.array(mi.channel(c),copy=False).__setitem__(slice(None),buf[c]) for c in range(3)]; ex.input('data',mi); r=np.array(ex.extract('output')[1]).transpose(1,2,0)
            o[y*4:(y+h)*4,x*4:(x+w)*4]=r[P*4:(P+h)*4,P*4:(P+w)*4]
    return np.clip(o,0,1)
if __name__ == '__main__':
    for i in range(4):
        d=os.path.dirname(os.path.abspath(__file__))+'/art/'; a=np.asarray(Image.open(f'{d}player{i}.png').convert('RGB')).astype(np.float32)/255; o=up(FAST,a)
        for x0,y0,x1,y1 in ((230,45,370,190),(590,45,745,280),(975,45,1110,280)): o[y0*4:y1*4,x0*4:x1*4]=up(FINE,a[y0:y1,x0:x1])
        Image.fromarray((o*255).astype('uint8')).save(f'{d}up{i}.png')
