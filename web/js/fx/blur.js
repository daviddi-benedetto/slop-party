// Depth of field, one gather pass for the whole game: beyond the map's edge, behind the menu and podium toys, behind the cards, the near end of your gun, outside a scope.
// Half-size picture weighted by "how blurred am I" (in its mip levels too), a golden-angle disc over it, a small second disc against grain, then mixed over the sharp picture.
// Every sample counts only as far as IT is blurred, so sharp things never leak into the blur and keep a clean outline.
import * as THREE from 'three';
import {G} from '../game/state.js';import {clamp,smooth} from '../util.js';
const RES=192,PAD=13,IN=4,SPAN=16,CLOSE=3.5;                    // outline map: texels, metres round the arena, metres stored inside / in total, gaps up to 7 m wide count as arena
const MAX=.028,TAPS={medium:16,high:28,ultra:44};               // widest blur radius (share of the picture's width: 54 px at 1080p), samples a pixel
const EASE=.25;

/** Squared distance (in cells) to the nearest cell where on(i) is true: Felzenszwalb's two sweeps. */
function edt(on,n){const INF=1e9,d=new Float32Array(n*n),f=new Float32Array(n),v=new Int32Array(n),z=new Float32Array(n+1);for(let i=0;i<n*n;i++)d[i]=on(i)?0:INF;
 for(let ax=0;ax<2;ax++)for(let l=0;l<n;l++){const at=q=>ax?l*n+q:q*n+l;for(let q=0;q<n;q++)f[q]=d[at(q)];let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
  for(let q=1;q<n;q++){let s;for(;;){const p=v[k];s=(f[q]+q*q-f[p]-p*p)/(2*(q-p));if(s<=z[k]&&k>0)k--;else break}k++;v[k]=q;z[k]=s;z[k+1]=INF}
  k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[at(q)]=(q-v[k])**2+f[v[k]]}}return d}
/** Signed distance to the outline of the playable area (metres, negative inside), as a small texture over world x / z. */
export function bakeOutline(nav,level,area){const P=[];
 if(nav?.sn?.length){for(let s=0;s<nav.sn.length;s++)if(nav.sn[s]>=0)P.push(nav._x(s),nav._z(s))}            // every 25 cm of floor somebody can reach
 for(const p of[...level?.spawns||[],...level?.pads||[],...level?.shrines||[],...level?.healths||[]])P.push(p.x,p.z);
 if(P.length<200&&area)for(let x=area.min.x+7;x<area.max.x-7;x+=.3)for(let z=area.min.z+7;z<area.max.z-7;z+=.3)P.push(x,z);
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.length;i+=2){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);z0=Math.min(z0,P[i+1]);z1=Math.max(z1,P[i+1])}
 const S=Math.max(x1-x0,z1-z0)+PAD*2,cx=(x0+x1)/2-S/2,cz=(z0+z1)/2-S/2,c=S/RES,n=RES,on=new Uint8Array(n*n);
 for(let i=0;i<P.length;i+=2){const a=(P[i]-cx)/c|0,b=(P[i+1]-cz)/c|0;for(let y=b-1;y<=b+1;y++)for(let x=a-1;x<=a+1;x++)if(x>=0&&y>=0&&x<n&&y<n)on[y*n+x]=1}
 const grow=edt(i=>on[i],n),R=(CLOSE/c)**2,out=new Uint8Array(n*n),q=[0];out[0]=1;                                 // grow, flood from the corner: whatever the flood cannot reach is a hole, so inside
 while(q.length){const i=q.pop(),x=i%n,y=i/n|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,w=y+b,j=w*n+u;if(u<0||w<0||u>=n||w>=n||out[j]||grow[j]<=R)continue;out[j]=1;q.push(j)}}
 const back=edt(i=>out[i],n),lim=((CLOSE-.35)/c)**2,ins=i=>!out[i]&&back[i]>lim,dO=edt(ins,n),dI=edt(i=>!ins(i),n),px=new Uint8Array(n*n);      // shrink back, but leave the thickness of a wall
 for(let i=0;i<n*n;i++)px[i]=clamp(((ins(i)?.5-Math.sqrt(dI[i]):Math.sqrt(dO[i])-.5)*c+IN)/SPAN,0,1)*255;
 const t=new THREE.DataTexture(px,n,n,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return{tex:t,rect:new THREE.Vector4(cx,cz,1/S,1/S),px}}

