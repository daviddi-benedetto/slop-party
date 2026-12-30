// Walkway grate: chunky pressed steel planks, rolled-lip slots you can see into, alternating with solid tread-plate planks.
import {N,ss,noise,fbm,rr,stamp,finish} from './concrete.js';
export default {size:2.4,rough:1,bump:1,metal:.25,build(THREE){
 const H=new Float32Array(N*N),hole=new Float32Array(N*N),K=new Float32Array(N*N),big=fbm(3,3,81),wear=fbm(30,2,91),brush=noise(12,300,95);
 for(let y=0,i=0;y<N;y++){const d=128-Math.abs((y&255)-127.5);for(let x=0;x<N;x++,i++){H[i]=10*ss(1,15,d)+big[i]*1.2+brush[i]*.16;K[i]=1-ss(1,6,d)}}
 for(let p=0;p<4;p++)for(let c=0;c<4;c++){const cx=c*256+128,cy=p*256+128;
  if(p&1)for(let k=0;k<12;k++){const f=(k+(k>>2))&1?.707:-.707;stamp(cx-96+k%4*64,cy-62+(k>>2)*62,30,30,(i,u,v)=>{H[i]+=6*ss(3,-7,rr((u+v*f/.707)*.707,(v*f/.707-u)*.707,26,8.5,8.5))})}   // tread plate: crossed grip bars
  else for(const s of[-1,1]){stamp(cx+s*32,cy+s*50,118,48,(i,u,v)=>{const q=rr(u,v,88,27,27);H[i]+=7*ss(16,6,q)*ss(-3,4,q)-22*ss(3,-12,q);hole[i]=Math.max(hole[i],ss(1,-5,q))})}}
 return finish(THREE,H,(i,x,y,e,o)=>{const h=hole[i],b=ss(.3,.7,e+wear[i]*.35);let v=.79+big[i]*.05+wear[i]*.02+brush[i]*.018+(e>0?e*.13:e*.17)+b*.04;v*=1-K[i]*.5;
  const beam=ss(34,24,Math.abs((x&511)-128)),t=((y-14)&127)/127,q=.17+.07*t+beam*.11;v+=(q-v)*h;const w=wear[i]*.01;o[0]=v+w-.006;o[1]=v;o[2]=v-w+.012;o[3]=.5+wear[i]*.08-b*.14+h*.45+K[i]*.3})}};
