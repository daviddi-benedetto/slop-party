// Powers you can see: toy-glass shield, bubble, capsule for fresh spawns, buddy drone, guard waves, card burst, healing plus signs, rampage flames, and the gold crown over whoever is at match point.
// In split screen the glass is moved before each person's picture (beforeView): round your own eyes for you, round your toy for the others.
// Everything is pooled; one glass shader and one wave shader are shared by all actors. Drawing only, except the drone, which also shoots.
import * as THREE from 'three';
import * as k from '../kit.js';
import {mergeGeometries} from '../../vendor/addons/BufferGeometryUtils.js';
import {bus,clamp,damp,easeOutBack,rand,smooth,TAU} from '../util.js';
import {G} from '../game/state.js';import {seatOf} from '../game/seats.js';import {sides,eyeNear,eyeDist,beforeView,eyeMask,level} from './particles.js';
import {playFn} from '../audio.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),{sin,cos,PI,min,max,abs,exp,hypot}=Math,UP=V(0,1,0);
const v1=V(),v2=V(),v3=V(),v4=V(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e1=new THREE.Euler(0,0,0,'YXZ'),m1=new THREE.Matrix4(),c1=new THREE.Color(),c2=new THREE.Color();
let S=null,damage=null,tough=null,CARD=null,now=0;                       // scene, combat.damage (loaded when it exists), own clock
const burst=o=>G.fx.particles?.burst?.(o);
let won=false;                                                  // the last knockout has fallen: no crown any more
const RAR={common:0x41b86a,rare:0x2f7fea,epic:0xa858da};

// ---- glass ---------------------------------------------------------------------------------------------------------
// uK: 0 = shield tiles, 1 = soap bubble, 2 = moulded capsule. uIn = 1 when seen from inside by its owner (clear middle).
const GV=`attribute vec3 aC;attribute vec4 aR;attribute float aE;uniform float uK,uT,uB,uS,uIn;uniform vec4 uH[4];
varying vec3 vN,vW,vL,vC;varying float vE,vG,vA,vZ,vI;
#include <common>
#include <fog_pars_vertex>
mat3 rot(vec3 a,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){vec3 p=position,n=normal;vG=0.;vA=1.;vE=aE;vZ=aR.w;
 vec3 d=uK<.5?aC:normalize(position+1e-5);float push=0.;
 for(int i=0;i<4;i++){float a=uH[i].w;if(a<0.||a>1.)continue;float g=acos(clamp(dot(d,uH[i].xyz),-1.,1.));
  push-=(.3*exp(-g*g*9.)*exp(-a*6.)*cos(a*26.)+.07*exp(-pow((g-a*4.5)*4.,2.))*exp(-a*3.));
  vG+=2.2*exp(-g*g*14.)*exp(-a*7.)+1.1*exp(-pow((g-a*4.5)*5.,2.))*exp(-a*4.);}
 if(uK<.5){float dl=(1.-dot(aC,vec3(0.,0.,-1.)))*.085+aR.w*.03,t=clamp((uT-dl)/.13,0.,1.),b=t-1.,s=1.+2.9*b*b*b+1.9*b*b;s*=smoothstep(-.26,.12,-aC.z)*.42+.58;s=t<=0.?0.:s;
  vG+=1.4*(1.-smoothstep(0.,.22,uT-dl));push+=(1.-t)*.35;vec3 l=(p-aC)*s;vec3 o=vec3(0.);
  if(uB>=0.){float bt=uB+aR.w*.05;mat3 R=rot(normalize(aR.xyz),bt*(5.+9.*aR.w));l=R*l;n=R*n;l*=1.-smoothstep(.32,.72,bt+aR.w*.14);o=aC*(bt*(2.6+2.4*aR.w))*exp(-bt*.8)+vec3(0.,1.1*bt-4.6*bt*bt,0.);vG+=1.6*exp(-bt*9.);}
  p=aC*(1.+push)+l+o;}
 else{if(uK<1.5){push+=.022*sin(uS*3.1+p.y*5.+p.x*3.)+.016*sin(uS*4.3+p.z*6.-p.y*2.);}p+=d*push;if(uB>=0.&&uK<1.5)p*=1.+uB*1.6;}
 vL=p;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;vC=gl_Position.xyw;
 vI=uK<1.5?max(uIn,1.-smoothstep(1.,1.3,length((inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz))):uIn;   // eyes inside somebody else's glass (body against body) see through it too
 #include <fog_vertex>
}`;
const GF=`uniform vec3 uCol,uSun;uniform float uK,uIn,uFade,uB,uS,uBody,uFlash;varying vec3 vN,vW,vL,vC;varying float vE,vG,vA,vZ,vI;
#include <common>
#include <fog_pars_fragment>
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float nv=dot(N,V);if(nv<0.){N=-N;nv=-nv;}
 float F=pow(1.-nv,2.6);vec3 R=reflect(-V,N),c=uCol,L=mix(c,vec3(1.),.62);
 // painted sky, floor bounce and one soft window for the reflections: reads as thick moulded plastic without an environment map
 float win=smoothstep(.93,.94,dot(R,normalize(uSun+vec3(.25,.1,0.))))*(1.-.6*smoothstep(.982,.984,dot(R,normalize(uSun+vec3(.25,.1,0.)))));
 vec3 env=mix(vec3(.55,.47,.4),vec3(.8,.93,1.08),smoothstep(-.25,.35,R.y));float sp=pow(max(dot(R,uSun),0.),240.)*3.5;
 float a;vec3 o;
 if(uK<.5){float rim=smoothstep(.66,.8,vE),lip=smoothstep(.955,.99,vE);a=.27+.16*vZ+.3*F+.5*rim+.1*lip;
  vec3 k=c*c;o=mix(k*(.5+.5*vZ),mix(k,c,.6),rim)*(.6+.6*max(dot(N,uSun),0.))*a;o+=env*(.015+.16*F)*mix(vec3(1.),c,.5)+vec3(1.,.97,.9)*(win*.16+sp*.6);o+=(L*.5+c*.9)*vG*(.3+.7*rim);a=clamp(a+vG*.22,0.,.97);}
 else if(uK<1.5){float t=F*2.4+vL.y*.7+.25*sin(vL.x*3.+uS*1.3)+uS*.12;vec3 film=.5+.5*cos(6.283*(t+vec3(0.,.33,.67)));film=mix(vec3(dot(film,vec3(.33))),film,.75);
  a=.03+.34*F;o=mix(c*c,film*film,.6)*(.07*uBody+1.15*F)+env*.08*F+vec3(1.)*(win*.5+sp);o+=L*vG*.8;a=clamp(a+win*.3+vG*.3,0.,.95);}
 else{float rim=smoothstep(.75,.95,vE);a=clamp(uBody+.3*F+rim*.35,0.,.96);o=mix(c,c*c,.6)*a*(.5+.6*max(dot(N,uSun),0.))+env*(.01+.14*F)+vec3(1.,.97,.9)*(win*.4+sp);}
 o+=(L+c)*.6*uFlash*(.25+F);float m=uFade;
 if(uB>=0.&&uK>.5&&uK<1.5){float h=sin(vL.x*17.+3.*sin(vL.y*9.))*sin(vL.y*15.+2.*sin(vL.z*11.));if(h*.5+.5<uB*5.)discard;}
 // seen by its owner: a thin frame along the edges of the view, nothing in the middle, not even when it is hit. Red also means "I am being hurt": your own glass is pale, only the others see your colour
 if(vI>.003){vec2 q=vC.xy/vC.z;q*=q;float r=pow(dot(q,q),.25),e=smoothstep(.72,1.14,r),h=min(vG,1.)*smoothstep(.55,1.,r),t=smoothstep(.7,.85,vE);if(uIn>.5&&(uK<.5||uK>1.5))o=mix(o,dot(o,vec3(.45,.75,.3))*vec3(.86,1.14,1.32)+vec3(.1,.13,.15)*a,.8);
  m*=mix(1.,uK<.5?.45*e+h*(.05+.35*t):.5*e+h*(.05+.25*t),vI);if(uIn>.5&&uK<.5&&uB>=0.)m*=1.-smoothstep(0.,.18,uB);}
 o*=m;a*=m;if(a<.003)discard;gl_FragColor=vec4(o,a);
 #ifdef USE_FOG
 float ff=smoothstep(fogNear,fogFar,vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*a,ff);
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const SUN=V(.45,.75,.5).normalize();
function glassMat(kind,col=0xffffff,body=.1){const m=new THREE.ShaderMaterial({vertexShader:GV,fragmentShader:GF,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,premultipliedAlpha:true,fog:true,
 uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),uK:{value:kind},uCol:{value:new THREE.Color(col)},uSun:{value:SUN},uIn:{value:0},uFade:{value:1},uB:{value:-1},uS:{value:0},uT:{value:9},uBody:{value:body},uFlash:{value:0},uH:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,1,0,-1))}}});return m}
/** The shield: rounded, pillowed hexagon tiles (the dual of an icosphere) over the front of a unit sphere, facing -Z. */
function shellGeo(){const ico=new THREE.IcosahedronGeometry(1,4).attributes.position,vs=new Map(),P=[],N=[],C=[],R=[],E=[],key=v=>v.toArray().map(x=>Math.round(x*500)).join();let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<ico.count;i+=3){const t=[0,1,2].map(j=>V().fromBufferAttribute(ico,i+j)),c=V().add(t[0]).add(t[1]).add(t[2]).normalize();for(const v of t){const h=key(v);(vs.get(h)||vs.set(h,{v:v.clone().normalize(),f:[]}).get(h)).f.push(c)}}
 for(const {v,f} of vs.values()){if(-v.z<-.24)continue;const x=V().crossVectors(abs(v.y)>.9?V(1,0,0):UP,v).normalize(),y=V().crossVectors(v,x);f.sort((a,b)=>Math.atan2(a.dot(y),a.dot(x))-Math.atan2(b.dot(y),b.dot(x)));
  const n=f.length,pts=[];f.forEach((c,i)=>{pts.push(c.clone().lerp(f[(i+n-1)%n],.11),c.clone().lerp(f[(i+1)%n],.11))});
  const rings=[[.0,.045,0,0],[.7,.043,.1,.6],[.84,.036,.5,.8],[.955,.01,1.3,.95],[.93,-.035,2.5,1]],r=[rnd()-.5,rnd()-.5,rnd()-.5,rnd()],M=pts.length;     // [scale, height, normal tilt, edge]
  const at=(ri,i)=>{const g=rings[ri],p=pts[i%M],l=p.clone().sub(v),q=v.clone().addScaledVector(l,g[0]).addScaledVector(v,g[1]);P.push(...q);N.push(...v.clone().addScaledVector(l.clone().normalize(),g[2]).normalize());C.push(...v);R.push(...r);E.push(g[3])};
  for(let i=0;i<M;i++){at(0,i);at(1,i);at(1,i+1);for(let j=1;j<4;j++){at(j,i);at(j+1,i);at(j+1,i+1);at(j,i);at(j+1,i+1);at(j,i+1)}}}
 const g=new THREE.BufferGeometry(),A=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));A('position',P,3);A('normal',N,3);A('aC',C,3);A('aR',R,4);A('aE',E,1);return g}
/** Give a plain geometry the attributes the glass shader reads (e = edge brightness by height). */
function glassGeo(g,edge=()=>0){const n=g.attributes.position.count,p=g.attributes.position,e=new Float32Array(n);for(let i=0;i<n;i++)e[i]=edge(p.getY(i));
 g.setAttribute('aE',new THREE.BufferAttribute(e,1));g.setAttribute('aC',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aR',new THREE.BufferAttribute(new Float32Array(n*4),4));return g}
const gmesh=(g,m,ord=6)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.visible=false;o.renderOrder=ord;o.raycast=()=>{};S.add(o);return o};
function addHit(m,dir){const h=m.material.uniforms.uH.value;let o=h[0];for(const x of h){if(x.w<0||x.w>1){o=x;break}if(x.w>o.w)o=x}o.set(dir.x,dir.y,dir.z,0)}

// ---- small solid toys (instanced): plus, bolt, flame, star, crystal, card -------------------------------------------------
const T={},CAP=110,pops=[];
const gem=(c,g,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.3,emissive:c,emissiveIntensity:g,...o});
/** A chubby toy crown, .35 m wide: a fat rolled rim, five rounded points with a ball on each, three big gems. */
function crownGeo(){const g=[],put=(q,c,x=0,y=0,z=0,ry=0)=>{q=q.index?q.toNonIndexed():q;for(const n in q.attributes)if(n!=='position'&&n!=='normal')q.deleteAttribute(n);q.rotateY(ry).translate(x,y,z);c1.set(c);const n=q.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c1.r,c1.g,c1.b],i*3);q.setAttribute('color',new THREE.BufferAttribute(a,3));g.push(q)};
 const N=60,H=8,P=[],I=[],wall=(t,h,o)=>{const top=.1+.105*(.5+.5*cos(t*5))**1.5,y=h*top,r=.15+y*.17+o;P.push(sin(t)*r,y,cos(t)*r)};for(const o of[.016,-.016])for(let i=0;i<=N;i++)for(let j=0;j<=H;j++)wall(i/N*TAU,j/H,o);
 const W=H+1,L=(N+1)*W;for(let i=0;i<N;i++){for(let j=0;j<H;j++){const a=i*W+j,b=a+W;I.push(a,b,a+1,b,b+1,a+1,L+a,L+a+1,L+b,L+b,L+a+1,L+b+1)}const a=i*W+H,b=a+W;I.push(a,b,L+a,b,L+b,L+a)}
 const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(P,3));w.setIndex(I);w.computeVertexNormals();put(w,0xffffff);put(new THREE.TorusGeometry(.155,.026,12,48).rotateX(PI/2),0xffffff);put(new THREE.TorusGeometry(.172,.011,8,48).rotateX(PI/2),0xffffff,0,.075);
 for(let i=0;i<5;i++){const t=i*TAU/5;put(new THREE.SphereGeometry(.029,14,10),0xffffff,sin(t)*.187,.222,cos(t)*.187);put(new THREE.SphereGeometry(.024,14,10).scale(1,1,.6),i%2?0x2f8bff:0xe8323c,sin(t+PI/5)*.17,.036,cos(t+PI/5)*.17,t+PI/5)}return mergeGeometries(g)}
/** For looking at it alone (view.html?kind=obj&file=fx/auras.js&fn=crownModel). */
export const crownModel=()=>new THREE.Mesh(crownGeo(),gem(0xffc02e,.32,{roughness:.22,metalness:.35,vertexColors:true}));
function buildToys(){const x=.075,y=.24,plus=[[-x,-y],[x,-y],[x,-x],[y,-x],[y,x],[x,x],[x,y],[-x,y],[-x,x],[-y,x],[-y,-x],[-x,-x]];
 const bolt=[[.06,.3],[-.16,-.03],[-.02,-.03],[-.08,-.3],[.16,.06],[.02,.06],[.13,.3]];
 const fl=k.lathe([[0,-.2],[.1,-.18],[.165,-.09],[.16,.02],[.11,.13],[.05,.24],[.015,.33],[0,.36]],24),p=fl.attributes.position;for(let i=0;i<p.count;i++){const t=max(0,p.getY(i)+.05);p.setX(i,p.getX(i)+t*t*.55)}fl.computeVertexNormals();
 const fc=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const t=clamp((p.getY(i)+.2)/.5,0,1);c1.set(0xffd23a).lerp(c2.set(0xff3a0c),smooth(t));fc.set([c1.r,c1.g,c1.b],i*3)}fl.setAttribute('color',new THREE.BufferAttribute(fc,3));
 const cr=k.lathe([[0,-.05],[.13,-.05],[.17,.45],[0,1]],6).toNonIndexed();cr.computeVertexNormals();
 const cardB=k.bake(k.group(k.mesh(k.rbox(.42,.6,.035,.05),k.matte(0)))).children[0].geometry,face=k.bake(k.group(k.mesh(k.rbox(.34,.52,.05,.035),k.matte(0)))).children[0].geometry;
 const st=k.extrude(k.star(.24,.125),.07,.035,3),cs=k.extrude(k.star(.13,.065),.07,.012,2);
 const crownG=crownGeo(),crownM=gem(0xffc02e,.32,{roughness:.22,metalness:.35,vertexColors:true}),crownX=new THREE.MeshBasicMaterial({color:0xffc84a,transparent:true,opacity:.35,depthWrite:false,depthFunc:THREE.GreaterDepth,fog:false});
 const def={crown:[crownG,crownM],crownX:[crownG.clone(),crownX],plus:[k.extrude(plus,.07,.035,3),gem(0x18a848,.3)],bolt:[k.extrude(bolt,.06,.025,2),gem(0xffb300,.45)],flame:[fl,gem(0xffffff,0,{vertexColors:true})],star:[st,gem(0xffffff,0,{emissiveIntensity:0})],
  crystal:[cr,new THREE.MeshStandardMaterial({color:0x8fd2ff,roughness:.12,metalness:0,emissive:0x2a8fe0,emissiveIntensity:.55,flatShading:true})],card:[cardB,k.plastic(k.C.cream).clone()],face:[face,new THREE.MeshPhysicalMaterial({roughness:.35,clearcoat:.6})],cstar:[cs,gem(0xffd257,.35)]};
 // flames and stars take their colour per instance and glow in that same colour
 for(const n of['flame','star'])def[n][1].onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*${n==='flame'?'.9':'.25'};`)};
 for(const n in def){const m=new THREE.InstancedMesh(def[n][0],eyeMask(def[n][1]),CAP);m.who=new THREE.InstancedBufferAttribute(new Float32Array(CAP),1).setUsage(THREE.DynamicDrawUsage);def[n][0].setAttribute('aWho',m.who);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,c1.set(0xffffff));m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.count=0;m.frustumCulled=false;m.castShadow=n==='crystal'||n==='crown';m.receiveShadow=false;if(n==='crownX')m.renderOrder=8;S.add(m);T[n]=m}
 for(let i=0;i<96;i++)pops.push({on:false,kind:'plus',pos:V(),vel:V(),t:0,life:1,delay:0,size:1,color:0xffffff,spin:0,yaw:0,roll:0,g:0,drag:0,face:true,tilt:0,a:null,eye:0})}
