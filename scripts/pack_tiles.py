# สร้างรูปชุดกล่อง 4/8/15/24 ใหม่ให้เป็นสี่เหลี่ยมจัตุรัส พื้นหลังไล่สีเดียวกัน กองกล่องวางบนพื้นระดับเดียวกัน
# วิธีใช้ (ในโฟลเดอร์โปรเจกต์): python3 scripts/pack_tiles.py  ⚠ อ่านจากรูปต้นฉบับเดิม ห้ามรันซ้ำบนรูปที่สร้างแล้ว
import sys
from PIL import Image, ImageFilter, ImageChops
import numpy as np
src='public/images/d'
S=345  # @3x square
out={}
for n in (4,8,15,24):
    im=np.asarray(Image.open(f'{src}/pack{n}@3x.webp').convert('RGB')).astype(float)
    h,w,_=im.shape
    s=im.sum(2)
    rows=np.where((s<740).any(1))[0]; y0,y1=rows[0]+6,rows[-1]-6
    # background per row: median of side strips inside tile
    bg=np.zeros_like(im)
    for y in range(h):
        strip=np.concatenate([im[y,8:30],im[y,w-30:w-8]])
        bg[y]=np.median(strip,0)
    d=np.abs(im-bg).max(2)
    d[:y0]=0; d[y1:]=0; d[:, :6]=0; d[:, -6:]=0
    cm=np.zeros_like(d,bool); cm[:, :40]=True; cm[:, -40:]=True
    rm=np.zeros_like(d,bool); rm[:y0+40]=True; rm[y1-40:]=True
    d[cm&rm]=0
    m=d>28
    ys,xs=np.where(m)
    by0,by1,bx0,bx1=ys.min(),ys.max(),xs.min(),xs.max()
    print(n,'product bbox',bx0,by0,bx1,by1, 'tile rows',y0,y1)
    mask=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    rgba=Image.fromarray(im.astype('uint8')).convert('RGBA'); rgba.putalpha(mask)
    crop=rgba.crop((bx0-2,by0-2,bx1+3,by1+3))
    out[n]=(crop,bg[y0+5,15],bg[y1-5,15])
# common gradient from tile top/bottom colors (average)
top=np.mean([o[1] for o in out.values()],0); bot=np.mean([o[2] for o in out.values()],0)
print('grad',top,bot)
for n,(crop,_,_) in out.items():
    for scale,suffix in ((1.5,'@3x'),(1.0,'')):
        Z=round(230*scale)
        t=np.linspace(0,1,Z)[:,None,None]
        g=(top*(1-t)+bot*t)*np.ones((Z,Z,3))
        canvas=Image.fromarray(g.astype('uint8')).convert('RGBA')
        maxw,maxh=0.80*Z,0.66*Z
        f=min(maxw/crop.width,maxh/crop.height)
        c=crop.resize((round(crop.width*f),round(crop.height*f)),Image.LANCZOS)
        x=(Z-c.width)//2; y=round(Z*0.83-c.height)
        # soft contact shadow
        sh=Image.new('RGBA',(Z,Z),(0,0,0,0))
        shadow=Image.new('L',(c.width,max(4,round(Z*0.03))),0)
        from PIL import ImageDraw
        ImageDraw.Draw(shadow).ellipse((0,0,shadow.width-1,shadow.height-1),fill=110)
        sm=Image.new('L',(Z,Z),0); sm.paste(shadow,(x,y+c.height-shadow.height//2))
        sm=sm.filter(ImageFilter.GaussianBlur(Z*0.02))
        canvas=Image.composite(Image.new('RGBA',(Z,Z),(120,80,40,255)),canvas,sm)
        canvas.alpha_composite(c,(x,y))
        rgb=canvas.convert('RGB')
        rgb.save(f'{src}/pack{n}{suffix}.webp',quality=86,method=6)
        rgb.save(f'{src}/pack{n}{suffix}.avif',quality=70)
