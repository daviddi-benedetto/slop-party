// Plaster: hand-trowelled clay render, broad overlapping sweeps and warm sun-bleached patches.
import {noise,at,paint,ss,clamp} from './stone.js';
export default {size:3.6,rough:.92,bump:.7,build(THREE){const A=noise(71,2,2,3),W=noise(73,3,3,2),T=noise(75,7,22,3),U=noise(77,18,6,3);
 return paint(THREE,null,(u,v,d,id,o)=>{const wx=at(W,u,v),wy=at(W,v+.4,u+.1),big=at(A,u+wx*.05,v+wy*.05),pick=ss(-.25,.25,at(A,v+.35,u+.6)),a=at(T,u+wy*.05,v+wx*.09),b=at(U,u+wy*.09,v+wx*.05),s=a+(b-a)*pick;
  const ridge=ss(-.16,.12,s)*(1-ss(.1,.6,s)*.8);                                           // a trowel pass: quick rise, long fall
  o.h=clamp(.36+ridge*.09+s*.16+big*.14);const t=.91+big*.09+s*.05,w=big*.045+wx*.03;o.r=t+w*.6;o.g=t-.006;o.b=t-.022-w},{relief:1.5,light:.5})}};
