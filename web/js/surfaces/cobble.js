// Cobble: plump river stones of mixed size packed in dark mossy earth.
import {noise,at,paint,deck,rng,ss,clamp} from './stone.js';
const size=3,N=9,F=512;
function pebbles(){const r=rng(7),px=[],py=[],D=new Float32Array(F*F),I=new Uint16Array(F*F);for(let i=0;i<N*N;i++){px.push(i%N+.5+(r()-.5)*.62+((i/N|0)&1?.25:-.25));py.push((i/N|0)+.5+(r()-.5)*.62)}
 const nx=new Float32Array(21),ny=new Float32Array(21),ni=new Int32Array(21),P=new Float32Array(21*21*3);
 for(let cy=0;cy<N;cy++)for(let cx=0;cx<N;cx++){let n=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(i*i+j*j<8){const a=(cx+i+N)%N,b=(cy+j+N)%N,k=b*N+a;nx[n]=px[k]+cx+i-a;ny[n]=py[k]+cy+j-b;ni[n++]=k}
  for(let b=0;b<21;b++)for(let k=0;k<21;k++)if(k!==b){const q=(b*21+k)*3,ax=nx[k]-nx[b],ay=ny[k]-ny[b],l=Math.hypot(ax,ay);P[q]=ax/l;P[q+1]=ay/l;P[q+2]=((nx[k]+nx[b])*ax+(ny[k]+ny[b])*ay)/2/l}
  for(let y=Math.ceil(cy*F/N);y<(cy+1)*F/N;y++)for(let x=Math.ceil(cx*F/N);x<(cx+1)*F/N;x++){const u=x*N/F,v=y*N/F;let b=0,m=1e9;for(let k=0;k<21;k++){const p=nx[k]-u,q=ny[k]-v,d=p*p+q*q;if(d<m){m=d;b=k}}
   let s=0;for(let k=0;k<21;k++)if(k!==b){const q=(b*21+k)*3,e=P[q+2]-u*P[q]-v*P[q+1];if(e<.55)s+=Math.exp(-e*16)}   // smooth minimum of the edge distances rounds every corner
   D[y*F+x]=(-Math.log(s+1e-5)/16)*size/N;I[y*F+x]=ni[b]}}
 return{D,I}}
export default {size,rough:.82,bump:1,build(THREE){const L=pebbles(),A=noise(31,3,3,3),B=noise(35,12,12,3),tone=deck(N*N,3),hue=deck(N*N,4),ox=deck(N*N,5);
 return paint(THREE,L,(u,v,d,id,o)=>{const s=ox[id],big=at(A,u,v),dab=at(B,u+s,v+s*3);d+=dab*.007-.004;const e=clamp(d/.125),dome=Math.sqrt(1-(1-e)*(1-e));
  o.h=clamp(.1+dome*(.62+tone[id]*.12)+dab*.05*dome+(1-dome)*(at(B,v*2,u*2)*.08));
  const t=.72+tone[id]*.2+big*.06+ss(-.2,.3,dab)*.06-ss(.05,.4,-dab)*.04+ss(.03,.12,d)*.08-ss(.06,0,d)*.12,j=ss(-.008,.012,d),w=(hue[id]-.5)*.09,moss=ss(0,.4,big)*.05;
  o.r=.43-moss+(t+w-.43+moss)*j;o.g=.41+moss*.2+(t-.41-moss*.2)*j;o.b=.35-moss*.5+(t-.03-w-.35+moss*.5)*j},{relief:8,light:1.6})}};
