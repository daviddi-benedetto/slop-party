// The sky: real volumetric cumulus, marched ONCE per map into a wide panorama (the Unreal game did the same with six captures), then drawn as a dome for one texture read.
// The panorama holds light, not colour: r = sunlight straight through the cloud, g = sunlight bounced about inside, b = skylight, a = how solid. Colours and the glow round the
// sun are added when it is drawn, so the clouds can drift while the sun stays put, and reflections, haze and dome always agree.
import * as THREE from 'three';
import {G} from '../game/state.js';import {clamp,DEG} from '../util.js';

/** Colours of each arena, from the Unreal game's sky table (linear light): hor = at the horizon, top = overhead, amount of cumulus, high = thin ice clouds, lit / shade = the clouds' own tints, seed = which sky. */
export const LOOKS={
 Castle:{hor:[1,.64,.31],top:[.085,.25,.56],amount:.62,high:.5,lit:[1.42,1.08,.72],shade:[.42,.43,.64],seed:3},        // late gold under evening blue
 Suburb:{hor:[.70,.90,1],top:[.045,.27,.72],amount:.46,high:.3,lit:[1.36,1.29,1.14],shade:[.56,.68,.88],seed:11},       // a clear blue summer morning
 Stadium:{hor:[.56,.80,1],top:[.03,.20,.66],amount:.6,high:.25,lit:[1.34,1.24,1.08],shade:[.40,.52,.72],seed:5},        // clear blue match day
 NeonYard:{hor:[1,.44,.36],top:[.12,.13,.38],amount:.6,high:.9,lit:[1.35,.82,.62],shade:[.38,.27,.47],seed:21},         // the city lights are about to come on
 FrostLine:{hor:[.98,.72,.78],top:[.12,.33,.78],amount:.52,high:.8,lit:[1.28,1.14,1.06],shade:[.46,.52,.74],seed:8},    // cold rose over clear blue
 menu:{hor:[1,.92,.78],top:[.05,.30,.76],amount:.8,high:.3,lit:[1.36,1.26,1.08],shade:[.60,.70,.90],seed:2}};
const col=(v,d)=>Array.isArray(v)?new THREE.Color(...v):new THREE.Color(v??d);
/** A map's sky block with its painted colours laid over it. */
export function lookOf(id,s={}){if(s.night)return s;const L=LOOKS[id];if(!L)return s;const hor=col(L.hor);return{...s,look:L,id,top:col(L.top),horizon:hor,fog:{...s.fog,color:col(s.fog?.color,0xffe3c4).lerp(hor,.5)}}}

/* ---------- lights far away ---------- */
const WARM=[1,.56,.2],GOLD=[1,.72,.34],CREAM=[1,.88,.66],COOL=[.62,.82,1],TEAL=[.3,.9,.85],PINK=[1,.42,.5];
// A light needs something it could belong to: by day it shows only in front of hills, trees and houses (fx/blur.js fades it before open sky), so the day maps keep theirs low. In Neon Yard and at night lights may also hang in the dark air.
// shape, how many of them, lights in each, metres beyond the arena, height, colours, strength, twinkle. tower: windows above each other; string: fairy lights on a hanging line; mast: floodlights; slope: lamps up a hill; float: lanterns in the air; glint: sun on water and roofs
const FAR={
 Castle:[['tower',11,5,[22,52],[3,9],[GOLD,WARM],.85,.3],['string',7,8,[22,38],[4.5,7.5],[GOLD,WARM],.75,.3],['glint',7,4,[40,80],[3,8],[CREAM],.7,1]],
 Suburb:[['glint',13,3,[24,70],[3.5,9],[CREAM,CREAM,GOLD],.75,1],['tower',7,3,[30,60],[3.5,8],[CREAM],.6,.3]],
 Stadium:[['string',8,8,[24,44],[7,11],[GOLD,CREAM],.7,.3],['glint',12,3,[40,80],[5,12],[CREAM],.8,1]],
 NeonYard:[['tower',17,9,[34,76],[8,42],[WARM,GOLD,WARM,PINK,TEAL],.95,.3],['string',6,8,[24,40],[9,14],[GOLD,WARM],.8,.3],['float',7,2,[30,60],[14,30],[COOL,PINK],.7,.3]],
 FrostLine:[['slope',7,6,[22,62],[16,31],[GOLD,WARM],.62,.3],['string',6,7,[20,38],[18,23],[WARM,GOLD],.75,.3],['glint',6,3,[30,60],[17,26],[CREAM,COOL],.65,1]],                       // its snow lies 14 to 25 m high out there
 SlopPalace:[['float',10,3,[24,60],[8,30],[WARM,GOLD,PINK],.8,.3],['tower',8,6,[34,70],[4,16],[WARM,GOLD],.8,.3],['string',6,8,[22,34],[8,13],[GOLD,WARM],.7,.3]]};
