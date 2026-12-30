// Movement effects: rolling clay dust rings, slide plumes and skid marks, paw prints, wall scuffs, dash after-images and
// ribbons, jump pad burst, the toy jetpack with its flames, the ground slam rock wave, and wind streaks when you are fast.
import * as THREE from 'three';
import {bus,clamp,lerp,rand,TAU,smooth,easeOut} from '../util.js';import {G} from '../game/state.js';
import * as kit from '../kit.js';import {sides,eyeDist,beforeView,eyeMask,share} from './particles.js';import {seatOf} from '../game/seats.js';import {mergeVertices} from '../../vendor/addons/BufferGeometryUtils.js';
const V=THREE.Vector3,UP=new V(0,1,0),v1=new V(),v2=new V(),v3=new V(),v4=new V(),pp=new V(),pd=new V(),M=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),sc=new V(),t1=new V(),t2=new V(),t3=new V(),t4=new V(),t5=new V(),col=new THREE.Color(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;
const OUT='#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
let scene=null,time=0;
const inst=(geo,mat,n,attrs={})=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(const k in attrs){const a=new THREE.InstancedBufferAttribute(new Float32Array(n*attrs[k]),attrs[k]);a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,a);m[k]=a}m.setColorAt(0,col.set(0xffffff));scene.add(m);return m};
const camDist=eyeDist;                                                    // metres to the nearest person at this screen

// ---- what is underfoot: a coarse 3D lookup of the level's materials, so dust is the colour of the ground ---------------
const looks=new Map(),vox=new Map(),HARD=/stone|brick|metal|grate|concrete|asphalt|tiles|marble|cobble|hazard|rooftile/;
/** Colours made once per material: puffs, chips, the clay ring and the mark left behind. */
function makeLook(c,surf){const cream=new THREE.Color(0xfff1dc),earth=/grass/.test(surf)?new THREE.Color(0xd8b98a):cream,w=new THREE.Color(0xffffff),snowy=/snow|ice/.test(surf),x=(k,t)=>c.clone().lerp(t,k),gr=earth!==cream,a=gr?x(.72,earth).lerp(cream,.25):x(snowy?.7:.42,snowy?w:cream),b=gr?x(.82,earth).lerp(cream,.55):x(snowy?.85:.68,snowy?w:cream);
 return{surf,hard:HARD.test(surf),snowy,grass:/grass/.test(surf),puff:[a.getHex(),b.getHex()],chip:[c.getHex(),x(.25,cream).getHex(),gr?0x8d6a45:c.clone().multiplyScalar(.7).getHex()],roll:(gr?b.clone():x(snowy?.75:.3,snowy?w:cream)),rock:gr?new THREE.Color(0xa9835a):x(.12,cream),mark:c.clone().multiplyScalar(.5).lerp(new THREE.Color(snowy?0x6f93b8:0x3a2c26),.35)}}
const AIR=makeLook(new THREE.Color(0xf4ead8),'air');let baseLook=makeLook(new THREE.Color(0xd9c6a2),'dirt');
let c8=null;
function lookOf(m){let l=looks.get(m.uuid);if(l)return l;const c=m.color?.clone()||new THREE.Color(0xd9c6a2),im=m.map?.image;
 if(im?.width&&typeof document!=='undefined')try{c8||=Object.assign(document.createElement('canvas'),{width:8,height:8}).getContext('2d',{willReadFrequently:true});c8.clearRect(0,0,8,8);c8.imageSmoothingQuality='high';c8.drawImage(im,0,0,8,8);const d=c8.getImageData(0,0,8,8).data;let r=0,g=0,b=0;for(let i=0;i<256;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}c.multiply(col.setRGB(r/16320,g/16320,b/16320,THREE.SRGBColorSpace))}catch{}
 looks.set(m.uuid,l=makeLook(c,(m.name||'').replace('surf_','')||'plain'));return l}
const key=(x,y,z,f)=>((Math.floor(x)+512)*1024+Math.floor(z)+512)*768+(Math.floor(y)+128)*3+f,face=ny=>ny>.45?0:ny<-.45?2:1;
function scanLevel(level){vox.clear();if(!level?.root)return;let budget=250000;const a=new V(),b=new V(),c=new V(),n=new V();
 level.root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent)return;const p=o.geometry.attributes.position,ix=o.geometry.index,N=ix?ix.count:p.count;let L=null;
  for(let i=0;i<N&&budget>0;i+=3){const g=k=>ix?ix.getX(i+k):i+k;a.fromBufferAttribute(p,g(0)).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,g(1)).applyMatrix4(o.matrixWorld).sub(a);c.fromBufferAttribute(p,g(2)).applyMatrix4(o.matrixWorld).sub(a);n.crossVectors(b,c);const A=n.length();if(A<.5)continue;n.divideScalar(A);L||=lookOf(o.material);
   const s=Math.max(1,Math.min(140,Math.ceil(Math.max(b.length(),c.length())/.7))),f=face(n.y);
   for(let u=0;u<=s;u++)for(let w=0;w<=s-u;w++){budget--;const U=u/s,W=w/s;vox.set(key(a.x+b.x*U+c.x*W+n.x*.3,a.y+b.y*U+c.y*W+n.y*.3,a.z+b.z*U+c.z*W+n.z*.3,f),L)}}})}
/** Colours and surface name of the level near a point: {surf,hard,puff:[hex,hex],chip:[hex…],mark:Color}. Free to use. */
export function groundAt(p,ny=1,nx=0,nz=0){const x=p.x+nx*.3,y=p.y+ny*.3,z=p.z+nz*.3,f=face(ny);let l=vox.get(key(x,y,z,f));if(l)return l;
 for(let r=0;r<3;r++)for(let i=-1;i<2;i++)for(let k=-1;k<2;k++)if(l=vox.get(key(x+i,y+(r===1?-1:r===2?1:0),z+k,f)))return l;return baseLook}

// ---- particles (shared pool; quietly skipped if it is missing) ----------------------------------------------------------
const P=o=>G.fx.particles?.burst?.(o);
/** n puffs in a ring that roll outward from p along the plane of normal nrm. */
function ringPuffs(p,nrm,n,L,o){v3.set(Math.abs(nrm.y)>.9?1:0,Math.abs(nrm.y)>.9?0:1,0).cross(nrm).normalize();v4.crossVectors(nrm,v3);const a0=rand(TAU),r=o.r||.3;n=Math.max(3,Math.round(n*share()));
 for(let i=0;i<n;i++){const a=a0+(i+rand(.6))/n*TAU;pd.copy(v3).multiplyScalar(Math.cos(a)).addScaledVector(v4,Math.sin(a));pp.copy(p).addScaledVector(pd,r).addScaledVector(nrm,.08);pd.addScaledVector(nrm,o.lift??.25).normalize();P({pos:pp,n:1,colors:L.puff,kind:'puff',size:o.size,size2:o.size*(o.grow||2.2),speed:o.speed*rand(.75,1.2),dir:pd,spread:.12,life:(o.life||.6)*rand(.8,1.2),gravity:-.4,drag:o.drag??4.5,jitter:.05})}}
