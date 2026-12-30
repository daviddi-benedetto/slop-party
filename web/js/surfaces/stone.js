// Stone: big soft-edged castle blocks, some tall, some stacked in two courses. Also holds the small painting kit my other five surfaces share.
import {normalFromHeight} from '../surfaces.js';
const F=512,S=1024;                                                     // layout grid, picture size
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
/** Seamless soft noise, 256 px, about -1..1. cx, cy = lumps across the tile (different numbers give brush strokes). */
export function noise(seed,cx,cy=cx,oct=3){const n=256,o=new Float32Array(n*n);let amp=.9;
 for(let q=0;q<oct;q++,cx*=2,cy*=2,amp*=.5){const r=rng(seed+q*97),gx=new Float32Array(cx*cy),gy=new Float32Array(cx*cy);for(let i=0;i<cx*cy;i++){const a=r()*6.283;gx[i]=Math.cos(a)*1.5*amp;gy[i]=Math.sin(a)*1.5*amp}
  for(let y=0,i=0;y<n;y++){const v=y/n*cy,y0=v|0,fy=v-y0,sy=fy*fy*(3-2*fy),a=y0*cx,b=(y0+1)%cy*cx;
   for(let x=0;x<n;x++,i++){const u=x/n*cx,x0=u|0,x1=(x0+1)%cx,fx=u-x0,sx=fx*fx*(3-2*fx),p=gx[a+x0]*fx+gy[a+x0]*fy,s=gx[a+x1]*(fx-1)+gy[a+x1]*fy,t=gx[b+x0]*fx+gy[b+x0]*(fy-1),w=gx[b+x1]*(fx-1)+gy[b+x1]*(fy-1);o[i]+=(p+(s-p)*sx)*(1-sy)+(t+(w-t)*sx)*sy}}}
 return o}
/** Reads noise at u, v (tile units, wraps). */
export function at(N,u,v){u=(u+8)*256;v=(v+8)*256;const x=u|0,y=v|0,fx=u-x,fy=v-y,a=(y&255)<<8,b=(y+1&255)<<8,x0=x&255,x1=x+1&255;return(N[a|x0]*(1-fx)+N[a|x1]*fx)*(1-fy)+(N[b|x0]*(1-fx)+N[b|x1]*fx)*fy}
/** Layout from rounded blocks [x,y,w,h,(corner)] in metres, y down: D = metres in from the edge, I = which block, V = 0 top .. 1 bottom. */
export function blocks(list,size,corner=.05,gap=.01){const D=new Float32Array(F*F).fill(-.05),I=new Uint16Array(F*F),V=new Float32Array(F*F),k=F/size;
 list.forEach(([x,y,w,h,c=corner],id)=>{const hw=w/2-gap,hh=h/2-gap,cx=x+w/2,cy=y+h/2;for(let j=Math.floor(y*k);j<(y+h)*k;j++)for(let i=Math.floor(x*k);i<(x+w)*k;i++){
  const px=Math.abs(i/k-cx)-hw+c,py=Math.abs(j/k-cy)-hh+c,m=px>py?px:py,d=c-(px>0&&py>0?Math.hypot(px,py):m),q=(j+F&F-1)*F+(i+F&F-1);D[q]=d;I[q]=id;V[q]=(j/k-y)/h}});
 return{D,I,V}}
