// Heads. People: one tall soft shape, cheeks running straight down into the neck. The skull is a formula every hat, hairdo and mouth is fitted to; then ears, nose, cheeks and small calm bean eyes.
import {THREE,bake} from '../../kit.js';
import {FIN,sin,cos,abs,min,max,sqrt,PI,hypot,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';import {hexOf} from '../look.js';import {buildMouth} from './mouths.js';import {beard} from './beards.js';import {glasses} from './glasses.js';import {buildBrows} from './brows.js';import {fur,eyes as glossy} from '../plush.js';
// W, D = half width and depth, top = bare crown above the neck joint, T = crown to ears, m = how full the crown is (2 = egg), q = how square seen from above (1 = round), neck = neck width against the head, jowl = fuller cheeks low down
const SHAPE={round:{W:.158,D:.15,top:.455,T:.172,m:2.2,neck:.85},egg:{W:.148,D:.143,top:.475,T:.192,m:2,neck:.87},square:{W:.156,D:.147,top:.45,T:.166,m:2.5,q:.88,neck:.9},wide:{W:.174,D:.156,top:.436,T:.16,m:2.2,neck:.82},long:{W:.142,D:.138,top:.5,T:.19,m:2.3,neck:.92},pear:{W:.15,D:.146,top:.458,T:.178,m:2.05,neck:.94,jowl:.1}};
const EYEH={dot:1.25,big:1.65,wide:1.56,crossed:1.56,sleepy:1.35,sharp:1.3,lashes:1.65};
/** The skull as a formula, y up from the neck joint. cy = height of the ears (widest line), T = from there to the crown, W and D = half width and depth there, big = size of everything drawn on it (1 = a head .3 m to each side).
 P(a,e,out): a = angle from the front (+ = right), e = height angle: PI/2 crown, 0 ears, -PI/2 the neck just above the collar. at(x,y,out): the point of the face at x,y (works down to the collar). E(y): height -> e. K(y): half width at y / W. ear = centre of the right ear, er = eye size, eh = half the height of the chosen eye. */
export function skull(look,k=1){const s=SHAPE[look.head],W=s.W*k,T=s.T*k,D=s.D*k,q=s.q||1,m=s.m,J=s.jowl||0,big=.53*k,cy=(s.top-s.T)*k,pw=(v,n)=>n===1?v:sign(v)*pow(abs(v),n);
 // half width against height t (1 = crown, 0 = ears, -1.75 = joint): a dome, then cheeks that glide into the neck and open again towards the shoulders
 const R=t=>t>=0?pow(max(0,1-pow(min(1,t),m)),1/m):mix(1,s.neck,step(-.25,-1.5,t))+J*bell(t+.6,.62)*step(.1,-.5,t)+.16*step(-1.45,-2.6,t),G=t=>{const a=R(t-.004),b=R(min(1,t+.004));return(a*a-b*b)/.016/T};
 // seen from the side: the face stays full down to the mouth, then a soft hint of a chin
 const Z=(t,f)=>t<0&&f>0?1-.1*f*step(-.85,-1.4,t)+.025*f*bell(t+.7,.3):1;
 const push=(x,y,z,o,t)=>{if(!o)return[x,y,z];const a=x/W/W,b=G(min(.9999,t)),c=z/D/D,l=hypot(a,b,c)||1;return[x+a/l*o,y+b/l*o,z+c/l*o]};
 const P=(a,e,o=0)=>{const t=sin(e),r=R(t),c=cos(a);return push(W*r*pw(sin(a),q),cy+T*t,-D*r*Z(t,c)*pw(c,q),o,t)};
 const at=(x,y,o=0)=>{const t=max(-3,min(.999,(y-cy)/T)),r=R(t),X=min(1,abs(x)/(W*r)),c=sqrt(max(0,1-pow(X,2/q)));return push(x,y,-D*r*Z(t,c)*pow(c,q),o,t)};
 const K=y=>R(max(-3,min(1,(y-cy)/T))),ey=cy+.04*big;
 return{W,T,D,cy,P,at,K,E:y=>Math.asin(max(-1,min(1,(y-cy)/T))),big,ex:.109*big*pow(s.W/.16,.7),ey,my:ey-.195*big*(1+(s.T-.17)*1.5),ny:ey-.088*big,ear:[W+.012*big,cy-.028*big,.02*big],er:.0345*big,eh:.0345*big*(EYEH[look.eyes]||1.3)}}
/** Skin shades of one tone. Dark skin gets its shape from warmer light, never from pale features. */
export function skins(hex){const l=new THREE.Color(hex).getHSL({},THREE.SRGBColorSpace).l,dark=step(.55,.25,l);return{base:hex,lit:tone(hex,1.04+.34*dark,1+.08*dark,.005),deep:tone(hex,.86+.04*(1-dark),mix(.85,1.08,dark),-.01),warm:blend(hex,dark>.5?0xc2502c:0xf0604a,.26-.06*dark),lip:blend(tone(hex,mix(.8,.7,dark),mix(.62,1.05,dark),-.025),0xb0444a,mix(.38,.3,dark)),line:tone(hex,.36-.1*dark,.9,-.01),dark}}
const V=new THREE.Vector3(),INK=0x1a1210;
/** Skin that is not plastic: light creeps through it (warm red where it turns away from you and from the sun), a peach-fuzz rim, a breath of uneven colour and a tiny grain, like matte clay that was touched by hands. Takes the place of the plain finish in sculpt.js. */
FIN.skin=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.66,sheen:.42,sheenRoughness:.48,sheenColor:new THREE.Color(1,.74,.6)});
FIN.skin.onBeforeCompile=s=>{const N='varying vec3 vSk;\n';s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+N).replace('#include <begin_vertex>','#include <begin_vertex>\nvSk=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+N+`float skH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float skN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(skH(i),skH(i+vec3(1,0,0)),f.x),mix(skH(i+vec3(0,1,0)),skH(i+vec3(1,1,0)),f.x),f.y),mix(mix(skH(i+vec3(0,0,1)),skH(i+vec3(1,0,1)),f.x),mix(skH(i+vec3(0,1,1)),skH(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
{float m=skN(vSk*16.)*.6+skN(vSk*41.)*.4-.5;diffuseColor.rgb*=1.+m*vec3(.1,.2,.22);}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float skNear=1.-smoothstep(1.5,5.,length(vViewPosition));if(skNear>0.){vec3 q=vSk*150.;float a=skN(q);normal=normalize(normal+skNear*.075*(vec3(skN(q+vec3(.6,0,0)),skN(q+vec3(0,.6,0)),skN(q+vec3(0,0,.6)))-a));}}`)
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{float e=1.-saturate(dot(normal,normalize(vViewPosition)));vec3 k=diffuseColor.rgb;/* as bright as the air around it, so nobody glows at night */float air=min(1.,2.*dot(reflectedLight.indirectDiffuse,vec3(.333))/max(.02,dot(k,vec3(.333))));reflectedLight.indirectDiffuse+=air*k*vec3(1.,.36,.22)*(.05+.3*e*e)*(.35+.65*saturate(1.-dot(reflectedLight.directDiffuse,vec3(.4))));}`)};
FIN.skin.customProgramCacheKey=()=>'toyskin';