/** Draw one toy this frame. */
function put(kind,pos,q,s,color=0xffffff,sy=s,eye=0){const m=T[kind];if(m.count>=CAP)return;m1.compose(pos,q,v4.set(s,sy,s));m.setMatrixAt(m.count,m1);m.who.array[m.count]=eye;m.setColorAt(m.count++,c1.set(color))}
/** A toy with a life of its own: rises, spins, squashes away. a = follow this actor. */
function pop(kind,x,y,z,o){let p=null;for(const i of pops)if(!i.on){p=i;break}if(!p)return null;p.on=true;p.kind=kind;p.pos.set(x,y,z);p.vel.set(o.vx||0,o.vy||0,o.vz||0);p.t=0;p.life=o.life||1;p.delay=o.delay||0;p.size=o.size||1;p.color=o.color??0xffffff;p.spin=o.spin||0;p.yaw=o.yaw||0;p.roll=o.roll||0;p.g=o.g||0;p.drag=o.drag||0;p.face=o.face!==false;p.tilt=o.tilt||0;p.a=o.a||null;p.eye=o.eye||0;return p}
function stepPops(dt){for(const p of pops){if(!p.on)continue;if(p.delay>0){p.delay-=dt;continue}p.t+=dt;if(p.t>=p.life){p.on=false;continue}
  const t=p.t/p.life;p.vel.y-=p.g*dt;p.vel.multiplyScalar(exp(-p.drag*dt));p.pos.addScaledVector(p.vel,dt);v1.copy(p.pos);if(p.a)v1.add(p.a.pos);
  p.yaw+=p.spin*dt;let s=p.size*(t<.22?max(.01,easeOutBack(t/.22)):t>.7?1-smooth((t-.7)/.3):1),sy=s;
  if(p.kind==='crystal'){sy=s*(t<.22?1:1);q1.setFromEuler(e1.set(p.tilt,p.yaw,0))}
  else{const cam=p.face?eyeNear(v1):null;q1.setFromEuler(e1.set(0,(cam?Math.atan2(cam.position.x-v1.x,cam.position.z-v1.z):0)+p.yaw,p.roll))}
  put(p.kind,v1,q1,s,p.color,sy,p.eye);if(p.kind==='card'){put('face',v1,q1,s,p.color,s,p.eye);put('cstar',v1,q1,s,0xffffff,s,p.eye)}}}

