// Muzzle flashes, tracers, barrel smoke and ejected shells. All cards are one instanced draw call; your own cards fade out round the crosshair so nothing ever hides the target.
// Everybody at the screen sees their own flash at their own barrel, and the others' flashes on the guns their toys hold (sides() in particles.js).
import * as THREE from 'three';import {mergeGeometries} from '../../vendor/addons/BufferGeometryUtils.js';
import {bus,clamp,lerp,rand,rng,smooth,TAU} from '../util.js';import {G,eyePos,lookDir} from '../game/state.js';import {defSound,play} from '../audio.js';
import {seatOf} from '../game/seats.js';import * as particles from './particles.js';import {sides,eyeDist,beforeView,level,EYE_GLSL,eyeUniform} from './particles.js';import * as viewmodel from '../game/viewmodel.js';
const V3=THREE.Vector3,POWDER=0xff7a16;
/* ---- What each gun does. flash: star (powder) | pop (energy) | bloom (cannon) | magic (staff) | lick (flame) | none. size = metres at the muzzle in first person.
   shell: brass | red | corn | peel | cell, n per shot, wait = seconds after the shot (pump, bolt), scale. onReload = pops out when the reload starts. smoke = heat added per shot. */
const STYLE={
 PewPistol:{flash:'pop',size:.12,onReload:{shell:'cell',n:1}},BananaBlaster:{flash:'pop',size:.15,shell:'peel',n:1},PopcornSMG:{flash:'star',size:.11,col:0xffb52e,shell:'corn',n:2,smoke:.5},
 Zapper:{flash:'pop',size:.11,onReload:{shell:'cell',n:1}},PlasmaRifle:{flash:'pop',size:.13,onReload:{shell:'cell',n:1}},RayGun:{flash:'pop',size:.19,onReload:{shell:'cell',n:2}},
 GumballCannon:{flash:'bloom',size:.2,smoke:2},Twins:{flash:'star',size:.13,shell:'brass',n:1,scale:.9},Magnum:{flash:'star',size:.2,smoke:4,onReload:{shell:'brass',n:6,scale:1.25}},
 Tripler:{flash:'star',size:.15,shell:'brass',n:1},PumpShotgun:{flash:'star',size:.225,shell:'red',n:1,wait:.3,smoke:5},Longshot:{flash:'star',size:.225,shell:'brass',n:1,wait:.38,scale:1.7,smoke:6},
 Minigun:{flash:'star',size:.12,shell:'brass',n:1,scale:1.1,smoke:.5},AssaultRifle:{flash:'star',size:.115,shell:'brass',n:1,smoke:.9},PirateCannon:{flash:'bloom',size:.26,smoke:6},RocketLauncher:{flash:'bloom',size:.22,smoke:5},
 Cluster:{flash:'bloom',size:.21,smoke:4},Sticky:{flash:'bloom',size:.15,smoke:1.5},Ripper:{flash:'pop',size:.13},Vortex:{flash:'magic',size:.24},Flamethrower:{flash:'lick',size:.09}};
const styles=new Map();
/** The look of a gun's flash; guns without an entry get one from their class and shot kind. */
export function styleOf(d){let s=styles.get(d);if(s)return s;const p=d.proj||{},k=p.kind,c=d.cls,big=c==='heavy'||c==='shotgun'||c==='sniper';
 s=STYLE[d.id];if(!s){if(k==='melee'||c==='melee'||c==='thrown')s={flash:'none'};else if(c==='staff')s={flash:'magic',size:.19};else if(k==='flame')s={flash:'lick',size:.09};
  else if(k==='rocket'||p.explode)s={flash:'bloom',size:.22,smoke:4};else if(k==='hitscan')s={flash:'star',size:big?.23:.15,shell:c==='shotgun'?'red':'brass',n:1,smoke:big?4:.8};else s={flash:'pop',size:big?.2:.13}}
 s={...s,powder:s.flash==='star'||s.flash==='bloom'||s.flash==='lick',big:s.size>=.2};s.color=new THREE.Color(s.col??(s.powder?POWDER:p.color??0xffb52e));
 s.beam=!s.powder||c==='sniper';s.tracer=new THREE.Color(p.color??0xffb648);s.light=s.powder?new THREE.Color(0xffa24a):s.color.clone().lerp(new THREE.Color(1,1,1),.2);
 s.dur=s.flash==='bloom'?.13:s.flash==='star'?(s.big?.095:.07):s.flash==='lick'?.06:.11;styles.set(d,s);return s}

