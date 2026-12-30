// The Slopinator: the tank of a wrecked slime truck that eats your gun and burps it back out as a monster. Needs power, costs RULES.SLOP (then SLOP2 for level 2 and 3).
// How a gun gets sloppy: its weapon.def is swapped for a copy (sloppyDef) with the same id, a new name, slimy paint, green shots. Everything that reads weapon.def (view model, shots, HUD, sound) follows by itself.
// State on the toy: a.slop {weaponId: level 1..3}, a.slopFx {weaponId: 'goo'|'zap'|'pop'|'cold'}. Numbers go through a.mods, so only the slopped gun gets them.
import * as THREE from 'three';import * as kit from '../../kit.js';
import {Z,G,bus,RULES,addUse,dropUse,team,standing,seatOf} from './state.js';
import {WEAPONS} from '../../weapons/index.js';import {refreshStats} from '../stats.js';import {giveWeapon,fillAmmo,damage,explode,freeze} from '../combat.js';
import {twin} from '../viewmodel.js';import {defSound,hasSound,play} from '../../audio.js';import {clamp,lerp,damp,rand,smooth,TAU} from '../../util.js';
const {C}=kit,PI=Math.PI,H=PI/2,V3=THREE.Vector3;
/** Damage per level, magazine, seconds in the machine and seconds to come and get it. */
export const NUM={DMG:[1,2.6,4,5.5],MAG:1.5,COOK:4,TAKE:12,MAX:3};
/** The new name of every gun. */
export const SLOPPED={PewPistol:'Spew Pistol',BananaBlaster:'Rotten Banana',PopcornSMG:'Popgunk',Zapper:'Slopper',ThrowingKnives:'Butter Knives',PlasmaRifle:'Phlegm Rifle',GumballCannon:'Snotball Cannon',Flamethrower:'Chili Burp',Twins:'Drool Twins',Magnum:'Mucus Magnum',
 Tripler:'Dribbler',PumpShotgun:'Sloppy Joe',LaserKatana:'Slime Slicer',Longshot:'Long Slurp',Minigun:'Maxi Mess',Sticky:'Booger Lobber',Ripper:'Burp Ripper',Spear:'Pickle Fork',Cluster:'Clusterflop',AssaultRifle:'Gargler',
 PirateCannon:'Belly Boomer',WarHammer:'Jelly Hammer',RocketLauncher:'Gravy Rocket',RayGun:'Goo Ray',FrostStaff:'Brain Freeze',FlameStaff:'Hot Sauce Staff',StormStaff:'Thunder Gunk',Vortex:'The Big Flush'};
/** What the slop does. Another one every visit. */
export const FX={goo:{color:0x8be021,sub:'Leaves puddles that slow them down'},zap:{color:0xffe14a,sub:'Hits jump to others nearby'},pop:{color:0xff9a35,sub:'Hits set off small blasts'},cold:{color:0x86ecff,sub:'Hits freeze them'}};
const KINDS=Object.keys(FX),GOO=0x7ddc1f,T={value:0},burst=o=>G.fx?.particles?.burst?.(o);

// ---------------------------------------------------------------- slime on a gun: thick drips that crawl down from the top, painted into the gun's own materials
const HEAD=`varying vec3 vSlop;uniform float uSlopT;uniform vec3 uSlopA,uSlopB,uSlopY;
float slopR(float n){return fract(sin(n*91.73)*4371.31);}
float slopH(vec3 p){float hi=uSlopY.y,sp=max(hi-uSlopY.x,.03),u=p.z*27.+p.x*19.,e=hi-sp*(.10+.07*uSlopY.z)+.006*sin(u*.8)+.004*sin(u*2.1+1.7),h=smoothstep(-.004,.012,p.y-e);
 for(int k=0;k<2;k++){float q=u*(k==0?1.:.63)+float(k)*7.4,i=floor(q),r=slopR(i+float(k)*37.),f=(q-i-.5)/(k==0?27.:17.);if(r<.22)continue;
  float end=e-sp*(.12+.62*r)*(.86+.14*sin(uSlopT*.9+i*2.3)),w=.0042+.0052*r,d=length(vec2(f,max(0.,end-p.y)))-w*(1.+.45*smoothstep(.035,0.,p.y-end))+max(0.,p.y-e)*9.;h=max(h,smoothstep(0.,1.,-d/w*1.25));}
 return h;}
`,COAT=`
float slopT=slopH(vSlop),slopM=smoothstep(.02,.22,slopT),slopG=pow(.5+.5*sin(vSlop.z*24.+vSlop.y*31.-uSlopT*2.4),7.);
vec3 slopC=mix(uSlopA*.5,uSlopA,smoothstep(.1,.8,slopT));slopC=mix(slopC,uSlopB,.18+.6*slopG);diffuseColor.rgb=mix(diffuseColor.rgb,slopC,slopM);`,
BUMP=`
if(slopM>.01){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(slopT)*r1+dFdy(slopT)*r2)*.007;normal=normalize(mix(normal,normalize(abs(dt)*normal-gr),slopM));}`;
/** A copy of a material with slime running down it. lo..hi = the height of the gun. */
function dip(m,F,level,lo,hi){const c=m.clone(),old=m.onBeforeCompile,key=m.customProgramCacheKey(),gold=new THREE.Color(C.gold);
 const U={uSlopT:T,uSlopA:{value:new THREE.Color(GOO).lerp(gold,(level-1)*.3)},uSlopB:{value:new THREE.Color(F.color)},uSlopY:{value:new V3(lo,hi,level)}};
 c.onBeforeCompile=(s,r)=>{old.call(c,s,r);Object.assign(s.uniforms,U);const R=(k,a,b)=>s[k]=s[k].replace(a,()=>b),fr='fragmentShader';
  R('vertexShader','void main() {','varying vec3 vSlop;\nvoid main() {');R('vertexShader','#include <begin_vertex>','#include <begin_vertex>\nvSlop=position;');
  R(fr,'void main() {',HEAD+'void main() {');R(fr,'#include <color_fragment>','#include <color_fragment>'+COAT);R(fr,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,slopM);');
  R(fr,'#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-slopM;');R(fr,'#include <normal_fragment_maps>','#include <normal_fragment_maps>'+BUMP);R(fr,'#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=slopC*slopM*(.2+.5*slopG);')};
 c.customProgramCacheKey=()=>key+'|slop';return c}
