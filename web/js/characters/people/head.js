// Heads: one tall soft shape, cheeks running straight down into the neck. The skull is a formula every hat, hairdo and mouth is fitted to; then ears, nose, cheeks and small calm bean eyes.
import {THREE,bake} from '../../kit.js';
import {sin,cos,abs,min,max,sqrt,PI,hypot,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';import {hexOf} from '../look.js';import {buildMouth} from './mouths.js';import {beard} from './beards.js';import {glasses} from './glasses.js';import {buildBrows} from './brows.js';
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
export function buildHead(look,k,parts){const S=skull(look,k),K=skins(hexOf(look,'skin')),head=parts.head,F=new THREE.Group(),{W,T,D,cy,P,at,ex,ey,my,ny,big:b}=S,hc=hexOf(look,'hairColor'),blush=look.cheeks==='blush'?.95:.22;
 // crown to collar in one skin; rows close together where it bends. A breath of red on the cheeks, a soft shade above the collar
 const rows=[...[...Array(13)].map((_,i)=>cy+T*cos(i/13*PI/2)),...[...Array(13)].map((_,i)=>mix(cy,-.13*k,i/12))],skin=(x,y,z)=>{const c=blend(K.base,K.warm,z<0?blush*bell(hypot(abs(x)-ex*1.55,(y-ny+.055*b)*1.15),.075*b):0);const g=K.dark*.95*(z<0?bell(hypot(x*.62,y-ey+.09*b),.27*b):0);return blend(g>.01?blend(c,K.lit,g):c,K.deep,.45*step(.1*k,-.01,y))};
 put(F,sheet(40,rows.length-1,(u,v)=>{const y=rows[Math.round(v*(rows.length-1))],a=u*TAU-PI;if(y>=cy)return P(a,S.E(y));const w=W*S.K(y),x=sin(a),q=at(sign(x)*pow(abs(x),SHAPE[look.head].q||1)*w,y);return[q[0],y,cos(a)<0?D*S.K(y)*pow(abs(cos(a)),SHAPE[look.head].q||1):q[2]]}),'skin',skin);
 // ears: a small soft shell with a shallow dish
 for(const s of[-1,1]){const prof=[[0,-.5],[.62,-.42],[.95,-.12],[1,.1],[.92,.27],[.76,.31],[.56,.24],[.3,.17],[0,.15]],g=sheet(18,prof.length-1,(u,v)=>{const[r,h]=prof[Math.round(v*(prof.length-1))],a=u*TAU;return[s*(h*.062*b+.004*b),sin(a)*r*.078*b,cos(a)*r*.056*b]});put(F,g,'skin',(x,y,z)=>blend(K.warm,hypot(y/.078,z/.056)<.6*b&&x*s>0?K.deep:K.base,.8),s*S.ear[0],S.ear[1],S.ear[2],0,s*.42,-s*.1)}
 // nose: a small ball in nearly the colour of the face
 {const[,,z0]=at(0,ny),nc=blend(K.base,K.warm,.62),nose=(x,y,z,w,h,d,rx=0)=>blob(F,'skin',nc,x*b,ny+y*b,z0+z*b,w*b,h*b,d*b,rx,0,0,18),N=look.nose;
  if(N==='button')nose(0,0,-.018,.05,.047,.047);else if(N==='potato')nose(0,-.008,-.022,.064,.056,.058);else if(N==='wide')nose(0,-.006,-.01,.076,.047,.048);
  else if(N==='long')nose(0,-.002,-.022,.039,.07,.06,-.36);
  else put(F,sheet(18,9,(u,v)=>{const a=u*TAU,r=.05*b*pow(sin(v*PI/2),.8);return[cos(a)*r,ny+(.018*(1-v)*(1-v))*b+sin(a)*r*.92,z0+(.012-.105*(1-pow(v,1.5)))*b]}),'skin',nc)}
 buildMouth(look,S,K,F,parts);
 // cheeks
 if(look.cheeks==='freckles')for(const s of[-1,1])for(const[x,y]of[[-.028,.01],[.01,.02],[.042,.004],[-.004,-.014],[.03,-.022]])blob(F,'skin',blend(K.deep,0x9a4a22,.42),...at(s*(ex*1.4+x*b),ny-.012*b+y*b,-.0006),.0085*b,.0078*b,.0045*b,0,0,0,6);
 if(look.cheeks==='mole')blob(F,'skin',tone(K.base,.34),...at(.125*b,my+.045*b,.0),.0125*b,.0125*b,.009*b,0,0,0,8);
 if(look.cheeks==='plaster'){const g=new THREE.Group(),p=at(ex*1.55,ny-.045*b,.002);g.position.set(...p);g.lookAt(V.set(...at(ex*1.55,ny-.045*b,.1)));g.rotateZ(.5);g.scale.setScalar(b);put(g,rbox(.1,.036,.011,.0052),'clay',K.dark>.4?0xc98a5a:0xf6b98a);put(g,rbox(.036,.036,.016,.006),'clay',0xffe6cc);F.add(g)}
 buildBrows(look,S,K,F,hc);
 // eyes: beans pressed into the clay
 const O=new THREE.Group(),X=new THREE.Group(),L=new THREE.Group(),Y=new THREE.Group(),kind=look.eyes,r=S.er,iris=hexOf(look,'eyeColor');
 for(const s of[-1,1]){const p=at(s*ex,ey),n=at(s*ex,ey,.01),ry=-Math.atan2(n[0]-p[0],p[2]-n[2]),set=(G,g,o=0)=>{g.position.set(p[0],p[1],p[2]+o*r);g.rotation.set(-.03,ry,0);G.add(g)};
  set(O,eye(kind,s,r,K,iris),.12);
  const arc=(h,y)=>{const g=new THREE.Group();put(g,rope([-1,-.6,0,.6,1].map(x=>[x*1.35*r,(y+h*(1-x*x))*r,(-.12+.18*x*x)*r]),t=>.24*r*(1-.4*pow(abs(t*2-1),3)),14,7),'clay',INK);return g};
  set(L,arc(-.62,.1));set(Y,arc(1.05,-.35));
  const c=new THREE.Group();for(const a of[-1,1])put(c,rope([[-1.05*r,-a*1.05*r,.02*r],[0,0,-.14*r],[1.05*r,a*1.05*r,.02*r]],.25*r,6,7),'clay',INK);set(X,c)}
 beard(look,S,K,F,hc,parts);glasses(look,S,F,parts,r);
 head.add(...bake(F).children);const E={open:bake(O),ko:bake(X),lids:bake(L),happy:bake(Y)};E.ko.visible=E.lids.visible=E.happy.visible=false;head.add(E.open,E.ko,E.lids,E.happy);parts.eyes=E;return{S,K,hc}}
