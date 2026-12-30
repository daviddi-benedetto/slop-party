// Explosions: solid clay fireball lobes that glow, cool, crack and vanish; shock ring, debris arcs, scorch mark, light flash.
// Five looks (fire, frost, goo, void, party) plus any weapon colour. All motion runs on the GPU from birth data in fixed pools.
import * as THREE from 'three';
import {mergeVertices} from './../../vendor/addons/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './../../vendor/addons/RoundedBoxGeometry.js';
import {bus,rand,pick,TAU,clamp} from '../util.js';import {G} from '../game/state.js';import {level} from './particles.js';import {REACH,spread,settle,surfaceAt} from './impacts.js';

/* ---------- palettes: hot -> cold, how strongly each step glows, dust colour, decal style (0 soot, 1 frost, 2 goo, 3 void, 4 dust) ---------- */
const MAXP=16,ramp=Array.from({length:MAXP*5},()=>new THREE.Color()),info=Array.from({length:MAXP},()=>new THREE.Vector4()),pals=[],byColor=new Map();
function palette(r,gloss,style,dust,bits,light){const i=pals.length%MAXP;r.forEach((c,k)=>ramp[i*5+k].set(c));info[i].set(gloss,style,0,0);return pals[i]={i,style,dust:new THREE.Color(dust),bits:bits.map(c=>new THREE.Color(c)),light:new THREE.Color(light),hex:r}}
const FIRE=palette([0xfff6d8,0xffd040,0xff7a1c,0xd23a16,0x6b3a2c],.12,0,0xf0d3a2,[0x3b2a28,0x54382c,0x8a5a3c,0xe0b78a],0xffa040),
 FROST=palette([0xffffff,0xc8f4ff,0x7fd4ff,0x4fa4e8,0xbfe6fa],.5,1,0xeafaff,[0xd8f6ff,0x9fe2ff,0x6cc4f7],0x9fe4ff),
 VOID=palette([0xffe6ff,0xd98cff,0x8a3df0,0x43208f,0x1c1238],.35,3,0xb48cf0,[0x2a1a4a,0x4b2a86,0xffc53a],0xa060ff),
 PARTY=palette([0xffffff,0xffef9a,0xffcf4a,0xff9a5c,0xfff1d6],.15,4,0xfff1d6,[0xef4b3f,0xffc93a,0x3fc16b,0x2f8bff,0xff78b9,0xfff1d6],0xffe0a0);
const hsl={h:0,s:0,l:0},cc=new THREE.Color();
/** A palette made from any weapon colour (green goo, teal plasma…), cached. */
function tinted(hex,goo){const key=hex+(goo?'g':'');let p=byColor.get(key);if(p)return p;cc.set(hex).getHSL(hsl,THREE.SRGBColorSpace);const H=hsl.h,S=clamp(hsl.s,.35,.95),q=(dh,s,l)=>new THREE.Color().setHSL((H+dh+1)%1,s,l,THREE.SRGBColorSpace).getHex();
 if(pals.length>=MAXP){let b=pals[4],bd=9;for(const [k,v] of byColor){cc.set(parseInt(k)).getHSL(hsl,THREE.SRGBColorSpace);const d=Math.abs(hsl.h-H);if(d<bd){bd=d;b=v}}return b}
 p=palette([q(-.04,1,.93),q(-.03,S,.72),q(0,S,.5),q(.02,S,.33),goo?q(.01,S*.9,.36):q(.03,S*.55,.17)],goo?.9:.3,goo?2:0,goo?q(-.02,S,.6):q(-.02,S*.55,.8),goo?[q(0,S,.5),q(-.02,S,.62),q(.02,S,.36)]:[q(.02,S*.5,.22),q(0,S,.45),q(-.02,S,.68)],q(0,S,.6));byColor.set(key,p);return p}
/** Which look does this explosion get? */
function lookOf(e){const d=e.def,p=d?.proj||{},id=(d?.id||'')+(d?.name||'');if(/clown|confetti|party|cake|balloon/i.test(id))return PARTY;if(p.pull)return VOID;if(p.frost)return FROST;const c=e.color??p.color;
 if(p.sticky)return tinted(c??0x7ddc3c,true);if(c===undefined||c===null||p.burn)return FIRE;cc.set(c).getHSL(hsl,THREE.SRGBColorSpace);return hsl.s<.25||hsl.h<.15||hsl.h>.95?FIRE:tinted(typeof c==='number'?c:cc.getHex())}

