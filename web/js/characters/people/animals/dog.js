// The dog's head and tail: a round friendly skull with a white blaze, a muzzle of two soft lips, a big wet nose, ears that hang, stand or fold over, a tail made for wagging.
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {covers} from '../hats.js';import {plushSkull,bump,bumps,skullSkin,fuzz,puff,dyed,markings,muzzleHex,seamCrease,stitches,noseOf,lip,face,skins} from '../head.js';import {sin,cos,abs,min,max,PI,TAU,sqrt,pow,sheet,rope,step,bell,mix,blend,tone,blob} from '../sculpt.js';
// b = bridge of the muzzle, l = one lip cushion (mirrored), c = chin: each [x, y, z, half width, half height, depth]; ny nose, my mouth
const MUZZLE={long:{b:[0,.24,-.22,.1,.082,.225],l:[.052,.205,-.27,.088,.074,.165],c:[0,.135,-.25,.068,.046,.135],ny:.292,my:.192},short:{b:[0,.24,-.25,.11,.08,.09],l:[.06,.205,-.25,.1,.084,.105],c:[0,.128,-.24,.078,.046,.088],ny:.288,my:.19},jowls:{b:[0,.245,-.23,.105,.085,.18],l:[.074,.172,-.26,.098,.112,.15],c:[0,.118,-.24,.07,.045,.13],ny:.295,my:.186}};
/** Ears for the right side. pts = the line they follow, w = which way they are broad, r = half width there(t), th = thickness, x y = where they are sewn on (hanging ears start lower under a hat: hx hy; the others are seated by hats.js). */
const EARS={floppy:{pts:[[-.03,-.02,0],[.045,.036,0],[.115,-.01,-.004],[.15,-.12,-.012],[.158,-.25,-.024],[.146,-.36,-.034]],w:[.24,0,.97],r:t=>.112*(.62+.38*step(0,.6,t)),th:.031,x:.2,y:.565,hx:.24,hy:.425},
 pointy:{pts:[[-.004,-.05,.012],[.012,.06,.008],[.03,.16,.004],[.042,.255,-.004]],w:[1,-.12,.28],r:t=>.108*pow(max(0,1-t),.62)*(1+.25*t)+.012,th:.05,x:.168,y:.545,cup:1},
 button:{pts:[[-.006,-.04,.02],[.018,.05,.018],[.04,.108,-.022],[.056,.09,-.092],[.064,.02,-.135],[.066,-.04,-.142]],w:[1,-.1,.3],r:t=>.1*(1-.5*step(.45,1,t)),th:.03,x:.178,y:.55}};
/** One ear as a thick soft flap with a round end; `cup` makes it a shell that opens to the front, with a lining. */
function flap(G,E,s,hex,lining){const C=new THREE.CatmullRomCurve3(E.pts.map(p=>new THREE.Vector3(p[0]*s,p[1],p[2]))),W=new THREE.Vector3(E.w[0]*s,E.w[1],E.w[2]).normalize(),end=t=>sqrt(max(0,1-pow(max(0,(t-.52)/.48),2.3))),skin=(k,out,hollow)=>sheet(16,14,(u,v)=>{const p=C.getPoint(v),N=C.getTangent(v).cross(W).normalize();if(E.cup&&N.z>0||!E.cup&&N.x*s<0&&v<2)N.negate();const e=end(v),a=u*TAU,q=E.r(v)*e*k,n=sin(a),d=E.th*e*(hollow?(n>0?.25*n:n)+.62*cos(a)**2-.2:n)*(hollow||E.cup?1:.92)+out;return[p.x+W.x*cos(a)*q+N.x*d,p.y+W.y*cos(a)*q+N.y*d,p.z+W.z*cos(a)*q+N.z*d]});
 fuzz(G,skin(1,0,E.cup),hex,(x,y)=>.35*step(.05,-.03,abs(y))*(E.cup?1:.6));if(E.cup)fuzz(G,skin(.68,.004,0),lining,(x,y)=>.45*step(.1,-.02,y))}