// what comes on when it gets dark (and nothing glints then: there is no sun)
const DARK={
 Castle:[['float',10,4,[26,60],[9,28],[WARM,GOLD],.8,.3]],
 Suburb:[['string',8,9,[20,38],[6,10],[GOLD,WARM,PINK],.8,.3],['tower',8,4,[34,60],[4,10],[WARM,CREAM],.8,0]],
 Stadium:[['mast',6,8,[24,34],[19,25],[CREAM,COOL],.45,0]],
 FrostLine:[['slope',6,8,[24,66],[17,36],[GOLD,CREAM],.8,.3]]};
/** The lights round one arena that only the lens sees (fx/blur.js opens each into a coin of light): [x,y,z,r,g,b,strength,twinkle,in the air]. All far outside, above the walls. x, z, half = middle and half size of the part people play in. */
export function distantLights(id,night,x,z,half){let s=(LOOKS[id]?.seed||17)*7919+1;const r=()=>(s=Math.imul(s^s>>>15,2246822519)+0x6d2b79f5|0,((s^s>>>13)>>>0)/4294967296),out=[],mix=(a,b)=>a+(b-a)*r(),K=night?1.5:1.9;
 for(const[kind,n,m,D,Y,C,k,tw]of(FAR[id]||FAR.Suburb).filter(f=>!night||f[0]!=='glint').concat(night&&DARK[id]||[])){const a0=r()*6.283;for(let i=0;i<n;i++){const a=a0+(i+.2+.6*r())/n*6.283,d=half+mix(D[0],D[1]),y=mix(Y[0],Y[1]),c=C[r()*C.length|0],wide=7+7*r();
   for(let j=0;j<m;j++){const t=m>1?j/(m-1):0;let u=0,h=y,f=d;                                        // u: metres to the side, h: height, f: metres from the middle
    if(kind==='tower'){u=((j%3)-1)*2.6+(r()-.5)*1.6;h=Y[0]+(y-Y[0]+4)*(j+.6*r())/m}else if(kind==='string'){u=(t-.5)*2*wide;h=y-2.6*(1-(2*t-1)**2)+(r()-.5)*.3}else if(kind==='mast'){u=((j&3)-1.5)*2.3;h=y+(j>>2)*2.3}
    else if(kind==='slope'){u=(t-.5)*26+(r()-.5)*2;f=half+D[0]+(D[1]-D[0])*t;h=Y[0]+(Y[1]-Y[0])*t*(.6+.4*t)}else{u=(r()-.5)*22;h=y+(r()-.5)*7;f=d+(r()-.5)*8}
    const q=kind==='string'||kind==='float'?C[(i+j)%C.length]:c;out.push([x+Math.sin(a)*f+Math.cos(a)*u,h,z+Math.cos(a)*f-Math.sin(a)*u,...q,k*K*(.55+.45*r()),tw,0])}}}
 for(let i=0;i<54;i++){const a=i*2.39996,e=-.12+.62*r(),q=Math.cos(e),c=[GOLD,WARM,CREAM][i%3];out.push([Math.sin(a)*q,Math.sin(e),Math.cos(a)*q,...c,.6*K*(.35+.65*r()),.3,1])}      // round the camera itself: only behind the cards and the winners
  out.bare=night||id==='NeonYard'?1:0;                                                       // how much of a light stays when there is only open sky behind it
 return out}