/** One eye in its own frame: x right, y up, -z out of the face, unit = r. */
function eye(kind,s,r,K,iris){const g=new THREE.Group(),ink=blend(tone(INK,1-.45*K.dark),iris,(kind==='big'?.11:.07)*(1-.5*K.dark)),li=1+.4*K.dark,white=blend(0xf7f0e8,K.base,.12+.2*K.dark),lidC=blend(K.base,K.deep,.35);
 const dome=(c,w,h,d,x=0,y=0,z=0,rz=0,n=16)=>blob(g,'shiny',c,x*r,y*r,z*r,w*r,h*r,d*r,0,0,rz,n),spark=(x,y,z,q)=>{const m=blob(g,'shiny',0xffffff,x*r,y*r,z*r,q*r*li,q*r*1.15*li,q*r*.45,0,0,0,8);m.castShadow=false};
 const stroke=(p,w,z=-.9)=>put(g,rope(p.map(([x,y,k=0])=>[x*s*r,y*r,(z+.32*x*x-k)*r]),t=>w*r*(1-.35*pow(abs(t*2-1),4)),12,7),'clay',INK);
 // a lid is a skin-coloured cap over the bean, cut along the line y = lo + tilt*x
 const lid=(w,h,d,lo,tilt)=>put(g,sheet(14,6,(u,v)=>{const x=(u*2-1),y0=min(.97*sqrt(max(0,1-x*x)),max(-.97*sqrt(max(0,1-x*x)),lo+tilt*x*s)),y=mix(y0,sqrt(max(0,1-x*x)),v),z=sqrt(max(0,1-x*x-y*y));return[x*w*r*1.13,y*h*r*1.1,-(z*d+.09)*r]},{wrap:false}),'skin',lidC);
 if(kind==='dot'){dome(ink,.95,1.25,.7);spark(-.16,.46,-.63,.21)}
 else if(kind==='big'){dome(white,1.3,1.6,.7,s*.12,-.07,.06);dome(ink,1.18,1.5,.76,-s*.03,.04,-.04);spark(-.24,.58,-.71,.29)}
 else if(kind==='wide'){dome(white,1.42,1.56,.68);dome(ink,.7,.88,.4,0,0,-.46);spark(-.14,.32,-.82,.17)}
 else if(kind==='crossed'){dome(white,1.42,1.56,.68);dome(ink,.72,.9,.42,-s*.48,-.06,-.4);spark(-s*.48-.12,.26,-.77,.17)}
 else if(kind==='sleepy'){dome(ink,1.12,1.32,.72);lid(1.12,1.32,.76,.02,-.06);stroke([[-1.2,-.0],[-.5,.1],[.5,.06],[1.2,-.1]],.13,-.86)}
 else if(kind==='sharp'){dome(ink,1.14,1.24,.72);spark(-.2,.02,-.7,.17);lid(1.14,1.24,.76,.3,.42);stroke([[-1.12,-.16],[-.4,.18],[.4,.5],[1.18,.86]],.14,-.84)}
 else{dome(ink,1,1.36,.74);spark(-.28,.5,-.64,.21);stroke([[-1.05,.72],[-.35,1.3],[.45,1.26],[1.15,.78],[1.6,.98]],.15,-.62);stroke([[.72,1.12],[1.02,1.42],[1.16,1.62]],.11,-.56)}
 return g}

