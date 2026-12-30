// Mouths, one per mood (look.face). S = skull (S.at(x,y,out) is a point on the face), K = skin shades, F = the group to add to.
import {THREE} from '../../kit.js';import {sin,cos,abs,min,max,sqrt,PI,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';import {band,line} from './facekit.js';
export function buildMouth(look,S,K,F){const {at,big,my}=S;
 // mouth
 const M=look.face,b=big,mw=.108*b,ink=0x4a1219,Tn=new THREE.Group(),dim=(x,y)=>blob(F,'clay',K.deep,...at(x,y,-.004),.012,.016,.01,0,0,0,8),lip=(p,r=.0085)=>line(S,F,p,r*b,K.line,.0015);
 const arc=(w,y,d,sk=0)=>[-1,-.6,-.2,.2,.6,1].map(t=>[t*w,y+d*t*t+sk*t]);
 const open=(w,lo,up,o={})=>{band(S,F,'clay',ink,w,lo,up,.004);if(o.tongue)band(S,F,'clay',0xe8606c,w*.6,x=>lo(x*.6)+.004,x=>mix(lo(x*.6),up(x*.6),.5-.12*x*x),.006,.012);if(o.teeth)band(S,F,'shiny',0xfffaf0,w*.86,x=>mix(up(x*.86),lo(x*.86),o.teeth),x=>up(x*.86)-.002,.0085,.004);
  const top=[],bot=[];for(let i=-6;i<=6;i++){const t=i/6;top.push([t*w,up(t)]);bot.push([t*w,lo(t)])}line(S,F,top,.0085*b,K.lip,.003,'clay',20);line(S,F,bot,.0105*b,K.lip,.003,'clay',20)};
 if(M==='smile'){lip(arc(mw,my-.024,.05),.0095);dim(-mw-.004,my+.03);dim(mw+.004,my+.03)}
 else if(M==='smirk'){lip([[-.05*b,my-.006],[-.01*b,my-.012],[.04*b,my-.002],[.088*b,my+.03]]);dim(.096*b,my+.036)}
 else if(M==='bored'){lip([[-.06*b,my-.002],[0,my],[.06*b,my-.004]]);lip([[-.02*b,my-.03],[.02*b,my-.03]],.005)}
 else if(M==='grumpy'){lip(arc(mw*.85,my+.012,-.034));band(S,F,'clay',K.lip,.035*b,x=>my-.028,x=>my-.004,.003,.01)}
 else if(M==='grin')open(.115*b,x=>my-.062*b*sqrt(max(0,1-x*x))+.02*x*x,x=>my+.02*b*(.4+x*x),{teeth:.42,tongue:1});
 else if(M==='tongue'){open(.085*b,x=>my-.05*b*sqrt(max(0,1-x*x))+.012*x*x,x=>my+.012*b*(.4+x*x),{teeth:.3});const p=at(0,my-.02*b,.004),q=at(0,my-.085*b,.022);put(F,sheet(14,8,(u,v)=>{const a=u*TAU,r=.036*b*sqrt(max(0,1-pow(max(0,v*1.7-.7),2)))*min(1,v*8+.3);return[cos(a)*r+.012*v,mix(p[1],q[1],v)+.0,mix(p[2],q[2],v)-.012*sin(PI*v)+sin(a)*.013]}),'shiny',(x,y,z)=>blend(0xe8606c,0xc23a4c,bell(x-.006,.006)))}
 else if(M==='gap'){open(.1*b,x=>my-.05*b*sqrt(max(0,1-x*x))+.016*x*x,x=>my+.016*b*(.4+x*x),{teeth:.5,tongue:1});band(S,F,'clay',ink,.011*b,x=>my-.02*b,x=>my+.008*b,.0135,0,.012*b,4)}
 else if(M==='goofy'){open(.1*b,x=>my-.075*b*sqrt(max(0,1-x*x))+.02*x,x=>my+.012*b+.022*b*x,{tongue:1});band(S,F,'shiny',0xfffaf0,.021*b,x=>my-.02*b,x=>my+.012*b,.01,.004,-.024*b,6);band(S,F,'shiny',0xfffaf0,.021*b,x=>my-.017*b,x=>my+.017*b,.01,.004,.03*b,6)}
 else if(M==='buck'){lip(arc(mw*.8,my-.004,.026));for(const s of[-1,1]){const p=at(s*.0195*b,my-.024*b,.006);put(F,rbox(.036*b,.046*b,.018,.008),'shiny',0xfffaf0,...p,-.12,0,0)}}
 else if(M==='shocked'){open(.044*b,x=>my-.05*b*sqrt(max(0,1-x*x)),x=>my+.042*b*sqrt(max(0,1-x*x)),{tongue:1})}
 else if(M==='kissy'){for(const[y,s]of[[.012,1],[-.012,.9]])for(const x of[-1,1])blob(F,'clay',blend(K.lip,0xe04a5c,.45),...at(x*.013*b,my+y*b,.012),.022*b*s,.0145*b,.022,0,0,-x*.25,12);blob(F,'clay',ink,...at(0,my,.028),.009,.006,.006,0,0,0,8)}
 else if(M==='gritted'){open(.098*b,x=>my-.034*b*sqrt(max(0,1-x**4)),x=>my+.024*b*sqrt(max(0,1-x**4)),{});band(S,F,'shiny',0xfffaf0,.088*b,x=>my-.027*b*sqrt(max(0,1-x**4)),x=>my+.017*b*sqrt(max(0,1-x**4)),.008,.004);line(S,F,[[-.084*b,my-.004],[0,my-.005],[.084*b,my-.004]],.0028,ink,.013);for(let i=-3;i<=3;i++)line(S,F,[[i*.023*b,my+.015*b],[i*.023*b,my-.024*b]],.0025,ink,.013,'clay',4)}
}
