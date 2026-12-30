// The prize box: a fat glass claw machine on rubber shoes with a propeller hat. Pay, the claw rummages while guns flash by, then it lifts one: take it in time or it sinks back into the toys.
// After a few goes it fishes out a rubber duck in a tie: tickets back, the machine folds and flies off through the ceiling to another place of plan.boxes. Fire sale (Z.drops.sale): one at every place for a few tickets.
// The whole machine is one skinned mesh (every part hangs on its own bone), plus glass, plus the beam of light, plus the gun: 5 draw calls. For others: boxes, where(), price(), odds(round), offer(bot), model(k,arg).
// 'z:box' {box,state,id,a}: box has pos, ry, room, state, id. Besides the five states in state.js: 'swap' (another gun hangs in the claw) and 'here' (it has landed at a new place).
import * as K from '../../kit.js';
import {Z,G,bus,RULES,HORDE,addUse,dropUse,reachable,standing,team,stat} from './state.js';
import {WEAPONS} from '../../weapons/index.js';
import {clamp,damp,lerp,smooth,easeOutBack,rand,pick,rng,TAU} from '../../util.js';
import {giveWeapon,damage} from '../combat.js';import {defSound,play} from '../../audio.js';
const {THREE,rbox,cyl,ball,torus,cone,lathe,extrude,tube,star}=K,PI=Math.PI,{sin,cos,abs,min,max,pow}=Math;
let shake=null;import('../camera.js').then(m=>shake=m.shake).catch(()=>{});
// ---------- rules (the price is RULES.BOX)
export const SALE=10,RUN=4,TAKE=8,ALONE=5;                // tickets in a fire sale, seconds the claw works, seconds to take the gun, seconds that only the buyer may
const USES=()=>4+(Math.random()*5|0),W=1.9,D=1.42,H=2.7;    // goes until the duck comes (4 to 8), the solid block people bump into
export const price=()=>Z.drops.sale>0?SALE:RULES.BOX;
/** Chances in per cent for Basic, Rare, Epic, Ultimate, Magical in round n: Epic is the best at first, Ultimate from round 5, Magical from 8. */
export function odds(n){if(n<5)return[18,42,40,0,0];if(n<8)return[8,30,42,20,0];const k=clamp((n-8)/8,0,1);return[3-3*k,20-8*k,37-4*k,28+7*k,12+8*k]}
const last=new Map();                                       // actor -> what they got lately: no gun twice in a row, and never two weak ones in a row
function draw(a){const L=last.get(a)||[],mine=new Set([...(a.slots||[]),a.weapon?.def?.id,'PewPistol',...L.slice(-2)]),o=odds(max(1,Z.round)),weak=L.length&&(WEAPONS[L.at(-1)]?.tier??0)<2,by=[[],[],[],[],[]];
 for(const id in WEAPONS)if(!mine.has(id))by[WEAPONS[id].tier||0].push(id);const w=o.map((v,t)=>by[t].length&&!(weak&&t<2)?v:0);let r=Math.random()*w.reduce((p,q)=>p+q,0);
 for(let t=0;t<5;t++)if(w[t]&&(r-=w[t])<=0)return pick(by[t]);return pick(by[2])||pick(by[1])||'Magnum'}
const TIER=[0xffc878,0x2f96ff,0xa648f0,0xff7a18,0xff4fa0].map(c=>new THREE.Color(c)),AMBER=new THREE.Color(0xffab2e),RED=new THREE.Color(0xff3a26);
const puff=o=>G.fx?.particles?.burst?.(o);

// ---------- sounds that hang on this file's own timing. The big moments (open, ready, taken, shut, gone) belong to sfx/zombies.js
defSound('zbox.tick',(v,k=0)=>{v.noise({f:2600+k*1200,q:2,t:.018,g:.3}).tone({type:'triangle',f:520+k*380,f2:760+k*420,t:.05,g:.16})},{vol:.55,min:.05});
defSound('zbox.rattle',v=>{const s=rand(.9,1.15);for(let i=0;i<3;i++)v.noise({f:900*s+i*500,q:3,t:.03,g:.22,delay:i*.045+rand(.02)});v.tone({type:'square',f:92*s,f2:120*s,t:.16,g:.07,lp:500})},{vol:.6,min:.12});
defSound('zbox.land',v=>{v.thump(1,120,.28).noise({type:'lowpass',f:900,f2:160,t:.25,g:.5}).tone({type:'triangle',f:330,f2:150,t:.12,g:.25,delay:.05});for(let i=0;i<4;i++)v.tone({type:'sine',f:900+i*240,f2:700+i*200,t:.12,g:.07,delay:.07+i*.05})},{vol:1,min:.2});
defSound('zbox.prop',v=>{for(let i=0;i<7;i++)v.noise({type:'bandpass',f:320+i*70,q:1.2,t:.07,g:.26+i*.03,delay:i*.075});v.tone({type:'triangle',f:120,f2:300,t:.6,g:.12,lp:900,a:.1})},{vol:.7,min:.4});
defSound('zbox.pop',v=>{v.tone({f:260,f2:900,t:.09,g:.4}).noise({f:1800,q:.8,t:.05,g:.25}).thump(.4,150,.1)},{vol:.8,min:.04});

// ---------- the model. Every part is written down in the space of its bone, front toward -Z. One material: uv.x = 1 metal, 0 shiny plastic, -1 rubber; uv.y = 0 no light, 1 its own steady light, 2 the light behind the prize, 3+i lamp i of the running lights
const BONE=['base','feet','btn','cage','pane','roof','prop','sign','car','cable','hub','p0','p1','p2','heap','duck'],ix=Object.fromEntries(BONE.map((b,i)=>[b,i]));
const REST={base:[0,0,0],feet:[0,0,0],btn:[-.3,1.09,-.86],cage:[0,1.1,0],pane:[0,1.1,-.62],roof:[0,2.42,0],prop:[0,1.02,.12],sign:[0,4.08,0],car:[0,2.36,0],cable:[0,2.34,0],hub:[0,1.98,0],p0:[0,-.05,0],p1:[0,-.05,0],p2:[0,-.05,0],heap:[0,1.1,0],duck:[0,-.33,0]};
const UNDER={prop:'roof',p0:'hub',p1:'hub',p2:'hub',duck:'hub'};
const c_=new THREE.Color(),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e3=new THREE.Euler(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3();
/** Collects painted parts and melts them into one geometry. */
class Soup{constructor(skin){this.l=[];this.skin=skin}
 add(bone,g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,metal=0,lamp=0){g=g.index?g.toNonIndexed():g;const S=Array.isArray(s)?v2.set(...s):v2.setScalar(s);g.applyMatrix4(m4.compose(v1.set(x,y,z),q4.setFromEuler(e3.set(rx,ry,rz)),S));
  const n=g.attributes.position.count,C=new Float32Array(n*3),U=this.keepUv?g.attributes.uv.array.slice():new Float32Array(n*2);c_.set(color);for(let i=0;i<n;i++){C[i*3]=c_.r;C[i*3+1]=c_.g;C[i*3+2]=c_.b;if(!this.keepUv){U[i*2]=metal;U[i*2+1]=lamp}}this.l.push({p:g.attributes.position.array,n:g.attributes.normal.array,C,U,b:ix[bone]});return this}
 melt(){let n=0;for(const o of this.l)n+=o.p.length/3;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2),I=new Float32Array(n*4),Wt=new Float32Array(n*4);let i=0;
  for(const o of this.l){P.set(o.p,i*3);N.set(o.n,i*3);C.set(o.C,i*3);U.set(o.U,i*2);for(let k=0,c=o.p.length/3;k<c;k++,i++){I[i*4]=o.b;Wt[i*4]=1}}
  const g=new THREE.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(a,s));A('position',P,3);A('normal',N,3);A('color',C,3);A('uv',U,2);if(this.skin){A('skinIndex',I,4);A('skinWeight',Wt,4)}const w=K.weld(g);w.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.9,0),2.8);return w}}