const plain=m=>m?.isMeshStandardMaterial&&!m.transparent&&!(m.emissiveIntensity>0&&m.emissive.getHex()>0);
let dripGeo=null,dripMat=new Map();const ray=new THREE.Raycaster(),M4=new THREE.Matrix4(),P=new V3(),Q=new THREE.Quaternion(),S=new V3(),UP=new V3(0,1,0);
/** Slime over a whole gun: paint, and seven heavy drops that hang from its belly. */
function slime(g,F,level){const box=new THREE.Box3(),b=new THREE.Box3(),held=new Set(),mats=new Map(),see=(v,d)=>{if(!v||typeof v!=='object'||d>3)return;if(v.isMaterial){held.add(v);return}if(v.isObject3D||v.isBufferGeometry||ArrayBuffer.isView(v))return;for(const x of Object.values(v))see(x,d+1)};
 g.updateMatrixWorld(true);g.traverse(o=>{see(o.userData,0);if(o.isMesh&&o.visible&&plain(o.material))box.union(b.setFromObject(o))});if(box.isEmpty())return g;                                     // paint an anim() holds in its hand stays as it is
 g.traverse(o=>{if(!o.isMesh||!plain(o.material)||held.has(o.material))return;let m=mats.get(o.material);if(!m)mats.set(o.material,m=dip(o.material,F,level,box.min.y,box.max.y));o.material=m});
 dripGeo||=kit.lathe([[0,-1],[.55,-.93],[.86,-.72],[.8,-.48],[.42,-.2],[.34,0],[.5,.12],[0,.16]],12);let m=dripMat.get(F.color+level);if(!m)dripMat.set(F.color+level,m=kit.mat(new THREE.Color(GOO).lerp(new THREE.Color(F.color),.25+.1*level).getHex(),{rough:.08,clear:1,glow:.22}));
 const n=7,I=new THREE.InstancedMesh(dripGeo,m,n),at=[];let k=0;g.add(I);I.count=0;
 for(let i=0;i<n;i++){const z=lerp(box.min.z*.92,Math.min(box.max.z,.12)*.6,(i+.5)/n)+rand(-.012,.012),x=(box.min.x+box.max.x)/2+rand(-.35,.35)*Math.min(.09,box.max.x-box.min.x);ray.set(P.set(x,box.min.y-1,z),UP);let h=null;try{h=ray.intersectObject(g,true)[0];if(!h){ray.ray.origin.x=lerp(box.min.x,box.max.x,i%2?.2:.8);h=ray.intersectObject(g,true)[0]}}catch{}
  if(h)at[k++]=[h.point.x,h.point.y+.004,z,rand(.006,.0105),rand(.022,.05),rand(TAU)]}
 I.count=k;I.frustumCulled=false;g.userData.slopDrops={I,at};hang(g);return g}
/** The drops stretch, wobble and swing back at every shot. */
function hang(g,s){const d=g.userData.slopDrops;if(!d?.I)return;const f=s?.fire||0;for(let i=0;i<d.at.length;i++){const p=d.at[i],u=(T.value*.33+p[5])%1,l=p[4]*(.55+.75*u*u+.1*Math.sin(T.value*3+p[5]*3))*(1-.35*f),w=p[3]*(1.15-.25*u);
  M4.compose(P.set(p[0],p[1],p[2]),Q.setFromAxisAngle(S.set(1,0,0),.12*Math.sin(T.value*2.1+p[5])+f*.7),S.set(w,l,w));d.I.setMatrixAt(i,M4)}d.I.instanceMatrix.needsUpdate=true}

// ---------------------------------------------------------------- the sloppy copy of a weapon
const made=new Map(),body=def=>{for(const s of G.seats||[]){const g=s.vm?.guns?.get(def)?.g;if(g)try{const t=twin(g);t.visible=true;return t}catch(e){console.warn('slop twin '+def.id,e.message)}}return def.build(kit)};   // a gun somebody already holds is copied in a blink
export function sloppyDef(id,level=1,fx='goo'){const key=id+level+fx;let d=made.get(key);if(d)return d;const b=WEAPONS[id],F=FX[fx]||FX.goo;if(!b)return null;const q=b.proj;
 d={...b,name:(SLOPPED[id]||'Sloppy '+b.name)+['',' II',' III'][level-1],desc:F.sub,sloppy:{level,fx,base:b,color:F.color},
  build:()=>slime(body(b),F,level),anim(g,s,dt){b.anim?.(g,s,dt);hang(g,s)}};
 if(q)d.proj={...q,color:F.color,...(q.trail?{trail:{...q.trail,color:F.color}}:{})};
 if(b.fire)d.fire=v=>{b.fire(v);v.noise({type:'bandpass',f:900,f2:260,q:2.5,t:.09,g:.22,delay:.012}).tone({f:240,f2:620,t:.07,g:.16,delay:.03})};
 made.set(key,d);return d}
/** The name somebody's gun has right now. */
export const nameOf=(a,id)=>{const l=a?.slop?.[id];return l?sloppyDef(id,l,a.slopFx?.[id]).name:WEAPONS[id]?.name||id};
function numbers(s,def,a){const l=def&&a.slop?.[def.id];if(!l)return;const k=NUM.DMG[l];s.damage*=k;if(s.melee)s.meleeDamage*=k;else s.mag=Math.min(999,Math.round(s.mag*NUM.MAG))}
const drop=(a,id)=>{if(a.slop)delete a.slop[id];if(a.slopFx)delete a.slopFx[id];if(a.weapon?.def?.id===id&&a.weapon.def.sloppy){a.weapon.def=a.weapon.def.sloppy.base;refreshStats(a)}};
/** Keeps the def in the hand, the numbers and the look on the toy's back in step with a.slop. Cheap: a few comparisons a toy. */
function sync(a,dt){a.slop||={};a.slopFx||={};if(a.mods&&!a.mods.includes(numbers)){a.mods.push(numbers);refreshStats(a)}
 const w=a.weapon,d=w?.def;if(d){const l=a.slop[d.id]||0,want=l?sloppyDef(d.id,l,a.slopFx[d.id]):d.sloppy?d.sloppy.base:d;if(want&&want!==d){w.def=want;const full=w.ammo>=(a.stats?.mag||0);refreshStats(a);if(full&&!a.stats.melee)w.ammo=a.stats.mag}}
 let lost=false;for(const id in a.slop)if(!a.slots?.includes(id)&&!(M.owner===a&&M.id===id))lost=id;                                                  // sold, swapped or lost: that slop is gone for good
 a.slopGone=lost&&standing(a)?(a.slopGone||0)+dt:0;if(a.slopGone>1)drop(a,lost);
 for(const r of a.puppet?.rigs||[])for(const m of r.gunM||[]){const v=w?.def?.sloppy?w.def:null;if((m.userData.slop||null)===v)continue;m.userData.raw||=m.material;m.userData.slop=v;m.material=v?worn(v,m):m.userData.raw}}
const coats=new Map();
function worn(d,m){const raw=m.userData.raw;if(!plain(raw))return raw;let c=coats.get(d);if(!c)coats.set(d,c=new Map());let x=c.get(raw);if(!x){const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();c.set(raw,x=dip(raw,FX[d.sloppy.fx],d.sloppy.level,g.boundingBox.min.y,g.boundingBox.max.y))}return x}

// ---------------------------------------------------------------- what the slop does to them. Hits are noted down and answered once a step, so nothing goes off inside another hit
const todo=Array.from({length:16},()=>({on:false,a:null,v:null,def:null,dmg:0,pos:new V3()}));let mine=false;
const GAP=[0,.5,.38,.28];
function noted(e){const f=e.def?.sloppy,a=e.a;if(!f||mine||!Z.on||!a||e.v===a||!e.v?.horde||e.kind==='burn'||e.kind==='poison'||e.kind==='thorns')return;if(G.time-(a.slopT??-9)<GAP[f.level])return;
 const q=todo.find(q=>!q.on);if(!q)return;a.slopT=G.time;q.on=true;q.a=a;q.v=e.v;q.def=e.def;q.dmg=e.dmg;q.pos.copy(e.pos||e.v.pos)}
