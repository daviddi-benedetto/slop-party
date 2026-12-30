// The look: renderer, sun and shadows, the sky with its baked clouds (fx/sky.js), environment light, haze, and the picture finish (AO, bloom, film grade, AA).
// Shadows: the arena is drawn ONCE into a big sun map; only moving things are redrawn (second map that follows you). A blurred height map
// from above dims the sky light under roofs. All three ride on directional lights so every normal three.js material gets them for free.
import * as THREE from 'three';
import {EffectComposer,RenderPass,EffectPass,Effect,EffectAttribute,BlendFunction,BloomEffect,SMAAEffect,SMAAPreset,EdgeDetectionMode,FXAAEffect} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';
import {G} from './game/state.js';import {seatOf,withSeat} from './game/seats.js';import {bus,clamp,damp,DEG} from './util.js';import {Blur} from './fx/blur.js';import {Sky,SKY_GLSL,lookOf,dropSkies} from './fx/sky.js';import {GpuClock,probe} from './bench.js';

/* ---------- 1. Sun rig shader: switched on only in scenes with exactly three shadow lights (ours); menus and card pictures keep stock lighting ---------- */
const RIG='defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3',SC=THREE.ShaderChunk;
const SUN_GLSL=`
#if ${RIG}
 float sunNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 vec2 sunDisk(float i,float n,float a){float t=i*2.3999632+a;return sqrt((i+.5)/n)*vec2(cos(t),sin(t));}
 // Soft shadow that is crisp where the caster touches the ground and widens with distance. maxR: widest blur (uv), pen: blur per depth (uv).
 float sunSoft(sampler2D m,vec3 c,float maxR,float pen,float texel,float bias){
  if(c.x<=.001||c.y<=.001||c.x>=.999||c.y>=.999||c.z>=1.)return 1.;
  vec3 dx=dFdx(c),dy=dFdy(c);float det=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(det)>1e-18?vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det:vec2(0.);g=clamp(g,-3.,3.);
  float z=c.z-bias,a=sunNoise(gl_FragCoord.xy)*6.2831853;
  if(maxR<=0.){float s=0.;for(int i=0;i<4;i++){vec2 o=sunDisk(float(i),4.,a)*texel*1.6;s+=step(z+dot(o,g),unpackRGBAToDepth(texture2D(m,c.xy+o)));}return s*.25;}
  float n=0.,sum=0.;
  for(int i=0;i<6;i++){vec2 o=sunDisk(float(i),6.,a)*maxR;float d=unpackRGBAToDepth(texture2D(m,c.xy+o));if(d<z+dot(o,g)){n+=1.;sum+=d;}}
  if(n<.5)return 1.;if(n>5.5)return 0.;
  float r=clamp((z-sum/n)*pen,texel*1.5,maxR),s=0.;
  for(int i=0;i<12;i++){vec2 o=sunDisk(float(i),12.,a)*r;s+=step(z+dot(o,g),unpackRGBAToDepth(texture2D(m,c.xy+o)));}
  return s/12.;}
 // 0 = roofed over, 1 = open sky. The map holds blurred height and height squared; z is the height of this point in metres.
 float skyOpen(){vec3 c=vDirectionalShadowCoord[2].xyz;vec2 e=smoothstep(vec2(.5),vec2(.46),abs(c.xy-.5));vec2 m=texture2D(directionalShadowMap[2],c.xy).rg;
  float d=m.x-c.z-.35;if(d<=0.)return 1.;float v=max(m.y-m.x*m.x,.02);return mix(1.,v/(v+d*d),e.x*e.y);}
#endif
`;
if(!SC.slopRig){SC.slopRig='1';SC.shadowmap_pars_fragment+=SUN_GLSL;
 const from='#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',at=SC.lights_fragment_begin.indexOf(from),end=SC.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
 if(at<0||end<0)console.error('engine: three.js light code changed, sun rig is off');else{const stock=SC.lights_fragment_begin.slice(at,end);
  SC.lights_fragment_begin=SC.lights_fragment_begin.slice(0,at)+`#if ${RIG} && defined( RE_Direct )
 DirectionalLight directionalLight=directionalLights[0];getDirectionalLightInfo(directionalLight,directLight);
 if(receiveShadow&&dot(geometryNormal,directLight.direction)>-.2){
  float sh=sunSoft(directionalShadowMap[0],vDirectionalShadowCoord[0].xyz,directionalLightShadows[0].shadowRadius,directionalLightShadows[0].shadowIntensity,1./directionalLightShadows[0].shadowMapSize.x,directionalLightShadows[0].shadowBias);
  if(sh>0.)sh*=sunSoft(directionalShadowMap[1],vDirectionalShadowCoord[1].xyz,directionalLightShadows[1].shadowRadius,directionalLightShadows[1].shadowIntensity,1./directionalLightShadows[1].shadowMapSize.x,directionalLightShadows[1].shadowBias);
  directLight.color*=sh;}
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
 #pragma unroll_loop_start
 for ( int i = 3; i < NUM_DIR_LIGHTS; i ++ ) {
  getDirectionalLightInfo(directionalLights[ i ],directLight);RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
 }
 #pragma unroll_loop_end
#else
${stock}
#endif
`+SC.lights_fragment_begin.slice(end);
  SC.lights_fragment_maps+=`
#if ${RIG} && defined( RE_IndirectDiffuse )
 float openSky=skyOpen(),roof=mix(.62,1.,openSky);irradiance*=roof;iblIrradiance*=roof;
 #if defined( RE_IndirectSpecular )
  radiance*=mix(.42,1.,openSky);clearcoatRadiance*=mix(.42,1.,openSky);
 #endif
#endif
`}}

