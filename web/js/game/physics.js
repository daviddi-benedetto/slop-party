// Collision: fast rays against the level, a smooth capsule mover for every actor, and shots against actors.
// The body capsule floats STEP above the feet and a ray finds the ground, so kerbs, seams and slopes never snag.
// Returned hits and arrays are recycled (the last 256 hits, the last 16 lists stay valid): copy them to keep them. Nothing is allocated per call.
import {Vector3,BoxGeometry,Matrix4,BufferGeometry,BufferAttribute} from 'three';
import {MeshBVH,SAH} from 'three-mesh-bvh';
import {G,mates} from './state.js';
const STEP=.37,      // tallest kerb you walk over (0.35 plus a hair)
 SNAP=.42,           // how far the ground may drop under a running foot before you are airborne
 WALK=.64,           // steepest floor: normal.y (50 degrees)
 SKIN=.02,           // walls this close still count as touched
 RIM=[...Array(6)].map((_,i)=>[Math.cos(i*Math.PI/3)*.6,Math.sin(i*Math.PI/3)*.6]);
const {abs,min,max,sqrt,exp,ceil}=Math,hypot=(x,y,z=0)=>sqrt(x*x+y*y+z*z),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ring=(n,f)=>{const a=Array.from({length:n},f);let i=0;return()=>a[i=(i+1)%n]};
const newHit=ring(256,()=>({point:new Vector3(),normal:new Vector3(),dist:0})),newActorHit=ring(256,()=>({actor:null,dist:0,point:new Vector3(),head:false})),newList=ring(16,()=>[]);
const stack=new Int32Array(256);
// Results of the last test, in one row of numbers (loose variables would leave a scrap of memory behind at every write):
// 0 distance of the last cast · 1..3 normal of the ground probe · 4..6 closest point and 7..9 normal of the last capsule against triangle test · 10..13 running closest pair: squared distance, point on the capsule's axis
const R0=new Float64Array(14);
const pair=(ax,ay,az,bx,by,bz)=>{const d=(ax-bx)**2+(ay-by)**2+(az-bz)**2;if(d<R0[10]){R0[10]=d;R0[11]=ax;R0[12]=ay;R0[13]=az;R0[4]=bx;R0[5]=by;R0[6]=bz}};
let triT=null;
const inside=(px,py,pz,k,uu,uv,vv,D)=>{const T=triT,pu=px*T[k+3]+py*T[k+4]+pz*T[k+5],pv=px*T[k+6]+py*T[k+7]+pz*T[k+8],g=(vv*pu-uv*pv)/D,q=(uu*pv-uv*pu)/D;return g>=0&&q>=0&&g+q<=1};   // is a point of the plane inside triangle k?

