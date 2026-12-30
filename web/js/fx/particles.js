// Particles: everybody's tool for dust, sparks, chips, stuffing, stars and shock rings. burst({...}) from anywhere; one pool, two draw calls.
//
// burst({ pos, kind, n, colors:[hex], ... }): everything except pos is optional, each kind has good defaults (see K below).
//   kind     puff | fluff | spark | glow | ring | drop (soft pictures)  ·  chunk | star | shard (real little solid models, lit and shadowed by the scene)
//   size     metres across at birth (spark, drop: the thickness)        size2  metres across at the end
//   speed    m/s (each one gets 45..100 % of it)     dir  Vector3 it flies along     spread  0 = straight along dir, .5 = half ball, 1 = every direction
//   life     seconds (each 65..100 %)     gravity  m/s² DOWN (negative rises)     drag  1/s     jitter  spawn radius, m     inherit  velocity added to all
//   stretch  spark and drop: streak length, in thicknesses, at launch speed (it shortens as the bit slows down)
//   glow     0 = lit by the sun, 1 = its own full colour, 2..6 = blooms. A glowing puff cools into smoke; colors2:[hex] = colour at the end
//   bounce   lands on the ground, hops and comes to rest     opacity 0..1     spin rad/s
//   ring     faces the camera, or lies flat across `dir` when dir is given (dir:up = shock ring on the floor)
//   eye      who sees it: 0 = everybody (default), k = only the person in seat k-1, -k = everybody but them. Take it from sides(actor), below
// size, speed and life also take [min,max]. Never keep or reuse anything returned: there is nothing to clean up.
import * as THREE from 'three';
import {G} from '../game/state.js';import {bus,rng} from '../util.js';import {seatOf} from '../game/seats.js';
const MAX=4000,STEP=22,SOL=15;

