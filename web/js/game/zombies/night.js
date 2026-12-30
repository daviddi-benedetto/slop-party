// The night: blue moonlight and warm lamps, never black. Gives every map its night sky, and runs the lamps: many glow, but only six real lights exist, and each person's picture borrows them for the lamps nearest to their eyes.
// Lamps come from L.lamps=[{x,y,z,color,power:bool,room,i:candela?,r:metres?}]; a map without any gets ten lanterns on its walls. After every step lamp.k (0..1) says how bright that lamp is now: let the bulb follow it.
import * as THREE from 'three';
import {Z,G,bus,standing} from './state.js';import {beforeView} from '../../fx/particles.js';import {LOOKS} from '../../fx/sky.js';import * as kit from '../../kit.js';import {clamp,smooth} from '../../util.js';
const POOL=6,EYES=64,LAMPS=96,V3=THREE.Vector3;

/* ---------- 1. The sky of each map at night ---------- */
// look: how the clouds take the moonlight (the clouds themselves are the day's, so they are not baked twice). mist: fog on the ground, only under the open sky. hemi: the light that is everywhere, cool from above, warmer from below, so round things look round without a lamp
const BASE={night:true,top:0x152d74,horizon:0x4a72ba,ground:0x2b3653,sun:{color:0xb4ccff,intensity:1.5},fog:{color:0x34569a,near:28,far:200},ambient:1,exposure:1.16,stars:1,moon:.075,
 mist:{color:0x7f9fdc,amount:.55,height:.8},hemi:{top:0x8fabf0,ground:0x6a5a78,k:1.5},look:{lit:[.30,.37,.56],shade:[.045,.07,.17]}};
const OWN={SlopPalace:{sun:{az:214,el:31},look:{amount:.46,high:.35,seed:14},mist:{amount:.7}},
 Castle:{horizon:0x4f7fb4,top:0x122e70},Suburb:{top:0x232b7a,horizon:0x6f74bd,fog:{color:0x44509a}},Stadium:{top:0x0f3078,horizon:0x4d86c4},
 NeonYard:{top:0x24246e,horizon:0x8a68b0,fog:{color:0x4c4a92},hemi:{top:0xa09bf0}},FrostLine:{top:0x123c80,horizon:0x6aa6cf,ground:0x5f7698,fog:{color:0x4a78ac},sun:{intensity:1.3},hemi:{k:1.25}}};
const over=(a,b)=>{const o={...a};for(const k in b||{})o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?over(a[k]||{},b[k]):b[k];return o};
/** The night version of a map's sky (engine.setSky reads it). md.night may override any field. Called before the map is built, so the six lights are there when the shaders are made. */
export function sky(md){const id=md.id,day=md.sky||{},L=LOOKS[id];let s=over(BASE,{sun:{az:day.sun?.az,el:day.sun?.el}});if(L)s=over(s,{id,look:{amount:L.amount,high:L.high,seed:L.seed}});
 s=over(over(s,OWN[id]),md.night);if(!L)s.id=id+':night';lights();return s}

/* ---------- 2. Six real lights and one soft fill ---------- */
let scene=null,pool=null,use=POOL,fill=null,lamps=[],halo=null,lanterns=null;
const _e=new V3(),_f=new V3(),_c=new THREE.Color(),_w=new THREE.Color();
function lights(){const S=scene||G.scene;if(!S)return;scene=S;
 if(!pool){pool=[];for(let i=0;i<POOL;i++){const l=new THREE.PointLight(0xffc27a,0,13,1.7);l.name='lamp'+i;l.position.set(0,-60,0);l.layers.enable(1);pool.push(l)}fill=new THREE.DirectionalLight(0x9a94ea,.4);fill.name='fill';fill.layers.enable(1);fill.position.set(.5,.75,.6)}
 use=({low:3,medium:4})[G.settings?.quality]||POOL;pool.forEach((l,i)=>i<use?l.parent!==S&&S.add(l):l.removeFromParent());S.add(fill,fill.target)}                    // fewer on the lower quality steps; fixed for the whole match
