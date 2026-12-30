// Tiling world materials. surface('stone',0xddd0b8) -> cached material with that texture set and tint.
// Each texture lives in js/surfaces/<name>.js (default export {size, rough, build(THREE,canvasTex)->{map,normalMap?,roughnessMap?}}).
import {THREE,canvasTex,C} from './kit.js';
export const SURFACES=['grass','dirt','sand','snow','cobble','stone','brick','plaster','planks','woodboard','rooftile','metalpanel','grate','rubber','concrete','carpet','tiles','ice','hazard','asphalt','marble','fabric'];
const defs={},cache=new Map();
/** Loads every surface file. Missing ones fall back to plain colour. */
export async function loadSurfaces(){await Promise.all(SURFACES.map(n=>import(`./surfaces/${n}.js`).then(m=>{defs[n]=m.default}).catch(()=>{})))}
const texs={};
/** o: {rough, metal, scale} scale multiplies the tile size. UVs are in metres (the level builder does that). */
export function surface(name,color=C.white,o={}){const k=name+color+JSON.stringify(o);let m=cache.get(k);if(m)return m;
 const d=defs[name];m=new THREE.MeshStandardMaterial({color,roughness:o.rough??d?.rough??.85,metalness:o.metal??d?.metal??0});
 if(d){const t=texs[name]||=d.build(THREE,canvasTex),r=1/(d.size||4)/(o.scale||1);for(const p of['map','normalMap','roughnessMap'])if(t[p]){const x=t[p].clone();x.wrapS=x.wrapT=THREE.RepeatWrapping;x.repeat.set(r,r);x.anisotropy=8;x.needsUpdate=true;if(p!=='map')x.colorSpace=THREE.NoColorSpace;m[p]=x}
  if(t.normalMap)m.normalScale=new THREE.Vector2(d.bump??1,d.bump??1)}
 m.name='surf_'+name;cache.set(k,m);return m}
/** Height canvas -> normal map canvas texture. draw(g,w,h) paints a grey height map that must tile. */
export function normalFromHeight(w,h,draw,strength=2){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);const s=g.getImageData(0,0,w,h).data,o=g.createImageData(w,h),H=(x,y)=>s[(((y+h)%h)*w+((x+w)%w))*4]/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let nx=(H(x-1,y)-H(x+1,y))*strength,ny=(H(x,y+1)-H(x,y-1))*strength;const l=1/Math.hypot(nx,ny,1),i=(y*w+x)*4;o.data[i]=(nx*l*.5+.5)*255;o.data[i+1]=(-ny*l*.5+.5)*255;o.data[i+2]=(l*.5+.5)*255;o.data[i+3]=255}
 g.putImageData(o,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;return t}