// ---- guard waves ---------------------------------------------------------------------------------------------------
// One ring sheet per wave: a floor skirt that climbs into a curling crest. uK: 0 shock, 1 frost, 2 vacuum, 3 plain toy ring.
const WV=`uniform float uR,uK,uS,uH;varying vec2 vU;varying vec3 vN,vW;
#include <common>
#include <fog_pars_vertex>
void main(){float a=position.x,v=position.y;vec2 d=vec2(cos(a),sin(a));float h=uH,w=min(1.7,uR*.75),r,y;
 if(uK<.5){float z=abs(fract(a*18./6.2832+.5*uS)-.5)*2.;h*=.55+.75*z;}else if(uK<1.5){h*=.7+.4*abs(sin(a*11.))+.15*sin(a*23.);}else if(uK<2.5){h*=.8+.3*sin(a*5.+uS*9.);}
 float c=max(0.,(v-.55)/.45);r=uR-w*(1.-min(1.,v/.55));r+=uK>1.5&&uK<2.5?-.35*c*c*h:.12*sin(c*3.1)-.25*c*c*h;y=.05+h*c*(1.4-.4*c);
 vec3 p=vec3(d.x*r,y,d.y*r);vN=normalize(vec3(d.x,.5+c*.4,d.y)*(c>0.?1.:0.)+vec3(0.,c>0.?0.:1.,0.));vU=vec2(a,v);vec4 q=modelMatrix*vec4(p,1.);vW=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const WF=`uniform vec3 uCol,uCo2,uSun;uniform float uK,uS,uFade,uR;varying vec2 vU;varying vec3 vN,vW;
#include <common>
#include <fog_pars_fragment>
void main(){float a=vU.x,v=vU.y,c=max(0.,(v-.55)/.45),L=.72+.4*max(dot(normalize(vN),uSun),0.);float al;vec3 o;
 float top=smoothstep(.55,.92,c),fl=1.-step(.001,c);
 if(uK<.5){float z=step(.42,abs(fract(a*18./6.2832+v*1.2+uS*.5)-.5));al=mix(.5*smoothstep(0.,.55,v)*(.35+.65*z),.55+.4*top,1.-fl);o=mix(uCol*uCol,mix(uCol,uCo2,.75),top+.35*z*fl)*(1.35+.9*top);}
 else if(uK<1.5){float z=smoothstep(.1,.16,abs(sin(a*11.+sin(v*9.)*.5)));al=mix(.6*smoothstep(0.,.55,v)*(1.-.4*z),.72+.25*top,1.-fl);o=mix(uCol,uCo2,max(top*.8,(1.-z)*.6))*L*1.45;}
 else if(uK<2.5){float z=smoothstep(.35,.5,abs(fract(a*7./6.2832*1.+v*1.5-uS*1.6)-.5)*2.-.1);al=mix(.7*smoothstep(0.,.3,v),.75*(1.-top*.6),1.-fl)*(.12+.88*z);o=mix(uCol,uCo2,z*.3+top*.4)*L*1.6;}
 else{al=mix(.5*pow(v/.55,2.),.85*(1.-top*.5),1.-fl);o=mix(uCol,uCo2,.05+.35*top)*(1.35+.5*top);}
 al*=uFade;gl_FragColor=vec4(o*al,al);
 #ifdef USE_FOG
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*al,smoothstep(fogNear,fogFar,vFogDepth));
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const waves=[],WK={shock:[0,0xff9a1c,0xffeaa0],frost:[1,0x3f9fdc,0xe4f5ff],vacuum:[2,0x6a48e0,0xcdbcff],ring:[3,0xffb52e,0xffffff]};
function buildWaves(){const n=96,P=[],I=[],vs=[0,.2,.4,.55,.62,.7,.8,.9,1],M=vs.length;for(let i=0;i<=n;i++)for(const v of vs)P.push(i/n*TAU,v,0);for(let i=0;i<n;i++)for(let j=0;j<M-1;j++){const a=i*M+j,b=a+M;I.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);
 for(let i=0;i<10;i++){const m=new THREE.ShaderMaterial({vertexShader:WV,fragmentShader:WF,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,premultipliedAlpha:true,fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),uR:{value:1},uK:{value:0},uS:{value:0},uH:{value:.5},uFade:{value:1},uCol:{value:new THREE.Color()},uCo2:{value:new THREE.Color()},uSun:{value:SUN}}});
  waves.push({m:gmesh(g,m,5),t:-1,life:1,r:5,h:.5,a:null,inward:false})}}