/* ---------- drawing it ---------- */
export const SKY_GLSL=`uniform vec3 uTop,uHor,uGround,uSunCol,uSunDir;
vec3 skyColor(vec3 d){float h=max(d.y,0.),s=max(dot(d,uSunDir),0.);vec2 a=d.xz/max(length(d.xz),.001),b=uSunDir.xz/max(length(uSunDir.xz),.001);
 vec3 H=mix(uHor,mix(uHor,uTop,.38)+min(vec3(.05),uHor*.4),smoothstep(.2,-1.,dot(a,b))*.75);                   // the side away from the sun is cooler
 vec3 c=mix(H,uTop,1.-exp(-h*2.7-h*h*2.5));c=mix(c,H*1.05+uSunCol*.05,exp(-h*13.)*.45);      // pale band of haze on the horizon
 c+=uSunCol*(pow(s,5.)*.13+pow(s,40.)*.16+pow(s,420.)*.5);                                   // warm glow round the sun
 return mix(c,uGround,smoothstep(0.,-.32,d.y)*.85);}
`;
const CLOUD_GLSL=`uniform sampler2D uPano;uniform vec3 uLit,uShade;uniform vec2 uDrift;
vec4 cloudAt(vec3 d){float e=asin(clamp(d.y,0.,1.))/1.5707963;vec4 c=texture2D(uPano,vec2(atan(d.x,d.z)/6.2831853+uDrift.x,(sqrt(.36+1.6*e)-.6)/.8));return c*c*uDrift.y*smoothstep(-.01,.02,d.y);}
vec3 cloudColor(vec4 c,vec3 d){float m=dot(d,uSunDir),hg=.4816/pow(1.5184-1.44*m,1.5);        // light comes through the edges toward the sun: the silver lining
 return uLit*(c.r*(.40+.2*min(hg,14.))+c.g)+uShade*c.b;}
`;
export const skyUniforms=()=>{const c=()=>({value:new THREE.Color()});return{uTop:c(),uHor:c(),uGround:c(),uSunCol:c(),uSunDir:{value:new THREE.Vector3(0,1,0)},uPano:{value:null},uLit:c(),uShade:c(),uDrift:{value:new THREE.Vector2(0,0)},uNight:{value:new THREE.Vector4(0,0,0,1)}}};
/** Stars and the moon. uNight: how many stars, how big the moon (radians, 0 = there is a sun), seconds, strength of the soft lights that only reflections see. */
const NIGHT_GLSL=`uniform vec4 uNight;
vec3 stars(vec3 d){vec3 a=abs(d);vec2 q;float f;if(a.y>=a.x&&a.y>=a.z){q=d.xz/a.y;f=1.;}else if(a.x>a.z){q=d.yz/a.x;f=d.x>0.?2.:3.;}else{q=d.xy/a.z;f=d.z>0.?4.:5.;}
 q*=30.;vec2 i=floor(q);vec3 p=vec3(i,f*17.),h=fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);
 float m=h.z*h.z;m*=m*m;float r=length(q-i-.5-(h.xy-.5)*.7)/30.,s=smoothstep(.0011+.0021*m,.0003,r)*(.16+.5*h.z*h.z+2.4*m)*(.8+.2*sin(uNight.z*(1.5+h.x*3.)+h.y*50.));
 float band=dot(d,vec3(.52,.31,-.79));return mix(vec3(.72,.84,1.),vec3(1.,.86,.66),step(.72,h.x))*s+vec3(.030,.036,.075)*exp(-band*band*14.);}                      // a pale band across the sky
float dent(vec2 p,vec2 c,float r){float q=length(p-c)/r;return -.15*smoothstep(1.,.65,q)+.06*smoothstep(.3,0.,abs(q-1.06));}
/** A big clay moon with soft dents and a warm cheek. */
vec4 moon(vec3 d){vec3 X=normalize(cross(vec3(0.,1.,0.),uSunDir)),Y=cross(uSunDir,X);vec2 p=vec2(dot(d,X),dot(d,Y))/uNight.y;float r=length(p);if(r>1.05||dot(d,uSunDir)<0.)return vec4(0.);
 float l=clamp(dot(vec3(p,sqrt(max(0.,1.-r*r))),normalize(vec3(-.42,.5,.76))),0.,1.),k=1.+dent(p,vec2(-.34,.28),.23)+dent(p,vec2(.33,.36),.17)+dent(p,vec2(.12,-.34),.31)+dent(p,vec2(-.5,-.3),.14)+dent(p,vec2(.62,-.12),.13)+dent(p,vec2(-.08,.68),.12)+dent(p,vec2(-.17,-.72),.1);
 return vec4(mix(vec3(.40,.46,.74),vec3(1.32,1.24,1.02),smoothstep(.0,.8,l))*k,smoothstep(1.,.965,r));}
`;
const domeMat=(U,env=0,extra='')=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,uniforms:{...U,uEnv:{value:env}},
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:SKY_GLSL+CLOUD_GLSL+NIGHT_GLSL+`uniform float uEnv;varying vec3 vD;void main(){vec3 d=normalize(vD),q=d;${extra}vec3 c=skyColor(q);float s=dot(d,uSunDir);vec4 k=cloudAt(d);
  if(uEnv<.5){if(uNight.y>0.){if(d.y>0.)c+=stars(d)*uNight.x*smoothstep(.02,.3,d.y);vec4 m=moon(d);c=mix(c,m.rgb,m.a);}else c+=uSunCol*7.*smoothstep(.99925,.99955,s);}c=c*(1.-k.a)+cloudColor(k,d);
  if(uEnv>.5){c+=uSunCol*2.6*smoothstep(.8,.97,s);                                         // softboxes that only reflections see: they give plastic its shine
   c+=(uTop*.4+.6)*1.1*uNight.w*smoothstep(.86,.95,dot(d,normalize(vec3(-uSunDir.x,.75,-uSunDir.z))));
   c=mix(c,uGround*(.35+uSunCol*.32),smoothstep(.02,-.2,d.y));}
  gl_FragColor=vec4(c,1.);}`});