const p1=new V3(),p2=new V3(),mid=(v,o)=>o.set(v.pos.x,v.pos.y+v.height*.55,v.pos.z);
function answer(q){const {a,v,def,pos}=q,f=def.sloppy,L=f.level,F=FX[f.fx],dmg=Math.max(20,q.dmg);q.on=false;q.a=q.v=q.def=null;
 if(f.fx==='goo'){puddle(v.pos,1.5+.25*L);burst({pos,n:9,colors:[GOO,F.color,0xd9ff6a],kind:'drop',size:.09,speed:4.5,spread:1,life:.5,gravity:12});play('slop_splat',{pos})}
 else if(f.fx==='cold'){freeze(v,.8,1.7+.4*L);for(const z of Z.horde)if(z!==v&&z.alive&&z.pos.distanceToSquared(v.pos)<5)freeze(z,.5,1.4);burst({pos,n:10,colors:[0xffffff,F.color,0xbff4ff],kind:'shard',size:.12,size2:.03,speed:5,spread:1,life:.5,gravity:9});play('slop_ice',{pos})}
 else if(f.fx==='zap'){let from=p1.copy(pos),n=1+L;const seen=[v];
  while(n-->0){let b=null,bd=42;for(const z of Z.horde){if(!z.alive||seen.includes(z))continue;const d=mid(z,p2).distanceToSquared(from);if(d<bd&&(!G.world?.los||G.world.los(from,p2))){bd=d;b=z}}if(!b)break;seen.push(b);const to=mid(b,new V3());
   bus.emit('tracer',{from:from.clone(),to,def,a,chain:true});burst({pos:to,n:5,colors:[F.color,GOO],kind:'spark',size:.07,speed:6,spread:1,life:.25,glow:2.5});damage(b,dmg*.5,{a,def,pos:to,dir:to.clone().sub(from).normalize(),kind:'chain',knock:.6});from=to}
  play('slop_zap',{pos})}
 else{explode(pos,1.9+.35*L,dmg*.55,{a,def,color:F.color,mult:.35});burst({pos,n:8,colors:[GOO,F.color],kind:'drop',size:.1,speed:6,spread:1,life:.5,gravity:12})}}
const POOL=10,pud=Array.from({length:POOL},()=>({t:0,r:1,x:0,y:0,z:0,a:0}));let pudMesh=null,pudTick=0;
function puddle(p,r){let o=pud[0];for(const q of pud){if(q.t>3.5&&(q.x-p.x)**2+(q.z-p.z)**2<r*r*.5){q.t=5;return}if(q.t<o.t)o=q}o.t=5;o.r=r;o.x=p.x;o.z=p.z;o.y=(G.world?.ground?.(p.x,p.y+.6,p.z)??p.y)+.012;o.a=rand(TAU)}
function stepPuddles(dt){let any=false;pudTick-=dt;const bite=pudTick<=0;if(bite)pudTick=.2;for(let i=0;i<POOL;i++){const o=pud[i];if(o.t>0){any=true;o.t-=dt;if(bite)for(const z of Z.horde)if(z.alive&&Math.abs(z.pos.y-o.y)<1&&(z.pos.x-o.x)**2+(z.pos.z-o.z)**2<o.r*o.r)freeze(z,.55,.45)}
  if(pudMesh){const k=o.t>0?Math.min(1,(5-o.t)*6)*smooth(clamp(o.t/1.2,0,1)):0;M4.compose(P.set(o.x,o.y,o.z),Q.setFromAxisAngle(UP,o.a),S.set(o.r*k+1e-4,k*(.9+.1*Math.sin(G.time*4+i))+1e-4,o.r*k+1e-4));pudMesh.setMatrixAt(i,M4)}}
 if(pudMesh){if(any||pudMesh.visible)pudMesh.instanceMatrix.needsUpdate=true;pudMesh.visible=any}}
/** A round-edged blob of slime lying on the floor, 1 m in radius, 3 cm thick. */
function blob(seed=0,h=.03){const n=40,g=new THREE.BufferGeometry(),pos=[],ix=[],R=[0,.55,.9,1],Y=[1,.95,.6,0];pos.push(0,h,0);for(let k=1;k<4;k++)for(let i=0;i<n;i++){const a=i/n*TAU,r=R[k]*(.84+.1*Math.sin(a*3+seed)+.07*Math.sin(a*5+seed*2.1)+.05*Math.sin(a*8+seed));pos.push(Math.cos(a)*r,h*Y[k],Math.sin(a)*r)}
 for(let i=0;i<n;i++){const j=(i+1)%n;ix.push(0,1+j,1+i);for(let k=0;k<2;k++){const a=1+k*n+i,b=1+k*n+j,c=a+n,d=b+n;ix.push(a,b,d,a,d,c)}}g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();return g}

// ---------------------------------------------------------------- the machine. Built facing +Z (front), about 4.4 m wide, 2.6 m deep, 3.8 m high
/** The slop behind the glass: one painted disc. uWave = how much it boils, uOn = lit, front = the thin half in front of the gun. */
const VS='varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS=`varying vec2 vP;uniform float uT,uWave,uOn,uFront,uFlash;uniform vec3 uC,uD;
float r1(float n){return fract(sin(n*127.1)*4375.54);}
float bub(vec2 p,float s,float v,float o,out float rim){rim=0.;float i=floor(p.x*s),x=(fract(p.x*s)-.5)/s,k=r1(i+o),y=mod(uT*v*(.6+k)+k*7.,1.9)-1.05,R=(.012+.05*k*k)*(1.+.3*uWave);vec2 q=vec2(x+.25/s*sin(uT*2.+k*9.),p.y-y);float d=length(q);rim=smoothstep(R,R*.72,d)*smoothstep(R*.35,R*.85,d)+smoothstep(R*.3,0.,length(q-vec2(-R*.35,R*.4)))*1.6;return smoothstep(R,R*.85,d);}
void main(){vec2 p=vP;float a=uT*(1.3+uWave*3.),A=.022+.05*uWave,top=.17+.10*uWave+A*sin(p.x*7.+a)+A*.6*sin(p.x*13.-a*1.4),back=top+.055+A*sin(p.x*6.-a*.8+2.);
 float in1=smoothstep(.006,-.006,p.y-top),in2=smoothstep(.006,-.006,p.y-back);if(uFront>.5&&in1<.01)discard;
 float deep=smoothstep(top,-.62,p.y),swirl=.5+.5*sin(p.x*5.+3.*sin(p.y*4.+a*.5)+a*.6)*sin(p.y*6.-a*.4+2.*sin(p.x*3.));vec3 c=mix(vec3(.012,.03,.035),uD*.35,in2);c=mix(c,mix(uC*(1.15+.35*swirl),uD*.75,deep*.8),in1);
 c+=in1*smoothstep(.045,.0,top-p.y)*uC*1.1;float w,m,s=in1*step(p.y,top-.02);m=bub(p,7.,.22+uWave*.7,3.,w);c=mix(c,uC*1.25,m*.35*s);c+=w*s*vec3(.55,.75,.3);if(uFront<.5||uWave>.4){m=bub(p+.07,4.5,.16+uWave*.5,11.,w);c=mix(c,uC*1.4,m*.35*s);c+=w*s*vec3(.6,.8,.35);}
 c*=mix(.16,1.,uOn);c+=uFlash*vec3(.7,1.,.4);c*=1.-.45*smoothstep(.42,.6,length(p));gl_FragColor=vec4(c,uFront>.5?.62+.2*deep:1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const flat=g=>{const o=g.index?g.toNonIndexed():g;o.computeVertexNormals();return o};
function sign(k){const g=new THREE.Group(),{mesh,rbox,plastic,mat,ball,metal}=k,W=2.9,h=.62;g.add(mesh(rbox(W+.14,h+.14,.1,.05),plastic(C.cream)),mesh(rbox(W,h,.12,.04),plastic(C.navy),0,0,.012));
 const tex=k.canvasTex(1024,216,(c,w,H0)=>{c.fillStyle='#1d3562';c.fillRect(0,0,w,H0);c.textAlign='center';c.textBaseline='middle';c.font="168px 'Lilita One', Impact, sans-serif";c.lineJoin='round';const y=100;c.lineWidth=26;c.strokeStyle='#0f1d3a';c.strokeText('SLOPINATOR',w/2,y+8);
  c.fillStyle='#fff1d6';c.fillText('SLOPINATOR',w/2,y);c.save();c.beginPath();c.rect(0,0,w,86);for(let i=0;i<22;i++){const x=70+i*41,l=20+((i*37)%5)*15,r=11+(i*13)%6;c.rect(x-r,60,r*2,20+l);c.moveTo(x+r*1.15,80+l);c.arc(x,80+l,r*1.15,0,7)}c.clip();c.fillStyle='#8be021';c.fillText('SLOPINATOR',w/2,y);c.fillStyle='#d4ff7a';c.fillRect(0,38,w,9);c.restore()});
 const face=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.12,roughness:.5}),q=new THREE.Mesh(new THREE.PlaneGeometry(W-.08,h-.08),face);q.position.z=.0745;q.userData.keep=true;g.add(q);
 const off=mat(0xffe2a0,{rough:.3,emissive:0xffc860,glow:.05}).clone(),L=new THREE.Group();for(let i=0;i<9;i++)for(const s of[-1,1])L.add(mesh(ball(.036,10),off,(i-4)*W/8.3,s*(h/2+.035),.06));const b=k.bake(L);b.userData.keep=true;g.add(b);
 return{g,face,off}}
