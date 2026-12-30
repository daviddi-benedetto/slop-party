// Asphalt: rounded painted pebbles set in tar, worn pale where people run, with one glossy sealed paving seam.
import {N,ss,rng,fbm,stamp,finish} from './concrete.js';
export default {size:4,rough:1,bump:1,build(THREE){
 const R=rng(21),st=new Float32Array(N*N),tn=new Float32Array(N*N),H=new Float32Array(N*N),big=fbm(3,3,141),mid=fbm(16,3,151),tar=new Float32Array(N*N),n=116,c=N/n;
 for(let k=0;k<n*n;k++){const x=(k%n+.5+(R()-.5)*.9)*c,y=((k/n|0)+.5+(R()-.5)*.9)*c,r=c*(.3+R()*R()*.5),q=.75+R()*.5,a=R()*3.14,ca=Math.cos(a),sa=Math.sin(a),t=R();
  stamp(x,y,r*1.3,r*1.3,(i,u,v)=>{const p=(u*ca+v*sa)/q,w=(v*ca-u*sa)*q,d=(p*p+w*w)/(r*r);if(d<1){const h=(1-d*d)*r*.4;if(h>st[i]){st[i]=h;tn[i]=t}}})}
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const s=y-500-big[i]*26-Math.sin(x/N*6.283+1)*7-mid[i]*2,T=ss(12,8,Math.abs(s)+mid[i]*2);tar[i]=T;
  const e=ss(-.6,.5,big[i]+mid[i]*.5);H[i]=st[i]*(.4+.45*e)*(1-T)+T*(3.4-Math.min(1,s*s/170)*1.6)+big[i]*2+mid[i]}
 return finish(THREE,H,(i,x,y,e,o)=>{const s=ss(.3,2,st[i]),wear=ss(-.7,.7,big[i]+mid[i]*.4),T=tar[i];let v=.55+wear*.05+mid[i]*.018+s*(.03+tn[i]*.11+wear*.04)+(e>0?e*.05:e*.08)+(tn[i]>.95?s*.1:0);v+=(.40+mid[i]*.02+e*.08-v)*T;
  const w=s*(tn[i]*7%1-.5)*.035*(1-T);o[0]=v+w+.004;o[1]=v+.004;o[2]=v+.008-w;o[3]=.92-s*.08-T*.42})}};