// ---- several pairs of eyes. An effect glued to somebody's own gun or nose is for their view only; the others see the version on the toy's body.
const EYE={value:1},BOT=[{me:false,eye:0}],ONE=[{me:true,eye:0}],TWO=Array.from({length:6},(_,i)=>[{me:true,eye:i+1},{me:false,eye:-i-1}]),hooks=[];
/** The versions of an effect of toy a: for(const s of sides(a)) s.me = seen through their own eyes, s.eye = pass it on as `eye`. A bot has one, a person alone at the screen has one, in split screen a person has two. */
export const sides=a=>{const s=seatOf(a);return s?G.seats.length<2?ONE:TWO[s.i]:BOT};
/** Metres to the nearest pair of eyes at this screen (0 without a camera). */
export function eyeDist(p){const S=G.seats;if(!S||S.length<2){const c=G.camera?.position;return c?Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z):0}let b=1e9;for(let i=0;i<S.length;i++){const c=S[i].camera.position,d=Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z);if(d<b)b=d}return b}
/** The camera nearest to p. */
export function eyeNear(p){const S=G.seats;let q=G.camera,b=1e9;if(S?.length>1)for(let i=0;i<S.length;i++){const d=S[i].camera.position.distanceToSquared(p);if(d<b){b=d;q=S[i].camera}}return q}
/** f(seat) runs before every picture of every person: put things where this pair of eyes should see them. Runs a few times per frame, so keep it tiny; call updateMatrixWorld() on what you move. */
export const beforeView=f=>{hooks.push(f)};
/** Shader side: away(w) is true when a thing marked w is not for the eyes that are looking now. */
export const EYE_GLSL='uniform float uEye;bool away(float w){return w>.5?abs(w-uEye)>.5:w<-.5&&abs(w+uEye)<.5;}\n';export {EYE as eyeUniform};
/** Teach the built-in material of an instanced mesh to read the instance attribute aWho (same numbers as `eye`). */
export function eyeMask(m){const f=m.onBeforeCompile,own=Object.hasOwn(m,'customProgramCacheKey')?m.customProgramCacheKey():f.toString();m.onBeforeCompile=function(s,r){f.call(this,s,r);s.uniforms.uEye=EYE;s.vertexShader='attribute float aWho;'+EYE_GLSL+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nif(away(aWho))gl_Position=vec4(2.,2.,2.,1.);')};m.customProgramCacheKey=()=>'eye'+own;return m}
/** How rich effects are: 2 high, 1 medium, 0 low (Settings), one step lower by itself with three or more people. */
export const level=()=>{const e=G.settings?.effects||G.settings?.quality;return(e==='low'?0:e==='medium'?1:2)-(G.seats?.length>2?1:0)};
const SHARE=[.35,.5,.75,1];
/** The share of bits to make at this level, 0.35 to 1. */
export const share=()=>SHARE[level()+1];
const PUFF=0,FLUFF=1,SPARK=2,GLOW=3,RING=4,DROP=5,CHUNK=6,STAR=7,SHARD=8;
const K={
 puff: {k:PUFF, n:6, size:.34,grow:2.1,speed:1.6,spread:1,life:.75,gravity:-.7,drag:3.6,stretch:0,glow:0,spin:.9,colors:[0xfff3df,0xf0e2cc]},
 fluff:{k:FLUFF,n:8, size:.16,grow:1.15,speed:3.6,spread:1,life:1.7,gravity:2.6,drag:3.2,stretch:0,glow:0,spin:3,bounce:true,colors:[0xffffff,0xfff4e2]},
 spark:{k:SPARK,n:8, size:.035,grow:.4,speed:10,spread:.5,life:.36,gravity:13,drag:2.4,stretch:9,glow:3.2,spin:0,colors:[0xffc45a,0xffe6a0]},
 glow: {k:GLOW, n:1, size:.7, grow:1.5,speed:0,spread:1,life:.13,gravity:0,drag:0,stretch:0,glow:3,spin:0,colors:[0xffd890]},
 ring: {k:RING, n:1, size:.25,grow:7,speed:0,spread:0,life:.34,gravity:0,drag:0,stretch:0,glow:.5,spin:0,colors:[0xfff1d6]},
 drop: {k:DROP, n:8, size:.07,grow:.8,speed:5,spread:.6,life:.7,gravity:15,drag:.6,stretch:1.6,glow:0,spin:0,colors:[0x4db8ff]},
 chunk:{k:CHUNK,n:7, size:.1, grow:1,speed:5.5,spread:.6,life:1.3,gravity:17,drag:.5,stretch:0,glow:0,spin:15,bounce:true,colors:[0xd9c7a5,0xb9a37e]},
 star: {k:STAR, n:5, size:.24,grow:1,speed:5,spread:.8,life:.95,gravity:7,drag:2.2,stretch:0,glow:.25,spin:5,colors:[0xffd84a,0xffb52e]},
 shard:{k:SHARD,n:8, size:.13,grow:1,speed:7,spread:.6,life:1.2,gravity:16,drag:.7,stretch:0,glow:0,spin:17,bounce:true,colors:[0xffffff]}};
const F=()=>new Float32Array(MAX);
// the pool: one flat array per property, live ones packed at the front [0,count)
const px=F(),py=F(),pz=F(),vx=F(),vy=F(),vz=F(),age=F(),inv=F(),s1=F(),s2=F(),grav=F(),drag=F(),rot=F(),spin=F(),r1=F(),g1=F(),b1=F(),r2=F(),g2=F(),b2=F(),
 ax=F(),ay=F(),az=F(),str=F(),v0=F(),glo=F(),opa=F(),flr=F(),shd=F(),seed=F(),who=F(),kind=new Uint8Array(MAX),hop=new Uint8Array(MAX);
const ALL=[px,py,pz,vx,vy,vz,age,inv,s1,s2,grav,drag,rot,spin,r1,g1,b1,r2,g2,b2,ax,ay,az,str,v0,glo,opa,flr,shd,seed,who,kind,hop];
let count=0,over=0,time=0,scene=null,sprites=null,solids=null,SB=null,OB=null,sun=null,hemi=null,amb=null,scan=0,asks=0;
const LIN=new Float32Array(256);for(let i=0;i<256;i++){const c=i/255;LIN[i]=c<=.04045?c/12.92:((c+.055)/1.055)**2.4}
const R=Math.random,NOFLOOR=-1e4;
const any=(v,lo)=>typeof v==='number'?v*(lo+(1-lo)*R()):v[0]+(v[1]-v[0])*R();
// Is this spot in the sun? One ray per metre-sized cell, remembered, so smoke in the shade is shaded like the wall behind it.
const cellK=new Int32Array(4096),cellV=new Float32Array(4096),sunD=new THREE.Vector3(.45,.75,.45).normalize(),O=new THREE.Vector3();
function shade(x,y,z){if(!G.world?.ray)return 1;const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),key=((i+512)<<20|(j+64&1023)<<10|(k+512&1023))+1|0,h=(Math.imul(key,0x9E3779B1)>>>20);
 if(cellK[h]===key)return cellV[h];if(asks<=0)return 1;asks--;let v=1;try{v=G.world.ray(O.set(x,y+.15,z),sunD,70)?0:1}catch{}cellK[h]=key;cellV[h]=v;return v}
function floorAt(x,y,z){try{return G.world?.ground?.(x,y,z)??NOFLOOR}catch{return NOFLOOR}}

export function burst(o){if(!o?.pos)return;const d=K[o.kind]||K.puff,k=d.k,pos=o.pos;if(!(pos.x===pos.x&&pos.y===pos.y&&pos.z===pos.z))return;let n=o.n??d.n;
 // far away or on low quality: fewer, never none
 if(n>2){let q=share();const e=eyeDist(pos);if(e>30)q*=Math.max(.35,30/e);n=Math.max(2,Math.round(n*q))}
 n=Math.min(n,400);
 const cols=o.colors?.length?o.colors:o.color!==undefined?null:d.colors,c2=o.colors2?.length?o.colors2:null,size=o.size||d.size,life=o.life||d.life,speed=o.speed===o.speed?o.speed??d.speed:d.speed,spread=o.dir?(o.spread??Math.min(d.spread,.5)):1,jit=o.jitter||0;
 let dx=0,dy=1,dz=0;if(o.dir){const l=Math.hypot(o.dir.x,o.dir.y,o.dir.z)||1;dx=o.dir.x/l;dy=o.dir.y/l;dz=o.dir.z/l}
 const bnc=o.bounce??d.bounce??false,soft=k===PUFF||k===FLUFF,fl=bnc||k===PUFF?floorAt(pos.x,pos.y+.3,pos.z):NOFLOOR,sh=soft||k===DROP||k===RING?shade(pos.x,pos.y,pos.z):1,sp0=typeof speed==='number'?speed:speed[1];
 const cosA=1-2*spread;                       // cone of directions around dir, up to the whole ball
 for(let m=0;m<n;m++){let i;if(count<MAX)i=count++;else{i=over;over=(over+7)%MAX}
  // a random direction in the cone
  const cz=cosA+(1-cosA)*R(),sz=Math.sqrt(Math.max(0,1-cz*cz)),f=R()*6.2832,s=dz>=0?1:-1,a=-1/(s+dz),b=dx*dy*a,e=Math.cos(f)*sz,g=Math.sin(f)*sz;
  const ux=e*(1+s*dx*dx*a)+g*b+dx*cz,uy=e*s*b+g*(s+dy*dy*a)+dy*cz,uz=-e*s*dx-g*dy+dz*cz,v=any(speed,.45);
  vx[i]=ux*v;vy[i]=uy*v;vz[i]=uz*v;if(o.inherit){vx[i]+=o.inherit.x;vy[i]+=o.inherit.y;vz[i]+=o.inherit.z}
  let jx=0,jy=0,jz=0;if(jit){const q=jit*Math.cbrt(R()),h=R()*2-1,w=Math.sqrt(1-h*h),t=R()*6.2832;jx=Math.cos(t)*w*q;jy=h*q;jz=Math.sin(t)*w*q}
  px[i]=pos.x+jx;py[i]=pos.y+jy;pz[i]=pos.z+jz;
  age[i]=0;inv[i]=1/Math.max(.02,any(life,n>1?.65:1));const z=any(size,n>1?.6:1);s1[i]=z;s2[i]=o.size2>=0?o.size2*(typeof size==='number'?z/(size||1):1):z*d.grow;
  grav[i]=o.gravity??d.gravity;drag[i]=o.drag??d.drag;rot[i]=k===RING?0:R()*6.2832;spin[i]=(o.spin??d.spin)*(R()*2-1);
  const h=cols?cols[R()*cols.length|0]:o.color,w=k>=CHUNK||soft?.9+.14*R():1;r1[i]=LIN[h>>16&255]*w;g1[i]=LIN[h>>8&255]*w;b1[i]=LIN[h&255]*w;
  if(c2){const q=c2[R()*c2.length|0];r2[i]=LIN[q>>16&255];g2[i]=LIN[q>>8&255];b2[i]=LIN[q&255]}else if(k===PUFF&&(o.glow||0)>.4){const l=.05+.09*(r1[i]+g1[i]+b1[i]);r2[i]=l*1.12;g2[i]=l*.96;b2[i]=l*.8}   // fire turns to warm smoke
  else{r2[i]=r1[i];g2[i]=g1[i];b2[i]=b1[i]}
  if(k===RING){const on=o.dir?1:0;ax[i]=dx*on;ay[i]=dy*on;az[i]=dz*on}else{const t=R()*6.2832,q=R()*2-1,y=Math.sqrt(1-q*q);ax[i]=Math.cos(t)*y;ay[i]=q;az[i]=Math.sin(t)*y}
  str[i]=o.stretch??d.stretch;v0[i]=Math.max(.01,sp0);glo[i]=o.glow??d.glow;opa[i]=o.opacity??1;flr[i]=fl;shd[i]=sh;seed[i]=R();who[i]=o.eye||0;kind[i]=k;hop[i]=bnc?1:0}}
/** Remove everything at once (new level, back to the menu). */
export function clear(){count=over=0;cellK.fill(0);if(sprites)sprites.visible=solids.visible=false}
export const live=()=>count;

function simulate(dt){let asked=0;
 for(let i=0;i<count;i++){let t=age[i]+=dt*inv[i];
  if(t>=1){const l=--count;if(i!==l)for(const a of ALL)a[i]=a[l];i--;continue}
  if(hop[i]===2)continue;                      // asleep on the floor
  const q=Math.exp(-drag[i]*dt),k=kind[i];vx[i]*=q;vz[i]*=q;vy[i]=vy[i]*q-grav[i]*dt;
  if(k<=FLUFF){const w=time*2.6+seed[i]*40,s=(k===FLUFF?2.6:.7)*dt;vx[i]+=Math.sin(w)*s;vz[i]+=Math.cos(w*1.13)*s}      // lazy drifting
  px[i]+=vx[i]*dt;py[i]+=vy[i]*dt;pz[i]+=vz[i]*dt;rot[i]+=spin[i]*dt;
  if(hop[i]&&vy[i]<0){const half=s1[i]*(k===SHARD?.12:k===FLUFF?.32:k===SPARK?.5:.36);
   if(py[i]-half<flr[i]){if(asked<48){asked++;flr[i]=floorAt(px[i],Math.max(py[i],flr[i])+.35,pz[i])}   // really there? it may have flown off an edge
    if(py[i]-half<flr[i]){py[i]=flr[i]+half;const hit=-vy[i];
     if(hit<1.1||k===FLUFF){vy[i]=0;if(Math.hypot(vx[i],vz[i])<.5||k===FLUFF){hop[i]=2;vx[i]=vz[i]=0}else{vx[i]*=.6;vz[i]*=.6;spin[i]*=.5}}
     else{vy[i]=hit*(k===SPARK?.5:.42);vx[i]*=.66;vz[i]*=.66;spin[i]*=-.65}}}}}}

const bucket=new Uint32Array(513),ord=new Uint16Array(MAX),dep=new Uint16Array(MAX),fwd=new THREE.Vector3();
function pack(){const A=SB.array,B=OB.array,c=G.camera;let ns=0,no=0,cx=0,cy=0,cz=0;if(c){fwd.set(0,0,-1).applyQuaternion(c.quaternion);cx=c.position.x;cy=c.position.y;cz=c.position.z}
 // far ones first: a counting sort on depth, no allocation
 // with several people one order must do for all views: distance to the nearest eyes, right for whoever stands close to a cloud
 const E=G.seats,many=E?.length>1;
 bucket.fill(0);for(let i=0;i<count;i++){let d;if(many){d=1e9;for(let e=0;e<E.length;e++){const q=E[e].camera.position,x=px[i]-q.x,y=py[i]-q.y,z=pz[i]-q.z,h=x*x+y*y+z*z;if(h<d)d=h}d=Math.sqrt(d)}else d=((px[i]-cx)*fwd.x+(py[i]-cy)*fwd.y+(pz[i]-cz)*fwd.z);d=d<0?0:d;const b=511-Math.min(511,Math.sqrt(d)*48|0);dep[i]=b;bucket[b+1]++}
 for(let b=0;b<512;b++)bucket[b+1]+=bucket[b];for(let i=0;i<count;i++)ord[bucket[dep[i]]++]=i;
 for(let j=0;j<count;j++){const i=ord[j],k=kind[i],t=age[i],u=1-t;
  const w=k===PUFF&&glo[i]>0?Math.min(1,t*2.6):t,cr=r1[i]+(r2[i]-r1[i])*w,cg=g1[i]+(g2[i]-g1[i])*w,cb=b1[i]+(b2[i]-b1[i])*w;
  if(k>=CHUNK){let s=s1[i]+(s2[i]-s1[i])*t;                      // pop in, shrink away
   if(k===STAR){const p=Math.min(1,t*7);s*=(1+2.7*(p-1)**3+1.7*(p-1)**2)}if(t>.72){const e=u/.28;s*=e*(2-e)}
   const p=no++*SOL;B[p]=px[i];B[p+1]=py[i];B[p+2]=pz[i];B[p+3]=s;B[p+4]=ax[i];B[p+5]=ay[i];B[p+6]=az[i];B[p+7]=rot[i];B[p+8]=cr;B[p+9]=cg;B[p+10]=cb;B[p+11]=glo[i]*u;B[p+12]=k;B[p+13]=seed[i];B[p+14]=who[i];continue}
  const e=k===PUFF||k===RING?1-u*u*u:t;let s=s1[i]+(s2[i]-s1[i])*e,g=glo[i],o=opa[i],dx=ax[i],dy=ay[i],dz=az[i];
  if(k===PUFF){g*=u*u;s*=.55+.45*Math.min(1,t*9)}
  else if(k===GLOW){o*=u*u}
  else if(k===RING){o*=Math.min(1,u*2.2)}
  else if(k===SPARK||k===DROP){const v=Math.hypot(vx[i],vy[i],vz[i]),l=s*str[i]*Math.min(1.4,v/v0[i])/Math.max(v,.001);dx=vx[i]*l;dy=vy[i]*l;dz=vz[i]*l;if(k===SPARK)g*=.25+.75*u;else if(t>.7)s*=u/.3}
  else if(t<.08)s*=.4+t*7.5;
  const p=ns++*STEP;A[p]=px[i];A[p+1]=py[i];A[p+2]=pz[i];A[p+3]=s;A[p+4]=dx;A[p+5]=dy;A[p+6]=dz;A[p+7]=rot[i];A[p+8]=cr;A[p+9]=cg;A[p+10]=cb;A[p+11]=o;A[p+12]=k;A[p+13]=seed[i];A[p+14]=t;A[p+15]=g;A[p+16]=shd[i];A[p+17]=flr[i];A[p+18]=who[i];A[p+19]=r1[i];A[p+20]=g1[i];A[p+21]=b1[i]}
 const up=(m,b,n,z)=>{m.visible=n>0;m.geometry.instanceCount=n;if(n){b.clearUpdateRanges();b.addUpdateRange(0,n*z);b.needsUpdate=true}};
 up(sprites,SB,ns,STEP);up(solids,OB,no,SOL)}

export function update(dt){if(!sprites)return;time+=dt;asks=12;if((scan-=dt)<=0){scan=1;findLights()}if(!count){sprites.visible=solids.visible=false;return}
 simulate(Math.min(dt,.05));pack();light()}

// ---- light: the soft pictures copy the level's own sun and sky so they sit in the scene
const U={uAtlas:{value:null},uSun:{value:new THREE.Vector3(.4,.8,.4)},uSunC:{value:new THREE.Color(1,.92,.8)},uSky:{value:new THREE.Color(.42,.5,.6)},uGnd:{value:new THREE.Color(.34,.3,.26)},uH:{value:600},uEye:EYE},tmp=new THREE.Color(),q4=new THREE.Quaternion();
function findLights(){sun=hemi=amb=null;const see=o=>{if(!o.visible)return;if(o.isDirectionalLight&&(!sun||o.intensity>sun.intensity))sun=o;else if(o.isHemisphereLight)hemi=o;else if(o.isAmbientLight)amb=o};for(const o of scene.children){see(o);if(o.children.length<12)for(const p of o.children)see(p)}
 if(sun){const x=sunD.x,y=sunD.y,z=sunD.z;sunD.copy(sun.position).sub(sun.target.position).normalize();if(Math.abs(x-sunD.x)+Math.abs(y-sunD.y)+Math.abs(z-sunD.z)>.05)cellK.fill(0)}}
function aimSun(c){U.uSun.value.copy(sunD);if(c)U.uSun.value.applyQuaternion(q4.copy(c.quaternion).invert())}
beforeView(s=>{if(G.seats.length>1){aimSun(s.camera);U.uH.value=(G.renderer?.domElement?.height||innerHeight)*s.view.h}});
function light(){const c=G.camera,P=1/Math.PI;U.uH.value=G.renderer?.domElement?.height||innerHeight;aimSun(c);
 if(sun)U.uSunC.value.copy(sun.color).multiplyScalar(Math.min(sun.intensity,6)*P);
 const e=scene.environment?.42*(scene.environmentIntensity??1):.08;U.uSky.value.setRGB(.86,.95,1.08).multiplyScalar(e);U.uGnd.value.setRGB(1,.93,.84).multiplyScalar(e*.75);
 if(hemi){U.uSky.value.add(tmp.copy(hemi.color).multiplyScalar(hemi.intensity*P));U.uGnd.value.add(tmp.copy(hemi.groundColor).multiplyScalar(hemi.intensity*P))}
 if(amb){tmp.copy(amb.color).multiplyScalar(amb.intensity*P);U.uSky.value.add(tmp);U.uGnd.value.add(tmp)}}

// ---- picture sheet: 8 billowing puffs and 8 tufts of stuffing. R,G = which way the surface faces, B = depth of the creases, A = thickness (0 at the edge)
function atlas(){const N=128,W=N*4,D=new Uint8Array(W*W*4),H=new Float32Array(N*N),hash=(x,y,s)=>{const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-Math.floor(v)};
 const noise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(hash(i,j,s)*(1-u)+hash(i+1,j,s)*u)*(1-v)+(hash(i,j+1,s)*(1-u)+hash(i+1,j+1,s)*u)*v};
 for(let c=0;c<16;c++){const r=rng(c*97+5),tuft=c>=8,L=[[0,0,tuft?.4:.5]],n=tuft?6:5+(r()*2|0);
  for(let i=0;i<n;i++){const a=i/n*6.283+r()*.5,q=tuft?.3+r()*.16:.4+r()*.14;L.push([Math.cos(a)*q,Math.sin(a)*q,tuft?.2+r()*.14:.27+r()*.2])}
  if(!tuft)for(let i=0;i<2;i++){const a=r()*6.283,q=.14+r()*.18;L.push([Math.cos(a)*q,Math.sin(a)*q,.36+r()*.1,.14])}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=(x+.5)/N*2-1,v=(y+.5)/N*2-1;
   if(tuft){const w=.1;u+=(noise(u*4+9,v*4,c)-.5)*w*2;v+=(noise(u*4,v*4+7,c)-.5)*w*2}
   let m=-1;const kk=tuft?.07:.06;for(const l of L){const e=l[2]*l[2]-(u-l[0])**2-(v-l[1])**2+(l[3]||0)*.6,h=Math.max(kk-Math.abs(m-e),0)/kk;m=Math.max(m,e)+h*h*kk*.25}
   if(tuft&&m>-.12){const f=noise(u*5+20,v*5+9,c+3)*.5+noise(u*13+50,v*13+30,c+4)*.32+noise(u*26+80,v*26+70,c+5)*.18;m+=(f-.5)*.14}
   H[y*N+x]=Math.max(0,m*Math.min(1,Math.max(0,(1-Math.max(Math.abs((x+.5)/N*2-1),Math.abs((y+.5)/N*2-1)))*12)))}
  const at=(x,y)=>Math.sqrt(H[Math.min(N-1,Math.max(0,y))*N+Math.min(N-1,Math.max(0,x))]),X=(c%4)*N,Y=(c>>2)*N;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const e=at(x,y),nx=(at(x-1,y)-at(x+1,y))*N*.25,ny=(at(x,y-1)-at(x,y+1))*N*.25,l=1/Math.hypot(nx,ny,1),p=((Y+y)*W+X+x)*4;
   let av=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)av+=at(x+i*9,y+j*9);D[p]=(nx*l*.5+.5)*255;D[p+1]=(ny*l*.5+.5)*255;D[p+2]=Math.max(0,Math.min(1,.62+(e-av/9)*3.2))*255;D[p+3]=Math.min(1,H[y*N+x]*(tuft?5:3.4))*255}}
 const t=new THREE.DataTexture(D,W,W,THREE.RGBAFormat);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t}