/** The whole machine. parts = everything that moves. */
function build(k=kit){const {mesh,rbox,cyl,cylZ,ball,torus,lathe,tube,plastic,matte,metal,mat,extrude,cap}=k,root=new THREE.Group(),s=new THREE.Group(),keep=o=>{o.userData.keep=true;return o};
 const blue=plastic(0x3f8fdc),deep=plastic(0x2a5fa8),cream=plastic(C.cream),brass=metal(0xe0a93c),chrome=metal(0xcfd8e2),dark=matte(0x343b48),rubber=matte(0x23262d),red=plastic(0xe5483b),amber=plastic(C.amber),goo=mat(GOO,{rough:.08,clear:1,glow:.14}),wood=matte(C.wood),wood2=matte(0x9a5f35),rust=matte(0x9b5b38);
 const cy=1.72,R=.88;
 // what it stands on: a bent truck frame, two flat tyres left, a pile of planks and a crate right
 const pud=mesh(blob(1.3,.06),mat(0x55a814,{rough:.05,clear:1,glow:.05}),.15,.005,.35);pud.scale.set(2.35,1,1.45);s.add(pud);
 for(const z of[-.5,.5])s.add(mesh(rbox(4.1,.2,.15,.04),deep,0,.66,z,0,0,-.012),mesh(rbox(.16,.26,.19,.04),dark,-2.02,.68,z),mesh(rbox(.16,.26,.19,.04),dark,2.02,.63,z));for(const x of[-1.75,-.6,.6,1.6])s.add(mesh(rbox(.14,.14,1.1,.03),dark,x,.64,0));
 for(const z of[-.92,.92]){const w=new THREE.Group();w.add(mesh(lathe([[.2,-.15],[.4,-.16],[.49,-.1],[.5,0],[.49,.1],[.4,.16],[.2,.15]],30),rubber,0,0,0,H),mesh(lathe([[0,-.13],[.12,-.15],[.24,-.1],[.27,-.12],[.27,.12],[.24,.1],[.12,.15],[0,.13]],24),cream,0,0,0,H),mesh(cyl(.075,.085,.35,16),brass,0,0,0,H));for(let i=0;i<14;i++){const a=i/14*TAU;w.add(mesh(rbox(.075,.05,.25,.02),rubber,Math.cos(a)*.495,Math.sin(a)*.495,0,0,0,a+H))}w.position.set(-1.42,.44,z);w.scale.set(1.06,.86,1);w.rotation.z=.2;s.add(w,mesh(rbox(.75,.1,.34,.05),rubber,-1.42,.055,z))}
 for(let i=0;i<4;i++)s.add(mesh(rbox(.95-.05*(i%2),.11,1.25,.025),i%2?wood:wood2,1.45,.06+i*.125,0,0,[.05,-.09,.12,-.03][i]));
 // the tank
 const tank=lathe([[0,-1.72],[.3,-1.7],[.6,-1.6],[.8,-1.42],[R,-1.2],[R,1.2],[.8,1.42],[.6,1.6],[.3,1.7],[0,1.72]],48).rotateZ(H);s.add(mesh(tank,blue,0,cy,0));
 for(const x of[-1.08,1.08]){s.add(mesh(cyl(R+.012,R+.012,.3,48),cream,x,cy,0,0,0,H));for(const d of[-.19,.19])s.add(mesh(torus(R+.012,.034,44),brass,x+d,cy,0,0,H));for(let i=0;i<20;i++){const a=i/20*TAU;s.add(mesh(ball(.026,8),brass,x,cy+Math.sin(a)*(R+.015),Math.cos(a)*(R+.015)))}}
 for(const x of[-1.72,1.72])s.add(mesh(lathe([[0,0],[.12,-.005],[.2,.02],[.22,.06],[0,.06]],20),brass,x+(x>0?.05:-.05),cy,0,0,0,x>0?H:-H));
 for(const [x,a,w,h,r] of[[1.52,.62,.34,.26,.2],[-.62,-.5,.4,.3,-.12]]){const p=new THREE.Group();p.add(mesh(rbox(w,h,.03,.014),rust));for(const i of[-1,1])for(const j of[-1,1])p.add(mesh(ball(.018,8),chrome,i*(w/2-.045),j*(h/2-.045),.018));p.rotation.set(-a,0,r);const q=Math.abs(x)>1.3?.8:R;p.position.set(x,cy+Math.sin(a)*q,Math.cos(a)*q);s.add(p)}   // riveted repairs
 // slime that ran over from the hopper
 const run=(x,a0,a1,r)=>{const p=[];for(let i=0;i<=8;i++){const a=lerp(a0,a1,i/8);p.push([x+.03*Math.sin(i*1.3+x*9),cy+Math.cos(a)*(R+.004),Math.sin(a)*(R+.004)])}const e=p[8];s.add(mesh(tube(p,r,18),goo),mesh(ball(r*1.55,14),goo,e[0],e[1]-r*.3,e[2],0,0,0,[1,1.25,.8]))};
 for(const [x,a,r] of[[-1.3,.9,.05],[-1.15,1.45,.062],[-.99,.75,.045],[-.82,1.1,.055],[-.68,.62,.05],[1.42,.8,.04],[.72,.55,.05]])run(x,-.35,a,r);s.add(mesh(ball(.42,24),goo,-.98,cy+R-.16,.05,0,0,0,[1.25,.55,1.2]));
 // round window with a thick brass ring
 const wx=.12,wy=cy+.05,wz=R-.02;s.add(mesh(lathe([[.56,-.3],[.74,-.3],[.76,.02],[.72,.1],[.64,.13],[.585,.1],[.56,.03]],48),brass,wx,wy,wz,H));for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;s.add(mesh(cyl(.034,.04,.05,6),chrome,wx+Math.cos(a)*.675,wy+Math.sin(a)*.675,wz+.125,H))}
 const uni=()=>({uT:T,uWave:{value:0},uOn:{value:1},uFlash:{value:0},uFront:{value:0},uC:{value:new THREE.Color(0x57c80c)},uD:{value:new THREE.Color(0x0f5a22)}}),U=uni(),slopM=(front)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{...U,uFront:{value:front}},transparent:!!front,depthWrite:!front});
 const disc=new THREE.CircleGeometry(.585,40),b1=keep(new THREE.Mesh(disc,slopM(0))),b2=keep(new THREE.Mesh(disc,slopM(1)));b1.position.set(wx,wy,wz-.2+.12);b2.position.set(wx,wy,wz+.05);b2.renderOrder=1;s.add(b1,b2);
 const dome=keep(mesh(new THREE.SphereGeometry(.86,36,12,0,TAU,0,.735).rotateX(H),k.glass(0xdff6ff,.07),wx,wy,wz-.54));dome.castShadow=false;dome.renderOrder=2;s.add(dome);
 const shine=keep(mesh(tube([[-.4,.12,0],[-.33,.27,.04],[-.2,.385,.05],[-.06,.43,.05]],.022,16),mat(0xffffff,{opacity:.5,rough:.3,glow:.25}),wx,wy,wz+.18));shine.castShadow=false;shine.renderOrder=3;s.add(shine);
 // hopper with a hazard rim, and two toothed rollers that grab
 const hop=new THREE.Group();hop.add(mesh(cyl(.3,.36,.3,24),dark,0,-.05,0),mesh(torus(.33,.045,28),brass,0,-.12,0,H),mesh(flat(lathe([[.27,.05],[.33,.05],[.78,.62],[.84,.62],[.84,.76],[.74,.76],[.7,.64],[.27,.12]],4).rotateY(PI/4)),amber));
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){const g=new THREE.Group(),q=mesh(extrude([[-.09,-.066],[.0,-.066],[.09,.066],[0,.066]],.012,.004),rubber,(i-1.5)*.27,.69,.598);g.add(q);g.rotation.y=j*H;hop.add(g)}
 const roll=[-1,1].map(d=>{const g=new THREE.Group();g.add(mesh(cylZ(.11,.11,.62,16),chrome));for(let r=0;r<4;r++)for(let i=0;i<6;i++){const a=(i+r*.5)/6*TAU;g.add(mesh(k.cone(.045,.11,8),chrome,Math.cos(a)*.14,Math.sin(a)*.14,(r-1.5)*.15,0,0,a-H))}const b=keep(k.bake(g));b.position.set(d*.17,.38,0);return b});
 const hopper=keep(k.bake(hop));hopper.position.set(-.98,cy+R+.12,0);hopper.rotation.z=.07;for(const r of roll)hopper.add(r);s.add(hopper);
 // pistons, horn, chimney
 const pist=[.62,1.02].map((x,i)=>{s.add(mesh(lathe([[.2,-.1],[.2,.16],[.17,.22],[.11,.24],[.09,.2]],24),dark,x,cy+R,-.05),mesh(torus(.19,.028,24),brass,x,cy+R+.1,-.05,H));const g=new THREE.Group();g.add(mesh(cyl(.07,.07,.55,16),chrome,0,0,0),mesh(lathe([[0,.38],[.13,.38],[.17,.34],[.17,.24],[.13,.2],[0,.2]],22),red));const b=keep(k.bake(g));b.position.set(x,cy+R+.3,-.05);s.add(b);return b});
 const hg=new THREE.Group();hg.add(mesh(lathe([[.035,0],[.04,.2],[.06,.34],[.12,.46],[.21,.52],[.22,.545],[.19,.545],[.1,.47],[.03,.34]],28),brass,0,0,.05,H),mesh(lathe([[0,-.3],[.09,-.27],[.135,-.17],[.12,-.06],[.05,0],[0,0]],22),red,0,0,.03,H),mesh(torus(.052,.02,18),chrome,0,0,.05));
 const horn=keep(k.bake(hg));horn.position.set(1.5,cy+R+.2,.12);horn.rotation.set(-.28,.38,0);s.add(horn,mesh(cyl(.035,.05,.34,14),dark,1.5,cy+R+.02,.1));
 s.add(mesh(tube([[1.25,cy+.5,-.6],[1.5,cy+.9,-.72],[1.62,cy+1.2,-.72],[1.62,cy+1.75,-.7]],.095,20),chrome),mesh(torus(.1,.03,20),dark,1.62,cy+1.76,-.7,H),mesh(torus(.11,.03,20),brass,1.6,cy+1.15,-.72,H));
 // pressure dial
 const dg=new THREE.Group();dg.add(mesh(lathe([[0,0],[.2,0],[.215,.05],[.2,.09],[.17,.07],[0,.065]],28),brass,0,0,0,H),mesh(cyl(.17,.17,.012,28),cream,0,0,.072,H));for(const [a,c] of[[2.5,C.green],[1.57,C.amber],[.62,C.red]])dg.add(mesh(new THREE.TorusGeometry(.125,.016,8,14,.85),plastic(c),0,0,.08,0,0,a-.42));dg.position.set(1.42,cy+.12,.83);dg.rotation.y=.12;const need=keep(mesh(rbox(.018,.14,.012,.005).translate(0,.05,0),red,0,0,.09));dg.add(need,mesh(ball(.02,10),dark,0,0,.092));s.add(dg);
 s.add(mesh(tube([[1.42,cy-.1,.82],[1.5,cy-.45,.98],[1.35,.86,1.06],[1.0,.72,.9]],.05,24),rubber),mesh(tube([[-1.5,cy-.2,.72],[-1.72,cy-.62,.95],[-1.45,.62,1.12],[-1.0,.58,.92]],.06,24),goo));
 // the truck's front as a mouth: chrome lip with teeth, headlights for eyes, a jaw with a tongue
 s.add(mesh(rbox(1.9,.5,.5,.06),matte(0x14171d),0,.55,.5),mesh(rbox(2.5,.2,.24,.09),chrome,0,.93,1.02),mesh(rbox(.2,.34,.28,.08),chrome,-1.0,.86,1.0),mesh(rbox(.2,.34,.28,.08),chrome,1.0,.86,1.0));for(let i=0;i<6;i++)s.add(mesh(rbox(.2,.19-(i%3===1?.05:0),.09,.04),cream,(i-2.5)*.285,.79,1.06,0,0,[.05,-.04,.02,.09,-.05,0][i]));
 const lampM=mat(0xfff0c4,{rough:.25,emissive:0xffd890,glow:.06}).clone(),eye=(x,y,z,ry,rz)=>{const g=new THREE.Group();g.add(mesh(lathe([[0,-.2],[.12,-.18],[.2,-.06],[.225,.05],[.205,.08],[.18,.05]],28),chrome,0,0,0,H),mesh(lathe([[0,.1],[.1,.085],[.185,.04],[0,.03]],24),lampM,0,0,0,H),mesh(rbox(.42,.07,.16,.03),blue,0,.2,.03,0,0,rz));const b=keep(k.bake(g));b.position.set(x,y,z);b.rotation.set(0,ry,0);s.add(b);return b};
 const eyes=[eye(-1.16,1.14,1.05,-.1,-.2),eye(1.2,1.05,1.12,.25,.32)];s.add(mesh(tube([[1.05,1.0,.9],[1.12,1.12,.98],[1.2,1.0,1.0]],.022,12),red));
 const jg=new THREE.Group();jg.add(mesh(rbox(1.72,.1,.62,.045),deep,0,-.02,.3),mesh(rbox(1.9,.19,.17,.08),chrome,0,0,.62),mesh(rbox(1.1,.09,.56,.045),plastic(0xf07c93),0,.055,.28),mesh(rbox(.05,.02,.46,.01),plastic(0xd65a75),0,.1,.28));for(let i=0;i<5;i++)jg.add(mesh(rbox(.2,.15-(i===3?.06:0),.09,.04),cream,(i-2)*.31,.13,.62,0,0,[.06,-.03,.05,-.1,.02][i]));jg.add(mesh(ball(.1,16),goo,.52,.06,.6,0,0,0,[1.3,.7,1]),mesh(cap(.035,.14),goo,.56,-.1,.7));
 const jaw=keep(k.bake(jg));jaw.position.set(0,.4,.44);s.add(jaw);
 // the sign on two crooked posts
 const sg=sign(k);for(const [x,l] of[[-1.05,1.05],[1.1,.95]])s.add(mesh(cyl(.045,.05,l,14),dark,x,cy+R+l/2-.12,-.52,0,0,x>0?-.05:.03));sg.g.position.set(.02,cy+R+1.02,-.46);sg.g.rotation.set(.05,0,-.035);keep(sg.g);
 const out=k.bake(s);const sb=k.bake(sg.g);sb.position.copy(sg.g.position);sb.rotation.copy(sg.g.rotation);out.remove(sg.g);out.add(sb);root.add(out);
 root.userData.parts={U,hopper,roll,pist,horn,need,eyes,lampM,jaw,face:sg.face,bulbs:sg.off,sway:out,win:new V3(wx,wy,wz+.0),mouth:new V3(0,1.02,1.62),top:new V3(-.98,cy+R+1.0,0),pipe:new V3(1.62,cy+1.85,-.7)};return root}
