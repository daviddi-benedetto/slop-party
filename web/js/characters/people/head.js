// Heads and faces: the skull every hat and hairdo is fitted to, skin that glows warm, eyes, brows, noses, mouths, beards and glasses.
import {THREE,ball,bake,mesh,mat,extrude,glass,star as starShape} from '../../kit.js';
import {sin,cos,abs,min,max,sqrt,PI,hypot,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';import {hexOf} from '../look.js';import {buildMouth} from './mouths.js';import {beard} from './beards.js';import {glasses} from './glasses.js';import {buildBrows} from './brows.js';
const SHAPE={round:{W:.3,T:.312,D:.292},egg:{W:.28,T:.338,D:.285,jaw:-.16},square:{W:.285,T:.305,D:.275,q:.72,p:.8,jaw:.05},wide:{W:.335,T:.285,D:.295,jaw:.03},long:{W:.262,T:.365,D:.275,q:.9,jaw:.04},pear:{W:.29,T:.325,D:.288,jaw:.2}};
/** The skull as a formula. P(a,e,out): a = angle from the front (+ = right), e = height angle. at(x,y,out): the point of the face at x,y. */
export function skull(look,big=1){const s=SHAPE[look.head],W=s.W*big,T=s.T*big,D=s.D*big,q=s.q||1,p=s.p||1,J=s.jaw||0,cy=T*.86,pw=(v,k)=>k===1?v:sign(v)*pow(abs(v),k),K=y=>1-J*max(-1,min(1,(y-cy)/T));
 const push=(x,y,z,o)=>{if(!o)return[x,y,z];const a=x/W/W,b=(y-cy)/T/T,c=z/D/D,l=hypot(a,b,c)||1;return[x+a/l*o,y+b/l*o,z+c/l*o]};
 const P=(a,e,o=0)=>{const y=cy+T*pw(sin(e),p),c=pw(max(0,cos(e)),p)*K(y);return push(W*c*pw(sin(a),q),y,-D*c*pw(cos(a),q),o)};
 const at=(x,y,o=0)=>{const t=max(-.999,min(.999,(y-cy)/T)),e=Math.asin(pw(t,1/p)),c=pw(cos(e),p)*K(y),X=min(1,abs(x)/(W*c)),sa=pow(X,1/q),z=-D*c*pow(sqrt(max(0,1-sa*sa)),q);return push(x,y,z,o)};
 const E=y=>Math.asin(max(-1,min(1,pw((y-cy)/T,1/p))));return{W,T,D,cy,P,at,E,K,big,ex:.112*big*(look.head==='long'||look.head==='egg'?.92:1),ey:cy+.03*big,my:cy-.158*big*(T/big>.33?1.08:1),ny:cy-.045*big}}
/** Skin shades of one tone. Dark skin is lit by its own warm light: the high spots are a brighter, redder brown, never pale. */
export function skins(hex){const l=new THREE.Color(hex).getHSL({},THREE.SRGBColorSpace).l,dark=step(.55,.25,l);return{base:hex,lit:tone(hex,1.05+.24*dark,1+.1*dark,.004),deep:tone(hex,.8+.06*(1-dark),mix(.72,1.08,dark),-.012),warm:blend(hex,mix(0,1,dark)>.5?0xc2502c:0xf0604a,.3-.06*dark),lip:blend(tone(hex,mix(.8,.7,dark),mix(.62,1.05,dark),-.025),0xb0444a,mix(.38,.3,dark)),line:tone(hex,.36-.1*dark,.9,-.01),dark}}
const T0=new THREE.Vector3();
function eyeball(G,x,y,z,ry,r,o){const e=new THREE.Group();e.position.set(x,y,z);e.rotation.set(-.04,ry,0);const p=o.pupil??.4,i=o.iris??.72,vs=[0,p*.6,p-.012,p+.012,(p+i)/2,i-.014,i+.014,1,1.3,1.7,2].map(q=>q/2),c=new THREE.Color(),K=o.color,hi=tone(K,1.75,1.15),lo=tone(K,.72,1.1),ink=0x120c0a,white=0xfffdf8,rim=tone(K,.32,1);
 const f=(u,v)=>{const t=v*2,a=u*TAU,s=sin(t);return[s*cos(a)*r,s*sin(a)*r*1.16,-cos(t)*r*.78]},ax=o.turn?[sin(o.turn[0]),sin(o.turn[1]||0)]:[0,0];
 const g=sheet(20,0,f,{vs});const pos=g.attributes.position;put(e,g,'shiny',(X,Y,Z)=>{const t=Math.atan2(hypot(X/r,Y/r/1.16),-Z/r/.78);return t<p?ink:t<i?t>i-.03?rim:blend(lo,hi,step(.5,-.62,Y/r)):white});
 e.children[0].rotation.set(o.turn?.[1]||0,-(o.turn?.[0]||0),0);
 const spot=(u,v,s)=>{const w=sqrt(1-u*u-v*v);const m=blob(e,'shiny',0xffffff,u*r*1.0,v*r*1.16,-w*r*.79,s*r,s*r*1.15,r*.05,0,0,0,10);m.rotation.set(v*.9,-u*1.1,0);m.castShadow=false};spot(.3,.42,.2);spot(-.3,-.3,.1);G.add(e);return e}
/** Upper lid from height angle el up; roll tilts it. */
const lid=(G,x,y,z,ry,r,el,roll,col,k=1.09,bottom=PI/2)=>put(G,sheet(12,6,(u,v)=>{const a=(u-.5)*PI*1.12,e=v===0?el:mix(el,bottom,(v*6-1)/5),q=v===0?.98:k;return[sin(a)*cos(e)*r*q,sin(e)*r*1.16*q,-cos(a)*cos(e)*r*.8*q]},{wrap:false}),'clay',col,x,y,z,-.04,ry,roll);

export function buildHead(look,big,parts){const S=skull(look,big),K=skins(hexOf(look,'skin')),head=parts.head,F=new THREE.Group(),{W,T,D,cy,P,at,ex,ey,my,ny}=S,hc=hexOf(look,'hairColor'),blush=look.cheeks==='blush'?.85:.35;
 // skull with painted warmth: cheeks, nose and chin redder, brow and cheekbones brighter, under the jaw deeper
 put(F,sheet(36,24,(u,v)=>P(u*TAU-PI,mix(PI/2,-PI/2,v))),'clay',(x,y,z,nx,yy)=>{const fr=step(.05,-.12,z),ch=max(bell(hypot(abs(x)-ex*1.35,y-ny+.02*big),.07*big))*fr,up=max(bell(hypot(x*.7,y-cy-T*.5),.13),bell(hypot(abs(x)-ex*1.2,y-ny-.03*big),.05))*fr;let c=blend(K.base,K.lit,up*.75);c=blend(c,K.warm,ch*blush);return blend(c,K.deep,.75*step(cy-T*.62,cy-T*.95,y))});
 put(F,sheet(20,4,(u,v)=>{const a=u*TAU,r=mix(.128,.15,v)*(1+.12*(1-v)*(1-v))*min(big,1.05);return[sin(a)*r,mix(.09,-.16,v),-cos(a)*r*.95+.012]}),'clay',(x,y)=>blend(K.deep,K.base,step(.0,-.1,y)));
 // ears
 for(const s of[-1,1]){const g=new THREE.Group();g.position.set(s*(W*S.K(cy)-.008),cy-.012,.015);g.rotation.set(0,-s*.35,-s*.1);blob(g,'clay',(x,y,z)=>blend(K.warm,K.base,.55),s*.03,0,0,.05,.072,.034);blob(g,'clay',K.deep,s*.036,.004,-.02,.029,.046,.018,0,0,0,12);blob(g,'clay',K.base,s*.012,-.01,-.032,.018,.024,.014,0,0,0,10);F.add(g)}
 // nose
 const nz=(y,o=0)=>at(0,y,o),N=look.nose,nose=(x,y,z,...q)=>blob(F,'clay',(X,Y,Z)=>blend(K.base,Y>.2?K.lit:K.warm,Y>.2?.5:.55),x,y,z,...q);{const[,y0,z0]=nz(ny);
  if(N==='button')nose(0,y0,z0-.016,.044,.04,.04);else if(N==='potato'){nose(0,y0-.004,z0-.026,.064,.056,.056)}else if(N==='wide'){nose(0,y0,z0-.018,.046,.044,.042);for(const s of[-1,1])nose(s*.042,y0-.012,z0-.006,.034,.03,.032)}
  else if(N==='long'){put(F,rope([[0,ny+.075,nz(ny+.075)[2]+.012],[0,ny+.03,z0-.022],[0,ny-.03,z0-.052],[0,ny-.052,z0-.036]],t=>.022+.02*t,12,12),'clay',(x,y,z)=>blend(K.base,K.warm,step(ny+.03,ny-.04,y)*.6))}
  else{put(F,sheet(16,8,(u,v)=>{const a=u*TAU,r=.042*pow(v,.7);return[cos(a)*r,ny+.012-.02*(1-v)+sin(a)*r*.95,z0+.014-.1*(1-v)]}),'clay',(x,y,z)=>blend(K.base,K.warm,step(z0-.03,z0-.09,z)*.8))}}
 buildMouth(look,S,K,F);
 // cheeks
 if(look.cheeks==='freckles')for(const s of[-1,1])for(const[x,y]of[[-.02,.012],[.012,.018],[.034,0],[-.006,-.012],[.02,-.02],[-.034,-.006]])blob(F,'clay',blend(K.deep,0xa8481f,.45),...at(s*(ex*1.22+x),ny+.004+y,-.001),.0072,.0065,.004,0,0,0,6);
 if(look.cheeks==='mole')blob(F,'clay',tone(K.base,.32),...at(.117*big,my+.052*big,.001),.0105,.0105,.008,0,0,0,8);
 if(look.cheeks==='plaster'){const g=new THREE.Group(),p=at(ex*1.4,ny-.012,.006),nr=at(ex*1.4,ny-.012,.1);g.position.set(...p);g.lookAt(T0.set(...nr));g.rotateZ(.5);const pc=0xf6b98a;put(g,rbox(.098,.034,.011,.0052),'clay',K.dark>.4?0xc98a5a:pc);put(g,rbox(.034,.034,.016,.006),'clay',0xffe6cc);F.add(g)}
 buildBrows(look,S,K,F,hc);
 // eyes
 const b=big,O=new THREE.Group(),X=new THREE.Group(),L=new THREE.Group(),kind=look.eyes,col=hexOf(look,'eyeColor'),r=(kind==='wide'?.071:kind==='dot'?.041:.0625)*b;
 for(const s of[-1,1]){const p=at(s*ex,ey),ry=-s*min(.42,ex/W*.9),z=p[2]+r*(kind==='dot'?.28:.3),turn=kind==='crossed'?[-s*.5,.05]:[-s*.12,0];
  if(kind==='dot'){blob(O,'shiny',0x17110f,p[0],p[1],z,r,r*1.22,r*.75,-.04,ry,0,16);for(const[u,v,q]of[[.32,.42,.26],[-.34,-.4,.12]]){const m=blob(O,'shiny',0xffffff,p[0]+u*r,p[1]+v*r*1.22,z-sqrt(1-u*u-v*v)*r*.77,q*r,q*r*1.1,r*.06,v*.9,-u*1.1+ry,0,8);m.castShadow=false}}
  else{eyeball(O,p[0],p[1],z,ry,r,{color:col,turn,pupil:kind==='wide'?.27:.42,iris:kind==='wide'?.5:.74});const q=[p[0],p[1],z,ry,r];
   put(O,new THREE.TorusGeometry(1,.075,5,20),'clay',K.deep,p[0],p[1],z-.002,-.04,ry,0,[r*1.02,r*1.17,r*.9]);
   if(kind==='sleepy'){lid(O,...q,.02,-s*.05,blend(K.base,K.deep,.35));lid(O,...q,-.75,0,blend(K.base,K.deep,.25),1.07,-PI/2)}else if(kind==='sharp')lid(O,...q,.34,-s*.34,blend(K.base,K.deep,.35));else if(kind!=='wide')lid(O,...q,kind==='lashes'?.62:.78,s*.06,blend(K.base,K.deep,.3));
   if(kind==='lashes'){const g=new THREE.Group();g.position.set(...q.slice(0,3));g.rotation.set(-.04,ry,s*.06);const e=.62,pt=(a,k=1.1,dy=0)=>[sin(a)*cos(e)*r*k,sin(e)*r*1.16*k+dy,-cos(a)*cos(e)*r*.8*k];put(g,rope([-1.35,-.8,0,.8,1.35].map(a=>pt(a)),.0065*b,14,6),'clay',0x1a1210);for(const[a,k,d]of[[.95,1.5,.014],[1.25,1.55,.006],[.62,1.42,.022]])put(g,rope([pt(s*a),pt(s*a,(1.1+k)/2,d*.4),pt(s*a,k,d)],t=>.0062*b*(1-.6*t),5,5),'clay',0x1a1210);O.add(g)}}
  const R=max(r,.05*b);for(const a of[-1,1])put(X,rbox(R*2.1,R*.46,.026,.012),'clay',0x1a1210,p[0],p[1],p[2]-.006,0,ry,a*PI/4);
  put(L,ball(1,14),'clay',blend(K.base,K.deep,.3),p[0],p[1],z,-.04,ry,0,[r*1.12,r*1.27,r*.92]);const g=new THREE.Group();g.position.set(p[0],p[1],z);g.rotation.set(-.04,ry,0);put(g,rope([-.85,-.45,0,.45,.85].map(u=>{const v=-.3+.32*u*u;return[u*r*1.12,v*r*1.27,-r*.92*sqrt(max(0,1-u*u-v*v))-.001]}),.0075*b,10,6),'clay',0x1a1210);L.add(g)}
 beard(look,S,K,F,hc,parts);glasses(look,S,F,parts,r);
 head.add(...bake(F).children);const E={open:bake(O),ko:bake(X),lids:bake(L)};E.ko.visible=E.lids.visible=false;head.add(E.open,E.ko,E.lids);parts.eyes=E;return{S,K,hc}}