const VS=`
attribute vec4 a0,a1,a2,a3;attribute vec3 a4,a5;uniform float uH;${EYE_GLSL}
varying vec2 vUv,vP,vRot;varying vec4 vC,vI;varying vec3 vX,vH;varying float vLen,vFog,vNear;
void main(){if(away(a4.z)){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 c=position.xy;float k=a3.x,s=a0.w;vC=a2;vI=a3;vH=a5;vLen=1.;vP=c;vRot=vec2(1.,0.);vNear=1.;
 vec4 mv=viewMatrix*vec4(a0.xyz,1.);vec3 q=mv.xyz;
 float px=2.*max(.01,-mv.z)/(projectionMatrix[1][1]*uH);                                  // one pixel, in metres, at this distance
 if(k==2.||k==5.){float w=max(s,px*1.7);vC.a*=s/w;vec3 d=(viewMatrix*vec4(a1.xyz,0.)).xyz;float l=length(d);vec3 f=l>1e-4?d/l:vec3(0.,1.,0.);vec3 e=cross(f,normalize(q));float n=length(e);
  if(n<.12){e=vec3(1.,0.,0.);f=vec3(0.,1.,0.);l=0.;}else e/=n;
  vLen=(l+w)/w;q+=f*((c.x-1.)*.5*l+c.x*w*.5)+e*c.y*w*.5;vP=vec2(c.x*vLen,c.y);}
 else if(k==4.&&dot(a1.xyz,a1.xyz)>.1){vec3 n=a1.xyz,t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);q=(viewMatrix*vec4(a0.xyz+n*.03+(t*c.x+b*c.y)*s*.5,1.)).xyz;}
 else{float r=a1.w;vRot=vec2(cos(r),sin(r));q.xy+=mat2(vRot.x,vRot.y,-vRot.y,vRot.x)*c*s*.5;}
 if(k<=1.||k==3.)vNear=smoothstep(.12,.12+min(.9,s),-mv.z)*mix(1.,.25,smoothstep(.35,1.1,s/max(.1,-mv.z)));   // a cloud that would fill the picture goes thin before your nose: at most a quarter is left
 float cell=floor(a3.y*7.99)+(k==1.?8.:0.);vUv=(vec2(mod(cell,4.),floor(cell*.25))+c*.5+.5)*.25;
 vec3 wp=(vec4(q-viewMatrix[3].xyz,0.)*viewMatrix).xyz;vX=vec3(a4.x,(wp.y-a4.y)/max(.05,s*.3),0.);vFog=-q.z;
 gl_Position=projectionMatrix*vec4(q,1.);
 if(k==0.||k==3.){vec4 m=projectionMatrix*mv;vec2 e=vec2(m.x*projectionMatrix[1][1]/projectionMatrix[0][0],m.y)/max(m.w,.05);vC.a*=mix(k==0.?.42:.55,1.,smoothstep(.05,.3,length(e)));}   // the middle of the picture belongs to the target: smoke and glow thin out there, for each person
 if(k<=1.||k==3.){vec4 o=projectionMatrix*vec4(q*(1.-min(.45,s*.4/max(.3,-q.z))),1.);gl_Position.z=o.z/o.w*gl_Position.w;}}   // pulled toward the eye so walls do not slice it`;
