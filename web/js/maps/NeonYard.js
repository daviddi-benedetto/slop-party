// Neon Yard: a container harbour at dusk. Two double-stacked canyons to wall-run, a tunnel block in the middle, a gantry crane over it, a ship for a north wall.
import {THREE,C,rbox,mesh,mat,matte,plastic,metal,glow,group,cyl,cylZ,ball,torus,tube,cone,lathe,extrude,canvasTex,bake} from './lean.js';
import {surface,normalFromHeight} from '../surfaces.js';
import {rng} from '../util.js';import {litGlass,puddleGeo} from './extras.js';
const PI=Math.PI,H=3.5,W=3.2;                                    // one container: 12 or 6 long, 3.5 high, 3.2 wide
const P={coral:0xd9553f,teal:0x1f8f8a,navy:0x3a66a8,cream:0xead9b5,amber:0xe8a02e,sage:0x7da06a,rose:0xcf7f86,rust:0xa24a32};
// the painted letters use the game's own font; pictures are drawn at once and repainted when it arrives
const gameFont=new FontFace('Lilita One',`url(${new URL('../../fonts/LilitaOne.ttf',import.meta.url)})`).load().then(f=>document.fonts.add(f)).catch(()=>{});
const plane=(w,h)=>new THREE.PlaneGeometry(w,h);
/* ---------- painted steel: one weathered texture, tinted per colour ---------- */
let wear;const paints={};
const wearTex=()=>wear||=canvasTex(1024,512,(g,w,h)=>{const r=rng(7);g.fillStyle='#f4f0ea';g.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){const x=r()*w,s=60+r()*160,y=r()*h,q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,r()<.5?'rgba(255,255,255,.20)':'rgba(150,130,120,.14)');q.addColorStop(1,'rgba(200,190,180,0)');g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2)}
 for(let i=0;i<70;i++){const x=r()*w,l=40+r()*r()*300,ww=2+r()*7,q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,'rgba(120,62,34,.42)');q.addColorStop(1,'rgba(120,62,34,0)');g.fillStyle=q;g.fillRect(x,0,ww,l)}
 let q=g.createLinearGradient(0,h*.72,0,h);q.addColorStop(0,'rgba(90,62,48,0)');q.addColorStop(1,'rgba(84,58,46,.42)');g.fillStyle=q;g.fillRect(0,0,w,h);
 for(let i=0;i<46;i++){const x=r()*w,y=r()<.5?r()*30:h-r()*46,s=2+r()*6;g.fillStyle='rgba(142,78,46,.6)';g.beginPath();g.ellipse(x,y,s,s*.6,r()*3,0,7);g.fill();g.fillStyle='rgba(255,246,232,.55)';g.fillRect(x-s,y-s*.75,s*1.6,2)}});