function dark(){for(const l of[...pool||[],fill,fill?.target])l?.removeFromParent()}
/** Which lamps light this person's picture. A lamp's share falls to nothing exactly when the seventh nearest catches up with it, so none ever pops. Runs before each view is drawn. */
const near=Array.from({length:POOL+1},()=>({l:null,d:1e9}));
function serve(seat){if(!Z.on||!pool||!lamps.length)return;const c=G.engine?.camera||seat.camera,N=seat.lamps||=Array.from({length:POOL},()=>({l:null,w:0,t:0})),now=G.time,dt=clamp(now-(seat.lampT??now),0,.1);seat.lampT=now;
 const e=c.matrixWorld.elements;_e.set(e[12],e[13],e[14]);_f.set(-e[8],-e[9],-e[10]);for(const n of near){n.l=null;n.d=1e9}
 const q=lamps[seat.lampN=((seat.lampN||0)+1)%lamps.length];q.seen[seat.i??0]=!G.world?.los||G.world.los(_e,q.p);                     // one look per picture: a lamp behind a wall counts as further away, or it would shine through
 for(const l of lamps){if(l.k<.02&&!l.want)continue;const dx=l.p.x-_e.x,dy=l.p.y-_e.y,dz=l.p.z-_e.z,r=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;let d=r-2*(dx*_f.x+dy*_f.y+dz*_f.z)/r+(l.seen[seat.i??0]?0:9);
  if(d>=near[use].d)continue;let i=use;while(i>0&&near[i-1].d>d){near[i].l=near[i-1].l;near[i].d=near[i-1].d;i--}near[i].l=l;near[i].d=d}
 const edge=Math.min(near[use].d,44);for(const s of N)s.t=0;
 for(let i=0;i<use;i++){const n=near[i];if(!n.l)continue;const t=clamp((edge-n.d)/3.5,0,1);let s=N.find(s=>s.l===n.l);if(!s){s=N.find((s,i)=>i<use&&s.w<.01&&!s.t);if(!s)continue;s.l=n.l;s.w=dt?0:t}s.t=t}
 for(let i=0;i<use;i++){const s=N[i],p=pool[i];s.w+=(s.t-s.w)*(1-Math.exp(-9*dt));if(!s.l){p.intensity=0;continue}p.position.copy(s.l.p);p.color.copy(s.l.now);p.distance=s.l.r;p.intensity=s.l.i*s.l.k*smooth(s.w);p.updateMatrixWorld()}}