const FSH=`
uniform sampler2D uAtlas;uniform vec3 uSun,uSunC,uSky,uGnd;
varying vec2 vUv,vP,vRot;varying vec4 vC,vI;varying vec3 vX,vH;varying float vLen,vFog,vNear;
#ifdef USE_FOG
uniform vec3 fogColor;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear,fogFar;
#endif
#endif
vec3 amb(float y){return mix(uGnd,uSky,y*.5+.5);}
void main(){float k=floor(vI.x+.5),t=vI.z,g=vI.w,a=1.,add=0.;vec3 c=vC.rgb,L=vec3(1.),col;
 if(k<=1.){vec4 m=texture2D(uAtlas,vUv);vec2 n2=m.rg*2.-1.;n2=mat2(vRot.x,vRot.y,-vRot.y,vRot.x)*n2;vec3 N=vec3(n2,sqrt(max(.02,1.-dot(n2,n2))));
  float w=dot(N,uSun)*.5+.5,lit=smoothstep(.3,.92,w);
  float ao=mix(.62,1.12,m.b);
  if(k==0.){float e=t*t*.8+t*.08;a=smoothstep(e,e+.14+t*.28,m.a)*(1.-smoothstep(.65,1.,t))*smoothstep(-.1,1.,vX.y);                    // melts from the thin edges inward
   float back=pow(max(0.,-uSun.z),3.)*(1.-m.a);L=uSunC*vX.x*(lit*1.05+.16+back*.7)+amb(N.y)*ao*1.3;
   col=c*L;float hot=max(0.,g*1.25-m.b*1.1-(1.-g*.3)*.25);if(g>0.)col=col*(1.-.6*min(hot,1.))+vH*hot;a*=.95;}   // the skin cools first, the creases stay hot
  else{a=smoothstep(.0,.5,m.a)*(1.-smoothstep(.8,1.,t));L=uSunC*vX.x*(lit*.75+.42)+amb(N.y)*(.5+.7*ao)*1.5;col=c*L+c*g;}}
 else if(k==2.){float x=max(abs(vP.x)-(vLen-1.),0.),tail=clamp((vP.x/vLen)*.5+.5,0.,1.),wd=mix(.25,1.,sqrt(tail)),d=length(vec2(x,vP.y/wd));     // hot rounded head, thin cooling tail
  a=smoothstep(1.,.45,d)*smoothstep(0.,.5,tail);float core=smoothstep(.75,.1,d)*tail;col=mix(c,vec3(1.,.95,.82),core*.4)*g*mix(.4,1.,tail);add=.35;}
 else if(k==3.){float d=length(vP);float f=max(0.,1.-d);a=f*f*(.35+.65*f)+.5*smoothstep(.34,.0,d);col=mix(c,vec3(1.,.97,.9),smoothstep(.4,0.,d)*.6)*g;add=1.;}
 else if(k==4.){float d=length(vP),w=mix(.42,.1,t),o=smoothstep(1.,.965,d),i=smoothstep(1.-w,1.,d);a=o*(i*i*.85+.15*smoothstep(1.-w*.3,1.-w*.3+.03,d));col=c*max((uSunC*vX.x*.75+amb(1.)),vec3(g));add=.12;}
 else{float x=max(abs(vP.x)-(vLen-1.),0.)*sign(vP.x),tail=clamp((vP.x/vLen)*.5+.5,0.,1.),wd=mix(.35,1.,smoothstep(0.,.7,tail));vec2 n2=vec2(x,vP.y/wd);float d=length(n2);a=smoothstep(1.,.86,d);
  vec3 N=vec3(0.,0.,sqrt(max(0.,1.-min(1.,d*d))));N.xy=vec2(vP.y,-x)*.9;float w=dot(normalize(N+vec3(0.,.001,0.)),uSun)*.5+.5;                           // wet, glossy bead
  col=c*(uSunC*vX.x*(.25+.75*smoothstep(.25,.95,w))+amb(.4)*1.2)+c*g+vec3(1.)*smoothstep(.34,.2,length(n2-vec2(.2,.32)))*.8+c*smoothstep(.65,.98,d)*.25;}
 a*=vC.a*vNear;if(a<.004)discard;
 gl_FragColor=vec4(col,1.);
 #ifdef USE_FOG
  #ifdef FOG_EXP2
  float ff=1.-exp(-fogDensity*fogDensity*vFog*vFog);
  #else
  float ff=smoothstep(fogNear,fogFar,vFog);
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.-add),ff);
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));}`;

