// Painted metal panels: a patchwork of thick pressed plates with rolled edges, slotted screws, louvres and ribs, paint worn off the rims.
import {N,M,ss,rng,noise,fbm,rr,stamp,finish} from './concrete.js';
// x, y, w, h in metres on a 4 m tile, then what is pressed into it
const P=[[0,0,2,2,'swage'],[2,0,2,1,'rib'],[2,1,1,1,'vent'],[3,1,1,1,''],[0,2,1,2,'swage'],[1,2,2,1,''],[3,2,1,2,'rib'],[1,3,1,1,'swage'],[2,3,1,1,'']];
export default {size:4,rough:1,bump:1,metal:.12,build(THREE){
 const R=rng(3),H=new Float32Array(N*N),D=new Float32Array(N*N).fill(9),dark=new Float32Array(N*N),bare=new Float32Array(N*N),tone=new Float32Array(N*N),big=fbm(3,3,51),wear=fbm(26,3,61),drip=noise(90,4,71),run=new Float32Array(N*N);
 for(const[x,y,w,h,t]of P){const W=w*128,h2=h*128,cx=x*256+W,cy=y*256+h2,tn=(R()-.5)*.075,screws=[];
  for(const a of[-1,1])for(const b of[-1,1])screws.push([a*(W-30),b*(h2-30)]);if(w>1)screws.push([0,30-h2],[0,h2-30]);if(h>1)screws.push([30-W,0],[W-30,0]);
  stamp(cx-.5,cy-.5,W,h2,(i,u,v)=>{const d=rr(u,v,W-4,h2-4,20);if(d>D[i])return;D[i]=d;tone[i]=tn;let z=9*ss(0,11,-d);
   if(t==='swage')z-=5*ss(0,12,-rr(u,v,W-58,h2-58,26));
   if(t==='rib'){const L=w>h,p=L?v:u,q=L?u:v,n=Math.round(p/44);if(Math.abs(n)<2)z+=7*ss(0,11,-rr(q,p-n*44,(L?W:h2)-66,13,13))}
   if(t==='vent'){const n=Math.max(-2,Math.min(2,Math.round(v/30))),s=rr(u,v-n*30,70,8,8);z+=4*ss(12,2,s)*ss(-6,2,s)-10*ss(1,-6,s);dark[i]=ss(1,-5,s)}
   H[i]=z});
  for(const[a,b]of screws){const an=R()*3.1,c=Math.cos(an),s=Math.sin(an);stamp(cx+a,cy+b,18,18,(i,u,v)=>{const d=Math.hypot(u,v),sl=Math.abs(u*s-v*c);H[i]+=-3*ss(17,13,d)+8*Math.sqrt(Math.max(0,1-d*d/150))-(d<9?4*ss(3.2,1.6,sl):0);if(d<9)dark[i]=Math.max(dark[i],ss(3,1.4,sl)*.8);bare[i]=Math.max(bare[i],ss(13,11,d));dark[i]=Math.max(dark[i],.45*ss(17,14,d)*ss(11,13,d))});
   stamp(cx+a,cy+b+48,9,40,(i,u,v)=>{run[i]=Math.max(run[i],ss(9,2,Math.abs(u))*(1-(v+40)/80))})}}
 for(let i=0;i<N*N;i++){const c=ss(.5,.62,wear[i]*.55+ss(-17,-4,D[i])*.62)*ss(-19,-9,D[i])*ss(1,-3,D[i]);if(c>bare[i])bare[i]=c;H[i]+=big[i]*1.8-c*1.1}
 return finish(THREE,H,(i,x,y,e,o)=>{const g=ss(-5,1,D[i]),b=bare[i],k=dark[i];let v=.87+tone[i]+big[i]*.05+wear[i]*.008-ss(.1,.9,drip[i])*.035-run[i]*.07+(e>0?e*.13:e*.2);
  v+=(.80+wear[i]*.1+e*.2-v)*b*.7;v*=1-.5*g;v*=1-.82*k;o[0]=v+run[i]*.02;o[1]=v;o[2]=v+b*.02-run[i]*.015;o[3]=.52+big[i]*.06-b*.2+g*.3+k*.3+run[i]*.1})}};