export const model=()=>{const o=build(kit);T.value=1.4;pose(o.userData.parts,{t:0,boil:.12,on:1,open:0,shake:0},1.4);return o};
/** For pictures: view.html?kind=obj&file=game/zombies/slopinator.js&fn=busy (chewing) or fn=gun&arg=Magnum,2,zap (a sloppy gun). */
export async function busy(){const o=build(kit),p=o.userData.parts;T.value=3.3;for(const [id,l,f,x,y,z,k] of[['Magnum',2,'zap',0,1.02,1.62,2.6],['PumpShotgun',1,'goo',0,2.1,2.3,3.4]]){WEAPONS[id]||=(await import(`../../weapons/${id}.js`)).default;const g=sloppyDef(id,l,f).build(kit);g.position.set(x+(id==='Magnum'?-.2:-.6),y,z);g.rotation.y=-H;g.scale.setScalar(k);o.add(g)}pose(p,{t:3,boil:1,on:1,open:1,shake:0},3.3);return o}
export async function gun(k,arg='PewPistol,1,goo'){const [id,l,f]=arg.split(',');WEAPONS[id]||=(await import(`../../weapons/${id}.js`)).default;T.value=2;return sloppyDef(id,+l||1,f||'goo').build(kit)}
/** Everything that moves, from a handful of numbers. */
function pose(p,m,t){const b=m.boil,o=m.on;p.U.uWave.value=b;p.U.uOn.value=o;p.U.uFlash.value=m.flash||0;const w=m.spin||0;p.roll[0].rotation.z=-w;p.roll[1].rotation.z=w;for(let i=0;i<2;i++)p.pist[i].position.y=2.9+.13*Math.sin((m.pump||0)+i*PI);
 p.hopper.rotation.z=.07+.03*b*Math.sin(t*41);p.need.rotation.z=1.25-2.5*clamp((m.press??.12)+.025*Math.sin(t*9)*(o+b),0,1);p.jaw.rotation.x=.62*(m.open||0)+.05*b*Math.sin(t*27)-.02;
 const h=m.honk||0;p.horn.scale.set(1+.22*h,1+.22*h,1-.2*h);p.lampM.emissiveIntensity=o*(m.lamp??1.6);p.eyes[1].rotation.z=.12*Math.sin(t*2.1)*(.3+b)+.1;p.face.emissiveIntensity=.06+.5*o;p.bulbs.emissiveIntensity=.05+o*1.7*(m.blink??1);
 const q=m.shake||0;p.sway.position.set(Math.sin(t*61)*.018*q,Math.abs(Math.sin(t*33))*.03*q,Math.cos(t*53)*.012*q);p.sway.rotation.z=Math.sin(t*47)*.012*q;const f=m.fat||0;p.sway.scale.set(1+.05*f,1-.06*f,1+.06*f)}