/* ---------- 2. Sky: lives in fx/sky.js (colours of each arena, real clouds baked once, the dome) ---------- */

/* ---------- 3. Picture finish ---------- */
/** Haze: reads depth, mixes toward the sky colour in that direction, thinner high up. Runs first, before bloom. */
class HazeEffect extends Effect{constructor(sky){const v=()=>new THREE.Uniform(new THREE.Vector3());
 super('Haze',SKY_GLSL+`uniform vec3 uCam,uF,uR,uU,uFog;uniform vec2 uFogR;
  void mainImage(const in vec4 i,const in vec2 uv,const in float depth,out vec4 o){if(depth>=.9999999){o=i;return;}
   vec3 ray=uF+(uv.x*2.-1.)*uR+(uv.y*2.-1.)*uU;float z=-getViewZ(depth);vec3 w=ray*z;float dist=length(w),y=uCam.y+w.y;vec3 d=w/max(dist,.001);
   float x=max(dist-uFogR.x,0.)/max(uFogR.y-uFogR.x,1.);float f=1.-exp(-x*x*2.1-x*.2);f*=mix(1.,.55,smoothstep(8.,90.,y));f=max(f,.085*(1.-exp(-max(dist-6.,0.)/45.)));
   vec3 c=mix(uFog,skyColor(normalize(vec3(d.x,clamp(d.y,0.,.12),d.z))),.6);o=vec4(mix(i.rgb,c,min(f,.97)),i.a);}`,
  {blendFunction:BlendFunction.SRC,attributes:EffectAttribute.DEPTH,uniforms:new Map([...['uTop','uHor','uGround','uSunCol','uSunDir'].map(k=>[k,sky.u[k]]),['uCam',v()],['uF',v()],['uR',v()],['uU',v()],['uFog',new THREE.Uniform(new THREE.Color())],['uFogR',new THREE.Uniform(new THREE.Vector2(40,200))]])})}
 aim(c){const U=this.uniforms,e=c.matrixWorld.elements,t=Math.tan(c.fov*DEG/2)/c.zoom;U.get('uCam').value.setFromMatrixPosition(c.matrixWorld);U.get('uF').value.set(-e[8],-e[9],-e[10]);U.get('uR').value.set(e[0],e[1],e[2]).multiplyScalar(t*c.aspect);U.get('uU').value.set(e[4],e[5],e[6]).multiplyScalar(t)}}
/** Film curve and grade. Colours stay saturated (toys), whites roll off softly, shadows lift toward cool blue, lights lean warm. Output is gamma 2 for AA. */
class FilmEffect extends Effect{constructor(){super('Film',`uniform float uExp,uGrey,uPop;
  vec3 curve(vec3 x){const float P=1.,a=1.04,m=.2,l=.36,c=1.18;float l0=(P-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a*P/(P-S1);
   vec3 w0=1.-smoothstep(0.,m,x),w2=step(m+l0,x),w1=1.-w0-w2;return m*pow(x/m,vec3(c))*w0+(m+a*(x-m))*w1+(P-(P-S1)*exp(-C2*(x-S0)/P))*w2;}
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=max(i.rgb,0.)*uExp*(1.+uPop*.22);if(!(c.r<1e5&&c.g<1e5&&c.b<1e5))c=vec3(0.);
   float pk=max(c.r,max(c.g,c.b));c=mix(c,vec3(pk),smoothstep(2.2,14.,pk)*.5);c=curve(c);                 // very bright things burn toward white
   float l=dot(c,vec3(.2126,.7152,.0722));c+=vec3(.0065,.0085,.019)*pow(1.-l,5.);                       // lifted cool shadows
   c*=mix(vec3(1.),vec3(1.025,1.,.955),smoothstep(.12,.8,l));
   float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,(1.+.16*(1.-sat)+uPop*.15)*(1.-uGrey));   // lift dull colours more than loud ones
   o=vec4(sqrt(clamp(c,0.,1.)),i.a);}`,{blendFunction:BlendFunction.SRC,uniforms:new Map([['uExp',new THREE.Uniform(1.16)],['uGrey',new THREE.Uniform(0)],['uPop',new THREE.Uniform(0)]])})}}