/** Head and neck. k = size of this head (1 = normal). parts.eyes = {open, ko, lids (shut), happy (two little arches)}: only one of them is shown. */
export function buildHead(look,k,parts){const S=skull(look,k),K=skins(hexOf(look,'skin')),head=parts.head,F=new THREE.Group(),{W,T,D,cy,P,at,ex,ey,my,ny,big:b}=S,hc=hexOf(look,'hairColor'),blush=look.cheeks==='blush'?.95:.36;
 // crown to collar in one skin; rows close together where it bends. A breath of red on the cheeks, a soft shade above the collar
 const rows=[...[...Array(13)].map((_,i)=>cy+T*cos(i/13*PI/2)),...[...Array(13)].map((_,i)=>mix(cy,-.13*k,i/12))],skin=(x,y,z)=>{const c=blend(K.base,K.warm,z<0?blush*bell(hypot(abs(x)-ex*1.55,(y-ny+.055*b)*1.15),.075*b):0);const g=K.dark*.95*(z<0?bell(hypot(x*.62,y-ey+.09*b),.27*b):0);/* painted by hand: a lighter forehead, warmth round the eyes and towards the ears, a soft shade under the nose and the hair */const sh=z<0?.3*bell(hypot(x*.8,y-ny+.052*b),.036*b):0,wm=.2*step(.5,.95,abs(x)/W)+(z<0?.2*bell(hypot(abs(x)-ex,(y-ey)*1.1),.052*b):0),li=z<0?.45*bell(hypot(x*.7,y-ey-.125*b),.1*b):0;
  return blend(blend(blend(g>.01?blend(c,K.lit,g):c,K.lit,li),K.warm,wm),K.deep,min(.7,sh+.45*step(.1*k,-.01,y)))};
 put(F,sheet(40,rows.length-1,(u,v)=>{const y=rows[Math.round(v*(rows.length-1))],a=u*TAU-PI;if(y>=cy)return P(a,S.E(y));const w=W*S.K(y),x=sin(a),q=at(sign(x)*pow(abs(x),SHAPE[look.head].q||1)*w,y);return[q[0],y,cos(a)<0?D*S.K(y)*pow(abs(cos(a)),SHAPE[look.head].q||1):q[2]]}),'skin',skin);
 // ears: a small soft shell with a shallow dish
 for(const s of[-1,1]){const prof=[[0,-.5],[.62,-.42],[.95,-.12],[1,.1],[.92,.27],[.76,.31],[.56,.24],[.3,.17],[0,.15]],g=sheet(18,prof.length-1,(u,v)=>{const[r,h]=prof[Math.round(v*(prof.length-1))],a=u*TAU;return[s*(h*.062*b+.004*b),sin(a)*r*.078*b,cos(a)*r*.056*b]});put(F,g,'skin',(x,y,z)=>blend(K.warm,hypot(y/.078,z/.056)<.6*b&&x*s>0?K.deep:K.base,.8),s*S.ear[0],S.ear[1],S.ear[2],0,s*.42,-s*.1)}
 // nose: a small ball in nearly the colour of the face
 {const[,,z0]=at(0,ny),nc=blend(K.base,K.warm,.62),nose=(x,y,z,w,h,d,rx=0)=>blob(F,'skin',nc,x*b,ny+y*b,z0+z*b,w*b,h*b,d*b,rx,0,0,18),N=look.nose;
  if(N==='button')nose(0,0,-.018,.05,.047,.047);else if(N==='potato')nose(0,-.008,-.022,.064,.056,.058);else if(N==='wide')nose(0,-.006,-.01,.076,.047,.048);
  else if(N==='long')nose(0,-.002,-.022,.039,.07,.06,-.36);
  else put(F,sheet(18,9,(u,v)=>{const a=u*TAU,r=.05*b*pow(sin(v*PI/2),.8);return[cos(a)*r,ny+(.018*(1-v)*(1-v))*b+sin(a)*r*.92,z0+(.012-.105*(1-pow(v,1.5)))*b]}),'skin',nc)}
 face(look,S,K,F,hc,parts);return{S,K,hc}}
