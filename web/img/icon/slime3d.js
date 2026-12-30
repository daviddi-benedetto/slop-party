// The slime from the icon as a real toy: one smooth blob of jelly (a distance field turned into triangles), glass eyes, a paper party hat and the game's own Ray Gun. build({gun}) returns the toy (about 1.7 m tall, looks toward +Z); shoot.mjs photographs it.
import * as THREE from 'three';import * as kit from '../../js/kit.js';import RayGun from '../../js/weapons/RayGun.js';
const {mesh,ball,lathe,group,mat,canvasTex,torus}=kit,V=(x,y,z)=>new THREE.Vector3(x,y,z),H=Math.hypot;
export const INK=0x16224a,CREAM=0xfff3dc,CORAL=0xff5a52,AMBER=0xffc93f;
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(x,y,z,a,b,c)=>{const p=H(x/a,y/b,z/c),q=H(x/a/a,y/b/b,z/c/c);return q<1e-6?-Math.min(a,b,c):p*(p-1)/q};
const cap=(x,y,z,a,b,r1,r2)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz)));return H(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t)-r1-(r2-r1)*t};
const HAT={p:[-.15,1.1,0],rz:.33,rx:-.04},HM=new THREE.Matrix4().compose(V(...HAT.p),new THREE.Quaternion().setFromEuler(new THREE.Euler(HAT.rx,0,HAT.rz)),V(1,1,1)),HI=HM.clone().invert().elements;
const HAND=[.66,.45,.56],TOES=[[-.6,.3,.17],[-.24,.54,.19],[.2,.57,.15],[.56,.36,.19],[.7,-.1,.16],[-.68,-.1,.15],[.45,-.45,.2],[-.4,-.45,.2]];
const mouth=(x,y)=>smax(H(x+.02,(y-.475)*1.02)-.25,y-.462+.12*x*x,.05);          // a fat half-moon grin, seen from the front
export function sdf(x,y,z){let d=ell(x,y-.54,z,.66,.72,.57);d=smin(d,ell(x,y-.1,z,.7,.17,.58),.3);for(const[a,b,r]of TOES)d=smin(d,H(x-a,(y-.09)*1.12,z-b)-r,.13);
 d=smin(d,cap(x,y,z,[.42,.36,.34],HAND,.15,.135),.16);d=smin(d,H(x-HAND[0],y-HAND[1],z-HAND[2])-.15,.06);d=smin(d,cap(x,y,z,[-.5,.4,.2],[-.8,.66,.3],.13,.115),.16);
 const e=HI,hx=e[0]*x+e[4]*y+e[8]*z+e[12],hy=e[1]*x+e[5]*y+e[9]*z+e[13],hz=e[2]*x+e[6]*y+e[10]*z+e[14];d=smin(d,H(H(hx,hz)-.375,hy-.03)-.05,.12);   // the slime grips the hat
 if(z>.1)d=smax(d,-smax(mouth(x,y),.34-z,.04),.05);return smax(d,-y,.05)}
