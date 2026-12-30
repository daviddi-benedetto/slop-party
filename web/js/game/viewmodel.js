// Your own weapon on screen: a floating toy that kicks, sways, bobs, gets tossed to reload and swings. No hands.
// Everything is posed in camera space (metres, -Z forward) as if through a fixed gun lens, then the whole rig is shrunk toward the
// eye (which looks identical) so it stays inside the player's own body and never pokes through walls.
import * as THREE from 'three';import * as kit from '../kit.js';
import {bus,clamp,lerp,damp,rand,smooth,easeOut,easeIn,easeOutBack,wrapPi,Spring,TAU,DEG} from '../util.js';
import {G,eyePos} from './state.js';import {WEAPONS} from '../weapons/index.js';import {FRAME,holdOf,outline,fence,rest,narrow} from './hold.js';
const {C}=kit,V=THREE.Vector3,Q=THREE.Quaternion;
const LENS_HIP=60,LENS_ADS=48,REACH=.38;                       // gun lens (vertical degrees) and how far from the eye anything is really drawn
const SIZE={pistol:.55,smg:.75,rifle:1,sniper:1.15,shotgun:1.15,heavy:1.4,staff:1.1,melee:1,thrown:.45};
const seg=(t,a,b)=>clamp((t-a)/(b-a),0,1),bump=t=>Math.sin(Math.PI*clamp(t,0,1)),snap=t=>1-(1-t)**4;
const tan=d=>Math.tan(d*DEG/2);

// ---- swings: key poses in camera space. t = fraction of the swing, p = where the grip is, d = where the blade points, u = the blade's back (away from the motion)
const M4=new THREE.Matrix4(),O=new V();
const key=(t,p,d,u,e)=>({t,p:new V(...p),q:new Q().setFromRotationMatrix(M4.lookAt(O,new V(...d),new V(...u))),e});
const out=easeOut,inn=t=>t*t,lin=t=>t;
const SWING={
 slash:[{hit:[.13,.46],k:[key(.13,[.27,-.03,-.38],[.6,.76,-.1],[.7,-.1,.7],out),key(.25,[.13,-.13,-.46],[.18,.68,-.7],[.8,.45,.3],inn),key(.36,[-.1,-.19,-.45],[-.72,.2,-.66],[.55,.8,-.1],lin),key(.54,[-.26,-.24,-.38],[-.93,-.24,-.18],[.2,.8,-.6],out)]},
  {hit:[.13,.46],k:[key(.13,[-.22,-.06,-.38],[-.84,.54,-.12],[-.5,-.3,.7],out),key(.25,[-.06,-.15,-.46],[-.34,.56,-.74],[-.8,.5,.2],inn),key(.36,[.16,-.17,-.45],[.62,.2,-.74],[-.6,.8,-.1],lin),key(.54,[.31,-.19,-.38],[.95,.05,-.2],[-.1,.9,-.5],out)]},
  {hit:[.15,.46],k:[key(.15,[.08,.04,-.36],[.14,.98,.1],[0,.1,1],out),key(.27,[.05,-.08,-.46],[.04,.72,-.68],[0,.7,.7],inn),key(.38,[.02,-.2,-.44],[-.06,.02,-.98],[0,1,-.1],lin),key(.54,[0,-.29,-.38],[-.1,-.55,-.8],[0,.8,-.7],out)]}],
 slam:[{hit:[.24,.52],thud:.44,k:[key(.24,[.17,-.05,-.36],[.1,.98,.12],[0,.1,1],out),key(.35,[.1,-.09,-.4],[.02,.68,-.72],[0,.7,.7],inn),key(.44,[.06,-.19,-.36],[-.09,.03,-.99],[0,1,.05],lin),key(.62,[.06,-.18,-.35],[-.09,.07,-.99],[0,1,.1],out)]}],
 stab:[{hit:[.16,.4],k:[key(.16,[.21,-.13,-.24],[-.12,.1,-1],[.3,1,0],out),key(.32,[.07,-.09,-.62],[-.09,.11,-1],[-.2,1,0],inn),key(.48,[.07,-.09,-.6],[-.09,.1,-1],[-.35,1,0],out)]}]};
// The V knife: same idea, held closer, comes in from off screen and leaves off screen.
const KNIFE=[{hit:[.1,.44],k:[key(0,[.42,-.3,-.36],[.5,.6,-.3],[.7,0,.7],lin),key(.12,[.27,-.0,-.4],[.35,.85,-.25],[.8,-.1,.6],out),key(.24,[.08,-.045,-.42],[-.22,.55,-.75],[.8,.6,.1],inn),key(.36,[-.14,-.13,-.4],[-.8,.05,-.55],[.6,.8,0],lin),key(.52,[-.24,-.2,-.37],[-.9,-.25,-.3],[.3,.9,-.3],out),key(.8,[-.44,-.42,-.34],[-.7,-.5,-.4],[.3,.9,-.3],inn)]},
 {hit:[.1,.44],k:[key(0,[-.42,-.28,-.36],[-.6,.5,-.3],[-.6,0,.7],lin),key(.12,[-.23,-.03,-.4],[-.75,.6,-.25],[-.7,-.3,.6],out),key(.24,[-.02,-.07,-.42],[-.05,.5,-.85],[-.85,.5,.1],inn),key(.36,[.17,-.11,-.4],[.65,.2,-.7],[-.6,.8,0],lin),key(.52,[.26,-.15,-.37],[.9,.1,-.35],[-.3,.9,-.3],out),key(.8,[.46,-.4,-.34],[.7,-.4,-.4],[-.3,.9,-.3],inn)]}];
// V with a magic staff: the staff itself, its glowing end first. Over the top, or across from the left; both land at .3, where the rules land the blow.
const STAFF={set:[{hit:[.12,.42],k:[key(.13,[.24,-.12,-.42],[.36,.84,-.4],[.4,.1,.9],out),key(.22,[.14,-.1,-.42],[.1,.62,-.78],[.2,.75,.6],inn),key(.32,[.05,-.17,-.5],[-.14,.03,-.99],[0,1,.03],lin),key(.5,[.03,-.19,-.47],[-.2,-.06,-.98],[0,1,-.06],out)]},
 {hit:[.12,.44],k:[key(.13,[.02,-.2,-.42],[-.74,.4,-.54],[-.35,.6,.7],out),key(.22,[.07,-.14,-.42],[-.5,.28,-.82],[-.5,.8,.3],inn),key(.34,[.16,-.17,-.48],[.2,.08,-.98],[-.3,.95,0],lin),key(.52,[.24,-.19,-.44],[.55,0,-.83],[-.2,.97,0],out)]}]};
/** A blade that met something hard: the picture stops there, flies back to where it was raised, then sinks into the hand. c = where in the swing it met, u = now. */
function bounced(sw,u,c,a,b,p,q){const w=seg(u,c,1),up=sw.k[sw.k.length>4?1:0].t;swingPose(sw,lerp(c,Math.min(up,c),easeOut(seg(w,.07,.42))),a,b,p,q);const e=smooth(seg(w,.42,1));p.lerp(b.p,e);q.slerp(b.q,e)}
const GUARD={slash:key(0,[.2,-.235,-.46],[-.93,.27,-.2],[-.15,-.2,.9]),slam:key(0,[.2,-.235,-.47],[-.93,.2,-.15],[0,.5,.8]),stab:key(0,[.22,-.23,-.46],[-.92,.3,-.2],[0,.4,.8])};   // held across the chest, below the ring: you see over it
/** Pose at time u of a swing that starts at pose a and ends at pose b. */
function swingPose(sw,u,a,b,p,q){let p0=a.p,q0=a.q,t0=0;
 for(const k of sw.k){if(u<=k.t){const e=k.e(seg(u,t0,k.t||1e-4));p.lerpVectors(p0,k.p,e);q.slerpQuaternions(q0,k.q,e);return}p0=k.p;q0=k.q;t0=k.t}
 const e=smooth(seg(u,t0,1));p.lerpVectors(p0,b.p,e);q.slerpQuaternions(q0,b.q,e)}