/* ---------- 3. What the light says: power, rounds, trouble ---------- */
const mood={t:9,flick:0,dip:0,kind:'normal',mix:0,power:0,gloom:0};const TINT={boss:[new THREE.Color(0xff5a34)],pinata:[0xff6fb0,0x4fd6d0,0xffd84a,0x9a8bff].map(c=>new THREE.Color(c))};
/** Soft trembling, three times a second at most and never all lamps together: nobody at the sofa may get ill from it. */
const wave=(l,t)=>.5+.5*Math.sin(t*9+l.seed*40)*Math.sin(t*5.3+l.seed*17);
bus.on('z:flicker',e=>{mood.flick=Math.max(mood.flick,e?.t??1)});bus.on('z:roar',()=>{mood.flick=Math.max(mood.flick,1.6)});bus.on('z:slop',()=>{mood.dip=1});bus.on('z:trap',e=>{if(e.on)mood.dip=1});
bus.on('z:round',e=>{mood.t=0;mood.kind=e?.kind||'normal'});bus.on('z:clear',()=>{mood.kind='normal'});
bus.on('z:power',()=>{const known=Z.parts?.power&&new Set((Z.plan?.rooms||[]).map(r=>r.id));wake(Z.plan?.power,l=>!known?.has(l.room))});
bus.on('z:lit',e=>wake(null,l=>l.room===e.room));                          // power.js wakes the house room by room; lamps outside any room come at once
/** The switch is thrown: lamps come on one after the other, away from the switch. */
function wake(from,mine=()=>true){for(const l of lamps)if(l.power&&!l.want&&mine(l)){l.want=1;l.wait=from?Math.hypot(l.p.x-from.x,l.p.z-from.z)/24+l.seed*.25:l.seed*.35;l.age=0}}
/** Lights out (z:twist 'dark', the whole round): the lamps go one after the other, moon and sky sink, the eyes burn. A lamp wakes up again when somebody stands near it and dies down behind them. */
const HOLD=[6.5,11],folk=[];let sunk=false;
function held(l){let d=99;for(const a of folk){const q=Math.hypot(a.pos.x-l.p.x,a.pos.z-l.p.z)+Math.max(0,Math.abs(a.pos.y+2-l.p.y)-4);if(q<d)d=q}return 1-smooth((d-HOLD[0])/(HOLD[1]-HOLD[0]))}
/** The sky, the air, the mist and what shiny things reflect sink with it; at 0 everything is exactly as the map's sky asks (kept: the sky's own colours, and whose they are). */
const SKY=['uTop','uHor','uGround','uSunCol','uLit','uShade'],kept={def:null,c:SKY.map(()=>new THREE.Color())};
function sink(g){const E=G.engine,F=E?.haze?.uniforms,s=E?.skyDef;if(!F||!s?.night)return;if(!g&&!sunk)return;const U=E.sky?.u;if(U&&kept.def!==s){kept.def=s;SKY.forEach((k,i)=>kept.c[i].copy(U[k].value))}sunk=g>0;const d=1-.74*g;
 if(U)SKY.forEach((k,i)=>U[k].value.copy(kept.c[i]).multiplyScalar(d));F.get('uFog').value.set(s.fog?.color??s.horizon).multiplyScalar(d);if(s.mist)F.get('uMistCol').value.set(s.mist.color??0x8fb0e8).multiplyScalar(.6*d);if(!g)kept.def=null;
 if(E.scene&&E.envK)E.scene.environmentIntensity=E.envK*(1-.8*g);const e=G.fx?.horde?.edge;if(e){e.eyes.value=1+1.1*g;e.rim.value.w=RIM*(1-.1*g);e.own.value=.05+.01*g}if(halo)halo.material.uniforms.uDark.value=g;Z.gloom=g}
const RIM=.62;
/** How strong the round's opening swell is at second t: the lamps draw a breath, then rise above their usual strength and settle. */
const swell=t=>t>2.4?0:t<.35?-.7*smooth(t/.35):t<.9?-.7+1.1*smooth((t-.35)/.55):.4*(1-smooth((t-.9)/1.5));
export function step(dt){if(!lamps.length&&!pool)return;const t=G.time;mood.t+=dt;mood.flick=Math.max(0,mood.flick-dt);mood.dip=Math.max(0,mood.dip-dt*1.6);const tint=TINT[mood.kind];mood.mix=clamp(mood.mix+(tint?dt:-dt)/1.2,0,1);if(tint)mood.tint=tint;mood.power+=((Z.power?1:0)-mood.power)*(1-Math.exp(-1.4*dt));
 const sw=swell(mood.t),shake=Math.min(1,mood.flick*2),out=Z.on&&Z.twist==='dark'&&mood.t>.8?1:0;mood.gloom=clamp(mood.gloom+(out?dt/2.2:-dt/1.4),0,1);const gl=mood.gloom,sky=smooth(gl);if(gl>0){folk.length=0;for(const a of G.actors)if(!a.horde&&standing(a))folk.push(a)}
 for(const l of lamps){if(l.want&&l.wait>0)l.wait-=dt;else if(l.want)l.age+=dt;
  let k=!l.want||l.wait>0?0:l.age<.9?smooth(l.age/.9)*(.35+.65*wave(l,l.age*2.4)):1;                                                  // a tube that wakes up stutters
  if(k){k*=1+sw-.55*shake*wave(l,t)-.4*mood.dip;if(l.candle)k*=.9+.1*Math.sin(t*7+l.seed*50)*Math.sin(t*3.1+l.seed*9);else if(l.seed<.12&&(t*.13+l.seed*31)%1<.09)k*=.45+.55*wave(l,t)}
  if(gl>0){l.held+=(held(l)-l.held)*(1-Math.exp(-3.2*dt));const own=clamp(gl*1.9-l.seed*.9,0,1),die=own<1?smooth(own)*(.6+.4*wave(l,t)):1;k*=1-die*(1-l.held*.95)*.96}else l.held=1;      // each at its own moment, with one last tremble
  l.k=l.src.k=Math.max(0,k);l.now.copy(l.c);if(mood.mix>0&&mood.tint)l.now.lerp(mood.tint[(l.seed*97|0)%mood.tint.length],mood.mix*.6)}
 if(fill){const p=mood.power;fill.color.setHex(0x9a94ea).lerp(_w.setHex(0xffc792),p*.8);fill.intensity=(.45+.35*p)*(1-.75*sky)}
 G.engine?.nightMood?.((1+.3*Math.max(0,sw))*(1-.5*sky),(1+.12*sw+.16*mood.power)*(1-.8*sky));sink(sky);glows()}

