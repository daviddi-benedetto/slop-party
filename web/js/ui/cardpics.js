// Toy pictures: every power-up and weapon as a box photo. All of them were taken once by tools/mkcards.mjs and lie in img/cards/: small ones packed on a few sheets, and each one large in a file of its own.
// The game only opens those files (read and decoded away from the main thread). cardImage(id,px) / weaponImage(id,px) return a <canvas> at once; it fills itself in when its sheet is open.
// Who asks for more than 320 px gets the small picture first and the large one a moment later; nobody else ever opens a large file.
// Whatever is on no sheet (a new card in development, a sheet that will not load) is photographed on the spot, as before. After changing a model: node tools/mkcards.mjs
import * as THREE from 'three';
import * as kit from '../kit.js';
import {G} from '../game/state.js';
import {WEAPONS} from '../weapons/index.js';
import {RoomEnvironment} from '../../vendor/addons/RoomEnvironment.js';
const {C,mat,plastic,metal,glow,mesh,rbox,cyl,ball,torus,lathe,extrude,star,group}=kit;
const SMALL=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches,OUT=SMALL?256:384;
export const ART={};                       // cardId -> {rarity,build}
let artReady=null,studio=null,running=false,skip=0;
const pics=new Map(),wait=new Map(),queue=[]; // key ('c:Giant', 'w:Magnum') -> {im,x,y,s} finished; key -> canvases to fill; keys still to photograph
// ---- the sheets: img/cards/sheets.json says which toy lies where
const DIR=new URL('../../img/cards/',import.meta.url).href,where=new Map(),sheets=[];let index=null,boxes=null; // where: key -> [sheet, x, y]
const get=f=>fetch(DIR+f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r});
const list=()=>index||=get('sheets.json').then(r=>r.json()).then(j=>{boxes=j.boxes;j.sheets.forEach((s,n)=>s.has.forEach((k,i)=>where.set(k,[n,i%j.across*j.size,(i/j.across|0)*j.size])));return j}).catch(e=>{console.warn('card pictures: no sheets, taking photos instead.',e.message);return null});
/** Open one sheet; from then on every toy on it is drawn at once. If it is broken its toys are photographed. */
const open=n=>sheets[n]||=list().then(async j=>{const keys=[...where].filter(([,w])=>w[0]===n);try{const im=await createImageBitmap(await(await get(j.sheets[n].file)).blob());for(const [k,[,x,y]] of keys)done(k,{im,x,y,s:j.size})}
 catch(e){console.warn('card pictures: sheet '+n,e.message);for(const [k] of keys)where.delete(k)}});
function done(key,p){pics.set(key,p);for(const el of wait.get(key)||[])el._large||paint(el,p);wait.delete(key)}
async function find(key){await list();const w=where.get(key);if(w)await open(w[0]);if(pics.has(key))return;if(key[0]==='c')await loadArt();want(key,true)}
// ---- the large ones: read, decoded and shrunk to the exact size off the main thread, put up one per frame, then forgotten (the canvas keeps the pixels)
const LARGE=320,hang=[];let hanging=false;
const put=()=>{const f=hang.shift();if(!f){hanging=false;return}requestAnimationFrame(put);f()};
async function enlarge(key,el){const j=await list(),f=j?.big?.[key];if(!f)return;try{const b=await(await get(f)).blob(),n=el.width,im=await createImageBitmap(b,n<j.bigSize?{resizeWidth:n,resizeHeight:n,resizeQuality:'high'}:{});
  hang.push(()=>{el._large=true;paint(el,{im,x:0,y:0,s:im.width});im.close()});if(!hanging){hanging=true;requestAnimationFrame(put)}}catch(e){console.warn('large picture '+key,e.message)}}