/* ---- The card renderer: one instanced quad mesh, shapes drawn in the shader. Premultiplied colour, so opaque clay-coloured shapes and pure light live in the same draw. */
const MAX=640,T={star:0,pop:1,magic:2,smoke:3,halo:4,jet:10,dash:11,line:12};
let mesh,geo,aA,aB,aC,aD,aM,count=0,who=0,ups=[];   // who = whose eyes the next cards are for
const vert=`attribute vec4 iA,iB,iC,iD;attribute vec2 iW;${EYE_GLSL}varying vec2 vP;varying vec3 vN;varying vec4 vC;varying float vT,vAge,vSeed,vM,vK;
void main(){if(away(iW.y)){gl_Position=vec4(2.,2.,2.,1.);return;}float iM=iW.x;vP=position.xy;vT=iA.w;vAge=iC.z;vSeed=iC.w;vC=iD;vM=iM;vK=1.;vec4 mv=viewMatrix*vec4(iA.xyz,1.);
 if(iA.w<9.5){float s=max(iC.x,-mv.z*(iA.w<2.5?.011:0.)),c=cos(iB.w),n=sin(iB.w);mv.xy+=mat2(c,n,-n,c)*position.xy*s;if(iA.w>2.5&&iA.w<3.5)vK=smoothstep(.16,.5,-mv.z);}
 else{vec3 d=normalize(mat3(viewMatrix)*iB.xyz),q=mv.xyz+d*iC.x*(position.x*.5+.5),e=cross(q,d);float l=length(e);e=l>1e-5?e/l:vec3(1.,0.,0.);
  if(iA.w<10.5)vK=1.-smoothstep(.9,.995,abs(dot(normalize(q),d)));mv.xyz=q+e*position.y*max(iC.y,-q.z*(iA.w<10.5?0.:.0016));}
 gl_Position=projectionMatrix*mv;vN=vec3(gl_Position.x*projectionMatrix[1][1]/projectionMatrix[0][0],gl_Position.yw);
 if(iM>0.&&-mv.z<4.)gl_Position.z=(projectionMatrix[2][2]*-.4+projectionMatrix[3][2])/.4*gl_Position.w;}`;   // your own flash sits just behind the gun (drawn within .38 m) and in front of any wall you stand against