function sparks(p,dir,n,o={}){P({pos:p,n,colors:o.colors||[0xfff0b8,0xffc53a,0xff8a2b],kind:'spark',size:o.size||.03,size2:.012,speed:o.speed||6,dir,spread:o.spread??.35,life:o.life||.35,gravity:12,drag:1.5,stretch:8,glow:3.5,bounce:true,inherit:o.inherit,eye:o.eye})}
function chips(p,dir,n,L,o={}){P({pos:p,n,colors:L.chip,kind:L.grass?'shard':'chunk',size:o.size||.06,size2:(o.size||.06)*.6,speed:o.speed||4,dir,spread:o.spread??.6,life:o.life||.7,gravity:14,drag:.4,jitter:o.jitter||.15,bounce:true,inherit:o.inherit,eye:o.eye})}

// ---- the clay dust ring: lumpy cauliflower puffs that start as one thick roll, tumble outward and shrink one by one -------
let rolls=null;const RN=22,BN=420,roll=Array.from({length:RN},()=>({t:9,life:1,p:new V(),q:new THREE.Quaternion(),r0:0,r1:1,w:.2,k:9,seed:0,eye:0,c:new THREE.Color()}));let ri=0;
const h1=x=>{x=Math.sin(x*127.1+3.7)*43758.5453;return x-Math.floor(x)};
function puffGeo(){const g=new THREE.IcosahedronGeometry(1,5);g.deleteAttribute('normal');g.deleteAttribute('uv');const m=mergeVertices(g,1e-3),p=m.attributes.position,L=[],d=new V();for(let i=0;i<15;i++){const y=1-(i+.5)/7.5,a=i*2.39996+h1(i)*.5,r=Math.sqrt(1-y*y);L.push(new V(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(.85+.3*h1(i+40)))}
 for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();let b=0;for(const l of L){const c=d.dot(l)/l.length();b=Math.max(b,Math.sqrt(Math.max(0,1-((1-c)/.17)))*.36*l.length())}d.multiplyScalar(.68+b);p.setXYZ(i,d.x,d.y,d.z)}m.computeVertexNormals();return m}
function initRolls(){const m=new THREE.MeshLambertMaterial();m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.42;')};rolls=inst(puffGeo(),eyeMask(m),BN,{aWho:1});rolls.receiveShadow=true}
/** Rolling dust ring: radius r0 -> r1 over life, w = how fat, L = colours, k = number of puffs. */
function dustRing(p,n,r0,r1,w,life,L,k,eye=0){const r=roll[ri++%RN];r.t=0;r.life=life;r.p.copy(p).addScaledVector(n,w*.4);r.q.setFromUnitVectors(UP,n);r.r0=r0;r.r1=r1;r.w=w;r.eye=eye;r.k=Math.max(6,Math.round((k||clamp(r1/w*3,9,26))*(.4+.6*share())));r.seed=rand(100);r.c.copy(L.isColor?L:L.roll)}
function stepRolls(dt){let n=0;for(const r of roll){if(r.t>=r.life)continue;r.t+=dt;if(r.t>=r.life)continue;const t=r.t/r.life,e=1-(1-t)**3.2,grow=Math.min(1,.4+t*6);
  for(let i=0;i<r.k&&n<BN;i++){const a=h1(r.seed+i),b=h1(r.seed+i+50),c=h1(r.seed+i+90),u=(i+.5*a)/r.k*TAU+r.seed,R=lerp(r.r0,r.r1*(.86+.22*b),e),s=r.w*(.72+.6*c)*grow*(1-smooth((t-.12-a*.3)/(.88-a*.3)));if(s<.008)continue;
   pp.set(Math.cos(u)*R,(b-.4)*r.w*.5+t*t*r.w*(.4+1.6*c),Math.sin(u)*R).applyQuaternion(r.q).add(r.p);v1.set(Math.sin(u),0,-Math.cos(u));q.setFromAxisAngle(v1,-(R-r.r0)/r.w*.5).premultiply(r.q).multiply(q2.setFromAxisAngle(v2.set(a-.5,b-.5,c-.45).normalize(),a*6));
   rolls.setMatrixAt(n,M.compose(pp,q,sc.set(s,s*.92,s)));rolls.setColorAt(n,col.copy(r.c).multiplyScalar(.93+.12*b));rolls.aWho.array[n]=r.eye;n++}}
 flush(rolls,n)}
function flush(m,n){m.count=n;m.visible=n>0;if(!n)return;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;if(m.aF)m.aF.needsUpdate=true;if(m.aWho)m.aWho.needsUpdate=true}

// ---- marks on the ground: skids, paw prints, wall scuffs (they darken what is there, so they sit in the light) -----------
let marks=null,mi=0,markU=null;const MN=420;
function initMarks(){const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);markU={T:{value:0}};
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:markU,
  vertexShader:'attribute vec4 aD;varying vec2 vU;varying vec4 vD;varying vec3 vC,vW;void main(){vU=uv;vD=aD;vC=instanceColor;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform float T;varying vec2 vU;varying vec4 vD;varying vec3 vC,vW;'+NOISE+`
float bl(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}
void main(){float age=(T-vD.y)/vD.z;if(age>1.||age<0.)discard;vec2 p=vU*2.-1.;float a=0.;
 if(vD.x<.5){float x=abs(p.x);float n=vn(vW*vec3(9.,9.,9.)),s=vn(vec3(p.x*22.,vW.xz*1.3));a=(1.-smoothstep(.26,.44,abs(x-.55)+(n-.5)*.34))*(.35+.8*s);a*=.8;}
 else if(vD.x<1.5){float n=(vn(vW*24.)-.5)*.12;float d=bl(p,vec2(0.,-.34),vec2(.52,.4));d=min(d,bl(p,vec2(-.6,.12),vec2(.2,.26)));d=min(d,bl(p,vec2(-.22,.48),vec2(.21,.29)));d=min(d,bl(p,vec2(.22,.48),vec2(.21,.29)));d=min(d,bl(p,vec2(.6,.12),vec2(.2,.26)));a=(1.-smoothstep(.82,1.04,d+n))*.75;}
 else{float n=vn(vW*7.);a=(1.-smoothstep(.35,.95,abs(p.x)+(n-.5)*.7))*smoothstep(1.,.6,abs(p.y))*(.35+.65*vn(vec3(p.x*14.,p.y*1.5,vD.w)));a*=.7;}
 a*=1.-smoothstep(.45,1.,age);gl_FragColor=vec4(mix(vec3(1.),vC,clamp(a*vD.w,0.,1.)),1.);}`});
 marks=inst(g,m,MN,{aD:4});marks.renderOrder=2;for(let i=0;i<MN;i++){marks.setMatrixAt(i,ZERO);marks.setColorAt(i,col);marks.aD.setXYZW(i,0,-99,1,0)}marks.count=MN}