export default {build(look,k,parts){const M=MUZZLE[look.muzzle]||MUZZLE.long,E=EARS[look.ears]||EARS.floppy,m=look.marks,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),mc=m==='patch'?c:muzzleHex(look),K=skins(c),km=skins(mc),hc=hexOf(look,'hairColor'),F=new THREE.Group(),hid=covers(look.hat,look.hair),mir=l=>[-l[0],...l.slice(1)],
  S=plushSkull(look,k,{W:.328,D:.31,T:.322,B:.3,cy:.298,m:2.15,mb:2.2,ex:.13,ey:.375,ny:M.ny,my:M.my,ear:[.335,.27,.02],bump:bumps(bump(...M.b),bump(...M.l),bump(...mir(M.l)),bump(...M.c))}),
  // the blaze: a white flame from the muzzle up between the eyes, wide round the lips
  blaze=(x,y,z)=>{x=abs(x)/k;y/=k;return z>.02*k?-1:(mix(mix(.017,.036,step(.6,.47,y)),.185,step(.4,.2,y))-x)*6},
  // the mask is a sledge dog's: pale cheeks and brows, a dark cap that comes down to a point between the eyes
  husky=(x,y,z)=>{x=abs(x)/k;y/=k;z/=k;return min(.318+.15*bell(x-.13,.07)-y,-.03+.32*(.32-y)-z)*6},f=m==='belly'?blaze:m==='mask'?husky:markings(look,S);
 dyed(F,skullSkin(S,{n:36,m:21}),look,f,seamCrease(S));stitches(F,S,c);
 for(const[i,q]of[M.b,M.l,mir(M.l),M.c].entries())puff(F,mc,q[0]*k,q[1]*k,q[2]*k,q[3]*k,q[4]*k,q[5]*k,0,0,0,i<3?18:12);
 // whisker dots, the big nose, the line down to the mouth
 for(const s of[-1,1])for(const[x,y]of[[.075,.024],[.1,.004],[.078,-.016]])blob(F,'matte',tone(mc,.55),...S.at(s*x*k,(M.my+.03+y)*k,-.001),.0062*k,.0062*k,.004*k,0,0,0,6);
 noseOf(F,S,look,0x231a1c,1.16);lip(F,S,km);
 for(const s of[-1,1]){const e=new THREE.Group(),two=m==='socks'||m==='patch'&&s>0,hex=two?c2:E.cup?c:blend(tone(c,.7),0x6a3a1c,.16);e.name='ear';e.position.set(s*(hid&&E.hx||E.x)*k,(hid&&E.hy||E.y)*k,.012*k);const G=new THREE.Group();flap(G,E,s,hex,m==='none'?blend(c,0xffb9a4,.45):two?blend(c2,0xffb9a4,.35):blend(c2,0xffb9a4,.3));G.scale.setScalar(k);e.add(G);const b=bake(e).children;e.clear();e.add(...b);parts.head.add(e);parts[s<0?'earL':'earR']=e}
 S.k=k*1.06;S.eh*=1.06;face(look,S,K,F,hc,parts,{km});return{S,K,hc}},
 tail(look,g){const G=new THREE.Group(),m=look.marks,put=(p,r,tip)=>{const f=m==='none'?null:m==='stripes'?(x,y,z)=>sin((y+z)*52)-.2:tip;if(f)f.coarse=true;dyed(G,rope(p,r,14,11),look,f)};
  if(look.tail==='wag')put([[0,-.01,-.02],[0,.035,.09],[0,.13,.165],[0,.26,.17],[0,.36,.11]],t=>.05-.012*t+.012*sin(PI*t),(x,y)=>y-.245);
  else if(look.tail==='curl')put([[0,-.01,-.02],[0,.05,.1],[.005,.17,.135],[.02,.235,.05],[.035,.17,-.005],[.04,.105,.045]],t=>.05+.028*sin(PI*min(1,t*1.1)),(x,y,z)=>x-.026);
  else return false;g.add(...bake(G).children);return true}};
