// Electricity: the big switch backstage that wakes the palace room by room, and the three traps you pay for (fairy light curtain, mirror ball on chains, pizza ovens). Off = drawn still, no work.
// Others read: Z.power · Z.lit (Set of room ids whose lamps are on, filled room by room) · Z.flares [{pos,color,k 0..1}] (where a trap glows) · danger(p) · a victim of a trap has v.trapT (G.time), v.trapKind, v.trapBy.
// Events: z:lever{a,pos} (the thunk) · 1 s of nothing · z:power{a} · z:lit{room} · z:trap{trap,on,a} · z:trapready{trap}
import {Z,G,bus,V,TEAM,RULES,addUse,dropUse,stat} from './state.js';import * as k from '../../kit.js';import {damage,shove,ignite} from '../combat.js';import {burst} from '../../fx/particles.js';import {clamp,smooth,rand,rng,TAU} from '../../util.js';
const {THREE,C}=k,PI=Math.PI,H=PI/2;
export const TIME={on:25,rest:45,dark:1,room:.45};                    // seconds: a trap runs, a trap rests, the silence after the thunk, from one room to the next
const PAY=()=>RULES.TRAP??20;                                         // tickets for a zombie that a trap knocked out, to whoever paid for the trap
const TEXT={zap:'Electric curtain',spin:'Mirror ball',oven:'Pizza ovens'},SKIN={zap:0x35689c,spin:0xa63d5c,oven:0xb5512f};
// ---------------------------------------------------------------- paint: every model is melted into one painted and one metal mesh with colours in its corners
const PAINT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5}),METAL=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.8});
/** Lamps: corner or instance colour that also shines, times u. */
const lampMat=(u,vc)=>{const m=new THREE.MeshStandardMaterial({vertexColors:vc,roughness:.35});m.onBeforeCompile=s=>{s.uniforms.uLamp=u;s.fragmentShader='uniform float uLamp;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*uLamp;')};m.customProgramCacheKey=()=>'zlamp';return m};
const GRID={value:.03},FULL={value:1.6},MAINS=lampMat(GRID,true),LED=lampMat(FULL,false);          // MAINS: glows with the electricity · LED: every instance its own brightness
const MAINS_TAG=k.glow(0xffffff,1.01);                                 // stand-in while modelling: "this part belongs to MAINS"; its colour comes from userData.c
const rb=(w,h,d,q)=>k.rbox(w,h,d,q,Math.max(w,h,d)>.45?2:1),ring=(R,q,n=24)=>new THREE.TorusGeometry(R,q,R<.2?6:8,R<.2?12:n);           // small parts get fewer corners
const lit=(g,c,...p)=>{const m=k.mesh(g,MAINS_TAG,...p);m.userData.c=c;return m};
function melt(root){root.updateMatrixWorld(true);const by=[[],[],[]],col=new THREE.Color();
 root.traverse(o=>{if(!o.isMesh)return;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const n of Object.keys(g.attributes))if(n!=='position'&&n!=='normal')g.deleteAttribute(n);g.applyMatrix4(o.matrixWorld);
  col.set(o.userData.c??o.material.color);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));by[o.material===MAINS_TAG?2:o.material.metalness>.5?1:0].push(g)});
 const out=new THREE.Group();by.forEach((L,i)=>{if(!L.length)return;const n=L.reduce((s,g)=>s+g.attributes.position.count,0),g=new THREE.BufferGeometry();for(const a of['position','normal','color']){const f=new Float32Array(n*3);let o=0;for(const q of L){f.set(q.attributes[a].array,o);o+=q.attributes[a].array.length}g.setAttribute(a,new THREE.BufferAttribute(f,3))}
  const m=new THREE.Mesh(k.weld(g),[PAINT,METAL,MAINS][i]);m.castShadow=i===0;m.receiveShadow=true;out.add(m)});return out}
const inst=(g,m,n,shadow)=>{const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=!!shadow;o.receiveShadow=true;o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);return o};
/** The same thing several times in the meshes of one melted group: many(group,n) -> {add to: root, set(i,Matrix4), done()}. */
function many(g,n,live){const L=g.children.map(m=>{const o=new THREE.InstancedMesh(m.geometry,m.material,n);o.castShadow=m.castShadow;o.receiveShadow=true;return o});return{L,set(i,m){for(const o of L)o.setMatrixAt(i,m)},done(){for(const o of L){o.instanceMatrix.needsUpdate=true;if(!live||!o.boundingSphere)o.computeBoundingSphere()}}}}
const screw=(x,y,z)=>k.mesh(k.cyl(.028,.03,.02,10),k.metal(C.gold),x,y,z,H);
// ---------------------------------------------------------------- models. Front = +Z, the wall is at z = -.1
/** The housing of the big switch, without the lever. Origin 1.4 m above the floor. */
function housing(){const g=new THREE.Group(),A=(...a)=>g.add(k.mesh(...a)),en=k.plastic(0x2c6a70),cream=k.matte(0xf0dcb4),br=k.metal(0xd9a23c),cu=k.metal(0xe07a3f),dk=k.matte(0x2b3038),red=k.plastic(0xd8412f),R=rng(4);
 A(rb(1.74,2.36,.16,.07),en,0,0,-.02);A(rb(1.5,2.1,.08,.05),cream,0,0,.06);A(rb(1.86,.14,.24,.05),en,0,1.2,.01);A(rb(1.86,.14,.24,.05),en,0,-1.2,.01);
 for(const x of[-.8,.8])for(const y of[-1.06,-.35,.35,1.06])g.add(screw(x,y,.07));
 for(let i=0;i<9;i++)A(k.extrude([[-.05,-.075],[.03,-.075],[.08,.075],[0,.075]],.02,.005),i%2?red:k.plastic(0xfff3d8),-.62+i*.155,-.95,.105);                                  // candy stripes along the bottom
 for(const x of[-.27,.27]){A(k.lathe([[0,0],[.14,0],[.14,.03],[.1,.05],[.13,.08],[.09,.11],[.11,.14],[.07,.17],[0,.17]],20),k.plastic(0xf7efe0),x,-.7,.1,H);for(const s of[-1,1])A(rb(.035,.24,.16,.012),cu,x+s*.045,-.66,.32);A(rb(.15,.1,.06,.015),cu,x,-.72,.27)                  // porcelain feet and copper jaws that wait for the blades
  A(k.lathe([[0,0],[.15,0],[.15,.03],[.11,.06],[.13,.1],[.08,.13],[0,.13]],20),k.plastic(0xf7efe0),x,.12,.1,H);for(const s of[-1,1])A(rb(.03,.2,.18,.012),br,x+s*.06,.12,.3)}
 A(k.cyl(.035,.035,.78,14),k.metal(0x8f9aa8),0,.12,.32,0,0,H);for(const s of[-1,1])A(k.ball(.055,12),br,s*.4,.12,.32);                                                      // the axle
 const bolt=[[.02,.2],[-.13,-.03],[-.02,-.03],[-.06,-.2],[.12,.05],[.01,.05],[.08,.2]];A(k.extrude(bolt.map(p=>[p[0]*1.25,p[1]*1.25]),.05,.014),k.plastic(C.amber),0,.72,.11);A(k.extrude(bolt.map(p=>[p[0]*1.55-.003,p[1]*1.45]),.03,.012),dk,0,.72,.095);
 for(const s of[-1,1]){A(k.lathe([[0,0],[.19,0],[.19,.05],[.165,.07],[.155,.05],[0,.05]],28),br,s*.5,.74,.09,H);g.add(lit(k.cyl(.155,.155,.012,24),0xffe2a0,s*.5,.74,.142,H));for(let i=0;i<7;i++){const a=-2.1+i*.7;A(rb(.012,.035,.008,.002),dk,s*.5+Math.sin(a)*.125,.74+Math.cos(a)*.125,.152,0,0,-a)}}   // two dials
 for(const [x,y] of[[-.62,.36],[.62,.36]]){A(rb(.2,.26,.05,.02),dk,x,y,.1);for(let i=0;i<4;i++)A(rb(.15,.018,.02,.006),k.metal(0x8f9aa8),x,y-.08+i*.052,.128)}
 for(const s of[-1,1])for(let i=0;i<3;i++){A(k.cyl(.05,.05,.14,14),k.plastic(0xf7efe0),s*.62,-.25-i*.17,.13,0,0,H);A(k.cyl(.056,.056,.03,14),cu,s*.62-.07,-.25-i*.17,.13,0,0,H);A(k.cyl(.056,.056,.03,14),cu,s*.62+.07,-.25-i*.17,.13,0,0,H)}                     // fuses
 [[-.6,0xd8412f],[-.38,0x2b3038],[-.14,0xe9b23a],[.14,0x2b3038],[.38,0x3d8fa8],[.6,0x2b3038]].forEach(([x,c],i)=>{const e=(R()-.5)*.5;A(k.tube([[x,1.22,-.02],[x,1.5,.02],[x+e*.6,2.1,-.02],[x*1.3+e,2.9,-.03],[x*1.5+e,3.9,-.05]],.045,20),k.plastic(c));A(k.cyl(.07,.075,.12,14),br,x,1.3,-.005)});     // the cables go up into the dark
 A(k.lathe([[0,0],[.13,0],[.14,.05],[.1,.09],[.1,.13],[0,.13]],20),br,0,1.27,.06);for(let i=0;i<4;i++){const a=i*H+.4;A(k.tube([[Math.cos(a)*.11,1.38,.06+Math.sin(a)*.11],[Math.cos(a)*.135,1.5,.06+Math.sin(a)*.135],[0,1.66,.06]],.011,10),br)}
 A(rb(.5,.17,.03,.02),k.plastic(0xe9b23a),0,-.42,.105);A(rb(.44,.115,.03,.015),dk,0,-.42,.115);for(let i=0;i<3;i++)A(k.extrude([[-.05,-.04],[.05,-.04],[0,-.095+.05]],.012,.003),k.plastic(0xe9b23a),0,-.375-i*.035,.135);                           // arrows: pull it down
 return melt(g)}
