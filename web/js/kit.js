// The toy-box art kit: shared materials and geometry helpers. Every model in the game is built with it, so all of
// them look like one set of toys. Materials are cached: ask for the same one twice and you get the same object.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './../vendor/addons/RoundedBoxGeometry.js';
import {mergeGeometries} from './../vendor/addons/BufferGeometryUtils.js';
export {THREE};
/** The palette. Prefer these names over new hex values. */
export const C={red:0xef4b3f,coral:0xff7a59,orange:0xff9130,amber:0xffb52e,yellow:0xffd84a,lime:0x9bd63c,green:0x41b86a,teal:0x1fb5a3,
 sky:0x4db8ff,blue:0x2f7fea,navy:0x24407a,violet:0x8a5cf0,purple:0xa858da,pink:0xff7fb6,cream:0xfff1d6,white:0xfafafa,
 steel:0xaab4c2,grey:0x6d7785,charcoal:0x2e333d,black:0x15171c,wood:0xb9743c,darkwood:0x7a4625,gold:0xffc53a,skin:0xf4c19a};
export const TEAMS=[{name:'RED',c:0xef4b3f},{name:'BLUE',c:0x2f8bff},{name:'GREEN',c:0x3fc16b},{name:'YELLOW',c:0xffc93a},{name:'PURPLE',c:0xa65cf0},{name:'ORANGE',c:0xff8a2b},{name:'PINK',c:0xff78b9},{name:'CYAN',c:0x35d0e0}];
const mc=new Map();
/** mat(color,{rough,metal,emissive,glow,clear,opacity,flat}) glow = emissive strength (>1 blooms), clear = clearcoat for shiny plastic. */
export function mat(color=C.white,o={}){const k=color+JSON.stringify(o);let m=mc.get(k);if(m)return m;
 const P={color,roughness:o.rough??.42,metalness:o.metal??0,flatShading:!!o.flat};
 m=o.clear?new THREE.MeshPhysicalMaterial({...P,clearcoat:o.clear,clearcoatRoughness:.25}):new THREE.MeshStandardMaterial(P);
 if(o.glow){m.emissive=new THREE.Color(o.emissive??color);m.emissiveIntensity=o.glow}
 if(o.opacity!==undefined){m.transparent=true;m.opacity=o.opacity;m.depthWrite=false}
 m.userData.kit=1;mc.set(k,m);return m}
export const plastic=c=>mat(c,{rough:.35,clear:.6});           // shiny toy plastic, the default for guns
export const matte=c=>mat(c,{rough:.8});                       // clay
export const metal=(c=C.steel)=>mat(c,{rough:.3,metal:.85});
export const glow=(c,s=2.5)=>mat(c,{glow:s,rough:.4});        // energy, blooms
export const glass=(c=C.sky,op=.35)=>mat(c,{rough:.05,opacity:op});
/** Mesh helper: position, rotation (radians) and scale in one go. */
export function mesh(geo,material,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
 Array.isArray(s)?m.scale.set(...s):m.scale.setScalar(s);m.castShadow=m.receiveShadow=true;return m}
/** Rounded box (w,h,d, radius). Rounded edges are what makes it a toy: use this instead of BoxGeometry. */
export const rbox=(w,h,d,r=.02,seg=3)=>{r=Math.min(r,w/2.01,h/2.01,d/2.01);const k=[w,h,d,r,seg].join();let g=boxes.get(k);if(!g){if(boxes.size>900)boxes.clear();boxes.set(k,g=new RoundedBoxGeometry(w,h,d,seg,r))}   // the same box is asked for hundreds of times and is slow to make: hand out copies
 const o=new THREE.BufferGeometry();for(const n of['position','normal','uv'])o.setAttribute(n,new THREE.BufferAttribute(g.attributes[n].array.slice(),g.attributes[n].itemSize));return o};
const boxes=new Map();
export const cyl=(r1,r2,h,n=24)=>new THREE.CylinderGeometry(r1,r2,h,n);         // along Y
export const cylZ=(r1,r2,l,n=24)=>new THREE.CylinderGeometry(r1,r2,l,n).rotateX(-Math.PI/2);  // along Z; r1 is the front (-Z) end
export const ball=(r,n=24)=>new THREE.SphereGeometry(r,n,Math.max(8,n*.6|0));
export const cap=(r,l,n=16)=>new THREE.CapsuleGeometry(r,l,6,n);
export const torus=(R,r,n=32)=>new THREE.TorusGeometry(R,r,12,n);
export const cone=(r,h,n=20)=>new THREE.ConeGeometry(r,h,n);
/** Lathe from [[radius,y],…] */
export const lathe=(p,n=32)=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(a[0],a[1])),n);
/** Extrude a 2D outline [[x,y],…] (or THREE.Shape) by depth with a bevel; centred in z. */
export function extrude(pts,depth=.05,bevel=.01,seg=3){const s=pts instanceof THREE.Shape?pts:new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));
 const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:seg,curveSegments:16});g.translate(0,0,-depth/2);return g}
