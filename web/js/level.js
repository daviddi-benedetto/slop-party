// Level builder: maps call it to place geometry, collision, spawns and gameplay spots. Units are metres, y is up.
// finish() turns the thousands of parts into few, small draw calls: see "The packer" below.
import {THREE,rbox,mesh,bake,weld,C} from './kit.js';
import {surface,plainSurface} from './surfaces.js';
import {mergeGeometries} from './../vendor/addons/BufferGeometryUtils.js';
const v=new THREE.Vector3();
/* ---------- boxes: one soft bevel, 44 triangles instead of 300. The light runs round the edge just the same ---------- */
const CH=(()=>{const V=[],I=[],e=(a,s)=>{const n=[0,0,0];n[a]=s;return n},put=(s,n,m)=>V.push({s,n,m})-1,at={};
 const tri=(a,b,c)=>{const P=i=>V[i].s.map((q,k)=>q*2+V[i].n[k]),[A,B,D]=[P(a),P(b),P(c)],u=B.map((x,i)=>x-A[i]),w=D.map((x,i)=>x-A[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],o=[0,1,2].reduce((t,k)=>t+n[k]*(V[a].n[k]+V[b].n[k]+V[c].n[k]),0);o>0?I.push(a,b,c):I.push(a,c,b)},quad=(a,b,c,d)=>{tri(a,b,c);tri(b,d,c)};
 for(let a=0;a<3;a++)for(const s of[-1,1]){const q=[];for(const x of[-1,1])for(const y of[-1,1]){const p=[0,0,0];p[a]=s;p[(a+1)%3]=x;p[(a+2)%3]=y;q.push(at[a+':'+p]=put(p,e(a,s),a))}quad(...q)}
 for(const[a,b]of[[0,1],[0,2],[1,2]])for(const s of[-1,1])for(const t of[-1,1]){const c=3-a-b,q=[];for(const z of[-1,1]){const p=[0,0,0];p[a]=s;p[b]=t;p[c]=z;q.push(at[a+':'+p],at[a+'>'+b+':'+p]=put(p,e(b,t),a))}quad(...q)}
 for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1]){const p=[x,y,z];tri(at['0:'+p],at['0>1:'+p],at['0>2:'+p])}
 return{V,I:new Uint16Array(I)}})();
/** Box with softly bevelled edges. metres: uvs in metres (level surfaces), else 0..1 per side. */
export function chamfer(w,h,d,r=.02,metres=false){r=Math.min(r,w/2.01,h/2.01,d/2.01);const n=CH.V.length,P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),x=w/2-r,y=h/2-r,z=d/2-r;
 for(let i=0;i<n;i++){const{s,n:q,m}=CH.V[i],a=P[i*3]=s[0]*x+q[0]*r,b=P[i*3+1]=s[1]*y+q[1]*r,c=P[i*3+2]=s[2]*z+q[2]*r;N[i*3]=q[0];N[i*3+1]=q[1];N[i*3+2]=q[2];
  if(metres){U[i*2]=m===0?c:a;U[i*2+1]=m===1?c:b+h/2}else{U[i*2]=m===0?.5-s[0]*c/d:m===1?.5+a/w:.5+s[2]*a/w;U[i*2+1]=m===1?.5-c/d:.5+b/h}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(CH.I,1));return g}
/** Box with UVs in metres so surfaces tile at the same size on every wall. r = bevel radius. */
export function uvBox(w,h,d,r=.04){if(r&&r<=.13)return chamfer(w,h,d,r,true);const g=r?rbox(w,h,d,r,2):new THREE.BoxGeometry(w,h,d);const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i)+h/2,z=p.getZ(i);if(ay>=ax&&ay>=az){u[i*2]=x;u[i*2+1]=z}else if(ax>=az){u[i*2]=z;u[i*2+1]=y}else{u[i*2]=x;u[i*2+1]=y}}
 g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g}