const VERT='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
/** coc(): how blurred the thing at this spot is, 0..1 of the widest radius. */
const COC=`uniform highp sampler2D tD;uniform sampler2D tM;uniform vec4 uRect;uniform vec3 uCam,uF,uR,uU;uniform vec2 uNF;uniform vec4 uW;uniform vec3 uFocus;uniform vec4 uStand;uniform vec3 uLens;varying vec2 u;
 float viewZ(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
 float coc(vec2 p,float d){float z=viewZ(d),k=uW.y;vec3 w=uCam+(uF+(p.x*2.-1.)*uR+(p.y*2.-1.)*uU)*z;
  if(uW.x>0.){float o=d>=.999999?.1:clamp((texture2D(tM,(w.xz-uRect.xy)*uRect.zw).r*${SPAN}.-${IN+1}.)/9.,0.,1.);k=max(k,uW.x*o*(2.-o));}      // sharp up to 1 m outside, full 10 m out; the sky only a touch, so clouds keep their shape
  if(uW.z>0.){float o=max((z-uFocus.x)*uFocus.y,uStand.w*(length(w.xz-uStand.xy)-uStand.z));k=max(k,uW.z*uFocus.z*smoothstep(0.,1.,o));}
  if(uW.w>0.){vec2 q=(p-.5)*vec2(uLens.x,1.);k=max(k,uW.w*uLens.z*smoothstep(uLens.y,uLens.y+.1,length(q)));}
  return z<.42&&uW.y<=0.?0.:k;}
`;
const pass=(frag,uniforms,defines={})=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:frag,uniforms,defines,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});

