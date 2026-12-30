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
  // a small lamp costs nothing where it does not reach or where the surface looks away from it (the flashes of guns and blasts wait at zero all the time)
  const p0=SC.lights_fragment_begin.indexOf('getPointLightInfo('),p1=SC.lights_fragment_begin.indexOf('RE_Direct(',p0);if(p0>0&&p1>0)SC.lights_fragment_begin=SC.lights_fragment_begin.slice(0,p1)+'if(directLight.visible&&dot(geometryNormal,directLight.direction)>0.)'+SC.lights_fragment_begin.slice(p1);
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
 super('Haze',SKY_GLSL+`uniform vec3 uCam,uF,uR,uU,uFog,uMistCol,uRoofR;uniform vec2 uFogR;uniform vec4 uMist;uniform sampler2D uRoof;
  void mainImage(const in vec4 i,const in vec2 uv,const in float depth,out vec4 o){if(depth>=.9999999){o=i;return;}
   vec3 ray=uF+(uv.x*2.-1.)*uR+(uv.y*2.-1.)*uU;float z=-getViewZ(depth);vec3 w=ray*z;float dist=length(w),y=uCam.y+w.y;vec3 d=w/max(dist,.001);
   float x=max(dist-uFogR.x,0.)/max(uFogR.y-uFogR.x,1.);float f=1.-exp(-x*x*2.1-x*.2);f*=mix(1.,.55,smoothstep(8.,90.,y));f=max(f,.085*(1.-exp(-max(dist-6.,0.)/45.)));
   vec3 c=mix(uFog,skyColor(normalize(vec3(d.x,clamp(d.y,0.,.12),d.z))),.6);vec3 b=i.rgb;
   if(uMist.x>0.){float a=max(uCam.y,-1.)/uMist.y,e=max(y,-1.)/uMist.y,k=e-a,n=dist*(abs(k)>.01?(exp(-a)-exp(-e))/k:exp(-a));                     // fog on the ground at night: thin above the knees, only under the open sky, drifting in banks
    vec3 p=uCam+w;float t=uMist.z,open=1.-smoothstep(.4,1.8,texture2D(uRoof,vec2(p.x*uRoofR.x+uRoofR.y,uRoofR.z-p.z*uRoofR.x)).r-y),q=.62+.38*sin(p.x*.23+t*.21+1.6*sin(p.z*.17-t*.13))*sin(p.z*.29-t*.16+1.3*sin(p.x*.13+t*.09));
    b=mix(b,uMistCol*(.8+.2*q),min(1.-exp(-n*.085*q),.62)*uMist.x*mix(.12,1.,open));}
   o=vec4(mix(b,c,min(f,.97)),i.a);}`,
  {blendFunction:BlendFunction.SRC,attributes:EffectAttribute.DEPTH,uniforms:new Map([...['uTop','uHor','uGround','uSunCol','uSunDir'].map(k=>[k,sky.u[k]]),['uCam',v()],['uF',v()],['uR',v()],['uU',v()],['uFog',new THREE.Uniform(new THREE.Color())],['uFogR',new THREE.Uniform(new THREE.Vector2(40,200))],['uMist',new THREE.Uniform(new THREE.Vector4(0,1,0,0))],['uMistCol',new THREE.Uniform(new THREE.Color())],['uRoof',new THREE.Uniform(null)],['uRoofR',new THREE.Uniform(new THREE.Vector3())]])})}
 aim(c){const U=this.uniforms,e=c.matrixWorld.elements,t=Math.tan(c.fov*DEG/2)/c.zoom;U.get('uCam').value.setFromMatrixPosition(c.matrixWorld);U.get('uF').value.set(-e[8],-e[9],-e[10]);U.get('uR').value.set(e[0],e[1],e[2]).multiplyScalar(t*c.aspect);U.get('uU').value.set(e[4],e[5],e[6]).multiplyScalar(t)}}
/** Film curve and grade. Colours stay saturated (toys), whites roll off softly, shadows lift toward cool blue, lights lean warm. Output is gamma 2 for AA. */
class FilmEffect extends Effect{constructor(){super('Film',`uniform float uExp,uGrey,uPop,uCool;uniform vec3 uTune;
  vec3 curve(vec3 x){const float P=1.,a=1.04,m=.2,l=.36,c=1.18;float l0=(P-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a*P/(P-S1);
   vec3 w0=1.-smoothstep(0.,m,x),w2=step(m+l0,x),w1=1.-w0-w2;return m*pow(x/m,vec3(c))*w0+(m+a*(x-m))*w1+(P-(P-S1)*exp(-C2*(x-S0)/P))*w2;}
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=max(i.rgb,0.)*uExp*uTune.x*(1.+uPop*.22);if(!(c.r<1e5&&c.g<1e5&&c.b<1e5))c=vec3(0.);
   float pk=max(c.r,max(c.g,c.b));c=mix(c,vec3(pk),smoothstep(2.2,14.,pk)*.5);c=curve(c);                 // very bright things burn toward white
   float l=dot(c,vec3(.2126,.7152,.0722));c+=vec3(.0065,.0085,.019)*pow(1.-l,5.);                       // lifted cool shadows
   c*=mix(vec3(1.),vec3(1.025,1.,.955),smoothstep(.12,.8,l))*mix(vec3(1.),vec3(.88,.985,1.13),uCool);   // uCool: the night, cooler the more you are hurt
   float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,(1.+.16*(1.-sat)+uPop*.15)*(1.-uGrey)*uTune.z);   // lift dull colours more than loud ones
   c=sqrt(clamp(c,0.,1.));if(uTune.y!=1.)c=clamp((c-.45)*uTune.y+.45,0.,1.);o=vec4(c,i.a);}`,{blendFunction:BlendFunction.SRC,uniforms:new Map([['uExp',new THREE.Uniform(1.16)],['uGrey',new THREE.Uniform(0)],['uPop',new THREE.Uniform(0)],['uCool',new THREE.Uniform(0)],['uTune',new THREE.Uniform(new THREE.Vector3(1,1,1))]])})}}