/* ---------- The packer ----------
 1. One paint for all: plain colours, roughness, metal and glow move from the material into the corners, so hundreds of colours need two materials; all tints of one surface share one.
 2. Faces pressed against or buried in a solid box are thrown away: nobody can ever see them.
 3. What is left is cut into neighbourhoods, so what is behind you is not drawn. Far scenery is simplified and throws no shadow. */
const paints={};
function paint(clear){const k=clear?'clear':'plain';if(paints[k])return paints[k];const m=clear?new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.25}):new THREE.MeshStandardMaterial();m.vertexColors=true;m.name='paint_'+k;
 m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 aFx;varying vec4 vFx;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFx=aFx;');
  s.fragmentShader='varying vec4 vFx;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vFx.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vFx.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vFx.z*8.;').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>'+(clear?'\nmaterial.clearcoat*=vFx.w;':''))};
 m.customProgramCacheKey=()=>'paint'+k;return paints[k]=m}
const fams=new Map();
/** Which shared material can wear this one's looks? {m, tint: colour goes into the corners, fx: [rough,metal,glow/8,clear]} */
function family(m){let f=fams.get(m);if(f)return f;f={m,tint:null,fx:null};const s=m.userData.surf;
 if(s&&!m.vertexColors&&!m.transparent&&m.side===0){f={m:plainSurface(s.name,s.o),tint:m.color,fx:null}}
 else if(m.isMeshStandardMaterial&&m.userData.kit&&!m.transparent&&!m.flatShading&&m.side===0){const g=m.emissive.getHex()?m.emissiveIntensity:0;
  if(!g||(m.emissive.equals(m.color)&&g<8))f={m:paint(m.clearcoat>0),tint:m.color,fx:[m.roughness,m.metalness,g/8,m.clearcoat||0]}}
 if(m.same)f={m:m.same,tint:m.color,fx:null};
 fams.set(m,f);return f}
const shapes=new WeakMap();
/** Any geometry as plain indexed arrays, worked out once. */
function shape(g){let s=shapes.get(g);if(s)return s;if(!g.attributes.normal)g.computeVertexNormals();let q=g;if(!g.index){q=new THREE.BufferGeometry();for(const k of['position','normal','uv','color'])if(g.attributes[k])q.setAttribute(k,g.attributes[k]);q=weld(q)}
 const A=q.attributes,n=A.position.count;let I=q.index?.array;if(!I){I=new Uint32Array(n);for(let i=0;i<n;i++)I[i]=i}
 const nz=A.normal.itemSize;let N=A.normal.array;if(nz!==3||A.normal.normalized){const f=A.normal;N=new Float32Array(n*3);for(let i=0;i<n;i++){N[i*3]=f.getX(i);N[i*3+1]=f.getY(i);N[i*3+2]=f.getZ(i)}}      // an already baked piece carries packed normals
 s={P:A.position.array,N,U:A.uv?.array,K:A.color?.array,kz:A.color?.itemSize,n,I};shapes.set(g,s);return s}
const m3=new THREE.Matrix3(),bx=new THREE.Box3();
/** All meshes under root as pieces in root's space. Lamps, points and things marked keep are handed back in keep. */
function pieces(root,out=[],keep=[]){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert();const walk=o=>{if(o.userData.keep||o.isInstancedMesh||o.isLight||o.isPoints||o.isSprite){keep.push(o);return}if(!o.visible)return;
  if(o.isMesh&&!Array.isArray(o.material))out.push({g:o.geometry,M:inv.clone().multiply(o.matrixWorld),m:o.material,cast:o.castShadow,box:o.userData.box});o.children.forEach(walk)};root.children.forEach(walk);return out}