/* ---------- shaders ---------- */
const U={uT:{value:0},uSun:{value:new THREE.Vector3(.5,.7,.5).normalize()},uSunC:{value:new THREE.Color(1.25,1.1,.9)},uSky:{value:new THREE.Color(.62,.72,.9)},uGnd:{value:new THREE.Color(.5,.4,.32)},uRamp:{value:ramp},uInfo:{value:info}};
const HEAD=`attribute vec4 iA,iB,iC,iD;attribute vec3 iE;uniform float uT;
varying vec3 vN,vP,vE;varying vec4 vS;varying float vPal;
#include <fog_pars_vertex>
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float back(float x){x=clamp(x,0.,1.)-1.;return 1.+2.2*x*x*x+1.2*x*x;}
// The aim belongs to whoever looks: after its first bang the cloud tears open around the middle of the picture. Parts slide off the line of sight and stay slim beside it; the nearer the blast, the sooner and wider.
void open_(inout vec3 c,inout float s,float t,float seed){vec3 f=-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z),x=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x),y=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y),o=c-cameraPosition;float z=dot(o,f);if(z<.05)return;
 float nr=1.-ss(4.,14.,z),k=ss(mix(.12,.05,nr),mix(.22,.14,nr),t);if(k<=0.)return;vec3 l=o-f*z+(x*cos(seed)+y*sin(seed))*.03;float L=length(l),m=max(0.,.1+z*mix(.035,.065,nr)+s*1.16-L)*k;c+=l/max(L,1e-3)*m*.6;s=max(0.,s-m*.345);}
#define DEAD {gl_Position=vec4(2.,2.,2.,1.);return;}
`,
// billowy bumps on a sphere: rounded bulges with creases between them, and the slope for crisp per-pixel normals
BUMP=`float bump(vec3 d,float s,out vec3 g){d+=.24*sin(d.yzx*2.3+s*vec3(1.,1.4,.8));vec3 k1=vec3(2.1,1.3,-1.7),k2=vec3(-1.6,2.3,1.1),k3=vec3(3.4,-2.6,3.1);
 float a=dot(d,k1)+s,b=dot(d,k2)+s*1.7,c=dot(d,k3)+s*2.3;float x=sin(a),y=sin(b),z=sin(c);
 g=k1*cos(a)*sign(x)*.42+k2*cos(b)*sign(y)*.38+k3*cos(c)*sign(z)*.2;return abs(x)*.42+abs(y)*.38+abs(z)*.2;}
`,
FHEAD=`uniform float uT;uniform vec3 uSun,uSunC,uSky,uGnd;uniform vec3 uRamp[${MAXP*5}];uniform vec4 uInfo[${MAXP}];
varying vec3 vN,vP,vE;varying vec4 vS;varying float vPal;
#include <common>
#include <fog_pars_fragment>
vec3 rampAt(float h,int p){float x=clamp((1.-h)*4.,0.,3.999);int i=int(x);float f=smoothstep(.22,.78,fract(x));return mix(uRamp[p*5+i],uRamp[p*5+i+1],f);}
vec3 clay(vec3 c,vec3 N,vec3 V,float gloss){float l=dot(N,uSun);vec3 e=mix(uGnd,uSky,N.y*.5+.5)*.8+uSunC*smoothstep(-.25,1.,l)*1.35;vec3 H=normalize(uSun+V);
 return c*e+uSunC*pow(max(dot(N,H),0.),mix(14.,90.,gloss))*gloss*1.6+c*pow(1.-max(dot(N,V),0.),3.)*.35;}
`,TAIL=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
`;
// lobes: iA pos,birth  iB velocity,life  iC size,palette,seed,drag  iD rise,heat at birth,mode (0 burst, 1 implode, 2 dust),stretch  iE tint for dust
const lobeV=HEAD+BUMP+`varying float vHeat,vErode;
void main(){float t=uT-iA.w,u=t/iB.w;if(u<0.||u>=1.||iC.x<=0.)DEAD
 vec3 c;float s;if(iD.z>.5&&iD.z<1.5){c=iA.xyz+iB.xyz*u*u;s=iC.x*ss(0.,.25,u)*(1.-u*u*.9);}
 else{c=iA.xyz+iB.xyz*(1.-exp(-iC.w*t))/iC.w;c.y+=iD.x*t*t;s=iC.x*mix(.35,1.,back(u*5.))*(1.-(iD.z>1.5?1.:.72)*ss(.45,1.,u));}
 open_(c,s,t,iC.z);float d=distance(cameraPosition,c)-s*.5;s*=mix(ss(.4,3.4,d),ss(.7,4.8,d),ss(.05,.14,t));if(s<.004)DEAD                      // one big bang, then what hangs before your nose is gone
 vec3 dir=normalize(position),g;float se=iC.z+t*1.6;float b=bump(dir,se,g);vec3 p=dir*(.8+.36*b);
 float sp=length(iB.xyz);if(sp>.01){vec3 ax=iB.xyz/sp;float st=iD.w*(1.-ss(0.,.45,u));p+=ax*dot(p,ax)*st;}
 vec4 w=vec4(c+p*s,1.);vN=dir;vP=w.xyz;vE=iE;vS=vec4(se,u,iD.z,iC.z);vPal=iC.y;vHeat=iD.y;vErode=iD.z>1.5?0.:ss(.58,1.,u)*.8;
 vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,
lobeF=FHEAD+BUMP+`varying float vHeat,vErode;
void main(){vec3 dir=normalize(vN),g;float b=bump(dir,vS.x,g);if(b<vErode*.95-.02)discard;
 vec3 N=normalize(dir*1.15-.36*(g-dir*dot(g,dir))),V=normalize(cameraPosition-vP);bool in_=!gl_FrontFacing;if(in_)N=-N;float f=max(dot(N,V),0.),u=vS.y;int p=int(vPal+.5);vec3 c;
 if(vS.z>1.5){c=clay(vE*mix(.78,1.05,b),N,V,.05);}
 else{float crack=1.-smoothstep(.12,.5,b);float h=vHeat*(1.-u*1.25)+.2*f+.5*crack*(1.-u*.45)-.14+(b-.5)*.1;if(in_)h+=.35*(1.-u);float fr=smoothstep(2.,9.,length(cameraPosition-vP));h=clamp(h,0.,mix(.66,1.,fr));   // near fire keeps its colour and shape, only far fire is white
  
  vec3 k=rampAt(h,p);float e=smoothstep(.2,.95,h);c=mix(clay(k,N,V,uInfo[p].x),k*(mix(.8,1.1,fr)+2.6*h*h*fr),e);}
 gl_FragColor=vec4(c,1.);`+TAIL+'}';
// bits: iA pos,birth  iB velocity,life  iC size,palette,seed,spin  iD gravity,floor y,mode (0 thrown + one bounce, 1 fluttering paper, 2 crystal grown along iB),ember
const bitV=HEAD+`mat3 rot(vec3 a,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){float t=uT-iA.w,u=t/iB.w;if(u<0.||u>=1.||iC.x<=0.)DEAD
 vec3 c=iA.xyz,q=position,n=normal;float s=iC.x*(1.-ss(.72,1.,u));
 if(iD.z>1.5){vec3 up=normalize(iB.xyz),x=normalize(cross(up,vec3(.31,.2,.93))),z=cross(x,up);mat3 m=mat3(x,up,z)*rot(vec3(0.,1.,0.),iC.z);float gr=back(t*11.);q=m*(q*vec3(s,s*gr,s));n=m*n;}
 else{float a;vec3 ax=normalize(vec3(sin(iC.z*3.1),cos(iC.z*5.3),sin(iC.z*7.7)+.2));
  if(iD.z>.5){float k=3.2;c+=iB.xyz*(1.-exp(-k*t))/k;c.y-=iD.x*max(0.,t-.25)*ss(0.,.6,t);c.xz+=vec2(sin(t*5.+iC.z),cos(t*4.3+iC.z*2.))*.12*ss(.1,.7,t);a=iC.w*t+iC.z;float fl=iD.y+.03;if(c.y<fl){c.y=fl;a=1.57;ax=vec3(1.,0.,0.);}}
  else{float g=iD.x,y0=max(c.y-iD.y,0.),th=(iB.y+sqrt(iB.y*iB.y+2.*g*y0))/g,vy=(g*th-iB.y)*.4,t2=2.*vy/g;float a1=min(t,th),r=clamp(t-th,0.,t2);
   c+=iB.xyz*a1;c.y-=.5*g*a1*a1;c.xz+=iB.xz*.45*r;c.y+=vy*r-.5*g*r*r;c.y=max(c.y,iD.y+s*.3);a=iC.w*(a1+r*.6)+iC.z;}
  mat3 m=rot(ax,a);q=m*q*s;n=m*n;}
 s=ss(.3,1.,distance(cameraPosition,c));if(s<=0.)DEAD
 vec4 w=vec4(c+q*s,1.);vN=n;vP=w.xyz;vE=iE;vS=vec4(iC.z,u,iD.w*(1.-ss(0.,.5,t)),t);vPal=iC.y;
 vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,
bitF=FHEAD+`void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;int p=int(vPal+.5);vec3 c=clay(vE,N,V,max(.2,uInfo[p].x));
 c=mix(c,rampAt(.35+vS.z*.6,p)*(1.+vS.z*2.),smoothstep(0.,.5,vS.z));gl_FragColor=vec4(c,1.);`+TAIL+'}';
// ring: a fat rolling hoop of dust. iB surface normal,life  iC reach,palette,seed,thickness
const BASIS=`mat3 frame(vec3 n){vec3 a=abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),x=normalize(cross(a,n));return mat3(x,n,cross(x,n));}
`,
ringV=HEAD+BASIS+`void main(){float t=uT-iA.w,u=t/iB.w;if(u<0.||u>=1.||iC.x<=0.)DEAD
 float R=iC.x*(1.-pow(1.-u,3.)),th=iC.w*ss(0.,.12,u);float a=uv.x*6.28318,b=uv.y*6.28318;
 float l=abs(sin(a*4.+iC.z))*.6+abs(sin(a*6.5-iC.z*2.))*.4;th*=ss(.8,5.,distance(cameraPosition,iA.xyz+frame(iB.xyz)*(vec3(cos(a),0.,sin(a))*R)));th*=max(0.,(.55+.75*l)*(1.-ss(.15,.9,u)*.5)-ss(.25,.95,u)*1.05);R+=l*iC.w*.5;
 vec3 o=vec3(cos(a),0.,sin(a)),nn=o*cos(b)+vec3(0.,sin(b),0.);mat3 m=frame(iB.xyz);vec3 c=iA.xyz+m*(o*R+nn*vec3(1.25,1.,1.25)*th+vec3(0.,th*.55,0.));
 vN=m*nn;vP=c;vE=iE;vS=vec4(l,u,0.,0.);vPal=iC.y;vec4 mvPosition=viewMatrix*vec4(c,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,
ringF=FHEAD+`void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);int p=int(vPal+.5);float h=1.-smoothstep(0.,.38,vS.y);
 vec3 c=mix(clay(vE*mix(.8,1.04,vS.x),N,V,.05),rampAt(.45+.5*h,p)*(1.+1.8*h),h*.9);gl_FragColor=vec4(c,1.);`+TAIL+'}';
// flat marks on the surface: iB normal,life  iC radius,palette,seed  iD style  iC.w iD.yzw how far the surface goes (spread() in impacts.js): a mark ends where its wall ends
const markV=HEAD+BASIS+`varying vec2 vQ;flat varying vec4 vL;void main(){vL=vec4(iC.w,iD.yzw);float t=uT-iA.w,u=t/iB.w;if(u<0.||u>=1.||iC.x<=0.)DEAD
 mat3 m=frame(iB.xyz);vec3 c=iA.xyz+m*vec3(position.x,0.,position.y)*iC.x;vQ=position.xy;vN=iB.xyz;vP=c;vE=iE;vS=vec4(iC.z,u,iD.x,t);vPal=iC.y;vec4 mvPosition=viewMatrix*vec4(c,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,
markF=FHEAD+REACH+`varying vec2 vQ;flat varying vec4 vL;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
void main(){float r=length(vQ),a=atan(vQ.y,vQ.x),s=vS.x,t=vS.w,lim=reach(vL,vQ);if(r>lim)discard;int p=int(vPal+.5);vec3 N=normalize(vN),V=normalize(cameraPosition-vP),c;float al,st=vS.z;
 float lob=abs(sin(a*2.5+s))*.5+abs(sin(a*4.+s*2.))*.3+abs(sin(a*7.-s))*.2,n=vn(vQ*5.+s*9.);
 if(st>1.5&&st<2.5){float e=.5+.42*lob*lob,k=min(e*min(1.,.45+t*9.),lim)-r;al=smoothstep(0.,.02,k)*.96;vec3 u=normalize(cross(abs(N.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),N)),w=cross(u,N);   // goo: burnt dark in the middle, a thick lip round it that glows for a moment and cools
  float lip=1.-smoothstep(.02,.13,k),burn=smoothstep(.06,.3,k+(n-.5)*.2);vec3 M=normalize(N+(u*vQ.x+w*vQ.y)/max(r,.05)*(lip*1.1-.25)+(n-.5)*.5*u);
  c=clay(mix(uRamp[p*5+3]*.34,vec3(.028,.024,.018)+uRamp[p*5+4]*.16,burn),M,V,.22);c+=uRamp[p*5+2]*(lip*smoothstep(0.,.03,k)*1.5+.25*(1.-burn))*exp(-t*2.1);}
 else{float e=.58+.34*lob+.12*(n-.5),k=1.-r/e;al=smoothstep(0.,.42,k+(n-.5)*.22)*smoothstep(0.,.09,lim-r);
  if(st>.5&&st<1.5){float cr=vn(vQ*9.+s);c=clay(mix(vec3(.62,.86,1.),vec3(.95,.99,1.),smoothstep(.3,.7,cr))*.52,N,V,.35);al*=.78;}
  else{vec3 dk=st>3.5?uRamp[p*5+4]:st>2.5?vec3(.03,.014,.075):vec3(.035,.022,.018);al*=st>3.5?.26:.82;c=dk*mix(1.7,.8,smoothstep(0.,.8,k))*(st>3.5?.55:1.);
   float ve=abs(vn(vQ*6.+s*3.)-.5),em=(1.-smoothstep(.05,1.2,t+r*.5))*(1.-smoothstep(.015,.06,ve))*smoothstep(.1,.5,k)*step(st,3.5);c+=uRamp[p*5+2]*em*2.6;}}
 al*=1.-smoothstep(.75,1.,vS.y);if(al<.01)discard;gl_FragColor=vec4(c,al);`+TAIL+'}';
// flash: a camera-facing fat star for a few frames. iC size,palette,seed
const flashV=HEAD+`varying vec2 vQ;void main(){float t=uT-iA.w,u=t/iB.w;if(u<0.||u>=1.||iC.x<=0.)DEAD
 vec3 c=iA.xyz,d=cameraPosition-c;float L=length(d),s=iC.x*(.55+.6*(1.-pow(1.-u,3.)));s=min(s,L*.55);c+=d/L*min(L*.3,iC.x*.35);
 float a=iC.z,ca=cos(a),sa=sin(a);vec2 q=mat2(ca,sa,-sa,ca)*position.xy;vQ=position.xy;vS=vec4(iC.z,u,L,0.);vPal=iC.y;vN=vec3(0.,1.,0.);vP=c;vE=iE;
 vec4 mvPosition=viewMatrix*vec4(c,1.);mvPosition.xy+=q*s;gl_Position=projectionMatrix*mvPosition;
}`,
flashF=FHEAD+`varying vec2 vQ;void main(){float r=length(vQ),a=atan(vQ.y,vQ.x),u=vS.y;int p=int(vPal+.5);float ray=pow(abs(cos(a*3.5)),4.)*.55+pow(abs(cos(a*2.+.7)),5.)*.35,e=.34+.7*ray*(1.-u*.5);
 float k=1.-r/e,al=smoothstep(0.,.3,k),g=exp(-r*r*7.)*(1.-smoothstep(.7,1.,r));float f=(1.-u)*(1.-u);vec3 c=mix(uRamp[p*5+1],uRamp[p*5],smoothstep(0.,.5,k))*al*2.4+uRamp[p*5+2]*g*.8;
 gl_FragColor=vec4(c*f*smoothstep(.5,6.,vS.z),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

/* ---------- pools ---------- */
const pools=[];let clock=0,warm=0;
class Pool{constructor(geo,vs,fs,n,o={}){this.n=n;this.h=0;this.top=0;this.end=-1;const g=this.g=new THREE.InstancedBufferGeometry();g.index=geo.index;for(const k of['position','normal','uv'])if(geo.attributes[k])g.setAttribute(k,geo.attributes[k]);
  this.a=['iA','iB','iC','iD','iE'].map((k,i)=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(n*(i<4?4:3)),i<4?4:3);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b);return b});this.lo=1e9;this.hi=-1;
  const m=new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...U},fog:!o.noFog,side:o.side??THREE.FrontSide,transparent:!!o.transparent,depthWrite:!o.transparent,blending:o.blending??THREE.NormalBlending});
  if(o.offset){m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-8}
  const x=this.mesh=new THREE.Mesh(g,m);x.frustumCulled=false;x.renderOrder=o.order||0;x.name='blast';x.visible=false;pools.push(this)}
 put(px,py,pz,delay,vx,vy,vz,life,c0,c1,c2,c3,d0,d1,d2,d3,col){if(clock>this.end){this.h=this.top=0}const i=this.h;this.h=(i+1)%this.n;this.top=Math.max(this.top,i+1);const b=clock+delay,[A,B,C,D,E]=this.a,q=i*4;
  let r=A.array;r[q]=px;r[q+1]=py;r[q+2]=pz;r[q+3]=b;r=B.array;r[q]=vx;r[q+1]=vy;r[q+2]=vz;r[q+3]=life;r=C.array;r[q]=c0;r[q+1]=c1;r[q+2]=c2;r[q+3]=c3;r=D.array;r[q]=d0;r[q+1]=d1;r[q+2]=d2;r[q+3]=d3;
  if(col){E.array[i*3]=col.r;E.array[i*3+1]=col.g;E.array[i*3+2]=col.b}this.end=Math.max(this.end,b+life);if(i<this.lo)this.lo=i;if(i>this.hi)this.hi=i}
 flush(){const on=clock<=this.end;this.mesh.visible=on||warm>0;this.g.instanceCount=Math.max(1,this.top);if(this.hi<0)return;
  for(const a of this.a){a.clearUpdateRanges();a.addUpdateRange(this.lo*a.itemSize,(this.hi-this.lo+1)*a.itemSize);a.needsUpdate=true}this.lo=1e9;this.hi=-1}
 clear(){this.a[2].array.fill(0);this.end=-1;this.h=this.top=0;this.lo=0;this.hi=this.n-1}}
