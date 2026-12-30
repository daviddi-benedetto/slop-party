// Photographs the slime without a browser: node --import ./node.mjs shoot.mjs photo.raw size [gun pitch | nogun] [gun yaw] [turn]. Writes RGBA bytes. Own light: a warm sun with soft shadow, a sky, two studio lamps to mirror in shiny things.
import fs from 'fs';import * as THREE from 'three';import {build,sdf} from './slime3d.js';
const [out,S_,gp,gy,turn]=process.argv.slice(2),N=+S_||1024,V=(x,y,z)=>new THREE.Vector3(x,y,z),root=build({gun:gp!=='nogun'});if(gp&&gp!=='nogun')root.userData.gun.rotation.set(+gp,+gy,0);root.rotation.y=+(turn||-.12);root.updateMatrixWorld(true);
const T=[],P=[],Nn=[],Q=[],Th=[];   // triangles, points, normals, local points, thinness
const v=V(),n=V();root.traverse(o=>{if(!o.isMesh)return;const list=o.isInstancedMesh?[...Array(o.count)].map((_,i)=>{const m=new THREE.Matrix4();o.getMatrixAt(i,m);return m.premultiply(o.matrixWorld)}):[o.matrixWorld],m=o.material;if(m.transparent&&m.opacity<.5)return;
 const c=m.color,e=m.emissive&&m.emissiveIntensity?m.emissive.clone().multiplyScalar(m.emissiveIntensity):null,M={k:o.userData.k||(m.isMeshBasicMaterial?'lamp':m.map?'dial':''),c:m.map?[.85,.75,.55]:[c.r,c.g,c.b],metal:m.metalness||0,rough:m.roughness??1,coat:m.clearcoat||0,e:e&&(e.r+e.g+e.b)>0?[e.r,e.g,e.b]:null};
 for(const W of list){const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,t=g.attributes.thin,nm=new THREE.Matrix3().getNormalMatrix(W),b=P.length/3,I=g.index?.array;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);Q.push(v.x,v.y,v.z);v.applyMatrix4(W);P.push(v.x,v.y,v.z);n.fromBufferAttribute(q,i).applyMatrix3(nm).normalize();Nn.push(n.x,n.y,n.z);Th.push(t?t.getX(i):0)}
  const L=I?I.length:p.count;for(let i=0;i<L;i+=3)T.push(b+(I?I[i]:i),b+(I?I[i+1]:i+1),b+(I?I[i+2]:i+2),M)}});
// camera: like photo() in slime3d.js, then cropped to what is there
const cam=new THREE.PerspectiveCamera(16,1,.1,40),d=9;cam.position.set(0,.9+d*.16,d);cam.lookAt(0,.86,0);cam.updateMatrixWorld();const cnt=P.length/3,X=new Float32Array(cnt),Y=new Float32Array(cnt),Z=new Float32Array(cnt);
let x0=9,x1=-9,y0=9,y1=-9;for(let i=0;i<cnt;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(cam.matrixWorldInverse);const w=-v.z;X[i]=v.x/w;Y[i]=-v.y/w;Z[i]=1/w;x0=Math.min(x0,X[i]);x1=Math.max(x1,X[i]);y0=Math.min(y0,Y[i]);y1=Math.max(y1,Y[i])}
const k=N*.97/Math.max(x1-x0,y1-y0),ox=N/2-(x0+x1)/2*k,oy=N/2-(y0+y1)/2*k;for(let i=0;i<cnt;i++){X[i]=X[i]*k+ox;Y[i]=Y[i]*k+oy}
function fill(W,X,Y,Z,near,cb){for(let t=0;t<T.length;t+=4){const a=T[t],b=T[t+1],c=T[t+2],ax=X[a],ay=Y[a],bx=X[b],by=Y[b],cx=X[c],cy=Y[c],A=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(!A)continue;
  const X0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),X1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5)),Y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),Y1=Math.min(W-1,Math.floor(Math.max(ay,by,cy)-.5));
  for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const px=x+.5,py=y+.5,u=((bx-px)*(cy-py)-(by-py)*(cx-px))/A,w=((cx-px)*(ay-py)-(cy-py)*(ax-px))/A,q=1-u-w;if(u<0||w<0||q<0)continue;const z=u*Z[a]+w*Z[b]+q*Z[c],i=y*W+x;if(z>near[i]){near[i]=z;cb&&cb(i,t,u,w,q)}}}}
