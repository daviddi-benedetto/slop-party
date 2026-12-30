// Third-person toys: every plush player you see. Each animal is melted down once into a few skinned meshes (3 to 5 draw calls instead of 30+), then moved
// entirely by code: the spring body in wobble.js (hips, belly, chest, head), aim-driven paws, a floppy tumbling rag doll after a knockout. Nothing is allocated per frame.
let fadeDt=-1;import * as THREE from 'three';import * as kit from '../kit.js';import {bus,clamp,smooth,wrapPi,TAU} from '../util.js';import {G} from './state.js';import {WEAPONS} from '../weapons/index.js';import {Wobble} from './wobble.js';import {defSound,play} from '../audio.js';import {RACES,hexOf,sanitize,defaultOf} from '../characters/look.js';
const {sin,cos,abs,min,max,sqrt,PI,exp,atan2,acos,random}=Math,hypot=(x,y)=>sqrt(x*x+y*y),mix=(a,b,t)=>a+(b-a)*t,
 // like damp() in util.js, but the powers for whole numbers are worked out once per picture, not once per toy and limb
 FADE=new Float64Array(32),damp=(a,b,k,dt)=>{if(dt!==fadeDt){fadeDt=dt;for(let i=0;i<32;i++)FADE[i]=exp(-i*dt)}return b+(a-b)*(k<32&&k===(k|0)?FADE[k]:exp(-k*dt))},
 V3=THREE.Vector3,Q4=THREE.Quaternion,GUN=1.35,FAR=12,SOFT=24,THIN=5900,REST=.285,DOLL=3;
const v=new V3(),v2=new V3(),v3=new V3(),d3=new V3(),q=new Q4(),q2=new Q4(),qB=new Q4(),qAim=new Q4(),e=new THREE.Euler(0,0,0,'YXZ'),m4=new THREE.Matrix4(),DOWN=new V3(0,-1,0),XA=new V3(1,0,0),UP=new V3(0,1,0),WHITE=new THREE.Color(1,1,1);

// ---- melting a toy down ------------------------------------------------------------------------------------------------
// Materials with a shader of their own and painted corners (skin) keep both.
// Fur of any colour becomes one mesh, everything untextured becomes one mesh ("solid": colour, roughness, metal, clearcoat and glow live in the vertices), textured things keep their material.
const isFur=m=>m.customProgramCacheKey?.()==='plushfur',plain=m=>(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.emissiveMap&&!m.bumpMap&&!m.alphaMap&&!m.transparent&&!m.flatShading&&m.side===THREE.FrontSide&&!Object.hasOwn(m,'onBeforeCompile')&&(m.emissiveIntensity===0||m.emissive.getHex()===0||m.emissive.getHex()===m.color.getHex());
/** Collect the triangles of every mesh under root (in root space), sorted by the material they end up with. boneOf(mesh)->index. Plain typed arrays, one entry per corner point: P place, N normal, U cloth, D fold, T colour, S surface, B bone, C how many triangles use it, I triangles. */
function collect(root,boneOf,skip){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),L=[],nm=new THREE.Matrix3(),M=new THREE.Matrix4(),I=new THREE.Matrix4(),F=Float32Array;
 const note=(o,W)=>{const m=Array.isArray(o.material)?o.material[0]:o.material,f=isFur(m),p=!f&&plain(m),key=f?'fur':p?'solid':m.uuid,g=o.geometry,n=g.attributes.position.count;let b=by.get(key);if(!b)by.set(key,b={kind:f?'fur':p?'solid':'tex',paint:!f&&!p&&!!m.vertexColors&&!!g.attributes.color,mat:m,shadow:o.castShadow,n:0,k:0});L.push([o,W.clone(),b,m,f]);b.n+=n;b.k+=g.index?g.index.count:n};
 const walk=o=>{if(skip?.(o))return;if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,I);note(o,M.multiplyMatrices(inv,o.matrixWorld).multiply(I))}else if(o.isMesh)note(o,M.multiplyMatrices(inv,o.matrixWorld));for(const c of o.children)walk(c)};walk(root);
 for(const b of by.values()){const n=b.n;Object.assign(b,{P:new F(n*3),N:new F(n*3),U:new F(n*2),D:new F(n),T:new F(n*3),S:new F(n*4),B:new Uint8Array(n),C:new Uint16Array(n),I:new Uint32Array(b.k)});b.n=b.k=0}
 // the numbers of one attribute, whatever way they were stored
 const raw=(a,w)=>{if(!a)return null;if(a.array instanceof F&&!a.isInterleavedBufferAttribute&&a.itemSize===w)return a.array;const r=new F(a.count*w);for(let i=0;i<a.count;i++)for(let j=0;j<w;j++)r[i*w+j]=a.getComponent(i,j);return r};
 for(const[o,W,b,m,f]of L){const g=o.geometry,A=g.attributes,n=A.position.count,o0=b.n,{P,N,U,D,T,S,B,C}=b,p=raw(A.position,3),q=raw(A.normal,3),u=raw(A.uv,2),l=m.vertexColors||f?raw(A.color,3):null,c=m.color||WHITE,bone=boneOf(o),e=W.elements,s0=m.roughness??.5,s1=m.metalness??0,s2=m.clearcoat??0,s3=m.emissive?.getHex()?m.emissiveIntensity:0,x=nm.getNormalMatrix(W).elements;
  for(let i=0;i<n;i++){const i3=i*3,j=o0+i,j3=j*3,X=p[i3],Y=p[i3+1],Z=p[i3+2];P[j3]=e[0]*X+e[4]*Y+e[8]*Z+e[12];P[j3+1]=e[1]*X+e[5]*Y+e[9]*Z+e[13];P[j3+2]=e[2]*X+e[6]*Y+e[10]*Z+e[14];
   if(q){const a=q[i3],d=q[i3+1],h=q[i3+2],nx=x[0]*a+x[3]*d+x[6]*h,ny=x[1]*a+x[4]*d+x[7]*h,nz=x[2]*a+x[5]*d+x[8]*h,k=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);N[j3]=nx*k;N[j3+1]=ny*k;N[j3+2]=nz*k}else N[j3+1]=1;
   if(u){U[j*2]=u[i*2];U[j*2+1]=u[i*2+1]}if(f&&l)D[j]=l[i3];if(l&&!f){T[j3]=c.r*l[i3];T[j3+1]=c.g*l[i3+1];T[j3+2]=c.b*l[i3+2]}else{T[j3]=c.r;T[j3+1]=c.g;T[j3+2]=c.b}
   const j4=j*4;S[j4]=s0;S[j4+1]=s1;S[j4+2]=s2;S[j4+3]=s3;B[j]=bone}
  const ix=g.index?.array,k=ix?ix.length:n,flip=W.determinant()<0;for(let i=0;i<k;i++){let r=i;if(flip&&i%3)r=i%3===1?i+1:i-1;const t=o0+(ix?ix[r]:r);b.I[b.k++]=t;C[t]++}b.n+=n}
 return[...by.values()]}
/** Weld points into an indexed geometry. cell = 0: exact copy; cell > 0: everything within one cell melts together (the far-away version). What comes out (g.soup) can be welded again, coarser. */
function weld(b,cell,skinned,fine){const n=b.P.length/3,size=2**Math.ceil(Math.log2(n*2+2)),tab=new Int32Array(size).fill(-1),K=9,keys=new Int32Array(n*K),of=new Int32Array(n).fill(-1),first=new Int32Array(n),ct=new Float64Array(n),tex=b.kind==='tex'&&!b.paint,k=new Int32Array(K),PP=new Float64Array(n*3),NN=new Float64Array(n*3),c0=cell||1e-4,R=Math.round,{P:bP,N:bN,U:bU,D:bD,T:bT,S:bS,B:bB,C:bC}=b;let m=0;
 for(let i=0;i<n;i++){const w=bC[i];if(!w)continue;const i3=i*3,c=1/(fine?.[bB[i]]?c0*fine[bB[i]]:c0);k[0]=R(bP[i3]*c);k[1]=R(bP[i3+1]*c);k[2]=R(bP[i3+2]*c);k[6]=bB[i];
  if(cell){k[3]=bN[i3]*.3+bN[i3+1]*.8+bN[i3+2]*.52>0?1:0;if(tex){k[7]=R(bU[i*2]*.6);k[8]=R(bU[i*2+1]*.6)}else k[7]=R(sqrt(bT[i3])*6)|R(sqrt(bT[i3+1])*6)<<8|R(sqrt(bT[i3+2])*6)<<16}
  else{k[3]=R(bN[i3]*40);k[4]=R(bN[i3+1]*40);k[5]=R(bN[i3+2]*40);if(tex){k[7]=R(bU[i*2]*2000);k[8]=R(bU[i*2+1]*2000)}else{k[7]=R(bT[i3]*255)|R(bT[i3+1]*255)<<8|R(bT[i3+2]*255)<<16;k[8]=R(bD[i]*50)+R(bS[i*4]*50)*64+R(bS[i*4+3]*10)*4096}}
  let h=2166136261;for(let j=0;j<K;j++)h=Math.imul(h^k[j],16777619)^h>>>13;h=(h^h>>>15)&size-1;
  for(;;){const t=tab[h];if(t<0){const m3=m*3;tab[h]=m;keys.set(k,m*K);first[m]=i;ct[m]=w;for(let j=0;j<3;j++){PP[m3+j]=cell?bP[i3+j]*w:bP[i3+j];NN[m3+j]=cell?bN[i3+j]*w:bN[i3+j]}of[i]=m++;break}
   const o=t*K;let j=0;while(j<K&&keys[o+j]===k[j])j++;if(j===K){of[i]=t;ct[t]+=w;if(cell)for(let j=0;j<3;j++){PP[t*3+j]+=bP[i3+j]*w;NN[t*3+j]+=bN[i3+j]*w}break}h=h+1&size-1}}
 const src=b.I,I=new Uint32Array(src.length),had=cell?new Set():null;let ni=0;for(let i=0;i<src.length;i+=3){const x=of[src[i]],y=of[src[i+1]],z=of[src[i+2]];if(x===y||y===z||x===z)continue;if(had){const p=min(x,y,z),q=p===x?y:p===y?z:x,r=p===x?z:p===y?x:y,h=(p*m+q)*m+r;if(had.has(h))continue;had.add(h)}I[ni++]=x;I[ni++]=y;I[ni++]=z}
 // everything in one cell ends in one spot, also where colour or cloth changes: no cracks
 if(cell){const at=new Map(),W=new Array(m);for(let i=0;i<m;i++){const o=i*K,h=(((keys[o]+2048)*4096+keys[o+1]+2048)*4096+keys[o+2]+2048)*2+(fine?.[keys[o+6]]?1:0);let c=at.get(h);if(!c)at.set(h,c=[0,0,0,0]);c[3]+=ct[i];for(let j=0;j<3;j++)c[j]+=PP[i*3+j];W[i]=c}for(let i=0;i<m;i++)for(let j=0;j<3;j++)PP[i*3+j]=W[i][j]/W[i][3]}
 const g=new THREE.BufferGeometry(),F=Float32Array,s=g.soup={kind:b.kind,paint:b.paint,P:new F(m*3),N:new F(m*3),U:new F(m*2),D:new F(m),T:new F(m*3),S:new F(m*4),B:new Uint8Array(m),C:new Uint16Array(m),I:I.slice(0,ni)},add=(name,a,w,norm)=>g.setAttribute(name,new THREE.BufferAttribute(a,w,norm)),si=skinned&&new Uint8Array(m*4),sw=skinned&&new Uint8Array(m*4),col=b.kind==='fur'&&new F(m*3);
 for(let i=0;i<m;i++){const f=first[i],i3=i*3,f3=f*3,l=1/(sqrt(NN[i3]**2+NN[i3+1]**2+NN[i3+2]**2)||1);for(let j=0;j<3;j++){s.P[i3+j]=PP[i3+j];s.N[i3+j]=NN[i3+j]*l;s.T[i3+j]=bT[f3+j];if(col)col[i3+j]=bD[f]}s.U[i*2]=bU[f*2];s.U[i*2+1]=bU[f*2+1];s.D[i]=bD[f];for(let j=0;j<4;j++)s.S[i*4+j]=bS[f*4+j];s.B[i]=bB[f];s.C[i]=min(65535,ct[i]);if(skinned)skinned(bB[f],PP[i3],PP[i3+1],PP[i3+2],si,sw,i*4)}
 add('position',s.P,3);add('normal',s.N,3);if(tex)add('uv',s.U,2);if(col)add('color',col,3);if(b.paint)add('color',s.T,3);else if(!tex)add('aTint',s.T,3);if(b.kind==='solid')add('aSurf',s.S,4);if(skinned){add('skinIndex',si,4);add('skinWeight',sw,4,true)}g.setIndex(new THREE.BufferAttribute(m>65535?s.I:new Uint16Array(s.I),1));return g}
/** Who pulls on which spot of the skin. The trunk bends smoothly from belly to chest, the tummy and the cheeks hang on little bones of their own; everything else is stiff.
 People (L = length of their legs) also get knees and ankles, a neck that stays in its collar while the head turns, and skirts and robes that go along with the thighs. */
function softSkin(I,inv,top,L,wild){return(bone,x,y,z,si,sw,o)=>{let a=bone,b=bone,c=bone,d=bone,wb=0,wc=0,wd=0;v.set(x,y,z);
  if(bone===I.body||bone===I.chest){v.applyMatrix4(inv[I.body]);const u=smooth((v.y+.03)/.44),pull=L?.75*smooth((-.065-v.y)/.2):0,t=.85*exp(-(((v.y-.09)/.17)**2))*smooth((.06-v.z)/.3)*(1-pull/.75);a=I.body;b=I.chest;c=I.belly;wc=t;wb=u*(1-t);if(pull>0){const r=.5+.5*clamp(v.x/.07,-1,1);b=I.legL;d=I.legR;wb=pull*(1-r);wd=pull*r}}
  else if(bone===I.head){v.applyMatrix4(inv[I.head]);b=I.jowl;wb=.9*smooth((top-v.y)/.17)*(.4+.6*smooth((abs(v.x)-.03)/.17))*smooth((.12-v.z)/.22);if(L&&!wild){wb*=smooth((v.y-.07)/.12);c=I.chest;wc=(1-smooth((v.y+.03)/.16))*(1-smooth((hypot(v.x,v.z)-.155)/.05))}}
  else if(L&&(bone===I.legL||bone===I.legR)){v.applyMatrix4(inv[bone]);const r=bone===I.legR;b=r?I.kneeR:I.kneeL;c=r?I.footR:I.footL;wc=smooth((.15-L-v.y)/.08);wb=smooth((.085-L*.5-v.y)/.17)*(1-wc)}
  const B=Math.round(wb*255),C=Math.round(wc*255),D=min(255-B-C,Math.round(wd*255));si[o]=a;si[o+1]=b;si[o+2]=c;si[o+3]=d;sw[o]=255-B-C-D;sw[o+1]=B;sw[o+2]=C;sw[o+3]=D}}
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