/** Everything on a face that people and animals share: mouth, cheeks, brows, eyes, facial hair, glasses. F = the group with the finished skull (it is melted into parts.head here).
 K = shades around the eyes, o.km = shades of the muzzle the mouth sits on (default K). S.eyeAt(s) -> {p,ry,rx} moves the eyes off the skull (frogs). */
export function face(look,S,K,F,hc,parts,o={}){const {at,ex,ey,my,ny,big:b}=S,head=parts.head,M=o.km||K,wild=!!look.coat;if(o.mouth!==false)buildMouth(look,S,M,F,parts);if(wild)tuft(look,S,F,hc);
 if(wild&&look.cheeks==='blush')for(const s of[-1,1]){const p=at(s*ex*1.75,ny-.05*b,-.004*b),g=blob(F,'skin',0,...p,.05*b,.036*b,.012*b,0,-s*.62,0,14);g.material=fur(blend(M.base,0xff6f7a,.6))}
 if(look.cheeks==='freckles')for(const s of[-1,1])for(const[x,y]of[[-.028,.01],[.01,.02],[.042,.004],[-.004,-.014],[.03,-.022]])blob(F,'skin',blend(K.deep,0x9a4a22,.42),...at(s*(ex*1.4+x*b),ny-.012*b+y*b,-.0006),.0085*b,.0078*b,.0045*b,0,0,0,6);
 if(look.cheeks==='mole')blob(F,'skin',tone(K.base,.34),...at(.125*b,my+.045*b,.0),.0125*b,.0125*b,.009*b,0,0,0,8);
 if(look.cheeks==='plaster'){const g=new THREE.Group(),p=at(ex*1.55,ny-.045*b,.002);g.position.set(...p);g.lookAt(V.set(...at(ex*1.55,ny-.045*b,.1)));g.rotateZ(.5);g.scale.setScalar(b);put(g,rbox(.1,.036,.011,.0052),'clay',K.dark>.4?0xc98a5a:0xf6b98a);put(g,rbox(.036,.036,.016,.006),'clay',0xffe6cc);F.add(g)}
 buildBrows(look,S,K,F,hc);
 // eyes: beans pressed into the clay
 const O=new THREE.Group(),X=new THREE.Group(),L=new THREE.Group(),Y=new THREE.Group(),kind=look.eyes,r=S.er,iris=hexOf(look,'eyeColor');
 const gl=kind==='plush',q=gl?1.5:1;if(gl)O.add(glossyEyes(S,iris));
 for(const s of[-1,1]){const E=S.eyeAt?.(s),p=E?.p||at(s*ex,ey),n=at(s*ex,ey,.01),ry=E?.ry??-Math.atan2(n[0]-p[0],p[2]-n[2]),set=(G,g,o=0)=>{g.position.set(p[0],p[1],p[2]+o*r);g.rotation.set(E?.rx??-.03,ry,0);g.scale.setScalar(q);G.add(g)};
  if(!gl)set(O,eye(kind,s,r,K,iris),.12);
  const arc=(h,y)=>{const g=new THREE.Group();put(g,rope([-1,-.6,0,.6,1].map(x=>[x*1.35*r,(y+h*(1-x*x))*r,(-.12+.18*x*x)*r]),t=>.24*r*(1-.4*pow(abs(t*2-1),3)),9,5),'clay',INK);return g};
  set(L,arc(-.62,.1));set(Y,arc(1.05,-.35));
  const c=new THREE.Group();for(const a of[-1,1])put(c,rope([[-1.05*r,-a*1.05*r,.02*r],[0,0,-.14*r],[1.05*r,a*1.05*r,.02*r]],.25*r,4,5),'clay',INK);set(X,c)}
 beard(look,S,M,F,hc,parts);glasses(look,S,F,parts,r);
 head.add(...bake(F).children);const E={open:bake(O),ko:bake(X),lids:bake(L),happy:bake(Y)};E.ko.visible=E.lids.visible=E.happy.visible=false;head.add(E.open,E.ko,E.lids,E.happy);parts.eyes=E}