// ---- the reload toss: crouch, snap up, barrel roll while it hangs, drop into the hand. The heavy catch itself is done by springs afterwards.
const T={x:0,y:0,z:0,rx:0,rz:0,roll:0,st:0};
function toss(u,time,S,big){const W=Math.min(.16/time,.2),N=W+Math.min(.22/time,.25),H=1-Math.min(.2/time,.22);   // wind-up, top reached, starts falling (fractions)
 const cr=.032*S+.012,h=(big?.185-.03*S:.09),turns=(S<.8&&big?2:1);
 T.y=u<W?-cr*out(u/W):u<N?lerp(-cr,h,snap(seg(u,W,N))):u<H?h+.022*bump(seg(u,N,H)):h*(1-easeIn(seg(u,H,1)));
 const air=smooth(seg(u,W,W+.08))*(1-smooth(seg(u,H,1))),wind=out(seg(u,0,W))*(1-smooth(seg(u,W,W+.06)));
 T.x=-.02*S*air;T.z=-(.05+.05*S)*air;T.rx=-.16*wind+.24*air;T.rz=.1*air;
 T.roll=.3*wind-TAU*turns*smooth(seg(u,W,H+(1-H)*.35));T.st=.1*easeIn(seg(u,H,1))+.08*bump(seg(u,W,N))-.05*wind}

// ---- the two toys that are not weapons files
function buildKnife(){const {mesh,extrude,rbox,cylZ,torus,ball,metal,plastic,matte,mat,group}=kit,g=new THREE.Group(),R=Math.PI/2;
 const blade=extrude([[0,-.026],[.115,-.028],[.158,-.012],[.182,.014],[.15,.03],[.118,.026],[.1,.033],[0,.033]],.012,.0055,4).rotateY(R),edge=extrude([[.006,-.034],[.112,-.036],[.158,-.019],[.184,.01],[.15,-.004],[.11,-.017],[.006,-.016]],.005,.003,2).rotateY(R);
 g.add(mesh(blade,metal(0xc3cede),0,0,-.045),mesh(edge,mat(0xf4f8ff,{rough:.18,metal:.7}),0,0,-.045));
 for(const s of[-1,1])g.add(mesh(rbox(.004,.009,.085,.002),metal(C.grey),s*.0115,.012,-.1));                 // fuller
 for(let i=0;i<4;i++)g.add(mesh(rbox(.016,.01,.007,.002),metal(C.grey),0,.037,-.058-i*.0125));                  // thumb serrations
 g.add(mesh(rbox(.034,.098,.02,.009),metal(C.gold),0,0,-.036),mesh(ball(.0125,14),metal(C.gold),0,.05,-.038),mesh(ball(.0125,14),metal(C.gold),0,-.05,-.038));
 const grip=cylZ(.0215,.0245,.105,20);grip.scale(.86,1.18,1);g.add(mesh(grip,plastic(C.red),0,0,.026));
 for(let i=0;i<4;i++){const t=torus(.0228+i*.0006,.0042,22);t.scale(.86,1.18,1);g.add(mesh(t,matte(C.charcoal),0,0,-.012+i*.024,.12))}
 g.add(mesh(cylZ(.027,.022,.02,20),metal(C.gold),0,0,.086),mesh(ball(.017,16),plastic(C.cream),0,0,.095));
 const o=kit.bake(g);o.userData.tip=new V(0,.01,-.225);o.userData.base=new V(0,0,-.05);return o}
function buildShield(team){const {mesh,lathe,torus,rbox,cyl,tube,extrude,star,plastic,matte,metal,mat}=kit,g=new THREE.Group(),R=Math.PI/2,r=.135;   // a round toy buckler seen from behind
 g.add(mesh(lathe([[0,.036],[.05,.033],[.1,.02],[r,0],[r,-.012],[.1,.008],[0,.02]],40),plastic(team),0,0,0,-R),mesh(cyl(r-.016,r-.016,.008,40),matte(0x4a2a17),0,0,.002,R),mesh(torus(r-.014,.0085,48),plastic(team),0,0,.006));   // face, dark backing, team ring
 for(let i=-2;i<=2;i++){const w=2*Math.sqrt((r-.02)**2-(i*.044)**2);g.add(mesh(rbox(.0415,w*.97,.013,.005),matte(i%2?C.wood:0xa9652f),i*.044,0,.006))}   // plank back
 g.add(mesh(torus(r,.0135,48),metal(C.gold)),mesh(torus(r-.001,.004,40),metal(C.amber),0,0,.013));
 for(let i=0;i<10;i++){const a=(i+.5)/10*TAU;g.add(mesh(cyl(.0062,.0075,.007,12),metal(C.cream),Math.cos(a)*r,Math.sin(a)*r,.0125,R))}
 g.add(mesh(rbox(.028,.2,.009,.004),matte(0x5c3218),-.052,0,.0165),mesh(rbox(.028,.2,.009,.004),matte(0x5c3218),.052,0,.0165));
 for(const x of[-.052,.052])for(const y of[-.082,.082])g.add(mesh(cyl(.009,.009,.008,14),metal(C.gold),x,y,.022,R));
 g.add(mesh(tube([[-.05,0,.02],[-.034,0,.045],[0,0,.052],[.034,0,.045],[.05,0,.02]],.0115,20),plastic(C.charcoal)));       // grab handle
 g.add(mesh(extrude(star(.055,.026),.006,.004),plastic(C.cream),0,0,-.036));return kit.bake(g)}

