#!/usr/bin/env python3
"""Draws the app icon from the game's own bear: asks the shared picture browser (port 8123) for the bear's face, sets it on an amber tile, writes app/icon.png and icon.ico."""
import base64,io,json,os,struct,sys,urllib.request
from PIL import Image,ImageDraw,ImageFilter
here=os.path.dirname(os.path.abspath(__file__));N=1024
JS=r"""(async()=>{const THREE=await import('three'),{RoomEnvironment}=await import('/vendor/addons/RoomEnvironment.js'),kit=await import('/js/kit.js'),B=(await import('/js/characters/Bear.js')).default;
const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(1024,1024);r.setClearColor(0,0);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.2;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
const s=new THREE.Scene();s.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;s.environmentIntensity=.65;
const sun=new THREE.DirectionalLight(0xffe9c8,3.2);sun.position.set(-2.2,4.4,-3.6);sun.target.position.set(0,1.1,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1.2,right:1.2,top:1.2,bottom:-1.2,near:1,far:10});sun.shadow.radius=5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.015;
const rim=new THREE.DirectionalLight(0xffffff,3.4);rim.position.set(3,3.4,3.4);const rim2=new THREE.DirectionalLight(0xdfeaff,2);rim2.position.set(-3.4,1.6,2.6);s.add(sun,sun.target,rim,rim2,new THREE.HemisphereLight(0xffffff,0xd8c0a0,.5));
const c=B.build({team:0xef4b3f,kit});c.root.rotation.y=.22;c.parts.head.rotation.set(-.04,0,.07);s.add(c.root);c.root.updateMatrixWorld(true);
const b=new THREE.Box3().setFromObject(c.parts.head),m=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3()),R=Math.max(z.x,z.y)*.54,cam=new THREE.PerspectiveCamera(20,1,.1,30),d=R/Math.tan(10*Math.PI/180);cam.position.set(m.x,m.y+.22,-d);cam.lookAt(m.x,m.y-.03,0);r.render(s,cam);return r.domElement.toDataURL('image/png')})()"""
q=urllib.request.Request('http://127.0.0.1:8123',data=json.dumps({"url":"view.html?kind=char&id=Bear","w":64,"h":64,"steps":[{"js":JS}]}).encode())
a=json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q,timeout=240).read());u=(a.get('res') or [''])[0]
if not str(u).startswith('data:image/png'):sys.exit('no picture: '+json.dumps(a)[:600])
face=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
def tile(scale,dy):
    """An amber moulded tile with the head popping out over its top edge."""
    im=Image.new('RGBA',(N,N));m=Image.new('L',(N,N));box=(52,150,N-52,N-30);ImageDraw.Draw(m).rounded_rectangle(box,210,fill=255)
    edge=Image.new('RGBA',(N,N),(0xc4,0x7c,0x0e,255));im.paste(edge,(0,0),m)
    top=Image.new('L',(N,N));ImageDraw.Draw(top).rounded_rectangle((box[0],box[1],box[2],box[3]-44),205,fill=255)
    g=Image.new('RGBA',(1,N));[g.putpixel((0,y),tuple(int(p+(q-p)*y/N) for p,q in zip((0xff,0xd4,0x6a),(0xff,0xa8,0x1c)))+(255,)) for y in range(N)];im.paste(g.resize((N,N)),(0,0),top)
    w=int(N*scale);f=face.resize((w,w),Image.LANCZOS);x=(N-w)//2;sh=Image.new('RGBA',(N,N));sh.paste((90,48,10,150),(x,dy+24),f.getchannel('A'));sh=sh.filter(ImageFilter.GaussianBlur(26))
    lay=Image.new('RGBA',(N,N));lay.alpha_composite(sh);lay.alpha_composite(f,(x,dy))
    keep=Image.new('L',(N,N));k=ImageDraw.Draw(keep);k.rectangle((0,0,N,N//2),fill=255);keep.paste(255,(0,0),top)   # nothing hangs out below the tile
    lay.putalpha(Image.composite(lay.getchannel('A'),Image.new('L',(N,N)),keep));im.alpha_composite(lay);return im
big=tile(1.0,6);big.resize((256,256),Image.LANCZOS).save(os.path.join(here,'app/icon.png'))
def entry(n):
    im=big.resize((n,n),Image.LANCZOS)
    if n<=48:im=im.filter(ImageFilter.UnsharpMask(1,70,0))
    b=io.BytesIO()
    if n==256:im.save(b,'PNG');return b.getvalue()
    px=im.transpose(Image.FLIP_TOP_BOTTOM).tobytes('raw','BGRA');mask=b'\0'*(((n+31)//32*4)*n);return struct.pack('<IiiHHIIiiII',40,n,n*2,1,32,0,len(px)+len(mask),0,0,0,0)+px+mask
S=[16,20,24,32,40,48,64,128,256];D=[entry(n) for n in S];o=6+16*len(S);h=struct.pack('<HHH',0,1,len(S))
for n,d in zip(S,D):h+=struct.pack('<BBBBHHII',n%256,n%256,0,0,1,32,len(d),o);o+=len(d)
open(os.path.join(here,'icon.ico'),'wb').write(h+b''.join(D));print('icon.ico',o,'bytes')
if len(sys.argv)>1:
    c=Image.new('RGBA',(900,560),(0x8f,0xd0,0xf5,255));c.alpha_composite(big.resize((512,512),Image.LANCZOS),(20,24));x=560
    for n in(128,64,48,32,16):c.alpha_composite(big.resize((n,n),Image.LANCZOS),(x,60+(128-n)));x+=n+14
    c.convert('RGB').save(sys.argv[1],quality=90)