/** The part of its square picture a toy really fills: [left, top, right, bottom] from 0 to 1. */
export const pictureBox=key=>boxes?.[key]||[.08,.07,.92,.9];
/** Loads the twelve picture files. A missing one only means its cards get the stand-in token. */
export function loadArt(){return artReady||=Promise.all(Array.from({length:12},(_,i)=>import(`../cards/art_${String(i).padStart(2,'0')}.js`).then(m=>Object.assign(ART,m.default)).catch(e=>console.warn('card pictures '+i,e.message))))}
// ---- the studio: one sun from the upper right, a cool sky fill, a hot rim from behind, a soft room to reflect
function build(r,OUT){const RAW=OUT*1.5|0,scene=new THREE.Scene(),pm=new THREE.PMREMGenerator(r),room=new RoomEnvironment();scene.environment=pm.fromScene(room,.04).texture;scene.environmentIntensity=.62;pm.dispose();
 const key=new THREE.DirectionalLight(0xffe9c8,3.3);key.position.set(2.6,4.2,3.4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.25,right:1.25,top:1.25,bottom:-1.25,near:1,far:10});key.shadow.radius=5;key.shadow.bias=-.0006;key.shadow.normalBias=.012;
 const rim=new THREE.DirectionalLight(0xcfe8ff,2.6);rim.position.set(-3,2.2,-3.2);const fill=new THREE.DirectionalLight(0xbcd4ff,.55);fill.position.set(-3,.4,3);
 scene.add(key,rim,fill,new THREE.HemisphereLight(0xffffff,0xc9b49a,.35));
 const raw=new THREE.WebGLRenderTarget(RAW,RAW,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),out=new THREE.WebGLRenderTarget(OUT,OUT,{depthBuffer:false});
 // develop: filmic tone curve, a soft drop shadow behind the toy, and a small halo around anything that glows
 const dev=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{t:{value:raw.texture},k:{value:Math.log2(RAW/576)}},vertexShader:'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`in vec2 u;out vec4 o;uniform sampler2D t;uniform float k;
