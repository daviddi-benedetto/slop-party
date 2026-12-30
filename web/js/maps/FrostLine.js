// FrostLine: a ski station at sunset. Cable-car hall (north), log chalet, cliff with an ice cave (west), ski run from the 7 m start deck.
// Behind it the valley (x 23..37 and z 20..32): a frozen lake you slide on, a fishing cabin with a roof terrace, a snow ski jump, a tunnel through the glacier and an ice shelf.
import {THREE,C,mesh,rbox,mat,plastic,matte,metal,glow,ball,cyl,cylZ,torus,cone,lathe,extrude,tube,group,bake,canvasTex} from './lean.js';
import {surface} from '../surfaces.js';
import {uvBox} from '../level.js';
import rock from '../surfaces/rock.js';import {bus} from '../util.js';import {G as GAME} from '../game/state.js';import {litGlass} from './extras.js';
let rockT;const rockTex=(m,s=4.5)=>{rockT||=rock.build(THREE);for(const k of['map','normalMap','roughnessMap']){const t=m[k]=rockT[k].clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/s,1/s);t.anisotropy=8;t.needsUpdate=true}return m};
const PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y,z=0)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y),c=f(z-Z),l=k=>mix(mix(hash(X,Y,Z+k),hash(X+1,Y,Z+k),a),mix(hash(X,Y+1,Z+k),hash(X+1,Y+1,Z+k),a),b);return mix(l(0),l(1),c)};
const fbm=(x,y,z=0)=>noise(x,y,z)*.55+noise(x*2.1,y*2.1,z*2.1+9)*.3+noise(x*4.3,y*4.3,z*4.3+4)*.15;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const slab=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const rb=(w,h,d,r,n=1)=>rbox(w,h,d,r,n);   // one bevel step: hundreds of these are in the map
const col=h=>new THREE.Color(h);

/** How deep are you on the lake? Below 1 = ice. Two pools that melt into each other: the east arm and the south pool. */
const lake=(x,z)=>{const a=Math.hypot((x-30)/6.6,(z-17.5)/9.6),b=Math.hypot((x-20.5)/14,(z-26)/5.1),k=.22,h=cl(.5+(b-a)/k/2);return mix(b,a,h)-k*h*(1-h)+Math.sin(x*.9+z*.4)*.03+Math.sin(z*1.3-x*.5)*.025};
/** Ice has no grip: speed fades slowly and turns wide. Runs after everybody moved; blows and dashes keep their full force. */
const GRIP=17,GLIDE=5,ice0=new WeakMap();
function skate(t,dt){const A=GAME.actors;if(!A||!(dt>0))return;for(const a of A){const m=a.mv;if(a.horde||!m)continue;let q=ice0.get(a);if(!q)ice0.set(a,q={on:false,x:0,z:0});const v=a.vel,on=a.alive&&a.onGround&&a.pos.y<.3&&a.pos.y>-.3&&!(a.dash.t>0)&&lake(a.pos.x,a.pos.z)<1;
  if(on&&q.on&&!a.hitWall){const dx=m.vx-q.x,dz=m.vz-q.z,l=Math.hypot(dx,dz),push=Math.hypot(a.intent?.x||0,a.intent?.z||0)>.1,k=(push?GRIP:GLIDE)*dt;let x=m.vx,z=m.vz;
   if(a.slide.on){const s=Math.hypot(x,z),w=Math.hypot(q.x,q.z)-1.5*dt;if(s>.1&&w>s&&w-s<1){x*=w/s;z*=w/s}m.slideT-=dt*.6}else if(l>k){x=q.x+dx/l*k;z=q.z+dz/l*k}
   if(x-x===0&&z-z===0){v.x+=x-m.vx;v.z+=z-m.vz;m.vx=x;m.vz=z}}
  q.on=on;q.x=v.x;q.z=v.z}}

/* Toys that answer: a big puck with two goals and a brass bell. Shoot them, blow them up, run into them. {c: where, r: size, kick(direction, power)} */
let TOYS=[],burst,ring;import('../fx/particles.js').then(m=>burst=m.burst).catch(()=>{});import('../audio.js').then(m=>ring=m.playFn).catch(()=>{});const tv=new THREE.Vector3(),td=new THREE.Vector3();
bus.on('shot',e=>{if(!TOYS.length||!e.pos||!e.dir)return;for(const t of TOYS){tv.copy(t.c).sub(e.pos);const k=tv.dot(e.dir);if(k<0||k>70||tv.addScaledVector(e.dir,-k).lengthSq()>(t.r+.12)**2)continue;td.copy(e.dir);if(k>1&&GAME.world?.ray(e.pos,td,k-t.r))continue;t.kick(e.dir,Math.min(1.6,.7+(e.def?.damage||20)*(e.def?.pellets||1)/90))}});
bus.on('explode',e=>{if(!e.pos||!(e.r>0))return;for(const t of TOYS){const d=tv.copy(t.c).sub(e.pos).length();if(d<e.r+1.5)t.kick(tv.normalize(),1.7-d/(e.r+1.5))}});
/** Strike a bell: a hum, a bright partial and the clank of the clapper. */
const bell=(f,q)=>v=>{v.tone({f,t:1.9,g:.34*q});v.tone({f:f*2.41,t:1.1,g:.16*q});v.tone({f:f*4.2,t:.4,g:.09*q})};