/** wave('shock',pos,radius m,{life,h,color,color2,delay,a}) a = stay with this actor. */
function wave(kind,pos,r,o={}){const w=waves.find(x=>x.t<0&&!x.wait)||waves[0],K=WK[kind],u=w.m.material.uniforms;w.t=-(o.delay||0)-1e-4;w.wait=true;w.life=o.life||.5;w.r=r;w.h=o.h||.5;w.a=o.a||null;w.inward=kind==='vacuum';u.uK.value=K[0];u.uCol.value.set(o.color??K[1]);u.uCo2.value.set(o.color2??K[2]);u.uS.value=rand(9);w.m.position.copy(pos);w.m.visible=false;return w}
function stepWaves(dt){for(const w of waves){if(!w.wait)continue;w.t+=dt;if(w.t<0)continue;if(w.t>=w.life){w.wait=false;w.t=-1;w.m.visible=false;continue}const t=w.t/w.life,u=w.m.material.uniforms;w.m.visible=true;if(w.a)w.m.position.copy(w.a.pos);
  const e=w.inward?1-t*t*.93:1-(1-t)**2.6;u.uR.value=max(.15,w.r*e);u.uH.value=w.h*(w.inward?.5+.9*t:sin(min(1,t*4)*PI/2)*(1-t*.75));u.uFade.value=w.inward?min(1,t*5)*(1-smooth((t-.8)*5)):1-t**3;u.uS.value+=dt}}

// ---- buddy drone ---------------------------------------------------------------------------------------------------
export const DRONE={id:'BuddyDrone',name:'Buddy Drone',cls:'drone',damage:14,knock:.35,range:18,proj:{kind:'hitscan',color:0x7be4ff,length:.5,radius:.03}};
/** A chubby toy helicopter: team-colour shell, cream belly, one big glass eye, brass trim, propeller, little gun. About 40 cm. Faces -Z. */
export function buildDrone(kit=k,team=0x2f8bff){const {mesh:m,C}=kit,shell=kit.plastic(team),cream=kit.plastic(C.cream),brass=kit.metal(C.gold),dark=kit.mat(C.charcoal,{rough:.5}),g=new THREE.Group(),st=new THREE.Group();
 st.add(m(kit.ball(.15,28),shell,0,0,0,0,0,0,[1,.92,1.08]),m(new THREE.SphereGeometry(.152,28,12,0,TAU,PI*.6,PI*.4),cream,0,-.004,0,0,0,0,[1.02,.95,1.1]),m(kit.torus(.146,.011,36),brass,0,-.05,0,PI/2,0,0,[1,1.08,1]));
 // eye: brass ring, dark socket, glass lens with a fixed glint
 st.add(m(kit.torus(.078,.02,32),brass,0,.025,-.142,-.12),m(kit.cylZ(.076,.085,.04),dark,0,.025,-.133,-.12));
 const eye=new THREE.Group();eye.add(m(kit.ball(.066,24),kit.mat(0x123044,{rough:.08,clear:1}),0,0,0,0,0,0,[1,1,.5]),m(kit.ball(.036,28),kit.glow(0x59dcff,1.7),0,0,-.021,0,0,0,[1,1,.45]),m(kit.ball(.014,10),kit.glow(0xffffff,1.6),.024,.026,-.03));eye.position.set(0,.025,-.155);eye.rotation.x=-.12;eye.userData.keep=true;
 // side fans in fat rings, tail boom with a fin, skids, antenna
 for(const s of[-1,1]){st.add(m(kit.torus(.062,.02,26),cream,s*.205,.0,.02,PI/2),m(kit.rbox(.05,.03,.05,.012),dark,s*.155,0,.02),m(kit.ball(.018,12),brass,s*.205,0,.02),m(kit.rbox(.115,.008,.02,.004),dark,s*.205,0,.02,0,.7),m(kit.rbox(.115,.008,.02,.004),dark,s*.205,0,.02,0,-.87));
  st.add(m(kit.tube([[s*.075,-.12,-.05],[s*.1,-.175,-.05],[s*.1,-.185,0],[s*.1,-.175,.06],[s*.075,-.12,.05]],.011,18),brass),m(kit.ball(.012,10),brass,s*.1,.075,-.085))}
 st.add(m(kit.cylZ(.045,.026,.15),shell,0,.02,.205),m(kit.torus(.04,.009,20),brass,0,.02,.15),m(kit.extrude([[-.015,-.01],[.055,-.01],[.085,.09],[.04,.105]],.014,.008),cream,0,.04,.225,0,-PI/2),m(kit.ball(.03,14),kit.plastic(C.amber),0,.02,.285));
 st.add(m(kit.cyl(.045,.06,.03),dark,0,.143,0),m(kit.cyl(.014,.014,.07),brass,0,.17,0));
 const gun=new THREE.Group();gun.add(m(kit.rbox(.06,.05,.08,.018),dark,0,0,0),m(kit.cylZ(.024,.028,.1),brass,0,0,-.075),m(kit.torus(.024,.009,18),kit.plastic(C.amber),0,0,-.125),m(kit.cylZ(.014,.014,.012),kit.mat(C.black),0,0,-.124));gun.position.set(0,-.135,-.06);gun.userData.keep=true;
 const rotor=new THREE.Group();for(let i=0;i<3;i++){const a=i*TAU/3,b=m(kit.rbox(.2,.012,.05,.006),cream,cos(a)*.11,0,-sin(a)*.11,.22,a,0),t=m(kit.rbox(.04,.014,.052,.006),kit.plastic(C.amber),cos(a)*.215,0,-sin(a)*.215,.22,a,0);b.rotation.order=t.rotation.order='YXZ';rotor.add(b,t)}rotor.add(m(kit.ball(.03,16),kit.plastic(C.amber),0,.012,0,0,0,0,[1,.8,1]));
 const R=kit.bake(rotor);R.position.y=.205;R.userData.keep=true;const gb=kit.bake(gun);gb.position.copy(gun.position);const eb=kit.bake(eye);eb.position.copy(eye.position);eb.rotation.copy(eye.rotation);
 g.add(kit.bake(st),R,gb,eb);g.userData={rotor:R,gun:gb,eye:eb};return g}
function makeDrone(team){const o=buildDrone(k,team);o.rotation.order='YXZ';S.add(o);return{o,team,pos:V(),vel:V(),yaw:0,pitch:0,fire:0,cool:rand(.4,.9),blink:rand(2,5),near:null,look:0,born:0}}
const chest=(a,o)=>o.set(a.pos.x,a.pos.y+a.height*.55,a.pos.z);
function stepDrone(a,F,d,i,n,dt){const s=now*2.2/1.6+i*TAU/n+a.id,yaw=a.yaw,fx=-sin(yaw),fz=-cos(yaw),rx=cos(yaw),rz=-sin(yaw);let side,fw,up;
 // yours floats in the upper left of the view, where you can enjoy it; others keep theirs over the right shoulder
 if(a.isMe){side=(i%2?1:-1)*(1.05+.42*(i>>1))+.08*sin(s*1.3);fw=1.75+.1*i;up=a.eye+.42+.2*(i>>1)}else{side=(i%2?-1:1)*(.75+.12*i)+.08*sin(s);fw=-.15-.1*i;up=a.height+.15+(i>1?.35:0)}
 v1.set(a.pos.x+rx*side+fx*fw,a.pos.y+up+.07*sin(s*2.1),a.pos.z+rz*side+fz*fw);
 if(!d.born){d.pos.copy(v1);d.pos.y+=1.2;d.born=1e-3;burst({pos:v1,n:8,colors:[a.team,k.C.cream],kind:'puff',size:.18,size2:.4,speed:1.2,life:.5,drag:3})}
 d.born=min(1,d.born+dt*2.5);if(d.pos.distanceToSquared(v1)>100)d.pos.copy(v1);
 v2.copy(v1).sub(d.pos);v3.copy(a.vel).sub(d.vel);d.vel.addScaledVector(v2,min(1,dt*90)).addScaledVector(v3,1-exp(-13*dt));if(!isFinite(d.vel.x))d.vel.set(0,0,0);d.pos.addScaledVector(d.vel,dt);
 // look for someone to shoot
 d.cool-=dt;d.look-=dt;const T0=d.near;if(d.look<=0){d.look=.2;d.near=null;let best=DRONE.range**2;if(G.phase==='play')for(const b of G.actors){if(b===a||!b.alive||b.protect>0||a.side&&a.side===b.side)continue;chest(b,v2);const D=v2.distanceToSquared(d.pos);if(D<best&&(!G.world||G.world.los(d.pos,v2))){best=D;d.near=b}}if(!T0&&d.near)d.cool=max(d.cool,.35)}
 let ty=a.yaw,tp=0;const b=d.near;if(b?.alive){chest(b,v2).sub(d.pos);ty=Math.atan2(-v2.x,-v2.z);tp=Math.atan2(v2.y,hypot(v2.x,v2.z));
  if(d.cool<=0){d.cool=max(.28,.9);droneFire(a,d,b)}}else if(d.cool<.2)d.cool=.2;
 let dy=(ty-d.yaw)%TAU;if(dy>PI)dy-=TAU;if(dy<-PI)dy+=TAU;d.yaw+=dy*(1-exp(-12*dt));d.pitch=damp(d.pitch,tp,12,dt);d.fire=max(0,d.fire-dt*7);d.blink-=dt;if(d.blink<-.13)d.blink=rand(1.8,5);
 const o=d.o,u=o.userData,lv=v3.copy(d.vel),lx=lv.x*cos(d.yaw)-lv.z*sin(d.yaw),lz=-lv.x*sin(d.yaw)-lv.z*cos(d.yaw),sc=easeOutBack(d.born)*(a.isMe?.8:1.1);
 o.position.copy(d.pos);o.position.x+=sin(d.yaw)*d.fire*.09;o.position.z+=cos(d.yaw)*d.fire*.09;o.rotation.set(d.pitch*.8-clamp(lz*.035,-.4,.4)+d.fire*.22,d.yaw,-clamp(lx*.05,-.5,.5)+.05*sin(s*2.7));o.scale.setScalar(sc);
 u.rotor.rotation.y+=dt*38;u.gun.position.z=-.06+d.fire*.05;const bl=d.blink<0?.12:1+d.fire*.15;u.eye.scale.set(1,bl,1)}