/** Surface nets: walks the grid, puts one point in each cell the skin runs through. */
function skin(n=128){const lo=[-1.12,-.06,-.8],s=2.24/n,N=[n+1,Math.ceil(1.5/s),Math.ceil(1.62/s)],[X,Y,Z]=N,F=new Float32Array(X*Y*Z),id=new Int32Array(X*Y*Z).fill(-1),P=[],I=[],at=(i,j,k)=>i+X*(j+Y*k);
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)F[at(i,j,k)]=sdf(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let c=0,a=[0,0,0],m=0;for(let q=0;q<8;q++)if(F[at(i+(q&1),j+(q>>1&1),k+(q>>2))]<0)m|=1<<q;if(!m||m===255)continue;
  for(let q=0;q<8;q++)for(const b of[1,2,4]){const r=q|b;if(q&b||(m>>q&1)===(m>>r&1))continue;const f=F[at(i+(q&1),j+(q>>1&1),k+(q>>2))],g=F[at(i+(r&1),j+(r>>1&1),k+(r>>2))],t=f/(f-g);a[0]+=(q&1)+(b===1?t:0);a[1]+=(q>>1&1)+(b===2?t:0);a[2]+=(q>>2)+(b===4?t:0);c++}
  id[at(i,j,k)]=P.length/3;P.push(lo[0]+(i+a[0]/c)*s,lo[1]+(j+a[1]/c)*s,lo[2]+(k+a[2]/c)*s)}
 const quad=(a,b,c,d,f)=>f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c);
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const f=F[at(i,j,k)]<0,g=(...d)=>id[at(i-d[0],j-d[1],k-d[2])];
  if(f!==F[at(i+1,j,k)]<0)quad(g(0,1,1),g(0,0,1),g(0,0,0),g(0,1,0),f);if(f!==F[at(i,j+1,k)]<0)quad(g(1,0,1),g(1,0,0),g(0,0,0),g(0,0,1),f);if(f!==F[at(i,j,k+1)]<0)quad(g(1,1,0),g(0,1,0),g(0,0,0),g(1,0,0),f)}
 const M=P.length/3,nor=new Float32Array(M*3),thin=new Float32Array(M),h=.004;for(let v=0;v<M;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];let a=sdf(x+h,y,z)-sdf(x-h,y,z),b=sdf(x,y+h,z)-sdf(x,y-h,z),c=sdf(x,y,z+h)-sdf(x,y,z-h);const l=H(a,b,c)||1;a/=l;b/=l;c/=l;nor.set([a,b,c],v*3);
  thin[v]=Math.min(1,Math.max(0,1+sdf(x-a*.3-.1,y-b*.3-.12,z-c*.3-.05)/.3))}                          // how little jelly lies behind this point: thin parts glow
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('thin',new THREE.BufferAttribute(thin,1));g.setIndex(I);return g}
function jelly(){const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.3,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.9});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float thin;varying float vThin;varying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvThin=thin;vP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vThin;varying vec3 vP;float mou(vec2 p){float a=length(vec2(p.x+.02,(p.y-.475)*1.02))-.25,b=p.y-.462+.12*p.x*p.x,k=.05,h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
vec3 deep=vec3(.035,.30,.03),mid=vec3(.16,.62,.045),lite=vec3(.40,.86,.10);float up=smoothstep(.0,1.1,vP.y);vec3 g=mix(deep,mid,smoothstep(-.05,.45,up+vThin*.35));g=mix(g,lite,clamp(vThin*.6+up*.25,0.,1.));
float mo=(1.-smoothstep(-.012,.0,mou(vP.xy)))*step(.1,vP.z);diffuseColor.rgb=mix(g,vec3(.022,.03,.085),mo);float jel=1.-mo;`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.4);totalEmissiveRadiance+=jel*(g*.10+vec3(.42,.85,.08)*fr*.22);`)};return m}
function eye(r,look,lid){const g=group(mesh(ball(r,48),mat(0xfffaf0,{rough:.12,clear:1}))),d=V(...look).normalize(),p=group(mesh(new THREE.SphereGeometry(r*1.012,48,32,0,Math.PI*2,0,.6),mat(INK,{rough:.15,clear:1})),mesh(ball(r*.15,16),new THREE.MeshBasicMaterial({color:0xffffff}),r*.24,r*.93,-r*.3,0,0,0,[1,.4,1]),mesh(ball(r*.07,12),new THREE.MeshBasicMaterial({color:0xffffff}),-r*.25,r*.95,r*.2,0,0,0,[1,.4,1]));
 p.quaternion.setFromUnitVectors(V(0,1,0),d);g.add(p);if(lid){const L=mesh(new THREE.SphereGeometry(r*1.09,48,24,0,Math.PI*2,0,lid[0]),mat(0x7ccb3a,{rough:.3,clear:1}));L.rotation.set(lid[1],0,lid[2]);L.material.side=THREE.DoubleSide;g.add(L)}return g}
function hat(){const t=canvasTex(1024,512,(c,w,h)=>{c.fillStyle='#f2604f';c.fillRect(0,0,w,h);c.fillStyle='#fff4dc';const n=3;for(let i=-n;i<n*2;i++){c.beginPath();const x=i*w/n;c.moveTo(x,h);c.lineTo(x+w/n*.42,h);c.lineTo(x+w/n*.42+w*.75,0);c.lineTo(x+w*.75,0);c.fill()}}),m=new THREE.MeshPhysicalMaterial({map:t,roughness:.45,clearcoat:.5,clearcoatRoughness:.3});
 const cone=lathe([[.0,.0],[.385,.0],[.38,.03],[.055,.6],[.03,.635],[.0,.645]],64),g=group(mesh(cone,m)),fl=mat(AMBER,{rough:.75});
 const rng=(i,a)=>((Math.sin(i*a)*43758.5)%1+1)%1;for(let i=0;i<46;i++){const y=1-2*(i+.5)/46,r=Math.sqrt(1-y*y),a=i*2.39996;g.add(mesh(ball(.043+.013*rng(i+1,12.9),12),fl,Math.cos(a)*r*.1,  .66+y*.1,Math.sin(a)*r*.1))}
 g.applyMatrix4(HM);return g}
export function build({gun=true}={}){const root=group(mesh(skin(),jelly()),hat());root.children[0].userData.k="skin";root.children[1].children[0].userData.k="hat";
 const a=eye(.23,[.22,-.02,1]),b=eye(.285,[.2,.0,1]);a.position.set(-.27,.76,.43);b.position.set(.2,.8,.43);root.add(a,b);
 root.add(mesh(ball(.13,32),mat(CORAL,{rough:.35,clear:.6}),.0,.265,.42,-.3,0,0,[1.1,.55,.9]),mesh(kit.rbox(.105,.1,.05,.022,5),mat(CREAM,{rough:.2,clear:1}),-.075,.43,.5,-.1,0,.05));
 if(gun){const g=RayGun.build(kit);RayGun.anim?.(g,{t:.4,fire:0,spin:0,reload:-1,ammo:1,charge:0},.016);const s=group(g);s.scale.setScalar(3.1);s.position.set(HAND[0]+.02,HAND[1]+.1,HAND[2]+.06);s.rotation.order='YXZ';s.rotation.set(.98,-1.75,0);root.add(s);root.userData.gun=s}
 return root}
