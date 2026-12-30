// The duck's head: a round downy ball with full cheeks and a fat bill that makes the moods itself (three bills, one for each mood the puppet can show), and a crest of feathers. Its hands are wings.
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {covers} from '../hats.js';
import {plushSkull,bump,bumps,skullSkin,puff,dyed,fuzz,markings,seamCrease,stitches,face,skins} from '../head.js';import {sin,cos,abs,min,max,sqrt,pow,sign,PI,TAU,step,mix,blend,tone,put,blob,sheet,rope,rbox} from '../sculpt.js';
// bill: w half width at the face, tip half width of the spoon, len, h thickness at the face, h1 at the tip, up = how much the tip turns up, y = height of the lip
const BILL={flat:{w:.15,tip:.212,len:.35,h:.115,h1:.05,up:.05,y:.196},round:{w:.148,tip:.158,len:.235,h:.128,h1:.082,up:.022,y:.2},long:{w:.122,tip:.15,len:.42,h:.112,h1:.046,up:.075,y:.2}},Z0=-.215;
// moods: c = corners up (+) or down (-), o = how far the lower bill drops (radians), s = lopsided, n = narrower, t = tongue 1 in, 2 out, teeth
const MOOD={smile:{c:2.3,o:.12},smirk:{c:1.3,o:.08,s:.34},bored:{c:-.2,o:.05},grumpy:{c:-2.5,o:.06},kissy:{c:.3,o:.2,n:.66,t:0},shocked:{c:-.8,o:.62,n:.84,t:1},grin:{c:2.6,o:.5,t:1},gap:{c:2.2,o:.46,t:1,teeth:'gap'},gritted:{c:-.9,o:.3,teeth:'all'},tongue:{c:2,o:.3,t:2},goofy:{c:1.8,o:.42,s:.3,t:1},buck:{c:2,o:.26,teeth:'buck'}};
/** One whole bill in the mood m, in metres on a head of size k. */
function bill(B,m,k,col){const G=new THREE.Group(),M=MOOD[m]||MOOD.smile,q=M.n||1,DK=blend(tone(col,.3),0x2a0f0c,.6),low=tone(col,.86,1,-.012),IN=0x7c2430;
 const W=t=>mix(B.w,B.tip,step(.2,.82,t))*q*sqrt(max(0,1-pow(max(0,(t-.7)/.3),2.4))),lift=(x,t)=>M.c*x*x*(1.15-.6*t)+(M.s||0)*x*.5,L=B.len*(1-.0*q);
 const up=(u,t,o=0)=>{const a=u*TAU,s=sin(a),c=cos(a),w=W(t),h=mix(B.h,B.h1,step(0,.72,t))*sqrt(max(0,1-pow(max(0,(t-.8)/.2),2.6)))+.002,x=sign(s)*pow(abs(s),.9)*w;return[x,B.y+(c>0?c*(h+o):c*.024)+lift(x,t)+B.up*t*t*t-.016*sin(t*PI),Z0-(L+.02)*t]};
 const drop=(x,y,d)=>{const s=sin(M.o),c=cos(M.o);return[x,B.y-.012+y*c-d*s+lift(x,d/L)*.9,Z0-d*c-y*s]},
 wl=t=>mix(B.w,B.tip,step(.2,.75,t))*q*.9*sqrt(max(0,1-pow(max(0,(t-.42)/.58),2.3))),lo=(u,t)=>{const a=u*TAU,s=sin(a),c=cos(a),w=wl(t),h=.062*sqrt(max(0,1-pow(max(0,(t-.5)/.5),2.4)))+.002,x=sign(s)*pow(abs(s),.9)*w;return drop(x,(c>0?c*.012-.02*c*(1-pow(x/(w||1),2)):c*h)+B.up*.55*t*t*t,L*.9*t)};
 const end=v=>1-pow(1-v,1.7)/* rows close together at the tip, so it ends round */,sc=g=>{g.scale(k,k,k);return g};
 put(G,sc(sheet(22,11,(u,v)=>up(u,end(v)))),'clay',(x,y,z,nx,ny)=>{const t=(Z0*k-z)/L/k,c=blend(blend(col,tone(col,.76,1.02,-.02),.8*step(.36,.1,t)),tone(col,1.12),.5*step(.8,.95,t)*step(0,.6,ny));return ny<-.45?blend(c,IN,step(-.45,-.7,ny)*step(1,.86,t)):c});
 put(G,sc(sheet(18,8,(u,v)=>lo(u,end(v)))),'clay',(x,y,z,nx,ny)=>{const t=(Z0*k-z)/L/k,e=abs(x/k)/(wl(min(.8,max(0,t)))+.001);return ny>.35?blend(low,IN,step(.95,.72,e)*step(.86,.74,t)):low});
 // the dark of the throat, the lip line along the edge of the upper bill, nostrils with a rim
 blob(G,'clay',IN,0,(B.y-.012-.05*M.o)*k,(Z0-.075)*k,B.w*q*.8*k,(.026+.09*M.o)*k,.06*k,0,0,0,12);
 put(G,rope([...Array(19)].map((_,i)=>{const a=(i/18*2-1)*PI/2,t=.96*cos(a)*.97+.02,x=sign(a)*W(t)*.965,p=up(0,t);return[x*k,(B.y-.007+lift(x,t)+B.up*t*t*t-.016*sin(t*PI))*k,(p[2]-.002)*k]}),.0062*k,24,5),'clay',DK);
 for(const s of[-1,1]){const p=up(s*.075,.4),n=up(s*.075,.4,.006);put(G,rope([[p[0]-s*.004,p[1]+.004,p[2]+.02],[p[0],p[1]+.002,p[2]],[p[0]+s*.007,p[1]+.001,p[2]-.02]].map(v=>v.map(a=>a*k)),.0098*k,6,6),'clay',DK)}
 if(M.t){const out=M.t===2,n=out?1.16:.74,p=[0,.35,.7,1].map(f=>{const d=L*n*f,r=drop(0,.026+(out?.014-.05*step(.6,1,f):.012*sin(f*PI)),d);return r.map(v=>v*k)});put(G,rope(p,f=>B.w*.4*q*k*(.8+.3*step(.2,.7,f))*(1-.25*step(.8,1,f)),9,8,.34),'clay',(x,y,z)=>blend(0xf0808a,0xc9505f,step(.012*k,0,abs(x))*.7))}
 if(M.teeth){const n=M.teeth==='all'?7:2,gap=M.teeth==='gap';for(let i=0;i<n;i++){const f=n===2?(i?1:-1)*(gap?.36:.13):(i/6*2-1)*.7,a=Math.asin(f),t=.955*cos(a)*.96,x=W(.72)*f,p=up(0,t),big=M.teeth==='buck'?1.5:1;put(G,rbox(.036*k,.034*big*k,.016*k,.007*k,1),'clay',0xfffbee,x*k,(B.y-.03-.012*big+lift(x,t)+B.up*t*t*t)*k,(p[2]+.018)*k,0,-a*.8,0)}}
 return bake(G)}
