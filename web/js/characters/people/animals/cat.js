// The cat's head: a wide mochi with a pale face and a blaze between the eyes, tabby stripes, two soft whisker pads under a small pink nose, big cupped triangle ears; three tails. See the guide on top of ../races.js.
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {plushSkull,bump,bumps,skullSkin,fuzz,puff,cut,markings,muzzleHex,seamCrease,noseOf,lip,face,skins} from '../head.js';import {sin,cos,abs,min,max,sqrt,PI,TAU,hypot,sheet,rope,put,blob,step,bell,blend,tone} from '../sculpt.js';
// base = the cushion under nose and mouth, pad = one of the two whisker pads: [x,y,z, half sizes]; cheek = extra puffs beside them
const MUZZLE={small:{base:[0,.158,-.284,.148,.085,.07],pad:[.05,.176,-.3,.074,.054,.066],ny:.226,my:.156},puffy:{base:[0,.156,-.28,.15,.09,.07],pad:[.066,.178,-.296,.094,.066,.082],cheek:[.232,.178,-.186,.115,.1,.1],ny:.236,my:.152},flat:{base:[0,.17,-.292,.14,.08,.046],pad:[.056,.186,-.302,.08,.054,.046],ny:.25,my:.166}},
 EARS={pointy:{r:1,h:1,tilt:.36},round:{r:.98,h:.96,tilt:.46,fold:1},tufted:{r:1.02,h:1.16,tilt:.3,tuft:1}};
const light=h=>new THREE.Color(h).getHSL({},THREE.SRGBColorSpace).l;
/** The third tone, for stripes and rings: the second colour when that is the darker one; else the same fur in shadow (a number below 1: costs no extra material); on black fur a paler shade. */
const tabbyHex=(c,c2)=>light(c2)<light(c)-.14?c2:light(c)<.32?tone(c,1.75):light(c)>.8?.3:.52;
/** Paint one skin in several colours: every layer [field,hex or shade] cuts its part out of what is left, the rest gets `base`. */
function dye(G,g,base,layers,crease=()=>0){for(const[f,h]of layers){if(!g||!f)continue;const[a,b]=cut(g,f);if(a)h<1?fuzz(G,a,base,(x,y,z)=>max(h,crease(x,y,z))):fuzz(G,a,h,crease);g=b}if(g)fuzz(G,g,base,crease)}
/** How far down from the crown the coat comes at angle a: a pale blaze between the eyes, low over the cheeks, right down to the nape. Not wide = a dinner jacket: a thin blaze, pale only below the eyes. */
const capEdge=(a,wide)=>{a=abs(a);return wide?.44+.9*step(.04,.5,a)+.3*step(.6,1.4,a)+.75*step(1.6,2.7,a):.5+1.36*step(.02,.36,a)+.2*step(.6,1.4,a)+.5*step(1.6,2.7,a)};
/** Tabby stripes as a field: three on the brow, two on each cheek, three across the back. Points are [angle from the front, angle from the crown]. */
const STRIPE=[[0,.02,0,.36,.05],...[-1,1].flatMap(s=>[[s*.5,.36,s*.36,.86,.05],[s*1.3,1.2,s*1.85,1.04,.05],[s*1.32,1.48,s*1.95,1.4,.05]]),...[.6,1.02,1.44].map(f=>[PI-.62/sin(f)**.6,f,PI+.62/sin(f)**.6,f,.062])];
const stripes=S=>{const L=STRIPE.map(([a0,f0,a1,f1,w])=>[...Array(9)].map((_,i)=>{const t=i/8,p=S.P(a0+(a1-a0)*t,PI/2-(f0+(f1-f0)*t));return[...p,w*.42*sqrt(max(0,1-(2*t-1)**2*.97))*S.big]}));for(const l of L){const c=l[4];l.far=max(...l.map(p=>(hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])+p[3]+.002)**2))}
 return(x,y,z)=>{let f=-1;for(const l of L){const c=l[4];if((x-c[0])**2+(y-c[1])**2+(z-c[2])**2>l.far)continue;for(let i=0;i<8;i++){const p=l[i],q=l[i+1],dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],t=max(0,min(1,((x-p[0])*dx+(y-p[1])*dy+(z-p[2])*dz)/(dx*dx+dy*dy+dz*dz)));f=max(f,(p[3]+(q[3]-p[3])*t-hypot(x-p[0]-dx*t,y-p[1]-dy*t,z-p[2]-dz*t))*40)}}return f}};