const COL={red:0xe5412f,deep:0xa92a22,cream:0xfff0d2,brass:0xe9ad42,steel:0xdfe6ee,teal:0x1c9fa6,amber:0xffb52e,dark:0x23262e,yellow:0xffd02e};
/** The claw as a picture: on the sign, the front and the mat. */
function clawIcon(S,bone,x,y,z,k,c,metal,lamp,flat=1,tilt=0){const M=new THREE.Matrix4().makeRotationX(tilt).setPosition(x,y,z).scale(new THREE.Vector3(k,k,k*flat)),put=g=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(M);S.add(bone,g,c,0,0,0,0,0,0,1,metal,lamp)};
 put(rbox(.07,.2,.07,.03,2).translate(0,.2,0));put(lathe([[.0,-.02],[.13,-.02],[.13,.03],[.09,.1],[0,.12]],16));for(const s of[-1,1])put(tube([[s*.07,0,0],[s*.2,-.06,0],[s*.22,-.2,0],[s*.1,-.32,0]],.034,10));put(tube([[0,0,0],[0,-.12,0],[0,-.26,0]],.034,4));for(const p of[[-.1,-.32],[.1,-.32],[0,-.27]])put(ball(.045,8).translate(p[0],p[1],0))}
function duckInto(S,bone,x,y,z,k,ry,full){const M=new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z).scale(new THREE.Vector3(k,k,k)),put=(g,c,px,py,pz,rx=0,ry_=0,rz=0,s=1,m=0)=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(new THREE.Matrix4().compose(v1.set(px,py,pz),q4.setFromEuler(e3.set(rx,ry_,rz)),Array.isArray(s)?v2.set(...s):v2.setScalar(s)));g.applyMatrix4(M);S.add(bone,g,c,0,0,0,0,0,0,1,m)},n=full?22:9;
 put(ball(1,n),COL.yellow,0,0,0,0,0,0,[.25,.2,.31]);put(ball(1,n),COL.yellow,0,.1,.27,.7,0,0,[.1,.07,.14]);put(ball(.18,n),COL.yellow,0,.3,-.13);put(ball(1,full?16:7),0xff7a2a,0,.27,-.31,.12,0,0,[.095,.03,.1]);
 if(!full)return;put(ball(1,16),0xff8f3a,0,.243,-.295,.35,0,0,[.075,.02,.075]);for(const s of[-1,1]){put(ball(1,16),0xf5b91c,s*.235,.03,.03,.25,s*.25,0,[.045,.115,.18]);put(ball(.034,12),COL.dark,s*.095,.345,-.262);put(ball(.011,8),0xffffff,s*.083,.36,-.292);put(rbox(.075,.016,.02,.007,2),0x5a3a12,s*.1,.405,-.25,0,s*.3,-s*.22)}
 put(tube([[0,.46,-.12],[.02,.53,-.11],[.06,.55,-.09]],.018,8),COL.yellow,0,0,0);put(torus(.135,.026,22),0xffffff,0,.165,-.1,PI/2-.18,0,0,[1,1,1.2]);for(const s of[-1,1])put(extrude([[0,0],[s*.1,.015],[s*.075,-.065]],.014,.008,2),0xffffff,0,.165,-.262,-.2);
 put(rbox(.062,.05,.045,.018,3),0x24407a,0,.135,-.275,-.1);put(extrude([[-.022,0],[.022,0],[.052,-.2],[0,-.26],[-.052,-.2]],.014,.012,2),0x24407a,0,.12,-.292,.16);for(const q of[-.06,-.12,-.18])put(rbox(.075-q*.12,.018,.012,.005,1),COL.amber,0,.12+q,-.312+q*.12-.002,.16,0,.35)}
