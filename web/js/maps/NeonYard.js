// Neon Yard: a container harbour at dusk, about 68 x 52 m. West: two double-stacked canyons to wall-run, a tunnel block, a gantry crane, a ship for a north wall.
// East: the second quay (see quay()): a dry dock 2.6 m deep with a gutted tug you run through, a container street and a catwalk that joins the roofs of both.
// Things that answer a shot (TOYS). Street 2, harbour(): the tug toots, its brass propeller spins, the fish over the snack bar swings, the weighbridge counts toys.
// Old yard, answers(): the container on the crane swings and drops rubber ducks, the neon fish blows a fuse, the ship honks and the tug replies. Sea and puddles splash.
import {THREE,C,rbox,mesh,mat,matte,plastic,metal,glow,group,cyl,cylZ,ball,torus,tube,cone,lathe,extrude,canvasTex,bake} from './lean.js';
import {surface,normalFromHeight} from '../surfaces.js';
import {rng,bus} from '../util.js';import {G as GAME} from '../game/state.js';import {litGlass,puddleGeo} from './extras.js';
const PI=Math.PI,H=3.5,W=3.2;                                    // one container: 12 or 6 long, 3.5 high, 3.2 wide
const P={coral:0xd9553f,teal:0x1f8f8a,navy:0x3a66a8,cream:0xead9b5,amber:0xe8a02e,sage:0x7da06a,rose:0xcf7f86,rust:0xa24a32};
// the painted letters use the game's own font; pictures are drawn at once and repainted when it arrives
const gameFont=new FontFace('Lilita One',`url(${new URL('../../fonts/LilitaOne.ttf',import.meta.url)})`).load().then(f=>document.fonts.add(f)).catch(()=>{});
const plane=(w,h)=>new THREE.PlaneGeometry(w,h);
/* Toys that answer. Shoot them or blow them up: {c: where, r: size, s: how deep its solid box sits inside that ball, kick(direction, power)} */
let TOYS=[],SCALE=null,SEA=[],DUCKS=null,burst,ring;import('../fx/particles.js').then(m=>burst=m.burst).catch(()=>{});import('../audio.js').then(m=>ring=m.playFn).catch(()=>{});const tv=new THREE.Vector3(),td=new THREE.Vector3();
const here=()=>TOYS.length&&GAME.map?.id==='NeonYard';                                                               // or the tug would toot in the middle of the next map
bus.on('shot',e=>{if(!here()||!e.pos||!e.dir)return;for(const t of TOYS){tv.copy(t.c).sub(e.pos);const k=tv.dot(e.dir);if(k<0||k>70||tv.addScaledVector(e.dir,-k).lengthSq()>(t.r+.12)**2)continue;td.copy(e.dir);if(k>1&&GAME.world?.ray(e.pos,td,k-t.r-(t.s||.6)))continue;t.kick(e.dir,Math.min(1.6,.7+(e.def?.damage||20)*(e.def?.pellets||1)/90))}});
bus.on('shot',e=>{if(!here()||!e.pos||!e.dir)return;DUCKS?.shot(e.pos,e.dir);                                        // things that fly splash by themselves (combat.js), a bullet needs help
 const d=e.dir,p=e.def?.proj?.kind;if(d.y>-.012||(p&&p!=='hitscan'))return;const k=(-2.3-e.pos.y)/d.y;if(k>90)return;tv.copy(e.pos).addScaledVector(d,k);if(!SEA.some(w=>Math.abs(tv.x-w.x)<w.w/2&&Math.abs(tv.z-w.z)<w.d/2)||GAME.world?.ray(e.pos,td.copy(d),k))return;
 const n=Math.min(3,e.def?.pellets||1);for(let i=0;i<n;i++)bus.emit('splash',{pos:new THREE.Vector3(tv.x+(i?Math.random()*2-1:0),-2.3,tv.z+(i?Math.random()*2-1:0)),speed:n>1?7:10})});
bus.on('explode',e=>{if(!here()||!e.pos||!(e.r>0))return;for(const t of TOYS){const d=tv.copy(t.c).sub(e.pos).length();if(d<e.r+1.5)t.kick(tv.normalize(),1.7-d/(e.r+1.5))}});
bus.on('pad',e=>{if(here()&&e.pad&&Math.abs(e.pad.x-34.5)<.1&&e.pad.y<-1)TOYS[0].kick(null,.6)});                 // the pad in the tug's hold shoots you out like a cork
bus.on('land',e=>{if(here()&&e.a&&SCALE.on(e.a))SCALE.v+=Math.min(9,e.speed*.7)});
const horn=(f,t)=>v=>{for(const q of[1,1.19,1.5])v.tone({type:'sawtooth',f:f*q*.94,f2:f*q,t,g:.17,a:.03,lp:1500});v.noise({f:2600,q:.6,t:t*.8,g:.16,a:.02})},clang=(f,q)=>v=>{v.tone({f,t:1.6,g:.32*q});v.tone({f:f*2.41,t:.9,g:.15*q});v.tone({f:f*4.2,t:.35,g:.09*q})};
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
 wide(0,'PAW LINE','#fff1d6');wide(1,'DUCK & CO','#2e333d');wide(2,'BIG HONEY','#fff1d6');wide(3,'MARIGOLD','#fff1d6',84);['SLP 4021 7','SLP 1184 3','SLP 7750 9','SLP 2636 5'].forEach((t,i)=>{g.fillStyle='#fff1d6';F(50);g.fillText(t,(i%2)*256+128,256+(i>>1)*64+34,246)});wide(5,'MAX 30 TOYS','#2e333d',56);wide(6,'TOOT TOOT','#fff1d6');
 g.save();g.beginPath();g.rect(512,384,512,128);g.clip();for(let i=0;i<9;i++){g.fillStyle=i%2?'#2e333d':'#ffb52e';g.beginPath();const x=512+i*64-32;g.moveTo(x,384+30);g.lineTo(x+64,384+30);g.lineTo(x+32,384+98);g.lineTo(x-32,384+98);g.fill()}g.restore();
 const at=(i,f)=>{g.save();g.translate((i%4)*256+128,512+(i>>2)*256+128);f();g.restore()};
 const num=(i,t)=>at(i,()=>{g.fillStyle='#fff1d6';F(190);g.fillText(t,0,8)});
 at(0,()=>{g.fillStyle='#fff1d6';g.beginPath();g.ellipse(0,38,62,50,0,0,7);g.fill();for(const [x,y] of [[-78,-10],[-30,-58],[30,-58],[78,-10]]){g.beginPath();g.ellipse(x,y,25,32,x/150,0,7);g.fill()}});
 at(1,()=>{g.strokeStyle='#fff1d6';g.lineWidth=20;g.lineCap='round';g.beginPath();g.arc(0,-74,20,0,7);g.moveTo(0,-52);g.lineTo(0,88);g.moveTo(-42,-24);g.lineTo(42,-24);g.moveTo(-84,20);g.quadraticCurveTo(-66,90,0,90);g.quadraticCurveTo(66,90,84,20);g.stroke()});
 at(2,()=>{g.fillStyle='#ffc53a';g.beginPath();for(let i=0;i<6;i++)g.lineTo(Math.cos(i*PI/3)*92,Math.sin(i*PI/3)*92);g.fill();g.fillStyle='#2e333d';F(120);g.fillText('H',0,6)});
 num(3,'07');num(4,'12');num(5,'03');num(6,'A');num(7,'B')}
let serial=0;
function stencil(i,w,h,q=-1){const g=plane(w,h),u=g.attributes.uv,s=i<8?[.5,.125,(i%2)*.5,1-((i>>1)+1)*.125]:[.25,.25,((i-8)%4)*.25,.5-(((i-8)>>2)+1)*.25];if(q>=0){s[0]/=2;s[1]/=2;s[2]+=(q%2)*s[0];s[3]+=(1-(q>>1))*s[1]}for(let k=0;k<4;k++)u.setXY(k,u.getX(k)*s[0]+s[2],u.getY(k)*s[1]+s[3]);const m=mesh(g,stencilMat());m.castShadow=false;return m}
/* ---------- the container ---------- */
function container(len,c,o={}){const g=group(),m=paint(c),dk=mat(C.charcoal,{rough:.6,metal:.3}),st=metal(0x9aa3ad),A=(geo,M,...p)=>g.add(mesh(geo,M,...p)),x=len/2,z=W/2;
 for(const sx of[-1,1])for(const sz of[-1,1]){A(rbox(.26,H-.1,.26,.06,1),m,sx*(x-.13),H/2,sz*(z-.13));if(!o.far)for(const y of[.13,H-.13])A(rbox(.34,.26,.34,.05,1),dk,sx*(x-.155),y,sz*(z-.155))}
 for(const y of[.11,H-.11]){for(const s of[-1,1]){A(rbox(len-.5,.2,.2,.05,1),m,0,y,s*(z-.1));A(rbox(.2,.2,W-.5,.05,1),m,s*(x-.1),y,0)}}
 A(ribs(len-.5,H-.36),m,0,H/2,z-.07);A(ribs(len-.5,H-.36),m,0,H/2,-z+.07,0,PI);A(ribs(len-.3,W-.3,.05,.8),m,0,H-.03,0,-PI/2);
 if(!o.open){A(ribs(W-.5,H-.36),m,-x+.07,H/2,0,0,-PI/2);if(o.far)A(ribs(W-.5,H-.36),m,x-.07,H/2,0,0,PI/2);else for(const s of[-1,1]){A(rbox(.1,H-.44,W/2-.3,.04,1),m,x-.09,H/2,s*(W/4-.13));for(const q of[.32,1.0]){A(cyl(.035,.035,H-.3,8),st,x+.0,H/2,s*q);for(const y of[.45,1.5,2.4,3.05])A(new THREE.BoxGeometry(.1,.1,.17),dk,x-.01,y,s*q);A(new THREE.BoxGeometry(.06,.07,.5),st,x+.05,1.35,s*(q-.12))}}}
 for(const s of o.sides||[1,-1]){const put=(i,w,h,px,py,q)=>{const d=stencil(i,w,h,q);d.position.set(s*px,py,s*(z-.055));if(s<0)d.rotation.y=PI;g.add(d)};
  if(o.logo!==undefined)put(o.logo,4.6,1.15,len>8?-1.2:.2,1.95);if(o.icon!==undefined)put(o.icon,1.7,1.7,len>8?-4.4:-1.9,1.95);if(len>8)put(4,1.3,.325,4.7,2.88,serial++%4);if(o.num!==undefined)put(o.num,1.5,1.5,4.3,1.55)}
 return g}
/* ---------- props ---------- */
const gloss=c=>mat(c,{rough:.26});                              // shiny, yet the same paint as everything matt: fewer draw calls than plastic()
const crate=(s=1.3,c=C.wood)=>{const g=group(mesh(rbox(s*.93,s*.93,s*.93,.03,1),matte(0x94592e),0,s/2,0)),m=matte(c),b=s*.15;for(const a of[0,1,2,3]){const q=group();for(const y of[b/2,s-b/2])q.add(mesh(rbox(s,b,.07,.02,1),m,0,y,s/2-.035));for(const x of[-1,1])q.add(mesh(rbox(b,s-.02,.08,.02,1),m,x*(s/2-b/2),s/2,s/2-.04));q.add(mesh(rbox(b*.9,s*1.05,.05,.02,1),m,0,s/2,s/2-.035,0,0,.75));q.rotation.y=a*PI/2;g.add(q)}g.add(mesh(rbox(s,.07,s,.02,1),m,0,s-.03,0));return g};
const reel=()=>{const g=group(),w=matte(C.wood),d=matte(C.darkwood);for(const s of[-1,1]){g.add(mesh(cylZ(1.05,1.05,.16,28),w,0,1.05,s*.55),mesh(torus(1.0,.06,28),d,0,1.05,s*.63),mesh(cylZ(.2,.2,.1,14),metal(),0,1.05,s*.66));for(let i=0;i<6;i++)g.add(mesh(cylZ(.05,.05,.06,8),metal(),Math.cos(i*PI/3)*.6,1.05+Math.sin(i*PI/3)*.6,s*.64))}
 for(let i=0;i<6;i++)g.add(mesh(torus(.72,.1,24),gloss(0x2a6f86),0,1.05,-.42+i*.168));return g};