/* ---------- 4. Halos: round every lamp, and in the eyes of far zombies ---------- */
function makeHalo(){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const n=LAMPS+EYES*2;for(const k of['iP','iC'])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage));g.instanceCount=0;
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uPx:{value:.002},uDark:{value:0}},
  vertexShader:`attribute vec4 iP,iC;uniform float uPx,uDark;varying vec2 u;varying vec3 c;void main(){u=position.xy;vec4 q=viewMatrix*vec4(iP.xyz,1.);float z=max(-q.z,.01),s=abs(iP.w),k=1.;c=iC.rgb;
   if(iP.w<0.){vec3 e=normalize(cameraPosition-iP.xyz);vec2 f=vec2(-sin(iC.a),-cos(iC.a));k=smoothstep(.05,.45,dot(e.xz,f))*smoothstep(mix(6.,1.5,uDark),mix(13.,5.,uDark),z)*(1.+.5*uDark);float w=max(s,uPx*z*3.2);k*=mix(1.,.8,step(s,w));s=w;}   // eyes: only from the front, only far away (near too when the lights are out), never smaller than three dots
   else{k=smoothstep(.5,2.5,z);q.xyz*=1.-min(.35/z,.5);s*=1.+z*.012;}
   c*=k;q.xy+=position.xy*s;gl_Position=k<.004?vec4(0.,0.,2.,1.):projectionMatrix*q;}`,
  fragmentShader:'varying vec2 u;varying vec3 c;void main(){float r=length(u);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(c*(exp(-r*r*14.)*.9+a*a*.22),1.);}'}));m.frustumCulled=false;m.renderOrder=6;m.name='night halos';m.visible=false;return m}
function glows(){if(!halo)return;const P=halo.geometry.attributes.iP,C=halo.geometry.attributes.iC,p=P.array,c=C.array;let n=0;
 for(const l of lamps){if(l.k<.03||n>=LAMPS)continue;const o=n*4;p[o]=l.p.x;p[o+1]=l.p.y;p[o+2]=l.p.z;p[o+3]=l.halo;c[o]=l.now.r*l.k*.8;c[o+1]=l.now.g*l.k*.8;c[o+2]=l.now.b*l.k*.8;c[o+3]=0;n++}
 let m=0;for(const z of Z.horde){if(!z.alive||m>=EYES||z.mode==='rise'&&z.modeT<.9)continue;m++;const h=z.headPos,s=z.scale||1,sy=Math.sin(z.yaw),cy=Math.cos(z.yaw),x=h?h.x:z.pos.x-sy*.22*s,y=h?h.y:z.pos.y+(z.eye||1.4*s),w=h?h.z:z.pos.z-cy*.22*s;
  for(let i=-1;i<2;i+=2){const o=n*4;p[o]=x+cy*.1*s*i;p[o+1]=y;p[o+2]=w-sy*.1*s*i;p[o+3]=-.09*s;c[o]=2.2;c[o+1]=1.15;c[o+2]=.22;c[o+3]=z.yaw;n++}}
 halo.geometry.instanceCount=n;halo.visible=n>0;if(n)for(const a of[P,C]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}
 const E=G.engine;halo.material.uniforms.uPx.value=1/Math.max(200,(E?.composer?.inputBuffer?.height||720))}

