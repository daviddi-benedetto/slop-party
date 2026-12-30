// The frog's head: a wide low bean of smooth vinyl, eyes that stand up over its edge under heavy lids, a pale jaw and a mouth almost from ear to ear. No fur, no nose, two nostrils.
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {plushSkull,skullSkin,markings,cut,face,skins} from '../head.js';import {sin,cos,abs,min,max,sqrt,pow,hypot,PI,TAU,sheet,rope,step,bell,mix,blend,tone,put,blob} from '../sculpt.js';
import {buildMouth} from '../mouths.js';import {pen,inkOf} from '../facekit.js';import {glasses} from '../glasses.js';import {covers} from '../hats.js';import {eyes as glossy} from '../../plush.js';
// eye knobs: middle and half sizes
const KNOB={eyes:{x:.205,y:.5,z:-.12,a:.15,b:.155,c:.145},high:{x:.158,y:.612,z:-.07,a:.132,b:.138,c:.128,stalk:1},low:{x:.262,y:.4,z:-.17,a:.138,b:.138,c:.125}},
 // J = how far the snout comes out, at height jy, over jh, p = how pointed; my = mouth in the middle, up = how far its line climbs to the ears, w = how far the smile runs round (angle), sx = how much every other mood is stretched
 SNOUT={wide:{J:.05,jy:.185,jh:.115,p:2,my:.172,up:.125,w:1.16,sx:1.75,ny:.285},round:{J:.105,jy:.2,jh:.115,p:4,my:.158,up:.085,w:.86,sx:1.4,ny:.282},pout:{J:.062,jy:.225,jh:.08,p:3,my:.176,up:.03,w:.5,sx:1.1,ny:.284,lip:.05}},
 W=.405,D=.33,T=.27,B=.265,CY=.24,M=2.15,VIN='clay',wide=y=>pow(max(0,1-pow(min(1,y>=CY?(y-CY)/T:(CY-y)/B),M)),1/M);
