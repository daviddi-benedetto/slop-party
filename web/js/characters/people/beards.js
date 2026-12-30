// Facial hair (look.beard), fitted to the skull S. hc = hair colour. parts.jiggle gets whatever should swing.
import {THREE,ball,bake,mesh,mat,extrude,glass,star as starShape} from '../../kit.js';
import {sin,cos,abs,min,max,sqrt,PI,hypot,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';
export function beard(look,S,K,F,hc,parts){const k=look.beard;if(k==='none')return;const{at,P,E,W,T,D,cy,my,ny,big:b}=S,c=tone(hc,.93),shade=(x,y,z)=>blend(c,tone(hc,.68),.5+.5*sin(x*210+3*sin(y*50)))
 ,shell=(a0,a1,top,bot,th,drop,n=26)=>put(F,sheet(n,10,(u,v)=>{const a=mix(a0,a1,u),e=mix(E(top(a)),bot,v),q=sqrt(max(0,sin(PI*min(1,v*.5+.02)))*min(1,min(u,1-u)*9))*min(1,v*6),p=P(a,e,-.008+(th(a)+.008)*q*(1+.1*sin(a*30)));p[1]-=drop*pow(v,2)*bell(a,.85);p[2]-=drop*.35*pow(v,1.5)*bell(a,.8);return p},{wrap:false}),'matte',shade);
 const st=(pts,r)=>{for(const s of[-1,1])put(F,rope(pts.map(([x,y,o=.014])=>{const p=at(s*x*b,ny+y*b,o);return p}),r,14,9),'matte',shade)};
 const mt=ny-.062*b;
 if(k==='stache')st([[.004,-.05,.016],[.04,-.052,.02],[.078,-.068,.014],[.1,-.085,.006]],t=>.0215*b*(1-.75*t*t));
 if(k==='handlebar')st([[.004,-.052,.018],[.05,-.06,.022],[.1,-.07,.02],[.142,-.052,.024],[.15,-.016,.034],[.13,-.002,.036]],t=>.0225*b*(1-.72*t));
 if(k==='walrus'||k==='wizard'||k==='full')st([[.002,-.054,.024],[.045,-.058,.032],[.085,-.088,.028],[.105,-.14,.018]],t=>(k==='walrus'?.038:.03)*b*(1-.6*t*t));
 if(k==='goatee'){st([[.012,-.056],[.06,-.062],[.09,-.1],[.088,-.15]],t=>.013*b);shell(-.42,.42,()=>my-.055*b,-1.25,()=>.045,.05,14)}
 if(k==='soul')put(F,rope([at(0,my-.045*b,.004),at(0,my-.075*b,.02),at(.004,my-.115*b,.03)],t=>.022*b*(1-.6*t),10,9),'matte',shade);
 const side=(lo,hi)=>a=>mix(lo,hi,step(.42,1.25,abs(a)));
 if(k==='short')shell(-1.5,1.5,side(my-.045*b,cy+.04),-1.3,()=>.018,0);
 if(k==='full')shell(-1.52,1.52,side(my-.042*b,cy+.05),-1.35,a=>.05+.02*bell(a,.7),.09);
 if(k==='wizard'){shell(-1.45,1.45,side(my-.042*b,cy+.04),-1.3,a=>.045,.05);const J=new THREE.Group(),p=at(0,my-.1*b,-.01);J.name='beard';J.position.set(0,p[1],p[2]);put(J,sheet(18,14,(u,v)=>{const a=u*TAU,r=.125*pow(1-v,.75)*(1+.1*sin(a*7+v*5))*min(1,v*9+.55)+.004;return[sin(a)*r+.02*sin(v*5),-.4*v+.03,-.045-.075*sin(v*2)+-cos(a)*r*.62]}),'matte',(x,y,z)=>shade(x*.6,y*.4,z));parts.head.add(...[J]);parts.jiggle.push(J)}
 if(k==='chops')for(const s of[-1,1])put(F,sheet(12,12,(u,v)=>{const y=mix(cy+.06,my-.05*b,v),w=mix(.35,.8,step(.2,.9,v)),a=s*(1.5-w*u-.1*v),q=sqrt(max(0,sin(PI*u)*sin(PI*min(.98,v*.93+.05))));return P(a,E(y),-.006+.05*q*(1+.1*sin(v*30)))},{wrap:false}),'matte',shade)}