function droneFire(a,d,b){d.fire=1;v1.set(-sin(d.yaw)*.2,-.11,-cos(d.yaw)*.2).add(d.pos);const from=v1.clone(),to=chest(b,V()),dir=to.clone().sub(from).normalize();
 bus.emit('tracer',{from,to,def:DRONE,a,drone:true});burst({pos:from,n:4,colors:[0xc9f5ff,0x59dcff],kind:'spark',size:.07,speed:4,dir,spread:.35,life:.14,glow:2});
 damage?.(b,DRONE.damage*(tough?.(b,240)??1),{a,def:DRONE,pos:to,dir,head:false,melee:false,kind:'drone'});
 playFn(v=>v.tone({type:'square',f:1500,f2:520,t:.07,g:.11,lp:3800}).tone({type:'triangle',f:760,f2:240,t:.09,g:.22}).noise({f:4200,t:.025,g:.12}),{pos:a.isMe?null:from,vol:a.isMe?.5:.7})}

// ---- per-actor kit ----------------------------------------------------------------------------------------------------
let shell,ballG,capT,capB,warm=false;const kits=new Map(),spare=[];
function kitOf(a){let f=kits.get(a);if(f)return f;const o=spare.pop();f={a,team:a.team,shield:o?.shield||gmesh(shell,glassMat(0,a.team)),sOn:false,sT:0,sBreak:-1,sVel:V(),sOff:V(),sIn:false,pOwn:V(),qOwn:new THREE.Quaternion(),pBody:V(),qBody:new THREE.Quaternion(),bS:1,cF:1,bubble:o?.bubble||gmesh(ballG,glassMat(1,a.team,1),7),bOn:false,bT:0,bBreak:-1,
  top:o?.top||gmesh(capT,glassMat(2,0xeaf7ff,.07),7),bot:o?.bot||gmesh(capB,glassMat(2,a.team,.62),6),cOn:false,cT:0,cOpen:-1,cPos:V(),drones:[],heal:0,healT:0,scale:a.scale,fl:0,ad:0,emp:0,flick:0,alive:false,pend:null,fresh:true,arrive:true,shots:0};f.bubble.material.uniforms.uCol.value.set(a.team);if(o)for(const m of[f.shield,f.bubble,f.top,f.bot])for(const h of m.material.uniforms.uH.value)h.w=-1;kits.set(a,f);return f}
function drop(f){for(const m of[f.shield,f.bubble,f.top,f.bot])m.visible=false;for(const d of f.drones)S.remove(d.o);kits.delete(f.a);spare.push(f)}
/** Draw one of everything at pin-point size behind the loading screen, so the first shield of a match does not stall on a shader. */
function warmUp(){const a=G.me||G.actors[0];if(!a)return;const f=kitOf(a);warm=true;for(const m of[f.shield,f.bubble,f.bot,waves[0].m]){m.visible=true;m.scale.setScalar(1e-4)}for(const n in T){T[n].count=0;put(n,a.pos,q1,1e-4);T[n].visible=true;T[n].instanceMatrix.needsUpdate=true}}
function warmEnd(){warm=false;const f=kits.get(G.me||G.actors[0]);if(f)f.shield.visible=f.bubble.visible=f.bot.visible=false;waves[0].m.visible=false;waves[0].m.scale.setScalar(1)}
const mineView=a=>a.isMe&&a.alive,alone=a=>mineView(a)&&G.seats.length<2;
/** Glass for one pair of eyes. inn = these are the eyes behind it. */
function sitShield(f,inn){const m=f.shield,s=f.a.scale;m.position.copy(inn?f.pOwn:f.pBody).add(f.sOff);m.quaternion.copy(inn?f.qOwn:f.qBody);inn?m.scale.setScalar(1.05):m.scale.set(.96*s,1.05*s,.96*s);m.material.uniforms.uIn.value=inn?1:0}
function sitBubble(f,inn){const m=f.bubble,a=f.a,u=m.material.uniforms,s=(inn?1:.97*a.scale)*f.bS,c=inn?seatOf(a)?.camera:null;if(c)m.position.copy(c.position);else m.position.set(a.pos.x,a.pos.y+a.height*.52+.03*sin(now*2.3+a.id),a.pos.z);m.scale.set(s,s*1.06,s);u.uIn.value=inn?1:0;u.uFade.value=inn?.6:1}
function sitCapsule(f,inn){const T=f.top.material.uniforms;T.uIn.value=f.bot.material.uniforms.uIn.value=inn?1:0;T.uFade.value=f.cF*(inn?.9:1)}
/** Split screen: before somebody's picture is drawn, every glass that belongs to a person here goes where that somebody should see it. */
function glassFor(seat){if(G.seats.length<2)return;for(let i=0;i<G.seats.length;i++){const t=G.seats[i],f=t.actor&&kits.get(t.actor);if(!f)continue;const me=t===seat&&t.actor.alive;
  if(f.shield.visible){sitShield(f,t===seat&&f.sIn);f.shield.updateMatrixWorld()}if(f.bubble.visible){sitBubble(f,me);f.bubble.updateMatrixWorld()}if(f.top.visible)sitCapsule(f,me)}}
const has=(a,id)=>a.cards?.includes?.(id);
function shieldUp(a){const f=kitOf(a);f.sOn=true;f.sT=0;f.sBreak=-1;const p=a.pos,s=a.stats||{},c=a.team;for(const h of f.shield.material.uniforms.uH.value)h.w=-1;
 if(!a.isMe)burst({pos:v1.set(p.x-sin(a.yaw)*.9,p.y+a.height*.6,p.z-cos(a.yaw)*.9),n:7,colors:[c,0xffffff],kind:'spark',size:.08,speed:3.5,spread:1,life:.22,glow:1.5});
 if(s.blockFrost||has(a,'FrostGuard')){const r=s.blockFrost||7;wave('frost',p,r,{life:.62,h:.7});frostRing(p,r)}
 if(s.blockPull||has(a,'VacuumGuard')){const r=s.blockPull||11;for(let i=0;i<3;i++)wave('vacuum',p,r*(1-i*.12),{life:.5,h:.55,delay:i*.13,a});for(let i=0;i<26;i++){const t=i/26*TAU,q=r*rand(.5,.95);burst({pos:v1.set(p.x+cos(t)*q,p.y+rand(.2,1.2),p.z+sin(t)*q),n:1,colors:[0xb9a4ff,0xffffff,0x7a5cf0],kind:'spark',size:.1,speed:q*2.4,dir:v2.set(-cos(t)*.92-sin(t)*.35,.06,-sin(t)*.92+cos(t)*.35),spread:.04,life:.4,stretch:1.4,glow:1.4})}}
 if(s.blockBurst||has(a,'RadiantGuard'))wave('ring',p,3.2,{life:.35,h:.4,a});
 if(s.blockReload||has(a,'ReloadGuard'))pop('bolt',0,a.height+.35,0,{a,life:.7,size:.8,spin:7,vy:.5})}