// ---------------------------------------------------------------- the machine at work. st: idle | cook | ready
const M={st:'idle',t:0,left:0,owner:null,id:null,level:0,fx:'goo',last:'',loan:null,gun:null,root:null,use:null,gate:null,f:new V3(),from:new V3(),m:{t:0,boil:0,on:0,open:0,shake:0,spin:0,pump:0,honk:0,flash:0,fat:0,lamp:1.6,blink:1,press:0},snd:0,drip:0,hic:6,gulp:false};
/** What the machine is doing, for others: {st:'idle'|'cook'|'ready', owner, id, left (s)}. */
export const machine=M;
const local=(v,o)=>o.copy(v).applyMatrix4(M.root.matrixWorld),W=new V3(),W2=new V3();
const canUse=a=>a&&standing(a)&&!a.out&&a.weapon?.def;
function label(a){if(!canUse(a))return null;const d=a.weapon.def,no=(text,why)=>({text,cost:0,ok:false,why,icon:'slop'});
 if(!Z.power)return no('The Slopinator needs power','power');
 if(M.st==='ready'&&M.owner===a){const full=(a.slots||[]).filter(i=>i!==M.loan).length>=(a.carry||2);return{text:'Take the '+sloppyDef(M.id,M.level,M.fx).name+(full?' and leave the '+d.name:''),cost:0,icon:'slop'}}
 if(M.st!=='idle')return no(M.owner===a?'It is chewing on your gun':`It is chewing on the gun of ${M.owner?.name||'a friend'}`,'full');
 const l=a.slop?.[d.id]||0;if(l>=NUM.MAX)return no(`The ${d.name} is as sloppy as it gets`,'have');
 return{text:l?`More slop for the ${d.name}`:`Slop the ${d.name}`,cost:l?RULES.SLOP2:RULES.SLOP,icon:'slop'}}
function act(a){if(!canUse(a)||!Z.power)return false;if(M.st==='ready'&&M.owner===a){take(a);return true}if(M.st!=='idle')return false;
 const d=a.weapon.def,id=d.id,l=(a.slop?.[id]||0)+1,was=a.slopFx?.[id];if(l>NUM.MAX||!WEAPONS[id])return false;
 const list=KINDS.filter(f=>f!==was&&f!==M.last);M.fx=M.last=list[Math.random()*list.length|0];M.st='cook';M.t=0;M.owner=a;M.id=id;M.level=l;M.gulp=false;M.snd=.7;M.m.honk=0;
 M.from.set(a.pos.x,a.pos.y+a.eye*.8,a.pos.z);show(body(d));                                                                        // the gun flies in
 const i=a.slots.indexOf(id);if(i>=0)a.slots.splice(i,1);M.loan=null;if(!a.slots.length)a.slots.push(M.loan=id==='PewPistol'?'ThrowingKnives':'PewPistol');   // never with empty hands: the machine lends you something
 giveWeapon(a,a.slots[Math.min(i<0?0:i,a.slots.length-1)]);sync(a,0);bus.emit('z:slop',{a,id,level:l});play('slop_toss',{pos:M.from});
 const n=sloppyDef(id,l,M.fx),s=seatOf(a);M.warm=()=>{try{const g=s?.vm?.get?.(n)?.g;if(g)G.engine?.prewarm?.([g])}catch(e){console.warn('slop warm',e.message)}};return true}
/** Show a gun in or at the machine, scaled so that every gun reads equally well. */
function show(g){hide();if(!g||!M.root)return;const b=new THREE.Box3().setFromObject(g),q=b.getSize(new V3()),h=new THREE.Group(),c=b.getCenter(new V3());g.position.sub(c);g.visible=true;h.add(g);h.userData.k=1/Math.max(q.x,q.y,q.z,.2);h.traverse(o=>{if(o.isMesh)o.castShadow=true});M.gun=h;G.scene?.add(h)}
function hide(){M.gun?.removeFromParent();M.gun=null}
function take(a){const {id,level,fx,loan}=M;local(M.root.userData.parts.mouth,W);if(loan){const i=a.slots.indexOf(loan);if(i>=0)a.slots.splice(i,1)}
 (a.slop||={})[id]=level;(a.slopFx||={})[id]=fx;giveWeapon(a,id);sync(a,0);fillAmmo?.(a,1,id);a.weapon.ammo=a.stats.melee?a.weapon.ammo:a.stats.mag;
 burst({pos:W,n:16,colors:[GOO,FX[fx].color,0xe6ff9a],kind:'drop',size:.12,speed:5.5,spread:1,life:.6,gravity:12});play('slop_take',{pos:W});
 bus.emit('notice',{a,text:sloppyDef(id,level,fx).name,sub:FX[fx].sub,color:'#'+FX[fx].color.toString(16).padStart(6,'0')});rest()}