export class Blur{
 constructor(){const v=(x)=>({value:x}),V3=()=>v(new THREE.Vector3()),V4=()=>v(new THREE.Vector4());
  this.w={edge:0,all:0,focus:0,lens:0,gun:0};this.scene=new THREE.Scene();this.cam=new THREE.Camera();this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene.add(this.quad);
  const U=this.u={tD:v(null),tM:v(null),uRect:V4(),uCam:V3(),uF:V3(),uR:V3(),uU:V3(),uNF:v(new THREE.Vector2(.03,900)),uW:V4(),uFocus:V3(),uStand:V4(),uLens:V3(),tC:v(null),tH:v(null),uPx:v(new THREE.Vector2()),uR0:v(10),uGun:V4()};
  // 1. half size: colour times blur in rgb, blur in a. Averaging that (mip levels too) gives the right colour of the blurred things alone.
  this.down=pass(COC+`uniform sampler2D tC;uniform vec2 uPx;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 p=u+(vec2(i&1,i>>1)-.5)*uPx;float k=coc(p,texture2D(tD,p).r);vec3 c=min(texture2D(tC,p).rgb,vec3(24.));if(!(c.r+c.g+c.b<1e5))c=vec3(0.);s+=vec4(c*k,k);}gl_FragColor=s*.25;}`,U);
  // 2. the disc. Each sample is read from the mip level that fits the gap between samples, so nothing falls through: no dots, no grain.
  this.gather=pass(`uniform sampler2D tH;uniform vec2 uPx;uniform float uR0;varying vec2 u;
   void main(){vec4 c=texture2D(tH,u);float k=c.a;if(k<.004){gl_FragColor=vec4(0.);return;}
    float R=k*uR0,lod=max(0.,log2(R*1.7725/sqrt(float(TAPS)))-.35),a=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2831853;vec3 s=c.rgb/k*.25;float w=.25;
    for(int i=0;i<TAPS;i++){float t=sqrt((float(i)+.5)/float(TAPS)),b=a+float(i)*2.39996323;vec4 q=textureLod(tH,u+vec2(cos(b),sin(b))*t*R*uPx,lod);if(q.a<.003)continue;
     vec3 h=q.rgb/q.a;float m=clamp((q.a*uR0-t*R)/max(1.,R*.12)+1.,0.,1.)*(1.+1.6*smoothstep(1.3,5.,max(h.r,max(h.g,h.b))));s+=h*m;w+=m;}         // bright lights open into discs
    gl_FragColor=vec4(s/w*k,k);}`,U,{TAPS:28});
  // 3. a ring of eight inside a third of the disc
  this.fill=pass(`uniform sampler2D tH;uniform vec2 uPx;uniform float uR0;varying vec2 u;void main(){vec4 c=texture2D(tH,u);if(c.a<.004){gl_FragColor=vec4(0.);return;}
    float r=max(1.,c.a*uR0*.3);vec4 s=c;for(int i=0;i<8;i++){float b=float(i)*.7853982+.39,q=(i&1)==0?r:r*.55;s+=texture2D(tH,u+vec2(cos(b),sin(b))*q*uPx);}
    gl_FragColor=vec4(s.rgb/max(s.a,.0001)*c.a,c.a);}`,U);
  // 4. over the sharp picture, by this pixel's own blur. The gun softens here, from gun pixels only.
  this.mix=pass(COC+`uniform sampler2D tC,tH;uniform vec2 uPx;uniform float uR0;uniform vec4 uGun;
   void main(){vec3 c=texture2D(tC,u).rgb;float d=texture2D(tD,u).r,z=viewZ(d);
    if(uGun.x>0.&&z<uGun.w){float g=clamp((uGun.z-z)/(uGun.z-uGun.y),0.,1.)*uGun.x;if(g>.35){vec3 s=c;float w=1.;for(int i=0;i<8;i++){float a=float(i)*2.39996+.7;vec2 p=u+vec2(cos(a),sin(a))*g*sqrt((float(i)+.5)/8.)*uPx;if(viewZ(texture2D(tD,p).r)<uGun.w){s+=texture2D(tC,p).rgb;w+=1.;}}c=s/w;}}
    float k=coc(u,d)*uR0*2.;                                                        // radius in full-size pixels
    if(k>.3){vec4 b=texture2D(tH,u);if(b.a>.0005)c=mix(c,b.rgb/b.a,smoothstep(.3,3.,k));}
    gl_FragColor=vec4(c,1.);}`,U);
  const o={type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.ClampToEdgeWrapping};
  this.h0=new THREE.WebGLRenderTarget(4,4,{...o,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.h1=new THREE.WebGLRenderTarget(4,4,o);this.h2=new THREE.WebGLRenderTarget(4,4,o)}
 /** A new map: draw its outline once. */
 setLevel(L,nav,area){this.map?.tex.dispose();this.map=null;try{this.map=bakeOutline(nav,L,area);this.u.tM.value=this.map.tex;this.u.uRect.value.copy(this.map.rect)}catch(e){console.error('blur outline',e)}}
 /** Decide what is out of focus for this person now and ease toward it (each seat keeps its own focus). tier: '' = off, 'medium', 'high' or 'ultra'. Returns false when the whole pass can be skipped. */
 aim(cam,dt,tier,H,W,seat=G.seat){const w=this.w=seat.focus||={edge:0,all:0,focus:0,lens:0,gun:0},U=this.u,on=!!TAPS[tier],me=G.me,ph=G.phase,over=ph==='over'&&!!G.match?.podium,ads=clamp(me?.ads||0,0,1);
  if(this.st){this.st.dispose();this.st=null}                                         // the menu's spare picture is not needed in a match
  if(!on){for(const k in w)w[k]=0;return false}
  const pg=!!document.querySelector?.('.pg-open'),go=(k,t,q=EASE)=>w[k]=w[k]<t?Math.min(t,w[k]+dt/q):Math.max(t,w[k]-dt/q),d=me?.weapon?.def;
  go('edge',this.map?1:0);go('all',G.draft||seat.draft||(seat.busy&&G.seats.length>1)||pg?1:0);go('focus',over?1:0,.5);go('lens',me?.alive&&d?.cls==='sniper'&&d.zoom<.6?clamp((ads-.55)/.35,0,1):0,.12);w.gun=me?.alive&&!over?(1-smooth(ads)):0;
  if(over){const p=G.match.podium.pos,e=cam.matrixWorld.elements,z=-((p.x-e[12])*e[8]+(p.y+.8-e[13])*e[9]+(p.z-e[14])*e[10]);U.uFocus.value.set(z+1.6,1/9,.022/MAX);U.uStand.value.set(p.x,p.z,3,0)}
  this._eye(cam);U.uW.value.set(smooth(w.edge),smooth(w.all)*.011/MAX,smooth(w.focus),w.lens);U.uLens.value.set(W/H,.345,.012/MAX);
  const sk=G.vm?.shrink??1;U.uGun.value.set(w.gun*3*H/1080,.14*sk,.55*sk,.42);return w.edge+w.all+w.focus+w.lens+w.gun>0}
 _eye(cam){const U=this.u,e=cam.matrixWorld.elements,p=cam.projectionMatrix.elements;U.uNF.value.set(cam.near,cam.far);U.uCam.value.setFromMatrixPosition(cam.matrixWorld);
  const R=U.uR.value.set(e[0],e[1],e[2]).multiplyScalar(1/p[0]),Y=U.uU.value.set(e[4],e[5],e[6]).multiplyScalar(1/p[5]);U.uF.value.set(-e[8],-e[9],-e[10]).addScaledVector(R,p[8]).addScaledVector(Y,p[9])}
 _draw(r,m,to){this.quad.material=m;r.setRenderTarget(to);r.render(this.scene,this.cam)}
 /** src (haze done) + depth -> out. */
 render(r,src,depth,out,tier){const W=src.width,H=src.height,w=Math.max(2,W>>1),h=Math.max(2,H>>1),U=this.u,ac=r.autoClear;if(this.h0.width!==w||this.h0.height!==h)for(const t of[this.h0,this.h1,this.h2])t.setSize(w,h);
  const n=TAPS[tier]||28;if(this.gather.defines.TAPS!==n){this.gather.defines.TAPS=n;this.gather.needsUpdate=true}
  r.autoClear=false;U.tD.value=depth;U.tC.value=src.texture;U.uR0.value=MAX*W/2;const W4=U.uW.value,any=W4.x+W4.y+W4.z+W4.w>0;
  if(any){U.uPx.value.set(1/W,1/H);this._draw(r,this.down,this.h0);U.uPx.value.set(1/w,1/h);U.tH.value=this.h0.texture;this._draw(r,this.gather,this.h1);U.tH.value=this.h1.texture;this._draw(r,this.fill,this.h2);U.tH.value=this.h2.texture}
  U.uPx.value.set(1/W,1/H);this._draw(r,this.mix,out);r.autoClear=ac}
 /** The menu's toy studio: everything but the toys and their stands (cam.userData.sharp={x,z,r}: where they stand, written by ui/stage.js). Works in place on the studio's own picture. */
 stage(r,rt,cam,tier){if(!TAPS[tier])return;const U=this.u,W=rt.width,H=rt.height;this._eye(cam);
  const e=cam.matrixWorld.elements,p=cam.userData.sharp||{x:0,z:0,r:1.3},z=(e[12]-p.x)*e[8]+(e[13]-.6)*e[9]+(e[14]-p.z)*e[10];U.uW.value.set(0,0,1,0);U.uFocus.value.set(z+p.r,1/7,.022/MAX);U.uStand.value.set(p.x,p.z,p.r,1/3);U.uGun.value.set(0,0,0,0);
  if(!this.st||this.st.width!==W||this.st.height!==H){this.st?.dispose();this.st=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false})}
  this.render(r,rt,rt.depthTexture,this.st,tier);this.over(r,this.st,rt)}
 /** Copy a picture onto another target, leaving its depth alone. */
 over(r,from,to){this.copy||=pass('uniform sampler2D tC;varying vec2 u;void main(){gl_FragColor=texture2D(tC,u);}',this.u);this.u.tC.value=from.texture;const ac=r.autoClear;r.autoClear=false;this._draw(r,this.copy,to);r.autoClear=ac}
}
