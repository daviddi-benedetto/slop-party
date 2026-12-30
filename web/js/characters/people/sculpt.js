// Clay tools for the toy people: smooth skins from a formula, paint per corner (so a whole person is only a few meshes) and cloth with real weave.
import {THREE,mesh,ball,rbox as box} from '../../kit.js';
/** Rounded box with only as many corners as its size deserves. */
export const rbox=(w,h,d,r,s)=>box(w,h,d,r,s||(max(w,h,d)<.13?1:2));
export const {sin,cos,abs,min,max,sqrt,PI,hypot,sign,exp,pow}=Math,TAU=PI*2;
export const step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},bell=(d,w)=>exp(-d*d/w/w),mix=(a,b,t)=>a+(b-a)*t;
/** Finishes. All paint is in the geometry, so everything with the same finish melts into one mesh. */
export const FIN={/* skin: matte, no lacquer */skin:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}),clay:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.62,clearcoat:.22,clearcoatRoughness:.55}),matte:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),shiny:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.2,clearcoat:1,clearcoatRoughness:.08}),metal:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.85})};
const A=new THREE.Color(),B=new THREE.Color(),H={};
/** Mix two hex colours. */
export const blend=(a,b,t)=>A.set(a).lerp(B.set(b),t).getHex();
/** Shift a hex colour: hue turn, saturation and lightness as factors. */
export const tone=(c,l=1,s=1,h=0)=>{A.set(c).getHSL(H,THREE.SRGBColorSpace);return A.setHSL((H.h+h+1)%1,min(1,H.s*s),min(1,H.l*l),THREE.SRGBColorSpace).getHex()};
/** Paint a geometry: one hex, or a function (x,y,z,nx,ny,nz)->hex. */
export function paint(g,c){const p=g.attributes.position,n=g.attributes.normal,d=new Float32Array(p.count*3);if(typeof c!=='function')A.set(c);for(let i=0;i<p.count;i++){if(typeof c==='function')A.set(c(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)));d[i*3]=A.r;d[i*3+1]=A.g;d[i*3+2]=A.b}g.setAttribute('color',new THREE.BufferAttribute(d,3));return g}
/** Painted piece: put(group,geometry,finish,colour,x,y,z,rx,ry,rz,scale). */
export const put=(G,g,f,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{const m=mesh(paint(g,c),FIN[f]||f,x,y,z,rx,ry,rz,s);G.add(m);return m};
/** Ellipsoid. */
export const blob=(G,f,c,x,y,z,a,b,d,rx=0,ry=0,rz=0,n=14)=>put(G,ball(1,n),f,c,x,y,z,rx,ry,rz,[a,b,d]);
/** Smooth skin through f(u,v)->[x,y,z], u and v 0..1. wrap: u closes on itself. vs: own list of v values. Faces outward by itself. */
export function sheet(nu,nv,f,{wrap=true,vs,us,inside=false}={}){vs||=[...Array(nv+1)].map((_,i)=>i/nv);us||=[...Array(nu+1)].map((_,i)=>i/nu);nu=us.length-1;nv=vs.length-1;const P=[],U=[],I=[],w=nu+1;let cx=0,cy=0,cz=0;
 for(const v of vs)for(const u of us){const p=f(u,v);P.push(p[0],p[1],p[2]);U.push(u,v);cx+=p[0];cy+=p[1];cz+=p[2]}const N=P.length/3;cx/=N;cy/=N;cz/=N;
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i,b=a+w;I.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const n=g.attributes.normal;let s=0;
 for(let i=0;i<N;i++)s+=n.getX(i)*(P[i*3]-cx)+n.getY(i)*(P[i*3+1]-cy)+n.getZ(i)*(P[i*3+2]-cz);if(s<0!==inside){for(let k=0;k<I.length;k+=3){const t=I[k];I[k]=I[k+1];I[k+1]=t}g.setIndex(I);for(let i=0;i<n.array.length;i++)n.array[i]*=-1}
 const join=ids=>{let x=0,y=0,z=0;for(const i of ids){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i)}const l=hypot(x,y,z)||1;for(const i of ids)n.setXYZ(i,x/l,y/l,z/l)};
 if(wrap)for(let j=0;j<=nv;j++)join([j*w,j*w+nu]);for(const j of[0,nv]){const a=j*w*3,b=(j*w+(nu>>1))*3,c=(j*w+(nu>>2))*3;if(hypot(P[a]-P[b],P[a+1]-P[b+1],P[a+2]-P[b+2])+hypot(P[a]-P[c],P[a+1]-P[c+1],P[a+2]-P[c+2])<1e-4)join([...Array(w)].map((_,i)=>j*w+i))}return g}