/** A soft feather: flat, round at the end, from [x,y,z] along the angles. */
const feather=(G,hex,x,y,z,l,w,rx,ry,rz,flat=.34)=>{const g=new THREE.SphereGeometry(1,9,7).scale(w,l,w*flat).translate(0,l*.86,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=max(0,p.getY(i)/l/1.86),q=.62+.5*t;p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q)}g.computeVertexNormals();return fuzz(G,g,hex,(X,Y)=>.35*step(l*.5,0,Y),x,y,z,rx,ry,rz)};
export default {build(look,k,parts){const B=BILL[look.muzzle]||BILL.flat,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),mk=look.marks,K=skins(c),hc=hexOf(look,'hairColor'),F=new THREE.Group(),col=c2===c?tone(c2,.78,1.15,-.02):c2,
  S=plushSkull(look,k,{W:.332,D:.315,T:.35,B:.305,cy:.3,m:2,mb:2.15,ex:.146,ey:.392,ny:.262,my:.2,bump:bumps(bump(0,B.y+.01,Z0,B.w,B.h,B.len*.62),bump(-.19,.176,-.15,.15,.115,.145),bump(.19,.176,-.15,.15,.115,.145))});
 dyed(F,skullSkin(S,{n:34,m:19}),look,markings(look,S),seamCrease(S));stitches(F,S,c);
 // full cheeks that hold the bill
 const cheek=mk==='belly'||mk==='mask'?blend(c,0xffffff,.55):c;for(const s of[-1,1])puff(F,cheek,s*.19*k,.176*k,-.15*k,.15*k,.115*k,.145*k,0,0,0,14);
 // three bills: calm, hit, won
 parts.mouths={};for(const[p,m]of[['calm',look.face],['oh',look.face==='shocked'?'gritted':'shocked'],['grin',look.face==='grin'?'goofy':'grin']]){const g=parts.mouths[p]=bill(B,m,k,col);g.visible=p==='calm';parts.head.add(g)}
 // crest: only without a hat that covers it
 if(!covers(look.hat,look.hair)&&!/^(crown|party|duck)$/.test(look.hat)){const e=new THREE.Group(),y=S.cy+S.T,cr=mk==='socks'||mk==='mask'?c2:c,li=blend(cr,0xffffff,.18);e.name='crest';e.position.set(0,y-.03*k,0);
  if(look.ears==='curl'){fuzz(e,rope([[0,-.02,.05],[0,.075,.045],[0,.15,-.01],[0,.155,-.085],[0,.09,-.11],[0,.065,-.065],[0,.095,-.045]].map(p=>p.map(v=>v*k)),t=>(.046-.026*t)*k,16,8),cr);feather(e,li,0,-.02*k,.075*k,.062*k,.04*k,.75,0,0,.6)}
  else if(look.ears==='crest'){for(let i=0;i<6;i++){const a=-.5+i*.3,p=S.P(a<0?0:PI,a<0?PI/2+a:PI/2-a,-.02*k);feather(e,i%2?li:cr,0,p[1]-e.position.y,p[2],(.07+.02*sin(i/5*PI)+.007*i)*k,.074*k,a+.95,0,0,.62)}}
  else for(const[x,l,rz,rx,h]of[[-.03,.088,.68,.1,cr],[0,.118,.08,.0,li],[.032,.08,-.72,.14,cr],[.004,.075,-.12,.72,cr]])feather(e,h,x*k,-.012*k,.01*k,l*k,.047*k,rx,0,rz,.62);
  const m=bake(e).children;e.clear();e.add(...m);parts.head.add(e);if(look.hat==='none')parts.earL=e/* the puppet lets it sway */}
 face(look,S,K,F,hc,parts,{mouth:false});
 // wings: feathers over the hands, long ones outside
 for(const s of[-1,1]){const A=parts[s<0?'armL':'armR'],G=new THREE.Group(),w=mk==='socks'?blend(c,0xffffff,.5):c,w2=blend(w,mk==='stripes'?c2:0xffffff,mk==='stripes'?.8:.3);if(!A)continue;puff(G,w,0,-.238,-.006,.084,.088,.092,0,0,0,12);puff(G,w,-s*.05,-.222,-.052,.04,.047,.043,0,0,0,8);
  for(const[z,l,a,h]of[[-.045,.062,.32,w],[.0,.076,.0,w2],[.045,.066,-.34,w]])feather(G,h,s*.05,-.235,z,l,.036,a,PI/2,PI-s*0,.42);A.add(...bake(G).children)}
 return{S,K,hc}},
 // turned up: a plump rump, three feathers and the curl of a drake; fan: five big feathers
 tail(look,g){const c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),T=new THREE.Group(),li=blend(c,look.marks==='socks'||look.marks==='mask'?c2:0xffffff,look.marks==='socks'||look.marks==='mask'?1:.32),t=look.tail;
  if(t==='up'){puff(T,c,0,.0,.03,.135,.105,.115);for(const x of[-1,1])feather(T,c,x*.05,.02,.07,.092,.052,.78,0,-x*.34,.5);feather(T,li,0,.03,.09,.105,.056,.62,0,0,.5);fuzz(T,rope([[0,.06,.03],[0,.17,.09],[0,.25,.075],[0,.25,.01],[0,.195,.0],[0,.185,.035]],q=>.026-.012*q,14,6),c)}
  else if(t==='fan'){puff(T,c,0,0,.02,.12,.1,.095);for(let i=-2;i<=2;i++)feather(T,i%2?li:c,sin(i*.42)*.04,.01,.05+.012*(i%2?1:0),.142-.008*abs(i),.056,.42,0,-i*.42,.34)}else return false;T.scale.setScalar(1.22);const R=new THREE.Group();R.add(T);g.add(...bake(R).children);return true}};
