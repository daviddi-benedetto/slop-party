// Facial hair (look.beard) in hat units (see fit in hats.js), hung on the mouth and the ears of the skull. hc = hair colour. The small mouth always stays free. parts.jiggle gets whatever should swing.
import {THREE,bake} from '../../kit.js';
/** On an animal a beard is a tuft of longer plush, not clay: same shapes, the painted shade becomes the depth of the pile. */
const fluff=(G,hc)=>{const c=new THREE.Color(hc),l=.3*c.r+.6*c.g+.1*c.b;G.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.attributes.color;for(let i=0;i<a.count;i++){const q=max(0,min(.45,.5*(1-(.3*a.getX(i)+.6*a.getY(i)+.1*a.getZ(i))/max(.004,l))));a.setXYZ(i,q,q,q)}m.material=fur(hc)})};
import {sin,cos,abs,min,max,sqrt,PI,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope} from './sculpt.js';import {fit} from './hats.js';import {fur} from '../plush.js';import {hexOf} from '../look.js';
/** Fluff in the colour of the fur it grows on is no beard at all (white panda, black cat): then the other colour of the coat, or if that is no better the same colour a good deal darker, on black fur lighter. */
const lum=h=>((h>>16)*.3+(h>>8&255)*.59+(h&255)*.11)/255,seen=(look,hc,skin)=>{const l=lum(skin),ok=h=>abs(lum(h)-l)>.2;if(ok(hc))return hc;if(/^coat2?$/.test(look.hairColor))for(const s of['coat2','coat']){const h=hexOf(look,s);if(abs(lum(h)-l)>.35)return h}return l>.38?tone(hc,.62,1.15):blend(hc,0xe8dccb,.42)};
export function beard(look,S0,K0,F0,hc,parts){const k=look.beard;if(k==='none')return;if(look.coat)hc=seen(look,hc,K0.base);const S=fit(S0),F=new THREE.Group(),{at,K,W,my,ear,b}=S,ink=max(hc>>16,hc>>8&255,hc&255)<0x40,dark=tone(hc,ink?.75:.64),light=tone(hc,ink?1.7:1.08),
 // broad soft clumps that follow the jaw, same recipe as the hair
 G=a=>1-.34*pow(abs(cos(a*4.5)),5),shade=(x,y,z)=>blend(dark,light,.12+.62*G(Math.atan2(x,-z))+.25*step(my-.2,my+.08,y)),plain=(x,y)=>blend(dark,light,.35+.5*step(my-.05,my+.07,y)),
 skinAt=(a,y,o)=>at(W*K(y)*sin(a),y,o),
 /** A pad of beard between two lines round the jaw. th = thickness, grow = how much fuller toward the bottom. */
 pad=(a0,a1,top,bot,th,grow=0,n=30)=>put(F,sheet(n,0,(u,v)=>{const a=mix(a0,a1,u),B=bot(a)+.03*(1-G(a)),y=mix(top(a),B,v),e=sqrt(min(1,min(v*5,(1-v)*3.2,min(u,1-u)*9)));return skinAt(a,y,-.008+(th*G(a)*(1+grow*v*bell(a,.8))+.008)*e)},{wrap:false,vs:[0,.05,.13,.27,.45,.63,.78,.89,.96,1]}),'matte',shade),
 // one rope on each side; heights from the mouth, middle of the lip outward
 st=(pts,r,flat=.8)=>{for(const s of[-1,1])put(F,rope(pts.map(([x,y,o=.012])=>at(s*x,my+y,o)),r,11,8,flat),'matte',plain)},side=(front,back,a0=.45,a1=1.3)=>a=>mix(front,back,step(a0,a1,abs(a)));
 if(k==='stache')st([[.003,.052],[.036,.053,.014],[.07,.038],[.096,.014,.006]],t=>.022*(1-.7*t*t));
 if(k==='handlebar')st([[.003,.05],[.045,.046,.016],[.092,.032,.016],[.13,.045,.02],[.138,.078,.028],[.118,.092,.03]],t=>.021*(1-.66*t));
 if(k==='walrus')st([[.002,.054,.016],[.045,.054,.024],[.088,.026,.022],[.112,-.03,.012]],t=>.036*(1-.5*t*t));
 if(k==='full'||k==='wizard')st([[.002,.052,.014],[.045,.05,.02],[.088,.022,.018],[.108,-.03,.012]],t=>.027*(1-.35*t));
 if(k==='goatee')pad(-.46,.46,a=>my-.05+.05*step(.2,.46,abs(a)),a=>my-.16+.115*pow(abs(a)/.46,2.4),.036,.25,20);
 if(k==='soul')put(F,rope([at(0,my-.052,.002),at(0,my-.082,.014),at(.003,my-.125,.016)],t=>.026*(1-.5*t),8,8),'matte',plain);
 if(k==='short')pad(-1.47,1.47,side(my-.058,ear[1]+.02),side(my-.16,ear[1]-.1,.7,1.45),.024);
 if(k==='full')pad(-1.47,1.47,side(my-.055,ear[1]+.02),side(my-.235,ear[1]-.13,.7,1.45),.05,.55);
 if(k==='chops')for(const s of[-1,1])pad(s*1.47,s*.62,a=>mix(my+.02,ear[1]+.03,step(.7,1.25,abs(a))),a=>mix(my-.075,ear[1]-.17,step(.8,1.45,abs(a))),.05,0,16);
 if(k==='wizard'){pad(-1.47,1.47,side(my-.055,ear[1]+.02),side(my-.2,ear[1]-.11,.7,1.45),.045,.4);const J=new THREE.Group(),p=at(0,my-.1,.012),H=new THREE.Group();J.name='beard';J.position.set(0,p[1]*b,p[2]*b);H.scale.setScalar(b);put(H,sheet(20,12,(u,v)=>{const a=u*TAU,r=.15*pow(1-v,.7)*(1-.13*pow(abs(cos(a*2.5+v*2)),5))*min(1,v*7+.6)+.004;return[sin(a)*r+.024*sin(v*5),-.42*v+.03,-.03-.1*sin(v*2)-cos(a)*r*.55]}),'matte',(x,y,z)=>blend(dark,light,.2+.35*(1+y*2)+.3*(1-pow(abs(cos(Math.atan2(x,-z)*2.5-y*5)),5))));J.add(H);if(look.coat)fluff(J,hc);const c=bake(J).children;J.clear();J.add(...c);parts.head.add(J);parts.jiggle.push(J)}
 if(look.coat)fluff(F,hc);F.scale.setScalar(b);F0.add(F)}