// ---- plush heads: the tools people/animals/<race>.js build with ---------------------------------------------------------
/** The skull of a plush head as a formula, same fields as skull(): everything made for people fits it. Sizes in metres at k = 1: W, D half width and depth, T up from the widest line, B down, cy = height of that line above the neck joint,
 m = roundness (2 = ball, 3 = boxy), ex, ey eyes, my mouth, ny nose. bump(x,y) -> z or null: whatever stands out in front (muzzle, bill, snout, eye bulges); mouth, nose, glasses and beard then sit on it. ear = where headphones and hoops go. */
export function plushSkull(look,k=1,{W=.34,D=.315,T=.33,B=.31,cy=.3,m=2.1,mb=m,ex=.124,ey=.355,my=.185,ny=.27,er,bump,ear,eyeAt}={}){W*=k;D*=k;T*=k;B*=k;cy*=k;ex*=k;ey*=k;my*=k;ny*=k;const big=W/.3,
 w=y=>{const t=y>=cy?(y-cy)/T:(cy-y)/B,n=y>=cy?m:mb;return pow(max(0,1-pow(min(1,t),n)),1/n)},slope=y=>{const a=w(y-.002),b=w(y+.002);return(a*a-b*b)/.008},
 out=(x,y,z,o)=>{if(!o)return[x,y,z];const a=x/W/W,b=slope(y),c=z/D/D,l=hypot(a,b,c)||1;return[x+a/l*o,y+b/l*o,z+c/l*o]},
 P=(a,e,o=0)=>{const y=cy+(e>=0?T:B)*sin(e),r=w(y);return out(W*r*sin(a),y,-D*r*cos(a),o)},
 front=(x,y)=>{const r=max(.12,w(y)),X=min(.985,abs(x)/(W*r)),z=-D*r*sqrt(1-X*X),q=bump?.(x/k,y/k);if(q===undefined||q===null||q!==q)return z;const d=max(0,.022*k-abs(z-q*k))/(.022*k);return min(z,q*k)-d*d*.0055*k},
 at=(x,y,o=0)=>{const z=front(x,y);if(!o)return[x,y,z];const e=.004*k,nx=(front(x+e,y)-front(x-e,y))/(2*e),ny=(front(x,y+e)-front(x,y-e))/(2*e),l=hypot(nx,ny,1);return[x+nx/l*o,y+ny/l*o,z-o/l]};
 er=(er??.0345*W/.3/k)*k;return{W,T,D,B,k,cy,P,at,K:y=>max(.25,w(y)),E:y=>y>=cy?Math.asin(min(1,(y-cy)/T)):-Math.asin(min(1,(cy-y)/B)),big,ex,ey,my,ny,ear:(ear||[W/k-.014,cy/k-.035,.02]).map(v=>v*k),er,eh:look.eyes==='plush'?.07*k:er*(EYEH[look.eyes]||1.3),plush:true,eyeAt}}