/** Ear, pivot at its base, open to the front (-Z). o = metres in front of its skin, sc = share of its width: the lining is the same shape, smaller. */
const H=.27,wEar=v=>.142*sqrt(max(0,1-v**2.6))*(1-.42*v)*(1+.05*sin(v*PI)),zEar=v=>sqrt(max(0,1-v*v))*(1-.25*v),fr=(x,v)=>-.034*sqrt(max(0,1-x*x))*(1-1.7*bell(x,.6))*zEar(v)+.035*v*v;
const bend=([x,y,z])=>{const y0=.095,R=.036;if(y<y0)return[x,y,z];const s=y-y0,t=min(s/R,2.35),q=s-t*R;return[x*1.06,y0+R*sin(t)+q*cos(t)+z*sin(t),-(R-R*cos(t))-q*sin(t)+z*cos(t)]};
const shell=f=>sheet(18,9,(u,v)=>{v=1-(1-v)**1.35;const a=u*TAU,x=cos(a),z=sin(a),p=[wEar(v)*x,-.03+H*v,z>0?.074*z*zEar(v)+.035*v*v:fr(x,v)];return f?bend(p):p}),
 lining=()=>sheet(14,6,(u,v)=>{const a=u*TAU,y=.05+.8*v,x=cos(a)*.76*sqrt(max(0,1-abs(2*v-1)**8)),e=max(abs(cos(a)),abs(v*2-1));return[x*wEar(y),-.03+H*y,fr(x,y)+(sin(a)<0?-.0075+.011*step(.72,1,e):.012)]});
const tails={hook:{p:[[0,-.02,-.04],[-.04,-.05,.08],[-.15,-.03,.18],[-.27,.09,.21],[-.31,.26,.19],[-.28,.41,.18],[-.34,.53,.17],[-.45,.54,.15],[-.5,.45,.14]],r:t=>.056+.024*step(.1,.8,t)},
 long:{p:[[0,-.02,-.04],[.05,-.08,.1],[.19,-.14,.21],[.36,-.11,.26],[.47,.02,.24],[.49,.19,.21],[.57,.31,.2]],r:t=>.052+.008*sin(t*PI)},
 fluffy:{p:[[0,-.02,-.04],[-.03,-.05,.1],[-.12,-.0,.23],[-.24,.14,.29],[-.31,.33,.27],[-.29,.51,.23],[-.35,.63,.21]],r:t=>.05+.092*sin(PI*min(1,t*.8+.1))**1.2,fluff:1}};