export class Sky{
 constructor(scene){const U=this.u=skyUniforms();U.uPano.value=blank();this.group=new THREE.Group();this.group.name='sky';scene.add(this.group);
  const g=new THREE.SphereGeometry(500,32,20),dome=this.dome=new THREE.Mesh(g,domeMat(U));dome.renderOrder=-100;dome.frustumCulled=false;this.group.add(dome);
  this.envScene=new THREE.Scene();const e=new THREE.Mesh(g,domeMat(U,1));e.frustumCulled=false;this.envScene.add(e);this.t=0;this.in=1}
 /** Colours at once; the clouds as soon as they are baked (onready), or at once when this sky was baked before. */
 set(s,sunDir,onready){const U=this.u,L=s.look||{};U.uTop.value.copy(col(s.top,0x4fa8ea));U.uHor.value.copy(col(s.horizon,0xcfe6f5));U.uGround.value.copy(col(s.ground,0x9c9468));U.uSunCol.value.copy(col(s.sun?.color,0xffe6c4)).multiplyScalar(s.night?.4:1);U.uSunDir.value.copy(sunDir);U.uNight.value.set(s.stars||0,s.night?s.moon??.075:0,0,s.night?.4:1);
  U.uLit.value.copy(L.lit?col(L.lit):col(s.sun?.color,0xffe6c4).lerp(new THREE.Color(1,1,1),.6).multiplyScalar(1.25));U.uShade.value.copy(L.shade?col(L.shade):U.uTop.value.clone().lerp(U.uHor.value,.45).multiplyScalar(.75));
  this.t=0;U.uDrift.value.set(0,0);const me=this.want={};if(!s.look&&!s.sun)return;                                                  // the empty sky of the very first frame needs no clouds
  bakeClouds(s.id||JSON.stringify([s.clouds,s.sun?.az,s.sun?.el]),{amount:L.amount??s.clouds??.5,high:L.high??.4,seed:L.seed??7,sun:sunDir},tex=>{if(this.want!==me)return;U.uPano.value=tex;this.in=G.phase==='play'?0:1;U.uDrift.value.y=this.in;onready?.()})}
 /** Clouds drift slowly out and back (about 3 degrees a minute): far enough to be alive, never so far that their sunny side is on the wrong side. */
 update(cam,dt){this.group.position.setFromMatrixPosition(cam.matrixWorld);this.t+=dt;this.u.uNight.value.z=this.t;const d=this.u.uDrift.value;d.x=.055*Math.sin(this.t*.0026);if(this.in<1){this.in=Math.min(1,this.in+dt/1.5);d.y=this.in}}
}
/** The menu's toy theatre gets the same clouds: a dome for its own small stage. The narrow lens there sees only the lowest strip of sky, so it shows a little more of it and turns blue sooner. */
export function menuSky(radius=60){const U=skyUniforms(),L=LOOKS.menu,sun=new THREE.Vector3(.55,.62,.35).normalize();U.uPano.value=blank();U.uTop.value.copy(col(L.top));U.uHor.value.copy(col(L.hor));U.uGround.value.set(0xc7dd8c);U.uSunCol.value.set(0xffe2b0);U.uSunDir.value.copy(sun);U.uLit.value.copy(col(L.lit));U.uShade.value.copy(col(L.shade));
 const m=new THREE.Mesh(new THREE.SphereGeometry(radius,32,24),domeMat(U,0,'{float a=atan(d.x,-d.z)*1.25,e=clamp(asin(d.y)*1.3,-1.5,1.5);q=normalize(vec3(d.x,d.y*3.4,d.z));d=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));}'));m.renderOrder=-100;m.frustumCulled=false;
 const ask=()=>bakeClouds('menu',{amount:L.amount,high:L.high,seed:L.seed,sun},t=>{U.uPano.value=t;U.uDrift.value.y=1});ask();let t=0;m.onBeforeRender=()=>{t+=1/60;if(!cache.has('menu')&&!jobs.some(j=>j.key==='menu'))ask();U.uDrift.value.x=.03*Math.sin(t*.006)};return m}