/** The lever, along +Y from its axle. */
function lever(){const g=new THREE.Group(),A=(...a)=>g.add(k.mesh(...a)),cu=k.metal(0xe07a3f),w=k.plastic(0xfff3d8),r=k.plastic(0xd8412f);
 for(const x of[-.27,.27]){A(rb(.045,.92,.11,.015),cu,x,.42,0);A(k.cyl(.075,.075,.09,18),k.metal(0x8f9aa8),x,0,0,0,0,H);A(k.cyl(.025,.025,.1,10),k.metal(C.gold),x,.7,0,0,0,H)}
 A(rb(.66,.13,.12,.035),k.plastic(0x2b3038),0,.86,0);A(k.cyl(.05,.06,.2,16),k.metal(0x8f9aa8),0,1,0);
 for(let i=0;i<7;i++)A(k.cyl(.075,.075,.1,20),i%2?w:r,-.3+i*.1,1.13,0,0,0,H);for(const s of[-1,1])A(k.ball(.1,18),r,s*.39,1.13,0);return melt(g)}
/** The box on the wall where you pay for a trap. */
function panel(kind){const g=new THREE.Group(),A=(...a)=>g.add(k.mesh(...a)),body=k.plastic(SKIN[kind]),cream=k.matte(0xf0dcb4),br=k.metal(0xd9a23c),dk=k.matte(0x2b3038);
 A(rb(.68,1.02,.18,.06),body,0,0,0);A(rb(.55,.4,.05,.04),cream,0,.25,.085);A(rb(.74,.07,.24,.03),body,0,.5,.02);for(const x of[-.28,.28])for(const y of[-.44,.42])g.add(screw(x,y,.09));
 A(k.lathe([[.1,0],[.175,0],[.175,.03],[.16,.05],[.12,.05],[.1,.03],[.1,0]],28),br,0,-.14,.08,H);A(k.cyl(.165,.165,.02,28),dk,0,-.14,.085,H);
 A(rb(.26,.09,.05,.02),br,0,-.4,.09);A(rb(.19,.022,.03,.008),dk,0,-.395,.108);A(rb(.13,.13,.008,.003),k.matte(0xf2a65a),.01,-.44,.118,-.25,0,.06);                                      // the slot, a ticket half swallowed
 A(k.tube([[.2,.52,0],[.2,.9,-.02],[.24,1.5,-.03],[.24,2.6,-.05]],.035,14),k.metal(0x8f9aa8));A(k.cyl(.055,.055,.09,12),br,.2,.56,0);A(rb(.14,.05,.04,.01),br,.235,1.6,-.05);
 if(kind==='zap'){A(k.tube([[-.22,.36,.12],[-.11,.3,.12],[0,.285,.12],[.11,.3,.12],[.22,.36,.12]],.012,18),dk);[C.red,C.amber,C.teal,C.blue,C.coral].forEach((c,i)=>{const x=-.18+i*.09,y=.325-.04*Math.cos(x*7);A(k.lathe([[0,-.1],[.022,-.085],[.03,-.055],[.02,-.02],[.014,0],[0,0]],12),k.plastic(c),x,y,.122)});A(k.extrude([[.01,.07],[-.05,-.01],[-.005,-.01],[-.025,-.075],[.045,.015],[.004,.015],[.03,.07]],.02,.006),k.plastic(C.amber),0,.15,.115)}
 if(kind==='spin'){A(k.cyl(.012,.012,.12,8),dk,0,.39,.12);A(k.ball(.1,14),k.mat(0xcfd9e6,{metal:.8,rough:.2,flat:true}),0,.25,.12);for(const s of[-1,1]){A(k.tube([[s*.09,.27,.13],[s*.15,.25,.13],[s*.2,.2,.13]],.01,8),br);A(k.ball(.038,10),k.mat(0xcfd9e6,{metal:.8,rough:.2}),s*.205,.18,.13)}A(k.mesh(ring(.17,.012,26),k.plastic(C.amber)).geometry,k.plastic(C.amber),0,.14,.115,1.25)}
 if(kind==='oven'){const f=(s,c,z)=>{const h=new THREE.Shape();h.moveTo(0,-.13*s);h.bezierCurveTo(.15*s,-.13*s,.12*s,.02*s,.07*s,.06*s);h.bezierCurveTo(.06*s,.02*s,.03*s,.05*s,.01*s,.16*s);h.bezierCurveTo(-.03*s,.08*s,-.13*s,.03*s,-.12*s,-.05*s);h.bezierCurveTo(-.11*s,-.12*s,-.05*s,-.13*s,0,-.13*s);A(k.extrude(h,.02,.008),k.plastic(c),0,.24,z)};f(1.05,C.red,.11);f(.72,C.orange,.13);f(.42,C.yellow,.15)}
 return melt(g)}