const all=[],vmOf=a=>all.find(v=>v.me===a);const _f={x:0,y:0,l:0,t:0},_fp=new V(),_fq=new Q(),_Z=new V(0,0,1);const _p=new V(),_q=new Q(),_v=new V(),_w=new V(),_e=new THREE.Euler(0,0,0,'YXZ'),_eye=new V(),_inv=new Q(),_w4=new Q();
// ---- one set of guns for the whole sofa: the first person who needs a gun gets it built, everybody else a twin with the same shapes and paint
const FIRST=new Map(),SCRATCH=new Set(['Texture','CanvasTexture','DataTexture']);
/** A copy of a built gun that moves on its own: shapes and still materials are shared; what its anim() touches (everything reachable from userData) is its own. */
export function twin(src){const M=new Map(),A=[],kept=[],own=m=>{if(M.has(m))return M.get(m);const c=m.clone();M.set(m,c);
   if(m.uniforms)for(const k in m.uniforms)c.uniforms[k]=deep(m.uniforms[k]);
   if(Object.hasOwn(m,'onBeforeCompile')){c.onBeforeCompile=(sh,r)=>{m.onBeforeCompile(sh,r);for(const k in sh.uniforms)if(M.has(sh.uniforms[k]))sh.uniforms[k]=M.get(sh.uniforms[k])};c.customProgramCacheKey=()=>m.customProgramCacheKey()}   // same program, own numbers
   return c},
  shape=g=>{if(M.has(g))return M.get(g);const c=g.clone();M.set(g,c);for(const k in g.attributes){M.set(g.attributes[k],c.attributes[k]);if(g.attributes[k].array)M.set(g.attributes[k].array,c.attributes[k].array)}c.setDrawRange(g.drawRange.start,g.drawRange.count);return c},
  deep=v=>{if(v===null||typeof v!=='object')return v;if(M.has(v))return M.get(v);let c;
   if(v.isObject3D){const u=v.userData;v.userData={};c=v.clone();v.userData=u;M.set(v,c);c.userData=deep(u);return c}
   if(v.isMaterial)return own(v);if(v.isBufferGeometry)return shape(v);if(v.isTexture||SCRATCH.has(v.constructor?.name))return v;
   if(ArrayBuffer.isView(v))c=v.slice();else if(Array.isArray(v)){M.set(v,c=[]);for(const x of v)c.push(deep(x))}
   else if(v instanceof Map){M.set(v,c=new Map());for(const[k,x]of v)c.set(deep(k),deep(x))}else if(v instanceof Set){M.set(v,c=new Set());for(const x of v)c.add(deep(x))}
   else if(typeof v.clone==='function')c=v.clone();else{M.set(v,c=Object.create(Object.getPrototypeOf(v)));for(const k in v)c[k]=deep(v[k])}
   M.set(v,c);return c};
 src.traverse(o=>{A.push(o);kept.push(o.userData);o.userData={}});const g=src.clone(true),B=[];g.traverse(o=>B.push(o));A.forEach((o,i)=>{o.userData=kept[i];M.set(o,B[i]);if(o.isInstancedMesh)for(const k of['instanceMatrix','instanceColor'])if(o[k]){M.set(o[k],B[i][k]);M.set(o[k].array,B[i][k].array)}});
 const live=new Set(),see=(v,d=0)=>{if(!v||typeof v!=='object'||d>4)return;if(v.isMesh){live.add(v);return}if(v.isBufferGeometry){shape(v);return}if(v.isObject3D||v.isMaterial||ArrayBuffer.isView(v))return;for(const x of Array.isArray(v)?v:v instanceof Map?v.values():Object.getPrototypeOf(v)===Object.prototype?Object.values(v):[])see(x,d+1)};
 for(const u of kept)see(u);for(const m of live){if(!M.has(m))continue;const c=M.get(m);for(const x of Array.isArray(m.material)?m.material:[m.material])own(x);if(!m.isInstancedMesh&&m.geometry.attributes.position.count<9000)c.geometry=shape(m.geometry)}   // parts the anim() holds by name may be repainted or bent
 A.forEach((o,i)=>{B[i].userData=deep(kept[i])});
 A.forEach((o,i)=>{if(!o.isMesh)return;const c=B[i];c.material=Array.isArray(o.material)?o.material.map(m=>M.get(m)||m):M.get(o.material)||o.material;if(M.has(o.geometry))c.geometry=M.get(o.geometry)});return g}

/** Every gun is built from its file exactly once and then lent out: to the first hand that wants it (used) and as twins to everybody else and to the circles on the floor (shrine.js). Building one takes 20 to 200 ms, a twin under 2, and the graphics card keeps one set of shapes.
 *  cast = which parts throw a shadow by nature; on screen none may. */
const CAST=new Map();
export function castGun(def){let r=CAST.get(def);if(r)return r;let g;try{g=def.build(kit)}catch(err){console.error('gun '+def.id,err);g=new THREE.Group()}try{def.anim?.(g,{t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0,shots:0},.016)}catch{}   // in its resting shape before it is measured
 const cast=[];g.traverse(o=>{if(o.isMesh)cast.push(o.castShadow)});CAST.set(def,r={g,cast,used:false});return r}
/** A copy for somewhere in the world, with its shadows. */
export function worldGun(def){const r=castGun(def),g=twin(r.g);let i=0;g.traverse(o=>{if(o.isMesh){o.castShadow=r.cast[i++];o.frustumCulled=true}});g.visible=true;return g}
/** The knife and the shields: carved once, then copied. */
const CARVED=new Map(),shared=(id,make)=>{const f=CARVED.get(id);if(f)return twin(f);const o=make();CARVED.set(id,o);return o};