let geo=null;
function buildGeo(){if(geo)return geo;const S=new Soup(true),A=(...a)=>S.add(...a),C=COL,R=rng(11),torus=(R,r,n)=>new THREE.TorusGeometry(R,r,7,n),ball=(r,n)=>K.ball(r,Math.ceil(n*.78)),rbox=(w,h,d,r,n)=>{const m=max(w,h,d);return K.rbox(w,h,d,r,m>1.2?min(n,3):m>.35?min(n,2):1)};      // small parts get few edges: six machines stand there in a fire sale
 // cabinet: red tub, cream belt, brass lip
 A('base',rbox(1.86,.88,1.38,.18,4),C.red,0,.67,0);A('base',rbox(1.9,.1,1.42,.05,2),C.cream,0,.4,0);A('base',rbox(1.93,.1,1.45,.05,2),C.brass,0,1.08,0,0,0,0,1,1);A('base',rbox(1.5,.1,1.1,.04,2),C.dark,0,.22,0,0,0,0,1,-1);
 A('base',rbox(1.56,.46,.07,.05,3),C.cream,0,.71,-.685);for(const x of[-.71,.71])for(const y of[.55,.87])A('base',ball(.024,8),C.brass,x,y,-.722,0,0,0,[1,1,.6],1);
 // prize chute with a rubber flap, ticket slot with a tongue of tickets
 A('base',rbox(.58,.36,.05,.06,3),C.brass,-.38,.71,-.715,0,0,0,1,1);A('base',rbox(.5,.28,.05,.045,3),C.dark,-.38,.71,-.726,0,0,0,1,-1);for(let i=0;i<4;i++)A('base',rbox(.112,.2,.018,.008,1),0x3d424e,-.557+i*.118,.735,-.757,.12,0,0,1,-1);
 A('base',rbox(.36,.24,.05,.04,3),C.teal,.4,.75,-.715);A('base',rbox(.24,.035,.03,.012,1),C.dark,.4,.79,-.742,0,0,0,1,-1);for(let i=0;i<4;i++){A('base',rbox(.18,.105,.014,.006,1),i%2?C.amber:0xffc95e,.4,.735-i*.106,-.765-.02*sin(i*1.2),.12*cos(i*1.4));A('base',ball(.02,6),C.red,.4,.735-i*.106,-.774-.02*sin(i*1.2),0,0,0,[1,1,.4])}
 // control shelf: joystick, cup, big button
 A('base',rbox(1.36,.13,.36,.06,3),C.red,0,1.0,-.82,-.1);A('base',rbox(1.24,.03,.28,.014,2),C.cream,0,1.066,-.83,-.1);A('base',lathe([[0,.05],[.05,.05],[.085,.02],[.1,0]],18),C.dark,.32,1.075,-.83,-.1,0,0,1,-1);A('base',cyl(.018,.022,.17,10),C.steel,.335,1.19,-.84,-.1,0,-.14,1,1);A('base',ball(.068,16),C.teal,.35,1.29,-.85);
 A('base',lathe([[0,.012],[.125,.012],[.135,.03],[.15,.03],[.155,0]],24),C.brass,-.3,1.07,-.86,-.1,0,0,1,1);A('btn',lathe([[0,.07],[.06,.066],[.1,.045],[.112,.01],[.112,-.02]],24),C.amber,0,0,0,-.1,0,0,1,0,1);
 for(const s of[-1,1]){A('base',extrude(star(.2,.105),.03,.02,3),C.cream,s*.935,.72,0,0,s*PI/2);A('base',extrude(star(.1,.052),.03,.012,2),C.amber,s*.957,.72,0,0,s*PI/2);for(const z of[-.42,.42])for(let i=0;i<3;i++)A('base',rbox(.03,.03,.2,.012,1),C.dark,s*.928,.62+i*.09,z,0,0,0,1,-1)}
 // rubber shoes
 for(const x of[-.66,.66])for(const z of[-.46,.46]){const t=z<0?-1:1;A('feet',cyl(.09,.11,.2,14),C.brass,x,.25,z,0,0,0,1,1);A('feet',ball(1,18),C.teal,x,.13,z+t*.05,0,0,0,[.19,.14,.27]);A('feet',ball(1,14),C.cream,x,.115,z+t*.2,0,0,0,[.16,.105,.13]);A('feet',rbox(.4,.06,.6,.028,2),C.cream,x,.03,z+t*.05);A('feet',torus(.12,.03,16),C.cream,x,.235,z,PI/2);for(let i=0;i<2;i++)A('feet',rbox(.15,.022,.022,.01,1),C.cream,x,.262-i*.02,z+t*(.13+i*.055),.3*t)}
 // cage: pillars with lamps, sunburst behind the prize
 for(const x of[-.86,.86])for(const z of[-.6,.6]){A('cage',cyl(.066,.066,1.32,14),C.cream,x,.66,z);for(const y of[.03,1.29])A('cage',lathe([[.066,-.05],[.1,-.045],[.105,0],[.1,.045],[.066,.05]],14),C.brass,x,y,z,0,0,0,1,1);if(z<0)for(let i=0;i<5;i++)A('cage',ball(.042,10),0xfff4d8,x,.2+i*.23,z-.055,0,0,0,1,0,3+i)}
 A('cage',rbox(1.66,1.3,.05,.03,2),C.deep,0,.66,.63);const hw=.79,hh=.62,at=a=>{const t=min(hw/max(1e-4,abs(cos(a))),hh/max(1e-4,abs(sin(a))));return[cos(a)*t,sin(a)*t]};
 for(let i=0;i<16;i++){const a=i/16*TAU,p=[[0,0]];for(let k=0;k<=6;k++)p.push(at(a+k/6*TAU/16));A('cage',extrude(p,.012,0),i%2?0xffe9b8:0xf2a53a,0,.66,.592,0,0,0,1,0,2)}
 // roof, rail, front with lamps, propeller hat
 A('roof',rbox(1.96,.22,1.48,.1,4),C.red,0,.13,0);A('roof',rbox(1.93,.07,1.45,.03,2),C.brass,0,.01,0,0,0,0,1,1);A('roof',rbox(1.4,.03,.9,.012,1),0xfff2cf,0,-.035,.05,0,0,0,1,0,1);for(const z of[-.16,.16])A('roof',cyl(.022,.022,1.62,8),C.steel,0,-.075,z,0,0,PI/2,1,1);
 const arch=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w,0);s.lineTo(-w,.1);s.bezierCurveTo(-w,h*.8,-w*.55,h,0,h);s.bezierCurveTo(w*.55,h,w,h*.8,w,.1);s.lineTo(w,0);s.closePath();return s};
 A('roof',extrude(arch(.86,.62),.1,.035,4),C.cream,0,.13,-.66);A('roof',extrude(arch(.68,.46),.03,.02,3),C.teal,0,.17,-.735);const cv=new THREE.CubicBezierCurve(new THREE.Vector2(-.77,.12),new THREE.Vector2(-.77,.46),new THREE.Vector2(-.46,.55),new THREE.Vector2(0,.55)),bp=[];for(let i=0;i<7;i++){const p=cv.getPointAt(i/6);bp.push([p.x,p.y]);if(i<6)bp.push([-p.x,p.y])}
 for(const[x,y]of bp)A('roof',ball(.045,10),0xfff4d8,x,.13+y,-.755,0,0,0,1,0,3+Math.round((x+.77)*8));clawIcon(S,'roof',0,.4,-.775,.62,C.amber,0,1,.7);for(const s of[-1,1])A('roof',extrude(star(.075,.036),.02,.012,2),C.cream,s*.4,.32,-.77,0,0,s*.2,1,0,1);
 for(let i=0;i<6;i++)A('roof',new THREE.SphereGeometry(.36,6,8,i/6*TAU,TAU/6,0,PI/2),[C.amber,C.teal,C.cream][i%3],0,.42,.12,0,0,0,[1,.9,1]);A('roof',cyl(.37,.37,.22,24),C.cream,0,.32,.12);A('roof',torus(.37,.04,24),C.red,0,.43,.12,PI/2);A('roof',ball(.055,10),C.red,0,.76,.12);A('roof',cyl(.02,.024,.28,10),C.brass,0,.88,.12,0,0,0,1,1);
 for(const s of[-1,1]){A('prop',extrude((()=>{const h=new THREE.Shape();h.moveTo(.03,-.035);h.bezierCurveTo(.2,-.15,.5,-.13,.52,0);h.bezierCurveTo(.5,.12,.2,.07,.03,.035);h.closePath();return h})(),.025,.014,2),s<0?C.red:C.amber,0,0,0,-PI/2+s*.0,s<0?PI:0,0)}A('prop',ball(.055,12),C.brass,0,.01,0,0,0,0,1,1);
 // sign: scalloped medal with the claw, readable from both sides
 {const s=new THREE.Shape(),n=12;for(let i=0;i<=n*8;i++){const a=i/(n*8)*TAU,r=.42+.03*abs(sin(a*n/2));s[i?'lineTo':'moveTo'](cos(a)*r,sin(a)*r)}A('sign',extrude(s,.07,.025,2),C.cream,0,0,0,0,0,0,1,0,1);A('sign',cyl(.35,.35,.15,36),C.red,0,0,0,PI/2,0,0,1,0,1);for(const z of[-.1,.1])clawIcon(S,'sign',0,.04,z,.86,C.yellow,0,1,.6)}
 // carriage, cable, claw
 A('car',rbox(.34,.11,.46,.04,3),C.teal,0,-.03,0);A('car',cyl(.06,.06,.05,14),C.brass,0,-.1,0,0,0,0,1,1);A('cable',cyl(.017,.017,1,8),C.dark,0,-.5,0);for(const x of[-.12,.12])for(const z of[-.16,.16])A('car',cyl(.05,.05,.03,12),C.dark,x,.02,z,PI/2,0,0,1,-1);
 A('hub',lathe([[0,-.09],[.09,-.09],[.13,-.05],[.135,0],[.1,.07],[.045,.1],[.045,.15],[0,.15]],22),C.steel,0,0,0,0,0,0,1,1);A('hub',torus(.13,.026,22),C.red,0,-.02,0,PI/2);
 for(const b of['p0','p1','p2']){A(b,ball(.042,10),C.brass,.1,0,0,0,0,0,1,1);A(b,tube([[.1,0,0],[.21,-.05,0],[.25,-.16,0],[.19,-.27,0],[.1,-.33,0]],.027,12),C.steel,0,0,0,0,0,0,1,1);A(b,ball(1,10),C.red,.095,-.335,0,0,0,.6,[.055,.036,.045])}
 // the heap: a dome full of balls, stars, dice, ducks, bears and rings
 A('heap',lathe([[.78,0],[.7,.08],[.45,.19],[.2,.25],[0,.26]].reverse(),20),0x7d3b5c,0,0,0,0,0,0,[1,1,.76]);const P=[C.red,C.teal,C.amber,0x3f8cf0,0xff86b6,0x7fc84a,C.cream,0xff8a3c];
 for(let i=0;i<34;i++){const r=.8*Math.sqrt((i+.4)/34),a=i*2.39996,x=cos(a)*r*.93,z=sin(a)*r*.66,y=.27*(1-r*r)+.05+R()*.05,c=P[i*5%8],c2=P[(i*5+3)%8],q=i%7,rx=R()*1.6-.8,ry=R()*TAU,rz=R()*1.6-.8;
  if(q===0){A('heap',ball(.115,12),c,x,y,z);A('heap',torus(.113,.016,16),c2,x,y,z,rx,ry,0,[1,1,1.6])}else if(q===1)A('heap',extrude(star(.14,.075),.05,.03,2),c,x,y+.02,z,rx-1,ry,rz);else if(q===2){A('heap',rbox(.17,.17,.17,.035,2),c,x,y,z,rx,ry,rz)}else if(q===3)duckInto(S,'heap',x,y,z,.42,ry,false);
  else if(q===4){const b=[0xb9743c,0xe7d2b0,0x8b93a8][i%3];A('heap',ball(.115,11),b,x,y,z);const fx=-sin(ry),fz=-cos(ry);for(const s of[-1,1]){A('heap',ball(.045,8),b,x+s*fz*.08,y+.09,z-s*fx*.08);A('heap',ball(.014,6),C.dark,x+fx*.1+s*fz*.04,y+.04,z+fz*.1-s*fx*.04)}A('heap',ball(.05,8),C.cream,x+fx*.085,y-.01,z+fz*.085)}
  else if(q===5){A('heap',torus(.09,.042,14),c,x,y,z,rx+.9,ry,0)}else A('heap',K.cap(.065,.1,9),c,x,y,z,rx,ry,rz+.8)}
 duckInto(S,'duck',0,-.16,0,1,0,true);
 const Q=new Soup(true);Q.keepUv=true;for(const s of[-1,1])Q.add('cage',rbox(.035,1.3,1.12,.015,2),0xffffff,s*.86,.66,0);Q.add('pane',rbox(1.64,1.3,.035,.015,2),0xffffff,0,.66,0);
 // the place without a machine: a rubber mat, and a folding board with the duck on it: "gone fishing"
 const F=new Soup(),B=new Soup();F.add('base',rbox(2.12,.04,1.72,.02,2),0x33404f,0,.02,0,0,0,0,1,-1);F.add('base',rbox(1.96,.02,1.56,.01,1),C.amber,0,.036,0,0,0,0,1,-1);F.add('base',rbox(1.84,.02,1.44,.01,1),0x2b3644,0,.042,0,0,0,0,1,-1);clawIcon(F,'base',0,.05,.06,1.35,C.cream,-1,0,.12,PI/2);for(const x of[-.66,.66])for(const z of[-.48,.48])F.add('base',torus(.15,.016,18),C.amber,x,.052,z,PI/2,0,0,1,-1);
 for(const s of[-1,1]){B.add('base',rbox(.56,.78,.035,.016,2),C.amber,0,.39,s*.13,-s*.3);B.add('base',rbox(.46,.5,.02,.01,2),C.cream,0,.43,s*.135,-s*.3);const p=(x,y,sx,sy,c)=>B.add('base',ball(1,12),c,x,y,s*(.29-y*.309),-s*.3,0,0,[sx,sy,.03]);p(0,.36,.14,.085,C.yellow);p(-.08*s,.47,.075,.07,C.yellow);p(-.165*s,.455,.045,.02,0xff7a2a);p(-.1*s,.485,.012,.014,C.dark);p(.12*s,.41,.05,.035,C.yellow)}
 // light: a column from the roof up to the sky, and a soft pool on the floor (v from 2 to 3)
 const beam=new THREE.CylinderGeometry(1,.5,27,28,1,true).translate(0,13.5+3.1,0),pool=new THREE.RingGeometry(.3,2.5,36,1).rotateX(-PI/2).translate(0,.07,0),pp=pool.attributes.position,pu=pool.attributes.uv;for(let i=0;i<pp.count;i++)pu.setXY(i,0,2+(Math.hypot(pp.getX(i),pp.getZ(i))-.3)/2.2);const n0=beam.attributes.position.count,bg=new THREE.BufferGeometry();
 for(const[k,s]of[['position',3],['normal',3],['uv',2]]){const a=new Float32Array((n0+pp.count)*s);a.set(beam.attributes[k].array);a.set(pool.attributes[k].array,n0*s);bg.setAttribute(k,new THREE.BufferAttribute(a,s))}bg.setIndex([...beam.index.array,...[...pool.index.array].map(i=>i+n0)]);
 return geo={paint:S.melt(),glass:Q.melt(),mat:F.melt(),board:B.melt(),beam:bg}}