/** The average colour of a piece of cloth, for the version from very far away. */
const dyes=new WeakMap();function dye(m){const t=m.map;let c=dyes.get(t);if(!c){c=new THREE.Color(1,1,1);try{const k=document.createElement('canvas');k.width=k.height=8;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(t.image,0,0,8,8);const d=x.getImageData(0,0,8,8).data,q=[0,0,0];for(let i=0;i<256;i++)if(i%4<3)q[i%4]+=d[i]/255/64;c.setRGB(...q,THREE.SRGBColorSpace)}catch{}dyes.set(t,c)}return c.clone().multiply(m.color)}
/** Everything in one mesh with painted corners: one draw call for a toy more than 24 m away, and for the shadow of every toy. */
function whole(parts){let n=0,k=0;for(const x of parts){n+=x.far.attributes.position.count;k+=x.far.index.count}const P=new Float32Array(n*3),N=new Float32Array(n*3),T=new Float32Array(n*3),S=new Float32Array(n*4),si=new Uint8Array(n*4),sw=new Uint8Array(n*4),I=new Uint16Array(k);let o=0,q=0;
 for(const x of parts){const a=x.far.attributes,m=a.position.count,ix=x.far.index.array;P.set(a.position.array,o*3);N.set(a.normal.array,o*3);si.set(a.skinIndex.array,o*4);sw.set(a.skinWeight.array,o*4);if(x.kind==='solid'){T.set(a.aTint.array,o*3);S.set(a.aSurf.array,o*4)}else if(x.kind==='tex'&&a.color){T.set(a.color.array,o*3);for(let i=0;i<m;i++)S[(o+i)*4]=.7}else{const c=x.kind==='tex'?x.mat.map?dye(x.mat):x.mat.color:null;for(let i=0;i<m;i++){const j=(o+i)*3,d=c?1:1-.4*a.color.getX(i);T[j]=(c?c.r:a.aTint.getX(i))*d;T[j+1]=(c?c.g:a.aTint.getY(i))*d;T[j+2]=(c?c.b:a.aTint.getZ(i))*d;S[(o+i)*4]=.95}}for(let i=0;i<ix.length;i++)I[q++]=ix[i]+o;o+=m}
 const g=new THREE.BufferGeometry(),add=(k,a,w,f)=>g.setAttribute(k,new THREE.BufferAttribute(a,w,f));add('position',P,3);add('normal',N,3);add('aTint',T,3);add('aSurf',S,4);add('skinIndex',si,4);add('skinWeight',sw,4,true);g.setIndex(new THREE.BufferAttribute(I,1));g.boundingSphere=parts[0].near.boundingSphere;return g}
const animals=new Map(),guns=new Map();
const RACE_OF=Object.fromEntries(Object.entries(RACES).map(([r,x])=>[x.char,r]));
/** Every toy is a look now. An old character id ('Bear') without one, or with the look of somebody else, wears the classic clothes of its race. */
export function dressed(id,look){const r=RACE_OF[id];return look&&(!r||r==='human'||look.race===r)?look:r?defaultOf(r):look}
/** One toy in one team colour: shared geometry, the bare skeleton and which node is which part. */
function animal(...o){const g=sewing(...o);let r;do r=g.next();while(!r.done);return r.value}
/** The same work in slices: every yield is a place where the game may draw a picture in between. */
function*sewing(id,team,look){if(G.chars?.Person&&(look=dressed(id,look)))id='Person';const key=id+team+(look?JSON.stringify(look):'');let A=animals.get(key);if(A){animals.delete(key);animals.set(key,A);return A}      /* used again: last in the queue to be forgotten */ const def=G.chars?.[id]||G.chars?.Bear||Object.values(G.chars||{})[0];if(!def)return null;const c=def.build({team,kit,look});yield 1;const wild=!!c.look?.coat,p=c.parts,E=p.eyes||{},root=c.root,chest=new THREE.Group(),belly=new THREE.Group(),jowl=new THREE.Group();
 // three extra bones: a chest that bends over the belly (head, arms, gun and scarves move over to it), a tummy and a pair of cheeks
 root.updateMatrixWorld(true);{const up=[p.head,p.armL,p.armR,p.hand],bi=p.body.matrixWorld.clone().invert(),holds=(o,x)=>{for(;x;x=x.parent)if(x===o)return true};for(const j of p.jiggle||[])if(v.setFromMatrixPosition(j.matrixWorld).applyMatrix4(bi).y>.2)up.push(j);for(const o of[...p.body.children])if(up.some(x=>holds(o,x)))chest.add(o)}
 p.body.add(chest,belly);belly.position.set(0,.1,-.1);p.head.add(jowl);jowl.position.set(0,.05,-.12);
 const legs=p.legL.position.y>.5?p.legL.position.y:0,joint={};if(legs)for(const x of['L','R']){const k=joint['knee'+x]=new THREE.Group(),f=joint['foot'+x]=new THREE.Group();k.position.y=-legs*.5;f.position.y=.1-legs*.5;p['leg'+x].add(k);k.add(f)}      // people have long legs: knee halfway, ankle 10 cm above the sole
 const named={hips:p.hips,body:p.body,chest,belly,jowl,head:p.head,armL:p.armL,armR:p.armR,legL:p.legL,legR:p.legR,hand:p.hand,tail:p.tail,earL:p.earL,earR:p.earR,eyeOpen:E.open,eyeKo:E.ko,eyeLid:E.lids,eyeHappy:E.happy,...joint,mCalm:p.mouths?.calm,mOh:p.mouths?.oh,mGrin:p.mouths?.grin};
 (p.jiggle||[]).forEach((g,i)=>named['jig'+i]=g);root.position.set(0,0,0);root.rotation.set(0,0,0);root.scale.setScalar(1);const eyeSet=new Set([E.open,E.ko,E.lids,E.happy,...Object.values(p.mouths||{})]),bones=[root],index=new Map([[root,0]]);for(const k in named)if(named[k]&&!index.has(named[k])&&named[k]!==p.hand){index.set(named[k],bones.length);bones.push(named[k])}
 const boneOf=o=>{while(o&&!index.has(o))o=o.parent;return o?index.get(o):0},soup=collect(root,boneOf,o=>!o.visible&&!eyeSet.has(o)),inv=bones.map(b=>b.matrixWorld.clone().invert()),id_=k=>index.get(named[k]),hInv=inv[id_('head')];
 // cheeks start under the eyes; a wide thing on top of the head is a hat, a small one a tuft
 let top=.24;const box=(p.jiggle||[]).map(()=>[9,-9,9,-9]),J=(p.jiggle||[]).map(j=>index.get(j)),eo=id_('eyeOpen');for(const b of soup)for(let i=0;i<b.B.length;i+=3){const k=b.B[i],j=J.indexOf(k);if(k!==eo&&j<0)continue;v.fromArray(b.P,i*3).applyMatrix4(hInv);if(k===eo)top=min(top,v.y-.015);else{const x=box[j];x[0]=min(x[0],v.x);x[1]=max(x[1],v.x);x[2]=min(x[2],v.y);x[3]=max(x[3],v.y)}}
 const hats=(p.jiggle||[]).map((j,i)=>{let o=j;while(o&&o!==p.head)o=o.parent;const x=box[i],y=(x[2]+x[3])/2;return!o||J.includes(index.get(j.parent))||y<(wild?.52:.36)?0:x[1]-x[0]>.26?1:2});
 const I={};for(const k in named)if(named[k])I[k]=index.get(named[k]);const sk=softSkin(I,inv,top,legs,wild),sphere=new THREE.Sphere(new V3(0,.8,0),1.5),fine=[];for(const k of['eyeOpen','eyeKo','eyeLid','eyeHappy','mCalm','mOh','mGrin'])if(I[k])fine[I[k]]=.3;
 // the far-away version: melt coarser and coarser until the whole toy is light enough, but leave the face its eyes
 const thin=()=>{let c=.044;for(let i=0;i<4;i++){let n=0;for(const x of parts){x._f?.dispose();x._f=weld(x.soup,c,sk,fine);delete x._f.soup;x._f.boundingSphere=sphere;n+=x._f.index.count/3}if(n<=THIN)break;c*=min(1.6,1.02*(n/THIN)**.85)}for(const x of parts)x.soup=null};
 yield 2;const sewn=[];for(const b of soup){sewn.push(weld(b,0,sk));if(b.n>9000)yield 3}const parts=soup.map((b,i)=>({kind:b.kind,mat:b.mat,shadow:b.shadow,near:sewn[i],soup:null,_f:null,get far(){if(!this._f)thin();return this._f}}));for(const x of parts){x.near.boundingSphere=sphere;x.soup=x.near.soup;delete x.near.soup}
 // how thick it is lying down: half the depth of the tummy, half the head (hair included)
 let shape=FAT,front=0,back=0;if(legs){const X=[9,-9,9,-9];for(const b of soup)for(let i=0;i<b.B.length;i+=5){const k=b.B[i];if(k!==I.body&&k!==I.chest&&k!==I.head)continue;v.fromArray(b.P,i*3).applyMatrix4(k===I.head?hInv:inv[I.body]);const o=k===I.head?2:0;if(!o&&v.y>.12&&v.y<.36&&abs(v.x)<.2){front=max(front,-v.z);back=max(back,v.z)}if(o?v.y<.2||v.y>.38:v.y<0||v.y>.2)continue;X[o]=min(X[o],v.z);X[o+1]=max(X[o+1],v.z)}shape=(wild?plush:slim)(p.hips.position.y,clamp((X[1]-X[0])*.47,.12,wild?.3:.24),clamp((X[3]-X[2])*.47,.145,wild?.31:.23))}
 // the longer an ear or a tail, the further it swings
 const reach=k=>{let d=0;if(I[k])for(const b of soup)for(let i=0;i<b.B.length;i+=3)if(b.B[i]===I[k])d=max(d,v.fromArray(b.P,i*3).applyMatrix4(inv[I[k]]).length());return d},flop=wild?clamp(max(reach('earL'),reach('earR'))/.17,.8,2.1):1,wag=wild?clamp(reach('tail')/.3,.8,1.7):1;
 // strip the meshes off: what is left is the skeleton. Mark nodes so that clones can find them again
 const rm=[];root.traverse(o=>o.isMesh&&rm.push(o));for(const o of rm)o.removeFromParent();const tag=o=>{for(const ch of[...o.children]){tag(ch);if(!ch.children.length&&!index.has(ch)&&ch!==p.hand)ch.removeFromParent()}};tag(root);root.traverse(o=>{o.userData={}});bones.forEach((b,i)=>b.userData.bone=i);for(const k in named)if(named[k])(named[k].userData.part||=[]).push(k);
 const colors=c.look?[hexOf(c.look,'skin'),hexOf(c.look,wild?'coat2':'hairColor')]:[];
 A={root,parts,inv,hats,legs,shape,name:c.name||def.name,n:bones.length,jig:(p.jiggle||[]).length,colors,wild,push:wild?clamp(front-.23,0,.15):0,back:back||.29,flop,wag,team,si:max(0,parts.findIndex(x=>x.kind==='solid')),_w:null,get whole(){return this._w||=whole(this.parts)}};animals.made=(animals.made||0)+1;animals.set(key,A);if(animals.size>24){const[k0,o]=animals.entries().next().value;animals.delete(k0);for(const x of o.parts){x.near.dispose();x._f?.dispose()}o._w?.dispose()}return A}
