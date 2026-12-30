// What shots do to the world: carved decals (one draw call, lit, with parallax depth), chips and dust in the colour of the surface, small toy fires, and water that answers (rings, crowns, drops).
// Others may call: decal({pos,normal,kind,size,…}), fire({pos,normal,size,life}), surfaceAt(pos,normal) -> {fam,colors,…}, waterAt(pos), ripple(pos,radius,o), splash({pos,speed,a}).
import * as THREE from 'three';import {mergeGeometries} from './../../vendor/addons/BufferGeometryUtils.js';import {MeshBVH} from 'three-mesh-bvh';
import {bus,clamp,rand,pick,TAU,smooth} from '../util.js';import {G} from '../game/state.js';import {eyeDist} from './particles.js';import {wore} from '../level.js';
const MAX=250,CELL=256,FIRES=40,LIFE=16;
const V=()=>new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
const burst=o=>G.fx?.particles?.burst?.(o);

// ───────────── the decal atlas: every mark is sculpted as a height field, then turned into colour + normal + depth ─────────────
const KINDS=['chipA','chipB','dent','wood','ice','divot','snow','slit','scorch','blast','gooA','gooB','frost','butter','crater','melt'];
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y),a=hash(X,Y),b=hash(X+1,Y),c=hash(X,Y+1),d=hash(X+1,Y+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const step=(a,b,x)=>smooth((x-a)/(b-a));                       // smoothstep, also works falling (a > b)
/** Radius at angle a of an n-sided irregular polygon: straight broken edges, like chipped clay. */
const poly=(a,n,s,lo,hi)=>{const k=((a/TAU+1)%1)*n,i=k|0,t=(k-i)*TAU/n,w=TAU/n,r0=lo+(hi-lo)*hash(i,s),r1=lo+(hi-lo)*hash((i+1)%n,s);return r0*r1*Math.sin(w)/(r0*Math.sin(t)+r1*Math.sin(w-t))};
/** Distance to the nearest of n jagged radial cracks; .len says how far each one runs. */
const cracks=(x,y,r,a,n,s,lo,hi)=>{let best=9;for(let i=0;i<n;i++){const A=(i+.7*hash(i,s))/n*TAU+(noise(r*7,i*9+s)-.5)*.55,L=lo+(hi-lo)*hash(i,s+5);if(r>L)continue;const d=Math.abs(Math.sin(a-A))*r;if(Math.cos(a-A)>0)best=Math.min(best,d/(1.05-r/L))}return best};
const blobs=(s,n)=>{const l=[[0,0,.4]];for(let i=0;i<n;i++){const a=(i+hash(i,s)*.7)/n*TAU,d=.34+.3*hash(i,s+1);l.push([Math.cos(a)*d,Math.sin(a)*d,.19-.13*(d-.34)/.3])}for(let i=0;i<5;i++){const a=hash(i,s+2)*TAU,d=.72+.14*hash(i,s+3);l.push([Math.cos(a)*d,Math.sin(a)*d,.035+.045*hash(i,s+4)])}return l};
// each returns [height -1..1, r, g, b, alpha, glow mask]
const chip=(s,n)=>(x,y,r,a)=>{const R=poly(a,n,s,.46,.7),I=poly(a+.3,n-2,s+3,.27,.4),c=cracks(x,y,r,a,6,s,.78,.98),g=noise(x*9+s,y*9),H=poly(a+.9,7,s+7,.15,.23);
 if(r>R){const crack=step(.034,.014,c),halo=.4*step(.98,R,r)*(.5+g*.7);return[-.3*crack+.12*step(R+.07,R,r),...(crack>.4?[.3,.27,.24]:[.98,.97,.95]),Math.max(halo,crack*.8),0]}
 const e=R-r,hole=step(H,H-.05,r),t=step(I+.025,I-.025,r),fa=hash(((a/TAU+1)%1)*n|0,s+9)-.5,l=(.9-.26*t+.1*(g-.5)+.14*fa)*(1-.85*hole)*(e<.05?1.18:1);return[-.24-.16*step(0,.12,e)-.4*t-.3*hole+.12*fa+.1*(g-.5),l,l*.97,l*.92,1,hole]};
const goo=s=>{const B=blobs(s,8);return(x,y)=>{let f=0;for(const[bx,by,br]of B){const d=Math.hypot(x-bx,y-by)/br;f+=Math.exp(-d*d*1.9)}const e=clamp((f-.16)/.75,0,1),l=.68+.32*Math.sqrt(e);return[Math.sqrt(e)*.8,l,l,l,step(.15,.19,f),e]}};
const DRAW={chipA:chip(3,8),chipB:chip(21,9),
 dent(x,y,r,a){const R=poly(a,13,8,.5,.66),b=step(.46,.1,r),sc=.5+(noise(Math.cos(a)*7+9,Math.sin(a)*7+9)-.5)*step(.1,.5,r);if(r>R)return[0,.3,.31,.34,.4*step(.9,R,r)*sc,0];const lip=step(.12,0,Math.abs(r-.46));const l=clamp(.72+.35*lip+.14*(sc-.5)-.42*b,0,1);return[.22*lip-.75*b,l,l,l*1.02,1,step(.35,.05,r)]},
 wood(x,y,r,a){const sp=noise(x*15,3.7)*.62+noise(x*34,9)*.22,L=(.3+sp*.78)*Math.sqrt(Math.max(0,1-(x/.36)**2)),in_=Math.abs(y)<L,hole=step(.2,.13,Math.hypot(x,y*.6)+.09*(noise(x*30,4)-.5)),g=noise(x*26,y*2.5);
  if(!in_)return[.1*step(.1,0,Math.abs(y)-L)*(Math.abs(x)<.36),.35,.24,.15,.4*step(.75,.2,Math.hypot(x*1.5,y))*g,0];const end=step(L,L-.12,Math.abs(y)),l=1-.28*g;return[-.12-.22*end-.35*hole+.24*(g-.5),l*(1-.8*hole),l*.83*(1-.84*hole),l*.6*(1-.86*hole),1,hole]},
 ice(x,y,r,a){const c=cracks(x,y,r,a,9,31,.6,.98),R1=poly(a,9,33,.26,.34),R2=poly(a,9,35,.5,.64),web=Math.min(Math.abs(r-R1),Math.abs(r-R2)*1.3),d=Math.min(c,web),k=step(.028,.009,d),core=step(.2,.12,r),f=hash(((a/TAU+1)%1)*9|0,r<R1?1:r<R2?2:3);const q=Math.max(k,core),t=r<R2?f:.6;return[-.5*k-.4*core+(f-.5)*.36*(r<R2),.52+.3*t+(.48-.3*t)*q,.76+.14*t+(.24-.14*t)*q,.95+.05*q,Math.max(k*.97,core*.9,r<R2?.4+.35*f:.14*step(.95,.6,r)),core]},
 divot(x,y,r,a){const R=.5+.13*noise(Math.cos(a)*3+9,Math.sin(a)*3)+.05*noise(a*12,4),g=noise(x*11,y*11),q=noise(x*24+5,y*24),lump=step(.17,0,Math.abs(r-R-.06)),al=Math.max(step(R+.06,R,r),lump*step(.42,.58,g)*1.0);const l=.62+.3*g+.16*lump-.34*step(R,.1,r)+.12*(q-.5);return[.5*lump*g*1.6-.6*step(R,R*.3,r)+.25*(q-.5),l,l,l,al,0]},
 snow(x,y,r,a){const R=.42+.08*noise(Math.cos(a)*2+3,Math.sin(a)*2+8),lip=step(.2,0,Math.abs(r-R-.07)),b=step(R,R*.35,r);return[.5*lip-.75*b,1-.32*b,1-.2*b,1-.04*b,Math.max(step(R+.02,R-.06,r),lip*.95),0]},
 slit(x,y,r){const w=.13*Math.pow(Math.max(0,1-x*x*1.15),.8)*(.8+.4*noise(x*9,2)),d=Math.abs(y),core=step(w*.6,w*.25,d)*(w>.015),g=noise(x*14,y*20),out=w*1.75+.05*(g-.3)*(w>.01);if(w<=0||d>out)return[0,.2,.18,.16,0,0];const l=clamp((.95-.8*core)+.15*(g-.5),0,1);return[-.25-.7*core+.2*step(w,out,d),l,l*.97,l*.93,step(out,out-.02,d),step(w*1.1,0,d)]},
 scorch(x,y,r,a){const n=noise(Math.cos(a)*5+5,Math.sin(a)*5+5)*.6+noise(Math.cos(a)*13,Math.sin(a)*13+4)*.4,R=.5+.42*n,g=noise(x*8,y*8),c=step(.36,.05,r);return[-.25*c+.12*(g-.5),.1+.1*c+.05*g,.075+.075*c+.04*g,.06+.06*c+.03*g,.93*step(R,R*.42,r)*(.8+.2*g),step(.4,.0,r)*(.5+.8*g)]},
 blast(x,y,r,a){const k=((a/TAU+1)%1)*13,i=k|0,t=Math.abs(k-i-.5)*2,L=.55+.42*hash(i,77),ray=L*(1-t*.62),g=noise(x*7+2,y*7),c=step(.34,.1,r),m=step(ray,ray*.6,r);const ash=.2*step(.12,.3,r)*step(.46,.3,r)*g;return[-.35*c+.14*(g-.5),.085+ash,.07+ash*.93,.06+ash*.86,.94*Math.max(m,step(.6,.4,r)),c*(.4+g*.8)]},
 gooA:goo(51),gooB:goo(67),
 frost(x,y,r,a){const S=TAU/6,b=Math.abs(((a+TAU)%S)-S/2),X=Math.cos(b)*r,Y=Math.sin(b)*r;let d=Y/(1.05-X)*.9;for(let i=1;i<5;i++){const o=i*.19,q=X-o,L=.36-.055*i;const t=clamp(q*.5+Y*.866,0,L);d=Math.min(d,Math.hypot(q-t*.5,Y-t*.866)/(1.15-t/L))}if(X>.93)d=9;const k=step(.04,.018,d),g=noise(x*10,y*10),u=step(.86,.3,r+.2*g);return[k*.6+g*.12,.86+.14*k,.95+.05*k,1,Math.max(k*.97,u*.5),k*.6]},
 butter(x,y,r,a){const R=.66+.14*Math.sin(a*3+1)+.07*Math.sin(a*5),p=Math.max(Math.abs(x*.92+y*.38),Math.abs(y*.92-x*.38)),q=Math.pow(Math.pow(Math.abs(x*.92+y*.38),5)+Math.pow(Math.abs(y*.92-x*.38),5),.2),pat=step(.33,.28,q),e=clamp((R-r)/.14,0,1);return[Math.max(Math.sqrt(e)*.3,pat*(.85-.2*step(.1,.3,p))),1,pat?.95:.86-.08*(1-e),pat?.68:.36,step(R,R-.03,r),0]},
 crater(x,y,r,a){const n=10,k=((a/TAU+1)%1)*n,i=k|0,R=poly(a,n,91,.62,.82),I=poly(a+.2,8,93,.28,.38),M=poly(a+.1,n,95,.47,.58),c=cracks(x,y,r,a,10,97,.72,.99),g=noise(x*10,y*10),k2=step(.02,.007,c),ring=.8*step(.017,.006,Math.min(Math.abs(r-M)+(hash(i,101)<.5?1:0),Math.abs(r-I)+(hash(i,103)<.45?1:0)));
  if(r>R)return[-.35*k2+.14*step(R+.08,R,r),...(k2>.4?[.26,.23,.21]:[.95,.94,.9]),Math.max(k2*.9,.3*step(.98,R,r)*g*1.4),0];const pl=hash(i,r<I?4:r<M?5:6),l=(.94-.3*step(R,.1,r)+.16*(pl-.5)+.08*(g-.5))*(1-.6*Math.max(k2,ring));return[-.2-.5*step(R,.05,r)+.3*(pl-.5)-.3*Math.max(k2,ring)+.08*(g-.5),l,l*.97,l*.92,1,Math.max(k2,ring,step(.25,0,r))]},
 melt(x,y,r,a){const w=.03*Math.sin(a*5+1)+.03*Math.sin(a*3),R=.46+w,lip=step(.12,0,Math.abs(r-R)),b=step(R,R*.4,r),g=noise(x*6,y*6);if(r>R+.12)return[0,.09,.075,.07,.8*step(.93,.5,r)*(.65+.5*g),0];const l=.34+.3*lip-.22*b;return[.55*lip-.7*b,l,l*.93,l*.88,1,Math.max(step(R*1.02,R*.5,r),lip*.15)]}};
const blur=(h,s)=>{const o=new Float32Array(h.length),t=s===1?CELL:1,w=11;for(let j=0;j<CELL;j++){let a=0;const at=i=>h[j*t+clamp(i,0,CELL-1)*s];for(let i=-w;i<=w;i++)a+=at(i);for(let i=0;i<CELL;i++){o[j*t+i*s]=a/(2*w+1);a+=at(i+w+1)-at(i-w)}}return o};
function atlas(){const S=CELL*4,A=new Uint8Array(S*S*4),N=new Uint8Array(S*S*4),H=new Float32Array(CELL*CELL);
 KINDS.forEach((k,c)=>{const ox=(c%4)*CELL,oy=(c>>2)*CELL,f=DRAW[k];
  for(let j=0;j<CELL;j++)for(let i=0;i<CELL;i++){const x=(i+.5)/CELL*2-1,y=(j+.5)/CELL*2-1,r=Math.hypot(x,y),v=f(x,y,r,Math.atan2(y,x)),o=((oy+j)*S+ox+i)*4,edge=step(1,.95,Math.max(Math.abs(x),Math.abs(y)));
   H[j*CELL+i]=v[0]*edge;A[o]=clamp(v[1],0,1)*255;A[o+1]=clamp(v[2],0,1)*255;A[o+2]=clamp(v[3],0,1)*255;A[o+3]=clamp(v[4],0,1)*edge*255;N[o+2]=clamp(v[5],0,1)*255}
  const soft=blur(blur(H,1),CELL);for(let j=0;j<CELL;j++)for(let i=0;i<CELL;i++)N[((oy+j)*S+ox+i)*4+3]=clamp(soft[j*CELL+i]*.5+.5,0,1)*255;   // depth for the parallax is smooth, light follows every crack
  for(let j=0;j<CELL;j++)for(let i=0;i<CELL;i++){const h=(a,b)=>H[clamp(b,0,CELL-1)*CELL+clamp(a,0,CELL-1)],nx=(h(i-1,j)-h(i+1,j))*5,ny=(h(i,j-1)-h(i,j+1))*5,l=1/Math.hypot(nx,ny,1),o=((oy+j)*S+ox+i)*4;N[o]=(nx*l*.5+.5)*255;N[o+1]=(ny*l*.5+.5)*255}});
 const T=(d,cs)=>{const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.colorSpace=cs;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
 return[T(A,THREE.SRGBColorSpace),T(N,THREE.NoColorSpace)]}

// ───────────── decal pool ─────────────
const U={uTime:{value:0}};let D=null,cur=0,now=0;
const px=new Float32Array(MAX*3),dk=new Int8Array(MAX).fill(-1),ds=new Float32Array(MAX),end=new Float32Array(MAX);
function makeDecals(scene){const g=new THREE.PlaneGeometry(1,1),[map,normalMap]=atlas(),at=(n,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a};
 const a=at('iA',4),t=at('iT',4),e=at('iG',4),lim=at('iL',4);                 // iA cell,birth,life,roughness  iT tint,drip  iG glow colour,grow time
 const m=new THREE.MeshStandardMaterial({map,normalMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;
  s.vertexShader='attribute vec4 iA,iT,iG,iL;flat varying vec4 vL;varying vec2 vQ2;uniform float uTime;varying vec4 vT;varying vec3 vG,vEye;varying vec2 vR;\n'+s.vertexShader
   .replace('#include <uv_vertex>',`#include <uv_vertex>
 vec2 cell=vec2(mod(iA.x,4.),floor(iA.x/4.));vMapUv=vNormalMapUv=(cell+.5+position.xy*.97)/4.;`)
   .replace('#include <begin_vertex>',`vL=iL;vQ2=position.xy*2.;float age=uTime-iA.y,gr=clamp(age/max(iG.w,.001),0.,1.);float pop=age>iA.z?0.:mix(.5,1.,1.-pow(1.-gr,3.));
 vec3 transformed=vec3(position.xy*pop,0.);if(position.y<0.)transformed.y-=iT.w*(1.-exp(-age*.45));
 vT=vec4(iT.rgb,1.-smoothstep(iA.z-1.6,iA.z,age));vR=vec2(iA.w,iA.x);vG=iG.rgb*exp(-age*2.2);
 mat3 iR=mat3(instanceMatrix);vec3 wp=(instanceMatrix*vec4(transformed,1.)).xyz;vEye=normalize((cameraPosition-wp)*iR);`);
  s.fragmentShader='varying vec4 vT;varying vec3 vG,vEye;varying vec2 vR,vQ2;flat varying vec4 vL;\n'+REACH+s.fragmentShader
   .replace('#include <map_fragment>',`float room=reach(vL,vQ2)-length(vQ2);if(room<=0.)discard;   // the wall ends here, so does the mark
 vec2 dUv=vMapUv,lo=floor(vMapUv*4.)/4.+.004,hi=lo+.242;vec2 vs=normalize(vEye).xy/max(vEye.z,.4)*.034;   // look into the hole
 float hh=texture2D(normalMap,dUv).a*2.-1.;dUv=clamp(vMapUv+vs*hh,lo,hi);hh=mix(hh,texture2D(normalMap,dUv).a*2.-1.,.6);dUv=clamp(vMapUv+vs*hh,lo,hi);
 vec4 dc=textureGrad(map,dUv,dFdx(vMapUv),dFdy(vMapUv));diffuseColor*=vec4(dc.rgb*vT.rgb,dc.a*vT.a*smoothstep(0.,.05,room));if(diffuseColor.a<.01)discard;float dGlow=0.;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vR.x;')
   .replace('#include <normal_fragment_maps>',`vec4 nt=textureGrad(normalMap,dUv,dFdx(vMapUv),dFdy(vMapUv));dGlow=nt.z;vec3 mapN;mapN.xy=nt.xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);`)
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vG*dGlow;')};
 D=new THREE.InstancedMesh(g,m,MAX);D.name='decals';D.frustumCulled=false;D.receiveShadow=true;D.castShadow=false;D.renderOrder=1;D.instanceMatrix.setUsage(THREE.DynamicDrawUsage);D.userData={a,t,e,lim};
 const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<MAX;i++){D.setMatrixAt(i,z);a.setXYZW(i,0,-99,0,1)}scene?.add(D)}
const V3b=V(),X=V(),Y=V(),Z=V(),P=V(),O=V(),Q=V(),W=V(),M4=new THREE.Matrix4(),col=new THREE.Color(),col2=new THREE.Color();
const DEF={chipA:[.95],chipB:[.95],dent:[.3],wood:[.85],ice:[.25],divot:[1],snow:[.9],slit:[.8],scorch:[1,1,.05],blast:[1,1,.05],gooA:[.12,.16],gooB:[.12,.16],frost:[.3,.45],butter:[.15,.12],crater:[.95],melt:[.45]};   // roughness, grow time
/** Put a mark on the world. {pos,normal,kind,size (m across)} and optionally color, along (Vector3: long axis), aspect, glow + glowPower, life, drip, merge (m: refresh a near one instead). */
export function decal(o){if(!D||!o?.pos)return -1;let kind=o.kind||'chipA';if(kind==='chip')kind=Math.random()<.5?'chipA':'chipB';if(kind==='goo')kind=Math.random()<.5?'gooA':'gooB';const c=KINDS.indexOf(kind);if(c<0)return -1;
 const {a,t,e,lim}=D.userData,life=o.life||LIFE;let size=o.size||.25;P.copy(o.pos);Z.copy(o.normal||UP);if(Z.lengthSq()<.01)Z.copy(UP);Z.normalize();
 if(o.merge){const g=c===11?10:c;for(let i=0;i<MAX;i++)if((dk[i]===c||dk[i]===g)&&end[i]>now+1.7){const q=i*3,x=P.x-px[q],y=P.y-px[q+1],z=P.z-px[q+2];if(x*x+y*y+z*z<o.merge*o.merge){       // same spot: the mark grows and stays
   if(ds[i]<size*1.6){D.getMatrixAt(i,M4);const s=1.06;ds[i]*=s;W.set(s,s,1);M4.scale(W);D.setMatrixAt(i,M4);if(ds[i]>.22){M4.extractBasis(bx,by,W);fp_.setFromMatrixPosition(M4);const q=V3b.copy(fp_);W.normalize();spread(q,W,bx.multiplyScalar(.5),by.multiplyScalar(.5));lim.setXYZW(i,...PACK);lim.needsUpdate=true}D.instanceMatrix.needsUpdate=true}a.setZ(i,now-a.getY(i)+life);a.needsUpdate=true;end[i]=now+life;return i}}}
 if(size>.55)settle(P,Z,size*.42);
 // axes: long axis if given, else upright on walls (goo runs down), random spin elsewhere
 const wall=Math.abs(Z.y)<.7,upright=wall&&(c===10||c===11||c===3);if(o.along){X.copy(o.along).addScaledVector(Z,-o.along.dot(Z));if(X.lengthSq()<.001)X.set(1,0,0).cross(Z)}else X.crossVectors(Math.abs(Z.y)>.95?W.set(0,0,-1):UP,Z);
 X.normalize();Y.crossVectors(Z,X);if(!o.along){const r=upright?rand(-.25,.25):rand(TAU);W.copy(X);X.multiplyScalar(Math.cos(r)).addScaledVector(Y,Math.sin(r));Y.crossVectors(Z,X)}
 // keep it on the wall: feel for the surface at its four sides, slide away from an edge, shrink on something narrow
 if(size>.1&&size<.7){const s=size*.34,ax=o.aspect||1;for(let k=0;k<2;k++){const A=k?Y:X,L=k?s:s*ax,p=solid(P,A,L),n=solid(P,A,-L);if(!p&&!n)size*=.55;else if(!p)P.addScaledVector(A,-L*.8);else if(!n)P.addScaledVector(A,L*.8)}}
 PACK.fill(FULL);share=1;if(size>.22){share=spread(P,Z,bx.copy(X).multiplyScalar(size*.5*(o.aspect||1)),by.copy(Y).multiplyScalar(size*.5));if(share<.05)return -1}
 const i=cur;cur=(cur+1)%MAX;lim.setXYZW(i,...PACK);P.addScaledVector(Z,.004+(i%8)*.0006);px[i*3]=P.x;px[i*3+1]=P.y;px[i*3+2]=P.z;dk[i]=c;ds[i]=size;end[i]=now+life;
 M4.makeBasis(X.multiplyScalar(size*(o.aspect||1)),Y.multiplyScalar(size),Z);M4.setPosition(P);D.setMatrixAt(i,M4);D.instanceMatrix.needsUpdate=true;
 const d=DEF[kind];a.setXYZW(i,c,now,life,o.rough??d[0]);col.set(o.color??0xffffff);const l=o.light||1;let run=o.drip??(wall&&(c===10||c===11)?rand(.12,.4):0);if(run>0){if(LIM[12]<1&&size>.22)run=0;else for(let k=0;k<3&&!solid(P,Y,-.5-run/size);k++)run=k<2?run*.4:0}            // goo runs down as far as there is wall
 t.setXYZW(i,col.r*l,col.g*l,col.b*l,run);
 if(o.glow!==undefined){col.set(o.glow).multiplyScalar(o.glowPower??5);e.setXYZW(i,col.r,col.g,col.b,d[1]||.05)}else e.setXYZW(i,0,0,0,d[1]||.05);
 const n=(i+16)%MAX;if(end[n]>now+1.6){end[n]=now+1.6;a.setZ(n,now-a.getY(n)+1.6)}              // the next ones to be reused fade out first, so nothing pops
 a.needsUpdate=t.needsUpdate=e.needsUpdate=lim.needsUpdate=true;return i}
const FULL=16777215,LIM=new Float32Array(16),PACK=[FULL,FULL,FULL,FULL],fp_=V(),bx=V(),by=V();let share=1;
/** How far does the surface really go? Feels it with short rays in 16 directions round p. x, y = the two half axes of the mark (Vector3, metres), n = normal.
 *  Fills PACK (four numbers, 16 x 6 bits) for reach() in the shader, so a mark ends where its wall ends. Returns the share of the mark that has something under it (0..1). */
export function spread(p,n,x,y,out=PACK){const lx=x.length(),ly=y.length(),S=Math.max(lx,ly),up=.09+.04*S,d=up+.06+.035*S,few=S<.3,nx=n.x,ny=n.y,nz=n.z;let sum=0,see=probe;if(!R&&!G.world?.ray){out.fill(FULL);LIM.fill(1.15);return 1}
 const on=(c,s,k)=>{fp_.set(p.x+(x.x*c+y.x*s)*k+nx*up,p.y+(x.y*c+y.y*s)*k+ny*up,p.z+(x.z*c+y.z*s)*k+nz*up);const h=see(fp_,Q.set(-nx,-ny,-nz),d);return !!h&&h.normal.x*nx+h.normal.y*ny+h.normal.z*nz>.55};
 if(R&&G.world?.ray&&!on(0,0,0))see=(o,d,m)=>G.world.ray(o,d,m);                        // on something that is not part of the level's own mesh: ask what bodies bump into
 for(let i=0;i<16;i+=few?2:1){const a=i/16*TAU,c=Math.cos(a),s=Math.sin(a),m=S>1?4:S>.3?3:2;let ok=0,bad=0;for(let j=1;j<=m;j++){const k=1.15*j/m;if(on(c,s,k)||on(c,s,k+.11/S))ok=k;else{bad=k;break}}                                   // a slit between two boards does not end a wall
  if(bad){for(let j=0;j<4;j++){const k=(ok+bad)/2;if(on(c,s,k))ok=k;else bad=k}ok=Math.max(0,ok-.012/Math.max(.05,S))}LIM[i]=bad?ok:1.15}
 if(few)for(let i=1;i<16;i+=2){const a=LIM[i-1],b=LIM[(i+1)&15];LIM[i]=a>1.14&&b>1.14?1.15:a+b>0?1.848*a*b/(a+b):0}
 for(let i=0;i<16;i++)sum+=Math.min(1,LIM[i])**2;for(let j=0;j<4;j++){let v=0;for(let k=3;k>=0;k--)v=v*64+Math.floor(LIM[j*4+k]/1.15*63+.001);out[j]=v}return sum/16}
const fa=V(),fs_=V(),ft=V();
/** A big mark lies on the wall, not on one ridge of it: turns n to the middle direction of what is within S metres and lifts p onto the highest ridge (12 cm at most). */
export function settle(p,n,S){if(!R)return;fs_.set(0,0,0);ft.set(Math.abs(n.y)>.9?1:0,Math.abs(n.y)>.9?0:1,0).cross(n).normalize();const t2=fa.crossVectors(n,ft),x=t2.x,y=t2.y,z=t2.z;let top=0,c=0;
 for(let i=0;i<9;i++){const a=i*2.4,r=S*(.12+.065*i),u=Math.cos(a)*r,v=Math.sin(a)*r;fp_.set(p.x+ft.x*u+x*v+n.x*.25,p.y+ft.y*u+y*v+n.y*.25,p.z+ft.z*u+z*v+n.z*.25);const h=probe(fp_,Q.copy(n).negate(),.45);if(!h||h.normal.dot(n)<.25)continue;c++;fs_.add(h.normal);const up=(h.point.x-p.x)*n.x+(h.point.y-p.y)*n.y+(h.point.z-p.z)*n.z;if(up<.12&&up>top)top=up}
 if(c>3){p.addScaledVector(n,top);n.copy(fs_).normalize()}}
/** GLSL: how far the mark may go in the direction of p (1 = its edge), from the four numbers of spread(). */
export const REACH=`float reach(vec4 L,vec2 p){float k=fract(atan(p.y,p.x)/6.2831853+1.)*16.;int i=int(k)&15,j=(i+1)&15;uint a=(uint(L[i>>2]+.5)>>uint(6*(i&3)))&63u,b=(uint(L[j>>2]+.5)>>uint(6*(j&3)))&63u;if((a&b)==63u)return 9.;
 float r0=float(a)*.018254,r1=float(b)*.018254,t=fract(k)*.3926991;return r0*r1*.3826834/max(1e-4,r0*sin(t)+r1*sin(.3926991-t));}\n`;
const solid=(p,A,l)=>{O.copy(p).addScaledVector(A,l).addScaledVector(Z,.08);return !!probe(O,Q.copy(Z).negate(),.16)};

// ───────────── what did we hit? one private copy of the visible level, with its materials remembered ─────────────
let R=null,rLevel=null;const ray=new THREE.Ray(),info=new Map(),hit={point:V(),normal:V(),mat:null};
const FAM={grass:'grass',dirt:'dirt',sand:'sand',snow:'snow',ice:'ice',cobble:'stone',stone:'stone',brick:'stone',plaster:'stone',marble:'stone',tiles:'stone',concrete:'stone',asphalt:'stone',rooftile:'stone',planks:'wood',woodboard:'wood',metalpanel:'metal',grate:'metal',hazard:'metal',rubber:'soft',carpet:'soft',fabric:'soft',water:'water'};
function readLevel(){const L=G.level,root=L?.root?.children?.[0];if(!root||L===rLevel)return;rLevel=L;R=null;info.clear();root.updateMatrixWorld(true);const ms=[];let n=0;
 root.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.visible&&!Array.isArray(m.material)){ms.push(m);n+=m.geometry.index?.count||m.geometry.attributes.position.count}});if(!n)return;
 const p=new Float32Array(n*3),from=[],v=V();let k=0;for(const m of ms){from.push(k/9);const q=m.geometry.attributes.position,ix=m.geometry.index,c=ix?ix.count:q.count;for(let i=0;i<c;i++){v.fromBufferAttribute(q,ix?ix.getX(i):i).applyMatrix4(m.matrixWorld);p[k++]=v.x;p[k++]=v.y;p[k++]=v.z}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));R={bvh:new MeshBVH(g,{maxLeafTris:8,strategy:0}),ix:g.index,ms,from};
 for(const m of ms){const s=m.geometry.userData.src;if(s)for(const q of s)describe(q[1]);describe(m.material)}}
function probe(o,d,max){if(!R){const h=G.world?.ray?.(o,d,max);if(!h)return null;hit.point.copy(h.point);hit.normal.copy(h.normal);hit.mat=null;return hit}
 ray.origin.copy(o);ray.direction.copy(d);const h=R.bvh.raycastFirst(ray,THREE.FrontSide,0,max);if(!h)return null;hit.point.copy(h.point);hit.normal.copy(h.face.normal);
 const f=R.ix.getX(h.faceIndex*3)/3;let a=0,b=R.from.length-1;while(a<b){const m=a+b+1>>1;R.from[m]<=f?a=m:b=m-1}const w=R.ms[a];hit.mat=(w.geometry.userData.src?wore(w,f-R.from[a]):null)||w.material;return hit}      // packed meshes remember what every triangle wore, so a red sofa gives red dust
let c1=null;const mean=new WeakMap();   // picture -> its average colour. Asking for it makes the page wait for the graphics card (one first hit froze the game for half a second), so readLevel asks for all of them behind the loading picture
function average(tex,out){const i=tex?.image;if(!i)return out;let q=mean.get(i);if(!q){q=new THREE.Color(1,1,1);mean.set(i,q);try{c1||=Object.assign(document.createElement('canvas'),{width:4,height:4}).getContext('2d',{willReadFrequently:true});c1.clearRect(0,0,4,4);c1.imageSmoothingQuality='high';c1.drawImage(i,0,0,4,4);const d=c1.getImageData(0,0,4,4).data;let r=0,g=0,b=0;for(let k=0;k<64;k+=4){r+=d[k];g+=d[k+1];b+=d[k+2]}q.setRGB(r/4080,g/4080,b/4080,THREE.SRGBColorSpace)}catch{}}return out.multiply(q)}
const shades=(c,...k)=>k.map(s=>s>1?new THREE.Color().copy(c).lerp(new THREE.Color(1,1,1),s-1).getHex():new THREE.Color().copy(c).multiplyScalar(s).getHex());
function describe(m){let r=info.get(m);if(r)return r;const c=new THREE.Color().copy(m.color||col.set(0xd8cdb8));average(m.map,c);const nm=(m.name||'').replace('surf_','');
 const fam=FAM[nm]||(m.transparent&&m.opacity<.8?'ice':m.metalness>.5?'metal':'plastic');r={fam,name:nm,color:c.getHex(),fresh:new THREE.Color().copy(c).lerp(new THREE.Color(.86,.8,.68),fam==='stone'?.35:.15).getHex(),colors:shades(c,.74,1,1.3),dust:shades(c,1.25,1.5)};info.set(m,r);return r}
const guess={};
/** Which surface is at pos? Also corrects pos/normal to the visible face (stairs collide as ramps). */
export function surfaceAt(pos,normal,outP,outN){const n=W.copy(normal||UP);if(n.lengthSq()<.01)n.copy(UP);n.normalize();const nx=n.x,ny=n.y,nz=n.z;O.copy(pos).addScaledVector(n,.24);const h=probe(O,Q.copy(n).negate(),.5);
 if(h?.mat){if(h.normal.x*nx+h.normal.y*ny+h.normal.z*nz>.5){outP?.copy(h.point);outN?.copy(h.normal)}return describe(h.mat)}
 const snowy=/Frost/i.test(G.map?.id||G.map?.name||''),k=ny>.7?(snowy?'snow':pos.y<.3?'grass':'stone'):'stone';return guess[k]||=describe({name:'surf_'+k,color:new THREE.Color({snow:0xeef5fb,grass:0x79b347,stone:0xd9cbb2}[k])})}

// ───────────── small toy fires: fat clay flames, three licks each ─────────────
let F=null,fc=0;const fp=new Float32Array(FIRES*3),fe=new Float32Array(FIRES),fs=new Float32Array(FIRES),ember={pos:V(),n:1,colors:[0xffd23c,0xff8a24],kind:'spark',size:.035,size2:0,speed:1.1,dir:UP,spread:.5,life:.7,gravity:-1.5,drag:1,stretch:1.5,jitter:.1,glow:3};let eT=0;
function makeFires(scene){const prof=[[0,0],[.1,.01],[.17,.07],[.19,.15],[.165,.27],[.11,.4],[.055,.52],[.018,.61],[0,.64]].map(p=>new THREE.Vector2(p[0],p[1])),gs=[];
 [[0,0,1,0],[.15,.06,.62,2.1],[-.13,.09,.72,4.2],[.02,-.14,.5,5.3]].forEach(([x,z,s,ph])=>{const g=new THREE.LatheGeometry(prof,12),n=g.attributes.position.count,a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=ph;a[i*2+1]=g.attributes.position.getY(i)/.64}g.setAttribute('aL',new THREE.BufferAttribute(a,2));g.scale(s,s,s).translate(x,0,z);gs.push(g)});
 const g=mergeGeometries(gs),a=new THREE.InstancedBufferAttribute(new Float32Array(FIRES*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iF',a);
 const m=new THREE.MeshBasicMaterial();m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader='attribute vec2 aL;attribute vec4 iF;uniform float uTime;varying float vH,vF;\n'+s.vertexShader.replace('#include <begin_vertex>',`float age=uTime-iF.x,k=clamp(age/iF.y,0.,1.),sz=age>iF.y?0.:smoothstep(0.,.07,k)*(1.-pow(k,3.));float t=uTime*11.+aL.x*3.+iF.z;
 vec3 transformed=position*vec3(sz*.5+.5*step(.001,sz),1.,sz*.5+.5*step(.001,sz))*step(.001,sz);transformed.y*=sz*(1.+.22*sin(t*1.3)+.12*sin(t*2.7));float b=aL.y*aL.y;transformed.xz+=vec2(sin(t-aL.y*4.),cos(t*.8-aL.y*3.))*b*.09*sz;
 vH=aL.y;vF=abs(normalize(normalMatrix*mat3(instanceMatrix)*normal).z);`);
  s.fragmentShader='varying float vH,vF;\n'+s.fragmentShader.replace('#include <map_fragment>',`float q=vH*.95+(1.-vF)*.55;vec3 f=mix(vec3(2.6,1.75,.55),vec3(2.1,.72,.06),smoothstep(.18,.62,q));f=mix(f,vec3(1.15,.13,.03),smoothstep(.62,1.15,q));diffuseColor.rgb=f;`)};
 F=new THREE.InstancedMesh(g,m,FIRES);F.name='fires';F.frustumCulled=false;F.castShadow=F.receiveShadow=false;F.userData.a=a;F.instanceMatrix.setUsage(THREE.DynamicDrawUsage);const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<FIRES;i++){F.setMatrixAt(i,z);a.setXYZW(i,-99,1,0,0)}scene?.add(F)}
/** A small fire that burns about 2 s. Fires very near an existing one feed it instead. */
export function fire(o){if(!F||!o?.pos)return;const s=o.size||.5,life=o.life||2,a=F.userData.a;
 for(let i=0;i<FIRES;i++)if(fe[i]>now+.15){const x=o.pos.x-fp[i*3],y=o.pos.y-fp[i*3+1],z=o.pos.z-fp[i*3+2];if(x*x+y*y+z*z<.14*s){if(fe[i]-now<life*.7){a.setX(i,now-life*.12);a.setY(i,life*1.12);a.needsUpdate=true;fe[i]=now+life}return}}
 const i=fc;fc=(fc+1)%FIRES,W.copy(o.normal||UP);fp[i*3]=o.pos.x+W.x*.05*s;fp[i*3+1]=o.pos.y-(W.y>.7?.02:.1*s);fp[i*3+2]=o.pos.z+W.z*.05*s;fe[i]=now+life;fs[i]=s;
 M4.makeRotationY(rand(TAU));M4.scale(X.set(s,s*rand(.85,1.2),s));M4.setPosition(fp[i*3],fp[i*3+1],fp[i*3+2]);F.setMatrixAt(i,M4);F.instanceMatrix.needsUpdate=true;a.setXYZW(i,now,life,rand(9),0);a.needsUpdate=true}

// ───────────── bits that fly off. Option objects are reused, only their numbers change ─────────────
const DIR=V(),B=(kind,o)=>({kind,pos:null,dir:DIR,n:1,colors:null,...o});
const chips=B('chunk',{size:.05,size2:.03,speed:4.2,spread:.55,life:.8,gravity:15,drag:.6,jitter:.03,bounce:true}),dust=B('puff',{size:.09,size2:.34,speed:1.5,spread:.45,life:.42,gravity:-.4,drag:4,jitter:.03}),
 spark=B('spark',{size:.035,size2:.01,speed:9,spread:.5,life:.32,gravity:13,drag:1.2,stretch:9,glow:4,bounce:true,colors:[0xfff2b8,0xffc24a,0xff8a2b]}),shard=B('shard',{size:.075,size2:.05,speed:4.4,spread:.6,life:.75,gravity:15,drag:.5,jitter:.03,bounce:true}),
 drop=B('drop',{size:.06,size2:.03,speed:3.6,spread:.7,life:.6,gravity:14,drag:.5,jitter:.03,stretch:1.6}),flash=B('glow',{size:.2,size2:.03,speed:0,spread:0,life:.09,glow:3}),ring=B('ring',{size:.08,size2:.5,speed:0,spread:0,life:.24});
const send=(o,pos,n,colors,k=1)=>{if(n<=0)return;const s=o.size,s2=o.size2,v=o.speed;o.pos=pos;o.n=Math.ceil(n);if(colors)o.colors=colors;o.size=s*k;o.size2=s2*k;o.speed=v*(.7+.3*k);burst(o);o.size=s;o.size2=s2;o.speed=v};
// ───────────── water: rings that lie on the surface, a moulded crown of water for whatever falls in, drops and foam ─────────────
/** The water this point is in (or at most `up` metres above): one of G.level.waters=[{x,z,w,d,y,deep}] (x z = middle, y = surface), or null. */
export function waterAt(p,up=0){const L=G.level?.waters;if(L)for(const w of L)if(p.y<=w.y+up&&p.y>w.y-4&&Math.abs(p.x-w.x)<w.w/2&&Math.abs(p.z-w.z)<w.d/2)return w;return null}
const RIPS=64,CROWNS=10,FOAM=[0xffffff,0xeaf8ff,0xbfe6f5];let RM=null,CM=null,rc=0,cc=0,ripEnd=0,crownEnd=0,warmW=0,warmF=3;
function makeWater(scene){const at=(g,n,k,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(k*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a},zero=new THREE.Matrix4().makeScale(0,0,0);
 const g=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),w=at(g,'iW',RIPS,4),b=at(g,'iB',RIPS,4),m=new THREE.MeshLambertMaterial({color:0xf4fbff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});       // iW birth, life, strength, seed   iB the edges of the pool: no ring on dry land
 m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader='attribute vec4 iW,iB;uniform float uTime;varying vec4 vW4,vB4;varying vec2 vP,vX;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW4=vec4((uTime-iW.x)/iW.y,iW.yzw);vB4=iB;vP=position.xz;vX=(instanceMatrix*vec4(position,1.)).xz;if(vW4.x<0.||vW4.x>1.)transformed*=0.;');
  s.fragmentShader='varying vec4 vW4,vB4;varying vec2 vP,vX;\n'+s.fragmentShader.replace('#include <map_fragment>',`if(vX.x<vB4.x||vX.y<vB4.y||vX.x>vB4.z||vX.y>vB4.w)discard;
 float k=clamp(vW4.x,0.,1.),an=atan(vP.y,vP.x),r=length(vP)*(1.+.035*sin(an*5.+vW4.w)+.02*sin(an*11.-vW4.w*2.)),f=.12+.84*(1.-(1.-k)*(1.-k)),wd=mix(.13,.035,k);
 float q=smoothstep(wd,wd*.35,abs(r-f))+.6*smoothstep(wd*.8,wd*.25,abs(r-f*.62))*step(.12,k)+.3*smoothstep(wd*.6,wd*.2,abs(r-f*.33))*step(.25,k);
 float foam=smoothstep(.55,.2,r/(f+.05))*smoothstep(.35,0.,k)*(.6+.4*sin(vP.x*31.+vW4.w)*sin(vP.y*27.));
 diffuseColor.a=min(1.,q*.85+foam*.8)*(1.-k)*vW4.z*smoothstep(1.,.93,r);if(diffuseColor.a<.01)discard;`)};
 RM=new THREE.InstancedMesh(g,m,RIPS);RM.userData={w,b};
 // the crown: a thick ring wall with nine fat fingers that shoots up, opens and falls back
 const n=54,R=7,P=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=R;j++)P.push(i/n*TAU,j/R,0);for(let i=0;i<n;i++)for(let j=0;j<R;j++){const a=i*(R+1)+j,c=a+R+1;I.push(a,a+1,c,c,a+1,c+1)}
 const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));cg.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));cg.setIndex(I);const c=at(cg,'iC',CROWNS,4),cm=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true,emissive:0x9fd8ee,emissiveIntensity:.22});   // iC birth, life, seed, -
 cm.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader='attribute vec4 iC;uniform float uTime;varying vec2 vC2;\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>','float ck=clamp((uTime-iC.x)/iC.y,0.,1.),ca=position.x,cv=position.y;vec3 objectNormal=normalize(vec3(cos(ca),.55,sin(ca)));')
   .replace('#include <begin_vertex>',`float up=ck<.32?1.-pow(1.-ck/.32,2.):1.-pow((ck-.32)/.68,2.),fi=.5+.5*sin(ca*9.+iC.z),fk=.55+.3*sin(ca*4.+iC.z*3.)*.5;
 float ch=(.42+(1.-.42)*pow(fi,1.6)*fk*1.5)*up,rr=.55+.45*ck+cv*cv*(.35+.35*ck)+.05*fi*cv;float live=step(.0001,ck)*step(ck,.9999);
 vec3 transformed=vec3(cos(ca)*rr,ch*cv*(1.25-.25*cv),sin(ca)*rr)*live;transformed.xz+=vec2(cos(ca),sin(ca))*(.08*sin(cv*3.14159));vC2=vec2(cv,ck);`);
  s.fragmentShader='varying vec2 vC2;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=mix(vec3(.42,.78,.9),vec3(1.),smoothstep(.15,.95,vC2.x));diffuseColor.a=mix(.62,.96,vC2.x)*(1.-smoothstep(.72,1.,vC2.y));')};
 CM=new THREE.InstancedMesh(cg,cm,CROWNS);CM.userData={c};
 for(const[o,N,name,ord]of[[RM,RIPS,'ripples',3],[CM,CROWNS,'crowns',4]]){o.name=name;o.frustumCulled=false;o.renderOrder=ord;o.visible=false;o.receiveShadow=false;o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<N;i++)o.setMatrixAt(i,zero);scene?.add(o)}
 for(let i=0;i<RIPS;i++)w.setX(i,-99);for(let i=0;i<RIPS;i++)w.setY(i,1);for(let i=0;i<CROWNS;i++){c.setX(i,-99);c.setY(i,1)}}
/** One set of rings on the water, `r` metres wide at the end. o: life, k strength 0..1, delay s. */
export function ripple(p,r=.6,o={}){if(!RM)return;const q=waterAt(p,.8),y=q?q.y:p.y,i=rc;rc=(rc+1)%RIPS;const life=o.life||.75,{w,b}=RM.userData,t=now+(o.delay||0);M4.makeScale(r,1,r);M4.setPosition(p.x,y+.05+(i%6)*.0015,p.z);RM.setMatrixAt(i,M4);w.setXYZW(i,t,life,o.k??.8,rand(9));
 if(q)b.setXYZW(i,q.x-q.w/2,q.z-q.d/2,q.x+q.w/2,q.z+q.d/2);else b.setXYZW(i,p.x-r,p.z-r,p.x+r,p.z+r);ripEnd=Math.max(ripEnd,t+life);RM.instanceMatrix.needsUpdate=w.needsUpdate=b.needsUpdate=true}
function crown(p,size,life){if(!CM)return;const i=cc;cc=(cc+1)%CROWNS;M4.makeRotationY(rand(TAU));M4.scale(W.set(size,size*1.15,size));M4.setPosition(p.x,p.y-.03,p.z);CM.setMatrixAt(i,M4);CM.userData.c.setXYZW(i,now,life,rand(9),0);crownEnd=Math.max(crownEnd,now+life);CM.instanceMatrix.needsUpdate=CM.userData.c.needsUpdate=true}
const drip=B('drop',{size:.085,size2:.05,speed:4.6,spread:.42,life:.75,gravity:13,drag:.4,jitter:.12,stretch:1.5}),mist=B('puff',{size:.13,size2:.42,speed:1.7,spread:.7,life:.45,gravity:.6,drag:3.4,jitter:.12});
const WP=V(),lastIn=new WeakMap();
/** Something goes into the water. speed m/s: 3 = a foot, 14 = a toy from a roof. */
export function splash(e){if(!D||!e?.pos)return;const p=e.pos,q=waterAt(p,.8),k=clamp(((e.speed||5)-2)/12,.05,1),far=G.camera?eyeDist(p):9;if(far>60||e.a&&now-(lastIn.get(e.a)??-9)<.22)return;if(e.a)lastIn.set(e.a,now);WP.set(p.x,q?q.y:p.y,p.z);const body=e.a?1:.55,s=(e.a?.scale||1)*body,b=far>30?.5:1;
 ripple(WP,(.55+1.5*k)*(.5+.5*s),{life:.7+.5*k,k:.9});if(k>.25)ripple(WP,(.4+1.1*k)*(.5+.5*s),{life:.8+.5*k,k:.7,delay:.16});if(k>.22)crown(WP,(.2+.42*k)*(.4+.6*s),.42+.3*k);
 DIR.copy(UP);if(e.a?.vel){DIR.x+=clamp(e.a.vel.x*.03,-.4,.4);DIR.z+=clamp(e.a.vel.z*.03,-.4,.4);DIR.normalize()}
 const v=drip.speed;drip.speed=v*(.55+.7*k);send(drip,WP,(5+11*k)*b,FOAM,.75+.5*k);drip.speed=v;send(mist,WP,(2+5*k)*b,FOAM,.7+.7*k)}
/** A shot into water: no mark, no chips; a ring of .9 m, eight drops, two puffs. */
function wetHit(p,n,size){ripple(p,.45*size+.1,{life:.6});DIR.copy(UP);const v=drip.speed;drip.speed=3.6;send(drip,p,8*n,FOAM,.7*size);drip.speed=v;send(mist,p,2*n,FOAM,.6*size)}
const SHREDS=[0x5f9c35,0x8cc94c,0x6b4a2c],EARTH=[0x5a3d24,0x7a5534,0x93693f],ICE=[0xffffff,0xd6f1ff,0x9adcff],WHITE=[0xffffff,0xeaf4ff],SMOKE=[0x6b625c,0x8d837b],BUTTER=[0xffd84a,0xfff0b0],GREEN=0x7ddb3c;
const pal=new Map(),tones=c=>{let p=pal.get(c);if(!p)pal.set(c,p=shades(new THREE.Color(c),.8,1,1.35));return p};
/** The plain answer of a surface to a solid hit. n = how many bits (0..1.5), p = size of the hit. */
const ANSWER={
 stone(s,pos,N,p,n){decal({pos,normal:N,kind:'chip',size:.38*p,color:s.fresh,light:1.12});send(chips,pos,6*n,s.colors,p);send(dust,pos,3*n,s.dust,p)},
 wood(s,pos,N,p,n){decal({pos,normal:N,kind:'wood',size:.38*p,color:s.fresh,light:1.35});send(shard,pos,6*n,s.colors,p);send(dust,pos,1.5*n,s.dust,p*.8)},
 metal(s,pos,N,p,n){decal({pos,normal:N,kind:'dent',size:.3*p,color:0xc9d0d8,glow:0xff7a1a,glowPower:4});send(spark,pos,9*n,spark.base,p);send(flash,pos,1,HOT,p)},
 ice(s,pos,N,p,n){decal({pos,normal:N,kind:'ice',size:.42*p,color:0xf4fbff});send(shard,pos,7*n,ICE,p);send(dust,pos,1.5*n,WHITE,p*.8)},
 grass(s,pos,N,p,n){decal({pos,normal:N,kind:'divot',size:.32*p,color:0x7a5534});send(shard,pos,6*n,SHREDS,p*.9);send(chips,pos,4*n,EARTH,p*.9)},
 dirt(s,pos,N,p,n){decal({pos,normal:N,kind:'divot',size:.34*p,color:s.colors[1],light:.8});send(chips,pos,6*n,s.colors,p*.9);send(dust,pos,3*n,s.dust,p*1.1)},
 sand(s,pos,N,p,n){decal({pos,normal:N,kind:'divot',size:.36*p,color:s.colors[1],light:.95});send(dust,pos,4*n,s.dust,p*1.2);send(chips,pos,4*n,s.colors,p*.6)},
 snow(s,pos,N,p,n){decal({pos,normal:N,kind:'snow',size:.4*p,color:s.colors[1],light:1.05});send(dust,pos,4*n,WHITE,p*1.35);send(chips,pos,5*n,WHITE,p)},
 soft(s,pos,N,p,n){decal({pos,normal:N,kind:'slit',size:.24*p,aspect:1,color:s.colors[1],light:.8});send(chips,pos,3*n,s.colors,p*.8);send(dust,pos,2*n,s.dust,p)},
 water(s,pos,N,p,n){wetHit(pos,n,clamp(p,.6,1.5))},
 plastic(s,pos,N,p,n){decal({pos,normal:N,kind:'chip',size:.24*p,color:s.fresh,light:1.3,rough:.5});send(chips,pos,6*n,s.colors,p);send(ring,pos,1,s.dust,p*.7)}};
spark.base=spark.colors;const HOT=[0xffe9a8];
/** What a weapon leaves behind, whatever it hits: solid | burn | frost | goo | butter | arc | melt | cut | crater */
const NAMED={PopcornSMG:'butter',GumballCannon:'gum',BananaBlaster:'goo',Sticky:'goo',Zapper:'arc',StormStaff:'arc',RayGun:'melt',PlasmaRifle:'melt',PewPistol:'melt',Twins:'melt',Vortex:'melt',LaserKatana:'sear',ThrowingKnives:'cut',Spear:'cut',Ripper:'saw',WarHammer:'crater',PirateCannon:'crater',FrostStaff:'frost',FlameStaff:'burn',Flamethrower:'burn'};
const GUM=[0xef4b3f,0x4db8ff,0xffd84a,0x9bd63c,0xff7fb6,0xff9130];
const wk=new Map();
function answerOf(d){let k=wk.get(d);if(k)return k;const p=d?.proj||{};k=NAMED[d?.id]||(p.frost?'frost':p.burn||p.kind==='flame'?'burn':p.kind==='chain'||p.chain?'arc':p.sticky?'goo':p.kind==='bolt'?'melt':p.kind==='disc'?'saw':d?.melee||p.kind==='melee'?(d?.melee?.style==='slam'?'crater':'cut'):'solid');if(d)wk.set(d,k);return k}
const I=V(),pos=V(),N=V(),AL=V();let load=0;const FLEW=/ball|bolt|rocket|disc/;
function onImpact(e){if(!D||!e?.pos)return;const d=e.def||e.a?.weapon?.def,st=e.a?.stats;N.copy(e.normal||UP);if(N.lengthSq()<.01)N.copy(UP);N.normalize();pos.copy(e.pos);
 const pool=waterAt(pos,-.03),s=surfaceAt(e.pos,N,pos,N),own=!!d&&(d.cls==='melee'||!!d.melee),knife=e.melee&&!own,kind=knife?'cut':answerOf(d),mine=e.a?.isMe,dist=G.camera?eyeDist(pos):10,pel=!e.melee&&(d?.pellets||1)>2;
 // incoming direction, so bits spray back the right way
 if(e.dir)I.copy(e.dir);else if(e.a?.pos)I.set(pos.x-e.a.pos.x,pos.y-e.a.pos.y-(e.a.eye||1.4),pos.z-e.a.pos.z);else I.copy(N).negate();I.normalize();DIR.copy(I).addScaledVector(N,-2*I.dot(N)).multiplyScalar(.55).add(N).normalize();
 let p=knife?1:clamp(Math.sqrt((d?.damage||22)/24),.72,2)*(pel?.8:1)*(d?.rpm>700?.85:1)*Math.sqrt(st?.size||1);p=clamp(p,.5,2.6);
 load=Math.min(load+1,30);dust.opacity=mine?.6:1;dust.size2=mine?.27:.34;flash.size=mine?.15:.2;   // your own dust sits right on your aim: thinner, so you still see what you shot at
 let n=(mine?1:.7)*(pel?.55:1)*(dist>40?.35:dist>22?.65:1)*(load>12?.5:1)*(G.Z?.on?.7:1);              // fewer bits when far away or very busy
 const c=d?.proj?.color??0xffb52e,T=tones(c),A=ANSWER[s.fam]||ANSWER.stone,big=!e.melee&&((d?.proj?.explode||0)>.9||st?.explode>.9);
 if(pool||s.fam==='water'){                                                                                            // the surface answers, not the tiles below it: where the shot went in. What flew there has splashed already (combat.js)
  if(pool){if(FLEW.test(d?.proj?.kind)&&!e.melee)return;const t=I.y<-.05?Math.min((pool.y-pos.y)/-I.y,6):0;pos.addScaledVector(I,-t);pos.y=pool.y;pos.x=clamp(pos.x,pool.x-pool.w/2+.05,pool.x+pool.w/2-.05);pos.z=clamp(pos.z,pool.z-pool.d/2+.05,pool.z+pool.d/2-.05)}
  wetHit(pos,n,clamp(p,.6,1.5));if(kind==='burn')send(dust,pos,3*n,WHITE,1.5);else if(kind==='arc'||kind==='melt')send(spark,pos,4*n,T,p*.8);return}
 if(big&&kind!=='goo'){send(chips,pos,4*n,s.colors,p);return}                                                       // the explosion makes its own mark
 switch(kind){
 case'solid':A(s,pos,N,p,n);break;
 case'melt':decal({pos,normal:N,kind:'melt',size:.32*p,color:s.fresh,light:1.3,glow:c,glowPower:7});send(spark,pos,5*n,T,p*.9);send(flash,pos,1,T,p*1.2);send(s.fam==='snow'?dust:chips,pos,4*n,s.fam==='snow'?WHITE:s.colors,p*.8);break;
 case'arc':decal({pos,normal:N,kind:'scorch',size:.42*p,glow:c,glowPower:9});send(spark,pos,8*n,T,p);send(flash,pos,1,T,p*1.4);send(chips,pos,2*n,s.colors,p*.7);break;
 case'burn':decal({pos,normal:N,kind:'scorch',size:.7*p,glow:0xff5a14,glowPower:3,merge:.4});if(s.fam!=='ice'&&s.fam!=='snow')fire({pos,normal:N,size:clamp(.5*p,.35,.85)});else send(dust,pos,3*n,WHITE,1.2);break;
 case'frost':decal({pos,normal:N,kind:'frost',size:.8*p,color:0xe6f7ff,merge:.22});send(shard,pos,6*n,ICE,p);send(dust,pos,3*n,WHITE,p);break;
 case'goo':decal({pos,normal:N,kind:'goo',size:.42*p,color:c,merge:.12});send(drop,pos,7*n,T,p);break;
 case'gum':{const g=pick(GUM);decal({pos,normal:N,kind:'goo',size:.24*p,color:g,drip:0});send(drop,pos,4*n,tones(g),p*.8);send(ring,pos,1,tones(g),p*.5);break}
 case'butter':decal({pos,normal:N,kind:'butter',size:.26*p,merge:.09});send(drop,pos,3*n,BUTTER,p*.7);send(dust,pos,1,BUTTER,p*.5);break;
 case'cut':case'sear':case'saw':{const long=kind==='cut'?(e.melee?1.5:1):kind==='saw'?1.8:2.2,slash=own||e.melee,sz=kind==='saw'?.4:slash?.34:.26;AL.crossVectors(N,UP);if(AL.lengthSq()<.05)AL.copy(I);AL.normalize();if(slash)AL.addScaledVector(X.crossVectors(N,AL),rand(.35,1)*(Math.random()<.5?-1:1));
  decal({pos,normal:N,kind:'slit',size:sz*clamp(p,.8,1.3),aspect:long,along:AL,color:s.fam==='metal'?0xc9d0d8:s.fresh,light:1.2,glow:kind==='sear'?c:s.fam==='metal'||kind==='saw'?0xff7a1a:undefined,glowPower:kind==='sear'?9:4});
  if(s.fam==='metal'||kind!=='cut')send(spark,pos,8*n,kind==='sear'?T:spark.base,p);send(s.fam==='wood'||s.fam==='ice'?shard:chips,pos,5*n,s.colors,p*.8);send(dust,pos,1.5*n,s.dust,.8);break}
 case'crater':decal({pos,normal:N,kind:s.fam==='snow'?'snow':s.fam==='metal'?'dent':'crater',merge:.5,size:clamp(.75*p,.7,1.5),color:s.fresh,light:1.1});send(chips,pos,14*n,s.colors,1.7);send(dust,pos,6*n,s.dust,1.8);send(ring,pos,1,s.dust,2);if(s.fam==='metal')send(spark,pos,12*n,spark.base,1.4)}
 // power-up cards show in the mark too
 if(st&&kind!=='frost'&&st.frost>0){decal({pos,normal:N,kind:'frost',size:.42*p,color:0xe6f7ff,merge:.2});send(dust,pos,1,WHITE,p*.6)}
 if(st&&kind!=='goo'&&st.poison>0){decal({pos,normal:N,kind:'goo',size:.24*p,color:GREEN,merge:.12});send(drop,pos,3*n,tones(GREEN),p*.8)}
 if(st&&kind!=='burn'&&st.burn>0&&s.fam!=='snow'&&s.fam!=='ice')fire({pos,normal:N,size:.32,life:1.6})}
function onBounce(e){if(!D||!e?.pos)return;N.copy(e.normal||UP).normalize();pos.copy(e.pos);const s=surfaceAt(e.pos,N,pos,N),d=e.def,k=answerOf(d);DIR.copy(N);load=Math.min(load+1,30);
 if(waterAt(pos,-.03))return;if(s.fam==='water'){wetHit(pos,.7,.9);return}
 const g=k==='gum'?pick(GUM):d?.proj?.color??0xffb52e;send(ring,pos,1,k==='saw'?HOT:tones(g),.9);if(k==='saw'){AL.crossVectors(N,UP);if(AL.lengthSq()<.05)AL.set(1,0,0);decal({pos,normal:N,kind:'slit',size:.36,aspect:1.7,along:AL,color:s.fresh,light:1.2,glow:0xff7a1a,glowPower:4});send(spark,pos,8,spark.base,1)}
 else if(k==='goo'||k==='gum'||k==='butter')decal({pos,normal:N,kind:k==='butter'?'butter':'goo',size:.17,color:k==='butter'?0xffffff:g,drip:0,merge:.08});else ANSWER[s.fam]?.(s,pos,N,.6,.5);
 send(dust,pos,2,s.dust,.7)}
function onExplode(e){const p=e.def?.proj;if(D&&e?.pos&&!e.wave&&(e.r||0)>=1){const q=waterAt(e.pos,e.r*.35);if(q){O.set(e.pos.x,q.y,e.pos.z);splash({pos:O.clone(),speed:14});ripple(O,Math.min(e.r*1.15,4.5),{life:1.1,k:1});DIR.copy(UP);const v=drip.speed;drip.speed=9;send(drip,O,16,FOAM,1.5);drip.speed=v;return}}
 if(!D||!e?.pos||!e.def||e.wave||(e.r||0)<1.2||p?.frost||p?.pull||p?.sticky||e.kind==='frost')return;
 // a hammer cracks the ground under it; a hot blast leaves a few flames on the ground around it
 if(e.def.cls==='melee'||p?.kind==='melee'){const h=probe(O.copy(e.pos).setY(e.pos.y+.6),Q.set(0,-1,0),2.4);if(h)onSlam({pos:h.point,size:1.5});return}
 const n=Math.min(G.Z?.on?2:5,1+(e.r|0)),a0=rand(TAU);for(let i=0;i<n;i++){const a=a0+i/n*TAU+rand(-.4,.4),r=e.r*rand(.2,.5);O.set(e.pos.x+Math.cos(a)*r,e.pos.y+.7,e.pos.z+Math.sin(a)*r);const h=probe(O,Q.set(0,-1,0),2.6);if(h)fire({pos:h.point,normal:h.normal,size:rand(.35,.7),life:rand(1.4,2.2)})}}
function onSlam(e){const q=e?.pos||e?.a?.pos;if(!D||!q)return;if(waterAt(q)){splash({pos:q,speed:14,a:e.a});ripple(q,4,{life:1.1,k:1});return}const s=surfaceAt(q,UP,pos.copy(q),N.copy(UP));DIR.copy(UP);decal({pos,normal:N,kind:s.fam==='snow'?'snow':'crater',merge:.7,size:e.size||2,color:s.fresh,light:1.1})}                                              // rocks and dust of the slam: fx/trails.js
export function clear(){if(!D)return;const a=D.userData.a,f=F.userData.a;for(let i=0;i<MAX;i++){a.setXYZW(i,0,-99,0,1);dk[i]=-1;end[i]=0}for(let i=0;i<FIRES;i++){f.setXYZW(i,-99,1,0,0);fe[i]=0}a.needsUpdate=f.needsUpdate=true;ripEnd=crownEnd=0;const w=RM.userData.w,c=CM.userData.c;for(let i=0;i<RIPS;i++)w.setX(i,-99);for(let i=0;i<CROWNS;i++)c.setX(i,-99);w.needsUpdate=c.needsUpdate=true}
export function init(scene){makeDecals(scene);makeFires(scene);makeWater(scene);bus.on('impact',onImpact);bus.on('bounce',onBounce);bus.on('explode',onExplode);bus.on('slam',onSlam);bus.on('splash',splash);bus.on('levelready',()=>{clear();readLevel();warmF=3;warmW=G.level?.waters?.length?3:0})}
export function update(dt){now+=dt;U.uTime.value=now;if(F){let on=warmF>0;if(on)warmF--;for(let i=0;i<FIRES&&!on;i++)on=fe[i]>now;F.visible=on}if(RM){const w=warmW>0;if(w)warmW--;RM.visible=w||now<ripEnd;CM.visible=w||now<crownEnd}load=Math.max(0,load-dt*60);eT-=dt;if(eT<=0){eT=.09;let k=0;for(let i=0;i<FIRES&&k<4;i++)if(fe[i]>now+.4&&Math.random()<.35){k++;ember.pos.set(fp[i*3],fp[i*3+1]+.2*fs[i],fp[i*3+2]);ember.jitter=.12*fs[i];burst(ember)}}}