const paint=()=>{const u={uT:{value:0},uMode:{value:0},uCol:{value:AMBER.clone()},uGlow:{value:.5}},m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36});m.name='prizebox';m.userData.u=u;m.customProgramCacheKey=()=>'prizebox';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vK;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vK;uniform float uT,uMode,uGlow;uniform vec3 uCol;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(vK.x,0.,1.)*.88;roughnessFactor=vK.x>.5?.26:vK.x<-.5?.82:.36;')
   .replace('#include <emissivemap_fragment>',`{float k=floor(vK.y+.5),i=k-3.;if(k==1.)totalEmissiveRadiance+=diffuseColor.rgb*.75;else if(k==2.)totalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4))),.6)*uCol*uGlow;
    else if(k>2.){float w=uMode<.5?pow(.5+.5*sin(uT*2.6-i*.8),3.):uMode<1.5?step(.5,fract(i*.25-uT*2.6)):uMode<2.5?.5+.5*sin(uT*11.):step(.5,fract(uT*2.4+i*.5));vec3 c=uMode<1.5?vec3(1.,.66,.24):uCol;diffuseColor.rgb*=mix(vec3(.62,.5,.36),c,w);totalEmissiveRadiance+=c*(.12+2.1*w);}}`)};return m};
let glassM=null,beamV=null;
const glassMat=()=>{if(glassM)return glassM;const m=glassM=new THREE.MeshStandardMaterial({color:0xe6f6ff,roughness:.06,transparent:true,depthWrite:false,opacity:.2});m.name='prizebox glass';m.customProgramCacheKey=()=>'prizeglass';m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vK;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vK;').replace('#include <opaque_fragment>','{float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5),q=vK.x*.9+vK.y*.55,s=smoothstep(.62,.63,q)-smoothstep(.74,.75,q)+smoothstep(.79,.8,q)-smoothstep(.83,.84,q);outgoingLight+=vec3(.75,.9,1.)*s*.12;diffuseColor.a=mix(.1,.62,f)+s*.13;}\n#include <opaque_fragment>')};return m};
const beamMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uCol:{value:AMBER.clone()},uT:{value:0},uA:{value:0}},
 vertexShader:'varying vec2 vU;varying float vF;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vF=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform vec3 uCol;uniform float uT,uA;varying vec2 vU;varying float vF;void main(){float a;if(vU.y>1.5)a=pow(clamp(3.-vU.y,0.,1.),2.2)*.55;else{float s=.8+.2*sin(vU.x*25.13+uT*.9)*sin(vU.x*43.98-uT*.6);a=pow(1.-vU.y,1.4)*smoothstep(0.,.03,vU.y)*pow(vF,2.)*s*.8;}a*=uA;gl_FragColor=vec4(uCol*a*.6,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});