function frostRing(p,r){for(let i=0,N=level()<1?20:30;i<N;i++){const t=i/N*TAU+rand(.15),far=i%3,q=r*(far===0?.93:far===1?.66:.4)*rand(.93,1.05),x=p.x+cos(t)*q,z=p.z+sin(t)*q,y=G.world?.ground?.(x,p.y+1,z)??p.y;if(abs(y-p.y)>1.6)continue;
  pop('crystal',x,y-.04,z,{life:rand(1.1,1.5),delay:q/r*.2,size:rand(.75,1.2)*(far?.72:1),yaw:-t+PI/2,tilt:.34,face:false})}
 for(let i=0;i<14;i++){const t=i/14*TAU;burst({pos:v1.set(p.x+cos(t)*r*.55,p.y+.2,p.z+sin(t)*r*.55),n:2,colors:[0xffffff,0xd9f3ff],kind:'puff',size:.3,size2:.7,speed:3,dir:v2.set(cos(t),.25,sin(t)),spread:.25,life:.6,drag:3})}}
function shieldDown(a){const f=kits.get(a);if(!f?.sOn)return;f.sOn=false;f.sBreak=0;f.sVel.copy(a.vel).multiplyScalar(.6);sitShield(f,f.sIn&&G.seats.length<2);
 for(const r of sides(a))if(!r.me||!a.alive)for(let i=0;i<4;i++)burst({eye:r.eye,pos:v1.set(a.pos.x-sin(a.yaw+(i-1.5)*.6)*1.05,a.pos.y+a.height*.53,a.pos.z-cos(a.yaw+(i-1.5)*.6)*1.05),n:4,colors:[a.team,0xffffff],kind:'shard',size:.07,speed:3,spread:.9,life:.6,gravity:9,bounce:true,glow:.6})}
function bubblePop(f,pos){const a=f.a;f.bOn=false;f.bBreak=0;sitBubble(f,alone(a));const c=f.bubble.position,r=f.bubble.scale.x;for(let i=0;i<22;i++){const u=rand(-1,1),t=rand(TAU),h=Math.sqrt(1-u*u);v2.set(h*cos(t),u,h*sin(t));v1.copy(c).addScaledVector(v2,r);burst({pos:v1,n:1,colors:[0xd8f6ff,0xffffff,a.team,0xffc9ef],kind:'drop',size:.1,speed:3.2,dir:v2,spread:.15,life:.5,gravity:8})}
 burst({pos:c,n:1,colors:[0xffffff],kind:'ring',size:r*1.2,size2:r*3,speed:0,life:.22,glow:1.2});playFn(v=>v.tone({f:420,f2:1700,t:.06,g:.4}).noise({type:'highpass',f:3500,t:.05,g:.25}).tone({f:900,f2:300,t:.12,g:.2,delay:.05}),{pos:a.isMe?null:a.pos,vol:.9})}
/** Stars for the one who gets them: small, low, left and right of the view. A star at your own chest would hide the street. */
function myStars(a,eye,n,c){const y=a.yaw;for(let i=0;i<n;i++){const sx=(i%2?-1:1)*rand(1.05,1.75),fw=-1.9;pop('star',sx*cos(y)+fw*sin(y),a.eye+rand(-1.25,-.95),-sx*sin(y)+fw*cos(y),{a,eye,life:rand(.7,.95),delay:i*.03,size:rand(.2,.34),color:i%3?c:0xffd257,vy:rand(1.3,2.1),spin:rand(-6,6),drag:1.4})}}
function cardBurst(a,id){const r=CARD?.(id)?.rarity,c=RAR[r]||RAR.rare,p=a.pos;wave('ring',p,2.4,{life:.55,h:.65,color:c,a});wave('ring',p,1.7,{life:.5,h:.45,color:0xffd257,delay:.12,a});
 const n=r==='epic'?12:r==='rare'?9:7;for(const w of sides(a)){if(w.me&&a.alive){myStars(a,w.eye,n-2,c);continue}for(let i=0;i<n;i++){const t=i/n*TAU,R=.75;pop('star',cos(t)*R,.15,sin(t)*R,{a,eye:w.eye,life:rand(.75,1.05),delay:i*.022,size:rand(.45,.8),color:i%3?c:0xffd257,vy:rand(2.2,3.4),vx:-sin(t)*1.3,vz:cos(t)*1.3,spin:rand(-7,7),drag:1.2})}}
 for(const r of sides(a))if(!r.me||!a.alive)pop('card',0,a.height+.65,0,{eye:r.eye,a,life:1.6,size:1.4,color:c,vy:.25,spin:0,yaw:0});
 burst({pos:v1.set(p.x,p.y+.3,p.z),n:18,colors:[c,0xffd257,0xfff1d6],kind:'chunk',size:.07,speed:6,dir:UP,spread:.55,life:1,gravity:9,drag:1,bounce:true})}
function healPlus(a,n){for(const r of sides(a)){const me=r.me&&a.alive,eye=r.eye;for(let i=0;i<n;i++){const big=rand(.7,1.1);if(me){const s=i%2?-1:1,y=a.yaw,sx=s*rand(.55,.95),fw=-1.5;v1.set(sx*cos(y)+fw*sin(y),a.eye+rand(-.75,-.5),-sx*sin(y)+fw*cos(y));pop('plus',v1.x,v1.y,v1.z,{a,eye,life:.8,delay:i*.07,size:big*.36,vy:.75,spin:rand(-1.5,1.5),roll:rand(-.2,.2)})}
  else{const t=rand(TAU),q=a.radius+.25;pop('plus',cos(t)*q,a.height*rand(.35,.8),sin(t)*q,{a,eye,life:rand(.8,1.05),delay:i*.08,size:big*.85,vy:1.15,spin:rand(-2,2),roll:rand(-.25,.25)})}}}}

/** Second Wind: a lethal hit that did not kill. A gold ring, a spray of stars and one big plus. */
function secondWind(a){wave('ring',a.pos,3.6,{life:.5,h:1,a});healPlus(a,3);for(const w of sides(a))if(w.me&&a.alive)myStars(a,w.eye,8,0xffc53a);else for(let i=0;i<8;i++){const t=i/8*TAU;pop('star',cos(t)*.6,a.height*.6,sin(t)*.6,{a,eye:w.eye,life:.7,size:.65,color:0xffc53a,vx:cos(t)*3,vz:sin(t)*3,vy:1.4,drag:3,spin:5})}}