/** An ellipsoid bump for plushSkull: middle x0,y0,z0 (z0 negative = in front), half sizes a,b,c. Feed several to bumps(). */
export const bump=(x0,y0,z0,a,b,c)=>(x,y)=>{const q=1-((x-x0)/a)**2-((y-y0)/b)**2;return q>0?z0-c*sqrt(q):null};
export const bumps=(...f)=>(x,y)=>{let z=null;for(const q of f){const v=q(x,y);if(v!==null&&(z===null||v<z))z=v}return z};
/** The closed skin of a plush skull. warp(p,a,y) may push points around. */
export const skullSkin=(S,{n=36,m=20,warp}={})=>sheet(n,m,(u,v)=>{const a=u*TAU-PI,e=PI/2-v*PI,y=S.cy+(e>=0?S.T:S.B)*sin(e),p=v===0||v===1?[0,y,0]:S.P(a,e);return warp?warp(p,a,y):p});
/** Fur on a group: geometry, colour, crease(x,y,z) -> 0..1 dark (seams, folds). */
export function fuzz(G,g,hex,crease,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){const p=g.attributes.position,d=new Float32Array(p.count*3);if(crease)for(let i=0;i<p.count;i++)d[i*3]=d[i*3+1]=d[i*3+2]=crease(p.getX(i),p.getY(i),p.getZ(i));g.setAttribute('color',new THREE.BufferAttribute(d,3));const m=new THREE.Mesh(g,fur(hex));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);Array.isArray(s)?m.scale.set(...s):m.scale.setScalar(s);m.castShadow=m.receiveShadow=true;G.add(m);return m}
/** A furry ellipsoid. */
export const puff=(G,hex,x,y,z,a,b,c,rx=0,ry=0,rz=0,n=16)=>fuzz(G,new THREE.SphereGeometry(1,n,max(8,n*.6|0)),hex,null,x,y,z,rx,ry,rz,[a,b,c]);
/** Cut a skin along the line where field(x,y,z) = 0: [the part above 0, the rest], with a clean edge right through the triangles. field.coarse = true: no extra triangles along the edge (arms, legs, tails). */
export function cut(g,field){g=g.index?g.toNonIndexed():g;if(!field.coarse)g=fine(g,field);const A=['position','normal'].map(n=>g.attributes[n].array),n=A[0].length/9,O=[[[],[]],[[],[]]],V=(i,t,j)=>A.map(a=>[0,1,2].map(k=>j===undefined?a[i*3+k]:a[i*3+k]+(a[j*3+k]-a[i*3+k])*t)),add=(s,...v)=>{for(const q of v){O[s][0].push(...q[0]);O[s][1].push(...q[1])}};

 // where exactly the edge from i to j crosses the line
 const root=(i,j,fi)=>{let lo=0,hi=1;for(let q=0;q<6;q++){const t=(lo+hi)/2,P=[0,1,2].map(k=>A[0][i*3+k]+(A[0][j*3+k]-A[0][i*3+k])*t);if(field(...P)>0===fi>0)lo=t;else hi=t}return(lo+hi)/2};
 for(let t=0;t<n;t++){const I=[t*3,t*3+1,t*3+2],f=I.map(i=>field(A[0][i*3],A[0][i*3+1],A[0][i*3+2])),up=f.map(v=>v>0),c=up.filter(Boolean).length;if(c===0||c===3){add(c?0:1,...I.map(i=>V(i)));continue}
  const k=up.indexOf(c===1),a=I[k],b=I[(k+1)%3],d=I[(k+2)%3],fa=f[k],p=V(a,root(a,b,fa),b),q=V(a,root(a,d,fa),d);add(c===1?0:1,V(a),p,q);add(c===1?1:0,p,V(b),V(d),p,V(d),q)}
 // slivers along the cut melt away: corners closer than 9 mm become one, the same one on both sides, points on the cut line first
 const T=new Map(),S=.009,near=(x,y,z)=>{const i=Math.floor(x/S),j=Math.floor(y/S),k=Math.floor(z/S);let b=null,bd=S*S;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(let e=-1;e<2;e++)for(const q of T.get((i+a)*73856093^(j+c)*19349663^(k+e)*83492791)||[]){const d=(q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2;if(d<bd){bd=d;b=q}}if(b)return b;const h=i*73856093^j*19349663^k*83492791,q=[x,y,z];(T.get(h)||T.set(h,[]).get(h)).push(q);return q};
 if(O[0][0].length&&O[1][0].length){const line=new Set,key=(p,i)=>p[i].toFixed(6)+p[i+1].toFixed(6)+p[i+2].toFixed(6),has=new Set;for(let i=0;i<O[1][0].length;i+=3)has.add(key(O[1][0],i));for(let i=0;i<O[0][0].length;i+=3){const k=key(O[0][0],i);if(has.has(k)&&!line.has(k)){line.add(k);near(O[0][0][i],O[0][0][i+1],O[0][0][i+2])}}
  for(const o of O){const P=[],M=[],[p,m]=o;for(let i=0;i<p.length;i+=9){const q=[0,3,6].map(k=>near(p[i+k],p[i+k+1],p[i+k+2]));if(q[0]===q[1]||q[1]===q[2]||q[0]===q[2])continue;for(let k=0;k<3;k++){P.push(...q[k]);M.push(m[i+k*3],m[i+k*3+1],m[i+k*3+2])}}o[0]=P;o[1]=M}}
 return O.map(([p,m])=>{if(!p.length)return null;const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(p,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(m,3));return o})}
/** Smaller triangles where the edge of a marking runs, so that it comes out round. */
function fine(g,field){let A=['position','normal'].map(n=>[...g.attributes[n].array]);for(let l=0;l<1;l++){const B=[[],[]],n=A[0].length/9,min2=.0012;for(let t=0;t<n;t++){const V=[0,1,2].map(i=>A.map(a=>a.slice(t*9+i*3,t*9+i*3+3))),M=[0,1,2].map(i=>V[i].map((p,k)=>p.map((v,j)=>(v+V[(i+1)%3][k][j])/2))),e=max(...[0,1,2].map(i=>V[i][0].reduce((s,v,j)=>s+(v-V[(i+1)%3][0][j])**2,0))),c=[0,1,2].map(j=>(V[0][0][j]+V[1][0][j]+V[2][0][j])/3),F=[...V,...M].map(q=>field(...q[0])>0).concat(field(...c)>0),mixed=F.some(f=>f!==F[0]);
  for(const T of mixed&&e>min2?[[V[0],M[0],M[2]],[M[0],V[1],M[1]],[M[2],M[1],V[2]],[M[0],M[1],M[2]]]:[V])for(const q of T)for(let k=0;k<2;k++)B[k].push(...q[k])}A=B}
 const o=new THREE.BufferGeometry();A.forEach((a,k)=>o.setAttribute(k?'normal':'position',new THREE.Float32BufferAttribute(a,3)));return o}
/** A skin in both colours of this look: coat2 where field > 0, coat elsewhere. field null = all coat. */
export function dyed(G,g,look,field,crease){const c=hexOf(look,'coat'),c2=hexOf(look,'coat2');if(!field)return fuzz(G,g,c,crease);const[a,b]=cut(g,field);if(a)fuzz(G,a,c2,crease);if(b)fuzz(G,b,c,crease)}
/** The markings of a head as a field for dyed(): null for the plain ones. A race may add its own. */
export function markings(look,S){const {ex,ey,cy,W,D,T,big:b}=S,k=look.marks,oval=(x,y,x0,y0,a,h,r)=>{const c=cos(r),s=sin(r),u=(x-x0)*c+(y-y0)*s,v=(y-y0)*c-(x-x0)*s;return 1-(u/a)**2-(v/h)**2};
 if(k==='mask')return(x,y,z)=>z>0?-1:oval(abs(x),y,ex*1.1,ey-.018*b,.082*b,.108*b,-.42);
 if(k==='patch')return(x,y,z)=>z>0?-1:oval(x,y,ex*1.12,ey+.004*b,.1*b,.115*b,-.3);
 if(k==='stripes')return(x,y,z)=>{const q=abs(x)/b,h=(y-cy)/b;if(z<.02*b&&h>.05){return max(z>.06*b?-1:max(oval(q,h,0,.255,.019,.085,0),oval(q,h,.07,.245,.017,.07,.2)),side(q,h,z/b))}return side(q,h,z/b)};
 if(k==='spots'){const L=[...Array(24)].map((_,i)=>{const e=Math.asin(.97-1.5*(i+.5)/24),a=i*2.39996+.35;return[...S.P(a,e),(.034+.026*((i*7)%5)/5)*b]}).filter(p=>!(p[2]<-.05*b&&p[1]<ey+.13*b));return(x,y,z)=>{let f=-1;for(const p of L)f=max(f,(p[3]-hypot(x-p[0],y-p[1],z-p[2]))/b*9);return f}}
 return null}
const side=(q,h,z)=>{let f=-1;/* cheeks: three pointed tongues that start behind the ears and end before the eyes */if(q>.16)for(const[y,z0,l]of[[.09,.05,.17],[-.01,.03,.2],[-.11,.05,.17]]){const t=(z-z0)/l;f=max(f,1-t*t-((h-y+.04*t*t)/.021)**2)}/* back of the head: soft arrows */if(z>.1)for(const y of[.17,.05,-.07])f=max(f,1-(q/.12)**2-((h-y-1.6*q*q)/.021)**2);return f};
/** Does this look carry the second colour on its muzzle? Everything but 'Plain' does. */
export const muzzleHex=look=>hexOf(look,look.marks==='none'?'coat':'coat2');
/** The sewn seam over a plush skull, brow to nape: crease() for skullSkin, stitches(G,S,hex) for the thread. */
export const seamCrease=S=>(x,y,z)=>max(.5*bell(x,.009*S.k)*step(-.25*S.D,.0,z+(y-S.cy)*1.2),.45*step(S.cy-.55*S.B,S.cy-S.B,y));
export function stitches(G,S,hex){const c=blend(hex,0x1a1210,.55);for(let i=0;i<17;i++){const e=mix(.92,PI+.3,i/16),f=o=>e<=PI/2?S.P(0,e,o):S.P(PI,PI-e,o),p=f(-.0022),t=new THREE.Mesh(new THREE.CapsuleGeometry(.0042*S.k,.016*S.k,1,5));put(G,t.geometry,'matte',c,...p,-e*0,0,PI/2-.2)}}
/** A moulded nose on the tip of the muzzle (look.nose). */
export function noseOf(G,S,look,hex=0x1f1618,s=1){const b=S.k*s,[x,y,z]=S.at(0,S.ny),N=look.nose,o=(dx,dy,dz,w,h,d,rz=0)=>blob(G,'shiny',hex,x+dx*b,y+dy*b,z+dz*b,w*b,h*b,d*b,0,0,rz,16);
 if(N==='potato'){o(0,0,-.012,.07,.05,.046);o(0,-.022,-.012,.045,.036,.036)}else if(N==='wide'){o(0,0,-.004,.076,.031,.034)}else if(N==='pointy'){o(0,.002,-.004,.034,.026,.026);o(0,-.01,-.005,.02,.02,.02)}
 else if(N==='long'){for(const q of[-1,1])o(q*.02,.006,-.008,.034,.028,.03,q*.5);o(0,-.014,-.008,.026,.03,.026)}else{o(0,.004,-.006,.054,.032,.032);o(0,-.013,-.009,.033,.028,.026)}
 blob(G,'shiny',blend(hex,0xffffff,.75),x-.016*b,y+.018*b,z-.036*b,.012*b,.006*b,.004*b,0,0,.3,8)}
/** The sewn line from the nose down to the mouth. */
export function lip(G,S,K){const y1=S.ny-.03*S.k,y0=S.my-.010*S.big;put(G,rope([S.at(0,y1,.001),S.at(0,(y0+y1)/2,.001),S.at(0,y0,.001)],.0052*S.k,6,6),'matte',blend(K.line,0x140b0a,.74))}
/** Today's big glossy plush eyes, as one slot choice among the others. */
function glossyEyes(S,iris){const G=new THREE.Group(),r=.0555*S.k,x=S.ex,p=S.eyeAt?.(1),z=p?.p[2]??S.at(x,S.ey)[2],E=glossy(G,{x:p?.p[0]??x,y:p?.p[1]??S.ey,z:z+r*.16,r:r/1.12,color:iris===0x2a1a12?0x1a1512:iris});return E.open}
/** Tufts of plush on the crown (look.hair on animals). Hair made for people works too, it just looks silly, which is allowed. */
function tuft(look,S,F,hc){const k=look.hair,b=S.k,y=S.cy+S.T,cov=!/^(none|halo|horns|flower|headphones)$/.test(look.hat);if(cov)return;
 if(k==='tuft')for(const[x,h,a]of[[-.036,.066,.75],[.004,.088,.1],[.042,.062,-.6]])puff(F,hc,(x-a*.03)*b,y-.012*b+h*.35*b,-.05*b,.034*b,h*.72*b,.036*b,-.5,0,a,12);
 if(k==='fluff')for(let i=-2;i<=2;i++){const p=S.P(i*.42,.98,.012*b);puff(F,hc,p[0],p[1],p[2],.05*b,.068*b,.044*b,.75,0,-i*.3,12)}
 if(k==='flick'){const f=(q,w)=>fuzz(F,rope([S.P(0,1.2,-.01*b),[q*.02*b,y+.07*b,-.09*b],[q*.05*b,y+.105*b,-.03*b],[q*.085*b,y+.085*b,.025*b]],t=>w*b*(1-.75*t*t),10,9),hc);f(1,.042);f(-.7,.03)}}