// ---------- the guns: the ones the toys carry, already melted to one or two meshes by puppet.js and already on the graphics card's list
const guns={};let lender=null;
function gun(id){if(id in guns)return guns[id];const def=WEAPONS[id];let L=[];if(!def)return guns[id]=null;
 try{if(lender){const R=Object.create(Object.getPrototypeOf(lender));Object.assign(R,{gun:new THREE.Group(),gunM:[],gunT:null,far:false});R.setGun(def);L=R.gunM.slice()}}catch(e){lender=null;console.warn('prizebox: puppet guns',e.message)}
 if(!L.length&&(G.engine||!G.scene))try{const g=def.build(K);def.anim?.(g,{t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0},.016);L=K.bake(g).children.filter(o=>o.isMesh)}catch(e){console.warn('prizebox gun '+id,e.message)}
 if(!L.length)return guns[id]=null;const b=new THREE.Box3(),t=new THREE.Box3();for(const m of L){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();b.union(t.copy(m.geometry.boundingBox))}const s=b.getSize(new THREE.Vector3()),k=min(1.12/max(s.x,s.z),.62/s.y,2.6);
 return guns[id]={parts:L.map(m=>({g:m.geometry,m:m.material})),k,mid:b.getCenter(new THREE.Vector3()),h:s.y*k,tier:def.tier||0,d:s.x*k}}