/** The frame of the curtain: header over the door and two stacks of porcelain. Origin on the floor under the middle; w = width of the door. */
function gateway(w){const g=new THREE.Group(),A=(...a)=>g.add(k.mesh(...a)),b=k.plastic(SKIN.zap),cr=k.plastic(0xfff3d8),br=k.metal(0xd9a23c),cu=k.metal(0xe07a3f),x1=w/2+.2,n=Math.round(w/.36);
 A(rb(w+.9,.36,.34,.09),b,0,3.72,0);A(rb(w+1,.07,.4,.03),br,0,3.92,0);A(rb(w+.7,.05,.37,.02),br,0,3.55,0);
 for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(w+.6)/n;A(k.cyl(.075,.075,.03,18),br,x,3.735,.17,H);g.add(lit(k.ball(.05,12),i%2?0xffb648:0xfff0c8,x,3.735,.2))}
 for(let i=0;i<=n;i++)A(k.lathe([[0,-.12],[.06,-.1],[.1,-.04],[.11,.03],[0,.03]],14),i%2?k.plastic(C.red):cr,(i-n/2)*w/n,3.5,.05,0,0,0,[1,1,.55]);                              // scalloped edge like a fairground stall
 for(const s of[-1,1]){A(rb(.36,.3,.36,.06),b,s*x1,.15,0);A(k.cyl(.15,.17,.06,20),br,s*x1,.32,0);for(let i=0;i<7;i++)A(k.lathe([[.05,0],[.07,0],[.145,.05],[.15,.09],[.09,.13],[.06,.34],[.05,.34]],20),i===3?k.plastic(C.red):cr,s*x1,.35+i*.4,0);A(k.cyl(.052,.052,2.9,12),cu,s*x1,1.85,0);A(k.ball(.13,18),cu,s*x1,3.28,0)}
 return melt(g)}
/** A mirror ball: rows of little flat tiles with gaps, each with its own shine. */
function mirrors(r,rows,R,A){A(k.ball(r*.965,22),k.metal(0x39424f));const T=[0xe8f0fa,0xc3d2e6,0xffffff,0x9fb2cc,0xf6dfb8,0xbfe0ea];
 for(let j=0;j<rows;j++){const p=(j+.5)/rows*PI,n=Math.max(4,Math.round(TAU*Math.sin(p)*rows/PI)),h=r*PI/rows*.88,w=TAU*r*Math.sin(p)/n*.88;
  for(let i=0;i<n;i++){const a=i/n*TAU,g=new THREE.PlaneGeometry(w,h),m=k.mesh(g,k.metal(T[R()*6|0]),0,0,0);m.position.setFromSphericalCoords(r*1.004,p,a);m.lookAt(m.position.clone().multiplyScalar(2));m.rotateX((R()-.5)*.09);m.rotateY((R()-.5)*.09);A(m)}}}
function discoball(){const g=new THREE.Group(),A=(a,...b)=>g.add(a.isMesh?a:k.mesh(a,...b)),br=k.metal(0xd9a23c);mirrors(.62,17,rng(3),A);
 A(k.lathe([[0,.6],[.22,.58],[.24,.64],[.14,.7],[.1,.8],[.05,.84],[0,.84]],22),br);A(ring(.07,.022,16),br,0,.9,0);A(ring(.66,.05,36),br,0,0,0,H);for(let i=0;i<12;i++)A(k.ball(.04,8),k.plastic(C.red),Math.cos(i*TAU/12)*.7,0,Math.sin(i*TAU/12)*.7);return melt(g)}
const ARM=3.55,HUB=.62;                                               // length of a chain, and how far from the middle it starts
/** One chain with a small mirror ball, along +X from its hook. */
function chain(){const g=new THREE.Group(),A=(a,...b)=>g.add(a.isMesh?a:k.mesh(a,...b)),st=k.metal(0xb9c4d2);for(let i=0;i<20;i++)A(ring(.062,.02,12),st,.08+i*.158,0,0,i%2?H:0,0,0,[1.35,1,1]);
 const b=new THREE.Group();mirrors(.27,9,rng(9),(a,...q)=>b.add(a.isMesh?a:k.mesh(a,...q)));b.position.x=ARM-.05;g.add(b);A(k.cyl(.09,.13,.1,16),k.metal(0xd9a23c),ARM-.34,0,0,0,0,H);A(ring(.29,.03,26),k.plastic(C.red),ARM-.05,0,0,0,H);return melt(g)}
/** The motor under the ceiling and the brass ring in the floor; hy = height of the ceiling over the floor. */
function ballroom(hy){const g=new THREE.Group(),A=(...a)=>g.add(k.mesh(...a)),br=k.metal(0xd9a23c),b=k.plastic(SKIN.spin);A(k.lathe([[0,0],[.62,0],[.62,-.1],[.5,-.16],[.5,-.5],[.42,-.6],[.16,-.64],[.12,-.75],[0,-.75]],30),b,0,hy,0);A(ring(.51,.04,32),br,0,hy-.2,0,H);A(ring(.5,.03,32),br,0,hy-.47,0,H);for(let i=0;i<8;i++)A(rb(.07,.2,.05,.02),br,Math.cos(i*TAU/8)*.5,hy-.33,Math.sin(i*TAU/8)*.5,0,-i*TAU/8+H);
 A(k.lathe([[4.45,0],[4.75,0],[4.74,.022],[4.46,.022],[4.45,0]],72),br);A(k.lathe([[4.12,0],[4.4,0],[4.4,.014],[4.12,.014],[4.12,0]],72),k.matte(0x7e2f48));return melt(g)}