export default {id:'FrostLine',name:'Frost Line',blurb:'Ski down, ride the walls, stay warm',bot:5,
 sky:{top:0x4f8fd6,horizon:0xffdcc0,ground:0xb9c6de,sun:{az:-32,el:38,color:0xffd2a0,intensity:3.2},fog:{color:0xe9dfe6,near:55,far:330},ambient:.95,clouds:.45,exposure:.92},
 build(L){seed=7;TOYS=[];
 /* ---- materials ---- */
 const SNOW=surface('snow',0xe9eef7),vSnow=surface('snow',C.white).clone();vSnow.vertexColors=true;const vIce=surface('ice',C.white,{rough:.22}).clone();vIce.vertexColors=true;vIce.emissive=col(0x2f8fd0);vIce.emissiveIntensity=.16;
 const vRock=rockTex(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
 const STONE=surface('stone',0xb9aca6),HONEY=surface('planks',0xd08a4a),LOG=matte(0xc9813f),LOGS=[LOG,matte(0xb87235),matte(0xd6934f)],LOGEND=matte(0xe9b777),TEAL=surface('planks',0x2f8580),DARK=surface('planks',0x7d4a2b),DECK=surface('planks',0xb98556),CREAM=matte(0xffeccb),RED=plastic(0xd8402f),AMB=plastic(C.amber),IRON=metal(0x59626f),BLK=matte(0x2b2f38),BARK=matte(0x70452a),PALE=matte(0xb88656),
  WARM=mat(0xffc46a,{glow:1.7,emissive:0xffa43c,rough:.5}),GLS=mat(0x2c4a63,{rough:.08,metal:.35}),PUFF=matte(0xf3f6fb),ICE=mat(0xb4e6ff,{rough:.1,glow:.42,emissive:0x5cc0f5});
 const add=(g,m,x,y,z,rx=0,ry=0,rz=0,s=1)=>{const o=mesh(g,m,x,y,z,rx,ry,rz,s);L.group.add(o);return o};
 /* ---- builders ---- */
 /** Sculpted face from (x0,z0) to (x1,z1), facing (dz,-dx). Strata ledges hold snow. h may be a function of 0..1. */
 const cliff=(x0,z0,x1,z1,y0,h,o={})=>{const len=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/len,dz=(z1-z0)/len,H=typeof h==='function'?h:()=>h,hm=Math.max(H(0),H(.5),H(1)),nx=Math.max(2,Math.round(len/.45)),ny=Math.max(2,Math.round(hm/.3)),P=[],K=[],U=[],I=[],a=col(o.ice?0x7cc4ee:0xa8948f),b=col(o.ice?0xd6f2ff:0xd2bcae),d=col(o.ice?0x3f86c4:0x857a90),w=col(o.ice?0xf2fbff:0xf0f4fb),c=new THREE.Color();
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){const u=i/nx,s=u*len,v=j/ny,y=y0+v*H(u),X=x0+dx*s,Z=z0+dz*s,n=fbm(X*.45+3,y*.5,Z*.45),st=y*.85+n*2.2+noise(X*.2,Z*.2)*2,f=st-Math.floor(st),edge=(i&&j&&i<nx&&j<ny)?1:0,led=o.ice?fbm(X*.9,y*.6,Z*.9):1-ss(.0,.75,f)*.8,p=edge*(.03+(o.amp??.34)*(led*.6+n*.5));
   P.push(X+dz*p,y,Z-dx*p);U.push(s,y);const g=fbm(X*1.3,y*1.6,Z*1.3);c.copy(a).lerp(b,ss(.35,.75,g)).lerp(d,ss(.55,.95,f)*.75*(o.ice?.5:1));if(!o.ice)c.lerp(w,Math.max(ss(.12,.05,f)*ss(.5,.6,noise(X*.8,y*.7,Z*.8))*.6,ss(.9,.99,v)));else c.lerp(w,ss(.62,.8,g)*.8);K.push(c.r,c.g,c.b)}
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=i*(ny+1)+j,r=q+ny+1;I.push(q,q+1,r,r,q+1,r+1)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setIndex(I);G.computeVertexNormals();add(G,o.ice?vIce:vRock,0,0,0)};
 /** Puffy snow blanket whose top sits at y. */
 const blanket=(x,y,z,w,d,t=.45,o={})=>add(uvBox(w+(o.lip??.3),t,d+(o.lip??.3),Math.min(.2,t*.45)),SNOW,x,y-t+.045,z,0,o.ry||0,0).translateY(t/2);
 const pieces=(a0,a1,y0,h,ops)=>{const R=[];let a=a0;for(const [c,w,b=0,t=2.6] of [...ops].sort((p,q)=>p[0]-q[0])){if(c-w/2>a)R.push([a,c-w/2,y0,y0+h]);if(t<h)R.push([c-w/2,c+w/2,y0+t,y0+h]);if(b>0)R.push([c-w/2,c+w/2,y0,y0+b]);a=c+w/2}if(a<a1)R.push([a,a1,y0,y0+h]);return R};
 /** Wall along x (ax='x', at z=f) or along z. ops: [centre, width, bottom, top] openings above the floor. logs: stacked round logs. */
 const wall=(ax,f,a0,a1,y0,h,t,m,ops=[],logs)=>{for(const [p,q,b,e] of pieces(a0,a1,y0,h,ops)){const c=(p+q)/2,l=q-p,X=ax==='x'?c:f,Z=ax==='x'?f:c,W=ax==='x'?l:t,D=ax==='x'?t:l;
   if(!logs){L.box(X,b,Z,W,e-b,D,m,{r:0});continue}
   L.block(X,b,Z,W,e-b,D);const n=Math.max(1,Math.round((e-b)/.36)),r=(e-b)/n/2;for(let i=0;i<n;i++){const y=b+r*(2*i+1),g=new THREE.CylinderGeometry(r*1.12,r*1.12,l+.02,10);add(g,LOGS[(i*2+Math.round(b*3))%3],X,y,Z,ax==='x'?0:PI/2,0,ax==='x'?PI/2:0)}}};
 const frame=(ax,f,c,w,h,y,m=CREAM,t=.62)=>{const P=(a,b,W,H)=>ax==='x'?add(rb(W,H,t,.05),m,a,b,f):add(rb(t,H,W,.05),m,f,b,a);P(c-w/2+.02,y+h/2,.2,h);P(c+w/2-.02,y+h/2,.2,h);P(c,y+h+.06,w+.5,.26)};
 const rails=[],rail=(x0,z0,x1,z1,y)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/1.25)),ry=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<n;i++){const t=(i+.5)/n;rails.push([mix(x0,x1,t),y,mix(z0,z1,t),ry,1])}L.block((x0+x1)/2,y,(z0+z1)/2,l,1,.12,ry)};
 /** Gable roof: timber slabs with a fat snow blanket. ridge 'x' or 'z'. ov: overhang at eaves, e0/e1 at the gable ends. */
 const gable=(x0,x1,z0,z1,y,rise,ridge,ov,e0,e1,under)=>{const xc=(x0+x1)/2,zc=(z0+z1)/2,hd=ridge==='x'?(z1-z0)/2:(x1-x0)/2,a=Math.atan2(rise,hd),W=(hd+ov)/Math.cos(a),len=(ridge==='x'?x1-x0:z1-z0)+e0+e1,mid=(e1-e0)/2;
  for(const s of[-1,1])for(const [t,off,m,g] of [[.26,.02,under,0],[.5,.36,SNOW,.12]]){const o=s*((hd+ov)/2+g/2)+s*Math.sin(a)*(off+t/2),cy=y+rise-Math.tan(a)*(hd+ov)/2+Math.cos(a)*(off+t/2)-t/2;
   ridge==='x'?L.box(xc+mid,cy,zc+o,len+g*2,t,W+g,m,{rx:s*a,r:t*.42,collide:!g||true}):L.box(xc+o,cy,zc+mid,W+g,t,len+g*2,m,{rz:-s*a,r:t*.42})}
  return a};
 const icic=[],eave=(x0,z0,x1,z1,y)=>{const l=Math.hypot(x1-x0,z1-z0);for(let s=.2;s<l;s+=.24+rnd()*.5)icic.push([mix(x0,x1,s/l),y,mix(z0,z1,s/l),rnd()*6,.35+rnd()*rnd()*1.1])};
 const drifts=[],drift=(x0,z0,x1,z1,n)=>{for(let i=0;i<n;i++){const t=(i+rnd()*.8)/n;drifts.push([mix(x0,x1,t),-.05,mix(z0,z1,t),rnd()*6,.7+rnd()*.9])}};
 const wins=[],win=(x,y,z,ry)=>wins.push([x,y,z,ry,1]);

 /** A small fire on three logs, seen from -x. */
 const fire=(x,y,z,s=1)=>{const g=group(),o=[[0,0],[.1,.05],[.14,.15],[.1,.3],[.045,.42],[0,.52]],n=[[0,0],[.07,.03],[.09,.1],[.055,.21],[0,.33]];for(const [a,b,k,t] of [[0,-.3,.85,.12],[.05,-.12,1.25,-.05],[-.04,.08,1.05,.08],[.04,.27,.75,-.14]]){g.add(mesh(lathe(o,10),glow(0xff7a1e,1.7),a,.12,b,t,b*9,-t,k),mesh(lathe(n,8),glow(0xffd257,2.6),a-.07,.13,b,t,0,0,k))}for(const [b,q] of [[-.2,.25],[.2,-.25],[0,0]])g.add(mesh(cylZ(.075,.075,.75,8),BARK,q?0:-.05,q?.07:.17,b,0,PI/2+q,0));L.add(g,x,y,z,{s})};
 /* ---- ground: trodden snow, groomer tracks ---- */
 L.block(7,-1,6,66,1,58);
 {const nx=100,nz=86,g=new THREE.PlaneGeometry(61,53,nx,nz).rotateX(-PI/2).translate(7,0,6),p=g.attributes.position,K=new Float32Array(p.count*3),U=g.attributes.uv,a=col(0xf1f4fa),b=col(0xc3cfe4),t=col(0xb2bfd8),c=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),n=fbm(x*.3+8,z*.3),path=Math.max(ss(3.4,1.2,Math.abs(z+4.2+Math.sin(x*.3)))*ss(-13,-10,x),ss(3,1,Math.abs(x-7.2+Math.sin(z*.25)*1.2))*ss(-18,-14,z),ss(2.6,1,Math.abs(z-10.3))*ss(-14,-10,x)*ss(8,5,x),ss(2.6,1,Math.abs(x-25.4+Math.sin(z*.4)*.5))*ss(23.4,24.4,x)*ss(9,6,z),ss(2.4,1,Math.abs(z-23.8+Math.sin(x*.5)*.5))*ss(8,6,x)*ss(20.5,21.5,z),ss(2.4,1,Math.abs(x-9.8))*ss(10,12,z)*ss(23,21,z),ss(2.4,1,Math.abs(z+14.4))*ss(19,22,x)),r=Math.hypot(x-.5,z-3.5),tr=ss(.42,.25,Math.abs(Math.abs(Math.hypot(x-9,z+5)-12.2)-1.15))*(.5+.5*Math.sin(Math.atan2(z+5,x-9)*150))*ss(16,12,r);
   c.copy(a).lerp(b,cl(path*(.35+n*.8))).lerp(t,cl(tr)*.8);const inn=(x>-11.8&&x<5.8&&z<-9.2)||(x>12.1&&z>-8.9&&z<4.9)||(x<-17&&x>-21&&z>-6.4&&z<12)||(x<-12.2&&x>-18&&((z>-.2&&z<3.2)||(z>8.4&&z<12)))||(x<-7.8&&z>12&&(x>-21.2&&x<-16.8||z>21.4))||(x>28&&x<36.6&&z>-3&&z<4)||(x>30&&z<-9),f=x>7||z>20?lake(x,z):9;p.setY(i,inn?-.08:f<1.5?mix(-.09,.12,ss(.9,1.2,f))-ss(1.2,1.5,f)*.1:(n-.5)*.05-tr*.03+.02);K.set([c.r,c.g,c.b],i*3);U.setXY(i,x,z)}
  g.setAttribute('color',new THREE.BufferAttribute(K,3));g.computeVertexNormals();add(g,vSnow,0,0,0).castShadow=false}

 /* ---- west: cliff, ice cave, start deck ---- */
 const S=(x0,x1,z0,z1,y0,y1)=>L.block((x0+x1)/2,y0,(z0+z1)/2,x1-x0,y1-y0,z1-z0);
 S(-23,-21,-6.5,12,0,3);S(-17,-12,-6.5,-.2,0,3);S(-17,-12,3.2,8.4,0,3);S(-23,-21,12,32,0,3);S(-17,-12,12,21.7,0,3);S(-12,-8,20,21.7,0,7);S(-21,-8,25.5,32,0,3);S(-23,-21,20,32,3,7);S(-21,-17,20,21.7,3,7);S(-21,-17,25.5,32,3,7);S(-17,-8,21.7,32,3,7);S(-17,-12,20,21.7,3,7);S(-23,-12,-6.5,8,3,3.5);S(-23,-12,8,20,3,7);
 cliff(-23,-6.5,-21,-6.5,0,3.5);cliff(-21,-6.5,-17,-6.5,3,.5,{amp:.1});cliff(-17,-6.5,-12,-6.5,0,3.5);
 cliff(-12,-6.5,-12,-.2,0,3.5);cliff(-12,-.2,-12,3.2,3,.5,{amp:.1});cliff(-12,3.2,-12,8,0,3.5);cliff(-12,8,-12,8.4,0,7,{amp:.05});cliff(-12,8.4,-12,12,3,4);cliff(-12,12,-12,13,0,7,{amp:.15});cliff(-23,8,-12,8,3.5,3.5);
 // cave lining
 const ice={ice:1,amp:.34};cliff(-21,-6.5,-21,25.5,0,3,ice);cliff(-17,21.7,-17,12,0,3,ice);cliff(-21,25.5,-8,25.5,0,3,ice);cliff(-8,21.7,-17,21.7,0,3,ice);cliff(-21,21.7,-21,25.5,3,4,ice);cliff(-17,25.5,-17,21.7,3,4,ice);cliff(-21,25.5,-17,25.5,3,4,ice);cliff(-17,21.7,-21,21.7,3,4,ice);
 for(const [a,b,y,h] of [[21.2,21.7,0,7],[21.7,25.5,3,4],[25.5,27.5,0,7]])cliff(-8,a,-8,b,y,h,{ice:1,amp:h>5?.05:.3});cliff(-17,-.2,-17,-6.5,0,3,ice);cliff(-17,8.4,-17,3.2,0,3,ice);cliff(-12,-.2,-17,-.2,0,3,ice);cliff(-17,3.2,-12,3.2,0,3,ice);cliff(-12,8.4,-17,8.4,0,3,ice);cliff(-17,12,-12,12,0,3,ice);
 for(const [x,z,w,d] of [[-19,2.75,4,18.5],[-14.5,1.5,5,3.4],[-14.5,10.2,5,3.6],[-19,16.85,4,9.7],[-12.5,23.6,9,3.8]]){const g=uvBox(w,.1,d,0),n=g.attributes.position.count,k=new Float32Array(n*3).fill(.62);for(let i=0;i<n;i++){k[i*3]=.3;k[i*3+1]=.6;k[i*3+2]=.85}g.setAttribute('color',new THREE.BufferAttribute(k,3));add(g,vIce,x,2.99,z);const f=g.clone();add(f,vIce,x,-.005,z)}
 {const L1=[];for(let i=0;i<26;i++)L1.push(i<13?[-20.8+rnd()*3.6,2.97,12+rnd()*9,rnd()*6,.8+rnd()*1.6]:[-16.5+rnd()*8.2,2.97,21.9+rnd()*3.4,rnd()*6,.8+rnd()*1.6]);for(let i=0;i<70;i++){const m=rnd()<.6,x=m?-20.8+rnd()*3.6:-16.8+rnd()*4.6,z=m?-6.2+rnd()*18:(rnd()<.5?rnd()*3:8.6+rnd()*3.2);L1.push([x,2.97,z,rnd()*6,.8+rnd()*1.6])}icic.push(...L1);
  for(const [x,z,s] of [[-20.6,3.8,1],[-20.5,11.5,1.3],[-17.3,-3.4,.8],[-20.7,-2.6,1.1],[-17.35,6.2,.9],[-20.6,17.4,1.2],[-17.4,14.6,.9],[-12.6,25.2,1]])for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(.02,.2*s,(1.5-i*.28)*s,6),ICE,x+Math.sin(i*2.1)*.24*s,.55*s,z+Math.cos(i*2.1)*.24*s,Math.cos(i*2.1)*.22,i,-Math.sin(i*2.1)*.22)}
 L.light(-19,1.9,1.6,0x6fd0ff,26,13);L.light(-18.4,2,14.5,0x6fd0ff,20,13);
 blanket(-17.5,3.5,.75,11,14.5);blanket(-17.5,7,14,11,12);for(const [x,z,w,d] of [[-15.5,28.75,15,6.5],[-22,22.75,2,5.5],[-12.5,22.75,9,5.5],[-19,20.85,4,1.7]])blanket(x,7,z,w,d);
 L.stairs(-14.1,3.5,1,3,7,3.5,DARK,{ry:PI});rail(-15.7,1.4,-15.7,8,3.5);
 // start hut and gate on the deck
 {const g=group();for(const [x,z] of [[-1.7,-2.4],[1.7,-2.4],[-1.7,2.4],[1.7,2.4]])g.add(mesh(rb(.3,3,.3,.06),DARK,x,1.5,z));g.add(mesh(rb(3.9,.3,5.4,.08),RED,0,3.1,0),mesh(rb(4.2,.5,5.7,.22),PUFF,0,3.45,0),mesh(rb(.16,.7,4.6,.05),CREAM,1.75,2.6,0));for(let i=0;i<4;i++)g.add(mesh(rb(.06,.5,.5,.02),i%2?RED:AMB,1.86,2.6,-1.6+i*1.07));L.add(g,-13.9,7,16.25);for(const z of[13.85,18.65])for(const x of[-15.6,-12.2])L.block(x,7,z,.3,3,.3);L.block(-13.9,10,16.25,3.9,.5,5.4)}
 rail(-12.1,8.2,-12.1,12.8,7);rail(-23,8.15,-15.8,8.15,7);

 /* ---- south: the ski run ---- */
 L.ramp(4,0,16.4,6.8,16,7,SNOW,{ry:PI/2});cliff(-12,13,4,13,0,t=>Math.max(.02,7*(1-t)-.05),{amp:.3});L.ramp(4.6,0,20.5,1.4,12.6,5.8,SNOW,{ry:PI/2});cliff(4.6,21.22,-8,21.22,0,t=>Math.max(.02,5.8*t-.04),{amp:.22});add(uvBox(13.9,.5,1.7,.24),SNOW,-1.75,2.78,20.55,0,0,-.4314);
 add(uvBox(17.9,.5,.8,.24),SNOW,-4.1,3.42,13.02,0,0,-.4124);
 
 {const net=surface('fabric',0xff7a2e);for(let i=0;i<6;i++){const x=3-i*2,y=(4-x)*7/16;L.block(x,0,19.55,2,y+1.05,.16);add(rb(2.02,.95,.05,.02),net,x,y+.62,19.55,0,0,-.4124);add(cyl(.05,.05,1.5,8),RED,x+1,y+.3,19.6)}}
 const poles=[];for(let i=0;i<5;i++){const x=1.2-i*2.8;poles.push([x,(4-x)*7/16,i%2?14.6:18.1,0,1])}
 for(const c of[0,1]){const m=c?plastic(0x2f7fea):RED,g=group(mesh(cyl(.045,.045,1.7,10),m,-.0,.85,-.45),mesh(cyl(.045,.045,1.7,10),m,0,.85,.45),mesh(rb(.05,.55,.86,.02),m,0,1.25,0),mesh(rb(.06,.14,.87,.02),CREAM,0,1.25,0));L.scatter(g,poles.filter((_,i)=>i%2===c))}

 /* ---- north: cable-car hall x -12..6, z -20..-9 ---- */
 wall('x',-9.2,-12,6,0,3.2,.4,STONE,[[-8,3.2,0,2.7],[2,3.2,0,2.7]]);wall('z',-11.8,-20,-9.4,0,3.2,.4,STONE,[[-18,2.6,0,2.6]]);wall('z',5.8,-20,-9.4,0,3.2,.4,STONE,[[-12.6,2.8,0,2.6]]);wall('x',-19.8,-11.6,5.6,0,3.2,.4,STONE);
 frame('x',-9.2,-8,3.2,2.7,0,AMB);frame('x',-9.2,2,3.2,2.7,0,AMB);frame('z',-11.8,-18,2.6,2.6,0,AMB);frame('z',5.8,-12.6,2.8,2.6,0,AMB);
 // floor with stair hole x -2.5..3, z -19.6..-17.2
 for(const [x0,x1,z0,z1] of [[-12,6,-17.2,-6.5],[-12,-2.5,-20,-17.2],[3,6,-20,-17.2],[-15,-12,-9,-6.5],[6,9.5,-9,-6.5]])L.box((x0+x1)/2,3.2,(z0+z1)/2,x1-x0,.3,z1-z0,DECK,{r:0});
 L.stairs(-4,0,-18.4,2.3,7,3.5,DARK,{ry:-PI/2});rail(-2.5,-17.15,3,-17.15,3.5);L.floor(-3,.03,-14.5,17.2,10.4,surface('tiles',0xc9b7a4),{t:.1,collide:false});
 wall('z',-11.8,-20,-9,3.5,6.1,.3,TEAL,[]);wall('z',5.8,-20,-9,3.5,6.1,.3,TEAL,[]);wall('x',-19.8,-11.7,5.7,3.5,6.1,.3,TEAL,[]);
 for(const x of[-11.75,-7.6,1.6,5.75]){L.box(x,3.5,-9.2,.5,6,.5,AMB,{r:.08});add(rb(.34,1.7,.34,.06),DARK,x+(x<-3?.55:-.55),8.7,-9.2,0,0,x<-3?-.75:.75)}
 L.box(-3,9.2,-9.2,18.4,.55,.55,DARK,{r:.08});for(let i=0;i<5;i++)add(rb(18,.34,.3,.05),DARK,-3,9.4,-19+i*2.4);
 for(const x of[-9,-5,-1,3])win(x,6.2,-19.6,0);for(const z of[-17,-13]){win(-12,6.2,z,-PI/2);win(6,6.2,z,PI/2)}
 {const s=new THREE.Shape([new THREE.Vector2(-9.1,0),new THREE.Vector2(9.1,0),new THREE.Vector2(0,4.05)]),g=()=>{const e=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false});return e};add(g(),TEAL,-3,9.7,-9.4);add(g(),TEAL,-3,9.7,-19.95);
  for(let i=-8;i<=8;i++)if(i)add(rb(.1,4*(1-Math.abs(i)/9)-.1,.08,.02),DARK,-3+i,9.75+2*(1-Math.abs(i)/9),-9.05)}
 {const a=gable(-12,6,-20,-9,9.6,4,'z',1.3,0,3.4,DARK);for(const s of[-1,1]){add(rb(11.4,.55,.26,.08),AMB,-3+s*5.1,11.42,-5.62,0,0,-s*a);eave(-3+s*10.35,-19,-3+s*10.35,-6,8.88)}}
 // clock with a snowflake, hands move
 {const z=-8.92,g=group(mesh(cylZ(1.55,1.55,.26,40),AMB,-3,11.3,z),mesh(cylZ(1.32,1.32,.32,40),CREAM,-3,11.3,z));for(let i=0;i<12;i++){const a=i/12*2*PI;g.add(mesh(rb(.1,i%3?.16:.3,.06,.02),BLK,-3+Math.sin(a)*1.1,11.3+Math.cos(a)*1.1,z+.18,0,0,-a))}
  for(let i=0;i<6;i++){const a=i/6*2*PI,x=Math.sin(a),y=Math.cos(a);g.add(mesh(rb(.09,.7,.05,.02),plastic(0x57b7ea),-3+x*.36,11.3+y*.36,z+.17,0,0,-a));for(const s of[-1,1])g.add(mesh(rb(.07,.26,.05,.02),plastic(0x57b7ea),-3+x*.5+Math.cos(a)*s*.09,11.3+y*.5-Math.sin(a)*s*.09,z+.17,0,0,-a+s*.8))}
  L.add(g);const hand=(l,w)=>{const h=group(mesh(rb(w,l,.05,.02),BLK,0,l/2-.12,0));h.position.set(-3,11.3,z+.23);return L.live(h)},m=hand(1.15,.09),h=hand(.8,.13);L.tick.push(t=>{m.rotation.z=-t*.1-1;h.rotation.z=-t*.0083-2.2})}
 rail(-11.8,-6.6,-7,-6.6,3.5);rail(-4.5,-6.6,0,-6.6,3.5);rail(2.5,-6.6,9.4,-6.6,3.5);rail(-15,-8.95,-15,-6.5,3.5);rail(6.1,-8.95,9.5,-8.95,3.5);
 for(const x of[-11.6,-5.6,-.4,5.6,-14.8,9.2])L.box(x,0,-6.75,.34,3.2,.34,DARK,{r:.06});
 L.ramp(-13.5,0,-16,3,7,3.5,SNOW,{ry:PI});cliff(-15,-9,-15,-16,0,t=>Math.max(.02,3.5*(1-t)-.04),{amp:.18});
 // machinery: green motor and flywheel below, bullwheel above, parked gondola
 {const g=group(mesh(rb(2.6,.35,2,.08),surface('concrete',0x9b9aa0),0,.17,0),mesh(cylZ(.72,.72,1.9,28).rotateY(PI/2),plastic(0x3f9b62),0,1.05,0));for(let i=-4;i<=4;i++)g.add(mesh(torus(.73,.05,28),plastic(0x2f7a4c),i*.19,1.05,0,0,PI/2,0));g.add(mesh(rb(.7,.4,.5,.08),AMB,0,1.9,0),mesh(cyl(.08,.08,1.3,12),IRON,.5,2.4,.2));L.add(g,-6.4,0,-14.4);L.block(-6.4,0,-14.4,2.7,1.8,2);
  const f=group(mesh(torus(.95,.13,36),RED,0,0,0,0,PI/2,0),mesh(cylZ(.2,.2,.4,16).rotateY(PI/2),AMB));for(let i=0;i<5;i++)f.add(mesh(rb(.1,.86,.16,.03),RED,0,Math.cos(i*1.2566)*.47,Math.sin(i*1.2566)*.47,i*1.2566));const F=bake(f);F.position.set(-4.85,1.15,-14.4);L.live(F,(t)=>{F.rotation.x=t*2.2});
  const b=group(mesh(torus(2,.16,48),RED,0,0,0,PI/2),mesh(cyl(.35,.35,.5,20),AMB));for(let i=0;i<6;i++)b.add(mesh(rb(1.9,.12,.18,.04),RED,Math.cos(i*PI/3)*1,0,-Math.sin(i*PI/3)*1,0,i*PI/3));const B=bake(b);B.position.set(-3,8.75,-14.8);L.live(B,t=>{B.rotation.y=-t*.9});L.cyl(-3,3.5,-14.8,.3,5.4,IRON);L.box(-3,3.5,-14.8,1.3,1.2,1.3,surface('concrete',0x9b9aa0),{r:.1})}
 // ticket booth
 L.box(1.4,0,-14.6,2.4,1.1,2,HONEY,{r:.08});add(rb(2.7,.14,2.3,.05),CREAM,1.4,1.17,-14.6);for(const [x,z] of[[.3,-15.5],[2.5,-15.5],[.3,-13.7],[2.5,-13.7]])add(rb(.14,1.3,.14,.03),AMB,x,1.8,z);L.box(1.4,2.4,-14.6,2.7,.25,2.3,RED,{r:.08});
 L.light(-3,2.7,-12.5,0xffb060,22,12);L.light(-3,7.2,-13,0xffb565,26,15);

 /* ---- gondolas on the moving rope ---- */
 {const g=group(mesh(rb(1.9,1.05,2.3,.36,2),RED,0,-2.75,0),mesh(rb(1.84,1.0,2.24,.3,2),GLS,0,-2.1,0),mesh(rb(1.92,.42,2.32,.2,2),CREAM,0,-1.62,0),mesh(rb(1.98,.12,2.38,.05),CREAM,0,-2.62,0));for(const x of[-.93,.93])for(const z of[-1.12,-.38,.38,1.12])g.add(mesh(rb(.08,.95,.1,.03),CREAM,x*1,-2.1,z*.98));
  g.add(mesh(tube([[0,-1.45,0],[.0,-1.1,0],[.34,-.7,0],[.34,-.25,0],[0,.02,0]],.07,20),IRON),mesh(rb(.3,.24,.7,.07),AMB,0,.02,0),mesh(rb(1.5,.1,.1,.03),IRON,0,-1.38,0),mesh(rb(.1,.4,1.6,.03),IRON,.99,-2.95,0));
  const G=bake(g),N=8,A=[[-14.8,8.9],[21.5,14],[150,62]],P=(s,x,q)=>{const z=mix(-14.8,150,s),y=z<21.5?mix(8.9,14,(z+14.8)/36.3)-Math.sin(PI*(z+14.8)/36.3)*.5:mix(14,62,(z-21.5)/128.5)-Math.sin(PI*(z-21.5)/128.5)*5;return q.set(x,y,z)};
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),I=G.children.map(m=>{const i=new THREE.InstancedMesh(m.geometry,m.material,N);i.castShadow=false;i.receiveShadow=true;i.frustumCulled=false;L.dynamic.add(i);return i});
  L.tick.push(t=>{for(let k=0;k<N;k++){const up=k%2,s=((t*.013+k/N)%1),z=up?s:1-s;P(z,up?-1:-5,v);q.setFromEuler(e.set(0,0,Math.sin(t*1.1+k*2)*.05));M.compose(v,q,one);for(const i of I)i.setMatrixAt(k,M)}for(const i of I)i.instanceMatrix.needsUpdate=true});
  for(const x of[-5,-1]){const c=[];for(let i=0;i<=40;i++){P(i/40,x,v);c.push([v.x,v.y+.05,v.z])}add(tube(c,.045,80),IRON,0,0,0).castShadow=false}
  for(const [z,y,b] of [[21.9,14,0],[78,31,12]]){L.group.add(mesh(cyl(.35,.65,y-b,16),IRON,-3,(y+b)/2,z),mesh(rb(6,.5,.6,.12),AMB,-3,y-.55,z));for(const x of[-5,-1])for(const d of[-.6,0,.6])add(cylZ(.24,.24,.16,16).rotateY(PI/2),BLK,x,y-.2,z+d)}
  L.box(-3,0,21.9,1.7,.7,1.5,surface('concrete',0x9b9aa0),{r:.1});add(rb(1.8,.22,1.6,.1),PUFF,-3,.76,21.9);add(cyl(.62,.64,.5,16),AMB,-3,1.6,21.9);L.block(-3,.7,21.9,1.1,13,1.1);const pk=g.clone();L.add(pk,-8.4,6.72,-13.4);L.block(-8.4,3.5,-13.4,2,2,2.4);add(rb(2.4,.3,2.8,.1),DARK,-8.4,3.6,-13.4)}

 /* ---- east: the chalet x 12..23, z -9..5; terrace over z -9..-2, gable over z -2..5 ---- */
 wall('z',12.1,-9,5,0,3.2,.36,LOG,[[-5.4,1.5,1,2.4],[-2,2.8,0,2.6],[2.4,1.5,1,2.4]],1);wall('x',-8.9,12,23,0,3.2,.36,LOG,[[16.4,2.8,0,2.6],[20.6,1.5,1,2.4]],1);wall('x',4.9,12,23,0,3.2,.36,LOG,[[18.6,2.8,0,2.6],[14.6,1.5,1,2.4]],1);
 wall('z',12.1,-9,5,3.5,3.4,.36,LOG,[[-6.4,1.5,1,2.4],[-3.2,2.6,0,2.6],[1.6,3,.9,2.6]],1);wall('x',-8.9,12,23,3.5,3.4,.36,LOG,[[14,1.5,1,2.4],[20,1.5,1,2.4]],1);wall('x',4.9,12,23,3.5,3.4,.36,LOG,[[15,1.5,1,2.4],[19.5,1.5,1,2.4]],1);
 for(const y of[0,3.5]){wall('z',22.85,-9,5,y,y?3.4:3.2,.36,LOG,[[-6,1.5,1,2.4],[y?1:2.6,2.8,0,2.6]],1);win(22.95,y+1.7,-6,PI/2);frame('z',22.85,y?1:2.6,2.8,2.6,y,RED)}   // the back wall was missing: white fog behind the hearth
 frame('z',12.1,-2,2.8,2.6,0,RED);frame('x',-8.9,16.4,2.8,2.6,0,RED);frame('x',4.9,18.6,2.8,2.6,0,RED);frame('z',12.1,-3.2,2.6,2.6,3.5,RED);
 for(const [z,y] of [[-5.4,1.7],[2.4,1.7],[-6.4,5.2],[.85,5.25],[2.35,5.25]])win(12.02,y,z,-PI/2);for(const [x,y] of [[20.6,1.7],[14,5.2],[20,5.2]])win(x,y,-9,PI);for(const [x,y] of [[14.6,1.7],[15,5.2],[19.5,5.2]])win(x,y,5,0);
 for(const [x,z] of [[12.1,-8.9],[12.1,4.9],[22.9,4.9],[22.9,-8.9]])for(let i=0;i<20;i++){const y=.17+i*.35;if(y<6.9)add(cyl(.2,.2,.75,12),i%2?LOG:LOGEND,x,y,z,i%2?PI/2:0,0,i%2?0:PI/2)}
 L.box(17.5,3.2,-2,11,.3,14,DECK,{r:0});L.box(10.75,3.2,-2,2.5,.3,14,DECK,{r:0});L.floor(17.5,.03,-2,10.8,13.6,surface('planks',0xb07a48),{t:.1,collide:false});
 // terrace slab with stair hole x 16..21.5, z -8.7..-6.5
 for(const [x0,x1,z0,z1] of [[12,23,-6.5,-2],[12,16,-9,-6.5],[21.5,23,-9,-6.5],[12,23,-2,5]])L.box((x0+x1)/2,6.75,(z0+z1)/2,x1-x0,.25,z1-z0,DECK,{r:0});
 L.stairs(14.5,3.5,-7.6,2.1,7,3.5,DARK,{ry:-PI/2});rail(16,-6.45,21.4,-6.45,7);rail(12.1,-9,12.1,-5.6,7);rail(12.1,-8.95,23,-8.95,7);
 {const s=new THREE.Shape([new THREE.Vector2(-3.5,0),new THREE.Vector2(3.5,0),new THREE.Vector2(0,2.9)]);for(const x of[12,22.7]){const g=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false});add(g,HONEY,x,7,1.5,0,PI/2,0)}L.block(17.5,7,1.5,11,1,6.6);L.block(12.15,7,1.5,.3,2.2,3.4);
  win(11.98,8.15,1.5,-PI/2);const a=gable(12,23,-2,5,7,2.9,'x',.75,1.5,0,DARK);for(const t of[-1,1]){add(rb(.24,.5,5.5,.08),RED,10.5,8.2,1.5+t*2.15,t*a,0,0);eave(11,1.5+t*4.3,23,1.5+t*4.3,6.35)}
  L.box(20,7.5,-1.1,1.3,4.6,1.3,STONE,{r:.1});add(rb(1.6,.3,1.6,.1),STONE,20,12.2,-1.1);add(rb(1.7,.32,1.7,.15),PUFF,20,12.4,-1.1)}
 rail(9.6,-6.4,9.6,-1.2,3.5);rail(9.6,1,9.6,4.9,3.5);for(const z of[-6,-1.4,1.2,4.7])L.box(9.8,0,z,.3,3.2,.3,DARK,{r:.06});L.stairs(10.75,0,12,2.5,7,3.5,DARK);
 eave(9.45,-6,9.45,4.8,3.22);eave(-11.5,-6.45,9,-6.45,3.22);
 // hearth, bar, tables, beds
 L.box(22,0,-2,1.4,3.2,2.8,STONE,{r:.12});add(rb(.3,1.2,1.5,.1),BLK,21.35,.75,-2);fire(21.12,.16,-2,1.15);add(rb(.6,.18,3.1,.06),DARK,21.5,1.75,-2);
 L.box(14.2,0,3.2,2.8,1.1,.9,HONEY,{r:.08});add(rb(3.1,.12,1.15,.05),CREAM,14.2,1.15,3.2);L.box(18.6,0,-5.6,2.6,.8,1.1,DARK,{r:.08});for(let i=0;i<4;i++)add(lathe([[0,0],[.09,0],[.1,.2],[.08,.22],[0,.22]],14),i%2?AMB:RED,17.8+i*.5,.81,-5.6+Math.sin(i*3)*.25);
 for(const z of[-1.35,3.65]){L.box(21.6,3.5,z,2.2,.55,1.5,HONEY,{r:.08});add(rb(2.1,.35,1.4,.14),surface('fabric',0xd8402f),21.6,4.1,z);add(rb(.5,.28,1.0,.12),CREAM,22.3,4.32,z)}
 add(new THREE.CylinderGeometry(1.9,1.9,.04,32),surface('carpet',0x8a4034),17.6,.05,-2,0,0,0);
 L.light(18,2.4,-1,0xffa858,17,12);L.light(16.5,5.9,-1,0xffa75a,20,11);
 // terrace: parasol table and loungers
 {const g=group(mesh(cyl(.06,.06,2.6,10),CREAM,0,1.3,0),mesh(cyl(.75,.75,.1,24),HONEY,0,.8,0));for(let i=0;i<8;i++){const c=new THREE.ConeGeometry(1.7,.7,4,1,true,i*PI/4,PI/4);g.add(mesh(c,i%2?CREAM:RED,0,2.55,0))}g.add(mesh(cone(1.25,.4,16),PUFF,0,2.9,0));L.add(g,14.2,7,-3.6);L.block(14.2,7,-3.6,1.3,.85,1.3)}

 /* ---- the snow groomer: hero cover in the square ---- */
 {const g=group();for(const s of[-1,1]){const h=new THREE.Shape();h.absarc(-1.75,.55,.5,PI/2,PI*1.5);h.absarc(1.75,.55,.5,-PI/2,PI/2);h.closePath();g.add(mesh(extrude(h,.75,.05).rotateY(PI/2),BLK,s*1.2,0,0));for(let i=0;i<14;i++)for(const y of[.03,1.07])g.add(mesh(slab(.86,.12,.1),IRON,s*1.2,y,-1.75+i*.27));for(let i=0;i<5;i++)g.add(mesh(cylZ(.34,.34,.12,20).rotateY(PI/2),AMB,s*1.6,.55,-1.7+i*.85),mesh(cylZ(.12,.12,.2,12).rotateY(PI/2),IRON,s*1.62,.55,-1.7+i*.85));g.add(mesh(rb(.95,.12,4.6,.05),RED,s*1.2,1.2,0))}
  g.add(mesh(rb(1.7,.8,4.3,.15),RED,0,.95,0),mesh(rb(2.5,.7,1.5,.2),RED,0,1.6,1.25),mesh(rb(2.1,1.5,1.9,.35,3),GLS,0,2.05,-.55),mesh(rb(2.2,.32,2.1,.14),CREAM,0,2.9,-.5),mesh(rb(2.22,.6,2,.16),RED,0,1.5,-.55),mesh(rb(2.0,.3,1.8,.14),PUFF,0,3.12,-.45));
  for(const [x,z] of[[-1,-1.4],[1,-1.4],[-1,.35],[1,.35]])g.add(mesh(rb(.14,1.3,.14,.04),RED,x,2.25,z));for(let i=0;i<4;i++)g.add(mesh(cylZ(.15,.12,.16,16),AMB,-.75+i*.5,3.12,-1.5),mesh(cylZ(.115,.115,.04,16),WARM,-.75+i*.5,3.12,-1.6));
  for(let i=0;i<5;i++)g.add(mesh(rb(1.5,.06,.08,.02),BLK,0,1.98,.75+i*.22));g.add(mesh(cyl(.1,.1,1.1,12),IRON,.95,2.3,1.6),mesh(cyl(.14,.12,.2,12),BLK,.95,2.9,1.6));
  const bl=[];for(let i=0;i<=8;i++){const a=-.9+i*.24;bl.push([Math.cos(a)*.75-.5,Math.sin(a)*.8+.65])}for(let i=8;i>=0;i--){const a=-.9+i*.24;bl.push([Math.cos(a)*.65-.5,Math.sin(a)*.7+.65])}g.add(mesh(extrude(bl,3.7,.03).rotateY(PI/2),AMB,0,.05,-2.95));for(const x of[-1.7,-.6,.6,1.7])g.add(mesh(rb(.12,1,.16,.04),IRON,x,.65,-3.02));for(const s of[-1,1])g.add(mesh(rb(.16,.18,1.1,.05),IRON,s*.6,.6,-2.5));
  g.add(mesh(cylZ(.35,.35,3,18).rotateY(PI/2),IRON,0,.4,2.7),mesh(rb(3.2,.16,.9,.06),RED,0,.85,2.7),mesh(rb(3.2,.2,.9,.1),PUFF,0,1.0,2.7));L.add(g,-1.5,0,3,{ry:.62});L.block(-1.5,0,3,3.4,2.1,5.6,.62);L.block(-1.2,2.1,2.6,2.2,1,2,.62)}

 /* ---- cover: snow forts, log stacks, crates, benches ---- */
 const fort=(x,z,w,ry)=>{L.block(x,0,z,w,1.25,.8,ry);const c=Math.cos(ry),s=-Math.sin(ry),n=Math.round(w/.8);for(let j=0;j<3;j++)for(let i=0;i<n-(j%2);i++){const o=(i-(n-1-(j%2))/2)*.8;add(rb(.8,.44,.8-j*.08,.15,2),SNOW,x+c*o,.2+j*.41,z+s*o,0,ry+(hash(i,j,x)-.5)*.1,0)}};
 fort(5.2,.6,3.2,1.2);fort(-7.6,-1.2,4,.25);fort(4.8,9.6,4,-.3);fort(17.2,16.4,4,.5);fort(-20.4,3.6,0.1,0);
 const logs=(x,z,ry,n=4,y=0)=>{const g=group();let k=0;for(let j=0;j<3;j++)for(let i=0;i<n-j;i++){const X=(i-(n-1-j)/2)*.52,Y=.27+j*.45,l=2.4+hash(i,j,x)*.2;g.add(mesh(cylZ(.26,.26,l,14),DARK,X,Y,0),mesh(cylZ(.21,.21,l+.03,14),LOGEND,X,Y,0))}g.add(mesh(rb(n*.4,.24,2.2,.11),PUFF,0,1.42,0));L.add(g,x,y,z,{ry});L.block(x,y,z,n*.5,1.4,2.5,ry)};
 logs(10.5,-13.8,.4);logs(-21.6,-13.4,0,4);logs(14.6,9.4,1.3);logs(-18.8,11,0,0);
 const crate=(x,y,z,s,ry,m=HONEY)=>{L.box(x,y,z,s,s,s,m,{ry,r:.05});const g=group();for(const a of[-1,1])for(const b of[-1,1]){g.add(mesh(rb(.12,s+.04,.12,.03),DARK,a*s*.47,s/2,b*s*.47),mesh(rb(s+.04,.12,.12,.03),DARK,0,s/2+a*s*.46,b*s*.47),mesh(rb(.12,.12,s+.04,.03),DARK,a*s*.47,s/2+b*s*.46,0))}g.add(mesh(rb(s*1.02,.2,s*1.02,.09),PUFF,0,s+.03,0));L.add(g,x,y,z,{ry})};
 crate(16.6,0,-18.4,1.5,.2);crate(15.2,0,-18.9,1.1,.6,TEAL);crate(-21.2,0,-9.6,1.4,.3);crate(-19.3,3.5,-4.2,1.3,.4);crate(-20.2,3.5,4.6,1.5,.1,TEAL);crate(-20.8,7,11.6,1.4,.5);crate(20.9,0,7.2,1.4,.2,TEAL);crate(-10,3.5,-16.5,1.3,.1);crate(3.4,3.5,-11.6,1.2,.4);crate(18.4,7,-4.4,1.1,.3);
 // ski racks, snowmen, brazier
 {const g=group();for(const x of[-1,1])g.add(mesh(rb(.12,1.2,.6,.04),DARK,x,.6,0));g.add(mesh(rb(2.2,.12,.12,.04),DARK,0,1.1,0));[0xef4b3f,0x2f7fea,0xffb52e,0x1fb5a3].forEach((c,i)=>{for(const d of[-.07,.07])g.add(mesh(rb(.11,1.9,.04,.02),plastic(c),-.75+i*.5+d,.96,.1,-.14),mesh(rb(.11,.24,.04,.02),plastic(c),-.75+i*.5+d,1.98,.02,.35))});L.scatter(g,[[-4.5,0,-8.75,0],[-12.9+.2,3.5,-3,PI/2],[13.2,0,5.6,0],[8.5,3.5,-7.9,0,.9]].filter(p=>p[1]<1));L.block(-4.5,0,-8.75,2.2,1.2,.6)}
 {const g=group(mesh(ball(.62,20),PUFF,0,.5,0),mesh(ball(.44,20),PUFF,0,1.3,0),mesh(ball(.32,20),PUFF,0,1.88,0),mesh(cone(.07,.42,10),plastic(C.orange),0,1.88,.46,PI/2),mesh(torus(.33,.09,20),surface('fabric',0xd8402f),0,1.62,0,PI/2),mesh(rb(.16,.5,.08,.03),surface('fabric',0xd8402f),.2,1.4,.42,.1,0,.1),mesh(cyl(.24,.26,.36,18),BLK,0,2.28,0),mesh(cyl(.4,.4,.05,20),BLK,0,2.12,0));for(const [x,y,z] of [[-.11,1.97,.28],[.11,1.97,.28],[0,1.4,.42],[0,1.2,.43]])g.add(mesh(ball(.04,8),BLK,x,y,z));for(const s of[-1,1])g.add(mesh(tube([[s*.35,1.4,0],[s*.7,1.6,.1],[s*.9,1.85,.1]],.035,8),BARK));
  const at=[[7.9,0,-5.2,-.9],[-10.6,0,5.6,1.2],[21.6,0,18.9,-2.4],[-21.6,7,18.6,2.2]];L.scatter(g,at);for(const p of at)L.block(p[0],p[1],p[2],.9,1.9,.9)}
 {L.cyl(7.6,0,5.2,.5,.6,IRON,{r2:.65});const fl=group();for(let i=0;i<6;i++)fl.add(mesh(cone(.16,.8,8),glow(i%2?0xff7a1e:0xffc23c,2.8),Math.sin(i)*.24,.95,Math.cos(i)*.24));const F=bake(fl);F.position.set(7.6,0,5.2);const li=L.light(7.6,1.6,5.2,0xff9a48,16,8);L.live(F,t=>{F.scale.y=1+.18*Math.sin(t*9)+.1*Math.sin(t*23);F.rotation.y=t*1.5;li.intensity=15+3*Math.sin(t*11)+2*Math.sin(t*27)})}
 // lamps with warm globes
 {const g=group(mesh(cyl(.07,.12,3,12),IRON,0,1.5,0),mesh(cyl(.2,.24,.25,14),IRON,0,.12,0),mesh(ball(.24,16),WARM,0,3.15,0),mesh(cone(.36,.26,16),IRON,0,3.42,0),mesh(ball(.28,12),PUFF,0,3.52,0,0,0,0,[1,.45,1]));const at=[[-10.8,0,-5.6],[8.6,0,-3],[6.4,0,12.6],[13.4,0,-18.6],[22.4,0,14.2]];L.scatter(g,at);for(const p of at)L.block(p[0],0,p[2],.25,3,.25)}

 /* ---- the edge: stone wall NE, timber avalanche walls SE, cliffs elsewhere ---- */
 const PL=(x,z,l,ax,h,m)=>{const X=ax==='x';L.box(x,0,z,X?l:.7,h,X?.7:l,m,{r:.06});for(let i=0;i<=Math.round(l/3);i++){const o=-l/2+i*l/Math.round(l/3);add(rb(.42,h+.3,.42,.07),DARK,X?x+o:x+.32*Math.sign(x),h/2,X?z+.32*Math.sign(z):z+o)}add(uvBox(X?l+.4:1.2,.5,X?1.2:l+.4,.22),SNOW,x,h+.12,z)};
 PL(14.5,-20.35,17,'x',5,STONE);PL(5.7,20.35,2.8,'x',3.4,HONEY);PL(21.7,20.35,3.6,'x',3.4,HONEY);PL(23.35,7,4,'z',3.4,HONEY);PL(23.35,16.7,7,'z',3.4,HONEY);
 cliff(-23,-20,-23,-6.5,0,6,{amp:.4});cliff(37,-20,23,-20,0,6,{amp:.4});cliff(-12,-20,-23,-20,0,6,{amp:.4});
 cliff(-23,8,-23,32,7,2.6,{amp:.3});cliff(-23,-6.5,-23,8,3.5,3.4,{amp:.3});cliff(-23,32,-8,32,7,2.6,{amp:.3});
 cliff(-8,32,17,32,0,t=>9.6-4.4*ss(0,.7,t),{amp:.4});cliff(28,32,37,32,0,t=>8-2.6*ss(0,.7,t),{amp:.4});cliff(37,32,37,-9,0,5.8,{amp:.4});cliff(37,-9,37,-20,3.5,3,{amp:.4});
 for(const [x,z,w,d] of [[-24,6,2,58],[38,6,2,58],[7,-21,64,2],[7,33,64,2]])L.block(x,0,z,w,26,d);L.block(7,26,6,64,1,56);

 /* ---- the valley: rock gate, ice shelf with a tunnel, fishing cabin, frozen lake, ski jump ---- */
 S(22.4,24,-13,-9,0,5);cliff(22.4,-9,22.4,-13,0,5);cliff(22.4,-13,24,-13,0,5);cliff(24,-13,24,-9,0,5);cliff(24,-9,22.4,-9,0,5,{amp:.1});blanket(23.2,5,-11,1.6,4,.5,{lip:.5});
 S(12.6,15,19.7,21.1,0,3.6);cliff(12.6,19.7,15,19.7,0,3.6);cliff(15,21.1,12.6,21.1,0,3.6);for(const q of [[12.6,21.1,12.6,19.7],[15,19.7,15,21.1]])cliff(...q,0,3.6,{amp:.15});blanket(13.8,3.6,20.4,2.4,1.4,.55,{lip:.6});
 frame('x',20.35,9.8,5.2,3.4,0,AMB,.5);add(rb(5.9,.24,.8,.1),PUFF,9.8,3.68,20.35);frame('z',23.35,11.1,4,3.4,0,AMB,.5);add(rb(.8,.24,4.7,.1),PUFF,23.35,3.68,11.1);for(const [x,z] of[[7.2,20.35],[12.4,20.35],[23.35,9.1],[23.35,13.1]])L.block(x,0,z,.4,3.4,.4);
 // shelf: tunnel in from the west, out to the south
 S(30,37,-20,-16.4,0,3);S(34.7,37,-16.4,-9,0,3);S(30,31,-12.7,-9,0,3);S(30,37,-20,-9,3,3.5);
 cliff(34.7,-16.4,30,-16.4,0,3,ice);cliff(34.7,-9,34.7,-16.4,0,3,ice);cliff(31,-12.7,31,-9,0,3,ice);cliff(30,-12.7,31,-12.7,0,3,ice);
 cliff(30,-9,30,-12.7,0,3.5,ice);cliff(30,-12.7,30,-16.4,3,.5,{ice:1,amp:.1});cliff(30,-16.4,30,-20,0,3.5,ice);cliff(37,-9,34.7,-9,0,3.5,ice);cliff(34.7,-9,31,-9,3,.5,{ice:1,amp:.1});cliff(31,-9,30,-9,0,3.5,ice);
 blanket(33.5,3.5,-14.5,7,11);L.ramp(24,0,-18.2,3.2,6,3.5,SNOW,{ry:-PI/2});cliff(30,-16.58,24,-16.58,0,t=>Math.max(.02,3.5*(1-t)-.04),{amp:.02});
 for(const [x,z,w,d] of [[32.4,-14.55,4.7,3.7],[32.85,-10.85,3.7,3.7]]){const g=uvBox(w,.1,d,0),n=g.attributes.position.count,k=new Float32Array(n*3);for(let i=0;i<n;i++){k[i*3]=.3;k[i*3+1]=.6;k[i*3+2]=.85}g.setAttribute('color',new THREE.BufferAttribute(k,3));add(g,vIce,x,2.99,z);add(g.clone(),vIce,x,-.005,z);for(let i=0;i<9;i++)icic.push([x+(rnd()-.5)*w*.9,2.97,z+(rnd()-.5)*d*.9,rnd()*6,.8+rnd()*1.5])}
 eave(29.9,-12.8,29.9,-16.3,3.2);eave(31,-8.9,34.6,-8.9,3.2);eave(-7.9,21.8,-7.9,25.4,3.2);
 // cabin x 28..36.6, z -3..4, terrace on its roof, bridges to the chalet and to the shelf
 wall('z',28,-3,4,0,3.2,.36,LOG,[[.5,3,0,2.6]],1);wall('x',-3,28,36.6,0,3.2,.36,LOG,[[34.6,2.8,0,2.6],[30.4,1.5,1,2.4]],1);wall('x',4,28,36.6,0,3.2,.36,LOG,[[32.4,3.2,0,2.6],[29.4,1.5,1,2.4],[35.4,1.5,1,2.4]],1);wall('z',36.6,-3,4,0,3.2,.36,LOG,[],1);
 frame('z',28,.5,3,2.6,0,TEAL);frame('x',-3,34.6,2.8,2.6,0,TEAL);frame('x',4,32.4,3.2,2.6,0,TEAL);win(30.4,1.7,-3.1,PI);win(29.4,1.7,4.1,0);win(35.4,1.7,4.1,0);
 for(const [x,z] of [[28,-3],[28,4],[36.6,4],[36.6,-3]])for(let i=0;i<9;i++)add(cyl(.2,.2,.75,12),i%2?LOG:LOGEND,x,.17+i*.35,z,i%2?PI/2:0,0,i%2?0:PI/2);
 L.box(32.3,3.2,.5,9.4,.3,7.8,DECK,{r:0});L.floor(32.3,.03,.5,8.4,6.8,surface('planks',0xb07a48),{t:.1,collide:false});L.box(25.3,3.2,1,4.8,.3,2.6,DECK,{r:0});L.box(34,3.2,-6.2,2.6,.3,5.7,DECK,{r:0});
 rail(23,-.25,27.6,-.25,3.5);rail(23,2.25,27.6,2.25,3.5);rail(27.65,-3.3,27.65,-.3,3.5);rail(27.65,2.3,27.65,4.3,3.5);rail(27.7,4.35,29.2,4.35,3.5);rail(32.2,4.35,36.9,4.35,3.5);rail(35.25,-3.4,35.25,-8.9,3.5);rail(32.75,-5.4,32.75,-8.9,3.5);rail(27.7,-3.3,31.4,-3.3,3.5);
 for(const [x,z] of [[27.7,-.2],[27.7,2.2],[32.9,-8.6],[35.1,-8.6]])if(z>-5)L.box(x,0,z,.26,3.2,.26,DARK,{r:.06});
 L.stairs(26.8,0,-4.4,2,6,3.5,DARK,{ry:-PI/2});rail(29,-5.35,32.7,-5.35,3.5);
 for(const [x,z] of [[33,-2.6],[36.4,-2.6],[33,3.6],[36.4,3.6]])L.box(x,3.5,z,.3,2.9,.3,DARK,{r:.06});
 {const a=gable(33,36.6,-3,4,6.3,1.9,'z',.7,.6,.6,DARK);for(const z of[-3.7,4.7])for(const t of[-1,1])add(rb(2.9,.4,.2,.06),TEAL,34.8+t*1.3,6.98,z,0,0,-t*a);eave(32.2,-3.4,32.2,4.4,5.75)}
 L.box(35.9,0,.5,1,3.2,1.5,STONE,{r:.1});L.box(35.9,3.5,.5,.9,1.3,.9,STONE,{r:.1});L.box(35.2,.3,.5,.3,.8,.8,BLK,{r:.06,collide:false});fire(34.98,.3,.5,.85);
 // somebody lives here: rug, lantern, the big one that did not get away, snowshoes, jars, rods
 add(new THREE.CylinderGeometry(1.75,1.75,.04,28),surface('carpet',0x2f7f86),32.4,.05,.5);add(new THREE.CylinderGeometry(1.35,1.35,.05,28),surface('carpet',0xe8d3ae),32.4,.05,.5);
 {const f=group(mesh(ball(.3,16),plastic(0x3f97c9),0,0,0,0,0,0,[2,1,.55]),mesh(ball(.27,14),CREAM,.02,-.07,.03,0,0,0,[1.9,.8,.55]),mesh(ball(.055,10),CREAM,-.42,.07,.12),mesh(ball(.032,8),BLK,-.44,.07,.16),mesh(cone(.16,.3,4),RED,.05,.3,0,0,PI/4,.3,[1.3,1,.3]));for(const t of[-1,1])f.add(mesh(cone(.17,.42,4),RED,.68,t*.14,0,0,PI/4,PI/2+t*.55,[1,1,.3]));f.add(mesh(rb(1.9,.85,.08,.05),DARK,0,0,-.14));L.add(f,35.32,2.3,.5,{ry:-PI/2})}
 {const l=group(mesh(cyl(.02,.02,.5,6),IRON,0,.5,0),mesh(cone(.24,.16,12),TEAL,0,.24,0),mesh(cyl(.13,.13,.26,12),WARM,0,.05,0),mesh(cyl(.17,.19,.07,12),TEAL,0,-.1,0));for(let i=0;i<4;i++)l.add(mesh(cyl(.012,.012,.28,5),IRON,Math.cos(i*PI/2)*.15,.05,Math.sin(i*PI/2)*.15));L.scatter(l,[[30.2,2.55,.5],[33.6,2.55,2.2],[33.6,2.55,-1.4]])}
 {const h=q=>{const g=group(mesh(new THREE.TorusGeometry(.2,.03,6,20),HONEY,0,0,0,0,0,0,[1,1.75,1]),mesh(rb(.05,.4,.03,.01),HONEY,0,-.5,0));for(let i=-2;i<3;i++)g.add(mesh(slab(.36-Math.abs(i)*.05,.02,.02),CREAM,0,i*.12,0),mesh(slab(.02,.6-Math.abs(i)*.1,.02),CREAM,i*.07,0,0));g.rotation.z=q;return g};for(const q of[-1,1]){const g=h(q*.35);g.position.set(32.3+q*.12,1.75,-2.72+q*.03);L.group.add(g)}}
 for(const y of[1.15,1.75])add(rb(1.5,.07,.34,.02),HONEY,30.7,y,3.66);for(let i=0;i<7;i++){const y=i<4?1.18:1.78,x=30.15+(i<4?i:i-3.7)*.36;add(lathe([[0,0],[.1,0],[.11,.16],[.07,.2],[.07,.24],[0,.24]],12),[RED,AMB,CREAM,TEAL][i%4],x,y,3.66)}
 for(const [z,t] of[[-2.3,.1],[-2.05,.16],[-1.8,.12]]){add(cyl(.018,.03,2.6,6),HONEY,36.25,1.35,z,0,0,-t+.02);add(cyl(.07,.07,.1,10),RED,36.05,.7,z,PI/2)}
 L.box(29.6,0,-1.9,2,.9,.9,HONEY,{r:.08});for(let i=0;i<4;i++)add(lathe([[0,0],[.09,0],[.1,.2],[.08,.22],[0,.22]],14),i%2?AMB:TEAL,28.9+i*.45,.91,-1.9+Math.sin(i*3)*.2);
 {const g=group();for(let i=0;i<5;i++){const c=[RED,AMB,TEAL,CREAM,plastic(0x2f7fea)][i];g.add(mesh(ball(.22,14),c,-1+i*.5,-.45-(i%2)*.12,0,0,0,0,[.62,1.25,.4]),mesh(cone(.16,.26,4),c,-1+i*.5,-.78-(i%2)*.12,0,PI,PI/4,0,[1,1,.35]),mesh(slab(.02,.3,.02),IRON,-1+i*.5,-.1,0))}g.add(mesh(rb(2.6,.1,.1,.03),DARK));L.add(g,28-.3,2.5,-2.2,{ry:PI/2,s:.7})}   // the catch of the day, drying by the door
 // the ice itself: deep blue where it is deep, white at the rim
 {const x0=6,z0=7,s=.6,nx=52,nz=41,P=[],K=[],U=[],I=[],id=new Map(),a=col(0x2f7fb4),b=col(0x7cc2e6),w=col(0xf3fbff),c=new THREE.Color(),V=(i,j)=>{const k=j*(nx+1)+i;let q=id.get(k);if(q===undefined){const x=x0+i*s,z=z0+j*s,f=lake(x,z),n=fbm(x*.35,z*.35);id.set(k,q=P.length/3);P.push(x,.025,z);U.push(x,z);c.copy(a).lerp(b,ss(.35,.95,f)*.7+n*.35).lerp(w,Math.max(ss(.84,1.04,f)*.85,ss(.56,.72,fbm(x*.5+9,z*.22))*.5));K.push(c.r,c.g,c.b)}return q};
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(Math.min(lake(x0+i*s,z0+j*s),lake(x0+i*s+s,z0+j*s),lake(x0+i*s,z0+j*s+s),lake(x0+i*s+s,z0+j*s+s))>1.12)continue;const p=V(i,j),q=V(i+1,j),r=V(i,j+1),t=V(i+1,j+1);I.push(p,r,q,q,r,t)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setIndex(I);G.computeVertexNormals();add(G,vIce,0,0,0).castShadow=false}
 // icefall: a frozen waterfall at the south end
 cliff(17,32,28,32,0,t=>5.2+3.2*ss(0,.25,t)-.4*ss(.75,1,t),{ice:1,amp:1.1});{const g=group(mesh(lathe([[.78,0],[.5,.5],[.4,1.7],[.5,3.1],[.42,4.6],[.58,6],[.74,7.2],[.95,8.2]],10),ICE)),l=[];for(let i=0;i<13;i++)l.push([18+i*.78+rnd()*.3,-.1,31.75-hash(i,3,1)*.5,rnd()*6,.93+hash(i,1,2)*.12]);L.scatter(g,l);L.block(22.6,0,31.6,9.8,6,.9);blanket(22.6,8.3,32.6,10.4,2.2,.8)}
 // ice fishing hut on skids, rowboat, cut ice, hockey goals, pier
 {const g=group(mesh(rb(2.3,1.9,2.3,.08),RED,0,1.15,0),mesh(rb(1.1,1.5,.1,.04),CREAM,0,1,-1.17),mesh(rb(.7,.6,.12,.03),WARM,0,1.35,-1.19),mesh(rb(.8,.6,.1,.03),WARM,1.17,1.35,0,0,PI/2),mesh(rb(.8,.6,.1,.03),WARM,-1.17,1.35,0,0,PI/2),mesh(cyl(.13,.13,1,10),IRON,.7,2.9,.5),mesh(cone(.24,.2,10),IRON,.7,3.45,.5));for(const t of[-1,1]){g.add(mesh(rb(1.75,.14,2.8,.05),DARK,t*.68,2.42,0,0,0,-t*.62),mesh(rb(1.8,.26,2.9,.12),PUFF,t*.72,2.6,0,0,0,-t*.62),mesh(rb(.18,.2,3.1,.06),DARK,t*.8,.1,0));for(const u of[-1,1])g.add(mesh(rb(.14,1.95,.14,.04),CREAM,t*1.13,1.15,u*1.13))}g.add(mesh(rb(1.6,.9,2.2,.04),RED,0,2.1,0,0,0,PI/4,[.75,1,1]));L.add(g,30.2,0,17.4,{ry:.35});L.block(30.2,0,17.4,2.4,2.9,2.4,.35)
  const hole=group(mesh(torus(.55,.13,24),PUFF,0,.03,0,PI/2),mesh(cyl(.5,.5,.03,20),mat(0x123a5c,{rough:.05}),0,.035,0),mesh(cyl(.02,.03,1.3,6),DARK,.75,.5,0,0,0,.75),mesh(ball(.09,10),RED,.12,.1,0),mesh(cyl(.2,.17,.34,12),TEAL,-.9,.17,.3));L.add(hole,30.9,0,14.4,{ry:.8});
  const b=group();const hull=(v0,v1,k,m,inn)=>{const P=[],U=[],I=[],A=22,B=5;for(const q of[-1,1])for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const u=i/A*2-1,v=mix(v0,v1,j/B),au=Math.abs(u),w=.78*Math.pow(1-Math.pow(au,2.5)*.985,.62)*k,X=u*(1.72+v*.16)*(inn?.975:1),Y=.06+(inn?.05:0)+Math.pow(v,1.7)*.62+Math.pow(au,3)*(.12+.2*v),Z=q*w*Math.pow(v,.55);P.push(X,Y,Z);U.push(X,Y+Math.abs(Z))}
   for(const q of[0,1])for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=q*(A+1)*(B+1)+i*(B+1)+j,b=a+B+1,f=(q===1)!==!!inn;f?I.push(a,b,a+1,b,b+1,a+1):I.push(a,a+1,b,b,a+1,b+1)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(Math.hypot(N.getX(i),N.getY(i),N.getZ(i))<.5)N.setXYZ(i,0,inn?1:-1,0);b.add(mesh(g,m))};
  hull(0,.62,1,TEAL);hull(.62,1,1,CREAM);hull(0,1,.93,HONEY,1);for(const q of[-1,1]){const l=[];for(let i=0;i<=12;i++){const u=i/6-1,au=Math.abs(u);l.push([u*1.88,.68+Math.pow(au,3)*.32,q*.76*Math.pow(1-Math.pow(au,2.5)*.985,.62)])}b.add(mesh(tube(l,.05,26),RED))}for(const x of[-1,0,1])b.add(mesh(rb(.09,.07,.62-Math.abs(x)*.16,.02),DARK,x,.17,0));
  for(const x of[-.8,.5])b.add(mesh(rb(.3,.07,1.3,.02),HONEY,x,.62,0));b.add(mesh(rb(1.5,.26,.74,.12),PUFF,-.2,.4,0),mesh(cylZ(.035,.035,2.6,8),HONEY,.6,.86,.1,0,.9,0));L.add(b,11.8,0,26.2,{ry:.5});L.block(11.8,0,26.2,3.6,.9,1.5,.5);
  const cube=(x,z,ry,n)=>{const c=Math.cos(ry),q=-Math.sin(ry);[[0,0,0],[1.02,0,.06],[-1.02,0,-.1],[.45,.98,.2],[-.5,.98,-.1]].slice(0,n).forEach(([o,y,r],i)=>{add(rb(.98,.96,.98,.12),ICE,x+c*o,.5+y,z+q*o,0,ry+r,0);if(y||n<4)add(rb(.98,.16,.98,.07),PUFF,x+c*o,1.02+y,z+q*o,0,ry+r,0)});L.block(x,0,z,n>2?3:2,.98,1,ry);if(n>3)L.block(x,.98,z,1.9,1,1,ry)};
  cube(22.8,27.6,.3,5);cube(34.2,21.4,1.2,5);cube(27.2,13.4,.9,3);cube(29.4,26.6,-.5,3);cube(17.4,28.6,1.1,2);cube(35.4,9.6,.2,2);
  const go=group();for(const t of[-1,1])go.add(mesh(cyl(.06,.06,1.3,10),RED,t*.95,.65,0),mesh(tube([[t*.95,1.3,0],[t*.9,1.15,.35],[t*.85,.05,.8]],.045,8),RED));go.add(mesh(cyl(.06,.06,1.96,10),RED,0,1.3,0,0,0,PI/2),mesh(cyl(.045,.045,1.7,8),RED,0,.05,.8,0,0,PI/2));for(let i=0;i<9;i++)go.add(mesh(slab(.02,1.38,.02),CREAM,-.8+i*.2,.66,.42,.56));for(let i=0;i<6;i++)go.add(mesh(slab(1.7,.02,.02),CREAM,0,.12+i*.21,.8-i*.14));
  L.scatter(go,[[25.6,0,18.8,-2.1],[33.6,0,24.6,.94]]);for(const [x,z,r] of[[25.6,18.8,-2.1],[33.6,24.6,.94]])L.block(x+Math.sin(r)*.45,0,z+Math.cos(r)*.45,1.9,1.25,.7,r);
  L.box(32.4,0,6.6,3.6,.28,5,DECK,{r:.04});for(const x of[30.7,34.1])for(const z of[5,7,9])add(cyl(.13,.15,1.1,10),DARK,x,.35,z);for(const z of[5,7,9])for(const x of[30.7,34.1])add(ball(.17,10),PUFF,x,.92,z,0,0,0,[1,.6,1])}
 const boardTex=canvasTex(384,192,()=>{});
 // the puck: slides for ages, bounces off the rim, counts as a goal in either net
 {const g=bake(group(mesh(cyl(.46,.46,.26,24),BLK,0,.15,0),mesh(torus(.46,.05,24),RED,0,.15,0,PI/2),mesh(cyl(.3,.33,.05,20),AMB,0,.29,0),mesh(cyl(.16,.16,.04,16),CREAM,0,.32,0))),GO=[[25.6,18.8,-2.1],[33.6,24.6,.94]],n=new THREE.Vector3(),H=[29.6,21.7],score=[0,0],SW=384,SH=192,board=boardTex,draw=()=>{const q=board.image.getContext('2d');q.fillStyle='#232b38';q.fillRect(0,0,SW,SH);q.fillStyle='#fff1d6';q.textAlign='center';q.textBaseline='middle';q.font='34px "Lilita One",sans-serif';q.fillText('FROST CUP',SW/2,30);q.font='118px "Lilita One",sans-serif';for(const i of[0,1]){q.fillStyle=i?'#ffb52e':'#e8574a';q.beginPath();q.roundRect(20+i*192,54,152,122,18);q.fill();q.fillStyle='#232b38';q.fillText(String(score[i]%100),96+i*192,120)}q.fillStyle='#fff1d6';for(const y of[92,138]){q.beginPath();q.arc(SW/2,y,8,0,7);q.fill()}board.needsUpdate=true};draw();g.scale.setScalar(1.15);
  const t={c:new THREE.Vector3(H[0],.2,H[1]),r:.52,v:new THREE.Vector3(),back:0,kick(d,k){const l=Math.hypot(d.x,d.z)||1;this.v.x+=d.x/l*9*k;this.v.z+=d.z/l*9*k;burst?.({pos:this.c,n:6,colors:[0xffffff,0xbfe6fb],kind:'shard',size:.1,speed:3,life:.6,gravity:8})}};TOYS.push(t);g.position.set(H[0],0,H[1]);
  const home=()=>{t.c.set(H[0],.2,H[1]);t.v.set(0,0,0);burst?.({pos:t.c,n:8,colors:[0xffffff],kind:'puff',size:.35,speed:1.6,life:.5})},E=.12;
  L.live(g,(_,dt)=>{const c=t.c,v=t.v;for(const a of GAME.actors||[]){if(!a.alive||a.pos.y>.6)continue;const dx=c.x-a.pos.x,dz=c.z-a.pos.z,l=Math.hypot(dx,dz)||1,q=.95-l;if(q<=0)continue;const nx=dx/l,nz=dz/l,w=a.vel.x*nx+a.vel.z*nz-(v.x*nx+v.z*nz);c.x+=nx*q*.5;c.z+=nz*q*.5;if(w>0){v.x+=nx*w*1.25;v.z+=nz*w*1.25}}
   let s=Math.hypot(v.x,v.z);if(s>18){v.multiplyScalar(18/s);s=18}if(s<.05){v.set(0,0,0);if(lake(c.x,c.z)>1.1)home();return}
   const k=Math.exp(-.28*dt);v.x*=k;v.z*=k;const x=c.x+v.x*dt,z=c.z+v.z*dt;
   for(const [X,Z,r] of GO){const dx=x-X,dz=z-Z,fx=Math.sin(r),fz=Math.cos(r),d=dx*fx+dz*fz,o=dx*fz-dz*fx;if(d>-.68&&d<.6&&Math.abs(o)<.8&&v.x*fx+v.z*fz>.5){burst?.({pos:c,n:46,colors:[0xffb52e,0xd8402f,0x2f8580,0xffeccb,0x4aa3e0],kind:'star',size:.18,speed:7,life:1.4,gravity:6});ring?.(bell(660,1),{pos:c.clone()});bus.emit('goal',{pos:c.clone()});score[X<30?0:1]++;draw();home();g.position.set(c.x,0,c.z);return}}
   if(lake(x,z)>1.02){let gx=lake(c.x+E,c.z)-lake(c.x-E,c.z),gz=lake(c.x,c.z+E)-lake(c.x,c.z-E);const l=Math.hypot(gx,gz)||1;gx/=l;gz/=l;const d=v.x*gx+v.z*gz;if(d>0){v.x-=gx*d*1.75;v.z-=gz*d*1.75;c.x-=gx*.03;c.z-=gz*.03}else if(d>-.4){v.x-=gx*.6;v.z-=gz*.6}}
   else{const hit=GAME.world?.ray(c,n.set(v.x/s,0,v.z/s),s*dt+.55);if(hit&&!hit.actor){const N=hit.normal,q=v.x*N.x+v.z*N.z;if(q<0){v.x-=N.x*q*1.8;v.z-=N.z*q*1.8}c.x+=N.x*.02;c.z+=N.z*.02}else{c.x=x;c.z=z}}
   if(!(Math.abs(c.x)<60&&Math.abs(c.z)<60))home();g.position.set(c.x,0,c.z);g.rotation.y+=s*dt*.5})}
 {const x=23.86,z=16.6,p=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.35),new THREE.MeshStandardMaterial({map:boardTex,emissive:0xffffff,emissiveMap:boardTex,emissiveIntensity:.35,roughness:.6}));p.position.set(x+.08,2.35,z);p.rotation.y=PI/2;L.live(p);add(rb(.16,1.65,3,.05),DARK,x-.02,2.35,z);add(rb(.4,.2,3.2,.08),PUFF,x+.02,3.24,z);for(const o of[-1.42,1.42])add(rb(.24,1.7,.16,.05),AMB,x+.02,2.35,z+o);add(rb(.24,.14,3,.05),AMB,x+.02,1.55,z)}
 // boulders with snow caps: cover along the bare rock wall
 {const a=col(0xa8948f),b=col(0xd2bcae),d=col(0x857a90),w=col(0xf0f4fb),c=new THREE.Color();for(const [x,z,R,h] of [[36.1,19.3,1.25,2.3],[36.2,15.1,.95,1.5],[35.7,30.5,1.5,2.6],[13,31.5,1,1.9]]){const g=new THREE.SphereGeometry(1,18,12),p=g.attributes.position,U=g.attributes.uv,K=[];for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),n=fbm(X*1.6+x,Y*1.6+z,Z*1.6),q=.78+n*.5,k=Math.max(Math.abs(X),Math.abs(Z),Math.abs(Y)),e=mix(1,.8/k,.5)*q,wy=Math.max(-.15,Y*e);p.setXYZ(i,X*e*R*1.08,wy*h*.95,Z*e*R*1.08);U.setXY(i,(X+Z)*R,wy*h);c.copy(a).lerp(b,ss(.35,.7,n)).lerp(d,ss(.5,.2,n)*.6).lerp(w,ss(.5,.74,Y));K.push(c.r,c.g,c.b)}
   g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(Math.hypot(N.getX(i),N.getY(i),N.getZ(i))<.5)N.setXYZ(i,0,1,0);for(let j=0;j<=12;j++){const A=j*19,B=A+18,q=tv.set(N.getX(A)+N.getX(B),N.getY(A)+N.getY(B),N.getZ(A)+N.getZ(B));if(q.length()<.5)continue;q.normalize();N.setXYZ(A,q.x,q.y,q.z);N.setXYZ(B,q.x,q.y,q.z)}add(g,vRock,x,0,z,0,x,0);add(new THREE.SphereGeometry(1,14,6,0,PI*2,0,PI/2),PUFF,x,h*.72,z,0,x,0,[R*.82,h*.24,R*.8]);L.block(x,0,z,R*1.7,h*.85,R*1.7,x)}}
 // the brass bell in the valley gate
 {const hang=group(mesh(lathe([[.06,.42],[.17,.38],[.21,.2],[.25,.02],[.36,-.1],[.34,-.13],[.2,-.02]],20),metal(0xe0a63a)),mesh(torus(.35,.035,22),metal(0xf2c25a),0,-.11,0,PI/2),mesh(ball(.085,10),IRON,0,-.17,0),mesh(cyl(.035,.035,.24,8),IRON,0,.5,0),mesh(rb(.5,.1,.16,.04),DARK,0,.6,0));hang.position.y=-.72;hang.scale.setScalar(1.12);const g=bake(group(hang)),t={c:new THREE.Vector3(9.8,2.85,20.35),r:.42,a:0,v:0,last:-9,now:0,kick(d,k){this.v+=(d.z>=0?1:-1)*k*5;if(this.now-this.last<.12)return;this.last=this.now;ring?.(bell(523,Math.min(1.2,k)),{pos:this.c});burst?.({pos:this.c,n:7,colors:[0xffffff],kind:'puff',size:.22,speed:1.4,life:.8,gravity:3})}};TOYS.push(t);g.position.set(9.8,3.42,20.35);
  L.live(g,(T,dt)=>{t.now=T;t.v+=(-22*Math.sin(t.a)-t.v*.8)*dt;t.a=cl(t.a+t.v*dt,-1.1,1.1);g.rotation.x=-t.a;t.c.set(9.8,3.42-Math.cos(t.a)*.55,20.35+Math.sin(t.a)*.55);for(const a of GAME.actors||[])if(a.alive&&Math.abs(a.pos.x-9.8)<.7&&Math.abs(a.pos.z-20.35)<.6&&a.pos.y+a.height>2.5&&T-t.last>.4)t.kick(a.vel,.8)})}
 // two pines on an islet in the ice
 add(new THREE.SphereGeometry(1,20,8,0,PI*2,0,PI/2),SNOW,25.15,-.04,23.85,0,.6,0,[2.1,.26,1.7]);
 fort(20.6,23.4,3.2,.5);fort(15.4,24.2,3.2,-.9);fort(26.4,-7.4,2.4,.1);fort(25.4,2.9+4.6,2.4,.15);logs(-2.2,26.2,1.4);crate(-6.4,0,26.6,1.3,.2,TEAL);crate(29.3,3.5,-10.4,.01,0);crate(31.4,3.5,-12.4,1.4,.3);crate(35.6,3.5,-16.2,1.3,.1,TEAL);crate(29.2,3.5,-1.6,1.1,.25);crate(-15.4,7,27.6,1.5,.4);crate(-10.4,7,30.4,1.2,.2,TEAL);
 // ski jump: built of snow, timber skirts, take-off table over the lake
 L.block(-1.5,0,29.7,13,2,4.6);L.ramp(5,2,29.7,4.6,13,5,SNOW,{ry:PI/2});L.ramp(5,2,29.7,4.6,2.4,.8,SNOW,{ry:-PI/2});L.box(6.2,0,29.7,2.4,2,4.6,HONEY,{r:.04});L.stairs(5.05,0,23.3,2.7,4,2.02,DECK,{ry:PI});for(const x of[3.58,6.52]){const a=Math.atan2(2.02,4);add(uvBox(.42,.5,4.7,.2),SNOW,x,1.03,25.35,-a,0,0);L.block(x,0,26.2,.3,1.9,2.2)}   // up from the yard: the jump is also a way to the glacier
 {const s=new THREE.Shape([[-8,0],[7.4,0],[7.4,2.62],[5,1.84],[-8,6.84]].map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false}),u=g.attributes.uv;add(g,HONEY,0,0,27.28);for(let i=0;i<9;i++){if(i===7)continue;const x=-7.2+i*1.75,h=x<5?2+(5-x)*5/13:2+(x-5)/3;add(rb(.26,h+.9,.26,.05),DARK,x,(h+.9)/2,27.2);}
  const sl=Math.atan2(5,13),st=Math.atan2(.8,2.4);add(rb(11.9,.2,.2,.06),RED,-2.45,5.67,27.22,0,0,-sl);L.block(-5,0,27.25,6,7.4,.2);L.block(-.2,0,27.25,3.6,5.4,.2);
  add(rb(.22,.34,4.7,.08),AMB,7.46,2.68,29.7);for(const z of[28.6,30.8]){add(rb(13.9,.05,.34,.01),plastic(0x4aa3e0),-1.5,4.54,z,0,0,-sl);add(rb(2.5,.05,.34,.01),plastic(0x4aa3e0),6.2,2.43,z,0,0,st)}
  const m=group(mesh(cyl(.05,.05,1.2,8),IRON,0,.6,0),mesh(rb(.9,.5,.08,.03),AMB,0,1.2,0),mesh(rb(.6,.1,.1,.02),BLK,0,1.2,-.02));L.scatter(m,[[11,0,31.2,-.5],[15,0,31.2,-.4],[19,0,30.6,-.3]])}

 /* ---- terrain beyond: snow slopes, forest, peaks ---- */
 const land=(x,z)=>{const dx=Math.max(Math.abs(x-7)-30,0),dz=Math.max(Math.abs(z-6)-26,0),d=Math.hypot(dx,dz),a=Math.atan2(z,x),base=z>30?(x<-8?9.3:Math.max(mix(9.3,5.1,ss(-8,10,x)),5.1+3*ss(8,4,Math.abs(x-22.5)))):x<-20&&z>7?9.3:x<-20&&z>-7?6.7:5.4;
  const hill=mix(base,8+fbm(x*.035+5,z*.035)*15,ss(0,16,d)),r=1-Math.abs(noise(x*.017+3,z*.017+1)*2-1),pk=ss(48,135,d)*(24+78*Math.pow(r,1.5)*(.7+.5*noise(a*2.2+9,2))+fbm(x*.07,z*.07)*16+(1-Math.abs(noise(x*.05,z*.05+7)*2-1))*17*r)*(1-ss(190,240,d)*.35);return hill+pk+ss(1,9,d)*fbm(x*.16,z*.16)*2.4};
 {const na=160,nr=46,P=[],K=[],U=[],I=[],R=i=>{const t=i/nr;return .4*i+t*t*t*215},s0=col(0xf6f7fb),s1=col(0xdbe3f3),r0=col(0xa08f98),r1=col(0x7d7488),warm=col(0xffd2a6),cool=col(0xb3bfe6),c=new THREE.Color(),sx=Math.sin(-.56)*.79,sz=Math.cos(-.56)*.79;
  for(let i=0;i<=nr;i++)for(let j=0;j<=na;j++){const a=j/na*2*PI,ca=Math.cos(a),sa=Math.sin(a),k=Math.min(30.05/Math.max(Math.abs(ca),1e-6),26.05/Math.max(Math.abs(sa),1e-6)),q=k+R(i),x=7+ca*q,z=6+sa*q,y=land(x,z),e=.9+q*.012,sl=Math.hypot(land(x+e,z)-y,land(x,z+e)-y)/e,gx=(land(x+e,z)-y)/e,gz=(land(x,z+e)-y)/e,lit=(-gx*sx-gz*sz+.62)/Math.hypot(gx,gz,1),far=ss(26,70,q-29),n=fbm(x*.09,z*.09);
   P.push(x,y-(i?0:.6),z);U.push(x,z);c.copy(s0).lerp(s1,n*.8).lerp(n>.5?r0:r1,ss(1.25,1.75,sl+(n-.5)*1.1)*ss(14,40,q-29)*.85).lerp(lit>.55?warm:cool,far*(lit>.55?ss(.55,.95,lit)*.75:ss(.55,.1,lit)*.6));K.push(c.r,c.g,c.b)}
  for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const p=i*(na+1)+j,q=p+na+1;I.push(p,p+1,q,q,p+1,q+1)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setIndex(I);G.computeVertexNormals();add(G,vSnow,0,0,0).castShadow=false}
 /* ---- pines: fat tiers with a snow coat ---- */
 const wavy=(g,k,ph)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<.25||y>.75)continue;const a=Math.atan2(z,x),w=Math.sin(a*5+ph)*.6+Math.sin(a*3-ph*2)*.4;p.setXYZ(i,x*(1+w*k),y-w*k*1.3,z*(1+w*k))}g.computeVertexNormals();const q=g.attributes.normal;for(let i=0;i<q.count;i++)if(Math.hypot(q.getX(i),q.getY(i),q.getZ(i))<.5)q.setXYZ(i,0,1,0);return g};   // drooping, uneven branches
 const pine=(n,tiers)=>{const g=group(mesh(cyl(.16,.28,1.2,n>10?8:5),BARK,0,.6,0)),gr=[0x1f5a45,0x28684c,0x347a55];for(let i=0;i<tiers;i++){const t=i/tiers,r=1.6*(1-t*.74),y=.85+i*(3.7/tiers),h=1.95*(1-t*.25);
   g.add(mesh(wavy(lathe([[0,.2],[r*.96,-.06],[r,.08],[r*.5,h*.6],[0,h]],n),.09,i*2),matte(gr[i%3]),0,y,0),mesh(wavy(lathe([[r*.8,.38],[r*.86,.5],[r*.54,h*.67],[0,h+.12]],n),.09,i*2),PUFF,0,y,0))}return g};
 {const near=[],far=[];for(let i=0;i<520&&near.length+far.length<205;i++){const a=rnd()*2*PI,d=2.5+rnd()*rnd()*75,k=Math.min(30/Math.abs(Math.cos(a)),26/Math.abs(Math.sin(a)))+d,x=7+Math.cos(a)*k,z=6+Math.sin(a)*k;if(Math.abs(x+3)<7&&z>0)continue;if(fbm(x*.05+20,z*.05)<.4)continue;(d<11?near:far).push([x,land(x,z)-.25,z,rnd()*6,(1.05+rnd()*.95)*(d<16?1:1.25)])}
  const inside=[[-10.9,0,-3.4,1,.75],[9,0,-18.4,2,1.15],[20.9,0,-10.6,1,1],[4.9,0,18.2,3,1],[-21.6,0,-18.6,0,1.05],[-21.8,3.5,-1.2,2,.9],[24.6,0,23.4,1,1.2],[25.7,0,24.3,2,.8],[35.8,0,5.4,0,1.05],[-21.6,7,30.4,1,1.1],[12.8,0,22.3,3,.8]];L.scatter(pine(12,4),[...near,...inside]);L.scatter(pine(9,3),far);for(const p of inside)L.block(p[0],p[1],p[2],.9,4,.9)}
 // far village huts with lit windows on the slopes
 {const g=group(mesh(rb(4,2.6,3.4,.1),matte(0xb06c3a),0,1.3,0),mesh(rb(3.1,.35,4.4,.15),PUFF,-1.2,3.4,0,0,0,.7),mesh(rb(3.1,.35,4.4,.15),PUFF,1.2,3.4,0,0,0,-.7),mesh(rb(2.2,1.9,3.3,.1),matte(0xb06c3a),0,2.5,0,0,0,PI/4),mesh(rb(.6,1.6,.6,.08),matte(0x9a8f93),1.1,4,-.8));for(const x of[-1,1])g.add(mesh(rb(.8,.9,.12,.03),WARM,x,1.4,1.7));g.add(mesh(rb(.7,.7,.12,.03),WARM,0,3,1.66));
  L.scatter(g,[[36,30],[46,18],[-38,24],[-44,-14],[30,-40],[8,-46],[-22,-44],[50,-10],[24,48],[-30,46]].map(([x,z],i)=>[x+=x>0?14:0,land(x,z+=z>0?12:0)-.5,z,Math.atan2(-x,-z),1.15+(i%3)*.2]))}
 /* ---- instanced trimmings ---- */
 {const g=group(mesh(rb(1.25,.13,.16,.05),PALE,0,.98,0),mesh(slab(1.25,.09,.09),PALE,0,.18,0),mesh(rb(.14,1.05,.14,.04),BARK,-.6,.5,0),mesh(rb(1.22,.09,.2,.04),PUFF,0,1.07,0));for(let i=0;i<4;i++)g.add(mesh(extrude([[-.1,0],[.1,0],[.06,.26],[.12,.42],[.06,.56],[.1,.76],[-.1,.76],[-.06,.56],[-.12,.42],[-.06,.26]],.03,0),PALE,-.36+i*.28,.2,0));L.scatter(g,rails)}
 {const LIT=litGlass(1.05),g=group(mesh(new THREE.PlaneGeometry(1.5,1.4),LIT,0,0,.004),mesh(new THREE.PlaneGeometry(1.5,1.4),LIT,0,0,-.104,0,PI),mesh(rb(1.5,1.4,.1,.02),WARM,0,0,-.05),mesh(rb(1.7,.16,.3,.05),CREAM,0,.75,0),mesh(rb(1.8,.16,.42,.05),CREAM,0,-.75,.04),mesh(rb(1.7,.16,.38,.07),PUFF,0,-.63,.12),mesh(rb(.1,1.4,.3,.03),CREAM,0,0,-.04),mesh(rb(1.5,.1,.3,.03),CREAM,0,.1,-.04));for(const s of[-1,1]){g.add(mesh(rb(.16,1.5,.3,.05),CREAM,s*.78,0,0),mesh(rb(.62,1.5,.09,.04),RED,s*1.17,0,.16));for(let i=0;i<3;i++)g.add(mesh(slab(.46,.12,.06),CREAM,s*1.17,-.42+i*.42,.2))}
  L.scatter(g,wins)}
 L.scatter(mesh(lathe([[0,0],[.075,0],[.05,-.28],[.02,-.6],[0,-.72]].reverse(),6),ICE),icic);
 drift(-11.6,-6.45,-11.6,-.6,6);drift(-11.6,3.8,-11.6,7.8,4);drift(-11,12.6,3,12.6,13);drift(6.4,-19.6,22.6,-19.6,13);drift(22,-12.6,22,-9.6,3);drift(20.4,19.6,22.6,19.6,3);drift(22.7,5.6,22.7,8.6,3);drift(22.7,13.4,22.7,19,5);drift(24.1,14,24.1,19.6,4);drift(-7.4,21.8,3.6,21.7,8);drift(9.4,31.5,17,31.5,6);drift(29,31.4,36,31.2,6);drift(36.5,30,36.5,9,13);drift(27.4,-2.4,27.4,-1.4,1);drift(30,-8.7,31,-8.7,1);drift(-22.6,-19,-22.6,-7,9);drift(-21.6,-19.6,-12.6,-19.6,7);for(let i=0;i<64;i++){const a=i/64*2*PI,cx=i%2?30:20.5,cz=i%2?17.5:26;for(let r=3;r<17;r+=.3){const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(lake(x,z)>1.08){if(x<36.4&&z<31.4&&!(x>30&&x<35&&z<10)&&Math.hypot(x-23.4,z-11)>3)drifts.push([x,-.12,z,rnd()*6,.45+rnd()*.5]);break}}}drift(11.6,3.2,11.6,4.8,2);drift(12.4,5.4,16.4,5.4,4);drift(6.4,-19,6.4,-14.6,4);drift(-16.6,-6.9,-12.4,-6.9,4);
 L.scatter(mesh(new THREE.SphereGeometry(.6,10,4,0,PI*2,0,PI*.55),SNOW,0,0,0,0,0,0,[1.35,.55,.9]),drifts);
 /* ---- life: banners, chimney smoke, falling snow ---- */
 {const g=new THREE.PlaneGeometry(.8,2.6,3,10).translate(.45,2.35,0),p=g.attributes.position,b=p.array.slice(),at=[[-11.4,0,8,0xd8402f],[4.2,0,12.4,0x2f7fea],[8.6,0,-9.8,0xffb52e],[-12.4,7,12.6,0xd8402f],[-12.4,7,19.4,0x1fb5a3],[21.8,7,-3,0x2f7fea],[13,0,13.4,0x1fb5a3],[7.6,2.6,27.3,0xd8402f],[27.6,0,5.2,0xffb52e],[-9,7,26.4,0x2f7fea]],I=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.8,side:THREE.DoubleSide,map:canvasTex(128,416,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#8d8d8d';c.fillRect(0,20,w,14);c.fillRect(0,h-52,w,30);c.strokeStyle='#8d8d8d';c.lineWidth=9;c.lineCap='round';c.translate(w/2,150);for(let i=0;i<6;i++){c.rotate(PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-46);c.moveTo(-13,-40);c.lineTo(0,-26);c.lineTo(13,-40);c.stroke()}})}),at.length),M=new THREE.Matrix4();at.forEach((a,i)=>{I.setMatrixAt(i,M.makeRotationY(-.6+i*.2).setPosition(a[0],a[1],a[2]));I.setColorAt(i,col(a[3]))});I.castShadow=false;I.frustumCulled=false;
  L.live(I,t=>{for(let i=0;i<p.count;i++){const x=b[i*3],y=b[i*3+1];p.array[i*3+2]=Math.sin(x*4-t*5+y*1.4)*.13*x}p.needsUpdate=true;g.computeVertexNormals()});
  L.scatter(group(mesh(cyl(.045,.055,3.9,10),IRON,0,1.95,0),mesh(ball(.1,10),AMB,0,3.95,0),mesh(rb(.86,.05,.05,.02),IRON,.45,3.68,0),mesh(cyl(.24,.3,.2,14),BLK,0,.1,0)),at.map((a,i)=>[a[0],a[1],a[2],-.6+i*.2,1]))}
 {const N=14,I=new THREE.InstancedMesh(ball(1,12),mat(0xe9e6ee,{rough:1}),N),M=new THREE.Matrix4();I.castShadow=false;I.frustumCulled=false;L.live(I,t=>{for(let i=0;i<N;i++){const k=(t*.11+i/N)%1,s=(.25+k*1.1)*ss(1,.7,k)+.001;M.makeScale(s,s*.85,s).setPosition(20+k*k*4+Math.sin(i*5+t*.6)*.3*k,12.6+k*7,-1.1+Math.sin(i*3)*.35*k-k*2);I.setMatrixAt(i,M)}I.instanceMatrix.needsUpdate=true})}
 {const N=420,a=new Float32Array(N*3);for(let i=0;i<N;i++)a.set([rnd()*62-24,rnd()*18,rnd()*54-21],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const P=new THREE.Points(g,new THREE.PointsMaterial({size:.09,map:canvasTex(32,32,(c)=>{const r=c.createRadialGradient(16,16,2,16,16,15);r.addColorStop(0,'#fff');r.addColorStop(1,'#fff0');c.fillStyle=r;c.fillRect(0,0,32,32)}),transparent:true,depthWrite:false,opacity:.9}));P.frustumCulled=false;
  L.live(P,(t,dt)=>{for(let i=0;i<N;i++){let y=a[i*3+1]-dt*(.7+(i%5)*.12);const x=a[i*3],z=a[i*3+2];if(y<0||y<9.6&&(x>-12&&x<6&&z<-9||x>12&&z>-9&&z<5||x<-12&&z>-6.5&&y<6.9||x>28&&z>-3&&z<4))y=17+(i%9)*.2;   // roofs stop the snow
   a[i*3+1]=y;a[i*3]+=Math.sin(t*.7+i)*dt*.35}g.attributes.position.needsUpdate=true})}

 /* ---- play spots ---- */
 const face=(x,y,z,tx=0,tz=2)=>L.spawn(x,y,z,Math.atan2(-(tx-x),-(tz-z)));
 face(-19,0,-17.5,-19,-8);face(-14,0,-18.4,-19,-10);face(19.5,0,-12.5,10,-12);face(9.5,0,-11.2,16,-16);face(4,0,-4,0,8);face(-9,0,1.5,4,-4);face(9,0,15.5,4,4);face(20.5,0,14.8,8,12);face(1,0,11.2,4,0);face(-17.8,3.5,-4.8,-10,2);face(-18,7,11,-6,4);face(8.2,0,8.6,0,3);face(15.6,3.5,-3.2,5,-3.2);face(-1.5,3.5,-10.6,-2,4);face(20.8,7,-3.4,10,-1);face(16.2,0,-2,5,-2);
 L.pad(-18.4,0,-12.6,6,[0,6]);L.pad(14.4,0,-15.4,9,[0,6.5]);L.pad(-7.2,0,7.2,9,[-5.4,2.4]);L.pad(20.6,0,16.6,6.5,[-8,-4.5]);L.pad(-19,0,23.6,9.5);L.pad(28.4,0,9.4,6,[1.2,-6]);
 face(-12.6,7,30,0,29);face(-5,0,26,8,25);face(1.6,0,25.6,8,24);face(12,0,29.6,22,24);face(26.6,0,29.4,22,24);face(34.6,0,27.6,24,24);face(34.6,0,14.2,27,18);face(25.4,0,5.6,28,16);face(25.8,0,-10.6,27,2);face(33.6,3.5,-17.8,28,-6);
 L.tick.push(skate);
 L.shrine(-.6,3.5,-11.8,PI);L.shrine(20,.03,26.6,.6);L.shrine(-19,0,15.6,PI);L.shrine(33,0,-14.4,PI/2);L.shrine(-10.4,7,29.7,-PI/2);
 L.health(18.2,0,-14.8);L.health(-20.6,0,-16);L.health(33.6,.03,17.2);L.health(30,0,2.6);L.health(-19.2,0,.4)
}};
