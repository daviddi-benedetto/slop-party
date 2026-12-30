// The tools a face is drawn with, all lying on the skull S from head.js: pen (a soft ink stroke), bean (a filled round shape), band (an area between two lines), line (a cord).
import {THREE} from '../../kit.js';import {sin,cos,abs,min,max,sqrt,PI,hypot,mix,put,sheet,rope} from './sculpt.js';
/** One warm near-black for every mouth, tinted by the skin so it never looks printed on. */
export const inkOf=K=>new THREE.Color(K.line).lerp(new THREE.Color(0x140b0a),.74).getHex();
/** sheet() guesses which side is out from the middle of the piece, a coin toss for something this flat: on a face it is always the front. */
const front=g=>{const n=g.attributes.normal,I=g.index.array;let z=0;for(let i=2;i<n.array.length;i+=3)z+=n.array[i];if(z>0){for(let k=0;k<I.length;k+=3){const t=I[k];I[k]=I[k+1];I[k+1]=t}for(let i=0;i<n.array.length;i++)n.array[i]*=-1}return g};
const cat=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
/** A soft stroke through pts [[x,y],…]: r = half thickness (number or f(t), t 0..1), round ends, h = how far it stands out. One smooth noodle, no corners at any size. */
export function pen(S,G,pts,r,col,{h=.55,out=0,fin='clay',n=22}={}){const P=[];let L=0;const m=(pts.length-1)*8,q=i=>pts[max(0,min(pts.length-1,i))];
 for(let i=0;i<=m;i++){const s=min(pts.length-2,i/8|0),t=i/8-s,p=[0,1].map(k=>cat(q(s-1)[k],q(s)[k],q(s+1)[k],q(s+2)[k],t));if(i)L+=hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]);P.push([...p,L])}
 const R=t=>typeof r==='function'?r(t):r,at=l=>{let i=1;while(i<m&&P[i][2]<l)i++;const a=P[i-1],b=P[i],t=max(0,min(1,(l-a[2])/(b[2]-a[2]||1))),d=hypot(b[0]-a[0],b[1]-a[1])||1;return[mix(a[0],b[0],t),mix(a[1],b[1],t),(b[0]-a[0])/d,(b[1]-a[1])/d]};
 // us: along, with extra steps in both round caps; vs: across
 const us=[...[0,.13,.5,1].map(a=>[0,-cos(a*PI/2),sin(a*PI/2)]),...[...Array(n-1)].map((_,i)=>[(i+1)/n,0,1]),...[1,.5,.13,0].map(a=>[1,cos(a*PI/2),sin(a*PI/2)])],N=us.length-1;
 return put(G,front(sheet(N,6,(u,v)=>{const[t,cap,wide]=us[Math.round(u*N)],[x,y,tx,ty]=at(t*L),rr=R(t),a=(v*2-1)*PI/2,w=sin(a)*rr*wide;return S.at(x+tx*cap*rr-ty*w,y+ty*cap*rr+tx*w,out-.0025+(rr*h+.0025)*cos(a)*wide)},{wrap:false})),fin,col)}
/** A filled soft shape, w = half width, up(t) and lo(t) = its edges for t -1..1 (they should meet at both ends). A cushion h high on top of `out`. */
export const bean=(S,G,col,w,lo,up,{h=.004,out=0,cx=0,fin='clay',n=20}={})=>put(G,front(sheet(n,8,(u,v)=>{const t=-cos(PI*u),k=-cos(PI*v),y=mix(lo(t),up(t),(k+1)/2),e=max(0,1-k*k)*min(1,max(0,1-t*t)*9);return S.at(cx+t*w,y,out-.003+(h+.003)*min(1,sqrt(e)*1.9))},{wrap:false})),fin,col);
/** A strip on the face between a lower and an upper line; its rim dips under the skin so it looks set in. */
export const band=(S,G,fin,col,w,lo,up,out,puff=0,cx=0,n=14)=>put(G,front(sheet(n,5,(u,v)=>{const x=(u*2-1)*w,y=mix(lo(u*2-1),up(u*2-1),v),k=min(1,min(u,1-u)*7,min(v,1-v)*7+.001);return S.at(cx+x,y,-.006+(out+.006)*sqrt(k)+puff*sqrt(max(0,sin(PI*v)*sin(PI*u))))},{wrap:false})),fin,col);
export const line=(S,G,pts,r,col,out=.002,fin='clay',n=14)=>put(G,rope(pts.map(([x,y])=>S.at(x,y,out)),r,n,6),fin,col);