/** Last pass: dash blur, sharpening, vignette, hurt edge, dither. */
class LensEffect extends Effect{constructor(){super('Lens',`uniform float uBlur,uSharp,uHurt,uLow,uVig;
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=i.rgb;vec2 q=uv-.5;float n=ign(gl_FragCoord.xy),e=dot(q,q);
   if(uSharp>0.){vec3 a=texture2D(inputBuffer,uv+vec2(texelSize.x,0.)).rgb,b=texture2D(inputBuffer,uv-vec2(texelSize.x,0.)).rgb,d=texture2D(inputBuffer,uv+vec2(0.,texelSize.y)).rgb,f=texture2D(inputBuffer,uv-vec2(0.,texelSize.y)).rgb;
    c=clamp(c+(c-(a+b+d+f)*.25)*uSharp,min(c,min(min(a,b),min(d,f))),max(c,max(max(a,b),max(d,f))));}
   if(uBlur>.004){float k=uBlur*smoothstep(.015,.3,e);vec3 s=c;for(int j=1;j<8;j++)s+=texture2D(inputBuffer,uv-q*k*.14*(float(j)-n)/7.).rgb;c=s/8.;}
   c*=c;vec2 v=q*vec2(1.,.92);float g=smoothstep(.16,.62,dot(v,v)*1.15);c*=1.-uVig*g;
   float h=max(uHurt,uLow)*smoothstep(.1,.5,e);c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.25,.22,.16)+vec3(.09,.004,.0),clamp(h,0.,.85));
   c+=(n-.5)/255.*(2.*sqrt(c)+.03);o=vec4(max(c,0.),1.);}`,{blendFunction:BlendFunction.SRC,attributes:EffectAttribute.CONVOLUTION,
  uniforms:new Map([['uBlur',new THREE.Uniform(0)],['uSharp',new THREE.Uniform(.35)],['uHurt',new THREE.Uniform(0)],['uLow',new THREE.Uniform(0)],['uVig',new THREE.Uniform(.3)]])})}}

/* ---------- 4. Quality tiers ---------- */
const TIERS={low:{dpr:1,sun:2048,live:1024,every:2,soft:0,ao:null,smaa:null,sharp:.25},
 medium:{dpr:1.25,sun:3072,live:1024,every:2,soft:1,ao:{q:'Performance',half:true},smaa:SMAAPreset.LOW,sharp:.3},
 high:{dpr:1.5,sun:4096,live:2048,every:1,soft:1,ao:{q:'Medium',half:true},smaa:SMAAPreset.MEDIUM,sharp:.35},
 ultra:{dpr:2,sun:4096,live:2048,every:1,soft:1,ao:{q:'Medium',half:false},smaa:SMAAPreset.ULTRA,sharp:.3}},ORDER=['low','medium','high','ultra'];
const LIVE=26;                       // metres either side covered by the moving-things shadow map
const _v2=new THREE.Vector2(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),c0=new THREE.Vector3();

/** A hidden toy skips its place-in-the-world sums; the first one after it shows again is always done. */
function lazyMatrix(force){if(!this.visible){this._stale=true;return}THREE.Object3D.prototype.updateMatrixWorld.call(this,force||this._stale);this._stale=false}