const steps={shield(a,f,dt){const m=f.shield,u=m.material.uniforms;if(f.sBreak>=0){f.sBreak+=dt;u.uB.value=f.sBreak;f.sOff.addScaledVector(f.sVel,dt);if(f.sBreak>(f.sIn&&G.seats.length<2?.2:.8)){f.sBreak=-1;m.visible=false}}
  if(f.sOn){f.sT+=dt;const e=mineView(a)?seatOf(a)?.camera:null;f.sIn=!!e;f.sOff.set(0,0,0);u.uB.value=-1;u.uT.value=f.sT;m.visible=true;u.uCol.value.set(a.team);
   if(e){f.pOwn.copy(e.position);f.qOwn.copy(e.quaternion)}f.pBody.set(a.pos.x,a.pos.y+a.height*.53,a.pos.z);f.qBody.setFromEuler(e1.set(clamp(a.pitch,-.5,.5)*.5,a.yaw,0));
   // last third of a second: tiles blink, so both sides can read that it is about to go
   const left=a.shield?.t;f.flick=left>0&&left<.35?.5+.5*sin(now*45):0;u.uFlash.value=f.flick*.5}else if(f.sBreak>=0)u.uFlash.value=0;
  if(m.visible){sitShield(f,f.sIn&&G.seats.length<2);for(const h of u.uH.value)if(h.w>=0)h.w+=dt}},
 bubble(a,f,dt){const r=a.status?.bubble>0&&a.alive,m=f.bubble,u=m.material.uniforms;if(r&&!f.bOn){f.bOn=true;f.bT=0;f.bBreak=-1;m.visible=true}else if(!r&&f.bOn){if(a.alive)bubblePop(f);else{f.bOn=false;m.visible=false}}
  if(f.bBreak>=0){f.bBreak+=dt;u.uB.value=f.bBreak;if(f.bBreak>.22){f.bBreak=-1;m.visible=false}return}
  if(!f.bOn)return;f.bT+=dt;f.bS=f.bT<.5?max(.01,easeOutBack(f.bT/.5)):1;u.uB.value=-1;u.uS.value=now;u.uFlash.value=max(0,1-f.bT*2)*.6;
  sitBubble(f,alone(a));for(const h of u.uH.value)if(h.w>=0)h.w+=dt},
 // spawn protection: you arrive like a prize in a toy capsule, and it pops open the moment you can be hurt
 capsule(a,f,dt){if(a.protect>0&&a.alive&&f.arrive&&!f.cOn){f.capOk=true;f.arrive=false}const on=a.alive&&a.protect>0&&f.capOk,inn=mineView(a);if(!on)f.capOk=false;if(on&&!f.cOn){f.cOn=true;f.cT=0;f.cOpen=-1}else if(!on&&f.cOn){f.cOn=false;if(a.alive){f.cOpen=0;const p=f.bot.position;burst({pos:v1.set(p.x,p.y,p.z),n:12,colors:[a.team,0xffffff,0xffd257],kind:'star',size:.13,speed:4,spread:1,life:.55,drag:2,gravity:5});playFn(v=>v.tone({f:300,f2:900,t:.05,g:.35}).noise({f:1800,q:2,t:.05,g:.3}).thump(.25,180,.07),{pos:inn?null:a.pos,vol:.6})}else f.cOpen=9}
  if(!f.cOn&&f.cOpen<0)return;f.cT+=dt;const T=f.top,B=f.bot,s=a.scale,uT=T.material.uniforms,uB=B.material.uniforms;uB.uCol.value.set(a.team);let lift=0,fade=1,tip=0,w=1;
  if(f.cOn){const t=min(1,f.cT/.28);lift=(1-easeOutBack(t))*1.1;w=1+.035*sin(f.cT*26)*exp(-f.cT*5);f.cPos.set(a.pos.x,a.pos.y+a.height*.53,a.pos.z);uT.uFlash.value=uB.uFlash.value=.12*max(0,sin(f.cT*7-1))}
  else{f.cOpen+=dt;const t=f.cOpen;uT.uFlash.value=uB.uFlash.value=0;lift=t*3.6-t*t*3.2;tip=t*3.4;fade=1-smooth((t-.18)/.3);if(t>.5||f.cOpen>=9){f.cOpen=-1;T.visible=B.visible=false;return}}
  T.visible=B.visible=true;f.cF=fade;sitCapsule(f,alone(a));uB.uFade.value=fade;const S0=.9*s*w;
  T.position.copy(f.cPos);T.position.y+=lift*s;B.position.copy(f.cPos);if(!f.cOn)B.position.y-=f.cOpen*1.4;q1.setFromEuler(e1.set(0,a.yaw+tip*.4,-tip*.5));T.quaternion.copy(q1);T.scale.set(S0,S0*1.12,S0);for(const h of uT.uH.value)if(h.w>=0)h.w+=dt;for(const h of uB.uH.value)if(h.w>=0)h.w+=dt;B.scale.set(S0*(1+(f.cOn?0:f.cOpen*.7)),S0*1.12,S0*(1+(f.cOn?0:f.cOpen*.7)))},
 drones(a,f,dt){const n=a.alive?min(5,a.stats?.drones|0):0;while(f.drones.length<n)f.drones.push(makeDrone(a.team));while(f.drones.length>n){const d=f.drones.pop();S.remove(d.o);burst({pos:d.pos,n:10,colors:[a.team,k.C.cream,k.C.charcoal],kind:'chunk',size:.07,speed:4,spread:1,life:.9,gravity:9,bounce:true})}for(let i=0;i<n;i++)stepDrone(a,f,f.drones[i],i,n,dt)},
 // rampage: one toy flame per knockout circles your head; adrenaline: little lightning bolts race round your feet; empower: a charged star
 orbit(a,f,dt){if(!a.alive){f.fl=f.ad=f.emp=0;return}const st=a.stats||{},n=st.rampage||has(a,'Rampage')?min(5,a.streak||0):0,ad=(st.adrenaline>0||has(a,'Adrenaline'))&&a.hp<a.maxHp*.4;
  f.fl=damp(f.fl,n,7,dt);f.ad=damp(f.ad,ad?1:0,9,dt);f.emp=damp(f.emp,a.status?.empower?1:0,12,dt);if(f.fl<=.05&&f.ad<=.05&&f.emp<=.05)return;f.fe=(f.fe||0)-dt;f.ae=(f.ae||0)-dt;
  for(const r of sides(a)){const me=r.me,eye=r.eye;
   if(f.fl>.05){if(!me){const N=Math.ceil(f.fl-.04),ang=now*(1.5+.35*n);for(let i=0;i<N;i++){const g=min(1,f.fl-i),t=ang+i/N*TAU,b=1+.13*sin(now*17+i*2),w=1-.09*sin(now*17+i*2);
      v1.set(a.pos.x+cos(t)*.52*a.scale,a.pos.y+a.height+.12+.06*sin(now*5+i),a.pos.z+sin(t)*.52*a.scale);q1.setFromEuler(e1.set(0,-t-PI/2,.12));put('flame',v1,q1,.68*g*w,0xffffff,.74*g*b,eye)}}
    if(f.fe<0){const s=rand()<.5?-1:1,y=a.yaw,t=rand(TAU);me?v1.set(a.pos.x+s*rand(.7,1.1)*cos(y)-1.3*sin(y),a.pos.y+a.eye-.85,a.pos.z-s*rand(.7,1.1)*sin(y)-1.3*cos(y)):v1.set(a.pos.x+cos(t)*.4,a.pos.y+rand(.2,1),a.pos.z+sin(t)*.4);burst({pos:v1,eye,n:1,colors:[0xff8c1a,0xffc23a,0xff5a1c],kind:'glow',size:me?.035:.09,size2:.01,speed:1.2,dir:UP,spread:.25,life:.7,gravity:-2,glow:2.2,inherit:a.vel})}}
   if(f.ad>.05){if(!me)for(let i=0;i<4;i++){const t=-now*7+i*TAU/4;v1.set(a.pos.x+cos(t)*.6*a.scale,a.pos.y+.28+.1*sin(now*9+i*2),a.pos.z+sin(t)*.6*a.scale);q1.setFromEuler(e1.set(0,-t+PI/2,-.5));put('bolt',v1,q1,.62*f.ad,0xffffff,.62*f.ad,eye)}
    if(f.ae<0){const t=rand(TAU),y=a.yaw,s=rand()<.5?-1:1;me?v1.set(a.pos.x+s*.95*cos(y)-1.3*sin(y),a.pos.y+a.eye+rand(-.6,.4),a.pos.z-s*.95*sin(y)-1.3*cos(y)):v1.set(a.pos.x+cos(t)*.5,a.pos.y+.2,a.pos.z+sin(t)*.5);burst({pos:v1,eye,n:1,colors:[0xffe27a,0xffffff],kind:'spark',size:me?.03:.07,speed:3,dir:UP,spread:.12,life:.3,stretch:2,glow:2,inherit:a.vel})}}
   if(f.emp>.05){if(!me){const t=now*4,z=(.55+.08*sin(now*14))*f.emp;v1.set(a.pos.x+cos(a.yaw)*.45-sin(a.yaw)*.45,a.pos.y+a.height*.62,a.pos.z-sin(a.yaw)*.45-cos(a.yaw)*.45);q1.setFromEuler(e1.set(0,t,0));put('star',v1,q1,z,0xffb52e,z,eye)}
    else{const c=seatOf(a).camera,z=(.16+.03*sin(now*14))*f.emp;v1.set(.42,-.17+.01*sin(now*6),-1).applyQuaternion(c.quaternion).add(c.position);q1.copy(c.quaternion).multiply(q2.setFromAxisAngle(UP,now*4));put('star',v1,q1,z,0xffb52e,z,eye)}}}
  if(f.fe<0)f.fe=(a.isMe?.16:.13)/max(1,n);if(f.ae<0)f.ae=.09},
 /** Match point: a gold crown turns over that toy, through walls too, until the match is decided. You wear yours for the others. */
 crown(a,f,dt){const on=!won&&a.alive&&G.phase==='play'&&G.match?.point&&(G.match.points?.includes(a)||G.match.point===a);f.kg=damp(f.kg||0,on?1:0,on?7:14,dt);if(!on&&f.kg<.03){f.kg=0;return}
  const s=max(.01,easeOutBack(min(1,f.kg)))*max(1,.75+.25*a.scale),y=a.pos.y+a.height+.36*a.scale+.035*sin(now*2.4)+(1-f.kg)*.8;q1.setFromEuler(e1.set(.1*sin(now*1.7),now*1.3,.1*cos(now*1.7)));v1.set(a.pos.x,y,a.pos.z);
  f.kt=(f.kt||0)-dt;for(const r of sides(a)){if(r.me)continue;const d=eyeNear(v1)?.position.distanceTo(v1)||0,z=s*clamp(d/16,1,2.2);v1.y=y+(z-s)*.1;put('crown',v1,q1,z,0xffffff,z,r.eye);put('crownX',v1,q1,z,0xffffff,z,r.eye);   // far away it grows a little, so you still find it
   if(f.kt<0)burst({pos:v2.set(a.pos.x+rand(-.3,.3),y+rand(-.1,.25),a.pos.z+rand(-.3,.3)),eye:r.eye,n:1,colors:[0xffd257,0xfff1c4],kind:'spark',size:.045,size2:.01,speed:.5,dir:UP,spread:.6,life:.8,gravity:.8,drag:1,stretch:0,glow:2})}
  if(f.kt<0)f.kt=.16},
 // growing or shrinking answers with a big visible change around you
 size(a,f){if(!a.alive)return;const d=a.scale-f.scale;if(abs(d)<.02)return;const up=d>0;f.scale=a.scale;if(f.fresh)return;wave('ring',a.pos,up?3.4:1.5,{life:.5,h:up?.8:.35,color:a.team,a});burst({pos:v1.set(a.pos.x,a.pos.y+(up?.2:a.height),a.pos.z),n:up?22:14,colors:[0xfff1d6,0xffffff,a.team],kind:'puff',size:.25,size2:up?.8:.35,speed:up?5:2.5,dir:UP,spread:up?1:.6,life:.6,drag:3});if(up)seatOf(a)?.rig?.shake?.(.4)}};

