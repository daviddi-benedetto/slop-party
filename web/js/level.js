// Level builder: maps call it to place geometry, collision, spawns and gameplay spots. Units are metres, y is up.
import {THREE,rbox,mesh,bake,mat,C,glow,plastic} from './kit.js';
import {surface} from './surfaces.js';
import {mergeGeometries} from './../vendor/addons/BufferGeometryUtils.js';
const v=new THREE.Vector3();
/** Box with UVs in metres so surfaces tile at the same size on every wall. r = bevel radius. */
export function uvBox(w,h,d,r=.04){const g=r?rbox(w,h,d,r,2):new THREE.BoxGeometry(w,h,d);const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i)+h/2,z=p.getZ(i);if(ay>=ax&&ay>=az){u[i*2]=x;u[i*2+1]=z}else if(ax>=az){u[i*2]=z;u[i*2+1]=y}else{u[i*2]=x;u[i*2+1]=y}}
 g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g}
export class Level{
 constructor(){this.group=new THREE.Group();this.solid=[];this.ghosts=[];this.tris=0;this.spawns=[];this.pads=[];this.shrines=[];this.healths=[];this.killY=-12;this.sky={};this.tick=[];this.dynamic=new THREE.Group();this.surface=surface}
 _col(g,m,ghost){g=g.index?g.toNonIndexed():g.clone();if(ghost)this.ghosts.push([this.tris,g.attributes.position.count/3]);this.tris+=g.attributes.position.count/3;for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k);g.applyMatrix4(m);this.solid.push(g)}
 /** Solid box. y is its BOTTOM. o:{ry,rx,rz,collide=true,r (bevel),shadow} */
 box(x,y,z,w,h,d,material,o={}){const m=mesh(uvBox(w,h,d,o.r??.05),material,x,y+h/2,z,o.rx||0,o.ry||0,o.rz||0);if(o.shadow===false)m.castShadow=false;this.group.add(m);m.updateMatrix();if(o.collide!==false)this._col(new THREE.BoxGeometry(w,h,d),m.matrix);return m}
 /** Ground slab whose TOP is at y. */
 floor(x,y,z,w,d,material,o={}){return this.box(x,y-(o.t||.5),z,w,o.t||.5,d,material,{r:0,...o})}
 /** Ramp rising from (x,y,z) by h over run metres toward yaw ry (0 = toward -Z), width w. (x,y,z) is the middle of its low edge. */
 ramp(x,y,z,w,run,h,material,o={}){const s=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(run,0),new THREE.Vector2(run,h)]);const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);
  const m=mesh(g,material,x,y,z,0,o.ry||0,0);this.group.add(m);m.updateMatrix();if(o.collide!==false)this._col(g,m.matrix);return m}
 /** Stairs that look like steps but collide as a smooth ramp. Same placement as ramp(). */
 stairs(x,y,z,w,run,h,material,o={}){const n=o.steps||Math.max(2,Math.round(h/.28)),G=new THREE.Group();G.position.set(x,y,z);G.rotation.y=o.ry||0;for(let i=0;i<n;i++){const sh=h*(i+1)/n;G.add(mesh(uvBox(w,sh,run/n,.02),material,0,sh/2,-run*(i+.5)/n))}this.group.add(G);
  const s=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(run,0),new THREE.Vector2(run,h)]);const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);G.updateMatrix();this._col(g,G.matrix);return G}
 /** Solid cylinder / pillar. y = bottom. */
 cyl(x,y,z,r,h,material,o={}){const g=new THREE.CylinderGeometry(o.r2??r,r,h,o.n||24);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*r*6.283,u.getY(i)*h);const m=mesh(g,material,x,y+h/2,z);this.group.add(m);m.updateMatrix();if(o.collide!==false)this._col(new THREE.CylinderGeometry(o.r2??r,r,h,12),m.matrix);return m}
 /** Any Object3D (props, trees, signs). o.collide: false (default) | 'box' (its bounding box) | 'mesh' (exact, only for simple shapes). */
 add(obj,x=0,y=0,z=0,o={}){obj.position.set(x,y,z);obj.rotation.y=o.ry||0;if(o.s)obj.scale.setScalar(o.s);this.group.add(obj);obj.updateMatrixWorld(true);
  if(o.collide==='mesh')obj.traverse(m=>m.isMesh&&this._col(m.geometry,m.matrixWorld));else if(o.collide==='box'){const r=obj.rotation.y;obj.rotation.y=0;obj.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(obj),s=b.getSize(v).clone(),c=b.getCenter(new THREE.Vector3()).sub(obj.position);obj.rotation.y=r;obj.updateMatrixWorld(true);const M=new THREE.Matrix4().makeRotationY(r);M.setPosition(obj.position);this._col(new THREE.BoxGeometry(s.x,s.y,s.z).translate(c.x,c.y,c.z),M)}return obj}
 /** Invisible solid box (y = bottom): map edges, railings. 20 m tall or high = a map border: it stops bodies, but shots fly through and nobody can wall-run on thin air. */
 block(x,y,z,w,h,d,ry=0,ghost=h>=20||y>=20){if(ghost&&y<20)h+=60;                            // a jetpack with spring legs reaches 43 m: nobody flies over the edge
  const M=new THREE.Matrix4().makeRotationY(ry);M.setPosition(x,y+h/2,z);this._col(new THREE.BoxGeometry(w,h,d),M,ghost)}
 /** Many copies of one prop, one draw call per part. list: [[x,y,z,ry,scale],…]. Not solid: add L.block or L.cyl for trunks. */
 scatter(proto,list){const b=bake(proto.isGroup?proto:new THREE.Group().add(proto)),M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);for(const m of b.children){const I=new THREE.InstancedMesh(m.geometry,m.material,list.length);list.forEach((p,i)=>{q.setFromAxisAngle(up,p[3]||0);const s=p[4]??1;I.setMatrixAt(i,M.compose(new THREE.Vector3(p[0],p[1],p[2]),q,new THREE.Vector3(s,s,s)))});I.castShadow=m.castShadow;I.receiveShadow=true;I.computeBoundingSphere();this.dynamic.add(I)}}
 /** Moving or animated object: not baked. fn(t,dt) runs every frame. */
 live(obj,fn){this.dynamic.add(obj);if(fn)this.tick.push(fn);return obj}
 spawn(x,y,z,yaw=0){this.spawns.push({x,y,z,yaw})}
 /** Jump pad: launches to height h metres; optional push [dx,dz] in m/s. */
 pad(x,y,z,h=6,push=[0,0]){this.pads.push({x,y,z,h,push})}
 /** Mystery box spot (Rounds only) */
 shrine(x,y,z,yaw=0){this.shrines.push({x,y,z,yaw})}
 health(x,y,z){this.healths.push({x,y,z})}
 /** Point light, no shadow. Use at most 6 per map. */
 light(x,y,z,color,i=20,dist=12){const l=new THREE.PointLight(color,i,dist,1.8);l.position.set(x,y,z);this.dynamic.add(l);return l}
 finish(){const g=bake(this.group);const out=new THREE.Group();out.add(g,this.dynamic);this.root=out;this.collision=mergeGeometries(this.solid,false);const S=this.collision.userData.ghost=new Uint8Array(this.tris);for(const [a,n] of this.ghosts)S.fill(1,a,a+n);this.solid.length=0;return this}}