// ---- three little toys in one mesh: a soft-edged block, a puffy star and a splinter. `aK` says which one a triangle belongs to
function toys(){const P=[],N=[],T=[],tri=(k,a,b,c,na,nb,nc)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],x=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...x)||1,n=x.map(v=>v/l);
  // wind every triangle outward from the middle
  const out=n[0]*(a[0]+b[0]+c[0])+n[1]*(a[1]+b[1]+c[1])+n[2]*(a[2]+b[2]+c[2])>=0;if(!out){[b,c]=[c,b];[nb,nc]=[nc,nb];n.forEach((v,i)=>n[i]=-v)}
  P.push(...a,...b,...c);N.push(...(na||n),...(nb||n),...(nc||n));T.push(k,k,k)};
 const quad=(k,a,b,c,d,na,nb,nc,nd)=>{tri(k,a,b,c,na,nb,nc);tri(k,a,c,d,na,nc,nd)},nm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
 const h=.5,i=.34,V=(ax,s,u,v)=>{const p=[0,0,0];p[ax]=s*h;p[(ax+1)%3]=u*i;p[(ax+2)%3]=v*i;return p},n=(ax,s,u,v)=>{const p=[0,0,0];p[ax]=s;p[(ax+1)%3]=u*.28;p[(ax+2)%3]=v*.28;return nm(p)};
 for(let x=0;x<3;x++)for(const s of[-1,1]){const c=[[-1,-1],[1,-1],[1,1],[-1,1]];quad(6,...c.map(q=>V(x,s,...q)),...c.map(q=>n(x,s,...q)));      // six faces
  for(const u of[-1,1]){const y=(x+1)%3;quad(6,V(x,s,u,-1),V(x,s,u,1),V(y,u,1,s),V(y,u,-1,s),n(x,s,u,-1),n(x,s,u,1),n(y,u,1,s),n(y,u,-1,s))}}   // twelve bevels
 for(const a of[-1,1])for(const b of[-1,1])for(const c of[-1,1])tri(6,V(0,a,b,c),V(1,b,c,a),V(2,c,a,b),n(0,a,b,c),n(1,b,c,a),n(2,c,a,b));      // eight corners
 const ring=(q,z)=>Array.from({length:10},(_,j)=>{const a=j/10*6.28319+1.5708,r=(j%2?.29:.54)*q;return[Math.cos(a)*r,Math.sin(a)*r,z]});
 for(const s of[-1,1]){const o=ring(1,0),m=ring(.8,.115*s),c=[0,0,.2*s];for(let j=0;j<10;j++){const l=(j+1)%10,nn=(p,z)=>nm([p[0]*1.6,p[1]*1.6,z*s]);quad(7,o[j],o[l],m[l],m[j],nn(o[j],.12),nn(o[l],.12),nn(m[l],.75),nn(m[j],.75));tri(7,m[j],m[l],c)}}
 const f=[[-.5,-.16],[.02,-.3],[.52,.05],[-.08,.27]],a=f.map(p=>[...p,.055]),b=f.map(p=>[p[0]*.86,p[1]*.86,-.055]);quad(8,...a);quad(8,...b);for(let j=0;j<4;j++){const l=(j+1)%4;quad(8,a[j],a[l],b[l],b[j])}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(T,1));return g}