/* ---------- baking it ---------- */
const FULL='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HASH=`uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
 vec3 hash(ivec3 p,int n){p=((p%n)+n)%n;return vec3(pcg(uvec3(p)+uvec3(n*17+uSeed*131)))/4294967295.;}
`;
/** A block of tiling noise: r = Perlin puffed up with Worley, g b a = round billows at three sizes. */
const NOISE=`precision highp int;uniform float uZ;uniform int uSeed;varying vec2 vUv;
${HASH}
 float worley(vec3 p,int n){p*=float(n);ivec3 i=ivec3(floor(p));vec3 f=fract(p);float d=1.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec3 o=ivec3(x,y,z);vec3 q=vec3(o)+hash(i+o,n)-f;d=min(d,dot(q,q));}return 1.-sqrt(d);}
 float perlin(vec3 p,int n){p*=float(n);ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){ivec3 o=ivec3(k&1,(k>>1)&1,k>>2);vec3 v=vec3(o),w=mix(1.-u,u,v);r+=w.x*w.y*w.z*dot(hash(i+o,n)*2.-1.,f-v);}return r;}
 void main(){vec3 p=vec3(vUv,uZ);float a=worley(p,4),b=worley(p,8),c=worley(p,16),f=clamp(.5+.62*(perlin(p,4)+perlin(p,8)*.5+perlin(p,16)*.25),0.,1.),w=a*.6+b*.27+c*.13;
  gl_FragColor=vec4(mix(w,1.,f)*f*.6+f*.4,a,b,c);}`;
const TILE=48e3,BASE=1050,THICK=1900,EARTH=1.5e6;
/** Where the heaps stand, seen from above (48 km square): r = how far inside a heap, g = how tall it may grow. */
const WEATHER=`precision highp int;precision highp sampler3D;uniform sampler3D uVol;uniform int uSeed;uniform float uAmount;uniform vec3 uSun;varying vec2 vUv;
 vec4 look(sampler3D t,vec3 p){return textureLod(t,p,0.);}vec4 look(sampler2D t,vec2 p){return textureLod(t,p,0.);}        // fixed level: Direct3D unrolls loops that need gradients, and compiles for ages
