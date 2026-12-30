// The menu's world: a small stone island floating in a blue sky with soft white clouds. One to six toys stand on it, each on a round pedestal in their colour.
// Everything is built, compiled and drawn once before the first picture is shown (prepare / ready). Own scene and post pass, drawn through G.renderer.
import {THREE,C,mesh,rbox,cyl,ball,torus,lathe,extrude,star,bake,canvasTex} from '../kit.js';
import * as kit from '../kit.js';import {bus,clamp,damp,rand,pick,rng,TAU,Spring,smooth} from '../util.js';import {G} from '../game/state.js';import {playFn} from '../audio.js';import {softToy} from '../game/puppet.js';import {defaultOf} from '../characters/look.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{sin,cos,PI,abs,max,min,hypot,sqrt,exp}=Math,DECK=-.25,R0=1.4,GRAV=15.7;
const lin=h=>new THREE.Color(h),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=V(),D=V(),col=new THREE.Color();

/* ---------- where people stand ---------- */
// [x, z, extra height of the pedestal] for 1..6 people, player 1 first: up to five stand in one bow and nobody hides anybody, six are a band photo with two on high pedestals
const SPOTS=[[[0,0,0]],[[-.6,.1,0],[.6,-.05,0]],[[0,.42,0],[-.98,-.2,.2],[.98,-.2,.2]],[[-.52,.5,0],[.52,.5,0],[-1.5,.08,.08],[1.5,.08,.08]],[[0,.62,0],[-1.01,.4,.04],[1.01,.4,.04],[-1.96,-.1,.1],[1.96,-.1,.1]],[[-.53,.66,0],[.53,.66,0],[-1.54,.2,.06],[1.54,.2,.06],[-1.04,-.78,.7],[1.04,-.78,.7]]];
const GROW=[.84,1.03,1.16,1.5,1.72,1.62],WIDE=[2.4,2.9,3.35,4.1,5.05,4.7],BACK=[1,1.04,1.13,1.22,1.3,1.44];   // size of the island, metres of width that must fit, how far the camera glides back

let S=null,on=false,rt=null,scale=1,T=0,old=null,made=null,focusX=.62,focusY=.5,view=3,whole=0;
const folk=[],mouse={x:0,y:0,at:0},drag={who:null,x:0,moved:0},foc=new Map(),cam={x:0,y:.62,z:0,v:3,fx:.62,f:.5,up:.4,ready:false},isle={k:new Spring(90,11,.9),dip:new Spring(60,5),tilt:new Spring(50,4.5),n:1};
let tell;/** Resolves when the menu's world is built, compiled and has been drawn once out of sight. */
export const ready=new Promise(r=>tell=r);

/* ---------- clouds: heaps of balls, sculpted and lit once on the graphics card, afterwards only pictures ---------- */
const NOISE=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}
float puffs(vec2 p){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),q=o+.15+.7*h2(i+o)-f;d=min(d,dot(q,q));}return 1.-sqrt(d);}
float val(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
const FULL='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const flat=(uniforms,fragmentShader)=>new THREE.ShaderMaterial({uniforms,vertexShader:FULL,fragmentShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
const NB=44;
/** Balls of one cloud: a few proud domes, small ones on their shoulders, a level underside. x -1..1, y 0..1. */
function heap(seed,domes){const r=rng(seed),b=[];for(const[x,h,w]of domes){b.push([x,h*.34,0,w]);const n=Math.round((NB-domes.length)/domes.length);for(let i=0;i<n&&b.length<NB;i++){const t=r(),a=(r()*2-1)*1.5,s=w*(.34+.36*(1-t)),d=w*(.75+.35*r());b.push([clamp(x+sin(a)*d*1.12,-.84,.84),max(.07+s*.45,h*.34+cos(a)*d*(h/w)*.52),(r()-.35)*w*.8,s])}}while(b.length<NB)b.push([(r()*2-1)*.7,.1+.05*r(),r()*.1,.1+.07*r()]);return b.map(a=>new THREE.Vector4(...a))}
function bakeClouds(r){const W=navigator.webdriver?1024:2048,H=W/2,o={depthBuffer:false,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true},a=new THREE.WebGLRenderTarget(W,H,{...o,type:THREE.HalfFloatType}),b=new THREE.WebGLRenderTarget(W,H,o);
 const heaps=[heap(3,[[-.36,.5,.3],[.12,.92,.36],[.5,.46,.25],[-.02,.4,.3]]),heap(8,[[-.5,.42,.24],[-.14,.7,.32],[.3,.56,.3],[.62,.3,.17]]),heap(14,[[.3,.86,.34],[-.12,.56,.3],[-.52,.34,.2]]),heap(27,[[-.55,.3,.2],[-.2,.42,.25],[.2,.38,.25],[.56,.26,.18]])];
 const m=flat({b:{value:heaps[0]},s:{value:0}},`uniform vec4 b[${NB}];uniform float s;varying vec2 u;${NOISE}
 void main(){vec2 p=vec2(u.x*2.2-1.1,u.y*1.1-.06),q=p+s*9.;p+=(vec2(val(q*5.),val(q*5.+31.))-.5)*.075+(vec2(val(q*14.),val(q*14.+9.))-.5)*.022;
  float h=0.,e=-1.;for(int i=0;i<${NB};i++){vec2 d=p-b[i].xy;float k=b[i].w,l=length(d);e=max(e,(k-l)/.13);if(l<k)h=max(h,b[i].z+.35+sqrt(k*k-l*l));}
  float f=puffs(q*5.)*.7+puffs(q*11.)*.25+puffs(q*24.)*.05;float a=smoothstep(.0,.8,e+(f-.62)*1.1)*smoothstep(-.015,.1,p.y-.05-.05*val(q*4.));
  h=max(0.,h)+(f-.5)*.13*smoothstep(0.,.6,e);gl_FragColor=vec4(h*smoothstep(0.,.5,e),a,0.,1.);}`);
 const lit=flat({t:{value:a.texture}},`uniform sampler2D t;varying vec2 u;float h(vec2 p,float l){return textureLod(t,p,l).r;}
 void main(){vec2 k=vec2(.5,.5)*vec2(2.2,1.1),e=1.5/vec2(textureSize(t,0));float c=h(u,1.),a=textureLod(t,u,0.).g;vec2 cell=floor(u*2.),f=fract(u*2.);
  vec2 g=vec2(h(u+vec2(e.x,0.),1.)-h(u-vec2(e.x,0.),1.),h(u+vec2(0.,e.y),1.)-h(u-vec2(0.,e.y),1.))/(e*4.*vec2(2.2,1.1));
  vec3 n=normalize(vec3(-g*.55,1.)),L=normalize(vec3(.52,.68,.5));float lam=clamp(dot(n,L)*.62+.38,0.,1.),occ=0.;
  for(int i=1;i<15;i++){float s=float(i)*.026;vec2 q=u+L.xy*s/vec2(4.4,2.2);if(floor(q*2.)!=cell)break;occ=max(occ,(h(q,2.)-c-L.z*s)/(s+.06));}
  float cav=clamp((h(u,5.)-c)*1.1+.1,0.,1.),v=smoothstep(.05,.75,f.y);
  float l=lam*(1.-.62*smoothstep(0.,1.1,occ));l=clamp(l*.95+.24*v-.35*cav+.1,0.,1.);l=mix(l,1.,(1.-smoothstep(.1,.75,a))*.4*v);gl_FragColor=vec4(l,v,0.,a);}`);
 const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m),sc=new THREE.Scene(),c=new THREE.Camera(),ac=r.autoClear;q.frustumCulled=false;sc.add(q);r.autoClear=false;
 a.scissorTest=true;for(let i=0;i<4;i++){const x=i%2*W/2,y=(i>>1)*H/2;a.viewport.set(x,y,W/2,H/2);a.scissor.set(x,y,W/2,H/2);m.uniforms.b.value=heaps[i];m.uniforms.s.value=i+1;a.texture.generateMipmaps=i===3;r.setRenderTarget(a);r.render(sc,c)}
 q.material=lit;r.setRenderTarget(b);r.render(sc,c);r.setRenderTarget(null);r.autoClear=ac;a.dispose();m.dispose();lit.dispose();q.geometry.dispose();return b.texture}
