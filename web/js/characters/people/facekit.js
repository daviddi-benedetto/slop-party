// Two tools everything on a face is drawn with: band (an area between two lines) and line (a cord), both lying on the skull S from head.js.
import {THREE} from '../../kit.js';import {sin,cos,abs,min,max,sqrt,PI,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';
/** A strip on the face between a lower and an upper line; its rim dips under the skin so it looks set in. */
export const band=(S,G,fin,col,w,lo,up,out,puff=0,cx=0,n=14)=>put(G,sheet(n,5,(u,v)=>{const x=(u*2-1)*w,y=mix(lo(u*2-1),up(u*2-1),v),k=min(1,min(u,1-u)*7,min(v,1-v)*7+.001);return S.at(cx+x,y,-.006+(out+.006)*sqrt(k)+puff*sqrt(max(0,sin(PI*v)*sin(PI*u))))},{wrap:false}),fin,col);
export const line=(S,G,pts,r,col,out=.002,fin='clay',n=14)=>put(G,rope(pts.map(([x,y])=>S.at(x,y,out)),r,n,6),fin,col);

