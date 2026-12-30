// Marble: big polished slabs, each cut from a different place in the block, with soft clouds and branching veins.
import {blocks,noise,at,paint,deck,ss,clamp} from './stone.js';
const size=4;
export default {size,rough:.22,bump:.6,build(THREE){const list=[[0,0,2,2],[2,0,2,2],[1,2,2,2],[3,2,2,2]],L=blocks(list,size,.03,.004),W=noise(51,3,3,3),X=noise(55,4,4,3),tone=deck(4,9);
 const line=(p,w)=>{p-=Math.floor(p);p=Math.abs(p-.5)*2;return p<w?1-p/w:0};                      // slabs hide the joins, so veins may run on forever
 return paint(THREE,L,(u,v,d,id,o)=>{if(id===3&&u<.5)u++;const f=id&1?-1:1,a=u*f+id*.37,b=v+id*.61,wx=at(W,a,b),wy=at(X,b+.3,a+.7),cloud=at(W,a+.5,b+.2),p=a*1.3+b*.85+wx*.13+wy*.045,q=a*1.1-b*2.3+wy*.09+wx*.12;
  const width=.35+ss(-.35,.4,wy+cloud*.6)*1.3,main=line(p*1.7,.16*width),core=line(p*1.7+.012,.03*width),branch=line(q*1.3+.2,.03)*ss(-.1,.3,wx+wy*.5),soft=line(p*1.7+.33+wy*.05,.6);
  const e=clamp(d/.018),j=ss(-.002,.006,d),grey=main*main*.15+core*.22+branch*.15+soft*soft*.07,t=.95+tone[id]*.025+cloud*.05-grey+ss(.004,.01,d)*ss(.03,.012,d)*.04;
  o.h=.2+(1-(1-e)*(1-e))*.6;o.r=.55+(t+grey*.12-.55)*j;o.g=.52+(t-.004+grey*.03-.52)*j;o.b=.49+(t-.016-.49)*j},{relief:2.5,light:.8})}};
