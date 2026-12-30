// Projectiles you can see: glowing dashes, toy models, ribbons, rolling clay flames, lightning, the void orb, and the look every shot card adds.
// Everything is drawn from four pooled batches (dashes, ribbons, lobes, instanced models), so a hundred shots cost a handful of draw calls.
import * as THREE from 'three';import * as K from '../kit.js';import {bus,clamp,lerp,TAU} from '../util.js';import {G} from '../game/state.js';import {WEAPONS} from '../weapons/index.js';import {sides,eyeDist,level,EYE_GLSL,eyeUniform} from './particles.js';
const {C,mesh,group}=K,V=()=>new THREE.Vector3(),a=V(),b=V(),c=V(),dir=V(),side=V(),upv=V(),Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1),FWD=new THREE.Vector3(0,0,-1);
const q=new THREE.Quaternion(),q2=new THREE.Quaternion(),M=new THREE.Matrix4(),S=V(),P0=V();
let scene=null,T=0,combat=null,vm=null,D,R,L,sunDir=new THREE.Vector3(.5,.75,.4).normalize();
const RN=Float32Array.from({length:1024},()=>Math.random()*2-1),rn=i=>RN[i&1023],R01=Math.random;
const cols=new Map(),col=h=>{let x=cols.get(h);if(!x)cols.set(h,x=new THREE.Color(h));return x};     // hex -> linear colour, cached
const FIRE=col(0xff8a1c),ICE=col(0x45b8ff),TOX=col(0x62c81c),SPARK=col(0x3c9bff),AMBER=col(C.amber),CREAM=col(0xffe9cf),VOID=col(0xa46bff),DARK=col(0x2c0d55),WHITE=col(0xffffff),STEEL=col(0xb4dcff),PINK=col(C.pink);
const puffs=o=>G.fx.particles?.burst?.(o);