/** Runs shade(u,v,d,id,o,low) for every pixel (it sets o.h 0..1 and o.r,g,b 0..1), adds painted light from above-left, returns the texture set. light = strength of that light. */
export function paint(THREE,L,shade,{relief=3,light=1.2}={}){const H=new Float32Array(S*S),C=new Float32Array(S*S*3),o={h:0,r:1,g:1,b:1};
 for(let y=0,i=0;y<S;y++){const j=y>>1,j1=(j+1&F-1)*F,fy=(y&1)*.5,a=j*F;for(let x=0;x<S;x++,i++){let d=0,id=0,low=0;
  if(L){const k=x>>1,k1=k+1&F-1,fx=(x&1)*.5,D=L.D;d=(D[a+k]*(1-fx)+D[a+k1]*fx)*(1-fy)+(D[j1+k]*(1-fx)+D[j1+k1]*fx)*fy;id=L.I[a+k];low=L.V?L.V[a+k]:0}
  shade(x/S,y/S,d,id,o,low);H[i]=o.h;C[i*3]=o.r;C[i*3+1]=o.g;C[i*3+2]=o.b}}
 const cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),im=g.createImageData(S,S),p=im.data;
 for(let y=0,i=0;y<S;y++){const up=((y+S-2)&S-1)*S,dn=((y+2)&S-1)*S;for(let x=0;x<S;x++,i++){let l=(H[dn+x]-H[up+x])*light+(H[y*S+(x+2&S-1)]-H[y*S+(x+S-2&S-1)])*light*.4;l=1+(l>.22?.22:l<-.3?-.3:l);const q=i*4,c=i*3;p[q]=C[c]*l*255;p[q+1]=C[c+1]*l*255;p[q+2]=C[c+2]*l*255;p[q+3]=255}}
 g.putImageData(im,0,0);const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;
 return{map,normalMap:normalFromHeight(S,S,(g,w,h)=>{const im=g.createImageData(w,h),p=im.data;for(let i=0;i<w*h;i++){p[i*4]=p[i*4+1]=p[i*4+2]=H[i]*255;p[i*4+3]=255}g.putImageData(im,0,0)},relief)}}
/** Per-block random numbers. */
export const deck=(n,seed)=>{const r=rng(seed),a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=r();return a};

const size=4;
function course(){const r=rng(11),out=[],Y=[0,.96,2.04,2.98,4];                // four bands; each is a run of tall blocks and two-high stacks
 for(let b=0;b<4;b++){const y=Y[b],h=Y[b+1]-y;let x=[.1,.55,.25,.8][b],end=x+size,tall=b&1;while(end-x>.01){let w=tall?.62+r()*.25:1.25+r()*.45;if(end-x-w<.6)w=end-x;
   if(tall&&w<1.2)out.push([x,y,w,h]);else{const m=h*(.44+r()*.14),t=w*(.36+r()*.12),u=w*(.54+r()*.1);out.push([x,y,t,m],[x+t,y,w-t,m],[x,y+m,u,h-m],[x+u,y+m,w-u,h-m])}
   x+=w;tall=!tall}}return out}
export default {size,rough:.88,bump:1,build(THREE){
 const list=course(),L=blocks(list,size,.07,.007),A=noise(3,4,4,3),B=noise(5,14,9,3),K=noise(8,5,7,2),tone=deck(list.length,21),hue=deck(list.length,22),ox=deck(list.length,23);
 return paint(THREE,L,(u,v,d,id,o,low)=>{const s=ox[id],big=at(A,u,v),dab=at(B,u+s,v+s*3),kr=at(K,u+s*5,v+s*2);
  d-=Math.max(0,dab-.16)*.06*ss(.12,.02,d);                                       // soft chips along the edges
  const e=clamp(d/.075),face=(1-(1-e)*(1-e))*.86+ss(.05,.34,d)*.14,crack=tone[id]>.72?ss(.035,0,Math.abs(kr))*ss(.03,.09,d)*ss(-.1,.25,big):0;
  o.h=clamp(face*.7+(dab*.09+big*.05)*face+.08-crack*.16);
  const t=.76+tone[id]*.16+big*.06+ss(-.2,.3,dab)*.07-ss(.05,.4,-dab)*.04-low*.09-ss(.09,.0,d)*.07+ss(.018,.036,d)*ss(.075,.04,d)*.13-crack*.2,j=ss(-.006,.016,d),w=(hue[id]-.5)*.05+big*.02;
  o.r=.44+(t+w-.44)*j;o.g=.41+(t-.005-.41)*j;o.b=.4+(t-.03-w-.4)*j},{relief:6.5})}};
