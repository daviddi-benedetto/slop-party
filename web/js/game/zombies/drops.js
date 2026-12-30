// Power-ups: what falls out of zombies. Six moulded toys that float in golden light; whoever touches one takes it for everybody. Also the rules when one falls and what each does.
//   drop(id|null,pos) puts one down now (null = the next one from the bag: for a boss) · roll(pos) = one more knockout here, maybe something falls (ko() below does it for every knockout: do not call it as well)
//   lying = what floats now [{id,pos,t (s left),age}] · DROPS = name, words, colour, seconds · ICONS = small pictures as SVG text · Z.drops[id] = seconds left of what is running
import * as THREE from 'three';import * as kit from '../../kit.js';import {mergeGeometries} from '../../../vendor/addons/BufferGeometryUtils.js';
import {Z,G,bus,TEAM,V,team,standing,reachable} from './state.js';import {damage,kill} from '../combat.js';import {burst} from '../../fx/particles.js';import {rand,clamp,easeOut,easeOutBack,smooth} from '../../util.js';
/** time = seconds it runs (none: it happens at once). */
export const DROPS={insta:{id:'insta',name:'One Tap',text:'Every hit pops a zombie',color:0xff5a48,time:30},double:{id:'double',name:'Double Tickets',text:'Everything pays twice',color:0xffb52e,time:30},
 ammo:{id:'ammo',name:'Full Bags',text:'All your guns are full again',color:0x4db8ff},popper:{id:'popper',name:'Party Popper',text:'Every zombie bursts',color:0xff7fb6,tickets:400},
 boards:{id:'boards',name:'Handyman',text:'Every window is boarded up',color:0xffd84a,tickets:200},sale:{id:'sale',name:'Fire Sale',text:'The prize box is cheap and everywhere',color:0xff8a2b,time:30}};
const IDS=Object.keys(DROPS),LIFE=26,BLINK=6,EVERY=[20,30],FIRST=[12,18],MOST=4,TOUCH=1.05,HOVER=1.08,SHARE=.25,GLASS=.5,BOTS_WAIT=9;   // a bot leaves it to people for the first 9 s
export const lying=[];
let bag=[],last='',due=0,fell=0,moved=false,show=null,glass=false;const pops=[];

// ---------------------------------------------------------------- when one falls
/** Can this one do anything just now? Nothing useless falls. */
const useful=id=>!lying.some(d=>d.id===id)&&(id!=='sale'||moved&&Z.plan?.boxes?.length>0)&&(id!=='boards'||!!Z.plan?.windows?.some(w=>!(w.n>=6)))&&(id!=='ammo'||team().some(a=>(a.slots?.length||0)>1||a.slots?.[0]&&a.slots[0]!=='PewPistol'));
/** Each kind once, in a new order, then again: no long wait for your favourite, never the same twice in a row. */
function next(){for(let go=0;go<2;go++){const i=bag.findIndex(id=>id!==last&&useful(id));if(i>=0)return bag.splice(i,1)[0];bag=IDS.slice();for(let j=bag.length;j>1;){const k=Math.random()*j--|0;[bag[j],bag[k]]=[bag[k],bag[j]]}}return null}
const spread=()=>Math.max(rand(...EVERY),(Z.left||0)/MOST*rand(.75,1));                                        // big late rounds: the four are spread over the whole round
export function roll(pos,v=null){if(!Z.on||--due>0||fell>=MOST||lying.length>1)return null;
 if(v&&(v.mode==='window'||v.mode==='climb'||v.mode==='rise')||!reachable(pos)||floorAt(pos)===null)return null;     // nobody could get it there: the next knockout tries again
 const id=next();if(!id)return null;fell++;due=spread();return drop(id,pos)}
const floorAt=p=>{if(!G.world?.ground)return p.y;const y=G.world.ground(p.x,p.y+.6,p.z);return y==null||y<p.y-6?null:y};
export function drop(id,pos){if(!id)id=next()||'double';if(!DROPS[id])return null;last=id;const i=lying.findIndex(d=>d.id===id);if(i>=0)lying.splice(i,1);
 const y=floorAt(pos)??pos.y;lying.push({id,pos:V(pos.x,y+HOVER,pos.z),y,t:LIFE,age:0,spin:rand(6.28)});bus.emit('z:drop',{id,pos:V(pos.x,y+HOVER,pos.z)});return id}                       // fx/goo.js throws the golden sparks for z:drop and z:grab
export function ko(e){if(e.v?.horde&&e.a?.side===TEAM&&e.kind!=='popper')roll(e.v.pos,e.v)}

// ---------------------------------------------------------------- what they do
const pay=(a,n)=>{const g=Z.parts?.tickets?.give;if(g)g(a,n,'drop',a.pos);else a.tickets=(a.tickets||0)+n},big=z=>!!(z.boss||z.def?.boss||z.kind==='boss');
const DO={
 ammo(){const fill=Z.parts?.armory?.fillAmmo;for(const a of team()){if(a.out)continue;if(!fill?.(a,1)&&a.weapon&&a.stats?.mag){a.weapon.ammo=a.stats.mag;a.weapon.reload=-1}}},
 boards(a){Z.parts?.boards?.mendAll?.(a);for(const a of team())pay(a,DROPS.boards.tickets)},
 popper(a,d){for(const p of team())pay(p,DROPS.popper.tickets);
  // the toy leaps ahead of whoever took it, swells up to three times its size and goes off: everybody at the screen sees who did it
  const f=V(-Math.sin(a.yaw),0,-Math.cos(a.yaw)),eye=V(a.pos.x,a.pos.y+1.5,a.pos.z),hit=G.world?.ray?.(eye,f,5.2),far=Math.max(1.6,(hit?hit.dist:5.2)-1.2);show={t:0,from:d.pos.clone(),to:eye.addScaledVector(f,far).setY(a.pos.y+1.75),by:a,yaw:a.yaw,shot:false}}};