/** type 0 skid, 1 paw, 2 wall scuff. dir = lengthways. s = strength 0..1 */
function mark(type,p,n,dir,w,l,life,c,s=1){const i=mi++%MN;v3.copy(n).normalize();v4.copy(dir).addScaledVector(v3,-dir.dot(v3));if(v4.lengthSq()<1e-6)return;v4.normalize().negate();v1.crossVectors(v3,v4);M.makeBasis(v1,v3,v4).scale(sc.set(w,1,l)).setPosition(p.x+n.x*.012,p.y+n.y*.012,p.z+n.z*.012);
 marks.setMatrixAt(i,M);marks.setColorAt(i,c);marks.aD.setXYZW(i,type,time,life,s);for(const a of[marks.instanceMatrix,marks.instanceColor,marks.aD]){a.addUpdateRange(i*a.itemSize,a.itemSize);a.needsUpdate=true}markLive=time+Math.max(life,markLive-time)}
let markLive=0;

// ---- rocks that pop out of the ground as the slam wave passes ------------------------------------------------------------
let rocks=null,ki=0;const KN=120,rock=Array.from({length:KN},()=>({t:9,wait:0,life:1,p:new V(),n:new V(0,1,0),yaw:0,lean:0,s:.2,up:.2,c:new THREE.Color()}));
function initRocks(){const g=kit.rbox(1,1.5,.9,.17,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i),t=.78-.2*y;p.setXYZ(i,x*t+y*.1+Math.sin(z*3+y*2)*.05,y+x*.18-z*.12,z*t+Math.sin(x*3)*.06)}g.computeVertexNormals();
 rocks=inst(g,new THREE.MeshStandardMaterial({roughness:.8}),KN);rocks.castShadow=rocks.receiveShadow=true}
function rockRing(p,n,r,count,size,wait,L){q2.setFromUnitVectors(UP,n);const a0=rand(TAU);for(let i=0;i<count;i++){const k=rock[ki++%KN],a=a0+(i+rand(-.25,.25))/count*TAU,R=r*rand(.9,1.1);k.p.set(Math.sin(a)*R,0,Math.cos(a)*R).applyQuaternion(q2).add(p);k.n.copy(n);k.t=0;k.wait=wait+rand(.03);k.life=rand(.7,.95);k.yaw=a;k.lean=rand(.35,.75);k.s=size*rand(.7,1.25);k.up=k.s*rand(.35,.75);k.c.copy(L.rock).multiplyScalar(rand(.82,1.08))}}
function stepRocks(dt){let n=0;for(const k of rock){if(k.t>=k.life)continue;if(k.wait>0){k.wait-=dt;continue}k.t+=dt;if(k.t>=k.life)continue;const t=k.t,up=t<.09?easeOut(t/.09)*1.25:lerp(1.25,1,clamp((t-.09)/.1,0,1)),sink=smooth((t-k.life+.35)/.35),h=lerp(-k.s*1.1,k.up,up)*(1-sink)-k.s*1.2*sink;
  q.setFromUnitVectors(UP,k.n).multiply(q2.setFromEuler(eu.set(k.lean*Math.min(1,up),k.yaw,0,'YXZ')));rocks.setMatrixAt(n,M.compose(pp.copy(k.p).addScaledVector(k.n,h),q,sc.setScalar(k.s)));rocks.setColorAt(n,k.c);n++}flush(rocks,n)}
const eu=new THREE.Euler();

// ---- dash after-images: your own animal in toy glass, smeared by the wind -------------------------------------------------
const ghosts=new Map(),GN=16;let ghostMat=null,ghostPre=null;
const ghostM=()=>ghostMat||=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'attribute vec4 aF;varying vec3 vN,vE,vC;varying float vF,vB;void main(){vec3 n=normalize(mat3(instanceMatrix)*normal);vec4 w=instanceMatrix*vec4(position,1.);float b=max(0.,dot(n,-aF.xyz));float s=.55+.3*sin(position.y*17.)+.15*sin(position.y*41.+position.x*9.);w.xyz-=aF.xyz*b*b*s*(.12+.8*(1.-aF.w));w=modelMatrix*w;vN=n;vE=cameraPosition-w.xyz;vC=instanceColor;vF=aF.w*smoothstep(1.1,2.6,length(vE));vB=b;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'varying vec3 vN,vE,vC;varying float vF,vB;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vE))),1.7);vec3 c=mix(vC*(.95+.4*normalize(vN).y),mix(vC,vec3(1.),.45)*1.5,smoothstep(.3,1.,f));float a=(.6+.4*f)*smoothstep(0.,.9,vF)*(1.-.4*vB);if(a<.01)discard;gl_FragColor=vec4(c,a);\n'+OUT+'}'});
/** Low-poly copy of a character: build it, pose it running, then weld vertices to a 5 cm grid. */
function ghostGeo(ch){const {root,parts:p}=ch.build({team:0xffffff,kit});const R=(o,x,z)=>{if(o){o.rotation.x=x;if(z!==undefined)o.rotation.z=z}};R(p.legL,1.05);R(p.legR,-.8);R(p.armL,-1,-.5);R(p.armR,-.7,.5);R(p.body,-.3);R(p.head,.15);R(p.earL,.5);R(p.earR,.5);root.updateMatrixWorld(true);
 const S=.05,map=new Map(),pos=[],cnt=[],idx=[],a=new V(),walk=o=>{if(!o.visible)return;if(o.isMesh){const g=o.geometry;g.boundingSphere||g.computeBoundingSphere();if(g.boundingSphere.radius>.05){const at=g.attributes.position,ix=g.index,N=ix?ix.count:at.count,t=[0,0,0];for(let i=0;i<N;i+=3){for(let k=0;k<3;k++){a.fromBufferAttribute(at,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrixWorld);const h=Math.round(a.x/S)+','+Math.round(a.y/S)+','+Math.round(a.z/S);let j=map.get(h);if(j===undefined){map.set(h,j=cnt.length);pos.push(0,0,0);cnt.push(0)}pos[j*3]+=a.x;pos[j*3+1]+=a.y;pos[j*3+2]+=a.z;cnt[j]++;t[k]=j}if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])idx.push(t[0],t[1],t[2])}}}o.children.forEach(walk)};walk(root);
 for(let i=0;i<cnt.length;i++)for(let k=0;k<3;k++)pos[i*3+k]/=cnt[i];const seen=new Set(),tri=[];for(let i=0;i<idx.length;i+=3){const h=[idx[i],idx[i+1],idx[i+2]].sort((x,y)=>x-y).join();if(!seen.has(h)){seen.add(h);tri.push(idx[i],idx[i+1],idx[i+2])}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(tri);g.computeVertexNormals();return g}
