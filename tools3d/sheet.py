import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'?.png'));I=[Image.open(x).convert('RGB') for x in f];n=int(sys.argv[2]) if len(sys.argv)>2 else len(I)
w,h=I[0].size;W=Image.new('RGB',(w*n,h*((len(I)+n-1)//n)))
for i,m in enumerate(I):W.paste(m,(i%n*w,i//n*h))
W.save('v.png')
