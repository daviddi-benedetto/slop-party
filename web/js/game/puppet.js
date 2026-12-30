// Third-person toys: every plush player you see. Each animal is melted down once into a few skinned meshes (3 to 5 draw calls instead of 30+), then moved
// entirely by code: springs for weight, aim-driven paws, a tumbling rag doll after a knockout. Nothing is allocated per frame.
import * as THREE from 'three';import * as kit from '../kit.js';import {bus,clamp,damp,smooth,wrapPi,TAU} from '../util.js';import {G} from './state.js';import {WEAPONS} from '../weapons/index.js';
const {sin,cos,abs,min,max,sqrt,PI,exp,atan2,hypot,random}=Math,V3=THREE.Vector3,Q4=THREE.Quaternion,GUN=1.35,FAR=24,REST=.285,DOLL=2.5;
const v=new V3(),v2=new V3(),v3=new V3(),d3=new V3(),q=new Q4(),q2=new Q4(),qB=new Q4(),qAim=new Q4(),e=new THREE.Euler(0,0,0,'YXZ'),m4=new THREE.Matrix4(),DOWN=new V3(0,-1,0),UP=new V3(0,1,0),WHITE=new THREE.Color(1,1,1);

// ---- melting a toy down ------------------------------------------------------------------------------------------------
// Fur of any colour becomes one mesh, everything untextured becomes one mesh ("solid": colour, roughness, metal, clearcoat and glow live in the vertices), textured things keep their material.
const isFur=m=>m.customProgramCacheKey?.()==='plushfur',plain=m=>(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.emissiveMap&&!m.bumpMap&&!m.alphaMap&&!m.transparent&&!m.flatShading&&m.side===THREE.FrontSide&&!Object.hasOwn(m,'onBeforeCompile')&&(m.emissiveIntensity===0||m.emissive.getHex()===0||m.emissive.getHex()===m.color.getHex());
/** Collect the triangles of every mesh under root (in root space), sorted by the material they end up with. boneOf(mesh)->index. */
function collect(root,boneOf,skip){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),nm=new THREE.Matrix3(),M=new THREE.Matrix4(),I=new THREE.Matrix4();
 const add=(o,W)=>{const m=Array.isArray(o.material)?o.material[0]:o.material,f=isFur(m),p=!f&&plain(m),key=f?'fur':p?'solid':m.uuid;let b=by.get(key);if(!b)by.set(key,b={kind:f?'fur':p?'solid':'tex',mat:m,P:[],N:[],U:[],D:[],T:[],S:[],B:[],shadow:o.castShadow});
  const g=o.geometry,A=g.attributes,ix=g.index,n=ix?ix.count:A.position.count,flip=W.determinant()<0,bone=boneOf(o),vc=m.vertexColors&&A.color,c=m.color||WHITE,s=[m.roughness??.5,m.metalness??0,m.clearcoat??0,m.emissive?.getHex()?m.emissiveIntensity:0];nm.getNormalMatrix(W);
  for(let i=0;i<n;i++){let k=i;if(flip&&i%3)k=i%3===1?i+1:i-1;if(ix)k=ix.getX(k);v.fromBufferAttribute(A.position,k).applyMatrix4(W);b.P.push(v.x,v.y,v.z);if(A.normal)v.fromBufferAttribute(A.normal,k).applyMatrix3(nm).normalize();else v.set(0,1,0);b.N.push(v.x,v.y,v.z);
   b.U.push(A.uv?A.uv.getX(k):0,A.uv?A.uv.getY(k):0);b.D.push(f&&A.color?A.color.getX(k):0);vc?b.T.push(c.r*A.color.getX(k),c.g*A.color.getY(k),c.b*A.color.getZ(k)):b.T.push(c.r,c.g,c.b);b.S.push(...s);b.B.push(bone)}};
 const walk=o=>{if(skip?.(o))return;if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,I);add(o,M.multiplyMatrices(inv,o.matrixWorld).multiply(I))}else if(o.isMesh)add(o,M.multiplyMatrices(inv,o.matrixWorld));for(const c of o.children)walk(c)};walk(root);return[...by.values()]}
/** Weld a soup into an indexed geometry. cell = 0: exact copy; cell > 0: everything within one cell melts together (the far-away version). */
function weld(b,cell,skinned){const n=b.P.length/3,size=2**Math.ceil(Math.log2(n*2)),tab=new Int32Array(size).fill(-1),K=9,keys=new Int32Array(n*K),of=new Int32Array(n),first=[],ct=[],tex=b.kind==='tex',k=new Int32Array(K),P=[],N=[],c=cell||1e-4;
 for(let i=0;i<n;i++){const i3=i*3;for(let j=0;j<3;j++){k[j]=Math.round(b.P[i3+j]/c);k[3+j]=cell?Math.round(b.N[i3+j]*.8):Math.round(b.N[i3+j]*40)}k[6]=b.B[i];k[7]=tex?Math.round(b.U[i*2]*(cell?6:2000)):Math.round(b.T[i3]*255)|Math.round(b.T[i3+1]*255)<<8|Math.round(b.T[i3+2]*255)<<16;k[8]=tex?Math.round(b.U[i*2+1]*(cell?6:2000)):cell?0:Math.round(b.D[i]*50)+Math.round(b.S[i*4]*50)*64+Math.round(b.S[i*4+3]*10)*4096;
  let h=2166136261;for(let j=0;j<K;j++)h=Math.imul(h^k[j],16777619)^h>>>13;h=(h^h>>>15)&size-1;
  for(;;){const t=tab[h];if(t<0){const id=first.length;tab[h]=id;keys.set(k,id*K);first.push(i);ct.push(1);P.push(b.P[i3],b.P[i3+1],b.P[i3+2]);N.push(b.N[i3],b.N[i3+1],b.N[i3+2]);of[i]=id;break}
   let same=true;for(let j=0;j<K;j++)if(keys[t*K+j]!==k[j]){same=false;break}if(same){of[i]=t;if(cell){ct[t]++;for(let j=0;j<3;j++){P[t*3+j]+=b.P[i3+j];N[t*3+j]+=b.N[i3+j]}}break}h=h+1&size-1}}
 const m=first.length,I=[];for(let i=0;i<n;i+=3){const x=of[i],y=of[i+1],z=of[i+2];if(x!==y&&y!==z&&x!==z)I.push(x,y,z)}if(cell)for(let i=0;i<m;i++)for(let j=0;j<3;j++)P[i*3+j]/=ct[i];
 const g=new THREE.BufferGeometry(),at=(name,w,src,T=Float32Array)=>{const a=new T(m*w);for(let i=0;i<m;i++)for(let j=0;j<w;j++)a[i*w+j]=src(first[i],j,i);g.setAttribute(name,new THREE.BufferAttribute(a,w))};
 at('position',3,(f,j,i)=>P[i*3+j]);at('normal',3,(f,j,i)=>N[i*3+j]/(hypot(N[i*3],N[i*3+1],N[i*3+2])||1));if(tex)at('uv',2,(f,j)=>b.U[f*2+j]);if(b.kind==='fur')at('color',3,f=>b.D[f]);if(!tex)at('aTint',3,(f,j)=>b.T[f*3+j]);if(b.kind==='solid')at('aSurf',4,(f,j)=>b.S[f*4+j]);
 if(skinned){at('skinIndex',4,(f,j)=>j?0:b.B[f],Uint8Array);at('skinWeight',4,(f,j)=>j?0:1,Uint8Array)}g.setIndex(I);return g}