/** Move a piece into place: fills W (corners), Q (normals), I (triangles that survive). hide(ax..cz)->true drops a triangle. cell>0: melt corners closer than that together (far scenery). */
function place(p,hide,cell){const s=shape(p.g),{P,N,n}=s,e=p.M.elements,W=new Float32Array(n*3),Q=new Float32Array(n*3);m3.getNormalMatrix(p.M);const k=m3.elements;let I=s.I;
 for(let i=0;i<n*3;i+=3){const x=P[i],y=P[i+1],z=P[i+2],a=N[i],b=N[i+1],c=N[i+2];W[i]=e[0]*x+e[4]*y+e[8]*z+e[12];W[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];W[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
  const u=k[0]*a+k[3]*b+k[6]*c,v=k[1]*a+k[4]*b+k[7]*c,w=k[2]*a+k[5]*b+k[8]*c,L=Math.sqrt(u*u+v*v+w*w),l=1/L;if(!(L>1e-6)){Q[i+1]=1;continue}Q[i]=u*l;Q[i+1]=v*l;Q[i+2]=w*l}
 if(p.M.determinant()<0){I=I.slice();for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}}
 if(cell){const cs=new Map(),to=new Int32Array(n),at=new Map(),q=x=>Math.round(x/cell);
  for(let i=0;i<n;i++){const j=i*3,c=q(W[j])+','+q(W[j+1])+','+q(W[j+2]);let a=at.get(c);if(!a)at.set(c,a=[0,0,0,0]);a[0]+=W[j];a[1]+=W[j+1];a[2]+=W[j+2];a[3]++;const X=Math.abs(Q[j]),Y=Math.abs(Q[j+1]),Z=Math.abs(Q[j+2]),f=Y>=X&&Y>=Z?(Q[j+1]>0?0:1):X>=Z?(Q[j]>0?2:3):Q[j+2]>0?4:5,d=c+'/'+f;let t=cs.get(d);if(t===undefined)cs.set(d,t=[i,a]);to[i]=t[0];}
  for(const[i,a]of cs.values()){W[i*3]=a[0]/a[3];W[i*3+1]=a[1]/a[3];W[i*3+2]=a[2]/a[3]}
  const J=[],id=i=>W[i*3]*7.1+W[i*3+1]*131.7+W[i*3+2]*1773.3;for(let i=0;i<I.length;i+=3){const a=to[I[i]],b=to[I[i+1]],c=to[I[i+2]],A=id(a),B=id(b),D=id(c);if(A!==B&&B!==D&&A!==D)J.push(a,b,c)}I=J}
 if(hide){const J=[];for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;if(!hide(W[a],W[a+1],W[a+2],W[b],W[b+1],W[b+2],W[c],W[c+1],W[c+2]))J.push(I[i],I[i+1],I[i+2])}I=J}
 return{W,Q,I,s}}
/** Pieces of one family -> one geometry. userData.src = [[first triangle, material it wore],…] for whoever wants to know what was hit. */
function weldAll(list,F){let nv=0,ni=0;list.sort((a,b)=>a.m.id-b.m.id);for(const p of list){const r=p.r,map=r.map=new Int32Array(r.s.n).fill(-1);let m=0;for(let i=0;i<r.I.length;i++){const k=r.I[i];if(map[k]<0)map[k]=m++}r.m=m;nv+=m;ni+=r.I.length}
 const f0=F.fx,tint=!!F.tint,vc=!tint&&list.some(p=>p.r.s.K),tex=!f0,P=new Float32Array(nv*3),N=new Int16Array(nv*4),U=tex?new Float32Array(nv*2):null,K=tint||vc?new Uint16Array(nv*4):null,X=f0?new Uint8Array(nv*4):null,I=nv<65535?new Uint16Array(ni):new Uint32Array(ni),src=[];let v0=0,i0=0,last=null;
 for(const p of list){const{W,Q,I:J,s,map,m}=p.r,f=family(p.m),c=f.tint;if(p.m!==last)src.push([i0/3,last=p.m]);
  for(let k=0;k<s.n;k++){const t=map[k];if(t<0)continue;const o=v0+t;P[o*3]=W[k*3];P[o*3+1]=W[k*3+1];P[o*3+2]=W[k*3+2];N[o*4]=Q[k*3]*32767;N[o*4+1]=Q[k*3+1]*32767;N[o*4+2]=Q[k*3+2]*32767;if(U&&s.U){U[o*2]=s.U[k*2];U[o*2+1]=s.U[k*2+1]}
   if(K){if(c){K[o*4]=c.r*65535;K[o*4+1]=c.g*65535;K[o*4+2]=c.b*65535}else if(s.K){const z=s.kz;K[o*4]=Math.min(1,s.K[k*z])*65535;K[o*4+1]=Math.min(1,s.K[k*z+1])*65535;K[o*4+2]=Math.min(1,s.K[k*z+2])*65535}else K[o*4]=K[o*4+1]=K[o*4+2]=65535;K[o*4+3]=65535}
   if(X){const x=f.fx;X[o*4]=x[0]*255;X[o*4+1]=x[1]*255;X[o*4+2]=x[2]*255;X[o*4+3]=x[3]*255}}
  for(let k=0;k<J.length;k++)I[i0+k]=v0+map[J[k]];v0+=m;i0+=J.length}
 const g=new THREE.BufferGeometry(),A=(n,a,z,q)=>g.setAttribute(n,new THREE.BufferAttribute(a,z,q));A('position',P,3);A('normal',N,4,true);if(U)A('uv',U,2);if(K)A('color',K,4,true);if(X)A('aFx',X,4,true);g.setIndex(new THREE.BufferAttribute(I,1));g.userData.src=src;return g}