let LOBE,ROCK,CRYS,CARD,RING,MARK,FLASH,scene0=null;const lights=[];
const lumpy=()=>{let g=new THREE.IcosahedronGeometry(.5,2);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);const p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const m=Math.max(Math.abs(v.x),Math.abs(v.y)*1.15,Math.abs(v.z)*.9),k=.4/m*.55+.42;v.multiplyScalar(k*(1+.07*Math.sin(v.x*9+v.y*7)+.06*Math.sin(v.z*11)));p.setXYZ(i,v.x,v.y*.85,v.z)}g.computeVertexNormals();return g};
export function init(scene){scene=scene||G.scene;if(!scene||LOBE)return;scene0=scene;
 let s=new THREE.IcosahedronGeometry(1,3);s.deleteAttribute('uv');s.deleteAttribute('normal');s=mergeVertices(s,1e-4);
 LOBE=new Pool(s,lobeV,lobeF,420,{side:THREE.DoubleSide});ROCK=new Pool(lumpy(),bitV,bitF,160);
 const cr=new THREE.LatheGeometry([[0,0],[.2,0],[.27,.55],[.2,.8],[0,1]].map(a=>new THREE.Vector2(...a)),6).toNonIndexed();cr.computeVertexNormals();CRYS=new Pool(cr,bitV,bitF,120);
 CARD=new Pool(new RoundedBoxGeometry(1,.6,.14,1,.06),bitV,bitF,260);
 const tr=new THREE.PlaneGeometry(1,1,72,9);RING=new Pool(tr,ringV,ringF,14,{side:THREE.DoubleSide});
 const qd=new THREE.PlaneGeometry(2,2);MARK=new Pool(qd,markV,markF,32,{transparent:true,offset:true,side:THREE.DoubleSide,order:1});
 FLASH=new Pool(qd,flashV,flashF,14,{transparent:true,noFog:true,blending:THREE.AdditiveBlending,order:6,side:THREE.DoubleSide});
 for(const p of pools)scene.add(p.mesh);
 for(let i=0;i<2;i++){const l=new THREE.PointLight(0xffa040,0,12,1.6);l.castShadow=false;l.position.set(0,-50,0);l.userData={t:9,life:1,peak:0};scene.add(l);lights.push(l)}
 clearAll()}