/** One pizza oven, mouth toward +Z, back against nothing: a brick belly with an iron door that drops open. */
function oven(){const g=new THREE.Group(),A=(...a)=>g.add(k.mesh(...a)),R=rng(12),pl=k.matte(0xe2c9a0),dk=k.matte(0x1c1a1c),br=k.metal(0xd9a23c),BR=[0xb5512f,0xc9663d,0x9c4329,0xd27a4c],brick=(w,h,d,...p)=>A(rb(w,h,d,.018),k.matte(BR[R()*4|0]),...p);
 A(rb(1.08,.62,.96,.05),pl,0,.31,0);A(rb(1.16,.1,1.04,.03),k.matte(0x6f6a72),0,.66,0);const s=new THREE.Shape();s.moveTo(-.52,0);s.lineTo(-.52,.32);s.absarc(0,.32,.52,PI,0,true);s.lineTo(.52,0);A(k.extrude(s,.78,.05),pl,0,.7,-.02);
 A(rb(.62,.36,.05,.02),dk,0,.3,.47);for(const [x,y] of[[-.17,.2],[.02,.2],[.2,.2],[-.08,.33],[.11,.33]]){A(k.cyl(.085,.085,.2,12),k.matte(0x7a4a2c),x,y,.44,H);A(k.cyl(.07,.07,.21,12),k.matte(0xd9a873),x,y,.44,H)}                                             // fire wood below
 const m=new THREE.Shape();m.moveTo(-.33,0);m.lineTo(-.33,.22);m.absarc(0,.22,.33,PI,0,true);m.lineTo(.33,0);A(k.extrude(m,.06,.01),dk,0,.74,.4);
 for(let i=0;i<9;i++){const a=PI*(i+.5)/9;brick(.17,.13,.13,Math.cos(a)*.42,.96+Math.sin(a)*.42,.45,0,0,a)}for(const q of[-1,1])for(let i=0;i<2;i++)brick(.17,.12,.13,q*.42,.78+i*.13,.45);
 for(let i=0;i<16;i++){const y=.1+(i%4)*.15,q=i<8?1:-1;brick(.03,.12,.24,q*.55,y,-.3+(i%8>>2)*.42+(i%2)*.1)}for(let i=0;i<5;i++)brick(.22,.11,.04,-.42+i*.21,.55,.485);
 A(k.cyl(.15,.17,.12,18),br,0,1.58,-.12);A(k.cyl(.12,.12,1.7,18),k.metal(0x6d7785),0,2.4,-.12);for(const y of[1.95,2.7])A(ring(.125,.022,18),br,0,y,-.12,H);A(k.cone(.24,.16,18),k.metal(0x6d7785),0,3.34,-.12);
 return melt(g)}
/** The iron door of an oven, hinged at its lower edge. */
function hatch(){const g=new THREE.Group(),A=(...a)=>g.add(k.mesh(...a)),s=new THREE.Shape();s.moveTo(-.34,0);s.lineTo(-.34,.23);s.absarc(0,.23,.34,PI,0,true);s.lineTo(.34,0);A(k.extrude(s,.035,.01),k.metal(0x4b525e),0,0,0);A(k.cyl(.028,.028,.4,12),k.plastic(C.red),0,.42,.07,0,0,H);for(const x of[-.17,.17])A(k.cyl(.018,.018,.08,8),k.metal(0xd9a23c),x,.42,.04,H);for(const x of[-.2,.2])A(rb(.07,.4,.02,.008),k.metal(0xd9a23c),x,.2,.03);for(const y of[.14,.2,.26])A(rb(.2,.022,.02,.008),k.matte(0x1c1a1c),0,y,.03);return melt(g)}
const bulbGeo=()=>k.lathe([[0,-.075],[.03,-.066],[.046,-.035],[.04,.0],[.02,.03],[.02,.05],[0,.05]],7);
// ---------------------------------------------------------------- the machines of one game
let rig=null;const M4=new THREE.Matrix4(),M5=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=V(),S=V(1,1,1),E=new THREE.Euler(),K=new THREE.Color(),D=V(),ONE=V(1,1,1),HUE=[0xff2a1c,0xffa010,0x0fc9a0,0x2a7dff,0xff5fa0].map(c=>new THREE.Color(c)),Yx=V(0,1,0);
const GREEN=new THREE.Color(0x3fe06a),AMBER=new THREE.Color(0xffa41f),RED=new THREE.Color(0xff3325),DARK=new THREE.Color(0x20242a),HOT=new THREE.Color(0xff8a2b);
const put=(o,i,x,y,z,s=1)=>{M4.compose(P.set(x,y,z),Q.identity(),S.setScalar(s));o.setMatrixAt(i,M4)};
/** Point of a trap: u along the door, y up, n across, in the world. */
const at=(T,u,y,n,out)=>out.set(T.t.x+u*T.c+n*T.s,T.t.y+y,T.t.z-u*T.s+n*T.c);
const ceiling=t=>{const h=G.world?.ray?.(V(t.x+.3,t.y+2.5,t.z+.3),Yx,20);return h?h.dist+2.5:9};
/** Builds everything for a plan. Called behind the loading picture. */
function build(plan){const root=new THREE.Group(),R={plan,root,T:[],leds:null,sw:null,dome:[],swing:-.38,vel:0,pull:-1,flick:0};root.name='zpower';const n=(plan.power?1:0)+plan.traps.length*13+plan.traps.filter(t=>t.kind==='spin').length*24+plan.traps.filter(t=>t.kind==='oven').length*10;
 const L=R.leds=inst(new THREE.SphereGeometry(1,10,6),LED,Math.max(1,n),false);let li=0;for(let i=0;i<L.count;i++){L.setColorAt(i,DARK);M4.makeScale(0,0,0);L.setMatrixAt(i,M4)}root.add(L);
 const led=(m,x,y,z,s,sz=s)=>{M4.compose(P.set(x,y,z).applyMatrix4(m),Q.setFromRotationMatrix(m),S.set(s,s,sz));L.setMatrixAt(li,M4);return li++};
 if(plan.power){const p=plan.power,g=new THREE.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=(p.ry||0)+PI;g.add(housing());const a=new THREE.Group();a.position.set(0,.12,.32);a.add(lever());g.add(a);const nd=[-1,1].map(s=>{const h=k.mesh(rb(.018,.13,.012,.004).translate(0,.045,0),PAINTRED,s*.5,.74,.165);h.castShadow=false;g.add(h);return h});root.add(g);g.updateMatrixWorld(true);R.sw={g,a,nd,lamp:led(g.matrixWorld,0,1.47,.06,.085),pos:V(p.x,p.y,p.z),jaw:V(0,-.62,.36).applyMatrix4(g.matrixWorld),out:V(0,0,1).transformDirection(g.matrixWorld)}}
 for(const t of plan.traps){const T={t,c:Math.cos(t.ry||0),s:Math.sin(t.ry||0),state:'ready',left:0,by:null,tick:0,run:0,f:0,flare:{pos:V(t.x,t.y+1.6,t.z),color:t.kind==='oven'?0xff8a2b:t.kind==='zap'?0x9fd0ff:0xffe0b0,k:0},g:new THREE.Group()},b=t.panel;root.add(T.g);
  const pg=new THREE.Group();pg.position.set(b.x,b.y,b.z);pg.rotation.y=(b.ry||0)+PI;pg.add(panel(t.kind));root.add(pg);pg.updateMatrixWorld(true);T.dome=led(pg.matrixWorld,0,-.14,.115,.092,.06);T.clock=li;for(let i=0;i<12;i++){const a=i*TAU/12;led(pg.matrixWorld,Math.sin(a)*.218,-.14+Math.cos(a)*.218,.095,.02)}T.panel=V(b.x,b.y,b.z);
  T.g.position.set(t.x,t.y,t.z);T.g.rotation.y=t.ry||0;KIND[t.kind]?.build(T,led,L);R.T.push(T)}
 L.instanceMatrix.needsUpdate=true;L.instanceColor.needsUpdate=true;return R}