// ---------------------------------------------------------------- batches
const PREMUL={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide};   // solid where alpha is 1, pure light where it is 0
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const dyn=(n,s)=>{const x=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);x.setUsage(THREE.DynamicDrawUsage);return x};
/** Dashes: camera-facing capsules with a white-hot middle, a saturated shell and a soft halo. Tail = head gives a round glow. */
function dashes(N){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 const A=['iA','iB','iC','iD'].map(k=>{const x=dyn(N,4);g.setAttribute(k,x);return x});
 const m=new THREE.ShaderMaterial({...PREMUL,uniforms:{t:{value:0}},vertexShader:`attribute vec4 iA,iB,iC,iD;varying vec2 q;varying vec4 col;varying vec4 k;varying float len;
  void main(){vec3 h=(viewMatrix*vec4(iA.xyz,1.)).xyz,t=(viewMatrix*vec4(iB.xyz,1.)).xyz;const float n=-.06;
   if(h.z>n&&t.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}
   if(t.z>n)t=mix(h,t,(n-h.z)/(t.z-h.z));if(h.z>n)h=mix(t,h,(n-t.z)/(h.z-t.z));
   float rh=max(iA.w,-h.z*.0021),rt=max(iB.w,-t.z*.0015);                     // never thinner than about a pixel and a half
   vec2 d=h.xy/-h.z-t.xy/-t.z;float l=length(d);vec2 u=l>1e-5?d/l:vec2(1.,0.),w=vec2(-u.y,u.x);const float H=3.2;
   bool e=position.x>0.;vec3 p=e?h:t;float r=rh;len=l*.5*(-h.z-t.z)/rh;p.xy+=(u*position.x+w*position.y)*r*H;
   q=vec2(e?len+H:-H,position.y*H);col=iC;k=vec4(iD.xyz,rt/rh);gl_Position=projectionMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float t;varying vec2 q;varying vec4 col;varying vec4 k;varying float len;
  void main(){float s=clamp(q.x,0.,len),h=len>.05?s/len:1.,tp=mix(k.w,1.,smoothstep(0.,.85,h));
   float d=length(vec2(q.x-s,q.y))/max(tp,.05);if(len>.5)d+=.07*sin(q.x*2.1-t*38.+k.z*6.)*(1.-h);
   float body=smoothstep(1.,.84,d)*col.a,hot=smoothstep(.56,.2,d),tail=len>.6?smoothstep(0.,.5,h):1.;
   float o=length(vec2(q.x-s,q.y)),halo=pow(max(0.,1.-o/3.2),2.6)*k.x*mix(.25,1.,tail);
   vec3 C=max(mix(vec3(dot(col.rgb,vec3(.3,.55,.15))),col.rgb,1.3),0.),shell=C*mix(1.35,.7,smoothstep(.6,1.,d)),white=mix(col.rgb,vec3(1.),.75)*k.y;hot*=mix(.35,1.,h);
   float A=body*tail;gl_FragColor=vec4(mix(shell,white,hot)*A+C*halo*(1.-A*.6),A);${OUT}}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;let n=0;
 return{o,begin(){n=0},
  /** head, tail, head radius, tail radius, colour, halo strength, heat of the middle, body alpha */
  add(h,t,r,r2,c,halo=.5,hot=3,body=1,seed=0){if(n>=N)return;const i=n++*4;let a=A[0].array;a[i]=h.x;a[i+1]=h.y;a[i+2]=h.z;a[i+3]=r;a=A[1].array;a[i]=t.x;a[i+1]=t.y;a[i+2]=t.z;a[i+3]=r2;a=A[2].array;a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b;a[i+3]=body;a=A[3].array;a[i]=halo;a[i+1]=hot;a[i+2]=seed;a[i+3]=0},
  end(){g.instanceCount=n;o.visible=n>0;m.uniforms.t.value=T;for(const x of A){x.clearUpdateRanges();x.addUpdateRange(0,n*4);x.needsUpdate=true}}}}
/** Ribbons: strips that turn to the camera. style 1 = energy (white middle, glowing rim), 0 = soft toy streamer. */
function ribbons(N){const g=new THREE.BufferGeometry(),at=(k,s)=>{const x=new THREE.BufferAttribute(new Float32Array(N*s),s);x.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,x);return x};
 const p=at('position',3),tn=at('tan',4),cl=at('color',4),st=at('st',3),ix=new THREE.BufferAttribute(new Uint16Array(N*3),1);ix.setUsage(THREE.DynamicDrawUsage);g.setIndex(ix);
 const m=new THREE.ShaderMaterial({...PREMUL,vertexColors:false,uniforms:{uEye:eyeUniform},vertexShader:`attribute vec4 tan,color;attribute vec3 st;${EYE_GLSL}varying vec4 c;varying vec2 v;
  void main(){if(away(st.z)){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 w=cross(normalize(tan.xyz),normalize(cameraPosition-position));float l=length(w);w=l>1e-3?w/l:vec3(0.,1.,0.);float dz=-(viewMatrix*vec4(position,1.)).z;
   c=color;v=st.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position+w*st.x*clamp(tan.w,dz*.0016,max(dz,.05)*.03),1.);}`,
  fragmentShader:`varying vec4 c;varying vec2 v;vec3 rich(vec3 a){return max(mix(vec3(dot(a,vec3(.3,.55,.15))),a,1.4),0.);}void main(){vec3 C=rich(c.rgb);float d=abs(v.x);float b=smoothstep(.6,.44,d),k=smoothstep(.26,.05,d),h=pow(1.-d,2.2);
   vec3 e=mix(C,mix(c.rgb,vec3(1.),.7)*2.6,k*smoothstep(.15,.8,c.a))*b+C*h*.6*(1.-b);float s=smoothstep(1.,.55,d);vec3 f=c.rgb*mix(.82,1.12,smoothstep(.9,.1,d))*s;
   gl_FragColor=mix(vec4(f,s),vec4(e,b),v.y)*c.a;${OUT}}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=5;let n=0,j=0;const all=[p,tn,cl,st,ix];
 return{o,eye:0,   // eye = whose picture the next strips are for (particles.js)
 begin(){n=j=0},
  /** Q = flat xyz points, k of them; W half widths, A alphas (arrays) ; the tangent comes from the neighbours */
  strip(Q,k,W,Al,c,style){if(k<2||n+k*2>N)return;for(let i=0;i<k;i++){const e=i*3,f=Math.max(0,i-1)*3,h=Math.min(k-1,i+1)*3;
   for(let s=-1;s<2;s+=2){const v=n+i*2+(s>0?1:0);p.array[v*3]=Q[e];p.array[v*3+1]=Q[e+1];p.array[v*3+2]=Q[e+2];const t=v*4;tn.array[t]=Q[h]-Q[f]+1e-6;tn.array[t+1]=Q[h+1]-Q[f+1];tn.array[t+2]=Q[h+2]-Q[f+2];tn.array[t+3]=W[i];cl.array[t]=c.r;cl.array[t+1]=c.g;cl.array[t+2]=c.b;cl.array[t+3]=Al[i];st.array[v*3]=s;st.array[v*3+1]=style;st.array[v*3+2]=this.eye}
   if(i<k-1){const v=n+i*2;ix.array[j++]=v;ix.array[j++]=v+1;ix.array[j++]=v+2;ix.array[j++]=v+2;ix.array[j++]=v+1;ix.array[j++]=v+3}}n+=k*2},
  end(){g.setDrawRange(0,j);o.visible=j>0;for(const x of all){x.clearUpdateRanges();x.addUpdateRange(0,x===ix?j:n*x.itemSize);x.needsUpdate=true}}}}
/** Lobes: solid rolling blobs. type 0 = clay flame (white-yellow heart, orange, dark red skin, burns away in holes), 1 = lit clay smoke, 2 = shiny goo. */
function lobes(N){const base=new THREE.IcosahedronGeometry(1,4),g=new THREE.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);
 const A=['iA','iB','iC','iD'].map(k=>{const x=dyn(N,4);g.setAttribute(k,x);return x});
 const noise=`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
 const m=new THREE.ShaderMaterial({uniforms:{sun:{value:sunDir}},vertexShader:`attribute vec4 iA,iB,iC,iD;varying vec3 nrm,vp,lp;varying vec3 cl;varying float age,ty,sd;${noise}
  float f(vec3 n){vec3 p=n*1.7+vec3(iD.x*9.1,iD.x*5.3-age*2.4,iD.x);bool fl=iD.y<.5;return fl?1.+(ns(p)-.42)*.95+(ns(p*2.1)-.5)*.16:1.+(ns(p*.8)-.42)*.5+(ns(p*1.5)-.5)*.16;}
  void main(){age=iC.w;ty=iD.y;sd=iD.x;cl=iC.rgb;vec3 n=normalize(position),t=normalize(cross(n,vec3(.31,.9,.29))),u=cross(n,t);const float e=.16;
   vec3 p=n*f(n),pa=normalize(n+t*e),pb=normalize(n+u*e);pa*=f(pa);pb*=f(pb);vec3 N=normalize(cross(pa-p,pb-p));if(dot(N,n)<0.)N=-N;
   vec3 z=normalize(iB.xyz),x=normalize(cross(abs(z.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.),z)),y=cross(z,x);mat3 B=mat3(x,y,z);   // z = direction of flight: stretched along it
   vec3 s=vec3(1.,1.,iB.w);lp=p;nrm=B*(N/s);vec4 w=vec4(iA.xyz+B*(p*s)*iA.w,1.);vp=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 sun;varying vec3 nrm,vp,lp;varying vec3 cl;varying float age,ty,sd;${noise}
  void main(){vec3 n=normalize(nrm),v=normalize(vp);float fc=clamp(dot(n,v),0.,1.),d=ns(lp*2.1+sd*7.)*.75+ns(lp*4.2-sd*3.)*.25,cut=smoothstep(.45,1.,age)*.86+.02;
   if(d<cut)discard;vec3 c;float l=max(dot(n,sun)*.75+.25,0.);
   if(ty<.5){float h=fc*1.02+(d-.5)*.55-age*1.05+.1;h-=smoothstep(.1,.0,d-cut)*.25*step(.4,age);
    vec3 dk=cl*vec3(.42,.12,.12)+vec3(.02,.004,.004),md=cl*vec3(1.25,.62,.6),br=cl*vec3(1.9,1.55,1.2)+vec3(.1,.06,.02),wh=mix(cl,vec3(1.,.93,.72),.8)*3.3;
    c=mix(dk,md,smoothstep(-.28,.02,h));c=mix(c,br,smoothstep(.32,.62,h));c=mix(c,wh,smoothstep(.85,1.2,h));}
   else if(ty<1.5){c=cl*(vec3(.62,.6,.66)*(.7+.3*n.y)+vec3(1.3,1.05,.8)*l);c+=cl*pow(1.-fc,2.5)*.45;c=mix(c,vec3(1.5,.6,.16),smoothstep(.3,0.,age)*.8);}
   else{c=cl*(.45+.9*l+.35*pow(1.-fc,2.));c+=vec3(1.3)*pow(max(dot(reflect(-sun,n),v),0.),38.);}
   gl_FragColor=vec4(c,1.);${OUT}}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;const F=N*20,B=new Float32Array(F);let n=0;   // per lobe: 0-2 pos,3-5 vel,6 age,7 life,8 size0,9 size1,10 type,11 seed,12-14 colour,15 drag,16 lift,17 stretch,18 metres left before a wall
 return{o,
  add(p,v,life,s0,s1,type,c,drag=2,lift=0,stretch=0,stop=1e9){if(n>=N){B.copyWithin(0,20,F);n--}const i=n++*20;B[i]=p.x;B[i+1]=p.y;B[i+2]=p.z;B[i+3]=v.x;B[i+4]=v.y;B[i+5]=v.z;B[i+6]=0;B[i+7]=life;B[i+8]=s0;B[i+9]=s1;B[i+10]=type;B[i+11]=R01()*20;B[i+12]=c.r;B[i+13]=c.g;B[i+14]=c.b;B[i+15]=drag;B[i+16]=lift;B[i+17]=stretch;B[i+18]=stop},
  update(dt){let w=0;for(let r=0;r<n;r++){const i=r*20;B[i+6]+=dt;if(B[i+6]>=B[i+7])continue;const k=Math.exp(-B[i+15]*dt);let vx=B[i+3]*k,vy=B[i+4]*k+B[i+16]*dt,vz=B[i+5]*k,sp=Math.hypot(vx,vy,vz);
    if((B[i+18]-=sp*dt)<0){vx=-vx*.12+rn(r*3+(T*60|0))*sp*.3;vy=Math.abs(vy)*.2+R01()*sp*.25;vz=-vz*.12+rn(r*7+(T*60|0))*sp*.3;B[i+18]=1e9;B[i+15]=5;sp*=.3}   // splashes off the wall it meets
    B[i+3]=vx;B[i+4]=vy;B[i+5]=vz;B[i]+=vx*dt;B[i+1]+=vy*dt;B[i+2]+=vz*dt;if(w!==r)B.copyWithin(w*20,i,i+20);
    const u=B[w*20+6]/B[w*20+7],e=w*20,o4=w*4,s=lerp(B[e+8],B[e+9],1-(1-u)*(1-u))*(u>.75?1-(u-.75)*1.2:1),q=B[e+17];
    A[0].array[o4]=B[e];A[0].array[o4+1]=B[e+1];A[0].array[o4+2]=B[e+2];A[0].array[o4+3]=s;const z=sp>.01?1/sp:0;A[1].array[o4]=vx*z;A[1].array[o4+1]=z?vy*z:1;A[1].array[o4+2]=vz*z;A[1].array[o4+3]=1+q*Math.min(1,sp*.05);
    A[2].array[o4]=B[e+12];A[2].array[o4+1]=B[e+13];A[2].array[o4+2]=B[e+14];A[2].array[o4+3]=u;A[3].array[o4]=B[e+11];A[3].array[o4+1]=B[e+10];w++}
   n=w;g.instanceCount=n;o.visible=n>0;for(const x of A){x.clearUpdateRanges();x.addUpdateRange(0,n*4);x.needsUpdate=true}}}}
/** A toy model drawn many times: each material of the model becomes one instanced mesh. */
class Pool{constructor(g,N=64,shade=true){this.N=N;this.n=0;this.parts=[];this.nose=-new THREE.Box3().setFromObject(g).min.z;const add=o=>{o.updateMatrix();o.children.forEach(add);if(!o.isMesh||o.isInstancedMesh)return;let w=o.matrix.clone();for(let p=o.parent;p&&p!==root;p=p.parent)w.premultiply(p.matrix);const geo=o.geometry.clone().applyMatrix4(w);
   const m=new THREE.InstancedMesh(geo,o.material,N);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=shade&&!o.material.transparent&&!(o.material.emissiveIntensity>1&&o.material.emissive?.getHex());m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.parts.push(m);scene.add(m)};
   const root=K.bake(g instanceof THREE.Group?g:group(g));root.children.forEach(add);pools.push(this)}
 put(m){if(this.n<this.N){const i=this.n++;for(const p of this.parts)p.setMatrixAt(i,m)}}
 end(){for(const p of this.parts){p.count=this.n;p.visible=this.n>0;if(this.n){p.instanceMatrix.clearUpdateRanges();p.instanceMatrix.addUpdateRange(0,this.n*16);p.instanceMatrix.needsUpdate=true}}this.n=0}}
const pools=[],models=new Map();

// ---------------------------------------------------------------- toy parts
const plain={   // used when a weapon brings no model of its own
 ball(r,c){return group(mesh(K.ball(r),K.plastic(c)),mesh(K.torus(r*.97,r*.13),K.plastic(C.cream),0,0,0,Math.PI/2),mesh(K.cyl(r*.3,r*.3,r*.2),K.metal(C.gold),0,r*.94,0))},
 rocket(r,c){return group(mesh(K.lathe([[0,-r*4.6],[r*.55,-r*3.9],[r,-r*2.6],[r*1.05,-r*1.6]]),K.plastic(c),0,0,0,Math.PI/2),mesh(K.cylZ(r,r*.95,r*3.8),K.plastic(C.cream),0,0,r*.3),mesh(K.torus(r*1.02,r*.14),K.metal(C.gold),0,0,-r*1.6),mesh(K.torus(r,r*.12),K.plastic(c),0,0,r*1.3),mesh(K.cylZ(r*.6,r*.95,r*.8),K.metal(C.charcoal),0,0,r*2.6),
  [0,1,2,3].map(i=>{const f=mesh(K.extrude([[0,0],[r*1.3,-r*.9],[r*1.3,-r*1.9],[0,-r*1.6]],r*.16,r*.06),K.plastic(c));const p=group(f);f.rotation.x=-Math.PI/2;f.position.set(r*.8,0,r*.6);p.rotation.z=i*Math.PI/2+.78;return p}))},
 disc(r,c){const s=new THREE.Shape();for(let i=0;i<14;i++){const t=i/14*TAU,u=(i+.62)/14*TAU;s[i?'lineTo':'moveTo'](Math.cos(t)*r*.8,Math.sin(t)*r*.8);s.lineTo(Math.cos(u)*r*1.05,Math.sin(u)*r*1.05)}s.closePath();return group(mesh(K.extrude(s,r*.09,r*.03),K.metal(),0,0,0,Math.PI/2),mesh(K.cyl(r*.42,r*.46,r*.24),K.plastic(c)),mesh(K.cyl(r*.14,r*.14,r*.3),K.metal(C.gold)),mesh(K.torus(r*.62,r*.05),K.plastic(c),0,r*.04,0,Math.PI/2))}};
const ring3=f=>[0,1,2].map(i=>{const p=group(f());p.rotation.z=i/3*TAU;return p});
/** What the shot cards bolt onto a shot; made for a radius of 1, flying toward -Z. */
const hoop=(R0,r)=>new THREE.TorusGeometry(R0,r,7,20);
const DECO={
 boom:()=>group(mesh(K.lathe([[0,-2.5],[.45,-2.2],[.95,-1.35],[1.12,-.5]],16),K.plastic(C.red),0,0,0,Math.PI/2),mesh(hoop(1.1,.2),K.plastic(C.cream),0,0,-.5),mesh(K.cylZ(.2,.24,.5,12),K.metal(C.gold),0,0,-2.55)),
 homing:()=>group(ring3(()=>{const f=mesh(K.extrude([[0,0],[1.5,-1.1],[1.5,-1.9],[0,-1.5]],.16,.07),K.plastic(C.cream));f.rotation.x=-Math.PI/2;f.position.set(.85,0,.6);return f}),ring3(()=>mesh(K.rbox(.2,.34,.9,.08),K.plastic(C.amber),2.35,0,2.05))),
 pierce:()=>group(mesh(K.lathe([[0,-4.4],[.3,-3],[.62,-1.4],[.7,-1]],14),K.metal(0xd6dde6),0,0,0,Math.PI/2),mesh(hoop(.72,.16),K.metal(C.gold),0,0,-1.05)),
 bounce:()=>group(mesh(hoop(1.35,.34),K.plastic(C.pink),0,0,.1),mesh(hoop(1.38,.13),K.plastic(C.cream),0,0,.1)),
 frost:()=>group([0,1,2,3,4].map(i=>{const p=group(mesh(new THREE.OctahedronGeometry(.5),K.mat(0xbfeeff,{rough:.12,clear:.8,glow:.35,emissive:0x5cc8ff,flat:true}),0,1.35,-.1,-.5,.4,0,[.62,1.9,.62]));p.rotation.z=i/5*TAU;return p})),
 goo:()=>group([[0,1.15,.1,.62],[1.05,-.55,.4,.5],[-1,-.6,-.2,.55],[.1,-1.2,1,.36],[.75,.75,1.2,.34]].map(([x,y,z,r])=>mesh(K.ball(r,12),K.mat(0x74d61f,{rough:.12,clear:1,glow:.3,emissive:0x4fa800}),x,y,z))),
 heavy:()=>group(mesh(K.cylZ(1.3,1.3,.7,18),K.metal(C.charcoal),0,0,.5),mesh(hoop(1.3,.14),K.metal(C.gold),0,0,.15),mesh(hoop(1.3,.14),K.metal(C.gold),0,0,.85))};
const deco={};
function placeAt(p,s,rot){M.compose(p,rot,S.set(s,s,s));return M}

// ---------------------------------------------------------------- the void orb: bends the picture behind it, like a lens
let lens=[],lensMat;
function makeLens(){lensMat=new THREE.MeshPhysicalMaterial({transmission:1,roughness:0,metalness:0,fog:false,depthWrite:false});lensMat.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('void main() {','varying vec4 vOrb;\nvoid main() {\nvOrb=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);');
  s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec4 vOrb;\nvoid main() {').replace('#include <opaque_fragment>',`
   float f=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),r=sqrt(1.-f*f);if(r<.34)discard;
   vec4 h=projectionMatrix*viewMatrix*vec4(vWorldPosition,1.);vec2 mid=vOrb.xy/vOrb.w*.5+.5,d=h.xy/h.w*.5+.5-mid;float k=pow(1.-smoothstep(.3,1.,r),1.6),an=k*1.5;
   vec2 as=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);d*=as;d=mat2(cos(an),sin(an),-sin(an),cos(an))*d/as;
   vec3 o=vec3(texture2D(transmissionSamplerMap,mid+d*(1.+1.5*k/r)).r,texture2D(transmissionSamplerMap,mid+d*(1.+1.75*k/r)).g,texture2D(transmissionSamplerMap,mid+d*(1.+2.*k/r)).b);
   o*=mix(vec3(.2,.07,.42),vec3(1.),smoothstep(.34,.78,r));o+=vec3(.75,.26,1.7)*exp(-pow((r-.4)*30.,2.));gl_FragColor=vec4(o,1.);`)};
 for(let i=0;i<2;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,28),lensMat);m.visible=m.frustumCulled=false;scene.add(m);lens.push(m)}}

// ---------------------------------------------------------------- trails: every shot remembers its last moments of flight
const TN=26,wakes=[];                                                          // wake = the path a shot flew, fading after it is gone
const freshWake=()=>{let w=wakes.find(x=>!x.on);if(!w){if(wakes.length>=160)return null;w={P:new Float32Array(TN*3),t:new Float32Array(TN),n:0,on:false,d:0,D:new Float32Array(TN)};wakes.push(w)}w.on=true;w.n=0;w.d=0;w.live=true;w.mine=false;w.bank=0;w.look=null;w.main=null;w.who=null;w.phase=R01()*TAU;return w};
function pushPoint(w,p,min){let n=w.n;if(n>1){const i=(n-2)*3,dx=w.P[i]-p.x,dy=w.P[i+1]-p.y,dz=w.P[i+2]-p.z;if(dx*dx+dy*dy+dz*dz<min*min)n--}
 if(n>=TN){w.P.copyWithin(0,3);w.t.copyWithin(0,1);w.D.copyWithin(0,1);n--}
 if(n>0){const i=(n-1)*3;w.D[n]=w.D[n-1]+Math.hypot(w.P[i]-p.x,w.P[i+1]-p.y,w.P[i+2]-p.z)}else w.D[0]=0;w.P[n*3]=p.x;w.P[n*3+1]=p.y;w.P[n*3+2]=p.z;w.t[n]=T;w.n=n+1}
const QN=80,Q=new Float32Array(QN*3),W=new Float32Array(QN),Al=new Float32Array(QN);
/** Resample a wake and wind it into a coil (rad = 0: the plain path). */
let lod=1;
function drawWake(w,life,width,c,style,rad=0,turn=0,ph=0,jag=0,al=1){let i0=0;while(i0<w.n-1&&T-w.t[i0+1]>life)i0++;const n=w.n;if(n-i0<2)return;const len=w.D[n-1]-w.D[i0];if(len<.02)return;
 const k=rad||jag?clamp(Math.ceil(len/((rad?.085:.3)*lod)),6,QN):Math.min(n-i0,QN);let s=i0;turn=Math.sign(turn)*Math.min(Math.abs(turn),k*.6/len);   // a long coil winds slower, so it stays smooth

 for(let i=0;i<k;i++){const at=w.D[i0]+len*i/(k-1);while(s<n-2&&w.D[s+1]<at)s++;const f=clamp((at-w.D[s])/Math.max(1e-5,w.D[s+1]-w.D[s]),0,1),e=s*3,A=w.P;let x=lerp(A[e],A[e+3],f),y=lerp(A[e+1],A[e+4],f),z=lerp(A[e+2],A[e+5],f);const u=clamp(1-(T-lerp(w.t[s],w.t[s+1],f))/life,0,1);
  if(rad||jag){dir.set(A[e+3]-A[e],A[e+4]-A[e+1],A[e+5]-A[e+2]).normalize();side.crossVectors(dir,Math.abs(dir.y)>.95?X:Y).normalize();upv.crossVectors(side,dir);const near=Math.min(1,(w.D[n-1]-at)*3+.15);
   if(rad){const t=at*turn+ph+w.phase,r=rad*(1.7-u*.9)*near*(.8+.3*Math.sin(at*1.9+w.phase*3));x+=(side.x*Math.cos(t)+upv.x*Math.sin(t))*r;y+=(side.y*Math.cos(t)+upv.y*Math.sin(t))*r;z+=(side.z*Math.cos(t)+upv.z*Math.sin(t))*r}
   if(jag){const j=(T/.03|0)*31+i*7+(ph*97|0),p=rn(j)*jag*near,g=rn(j+3)*jag*near;x+=side.x*p+upv.x*g;y+=side.y*p+upv.y*g;z+=side.z*p+upv.z*g}}
  Q[i*3]=x;Q[i*3+1]=y;Q[i*3+2]=z;W[i]=width*(style?.35+.65*u:Math.sqrt(u));Al[i]=al*(style?u:Math.min(1,u*1.6))}
 R.strip(Q,k,W,Al,c,style)}
/** The look the owner's cards give a shot. */
const looks=new Map();   // every combination is made once, then shared
function lookOf(p,o,d){const C=o?.cards,pr=d.proj||{};let b=(p?.poison>0?1:0)|(p?.frost>0?2:0)|(pr.chain>0?4:0)|(p?.bounces>0?8:0)|(pr.burn>0?16:0);if(C)for(let i=0;i<C.length;i++)b|=CARDBIT[C[i]]||0;
 let k=looks.get(b);if(!k)looks.set(b,k=makeLook(b));return k}
const CARDBIT={ExplosiveRounds:32,StickyRounds:64,ToxicRounds:1,FrostRounds:2,Homing:128,ChainLightning:4,Bouncy:256,Ricochet:256,PiercingRounds:512,HeavyHitter:1024};
function makeLook(b){const k={boom:!!(b&32),sticky:!!(b&64),toxic:!!(b&1),frost:!!(b&2),homing:!!(b&128),chain:!!(b&4),bounce:(b&264)===264,pierce:!!(b&512),heavy:!!(b&1024),burn:!!(b&16)};
 k.list=['boom','homing','pierce','bounce','frost','heavy'].filter(x=>k[x]&&(x!=='pierce'||!k.boom));if(k.toxic||k.sticky)k.list.push('goo');return k}
function wakeLook(w){const k=w.look,r=w.r;if(!k)return;const e=(w.n-1)*3;lod=1+(w.n?eyeDist(a.set(w.P[e],w.P[e+1],w.P[e+2])):0)/12*(level()<1?1.6:1);   // your own trails stay slim: you look straight down them
 if(w.main)drawWake(w,w.main.life||.3,(w.main.width||Math.max(r,.05)*(w.mine?.6:1))*w.k,w.c,w.main.solid?0:1,0,0,0,0,.85);
 if(glows(k)||w.bank)for(const v of w.who||sides(null)){R.eye=v.eye;cardWake(w,k,r,v.me)}R.eye=0}
const glows=k=>k.toxic||k.frost||k.homing||k.chain||k.boom||k.heavy||k.pierce;
function cardWake(w,k,r,me){const s=Math.max(r,.05)*(me?.6:1),al=me?.6:1;
 if(k.heavy)drawWake(w,.24,.04+s*.6,CREAM,0,0,0,0,0,.42*al);
 if(k.pierce)drawWake(w,.36,me?.034:.012+s*.16,STEEL,1,0,0,0,0,me?.9:1);
 if(w.bank)drawWake(w,.34+.08*w.bank,.02+s*(.3+.14*w.bank),k.bounce?PINK:w.c,1,0,0,0,0,al);
 if(k.toxic){drawWake(w,.34,.035+s*.3,TOX,0,.04+s*.75,2.7,0,0,al);drawWake(w,.26,.025+s*.2,TOX,0,.05+s,-3.9,2,0,al)}
 if(k.frost)drawWake(w,.42,.05+s*.55,ICE,0,0,0,0,0,.5*al),drawWake(w,.3,.04+s*.25,ICE,1,.04+s*.95,4.2,1,0,al);
 if(k.homing)drawWake(w,.45,.045+s*.25,AMBER,1,.08+s*1.1,1.5,2,0,al);
 if(k.chain)drawWake(w,.16,.09+s*.4,SPARK,1,0,0,0,.12+s*1.4),drawWake(w,.12,.05+s*.3,SPARK,1,0,0,3.3,.2+s*2);
 if(k.boom)drawWake(w,.3,.06+s*.5,FIRE,1,0,0,0,0,.8)}

// ---------------------------------------------------------------- hoops: air a heavy shot pushes aside, and the ring where a piercing one leaves a body
const hoops=[];
function puffRing(p,d,r,c,life,who){let h=hoops.find(x=>x.t<=0);if(!h){if(hoops.length>=48)return;hoops.push(h={p:V(),d:V(),t:0})}h.p.copy(p);h.d.copy(d);h.r=r;h.c=c;h.t=h.life=life;h.who=who}
function drawHoop(h){const u=1-h.t/h.life,n=17,z=h.r*(1-.7*(1-u)*(1-u));side.crossVectors(h.d,Math.abs(h.d.y)>.95?X:Y).normalize();upv.crossVectors(side,h.d);
 for(let i=0;i<n;i++){const t=i/(n-1)*TAU,x=Math.cos(t)*z,y=Math.sin(t)*z;Q[i*3]=h.p.x+side.x*x+upv.x*y;Q[i*3+1]=h.p.y+side.y*x+upv.y*y;Q[i*3+2]=h.p.z+side.z*x+upv.z*y;W[i]=h.r*.26*(1-u*.8)}
 for(const v of h.who){R.eye=v.eye;Al.fill((v.me?.5:.85)*(1-u*u),0,n);R.strip(Q,n,W,Al,h.c,0)}R.eye=0}

/** A piercing shot leaves a body: steel sparks fly on behind it, and whoever is not the shooter sees a ring there (a ring round your own aim would be a second crosshair). */
function exit_(p,d,o){puffs({pos:p,n:o?.isMe?11:7,colors:[0xffffff,0xb4dcff],kind:'spark',size:o?.isMe?.1:.06,size2:.02,speed:[7,13],dir:d,spread:.42,life:.24,gravity:4,stretch:2.5,glow:2.6});if(!o?.isMe)puffRing(p,d,.46,STEEL,.3,sides(o))}

// ---------------------------------------------------------------- one shot
const modelOf=(d,kind)=>{const pr=d.proj,key=(d.id||d.name)+(pr.build?'':kind);let m=models.get(key);if(!m){let g=null;try{g=pr.build?.(K)}catch(e){console.error('proj.build '+key,e.message)}models.set(key,m=new Pool(g||(plain[kind]||plain.ball)(pr.radius||.07,pr.color??C.red),kind==='ball'?96:40))}return m};
/** Build every weapon's shot behind the loading screen and show one speck of each for a frame, so nothing stutters mid-fight. */
function warm(){for(const d of Object.values(WEAPONS)){const k=d.proj?.kind;if(d.proj?.build||['ball','rocket','disc'].includes(k))modelOf(d,k)}M.makeScale(0,0,0);for(const p of pools){p.put(M);p.end()}
 for(const x of[D,R,L])x.o.visible=true;D.o.geometry.instanceCount=L.o.geometry.instanceCount=1;for(const m of lens){m.visible=true;m.scale.setScalar(1e-4)}}
/** First sight of a shot: decide its look once. Shot sizes and the muzzle offset (p.off) come from combat.js. */
function adopt(p){const d=p.def,pr=d.proj||{},o=p.owner,kind=p.kind||pr.kind||'bolt',R0=pr.radius||.07,tint=p.reflected?o?.team:undefined;   // a shot that was sent back wears the colour of whoever sent it
 const v=p._shot||{last:V(),q:new THREE.Quaternion(),fly:V(),in:false};   // projectiles are recycled by combat.js, their notes with them
 v.id=p.id;v.def=d;v.owner=o;v.kind=kind;v.look=lookOf(p,o,d);v.last.copy(p.pos);v.q.identity();v.dist=p.dist||0;v.emit=v.emit2=v.tx=v.fz=v.age=v.stuck=v.air=0;v.hn=p.hits?.length||0;v.spin=R01()*TAU;v.wake=null;v.pool=null;v.gone=false;v.fly.copy(p.vel).normalize();v.col=col(tint??pr.color??0xffb52e);v.seed=R01()*50;
 v.k=clamp((p.radius||R0)/R0,.3,6);v.r=R0*v.k;const w=v.wake=freshWake();if(w){w.mine=!!o?.isMe;w.who=sides(o);w.look=v.look;w.r=v.r;w.k=v.k;w.main=pr.trail||(kind==='bolt'?null:{width:v.r*.8/v.k,life:.22,color:pr.color});if(tint!==undefined)w.main={width:.07,life:.35};w.c=col(tint??w.main?.color??pr.color??0xffb52e)}
 if(kind!=='bolt'||pr.build&&!p.frag)v.pool=modelOf(d,kind);
 p._shot=v;return v}
/** A blade that hit something stands in it: point first, quivers for a moment, then keeps still until it drops away. */
function stand(p,v,pos,dt){v.stuck+=dt;const f=v.fly,t=v.stuck,s=v.k*clamp((p.fuse??1)*6,.01,1);if(Math.abs(f.y)>.999)q.setFromUnitVectors(FWD,f);else{M.lookAt(b.set(0,0,0),f,Y);q.setFromRotationMatrix(M)}
 q.multiply(q2.setFromAxisAngle(X,.2*Math.sin(t*75)*Math.exp(-t*7)));v.pool.put(placeAt(c.copy(pos).addScaledVector(f,.13-v.pool.nose*s),s,q))}
const seen=new Set(),shown=[];
function drawShot(p,dt){const d=p.def,pr=d.proj||{};if(!d)return;let v=p._shot;
 if(!v||v.id!==p.id||v.def!==d||v.owner!==p.owner||v.gone){if(v&&!v.gone)release(v);v=adopt(p)}seen.add(v);
 v.age+=dt;v.dist+=a.copy(p.pos).sub(v.last).length();v.last.copy(p.pos);const pos=P0.copy(p.pos);if(p.off)pos.add(p.off);const hole=p.hole>0?Math.min(1,(.9-p.hole)*7)*Math.min(1,p.hole*9):0,grow=Math.min(1,.35+v.age*14),spd=p.vel.length(),r=v.r*grow*(1+1.6*hole);
 if(!p.stuck&&spd>.1){dir.copy(p.vel).divideScalar(spd);v.fly.copy(dir);if(Math.abs(dir.y)>.999)q.setFromUnitVectors(FWD,dir);else{M.lookAt(b.set(0,0,0),dir,Y);q.setFromRotationMatrix(M)}
  v.spin+=(pr.spin??(v.kind==='rocket'?5:0))*dt;if(v.kind==='disc'){v.spin+=pr.spin?0:28*dt;q.multiply(q2.setFromAxisAngle(Y,v.spin))}else if(v.kind==='rocket')q.multiply(q2.setFromAxisAngle(Z,v.spin));else if(pr.spin)q.multiply(q2.setFromAxisAngle(X,-v.spin));v.q.copy(q)}
 dir.copy(FWD).applyQuaternion(v.kind==='bolt'?v.q:q.identity());if(spd>.1)dir.copy(p.vel).divideScalar(spd);
 if(v.wake){pushPoint(v.wake,pos,.12);v.wake.bank=Math.min(3,p.bounced|0)}const k=v.look,c0=v.col,o_=!!p.owner?.isMe&&!v.pool,cam=G.camera?eyeDist(pos):10;
 if(k.heavy&&!p.frag&&!p.stuck&&v.dist>v.air){v.air=v.dist+3.2;if(cam<26&&(!p.owner?.isMe||v.dist<5))puffRing(pos,dir,Math.max(.16,r*2.4)*(p.owner?.isMe?.7:1),CREAM,.26,sides(p.owner))}
 const hn=p.hits?.length||0;if(k.pierce&&hn>v.hn&&!p.stuck)exit_(pos,dir,p.owner);v.hn=hn;                     // it went through somebody and flies on
 // the shot itself
 if(v.kind==='bolt'){const l=Math.min((pr.length||1)*(.7+.3*v.k)*clamp(spd/(pr.speed||spd||1),1,1.8),v.dist+.12);a.copy(pos).addScaledVector(dir,l*.35);b.copy(pos).addScaledVector(dir,-l*.65);if(!v.pool)D.add(a,b,r,r*.35,c0,p.frag?.3:.55,3.4,1,v.seed);else D.add(a,b,r*1.5,r*.4,c0,.5,2,.0,v.seed)}
 if(v.pool){let s=r/v.r*v.k;if(p.stuck&&!hole&&p.explode>0){v.stuck+=dt;const f=clamp(p.fuse??1-v.stuck,0,2),w=Math.sin(v.stuck*(16+26*(1-Math.min(1,f)))+1);s*=1+.13*w+(f<.18?(.18-f)*3:0)+Math.max(0,.4-v.stuck*4);D.add(pos,pos,r*(1.3+.5*Math.max(0,w)),r,w>0?c0:AMBER,.35+.9*Math.max(0,w),2,0)}
  if(p.stuck&&!hole&&!(p.explode>0))stand(p,v,pos,dt);else v.pool.put(placeAt(pos,s,v.q));if(!p.stuck&&pr.color!==undefined&&(v.kind==='ball')&&(k.burn||k.frost))D.add(pos,pos,r*1.2,r,c0,.42,2,0)}
 else if(p.stuck){v.stuck+=dt;const w=Math.sin(v.stuck*30);D.add(pos,pos,Math.max(r,.07)*(1.5+.5*w),r,w>0?AMBER:TOX,.9,3,1)}   // a sticky bolt blinks before it goes off
 // toy parts from cards
 if(k.list.length&&cam<30&&!p.frag){const s=Math.max(r,v.pool?r*.95:.062)*(v.pool?1:1.12);q2.setFromUnitVectors(FWD,dir);q.setFromAxisAngle(Z,v.age*9+v.seed);q2.multiply(q);for(const n of k.list){const o=deco[n]||=new Pool(DECO[n](),72,false);b.copy(pos);if(v.kind==='bolt'&&!v.pool)b.addScaledVector(dir,Math.min((pr.length||1)*.3,v.dist));o.put(placeAt(b,n==='goo'?s*(1+.12*Math.sin(v.age*22)):s,q2));if(n==='bounce')for(let i=Math.min(3,p.bounced|0);i>0;i--)o.put(placeAt(b.addScaledVector(dir,-s*1.15),s*(1-.08*i),q2))}}   // one more rubber hoop for every wall
 if(p.stuck&&!(p.hole>0))return;if(p.hole>0)v.q.premultiply(q2.setFromAxisAngle(Y,dt*14));
 // what it leaves behind
 if(v.kind==='rocket'){a.copy(pos).addScaledVector(dir,-r*3.4);b.copy(a).addScaledVector(dir,-(.45+.25*Math.sin(v.age*70))*Math.sqrt(v.k));D.add(a,b,r*.95,r*.2,FIRE,1.1,4);v.emit+=dt*70;for(;v.emit>1;v.emit--){c.copy(a).addScaledVector(dir,-R01()*spd*dt);b.set(rn(v.emit*99|0),R01(),rn(v.dist*50|0)).multiplyScalar(.9).addScaledVector(dir,-3);const cold=v.dist>1.6,my=!!p.owner?.isMe,z=my?.62:1;L.add(c,b,.2,r*.8,r*1.5,0,FIRE,3,1,.5);if(cold&&R01()<(my?.38:.6)*(level()<1?.6:1))L.add(c,b.multiplyScalar(.5),(.75+R01()*.35)*(my?.75:1),r*z,r*z*(2.6+R01()),1,CREAM,2.5,1.2)}}
 else if(k.burn||k.boom){v.emit+=dt*(k.burn?64:0)+(k.boom?v.dist-v.emit2:0)*.8;v.emit2=v.dist;for(let i=0;v.emit>1;v.emit--)if(i++<4){b.set(rn(v.emit*77|0),.6+R01(),rn(v.dist*91|0)).multiplyScalar(.7).addScaledVector(p.vel,.12);c.copy(pos).addScaledVector(dir,-R01()*spd*dt);const z=Math.max(r,.07)*(o_?.65:1);L.add(c,b,k.burn?.42:.24,z*(k.burn?1.05:.9),z*.35,0,FIRE,3,2,.7)}}
 if(k.toxic||k.sticky){v.tx=(v.tx||0)+spd*dt;if(v.tx>1.7){v.tx=0;b.set(rn(v.dist*31|0)*.8,.4,rn(v.dist*57|0)*.8).addScaledVector(p.vel,.05);const z=Math.max(r,.07)*(o_?.6:1);L.add(pos,b,.5,z*.75,z*.4,2,TOX,1,-9)}}
 if(k.frost){v.fz=(v.fz||0)+spd*dt;if(v.fz>1.5){v.fz=0;puffs({pos,n:2,colors:[0xffffff,0xaeeaff],kind:'shard',size:.07+r*.3,size2:.01,speed:1.2,life:.5,gravity:3,jitter:r+.04})}}
 // void orb: lens, falling-in streaks
 if(pr.pull>0){const i=lens.findIndex(m=>!m.visible),z=r*3.3*(1+.04*Math.sin(v.age*9));if(i>=0&&cam<38&&cam>z*1.05&&level()>0&&G.seats.length<3){lens[i].visible=true;lens[i].position.copy(pos);lens[i].scale.setScalar(z)}
  for(let s=0;s<7;s++){const u=(v.age*1.5+s/7)%1,n=12,o=s*2.4+v.seed+(v.age*1.5+s/7|0)*1.7;q.setFromEuler(eu.set(o*1.3,o*.7,o));for(let j=0;j<n;j++){const f=clamp(u*1.35-j*.035,0,1),R0=r*lerp(5.2,1.05,f*f),t=f*f*7.5;c.set(Math.cos(t)*R0,0,Math.sin(t)*R0).applyQuaternion(q).add(pos);Q[j*3]=c.x;Q[j*3+1]=c.y;Q[j*3+2]=c.z;W[j]=r*.13*(j?1-j/n:.12);Al[j]=Math.min(1,u*4)*(1-u*u)*(1-j/n)}R.strip(Q,n,W,Al,s%3?VOID:AMBER,1)}
  D.add(pos,pos,r*1.2,r,DARK,0,0,1);D.add(pos,pos,r*1.5,r,VOID,.3,2,0)}}
const eu=new THREE.Euler();
function release(v){v.gone=true;if(v.wake)v.wake.live=false}

// ---------------------------------------------------------------- lightning
const arcs=[];
function arc(from,to,c,size=1,life=.17){let x=arcs.find(e=>e.t<=0);if(!x){if(arcs.length>=40)return;arcs.push(x={a:V(),b:V(),t:0})}x.a.copy(from);x.b.copy(to);x.t=x.life=life;x.c=c;x.size=size;x.seed=R01()*1000|0}
function drawArc(e){const f=e.t/e.life,step=(T/.03|0)*37+e.seed,len=e.a.distanceTo(e.b);if(len<.05)return;dir.copy(e.b).sub(e.a).divideScalar(len);side.crossVectors(dir,Math.abs(dir.y)>.95?X:Y).normalize();upv.crossVectors(side,dir);
 const w=.15*e.size*(.35+.65*f)*(.8+.35*Math.abs(rn(step+5))),amp=Math.min(.24,.04*len+.03);
 for(let s=0;s<2;s++){const n=clamp(len*3.4|0,8,QN),o=step+s*211;let wx=0,wy=0;for(let i=0;i<n;i++){const u=i/(n-1),env=Math.min(1,Math.min(u,1-u)*5);wx=wx*.45+rn(o+i*3)*amp;wy=wy*.45+rn(o+i*3+1)*amp;const m=s?1.6:1;c.copy(e.a).addScaledVector(dir,u*len).addScaledVector(side,wx*env*m).addScaledVector(upv,wy*env*m);Q[i*3]=c.x;Q[i*3+1]=c.y;Q[i*3+2]=c.z;W[i]=(s?.45:1)*w;Al[i]=s?.75*f:Math.min(1,f*2);
   if(!s&&i>1&&i<n-1&&(i===(n*.3|0)||i===(n*.55|0)||i===(n*.8|0)))fork.push(c.x,c.y,c.z,i)}
  R.strip(Q,n,W,Al,e.c,1)}
 for(let i=0;i<fork.length;i+=4){const n=6,o=step+i*17,l=Math.min(.7,len*.05+.15);c.set(fork[i],fork[i+1],fork[i+2]);a.copy(dir).addScaledVector(side,rn(o)*1.7).addScaledVector(upv,rn(o+1)*1.7).normalize();for(let j=0;j<n;j++){Q[j*3]=c.x;Q[j*3+1]=c.y;Q[j*3+2]=c.z;W[j]=w*.6*(1-j/n);Al[j]=Math.min(1,f*2);c.addScaledVector(a,l/n*2).addScaledVector(side,rn(o+j*5)*l*.3).addScaledVector(upv,rn(o+j*5+2)*l*.3)}R.strip(Q,n,W,Al,e.c,1)}
 fork.length=0;const z=.11*e.size*(.6+.5*Math.abs(rn(step)))*(.4+.6*f);D.add(e.b,e.b,z,z,e.c,1.1*f,4)}
const fork=[];

// ---------------------------------------------------------------- flame jets and shots without a body
const jets=new Map();
function jet(j,dt){const o=j.a;if((j.t-=dt)<=0||!o?.alive)return;const pitch=o.pitch,yaw=o.yaw;eu.set(pitch,yaw,0,'YXZ');q.setFromEuler(eu);b.copy(j.off).applyQuaternion(q).add(a.set(o.pos.x,o.pos.y+(o.eye||1.42),o.pos.z));dir.copy(j.dir).applyQuaternion(q);if(o.isMe)vm?.muzzleWorld?.(b,false,o);
 const v0=j.range/.24;c.copy(b).addScaledVector(dir,.42+.12*Math.sin(T*61));D.add(c,b,.05,.028,j.c,.3,3.2);
 for(j.n+=dt*105;j.n>1;j.n--){const f=R01(),i=j.i++;side.set(rn(i*3),rn(i*3+1),rn(i*3+2)).multiplyScalar(j.spread);a.copy(dir).add(side).normalize().multiplyScalar(v0*(.72+.28*f)).addScaledVector(o.vel,.6);c.copy(b).addScaledVector(dir,R01()*v0*dt*.8);
  L.add(c,a,.36+.2*f,.05+.03*f*j.k,(.2+.22*f)*j.k,0,j.tint&&i%2?j.tint:j.c,3.2,1.6,.75,j.stop);if(i%9===0)puffs({pos:c.addScaledVector(dir,2.5),n:1,colors:[0xffd070,0xff8a2b],kind:'spark',size:.045,size2:.01,speed:3,dir,spread:.5,life:.6,gravity:-2,glow:3})}}
function onShot(e){const o=e.a,d=e.def,pr=d?.proj;if(!o||!pr||!e.pos)return;if(pr.kind!=='flame')return;let j=jets.get(o);if(!j)jets.set(o,j={a:o,off:V(),dir:V(),t:0,n:0,i:0});eu.set(o.pitch,o.yaw,0,'YXZ');q.setFromEuler(eu).invert();j.off.copy(e.muzzle||e.pos).sub(a.set(o.pos.x,o.pos.y+(o.eye||1.42),o.pos.z)).applyQuaternion(q);
 const range=o.stats?.range||d.range||8;a.copy(e.pos).addScaledVector(e.dir||FWD,range);b.copy(e.muzzle||e.pos);j.dir.copy(a).sub(b).normalize().applyQuaternion(q);if(!j.t||j.t<=0)j.n=2;j.t=Math.max(.09,60/(d.rpm||600)*1.25);j.range=range;j.k=Math.sqrt(o.stats?.size||1);j.c=pr.color!==undefined?col(pr.color):FIRE;const k=lookOf(null,o,d);j.tint=k.toxic?TOX:k.frost?ICE:null;j.spread=.085;
 const h=G.world?.ray?.(e.pos,e.dir||FWD,range+1);j.stop=h?Math.max(.2,h.dist-.25):1e9}
/** Instant guns: the bodies a piercing shot left behind it (hits come just before the tracer), and the air a heavy one pushes away from the barrel. */
const thru=[],last={a:null,t:-1};
function onHit(e){const d=e.def;if(e.a&&e.pos&&d?.proj?.kind==='hitscan'&&!e.melee&&e.kind!=='explode'&&e.kind!=='chain'&&lookOf(null,e.a,d).pierce&&thru.length<8)thru.push(e.a,b.copy(e.pos).clone())}
function air(e,k){const me=!!e.a.isMe,who=sides(e.a),len=dir.copy(e.to).sub(e.from).length();if(len>.5){dir.divideScalar(len);
  for(let i=0;i<thru.length;i+=2)if(thru[i]===e.a&&thru[i+1].distanceTo(e.to)>.7)exit_(thru[i+1].addScaledVector(dir,.45),dir,e.a);
  if(k.heavy&&(last.a!==e.a||last.t!==T)){last.a=e.a;last.t=T;for(let i=0,x=.75;i<(me?2:5)&&x<len*.8;i++,x=x*1.45+.5)puffRing(c.copy(e.from).addScaledVector(dir,x),dir,me?.1+i*.015:.27+i*.04,CREAM,.2+i*.04,who)}}
 thru.length=0}
/** Lightning links, and for instant guns a short-lived wake wearing the cards' colours. */
function onTracer(e){if(!e.from||!e.to)return;const d=e.def,pr=d?.proj||{};if(e.chain||pr.kind==='chain'){arc(e.from,e.to,pr.kind==='chain'||pr.chain?col(pr.color??0x8fd0ff):SPARK,e.chain&&pr.kind!=='chain'?.7:1);puffs({pos:e.to,n:5,colors:[0xffffff,pr.color??0x8fd0ff],kind:'spark',size:.06,size2:.01,speed:4,life:.25,gravity:6,glow:3});return}
 if(pr.kind!=='hitscan'||!e.a)return;const k=lookOf(null,e.a,d);if(!glows(k)){thru.length=0;return}if(k.heavy||k.pierce)air(e,k);const w=freshWake();if(!w)return;w.look=k;w.mine=!!e.a.isMe;w.who=sides(e.a);w.r=.06;w.k=1;w.live=false;w.c=col(pr.color??0xffd890);
 const len=e.from.distanceTo(e.to),n=8;for(let i=0;i<n;i++){a.copy(e.from).lerp(e.to,i/(n-1)*Math.min(1,40/len));if(i===0)a.lerp(e.to,Math.min(.5,1.2/len));pushPoint(w,a,0);w.t[i]=T-.12*(1-i/(n-1))}}

export function init(s){scene=s;D=dashes(512);R=ribbons(12000);L=lobes(360);for(const x of[D,R,L]){x.o.name='shots';x.o.visible=false;scene.add(x.o)}makeLens();for(const n in DECO)deco[n]=new Pool(DECO[n](),72,false);
 import('../game/combat.js').then(m=>combat=m).catch(()=>{});import('../game/viewmodel.js').then(m=>vm=m).catch(()=>{});bus.on('shot',onShot);bus.on('tracer',onTracer);bus.on('hit',onHit);
 bus.on('levelready',e=>{const u=e?.level?.sky?.sun||{},az=(u.az??40)*Math.PI/180,el=(u.el??40)*Math.PI/180;sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));jets.clear();for(const e of arcs)e.t=0;for(const h of hoops)h.t=0;for(const w of wakes)w.on=false;if(G.renderer)G.renderer.transmissionResolutionScale=.5;warm()})}
/** Draw everything for this frame. `list` lets a test page bring its own projectiles. */
export function update(dt,list=combat?.projectiles){T+=dt;D.begin();R.begin();for(const m of lens)m.visible=false;seen.clear();
 if(list)for(const p of list)if(p&&p.alive!==false&&p.pos&&p.def)try{drawShot(p,dt)}catch(e){if(!update.err){update.err=1;console.error('shots',e.stack||e)}}
 for(let i=shown.length-1;i>=0;i--)if(!seen.has(shown[i])){release(shown[i]);shown[i].in=false;shown[i]=shown[shown.length-1];shown.pop()}for(const v of seen)if(!v.in){v.in=true;shown.push(v)}
 for(const w of wakes)if(w.on){if(!w.live&&(w.n<1||T-w.t[w.n-1]>.6)){w.on=false;continue}wakeLook(w)}
 for(const e of arcs)if(e.t>0){drawArc(e);e.t-=dt}for(const h of hoops)if(h.t>0){drawHoop(h);h.t-=dt}for(const j of jets.values())jet(j,dt);
 L.update(dt);D.end();R.end();for(const p of pools)p.end()}