const solidBase=new THREE.MeshPhysicalMaterial({roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.25}),NOFLASH={value:0};
/** Copy of a toy material that reads the vertex paint and can flash white. The fibres of fur follow the limb, not the whole toy. */
function toyMat(kind,base,flash){const b=kind==='solid'?solidBase:base,m=b.clone(),old=b.onBeforeCompile,key=b.customProgramCacheKey();if(kind==='fur')m.color.set(0xffffff);
 m.onBeforeCompile=(s,r)=>{old.call(m,s,r);s.uniforms.uFlash=flash;const T=kind!=='tex',S=kind==='solid',F=kind==='fur',R=(a,x)=>s.fragmentShader=s.fragmentShader.replace(a,x);
  if(F){s.vertexShader=s.vertexShader.replace('vFN=objectNormal/fs;',`vFN=normal/fs;
#ifdef USE_SKINNING
vFB=mat3(modelViewMatrix*bindMatrixInverse*skinMatrix*bindMatrix);
#else
vFB=mat3(modelViewMatrix);
#endif
`).replace('void main() {','varying mat3 vFB;\nvoid main() {');s.fragmentShader=s.fragmentShader.replace(/normalize\(modelViewMatrix\[(\d)\]\.xyz\)/g,'normalize(vFB[$1])');R('void main() {','varying mat3 vFB;\nvoid main() {')}
  if(T)s.vertexShader=s.vertexShader.replace('void main() {',`attribute vec3 aTint;varying vec3 vTint;${S?'attribute vec4 aSurf;varying vec4 vSurf;':''}\nvoid main() {vTint=aTint;${S?'vSurf=aSurf;':''}`);
  R('void main() {',`uniform float uFlash;${T?'varying vec3 vTint;':''}${S?'varying vec4 vSurf;':''}\nvoid main() {`);if(T)R('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vTint;');
  if(F)R('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.sheenColor=mix(vTint,vec3(1.),.3);');
  if(S){R('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.x;');R('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.y;');R('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat=vSurf.z;');R('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vTint*vSurf.w;')}
  R('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,vec3(1.35,1.3,1.2),uFlash);\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>'toy'+kind+key;return m}

const animals=new Map(),guns=new Map();
/** One animal in one team colour: shared geometry, the bare skeleton and which node is which part. */
function animal(id,team){const key=id+team;let A=animals.get(key);if(A)return A;const def=G.chars?.[id]||G.chars?.Bear||Object.values(G.chars||{})[0];if(!def)return null;const c=def.build({team,kit}),p=c.parts,E=p.eyes||{},root=c.root,named={hips:p.hips,body:p.body,head:p.head,armL:p.armL,armR:p.armR,legL:p.legL,legR:p.legR,hand:p.hand,tail:p.tail,earL:p.earL,earR:p.earR,eyeOpen:E.open,eyeKo:E.ko,eyeLid:E.lids};
 (p.jiggle||[]).forEach((g,i)=>named['jig'+i]=g);root.position.set(0,0,0);root.rotation.set(0,0,0);root.scale.setScalar(1);const eyeSet=new Set([E.open,E.ko,E.lids]),bones=[root],index=new Map([[root,0]]);for(const k in named)if(named[k]&&!index.has(named[k])&&named[k]!==p.hand){index.set(named[k],bones.length);bones.push(named[k])}
 const boneOf=o=>{while(o&&!index.has(o))o=o.parent;return o?index.get(o):0},soup=collect(root,boneOf,o=>!o.visible&&!eyeSet.has(o)),inv=bones.map(b=>b.matrixWorld.clone().invert());
 const parts=soup.map(b=>({kind:b.kind,mat:b.mat,shadow:b.shadow,near:weld(b,0,1),far:weld(b,.042,1)})),sphere=new THREE.Sphere(new V3(0,.8,0),1.5);for(const x of parts)x.near.boundingSphere=x.far.boundingSphere=sphere;
 // strip the meshes off: what is left is the skeleton. Mark nodes so that clones can find them again
 const rm=[];root.traverse(o=>o.isMesh&&rm.push(o));for(const o of rm)o.removeFromParent();const tag=o=>{for(const ch of[...o.children]){tag(ch);if(!ch.children.length&&!index.has(ch)&&ch!==p.hand)ch.removeFromParent()}};tag(root);root.traverse(o=>{o.userData={}});bones.forEach((b,i)=>b.userData.bone=i);for(const k in named)if(named[k])(named[k].userData.part||=[]).push(k);
 const sum=new Map();for(const b of soup)if(b.kind==='fur')for(let i=0;i<b.T.length;i+=30){const h=v.fromArray(b.T,i),x=new THREE.Color(h.x,h.y,h.z).getHex();sum.set(x,(sum.get(x)||0)+1)}
 A={root,parts,inv,n:bones.length,jig:(p.jiggle||[]).length,colors:[...sum].sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]),team};animals.set(key,A);if(animals.size>24){const[k0,o]=animals.entries().next().value;animals.delete(k0);for(const x of o.parts){x.near.dispose();x.far.dispose()}}return A}
/** One tiny stand-in per kind of surface on every gun. main.js lets the graphics card prepare these while loading, so a gun that first appears in the middle of a fight costs nothing. */
export const samples=new THREE.Group();const sampled=new Set();
function sample(g){g.traverse(o=>{const m=o.material;if(!o.isMesh||Array.isArray(m))return;const A=o.geometry.attributes,k=m.uuid+Object.keys(A).sort().join()+(A.color?.itemSize||'')+!!o.isInstancedMesh+!!o.instanceColor;if(sampled.has(k))return;sampled.add(k);
 const t=new THREE.BufferGeometry();for(const n in A)t.setAttribute(n,new THREE.BufferAttribute(new Float32Array(A[n].itemSize*3),A[n].itemSize));const x=o.isInstancedMesh?new THREE.InstancedMesh(t,m,1):new THREE.Mesh(t,m);if(o.instanceColor)x.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(3),3);x.receiveShadow=o.receiveShadow;samples.add(x)})}
/** One weapon melted to one or two meshes, big enough to recognise across the map. */
function gunOf(def){let T=guns.get(def.id);if(T)return T;T={parts:[],muzzle:new V3(0,.04,-.3),back:0,len:.4};try{const g=def.build(kit);sample(g);def.anim?.(g,{t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0},.016);if(g.userData.muzzle)T.muzzle.copy(g.userData.muzzle);T.muzzle.multiplyScalar(GUN);g.scale.setScalar(1);
  const w=new THREE.Group();g.scale.setScalar(GUN);w.add(g);const soup=collect(w,()=>0,o=>!o.visible);let z0=9,z1=-9;for(const b of soup)for(let i=2;i<b.P.length;i+=3){z0=min(z0,b.P[i]);z1=max(z1,b.P[i])}T.len=-z0;T.back=z1;
  T.parts=soup.map(b=>({near:weld(b,0),far:weld(b,.022),shadow:b.shadow,mat:b.kind==='solid'?gunMat||=toyMat('solid',null,NOFLASH):b.mat}))}catch(err){console.warn('puppet gun '+def.id,err)}guns.set(def.id,T);return T}
