P=../ve/bin/python
($P cor.py view 01 & $P cor.py view 23 & $P cor.py view 4 & BACK=1 $P cor.py view 1 & wait) 2>&1 | grep -iE "error|line |^\{" | sort | uniq -c
$P -c "
from PIL import Image
f=['v_cor%d.png'%i for i in range(5)]+['v_corb1.png'];I=[Image.open(x).convert('RGB') for x in f];W=Image.new('RGB',(360*6,780))
for i,m in enumerate(I):W.paste(m,(i*360,0))
W.save('v.png')"
