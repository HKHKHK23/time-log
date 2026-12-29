# only on this branch: the pictures as one small file in the log
import base64,io,glob,sys
from PIL import Image
l=[Image.open(f).convert('RGB') for f in ('shots/390.png','shots/long.png','shots/after.png','shots/just.png','shots/320-light.png','shots/320-dark.png','shots/tidy.png')]
o=Image.new('RGB',(sum(i.width+10 for i in l),max(i.height for i in l)),'white');x=0
for i in l:o.paste(i,(x,0));x+=i.width+10
b=io.BytesIO();o.save(b,'JPEG',quality=70);t=base64.b64encode(b.getvalue()).decode()
for i in range(0,len(t),4000):print('IMG:'+t[i:i+4000])
