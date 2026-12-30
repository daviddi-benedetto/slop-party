// Tiling world materials. surface('stone',0xddd0b8) -> cached material with that texture set and tint.
// Each texture lives in js/surfaces/<name>.js (default export {size, rough, build(THREE,canvasTex)->{map,normalMap?,roughnessMap?}}).
import {THREE,canvasTex,C} from './kit.js';
export const SURFACES=['grass','dirt','sand','snow','cobble','stone','brick','plaster','planks','woodboard','rooftile','metalpanel','grate','rubber','concrete','carpet','tiles','ice','hazard','asphalt','marble','fabric'];
const defs={},cache=new Map();
/** Loads every surface file. Missing ones fall back to plain colour. */
export async function loadSurfaces(){await Promise.all(SURFACES.map(n=>import(`./surfaces/${n}.js`).then(m=>{defs[n]=m.default}).catch(()=>{})))}
const texs={};
/** Paint the next world texture that has not been painted yet; false when all are done. The first map spends most of its building time on these: call it now and then while somebody is still in the menu. names: only these. */
export function paintAhead(names=SURFACES){const n=names.find(n=>defs[n]&&!texs[n]);if(!n)return false;texs[n]=defs[n].build(THREE,canvasTex);return true}
/** o: {rough, metal, scale} scale multiplies the tile size. UVs are in metres (the level builder does that). */
export function surface(name,color=C.white,o={}){const k=name+color+JSON.stringify(o);let m=cache.get(k);if(m)return m;
 const d=defs[name];m=new THREE.MeshStandardMaterial({color,roughness:o.rough??d?.rough??.85,metalness:o.metal??d?.metal??0});
 if(d){const t=texs[name]||=d.build(THREE,canvasTex),r=1/(d.size||4)/(o.scale||1);for(const p of['map','normalMap','roughnessMap'])if(t[p]){const x=t[p].clone();x.wrapS=x.wrapT=THREE.RepeatWrapping;x.repeat.set(r,r);x.anisotropy=8;x.needsUpdate=true;if(p!=='map')x.colorSpace=THREE.NoColorSpace;m[p]=x}
  if(t.normalMap)m.normalScale=new THREE.Vector2(d.bump??1,d.bump??1)}
 m.name='surf_'+name;m.userData.surf={name,o};cache.set(k,m);return m}
/** The same surface without a colour of its own: the colour comes from the corners, so all tints in a map are one draw call (level.js uses it). */
export function plainSurface(name,o={}){const k='plain'+name+JSON.stringify(o);let m=cache.get(k);if(m)return m;m=surface(name,0xffffff,o).clone();m.vertexColors=true;m.userData={};cache.set(k,m);return m}
/** Height canvas -> normal map canvas texture. draw(g,w,h) paints a grey height map that must tile. */
export function normalFromHeight(w,h,draw,strength=2){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);const s=g.getImageData(0,0,w,h).data,o=g.createImageData(w,h),n=w*h,k=strength/255,D=new Uint32Array(o.data.buffer);
 // a million corners: whole numbers in, one packed pixel out, no function calls
 for(let y=0,i=0;y<h;y++){const up=(y?y-1:h-1)*w*4,dn=(y<h-1?y+1:0)*w*4,row=y*w*4;for(let x=0;x<w;x++,i++){const l=(x?x-1:w-1)*4,r=(x<w-1?x+1:0)*4,nx=(s[row+l]-s[row+r])*k,ny=(s[dn+x*4]-s[up+x*4])*k,q=127.5/Math.sqrt(nx*nx+ny*ny+1);
  D[i]=4278190080|(q+128)<<16|(ny*q+128)<<8|(nx*q+128)}}
 g.putImageData(o,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;return t}