/* ---------- 5. Lanterns for maps that bring no lamps ---------- */
/** A brass and iron lantern. kind 'wall': on a bracket, back to the wall at z=0, hanging toward +Z; 'post': on a short wooden post. The glass is at userData.lamp. */
export function lantern(kind='wall'){const k=kit,g=new THREE.Group(),iron=k.mat(0x39404f,{rough:.5,metal:.55}),brass=k.mat(0xd9a441,{rough:.32,metal:.75}),glass=k.mat(0xffc46b,{glow:2.1,emissive:0xffa53d,rough:.4}),wood=k.mat(k.C.wood,{rough:.75}),wall=kind!=='post',b=new THREE.Group();
 b.add(k.mesh(k.lathe([[0,0],[.15,0],[.17,.02],[.17,.05],[.13,.075],[.12,.1]],24),brass,0,-.27),k.mesh(k.lathe([[.1,0],[.128,.05],[.135,.15],[.12,.26],[.095,.31]],20),glass,0,-.18),
  k.mesh(k.lathe([[.1,0],[.2,.0],[.205,.025],[.15,.07],[.09,.12],[.075,.17],[.035,.2],[0,.205]],24),iron,0,.12),k.mesh(k.torus(.045,.012,16),brass,0,.355),k.mesh(k.torus(.137,.011,28),brass,0,-.03,0,Math.PI/2));
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;b.add(k.mesh(k.tube([[.12,-.18,0],[.153,-.08,0],[.158,0,0],[.12,.13,0]],.011,10),iron,0,0,0,0,a))}
 if(wall){b.position.set(0,0,.4);g.add(k.mesh(k.rbox(.2,.42,.05,.02),wood,0,.36,.03),k.mesh(k.rbox(.1,.3,.03,.012),iron,0,.36,.065),k.mesh(k.tube([[0,.46,.07],[0,.52,.2],[0,.5,.34],[0,.4,.4]],.02,16),iron),k.mesh(k.tube([[0,.24,.07],[0,.34,.17],[0,.525,.25]],.014,12),iron));for(const y of[.25,.47])g.add(k.mesh(k.ball(.018,10),brass,0,y,.085))}
 else{b.position.set(0,1.62,0);g.add(k.mesh(k.cyl(.055,.075,1.34,12),wood,0,.67),k.mesh(k.cyl(.17,.2,.1,20),wood,0,.05),k.mesh(k.torus(.075,.016,20),iron,0,1.2,0,Math.PI/2))}
 g.add(b);const o=k.bake(g);o.userData.lamp=new V3(b.position.x,b.position.y-.03,b.position.z);return o}