const NONE=new THREE.BufferGeometry();NONE.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));
// ---------- one machine at one place
class Box{
 constructor(p,i){this.i=i;this.p=p;this.ry=p.ry||0;this.room=p.room;this.pos=new THREE.Vector3(p.x,p.y||0,p.z);this.fwd=new THREE.Vector3(-sin(this.ry),0,-cos(this.ry));this.state='off';this.t=0;this.k=0;this.id=this.gid=this.shown=this.who=null;this.fly=false;this.duckNow=false;this.cuts=[];this.cut=0;this.goes=0;
  this.fold=1;this.up=0;this.show=0;this.size=0;this.pane=0;this.grip=.5;this.x=0;this.z=0;this.L=.36;this.spin=0;this.press=0;this.jig=0;this.squash=0;this.sv=0;this.col=AMBER.clone();this.lift=null;this.dk=0;this.hop=0;this.turn=i;this.rat=0;this.gate=null}
 build(parent){const g=this.g=new THREE.Group(),B=this.b={},A=buildGeo();g.name='prizebox';g.position.copy(this.pos);g.rotation.y=this.ry;
  for(const n of BONE){const b=B[n]=new THREE.Bone();b.position.set(...REST[n])}for(const n of BONE)if(n!=='base')B[UNDER[n]||'base'].add(B[n]);for(let i=0;i<3;i++)B['p'+i].rotation.set(0,i*TAU/3+PI/2,0);g.add(B.base);
  this.m=paint();this.u=this.m.userData.u;const sk=new THREE.Skeleton(BONE.map(n=>B[n]),BONE.map(()=>new THREE.Matrix4())),I=new THREE.Matrix4(),far=new THREE.Sphere(new THREE.Vector3(0,2,0),2.9);
  const put=(geo_,mat)=>{const m=new THREE.SkinnedMesh(geo_,mat);m.bind(sk,I);m.boundingSphere=far;m.boundingBox=new THREE.Box3(new THREE.Vector3(-1.1,0,-1.1),new THREE.Vector3(1.1,4.4,.8));g.add(m);return m};
  this.body=put(A.paint,this.m);this.body.castShadow=this.body.receiveShadow=true;this.glass=put(A.glass,glassMat());this.glass.renderOrder=2;
  this.beam=new THREE.Mesh(A.beam,beamMat());this.beam.renderOrder=3;this.beam.position.copy(this.pos);this.beam.rotation.y=this.ry;this.hold=new THREE.Group();this.gm=[...Array(12)].map(()=>{const m=new THREE.Mesh(NONE,this.m);m.visible=false;m.castShadow=m.receiveShadow=true;this.hold.add(m);return m});g.add(this.hold);parent.add(g,this.beam);this.pose(0);return this}
 /** Hang another gun into the claw. Only two pointers change, nothing is built. */
 wear(id){this.gid=id;const o=id?gun(id):null;this.shown=o;if(!this.gm)return;this.gm.forEach((m,i)=>{const p=o?.parts[i];m.visible=!!p;if(p){m.geometry=p.g;m.material=p.m;m.position.copy(o.mid).multiplyScalar(-1)}})}
 to(s){this.state=s;this.t=0}
 say(state,more){bus.emit('z:box',{box:this,state,id:this.id,a:this.who,pos:this.pos,...more})}
 solid(on){if(on===this.on)return;this.on=on;this.gate?.set(on);const N=G.nav,id='prizebox'+this.i;try{if(on)N?.shut?.(id,{x:this.pos.x,y:this.pos.y,z:this.pos.z,w:W,d:D,h:H,ry:this.ry});else N?.open?.(id)}catch(e){console.warn('prizebox nav',e.message)}
  if(on)for(const a of G.actors){if(!a.alive)continue;const dx=a.pos.x-this.pos.x,dz=a.pos.z-this.pos.z,f=dx*this.fwd.x+dz*this.fwd.z,s=dx*this.fwd.z-dz*this.fwd.x,r=a.radius||.4;if(abs(f)>D/2+r||abs(s)>W/2+r||a.pos.y>this.pos.y+H||a.pos.y<this.pos.y-1)continue;
   if(a.side===HORDE){damage(a,1e5,{pos:a.pos.clone(),dir:new THREE.Vector3(0,-1,0),kind:'crush'});continue}      // whoever does not step aside: guests go flat, people get a push out of the way
   a.pos.addScaledVector(this.fwd,D/2+r+.05-f);a.vel.addScaledVector(this.fwd,5);a.vel.y=max(a.vel.y,2.5)}}
 come(fly){this.fly=fly;this.to('in');this.fold=1;this.up=fly?16:0;this.goes=USES();this.id=null;this.who=null;this.duckNow=false;this.wear(null);this.thud=false}
 go(fly){this.fly=fly;this.to('out');this.wear(null)}
 pay(a){this.who=a;this.paid=price();this.goes--;this.duckNow=this.goes<0&&!(Z.drops.sale>0)&&places.length>1;this.id=this.duckNow?null:draw(a);if(this.id){const l=last.get(a)||[];l.push(this.id);last.set(a,l.slice(-3))}
  const C=this.cuts;C.length=0;for(let t=.5;t<3.3;){C.push(t);const u=(t-.5)/2.8;t+=u<.4?lerp(.3,.085,u/.4):lerp(.085,.5,pow((u-.4)/.6,1.6))}C.push(3.4);this.cut=0;this.press=1;this.to('run');this.say('open',{cost:this.paid});bus.emit('z:buy',{a,what:'box',id:this.id,cost:this.paid});play('zbox.pop',{pos:this.pos});return true}
 may(a){return a===this.who||!this.who||!standing(this.who)||!G.actors.includes(this.who)||this.t>ALONE&&!a.bot}
 take(a){if(this.state!=='ready'||!this.id||!this.may(a))return false;const id=this.id,A=Z.parts?.armory;if(A?.give)A.give(a,id);else{if(a.reserve)delete a.reserve[id];giveWeapon(a,id)}
  this.lift={a,t:0};v1.copy(this.pos).addScaledVector(this.fwd,.4).y+=1.6;puff({pos:v1.clone(),n:20,colors:[this.col.getHex(),0xffe6b0,0xffffff],kind:'spark',size:.09,size2:.01,speed:5,spread:1,life:.45,gravity:6,drag:2,stretch:.6,glow:1.6});this.who=a;this.say('taken');this.id=null;this.to('taken');return true}
 // ---------- rules and clock
 step(dt,want){this.t+=dt;const t=this.t;switch(this.state){
  case'off':if(want)this.come(want==='fly');break;
  case'in':{const land=this.fly?1.5:.02;if(!this.thud&&t>=land){this.thud=true;this.solid(true);this.sv=-4.5;play('zbox.land',{pos:this.pos});if(this.fly)shakeNear(this.pos,.5);v1.copy(this.pos).y+=.15;puff({pos:v1.clone(),n:18,colors:[0xe8dcc6,0xc9bca6],kind:'puff',size:.35,size2:.9,speed:4,spread:1,life:.7,drag:3,jitter:.8});this.say('here')}
   if(this.fly&&!this.thud&&t%.4<dt)play('zbox.prop',{pos:this.pos});if(t>land+.7){this.to('open')}break}
  case'open':if(!want)this.go(false);break;
  case'run':{const C=this.cuts;while(this.cut<C.length&&t>=C[this.cut]){const end=this.cut===C.length-1;let id=this.id;if(!end){const N=Object.keys(WEAPONS);do id=pick(N);while(id===this.gid||id===this.id)}this.wear(id);this.pop=0;this.cut++;this.jig=1;if(end&&this.duckNow){this.dk=.01;this.sv=3}play('zbox.tick',{pos:this.pos,arg:end?1:this.cut/C.length*.6});this.say('swap',{id,last:end})}
   if(t%.27<dt&&t<3.4)play('zbox.rattle',{pos:this.pos});
   if(t>=RUN){if(this.duckNow){this.to('duck');this.honk=0;this.refund();this.say('gone')}else{this.to('ready');this.sv=3.5;v1.copy(this.pos).addScaledVector(this.fwd,.5).y+=1.75;puff({pos:v1.clone(),n:22,colors:[TIER[WEAPONS[this.id].tier].getHex(),0xffe6b0],kind:'star',size:.15,size2:.02,speed:4.5,dir:this.fwd.clone(),spread:.8,life:.7,gravity:5,drag:2,glow:1.4});this.say('ready')}}break}
  case'ready':{const a=this.who;if(a?.bot&&!a.isMe&&standing(a)&&t>1.3&&a.pos.distanceTo(this.pos)<7&&this.take(a))break;if(t>=TAKE){this.say('shut');this.id=null;this.to('back')}break}
  case'taken':if(t>.6){this.who=null;this.wear(null);this.to('open')}break;
  case'back':if(t>.7){this.who=null;this.wear(null);this.to('open')}break;
  case'duck':while(this.honk<3&&t>.15+this.honk*.55){this.honk++;this.hop=1;v1.copy(this.pos).addScaledVector(this.fwd,.7).y+=2;puff({pos:v1.clone(),n:5,colors:[0xffffff,0xffd02e],kind:'fluff',size:.12,size2:.05,speed:3,dir:this.fwd.clone(),spread:.7,life:1,gravity:2,drag:2})}if(t>2.3){this.who=null;this.go(true)}break;
  case'out':{const f=this.fly;if(this.on&&t>(f?.75:.1)){this.solid(false);if(f)v1.copy(this.pos).y+=.2,puff({pos:v1.clone(),n:16,colors:[0xe8dcc6],kind:'puff',size:.3,size2:.8,speed:5,spread:1,life:.6,drag:3,jitter:.7})}
   if(f&&t<1.9&&t%.4<dt)play('zbox.prop',{pos:this.pos});if(f&&!this.hole&&this.up>4){this.hole=true;v1.copy(this.pos).y+=5;puff({pos:v1.clone(),n:22,colors:[0xfff0d2,0xe5412f,0xffb52e,0x1c9fa6],kind:'chunk',size:.14,size2:.1,speed:5,dir:new THREE.Vector3(0,-1,0),spread:.9,life:1.6,gravity:11,drag:.6,bounce:true})}
   if(t>(f?2.6:.35)){this.hole=false;this.dk=0;this.to('off');if(f)moved(this)}break}}}
 refund(){const a=this.who,n=this.paid;if(!a||!n)return;const T=Z.parts?.tickets,s=stat(a),was=s.tickets;if(T?.give){T.give(a,n,'refund',this.pos.clone());s.tickets=was}else{a.tickets=(a.tickets||0)+n;bus.emit('z:tickets',{a,n,why:'refund',pos:this.pos.clone()})}}      // money back is not money earned
 // ---------- how it moves
 pose(dt){const g=this.g;if(!g)return;const s=this.state,t=this.t,b=this.b,on=s!=='off';g.visible=on;const T=G.time||0;
  const bu=this.beam.material.uniforms,lit=on&&s!=='in'&&s!=='out';bu.uA.value=damp(bu.uA.value,lit?(s==='ready'?1.35:s==='run'?.8:1):0,6,dt);this.beam.visible=bu.uA.value>.01;bu.uT.value=T+this.i*7;
  if(!on)return;const run=s==='run',ready=s==='ready',duck=s==='duck'||run&&this.dk>0;
  // light
  const tier=this.shown?.tier??WEAPONS[this.gid]?.tier??0,c=duck?RED:run||ready?TIER[tier]:AMBER;this.col.lerp(c,1-Math.exp(-14*dt));const u=this.u;u.uT.value=T+this.i;u.uCol.value.copy(this.col);bu.uCol.value.copy(this.col);u.uMode.value=duck?3:run?1:ready&&t>.0?(t<1.2||t>TAKE-2.5?2:1.6):0;u.uGlow.value=damp(u.uGlow.value,ready?1.15+.2*sin(t*6):run?.75:.42,8,dt);
  // squash spring, folding, flight
  this.sv+=(-this.squash*260-this.sv*13)*dt;this.squash=clamp(this.squash+this.sv*dt,-.28,.3);let want=0,pop=1;
  if(s==='in'){if(this.fly){const k=clamp(t/1.5,0,1);this.up=16*(1-k)*(1-k*.55)*(t<1.5?1:0);want=t<1.55?1:0}else pop=easeOutBack(clamp(t/.4,0,1)),want=0,this.fold=min(this.fold,1-clamp(t/.4,0,1))}
  else if(s==='out'){if(this.fly){want=1;const k=max(0,t-.95);this.up=k<.12?-.0:k*k*9.5}else pop=1-smooth(t/.35)}
  this.fold=damp(this.fold,want,want?7:9,dt);const f=this.fold;this.spin+=dt*(1.2+max(f*f*34,run?7:0));const fl=f*(this.up>.02?1:.4),rat=run?1:0;this.rat=damp(this.rat,rat*(t<3.3?1:.2),10,dt);
  b.base.position.y=this.up;b.base.scale.set(pop*(1-this.squash*.5),max(.02,pop*(1+this.squash)),pop*(1-this.squash*.5));b.base.rotation.set(sin(T*31)*.008*this.rat+sin(T*5+1)*.05*fl,sin(T*3)*.25*fl*(this.up>1?1:0),sin(T*37+this.i)*.013*this.rat+sin(T*6)*.06*fl);
  b.feet.scale.set(1,1-.35*f,1);b.feet.position.y=f*.12+(this.up>.1?sin(T*18)*.03:0);b.cage.scale.y=lerp(1,.1,f);b.roof.position.y=1.1+1.32*lerp(1,.1,f);b.roof.rotation.z=sin(T*41)*.01*this.rat;b.prop.rotation.y=this.spin;b.prop.scale.setScalar(1+f*1.1);
  b.heap.scale.set(1,(1-.72*f)*(1+.09*this.jig*sin(T*46)),1);this.jig=damp(this.jig,0,7,dt);this.press=damp(this.press,0,7,dt);b.btn.position.y=REST.btn[1]-.04*this.press+(s==='open'?.006*sin(T*5):0);
  this.pane=damp(this.pane,ready||s==='taken'&&t<.25||s==='duck'?1:0,10,dt);b.pane.scale.y=max(.015,(1-this.pane)*lerp(1,.1,f));
  const sg=1-smooth(f*2.2);b.sign.position.y=REST.sign[1]+sin(T*1.7+this.i)*.07;b.sign.rotation.y=T*1.1+this.i;b.sign.scale.setScalar(max(.001,sg*(ready?1.12+.06*sin(T*9):1)));
  // the claw: wanders when idle, hunts in the heap while it works, then lifts its prize to the open window
  let x=0,z=0,L=.36,gr=.5;if(s==='open'){x=.36*sin(T*.45+this.i);z=.12*sin(T*.31);L=.38+.03*sin(T*1.3);gr=.42+.1*sin(T*1.3)}
  else if(run){const k=t<.5?t/.5:1;if(t<3.4){x=.4*sin(t*5.6)*k;z=.17*sin(t*4.1+1)*k;L=.34+.17*pow(abs(sin(t*4.7)),2)*k;gr=.16+.3*max(0,cos(this.cutAge()*18))*Math.exp(-this.cutAge()*9);if(t<.5)gr=.6}else{const q=clamp((t-3.4)/.6,0,1);L=lerp(.8,.26,easeOutBack(q));gr=.06}}
  else if(ready){const q=clamp((t-2)/(TAKE-2),0,1);z=-.3;L=.26+.42*q*q+.012*sin(t*(3+q*14));gr=.06}else if(s==='duck'){z=-.34;L=.4+.05*sin(t*11)*Math.exp(-(t%.55)*5);gr=.1}else if(s==='back'){L=.86;z=-.05;gr=t>.45?.6:.06}
  const rate=run&&t<3.4?16:12;this.x=damp(this.x,x,rate,dt);this.z=damp(this.z,z,ready?6:rate,dt);this.L=damp(this.L,L,run?18:10,dt);this.grip=damp(this.grip,gr,20,dt);
  const cl=f>.35?.001:1,sway=clamp((x-this.x)*1.4,-.5,.5),y=b.roof.position.y-.08;b.car.position.set(this.x,y+.02,this.z);b.car.scale.setScalar(cl);b.cable.position.set(this.x,y,this.z);b.cable.scale.set(cl,cl*this.L,cl);b.cable.rotation.z=sway*.5;b.hub.position.set(this.x+sin(sway*.5)*this.L,y-this.L*cos(sway*.5),this.z);b.hub.rotation.set(0,sin(T*.9)*.3,sway);b.hub.scale.setScalar(cl);for(let i=0;i<3;i++)b['p'+i].rotation.z=this.grip;
  // the duck, squashed by its own honk
  this.dk=s==='duck'||run&&this.dk>0||s==='out'&&t<.3&&this.dk>0?damp(max(this.dk,.01),1,12,dt):s==='out'?damp(this.dk,0,14,dt):0;this.hop=damp(this.hop,0,6,dt);const dq=this.hop*sin(this.hop*9)*.3;b.duck.scale.set(max(.001,this.dk*(1+dq)),max(.001,this.dk*(1-dq)),max(.001,this.dk*(1+dq)));b.duck.rotation.set(this.hop*.25,sin(T*3)*.18-b.hub.rotation.y,0);
  // the gun
  const o=this.shown,h=this.hold;if(o){this.pop=min(1,(this.pop??1)+dt*(run?9:5));let k=o.k*(.55+.45*easeOutBack(this.pop))*(ready||s==='taken'?1.1:1);this.turn=run?this.turn+dt*9*(1-this.pop):damp(this.turn%TAU,0,4,dt);
   h.position.set(b.hub.position.x,b.hub.position.y-.31-o.h*.32,b.hub.position.z);h.rotation.set(0,PI/2-.0+.32*sin(T*1.6)+(run?this.turn:0),sway*.8,'YXZ');if(this.up)h.position.y+=this.up;
   if(this.lift){const l=this.lift;l.t+=dt;const q=clamp(l.t/.2,0,1),w=v3.copy(l.a.pos);w.y+=1.05*(l.a.scale||1);g.worldToLocal(w);h.position.lerp(w,q*q);k*=max(.01,1-q*.85);if(q>=1){this.lift=null;this.wear(null)}}
   h.visible=k>.02&&f<.3;h.scale.setScalar(k)}else h.visible=false}
 cutAge(){return this.cut?this.t-this.cuts[this.cut-1]:9}
 // ---------- what the button offers this person
 label(a){if(this.state==='open')return{text:Z.drops.sale>0?'Prize box: fire sale':'Prize box: a surprise gun',cost:price(),icon:'box'};if(this.state!=='ready'||!this.may(a))return null;
  const n=WEAPONS[this.id].name,full=(a.slots?.length||0)>=(a.carry||1),w=a.weapon?.def?.name;return{text:full&&w?`Take ${n}, leave ${w}`:`Take ${n}`,cost:0,icon:'gun',tier:WEAPONS[this.id].tier}}
 act(a){if(this.state==='open')return this.pay(a);return this.take(a)}
 free(){dropUse(this.use);this.solid(false);this.g?.removeFromParent();this.beam?.removeFromParent();this.beam?.material.dispose();this.m?.dispose();this.body?.skeleton.dispose()}}