/** The outline of a toy caught in the middle of a sprint, a few hundred triangles: what a dash leaves behind (fx/trails.js). Made from the far-away version, so it has the right ears, hat and tail and costs 2 ms instead of building everything again. */
function silhouette(A,cell=.058){const root=A.root.clone(true),bones=[],p={},at=new Map(),P=[],n=[],I=[],had=new Set(),hide=new Set(),R=(o,x,z)=>{if(o){o.rotation.x=x;if(z!==undefined)o.rotation.z=z}};root.traverse(o=>{if(o.userData.bone!==undefined)bones[o.userData.bone]=o;for(const k of o.userData.part||[]){p[k]=o;if(/^eye[KLH]|^mOh|^mGrin/.test(k))hide.add(o.userData.bone)}});
 R(p.legL,1.05);R(p.legR,-.75);R(p.kneeL,-.7);R(p.kneeR,-.75);R(p.footR,-.5);R(p.armL,-1,-.5);R(p.armR,.8,.5);R(p.body,-.3);R(p.head,.2);R(p.earL,.6);R(p.earR,.6);R(p.tail,-.4);root.updateMatrixWorld(true);const M=bones.map((b,i)=>b.matrixWorld.clone().multiply(A.inv[i]));
 for(const x of A.parts){const g=x.far,a=g.attributes,ix=g.index,of=[];for(let i=0;i<a.position.count;i++){if(hide.has(a.skinIndex.getX(i))){of.push(-1);continue}v2.set(0,0,0);for(let j=0;j<4;j++){const w=a.skinWeight.getComponent(i,j);if(w>0)v2.addScaledVector(v.fromBufferAttribute(a.position,i).applyMatrix4(M[a.skinIndex.getComponent(i,j)]),w)}
   const h=(Math.round(v2.x/cell)+512)*1048576+(Math.round(v2.y/cell)+512)*1024+Math.round(v2.z/cell)+512;let k=at.get(h);if(k===undefined){at.set(h,k=n.length);n.push(0);P.push(0,0,0)}n[k]++;P[k*3]+=v2.x;P[k*3+1]+=v2.y;P[k*3+2]+=v2.z;of.push(k)}
  for(let i=0;i<ix.count;i+=3){const a=of[ix.getX(i)],b=of[ix.getX(i+1)],c=of[ix.getX(i+2)];if(a<0||b<0||c<0||a===b||b===c||a===c)continue;const m=min(a,b,c),q=m===a?b:m===b?c:a,r=m===a?c:m===b?a:b,h=(m*4096+q)*4096+r;if(had.has(h))continue;had.add(h);I.push(a,b,c)}}
 for(let i=0;i<n.length;i++)for(let j=0;j<3;j++)P[i*3+j]/=n[i];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/** How far away a toy looks to whoever at this screen sees it best: metres on a full screen at 75 degrees. In a view of half the height everything is half as big, so the simple version can come sooner. */
function seenFrom(a){let d=1e9;for(const s of G.seats||[]){const c=s===G.seat?G.camera:s.camera;if(!c||s.actor===a&&!s.rig?.third&&G.seats.length>1)continue;d=min(d,v.copy(c.position).sub(a.pos).length()*min(c.fov||75,75)/75/(s.view?.h||1))}return d/(a.scale||1)}
/** One tiny stand-in per kind of surface on every gun. main.js lets the graphics card prepare these while loading, so a gun that first appears in the middle of a fight costs nothing. */
export const samples=new THREE.Group();const sampled=new Set();
function sample(g){g.traverse(o=>{const m=o.material;if(!o.isMesh||Array.isArray(m))return;const A=o.geometry.attributes,k=m.uuid+Object.keys(A).sort().join()+(A.color?.itemSize||'')+!!o.isInstancedMesh+!!o.instanceColor;if(sampled.has(k))return;sampled.add(k);
 const t=new THREE.BufferGeometry();for(const n in A)t.setAttribute(n,new THREE.BufferAttribute(new Float32Array(A[n].itemSize*3),A[n].itemSize));const x=o.isInstancedMesh?new THREE.InstancedMesh(t,m,1):new THREE.Mesh(t,m);if(o.instanceColor)x.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(3),3);x.receiveShadow=o.receiveShadow;samples.add(x)})}
/** One weapon melted to one or two meshes, big enough to recognise across the map. */
function gunOf(def){let T=guns.get(def.id);if(T)return T;T={parts:[],muzzle:new V3(0,.04,-.3),back:0,len:.4};try{const g=def.build(kit);sample(g);def.anim?.(g,{t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0},.016);if(g.userData.muzzle)T.muzzle.copy(g.userData.muzzle);T.muzzle.multiplyScalar(GUN);T.muzzle2=g.userData.muzzle2?.clone().multiplyScalar(GUN)||null;g.scale.setScalar(1);
  const w=new THREE.Group();g.scale.setScalar(GUN);w.add(g);const soup=collect(w,()=>0,o=>!o.visible);let z0=9,z1=-9;for(const b of soup)for(let i=2;i<b.P.length;i+=3){z0=min(z0,b.P[i]);z1=max(z1,b.P[i])}T.len=-z0;T.back=z1;
  T.parts=soup.map(b=>({near:weld(b,0),far:weld(b,.022),shadow:b.shadow,mat:b.kind==='solid'?gunMat||=toyMat('solid',null,NOFLASH):b.mat}))}catch(err){console.warn('puppet gun '+def.id,err)}guns.set(def.id,T);return T}
let gunMat,starMesh,knifeTpl;
/** Four fat stars that circle a knocked-out head, as a single mesh. */
function stars(){if(!starMesh){const g=new THREE.Group(),y=kit.mat(kit.C.yellow,{rough:.3,glow:.7}),geo=kit.extrude(kit.star(.085,.045),.03,.014,2);for(let i=0;i<4;i++){const a=i/4*TAU;g.add(kit.mesh(geo,y,cos(a)*.34,i%2*.05,sin(a)*.34,0,-a+PI/2,.2))}starMesh=kit.bake(g).children[0];starMesh.castShadow=false}return new THREE.Mesh(starMesh.geometry,starMesh.material)}
/** The toy knife that comes out for a quick jab. */
function knife(){if(!knifeTpl){const g=new THREE.Group(),C=kit.C,s=new THREE.Shape();s.moveTo(-.035,0);s.lineTo(-.04,.2);s.quadraticCurveTo(-.03,.31,.035,.34);s.lineTo(.04,0);s.closePath();g.add(kit.mesh(kit.extrude(s,.012,.01),kit.metal(0xdfe6ee),0,.03,0),kit.mesh(kit.rbox(.13,.035,.055,.016),kit.plastic(C.amber),0,.02,0),kit.mesh(kit.cap(.028,.09),kit.plastic(C.red),0,-.06,0));
  knifeTpl=collect(g,()=>0).map(b=>weld(b,0))}const m=new THREE.Mesh(knifeTpl[0],gunMat||=toyMat('solid',null,NOFLASH));m.castShadow=true;return m}

/** How far the tail has to turn to lie flat along the body: up along the back if it points up, else down between the legs. */
function foldOf(R){const A=R.A,g=A.whole.attributes,i=R.sk.bones.indexOf(R.p.tail);if(i<0)return 0;d3.setFromMatrixPosition(m4.copy(A.inv[i]).invert());v2.set(0,0,0);for(let j=0;j<g.position.count;j++)if(g.skinIndex.getX(j)===i)v2.add(v.fromBufferAttribute(g.position,j).sub(d3));return v2.z>0?atan2(v2.z,abs(v2.y))*(v2.y<0?1:-1):0}
/** Height of the middle of the eyes over the neck joint. */
function eyeY(R){const A=R.A,g=A.whole.attributes,B=R.sk.bones,i=B.indexOf(R.p.eyeOpen),M=A.inv[B.indexOf(R.p.head)];let y0=9,y1=-9;for(let j=0;j<g.position.count;j++)if(g.skinIndex.getX(j)===i){v.fromBufferAttribute(g.position,j).applyMatrix4(M);y0=min(y0,v.y);y1=max(y1,v.y)}return y0<y1?(y0+y1)/2:.27}
/** A living copy of an animal: skeleton, skin, and the gun in its paws. */
class Rig{
 constructor(A){this.A=A;this.flash={value:0};this.root=A.root.clone(true);const bones=[];this.p={};this.root.traverse(o=>{if(o.userData.bone!==undefined)bones[o.userData.bone]=o;for(const k of o.userData.part||[])this.p[k]=o});
  const p=this.p;this.rest={};for(const k in p)this.rest[k]={r:p[k].rotation.clone(),y:p[k].position.y,x:p[k].position.x,z:p[k].position.z};
  this.sk=new THREE.Skeleton(bones,A.inv.map(m=>m.clone()));this.skins=A.parts.map(x=>{const m=new THREE.SkinnedMesh(x.near,toyMat(x.kind,x.mat,this.flash));m.boundingSphere=x.near.boundingSphere;m.castShadow=x.shadow;m.receiveShadow=true;this.root.add(m);m.bind(this.sk,new THREE.Matrix4());return m});
  this.root.rotation.order='YXZ';for(const k of['hips','body','chest','head'])p[k].rotation.order='YXZ';this.w=new Wobble(A.jig);A.hats.forEach((h,i)=>this.w.hat[i]=h);this.gun=new THREE.Group();p.hand.add(this.gun);this.gunT=null;this.gunM=[];this.knife=knife();this.knife.visible=false;p.armL.add(this.knife);this.knife.position.set(0,-.34,-.05);this.knife.scale.setScalar(1.15);this.knife.rotation.set(-2.65,0,0);this.far=false;this.lv=0;this.skins[A.si].castShadow=true;this.face('open');this.mouth('calm')}
 /** 'open' | 'shut' | 'ko' | 'happy' (two little arches, for toys that have them) */
 face(f){if(f==='happy'&&!this.p.eyeHappy)f='open';if(f===this.f)return;this.f=f;const p=this.p,s=(o,on)=>o&&o.scale.setScalar(on?1:1e-4);if(p.eyeOpen)p.eyeOpen.visible=true;s(p.eyeOpen,p.eyeHappy?f==='open':f!=='ko');s(p.eyeKo,f==='ko');s(p.eyeLid,f==='shut');s(p.eyeHappy,f==='happy')}
 /** 'calm' | 'oh' (just hit) | 'grin' (won), for toys that have more than one mouth. */
 mouth(m){if(m===this.mo||!this.p.mCalm)return;this.mo=m;const p=this.p;for(const[o,k]of[[p.mCalm,'calm'],[p.mOh,'oh'],[p.mGrin,'grin']])if(o){o.visible=true;o.scale.setScalar(k===m||k==='calm'&&!(m==='oh'?p.mOh:p.mGrin)?1:1e-4)}}
 setGun(def){const T=def?gunOf(def):null;if(T===this.gunT)return;this.gunT=T;for(const m of this.gunM)m.removeFromParent();this.gunM=T?T.parts.map(x=>{const m=new THREE.Mesh(this.far?x.far:x.near,x.mat);m.castShadow=x.shadow;m.receiveShadow=true;this.gun.add(m);return m}):[]}
 /** 0 = near, 1 = the light version, 2 = the light version in one piece (one draw call). */
 lod(l){l=+l;if(l===this.lv)return;this.lv=l;this.far=l>0;this.wear(l)}
 wear(l){const A=this.A,k=l?'far':'near';this.skins.forEach((m,i)=>{const on=l<2||i===A.si;m.visible=on;if(on)m.geometry=l>1?A.whole:A.parts[i][k]});this.gunM.forEach((m,i)=>m.geometry=this.gunT.parts[i][k])}
 /** Swing a limb from its joint so its end reaches (x,y,z) in body space. Plush arms may slide out of the shoulder a little and stretch. */
 arm(k,t){const o=this.p[k],r=this.rest[k];d3.set(t.x-r.x,t.y-r.y,t.z-r.z);let l=d3.length()||1e-3;const slip=clamp(l-REST,0,.11);d3.multiplyScalar(1/l);o.position.set(r.x+d3.x*slip,r.y+d3.y*slip,r.z+d3.z*slip);l=clamp((l-slip)/REST,.82,1.34);o.quaternion.setFromUnitVectors(DOWN,d3);const w=1/sqrt(l);o.scale.set(w,l,w)}
 /** Bend a leg: th = thigh (+ forward), kn = knee (0 straight, - bent), ft = foot (+ toes up). */
 leg(i,th,kn,ft){const p=this.p;(i?p.legR:p.legL).rotation.x=th;(i?p.kneeR:p.kneeL).rotation.x=kn;(i?p.footR:p.footL).rotation.x=ft}
 /** From now on the bones are worked out and sent to the graphics card once per picture, not once per view, shadow and pass. Set `moved` after changing the pose. */
 once(){const k=this.sk,f=k.update;this.moved=true;k.update=()=>{if(!this.moved)return;this.moved=false;f.call(k)}}
 free(){this.root.removeFromParent();this.gun.removeFromParent();for(const m of this.skins)m.material.dispose();this.sk.dispose()}
}

// Shadows are drawn from the far-away version of every toy (in one piece: one draw call instead of 3 to 8) and gun: a shadow map dot is 2.5 cm, nobody can see the difference, and it saves most of the triangles of that pass.
const rigsOf=f=>{for(const a of G.actors){const R=a.puppet?.rigs;if(R)for(let i=0;i<R.length;i++)if(R[i].lv<2&&R[i].root.visible)R[i].wear(f?2:R[i].lv)}};
function thinShadows(){const S=G.renderer?.shadowMap;if(!S||S.thin)return;S.thin=true;const draw=S.render;S.render=function(list,scene,cam){if(scene!==G.scene||!list.length)return draw.call(this,list,scene,cam);rigsOf(true);try{draw.call(this,list,scene,cam)}finally{rigsOf(false)}}}

// ---- rag doll ----------------------------------------------------------------------------------------------------------
// Eight soft balls joined by sticks: hip, head, shoulders, paws, feet. Enough to land on its face, roll down stairs and flop over an edge.
const HIP=0,HEAD=1,SL=2,SR=3,PL=4,PR=5,FL=6,FR=7,NB=8,W=[.35,.4,.7,.7,2,2,1.4,1.4];
// rb = radius of each ball, at = where they sit in a standing toy, hip/up = height of the hips, distance hips to head, fold = where the trunk starts to bend, st = sticks [a,b,length,mode]: mode 0 = stick, 1 = at least, -1 = at most
const FAT={rb:[.29,.35,.15,.15,.1,.1,.13,.13],at:[[0,.5,0],[0,1.21,0],[-.28,.8,0],[.28,.8,0],[-.42,.52,-.08],[.42,.52,-.08],[-.17,.12,-.04],[.17,.12,-.04]],hip:.5,up:.71,fold:.57,star:.5,
 st:[[HIP,HEAD,.46,1],[HIP,HEAD,.72,-1],[HEAD,SL,.38,1],[HEAD,SR,.38,1],[HEAD,SL,.52,-1],[HEAD,SR,.52,-1],[HIP,SL,.36,1],[HIP,SR,.36,1],[HIP,SL,.42,-1],[HIP,SR,.42,-1],[SL,SR,.5,1],[SL,SR,.57,-1],[SL,PL,.31,-1],[SR,PR,.31,-1],[SL,PL,.2,1],[SR,PR,.2,1],[HIP,PL,.36,1],[HIP,PR,.36,1],[HEAD,PL,.42,1],[HEAD,PR,.42,1],[PL,PR,.3,1],[HIP,FL,.43,-1],[HIP,FR,.43,-1],[HIP,FL,.34,1],[HIP,FR,.34,1],[HEAD,FL,.62,1],[HEAD,FR,.62,1],[FL,FR,.25,1],[SL,FR,.48,1],[SR,FL,.48,1]]};
