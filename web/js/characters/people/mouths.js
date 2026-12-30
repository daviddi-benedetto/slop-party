// Mouths, one per mood, each a single mesh (look.face): one short soft pen stroke, or one small dark bean with one clean shape in it. S = skull, K = skin shades, F = the group to add to.
import {THREE,bake} from '../../kit.js';import {sin,min,max,sqrt,PI,mix,blend,blob} from './sculpt.js';import {pen,bean,inkOf} from './facekit.js';
const WHITE=0xfff6e6,PINK=0xf08a8c,round=(t,k=2)=>sqrt(max(0,1-Math.abs(t)**k));
/** Three mouths the puppet can switch between: calm (the chosen mood), oh (a hit) and grin (a win), the last two hidden. head.js calls buildMouth with `parts` and this happens by itself. */
function poses(look,S,K,parts){const M=parts.mouths={};for(const[k,face]of[['calm',look.face],['oh',look.face==='shocked'?'gritted':'shocked'],['grin',look.face==='grin'?'goofy':'grin']]){const G=new THREE.Group();buildMouth({...look,face},S,K,G);const g=M[k]=bake(G);g.visible=k==='calm';parts.head.add(g)}}
/** All numbers below are thousandths of a face 0.6 m wide, so a mouth keeps its share of any head: x to the person's left and right, y up from S.my. */
export function buildMouth(look,S,K,F,parts){if(parts)return poses(look,S,K,parts);const M=look.face,u=S.W/300,y=S.my,ink=inkOf(K),
 draw=(pts,r=12.5,o)=>pen(S,F,pts.map(p=>[p[0]*u,y+p[1]*u]),t=>r*u*(.78+.22*sin(PI*t)),ink,{n:15,...o}),
 // an area w wide each way between lo(t) and up(t), t = -1..1
 fill=(col,w,lo,up,o={})=>bean(S,F,col,w*u,t=>y+lo(t)*u,t=>y+up(t)*u,{h:(o.h||4)*u,out:(o.out||0)*u,cx:(o.cx||0)*u,n:o.n||14}),
 // open mouth: `mid` = the line its corners lie on, up and lo = how far it opens from there. inside() puts one shape in it: from part a to part b of the opening, x0..x1 of the width
 open=(w,mid,up,lo,cx=0,q=2)=>{fill(ink,w,t=>mid(t)-lo*round(t,q),t=>mid(t)+up*round(t,q),{cx,h:5,n:20});
  return(col,a,b,x0=-.84,x1=.84,o={})=>{const c=(x0+x1)/2,h=(x1-x0)/2,T=t=>{const s=c+t*h;return[mid(s)-lo*round(s,q)+8,mid(s)+up*round(s,q)-8]},f=(t,k)=>{const[l,r]=T(t),p=mix(l,r,a),q=mix(l,r,b);return(p+q)/2+k*max(0,q-p)/2*round(t,o.k||5)};fill(col,w*h,t=>f(t,-1),t=>f(t,1),{cx:cx+c*w,out:4.5,h:3,fin:'shiny'})}},
 teeth=(x,yy,w,h)=>fill(WHITE,w,t=>yy-h*round(t,4),()=>yy,{cx:x,out:3,h:6,fin:'shiny'});
 if(M==='smile')draw([[-68,9],[-36,-8],[2,-14],[40,-7],[70,13]]);
 else if(M==='smirk')draw([[-46,-6],[-14,-9],[20,-6],[48,8],[62,27]]);
 else if(M==='bored')draw([[-50,2],[-16,3],[18,1],[50,-7]]);
 else if(M==='grumpy')draw([[-54,-15],[-28,0],[2,5],[32,0],[56,-17]]);
 else if(M==='kissy'){const c=blend(blend(K.base,K.warm,.8),K.dark>.5?0xa8323e:0xe0606a,.18),z=(x,q,o)=>S.at(x*u,y+q*u,o*u);for(const x of[-1,1])blob(F,'skin',c,...z(x*13,10.5,4),22*u,17.5*u,22*u,0,0,x*-.35,14);blob(F,'skin',c,...z(0,-10.5,3),25*u,16*u,21*u,0,0,0,14);fill(ink,15,t=>-3.5-4*round(t),t=>-2+4*round(t),{out:22,h:4})}
 else if(M==='shocked')fill(ink,25,t=>-34*round(t),t=>28*round(t),{h:5});
 else if(M==='grin')open(84,t=>16*t*t-2,5,56)(WHITE,.46,1);
 else if(M==='gap'){const put=open(70,t=>14*t*t-2,5,44);put(WHITE,.3,1,-.76,-.08,{k:8});put(WHITE,.3,1,.15,.76,{k:8})}
 else if(M==='gritted'){const put=open(66,t=>-5*t*t,25,25,0,4);put(WHITE,.56,1,-.88,.88);put(WHITE,0,.44,-.88,.88)}
 else if(M==='tongue'){draw([[-62,9],[-32,-7],[2,-12],[36,-6],[64,11]]);fill(PINK,23,t=>-12-42*round(t,2.6),t=>-9,{cx:14,out:1,h:9,fin:'shiny'});pen(S,F,[[14*u,y-20*u],[15*u,y-36*u]],3*u,0xd0606a,{out:9*u})}
 else if(M==='goofy'){const put=open(66,t=>12*t*t+15*t-3,4,50,4);put(PINK,0,.42,-.5,.62,{k:2});teeth(-16,1,13,20)}
 else if(M==='buck'){teeth(-13.5,-12,13,27);teeth(13.5,-12,13,27);draw([[-60,7],[-32,-8],[0,-12],[32,-8],[60,7]])}
}