function ghostFor(id){let ch=G.chars?.[id];if(!ch?.build){id='Bear';ch=G.chars?.Bear}let g=ghosts.get(id);if(g!==undefined||!ch?.build)return g;g=null;try{const geo=ghostGeo(ch);{const m=inst(geo,ghostM(),GN,{aF:4});m.visible=false;m.renderOrder=5;if(!ghostPre){ghostPre=ghostM().clone();ghostPre.colorWrite=false;ghostPre.depthWrite=true}const pre=new THREE.InstancedMesh(geo,ghostPre,GN);pre.instanceMatrix=m.instanceMatrix;pre.instanceColor=m.instanceColor;pre.frustumCulled=false;pre.renderOrder=4.9;pre.onBeforeRender=()=>{};m.pre=pre;m.add(pre);g={m,i:0,list:Array.from({length:GN},()=>({t:9,life:.4,p:new V(),q:new THREE.Quaternion(),d:new V(),s:1,c:new THREE.Color()}))}}}catch(e){console.error('ghost '+id,e.message)}ghosts.set(id,g);return g}
function ghost(a,dir){const g=ghostFor(a.char);if(!g)return;const k=g.list[g.i++%GN];k.t=0;k.life=.42;k.p.copy(a.pos).addScaledVector(dir,-.45);k.d.copy(dir);v1.set(dir.z,0,-dir.x);k.q.setFromAxisAngle(v1.lengthSq()>.01?v1.normalize():UP,.28).multiply(q2.setFromAxisAngle(UP,a.yaw));k.s=a.scale||1;k.c.set(a.team).lerp(col.set(0xffffff),.03)}
function stepGhosts(dt){for(const g of ghosts.values()){if(!g)continue;let n=0;for(const k of g.list){if(k.t>=k.life)continue;k.t+=dt;if(k.t>=k.life)continue;const f=1-k.t/k.life;k.p.addScaledVector(k.d,dt*2.2*f);g.m.setMatrixAt(n,M.compose(k.p,k.q,sc.setScalar(k.s*(1+.05*(1-f)))));g.m.setColorAt(n,k.c);g.m.aF.setXYZW(n,k.d.x,k.d.y,k.d.z,f*Math.min(1,k.t*30+.4));n++}flush(g.m,n);g.m.pre.count=n}}

// ---- ribbons behind fast rivals, so you can read where they went ----------------------------------------------------------
let rib=null,ribP,ribC,ribT,ribW;const RA=10,RP=16,ribs=[];
function initRibs(){const nV=RA*2*RP*2,g=new THREE.BufferGeometry(),id=[];ribP=new Float32Array(nV*3);ribC=new Float32Array(nV*4);ribT=new Float32Array(nV*4);ribW=new Float32Array(nV);for(let r=0;r<RA*2;r++)for(let i=0;i<RP-1;i++){const a=(r*RP+i)*2;id.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(id);for(const[n,b,s]of[['position',ribP,3],['color',ribC,4],['aT',ribT,4],['aWho',ribW,1]]){const t=new THREE.BufferAttribute(b,s);t.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,t)}
 const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 aT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 rw=cross(aT.xyz,cameraPosition-position);transformed+=rw/max(length(rw),1e-5)*aT.w;')};   // aT = where the ribbon runs, and how far this edge lies from its middle
 rib=new THREE.Mesh(g,eyeMask(m));rib.frustumCulled=false;rib.visible=false;rib.renderOrder=4;scene.add(rib);for(let i=0;i<RA;i++)ribs.push({a:null,x:new Float32Array(RP*7),n:0,acc:0,live:0,z:false})}   // each point: left xyz, right xyz, strength
function stepRibs(dt){let any=false;if(!G.camera)return;const many=G.seats.length>1,A=rib.geometry.attributes;
 for(let s=0;s<RA;s++){const r=ribs[s],a=G.actors[s]?.horde?null:G.actors[s]||null;if(r.a!==a){r.a=a;r.n=0}const X=r.x;let str=0;
  const sd=sides(a),eye=sd[sd.length-1].eye;   // people at this screen have one too, but do not see their own
  if(a&&a.alive&&(!a.isMe||many&&eye)){const sp=Math.hypot(a.vel.x,a.vel.y*.6,a.vel.z),S=st(a);str=a.dash.t>0||S.hot>0?1:a.slide?.on||a.wall?.on?.75:smooth((sp-15)/6)*.7;if(sp<4)str=0;const h=a.height*(a.crouch||a.slide?.on?.35:.5),w=a.radius*.8,cx=Math.cos(a.yaw)*w,cz=-Math.sin(a.yaw)*w;
   r.acc+=dt;if((str>0||r.n)&&(r.acc>.022||!r.n)){r.acc=0;X.copyWithin(7,0,(RP-1)*7);if(r.n<RP)r.n++;if(str<=0&&r.live<.03)r.n=0}
   if(r.n){X[0]=a.pos.x-cx;X[1]=a.pos.y+h;X[2]=a.pos.z-cz;X[3]=a.pos.x+cx;X[4]=a.pos.y+h;X[5]=a.pos.z+cz;X[6]=str}}else r.n=0;
  r.live=0;if(!r.n){if(r.z)continue;r.z=true}else r.z=false;if(a)col.set(a.team).lerp(v0col,.2);
  for(let e=0;e<2;e++)for(let i=0;i<RP;i++){const o=(s*2+e)*RP+i,j=Math.min(i,Math.max(0,r.n-1)),b=j*7+e*3,V6=o*6,C8=o*8;if(!r.n){ribP.fill(0,V6,V6+6);ribC.fill(0,C8,C8+8);continue}
   const nx=Math.min(j+1,r.n-1)*7+e*3,pv=Math.max(j-1,0)*7+e*3,x=X[b],y=X[b+1],z=X[b+2];v1.set(X[pv]-X[nx],X[pv+1]-X[nx+1],X[pv+2]-X[nx+2]);const k=1-i/(RP-1),wd=.075*Math.sqrt(k)*Math.min(1,.25+i*.35)*(a.scale||1),T8=o*8,al=i<r.n?X[j*7+6]*k*k*.55:0;r.live=Math.max(r.live,al);
   ribP[V6]=ribP[V6+3]=x;ribP[V6+1]=ribP[V6+4]=y;ribP[V6+2]=ribP[V6+5]=z;ribT[T8]=ribT[T8+4]=v1.x;ribT[T8+1]=ribT[T8+5]=v1.y;ribT[T8+2]=ribT[T8+6]=v1.z;ribT[T8+3]=wd;ribT[T8+7]=-wd;ribW[o*2]=ribW[o*2+1]=eye;for(let c=0;c<8;c+=4){ribC[C8+c]=col.r;ribC[C8+c+1]=col.g;ribC[C8+c+2]=col.b;ribC[C8+c+3]=al}}
  if(r.live>.004)any=true}
 rib.visible=any;if(any)A.position.needsUpdate=A.color.needsUpdate=A.aT.needsUpdate=A.aWho.needsUpdate=true}
