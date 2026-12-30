// Depth of field, one lens for the whole game: beyond the map's edge, behind the menu and podium toys, behind the cards, the near end of your gun, outside a scope.
// FAR LAYER, at half size: every spot collects a round disc of what is blurred around it. Two passes share the work: rings of 25 / 49 / 81 samples, then a small ring that melts the gaps between those,
//   which together equal 225 / 441 / 729 samples, all at fixed places, so there is no grain and nothing swims while you turn. Sharp things count nothing in it: behind their outline the background simply goes on.
// IN BETWEEN: the first few dots of blur are made from the full-size picture with a disc that grows from zero. Nothing is ever laid half sharp over half blurred, so no double edges and no step.
// NEAR LAYER: your gun. Its close end melts over what is behind it, and what is behind it shows through its rim.
// Everything happens in real light before glow and film curve; lamps are taken brighter than the picture shows them (as they are), so they open into round discs.
import * as THREE from 'three';
import {G} from '../game/state.js';import {clamp,smooth} from '../util.js';
const RES=256,PAD=14,IN=4,SPAN=17,CLOSE=3.5;                    // outline map: texels, metres round the arena, metres stored inside / in total, gaps up to 7 m wide count as arena
const MAX=.03,RINGS={medium:2,high:3,ultra:4};                  // widest blur radius (share of the picture's width: 58 px at 1080p), rings of 8, 16, 24, 32 samples round the middle one
const CARDS=.017,PODIUM=.026,MENU=.026,SCOPE=.014,GUN=7;         // how wide it gets: behind the cards, behind the winners, in the menu, outside a scope (shares of the width), the close end of the gun (px at 1080p)
const EASE=.25;

/** Squared distance (in cells) to the nearest cell where on(i) is true: Felzenszwalb's two sweeps. */
function edt(on,n){const INF=1e9,d=new Float32Array(n*n),f=new Float32Array(n),v=new Int32Array(n),z=new Float32Array(n+1);for(let i=0;i<n*n;i++)d[i]=on(i)?0:INF;
 for(let ax=0;ax<2;ax++)for(let l=0;l<n;l++){const at=q=>ax?l*n+q:q*n+l;for(let q=0;q<n;q++)f[q]=d[at(q)];let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
  for(let q=1;q<n;q++){let s;for(;;){const p=v[k];s=(f[q]+q*q-f[p]-p*p)/(2*(q-p));if(s<=z[k]&&k>0)k--;else break}k++;v[k]=q;z[k]=s;z[k+1]=INF}
  k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[at(q)]=(q-v[k])**2+f[v[k]]}}return d}
/** Signed distance to the outline of the playable area (metres, negative inside), as a small texture over world x / z. level.sharp = [[x0,z0,x1,z1], …]: places nobody walks that stay sharp all the same (the stands with the crowd). */
export function bakeOutline(nav,level,area){const P=[];
 if(nav?.sn?.length){for(let s=0;s<nav.sn.length;s++)if(nav.sn[s]>=0)P.push(nav._x(s),nav._z(s))}            // every 25 cm of floor somebody can reach
 for(const p of[...level?.spawns||[],...level?.pads||[],...level?.shrines||[],...level?.healths||[]])P.push(p.x,p.z);
 const keep=(level?.sharp||[]).filter(q=>q?.length>3).map(q=>[Math.min(q[0],q[2]),Math.min(q[1],q[3]),Math.max(q[0],q[2]),Math.max(q[1],q[3])]);
 if(P.length<200&&area)for(let x=area.min.x+7;x<area.max.x-7;x+=.3)for(let z=area.min.z+7;z<area.max.z-7;z+=.3)P.push(x,z);
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.length;i+=2){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);z0=Math.min(z0,P[i+1]);z1=Math.max(z1,P[i+1])}for(const q of keep){x0=Math.min(x0,q[0]);z0=Math.min(z0,q[1]);x1=Math.max(x1,q[2]);z1=Math.max(z1,q[3])}
 const S=Math.max(x1-x0,z1-z0)+PAD*2,cx=(x0+x1)/2-S/2,cz=(z0+z1)/2-S/2,c=S/RES,n=RES,on=new Uint8Array(n*n);
 for(let i=0;i<P.length;i+=2){const a=(P[i]-cx)/c|0,b=(P[i+1]-cz)/c|0;for(let y=b-1;y<=b+1;y++)for(let x=a-1;x<=a+1;x++)if(x>=0&&y>=0&&x<n&&y<n)on[y*n+x]=1}
 const grow=edt(i=>on[i],n),R=(CLOSE/c)**2,out=new Uint8Array(n*n),q=[0];out[0]=1;                                 // grow, flood from the corner: whatever the flood cannot reach is a hole, so inside
 while(q.length){const i=q.pop(),x=i%n,y=i/n|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,w=y+b,j=w*n+u;if(u<0||w<0||u>=n||w>=n||out[j]||grow[j]<=R)continue;out[j]=1;q.push(j)}}
 const back=edt(i=>out[i],n),lim=((CLOSE-.35)/c)**2,room=new Uint8Array(n*n);for(let i=0;i<n*n;i++){const x=cx+(i%n+.5)*c,z=cz+((i/n|0)+.5)*c;room[i]=(!out[i]&&back[i]>lim)||keep.some(q=>x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3])?1:0}
 const ins=i=>room[i],dO=edt(ins,n),dI=edt(i=>!ins(i),n),px=new Uint8Array(n*n);      // shrink back, but leave the thickness of a wall
 for(let i=0;i<n*n;i++)px[i]=clamp(((ins(i)?.5-Math.sqrt(dI[i]):Math.sqrt(dO[i])-.5)*c+IN)/SPAN,0,1)*255;
 const t=new THREE.DataTexture(px,n,n,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return{tex:t,rect:new THREE.Vector4(cx,cz,1/S,1/S),px}}