/** Skin in both colours, painted per corner (vinyl, not fur): c and c2 are colours or functions (x,y,z)->hex. */
const skin2=(G,g,field,c,c2)=>{const[a,b]=field?cut(g,field):[null,g];if(a)put(G,a,VIN,c2);if(b)put(G,b,VIN,c)};
const egg=(x,y,z,a,b,c,n=24)=>new THREE.SphereGeometry(1,n,n*.6|0).scale(a,b,c).translate(x,y,z);
export default {build(look,k,parts){const Q=KNOB[look.ears]||KNOB.eyes,N=SNOUT[look.muzzle]||SNOUT.wide,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),plain=look.marks==='none',jc=plain?tone(c,1.12,.95):c2,K=skins(c),km=skins(jc),hc=hexOf(look,'hairColor'),F=new THREE.Group(),big=look.eyes==='plush',light=tone(c,1.2,1.02,-.012),deep=tone(c,.76,1,.012),
  S=plushSkull(look,k,{W,D,T,B,cy:CY,m:M,ex:Q.x,ey:Q.y+.012,my:N.my,ny:N.ny,er:.052,ear:[W-.012,.215,.03]});
 // the front of this face as a formula: bean, snout, eye knobs. Beside a knob it goes on for a bit, so brows can float above the eyes
 const snout=(x,y,u)=>N.J*bell(y-N.jy,N.jh)*pow(max(0,1-u*u),N.p/2)+(N.lip||0)*bell(y-N.my+.042,.034)*bell(x,.115),
  front=(X,Y)=>{const x=X/k,y=Y/k,w=max(.1,wide(y)),u=min(.985,abs(x)/(W*w)),q=1-((abs(x)-Q.x)/Q.a)**2-((y-Q.y)/Q.b)**2,z=-D*w*sqrt(1-u*u)-snout(x,y,u);return k*min(z,q>.05?Q.z-Q.c*sqrt(q)-(X>0&&look.glasses==='patch'?.018:big?.012:0):q>-1.2&&y>Q.y?Q.z-Q.c*.22-.012:0)};
 S.at=(x,y,o=0)=>{const z=front(x,y);if(!o)return[x,y,z];const e=.004*k,a=(front(x+e,y)-front(x-e,y))/(2*e),b=(front(x,y+e)-front(x,y-e))/(2*e),l=hypot(a,b,1);return[x+a/l*o,y+b/l*o,z-o/l]};S.eh=.055*k;
 const ky=Q.y+(big?.0:.006);S.eyeAt=s=>({p:[s*Q.x*k,ky*k,(Q.z-Q.c-(big?.006:.002))*k],ry:-s*.12,rx:-.04});
 // the lip line: height against the angle from the front; the pale jaw ends exactly there, and behind the cheeks it sinks to the neck
 const lipY=a=>N.my+N.up*pow(step(.08,1.45,a),1.25)-.34*step(1.5,2.5,a),chin=(x,y,z)=>(lipY(Math.atan2(abs(x),-z))*k-y)*8,
  own={stripes:(x,y,z)=>{const q=abs(x)/k,h=y/k;let f=-1;if(h>.2&&z>-.2*k)for(const[x0,r]of[[0,.024],[.115,.021],[.215,.018]])f=max(f,1-((q-x0)/(r*step(.18,.34,h)+.002))**2);return f},spots:null}[look.marks]||(look.marks==='spots'?markings({...look},S):null),
  field=plain?null:own?(x,y,z)=>max(chin(x,y,z),own(x,y,z)):chin;
 // airbrush: light on top, deep toward the neck, a breath of red behind the corners of the mouth
 const bl=look.cheeks==='blush'?.85:.3,cx=.92,warm=(x,y,z,h)=>{const a=Math.atan2(abs(x),-z),t=bl*bell(hypot((a-cx)*.36,(y/k-lipY(cx)-.062)*1.1),.06);return t>.02?blend(h,0xff7f66,t):h},top=(x,y,z)=>{const h=y/k,f=z<0?1:.6;return warm(x,y,z,blend(blend(c,light,.55*f*step(.2,.46,h)),deep,.5*step(.14,-.02,h)))},jaw=(x,y,z)=>warm(x,y,z,blend(jc,tone(jc,.82,1.05,-.01),.7*step(.08,-.03,y/k)));
 skin2(F,skullSkin(S,{n:38,m:22,warp:p=>{if(p[2]<0){const x=p[0]/k,y=p[1]/k,w=max(.1,wide(y));p[2]-=k*snout(x,y,min(1,abs(x)/(W*w)))}return p}}),field,plain?(x,y,z)=>chin(x,y,z)>0?jaw(x,y,z):top(x,y,z):top,look.marks==='stripes'||look.marks==='spots'?(x,y,z)=>chin(x,y,z)>-.02?jaw(x,y,z):blend(c2,c,.18):jaw);
 // knobs, with a soft foot that melts into the head; the lid lies back, relaxed
 for(const s of[-1,1]){const kc=look.marks==='mask'||look.marks==='patch'&&s>0?c2:c,kl=kc===c?light:tone(kc,1.06),kd=kc===c?blend(c,deep,.35):tone(kc,.86),g=(...a)=>egg(...a.map((v,i)=>i>5?v:v*k));
  put(F,g(s*Q.x,Q.y,Q.z,Q.a,Q.b,Q.c,20),VIN,(x,y)=>blend(kc,kl,.7*step(Q.y*k-.05*k,(Q.y+Q.b)*k,y)));put(F,g(s*(Q.x-.006),Q.y-(Q.stalk?.13:.07),Q.z+.03,Q.a*(Q.stalk?.86:1.1),Q.b*(Q.stalk?1.1:.78),Q.c*(Q.stalk?.95:1.06),16),VIN,(x,y)=>blend(c,light,.5*step(.3*k,.5*k,y)));
  if(big&&!(s>0&&look.glasses==='patch')){const h=new THREE.Group(),q=Q.a/.15*k,lid=new THREE.SphereGeometry(1,20,6,0,TAU,0,PI*.5);h.position.set(s*(Q.x+0)*k,(Q.y+.02*Q.b/.155)*k,(Q.z-.03*Q.c/.145)*k);h.rotation.set(.72,-s*.12,-s*.1);put(h,lid,VIN,(x,y)=>blend(kl,kd,1-y),0,0,0,0,0,0,[.158*q,.16*q,.157*q]);put(h,new THREE.TorusGeometry(1,.07,6,22).rotateX(PI/2),VIN,kd,0,0,0,0,0,0,[.1535*q,.16*q,.153*q]);F.add(h)}
  // nostrils: a raised rim and a small dark drop
  const n=S.at(s*.052*k,N.ny*k,0);blob(F,VIN,light,n[0],n[1]-.004*k,n[2]+.012*k,.032*k,.025*k,.021*k);blob(F,VIN,tone(c,.26),n[0],n[1]+.001*k,n[2]-.0045*k,.0125*k,.0085*k,.008*k,0,0,s*.5,10)}
 // moods: the usual mouths, stretched sideways and bent along the lip line
 const f=look.face,sx=f==='kissy'?1:f==='shocked'?min(1.35,N.sx):N.sx,bend=x=>{const r=abs(x)/(W*k*.97);return(lipY(Math.asin(min(1,r)))-N.my)*k},Sm={...S,at:(x,y,o)=>S.at(x*sx,y+bend(x*sx)*(f==='grumpy'?.25:1),o)};
 face({...look,glasses:'none',cheeks:look.cheeks==='blush'?'none':look.cheeks},S,K,F,hc,parts,{km,mouth:false});buildMouth(look,Sm,km,F,parts);
 if((f==='smile'||f==='smirk')&&parts.mouths){const G=parts.mouths.calm,H=new THREE.Group(),a1=N.w,a0=f==='smirk'?-a1*.45:-a1,P=[...Array(13)].map((_,i)=>{const a=mix(a0,a1,i/12),y=lipY(abs(a))+(f==='smirk'?.05*step(.2,1,a/a1)*(a1/1.16):.012*step(.8,1,abs(a)/a1));return[W*wide(y)*sin(a)*k,y*k]});pen(S,H,P,t=>.0086*k*(.8+.2*sin(PI*t)),inkOf(km),{n:30,h:.85});
  for(const q of f==='smirk'?[12]:[0,12])blob(H,'clay',inkOf(km),...S.at(...P[q],.001),.0125*k,.0125*k,.009*k,0,0,0,8);G.clear();G.add(...bake(H).children)}
 // the big white eyes of a frog, in place of the button ones
 if(big){const E=parts.eyes.open,G=new THREE.Group(),iris=hexOf(look,'eyeColor'),r=.08*Q.a/.15*k;const e=glossy(G,{x:(Q.x-.002)*k,y:(Q.y+.012)*k,z:(Q.z-.064*Q.c/.145)*k,r,color:iris===0x2a1a12?0x1f1814:iris,white:true}).open;E.clear();E.add(...e.children.slice());
  // an eye patch lies flat on the knob: the white ball under it goes
  if(look.glasses==='patch')for(const m of E.children){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,p=g.attributes.position,o=new THREE.BufferGeometry(),keep=[];for(let i=0;i<p.count;i+=3)if(p.getX(i)<0)keep.push(i,i+1,i+2);for(const n in g.attributes){const a=g.attributes[n],q=a.itemSize,d=new Float32Array(keep.length*q);keep.forEach((v,i)=>{for(let j=0;j<q;j++)d[i*q+j]=a.array[v*q+j]});o.setAttribute(n,new THREE.BufferAttribute(d,q))}m.geometry=o}}
 // what hats, hair and glasses are fitted to. Hats that cover the crown, and the crown, rest on top of the eyes, on a column of skin that closes the gap
 const hat=look.hat,cov=covers(hat,'bald'),high=(Q.y+Q.b),tall=(T1,o={})=>{const R=plushSkull(look,k,{W,D,T:T1,B,cy:CY,m:M,ex:Q.x,ey:.24,my:N.my,ny:N.ny,er:.052,ear:[W-.012,.215,.03],...o});return{...R,at:S.at,...(o.W?{}:{ear:S.ear})}},b=W/.3;
 const E1=tall(max(.42,high-CY+.005));
 if(look.glasses!=='none'){const gw=min(W,Q.x+Q.a+.035),E2=tall(max(.42,high-CY+.005),{W:gw}),G=new THREE.Group(),P=(a,e,o=0)=>{const q=abs(((a+PI)%TAU+TAU)%TAU-PI),p=E2.P(a,e,o),t=step(.95,1.9,q);if(!t)return p;const y=p[1]-.2*k*t*step(.3*k,.5*k,p[1]),r=S.P(a,S.E(y),o);return[mix(p[0],r[0],t),y,mix(p[2],r[2],t)]};glasses({...look,hair:'bald'},{...S,W:min(.34,gw)*k,P,E:E2.E,K:E2.K},G,parts,S.er);parts.head.add(...bake(G).children)}
 let H={...S,ey:.235*k};
 if(cov||hat==='crown'){const rimY=high-.022,topY=cov?rimY+.135:high+.004;H=tall(topY-CY,{ey:rimY-.155*b});const G=new THREE.Group(),y0=.27,y1=topY-.035;put(G,sheet(26,10,(u,v)=>{const a=u*TAU-PI,t=1-v,y=mix(y0,y1,t),r=pow(max(0,1-pow(t,7)),1/2.4)*(1+.16*(1-step(0,.45,t)));return[.262*r*sin(a)*k,y*k,(.045-.185*r*cos(a))*k]}),VIN,(x,y,z)=>blend(c,light,.4));parts.head.add(...bake(G).children)}
 else if(hat==='headphones'||hat==='horns'||hat==='halo')H=E1;else if(hat==='flower'){/* the lily sits on the outside of an eye, behind the white, not on the crown */const R=tall(high-CY,{W:W*1.13,D:D*1.1}),e=R.E((Q.y+.045)*k);H.P=(a,x,o)=>a===-1.02?R.P(-1.28,e,o):S.P(a,x,o)}
 return{S:H,K,hc}},
 // a tadpole's tail: a flat fin that never quite went away
 tail(look,g){if(look.tail!=='tadpole')return;const c=hexOf(look,'coat'),T=new THREE.Group(),l=tone(c,1.2,1.02,-.012);put(T,rope([[0,.01,-.02],[0,-.045,.09],[0,-.07,.2],[.015,-.03,.31],[.04,.05,.39]],t=>.082*(1-.86*t)+.006,18,12),VIN,(x,y,z)=>blend(c,tone(c,.76,1,.012),.6*step(.15,.4,z)));
  put(T,sheet(20,8,(u,v)=>{const t=u,z=mix(.05,.43,t),m=-.03-.05*sin(t*PI*.8)+.12*t*t*t,h=.088*pow(sin(PI*min(1,.12+t*.86)),.8),e=v*2-1;return[.03*t*t+.0*e,m+e*h,z]},{wrap:false}),VIN,l);const f=T.children.at(-1);f.material=FIN2();g.add(...bake(T).children);return true}};
let fin;const FIN2=()=>fin||=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.55,clearcoat:.3,side:THREE.DoubleSide});