let steelW;const paint=c=>{if(paints[c])return paints[c];const o={map:wearTex(),roughness:.52,metalness:.05};steelW||=new THREE.MeshStandardMaterial({...o,vertexColors:true});const m=paints[c]=new THREE.MeshStandardMaterial({color:c,...o});m.same=steelW;return m};   // same: the packer paints all colours with one material
/** Pressed ribs facing +Z, w wide, h high, centred. */
function ribs(w,h,d=.09,pitch=.6){const n=Math.round(w/pitch),p=w/n,X=[],pos=[],uv=[];for(let i=0;i<n;i++){const x=-w/2+i*p;X.push([x,0],[x+p*.36,0],[x+p*.5,-d],[x+p*.86,-d])}X.push([w/2,0]);
 for(let i=0;i<X.length-1;i++){const [a,az]=X[i],[b,bz]=X[i+1],u=a/w+.5,U=b/w+.5;pos.push(a,-h/2,az,b,-h/2,bz,b,h/2,bz,a,-h/2,az,b,h/2,bz,a,h/2,az);uv.push(u,0,U,0,U,1,u,0,U,1,u,1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g}
/* ---------- stencils: 8 wide (0-7) and 8 square (8-15) in one atlas ---------- */
let atlas;function stencilMat(){if(atlas)return atlas;const t=canvasTex(1024,1024,drawStencils);atlas=new THREE.MeshStandardMaterial({roughness:.6,alphaTest:.45,polygonOffset:true,polygonOffsetFactor:-2,map:t});gameFont.then(()=>{drawStencils(t.image.getContext('2d'));t.needsUpdate=true});return atlas}
function drawStencils(g){g.clearRect(0,0,1024,1024);
 g.textAlign='center';g.textBaseline='middle';const F=(s)=>g.font=`${s}px "Lilita One",Fredoka,Arial Black,sans-serif`;
 const wide=(i,t,c,s=92)=>{g.fillStyle=c;F(s);g.fillText(t,(i%2)*512+256,(i>>1)*128+68,490)};
 wide(0,'PAW LINE','#fff1d6');wide(1,'DUCK & CO','#2e333d');wide(2,'BIG HONEY','#fff1d6');wide(3,'MARIGOLD','#fff1d6',84);wide(4,'SLP 4021 7','#fff1d6',62);wide(5,'MAX 30 TOYS','#2e333d',56);wide(6,'TOOT TOOT','#fff1d6');
 for(let i=0;i<9;i++){g.fillStyle=i%2?'#2e333d':'#ffb52e';g.beginPath();const x=512+i*64-32;g.moveTo(x,384+30);g.lineTo(x+64,384+30);g.lineTo(x+32,384+98);g.lineTo(x-32,384+98);g.fill()}g.clearRect(0,384+128,1024,512);g.clearRect(470,384,42,128);
 const at=(i,f)=>{g.save();g.translate((i%4)*256+128,512+(i>>2)*256+128);f();g.restore()};
 const num=(i,t)=>at(i,()=>{g.fillStyle='#fff1d6';F(190);g.fillText(t,0,8)});
 at(0,()=>{g.fillStyle='#fff1d6';g.beginPath();g.ellipse(0,38,62,50,0,0,7);g.fill();for(const [x,y] of [[-78,-10],[-30,-58],[30,-58],[78,-10]]){g.beginPath();g.ellipse(x,y,25,32,x/150,0,7);g.fill()}});
 at(1,()=>{g.strokeStyle='#fff1d6';g.lineWidth=20;g.lineCap='round';g.beginPath();g.arc(0,-74,20,0,7);g.moveTo(0,-52);g.lineTo(0,88);g.moveTo(-42,-24);g.lineTo(42,-24);g.moveTo(-84,20);g.quadraticCurveTo(-66,90,0,90);g.quadraticCurveTo(66,90,84,20);g.stroke()});
 at(2,()=>{g.fillStyle='#ffc53a';g.beginPath();for(let i=0;i<6;i++)g.lineTo(Math.cos(i*PI/3)*92,Math.sin(i*PI/3)*92);g.fill();g.fillStyle='#2e333d';F(120);g.fillText('H',0,6)});
 num(3,'07');num(4,'12');num(5,'03');num(6,'A');num(7,'B')}
function stencil(i,w,h){const g=plane(w,h),u=g.attributes.uv,s=i<8?[.5,.125,(i%2)*.5,1-((i>>1)+1)*.125]:[.25,.25,((i-8)%4)*.25,.5-(((i-8)>>2)+1)*.25];for(let k=0;k<4;k++)u.setXY(k,u.getX(k)*s[0]+s[2],u.getY(k)*s[1]+s[3]);const m=mesh(g,stencilMat());m.castShadow=false;return m}
/* ---------- the container ---------- */
function container(len,c,o={}){const g=group(),m=paint(c),dk=mat(C.charcoal,{rough:.6,metal:.3}),st=metal(0x9aa3ad),A=(geo,M,...p)=>g.add(mesh(geo,M,...p)),x=len/2,z=W/2;
 for(const sx of[-1,1])for(const sz of[-1,1]){A(rbox(.26,H-.1,.26,.06,1),m,sx*(x-.13),H/2,sz*(z-.13));if(!o.far)for(const y of[.13,H-.13])A(rbox(.34,.26,.34,.05,1),dk,sx*(x-.155),y,sz*(z-.155))}
 for(const y of[.11,H-.11]){for(const s of[-1,1]){A(rbox(len-.5,.2,.2,.05,1),m,0,y,s*(z-.1));A(rbox(.2,.2,W-.5,.05,1),m,s*(x-.1),y,0)}}
 A(ribs(len-.5,H-.36),m,0,H/2,z-.07);A(ribs(len-.5,H-.36),m,0,H/2,-z+.07,0,PI);A(ribs(len-.3,W-.3,.05,.8),m,0,H-.03,0,-PI/2);
 if(!o.open){A(ribs(W-.5,H-.36),m,-x+.07,H/2,0,0,-PI/2);if(o.far)A(ribs(W-.5,H-.36),m,x-.07,H/2,0,0,PI/2);else for(const s of[-1,1]){A(rbox(.1,H-.44,W/2-.3,.04,1),m,x-.09,H/2,s*(W/4-.13));for(const q of[.32,1.0]){A(cyl(.035,.035,H-.3,8),st,x+.0,H/2,s*q);for(const y of[.45,1.5,2.4,3.05])A(new THREE.BoxGeometry(.1,.1,.17),dk,x-.01,y,s*q);A(new THREE.BoxGeometry(.06,.07,.5),st,x+.05,1.35,s*(q-.12))}}}
 for(const s of o.sides||[1,-1]){const put=(i,w,h,px,py)=>{const d=stencil(i,w,h);d.position.set(s*px,py,s*(z-.055));if(s<0)d.rotation.y=PI;g.add(d)};
  if(o.logo!==undefined)put(o.logo,4.6,1.15,len>8?-1.2:.2,1.95);if(o.icon!==undefined)put(o.icon,1.7,1.7,len>8?-4.4:-1.9,1.95);if(len>8)put(4,1.7,.42,4.6,2.85);if(o.num!==undefined)put(o.num,1.5,1.5,4.3,1.55)}
 return g}
/* ---------- props ---------- */
const crate=(s=1.3,c=C.wood)=>{const g=group(mesh(rbox(s*.93,s*.93,s*.93,.03,1),matte(0x94592e),0,s/2,0)),m=matte(c),b=s*.15;for(const a of[0,1,2,3]){const q=group();for(const y of[b/2,s-b/2])q.add(mesh(rbox(s,b,.07,.02,1),m,0,y,s/2-.035));for(const x of[-1,1])q.add(mesh(rbox(b,s-.02,.08,.02,1),m,x*(s/2-b/2),s/2,s/2-.04));q.add(mesh(rbox(b*.9,s*1.05,.05,.02,1),m,0,s/2,s/2-.035,0,0,.75));q.rotation.y=a*PI/2;g.add(q)}g.add(mesh(rbox(s,.07,s,.02,1),m,0,s-.03,0));return g};
const reel=()=>{const g=group(),w=matte(C.wood),d=matte(C.darkwood);for(const s of[-1,1]){g.add(mesh(cylZ(1.05,1.05,.16,28),w,0,1.05,s*.55),mesh(torus(1.0,.06,28),d,0,1.05,s*.63),mesh(cylZ(.2,.2,.1,14),metal(),0,1.05,s*.66));for(let i=0;i<6;i++)g.add(mesh(cylZ(.05,.05,.06,8),metal(),Math.cos(i*PI/3)*.6,1.05+Math.sin(i*PI/3)*.6,s*.64))}
 for(let i=0;i<6;i++)g.add(mesh(torus(.72,.1,24),plastic(0x2a6f86),0,1.05,-.42+i*.168));return g};
const barrel=c=>{const g=group(mesh(lathe([[0,0],[.36,0],[.38,.04],[.36,.1],[.36,.32],[.39,.36],[.36,.4],[.36,.68],[.39,.72],[.36,.76],[.36,1.0],[.38,1.06],[.34,1.08],[.33,1.03],[0,1.03]],20),plastic(c)),mesh(cyl(.07,.07,.05,10),metal(),.17,1.05,0));return g};
const cone1=()=>group(mesh(rbox(.5,.07,.5,.03,1),matte(C.charcoal),0,.035,0),mesh(lathe([[.2,.06],[.055,.72],[.03,.74],[0,.74]],16),plastic(C.orange)),mesh(cyl(.105,.145,.17,16),matte(C.cream),0,.42,0));
const barrier=(c)=>{const s=new THREE.Shape([[-.36,0],[.36,0],[.36,.18],[.17,.42],[.13,1.02],[-.13,1.02],[-.17,.42],[-.36,.18]].map(p=>new THREE.Vector2(...p))),g=group(mesh(extrude(s,2.7,.04,2),surface('concrete',0xcfc4b4),0,.04,0,0,PI/2));for(const q of[-1,1]){const d=stencil(7,2.3,.36);d.position.set(0,.74,q*.215);d.rotation.set(-q*.07,q<0?PI:0,0,'YXZ');g.add(d)}for(const x of[-.8,.8])g.add(mesh(torus(.12,.03,14),metal(),x,1.08,0));return g};
const bollard=()=>group(mesh(lathe([[.34,0],[.36,.06],[.24,.14],[.2,.5],[.34,.62],[.36,.74],[.26,.84],[0,.86]],20),plastic(0x3a4350)),mesh(cyl(.262,.262,.08,18),plastic(C.amber),0,.3,0));
const lamp=()=>{const m=mat(0x38424d,{rough:.5,metal:.4});return group(mesh(cyl(.3,.36,.35,14),surface('concrete',0xc9bfb0),0,.17,0),mesh(cyl(.085,.11,5,12),m,0,2.7,0),mesh(tube([[0,5,0],[0,5.55,.1],[0,5.8,.55],[0,5.75,1.05]],.07,14),m),mesh(lathe([[.1,.22],[.16,.18],[.42,-.08],[.45,-.12],[.4,-.12]],20),plastic(P.teal),0,5.62,1.08),mesh(ball(.21,14),glow(0xffc980,3.2),0,5.47,1.08),mesh(rbox(.2,.5,.16,.03,1),plastic(C.amber),0,1.5,.12))};
function forklift(c){const g=group(),b=plastic(c),d=mat(0x2b3038,{rough:.7}),A=(q,m,...p)=>g.add(mesh(q,m,...p));A(rbox(1.15,.62,1.5,.14),b,0,.68,.15);A(rbox(1.18,.7,.5,.2),b,0,.86,.75);A(rbox(1.2,.16,1.0,.05),d,0,.4,.05);A(rbox(.5,.16,.45,.07),d,0,1.06,.2);A(rbox(.5,.5,.14,.07),d,0,1.32,.42,.15);
 for(const x of[-.5,.5]){A(rbox(.08,1.15,.08,.03,1),d,x,1.55,.62,.12);A(rbox(.08,1.15,.08,.03,1),d,x,1.55,-.42,-.1);A(rbox(.12,2.3,.12,.03,1),metal(0x6d7785),x*.62,1.25,-.72);A(rbox(.14,.05,1.1,.02,1),metal(),x*.6,.14,-1.3);for(const [z,r] of[[-.5,.36],[.68,.3]]){A(cyl(r,r,.26,20).rotateZ(PI/2),d,x*1.16,r,z);A(cyl(r*.5,r*.5,.28,14).rotateZ(PI/2),plastic(C.cream),x*1.16,r,z)}A(ball(.09,12),glow(0xffd9a0,2),x*.8,1.02,-.62)}
 A(rbox(1.16,.09,1.2,.04),b,0,2.12,.1);A(rbox(.86,.5,.07,.02,1),metal(0x6d7785),0,.5,-.82);A(cyl(.09,.1,.14,12),glow(C.orange,2),0,2.24,.3);A(torus(.17,.03,16),d,0,1.22,-.22,-.7);return g}
/* ---------- painted yard floor markings (50 x 42 m) ---------- */
const floorTex=()=>{const t=canvasTex(2048,1720,drawFloor);gameFont.then(()=>{drawFloor(t.image.getContext('2d'),2048,1720);t.needsUpdate=true});return t};
function drawFloor(g,w,h){g.clearRect(0,0,w,h);const r=rng(3),s=w/50,X=x=>(x+25)*s,Y=z=>(z+21)*s;
 for(let i=0;i<120;i++){const x=r()*w,y=r()*h,q=30+r()*150,f=g.createRadialGradient(x,y,0,x,y,q);f.addColorStop(0,r()<.45?'rgba(255,240,215,.13)':'rgba(48,42,46,.17)');f.addColorStop(1,'rgba(60,50,50,0)');g.fillStyle=f;g.fillRect(x-q,y-q,q*2,q*2)}
 for(let a=-25;a<=25;a+=5){g.fillStyle='rgba(45,38,40,.5)';g.fillRect(X(a)-2,0,4,h);g.fillStyle='rgba(255,240,220,.20)';g.fillRect(X(a)+2,0,2,h)}for(let a=-20;a<=20;a+=5){g.fillStyle='rgba(45,38,40,.5)';g.fillRect(0,Y(a)-2,w,4);g.fillStyle='rgba(255,240,220,.20)';g.fillRect(0,Y(a)+2,w,2)}
 g.lineCap='round';for(let i=0;i<14;i++){g.strokeStyle='rgba(38,34,38,.16)';g.lineWidth=11;const x=r()*w,y=r()*h,a=(r()<.7?0:1.5)+r()*.3,l=300+r()*500;for(const k of[0,44]){g.beginPath();g.moveTo(x-Math.sin(a)*k,y+Math.cos(a)*k);g.quadraticCurveTo(x+Math.cos(a)*l*.5+40,y+Math.sin(a)*l*.5+k,x+Math.cos(a)*l,y+Math.sin(a)*l+k);g.stroke()}}
 for(let i=0;i<22;i++){g.fillStyle='rgba(30,26,34,.26)';g.beginPath();g.ellipse(r()*w,r()*h,8+r()*34,6+r()*22,r()*3,0,7);g.fill()}
 const line=(x,z,X2,Z2,c='rgba(255,181,46,.86)',lw=.16)=>{g.strokeStyle=c;g.lineWidth=lw*s;g.lineCap='butt';g.beginPath();g.moveTo(X(x),Y(z));g.lineTo(X(X2),Y(Z2));g.stroke()};
 for(const q of[-1,1]){line(-12,q*8.2,12,q*8.2);line(-22,q*12.9,22,q*12.9);for(let i=-3;i<=3;i++)line(i*3-.7,q*6.1,i*3+.7,q*6.1,'rgba(255,241,214,.72)',.2);line(q*10.5,-20,q*10.5,20,'rgba(52,50,58,.85)',.5);line(q*10.5-.16,-20,q*10.5-.16,20,'rgba(190,190,196,.8)',.07);line(q*10.5+.16,-20,q*10.5+.16,20,'rgba(190,190,196,.8)',.07)}
 const bay=(x,z,a,b,t)=>{g.strokeStyle='rgba(255,241,214,.75)';g.lineWidth=.14*s;g.strokeRect(X(x-a/2),Y(z-b/2),a*s,b*s);g.fillStyle='rgba(255,241,214,.72)';g.font=`${2.1*s}px "Lilita One",Arial Black,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,X(x),Y(z)+4)};
 bay(-15,-16.2,5,4,'07');bay(6.5,-16,5,4,'12');bay(16,15,5,4,'03');bay(-7,14.7,5,3,'B');
 for(const [x,z] of[[-5,-10.5],[5,10.5],[21.6,16],[-21.6,-16]])for(let i=0;i<16;i++){g.fillStyle=i%2?'rgba(46,51,61,.9)':'rgba(255,181,46,.95)';g.beginPath();g.arc(X(x),Y(z),1.75*s,i*PI/8,(i+1)*PI/8);g.arc(X(x),Y(z),1.4*s,(i+1)*PI/8,i*PI/8,true);g.fill()}
 for(let x=-24;x<24;x+=1.2){g.fillStyle='rgba(255,181,46,.9)';g.beginPath();g.moveTo(X(x),Y(-19.9));g.lineTo(X(x+.6),Y(-19.9));g.lineTo(X(x+1),Y(-19.4));g.lineTo(X(x+.4),Y(-19.4));g.fill()}}

export default {id:'NeonYard',name:'Neon Yard',blurb:'Stacked containers, a crane and a sunset.',bot:5,
 sky:{top:0x5f86b8,horizon:0xffc79a,ground:0x8d7a72,sun:{az:-74,el:34,color:0xffbf84,intensity:4},fog:{color:0xf3bd9c,near:60,far:330},ambient:1.6,clouds:.55},
 build(L){const r=rng(11),conc=surface('concrete',0xc7bcae),dark=mat(0x343b46,{rough:.6,metal:.3}),yel=paint(0xf0a92c),steel=metal(0x8f99a5);
  // put(): a solid container. x,z centre, y bottom, turned along z when o.v
  const put=(x,y,z,len,c,o={})=>{const ry=(o.v?PI/2:0)+(o.flip?PI:0);L.add(container(len,c,o),x,y,z,{ry});L.block(x,y,z,o.v?W:len,H,o.v?len:W)};
  const solid=(obj,x,y,z,ry=0,s=1)=>L.add(obj,x,y,z,{ry,s,collide:'box'});
  /* ground */
  L.floor(0,0,0,50,41,conc,{t:2.6});const fl=mesh(plane(50,42),new THREE.MeshStandardMaterial({map:floorTex(),transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-1}),0,.012,0,-PI/2);fl.castShadow=false;L.group.add(fl);
  // wet patches that hold the sunset
  {const wet=new THREE.MeshStandardMaterial({color:0x75677a,roughness:.04,metalness:1,transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});[[-6,7.2,2.3,1.1],[5.6,-7,2.6,1],[-14.5,6.6,1.6,.9],[14,-6.4,1.9,1.2],[0,14.6,2.4,1.2],[-17.6,-14.6,1.8,1.5],[2.2,-13.8,2.8,1.1],[-20.6,1.2,1.3,2.2],[21,2,1.2,2],[9.6,6.2,1.3,.8],[18.2,15.2,2,1.2],[-10.2,14.2,1.5,1]].forEach(([x,z,a,b],i)=>{const m=mesh(puddleGeo(i*1.7),wet,x,.017,z,0,i,0,[a,1,b]);m.castShadow=false;L.group.add(m)})}
  const LIT=litGlass(1);
  /* the two canyons: 7 m walls, 12 m long, gaps with jump pads */
  put(-13,0,-10.5,12,P.teal,{icon:9,num:11});put(-13,H,-10.5,12,P.coral,{logo:0,icon:8});put(3,0,-10.5,12,P.amber,{logo:1,flip:1});put(3,H,-10.5,12,P.navy,{logo:6,icon:9,flip:1});
  put(16,0,-10.5,6,P.cream,{});put(16,H,-10.5,6,P.teal,{logo:0});
  put(13,0,10.5,12,P.rust,{logo:2,icon:10});put(13,H,10.5,12,P.sage,{icon:8,num:13,flip:1});put(-3,0,10.5,12,P.navy,{logo:0,icon:8});put(-3,H,10.5,12,P.cream,{logo:1});
  put(-16,0,10.5,6,P.amber,{logo:1,flip:1});put(-16,H,10.5,6,P.coral,{logo:2,flip:1});
  /* side blocks with ramps to 3.5 m, then stairs to 7 m */
  for(const s of[1,-1]){put(s*15.6,0,-s,12,s>0?P.coral:P.sage,{v:1,flip:s<0,logo:s>0?6:2,icon:9});const ry=s>0?0:PI,rampM=surface('metalpanel',0xb7a892);
   L.ramp(s*18.85,0,s*5,3.3,6.6,H,rampM,{ry});for(const q of[-1,1])L.box(s*18.85+q*1.62,1.72,s*1.7,.14,.3,7.5,yel,{rx:s*Math.atan(H/6.6),collide:false});
   for(let i=1;i<9;i++)L.box(s*18.85,H*i/9+.005,s*(5-6.6*i/9),2.9,.05,.12,dark,{rx:s*Math.atan(H/6.6),collide:false});
   L.stairs(s*15.6,H,-s*1.6,3,5.4,H,surface('metalpanel',0xa9b0ae),{ry});L.box(s*15.6,6.8,-s*7.95,2.6,.2,2.3,yel);
   L.box(s*10,3.25,-.6,8.2,.25,2,surface('grate',0x7c8793));for(const q of[-1.62,.42]){L.box(s*10,3.2,q,8.2,.36,.12,yel);for(const x of[7.4,12.6])L.box(s*x,2.6,q*.8-.12,.14,.7,.14,dark,{collide:false})}}
  /* centre: tunnel below, deck on top, one container above it */
  put(0,0,2,12,P.teal,{logo:2,icon:10});put(0,H,2,12,P.coral,{logo:0,icon:8,flip:1});
  for(const s of[-1,1]){L.box(s*3.8,0,-3.45,4.4,3.2,.3,paint(P.navy));for(const z of[-3.62,-3.28]){const m=mesh(ribs(4.3,3.0),paint(P.navy),s*3.8,1.6,z,0,z<-3.5?PI:0);L.group.add(m)}
   L.box(s*6.02,0,-3.45,.34,3.5,.5,yel);L.box(s*6.02,0,.12,.34,3.5,.5,yel,{});L.box(s*6.02,2.95,-1.66,.36,.55,3.6,yel);const hz=stencil(7,3.2,.42);hz.position.set(s*6.215,3.22,-1.66);hz.rotation.y=s*PI/2;L.group.add(hz);
   for(const x of[1.75])L.box(s*x,0,-3.45,.3,3.2,.44,yel);L.box(s*3.4,2.98,-1.6,.9,.12,.34,glow(0xffcf92,2.4),{collide:false})}
  L.box(0,2.7,-3.45,3.6,.5,.4,yel);L.box(0,3.2,-1.62,12,.3,4.0,surface('metalpanel',0x9aa39f));L.box(0,3.3,-3.6,12,.3,.12,yel,{collide:false});
  /* mezzanine on the warehouse side */
  L.box(-1,3.25,18.5,18,.25,3,surface('planks',0xc08a55));L.box(-1,3.1,17.02,18.1,.42,.16,yel);for(const x of[-9.8,-4,2,7.8]){L.box(x,0,17.2,.32,3.2,.32,dark);L.box(x,0,17.2,.6,.3,.6,conc)}
  L.stairs(-16,0,18.5,2.8,6,H,surface('planks',0xb98350),{ry:-PI/2});L.stairs(14,0,18.5,2.8,6,H,surface('planks',0xb98350),{ry:PI/2});
  /* gantry crane */
  const cr=new THREE.Group();for(const sx of[-1,1])for(const sz of[-1,1]){const x=sx*10.5,z=sz*5.2;L.box(x,.75,z,.95,16,.95,yel,{r:.12});L.box(x,0,z,1.3,.9,1.9,dark,{r:.16});for(const q of[-.5,.5])cr.add(mesh(cyl(.38,.38,1.4,18).rotateZ(PI/2),metal(0x59626d),x,.38,z+q),mesh(cyl(.2,.2,1.46,12).rotateZ(PI/2),plastic(C.coral),x,.38,z+q));
    for(let i=0;i<14;i++)cr.add(mesh(new THREE.BoxGeometry(.06,.06,.5),steel,x+sx*.56,1.6+i*1.05,z));cr.add(mesh(rbox(.5,.9,.24,.05,1),plastic(C.coral),x,2,z-sz*.52));const n=stencil(sx>0?14:15,.85,.85);n.position.set(x,4.2,z+sz*.482);if(sz<0)n.rotation.y=PI;cr.add(n)}
  for(const sx of[-1,1]){cr.add(mesh(rbox(.8,.9,11.4,.12),yel,sx*10.5,8.6,0),mesh(rbox(.9,1.2,12,.14),yel,sx*10.5,16.6,0));for(const q of[-1,1])cr.add(mesh(rbox(.3,.3,9.1,.06),yel,sx*10.5,12.6,0,q*.98))}
  for(const z of[-1.9,1.9]){cr.add(mesh(rbox(34,.36,.5,.08),yel,0,18.9,z),mesh(rbox(34,.5,.6,.1),yel,0,17.2,z));for(let i=0;i<17;i++)cr.add(mesh(rbox(.2,2.3,.2,.04,1),yel,-16+i*2,18.05,z,0,0,i%2?.86:-.86))}
  cr.add(mesh(rbox(2.6,.7,4.6,.12),paint(P.coral),0,17.9,0),mesh(rbox(1.7,2.1,1.9,.2),paint(P.cream),6.4,15.7,0),mesh(rbox(1.75,.9,1.6,.08),glow(0xffd9a0,1.3),6.4,16,0),mesh(rbox(1.9,.16,2.1,.06),paint(P.coral),6.4,16.8,0));L.add(cr);
  const hang=bake(group(container(6,P.amber,{logo:1}),mesh(rbox(5,.3,1.6,.08),yel,0,3.85,0),...[-1,1].flatMap(a=>[-.7,.7].map(b=>mesh(cyl(.035,.035,1.9,6),dark,a*1.9,4.7,b)))));hang.position.set(-2,12.1,0);L.block(-2,12.2,0,6.6,3.6,3.8);
  L.live(hang,t=>{hang.rotation.y=Math.sin(t*.31)*.09;hang.rotation.z=Math.sin(t*.7)*.012;hang.position.x=-2+Math.sin(t*.7)*.12});
  const beacon=mesh(ball(.28,12),new THREE.MeshStandardMaterial({color:0xff6a50,emissive:0xff4a30}),0,19.5,0);L.live(beacon,t=>{beacon.material.emissiveIntensity=Math.sin(t*3)>.3?4:.3});
  /* cover */
  solid(barrier(),3,0,-6.2);solid(barrier(),-4.5,0,6.2);solid(barrier(),-21,0,2.6,PI/2);solid(barrier(),21.9,0,-3,PI/2);
  solid(reel(),9.4,0,2.9,.5);solid(reel(),-9.2,0,-4.6,1.9);solid(reel(),1.4,0,-16.6,.3);solid(reel(),-19.6,0,17,.9);
  const cr1=(x,z,y=0)=>{solid(crate(1.4),x,y,z,.1);solid(crate(1.2,0xc98a4b),x+1.45,y,z+.25,-.22);solid(crate(1.0),x+.3,y+1.4,z,.5)};cr1(-10.5,-16.4);cr1(-1.2,14.6);cr1(19.8,-17.8);cr1(9.4,-14.6);solid(crate(1.3),-16,7,-10.6,.3);solid(crate(1.3),16.5,7,10.8,.5);solid(crate(1.2),4.6,3.5,-.6,.2);
  solid(forklift(C.amber),-4.6,0,-15.6,2.2);solid(forklift(C.teal),11.4,0,15.9,-.9);put(15,0,-17.9,6,P.rose,{logo:0,icon:undefined});
  for(const [x,z,c] of[[8.2,-3.2,C.coral],[8.95,-3.5,C.teal],[8.5,-4.2,C.coral],[-8.4,3.4,C.amber],[-8.9,4.1,C.teal],[-21,-5.6,C.coral],[-21.6,-6.3,C.amber],[21.4,7.6,C.teal],[20.7,8.2,C.coral]]){L.add(barrel(c),x,0,z);L.block(x,0,z,.72,1.06,.72)}
  L.scatter(cone1(),[[-6.8,0,-13.2],[-3.2,0,-13.2],[3.2,0,13.2],[6.8,0,13.2],[19.6,0,14.2],[-19.8,0,-14.2],[12.2,0,7.2,1],[-12.4,0,-7.4,1],[6.8,0,-18.9],[9.8,0,-19]]);
  const lp=[[-22.8,-11,PI/2],[-22.8,9,PI/2],[22.8,-9,-PI/2],[22.8,3,-PI/2],[7.6,-19,0],[-12.5,-19.2,0],[-20.4,19.2,PI],[17.4,19.2,PI],[6.9,5.4,-2.2],[-6.9,-5.6,.9]];L.scatter(lamp(),lp.map(p=>[p[0],0,p[1],p[2]]));for(const p of lp)L.block(p[0],0,p[1],.4,6,.4);
  /* string lights over both plazas */
  const bulbs=[];for(const s of[-1,1]){const a=[s*8.5,8.9,-9.4],b=[s*8.5,8.9,9.4],y=z=>8.9-1.5*(1-(z/9.4)**2),pts=[];for(let i=0;i<=12;i++){const z=-9.4+i*18.8/12;pts.push([a[0],y(z),z]);if(i&&i<12)bulbs.push([a[0],y(z)-.14,z])}L.add(mesh(tube(pts,.025,30),dark));for(const p of[a,b])L.add(mesh(cyl(.06,.08,2.1,8),dark),p[0],7.95,p[2])}
  L.scatter(group(mesh(ball(.13,10),glow(0xffc070,3.4),0,-.1,0),mesh(cyl(.06,.07,.12,8),matte(C.charcoal),0,.06,0)),bulbs);
  /* west edge: stacked containers. east: harbour office and wall. south: warehouse. north: ship and railing */
  const ws=[P.navy,P.coral,P.teal,P.amber,P.rust,P.cream];for(let i=0;i<4;i++){L.add(container(12,ws[i],{far:1,sides:[1],logo:[6,0,2,1][i],icon:9}),-25.7,0,-18+i*12.2,{ry:PI/2});if(i!==1)L.add(container(12,ws[(i+2)%6],{far:1,sides:[1],icon:8,num:11+i%3}),-25.7,H,-18+i*12.2,{ry:PI/2})}L.block(-25.5,0,0,3,25,46);
  const brick=surface('brick',0xc07a5c),pl=surface('plaster',0xe9d3b0);L.box(24.6,0,7,1.2,4.6,27,surface('concrete',0xd6c8b4));L.box(24.6,4.6,7,1.5,.3,27.2,paint(P.teal),{collide:false});for(let i=0;i<5;i++)L.box(23.95,0,-5+i*5.6,.4,4.6,.6,conc);L.block(25.4,0,0,2,25,46);
  L.box(31,-3,6,14,2.9,30,conc,{collide:false,r:.1});L.box(29.5,0,3,8,9,12,pl,{r:.2,collide:false});L.box(29.5,9,3,8.8,.6,12.8,paint(P.coral),{collide:false,r:.15});L.box(30,9.6,3,4,2.6,5,pl,{collide:false,r:.2});for(let i=0;i<4;i++){L.box(25.44,5.6,-1.2+i*2.8,.16,1.9,1.7,glow(0xffcf90,1.25),{collide:false});L.box(25.38,5.4,-1.2+i*2.8,.3,.2,2,paint(P.teal),{collide:false});L.box(25.38,6.5,-1.2+i*2.8,.2,.12,1.7,dark,{collide:false})}
  L.box(0,0,21.4,50,8.4,2.8,brick,{r:.1});L.box(0,8.3,21.2,50.6,.5,3.4,surface('concrete',0xd8cab6),{collide:false});L.block(0,0,21.2,50,25,2.4);for(let i=0;i<9;i++){const x=-24+i*6;L.box(x,0,20.0,.7,8.4,.5,surface('brick',0xa9654a),{collide:false})}
  for(let i=0;i<8;i++){const x=-21+i*6,up=i>1&&i<6;L.box(x,up?4.6:5,19.96,3.6,2.4,.14,glow(0xffc57e,1.05),{collide:false});{const p=mesh(plane(1.8,2.4),LIT,x-.9,up?5.8:6.2,19.885,0,PI),q=mesh(plane(1.8,2.4),LIT,x+.9,up?5.8:6.2,19.885,0,PI);q.scale.x=-1;L.group.add(p,q)}for(const q of[-1.2,0,1.2])L.box(x+q,up?4.6:5,19.9,.12,2.4,.16,dark,{collide:false});L.box(x,up?5.7:6.1,19.9,3.6,.12,.16,dark,{collide:false});L.box(x,up?4.36:4.76,19.88,4,.26,.36,conc,{collide:false})
   if(i!==1&&i!==6){const d=mesh(ribs(3.4,3,.06,.34).rotateZ(PI/2),paint([P.teal,0,P.amber,P.coral,P.teal,P.navy,0,P.coral][i]),x,1.6,19.9,0,PI);d.scale.y=.9;L.group.add(d);L.box(x,3.1,19.86,3.7,.3,.4,yel,{collide:false})}}
  for(let i=0;i<5;i++){const s=new THREE.Shape([[-5,0],[5,0],[5,3.6]].map(p=>new THREE.Vector2(...p)));L.add(mesh(extrude(s,14,.05,1),paint(P.teal)),-20+i*10,8.7,28)}
  /* ship: hull is a 5 m wall you can run on */
  const hullP=new THREE.Shape();hullP.moveTo(-40,0);hullP.lineTo(2,0);hullP.quadraticCurveTo(10,.4,16,6);hullP.quadraticCurveTo(10,11.6,2,12);hullP.lineTo(-40,12);hullP.closePath();const slab=(h,b=.12)=>extrude(hullP,h,b,2).rotateX(PI/2);
  const S=new THREE.Group();const sl=(y0,y1,m,s=1)=>{const q=mesh(slab(y1-y0),m,0,(y0+y1)/2,0);q.scale.z=-1;S.add(q)};sl(-3,.7,matte(0x9c3b2e));sl(.94,1.1,matte(C.cream));sl(1.34,5.0,matte(0x27466f));sl(5.2,5.5,matte(C.cream));S.position.set(0,0,-20.75);
  for(let i=0;i<9;i++){const x=-23+i*3.1;S.add(mesh(torus(.36,.09,20),metal(C.gold),x,3.6,.16),mesh(cylZ(.32,.32,.06,18),glow(0xffcf8c,1.7),x,3.6,.14))}const nm=stencil(3,5.6,1.4);nm.position.set(-1.6,2.5,.135);S.add(nm);
  for(let i=0;i<14;i++)S.add(mesh(cyl(.05,.05,1,6),matte(C.cream),-24+i*2,6.1,-.3));S.add(mesh(rbox(27,.09,.09,.03,1),matte(C.cream),-11,6.6,-.3),mesh(rbox(27,.07,.07,.03,1),matte(C.cream),-11,6.15,-.3));
  const cab=(y,w,h,d)=>{S.add(mesh(rbox(w,h,d,.3),matte(0xf5ead6),-31,y+h/2,-6),mesh(rbox(w+.06,h*.34,d-1.2,.05,1),glow(0xffd296,1.5),-31,y+h*.6,-6),mesh(rbox(w+1,.24,d+1,.1),matte(P.coral),-31,y+h,-6))};cab(5.5,9,3.2,10);cab(8.7,7.6,3,9);cab(11.7,6,2.8,7.6);S.add(mesh(cyl(1.1,1.3,4,24),plastic(P.amber),-32.5,16.3,-6),mesh(cyl(1.14,1.16,.8,24),plastic(P.navy),-32.5,17.2,-6),mesh(cyl(.09,.12,7,8),matte(C.cream),-28.6,18,-6));L.add(S,0,0,-20.75);
  [P.coral,P.teal,P.cream,P.navy].forEach((c,k)=>L.scatter(container(6,c,{far:1}),[0,1,2,3,4,5].map(i=>[-21.5+((i*4+k)%4)*6.3,5.6+((i*7+k*3)%3)*H*(i<4?1:0),-24.4-((i+k*2)%3)*3.4])));
  L.block(-10,0,-21.2,30,25,1.2);L.block(14,0,-21,24,25,1.2);
  const tyre=mesh(torus(.52,.2,20),matte(0x23262d));L.scatter(tyre,Array.from({length:8},(_,i)=>[-22+i*3.6,.35,-20.35]));L.scatter(bollard(),[-20,-14,-8,-1,8.5,17.5].map(x=>[x,0,-19.5]));
  for(const [x,k] of[[-8,-13],[-1,3.5]])L.add(mesh(tube([[x,.55,-19.5],[(x+k)/2,1.4,-20.2],[k,5.6,-20.8]],.07,18),matte(0xd9b98a)));
  L.box(16.5,0,-20.2,16,.35,.5,conc);L.scatter(group(mesh(rbox(.16,1.2,.16,.04,1),yel,0,.6,0),mesh(rbox(2,.12,.12,.04,1),yel,1,1.15,0),mesh(rbox(2,.09,.09,.03,1),yel,1,.72,0)),[9,11,13,15,17,19,21,23].map(x=>[x,.2,-20.2]));L.scatter(group(mesh(rbox(.16,1.2,.16,.04,1),yel,0,.6,0),mesh(rbox(2,.12,.12,.04,1),yel,1,1.15,0),mesh(rbox(2,.09,.09,.03,1),yel,1,.72,0)),[-19.8,-17.8,-15.8,-13.8,-11.8,-9.8].map(z=>[24.3,.2,z,-PI/2]));L.box(24.3,0,-13.4,.5,.35,13.6,conc);
  const ring=group(mesh(torus(.36,.1,20),plastic(C.coral)),...[0,1,2,3].map(i=>mesh(torus(.36,.106,8),matte(C.cream),0,0,0,0,0,i*PI/2)));ring.children.slice(1).forEach(m=>m.geometry=new THREE.TorusGeometry(.36,.106,10,6,.5));L.scatter(ring,[[14,1,-20],[20,1,-20]]);
  /* two signs only: a pink fish over the mezzanine, a cyan anchor on the office */
  const board=(w,h)=>mesh(rbox(w,h,.24,.12),mat(0x27303c,{rough:.6}));const pk=glow(0xff7fae,2.6),cy=glow(0x58dcea,2.4),wm=glow(0xffd9a0,2.2);
  const fish=group(board(5.4,2.7),mesh(tube([[1.9,.8,.2],[1.1,.05,.2],[.2,.75,.2],[-.9,.72,.2],[-1.9,0,.2],[-.9,-.72,.2],[.2,-.75,.2],[1.1,-.05,.2],[1.9,-.8,.2],[1.7,0,.2],[1.9,.8,.2]],.075,90),pk),mesh(ball(.13,12),wm,-1.15,.18,.2),mesh(tube([[-.4,.45,.2],[-.15,0,.2],[-.4,-.45,.2]],.05,12),wm));L.add(fish,-1,7.1,19.55,{ry:PI});
  const an=group(board(3.2,3.8),mesh(torus(.3,.075,22),cy,0,1.2,.2),mesh(tube([[0,.9,.2],[0,-1.35,.2]],.075,4),cy),mesh(tube([[-.65,.45,.2],[.65,.45,.2]],.075,4),cy),mesh(tube([[-1.15,-.35,.2],[-.9,-1.05,.2],[0,-1.4,.2],[.9,-1.05,.2],[1.15,-.35,.2]],.075,30),cy),mesh(tube([[-1.25,1.55,.17],[1.25,1.55,.17]],.04,4),wm));L.add(an,23.7,6.9,11.4,{ry:-PI/2});
  L.light(-1,6.4,17.6,0xff86b0,26,11);L.light(22.2,6,11.4,0x5fdcea,24,12);L.light(-3.4,2.5,-1.6,0xffc080,16,8);L.light(3.4,2.5,-1.6,0xffc080,16,8);L.light(-1,2.6,17.6,0xffc27a,14,9);L.light(8.6,5,0,0xffbf78,16,11);
  /* beyond the edge: sea, headland, town */
  const wn=normalFromHeight(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);const q=rng(5);for(let i=0;i<150;i++){const x=q()*w,y=q()*h,a=18+q()*40,b=4+q()*7,l=q()<.5;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,l?'rgba(255,255,255,.35)':'rgba(0,0,0,.3)');f.addColorStop(1,'rgba(128,128,128,0)');g.save();g.translate(x+ox,y+oy);g.scale(a,b);g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()}}},3);wn.wrapS=wn.wrapT=THREE.RepeatWrapping;wn.repeat.set(70,70);
  const sea=mesh(plane(900,900),new THREE.MeshStandardMaterial({color:0x2b7484,roughness:.24,normalMap:wn,normalScale:new THREE.Vector2(.55,.55)}),0,-2.3,0,-PI/2);sea.castShadow=false;L.live(sea,t=>{wn.offset.set(t*.012,t*.021)});
  const land=surface('grass',0x9db26a);for(const [x,z,w,d] of[[-20,66,190,90],[-95,-10,130,120]])L.box(x,-3,z,w,2.9,d,land,{collide:false,r:0,shadow:false});
  const hill=mesh(ball(1,20),matte(0x7f9a5e));hill.scale.y=.42;const hills=[];for(let i=0;i<13;i++)hills.push([-130+i*17+r()*8,-4,104+r()*36,r()*6,20+r()*16]);for(let i=0;i<7;i++)hills.push([-112-r()*36,-4,-60+i*22,r()*6,18+r()*15]);L.scatter(hill,hills);
  const far=mesh(ball(1,20),matte(0x7d8f94));far.scale.y=.36;L.scatter(far,Array.from({length:15},(_,i)=>[-150+i*26+r()*12,-6,-205-r()*50,r()*6,26+r()*26]).concat(Array.from({length:7},(_,i)=>[190+r()*30,-6,-130+i*36,0,26+r()*22])));
  const house=(c,rf)=>group(mesh(rbox(6,6,5,.25,1),matte(c),0,3,0),mesh(extrude([[-3.5,0],[3.5,0],[0,3]],5.4,.12,1),matte(rf),0,6,0),mesh(rbox(.9,2.2,.9,.1,1),matte(0xb0654a),1.6,8,.8),...[-1.6,1.6].flatMap(x=>[1.8,4.3].flatMap(y=>[-1,1].map(s=>mesh(new THREE.BoxGeometry(1.1,1.3,.12),glow(0xffc77e,1.4),x,y,s*2.5)))));
  [[0xf2dfc0,0xb9553f],[0xe9b89a,0x4c6f7f],[0xc9d8cf,0xa8593f]].forEach(([a,b],k)=>L.scatter(house(a,b),Array.from({length:15},(_,i)=>i<10?[-86+i*13+k*4.3+r()*3,-.2+(i%3)*1.2+k*2.4,46+k*13+r()*6,PI+(r()-.5)*.5,1+r()*.35]:[-52-k*13-r()*5,k*1.4,-46+(i-10)*19+k*6,PI/2+(r()-.5)*.4,1+r()*.3])));
  const tree=group(mesh(cyl(.3,.45,2.4,10),matte(C.darkwood),0,1.2,0),mesh(ball(1.9,14),matte(0x5f8a4c),0,3.6,0),mesh(ball(1.3,12),matte(0x74a058),.9,4.7,.4),mesh(ball(1.2,12),matte(0x5f8a4c),-1,4.4,-.3));L.scatter(tree,Array.from({length:46},(_,i)=>i<30?[-90+i*5.4+r()*4,-.2,37+r()*48,r()*6,.9+r()*.8]:[-40-r()*50,-.2,-46+r()*92,r()*6,.9+r()*.8]));
  const lh=group(mesh(ball(14,24),matte(0x86957a),0,-6,0,0,0,0,[1.5,.7,1.2]),mesh(lathe([[2.4,0],[1.5,14],[2,14.2],[2,14.8],[1.2,14.8]],24),matte(0xf6ead4),0,3,0),mesh(lathe([[2.22,3],[1.96,7],[0,7]],24),matte(P.coral),0,3,0),mesh(lathe([[1.84,9],[1.6,12.6],[0,12.6]],24),matte(P.coral),0,3,0),mesh(cyl(1,1,2,16),glow(0xffe0a0,4),0,18.8,0),mesh(cone(1.6,1.6,20),matte(P.coral),0,20.6,0));L.add(lh,86,-2,-98,{s:1.35});
  const fc=group(...[-6,6].flatMap(x=>[-4,4].map(z=>mesh(rbox(1,24,1,.1,1),matte(0x8a7c86),x,12,z))),mesh(rbox(2,2,46,.2,1),matte(0x8a7c86),0,25,-8),mesh(rbox(14,1.4,1.4,.2,1),matte(0x8a7c86),0,15,4),mesh(rbox(1.4,14,1.4,.2,1),matte(0x8a7c86),0,32,2),...[[-28,26],[18,26]].map(([z,y])=>mesh(tube([[0,38.5,2],[0,y,z]],.22,2),matte(0x8a7c86))));L.scatter(fc,[[-72,-2,-62,.2,1],[-98,-2,-70,.2,1],[66,-2,44,-1.3,.9]]);
  const boat=(c)=>bake(group(mesh(lathe([[0,-.8],[.9,-.6],[1.3,.2],[1.35,.5],[1.2,.5],[1.1,.2],[0,.1]],20),matte(c),0,0,0,0,0,0,[1,1,2.1]),mesh(rbox(1.3,1.2,1.5,.2),matte(C.cream),0,1.1,.5),mesh(rbox(1.36,.5,1.1,.05,1),glow(0xffd296,1.6),0,1.3,.5),mesh(rbox(1.6,.14,1.8,.06,1),matte(c),0,1.75,.5),mesh(cyl(.05,.07,3.4,8),matte(C.cream),0,2,-.9)));
  [[P.coral,17,-30,.5],[P.amber,40,-52,1.1]].forEach(([c,x,z,ry],i)=>{const b=boat(c);b.position.set(x,-2,z);b.scale.setScalar(1.35);L.live(b,t=>{b.position.y=-2+Math.sin(t*.9+i*2)*.14;b.rotation.set(Math.sin(t*.8+i)*.05,ry,Math.sin(t*1.1+i*3)*.07)})});
  /* flag on the crane, funnel smoke, gulls */
  const fg=new THREE.PlaneGeometry(2.6,1.5,12,1).translate(1.3,0,0),fp=fg.attributes.position,flag=mesh(fg,new THREE.MeshStandardMaterial({color:P.coral,side:2,roughness:.8}),16.6,20.9,1.9);L.add(mesh(cyl(.05,.07,3,8),dark),16.6,20.4,1.9);L.live(flag,t=>{for(let i=0;i<fp.count;i++){const x=fp.getX(i);fp.setZ(i,Math.sin(x*2.6-t*5)*.17*x)}fp.needsUpdate=true});
  const M=new THREE.Matrix4(),smoke=new THREE.InstancedMesh(ball(1,12),new THREE.MeshStandardMaterial({color:0xf3e2d6,roughness:1}),7);smoke.frustumCulled=false;L.live(smoke,t=>{for(let i=0;i<7;i++){const k=(t*.09+i/7)%1,s=(.4+k*2.6)*Math.min(1,(1-k)*4);M.makeScale(s,s*.85,s).setPosition(-32.5+k*9,18.6+k*9,-26.7-k*3+Math.sin(i*2)*.7);smoke.setMatrixAt(i,M)}smoke.instanceMatrix.needsUpdate=true});
  const gw=new THREE.Shape([[0,.22],[.9,.3],[1.5,0],[.8,.02],[0,-.18]].map(p=>new THREE.Vector2(...p))),gulls=[];for(let i=0;i<4;i++){const g=group(mesh(ball(.2,10),matte(C.white),0,0,0,0,0,0,[1,.9,2.4])),w=[1,-1].map(s=>{const q=mesh(extrude(gw,.04,.01,1).rotateX(PI/2),matte(0xe6e2dc));q.scale.x=s;q.material=s<0?mat(0xe6e2dc,{rough:.8,side:1}):q.material;g.add(q);return q});w[1].material=new THREE.MeshStandardMaterial({color:0xe6e2dc,roughness:.8,side:2});gulls.push([g,w])}
  gulls.forEach(([g,w],i)=>L.live(g,t=>{const a=t*(.16+i*.02)+i*1.6,R=20+i*5;g.position.set(Math.cos(a)*R+4,24+i*1.3+Math.sin(t*.5+i)*1.2,Math.sin(a)*R-14);g.rotation.set(0,PI-a,.25,'YXZ');const f=Math.sin(t*7+i*2)*.4*Math.max(0,Math.sin(t*.7+i));w[0].rotation.z=f+.1;w[1].rotation.z=-f-.1}));
  /* play spots */
  L.pad(-5,0,-10.5,9.2);L.pad(5,0,10.5,9.2);L.pad(21.6,0,16,9.4,[-4.2,-3.6]);L.pad(-21.6,0,-16,9.4,[4.2,3.6]);
  L.shrine(-1.5,3.5,-1.7);L.shrine(21,0,-13.6);L.shrine(-21,0,13.4);L.health(0,0,-1.7);L.health(-1,3.5,18.4);L.health(5.6,0,-15);
  const sp=(x,y,z,tx,tz)=>L.spawn(x,y,z,Math.atan2(x-tx,z-tz));
  for(const a of[[-21.5,0,-12,-21,4],[-17.5,0,-14.6,0,-14.6],[20.5,0,-7.6,10,-7],[7,0,-13.4,-10,-13.4],[-20,0,7.6,-10,7],[21.5,0,12.6,10,14.8],[-13,0,14.8,0,14.8],[17.4,0,13.5,0,13.2],[-9.5,0,7,8,6],[9.5,0,-7,-8,-6],[-15.6,3.5,-3.6,0,-1],[15.6,3.5,3.6,0,-1],[6.4,3.5,18.5,-9,18.5],[-9,7,-10.5,10,-10.5],[8.4,7,10.5,-8,10.5],[-7.6,0,-1.6,10,-1.6]])sp(...a);
  L.sounds={water:[[14,-1,-23],[21,-1,-23],[26,-1,-14]],sign:[[-1,7,19.4],[23.6,6.9,11.4]]};
 }};