/** The rag doll of a person: slim, long legs that fold at the knee, no arms (their two balls only stop it from rolling like a log). h = height of the hips, t = half as thick as the tummy, k = half as thick as the head. */
const slim=(h,t,k)=>{const f=h-.075;return{rb:[t,k,.11,.11,.07,.07,.07,.07],at:[[0,h,0],[0,h+.77,0],[-.1,h+.36,0],[.1,h+.36,0],[-.19,h+.13,-.02],[.19,h+.13,-.02],[-.095,.075,0],[.095,.075,0]],hip:h,up:.77,fold:h+.1,star:.4,
 st:[[HIP,HEAD,.52,1],[HIP,HEAD,.785,-1],[HEAD,SL,.38,1],[HEAD,SR,.38,1],[HEAD,SL,.46,-1],[HEAD,SR,.46,-1],[HIP,SL,.34,1],[HIP,SR,.34,1],[HIP,SL,.4,-1],[HIP,SR,.4,-1],[SL,SR,.19,1],[SL,SR,.22,-1],[SL,PL,.28,-1],[SR,PR,.28,-1],[SL,PL,.2,1],[SR,PR,.2,1],[HIP,PL,.19,1],[HIP,PR,.19,1],[HEAD,PL,.5,1],[HEAD,PR,.5,1],[PL,PR,.34,1],[HIP,FL,f*1.01,-1],[HIP,FR,f*1.01,-1],[HIP,FL,f*.5,1],[HIP,FR,f*.5,1],[HEAD,FL,.7,1],[HEAD,FR,.7,1],[FL,FR,.15,1],[FL,FR,.62,-1],[SL,FR,.5,1],[SR,FL,.5,1]]}};
/** The rag doll of an animal: short legs with knees, a round tummy, arms, and a head as big as the rest. */
const plush=(h,t,k)=>{const f=h-.075;return{rb:[t,k,.14,.14,.085,.085,.08,.08],at:[[0,h,0],[0,h+.78,0],[-.25,h+.35,0],[.25,h+.35,0],[-.39,h+.1,-.06],[.39,h+.1,-.06],[-.12,.075,0],[.12,.075,0]],hip:h,up:.78,fold:h+.1,star:.2+k,
 st:[[HIP,HEAD,.56,1],[HIP,HEAD,.795,-1],[HEAD,SL,.42,1],[HEAD,SR,.42,1],[HEAD,SL,.54,-1],[HEAD,SR,.54,-1],[HIP,SL,.37,1],[HIP,SR,.37,1],[HIP,SL,.45,-1],[HIP,SR,.45,-1],[SL,SR,.45,1],[SL,SR,.52,-1],[SL,PL,.31,-1],[SR,PR,.31,-1],[SL,PL,.2,1],[SR,PR,.2,1],[HIP,PL,.36,1],[HIP,PR,.36,1],[HEAD,PL,.46,1],[HEAD,PR,.46,1],[PL,PR,.34,1],[HIP,FL,f*1.04,-1],[HIP,FR,f*1.04,-1],[HIP,FL,f*.55,1],[HIP,FR,f*.55,1],[HEAD,FL,.72,1],[HEAD,FR,.72,1],[FL,FR,.2,1],[FL,FR,.6,-1],[SL,FR,.48,1],[SR,FL,.48,1]]}};
const HANG=['earL','earR','tail'];let combat=null;      // combat.js, for its black holes; there once a level is ready
const hitN=new V3(),hitP=new V3();
const cast=(o,d,l)=>{const h=G.world?.ray?.(o,d,l,true);if(!h)return false;hitN.copy(h.normal);hitP.copy(h.point);if(hitN.dot(d)>0)hitN.negate();return true};
class Doll{
 constructor(){this.x=[];this.v=[];this.o=[];for(let i=0;i<NB;i++){this.x.push(new V3());this.v.push(new V3());this.o.push(new V3())}this.on=false;this.star=stars();this.star.visible=false;this.gp=new V3();this.gv=new V3();this.gw=new V3();this.mid=new V3();this.pv=new V3();this.sn=new V3(0,1,0);this.sq=0;this.sv=0}
 start(rig,a,push,spin,scene){this.rig=rig;const K=this.K=rig.A.shape;this.a=a;this.on=true;this.t=0;this.s=a.scale||1;this.floor=a.pos.y;this.sq=0;this.sv=3;this.bumps=0;this.sqk=-1;this.n=0;this.still=0;this.twitch=false;this.flat=0;this.pulled=0;this.cheek=0;this.side=random()<.5?-1:1;this.pv.copy(push);rig.w.drunk=0;rig.w.dizzy=0;const r=rig.root;scene?.add(this.star);
  q.copy(r.quaternion);for(let i=0;i<NB;i++){this.x[i].set(...K.at[i]).multiplyScalar(this.s).applyQuaternion(q).add(r.position);this.v[i].copy(push)}
  // tip it over in the direction it was thrown: the head end gets more, the feet less, plus a bit of twist
  v.crossVectors(UP,push).normalize();if(!v.lengthSq())v.set(1,0,0);v.multiplyScalar(spin);v2.set(0,(random()-.5)*7,0).add(v);v3.copy(this.x[HIP]).lerp(this.x[HEAD],.4);for(let i=0;i<NB;i++){d3.copy(this.x[i]).sub(v3);this.v[i].add(v.crossVectors(v2,d3))}
  for(const i of[PL,PR,FL,FR])this.v[i].add(v.set(random()-.5,random(),random()-.5).multiplyScalar(5));
  // the gun flies off on its own
  const g=rig.gun;this.gunOn=!!rig.gunT&&!!scene;if(this.gunOn){g.updateWorldMatrix(true,false);g.matrixWorld.decompose(this.gp,q2,v);if(!rig.root.visible||!isFinite(this.gp.x)||this.gp.distanceTo(r.position)>4)this.gp.copy(this.x[SR]);scene.add(g);g.position.copy(this.gp);g.quaternion.copy(q2);g.scale.setScalar(this.s);this.gv.copy(push).multiplyScalar(.7).add(v.set(random()*3-1.5,3.5,random()*3-1.5));this.gw.set(random()*12-6,random()*12-6,random()*12-6)}
  rig.root.visible=true;rig.knife.visible=false;rig.face('ko');rig.mouth('oh');rig.p.hips.position.y=rig.rest.hips.y;rig.p.hips.rotation.set(0,0,0);for(const k of['legL','legR'])rig.p[k].scale.setScalar(1);rig.p.head.rotation.set(0,0,0);rig.p.hips.position.x=rig.rest.hips.x;rig.p.hips.position.z=rig.rest.hips.z;this.pose(0)}
 /** Shove it (explosions keep juggling it). */
 shove(p,r,power){this.still=0;for(let i=0;i<NB;i++){d3.copy(this.x[i]).sub(p);const l=d3.length();if(l<r){d3.y=max(d3.y,l*.2)+.5;this.v[i].addScaledVector(d3.normalize(),power*(1-l/r))}}}
 /** A black hole near by: it is dragged in on a spiral, and the final blast throws it out again. */
 drag(dt){const L=combat?.projectiles;if(L)for(let i=0;i<L.length;i++){const p=L[i];if(!p.alive||!(p.hole>0))continue;const far=max(7,p.pull||0),l=d3.subVectors(p.pos,this.x[HIP]).length();if(l>far)continue;this.still=0;this.pulled=.1;const g=(30+24*(1-l/far))*dt;for(let j=0;j<NB;j++){d3.subVectors(p.pos,this.x[j]);const m=d3.length()||1;d3.multiplyScalar(g*min(1,m*2)/m);this.v[j].add(d3);this.v[j].x+=d3.z*.35;this.v[j].z-=d3.x*.35;this.v[j].y+=9*dt;this.v[j].multiplyScalar(exp(-1.6*dt))}}}
 step(h){const {x,v:V,o,s}=this,{rb:RB,st:STICK,up:UPL}=this.K,grav=15.5*h,k=exp(-.25*h);let slam=0;this.odd=this.odd?0:1;
  // stuffing wants to be straight again: a weak push between hip and head, so it unfolds with a bounce
  d3.subVectors(x[HEAD],x[HIP]);{const l=d3.length()||1e-4,f=clamp((UPL*s-l)*95-(v.subVectors(V[HEAD],V[HIP]).dot(d3)/l)*1.6,-30,30)*h/l;V[HEAD].addScaledVector(d3,f);V[HIP].addScaledVector(d3,-f*.6)}
  for(let i=0;i<NB;i++){V[i].y-=grav;V[i].multiplyScalar(k);if(V[i].lengthSq()>900)V[i].setLength(30);o[i].copy(x[i]);x[i].addScaledVector(V[i],h)}
  for(let n=0;n<4;n++)for(let c=0;c<STICK.length;c++){const S=STICK[c],A=x[S[0]],B=x[S[1]],L=S[2]*s;d3.subVectors(B,A);const l=d3.length()||1e-4;if(S[3]===1?l>=L:S[3]===-1&&l<=L)continue;const wa=W[S[0]],wb=W[S[1]],f=(l-L)/l/(wa+wb)*(S[3]?.6:1);A.addScaledVector(d3,f*wa);B.addScaledVector(d3,-f*wb)}
  for(let i=0;i<NB;i++){const r=RB[i]*s;let hit=0;d3.subVectors(x[i],o[i]);const l=d3.length();v3.copy(V[i]);
   if(l>1e-3){d3.multiplyScalar(1/l);if(cast(o[i],d3,l+r)){const g=v.subVectors(x[i],hitP).dot(hitN);if(g<r){x[i].addScaledVector(hitN,r-g);hit=1;v2.copy(hitN)}}}
   if(G.world){if(i<4||hit||(i+this.odd&1)){v.copy(x[i]);v.y+=r*.5;if(cast(v,DOWN,r*1.5)&&hitN.y>.3){const g=hitP.y+r-x[i].y;if(g>0){x[i].y+=g;hit=1;v2.copy(hitN)}}}}else if(x[i].y<this.floor+r){x[i].y=this.floor+r;hit=1;v2.copy(UP)}
   V[i].subVectors(x[i],o[i]).multiplyScalar(1/h);
   if(hit){const vn=v3.dot(v2),un=V[i].dot(v2);V[i].addScaledVector(v2,-un);V[i].multiplyScalar(exp(-(i<2?3.2:5.5)*(this.pulled>0?.3:this.t<1.1?1:this.t<1.7?5.5:10)*h));if(i<2)this.flat=.12;if(vn<-1.6){V[i].addScaledVector(v2,-vn*(i<2?.55:.4));if(i<4&&-vn>slam){slam=-vn;this.sn.copy(v2)}}}}
  if(slam>2&&this.n<4&&this.t-this.sqk>.13){this.sqk=this.t;
   // the whole toy bounces, not just the ball that touched: up from the floor, and it keeps rolling the way it was thrown
   const up=min(6.5,slam*(.62-.07*min(5,this.n))),sp=(random()-.5)*4;v3.copy(x[HIP]).lerp(x[HEAD],.5);v2.crossVectors(this.sn,V[HIP]).setY(0);const l=v2.length();l>.3?v2.multiplyScalar(min(5,l*.9+1.5)/l):v2.set(sp,0,-sp);v2.y=sp;
   for(let i=0;i<NB;i++){const u=V[i].dot(this.sn);if(u<up)V[i].addScaledVector(this.sn,(up-u)*.85);d3.copy(x[i]).sub(v3);V[i].add(v.crossVectors(v2,d3))}
   play('toysqueak',{pos:x[HIP],vol:min(1,.3+slam*.07),arg:{p:(1.1-.07*this.n++)/sqrt(s),k:min(1,slam/9)}})}
  if(slam>3.5&&this.bumps<5&&this.t>.08){this.bumps++;this.rig.w.v[6]-=min(slam,12)*.35;this.sv-=min(slam,14)*.9;burst({pos:this.x[HIP],n:min(4+slam|0,12),colors:DUST,kind:'puff',size:.16*s,size2:.42*s,speed:2.2,dir:UP,spread:1,life:.5,drag:3,jitter:.25*s});if(slam>6)burst({pos:this.x[HIP],n:4,colors:STUFF,kind:'fluff',size:.09*s,speed:3.5,dir:UP,spread:.8,life:.9,gravity:5,drag:1.5})}}
 pose(dt){const {rig,x,s,K}=this,r=rig.root,b=rig.p,rest=rig.rest,W=rig.w;d3.addVectors(x[SL],x[SR]).multiplyScalar(.5).sub(x[HIP]).normalize();v.subVectors(x[SR],x[SL]);v.addScaledVector(d3,-v.dot(d3)).normalize();v2.crossVectors(v,d3);m4.makeBasis(v,d3,v2);r.quaternion.setFromRotationMatrix(m4);
  const end=clamp((this.t-(DOLL-.28))/.28,0,1),swell=1+.38*end*end+.05*end*sin(this.t*70),sy=clamp(1+this.sq,.55,1.36),sw=1/sqrt(sy);r.scale.set(s*sw*swell,s*sy*swell,s*sw*swell);r.position.copy(x[HIP]).addScaledVector(d3,-K.hip*s*sy);rig.flash.value=end*.75;
  q.copy(r.quaternion).invert();const loc=(i,out)=>out.copy(x[i]).sub(r.position).applyQuaternion(q).multiplyScalar(1/s);b.body.rotation.set(0,0,0);b.body.scale.setScalar(1);b.body.position.set(0,0,0);
  // what hangs on it goes on flying when the body stops
  if(dt>0){v.copy(this.v[HIP]).lerp(this.v[HEAD],.4);v2.copy(v).sub(this.pv).applyQuaternion(q);this.pv.copy(v);W.shift(v2.x*.8,v2.y*.8,v2.z*.8);W.update(dt,this.v[HIP].y)}W.soft(b,rest);
  // the trunk folds between hip and head: chest first, then the neck, then the head lolls after both
  loc(HEAD,v);const uy=max(.12,v.y-K.fold),fx=clamp(atan2(v.z,uy),-1.25,1.25),fz=clamp(-atan2(v.x,uy),-1.1,1.1);W.chest(b.chest,fx*.62,W.twist*.6,fz*.62);v2.copy(DOWN).applyQuaternion(q);const lying=this.flat>0,back=lying?max(0,v2.z):0;this.cheek=damp(this.cheek,lying?max(0,-v2.z)*this.side*1.15:0,lying?11:4,dt);b.head.rotation.set(fx*.55+W.rx(3)*1.2,W.headTwist+this.cheek,fz*.55+W.rz(3)*1.2);      // face down it turns its head and lies on a cheek
  const cy=1+W.crown,cx=1/sqrt(cy);b.head.scale.set(cx,cy,cx);b.head.position.y=rest.head.y+W.neck*.6;
  qB.copy(b.chest.quaternion).invert();const paw=(i,k)=>{loc(i,v).y-=rest.hips.y;v.sub(b.chest.position).applyQuaternion(qB);rig.arm(k,v)};paw(PL,'armL');paw(PR,'armR');for(const k of['legL','legR']){const R=rest[k];loc(k==='legL'?FL:FR,v);v.x-=R.x;v.y-=R.y;v.z-=R.z;b[k].position.set(R.x,R.y,R.z);const l=v.length();b[k].quaternion.setFromUnitVectors(DOWN,v.normalize());
   // a foot that comes closer than the leg is long bends the knee
   if(rig.A.legs){const L=R.y,A=L*.5,B=L*.5-.075,d=clamp(l,.14,A+B),th=acos(clamp((A*A+d*d-B*B)/(2*A*d),-1,1)),kn=acos(clamp((A*A+B*B-d*d)/(2*A*B),-1,1))-PI;b[k].quaternion.multiply(q2.setFromAxisAngle(XA,th));const c=k==='legL'?'L':'R';b['knee'+c].rotation.x=kn;b['foot'+c].rotation.x=-.4+.08*kn}}
  if(dt>0){v.copy(this.v[HEAD]).applyQuaternion(q);const m=lying?.35:1.2,w=clamp(clamp(v.length()*.09,0,.8)*(v.z>0?-1:1)+W.rx(3),-m,m),fold=back>0?rig.A.fold??=foldOf(rig):0;for(let i=0;i<3;i++){const k=HANG[i];if(b[k])b[k].rotation.x=damp(b[k].rotation.x,rest[k].r.x+w+(i>1?back*fold:0),12,dt)}}      // on the floor ears and tail stay close to the body, on its back it lies on its tail
  this.mid.copy(x[HIP]).lerp(x[HEAD],.45);const S=this.star,p=smooth((this.t-.3)/.2)*(1-end);S.visible=p>.01;S.position.copy(x[HEAD]);S.position.y+=(K.star+.03*sin(this.t*6))*s;S.rotation.set(.12*sin(this.t*3),-this.t*5.5,.12*cos(this.t*3));S.scale.setScalar(max(.001,p*s))}
 update(dt){if(!this.on)return;this.t+=dt;const n=dt>.03?3:dt>.0175?2:1;this.flat-=dt;this.pulled-=dt;this.drag(dt);if(this.still<.3||!this.twitch){for(let i=0;i<n;i++)this.step(dt/n);let m=0;for(let i=0;i<NB;i++)m=max(m,this.v[i].lengthSq());this.still=m<.12&&this.t>.6?this.still+dt:0;
   if(this.still>.25&&!this.twitch){this.twitch=true;this.still=0;this.v[random()<.5?FL:FR].y+=2.6;this.v[HEAD].y+=.6}}      // it lies still, one last kick of a leg, then nothing moves any more (and costs nothing)
  this.sv+=(-this.sq*340-this.sv*13)*dt;this.sq+=this.sv*dt;this.pose(dt);
  if(this.gunOn){const g=this.rig.gun,l=this.gv.length()*dt;this.gv.y-=15.5*dt;if(l>1e-4&&cast(this.gp,d3.copy(this.gv).normalize(),l+.09*this.s)){this.gp.copy(hitP).addScaledVector(hitN,.09*this.s);const vn=this.gv.dot(hitN);this.gv.addScaledVector(hitN,-vn*1.4).multiplyScalar(.62);this.gw.multiplyScalar(-.45)}else if(!G.world&&this.gp.y<this.floor+.1){this.gp.y=this.floor+.1;this.gv.multiplyScalar(.5);this.gv.y=abs(this.gv.y);this.gw.multiplyScalar(.5)}else this.gp.addScaledVector(this.gv,dt);
   g.position.copy(this.gp);const w=this.gw.length();if(w>.05)g.quaternion.premultiply(q.setFromAxisAngle(d3.copy(this.gw).multiplyScalar(1/w),w*dt));g.scale.setScalar(this.s*(1-smooth((this.t-DOLL+.15)/.15)))}
  if(this.t>=DOLL||this.x[HIP].y<(G.level?.killY??-60)-6)this.pop()}
 /** The end: bursts into stuffing. */
 pop(quiet){if(!this.on)return;this.on=false;const R=this.rig,s=this.s,p=v3.copy(this.x[HIP]).lerp(this.x[HEAD],.5);R.root.visible=false;this.star.visible=false;this.star.removeFromParent();R.p.hand.add(R.gun);R.gun.position.set(0,0,0);R.gun.quaternion.identity();R.gun.scale.setScalar(1);R.flash.value=0;if(quiet)return;
  if(!G.fx?.hits)burst({pos:p,n:22,colors:STUFF,kind:'fluff',size:.17*s,size2:.05*s,speed:5,dir:UP,spread:1,life:1.3,gravity:4,drag:2.2,jitter:.3*s});burst({pos:p,n:10,colors:STUFF,kind:'puff',size:.3*s,size2:.8*s,speed:1.8,dir:UP,spread:1,life:.55,drag:3,jitter:.3*s});burst({pos:p,n:10,colors:[...R.A.colors,R.A.team],kind:'chunk',size:.075*s,speed:5.5,dir:UP,spread:.9,life:1.2,gravity:14,drag:.6,bounce:true,jitter:.2*s});bus.emit('pop',{a:this.a,pos:p.clone(),s})}
}
// a rubber toy squeezed: up while the air goes out, a wobbly sigh back in
defSound('toysqueak',(v,{p=1,k=.5}={})=>{v.tone({type:'triangle',f:560*p,f2:1240*p*(1+k*.25),t:.07,g:.2}).tone({type:'square',f:1130*p,f2:1500*p,t:.05,g:.035,lp:3200}).tone({type:'triangle',f:1080*p,f2:640*p,t:.15,g:.12,delay:.075,fm:{f:34,d:55}}).noise({type:'bandpass',f:2600*p,f2:1500,q:1.4,t:.12,g:.07});if(k>.45)v.thump(.35*k,105,.12)},{vol:.75,min:.05});
const DUST=[0xf4e6cc,0xe2cfae],STUFF=[0xfffaf0,0xfff1dc,0xf6e6cf],burst=o=>{try{G.fx?.particles?.burst?.(o)}catch{}};