export default {build(look,k,parts){const id=MUZZLE[look.muzzle]?look.muzzle:'small',M=MUZZLE[id],E=EARS[look.ears]||EARS.pointy,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),mc=muzzleHex(look),K=skins(c),km=skins(mc),hc=hexOf(look,'hairColor'),F=new THREE.Group(),m=look.marks,dark=tabbyHex(c,c2),
  mir=([x,...r],s)=>[s*x,...r],lumps=[M.base,M.pad,mir(M.pad,-1),...(M.cheek?[M.cheek,mir(M.cheek,-1)]:[])],
  S=plushSkull(look,k,{W:.362,D:.33,T:.31,B:.3,cy:.3,m:2.15,ex:.146,ey:.325,ny:M.ny,my:M.my,bump:bumps(...lumps.map(l=>bump(...l)))});
 // the coat: pale face below the cap line, then stripes on top of the cap
 const cap=wide=>(x,y,z)=>{const e=(y-S.cy)/(y>S.cy?S.T:S.B),f=Math.acos(max(-1,min(1,e)));return f-capEdge(Math.atan2(x,-z),wide)},shared=markings(look,S),sc=seamCrease(S),seam=(x,y,z)=>sc(x,y,z)*(y>S.cy?step(-.1*k,.03*k,z):1),// the sewn line starts behind the ears: on the pale blaze it looked like dirt
  layers=m==='stripes'?[[cap(1),c2],[stripes(S),dark]]:m==='belly'?[[cap(1),c2]]:m==='socks'?[[cap(0),c2]]:m==='mask'?[[(x,y,z)=>z>0?-1:1-(x/(.235*k))**2-((y-.215*k)/(.2*k))**2,c2]]:shared?[[shared,c2]]:[];
 dye(F,skullSkin(S,{n:36,m:20}),c,layers,seam);
 for(const l of lumps)puff(F,mc,...l.map(v=>v*k),0,0,0,l===M.base?20:15);
 noseOf(F,S,look,m==='mask'&&light(c2)<.3?0x2a1c1e:0xf58a88,.68);lip(F,S,km);
 // whiskers: dark on pale fur, pale on dark fur
 const wc=light(mc)>.42?0x3a2018:0xfff1d6;for(const s of[-1,1])for(const i of[0,1]){const x=(id==='puffy'?.2:.118)*k,y=(.184-i*.036)*k,p=S.at(s*x,y,-.004*k),L=(q,dy,dz)=>[p[0]+s*q*k,p[1]+dy*k,p[2]+dz*k];put(F,rope([p,L(.08,.008-i*.02,-.008),L(.165,.002-i*.044,.02)],t=>.0066*k*sqrt(max(.02,1-t**3)),6,4),'clay',wc)}
 // ears
 const ec=m==='mask'?c2:c,inC=m==='mask'?tone(c2,light(c2)<.3?1.5:.86):blend(c,0xff9c94,light(c)<.3?.5:.86),fl=mc===c?blend(c,0xffffff,.35):c2;
 for(const s of[-1,1]){const e=new THREE.Group(),G=new THREE.Group();e.name='ear';e.position.set(s*.226*k,.522*k,.0);
  fuzz(G,shell(E.fold),ec,(x,y,z)=>.35*step(.02,-.03,y));if(!E.fold)put(G,lining(),'matte',(x,y)=>blend(inC,tone(inC,.6),.6*step(.06,0,y)));
  if(!E.fold){for(const[x,y,z,a,b,r]of[[-.058,.045,-.016,.028,.066,-.3],[-.018,.032,-.03,.028,.064,-.06],[.026,.026,-.028,.028,.052,.2]])blob(G,'matte',fl,s*x,y,z,a,b,.021,0,0,s*r,9)}
  if(E.tuft){const t=.215;for(const[q,h,w]of[[0,.082,.03],[-.02,.05,.022],[.02,.05,.022]])put(G,rope([[q*.5,t-.03,.03],[q,t+h*.45,.032],[q*1.7+s*.014,t+h,.05]],v=>w*(1-.8*v*v),7,7),'matte',tone(c,light(c)<.32?1.8:.5))}
  G.rotation.set(-.08,-s*.2,-s*E.tilt);G.scale.set(E.r*k,E.h*k,E.r*k);e.add(G);const b=bake(e).children;e.clear();e.add(...b);parts.head.add(e);parts[s<0?'earL':'earR']=e}
 face(look,S,K,F,hc,parts,{km});return{S,K,hc}},
 tail(look,g){const T=tails[look.tail]||tails.hook,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),m=look.marks,G=new THREE.Group(),q=new THREE.CatmullRomCurve3(T.p.map(p=>new THREE.Vector3(...p))).getSpacedPoints(48);
  // where along the tail a point lies, 0 root .. 1 tip
  const at=(x,y,z)=>{let b=9,n=0;for(let i=0;i<=48;i++){const p=q[i],d=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;if(d<b){b=d;n=i}}const p=q[max(0,n-1)],r=q[min(48,n+1)],dx=r.x-p.x,dy=r.y-p.y,dz=r.z-p.z,l=dx*dx+dy*dy+dz*dz;return(max(0,n-1)+((x-p.x)*dx+(y-p.y)*dy+(z-p.z)*dz)/l*(min(48,n+1)-max(0,n-1)))/48};
  const co=f=>(f.coarse=true,f),tip=co((x,y,z)=>(at(x,y,z)-(T.fluff?.74+.03*sin(Math.atan2(x-q[40].x,z-q[40].z)*5):.76))*9),ring=co((x,y,z)=>{const t=at(x,y,z);return t<.1?-1:cos((t-.2)*TAU*5.4)-.25});
  dye(G,rope(T.p,T.r,26,T.fluff?14:11),c,m==='stripes'?[[tip,c2],[ring,tabbyHex(c,c2)]]:m==='spots'?[[ring,c2]]:m==='none'?[]:m==='mask'?[[co((x,y,z)=>(at(x,y,z)-.35)*9),c2]]:[[tip,c2]],T.fluff?(x,y,z)=>.28*(.5+.5*sin(at(x,y,z)*44+2*sin(Math.atan2(x,y)*4))):undefined);
  g.add(...bake(G).children);return true}};