const VERT='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
/** coc(): how blurred the thing at this spot is, 0..1 of the widest radius. Every ramp starts and ends flat, so you never see where it begins. */
const COC=`uniform highp sampler2D tD;uniform sampler2D tM;uniform vec4 uRect;uniform vec3 uCam,uF,uR,uU;uniform vec2 uNF;uniform vec4 uW;uniform vec3 uFocus;uniform vec4 uStand;uniform vec3 uLens;varying vec2 u;
 float viewZ(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
 float coc(vec2 p,float d){float z=viewZ(d),k=uW.y;vec3 ray=uF+(p.x*2.-1.)*uR+(p.y*2.-1.)*uU,w=uCam+ray*z;
  if(uW.x>0.){float o=d>=.999999?.62-.42*smoothstep(.08,.5,ray.y/length(ray)):smoothstep(.0,1.,(texture2D(tM,(w.xz-uRect.xy)*uRect.zw).r*${SPAN}.-${IN}.8)/11.);k=max(k,uW.x*o);}      // sharp up to 1 m outside, full 12 m out. The sky behind the trees melts with them (or they would keep a hard edge); high up the clouds keep their shape
  if(uW.z>0.){float o=max((z-uFocus.x)*uFocus.y,uStand.w*(length(w.xz-uStand.xy)-uStand.z));k=max(k,uW.z*uFocus.z*smoothstep(0.,1.,o));}
  if(uW.w>0.){vec2 q=(p-.5)*vec2(uLens.x,1.);k=max(k,uW.w*uLens.z*smoothstep(uLens.y,uLens.y+.12,length(q)));}
  return z<.42&&uW.y<=0.?0.:k;}
`;
/** Places on concentric rings: 8 on the first, 16 on the second, ... Each stands for the same area, so the disc is even; every other ring is turned by half a step. */
const rings=n=>{const o=[];for(let i=1;i<=n;i++)for(let j=0;j<8*i;j++){const a=(j+(i&1?.5:0))/(8*i)*Math.PI*2,r=i/(n+.5);o.push(`vec3(${(Math.cos(a)*r).toFixed(5)},${(Math.sin(a)*r).toFixed(5)},${r.toFixed(5)})`)}return o},
 kernel=(name,L)=>`const vec3 ${name}[${L.length}]=vec3[${L.length}](${L.join()});`,
 spiral=(n,p=0)=>Array.from({length:n},(_,i)=>{const r=Math.sqrt((i+.5)/n),a=i*2.39996323+p;return`vec3(${(Math.cos(a)*r).toFixed(5)},${(Math.sin(a)*r).toFixed(5)},${r.toFixed(5)})`});
const pass=(frag,uniforms,defines={})=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:frag,uniforms,defines,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});