// ---- the living toy ------------------------------------------------------------------------------------------------------
// How each kind of weapon is carried, in aim space around the chest: at = grip, sup = where the left paw goes along the barrel, up = tilt, twist = shoulder turned in
const HOLD={pistol:{at:[.15,.03,-.42],sup:.0,twist:-.12,up:0},smg:{at:[.17,.0,-.37],sup:.2,twist:-.35,up:0},rifle:{at:[.18,-.01,-.34],sup:.27,twist:-.45,up:0},heavy:{at:[.24,-.1,-.28],sup:.26,twist:-.5,up:0},staff:{at:[.25,-.02,-.38],sup:.2,twist:-.4,up:.42},melee:{at:[.27,-.02,-.36],sup:-1,twist:-.15,up:1.05},thrown:{at:[.33,.12,-.3],sup:-1,twist:-.2,up:.35}};HOLD.sniper=HOLD.shotgun=HOLD.rifle;
// springs, by slot: position then speed
const SQ=0,RX=1,RZ=2,HX=3,HZ=4,KZ=5,KP=6,EX=7,EZ=8,TX=9,TZ=10,LX=11,LY=12,LZ=13,AX=14,AY=15,AZ=16,SC=17,NS=18;
export class Puppet{
 constructor(actor,scene){this.a=actor;this.scene=scene||G.scene;this.center=new V3();this.root=new THREE.Group();this.root.name='puppet';this.scene?.add(this.root);this.sx=new Float32Array(NS);this.sv=new Float32Array(NS);this.t=random()*9;this.seed=random()*9;this.ph=0;this.blink=1+random()*3;this.shut=0;this.off=0;this.air=this.run=this.cr=this.sl=this.wr=0;this.wall=1;this.pv=new V3();this.ac=new V3();this.gunP=new V3(0,.2,-.4);this.flipT=9;this.flipAx=0;this.sw=null;this.spawnT=9;this.hurt=0;this.joy=0;this.dn=0;this.doll=new Doll();this.build();thinShadows()}
 build(){const a=this.a,A=animal(a.char,a.team,a.look);this.key=a.char+a.team;this.look=a.look;if(!A)return;for(const x of A.parts)x.far;A.whole;for(const r of this.rigs||[])r.free();this.rigs=[new Rig(A),new Rig(A)];for(const r of this.rigs){r.once();r.root.visible=false;this.root.add(r.root)}this.rig=this.rigs[0];this.parts=this.rig.p;this.reset()}
 /** The moving body (scaled, feet at its origin). `center` is its middle, also while it tumbles; `parts` are its joints. */
 get body(){return this.rig?.root}
/** Which toy this is (the same object for the same look and colour), and its outline in a sprint. */
 get kind(){return this.rig?.A}
 silhouette(){return this.rig?silhouette(this.rig.A):null}
/** Where a name belongs: just above the head, also while it tumbles. */
 tagAt(out){const a=this.a,s=a.scale||1;return this.doll.on?out.copy(this.doll.mid).setY(this.doll.mid.y+.75*s):out.set(a.pos.x,a.pos.y+a.height+.32*s,a.pos.z)}
/** Live tip of the barrel. Two pistols take turns: next = the one about to fire, otherwise the one that fired last. */
 muzzleWorld(out,next=false){const R=this.rig,T=R?.gunT;if(!T||!R.root.visible){const a=this.a;return out.set(a.pos.x-sin(a.yaw)*.6,a.pos.y+a.height*.6,a.pos.z-cos(a.yaw)*.6)}const n=this.a.weapon?.shots||0;return out.copy(T.muzzle2&&(next?n%2===1:n>0&&n%2===0)?T.muzzle2:T.muzzle).applyMatrix4(R.gun.matrixWorld)}
 reset(){const a=this.a;a.headAt?.set(0,0,0);this.lookY=this.lookP=0;this.lookT=0;this.goo=0;this.thrown=this.blown=0;this.eye=null;this.sx.fill(0);this.sv.fill(0);this.sx[SC]=a.scale||1;this.yaw=a.yaw;this.off=0;this.pv.copy(a.vel);this.ac.set(0,0,0);this.air=this.run=this.cr=this.sl=this.wr=0;this.flipT=9;this.sw=null;this.hurt=0;this.joy=0;this.dn=0;this.shut=0;if(this.rig){this.rig.flash.value=0;this.rig.w.reset();this.rig.face('open')}}
 /** Who matters right now: whoever hit me a moment ago, at the end the winner, else the nearest toy in front of me. */
 whom(over){const a=this.a,L=G.actors,b=a.lastHitBy;if(!over&&b&&b!==a&&b.alive&&b.pos&&G.time-(a.lastHitT??-9)<1.5)return b;const x=-sin(a.yaw),z=-cos(a.yaw);let best=81,o=null;
  for(let i=0;i<L.length;i++){const b=L[i];if(b===a||!b.alive)continue;if(over){if(b.puppet?.won||G.match?.leader===b)return b;continue}const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=dx*dx+dz*dz;if(d<best&&d>.01&&dx*x+dz*z>.2*sqrt(d)&&abs(b.pos.y-a.pos.y)<6){best=d;o=b}}return o}
 /** Somebody ran into it (kind 'slide' | 'dash' | 'stomp'), or something burst on it. (x,z) = where it pushes, power like damage. */
 bump(x,z,power,down){const R=this.rig;if(!R||!this.a.alive)return;const c=cos(this.yaw+this.off),n=sin(this.yaw+this.off);R.w.hit(x*c-z*n,x*n+z*c,power,{scale:this.a.scale||1});this.hurt=max(this.hurt,.25);this.sv[SQ]-=down?6:2.4;this.sv[LX]-=1.6;this.sv[LY]+=3;this.sv[AY]+=2}
 spring(i,to,k,c,dt){const s=this.sv,x=this.sx;s[i]+=((to-x[i])*k-s[i]*c)*dt;return x[i]+=s[i]*dt}
 /** Back in play. If the rag doll is still lying around, it keeps its body and we wear the spare. */
 spawn(){if(this.doll.on&&this.doll.rig===this.rig){this.rig=this.rigs[this.rig===this.rigs[0]?1:0];this.parts=this.rig.p}this.reset();this.was=true;this.spawnT=0;this.sv[SQ]=5}
 /** Knocked out: this body becomes the rag doll. */
 knock(ev){if(!this.rig)return;this.was=false;const a=this.a,D=this.doll;if(D.on)D.pop();const R=this.rig;if(!R.root.visible){R.root.position.copy(a.pos);R.root.rotation.set(0,a.yaw,0);R.root.scale.setScalar(a.scale||1);R.setGun(a.weapon?.def)}
  const def=ev?.def,k=def?.knock??.6,dir=v3.set(0,0,0);if(ev?.dir)dir.copy(ev.dir);dir.y=0;if(dir.lengthSq()<.01)dir.copy(a.vel).setY(0);if(dir.lengthSq()<.01)dir.set(sin(a.yaw),0,cos(a.yaw));dir.normalize();
  const big=ev?.kind==='explode'||def?.proj?.explode?1:0,push=v2.copy(a.vel).multiplyScalar(.55);if(push.length()>9)push.setLength(9);const F=(ev?.force??7+k*2+big*5)+clamp(((ev?.dmg||0)-30)*.09,0,8);push.addScaledVector(dir,1.8+F*.6);push.y=max(push.y,0)*.5+3.3+F*.17+big*2.2;const P=new V3().copy(push),low=(ev?.pos?.y??9)<a.pos.y+a.height*.4;
  D.start(R,a,P,(low?-7:6)+(ev?.head?5:0)*(low?0:1)+k*1.2,this.scene);this.center.copy(D.mid)}
 hit(ev){const a=this.a,s=min(1.6,.35+(ev.dmg||10)/45)*(ev.melee?1.3:1),R=this.rig;if(!R)return;if(ev.kind==='burn'||ev.kind==='poison'){R.flash.value=max(R.flash.value,.1);R.w.nudge(random()-.5,random()-.5,.8);return}R.flash.value=max(R.flash.value,min(.6,.2+s*.22));                    // bright, but you still see who it is
  this.hurt=.16+s*.08;if(!ev.dir)return;const c=cos(this.yaw+this.off),n=sin(this.yaw+this.off),x=ev.dir.x*c-ev.dir.z*n,z=ev.dir.x*n+ev.dir.z*c;
  R.w.hit(x,z,(ev.dmg||10)*(ev.melee?1.25:1),{head:ev.head,scale:a.scale||1});this.sv[SQ]-=1.8*s;this.sv[LX]-=1.2*s;this.sv[LY]+=2.2*s;this.sv[AY]+=1.6*s;this.sv[EX]+=z*5*s;this.sv[EZ]-=x*5*s}
 shot(def){const k=min(def?.kick??.8,3);this.sv[KZ]=min(this.sv[KZ]+1.6+k*1.5,7);this.sv[KP]=min(this.sv[KP]+3+k*4.2,17);this.rig?.w.recoil(k);if(k>1.3)this.sv[SQ]-=k*.5}
 swing(def){const m=def?.melee;const M=this.a.melee;this.sw={t:0,d:max(.12,M?.dur||m?.time||.42),style:m?.style||'knife',k:1,alt:M?.side?M.side<0:!this.lastAlt};if(!m&&this.a.weapon?.def?.cls==='staff'){this.sw.style=this.sw.alt?'slash':'slam';this.sw.k=1.4}this.lastAlt=this.sw.alt}      // no pocket knife for a wizard: the staff itself, over the top or across. k: faster, the blow lands at .3 like the rules say
 land(sp){const w=this.rig?.w;this.sv[SQ]-=clamp(sp*.62,1,9);this.sv[HX]-=clamp(sp*.4,0,5);if(w&&sp>9)w.stumble=max(w.stumble,min(.7,(sp-7)*.06));this.sv[LY]+=clamp(sp*.2,0,2.5);this.sv[AY]+=clamp(sp*.12,0,1.5);this.flipT=9}
 jump(n){this.sv[SQ]+=3.6;if(n>1){this.flipT=0;this.flipAx=n>2?1:0}}