function take(d,a){lying.splice(lying.indexOf(d),1);const D=DROPS[d.id];if(D.time)Z.drops[d.id]=D.time;bus.emit('z:grab',{id:d.id,a,pos:d.pos.clone()});try{DO[d.id]?.(a,d)}catch(e){console.error('drop '+d.id,e.stack||e)}
 if(d.id!=='popper')ghosts.push({id:d.id,t:0,p:d.pos.clone(),spin:d.spin,a});
 burst({pos:d.pos,kind:'star',n:8,colors:[D.color,0xfff1d6],size:.11,speed:5,life:.9,gravity:8,bounce:true})}
const UP=V(0,1,0),ghosts=[];
function bang(){const{to:p,yaw}=show;for(const z of Z.horde)if(z.alive)pops.push({z,d:z.pos.distanceTo(p)});const far=Math.max(8,...pops.map(q=>q.d));for(const q of pops)q.t=.04+1.4*q.d/far;                   // a wave from here to the far end of the map
 const dir=V(-Math.sin(yaw)*.5,1,-Math.cos(yaw)*.5).normalize(),at=p.clone().addScaledVector(dir,.9);burst({pos:at,kind:'chunk',n:46,colors:[0xef4b3f,0xffd84a,0x4db8ff,0x41b86a,0xff7fb6,0xfafafa],size:[.05,.12],speed:[5,14],dir,spread:.42,life:2.2,gravity:7,drag:1.6,bounce:true,spin:9});
 burst({pos:at,kind:'star',n:14,colors:[0xffd23e,0xfff1d6],size:.16,speed:[6,12],dir,spread:.5,life:1.4,gravity:8,bounce:true});burst({pos:at,kind:'puff',n:9,colors:[0xffffff,0xffe3ee],size:.6,speed:5,dir,spread:.5,life:.9});burst({pos:p,kind:'ring',n:1,colors:[0xffe08a],size:1,size2:16,life:.7,glow:2,speed:0,dir:UP});cam?.shake?.(.7)}
function popping(dt){for(let i=pops.length-1;i>=0;i--){const q=pops[i];if((q.t-=dt)>0)continue;pops.splice(i,1);const z=q.z;if(!z.alive)continue;const c=V(z.pos.x,z.pos.y+z.height*.6,z.pos.z),dir=c.clone().sub(show?.to||c).setY(0);dir.lengthSq()>.01?dir.normalize():dir.set(0,1,0);
  if(big(z)){damage(z,Math.min(z.maxHp*SHARE,z.hp-1),{pos:c,dir,kind:'popper',knock:0});burst({pos:c,kind:'star',n:12,size:.2,speed:7,life:1})}else kill(z,{pos:c,dir,kind:'popper',knock:2})}}
/** One Tap: guests turn to glass. Their health is put aside, so the hit itself stays an ordinary hit (true numbers, one hit event, no giant damage for lifesteal or lightning to copy). Bosses keep theirs. */
function tap(on){if(!on&&!glass)return;glass=on;for(const z of Z.horde){if(!z.alive||big(z))continue;if(on){if(z.hp>GLASS){z.whole=Math.max(z.whole||0,z.hp);z.hp=GLASS}}else if(z.whole){z.hp=z.whole;z.whole=0}}}

// ---------------------------------------------------------------- the game
export function start(){reset();moved=false;bag=[];last='';due=rand(...FIRST)}
function reset(){lying.length=ghosts.length=pops.length=0;show=null;glass=false;fell=0;draw()}
bus.on('z:round',()=>{fell=0;if(due<1)due=rand(8,16)});bus.on('z:box',e=>{if(e.state==='gone')moved=true});bus.on('z:spawn',e=>{if(Z.drops.insta>0&&e.v)tap(true)});
export function step(dt){
 for(const id in Z.drops){if((id==='insta'||id==='double')&&Z.phase==='break'&&!(Z.left>0))continue;                   // nothing to shoot between rounds: their clock waits for you
  if((Z.drops[id]-=dt)<=0){delete Z.drops[id];bus.emit('z:dropend',{id})}}
 tap(Z.drops.insta>0);
 for(let i=lying.length-1;i>=0;i--){const d=lying[i];d.t-=dt;d.age+=dt;d.spin+=dt*1.7;if(d.t<=0){lying.splice(i,1);burst({pos:d.pos,kind:'puff',n:7,colors:[0xfff1d6,0xffe2a0],size:.3,speed:1.4,life:.6});continue}
  if(d.age<.35)continue;let who=null,bd=1e9;const nobody=!G.actors.some(a=>a.isMe&&standing(a)&&!a.out);for(const a of G.actors){if(a.side!==TEAM||!a.alive||a.out||a.horde||!a.isMe&&(a.down||d.age<BOTS_WAIT&&!nobody))continue;                    // somebody on the floor may crawl onto one
   const x=a.pos.x-d.pos.x,z=a.pos.z-d.pos.z,q=x*x+z*z,r=TOUCH+(a.radius||.4);if(q<r*r&&q<bd&&Math.abs(a.pos.y+.8-d.pos.y)<1.7){bd=q;who=a}}
  if(who)take(d,who)}
 for(let i=ghosts.length-1;i>=0;i--)if((ghosts[i].t+=dt/.38)>=1)ghosts.splice(i,1);
 if(show){show.t+=dt;if(!show.shot&&show.t>.42){show.shot=true;bang()}if(show.t>2.1&&!pops.length)show=null}
 popping(dt);clock.value+=dt;draw()}
