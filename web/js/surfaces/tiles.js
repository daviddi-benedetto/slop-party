// Tiles: puffy glazed octagons with small darker diamond insets, like a good old bathhouse floor.
import {noise,at,paint,deck,ss,clamp} from './stone.js';
const size=3,N=6,F=512,c=size/N,cut=.1;                                // tile size, how much each corner gives to the diamond
function octagons(){const D=new Float32Array(F*F),I=new Uint16Array(F*F),r2=Math.SQRT1_2,g=.007;
 for(let y=0;y<F;y++)for(let x=0;x<F;x++){const u=x/F*N,v=y/F*N,i=u|0,j=v|0,px=Math.abs(u-i-.5)*c,py=Math.abs(v-j-.5)*c,q=y*F+x,diag=(c-cut-px-py)*r2;
  if(diag>0){const a=c/2-Math.max(px,py);D[q]=-Math.log(Math.exp(-a*190)+Math.exp(-diag*190))/190-g;I[q]=j*N+i}else{D[q]=-diag-g;I[q]=N*N+(Math.round(v)%N)*N+Math.round(u)%N}}
 return{D,I}}
export default {size,rough:.32,bump:.7,build(THREE){const n=N*N*2,L=octagons(),A=noise(61,3,3,3),B=noise(65,9,9,2),tone=deck(n,10),hue=deck(n,12),ox=deck(n,13);
 return paint(THREE,L,(u,v,d,id,o)=>{const s=ox[id],big=at(A,u,v),dab=at(B,u+s,v+s*3),dot=id>=N*N,e=clamp(d/.03),puff=1-(1-e)*(1-e);
  o.h=.12+puff*.62+ss(.02,.2,d)*.08+dab*.03*puff;
  const t=(dot?.56+tone[id]*.08:.85+tone[id]*.1)+big*.035+dab*.04-ss(.07,.012,d)*.07+ss(.012,.02,d)*ss(.036,.022,d)*.08,j=ss(-.002,.007,d),w=(hue[id]-.5)*.03,m=.62+big*.06;
  o.r=m+(t+w-m)*j;o.g=m*.97+(t-m*.97)*j;o.b=m*.92+(t+(dot?.03:-.01)-w-m*.92)*j},{relief:3.5,light:1})}};