function rest(){hide();M.st='idle';M.t=0;M.owner=M.id=M.loan=M.warm=null;M.hic=rand(6,10)}
function lose(){const {owner:a,id}=M,n=nameOf(a,id);local(M.root.userData.parts.mouth,W);burst({pos:W,n:10,colors:[GOO,0x4d8f1c],kind:'drop',size:.1,speed:3,spread:1,life:.5,gravity:12});play('slop_gone',{pos:W});M.m.flash=.4;rest();if(a){drop(a,id);if(G.actors.includes(a))bus.emit('notice',{a,text:'Too late',sub:`The Slopinator kept your ${n}`,color:'#8be021'})}}

// ---------------------------------------------------------------- what index.js calls
export function init(scene){for(const [n,f,o] of SOUNDS)defSound(n,f,o);bus.on('hit',noted);bus.on('equip',e=>{if(Z.on&&e.a?.slop?.[e.def?.id])sync(e.a,0)})}
export function start(){clear();for(const a of G.actors){a.slop={};a.slopFx={};a.slopT=-9}for(const a of team())sync(a,0);const s=Z.plan?.slop;if(!s)return;
 const ry=s.ry||0;M.f.set(-Math.sin(ry),0,-Math.cos(ry));const r=M.root=build(kit);r.position.set(s.x,s.y||0,s.z);r.rotation.y=ry+PI;r.updateMatrixWorld(true);G.scene?.add(r);
 pudMesh=new THREE.InstancedMesh(blob(.4,.022),kit.mat(GOO,{rough:.06,clear:1,glow:.18}),POOL);pudMesh.frustumCulled=false;pudMesh.receiveShadow=true;pudMesh.visible=false;G.scene?.add(pudMesh);
 try{M.gate=G.world?.gate?.(s.x,s.y||0,s.z,3.9,2.7,2.1,ry)||null;G.nav?.shut?.('slop',{x:s.x,y:s.y||0,z:s.z,w:3.9,d:2.1,h:2.7,ry})}catch(e){console.warn('slop gate',e.message)}
 M.use=addUse({id:'slop',kind:'slop',pos:new V3(s.x,s.y||0,s.z).addScaledVector(M.f,1.7),r:2.1,ry,hold:a=>M.st==='ready'&&M.owner===a?.12:.45,label,act});Object.assign(M.m,{on:Z.power?1:0,boil:0,open:0,shake:0,flash:0,honk:0,fat:0,press:0});rest();
 try{const g=sloppyDef('PewPistol',1,'goo').build(kit);G.engine?.prewarm?.([g])}catch(e){console.warn('slop prewarm',e.message)}}
export function clear(){hide();M.root?.removeFromParent();pudMesh?.removeFromParent();pudMesh=null;M.gate?.set?.(false);if(M.gate)try{G.nav?.open?.('slop')}catch{}if(M.use)dropUse(M.use);M.root=M.gate=M.use=M.owner=M.id=M.loan=null;M.st='idle';for(const p of pud)p.t=0;for(const q of todo)q.on=false;
 for(const a of G.actors||[]){if(a.weapon?.def?.sloppy)a.weapon.def=a.weapon.def.sloppy.base;a.slop=a.slopFx=null;for(const r of a.puppet?.rigs||[])for(const m of r.gunM||[])if(m.userData.raw){m.material=m.userData.raw;m.userData.slop=null}}}
export function step(dt){T.value=G.time%3600;for(const a of G.actors)if(!a.horde&&a.side)sync(a,dt);
 mine=true;try{for(const q of todo)if(q.on)answer(q)}finally{mine=false}stepPuddles(dt);if(M.root)work(dt)}
function work(dt){const m=M.m,p=M.root.userData.parts,on=Z.power?1:0,g=M.gun,a=M.owner,t=G.time;M.t+=dt;if(on&&m.on<.02)play('slop_wake',{pos:M.root.position});
 if(a&&!G.actors.includes(a)){rest();return}
 let boil=on*.1,shake=0,open=0,press=.1*on,blink=1,lamp=1.6;
 if(M.st==='cook'){const u=M.t,k=clamp((u-.6)/(NUM.COOK-.6),0,1);
  if(g){if(u<.6){const q=u/.6;local(p.top,W);g.position.lerpVectors(M.from,W,q);g.position.y+=1.5*Math.sin(q*PI)*(1-q*.35);g.rotation.set(q*7,M.root.rotation.y+q*2,q*3);g.scale.setScalar(lerp(1,g.userData.k*.8,q))}
   else if(u<1.05){const q=(u-.6)/.45;local(W2.copy(p.top).add(W.set(0,-.75*q,0)),W);g.position.copy(W);g.rotation.set(H,0,q*4);g.scale.setScalar(g.userData.k*.8*(1-.45*q))}
   else{const w=t*(1.5+3*k);local(W2.copy(p.win).add(W.set(.17*Math.sin(w),-.1+.15*Math.sin(w*1.3+1),-.02)),W);g.position.copy(W);g.rotation.set(w*.9,M.root.rotation.y+w,.4*w);g.scale.setScalar(g.userData.k*.52)}}
  if(u>.6&&!M.gulp){M.gulp=true;local(p.top,W);play('slop_crunch',{pos:W});burst({pos:W,n:14,colors:[GOO,0xd9ff6a],kind:'drop',size:.12,speed:5,dir:UP,spread:.5,life:.7,gravity:13});m.fat=1}
  if(u>1.6&&M.warm){M.warm();M.warm=null}
  boil=.35+.65*k;shake=u>.6?.25+.75*k*k:0;press=.15+.85*k;blink=Math.sin(t*(8+14*k))>0?1.3:.1;lamp=1+1.4*Math.abs(Math.sin(t*(5+9*k)));open=u>.6?.12*Math.abs(Math.sin(t*(4+7*k))):0;
  if((M.snd-=dt)<=0&&u<NUM.COOK-.35){M.snd=lerp(.42,.17,k);local(p.win,W);play('slop_gurgle',{pos:W,arg:k,vol:hasSound('z_slop')?.35:1});local(p.pipe,W);burst({pos:W,n:3,colors:[0xc8f58a,0xffffff],kind:'puff',size:.25,size2:.8,speed:2.2,dir:UP,spread:.25,life:.9,gravity:-1.5,drag:1.5})}
  if(u>=NUM.COOK){M.st='ready';M.t=0;M.left=NUM.TAKE;M.snd=0;m.flash=1;m.fat=1.5;m.open=1.35;m.honk=1;show(sloppyDef(M.id,M.level,M.fx).build(kit));local(p.mouth,W);bus.emit('z:slopped',{a,id:M.id,level:M.level});if(!hasSound('z_burp'))play('slop_burp',{pos:W});else play('slop_splat',{pos:W,vol:1.6});
   burst({pos:W,n:26,colors:[GOO,0xd9ff6a,FX[M.fx].color],kind:'drop',size:.15,speed:8,dir:M.f,spread:.45,life:.8,gravity:13});burst({pos:W,n:8,colors:[0xb8ef6a,0xe8ffc4],kind:'puff',size:.4,size2:1.5,speed:5,dir:M.f,spread:.35,life:.8,drag:3})}}
 else if(M.st==='ready'){const late=M.left<4;if(!a?.down)M.left-=dt;const q=clamp(M.t/.35,0,1),e=1-(1-q)**3;open=late?.75+.3*Math.sin(t*14):1;press=clamp(M.left/NUM.TAKE,0,1);blink=Math.sin(t*(late?22:7))>0?1.4:.2;boil=.2;                          // the clock waits while its owner is on the floor
  const mg=M.gun;if(mg){local(W2.copy(p.mouth).add(W.set(0,-.35*(1-e)+.05*Math.sin(t*2.2)-(late?.05*Math.abs(Math.sin(t*14)):0),-.75*(1-e))),W);mg.position.copy(W);mg.rotation.set(0,M.root.rotation.y+H+.5*Math.sin(t*.9),.06*Math.sin(t*1.7));mg.scale.setScalar(mg.userData.k*lerp(.3,.95,e));hang(mg.children[0]);
   if((M.drip-=dt)<=0){M.drip=.16;burst({pos:W2.copy(W).add(P.set(rand(-.35,.35),-.12,rand(-.05,.05))),n:1,colors:[GOO,FX[M.fx].color],kind:'drop',size:.07,speed:.2,life:.6,gravity:9})}}
  if((M.snd-=dt)<=0){M.snd=late?.5:2.4;if(M.t>.8)play(late?'slop_hurry':'slop_drip',{pos:M.root.position})}
  if(a?.bot&&!a.isMe&&M.t>1.2&&standing(a))take(a);                                                                                       // helpers get theirs thrown over
  else if(M.left<=0)lose()}
 else if(on&&(M.hic-=dt)<=0){M.hic=rand(7,13);m.open=.55;m.fat=.5;play('slop_hiccup',{pos:M.root.position});local(p.mouth,W);burst({pos:W,n:3,colors:[0xb8ef6a],kind:'puff',size:.15,size2:.4,speed:1.5,dir:M.f,spread:.3,life:.7})}   // it is alive, and it digests
 m.on=damp(m.on,on,on?1.6:5,dt);m.boil=damp(m.boil,boil,5,dt);m.shake=damp(m.shake,shake,8,dt);m.open=damp(m.open,open,M.st==='idle'?7:11,dt);m.press=damp(m.press,press,5,dt);m.flash=damp(m.flash,0,5,dt);m.honk=damp(m.honk,0,4,dt);m.fat=m.fat*Math.exp(-5*dt);
 m.blink=m.on>.9?blink:Math.sin(t*37)>.2?1:.1;m.lamp=lamp;m.spin+=dt*(m.on*.4+(M.st==='cook'&&M.t>.3?11:0));m.pump+=dt*(m.on*1.6+m.shake*17);pose(p,m,t)}