/** One drawing for a whole layer of clouds. list = [x,y,z,width,which,solid,haze,flip] from far to near; they drift to the right and come back in on the left. */
function cloudLayer(tex,list,span,speed,order){const n=list.length,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.attributes.position=q.attributes.position;g.attributes.uv=q.attributes.uv;g.instanceCount=n;
 const A=new Float32Array(n*4),B=new Float32Array(n*4);list.forEach(([x,y,z,w,k,a=1,hz=0,fl=1],i)=>{A.set([x,y,z,w],i*4);B.set([k,a,hz,fl],i*4)});g.setAttribute('aP',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(B,4));
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,uniforms:{t:{value:tex},T:{value:0},span:{value:span},sp:{value:speed},k:{value:1}},
  vertexShader:`attribute vec4 aP,aQ;uniform float T,span,sp,k;varying vec2 u;varying vec3 q;void main(){u=(vec2(mod(aQ.x,2.),floor(aQ.x*.5))+mix(vec2(.5),vec2((uv.x-.5)*aQ.w+.5,uv.y),.992))*.5;float x=mod(aP.x+T*sp*(1.+.35*sin(aP.x*7.1))+span,span*2.)-span;
   float edge=smoothstep(span,span*.86,abs(x));q=vec3(aQ.y*edge,aQ.z,position.y+.5);vec3 p=vec3(x+position.x*aP.w,aP.y+position.y*aP.w*.5+sin(T*.35+aP.x)*.012*aP.w,aP.z*k);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D t;varying vec2 u;varying vec3 q;void main(){vec4 c=texture2D(t,u);vec3 lo=vec3(.50,.68,.87),mid=vec3(.80,.89,.97),hi=vec3(1.12,1.1,1.07);
   vec3 k=c.r<.5?mix(lo,mid,c.r*2.):mix(mid,hi,c.r*2.-1.);k=mix(k,vec3(.60,.80,.96),q.y);gl_FragColor=vec4(k,c.a*q.x);}`}));m.frustumCulled=false;m.renderOrder=order;return m}