/** Last pass: dash blur, sharpening, vignette, hurt edge, dither. */
class LensEffect extends Effect{constructor(){super('Lens',`uniform float uBlur,uSharp,uHurt,uLow,uVig;
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=i.rgb;vec2 q=uv-.5;float n=ign(gl_FragCoord.xy),e=dot(q,q);
   if(uSharp>0.){vec3 a=texture2D(inputBuffer,uv+vec2(texelSize.x,0.)).rgb,b=texture2D(inputBuffer,uv-vec2(texelSize.x,0.)).rgb,d=texture2D(inputBuffer,uv+vec2(0.,texelSize.y)).rgb,f=texture2D(inputBuffer,uv-vec2(0.,texelSize.y)).rgb;
    c=clamp(c+(c-(a+b+d+f)*.25)*uSharp,min(c,min(min(a,b),min(d,f))),max(c,max(max(a,b),max(d,f))));}
   if(uBlur>.004){vec2 g=q*q;float k=uBlur*smoothstep(.0162,.11,dot(g,g));                                 // a rounded frame: nothing inside the middle 60 percent, full only in the corners
    if(k>.004){vec3 s=c;float w=1.;for(int j=1;j<16;j++){float t=(float(j)-n)/15.,a=1.-t*.85;s+=texture2D(inputBuffer,uv-q*k*.055*t).rgb*a;w+=a;}c=s/w;}}                          // 15 looks along at most 3 percent of the picture, fading out: a pull, never a second copy
   c*=c;vec2 v=q*vec2(1.,.92);float g=smoothstep(.16,.62,dot(v,v)*1.15);c*=1.-uVig*g;
   float h=max(uHurt,uLow)*smoothstep(.1,.5,e);c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.25,.22,.16)+vec3(.09,.004,.0),clamp(h,0.,.85));
   c+=(n-.5)/255.*(2.*sqrt(c)+.03);o=vec4(max(c,0.),1.);}`,{blendFunction:BlendFunction.SRC,attributes:EffectAttribute.CONVOLUTION,
  uniforms:new Map([['uBlur',new THREE.Uniform(0)],['uSharp',new THREE.Uniform(.35)],['uHurt',new THREE.Uniform(0)],['uLow',new THREE.Uniform(0)],['uVig',new THREE.Uniform(.3)]])})}}

/* ---------- 4. Graphics options ---------- */
/** The four quality steps, as single options. The settings menu (ui/settings.js, PRESETS) has the last word; these stand in when it is not there. */
export const STEPS={low:{shadows:'low',ao:'off',aa:'fxaa',bloom:.7,dof:false,resScale:.8},medium:{shadows:'medium',ao:'low',aa:'smaa',bloom:1,dof:true,resScale:.9},
 high:{shadows:'high',ao:'high',aa:'smaa',bloom:1,dof:true,resScale:1},ultra:{shadows:'ultra',ao:'high',aa:'smaaultra',bloom:1,dof:true,resScale:1}},ORDER=['low','medium','high','ultra'];
const SHADOWS={off:{sun:0,live:0,every:1,soft:0},low:{sun:2048,live:1024,every:2,soft:0},medium:{sun:3072,live:1024,every:2,soft:1},high:{sun:4096,live:2048,every:1,soft:1},ultra:{sun:6144,live:3072,every:1,soft:1}};   // sun: the arena, drawn once. live: moving things. every: how many pictures one live map serves
const CAP={low:1,medium:1.25,high:1.5,ultra:2},DOTS={low:2.1e6,medium:3.7e6,high:5e6,ultra:8.3e6};   // resolution 'native' has a limit, or a 4K TV would draw four times as much as the eye can see from the sofa. A chosen number of lines ignores it
/** Picture dots per page dot. On a 4K screen the finished picture has a limit, whatever Windows' scale says; on phones and laptops (small screen, tiny dots) the page dot has one. */
export const density=(w,h,d,base,screenDots=w*h*d*d)=>screenDots>7e6?Math.min(d,Math.sqrt(DOTS[base]/(w*h))):Math.min(d,CAP[base]);
/** What gets cheaper with more views. All views together have as many dots as one big one, so sharpness is nearly free to keep; what costs is everything done once per view. */
const SPLIT=n=>n<2?{ao:2,dof:1,rush:1,glow:6,sharp:1}:n<3?{ao:1,dof:1,rush:1,glow:6,sharp:1}:n<5?{ao:0,dof:0,rush:0,glow:5,sharp:1}:{ao:0,dof:0,rush:0,glow:4,sharp:.9};
const num=(v,d)=>Number.isFinite(+v)&&v!==null&&v!==''?+v:d,GAP=0x141a24,SPARE=0x6fa8d8;

/** Adaptive sharpness: decides from many pictures, never from one, jumps straight to the size that fits, then waits. It only acts when pictures really come late AND the graphics card is the reason.
 *  A bored card lowers its own clock and then looks busy, and a slow screen makes every picture look late: neither is a reason to blur the game. */
export class Pacer{
 constructor(){this.iv=new Float32Array(60);this.g=new Float32Array(31);this.sort=new Float32Array(60);this.scale=1;this.relief=0;this.changes=0;this.rest=20;this.forget();this.clear();this.hold=2}
 clear(){this.n=this.gn=0;this.calm=this.slow=0;this.test=null;this.up=null}
 /** Another map, window or quality: what was too much before may fit now. */
 forget(){this.fails=null;this.wall=2}
 /** It was too much at this scale and this load (share of the time one picture may take). Two such notes give the line cost = a + b * dots, one gives at least an upper limit: from then on nobody tries what cannot fit. */
 _failed(s,l){const F=this.fails||=[],o=F.find(f=>Math.abs(f.s-s)>.03);if(o){const b=(l-o.l)/(s*s-o.s*o.s),a=l-b*s*s;this.wall=b>0&&a<.9?Math.min(Math.sqrt((.95-a)/b),s-.04):s-.04}else this.wall=s/Math.sqrt(Math.max(l,1))-.04;this.fails=[{s,l},...o?[o]:[]]}
 _median(a,n){const s=this.sort.subarray(0,n);s.set(a.subarray(0,n));s.sort();return s[n>>1]}
 _to(v,hold){this.scale=v;this.changes++;this.n=this.gn=0;this.calm=0;this.hold=hold;return true}
 /** ms since the last picture, gpu = what the card needed (ms, 0 = unknown), want = time one picture may take, floor = lowest sharpness, more = may simpler effects help too? True when scale or relief changed. */
 step(ms,gpu,want,floor=.7,more=true){if(!(ms>0)||ms>1500){this.clear();this.hold=Math.max(this.hold,1);return false}
  this.iv[this.n++%60]=ms;if(gpu>0)this.g[this.gn++%31]=gpu;const s=Math.min(ms,250)/1000;this.hold-=s;if(this.up)this.up.t+=s;if(this.n<45||this.hold>0)return false;
  const N=Math.min(this.n,60),usual=this._median(this.iv,N),know=this.gn>=15,load=know?this._median(this.g,Math.min(this.gn,31))/want:0;let late=0,even=0;for(let i=0;i<N;i++){if(this.iv[i]>want*1.4)late++;if(Math.abs(this.iv[i]/usual-1)<.08)even++}late/=N;even/=N;
  const screen=even>.85&&usual>want*1.25,busy=late>.2&&(know?load>1||(load>.88&&!screen):true);this.load=load;this.late=late;     // screen: evenly late, so somebody else sets the beat
  if(this.test&&(this.test.t+=s)>2.5){const o=this.test;this.test=null;if(late>o.late*.75&&usual>o.usual*.9){this.relief=o.relief;this.rest=Math.min(this.rest*3,900);this.block=this.rest;return this._to(o.scale,3)}}      // smaller did not help: something else is slow. Back to the nice picture
  if(this.block>0){this.block-=s;return false}
  if(busy){this.calm=0;if((this.slow+=s)<.8)return false;this.slow=0;
   if(know&&load>1)this._failed(this.scale,load);
   if(this.up&&this.up.t<20){this.rest=Math.min(this.rest*2,900);this.up=null}
   if(this.scale<=floor+.005){if(more&&this.relief<2&&(know?load>1.05:usual>want*1.5)){this.relief++;return this._to(this.scale,4)}return false}
   if(!this.test)this.test={scale:this.scale,relief:this.relief,late,usual,t:0};
   return this._to(Math.max(floor,Math.round(this.scale*Math.min(.94,know?Math.sqrt(.82/load):Math.sqrt(want/usual)*.97)*50)/50),2)}
  this.slow=Math.max(0,this.slow-s*2);this.calm+=s;if(this.scale>=1&&!this.relief||late>.05)return false;
  if(this.calm<(know?8:this.rest))return false;
  if(this.scale>=1){if(know&&load>.55||this.calm<this.rest)return false;this.relief--;this.up={t:0};return this._to(1,2)}
  const fit=know?Math.min(1,this.scale*Math.sqrt(.78/Math.max(load,.05))):Math.min(1,this.scale+.1);this.up&&=this.up.t<20?this.up:null;if(know&&fit>this.wall+.08)this.forget();const try1=this.calm>=this.rest,to=Math.min(this.wall,try1?Math.min(1,Math.max(fit,this.scale+.1)):fit);if(to<this.scale+.03&&to<1)return false;if(!try1&&fit<this.scale+.04&&fit<1)return false;   // a bored card always looks busy: every so often just try a little more
  this.up={t:0};return this._to(Math.floor(to*50+.01)/50,2)}}