const zb=new Float32Array(N*N),id=new Int32Array(N*N).fill(-1),BA=new Float32Array(N*N*2);fill(N,X,Y,Z,zb,(i,t,u,w)=>{id[i]=t;BA[i*2]=u;BA[i*2+1]=w});
// sun and its shadow map
const sun=V(2.3,4.4,3.9).normalize(),sr=V(0,1,0).cross(sun).normalize(),su=sun.clone().cross(sr),SW=1400,sk=SW/3.4,SX=new Float32Array(cnt),SY=new Float32Array(cnt),SZ=new Float32Array(cnt);for(let i=0;i<cnt;i++){v.set(P[i*3],P[i*3+1]-.75,P[i*3+2]);SX[i]=v.dot(sr)*sk+SW/2;SY[i]=v.dot(su)*sk+SW/2;SZ[i]=v.dot(sun)+9}
const sm=new Float32Array(SW*SW);fill(SW,SX,SY,SZ,sm);const DISC=[...Array(20)].map((_,i)=>{const r=Math.sqrt((i+.5)/20)*13,a=i*2.4;return[r*Math.cos(a),r*Math.sin(a)]});
const shade=(p,n)=>{const b=.02,x=p.x+n.x*b,y=p.y+n.y*b-.75,z=p.z+n.z*b,X=(x*sr.x+y*sr.y+z*sr.z)*sk+SW/2,Y=(x*su.x+y*su.y+z*su.z)*sk+SW/2,Z=x*sun.x+y*sun.y+z*sun.z+9.012;let s=0;for(const[a,c]of DISC){const i=(Y+c|0)*SW+(X+a|0);s+=!(sm[i]>Z)}return s/20};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t);
const box=(r,cx,cy,w,h,s)=>{const a=Math.atan2(r.x,r.z),e=Math.asin(Math.max(-1,Math.min(1,r.y)));return ss(w+s,w,Math.abs(a-cx))*ss(h+s,h,Math.abs(e-cy))};
/** What a mirror would see: sky above, pale ground below, a big window up on the right and a strip on the left. */
const env=(r,q)=>{const t=ss(-.35-q*.4,.5+q*.4,r.y),b=mix([.42,.46,.44],[.55,.78,1],t),l=box(r,.75,.72,.3,.24,.04+q*.9)*5*(1-q*.72)+box(r,-1.5,.5,.12,.5,.05+q*.8)*2.4*(1-q*.7);return b.map(x=>x*.62+l)};
const mou=(x,y)=>{const a=Math.hypot(x+.02,(y-.475)*1.02)-.25,b=y-.462+.12*x*x,k=.05,h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};
const px=Buffer.alloc(N*N*4),p=V(),L=V(),e=V(),r=V(),inv=root.matrixWorld.clone().invert(),o3=V(),sr8=x=>{x=x<=0?0:x;x=x>.7?.7+.3*(1-Math.exp(-(x-.7)/.3)):x;return Math.min(255,Math.round(255*(x<.0031308?x*12.92:1.055*x**(1/2.4)-.055)))};
for(let i=0;i<N*N;i++){const t=id[i];if(t<0)continue;const a=T[t],b=T[t+1],c=T[t+2],m=T[t+3];let u=BA[i*2]*Z[a],w=BA[i*2+1]*Z[b],q=(1-BA[i*2]-BA[i*2+1])*Z[c],s=u+w+q;u/=s;w/=s;q/=s;const g=(A,o,j)=>A[a*o+j]*u+A[b*o+j]*w+A[c*o+j]*q;
 p.set(g(P,3,0),g(P,3,1),g(P,3,2));n.set(g(Nn,3,0),g(Nn,3,1),g(Nn,3,2)).normalize();e.copy(cam.position).sub(p).normalize();let nv=n.dot(e);if(nv<0){n.negate();nv=-nv}
 let col=m.c,rough=m.rough,coat=m.coat,metal=m.metal,em=m.e,sss=0,jel=0;const lx=g(Q,3,0),ly=g(Q,3,1),lz=g(Q,3,2),th=g(Th,1,0);
 if(m.k==='skin'){const up=ss(0,1.15,ly);col=mix([.012,.20,.02],[.10,.55,.025],ss(-.08,.5,up+th*.35));col=mix(col,[.30,.80,.05],Math.min(1,th*.5+up*.28));const mo=lz>.1?1-ss(-.012,0,mou(lx,ly)):0;col=mix(col,[.012,.018,.07],mo);jel=1-mo;coat=1;rough=.35}
 else if(m.k==='hat'){const f=((ly*3.1-Math.atan2(lz,lx)/6.2832)%1+1)%1;col=mix(m.c=[1,.1,.075],[1,.88,.68],ss(0,.02,f)*ss(.47,.45,f));coat=.7}
 if(m.k==='lamp'){px.writeUInt32LE(0xffffffff,i*4);continue}
 const sh=shade(p,n),nl=n.dot(sun),wrap=jel*.35,dif=Math.max(0,(nl+wrap)/(1+wrap))*(sh+(1-sh)*jel*.22);o3.copy(p).applyMatrix4(inv);L.copy(n);const off=m.k==='skin'?0:.0;
 let ao=1;for(const h of[.07,.16,.3]){const D=sdf(o3.x+n.x*h,o3.y+n.y*h,o3.z+n.z*h);ao-=Math.max(0,h-Math.max(D,0)+off)/h*.2}ao=Math.max(.25,ao);
 const hemi=.5+.5*n.y,amb=[.27+.19*hemi,.32+.25*hemi,.34+.35*hemi].map(x=>x*ao),kd=1-metal;let C=[0,1,2].map(j=>col[j]*kd*(amb[j]+dif*[1.12,1.02,.86][j]));
 if(jel){const back=Math.pow(1-nv,2.2)*.38+th*.10;C=C.map((x,j)=>x+jel*back*[.34,.74,.05][j]*(.5+.5*ao))}
 r.copy(n).multiplyScalar(2*nv).sub(e);const f=Math.pow(1-nv,5),occ=.35+.65*ao;L.copy(sun).add(e).normalize();const nh=Math.max(0,n.dot(L));
 if(metal>.3){const E=env(r,rough*.55);C=C.map((x,j)=>x+metal*(col[j]+(1-col[j])*f)*(E[j]*1.25*occ+Math.pow(nh,60)*sh*2))}
 const g2=coat?.05:rough;const F=(coat?.045+.75*f*coat:.03+.3*f*(1-rough));const E=env(r,g2);C=C.map((x,j)=>x*(1-F*.6)+F*(E[j]*2.1*occ+Math.pow(nh,coat?420:30)*sh*(coat?14:2)));
 if(em)C=C.map((x,j)=>x*.6+em[j]*.8);px[i*4]=sr8(C[0]);px[i*4+1]=sr8(C[1]);px[i*4+2]=sr8(C[2]);px[i*4+3]=255}
fs.writeFileSync(out,px);console.log('triangles',T.length/4,'size',N);
