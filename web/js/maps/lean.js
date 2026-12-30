// The toy kit for maps: same names as kit.js, but every round thing gets only as many corners as its size needs. Maps are seen from metres away, guns from centimetres.
import {THREE,rbox as fine} from '../kit.js';import {chamfer} from '../level.js';
export * from '../kit.js';export {fuse as bake} from '../level.js';
const less=(r,n)=>Math.min(n,r<.06?6:r<.13?8:r<.24?12:r<.45?16:r<1.1?20:28);
export const rbox=(w,h,d,r=.02,seg=3)=>r<=.13||seg<2?chamfer(w,h,d,r):fine(w,h,d,r,2);
export const cyl=(r1,r2,h,n=24)=>new THREE.CylinderGeometry(r1,r2,h,less(Math.max(r1,r2),n));
export const cylZ=(r1,r2,l,n=24)=>cyl(r1,r2,l,n).rotateX(-Math.PI/2);
export const ball=(r,n=24)=>{n=less(r,n);return new THREE.SphereGeometry(r,n,Math.max(5,n*.6|0))};
export const cap=(r,l,n=16)=>new THREE.CapsuleGeometry(r,l,3,less(r,n));
export const torus=(R,r,n=32)=>new THREE.TorusGeometry(R,r,r<.05?5:r<.13?7:9,Math.min(n,R<.25?12:R<.5?18:R<1.2?26:40));
export const cone=(r,h,n=20)=>new THREE.ConeGeometry(r,h,less(r,n));
export const lathe=(p,n=32)=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(a[0],a[1])),less(p.reduce((m,a)=>Math.max(m,a[0]),0),n));
export function extrude(pts,depth=.05,bevel=.01,seg=3){const s=pts instanceof THREE.Shape?pts:new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))),g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:bevel>.05?Math.min(seg,2):1,curveSegments:8});g.translate(0,0,-depth/2);return g}
export const tube=(pts,r=.01,n=24)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),Math.min(n,60),r,r<.05?5:r<.13?6:9);