let gunMat,starMesh,knifeTpl;
/** Four fat stars that circle a knocked-out head, as a single mesh. */
function stars(){if(!starMesh){const g=new THREE.Group(),y=kit.mat(kit.C.yellow,{rough:.3,glow:.7}),geo=kit.extrude(kit.star(.085,.045),.03,.014,2);for(let i=0;i<4;i++){const a=i/4*TAU;g.add(kit.mesh(geo,y,cos(a)*.34,i%2*.05,sin(a)*.34,0,-a+PI/2,.2))}starMesh=kit.bake(g).children[0];starMesh.castShadow=false}return new THREE.Mesh(starMesh.geometry,starMesh.material)}
/** The toy knife that comes out for a quick jab. */
function knife(){if(!knifeTpl){const g=new THREE.Group(),C=kit.C,s=new THREE.Shape();s.moveTo(-.035,0);s.lineTo(-.04,.2);s.quadraticCurveTo(-.03,.31,.035,.34);s.lineTo(.04,0);s.closePath();g.add(kit.mesh(kit.extrude(s,.012,.01),kit.metal(0xdfe6ee),0,.03,0),kit.mesh(kit.rbox(.13,.035,.055,.016),kit.plastic(C.amber),0,.02,0),kit.mesh(kit.cap(.028,.09),kit.plastic(C.red),0,-.06,0));
  knifeTpl=collect(g,()=>0).map(b=>weld(b,0))}const m=new THREE.Mesh(knifeTpl[0],gunMat||=toyMat('solid',null,NOFLASH));m.castShadow=true;return m}

/** A living copy of an animal: skeleton, skin, and the gun in its paws. */
class Rig{
 constructor(A){this.A=A;this.flash={value:0};this.root=A.root.clone(true);const bones=[];this.p={};this.root.traverse(o=>{if(o.userData.bone!==undefined)bones[o.userData.bone]=o;for(const k of o.userData.part||[])this.p[k]=o});
  const p=this.p;this.rest={};for(const k in p)this.rest[k]={r:p[k].rotation.clone(),y:p[k].position.y,x:p[k].position.x,z:p[k].position.z};
  this.sk=new THREE.Skeleton(bones,A.inv.map(m=>m.clone()));this.skins=A.parts.map(x=>{const m=new THREE.SkinnedMesh(x.near,toyMat(x.kind,x.mat,this.flash));m.boundingSphere=x.near.boundingSphere;m.castShadow=x.shadow;m.receiveShadow=true;this.root.add(m);m.bind(this.sk,new THREE.Matrix4());return m});
  this.root.rotation.order='YXZ';for(const k of['hips','body','head'])p[k].rotation.order='YXZ';this.gun=new THREE.Group();p.hand.add(this.gun);this.gunT=null;this.gunM=[];this.knife=knife();this.knife.visible=false;p.armL.add(this.knife);this.knife.position.set(0,-.34,-.05);this.knife.scale.setScalar(1.15);this.knife.rotation.set(-2.65,0,0);this.far=false;this.face('open')}
 /** 'open' | 'shut' | 'ko' */
 face(f){if(f===this.f)return;this.f=f;const p=this.p,s=(o,on)=>o&&o.scale.setScalar(on?1:1e-4);if(p.eyeOpen)p.eyeOpen.visible=true;s(p.eyeOpen,f!=='ko');s(p.eyeKo,f==='ko');s(p.eyeLid,f==='shut')}
 setGun(def){const T=def?gunOf(def):null;if(T===this.gunT)return;this.gunT=T;for(const m of this.gunM)m.removeFromParent();this.gunM=T?T.parts.map(x=>{const m=new THREE.Mesh(this.far?x.far:x.near,x.mat);m.castShadow=x.shadow;m.receiveShadow=true;this.gun.add(m);return m}):[]}
 lod(far){if(far===this.far)return;this.far=far;this.wear(far)}
 wear(far){const k=far?'far':'near';this.skins.forEach((m,i)=>m.geometry=this.A.parts[i][k]);this.gunM.forEach((m,i)=>m.geometry=this.gunT.parts[i][k])}
 /** Swing a limb from its joint so its end reaches (x,y,z) in body space. Plush arms may slide out of the shoulder a little and stretch. */
 arm(k,t){const o=this.p[k],r=this.rest[k];d3.set(t.x-r.x,t.y-r.y,t.z-r.z);let l=d3.length()||1e-3;const slip=clamp(l-REST,0,.11);d3.multiplyScalar(1/l);o.position.set(r.x+d3.x*slip,r.y+d3.y*slip,r.z+d3.z*slip);l=clamp((l-slip)/REST,.82,1.34);o.quaternion.setFromUnitVectors(DOWN,d3);const w=1/sqrt(l);o.scale.set(w,l,w)}
 free(){this.root.removeFromParent();this.gun.removeFromParent();for(const m of this.skins)m.material.dispose();this.sk.dispose()}
}

// Shadows are drawn from the far-away version of every toy and gun: a shadow map dot is 2.5 cm, nobody can see the difference, and it saves most of the triangles of that pass.
const rigsOf=(f)=>{for(const a of G.actors){const R=a.puppet?.rigs;if(R)for(let i=0;i<R.length;i++)if(!R[i].far&&R[i].root.visible)R[i].wear(f)}};
function thinShadows(){const S=G.renderer?.shadowMap;if(!S||S.thin)return;S.thin=true;const draw=S.render;S.render=function(list,scene,cam){if(scene!==G.scene||!list.length)return draw.call(this,list,scene,cam);rigsOf(true);try{draw.call(this,list,scene,cam)}finally{rigsOf(false)}}}