 update(dt){const a=this.a,D=this.doll;if(this.key!==a.char+a.team||this.look!==a.look){D.pop(true);this.build()}if(!this.rig)return;this.root.visible=true;for(const r of this.rigs)r.moved=true;D.update(dt);      // with several views engine.js hides this root while its owner's view is drawn
  if(!a.alive){if(this.was)this.knock(null);if(!D.on)this.rig.root.visible=false;this.center.copy(D.mid);return}
  if(!this.was)this.spawn();const R=this.rig,r=R.root;this.center.set(a.pos.x,a.pos.y+.62*a.height,a.pos.z);
  if(a===G.me&&!this.force&&G.seats.length<2&&(G.phase!=='over'||!G.rig?.third)){r.visible=false;a.headAt?.set(0,0,0);return}r.visible=true;if(!(dt>0))return;      // alone: no body in your own eyes, not even for the one picture between the death camera and your new life
  const far=seenFrom(a);R.lod(far>(R.lv>1?SOFT-2:SOFT)?2:far>(R.far?FAR-2:FAR)?1:0);this.pose(dt,R,far)}

 pose(dt,R,far){const a=this.a,p=R.p,rest=R.rest,sx=this.sx,t=this.t+=dt,def=a.weapon?.def,over=G.phase==='over'&&G.actors.includes(a),win=over&&(this.won||G.match?.leader===a),st=a.status||{};
  // --- what is the body doing
  const vx=a.vel.x,vz=a.vel.z,h=hypot(vx,vz),man=R.A.legs,cy=cos(a.yaw),sy=sin(a.yaw),fw=-sy*vx-cy*vz,rt=cy*vx-sy*vz,wall=a.wall?.on,ground=a.onGround,slide=a.slide?.on&&ground,dash=a.dash?.t>0,mv=h>.7&&!a.down,big=sqrt(sx[SC]||1);
  this.air=damp(this.air,ground||wall?0:1,ground?22:11,dt);this.sl=damp(this.sl,slide?1:0,13,dt);this.cr=damp(this.cr,a.crouch&&!slide?1:0,13,dt);const wl=wall?0:a.wall?.lean||0;this.wr=damp(this.wr,wall?1:min(.6,abs(wl)*.6),11,dt);if(wall)this.wall=a.wall.side||1;else if(abs(wl)>.05)this.wall=Math.sign(wl);this.stg=damp(this.stg||0,a.stagger>0?1:0,a.stagger>0?25:7,dt);this.slm=damp(this.slm||0,a.slam?1:0,16,dt);const {stg,slm}=this;
  // down and waiting for help (Zombies): it lies back on one hip, propped up, one knee bent, sways, and between shots waves with the gun. a.low 0..1 comes from downs.js, help 0..1 = a friend is pulling it up
  const D=a.down,help=clamp(D?.help??D?.k??0,0,1),dn=this.dn=a.low>0?a.low:damp(this.dn,D?1-smooth(help)*.4:0,D?9:6,dt),wv=dn>.05?smooth(sin(t*1.9+this.seed)*2.2-.9)*(1-clamp(help*4,0,1))*(a.weapon?.fireT>0||a.intent?.fireHeld?0:1)*dn:0;this.run=damp(this.run,(ground&&!slide||wall)&&mv?min(h/10,1.35):0,14,dt);const {air,sl,wr,run}=this,cr=this.cr*(1-dn);
  if(a.knocked>0&&!ground&&h+abs(a.vel.y)>6)this.thrown=1;else if(ground||wall||D)this.thrown=0;const blown=this.blown=damp(this.blown||0,this.thrown||0,this.thrown?12:9,dt);      // thrown by a blast or a bump: arms and legs fly about until it lands
  // legs point where it runs, chest where it aims; standing still the feet stay put until the twist gets too big
  let ang=mv?atan2(rt,fw):0,dir=1;if(abs(ang)>1.95){ang-=Math.sign(ang)*PI;dir=-1}const dy=wrapPi(a.yaw-this.yaw);this.yaw=a.yaw;
  if(mv||!ground||a.alive&&abs(dy)>1)this.off=damp(this.off,slide?wrapPi(atan2(-vx,-vz)-a.yaw)*.8:-ang*(man?.95:.8),slide?10:13,dt),this.turn=0;else{this.off=clamp(this.off-dy,-1,1);if(abs(this.off)>.75)this.turn=1;if(this.turn){this.off=damp(this.off,0,9,dt);if(abs(this.off)<.06)this.turn=0}}
  const off=this.off,yaw=a.yaw+off,cr2=cos(yaw),sr2=sin(yaw);
  // every change of speed runs through the springs of the body: it leans into the run, belly, cheeks and head keep going the old way
  const w=R.w;v.copy(a.vel).sub(this.pv);{const x=v.x*cr2-v.z*sr2,z=v.x*sr2+v.z*cr2,y=ground&&this.gr&&abs(v.y)<2?0:v.y;w.shift(x,y,z);this.sv[EX]-=clamp(y,-12,12)*.55+clamp(z,-9,9)*.35;this.sv[EZ]+=clamp(x,-9,9)*.35;this.sv[TX]+=clamp(y,-12,12)*.4;if(R.A.wild){const k=1-min(.8,abs(this.sx[EX])*1.2);this.sv[EX]-=(clamp(z,-9,9)*.5+clamp(y,-12,12)*.25)*k;this.sv[EZ]+=clamp(x,-9,9)*.4*k;this.sv[TX]-=clamp(z,-9,9)*.45;this.sv[TZ]-=clamp(x,-9,9)*.5+clamp(dy,-.3,.3)*2.5}this.gr=ground}w.turn(clamp(dy,-.5,.5));const ill=a.hp/(a.maxHp||100);w.dizzy=damp(w.dizzy,D?.85:ill<.35&&!over?1-ill*1.6:0,2.2,dt);
  v.multiplyScalar(1/dt);this.pv.copy(a.vel);const al=v.length();if(al>90)v.multiplyScalar(90/al);this.ac.lerp(v,1-exp(-9*dt));const gx=this.ac.x*cr2-this.ac.z*sr2,gz=this.ac.x*sr2+this.ac.z*cr2;
  // --- run cycle: a bounding scuttle
  const step=run*(1-sl),stu=w.stumble*(1-air)*(1-sl),amp=min(1,step*(man?1.6:1.1))+(this.turn?.25:0),
   // people: a foot stands for `du` of the cycle and `A` far to both sides; the beat follows from the speed, so a standing foot stays where it is on the floor
   du=mix(.5,man<.6?.27:.32,min(1,step*1.2)),A=.47*amp*man/.73*(1-cr*.12)*(1+max(0,run-1)*.5),cyc=man?clamp(h*du/(2*max(.12,A)*max(.3,sx[SC])),1.2/big,4.6/big):(1.5+h*.17)/big;this.ph+=(step>.03?cyc*dir:this.turn?2.4:0)*dt*TAU;const ph=this.ph,s1=sin(ph),c1=cos(ph),bob=(1-abs(c1))*(man?.09:.13)*amp;w.update(dt,a.vel.y,cos(ph*2)*amp*(1-air));
  const idle=(1-min(1,step*3))*(1-air)*(1-sl),br=sin(t*2.3+this.seed),fz=st.frost>.02?sin(t*61)*.03*min(1,st.frost):0;
  // --- springs
  const vy=clamp(a.vel.y,-22,14),sq=this.spring(SQ,air*clamp(abs(vy)*.013,0,.17)+(dash?.12:0)-(over&&!win?.06:0),300,11,dt),rx=this.spring(RX,0,150,13,dt),rz=this.spring(RZ,0,150,13,dt),hx=this.spring(HX,0,190,12,dt),hz=this.spring(HZ,0,190,12,dt),kz=this.spring(KZ,0,320,21,dt),kp=this.spring(KP,0,260,19,dt),sc=this.spring(SC,a.scale||1,170,13,dt);
  // --- whole toy: tilt, squash, somersault
  let tx=clamp(-gz*-.0042,-.3,.3)-step*(.15+min(.1,h*.006))*dir*(1-wr*.4)+sl*.52-(dash?.3*(fw>=-1?1:-1):0),tz=clamp(-gx*.0062,-.42,.42)+wr*.42*this.wall;tx-=air*clamp(-vy*.012,-.1,.16)*(1-slm)+(a.jet?.22:0);tx+=slm*.3+stg*.22+dn*1.02;tz+=dn*(.26+.06*sin(t*1.3+this.seed)+wv*.12);if(man)tx+=sl*.06;if(run>1)tx-=(run-1)*.35*dir*(1-sl);
  if(sl>.05&&a.groundNormal){const n=a.groundNormal,nx=n.x*cr2-n.z*sr2,nz=n.x*sr2+n.z*cr2;tx+=sl*atan2(nz,max(.3,n.y));tz-=sl*atan2(nx,max(.3,n.y))}
  if(blown>.02){tx+=blown*clamp((vx*sr2+vz*cr2)*.05,-.55,.55);tz-=blown*clamp((vx*cr2-vz*sr2)*.05,-.55,.55)}
  let fx=0,fzr=0;this.flipT+=dt/.44;const flip=this.flipT<1;if(flip){const f=smooth(this.flipT)*TAU*(fw<-1?-1:1);this.flipAx?fzr=-f*(rt<0?-1:1):fx=-f}
  let hop=0,spin=0,pump=0,wide=0;if(win){const w=t*7.5,n=Math.floor(w/PI),u=w/PI-n;pump=sin(w);hop=abs(pump)*.3;if(n%4===3){spin=TAU*smooth(u)*(n&4?1:-1);wide=sin(PI*u);hop*=1.6}      // the cheer: a fist per hop, and every fourth hop a full turn with the arms out
   this.sx[SQ]+=(cos(w*2)*-.05)*dt*8;if(n!==this.beat){this.beat=n;this.sv[SQ]-=3;R.w.shift(n&1?2.4:-2.4,5,0);R.w.hop(1.2);if(n%4===3)R.w.turn(n&4?.3:-.3)}}
  const sad=over&&!win&&!D,clap=sad&&this.seed%2<1,slump=sad&&!clap;
  const pop=this.spawnT<1?(this.spawnT+=dt/.32,1-exp(-6*this.spawnT)*cos(this.spawnT*9)):1,ky=clamp(1+(man&&sq<0?sq*.5:sq)+br*.006*idle-(man?.015:.05)*amp*abs(c1)*abs(c1),.55,1.42),kx=1/sqrt(ky),S=max(.05,sc)*max(.05,pop),r=R.root;
  r.scale.set(S*kx,S*ky,S*kx);r.rotation.set(tx+rx*.55+fx+w.rx(0),yaw+spin,tz+rz*.55+fzr+w.rz(0));r.position.copy(a.pos);if(flip){v.set(0,.78*S,0);r.position.y+=v.y;r.position.sub(v.applyQuaternion(r.quaternion))}r.position.y+=hop*S;if(dn>.01){r.position.x-=sin(a.yaw)*.42*dn*S;r.position.z-=cos(a.yaw)*.42*dn*S}      // lying: the middle of the body stays where the toy is
  if(fz)r.position.x+=fz;
  // --- hips and chest
  const H=HOLD[def?.cls]||HOLD.pistol,sw=this.sw,gunless=!def,low=man?(cr*.35+sl*.43+dn*.44+amp*(.045+cr*-.03)*(1-sl)+clamp(-sq,0,.32)*.6+(.006+br*.004)*idle)*man/.73:cr*.21+sl*.17+dn*.3,pitch=clamp(a.pitch,-1.35,1.35),armed=gunless||win||clap?0:1;
  let tw=H.twist*armed*(1-sl*.3),swg=0,sp=0;if(sw){const mt=a.melee?.t??-1;sw.t=mt>sw.t?mt:sw.t+dt/sw.d;if(sw.t>=1){this.sw=null}else swg=1}
  if(swg){const u=min(1,sw.t*sw.k),k=sin(min(1,u*1.15)*PI);tw+=(sw.style==='slam'?0:sw.style==='stab'?-.7:sw.style==='knife'?-1.05:1.15*(sw.alt?1:-1)*cos(smooth(u*1.4)*PI))*k;sp=sw.style==='slam'?(.42-1.05*smooth((u-.26)/.24))*smooth(u/.15)*(1-smooth((u-.65)/.35)):-.24*k;if(sw.style==='slam'&&u>.45&&!sw.hit){sw.hit=1;this.sv[SQ]-=4.5}}
  const hp=p.hips;hp.position.y=rest.hips.y+bob-low+air*.02;hp.position.x=rest.hips.x-w.Z[1]*.16;hp.position.z=rest.hips.z+w.X[1]*.16;hp.rotation.set(0,clamp(-off,-1.4,1.4)*.92+tw+s1*.13*amp,-s1*.1*amp);const by=clamp(pitch*.24,-.3,.3)-cr*.3+(over&&!win?clap?-.06:-.2:0)+(a.shield?.on?-.12:0)-dn*(.12+.05*sin(t*1.7));p.body.rotation.set((by+sp)*.6+rx*.6+abs(c1)*.05*amp+w.rx(1),0,rz*.6+sin(t*1.1+this.seed)*.018*idle+w.rz(1));w.chest(p.chest,(by+sp)*.4+w.rx(2),w.twist,w.rz(2)+s1*.05*amp);const bs=1+br*.012*idle;const bq=1-cr*.14;p.body.scale.set(bs*(1+cr*.05),bq,bs*(1+cr*.05));{const y=1+w.crown,x=1/sqrt(y)/(1+cr*.05);p.head.scale.set(x,y/bq,x)}p.head.position.y=rest.head.y+w.neck*.6;
  // --- legs
  if(man){const u0=ph/TAU-.5+du*.5,A1=man*.5,A2=man*.5-.1,cl=cos(r.rotation.x-fx),sl_=sin(r.rotation.x-fx),hy=man+hp.position.y-rest.hips.y,far2=A1+A2-.0005;
   for(let i=0;i<2;i++){const s=i?1:-1,o=i?p.legR:p.legL,R0=i?rest.legR:rest.legL,u=((u0+(i?0:.5))%1+1)%1;let z,y=0,f,roll=s*(.02+air*.1+sl*.07+cr*.13+dn*.12),px=0;
    // first part of a step: the foot stands and the body passes over it, lowest in the middle. The rest: heel up behind, knee through, reach out
    if(u<du){const g=u/du*.5;z=A*(4*g-1);f=g<.1?.32*(1-g*10):g>.4?(g-.4)*-8.3:0}else{const q=(u-du)/(1-du);z=A*(1-2*smooth(q));y=.36*sin(PI*q**.72);f=mix(-.83,.32,smooth(q))-.5*sin(PI*q)}y*=amp*(1-cr*.4);f*=amp;
    z+=cr*(i?.15:-.11)*(1-amp*.6);if(stu>.02){const k=t*17+i*PI;z+=sin(k)*.2*stu;y+=max(0,cos(k))*.12*stu;roll+=s*.12*stu;px=-w.Z[2]*.1*stu}
    if(sl>.01){z=mix(z,i?-.66:-.2,sl);y=mix(y,i?.03:0,sl);f=mix(f,i?.75:.1,sl)}if(dn>.01){z=mix(z,i?-.44:-.1,dn);y=mix(y,0,dn);f=mix(f,i?.5:.05,dn)}if(win)y+=.02;
    // the floor is level even when the body leans: turn the spot into the body's frame, then hip, knee and ankle bend so that the foot gets there
    y+=.1+.13*sin(max(0,-f));const ty=(y*cl+z*sl_)/ky-hy,tz2=-y*sl_+z*cl-(R0.z+w.X[1]*.16),d=clamp(hypot(ty,tz2),.15,far2);let th=atan2(-tz2,-ty)+acos(clamp((A1*A1+d*d-A2*A2)/(2*A1*d),-1,1)),kn=acos(clamp((A1*A1+A2*A2-d*d)/(2*A1*A2),-1,1))-PI,ft=f-(r.rotation.x-fx)-th-kn;
    const fly=max(air,win?min(1,hop*4):0)*(1-dn);if(fly>.01){const k=vy<-7||blown>.3?1:0,fl=sin(t*(k?19:9)+i*PI)*(k?.45:.12),up=smooth(vy*.25+.5);th=mix(th,mix(i?.75:.2,i?1.15:-.15,up)+fl,fly);kn=mix(kn,mix(i?-.95:-.6,i?-1.45:-.75,up)-abs(fl)*.5,fly);ft=mix(ft,-.35,fly)}
    if(flip){const k=sin(PI*min(1,this.flipT*1.1));th=mix(th,1.95,k);kn=mix(kn,-2.05,k)}if(slm>.02){th=mix(th,1.25,slm);kn=mix(kn,-.35,slm);ft=mix(ft,.4,slm)}
    o.position.set(R0.x+hp.position.x-rest.hips.x+px,hy,R0.z+w.X[1]*.16);o.rotation.set(0,clamp(-off*.1,-.2,.2),roll);R.leg(i,th,kn,clamp(ft,-1.2,1.6))}}
  else for(let i=0;i<2;i++){const s=i?1:-1,o=i?p.legR:p.legL,R0=i?rest.legR:rest.legL,sn=s*s1,lift=max(0,s*c1*dir);let x=sn*1.02*min(1,.48/R0.y)*amp,y=lift*.09*amp,z=0,l=1-low*.65/R0.y-lift*.1*amp;
   x=x*(1-air)+air*(vy>0?(i?.75:-.55):(i?.35:-.25)+sin(t*(vy<-7?21:15)+i*PI)*(vy<-7?.5:.34));x=x*(1-sl)+sl*(i?1.12:.78);z=s*(.05+air*.16+sl*.12+cr*.16);if(flip){x=1.25;l=.8}if(slm>.02){x+=(1.35-x)*slm;l+=(.9-l)*slm}if(win)x+=sin(t*7.5+i*PI)*.35;let px=0,pz=0;if(stu>.02){const u=t*17+i*PI,k=max(0,cos(u))*stu;x+=sin(u)*.55*stu;z+=s*.2*stu;y+=k*.1;l-=k*.12;px=-w.Z[2]*.1*stu;pz=w.X[2]*.1*stu}
   o.position.set(R0.x*(1-amp*.12)+px,R0.y+bob+y-low*.62,R0.z+pz);o.rotation.set(x,clamp(-off*.1,-.2,.2),z);o.scale.set(1,max(.55,l),1)}
  // --- head: looks where it aims, stays level, reacts late
  const near=far<SOFT;let look=idle*sin(t*.63+this.seed*3)*max(0,sin(t*.37+this.seed))*.35,lookP=0,eyeX=look,eyeUp=0;
  if(near){if((this.lookT-=dt)<0){this.lookT=.3;this.eye=win?null:this.whom(over)}const B=this.eye;let y=0,u=0;if(B){const dx=B.pos.x-a.pos.x,dz=B.pos.z-a.pos.z;y=wrapPi(atan2(-dx,-dz)-a.yaw);u=clamp(atan2(B.pos.y+(B.eye||1.5)-a.pos.y-(a.eye||1.5),hypot(dx,dz))-pitch,-.5,.5)}
   const free=B&&idle>.5&&!swg&&!(a.weapon?.fireT>0)&&!(a.ads>.3)&&!slump&&!D?1:0;this.lookK=damp(this.lookK||0,free,6,dt);this.lookY=damp(this.lookY,clamp(y,-.6,.6)*free,7,dt);this.lookP=damp(this.lookP,clamp(u,-.35,.35)*free,7,dt);look=look*(1-this.lookK)+this.lookY;lookP=this.lookP;if(B){eyeX=abs(y)<2.4?clamp((y-this.lookY)*1.5,-1,1):0;eyeUp=clamp((u-lookP)*2,-1,1)}else eyeX=clamp(eyeX*3,-1,1)}
  e.set(clamp(pitch*.72,-.6,.62)+lookP-(by+sp)*.6-(tx-sl*.1)*.7+hx*.9-abs(c1)*.05*amp+(a.ads||0)*-.06+(over&&!win?clap?.05:-.34:0)+(win?.2:0)+dn*(.1+.12*sin(t*1.3))+w.rx(3),clamp(-off,-1.4,1.4)*.08-tw*.95+look-s1*.1*amp+w.headTwist,hz*.9+w.rz(3)-tz*.55+s1*.05*amp+(a.ads||0)*-.13*armed+(win?sin(t*7.5)*.2:0),'YXZ');p.head.rotation.copy(e);
  // where the head is drawn, for the shots of others (physics.js): how far the middle of the eyes is from the straight column over the feet
  {const H=a.headAt||=new V3(),s=a.scale||1;v.set(0,R.A.eyeY??=eyeY(R),0);for(let o=p.head;o&&o!==this.root;o=o.parent)v.multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);H.set(v.x-a.pos.x,v.y-a.pos.y-min(a.height,(a.eye||1.5)+.23*s)+.17*s,v.z-a.pos.z)}
  // --- the gun: always along the aim, whatever the body does
  qB.copy(r.quaternion).multiply(hp.quaternion).multiply(p.body.quaternion).multiply(p.chest.quaternion).invert();e.set(pitch,a.yaw+spin,0,'YXZ');qAim.setFromEuler(e);q.copy(qB).multiply(qAim);if(flip)q.slerp(q2.identity(),.7);const rl=a.weapon?.reload??-1,eq=clamp(a.weapon?.equip??1,0,1);
  let gx2=H.at[0],gy=H.at[1],gz2=H.at[2],up=H.up,gyaw=0,roll=0,la=H.sup;const sway=s1*.02*amp;gy+=(a.ads||0)*.06*(H.up?0:1)+abs(c1)*.03*amp+br*.006;gx2+=sway;gz2+=kz*.05*GUN-R.A.push;up+=kp*.055;
  if(a.sprint&&step>.8&&!H.up&&!(a.weapon?.fireT>0)){up-=.28;gyaw=.35;gx2-=.02}
  if(rl>=0&&rl<=1){const u=clamp((rl-.12)/.7,0,1),k=sin(u*PI);gy+=k*.42;gz2-=k*.14;gx2+=k*.1;roll=smooth(u)*TAU;up+=k*.5-(rl<.12?rl*3:0)-(u>=1?(1-rl)*1.6:0)}
  if(dn>.02){up+=wv*1.25;gy+=wv*.42-dn*.05;gz2+=wv*.1;gyaw+=wv*sin(t*12)*.45;roll+=dn*.22*(1-wv)}
  if(slump&&!H.up){up-=.8;gy-=.06}
  if(eq<1){up-=(1-eq)*1.3;gy-=(1-eq)*.12}
  if(a.shield?.on){gx2+=.08;gy-=.1;up+=.7*(H.up?0:1)}
  if(swg&&sw.style!=='knife'){const u=min(1,sw.t*(sw.style==='slam'?sw.k:1)),w=smooth(u/.22)*(1-smooth((u-.7)/.3)),f=sw.style==='slam'?smooth((u-.26)/.26):smooth((u-.12)/.36);if(sw.style==='slam'){up+=w*(1.35-f*2.75);gy+=w*(.45-f*.55);gz2-=w*f*.14}else if(sw.style==='stab'){up-=w*1.05;gz2+=w*(.2-f*.5);gx2-=w*.1}else{const s=sw.alt?1:-1;up-=w*.95;gyaw+=w*s*(1.5-f*3);roll+=w*s*1.2;gx2+=w*s*(-.12+f*.05)-(w*.12);gz2-=w*.1;gy+=w*.08}}
  v.set(gx2,gy,gz2).applyQuaternion(q);v.y+=.29;if(pitch<0)v.z-=min(.12,-pitch*.12);const hand=p.hand;if(win)v.set(.34+wide*.12,.56-.2*pump-wide*.12,-.12-.1*max(0,-pump));hand.position.copy(v);q.multiply(q2.setFromEuler(e.set(up,gyaw,roll,'YXZ')));hand.quaternion.copy(q);R.gun.scale.setScalar(armed||win?max(.01,smooth(eq*2.2)):.01);R.gun.visible=!gunless;
  if(R.gunT!==(def?guns.get(def.id):null)||def&&!R.gunT)R.setGun(def);
  // --- paws: on the weapon, or doing what the body does
  let lx,ly,lz,ax,ay,az;v.set(0,-.03,.015).applyQuaternion(q).add(hand.position);ax=v.x;ay=v.y;az=v.z;
  if(rl>.12&&rl<.82&&!gunless){ax=.32;ay=.3+.12*sin(rl*9);az=-.32}
  const back=.3*s1*amp;if(gunless||la<0||rl>=0&&rl<=1){lx=-.4;ly=.13+abs(back)*.35;lz=-.12+back;if(rl>=0){lx=-.12;ly=.3;lz=-.38}}else if(la===0){v.set(-.05,-.045,-.01).applyQuaternion(q).add(hand.position);lx=v.x;ly=v.y;lz=v.z}else{v.set(-.045,-.01,-min(la,(R.gunT?.len||.4)*.6)).applyQuaternion(q).add(hand.position);lx=v.x;ly=v.y;lz=v.z}
  if(gunless){ax=.4;ay=.13+abs(back)*.35;az=-.12-back}
  if(!ground&&!wall&&(la<=0||gunless)){const f=air*.9;lx+=(-.5-lx)*f;ly+=(.48+sin(t*17)*.07-ly)*f;lz+=(-.05-lz)*f}
  if(sl>.1&&la<.21){lx+=(-.42-lx)*sl;ly+=(.42-ly)*sl;lz+=(.18-lz)*sl}if(wr>.1&&la<.21){lx+=(-.5-lx)*wr;ly+=(.4-ly)*wr;lz+=(-.02-lz)*wr}
  const fl=max(slm,stg*.8,min(.85,stu*1.3),blown);if(fl>.05&&la<.21){lx+=(-.48-lx)*fl;ly+=(.6+sin(t*22)*.05-ly)*fl;lz+=(-.02-lz)*fl}if(a.shield?.on){lx=-.1;ly=.4;lz=-.42}if(win){lx=-.42-wide*.12;ly=.58+.2*pump-wide*.12;lz=-.06-.1*max(0,pump);ax=.36+wide*.12;ay=.58-.2*pump-wide*.12;az=-.1-.1*max(0,-pump)}
  if(clap){const c=.5+.5*cos(t*13.8);lx=-.04-.16*c;ax=-lx;ly=ay=.27+.03*c;lz=az=-.4}else if(slump){lx=-.36;ly=.06;lz=.17*sin(t*1.9+this.seed)}      // losers: some clap for the winner, some hang their arms
  const kn=swg&&sw.style==='knife';R.knife.visible=!!kn;if(kn){const u=sw.t,f=smooth((u-.06)/.28),w=1-smooth((u-.65)/.35);lx=-.52+f*.66*w;ly=.42-f*.08;lz=-.08-sin(min(1,f*1.1)*PI*.6)*.62*w}
  const K=kn||swg?1500:520,Cc=kn||swg?62:32;v.set(this.spring(LX,lx,K,Cc,dt),this.spring(LY,ly,K,Cc,dt),this.spring(LZ,lz,K,Cc,dt));R.arm('armL',v);v.set(this.spring(AX,ax,900,48,dt),this.spring(AY,ay,900,48,dt),this.spring(AZ,az,900,48,dt));R.arm('armR',v);
  // --- soft bits, face, flash
  if(near){const k=1/big,ex=this.spring(EX,clamp(gz*.012+vy*.02*air+c1*c1*.22*amp+hx,-1,1),130*k,5.2,dt)+(vy<-7?sin(t*33)*.14:0),ez=this.spring(EZ,clamp(-gx*.012+s1*.12*amp+hz,-.8,.8),130*k,5.2,dt),tX=this.spring(TX,clamp(gz*.014-vy*.03*air+abs(c1)*.3*amp,-.9,.9),90*k,6,dt),tZ=this.spring(TZ,clamp(-gx*.02-s1*.45*amp+sin(t*(win?16:5))*(idle*.22+(win?.4:0)),-1,1),90*k,6,dt);
   const fl=R.A.flop,wg=R.A.wag,sw_=x=>x/(1+abs(x)*.55);if(p.earL)p.earL.rotation.set(rest.earL.r.x+sw_(ex*1.15*fl),rest.earL.r.y,rest.earL.r.z+sw_(ez*.6*fl)+(sin(t*.9+this.seed)>.97?.25*sin(t*40):0));if(p.earR)p.earR.rotation.set(rest.earR.r.x+sw_(ex*1.05*fl),rest.earR.r.y,rest.earR.r.z+sw_(ez*.7*fl));if(p.tail)p.tail.rotation.set(rest.tail.r.x+sw_(tX*.7*wg),rest.tail.r.y+sw_(tZ*.8*wg),rest.tail.r.z+tZ*.2);
   w.soft(p,rest);
   if((this.blink-=dt)<0){this.shut=.11;this.blink=random()<.2?.22:1.6+random()*3.6}}
  this.shut-=dt;this.hurt-=dt;this.joy-=dt;const glad=win||this.joy>0&&!D;R.face(this.hurt>0||this.shut>0&&!glad||D&&sin(t*1.1)>.6&&!wv?'shut':glad?'happy':'open');this.goo-=dt;R.mouth(this.hurt>0||D||this.goo>0||(vy<-9||blown>.5)&&!ground?'oh':glad||def?.cls==='heavy'&&a.weapon?.fireT>0?'grin':'calm');
  if(p.eyeOpen&&near){const b=rest.eyeOpen,X=this.eyeX=damp(this.eyeX||0,eyeX,16,dt),Y=this.eyeU=damp(this.eyeU||0,eyeUp,16,dt);p.eyeOpen.position.x=b.x-X*.012;p.eyeOpen.position.y=b.y+Y*.006;if(R.f==='open')p.eyeOpen.scale.set(1,vy<-9||this.goo>0||blown>.5?1.12:1,1)}R.flash.value=R.flash.value>.02?R.flash.value*exp(-13*dt):0}
 dispose(){this.doll.pop(true);for(const r of this.rigs||[])r.free();this.root.removeFromParent();this.rigs=null;this.rig=null}
}
// ---- the game talks, the toys listen ---------------------------------------------------------------------------------------
const on=(n,f)=>bus.on(n,ev=>{if(ev)f(ev)}),pu=a=>a?.puppet instanceof Puppet?a.puppet:null;
on('shot',ev=>pu(ev.a)?.shot(ev.def));on('hit',ev=>{if(!ev.killed)pu(ev.v)?.hit(ev)});on('ko',ev=>{const p=pu(ev.v);if(p&&p.was!==false)p.knock(ev)});on('spawn',ev=>pu(ev.a)?.spawn());on('land',ev=>pu(ev.a)?.land(ev.speed||0));on('jump',ev=>pu(ev.a)?.jump(ev.n||1));on('walljump',ev=>pu(ev.a)?.jump(3));on('pad',ev=>{const p=pu(ev.a);if(p)p.sv[SQ]+=6});
// what other toys, ice, steam and goo do to it
on('bump',ev=>{const p=pu(ev.v),q=pu(ev.a);if(p&&ev.a?.pos){const dx=ev.v.pos.x-ev.a.pos.x,dz=ev.v.pos.z-ev.a.pos.z,l=hypot(dx,dz)||1;p.bump(dx/l,dz/l,clamp(12+(ev.speed||8)*1.4,14,40),ev.kind==='stomp')}if(q&&q.rig){q.sv[SQ]+=ev.kind==='stomp'?5:-2;q.joy=max(q.joy,.6)}});
on('stuck',ev=>{const p=pu(ev.v);if(p){p.goo=ev.fuse||1;p.sv[SQ]+=2.5}});on('frozen',ev=>{const p=pu(ev.v);if(p){p.hurt=.3;p.sv[SQ]-=3;p.sv[LY]+=2}});on('react',ev=>{const p=pu(ev.v);if(!p)return;const b=ev.by?.pos,x=b?ev.v.pos.x-b.x:random()-.5,z=b?ev.v.pos.z-b.z:random()-.5,l=hypot(x,z)||1;p.bump(x/l,z/l,ev.kind==='shatter'?30:16);if(ev.kind==='steam')p.sv[SQ]+=6});
// two happy arches for whoever just knocked somebody out, or was helped back up
on('ko',ev=>{const p=ev.a!==ev.v&&pu(ev.a);if(p&&p.was!==false){p.joy=1.5;p.sv[SQ]+=1.6}});on('z:up',ev=>{const p=pu(ev.a);if(p){p.joy=1.8;p.sv[SQ]+=5}});
on('dash',ev=>{const p=pu(ev.a);if(p){p.sv[SQ]+=3;p.sv[HX]+=4}});on('vault',ev=>{const p=pu(ev.a);if(p){p.sv[SQ]+=4;p.sv[RX]-=4}});on('slam',ev=>pu(ev.a)?.land(16));on('swing',ev=>pu(ev.a)?.swing(ev.def));on('block',ev=>{const p=pu(ev.a);if(p){p.sv[RX]+=3.5;p.sv[SQ]-=2}});on('card',ev=>{const p=pu(ev.a);if(p)p.sv[SQ]+=4});on('heal',ev=>{const p=pu(ev.a);if(p&&(ev.amount||0)>9)p.sv[SQ]+=2});
on('matchend',ev=>{for(const a of G.actors){const p=pu(a);if(p)p.won=a===ev.winner}});on('levelready',()=>{if(!combat)import('./combat.js').then(m=>combat=m).catch(()=>{});warm();for(const a of G.actors){const p=pu(a);if(p)p.won=false}});
on('explode',ev=>{for(const a of G.actors){const p=pu(a);if(p?.doll.on&&p.doll.t>.05&&ev.pos)p.doll.shove(ev.pos,(ev.r||2)*1.6,11)}});
/** Sew one toy ahead of time, then let the page breathe: the puppet itself is ready in an instant afterwards. gentle = in the middle of a fight: one slice per picture. */
export async function knit({char,team,look}={},gentle){const n=animals.made,nap=t=>new Promise(f=>setTimeout(f,t));try{const g=sewing(char,team,look);let r;for(;;){r=g.next();if(r.done)break;if(gentle)await nap(24)}const A=r.value;if(!A)return;A.parts[0].far;if(gentle)await nap(24);A.whole;if(animals.made===n)return}catch(e){console.error('knit '+char,e)}await nap(0)}
/** Load-time warm-up: melt the guns before the fight so nobody hitches when a new one appears. */
export function warm(ids=Object.keys(WEAPONS)){for(const id of ids)if(WEAPONS[id])gunOf(WEAPONS[id])}
/** A soft toy for menus: like a character's build(), but one melted, springy body. {root, parts (also chest, eyes, jiggle), wob}. Set the rotation of body and head every frame, then call wob.update(dt,{spin,vy}):
 it adds the bending on top. wob.poke(x,z,power) for a click, wob.nudge(x) when the pointer brushes past. Hang the gun on parts.chest. */