function shakeNear(p,n){if(!shake)return;for(const s of G.seats){const a=s.actor;if(!a)continue;const d=a.pos.distanceTo(p);if(d<11)try{shake(n*(1-d/11),a)}catch{}}}

// ---------- all places together
let places=[],home=-1,wait=0,root=null,mats=null,boards=null,warm=null,warmT=0,flights=0;
/** All machines, one per place of the plan. state 'off' = nothing stands there now. */
export const boxes=places;
/** The place where the prize box is, or null while it flies: {pos,room,state,…}. */
export const where=()=>places[home]?.state==='off'?null:places[home]||null;
/** Has it moved at least once? (the fire sale only makes sense then) */
export const moves=()=>flights;
/** For helping bots: the machine they may use now, or null. keep = tickets they should have left afterwards. Then walk to .pos + .fwd and Z.parts.tickets.useBy(a,box.use). */
export function offer(a,keep=700){const t=a.tickets||0;let b=null,d=1e9;for(const q of places){if(q.state!=='open'||!reachable(q.pos))continue;const l=q.pos.distanceTo(a.pos);if(l<d){d=l;b=q}}if(!b||t<price()+(Z.drops.sale>0?0:keep))return null;
 const own=(a.slots||[]).map(id=>WEAPONS[id]?.tier||0);if(own.length>=(a.carry||1)&&min(...own)>=3)return null;for(const s of G.seats)if(s.actor&&standing(s.actor)&&s.actor.pos.distanceTo(b.pos)<3.5&&s.actor.tickets>=price())return null;return b}      // a person who stands there with enough tickets goes first