/** The material a triangle of a packed mesh wore before packing. */
export function wore(m,tri){const s=m.geometry.userData.src;if(!s)return m.material;let a=0,b=s.length-1;while(a<b){const k=a+b+1>>1;s[k][0]<=tri?a=k:b=k-1}return s[a][1]}
const byFamily=(list,key)=>{const R=new Map();for(const p of list){const F=family(p.m),k=F.m.uuid+(key?key(p):'');let r=R.get(k);if(!r)R.set(k,r={F,list:[]});r.list.push(p)}return[...R.values()]};
const solidMesh=(r,cast)=>{const m=new THREE.Mesh(weldAll(r.list,r.F),r.F.m);m.castShadow=cast;m.receiveShadow=true;return m};
/** Small or moving things: like kit's bake, with the shared paint. */
export function fuse(root,o={}){const keep=[],L=pieces(root,[],keep),out=new THREE.Group(),inv=root.matrixWorld.clone().invert();for(const p of L)p.r=place(p,null,o.cell);
 for(const r of byFamily(L.filter(p=>p.r.I.length)))out.add(solidMesh(r,r.list.some(p=>p.cast)));for(const k of keep){const w=k.matrixWorld.clone();out.add(k);inv.clone().multiply(w).decompose(k.position,k.quaternion,k.scale)}out.userData={...root.userData};out.name=root.name;return out}
/** Halve a list along its longer side until each part is small or lies within one neighbourhood; a part that reaches over half the map must be smaller still, or you would draw what is behind you. at(p)->[x,z], cost(p)->triangles */
function regions(list,at,cost,max=5000,room=13,wide=1e9){const out=[],cut=l=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,t=0;for(const p of l){const[x,z]=at(p);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);t+=cost(p)}
  const w=Math.max(x1-x0,z1-z0);if(l.length<2||w<room||t<(w>wide?max*THIN:max)){out.push(l);return}const k=x1-x0>=z1-z0?0:1;l.sort((a,b)=>at(a)[k]-at(b)[k]);let h=0,i=0;while(i<l.length-1&&h<t/2)h+=cost(l[i++]);cut(l.slice(0,Math.max(1,i)));cut(l.slice(Math.max(1,i)))};cut(list);return out}
const THIN=.5,WIDE=24,PLAIN=25;                                // see regions(); metres from which copies wear their simple shape
/** Two shapes of the same thing: full near you, plain further away. three.js asks before every view it draws (isLOD), so six people each get their own answer; maps drawn from above (shadow, height) always get the full one. */
class Fade extends THREE.Object3D{constructor(full,plain,ball){super();this.isLOD=this.autoUpdate=true;this.full=full;this.plain=plain;this.ball=ball;plain.visible=false;this.add(full,plain)}
 update(c){const e=c.matrixWorld.elements,b=this.ball,o=b.center,far=c.isPerspectiveCamera===true&&Math.hypot(e[12]-o.x,e[13]-o.y,e[14]-o.z)-b.radius>PLAIN;this.full.visible=!far;this.plain.visible=far}}