export function clear(){tap(false);reset();bus.emit('z:dropend',{id:null})}

// ---------------------------------------------------------------- how they are drawn: one mesh per toy that is there, one for all the light
const clock={value:0},toys={},M4=new THREE.Matrix4(),TINT=new THREE.Color();let light=null,cam=null;
/** Everything in one material: colour, shine and glow sit in the corners. A warm rim makes the toy stand out at night. */
let paint=null;const skin=()=>{if(paint)return paint;paint=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:1,metalness:1,clearcoat:.55,clearcoatRoughness:.25});paint.onBeforeCompile=s=>{s.uniforms.uT=clock;
  s.vertexShader='attribute vec3 aS;varying vec3 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=aS;');
  s.fragmentShader='varying vec3 vS;uniform float uT;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vS.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.y;')
   .replace('#include <emissivemap_fragment>','{float rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=vColor.rgb*(.05+vS.z*.8)+vec3(1.,.6,.14)*rim*(.42+.14*sin(uT*3.));}')};paint.customProgramCacheKey=()=>'zdrop';return paint};
/** Melt a group of kit parts into one geometry with colour, shine and glow in its corners. */
function melt(g){g.updateMatrixWorld(true);const L=[];g.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const n of Object.keys(q.attributes))if(n!=='position'&&n!=='normal')q.deleteAttribute(n);q.applyMatrix4(o.matrixWorld);
  const m=o.material,n=q.attributes.position.count,c=new Float32Array(n*3),s=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=m.color.r;c[i*3+1]=m.color.g;c[i*3+2]=m.color.b;s[i*3]=m.roughness;s[i*3+1]=m.metalness;s[i*3+2]=m.emissiveIntensity*(m.emissive.r+m.emissive.g+m.emissive.b>0?1:0)}
  q.setAttribute('color',new THREE.BufferAttribute(c,3));q.setAttribute('aS',new THREE.BufferAttribute(s,3));L.push(q)});return kit.weld(mergeGeometries(L,false))}
const LIGHT_V=`attribute vec4 aP;varying vec2 vU;varying float vK,vA,vN;varying vec3 vC;uniform float uT;
void main(){vU=position.xy;vK=aP.x;vC=instanceColor;vA=instanceMatrix[0][0];float h=instanceMatrix[1][1],q=instanceMatrix[2][2];vec3 o=instanceMatrix[3].xyz;vec4 w;vN=1.;
 vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 if(aP.x<.5){vec3 c=o+vec3(0.,h,0.);w=vec4(c+normalize(c-cameraPosition)*.45+(R*position.x+U*position.y)*.95,1.);}
 else if(aP.x<1.5)w=vec4(o+vec3(position.x*.95,.035,position.y*.95),1.);
 else if(aP.x<2.5){vec3 s=normalize(vec3(R.x,0.,R.z));w=vec4(o+s*position.x*.42+vec3(0.,(position.y*.5+.5)*3.6,0.),1.);}
 else{float a=aP.y*6.283+uT*(.7+aP.z*.8),y=fract(aP.w+uT*(.16+aP.z*.12)),r=.36+.22*aP.z+.1*sin(uT*2.+aP.y*20.);vN=sin(y*3.1416);w=vec4(o+vec3(cos(a)*r,.05+y*2.1,sin(a)*r)+(R*position.x+U*position.y)*(.018+.03*aP.z)*(.6+.4*sin(uT*9.+aP.w*40.)),1.);}
 vec4 e=viewMatrix*w;vN*=smoothstep(.5,2.2,length(e.xyz));gl_Position=projectionMatrix*e;}`,
LIGHT_F=`varying vec2 vU;varying float vK,vA,vN;varying vec3 vC;uniform float uT;
void main(){float r=length(vU),k;vec3 gold=vec3(1.,.62,.14),c=gold;
 if(vK<.5){float a=atan(vU.y,vU.x),s=.5+.5*sin(a*7.+uT*.6)*sin(a*4.-uT*.4);k=pow(max(0.,1.-r),2.)*(.2+.3*s);}
 else if(vK<1.5){k=max(0.,1.-r);k=k*k*.55+.55*smoothstep(.07,0.,abs(r-.66-.05*sin(uT*3.)))+.2*smoothstep(.05,0.,abs(r-.86));c=mix(gold,vC,.12);k*=step(r,1.);}
 else if(vK<2.5){float y=vU.y*.5+.5;k=pow(max(0.,1.-abs(vU.x)),2.2)*pow(1.-y,1.6)*smoothstep(0.,.05,y)*.34;c=mix(gold,vC,.06);}
 else{k=smoothstep(1.,.1,r)*1.9;c=mix(vec3(1.,.86,.5),vC,.2);}
 gl_FragColor=vec4(c*k*vA*vN,1.);}`;
