// Hazard stripes: thick amber and charcoal enamel bands with rolled edges, chipped to primer and scuffed. Own colours: use it with white.
import {N,ss,rng,noise,fbm,crack,finish} from './concrete.js';
export default {size:2,rough:1,bump:1,build(THREE){
 const R=rng(33),H=new Float32Array(N*N),A=new Float32Array(N*N),E=new Float32Array(N*N),C=new Float32Array(N*N),sc=new Float32Array(N*N),big=fbm(3,3,161),mid=fbm(12,3,171),chip=fbm(34,3,181);
 for(let k=0;k<16;k++)crack(sc,R,R()*N,R()*N,-.5+R()*.5,60+R()*160,1.1,.05);
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const u=(x+y+mid[i]*5)*3/1024%1+1,f=u%1,d=(.25-Math.abs(f-.5))*241;A[i]=ss(-1.5,1.5,d);const ed=Math.abs(d);E[i]=f;C[i]=ss(.7,.755,chip[i]*.7+big[i]*.1+ss(20,2,ed)*.42);
  H[i]=6*ss(-3,9,d)+1.2*ss(3,10,-d)+big[i]*1.5+mid[i]*.4-C[i]*2.6-sc[i]*1.1}
 return finish(THREE,H,(i,x,y,e,o)=>{const a=A[i],c=C[i],f=E[i],g=(f-.5)*.22,l=big[i]*.05+mid[i]*.03+(e>0?e*.14:e*.22)+sc[i]*.1;
  let r=.215+(.98-.215)*a,G=.225+(.665-.225)*a,b=.26+(.1-.26)*a;const k=1+l*1.1-a*g*.6;r*=k;G*=k-a*g*.25;b*=k;const p=.52+chip[i]*.1+e*.25;r+=(p-r)*c;G+=(p-.005-G)*c;b+=(p+.02-b)*c;
  o[0]=r;o[1]=G;o[2]=b;o[3]=.42+big[i]*.06+c*.3+sc[i]*.25+(1-a)*.08})}};