const barrel=c=>{const g=group(mesh(lathe([[0,0],[.36,0],[.38,.04],[.36,.1],[.36,.32],[.39,.36],[.36,.4],[.36,.68],[.39,.72],[.36,.76],[.36,1.0],[.38,1.06],[.34,1.08],[.33,1.03],[0,1.03]],20),gloss(c)),mesh(cyl(.07,.07,.05,10),metal(),.17,1.05,0));return g};
const cone1=()=>group(mesh(rbox(.5,.07,.5,.03,1),matte(C.charcoal),0,.035,0),mesh(lathe([[.2,.06],[.055,.72],[.03,.74],[0,.74]],16),gloss(C.orange)),mesh(cyl(.105,.145,.17,16),matte(C.cream),0,.42,0));
const barrier=(c)=>{const s=new THREE.Shape([[-.36,0],[.36,0],[.36,.18],[.17,.42],[.13,1.02],[-.13,1.02],[-.17,.42],[-.36,.18]].map(p=>new THREE.Vector2(...p))),g=group(mesh(extrude(s,2.7,.04,2),surface('concrete',0xcfc4b4),0,.04,0,0,PI/2));for(const q of[-1,1]){const d=stencil(7,2.3,.36);d.position.set(0,.74,q*.215);d.rotation.set(-q*.07,q<0?PI:0,0,'YXZ');g.add(d)}for(const x of[-.8,.8])g.add(mesh(torus(.12,.03,14),metal(),x,1.08,0));return g};
const bollard=()=>group(mesh(lathe([[.34,0],[.36,.06],[.24,.14],[.2,.5],[.34,.62],[.36,.74],[.26,.84],[0,.86]],20),gloss(0x3a4350)),mesh(cyl(.262,.262,.08,18),gloss(C.amber),0,.3,0));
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