/** A fat rope with its own thickness along the way: pts [[x,y,z],…], r = number or f(t). Round ends. */
export function rope(pts,r,n=12,k=7,flat=1){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),F=c.computeFrenetFrames(n),R=t=>typeof r==='function'?r(t):r,q=c.getSpacedPoints(n),vs=[0,.0001,...[...Array(n-1)].map((_,i)=>(i+1)/n),.9999,1];
 const at=(u,v)=>{const x=v*n,i=min(n,Math.round(x)),e=v===0||v===1?0:1,p=q[i],a=u*TAU,rr=R(min(1,max(0,v)))*e,N=F.normals[i],B=F.binormals[i],T=F.tangents[i],o=v===0?-R(0)*.55:v===1?R(1)*.55:0;return[p.x+(N.x*cos(a)+B.x*sin(a)*flat)*rr+T.x*o,p.y+(N.y*cos(a)+B.y*sin(a)*flat)*rr+T.y*o,p.z+(N.z*cos(a)+B.z*sin(a)*flat)*rr+T.z*o]};return sheet(k,0,at,{vs})}
/** Smooth lookup through [[x,y],…] (x rising). */
export function curve(K){const n=K.length,m=K.map((k,i)=>i&&i<n-1?(K[i+1][1]-K[i-1][1])/(K[i+1][0]-K[i-1][0]):0);if(n>1){m[0]=(K[1][1]-K[0][1])/(K[1][0]-K[0][0]);m[n-1]=(K[n-1][1]-K[n-2][1])/(K[n-1][0]-K[n-2][0])}
 return x=>{if(x<=K[0][0])return K[0][1];if(x>=K[n-1][0])return K[n-1][1];let i=0;while(x>K[i+1][0])i++;const h=K[i+1][0]-K[i][0],t=(x-K[i][0])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*K[i][1]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*K[i+1][1]+(t3-t2)*h*m[i+1]}}
export const spin=(pts,n=28)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n);

// ---- cloth ---------------------------------------------------------------------------------------------------------------
const cloths=new Map(),N=256,base={};
/** Height pictures of the weaves, 256 px, seamless. */
function weave(kind){if(base[kind])return base[kind];const h=new Float32Array(N*N),W=TAU/N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=.5;
  if(kind==='knit'){const cw=N/8,ch=N/10,u=x%cw/cw,s=u<.5?1:-1,k=((y+abs(u-.5)*ch*1.6)%ch)/ch,e=abs(abs(u-.5)-.25)*4;v=sqrt(max(0,1-pow(k*2-1,2)*.9))*sqrt(max(0,1-e*e*.85))}
  else if(kind==='rib'){v=.5+.5*sin(x*W*16);v=sqrt(v)}
  else if(kind==='twill'){v=.5+.32*sin((x+y)*W*32)+.18*sin(x*W*64)*sin(y*W*64)}
  else if(kind==='fleece'){v=.5;for(let i=1;i<7;i++)v+=.09*sin(x*W*(i*5+3)+3*sin(y*W*(i+2)+i))*cos(y*W*(i*4+5)+2*sin(x*W*(i+1)))}
  else v=.5+.25*sin(x*W*42)*(((y*42/N|0)&1)?1:-1)+.25*sin(y*W*42)*(((x*42/N|0)&1)?-1:1)*.6;h[y*N+x]=v}return base[kind]=h}
/** Cloth material: kind = weave, c = dye, o:{c2, pattern(g,N) paints on the cloth, rep:[x,y], depth, shine, sheen}. Shared between everybody who wears the same. */
export function cloth(kind,c,o={}){const key=[kind,c,o.key||'',o.rep||'',o.shine||''].join();let m=cloths.get(key);if(m)return m;const h=weave(kind),cv=document.createElement('canvas'),cn=document.createElement('canvas');cv.width=cv.height=cn.width=cn.height=N;const g=cv.getContext('2d',{willReadFrequently:true}),n=cn.getContext('2d');
 g.fillStyle='#'+c.toString(16).padStart(6,'0');g.fillRect(0,0,N,N);o.pattern?.(g,N);const d=g.getImageData(0,0,N,N),q=n.createImageData(N,N),D=o.depth??(kind==='knit'?2.6:1.1),W=TAU/N;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,k=i*4,a=(h[y*N+(x+N-1)%N]-h[y*N+(x+1)%N])*D,b=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*D,l=hypot(a,b,1);q.data[k]=127.5+127.5*a/l;q.data[k+1]=127.5+127.5*b/l;q.data[k+2]=127.5+127.5/l;q.data[k+3]=255;
  // shadows between the threads deepen the hue instead of going black
  const s=(kind==='knit'?.62:.8)+(kind==='knit'?.42:.24)*h[i]+.03*sin(x*W+2*sin(y*W*2));for(let j=0;j<3;j++)d.data[k+j]=min(255,255*pow(d.data[k+j]/255,1.35-.35*s)*(.55+.45*s))}
 g.putImageData(d,0,0);n.putImageData(q,0,0);const t=(c,s)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.repeat.set(...(o.rep||[4,3]));if(s)t.colorSpace=THREE.SRGBColorSpace;return t};
 m=o.shine?new THREE.MeshPhysicalMaterial({map:t(cv,1),normalMap:t(cn),roughness:.38,clearcoat:.5,clearcoatRoughness:.3}):new THREE.MeshPhysicalMaterial({map:t(cv,1),normalMap:t(cn),roughness:.88,sheen:.35,sheenRoughness:.6,sheenColor:new THREE.Color(c).lerp(new THREE.Color(1,1,1),.35)});cloths.set(key,m);return m}
/** A piece of cloth on a group. */
export const sew=(G,g,m)=>{const x=mesh(g,m);G.add(x);return x};