/** Ten places spread over the map: on a wall 2.4 m above a floor people can reach; where there is none, a post beside the way. */
function hang(count=10){const N=G.nav,W=G.world,out=[];if(!N?.random||!W?.ray)return out;const C=[],o=new V3(),d=new V3(),K=Z.plan||{},busy=[...K.guns||[],...K.drinks||[],...K.boxes||[],...K.windows||[],...K.doors||[],...K.slop?[K.slop]:[]],free=h=>busy.every(b=>Math.hypot(b.x-h.x,b.z-h.z)>1.9||Math.abs(b.y-h.y)>4);       // not over a gun, a machine or a door
 for(let i=0;i<150;i++){const p=N.random();if(!p)continue;const a0=Math.random()*6.283;let hit=null;for(let j=0;j<8&&!hit;j++){const a=a0+j*.7854;d.set(Math.sin(a),0,Math.cos(a));o.set(p.x,p.y+2.4,p.z);const h=W.ray(o,d,3.2);if(!h||h.dist<.7||Math.abs(h.normal.y)>.15)continue;const n=h.normal,flat=y=>{o.set(h.point.x+n.x*.5,p.y+y,h.point.z+n.z*.5);const q=W.ray(o,d.set(-n.x,0,-n.z),.62);return q&&Math.abs(q.dist-.5)<.07};if(flat(2.1)&&flat(3))hit={x:h.point.x,y:p.y+2.4,z:h.point.z,ry:Math.atan2(n.x,n.z),wall:true};if(hit&&!free(hit))hit=null}
  C.push(hit||{x:p.x,y:p.y,z:p.z,ry:0,wall:false})}
 while(out.length<count&&C.length){let b=-1,bd=-1;for(let i=0;i<C.length;i++){let m=out.length?1e9:1;for(const q of out)m=Math.min(m,Math.hypot(C[i].x-q.x,(C[i].y-q.y)*1.5,C[i].z-q.z));m*=C[i].wall?1:.35;if(m>bd){bd=m;b=i}}if(bd<3&&out.length)break;out.push(C.splice(b,1)[0])}
 return out}
function putLanterns(){lanterns=new THREE.Group();lanterns.name='lanterns';const spots=hang(),M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new V3(0,1,0),one=new V3(1,1,1),out=[];
 for(const wall of[true,false]){const L=spots.filter(s=>s.wall===wall);if(!L.length)continue;const m=lantern(wall?'wall':'post'),at=m.userData.lamp;m.updateMatrixWorld(true);
  m.traverse(c=>{if(!c.isMesh)return;const I=new THREE.InstancedMesh(c.geometry,c.material,L.length);L.forEach((s,i)=>I.setMatrixAt(i,M.compose(new V3(s.x,s.y,s.z),q.setFromAxisAngle(up,s.ry),one).multiply(c.matrixWorld)));I.receiveShadow=true;I.computeBoundingSphere();lanterns.add(I)});
  for(const s of L){const p=at.clone().applyAxisAngle(up,s.ry);out.push({x:s.x+p.x,y:s.y+p.y,z:s.z+p.z,color:0xffb45e,power:false,i:13,candle:true})}}
 scene.add(lanterns);return out}

/* ---------- 6. The part ---------- */
export function init(S){scene=S||G.scene;beforeView(serve)}
export function start(){clearLamps();lights();if(!halo)halo=makeHalo();if(halo.parent!==scene)scene?.add(halo);const L=G.level;Object.assign(mood,{t:9,flick:0,dip:0,kind:'normal',mix:0,power:Z.power?1:0,gloom:0});sink(0);
 const list=L.lamps?.length?L.lamps:scene?putLanterns():[];
 lamps=list.slice(0,LAMPS).map((s,i)=>({src:s,p:new V3(s.x,s.y,s.z),c:new THREE.Color(s.color??0xffbe78),now:new THREE.Color(),i:s.i??15,r:s.r??13,halo:s.halo??.55,room:s.room,power:!!s.power,candle:!!s.candle,seed:(i*.618034+.13)%1,seen:[],want:s.power&&!Z.power?0:1,wait:0,age:9,k:0,held:1}));
 for(const l of lamps)l.now.copy(l.c);for(const s of G.seats){s.lamps=null;s.lampT=undefined}step(0)}
function clearLamps(){lanterns?.traverse(m=>m.isInstancedMesh&&m.dispose());lanterns?.removeFromParent();lanterns=null;lamps=[];if(halo){halo.geometry.instanceCount=0;halo.visible=false}for(const p of pool||[])p.intensity=0}
export function clear(){mood.gloom=0;sink(0);clearLamps();halo?.removeFromParent();dark();G.engine?.nightMood?.(1,1)}
/** For tests: the lamps and lights as they are now. */
export const peek=()=>({lamps,pool,fill,mood});export{serve as serveFor};