// ---- rag doll ----------------------------------------------------------------------------------------------------------
// Eight soft balls joined by sticks: hip, head, shoulders, paws, feet. Enough to land on its face, roll down stairs and flop over an edge.
const HIP=0,HEAD=1,SL=2,SR=3,PL=4,PR=5,FL=6,FR=7,NB=8,RB=[.29,.35,.15,.15,.1,.1,.13,.13],W=[.35,.4,.7,.7,2,2,1.4,1.4],START=[[0,.5,0],[0,1.21,0],[-.28,.8,0],[.28,.8,0],[-.42,.52,-.08],[.42,.52,-.08],[-.17,.12,-.04],[.17,.12,-.04]];
// [a,b,length,mode] mode 0 = stick, 1 = at least, -1 = at most
const dist=(a,b)=>hypot(START[a][0]-START[b][0],START[a][1]-START[b][1],START[a][2]-START[b][2]),STICK=[...[[HIP,HEAD],[HIP,SL],[HIP,SR],[HEAD,SL],[HEAD,SR],[SL,SR]].map(([a,b])=>[a,b,dist(a,b),0]),[SL,PL,.31,-1],[SR,PR,.31,-1],[SL,PL,.2,1],[SR,PR,.2,1],[HIP,PL,.36,1],[HIP,PR,.36,1],[HEAD,PL,.42,1],[HEAD,PR,.42,1],[PL,PR,.3,1],[HIP,FL,.43,-1],[HIP,FR,.43,-1],[HIP,FL,.34,1],[HIP,FR,.34,1],[HEAD,FL,.86,1],[HEAD,FR,.86,1],[FL,FR,.27,1],[SL,FR,.6,1],[SR,FL,.6,1]];
const hitN=new V3(),hitP=new V3();
const cast=(o,d,l)=>{const h=G.world?.ray?.(o,d,l,true);if(!h)return false;hitN.copy(h.normal);hitP.copy(h.point);if(hitN.dot(d)>0)hitN.negate();return true};
class Doll{
 constructor(){this.x=[];this.v=[];this.o=[];for(let i=0;i<NB;i++){this.x.push(new V3());this.v.push(new V3());this.o.push(new V3())}this.on=false;this.star=stars();this.star.visible=false;this.gp=new V3();this.gv=new V3();this.gw=new V3();this.mid=new V3();this.sq=0;this.sv=0}
 start(rig,a,push,spin,scene){this.rig=rig;this.a=a;this.on=true;this.t=0;this.s=a.scale||1;this.floor=a.pos.y;this.sq=0;this.sv=3;this.bumps=0;const r=rig.root;scene?.add(this.star);
  q.copy(r.quaternion);for(let i=0;i<NB;i++){this.x[i].set(...START[i]).multiplyScalar(this.s).applyQuaternion(q).add(r.position);this.v[i].copy(push)}
  // tip it over in the direction it was thrown: the head end gets more, the feet less, plus a bit of twist
  v.crossVectors(UP,push).normalize();if(!v.lengthSq())v.set(1,0,0);v.multiplyScalar(spin);v2.set(0,(random()-.5)*7,0).add(v);v3.copy(this.x[HIP]).lerp(this.x[HEAD],.4);for(let i=0;i<NB;i++){d3.copy(this.x[i]).sub(v3);this.v[i].add(v.crossVectors(v2,d3))}
  for(const i of[PL,PR,FL,FR])this.v[i].add(v.set(random()-.5,random(),random()-.5).multiplyScalar(5));
  // the gun flies off on its own
  const g=rig.gun;this.gunOn=!!rig.gunT&&!!scene;if(this.gunOn){g.updateWorldMatrix(true,false);g.matrixWorld.decompose(this.gp,q2,v);if(!rig.root.visible||!isFinite(this.gp.x)||this.gp.distanceTo(r.position)>4)this.gp.copy(this.x[SR]);scene.add(g);g.position.copy(this.gp);g.quaternion.copy(q2);g.scale.setScalar(this.s);this.gv.copy(push).multiplyScalar(.7).add(v.set(random()*3-1.5,3.5,random()*3-1.5));this.gw.set(random()*12-6,random()*12-6,random()*12-6)}
  rig.root.visible=true;rig.knife.visible=false;rig.face('ko');rig.p.hips.position.y=rig.rest.hips.y;rig.p.hips.rotation.set(0,0,0);for(const k of['legL','legR'])rig.p[k].scale.setScalar(1);rig.p.head.rotation.set(0,0,0);this.pose(0)}
 /** Shove it (explosions keep juggling it). */
 shove(p,r,power){for(let i=0;i<NB;i++){d3.copy(this.x[i]).sub(p);const l=d3.length();if(l<r){d3.y+=.5;this.v[i].addScaledVector(d3.normalize(),power*(1-l/r))}}}
 step(h){const {x,v:V,o,s}=this,grav=15.5*h,k=exp(-.25*h);let slam=0;
  for(let i=0;i<NB;i++){V[i].y-=grav;V[i].multiplyScalar(k);if(V[i].lengthSq()>900)V[i].setLength(30);o[i].copy(x[i]);x[i].addScaledVector(V[i],h)}
  for(let n=0;n<4;n++)for(let c=0;c<STICK.length;c++){const S=STICK[c],A=x[S[0]],B=x[S[1]],L=S[2]*s;d3.subVectors(B,A);const l=d3.length()||1e-4;if(S[3]===1?l>=L:S[3]===-1&&l<=L)continue;const wa=W[S[0]],wb=W[S[1]],f=(l-L)/l/(wa+wb)*(S[3]?.6:1);A.addScaledVector(d3,f*wa);B.addScaledVector(d3,-f*wb)}
  for(let i=0;i<NB;i++){const r=RB[i]*s;let hit=0;d3.subVectors(x[i],o[i]);const l=d3.length();v3.copy(V[i]);
   if(l>1e-3){d3.multiplyScalar(1/l);if(cast(o[i],d3,l+r)){const g=v.subVectors(x[i],hitP).dot(hitN);if(g<r){x[i].addScaledVector(hitN,r-g);hit=1;v2.copy(hitN)}}}
   if(G.world){v.copy(x[i]);v.y+=r*.5;if(cast(v,DOWN,r*1.5)&&hitN.y>.3){const g=hitP.y+r-x[i].y;if(g>0){x[i].y+=g;hit=1;v2.copy(hitN)}}}else if(x[i].y<this.floor+r){x[i].y=this.floor+r;hit=1;v2.copy(UP)}
   V[i].subVectors(x[i],o[i]).multiplyScalar(1/h);
   if(hit){const vn=v3.dot(v2),un=V[i].dot(v2);V[i].addScaledVector(v2,-un);V[i].multiplyScalar(exp(-(i<2?5:8)*h));if(vn<-2.2){V[i].addScaledVector(v2,-vn*.42);if(i<4)slam=max(slam,-vn)}}}
  if(slam>3.5&&this.bumps<5&&this.t>.08){this.bumps++;this.sv-=min(slam,14)*.9;burst({pos:this.x[HIP],n:min(4+slam|0,12),colors:DUST,kind:'puff',size:.16*s,size2:.42*s,speed:2.2,dir:UP,spread:1,life:.5,drag:3,jitter:.25*s});if(slam>6)burst({pos:this.x[HIP],n:4,colors:STUFF,kind:'fluff',size:.09*s,speed:3.5,dir:UP,spread:.8,life:.9,gravity:5,drag:1.5})}}
 pose(dt){const {rig,x,s}=this,r=rig.root,b=rig.p;d3.subVectors(x[HEAD],x[HIP]).normalize();v.subVectors(x[SR],x[SL]);v.addScaledVector(d3,-v.dot(d3)).normalize();v2.crossVectors(v,d3);m4.makeBasis(v,d3,v2);r.quaternion.setFromRotationMatrix(m4);
  const end=clamp((this.t-(DOLL-.28))/.28,0,1),swell=1+.38*end*end+.05*end*sin(this.t*70),sy=clamp(1+this.sq,.62,1.3),sw=1/sqrt(sy);r.scale.set(s*sw*swell,s*sy*swell,s*sw*swell);r.position.copy(x[HIP]).addScaledVector(d3,-.5*s*sy);rig.flash.value=end*.75;
  q.copy(r.quaternion).invert();const loc=(i,out)=>out.copy(x[i]).sub(r.position).applyQuaternion(q).multiplyScalar(1/s);b.body.rotation.set(0,0,0);b.body.scale.setScalar(1);b.head.scale.setScalar(1);b.body.position.set(0,0,0);
  loc(PL,v).y-=rig.rest.hips.y;rig.arm('armL',v);loc(PR,v).y-=rig.rest.hips.y;rig.arm('armR',v);for(const k of['legL','legR']){const R=rig.rest[k];loc(k==='legL'?FL:FR,v);v.x-=R.x;v.y-=R.y;v.z-=R.z;b[k].position.set(R.x,R.y,R.z);b[k].quaternion.setFromUnitVectors(DOWN,v.normalize())}
  // the head lolls after the body; ears and tail follow
  if(dt>0){v.copy(this.v[HEAD]).sub(this.v[HIP]).applyQuaternion(q);b.head.rotation.x=damp(b.head.rotation.x,clamp(-v.z*.09,-.5,.5),9,dt);b.head.rotation.z=damp(b.head.rotation.z,clamp(v.x*.09,-.5,.5),9,dt);const w=clamp(v.length()*.08,0,.7);for(const k of['earL','earR','tail'])if(b[k])b[k].rotation.x=damp(b[k].rotation.x,rig.rest[k].r.x+w*(v.z>0?-1:1),10,dt)}
  this.mid.copy(x[HIP]).lerp(x[HEAD],.45);const S=this.star,p=smooth((this.t-.3)/.2)*(1-end);S.visible=p>.01;S.position.copy(x[HEAD]);S.position.y+=(.5+.03*sin(this.t*6))*s;S.rotation.set(.12*sin(this.t*3),-this.t*5.5,.12*cos(this.t*3));S.scale.setScalar(max(.001,p*s))}
 update(dt){if(!this.on)return;this.t+=dt;const n=dt>.021?3:dt>.011?2:1;for(let i=0;i<n;i++)this.step(dt/n);this.sv+=(-this.sq*340-this.sv*13)*dt;this.sq+=this.sv*dt;this.pose(dt);
  if(this.gunOn){const g=this.rig.gun,l=this.gv.length()*dt;this.gv.y-=15.5*dt;if(l>1e-4&&cast(this.gp,d3.copy(this.gv).normalize(),l+.09*this.s)){this.gp.copy(hitP).addScaledVector(hitN,.09*this.s);const vn=this.gv.dot(hitN);this.gv.addScaledVector(hitN,-vn*1.4).multiplyScalar(.62);this.gw.multiplyScalar(-.45)}else if(!G.world&&this.gp.y<this.floor+.1){this.gp.y=this.floor+.1;this.gv.multiplyScalar(.5);this.gv.y=abs(this.gv.y);this.gw.multiplyScalar(.5)}else this.gp.addScaledVector(this.gv,dt);
   g.position.copy(this.gp);const w=this.gw.length();if(w>.05)g.quaternion.premultiply(q.setFromAxisAngle(d3.copy(this.gw).multiplyScalar(1/w),w*dt));g.scale.setScalar(this.s*(1-smooth((this.t-DOLL+.15)/.15)))}
  if(this.t>=DOLL||this.x[HIP].y<(G.level?.killY??-60)-6)this.pop()}
 /** The end: bursts into stuffing. */
 pop(quiet){if(!this.on)return;this.on=false;const R=this.rig,s=this.s,p=v3.copy(this.x[HIP]).lerp(this.x[HEAD],.5);R.root.visible=false;this.star.visible=false;this.star.removeFromParent();R.p.hand.add(R.gun);R.gun.position.set(0,0,0);R.gun.quaternion.identity();R.gun.scale.setScalar(1);R.flash.value=0;if(quiet)return;
  if(!G.fx?.hits)burst({pos:p,n:22,colors:STUFF,kind:'fluff',size:.17*s,size2:.05*s,speed:5,dir:UP,spread:1,life:1.3,gravity:4,drag:2.2,jitter:.3*s});burst({pos:p,n:10,colors:STUFF,kind:'puff',size:.3*s,size2:.8*s,speed:1.8,dir:UP,spread:1,life:.55,drag:3,jitter:.3*s});burst({pos:p,n:10,colors:[...R.A.colors,R.A.team],kind:'chunk',size:.075*s,speed:5.5,dir:UP,spread:.9,life:1.2,gravity:14,drag:.6,bounce:true,jitter:.2*s});bus.emit('pop',{a:this.a,pos:p.clone(),s})}
}
const DUST=[0xf4e6cc,0xe2cfae],STUFF=[0xfffaf0,0xfff1dc,0xf6e6cf],burst=o=>{try{G.fx?.particles?.burst?.(o)}catch{}};