vec3 film(vec3 x){x*=.92;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
void main(){vec4 c=texture(t,u,-.5);vec3 col=film(c.rgb/max(c.a,.001));float g=dot(col,vec3(.3,.6,.1));col=clamp(mix(vec3(g),col,1.1),0.,1.);
 float s=0.;vec3 h=vec3(0.);for(int i=0;i<16;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/16.);vec2 d=vec2(cos(a),sin(a))*r;s+=textureLod(t,u+vec2(.018,.034)+d*.03,2.5+k).a;h+=max(textureLod(t,u+d*.075,3.5+k).rgb-1.25,0.);}
 s=s/16.*.46;h=min(h/16.*.55,vec3(.75));vec3 p=col*c.a+h*(1.-col*c.a);float a=c.a+(s*(1.-c.a));a=max(a,max(h.r,max(h.g,h.b)));o=vec4(p/max(a,.001),a);}`});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),dev);quad.frustumCulled=false;const qs=new THREE.Scene();qs.add(quad);
 return{r,OUT,scene,raw,out,qs,cam:new THREE.PerspectiveCamera(26,1,.5,30),flat:new THREE.Camera(),hold:new THREE.Group()}}
const V=new THREE.Vector3(),M4=new THREE.Matrix4(),I4=new THREE.Matrix4(),W4=new THREE.Matrix4(),box=new THREE.Box3(),bit=new THREE.Box3(),sph=new THREE.Sphere();
/** f(geometry, world matrix) for everything that shows, repeated parts (instances) one by one: they count for the frame too. */
const pieces=(o,f)=>o.traverseVisible(m=>{if(!m.isMesh)return;if(!m.isInstancedMesh)return f(m.geometry,m.matrixWorld);for(let i=0;i<m.count;i++){m.getMatrixAt(i,I4);if(Math.abs(I4.determinant())>1e-12)f(m.geometry,W4.multiplyMatrices(m.matrixWorld,I4))}});
/** Aim the camera from dir, then stretch the lens so the toy exactly fills the frame. */
function frame(S,o,dir,roll,fill){const{cam,hold,scene}=S;hold.clear();hold.position.set(0,0,0);hold.scale.setScalar(1);hold.add(o);scene.add(hold);hold.updateMatrixWorld(true);box.makeEmpty();pieces(hold,(g,w)=>{g.boundingBox||g.computeBoundingBox();box.union(bit.copy(g.boundingBox).applyMatrix4(w))});box.getBoundingSphere(sph);const k=1/(sph.radius||1);hold.scale.setScalar(k);hold.position.copy(sph.center).multiplyScalar(-k);hold.updateMatrixWorld(true);
 cam.position.set(...dir).normalize().multiplyScalar(5.2);cam.up.set(0,1,0);cam.lookAt(0,0,0);cam.rotateZ(roll);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 let x0=9,x1=-9,y0=9,y1=-9;pieces(hold,(g,w)=>{const p=g.attributes.position;if(!p)return;M4.multiplyMatrices(cam.matrixWorldInverse,w).premultiply(cam.projectionMatrix);const st=Math.max(1,p.count/500|0);for(let i=0;i<p.count;i+=st){V.fromBufferAttribute(p,i).applyMatrix4(M4);x0=Math.min(x0,V.x);x1=Math.max(x1,V.x);y0=Math.min(y0,V.y);y1=Math.max(y1,V.y)}});
 if(x1<=x0)return;const s=fill*2/Math.max(x1-x0,y1-y0);cam.projectionMatrix.premultiply(M4.makeScale(s,s,1).setPosition(-(x0+x1)/2*s,-(y0+y1)/2*s+.03,0));cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
/** Take one photo. Leaves the renderer exactly as it found it: the game shares it. */
function shoot(key,OUT){const r=G.renderer;if(studio?.r!==r||studio.OUT!==OUT){studio?.raw.dispose();studio?.out.dispose();studio=build(r,OUT)}const S=studio,[kind,id]=key.split(':');let o,dir=[.42,.34,1],roll=0,fill=.84;
 if(kind==='w'){const w=WEAPONS[id];if(!w)return null;o=w.build(kit);try{w.anim?.(o,{t:.4,fire:0,spin:0,reload:-1,ammo:1,charge:0},.016)}catch{}dir=[1,.32,-.62];roll=w.cls==='staff'||id==='Spear'?-.62:-.3;fill=.9}
 else o=(ART[id]?.build||(()=>token(id)))(kit);
 const old=r.getRenderTarget(),sm=r.shadowMap,keep=[r.autoClear,sm.enabled,sm.autoUpdate,sm.needsUpdate,r.getClearColor(new THREE.Color()),r.getClearAlpha(),r.info.autoReset];
 try{frame(S,o,dir,roll,fill);r.autoClear=true;sm.enabled=true;sm.autoUpdate=true;r.info.autoReset=false;r.setClearColor(0,0);r.setRenderTarget(S.raw);r.render(S.scene,S.cam);r.setRenderTarget(S.out);r.render(S.qs,S.flat);
  const px=new Uint8Array(OUT*OUT*4);return r.readRenderTargetPixelsAsync(S.out,0,0,OUT,OUT,px).then(()=>{const c=document.createElement('canvas');c.width=c.height=OUT;const g=c.getContext('2d'),im=g.createImageData(OUT,OUT),n=OUT*4;for(let y=0;y<OUT;y++)im.data.set(px.subarray((OUT-1-y)*n,(OUT-y)*n),y*n);g.putImageData(im,0,0);return c})}
 finally{S.hold.clear();S.scene.remove(S.hold);r.setRenderTarget(old);r.autoClear=keep[0];sm.enabled=keep[1];sm.autoUpdate=keep[2];sm.needsUpdate=keep[3];r.setClearColor(keep[4],keep[5]);r.info.autoReset=keep[6];o.traverse(m=>{if(m.isMesh)m.geometry.dispose()})}}
function paint(el,p){const g=el.getContext('2d');g.imageSmoothingQuality='high';g.clearRect(0,0,el.width,el.height);g.drawImage(p.im,p.x,p.y,p.s,p.s,0,0,el.width,el.height);el.classList.add('ready')}
/** A fresh photo of one toy as a canvas of size x size: for a toy on no sheet, and for tools/mkcards.mjs, which makes the sheets. */
export async function photograph(key,size=OUT){let c=null;try{c=await shoot(key,size)}catch(e){console.warn('photo '+key,e.message);if(key[0]==='c'&&ART[key.slice(2)]){delete ART[key.slice(2)];try{c=await shoot(key,size)}catch{}}}   // a broken model falls back to its token
 return c}
const develop=key=>photograph(key).then(c=>c&&done(key,{im:c,x:0,y:0,s:OUT}));
// One photo a frame when somebody is waiting for it; the rest only in the menu, never while a match loads. In a fight they come slowly: a card every 2nd frame, a gun every 10th.
function pump(){if(!queue.length){running=false;return}requestAnimationFrame(pump);if(!G.renderer)return;const urgent=wait.has(queue[0]),calm=G.phase==='menu'||G.paused,gun=queue[0][0]==='w';
 if(calm?!urgent&&++skip%3:!urgent||G.phase!=='loading'&&++skip%(gun?10:2))return;const key=queue.shift();if(!pics.has(key))develop(key)}
function want(key,now){const i=queue.indexOf(key);if(now){if(i>=0){if(wait.get(key)?.length>1)return;queue.splice(i,1)}let n=0;while(n<queue.length&&wait.has(queue[n])&&(key[0]==='w'||queue[n][0]==='c'))n++;queue.splice(n,0,key)}else if(i<0)queue.push(key);if(!running){running=true;requestAnimationFrame(pump)}}
function image(key,px){const el=document.createElement('canvas');el.width=el.height=Math.min(px||OUT,SMALL?512:768);el.className='toypic';const c=pics.get(key);if(c)paint(el,c);else{(wait.get(key)||wait.set(key,[]).get(key)).push(el);find(key)}if(px>LARGE)enlarge(key,el);return el}
export const cardImage=(id,px)=>image('c:'+id,px),weaponImage=(id,px)=>image('w:'+id,px);
/** Open all sheets ahead of time, one after another. Only what is missing there is photographed, a little at a time while the player is in the menu. */
export async function warmPictures(ids=[]){const j=await list();for(let n=0;n<(j?.sheets.length||0);n++)await open(n);if(!j&&!ids.length){await loadArt();ids=Object.keys(ART)}
 const miss=[...ids.map(i=>'c:'+i),...Object.keys(WEAPONS).map(i=>'w:'+i)].filter(k=>!pics.has(k));if(!miss.length)return;
 if(j)console.info('card pictures: not on the sheets yet, so photographed now (node tools/mkcards.mjs): '+miss.map(k=>k.slice(2)).join(', '));if(miss[0][0]==='c')await loadArt();for(const k of miss)want(k)}
// ---- stand-in: a thick enamel medal with the card's symbol, for a card whose own picture is missing
const icons={};export const setIcon=(id,icon)=>{icons[id]=icon};
const shape=(d)=>{const s=new THREE.Shape();d(s);return s};
const SYM={star:()=>star(.42,.2),
 heart:()=>shape(s=>{s.moveTo(0,-.4);s.bezierCurveTo(-.7,.05,-.42,.5,0,.2);s.bezierCurveTo(.42,.5,.7,.05,0,-.4)}),
 bolt:()=>shape(s=>{[[.1,.45],[-.27,-.06],[-.04,-.06],[-.12,-.45],[.27,.1],[.04,.1],[.22,.45]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p))}),
 shield:()=>shape(s=>{s.moveTo(-.34,.32);s.quadraticCurveTo(0,.46,.34,.32);s.quadraticCurveTo(.38,-.18,0,-.42);s.quadraticCurveTo(-.38,-.18,-.34,.32)}),
 drop:()=>shape(s=>{s.moveTo(0,.45);s.bezierCurveTo(.12,.15,.32,.02,.3,-.14);s.absarc(0,-.14,.3,0,-Math.PI,true);s.bezierCurveTo(-.32,.02,-.12,.15,0,.45)}),
 jump:()=>shape(s=>{[[0,.42],[-.36,.06],[-.15,.06],[-.15,-.38],[.15,-.38],[.15,.06],[.36,.06]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p))}),
 speed:()=>shape(s=>{[[-.36,.32],[-.06,.32],[.36,0],[-.06,-.32],[-.36,-.32],[-.02,0]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p))}),
 crown:()=>shape(s=>{[[-.36,-.26],[-.4,.24],[-.18,.02],[0,.36],[.18,.02],[.4,.24],[.36,-.26]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p))}),
 boom:()=>star(.44,.26,9),target:()=>shape(s=>{s.absarc(0,0,.36,0,7);const h=new THREE.Path();h.absarc(0,0,.2,0,7);s.holes.push(h)})};
function token(id){const s=(SYM[icons[id]]||SYM.star)();return group(
 mesh(lathe([[0,-.1],[.72,-.1],[.8,-.05],[.82,.02],[.78,.09],[.7,.1],[.66,.05],[0,.04]],56),plastic(C.gold),0,0,0,Math.PI/2),mesh(cyl(.66,.66,.03,48),mat(C.navy,{rough:.3,clear:.8}),0,0,.05,Math.PI/2),
 mesh(torus(.66,.022,56),metal(C.gold),0,0,.08),mesh(extrude(s,.09,.035,4),plastic(C.cream),0,0,.13),icons[id]==='target'&&mesh(ball(.1),plastic(C.red),0,0,.16),
 ...Array.from({length:10},(_,i)=>mesh(ball(.034,12),metal(C.cream),Math.cos(i*.628)*.745,Math.sin(i*.628)*.745,.085)))}
