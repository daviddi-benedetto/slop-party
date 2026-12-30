// Moulded rubber: thick play tiles with fat basket-weave treads, crumb flecks and tops polished by feet.
import {N,ss,noise,fbm,rr,finish} from './concrete.js';
export default {size:2,rough:1,bump:1,build(THREE){
 const H=new Float32Array(N*N),S=new Float32Array(N*N),G=new Float32Array(N*N),big=fbm(3,3,101),mid=fbm(24,2,111),crumb=noise(210,210,121),fl=noise(120,120,131);
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const d=rr((x&511)-255.5,(y&511)-255.5,253,253,24),t=(x>>7)+(y>>7)&1,u=(x&127)-63.5,v=(y&127)-63.5,p=rr(t?v:u,Math.abs(t?u:v)-27,47,16,16);S[i]=ss(4,-7,p);G[i]=ss(-6,1,d);
  H[i]=10*ss(0,16,-d)+7*S[i]-1.5*ss(9,2,p)*(1-S[i])+crumb[i]*.16+mid[i]*.12+big[i]}
 const T=[.018,-.022,-.014,.024];
 return finish(THREE,H,(i,x,y,e,o)=>{const t=T[(y>>9)*2+(x>>9)],s=S[i],f=ss(.7,.8,fl[i]),k=ss(.72,.82,-fl[i]),w=s*ss(-.3,.7,mid[i]+big[i]*.6);
  let v=.79+t+big[i]*.045+mid[i]*.012+s*.055+w*.04+(e>0?e*.12:e*.15)+f*.07-k*.045;v*=1-G[i]*.42;o[0]=v+.006;o[1]=v;o[2]=v-.004;o[3]=.86-w*.26+G[i]*.1+crumb[i]*.03})}};