export function clearAll(){for(const p of pools)p.clear();for(const l of lights){l.intensity=0;l.userData.t=9}queue.length=0;clock=0;warm=3;for(const p of pools)p.flush()}

/* ---------- one explosion ---------- */
const v=new THREE.Vector3(),o=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Vector3(),tn=new THREE.Vector3(),bt=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),
 DIRS=[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]].map(a=>new THREE.Vector3(...a)),queue=[];let heat=0;
const floorUnder=(p,r)=>{try{const y=G.world?.ground?.(p.x,p.y+.3,p.z);if(y!==null&&y!==undefined&&isFinite(y))return y}catch{}return G.world?p.y-r*4:0};
/** Direction in the open half space around the surface normal n (k 0 = anywhere, 1 = hugs the normal). */
const outward=k=>{do v.set(rand(-1,1),rand(-1,1),rand(-1,1));while(v.lengthSq()>1||v.lengthSq()<.05);v.normalize();if(n.lengthSq()){const d=v.dot(n);if(d<.05)v.addScaledVector(n,-2*d+.05);v.addScaledVector(n,k).normalize()}return v};
const spray=x=>{try{G.fx?.particles?.burst?.(x)}catch{}};
const tn2=new THREE.Vector3(),tp=new THREE.Vector3(),tq=new THREE.Vector3(),mp=new THREE.Vector3(),mn=new THREE.Vector3(),mx=new THREE.Vector3(),my=new THREE.Vector3(),lims=[0,0,0,0];
/** Lays a mark on what is really there: on the visible face, cut off where that face ends. Nothing to lie on = no mark. */
function mark(p,nn,R,delay,life,i,style,dust){mp.copy(p);mn.copy(nn);try{surfaceAt(p,nn,mp,mn);if(mn.dot(nn)<.97&&Math.abs(nn.y)<.7){tn2.copy(nn);settle(mp,tn2,Math.min(R,1));mn.copy(tn2)}else settle(mp,mn,Math.min(R,1))}catch{}mn.normalize();mx.set(0,1,0);if(Math.abs(mn.y)>.9)mx.set(1,0,0);mx.cross(mn).normalize();my.crossVectors(mx,mn).multiplyScalar(R);mx.multiplyScalar(R);
 if(spread(mp,mn,mx,my,lims)<.07)return false;mp.addScaledVector(mn,.014);MARK.put(mp.x,mp.y,mp.z,delay,mn.x,mn.y,mn.z,life,R,i,rand(TAU),lims[0],style,lims[1],lims[2],lims[3],dust);return true}