const frag=`varying vec2 vP;varying vec3 vN;varying vec4 vC;varying float vT,vAge,vSeed,vM,vK;
float h(float n){return fract(sin(n*91.345+vSeed*47.13)*4375.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 pure(){return (vC.r<vC.b||vC.g>vC.r?mix(vC.rgb,vec3(1.),.04)*1.7:vC.rgb*1.6);}
vec3 hotmid(){return vC.r<vC.b||vC.g>vC.r?mix(vC.rgb,vec3(1.),.4):mix(vC.rgb,vec3(1.,.82,.36),.62);}
float tongue(vec2 p,float N,float o,float w,float lo,float hi){float a=atan(p.y,p.x)-o*6.28318/N+.35*sin(vSeed*50.+length(p)*2.),r=length(p),k=floor(a/6.28318*N+.5),l=a-k*6.28318/N,L=mix(lo,hi,h(mod(k+N,N)+o*7.)),x=r*cos(l)/L,y=r*abs(sin(l))/(w*L);return x>1.?-1.:min(1.1*(1.-x)+.0,(1.-x*.94)*.9-y)*(1.15-x*.45);}
vec4 heatc(float t){vec3 k=mix(vC.r>vC.b&&vC.r>vC.g?vC.rgb*vec3(1.3,.8,.75):vC.rgb*1.15,pure()*1.15,smoothstep(.0,.2,t));k=mix(k,hotmid()*2.2,smoothstep(.2,.4,t));k=mix(k,vec3(5.2,4.8,4.),smoothstep(.46,.66,t));return vec4(k,1.)*smoothstep(0.,fwidth(t)*1.5+.01,t);}
vec4 lay(vec4 c,float f,vec3 k){float m=smoothstep(0.,fwidth(f)*1.5+.006,f);return vec4(mix(c.rgb,k,m),max(c.a,m));}
void main(){vec2 p=vP;float r=length(p),a=atan(p.y,p.x);vec4 c=vec4(0.);
 if(vT<.5){float N=4.+floor(vSeed*2.99),A=tongue(p,N,0.,.52,.5,1.),B=tongue(p,N,.5,.42,.36,.76),t=max(max(A,B),.84-r*(1.85+.25*sin(a*N+vSeed*9.)));   // burst: broad uneven tongues of fire, one heat field from burnt orange tips to a white-hot heart
  if(vAge>.45)t=min(t*.8,(r-(vAge-.45)*(.7+.2*sin(a*3.+vSeed*20.)))*2.2);c=heatc(t);}
 else if(vT<1.5){float q=r*(1.+.02*sin(a*3.+vSeed*40.)+.012*sin(a*5.-vSeed*20.)),e=.45+.25*sqrt(vAge);vec3 m=hotmid();   // plasma pop: a thick moulded ring that opens a little round a shrinking blob and fades while it is still thick, never a thin loop
  float w=1.-vAge*.4;c=lay(c,.085*w-abs(q-e),pure());c=lay(c,.036*w-abs(q-e+.012),m*1.9);c=lay(c,.4-vAge*.5-q,m*2.2);c=lay(c,.27-vAge*.4-q,vec3(5.));}
 else if(vT<2.5){float e=.45+.42*sqrt(vAge),n=abs(fract(a/6.28318*8.)-.5),f=min(.07*(1.-vAge*.7)-abs(r-e),(n-.09)*r),i=.03*(1.-vAge)-abs(r-e*.68);vec3 m=hotmid();
  vec2 g=abs(p)/(1.-vAge*.5);float t=(.78-pow(pow(g.x,.6)+pow(g.y,.6),1.667))*.4;c=lay(c,f,pure());c=lay(c,f-.028,m*2.2);c=lay(c,i,pure());c=lay(c,t,pure());c=lay(c,t-.07,m*2.2);c=lay(c,t-.17,vec3(5.));}
 else if(vT<3.5){float n=ns(p*2.3+vSeed*31.)*.6+ns(p*5.+vSeed*17.)*.3,b=1.-r-n*.55,m=smoothstep(0.,.34,b);vec3 s=vC.rgb*(.62+.3*dot(p,vec2(.45,.75))+.3*smoothstep(.75,.2,n));c=vec4(s,1.)*m;}
 else if(vT<4.5){float g=max(0.,1.-r);c=vec4(vC.rgb*g*g*g,0.);}
 else if(vT<10.5){float x=vP.x*.5+.5,y=abs(vP.y),w=min(1.,sqrt(max(x,0.))*2.)*pow(max(1.-x,0.),.7)*(.8+.28*sin(x*13.+vSeed*40.)*x);
  c=heatc(min((w-y)*.9,1.3-x*1.25)*(w>y?1.:9.));}
 else if(vT<11.5){float x=vP.x*.5+.5,y=abs(vP.y),w=mix(.2,1.,x)*sqrt(max(0.,1.-pow(max(0.,(x-.94)/.06),2.))),e=smoothstep(w,w*.6,y);c=vec4(mix(vC.rgb*2.2,vec3(5.5,5.1,4.5),smoothstep(.62,.25,y/max(w,.01))),.9)*e*smoothstep(0.,.55,x);}
 else{float x=vP.x*.5+.5,y=abs(vP.y);c=vec4(mix(vC.rgb*2.,vec3(4.5),smoothstep(.45,.1,y)*(1.-vAge)),.55)*smoothstep(1.,.45,y)*smoothstep(0.,.08,x);}
 float k=vC.a*vK;c=min(max(c,0.),8.);if(vM>0.)k*=smoothstep(vM*.45,vM,length(vN.xy/vN.z));if(k<.003)discard;gl_FragColor=c*k;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function card(type,x,y,z,w,h,age,seed,col,alpha,mask,roll=0,d){if(count>=MAX||alpha<=.003)return;const i=count++*4;let a=aA.array;a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=type;a=aB.array;if(d){a[i]=d.x;a[i+1]=d.y;a[i+2]=d.z}a[i+3]=roll;
 a=aC.array;a[i]=w;a[i+1]=h;a[i+2]=age;a[i+3]=seed;a=aD.array;a[i]=col.r;a[i+1]=col.g;a[i+2]=col.b;a[i+3]=alpha;aM.array[i/2]=mask;aM.array[i/2+1]=who}

/* ---- Where the barrel is: asks the viewmodel / puppet for the live tip, else uses what the shot told us, else guesses from the gun's hip position. */
const pool=(n,f)=>Array.from({length:n},f),next=p=>p[p.i=((p.i??-1)+1)%p.length];
const _a=new V3,_b=new V3,_c=new V3,_d=new V3,_o=new V3,_r=new V3,_u=new V3,_q=new THREE.Quaternion,_q2=new THREE.Quaternion,_m=new THREE.Matrix4,_s=new V3,ZERO=new V3,WHITE=new THREE.Color(1,1,1);
const mine=a=>a?seatOf(a):null,ok=v=>v&&Number.isFinite(v.x+v.y+v.z);
const local=(a,v,out)=>{const s=mine(a);return s?out.copy(v).applyMatrix4(s.camera.matrixWorldInverse):out.copy(v).sub(a.pos)};
/** me = the barrel its owner sees on screen, otherwise the one in the toy's paws. */
function muzzleOf(a,out,off,me){const s=me?mine(a):null,C=s?.camera;let v=s?(s.vm?.stamp>=0?viewmodel.muzzleWorld(out,false,a):null):a.puppet?.muzzleWorld?.(out);if(v===true)v=out;if(ok(v)&&v.distanceToSquared(a.pos)<25)return v===out?out:out.copy(v);
 if(off)return s?C.localToWorld(out.copy(off)):out.copy(a.pos).add(off);
 const h=a.weapon?.def?.hip||[.2,-.19,-.42];if(s){const k=a.ads||0;return C.localToWorld(out.set(lerp(h[0],0,k),lerp(h[1]+.05,-.05,k),h[2]-.32))}
 lookDir(a,_d);return eyePos(a,out).addScaledVector(_d,.75).add(_r.set(Math.cos(a.yaw)*.2,-.3,-Math.sin(a.yaw)*.2))}
const aim=(a,out,me)=>{const s=me?mine(a):null;return s?s.camera.getWorldDirection(out):lookDir(a,out)};

const flashes=pool(24,()=>({on:false,a:null,s:null,t:0,seed:0,roll:0,off:new V3,has:false,k:1})),tracers=pool(144,()=>({on:false,a:null,own:false,eye:0,from:new V3,to:new V3,dir:new V3,len:0,t:0,fresh:false,pin:false,s:null,w:.02,seed:0}));
const smokes=pool(160,()=>({on:false,eye:0,p:new V3,v:new V3,t:0,life:1,r0:.05,r1:.2,al:.3,seed:0,roll:0,own:false,col:new THREE.Color})),heat=new Map();
const GREY=new THREE.Color(1,.96,.9),WARM=new THREE.Color(1.15,.78,.5);
function smoke(p,v,life,r0,r1,al,own,eye,col=GREY){const s=next(smokes);s.on=true;s.p.copy(p);s.v.copy(v);s.t=0;s.life=life;s.r0=r0;s.r1=r1;s.al=al;s.seed=Math.random();s.roll=rand(TAU);s.own=own;s.eye=eye;s.col.copy(col)}
// Two real lamps: your own flash and the nearest of the others'. Each person has their own numbers; the lamps take them just before that person's picture is drawn.
let light,lightO;const lamps=pool(6,()=>({k:0,o:0,by:null,own:null,oth:null,p:new V3,c:new THREE.Color,i:0,op:new V3,oc:new THREE.Color,oi:0}));
function setLamps(s){const L=lamps[s.i];if(!light)return;light.position.copy(L.p);light.color.copy(L.c);light.intensity=L.i;lightO.position.copy(L.op);lightO.color.copy(L.oc);lightO.intensity=L.oi;light.updateMatrixWorld();lightO.updateMatrixWorld()}
function onShot(e){const a=e.a,d=e.def||a?.weapon?.def;if(!a||!d||!geo)return;const s=styleOf(d),me=!!mine(a),far=eyeDist(a.pos);
 if(s.flash!=='none'){let f=flashes.find(f=>f.on&&f.a===a)||next(flashes);f.on=true;f.a=a;f.s=s;f.t=0;f.fresh=true;f.seed=Math.random();f.roll=rand(TAU);f.k=rand(.88,1.14)*(e.last||e.empower?1.4:1);f.has=ok(e.muzzle);if(f.has){local(a,e.muzzle,f.off);if(f.off.lengthSq()>9)f.has=false}
  for(const t of G.seats){const L=lamps[t.i],p=t.camera.position;if(t.actor===a){L.k=1;continue}const d=p.distanceTo(a.pos);if(d<45&&(L.o<.3||L.by===a||!L.by||d<p.distanceTo(L.by.pos))){L.o=1;L.by=a}}}
 let q=heat.get(a.id);if(!q)heat.set(a.id,q={a,h:0,last:0,wisp:0,next:0,big:false});if(s.smoke){q.h=Math.min(9,q.h+s.smoke)}q.last=0;q.wisp=0;q.a=a;
 if(s.shell)eject(a,s.shell,s.n,s.wait||0,s.scale||1,me,far)}
function onTracer(e){const d=e.def;if(!d||e.chain||!ok(e.from)||!ok(e.to)||!geo)return;const k=d.proj?.kind;if(k&&k!=='hitscan')return;for(const r of sides(e.a)){const t=next(tracers);t.a=e.a;t.s=styleOf(d);t.from.copy(e.from);t.to.copy(e.to);t.t=0;t.fresh=true;t.on=true;t.seed=Math.random();t.own=r.me;t.eye=r.eye;
 t.pin=false;if(e.a&&!e.drone){eyePos(e.a,_a);t.pin=_a.distanceToSquared(e.from)<(e.a.isMe?2.6:1.4)}   // a drone's shots keep their own start
 t.w=d.cls==='sniper'?.035:d.pellets>1?.013:d.cls==='heavy'?.024:.019}}

/** Your own flash never takes more than about a third of the height of your view (a quarter when you share the screen), however close the barrel is to your eye. */
function room(a,p){const s=mine(a),c=s.camera,z=Math.max(.12,-_b.copy(p).applyMatrix4(c.matrixWorldInverse).z);return z*Math.tan(c.fov*Math.PI/360)*(G.seats.length>1?.32:.39)}
function drawFlash(f,dt){const s=f.s;if(!f.fresh)f.t+=dt;const u=f.t/s.dur;if(u>=1){f.on=false;return}for(const r of sides(f.a)){who=r.eye;flashFor(f,u,r.me,r.eye)}who=0;f.fresh=false}
function flashFor(f,u,me,eye){const s=f.s,a=f.a,R=me?mine(a).camera.matrixWorld:null;muzzleOf(a,_o,f.has&&(me||!mine(a))?f.off:null,me);aim(a,_d,me);const ads=me?a.ads||0:0,k=Math.min((me?lerp(1,.55,ads):2)*s.size*f.k*Math.min(1.3,a.scale||1),me?room(a,_o):9),mask=me?lerp(.34,.38,ads):0,C=s.color,late=u>.45,{x,y,z}=_o;
 if(f.fresh){const v=_b.copy(a.vel||ZERO);
  if(s.flash==='bloom'||s.big)for(let i=0,n=Math.ceil((s.flash==='bloom'?6:3)*(me?.6:1));i<n;i++){_c.set(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(s.flash==='bloom'?.8:.5).addScaledVector(_d,rand(1,3)).add(v);if(me)_c.addScaledVector(_r.setFromMatrixColumn(R,0),1.3).addScaledVector(_u.setFromMatrixColumn(R,1),-.35);smoke(_o,_c,rand(.35,.7),k*.3,k*rand(.6,1),me?.3:.6,me,eye,i&1?WARM:GREY)}
  if((s.powder&&s.flash!=='lick'||s.big)&&ads<.3)particles.burst?.({pos:_o,n:s.big?8:3,colors:s.powder?[0xffd86a,0xff9a2e]:[C.getHex(),0xffffff],kind:'spark',size:me?.009:.03,size2:.002,speed:s.big?9:6,eye,dir:me?_c.copy(_d).addScaledVector(_r.setFromMatrixColumn(R,0),.8):_d,spread:.3,life:.16,gravity:3,drag:4,stretch:7,glow:3,inherit:v})}
 if(s.flash==='lick'){card(T.halo,x,y,z,k*3,0,u,f.seed,C,.25*(1-u),mask);return}
 card(T.halo,x,y,z,k*2.9,0,u,f.seed,C,(me?.13:.5)*(1-u)**1.5,mask);
 if(s.flash==='pop'){const g=1+u*.15;card(T.pop,x,y,z,k*g,0,u,f.seed,C,1-smooth(clamp((u-.2)/.52,0,1)),mask,f.roll);if(u<.72)card(T.star,x,y,z,k*(late?.8:.98),0,late?.6:u,f.seed,C,late?.8:1,mask,f.roll+(late?.6:0));if(!me)card(T.jet,x,y,z,k*2,k*.5,u,f.seed,C,late?.5:.9,mask,0,_d)}
 else if(s.flash==='magic'){card(T.magic,x,y,z,k*(1+u*.35),0,u,f.seed,C,1-u*u,mask,f.roll*.1+u*1.2)}
 else{const j=s.flash==='bloom'?2.2:s.big?2.9:2.4;card(T.jet,x,y,z,k*j*(late?.8:1),k*(s.flash==='bloom'?.75:.5),u,f.seed,C,late?.75:1,mask,0,_d);
  card(T.star,x,y,z,late?k*lerp(1.05,.8,u):k*(1+u*.25),0,u,f.seed,C,late?1-(u-.45)*1.2:1,mask,f.roll+(late?.55:0))}
}
function drawTracer(t,dt){who=t.eye;if(t.fresh){if(t.pin&&t.a)muzzleOf(t.a,t.from,null,t.own);t.dir.copy(t.to).sub(t.from);t.len=t.dir.length();if(t.len<.6){t.on=false;return}t.dir.divideScalar(t.len)}else t.t+=dt;
 const s=t.s,L=t.len,time=clamp(L/330,.035,.12),dash=Math.min(L*.55,s.beam?9:6),head=Math.max(t.t/time*(L+dash),t.fresh?dash*.8:0),linger=s.beam?(t.w>.03?.34:.11):.1,mask=t.own?.05+.05*(t.a.ads||0):0;t.fresh=false;
 const a=Math.max(0,head-dash),b=Math.min(L,head),u=t.t/linger;if(u<1){const w=t.w*(s.beam?1.1+u*1.6:.7),o=t.from;card(T.line,o.x,o.y,o.z,L,w,u,t.seed,s.beam?s.tracer:GREY,(s.beam?.85:.16)*(1-u)**1.6*(t.own?.8-.4*(t.a.ads||0):1),mask,0,t.dir)}
 if(a<L){_c.copy(t.from).addScaledVector(t.dir,a);card(T.dash,_c.x,_c.y,_c.z,b-a,t.w*(t.own?1:1.5),0,t.seed,s.tracer,1,mask,0,t.dir)}else if(u>=1)t.on=false}
/** Barrel smoke: guns heat up while firing and let out a curling wisp once you stop. */
function wisps(dt){for(const[id,q]of heat){const a=q.a;q.last+=dt;if(!a.alive){heat.delete(id);continue}if(q.last<.13)continue;if(q.h>3){q.wisp=Math.min(1.5,.35+q.h*.13);q.next=0}q.h=0;
  if(q.wisp>0){q.wisp-=dt;q.next-=dt;if(q.next<=0){q.next=.045;for(const r of sides(a)){const me=r.me;if(!me&&eyeDist(a.pos)>20)continue;muzzleOf(a,_o,null,me);const w=G.time*7;_c.copy(a.vel||ZERO).multiplyScalar(.85);_c.x+=Math.sin(w)*.1;_c.z+=Math.cos(w*1.3)*.1;_c.y+=.5;const k=me?1:2;smoke(_o,_c,rand(.6,.9),.014*k,.085*k,(me?.22:.4)*Math.min(1,q.wisp*2),me,r.eye)}}}else if(q.last>3)heat.delete(id)}}
function drawSmoke(s,dt){who=s.eye;s.t+=dt;const u=s.t/s.life;if(u>=1){s.on=false;return}s.v.multiplyScalar(Math.exp(-2.6*dt));s.v.y+=.5*dt;s.p.addScaledVector(s.v,dt);card(T.smoke,s.p.x,s.p.y,s.p.z,lerp(s.r0,s.r1,1-(1-u)**2),0,u,s.seed,s.col,s.al*Math.min(1,u*8+.3)*(1-u)**1.3,s.own?.62:0,s.roll+u*.8)}

/* ---- Shells: real little toys that fly out, bounce off the floor and walls, tinkle and lie there for a while. */
const KINDS={brass:{r:.012,b:.42,snd:'shell_brass'},red:{r:.016,b:.38,snd:'shell_red'},corn:{r:.02,b:.3,snd:'shell_corn'},peel:{r:.012,b:.12,snd:'shell_peel'},cell:{r:.02,b:.35,snd:'shell_red'}},CAP=56;
const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=new THREE.Color(c);for(let i=0;i<n;i++){a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const lat=(pts,c,n=14)=>paint(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n).rotateX(-Math.PI/2),c);   // profile [radius, along], open end toward -Z
const SHAPES={
 brass:()=>mergeGeometries([lat([[0,-.028],[.0125,-.028],[.013,-.0265],[.013,-.0245],[.0105,-.0235],[.0105,-.021],[.0122,-.0195],[.0122,.012],[.009,.018],[.009,.028],[.0075,.028],[.0075,.014],[0,.012]],0xf0b040),lat([[0,-.0288],[.0045,-.0288],[.005,-.0278]],0xb06a30,10)]),
 red:()=>mergeGeometries([lat([[0,-.03],[.0165,-.03],[.0172,-.028],[.0172,-.026],[.0155,-.025],[.0155,-.012],[0,-.012]],0xe8aa3c,16),lat([[.0148,-.013],[.0151,.022],[.0142,.029],[.0125,.031],[.0115,.026],[0,.018]],0xdf3a2e,16),lat([[.0153,.004],[.0156,.006],[.0156,.01],[.0153,.012]],0xfff1d6,16)]),
 corn:()=>{const r=rng(5),g=[];for(const[x,y,z,s]of[[0,0,0,.013],[.012,.005,.003,.011],[-.01,.008,.004,.0115],[.002,.013,-.006,.0105],[.004,-.009,.009,.01],[-.006,-.003,-.011,.0105]]){const b=new THREE.IcosahedronGeometry(s,1);b.scale(1,.86+r()*.2,1);b.translate(x,y,z);g.push(paint(b,s>.0112?0xfff3cf:0xffdf8a))}const u=new THREE.IcosahedronGeometry(.006,1);u.translate(.001,-.013,-.001);g.push(paint(u,0xa8602a));return mergeGeometries(g.map(q=>{q.computeVertexNormals();return q}))},
 peel:()=>{const g=[];for(let i=0;i<4;i++){const c=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,.022,0],[.012,.02,0],[.026,.008,0],[.036,-.008,0]].map(p=>new V3(...p))),8,.008,7);c.scale(1,1,1);c.rotateY(i*Math.PI/2+.2);g.push(paint(c,i%2?0xffd23a:0xffdc5c))}g.push(paint(new THREE.CylinderGeometry(.004,.006,.014,8).translate(0,.03,0),0x8a6a24));return mergeGeometries(g)},
 cell:()=>mergeGeometries([lat([[0,-.026],[.014,-.026],[.0165,-.023],[.0165,-.012],[0,-.012]],0x3a404c,16),lat([[.0142,-.012],[.0142,.012]],0xffffff,16),lat([[0,.012],[.0165,.012],[.0165,.021],[.014,.024],[.006,.024],[.006,.029],[0,.029]],0x3a404c,16)])};
const shells={};
function eject(a,kind,n,wait,scale,me,far){if(far>22||!shells[kind]||!me&&level()<1&&(far>9||Math.random()<.5))return;for(let i=0;i<n;i++){const s=next(shells[kind].list);s.on=true;s.a=a;s.me=me;s.wait=wait+(n>2?i*.035:0);s.fly=false;s.t=0;s.k=scale*rand(.94,1.06);s.life=me?rand(5,8):rand(1.8,2.8);s.rest=false;s.hits=0;s.n=n;s.i=i;s.col=a.weapon?.def?.proj?.color??0x4db8ff}}
/** Leaves the gun: you see it fly out to the right of your gun, never across the aim point. */
function launch(s){const a=s.a;s.fly=true;const S=mine(a);if(S){const m=S.camera.matrixWorld,h=a.weapon?.def?.hip||[.2,-.19,-.42],k=a.ads||0;_r.setFromMatrixColumn(m,0);_u.setFromMatrixColumn(m,1);const q=S.vm?.ratio||1;muzzleOf(a,s.p,null,true).applyMatrix4(S.camera.matrixWorldInverse);S.camera.localToWorld(s.p.set(lerp(lerp(h[0]*q,s.p.x,.3)+.03,.075,k),lerp(lerp(h[1]*q,s.p.y,.4)+.03,-.075,k),lerp(h[2],s.p.z,.3)))}
 else{muzzleOf(a,s.p,null,false);lookDir(a,_d);_r.set(Math.cos(a.yaw),0,-Math.sin(a.yaw));_u.set(0,1,0);s.p.addScaledVector(_d,-.4).addScaledVector(_r,.06)}
 aim(a,_d,true);const f=s.n>2?.6:1;s.v.copy(a.vel||ZERO).addScaledVector(_r,rand(1.3,2.3)*f).addScaledVector(_u,rand(1.5,2.5)*f).addScaledVector(_d,rand(-.5,.25));s.w.set(rand(-1,1),rand(-1,1),rand(-1,1)).normalize();s.ws=rand(14,30);
 s.q.setFromUnitVectors(_c.set(0,0,-1),_d);s.gx=1e9;s.gy=null;s.wall=null;const w=G.world;if(w?.ray){_a.set(s.v.x,0,s.v.z);const l=_a.length();if(l>.3){_a.divideScalar(l);const h=w.ray(s.p,_a,Math.min(6,l*1.2));if(h?.normal){s.wall=s.wn.copy(h.normal);s.wd=h.normal.x*h.point.x+h.normal.y*h.point.y+h.normal.z*h.point.z}}}}
function stepShell(s,K,dt){if(!s.fly){s.wait-=dt;if(s.wait>0)return false;if(!s.a.alive){s.on=false;return false}launch(s)}s.t+=dt;if(s.t>s.life+.35){s.on=false;return false}
 const k=s.k*Math.min(1.75,.8+s.t*2.6),r=K.r*k;   // grows a little in flight: small beside your eye, still readable on the floor
 if(!s.rest){s.v.y-=15.7*dt;s.p.addScaledVector(s.v,dt);s.q.premultiply(_q.setFromAxisAngle(s.w,s.ws*dt));
  if(s.wall){const d=s.wn.dot(s.p)-s.wd-r;if(d<0){s.p.addScaledVector(s.wn,-d);const vn=s.v.dot(s.wn);if(vn<0){s.v.addScaledVector(s.wn,-vn*1.45);tink(s,K,-vn)}s.wall=null}}
  if(s.v.y<0){if(Math.abs(s.p.x-s.gx)+Math.abs(s.p.z-s.gz)>.3){s.gx=s.p.x;s.gz=s.p.z;const y=G.world?.ground?.(s.p.x,s.p.y+.25,s.p.z);s.gy=typeof y==='number'?y:null}
   if(s.gy!==null&&s.p.y<s.gy+r){s.p.y=s.gy+r;const vy=-s.v.y;tink(s,K,vy);s.v.y=vy*K.b;s.v.x*=.62;s.v.z*=.62;s.ws*=.65;s.w.set(rand(-1,1),rand(-1,1),rand(-1,1)).normalize();
    if(s.v.y<.55||s.hits>5){s.rest=true;s.rt=0;_c.set(0,0,-1).applyQuaternion(s.q);s.yaw=Math.atan2(-_c.x,-_c.z)}}else if(s.p.y<-60)s.on=false}}
 else if(s.rt<.25){s.rt+=dt;s.q.slerp(_q2.setFromAxisAngle(_u.set(0,1,0),s.yaw),1-Math.exp(-18*dt))}
 const z=k*clamp((s.life+.35-s.t)/.35,0,1);_m.compose(s.p,s.q,_s.setScalar(Math.max(z,.001)));return true}
function tink(s,K,v){s.hits++;if(v<.6||s.hits>4)return;if(s.me||eyeDist(s.p)<9)play(K.snd,{pos:s.p,vol:clamp(v/5,.15,1)*(s.me?1:.5),arg:s.k})}
function stepShells(dt){for(const n in shells){const S=shells[n],K=KINDS[n];let c=0;for(const s of S.list)if(s.on&&stepShell(s,K,dt)){S.mesh.setMatrixAt(c,_m);if(S.mesh.instanceColor)S.mesh.setColorAt(c,_col.setHex(s.col));c++}S.mesh.count=c;S.mesh.visible=c>0;if(c){S.mesh.instanceMatrix.needsUpdate=true;if(S.mesh.instanceColor)S.mesh.instanceColor.needsUpdate=true}}}
const _col=new THREE.Color;
defSound('shell_brass',(v,k=1)=>{const f=rand(3600,4700)/Math.max(.8,k);v.tone({f,t:.16,g:.1}).tone({f:f*1.52,t:.09,g:.06}).tone({f:f*2.31,t:.05,g:.035}).noise({f:6500,q:1.5,t:.012,g:.12})},{vol:.5,min:.045});
defSound('shell_red',v=>{const f=rand(520,680);v.tone({type:'triangle',f,f2:f*.75,t:.05,g:.22}).tone({f:f*4.1,t:.04,g:.05}).noise({f:2300,q:1.2,t:.02,g:.2})},{vol:.55,min:.06});
defSound('shell_corn',v=>v.noise({f:rand(1500,2300),q:2,t:.022,g:.3}).tone({f:rand(700,1000),f2:420,t:.025,g:.1}),{vol:.4,min:.05});
defSound('shell_peel',v=>v.noise({type:'lowpass',f:900,f2:250,t:.07,g:.5}).tone({f:210,f2:90,t:.07,g:.25}),{vol:.5,min:.08});

function clear(){for(const p of[flashes,tracers,smokes])for(const o of p)o.on=false;for(const n in shells)for(const s of shells[n].list)s.on=false;heat.clear();for(const L of lamps){L.k=L.o=L.i=L.oi=0;L.by=null}if(geo){geo.instanceCount=0;mesh.visible=false;light.intensity=lightO.intensity=0}for(const n in shells)shells[n].mesh.visible=false}
export function init(scene){if(geo)return;
 geo=new THREE.InstancedBufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));geo.setIndex([0,1,2,0,2,3]);const at=(n,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX*s),s).setUsage(THREE.DynamicDrawUsage);geo.setAttribute(n,a);return a};
 aA=at('iA',4);aB=at('iB',4);aC=at('iC',4);aD=at('iD',4);aM=at('iW',2);ups=[aA,aB,aC,aD,aM];geo.instanceCount=0;
 mesh=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:{uEye:eyeUniform},vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,premultipliedAlpha:true,side:THREE.DoubleSide}));mesh.frustumCulled=false;mesh.renderOrder=20;mesh.name='muzzle';mesh.visible=false;scene.add(mesh);
 light=new THREE.PointLight(0xffa24a,0,9,.8);lightO=new THREE.PointLight(0xffa24a,0,11,1.3);scene.add(light,lightO);beforeView(setLamps);   // always in the scene at 0, so no shader ever recompiles in a fight
 const mats={brass:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.8}),toy:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.1})};
 for(const n in SHAPES){const m=new THREE.InstancedMesh(SHAPES[n](),n==='brass'?mats.brass:mats.toy,CAP);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;m.visible=false;m.castShadow=m.receiveShadow=true;m.name='shell_'+n;if(n==='cell')m.setColorAt(0,WHITE);scene.add(m);
  shells[n]={mesh:m,list:pool(CAP,()=>({on:false,p:new V3,v:new V3,q:new THREE.Quaternion,w:new V3,wn:new V3,gz:0}))}}
 bus.on('shot',onShot);bus.on('tracer',onTracer);bus.on('reload',e=>{const a=e.a,d=a?.weapon?.def;if(!d)return;const r=styleOf(d).onReload;if(r)eject(a,r.shell,r.n,.08,r.scale||1,!!mine(a),eyeDist(a.pos))});
 bus.on('levelready',clear);bus.on('menu',clear)}
export function update(dt){if(!geo||!G.camera)return;count=who=0;const S=G.seats;for(const s of S)s.camera.updateMatrixWorld();
 wisps(dt);for(const s of smokes)if(s.on)drawSmoke(s,dt);for(const t of tracers)if(t.on)drawTracer(t,dt);who=0;
 for(const s of S){const L=lamps[s.i];L.own=L.oth=null}
 for(const f of flashes)if(f.on){drawFlash(f,dt);if(f.on)for(const s of S){const L=lamps[s.i];if(f.a===s.actor)L.own=f;else if(f.a===L.by)L.oth=f}}
 for(const s of S){const L=lamps[s.i],c=s.camera.position,w=L.own,o=L.oth;
  if(w){muzzleOf(w.a,_o,w.has?w.off:null,true);aim(w.a,_d,true);L.p.copy(_o).sub(c).multiplyScalar(s.vm?.shrink||1).add(c).addScaledVector(_d,.03);L.p.y+=.16;L.c.copy(w.s.light)}
  L.i=L.k>.02?L.k*(w?.s.big?5:3)*(1-.5*(w?.a.ads||0)):0;L.k*=Math.exp(-26*dt);
  if(o){muzzleOf(o.a,_o,o.has&&!mine(o.a)?o.off:null,false);aim(o.a,_d,false);L.op.copy(_o).addScaledVector(_d,.3);L.oc.copy(o.s.light)}L.oi=L.o>.02?L.o*(L.by&&o?.s.big?16:9):0;L.o*=Math.exp(-22*dt)}
 setLamps(G.seat||S[0]);
 geo.instanceCount=count;mesh.visible=count>0;if(count)for(const a of ups){a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true}
 stepShells(dt)}