// ---- the living toy ------------------------------------------------------------------------------------------------------
// How each kind of weapon is carried, in aim space around the chest: at = grip, sup = where the left paw goes along the barrel, up = tilt, twist = shoulder turned in
const HOLD={pistol:{at:[.15,.03,-.42],sup:.0,twist:-.12,up:0},smg:{at:[.17,.0,-.37],sup:.2,twist:-.35,up:0},rifle:{at:[.18,-.01,-.34],sup:.27,twist:-.45,up:0},heavy:{at:[.24,-.1,-.28],sup:.26,twist:-.5,up:0},staff:{at:[.25,-.02,-.38],sup:.2,twist:-.4,up:.42},melee:{at:[.27,-.02,-.36],sup:-1,twist:-.15,up:1.05},thrown:{at:[.33,.12,-.3],sup:-1,twist:-.2,up:.35}};HOLD.sniper=HOLD.shotgun=HOLD.rifle;
// springs, by slot: position then speed
const SQ=0,RX=1,RZ=2,HX=3,HZ=4,KZ=5,KP=6,EX=7,EZ=8,TX=9,TZ=10,LX=11,LY=12,LZ=13,AX=14,AY=15,AZ=16,SC=17,NS=18;
export class Puppet{
 constructor(actor,scene){this.a=actor;this.scene=scene||G.scene;this.center=new V3();this.root=new THREE.Group();this.root.name='puppet';this.scene?.add(this.root);this.sx=new Float32Array(NS);this.sv=new Float32Array(NS);this.t=random()*9;this.seed=random()*9;this.ph=0;this.blink=1+random()*3;this.shut=0;this.off=0;this.air=this.run=this.cr=this.sl=this.wr=0;this.wall=1;this.pv=new V3();this.ac=new V3();this.gunP=new V3(0,.2,-.4);this.flipT=9;this.flipAx=0;this.sw=null;this.spawnT=9;this.hurt=0;this.doll=new Doll();this.build();thinShadows()}
 build(){const a=this.a,A=animal(a.char,a.team);this.key=a.char+a.team;if(!A)return;for(const r of this.rigs||[])r.free();this.rigs=[new Rig(A),new Rig(A)];for(const r of this.rigs){r.root.visible=false;this.root.add(r.root)}this.rig=this.rigs[0];this.parts=this.rig.p;this.reset()}
 /** The moving body (scaled, feet at its origin). `center` is its middle, also while it tumbles; `parts` are its joints. */
 get body(){return this.rig?.root}
 muzzleWorld(out){const R=this.rig,T=R?.gunT;if(!T||!R.root.visible){const a=this.a;return out.set(a.pos.x-sin(a.yaw)*.6,a.pos.y+a.height*.6,a.pos.z-cos(a.yaw)*.6)}return out.copy(T.muzzle).applyMatrix4(R.gun.matrixWorld)}
 reset(){const a=this.a;this.sx.fill(0);this.sv.fill(0);this.sx[SC]=a.scale||1;this.yaw=a.yaw;this.off=0;this.pv.copy(a.vel);this.ac.set(0,0,0);this.air=this.run=this.cr=this.sl=this.wr=0;this.flipT=9;this.sw=null;this.hurt=0;this.shut=0;if(this.rig){this.rig.flash.value=0;this.rig.face('open')}}
 spring(i,to,k,c,dt){const s=this.sv,x=this.sx;s[i]+=((to-x[i])*k-s[i]*c)*dt;return x[i]+=s[i]*dt}
 /** Back in play. If the rag doll is still lying around, it keeps its body and we wear the spare. */
 spawn(){if(this.doll.on&&this.doll.rig===this.rig){this.rig=this.rigs[this.rig===this.rigs[0]?1:0];this.parts=this.rig.p}this.reset();this.was=true;this.spawnT=0;this.sv[SQ]=5}
 /** Knocked out: this body becomes the rag doll. */
 knock(ev){if(!this.rig)return;this.was=false;const a=this.a,D=this.doll;if(D.on)D.pop();const R=this.rig;if(!R.root.visible){R.root.position.copy(a.pos);R.root.rotation.set(0,a.yaw,0);R.root.scale.setScalar(a.scale||1);R.setGun(a.weapon?.def)}
  const def=ev?.def,k=def?.knock??.6,dir=v3.set(0,0,0);if(ev?.dir)dir.copy(ev.dir);dir.y=0;if(dir.lengthSq()<.01)dir.copy(a.vel).setY(0);if(dir.lengthSq()<.01)dir.set(sin(a.yaw),0,cos(a.yaw));dir.normalize();
  const big=ev?.kind==='explode'||def?.proj?.explode?1:0,push=v2.copy(a.vel).multiplyScalar(.55);if(push.length()>9)push.setLength(9);const F=ev?.force??7+k*2+big*5;push.addScaledVector(dir,1.8+F*.6);push.y=max(push.y,0)*.5+3.3+F*.17+big*2.2;const P=new V3().copy(push),low=(ev?.pos?.y??9)<a.pos.y+a.height*.4;
  D.start(R,a,P,(low?-7:6)+(ev?.head?5:0)*(low?0:1)+k*1.2,this.scene);this.center.copy(D.mid)}
 hit(ev){const a=this.a,s=min(1.6,.35+(ev.dmg||10)/45)*(ev.melee?1.3:1),R=this.rig;if(!R)return;if(ev.kind==='burn'||ev.kind==='poison'){R.flash.value=max(R.flash.value,.1);this.sv[HZ]+=(random()-.5)*5;return}R.flash.value=max(R.flash.value,min(.6,.2+s*.22));                    // bright, but you still see who it is
  this.hurt=.16+s*.08;if(!ev.dir)return;const c=cos(this.yaw+this.off),n=sin(this.yaw+this.off),x=ev.dir.x*c-ev.dir.z*n,z=ev.dir.x*n+ev.dir.z*c,q=1/(a.scale||1);
  this.sv[RX]+=z*6.5*s*q;this.sv[RZ]-=x*6.5*s*q;this.sv[SQ]-=2.4*s*q;const h=ev.head?1.8:.7;this.sv[HX]+=z*8*s*h;this.sv[HZ]-=x*8*s*h;this.sv[LY]+=1.5*s;this.sv[AY]+=1.5*s}
 shot(def){const k=min(def?.kick??.8,3);this.sv[KZ]=min(this.sv[KZ]+1.6+k*1.5,7);this.sv[KP]=min(this.sv[KP]+3+k*4.2,17);this.sv[RX]=min(this.sv[RX]+.5+k*.9,5);if(k>1.3)this.sv[SQ]-=k*.5}
 swing(def){const m=def?.melee;const M=this.a.melee;this.sw={t:0,d:max(.12,M?.dur||m?.time||.42),style:m?.style||'knife',alt:M?.side?M.side<0:!this.lastAlt};this.lastAlt=this.sw.alt}
 land(sp){this.sv[SQ]-=clamp(sp*.62,1,9);this.sv[HX]-=clamp(sp*.45,0,6);this.sv[LY]+=clamp(sp*.2,0,2.5);this.sv[AY]+=clamp(sp*.12,0,1.5);this.flipT=9}
 jump(n){this.sv[SQ]+=3.4;if(n>1){this.flipT=0;this.flipAx=n>2?1:0}}