function lamp(n){const P=[],K=[];const quad=(...k)=>{for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){P.push(x,y,0);K.push(...k)}};quad(0,0,0,0);quad(1,0,0,0);quad(2,0,0,0);for(let i=0;i<12;i++)quad(3,i*.618%1,i*.37%1,i*.29%1);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aP',new THREE.Float32BufferAttribute(K,4));const m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms:{uT:clock},vertexShader:LIGHT_V,fragmentShader:LIGHT_F,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),n);
 m.setColorAt(0,TINT.set(0xffffff));m.frustumCulled=false;m.castShadow=m.receiveShadow=false;m.count=0;m.name='drop light';return m}
/** Light number i: floor point, height of the toy, how bright. */
function shine(L,i,x,y,z,h,a,color){M4.makeScale(a,h,1).setPosition(x,y,z);L.setMatrixAt(i,M4);L.setColorAt(i,TINT.set(color))}
export function init(scene){for(const id of IDS){const m=toys[id]=new THREE.Mesh(melt(BUILD[id](kit)),skin());m.name='drop '+id;m.visible=false;m.castShadow=false;m.receiveShadow=true;m.rotation.order='YXZ';scene?.add(m)}light=lamp(8);scene?.add(light);
 import('../camera.js').then(m=>cam=m).catch(()=>{})}                                                                // all six are built, compiled and sent to the graphics card behind the loading picture (engine.js upload)
const pose=(id,p,s,ry,rz=0,sy=1)=>{const m=toys[id];m.visible=s>.001;m.position.copy(p);m.rotation.set(0,ry,rz);m.scale.set(s/Math.sqrt(sy),s*sy,s/Math.sqrt(sy))};
function draw(){if(!light)return;for(const id of IDS)toys[id].visible=false;let n=0;
 for(const g of ghosts){const t=g.t,a=g.a;TMP.copy(g.p);TMP.y+=easeOut(t)*.9;if(a?.alive){TMP.x+=(a.pos.x-g.p.x)*t*.6;TMP.z+=(a.pos.z-g.p.z)*t*.6}pose(g.id,TMP,t<.3?1+t:1.3*(1-smooth((t-.3)/.7)),g.spin+t*9,0,1+.35*Math.sin(t*3.1))}
 for(const d of lying){const left=d.t,on=left>BLINK||Math.sin((BLINK-left)*(5+(BLINK-left)*1.6))>-.35,b=Math.min(1,d.age/.5),hop=d.age<.5?Math.sin(b*Math.PI)*.55-(1-b)*.3:0,bob=Math.sin(d.age*2.4)*.07,dim=on?1:.25;                    // pops up out of the zombie, then floats; near the end it blinks faster and faster
  TMP.copy(d.pos);TMP.y+=hop+bob;if(on)pose(d.id,TMP,Math.max(.02,easeOutBack(b)),d.spin,Math.sin(d.age*1.3)*.07,1+.22*Math.sin(b*9.4)*(1-b));
  if(n<8)shine(light,n++,d.pos.x,d.y,d.pos.z,TMP.y-d.y,b*dim*(1+.1*Math.sin(d.age*3)),DROPS[d.id].color)}
 if(show){const t=show.t,g=smooth(t/.4);TMP.lerpVectors(show.from,show.to,g);TMP.y+=Math.sin(g*Math.PI)*.5;const k=t-.42,wob=show.shot?Math.exp(-7*k)*Math.cos(k*26):0,s=(show.shot?3:1+2.2*g)*(t>1.4?1-smooth((t-1.4)/.5):1);if(!show.shot&&t>.28)TMP.x+=Math.sin(t*90)*.03;pose('popper',TMP,s,show.yaw+(1-g)*8,-.15,1-.32*wob)}
 light.count=n;light.instanceMatrix.needsUpdate=true;if(light.instanceColor)light.instanceColor.needsUpdate=true}
const TMP=V();