export function init(scene){S=scene;beforeView(glassFor);import('../game/combat.js').then(m=>{damage=m.damage;tough=m.tough}).catch(()=>{});import('../game/stats.js').then(m=>CARD=m.cardById).catch(()=>{});
 shell=shellGeo();ballG=glassGeo(new THREE.IcosahedronGeometry(1,24));
 const dome=[];for(let i=0;i<=14;i++){const t=i/14*PI/2;dome.push([cos(t),sin(t)])}const L=(s,lip)=>glassGeo(k.lathe([...(s>0?[[1.045,lip-.01],[1.06,lip+.02],[1.05,lip+.055],[1.005,lip+.065]]:[[1.05,-.075],[1.075,-.05],[1.075,-.01],[1.03,.005]]),...dome.slice(1).map(([r,y])=>[max(r,.0001),s*(y*.98+.06)])].sort((a,b)=>a[1]-b[1]),48),y=>abs(y)<.085?1:0);capT=L(1,.005);capB=L(-1,0);
 buildToys();buildWaves();
 bus.on('shield',e=>{if(!e.a)return;e.on?shieldUp(e.a):shieldDown(e.a)});
 bus.on('block',e=>{const a=e.a,f=a&&kitOf(a);if(!f)return;if(f.sOn)sitShield(f,f.sIn&&G.seats.length<2);const b=e.bubble,pr=e.protect,m=b?f.bubble:pr?f.top:f.shield,free=e.guard||e.parry;let p=e.pos;if(!p&&e.by)p=chest(e.by,v3);v1.set(0,0,-1);if(p){v1.copy(p).sub(m.position);if(v1.lengthSq()<.01)v1.set(-sin(a.yaw),0,-cos(a.yaw));v1.normalize();if(!b&&!pr&&!free)v1.applyQuaternion(q1.copy(m.quaternion).invert())}if(!free){addHit(m,v1);if(pr)addHit(f.bot,v1)}if(b)return;
  if(free||pr){v2.copy(v1);p?v3.copy(p):v3.copy(a.pos).setY(a.pos.y+1)}else{v2.copy(v1).applyQuaternion(m.quaternion);v3.copy(m.position).addScaledVector(v2,m.scale.x)}burst({pos:v3,n:mineView(a)?6:12,colors:[0xffffff,a.team,0xffe9b0],kind:'spark',size:.09,speed:7,dir:v2,spread:.6,life:.25,stretch:1.5,glow:2});
  const s=a.stats||{};if(free||pr)return;if(s.blockWave||has(a,'ShockGuard')){wave('shock',a.pos,4.8,{life:.42,h:.95});wave('shock',a.pos,3.4,{life:.42,h:.5,delay:.07});for(let i=0;i<7;i++){const t=i/7*TAU+rand(.4);pop('bolt',a.pos.x+cos(t)*.9,a.pos.y+.6,a.pos.z+sin(t)*.9,{life:.5,size:rand(.8,1.2),vx:cos(t)*10,vz:sin(t)*10,vy:1.5,drag:2.5,spin:rand(-6,6),roll:rand(-1,1)})}seatOf(a)?.rig?.shake?.(.25)}});
 bus.on('heal',e=>{if(!e.a)return;const f=kitOf(e.a);if(e.wind)secondWind(e.a);else f.heal+=e.amount||0});
 bus.on('card',e=>{const a=e.a;if(!a||!e.id)return;if(a.alive)cardBurst(a,e.id);else kitOf(a).pend=e.id});
 bus.on('spawn',e=>{const a=e.a;if(!a)return;const f=kitOf(a);f.scale=a.scale;f.fresh=f.arrive=true;f.healT=.5;f.heal=0;if(f.pend){f.pendT=.35}});
 bus.on('finalko',()=>won=true);for(const n of['matchpoint','levelready','countdown','menu'])bus.on(n,()=>won=false);
 bus.on('ko',e=>{const f=kits.get(e.v);if(f){shieldDown(e.v);f.pendT=0}});
 // big toys shake the floor, small ones skitter: in the colours of the ground (trails.js); in water the rings answer
 const under=p=>G.fx.trails?.groundAt?.(p);
 bus.on('step',e=>{const a=e.a,p=a?.pos;if(!p||a.scale>=.8&&a.scale<=1.2||eyeDist(p)>35)return;const L=under(p);if(L?.wet)return;if(a.scale>1.2)burst({pos:p,n:4,colors:L?.puff||[0xe9dcc3,0xd3c3a4],kind:'puff',size:.16,size2:.45,speed:2.2,dir:UP,spread:.95,life:.4,drag:4});else if(a.sprint)burst({pos:p,n:1,colors:L?.puff||[0xfff1d6],kind:'puff',size:.07,size2:.16,speed:1,dir:UP,spread:.6,life:.3,drag:3})});
 bus.on('land',e=>{const a=e.a;if(a?.scale>1.2&&(e.speed||0)>4){const L=under(a.pos);if(L?.wet)return;wave('ring',a.pos,1.6+min(2,e.speed*.12),{life:.38,h:.28,color:L?.roll.getHex()??0xe6d5b3,color2:L?.puff[1]??0xfff6e4})}});
 bus.on('levelready',e=>{const s=(e.level||G.level)?.sky?.sun;if(s){const az=(s.az??40)*PI/180,el=(s.el??40)*PI/180;SUN.set(sin(az)*cos(el),sin(el),cos(az)*cos(el))}warmUp()})}
/** Every frame after the camera, so your own shield sits exactly on your eyes. */
export function update(dt){if(!S)return;if(warm)warmEnd();now+=dt;for(const n in T)T[n].count=0;
 for(const f of kits.values())if(!G.actors.includes(f.a))drop(f);
 for(const a of G.actors){if(a.horde)continue;const f=kitOf(a);
  if(a.shield?.on&&!f.sOn&&a.alive)shieldUp(a);else if(f.sOn&&(!a.shield?.on||!a.alive))shieldDown(a);
  for(const n in steps)steps[n](a,f,dt);if(a.alive)f.fresh=f.arrive=false;
  if(f.pendT>0&&a.alive&&(f.pendT-=dt)<=0){cardBurst(a,f.pend);f.pend=null}
  f.healT-=dt;if(a.stats?.regen>0&&a.alive&&a.hp<a.maxHp-1)f.heal+=a.stats.regen*dt;if(f.heal>=5&&f.healT<=0&&a.alive){healPlus(a,clamp(Math.round(f.heal/11),1,6));f.heal=0;f.healT=.45}}
 stepPops(dt);stepWaves(dt);for(const n in T){const m=T[n];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.who.needsUpdate=true}}}