 update(dt){const a=this.a,D=this.doll;if(this.key!==a.char+a.team){D.pop(true);this.build()}if(!this.rig)return;D.update(dt);
  if(!a.alive){if(this.was)this.knock(null);if(!D.on)this.rig.root.visible=false;this.center.copy(D.mid);return}
  if(!this.was)this.spawn();const R=this.rig,r=R.root;this.center.set(a.pos.x,a.pos.y+.62*a.height,a.pos.z);
  if(a.isMe&&!this.force&&!G.rig?.third){r.visible=false;return}r.visible=true;if(!(dt>0))return;
  const cam=G.camera,far=cam?v.copy(cam.position).sub(a.pos).length()/(a.scale||1)/max(.3,1/(cam.zoom||1))*(min(cam.fov||75,75)/75):0;R.lod(far>(R.far?FAR-2:FAR));this.pose(dt,R,far)}

 pose(dt,R,far){const a=this.a,p=R.p,rest=R.rest,sx=this.sx,t=this.t+=dt,def=a.weapon?.def,over=G.phase==='over'&&G.actors.includes(a),win=over&&(this.won||G.match?.leader===a),st=a.status||{};
  // --- what is the body doing
  const vx=a.vel.x,vz=a.vel.z,h=hypot(vx,vz),cy=cos(a.yaw),sy=sin(a.yaw),fw=-sy*vx-cy*vz,rt=cy*vx-sy*vz,wall=a.wall?.on,ground=a.onGround,slide=a.slide?.on&&ground,dash=a.dash?.t>0,mv=h>.7,big=sqrt(sx[SC]||1);
  this.air=damp(this.air,ground||wall?0:1,ground?22:11,dt);this.sl=damp(this.sl,slide?1:0,13,dt);this.cr=damp(this.cr,a.crouch&&!slide?1:0,13,dt);const wl=wall?0:a.wall?.lean||0;this.wr=damp(this.wr,wall?1:min(.6,abs(wl)*.6),11,dt);if(wall)this.wall=a.wall.side||1;else if(abs(wl)>.05)this.wall=Math.sign(wl);this.stg=damp(this.stg||0,a.stagger>0?1:0,a.stagger>0?25:7,dt);this.slm=damp(this.slm||0,a.slam?1:0,16,dt);const {stg,slm}=this;this.run=damp(this.run,(ground&&!slide||wall)&&mv?min(h/10,1.35):0,14,dt);const {air,sl,cr,wr,run}=this;
  // legs point where it runs, chest where it aims; standing still the feet stay put until the twist gets too big
  let ang=mv?atan2(rt,fw):0,dir=1;if(abs(ang)>1.95){ang-=Math.sign(ang)*PI;dir=-1}const dy=wrapPi(a.yaw-this.yaw);this.yaw=a.yaw;
  if(mv||!ground||a.alive&&abs(dy)>1)this.off=damp(this.off,slide?wrapPi(atan2(-vx,-vz)-a.yaw)*.8:-ang*.8,slide?10:13,dt),this.turn=0;else{this.off=clamp(this.off-dy,-1,1);if(abs(this.off)>.75)this.turn=1;if(this.turn){this.off=damp(this.off,0,9,dt);if(abs(this.off)<.06)this.turn=0}}
  const off=this.off,yaw=a.yaw+off,cr2=cos(yaw),sr2=sin(yaw);
  // acceleration felt by the toy, in its own frame: drives lean, ears and tail
  v.copy(a.vel).sub(this.pv).multiplyScalar(1/dt);this.pv.copy(a.vel);const al=v.length();if(al>90)v.multiplyScalar(90/al);this.ac.lerp(v,1-exp(-9*dt));const gx=this.ac.x*cr2-this.ac.z*sr2,gz=this.ac.x*sr2+this.ac.z*cr2;
  // --- run cycle: a bounding scuttle
  const step=run*(1-sl),cyc=(1.5+h*.17)/big;this.ph+=(step>.03?cyc*dir:this.turn?2.4:0)*dt*TAU;const ph=this.ph,s1=sin(ph),c1=cos(ph),amp=min(1,step*1.1)+(this.turn?.25:0),bob=(1-abs(c1))*.13*amp;
  const idle=(1-min(1,step*3))*(1-air)*(1-sl),br=sin(t*2.3+this.seed),fz=st.frost>.02?sin(t*61)*.03*min(1,st.frost):0;
  // --- springs
  const vy=clamp(a.vel.y,-22,14),sq=this.spring(SQ,air*clamp(abs(vy)*.013,0,.17)+(dash?.12:0)-(over&&!win?.06:0),330,15,dt),rx=this.spring(RX,0,150,13,dt),rz=this.spring(RZ,0,150,13,dt),hx=this.spring(HX,0,190,12,dt),hz=this.spring(HZ,0,190,12,dt),kz=this.spring(KZ,0,320,21,dt),kp=this.spring(KP,0,260,19,dt),sc=this.spring(SC,a.scale||1,170,13,dt);
  // --- whole toy: tilt, squash, somersault
  let tx=clamp(-gz*-.0042,-.3,.3)-step*.17*dir*(1-wr*.4)+sl*.52-(dash?.3*(fw>=-1?1:-1):0),tz=clamp(-gx*.0062,-.42,.42)+wr*.42*this.wall;tx-=air*clamp(-vy*.012,-.1,.16)*(1-slm)+(a.jet?.22:0);tx+=slm*.3+stg*.22;if(run>1)tx-=(run-1)*.35*dir*(1-sl);
  if(sl>.05&&a.groundNormal){const n=a.groundNormal,nx=n.x*cr2-n.z*sr2,nz=n.x*sr2+n.z*cr2;tx+=sl*atan2(nz,max(.3,n.y));tz-=sl*atan2(nx,max(.3,n.y))}
  let fx=0,fzr=0;this.flipT+=dt/.44;const flip=this.flipT<1;if(flip){const f=smooth(this.flipT)*TAU*(fw<-1?-1:1);this.flipAx?fzr=-f*(rt<0?-1:1):fx=-f}
  let hop=0;if(win){const w=t*7.5;hop=abs(sin(w))*.3;this.sx[SQ]+=(cos(w*2)*-.05)*dt*8}
  const pop=this.spawnT<1?(this.spawnT+=dt/.32,1-exp(-6*this.spawnT)*cos(this.spawnT*9)):1,ky=clamp(1+sq+br*.006*idle-.05*amp*abs(c1)*abs(c1),.55,1.42),kx=1/sqrt(ky),S=max(.05,sc)*max(.05,pop),r=R.root;
  r.scale.set(S*kx,S*ky,S*kx);r.rotation.set(tx+rx*.55+fx,yaw,tz+rz*.55+fzr);r.position.copy(a.pos);if(flip){v.set(0,.78*S,0);r.position.y+=v.y;r.position.sub(v.applyQuaternion(r.quaternion))}r.position.y+=hop*S;if(fz)r.position.x+=fz;
  // --- hips and chest
  const H=HOLD[def?.cls]||HOLD.pistol,sw=this.sw,gunless=!def,low=cr*.21+sl*.17,pitch=clamp(a.pitch,-1.35,1.35),armed=gunless||win?0:1;
  let tw=H.twist*armed*(1-sl*.3),swg=0,sp=0;if(sw){const mt=a.melee?.t??-1;sw.t=mt>sw.t?mt:sw.t+dt/sw.d;if(sw.t>=1){this.sw=null}else swg=1}
  if(swg){const u=sw.t,k=sin(min(1,u*1.15)*PI);tw+=(sw.style==='slam'?0:sw.style==='stab'?-.7:sw.style==='knife'?-1.05:1.15*(sw.alt?1:-1)*cos(smooth(u*1.4)*PI))*k;sp=sw.style==='slam'?(.42-1.05*smooth((u-.26)/.24))*smooth(u/.15)*(1-smooth((u-.65)/.35)):-.24*k;if(sw.style==='slam'&&u>.45&&!sw.hit){sw.hit=1;this.sv[SQ]-=4.5}}
  const hp=p.hips;hp.position.y=rest.hips.y+bob-low+air*.02;hp.rotation.set(0,clamp(-off,-1.2,1.2)*.92+tw+s1*.13*amp,-s1*.1*amp);const by=clamp(pitch*.24,-.3,.3)-cr*.3+(over&&!win?-.18:0)+(a.shield?.on?-.12:0);p.body.rotation.set(by+sp+rx*.6+abs(c1)*.05*amp,0,rz*.6+sin(t*1.1+this.seed)*.018*idle);const bs=1+br*.012*idle;const bq=1-cr*.14;p.body.scale.set(bs*(1+cr*.05),bq,bs*(1+cr*.05));p.head.scale.set(1/(1+cr*.05),1/bq,1/(1+cr*.05));
  // --- legs
  for(let i=0;i<2;i++){const s=i?1:-1,o=i?p.legR:p.legL,R0=i?rest.legR:rest.legL,sn=s*s1,lift=max(0,s*c1*dir);let x=sn*1.02*amp,y=lift*.09*amp,z=0,l=1-low*1.55-lift*.1*amp;
   x=x*(1-air)+air*(vy>0?(i?.75:-.55):(i?.35:-.25)+sin(t*15+i*PI)*.22);x=x*(1-sl)+sl*(i?1.12:.78);z=s*(.05+air*.16+sl*.12+cr*.16);if(flip){x=1.25;l=.8}if(slm>.02){x+=(1.35-x)*slm;l+=(.9-l)*slm}if(win)x+=sin(t*7.5+i*PI)*.35;
   o.position.set(R0.x*(1-amp*.12),R0.y+bob+y-low*.62,R0.z);o.rotation.set(x,clamp(-off*.1,-.2,.2),z);o.scale.set(1,max(.55,l),1)}
  // --- head: looks where it aims, stays level, reacts late
  const near=far<FAR,look=idle*sin(t*.63+this.seed*3)*max(0,sin(t*.37+this.seed))*.35;e.set(clamp(pitch*.72,-.6,.62)-(by+sp)*.6-(tx-sl*.1)*.7+hx*.9-abs(c1)*.05*amp+(a.ads||0)*-.06+(over&&!win?-.3:0)+(win?.2:0),clamp(-off,-1.2,1.2)*.08-tw*.95+look-s1*.1*amp,hz*.9-tz*.55+s1*.05*amp+(a.ads||0)*-.13*armed+(win?sin(t*7.5)*.2:0),'YXZ');p.head.rotation.copy(e);
  // --- the gun: always along the aim, whatever the body does
  qB.copy(r.quaternion).multiply(hp.quaternion).multiply(p.body.quaternion).invert();e.set(pitch,a.yaw,0,'YXZ');qAim.setFromEuler(e);q.copy(qB).multiply(qAim);if(flip)q.slerp(q2.identity(),.7);const rl=a.weapon?.reload??-1,eq=clamp(a.weapon?.equip??1,0,1);
  let gx2=H.at[0],gy=H.at[1],gz2=H.at[2],up=H.up,gyaw=0,roll=0,la=H.sup;const sway=s1*.02*amp;gy+=(a.ads||0)*.06*(H.up?0:1)+abs(c1)*.03*amp+br*.006;gx2+=sway;gz2+=kz*.05*GUN;up+=kp*.055;
  if(a.sprint&&step>.8&&!H.up&&!(a.weapon?.fireT>0)){up-=.28;gyaw=.35;gx2-=.02}
  if(rl>=0&&rl<=1){const u=clamp((rl-.12)/.7,0,1),k=sin(u*PI);gy+=k*.42;gz2-=k*.14;gx2+=k*.1;roll=smooth(u)*TAU;up+=k*.5-(rl<.12?rl*3:0)-(u>=1?(1-rl)*1.6:0)}
  if(eq<1){up-=(1-eq)*1.3;gy-=(1-eq)*.12}
  if(a.shield?.on){gx2+=.08;gy-=.1;up+=.7*(H.up?0:1)}
  if(swg&&sw.style!=='knife'){const u=sw.t,w=smooth(u/.22)*(1-smooth((u-.7)/.3)),f=sw.style==='slam'?smooth((u-.26)/.26):smooth((u-.12)/.36);if(sw.style==='slam'){up+=w*(1.35-f*2.75);gy+=w*(.45-f*.55);gz2-=w*f*.14}else if(sw.style==='stab'){up-=w*1.05;gz2+=w*(.2-f*.5);gx2-=w*.1}else{const s=sw.alt?1:-1;up-=w*.95;gyaw+=w*s*(1.5-f*3);roll+=w*s*1.2;gx2+=w*s*(-.12+f*.05)-(w*.12);gz2-=w*.1;gy+=w*.08}}
  v.set(gx2,gy,gz2).applyQuaternion(q);v.y+=.29;if(pitch<0)v.z-=min(.12,-pitch*.12);const hand=p.hand;if(win){v.set(.34,.62,-.12)}hand.position.copy(v);q.multiply(q2.setFromEuler(e.set(up,gyaw,roll,'YXZ')));hand.quaternion.copy(q);R.gun.scale.setScalar(armed||win?max(.01,smooth(eq*2.2)):.01);R.gun.visible=!gunless;
  if(R.gunT!==(def?guns.get(def.id):null)||def&&!R.gunT)R.setGun(def);
  // --- paws: on the weapon, or doing what the body does
  let lx,ly,lz,ax,ay,az;v.set(0,-.03,.015).applyQuaternion(q).add(hand.position);ax=v.x;ay=v.y;az=v.z;
  if(rl>.12&&rl<.82&&!gunless){ax=.32;ay=.3+.12*sin(rl*9);az=-.32}
  const back=.3*s1*amp;if(gunless||la<0||rl>=0&&rl<=1){lx=-.4;ly=.13+abs(back)*.35;lz=-.12+back;if(rl>=0){lx=-.12;ly=.3;lz=-.38}}else if(la===0){v.set(-.05,-.045,-.01).applyQuaternion(q).add(hand.position);lx=v.x;ly=v.y;lz=v.z}else{v.set(-.045,-.01,-min(la,(R.gunT?.len||.4)*.6)).applyQuaternion(q).add(hand.position);lx=v.x;ly=v.y;lz=v.z}
  if(gunless){ax=.4;ay=.13+abs(back)*.35;az=-.12-back}
  if(!ground&&!wall&&(la<=0||gunless)){const f=air*.9;lx+=(-.5-lx)*f;ly+=(.48+sin(t*17)*.07-ly)*f;lz+=(-.05-lz)*f}
  if(sl>.1&&la<.21){lx+=(-.42-lx)*sl;ly+=(.42-ly)*sl;lz+=(.18-lz)*sl}if(wr>.1&&la<.21){lx+=(-.5-lx)*wr;ly+=(.4-ly)*wr;lz+=(-.02-lz)*wr}
  const fl=max(slm,stg*.8);if(fl>.05&&la<.21){lx+=(-.48-lx)*fl;ly+=(.6+sin(t*22)*.05-ly)*fl;lz+=(-.02-lz)*fl}if(a.shield?.on){lx=-.1;ly=.4;lz=-.42}if(win){lx=-.42;ly=.66;lz=-.06;ax=.36;ay=.64;az=-.1}
  const kn=swg&&sw.style==='knife';R.knife.visible=!!kn;if(kn){const u=sw.t,f=smooth((u-.06)/.28),w=1-smooth((u-.65)/.35);lx=-.52+f*.66*w;ly=.42-f*.08;lz=-.08-sin(min(1,f*1.1)*PI*.6)*.62*w}
  const K=kn||swg?1500:520,Cc=kn||swg?62:32;v.set(this.spring(LX,lx,K,Cc,dt),this.spring(LY,ly,K,Cc,dt),this.spring(LZ,lz,K,Cc,dt));R.arm('armL',v);v.set(this.spring(AX,ax,900,48,dt),this.spring(AY,ay,900,48,dt),this.spring(AZ,az,900,48,dt));R.arm('armR',v);
  // --- soft bits, face, flash
  if(near){const k=1/big,ex=this.spring(EX,clamp(gz*.012+vy*.02*air+c1*c1*.22*amp+hx,-.9,.9),120*k,8,dt),ez=this.spring(EZ,clamp(-gx*.012+s1*.12*amp+hz,-.7,.7),120*k,8,dt),tX=this.spring(TX,clamp(gz*.014-vy*.03*air+abs(c1)*.3*amp,-.9,.9),90*k,6,dt),tZ=this.spring(TZ,clamp(-gx*.02-s1*.45*amp+sin(t*(win?16:5))*(idle*.22+(win?.4:0)),-1,1),90*k,6,dt);
   if(p.earL)p.earL.rotation.set(rest.earL.r.x+ex*1.15,rest.earL.r.y,rest.earL.r.z+ez*.6+(sin(t*.9+this.seed)>.97?.25*sin(t*40):0));if(p.earR)p.earR.rotation.set(rest.earR.r.x+ex*1.05,rest.earR.r.y,rest.earR.r.z+ez*.7);if(p.tail)p.tail.rotation.set(rest.tail.r.x+tX*.7,rest.tail.r.y+tZ*.8,rest.tail.r.z+tZ*.2);
   for(let i=0;i<R.A.jig;i++){const o=p['jig'+i],b=rest['jig'+i].r;o.rotation.set(b.x+ex*.6*(i&1?.85:1),b.y,b.z+ez*.6*(i&1?1.15:1))}
   if((this.blink-=dt)<0){this.shut=.11;this.blink=random()<.2?.22:1.6+random()*3.6}}
  this.shut-=dt;this.hurt-=dt;R.face(this.shut>0||this.hurt>0?'shut':'open');if(p.eyeOpen&&R.f==='open')p.eyeOpen.scale.set(1,vy<-9?1.12:1,1);R.flash.value=R.flash.value>.02?R.flash.value*exp(-13*dt):0}
 dispose(){this.doll.pop(true);for(const r of this.rigs||[])r.free();this.root.removeFromParent();this.rigs=null;this.rig=null}
}
// ---- the game talks, the toys listen ---------------------------------------------------------------------------------------
const on=(n,f)=>bus.on(n,ev=>{if(ev)f(ev)}),pu=a=>a?.puppet instanceof Puppet?a.puppet:null;
on('shot',ev=>pu(ev.a)?.shot(ev.def));on('hit',ev=>{if(!ev.killed)pu(ev.v)?.hit(ev)});on('ko',ev=>{const p=pu(ev.v);if(p&&p.was!==false)p.knock(ev)});on('spawn',ev=>pu(ev.a)?.spawn());on('land',ev=>pu(ev.a)?.land(ev.speed||0));on('jump',ev=>pu(ev.a)?.jump(ev.n||1));on('walljump',ev=>pu(ev.a)?.jump(3));on('pad',ev=>{const p=pu(ev.a);if(p)p.sv[SQ]+=6});
on('dash',ev=>{const p=pu(ev.a);if(p){p.sv[SQ]+=3;p.sv[HX]+=4}});on('vault',ev=>{const p=pu(ev.a);if(p){p.sv[SQ]+=4;p.sv[RX]-=4}});on('slam',ev=>pu(ev.a)?.land(16));on('swing',ev=>pu(ev.a)?.swing(ev.def));on('block',ev=>{const p=pu(ev.a);if(p){p.sv[RX]+=3.5;p.sv[SQ]-=2}});on('card',ev=>{const p=pu(ev.a);if(p)p.sv[SQ]+=4});on('heal',ev=>{const p=pu(ev.a);if(p&&(ev.amount||0)>9)p.sv[SQ]+=2});
on('matchend',ev=>{for(const a of G.actors){const p=pu(a);if(p)p.won=a===ev.winner}});on('levelready',()=>{warm();for(const a of G.actors){const p=pu(a);if(p)p.won=false}});
on('explode',ev=>{for(const a of G.actors){const p=pu(a);if(p?.doll.on&&p.doll.t>.05&&ev.pos)p.doll.shove(ev.pos,(ev.r||2)*1.6,11)}});
/** Load-time warm-up: melt the guns before the fight so nobody hitches when a new one appears. */
export function warm(ids=Object.keys(WEAPONS)){for(const id of ids)if(WEAPONS[id])gunOf(WEAPONS[id])}