// ---------------------------------------------------------------- the six toys, about 60 cm, made to be read from every side
const BUILD={
 /** One Tap: the buzzer of a game show on a burst plate, with a fat 1 on the button. */
 insta(k){const{C}=k,g=k.group(),q=k.group();g.add(q);q.rotation.x=.82;q.position.y=-.02;
  q.add(k.mesh(k.extrude(k.star(.33,.25,11),.035,.014),k.plastic(C.orange),0,-.155,0,Math.PI/2),k.mesh(k.extrude(k.star(.27,.21,11),.03,.01),k.plastic(C.cream),0,-.12,0,Math.PI/2,0,.14));
  q.add(k.mesh(k.lathe([[0,-.12],[.205,-.12],[.222,-.105],[.222,-.07],[.205,-.055],[0,-.055]],40),k.plastic(C.charcoal)),k.mesh(k.lathe([[.21,-.06],[.205,-.03],[.182,.03],[.17,.05],[.16,.055],[0,.055]],40),k.plastic(C.amber)),k.mesh(k.torus(.166,.02,40),k.metal(C.gold),0,.055,0,Math.PI/2));
  q.add(k.mesh(k.lathe([[.148,.05],[.15,.1],[.146,.125],[.13,.158],[.1,.184],[.06,.2],[0,.206]],40),k.mat(C.red,{rough:.22,clear:.6})));for(let i=0;i<10;i++){const a=i/10*6.283;q.add(k.mesh(k.ball(.0155,12),i%2?k.glow(0xfff0b8,1.6):k.glow(0xffb52e,.9),Math.cos(a)*.2,-.008,Math.sin(a)*.2))}
  for(let i=0;i<4;i++){const a=i/4*6.283+.785;q.add(k.mesh(k.cyl(.013,.013,.012,10),k.metal(),Math.cos(a)*.222,-.087,Math.sin(a)*.222,0,-a,Math.PI/2))}
  const one=[[-.052,.028],[-.004,.075],[.024,.075],[.024,-.045],[.05,-.045],[.05,-.075],[-.05,-.075],[-.05,-.045],[-.016,-.045],[-.016,.028],[-.036,.012]];q.add(k.mesh(k.extrude(one,.03,.008),k.plastic(C.cream),0,.197,0,-Math.PI/2));return g},
 /** Double Tickets: two arcade tickets stuck together with far too much glue. */
 double(k){const{C}=k,g=k.group(),W=.27,H=.135,shape=()=>{const P=[],r=.017,n=6,st=2*H/n,bite=(x,y,a)=>{for(let j=0;j<6;j++){const w=a+j/5*Math.PI;P.push([x-Math.cos(w)*r,y+Math.sin(w)*r])}};for(let i=0;i<n;i++)bite(W,-H+st*(i+.5),-Math.PI/2);for(let i=0;i<n;i++)bite(-W,H-st*(i+.5),Math.PI/2);return[[-W,-H],[W,-H],...P.slice(0,n*6),[W,H],[-W,H],...P.slice(n*6)]};
  const two=(m)=>{const t=k.group(),R=.0165;t.add(k.mesh(k.tube([[-.046,.03,0],[-.036,.056,0],[0,.07,0],[.036,.055,0],[.042,.022,0],[.018,-.012,0],[-.02,-.042,0],[-.045,-.066,0]],R,20),m),k.mesh(k.cap(R,.09,12),m,0,-.068,0,0,0,Math.PI/2),k.mesh(k.ball(R,12),m,-.046,.03,0));t.scale.z=.8;return t};
  const ticket=(c,c2,dir)=>{const t=k.group(),ink=k.plastic(C.cream);t.add(k.mesh(k.extrude(shape(),.034,.01),k.plastic(c)));const f=k.group();f.position.z=dir*.028;f.rotation.y=dir<0?Math.PI:0;t.add(f);
   for(const y of[-.105,.105])f.add(k.mesh(k.rbox(.43,.013,.012,.005,1),k.plastic(c2),0,y,0));for(const x of[-.212,.212])f.add(k.mesh(k.rbox(.013,.2,.012,.005,1),k.plastic(c2),x,0,0));for(const x of[-.163,.163])f.add(k.mesh(k.extrude(k.star(.034,.016),.012,.004),k.metal(C.gold),x,0,.002));
   for(const r of[.785,-.785])f.add(k.mesh(k.cap(.0155,.075,12),ink,-.066,-.006,.004,0,0,r,[1,1,.8]));const n=two(ink);n.position.set(.052,0,.004);n.scale.multiplyScalar(1.08);f.add(n);return t};
  const a=ticket(C.amber,C.red,1),b=ticket(C.red,C.amber,-1);a.position.set(-.015,-.055,.032);a.rotation.z=.16;b.position.set(.02,.075,-.032);b.rotation.z=-.2;g.add(a,b);
  const glue=k.mat(0xf6fbff,{rough:.12,clear:1});for(const[x,y,r,l]of[[-.13,.115,.03,.05],[-.05,.125,.036,.11],[.045,.105,.03,.035],[.12,.085,.034,.085],[.2,.05,.026,.03]])g.add(k.mesh(k.ball(r*1.25,16),glue,x,y,0,0,0,0,[1.3,.8,1.35]),k.mesh(k.cap(r*.62,l,12),glue,x+.006,y-l*.55,.054,0,0,0,[1,1,.55]),k.mesh(k.ball(r*.78,14),glue,x+.006,y-l*1.06,.056,0,0,0,[1,1.1,.6]));return g},
 /** Full Bags: a canvas bag that hardly holds its brass bullets. */
 ammo(k){const{C}=k,g=k.group(),cloth=k.matte(C.blue),s=new THREE.Shape();s.moveTo(-.1,-.24);s.lineTo(.1,-.24);s.quadraticCurveTo(.165,-.24,.175,-.17);s.quadraticCurveTo(.215,-.05,.185,.06);s.lineTo(-.185,.06);s.quadraticCurveTo(-.215,-.05,-.175,-.17);s.quadraticCurveTo(-.165,-.24,-.1,-.24);
  g.add(k.mesh(k.extrude(s.getPoints(7).map(p=>[p.x,p.y]),.16,.045,4),cloth),k.mesh(k.rbox(.475,.075,.285,.034,4),k.matte(C.navy),0,.07,0),k.mesh(k.rbox(.4,.03,.21,.01),k.matte(C.black),0,.1,0));
  for(const f of[1,-1]){for(let i=0;i<9;i++)g.add(k.mesh(k.rbox(.027,.011,.008,.003,1),k.matte(C.cream),(i-4)*.047,.07,f*.144,0,0,0));
   g.add(k.mesh(k.cyl(.093,.093,.02,32),k.plastic(C.cream),0,-.09,f*.126,Math.PI/2),k.mesh(k.torus(.093,.012,32),k.plastic(C.amber),0,-.09,f*.134));                               // the badge: a bullet
   const b=k.group(k.mesh(k.cap(.027,.05,14),k.plastic(C.red),0,.022,0),k.mesh(k.cyl(.029,.029,.06,16),k.metal(C.gold),0,-.022,0),k.mesh(k.cyl(.035,.035,.012,16),k.metal(C.gold),0,-.056,0));b.position.set(0,-.09,f*.138);b.scale.z=.5;b.rotation.z=-.35*f;g.add(b);
   g.add(k.mesh(k.tube([[-.12,.05,f*.15],[-.135,-.02,f*.172],[-.085,-.005,f*.19],[0,.012,f*.196],[.085,-.005,f*.19],[.135,-.02,f*.172],[.12,.05,f*.15]],.015,26),k.matte(0xf0d9a8)));for(const x of[-.12,.12])g.add(k.mesh(k.torus(.021,.008,14),k.metal(C.gold),x,.068,f*.146))}
  const shell=(x,z,y,rx,rz,s,tip)=>{const b=k.group(k.mesh(k.lathe([[0,-.13],[.05,-.13],[.054,-.124],[.054,-.112],[.044,-.106],[.044,-.098],[.052,-.092],[.052,.035],[.045,.05],[0,.05]],22),k.metal(C.gold)),k.mesh(k.lathe([[.043,.045],[.044,.07],[.038,.108],[.022,.135],[0,.143]],22),k.plastic(tip)));b.position.set(x,y,z);b.rotation.set(rx,0,rz);b.scale.setScalar(s);g.add(b)};
  shell(-.125,.03,.17,.1,.34,1,C.red);shell(-.035,-.035,.215,-.1,.08,1.08,C.coral);shell(.065,.03,.2,.16,-.14,1,C.red);shell(.145,-.02,.165,-.05,-.42,.95,C.coral);shell(.01,.075,.155,.34,.03,.86,C.amber);shell(-.075,-.085,.15,-.36,.2,.85,C.red);shell(.09,-.08,.15,-.34,-.2,.86,C.amber);return g},
 /** Party Popper: a fat striped cone in the middle of its bang. */
 popper(k){const{C}=k,g=k.group(),q=k.group();g.add(q);q.rotation.z=-.3;q.position.set(-.03,-.05,0);const R=y=>.035+(y+.25)*.36,cols=[C.red,C.cream];for(let i=0;i<6;i++){const a=-.25+i*.058,b=a+.058;q.add(k.mesh(k.lathe([[R(a)-.006,a],[R(a)+.004,a+.007],[R(b)+.004,b-.007],[R(b)-.006,b]],36),k.plastic(cols[i%2])))}
  const T=.098;q.add(k.mesh(k.torus(R(T),.02,40),k.metal(C.gold),0,T,0,Math.PI/2),k.mesh(k.cyl(R(T)-.006,R(T)-.03,.03,32),k.matte(C.navy),0,T-.012,0),k.mesh(k.ball(.042,20),k.metal(C.gold),0,-.255,0));
  for(let i=0;i<5;i++){const a=i/5*6.283,y=-.03;q.add(k.mesh(k.extrude(k.star(.026,.012),.01,.003),k.plastic(C.amber),Math.sin(a)*(R(y)+.007),y,Math.cos(a)*(R(y)+.007),-.35,a,0))}
  q.add(k.mesh(k.tube([[0,-.29,0],[.012,-.315,.01],[-.01,-.34,0],[0,-.36,0]],.008,16),k.matte(C.cream)),k.mesh(k.torus(.034,.0115,24),k.plastic(C.amber),0,-.392,0));
  const curl=(a,c,len,out)=>{const P=[];for(let i=0;i<=16;i++){const t=i/16,r=.05+out*t,w=t*11,z=.03*Math.min(1,t*4);P.push([Math.cos(a)*r+Math.cos(w)*z,.08+len*t-.09*t*t,Math.sin(a)*r+Math.sin(w)*z])}q.add(k.mesh(k.tube(P,.0135,34),k.plastic(c)),k.mesh(k.ball(.0135,10),k.plastic(c),...P[16]))};
  [[.3,C.sky,.3,.17],[1.6,C.amber,.35,.12],[2.8,C.pink,.29,.18],[4,C.green,.33,.16],[5.2,C.coral,.36,.1]].forEach(a=>curl(...a));
  q.add(k.mesh(k.ball(.075,20),k.glow(0xffe08a,1.3),0,.1,0,0,0,0,[1,.7,1]));const bit=[C.red,C.sky,C.amber,C.green,C.pink,C.violet];for(let i=0;i<16;i++){const a=i*2.4,h=.17+(i*.618%1)*.2,r=.05+(i*.37%1)*.16;q.add(i%4?k.mesh(k.rbox(.042,.028,.011,.004,1),k.plastic(bit[i%6]),Math.cos(a)*r,h,Math.sin(a)*r,i,i*2,i*3):k.mesh(k.extrude(k.star(.034,.016),.013,.004),k.metal(C.gold),Math.cos(a)*r,h+.05,Math.sin(a)*r,.3,i*2,i))}return g},
 /** Handyman: a claw hammer with a smile, and the plank it is about to nail up. */
 boards(k){const{C}=k,g=k.group(),q=k.group();g.add(q);q.rotation.z=.3;q.position.set(.02,0,0);const st=k.metal(0xb9c4d2),dk=k.metal(0x76818f);
  q.add(k.mesh(k.lathe([[0,-.31],[.026,-.31],[.036,-.3],[.038,-.27],[.03,-.15],[.026,.02],[.03,.1],[.03,.2],[0,.2]],24),k.plastic(C.wood),0,0,0,0,0,0,[1,1,.85]));q.add(k.mesh(k.lathe([[.036,-.302],[.044,-.29],[.045,-.13],[.036,-.115]],24),k.plastic(C.coral),0,0,0,0,0,0,[1,1,.88]));for(let i=0;i<5;i++)q.add(k.mesh(k.torus(.044,.0065,24),k.plastic(C.red),0,-.27+i*.031,0,Math.PI/2,0,0,[1,.88,1]));
  q.add(k.mesh(k.rbox(.13,.14,.125,.034,3),st,0,.17,0),k.mesh(k.cyl(.036,.05,.05,24),dk,-.085,.17,0,0,0,Math.PI/2),k.mesh(k.lathe([[0,-.045],[.066,-.045],[.08,-.034],[.082,.0],[.082,.03],[.07,.045],[0,.045]],32),st,-.145,.17,0,0,0,Math.PI/2),k.mesh(k.torus(.082,.007,32),dk,-.14,.17,0,0,Math.PI/2),k.mesh(k.rbox(.05,.022,.075,.008),k.plastic(C.darkwood),0,.245,0));
  const cl=new THREE.Shape();cl.moveTo(0,.055);cl.quadraticCurveTo(.12,.06,.185,-.075);cl.quadraticCurveTo(.1,-.012,0,-.052);cl.closePath();const claw=cl.getPoints(8).map(p=>[p.x,p.y]);for(const z of[-.034,.034])q.add(k.mesh(k.extrude(claw,.028,.011,3),st,.055,.175,z,0,z*-3,0));
  for(const f of[1,-1]){const b=k.group();b.position.set(0,.17,f*.064);b.rotation.y=f<0?Math.PI:0;b.rotation.z=-.3*f;const ink=k.plastic(C.charcoal);b.add(k.mesh(k.cyl(.062,.062,.012,32),k.plastic(C.yellow),0,0,.002,Math.PI/2),k.mesh(k.torus(.06,.006,32),k.plastic(C.cream),0,0,.005));for(const x of[-.021,.021])b.add(k.mesh(k.ball(.0095,12),ink,x,.017,.009,0,0,0,[.85,1.35,.6]));b.add(k.mesh(k.tube([[-.032,-.008,.009],[-.02,-.026,.01],[0,-.033,.01],[.02,-.026,.01],[.032,-.008,.009]],.0058,20),ink));q.add(b)}
  const p=k.group();p.rotation.z=-.62;p.position.set(0,-.07,-.075);p.add(k.mesh(k.rbox(.56,.125,.05,.014),k.plastic(0xd9a45c)));for(const f of[1,-1]){for(const[y,x,l]of[[.034,-.05,.36],[.004,.07,.3],[-.03,-.03,.42]])p.add(k.mesh(k.rbox(l,.0075,.006,.003,1),k.matte(C.wood),x,y,f*.025));p.add(k.mesh(k.torus(.018,.0045,16),k.matte(C.wood),.12,.012,f*.0255,0,0,0,[1.5,1,1]));for(const x of[-.225,.225])for(const y of[-.028,.03])p.add(k.mesh(k.cyl(.0145,.0145,.014,14),k.metal(),x,y,f*.028,Math.PI/2))}g.add(p);return g},
 /** Fire Sale: a price tag that is burning and does not mind. */
 sale(k){const{C}=k,g=k.group(),fl=(s)=>{const f=new THREE.Shape();f.moveTo(0,-.3*s);f.bezierCurveTo(.2*s,-.3*s,.3*s,-.17*s,.27*s,0);f.bezierCurveTo(.26*s,.08*s,.22*s,.13*s,.225*s,.22*s);f.bezierCurveTo(.16*s,.18*s,.13*s,.14*s,.12*s,.09*s);f.bezierCurveTo(.12*s,.22*s,.06*s,.29*s,-.02*s,.37*s);f.bezierCurveTo(-.02*s,.28*s,-.07*s,.23*s,-.11*s,.16*s);f.bezierCurveTo(-.14*s,.2*s,-.15*s,.23*s,-.205*s,.27*s);f.bezierCurveTo(-.19*s,.17*s,-.28*s,.09*s,-.28*s,-.04*s);f.bezierCurveTo(-.29*s,-.19*s,-.18*s,-.3*s,0,-.3*s);return f.getPoints(6).slice(0,-1).map(p=>[p.x,p.y])};
  g.add(k.mesh(k.extrude(fl(1),.07,.03,4),k.mat(C.red,{rough:.3,clear:.6,glow:.35})),k.mesh(k.extrude(fl(.82),.1,.026,3),k.mat(C.orange,{rough:.3,clear:.6,glow:.6}),0,-.025,0),k.mesh(k.extrude(fl(.6),.13,.02,3),k.glow(C.yellow,.9),0,-.055,0));
  const t=k.group();t.position.y=-.06;t.rotation.z=.16;g.add(t);const tag=w=>{const s=new THREE.Shape(),a=.12*w,b=.145*w,c=.075*w;s.moveTo(-a+.02,-b);s.lineTo(a-.02,-b);s.quadraticCurveTo(a,-b,a,-b+.02);s.lineTo(a,c);s.lineTo(.05*w,b+.03);s.quadraticCurveTo(0,b+.05,-.05*w,b+.03);s.lineTo(-a,c);s.lineTo(-a,-b+.02);s.quadraticCurveTo(-a,-b,-a+.02,-b);return s.getPoints(4).slice(0,-1).map(p=>[p.x,p.y])};
  t.add(k.mesh(k.extrude(tag(1),.17,.012),k.plastic(C.red)),k.mesh(k.extrude(tag(.87),.19,.01),k.plastic(C.cream)));
  for(const f of[1,-1]){const b=k.group();b.position.z=f*.108;b.rotation.y=f<0?Math.PI:0;const ink=k.plastic(C.red);b.add(k.mesh(k.torus(.02,.009,24),k.metal(C.gold),0,.118,.002),k.mesh(k.cyl(.013,.013,.01,16),k.matte(C.black),0,.118,.001,Math.PI/2),k.mesh(k.cap(.0135,.15,12),ink,0,-.03,.006,0,0,-.6),k.mesh(k.torus(.027,.0125,24),ink,-.05,.02,.006),k.mesh(k.torus(.027,.0125,24),ink,.05,-.08,.006));t.add(b)}
  t.add(k.mesh(k.tube([[0,.118,.12],[.01,.19,.105],[.03,.25,.03],[.03,.25,-.03],[.01,.19,-.105],[0,.118,-.12]],.0085,24),k.matte(0xf0d9a8)));return g}};
