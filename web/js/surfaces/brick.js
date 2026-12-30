// Brick: chunky toy bricks in running bond with soft worn corners and a few darker, over-fired ones.
import {blocks,noise,at,paint,deck,rng,ss,clamp} from './stone.js';
const size=3.2,R=16,W=8,h=size/R,w=size/W;
export default {size,rough:.85,bump:1,build(THREE){const r=rng(5),list=[];for(let j=0;j<R;j++){const e=[];for(let i=0;i<W;i++)e.push((i+(j&1)*.5)*w+(r()-.5)*.035);for(let i=0;i<W;i++)list.push([e[i],j*h,(i<W-1?e[i+1]:e[0]+size)-e[i],h])}
 const n=list.length,L=blocks(list,size,.032,.009),A=noise(41,3,3,3),B=noise(45,16,28,3),tone=deck(n,6),hue=deck(n,7),ox=deck(n,8),odd=new Float32Array(n);for(const k of[3,17,30,44,58,71,85,99,112,126])odd[k]=1;
 return paint(THREE,L,(u,v,d,id,o,low)=>{const s=ox[id],big=at(A,u,v),dab=at(B,u+s,v+s*3);d-=Math.max(0,dab-.14)*.026*ss(.06,.01,d);
  const e=clamp(d/.034),face=1-(1-e)*(1-e),dark=odd[id]*.09;o.h=clamp(.1+face*(.6+hue[id]*.12)+dab*.1*face+(1-face)*at(B,v,u)*.08);
  const t=.78+tone[id]*.15-dark+big*.07+ss(-.2,.3,dab)*.08-ss(.05,.4,-dab)*.05-low*.06+ss(.006,.016,d)*ss(.04,.02,d)*.12,j=ss(-.003,.013,d),q=(hue[id]-.5)*.07;
  const m=.5+big*.05+at(B,v,u)*.05;o.r=m*.84+(t+q+.02-m*.84)*j;o.g=m*.98+(t-.01-m*.98)*j;o.b=m*1.06+(t-.02-q-m*1.06)*j},{relief:6})}};