function moved(b){wait=2.5;flights++;const L=places.filter(q=>q!==b),near=L.filter(q=>reachable(q.pos));home=(near.length&&Math.random()<.75?pick(near):pick(L)).i}
export function start(){clear();const P=Z.plan?.boxes||[];if(G.level?.shrines)for(const s of G.level.shrines)s.off=true;if(!P.length)return;
 const gfx=!!G.engine;lender=G.actors.find(a=>a.puppet?.rig)?.puppet.rig||null;root=new THREE.Group();root.name='prizeboxes';(G.scene||root).add?.(root);
 P.forEach((p,i)=>{const b=new Box(p,i);places.push(b);b.gate=G.world?.gate?.(b.pos.x,b.pos.y,b.pos.z,W,H,D,b.ry)||null;b.on=true;b.solid(false);if(gfx)b.build(root);b.use=addUse({pos:b.pos.clone().addScaledVector(b.fwd,.75).setY(b.pos.y+1),r:2,hold:.25,kind:'box',box:b,label:a=>b.label(a),act:a=>b.act(a)})});
 home=Math.random()*min(3,P.length)|0;wait=0;flights=0;places[home].come(false);places[home].t=.5;if(!gfx)return;
 const A=buildGeo(),M=paint();mats=new THREE.InstancedMesh(A.mat,M,P.length);boards=new THREE.InstancedMesh(A.board,M,P.length);for(const m of[mats,boards]){m.receiveShadow=true;m.frustumCulled=false;root.add(m)}boards.castShadow=true;places.forEach((b,i)=>{mats.setMatrixAt(i,m4.compose(b.pos,q4.setFromAxisAngle(v1.set(0,1,0),b.ry),v2.set(1,1,1)));b.brd=-1});
 // every gun and one machine in every state are drawn once, tiny, behind the loading picture: nothing is new to the graphics card later
 warm=new THREE.Group();for(const id in WEAPONS)for(const p of gun(id)?.parts||[]){const m=new THREE.Mesh(p.g,p.m);m.scale.setScalar(.001);m.frustumCulled=false;m.castShadow=true;warm.add(m)}warm.position.copy(places[home].pos);warm.position.y+=1.4;root.add(warm);warmT=.4;boardsNow()}
function boardsNow(){if(!boards)return;let ch=false;for(const b of places){const k=b.state==='off'?1:0;if(k===b.brd)continue;b.brd=k;ch=true;boards.setMatrixAt(b.i,m4.compose(v1.copy(b.pos).addScaledVector(b.fwd,.1),q4.setFromAxisAngle(v2.set(0,1,0),b.ry+.35),v3.setScalar(k||1e-4)))}if(ch)boards.instanceMatrix.needsUpdate=true}
export function step(dt){if(!places.length)return;if(warm&&(warmT-=dt)<0){warm.removeFromParent();warm=null}
 const sale=Z.drops.sale>0;wait=max(0,wait-dt);
 for(const b of places){const main=b.i===home&&wait<=0;b.step(dt,main&&!sale?'fly':main||sale?'pop':null);b.pose(dt)}boardsNow()}
export function clear(){for(const b of places)b.free();places.length=0;last.clear();home=-1;wait=0;warm=null;mats?.dispose();boards?.dispose();mats?.material.dispose();mats=boards=null;root?.removeFromParent();root=null}
/** For the viewer and the book: arg = open | run | ready | duck | fold | mat, or ready:RayGun. */
export async function model(k,arg='open'){if(!Object.keys(WEAPONS).length)await(await import('../../weapons/index.js')).loadWeapons();const[s,id='RayGun']=String(arg).split(':'),out=new THREE.Group(),A=buildGeo();if(s==='mat'){out.add(new THREE.Mesh(A.mat,paint()),new THREE.Mesh(A.board,paint()));out.rotation.y=PI;return out}
 const b=new Box({x:0,y:0,z:0,ry:PI},0).build(out);b.fold=0;const go=(q,f)=>{for(let i=0;i<q*60;i++){b.t+=1/60;f?.();b.pose(1/60)}};b.beam.removeFromParent();
 if(s==='run'){b.id=id;b.cuts=[.5];b.cut=1;b.to('run');b.wear(id);go(1.9)}else if(s==='ready'){b.id=id;b.to('ready');b.wear(id);go(1.6)}else if(s==='duck'){b.to('duck');go(.35);b.hop=.5;go(.1)}else if(s==='fold'){b.fly=true;b.to('out');go(1.15)}else{b.to('open');go(1)}return out}