const v0col=new THREE.Color(0xffffff);

// ---- wind streaks around the camera: they hang still in the world and you fly past them, edges of the screen only --------
let wind=null,windU=null;const gusts=Array.from({length:6},()=>({on:0,hit:0,z:0,q:.8,d:new V(0,0,-1),c:new V()})),gust=(a,k)=>{const s=seatOf(a);if(s)gusts[s.i].hit=k};   // one wind per person
/** Before a person's picture is drawn: their wind, or none. */
function windFor(s){const w=gusts[s.i];if(!wind)return;wind.visible=w.on>.02;if(!wind.visible)return;windU.D.value.copy(w.d);windU.C.value.copy(w.c);windU.Z.value=w.z;windU.Q.value=w.q;windU.K.value=w.on}
function initWind(){const N=64,L=16,g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1,1,6);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);const s=new Float32Array(N*4);for(let i=0;i<N;i++){s[i*4]=(i+rand(.7))/N*TAU*7.13;s[i*4+1]=rand(1.25,3.1);s[i*4+2]=rand(L);s[i*4+3]=Math.random()}g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=N;
 windU={D:{value:new V(0,0,-1)},C:{value:new V()},Z:{value:0},K:{value:0},Q:{value:.8},H:{value:new THREE.Color(1,1,1)}};
 wind=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:windU,
  vertexShader:`attribute vec4 aS;uniform vec3 D,C;uniform float Z,K,Q;varying vec2 vU;varying float vA;void main(){vec3 a=abs(D.y)>.9?vec3(1,0,0):vec3(0,1,0),u=normalize(cross(D,a)),v=cross(u,D);float z=mod(aS.z-Z,${L}.)-${L/2}.;vec3 c=C+(u*cos(aS.x)+v*sin(aS.x))*aS.y+D*z;vec3 w=normalize(cross(D,C-c));float t=uv.y;vec3 p=c+D*(position.y*Q*(.6+aS.w))+w*position.x*(.02+.03*fract(aS.w*7.));vec4 e=projectionMatrix*viewMatrix*vec4(p,1.);vec2 n=e.xy/max(.01,e.w);vU=uv;vA=smoothstep(.36,.95,length(n*vec2(1.,.92)))*smoothstep(${L/2}.,${L/2-3}.,abs(z))*step(aS.w,K*.9+.15)*sqrt(K)*smoothstep(.35,.9,distance(p,C));gl_Position=e;}`,
  fragmentShader:'uniform vec3 H;varying vec2 vU;varying float vA;void main(){float x=1.-abs(vU.x*2.-1.),y=smoothstep(0.,.75,vU.y)*smoothstep(1.,.85,vU.y);float a=smoothstep(0.,.7,x)*y*vA*.6;if(a<.004)discard;gl_FragColor=vec4(H,a);\n'+OUT+'}'}));
 wind.frustumCulled=false;wind.visible=false;wind.renderOrder=6;scene.add(wind)}
function stepWind(dt){for(const s of G.seats){const a=s.actor,c=s.camera,w=gusts[s.i];let k=0;w.hit=Math.max(0,w.hit-dt*3.2);
 if(a?.alive&&c&&G.phase==='play'){const sp=a.vel.length();k=Math.max(sp>15.5?.1+smooth((sp-15.5)/12)*.5:0,w.hit*Math.min(1,sp/12));if(sp>3)w.d.lerp(v1.copy(a.vel).divideScalar(sp),1-Math.exp(-dt*(w.hit>.6?60:14))).normalize();w.z=(w.z+sp*dt)%16;w.q=lerp(w.q,.7+sp*.075,1-Math.exp(-dt*10));w.c.copy(c.position)}
 w.on=lerp(w.on,k,1-Math.exp(-dt*(k>w.on?18:6)))}windFor(G.seat||G.seats[0])}

// ---- the toy jetpack ------------------------------------------------------------------------------------------------------
let packProto=null,flameGeo=null,flameMat=null;
function buildPack(){const {C,lathe,mesh,rbox,cyl,torus,ball,tube,group,bake,plastic,metal,matte}=kit,g=group(),red=plastic(C.red),cream=plastic(C.cream),brass=metal(C.gold),dark=matte(C.charcoal);
 const tank=lathe([[0,-.2],[.05,-.198],[.082,-.17],[.09,-.13],[.09,.1],[.078,.15],[.05,.185],[.02,.2],[0,.202]],28),noz=lathe([[.03,.05],[.036,.03],[.034,.012],[.05,-.03],[.066,-.062],[.072,-.066],[.07,-.074],[.058,-.066],[.03,-.01],[0,0]],24);
 for(const s of[-1,1]){const x=s*.105;g.add(mesh(tank,red,x,0,0),mesh(lathe([[.0915,-.045],[.094,-.04],[.094,.035],[.0915,.04]],28),cream,x,0,0),mesh(torus(.0905,.009,28),brass,x,-.125,0,Math.PI/2),mesh(torus(.0905,.007,28),brass,x,.1,0,Math.PI/2),mesh(cyl(.016,.02,.035,14),brass,x,.212,0),mesh(ball(.02,14),plastic(C.amber),x,.236,0),mesh(noz,brass,x,-.24,0));
  for(let i=0;i<5;i++){const a=(i-2)*.5;g.add(mesh(ball(.007,8),brass,x+Math.sin(a)*.091,-.09,Math.cos(a)*.091))}
  g.add(mesh(rbox(.03,.3,.02,.009),dark,s*.13,.01,-.1),mesh(tube([[x,.215,.01],[x*.8,.27,.035],[x*.25,.25,.06],[0,.16,.075]],.011,14),dark))}
 g.add(mesh(rbox(.1,.24,.1,.03),cream,0,-.01,.015),mesh(rbox(.2,.2,.03,.012),dark,0,0,-.085),mesh(cyl(.042,.045,.025,24),brass,0,.05,.075,Math.PI/2),mesh(cyl(.034,.034,.008,24),plastic(C.white),0,.05,.088,Math.PI/2),mesh(rbox(.006,.03,.006,.002),red,.006,.058,.094,0,0,-.6),mesh(rbox(.05,.05,.02,.01),brass,0,-.06,.07),mesh(ball(.014,12),red,0,-.06,.083));
 return bake(g)}