/** For the viewer and the book: one toy in the game's own paint, without arg all six in two rows; 'light' adds the golden light. */
export function model(k=kit,arg){const [id,lit]=(arg||'').split('+'),one=i=>new THREE.Mesh(melt(BUILD[i](k)),skin()),g=new THREE.Group();if(BUILD[id])g.add(one(id));else IDS.forEach((i,n)=>{const m=one(i);m.position.set((n%3-1)*.78,n<3?.4:-.4,0);g.add(m)});
 if(lit){const L=lamp(1);L.count=1;g.children[0].position.y=HOVER;shine(L,0,0,0,0,HOVER,1,DROPS[id]?.color||0xffffff);g.add(L)}return g}

// ---------------------------------------------------------------- small pictures for the screen, 32 x 32
const ico=s=>`<svg class="sp-ico" viewBox="0 0 32 32" aria-hidden="true" stroke="#2e333d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
export const ICONS={
 insta:ico('<path fill="#ffb52e" d="M4 21h24l1.500 6.500h-27z"/><path fill="#ef4b3f" d="M6.500 21c0-9 3.500-15 9.500-15s9.500 6 9.500 15z"/><path fill="none" stroke="#fff1d6" stroke-width="3" d="M13.800 11.800L16.600 10v7.500"/>'),
 double:ico('<path fill="#ef4b3f" d="M7 5l22 4-2 10-22-4z"/><path fill="#ffb52e" d="M3 13.500h25V27H3v-4a2.800 2.800 0 0 0 0-5.500z"/><path fill="none" stroke-width="2.600" d="M9.500 18l4.500 5M14 18l-4.500 5M17.500 18.500c1.500-2 5-1.500 4.800.6-.2 1.700-3 2.400-4.800 4.400h5.200"/>'),
 ammo:ico('<path fill="#ffc53a" d="M7 14V8c0-3 1.500-5 3-5s3 2 3 5v6zM13 14V6.500C13 4 14.500 2 16 2s3 2 3 4.500V14zM19 14V8c0-3 1.500-5 3-5s3 2 3 5v6z"/><path fill="#2f7fea" d="M4.500 13h23l-1.500 14c-.2 1.500-1 2.500-2.500 2.500h-15c-1.500 0-2.300-1-2.500-2.500z"/><path fill="none" stroke="#fff1d6" d="M10 18c1.500 3.500 10.500 3.500 12 0"/>'),
 popper:ico('<path fill="#ef4b3f" d="M3.500 28.500L10 11.500l11 11z"/><path fill="none" stroke="#fff1d6" stroke-width="2.600" d="M8.300 18l6 6"/><path fill="none" stroke="#4db8ff" stroke-width="2.800" d="M15.500 14c0-4 4-3.500 3-8"/><path fill="none" stroke="#ffb52e" stroke-width="2.800" d="M19 17c4.500 1 4.500-3.500 9-2"/><circle cx="25" cy="7.500" r="2.600" fill="#ff7fb6"/>'),
 boards:ico('<path fill="#d9a45c" d="M2.500 22.500l24-6.500 1.800 6.500-24 6.500z"/><path fill="#ff7a59" d="M14 12h5v17h-5z"/><path fill="#c3cdd9" d="M5 4h14c5 0 8 2.500 9.500 8-3-2-6-2.500-9.500-2.500V13H5z"/><circle cx="14.500" cy="8.500" r="1.400" fill="#ffd84a"/>'),
 sale:ico('<path fill="#ff7a2e" d="M17 2c1 5 11 8 11 17.500C28 26 23 30 16 30S4 26 4 19.500C4 14 7 11.500 9 8.500c.7 2 1.500 3 3 3.500C12 8 14 5 17 2z"/><path fill="#fff1d6" d="M10.500 16.500L16 12l5.500 4.500V27h-11z"/><path fill="none" stroke="#ef4b3f" stroke-width="2.200" d="M18.500 18.500l-5 6M13.700 19h.1M18.300 24h.1"/>')};