const PAINTRED=k.plastic(0xd8412f);
// ---------------------------------------------------------------- what a trap does to a body
const BASE=v=>v.maxHp/Math.max(1,v.def?.hp||1);                        // the health of a plain guest this round: big ones last longer by themselves
/** share of a plain guest's health to zombies, `man` health to people (they always keep a little). */
function hurt(T,v,share,man,dir,o={}){if(!v.alive||v.down||v.out)return;const z=v.horde;let n=z?share*BASE(v):Math.min(man,(v.hp-4)/(v.stats?.taken||1));v.trapT=G.time;v.trapKind=T.t.kind;v.trapBy=T.by;if(z&&o.stun)v.stun=Math.max(v.stun||0,o.stun);
 if(!(n>0)){if(o.throwBy)shove(v,dir,o.throwBy,o.up);return}damage(v,n,{a:null,def:null,dir:dir.clone(),kind:z?o.kind||'trap':'trap',knock:o.knock??.15,throwBy:o.throwBy,up:o.up})}
/** Everybody (zombies, people, bots) inside the box of a trap; f(v). */
function inside(T,f){const w=T.t.w/2,d=T.t.d/2;for(const v of G.actors.slice()){if(!v.alive)continue;const x=v.pos.x-T.t.x,z=v.pos.z-T.t.z,u=x*T.c-z*T.s,n=x*T.s+z*T.c;if(Math.abs(u)<w+.1&&Math.abs(n)<d+(v.horde?.25:0)&&v.pos.y<T.t.y+3.2&&v.pos.y+v.height>T.t.y)f(v,u,n)}}
const STR=13,BUL=10,ZN=.52;                                            // strings, bulbs on each, how far in front of the wall the curtain hangs
const KIND={
 zap:{build(T){const w=T.t.w,b=T.bulbs=inst(bulbGeo(),LED,STR*BUL,false),r=T.wires=inst(k.cyl(.014,.014,1,6).translate(0,-.5,0),PAINT_DARK,STR,false);T.g.add(gateway(w));for(const q of[...T.g.children])q.position.z=ZN;T.g.add(b,r);for(let i=0;i<STR*BUL;i++)b.setColorAt(i,K.copy(HUE[i*2%5]).multiplyScalar(.12));T.f=0;this.draw(T,0)},
  /** f: 0 = pulled up under the header like a garland, 1 = down to the floor. */
  draw(T,dt){const w=T.t.w,b=T.bulbs,r=T.wires,t=G.time||0;for(let i=0;i<STR;i++){const f=clamp(T.f*1.5-Math.abs(i-(STR-1)/2)/STR,0,1),q=f<1?1-(1-f)**2*Math.cos(f*7):1,x=(i-(STR-1)/2)*(w-.1)/STR,len=.42+2.85*q,sw=T.f*.05;
    M4.makeScale(1,len,1).setPosition(x,3.46,ZN);r.setMatrixAt(i,M4);for(let j=0;j<BUL;j++){const n=i*BUL+j,d=(j+.6)/BUL;put(b,n,x+Math.sin(t*2.2+i*1.7+j*.35)*sw*d+(1-q)*Math.sin(n*2.4)*.07,3.44-len*d,ZN+Math.cos(t*1.9+i*2.3)*sw*d+(1-q)*Math.cos(n*1.7)*.06,1.75)}}
   b.instanceMatrix.needsUpdate=r.instanceMatrix.needsUpdate=true},
  glow(T,on){const b=T.bulbs,t=G.time;for(let i=0;i<STR*BUL;i++)b.setColorAt(i,K.copy(HUE[i*2%5]).multiplyScalar(on?.62+.4*Math.sin(t*23+i*2.1)*Math.sin(t*7+i):Z.power?.22:.1));b.instanceColor.needsUpdate=true},
  run(T,dt){this.draw(T,dt);this.glow(T,true);if((T.arc=(T.arc||0)-dt)<=0){T.arc=rand(.07,.2);const s=Math.random()<.5?-1:1,a=at(T,s*(T.t.w/2+.2),rand(.6,3.2),ZN,V()),b=at(T,Math.random()<.35?-s*(T.t.w/2+.2):rand(-1.8,1.8),rand(.3,3.1),ZN,V());bus.emit('tracer',{from:a,to:b,def:null,a:null,chain:true});if(Math.random()<.3)burst({pos:b,n:4,kind:'spark',colors:[0xffffff,0x9fd0ff],speed:4})}
   if((T.tick-=dt)>0)return;T.tick=.12;inside(T,(v,u,n)=>{if(!v.horde&&G.time-(v.zapT??-9)<.45)return;v.zapT=G.time;const p=V(v.pos.x,v.pos.y+v.height*rand(.35,.9),v.pos.z);bus.emit('tracer',{from:at(T,clamp(u+rand(-.8,.8),-1.9,1.9),rand(1.4,3.2),ZN,V()),to:p,def:null,a:null,chain:true});
    if(v.horde){v.vel.x*=.35;v.vel.z*=.35}else shove(v,D.set(T.s*Math.sign(n||1),0,T.c*Math.sign(n||1)),4,1.2);burst({pos:p,n:3,kind:'spark',colors:[0xffffff,0x9fd0ff,0xffe08a],speed:5});hurt(T,v,.3,12,D.set(Math.random()-.5,.2,Math.random()-.5).normalize(),{kind:'chain',stun:.35})})},
  stop(T){this.glow(T,false)}},
 spin:{build(T,led){const hy=T.hy=ceiling(T.t);T.g.add(ballroom(hy));T.w=0;T.a=.5;T.top=hy-1.95;T.y=T.top;const c=T.cable=k.mesh(k.cyl(.03,.03,1,8).translate(0,.5,0),PAINT_DARK);T.ball=new THREE.Group();T.ball.add(discoball());T.g.add(c,T.ball);T.arms=many(chain(),3,true);for(const o of T.arms.L){o.boundingSphere=new THREE.Sphere(V(),HUB+ARM+.4);T.ball.add(o)}
   T.lamps=li0(led,T,24,i=>[Math.cos(i*TAU/24)*4.6,.02,Math.sin(i*TAU/24)*4.6,.055]);
   const tab=T.tab=new Float32Array(3*72*4),o=V(T.t.x,T.t.y+2.1,T.t.z);for(let j=0;j<3;j++)for(let i=0;i<72;i++){const a=i*TAU/72,e=[-.18,.22,.75][j];D.set(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));const h=G.world?.ray?.(o,D,26),d=(h?h.dist:14)-.06;tab.set([D.x*d,2.1+D.y*d,D.z*d,1],(j*72+i)*4)}
   T.fl=inst(new THREE.CircleGeometry(.2,6),FLECK,54,false);T.fl.receiveShadow=false;T.fl.visible=false;T.g.add(T.fl);this.draw(T,0)},
  draw(T,dt){T.ball.position.y=T.y;T.ball.rotation.y=T.a;T.cable.position.y=T.y+.88;T.cable.scale.y=Math.max(.01,T.hy-.7-T.y-.88);const lift=Math.atan(T.w*T.w*.55),dr=H-Math.min(lift,H-.055);for(let i=0;i<3;i++)T.arms.set(i,M4.makeRotationY(i*TAU/3).multiply(M5.makeTranslation(HUB,0,0)).multiply(M5.makeRotationZ(-dr)));T.arms.done()},
  /** Spins up under the ceiling, then drops to chest height; at the end the other way round. */
  run(T,dt,end){const t=T.run,goal=end?0:4.7;T.w+=clamp(goal-T.w,-3.2*dt,5*dt);const down=end?0:smooth((t-.85)/.55);T.dn=(T.dn||0)+clamp(down-(T.dn||0),-dt*.9,dt*3);const y=T.top+(1.86-T.top)*T.dn;if(!end&&T.dn>=1&&!T.hit){T.hit=1;bus.emit('z:thud',{pos:T.flare.pos})}T.y=y+(T.hit&&!end?Math.exp(-(t-1.4)*5)*.18*Math.sin((t-1.4)*22):0);const was=T.a;T.a+=T.w*dt;this.draw(T,dt);
   T.fl.visible=!end;if(!end){const k0=clamp(t-1,0,1);for(let i=0;i<54;i++){const j=i%3,a=((T.a*.35*(j===1?-1:1)+i*2.399)/TAU%1+1)%1*72,i0=a|0,f=a-i0,p=(j*72+i0)*4,q=(j*72+(i0+1)%72)*4,B=T.tab;P.set(B[p]+(B[q]-B[p])*f,B[p+1]+(B[q+1]-B[p+1])*f,B[p+2]+(B[q+2]-B[p+2])*f);M4.lookAt(D.set(0,2.1,0),P,Yx);Q.setFromRotationMatrix(M4);M4.compose(P,Q,S.setScalar(k0*(.7+.5*Math.sin(i*5))));T.fl.setMatrixAt(i,M4)}T.fl.instanceMatrix.needsUpdate=true}
   if(end||T.dn<.9)return;const hub=T.t.y+T.y;
   for(const v of G.actors.slice()){if(!v.alive||G.time-(v.spunT??-9)<.4)continue;const x=v.pos.x-T.t.x,z=v.pos.z-T.t.z,r=Math.hypot(x,z);if(r>HUB+ARM+.2+v.radius||v.pos.y>hub+.25||v.pos.y+v.height<1.33+T.t.y)continue;   // ducked (1.23 m) and jumped over = safe
    const wd=(v.radius+.12)/Math.max(.3,r),step=T.a-was;let on=r<.7;const va=Math.atan2(-z,x)-(T.t.ry||0);for(let i=0;i<3&&!on;i++){const d=((T.a+i*TAU/3-va)%TAU+TAU)%TAU;on=d<step+wd||d>TAU-wd}if(!on)continue;v.spunT=G.time;
    D.set(-Math.sin(va+(T.t.ry||0)),0,-Math.cos(va+(T.t.ry||0)));if(r>.1)D.multiplyScalar(.85).add(P.set(x/r*.55,0,z/r*.55)).normalize();else D.set(1,0,0);const at=V(v.pos.x,T.t.y+1.45,v.pos.z);burst({pos:at,n:7,kind:'shard',colors:[0xffffff,0xc3d2e6,0xf6dfb8],size:.09,speed:7});burst({pos:at,n:5,kind:'star',colors:[0xffd84a,0xffb52e],size:.17});
    hurt(T,v,1.05,18,D,{kind:'trap',throwBy:v.horde?15:13,up:v.horde?6:4,stun:.6})}},
  lamps(T,L,c,lv){for(let i=0;i<24;i++){const on=T.state==='running'?((i-(T.run*14|0))%4+4)%4<2?1.2:.25:lv;L.setColorAt(T.lamps+i,K.copy(c).multiplyScalar(on))}}},
 oven:{build(T,led){const w=T.t.w/2+.65,g=T.body=many(oven(),2),h=T.lid=many(hatch(),2,true);T.g.add(...g.L,...h.L);T.mouth=[];T.units=[[-w,.92,1],[w,-.92,-1]].map(([u,n,s])=>{const p=at(T,u+s*.55,1,n,V());T.mouth.push({p,d:V(s*T.c,0,-s*T.s),s,n});return{u,n,s}});T.units.forEach(({u,n,s},i)=>g.set(i,M4.makeRotationY(s*H).setPosition(u,0,n)));g.done();this.lids(T,0);
   T.lamps=null;T.embers=li0(led,T,10,i=>{const u=T.units[i/5|0],s=i<5?1:-1;return[u.u+s*.42,.8+(i%5===2?.1:0)+(i%2)*.04,u.n+((i%5)-2)*.12,.075]})},
 lids(T,a){T.units.forEach(({u,n,s},i)=>T.lid.set(i,M4.makeRotationY(s*H).setPosition(u,0,n).multiply(M5.makeTranslation(0,.77,.5)).multiply(M5.makeRotationX(a))));T.lid.done()},
  solid(T){T.walls||=T.units.map(({u,n},i)=>{const p=at(T,u,0,n,V()),b={x:p.x,y:p.y,z:p.z,w:.96,h:1.6,d:1.1,ry:T.t.ry||0};G.nav?.shut?.('oven'+i,b);return G.world?.gate?.(b.x,b.y,b.z,b.w,b.h,b.d,b.ry)})},
  draw(T){this.lids(T,T.f*1.75)},
  run(T,dt,end){T.f=clamp(T.f+(end?-dt*2:dt*5),0,1);const f=T.f,q=end?f:f<1?f*f:1+.12*Math.exp(-(T.run-.2)*6)*Math.sin((T.run-.2)*30);this.lids(T,q*1.75);if(end||T.run<.45)return;
   if((T.arc=(T.arc||0)-dt)<=0){T.arc=.055;for(const m of T.mouth){burst({pos:m.p,n:5,kind:'puff',colors:[0xffd35a,0xff9a2e,0xff6a1f],colors2:[0x7a2a14,0x40302c],size:.34,size2:1.05,speed:[7.5,11.5],dir:m.d,spread:.11,life:.5,drag:1.3,gravity:-2.2,glow:2.1,jitter:.12});if(Math.random()<.5)burst({pos:m.p,n:3,kind:'spark',colors:[0xffe08a,0xff9130],speed:11,dir:m.d,spread:.2,life:.5,gravity:3})}}
   if((T.tick-=dt)>0)return;T.tick=.15;inside(T,(v,u,n)=>{if(v.pos.y>T.t.y+2.2)return;if(!v.horde&&G.time-(v.zapT??-9)<.4)return;v.zapT=G.time;const m=T.mouth[n>0?0:1];if(v.horde)hurt(T,v,.24,0,m.d,{kind:'burn'}),v.alive&&ignite(v,BASE(v)*.3,null,2.6);else{hurt(T,v,0,11,m.d,{knock:.5});shove(v,m.d,2.5)}burst({pos:P.set(v.pos.x,v.pos.y+v.height*.5,v.pos.z),n:2,kind:'puff',colors:[0xff9a2e],colors2:[0x30282a],size:.3,life:.4,glow:1.6})})}}};