function pack(a,S){packProto||=buildPack();if(!flameGeo){flameGeo=kit.lathe([[.034,0],[.05,-.05],[.058,-.12],[.052,-.22],[.036,-.33],[.017,-.43],[0,-.5]],20);
  flameMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{T:{value:0}},vertexShader:'uniform float T;varying float vY;varying vec3 vN,vE;void main(){vY=-position.y*2.;float w=vY*.028;vec3 p=position;p.x+=sin(vY*9.-T*38.)*w;p.z+=cos(vY*8.-T*33.)*w;p.xz*=1.+.16*sin(vY*14.-T*46.);vec4 e=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*vec3(normal.x,0.,normal.z));vE=normalize(-e.xyz);gl_Position=projectionMatrix*e;}',
   fragmentShader:'varying float vY;varying vec3 vN,vE;void main(){float f=abs(dot(vN,vE)),h=vY+(1.-f)*.55;vec3 c=mix(vec3(3.2,2.7,1.9),vec3(3.,1.35,.18),smoothstep(.05,.45,h));c=mix(c,vec3(2.1,.38,.06),smoothstep(.45,1.05,h));float a=smoothstep(0.,.35,f)*(1.-smoothstep(.55,1.,vY))*.95;gl_FragColor=vec4(c,a);\n'+OUT+'}'})}
 const g=packProto.clone();g.userData.pack=true;S.flames=[-1,1].map(s=>{const f=new THREE.Mesh(flameGeo,flameMat);f.position.set(s*.105,-.29,0);f.visible=false;g.add(f);return f});return g}
function stepJet(a,S,dt){const has=(a.stats?.jetpack||0)>0||a.cards?.includes?.('Jetpack');
 if(!has){if(S.pack){S.pack.removeFromParent();S.pack=null}return}
 const burn=a.alive&&!a.onGround&&(a.jet||(S.fuel!==undefined&&a.fuel<S.fuel-1e-5));S.fuel=a.fuel;S.burn=burn?.09:Math.max(0,(S.burn||0)-dt);const on=S.burn>0;S.thrust=lerp(S.thrust||0,on?1:0,1-Math.exp(-dt*(on?26:12)));
 const body=a.puppet?.parts?.body||a.puppet?.rig?.parts?.body;if(!S.pack)S.pack=pack(a,S);if(body){if(S.pack.parent!==body){body.add(S.pack);S.pack.position.set(0,.2,.36);S.pack.rotation.set(.06,0,0);S.pack.scale.setScalar(1.15)}S.pack.visible=true}else if(a.puppet?.root){if(S.pack.parent!==a.puppet.root){a.puppet.root.add(S.pack);S.pack.position.set(0,.68,.34)}}else S.pack.visible=false;
 for(const f of S.flames){f.visible=S.thrust>.04;const k=S.thrust*rand(.85,1.12);f.scale.set(.75+.35*k,1.25*k,.75+.35*k)}
 if(!on)return;const near=camDist(a.pos)<40;S.jetT=(S.jetT||0)-dt;if(S.jetT>0||!near)return;S.jetT=a.isMe?.035:.05;const s=a.scale||1,bx=Math.sin(a.yaw)*.42*s,bz=Math.cos(a.yaw)*.42*s;S.side=-(S.side||1);
 pp.set(a.pos.x+bx+Math.cos(a.yaw)*.11*S.side,a.pos.y+(a.isMe?-.05:.05)*s,a.pos.z+bz-Math.sin(a.yaw)*.11*S.side);pd.set(0,-1,0);
 P({pos:pp,n:1,colors:[0xffe39a,0xffa63c],kind:'glow',size:.16*s,size2:.03,speed:5,dir:pd,spread:.12,life:.18,gravity:0,drag:1,glow:2.4,inherit:a.vel});
 P({pos:pp,n:1,colors:[0xfff6e6,0xe9dccb],kind:'puff',size:.12*s,size2:.5*s,speed:3.4,dir:pd,spread:.16,life:.7,gravity:-.5,drag:2.6});
 if((S.wash=(S.wash||0)+1)%3===0){const y=G.world?.ground?.(a.pos.x,a.pos.y+.2,a.pos.z);if(y!=null&&a.pos.y-y<3.2){v2.set(a.pos.x,y,a.pos.z);ringPuffs(v2,UP,3,groundAt(v2),{r:.35,size:.16,speed:4.5*(1-(a.pos.y-y)/4.5),lift:.12,life:.55})}}}