/** Tube through points [[x,y,z],…] (hoses, cables, tails). */
export const tube=(pts,r=.01,n=24)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,10);
export function star(R,r,n=5){const s=new THREE.Shape();for(let i=0;i<n*2;i++){const a=i/n*Math.PI+Math.PI/2,q=i%2?r:R;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}s.closePath();return s}
export function group(...kids){const g=new THREE.Group();for(const k of kids.flat())if(k)g.add(k);return g}
/** Share corners that are bit for bit the same between triangles. The picture is identical, the graphics card works out 3 to 5 times fewer corners. */
export function weld(g){if(!g||g.index)return g;const A=Object.values(g.attributes),n=g.attributes.position.count;if(n<9||A.some(a=>!(a.array instanceof Float32Array)))return g;
 let W=0;for(const a of A)W+=a.itemSize;const B=A.map(a=>new Int32Array(a.array.buffer,a.array.byteOffset,a.array.length)),Z=A.map(a=>a.itemSize),size=2**Math.ceil(Math.log2(n*1.5)),tab=new Int32Array(size).fill(-1),first=new Int32Array(n),I=new Uint32Array(n),nA=A.length;let m=0;
 for(let i=0;i<n;i++){let h=2166136261;for(let a=0;a<nA;a++){const b=B[a],z=Z[a],o=i*z;for(let j=0;j<z;j++)h=Math.imul(h^b[o+j]^b[o+j]>>>15,16777619)}h=(h^h>>>13)&size-1;
  for(;;){const t=tab[h];if(t<0){tab[h]=m;first[m]=i;I[i]=m++;break}
   let same=true;const f=first[t];for(let a=0;a<nA&&same;a++){const b=B[a],z=Z[a];for(let j=0;j<z;j++)if(b[f*z+j]!==b[i*z+j]){same=false;break}}
   if(same){I[i]=t;break}h=h+1&size-1}}
 if(m>n*.8)return g;const o=new THREE.BufferGeometry();for(const k in g.attributes){const a=g.attributes[k],z=a.itemSize,s=a.array,d=new Float32Array(m*z);for(let i=0;i<m;i++)for(let j=0;j<z;j++)d[i*z+j]=s[first[i]*z+j];o.setAttribute(k,new THREE.BufferAttribute(d,z,a.normalized))}
 o.setIndex(new THREE.BufferAttribute(m<65535?Uint16Array.from(I):I,1));return o}
/** Bake a static group down to one mesh per material (fewer draw calls). Children marked userData.keep stay separate. */
export function bake(root){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),out=new THREE.Group(),keep=[];
 const walk=o=>{if(o.userData.keep){keep.push(o);return}if(!o.visible)return;if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)){let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  for(const n of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(n))g.deleteAttribute(n);
  if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  g.applyMatrix4(inv.clone().multiply(o.matrixWorld));if(o.matrixWorld.determinant()<0){for(const a of Object.values(g.attributes)){const s=a.itemSize,b=a.array;for(let i=0;i<a.count;i+=3)for(let k=0;k<s;k++){const x=(i+1)*s+k,y=(i+2)*s+k,t=b[x];b[x]=b[y];b[y]=t}}}
  const key=o.material.uuid+(g.attributes.color?'c':'')+o.castShadow;(by.get(key)||by.set(key,{m:o.material,c:o.castShadow,g:[]}).get(key)).g.push(g)}else if(o.isInstancedMesh||o.isLight||o.isPoints||o.isSprite){keep.push(o);return}
  o.children.forEach(walk)};root.children.forEach(walk);
 for(const {m,c,g} of by.values()){const M=new THREE.Mesh(weld(mergeGeometries(g,false)),m);M.castShadow=c;M.receiveShadow=true;out.add(M)}
 for(const k of keep){const w=k.matrixWorld.clone();out.add(k);inv.clone().multiply(w).decompose(k.position,k.quaternion,k.scale)}
 out.userData={...root.userData};out.name=root.name;return out}
/** Canvas texture: canvasTex(256,256,(g,w,h)=>{…draw…},{repeat:[4,4]}) */
export function canvasTex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=o.linear?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=8;
 if(o.repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...o.repeat)}return t}
