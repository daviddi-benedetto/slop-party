#!/usr/bin/env python3
"""Makes the Windows icon: the slime with the party hat. From 128 px up it is a photo of the 3D toy (img/icon/slime3d.js) with its Ray Gun, from 64 to 96 px the same toy without the gun, below that the drawings in js/ui/mark.js, which have fewer and thicker parts.
python3 desktop/icon.py            build icon.ico, icon.png and app/icon.png from img/icon/slime.png and mark.js
python3 desktop/icon.py --photo    take a new photo first (img/icon/shoot.mjs, needs only node, about 20 s)
python3 desktop/icon.py sheet.jpg  also paint a test sheet: every size on a dark and a light taskbar"""
import io,json,os,shutil,struct,subprocess,sys,tempfile
from PIL import Image,ImageChops,ImageEnhance,ImageFilter
here=os.path.dirname(os.path.abspath(__file__));web=os.path.dirname(here);sys.path.insert(0,os.path.join(web,'img/logo'));from raster import render
PHOTO=os.path.join(web,'img/icon/slime.png');CLOSE=os.path.join(web,'img/icon/slime-close.png');NAVY=(0x16,0x22,0x4a);SIZES=[16,20,24,32,40,48,64,72,96,128,144,256]   # 72, 96 and 144: taskbar and desktop on a 4K screen at 300% and 200%
def shrink(im,n):
    """Smaller without dark fringes: colours are weighed by how solid they are."""
    r,g,b,a=im.split();p=Image.merge('RGBA',[ImageChops.multiply(c,a) for c in(r,g,b)]+[a]).resize((n,n),Image.LANCZOS);d=p.load()
    for y in range(n):
        for x in range(n):
            r,g,b,a=d[x,y];d[x,y]=(min(255,r*255//a),min(255,g*255//a),min(255,b*255//a),a) if a else (0,0,0,0)
    return p
if '--photo' in sys.argv:
    tmp=tempfile.mkdtemp();raw=os.path.join(tmp,'photo.raw')
    for f,o in((PHOTO,[]),(CLOSE,['nogun'])):
        subprocess.run(['node','--import','./node.mjs','shoot.mjs',raw,'2048',*o],cwd=os.path.join(web,'img/icon'),check=True);shrink(Image.frombytes('RGBA',(2048,2048),open(raw,'rb').read()),1024).save(f,optimize=True)
    shutil.rmtree(tmp)
marks=json.loads(subprocess.run(['node','--input-type=module','-e','const m=await import(process.argv[1]);console.log(JSON.stringify([m.MARK_S,m.MARK_M,m.MARK_SVG]))',os.path.join(web,'js/ui/mark.js')],capture_output=True,text=True,check=True).stdout)
def drawn(n):
    k=max(1,round(256/n));return render(marks[0 if n<28 else 1 if n<40 else 2],n*k).resize((n,n),Image.BOX)
def sticker(edge,photo,N=1024):
    """The photo with the navy edge of the logo round it, edge = its width in 1/1024 of the picture."""
    im=Image.open(photo).convert('RGBA');im=im.crop(im.getbbox());k=(N-2*edge-8)/max(im.size);im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    c=Image.new('RGBA',(N,N));c.alpha_composite(im,((N-im.width)//2,(N-im.height)//2));rgb=ImageEnhance.Color(c.convert('RGB')).enhance(.95);rgb=ImageEnhance.Contrast(rgb).enhance(1.06);rgb.putalpha(c.getchannel('A'))
    # a round brush: blur the outline and cut it where the brush would end
    a=c.getchannel('A').point(lambda v:255 if v>60 else 0);m=a
    for _ in range(max(1,edge//4)):m=m.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3)).point(lambda v:max(0,min(255,(v-96)*4)))
    out=Image.new('RGBA',(N,N),NAVY+(0,));out.putalpha(m);out.alpha_composite(rgb);return out
full,mid,close=sticker(15,PHOTO),sticker(20,PHOTO),sticker(28,CLOSE)   # up to 96 px without the gun: the face needs the room
def picture(n):
    if n<64:return drawn(n)
    im=shrink(close if n<100 else mid if n<200 else full,n);return im.filter(ImageFilter.UnsharpMask(.7,45,0)) if n<200 else im
def entry(im):
    n=im.width
    if n==256:b=io.BytesIO();im.save(b,'PNG',optimize=True);return b.getvalue()
    px=im.transpose(Image.FLIP_TOP_BOTTOM).tobytes('raw','BGRA');mask=b'\0'*(((n+31)//32*4)*n);return struct.pack('<IiiHHIIiiII',40,n,n*2,1,32,0,len(px)+len(mask),0,0,0,0)+px+mask
P={n:picture(n) for n in SIZES};D=[entry(P[n]) for n in SIZES];o=6+16*len(SIZES);h=struct.pack('<HHH',0,1,len(SIZES))
for n,d in zip(SIZES,D):h+=struct.pack('<BBBBHHII',n%256,n%256,0,0,1,32,len(d),o);o+=len(d)
open(os.path.join(here,'icon.ico'),'wb').write(h+b''.join(D));print('icon.ico',o,'bytes,',len(SIZES),'sizes')
shrink(full,512).save(os.path.join(here,'icon.png'),optimize=True);P[256].save(os.path.join(here,'app/icon.png'),optimize=True)
for f in[a for a in sys.argv[1:] if a.endswith('.jpg')]:
    from PIL import ImageDraw
    c=Image.new('RGBA',(1200,700),(0x6f,0xb4,0xea,255));g=ImageDraw.Draw(c);c.alpha_composite(Image.open(os.path.join(here,'icon.png')).resize((440,440),Image.LANCZOS),(20,20));c.alpha_composite(P[256],(480,30));c.alpha_composite(P[144],(760,60));c.alpha_composite(P[96],(930,90));c.alpha_composite(P[64],(1050,110))
    other=['#2b7de9','#e8452c','#7b4be0','#f5b71f','#14a06f','#d8dce4'];y=330
    for bg in('#1d2027','#eef1f6'):
        for row in((16,20,24,32,40,48),(72,)):
            H=max(row)+22;g.rectangle((480,y,1200,y+H),fill=bg);x=494
            for i,n in enumerate(row if len(row)>1 else (72,)*5):
                c.alpha_composite(P[n],(x,y+(H-n)//2)) if len(row)>1 or i==2 else None
                if len(row)>1:x+=n+14
                if len(row)>1 or i!=2:q=other[i];g.rounded_rectangle((x,y+(H-n)//2,x+n-1,y+(H+n)//2-1),n//6,fill=q);g.ellipse((x+n*.3,y+H/2-n*.2,x+n*.7,y+H/2+n*.2),fill='#ffffff' if q!='#d8dce4' else '#2b7de9')
                x+=n+18
            y+=H
    c.convert('RGB').save(f,quality=90)