// ---- per-actor state and the bus -------------------------------------------------------------------------------------------
const states=new Map();const st=a=>{let s=states.get(a);if(!s)states.set(a,s={foot:1,skid:new V(),skidOn:false,acc:0,hot:0,ghosts:0,ghostT:0,dir:new V(0,0,-1),wallT:0,scuff:new V(),scuffOn:false});return s};
const gn=a=>v2.copy(a.groundNormal?.y>.3?a.groundNormal:UP),far=(a,d=45)=>!a||camDist(a.pos)>d,flat=(a,o)=>{o.set(a.vel.x,0,a.vel.z);return o.lengthSq()>.01?o.normalize():o.set(-Math.sin(a.yaw),0,-Math.cos(a.yaw))};
const on={
 land({a,speed=6}){if(far(a)||a.slam>0)return;const L=groundAt(a.pos),s=a.scale||1,k=clamp((Math.abs(speed)-4)/15,0,1),n=gn(a).clone();v1.copy(a.pos);
  if(k<.12){ringPuffs(v1,n,5,L,{r:.22*s,size:.1*s,speed:1.8,life:.4});return}
  ringPuffs(v1,n,Math.round(6+k*9),L,{r:.3*s,size:lerp(.13,.26,k)*s,speed:lerp(3,8,k),life:lerp(.5,.85,k),lift:.2});
  if(k>.2)dustRing(a.pos,n,.25*s,lerp(.75,1.9,k)*s,lerp(.1,.24,k)*s,lerp(.4,.7,k),L);
  if(k>.35)chips(a.pos,n,Math.round(4+k*12),L,{speed:2.5+k*4,size:.05+k*.04});
  if(k>.62){rockRing(a.pos,n,.62*s,8,.17*s,0,L);G.fx.impacts?.decal?.({pos:a.pos.clone(),normal:n,kind:'crater',size:1.1*s,color:L.chip[2]})}},
 step({a}){const S=st(a);S.foot=-S.foot;if(!a.onGround||far(a,30))return;const L=groundAt(a.pos),d=flat(a,v1).clone(),n=gn(a).clone(),s=a.scale||1,sp=Math.hypot(a.vel.x,a.vel.z);
  pp.set(a.pos.x-d.z*.15*S.foot*s,a.pos.y,a.pos.z+d.x*.15*S.foot*s);const foot=pp.clone();if(!a.isMe||sp<16)mark(1,foot,n,d,.27*s,.31*s,L.snowy?9:4,L.mark,L.snowy||/sand|dirt/.test(L.surf)?1:.5);
  if(!(a.sprint||sp>10.8))return;d.multiplyScalar(-1).addScaledVector(n,.55).normalize();P({pos:foot,n:2,colors:L.puff,kind:'puff',size:.08*s,size2:.27*s,speed:1.8,dir:d,spread:.3,life:.42,gravity:-.3,drag:3.5,jitter:.05});if(L.grass||L.surf==='dirt'||L.surf==='sand'||L.snowy)chips(foot,d,2,L,{speed:3,size:.035,life:.45,jitter:.04})},
 jump({a,n=1}){if(far(a))return;const s=a.scale||1;if(n<=1){const L=groundAt(a.pos);ringPuffs(a.pos,gn(a).clone(),5,L,{r:.2*s,size:.11*s,speed:2.4,life:.42});return}
  v1.set(a.pos.x,a.pos.y-.02,a.pos.z);v2.set(clamp(a.vel.x*.018,-.35,.35),1,clamp(a.vel.z*.018,-.35,.35)).normalize();const nn=v2.clone();dustRing(v1,nn,.2*s,(.7+n*.1)*s,.14*s,.5,n>2?col.set(a.team).lerp(v0col,.45).clone():AIR,9);
  pd.copy(nn).negate();P({pos:v1,n:6,colors:AIR.puff,kind:'puff',size:.12*s,size2:.34*s,speed:4,dir:pd,spread:.35,life:.38,gravity:0,drag:4,jitter:.14});P({pos:v1,n:n>2?6:3,colors:[0xffffff,a.team],kind:'star',size:.07*s,size2:.02,speed:3.4,dir:pd,spread:.8,life:.45,gravity:4,drag:1.5})},
 slide({a,on:o}){const S=st(a);S.skidOn=false;S.acc=0;if(!o||far(a))return;const L=groundAt(a.pos),d=flat(a,v1).clone(),n=gn(a).clone();pp.copy(a.pos).addScaledVector(d,.45);const p=pp.clone();for(const s of[-1,1]){pd.set(-d.z*s,.45,d.x*s).addScaledVector(d,.3).normalize();P({pos:p,n:5,colors:L.puff,kind:'puff',size:.14,size2:.5,speed:4.6,dir:pd,spread:.22,life:.6,gravity:-.3,drag:3.6})}chips(p,d.addScaledVector(n,.7).normalize(),7,L,{speed:6})},
 dash({a}){const S=st(a),d=flat(a,v1);S.dir.copy(d);S.ghosts=4;S.ghostT=0;S.hot=Math.max(S.hot,.3);gust(a,1);if(far(a))return;const L=a.onGround?groundAt(a.pos):AIR,b=d.clone().negate();b.y=.25;b.normalize();
  P({pos:a.pos,n:8,colors:L.puff,kind:'puff',size:.17,size2:.62,speed:6,dir:b,spread:.3,life:.5,gravity:-.4,drag:4,jitter:.2});v3.copy(a.pos);v3.y+=a.height*.45;for(const r of sides(a))if(!r.me||a.intent?.z<0)dustRing(v3,S.dir,.3,.95,.09,.34,AIR,11,r.eye);if(a.onGround)chips(a.pos,b,6,L,{speed:6})},
 wallrun({a,on:o}){const S=st(a);S.scuffOn=false;S.wallT=0;if(!o||far(a))return;wallFoot(a,S,true)},
 walljump({a}){if(far(a))return;const n=v1.copy(a.wall?.normal||UP);if(n.lengthSq()<.1)n.set(0,1,0);const N=n.clone();pp.copy(a.pos).addScaledVector(N,-a.radius);pp.y+=.25;const p=pp.clone(),L=groundAt(p,N.y,N.x,N.z);dustRing(p,N,.15,.75,.12,.42,L,9);ringPuffs(p,N,7,L,{r:.2,size:.13,speed:3.6,life:.5});chips(p,N,7,L,{speed:4.5})},
 pad({a,pad}){const S=a&&st(a);if(S){S.hot=.7;gust(a,.8)}v1.set(pad?.x??a?.pos.x??0,(pad?.y??a?.pos.y??0)+.3,pad?.z??a?.pos.z??0);if(camDist(v1)>60)return;const p=v1.clone(),w=pad?.push?v2.set(pad.push[0]*.06,1,pad.push[1]*.06).normalize().clone():UP;dustRing(p,w,.6,2,.2,.6,AIR);v3.copy(p).addScaledVector(w,.9);dustRing(v3,w,.35,1.1,.12,.45,padCol,11);ringPuffs(p,UP,10,AIR,{r:.8,size:.2,speed:5,life:.6});
  P({pos:p,n:12,colors:[0xffb52e,0xfff1d6,a?.team??0xffd84a],kind:'star',size:.13,size2:.03,speed:9,dir:w,spread:.28,life:.75,gravity:9,drag:1,jitter:.5});P({pos:p,n:14,colors:[0xffffff,0xffe7a8],kind:'spark',size:.07,size2:.01,speed:15,dir:w,spread:.06,life:.4,gravity:0,drag:1.5,stretch:9,glow:1.4,jitter:.7})},
 slamstart({a}){const S=st(a);S.hot=1.5;gust(a,1);if(far(a))return;v1.copy(a.pos);v1.y+=.6;dustRing(v1,UP,.2,1,.13,.4,AIR,9)},
 vault({a}){if(far(a))return;const d=flat(a,v1);pp.copy(a.pos).addScaledVector(d,a.radius);pp.y+=.5;const p=pp.clone(),L=groundAt(a.pos);pd.copy(d).negate();pd.y=.6;P({pos:p,n:5,colors:L.puff,kind:'puff',size:.12,size2:.4,speed:2.4,dir:pd,spread:.35,life:.5,drag:3.5,jitter:.15})},
 slam({a,pos}){if(a)st(a).hot=0;const p=(pos||a?.pos)?.clone();if(!p||camDist(p)>70)return;const L=groundAt(p),n=a?gn(a).clone():UP.clone(),s=clamp(a?.scale||1,.8,1.5),R=3.8;p.y+=.02;
  dustRing(p,n,.4,R*1.1,.37*s,.85,L,30);dustRing(p,n,.2,R*.5,.3*s,.7,L,16);[[.8,7,.36,0],[1.65,11,.42,.045],[2.55,14,.38,.095],[3.5,18,.28,.15]].forEach(([r,c,z,w])=>rockRing(p,n,r,c,z*s,w,L));
  ringPuffs(p,n,18,L,{r:.8,size:.38,speed:12,life:1,lift:.16,grow:2.6});P({pos:p,n:10,colors:L.puff,kind:'puff',size:.3,size2:1,speed:5,dir:n,spread:.35,life:1,gravity:1,drag:2.4,jitter:.4});chips(p,n,26,L,{speed:9,size:.1,life:1.1,spread:.7,jitter:.8});P({pos:p,n:12,colors:[0xffe9b0,0xffb52e,a?.team??0xffffff],kind:'star',size:.16,size2:.04,speed:9,dir:n,spread:.8,life:.7,gravity:10,drag:1});
  G.fx.impacts?.decal?.({pos:p.clone(),normal:n,kind:'crater',size:2.6,color:L.chip[2]})},
 levelready({level}){reset();scanLevel(level||G.level);for(const a of G.actors)ghostFor(a.char)},
 spawn({a}){if(a&&G.phase!=='loading'&&G.phase!=='menu')ghostFor(a.char)},
 menu(){reset()}};