/** The sky over the height of the picture: #4f9fe0 at the top, #bfe3fb at the bottom. */
const skyBall=(glow=0)=>new THREE.Mesh(new THREE.SphereGeometry(90,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms:{a:{value:lin(0x3f94dc)},b:{value:lin(0x7dbff0)},c:{value:lin(0xc9e8fc)},g:{value:glow}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 a,b,c;uniform float g;varying vec3 d;void main(){vec3 n=normalize(d);float e=asin(n.y)/(g>0.?1.2:.24)+.12;vec3 k=e>0.?mix(b,a,smoothstep(0.,.85,e)):mix(b,c,smoothstep(0.,-1.,e));gl_FragColor=vec4(k*(1.+g),1.);}`}));

/* ---------- the island ---------- */
const paint=(g,c,f)=>{const p=g.attributes.position,n=g.attributes.normal,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){col.set(c);f?.(col,p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i));a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
/** A rounded boulder: a ball cut by a dozen soft planes. */
function boulder(r,R,sy=1){const g=new THREE.SphereGeometry(1,26,18);g.rotateY(-PI/2);const N=Array.from({length:13},()=>[V(r()*2-1,r()*2-1,r()*2-1).normalize(),.74+.3*r()]),p=g.attributes.position;for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i);let s=0;for(const[n,c]of N)s+=max(0,P.dot(n)/c)**11;const k=R*min(1.12,(s+1e-4)**(-1/11));p.setXYZ(i,P.x*k,P.y*k*sy,P.z*k)}g.computeVertexNormals();return g}
/** Soft painted mottling, near white: the colour comes from the corners. */
const mottle=()=>{const r=rng(5);return canvasTex(512,512,(g,w,h)=>{g.fillStyle='#f4f4f4';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){const x=r()*w,y=r()*h,q=14+r()*60,d=r()<.5;for(const[ox,oy]of[[0,0],[w,0],[-w,0],[0,h],[0,-h]]){const k=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,q);k.addColorStop(0,d?'rgba(196,202,214,.20)':'rgba(255,255,255,.30)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(x+ox-q,y+oy-q,q*2,q*2)}}for(let i=0;i<420;i++){g.fillStyle=`rgba(120,128,146,${.05+.12*r()})`;g.beginPath();g.ellipse(r()*w,r()*h,1+r()*2.4,1+r()*1.6,r()*3,0,TAU);g.fill()}},{repeat:[1,1]})};
const grain=()=>{const r=rng(9);return canvasTex(512,256,(g,w,h)=>{g.fillStyle='#f2f0ec';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){const y=r()*h,a=1+r()*4;g.strokeStyle=r()<.6?`rgba(128,104,84,${.05+.13*r()})`:`rgba(255,255,255,${.1+.2*r()})`;g.lineWidth=1+r()*3;g.beginPath();for(let x=0;x<=w;x+=16){const q=y+a*sin(x/w*TAU+i);x?g.lineTo(x,q):g.moveTo(x,q)}g.stroke()}},{repeat:[1,1]})};
/** Two strands wound round each other along a hanging line. */
function rope(a,b,sag,r=.016){const out=[],L=a.distanceTo(b),tw=L*34;for(const o of[0,PI]){const pts=[];for(let i=0;i<=40;i++){const t=i/40,k=t*tw+o,y=-sag*(1-(2*t-1)**2);pts.push(V(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t+y+sin(k)*r*.62,a.z+(b.z-a.z)*t).add(V(b.z-a.z,0,a.x-b.x).multiplyScalar(cos(k)*r*.62/L)))}out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),64,r*.68,6))}return out}
function buildIsland(stone,wood){const g=new THREE.Group(),r=rng(21),add=(q,m=stone,...a)=>{const o=mesh(q,m,...a);g.add(o);return o};const CREAM=[0xe9dcc4,0xdfd1b9,0xeee3cf,0xd8ccb8,0xe5d6bb],top=DECK;
 // planks, cut to a circle
 const Rw=1.0,bw=.2;for(let i=-5;i<5;i++){const x=(i+.5)*bw,l=2*sqrt(max(.01,Rw*Rw-x*x))+.06,cut=(r()-.5)*l*.5,c=pick2(r,[0xd8c09c,0xcfb48d,0xe1ccab,0xc9ae88]);for(const[a,b]of[[-l/2,cut],[cut,l/2]]){const q=rbox(bw-.012,.09,b-a-.012,.018,2);paint(q,c,(k,X,Y)=>k.multiplyScalar(.93+.1*smooth((Y+.045)/.09)));const u=q.attributes.uv,p=q.attributes.position,o=r();for(let j=0;j<u.count;j++)u.setXY(j,p.getZ(j)*.7+o,p.getX(j)*1.2+o*3);add(q,wood,x,top-.045,(a+b)/2,0,0,(r()-.5)*.008);for(const e of[a+.06,b-.06])if(abs(e)<l/2)add(paint(ball(.012,8),0x8b7a66),stone,x,top+.001,e,0,0,0,[1,.45,1])}}
 add(paint(cyl(1.06,1.0,.16,40),0x7f7468),stone,0,top-.15,0);
 // the ring of chunky stones, and a smaller course below it
 const wedge=(r0,r1,a0,a1,h,bev)=>{const s=new THREE.Shape(),n=5;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;s[i?'lineTo':'moveTo'](cos(a)*r1,sin(a)*r1)}for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;s.lineTo(cos(a)*r0,sin(a)*r0)}s.closePath();const q=new THREE.ExtrudeGeometry(s,{depth:h-bev*2,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelOffset:-bev,bevelSegments:4,curveSegments:4});q.rotateX(-PI/2);return q};
 for(const[N,r0,r1,h,y,j]of[[17,.99,R0,.2,top-.19,.022]]){let a=r()*.4;const w=Array.from({length:N},()=>.8+.45*r()),sum=w.reduce((s,q)=>s+q,0);for(let i=0;i<N;i++){const d=w[i]/sum*TAU,k=pick2(r,CREAM),dy=(r()-.5)*j,q=wedge(r0,r1+(r()-.5)*.05,a+.011,a+d-.011,h,.034);paint(q,k,(c,X,Y,Z,nx,ny)=>{const t=Y/h;c.multiplyScalar(.84+.2*smooth(t));if(ny<.2)c.lerp(col2.set(0xaebdd0),.34*(1-t))});add(q,stone,0,y+dy,0);a+=d}}
 // moss that hangs over the lower course, thicker in some places
 for(let i=0;i<54;i++){const a=i/54*TAU+r()*.09,k=.5+.5*sin(a*3+1)*sin(a*2+2.4);if(k<.45)continue;const s=.03+.045*k*r()+.012,q=ball(1,12);paint(q,pick2(r,[0x8fa583,0x82987a,0x9db08e,0x768d74]),(c,X,Y)=>c.multiplyScalar(.8+.28*smooth((Y+1)/2)));add(q,stone,cos(a)*(R0-.09-r()*.03),top-.2-r()*.05*k,sin(a)*(R0-.09),0,-a,0,[s*.7,s*(.8+k*.9),s*1.25])}
 // the rock underneath: three layers of boulders and a tip, green on their shoulders, blue in the shade
 for(const[n,rad,y,R,sy]of[[10,.88,-.72,.42,.9],[7,.55,-1.1,.42,1.05],[4,.27,-1.55,.36,1.15],[1,.02,-1.98,.27,1.4]])for(let i=0;i<n;i++){const a=i/n*TAU+r()*.4,q=boulder(r,R*(.88+.28*r()),sy),px=cos(a)*rad*(.94+.12*r()),py=top+.22+y+(r()-.5)*.14,pz=sin(a)*rad*(.94+.12*r()),w=r()*9;paint(q,pick2(r,[0xc3bdb4,0xb5b1ac,0xcfc7ba]),(c,X,Y,Z,nx,ny,nz)=>{const m=smooth((ny-.42+.22*sin(X*9+w)*cos(Z*8+w))/.34);c.lerp(col2.set(0x7fa7cc),.5*smooth((-ny+.35)/1.2));c.lerp(col2.set(0x849c78),m*.8)});add(q,stone,px,py,pz)}
 // posts with a rope along the back, and two loose ends that swing below
 const post=[];for(const a of[-2.72,-2.2,-1.66,-1.12,-.6]){const x=cos(a)*(R0-.13),z=sin(a)*(R0-.13);post.push(V(x,top+.21,z));const q=lathe([[0,0],[.045,0],[.047,.02],[.041,.2],[.041,.25],[.05,.26],[.05,.285],[.03,.31],[0,.315]],14);add(paint(q,0xcaa983),wood,x,top,z);add(paint(torus(.045,.013,16),0xe9dcc2),stone,x,top+.21,z,PI/2)}
 for(let i=0;i<post.length-1;i++)for(const q of rope(post[i],post[i+1],.075,.017))add(paint(q,0xe9dcc2),stone);
 for(const[a,l]of[[2.55,.62],[.35,.5]]){const x=cos(a)*(R0-.02),z=sin(a)*(R0-.02);for(const q of rope(V(x,top-.24,z),V(x+.02,top-.24-l,z),.0,.017))add(paint(q,0xe9dcc2),stone);add(paint(ball(.034,12),0xe9dcc2),stone,x+.02,top-.24-l,z);add(paint(torus(.034,.012,14),0xb9a48a),stone,x,top-.23,z,0,-a+PI/2,0)}
 // a few tufts and white flowers where stone meets wood
 for(const[a,q]of[[2.3,1],[2.0,.8],[.62,1],[.95,.7],[-2.95,.9],[-.2,.8]]){const x=cos(a)*1.0,z=sin(a)*1.0;for(let i=0;i<5;i++){const b=new THREE.ConeGeometry(.012,.1*q*(.7+.6*r()),5);b.translate(0,.045*q,0);add(paint(b,pick2(r,[0x86b174,0x6f9d6c,0x97bd80])),stone,x+(r()-.5)*.09,top,z+(r()-.5)*.09,(r()-.5)*.8,0,(r()-.5)*.8)}if(q>.85){const fx=x+.03,fy=top+.09;for(let i=0;i<5;i++)add(paint(ball(.014,8),0xffffff),stone,fx+cos(i*TAU/5)*.017,fy,z+sin(i*TAU/5)*.017,0,0,0,[1,.5,1]);add(paint(ball(.01,8),0xffc53a),stone,fx,fy+.006,z);add(paint(cyl(.003,.004,.09,5),0x6f9d6c),stone,fx,fy-.045,z)}}
 // the flagpole
 add(paint(cyl(.017,.022,1.12,12),0xf2ead9),stone,-.98,top+.55,-.62);add(paint(ball(.036,16),0xffc53a),stone,-.98,top+1.13,-.62);add(paint(lathe([[0,0],[.07,0],[.072,.02],[.05,.045],[.03,.055],[0,.055]],18),0xcaa983),stone,-.98,top,-.62);
 return bake(g)}
const col2=new THREE.Color(),pick2=(r,a)=>a[r()*a.length|0];
const soft=()=>canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,'rgba(30,40,66,.8)');r.addColorStop(.5,'rgba(30,40,66,.4)');r.addColorStop(1,'rgba(30,40,66,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});

/** Lamps between the clouds, far behind the island: only the lens sees them and opens each into a coin of light (fx/blur.js). [x,y,z,r,g,b,strength,twinkle]: loose garlands that hang from cloud to cloud, and glitter in the air. */
function farLights(){const r=rng(41),L=[],W=[[1,.6,.22],[1,.74,.36],[1,.9,.7]];for(const[x0,y0,x1,y1,z,n,sag]of[[-15,3.4,-4.6,6.2,-26,9,1.6],[4.2,6.4,15,3.2,-26,10,1.7],[-13,-3.2,-3.4,-1.2,-24,8,1.1],[4.4,-1.6,13.5,-3.6,-24,8,1.2],[8.5,.6,17,2.6,-30,7,1.2],[-18,.4,-9,1.2,-30,7,1.2]])for(let i=0;i<n;i++){const t=(i+.3*r())/(n-1);L.push([x0+(x1-x0)*t,y0+(y1-y0)*t-sag*(1-(2*t-1)**2)+(r()-.5)*.35,z+(r()-.5)*2,...W[i%3],.85+.7*r(),.3])}
 for(let i=0;i<22;i++)L.push([(r()-.5)*34,(r()-.5)*15+.5,-22-r()*14,1,.93,.76,.7+.6*r(),1]);return L}
function build(){const r=G.renderer,sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(26,1.6,.5,120);S={sc,cam:c};c.userData.sharp={x:0,z:0,r:1.3};c.userData.lights=farLights();
 // light from the sky: blue all round, one white window front right, a cool one on the left
 {const e=new THREE.Scene(),pm=new THREE.PMREMGenerator(r),tm=r.toneMapping,b=skyBall(.12);e.add(b);const p=(w,h,k,q,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:lin(k).multiplyScalar(q),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};p(15,11,0xfff8ee,8,15,16,15);p(6,16,0xeaf5ff,4,-20,8,7);p(26,5,0xffffff,2.4,0,13,-20);p(60,60,0xdfeefa,.8,0,-14,0);
  r.toneMapping=THREE.NoToneMapping;sc.environment=pm.fromScene(e,.03).texture;r.toneMapping=tm;sc.environmentIntensity=.5;pm.dispose();e.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 S.sky=skyBall();S.sky.renderOrder=-100;sc.add(S.sky,new THREE.HemisphereLight(0xcfe7ff,0xcddcec,.5));
 const sun=new THREE.DirectionalLight(0xfff5e8,2.75);sun.position.set(4.4,6.6,6.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const q=sun.shadow.camera;q.left=-3.4;q.right=3.4;q.bottom=-3.2;q.top=3.2;q.near=1;q.far=18;sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=4;
 const rim=new THREE.DirectionalLight(0xe4f2ff,1.7);rim.position.set(-4,4.5,-6);sc.add(sun,sun.target,rim);
 const mt=mottle(),stone=new THREE.MeshStandardMaterial({vertexColors:true,map:mt,roughness:.86}),wood=new THREE.MeshStandardMaterial({vertexColors:true,map:grain(),roughness:.7});
 // everything that floats hangs on S.float; the island itself on S.isle, which grows with the number of people
 S.float=new THREE.Group();S.isle=buildIsland(stone,wood);S.float.add(S.isle);sc.add(S.float);
 // the pennant, in player 1's colour
 {const g=new THREE.PlaneGeometry(1,1,14,4),p=g.attributes.position;S.flagAt=[];for(let i=0;i<p.count;i++){const x=p.getX(i)+.5,y=p.getY(i);S.flagAt.push([x,y*(1-x*.86)])}S.flagM=new THREE.MeshStandardMaterial({color:0xef4b3f,roughness:.8,side:THREE.DoubleSide});S.flag=new THREE.Mesh(g,S.flagM);S.flag.castShadow=true;S.flag.frustumCulled=false;S.flag.position.set(-.965,DECK+.95,-.62);S.isle.add(S.flag)}
 // pedestals: two stone plates with a ribbed band of colour between them
 const plate=paint(lathe([[0,0],[.455,0],[.49,.006],[.507,.022],[.51,.036],[.505,.05],[.488,.064],[.46,.07],[.42,.0705],[0,.0705]],72),0xeee6d8,(k,x,y)=>k.multiplyScalar(.9+.1*smooth(y/.05)));{const u=plate.attributes.uv,p=plate.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)*.8,p.getZ(i)*.8)}
 const rib=[];{const s=new THREE.Shape(),n=44;for(let i=0;i<=n*6;i++){const a=i/(n*6)*TAU,k=.462+.012*abs(sin(a*n/2));s[i?'lineTo':'moveTo'](cos(a)*k,sin(a)*k)}rib.push(new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:1}).rotateX(-PI/2))}
 const im=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;for(let i=0;i<n;i++)o.setMatrixAt(i,M4.makeScale(0,0,0));S.float.add(o);return o};
 S.plates=im(plate,stone,14);S.bands=im(rib[0],new THREE.MeshPhysicalMaterial({roughness:.4,clearcoat:.5,clearcoatRoughness:.3}),7);for(let i=0;i<7;i++)S.bands.setColorAt(i,col.set(0xffffff));
 S.dots=im(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:soft(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),14);S.dots.castShadow=S.dots.receiveShadow=false;S.dots.renderOrder=2;
 // clouds: a far bank, big ones in the middle, a few in front of and below the island
 const tex=S.cloudTex=bakeClouds(r),L=[];
 for(const a of[[-26,-7.5,-46,22,3,.95,.42],[-6,-8.2,-45,26,1,.95,.4],[17,-7.6,-44,24,0,.95,.38,-1],[33,-8,-43,22,3,.95,.4],[-34,2,-42,13,3,.8,.35],[24,7.4,-41,12,3,.75,.35,-1],[-15,-8.5,-34,17,2,1,.24],[10,-9,-33,19,0,1,.22],[27,-8.4,-32,17,1,1,.22,-1],[-29,-8.6,-31,18,0,1,.22],
  [-9.5,4.7,-28,11.5,0,1,.06],[8.8,2.6,-27,10,1,1,.08,-1],[-19,-.6,-25,9,2,1,.1],[17.5,5.6,-24,8.5,2,1,.05],[2.5,-6.6,-22,13,3,1,.12],[-11,-6.4,-20,12,1,1,.08,-1],[14,-6.2,-19,12,0,1,.08],[-4,-5.2,-13,8.5,0,1,0],[6.5,-5,-12,8,2,1,0,-1],[-10.5,-4.7,-11,7.5,3,1,0]])L.push(a);
 S.back=cloudLayer(tex,L,38,.11,1);S.front=cloudLayer(tex,[[-3.6,-1.55,1.9,2.9,1,.96,0],[.6,-1.98,2.1,3.3,3,.94,0,-1],[3.9,-1.62,2.2,2.7,0,.96,0],[-1.6,-2.05,2.5,2.8,0,.9,0],[6.6,-1.9,2.4,3,3,.9,0]],6.6,.055,5);sc.add(S.back,S.front);
 // puffs of cloud, bits of colour
 S.fx=['puff','star'].map(k=>{const g=k==='puff'?ball(1,14):extrude(star(1,.55),.3,.14),m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial(k==='puff'?{roughness:1,emissive:0xbfd8ee,emissiveIntensity:.35}:{roughness:.4}),48);m.frustumCulled=false;m.setColorAt(0,col.set(0xffffff));m.p=Array.from({length:48},()=>({l:0,t:1,p:V(),v:V(),s:0,r:0,g:0}));m.i=0;for(let i=0;i<48;i++)m.setMatrixAt(i,M4.makeScale(0,0,0));sc.add(m);return m});
 // final picture: true colours (the sky must be the blue that was asked for), a soft shoulder for white, a breath of glow
 S.post=new THREE.ShaderMaterial({uniforms:{t:{value:null}},depthTest:false,depthWrite:false,vertexShader:FULL,fragmentShader:`uniform sampler2D t;varying vec2 u;
vec3 soft(float l){vec2 p=exp2(l)/vec2(textureSize(t,0));return .25*(textureLod(t,u+p*vec2(.5,.25),l).rgb+textureLod(t,u+p*vec2(-.25,.5),l).rgb+textureLod(t,u+p*vec2(-.5,-.25),l).rgb+textureLod(t,u+p*vec2(.25,-.5),l).rgb);}
void main(){vec3 c=textureLod(t,u,0.).rgb,b=soft(3.)*.5+soft(4.6)*.5;c=mix(c,b,.03)+max(b-1.,0.)*.3;float y=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(y),c,1.07),0.);c=mix(c,c*c*(3.-2.*min(c,1.)),.16*step(y,1.));
float p=max(c.r,max(c.g,c.b));if(p>.8){float n=1.-.04/(p-.6);c=mix(c*n/p,vec3(n),1.-1./(.12*(p-n)+1.));}
vec2 q=u-.5;c*=1.-.1*smoothstep(.2,.6,dot(q,q)*1.2);
c=mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,vec3(lessThan(c,vec3(.0031308))));float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/255.,1.);}`});
 const z=new THREE.Mesh(new THREE.PlaneGeometry(2,2),S.post);z.frustumCulled=false;S.qs=new THREE.Scene();S.qs.add(z);S.qc=new THREE.Camera()}

function puff(k,n,pos,{speed=1.4,up=.6,size=.1,life=.6,g=0,colors=[0xffffff],flat=0}={}){const m=S.fx[k];for(let i=0;i<n;i++){const p=m.p[m.i],a=rand(TAU),u=flat?rand(.1,.35):rand(-.3,1);p.p.copy(pos);p.v.set(cos(a),u+up,sin(a)).multiplyScalar(speed*rand(.6,1.2));p.l=p.t=life*rand(.7,1.2);p.s=size*rand(.6,1.25);p.r=rand(TAU);p.g=g;m.setColorAt(m.i,col.set(pick(colors)));m.i=(m.i+1)%48}m.instanceColor.needsUpdate=true}
function stepFx(dt){for(const m of S.fx){let live=false;for(let i=0;i<48;i++){const p=m.p[i];if(p.l<=0&&!p.s)continue;live=true;p.l-=dt;if(p.l<=0){p.s=0;m.setMatrixAt(i,M4.makeScale(0,0,0));continue}const q=p.l/p.t;p.v.y-=p.g*dt;p.v.multiplyScalar(exp(-dt*(p.g?.8:3.5)));p.p.addScaledVector(p.v,dt);const s=p.s*(p.g?min(1,q*3):sin(min(1,(1-q)*3+.25)*PI/2)*min(1,q*2.2));m.setMatrixAt(i,M4.compose(p.p,Q.setFromEuler(E.set(p.g?p.r*.3:0,p.g?p.r+(1-q)*5:0,p.r+(1-q)*4)),D.set(s,s,s)))}if(live)m.instanceMatrix.needsUpdate=true}}

/* ---------- the people ---------- */
/** What kind of creature: the race of the look, or the old character id. */
const kind=w=>w.look?.race||w.char;
const keyOf=w=>w.char+'|'+w.team+'|'+(w.look?JSON.stringify(w.look):'');
/** One person on the island. slot = place in the band photo, i = number of the seat. */
function person(i){return{i,slot:0,want:null,key:'',toy:null,how:'',dirty:0,x:0,z:0,h:0,tx:0,tz:0,th:0,rise:new Spring(170,13),y:0,vy:0,fall:false,hopUp:false,squash:new Spring(260,13,1),yaw:0,spin:0,stay:false,act:{name:'',t:0,d:1},
 lx:0,ly:0,look:null,lookT:0,waveIn:rand(3,7),blink:rand(1,3),shut:0,clicks:0,seed:i*1.73+.4,bye:-1,root:new THREE.Group(),hold:new THREE.Group()}}
const who=s=>{const i=typeof s==='number'?s:s&&typeof s==='object'?s.i??0:0;return folk.find(f=>f.i===i&&f.bye<0)||null},here=()=>folk.filter(f=>f.bye<0);
function make(w){let b=null;try{b=softToy({char:w.char,team:w.team,look:w.look||undefined})}catch(e){console.warn('soft toy',e)}if(!b){const c=G.chars?.[w.char]||Object.values(G.chars||{})[0];if(!c)return null;b=c.build({team:w.team,look:w.look||undefined,kit})}
 b.root.updateMatrixWorld(true);b.root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});b.root.rotation.y=0;const t={root:b.root,parts:b.parts,wob:b.wob,free:b.dispose,kind:kind(w),rest:{}};
 t.top=new THREE.Box3().setFromObject(b.root).max.y;t.neck=b.parts.head.getWorldPosition(V()).y;for(const k of['armL','armR','head','body','hips','tail','earL','earR','legL','legR'])if(b.parts[k])t.rest[k]={r:b.parts[k].rotation.clone(),p:b.parts[k].position.clone()};return t}
/** Dress this person as wanted. The same creature answers the change, another one drops in. */
function dress(f){const w=f.want,was=f.toy,t=make(w);f.dirty=0;f.key=keyOf(w);if(!t)return;const same=was&&was.kind===kind(w);if(was){was.root.removeFromParent();was.free?.()}f.toy=t;f.hold.add(t.root);if(f.slot===0)S.flagM.color.set(w.team);
 if(!was)return;if(same)react(f.how||'colour',f);else{act(f,'');puff(0,12,at(f,.8),{speed:1.6,up:.3,size:.17,life:.6});fromSky(f,1.5)}f.how=''}
const at=(f,y)=>P.set(f.x,f.root.position.y+y,f.z+.15);
function fromSky(f,y){f.y=y;f.vy=0;f.fall=true;f.hopUp=false;f.shut=.25;f.yaw=f.spin=0}
const act=(f,n,d=1)=>{f.act.name=n;f.act.t=0;f.act.d=d};
const thud=(f,k,vol=.8)=>playFn(q=>{q.thump(.5*k,120,.12);q.noise?.({type:'lowpass',f:900,f2:200,t:.07,g:.12*k})},{bus:'ui',vol}),poof=()=>playFn(q=>q.noise?.({type:'lowpass',f:500,f2:1500,t:.28,g:.16,a:.05}),{bus:'ui',vol:.8});
/** Everybody looks at f for a moment. */
const notice=(f,s=1.8)=>{for(const o of folk)if(o!==f){o.look=f;o.lookT=s+rand(.5)}};
/** Places for everybody who stays; pedestals glide there. */
function arrange(snap){const L=here().sort((a,b)=>a.i-b.i),n=clamp(L.length,1,6);isle.n=n;L.forEach((f,k)=>{const[x,z,h]=SPOTS[n-1][min(k,5)];f.slot=k;f.tx=x;f.tz=z;f.th=h;if(snap||f.fresh){f.x=x;f.z=z;f.h=h;f.fresh=false}});isle.k.target=GROW[n-1];if(snap)isle.k.set(GROW[n-1]);if(L[0]&&S)S.flagM.color.set(L[0].want.team)}
/** The people at this screen, player 1 first: anything with {i, char, look, team, name}. Only what changed is built; new people drop from the sky, people who left hop off the edge. how = what the wardrobe just changed ('hat','hair','top',…), for whom = seat. */
export function setPeople(seats,how='',whom=null){const L=(seats||[]).slice(0,6);if(!L.length)return;let moved=false;
 for(const s of L){const i=s.i??0;let f=who(i);const w={char:s.char||'Person',team:s.team??0xef4b3f,look:s.look||null};if(!f){f=person(i);f.want=w;f.dirty=1;f.fresh=true;folk.push(f);moved=true;if(S)enter(f);if(on&&made?.done)welcome(f)}else if(keyOf(w)!==f.key||f.dirty){const team=w.team!==f.want.team;f.want=w;f.dirty=1;f.how=(whom==null||(whom.i??whom)===i)&&how||(team?'colour':f.how||'all')}}
 for(const f of here())if(!L.some(s=>(s.i??0)===f.i)){moved=true;foc.delete(f.i);if(on&&f.toy&&made?.done){f.bye=0;act(f,'wave',.95);notice(f,1.6)}else gone(f)}
 if(moved)arrange()}
function enter(f){f.root.add(f.hold);S.float.add(f.root)}
function welcome(f){f.rise.set(0);f.rise.target=1;fromSky(f,3.1);f.wait=.18;notice(f,2.4);f.lookT=0;f.around=2.6}
function gone(f){const k=folk.indexOf(f);if(k>=0)folk.splice(k,1);f.toy?.free?.();f.root.removeFromParent()}
/** The old way in, for one person: choose the toy of seat (default player 1). */
export function setToy(char,team,look=null,how='',seat=0){const i=seat?.i??(+seat||0),f=who(i),me={i,char,team,look};setPeople([...here().filter(o=>o!==f).map(o=>({i:o.i,...o.want})),me].sort((a,b)=>a.i-b.i),how,i)}
/** The dressing room: focus('face'|'chest'|'legs'|'feet'|'body'|'back' (turned round, for tails)|'all', seat). One person dressing: the camera glides there. Several at once: it stays with the group. (true or nothing = player 1.) */
export function focus(p='all',s=0){const f=who(typeof s==='boolean'?0:s);if(p==='all'){if(typeof s==='boolean'||s==null)foc.clear();else foc.delete(f?.i);for(const o of folk)o.stay=false}else if(f){foc.set(f.i,p);f.stay=false}}
export function rename(){}                                                             // the brass plate is gone; names are on the menu's own tags
/** How a toy answers a change of clothes: every kind of thing feels different to put on. */
export function react(k,s=0){const f=s?.want?s:who(s),t=f?.toy;if(!t)return;if(k==='peek'){act(f,'hat',.5);return}shove(f,rand(-1,1),-.4,.8);const Y=t.top,q=f.squash,puffs=(y,n=8)=>puff(1,n,at(f,y),{speed:2.3,up:.6,g:6,size:.045,life:.8,colors:[f.want.team,0xffffff,0xffe08a]}),hop=v=>{f.vy=v;f.y=max(f.y,.001);f.fall=true};f.blink=1.4;
 if(k==='hat'){act(f,'hat',.7);q.kick(-5.5);puffs(Y-.05)}else if(k==='hair'){act(f,'shake',.75);t.wob?.nudge(1,0,.6);puffs(Y-.1,6)}else if(k==='face'){act(f,'mug',.8);q.kick(-2.5)}else if(k==='glasses'){act(f,'hat',.55);q.kick(-2)}
 else if(k==='top'){act(f,'twist',.8);t.wob?.nudge(-1,0,.7);q.kick(-4);f.spin+=5}else if(k==='legs'){act(f,'wiggle',.85);t.wob?.nudge(1,.3,.5);q.kick(-3)}else if(k==='feet'){act(f,'hop',.6);hop(2)}else if(k==='build'){act(f,'twist',.7);t.wob?.poke(.6,.6,1);q.kick(-8);puffs(Y*.6)}
 else if(k==='back'){act(f,'twist',.8);f.spin-=20;q.kick(-3)}else if(k==='undo'){f.spin-=14;q.kick(-3)}else if(k==='colour'){act(f,'nod',.5);q.kick(-3);f.rise.kick(-1.6);puff(1,8,at(f,.05),{speed:2,up:.8,g:6,size:.045,life:.7,colors:[f.want.team]})}
 else{act(f,'cheer',.8);t.wob?.poke(.9,.4,1.6);f.spin+=24;hop(3.1);q.kick(4);puffs(Y*.7,14)}}
export function wave(s){const f=s==null?pick(here()):who(s);if(f)act(f,'wave',1.7)}
/** Leaving for a match: one proud jump, everybody together. */
export function cheer(){for(const f of here()){act(f,'cheer',.9);f.vy=3.3+rand(.6);f.y=max(f.y,.001);f.fall=true;f.squash.kick(4)}}
/** Push the soft toy in the direction (wx,wz) of the picture. brush = the pointer only strokes past. */
function shove(f,wx,wz,k=1,brush=false){const w=f?.toy?.wob;if(!w)return;const a=f.hold.rotation.y,c=cos(a),s=sin(a),x=wx*c-wz*s,z=wx*s+wz*c;brush?w.nudge(x,z,k):w.poke(x,z,k)}
/** A click: the toy gets booped and answers, the others look. */
function poke(x,y){const r=new THREE.Raycaster();r.setFromCamera({x,y},S.cam);let f=null,h=null;for(const o of here()){const q=o.toy&&r.intersectObject(o.toy.root,true)[0];if(q&&(!h||q.distance<h.distance)){h=q;f=o}}
 if(!f){f=near(x,.1);if(f){f.spin+=10;bus.emit('ui',{name:'tick'})}return}const t=f.toy;bus.emit('ui',{name:'boop'});shove(f,clamp((f.x-h.point.x)*3.2,-1,1),-.8,1.6);const n=f.clicks++%4;if(n||!voice?.(t.kind))playFn(v=>v.tone({type:'triangle',f:[620,740,880,1040][n],f2:[980,1180,1400,1600][n],t:.11,g:.22}),{bus:'ui'});puff(0,4,h.point,{speed:.9,size:.05,life:.4});notice(f,1.1);
 if(n===0){act(f,'giggle',.95);f.shut=.8;f.squash.kick(-6)}else if(n===1){act(f,'hop',.9);f.vy=3.5;f.y=.001;f.fall=true}else if(n===2){act(f,'spin',.8);f.spin+=22;f.squash.kick(3);puff(1,8,at(f,1.2),{speed:2.4,g:6,size:.05,life:.9,colors:[0xffffff,f.want.team]})}else{act(f,'cheer',.9);f.squash.kick(4)}}
/** Who stands closest to this place of the picture (x from -1 to 1), at most `far` of the picture's width away. */
function near(x,far){let b=null,d=far*2;for(const f of here()){const q=abs(P.set(f.x,.7,f.z).project(S.cam).x-x);if(q<d){d=q;b=f}}return b}
/** The part of the page that belongs to the toys: drag turns one, a click pokes it. */
let voice=null;/** voice(race) plays what that creature says and answers true; the first boop asks for it. */
export function bindStage(el,say){voice=say;const nd=e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2;mouse.at=T};addEventListener('pointermove',e=>{if(!on)return;const bx=mouse.x;nd(e);const f=drag.who;if(f){const d=e.clientX-drag.x;drag.x=e.clientX;drag.moved+=abs(d);f.yaw+=d*.011;f.spin=d*.4}else if(abs(mouse.y)<.7&&S){const o=near(mouse.x,.045);if(o)shove(o,clamp((mouse.x-bx)*9,-1,1),0,.3,true)}});
 el.addEventListener('pointerdown',e=>{if(!on||!S)return;nd(e);drag.who=near(mouse.x,.16);if(!drag.who)return;drag.who.stay=foc.has(drag.who.i);drag.x=e.clientX;drag.moved=0});addEventListener('pointerup',()=>{if(!drag.who)return;drag.who=null;if(on&&drag.moved<7)poke(mouse.x,mouse.y)});addEventListener('pointercancel',()=>drag.who=null)}
export function turnToy(v,s=0){const f=who(s);if(f){f.spin+=v;f.stay=foc.has(f.i)}}
/** Where the people stand on the page: x,y as 0..1 of the window (y = the middle of player 1's body), v = metres of height shown for one person. More people: the camera glides back by itself. */
export function frameStage(x,y,v){focusX=x;focusY=y;view=v}
/** A place on the page for that person's own things, 0..1 of the window: just below the front of the pedestal, or 'head' = just above the head. on = false while there is nobody. */
export function spot(s,what=''){const f=who(s);if(!S||!f)return{x:.5,y:.5,on:false};if(what==='head')P.set(f.tx,DECK+.25+f.th+(f.toy?.top||1.7)+.08,f.tz);else P.set(f.tx,DECK-.03,f.tz+.53);P.project(S.cam);return{x:P.x*.5+.5,y:.5-P.y*.5,on:true}}

const DOWN=V(0,-1,0),aim=(o,x,y,z,k)=>{Q.setFromUnitVectors(DOWN,D.set(x,y,z).normalize());o.quaternion.slerp(Q,k)},wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI};
function pose(f,dt){const t=f.toy,p=t.parts,a=f.act,R=t.rest,tt=T+f.seed*3,q=a.name?a.t/a.d:1,env=a.name?smooth(min(1,q*6))*smooth(min(1,(1-q)*5)):0;if(a.name){a.t+=dt;if(a.t>=a.d)a.name=''}const is=n=>a.name===n?env:0,k=1-exp(-14*dt),br=sin(tt*2.1),sway=sin(tt*.9);
 // look at a newcomer or a neighbour, else follow the pointer for a while after it moved, else look around
 let gx,gy;f.lookT-=dt;f.around=(f.around||0)-dt;if(f.around>0&&!f.fall){gx=sin((2.6-f.around)*3.6)*.8;gy=.05}else if(f.lookT>0&&f.look&&folk.includes(f.look)){const o=f.look;gx=clamp(Math.atan2(o.x-f.x,1.1+(o.z-f.z)*.6)*.95,-1,1);gy=clamp((o.y+o.h-f.h)*.22,-.2,.5)}
 else if(T-mouse.at<4&&mouse.at>0){const u=P.set(f.x,1.3,f.z).project(S.cam);gx=clamp((mouse.x-u.x)*1.1,-.75,.75);gy=clamp((mouse.y-u.y)*.5,-.3,.35)}else{gx=sin(tt*.43)*.32*(sin(tt*.31)>0?1:.2);gy=.04*br;if(f.lookT<-9&&folk.length>1&&Math.random()<dt*.12){f.look=pick(folk.filter(o=>o!==f));f.lookT=rand(.8,1.8)}}
 const close=foc.has(f.i);f.lx=damp(f.lx,gx*(close?.4:1),7,dt);f.ly=damp(f.ly,gy*(close?.5:1),7,dt);const y=wrap(f.yaw),look=abs(y)<1.2?1:.25,gig=is('giggle')*sin(T*34)*.05;
 p.head.rotation.set(R.head.r.x+f.ly*look+.03*br-is('hop')*.15+is('giggle')*.18,R.head.r.y-(f.lx*look+y*.35*look),R.head.r.z+sway*.045+gig*1.6+is('wave')*.13);const sk=is('shake');p.head.rotation.y+=sk*.42*sin(T*24);p.head.rotation.z+=sk*.14*sin(T*24+1)+is('mug')*.2*sin(q*TAU);p.head.rotation.x+=is('hat')*.3*sin(q*TAU)+is('mug')*.16+is('nod')*.2*sin(q*TAU*1.5);
 const tw=is('twist'),wg=is('wiggle');p.body.rotation.set(R.body.r.x-.02+.012*br+is('giggle')*.1,R.body.r.y-f.lx*.18*look+tw*.5*sin(q*TAU*1.5),R.body.r.z+sway*.03+gig+is('wave')*.05+wg*.09*sin(T*20+2));p.hips.position.set(R.hips.p.x+sway*.018+wg*.045*sin(T*20),R.hips.p.y,R.hips.p.z);p.body.scale.set(1-.008*br,1+.012*br,1-.008*br);
 const air=f.fall&&f.y>.05?1:0,kick=air*sin(T*17)*.25;p.legL.rotation.x=damp(p.legL.rotation.x,air*.45+kick,16,dt);p.legR.rotation.x=damp(p.legR.rotation.x,-air*.4-kick,16,dt);p.legL.rotation.z=-.04-sway*.02;p.legR.rotation.z=.04-sway*.02;
 const w=clamp(f.spin*.02+f.squash.v*.05,-.6,.6);for(const[n,s]of[['earL',1],['earR',-1]])if(p[n])p[n].rotation.set(R[n].r.x+w*.7+.03*br,R[n].r.y,R[n].r.z+s*.03*sin(tt*1.3)+gig);if(p.tail)p.tail.rotation.set(R.tail.r.x,R.tail.r.y+sin(T*(3+is('wave')*9+is('hop')*9))*(.2+.25*env),R.tail.r.z);
 // arms. Body space: +x = its right = left on screen, -z = towards you
 const ch=is('cheer'),wv=is('wave'),fly=air*min(1,f.y*2.2);if(fly>.3&&ch<.02){aim(p.armR,.85,.55+.4*sin(T*21),-.1,k);aim(p.armL,-.85,.55+.4*sin(T*21+1.4),-.1,k)}else{
  if(ch>.02){aim(p.armR,.5,.95,-.1,k);aim(p.armL,-.5,.95,-.1,k)}else if(is('spin')||is('hop')){aim(p.armR,.95,.35,-.1,k);aim(p.armL,-.95,.35,-.1,k)}else{
   if(is('giggle')>.02)aim(p.armR,-.35,-.25,-.9,k);else aim(p.armR,.4,-.88,-.12-.05*br,k);if(wv>.02)aim(p.armL,-.8+.34*sin(T*13),.72,-.28,k);else if(is('giggle')>.02)aim(p.armL,.35,-.25,-.9,k);else aim(p.armL,-.4,-.88,-.12+.05*br,k)}}
 t.wob?.update?.(dt,{spin:drag.who===f?clamp(f.spin*2.2,-14,14):f.spin,vy:f.fall?f.vy:0});
 f.blink-=dt;f.shut-=dt;if(f.blink<0){f.blink=rand(1.6,4.6);f.shut=max(f.shut,.11)}const ey=p.eyes;if(ey?.lids){const c=f.shut>0;ey.lids.visible=c;if(ey.open)ey.open.visible=!(c&&a.name==='giggle')}}
function stepPerson(f,dt){f.x=damp(f.x,f.tx,5,dt);f.z=damp(f.z,f.tz,5,dt);f.h=damp(f.h,f.th,5,dt);f.rise.update(dt);if(f.wait>0){f.wait-=dt;f.vy=0}
 if(f.bye>=0){const b=f.bye+=dt;if(b>.95&&!f.jumped){f.jumped=true;const s=f.x||rand(-1,1);D.set(Math.sign(s)*.9,0,.55).normalize();f.out=[D.x*2.7,D.z*1.9];f.vy=4.3;f.y=.01;f.fall=true;act(f,'spin',2);f.spin=6;f.squash.kick(4);f.rise.target=0}
  if(f.jumped){f.vy-=GRAV*.72*dt;f.y+=f.vy*dt;f.hold.position.x+=f.out[0]*dt*isle.k.x*.8;f.hold.position.z+=f.out[1]*dt*isle.k.x*.8;if(f.y<-1.75){f.root.updateMatrixWorld();f.hold.getWorldPosition(P);puff(0,20,P,{speed:1.7,up:.5,size:.24,life:.9});poof();gone(f);return}}}
 else if(f.fall){f.vy-=GRAV*dt;f.y+=f.vy*dt;if(f.y<=0){const v=-f.vy;f.y=0;f.vy=0;f.fall=false;f.squash.kick(-v*1.9);isle.dip.kick(-v*.085);isle.tilt.kick(-f.x*v*.012);puff(0,12,at(f,.05).setZ(f.z),{speed:1.9,up:0,size:.11,life:.55,flat:1});thud(f,min(1,v/5))}}
 f.squash.target=1+(f.fall?clamp(abs(f.vy)*.022,0,.12):0);f.squash.update(dt);if(drag.who!==f){f.yaw+=f.spin*dt;f.spin*=exp(-3*dt);if(abs(f.spin)<4&&!f.stay&&f.bye<0){const r=foc.get(f.i)==='back'?2.55:0,y=wrap(f.yaw-r);f.yaw=r+y*exp(-(r?5:2.4)*dt)}}
 f.hold.rotation.y=PI+f.yaw-.13*f.x-(here().length<2?.14:0);const s=clamp(f.squash.x,.6,1.4),w=1/sqrt(s);f.hold.position.y=f.y;f.hold.scale.set(w,s,w);f.root.position.set(f.x,DECK+(.25+f.h)*clamp(f.rise.x,0,1.3)-(f.rise.x<.5&&f.bye<0?.0:0),f.z);
 if((f.waveIn-=dt)<0&&!f.act.name&&f.bye<0){f.waveIn=rand(9,17)+here().length*4;act(f,'wave',1.6)}if(f.toy)pose(f,dt)}
/** Pedestals, their colours and the soft shadows under feet. */
function stands(){let i=0;const put=(m,k,x,y,z,sx,sy)=>m.setMatrixAt(k,M4.makeScale(sx,sy,sx).setPosition(x,y,z));for(const f of folk){if(i>6)break;const r=clamp(f.rise.x,0,1.3),h=(.25+f.h)*r,q=min(1,r*1.6),b=max(.001,h-.125);put(S.plates,i*2,f.x,DECK-.005,f.z,q,min(1,r*2));put(S.plates,i*2+1,f.x,DECK+h-.0705,f.z,q,1);put(S.bands,i,f.x,DECK+.058,f.z,q,b);if(f.tint!==f.want.team||f.at!==i){f.tint=f.want.team;f.at=i;S.bands.setColorAt(i,col.set(f.tint));S.bands.instanceColor.needsUpdate=true}
  const s=(.95+f.y*.5)*(f.jumped?0:1);put(S.dots,i*2,f.x,DECK+h+.003,f.z,s*clamp(1-f.y*.5,.2,1),1);put(S.dots,i*2+1,f.x,DECK+.003,f.z,1.34*q,1);i++}
 for(;i<7;i++){for(const m of[S.plates,S.dots]){put(m,i*2,0,-9,0,0,0);put(m,i*2+1,0,-9,0,0,0)}put(S.bands,i,0,-9,0,0,0)}for(const m of[S.plates,S.bands,S.dots])m.instanceMatrix.needsUpdate=true}
function flagWave(){const p=S.flag.geometry.attributes.position,n=S.flag.geometry.attributes.normal,A=S.flagAt;for(let i=0;i<A.length;i++){const[x,y]=A[i],w=x*8-T*5.2,k=x*.055;p.setXYZ(i,x*.4,y*.24+.02-x*x*.05+sin(w*.6)*x*.012,sin(w)*k);n.setXYZ(i,-cos(w)*k*8/.4*.8,.1,1)}p.needsUpdate=n.needsUpdate=true}

/* ---------- the camera ---------- */
/** Glide to the group, or to the part of one person that is being changed. Close-ups keep the whole hat, or both shoes, in the picture. */
function glide(dt){const L=here(),n=clamp(L.length,1,6),A=innerWidth/innerHeight,tall=A<1,one=foc.size===1?who([...foc.keys()][0]):null,part=one?[...foc.values()][0]:'all';let x=0,z=0,y=.62,v=max(view*BACK[n-1],WIDE[n-1]/(A*min(tall?.94:.7,2*(1-focusX)))),f=focusY,up=.4+.13*(n-1);
 for(const o of L)if(o.toy)v=max(v,(o.th+o.toy.top+.14-.62)/max(.2,focusY));if(n>1)y=.62+.05*n;
 if(one?.toy){const t=one.toy,Y=t.top,nk=t.neck,k=tall?1.35:1;x=one.tx;z=one.tz;up=.4;if(part==='face'){const h=max(.75,Y-nk+.12);y=nk-.06+h/2;v=h*1.75*k;f=tall?focusY:.45}else if(part==='chest'){y=nk*.72;v=1.75*k;f=tall?focusY:.47}else if(part==='legs'){y=.42;v=1.6*k;f=tall?focusY:.5}else if(part==='feet'){y=.16;v=1.1*k;f=tall?focusY:.46}else{y=Y*.5;v=(Y+.5)*1.18*k;f=tall?focusY:.49}y+=one.th}
 const q=cam.ready&&dt?1-exp(-(one?6.5:3.6)*dt):1;for(const[a,b]of[['x',x],['y',y],['z',z],['v',v],['fx',focusX],['f',f],['up',up]])cam[a]+=(b-cam[a])*q;cam.ready=true;
 const s=S.cam.userData.sharp;s.x=one?x:0;s.z=one?z:0;s.r=one?.8:max(1.3,GROW[n-1]*R0)}
function lens(){const W=innerWidth,H=innerHeight,c=S.cam,d=cam.v/2/Math.tan(13*PI/180);c.aspect=W/H;c.fov=26;c.position.set(cam.x+sin(T*.21)*.09+mouse.x*.07,cam.y+cam.up*min(1,cam.v/3)+mouse.y*.05,cam.z+d);c.lookAt(cam.x,cam.y,cam.z);c.setViewOffset(W,H,-(cam.fx-.5)*W,-(cam.f-.5)*H,W,H);c.updateMatrixWorld()}
function size(){const r=G.renderer,W=innerWidth,H=innerHeight,pr=min(self.devicePixelRatio||1,2,sqrt(3.4e6/(W*H)))*scale,w=max(2,W*pr|0),h=max(2,H*pr|0);if(r.domElement.width!==w||r.domElement.height!==h){r.setPixelRatio(1);r.setSize(w,h,false)}
 if(!rt||rt.width!==w||rt.height!==h){rt?.dispose();rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter})}}
// Too slow? Try fewer pixels, and take it back if that did not help: then the screen itself is slow (a TV at 30 Hz) or the processor is busy, and a blurry picture would be for nothing.
const pace={t:0,n:0,skip:2.5,was:0,lock:false};
function keepPace(dt){if(self.__hold||pace.lock)return;if(pace.skip>0){pace.skip-=dt;return}if(dt>.2)return;pace.t+=dt;pace.n++;if(pace.t<1.6)return;const a=pace.t/pace.n,want=(G.clock?.budget||1000/60)/1000;pace.t=pace.n=0;
 if(pace.was){if(a>pace.was*.92){scale/=.8;pace.lock=true}pace.was=0;return}if(a>want*1.35){if(scale<.55){pace.lock=true;return}pace.was=a;scale*=.8;pace.skip=.6}}

/* ---------- life and death of the scene ---------- */
/** Build everything, compile it on the driver's own threads, draw it once out of sight. Call it behind the boot picture (enterStage does it too). Needs G.renderer and G.chars. */
export function prepare(){return made||=(async()=>{const r=G.renderer;const t0=performance.now(),lap=n=>{info[n]=Math.round(performance.now()-t0)};if(!S)build();lap('built');for(const f of folk){if(!f.root.parent)enter(f);f.rise.set(1)}if(!folk.length)setPeople([{i:0,char:G.chars?.Person?'Person':'Bear',team:0xef4b3f}]);for(const f of folk){f.rise.set(1);if(f.dirty)dress(f)}arrange(true);lap('dressed');
  // one of each kind of cloth and fur stays in the scene, unseen: whoever drops in later finds the shaders ready
  S.spare=[];for(const race of['human','bear','frog'])if(G.chars?.Person&&!folk.some(f=>kind(f.want)===race)){const t=make({char:'Person',team:0x2f8bff,look:defaultOf(race)});if(t){t.root.visible=false;S.sc.add(t.root);S.spare.push(t)}}
  glide(0);lens();stands();const tm=r.toneMapping,tiny=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:4}),sh=r.shadowMap.enabled;r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.setRenderTarget(tiny);let w=null;try{w=r.compileAsync(S.sc,S.cam)}catch(e){console.warn('stage compile',e.message)}r.setRenderTarget(null);try{r.compile(S.qs,S.qc)}catch{}r.toneMapping=tm;r.shadowMap.enabled=sh;
  await Promise.race([w,new Promise(z=>setTimeout(z,20000))]);
  lap('compiled');
  // the hidden first drawing: textures, shapes and the shadow's own shaders reach the card now
  {const tm=r.toneMapping,sh=r.shadowMap.enabled,au=r.shadowMap.autoUpdate;for(const t of S.spare)t.root.visible=true;for(const m of S.fx){m.setMatrixAt(0,M4.makeScale(.01,.01,.01));m.instanceMatrix.needsUpdate=true}r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.autoUpdate=true;r.setRenderTarget(tiny);r.render(S.sc,S.cam);r.setRenderTarget(null);r.toneMapping=tm;r.shadowMap.enabled=sh;r.shadowMap.autoUpdate=au;for(const t of S.spare)t.root.visible=false;for(const m of S.fx){m.setMatrixAt(0,M4.makeScale(0,0,0));m.instanceMatrix.needsUpdate=true}tiny.dispose()}
  lap('drawn');made.done=true;tell(true);if(on)arrive();return true})().catch(e=>{console.error('stage',e);made.done=true;tell(false)})}
/** The first time everybody drops in, one after the other; later they are simply there and one waves. */
function arrive(){if(!S.seen){S.seen=true;here().sort((a,b)=>a.i-b.i).forEach((f,k)=>{fromSky(f,2.4);f.wait=.15+k*.17;f.around=2.9+k*.2})}else{const f=here()[0];if(f)act(f,'wave',1.6)}}
/** Open the menu's world (called when the menu appears). */
export function enterStage(){const r=G.renderer;if(!r||on)return;old={pr:r.getPixelRatio(),sh:r.shadowMap.enabled};on=true;cam.ready=false;mouse.at=0;pace.skip=2.5;pace.t=pace.n=0;pace.was=0;for(const f of folk){f.y=f.vy=0;f.fall=false;f.act.name=''}for(const f of folk.filter(f=>f.bye>=0))gone(f);if(made?.done)arrive();else prepare()}
/** Close it and give the renderer back as it was. The people stay as they are, ready for the next visit. */
export function leaveStage(){if(!on)return;on=false;drag.who=null;foc.clear();const r=G.renderer;rt?.dispose();rt=null;r.setRenderTarget(null);r.setPixelRatio(old.pr);r.setSize(innerWidth,innerHeight,false);G.engine?.resize?.()}
/** Moves everything one step without drawing. */
export function stepStage(dt){if(!on||!S||!made?.done)return;T+=dt;const next=folk.find(f=>f.dirty&&f.bye<0);if(next)dress(next);                                    // at most one new set of clothes per picture
 isle.k.update(dt);isle.dip.update(dt);isle.tilt.update(dt);for(const f of folk.slice())stepPerson(f,dt);S.isle.scale.set(isle.k.x,isle.k.x**.7,isle.k.x);S.isle.position.y=DECK*(1-isle.k.x**.7);S.float.position.y=isle.dip.x+sin(T*.7)*.018;S.float.rotation.z=isle.tilt.x+sin(T*.43)*.004;
 S.back.material.uniforms.T.value=S.front.material.uniforms.T.value=T;S.front.material.uniforms.k.value=isle.k.x;stands();flagWave();glide(dt);stepFx(dt)}
export function renderStage(dt){if(!on||!G.renderer||!S||!made?.done)return;const r=G.renderer;stepStage(dt);keepPace(dt);size();lens();
 const ac=r.autoClear,sa=r.shadowMap.autoUpdate,tm=r.toneMapping;r.autoClear=true;r.shadowMap.enabled=true;r.shadowMap.autoUpdate=true;r.toneMapping=THREE.NoToneMapping;r.setScissorTest(false);r.setRenderTarget(rt);r.render(S.sc,S.cam);info.calls=r.info.render.calls;info.tris=r.info.render.triangles;r.setRenderTarget(null);S.post.uniforms.t.value=rt.texture;r.render(S.qs,S.qc);r.autoClear=ac;r.shadowMap.autoUpdate=sa;r.toneMapping=tm;r.shadowMap.enabled=old.sh}
/** For tests: what the last picture cost. */
export const info={calls:0,tris:0,folk};
/** view.html?kind=ui&file=stage&state=4 : four people on the island (state = how many, then species: "3,Bear,Cat"). */
export function init(){}
export async function preview(state){const c=G.renderer.domElement;c.style.cssText='position:fixed;inset:0;width:100%;height:100%';document.body.prepend(c);G.chars||={};const L=(state||'1').split(','),n=+L[0]||1,ids=L.slice(1);if(!ids.length)ids.push('Person');for(const id of new Set([...ids,'Person']))await import(`../characters/${id}.js`).then(m=>G.chars[id]=m.default).catch(e=>console.warn(id,e.message));
 const lk=await import('../characters/look.js').catch(()=>({})),T6=[0xef4b3f,0x2f8bff,0xffc629,0x3fb950,0x9a5bd6,0xff8a2b],people=Array.from({length:n},(_,i)=>{const id=ids[i%ids.length];return{i,char:id,team:T6[i],look:id==='Person'?(lk.PRESETS||[])[i*5]||null:null}});
 setPeople(people);enterStage();await ready;self.__st={setPeople,stepStage,renderStage,info,focus,react,spot,people,frameStage};if(ids.length>1||n>0){for(let i=0;i<150;i++)stepStage(1/60)}renderStage(1/60)}