export class World{
 constructor(geometry){this.n=0;this.cand=new Int32Array(1024);this.nc=0;const pos=geometry?.attributes?.position;if(!pos||!pos.count){console.warn('physics: this level has no collision');return}
  const bvh=new MeshBVH(geometry,{strategy:SAH,maxLeafTris:4}),idx=geometry.index.array,n=this.n=idx.length/3,T=this.T=new Float64Array(n*9),N=this.N=new Float64Array(n*3),tag=geometry.userData.ghost,H=this.H=new Uint8Array(n);this.geometry=geometry;if(tag)for(let i=0;i<n;i++)H[i]=tag[idx[i*3]/3|0]||0;   // H = 1: an invisible map border
  this.roots=bvh._roots.map(b=>({f:new Float32Array(b),u:new Uint32Array(b),s:new Uint16Array(b)}));
  // triangles copied flat in tree order: corner, edge 1, edge 2; and the unit normal
  for(let i=0;i<n;i++){const a=idx[i*3],b=idx[i*3+1],c=idx[i*3+2],o=i*9,ax=pos.getX(a),ay=pos.getY(a),az=pos.getZ(a),ux=pos.getX(b)-ax,uy=pos.getY(b)-ay,uz=pos.getZ(b)-az,vx=pos.getX(c)-ax,vy=pos.getY(c)-ay,vz=pos.getZ(c)-az;
   T[o]=ax;T[o+1]=ay;T[o+2]=az;T[o+3]=ux;T[o+4]=uy;T[o+5]=uz;T[o+6]=vx;T[o+7]=vy;T[o+8]=vz;const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=hypot(x,y,z);if(l>1e-10){N[i*3]=x/l;N[i*3+1]=y/l;N[i*3+2]=z/l}}}
 /** A solid box that can be taken away again (doors, junk piles). y = its bottom. Returns {on, set(on)}. Bodies, shots and sight all stop at it. */
 gate(x,y,z,w,h,d,ry=0){const me=this,L=this._gates||=[];const g=new BoxGeometry(w,h,d).toNonIndexed();g.deleteAttribute('uv');g.deleteAttribute('normal');g.applyMatrix4(new Matrix4().makeRotationY(ry).setPosition(x,y+h/2,z));
  const q={on:true,g,box:{x,y,z,w,h,d,ry},set(on){if(q.on!==on){q.on=on;me._regate()}}};L.push(q);this._regate();return q}
 /** Puts the closed gates behind the fixed triangles, with a little tree of their own. */
 _regate(){if(!this.T)return;this.base??={n:this.n,T:this.T,N:this.N,H:this.H,roots:this.roots};const B=this.base,on=this._gates.filter(q=>q.on);Object.assign(this,B);if(!on.length)return;
  const P=new Float32Array(on.length*108);on.forEach((q,i)=>P.set(q.g.attributes.position.array,i*108));const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(P,3));const w=new World(g),n=this.n=B.n+w.n;
  const T=this.T=new Float64Array(n*9),N=this.N=new Float64Array(n*3),H=this.H=new Uint8Array(n);T.set(B.T);T.set(w.T,B.n*9);N.set(B.N);N.set(w.N,B.n*3);H.set(B.H);
  for(const r of w.roots)for(let o=0;o<r.f.length;o+=8)if(r.s[o*2+15]===0xffff)r.u[o+6]+=B.n;this.roots=[...B.roots,...w.roots]}

 // ---- rays --------------------------------------------------------------------------------------------------------
 /** Closest triangle along a unit direction, or -1; the distance goes to R0[0]. mode: 0 both sides, 1 only faces that look at the ray, 2 any hit will do. seen: ignore invisible map borders. */
 cast(ox,oy,oz,dx,dy,dz,far,mode,seen){let best=-1;R0[0]=far;if(!this.n)return-1;const T=this.T,N=this.N,H=this.H,ix=1/(dx||1e-20),iy=1/(dy||1e-20),iz=1/(dz||1e-20);
  const RR=this.roots;for(let ri=0;ri<RR.length;ri++){const O=RR[ri],f=O.f,u=O.u,s=O.s;let sp=0;stack[sp++]=0;
   while(sp){const o=stack[--sp];
    let a=(f[o]-ox)*ix,b=(f[o+3]-ox)*ix,t0=a<b?a:b,t1=a<b?b:a;a=(f[o+1]-oy)*iy;b=(f[o+4]-oy)*iy;t0=max(t0,a<b?a:b);t1=min(t1,a<b?b:a);a=(f[o+2]-oz)*iz;b=(f[o+5]-oz)*iz;t0=max(t0,a<b?a:b);t1=min(t1,a<b?b:a);
    if(t1<t0-1e-6||t1<0||t0>R0[0])continue;
    if(s[o*2+15]===0xffff){for(let i=u[o+6],e=i+s[o*2+14];i<e;i++){if(seen&&H[i])continue;const n=i*3,dn=dx*N[n]+dy*N[n+1]+dz*N[n+2];if(mode===1?dn>-1e-9:abs(dn)<1e-9)continue;
      const k=i*9,rx=ox-T[k],ry=oy-T[k+1],rz=oz-T[k+2],t=-(rx*N[n]+ry*N[n+1]+rz*N[n+2])/dn;if(t<0||t>=R0[0])continue;
      // inside the triangle? (barycentric, borders included so rays never slip through a seam)
      const px=rx+dx*t,py=ry+dy*t,pz=rz+dz*t,ux=T[k+3],uy=T[k+4],uz=T[k+5],vx=T[k+6],vy=T[k+7],vz=T[k+8],uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz,pu=px*ux+py*uy+pz*uz,pv=px*vx+py*vy+pz*vz,D=uu*vv-uv*uv,g=(vv*pu-uv*pv)/D,h=(uu*pv-uv*pu)/D;
      if(g<-1e-6||h<-1e-6||g+h>1.000001)continue;R0[0]=t;best=i;if(mode===2)return i}}
    else{const l=o+8,r=u[o+6],ax=u[o+7];if((ax===0?dx:ax===1?dy:dz)>=0){stack[sp++]=r;stack[sp++]=l}else{stack[sp++]=l;stack[sp++]=r}}}}
  return best}
 /** First thing hit from o along the unit vector d: {point, normal (towards you), dist} or null. solid: invisible map borders count too. */
 ray(o,d,far=1e3,solid=false){const i=this.cast(o.x,o.y,o.z,d.x,d.y,d.z,far,0,!solid);if(i<0)return null;const h=newHit(),N=this.N,k=i*3,s=d.x*N[k]+d.y*N[k+1]+d.z*N[k+2]>0?-1:1;h.dist=R0[0];h.point.set(o.x+d.x*R0[0],o.y+d.y*R0[0],o.z+d.z*R0[0]);h.normal.set(N[k]*s,N[k+1]*s,N[k+2]*s);return h}
 /** Is the line between two points free of walls? */
 los(a,b){const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=hypot(x,y,z);return l<.02||this.cast(a.x,a.y,a.z,x/l,y/l,z/l,l-.01,2)<0}
 /** Height of the first upward-facing surface at or just above y, going down; null over a void. normal: optional Vector3 to fill. */
 ground(x,y,z,normal){const i=this.cast(x,y+.05,z,0,-1,0,1e3,1);if(i<0)return null;normal?.set(this.N[i*3],this.N[i*3+1],this.N[i*3+2]);return y+.05-R0[0]}

 // ---- actors ------------------------------------------------------------------------------------------------------
 /** First living actor along the unit vector d: a body capsule and a head ball (a.headAt = how far the drawn head is from the straight one, written by puppet.js). ignore: an actor, an array or a Set. radius fattens the shot. */
 actorRay(o,d,far=1e3,ignore=null,radius=0){let who=null,best=far;const many=ignore&&(ignore.has||Array.isArray(ignore)),own=many?ignore.by||ignore[0]:ignore,L=G.actors;      // own: whose shot it is, it flies past teammates
  for(let i=0;i<L.length;i++){const a=L[i];if(!a.alive||a===ignore||(own?.side&&mates(a,own))||(many&&(ignore.has?ignore.has(a):ignore.includes(a))))continue;
   const s=a.scale||1,h=tall(a),r=a.radius,x=o.x-a.pos.x,y=o.y-a.pos.y,z=o.z-a.pos.z,R=hypot(r,h)+radius,m=clamp(-(x*d.x+(y-h/2)*d.y+z*d.z),0,best);
   if((x+d.x*m)**2+(y+d.y*m-h/2)**2+(z+d.z*m)**2>R*R)continue;       // nowhere near
   const H=a.headAt;let t=H?sphere(x-H.x,y-(h-.36*s)-H.y,z-H.z,d,.38*s+radius):sphere(x,y-(h-.36*s),z,d,.38*s+radius);if(t<best){best=t;who=a}
   t=pill(x,y,z,d,r+radius,r,max(r,h-.36*s-r));if(t<best){best=t;who=a}}
  if(!who)return null;const h=newActorHit(),p=h.point.set(o.x+d.x*best,o.y+d.y*best,o.z+d.z*best),top=who.pos.y+tall(who);h.actor=who;h.dist=best;
  {const s=who.scale||1,H=who.headAt,x=who.pos.x+(H?H.x:0)-o.x,y=top-.17*s+(H?H.y:0)-o.y,z=who.pos.z+(H?H.z:0)-o.z,m=x*d.x+y*d.y+z*d.z,q=.2*s+radius*.3;h.head=x*x+y*y+z*z-m*m<q*q}      // a head shot is aimed: the line must pass through the middle of the head, a graze is a body shot
  if(radius>0){const x=p.x-who.pos.x,z=p.z-who.pos.z,l=hypot(x,z),k=min(1,who.radius/(l||1));p.set(who.pos.x+x*k,clamp(p.y,who.pos.y,top),who.pos.z+z*k)}   // a fat shot still marks the body, not the air beside it
  return h}
 /** Living actors whose body touches the ball (pos, r). */
 near(pos,r){const out=newList();out.length=0;for(let i=0,L=G.actors;i<L.length;i++){const a=L[i];if(!a.alive)continue;const y=pos.y-clamp(pos.y,a.pos.y+a.radius,a.pos.y+max(a.radius,tall(a)-a.radius)),R=r+a.radius;if((pos.x-a.pos.x)**2+y*y+(pos.z-a.pos.z)**2<=R*R)out.push(a)}return out}

 // ---- capsule helpers ---------------------------------------------------------------------------------------------
 /** Collect every triangle that touches a box into cand. */
 gather(x0,y0,z0,x1,y1,z1){this.nc=0;if(!this.n)return;const RR=this.roots;for(let ri=0;ri<RR.length;ri++){const O=RR[ri],f=O.f,u=O.u,s=O.s;let sp=0;stack[sp++]=0;while(sp){const o=stack[--sp];if(f[o]>x1||f[o+3]<x0||f[o+1]>y1||f[o+4]<y0||f[o+2]>z1||f[o+5]<z0)continue;
   if(s[o*2+15]===0xffff){const c=s[o*2+14];if(this.nc+c>this.cand.length){const b=new Int32Array(this.cand.length*2);b.set(this.cand);this.cand=b}for(let i=u[o+6],e=i+c;i<e;i++)this.cand[this.nc++]=i}else{stack[sp++]=o+8;stack[sp++]=u[o+6]}}}}
 /** Distance from a vertical axis (x,z, y0..y1) to triangle i, if under r. Fills n* (away from the surface) and q* (point on it). Returns Infinity when it is behind or too far. */
 touch(i,x,z,y0,y1,r){const T=this.T,N=this.N,n=i*3,k=i*9,Nx=N[n],Ny=N[n+1],Nz=N[n+2],ax=T[k],ay=T[k+1],az=T[k+2],h=(x-ax)*Nx+(z-az)*Nz-ay*Ny,d0=h+y0*Ny,d1=h+y1*Ny;
  if((d0<=0&&d1<=0)||(d0>r&&d1>r)||(!Nx&&!Ny&&!Nz))return Infinity;
  const ux=T[k+3],uy=T[k+4],uz=T[k+5],vx=T[k+6],vy=T[k+7],vz=T[k+8],uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz,D=uu*vv-uv*uv;R0[10]=r*r;triT=T;
  if(d0*d1<0){const t=y0+(y1-y0)*d0/(d0-d1);if(inside(x-ax,t-ay,z-az,k,uu,uv,vv,D)){R0[4]=x;R0[5]=t;R0[6]=z;R0[7]=Nx;R0[8]=Ny;R0[9]=Nz;return min(d0,d1)}}     // the axis itself pokes through: leave along the face
  if(d0>0&&d0<r&&inside(x-Nx*d0-ax,y0-Ny*d0-ay,z-Nz*d0-az,k,uu,uv,vv,D))pair(x,y0,z,x-Nx*d0,y0-Ny*d0,z-Nz*d0);
  if(d1>0&&d1<r&&inside(x-Nx*d1-ax,y1-Ny*d1-ay,z-Nz*d1-az,k,uu,uv,vv,D))pair(x,y1,z,x-Nx*d1,y1-Ny*d1,z-Nz*d1);
  edge(x,z,y0,y1,ax,ay,az,ux,uy,uz);edge(x,z,y0,y1,ax,ay,az,vx,vy,vz);edge(x,z,y0,y1,ax+ux,ay+uy,az+uz,vx-ux,vy-uy,vz-uz);
  if(R0[10]>=r*r)return Infinity;const l=sqrt(R0[10]);if(l<1e-6){R0[7]=Nx;R0[8]=Ny;R0[9]=Nz;return 0}R0[7]=(R0[11]-R0[4])/l;R0[8]=(R0[12]-R0[5])/l;R0[9]=(R0[13]-R0[6])/l;return l}
 /** Floor height under the feet (from y+up down to y-down), or null. Straight down first; past an edge, the rim of the foot still holds. Fills g*. */
 floor(x,y,z,r,up,down){let i=this.cast(x,y+up,z,0,-1,0,up+down,1);const N=this.N;if(i>=0&&N[i*3+1]>=WALK){R0[1]=N[i*3];R0[2]=N[i*3+1];R0[3]=N[i*3+2];return y+up-R0[0]}
  let top=null;for(let c=0;c<6;c++){const cx=RIM[c][0],cz=RIM[c][1];i=this.cast(x+cx*r,y+up,z+cz*r,0,-1,0,up+down,1);if(i<0||N[i*3+1]<WALK)continue;const k=i*3,h=y+up-R0[0]+(cx*r*N[k]+cz*r*N[k+2])/N[k+1];if(h<=y+up&&(top===null||h>top)){top=h;R0[1]=N[k];R0[2]=N[k+1];R0[3]=N[k+2]}}
  return top}
 fits(x,z,y0,y1,r){for(let c=0;c<this.nc;c++)if(this.touch(this.cand[c],x,z,y0,y1,r)<r)return false;return true}

 // ---- the mover ---------------------------------------------------------------------------------------------------
 /** Move an actor by its velocity for dt. Slides along walls, climbs kerbs, sticks to slopes. Sets pos, vel, onGround, groundNormal, hitWall, lowCeiling.
  *  On the ground vel is the flat speed and vel.y is 0; to leave the ground set vel.y above 1. */
 move(a,dt){if(!(dt>0))return;const p=a.pos,v=a.vel,S=a._phys||(a._phys={wall:new Vector3(),x:1e9,y:1e9,z:1e9,off:0,low:false,cn:new Float64Array(12)}),cn=S.cn,r=a.radius,full=max(a.height,1.65*(a.scale||1));
  if(!isFinite(p.x+p.y+p.z)||!isFinite(v.x+v.y+v.z)){v.set(0,0,0);if(!isFinite(p.x+p.y+p.z))p.set(S.x,S.y,S.z)}
  const jumped=(p.x-S.x)**2+(p.y-S.y)**2+(p.z-S.z)**2>1;let x=p.x,y=p.y,z=p.z;
  if(jumped){S.off=0;for(let i=0;i<3;i++){const c=this.cast(x,y+full*.6,z,0,1,0,60,0);if(c<0||this.N[c*3+1]<=0)break;y+=full*.6+R0[0]+.01}}   // placed inside something solid: come out on top
  else y+=S.off;                                                                                                       // pos.y shows smoothed feet, the maths uses the true ones
  let ground=a.onGround&&v.y<=1,gnx=a.groundNormal.x,gny=a.groundNormal.y||1,gnz=a.groundNormal.z;
  if(ground)v.y=0;
  // bodies nudge each other apart, softly; a dash goes straight through
  let ex=0,ez=0;if(!(a.dash?.t>0))for(let bi=0,L=G.actors;bi<L.length;bi++){const b=L[bi];if(b===a||!b.alive||abs(b.pos.y-y)>(b.pos.y>y?full:b.height)*.8)continue;const dx=x-b.pos.x,dz=z-b.pos.z,R=(r+b.radius)*.85,d2=dx*dx+dz*dz;if(d2>=R*R)continue;const d=sqrt(d2),w=min(5,(R-d)*8);if(d>.001){ex+=dx/d*w;ez+=dz/d*w}else{ex+=Math.cos(a.id*2.4)*w;ez+=Math.sin(a.id*2.4)*w}}
  const reach=hypot(v.x+ex,ground?0:v.y,v.z+ez)*dt,m=reach+r+.45;this.gather(x-m,y-reach-.5,z-m,x+m,y+reach+full+.6,z+m);
  // crouched and sliding bodies are lower; they only get back up where there is room
  const low=min(a.height,full*.7),duck=a.crouch||a.slide?.on;let high=a.height;a.lowCeiling=false;if(duck||S.low||ground){if(!this.fits(x,z,y+STEP+r,y+full-r,r*.9))a.lowCeiling=true;if(duck||a.lowCeiling)high=low}      // landed on a stall counter under its roof: duck, or you are wedged there for good
  S.low=!!duck||a.lowCeiling;
  const step=clamp(high-2*r+.02,.05,STEP),lo=step+r,hi=max(lo,high-r),X=x,Y=y,Z=z,ivx=v.x,ivy=v.y,ivz=v.z;
  let wallScore=2,held=false;const n=clamp(ceil(reach/min(r*.5,.2)),1,64),h=dt/n;
  for(let i=0;i<n;i++){const x0=x,y0=y,z0=z;let planes=0,pushed=false;
   x+=(v.x+ex)*h;z+=(v.z+ez)*h;
   if(ground){y-=((x-x0)*gnx+(z-z0)*gnz)/gny;const f=this.floor(x,y,z,r,step,SNAP);if(f!==null){S.off+=f-y;y=f;gnx=R0[1];gny=R0[2];gnz=R0[3]}}else y+=v.y*h;
   // push out of walls, deepest contact first
   for(let it=0;it<7;it++){let depth=0,bx=0,by=0,bz=0,px=0,pz=0,edgy=false;
    for(let c=0;c<this.nc;c++){const t=this.cand[c],d=this.touch(t,x,z,y+lo,y+hi,r+SKIN);if(d===Infinity)continue;const k=t*3,flush=R0[7]*this.N[k]+R0[8]*this.N[k+1]+R0[9]*this.N[k+2]>.95;
     if(ground&&flush&&this.N[k+1]>=WALK)continue;                        // floor: the ground ray looks after it
     if(it===0&&abs(R0[8])<WALK){const s=R0[7]*ivx+R0[8]*ivy+R0[9]*ivz,q=s/(hypot(ivx,ivy,ivz)||1);if(q<wallScore){wallScore=q;S.wall.set(R0[7],R0[8],R0[9]);S.wall.ghost=this.H[t]}}
     if(r-d>depth){depth=r-d;bx=R0[7];by=R0[8];bz=R0[9];px=R0[4];pz=R0[6];edgy=!flush}}
    if(depth<1e-5)break;pushed=true;const fl=hypot(bx,bz);
    if(ground){if(fl<.2){                                                  // straight into a low ceiling: this way is shut
       if(by<0){x=x0;y=y0;z=z0;const s=hypot(gnx,gnz);if(s>.05){const q=(v.x*gnx+v.z*gnz)/s/s;if(q<0){v.x-=gnx*q;v.z-=gnz*q}}else v.x=v.z=0}break}
      bx/=fl;bz/=fl;by=0;depth=min(depth/fl,.3)}
    else if(edgy&&by>.35&&(v.x*bx+v.z*bz)<-1&&this.lip(px-bx/fl*.08,y,pz-bz/fl*.08,lo)){const up=min(depth/by,.3);y+=up;S.off+=up;if(v.y<0)v.y=0;continue}      // toes caught a ledge: carried over it at full speed
    x+=bx*depth;y+=by*depth;z+=bz*depth;if(by>.3)held=true;
    const vn=v.x*bx+v.y*by+v.z*bz;if(vn<0){const vy=v.y;v.x-=bx*vn;v.y-=by*vn;v.z-=bz*vn;if(edgy&&by>0&&v.y>max(vy,2.5))v.y=max(vy,2.5);
     for(let j=0;j<planes;j++){const ax=cn[j*3],ay=cn[j*3+1],az=cn[j*3+2];if(v.x*ax+v.y*ay+v.z*az<-1e-4){let cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;const l=hypot(cx,cy,cz);if(l<.01){v.x=v.z=0;break}cx/=l;cy/=l;cz/=l;const s=v.x*cx+v.y*cy+v.z*cz;v.x=cx*s;v.y=cy*s;v.z=cz*s}}
     if(ground)v.y=0;if(planes<4){cn[planes*3]=bx;cn[planes*3+1]=by;cn[planes*3+2]=bz;planes++}}}
   // feet
   if(ground){const f=this.floor(x,y,z,r,step,SNAP);if(f!==null){if(pushed)S.off+=f-y;y=f;gnx=R0[1];gny=R0[2];gnz=R0[3]}
     else{ground=false;v.y=clamp(-(v.x*gnx+v.z*gnz)/gny,-20,6)}}                    // ran off: a ramp throws you upward, a flat edge does not
   else{const f=this.floor(x,y,z,r,step,0);if(f!==null&&v.y<=max(.5,-(v.x*R0[1]+v.z*R0[3])/R0[2]-.1)){if(y0<f-.02)S.off+=f-max(y0,y);y=f;v.y=0;ground=true;gnx=R0[1];gny=R0[2];gnz=R0[3]}}}
  // last safety net: a body's centre may never cross a wall
  const cy=(lo+hi)/2,tx=x-X,ty=y-Y,tz=z-Z,tl=hypot(tx,ty,tz);
  if(tl>.05){const c=this.cast(X,Y+cy,Z,tx/tl,ty/tl,tz/tl,tl,1);if(c>=0){const k=c*3,N=this.N,q=min(0,v.x*N[k]+v.y*N[k+1]+v.z*N[k+2]);v.x-=N[k]*q;v.y-=N[k+1]*q;v.z-=N[k+2]*q;x=X;y=Y;z=Z}}
  if(!ground&&held&&ivy<0&&abs(y-Y)<.002){ground=true;v.y=0;gnx=gnz=0;gny=1}                    // wedged between things: count it as standing, so you can jump out
  S.off=jumped?0:clamp(S.off*exp(-18*dt),-.4,.4);if(abs(S.off)<.001)S.off=0;
  p.set(x,y-S.off,z);S.x=p.x;S.y=p.y;S.z=p.z;a.onGround=ground;a.groundNormal.set(ground?gnx:0,ground?gny:1,ground?gnz:0);a.hitWall=wallScore<2?S.wall:null}
 /** Is there a floor to stand on just behind a ledge that the toes touched? */
 lip(x,y,z,lo){const i=this.cast(x,y+lo+.1,z,0,-1,0,lo+.1,1);return i>=0&&this.N[i*3+1]>=WALK}
}
const tall=a=>min(a.height,a.eye+.23*(a.scale||1));             // a crouched target is a smaller one
/** Closest approach of a vertical axis and one triangle edge (point p, vector e), into pair(). */
function edge(x,z,y0,y1,px,py,pz,ex,ey,ez){const f=ex*ex+ez*ez,wx=x-px,wz=z-pz;let t=f>1e-12?clamp((wx*ex+wz*ez)/f,0,1):clamp((clamp(py,y0,y1)-py)/(ey||1e-9),0,1),q=py+ey*t,y=clamp(q,y0,y1);
 if(y!==q){t=clamp((wx*ex+(y-py)*ey+wz*ez)/(f+ey*ey||1e-9),0,1);q=py+ey*t;y=clamp(q,y0,y1)}pair(x,y,z,px+ex*t,q,pz+ez*t)}
/** Ray (relative start, unit d) against a ball at the origin: distance, 0 from inside, Infinity for a miss. */
function sphere(x,y,z,d,r){const b=x*d.x+y*d.y+z*d.z,c=x*x+y*y+z*z-r*r;if(c<=0)return 0;const q=b*b-c;return b>0||q<0?Infinity:-b-sqrt(q)}
/** Ray against a standing capsule with its axis from y0 to y1. */
function pill(x,y,z,d,r,y0,y1){const c=x*x+z*z-r*r,A=d.x*d.x+d.z*d.z,b=x*d.x+z*d.z;if(c<=0&&y>=y0&&y<=y1)return 0;
 if(c>0){const q=b*b-A*c;if(A<1e-12||b>=0||q<0)return Infinity;const t=(-b-sqrt(q))/A,h=y+d.y*t;if(h>=y0&&h<=y1)return t}
 return min(sphere(x,y-y0,z,d,r),sphere(x,y-y1,z,d,r))}