export function softToy({char='Bear',team=0xef4b3f,look}={}){const A=animal(char,team,look);if(!A)return null;const R=new Rig(A),p=R.p,W=R.w,show=(o,on)=>{if(o){let s=on;Object.defineProperty(o,'visible',{get:()=>s,set:x=>{s=x;o.scale.setScalar(x?1:1e-4)}});o.visible=on}};
 show(p.eyeOpen,true);show(p.eyeKo,false);show(p.eyeLid,false);show(p.eyeHappy,false);const parts={...p,eyes:{open:p.eyeOpen,ko:p.eyeKo,lids:p.eyeLid,happy:p.eyeHappy},jiggle:[]},add=(o,x,z)=>{o.rotation.x+=x;o.rotation.z+=z};let vy0=0,spin0=0;
 return{root:R.root,parts,name:A.name,rig:R,wob:{w:W,poke:(x,z,k=1)=>W.poke(x,z,k),nudge:(x,z,k)=>W.nudge(x,z,k),hop:k=>W.hop(k),get bend(){return W.bend*W.k},
  /** spin = turning speed (rad/s), vy = speed up or down (m/s) */
  update(dt,{spin=0,vy=0}={}){W.shift(clamp((spin-spin0)*.12,-3,3),vy-vy0,0);W.turn(clamp(spin*dt,-.4,.4));vy0=vy;spin0=spin;W.update(dt,vy);R.root.rotation.x=W.rx(0);R.root.rotation.z=W.rz(0);add(p.body,W.rx(1),W.rz(1));W.chest(p.chest,W.rx(2),W.twist,W.rz(2));add(p.head,W.rx(3),W.rz(3));p.head.rotation.y+=W.headTwist;const y=1+W.crown,x=1/sqrt(y);p.head.scale.set(x,y,x);p.head.position.y=R.rest.head.y+W.neck*.6;W.soft(p,R.rest)}},
  dispose(){R.free()}}}