/* ---------- the second quay ---------- */
const QUAY=[[25,-20.5,28.2,-9],[25,-9,45.6,20.5],[17,-32.4,28.2,-20.5],[40.8,-32.4,45.6,-9]];                       // ground around the dock: x0,z0,x1,z1
const quayTex=()=>{const f=g=>drawQuay(g),t=canvasTex(1024,1975,f);gameFont.then(()=>{drawQuay(t.image.getContext('2d'));t.needsUpdate=true});return t};
function drawQuay(g){const w=1024,h=1975,s=w/28,X=x=>(x-17)*s,Y=z=>(z+33)*s,r=rng(9);g.clearRect(0,0,w,h);
 for(let i=0;i<90;i++){const x=r()*w,y=r()*h,q=30+r()*130,f=g.createRadialGradient(x,y,0,x,y,q);f.addColorStop(0,r()<.45?'rgba(255,240,215,.13)':'rgba(48,42,46,.17)');f.addColorStop(1,'rgba(60,50,50,0)');g.fillStyle=f;g.fillRect(x-q,y-q,q*2,q*2)}
 for(let a=20;a<45;a+=5){g.fillStyle='rgba(45,38,40,.5)';g.fillRect(X(a)-2,0,4,h);g.fillStyle='rgba(255,240,220,.2)';g.fillRect(X(a)+2,0,2,h)}for(let a=-30;a<=20;a+=5){g.fillStyle='rgba(45,38,40,.5)';g.fillRect(0,Y(a)-2,w,4);g.fillStyle='rgba(255,240,220,.2)';g.fillRect(0,Y(a)+2,w,2)}
 g.lineCap='round';for(let i=0;i<9;i++){g.strokeStyle='rgba(38,34,38,.16)';g.lineWidth=10;const x=r()*w,y=r()*h,a=1.4+r()*.4,l=250+r()*400;for(const k of[0,40]){g.beginPath();g.moveTo(x+k,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5+50+k,y+l*.5,x+Math.cos(a)*l+k,y+l);g.stroke()}}
 for(let i=0;i<16;i++){g.fillStyle='rgba(30,26,34,.26)';g.beginPath();g.ellipse(r()*w,r()*h,8+r()*30,6+r()*20,r()*3,0,7);g.fill()}
 const line=(x,z,x2,z2,c='rgba(255,181,46,.86)',lw=.16)=>{g.strokeStyle=c;g.lineWidth=lw*s;g.lineCap='butt';g.beginPath();g.moveTo(X(x),Y(z));g.lineTo(X(x2),Y(z2));g.stroke()};
 line(27.7,-3.4,27.7,13);line(33.2,-3.4,33.2,13);line(37.6,-3.4,37.6,14);line(44,-6,44,19);for(let i=0;i<6;i++){line(30.4,-2+i*3,30.4,-.6+i*3,'rgba(255,241,214,.72)',.2);line(40.9,-2+i*3,40.9,-.6+i*3,'rgba(255,241,214,.72)',.2)}
 const bay=(x,z,a,b,t,k=2.1)=>{g.strokeStyle='rgba(255,241,214,.75)';g.lineWidth=.14*s;g.strokeRect(X(x-a/2),Y(z-b/2),a*s,b*s);g.fillStyle='rgba(255,241,214,.72)';g.font=`${k*s}px "Lilita One",Arial Black,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,X(x),Y(z)+4)};
 bay(30.4,16.6,5,4,'21');bay(24.4,-24.2,5.4,3.6,'C');bay(42.7,-26,2.8,4,'D',1.8);
 for(const [x,z] of[[42.8,-30.2]])for(let i=0;i<16;i++){g.fillStyle=i%2?'rgba(46,51,61,.9)':'rgba(255,181,46,.95)';g.beginPath();g.arc(X(x),Y(z),1.6*s,i*PI/8,(i+1)*PI/8);g.arc(X(x),Y(z),1.3*s,(i+1)*PI/8,i*PI/8,true);g.fill()}
 // hazard border round the dock
 const hz=(x0,z0,x1,z1)=>{g.save();g.beginPath();g.rect(X(x0),Y(z0),(x1-x0)*s,(z1-z0)*s);g.clip();g.fillStyle='rgba(255,181,46,.92)';g.fillRect(X(x0),Y(z0),(x1-x0)*s,(z1-z0)*s);g.fillStyle='rgba(46,51,61,.92)';for(let k=-60;k<90;k+=1.1){g.beginPath();g.moveTo(X(x0+k),Y(z0));g.lineTo(X(x0+k+.55),Y(z0));g.lineTo(X(x0+k+.55+(z1-z0)),Y(z1));g.lineTo(X(x0+k+(z1-z0)),Y(z1));g.fill()}g.restore()};
 hz(27.45,-32.4,27.85,-8.3);hz(41.15,-32.4,41.55,-8.3);hz(27.85,-8.7,41.15,-8.3)}
/* The tug: stations along z with half widths; plates run between them. The hold is open at the stern, on the port bow and amidships to starboard. */
const TX=34.5,ST=[[-13.2,2.42],[-15.2,2.58],[-16,2.6],[-18,2.6],[-18.6,2.6],[-20,2.6],[-20.6,2.56],[-22,2.32],[-23.4,1.78],[-24.5,1.02],[-25.05,.14]];
const SF=[];ST.forEach((q,i)=>{const n=i<4||i===10?1:4,a=ST[Math.max(0,i-1)],c=ST[Math.min(10,i+1)],d=ST[Math.min(10,i+2)],cr=(k,t)=>{const m=(c[k]-a[k])/2,o=(d[k]-q[k])/2;return q[k]*(2*t**3-3*t*t+1)+m*(t**3-2*t*t+t)+c[k]*(3*t*t-2*t**3)+o*(t**3-t*t)};for(let j=0;j<n;j++){const t=j/n;SF.push([cr(0,t),i<5&&i!==4?q[1]+(c[1]-q[1])*t:cr(1,t),i])}});   // finer stations: z, half width, plate it belongs to
/** One strake of hull plates from height y0 (width factor k0) to y1 (k1). open(i,s): leave this plate out. inn: inside face. */
function strake(y0,k0,y1,k1,m,open,inn){const P=[],U=[],I=[],t=inn?.15:0;for(const s of[-1,1]){const o=P.length/3;for(const[z,b]of SF){P.push(s*Math.max(.02,b*k0-t),y0,z,s*Math.max(.02,b*k1-t),y1,z);U.push(z/9+s*.23,(y0+2.4)/4.1,z/9+s*.23,(y1+2.4)/4.1)}for(let i=0;i<SF.length-1;i++)if(!open?.(SF[i][2],s)){const a=o+i*2,q=[a,a+2,a+3,a,a+3,a+1];if((s<0)!==!!inn)q.reverse();I.push(...q)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return mesh(g,m)}
const outline=(k,hole)=>{const s=new THREE.Shape([...SF.map(([z,b])=>[b*k,z]),...SF.slice().reverse().map(([z,b])=>[-b*k,z])].map(p=>new THREE.Vector2(...p)));if(hole){const[a,b,c,d]=hole;s.holes.push(new THREE.Path([[a,b],[a,d],[c,d],[c,b]].map(p=>new THREE.Vector2(...p))))}return s};
const propeller=()=>{const g=group(),m=metal(C.gold),b=new THREE.Shape();b.moveTo(-.12,.15);b.bezierCurveTo(-.62,.5,-.6,1.25,.02,1.3);b.bezierCurveTo(.5,1.25,.42,.6,.14,.15);for(let i=0;i<4;i++){const q=group(mesh(extrude(b,.09,.04,2),m,0,0,0,0,.42,0));q.rotation.z=i*PI/2;g.add(q)}g.add(mesh(cylZ(.27,.33,.6,20),m),mesh(ball(.27,16),m,0,0,-.3),mesh(torus(.33,.05,20),metal(P.coral),0,0,.24));return g};
function tug(L,{yel,dark,steel}){const T=group(),red=paint(0xb0432f),hull=paint(P.teal),crm=matte(C.cream),prim=matte(0xb9633f),low=(i,s)=>s>0?i>0&&i<4:i>4&&i<8,rail=(i,s)=>s<0?i===2:i===4||i===5,ro=(i,s)=>s<0?i===2:i===4||i===5;
 for(const[a,b,c,d,m,o]of[[-2.32,.8,-1.75,.93,red,low],[-1.75,.93,-.8,1,red,low],[-.8,1,-.6,1.006,crm,low],[-.6,1.006,.3,1.025,hull,low],[.3,1.025,.92,1.05,hull],[.9,1.05,1.5,1.09,hull,rail],[1.5,1.12,1.64,1.12,crm,ro]])T.add(strake(a,b,c,d,m,o));
 T.add(strake(-2.32,.8,-1.75,.93,prim,low,1),strake(-1.75,.93,.3,1.02,prim,low,1),strake(.3,1.02,.62,1.03,prim,null,1),strake(.9,1.05,1.64,1.12,crm,rail,1));
 // frames: every station, fat and yellow where plates are missing
 ST.slice(0,-2).forEach(([z,b],i)=>{for(const s of[-1,1]){if(low(i,s)&&low(i-1,s))continue;const edge=low(i,s)||low(i-1,s),q=.24;T.add(mesh(tube([[s*(b*.8-q),-2.3,z],[s*(b*.94-q),-1.7,z],[s*(b-q),-.7,z],[s*(b*1.03-q),.6,z]],edge?.13:.085,8),edge?yel:prim))}T.add(mesh(rbox(b*2-.3,.16,.16,.04,1),prim,0,.52,z))});
 for(const s of[-1,1]){T.add(mesh(tube(ST.map(([z,b])=>[s*(b*1.05+.05),.72,z]),.14,26),matte(0x2b3038)));for(let i=0,j;i<9;i=j+1){for(j=i;j<9&&!low(j,s);j++);if(j>i)for(const y of[-1.5,-.3])T.add(mesh(tube(ST.slice(i,j+1).map(([z,b])=>[s*(b*.97-.24),y,z]),.05,10),prim))}}
 // welded seams with rivets, an anchor painted on either cheek
 {const riv=new THREE.SphereGeometry(.036,5,3),wk=y=>y<-1.75?.8+(y+2.32)*.228:y<-.8?.93+(y+1.75)*.0737:1+(y+.8)*.029;for(const[i,s]of[[1,-1],[3,-1],[4,1],[4,-1],[6,1],[7,1],[8,1],[8,-1]]){const[z,b]=ST[i],X=y=>s*(b*wk(y)+.012);T.add(mesh(tube([[X(-2.2),-2.2,z],[X(-1.75),-1.75,z],[X(-.8),-.8,z],[X(.6),.6,z]],.022,8),hull));for(let y=-1.6;y<.6;y+=.27)for(const q of[-.11,.11])T.add(mesh(riv,y<-.8?red:hull,X(y),y,z+q))}
  for(const s of[-1,1]){const d=stencil(9,.95,.95);d.position.set(s*2.17,-.13,-22.72);d.rotation.set(0,s*1.93,0);T.add(d)}}
 T.add(mesh(rbox(.42,4.15,.4,.13),crm,0,-.38,-25.02));                                                                   // stem: closes the bow
 T.add(mesh(extrude(outline(.79),.3,0,1).rotateX(PI/2),surface('planks',0x9a7352),0,-2.45,0),mesh(extrude(outline(1.03,[-1.2,-17.4,1.2,-15]),.3,0,1).rotateX(PI/2),surface('planks',0xd0a06a),0,.75,0));
 for(const[x,z,w,d]of[[-1.27,-16.2,.14,2.68],[1.27,-16.2,.14,2.68],[0,-14.93,2.4,.14],[0,-17.47,2.4,.14]])T.add(mesh(rbox(w,.12,d,.03,1),yel,x,.92,z));                                     // hatch rim, flush enough to run over
 // stern: open doors with the name above
 for(const s of[-1,1]){T.add(mesh(rbox(.74,3,.2,.06,1),hull,s*2.03,-.9,-13.2),mesh(rbox(.2,2.9,.34,.06,1),yel,s*1.68,-.95,-13.2))}T.add(mesh(rbox(5,.62,.26,.06,1),yel,0,.6,-13.2));const nm=stencil(6,2.6,.62);nm.position.set(0,.6,-13.055);T.add(nm);
 // wheelhouse, funnel, mast
 T.add(mesh(rbox(2.4,2.3,2.4,.24),matte(0xf5ead6),0,2.05,-20.4),mesh(rbox(2.46,.72,1.9,.06,1),glow(0xffd296,1.4),0,2.45,-20.4),mesh(rbox(1.9,.72,2.46,.06,1),glow(0xffd296,1.4),0,2.45,-20.4),mesh(rbox(2.9,.22,2.9,.1),matte(P.coral),0,3.3,-20.4),mesh(rbox(2.5,.3,2.5,.05,1),matte(P.navy),0,1.1,-20.4));
 for(const a of[-1,1])for(const b of[-.42,.42])T.add(mesh(rbox(.12,.8,.12,.03,1),matte(0xf5ead6),a*1.2,2.45,-20.4+b),mesh(rbox(.12,.8,.12,.03,1),matte(0xf5ead6),b,2.45,-20.4+a*1.2));
 T.add(mesh(cyl(.5,.56,2.5,20),matte(P.amber),0,2.15,-18.4),mesh(cyl(.525,.54,.55,20),matte(P.navy),0,2.7,-18.4),mesh(torus(.5,.07,20).rotateX(PI/2),dark,0,3.4,-18.4),mesh(cyl(.4,.4,.05,16),mat(0x1c1a20,{rough:1}),0,3.38,-18.4),mesh(cyl(.05,.07,2.6,8),crm,0,4.6,-20.9),mesh(rbox(1.3,.07,.07,.02,1),crm,0,5.2,-20.9),mesh(ball(.13,12),glow(0xff6a50,3),0,5.95,-20.9),mesh(lathe([[.05,0],[.3,.05],[.34,.4],[.28,.42],[0,.36]],18),matte(C.gold),.7,3.42,-19.5,-1.2));
 for(let i=0;i<3;i++){const h=mesh(torus(.24,.07,16),metal(C.gold),0,0,0),z=[-14.3,-19.3,-21.3][i];for(const s of[-1,1]){if(low([0,4,6][i],s))continue;const b=[2.52,2.6,2.44][i]*1.01,q=group(h.clone(),mesh(cylZ(.21,.21,.05,14),glow(0xffcf8c,1.6),0,0,-.02));q.position.set(s*(b+.02),-.2,z);q.rotation.y=s*PI/2+(i===2?s*.16:0);T.add(q)}}
 L.add(T,TX,0,0);
 // what stops you: plates as upright boxes, decks as slabs
 const wall=(i,s,y,h,k)=>{const[z,b]=ST[i],[Z,B]=ST[i+1],dx=s*(B-b)*k,dz=Z-z;L.block(TX+s*(b+B)/2*k,y,(z+Z)/2,Math.hypot(dx,dz)+.08,h,.2,Math.atan2(-dz,dx))};
 for(let i=0;i<ST.length-1;i++)for(const s of[-1,1]){wall(i,s,low(i,s)?.3:-2.6,low(i,s)?.6:3.5,.96);if(!rail(i,s))wall(i,s,.9,.7,1.08)}
 for(const s of[-1,1])L.block(TX+s*2.03,-2.6,-13.2,.76,3.2,.24);L.block(TX,.3,-13.2,4.9,.6,.24);
 const S=(x0,x1,z0,z1,y,t=.3)=>L.block(TX+(x0+x1)/2,y-t,(z0+z1)/2,x1-x0,t,z1-z0);S(-2.1,2.1,-21.6,-13.1,-2.3);S(-1.5,1.5,-23.6,-21.6,-2.3);S(-2.7,-1.2,-21,-13.1,.9);S(1.2,2.7,-21,-13.1,.9);S(-1.2,1.2,-15,-13.1,.9);S(-1.2,1.2,-21,-17.4,.9);S(-2.3,2.3,-22.6,-21,.9);S(-1.5,1.5,-24.2,-22.6,.9);
 L.block(TX,.9,-20.4,2.4,2.5,2.4);L.block(TX,.9,-18.4,1,2.5,1);
 // gangways from both sides
 const pk=surface('planks',0xc08a55);L.ramp(28.1,0,-17,1.9,3.7,.92,pk,{ry:-PI/2});L.ramp(40.9,0,-19.5,1.9,3.7,.92,pk,{ry:PI/2});for(const[x,z,s]of[[30,-17,1],[39,-19.5,-1]])for(const q of[-1,1])L.box(x,.42,z+q*.98,3.9,.16,.1,yel,{rz:s*.244,collide:false})}
/** What makes street 2 worth a walk: snack bar, painted board, roller door and front door in the office wall; the weighbridge in bay 22; and the toys that answer. */
function harbour(L,{dark,yel,pan,PT,LIT,conc}){const F=(z,...o)=>{const g=group(...o);L.add(g,44.6,0,z,{ry:-PI/2});return g},navy=matte(P.navy),cream=matte(C.cream),coral=matte(P.coral),teal=paint(P.teal);                        // F: things on the wall, local x runs along it, z comes out of it
 /* the board with the paw */
 {const a=stencil(8,2.1,2.1),b=stencil(0,3.4,.85);a.position.set(0,2.75,.13);b.position.set(0,1.25,.13);F(-2.2,mesh(rbox(4.3,3.6,.12,.05),navy,0,2.3,.05),mesh(rbox(4.5,.14,.2,.04,1),yel,0,4.14,.07),mesh(rbox(4.5,.14,.2,.04,1),yel,0,.46,.07),mesh(rbox(.14,3.7,.2,.04,1),yel,-2.2,2.3,.07),mesh(rbox(.14,3.7,.2,.04,1),yel,2.2,2.3,.07),a,b)}
 /* snack bar: lit hatch, counter, striped awning, stools */
 {const o=[];for(const s of[-1,1]){const w=mesh(plane(1.75,1.55),LIT,s*.875,1.95,.04);w.scale.x=s;o.push(w,mesh(rbox(.2,1.9,.24,.05,1),teal,s*1.82,1.95,.1))}o.push(mesh(rbox(3.9,.48,.3,.05,1),teal,0,2.96,.12),mesh(rbox(.1,1.6,.14,.03,1),teal,0,1.95,.08));
  for(let i=0;i<8;i++){const m=i%2?cream:coral,x=-1.92+i*.549;o.push(mesh(rbox(.549,.07,1.42,.03,1),m,x,3.31,.66,.3),mesh(rbox(.549,.17,.06,.02,1),m,x,3.07,1.34),mesh(new THREE.CylinderGeometry(.274,.274,.055,12,1,false,-PI/2,PI).rotateX(PI/2),m,x,3,1.34))}
  o.push(mesh(rbox(4.0,.98,.6,.06),teal,0,.5,.32),mesh(ribs(3.7,.72,.04,.37),paint(P.cream),0,.52,.64),mesh(rbox(4.2,.12,.9,.05,1),surface('planks',0xd0a06a),0,1.05,.42));
  for(const[x,c]of[[-1.5,P.coral],[-1.28,P.amber]])o.push(mesh(lathe([[0,0],[.075,0],[.085,.16],[.03,.24],[.025,.3],[0,.3]],12),gloss(c),x,1.11,.6));for(let i=0;i<3;i++)o.push(mesh(lathe([[0,0],[.07,0],[.1,.2],[.085,.2],[.06,.03],[0,.03]],12),gloss([0xfff1d6,P.coral,0xfff1d6][i]),.5+i*.27,1.11,.55+i%2*.12));
  o.push(mesh(lathe([[0,0],[.19,0],[.19,.03],[.14,.05],[.12,.12],[.03,.16],[0,.17]],16),metal(C.gold),1.45,1.11,.5));
  for(const x of[-1.25,0,1.25])o.push(mesh(lathe([[0,0],[.24,0],[.24,.05],[.06,.09],[.06,.56],[.25,.6],[.27,.68],[.22,.74],[0,.75]],16),x?coral:gloss(P.amber),x,0,1.35));F(3.4,...o);
  L.block(44.2,0,3.4,.85,1.1,4.2);L.block(43.95,3.05,3.4,1.3,.3,4.4);L.block(43.25,0,3.4,.5,.74,3)}
 /* roller door, front door with a porthole, lamps */
 {const d=mesh(ribs(3.3,4,.06,.34).rotateZ(PI/2),paint(P.amber),0,1.66,.06);F(9,d,mesh(rbox(4.3,.34,.36,.06,1),yel,0,3.42,.12),mesh(rbox(.2,3.4,.26,.05,1),dark,-2.1,1.7,.08),mesh(rbox(.2,3.4,.26,.05,1),dark,2.1,1.7,.08),mesh(rbox(.5,.1,.1,.03,1),dark,0,.7,.12))}
 F(14.6,mesh(rbox(1.7,2.6,.16,.05,1),cream,0,1.3,.05),mesh(rbox(1.36,2.36,.16,.05,1),coral,0,1.2,.1),mesh(torus(.33,.07,20),metal(C.gold),0,1.72,.19),mesh(cylZ(.31,.31,.04,18),glow(0xffcf8c,1.5),0,1.72,.18),mesh(ball(.07,10),metal(C.gold),.5,1.05,.24),mesh(rbox(1.9,.12,.8,.04,1),conc,0,.06,.4),mesh(rbox(2.1,.12,1,.05,1),teal,0,2.86,.48,.16),mesh(rbox(1.1,.6,.1,.04,1),navy,0,3.5,.06));
 {const n=stencil(9,.55,.55);n.position.set(0,3.5,.13);F(14.6,n)}
 for(const z of[-5,.6,11.8])F(z,mesh(rbox(.24,.3,.3,.06,1),dark,0,3.5,.36),mesh(ball(.17,12),glow(0xffc980,3),0,3.27,.42));
 /* the fish over the bar, on two chains */
 const fs=new THREE.Shape();fs.moveTo(-.95,0);fs.bezierCurveTo(-.7,.52,.15,.56,.52,.1);fs.lineTo(.98,.42);fs.bezierCurveTo(.84,.12,.84,-.12,.98,-.42);fs.lineTo(.52,-.1);fs.bezierCurveTo(.15,-.56,-.7,-.52,-.95,0);
 const fg=bake(group(mesh(extrude(fs,.16,.04,2),gloss(P.coral),0,-.75,0),...[-1,1].flatMap(s=>[mesh(ball(.095,12),gloss(0xfff1d6),-.58,-.66,s*.1),mesh(ball(.05,10),gloss(0x23262d),-.6,-.66,s*.17),mesh(torus(.2,.03,16),gloss(0xf09a80),-.18,-.75,s*.115)]),...[-.38,.3].map(x=>mesh(cyl(.02,.02,.4,6),dark,x,-.22,0))));fg.rotation.order='YXZ';fg.position.set(43.25,4.55,6.2);
 F(6.2,mesh(rbox(.12,.12,1.9,.03,1),dark,0,4.6,.75),mesh(rbox(.1,.1,1.1,.03,1),dark,0,4.18,.42,-.7));
 const FT={c:new THREE.Vector3(43.25,3.8,6.2),r:.8,a:0,v:0,kick(d,k){this.v+=(d.z>0?-1:1)*k*5;ring?.(clang(880,.6),{pos:this.c,vol:.6});burst?.({pos:this.c,n:7,colors:[0xfff1d6,0xd9553f,0xffb52e],kind:'star',size:.13,speed:4,life:.8,gravity:6})}};
 L.live(fg,(t,dt)=>{dt=Math.min(dt||0,.05);FT.v+=(-FT.a*16-FT.v*.7+Math.sin(t*1.1)*.25)*dt;FT.a=Math.max(-1.4,Math.min(1.4,FT.a+FT.v*dt));fg.rotation.x=FT.a});
 /* the tug toots and steams */
 const HT={c:new THREE.Vector3(34.5,2.5,-19.5),r:1.75,at:-9,puff:0,kick(d,k){const n=GAME.time||0;if(n<this.at)this.at=-9;if(n-this.at<.9)return;this.at=n;this.puff=5;ring?.(horn(k<.65?262:196,k<.65?.35:.8),{pos:this.c,vol:.9})}},top=new THREE.Vector3(34.5,3.6,-18.4),up=new THREE.Vector3(0,1,0);let wait=0;
 /* weighbridge: a plate in bay 22 and a dial on the warehouse */
 L.box(40.6,-.02,17.2,4.5,.06,3.1,pan,{collide:false,r:.02});for(const s of[-1,1]){L.box(40.6,-.02,17.2+s*1.6,4.7,.1,.14,yel,{collide:false,r:.03});L.box(40.6+s*2.3,-.02,17.2,.14,.1,3.3,yel,{collide:false,r:.03})}
 {const w=stencil(5,3.6,.9);w.position.set(40.6,.05,17.2);w.rotation.set(-PI/2,0,PI,'YXZ');L.group.add(w)}
 const D=[43.35,2.75,19.72],dg=group(mesh(cylZ(1.02,1.02,.2,28),navy),mesh(cylZ(.9,.9,.1,28),cream,0,0,.08),mesh(torus(.96,.08,28),yel,0,0,.1),mesh(cyl(.09,.09,1.9,10),dark,0,-1.9,0),mesh(rbox(.5,.12,.4,.04,1),dark,0,-2.7,0));for(let i=0;i<9;i++){const a=2.3-4.6*i/8;dg.add(mesh(rbox(.06,.18,.05,.01,1),i>6?coral:dark,-Math.sin(a)*.72,Math.cos(a)*.72,.14,0,0,a))}{const w=stencil(8,.5,.5);w.position.set(0,-.38,.137);dg.add(w)}L.add(dg,...D,{ry:PI});
 const nd=bake(group(mesh(rbox(.09,.68,.05,.02,1),coral,0,.27,0),mesh(cylZ(.1,.1,.09,12),metal(C.gold))));nd.position.set(D[0],D[1],D[2]-.19);nd.rotation.order='YXZ';nd.rotation.y=PI;
 const S=SCALE={k:0,v:0,n:0,on:a=>a.alive&&a.pos.y<.6&&a.pos.y>-.5&&Math.abs(a.pos.x-40.6)<2.4&&Math.abs(a.pos.z-17.2)<1.7},dp=new THREE.Vector3(...D);
 L.live(nd,(t,dt)=>{dt=Math.min(dt||0,.05);let n=0;const A=GAME.actors||[];for(let i=0;i<A.length;i++)if(S.on(A[i]))n+=A[i].scale||1;if(n>S.n+.2)ring?.(clang(n>3?1175:784,.45),{pos:dp,vol:.5});S.n=n;S.v+=((Math.min(1,n/5)-S.k)*60-S.v*5)*dt;S.k=Math.max(-.02,Math.min(1.05,S.k+S.v*dt));nd.rotation.z=2.3-4.6*S.k;
  if(HT.puff>0&&(wait-=dt)<=0){wait=.09;HT.puff--;burst?.({pos:top,n:4,colors:[0xffffff,0xf3e2d6],kind:'puff',size:.35,size2:1.1,speed:3.2,dir:up,spread:.25,life:1.3,gravity:-1})}});
 TOYS=[HT,PT,FT]}
/** The old yard answers too: the container on the crane, the neon fish, the ship. hp: pivot of the container, off: dark tube over the neon, pink: its light. */
function answers(L,hp,off,pink){const v3=(x,y,z)=>new THREE.Vector3(x,y,z),HT=TOYS[0],up=v3(0,1,0),funnel=v3(-32.5,18.6,-26.7),squeak=q=>v=>{v.tone({type:'triangle',f:820*q,f2:1500*q,t:.07,g:.3});v.tone({type:'triangle',f:1500*q,f2:900*q,t:.1,g:.2,a:.06})};
 /* rubber ducks: DUCK & CO keeps its word. Nothing is drawn while none is out */
 const N=8,dk=bake(group(mesh(ball(.3,16),matte(0xffc93a),0,.25,.02,0,0,0,[1,.8,1.2]),mesh(ball(.2,14),matte(0xffc93a),0,.6,-.16),mesh(cone(.12,.3,8),matte(0xffc93a),0,.36,.38,1),mesh(ball(.1,10),matte(0xf07f2a),0,.57,-.37,0,0,0,[1.1,.45,1]),...[-1,1].map(q=>mesh(ball(.035,8),matte(0x23262d),q*.1,.67,-.32)))),ms=dk.children.map(m=>{const I=new THREE.InstancedMesh(m.geometry,m.material,N);I.castShadow=true;I.visible=I.frustumCulled=false;L.live(I);return I}),out=[],o=new THREE.Object3D();let q=0;
 const drop=(x,z)=>{if(out.length>=N)out.shift();const a=Math.random()*6.28,k=1.5+Math.random()*2.5;out.push({p:v3(hp.position.x+Math.random()*3-1.5,11.7,0),v:v3(Math.cos(a)*k+x*3,1,Math.sin(a)*k+z*3),a:Math.random()*6.28,w:4+Math.random()*4,t:0,rest:false})};
 DUCKS={out,shot(p,d){for(const b of out){tv.copy(b.p).sub(p);tv.y+=.35;const k=tv.dot(d);if(k<0||k>60||tv.addScaledVector(d,-k).lengthSq()>.25||GAME.world?.ray(p,td.copy(d),k-.5))continue;b.v.set(d.x*4,5.5,d.z*4);b.rest=false;b.t=Math.min(b.t,4);b.w=9;ring?.(squeak(1.25),{pos:b.p,vol:.7})}}};
 const CT={c:v3(-2,14,0),r:2.4,s:1.4,x:0,z:0,vx:0,vz:0,at:-9,kick(d,k){const h=k*.3/Math.max(.45,Math.hypot(d.x,d.z));this.vz+=d.x*h;this.vx-=d.z*h;const n=GAME.time||0;if(n<this.at)this.at=-9;if(n-this.at<.22)return;this.at=n;ring?.(clang(196,1),{pos:this.c,vol:.9});burst?.({pos:v3(-2,12,0),n:10,colors:[0xd8c4a4,0xb59a7c],kind:'puff',size:.22,size2:.7,speed:1.6,jitter:1.6,life:1.1,gravity:3});drop(d.x,d.z);if(k>1.2)drop(d.x,d.z)}};
 L.live(hp,(t,dt)=>{dt=Math.min(dt||0,.05);for(const[a,v]of[['x','vx'],['z','vz']]){CT[v]+=(-CT[a]*3.2-CT[v]*.35)*dt;CT[a]+=CT[v]*dt;if(Math.abs(CT[a])>.24){CT[a]=Math.sign(CT[a])*.24;CT[v]*=-.3}}hp.rotation.set(CT.x,Math.sin(t*.31)*.09,CT.z+Math.sin(t*.7)*.02);
  if(!out.length){if(ms[0].visible)for(const m of ms)m.visible=false}else{for(let i=out.length;i--;){const b=out[i];b.t+=dt;if(b.t>10){out.splice(i,1);continue}if(b.rest)continue;b.v.y-=15.7*dt;const g=b.v.y<0?GAME.world?.ground(b.p.x,b.p.y+.25,b.p.z):null;b.p.addScaledVector(b.v,dt);b.a+=b.w*dt;
    if(g!=null&&b.p.y<=g){b.p.y=g;if(b.v.y<-2){ring?.(squeak(.85+Math.random()*.4),{pos:b.p,vol:Math.min(.7,-b.v.y*.07)});b.v.y*=-.48;b.v.x*=.72;b.v.z*=.72;b.w*=.6}else{b.rest=true;b.v.set(0,0,0)}}if(b.p.y<-9)b.t=11}
   ms.forEach(m=>{m.visible=out.length>0;m.count=out.length;out.forEach((b,i)=>{const k=Math.min(1,b.t*8,(10-b.t)*3),h=b.rest?0:Math.min(.7,Math.abs(b.v.y)*.06);o.position.copy(b.p);o.rotation.set(h*Math.sin(b.a*2),b.a,h*Math.cos(b.a*1.7));o.scale.setScalar(Math.max(.01,k)*1.15);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.instanceMatrix.needsUpdate=true})}
  if(NT.t>=0){NT.t+=dt;const T=NT.t,on=T<.6?(T*9|0)%2:T<4.6?0:T<5.2?(T*8|0)%2:1;if(on!==NT.on){NT.on=on;off.visible=!on;pink.intensity=on?NT.i:0;if(on||T<.7)ring?.(buzz,{pos:NT.c,vol:.35})}if(T>5.3){NT.t=-1;NT.on=1;off.visible=false;pink.intensity=NT.i}}
  if(SH.wait>0&&(SH.wait-=dt)<=0)HT.kick(null,.6);if(SH.puff>0&&(q-=dt)<=0){q=.12;SH.puff--;burst?.({pos:funnel,n:4,colors:[0xffffff,0xf3e2d6],kind:'puff',size:.8,size2:2.6,speed:5,dir:up,spread:.3,life:1.8,gravity:-1})}});
 /* the neon fish blows a fuse: five flickers, four dark seconds, back on */
 const buzz=v=>{v.tone({type:'sawtooth',f:118,t:.09,g:.22,lp:2400});v.noise({f:5200,q:1.2,t:.05,g:.18})},NT={c:v3(-1,7.1,19.4),r:2,t:-1,on:1,i:pink.intensity,kick(){burst?.({pos:this.c,n:14,colors:[0xffb0d0,0xffffff,0xffd98a],kind:'spark',size:.07,speed:7,life:.6,gravity:12,jitter:1.2});if(this.t<0||this.t>4.6)this.t=0}};
 /* the ship honks, and the tug has to have the last word */
 const SH={c:v3(-31,11,-26.75),r:4.6,s:1.2,at:-9,wait:0,puff:0,kick(){const n=GAME.time||0;if(n<this.at)this.at=-9;if(n-this.at<4)return;this.at=n;this.puff=9;this.wait=1.9;ring?.(horn(98,1.5),{pos:this.c,vol:1})}};
 TOYS.push(CT,NT,SH)}
function quay(L,{put,solid,cr1,conc,dark,yel,steel,tyre,LIT}){const grate=surface('grate',0x7c8793),pan=surface('metalpanel',0xa9b0ae);
 /* painted ground: one picture over five slabs */
 {const P=[],U=[],I=[];for(const[a,b,c,d]of[...QUAY,[23.9,-9.2,25,-9.1]]){const o=P.length/3;for(const[x,z]of[[a,b],[a,d],[c,d],[c,b]]){P.push(x,.014,z);U.push((x-17)/28,1-(z+33)/54)}I.push(o,o+1,o+2,o,o+2,o+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  const m=mesh(g,new THREE.MeshStandardMaterial({map:quayTex(),transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-1}));m.castShadow=false;L.group.add(m)}
 /* the dock: 12.6 x 20 m, 2.6 m deep. North side: the gate that keeps the sea out, you can walk on it */
 L.floor(TX,-2.6,-19.1,13,20.6,surface('concrete',0xa79d92),{t:.6});L.box(TX,-3.2,-30.8,12.6,3.2,3.2,paint(P.rust),{r:.08});L.box(TX,-.02,-30.8,12.6,.05,3.2,pan,{collide:false,r:0});
 {const m=mesh(ribs(12.4,2.3,.12,.9),paint(P.rust),TX,-1.35,-29.1);L.group.add(m);for(const y of[-.32,-2.5])L.box(TX,y,-29.1,12.5,.26,.3,yel,{collide:false});for(const x of[-5.4,5.4])L.box(TX+x,-2.6,-29.1,.3,2.5,.3,yel,{collide:false});const d=stencil(12,1.7,1.7);d.position.set(TX-3.4,-1.35,-29.0);L.group.add(d);const hw=group(mesh(torus(.46,.075,20),matte(C.cream)),mesh(cylZ(.1,.12,.3,12),metal(C.gold),0,0,-.06),...[0,1,2].map(i=>mesh(rbox(.86,.075,.06,.02,1),matte(C.cream),0,0,0,0,0,i*PI/3)));for(const x of[-.9,.5,1.9])L.add(hw.clone(),TX+x,-1.35,-28.86)}
 const cop=surface('concrete',0xded2bf);for(const s of[-1,1])L.box(TX+s*6.42,-.28,-19.1,.36,.32,20.2,cop,{collide:false,r:.05});L.box(TX,-.28,-8.88,13.2,.32,.36,cop,{collide:false,r:.05});
 for(const s of[-1,1])for(const y of[-1.1,-2.0])L.box(TX+s*6.24,y,-19.1,.14,.2,20,mat(0x5d4a3c,{rough:.9}),{collide:false,r:.03});
 for(const[x,z,ry]of[[28.31,-20.6,1],[40.69,-14.6,-1],[40.69,-23.2,-1]]){for(const q of[-.24,.24])L.box(x,-2.6,z+q,.07,2.62,.07,yel,{collide:false,r:.02});for(let i=0;i<7;i++)L.box(x,-2.4+i*.36,z,.06,.06,.48,yel,{collide:false,r:.02})}
 for(const[x,z,s]of[[28.33,-14,1],[28.33,-24.6,1],[40.67,-11.4,-1],[40.67,-19.2,-1]]){L.box(x,-.86,z,.14,.24,1.5,dark,{collide:false});L.box(x+s*.08,-.8,z,.08,.12,1.3,glow(0xffd9a0,2.6),{collide:false,r:.02})}
 L.stairs(34.8,-2.6,-28.05,2.2,6,2.6,pan,{ry:-PI/2});L.ramp(34.2,-2.6,-10.1,2.2,6,2.6,surface('concrete',0xc7bcae),{ry:PI/2});for(let i=1;i<8;i++)L.box(34.2-6*i/8,-2.6+2.6*i/8+.01,-10.1,.1,.05,2,yel,{rz:-.409,collide:false,r:.01});
 const wd=matte(0x94683f),kb=[];for(const z of[-14.4,-17,-19.6,-22])for(const s of[-1,1])kb.push([TX+s*(z<-21?1.75:2.15),-2.6,z]);L.scatter(mesh(rbox(.9,.3,.5,.04,1),wd,0,.15,0),kb);
 tug(L,{yel,dark,steel});
 L.scatter(tyre,[[TX-2.86,.1,-14.4,PI/2],[TX-2.86,.1,-19.2,PI/2],[TX+2.86,.1,-14.1,PI/2],[TX+2.84,.1,-21,PI/2],[28.36,-.7,-27,PI/2],[40.64,-.7,-26,PI/2]]);
 /* the little crane that holds the tug's new propeller */
 const c=group(mesh(rbox(1.9,.5,1.9,.12),dark,0,.25,0),mesh(rbox(.9,8.6,.9,.1),yel,0,4.6,0),mesh(rbox(1.7,1.7,1.6,.2),paint(P.cream),0,6.4,.5),mesh(rbox(1.76,.7,1.3,.06,1),glow(0xffd9a0,1.3),0,6.6,.5),mesh(rbox(1.9,.16,1.8,.06,1),paint(P.coral),0,7.3,.5)),jb=group(mesh(rbox(.36,.4,11,.06,1),yel,0,0,-3),mesh(rbox(1,1,1.3,.1),paint(P.coral),0,-.2,2.2),mesh(cyl(.1,.1,1.6,10),dark,0,.9,0));
 for(const z of[-7.9,2.2])jb.add(mesh(tube([[0,1.6,0],[0,.2,z]],.035,2),dark));jb.position.y=9.1;jb.rotation.y=.866;c.add(jb);L.add(c,38.6,0,-6.9);L.block(38.6,0,-6.9,1.2,8.6,1.2);
 const pr=group(mesh(torus(.46,.06,18),dark,0,0,.02),mesh(rbox(.16,1.1,.16,.05,1),matte(P.amber),0,1.0,.02),mesh(torus(.2,.05,14),metal(),0,1.6,0),mesh(cyl(.03,.03,4.5,6),dark,0,3.95,0)),pb=new THREE.Group(),pw=bake(propeller());pb.add(bake(pr),pw);pb.position.set(32.6,2.8,-12);
 const PT={c:pb.position.clone(),r:1.25,w:.25,kick(d,k){this.w=Math.min(26,this.w+k*11);ring?.(clang(392,1),{pos:this.c,vol:.8});burst?.({pos:this.c,n:9,colors:[0xffe08a,0xffb52e],kind:'spark',size:.09,speed:6,life:.5})}};
 L.live(pb,(t,dt)=>{pb.rotation.y=.5+Math.sin(t*.37)*.35;pb.rotation.z=Math.sin(t*.8)*.02;PT.w+=(.25-PT.w)*Math.min(1,(dt||0)*.45);pw.rotation.z+=PT.w*(dt||0)});L.block(32.6,1.6,-12,1.5,2.5,1.5);
 harbour(L,{dark,yel,pan,PT,LIT,conc});
 /* container street: two long rows with roofs you can run on, a double stack at the warehouse, one block to break the view */
 put(25.4,0,2,12,P.sage,{v:1,logo:0,icon:9});put(35.4,0,2,12,P.cream,{v:1,logo:1,icon:10,flip:1});put(25.4,0,17,6,P.sage,{v:1,logo:2});put(25.4,H,17,6,P.amber,{v:1,logo:6,flip:1});put(23.4,0,-14.4,6,P.teal,{v:1,logo:0});
 L.stairs(35.4,0,14,3,6,H,pan);for(const s of[-1,1])L.box(35.4+s*1.56,1.72,11,.12,.3,6.9,yel,{rx:Math.atan(H/6),collide:false});
 const deck=(x,z,w,d)=>{L.box(x,3.25,z,w,.25,d,grate);const a=w>d;for(const q of[-1,1])L.box(x+(a?0:q*(w/2-.02)),3.18,z+(a?q*(d/2-.02):0),a?w:.12,.4,a?.12:d,yel)};
 deck(20.5,-2.8,6.6,2.4);deck(30.4,5.2,6.8,2.4);deck(35.4,-8.3,2.4,8.6);
 for(const x of[34.34,36.46]){L.box(x,0,-8.2,.3,3.2,.3,yel);L.box(x,0,-8.2,.6,.24,.6,conc);L.box(x,2.35,-7.55,.14,1.4,.14,yel,{rx:.8,collide:false})}for(const x of[20.4,30.4])L.box(x,3.02,x<21?-2.8:5.2,.18,.24,2.3,dark,{collide:false});
 /* cover */
 const st=crate(1.3),R=(x,y,z,a=0)=>solid(reel(),x,y,z,a);solid(st,35.9,H,-1.6,.2);solid(crate(1.2,0xc98a4b),25,H,6.6,.4);solid(crate(1.1),43.8,0,-21.2,.1);
 cr1(37.6,18.9);solid(crate(1.4),43.75,0,.35,.12);cr1(31.8,18.5);R(43.85,0,11.8,PI/2);R(27.75,0,2.2,PI/2);R(25.4,0,-22.6,.8);solid(forklift(P.coral),37.95,0,6.6,3.08);solid(barrier(),30.6,0,-1.6,PI/2+.25);solid(barrier(),31.2,0,-6.4,.12);solid(barrier(),24.6,0,-6.6,.2);solid(barrier(),38.9,-2.6,-19.6,PI/2+.2);
 for(const[x,y,z,k]of[[30,-2.6,-20.4,C.amber],[29.4,-2.6,-19.7,C.coral],[37.45,0,-3.3,C.teal],[33.45,0,9.6,C.amber],[42.2,0,-15,C.coral],[42.9,0,-14.5,C.teal]]){L.add(barrel(k),x,y,z);L.block(x,y,z,.72,1.06,.72)}
 // an anchor as big as a car, on its way to the ship
 const m=mat(0x33475c,{rough:.45,metal:.35}),an=group(mesh(rbox(.5,3.2,.42,.14),m,0,1.9,0),mesh(torus(.42,.13,22),matte(P.coral),0,3.7,0),mesh(rbox(2.1,.36,.36,.12),m,0,3.0,0),mesh(tube([[-1.75,1.35,0],[-1.35,.55,0],[0,.2,0],[1.35,.55,0],[1.75,1.35,0]],.24,24),m),...[-1,1].map(s=>mesh(extrude([[-.5,0],[.5,0],[0,.95]],.34,.08,2),m,s*1.72,1.2,0,0,0,s*-.3)),mesh(cyl(.3,.3,.5,18).rotateX(PI/2),matte(C.amber),0,.35,0));
 an.rotation.order='YXZ';solid(an,43.7,0,-7.3,-PI/2);L.scatter(group(...[0,1,2].map(i=>mesh(torus(.62-i*.03,.15,24).rotateX(PI/2),matte(0xd9b98a),0,.15+i*.27,0))),[[26.6,0,-27.4],[43.4,0,-26.8],[18.4,0,-19]]);for(const[x,z]of[[26.6,-27.4],[43.4,-26.8],[18.4,-19]])L.block(x,0,z,1.4,.85,1.4)}

export default {id:'NeonYard',name:'Neon Yard',blurb:'Stacked containers, a crane and a sunset.',bot:5,
 sky:{top:0x5f86b8,horizon:0xffc79a,ground:0x8d7a72,sun:{az:-74,el:34,color:0xffbf84,intensity:4},exposure:1.1,fog:{color:0xf3bd9c,near:60,far:330},ambient:1.6,clouds:.55},
 build(L){const r=rng(11),conc=surface('concrete',0xc7bcae),dark=mat(0x343b46,{rough:.6,metal:.3}),yel=paint(0xf0a92c),steel=metal(0x8f99a5);
  // put(): a solid container. x,z centre, y bottom, turned along z when o.v
  const put=(x,y,z,len,c,o={})=>{const ry=(o.v?PI/2:0)+(o.flip?PI:0);L.add(container(len,c,o),x,y,z,{ry});L.block(x,y,z,o.v?W:len,H,o.v?len:W)};
  const solid=(obj,x,y,z,ry=0,s=1)=>L.add(obj,x,y,z,{ry,s,collide:'box'});
  /* ground */
  L.floor(0,0,0,50,41,conc,{t:2.6});for(const [a,b,c,d] of QUAY)L.floor((a+c)/2,0,(b+d)/2,c-a,d-b,conc,{t:3.1});const fl=mesh(plane(50,42),new THREE.MeshStandardMaterial({map:floorTex(),transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-1}),0,.012,0,-PI/2);fl.castShadow=false;L.group.add(fl);
  SEA=[[20,-82.2,200,99.6],[9.5,-26.5,15,11.8],[78,-20.7,64.8,23.4]].map(([x,z,w,d])=>({x,z,w,d,y:-2.3,deep:3}));L.waters=SEA.slice();
  // wet patches that hold the sunset
  {const wet=new THREE.MeshStandardMaterial({color:0x6d6f74,roughness:.05,metalness:.9,transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});[[-6,7.2,2.3,1.1],[5.6,-7,2.6,1],[-14.5,6.6,1.6,.9],[14,-6.4,1.9,1.2],[0,14.6,2.4,1.2],[-17.6,-14.6,1.8,1.5],[2.2,-13.8,2.8,1.1],[-20.6,1.2,1.3,2.2],[21,2,1.2,2],[9.6,6.2,1.3,.8],[18.2,15.2,2,1.2],[-10.2,14.2,1.5,1],[30.3,-22.5,1.1,2.4,-2.6],[38.8,-14.6,1.3,2,-2.6],[30.6,1.8,1.6,2.2],[41.6,9.6,1.3,2],[21.6,-28.8,2.2,1.3]].forEach(([x,z,a,b,y=0],i)=>{const m=mesh(puddleGeo(i*1.7),wet,x,y+.017,z,0,i,0,[a,1,b]);m.castShadow=false;L.group.add(m);const q=(a+b)*.72;L.waters.push({x,z,w:q,d:q,y:y+.06,deep:.06})})}
  const LIT=litGlass(1);
  /* the two canyons: 7 m walls, 12 m long, gaps with jump pads */
  // colours say where you are. Sea side: navy, teal, cream. Warehouse side: coral, rust, amber. Street 2: sage and cream. West lane: rose
  put(-13,0,-10.5,12,P.navy,{icon:9,num:11});put(-13,H,-10.5,12,P.teal,{logo:0,icon:8});put(3,0,-10.5,12,P.cream,{logo:1,flip:1});put(3,H,-10.5,12,P.navy,{logo:6,icon:9,flip:1});
  put(16,0,-10.5,6,P.cream,{});put(16,H,-10.5,6,P.teal,{logo:0});
  put(13,0,10.5,12,P.rust,{logo:2,icon:10});put(13,H,10.5,12,P.coral,{icon:8,num:13,flip:1});put(-3,0,10.5,12,P.coral,{logo:0,icon:8});put(-3,H,10.5,12,P.amber,{logo:1});
  put(-16,0,10.5,6,P.amber,{logo:1,flip:1});put(-16,H,10.5,6,P.rust,{logo:2,flip:1});
  /* side blocks with ramps to 3.5 m, then stairs to 7 m */
  for(const s of[1,-1]){put(s*15.6,0,-s,12,s>0?P.coral:P.rose,{v:1,flip:s<0,logo:s>0?6:2,icon:9});const ry=s>0?0:PI,rampM=surface('metalpanel',0xb7a892);
   L.ramp(s*18.85,0,s*5,3.3,6.6,H,rampM,{ry});for(const q of[-1,1])L.box(s*18.85+q*1.62,1.72,s*1.7,.14,.3,7.5,yel,{rx:s*Math.atan(H/6.6),collide:false});
   for(let i=1;i<9;i++)L.box(s*18.85,H*i/9+.005,s*(5-6.6*i/9),2.9,.05,.12,dark,{rx:s*Math.atan(H/6.6),collide:false});
   L.stairs(s*15.6,H,-s*1.6,3,5.4,H,surface('metalpanel',0xa9b0ae),{ry});L.box(s*15.6,6.8,-s*7.95,2.6,.2,2.3,yel);
   // cheeks, handrail beams and yellow noses: a flight of stairs, not a heap of boxes
   {const n=13,run=5.4,g=group(),cheek=extrude([[0,0],[run,0],[run,H-.03],[run-run/n,H-.03],[0,H/n-.03]],.08,.01,1).rotateY(PI/2);for(const q of[-1,1])g.add(mesh(cheek,paint(s>0?P.navy:P.teal),q*1.54,0,0),mesh(rbox(.16,.26,5.96,.05,1),yel,q*1.56,1.8,-2.49,.575));for(const q of[-1,1]){const d=stencil(s>0?9:8,1.5,1.5);d.position.set(q*1.595,1.05,-4.1);d.rotation.y=q*PI/2;g.add(d)}for(let i=0;i<n;i++)g.add(mesh(rbox(2.98,.06,.12,.02,1),yel,0,H*(i+1)/n-.02,-run*i/n-.045));L.add(g,s*15.6,H,-s*1.6,{ry})}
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
  const hang=bake(group(container(6,P.amber,{logo:1}),mesh(rbox(5,.3,1.6,.08),yel,0,3.85,0),...[-1,1].flatMap(a=>[-.7,.7].map(b=>mesh(cyl(.035,.035,1.9,6),dark,a*1.9,4.7,b)))));L.block(-2,12.2,0,6.6,3.6,3.8);
  hang.position.set(0,-5.6,0);const hp=new THREE.Group();hp.add(hang);hp.position.set(-2,17.7,0);                                  // it hangs from the trolley and swings there
  const beacon=mesh(ball(.28,12),new THREE.MeshStandardMaterial({color:0xff6a50,emissive:0xff4a30}),0,19.5,0);L.live(beacon,t=>{beacon.material.emissiveIntensity=Math.sin(t*3)>.3?4:.3});
  /* cover */
  solid(barrier(),3,0,-6.2);solid(barrier(),-4.5,0,6.2);solid(barrier(),-21,0,2.6,PI/2);solid(barrier(),40.3,0,-2.6,PI/2-.15);
  solid(reel(),9.4,0,2.9,.5);solid(reel(),-9.2,0,-4.6,1.9);solid(reel(),1.4,0,-16.6,.3);solid(reel(),-19.6,0,17,.9);
  const cr1=(x,z,y=0)=>{solid(crate(1.4),x,y,z,.1);solid(crate(1.2,0xc98a4b),x+1.45,y,z+.25,-.22);solid(crate(1.0),x+.3,y+1.4,z,.5)};cr1(-10.5,-16.4);cr1(-1.2,14.6);cr1(18.6,-23);cr1(9.4,-14.6);solid(crate(1.3),-16,7,-10.6,.3);solid(crate(1.3),16.5,7,10.8,.5);solid(crate(1.2),4.6,3.5,-.6,.2);
  solid(forklift(C.amber),-4.6,0,-15.6,2.2);solid(forklift(C.teal),11.4,0,15.9,-.9);put(15,0,-17.9,6,P.navy,{logo:0});
  const BR=[[8.2,-3.2,C.coral],[8.95,-3.5,C.teal],[8.5,-4.2,C.coral],[-8.4,3.4,C.amber],[-8.9,4.1,C.teal],[-21,-5.6,C.coral],[-21.6,-6.3,C.amber],[23.25,8.6,C.teal],[23.3,9.45,C.coral]];for(const [x,z,c] of BR){L.add(barrel(c),x,0,z);L.block(x,0,z,.72,1.06,.72)}
  L.scatter(cone1(),[[-6.8,0,-13.2],[-3.2,0,-13.2],[3.2,0,13.2],[6.8,0,13.2],[19.6,0,14.2],[-19.8,0,-14.2],[12.2,0,7.2,1],[-12.4,0,-7.4,1],[6.8,0,-18.9],[9.8,0,-19]]);
  // the lamps at the warehouse leave room for a wall run behind them
  const lp=[[-22.8,-11,PI/2],[-22.8,9,PI/2],[21.2,-10.7,-PI/2],[23.4,13.5,-PI/2],[44,-24.5,-PI/2],[44,-10.5,-PI/2],[17.9,-30.6,PI/2],[28.6,18.8,PI],[7.6,-19,0],[-12.5,-19.2,0],[-20.4,18.8,PI],[17.4,18.8,PI],[6.9,5.4,-2.2],[-6.9,-5.6,.9]];for(const q of[lp.slice(0,8),lp.slice(8)])L.scatter(lamp(),q.map(p=>[p[0],0,p[1],p[2]]));for(const p of lp)L.block(p[0],0,p[1],.4,6,.4);
  // a warm pool under every lamp: one draw call
  {const o=new THREE.Object3D(),pool=new THREE.InstancedMesh(plane(6.6,6.6).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:canvasTex(128,128,(g,w,h)=>{const q=g.createRadialGradient(64,64,0,64,64,64);[[0,255],[.25,214],[.5,122],[.75,40],[1,0]].forEach(([k,v])=>q.addColorStop(k,`rgb(${v},${v},${v})`));g.fillStyle=q;g.fillRect(0,0,w,h)}),color:new THREE.Color(0xffb060).multiplyScalar(L.night?1.1:.95),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3}),lp.length+2);
   lp.forEach((p,i)=>{o.position.set(p[0]+Math.sin(p[2])*1.08,.03,p[1]+Math.cos(p[2])*1.08);o.updateMatrix();pool.setMatrixAt(i,o.matrix)});
   const one=new THREE.Color(1,1,1),soft=new THREE.Color(.5,.5,.5);lp.forEach((_,i)=>pool.setColorAt(i,one));[[-11,1.75,.52],[9,3.4,1]].forEach(([z,y,k],i)=>{o.position.set(-23.93,y,z);o.rotation.set(0,0,-PI/2);o.scale.set(k,1,1.45);o.updateMatrix();pool.setMatrixAt(lp.length+i,o.matrix);pool.setColorAt(lp.length+i,soft)});pool.renderOrder=2;L.live(pool)}
  /* string lights over both plazas */
  const bulbs=[];for(const s of[-1,1]){const a=[s*8.5,8.9,-9.4],b=[s*8.5,8.9,9.4],y=z=>8.9-1.5*(1-(z/9.4)**2),pts=[];for(let i=0;i<=12;i++){const z=-9.4+i*18.8/12;pts.push([a[0],y(z),z]);if(i&&i<12)bulbs.push([a[0],y(z)-.14,z])}L.add(mesh(tube(pts,.025,30),dark));for(const p of[a,b])L.add(mesh(cyl(.06,.08,2.1,8),dark),p[0],7.95,p[2])}
  {const pts=[];for(let i=0;i<=8;i++){const k=i/8,p=[27.4+k*6,6.2-1.1*(1-(k*2-1)**2),7.2-k*9.6];pts.push(p);if(i&&i<8)bulbs.push([p[0],p[1]-.14,p[2]])}L.add(mesh(tube(pts,.025,20),dark));for(const [x,z] of[[27.3,7.2],[33.5,-2.4]])L.add(mesh(cyl(.06,.08,2.9,8),dark),x,4.9,z)}
  L.scatter(group(mesh(ball(.13,10),glow(0xffc070,3.4),0,-.1,0),mesh(cyl(.06,.07,.12,8),matte(C.charcoal),0,.06,0)),bulbs);
  /* west edge: stacked containers. east: harbour office and wall. south: warehouse. north: ship and railing */
  const ws=[P.navy,P.rose,P.coral,P.rust],wt=[P.teal,0,P.rust,P.amber];for(let i=0;i<4;i++){L.add(container(12,ws[i],{far:1,sides:[1],logo:[6,0,2,1][i],icon:9}),-25.7,0,-18+i*12.2,{ry:PI/2});if(i!==1)L.add(container(12,wt[i],{far:1,sides:[1],icon:8,num:11+i%3}),-25.7,H,-18+i*12.2,{ry:PI/2});L.block(-25.6,0,-18+i*12.2,3.2,i===1?H:H*2,12.2);L.block(-25.6,i===1?H:H*2,-18+i*12.2,3.2,25,12.2,0,true)}L.block(-25.6,0,0,3,25,46);   // the border goes on flush above the wall, or you hang on its edge
  const brick=surface('brick',0xc07a5c),pl=surface('plaster',0xe9d3b0);const D=20.6;L.box(24.6+D,0,7,1.2,4.6,27,surface('concrete',0xd6c8b4));L.box(24.6+D,4.6,7,1.5,.3,27.2,paint(P.teal),{collide:false});for(let i=0;i<5;i++)L.box(23.95+D,0,-5+i*5.6,.4,4.6,.6,conc);L.block(25.6+D,0,-6,2,25,56);
  L.box(31+D,-3,6,14,2.9,30,conc,{collide:false,r:.1});L.box(29.5+D,0,3,8,9,12,pl,{r:.2,collide:false});L.box(29.5+D,9,3,8.8,.6,12.8,paint(P.coral),{collide:false,r:.15});L.box(30+D,9.6,3,4,2.6,5,pl,{collide:false,r:.2});for(let i=0;i<4;i++){{L.box(25.46+D,5.6,-1.2+i*2.8,.12,1.9,1.7,dark,{collide:false});const w=mesh(plane(1.7,1.9),LIT,25.385+D,6.55,-1.2+i*2.8,0,-PI/2);w.scale.x=i%2?-1:1;L.group.add(w)}L.box(25.38+D,5.4,-1.2+i*2.8,.3,.2,2,paint(P.teal),{collide:false});L.box(25.38+D,6.5,-1.2+i*2.8,.2,.12,1.7,dark,{collide:false})}
  L.box(10.3,0,21.4,70.6,8.4,2.8,brick,{r:.1});L.box(10.3,8.3,21.2,71.2,.5,3.4,surface('concrete',0xd8cab6),{collide:false});L.block(10.3,0,21.3,71,25,2.4);L.block(10.3,8.4,21.2,71,25,2.4,0,true);for(let i=0;i<12;i++){const x=-24+i*6;L.box(x,0,20.0,.7,8.4,.5,surface('brick',0xa9654a),{collide:false})}
  for(let i=0;i<11;i++){const x=-21+i*6,up=i>1&&i<6;L.box(x,up?4.6:5,19.96,3.6,2.4,.14,glow(0xffc57e,1.05),{collide:false});{const p=mesh(plane(1.8,2.4),LIT,x-.9,up?5.8:6.2,19.885,0,PI),q=mesh(plane(1.8,2.4),LIT,x+.9,up?5.8:6.2,19.885,0,PI);q.scale.x=-1;L.group.add(p,q)}for(const q of[-1.2,0,1.2])L.box(x+q,up?4.6:5,19.9,.12,2.4,.16,dark,{collide:false});L.box(x,up?5.7:6.1,19.9,3.6,.12,.16,dark,{collide:false});L.box(x,up?4.36:4.76,19.88,4,.26,.36,conc,{collide:false})
   if(i!==1&&i!==6){const d=mesh(ribs(3.4,3,.06,.34).rotateZ(PI/2),paint([P.teal,0,P.amber,P.coral,P.teal,P.navy,0,P.coral][i%8]),x,1.6,19.9,0,PI);d.scale.y=.9;L.group.add(d);L.box(x,3.1,19.86,3.7,.3,.4,yel,{collide:false})}}
  for(let i=0;i<7;i++){const s=new THREE.Shape([[-5,0],[5,0],[5,3.6]].map(p=>new THREE.Vector2(...p)));L.add(mesh(extrude(s,14,.05,1),paint(P.teal)),-20+i*10,8.7,28)}
  /* ship: hull is a 5 m wall you can run on */
  const hullP=new THREE.Shape();hullP.moveTo(-40,0);hullP.lineTo(2,0);hullP.quadraticCurveTo(10,.4,16,6);hullP.quadraticCurveTo(10,11.6,2,12);hullP.lineTo(-40,12);hullP.closePath();const slab=(h,b=.12)=>extrude(hullP,h,b,2).rotateX(PI/2);
  const S=new THREE.Group();const sl=(y0,y1,m,s=1)=>{const q=mesh(slab(y1-y0),m,0,(y0+y1)/2,0);q.scale.z=-1;S.add(q)};sl(-3,.7,matte(0x9c3b2e));sl(.94,1.1,matte(C.cream));sl(1.34,5.0,matte(0x27466f));sl(5.2,5.5,matte(C.cream));S.position.set(0,0,-20.75);
  for(let i=0;i<9;i++){const x=-23+i*3.1;S.add(mesh(torus(.36,.09,20),metal(C.gold),x,3.6,.16),mesh(cylZ(.32,.32,.06,18),glow(0xffcf8c,1.7),x,3.6,.14))}const nm=stencil(3,5.6,1.4);nm.position.set(-1.6,2.5,.135);S.add(nm);
  for(let i=0;i<14;i++)S.add(mesh(cyl(.05,.05,1,6),matte(C.cream),-24+i*2,6.1,-.3));S.add(mesh(rbox(27,.09,.09,.03,1),matte(C.cream),-11,6.6,-.3),mesh(rbox(27,.07,.07,.03,1),matte(C.cream),-11,6.15,-.3));
  const cab=(y,w,h,d)=>{S.add(mesh(rbox(w,h,d,.3),matte(0xf5ead6),-31,y+h/2,-6),mesh(rbox(w+.06,h*.34,d-1.2,.05,1),glow(0xffd296,1.5),-31,y+h*.6,-6),mesh(rbox(w+1,.24,d+1,.1),matte(P.coral),-31,y+h,-6))};cab(5.5,9,3.2,10);cab(8.7,7.6,3,9);cab(11.7,6,2.8,7.6);S.add(mesh(cyl(1.1,1.3,4,24),plastic(P.amber),-32.5,16.3,-6),mesh(cyl(1.14,1.16,.8,24),plastic(P.navy),-32.5,17.2,-6),mesh(cyl(.09,.12,7,8),matte(C.cream),-28.6,18,-6));L.add(S,0,0,-20.75);
  {const load=[[2,1,2],[1,2,3],[2,1,2],[1,2,2]],lots=[[],[],[],[]];load.forEach((q,k)=>q.forEach((n,r)=>{const x=-21.5+k*6.3,z=-24.4-r*3.4;for(let i=0;i<n;i++)lots[(k+r*3+i*2)%4].push([x,5.6+i*H,z]);L.block(x,5.6,z,6,n*H,W)}));   // how many high, four across, three deep
   [P.coral,P.teal,P.cream,P.navy].forEach((c,k)=>L.scatter(container(6,c,{far:1}),lots[k]))}
  L.block(-10,0,-21.3,30,25,1.2);L.block(9.4,0,-21,15.2,25,1.2);L.block(-11.5,0,-21.2,27,5.5,1.2);L.block(-11.5,5.5,-21.2,27,25,1.2,0,true);                          // a border lets shots through and nobody can run on it: the hull is its own wall, .1 m in front
  for(const s of[1,-1]){const Q=[0,.25,.5,.75,1].map(t=>{const u=1-t,y=2*t*u*.4+6*t*t;return[2*u*u+20*t*u+16*t*t,-20.65-(s>0?y:12.1-y)]});for(let i=0;i<4;i++){const[a,b]=Q[i],[c,d]=Q[i+1];L.block((a+c)/2,-3,(b+d)/2,Math.hypot(c-a,d-b)+.1,8.5,.3,Math.atan2(b-d,c-a))}}   // the bow, both cheeks: nobody gets there, shots do
  for(const[x,y,w,h,d]of[[-31,5.5,9,3.2,10],[-31,8.7,7.6,3,9],[-31,11.7,6,2.8,7.6]])L.block(x,y,-26.75,w,h,d);L.block(16.4,0,-26.6,1.2,25,12.4);L.block(31,0,-33,30,25,1.2);
  const tyre=mesh(torus(.52,.2,20),matte(0x23262d));L.scatter(tyre,Array.from({length:8},(_,i)=>[-22+i*3.6,.35,-20.35]));L.scatter(bollard(),[-20,-14,-8,-1,8.5].map(x=>[x,0,-19.5]).concat([[18,0,-21.6],[18,0,-27],[27,0,-31.7],[42.4,0,-31.7],[43.7,0,-17]]));
  for(const [x,k] of[[-8,-13],[-1,3.5]])L.add(mesh(tube([[x,.55,-19.5],[(x+k)/2,1.4,-20.2],[k,5.6,-20.8]],.07,18),matte(0xd9b98a)));
  const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));L.scatter(group(mesh(rbox(.16,1.2,.16,.04,1),yel,0,.6,0),mesh(rbox(2,.12,.12,.04,1),yel,1,1.15,0),mesh(rbox(2,.09,.09,.03,1),yel,1,.72,0)),
   [...row(4,i=>[9+i*2,.2,-20.2]),...row(6,i=>[17.2,.2,-20.2-i*2,PI/2]),...row(14,i=>[17.1+i*1.95,.2,-32.2]),...row(13,i=>[44.4,.2,-32.2+i*1.97,-PI/2])]);
  L.box(12.7,0,-20.2,8.6,.35,.5,conc);L.box(17.2,0,-26.3,.5,.35,12.4,conc);L.box(30.8,0,-32.2,27.6,.35,.5,conc);L.box(44.4,0,-19.4,.5,.35,25.8,conc);
  const buoy=group(mesh(torus(.36,.1,20),plastic(C.coral)),...[0,1,2,3].map(i=>mesh(torus(.36,.106,8),matte(C.cream),0,0,0,0,0,i*PI/2)));buoy.children.slice(1).forEach(m=>m.geometry=new THREE.TorusGeometry(.36,.106,10,6,.5));L.scatter(buoy,[[14,1,-20],[21,1,-32],[44.2,1,-14.4,-PI/2]]);
  /* two signs only: a pink fish over the mezzanine, a cyan anchor on the office */
  const board=(w,h)=>mesh(rbox(w,h,.24,.12),mat(0x27303c,{rough:.6}));const pk=glow(0xff7fae,2.6),cy=glow(0x58dcea,2.4),wm=glow(0xffd9a0,2.2);
  const fp0=[[1.9,.8,.2],[1.1,.05,.2],[.2,.75,.2],[-.9,.72,.2],[-1.9,0,.2],[-.9,-.72,.2],[.2,-.75,.2],[1.1,-.05,.2],[1.9,-.8,.2],[1.7,0,.2],[1.9,.8,.2]],off=mesh(tube(fp0,.09,60),mat(0x5a3044,{rough:.35}),-1,7.1,19.55,0,PI);off.castShadow=off.visible=false;L.live(off);
  const fish=group(board(5.4,2.7),mesh(tube(fp0,.075,90),pk),mesh(ball(.13,12),wm,-1.15,.18,.2),mesh(tube([[-.4,.45,.2],[-.15,0,.2],[-.4,-.45,.2]],.05,12),wm));L.add(fish,-1,7.1,19.55,{ry:PI});
  const an=group(board(3.2,3.8),mesh(torus(.3,.075,22),cy,0,1.2,.2),mesh(tube([[0,.9,.2],[0,-1.35,.2]],.075,4),cy),mesh(tube([[-.65,.45,.2],[.65,.45,.2]],.075,4),cy),mesh(tube([[-1.15,-.35,.2],[-.9,-1.05,.2],[0,-1.4,.2],[.9,-1.05,.2],[1.15,-.35,.2]],.075,30),cy),mesh(tube([[-1.25,1.55,.17],[1.25,1.55,.17]],.04,4),wm));L.add(an,23.7+D,6.9,11.4,{ry:-PI/2});
  const pink=L.light(-1,6.4,17.6,0xff86b0,26,11);L.light(22.2+D,6,11.4,0x5fdcea,24,12);L.light(-3.4,2.5,-1.6,0xffc080,16,8);L.light(3.4,2.5,-1.6,0xffc080,16,8);L.light(-1,2.6,17.6,0xffc27a,14,9);L.light(34.5,.2,-17.6,0xffbf78,20,9);
  /* beyond the edge: sea, headland, town */
  const wn=normalFromHeight(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);const q=rng(5);for(let i=0;i<150;i++){const x=q()*w,y=q()*h,a=18+q()*40,b=4+q()*7,l=q()<.5;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,l?'rgba(255,255,255,.35)':'rgba(0,0,0,.3)');f.addColorStop(1,'rgba(128,128,128,0)');g.save();g.translate(x+ox,y+oy);g.scale(a,b);g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()}}},3);wn.wrapS=wn.wrapT=THREE.RepeatWrapping;wn.repeat.set(70/900,70/900);
  const ss=new THREE.Shape([[-450,-450],[450,-450],[450,450],[-450,450]].map(p=>new THREE.Vector2(...p))),sh=new THREE.Path([[28.1,8.9],[28.1,29.4],[40.9,29.4],[40.9,8.9]].map(p=>new THREE.Vector2(...p)));ss.holes.push(sh);
  const sea=mesh(new THREE.ShapeGeometry(ss),new THREE.MeshStandardMaterial({color:0x2b7484,roughness:.24,normalMap:wn,normalScale:new THREE.Vector2(.55,.55)}),0,-2.3,0,-PI/2);sea.castShadow=false;L.live(sea,t=>{wn.offset.set(t*.012,t*.021)});
  const land=surface('grass',0x9db26a);for(const [x,z,w,d] of[[-20,66,190,90],[-95,-10,130,120]])L.box(x,-3,z,w,2.9,d,land,{collide:false,r:0,shadow:false});
  const hill=mesh(ball(1,20),matte(0x7f9a5e));hill.scale.y=.42;const hills=[];for(let i=0;i<13;i++)hills.push([-130+i*17+r()*8,-4,104+r()*36,r()*6,20+r()*16]);for(let i=0;i<7;i++)hills.push([-112-r()*36,-4,-60+i*22,r()*6,18+r()*15]);L.scatter(hill,hills);
  const far=mesh(ball(1,20),matte(0x7d8f94));far.scale.y=.36;L.scatter(far,Array.from({length:15},(_,i)=>[-150+i*26+r()*12,-6,-205-r()*50,r()*6,26+r()*26]).concat(Array.from({length:7},(_,i)=>[190+r()*30,-6,-130+i*36,0,26+r()*22])));
  const house=(c,rf)=>group(mesh(rbox(6,6,5,.25,1),matte(c),0,3,0),mesh(extrude([[-3.5,0],[3.5,0],[0,3]],5.4,.12,1),matte(rf),0,6,0),mesh(rbox(.9,2.2,.9,.1,1),matte(0xb0654a),1.6,8,.8),...[-1.6,1.6].flatMap(x=>[1.8,4.3].flatMap(y=>[-1,1].map(s=>mesh(new THREE.BoxGeometry(1.1,1.3,.12),glow(0xffc77e,1.4),x,y,s*2.5)))));
  [[0xf2dfc0,0xb9553f],[0xe9b89a,0x4c6f7f],[0xc9d8cf,0xa8593f]].forEach(([a,b],k)=>L.scatter(house(a,b),Array.from({length:15},(_,i)=>i<10?[-86+i*13+k*4.3+r()*3,-.2+(i%3)*1.2+k*2.4,46+k*13+r()*6,PI+(r()-.5)*.5,1+r()*.35]:[-52-k*13-r()*5,k*1.4,-46+(i-10)*19+k*6,PI/2+(r()-.5)*.4,1+r()*.3])));
  const tree=group(mesh(cyl(.3,.45,2.4,10),matte(C.darkwood),0,1.2,0),mesh(ball(1.9,14),matte(0x5f8a4c),0,3.6,0),mesh(ball(1.3,12),matte(0x74a058),.9,4.7,.4),mesh(ball(1.2,12),matte(0x5f8a4c),-1,4.4,-.3));L.scatter(tree,Array.from({length:46},(_,i)=>i<30?[-90+i*5.4+r()*4,-.2,37+r()*48,r()*6,.9+r()*.8]:[-40-r()*50,-.2,-46+r()*92,r()*6,.9+r()*.8]));
  const lh=group(mesh(ball(14,24),matte(0x86957a),0,-6,0,0,0,0,[1.5,.7,1.2]),mesh(lathe([[2.4,0],[1.5,14],[2,14.2],[2,14.8],[1.2,14.8]],24),matte(0xf6ead4),0,3,0),mesh(lathe([[2.22,3],[1.96,7],[0,7]],24),matte(P.coral),0,3,0),mesh(lathe([[1.84,9],[1.6,12.6],[0,12.6]],24),matte(P.coral),0,3,0),mesh(cyl(1,1,2,16),glow(0xffe0a0,4),0,18.8,0),mesh(cone(1.6,1.6,20),matte(P.coral),0,20.6,0));L.add(lh,86,-2,-98,{s:1.35});
  const fc=group(...[-6,6].flatMap(x=>[-4,4].map(z=>mesh(rbox(1,24,1,.1,1),matte(0x8a7c86),x,12,z))),mesh(rbox(2,2,46,.2,1),matte(0x8a7c86),0,25,-8),mesh(rbox(14,1.4,1.4,.2,1),matte(0x8a7c86),0,15,4),mesh(rbox(1.4,14,1.4,.2,1),matte(0x8a7c86),0,32,2),...[[-28,26],[18,26]].map(([z,y])=>mesh(tube([[0,38.5,2],[0,y,z]],.22,2),matte(0x8a7c86))));L.scatter(fc,[[-72,-2,-62,.2,1],[-98,-2,-70,.2,1],[66,-2,44,-1.3,.9]]);
  const hulk=c=>group(mesh(lathe([[0,-.8],[.9,-.6],[1.3,.2],[1.35,.5],[1.2,.5],[1.1,.2],[0,.1]],20),matte(c),0,0,0,0,0,0,[1,1,2.1]),mesh(rbox(1.3,1.2,1.5,.2),matte(C.cream),0,1.1,.5),mesh(rbox(1.36,.5,1.1,.05,1),glow(0xffd296,1.6),0,1.3,.5),mesh(rbox(1.6,.14,1.8,.06,1),matte(c),0,1.75,.5),mesh(cyl(.05,.07,3.4,8),matte(C.cream),0,2,-.9)),boat=c=>bake(hulk(c));
  L.add(hulk(P.sage),48.2,-1.9,-20.6,{s:1.5,ry:.12});                                                         // moored at the east walk
  [[P.coral,24,-44,.5],[P.amber,40,-52,1.1]].forEach(([c,x,z,ry],i)=>{const b=boat(c);b.position.set(x,-2,z);b.scale.setScalar(1.35);L.live(b,t=>{b.position.y=-2+Math.sin(t*.9+i*2)*.14;b.rotation.set(Math.sin(t*.8+i)*.05,ry,Math.sin(t*1.1+i*3)*.07)})});
  /* flag on the crane, funnel smoke, gulls */
  const fg=new THREE.PlaneGeometry(2.6,1.5,12,1).translate(1.3,0,0),fp=fg.attributes.position,flag=mesh(fg,new THREE.MeshStandardMaterial({color:P.coral,side:2,roughness:.8}),16.6,20.9,1.9);L.add(mesh(cyl(.05,.07,3,8),dark),16.6,20.4,1.9);L.live(flag,t=>{for(let i=0;i<fp.count;i++){const x=fp.getX(i);fp.setZ(i,Math.sin(x*2.6-t*5)*.17*x)}fp.needsUpdate=true});
  const M=new THREE.Matrix4(),smoke=new THREE.InstancedMesh(ball(1,12),new THREE.MeshStandardMaterial({color:0xf3e2d6,roughness:1}),7);smoke.frustumCulled=false;L.live(smoke,t=>{for(let i=0;i<7;i++){const k=(t*.09+i/7)%1,s=(.4+k*2.6)*Math.min(1,(1-k)*4);M.makeScale(s,s*.85,s).setPosition(-32.5+k*9,18.6+k*9,-26.7-k*3+Math.sin(i*2)*.7);smoke.setMatrixAt(i,M)}smoke.instanceMatrix.needsUpdate=true});
  const gw=new THREE.Shape([[0,.22],[.9,.3],[1.5,0],[.8,.02],[0,-.18]].map(p=>new THREE.Vector2(...p)));
  // four gulls in two draw calls
  const GN=4,gb=new THREE.InstancedMesh(ball(.2,10).scale(1,.9,2.4),matte(C.white),GN),gg=new THREE.InstancedMesh(extrude(gw,.04,.01,1).rotateX(PI/2),new THREE.MeshStandardMaterial({color:0xe6e2dc,roughness:.8,side:2}),GN*2),go=new THREE.Object3D(),GM=new THREE.Matrix4(),GS=new THREE.Matrix4();gb.frustumCulled=gg.frustumCulled=false;go.rotation.order='YXZ';L.live(gg);
  L.live(gb,t=>{for(let i=0;i<GN;i++){const a=t*(.16+i*.02)+i*1.6,R=20+i*5,f=Math.sin(t*7+i*2)*.4*Math.max(0,Math.sin(t*.7+i))+.1;go.position.set(Math.cos(a)*R+10,24+i*1.3+Math.sin(t*.5+i)*1.2,Math.sin(a)*R-14);go.rotation.set(0,PI-a,.25);go.updateMatrix();gb.setMatrixAt(i,go.matrix);
   for(let k=0;k<2;k++){GM.makeRotationZ(k?-f:f);if(k)GM.multiply(GS.makeScale(-1,1,1));gg.setMatrixAt(i*2+k,GM.premultiply(go.matrix))}}gb.instanceMatrix.needsUpdate=gg.instanceMatrix.needsUpdate=true});
  quay(L,{put,solid,cr1,conc,dark,yel,steel,tyre,LIT});answers(L,hp,off,pink);
  // the barrels are tuned: nine notes, so a burst across the yard plays a little tune
  BR.forEach(([x,z,c],i)=>{const at=new THREE.Vector3(x,.6,z),top=new THREE.Vector3(x,1.1,z),up=new THREE.Vector3(0,1,0),f=[262,294,330,392,440,523,587,659,784][i];let last=-9;TOYS.push({c:at,r:.5,s:.5,kick(){const n=GAME.time||0;if(n<last)last=-9;if(n-last<.09)return;last=n;ring?.(clang(f,.8),{pos:at,vol:.7});burst?.({pos:top,n:5,colors:[c,0xfff1d6],kind:'puff',size:.12,size2:.03,speed:3.4,dir:up,spread:.35,life:.7,gravity:9})}})});
  /* play spots */
  L.pad(-5,0,-10.5,9.2);L.pad(5,0,10.5,9.2);L.pad(21.6,0,16,9.4,[-4.2,-3.6]);L.pad(-21.6,0,-16,9.4,[4.2,3.6]);L.pad(34.5,-2.3,-16.2,5.6,[0,.6]);L.pads.at(-1).tight=true;L.pad(42.8,0,-30.2,8,[-4,3.6]);
  L.shrine(30.6,0,9.4);L.shrine(22.4,0,-28.6,.5);L.shrine(34.5,-2.3,-20);L.shrine(41.4,0,13.2,PI/2);L.shrine(-21,0,13.4);L.health(-1.5,3.5,-1.7);L.health(-21,0,-3);L.health(5.6,0,-15);L.health(34.5,0,-30.7);L.health(43,0,-15.6);
  const sp=(x,y,z,tx,tz)=>L.spawn(x,y,z,Math.atan2(x-tx,z-tz));
  for(const a of[[-21.5,0,-12,-21,4],[-17.5,0,-14.6,0,-14.6],[20.5,0,-7.6,10,-7],[7,0,-13.4,-10,-13.4],[-20,0,7.6,-10,7],[21.5,0,12.6,10,14.8],[-13,0,14.8,0,14.8],[17.4,0,13.5,0,13.2],[-9.5,0,7,8,6],[9.5,0,-7,-8,-6],[-15.6,3.5,-3.6,0,-1],[15.6,3.5,3.6,0,-1],[6.4,3.5,18.5,-9,18.5],[-9,7,-10.5,10,-10.5],[8.4,7,10.5,-8,10.5],[-7.6,0,-1.6,10,-1.6],[19.4,0,-25.6,34,-18],[27,0,-30.8,34,-18],[43.2,0,-21.5,34,-18],[30,-2.6,-26.2,30,-14],[39,-2.6,-11,38,-22],[29,0,11,30.4,0],[42.6,0,5.4,40,-6],[42.8,0,18,36,14],[35.6,3.5,5.6,35.4,-10],[33.4,.9,-13.9,33,-24]])sp(...a);
  L.sounds={water:[[12,-1,-23],[31,-1,-35],[47,-1,-20]],sign:[[-1,7,19.4],[23.6+D,6.9,11.4]]};
 }};