export class Engine{
 constructor(canvas){
  const r=this.renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,alpha:false});this.canvas=canvas;
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;      // only for scenes others draw straight to the screen (menu stage, card pictures)
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const S=this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(75,1,.03,900);this.camera.rotation.order='YXZ';S.add(this.camera);
  this.sunDir=new THREE.Vector3(.5,.6,.6).normalize();
  const light=(name)=>{const l=new THREE.DirectionalLight(0xffffff,0);l.name=name;l.castShadow=true;l.shadow.autoUpdate=false;l.shadow.needsUpdate=false;S.add(l,l.target);return l};
  this.sun=light('sun');this.sunLive=light('sunLive');this.skyLight=light('skyHeight');     // order matters: the shader uses them by number
  this.hemi=new THREE.HemisphereLight(0xbfe0ff,0x9c9468,.4);S.add(this.hemi);
  this.sky=new Sky(S);this.pmrem=new THREE.PMREMGenerator(r);
  this._heightRig();
  const C=this.composer=new EffectComposer(r,{frameBufferType:THREE.HalfFloatType,multisampling:0});
  this.renderPass=new RenderPass(S,this.camera);C.addPass(this.renderPass);
  this.ao=new N8AOPostPass(S,this.camera,4,4);this.ao.autoDetectTransparency=false;Object.assign(this.ao.configuration,{aoRadius:1.5,distanceFalloff:.7,intensity:3.2,color:new THREE.Color(0x1d1626),gammaCorrection:false});C.addPass(this.ao);
  this.haze=new HazeEffect(this.sky);this.film=new FilmEffect();this.lens=new LensEffect();
  this.bloom=new BloomEffect({blendFunction:BlendFunction.ADD,mipmapBlur:true,intensity:.75,radius:.72,levels:6});
  this.bloom.luminanceMaterial.fragmentShader=`uniform sampler2D inputBuffer;varying vec2 vUv;void main(){vec3 c=texture2D(inputBuffer,vUv).rgb;float m=max(c.r,max(c.g,c.b));if(!(m<1e5)){c=vec3(0.);m=0.;}gl_FragColor=vec4(c*min(1.,9./max(m,.001))*smoothstep(1.55,2.6,m),1.);}`;   // strongest channel, not brightness: a pure blue glow counts too, sunlit white does not
  this.mainPass=new EffectPass(this.camera,this.haze,this.bloom,this.film);C.addPass(this.mainPass);
  this.blur=new Blur();this.hazePass=new EffectPass(this.camera,this.haze);this.gradePass=new EffectPass(this.camera,this.bloom,this.film);C.addPass(this.hazePass);C.addPass(this.gradePass);this._studio();   // depth of field sits between haze and glow, so blurred lights glow as discs
  this.mid=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});   // the depth texture hangs on the first buffer, so the pass that reads it must write elsewhere
  this.aaPasses={};this.lensPass=new EffectPass(this.camera,this.lens);C.addPass(this.lensPass);
  r.autoClear=true;                    // the composer turns this off; the menu stage needs it
  G.renderer=r;G.scene=S;G.engine=this;
  this.scale=1;this.autoScale=!navigator.webdriver;this.fps=60;this._drop=0;this._n=0;this._t=performance.now();this._p={late:0,load:0,calm:0,hold:2,age:0,up:false,cap:2,capT:0,rest:60,wait:15,from:null};this.gpu=new GpuClock(r.getContext());this._statics=[];
    this.setSky({});this.setQuality(G.settings?.quality||'high');
  const of=(n,f)=>bus.on(n,e=>{const s=seatOf(n==='hit'?e.v:e.a);if(s)f(s.fb,e)});
  of('hit',(b,e)=>{b.hurt=Math.min(1,b.hurt+.25+(e.dmg||0)/70)});
  of('dash',b=>{b.dash=1});of('pad',b=>{b.dash=Math.max(b.dash,.6)});of('slam',b=>{b.dash=Math.max(b.dash,.7)});
  of('ko',(b,e)=>{if(e.v!==e.a)b.pop=1});of('spawn',b=>{b.hurt=0});
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',()=>{dropSkies();this.gpu=new GpuClock(r.getContext());this._size='';if(this.level)this.setLevel(this.level);else this.setSky({})});
 }
 /** Sky, sun, haze and reflections from a map's sky block. */
 setSky(s={},id){s=lookOf(id,s);this.skyDef=s;const az=(s.sun?.az??40)*DEG,el=Math.max(4,s.sun?.el??40)*DEG;this.sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize();
  this.sun.color.set(s.sun?.color??0xffe6c4);this.sun.intensity=(s.sun?.intensity??3)*1.3;this.sunLive.color.set(0);this.skyLight.color.set(0);
  const amb=typeof s.ambient==='number'&&s.ambient<=8?s.ambient:1;this.hemi.color.set(s.top??0x88bbee).lerp(new THREE.Color(0xffffff),.35);this.hemi.groundColor.set(s.ground??0x9c9468);this.hemi.intensity=.3*amb;
  this.film.uniforms.get('uExp').value=1.16*(s.exposure??1)*(1+.38*clamp((28-el/DEG)/18,0,1));   // low sun: open the lens so toys stay readable in the shade
  const f=this.haze.uniforms;f.get('uFog').value.set(s.fog?.color??s.horizon??0xcfe6f5);f.get('uFogR').value.set(s.fog?.near??45,s.fog?.far??220);
  this.envK=.5*(amb*.5+.5);this.skyBusy=(s.clouds??.5)>0;this.sky.set(s,this.sunDir,()=>{this.skyBusy=false;this._env()});this._env()}
 /** What shiny things reflect: the sky as it is now. Drawn again when the clouds are ready. */
 _env(){const old=this.env;this.env=this.pmrem.fromScene(this.sky.envScene,.025,1,900);this.scene.environment=this.env.texture;this.scene.environmentIntensity=this.envK;old?.dispose()}
 /** Called once per map, after Level.finish(): takes the map's sky and bakes the shadows of everything that never moves. */
 setLevel(L){if(!L)return;const old=this.level;if(old&&old!==L&&old.root?.parent===this.scene)this.scene.remove(old.root);this.level=L;if(L.root&&!L.root.parent)this.scene.add(L.root);
  this.setSky(L.sky||{},L.map?.id);
  // the part people play in: spawns and pick-ups plus a margin, not the hills behind it
  const b=this.area=new THREE.Box3();for(const p of[...L.spawns||[],...L.pads||[],...L.shrines||[],...L.healths||[]])b.expandByPoint(X.set(p.x,p.y,p.z));if(b.isEmpty())b.set(X.set(-22,0,-22),Y.set(22,6,22));
  b.min.x-=8;b.min.z-=8;b.max.x+=8;b.max.z+=8;b.min.y-=1.5;b.max.y=Math.max(b.max.y+7,12);
  this._statics.length=0;const base=L.root?.children[0];base?.traverse(m=>{if(m.isMesh&&m.castShadow)this._statics.push(m)});for(const m of L.dynamic?.children||[])if(m.isInstancedMesh&&m.castShadow)this._statics.push(m);
  this._bakeSun();this._bakeHeight();this.blur.setLevel(L,G.nav,this.area);
  this._fx=null;L.root.traverse(o=>{if(o.isLight)o.layers.enable(1)})}                                    // the map's own lamps in both passes from the first picture on, or every effect would need a second set of shaders
 /** The menu's toy studio draws itself (ui/stage.js) into its own picture, then grades it. Slip in between the two: give that picture a depth map and blur its background. */
 _studio(){const r=this.renderer,draw=r.render;r.render=(s,c)=>{const t=G.phase==='menu'&&c.isPerspectiveCamera&&G.settings?.dof!==false?r.getRenderTarget():null,on=t&&t.samples>0&&t.texture.generateMipmaps&&t.width===r.domElement.width&&t.height===r.domElement.height;   // only the stage itself, not the card and gun photos
  
   if(on&&!t.depthTexture){t.dispose();t.depthTexture=new THREE.DepthTexture(t.width,t.height,THREE.UnsignedIntType);r.setRenderTarget(t)}
   draw.call(r,s,c);if(on){try{this.blur.stage(r,t,c,this.tier)}catch(e){if(!this._bad){this._bad=1;console.error('menu blur',e)}}r.setRenderTarget(t)}}}
 _aim(l,center,half,depth){const s=l.shadow,c=s.camera;l.target.position.copy(center);l.position.copy(center).addScaledVector(this.sunDir,depth*.6);l.updateMatrixWorld();l.target.updateMatrixWorld();c.left=c.bottom=-half;c.right=c.top=half;c.near=.5;c.far=depth;c.updateProjectionMatrix();
  const W=half*2,D=depth-.5,soft=TIERS[this.tier||'high'].soft;s.radius=soft?(l===this.sun?.34:.2)/W:0;s.intensity=.05*D/W;s.bias=.02/D;s.normalBias=.035}      // for our shader: radius = widest blur, intensity = blur per depth
 /** Draw the arena's shadow map once. Afterwards its meshes stop casting, so per-frame shadow work is toys only. */
 _bakeSun(){const L=this.level,b=this.area;if(!L)return;const c=b.getCenter(new THREE.Vector3());X.set(0,1,0).cross(this.sunDir).normalize();Y.copy(this.sunDir).cross(X);let hx=0,hy=0;
  for(let i=0;i<8;i++){Z.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).sub(c);hx=Math.max(hx,Math.abs(Z.dot(X)));hy=Math.max(hy,Math.abs(Z.dot(Y)))}
  const sun=this.sun;if(sun.shadow.mapSize.x!==this.q.sun){sun.shadow.mapSize.set(this.q.sun,this.q.sun);sun.shadow.map?.dispose();sun.shadow.map=null}
  this._aim(sun,c,Math.max(hx,hy)+.5,220);
  const hid=[],hide=o=>{if(o.visible){o.visible=false;hid.push(o)}};for(const o of this.scene.children)if(o!==L.root&&!o.isLight)hide(o);for(const o of L.dynamic?.children||[])if(!this._statics.includes(o)&&!o.isLight)hide(o);
  for(const m of this._statics)m.castShadow=true;sun.shadow.needsUpdate=true;
  const r=this.renderer,rt=this._tiny||=new THREE.WebGLRenderTarget(4,4),ac=r.autoClear;this._topCam.updateMatrixWorld();r.setRenderTarget(rt);this.scene.overrideMaterial=this._flat||=new THREE.MeshBasicMaterial({fog:false,toneMapped:false});r.render(this.scene,this._topCam);this.scene.overrideMaterial=null;r.setRenderTarget(null);r.autoClear=ac;   // only the shadow map matters: one plain material instead of a set of throwaway shaders
 
  for(const o of hid)o.visible=true;for(const m of this._statics)m.castShadow=false}
 _heightRig(){const o={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false};
  this._hA=new THREE.WebGLRenderTarget(256,256,o);this._hB=new THREE.WebGLRenderTarget(256,256,{...o,depthBuffer:false});this._topCam=new THREE.OrthographicCamera(-1,1,1,-1,.1,200);this._topCam.rotation.set(-Math.PI/2,0,0);
  this._hMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float vY;void main(){vec4 w=vec4(position,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nw=modelMatrix*w;vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying float vY;void main(){gl_FragColor=vec4(vY,vY*vY,0.,1.);}'});
  this._bMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/32.);s+=texture2D(t,u+d*float(i))*k;w+=k;}gl_FragColor=s/w;}'});
  this._quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this._bMat);this._quad.frustumCulled=false;this._quadScene=new THREE.Scene().add(this._quad);
  const s=this.skyLight.shadow;s.map=this._hB;s.mapSize.set(256,256);s.updateMatrices=()=>{};s.needsUpdate=false}
 /** Height of the arena seen from above, blurred by about a metre: tells the shader how much sky each point can see. */
 _bakeHeight(){const b=this.area,L=this.level,c=b.getCenter(new THREE.Vector3()),h=Math.max(b.max.x-b.min.x,b.max.z-b.min.z)/2+3,k=this._topCam,r=this.renderer;k.left=k.bottom=-h;k.right=k.top=h;k.position.set(c.x,b.max.y+30,c.z);k.updateProjectionMatrix();k.updateMatrixWorld();
  const hid=[];for(const o of L.dynamic?.children||[])if(!this._statics.includes(o)&&o.visible){o.visible=false;hid.push(o)}
  const T=new THREE.Scene();T.overrideMaterial=this._hMat;const root=L.root,cc=r.getClearColor(new THREE.Color()),ca=r.getClearAlpha(),se=r.shadowMap.enabled;T.children=[root];T.matrixWorldAutoUpdate=true;r.shadowMap.enabled=false;   // borrowed, not re-parented
  r.setRenderTarget(this._hA);r.setClearColor(new THREE.Color(0,0,0),1);r.clear();r.render(T,k);r.shadowMap.enabled=se;for(const o of hid)o.visible=true;
  const step=.28/(h*2);for(let i=0;i<2;i++){this._bMat.uniforms.t.value=(i?this._hC||=this._hB.clone():this._hA).texture;this._bMat.uniforms.d.value.set(i?0:step,i?step:0);r.setRenderTarget(i?this._hB:(this._hC||=this._hB.clone()));r.render(this._quadScene,k)}
  r.setRenderTarget(null);r.setClearColor(cc,ca);T.children=[];
  const w=1/(h*2);this.skyLight.shadow.matrix.set(w,0,0,.5-c.x*w, 0,0,-w,.5+c.z*w, 0,1,0,0, 0,0,0,1)}
 /** 'low' | 'medium' | 'high' | 'ultra' */
 setQuality(q){if(!TIERS[q])q='high';if(q!==this.wanted){this.wanted=q;this._drop=0;this.scale=1}this._apply();this.resize()}
 _apply(){const t=ORDER[Math.max(0,ORDER.indexOf(this.wanted)-this._drop)];if(t===this.tier)return;this.tier=t;const q=this.q=TIERS[t],C=this.composer;
  this.ao.enabled=!!q.ao;if(q.ao){this.ao.configuration.halfRes=q.ao.half;this.ao.configuration.depthAwareUpsampling=true;this.ao.setQualityMode(q.ao.q)}
  const key=q.smaa??'fxaa';if(!this.aaPasses[key]){let e;if(q.smaa===null)e=new FXAAEffect();else{e=new SMAAEffect({preset:q.smaa,edgeDetectionMode:EdgeDetectionMode.COLOR});e.edgeDetectionMaterial.edgeDetectionThreshold=.06}this.aaPasses[key]=new EffectPass(this.camera,e);C.addPass(this.aaPasses[key],C.passes.length-1)}
  this.aa=this.aaPasses[key];
  this.lens.uniforms.get('uSharp').value=q.sharp;this.bloom.resolution.scale=t==='low'?.35:.5;
  const s=this.sunLive.shadow;if(s.mapSize.x!==q.live){s.mapSize.set(q.live,q.live);s.map?.dispose();s.map=null}this._bakeSun();this.renderer.autoClear=true}
 resize(){const c=this.canvas,w=Math.max(2,c.clientWidth||innerWidth),h=Math.max(2,c.clientHeight||innerHeight),user=clamp(+(G.settings?.resScale??G.settings?.resolution??G.settings?.renderScale??1)||1,.4,1.5),pr=Math.min(devicePixelRatio||1,this.q.dpr)*this.scale*user;
  const r=this.renderer,V=G.seats[0].view,size=w+'x'+h+'@'+pr.toFixed(4)+this.tier+V.w+V.h;if(size===this._size)return;this._size=size;if(r.getSize(_v2).x!==w||_v2.y!==h){r.setPixelRatio(1);r.setSize(w,h,false)}r.setPixelRatio(pr);r.getDrawingBufferSize(_v2);{const C=this.composer,x=Math.max(2,Math.floor(_v2.x*V.w)),y=Math.max(2,Math.floor(_v2.y*V.h));for(const t of[C.inputBuffer,C.outputBuffer,this.mid])t.setSize(x,y);for(const q of C.passes)q.setSize(x,y)}   /* all pictures are as big as one person's view */ r.autoClear=true;this.camera.aspect=w*V.w/(h*V.h);this.camera.updateProjectionMatrix()}
 /** Compile the materials of things that are hidden or not in the scene yet (weapons, effects), so their first appearance does not stutter.
  *  Same target and tone mapping as the real picture, or three.js would build a different shader and compile again later. */
 prewarm(list){const r=this.renderer,tm=r.toneMapping,rt=r.getRenderTarget();r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(this.composer.inputBuffer);
  for(const o of list||[])try{r.compile(o,this.camera,this.scene)}catch(e){console.warn('prewarm',e.message)}r.setRenderTarget(rt);r.toneMapping=tm}
 /** Every kind of thing that can throw a shadow, as one empty triangle each (still, bending or repeated; with or without a texture; one- or two-sided): the shadow shaders of whatever turns up later are then ready. */
 _casters(){if(this._cast)return this._cast;const g=new THREE.BufferGeometry(),f=(n,k,A=Float32Array)=>g.setAttribute(n,new THREE.BufferAttribute(new A(3*k),k));f('position',3);f('normal',3);f('uv',2);f('skinIndex',4,Uint16Array);f('skinWeight',4);const map=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);map.needsUpdate=true;
  const G0=this._cast=new THREE.Group(),bone=new THREE.Bone(),sk=new THREE.Skeleton([bone]);G0.add(bone);for(const t of[null,map])for(const side of[THREE.FrontSide,THREE.BackSide,THREE.DoubleSide]){const m=new THREE.MeshBasicMaterial({map:t,side,fog:false,colorWrite:false});
   const skin=new THREE.SkinnedMesh(g,m),many=new THREE.InstancedMesh(g,m,1),tint=new THREE.InstancedMesh(g,m,1);skin.bind(sk,new THREE.Matrix4());tint.setColorAt(0,new THREE.Color());for(const o of[new THREE.Mesh(g,m),skin,many,tint]){o.castShadow=true;G0.add(o)}}return G0}
 /** Behind the loading picture: draw everything once into a tiny picture, also what is hidden or behind the camera, so every shape, texture and shadow shader is on the card before it first appears. */
 upload(more=[]){const extra=[...more,this._casters()],r=this.renderer,S=this.scene,cam=this.camera,rt=this._thumb||=new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType}),hid=[],cull=[],dark=[],tm=r.toneMapping,ac=r.autoClear,mask=cam.layers.mask;for(const o of extra)S.add(o);
  S.traverse(o=>{if(!o.isLight)return;let on=true;for(let k=o;k;k=k.parent)on&&=k.visible;if(!on)dark.push([o,o.visible])});                  // hidden lamps stay off: another number of lamps would mean other shaders
  S.traverse(o=>{if(!o.visible&&!o.isLight){o.visible=true;hid.push(o)}if(o.isMesh&&o.frustumCulled){o.frustumCulled=false;cull.push(o)}});for(const d of dark)d[0].visible=false;
  try{cam.layers.mask=3;r.toneMapping=THREE.NoToneMapping;r.autoClear=true;this.sunLive.shadow.needsUpdate=true;r.setRenderTarget(rt);r.render(S,cam)}catch(e){console.warn('upload',e.message)}
  finally{for(const o of hid)o.visible=false;for(const o of cull)o.frustumCulled=true;for(const d of dark)d[0].visible=d[1];cam.layers.mask=mask;r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null);for(const o of extra)S.remove(o)}}
 /** Holds the frame rate by changing the sharpness a little at a time, within half a second. Where the browser tells how long the graphics card works, it acts before a picture is late and leaves
  *  the sharpness alone when the processor is to blame; elsewhere it counts late pictures. It goes up again only if the bigger picture is sure to fit, and remembers sizes that did not: no see-saw. */
 _pace(){const t=performance.now(),ms=t-this._t,P=this._p,got=this.gpu.poll(probe.gpu);this._t=t;if(document.hidden||ms>1500){P.late=P.calm=P.load=this._lag=0;P.hold=1;return}
  if(ms>250){if((this._lag=(this._lag||0)+1)<4)return}else this._lag=0;                                  // one long frame is a hiccup, four in a row is a slow machine
  this.fps=damp(this.fps,1000/Math.max(ms,1),1.5,ms/1000);if(!this.autoScale||G.phase!=='play'||G.paused)return;
  const want=G.clock?.budget||1000/60,s=Math.min(ms/1000,.5);if(got){const l=this.gpu.ms/want;P.load=P.load?damp(P.load,l,l>P.load?9:4,s):l}
  P.late=damp(P.late,ms>want*1.4?1:0,4,Math.min(s,want*.0015));P.hold-=s;P.age+=s;if(P.hold>0)return;
  const know=this.gpu.x&&P.load>0,busy=know?P.load>.9||(P.late>.25&&P.load>.72):P.late>.25;              // three late pictures in a third of a second
  if(busy){P.calm=0;if(P.up&&P.age<6){P.cap=this.scale;P.capT=t+P.rest*1000;P.rest=Math.min(P.rest*2,900)}P.up=false;
   const o=P.from;if(!know&&o&&++o.n>4&&P.late>o.late*.75){this.scale=o.scale;this._drop=o.drop;P.from=null;this._apply();this.resize();P.hold=P.wait=Math.min(P.wait*3,900);return}   // smaller pictures did not help: the processor or the screen is slow. Back to the nice picture
   if(!know&&!o)P.from={scale:this.scale,drop:this._drop,late:P.late,n:0};
   P.hold=this._lower(know?P.load:this.fps<22?1.8:1.02)?.35:8;if(know)P.load=0;P.late*=.5;P.age=0;return}
  P.calm+=s;if(P.calm>3)P.from=null;if(this.scale>=1||P.calm<(know?1.5:5))return;
  const up=Math.min(1,this.scale+.04);if((t<P.capT&&up>=P.cap-.001)||(know&&P.load*(up/this.scale)**2>.76))return;
  this.scale=up;this.resize();P.calm=know?1:3;P.hold=.35;P.up=true;P.age=0;if(know)P.load=0}
 /** load: share of the time budget in use (1 = just fits). Small steps; only a machine that is far too slow loses a whole tier. */
 _lower(load){if(this._drop<ORDER.indexOf(this.wanted)&&(load>1.7||this.scale<=.64)){this._drop++;if(load<=1.7)this.scale=.86;this._apply();this.resize();return true}
  if(this.scale>.6){this.scale=Math.max(.6,Math.round(this.scale*clamp(Math.sqrt(.8/load),load>1.3?.85:.92,.97)*100)/100);this.resize();return true}return false}
 /** Glows, smoke, tracers and shields leave no depth, so over a blurred sky they would melt with it: they get their own layer and are drawn after the blur. */
 _sortFx(){const L=this._fx||=[];L.length=0;for(const c of this.scene.children)if(!c.isCamera&&c!==this.sky.group)c.traverse(o=>{if(o.isLight){o.layers.enable(1);return}const m=o.material;if(o.isMesh&&m&&m.transparent&&!m.depthWrite&&!m.polygonOffset&&(m.isShaderMaterial||m.isMeshBasicMaterial)){o.layers.set(1);L.push(o)}})}
 /** One picture: every person's view, each drawn with this.camera (the lens), which borrows that person's eyes. */
 render(dt=1/60){const r=this.renderer,L=G.seats,n=L.length;this._pace();this._n++;this.gpu.begin(this._n);const pr=r.getPixelRatio();r.info.autoReset=false;r.info.reset();
  try{for(const s of L){const v=s.view,W=this.canvas.clientWidth||innerWidth,H=this.canvas.clientHeight||innerHeight;
    for(const t of L){t.camera.visible=t===s;const p=t.actor?.puppet;if(n>1&&p?.root)p.root.visible=t!==s||!!t.rig?.third}     // nobody sees their own body, everybody sees the others'
    r.setViewport(v.x*W,(1-v.y-v.h)*H,v.w*W,v.h*H);r.setScissorTest(n>1);if(n>1)r.setScissor(v.x*W,(1-v.y-v.h)*H,v.w*W,v.h*H);
    this._lens(s);withSeat(s,()=>this._view(dt,s,n))}}
  finally{r.setScissorTest(false);r.setViewport(0,0,this.canvas.clientWidth||innerWidth,this.canvas.clientHeight||innerHeight);for(const t of L)t.camera.visible=true;r.info.autoReset=true;this.gpu.end()}}
 _lens(s){const c=this.camera,e=s.camera;e.aspect=this.camera.aspect;c.position.copy(e.position);c.quaternion.copy(e.quaternion);if(c.fov!==e.fov||c.near!==e.near||c.far!==e.far){c.fov=e.fov;c.near=e.near;c.far=e.far;c.updateProjectionMatrix()}}
 _view(dt,seat,n){const r=this.renderer,cam=this.camera,S=this.scene,me=seat.actor,b=seat.fb;
  // feedback the picture itself gives
  const k=Math.min(dt,.05);b.hurt=Math.max(0,b.hurt-k*2.2);b.dash=Math.max(0,b.dash-k*4);b.pop=Math.max(0,b.pop-k*3.5);
  const hp=me&&me.alive&&G.phase==='play'?me.hp/(me.maxHp||100):1,low=G.mode==='practice'?0:clamp((.35-hp)/.35,0,1);b.low=damp(b.low||0,low,5,k);b.grey=damp(b.grey,me&&!me.alive&&G.phase==='play'?.45:low*.22,4,k);
  const l=this.lens.uniforms,f=this.film.uniforms;l.get('uBlur').value=b.dash*b.dash*(G.settings?.shake??1);l.get('uHurt').value=b.hurt*.55;l.get('uLow').value=b.low*(.32+.1*Math.sin(performance.now()*.006));f.get('uGrey').value=b.grey;f.get('uPop').value=b.pop*b.pop*.5;
  if(!cam.parent)S.add(cam);cam.updateMatrixWorld();this.sky.update(cam,k);this.haze.aim(cam);
  const gun=G.vm?.gun;if(gun!==seat._gun||this._n%90===0){seat._gun=gun;for(const c of seat.camera.children)c.traverse(o=>{if(o.castShadow&&o.isMesh)o.castShadow=false});       // your own gun is too close to the eye for the shadow map
   if(G.vm?.guns)for(const e of G.vm.guns.values())if(e.g&&!e.g._lazy){e.g._lazy=true;e.g.updateMatrixWorld=lazyMatrix}}                                              // the 27 guns you are not holding need no sums either
  if(n>1||this._n%this.q.every===0){       // moving-things shadow: a box ahead of the camera, snapped to whole texels so edges never crawl
   const e=cam.matrixWorld.elements;c0.set(-e[8],0,-e[10]).normalize().multiplyScalar(LIVE*.55);c0.x+=e[12];c0.y=e[13]-1;c0.z+=e[14];X.set(0,1,0).cross(this.sunDir).normalize();Y.copy(this.sunDir).cross(X);const tx=LIVE*2/this.q.live;
   const a=Math.round(c0.dot(X)/tx)*tx,b=Math.round(c0.dot(Y)/tx)*tx,d=c0.dot(this.sunDir);c0.copy(X).multiplyScalar(a).addScaledVector(Y,b).addScaledVector(this.sunDir,d);this._aim(this.sunLive,c0,LIVE,110);this.sunLive.shadow.needsUpdate=true}
  const tm=r.toneMapping,ac=r.autoClear;r.toneMapping=THREE.NoToneMapping;
  try{const A=this.composer.inputBuffer,B=this.composer.outputBuffer,M=this.mid;let src=A;const dof=this.blur.aim(cam,k,this.tier,A.height,A.width),late=dof&&!this.blur.w.all;if(late&&this._n%40===1||!this._fx)this._sortFx();cam.layers.mask=late?1:3;
   this.renderPass.render(r,A,B,k);if(this.ao.enabled){this.ao.render(r,A,B,k);src=B}
   if(dof){this.hazePass.render(r,src,M,k);this.blur.render(r,M,this.composer.depthTexture,B,this.tier);src=B;
    if(late&&this._fx.some(o=>o.visible)){this.blur.over(r,B,A);cam.layers.mask=2;S.matrixWorldAutoUpdate=false;r.autoClear=false;r.setRenderTarget(A);r.render(S,cam);r.autoClear=ac;src=A}
    this.gradePass.render(r,src,M,k)}
   else this.mainPass.render(r,src,M,k);src=M;if(this.aa){this.aa.render(r,M,B,k);src=B}this.lensPass.render(r,src,null,k)}finally{S.matrixWorldAutoUpdate=true;cam.layers.mask=3;r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null)}}
}