export class ViewModel{
 constructor(seat=G.seats[0]){all.push(this);this.seat=seat;                        // whose hands these are
  this.root=new THREE.Group();this.root.name='viewmodel';this.root.visible=false;this.cam=null;
  this.pose=new THREE.Group();this.inner=new THREE.Group();this.pose.add(this.inner);this.root.add(this.pose);
  this.guns=new Map();this.gun=null;this.def=null;this.old=null;this.swapT=9;this.riseTime=.2;this.t=rand(100);
  this.knife=this.dress(shared('knife',buildKnife));this.knife.visible=false;this.root.add(this.knife);this.shields=new Map();this.shieldUp=0;
  const S=(k,c)=>new Spring(k,c);
  this.kz=S(300,19);this.ky=S(260,17);this.krx=S(260,17);this.kry=S(260,16);this.krz=S(240,15);                    // recoil
  this.sy=S(150,17);this.sp=S(150,17);this.ix=S(120,14);this.iy=S(130,14);this.iz=S(130,15);this.ir=S(110,13);      // mouse sway, body inertia
  this.dy=S(190,14);this.dr=S(170,13);this.dz=S(170,14);this.sq=S(420,17);this.sb=S(220,14);                       // dips and thunks, squash, shield jolt
  this.springs=[this.kz,this.ky,this.krx,this.kry,this.krz,this.sy,this.sp,this.ix,this.iy,this.iz,this.ir,this.dy,this.dr,this.dz,this.sq,this.sb];
  this.sprint=this.slide=this.wall=this.air=this.tuck=this.crouch=this.bobA=0;this.phase=0;this.fire=0;this.swing=null;this.combo=0;this.kcombo=0;this.reT=1;this.reU=-1;this.tossed={x:0,y:0,z:0,rx:0,rz:0,roll:0,st:0};
  this.loose=0;this.throwT=9;this.throwD=.25;this.idle=0;this.fidget=-1;this.fidgetKind=0;this.nextFidget=5;this.lastShot=-1;this.yaw=0;this.pitch=0;this.ratio=1;this.shrink=1;
  this.s={t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0};this.mz=new V(0,-.1,-.8);this.mz2=new V(0,-.1,-.8);this.ej=new V(.2,-.1,-.45);this.camOff=new V();this.stamp=-1;this.A={p:new V(),q:new Q()};this.B={p:new V(),q:new Q()};this.from={p:new V(),q:new Q()};this.last={p:new V(),q:new Q()};
  this.makeSwoosh();this.listen();this.warm()}
 get me(){return this.seat.actor}
 /** Nothing on screen casts shadows (the shadow map is far too coarse for it) and nothing is culled. */
 dress(o){o.traverse(m=>{if(m.isMesh){m.castShadow=false;m.frustumCulled=false}});return o}
 get(def){let e=this.guns.get(def);if(e)return e;let f=FIRST.get(def),g;const r=castGun(def);
  if(r.used)try{g=twin(r.g)}catch(err){console.error('viewmodel twin '+def.id,err)}
  g||=r.g;r.used=true;
  this.dress(g);
  if(!f){const b=new THREE.Box3().setFromObject(g);if(b.isEmpty())b.set(new V(-.03,-.05,-.3),new V(.03,.06,.1));const u=g.userData,h=holdOf(def),
   muzzle=u.muzzle?.clone()||new V(0,(b.min.y+b.max.y)/2,b.min.z),sight=u.sight?.clone()||new V(0,b.max.y+.012,0),S=SIZE[def.cls]||1;
   f={g,muzzle,muzzle2:u.muzzle2?.clone()||null,sight,S,eject:new V(b.max.x*.8,muzzle.y+.01,Math.min(-.03,muzzle.z*.3)),axis:new V((b.min.x+b.max.x)/2,lerp(muzzle.y,(b.min.y+b.max.y)/2,.45),(b.min.z+b.max.z)/2),len:Math.max(.3,-b.min.z),back:Math.max(0,b.max.z),   // axis = what it rolls about
    h,P:outline(g),pair:!!u.muzzle2,hq:new Q().setFromEuler(new THREE.Euler(...h.rot)),ads:new V(-sight.x,-sight.y,-(def.adsDist||.32)-sight.z),
    zoomAim:def.aim?def.aim==='zoom':def.cls==='staff',style:def.melee?.style||'slash',melee:def.cls==='melee'||!!def.melee,kick:def.kick??1,tip:new V(0,muzzle.y,b.min.z),base:new V(0,muzzle.y,lerp(0,b.min.z,def.melee?.style==='slash'?.3:.72))};FIRST.set(def,f)}
  e={...f,g,asp:0,at:{p:new V(),k:1},low:new V()};g.visible=false;this.inner.add(g);this.guns.set(def,e);return e}
 /** Where this gun rests in a view this wide, and where it goes when aimed without sights: to the middle, below the ring. */
 settle(e,asp){if(e.asp===asp)return;e.asp=asp;rest(e.h,e.P,e.hq,asp,e.at,e.pair);const p=e.low.set(-e.axis.x*e.at.k,e.at.p.y,e.at.p.z);_q.identity();for(let i=0;i<4;i++){fence(e.P,p,_q,e.at.k,asp,-9,FRAME.top+.03,_f);p.y-=_f.y}}
 /** Build guns behind the loading screen and let them be drawn once there, so no swap ever stutters. */
 warm(){const t0=performance.now(),want=[...(this.me?.slots||[]).map(i=>WEAPONS[i]),this.me?.weapon?.def,...Object.values(WEAPONS)];   // seat 0 sews them all, the others get twins, which takes a blink
  for(const d of want){if(!d)continue;if(!this.guns.has(d)){const twin=FIRST.has(d);this.get(d).g.visible=!twin}if(performance.now()-t0>1600)break}
  if(this.me)this.shieldFor(this.me.team).visible=true;this.attach();this.root.visible=true;this.warming=true}   // the shield too: carving it when it is first raised took 25 ms
 attach(){const c=this.seat.camera;if(!c||this.cam===c)return;this.cam=c;c.add(this.root);if(!c.parent)G.scene?.add(c)}
 makeSwoosh(){const n=this.N=18,g=new THREE.BufferGeometry(),ix=[];this.sPos=new Float32Array(n*6);this.sCol=new Float32Array(n*8);
  for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);g.setAttribute('position',new THREE.BufferAttribute(this.sPos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(this.sCol,4).setUsage(THREE.DynamicDrawUsage));
  this.swoosh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false}));this.swoosh.frustumCulled=false;this.swoosh.visible=false;this.swoosh.renderOrder=3;this.root.add(this.swoosh);this.sc=new THREE.Color()}
 listen(){const me=f=>e=>{if(e&&e.a&&e.a===this.me)f(e)},on=(n,f)=>bus.on(n,me(f));
  on('shot',e=>this.shoot(e));
  on('swing',e=>this.strike(e));
  on('reload',e=>{this.reT=e.time||e.a.weapon?.def?.reload||1.2;this.calm()});
  on('dry',()=>{this.krx.kick(-1.6);this.dy.kick(-.25);this.krz.kick(rand(-1,1))});
  on('early',()=>{this.krx.kick(-.8);this.dy.kick(-.15);this.sq.kick(-.5)});                                           // too soon: the trigger is felt, half of the empty click
  on('nodash',e=>{const x=this.local(e.a).x,s=Math.abs(x)>1?Math.sign(x):rand(-1,1)<0?-1:1;this.ix.kick(s*.22);this.ir.kick(s*1.6);this.dy.kick(-.22)});   // the body leans in, the legs do not come along
  on('wade',e=>{if(e.on){this.dy.kick(-.55);this.dr.kick(-1)}});
  on('impact',e=>{if(e.melee)this.clash(.75)});                                                                         // steel on stone
  on('land',e=>{const v=clamp(e.speed||4,0,22);this.dy.kick(-.17*v-.12);this.dr.kick(-.5*v);this.krz.kick(rand(-.12,.12)*v);if(v>9)this.sq.kick(-.1*v)});
  on('jump',e=>{const n=e.n||1;this.dy.kick(-.55);this.dr.kick(n>1?3.4:1.8);this.krz.kick(n>1?(n%2?-4.5:4.5):.8)});
  on('walljump',e=>{const s=e.a.wall?.side||1;this.ix.kick(s*.9);this.ir.kick(s*6);this.dy.kick(-.5)});
  on('dash',e=>{const l=this.local(e.a);const n=Math.hypot(l.x,l.z)||1;this.ix.kick(-l.x/n*1.5);this.ir.kick(-l.x/n*7);this.iz.kick(-l.z/n*1.7);this.dr.kick(l.z<0?-2.5:2);this.sq.kick(1.2)});
  on('slam',()=>{this.dy.kick(-2.4);this.dr.kick(-7);this.sq.kick(-2)});on('pad',()=>{this.dy.kick(-1.7);this.dr.kick(4);this.sq.kick(-1.2)});
  on('slide',e=>{if(e.on){this.dy.kick(-.7);this.ir.kick(2.5)}});
  on('step',()=>{const d=wrapPi(2*(Math.PI/2-this.phase))/2;this.phase+=d*.5});                                        // lowest point of the bob falls on the footstep
  on('spawn',()=>{this.ended=this.landed=false;this.goo=null;for(const s of this.springs)s.set(0);this.swing=null;this.reU=-1;this.swapT=.075;this.old=null;this.yaw=this.me.yaw;this.pitch=this.me.pitch});
  bus.on('hit',e=>{if(e.v&&e.v===this.me){const f=clamp((e.dmg||10)/40,.25,1.4),l=e.dir?this.local(this.me,e.dir):_v.set(0,0,1);this.ix.kick(clamp(l.x,-1,1)*f);this.dy.kick(-.6*f);this.krz.kick(rand(-5,5)*f);this.krx.kick(3*f)}
   else if(e.a&&e.a===this.me&&e.melee){if(this.swing)this.swing.met=1;this.sq.kick(-1.6);this.krz.kick(rand(-3,3));this.kz.kick(1.1);if(e.killed)this.kz.kick(.6)}});                    // the blade bites
  bus.on('block',e=>{if(e.a===this.me){this.sb.kick(2.6);this.dy.kick(-.4);this.kz.kick(.7);if(e.melee)this.krz.kick(rand(3,5))}
   else if(e.by&&e.by===this.me&&(e.melee??(this.swing&&this.me.melee?.t>=.25&&e.a.pos.distanceTo(this.me.pos)<4.5)))this.clash(1)});   // your blade on somebody's shield
  bus.on('stuck',e=>{if(e.v&&e.v===this.me){this.goo={t:0,d:Math.max(.2,e.fuse||1),b:0};this.dy.kick(-1.3);this.krz.kick(rand(-1,1)<0?-5:5);this.sq.kick(-1.5)}});
  bus.on('explode',()=>{if(this.goo&&this.goo.t>this.goo.d-.12)this.goo=null});
  bus.on('frozen',e=>{if(e.v&&e.v===this.me){for(const s of this.springs)s.v*=.2;this.dy.kick(-.6);this.sq.kick(1.6);this.krz.kick(-2.5)}});       // the hand goes stiff
  bus.on('bump',e=>{if(!e.pos||e.a!==this.me&&e.v!==this.me)return;const k=clamp((e.speed||10)/18,.4,1.2)*(e.kind==='run'?.5:1),me=e.a===this.me;this.iz.kick((me?1.5:.8)*k);this.dy.kick(-.7*k);this.krz.kick(rand(-4,4)*k);this.sq.kick(-1.3*k)});
  bus.on('levelready',()=>{this.ended=false;this.warm()});for(const n of['menu','matchend'])bus.on(n,()=>{this.ended=true;this.root.visible=false})}
 local(a,v=a.vel){const s=Math.sin(a.yaw),c=Math.cos(a.yaw);return _v.set(v.x*c-v.z*s,v.y,v.x*s+v.z*c)}                    // world -> right, up, back
 calm(){this.idle=0;this.fidget=-1}
 shoot(e){this.calm();const d=e.def||this.def,g=this.gun;if(!g||this.lastShot===G.time)return;this.lastShot=G.time;this.fire=1;if(d?.cls==='melee')return;
  this.sprint=0;                                                                                                       // out of a run the barrel is where you look in the same picture as the flash
  if(this.swapT<9&&this.swapT<.075)this.swapT=.075;                                                                    // never fire a gun that is still hidden
  if(d?.cls==='thrown'){this.throwT=0;this.throwD=clamp(60/(d.rpm||200)*.92,.16,.34);return}
  const K=g.kick,ads=this.me.ads||0,gap=60/(d?.rpm||400),share=clamp(gap/.13,.38,1),back=(.022+.034*K)*share*lerp(1,.62,ads)*clamp(.45+.55*g.S,.7,1),up=(6.5+8*K)*DEG*share*lerp(1,.3,ads);
  const w=lerp(400,150,clamp(K/3,0,1));for(const s of[this.kz,this.ky,this.krx]){s.k=w;s.c=2*.5*Math.sqrt(w)}         // big guns come home slower; all of them overshoot
  if(d?.cls==='staff'){this.kz.kick(-back*14);this.krx.x-=up*.7;this.krx.kick(-up*11);this.ky.kick(.3*K);this.krz.kick(rand(-2,2));this.sq.kick(1.5);return}   // staffs are thrust at the target
  this.kz.x+=back*.7;this.kz.kick(back*10);this.ky.kick(lerp(back*3,0,ads));this.krx.x+=up*.6;this.krx.kick(up*13);
  this.kry.kick(rand(-1,1)*up*7);this.krz.kick((rand(-1,1)*up*12+(K>1.6?up*6:0)));this.sq.kick(-(.7+.55*K)*share);
  this.kz.x=Math.min(this.kz.x,.17);this.krx.x=Math.min(this.krx.x,.75)}
 strike(e){if(this.swing&&!this.swing.knife&&this.swing.t<this.swing.d*.85&&e.a.melee?.t>.05)return;this.calm();   // a held trigger never restarts a swing that is still on its way
  const d=e.def,w=this.def,own=this.gun?.melee&&(d===w||!d||d.id===w?.id),sp=e.a.stats?.meleeSpeed||1;
  if(own){const set=SWING[this.gun.style]||SWING.slash,sw=set[this.combo++%set.length];this.from.p.copy(this.last.p);this.from.q.copy(this.last.q);
   this.swing={sw,t:0,d:clamp(e.a.melee?.dur||e.time||(w.melee?.time||.5)/sp,.2,1.4),knife:false,thud:sw.thud||0};this.fire=1}
  else if(!own&&w?.cls==='staff'&&this.swapT>=.075){const sw=STAFF.set[this.kcombo++%STAFF.set.length];this.from.p.copy(this.last.p);this.from.q.copy(this.last.q);this.swing={sw,t:0,d:clamp(e.a.melee?.dur||e.time||.5/sp,.28,.7),knife:false};this.fire=1}   // no pocket knife for a wizard
  else this.swing={sw:KNIFE[this.kcombo++%KNIFE.length],t:0,d:clamp(e.a.melee?.dur||e.time||.5/sp,.28,.7),knife:true}}
 /** The swing met a shield (n 1) or a wall (.75): it ends there and comes back at you. */
 clash(n){const sw=this.swing;if(sw&&(sw.met||sw.stop!=null))return;if(sw){sw.met=1;sw.stop=clamp(this.me.melee?.t>=0?this.me.melee.t:sw.t/sw.d,.02,.6);sw.thud=0}
  this.kz.kick(2.2*n);this.krx.kick(3.5*n);this.krz.kick((this.combo+this.kcombo&1?1:-1)*rand(4,6)*n);this.dy.kick(.5*n);this.sq.kick(-2.6*n)}
 /** The heavy catch: a dip with overshoot, muzzle drop, squash. */
 thunk(w){this.dy.kick(-2.1*w);this.dr.kick(-7*w);this.krz.kick(2.6*w);this.sq.kick(-3.6*w);this.kz.kick(.6*w)}

 update(dt){const a=this.me,c=this.seat.camera;this.attach();if(!a||!c)return;
  if(this.warming){this.warming=false;for(const e of this.guns.values())e.g.visible=false;if(this.shieldNow)this.shieldNow.visible=false;if(this.gun)this.gun.g.visible=true}
  const show=a.alive&&!this.ended&&!this.seat.rig?.third&&G.phase!=='menu'&&eyePos(a,_eye).distanceToSquared(c.position)<.8;   // not while the camera is outside your head
  const wp=a.weapon||{};this.root.visible=show&&!(a.ads>.8&&wp.def?.aim==='scope');if(!show){this.yaw=a.yaw;this.pitch=a.pitch;return}
  dt=Math.min(dt,.05);this.t+=dt;const t=this.t,def=wp.def;
  // --- which toy is up: the old one drops out, the new one swings in, all in under .3 s
  if(def&&def!==this.def){const n=this.get(def);if(this.old)this.old.g.visible=false;this.old=this.gun;this.def=def;this.gun=n;this.swapT=this.old?0:.075;this.riseTime=clamp((def.equip||.25)-.06,.16,.215);
   this.reU=-1;this.throwT=9;this.swing=null;this.fire=0;this.landed=false;for(const k in this.tossed)this.tossed[k]=0;this.calm()}
  const g0=this.gun;if(!g0){this.pose.visible=false;return}this.pose.visible=true;
  let dropping=false;if(this.swapT<9){this.swapT+=dt;dropping=this.old&&this.swapT<.075;if(!dropping&&this.old){this.old.g.visible=false;this.old=null}}
  const e=dropping?this.old:g0,K0=e.at.k;if(!dropping&&this.old)this.old.g.visible=false;if(dropping)g0.g.visible=false;e.g.visible=true;
  const ads=smooth(a.ads||0),gunAds=e.melee||e.zoomAim?0:ads,calmer=Math.max(gunAds,ads*.7),free=1-gunAds*.93,S=e.S;

  // --- body: speed, footsteps, sprint, slide, wall, air
  const l=this.local(a),sp=Math.hypot(l.x,l.z),slideOn=!!a.slide?.on,wallOn=!!a.wall?.on,busy=wp.fireT>.01||this.fire>0||a.intent?.fireHeld||wp.reload>=0||this.swing||ads>.05;
  this.sprint=damp(this.sprint,a.sprint&&!busy&&!slideOn&&!wallOn&&sp>6&&a.onGround?1:a.sprint&&!busy&&!slideOn&&!wallOn&&sp>6?.35:0,busy?30:11,dt);
  this.slide=damp(this.slide,slideOn?1:0,12,dt);this.wall=damp(this.wall,wallOn?(a.wall.side||1):0,11,dt);this.air=damp(this.air,a.onGround||wallOn?0:1,8,dt);this.crouch=damp(this.crouch,a.crouch&&!slideOn?1:0,12,dt);
  const moving=(a.onGround||wallOn)&&!slideOn?clamp(sp/10,0,1.35):0;this.bobA=damp(this.bobA,moving,9,dt);this.phase=(this.phase+dt*Math.PI*sp/(sp>11?3.1:2.7)*(moving>0?1:0))%(TAU*8);
  const st=this;st.ix.target=clamp(-l.x*.0026,-.04,.04);st.ir.target=clamp(-l.x*.0105,-.15,.15);st.iz.target=clamp(-l.z*.0016,-.018,.03);st.iy.target=clamp(-l.y*.0042,-.045,.05);
  // --- mouse: the gun trails behind the view, then swings past it
  const k=dt>1e-4?1/dt:0,ry=clamp(wrapPi(a.yaw-this.yaw-(this.seat.rig?.kickX||0))*k,-14,14),rp=clamp((a.pitch-this.pitch-(this.seat.rig?.kickY||0))*k,-10,10);this.yaw=a.yaw;this.pitch=a.pitch;this.sy.target=clamp(-ry*.02,-.16,.16);this.sp.target=clamp(-rp*.018,-.12,.12);
  if(dt>0)for(const s of this.springs)s.update(dt);
  if(sp>.6||busy||Math.abs(ry)>.25||Math.abs(rp)>.25||!a.onGround||this.swapT<.4||a.shield?.on)this.calm();else this.idle+=dt;

  // --- accumulate the offset pose
  let x=0,y=0,z=0,rx=0,rY=0,rz=0,roll=0,str=this.sq.x*.22;
  const br=lerp(1,.16,calmer);x+=(Math.sin(t*.83)*.0032+Math.sin(t*1.9+1)*.0011)*br;y+=(Math.sin(t*1.55)*.0046+Math.sin(t*.71+2)*.002)*br;rx+=Math.sin(t*1.55-.7)*.011*br;rY+=Math.sin(t*.67+.5)*.012*br;rz+=(Math.sin(t*.93+1.4)*.017+Math.sin(t*2.3)*.003)*br;   // breathing
  const ph=this.phase,b=this.bobA*lerp(1,.1,calmer),run=1+this.sprint*.75;x+=Math.sin(ph)*.0135*b*run;y+=(Math.cos(2*ph)*.0092-.004)*b*run;z+=Math.cos(2*ph+.6)*.005*b;rz+=-Math.sin(ph)*.032*b*run;rx+=Math.cos(2*ph+.9)*.015*b*run;rY+=Math.sin(ph-.35)*.02*b*run;   // footsteps, a figure of eight
  x+=(this.ix.x-this.sy.x*.16)*free;y+=(this.iy.x+this.dy.x*.9+this.sp.x*.12)*free;z+=(this.iz.x+this.dz.x)*free;rY+=this.sy.x*lerp(1,.12,gunAds);rx+=this.sp.x*lerp(1,.12,gunAds)+this.dr.x*lerp(.62,.1,gunAds);rz+=this.ir.x*lerp(1,.3,gunAds)+this.sy.x*.5*free;
  const q=this.sprint*free;x+=-.03*q;y+=-.022*q;z+=.03*q;rY+=(e.pair?.06:.5)*q;rx+=(e.pair?-.25:.13)*q;rz+=(e.pair?0:.2)*q;
  const sl=this.slide*free;x+=-.035*sl;y+=.018*sl;rz+=(e.pair?.12:.5)*sl;rY+=.07*sl;rx+=.05*sl;if(slideOn){x+=Math.sin(t*47)*.0012*sl;y+=Math.sin(t*61)*.0015*sl}
  const wl=this.wall*free;x+=-.035*wl;y+=.014*Math.abs(wl);rz+=.32*wl;rY+=.06*wl;
  y+=.01*this.air*free;rx+=.045*this.air*free;x-=.012*this.crouch*free;y+=.008*this.crouch*free;rz+=.075*this.crouch*free;
  z+=this.kz.x;y+=this.ky.x*free*.6;rx+=this.krx.x;rY+=this.kry.x*lerp(1,.35,gunAds);rz+=this.krz.x*lerp(.5,.18,gunAds);
  if(this.goo){const o=this.goo;o.t+=dt;if(o.t>o.d+.5)this.goo=null;else{const n=clamp(o.t/o.d,0,1);o.b-=dt;if(o.b<=0){o.b=lerp(.3,.07,n);this.krz.kick(rand(1.2,2.4)*(rand(-1,1)<0?-1:1)*(.6+n));this.dy.kick(-.22*(.5+n))}x+=Math.sin(t*83)*.003*n;y+=Math.sin(t*97+1)*.003*n}}   // goo on you: the hand shakes, faster and faster, as long as the fuse burns
  if(def.spinup||wp.spin>.02){const v=(wp.spin||0)*(def.spinup?1:.35)*lerp(1,.4,gunAds);x+=Math.sin(t*173)*.0011*v*free;y+=Math.sin(t*211+1)*.0013*v*free;rz+=Math.sin(t*157)*.006*v;z+=.008*v}   // motors shake the gun

  const low=e.zoomAim&&!e.melee&&e.h.ads!=='side';if(e.zoomAim&&!e.melee&&!low){const tall=def.cls==='staff'?1:0;y-=(.012+.02*tall)*ads;x+=(.01+.02*tall)*ads;rz-=(.05+.05*tall)*ads}                                                // no sights: the view zooms, the gun only makes room for the ring

  if(a.jet){x+=Math.sin(t*121)*.0016*free;y+=(Math.sin(t*97)*.002+.012)*free;rx+=.05*free}if(a.slam)this.dr.kick(-26*dt);

  x*=1-gunAds;y*=1-gunAds;                                                                                             // aiming: the sight sits dead centre whatever the body does

  // --- changing weapon
  if(dropping){const u=inn(this.swapT/.075);y-=.34*u;rx-=.75*u;rz-=.3*u;x+=.05*u}
  else if(this.swapT<9){const u=seg(this.swapT,.075,.075+this.riseTime),o=easeOutBack(u);y-=.36*(1-o);rx+=-.95*(1-o);x+=.06*(1-o);z+=.05*(1-u);if(!e.melee)roll+=(S<.8?-TAU:-1.5)*(1-out(u));else rz-=1.1*(1-o);
   if(u>=1){this.swapT=9;if(!this.landed){this.landed=true;this.dy.kick(-.42*S);this.dr.kick(1.3);this.sq.kick(-1.2*S)}}}

  // --- the reload toss, timed by the real reload so the catch and the full magazine are the same moment
  const R=this.tossed,re=wp.reload??-1;
  if(re>=0&&!dropping){const two=this.reT>1.75,cut=.4,first=two&&re<cut,u=first?re/cut:two?(re-cut)/(1-cut):re;if(two&&this.reU>=0&&this.reU<cut&&re>=cut)this.thunk(.5*S);
   toss(u,this.reT*(first?cut:two?1-cut:1),S,!first);for(const i in R)R[i]=T[i];this.reU=re}
  else{if(this.reU>.88)this.thunk(clamp(.55+.45*S,.7,1.15));this.reU=-1;R.roll=Math.abs(wrapPi(R.roll))<.6?wrapPi(R.roll):0;for(const i in R)R[i]=damp(R[i],0,24,dt)}
  x+=R.x*K0;y+=R.y*(R.y>0?.6*K0:1);z+=R.z;rx+=R.rx;rz+=R.rz;str+=R.st;if(e.pair){rx+=R.roll;z-=.11*Math.sin(Math.PI*clamp(-R.roll/TAU%1,0,1))}else roll+=R.roll;   // a pair twirls round its trigger fingers, one left and one right of the ring; rolled as one it was a propeller across it

  // --- thrown weapons: flick it away, the next one comes up from below
  if(this.throwT<9){this.throwT+=dt;const u=this.throwT/this.throwD;if(u>=1)this.throwT=9;else if(u<.34){const f=out(u/.34);z-=.2*f;y+=.05*bump(f)-.03*f;rx-=.9*f;x-=.06*f;str+=.2*f}else{const f=1-easeOutBack(seg(u,.34,1));y-=.3*f;rx-=.7*f;rz-=.5*f}}

  // --- standing still: it gets bored and plays with itself
  if(this.fidget>=0){this.fidget+=dt/(this.fidgetKind===1?1.9:.85);const u=this.fidget;if(u>=1){this.fidget=-1;if(this.fidgetKind===0)this.thunk(.4*S)}
   else if(this.fidgetKind===0&&!e.melee){toss(u,.85,S,false);x+=T.x;y+=T.y*.75;z+=T.z;rx+=T.rx;rz+=T.rz;str+=T.st;if(e.pair)rx+=T.roll;else roll+=T.roll}
   else{const w=smooth(seg(u,0,.22))*(1-smooth(seg(u,.78,1))),w2=Math.sin(seg(u,.2,.8)*TAU);x-=.05*w;y+=.045*w;rY+=.55*w+.12*w2*w;rz+=.42*w-.3*w2*w;rx+=.12*w}}                 // hold it up and admire it
  else if(this.idle>this.nextFidget&&ads<.05){this.fidget=0;this.fidgetKind=1-this.fidgetKind;this.nextFidget=rand(6,11);this.idle=0}

  // --- knife out or shield up: the gun gets out of the way
  const sw=this.swing,kn=sw?.knife;this.tuck=damp(this.tuck,kn&&sw.t/sw.d<.62?1:0,kn?26:13,dt);const tk=this.tuck;x+=.1*tk;y-=.26*tk;rx-=.5*tk;rz-=.35*tk;
  const sh=this.shieldUp=damp(this.shieldUp,a.shield?.on?1:0,a.shield?.on?22:12,dt);if(!e.melee){x+=.035*sh*free;y-=.03*sh*free;rY+=.1*sh*free;rz-=.16*sh*free}

  // --- base pose: hip, sight on the exact centre of the screen, guard, or a swing
  const asp=c.aspect||1.6,nx=clamp(asp/1.45,.42,1),B=this.B,P=this.A;this.settle(e,asp);let K=e.at.k;B.p.copy(e.at.p);B.q.copy(e.hq);if(low){B.p.lerp(e.low,ads);B.q.slerp(_q.identity(),ads)}
  if(e.melee){const gd=GUARD[e.style]||GUARD.slash;if(ads>0){B.p.lerp(gd.p,ads);B.q.slerp(gd.q,ads)}}else{B.p.lerp(_w.copy(e.ads).multiplyScalar(K),gunAds);B.q.slerp(_q.identity(),gunAds)}
  P.p.copy(B.p);P.q.copy(B.q);let swU=-1;
  if(sw){sw.t+=dt;if(a.melee?.t>=0&&a.melee.dur>0){sw.d=a.melee.dur;sw.t=Math.min(a.melee.t*sw.d,sw.d*.999)}   // the picture and the hit are the same moment
   swU=sw.t/sw.d;if(!kn){if(swU<1){K=lerp(K,Math.max(K,(e.melee?.85:.56)*narrow(asp)),smooth(clamp(swU*6,0,1))*(1-smooth(seg(swU,.6,1))));if(sw.stop!=null)bounced(sw.sw,swU,sw.stop,this.from,B,P.p,P.q);else swingPose(sw.sw,swU,this.from,B,P.p,P.q);const h=sw.sw.hit,f=bump(seg(swU,h[0],h[1]));str+=.1*f;const m=lerp(1-.8*bump(swU),1,sw.stop!=null?seg(swU,sw.stop,sw.stop+.05):0);x*=m;y*=m;rx*=m;rY*=m;rz*=m;
     if(!sw.met&&swU>=h[1]){sw.met=2;const s=sw.sw.k,D=_v.copy(s[s.length-1].p).sub(s[0].p);this.ix.kick(D.x*1.1);this.ir.kick(-D.x*4);this.dy.kick(D.y*2)}   // nothing there: its own weight pulls your arm along
     if(sw.thud&&swU>=sw.thud){sw.thud=0;this.dy.kick(.9);this.dr.kick(3.5);this.krz.kick(rand(-3,3));this.sq.kick(-2.4)}}}
   if(swU>=1){this.swing=null;swU=-1}}
  this.last.p.copy(P.p);this.last.q.copy(P.q);

  // --- compose: offsets turn the gun about its grip, or about its sight when aiming so the sight never leaves the centre
  const pv=_v.copy(e.sight).multiplyScalar(gunAds*K);_q.setFromEuler(_e.set(rx,rY,rz)).multiply(P.q);
  _p.copy(pv).applyQuaternion(P.q).add(P.p);_p.x+=x;_p.y+=y;_p.z=Math.min(_p.z+z,-.12);_p.sub(_w.copy(pv).applyQuaternion(_q));
  str=clamp(str,-.2,.25);const I=this.inner,wd=1-str*.45,cr=Math.cos(roll),sr=Math.sin(roll),A=e.axis;I.scale.set(wd,wd,1+str);I.rotation.set(0,0,roll);I.position.set(A.x-(cr*A.x-sr*A.y)*wd,A.y-(sr*A.x+cr*A.y)*wd,0);
  // the fence: whatever the springs, the sprint and the toss do, the gun is led back into its corner; only a reload may look over it for a moment
  const swinging=swU>=0&&!kn;this.loose=damp(this.loose,re>=0||this.fidget>=0?1:0,re>=0?16:9,dt);const hold=swinging||e.melee&&ads>0?0:.8*(1-Math.min(1,gunAds*2.5));
  if(hold>0){_fq.copy(_q).multiply(_w4.setFromAxisAngle(_Z,roll));_fp.copy(I.position).multiplyScalar(K).applyQuaternion(_q).add(_p);
   fence(e.P,_fp,_fq,K,asp,e.pair?-9:lerp(FRAME.left-.05*this.loose,0,low?ads:0),FRAME.top-.07*this.loose,_f);_p.x+=_f.x*hold;_p.y-=_f.y*hold}
  this.pose.position.copy(_p);this.pose.quaternion.copy(_q);this.pose.scale.setScalar(K);

  // --- the toy's own moving parts
  this.fire=Math.max(0,this.fire-dt/.15);const s=this.s,mag=a.stats?.mag||def.mag||1;s.t=t;s.fire=dropping?0:this.fire;s.spin=wp.spin||0;s.reload=re;s.shots=wp.shots||0;s.ammo=clamp((wp.ammo??mag)/mag,0,1);s.charge=wp.charge??s.spin;
  try{(dropping?null:def)?.anim?.(e.g,s,dt)}catch(err){if(!e.bad){e.bad=1;console.error('anim '+def.id,err)}}

  // --- knife, shield, blade trail
  this.knife.visible=!!kn&&swU>=0;if(this.knife.visible){const ks=sw.sw.k;if(sw.stop!=null)bounced(sw.sw,swU,sw.stop,ks[0],ks[0],_p,_q);else swingPose(sw.sw,swU,ks[0],ks[ks.length-1],_p,_q);this.knife.position.copy(_p);this.knife.position.z+=this.kz.x*.5;this.knife.quaternion.copy(_q);const f=bump(seg(swU,...sw.sw.hit));this.knife.scale.set(1.18,1.18,1.18*(1+.14*f))}
  this.drawSwoosh(sw,swU,e,def);
  if(sh>.01){const sm=this.shieldFor(a.team),j=this.sb.x,o=a.shield?.on?easeOutBack(sh):sh;sm.visible=true;const n1=narrow(asp);sm.scale.setScalar(.88*n1);sm.position.set(lerp(-.4,-.215,o)*nx,lerp(-.44,-.175*(2-n1)**.5,o)+this.dy.x*.5+Math.min(0,y*.4),-.4+j*.35);sm.rotation.set(lerp(-1,.1,o)+j*1.6,lerp(1,.3,o)+rY*.4,lerp(.9,.12,o)+j*.8)}else if(this.shieldNow)this.shieldNow.visible=false;

  // --- lens and shrink
  const len=kn?.75:Math.max(.62,-_minZ(this.pose,e)),ratio=tan(c.fov||60)/(c.zoom||1)/tan(lerp(LENS_HIP,LENS_ADS,gunAds)),near=c.near||.03,sk=Math.max(Math.min(1,REACH/len),Math.min(.8,near*8));
  this.ratio=ratio;this.shrink=sk;this.root.scale.set(ratio*sk,ratio*sk,sk);
  _w.copy(e.muzzle).applyMatrix4(I.matrix.compose(I.position,I.quaternion,I.scale)).multiplyScalar(K).applyQuaternion(this.pose.quaternion).add(this.pose.position);this.mz.set(_w.x*ratio,_w.y*ratio,Math.min(_w.z,-.2));
  this.twin=!!e.muzzle2;if(this.twin){_w.copy(e.muzzle2).applyMatrix4(I.matrix).multiplyScalar(K).applyQuaternion(this.pose.quaternion).add(this.pose.position);this.mz2.set(_w.x*ratio,_w.y*ratio,Math.min(_w.z,-.2))}
  _w.copy(e.eject).applyMatrix4(I.matrix).multiplyScalar(K).applyQuaternion(this.pose.quaternion).add(this.pose.position);this.ej.set(_w.x*ratio,_w.y*ratio,Math.min(_w.z,-.15));
  c.updateMatrixWorld();this.camOff.copy(c.position).sub(eyePos(a,_eye));this.stamp=G.time}
 muzzleWorld(o){return muzzleWorld(o,false,this.me)}
 /** Where spent shells pop out: the right side of the gun, just ahead of the grip. */
 ejectWorld(o=new V()){return toWorld(this,this.ej,o)}
 shieldFor(team){let m=this.shields.get(team);if(!m){m=this.dress(shared('shield'+team,()=>buildShield(team)));this.shields.set(team,m);this.root.add(m)}if(this.shieldNow&&this.shieldNow!==m)this.shieldNow.visible=false;return this.shieldNow=m}
 /** The arc of light a blade leaves: rebuilt from the swing curve itself, so it is smooth at any frame rate. */
 drawSwoosh(sw,u,e,def){const m=this.swoosh;if(!sw||u<0){m.visible=false;return}const h=sw.sw.hit,span=.17,fade=sw.stop!=null?1-seg(u,sw.stop,sw.stop+.12):1-seg(u,h[1],h[1]+.14);if(sw.stop!=null)u=Math.min(u,sw.stop);if(u<h[0]||fade<=0||(!sw.knife&&e.style==='stab')){m.visible=false;return}m.visible=true;
  const n=this.N,ks=sw.sw.k,A=sw.knife?ks[0]:this.from,Bp=sw.knife?ks[ks.length-1]:this.B,tip=sw.knife?this.knife.userData.tip:e.tip,base=sw.knife?this.knife.userData.base:e.base,sc=sw.knife?1.18:Math.max(this.pose.scale.x,.01);this.sc.setHex(sw.knife?0xffffff:def.proj?.color??0xffffff);if(!sw.knife)this.sc.lerp(_white,.35);
  for(let i=0;i<n;i++){const v=clamp(Math.min(u,h[1])-i/(n-1)*span,h[0],1);swingPose(sw.sw,v,A,Bp,_p,_q);const o=i*6,al=(1-i/(n-1))**1.35*fade*.8;
   _w.copy(tip).multiplyScalar(sc).applyQuaternion(_q).add(_p);this.sPos[o]=_w.x;this.sPos[o+1]=_w.y;this.sPos[o+2]=Math.min(_w.z,-.08);_w.copy(base).multiplyScalar(sc).applyQuaternion(_q).add(_p);this.sPos[o+3]=_w.x;this.sPos[o+4]=_w.y;this.sPos[o+5]=Math.min(_w.z,-.08);
   const r=i*8,L=this.sCol;L[r]=L[r+4]=this.sc.r;L[r+1]=L[r+5]=this.sc.g;L[r+2]=L[r+6]=this.sc.b;L[r+3]=al;L[r+7]=al*.12}
  m.geometry.attributes.position.needsUpdate=m.geometry.attributes.color.needsUpdate=true}
}
const _white=new THREE.Color(1,1,1),_m=new V();
/** Most distant point of the gun along the view (its barrel tip or its butt). */
function _minZ(pose,e){let z=_m.set(0,e.muzzle.y,-e.len).multiplyScalar(pose.scale.x).applyQuaternion(pose.quaternion).z;z=Math.min(z,_m.set(0,0,e.back).multiplyScalar(pose.scale.x).applyQuaternion(pose.quaternion).z);return z+pose.position.z}
/** A point of the lens-corrected gun -> world, correct whether or not the camera has moved yet this frame; pulled in when a wall is closer. */
function toWorld(VM,p,o){const a=VM.me,c=VM.seat.camera;if(!a||!c)return o.set(0,0,0);if(VM.stamp<0)return eyePos(a,o);
 if(VM.stamp===G.time)o.copy(p).applyQuaternion(c.quaternion).add(_eye.copy(c.position));
 else{_e.set(a.pitch,a.yaw,0);eyePos(a,_eye).add(VM.camOff);o.copy(p).applyQuaternion(_inv.setFromEuler(_e)).add(_eye)}
 const d=_m.copy(o).sub(_eye),n=d.length();if(n>.05&&G.world?.ray){const h=G.world.ray(_eye,d.divideScalar(n),n);if(h)o.copy(_eye).addScaledVector(d,Math.max(.15,h.dist-.06))}return o}
/** World position of the barrel tip of a (somebody at this screen) exactly where they see it, at its natural distance. Guns with two barrels take turns: next = the one about to fire, else the one that fired last. */
export function muzzleWorld(o=new V(),next=false,a=G.me){const v=vmOf(a);if(!v)return a?eyePos(a,o):o.set(0,0,0);const n=a.weapon?.shots||0;return toWorld(v,v.twin&&(next?n%2===1:n>0&&n%2===0)?v.mz2:v.mz,o)}