/** A shock wave (shield, dive, a friend's drink) is a wall of air and dust that runs along the floor: a fireball would only blind the one who made it. */
function wave(P,r,K){const y=floorUnder(o,r),low=o.y-y<2.2&&o.y>=y-.3,i=P.i,m=Math.max(5,Math.round(16*K)),a0=rand(TAU);if(low)o.y=y+.05;
 RING.put(o.x,o.y,o.z,0,0,1,0,.36,r,i,rand(TAU),.34,0,0,0,0,P.dust);RING.put(o.x,o.y,o.z,.07,0,1,0,.4,r*.66,i,rand(TAU),.22,0,0,0,0,P.dust);
 for(let k=0;k<m;k++){const a=a0+k/m*TAU+rand(-.15,.15),R=r*rand(.8,1)*6,c=k&1;LOBE.put(o.x,o.y+.1,o.z,.01,Math.cos(a)*R,rand(.4,1.4),Math.sin(a)*R,rand(.34,.48),rand(.16,.3)*(c?1:1.25),i,rand(TAU),6,.3,c?.75:0,c?0:2,.6,P.dust)}
 if(low)mark(o,UP,r*.55,0,3,i,4,P.dust);
 spray({pos:o,n:Math.round(16*K),colors:[P.hex[1],P.hex[2]],kind:'spark',size:.07,size2:.01,speed:r*3+3,dir:UP,spread:.95,life:.35,gravity:12,drag:2.4,stretch:1.4,glow:2.6});
 const L=lights[0].userData.t/lights[0].userData.life>=lights[1].userData.t/lights[1].userData.life?lights[0]:lights[1];L.color.copy(P.light);L.position.copy(o);L.position.y+=.6;L.distance=r*2.5;Object.assign(L.userData,{t:0,life:.26,peak:5*r})}