const PAINT_DARK=k.matte(0x24282f),FLECK=new THREE.MeshBasicMaterial({color:0xfff0cf,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
/** n lamps of a trap in its own directions: f(i) -> [u,y,n,size]. Returns the number of the first. */
function li0(led,T,n,f){let a=-1;for(let i=0;i<n;i++){const [u,y,q,s]=f(i);M4.makeTranslation(at(T,u,y,q,V()));const j=led(M4.clone(),0,0,0,s);if(a<0)a=j}return a}
// ---------------------------------------------------------------- the switch
/** Somebody pulls the lever: it falls into the jaws, a second of nothing, then room after room. */
export function pull(a){if(!rig||Z.power||rig.pull>=0||!rig.sw)return false;rig.pull=0;rig.hit=-1;rig.vel=0;rig.by=a;bus.emit('z:grablever',{a,pos:rig.sw.pos.clone()})}
function thunk(){const s=rig.sw;rig.flick=1;bus.emit('z:lever',{a:rig.by,pos:s.pos.clone()});burst({pos:s.jaw,n:26,kind:'spark',colors:[0xffffff,0x9fd0ff,0xffd35a],speed:9,dir:s.out,spread:.6,life:.6});burst({pos:s.jaw,n:1,kind:'glow',colors:[0xbfe0ff],size:1.6,glow:4,life:.16});burst({pos:s.jaw,n:7,kind:'puff',colors:[0xcfc6b8],size:.3,dir:s.out});quake(.5,s.pos,9)}
let shaker=null;
const quake=(n,p,r)=>{for(const s of G.seats||[])if(s.actor&&s.actor.pos.distanceTo(p)<r)shaker?.(n,s.actor)};
/** The rooms in the order in which they wake: from the switch outward. */
function order(){const p=Z.plan.power||{x:0,z:0};return(Z.plan.rooms||[]).slice().sort((a,b)=>Math.hypot((a.x0+a.x1)/2-p.x,(a.z0+a.z1)/2-p.z)-Math.hypot((b.x0+b.x1)/2-p.x,(b.z0+b.z1)/2-p.z)).map(r=>r.id)}
function current(a){Z.power=true;rig.wake=order();rig.wt=0;bus.emit('z:power',{a:a||null})}
// ---------------------------------------------------------------- traps: ready -> running -> resting -> ready
const open=t=>!Z.open.size||Z.open.has(t.room)||!Z.plan.rooms?.length;
/** While a boss is alive every trap costs half: that is when you want them, and late at night there is little else to buy. */
export const costOf=t=>Z.horde.some(z=>z.alive&&z.kind==='boss')?Math.ceil(t.cost/100)*50:t.cost;
/** Starts a trap; false when it cannot. */
export function fire(T,a){if(!Z.power||T.state!=='ready')return false;T.state='running';T.left=TIME.on;T.by=a;T.run=0;T.tick=.6;T.hit=0;bus.emit('z:trap',{trap:T.t,on:true,a});burst({pos:T.panel,n:10,kind:'spark',colors:[0xfff0c8,0xffb52e],speed:5})}
/** Is it dangerous to stand here right now? For bots and routes. */
export function danger(p,pad=.8){if(!rig)return false;for(const T of rig.T){if(T.state!=='running')continue;const x=p.x-T.t.x,z=p.z-T.t.z;if(T.t.kind==='spin'?Math.hypot(x,z)<HUB+ARM+.6+pad:Math.abs(x*T.c-z*T.s)<T.t.w/2+pad&&Math.abs(x*T.s+z*T.c)<T.t.d/2+pad)return true}return false}
function leds(T){const L=rig.leds,run=T.state==='running',rest=T.state==='resting',c=!Z.power?DARK:run?AMBER:rest?RED:GREEN,lv=!Z.power?.1:run?.75+.45*Math.sin(G.time*9):rest?.55:1;L.setColorAt(T.dome,K.copy(c).multiplyScalar(lv));const part=!Z.power?0:run?T.left/TIME.on:rest?1-T.left/TIME.rest:1;for(let i=0;i<12;i++)L.setColorAt(T.clock+i,K.copy(i<part*12-.01?c:DARK).multiplyScalar(i<part*12-.01?.9:.12));
 if(T.t.kind==='spin')KIND.spin.lamps(T,L,run?AMBER:rest?RED:HUE[1],!Z.power?.05:rest?.18:.4);if(T.embers!==undefined)for(let i=0;i<10;i++)L.setColorAt(T.embers+i,K.copy(HOT).multiplyScalar(run?1.3+.5*Math.sin(G.time*13+i*2):rest?.12+.5*T.left/TIME.rest:Z.power?.3+.08*Math.sin(G.time*3+i):.02));L.instanceColor.needsUpdate=true}
function stepTrap(T,dt){const kd=KIND[T.t.kind];if(T.state==='running'){T.run+=dt;T.left-=dt;if(T.t.kind==='zap')T.f=Math.min(1,T.f+dt*2.2);kd.run(T,dt,false);const s=T.run<.5?T.run*2:1;T.flare.k=s*(T.t.kind==='zap'?.7+.3*Math.sin(G.time*31)*Math.sin(G.time*13):T.t.kind==='oven'?.85+.15*Math.sin(G.time*17):.8);
   if(T.left<=0){T.state='resting';T.left=TIME.rest;T.end=2.4;T.flare.k=0;kd.stop?.(T);bus.emit('z:trap',{trap:T.t,on:false,a:T.by})}return true}
 if(T.state==='resting'){T.left-=dt;if(T.end>0){T.end-=dt;if(T.t.kind==='zap'){T.f=Math.max(0,T.f-dt*1.4);kd.draw(T,dt)}else kd.run(T,dt,true)}if(T.left<=0){T.state='ready';bus.emit('z:trapready',{trap:T.t})}return true}return false}
// ---------------------------------------------------------------- what index.js calls
export function init(){import('../camera.js').then(m=>shaker=m.shake).catch(()=>{})}
export function start(){const plan=Z.plan;if(!plan||!plan.power&&!plan.traps?.length){Z.lit=new Set((plan?.rooms||[]).map(r=>r.id));Z.flares=[];rig=null;return}
 plan.traps||=[];if(rig?.plan!==plan||rig.level!==G.level){rig=build(plan);rig.level=G.level}
 Object.assign(rig,{pull:-1,by:null,wake:null,flick:0,swing:.38,vel:0,warm:3,sleep:0});Z.lit=new Set(Z.power?plan.rooms?.map(r=>r.id):[]);Z.flares=rig.T.map(T=>T.flare);GRID.value=Z.power?1.5:.03;
 for(const T of rig.T){T.walls=null;Object.assign(T,{state:'ready',left:0,by:null,f:0,run:0,end:0,w:0,dn:0,hit:0,y:T.top});T.flare.k=0;const kd=KIND[T.t.kind];kd.draw?.(T,0);kd.stop?.(T);kd.solid?.(T);if(T.fl)T.fl.visible=true;
  addUse({id:'trap-'+T.t.id,kind:'trap',trap:T.t,pos:T.panel,r:1.7,hold:.25,label:()=>{if(!open(T.t))return null;const c=costOf(T.t),x={text:TEXT[T.t.kind],icon:'trap',cost:c};if(!Z.power)return{...x,cost:0,text:x.text+': no power',ok:false,why:'power'};if(T.state==='running')return{...x,cost:0,text:`${x.text}: running, ${Math.ceil(T.left)} s`,ok:false,why:'Give it a moment'};if(T.state==='resting')return{...x,cost:0,text:`${x.text}: resting, ${Math.ceil(T.left)} s`,ok:false,why:'Give it a moment'};if(c<T.t.cost)x.text+=', half price';return x},
   act:a=>{const c=costOf(T.t);if(fire(T,a)===false)return false;bus.emit('z:buy',{a,what:'trap',id:T.t.id,cost:c})}})}
 if(rig.sw)addUse({id:'power',kind:'power',pos:rig.sw.pos,r:2,hold:.4,label:()=>Z.power||rig.pull>=0?null:{text:'Turn on the power',cost:0,icon:'power'},act:pull});
 pose();G.scene?.add(rig.root)}
function pose(){const s=rig.sw;if(s){s.a.rotation.x=rig.swing;s.nd.forEach((n,i)=>n.rotation.z=1.9-3.1*clamp(rig.volt||0,0,1.1)-i*.15)}for(const T of rig.T)leds(T);if(s){rig.leds.setColorAt(s.lamp,K.copy(Z.power?GREEN:RED).multiplyScalar(Z.power?1:.25+.75*(Math.sin((G.time||0)*3)>.2)));rig.leds.instanceColor.needsUpdate=true}}
export function step(dt){const R=rig;if(!R)return;if(R.warm>0&&--R.warm===0)for(const T of R.T)if(T.fl)T.fl.visible=false;      // everything was drawn a few times behind the countdown, so nothing is prepared in the middle of a fight
 let busy=false;const s=R.sw;
 if(R.pull>=0){busy=true;const was=R.pull;R.pull+=dt;if(R.hit<0){R.vel+=dt*(6+60*R.pull);R.swing=Math.min(2.84,R.swing+R.vel*dt);if(R.swing>=2.84){R.hit=R.pull;thunk()}}
  else if(!Z.power&&R.pull-R.hit>=TIME.dark)current(R.by);else R.swing=2.84-.12*Math.exp(-(R.pull-R.hit)*9)*Math.abs(Math.sin((R.pull-R.hit)*26));if(Z.power&&!R.wake&&R.pull-R.hit>4)R.pull=-1}
 else if(s&&!Z.power&&(R.sleep-=dt)<=0){R.sleep=rand(1.6,5);if((G.seats||[]).some(q=>q.actor&&q.actor.pos.distanceTo(s.pos)<16))burst({pos:s.jaw,n:7,kind:'spark',colors:[0xffffff,0x9fd0ff],speed:4,dir:s.out,spread:.7,life:.4})}                                      // it cannot wait to be pulled
 if(R.wake){busy=true;if((R.wt-=dt)<=0){const id=R.wake.shift();if(id){R.wt=TIME.room;Z.lit.add(id);bus.emit('z:lit',{room:id})}else R.wake=null}}
 const goal=Z.power?1.5:.03;if(Math.abs(GRID.value-goal)>.002)GRID.value+=(goal*(R.wake&&Math.random()<.25?.3:1)-GRID.value)*Math.min(1,dt*9);R.volt=(R.volt||0)+((Z.power?.82+.05*Math.sin(G.time*7):0)-(R.volt||0))*Math.min(1,dt*4);
 for(const T of R.T)busy=stepTrap(T,dt)||busy;R.t=(R.t||0)-dt;if(busy||R.t<=0){R.t=.12;pose()}}
/** A trap knocked somebody out and nobody else did: the one who paid gets a few tickets and the knockout. */
export function ko(e){const v=e.v,a=v?.trapBy;if(!v?.horde||e.a||!a||G.time-(v.trapT??-99)>4||a.side!==TEAM||!G.actors.includes(a))return;v.trapBy=null;stat(a).kos++;a.kos=(a.kos||0)+1;const n=Math.round(PAY()*(v.def?.tickets||1)),t=Z.parts?.tickets;if(t?.give)t.give(a,n,'trap',v.pos.clone());else a.tickets=(a.tickets||0)+n}
export function clear(){if(!rig)return;rig.root.removeFromParent();Z.flares=[];for(const T of rig.T){T.state='ready';T.walls?.forEach(w=>w?.set?.(false));T.units?.forEach((_,i)=>G.nav?.open?.('oven'+i));T.walls=null}}
/** The state of the traps, for tests, the HUD and helpers. */
export const traps=()=>rig?.T||[];
// ---------------------------------------------------------------- the model viewer: switch, zap, spin, oven, panel; add '-on' to see it working
export function model(kk,arg='switch'){const [id,on]=String(arg).split('-'),g=new THREE.Group(),was=Z.power;Z.power=!!on;GRID.value=on?1.5:.03;const plan=id==='switch'?{power:{x:0,y:1.4,z:0,ry:PI},traps:[]}:id==='panel'?{power:null,traps:['zap','spin','oven'].map((kind,i)=>({id:kind,kind:'none'+kind,x:0,y:0,z:0,panel:{x:i*1-1,y:1.4,z:0,ry:PI}}))}:{power:null,traps:[{id,kind:id,x:0,y:0,z:0,w:id==='spin'?9:4,d:id==='oven'?3:1.6,ry:0,panel:{x:id==='spin'?-5.4:3.3,y:1.4,z:.5,ry:PI}}]};
 if(id==='panel')for(const t of plan.traps)t.kind=t.kind.slice(4);const keep=rig;if(id==='panel'){const K0={...KIND};for(const q in KIND)KIND[q]={build(){}};rig=build(plan);Object.assign(KIND,K0)}else rig=build(plan);rig.swing=on?2.84:.38;rig.volt=on?.85:0;
 for(const T of rig.T){if(on&&id!=='panel'){T.state='running';T.left=17;T.run=6;T.f=1;if(id==='spin'){T.w=4.7;T.dn=1;T.y=1.86;T.a=.9;KIND.spin.run(T,.001,false)}else KIND[id].draw?.(T,0);KIND[id].glow?.(T,true)}else if(T.fl)T.fl.visible=false}
 if(id==='panel')rig.T.forEach((T,i)=>{T.t={...T.t,kind:'x'};T.state=['ready','running','resting'][i];T.left=i===1?16:20});pose();g.add(rig.root);rig=keep;return g}