export class Blur{
 constructor(){const v=(x)=>({value:x}),V3=()=>v(new THREE.Vector3()),V4=()=>v(new THREE.Vector4());
  this.w={edge:0,all:0,focus:0,lens:0,gun:0};this.scene=new THREE.Scene();this.cam=new THREE.Camera();this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene.add(this.quad);
  const U=this.u={tD:v(null),tM:v(null),uRect:V4(),uCam:V3(),uF:V3(),uR:V3(),uU:V3(),uNF:v(new THREE.Vector2(.03,900)),uW:V4(),uFocus:V3(),uStand:V4(),uLens:V3(),tC:v(null),tH:v(null),tN:v(null),uPx:v(new THREE.Vector2()),uR0:v(10),uGun:V4()};
  // 1. half size: colour times blur in rgb, blur in a. Averaging that (mip levels too) gives the right colour of the blurred things alone. Lamps (brighter than any sunlit wall) get their real strength back, the more the wider they open.
  this.down=pass(COC+`uniform sampler2D tC;uniform vec2 uPx;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 p=u+(vec2(i&1,i>>1)-.5)*uPx;float k=coc(p,texture2D(tD,p).r);vec3 c=min(texture2D(tC,p).rgb,vec3(24.));if(!(c.r+c.g+c.b<1e5))c=vec3(0.);
    c*=1.+3.*k*smoothstep(1.5,4.,max(c.r,max(c.g,c.b)));s+=vec4(c*k,k);}gl_FragColor=s*.25;}`,U);
  // 2. the big disc. How wide: the most blurred of this dot and its neighbours, or a thin sharper line would run round every sharp thing. A sample counts only if its own disc reaches this far.
  this.gathers={};for(const n of[2,3,4])this.gathers[n]=pass(kernel('K',rings(n))+`uniform sampler2D tH;uniform vec2 uPx;uniform float uR0;varying vec2 u;
   void main(){vec4 c=texture2D(tH,u);if(c.a<.004&&textureLod(tH,u,1.5).a<.001){gl_FragColor=vec4(0.);return;}
    float k=max(c.a,max(max(texture2D(tH,u+uPx*vec2(1.5,.5)).a,texture2D(tH,u+uPx*vec2(-1.5,-.5)).a),max(texture2D(tH,u+uPx*vec2(-.5,1.5)).a,texture2D(tH,u+uPx*vec2(.5,-1.5)).a)));if(k<.004){gl_FragColor=vec4(0.);return;}
    float R=k*uR0,lod=clamp(log2(R/${(n+.5).toFixed(1)}*.55),0.,4.),soft=1./max(1.,R*.2);vec4 s=c;
    for(int i=0;i<${rings(n).length};i++){vec4 q=textureLod(tH,u+K[i].xy*R*uPx,lod);s+=q*clamp((q.a*uR0-K[i].z*R)*soft+1.,0.,1.);}
    gl_FragColor=s.a>.0005?vec4(s.rgb/s.a*k,k):vec4(0.);}`,U);
  // 3. the small ring that fills the gaps between the samples of the big one
  this.fills={};for(const n of[2,3,4])this.fills[n]=pass(kernel('K',spiral(8,.4))+`uniform sampler2D tH;uniform vec2 uPx;uniform float uR0;varying vec2 u;void main(){vec4 c=texture2D(tH,u);if(c.a<.004){gl_FragColor=vec4(0.);return;}
    float r=max(.8,c.a*uR0*${(.78/(n+.5)).toFixed(4)});vec4 s=c;for(int i=0;i<8;i++)s+=texture2D(tH,u+K[i].xy*r*uPx);gl_FragColor=vec4(s.rgb/max(s.a,.0001)*c.a,c.a);}`,U);
  // 4. a quarter-size map of the gun: how far its blur reaches here (dots of the full picture), also a little outside its outline
  this.near=pass(kernel('K',[...rings(1).map((_,i)=>{const a=i*Math.PI/4;return`vec3(${(Math.cos(a)*.95).toFixed(4)},${(Math.sin(a)*.95).toFixed(4)},0.)`}),...[0,1,2,3].map(i=>{const a=i*Math.PI/2+.39;return`vec3(${(Math.cos(a)*.5).toFixed(4)},${(Math.sin(a)*.5).toFixed(4)},0.)`})])+COC+`uniform vec2 uPx;uniform vec4 uGun;
   float g(vec2 p){float z=viewZ(texture2D(tD,p).r);return z<uGun.w?clamp((uGun.z-z)/(uGun.z-uGun.y),0.,1.)+.001:0.;}
   void main(){float a=g(u),s=a,n=a>0.?1.:0.;for(int i=0;i<12;i++){a=g(u+K[i].xy*(uGun.x+1.)*uPx);s+=a;n+=a>0.?1.:0.;}gl_FragColor=vec4(n>0.?s/n*uGun.x:0.);}`,U);
  // 5. put together at full size
  this.mix=pass(kernel('S',spiral(10,.7))+kernel('N',spiral(16,.2))+COC+`uniform sampler2D tC,tH,tN;uniform vec2 uPx;uniform float uR0;uniform vec4 uGun;
   void main(){vec3 c=texture2D(tC,u).rgb;float d=texture2D(tD,u).r,z=viewZ(d);bool gun=z<uGun.w;
    float r=coc(u,d)*uR0*2.;                                                        // radius in full-size dots
    if(r>.4){float m=smoothstep(2.5,5.,r);vec3 a=c;
     if(m<1.){float R=min(r,5.);vec4 s=vec4(c,1.);for(int i=0;i<10;i++){vec2 p=u+S[i].xy*R*uPx;float q=clamp(coc(p,texture2D(tD,p).r)*uR0*2.-S[i].z*R+1.,0.,1.);s+=vec4(texture2D(tC,p).rgb*q,q);}a=s.rgb/s.a;}
     vec4 b=texture2D(tH,u);c=b.a>.0005?mix(a,b.rgb/b.a,m):a;}
    if(uGun.x>0.){float R=texture2D(tN,u).r;if(R>.35){vec4 g=vec4(0.),b=vec4(0.);if(gun)g=vec4(c,1.);
      for(int i=0;i<16;i++){vec2 p=u+N[i].xy*R*uPx;float e=viewZ(texture2D(tD,p).r);vec3 q=texture2D(tC,p).rgb;
       if(e<uGun.w){float w=clamp(clamp((uGun.z-e)/(uGun.z-uGun.y),0.,1.)*uGun.x-N[i].z*R+1.,0.,1.);g+=vec4(q*w,w);}else b+=vec4(q,1.);}
      if(g.a>0.){float A=g.a/(g.a+b.a);vec3 back=gun?(b.a>0.?b.rgb/b.a:g.rgb/g.a):c;c=mix(c,mix(back,g.rgb/g.a,A),smoothstep(.35,1.2,R));}}}
    gl_FragColor=vec4(c,1.);}`,U);
  this.copy=pass('uniform sampler2D tC;varying vec2 u;void main(){gl_FragColor=texture2D(tC,u);}',U);
  const o={type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.ClampToEdgeWrapping};
  this.h0=new THREE.WebGLRenderTarget(4,4,{...o,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.h1=new THREE.WebGLRenderTarget(4,4,o);this.h2=new THREE.WebGLRenderTarget(4,4,o);this.n0=new THREE.WebGLRenderTarget(4,4,{...o,format:THREE.RedFormat})}
 /** A new map: draw its outline once. */
 setLevel(L,nav,area){this.map?.tex.dispose();this.map=null;try{this.map=bakeOutline(nav,L,area);this.u.tM.value=this.map.tex;this.u.uRect.value.copy(this.map.rect)}catch(e){console.error('blur outline',e)}}
 /** Decide what is out of focus for this person now and ease toward it (each seat keeps its own focus). tier: '' = off, 'medium', 'high' or 'ultra'. Returns false when the whole pass can be skipped. */
 aim(cam,dt,tier,H,W,seat=G.seat){const w=this.w=seat.focus||={edge:0,all:0,focus:0,lens:0,gun:0},U=this.u,on=!!RINGS[tier],me=G.me,ph=G.phase,over=ph==='over'&&!!G.match?.podium,ads=clamp(me?.ads||0,0,1);
  if(this.st){this.st.dispose();this.st=null}                                         // the menu's spare picture is not needed in a match
  if(!on){for(const k in w)w[k]=0;return false}
  const pg=!!document.querySelector?.('.pg-open'),go=(k,t,q=EASE)=>w[k]=w[k]<t?Math.min(t,w[k]+dt/q):Math.max(t,w[k]-dt/q),d=me?.weapon?.def;
  go('edge',this.map?1:0);go('all',G.draft||seat.draft||(seat.busy&&G.seats.length>1)||pg?1:0);go('focus',over?1:0,.5);go('lens',me?.alive&&d?.cls==='sniper'&&d.zoom<.6?clamp((ads-.55)/.35,0,1):0,.12);w.gun=me?.alive&&!over?(1-smooth(ads)):0;
  if(over){const p=G.match.podium.pos,e=cam.matrixWorld.elements,z=-((p.x-e[12])*e[8]+(p.y+.8-e[13])*e[9]+(p.z-e[14])*e[10]);U.uFocus.value.set(z+1.6,1/11,PODIUM/MAX);U.uStand.value.set(p.x,p.z,3,0)}
  this._eye(cam);U.uW.value.set(smooth(w.edge),smooth(w.all)*CARDS/MAX,smooth(w.focus),w.lens);U.uLens.value.set(W/H,.345,SCOPE/MAX);
  const sk=G.vm?.shrink??1;U.uGun.value.set(w.gun*(1-smooth(Math.min(1,w.all*3)))*GUN*H/1080,.14*sk,.55*sk,.42);return w.edge+w.all+w.focus+w.lens+w.gun>0}
 _eye(cam){const U=this.u,e=cam.matrixWorld.elements,p=cam.projectionMatrix.elements;U.uNF.value.set(cam.near,cam.far);U.uCam.value.setFromMatrixPosition(cam.matrixWorld);
  const R=U.uR.value.set(e[0],e[1],e[2]).multiplyScalar(1/p[0]),Y=U.uU.value.set(e[4],e[5],e[6]).multiplyScalar(1/p[5]);U.uF.value.set(-e[8],-e[9],-e[10]).addScaledVector(R,p[8]).addScaledVector(Y,p[9])}
 _draw(r,m,to){this.quad.material=m;r.setRenderTarget(to);r.render(this.scene,this.cam)}
 /** Behind the loading picture: every pass once into its own small picture, so the shaders are ready before the first blurred moment. */
 warm(r,tier){const n=RINGS[tier],U=this.u,ac=r.autoClear;if(!n)return;for(const k of['tC','tD','tH','tN'])U[k].value=null;r.autoClear=false;for(const m of[this.down,this.gathers[n],this.fills[n],this.near,this.mix,this.copy])this._draw(r,m,this.h1);r.autoClear=ac}
 /** src (haze done) + depth -> out. */
 render(r,src,depth,out,tier){const W=src.width,H=src.height,w=Math.max(2,W>>1),h=Math.max(2,H>>1),U=this.u,ac=r.autoClear;if(this.h0.width!==w||this.h0.height!==h){for(const t of[this.h0,this.h1,this.h2])t.setSize(w,h);this.n0.setSize(Math.max(2,W>>2),Math.max(2,H>>2))}
  const n=RINGS[tier]||3;
  r.autoClear=false;U.tD.value=depth;U.tC.value=src.texture;U.uR0.value=MAX*W/2;const W4=U.uW.value,any=W4.x+W4.y+W4.z+W4.w>0;
  if(any){U.uPx.value.set(1/W,1/H);this._draw(r,this.down,this.h0);U.uPx.value.set(1/w,1/h);U.tH.value=this.h0.texture;this._draw(r,this.gathers[n],this.h1);U.tH.value=this.h1.texture;this._draw(r,this.fills[n],this.h2);U.tH.value=this.h2.texture}
  U.uPx.value.set(1/W,1/H);if(U.uGun.value.x>0){this._draw(r,this.near,this.n0);U.tN.value=this.n0.texture}this._draw(r,this.mix,out);r.autoClear=ac}
 /** The menu's toy studio: everything but the toys and their stands (cam.userData.sharp={x,z,r}: where they stand, written by ui/stage.js). Works in place on the studio's own picture. */
 stage(r,rt,cam,tier){if(!RINGS[tier])return;const U=this.u,W=rt.width,H=rt.height;this._eye(cam);
  const e=cam.matrixWorld.elements,p=cam.userData.sharp||{x:0,z:0,r:1.3},z=(e[12]-p.x)*e[8]+(e[13]-.6)*e[9]+(e[14]-p.z)*e[10];U.uW.value.set(0,0,1,0);U.uFocus.value.set(z+p.r,1/8,MENU/MAX);U.uStand.value.set(p.x,p.z,p.r,1/3);U.uGun.value.set(0,0,0,0);
  if(!this.st||this.st.width!==W||this.st.height!==H){this.st?.dispose();this.st=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false})}
  this.render(r,rt,rt.depthTexture,this.st,tier);this.over(r,this.st,rt)}
 /** Copy a picture onto another target, leaving its depth alone. */
 over(r,from,to){this.u.tC.value=from.texture;const ac=r.autoClear;r.autoClear=false;this._draw(r,this.copy,to);r.autoClear=ac}
}