/** For view.html?kind=obj&file=game/puppet.js&fn=sheet&arg=run,crouch,…: toys frozen in the middle of what they do (stand, run, back, crouch, sneak, slide, jump, fall, flip, land, down, wave, help, win, doll, turn), `far` anywhere in the list = the far-away version, `run:2` = only this one, in one piece (`:1` = light version); more than 7 stand in two rows. `from12` = begin with preset 12 (the animals). */
export async function sheet(k,arg='stand,run,crouch,slide'){const L=await import('../characters/look.js'),g=new THREE.Group(),all=arg.split(','),far=all.includes('tiny')?2:all.includes('far')?1:0,list=all.filter(x=>x!=='far'&&x!=='tiny'&&!x.startsWith('from'));G.chars||={};G.chars.Person||=(await import('../characters/Person.js')).default;if(!WEAPONS.PewPistol)WEAPONS.PewPistol=(await import('../weapons/PewPistol.js')).default;const n0=+(all.find(x=>x.startsWith('from'))||'from0').slice(4);
 const per=list.length>7?Math.ceil(list.length/2):list.length;for(const[i,m0]of list.entries()){const[m,lv]=m0.split(':'),F={run:11,back:-6,sneak:4,slide:14,jump:7,fall:6,flip:9,wall:14}[m]||0,air=['jump','fall','flip'].includes(m),x=(i%per-(per-1)/2)*1.3,a={id:900+i,name:'',char:'Person',look:L.PRESETS[(i+n0)%L.PRESETS.length],team:[0x2f8bff,0xef4b3f,0x35b56a,0xffb52e][i%4],pos:new V3(0,air?.5:0,0),vel:new V3(0,0,-F),yaw:0,pitch:0,scale:1,height:1.65,radius:.4,alive:true,hp:100,maxHp:100,onGround:!air,crouch:m==='crouch'||m==='sneak',slide:{on:m==='slide'},stats:{},status:{},intent:{},weapon:{def:WEAPONS.PewPistol,ammo:9,reload:-1,equip:1,fireT:0,shots:0},down:['down','wave','help'].includes(m)?{t:5,help:m==='help'?.55:0}:null,low:{down:1,wave:1,help:.55}[m]||0};
  const grp=new THREE.Group();grp.position.set(x,i>=per?-2.15:0,0);grp.rotation.y=PI-.65;const P=new Puppet(a,grp),step=(s,f)=>{for(let j=0;j<s*60;j++){f?.(j/60);P.pose(1/60,P.rig,1)}};P.was=true;P.spawnT=9;P.rig.root.visible=true;P.ph=i;P.seed=m==='wave'?0:2;P.t=m==='wave'?.5:m==='down'||m==='help'?2.2:1;if(m==='win'){P.won=true;G.actors=[...(G.actors||[]),a];G.phase='over'}
  if(m==='doll'){step(.3);P.knock({dir:new V3(i%2?1:-1,0,.4).normalize(),def:WEAPONS.PewPistol});for(let j=0;j<110;j++)P.doll.update(1/60)}else{if(m==='jump')a.vel.y=5;if(m==='fall')a.vel.y=-9;if(m==='flip')a.vel.y=6;step(m==='wave'?.42:m==='flip'?.4:1.2+i*.05);if(m==='flip'){P.jump(2);step(.16)}if(m==='land'){P.land(13);step(.1)}if(m==='back')step(.1)}
  P.rig.lod(lv??far);P.rig.moved=true;g.add(grp);if(m==='win')G.phase='menu'}return g}
