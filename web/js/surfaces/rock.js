// Rock face: hand-chiselled facets, dark splits between the blocks, pale worn rims. Pale and neutral: vertex colours or a tint give the hue.
import {N,M,ss,rng,fbm,noise,blur,crack,finish} from './concrete.js';
export default {size:4.5,rough:.94,bump:1,build(THREE){const R=rng(19),A=N*N,H=new Float32Array(A),tone=new Float32Array(A),gap=new Float32Array(A),cr=new Float32Array(A),wx=noise(7,7,3),wy=noise(7,7,8),big=fbm(3,2,5),fine=fbm(40,2,9);
 for(const[G,amp,w]of[[6,1,9],[13,.42,4]]){const S=[];for(let i=0;i<G*G;i++)S.push([(i%G+.12+R()*.76)/G*N,((i/G|0)+.12+R()*.76)/G*N,(R()-.5)*.17,(R()-.5)*.17+.05,R()]);
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const X=x+wx[i]*16,Y=(y+wy[i]*12),cx=Math.floor(X/N*G),cy=Math.floor(Y/N*G);let a=1e9,b=1e9,p=0,px=0,py=0;
   for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const k=(cy+v+G*2)%G*G+(cx+u+G*2)%G,s=S[k];let dx=X-s[0],dy=Y-s[1];if(dx>N/2)dx-=N;else if(dx<-N/2)dx+=N;if(dy>N/2)dy-=N;else if(dy<-N/2)dy+=N;const d=dx*dx+dy*dy*1.7;if(d<a){b=a;a=d;p=k;px=dx;py=dy}else if(d<b)b=d}
   const e=Math.sqrt(b)-Math.sqrt(a),s=S[p];H[i]+=amp*((px*s[2]+py*s[3])+ss(0,w*2.4,e)*9+s[4]*5);gap[i]=Math.max(gap[i],(1-ss(0,w,e))*amp);tone[i]+=(s[4]-.5)*amp}}
 for(let k=0;k<9;k++)crack(cr,R,R()*N,R()*N,.9+R()*1.3,150+R()*190,1.7,.45);
 for(let i=0;i<A;i++)H[i]+=big[i]*2+fine[i]*.5-cr[i]*3;
 return finish(THREE,blur(H,1),(i,x,y,e,o)=>{const v=.8+tone[i]*.13+big[i]*.06+fine[i]*.03+(e>0?e*.24:e*.2)-gap[i]*.3-cr[i]*.2,w=big[i]*.03-gap[i]*.03;o[0]=v+w;o[1]=v;o[2]=v-w+gap[i]*.03;o[3]=.95-(e>0?e*.2:0)},{edge:6,gain:.16})}};