export class Level{
 constructor(){this.group=new THREE.Group();this.solid=[];this.ghosts=[];this.tris=0;this.spawns=[];this.pads=[];this.shrines=[];this.healths=[];this.killY=-12;this.sky={};this.tick=[];this.dynamic=new THREE.Group();this.surface=surface;this.many=[]}
 _col(g,m,ghost){g=g.index?g.toNonIndexed():g.clone();if(ghost)this.ghosts.push([this.tris,g.attributes.position.count/3]);this.tris+=g.attributes.position.count/3;for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k);g.applyMatrix4(m);this.solid.push(g)}
 /** Solid box. y is its BOTTOM. o:{ry,rx,rz,collide=true,r (bevel),shadow} */
 box(x,y,z,w,h,d,material,o={}){const m=mesh(uvBox(w,h,d,o.r??.05),material,x,y+h/2,z,o.rx||0,o.ry||0,o.rz||0);m.userData.box=[w,h,d,o.r??.05];if(o.shadow===false)m.castShadow=false;this.group.add(m);m.updateMatrix();if(o.collide!==false)this._col(new THREE.BoxGeometry(w,h,d),m.matrix);return m}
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
 /** Many copies of one prop. list: [[x,y,z,ry,scale],…]. Not solid: add L.block or L.cyl for trunks. o.move: the copies are animated later, so they are made now and stay one piece. */
 scatter(proto,list,o={}){if(!list.length)return;const b=proto.isGroup?proto:new THREE.Group().add(proto);if(o.move){const f=fuse(b),t=f.children.reduce((s,m)=>s+m.geometry.index.count/3,0);for(const r of regions([...list],p=>[p[0],p[2]],()=>t,2500,30))this._copies(f,r,true)}else this.many.push([b,list])}
 _copies(b,list,cast,to=this.dynamic){const M=new THREE.Matrix4();for(const m of b.children){const I=new THREE.InstancedMesh(m.geometry,m.material,list.length);list.forEach((p,i)=>I.setMatrixAt(i,spot(p,M)));I.castShadow=cast&&m.castShadow;I.receiveShadow=true;I.computeBoundingSphere();to.add(I)}}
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
 finish(){const t0=performance.now(),A=new THREE.Box3();for(const p of[...this.spawns,...this.pads,...this.shrines,...this.healths])A.expandByPoint(v.set(p.x,p.y,p.z));if(A.isEmpty())A.set(v.set(-20,0,-20),new THREE.Vector3(20,6,20));
  const off=(x0,x1,z0,z1)=>Math.hypot(Math.max(A.min.x-x1,x0-A.max.x,0),Math.max(A.min.z-z1,z0-A.max.z,0)),L=pieces(this.group),keep=[],stat=new THREE.Group();
  // solid boxes that can hide a face, sorted into 3 m squares
  const grid=new Map(),O=[];for(const p of L){const b=p.box,e=p.M.elements;if(!b||p.m.transparent||p.m.side!==0||Math.abs(e[5]-1)>1e-4)continue;const s=Math.abs(e[0])>.9999?0:Math.abs(e[2])>.9999?1:-1;if(s<0)continue;const q=.0015,w=(s?b[2]:b[0])/2-q,h=b[1]/2-q,d=(s?b[0]:b[2])/2-q;if(Math.min(w,h,d)<.03)continue;
   const o=[e[12]-w,e[12]+w,e[13]-h,e[13]+h,e[14]-d,e[14]+d];for(let x=Math.floor(o[0]/3);x<=Math.floor(o[1]/3);x++)for(let z=Math.floor(o[4]/3);z<=Math.floor(o[5]/3);z++){const k=x*4096+z;let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(o)}}
  const G=.012,hide=(ax,ay,az,bx,by,bz,cx,cy,cz)=>{const g=grid.get(Math.floor((ax+bx+cx)/9)*4096+Math.floor((az+bz+cz)/9));if(!g)return false;const ux=bx-ax,uy=by-ay,uz=bz-az,wx=cx-ax,wy=cy-ay,wz=cz-az;let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=G/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;
   const x0=Math.min(ax,bx,cx)+nx,x1=Math.max(ax,bx,cx)+nx,y0=Math.min(ay,by,cy)+ny,y1=Math.max(ay,by,cy)+ny,z0=Math.min(az,bz,cz)+nz,z1=Math.max(az,bz,cz)+nz;for(const o of g)if(x0>=o[0]&&x1<=o[1]&&y0>=o[2]&&y1<=o[3]&&z0>=o[4]&&z1<=o[5])return true;return false};
  // copies: near and far apart; few small ones simply join the big lumps
  for(const[b,list]of this.many){const P=pieces(b),n=P.reduce((t,p)=>t+shape(p.g).I.length/3,0),near=[],mid=[],far=[];for(const p of list){const d=off(p[0],p[0],p[2],p[2]);(d<14?near:d<40?mid:far).push(p)}
   if(n*list.length<6500){const M=new THREE.Matrix4();for(const q of list){spot(q,M);for(const p of P)L.push({...p,M:M.clone().multiply(p.M),box:null})}continue}
   [near,mid,far].forEach((l,i)=>{if(!l.length)return;const f=fuse(b,{cell:[0,.1,.26][i]}),t=f.children.reduce((s,m)=>s+m.geometry.index.count/3,0);if(i){for(const r of regions(l,p=>[p[0],p[2]],()=>t,3200,40))this._copies(f,r,false);return}
    const g=t>60?fuse(b,{cell:.1}):null,t2=g?g.children.reduce((s,m)=>s+m.geometry.index.count/3,0):t;
    for(const r of regions(l,p=>[p[0],p[2]],()=>t,7000,14,WIDE)){if(t2>t*.7||(t-t2)*r.length<700){this._copies(f,r,true);continue}
     const a=new THREE.Group(),c=new THREE.Group();this._copies(f,r,true,a);this._copies(g,r,false,c);const S=new THREE.Sphere();for(const m of a.children)S.radius<0?S.copy(m.boundingSphere):S.union(m.boundingSphere);stat.add(new Fade(a,c,S))}})}
  const near=[],far=[];for(const p of L){const g=p.g;if(!g.boundingBox)g.computeBoundingBox();bx.copy(g.boundingBox).applyMatrix4(p.M);const d=off(bx.min.x,bx.max.x,bx.min.z,bx.max.z),big=Math.max(bx.max.x-bx.min.x,bx.max.z-bx.min.z)>70;p.x=(bx.min.x+bx.max.x)/2;p.z=(bx.min.z+bx.max.z)/2;
   const away=d>14||(big&&!p.cast);p.r=place(p,away?null:hide,d>14&&!p.m.map?Math.min(.5,.0055*d):0);if(p.r.I.length)(away?far:near).push(p)}
  for(const[set,cast,room]of[[near,true,13],[far,false,60]])for(const r of byFamily(set,p=>family(p.m).tint||!cast?'':p.cast))for(const l of regions(r.list,p=>[p.x,p.z],p=>p.r.I.length/3,cast?4500:3500,room,cast?WIDE:1e9))stat.add(solidMesh({F:r.F,list:l},cast&&l.some(p=>p.cast)));
  this.many.length=0;const out=new THREE.Group();out.add(stat,this.dynamic);this.root=out;this.collision=mergeGeometries(this.solid,false);const S=this.collision.userData.ghost=new Uint8Array(this.tris);for(const [a,n] of this.ghosts)S.fill(1,a,a+n);this.solid.length=0;this.packMs=performance.now()-t0;return this}}
const _q=new THREE.Quaternion(),_s=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
function spot(p,M){_q.setFromAxisAngle(UP,p[3]||0);const s=p[4]??1;return M.compose(v.set(p[0],p[1],p[2]),_q,_s.set(s,s,s))}