${HASH}
 vec2 heaps(vec2 p,int n,float rad,float amt,float s0,float s1,vec2 acc){p*=float(n);ivec2 i=ivec2(floor(p));vec2 f=fract(p);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 o=ivec2(x,y);vec3 h=hash(ivec3(i+o,3),n),k=hash(ivec3(i+o,5),n);if(h.z>amt)continue;
   vec2 q=vec2(o)+.15+.7*h.xy-f;float a=k.y*6.28,s=mix(s0,s1,k.x*k.x);q=vec2(q.x*cos(a)+q.y*sin(a),(q.y*cos(a)-q.x*sin(a))*1.45);float r=1.-length(q)/(rad*mix(.55,1.,k.x));if(r>acc.x)acc=vec2(r,mix(acc.y,s,clamp((r-acc.x)*4.,0.,1.)));}
  return acc;}
 void main(){vec2 p=vUv;vec4 n=look(uVol,vec3(p*7.,.3)),m=look(uVol,vec3(p*7.,.8));p+=(vec2(n.r+n.g,m.r+m.g)-.95)*.011;
  vec2 a=heaps(p,14,.62,uAmount,.45,1.,vec2(0.));a=heaps(p,33,.47,uAmount*.6,.05,.22,a);
  vec2 s=uSun.xz/max(uSun.y,.2)*${(BASE+THICK*.35).toFixed(1)}/${TILE.toFixed(1)}+.5-vUv;a.x-=1.1*exp(-dot(s,s)*pow(${(TILE/1250).toFixed(2)},2.));                      // never a cloud over the sun itself
  gl_FragColor=vec4(clamp(a,0.,1.),0.,1.);}`;
const MARCH=`precision highp int;precision highp sampler3D;uniform sampler3D uVol;uniform sampler2D uMap;uniform vec3 uSun;uniform float uHigh;varying vec2 vUv;
 vec4 look(sampler3D t,vec3 p){return textureLod(t,p,0.);}vec4 look(sampler2D t,vec2 p){return textureLod(t,p,0.);}        // fixed level: Direct3D unrolls loops that need gradients, and compiles for ages
 const float B=${BASE.toFixed(1)},K=${THICK.toFixed(1)},E=${EARTH.toFixed(1)},S=.034;
 float hit(float s,float alt){float c=max(1.-s*s,1e-5);return(-s+sqrt(s*s+2.*alt*c/E))*E/c;}
 float dens(vec3 p,float alt,bool fine){float h=(alt-B)/K;if(h<=0.||h>=1.)return 0.;vec2 w=look(uMap,p.xz/${TILE.toFixed(1)}+.5).rg;if(w.r<=.002)return 0.;
  float y=h/mix(.12,1.,w.g);if(y>=1.)return 0.;float e=w.r*1.25-(1.-sqrt(1.-y*y))*.95;if(e<=-.35)return 0.;
  vec4 n=look(uVol,p/2600.);float big=smoothstep(.2,.5,w.g);if(big<1.)n=mix(look(uVol,p/1150.+.21)*1.5-.25,n,big);float puff=n.g*.55+n.b*.3+n.a*.15+(n.r-.5)*.35-.5,lift=smoothstep(0.,.35,y);float d=e+puff*mix(.35,1.05,lift)-.13;
  if(d<=0.)return 0.;d*=smoothstep(0.,.055,h+puff*.03);
  if(fine){vec4 q=look(uVol,p/610.+.37);float r=1.-(q.g*.5+q.b*.32+q.a*.18);d-=(mix(1.-r,r,lift)*.5-.07)*(1.-smoothstep(.1,.8,d));vec3 o=look(uVol,p/171.).gba;d-=(1.-dot(o,vec3(.5,.3,.2))-.35)*.13*(1.-smoothstep(.0,.3,d));}
  return clamp(d*2.7,0.,1.);}
 void main(){float v=vUv.y,e=(v*.6+v*v*.4)*1.5707963,a=(vUv.x)*6.2831853;vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));float s=d.y,c2=1.-s*s,t0=hit(s,B),t1=min(hit(s,B+K),t0+26000.);
  float T=1.,t=t0,far=0.,wt=0.;vec3 L=vec3(0.);bool in_=false;int miss=0;float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));t+=g*max(20.,t*.005);
  for(int i=0;i<230;i++){if(t>t1||T<.012)break;float st=max(18.,t*.0052);vec3 p=d*t;float alt=p.y+t*t*c2/(2.*E),q=dens(p,alt,in_);
   if(!in_){if(q>0.){in_=true;miss=0;t-=st*2.4;continue;}t+=st*3.2;continue;}
   if(q<=0.){if(++miss>7)in_=false;t+=st;continue;}miss=0;
   float tau=0.,l=26.,x=0.;for(int j=0;j<7;j++){x+=l;vec3 r=p+uSun*(x-l*.5);tau+=dens(r,alt+uSun.y*(x-l*.5),j<3)*l;l*=1.72;}tau*=S;
   float h=(alt-B)/K,one=exp(-tau),many=.60*exp(-tau*.24)+.30*exp(-tau*.055),pow_=mix(1.,1.-exp(-q*2.6-tau*.6),.42),sky=mix(.38,1.,smoothstep(0.,.8,h+.12))*(1.-.38*q);
   float k=exp(-S*q*st),w=T*(1.-k);L+=w*vec3(one,many*pow_,sky);far+=w*t;wt+=w;T*=k;t+=st;}
  if(wt>0.){float f=exp(-pow(far/wt/24000.,1.6));L*=f;T=1.-(1.-T)*f;}
  float th=hit(s,7600.);vec2 z=(d*th).xz,r=vec2(z.x*.8+z.y*.6,z.y*.8-z.x*.6);vec2 o=r/vec2(46000.,15000.);vec4 n=look(uVol,vec3(o,.13)),m=look(uVol,vec3(o*3.1+n.gb*.12,.61)),u=look(uVol,vec3(r/vec2(4200.,1900.)+m.gb*.25,.37));
  float ci=smoothstep(.42,.86,n.r*.62+m.r*.38)*(.45+.55*u.r)*mix(1.,u.g*1.5,.35)*uHigh*exp(-pow(th/60000.,2.))*.62;ci=clamp(ci,0.,.6);L+=T*ci*vec3(.55,.62,.55);T*=1.-ci;
  gl_FragColor=sqrt(clamp(vec4(L,1.-T),0.,1.)+(g-.5)/900.);}`;
let blankTex=null;const blank=()=>blankTex||=Object.assign(new THREE.DataTexture(new Uint8Array(4),1,1),{needsUpdate:true});
const cache=new Map(),jobs=[];let kit=null,busy=false;const KEEP=3;                                                    // finished skies kept: the menu's and the last two arenas
/** Forget everything (the graphics card lost its memory). */
export function dropSkies(){for(const c of cache.values())c.rt.dispose();cache.clear();jobs.length=0;kit=null;gen=null}
function tools(){if(kit)return kit;const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;const mat=(f,u)=>new THREE.ShaderMaterial({vertexShader:FULL,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false}),v=x=>({value:x});
 return kit={q,scene:new THREE.Scene().add(q),cam:new THREE.Camera(),noise:mat(NOISE,{uZ:v(0),uSeed:v(1)}),weather:mat(WEATHER,{uVol:v(null),uSeed:v(1),uAmount:v(.5),uSun:v(new THREE.Vector3())}),march:mat(MARCH,{uVol:v(null),uMap:v(null),uSun:v(new THREE.Vector3()),uHigh:v(.4)}),
  map:new THREE.WebGLRenderTarget(512,512,{depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping}),vol:null,px:new Uint8Array(4)}}
/** Draw one piece and wait for the graphics card, so we know what it cost. Returns milliseconds. */
function paint(m,rt,layer=0,x=0,y=0,w=rt.width,h=rt.height){const r=G.renderer,K=kit,was=r.getRenderTarget(),face=r.getActiveCubeFace(),ac=r.autoClear,tm=r.toneMapping,sh=r.shadowMap.autoUpdate;r.autoClear=false;r.toneMapping=THREE.NoToneMapping;r.shadowMap.autoUpdate=false;
 rt.scissorTest=true;rt.scissor.set(x,y,w,h);K.q.material=m;r.setRenderTarget(rt,layer);const t=performance.now();r.render(K.scene,K.cam);const gl=r.getContext(),pb=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);if(pb)gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,K.px);if(pb)gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pb);const ms=performance.now()-t;
 rt.scissorTest=false;r.setRenderTarget(was,face);r.autoClear=ac;r.toneMapping=tm;r.shadowMap.autoUpdate=sh;return ms}
/** Ask for a map's clouds. done(texture) comes at once when they are ready, else a moment later: the work is cut into slices of a few milliseconds. */
export function bakeClouds(key,o,done){const c=cache.get(key);if(c){cache.delete(key);cache.set(key,c);done(c.rt.texture);return}
 const j=jobs.find(j=>j.key===key);if(j){j.done.push(done);return}jobs.push({key,o,done:[done]});if(!busy){busy=true;setTimeout(work,0)}}
let gen=null,left=0;
/** One helping of baking between two pictures: 12 ms while loading or in the menu, 3 ms during play. A machine that needs a second per picture gets a bigger helping, or it would never finish. */
function work(){if(!G.renderer||document.hidden&&!navigator.webdriver){setTimeout(work,200);return}
 try{const play=G.phase==='play',t=performance.now(),gap=left?Math.min(t-left,1500):0,room=play?(gap>250?gap*.35:3):Math.max(G.booting?36:12,gap>60?gap*.6:0);
  do{if(!gen){if(!jobs.length){busy=false;left=0;return}gen=bake(jobs[0])}const g=gen.next(clamp(room*.7,3,60));if(g.done){gen=null;jobs.shift()}else if(g.value===1)break}while(performance.now()-t<room);left=performance.now();setTimeout(work,play?14:G.phase==='menu'?8:1)}
 catch(e){console.error('sky bake',e);gen=null;jobs.shift();busy=false;if(jobs.length){busy=true;setTimeout(work,50)}}}
export const stats={};
function*bake(j){const K=tools(),o=j.o,t0=performance.now(),r=G.renderer;let used=0,worst=0,slow=false;const note=ms=>{used+=ms;worst=Math.max(worst,ms)};
 if(!K.ready){const was=r.getRenderTarget(),tm=r.toneMapping,L=[K.noise,K.weather,K.march];r.setRenderTarget(K.map);r.toneMapping=THREE.NoToneMapping;for(const m of L){K.q.material=m;r.compile(K.scene,K.cam)}r.setRenderTarget(was);r.toneMapping=tm;      // the driver compiles on its own thread: come back when it is done
  while(performance.now()-t0<15000&&L.some(m=>{const p=r.properties.get(m).currentProgram;return p?.isReady&&!p.isReady()}))yield 1;K.ready=true}
 if(!K.vol){const mk=n=>{const v=new THREE.WebGL3DRenderTarget(n,n,n,{depthBuffer:false});Object.assign(v.texture,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,wrapR:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});return v};
  let n=128,v=mk(64);paint(K.noise,v,0);const p=paint(K.noise,v,0);if(p>4){n=64;slow=true}else{v.dispose();v=mk(n)}yield;                                          // a machine without a real graphics card gets a coarser block
  for(let z=0;z<n;z++){K.noise.uniforms.uZ.value=(z+.5)/n;note(paint(K.noise,v,z));if((z&3)===3||slow)yield}K.vol=v;K.slow=slow}
 const W=K.weather.uniforms,M=K.march.uniforms;W.uVol.value=M.uVol.value=K.vol.texture;M.uMap.value=K.map.texture;
 const setup=()=>{W.uSeed.value=o.seed;W.uAmount.value=o.amount;W.uSun.value.copy(o.sun);M.uSun.value.copy(o.sun);M.uHigh.value=o.high};setup();note(paint(K.weather,K.map));yield;
 let w=o.width||(G.settings?.quality==='low'?2048:4096);const mk=()=>new THREE.WebGLRenderTarget(w,w/4,{depthBuffer:false,wrapS:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});let rt=mk();
 if(!o.width){paint(K.march,rt,0,0,rt.height*.3|0,8,8);const ms=paint(K.march,rt,0,w*.3|0,rt.height*.3|0,64,32),all=ms/2048*w*w/4;let k=w;while(k>1024&&all*(k/w)**2>(navigator.webdriver?600:2600))k/=2;if(k!==w){rt.dispose();w=k;rt=mk()}yield}
 let sz=K.slow?48:160;const H=rt.height,band=K.slow?32:64;for(let y=0;y<H;y+=band)for(let x=0;x<w;){const n=Math.min(sz,w-x),goal=(yield)||9,ms=paint(K.march,rt,0,x,y,n,Math.min(band,H-y));note(ms);x+=n;sz=clamp(Math.round(n*clamp(goal/Math.max(ms,.3),.4,2.2)/16)*16,K.slow?64:16,w)}
 cache.set(j.key,{rt});while(cache.size>KEEP){const k=[...cache.keys()].find(k=>k!=='menu'&&k!==j.key);if(!k)break;cache.get(k).rt.dispose();cache.delete(k)}
 stats[j.key]={size:w,gpu:Math.round(used),wall:Math.round(performance.now()-t0),worst:Math.round(worst)};for(const f of j.done)f(rt.texture)}