/** Spawn the whole effect. e = the bus event {pos,r,a,def,color}. */
export function blast(e){if(!LOBE||!e?.pos)return;const P=lookOf(e),r=clamp(e.r||3,.8,14),low=[.5,.65,.85,1][level()+1];heat+=1;const K=low*clamp(1.35-heat*.12,.4,1),F=clamp(Math.sqrt(r/3.2),.82,1.5),N=K*clamp(r/3.2,.8,1.6);o.copy(e.pos);   // F, N: a big blast burns longer and has more parts, a small one is a pop
 if(e.wave)return wave(P,r,K);
 // find the surface it went off against: marks and rings lie on it, the fireball is pushed out of it
 n.set(0,0,0);let near=r*.55+.35,hit=null,two=null;const reachM=near;if(G.world?.ray)for(const d of DIRS){let h=null;try{h=G.world.ray(o,d,reachM)}catch{}if(!h)continue;if(h.dist<near){two=hit;near=h.dist;hit=h}else if(!two||h.dist<two.dist)two=h}
 else if(o.y<near){hit={point:q.set(o.x,0,o.z).clone(),normal:UP};near=o.y}
 let sx=o.x,sy=o.y,sz=o.z;if(hit){n.copy(hit.normal).normalize();sx=hit.point.x+n.x*.03;sy=hit.point.y+n.y*.03;sz=hit.point.z+n.z*.03;o.addScaledVector(n,Math.max(0,r*.24-near))}
 const fl=floorUnder(o,r),T=P===VOID?.13:0,party=P===PARTY,frost=P===FROST,goo=P.style===2,i=P.i,count=x=>Math.max(1,Math.round(x*K));
 if(T){for(let k=count(16);k--;){outward(0);const R=r*rand(.75,1.05);LOBE.put(o.x+v.x*R,o.y+v.y*R,o.z+v.z*R,rand(0,.03),-v.x*R,-v.y*R,-v.z*R,T+rand(0,.02),r*rand(.07,.13),i,rand(TAU),1,0,.55,1,1.6)}
  LOBE.put(o.x,o.y,o.z,0,0,0,0,T+.05,r*.3,i,rand(TAU),4,0,-.4,0,0)}
 // white-hot heart
 FLASH.put(o.x,o.y,o.z,T,0,0,0,.1,r*(party||frost?.95:1.15)*(.6+.4*K),i,rand(TAU),0,0,0,0,0);
 LOBE.put(o.x,o.y,o.z,T,n.x*r*.3,n.y*r*.3,n.z*r*.3,.24,r*.42,i,rand(TAU),6,0,1.5,0,0);
 // fireball: big lobes in the middle, smaller ones thrown further
 const big=Math.max(1,Math.round((party?6:frost?7:9)*N)),small=Math.max(1,Math.round((party?7:frost?8:13)*N)),drag=9;
 for(let k=0;k<big;k++){outward(.25);const R=r*rand(.28,.5)*drag;LOBE.put(o.x,o.y,o.z,T+rand(0,.02),v.x*R,v.y*R,v.z*R,rand(.36,.48)*F,r*rand(.25,.37)*(party?.7:1),i,rand(TAU),drag,r*rand(.5,1),rand(.95,1.15),0,.25)}
 for(let k=0;k<small;k++){outward(.1);const R=r*rand(.6,.95)*drag;LOBE.put(o.x,o.y,o.z,T+rand(0,.03),v.x*R,v.y*R,v.z*R,rand(.26,.42)*F,r*rand(.1,.19),i,rand(TAU),drag,r*rand(.4,1.2),rand(.8,1.05),0,.7)}
 // dark puffs that climb out of the top and are gone
 if(!party)for(let k=count(frost?4:5);k--;){const a=rand(TAU),R=r*rand(.05,.3);LOBE.put(o.x+Math.cos(a)*R,o.y+r*rand(.1,.35),o.z+Math.sin(a)*R,T+rand(.1,.17),Math.cos(a)*r*.9,r*rand(2,3.4),Math.sin(a)*r*.9,rand(.36,.46)*F,r*rand(.1,.17),i,rand(TAU),4,r*.4,.42,0,.1)}
 // a really big one (from 4.4 m) climbs: a column with a head, and a second, slower hoop
 if(r>4.4&&!T){for(let k=0,m=Math.max(3,Math.round(6*K));k<m;k++){const u=k/(m-1),a=rand(TAU);LOBE.put(o.x+Math.cos(a)*r*.05,o.y+r*.12,o.z+Math.sin(a)*r*.05,.03+u*.05,Math.cos(a)*r*.7*u,r*(2.2+3.6*u),Math.sin(a)*r*.7*u,rand(.5,.6)*F,r*(.13+.13*u),i,rand(TAU),4.4,r*.25,1.05-.15*u,0,.35)}
  if(hit)RING.put(sx,sy,sz,.1,n.x,n.y,n.z,.42,r*.72,i,rand(TAU),r*.09,0,0,0,0,P.dust)}
 // shock ring on the surface plus a skirt of dust
 if(hit){RING.put(sx,sy,sz,T,n.x,n.y,n.z,.32*F,r,i,rand(TAU),r*.12,0,0,0,0,P.dust);
  tn.set(n.y,n.z,n.x).cross(n).normalize();bt.crossVectors(n,tn);const m=count(11),a0=rand(TAU);
  for(let k=0;k<m;k++){const a=a0+k/m*TAU+rand(-.2,.2),R=r*rand(.86,1.02)*7;v.copy(tn).multiplyScalar(Math.cos(a)).addScaledVector(bt,Math.sin(a));LOBE.put(sx,sy,sz,T+.02,v.x*R+n.x*r*.5,v.y*R+n.y*r*.5,v.z*R+n.z*r*.5,rand(.28,.4),r*rand(.07,.12),i,rand(TAU),7,.2,0,2,.5,P.dust)}
  const R=r*(goo?.52:.6),L=party?4:goo?7:9;if(two){tp.copy(two.point);tq.copy(two.normal)}mark(q.set(sx,sy,sz),n,R*clamp(1.15-near/r*.8,.5,1.1),T,L,i,P.style,P.dust);
  if(two)mark(tp,tq,R*clamp(1.1-two.dist/r*1.1,.35,1),T,L,i,P.style,P.dust)}                            // in a corner the floor and the wall both show it
 // things that fly: rubble, goo drops, ice, paper; the big ones drag a string of small fire lobes along their arc
 const g=15.7,arcs=count(party?0:frost?4:6);
 for(let k=0;k<arcs;k++){outward(.15);const sp=rand(2.2,3.4)*Math.sqrt(r)+3,vx=v.x*sp,vy=Math.abs(v.y)*sp*.6+rand(3,5.5),vz=v.z*sp,sz2=r*rand(.035,.055)+.04;
  if(goo)LOBE.put(o.x,o.y,o.z,T,vx*1.1,vy*1.1,vz*1.1,.55,sz2,i,rand(TAU),1.2,-g*.5,.5,0,.8);else(frost?CRYS:ROCK).put(o.x,o.y,o.z,T,vx,vy,vz,rand(.75,1.05),sz2*(frost?2.4:2.1),i,rand(TAU),rand(9,16),g,fl,0,frost?.2:1,pick(P.bits));
  for(let j=1;j<8;j++){const t=j*.035,sh=1.25-j*.11;LOBE.put(o.x+vx*t,o.y+vy*t-.5*g*t*t,o.z+vz*t,T+t,vx*.12,vy*.12,vz*.12,.3-j*.018,sz2*1.25*sh,i,rand(TAU),4,.4,.85-j*.05,0,.3)}}
 if(!goo&&!party)for(let k=count(9);k--;){outward(.45);const sp=rand(3,8.5);(frost?CRYS:ROCK).put(o.x,o.y,o.z,T,v.x*sp,Math.abs(v.y)*sp+rand(1,3.5),v.z*sp,rand(.5,.9),(.05+r*.018)*rand(.8,1.6)*(frost?1.5:1),i,rand(TAU),rand(10,22),g,fl,0,rand(.2,1),pick(P.bits))}
 if(goo)for(let k=count(12);k--;){outward(.4);const sp=rand(4,9);LOBE.put(o.x,o.y,o.z,rand(0,.03),v.x*sp,Math.abs(v.y)*sp+2,v.z*sp,rand(.35,.6),r*rand(.025,.05)+.02,i,rand(TAU),1.4,-g*.5,rand(.3,.6),0,1)}
 if(frost&&hit)for(let k=0,m=count(12);k<m;k++){const a=k/m*TAU+rand(-.2,.2),R=r*(k%2?rand(.5,.68):rand(.22,.36));v.copy(tn).multiplyScalar(Math.cos(a)).addScaledVector(bt,Math.sin(a));
  CRYS.put(sx+v.x*R-n.x*.05,sy+v.y*R-n.y*.05,sz+v.z*R-n.z*.05,.02+R*.02,n.x+v.x*.65,n.y+v.y*.65,n.z+v.z*.65,rand(.65,.95),r*rand(.2,.32)*(k%2?.8:1.15),i,rand(TAU),0,0,0,2,.55,pick(P.bits))}
 if(party)for(let k=count(100);k--;){outward(.5);const sp=rand(4,14)*Math.sqrt(r/3);CARD.put(o.x,o.y,o.z,rand(0,.03),v.x*sp,Math.abs(v.y)*sp+rand(1,4),v.z*sp,rand(1,1.9),rand(.15,.27),i,rand(TAU),rand(6,15),rand(1.4,2.4),fl,1,0,pick(P.bits))}
 // fine sparkle from the shared particle system
 const hx=P.hex;spray({pos:o,n:count(party?14:goo?8:22),colors:party?[0xffd84a,0xffffff,0xff7fb6]:[hx[0],hx[1],hx[2]],kind:party?'star':goo?'drop':'spark',size:party?.16:.07,size2:.01,speed:r*3.6+3,dir:hit?n:UP,spread:1,life:party?.7:.42,gravity:party?6:9,drag:2.2,stretch:party||goo?0:1.4,glow:party?1.2:3,bounce:!party});
 // light: brightest slot is reused last
 let L=lights[0];for(const l of lights)if(l.userData.t/l.userData.life>L.userData.t/L.userData.life)L=l;if(L){L.color.copy(P.light);L.position.copy(o).addScaledVector(hit?n:UP,r*.3);L.distance=r*4.5;const u=L.userData;u.t=-T;u.life=.34;u.peak=14*r*(party?.6:1)}}
export function update(dt){if(!LOBE)return;clock+=dt;heat=Math.max(0,heat-dt*5);U.uT.value=clock;let live=false;for(const p of pools){p.flush();live||=clock<=p.end}if(warm>0)warm--;
 for(const l of lights){const d=l.userData;if(d.t>=d.life){l.intensity=0;continue}d.t+=dt;const k=clamp(1-d.t/d.life,0,1);l.intensity=d.t<0?0:d.peak*k*k}
 if(!live&&clock>60)clock=0,pools.forEach(p=>p.end=-1)}
/** Take the sun and sky colours of the current map so the clay is lit like everything else. */
function relight(){let s=null;scene0?.traverse?.(x=>{if(x.isDirectionalLight&&(!s||x.intensity>s.intensity))s=x});if(s){q.copy(s.position);if(s.target)q.sub(s.target.position);if(q.lengthSq()>.01)U.uSun.value.copy(q).normalize();U.uSunC.value.copy(s.color).multiplyScalar(1.2)}}
bus.on('explode',blast);bus.on('levelready',()=>{clearAll();relight()});