export function init(sc){scene=sc;const old=sc.onBeforeRender;sc.onBeforeRender=function(r,s,c,t){old?.call(this,r,s,c,t);const e=G.seat;if(!e)return;EYE.value=e.i+1;for(let i=0;i<hooks.length;i++)hooks[i](e)};   // three.js calls this before it sorts and lights the scene: once per view and pass
 if(sprites)return void sc.add(sprites,solids);
 const at=(g,b,L)=>{let o=0;for(const[n,s]of L){g.setAttribute(n,new THREE.InterleavedBufferAttribute(b,s,o));o+=s}g.instanceCount=0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5)};
 SB=new THREE.InstancedInterleavedBuffer(new Float32Array(MAX*STEP),STEP,1);SB.setUsage(THREE.DynamicDrawUsage);OB=new THREE.InstancedInterleavedBuffer(new Float32Array(MAX*SOL),SOL,1);OB.setUsage(THREE.DynamicDrawUsage);
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);at(g,SB,[['a0',4],['a1',4],['a2',4],['a3',4],['a4',3],['a5',3]]);
 U.uAtlas.value=atlas();
 const m=new THREE.ShaderMaterial({name:'particles',uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...U},vertexShader:VS,fragmentShader:FSH,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation});
 sprites=new THREE.Mesh(g,m);sprites.renderOrder=6;
 const h=toys();at(h,OB,[['b0',4],['b1',4],['b2',4],['b3',3]]);
 const p=new THREE.MeshStandardMaterial({roughness:.4,metalness:0});p.onBeforeCompile=s=>{s.uniforms.uEye=EYE;
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
${EYE_GLSL}attribute vec4 b0,b1,b2;attribute vec3 b3;attribute float aK;varying vec4 vB;
mat3 turn(vec3 a,float r){float c=cos(r),s=sin(r),t=1.-c;return mat3(t*a.x*a.x+c,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+c,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+c);}
mat3 bM;vec3 bS;`)
  .replace('#include <beginnormal_vertex>',`vB=b2;float f1=fract(b3.y*7.3),f2=fract(b3.y*31.7);
bS=b3.x==6.?vec3(.75+.5*f1,.6+.4*f2,.65+.45*b3.y):b3.x==8.?vec3(.8+.6*f1,.8+.7*f2,1.):vec3(1.);
if(b3.x==7.){float w=sin(b1.w*.8+b3.y*6.28)*.75;bM=transpose(mat3(viewMatrix))*turn(vec3(0.,1.,0.),w)*turn(vec3(0.,0.,1.),b1.w);}else bM=turn(b1.xyz,b1.w);   // stars keep facing you
vec3 objectNormal=normalize(bM*(normal/bS));`)
  .replace('#include <begin_vertex>',`float near=smoothstep(.1,.5,distance(cameraPosition,b0.xyz));vec3 transformed=aK==b3.x&&!away(b3.z)?b0.xyz+bM*(position*bS)*b0.w*near:b0.xyz;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vB;').replace('#include <color_fragment>','diffuseColor.rgb=vB.rgb;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vB.rgb*vB.a;')};
 solids=new THREE.Mesh(h,p);solids.receiveShadow=true;
 for(const o of[sprites,solids]){o.frustumCulled=false;o.visible=false;o.matrixAutoUpdate=false;o.raycast=()=>{};o.userData.fx=true;sc.add(o)}}
bus.on('levelready',clear);bus.on('menu',clear);