const padCol=new THREE.Color(0xffd98c);
function reset(){for(const S of states.values())S.pack?.removeFromParent();states.clear();for(const r of roll)r.t=9;for(const r of rock)r.t=9;for(const g of ghosts.values())if(g){for(const k of g.list)k.t=9;g.m.visible=false}for(const r of ribs){r.a=null;r.n=0}for(const w of gusts)w.on=w.hit=0;if(marks){marks.aD.array.fill(-99);marks.aD.clearUpdateRanges?.();marks.aD.needsUpdate=true;markLive=0;marks.visible=false}for(const m of[rolls,rocks,rib,wind])if(m)m.visible=false}

/** Wall run: feet kick dust and sparks off the wall and leave a long rubber scuff. */
function wallFoot(a,S,first){const N=v1.copy(a.wall.normal);if(N.lengthSq()<.1)return;N.normalize();const n=N.clone(),d=v2.copy(a.vel);d.addScaledVector(n,-d.dot(n));if(d.lengthSq()<1)return;d.normalize();const D=d.clone(),s=a.scale||1;S.foot=-S.foot;pp.copy(a.pos).addScaledVector(n,-a.radius+.03);pp.y+=(.22+S.foot*.09)*s;const p=pp.clone(),L=groundAt(p,n.y,n.x,n.z);
 pd.copy(D).multiplyScalar(-1).addScaledVector(n,.7).normalize();const back=pd.clone();for(const r of sides(a)){const me=r.me,eye=r.eye,inh=t1.copy(a.vel).multiplyScalar(me?.8:.3),e=t2.copy(p);if(me){e.addScaledVector(D,1.5);e.y=p.y+rand(.1,.7)}P({pos:e,eye,n:first?6:2,inherit:inh,colors:L.puff,kind:'puff',size:.16*s,size2:.62*s,speed:3.2,dir:back,spread:.3,life:.5,gravity:-.2,drag:3.4});if(L.hard||first)sparks(e,back,first?8:3,{speed:7,spread:.22,inherit:inh,eye});chips(e,back,first?5:1,L,{speed:4,size:.04,inherit:inh,eye})}
 if(S.scuffOn){const l=p.distanceTo(S.scuff);if(l>.15&&l<3){v3.copy(p).add(S.scuff).multiplyScalar(.5);mark(2,v3.clone(),n,D,.2*s,l*1.25,5,L.mark,.95)}}S.scuff.copy(p);S.scuffOn=true}
/** Slide: two side plumes, sparks on hard floors, and a pair of skid tracks. */
function slideTick(a,S,dt){const sp=Math.hypot(a.vel.x,a.vel.z);if(!a.onGround||sp<3){S.skidOn=false;return}const L=groundAt(a.pos),d=t3.copy(flat(a,v1)),n=t4.copy(gn(a)),k=clamp(sp/18,.25,1.2),s=a.scale||1;
 S.acc+=dt*lerp(20,44,k);while(S.acc>=1){S.acc--;S.foot=-S.foot;const e=S.foot;for(const r of sides(a)){const me=r.me,eye=r.eye;pp.copy(a.pos).addScaledVector(d,(me?1.5:.35)*s);const w=(me?.5:.2)*e*s;pp.x-=d.z*w;pp.z+=d.x*w;const inh=t1.copy(a.vel).multiplyScalar(me?.8:.35);pp.y+=.06;const p=t2.copy(pp);pd.set(-d.z*e,.55,d.x*e).multiplyScalar(.9).addScaledVector(d,.12).normalize();
  P({pos:p,eye,n:1,colors:L.puff,kind:'puff',size:(me?.14:.2)*s,size2:(me?rand(.45,.8):rand(.7,1.15))*s*Math.min(1,k+.2),speed:rand(2.4,4.8)*k,dir:pd,spread:.25,life:rand(.45,.8),gravity:-.35,drag:3,inherit:inh});
  if(L.hard){pd.copy(d).multiplyScalar(-.75);pd.x-=d.z*e*.5;pd.z+=d.x*e*.5;pd.y=.5;sparks(p,pd.normalize(),2,{speed:7*k,spread:.2,inherit:inh,eye})}else if(rand()<.6){pd.y+=.4;chips(p,pd.normalize(),1,L,{speed:4.5*k,size:.05,jitter:.05,inherit:inh,eye})}}}
 if(!S.skidOn){S.skid.copy(a.pos);S.skidOn=true}const l=S.skid.distanceTo(a.pos);if(l>.45){if(l<3){v3.copy(S.skid).add(a.pos).multiplyScalar(.5);v4.copy(a.pos).sub(S.skid);mark(0,t1.copy(v3),n,t2.copy(v4),.52*s,l*1.01,6,L.mark,.8)}S.skid.copy(a.pos)}}

export function init(s){scene=s;initRolls();initMarks();initRocks();initRibs();initWind();beforeView(windFor);for(const k in on)bus.on(k,on[k])}
export function update(dt){if(!scene)return;time+=dt;markU.T.value=time;marks.visible=time<markLive;if(flameMat)flameMat.uniforms.T.value=time;
 if(dt>0)for(const a of G.actors){if(a.horde)continue;const S=st(a);S.hot=Math.max(0,S.hot-dt);stepJet(a,S,dt);if(!a.alive){S.ghosts=0;S.skidOn=S.scuffOn=false;continue}
  if(S.ghosts>0&&(S.ghostT-=dt)<=0){S.ghosts--;S.ghostT=.05;if(!far(a,60)){if(Math.hypot(a.vel.x,a.vel.z)>4)flat(a,S.dir);ghost(a,S.dir)}}
  const near=!far(a);if(near&&a.slide?.on)slideTick(a,S,dt);else S.skidOn=false;
  if(near&&a.wall?.on){S.wallT-=dt;if(S.wallT<=0){S.wallT=.055;wallFoot(a,S,false)}}else S.scuffOn=false}
 if(states.size>40)for(const[a,S]of states)if(!G.actors.includes(a)){S.pack?.removeFromParent();states.delete(a)}
 stepRolls(dt);stepRocks(dt);stepGhosts(dt);stepRibs(dt);stepWind(dt)}