// ---------------------------------------------------------------- its voice
const SOUNDS=[
 ['slop_toss',v=>v.noise({f:500,f2:1800,q:1.2,t:.28,g:.35,a:.05}).tone({type:'triangle',f:300,f2:760,t:.26,g:.12}),{vol:.8}],
 ['slop_crunch',v=>{v.thump(.9,110,.2);for(let i=0;i<5;i++)v.noise({f:900+i*240,q:3,t:.05,g:.5,delay:.05+i*.075}).tone({type:'square',f:120+i*17,f2:70,t:.05,g:.14,delay:.05+i*.075,lp:900});v.noise({type:'lowpass',f:700,f2:180,t:.4,g:.5,delay:.35})},{vol:1}],
 ['slop_gurgle',(v,k=0)=>{for(let i=0;i<3;i++){const f=rand(90,190)*(1+.7*k);v.tone({f,f2:f*rand(1.8,2.8),t:.11,g:.34,delay:i*.06+rand(.02),a:.012})}v.tone({type:'sawtooth',f:46+30*k,f2:52+36*k,t:.26,g:.12,lp:260}).noise({f:380+500*k,q:4,t:.16,g:.2}).thump(.3+.3*k,80,.09,.02)},{vol:.95,min:.08}],
 ['slop_burp',v=>v.thump(1,90,.3).tone({type:'sawtooth',f:96,f2:58,t:.85,g:.62,a:.03,fm:{f:27,d:26},lp:720,drive:.35}).tone({type:'square',f:148,f2:82,t:.6,g:.16,a:.04,fm:{f:33,d:30},lp:900}).noise({type:'lowpass',f:900,f2:220,q:1.4,t:.7,g:.4,a:.02}).noise({f:1500,f2:500,q:2,t:.18,g:.3,delay:.72})
  .tone({type:'sawtooth',f:370,f2:350,t:.16,g:.3,delay:1,lp:2400}).tone({type:'sawtooth',f:466,f2:440,t:.16,g:.24,delay:1,lp:2400}).tone({type:'sawtooth',f:370,f2:345,t:.34,g:.3,delay:1.22,lp:2400}).tone({type:'sawtooth',f:466,f2:436,t:.34,g:.24,delay:1.22,lp:2400}),{vol:1.1}],
 ['slop_take',v=>v.noise({f:1300,f2:320,q:2.4,t:.2,g:.5}).tone({f:190,f2:640,t:.16,g:.34,a:.01}).thump(.7,150,.12).tone({type:'triangle',f:523,t:.14,g:.24,delay:.12}).tone({type:'triangle',f:784,t:.3,g:.26,delay:.2}),{vol:1}],
 ['slop_gone',v=>v.tone({f:420,f2:90,t:.4,g:.4,a:.02}).noise({type:'lowpass',f:900,f2:150,t:.45,g:.4}).tone({type:'sawtooth',f:80,f2:52,t:.35,g:.4,delay:.45,fm:{f:24,d:18},lp:500}).thump(.6,90,.16,.4),{vol:1}],
 ['slop_hurry',v=>v.tone({type:'square',f:523,f2:500,t:.09,g:.18,lp:2200}).tone({f:240,f2:420,t:.1,g:.25,delay:.12}),{vol:.8}],['slop_drip',v=>v.tone({f:380,f2:900,t:.07,g:.24}).tone({f:300,f2:640,t:.06,g:.16,delay:.13}),{vol:.7}],
 ['slop_hiccup',v=>v.tone({f:150,f2:330,t:.09,g:.4,a:.008}).tone({type:'sawtooth',f:88,f2:60,t:.2,g:.2,delay:.11,fm:{f:25,d:15},lp:420}),{vol:.7}],['slop_wake',v=>v.tone({type:'sawtooth',f:38,f2:95,t:1.1,g:.3,a:.2,lp:500,fm:{f:13,d:7}}).noise({f:300,f2:900,q:3,t:.9,g:.2,a:.3}).tone({f:180,f2:420,t:.2,g:.3,delay:1}),{vol:.9}],
 ['slop_splat',v=>v.noise({f:1100,f2:260,q:1.8,t:.13,g:.5}).tone({f:260,f2:110,t:.1,g:.26}),{vol:.6,min:.09}],['slop_ice',v=>v.noise({type:'highpass',f:4200,t:.07,g:.3}).tone({type:'triangle',f:1700,f2:2500,t:.12,g:.2}).tone({type:'triangle',f:2300,t:.16,g:.14,delay:.03}),{vol:.6,min:.09}],
 ['slop_zap',v=>v.tone({type:'sawtooth',f:900,f2:180,t:.12,g:.24,fm:{f:90,d:300},lp:3500}).noise({f:3000,q:2,t:.08,g:.3}),{vol:.6,min:.09}]];