const FULL={x:0,y:0,w:1,h:1},LIVE=31,UP=new THREE.Vector3(0,1,0);                       // LIVE: metres either side covered by the moving-things shadow map (reaches 49 m ahead of you, 13 m behind)
const _v2=new THREE.Vector2(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),c0=new THREE.Vector3();

/** Solid things are drawn from near to far in five rough steps, and only within a step sorted by material (three.js sorts by material first): what a wall or your gun hides is then never shaded. Same picture, a fifth to two fifths less work for the graphics card in this pass. */
const step5=z=>z<3?0:z<9?1:z<20?2:z<45?3:4,nearFirst=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||step5(a.z)-step5(b.z)||a.material.id-b.material.id||a.z-b.z||a.id-b.id;

/** A hidden toy skips its place-in-the-world sums; the first one after it shows again is always done. */
function lazyMatrix(force){if(!this.visible){this._stale=true;return}THREE.Object3D.prototype.updateMatrixWorld.call(this,force||this._stale);this._stale=false}

export class Engine{
 constructor(canvas){
  const r=this.renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,alpha:false});this.canvas=canvas;
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;      // only for scenes others draw straight to the screen (menu stage, card pictures)
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setOpaqueSort(nearFirst);
  const S=this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(75,1,.03,900);this.camera.rotation.order='YXZ';S.add(this.camera);
  this.sunDir=new THREE.Vector3(.5,.6,.6).normalize();
  const light=(name)=>{const l=new THREE.DirectionalLight(0xffffff,0);l.name=name;l.castShadow=true;l.shadow.autoUpdate=false;l.shadow.needsUpdate=false;S.add(l,l.target);return l};
  this.sun=light('sun');this.sunLive=light('sunLive');this.skyLight=light('skyHeight');     // order matters: the shader uses them by number
  this.hemi=new THREE.HemisphereLight(0xbfe0ff,0x9c9468,.4);S.add(this.hemi);
  this.sky=new Sky(S);this.pmrem=new THREE.PMREMGenerator(r);
  this._heightRig();this.q={...SHADOWS.high};
  const C=this.composer=new EffectComposer(r,{frameBufferType:THREE.HalfFloatType,multisampling:0});
  this.renderPass=new RenderPass(S,this.camera);C.addPass(this.renderPass);
  this.ao=new N8AOPostPass(S,this.camera,4,4);this.ao.autoDetectTransparency=false;Object.assign(this.ao.configuration,{aoRadius:1.5,distanceFalloff:.7,intensity:3.2,color:new THREE.Color(0x1d1626),gammaCorrection:false});C.addPass(this.ao);
  this.haze=new HazeEffect(this.sky);this.film=new FilmEffect();this.lens=new LensEffect();
  this.bloom=new BloomEffect({blendFunction:BlendFunction.ADD,mipmapBlur:true,intensity:.75,radius:.72,levels:6});
  this.bloom.luminanceMaterial.fragmentShader=`uniform sampler2D inputBuffer;varying vec2 vUv;void main(){vec3 c=texture2D(inputBuffer,vUv).rgb;float m=max(c.r,max(c.g,c.b));if(!(m<1e5)){c=vec3(0.);m=0.;}gl_FragColor=vec4(c*min(1.,5./max(m,.001))*smoothstep(1.55,2.6,m),1.);}`;   // strongest channel, not brightness: a pure blue glow counts too, sunlit white does not
  this.mainPass=new EffectPass(this.camera,this.haze,this.bloom,this.film);C.addPass(this.mainPass);
  this.blur=new Blur();this.hazePass=new EffectPass(this.camera,this.haze);this.gradePass=new EffectPass(this.camera,this.bloom,this.film);C.addPass(this.hazePass);C.addPass(this.gradePass);this._studio();   // depth of field sits between haze and glow, so blurred lights glow as discs
  this.mid=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});   // the depth texture hangs on the first buffer, so the pass that reads it must write elsewhere
  this.aaPasses={};this.lensPass=new EffectPass(this.camera,this.lens);C.addPass(this.lensPass);
  r.autoClear=true;                    // the composer turns this off; the menu stage needs it
  G.renderer=r;G.scene=S;G.engine=this;
  this.pacer=new Pacer();this.autoScale=!navigator.webdriver;this.fps=60;this._n=0;this._t=performance.now();this.base='high';this.views=0;this.cell=new THREE.Vector2(4,4);this._cc=new THREE.Color();
  bus.on('seats',()=>this._place());this.gpu=new GpuClock(r.getContext());this._statics=[];
  this.setSky({});this.setQuality(G.settings?.quality||'high');
  const of=(n,f)=>bus.on(n,e=>{const s=seatOf(n==='hit'?e.v:e.a);if(s)f(s.fb,e)});
  of('hit',(b,e)=>{b.hurt=Math.min(1,b.hurt+.25+(e.dmg||0)/70)});
  of('dash',b=>{b.dash=1});of('pad',b=>{b.dash=Math.max(b.dash,.6)});of('slam',b=>{b.dash=Math.max(b.dash,.7)});
  of('ko',(b,e)=>{if(e.v!==e.a)b.pop=1});of('spawn',b=>{b.hurt=0});
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',()=>{dropSkies();this.gpu=new GpuClock(r.getContext());this._size='';this.views=0;if(this.level)this.setLevel(this.level);else this.setSky({})});
 }
 /** Sky, sun, haze and reflections from a map's sky block. */
 setSky(s={},id){s=lookOf(id,s);this.skyDef=s;const az=(s.sun?.az??40)*DEG,el=Math.max(4,s.sun?.el??40)*DEG;this.sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize();
  this.sun.color.set(s.sun?.color??0xffe6c4);this.sun.intensity=(s.sun?.intensity??3)*1.3;this.sunLive.color.set(0);this.skyLight.color.set(0);
  const amb=typeof s.ambient==='number'&&s.ambient<=8?s.ambient:1;this.hemi.color.set(s.top??0x88bbee).lerp(new THREE.Color(0xffffff),.35);this.hemi.groundColor.set(s.ground??0x9c9468);this.hemi.intensity=.3*amb;if(s.hemi){this.hemi.color.set(s.hemi.top);this.hemi.groundColor.set(s.hemi.ground);this.hemi.intensity=s.hemi.k}
  this._calm={sun:this.sun.intensity,hemi:this.hemi.intensity};this.night=!!s.night;
  this.film.uniforms.get('uExp').value=1.16*(s.exposure??1)*(1+.38*clamp((28-el/DEG)/18,0,1));   // low sun: open the lens so toys stay readable in the shade
  const f=this.haze.uniforms;f.get('uFog').value.set(s.fog?.color??s.horizon??0xcfe6f5);f.get('uFogR').value.set(s.fog?.near??45,s.fog?.far??220);const m=s.mist;f.get('uMist').value.set(m?.amount||0,m?.height||1,0,0);if(m)f.get('uMistCol').value.set(m.color??0x8fb0e8).multiplyScalar(.6);f.get('uRoof').value=this._hB?.texture;
  this.envK=.5*(amb*.5+.5);this.skyBusy=(s.clouds??.5)>0;this.sky.set(s,this.sunDir,()=>{this.skyBusy=false;this._env()});this._env()}
 /** The night breathes (zombies/night.js, every step): moonlight and the light that is everywhere, as shares of what the map's sky asks for. */
 nightMood(moon,all){if(this._calm){this.sun.intensity=this._calm.sun*moon;this.hemi.intensity=this._calm.hemi*all}}
 /** What shiny things reflect: the sky as it is now. Drawn again when the clouds are ready. */
 _env(){const old=this.env;this.env=this.pmrem.fromScene(this.sky.envScene,.025,1,900);this.scene.environment=this.env.texture;this.scene.environmentIntensity=this.envK;old?.dispose()}
 /** Called once per map, after Level.finish(): takes the map's sky and bakes the shadows of everything that never moves. */
 setLevel(L){if(!L)return;this.pacer.forget();const old=this.level;if(old&&old!==L&&old.root?.parent===this.scene)this.scene.remove(old.root);this.level=L;if(L.root&&!L.root.parent)this.scene.add(L.root);
  this.setSky(L.sky||{},L.map?.id);
  // the part people play in: spawns and pick-ups plus a margin, not the hills behind it
  const b=this.area=new THREE.Box3();for(const p of[...L.spawns||[],...L.pads||[],...L.shrines||[],...L.healths||[]])b.expandByPoint(X.set(p.x,p.y,p.z));if(b.isEmpty())b.set(X.set(-22,0,-22),Y.set(22,6,22));
  b.min.x-=8;b.min.z-=8;b.max.x+=8;b.max.z+=8;b.min.y-=1.5;b.max.y=Math.max(b.max.y+7,12);
  const far=clamp(Math.hypot(b.max.x-b.min.x,b.max.z-b.min.z)-78,0,40);if(far&&!this.night){const f=this.haze.uniforms.get('uFogR').value;f.x+=far*.7;f.y+=far*.7}      // maps grew: the far wall keeps the clear air it had when it stood nearer
  this._statics.length=0;const base=L.root?.children[0];base?.traverse(m=>{if(m.isMesh&&m.castShadow)this._statics.push(m)});for(const m of L.dynamic?.children||[])if(m.isInstancedMesh&&m.castShadow)this._statics.push(m);
  this._bakeSun();this._bakeHeight();this.blur.setLevel(L,G.nav,this.area);
  this._fx=null;L.root.traverse(o=>{if(o.isLight)o.layers.enable(1)})}                                    // the map's own lamps in both passes from the first picture on, or every effect would need a second set of shaders
 /** The menu's toy studio draws itself (ui/stage.js) into its own picture, then grades it. Slip in between the two: give that picture a depth map and blur its background. */
 _studio(){const r=this.renderer,draw=r.render;r.render=(s,c)=>{const t=G.phase==='menu'&&c.isPerspectiveCamera&&G.settings?.dof!==false?r.getRenderTarget():null,on=t&&t.samples>0&&t.texture.generateMipmaps&&t.width===r.domElement.width&&t.height===r.domElement.height;   // only the stage itself, not the card and gun photos
  
   if(on&&!t.depthTexture){t.dispose();t.depthTexture=new THREE.DepthTexture(t.width,t.height,THREE.UnsignedIntType);r.setRenderTarget(t)}
   draw.call(r,s,c);if(on){try{this.blur.stage(r,t,c,this.dof)}catch(e){if(!this._bad){this._bad=1;console.error('menu blur',e)}}r.setRenderTarget(t)}}}
 _aim(l,center,half,depth,up=UP){const s=l.shadow,c=s.camera;c.up.copy(up);l.target.position.copy(center);l.position.copy(center).addScaledVector(this.sunDir,depth*.6);l.updateMatrixWorld();l.target.updateMatrixWorld();c.left=c.bottom=-half;c.right=c.top=half;c.near=.5;c.far=depth;c.updateProjectionMatrix();
  const W=half*2,D=depth-.5,soft=this.q.soft;s.radius=soft?(l===this.sun?.34:.2)/W:0;s.intensity=.05*D/W;s.bias=.02/D;s.normalBias=.035}      // for our shader: radius = widest blur, intensity = blur per depth
 /** Draw the arena's shadow map once. Afterwards its meshes stop casting, so per-frame shadow work is toys only. */
 _bakeSun(){const L=this.level,b=this.area;if(!L)return;if(!this.q.sun){this._noSun();return}const c=b.getCenter(new THREE.Vector3());X.set(0,1,0).cross(this.sunDir).normalize();Y.copy(this.sunDir).cross(X);
  // turn the square map until the arena fits it best: an oblong arena seen at a slant would waste a fifth of its sharpness
  let half=1e9,best=0;const box=t=>{const ct=Math.cos(t),st=Math.sin(t);let hx=0,hy=0;for(let i=0;i<8;i++){Z.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).sub(c);const x=Z.dot(X),y=Z.dot(Y);hx=Math.max(hx,Math.abs(x*ct+y*st));hy=Math.max(hy,Math.abs(y*ct-x*st))}return Math.max(hx,hy)};
  for(let i=0;i<45;i++){const h=box(i*2*DEG);if(h<half-1e-6){half=h;best=i*2*DEG}}const up=this._sunUp||=new THREE.Vector3();up.copy(Y).multiplyScalar(Math.cos(best)).addScaledVector(X,-Math.sin(best));
  const sun=this.sun,px=Math.min(this.q.sun,this.renderer.capabilities.maxTextureSize);if(sun.shadow.mapSize.x!==px){sun.shadow.mapSize.set(px,px);sun.shadow.map?.dispose();sun.shadow.map=null}
  this._sunC=c;this._sunH=half+.5;this._aim(sun,c,this._sunH,220,up);
  const hid=[],hide=o=>{if(o.visible){o.visible=false;hid.push(o)}};for(const o of this.scene.children)if(o!==L.root&&!o.isLight)hide(o);for(const o of L.dynamic?.children||[])if(!this._statics.includes(o)&&!o.isLight)hide(o);
  for(const m of this._statics)m.castShadow=true;sun.shadow.needsUpdate=true;
  const r=this.renderer,rt=this._tiny||=new THREE.WebGLRenderTarget(4,4),ac=r.autoClear;this._topCam.updateMatrixWorld();r.setRenderTarget(rt);this.scene.overrideMaterial=this._flat||=new THREE.MeshBasicMaterial({fog:false,toneMapped:false});r.render(this.scene,this._topCam);this.scene.overrideMaterial=null;r.setRenderTarget(null);r.autoClear=ac;   // only the shadow map matters: one plain material instead of a set of throwaway shaders
 
  for(const o of hid)o.visible=true;for(const m of this._statics)m.castShadow=false}
 /** Shadows off: every point lies outside both maps, so the shader leaves at its first line. No new shaders, no stutter. */
 _noSun(){const z=l=>{l.shadow.needsUpdate=false;l.shadow.matrix.elements.fill(0)};z(this.sun);z(this.sunLive)}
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
  const w=1/(h*2);this.haze.uniforms.get('uRoof').value=this._hB.texture;this.haze.uniforms.get('uRoofR').value.set(w,.5-c.x*w,.5+c.z*w);this.skyLight.shadow.matrix.set(w,0,0,.5-c.x*w, 0,0,-w,.5+c.z*w, 0,1,0,0, 0,0,0,1)}
 /** Options changed: read them all from G.settings. q: 'low' | 'medium' | 'high' | 'ultra' = that step's values, 'custom' = every option as it is set. Live, only what changed is built again. */
 setQuality(q){const S=G.settings||{},P={...STEPS,...self.M?.settings?.PRESETS};if(q!=='custom'&&!STEPS[q])q='high';if(q!=='custom')this.base=q;if(q!==this.wanted){this.wanted=q;this.pacer.relief=0;this.pacer.scale=1;this.pacer.forget();this.pacer.clear()}
  const o=this.opt={...STEPS[this.base],...S,...(q==='custom'?null:P[q])};if(S.dof===false)o.dof=false;if(q!=='custom'&&q===S.quality&&S.resScale)o.resScale=S.resScale;
  if(S.adaptive===false){this.pacer.scale=1;this.pacer.relief=0}
  this._place();this._apply();this.resize()}
 /** Sharpness the frame rate allows right now, 1 = full. */
 get scale(){return this.pacer.scale}
 set scale(v){this.pacer.scale=v}
 get tier(){return this.wanted==='custom'?'custom':this.wanted}
 /** What is really on the screen, for the settings page and the benchmark: dots of the window, of the picture, of one person's view. */
 get picture(){const r=this.renderer,d=devicePixelRatio||1;r.getDrawingBufferSize(_v2);return{window:[Math.round(this.canvas.clientWidth*d),Math.round(this.canvas.clientHeight*d)],size:[_v2.x,_v2.y],view:[this.composer.inputBuffer.width,this.composer.inputBuffer.height],views:this.views||1,scale:this.pacer.scale,relief:this.pacer.relief,changes:this.pacer.changes,load:this.pacer.load||0,gpuMs:this.gpu.ms}}
 _apply(n=this._nv||1){const o=this.opt,C=this.composer,k=SPLIT(n),R=this.pacer.relief,sh=SHADOWS[o.shadows]||SHADOWS.high,old=this.q,q=this.q={...sh};
  if(n>1)q.live=q.live&&Math.max(1536,n<3?Math.min(3072,sh.live*1.5):sh.live);
  const ao=Math.max(0,Math.min({off:0,low:1,high:2}[o.ao]??2,k.ao)-R*2),aoFull=this.base==='ultra'&&ao===2&&n===1,A=ao+(aoFull?.5:0);if(A!==this._ao){this._ao=A;this.ao.enabled=ao>0;if(ao){const w=(ao>1?'Medium':'Performance')+aoFull;if(w!==this._aoMode){this._aoMode=w;this.ao.configuration.halfRes=!aoFull;this.ao.configuration.depthAwareUpsampling=true;this.ao.setQualityMode(ao>1?'Medium':'Performance')}}}
  this.dof=o.dof!==false&&k.dof&&R<2?(this.base==='ultra'?'ultra':this.base==='high'?'high':'medium'):'';
  const aa=o.aa==='off'?'':o.aa==='fxaa'?'fxaa':o.aa==='smaaultra'&&n<3?'ultra':this.base==='medium'&&this.wanted!=='custom'?'low':'medium';
  this.aa=aa?this._smooth(aa):null;
  const glow=clamp(num(o.bloom,1),0,1.5);this.bloom.blendMode.opacity.value=1;this.bloom.intensity=.75*glow;this.glow=glow>0;if(this.bloom.mipmapBlurPass.levels!==k.glow){this.bloom.mipmapBlurPass.levels=k.glow;this.views=0}const br=o.shadows==='low'||o.shadows==='off'?.35:.5;if(this.bloom.resolution.scale!==br){this.bloom.resolution.scale=br;this.views=0}
  this.rush=k.rush*clamp(num(o.speedBlur,o.shake??1),0,1);this.lens.uniforms.get('uSharp').value=clamp(num(o.sharpen,.4),0,1)*.875;this.lens.uniforms.get('uVig').value=clamp(num(o.vignette,.5),0,1)*.6;
  this.film.uniforms.get('uTune').value.set(clamp(num(o.brightness,1),.5,1.6),clamp(num(o.contrast,1),.6,1.4),clamp(num(o.saturation,1),0,1.6));
  if(q.live){const s=this.sunLive.shadow;if(s.mapSize.x!==q.live){s.mapSize.set(q.live,q.live);s.map?.dispose();s.map=null}s.needsUpdate=true}
  if(old.sun!==q.sun||old.soft!==q.soft||!!old.live!==!!q.live)this._bakeSun();this.renderer.autoClear=true}
 /** One way of smoothing edges, built when first asked for: behind the loading picture, see _finishes. */
 _smooth(aa){if(!this.aaPasses[aa]){let e;if(aa==='fxaa')e=new FXAAEffect();else{e=new SMAAEffect({preset:{low:SMAAPreset.LOW,medium:SMAAPreset.MEDIUM,ultra:SMAAPreset.ULTRA}[aa],edgeDetectionMode:EdgeDetectionMode.COLOR});e.edgeDetectionMaterial.edgeDetectionThreshold=.06}const C=this.composer;C.addPass(this.aaPasses[aa]=new EffectPass(this.camera,e),C.passes.length-1);this.views=0}return this.aaPasses[aa]}
 /** Behind the loading picture: draw every finish the match may fall back to once (without ambient shadow, without depth of field, cheaper smoothing), so their shaders exist before a slow moment asks for them. */
 _finishes(){if(!this._nv||!this.blur)return;const r=this.renderer,C=this.composer,A=C.inputBuffer,B=C.outputBuffer,M=this.mid,tm=r.toneMapping,ac=r.autoClear;r.toneMapping=THREE.NoToneMapping;
  try{if(this.opt.aa==='smaaultra')this._smooth('medium');if(this.aa)this._smooth('fxaa');if(this.views!==this._nv){const n=this._nv,s=G.seats;this.views=0;this._fit(n,n<2?FULL:s[0].view)}
   for(const p of[this.mainPass,this.hazePass,this.gradePass])p.render(r,A,M,0);for(const k in this.aaPasses)this.aaPasses[k].render(r,M,B,0);this.blur.warm(r,this.dof)}catch(e){console.warn('finishes',e.message)}
  finally{r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null)}}
 /** Two people: side by side, or one above the other (splitLayout 'stacked'). game/seats.js only knows side by side, so the boxes are turned here. */
 _place(){const L=G.seats;if(L.length!==2)return;const up=G.settings?.splitLayout==='stacked';if((L[1].view.y>0)===up)return;
  L.forEach((s,i)=>{Object.assign(s.view,up?{x:0,y:i/2,w:1,h:.5}:{x:i/2,y:0,w:.5,h:1});const v=s.view,e=s.el;if(e){e.style.left=v.x*100+'%';e.style.top=v.y*100+'%';e.style.width=v.w*100+'%';e.style.height=v.h*100+'%';e.style.setProperty('--vw',innerWidth*v.w/100+'px');e.style.setProperty('--vh',innerHeight*v.h/100+'px')}});this.views=0;bus.emit('seats',{n:2})}
 /** The canvas: lines from the resolution option times resScale. Adaptive sharpness does not touch it (only the pictures before the last pass), so the screen never flickers and the lines between views stay crisp. */
 resize(){const c=this.canvas,w=Math.max(2,c.clientWidth||innerWidth),h=Math.max(2,c.clientHeight||innerHeight),o=this.opt,d=devicePixelRatio||1,lines=+o.resolution||0,pr=clamp((lines?Math.min(lines/h,d*2):density(w,h,d,this.base,Math.max(w*h,(self.screen?.width||0)*(self.screen?.height||0))*d*d))*clamp(num(o.resScale,1),.4,1.5),.2,8192/Math.max(w,h));
  const r=this.renderer;if(this._w!==w||this._h!==h||this._pr!==pr||r.getPixelRatio()!==pr){if(this._w!==w||this._h!==h||this._pr!==pr)this.pacer?.forget();this._w=w;this._h=h;this._pr=pr;r.setPixelRatio(1);r.setSize(w,h,false);r.setPixelRatio(pr)}this.views=0;r.autoClear=true}
 /** Size of one view and of all pictures behind it. Cheap when nothing changed. */
 _fit(n,v){const r=this.renderer,s=this.pacer.scale;r.getDrawingBufferSize(_v2);const W=_v2.x,H=_v2.y;if(n===this.views&&s===this._s&&W===this._W&&H===this._H)return;if(n!==this._nv){this._nv=n;this._apply(n)}
  this.views=n;this._s=s;this._W=W;this._H=H;const cols=Math.round(1/v.w),rows=Math.round(1/v.h),gap=n>1?Math.max(2,Math.round(H/540)):0,cw=Math.floor((W-gap*(cols-1))/cols),ch=Math.floor((H-gap*(rows-1))/rows);this.cell.set(cw,ch);
  const k=s*(n>1?SPLIT(n).sharp:1),x=Math.max(2,Math.round(cw*k)),y=Math.max(2,Math.round(ch*k)),C=this.composer;for(const t of[C.inputBuffer,C.outputBuffer,this.mid])t.setSize(x,y);for(const q of C.passes)q.setSize(x,y);
  this.camera.aspect=cw/ch;this.camera.updateProjectionMatrix()}
 /** Compile the materials of things that are hidden or not in the scene yet (weapons, effects), so their first appearance does not stutter.
  *  Same target and tone mapping as the real picture, or three.js would build a different shader and compile again later. */
 prewarm(list){const r=this.renderer,tm=r.toneMapping,rt=r.getRenderTarget();r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(this.composer.inputBuffer);
  for(const o of list||[])try{r.compile(o,this.camera,this.scene)}catch(e){console.warn('prewarm',e.message)}r.setRenderTarget(rt);r.toneMapping=tm}
 /** Every kind of thing that can throw a shadow, as one empty triangle each (still, bending or repeated; with or without a texture; one- or two-sided): the shadow shaders of whatever turns up later are then ready. */
 _casters(){if(this._cast)return this._cast;const g=new THREE.BufferGeometry(),f=(n,k,A=Float32Array)=>g.setAttribute(n,new THREE.BufferAttribute(new A(3*k),k));f('position',3);f('normal',3);f('uv',2);f('skinIndex',4,Uint16Array);f('skinWeight',4);const map=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);map.needsUpdate=true;
  const G0=this._cast=new THREE.Group(),bone=new THREE.Bone(),sk=new THREE.Skeleton([bone]);G0.add(bone);for(const t of[null,map])for(const side of[THREE.FrontSide,THREE.BackSide,THREE.DoubleSide]){const m=new THREE.ShaderMaterial({side,colorWrite:false,vertexShader:'void main(){gl_Position=vec4(0.,0.,2.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});m.map=t;
   const skin=new THREE.SkinnedMesh(g,m),many=new THREE.InstancedMesh(g,m,1),tint=new THREE.InstancedMesh(g,m,1);skin.bind(sk,new THREE.Matrix4());tint.setColorAt(0,new THREE.Color());for(const o of[new THREE.Mesh(g,m),skin,many,tint]){o.castShadow=true;G0.add(o)}}return G0}
 /** Behind the loading picture: draw everything once into a tiny picture, also what is hidden or behind the camera, so every shape, texture and shadow shader is on the card before it first appears. */
 upload(more=[]){const extra=more,r=this.renderer,S=this.scene,cam=this.camera,rt=this._thumb||=new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType}),hid=[],cull=[],dark=[],lod=[],tm=r.toneMapping,ac=r.autoClear,mask=cam.layers.mask;for(const o of extra)S.add(o);
  S.traverse(o=>{if(!o.isLight)return;let on=true;for(let k=o;k;k=k.parent)on&&=k.visible;if(!on)dark.push([o,o.visible])});                  // hidden lamps stay off: another number of lamps would mean other shaders
  S.traverse(o=>{if(!o.visible&&!o.isLight){o.visible=true;hid.push(o)}if(o.isMesh&&o.frustumCulled){o.frustumCulled=false;cull.push(o)}});for(const d of dark)d[0].visible=false;S.traverse(o=>{if(o.isLOD&&o.autoUpdate){o.autoUpdate=false;o.whole?.();lod.push(o)}});      // both the near and the far shape of everything
  try{cam.layers.mask=3;r.toneMapping=THREE.NoToneMapping;r.autoClear=true;this.sunLive.shadow.needsUpdate=true;r.setRenderTarget(rt);r.render(S,cam)}catch(e){console.warn('upload',e.message)}
  finally{for(const o of lod)o.autoUpdate=true;for(const o of hid)o.visible=false;for(const o of cull)o.frustumCulled=true;for(const d of dark)d[0].visible=d[1];cam.layers.mask=mask;r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null);for(const o of extra)S.remove(o)}
  this._shadowKinds();this._finishes()}
 /** The shadow shaders of _casters(), and nothing but them: they stand where the sun's shadow camera sees them, while the picture is taken by a camera that looks at nothing. Their own 24 looks are never compiled. */
 _shadowKinds(){if(!this.q.live)return;const K=this._casters(),S=this.scene;S.add(K);K.position.copy(this.sunLive.target.position);K.updateMatrixWorld(true);try{this._shadowOnly()}catch(e){console.warn('casters',e.message)}finally{S.remove(K)}}
 /** Keeps the frame rate by changing the sharpness, seldom and only when that helps (class Pacer). G.clock.budget is the time the screen really gives a picture. */
 _pace(){const t=performance.now(),ms=t-this._t,got=this.gpu.poll(probe.gpu);this._t=t;if(document.hidden){this.pacer.clear();return}if(ms>0&&ms<1500)this.fps=damp(this.fps,1000/ms,1.5,ms/1000);
  if(!this.autoScale||this.opt.adaptive===false||G.phase!=='play'||G.paused){this.pacer.n=this.pacer.gn=0;return}
  const P=this.pacer,R=P.relief;if(P.step(ms,got?this.gpu.ms:0,G.clock?.budget||1000/60,clamp(num(this.opt.adaptiveMin,.7),.5,.9),this.wanted!=='custom')&&P.relief!==R)this._apply()}
 /** Glows, smoke, tracers and shields leave no depth, so over a blurred sky they would melt with it: they get their own layer and are drawn after the blur. */
 _sortFx(){const L=this._fx||=[];L.length=0;for(const c of this.scene.children)if(!c.isCamera&&c!==this.sky.group)c.traverse(o=>{if(o.isLight){o.layers.enable(1);return}const m=o.material;if(o.isMesh&&m&&m.transparent&&!m.depthWrite&&!m.polygonOffset&&(m.isShaderMaterial||m.isMeshBasicMaterial)){o.layers.set(1);L.push(o)}})}
 /** One picture: every person's view, each drawn with this.camera (the lens), which borrows that person's eyes. After the match the winner gets one big picture. */
 render(dt=1/60){const r=this.renderer,S=this.scene,all=G.seats,one=all.length>1&&G.phase==='over',n=one?1:all.length,W=()=>this._W,H=()=>this._H;this._pace();this._n++;this._fit(n,one?FULL:all[0].view);this.gpu.begin(this._n);r.info.autoReset=false;r.info.reset();
  const pr=r.getPixelRatio(),cw=this.cell.x,ch=this.cell.y;
  try{if(n>1){for(const t of all){t.camera.visible=true;if(t.actor?.puppet?.root)t.actor.puppet.root.visible=true}S.updateMatrixWorld();this._shareSun();S.matrixWorldAutoUpdate=false;this._gaps(all)}      // places of all things and the moving shadows: once for everybody
   for(let i=0;i<n;i++){const s=all[i],v=s.view;
    if(all.length>1)for(const t of all){t.camera.visible=t===s;const p=t.actor?.puppet;if(p?.root)p.root.visible=one||t!==s||!!t.rig?.third}     // nobody sees their own body, everybody sees the others'
    if(n>1){const x=Math.round(v.x*(W()-cw)/(1-v.w)||0),y=Math.round(v.y*(H()-ch)/(1-v.h)||0),b=H()-y-ch;r.setViewport(x/pr,b/pr,cw/pr,ch/pr);r.setScissor(x/pr,b/pr,cw/pr,ch/pr);r.setScissorTest(true)}
    this._lens(s);withSeat(s,this._draw||=(d,q,m)=>this._view(d,q,m),dt,s,n)}}
  finally{S.matrixWorldAutoUpdate=true;r.setScissorTest(false);r.setViewport(0,0,this._w,this._h);for(const t of all)t.camera.visible=true;r.info.autoReset=true;this.gpu.end()}}
 /** Dark lines between the views and a quiet blue where nobody sits (the standings lie on top of it: ui/results.js). */
 _gaps(L){const r=this.renderer,c=r.getClearColor(this._cc),a=r.getClearAlpha(),pr=r.getPixelRatio(),W=this._W,H=this._H,cw=this.cell.x,ch=this.cell.y,cols=Math.round(1/L[0].view.w),rows=Math.round(1/L[0].view.h);r.setRenderTarget(null);r.setScissorTest(false);r.setClearColor(GAP,1);r.clear(true,true,false);
  for(let i=L.length;i<cols*rows;i++){const x=i%cols,y=i/cols|0;r.setScissor(Math.round(x*(W-cw)/Math.max(1,cols-1))/pr,(H-Math.round(y*(H-ch)/Math.max(1,rows-1))-ch)/pr,cw/pr,ch/pr);r.setScissorTest(true);r.setClearColor(SPARE,1);r.clear(true,false,false)}r.setScissorTest(false);r.setClearColor(c,a)}
 /** Several people: one map of all moving things over the whole arena, drawn once with every body in it. A camera that looks at nothing makes three.js do just the shadow part. */
 _shareSun(){if(!this.q.live){this._noSun();return}if(!this._sunC||this._n%this.q.every)return;this._aim(this.sunLive,this._sunC,this._sunH,220,this._sunUp);this._shadowOnly()}
 /** Draws the moving things' shadow map and no picture. */
 _shadowOnly(){const r=this.renderer,c=this._void||=(()=>{const k=new THREE.OrthographicCamera(-.01,.01,.01,-.01,.1,.2);k.position.set(0,-4000,0);k.updateMatrixWorld();return k})(),tm=r.toneMapping,S=this.scene,au=S.matrixWorldAutoUpdate;
  this.sunLive.shadow.needsUpdate=true;S.matrixWorldAutoUpdate=false;r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(this._thumb||=new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType}));try{r.render(S,c)}finally{r.toneMapping=tm;S.matrixWorldAutoUpdate=au;r.setRenderTarget(null)}}
 _lens(s){const c=this.camera,e=s.camera;e.aspect=c.aspect;c.position.copy(e.position);c.quaternion.copy(e.quaternion);c.fov=e.fov;c.near=e.near;c.far=e.far;c.updateProjectionMatrix()}
 _view(dt,seat,n){const r=this.renderer,cam=this.camera,S=this.scene,me=seat.actor,b=seat.fb;
  // feedback the picture itself gives
  const k=Math.min(dt,.05);b.hurt=Math.max(0,b.hurt-k*2.2);b.dash=Math.max(0,b.dash-k*4);b.pop=Math.max(0,b.pop-k*3.5);
  const hp=me&&me.alive&&G.phase==='play'?me.hp/(me.maxHp||100):1,low=G.mode==='practice'?0:clamp((.35-hp)/.35,0,1);b.low=damp(b.low||0,low,5,k);b.grey=damp(b.grey,me&&!me.alive&&G.phase==='play'?.45:low*.22,4,k);
  const l=this.lens.uniforms,f=this.film.uniforms;b.pull=damp(b.pull||0,b.dash*b.dash,34,k);l.get('uBlur').value=b.pull*this.rush;l.get('uHurt').value=b.hurt*.55;const lift=me?.alive?1-b.pop:1;l.get('uLow').value=b.low*lift*(.32+.1*Math.sin(performance.now()*.006));f.get('uGrey').value=b.grey*lift;b.cool=damp(b.cool||0,this.night?.3+.7*clamp((.9-hp)/.6,0,1):0,3,k);f.get('uCool').value=b.cool;this.haze.uniforms.get('uMist').value.z=G.time;   /* your own knockout never darkens: it lifts the red edge and the grey of low health for a moment */
  f.get('uPop').value=b.pop*b.pop*.5;
  if(!cam.parent)S.add(cam);cam.updateMatrixWorld();this.sky.update(cam,seat===G.seats[0]?k:0);if(n>1)this.sky.group.updateMatrixWorld();this.haze.aim(cam);
  const gun=G.vm?.gun;if(gun!==seat._gun||this._n%90===0){seat._gun=gun;for(const c of seat.camera.children)c.traverse(o=>{if(o.castShadow&&o.isMesh)o.castShadow=false});       // your own gun is too close to the eye for the shadow map
   if(G.vm?.guns)for(const e of G.vm.guns.values())if(e.g&&!e.g._lazy){e.g._lazy=true;e.g.updateMatrixWorld=lazyMatrix}}                                              // the 27 guns you are not holding need no sums either
  if(!this.q.live){if(n<2)this._noSun()}else if(n<2&&this._n%this.q.every===0){       // moving-things shadow: a box ahead of the camera, snapped to whole texels so edges never crawl
   const e=cam.matrixWorld.elements;c0.set(-e[8],0,-e[10]).normalize().multiplyScalar(LIVE*.58);c0.x+=e[12];c0.y=e[13]-1;c0.z+=e[14];X.set(0,1,0).cross(this.sunDir).normalize();Y.copy(this.sunDir).cross(X);const tx=LIVE*2/this.q.live;
   const a=Math.round(c0.dot(X)/tx)*tx,b=Math.round(c0.dot(Y)/tx)*tx,d=c0.dot(this.sunDir);c0.copy(X).multiplyScalar(a).addScaledVector(Y,b).addScaledVector(this.sunDir,d);this._aim(this.sunLive,c0,LIVE,110);this.sunLive.shadow.needsUpdate=true}
  const tm=r.toneMapping,ac=r.autoClear;r.toneMapping=THREE.NoToneMapping;
  try{const A=this.composer.inputBuffer,B=this.composer.outputBuffer,M=this.mid;let src=A;const dof=this.blur.aim(cam,k,this.dof,A.height,A.width,seat),late=dof&&!this.blur.w.all;if(late&&this._n%40===1&&seat===G.seats[0]||!this._fx)this._sortFx();cam.layers.mask=late?1:3;
   this.renderPass.render(r,A,B,k);if(this.ao.enabled){this.ao.render(r,A,B,k);src=B}
   if(dof){this.hazePass.render(r,src,M,k);this.blur.render(r,M,this.composer.depthTexture,B,this.dof);src=B;
    if(late&&this._fx.some(o=>o.visible)){this.blur.over(r,B,A);cam.layers.mask=2;S.matrixWorldAutoUpdate=false;r.autoClear=false;r.setRenderTarget(A);r.render(S,cam);r.autoClear=ac;src=A}
    this.gradePass.render(r,src,M,k)}
   else this.mainPass.render(r,src,M,k);src=M;if(this.aa){this.aa.render(r,M,B,k);src=B}this.lensPass.render(r,src,null,k)}finally{S.matrixWorldAutoUpdate=n<2;cam.layers.mask=3;r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null)}}
}
